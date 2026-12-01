// Reading printed text off a photo, entirely on the device.
//
// Tesseract runs in a web worker from files served by this app (public/tesseract
// and public/tessdata), so there is no CDN, no API key and no network call.
// If anything here fails — no worker, no language data, an unreadable photo —
// the caller falls back to the clearly labelled sample prescription rather than
// showing the patient a guess.

import { createWorker, type Worker } from 'tesseract.js';

/** Below this mean confidence we do not trust the read and offer a retry. */
export const MIN_CONFIDENCE = 55;

export interface OcrResult {
  text: string;
  confidence: number;
}

let workerPromise: Promise<Worker> | null = null;

/** One worker for the whole session: starting it costs a second or two. */
function getWorker(onProgress?: (p: number) => void): Promise<Worker> {
  if (!workerPromise) {
    workerPromise = createWorker('eng', 1, {
      workerPath: '/tesseract/worker.min.js',
      corePath: '/tesseract',
      langPath: '/tessdata',
      gzip: true,
      logger: (m: { status: string; progress: number }) => {
        if (m.status === 'recognizing text') onProgress?.(m.progress);
      },
    }).catch((err) => {
      // Let the next attempt try again rather than caching the failure.
      workerPromise = null;
      throw err;
    });
  }
  return workerPromise;
}

/** Warm the worker up so the first scan is not slow. Safe to call more than once. */
export function prewarmOcr(): void {
  getWorker().catch(() => {
    /* ignored: the scan itself reports the problem */
  });
}

export async function readImage(image: Blob | HTMLCanvasElement | string, onProgress?: (p: number) => void): Promise<OcrResult> {
  const worker = await getWorker(onProgress);
  const { data } = await worker.recognize(image);
  return { text: data.text ?? '', confidence: typeof data.confidence === 'number' ? data.confidence : 0 };
}

export async function disposeOcr(): Promise<void> {
  const p = workerPromise;
  workerPromise = null;
  if (!p) return;
  try {
    (await p).terminate();
  } catch {
    /* already gone */
  }
}

/* ------------------------------------------------------------------ *
 * Camera
 * ------------------------------------------------------------------ */

export async function startCamera(): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('no-camera');
  return navigator.mediaDevices.getUserMedia({
    video: { facingMode: { ideal: 'environment' }, width: { ideal: 1600 }, height: { ideal: 1200 } },
    audio: false,
  });
}

export function stopCamera(stream: MediaStream | null): void {
  stream?.getTracks().forEach((t) => t.stop());
}

/**
 * Grab the current video frame. Upscaled a little and turned to high-contrast
 * greyscale, which is what Tesseract reads best off a phone camera.
 */
export function grabFrame(video: HTMLVideoElement): HTMLCanvasElement {
  const w = video.videoWidth || 1280;
  const h = video.videoHeight || 960;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(video, 0, 0, w, h);

  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  // Grey, then a gentle contrast stretch around mid-grey.
  for (let i = 0; i < d.length; i += 4) {
    const g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const c = Math.max(0, Math.min(255, (g - 128) * 1.45 + 128));
    d[i] = d[i + 1] = d[i + 2] = c;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}
