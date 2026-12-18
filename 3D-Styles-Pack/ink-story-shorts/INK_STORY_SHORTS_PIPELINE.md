> **SUPERSEDED (2026-11-30): read `ANTIGRAVITY_GUIDE_INK_STORY_SHORTS.md` first.** This file is still right on the measured pacing, the script formula, the captions and the camera-move table. It is WRONG on the environment style (backgrounds are flat ligne claire, not a rendered or painted 3D world), on the Seedance inputs (first frame + reference video can't be combined; use reference mode with a keyframe for every camera move) and on the image model (GPT Image 2.6 Flare).

# INK STORY SHORTS: a 3D previs → Seedance production guide

**What this file is.** It is a complete, measured breakdown of one vertical-short style, plus every step needed to produce it 1:1:
- 2D ink-caricature characters living in a lit, cinematic 3D world;
- true-story or fable narration;
- a camera that never stops travelling.

**Where it comes from.** It was reverse-engineered frame by frame from three reference shorts by one channel:

| # | Link | Runtime | Story |
|---|---|---|---|
| v1 | https://youtube.com/shorts/TeyquR714aM | 105.6 s | "Why Millions Cheer A Real Killer 🤔", a western revenge story |
| v2 | https://youtube.com/shorts/J7AQB3W_VWY | 90.6 s | "He Paid To Feed His Killers 🤔", a Sultan-and-dogs fable |
| v3 | https://youtube.com/shorts/4dQZZ1sYVwY | 85.4 s | "How He Won the Impossible Medal Twice 🎖️", a true heroism story |

**How the numbers were measured.**
- Every number marked as measured came from:
  - frame differencing at 24 fps;
  - k-means colour clustering;
  - faster-whisper word timings;
  - pitch tracking;
  - EBU R128 loudness.
- Anything estimated by eye is marked *(approx.)*.

**References.**
- `refs/stills/`: 65 full-res 1080×1920 frames.
- `refs/moves/`: 16 six-frame strips, one per camera move. These are the most important refs in the folder.
- `refs/seedance_style_refs/`: 9 caption-free 3:4 crops to upload to Seedance as style images.

**What "1 of 1" means here.**
- **Copy exactly:** the look, the lighting, the camera grammar, the pacing, the caption treatment and the script formula.
- **Keep it ours:** the characters, the stories, the voice and the channel identity. Don't reuse the reference channel's characters, stories, name or title text.

**How the sections map to the user's question.**
- §1 says what the style is.
- §2 to §5 say exactly how it looks, moves and is written.
- §6 to §11 are the step-by-step production pipeline.
- §7 is the copy-paste brief that makes Gemini (Antigravity) build the three.js previs tool.

---

## 0. The 12 non-negotiables (read first, check last)

1. **The camera is always travelling.**
   - Each 4–15 s generated clip is **one continuous take** that moves through 3–8 compositions.
   - A new framing lands every **1.3–1.8 s** (median, measured).
   - Hard cuts are rare: one every 6–15 s, mostly between clips.
2. **Characters are flat 2D ink drawings, lit like they stand in a 3D world.**
   - The drawing itself is flat colour with heavy black contours and hatching marks.
   - On top of that they get a warm rim light from the sun or a window, cool blue shadow tinting, and real cast shadows on the ground.
3. **Every human has pink skin**, whatever the character, in the range `#E07E8C`–`#E8A0A8` lit and `#C65A6E` in shade. Add round rosy cheek blush and stipple freckles.
4. **Caricature anatomy.**
   - Bodies are huge: barrel torsos, bull necks and sausage fingers.
   - Heads go one of two ways: small, or dominated by a giant nose and moustache.
   - Faces are heavy-lidded and deadpan.
5. **Environments are painterly-cinematic.**
   - Real perspective, volumetric light and depth of field with soft bokeh.
   - Atmospheric haze and dust or smoke.
   - Gouache-flat textures with thin ink edges.
6. **Light is always dramatic and motivated.**
   - Outdoors: golden hour with a **visible sun disc**, or blue hour with a **visible full moon**.
   - Indoors: god rays through windows, or warm pools under lamps and chandeliers.
7. **Palette: cobalt shadows against peach/salmon light.**
   - Shadows: `#30466F` / `#384B76` / `#174F90`.
   - Light: `#DE9F8C` / `#EABEA4`.
   - Accents: pink skin, mustard/gold `#D2AA36`, teal `#456CAF`.
8. **The script is told present tense by a deep, calm male narrator at 2.7 words/s (~163 wpm).**
   - It opens cold on the most extreme moment.
   - It ends on a twist that re-reads the title.
   - There is no call to action.
9. **Dialogue lines are spoken in character voices**, distinct from the narrator, with lip movement on screen.
10. **Captions: 1–4-word phrase chunks.**
    - Gold `#DCA906` fill with a black outline.
    - Bold geometric sans.
    - Centred at **80% of frame height** (y ≈ 1540 px).
    - Each chunk swaps with a ~3-frame fade and no bounce.
11. **Every clause is illustrated literally.**
    - "both hands" → an insert of both hands on the gun.
    - "every day for years" → a 0.33 s hard-cut montage of the same pose at different times of day.
12. **No text in the generated video, ever.** All text, captions included, is added in the edit. The only exception is diegetic signs like a saloon sign, which are allowed but not required.

---

## 1. What the style actually is (and how it's probably made)

**What we can see.** Three things are strong evidence that this is AI video:
- Character linework subtly "boils" and re-draws between frames.
- Parallax is perfectly consistent through complex camera moves.
- Native-sounding character dialogue has lip movement.

It is most likely **Seedance 2.x multimodal-reference generations**, each 4–15 s:
- **Measured:** hard-cut segments run 4–17 s.
- **Approx.:** about 7–14 clips per short.

**Your hypothesis (3D blocking as the camera reference, then Seedance restyles it) is the right way to make it reliably.**
- Prompt-only Seedance gives generic dolly-ins.
- Choreography like an "orbit past a rider to an over-the-shoulder on his gun hand, then rack focus to the victim" (see M01) needs a camera reference video.

So this pipeline uses a three.js previs to author every take's camera, blocking and light direction. Seedance then paints it in the ink style, guided by a styled first frame and the character sheets.

### The look in one paragraph (reuse in every image and video prompt)

Use this block exactly; §10.2 includes it verbatim.

> Hand-inked 2D caricature characters with flat colour fills, bold variable-weight black contour lines, short parallel hatch strokes for wrinkles, stubble and arm hair, stippled freckles, round rosy cheek blush, all skin a warm pink. The characters stand inside a fully lit cinematic 3D environment painted in flat gouache textures with thin ink edges: real perspective, volumetric god rays, atmospheric haze, shallow depth of field with soft bokeh, low golden-hour sun or full moon visible in frame. The characters receive the scene's light: warm orange rim light on their edges, cool cobalt-blue shadow tint, soft cast shadows on the ground. Palette: cobalt and indigo shadows, peach and salmon light, mustard gold, teal. Vertical 9:16, 24 fps, cinematic, subtle film grain.

---

## 2. Measured facts

### 2.1 Format and pacing

| Metric | v1 | v2 | v3 | Use |
|---|---|---|---|---|
| Runtime | 105.6 s | 90.6 s | 85.4 s | **85–105 s** |
| Resolution / fps | 1080×1920 / 24 | 1080×1920 / 24 | 1080×1920 / 23.976 | **1080×1920, 24 fps** |
| Spoken words | 285 | 240 | 234 | **230–285** |
| Speech rate | 2.72 w/s | 2.67 w/s | 2.76 w/s | **2.7 w/s ≈ 163 wpm** |
| Pauses > 0.35 s | 39 | 29 | 28 | **one per sentence** |
| Hard cuts | 14 | 6 | 10 | **6–14** (≈ one per generated clip) |
| Soft camera transitions (the camera moves into a new framing) | 51 | 46 | 29 | **30–50** |
| Median interval between new framings (cut or move) | 1.31 s | 1.52 s | 1.78 s | **1.3–1.8 s** |
| Median length of a camera transition | 0.42 s | 0.38 s | 0.58 s | **9–14 frames** |
| Share of frames nearly still | 21% | 33% | 26% | **holds of about 1 s on faces during key lines** |
| Integrated loudness | −17.2 LUFS | −15.5 LUFS | −17.1 LUFS | **−16 LUFS, LRA ≈ 3.5–4** |
| Music + SFX level vs VO | −9.3 dB | −7.9 dB | −6.3 dB | **bed 7–9 dB under the voice** |

### 2.2 Colour and light

| Metric | v1 (western) | v2 (palace) | v3 (school/sea) |
|---|---|---|---|
| Median luma | 0.36 | 0.42 | 0.37 |
| p5 / p99 luma | 0.04 / 0.85 | 0.22 / 0.81 | 0.12 / 0.82 |
| Mean saturation | 0.45 | 0.52 | 0.45 |
| Vignette (corner ÷ centre luma) | 0.80 | 0.90 | 0.96 |

Dominant colour clusters, largest first:
- **v1:** `#2F2D37` `#B27655` `#384B76` `#DE9F8C` `#72483C` `#0E0D0D` `#ACB8CF` `#607FA7`
- **v2:** `#B68281` `#456CAF` `#53626D` `#174F90` `#BC584B` `#C0B1BD` `#D9A34F` `#1F2E30`
- **v3:** `#30466F` `#536791` `#655442` `#1B2326` `#7E94BA` `#E38A80` `#A4716A` `#EABEA4`

Sampled swatches:
- **Skin:** lit `#E46E80` (old man), `#E095A1` (boy).
- **Blond hair:** `#D2AA36`.
- **Dusk sky:** `#8DA5C7`.

What this means:
- It is mid-key, never crushed: shadows stay blue and readable.
- There is one warm light source against a cool fill.
- Only night interiors (saloon, cabin) go near black.

### 2.3 Captions (measured on 7 frames)

| Property | Value |
|---|---|
| Fill | `#DCA906` (range `#D7B704`–`#E0B508`) |
| Stroke | black `#0B0B0B`, ~5–6 px outside |
| Shadow | soft, ~3 px down-right, ~40% black *(approx.)* |
| Font | bold geometric sans with single-storey "g" (Poppins Bold or Gilroy ExtraBold look) *(approx.)* |
| Size | cap height ≈ 58 px (font-size ≈ 80 px at 1080 wide) |
| Position | horizontally centred; vertical centre **y = 1540 px (0.80 of height)**, 0.79 in v2 |
| Width | 177–689 px, one line only |
| Chunking | 1–4 words, ≤ 22 characters, split at natural phrase breaks ("Six men ride up / to the farm / and shoot / a man dead.") |
| Animation | the chunk swaps on the first word's timing with a ~3-frame crossfade; no scale, bounce or highlight |
| Dialogue | same style as narration; no quotation marks or speaker labels |

### 2.4 Voices

| Role | Median f0 | Delivery |
|---|---|---|
| Narrator (all 3 videos) | 110–117 Hz | Deep, calm, documentary storyteller, slightly hushed. No hype. |
| Gruff old man (v1) | 140 Hz | Rasping, intense |
| Villain (v1) | 219 Hz | Mocking, laughing |
| Sultan (v2) | 278 Hz | Shocked, theatrical |
| Teen boy (v3) | 345 Hz | Strained, young |
| Principal (v3) | 75 Hz | Very low, soothing |

**Conclusion.** The narrator is a separate voice-over. Dialogue is a different voice per character, either native Seedance audio with lip sync or separate TTS voices lip-synced in the clip *(approx.: we can't tell which)*.

---

## 3. The script formula

### 3.1 Structure

The time stamps are from the reference shorts.

**1. COLD OPEN (0–4 s): one sentence, ≤ 14 words, present tense.** Start on the most extreme image in the story, in the middle of the action.
- "Six men ride up to the farm and shoot a man dead."
- "He's being dragged toward a pit full of starving hunting dogs."
- "He walks straight toward a gunman while everyone else runs the other way."

**2. STAKES (4–15 s): 2–3 short lines covering who, where and how bad.** Concrete numbers go here:
- "eight-year-old"
- "30 years"
- "15 kids"
- "already shot two students"

**3. THE FIRST LINE (10–25 s): the first in-character quote.** It is a curse, a demand or a request.
- "May an old man's curse rest on you if you don't avenge your father."
- "Give me 10 days to put my affairs in order."
- "If you need a hostage, you have the principal now."

**4. THE COUNTER-INTUITIVE CHOICE.** The hero does the unexpected thing:
- "The old advisor doesn't beg. He asks for one thing."
- "No plan and no weapon."

**5. PROCESS AND ESCALATION (25–75 s):**
- **Short declaratives,** each one illustrated literally.
- **Time jumps:** "At 15," "Years later," "28 years earlier."
- **Counters and clocks:** "Two down, four to go." "Day eleven." "For 40 minutes."
- **One deflating beat of irony:** "someone shot him the night before for cheating at poker. The kid goes to the funeral anyway, just to make sure."

**6. CLIMAX (≈ 70–90 s): fragments of 2–5 words.** "Five shots. Three men hit the floor." "Both draw at once. Both drop."

**7. PAYOFF / TWIST (last 8–15 s).** Reveal what re-reads the title, then stop. No call to action, no "follow for more".
- **A present-day link:** "Today, millions cheer for Pistol Pete… Almost none know those guns were bought to bury his father's killers."
- **A moral reversal spoken by the hero:** "I served you for 30 years and you threw me away over a rumour. I served these dogs for 10 days and they'll never forget it."
- **A name drop:** "Only six people have ever won it twice. His name was Dan Stockwell."

### 3.2 Sentence rules

- **Present tense, always,** even for 1850 or 1991.
- **Average 6–7 words per sentence; maximum 16.** Fragments are encouraged.
- **One idea per sentence,** so that each sentence becomes a camera beat.
- **Open with "He…" or "Six men…", not a name.** The name, when it exists, is the last thing revealed.
- **Concrete nouns over abstract ones:** "a revolver", "100 gold coins", "a boombox", "a rope around his waist".
- **Moral weight comes from contrast, never from commentary.** There are no adjectives like "heroic" or "incredible".
- **Dialogue lines are ≤ 10 words,** with at most 4–6 per short, spoken by the character.
- **Title = a paradox question + 1 emoji** ("Why Millions Cheer A Real Killer 🤔"). The description is 2–3 plain sentences plus #storytime-style tags.

### 3.3 Story sourcing

- **Story types:** true historical heroism, outlaw legends, folk fables and wisdom tales.
- **The test:** the story must have:
  - a single protagonist;
  - a visual counter-intuitive act;
  - a twist that links it to something the viewer already knows.
- **Real events with victims:** depict threat, not gore, and never show children being harmed (see §13).

---

## 4. Camera grammar (the crucial part)

### 4.1 The core principle

A generated clip = **one continuous take** of 4–15 s, with a narration beat every 1.3–1.8 s.
- **Between beats, the camera itself makes the transition.** It orbits past a shoulder, cranes over a head, dives over a wall, flies through a window or whips round. Each of these moves is 9–14 frames (0.38–0.58 s), ease-in-out.
- **Between takes:** a hard cut, or a 4–6-frame motion-blur smear (whip) that hides the join.

So you plan **takes, not shots.** A take is a camera path through several compositions, each landing exactly on a narration phrase.

### 4.2 The move library

Each move has a matching six-frame strip in `refs/moves/`. Durations are measured from the strip timestamps. "Lands" means the composition is settled and readable.

| Code | Strip | What happens | Timing |
|---|---|---|---|
| **WALK_TO_LENS** | M15 | The subject (rider or walker) advances toward the lens. The camera retreats at a slightly slower speed, so the subject grows in frame and partly fills it, then the camera drifts sideways to reveal the group behind. | 1.5–2.5 s |
| **ORBIT_PAST_TO_OTS** | M01 | Start on a frontal medium close of the aggressor. The camera arcs ~120° round him at chest height, passing behind his shoulder to an over-the-shoulder of his gun hand. Focus racks from the hand to the distant victim, the sun disc appears, and the shot lands on "a man dead". | 1.0 s move + 0.3 s land |
| **FLYOVER_TO_SUBJECT** | M02 | Start high, looking down at an object or body in the foreground. The camera dollies forward and tilts up over it (the object slides out of the bottom of the frame) and lands on a small, distant figure, then a slow push. | 0.6 s |
| **POINT_PULLBACK_WHIP** | M03 | Close-up of the speaker. He turns and points. The camera pulls back and arcs to follow the point and reveals what he points at. Then a fast ~120° whip pan back lands on the listener's reaction. | 1.8 s total, whip 0.3 s |
| **TILT_DIVE_LUNGE** | M04 | Group shot at a ledge. The camera drops and tilts down over the wall edge into the pit, and an animal or attacker lunges up at the lens until it fills the frame. A blur cut follows. | 1.1 s |
| **SMEAR_WHIP_REVEAL** | M05, M16 | A 4–6-frame horizontal motion-blur smear, then it lands on an over-the-shoulder from behind a head looking at the authority figure far away. Then a push in, or a smear cut to a low-angle symmetric hero shot. | smear 0.2 s |
| **TOPDOWN_SPIN_ROLL** | M06 | The camera rises to 90° straight down over the subject while the frame rotates (~30°/s roll). The shot is symmetric and kaleidoscope-like. Then it rolls and tilts down to a ground-level side view. | 2.4 s |
| **CRANE_OVER_FOLLOW** | M07 | Start on a frontal medium of the walking hero. The camera rises and arcs over his head (eye level → ~70° down in ~1 s) and keeps going behind him into a high trailing follow. Crowds flow past the other way. | 2.5 s |
| **CORRIDOR_PUSH_INTO** | M08 | From behind the hero the camera accelerates past him down the corridor toward a door window and **flies into** the glowing glass. The glow fills the frame and the shot reveals the next room. | 1.1 s |
| **GESTURE_THEN_ARC_TO_PROFILE** | M09 | Frontal medium. The hero raises open palms toward the lens, and they foreshorten huge. The camera arcs ~90° to a tight profile close-up while the threat (a rifle barrel) slides into the frame edge. | 3.7 s (2.5 s hold + 1.2 s arc) |
| **TIME_MONTAGE** | M10 | The **only rapid hard cuts.** 4–6 cuts of 0.33 s show the same action from the same angle at different times of day or season: dusk, day, night, years later. They land on the older version. | 0.33 s each |
| **FACE_PUSH_TO_EXTREME** | M11 | A slow push (≈ 4–6%/s scale) from a close-up to an extreme close-up of the eyes during a weighty line. It hard-cuts to the flashback on the time-jump word ("28 years earlier"). | 2.5–3.5 s |
| **OTS_POV_FALL** | M12 | Over-the-shoulder from the hero to the threat ("Too slow"), then a POV with the gun hand in the foreground firing (muzzle flash), then the shot body falls **toward the lens** in a low angle, and the next villain appears behind. | 3.0 s |
| **INSERT_TO_CHARGE** | M13 | A tight insert (hands tying a rope) tilts up into the hero charging at the lens (fist forward), who leaps past camera into the next element (water). | 3.3 s |
| **BEHIND_CROWD_REVEAL** | M14 | A close-up of a face beside an animal drifts back and round to behind a row of backs (dogs or crowd heads). The hero is revealed centred and backlit in a window, arms wide. | 2.2 s |
| **SLOW_PUSH_HOLD** | (most dialogue) | A 2–4%/s push-in or drift on a face while the character speaks. The hold lasts 1–3 s. This is where the 21–33% "nearly still" frames come from. | 1–3 s |
| **LOW_HERO_SYMMETRIC** | stills 35, 37 | Camera below the eye-line, the subject dead centre, symmetric throne or architecture. A slow push to a giant face. | 1–2 s |
| **TOPDOWN_GRAPHIC** | stills 16, 20, 38 | Straight down at 90°, with a strong graphic layout and long sunset shadows. Sometimes it holds still with only the action moving. | 1–2 s |

### 4.3 Shot sizes and composition *(approx., counted from the 2 fps sheets)*

**Shot-size mix:**
- Close-ups and extreme close-ups of faces: ~35%.
- Medium and medium-close: ~35%.
- Wides and establishing shots (often top-down or long-shadow): ~20%.
- Inserts and POVs (hands, gun, coins, medals, clock): ~10%.

**Composition rules:**
- **Faces sit in the upper 2/3.** The 76–84% band is reserved for captions, so the caption should cross chest, belly or floor, never a face.
- **The subject is dead centre in about 60% of frames.** Vertical symmetry is a signature (Sultan, medals, the principal).
- **Foreground occlusion: about 30% of shots** carry a defocused foreground element (a hat brim, a shoulder, a hand or a dog's back) for depth.
- **Lens:** mostly wide-normal, 24–35 mm full-frame equivalent, for moves. Face holds are 50 mm. Extreme close-ups are inside 50 cm with deep blur behind.
- **Depth of field is shallow on close-ups** (background bokeh) and moderate on wides. Rack focus happens inside moves (M01).
- **Angles:**
  - low-angle hero and authority shots;
  - true 90° top-down at least once per short;
  - POV over a weapon or hand 2–4 times per short.

### 4.4 Rhythm map

- **A beat lands on the first stressed word of its phrase.** The move to that beat ends 0–3 frames before that word.
- **Big moves (orbit, crane, dive, whip) live on transitional phrases:** "and shoot", "while everyone", "the dogs rush".
- **Holds live on dialogue and on payoff lines.**
- **The last 8–15 s slow down:** fewer moves, longer holds and one final reveal move (a stadium or medal close-up).
- **Hard-cut points:**
  - between takes;
  - on the time-jump words "Years later" and "28 years earlier";
  - on gunshots;
  - inside TIME_MONTAGE.

---

## 5. Art-style spec

### 5.1 Characters (2D ink layer)

| Element | Spec |
|---|---|
| **Contour** | Solid black ink, variable weight: 5–8 px at 1080 width on silhouettes, 2–4 px on interior lines. Line ends taper. Lines are slightly wobbly and hand-drawn, never vector-perfect. |
| **Fills** | Flat colour. At most one shadow tone on large forms (cloth folds, under the chin), as hard-edged shapes. No airbrush gradients on characters. |
| **Texture marks** | Short parallel ink ticks for wrinkles, brow furrows, stubble and arm hair. Stipple dots for freckles and pores. Stitched-patch marks on clothes. Thin line clusters for beard and hair strands. |
| **Skin** | Pink for everyone (`#E07E8C`–`#E8A0A8`), plus round blush `#E57A6E` and orange-red freckle dots. Older or angrier characters go deeper magenta-red. |
| **Eyes** | Two modes: (a) small solid black dots under heavy lids; (b) pale lilac whites with a black pupil, used when shocked (they go huge). There are no anime sparkles. |
| **Faces** | Deadpan or grimacing, with big noses, giant moustaches (black, drawn as spiky strokes), gap teeth and gold teeth. |
| **Anatomy** | Exaggerated mass: barrel torso, tiny or huge head, bull neck, huge hands with fat fingers, short legs. Kids are lankier. Women are elegant and less caricatured, with tear streaks when emotional. |
| **Clothes** | Period-accurate but simplified, in big flat colour blocks: denim blue, mustard, plaid drawn as a line grid, patches. |
| **Animals** | Same ink language: flat cream/khaki fur, black ears and muzzle, ink tufts. |
| **Lighting on characters** | The 3D world lights them: warm orange rim line on the side facing the sun or window, cool blue tint on the shadow side, real soft cast shadows on the ground, and glow bleed from bright backlight. This is what makes them "look 3D but 2D". |

### 5.2 Environments (3D painted layer)

- **A fully 3D-consistent space** with correct perspective and parallax as the camera moves.
- **Surfaces are painted flat in gouache tones** with **thin, sparse ink edges** on architecture (plank lines, brick lines, stone cracks), lighter than the character lines.
- **Atmosphere:**
  - haze layers over distance;
  - dust or gunsmoke;
  - volumetric light shafts;
  - bubbles and caustics underwater;
  - water spray.
- **Recurring set dressing:** visible sun or moon discs, chandeliers, lamp pools, barred windows, picket fences and lockers.
- **Depth of field:** large soft bokeh discs on lights, and backgrounds blurred to a painterly wash on close-ups.

### 5.3 Lighting recipes (choose one per take)

| Recipe | Key | Fill and shadow | Atmosphere | Refs |
|---|---|---|---|---|
| **GOLDEN_SUN** | low orange sun, disc in frame, warm `#F2A86B` | cobalt `#384B76` shadows, long shadows | dust haze, lens bloom on the sun | stills 08, 11, 18, 59, 63 |
| **BLUE_MOON** | cool moonlight `#8FB0E8`, moon disc in frame | deep indigo `#174F90` | thin mist, torch fires as warm accents | 32–34, 49 |
| **WINDOW_RAYS** | hard sun shafts through windows or bars, peach `#EABEA4` | blue interior `#30466F` | god rays, floating dust | 39, 41, 43, 52, 54, 55 |
| **LAMP_POOL** | warm overhead pool (lamp or chandelier) `#F5C27A` | near-black walls | tobacco smoke | 19, 26, 27, 28 |
| **DOOR_GLOW_NIGHT** | orange interior light spilling through a door or window into blue night | blue night | light spill on the porch | 15, 17 |
| **FLOODLIGHT** | stadium or stage spotlights with star flare | dark blue | haze in the beams | 30, 64 |
| **UNDERWATER** | caustic shafts from the surface | teal-green `#1F4A48` *(approx.)* | bubbles | 60 |

---

## 6. The production pipeline (overview)

```
STEP 1  Story pick + fact check
STEP 2  Script (formula §3)           → script.md
STEP 3  Voice: narrator VO + timings  → vo.wav, words.json
STEP 4  Take plan (beats → takes)     → film.json
STEP 5  Character + location design   → char sheets, location keyframes (image model)
STEP 6  three.js previs per take      → previs_takeNN.mp4 (+ depth, first/last frame PNG)
STEP 7  Styled first frame per take   → key_takeNN.png (image model, img2img from previs frame)
STEP 8  Seedance generation per take  → takeNN_vK.mp4 (2–4 seeds)
STEP 9  QC + select + regen
STEP 10 Edit: assemble, whip-smears, captions, music, SFX, loudness → final.mp4
```

**Why each step exists:**
- **STEP 6** fixes the *camera* (the hard part).
- **STEP 7** fixes the *style and identity* before motion starts. Seedance follows a strong first frame far better than words.
- **STEP 8** only has to animate and keep consistent.

### Step 1–3: story, script and voice

1. **Pick the story and fact-check it** (§3.3). Write it to the formula: 230–285 words, with 4–6 dialogue lines.
2. **Voice the narrator in one pass, with a deep calm documentary male voice:**
   - target speed 2.7 words/s;
   - a 0.35–0.6 s pause after each sentence;
   - recorded flat, with no music.
3. **Generate dialogue lines separately in character voices.**
   - **If Seedance makes native dialogue audio:** you can let it voice them. It keeps lip sync, but you must check the words exactly.
4. **Force-align** (whisper word timestamps) to get `words.json`. Every beat time in `film.json` is derived from these.

### Step 4: the take plan (`film.json`)

Split the script into **takes of 4–15 s** (the Seedance clip length).
- **Split at hard-cut points (§4.4):** time jumps, gunshots, change of location or time of day.
- **Inside a take, each phrase-chunk becomes a beat** with a target composition. Each pair of consecutive beats gets a move code from §4.2.

```json
{
  "fps": 24, "size": [1080, 1920],
  "voice": "vo.wav", "words": "words.json",
  "characters": {
    "keeper": {"sheet": "chars/keeper_sheet.png", "desc": "huge bald lighthouse keeper, white walrus moustache, navy wool sweater with ink cable-knit lines, pink skin, tiny black dot eyes"},
    "girl":   {"sheet": "chars/girl_sheet.png",   "desc": "lanky 9-year-old girl, red braid, yellow raincoat, freckles"}
  },
  "takes": [
    {
      "id": "T01", "start": 0.00, "end": 7.20,
      "location": "lighthouse_gallery_storm", "light": "BLUE_MOON",
      "join_in": "cold_open", "join_out": "hard_cut",
      "beats": [
        {"t": 0.00, "text": "A ship is breaking apart on the rocks",
         "comp": "wide, top-down 90° over the reef, wreck centred, lighthouse beam sweeping",
         "move_in": null, "lens": 28, "hold": 1.6},
        {"t": 1.90, "text": "and the only light on the coast",
         "comp": "MCU keeper at the gallery rail, beam behind his head, rain",
         "move_in": "CRANE_OVER_FOLLOW_reverse (descend + arc from top-down to eye level)", "lens": 32, "hold": 1.1},
        {"t": 3.60, "text": "has gone dark.",
         "comp": "ECU the dead lamp glass, keeper's reflection",
         "move_in": "CORRIDOR_PUSH_INTO (fly toward lamp glass)", "lens": 35, "hold": 0.9},
        {"t": 5.00, "text": "He has eleven minutes.",
         "comp": "CU keeper, deadpan, rain on moustache",
         "move_in": "POINT_PULLBACK_WHIP (whip from glass to his face)", "lens": 50, "hold": 2.0, "push": 0.03}
      ],
      "dialogue": [],
      "sfx": ["storm wind", "wood creak", "thunder at 3.6"]
    }
  ]
}
```

This example is ours (an original lighthouse fable). Never reuse the reference stories.

**Rules:**
- **Every beat has `hold` ≥ 0.7 s** (readable).
- **Transitions are 0.35–0.6 s** (9–14 frames). Use ≥ 1.0 s only for CRANE, TOPDOWN_SPIN and ORBIT_PAST.
- **Take length = the sum of its beats.** Keep it at ≤ 15 s; ideally 6–12 s, where Seedance is most stable.
- **Don't put more than 2 big moves (orbit, crane, spin) in one take.** Fill the rest with SLOW_PUSH_HOLD and short whips.

### Step 5: character and location design

1. **For each character, generate a character sheet with an image model** (Seedream, Nano Banana, GPT-image or similar), using the §1 style paragraph plus `refs/seedance_style_refs/` as style references.
   - **Layout:** front, ¾ and profile full body, plus a 6-expression head row, on a flat mid-grey background, 16:9, no text.
   - **Iterate** until the linework, pink skin and blush match the refs. **Lock it:** this sheet is used in every later step.
2. **Design originality rules:**
   - don't recreate the reference channel's specific characters (the blond cowboy kid, the turbaned Sultan, the moustached principal);
   - invent new silhouettes in the same drawing language;
   - change at least the hair or hat silhouette, the colour pairing and the face type.
3. **For each location, make one wide keyframe** in the style at the take's lighting recipe. These become backgrounds for continuity (same lighthouse in every take).

### Step 6: three.js previs (camera, blocking, light)

Gemini builds this tool from the brief in §7. For each take it outputs:
- `previs_TNN.mp4`: 9:16, 24 fps, exact take duration. It is a **toon greybox**:
  - each character is a flat-coloured capsule-figure with a distinctive silhouette (hat, beard, belly) and black outline;
  - the environment is simple blocks with matching flat colours;
  - a sun or moon disc sits where it should be;
  - hard cast shadows match the recipe's key light;
  - fog depth.
- `previs_TNN_depth.mp4`: normalised depth, optional, for tools that accept depth control.
- `previs_TNN_first.png` / `_last.png`: the first and last frames.
- `previs_TNN_beats.png`: a contact strip with one frame per beat, for review.

Review the strip **before** spending generation credits. If a beat composition is wrong, fix the camera keys and re-render. The previs is cheap and the generations are not.

### Step 7: the styled first frame

Feed `previs_TNN_first.png` to an image model in edit/img2img mode with:
- character sheets as references;
- 2–3 style refs from `refs/seedance_style_refs/`;
- the §1 style paragraph plus the take's lighting recipe.

**Keep the composition exactly** (camera angle, positions, horizon and sun placement). Optionally style `_last.png` too, if your Seedance version supports first+last frame.

Check every keyframe against the §12 style checklist before animating.

### Step 8: Seedance generation

Use the templates in §10. Generate **2–4 variations per take** and select.

**Inputs, highest influence first:**
1. **@Image1:** the styled first frame. This locks style, cast and composition.
2. **@Video1:** the previs video. This is the camera path and blocking reference ("follow its camera movement and character positions; ignore its colours and shapes").
3. **@Image2..n:** character sheets, one per on-screen character, at most 3–4.
4. **@Image(last):** one style ref still.
5. **Audio (optional):** a dialogue line in the character's voice for lip sync, **or** leave native audio on and supply the exact line in the prompt.

> **Confirmed (user, 2026-11-30): our Seedance 2.5 accepts video references.** Template A (§10.2) is therefore the default for every take.
>
> The documented Seedance 2.0 limits are ≤ 9 images, ≤ 3 videos (≤ 15 s total), ≤ 3 audio refs and 4–15 s output, with native audio and lip sync. Assume the same for 2.5 until a generation proves otherwise.
>
> **Fallback mode B** (§10.4) is now only for takes where the video ref is ignored twice in a row.

### Step 9: QC and regeneration

Score each variation against the §12 checklist. The common faults and fixes:

| Fault | Fix |
|---|---|
| Characters turn 3D/CGI or plastic | Strengthen "flat 2D ink drawing" in the prompt. Add the negative "3D render, CGI, Pixar, clay". Re-style the first frame with stronger lines. |
| Camera ignores the previs | Put "@Video1 camera movement" first in the prompt. Shorten the take. Make the move bigger and clearer in the previs (Seedance under-performs small moves). |
| Faces drift between takes | Give the same character sheet every time. Keep ≤ 2 characters in close-up per take. Regenerate the keyframe rather than the video. |
| Text or gibberish signs appear | Add the negative "no text, no letters, no subtitles". Remove sign geometry from the previs. |
| Lines "boil" too much | Choose the calmest seed. A mild deflicker in the edit is acceptable; some boil is in-style. |
| Too dark or crushed | Re-key the first frame brighter. Hold median luma at 0.36–0.42. |

### Step 10: edit and finish

The pipeline can run this in Remotion or ffmpeg; see §11 for the full spec. It covers:
- trimming each take to its exact `start`/`end`;
- the joins between takes (hard cut or whip-smear);
- captions;
- narrator VO, music, SFX and loudness;
- grade and export.

---

## 7. GEMINI (ANTIGRAVITY) BRIEF: build the three.js previs tool

> Copy everything inside this section into Antigravity together with `refs/moves/*.jpg` and 10 stills from `refs/stills/`.

**ROLE.** You are building **INK PREVIS**, a deterministic three.js tool that turns `film.json` (schema in §6, Step 4) into camera-and-blocking reference videos for an AI video model. The output is **not** the final art. It is a clean, readable guide whose **camera motion, timing, character positions, silhouettes and light direction** will be copied by the video model. Accuracy of camera timing to the beat list is the #1 requirement.

**STACK**
- Vite + three.js r16x (or latest), with no React needed.
- A `renderFrame(i)` function that is fully deterministic: no `Math.random` without a seed, and no reliance on wall-clock time.
- Export through Puppeteer frame capture → ffmpeg → H.264 MP4, 1080×1920 (also 720×1280 for faster uploads), 24 fps, `yuv420p`.
- A preview UI with:
  - a scrubber;
  - beat markers;
  - a toggle between the camera view and a free "director" orbit view;
  - an editable gizmo for camera keys that is saved back to `film.json`.

**SCENE KIT** (procedural, no downloads required; `.glb` imports are optional)
- **Figures.** Build them from capsules, spheres and boxes with exaggerated proportions:
  - barrel torso;
  - head scale 0.6–1.4;
  - optional parts: hat brims, beard cone, belly sphere, long coat, giant hands.
  - Each character gets a distinct flat colour from `film.json` and a simple bone rig with poses: stand, walk cycle, point, raise palms, aim, fall back, arms wide, sit, kneel, leap.
  - Poses are keyed per beat and blended over 6 frames.
- **Environments.** Kit pieces:
  - ground plane;
  - wall, corridor, room, window with bars, door with glowing glass;
  - porch with steps, fence, pit or arena ring, throne dais;
  - cliff and sea plane, stage with curtains, stadium bowl;
  - crowd (instanced figures), animals (quadruped capsule rig).
- **Materials.**
  - `MeshToonMaterial` with a 3-step gradient map, flat colours.
  - Inverted-hull black outline on characters (thickness 0.02–0.04 world units). Environment outlines are thinner (or use a Sobel edge pass at 50% opacity).
- **Light.**
  - One directional key light from the recipe (GOLDEN_SUN, BLUE_MOON, WINDOW_RAYS, LAMP_POOL, DOOR_GLOW_NIGHT, FLOODLIGHT or UNDERWATER).
  - Hard shadows, PCF, 2048 map.
  - Hemisphere fill tinted cobalt `#384B76`.
  - A visible **sun or moon disc** sprite placed along the key-light direction, so it appears in frame when the camera faces it.
  - Fog (`FogExp2`) for depth haze.
  - Optional cone meshes with additive transparency for god rays.
- **Colour.**
  - Keep the previs palette close to the final: cobalt shadows, peach light, pink skin `#E395A0` on figures' heads and hands.
  - This helps the video model keep the colours.

**CAMERA SYSTEM** (the core)
- Camera keys are per beat. Each key is {position, lookAt target, fov from `lens` mm on a 9:16 sensor, roll, focusDistance}.
- **Between beats, interpolate with the move preset named in `move_in`.** Each preset is a parametric path, not a straight lerp:

| Preset | Implementation |
|---|---|
| WALK_TO_LENS | The subject moves toward the camera at speed v. The camera moves backward at 0.7v. Add a lateral drift of 0.5 m over the move. |
| ORBIT_PAST_TO_OTS | Orbit around the subject's chest pivot by 100–140° at radius 1.2–2.0 m with a slight height drop. Ease in-out (cubic). End over the shoulder with the target swapped to a far point. Animate focusDistance near → far in the last 30%. |
| FLYOVER_TO_SUBJECT | A Catmull-Rom path from high above the foreground object, moving forward and tilting up. The foreground object exits the bottom of the frame mid-move. |
| POINT_PULLBACK_WHIP | Dolly back 1.5 m plus an arc of 30° following the point direction. Then yaw 100–140° in 6–8 frames (whip) with motion-blur flag = true. |
| TILT_DIVE_LUNGE | Drop the camera 1–2 m while pitching −40°, crossing the wall edge. The animal or attacker rig leaps on a ballistic arc to 0.3 m from the lens. |
| SMEAR_WHIP | A yaw of ≥ 90° within 4–6 frames with motion-blur flag = true. Used to join compositions and takes. |
| TOPDOWN_SPIN_ROLL | Rise to straight down (pitch −90°) with continuous roll at 30°/s. Then pitch back to −10° while the roll unwinds. |
| CRANE_OVER_FOLLOW | Arc over the subject's head from front eye level to behind it at 70° down. Keep the subject in frame (track its position) while it walks. |
| CORRIDOR_PUSH_INTO | Accelerating dolly (ease-in quad) toward the target window until the near plane passes through the glass. On the crossing frame, swap to the next location (the glow fills the frame for 3 frames). |
| GESTURE_THEN_ARC_TO_PROFILE | Hold, then orbit 90° at constant radius around the head. The threat prop enters from the frame edge. |
| FACE_PUSH_TO_EXTREME | Dolly toward the face at 4–6% screen scale per second, with FOV narrowing slightly. |
| SLOW_PUSH_HOLD | 2–4%/s push, or 0.1 m/s drift, plus a tiny handheld noise (seeded Perlin, 0.3° amplitude). |
| TOPDOWN_GRAPHIC / LOW_HERO_SYMMETRIC | Static framing helpers that snap pitch to −90° or set the camera height to 0.6× the subject's eye height, looking up 10–15°. |

**Rules for the camera system:**
- Move timing: each transition ends **0–3 frames before** the beat's `t`. Default duration is 10 frames (0.42 s) unless the preset says otherwise.
- **Motion-blur flag:** render 8 sub-frames and average them (accumulation) for whip and smear frames only.
- **Depth of field:** use a cheap bokeh pass (pmndrs postprocessing DepthOfFieldEffect). The focus target is a per-beat character id.

**OUTPUTS**
- **Videos per take:** the colour guide and depth (and the clay version on a flag).
- **Stills per take:** first and last frame PNGs.
- **`beats.png`:** a contact strip with frame number and caption text burned *only into the strip*, never into the videos.
- A `report.json` per take with:
  - actual beat landing frames vs targets (the error must be ≤ 2 frames);
  - camera speed per beat;
  - which beats are "big moves".

**ACCEPTANCE TESTS**
- **Recreate every strip in `refs/moves/` as a test take** using the reference timings. Overlay its six sample frames against the ref strip and match composition (subject position, horizon height, angle) within ~10% of frame size.
- **Determinism:** rendering the same take twice gives byte-identical frames.
- **No text, logos, UI or gizmos** anywhere in exported videos.

---

## 8. Measured timeline example (how a reference take is built)

Here is v1, 0.0–17.0 s, as it really plays: one take, then a hard cut at 17.0.

| t (s) | Narration chunk | Composition | Move into it |
|---|---|---|---|
| 0.0 | "Six men ride up" | MCU lead rider, sunset dust, gang behind | WALK_TO_LENS (camera retreating) |
| 1.8 | "to the farm" | Wider: gang across the frame | lateral drift |
| 2.0 | "and shoot" | MCU rider drawing a revolver | push and orbit start |
| 2.4 | "a man dead." | Over-the-shoulder gun hand → victim at the farmhouse, sun disc | ORBIT_PAST_TO_OTS + rack focus |
| 2.8 | (gunshot) | flash frame | 2 hard flash frames |
| 3.0 | "a man dead." | Victim standing, porch | (new generation) |
| 3.5 | | Body on the ground, high angle | fall + crane up |
| 3.9–4.3 | "His eight-year-old" | Fly over the body to the boy on the porch | FLYOVER_TO_SUBJECT |
| 4.5–6.5 | "son watches it happen." | Push to an MCU of the boy crying | SLOW_PUSH_HOLD |
| 6.6–8.3 | "An old neighbor puts a revolver" | Old man enters frame right and kneels | lateral arc |
| 8.4–9.9 | "in the boy's hands." | Insert: hands passing the gun | push down to insert |
| 9.8–12.6 | "May an old man's curse rest on you" | CU old man (dialogue, lip sync) | whip into CU, then hold |
| 12.7–14.0 | "if you don't avenge" | He turns and points at the body in the distance | POINT_PULLBACK_WHIP |
| 14.0–17.0 | "your father. / The boy is scared and furious." | MCU boy with gun, then push to the muzzle at the lens | whip back, FACE_PUSH |
| 17.0 | "His dad's only crime?" | Daylight flashback, the dad speaking | HARD CUT (time jump) |

Sixteen narration phrases sit on roughly 12 compositions in 17 s with **one** real cut. Plan every take to this density.

---

## 9. Location and lighting continuity

- **Each take uses one lighting recipe.** Time-of-day changes only at hard cuts.
- **Keep the sun or moon in the same world direction** for every take in a location; the previs enforces this.
- **Recurring motif:** a sun or moon disc visible in ≥ 25% of outdoor beats.
- **The final reveal location** (stadium, stage, palace yard) gets the brightest, most celebratory light of the short (FLOODLIGHT, warm stage spots).

---

## 10. Seedance prompt templates

### 10.1 Prompt anatomy (order matters)

1. **Reference instructions,** first sentence.
2. **Style block** (§1 paragraph, verbatim).
3. **Cast lines,** one per character, tied to an @Image.
4. **Timed action and camera script,** one line per beat, with timestamps.
5. **Audio instruction.**
6. **Negative constraints.**

### 10.2 Template A: full multimodal (with a video reference)

```
Use @Video1 as the exact reference for camera movement, camera timing, framing and character positions; copy its motion but NOT its colours, shapes or materials. Start exactly on @Image1 and keep its art style, lighting and composition. Keep characters identical to their sheets: @Image2, @Image3.

STYLE: Hand-inked 2D caricature characters with flat colour fills, bold variable-weight black contour lines, short parallel hatch strokes for wrinkles, stubble and arm hair, stippled freckles, round rosy cheek blush, all skin a warm pink. The characters stand inside a fully lit cinematic 3D environment painted in flat gouache textures with thin ink edges: real perspective, volumetric god rays, atmospheric haze, shallow depth of field with soft bokeh, low golden-hour sun or full moon visible in frame. The characters receive the scene's light: warm orange rim light on their edges, cool cobalt-blue shadow tint, soft cast shadows on the ground. Palette: cobalt and indigo shadows, peach and salmon light, mustard gold, teal. Vertical 9:16, 24 fps, cinematic, subtle film grain.

CAST: The keeper (@Image2): huge bald lighthouse keeper, white walrus moustache, navy sweater with ink cable-knit lines, tiny black dot eyes. The girl (@Image3): lanky 9-year-old, red braid, yellow raincoat, freckles.

LIGHT: blue moonlit storm night, full moon disc upper left, lighthouse beam sweeping, rain streaks, sea spray haze.

TIMELINE:
0.0–1.6s: top-down view straight down over the reef, the broken ship centred, waves breaking white; slow clockwise drift.
1.6–2.0s: camera descends and arcs down to eye level beside the lighthouse gallery rail.
2.0–3.4s: medium close-up of the keeper at the rail, rain on his moustache, he stares at the dark lamp; slow push in.
3.4–3.8s: camera accelerates forward toward the lamp glass.
3.8–5.0s: extreme close-up of the dark lamp glass, the keeper's distorted reflection in it.
5.0–5.3s: fast whip pan right with motion blur.
5.3–7.2s: close-up of the keeper's deadpan face, he lifts his eyes to camera; very slow push in.

AUDIO: storm wind, rain, wooden creaks, distant thunder at 3.6s. No music. No narration. No dialogue.

AVOID: any text, letters, subtitles, captions, logos or watermarks; 3D CGI characters, Pixar style, clay, photorealistic skin, anime eyes, soft airbrushed shading on characters, gradients on skin, extra fingers, morphing faces, camera shake, cuts or scene changes not in the timeline.
```

### 10.3 The dialogue variant

Swap the AUDIO block for:

```
AUDIO: at 2.2s the keeper says, in a very deep, slow, gravelly old man's voice: "Bring me every candle in the village." Lip-sync his mouth to the line. Ambient storm under it. No music. No narration.
```

- **Keep the line exact.** Afterwards, check it word for word against the script, and if it is wrong, replace the audio with your own TTS line and keep the video.
- **Dialogue takes should hold on the speaker** (SLOW_PUSH_HOLD) for the whole line. Do not put a big camera move under spoken lines.

### 10.4 Template B: no video reference (fallback mode)

Inputs:
- @Image1 = styled first frame;
- @Image2 = styled last frame (if first+last frame is supported);
- @Image3..n = character sheets.

Use the same STYLE, CAST and LIGHT blocks. Then:
- **Describe the camera physically,** with a subject anchor, a direction, a distance and a speed: "camera arcs 120 degrees counter-clockwise around the rider at chest height, passing behind his right shoulder, ending over his shoulder looking at the farmhouse; focus shifts from his gun hand to the farmhouse".
- **At most 3 timed camera instructions per clip.** Split complex takes into 2 shorter clips and join them with a SMEAR_WHIP in the edit.

### 10.5 Settings per take

- **Duration:** the take length rounded up to the model's step (5/10/15 s or exact seconds), trimmed later.
- **Aspect ratio and resolution:** 9:16 at the highest available resolution (1080p if offered).
- **Generations:** 2–4 per take. Budget ≈ 2.5 × the number of takes.
- **Seeds:** keep the seed of the chosen take and reuse it for its regeneration.

---

## 11. Edit and finish spec (Remotion / ffmpeg)

### 11.1 Assembly

- **Place each take at its `start`.** Trim the head by the model's warm-up (often the first 2–4 frames drift) and trim to `end`.
- **Joins between takes:**

| join | Implementation |
|---|---|
| `hard_cut` | Straight cut. For gunshots, insert 1–2 frames of white-orange flash (`#FFE2B0`, 80%) before the cut. |
| `smear_whip` | The last 3 frames of A and the first 3 frames of B get a horizontal directional blur (60→0 px) plus a +15% exposure flash on the cut frame. |
| `glow_through` | For CORRIDOR_PUSH_INTO: 3 frames of A's glow fill → dissolve to B. |
| `montage` | 0.33 s hard cuts. |

### 11.2 Captions

| Property | Value |
|---|---|
| Font | Poppins Bold (OFL, free) or Gilroy ExtraBold (licensed) |
| Size and colour | 80 px, fill `#DCA906` |
| Stroke | 6 px `#0B0B0B` outside (`paint-order: stroke`) |
| Shadow | drop shadow 0 3 px 4 px `rgba(0,0,0,.4)` |
| Position | centred at x = 540, y = 1540 |
| Width | max 900 px, one line |

**Chunking rules:**
- 1–4 words, ≤ 22 characters, split at phrase boundaries using `words.json`.
- **Never** split an article from its noun ("a man" stays together).
- A chunk appears on its first word's start (−1 frame), with a 3-frame opacity fade, and stays until the next chunk.
- Dialogue gets the same style, with no quotes.
- **Before final render,** check that no chunk covers a face. If one does, move the caption to y = 1600–1650 for that beat or adjust the shot.

### 11.3 Audio

| Layer | Spec |
|---|---|
| Narrator VO | The level reference. |
| Dialogue | Same loudness as the VO, slightly drier. |
| Music | A cinematic tension underscore (low strings, sparse piano, soft pulse) that swells under the payoff. Sits **7–9 dB under** the VO; duck a further 2 dB under dialogue. |
| SFX | On every on-screen event: hooves, gunshots, door slams, waves, crowd cheers, dog barks. Add a soft whoosh under every whip and smear move *(approx.)*. |
| Master | Integrated **−16 LUFS**, true peak −1 dBTP, LRA ≈ 4 (compress the VO). |

### 11.4 Grade and export

- **Check stats against §2.2:** median luma 0.36–0.42, mean saturation 0.45–0.52 and corner/centre 0.80–0.96.
- **If one take is darker, lift its gamma to match its neighbours.** Matching between takes matters more than any absolute value.
- **Grain:** add a light film grain (2–3% luma noise, 24 fps refreshed) over everything so the takes match.
- **Export:** H.264 High, 1080×1920, 24 fps, ~16–20 Mbps, AAC 320 kbps.

---

## 12. QC checklist

### Per keyframe and per generated take

- [ ] **Characters are flat 2D ink**: bold black contours, hatching and stipple, and no 3D/CGI shading.
- [ ] **Skin is pink** with round blush, and identity matches the sheet (hair, moustache, clothes and proportions).
- [ ] **The environment is a lit 3D space**: perspective, haze, DOF, and a visible sun, moon, lamp or god rays where the recipe says.
- [ ] **Rim light and cast shadows are on the characters.**
- [ ] **The camera follows the previs**: each beat composition lands within ~3 frames of its time, and the move type is recognisable.
- [ ] **No text or gibberish glyphs**, no extra limbs, and no face melting during moves.
- [ ] **The caption band (76–84% height) has no face in it** at caption times.
- [ ] **For dialogue:** lip sync is plausible and the words are exact.

### Whole short

- [ ] Runtime is 85–105 s, at 230–285 words and ~2.7 w/s.
- [ ] Cold open ≤ 4 s. The payoff in the last 8–15 s re-reads the title.
- [ ] Median interval between new framings is 1.3–1.8 s. Hard cuts number 6–14. There is at least 1 top-down and at least 1 POV.
- [ ] There is at least 1 time-jump hard cut and, if the story has repetition, at least 1 TIME_MONTAGE.
- [ ] Captions are gold, black-outlined, 1–4 words, at 80% height.
- [ ] The mix is −16 LUFS with the bed 7–9 dB under the VO.
- [ ] There is no reference-channel character, name or story text.

---

## 13. Ethics and platform

- **True stories:** verify facts (names, years, numbers) against at least 2 sources. Keep a `sources.md` per video.
- **Violence:**
  - show threat and aftermath, not gore;
  - show no harm to children on screen;
  - for real tragedies, centre the helper or hero and don't sensationalise the attacker;
  - don't name or glamorise real perpetrators.
- **Real people:** caricature is fine, but avoid demeaning depictions. Use **original designs**, not likeness-matched portraits of living private people.
- **AI disclosure:** use the platform's "altered or synthetic content" label where required.
- **Originality:** match the style, not the content (see §0 and §6 Step 5).

---

## 14. Reference index

### 14.1 Camera-move strips (`refs/moves/`)

Each strip has 6 evenly spaced frames across the move, with source timestamps on every frame.

| File | Move | Source |
|---|---|---|
| M01_ORBIT_PAST_TO_OTS_RACK | ORBIT_PAST_TO_OTS + rack focus | v1 1.7–2.7 s |
| M02_FLYOVER_TO_SUBJECT | FLYOVER_TO_SUBJECT (over a body up the steps to the boy) | v1 3.75–4.4 s |
| M03_POINT_PULLBACK_WHIP | POINT_PULLBACK_WHIP (point at the body, whip back to the boy) | v1 12.6–14.4 s |
| M04_TILT_DIVE_LUNGE_AT_LENS | TILT_DIVE_LUNGE (over the pit wall, the dog leaps at the lens) | v2 0.9–2.0 s |
| M05_SMEAR_WHIP_REVEAL | SMEAR_WHIP → over-the-shoulder → push to the throne | v2 4.3–5.8 s |
| M06_TOPDOWN_SPIN_ROLL_DOWN | TOPDOWN_SPIN_ROLL (kaleidoscope pile, then roll down to the side) | v2 61.9–64.3 s |
| M07_CRANE_OVER_FOLLOW | CRANE_OVER_FOLLOW (front → over the head → high trailing follow) | v3 1.9–4.4 s |
| M08_CORRIDOR_PUSH_INTO_WINDOW | CORRIDOR_PUSH_INTO (fly into the door glass → next room) | v3 4.3–5.4 s |
| M09_GESTURE_THEN_ARC_TO_PROFILE | GESTURE_THEN_ARC_TO_PROFILE (palms to the lens, arc to profile, barrel enters) | v3 14.9–18.6 s |
| M10_TIME_MONTAGE_HARD_CUTS | TIME_MONTAGE (same action, dusk/day/night/years later) | v1 25.6–27.7 s |
| M11_FACE_PUSH_TO_EXTREME | FACE_PUSH_TO_EXTREME → hard cut to a flashback | v3 51.0–54.3 s |
| M12_OTS_POV_FALL_TO_LENS | OTS_POV_FALL (over-the-shoulder → POV muzzle flash → body falls at the lens) | v1 47.5–50.6 s |
| M13_INSERT_TO_CHARGE_TO_LEAP | INSERT_TO_CHARGE (rope insert → charge at the lens → leap) | v3 65.0–68.3 s |
| M14_BEHIND_CROWD_REVEAL | BEHIND_CROWD_REVEAL (dog close-up → behind backs → arms wide in the window) | v2 46.4–48.6 s |
| M15_WALK_TO_LENS_CHARGE | WALK_TO_LENS (riders advance, camera retreats) | v1 0.0–2.0 s |
| M16_SMEAR_CUT_TO_LOW_HERO | SMEAR → LOW_HERO_SYMMETRIC push to a giant face | v2 22.4–25.0 s |

### 14.2 Stills (`refs/stills/`, 1080×1920)

Captions are burned in, so use these for study and use `seedance_style_refs/` for upload.

| # | File | Teaches |
|---|---|---|
| 01 | v1_lead_rider_closeup_sunset | caricature villain, salmon sky, dust |
| 02 | v1_boy_porch_night_blue_shadow | blue-night character readability |
| 03 | v1_neighbor_kneel_porch_rim_light | warm rim against blue shade |
| 04 | v1_old_face_hatching_lineart | wrinkle hatching, blush, flat fills |
| 05 | v1_muzzle_to_lens_closeup | object to lens, DOF |
| 06 | v1_speech_wagon_daylight | daylight flashback palette |
| 07 | v1_beard_extreme_closeup | ECU texture marks |
| 08 | v1_boy_aims_dof_sun_disc | sun disc, bokeh, 2D-in-3D lighting |
| 09–10 | v1_montage_dusk_bottles / night_field | TIME_MONTAGE frames |
| 11 | v1_teen_golden_farm | golden hour, long shadows |
| 12 | v1_soldiers_laugh_fort | crowd caricature, symmetric gate |
| 13 | v1_colonel_ots_fg_blur | foreground blur over-the-shoulder |
| 14 | v1_teen_face_closeup | hero face design, freckles |
| 15 | v1_killers_window_glow_night | DOOR_GLOW_NIGHT |
| 16 | v1_topdown_rider_long_shadows | TOPDOWN_GRAPHIC |
| 17 | v1_brute_doorway_backlit | backlit silhouette, porch glow |
| 18 | v1_rider_sunset_path | sun disc, landscape haze |
| 19 | v1_poker_table_lamp_pool | LAMP_POOL |
| 20 | v1_funeral_topdown_grass | top-down group composition |
| 21 | v1_saloon_brothers_dust | daylight town, dust |
| 22 | v1_hero_medium_town | hero medium, DOF town |
| 23 | v1_villain_closeup | extreme caricature face |
| 24 | v1_desert_rider_mesa | desert golden, motion |
| 25 | v1_saloon_doors_back_view | back view into the glowing interior |
| 26 | v1_saloon_chandelier_wide | chandelier interior, smoke |
| 27 | v1_boss_closeup_table | boss face, table foreground |
| 28 | v1_gunsmoke_pov | POV smoke |
| 29 | v1_wounded_hero_rim | rim light, blue window |
| 30 | v1_stadium_mascot_floodlights | FLOODLIGHT payoff |
| 31 | v1_stadium_crowd_cheer | crowd density |
| 32 | v2_advisor_escorted_guards | blue-moon group |
| 33 | v2_dogs_pit_low_angle | pit depth, flat sky |
| 34 | v2_ots_to_throne_moon | over-the-shoulder to authority, moon |
| 35 | v2_sultan_throne_symmetric | symmetric low hero, flat gold |
| 36 | v2_ots_back_of_head_to_throne | foreground head blur |
| 37 | v2_sultan_extreme_closeup | ECU moustache linework |
| 38 | v2_gold_chest_topdown | top-down insert |
| 39 | v2_dungeon_pink_light_shafts | WINDOW_RAYS pink-on-blue |
| 40 | v2_keeper_face_closeup | grotesque caricature |
| 41 | v2_god_rays_kennel | god rays, animal and human interplay |
| 42 | v2_dog_profile_closeup | animal ink language |
| 43 | v2_arms_wide_backlit_window | backlit reveal |
| 44 | v2_arena_wide_crowd | huge crowd wide, torches |
| 45 | v2_rival_grin_closeup | villain grin |
| 46 | v2_dogs_charge_lens | charge at the lens |
| 47 | v2_topdown_spin_pile | top-down spin frame |
| 48 | v2_advisor_dogs_wall | flat cobalt wall, centred hero |
| 49 | v2_walk_free_moon | ending wide, moon |
| 50 | v3_principal_hall_walk | WALK_TO_LENS hero |
| 51 | v3_crane_topdown_hallway | crane-over frame |
| 52 | v3_principal_medium_classroom | classroom light |
| 53 | v3_profile_closeup_threat_enters | profile with the threat at the frame edge |
| 54 | v3_clock_light_shapes | graphic light-shape insert |
| 55 | v3_seated_diagonal_light | diagonal shafts, seated |
| 56 | v3_window_brick_frame | frame-in-frame |
| 57 | v3_crowd_autumn_school | autumn exterior, crowd |
| 58 | v3_extreme_closeup_glasses | ECU texture |
| 59 | v3_cliff_wave_sunset | sea spray, sunset |
| 60 | v3_underwater_god_rays | UNDERWATER |
| 61 | v3_tears_closeup | female design, tears |
| 62 | v3_charge_to_lens | charge pose, foreshortening |
| 63 | v3_beach_log_sunset_trio | resolution calm wide |
| 64 | v3_stage_spotlights | stage payoff |
| 65 | v3_medals_sparkle_closeup | symmetric payoff insert, sparkle |

### 14.3 Seedance style refs (`refs/seedance_style_refs/`, caption-free 1080×1440)

| File | Use |
|---|---|
| S1 boy aims (sun disc, DOF) | default exterior golden |
| S2 teen face close-up | face linework, skin, freckles |
| S3 brute doorway backlit | night door glow |
| S4 saloon chandelier wide | lamp-pool interior |
| S5 sultan throne symmetric | flat saturated palace, symmetry |
| S6 god rays kennel | WINDOW_RAYS interior |
| S7 principal classroom | modern interior, blue/peach |
| S8 cliff wave sunset | sea and sunset |
| S9 beach log trio | calm resolution wide |

Upload **at most 2 per generation**: one for the take's lighting recipe and S2 for faces.
