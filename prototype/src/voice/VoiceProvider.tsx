import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { langInfo, LANGS, tr, type Lang } from '../i18n';
import { log } from '../log';
import { DeviceEngine, ServerEngine, type Engine, type Gender } from './engines';
import { has, saysLabel } from './parse';

export interface Line {
  text: string;
  lang: Lang;
}
export type Handler = (text: string) => boolean; // return true when the screen handled it
/** Called when a hands-free turn ends with silence. `n` counts silences on this screen. Return true if the screen responded. */
export type SilenceHandler = (n: number) => boolean;
export interface SayOpts {
  /** Open the mic for the user's reply when VaaniCare finishes speaking. Default: yes, if the screen listens. */
  listen?: boolean;
}
/** The screen's main button, so saying its label works on every screen, in every language. */
export interface PrimaryAction {
  label: string;
  run: () => void;
  disabled?: boolean;
}
export type EngineKind = 'device' | 'server';
export type ServerStatus = 'off' | 'checking' | 'ok' | 'down';

interface VoiceCtx {
  engineKind: EngineKind;
  setEngineKind: (k: EngineKind) => void;
  serverUrl: string;
  setServerUrl: (u: string) => void;
  serverStatus: ServerStatus;
  lang: Lang;
  setLang: (l: Lang) => void;
  gender: Gender;
  setGender: (g: Gender) => void;
  volume: number;
  setVolume: (v: number) => void;
  rate: number;
  setRate: (r: number) => void;
  autoSpeak: boolean;
  setAutoSpeak: (b: boolean) => void;
  micEnabled: boolean;
  setMicEnabled: (b: boolean) => void;
  /** Hands-free: after VaaniCare speaks, listen for the reply without holding the mic. */
  autoListen: boolean;
  setAutoListen: (b: boolean) => void;

  speaking: boolean;
  listening: boolean;
  /** True while a hands-free turn is listening (rather than hold-to-talk). */
  handsFree: boolean;
  transcribing: boolean;
  partial: string;
  heard: { text: string; at: number } | null;
  error: string;

  /** Speak lines in order. Resolves true if it finished, false if something interrupted it. */
  say: (lines: Line[], opts?: SayOpts) => Promise<boolean>;
  replay: () => void;
  stop: () => void;
  micDown: () => void;
  micUp: () => void;
  setScreen: (lines: Line[] | null, handler: Handler | null, onSilence?: SilenceHandler | null) => void;
  setBack: (fn: (() => void) | null) => void;
  setPrimary: (p: PrimaryAction | null) => void;
  unlock: () => void;
  warm: (lines: Line[]) => void;
  deviceVoices: Record<Lang, string[]>;
  canListen: boolean;
}

const Ctx = createContext<VoiceCtx>(null!);
export const useVoice = () => useContext(Ctx);

const device = new DeviceEngine();

const stored = <T,>(k: string, d: T): T => {
  try {
    const v = localStorage.getItem('wm.' + k);
    return v == null ? d : (JSON.parse(v) as T);
  } catch {
    return d;
  }
};
const store = (k: string, v: unknown) => {
  try {
    localStorage.setItem('wm.' + k, JSON.stringify(v));
  } catch {
    /* private mode */
  }
};

export function VoiceProvider({ children }: { children: ReactNode }) {
  const [engineKind, setEngineKindS] = useState<EngineKind>(() => stored('engine', 'device'));
  const [serverUrl, setServerUrlS] = useState<string>(() => stored('server', '/voice'));
  const [serverStatus, setServerStatus] = useState<ServerStatus>('off');
  const [lang, setLangS] = useState<Lang>('en');
  const [gender, setGenderS] = useState<Gender>('female');
  const [volume, setVolumeS] = useState(0.9);
  // Normal speed (1x) by default. Change it in the test controls.
  const [rate, setRateS] = useState<number>(() => stored('rate.v3', 1));
  const [autoSpeak, setAutoSpeakS] = useState(true);
  const [micEnabled, setMicEnabled] = useState(true);
  const [autoListen, setAutoListenS] = useState<boolean>(() => stored('autoListen', true));
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [handsFree, setHandsFree] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [partial, setPartial] = useState('');
  const [heard, setHeard] = useState<{ text: string; at: number } | null>(null);
  const [error, setError] = useState('');
  const [deviceVoices, setDeviceVoices] = useState<Record<Lang, string[]>>({ en: [], te: [], hi: [], ta: [], kn: [] });

  // Refs mirror state so the stable callbacks below always read current values.
  const canListen = engineKind === 'server' || DeviceEngine.canListen();
  // True once the patient has picked a voice themselves, which changes how the
  // engine weighs gender against accent.
  const [genderChosen, setGenderChosen] = useState(false);
  const R = useRef({ lang, gender, genderChosen, volume, rate, autoSpeak, engineKind, autoListen, micEnabled, canListen });
  R.current = { lang, gender, genderChosen, volume, rate, autoSpeak, engineKind, autoListen, micEnabled, canListen };

  const server = useMemo(() => new ServerEngine(serverUrl.replace(/\/$/, '')), [serverUrl]);
  const engine = useRef<Engine>(device);
  engine.current = engineKind === 'server' ? server : device;

  const sayToken = useRef(0);
  const lastLines = useRef<Line[]>([]);
  const screenLines = useRef<Line[] | null>(null);
  const handler = useRef<Handler | null>(null);
  const silenceHandler = useRef<SilenceHandler | null>(null);
  const backFn = useRef<(() => void) | null>(null);
  const primary = useRef<PrimaryAction | null>(null);
  const listeningRef = useRef(false);
  const handsFreeRef = useRef(false);
  const turnTimer = useRef<number | undefined>(undefined);
  const turnCap = useRef<number | undefined>(undefined);
  const misses = useRef(0); // not-understood replies in a row on this screen
  const silences = useRef(0); // hands-free turns with no speech on this screen

  // Device voices load asynchronously.
  useEffect(() => {
    if (typeof speechSynthesis === 'undefined') return;
    const load = () => {
      const map = { en: [], te: [], hi: [], ta: [], kn: [] } as Record<Lang, string[]>;
      for (const l of LANGS) map[l.id] = device.voicesFor(l.id).map((v) => v.name);
      setDeviceVoices(map);
    };
    load();
    speechSynthesis.addEventListener('voiceschanged', load);
    return () => speechSynthesis.removeEventListener('voiceschanged', load);
  }, []);

  // Check the open-source server when it is selected.
  useEffect(() => {
    if (engineKind !== 'server') return setServerStatus('off');
    let alive = true;
    setServerStatus('checking');
    server.health().then((h) => alive && setServerStatus(h.ok ? 'ok' : 'down'));
    return () => {
      alive = false;
    };
  }, [engineKind, server]);

  // With no saved preference, use the open-source voice server if it is running.
  // It has a real voice for all four languages; a phone or laptop often has no
  // Telugu or Tamil voice at all, and then VaaniCare would simply stay silent.
  // Set with the raw setter so this stays an automatic choice, not a saved one.
  useEffect(() => {
    let chosen = false;
    try {
      if (localStorage.getItem('wm.engine') != null) return;
    } catch {
      /* no storage — probe anyway */
    }
    let alive = true;
    server.health().then((h) => {
      // Only switch if the server can actually speak. It answers /health even
      // when the voice model is missing or gated, and a server that cannot
      // speak is worse than none: every line would fail before falling back.
      if (alive && h.ok && h.info?.ttsReady !== false && !chosen) {
        chosen = true;
        setEngineKindS('server');
      }
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cancelTurn = useCallback(() => {
    window.clearTimeout(turnTimer.current);
    window.clearTimeout(turnCap.current);
    if (handsFreeRef.current && listeningRef.current) {
      engine.current.listenAbort();
      listeningRef.current = false;
      setListening(false);
      setPartial('');
    }
    handsFreeRef.current = false;
    setHandsFree(false);
  }, []);

  const stopAll = useCallback(() => {
    sayToken.current++;
    cancelTurn();
    device.stop();
    server.stop();
    setSpeaking(false);
  }, [server, cancelTurn]);

  // Set below; lets say() hand the turn to the user without a dependency cycle.
  const beginTurn = useRef<() => void>(() => {});

  const say = useCallback(
    async (lines: Line[], opts?: SayOpts) => {
      stopAll();
      const my = sayToken.current;
      lastLines.current = lines;
      const playable = lines.filter((l) => l.text && langInfo(l.lang).voice);
      if (!playable.length) return true;
      setSpeaking(true);
      for (const l of playable) {
        if (my !== sayToken.current) return false;
        log('say', `[${l.lang}] ${l.text}`);
        const o = { gender: R.current.gender, genderChosen: R.current.genderChosen, volume: R.current.volume, rate: R.current.rate };
        try {
          await engine.current.speak(l.text, l.lang, o);
        } catch (e) {
          // Server unreachable: fall back to the device voice so the session keeps going.
          log('error', `speak failed (${String(e)}), using device voice`);
          if (my !== sayToken.current) return false;
          await device.speak(l.text, l.lang, o);
        }
      }
      if (my !== sayToken.current) return false;
      setSpeaking(false);
      // Hand the turn to the user. The short pause stops the mic catching the end of VaaniCare's own voice,
      // and lets a screen that navigates right after speaking cancel the turn first.
      const wantsReply = opts?.listen ?? !!handler.current;
      if (wantsReply && R.current.autoListen && R.current.micEnabled && R.current.canListen) {
        window.clearTimeout(turnTimer.current);
        turnTimer.current = window.setTimeout(() => beginTurn.current(), 400);
      }
      return true;
    },
    [stopAll],
  );

  const replay = useCallback(() => {
    const lines = lastLines.current.length ? lastLines.current : screenLines.current;
    if (lines) say(lines);
  }, [say]);

  /** Ends a listening turn (hold-to-talk release, or the engine detecting the user stopped) and acts on it. */
  const finishListen = useCallback(async () => {
    if (!listeningRef.current) return;
    const auto = handsFreeRef.current;
    listeningRef.current = false;
    handsFreeRef.current = false;
    window.clearTimeout(turnCap.current);
    setListening(false);
    setHandsFree(false);
    setTranscribing(true);
    let text = '';
    try {
      text = await engine.current.listenStop();
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(msg === 'mic-blocked' ? 'Microphone is blocked in the browser. Allow it from the address bar.' : msg);
      log('error', `listen failed: ${msg}`);
    }
    setTranscribing(false);
    setPartial('');
    setHeard({ text, at: Date.now() });
    log('heard', `${auto ? '[hands-free] ' : ''}${text || '(nothing)'}`);
    const lang = R.current.lang;
    if (!text) {
      // Silence: let the screen re-ask once if it wants to; otherwise wait quietly for a tap or the mic button.
      silences.current++;
      if (auto && silenceHandler.current) silenceHandler.current(silences.current);
      return;
    }
    // Try what the recogniser heard best first, then its other guesses (Indian-language recognisers often
    // put the right words in a second guess).
    const guesses = [text, ...(engine.current.alternatives?.() ?? [])].filter((g, i, a) => g && a.indexOf(g) === i);
    let ok = false;
    for (const g of guesses) {
      if (handler.current?.(g)) {
        ok = true;
        if (g !== text) log('intent', `matched alternative: ${g}`);
        break;
      }
    }
    // Saying the main button's label presses it, on every screen and in every language.
    const p = primary.current;
    if (!ok && p && !p.disabled && guesses.some((g) => saysLabel(g, p.label))) {
      log('intent', `button: ${p.label}`);
      p.run();
      ok = true;
    }
    if (!ok && has(text, 'repeat')) {
      log('intent', 'repeat');
      replay();
      ok = true;
    }
    if (!ok && has(text, 'back') && backFn.current) {
      log('intent', 'back');
      backFn.current();
      ok = true;
    }
    if (ok) {
      misses.current = 0;
      return;
    }
    misses.current++;
    log('intent', `not understood (${misses.current})`);
    // Ask again and listen, but only twice in a row, so VaaniCare never keeps talking at the user.
    say([{ text: tr(lang, 'say.miss'), lang }], { listen: misses.current < 2 });
  }, [replay, say]);

  const startListen = useCallback(
    async (auto: boolean) => {
      if (listeningRef.current) return;
      if (!auto) stopAll(); // barge-in: holding the mic interrupts VaaniCare
      listeningRef.current = true;
      handsFreeRef.current = auto;
      setHandsFree(auto);
      setError('');
      setPartial('');
      setListening(true);
      try {
        await engine.current.listenStart(R.current.lang, setPartial, auto ? () => finishListen() : undefined);
        // Safety cap for a hands-free turn, in case the engine never reports the end.
        if (auto) turnCap.current = window.setTimeout(() => finishListen(), 12000);
      } catch (e) {
        listeningRef.current = false;
        handsFreeRef.current = false;
        setListening(false);
        setHandsFree(false);
        const msg = e instanceof Error ? e.message : String(e);
        setError(msg);
        log('error', `listen failed: ${msg}`);
      }
    },
    [stopAll, finishListen],
  );
  beginTurn.current = () => {
    log('turn', 'listening for reply');
    startListen(true);
  };

  const micDown = useCallback(() => {
    // Pressing the mic during a hands-free turn just keeps that turn going; releasing ends it.
    if (listeningRef.current) return;
    startListen(false);
  }, [startListen]);

  const micUp = useCallback(() => {
    finishListen();
  }, [finishListen]);

  const setScreen = useCallback((lines: Line[] | null, h: Handler | null, onSilence?: SilenceHandler | null) => {
    screenLines.current = lines;
    handler.current = h;
    silenceHandler.current = onSilence ?? null;
    misses.current = 0;
    silences.current = 0;
    if (lines) lastLines.current = lines;
  }, []);

  const value: VoiceCtx = {
    engineKind,
    setEngineKind: (k) => {
      stopAll();
      setEngineKindS(k);
      store('engine', k);
    },
    serverUrl,
    setServerUrl: (u) => {
      setServerUrlS(u);
      store('server', u);
    },
    serverStatus,
    lang,
    setLang: setLangS,
    gender,
    setGender: (g: Gender) => {
      setGenderS(g);
      setGenderChosen(true);
    },
    volume,
    setVolume: (v) => setVolumeS(Math.max(0.1, Math.min(1, v))),
    rate,
    setRate: (r) => {
      setRateS(r);
      store('rate.v3', r);
    },
    autoSpeak,
    setAutoSpeak: setAutoSpeakS,
    micEnabled,
    setMicEnabled,
    autoListen,
    setAutoListen: (b) => {
      if (!b) cancelTurn();
      setAutoListenS(b);
      store('autoListen', b);
    },
    speaking,
    listening,
    handsFree,
    transcribing,
    partial,
    heard,
    error,
    say,
    replay,
    stop: stopAll,
    micDown,
    micUp,
    setScreen,
    setBack: (fn) => (backFn.current = fn),
    setPrimary: (p) => (primary.current = p),
    unlock: () => {
      device.unlock();
      server.unlock();
    },
    warm: (lines) => server.warm(lines, R.current.gender),
    deviceVoices,
    canListen,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/**
 * Per-screen voice behaviour: speak the screen's lines when it opens (if auto-speak is on),
 * then listen for the reply (if hands-free is on and the screen understands speech),
 * and route anything the user says to this screen's handler.
 */
export function useScreenVoice(lines: Line[] | null, onHeard?: Handler, onSilence?: SilenceHandler) {
  const v = useVoice();
  const h = useRef(onHeard);
  h.current = onHeard;
  const sh = useRef(onSilence);
  sh.current = onSilence;
  useEffect(() => {
    v.setScreen(
      lines,
      onHeard ? (t) => (h.current ? h.current(t) : false) : null,
      onSilence ? (n) => (sh.current ? sh.current(n) : false) : null,
    );
    if (lines && v.autoSpeak) v.say(lines);
    return () => v.setScreen(null, null, null);
    // Runs once per screen mount; screens are keyed by id.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
