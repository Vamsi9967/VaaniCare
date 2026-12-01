// Session log for user testing: every screen, tap, spoken line and heard phrase, with timestamps.

export interface LogEvent {
  t: number; // ms since session start
  at: string; // ISO time
  screen: string;
  type: 'screen' | 'tap' | 'say' | 'heard' | 'intent' | 'turn' | 'error' | 'session';
  detail: string;
}

let events: LogEvent[] = [];
let started = Date.now();
let screen = 'start';
const subs = new Set<() => void>();

export function log(type: LogEvent['type'], detail = '') {
  events = [...events, { t: Date.now() - started, at: new Date().toISOString(), screen, type, detail }];
  subs.forEach((f) => f());
}

export function setLogScreen(id: string) {
  screen = id;
}

export function resetLog() {
  events = [];
  started = Date.now();
  subs.forEach((f) => f());
}

export function getLog() {
  return events;
}

export function subscribeLog(f: () => void) {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
}

export function downloadLog(meta: Record<string, unknown>) {
  const blob = new Blob([JSON.stringify({ ...meta, events }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `vaanicare-session-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}
