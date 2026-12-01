// Reading a prescription out loud, safely.
//
// SAFETY RULE, and the reason this file is written the way it is:
// VaaniCare never invents medical content. Everything spoken here is either
//   (a) copied from what was actually read off the paper, or
//   (b) a fixed, translated sentence that says we could NOT read something.
// There is no model and no guesswork in this file. If a dose, a timing or a
// duration is not on the page, the patient is told that and pointed at the
// pharmacist. Nothing is filled in on the patient's behalf.

import type { Key } from './i18n';

export type T = (k: Key, vars?: Record<string, string | number>) => string;

/** When a dose is taken. Each maps to one translated phrase. */
export type WhenCode =
  | 'morning'
  | 'afternoon'
  | 'night'
  | 'afterBreakfast'
  | 'afterLunch'
  | 'afterDinner'
  | 'beforeFood'
  | 'afterFood'
  | 'onceDaily'
  | 'twiceDaily'
  | 'thriceDaily';

export type Form = 'tablet' | 'capsule' | 'syrup' | 'drops' | 'unknown';

export interface Medicine {
  /** Exactly as printed, e.g. "Amoxicillin 500 mg". Never translated. */
  label: string;
  drug: string;
  strength: string;
  form: Form;
  /** Tablets/spoonfuls per dose. null = not printed. */
  count: number | null;
  /** Empty = timing not printed. */
  when: WhenCode[];
  /** null = duration not printed. */
  days: number | null;
  /** Only ever set from the curated sample below — never inferred from OCR. */
  purpose?: string;
  /** The line it came from, for the on-screen "what I read" panel. */
  raw: string;
}

export interface Prescription {
  medicines: Medicine[];
  /** True when this came from the bundled sample, not from the camera. */
  isSample: boolean;
  /** Mean OCR confidence 0..100, or null for the sample. */
  confidence: number | null;
  /** The raw recognised text, shown in the "what I read" panel. */
  text: string;
}

/* ------------------------------------------------------------------ *
 * The bundled sample. Clearly labelled as sample data in the UI.
 * Purposes are curated here by hand; they are the ONLY place a purpose
 * ever comes from, so OCR can never produce an invented one.
 * ------------------------------------------------------------------ */

export const SAMPLE_TEXT = `SUNRISE HOSPITAL — SAMPLE PRESCRIPTION
Patient: Priya Sharma    Date: 12-03-2025
Dr. Anil Rao, General Medicine

1. Amoxicillin 500 mg - 1 tablet three times a day after food - 5 days
2. Paracetamol 650 mg - 1 tablet after dinner - 3 days
3. Pantoprazole 40 mg - 1 tablet before food in the morning - 5 days

Review after 5 days.`;

/** Purposes for the sample medicines only, in plain words a patient understands. */
const SAMPLE_PURPOSE: Record<string, string> = {
  amoxicillin: 'rx.purpose.amoxicillin',
  paracetamol: 'rx.purpose.paracetamol',
  pantoprazole: 'rx.purpose.pantoprazole',
};

/* ------------------------------------------------------------------ *
 * Parsing
 * ------------------------------------------------------------------ */

const FORMS: [RegExp, Form][] = [
  [/\btab(?:let)?s?\b/i, 'tablet'],
  [/\bcap(?:sule)?s?\b/i, 'capsule'],
  [/\bsyrup\b|\bsusp(?:ension)?\b|\bml\b/i, 'syrup'],
  [/\bdrops?\b/i, 'drops'],
];

const WORD_NUM: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, half: 1,
  once: 1, twice: 2, thrice: 3,
};

/** "1-0-1" and friends: morning - afternoon - night. */
function slotPattern(line: string): WhenCode[] | null {
  const m = line.match(/\b([01½])\s*[-–/]\s*([01½])\s*[-–/]\s*([01½])\b/);
  if (!m) return null;
  const slots: WhenCode[] = ['morning', 'afternoon', 'night'];
  const out = slots.filter((_, i) => m[i + 1] !== '0');
  return out.length ? out : null;
}

function whenFrom(line: string): WhenCode[] {
  const l = line.toLowerCase();
  const slots = slotPattern(l);
  if (slots) return slots;

  const out: WhenCode[] = [];
  const add = (w: WhenCode) => { if (!out.includes(w)) out.push(w); };

  if (/after\s+(dinner|supper)/.test(l)) add('afterDinner');
  if (/after\s+(lunch)/.test(l)) add('afterLunch');
  if (/after\s+(breakfast)/.test(l)) add('afterBreakfast');
  if (/before\s+(food|meals?|eating)/.test(l)) add('beforeFood');
  if (/after\s+(food|meals?|eating)/.test(l)) add('afterFood');

  if (!out.length) {
    if (/\bthree\s+times\b|\bthrice\b|\btds\b|\btid\b/.test(l)) add('thriceDaily');
    else if (/\btwo\s+times\b|\btwice\b|\bbd\b|\bbid\b/.test(l)) add('twiceDaily');
    else if (/\bonce\s+a\s+day\b|\bonce\s+daily\b|\bod\b|\bdaily\b/.test(l)) add('onceDaily');
  }

  if (/\b(at\s+)?night\b|\bbed\s*time\b|\bhs\b/.test(l)) add('night');
  if (/\bmorning\b/.test(l)) add('morning');
  if (/\bafternoon\b|\bnoon\b/.test(l)) add('afternoon');

  return out;
}

function countFrom(line: string): number | null {
  const l = line.toLowerCase();
  // "1 tablet", "2 tabs", "one capsule"
  const digit = l.match(/\b(\d+)\s*(?:tab(?:let)?s?|cap(?:sule)?s?|drops?|spoons?|ml)\b/);
  if (digit) return Number(digit[1]);
  const word = l.match(/\b(one|two|three|four|half)\s+(?:tab(?:let)?s?|cap(?:sule)?s?|drops?|spoons?)\b/);
  if (word) return WORD_NUM[word[1]] ?? null;
  const slots = slotPattern(l);
  if (slots) return 1;
  return null;
}

function daysFrom(line: string): number | null {
  const l = line.toLowerCase();
  const m = l.match(/(?:for|x|×)?\s*\b(\d{1,2})\s*(?:days?|din|naal)\b/);
  if (m) return Number(m[1]);
  const w = l.match(/\bfor\s+(one|two|three|four|five|six|seven|ten)\s+days?\b/);
  if (w) {
    const map: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, ten: 10 };
    return map[w[1]] ?? null;
  }
  const weeks = l.match(/\b(\d{1,2})\s*weeks?\b/);
  if (weeks) return Number(weeks[1]) * 7;
  return null;
}

function formFrom(line: string): Form {
  for (const [re, f] of FORMS) if (re.test(line)) return f;
  return 'unknown';
}

/**
 * A medicine line needs a drug-looking name AND a strength, which is what
 * separates it from the hospital name, the patient name and the date.
 */
const DRUG_RE = /([A-Za-z][A-Za-z'’-]{3,}(?:\s+[A-Za-z][A-Za-z'’-]{2,})?)\s*[-–]?\s*(\d+(?:\.\d+)?)\s*(mg|mcg|ml|g|iu)\b/i;

/** Lines that are never a medicine, however they are recognised. */
const SKIP_RE = /\b(hospital|clinic|patient|date|doctor|dr\.?|review|address|phone|signature|prescription|sample|diagnosis|age|sex)\b/i;

/**
 * A camera photo wraps long lines, so "… three times a day" and "after food -
 * 5 days" arrive separately. Stitch each medicine back into one logical line
 * before parsing, or the duration on the wrapped half is lost.
 *
 * A new medicine starts at a numbered item or at a drug+strength. A header or
 * footer line ends the current one, which also stops "Review after 5 days"
 * from being read as the last medicine's duration.
 */
function logicalLines(text: string): string[] {
  const out: string[] = [];
  let cur = '';
  const flush = () => { if (cur) out.push(cur); cur = ''; };

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/\s+/g, ' ').trim();
    if (!line) continue;

    if (SKIP_RE.test(line)) { flush(); continue; }

    const startsNew = /^\d+\s*[.)]\s+/.test(line) || DRUG_RE.test(line);
    if (startsNew) { flush(); cur = line; }
    else if (cur) cur += ' ' + line;
  }
  flush();
  return out;
}

export function parsePrescription(text: string, opts: { isSample?: boolean; confidence?: number | null } = {}): Prescription {
  const medicines: Medicine[] = [];

  for (const line of logicalLines(text)) {
    if (line.length < 6) continue;

    const m = line.match(DRUG_RE);
    if (!m) continue;

    const drug = m[1].replace(/\s+/g, ' ').trim();
    const strength = `${m[2]} ${m[3].toLowerCase()}`;
    const key = drug.toLowerCase().split(' ')[0];

    medicines.push({
      label: `${drug} ${strength}`,
      drug,
      strength,
      form: formFrom(line),
      count: countFrom(line),
      when: whenFrom(line),
      days: daysFrom(line),
      // A purpose is attached ONLY for the curated sample medicines.
      purpose: opts.isSample ? SAMPLE_PURPOSE[key] : undefined,
      raw: line,
    });
  }

  return {
    medicines,
    isSample: !!opts.isSample,
    confidence: opts.confidence ?? null,
    text,
  };
}

export const samplePrescription = () => parsePrescription(SAMPLE_TEXT, { isSample: true, confidence: null });

/* ------------------------------------------------------------------ *
 * Turning a medicine into words
 * ------------------------------------------------------------------ */

const WHEN_KEY: Record<WhenCode, Key> = {
  morning: 'rx.when.morning',
  afternoon: 'rx.when.afternoon',
  night: 'rx.when.night',
  afterBreakfast: 'rx.when.afterBreakfast',
  afterLunch: 'rx.when.afterLunch',
  afterDinner: 'rx.when.afterDinner',
  beforeFood: 'rx.when.beforeFood',
  afterFood: 'rx.when.afterFood',
  onceDaily: 'rx.when.onceDaily',
  twiceDaily: 'rx.when.twiceDaily',
  thriceDaily: 'rx.when.thriceDaily',
};

/** "after food, three times a day" — joined in the patient's language. */
export function whenPhrase(m: Medicine, t: T): string {
  if (!m.when.length) return '';
  return m.when.map((w) => t(WHEN_KEY[w])).join(t('rx.join'));
}

/** "one tablet" / "two tablets", or "" when the dose was not printed. */
export function dosePhrase(m: Medicine, t: T): string {
  if (m.count == null) return '';
  const form: Key =
    m.form === 'capsule' ? 'rx.form.capsule'
    : m.form === 'syrup' ? 'rx.form.spoon'
    : m.form === 'drops' ? 'rx.form.drops'
    : 'rx.form.tablet';
  return t(m.count === 1 ? 'rx.dose.one' : 'rx.dose.many', { n: m.count, form: t(form) });
}

/**
 * The spoken sentence for one medicine. Built only from what was printed.
 * Anything missing produces an explicit "the prescription does not say" line
 * rather than a guess.
 */
export function explain(m: Medicine, t: T): string {
  const dose = dosePhrase(m, t);
  const when = whenPhrase(m, t);
  const parts: string[] = [];

  if (dose && when && m.days != null) parts.push(t('rx.say.full', { dose, when, days: m.days }));
  else if (dose && when) parts.push(t('rx.say.doseWhen', { dose, when }));
  else if (dose && m.days != null) parts.push(t('rx.say.doseDays', { dose, days: m.days }));
  else if (dose) parts.push(t('rx.say.doseOnly', { dose }));
  else if (when && m.days != null) parts.push(t('rx.say.whenDays', { when, days: m.days }));
  else if (when) parts.push(t('rx.say.whenOnly', { when }));

  // Say plainly what could not be read, instead of filling it in.
  const missing: string[] = [];
  if (!dose) missing.push(t('rx.missing.dose'));
  if (!when) missing.push(t('rx.missing.when'));
  if (m.days == null) missing.push(t('rx.missing.days'));
  if (missing.length) parts.push(t('rx.missing.lead', { items: missing.join(t('rx.join')) }));

  return parts.join(' ');
}

/** "Medicine one. Amoxicillin 500 mg. Take one tablet …" */
export function announce(m: Medicine, i: number, t: T): string {
  return `${t('rx.item', { n: i + 1, name: m.label })} ${explain(m, t)}`.trim();
}

/* ------------------------------------------------------------------ *
 * Follow-up questions
 * ------------------------------------------------------------------ */

export type Question = 'when' | 'howMany' | 'howLong' | 'whatFor' | 'all' | null;

/** Which medicine the user means: by number, by name, or null for "all". */
export function pickMedicine(text: string, meds: Medicine[]): number | null {
  const l = text.toLowerCase();

  // By name — the most reliable, because the patient reads it off the paper.
  const byName = meds.findIndex((m) => l.includes(m.drug.toLowerCase().split(' ')[0]));
  if (byName !== -1) return byName;

  // By position, in all four languages.
  const ORD: [RegExp, number][] = [
    [/\bfirst\b|\bone\b|\b1st\b|మొదటి|పహిలా|पहली|पहला|முதல்/, 0],
    [/\bsecond\b|\btwo\b|\b2nd\b|రెండవ|రెండో|दूसरी|दूसरा|இரண்டாம்|ரெண்டாவது/, 1],
    [/\bthird\b|\bthree\b|\b3rd\b|మూడవ|మూడో|तीसरी|तीसरा|மூன்றாம்/, 2],
    [/\bfourth\b|\b4th\b|నాలుగవ|चौथी|चौथा|நான்காம்/, 3],
    [/\blast\b|చివరి|आख़िरी|आखिरी|கடைசி/, meds.length - 1],
  ];
  for (const [re, i] of ORD) if (re.test(l) && i >= 0 && i < meds.length) return i;

  return null;
}

export function classify(text: string): Question {
  const l = text.toLowerCase();
  // "what is X for" with the drug name in the middle, "for what", or a bare "why".
  if (/\bwhat\b[^?]*\bfor\b|\bfor\s+what\b|\bwhy\b|\bwhat\s+does\b|\buse(d)?\s+for\b|ఎందుకు|దేనికి|किसलिए|क्यों|எதற்கு|ஏன்/.test(l)) return 'whatFor';
  if (/\bhow\s+long\b|\bhow\s+many\s+days\b|\buntil\b|\bhow\s+much\s+longer\b|ఎన్ని\s*రోజు|कितने\s*दिन|எத்தனை\s*நாள/.test(l)) return 'howLong';
  if (/\bhow\s+many\b|\bhow\s+much\b|\bdose\b|\bdosage\b|ఎన్ని|కితని|कितनी|कितना|खुराक|எத்தனை|அளவு/.test(l)) return 'howMany';
  if (/\bwhen\b|\bwhat\s+time\b|\bbefore\s+or\s+after\b|ఎప్పుడు|कब|எப்போது/.test(l)) return 'when';
  if (/\ball\b|\beverything\b|\bagain\b|\bwhole\b|అన్ని|सब|सारी|எல்லா|அனைத்து/.test(l)) return 'all';
  return null;
}

/**
 * Answer a follow-up. Returns null when the question is not understood, so the
 * screen can fall back to "I didn't catch that" instead of answering wrongly.
 */
export function answer(text: string, rx: Prescription, t: T): string | null {
  const q = classify(text);
  if (!q) return null;

  const meds = rx.medicines;
  if (!meds.length) return t('rx.q.none');

  if (q === 'all') return meds.map((m, i) => announce(m, i, t)).join(' ');

  const idx = pickMedicine(text, meds);
  // Only one medicine, so "when do I take it" is unambiguous.
  const i = idx ?? (meds.length === 1 ? 0 : null);
  if (i == null) return t('rx.q.which', { n: meds.length });

  const m = meds[i];
  const name = m.label;

  if (q === 'when') {
    const when = whenPhrase(m, t);
    return when ? t('rx.q.when', { name, when }) : t('rx.q.whenUnknown', { name });
  }
  if (q === 'howMany') {
    const dose = dosePhrase(m, t);
    return dose ? t('rx.q.howMany', { name, dose }) : t('rx.q.howManyUnknown', { name });
  }
  if (q === 'howLong') {
    return m.days != null ? t('rx.q.howLong', { name, days: m.days }) : t('rx.q.howLongUnknown', { name });
  }
  if (q === 'whatFor') {
    // Purpose exists only for curated sample medicines. Otherwise, say so.
    return m.purpose ? t('rx.q.whatFor', { name, purpose: t(m.purpose as Key) }) : t('rx.q.whatForUnknown', { name });
  }
  return null;
}
