# VaaniCare — 60-second pitch film
Production pack for Gemini / Flow generation + Veed.io edit.
Format override requested by the editor: **6 shots x 10 seconds = 60 seconds.**
No on-screen text. No closing text card. No music. Silent generation, voiceover added in post.

---

## A. Evidence diagnosis

**Status: GREEN — grounded.**

Confirmed from the repo and the user research in `../User data/`:
- Product: voice-first app, eyes and ears of a blind / low-vision patient in a hospital. Patient speaks, app speaks back.
- Round 2 shipped flow: "Read my prescription" — H0 home -> P1 confirm-back -> P2 camera -> P3 on-device OCR -> P4 read aloud + spoken follow-ups.
- OCR is Tesseract in WebAssembly, in the browser. The photo never leaves the phone. No API keys.
- Confirm-back is global: nothing is acted on until it is repeated back and a yes is heard.
- Safety rule in `src/prescription.ts`: never invents medical content. If a dose or duration is not printed, it says so and refuses to guess.
- Languages: voice + text in English, Telugu, Hindi, Tamil. Kannada text only.
- Sample prescription in the build: Amoxicillin 500 mg, Paracetamol 650 mg, Pantoprazole 40 mg — labelled SAMPLE DATA.

Research evidence for the friction (participants with complete blindness):
- "But what is the, what doctor has written, I'll not be able to know." (User 4, 35+)
- "I asked them to put tablets in 3 separate covers so I knew which was which." (User 2, 31)
- "When I went home, I wrote in Braille label on the packet what the tablet was." (User 2)
- "Because the Braille label is not there... every time I need to ask you only." (User 4)
- "I should be able to scan the prescription." (User 4)

Labelled assumptions:
- The hero is a fictional composite of participants 2 and 4. Mark the film **AI REENACTMENT — actor portrayal, not a real patient.**
- The hospital corridor and pharmacy bag are illustrative staging, not a named hospital.
- The spoken dosage line in the voiceover is the bundled **sample prescription**, not a real one.
- Hackathon rulebook text was not supplied, so this pack follows the safe defaults: no fabricated metrics, no claimed users, no partnerships, sample data named as sample.

---

## B. Story foundation

When **Ravi** needs to **take the right medicine at the right time**, **printed paper he cannot read and strips that all feel identical** get in the way; **VaaniCare** helps by **listening to him, confirming what it heard, reading the prescription on the phone itself and saying it in plain words in his language**, allowing **him to take his own medicine without asking anyone.**

- HERO — Ravi, 34, blind, walks with a white cane, uses a smartphone daily.
- GOAL — know which tablet is which, and when to take it.
- VILLAIN — print he cannot read, and three strips that feel the same. Not his blindness. The paper.
- GUIDE — VaaniCare, acting only inside the shipped flow.
- AFTERLIFE — he holds the right strip and walks out by himself. Independence, not a cure.

---

## C. Six-shot screenplay (10s each)

| # | Time | Purpose | Visible emotion | Beats 0-3 / 3-7 / 7-10 | Setting + props | Camera | Light | Optional SFX (post) | Opens on / Ends on | Label |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 00:00-00:10 | Hero + goal | Hopeful, then puzzled | Opens the folded paper / thumb traces the printed lines, turns it over / stops, lowers it | Corridor by a pharmacy counter, folded A5 prescription, white cane | Slow push-in, medium-wide to medium | Soft window daylight from the left | Corridor room tone, distant trolley | Opens standing with folded paper. Ends: paper at chest in left hand, head lifted right, still | REENACTMENT |
| 2 | 00:10-00:20 | Conflict | Quiet frustration | Sits, paper on knee / lays out 3 identical strips, fingertips over each / shoulders drop, hand finds the phone | Steel bench, paper pharmacy bag, 3 white blister strips | Static medium, low 45 degrees | Same left daylight, cooler on the bench | Paper bag rustle, foil strip tap | Opens on the same standing frame as Shot 1 end. Ends: right palm on the strips, left hand touching the phone in his shirt pocket | REENACTMENT |
| 3 | 00:20-00:30 | Guide — voice in | Trying something, then listening | Draws phone out / thumb holds the lower screen, chin lifts, one short spoken phrase / goes still and listens | Phone held in left palm, screen glowing soft blue, no readable UI | Static medium, three-quarter angle, no mouth close-up | Warm key on his face | Soft haptic tick | Opens on the same bench frame. Ends: phone at chest, screen glowing, face attentive | REENACTMENT + proposed neutral screen |
| 4 | 00:30-00:40 | Guide — the scan | Careful concentration | Lays paper flat on his thigh / raises the phone a hand's width above it, moves it slowly across / holds still, small nod | Paper flat, phone above it | Over-the-shoulder, slight downward tilt, settles | Same daylight, brighter on the paper | Faint shutter click | Opens on the same chest-height frame. Ends: phone lowered to his lap, hands resting, head lifted, waiting | REENACTMENT + proposed neutral screen |
| 5 | 00:40-00:50 | Recognition | Relief, a real smile | Listens, head tilted / right hand reaches the strips and picks the middle one / closes his fingers around it, shoulders drop | Bench, 3 strips, one lifted | Slow push-in to a close-medium | Warm light lifts slightly on his face | Foil strip lift | Opens on the same waiting frame. Ends: strip closed in his right fist on his knee, calm half-smile, head toward the light | REENACTMENT |
| 6 | 00:50-01:00 | Afterlife + CTA | Calm independence | Pockets the phone, bags the paper and strip / stands, takes the cane / walks steadily down the corridor into the light | Corridor, cane, bag, bright far window | Slow dolly back, he stays centred | Bright bloom at the far end | Cane taps, footsteps, corridor tone | Opens on the same seated frame. Ends: he walks out of frame, hold two beats on the bright empty corridor | REENACTMENT |

---

## D. Character image master prompt

Generate once. Reuse this exact image as the character reference for all six shots.

```
Single character reference image. One person only, full body.

HERO A — "Ravi", a 34-year-old South Indian man who is blind. Warm medium-brown
skin, oval face, short trimmed black beard and moustache, thick black hair combed
back and slightly thinning at the temples. Calm relaxed open eyes with a soft
unfocused gaze that does not fix on the lens; chin held a little lifted, the
posture of a person who orients by sound. Average build, steady upright stance,
shoulders relaxed.

Wardrobe: plain sky-blue cotton half-sleeve shirt, buttoned, slightly loose at the
waist; charcoal grey cotton trousers; simple brown leather sandals; a thin steel
wristwatch on the left wrist. A white mobility cane with a red lower band and a
grey rolling tip held in his right hand. A folded white A5 sheet of paper in his
left hand.

Composition: single standing three-quarter full-body view, face unobstructed and
clearly lit, cane and both hands visible, plain warm neutral grey-beige backdrop.

Style: photoreal cinematic portrait, soft natural daylight from the left, 50mm lens
look, gentle shallow depth of field, realistic skin texture and visible cotton
weave, documentary realism, no stylisation, no colour grading effects.

Identity lock: this exact face, beard, hair, skin tone, build, blue shirt, charcoal
trousers, sandals, steel watch and white cane stay identical in every later shot.
Expression may change. Identity may not.

No text, no lettering, no logos, no captions, no watermark, no second person.
```

---

## E. Six silent video prompts

Workflow that guarantees the joins: generate Shot 1, export its **final frame as a PNG**, and feed that PNG as the **start / first frame image** for Shot 2. Repeat down the chain. The FIRST FRAME line in each prompt is written to match the previous shot's last frame exactly, so it works either way, but the exported frame is what makes the cut invisible.

Settings: 16:9, highest quality, 10 seconds, same model for all six, character reference attached to every shot, audio generation off.

### SHOT 1 — 10 seconds

```
Attached reference image is the identity source. Photoreal cinematic documentary realism, 16:9.

HERO: Ravi, 34, South Indian man who is blind, short black beard, hair combed back,
sky-blue half-sleeve cotton shirt, charcoal trousers, brown sandals, steel watch,
white mobility cane with a red band in his right hand.

FIRST FRAME: Ravi stands in a quiet daytime hospital corridor beside a pharmacy
counter, pale green walls, a steel bench behind him, a brown paper pharmacy bag
hooked on his left wrist, a folded white A5 paper in his left hand.

ACTION over 10 seconds: he unfolds the paper with both hands. He draws his thumb
slowly across the printed lines, left to right, then down. He turns the sheet over
and tries the back. His head tilts slightly, his brow tightens, and he stops.
One continuous action, no cuts.

EXPRESSION: open, patient, then quietly puzzled. Eyes relaxed and unfocused, he
listens rather than looks. Mouth closed throughout.

CAMERA: one slow push-in from medium-wide to medium, chest height, 35mm look,
steady, gentle handheld float.

LIGHT: soft daylight through a window on the left, cool green bounce from the walls,
natural contrast.

END FRAME: he lowers the opened paper to chest height in his left hand, his right
hand settled on the cane, his head lifted slightly to the right, completely still.

No readable text, no signage, no captions, no logos, no watermark anywhere in frame.
```

### SHOT 2 — 10 seconds

```
Attached reference image is the identity source. Photoreal cinematic documentary realism, 16:9.
Continues directly from the previous shot. Same corridor, same light, same wardrobe.

HERO: Ravi, 34, blind, short black beard, sky-blue half-sleeve shirt, charcoal
trousers, brown sandals, white cane with a red band.

FIRST FRAME: exactly as the previous shot ended — Ravi standing, the opened white
paper at chest height in his left hand, right hand on the cane, head lifted slightly
to the right, pale green corridor wall and a steel bench behind him.

ACTION over 10 seconds: he lowers himself onto the steel bench, rests the paper flat
on his knee, and takes three identical white blister strips out of the brown paper
bag. He lays them side by side on his thigh and runs his fingertips over each one in
turn. They feel the same. He lifts one, turns it over, sets it back down. His
shoulders drop.

EXPRESSION: concentrated, then quietly defeated. Mouth closed. No speech.

CAMERA: static medium shot from a low 45 degree angle, level with the bench,
40mm look, locked off.

LIGHT: the same left-side daylight, a little cooler and flatter on the bench.

END FRAME: his right palm resting flat across the three strips on his thigh, his
left hand lifted to his shirt pocket with his fingers touching the top edge of a
phone, head lifted, still.

No readable text, no signage, no captions, no logos, no watermark anywhere in frame.
```

### SHOT 3 — 10 seconds

```
Attached reference image is the identity source. Photoreal cinematic documentary realism, 16:9.
Continues directly from the previous shot. Same bench, same light, same wardrobe.

HERO: Ravi, 34, blind, short black beard, sky-blue half-sleeve shirt, charcoal trousers.

FIRST FRAME: exactly as the previous shot ended — Ravi seated on the steel bench,
right palm over three white blister strips on his thigh, left hand at his shirt
pocket touching a phone, the white paper on his knee.

ACTION over 10 seconds: he draws the phone out and settles it in his left palm. He
places his right thumb on the lower centre of the screen and holds it there. His chin
lifts and he speaks one short phrase, filmed at a three-quarter angle with no close-up
of the mouth. Then he goes completely still and listens, head tilted a few degrees.
The screen glows a soft even blue with no readable content on it.

EXPRESSION: deciding, then openly listening. Eyebrows lift slightly in attention.

CAMERA: one static medium shot, three-quarter front, 50mm look, shallow focus on his
face and the phone.

LIGHT: the same left daylight, a soft warm key on his face, a faint cool spill from
the phone screen onto his chin.

END FRAME: the phone held steady at chest height in his left palm, screen glowing soft
blue, his right thumb still resting on it, his face attentive and a little hopeful.

No readable text, no user interface text, no icons, no captions, no logos, no watermark
anywhere in frame.
```

### SHOT 4 — 10 seconds

```
Attached reference image is the identity source. Photoreal cinematic documentary realism, 16:9.
Continues directly from the previous shot. Same bench, same light, same wardrobe.

HERO: Ravi, 34, blind, short black beard, sky-blue half-sleeve shirt, charcoal trousers.

FIRST FRAME: exactly as the previous shot ended — Ravi seated, phone held at chest
height in his left palm with the screen glowing soft blue, right thumb on the screen,
face attentive.

ACTION over 10 seconds: his right hand smooths the white paper flat on his thigh. He
raises the phone with his left hand to about one hand's width above the paper, screen
down, and moves it slowly and evenly across the sheet from top to bottom. He holds it
still for a moment and gives a small nod.

EXPRESSION: careful, deliberate concentration. Mouth closed. No speech.

CAMERA: one over-the-shoulder shot from behind his right shoulder, tilted gently down
onto the paper and the phone, 35mm look, slow settle into stillness.

LIGHT: the same left daylight, brighter on the white paper, his face in soft shadow.

END FRAME: the phone lowered to his lap beside the flat paper, both hands resting still,
his head lifted and turned slightly away, waiting.

No readable text on the paper or the screen, no printed words, no captions, no logos,
no watermark anywhere in frame.
```

### SHOT 5 — 10 seconds

```
Attached reference image is the identity source. Photoreal cinematic documentary realism, 16:9.
Continues directly from the previous shot. Same bench, same light, same wardrobe.

HERO: Ravi, 34, blind, short black beard, sky-blue half-sleeve shirt, charcoal trousers.

FIRST FRAME: exactly as the previous shot ended — Ravi seated, phone resting in his lap
beside the flat white paper, both hands still, head lifted and turned slightly away,
three white blister strips on his thigh.

ACTION over 10 seconds: he listens, head tilted, perfectly still for a beat. Then his
right hand reaches across to the three strips, finds the middle one, lifts it, and
closes his fingers around it. His shoulders drop, the tension leaves his jaw, and a
small genuine smile arrives.

EXPRESSION: concentration dissolving into relief and quiet pride. Warm, understated,
never theatrical.

CAMERA: one slow push-in from medium to close-medium, chest height, 50mm look.

LIGHT: the same left daylight, warming very slightly on his face as the shot settles.

END FRAME: the single blister strip closed inside his right fist resting on his knee,
the phone in his left hand at his side, a calm half-smile, his head turned a little
toward the bright corridor light.

No readable text, no packaging print, no captions, no logos, no watermark anywhere in frame.
```

### SHOT 6 — 10 seconds

```
Attached reference image is the identity source. Photoreal cinematic documentary realism, 16:9.
Continues directly from the previous shot. Same corridor, same light, same wardrobe.

HERO: Ravi, 34, blind, short black beard, sky-blue half-sleeve shirt, charcoal trousers,
brown sandals, white cane with a red band.

FIRST FRAME: exactly as the previous shot ended — Ravi seated on the steel bench, a
blister strip closed in his right fist on his knee, phone in his left hand, a calm
half-smile, head turned toward the corridor light.

ACTION over 10 seconds: he slides the phone into his shirt pocket, drops the strip and
the folded paper into the brown paper bag, and stands up from the bench. He takes the
white cane in his right hand, settles the bag on his left wrist, and walks steadily away
from camera down the corridor toward a bright window at the far end, unhurried and sure.

EXPRESSION: settled, self-possessed, lightly content.

CAMERA: one slow dolly back, he stays centred in frame, chest height, 35mm look.

LIGHT: soft daylight from the left, a warm bloom growing at the far end of the corridor
as he approaches it.

END FRAME: he walks out through the bright end of the corridor and leaves frame; the shot
holds for the last beat on the empty, softly glowing corridor.

No readable text, no signage, no captions, no logos, no watermark anywhere in frame.
```

---

## F. Post-production sound sheet (optional, Veed.io)

Generation is silent by design. **No background music** — excluded on purpose. Everything below is optional and added by hand.

| Shot | Optional SFX / ambience | Trigger | Level |
|---|---|---|---|
| 1 | Hospital corridor room tone, one distant trolley | Under the whole shot | Very low bed, -32 dB |
| 1 | Paper unfolding | On the unfold, 0:01 | -26 dB |
| 2 | Paper bag rustle, then foil strips tapping a thigh | 0:12 and 0:15 | -24 dB |
| 3 | Single soft haptic tick | Thumb lands on the screen, 0:22 | -26 dB |
| 4 | Faint camera shutter | On the small nod, 0:38 | -28 dB |
| 5 | One foil strip lifting | Strip picked up, 0:45 | -24 dB |
| 6 | Cane tip taps, soft footsteps, corridor tone opening out | 0:52 to 1:00 | -22 dB, fade out last 1.5s |

Keep the ambience bed continuous across all six shots. One unbroken room tone is what makes six separate generations feel like one place.

---

## G. Voiceover — the only spoken track

One continuous read. English. 142 words, target **58-60 seconds** at a calm 140 wpm. Nothing is embedded in the video prompts.

**Overall voice:** one warm, unhurried Indian-English narrator, mid-range, friendly but never cheerful-salesy. Think a person explaining something to a friend, not an ad. Short real pauses, no rush to fill silence.

| # | Time | Line | Modulation |
|---|---|---|---|
| 1 | 0:00-0:10 | This is Ravi. He cannot see. The doctor gave him a paper. On that paper are his medicines. Ravi cannot read it. | Soft and plain. Drop pitch slightly on "Ravi cannot read it." Full stop pause after it. |
| 2 | 0:10-0:20 | Three little packets. They all feel the same. Which one is for the night? Ravi does not know. He has to ask someone. | Slower. Light lift on the question. Flat, honest landing on "ask someone" — no pity in the tone. |
| 3 | 0:20-0:30 | So he asks his phone instead. He only talks. VaaniCare says it back to him first, to be sure. It never guesses. | Warmer, a small lift of energy on "asks his phone instead." Firm and clean on "It never guesses." |
| 4 | 0:30-0:40 | He holds the phone over the paper and says, take the photo. The phone reads it by itself. The photo never leaves his hand. | Steady, matter-of-fact. Tiny pause before "The photo never leaves his hand", then say it quietly and clearly. |
| 5 | 0:40-0:50 | Then it reads it out loud. One tablet, after dinner, for five days. And if the paper does not say, VaaniCare says that too. | Gentle, almost tender. Space the dosage into three beats: one tablet / after dinner / for five days. |
| 6 | 0:50-1:00 | Now Ravi takes his own medicine. By himself. VaaniCare speaks Telugu, Hindi, Tamil and English. Flow team, let's give every patient this voice. | Lift on "By himself" and let it breathe. The CTA is direct and eye-to-eye, slower, no exclamation. End on silence, not a flourish. |

**Pronunciation:** VaaniCare = "VAH-nee-care". Ravi = "RUH-vee". Telugu = "TEL-uh-goo".

**Accuracy notes for the read:** "one tablet, after dinner, for five days" is the **bundled sample prescription**, not a real one. "The photo never leaves his hand" is literally true — Tesseract runs in the browser on the device. "It never guesses" is the confirm-back rule plus the refuse-to-invent rule in `prescription.ts`. Nothing here claims users, pilots, results or partners.

---

## H. Edit handoff (Veed.io)

**Assembly**
1. Import the six clips in order. 16:9, same frame rate for all six.
2. Butt-join them, no transitions. The frames already match, so a hard cut is invisible. If one join flickers, use a 4-frame dissolve on that join only.
3. Raw total 60s. Trim 2-4 frames off the head of any clip that re-settles at the start; target a final 58-60s.
4. Lay the voiceover as one continuous file across the whole timeline, then nudge it so each line starts about 0.4s after its shot begins.
5. Ambience bed under everything at -32 dB, spot SFX on top from section F.
6. **No music. No text, no titles, no lower thirds, no end card.** The CTA is spoken.
7. Export H.264 MP4, 1920x1080, same fps as the source, voiceover peaking around -3 dB.

**Real UI — do this**
The generated phone screens are deliberately blank and non-legible. Screen-record the actual prototype at `http://localhost:5174` (home -> confirm-back -> camera -> reading -> read-out) and composite it onto the phone screen in shots 3, 4 and 5. That makes the film show the product you actually built instead of a prop, and it keeps the on-screen interface honest. The SAMPLE DATA badge should stay visible in the recording.

**Quality audit**

| Gate | Status |
|---|---|
| One hero, one goal, one visible friction, proportionate ending | Pass |
| Six 10s beats, each opening on the previous end frame | Pass |
| Six standalone prompts, silent, no audio language inside them | Pass |
| No on-screen text requested in any prompt | Pass |
| One camera idea and one dominant action per shot | Pass |
| Sound kept entirely in post, music excluded | Pass |
| Voiceover 142 words, ~58-60s, separate from prompts | Pass |
| No invented metrics, users, pilots or outcomes | Pass |
| Sample prescription named as sample | Pass |
| Real UI | Fix in edit — composite the prototype screen recording |
| 10s per generation | Check your Flow UI. If it only offers 8s, generate 6 x 8s and use the extend control to reach 10s, or trim the voiceover to ~115 words for a 48s film |

