# VaaniCare — complete mobile user flow journey

Every screen, every branch and every use case in the coded prototype
(`prototype/`). This document matches the code: screen ids are the ones in
`prototype/src/flow.tsx`, and the voice answers listed are the ones actually
parsed in `prototype/src/screens.tsx`.

Design source: `design/onboarding-userflow.jpg`, `design/navigation-userflow.jpg`,
`design/service-userflow.jpg`, `design/Information-Architecture.jpg`.
3D walkthrough of the journey: `journey-3d/vaanicare-journey-3d.html`.

---

## 1. The journey at a glance

```
start ──► L0 Launch ──► A0 Language & voice
   (moderator)  (2.2s)          │
                                ▼
                         VS1 Voice setup intro
                           │              │
            "start" ◄──────┘              └──────► "later" (touch only)
                 │                                        │
                 ▼                                        ▼
         VS2 Microphone                            A5 Permissions
          │          │                              (touch only)
   allow  │          │ deny                               │
          ▼          ▼                                    │
   VS3 Speech   VS2b Mic off                              │
   recognition   │        │                               │
          │      │ retry  │ skip                          │
          │      ▼        └──────────┐                    │
          │   (back to VS3)          │                    │
          ▼                          │                    │
   VS4 Voice data                    │                    │
          ▼                          │                    │
   VS5 Can you hear me?              │                    │
          ▼                          ▼                    │
   VS6 Location ──────────────► VS7 Voice guide ready     │
                                     │                    │
                                     ▼                    │
                                 A1 Welcome ◄─────────────┘
                                 │        │
            "been here before"   │        │   "first visit"
                                 ▼        ▼
                 A2 Application number    A6 Your details
                     │          │              │
            found    │          │ not found    │ name → mobile → dob
                     │          ▼              │  → sex → consent
                     │     A2b Not found       │
                     │       │        │        │
                     │ retry │        │ "first visit"
                     │       │        └────────┤
                     ▼       ▼                 ▼
              A2c Verify code            A4 Profile ready
                     │                          │
                     ▼                          │
              L1 Finding records (4s)           │
                     ▼                          │
              A3 Records found                  │
                     │                          │
                     └─────────► H0 Home ◄──────┘
                                    │
   ┌──────────┬──────────┬──────────┼──────────┬──────────┬──────────┐
   ▼          ▼          ▼          ▼          ▼          ▼          ▼
Prescription Navigate  My visit  Appointments Record   Bills      Help
   │          │          │          │          │          │          │
   │          ▼          ▼          ▼          ▼          ▼          ▼
   │   N1 Where to?   V1 Journey  B0 Booked  C1 Consent Y1 Bills  HP What kind
   │          │          │  └► V2   │  └► B1 dept       │          │   │
   │          ▼          │   Token  ▼     └► B2 doctor  ▼          ▼   ▼
   │   N2 Confirm back   │        C2 Rec   └► B3 day   Y2 UPI    HA   SOS
   │          │          │          │      └► B4 time   │      on the │
   │          ▼          │          ▼      └► B5 CONFIRM│       way   ▼
   │   N3 Where are you? │        C3 Saved └► B6 Booked ▼          hold 3s
   │     │        │      │                            Y3 Paid    + confirm
   │   found   not found │
   │     │        └──► "I cannot tell where you are" ──► HP
   │     ▼
   │   N4 Walking ── "repeat" · "where am I" · "what's around" · "I'm lost"
   │     │
   │     ▼
   │   N5 Arrived ──► V2 Token  /  Home
   │
   │   (bell, top right) ──► NT Notifications ──► the screen that notice is about
   │   (settings row)    ──► ST Settings
   ▼
P1 Confirm back  ── "no" ──► back to Home
                    │ "yes"
                    ▼
            P2 Point the camera ──── "use the sample" ───┐
                    │ capture                           │
                    ▼                                   │
            P3 Reading (OCR) ──── unreadable ──► retry ──┤
                    │ read                               │
                    ▼                                    ▼
P4 Prescription read out ◄───────────────────┘
   │
   └─ follow-up questions, then Done ► Home
```

52 screens in total. `start` and `END` are prototype scaffolding, not product
screens. Every other screen returns to H0.

---

## 2. Global behaviour — true on every screen

These rules are implemented once in `prototype/src/voice/VoiceProvider.tsx` and
apply everywhere. They are the heart of the product, not per-screen features.

**Help · Repeat · Back, on every screen.** The design puts all three on every
screen and so does the build: Back at the top left, the Repeat button beside
the mic in the dock, and a **Help button at the top right** that goes straight
to HP. Help is hidden in exactly two places, and on purpose — during onboarding
(there is no visit to be helped with yet) and on the help screens themselves.
`showsHelp()` in `flow.tsx` is the one list that decides this.

**Speak, then listen.** VaaniCare reads the screen aloud when it opens, at 1×
speed. When it finishes asking a question, the mic opens by itself and a banner
reads "Your turn · I'm listening…". It stops when the user pauses, acts on what
it heard, and shows "I heard …" so the user can check it.

**Confirm-back before acting.** Anything the user dictates is read back and
confirmed before it is used. This is wired in for the two places where the user
supplies data: the application number (A2) and the date of birth (A6). Both read
the value back and wait for yes/no.

**It never talks at the user.** If nobody answers, a screen may ask once more,
then VaaniCare waits quietly. If it fails to understand twice in a row it stops
listening until the user taps or holds the mic.

**Hold to talk** works at any time and interrupts VaaniCare mid-sentence, the
same as a real voice assistant.

**Saying the main button's label presses it**, in every language — "అనుమతించండి",
"आगे बढ़ें", "தொடரவும்".

**"Repeat" and "back"** work on every screen, in all four languages
(మళ్ళీ, फिर से, மீண்டும்).

**Permission alerts are read aloud** — the iPhone microphone, speech recognition
and location alerts are drawn as in the design, spoken, and then VaaniCare
listens for "Allow" or "Don't allow".

**Touch is always available** and never required. Every spoken action has a
visible control.

---

## 3. Screen by screen

### start — Start (moderator)
Not part of the product. Moderator taps **Start session**; the prototype unlocks
audio and replaces itself with L0.

### L0 — Launch
Brand splash. Auto-advances to A0 after 2.2 seconds (replaces itself, so "back"
never returns here).

### A0 — Language & voice
**Asks:** "Hello, I'm VaaniCare. Which language would you like? Say English,
Telugu, Hindi or Tamil." Asked in English and Telugu; if nobody answers, asked
again in Hindi and Tamil.

**Understands:** a language name in any of the five languages; "female" / "male"
to pick the voice; "sample" to hear a sample; "yes"/"no" to the confirm-back.

**Use cases:**
- *Says "Telugu"* → the whole app switches to Telugu and VaaniCare checks in
  Telugu: "తెలుగులో కొనసాగించమంటారా?". "అవును"/"yes" continues; "no" asks again.
- *Says "Yes, I'm okay with Telugu"* → answers the question and the confirm-back
  at once, and goes straight on.
- *Picks Kannada* → text only for now; there is no voice, so VaaniCare skips the
  spoken confirmation and moves to VS1.
- *Taps a language, then Continue* → same result, no voice needed.

**Exits:** VS1 (all paths).

### VS1 — Voice setup intro
**Asks:** whether to set the voice up now or use touch only.

**Understands:** "start"/"next" → VS2. "later" → asks "Use touch only?" first,
because touch-only switches the voice off for the rest of setup; "yes" to that
confirms touch only. In Telugu and Tamil the word for "later" (తర్వాత, பிறகு)
also means "next", which is why the confirm-back is checked first.

**Exits:** VS2 (voice setup) or A5 (touch only).

### VS2 — Microphone  *(step 1 of 5)*
**Asks:** to allow the microphone, and explains that VaaniCare only listens after
it asks something or while the mic button is held.

**Use cases:**
- *Allow* → the real browser microphone prompt appears. Granted → VS3.
- *Allow, but the browser blocks it* → VS2b.
- *"Don't allow"* → microphone is switched off for the session → VS2b.

### VS2b — Microphone off
The recovery screen. Explains that VaaniCare still works by tapping and typing,
and how to turn the microphone on in Settings.

**Exits:** "Try again" → VS3 (replaces itself). "Skip" → VS6.

### VS3 — Speech recognition  *(step 2 of 5)*
Explains that speech is turned into text so VaaniCare can answer, in all four
languages. Allow or deny — either way the flow continues to VS4.

### VS4 — Voice data  *(step 3 of 5)*
Three toggles, each off by default except what is required:
- keep my questions,
- "Hey VaaniCare" hands-free wake word (listens only while the app is open),
- share with my care team.

**Understands:** "yes"/"next" → VS5.

### VS5 — Can you hear me?  *(step 4 of 5)*
**Asks:** "Hello. I'm VaaniCare. Can you hear me clearly?"

**Use cases:**
- *"Yes" / "I can hear you"* → VS6.
- *"No" / "too quiet"* → VaaniCare raises the volume and asks again. It does not
  move on until the user can hear it.

### VS6 — Location  *(step 5 of 5)*
Explains that location and Bluetooth beacons are used only while VaaniCare is
open, to know which room the user is near.

**Use cases:** *Allow* → "while using the app". *Don't allow* → denied. Either
way → VS7.

### VS7 — Voice guide ready
Confirmation that voice setup is done. "yes"/"next"/"start" → A1. No back button.

### A5 — Permissions (touch only)
The touch-only branch from VS1. Permissions are presented visually, with no
voice. "Continue" or "Skip" → A1.

### A1 — Welcome
**Asks:** whether the patient has been to this hospital before.

**Use cases:**
- *"Yes"* → A2 (look up the existing record).
- *"No" / "first visit"* → A6 (create a new patient).
- *Taps an option, then says "next"* → same.
- A language chip on this screen jumps back to A0 to change language.

### A2 — Application number
**Asks:** for the application number, which the user reads out digit by digit.

**Confirm-back:** VaaniCare reads the number back and asks "Is that right?".
"Yes" searches; "no" clears it and asks again.

**Understands:** spoken digits (Latin digits, number words, or native digits —
see `prototype/src/voice/parse.ts`); "scan" to fill the demo number; "next" to
search once 8 digits are in.

**Use cases:**
- *`SRH-2024-0718`* → the demo record (Priya Sharma) → A2c.
- *Any other 8-digit number* → A2b.

### A2b — Not found
Shown in place of A2 with a "not found" message.

**Use cases:** *Try again* → back to entry. *"First visit" / "I'm new"* → A6.

### A2c — Verify code
A 6-digit code. Any 6 digits verify in the prototype. A fake SMS banner with the
code appears; tapping it fills the code in. Spoken digits work too.

**Exits:** L1.

### L1 — Finding records
A 4-second loading screen, then replaces itself with A3.

### A3 — Records found
Shows the matched record.

**Use cases:** *"Yes" / "next"* → END. *"No"* → VaaniCare explains what to do
when the record is not the right one, and stays.

### A6 — Your details (new patient)
A spoken form. VaaniCare asks for one thing at a time and fills the next slot
that is still empty:

1. **Name** — parsed from natural speech ("my name is Priya Sharma").
2. **Mobile** — 10 digits; a leading `91` country code is stripped. Fewer than 10
   digits → "I need 10 digits" and it asks again.
3. **Date of birth** — accepts "10/27/1999", "27 October 1999", "October twenty
   seventh, nineteen ninety nine" or "27 అక్టోబర్ 1999".
   **Confirm-back:** read back with the month as a word — "27 October 1999. Is
   that right?" — so day and month can never be swapped. "No" asks again.
4. **Sex** — female / male / other.
5. **Consent** — "yes" accepts; "no" gets an explanation that consent is needed.

Once all five are valid, VaaniCare says "OK" and goes to A4. The user can also
type every field.

### A4 — Profile ready
Confirmation that the profile is created. "yes"/"next" → END. No back button.

### H0 — Home
The hub the patient comes back to all day. It answers three questions before it
offers anything: who you are, where you are in today's visit, and what you can
say.

**On the screen:** the brand, a **notification bell with a count**, a greeting,
the **large mic button** (hold it and say what you want — for a patient who
cannot see the list, this button is the whole app), the **visit status card** (token number, and the next step with its room), four
**quick actions** (Navigate · My token · Book · Help), then the full list:
read my prescription, guide me to a department, my visit, appointments, record
my consultation, bills and payments, help from a person, settings — and the
emergency row last, in red.

**Says, on arrival:** "Your token is A, 4 2. Next is Consultation." then "You
are at the home screen. You can say: read my prescription, take me to a
department, my token, book an appointment, my bills, or help."

**Understands:** prescription / medicine → P1. department, where is, take me to
→ N1. token, my number, queue, my turn → V2. my visit, next step → V1.
book, appointment → B0. bill, pay, UPI → Y1. record, consultation → C1.
help, staff → HP. emergency, SOS → SOS. notifications, what is new → NT.
settings, change the language → ST. Each of those in all four languages.

It also starts loading the OCR engine in the background, so the first scan is
not slow.

### NT — Notifications
Opened from the bell. Four notices, **read out numbered** so they can be chosen
without seeing them: your turn is near, appointment tomorrow, a bill is waiting,
medicine reminder.

**Understands:** "one", "two", "third", "four", or the subject ("token",
"bill") → opens that notice's screen. "Mark all as heard" clears the bell count
and the screen then says "Nothing new" above the notices, which stay readable.

### ST — Settings
Language (all four, switchable mid-session and spoken in the new language from
the next line), speaking speed, how much VaaniCare says, vibration with each
step, emergency contact, healthcare centre, privacy, and the **accessibility
statement**, which opens in place and is read aloud rather than linking away.

### P1 — Confirm back
**The confirm-back rule, applied to the whole feature.** Nothing is scanned
until VaaniCare has repeated the request and heard "yes".

**Asks:** "You want me to read a prescription — yes?"

**Use cases:** *"Yes"* → P2. *"No"* → "All right. Back to the start." → Home.

### P2 — Point the camera
The live camera with corner marks showing where to hold the paper.

**Asks:** "Hold the paper flat, about one hand away from the phone. When you are
ready, say: take the photo."

**Understands:** "take the photo", "photo", "capture", "scan", "yes" → captures
the frame. "sample" → uses the bundled sample instead.

**Use cases:**
- *Camera allowed* → the frame is captured, turned to high-contrast greyscale
  (which is what the recogniser reads best) and passed to P3.
- *Camera blocked or unavailable* → the screen says so, and the main button
  becomes "Use the sample prescription". The flow never dead-ends.

### P3 — Reading it
Runs the recogniser on the captured photo, with a progress bar and "Reading it
now. One moment."

**Use cases:**
- *Read successfully* → P4.
- *No medicines found* → "I could not find any medicines on that photo. We can
  try again, or I can use the sample prescription."
- *Confidence below 55%* → "I could not read that clearly", with the same two
  ways out.
- *Recogniser fails to start* → same honest message, sample still offered.

In every failure case the user gets **Scan again** or **Use the sample**. It
never shows a guess.

### P4 — Prescription read out
Reads the whole prescription aloud: how many medicines, then each one in plain
language, then "You can ask me about any medicine."

On screen: a numbered card per medicine with the printed name and the plain
sentence, a **SAMPLE DATA** badge when the bundled sample was used, and a
**What I read** panel showing the raw recognised text and the confidence score,
so nothing is hidden from the user.

**Follow-up questions understood** (by name, or "first" / "second" / "third"):

| Question | Answer |
|---|---|
| "When do I take the second medicine?" | "Paracetamol 650 mg: take it after dinner." |
| "How many days for amoxicillin?" | "Amoxicillin 500 mg: for 5 days." |
| "How many paracetamol?" | "Paracetamol 650 mg: one tablet each time." |
| "What is pantoprazole for?" | "Pantoprazole 40 mg is to protect your stomach." |
| "Read everything again" | the whole prescription again |

**When it does not know, it says so.** If a dose, a timing or a duration is not
printed on the paper, VaaniCare says "The prescription does not say … Please ask
the doctor or the pharmacist — I will not guess." A medicine's purpose is only
ever given for the curated sample medicines; for anything else it refuses in the
same way. A question it cannot classify falls through to the normal "I didn't
catch that" retry rather than a wrong answer.

**Exits:** "Done" → Home. "Scan again" → P2.

## 2 · NAVIGATE — getting there

### N1 — Where do you want to go?
Every destination in the hospital, grouped: departments, counters, facilities.
Each row says where it is and how far.

**Says:** "Where would you like to go? You can say a department like
cardiology, a counter like the pharmacy, or the washroom, the lift or the exit."

**Understands:** the place by any name people actually use, in any of the four
languages — "heart", "గుండె", "दिल", "இதயம்" all reach Cardiology; "toilet",
"వాష్‌రూమ్", "शौचालय", "கழிவறை" all reach the washroom. The longest match wins,
so "blood test" goes to the lab and not past it.

**Doctors are destinations too.** Saying "Doctor Rao", "రావు", "राव" or "ராவ்"
answers "Doctor Anil Rao sits in Room 204, floor 2. Shall I take you there?"
and routes to that room — the name on the appointment slip is often all a
patient has.

**Where you went before** appears at the top once a route has been walked, so
the second trip to the pharmacy is one tap or one word.

**When it does not know the place, it says so** and asks again. It never sends
someone to the nearest-sounding department.

### N2 — Destination details, and the confirm-back
**Nothing starts walking until this screen has been answered.**

**Says:** "Cardiology is at Room 204, floor 2, about 120 metres away. The route
is step-free, by lift. Shall I take you there?"

**Use cases:** *"Yes"* → N3. *"No" / "somewhere else"* → back to N1.

### N3 — Where are you standing?
Indoor positioning needs a beacon or the QR code at the entrance.

**Located** → "Found you. You are near the main entrance." → N4.
**Not located** (location was refused during onboarding) → **it says so**:
"I cannot tell where you are. The signal inside the building is weak here. I can
still tell you the way from the main entrance, or call a staff member to walk
with you." → guide from the entrance, or HP.

### N4 — Walking, one step at a time
One instruction on the screen, one instruction spoken, a short buzz with each
new one. A progress bar of steps, and three standing questions as chips.

**Understands at any time:** "next" / "done" → the next step. "repeat" → say it
again. "where am I" → "You are on floor 2, about 45 metres from Cardiology."
"what is around me" → a different landmark each time. "I am lost" → "That is all
right. Stand still for a moment. I will start the route again from here." —
and it does, from step one. "stop" → stops guiding and goes home.

### N5 — Arrival
"You have arrived. Cardiology is in front of you. Would you like me to check
your token, or go back home?"

---

## 3 · MY VISIT

### V1 — The visit journey
The five counters of an outpatient visit — Registration, Consultation, Lab test,
Pharmacy, Billing — each with its room and a state: done, happening now, next,
later. The current and next steps carry a **"Take me there"** button that drops
straight into N2.

**Says:** "You have finished 1 of five steps. Right now it is Consultation, at
Room 204, floor 2. After that comes Lab test. Say 'take me there' and I will
guide you."

### V2 — Token monitoring
The queue display on the wall, spoken.

**Says:** "Your token is A, 4 2. They are calling A, 3 8 now. 4 people are ahead
of you, about 20 minutes. Shall I tell you when your turn is near?"

**Use cases:** *"Yes"* → "I will tell you when two people are left, and the
phone will buzz." *"Take me to the room"* → N2 for the consultation room.

---

## 3.3 · APPOINTMENTS

### B0 — What is already booked
The upcoming appointment, read out in full, with three things that can be said:
"book", "change the time", "cancel".

**Cancelling is confirmed back first:** "You want to cancel Doctor Anil Rao on
Tuesday, 1 December at 10:30 in the morning. Is that right?" An appointment is
never thrown away on a single misheard word.

### B1 — Which department
Cardiology, General Medicine, Orthopaedics, Eye care — with how many doctors
each has. Understands the same place words as the navigation search.

### B2 — Which doctor
The doctors in that department, numbered. Understands a name ("Rao", "రావు",
"राव", "ராவ்") or a position ("the first one", "second").

### B3 — Which day
The next four days, spoken as "Tuesday, 2 December". Understands "tomorrow",
a position, or the weekday by name.

### B4 — What time
That doctor's free slots, spoken as "10:30 in the morning". Understands the
time, or a position.

### B5 — Read it back
**The confirm-back before anything is written.** "Let me read it back. Doctor
Anil Rao, Cardiology, on Tuesday 2 December, at 10:30 in the morning. Shall I
book it? Say yes or no."

### B6 — Booked
"It is booked. … Your reference number is A 7 1 4. I will remind you the day
before."

---

## 3.4 · CONSULTATION RECORDING

### C1 — Consent, first
**The doctor's consent, not just the patient's.** "I can record what the doctor
says, so you can listen again at home. It stays on this phone and is not sent
anywhere. Have you asked the doctor? Say yes to start."

### C2 — Recording
A timer, and **VaaniCare goes quiet** so it never talks over the consultation.
"stop" ends it.

### C3 — Saved recordings
Length and day, with play and delete. In the prototype the audio itself is not
kept — only the length, to show the flow, and the screen says so.

---

## 3.5 · PAYMENTS

### Y1 — Bills
"You have two bills: Consultation fee, 300 rupees, and Blood test, 850 rupees.
The total is 1,150 rupees. Would you like to pay by U P I, or go to the billing
counter?" Choosing the counter routes to N2 for billing.

### Y2 — Paying
**Read back with the amount and who it goes to**, and clear about the limits:
"I will ask your U P I app to pay 1,150 rupees to Sunrise Hospital. You approve
it yourself in that app — I never handle your money."

No bank details are ever asked for or stored, and in this prototype no real
payment is made. The screen says that in all four languages.

### Y3 — Paid
The amount, and a receipt number kept with the visit.

---

## 4 · HELP — reachable from everywhere

### HP — What kind of help?
Someone to walk with me · someone to read a paper to me · help at a counter ·
something else · emergency.

### HA — Help on the way
Three states, each announced as it happens: **request sent** (with where the
patient is standing) → **a staff member has seen it** → **they are walking to
you**. If no one answers, it offers to call the help desk.

### HD — Call the help desk *(4.3)*
Where "no one has answered" ends. The number is **read out digit by digit** —
a phone number heard once as a whole is a phone number lost — with "call now"
(a real `tel:` dial on a phone) and "take me to the desk", which hands over to
the navigation flow.

### SOS — Emergency
Deliberately hard to fire by accident and easy to reach on purpose:
**a three second hold**, then a spoken confirmation naming exactly what is sent
and to whom, then it goes. By voice it takes **two** "emergency"s — the first
asks, the second sends.

After sending: "The alert is sent. Staff know where you are and are coming.
Stay where you are. I am staying with you."

---

### END — End of prototype
The moderator's end card. The app itself has no end: every flow returns to H0.

---

## 4. Use-case walkthroughs

**Returning patient, fully by voice (the main demo path)**
L0 → A0 "Telugu" → confirm → VS1 "start" → VS2 allow → VS3 allow → VS4 "yes" →
VS5 "yes" → VS6 allow → VS7 "yes" → A1 "yes" → A2 reads the number, confirms →
A2c reads the code → L1 → A3 "yes" → END.

**New patient, fully by voice**
… → A1 "first visit" → A6 name → mobile → date of birth (confirmed back) → sex →
consent → A4 → END.

**Patient who cannot or will not use voice**
A0 pick language by tap → VS1 "later" → confirm "use touch only" → A5 → A1 → …
Everything after this is touch, and VaaniCare stays silent.

**Microphone denied**
VS2 "Don't allow" → VS2b explains the recovery → either fix it in Settings and
"Try again", or "Skip" to VS6 and carry on without voice.

**Loud hospital lobby**
A screen asks, gets nothing, asks once more, then waits quietly. Two
misunderstandings in a row and it stops listening until the user taps or holds
the mic. It never guesses.

**Wrong record found**
A2 → the number is not the demo record → A2b → "first visit" → A6 creates a new
patient instead.

**Reading a prescription, fully by voice (the Round 2 demo path)**
Home "read my prescription" → P1 "yes" → P2 hold the paper up, "take the photo"
→ P3 reads it → P4 reads all three medicines aloud → "when do I take the second
medicine?" → "Paracetamol 650 mg: take it after dinner." → "done" → Home.

**A prescription the camera cannot read**
P2 capture → P3 confidence too low → "I could not read that clearly" → either
"scan again" for another go, or "use the sample" to carry on.

**Finding the cardiology department, fully by voice**
Home "take me to cardiology" → N1 hears the place → N2 "Room 204, floor 2,
about 120 metres, step-free by lift. Shall I take you there?" → "yes" → N3
locates → N4 "Walk straight ahead for about 15 metres." → "next" … six steps,
with "where am I" and "what is around me" answered along the way → N5 arrival →
"my token" → V2.

**Lost halfway down a corridor**
N4 → "I am lost" → "That is all right. Stand still for a moment. I will start
the route again from here." → back to step one from where the patient is.

**The building cannot place the patient**
Location was refused at VS6 → N3 says so plainly and offers two real options:
directions from the main entrance, or a staff member to walk with them (HP).

**Waiting for a turn**
Home → the visit card shows token A 42 → V2 "They are calling A 38 now. 4 people
ahead, about 20 minutes. Shall I tell you when your turn is near?" → "yes" →
the phone buzzes and speaks when two are left → "take me to the room" → N2.

**Booking a follow-up by voice**
Home "book an appointment" → B0 reads the existing one → "book" → B1 "heart" →
B2 "the first one" → B3 "tomorrow" → B4 "half past nine" → **B5 reads the whole
thing back** → "yes" → B6 with a reference number.

**Cancelling the wrong appointment, prevented**
B0 "cancel" → VaaniCare reads back exactly which appointment → "no" → nothing
happens.

**Recording the consultation**
Home "record my consultation" → C1 explains where the audio stays and asks
whether the doctor has agreed → "yes" → C2 runs with VaaniCare silent →
"stop" → C3 saved.

**Paying the bill**
Home "my bills" → Y1 reads both bills and the total → "pay by UPI" → Y2 reads
back the amount and who it goes to, and says the patient approves it in their
own app → Y3 receipt. Or "billing counter" → N2 routes there instead.

**Needing a person**
Any screen → "help" → HP "someone to walk with me" → HA sends the request with
the patient's location → seen → on the way. No reply → call the help desk.

**An emergency**
SOS → hold three seconds (or say "emergency" twice) → a spoken confirmation
naming what is sent and to whom → sent, and VaaniCare stays with the patient.

---

## 5. Demo data

| Thing | Value |
|---|---|
| Application number that is found | `SRH-2024-0718` → Priya Sharma |
| Any other 8-digit number | "not found" (A2b) |
| Verification code | any 6 digits |
| Sample prescription | Amoxicillin 500 mg, Paracetamol 650 mg, Pantoprazole 40 mg |
| Printable sample to scan | `prototype/public/sample-prescription.svg` |
| Hospital | Sunrise Hospital, Hyderabad |
| Departments | Cardiology (Room 204, floor 2), General Medicine (112, floor 1), Orthopaedics (218, floor 2), Eye care (108, floor 1) |
| Counters | Registration 3 and Pharmacy 5 and Billing 7 (ground), Lab 2 (floor 1) |
| Facilities | Washroom, lift, drinking water, waiting area, exit |
| Doctors | Anil Rao, Fatima Sheikh (Cardiology) · Sunitha Reddy (General Medicine) · Meera Iyer (Eye care) · Imran Khan (Orthopaedics) |
| Token | A 42, now serving A 38, 4 ahead, about 20 minutes |
| Visit stage | Registration done, Consultation now |
| Bills | Consultation fee 300, Blood test 850 — total 1,150 |
| Notifications | turn is near · appointment tomorrow · bill waiting · medicine reminder |

All hospital data lives in `prototype/src/hospital.ts`, so a real deployment
swaps one file for the hospital's own directory, beacon map and queue API.

All of it is clearly labelled sample data. No real patient data is in the
prototype.

---

## 6. Languages

Voice and text in **English, Telugu, Hindi, Tamil**. **Kannada** is text only for
now — the screens fall back to English text and VaaniCare stays silent.

Every on-screen and spoken string lives in `prototype/src/i18n.ts`. The brand is
written in native script in the spoken (`say.*`) lines — వాణీకేర్, वाणीकेयर,
வாணிகேர் — so it is pronounced correctly.

**Once a language is chosen, VaaniCare never drops back into English.** All 306
strings are translated in all four languages; the single exception is
`say.a0.intro.en`, the very first prompt on the language screen, which asks
"which language would you like?" in English and Telugu before a choice has been
made, and then again in Hindi and Tamil if nobody answers. Every other line —
every question, every confirmation, every prescription sentence — is spoken and
shown in the patient's own language.

**The voice itself** comes from one of two engines. The app prefers the
open-source server when it is running, because a phone or laptop often has no
Telugu or Tamil voice installed, and without one VaaniCare would simply stay
silent in that language. With the server, all four languages get a consistent
AI4Bharat voice (Lalitha for Telugu, Divya for Hindi, Jaya for Tamil) regardless
of the device.

---

## 7. What this prototype does not cover

- **Real indoor positioning.** The walking directions, floors and distances are
  real screens with demo data behind them; there is no BLE beacon or QR scan in
  this build, so N3 always locates the patient unless location was refused.
- **A real hospital queue, diary or billing system.** The token, the
  appointments and the bills are demo data in `hospital.ts`; nothing is sent to
  or read from a hospital system.
- **A real payment.** Y2 hands over to the patient's own UPI app in the design;
  in the prototype no payment is made and no bank detail is asked for or stored.
- **Real recorded audio.** C2 runs the flow and keeps the length; the audio
  itself is not written to disk in this build.
- **Free conversation** / the Ask screen ("Where is the lab?").
- **Handwritten prescriptions.** The recogniser is built for printed text. On
  handwriting it will usually report low confidence and offer a retry, which is
  the intended behaviour — but it will not read the handwriting.
- **Kannada voice** (text falls back to English).
