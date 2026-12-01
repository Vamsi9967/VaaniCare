// Copies the Tesseract worker and wasm core out of node_modules into public/,
// so OCR runs with no CDN and no network at all. Run automatically on install.
// The English language data (public/tessdata) is committed, because it does not
// come from a package.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public', 'tesseract');

const files = [
  ['tesseract.js/dist/worker.min.js', 'worker.min.js'],
  // Tesseract picks a core at runtime from what the browser supports. Chrome and
  // Safari take relaxedsimd, older engines take simd, and the plain build is the
  // last resort — all three must be here or the worker fails to start.
  ['tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js', 'tesseract-core-relaxedsimd-lstm.wasm.js'],
  ['tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm', 'tesseract-core-relaxedsimd-lstm.wasm'],
  ['tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js'],
  ['tesseract.js-core/tesseract-core-simd-lstm.wasm', 'tesseract-core-simd-lstm.wasm'],
  ['tesseract.js-core/tesseract-core-lstm.wasm.js', 'tesseract-core-lstm.wasm.js'],
  ['tesseract.js-core/tesseract-core-lstm.wasm', 'tesseract-core-lstm.wasm'],
];

try {
  mkdirSync(out, { recursive: true });
  let copied = 0;
  for (const [from, to] of files) {
    const src = join(root, 'node_modules', from);
    if (!existsSync(src)) {
      console.warn(`[setup-ocr] missing ${from} — skipping`);
      continue;
    }
    copyFileSync(src, join(out, to));
    copied++;
  }
  console.log(`[setup-ocr] ${copied}/${files.length} OCR runtime files ready in public/tesseract`);
  if (!existsSync(join(root, 'public', 'tessdata', 'eng.traineddata.gz'))) {
    console.warn('[setup-ocr] public/tessdata/eng.traineddata.gz is missing — scanning will fall back to the sample prescription');
  }
} catch (err) {
  // Never fail the install: the app falls back to the sample prescription.
  console.warn('[setup-ocr] could not prepare OCR files:', err.message);
}
