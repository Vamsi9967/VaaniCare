// Generate every spoken line ahead of a demo, in every language, so the voice
// server answers from its disk cache and plays instantly.
//
// Indic Parler-TTS takes a few seconds per line the first time. Live, that reads
// as the app stuttering. Run this once, with the server up, and it does not.
//
//   ./voice-server/run.sh          # in one terminal
//   npm run precache:voice         # in another
//
// Options:  --base <url>  --langs en,te,hi,ta  --gender female|male|both  --all
// By default only spoken lines (keys starting with "say.") and button labels are
// generated; --all does every string.

import { build } from 'esbuild';
import { Buffer } from 'node:buffer';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};
const BASE = arg('base', 'http://127.0.0.1:8001').replace(/\/$/, '');
const LANGS = arg('langs', 'en,te,hi,ta').split(',').map((s) => s.trim()).filter(Boolean);
const GENDER = arg('gender', 'female');
const GENDERS = GENDER === 'both' ? ['female', 'male'] : [GENDER];
const ALL = process.argv.includes('--all');

// Load i18n.ts without a build step.
const bundled = await build({
  entryPoints: ['src/i18n.ts'],
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error',
});
const code = Buffer.from(bundled.outputFiles[0].text).toString('base64');
const { KEYS, tr } = await import(`data:text/javascript;base64,${code}`);

// Buttons are spoken too ("saying the label presses it"), and they are short.
const SPOKEN = (k) => k.startsWith('say.') || k.startsWith('rx.') || /\.(cta|yes|no|capture|sample|again|done|rescan|title)$/.test(k);
const keys = KEYS.filter((k) => ALL || SPOKEN(k));

try {
  const r = await fetch(`${BASE}/health`, { signal: AbortSignal.timeout(4000) });
  const h = await r.json();
  console.log(`server up — tts on ${h.device}, stt on ${h.sttDevice ?? h.device}`);
} catch {
  console.error(`No voice server at ${BASE}. Start it with ./voice-server/run.sh`);
  process.exit(1);
}

const jobs = [];
for (const lang of LANGS) for (const gender of GENDERS) for (const key of keys) {
  const text = tr(lang, key).trim();
  // Skip blanks and strings that are only a placeholder.
  if (!text || /^\{[a-z]+\}$/i.test(text)) continue;
  jobs.push({ lang, gender, text, key });
}

console.log(`${jobs.length} lines to generate (${keys.length} keys x ${LANGS.length} languages x ${GENDERS.length} voice)`);
console.log('The first run is slow; after it, every line plays instantly.\n');

let done = 0, failed = 0;
const t0 = Date.now();
for (const job of jobs) {
  try {
    const res = await fetch(`${BASE}/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: job.text, lang: job.lang, gender: job.gender }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    await res.arrayBuffer();
    done++;
  } catch (err) {
    failed++;
    console.warn(`  failed ${job.lang}/${job.key}: ${err.message}`);
  }
  const n = done + failed;
  if (n % 10 === 0 || n === jobs.length) {
    const per = (Date.now() - t0) / n / 1000;
    const left = Math.round(((jobs.length - n) * per) / 60);
    process.stdout.write(`\r  ${n}/${jobs.length}  (${per.toFixed(1)}s each, ~${left} min left)   `);
  }
}
console.log(`\n\ndone: ${done} cached, ${failed} failed, ${Math.round((Date.now() - t0) / 1000)}s total`);
