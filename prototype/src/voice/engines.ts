import { langInfo, type Lang } from '../i18n';

export type Gender = 'female' | 'male';
export interface SpeakOpts {
  gender: Gender;
  /**
   * True once the patient has picked a voice themselves. Until then the gender
   * is only a default and the accent wins; after it, their choice wins. See
   * pick() for why that order matters.
   */
  genderChosen?: boolean;
  volume: number; // 0..1
  rate: number; // 0.7..1.3
}

/** Anything that can speak and listen. The app only talks to this interface. */
export interface Engine {
  speak(text: string, lang: Lang, o: SpeakOpts): Promise<void>;
  stop(): void;
  /**
   * Start listening. With `onAutoEnd`, the engine ends the turn by itself when the user
   * stops talking (hands-free turn). Without it, listening runs until listenStop (hold to talk).
   */
  listenStart(lang: Lang, onPartial: (s: string) => void, onAutoEnd?: () => void): Promise<void>;
  listenStop(): Promise<string>;
  /** Stop listening and throw away what was heard. */
  listenAbort(): void;
  /** Other ways the recogniser heard the last turn, best first (may be empty). */
  alternatives?(): string[];
  hasVoice(lang: Lang): boolean;
  unlock(): void;
}

/**
 * Split into sentences so long lines start fast and Chrome does not cut them off.
 *
 * Only cuts at . ! ? । when a space follows, so a decimal dose ("0.5 mg") and a
 * date ("12.03.2025") are never torn in half — getting that wrong would have
 * VaaniCare read "nought point" and "five milligrams" as two separate thoughts.
 * Pieces ending on an abbreviation ("Dr.") or too short to be a sentence are
 * glued onto the one before, so the voice does not stutter between fragments.
 */
/**
 * Chrome's speech synthesis stalls part-way through anything longer than about
 * fifteen seconds, which comes out as the voice breaking up or trailing off
 * mid-sentence. A periodic resume() while speaking keeps it running. It is a
 * no-op in browsers that do not have the bug.
 */
let keepTimer = 0;
function keepAlive() {
  stopKeepAlive();
  keepTimer = window.setInterval(() => {
    if (speechSynthesis.speaking && !speechSynthesis.paused) speechSynthesis.resume();
  }, 9000);
}
function stopKeepAlive() {
  if (keepTimer) window.clearInterval(keepTimer);
  keepTimer = 0;
}

const ABBR = /\b(?:dr|mr|mrs|ms|st|vs|no|approx|etc|mg|ml|mcg|kg|hr|hrs|am|pm)\.$/i;
const MIN_PIECE = 14;

export function sentences(text: string): string[] {
  const t = text.replace(/\s+/g, ' ').trim();
  if (!t) return [];
  const out: string[] = [];
  let buf = '';
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    buf += ch;
    const ends = ch === '.' || ch === '!' || ch === '?' || ch === '\u0964';
    const spaceNext = i + 1 >= t.length || t[i + 1] === ' ';
    if (ends && spaceNext && !ABBR.test(buf) && buf.trim().length >= MIN_PIECE) {
      out.push(buf.trim());
      buf = '';
    }
  }
  const tail = buf.trim();
  if (tail) {
    if (out.length && tail.length < MIN_PIECE) out[out.length - 1] += ' ' + tail;
    else out.push(tail);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* 1. Device engine: the browser's built-in Web Speech API.            */
/*    Zero setup. Voice quality and language coverage depend on the    */
/*    device (Edge and Safari have good Indian-language voices).       */
/* ------------------------------------------------------------------ */

const FEMALE = /female|woman|lekha|veena|kalpana|swara|shruti|pallavi|sapna|neerja|heera|kajal|aditi|raveena|vani|isha|priya|ananya|divya|lalitha|samantha|karen|moira|tessa|serena|zira|aria|jenny|sonia|libby|geeta|kiyara|kanya/i;
const MALE = /\bmale\b|rishi|madhur|mohan|valluvar|gagan|prabhat|hemant|ravi|kiran|daniel|alex|fred|david|mark|guy|ryan|thomas|aaron|arthur|prakash/i;

type SR = any; // SpeechRecognition is not in TypeScript's DOM types yet

export class DeviceEngine implements Engine {
  private token = 0;
  private rec: SR | null = null;
  private finalText = '';
  private interim = '';
  private ended: Promise<void> = Promise.resolve();
  private error = '';
  private alts: string[][] = []; // per final result: every alternative transcript

  voices(): SpeechSynthesisVoice[] {
    return typeof speechSynthesis === 'undefined' ? [] : speechSynthesis.getVoices();
  }

  voicesFor(lang: Lang): SpeechSynthesisVoice[] {
    const base = langInfo(lang).locale.slice(0, 2).toLowerCase();
    return this.voices().filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith(base));
  }

  hasVoice(lang: Lang) {
    return this.voicesFor(lang).length > 0;
  }

  pick(lang: Lang, gender: Gender, genderChosen = false): SpeechSynthesisVoice | null {
    const loc = langInfo(lang).locale.toLowerCase();
    const list = this.voicesFor(lang);
    if (!list.length) return null;
    // By default the region outranks the gender. These patients are Indian; a
    // device holding Rishi (en-IN, male) and Karen (en-AU, female) must pick
    // Rishi, or an Indian patient is read to in an Australian accent.
    //
    // But once the patient has chosen a voice for themselves, their choice
    // outranks the accent — they asked, and this phone may simply have no
    // Indian voice of that gender. (This Mac has exactly one en-IN voice and
    // he is male, which is the case that makes the distinction matter.)
    const score = (v: SpeechSynthesisVoice) => {
      const n = v.name;
      const isF = FEMALE.test(n);
      const isM = !isF && MALE.test(n);
      let s = 0;
      if (v.lang.replace('_', '-').toLowerCase() === loc) s += 10;
      if ((gender === 'female' && isF) || (gender === 'male' && isM)) s += genderChosen ? 12 : 4;
      if (/natural|neural|premium|enhanced|online/i.test(n)) s += 2;
      if (/google/i.test(n)) s += 1;
      return s;
    };
    return [...list].sort((a, b) => score(b) - score(a))[0];
  }

  async speak(text: string, lang: Lang, o: SpeakOpts) {
    if (typeof speechSynthesis === 'undefined') return;
    const voice = this.pick(lang, o.gender, o.genderChosen);
    if (!voice) return; // no voice for this language on this device
    const my = ++this.token;
    const busy = speechSynthesis.speaking || speechSynthesis.pending;
    speechSynthesis.cancel();
    speechSynthesis.resume();
    // Chrome can drop an utterance queued in the same moment as cancel(). Give it a beat.
    if (busy) await new Promise((r) => setTimeout(r, 120));
    const parts = sentences(text);
    if (!parts.length) return;

    // Queue every piece in one go. Waiting for each to end before queueing the
    // next leaves an audible gap mid-paragraph; the synthesiser runs a queue
    // back to back, which is what makes a long line sound like one sentence.
    const run = async (): Promise<boolean> => {
      const pending = parts.map((part, i) => this.utter(part, voice, o, my, i === 0));
      const firstStarted = await pending[0];
      if (!firstStarted) return false;
      await Promise.all(pending);
      return true;
    };

    const started = await run();
    // The voice never started (seen with some Indian-language voices right after the mic closes): try once more.
    if (!started && my === this.token) {
      speechSynthesis.cancel();
      await new Promise((r) => setTimeout(r, 150));
      if (my === this.token) await run();
    }
  }

  /** Speak one sentence. Resolves true if the voice actually started. */
  /**
   * Speak one piece. Resolves true if the voice actually started.
   * `first` is the only piece we expect to begin promptly — the rest sit in the
   * queue behind it, so their watchdogs must not start counting until they do.
   */
  private utter(part: string, voice: SpeechSynthesisVoice, o: SpeakOpts, my: number, first: boolean) {
    return new Promise<boolean>((resolve) => {
      let started = false;
      let safety = 0;
      const u = new SpeechSynthesisUtterance(part);
      u.voice = voice;
      u.lang = voice.lang;
      u.volume = o.volume;
      u.rate = o.rate;
      // Generous cap: Telugu, Hindi and Tamil take longer per character than English, and speed can be 0.5x.
      // Started on speech, not on queueing, or a queued piece would time out while still waiting its turn.
      const armSafety = () => {
        safety = window.setTimeout(() => resolve(started), (4000 + part.length * 160) / Math.min(1, o.rate));
      };
      const noStart = first
        ? window.setTimeout(() => {
            if (!started && my === this.token) {
              window.clearTimeout(safety);
              resolve(false);
            }
          }, 1500)
        : 0;
      const done = () => {
        window.clearTimeout(safety);
        window.clearTimeout(noStart);
        resolve(true);
      };
      u.onstart = () => {
        started = true;
        window.clearTimeout(noStart);
        armSafety();
        keepAlive();
      };
      u.onend = () => {
        stopKeepAlive();
        done();
      };
      u.onerror = (e) => {
        stopKeepAlive();
        if (e.error === 'interrupted' || e.error === 'canceled') return done();
        window.clearTimeout(noStart);
        window.clearTimeout(safety);
        resolve(started);
      };
      speechSynthesis.speak(u);
    });
  }

  stop() {
    this.token++;
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
  }

  unlock() {
    if (typeof speechSynthesis === 'undefined') return;
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    speechSynthesis.speak(u);
  }

  static canListen() {
    return typeof window !== 'undefined' && !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
  }

  async listenStart(lang: Lang, onPartial: (s: string) => void, onAutoEnd?: () => void) {
    const Ctor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Ctor) throw new Error('This browser has no speech recognition. Use Chrome, Edge or Safari, or the open-source voice server.');
    this.finalText = '';
    this.interim = '';
    this.error = '';
    this.alts = [];
    const rec: SR = new Ctor();
    rec.lang = langInfo(lang).locale;
    rec.interimResults = true;
    // Hands-free turn: the browser ends recognition when the user pauses.
    rec.continuous = !onAutoEnd;
    rec.maxAlternatives = 3;
    rec.onresult = (e: any) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) {
          this.finalText += res[0].transcript + ' ';
          this.alts.push(Array.from({ length: res.length }, (_, k) => res[k].transcript as string));
        }
        else interim += res[0].transcript;
      }
      this.interim = interim;
      onPartial((this.finalText + interim).trim());
    };
    rec.onerror = (e: any) => {
      this.error = e.error;
    };
    this.ended = new Promise<void>(
      (res) =>
        (rec.onend = () => {
          res();
          if (this.rec === rec) onAutoEnd?.();
        }),
    );
    this.rec = rec;
    rec.start();
  }

  alternatives() {
    const out: string[] = [];
    const n = Math.max(0, ...this.alts.map((a) => a.length));
    for (let k = 1; k < n; k++) out.push(this.alts.map((a) => a[k] ?? a[0]).join(' ').trim());
    return out.filter(Boolean);
  }

  listenAbort() {
    const rec = this.rec;
    this.rec = null;
    try {
      rec?.abort();
    } catch {
      /* already stopped */
    }
  }

  async listenStop() {
    const rec = this.rec;
    if (!rec) return '';
    this.rec = null;
    try {
      rec.stop();
    } catch {
      /* already stopped */
    }
    await Promise.race([this.ended, new Promise((r) => setTimeout(r, 2500))]);
    if (this.error === 'not-allowed' || this.error === 'service-not-allowed') throw new Error('mic-blocked');
    return (this.finalText + ' ' + this.interim).trim();
  }
}

/* ------------------------------------------------------------------ */
/* 2. Server engine: the open-source voice server in /voice-server.    */
/*    Whisper for listening, AI4Bharat Indic Parler-TTS for speaking.  */
/* ------------------------------------------------------------------ */

const SILENT_WAV = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';

export class ServerEngine implements Engine {
  private audio = typeof Audio !== 'undefined' ? new Audio() : (null as unknown as HTMLAudioElement);
  private token = 0;
  private finishPlay: (() => void) | null = null;
  private cache = new Map<string, Promise<Blob>>();
  private recorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private chunks: Blob[] = [];
  private lang: Lang = 'en';

  constructor(public base: string) {}

  async health(): Promise<{ ok: boolean; info?: any }> {
    try {
      const r = await fetch(`${this.base}/health`, { signal: AbortSignal.timeout(3000) });
      return { ok: r.ok, info: r.ok ? await r.json() : undefined };
    } catch {
      return { ok: false };
    }
  }

  hasVoice(lang: Lang) {
    return langInfo(lang).voice;
  }

  unlock() {
    if (!this.audio) return;
    this.audio.src = SILENT_WAV;
    this.audio.play().catch(() => {});
  }

  private tts(text: string, lang: Lang, gender: Gender) {
    const key = `${lang}|${gender}|${text}`;
    let p = this.cache.get(key);
    if (!p) {
      p = fetch(`${this.base}/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, lang, gender }),
      }).then((r) => {
        if (!r.ok) throw new Error(`TTS ${r.status}`);
        return r.blob();
      });
      p.catch(() => this.cache.delete(key));
      this.cache.set(key, p);
    }
    return p;
  }

  /** Ask the server to generate lines ahead of time so they play instantly. */
  warm(lines: { text: string; lang: Lang }[], gender: Gender) {
    for (const l of lines) for (const s of sentences(l.text)) this.tts(s, l.lang, gender).catch(() => {});
  }

  async speak(text: string, lang: Lang, o: SpeakOpts) {
    const my = ++this.token;
    const parts = sentences(text);
    const blobs = parts.map((p) => this.tts(p, lang, o.gender));
    for (const b of blobs) {
      const blob = await b; // throws if server is down; caller falls back to device voice
      if (my !== this.token) return;
      const url = URL.createObjectURL(blob);
      await new Promise<void>((resolve) => {
        this.finishPlay = resolve;
        this.audio.src = url;
        this.audio.volume = o.volume;
        this.audio.playbackRate = o.rate;
        this.audio.onended = () => resolve();
        this.audio.onerror = () => resolve();
        this.audio.play().catch(() => resolve());
      });
      URL.revokeObjectURL(url);
    }
  }

  stop() {
    this.token++;
    this.audio?.pause();
    this.finishPlay?.();
    this.finishPlay = null;
  }

  async listenStart(lang: Lang, onPartial: (s: string) => void, onAutoEnd?: () => void) {
    this.lang = lang;
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find((m) => MediaRecorder.isTypeSupported(m));
    this.recorder = new MediaRecorder(this.stream, mime ? { mimeType: mime } : undefined);
    this.chunks = [];
    this.recorder.ondataavailable = (e) => e.data.size && this.chunks.push(e.data);
    this.recorder.start();
    onPartial('');
    if (onAutoEnd) this.watchSilence(this.stream, onAutoEnd);
  }

  /** Simple voice-activity detection: end the turn after ~1 s of quiet once the user has spoken. */
  private vad: { ctx: AudioContext; timer: number } | null = null;
  private watchSilence(stream: MediaStream, onEnd: () => void) {
    const ctx = new AudioContext();
    const src = ctx.createMediaStreamSource(stream);
    const an = ctx.createAnalyser();
    an.fftSize = 1024;
    src.connect(an);
    const buf = new Float32Array(an.fftSize);
    const started = Date.now();
    let spoke = false;
    let quietSince = 0;
    const timer = window.setInterval(() => {
      an.getFloatTimeDomainData(buf);
      let sum = 0;
      for (const x of buf) sum += x * x;
      const rms = Math.sqrt(sum / buf.length);
      const now = Date.now();
      if (rms > 0.02) {
        spoke = true;
        quietSince = 0;
      } else if (spoke) {
        quietSince ||= now;
      }
      const done = (spoke && quietSince && now - quietSince > 1000) || (!spoke && now - started > 7000) || now - started > 15000;
      if (done) {
        this.stopVad();
        onEnd();
      }
    }, 100);
    this.vad = { ctx, timer };
  }
  private stopVad() {
    if (!this.vad) return;
    clearInterval(this.vad.timer);
    this.vad.ctx.close().catch(() => {});
    this.vad = null;
  }

  listenAbort() {
    this.stopVad();
    const rec = this.recorder;
    this.recorder = null;
    try {
      rec?.stop();
    } catch {
      /* already stopped */
    }
    this.stream?.getTracks().forEach((t) => t.stop());
  }

  async listenStop() {
    this.stopVad();
    const rec = this.recorder;
    if (!rec) return '';
    this.recorder = null;
    const stopped = new Promise<void>((r) => (rec.onstop = () => r()));
    rec.stop();
    await stopped;
    this.stream?.getTracks().forEach((t) => t.stop());
    const type = rec.mimeType || 'audio/webm';
    const blob = new Blob(this.chunks, { type });
    if (blob.size < 2000) return '';
    const form = new FormData();
    form.append('file', blob, type.includes('mp4') ? 'speech.m4a' : 'speech.webm');
    form.append('lang', this.lang);
    const r = await fetch(`${this.base}/stt`, { method: 'POST', body: form });
    if (!r.ok) throw new Error(`STT ${r.status}`);
    const j = await r.json();
    return (j.text ?? '').trim();
  }
}
