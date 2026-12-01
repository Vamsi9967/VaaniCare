"""
VaaniCare open-source voice server.

Listening:  faster-whisper (OpenAI Whisper weights, MIT licence). English, Telugu, Hindi, Tamil, Kannada.
Speaking:   AI4Bharat Indic Parler-TTS (Apache-2.0). 21 Indian languages plus English, female and male voices.

Endpoints used by the prototype (proxied by Vite at /voice):
  GET  /health                       -> which models are loaded
  POST /tts   {text, lang, gender}   -> audio/wav
  POST /stt   form: file, lang       -> {"text": "..."}

Generated speech is cached on disk, so each scripted line is only synthesised once.
Play through the flow once before a session so every line is cached and plays instantly.
"""

import hashlib
import io
import os
import tempfile
import threading
from pathlib import Path

import numpy as np
import soundfile as sf
import torch
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel

TTS_MODEL = os.getenv("TTS_MODEL", "ai4bharat/indic-parler-tts")
WHISPER_MODEL = os.getenv("WHISPER_MODEL", "large-v3-turbo")  # use "small" on slow laptops
CACHE = Path(os.getenv("VOICE_CACHE", Path(__file__).parent / "cache"))
CACHE.mkdir(parents=True, exist_ok=True)

# Parler-TTS runs on Apple Silicon's GPU through MPS, which is several times
# faster than the CPU and is what makes the voice usable on a Mac. faster-whisper
# is CTranslate2 underneath and only knows cpu/cuda, so the two are chosen apart.
if torch.cuda.is_available():
    TTS_DEVICE = "cuda"
elif getattr(torch.backends, "mps", None) is not None and torch.backends.mps.is_available():
    TTS_DEVICE = "mps"
else:
    TTS_DEVICE = "cpu"

STT_DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
DEVICE = TTS_DEVICE  # kept for the /health payload and existing call sites

# Named speakers make Indic Parler-TTS sound consistent from line to line.
# Names come from the model card's recommended speakers; change them here if you prefer others.
SPEAKERS = {
    ("en", "female"): "Mary",
    ("en", "male"): "Thoma",
    ("te", "female"): "Lalitha",
    ("te", "male"): "Prakash",
    ("hi", "female"): "Divya",
    ("hi", "male"): "Rohit",
    ("ta", "female"): "Jaya",
    ("ta", "male"): None,  # no named male Tamil speaker set; a described voice is used instead
    ("kn", "female"): "Anu",
    ("kn", "male"): "Suresh",
}

app = FastAPI(title="VaaniCare voice server")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

_lock = threading.Lock()
_tts = None
_stt = None


GATED_HELP = (
    "ai4bharat/indic-parler-tts is a gated model on Hugging Face. To use it:\n"
    "  1. Sign in at https://huggingface.co and open\n"
    "     https://huggingface.co/ai4bharat/indic-parler-tts\n"
    "  2. Accept the licence on that page (one click).\n"
    "  3. Make a read token at https://huggingface.co/settings/tokens\n"
    "  4. Put it in voice-server/.env as HF_TOKEN=hf_xxx, then restart this server.\n"
    "Until then the app falls back to the device voices, which still speak all\n"
    "four languages — just with the phone's own voice rather than a consistent one."
)


def _hf_token():
    """Token from the environment, or from voice-server/.env (never committed)."""
    tok = os.getenv("HF_TOKEN") or os.getenv("HUGGING_FACE_HUB_TOKEN")
    if tok:
        return tok.strip()
    env = Path(__file__).parent / ".env"
    if env.exists():
        for line in env.read_text().splitlines():
            line = line.strip()
            if line.startswith("HF_TOKEN=") and not line.startswith("#"):
                return line.split("=", 1)[1].strip().strip('"\'')
    return None


def tts_model():
    global _tts
    if _tts is None:
        from parler_tts import ParlerTTSForConditionalGeneration
        from transformers import AutoTokenizer

        auth = {"token": _hf_token()} if _hf_token() else {}
        try:
            model = ParlerTTSForConditionalGeneration.from_pretrained(TTS_MODEL, **auth).to(TTS_DEVICE)
            tok = AutoTokenizer.from_pretrained(TTS_MODEL, **auth)
            desc_tok = AutoTokenizer.from_pretrained(model.config.text_encoder._name_or_path, **auth)
        except OSError as err:
            if "gated repo" in str(err) or "401" in str(err):
                raise HTTPException(status_code=503, detail=GATED_HELP) from err
            raise
        _tts = (model, tok, desc_tok)
    return _tts


def stt_model():
    global _stt
    if _stt is None:
        from faster_whisper import WhisperModel

        _stt = WhisperModel(WHISPER_MODEL, device=STT_DEVICE, compute_type="float16" if STT_DEVICE == "cuda" else "int8")
    return _stt


def describe(lang: str, gender: str) -> str:
    name = SPEAKERS.get((lang, gender))
    who = f"{name}'s voice" if name else f"A {gender} speaker"
    return (
        f"{who} is calm and warm, speaking slowly and clearly at a moderate pitch, "
        "with a very close recording that has almost no background noise."
    )


class TTSIn(BaseModel):
    text: str
    lang: str = "en"
    gender: str = "female"


def _tts_ready() -> bool:
    """
    Whether the speaking model can actually be loaded. The app asks this before
    switching to the server: a server that answers /health but cannot speak is
    worse than no server, because every line would fail before falling back.
    """
    if _tts is not None:
        return True
    if _hf_token():
        return True
    # Already downloaded on a previous run with a token?
    hub = Path(os.getenv("HF_HOME", str(Path.home() / ".cache" / "huggingface"))) / "hub"
    return (hub / ("models--" + TTS_MODEL.replace("/", "--"))).exists()


@app.get("/health")
def health():
    return {
        "ok": True,
        "ttsReady": _tts_ready(),
        "device": TTS_DEVICE,
        "sttDevice": STT_DEVICE,
        "tts": TTS_MODEL,
        "stt": WHISPER_MODEL,
        "languages": ["en", "te", "hi", "ta", "kn"],
    }


@app.post("/tts")
def tts(body: TTSIn):
    text = body.text.strip()
    if not text:
        raise HTTPException(400, "empty text")
    key = hashlib.sha1(f"{TTS_MODEL}|{body.lang}|{body.gender}|{text}".encode()).hexdigest()
    path = CACHE / f"{key}.wav"
    if not path.exists():
        model, tok, desc_tok = tts_model()
        with _lock, torch.inference_mode():
            d = desc_tok(describe(body.lang, body.gender), return_tensors="pt").to(DEVICE)
            p = tok(text, return_tensors="pt").to(DEVICE)
            audio = model.generate(
                input_ids=d.input_ids,
                attention_mask=d.attention_mask,
                prompt_input_ids=p.input_ids,
                prompt_attention_mask=p.attention_mask,
            )
        wav = audio.cpu().numpy().squeeze().astype(np.float32)
        sf.write(path, wav, model.config.sampling_rate)
    return Response(path.read_bytes(), media_type="audio/wav")


@app.post("/stt")
async def stt(file: UploadFile = File(...), lang: str = Form("en")):
    data = await file.read()
    suffix = Path(file.filename or "speech.webm").suffix or ".webm"
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as f:
        f.write(data)
        tmp = f.name
    try:
        with _lock:
            segments, _info = stt_model().transcribe(tmp, language=lang, beam_size=1, vad_filter=True)
            text = " ".join(s.text.strip() for s in segments).strip()
    finally:
        os.unlink(tmp)
    return {"text": text}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=int(os.getenv("PORT", "8000")))
