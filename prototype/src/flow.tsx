import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { tr, type Key } from './i18n';
import type { Prescription } from './prescription';
import { log, resetLog, setLogScreen } from './log';
import { useVoice, type Line } from './voice/VoiceProvider';

export type ScreenId =
  | 'start' | 'L0' | 'A0' | 'A0b'
  | 'VS1' | 'VS2' | 'VS2b' | 'VS3' | 'VS4' | 'VS5' | 'VS6' | 'VS7'
  | 'A5' | 'A1' | 'A2' | 'A2b' | 'A2c' | 'L1' | 'A3' | 'A6' | 'A4'
  | 'H0' | 'P1' | 'P2' | 'P3' | 'P4'
  | 'NT' | 'ST'
  | 'N1' | 'N2' | 'N3' | 'N4' | 'N5'
  | 'V1' | 'V2'
  | 'B0' | 'B1' | 'B2' | 'B3' | 'B4' | 'B5' | 'B6'
  | 'C1' | 'C2' | 'C3'
  | 'Y1' | 'Y2' | 'Y3'
  | 'HP' | 'HA' | 'HD' | 'SOS'
  | 'END';

export const SCREENS: { id: ScreenId; name: string }[] = [
  { id: 'start', name: 'Start (moderator)' },
  { id: 'L0', name: 'L0 Launch' },
  { id: 'A0', name: 'A0 Language & voice' },
  { id: 'A0b', name: 'A0b Choose my voice' },
  { id: 'VS1', name: 'VS1 Voice setup intro' },
  { id: 'VS2', name: 'VS2 Microphone' },
  { id: 'VS2b', name: 'VS2b Microphone off' },
  { id: 'VS3', name: 'VS3 Speech recognition' },
  { id: 'VS4', name: 'VS4 Voice data' },
  { id: 'VS5', name: 'VS5 Can you hear me?' },
  { id: 'VS6', name: 'VS6 Location' },
  { id: 'VS7', name: 'VS7 Voice guide ready' },
  { id: 'A5', name: 'A5 Permissions (touch only)' },
  { id: 'A1', name: 'A1 Welcome' },
  { id: 'A2', name: 'A2 Application number' },
  { id: 'A2b', name: 'A2b Not found' },
  { id: 'A2c', name: 'A2c Verify code' },
  { id: 'L1', name: 'L1 Finding records' },
  { id: 'A3', name: 'A3 Records found' },
  { id: 'A6', name: 'A6 New patient' },
  { id: 'A4', name: 'A4 Profile ready' },
  { id: 'H0', name: 'H0 Home' },
  { id: 'P1', name: 'P1 Prescription — confirm' },
  { id: 'P2', name: 'P2 Prescription — camera' },
  { id: 'P3', name: 'P3 Prescription — reading' },
  { id: 'P4', name: 'P4 Prescription — read out' },
  { id: 'N1', name: 'N1 Navigate — where to' },
  { id: 'N2', name: 'N2 Navigate — destination' },
  { id: 'N3', name: 'N3 Navigate — locating you' },
  { id: 'N4', name: 'N4 Navigate — walking' },
  { id: 'N5', name: 'N5 Navigate — arrived' },
  { id: 'V1', name: 'V1 My visit — journey' },
  { id: 'V2', name: 'V2 My visit — token' },
  { id: 'B0', name: 'B0 Appointments' },
  { id: 'B1', name: 'B1 Book — department' },
  { id: 'B2', name: 'B2 Book — doctor' },
  { id: 'B3', name: 'B3 Book — day' },
  { id: 'B4', name: 'B4 Book — time' },
  { id: 'B5', name: 'B5 Book — confirm' },
  { id: 'B6', name: 'B6 Book — done' },
  { id: 'C1', name: 'C1 Recording — consent' },
  { id: 'C2', name: 'C2 Recording — running' },
  { id: 'C3', name: 'C3 Recording — saved' },
  { id: 'Y1', name: 'Y1 Bills' },
  { id: 'Y2', name: 'Y2 Pay by UPI' },
  { id: 'Y3', name: 'Y3 Paid' },
  { id: 'HP', name: 'HP Help — what kind' },
  { id: 'HA', name: 'HA Help — on the way' },
  { id: 'HD', name: 'HD Call the help desk' },
  { id: 'SOS', name: 'SOS Emergency' },
  { id: 'NT', name: 'NT Notifications' },
  { id: 'ST', name: 'ST Settings' },
  { id: 'END', name: 'End of prototype' },
];

/**
 * The design puts a Help button on every screen. Two places it must not appear:
 * during onboarding (there is no visit to be helped with yet, and the setup
 * screens are already a guided conversation), and on the help screens
 * themselves, where it would only lead back to where you are.
 */
const NO_HELP: ScreenId[] = [
  'start', 'L0', 'A0', 'A0b', 'VS1', 'VS2', 'VS2b', 'VS3', 'VS4', 'VS5', 'VS6', 'VS7',
  'A5', 'A1', 'A2', 'A2b', 'A2c', 'L1', 'A3', 'A6', 'A4',
  'HP', 'HA', 'HD', 'SOS', 'END',
];
export const showsHelp = (id: ScreenId) => !NO_HELP.includes(id);

type Perm = 'unset' | 'allowed' | 'denied';
export interface Session {
  appNumber: string;
  name: string;
  mobile: string;
  dob: string;
  sex: '' | 'female' | 'male' | 'other';
  consent: boolean;
  mic: Perm;
  speech: Perm;
  location: 'unset' | 'while' | 'once' | 'denied';
  notif: Perm;
  keepQuestions: boolean;
  wakeWord: boolean;
  shareCare: boolean;
  speakSilent: boolean;
  /** The prescription read on P3, shown and answered from on P4. */
  rx: Prescription | null;

  /* ---- Navigation ---- */
  /** Where the patient asked to go (a hospital.ts place id). */
  destId: string | null;
  /** Which step of the route is being spoken. */
  navStep: number;
  /** True once the patient has said they are lost, so N4 shows the recover state. */
  navLost: boolean;
  /** Places already walked to today, newest first — the design's "recent places". */
  recent: string[];

  /* ---- My visit ---- */
  /** Index into STAGES: which part of the visit is happening now. */
  visitStage: number;
  /** The patient asked to be told when their turn is near. */
  tokenAlert: boolean;

  /* ---- Appointments ---- */
  booking: Booking;
  appointments: Appointment[];

  /* ---- Consultation recording ---- */
  /** The doctor has been asked, and said yes. */
  recConsent: boolean;
  /** Minutes of each saved recording. Audio is not kept in the prototype. */
  recordings: number[];

  /* ---- Payments ---- */
  paid: boolean;

  /* ---- Help ---- */
  helpKind: 'guide' | 'read' | 'counter' | 'other' | null;
  /** 0 sent, 1 seen by a staff member, 2 walking to you. */
  helpStage: number;
  sosSent: boolean;

  /* ---- Notifications and settings ---- */
  noticesRead: boolean;
  verbosity: 'short' | 'full';
  vibrate: boolean;
}

export interface Booking {
  dept: string;
  doctor: string;
  day: string;
  time: string;
}

export interface Appointment extends Booking {
  ref: string;
}

const fresh = (): Session => ({
  appNumber: '',
  name: '',
  mobile: '',
  dob: '',
  sex: '',
  consent: false,
  mic: 'unset',
  speech: 'unset',
  location: 'unset',
  notif: 'unset',
  keepQuestions: false,
  wakeWord: false,
  shareCare: false,
  speakSilent: true,
  rx: null,

  destId: null,
  navStep: 0,
  navLost: false,
  recent: [],

  // The demo patient has registered and is waiting for the consultation.
  visitStage: 1,
  tokenAlert: false,

  booking: { dept: '', doctor: '', day: '', time: '' },
  // One appointment already in the diary, so "upcoming" and "cancel" have something to act on.
  appointments: [{ dept: 'cardio', doctor: 'rao', day: '', time: '10:30', ref: 'A 7 1 4' }],

  recConsent: false,
  recordings: [],

  paid: false,

  helpKind: null,
  helpStage: 0,
  sosSent: false,

  noticesRead: false,
  verbosity: 'full',
  vibrate: true,
});

interface FlowCtx {
  screen: ScreenId;
  canGoBack: boolean;
  go: (id: ScreenId, opts?: { replace?: boolean }) => void;
  back: () => void;
  restart: () => void;
  s: Session;
  set: (p: Partial<Session>) => void;
  t: (k: Key, vars?: Record<string, string | number>) => string;
  line: (k: Key, vars?: Record<string, string | number>) => Line;
  miss: () => void;
}

const Ctx = createContext<FlowCtx>(null!);
export const useFlow = () => useContext(Ctx);

export function FlowProvider({ children }: { children: ReactNode }) {
  const v = useVoice();
  const [stack, setStack] = useState<ScreenId[]>(['start']);
  const [s, setS] = useState<Session>(fresh);
  const screen = stack[stack.length - 1];
  setLogScreen(screen); // set during render so the new screen's own effects log under its id

  useEffect(() => {
    log('screen', screen);
  }, [screen]);

  const go = useCallback(
    (id: ScreenId, opts?: { replace?: boolean }) => {
      v.stop();
      setStack((st) => (opts?.replace ? [...st.slice(0, -1), id] : [...st, id]));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [v.stop],
  );

  const back = useCallback(() => {
    v.stop();
    setStack((st) => (st.length > 1 ? st.slice(0, -1) : st));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v.stop]);

  useEffect(() => {
    v.setBack(stack.length > 1 ? back : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stack.length, back]);

  const restart = () => {
    v.stop();
    v.setAutoSpeak(true);
    v.setMicEnabled(true);
    v.setLang('en');
    setS(fresh());
    resetLog();
    log('session', 'restart');
    setStack(['start']);
  };

  const t = (k: Key, vars?: Record<string, string | number>) => tr(v.lang, k, vars);
  const line = (k: Key, vars?: Record<string, string | number>): Line => ({ text: tr(v.lang, k, vars), lang: v.lang });

  const value: FlowCtx = {
    screen,
    canGoBack: stack.length > 1,
    go,
    back,
    restart,
    s,
    set: (p) => setS((x) => ({ ...x, ...p })),
    t,
    line,
    miss: () => v.say([line('say.miss')]),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
