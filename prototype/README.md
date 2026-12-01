# VaaniCare onboarding: coded prototype

This prototype codes the V8 onboarding flow from Figma. VaaniCare speaks every screen aloud and understands spoken answers in English, Telugu, Hindi and Tamil. It is built for moderated user testing.

```
L0 Launch → A0 Language & voice → VS1–VS7 Voice setup → A1 Welcome
   ├─ returning patient: A2 Application number (A2b not found) → A2c Code → L1 Finding records → A3 Records found
   └─ new patient:       A6 Your details → A4 Profile ready
VS1 "Set up later" → A5 Permissions (touch only, no voice)
```

## Run it in VS Code

1. Open this folder (`vaanicare-prototype`) in VS Code.
2. Open the terminal (`Ctrl+``).
3. Run:

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:5174 in **Chrome, Edge or Safari**. Firefox can speak but cannot recognise speech.

### Test on a real phone

Run the dev server in phone mode:

```bash
npm run dev:phone
```

Open the `https://<your-laptop-ip>:5174` address it prints on a phone that is on the same Wi‑Fi. Accept the certificate warning: the microphone only works over HTTPS.

On the phone, the test controls are hidden. Triple‑tap the top‑left corner to open them.

## How the voice works

- **VaaniCare speaks** each screen when it opens, at **normal (1×) speed** by default (change it in the test controls). The "Reading aloud" pill stops it, and the ↻ button repeats it.
- **Then it's the user's turn.** When VaaniCare finishes a question, the mic opens by itself and a banner says "Your turn · I'm listening…". It stops when the user pauses, acts on what was said, and shows "I heard …" so they can check it.
- **It never keeps talking at the user.** If nobody answers, a screen may ask once more, then VaaniCare waits quietly. If it doesn't understand twice in a row, it stops listening until the user taps or holds the mic.
- **Holding the mic button** still works at any time, and interrupts VaaniCare.
- **Choosing a language by voice (A0):** VaaniCare asks in English and Telugu. If nobody answers, it asks again in Hindi and Tamil.
  - "Telugu" (or "I can speak Telugu") switches the whole app to Telugu, and VaaniCare checks in Telugu: "తెలుగులో కొనసాగించమంటారా?". "అవును" / "yes" continues; "no" asks again.
  - "Yes, I'm okay with Telugu" answers both at once and goes straight on.
  - From then on every screen speaks, shows text and listens in Telugu.
- **Saying the main button's label presses it** on every screen, in every language: for example "అనుమతించండి", "आगे बढ़ें" or "தொடரவும்".
- **Permission alerts** (microphone, speech recognition, location) are read out, then VaaniCare listens for "Allow" or "Don't allow".
- **"Later" on VS1 is always checked first** ("Use touch only?"), because touch only switches the voice off for the rest of setup. In Telugu and Tamil the word for "later" (తర్వాత, பிறகு) also means "next".
- Hands-free listening can be turned off in the test controls ("Listen for the reply after speaking").
- Each screen understands a few answers in all four languages. Some examples:
  - "Telugu" or "తెలుగు" on A0.
  - "Yes" or "first visit" on A1.
  - Reading the application number digit by digit on A2. VaaniCare reads it back and asks "Is that right?".
  - Reading the 6‑digit code on A2c.
  - Name, mobile number, date of birth, gender and consent on A6. Dates work as "10/27/1999", "27 October 1999", "October twenty seventh, nineteen ninety nine" or "27 అక్టోబర్ 1999". VaaniCare reads the date back with the month as a word ("27 October 1999. Is that right?"), so day and month can't be mixed up.
- "Repeat" (మళ్ళీ, फिर से, மீண்டும்) and "back" work on every screen.
- Talking interrupts VaaniCare, the same as a real voice assistant.

**Demo data:** the application number `SRH-2024-0718` finds Priya Sharma; any other number shows "not found". Any 6‑digit code verifies. A fake SMS with the code appears, and tapping it fills the code in.

### Test controls (left panel)

The left panel is for the moderator and is not part of the app. It lets you:

- jump to any screen;
- change the language;
- switch voice engine;
- change the speech speed;
- see which languages have a voice on this device;
- download a **session log**: a JSON file of every screen, tap, spoken line and heard phrase, with timestamps, ready for your test notes.

## Choosing the voice: two engines

| | Device voice (default) | Open‑source server |
|---|---|---|
| Setup | None | Python, model download of several GB |
| Speaks | The device's own voices | AI4Bharat **Indic Parler‑TTS** (Apache‑2.0) |
| Listens | The browser's speech recognition | **Whisper** via faster‑whisper (MIT) |
| Telugu, Hindi, Tamil | Good on macOS, iOS and Edge. Varies on Android Chrome | Yes, plus Kannada and 17 more Indian languages |
| Same voice on every device | No | Yes |
| Works offline | Partly | Yes, after the model download |

### Getting a good voice in all four languages

**The app picks the server automatically** when it is running and you have not
chosen an engine yourself, because a phone or laptop often has no Telugu or
Tamil voice at all — and without one VaaniCare simply stays silent in that
language.

**Option 1 — the open-source server (best, same on every device).**

```bash
./voice-server/run.sh
```

First run builds a virtualenv and downloads several GB of models, so give it
time. On Apple Silicon the speech model runs on the GPU through MPS; speech
recognition stays on the CPU because CTranslate2 has no MPS backend.

> **One-time step: the voice model is gated.** `ai4bharat/indic-parler-tts` is a
> gated repo on Hugging Face, so the download returns 401 until you have
> accepted its licence. Sign in, open
> [the model page](https://huggingface.co/ai4bharat/indic-parler-tts) and accept
> (one click), create a read token at
> [settings/tokens](https://huggingface.co/settings/tokens), and put it in
> `voice-server/.env`:
>
> ```
> HF_TOKEN=hf_xxxxxxxx
> ```
>
> `.env` is git-ignored; `.env.example` shows the shape. Speech *recognition*
> (faster-whisper) is not gated and needs no token.
>
> Until the token is there, `/health` reports `ttsReady: false`, the app stays
> on the device voices rather than switching to a server that cannot speak, and
> `/tts` returns a message saying exactly this.

Then warm the cache before a demo:

```bash
npm run precache:voice
```

This generates every spoken line in English, Telugu, Hindi and Tamil and leaves
them in the server's disk cache, so during the demo each line plays instantly
instead of taking a few seconds to synthesise. Without this the app sounds like
it is stalling. Options: `--langs en,te`, `--gender both`, `--all`, `--base <url>`.

**Option 2 — better device voices (no server).** macOS and iOS ship one compact
voice per Indian language (Geeta for Telugu, Lekha for Hindi, Vani for Tamil).
They work, but they sound robotic. Download the enhanced versions in
**System Settings → Accessibility → Spoken Content → System Voice → Manage
Voices** (on iOS, Settings → Accessibility → Spoken Content → Voices) and the
same app sounds markedly smoother with no other change.

If the server cannot be reached, the app falls back to the device voice, so a
session never stalls.

## Which open-source voice agent to use

For **this onboarding prototype**, the scripted approach above is the right choice. Every line is designed, so you test *your* content and flow, not an AI's improvisation. Answers are predictable across participants, which matters for comparing sessions.

When you move to **free conversation** (the Ask screen, "Where is the lab?"), use a real‑time agent framework. The recommended open-source stack:

- **Framework:** **Pipecat** (BSD‑2, Python, by Daily). It handles streaming audio, turn‑taking and interruptions, and connects any speech‑to‑text, language model and text‑to‑speech. **LiveKit Agents** (Apache‑2.0) is an equally good alternative if you want WebRTC rooms and telephony.
- **Listening:** **Whisper large‑v3‑turbo** (faster‑whisper) handles all four languages well. For the best Telugu and Tamil accuracy, try **AI4Bharat IndicConformer**.
- **Thinking:**
  - **Llama 3.1 8B** or **Gemma 2 9B**, run locally through Ollama;
  - **Sarvam‑1**, which is tuned for Indian languages.
  - Give it the hospital's room and visit data as context.
- **Speaking:**
  - **Indic Parler‑TTS**, the model this server already uses.
  - **Kokoro‑82M** for very fast English and Hindi.
  - **Piper** for small, offline English voices.

The `voice-server` here already supplies the listening and speaking parts. Adding Pipecat and a language model on top gives you the free‑conversation Ask flow without changing the app.

## Files

```
src/i18n.ts              every on-screen and spoken string, in 4 languages
src/screens.tsx          the onboarding screens and what each understands
src/rx.tsx               Home hub and the 4 prescription-reader screens
src/prescription.ts      parsing a prescription, and saying it in plain words
src/ocr.ts               Tesseract worker, camera capture, image clean-up
src/voice/engines.ts     device voice and open-source server engines
src/voice/parse.ts       intent words, number parsing (digits, number words, native digits)
src/voice/VoiceProvider  speaking, hold-to-talk, repeat, barge-in
src/flow.tsx             screen order, back stack, session data
src/App.tsx              phone frame and test controls
scripts/setup-ocr.mjs    copies the Tesseract runtime out of node_modules on install
public/tessdata/         English language data for OCR (committed, 10 MB)
public/sample-prescription.svg  a printable sample you can actually scan
voice-server/            Whisper + Indic Parler-TTS server (FastAPI)
```

## Reading a prescription

`H0 Home → P1 confirm → P2 camera → P3 OCR → P4 read out`

Text recognition is **Tesseract** compiled to WebAssembly, running in a worker
in the browser. The photo never leaves the device, there is no API key, and
after `npm install` there is no network call: the worker, the wasm core and the
English language data are all served by this app from `public/`.

The captured frame is converted to high-contrast greyscale before recognition,
which is what Tesseract reads best off a phone camera. Long lines that the
camera wraps are stitched back together before parsing, so a duration on the
wrapped half of a line is not lost.

**What it will not do.** It never invents medical content. Every spoken sentence
either repeats what was printed or says plainly that something was not printed.
If the dose, the timing or the number of days is missing, it says so and points
at the pharmacist. A medicine's purpose is given only for the clearly labelled
sample medicines; for any other drug it refuses rather than guessing. Below 55%
confidence it does not read the result at all — it offers a retry or the sample.

To test without a real prescription, open `public/sample-prescription.svg` on
another screen (or print it) and scan that. "Use the sample prescription" on P2
skips the camera entirely.

## Why the speech does not stutter

Two things in `src/voice/engines.ts` decide whether a long line sounds like one
sentence or like a machine reading fragments:

- **Where a line is cut.** The splitter only breaks at `.` `!` `?` `।` when a
  space follows, so `0.5 mg` and `12.03.2025` are never torn in half — getting
  that wrong has VaaniCare read a dose as two separate thoughts. Pieces ending
  on an abbreviation (`Dr.`) or too short to be a sentence are glued to the one
  before.
- **How the pieces are played.** Every piece is queued in one go rather than
  waiting for each to finish before starting the next, so the synthesiser runs
  them back to back with no gap in the middle of a paragraph.

## Known limits

- **Translations** are a first draft. Have a native speaker check the Telugu, Hindi and Tamil text in `src/i18n.ts` before testing with participants.
- **Kannada** is "text only for now" in the design. The screens fall back to English text, and VaaniCare stays silent.
- **Microphone permission comes earlier now.** Because VaaniCare listens on the language screen, the browser asks for the microphone there, before VS2 explains it. Turn hands-free listening off if you want to test the original order.
- **Speaking "Telugu" in Telugu** on the language screen is recognised by the English (India) recogniser, which usually writes it as "Telugu". After the switch, recognition runs in Telugu.
- **iPhone system alerts** (microphone, speech, location) are drawn as in the design. Tapping Allow on the microphone alert also asks the browser for the real microphone.
- **Handwritten prescriptions** are not read. Tesseract is built for printed
  text; on handwriting it reports low confidence and offers a retry, which is
  the intended behaviour, but it will not transcribe the handwriting.
- **OCR is English only.** A prescription printed in Telugu or Tamil script will
  not be recognised, even though VaaniCare explains the result in those
  languages. Adding a language is a matter of dropping another `.traineddata.gz`
  into `public/tessdata`.
- **Navigation, my visit, appointments, recording, payments and help are built
  as full flows on demo data.** What is simulated: indoor positioning (no BLE
  beacon or QR scan, so N3 always locates you unless location was refused), the
  hospital queue, diary and billing system, the UPI payment (nothing is charged
  and no bank detail is asked for), and the recorded audio (C2 keeps the length,
  not the sound). Everything the patient hears and every branch is real.
  The whole hospital is `src/hospital.ts` — one file to swap for a real one.
