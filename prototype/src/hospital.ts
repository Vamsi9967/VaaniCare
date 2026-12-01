// The demo hospital: Sunrise Hospital, Hyderabad.
//
// Everything in this file is INVENTED DEMO DATA for the prototype — rooms,
// doctors, tokens, bills, routes. It is not a real hospital and nothing here is
// medical advice. It lives in one file so a real deployment can swap it for a
// hospital's own directory, beacon map and queue API without touching a screen.
//
// Names of places and people are i18n keys, not strings, because VaaniCare
// speaks them aloud: "Cardiology" has to be said in Telugu to a Telugu speaker.

import type { Key } from './i18n';

export type PlaceKind = 'dept' | 'counter' | 'facility';

export interface Place {
  id: string;
  kind: PlaceKind;
  /** Spoken and printed name. */
  name: Key;
  /** 0 = ground floor. */
  floor: number;
  /** Room 204, Counter 3 — whichever applies. */
  room?: number;
  counter?: number;
  /** Walking distance from where the patient is standing now, in metres. */
  metres: number;
  /** A step-free route exists (lift, no stairs). Every route here is step-free. */
  stepFree: boolean;
  icon: string;
}

export const PLACES: Place[] = [
  { id: 'cardio',   kind: 'dept',     name: 'pl.cardio',   floor: 2, room: 204, metres: 120, stepFree: true, icon: 'heart' },
  { id: 'genmed',   kind: 'dept',     name: 'pl.genmed',   floor: 1, room: 112, metres: 80,  stepFree: true, icon: 'person' },
  { id: 'ortho',    kind: 'dept',     name: 'pl.ortho',    floor: 2, room: 218, metres: 140, stepFree: true, icon: 'person' },
  { id: 'eye',      kind: 'dept',     name: 'pl.eye',      floor: 1, room: 108, metres: 70,  stepFree: true, icon: 'eye' },
  { id: 'lab',      kind: 'counter',  name: 'pl.lab',      floor: 1, counter: 2, metres: 60, stepFree: true, icon: 'scan' },
  { id: 'pharmacy', kind: 'counter',  name: 'pl.pharmacy', floor: 0, counter: 5, metres: 45, stepFree: true, icon: 'meds' },
  { id: 'reg',      kind: 'counter',  name: 'pl.reg',      floor: 0, counter: 3, metres: 25, stepFree: true, icon: 'doc' },
  { id: 'billing',  kind: 'counter',  name: 'pl.billing',  floor: 0, counter: 7, metres: 35, stepFree: true, icon: 'doc' },
  { id: 'washroom', kind: 'facility', name: 'pl.washroom', floor: 0, metres: 20, stepFree: true, icon: 'pin' },
  { id: 'lift',     kind: 'facility', name: 'pl.lift',     floor: 0, metres: 15, stepFree: true, icon: 'arrow' },
  { id: 'water',    kind: 'facility', name: 'pl.water',    floor: 0, metres: 18, stepFree: true, icon: 'pin' },
  { id: 'waiting',  kind: 'facility', name: 'pl.waiting',  floor: 0, metres: 30, stepFree: true, icon: 'person' },
  { id: 'exit',     kind: 'facility', name: 'pl.exit',     floor: 0, metres: 40, stepFree: true, icon: 'arrow' },
];

export const place = (id: string) => PLACES.find((p) => p.id === id)!;

/** What VaaniCare says after the place name: "Room 204, second floor". */
export function placeWhere(p: Place, t: (k: Key, v?: Record<string, string | number>) => string): string {
  const floor = p.floor === 0 ? t('nav.ground') : t('nav.floor', { n: p.floor });
  if (p.room) return `${t('nav.room', { n: p.room })}, ${floor}`;
  if (p.counter) return `${t('nav.counter', { n: p.counter })}, ${floor}`;
  return floor;
}

/* ------------------------------------------------------------------ *
 * Routes — one spoken step at a time, the way a sighted companion
 * would give them: a direction, a distance, and a landmark you can feel
 * or hear. Every route here is step-free.
 * ------------------------------------------------------------------ */

export interface Step {
  key: Key;
  vars?: Record<string, string | number>;
}

const liftRoute = (floor: number, room: number): Step[] => [
  { key: 'step.straight', vars: { m: 15 } },
  { key: 'step.lift', vars: { n: floor } },
  { key: 'step.inLift', vars: { n: floor } },
  { key: 'step.outLift' },
  { key: 'step.corridor', vars: { m: 20 } },
  { key: 'step.door', vars: { n: room } },
];

export const ROUTES: Record<string, Step[]> = {
  cardio: liftRoute(2, 204),
  ortho: liftRoute(2, 218),
  genmed: liftRoute(1, 112),
  eye: liftRoute(1, 108),
  lab: [
    { key: 'step.straight', vars: { m: 15 } },
    { key: 'step.lift', vars: { n: 1 } },
    { key: 'step.inLift', vars: { n: 1 } },
    { key: 'step.outLift' },
    { key: 'step.counter', vars: { n: 2 } },
  ],
  pharmacy: [
    { key: 'step.straight', vars: { m: 20 } },
    { key: 'step.rightAtDesk' },
    { key: 'step.straight', vars: { m: 15 } },
    { key: 'step.counter', vars: { n: 5 } },
  ],
  reg: [
    { key: 'step.leftFromEntry' },
    { key: 'step.straight', vars: { m: 12 } },
    { key: 'step.counter', vars: { n: 3 } },
  ],
  billing: [
    { key: 'step.straight', vars: { m: 20 } },
    { key: 'step.rightAtDesk' },
    { key: 'step.counter', vars: { n: 7 } },
  ],
  washroom: [
    { key: 'step.leftFromEntry' },
    { key: 'step.straight', vars: { m: 10 } },
    { key: 'step.washroomDoor' },
  ],
  lift: [{ key: 'step.straight', vars: { m: 15 } }, { key: 'step.liftHere' }],
  water: [{ key: 'step.rightAtDesk' }, { key: 'step.straight', vars: { m: 8 } }, { key: 'step.waterHere' }],
  waiting: [{ key: 'step.straight', vars: { m: 12 } }, { key: 'step.waitingHere' }],
  exit: [{ key: 'step.turnAround' }, { key: 'step.straight', vars: { m: 25 } }, { key: 'step.exitHere' }],
};

export const routeFor = (id: string): Step[] => ROUTES[id] ?? ROUTES.reg;

/** What is around the patient right now, at this point of the route. */
export const AROUND: Key[] = ['around.1', 'around.2', 'around.3'];

/* ------------------------------------------------------------------ *
 * Doctors
 * ------------------------------------------------------------------ */

export interface Doctor {
  id: string;
  name: Key;
  dept: string;
  room: number;
  floor: number;
  /** Times offered when booking. */
  slots: string[];
}

export const DOCTORS: Doctor[] = [
  { id: 'rao',    name: 'dr.rao',    dept: 'cardio', room: 204, floor: 2, slots: ['09:30', '11:00', '15:30'] },
  { id: 'fatima', name: 'dr.fatima', dept: 'cardio', room: 206, floor: 2, slots: ['10:00', '12:30', '16:00'] },
  { id: 'reddy',  name: 'dr.reddy',  dept: 'genmed', room: 112, floor: 1, slots: ['09:00', '10:30', '14:00'] },
  { id: 'iyer',   name: 'dr.iyer',   dept: 'eye',    room: 108, floor: 1, slots: ['11:30', '14:30', '17:00'] },
  { id: 'khan',   name: 'dr.khan',   dept: 'ortho',  room: 218, floor: 2, slots: ['09:30', '13:00', '16:30'] },
];

export const doctor = (id: string) => DOCTORS.find((d) => d.id === id)!;
export const doctorsIn = (dept: string) => DOCTORS.filter((d) => d.dept === dept);

/** The departments you can book into — the ones that have a doctor. */
export const BOOKABLE = PLACES.filter((p) => p.kind === 'dept' && doctorsIn(p.id).length > 0);

/* ------------------------------------------------------------------ *
 * The visit journey — the five counters of an outpatient visit.
 * ------------------------------------------------------------------ */

export type StageState = 'done' | 'now' | 'next' | 'later';

export interface Stage {
  id: string;
  name: Key;
  /** Where this stage happens, so "take me there" can route to it. */
  placeId: string;
}

export const STAGES: Stage[] = [
  { id: 'reg',     name: 'stage.reg',      placeId: 'reg' },
  { id: 'consult', name: 'stage.consult',  placeId: 'cardio' },
  { id: 'lab',     name: 'stage.lab',      placeId: 'lab' },
  { id: 'pharm',   name: 'stage.pharmacy', placeId: 'pharmacy' },
  { id: 'bill',    name: 'stage.billing',  placeId: 'billing' },
];

export const stageState = (i: number, current: number): StageState =>
  i < current ? 'done' : i === current ? 'now' : i === current + 1 ? 'next' : 'later';

/* ------------------------------------------------------------------ *
 * Token, bills, notifications
 * ------------------------------------------------------------------ */

export const TOKEN = {
  mine: 'A 42',
  /** Spelled out so every voice says it clearly. */
  mineSpoken: 'A, 4 2',
  nowServing: 'A 38',
  nowServingSpoken: 'A, 3 8',
  ahead: 4,
  minutes: 20,
  /** Where the consultation happens. */
  placeId: 'cardio',
};

export interface Bill {
  id: string;
  what: Key;
  rupees: number;
}

export const BILLS: Bill[] = [
  { id: 'consult', what: 'bill.consult', rupees: 300 },
  { id: 'lab', what: 'bill.lab', rupees: 850 },
];

export const billTotal = BILLS.reduce((n, b) => n + b.rupees, 0);

export interface Notice {
  id: string;
  icon: string;
  title: Key;
  body: Key;
  /** Minutes ago. */
  ago: number;
  /** Where tapping it takes you — a screen id, resolved by the notifications screen. */
  goto: 'V2' | 'B0' | 'Y1' | 'P1';
  urgent?: boolean;
}

export const NOTICES: Notice[] = [
  { id: 'token', icon: 'bell', title: 'nt.token.t', body: 'nt.token.b', ago: 1, goto: 'V2', urgent: true },
  { id: 'appt', icon: 'calendar', title: 'nt.appt.t', body: 'nt.appt.b', ago: 55, goto: 'B0' },
  { id: 'bill', icon: 'doc', title: 'nt.bill.t', body: 'nt.bill.b', ago: 120, goto: 'Y1' },
  { id: 'meds', icon: 'meds', title: 'nt.meds.t', body: 'nt.meds.b', ago: 180, goto: 'P1' },
];

/* ------------------------------------------------------------------ *
 * Dates offered when booking: the next four days, in the patient's
 * language, spoken as "Tuesday the second of December".
 * ------------------------------------------------------------------ */

export interface Slot {
  iso: string;
  /** 0 = today. */
  offset: number;
}

export function nextDays(n = 4, from = new Date()): Slot[] {
  const out: Slot[] = [];
  for (let i = 1; i <= n; i++) {
    const d = new Date(from);
    d.setDate(d.getDate() + i);
    out.push({ iso: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, offset: i });
  }
  return out;
}

const DOW: Key[] = ['dow.sun', 'dow.mon', 'dow.tue', 'dow.wed', 'dow.thu', 'dow.fri', 'dow.sat'];
const MON: Key[] = ['mon.1', 'mon.2', 'mon.3', 'mon.4', 'mon.5', 'mon.6', 'mon.7', 'mon.8', 'mon.9', 'mon.10', 'mon.11', 'mon.12'];

/** "Tuesday, 2 December" in the patient's language. */
export function dayName(iso: string, t: (k: Key, v?: Record<string, string | number>) => string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return t('date.full', { dow: t(DOW[date.getDay()]), d, month: t(MON[m - 1]) });
}

/** "half past ten in the morning" reads better than "10:30" for a voice. */
export function timeName(hhmm: string, t: (k: Key, v?: Record<string, string | number>) => string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const part = h < 12 ? t('time.morning') : h < 16 ? t('time.afternoon') : t('time.evening');
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? t('time.oclock', { h: h12, part }) : t('time.past', { h: h12, m: String(m).padStart(2, '0'), part });
}

/* ------------------------------------------------------------------ *
 * Hearing a place name. A patient says "cardiology", "గుండె", "दिल का
 * विभाग", "இதயம்" — or just "heart". Every spelling people actually use
 * is listed, in all four languages, and matched the same way intents are.
 * ------------------------------------------------------------------ */

export const PLACE_WORDS: Record<string, string[]> = {
  cardio: ['cardiology', 'cardiac', 'heart', 'cardio',
    'గుండె', 'కార్డియాలజీ', 'హృదయ',
    'हृदय', 'दिल', 'कार्डियोलॉजी',
    'இதய', 'கார்டியாலஜி'],
  genmed: ['general medicine', 'general', 'physician', 'fever', 'medicine department',
    'జనరల్ మెడిసిన్', 'జనరల్', 'సాధారణ',
    'जनरल मेडिसिन', 'जनरल', 'सामान्य',
    'பொது மருத்துவ', 'ஜெனரல்'],
  ortho: ['orthopaedics', 'orthopedics', 'ortho', 'bone', 'bones', 'knee', 'fracture',
    'ఎముక', 'ఆర్థో', 'మోకాలు',
    'हड्डी', 'ऑर्थो', 'घुटना',
    'எலும்பு', 'ஆர்த்தோ', 'முழங்கால்'],
  eye: ['eye', 'eyes', 'ophthalmology', 'vision', 'eye care',
    'కంటి', 'కన్ను', 'కళ్ళ',
    'आँख', 'आंख', 'नेत्र',
    'கண்', 'கண்கள்'],
  lab: ['lab', 'laboratory', 'blood test', 'test', 'sample', 'pathology',
    'ల్యాబ్', 'రక్త పరీక్ష', 'పరీక్ష',
    'लैब', 'ख़ून की जाँच', 'खून की जांच', 'जाँच',
    'ஆய்வக', 'ஆய்வகம்', 'இரத்தப் பரிசோதனை', 'பரிசோதனை'],
  pharmacy: ['pharmacy', 'chemist', 'medical shop', 'medicines counter', 'drug store',
    'మందుల', 'ఫార్మసీ', 'మెడికల్ షాప్',
    'दवा', 'फार्मेसी', 'मेडिकल',
    'மருந்தக', 'மருந்து கடை', 'பார்மசி'],
  reg: ['registration', 'register', 'reception', 'front desk', 'new patient counter',
    'రిజిస్ట్రేషన్', 'రిసెప్షన్', 'నమోదు',
    'रजिस्ट्रेशन', 'रिसेप्शन', 'पंजीकरण',
    'பதிவு', 'வரவேற்பு'],
  billing: ['billing', 'bill counter', 'cash counter', 'payment counter', 'accounts',
    'బిల్లింగ్', 'బిల్లు కౌంటర్', 'క్యాష్',
    'बिलिंग', 'बिल काउंटर', 'कैश',
    'கட்டணக் கவுண்டர்', 'பில்லிங்'],
  washroom: ['washroom', 'toilet', 'bathroom', 'restroom', 'loo',
    'వాష్‌రూమ్', 'టాయిలెట్', 'బాత్రూమ్',
    'वॉशरूम', 'शौचालय', 'टॉयलेट', 'बाथरूम',
    'கழிவறை', 'டாய்லெட்'],
  lift: ['lift', 'elevator', 'లిఫ్ట్', 'ఎలివేటర్', 'लिफ्ट', 'एलिवेटर', 'மின்தூக்கி', 'லிஃப்ட்'],
  water: ['water', 'drinking water', 'water cooler', 'thirsty',
    'నీళ్ళు', 'నీరు', 'తాగునీరు',
    'पानी', 'पीने का पानी',
    'தண்ணீர்', 'குடிநீர்'],
  waiting: ['waiting area', 'waiting room', 'chair', 'chairs', 'sit', 'seat',
    'వెయిటింగ్', 'కుర్చీ', 'కూర్చో',
    'प्रतीक्षा', 'वेटिंग', 'कुर्सी', 'बैठ',
    'காத்திருப்பு', 'நாற்காலி', 'உட்கார'],
  exit: ['exit', 'way out', 'outside', 'go home', 'main gate', 'entrance',
    'బయటకు', 'బయట', 'ప్రధాన ద్వారం', 'ఇంటికి',
    'बाहर', 'निकास', 'मुख्य द्वार', 'घर',
    'வெளியே', 'வெளியேறும்', 'வாசல்', 'வீட்டுக்கு'],
};

const norm = (s: string) =>
  ` ${s.toLowerCase().replace(/[“”"'.,!?।]/g, ' ').replace(/\s+/g, ' ').trim()} `;

const hit = (t: string, word: string) => {
  const w = word.toLowerCase();
  if (/^[\x00-\x7f]+$/.test(w)) return new RegExp(`(^|[^a-z])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z])`).test(t);
  // Indian scripts: match at a word start, so suffixes (గుండెకు, இதயத்திற்கு) still count.
  for (let i = t.indexOf(w); i !== -1; i = t.indexOf(w, i + 1)) if (t[i - 1] === ' ') return true;
  return false;
};

/** The place the patient asked for, or null. Never guesses: if nothing matches, we say so. */
export function matchPlace(text: string): Place | null {
  const t = norm(text);
  let best: { p: Place; len: number } | null = null;
  for (const p of PLACES) {
    for (const w of PLACE_WORDS[p.id] ?? []) {
      // Longest match wins, so "blood test" beats "test" and "bill counter" beats "bill".
      if (hit(t, w) && (!best || w.length > best.len)) best = { p, len: w.length };
    }
  }
  return best ? best.p : null;
}

const DOCTOR_WORDS: Record<string, string[]> = {
  rao: ['rao', 'anil', 'రావు', 'అనిల్', 'राव', 'अनिल', 'ராவ்', 'அனில்'],
  fatima: ['fatima', 'sheikh', 'ఫాతిమా', 'షేక్', 'फ़ातिमा', 'फातिमा', 'शेख़', 'शेख', 'பாத்திமா', 'ஷேக்'],
  reddy: ['reddy', 'sunitha', 'sunita', 'రెడ్డి', 'సునీత', 'रेड्डी', 'सुनीता', 'ரெட்டி', 'சுனிதா'],
  iyer: ['iyer', 'meera', 'mira', 'అయ్యర్', 'మీరా', 'अय्यर', 'मीरा', 'ஐயர்', 'மீரா'],
  khan: ['khan', 'imran', 'ఖాన్', 'ఇమ్రాన్', 'ख़ान', 'खान', 'इमरान', 'கான்', 'இம்ரான்'],
};

/** The doctor the patient named, out of a given list. */
export function matchDoctor(text: string, from: Doctor[]): Doctor | null {
  const t = norm(text);
  for (const d of from) if ((DOCTOR_WORDS[d.id] ?? []).some((w) => hit(t, w))) return d;
  return null;
}
