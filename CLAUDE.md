# VaaniCare — Project Context

Voice-first mobile app that acts as the eyes and ears of blind & low-vision
patients during a hospital visit. The user speaks; the app speaks back. No screen
reading, no typing required.

- **Hackathon:** India Runs on Voice (Scaler x Wispr), Round 2. Theme: healthcare access.
- **Team:** Vamsi's team (Vamsi Uddanda — owner).
- **Deadline:** Round 2 build due **30 Nov 2026, 11:59 pm IST**.

> **VaaniCare and WayMate are the same designed application submitted to two
> different hackathons.** VaaniCare is the Wispr Flow submission; WayMate is the
> DFC submission. This folder is the VaaniCare copy. **Never edit
> `../waymate-prototype/` or `../3d-journey/`** — that is the other project and
> must stay exactly as it is. Changes for VaaniCare happen only inside this
> folder.

## What is in this folder

```
vaanicare/
├── CLAUDE.md        <- this file
├── USER-FLOW.md     <- the complete mobile user flow journey, every use case
├── prototype/       <- the coded prototype (React 18 + Vite + TypeScript)
│   ├── src/         <- flow.tsx, screens.tsx, i18n.ts, ui.tsx, voice/
│   ├── voice-server/<- optional self-hosted Whisper + Indic Parler-TTS (FastAPI)
│   └── README.md    <- how to run it, how the voice works, known limits
├── journey-3d/      <- vaanicare-journey-3d.html, 3D walkthrough of the journey
└── design/          <- Figma exports: onboarding, navigation, service flows, IA
```

## Running it

```bash
npm --prefix prototype install
npm --prefix prototype run dev     # http://localhost:5174
```

Ports are deliberately **different from WayMate** so both can run at once:
VaaniCare uses **5174** (dev) and **8001** (voice server); WayMate keeps 5173 and
8000. `npm run dev:phone` serves over HTTPS on the LAN — needed because the
microphone only works over HTTPS on a real phone.

## Tech stack

- **React 18.3 + Vite 5 + TypeScript**, hand-written CSS in `src/styles.css`.
  No Tailwind, no shadcn/ui, no component library.
- **Two interchangeable voice engines** behind one `Engine` interface
  (`src/voice/engines.ts`):
  1. **Browser engine** — Web Speech API. Chrome, Edge, Safari. Firefox can speak
     but cannot recognise speech.
  2. **Server engine** — `voice-server/`: **faster-whisper** (`large-v3-turbo`,
     MIT) for STT, **AI4Bharat Indic Parler-TTS** (Apache-2.0) for TTS. Vite
     proxies it at `/voice`. Falls back to the browser engine if unreachable.
- **No API keys anywhere.** Both engines are free and local, so "runs with no
  secret keys" is already satisfied. If a hosted OCR or LLM service is added for
  the prescription reader, add `.env.example` then and keep real keys out of git.

## The ONE flow to ship for Round 2

**"Read my prescription."**

1. User says, in their language, "Read my prescription."
2. App confirms back: "You want me to read a prescription — yes?" → waits for yes/no.
3. On yes, guides the user to point the camera; scans the document (OCR).
4. Reads it aloud and explains it simply: "Take one tablet after dinner for five days."
5. User asks follow-ups by voice ("When do I take the second medicine?").

Indoor navigation and the consultation recorder stay **out** of Round 2 — they are
"what's next" only.

## Non-negotiable product rules

- **Voice-first:** every screen is read aloud; "Hold to talk" and "Repeat" always
  on screen; touch is a fallback, never required.
- **Confirm-back loop (global):** after every spoken input, repeat back what was
  understood and get a yes/no before acting. Never act on an unconfirmed command.
- **Languages:** voice + text in English, Telugu, Hindi, Tamil (Kannada text to
  follow). Accept code-mixed speech ("mujhe cardiology jaana hai").
- **Noise handling:** low-confidence input → "Sorry, I didn't catch that, say it
  again or hold the mic" → two retries → spoken numbered menu. Never guess.
- **Safety:** never fabricate medical content; never invent dosage. Clearly
  labelled sample data only.
- **Accessibility baseline:** large touch targets, high contrast, screen-reader
  labels, one-handed use.

## State of the build

**Working — the whole information architecture is built, 52 screens.**

1. **Onboarding** — launch, language, voice setup, permissions, records or new
   patient. (`screens.tsx`)
2. **Home** (`H0`) — visit status card, quick actions, every feature, the
   notification bell, settings. (`home.tsx`)
3. **Prescription reader** (`P1`–`P4`) — confirm back, camera, on-device OCR,
   read aloud with spoken follow-up questions. (`rx.tsx`)
4. **Navigate** (`N1`–`N5`) — spoken destination search in four languages,
   destination details with confirm-back, locating the patient (and saying so
   when it cannot), step-by-step walking with "where am I", "what is around
   me" and "I am lost", arrival. (`nav.tsx`)
5. **My visit** (`V1`, `V2`) — the five-counter journey with "take me there",
   and token monitoring with a turn-is-near alert. (`visit.tsx`)
6. **Appointments** (`B0`–`B6`) — book by department, doctor, day and time,
   read back before writing; upcoming, reschedule, cancel (also read back).
   (`appt.tsx`)
7. **Consultation recording** (`C1`–`C3`) and **payments** (`Y1`–`Y3`).
   (`care.tsx`)
8. **Help and emergency** (`HP`, `HA`, `HD`, `SOS`) — staff assistance with
   live status, the help desk number read out digit by digit, and a
   hold-then-confirm SOS. (`help.tsx`)
9. **Notifications** (`NT`) and **settings** (`ST`). (`home.tsx`)

Throughout: hands-free turn-taking, read-back confirmation, **a Help button
in the header of every screen after onboarding** (`showsHelp()` in `flow.tsx`
decides where it does not belong), repeat/back everywhere, saying a button's label presses it, spoken permission alerts,
moderator test controls and a downloadable session log. See `USER-FLOW.md` for
every screen and branch.

**Not built:** real indoor positioning (no BLE/QR — the routes are demo data),
a real hospital queue/diary/billing integration, a real UPI payment, real saved
audio, free conversation, Kannada voice, and handwriting recognition (printed
prescriptions only — see below).

### The hospital — one file

`src/hospital.ts` holds the entire demo hospital: places (with floor, room,
counter and distance), routes as lists of spoken steps, doctors, the five visit
stages, the token, the bills, the notifications, and the matchers that turn
"heart" / "గుండె" / "दिल" / "இதயம்" into the cardiology department. A real
deployment replaces this one file with the hospital's own directory, beacon map
and queue API; no screen needs to change.

Place and people names are **i18n keys, not strings** — VaaniCare speaks them,
so "Cardiology" has to be said in Telugu to a Telugu speaker.

### Prescription reader — how it is put together

- `src/prescription.ts` — parsing a prescription and turning it into words.
  **Read the safety note at the top before changing it.** Nothing here invents
  medical content: every sentence either repeats what was printed or states
  that something was *not* printed. Drug purposes exist only for the curated
  sample medicines.
- `src/ocr.ts` — Tesseract in a worker, plus camera capture and the greyscale
  pre-pass. `MIN_CONFIDENCE` (55) is the line below which we refuse to trust a
  read and offer a retry.
- `src/rx.tsx` — the five screens.
- `scripts/setup-ocr.mjs` — copies the Tesseract worker and **all three** wasm
  core variants out of `node_modules` into `public/tesseract` on install.
  All three matter: the browser picks relaxedsimd / simd / plain at runtime, and
  a missing variant fails the worker outright.
- `public/tessdata/eng.traineddata.gz` — committed, 10 MB. Not from a package.
- `public/sample-prescription.svg` — a printable sample you can actually scan.

## Build priorities

1. Record the ≤3 min YouTube demo of the prescription flow.
2. Push to a public GitHub repo (run `gh auth login` first), keep it key-free.
3. Deploy a live link and test in incognito.
4. Have a native speaker check the Telugu, Hindi and Tamil wording in
   `i18n.ts` — 602 keys in four languages, all first-draft. Start with the
   `rx.*` keys (a patient acts on those) and then the `step.*` walking
   instructions (a patient walks on those).
5. Harden the noise retry on the new screens (two retries, then a spoken
   numbered menu), matching the onboarding screens.

## Round 2 deliverables

- [ ] **Code on GitHub** — public, no secret keys. Committed locally on `main`; not pushed yet.
- [ ] **YouTube demo** — ≤3 min, shows the prescription-reader flow working.
      The flow is built; this is now just recording it.
- [x] **Pitch deck (PDF)** — done; still needs links filled in on the last slide.
- [ ] **Live link** — optional bonus.

## Launch plan (reference, not build scope)

- **Phase 1 (0–3 mo):** pilot the prescription reader with an eye hospital /
  blind-welfare NGO in Hyderabad; 20–30 real users.
- **Phase 2 (3–9 mo):** consultation recorder, more languages, 2–3 hospital partners.
- **Phase 3 (9–18 mo):** indoor voice navigation via BLE beacons; integrate with
  hospital systems / ABDM.
- **Sustainability:** free for patients; funded via hospital accessibility
  mandates, CSR, government disability schemes.

## Working notes

- All user-facing copy lives in `prototype/src/i18n.ts`. Never hard-code a string
  in a screen — add it in all four languages or the screen breaks for
  Telugu/Hindi/Tamil users.
- The brand is written in **native script in the spoken (`say.*`) lines** —
  వాణీకేర్, वाणीकेयर, வாணிகேர் — so it is pronounced correctly. Latin
  "VaaniCare" is used in on-screen text.
- Every new spoken input must go through the confirm-back loop. No exceptions for
  "obvious" commands.
- The mic needs HTTPS on a real device: `npm run dev:phone`, accept the cert warning.
- Test controls are hidden on phones — triple-tap the top-left corner.
- **Before any demo, warm the voice cache:** start `prototype/voice-server/run.sh`,
  then `npm --prefix prototype run precache:voice`. Indic Parler-TTS takes a few
  seconds per line the first time; cached, it is instant. Skipping this is what
  makes the app sound like it is stalling.
- The app auto-selects the voice server when it is running and the user has not
  picked an engine, because many devices have no Telugu or Tamil voice and would
  otherwise stay silent. The choice is deliberately not persisted.
- On Apple Silicon the TTS model runs on MPS; faster-whisper stays on CPU
  (CTranslate2 has no MPS backend). See `TTS_DEVICE` / `STT_DEVICE` in `server.py`.
- Speech smoothness lives in `sentences()` in `src/voice/engines.ts`. It must not
  split on a `.` that has no space after it, or doses like `0.5 mg` get read as
  two fragments.
