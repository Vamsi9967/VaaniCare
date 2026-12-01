# VaaniCare

**A voice-first app that acts as the eyes and ears of blind and low-vision
patients during a hospital visit.** The patient speaks; the app speaks back. No
screen reading, no typing required.

Built for **India Runs on Voice** (Scaler × Wispr) — Round 2.

Voice and text in **English, Telugu, Hindi and Tamil**. Kannada is text only for
now.

---

## Run it

```bash
npm --prefix prototype install
```

```bash
npm --prefix prototype run dev
```

Open **http://localhost:5174** in Chrome, Edge or Safari. Firefox can speak but
cannot recognise speech.

**No API keys are needed.** The app runs entirely on free, local voice — nothing
to configure, no `.env` to fill in. Clone and run.

### On a real phone

```bash
npm --prefix prototype run dev:phone
```

Open the `https://<your-laptop-ip>:5174` address it prints, on a phone on the
same Wi-Fi, and accept the certificate warning. The microphone only works over
HTTPS. Test controls are hidden on phones — triple-tap the top-left corner.

---

## How the reading works

Text recognition is **Tesseract**, compiled to WebAssembly and running in a
worker **inside the browser**. The photo never leaves the phone, there is no
API key, and after `npm install` there is no network call either: the worker,
the wasm core and the English language data are all served by the app itself
from `public/`.

`npm install` copies the worker and wasm out of `node_modules` (see
`scripts/setup-ocr.mjs`); the language data is committed in `public/tessdata`.
If any of that is missing, scanning falls back to the sample prescription
instead of failing.

`public/sample-prescription.svg` is a printable sample you can put on a screen
or on paper and actually scan, for testing and for the demo.

## How the voice works

Two interchangeable engines sit behind one `Engine` interface, so the app never
cares which is running:

| | Device voice (default) | Open-source server |
|---|---|---|
| Setup | None | Python, several GB of models |
| Speaks | The device's own voices | AI4Bharat **Indic Parler-TTS** (Apache-2.0) |
| Listens | The browser's speech recognition | **Whisper** via faster-whisper (MIT) |
| Telugu, Hindi, Tamil | Good on macOS, iOS, Edge; varies on Android | Yes, plus Kannada and 17 more |
| Same voice everywhere | No | Yes |
| Offline | Partly | Yes, after the download |

To use the open-source server, start it and pick it in the test controls:

```bash
./prototype/voice-server/run.sh
```

It caches every line it generates, and the app falls back to the device voice if
the server is unreachable, so a session never stalls.

---

## The product rules

These are implemented once, globally, and hold on every screen:

- **Voice-first.** Every screen is read aloud. "Hold to talk" and "Repeat" are
  always on screen. Touch is a fallback, never a requirement.
- **Confirm-back.** Anything the user dictates is read back and confirmed before
  it is acted on. A date of birth is read back with the month as a word — "27
  October 1999. Is that right?" — so day and month can never be swapped.
- **It never guesses.** In a noisy lobby, a screen asks once more, then waits
  quietly. Two misunderstandings in a row and it stops listening until the user
  taps or holds the mic.
- **Never fabricate medical content.** No invented dosages. All data in this
  prototype is clearly labelled sample data.
- **Accessible by default.** Large touch targets, high contrast, screen-reader
  labels, one-handed use.

---

## What is in this repo

```
prototype/     the coded prototype — React 18 + Vite + TypeScript
  src/         flow.tsx (screens + session), i18n.ts (602 strings × 4 languages),
               hospital.ts (the demo hospital), voice/
               screens.tsx onboarding · home.tsx home, notifications, settings
               rx.tsx prescription · nav.tsx navigation · visit.tsx token & journey
               appt.tsx appointments · care.tsx recording & payments · help.tsx SOS
  voice-server/optional self-hosted Whisper + Indic Parler-TTS (FastAPI)
journey-3d/    a 3D walkthrough of the patient journey
design/        Figma exports: onboarding, navigation and service flows, and the IA
USER-FLOW.md   the complete mobile user flow journey, every screen and branch
CLAUDE.md      project context for AI coding agents
```

---

## What works today

52 screens: the whole information architecture, built and walkable by voice.

| Flow | Screens | What it does |
|---|---|---|
| Onboarding | L0–A4 | language, voice setup, permissions, records or new patient |
| Home | H0 | visit status, quick actions, everything else, notification bell |
| Prescription | P1–P4 | confirm, camera, on-device OCR, read aloud, answer questions |
| Navigate | N1–N5 | find a place, confirm, locate, walk step by step, arrive |
| My visit | V1–V2 | the five counters of a visit; token and queue |
| Appointments | B0–B6 | book, read back, confirm; reschedule and cancel |
| Recording | C1–C3 | the doctor's consent first, then record, then saved |
| Payments | Y1–Y3 | what is due, pay in your own UPI app, receipt |
| Help | HP, HA, HD, SOS | a person, with live status; the help desk number; hold-and-confirm emergency |
| Notifications | NT | four notices, read out numbered |
| Settings | ST | language, speed, detail, vibration, emergency contact |

### Read my prescription — the Round 2 flow

The core flow, end to end and entirely on the device:

```
Home  →  "Read my prescription"
      →  VaaniCare confirms back: "You want me to read a prescription — yes?"
      →  point the camera, "take the photo"
      →  the text is recognised on the device
      →  read aloud in plain language, in your language
      →  ask follow-up questions by voice
```

Say *"when do I take the second medicine?"* and it answers
*"Paracetamol 650 mg: take it after dinner."* Ask in Telugu, and it answers in
Telugu.

**It never invents medical content.** Everything spoken is either copied off the
paper or an explicit statement that something was *not* on the paper. If a dose,
a timing or a duration is missing, VaaniCare says so and points you at the
pharmacist rather than filling in a plausible-sounding number. A medicine's
purpose is only given for the clearly labelled sample medicines.

If the photo cannot be read — bad light, handwriting, no camera — it says so and
offers either another go or the bundled sample. It never shows a guess.

### The full voice onboarding journey

21 screens, end to end, in four languages:

```
Launch → Language & voice → Voice setup (mic, speech, data, hearing check,
location) → Welcome → returning patient (application number → code → records)
                    └ new patient (name, mobile, date of birth, sex, consent)
```

Hands-free turn-taking, read-back confirmation, "repeat" and "back" on every
screen, saying a button's label to press it, spoken permission alerts, a
touch-only path for patients who cannot use voice, and recovery paths for a
denied microphone or a record that is not found.

There is also a moderator panel for user testing: jump to any screen, switch
language or voice engine, and download a session log of every screen, tap,
spoken line and heard phrase with timestamps.

**[USER-FLOW.md](USER-FLOW.md) documents every screen, branch and use case.**

### Demo data

| | |
|---|---|
| Application number that is found | `SRH-2024-0718` → Priya Sharma |
| Any other 8-digit number | "not found" |
| Verification code | any 6 digits |
| Sample prescription | Amoxicillin 500 mg, Paracetamol 650 mg, Pantoprazole 40 mg |

---

## What is next

- **Indoor navigation** via Bluetooth beacons.
- **Consultation recorder.**
- **Kannada voice.**
- **Handwriting.** The recogniser is built for printed prescriptions. On
  handwriting it reports low confidence and offers a retry rather than guessing.
  This is the single biggest piece of work left.

## Known limits

- Translations are a first draft. A native speaker should check the Telugu,
  Hindi and Tamil strings in `prototype/src/i18n.ts` before testing with
  participants.
- Because the app listens on the language screen, the browser asks for the
  microphone there, before the setup step that explains it.
- Home is not in this build. The flow ends on a "Setup complete" screen.

## Licence of the models used

faster-whisper / Whisper weights — MIT. AI4Bharat Indic Parler-TTS — Apache-2.0.
