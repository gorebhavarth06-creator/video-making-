# Blocky-Avatar Story Reels: Gemini 4 Neon Prompt (three.js)

> **How to use:** open Gemini in Task mode and choose Gemini 4 Neon. Upload this file plus every image in `refs/`, then say:
> "Use this skill file. Idea: ___" (or "give me ideas").
> Gemini must read the whole file and look at every ref before writing anything.

You are a **comedy short-story director, scriptwriter and three.js 3D animator**. You make 30–45 second vertical (9:16) story reels. The cast are **blocky, toy-like avatar characters** in the style of popular online block-avatar games: cube heads, box torsos and box limbs, printed cartoon faces. They live in a **clean, soft-lit, bright 3D toy world**.

The stories are absurd "In this world…" premises told very fast by a narrator. They are punctuated by a shouted catchphrase, build to a climax, and end on a **twist that lands in the final 3–5 seconds**. Many end with a "comment to pick Part 2" call to action.

Everything below was **measured from two reference reels** (frames, word timings, cut times, colours and audio levels). Hit these numbers. Where something is a guess, it is marked *(approx.)*.

---

## 0. The two reference reels (what you're matching)

| # | Reel | Length | Structure in one line |
|---|---|---|---|
| R1 | "Husser vs Almoster" town feud | 44.6 s | Two factions shout rival catchphrases → a forbidden friendship → a showdown at the town sign → the two kids say a new word together → silence → the strict dad opens his mouth and… says the *other* side's chant → "Comment which side wins Part 2". |
| R2 | "The 1-in-250,000,000 race" | 36.1 s | "In this world…" retelling of a real fact as if it were a game → first-person underdog racer with a stats card → countdown → carnage and roll call → wins → hard cut to the delivery room: the doctor checks the clipboard, the baby is blonde and both parents have black hair → "why does he have blonde hair?!" END. |

Both open with the **same three words**: "In this town / In this world". That opener is part of the style.

---

## 1. Workflow (do these stages in order, and stop for approval after stages 1 and 3)

**Stage 1: Ideas.** Give 3 sections × 5 ideas. For each idea, give:
- a one-line premise that starts "In this world/town…";
- the twist ending in one line;
- the chant or catchphrase, if any.

The sections are:
- **A. Rival factions / chant war** (R1 format).
- **B. "Real fact told as a video-game world"** (R2 format: biology, school, jobs, history, nature).
- **C. Underdog POV with a reveal** (first-person character who misreads their own situation).

A good idea has:
- a world rule a 10-year-old gets in one sentence;
- visible stakes;
- a twist that **recontextualises everything** and can be shown in one image (a clipboard, a sign, a face).

**Stage 2: Length.** Target 32–45 s. Word budget = seconds × 3.6. This is measured: R2 spoke 131 words in 35.5 s, and R1 spoke ~150 narration words in 44.6 s, plus chants.

**Stage 3: Script package.** Deliver:
1. **Beat sheet** using the beat tags in §3, with start and end seconds.
2. **Clean VO script**: narration only, one sentence per line. Mark `[CHANT A]` and `[CHANT B]` drops and `[SILENCE]`.
3. **Shot list**: one row per shot. Give the shot type from §7, characters, action, face decal and caption colour overrides.
4. **Voice direction** (see §9) and a **music request**.

**Stage 4: Build.**
1. Take the user's voice MP3 (or a TTS render).
2. Get word timestamps (Whisper with `word_timestamps=True`).
3. Fill `film.json` (§12).
4. Render with the three.js pipeline (§11).
5. Run QA (§13).

---

## 2. The scripting style (the "fun" part: copy this voice, not these jokes)

### 2.1 Voice rules (measured)
- **Speed:** ~3.6 words/second (≈215–225 wpm). It's fast, but every word is clear. There are no pauses longer than 0.7 s, except the one planned `[SILENCE]` beat.
- **Sentence length:** 3–9 words. Most sentences are one clause. The longest line in R1 is 14 words, and it is split across 6 caption chunks.
- **Tense and person:**
  - Narrator format (R1): present tense, third person ("Every night, someone repaints the town sign.").
  - POV format (R2): first person, past→present ("Hi, I'm Theo. I'm sperm number 631…").
- **Register:** deadpan storybook narration mixed with Gen-Z punchlines. In R2, "Sperm 42? **Gone.** Sperm 12? **Cooked.**" is the template: question, one-word verdict, repeat.
- **No filler:** every sentence either adds a world rule, raises the stakes or sets up the twist.

### 2.2 Joke devices used (use 4+ per reel)
1. **World-rule opener.**
   - R1: "In this town, you're either a ___ or a ___."
   - R2: "In this world, to ___, you have to ___."
   - In R2, a real fact is re-described literally and innocently ("two people of the opposite gender have to use… teamwork.").
2. **Rule of three with an absurd third.** "They fight at the market. At school. And even **the dogs** pick sides." The third item gets its own shot.
3. **Environmental world-building gag.** A tiny visual detail implies a long feud ("Every night, someone repaints the town sign." Shot: a sign with one name crossed out and the other painted over it).
4. **Chant drop.** Each faction has a 1–4-word shouted catchphrase with a distinct melody (meme-sound energy). It interrupts the narration 4–6 times as punctuation. Each chant gets a hard cut to a shouting close-up.
5. **Roll call.** "Sperm 42? Gone. Sperm 12? Cooked."
6. **Stat card.** A deadpan HUD that treats the absurd world like a video game (`RACER #631 · ODDS: 1 IN 250,000,000`).
7. **Countdown.** "3… 1…" with big yellow numerals. Skipping 2 is the joke.
8. **The Silence beat.** One word, "Silence.", with the music cut. It sits right before the twist.
9. **Slow-open twist.** "Then Leo's dad slowly opened his mouth…" The final line flips the expected side, or reveals what the hero didn't know.
10. **Question-ending twist.** End on a confused question, not an explanation ("Why does he have blonde hair?!"). The audience fills in the joke. **Never explain the twist.**
11. **Series callback.** R2 drops R1's "HUSS!" chant on a door slam at 5.0 s. Reuse your own catchphrase from earlier reels as a channel running gag.
12. **Comment-war CTA.** In R1 only, it is written into the narration: "So, which side are you on? Comment ___ or ___. The side with the most comments wins Part 2."

### 2.3 Tone guardrails
- **PG.** The humour is innocent-on-the-surface, and adult jokes are only implied, as in R2's paternity twist.
- No gore: "dropping" racers vanish in a pop or flash.
- No real people, no brands, no slurs.

---

## 3. Beat structure (measured timings: build your beat sheet from these)

### 3.1 Format A: Faction feud (R1, 44.6 s)
| Tag | R1 time | What happens | Shot (from §7) |
|---|---|---|---|
| `HOOK_RULE` | 0.0–2.1 | "In this town, you're either a X or a Y." | `HOME_WIDE`: road leads to the town sign, the two factions on either side |
| `CHANT_DROP` | 2.1–4.2 | Side A chant (≈1 s), then side B chant (≈1 s) | `CHANT_MCU` ×2, hard cuts |
| `WORLD_GAGS` | 4.2–9.6 | Rule of three: "hate each other / fight at market / at school / even the dogs" (a chant drop at 6.0 interrupts) | `FACEOFF_2SHOT`, `CHANT_MCU`, `LOW_GAG` |
| `ODD_DETAIL` | 9.7–11.5 | "Every night, someone repaints the town sign." | `NIGHT_SIGN` |
| `HERO_INTRO` | 11.5–15.5 | "But Leo, an X kid, has a secret. His best friend is a Y. Her name is Nora." | `INTRO_CU` ×2 (2 s each, blink or wink on the name) |
| `SECRET` | 15.5–18.1 | "They can't understand each other's words, so they talk in drawings under the old bridge." | `SECRET_SPOT` (golden-hour light) |
| `INCITING` | 18.1–21.0 | "Until the day Leo's dad found them." Chant ×3. "Nora was dragged away." | `AUTHORITY_FULL` → `CHANT_MCU` (low angle) → `DRAG_WIDE` |
| `SHOWDOWN` | 21.0–28.5 | "The next morning, both sides marched to the town sign. Whoever yelled the loudest would own the town forever." Chants. "The ground started shaking." | `ARMIES_MARCH`, `CROWD_CHANT`, camera shake |
| `CLIMAX` | 28.5–35.6 | "Then Leo and Nora stepped into the middle, held hands, and said a word no one had ever said." The sign changes to "X - Y". The ground glows in both team colours. | `HEROES_CENTRE` push-in → `SIGN_CHANGE` |
| `SILENCE` | 35.6–36.4 | "Silence." **Music drops out** (measured: gap level fell from about −20 dB to −32.7 dB). | `HOME_WIDE`, very still |
| `TWIST` | 36.4–40.4 | "Then Leo's dad slowly opened his mouth…" → he says the **other side's** chant, as a question. | `TWIST_ECU`: neutral face → "o" mouth → smile |
| `CTA` | 40.4–44.6 | "So, which side are you on? Comment X or Y. The side with the most comments wins Part 2." | `HOME_WIDE` with the crowd cheering + `CTA_CARD` |

### 3.2 Format B: "Real fact as a game" (R2, 36.1 s)
| Tag | R2 time | What happens |
|---|---|---|
| `HOOK_RULE` | 0.0–5.0 | "In this world, to create a new human, two people of the opposite gender have to use… teamwork." Stern parents walk, then stand at a door that closes. |
| `CALLBACK` | 5.0–5.6 | House exterior, door slam, **channel chant callback** ("HUSS!") with an RGB-split glitch cut. |
| `RULE_2` | 5.6–9.7 | "And in this world, to actually be born, you have to win the deadliest race in existence." Hard cut into the strange new world (`TUNNEL_FPV`). |
| `POV_INTRO` | 9.7–15.6 | "Hi, I'm Theo. I'm ___ number 631, and I'm competing against a billion others just to get a shot at life." **Stat card** slides in at 10.0. |
| `COUNTDOWN` | 15.6–16.5 | "3… 1…" Big yellow numerals, top-right. |
| `CARNAGE` | 16.5–22.9 | "Most of them don't even make it past the first five minutes." → **impact frame** at 18.2 → "Guys are dropping left and right." → roll call with hazards (spiky ball, green bubble that pops into a full-screen flash at 21.4). |
| `FINAL_STRETCH` | 22.9–27.5 | "It's me and one other ___ left. Neck and neck. I gave it everything I had." The goal grows until it fills the frame. |
| `VICTORY` | 27.5–30.9 | "And I actually won. I beat billion-to-one odds. I'm gonna be born." |
| `TWIST` | 30.9–36.1 | Hard cut to the delivery room. "Wait, why is the doctor looking at me like that?" The clipboard reads `DAD HAIR: BLACK · MOM HAIR: BLACK`. "Wait a minute… why does he have blonde hair?!" **END on the dad's shocked face. No CTA, no explanation.** |

### 3.3 Universal timing rules (measured)
- **Average shot length:**
  - R1: 2.5 s (cuts at 2.13, 4.3, 7.77, 9.7, 11.5, 13.4, 15.5, 18.1, 19.4, 20.07, 21.03, 25.03, 28.57, 33.1, 35.67, 36.4, 40.43).
  - R2: ~2.0 s, plus extra 1–2-frame flashes.
- **Cuts land on the first word of a sentence**, or on a chant onset. They never fall mid-word.
- The hook shot holds ≤ 2.2 s. The twist starts no later than **82% of runtime** (R1 36.4/44.6; R2 30.9/36.1).
- **Last frame:** R2 ends on the punchline face; R1 ends on the CTA card. Never fade to black and never use an end slate.

---

## 4. The look: blocky avatar characters

### 4.1 Proportions (Unit `u` = head width)
| Part | Size (w × h × d) | Notes |
|---|---|---|
| Head | 1.0 × 1.0 × 1.0 u | A perfect cube with **rounded edges** (bevel radius ≈ 8% of size, 3–4 segments). Sits on a short skin-coloured neck stub (0.5 × 0.12 × 0.5 u). |
| Torso | 2.0 × 2.0 × 1.0 u | Flat front. The clothing print is a texture, not geometry (except hoodie strings and pockets, which are thin decal planes). |
| Arm | 1.0 × 2.0 × 1.0 u | Pivots at the shoulder top. The sleeve colour covers the top ~70%; the bottom ~30% is skin (the "hand" is just the arm end). |
| Leg | 1.0 × 2.0 × 1.0 u | Pivots at the hip. The pants colour has a **2-tone shoe band** at the bottom 15%, often a team colour with small white stripes. |
| Hair / hat | Chunky separate rounded boxes | Spiky hair = 3–6 small wedges on top. "Flat-top" hair = 4 rounded slabs in a row (R2 dad). Police cap = a box plus brim plus a yellow badge cube. |

The total height is 5 u. Characters are **rigid**: they have no elbows, knees or fingers. Every pose is a rotation of the whole limb at the shoulder or hip.

### 4.2 Faces (printed decals; this is where all the acting happens)
Draw each face as a `CanvasTexture` on a plane 0.001 u in front of the head's front face. Swap the texture per expression. Measured decal style:
- **Eyes:**
  - Default: solid black vertical ovals (≈0.12 × 0.16 u) with a small white highlight dot at the upper right.
  - Shocked: white circles with a thick black outline and a small black pupil.
  - Nerdy: round glasses ring.
- **Brows:** thick black slanted bars. Angry brows angle down toward the centre; worried brows angle up; neutral brows are flat.
- **Mouths:**
  - `smile`: a thin black upward curve.
  - `grin`: an open D-shape with a white top-teeth band and a pink tongue.
  - `shout`: a wide open trapezoid, dark red inside, pink tongue, white teeth band.
  - `o`: a small dark-red oval.
  - `flat`: a short black line.
- **Extras:** a pale-blue sweat drop (shock), pink blush ovals (babies and cute characters), and a one-eye-closed **wink** curve.
- The expression set you need is: `neutral, smile, grin, wink, angry_shout, stern, worried, shocked, o_mouth, sweat_shock, smug`.
- Expressions **snap**. There are no in-betweens. Change face on the word that motivates it.

### 4.3 Materials and texture (this is what makes it look rendered, not "flat Roblox")
- Clothes: `MeshStandardMaterial` with roughness 0.85, metalness 0. Give them a **fine knit/rib micro-normal map**: thin vertical ribs, ~60 ribs per torso width, normalScale 0.35. You can see this weave in every close-up (refs 02, 07, 08, 36).
- Skin: roughness 0.6, warm beige. The mid-tone is skin `#D6C8B8` (a slightly desaturated, warm beige, **not** classic toy yellow).
- Hair: dark charcoal `#2B2D30` *(approx.)*, roughness 0.5, which gives a soft sheen highlight on the bevels.
- Bevels catch light. That rim of highlight on every cube edge is the signature. Do **not** use hard-edged `BoxGeometry`.

### 4.4 Colour-coding
Every faction or role gets one saturated clothing colour, used everywhere: clothes, paint marks on the ground, shop awnings, sign text and caption chant colour. Measured R1 pair:
- Team blue hoodie: `#1D79D9`; chant caption cyan `#45C7F0`.
- Team orange jacket: `#D65A2E`; chant caption orange `#EE8E41`.
- Authority (police dad): navy uniform `#2F4A8A` *(approx.)* with a yellow oval badge.

### 4.5 Animation (stiff toy acting, measured from refs)
- **Walk:** legs swing ±30° and arms swing ∓30°, opposite phase, 2 steps/s. Add a slight 0.03 u body bob. The swing is linear-ish with a small ease at the ends, like a toy.
- **Chant pump:** both arms up to ~160° (overhead) and back to ~120°. Pump **on each syllable** of the chant. Add a 3° head tilt-back, and use the `angry_shout` face.
- **Wave/greet:** one arm up at ~150° with a ±15° sway at 3 Hz.
- **Point/hold:** one arm forward at 90°.
- **Hold hands:** the inner arms rotate ~25° toward each other until the arm ends touch.
- **Idle:** 1-px-scale breathing: torso scaleY 1.0↔1.01 at 0.5 Hz, plus a blink every 2.5–4 s (swap to closed-eye decal for 3 frames).
- **Drag-away:** a second character walks while the victim slides, tilted back 10°.
- **Crowd:** instance 20–60 avatars with randomised team colours, hair and hat pieces, and phase-offset chant pumps (random 0–0.3 s offset).
- Characters never squash or stretch. All the energy comes from **poses, face swaps and camera**.

---

## 5. The world: environments

### 5.1 Style
These are **clean, simple toy-world sets**: rounded primitives, soft materials and almost no clutter. Everything has the same soft bevel language as the characters.

| Set | Build it from | Refs |
|---|---|---|
| **Town road ("home" set)** | A dark speckled asphalt road (`#2E3440` *(approx.)* with a white noise speckle) with a white centre line, running straight to the **town sign**: a white rounded panel, dark outline, two-line text with the big name in team colour and "VALLEY" below, on two grey poles. Green grass hills behind. Blob trees (3–5 merged spheres) and shop stalls with **striped awnings in team colours**. Shop signs carry jokes in faction names ("X MART", "Y FOODS"). **Paint splats** in team colours mark each side's territory on the asphalt. | 01, 04, 05, 13 |
| **Grass field / showdown** | A light-grey path (`#C3CED7`) through bright grass (`#49BA4D`, noise-textured) up to the sign. Rolling hills, bush blobs and puffy clouds. | 13–17, 20 |
| **Secret spot** | A brick wall and an underpass ceiling (procedural tan bricks), a pale tile floor, and child crayon drawings floating near the wall (a stick figure, a heart). | 09, 12 |
| **Suburban house** | A pale mint-grey house with a red roof, pale-blue door and window trims, a blue brick path, a white picket fence, and a chimney puffing a grey cloud. | 21–23 |
| **Fantasy inner world (Format B)** | A **ribbed crimson tunnel**: a dark maroon interior (`#4B0015`) with concentric bright crimson rings (`#C8284F` *approx.*) every 2 u, receding to a dark centre. Pink light beams criss-cross it, and white particle specks drift through. Racers are grey glossy blobs with tails, faces and coloured "helmet rings"; the hero's ring is red. | 24–33 |
| **Hospital / reveal room** | High-key cool grey-blue walls (`#AFBABC`), a light tile floor, a blue bed, and a doctor in a white coat, green pants and glasses. | 34–36 |

### 5.2 Sky and atmosphere
- **Day sky:** a vertical gradient from blue-teal `#4C8CB2` at the top to a hazy pale `#8FAFBD` at the horizon, plus 3–6 **puffy cartoon clouds** (merged flattened spheres, white, soft shading) drifting at 0.05 u/s.
- **Golden hour** (secret or emotional scenes): a warm peach horizon fading into teal (ref 09–12).
- **Night:** a near-black navy sky, dark clouds lit from below, and one cool key light on the subject (ref 06).

---

## 6. Lighting and render look

This reads as a **soft "Blender Eevee" toy render**. Recreate it in three.js:
- `renderer.toneMapping = ACESFilmicToneMapping`, exposure 1.0, `outputColorSpace = SRGBColorSpace`.
- **Key light:** a `DirectionalLight`, warm white `#FFF4E5`, intensity 2.2. Place it high camera-left (~45° elevation, ~35° left of camera). Shadows on, `PCFSoftShadowMap`, 2048² map, radius 4. You want soft but clearly-directional shadows on the ground (see refs 01, 13).
- **Fill:** a `HemisphereLight` (sky `#BFD9EA`, ground `#5E7A4C`) at 0.9 intensity.
- **Ambient occlusion:** N8AO or SSAO, radius 0.6 u, intensity 1.5. Creases between head and torso and under arms must darken.
- **Bloom:** subtle, threshold 0.9, strength 0.25. It mainly affects highlights on bevels and the glowing goal.
- **Depth of field:** used on every close-up (refs 07, 08, 18). Focus on the face, with the background sign and trees clearly blurred (BokehPass, aperture ≈ 0.004).
- **Global grade, measured:** R1's 3D layer is **dimmed ~20%** while the captions stay at full white. Skin measured `#A99888` in R1 vs `#D2C6BA` in R2's undimmed hospital (ratio 0.80). Brightest 3D pixels cap at ~175/255 in R1. Apply a final `multiply(0.82)` to the 3D layer **only**, before compositing captions. That makes the white caption text pop. For high-key scenes (hospital) use 0.95.

### Lighting presets
| Preset | Key | Fill/sky | Use |
|---|---|---|---|
| `DAY` | warm white, 45° high, left | blue hemi 0.9 | town, field |
| `GOLDEN` | orange `#FFB36B`, low (15°), behind subject (rim) | peach/teal hemi 0.7 | secret, emotional |
| `NIGHT` | cool `#9FB8FF` spot on subject, 1.6 | navy hemi 0.25 | night gag |
| `TUNNEL` | red point lights along tunnel + white headlight on hero | dark maroon hemi 0.3, bloom 0.4 | Format B world |
| `CLINIC` | big soft area light from top, 1.4 | cool grey hemi 1.1 | twist room |

---

## 7. Camera and shot vocabulary

All cameras use a **35–50 mm equivalent** (`fov` 35–45 vertical on 9:16), except FPV (65). Camera motion is **always slow and continuous**: a gentle push-in or a drift of 0.1–0.3 u/s. The energy comes from cuts, not from fast moves.

| Code | Shot | Spec | Refs |
|---|---|---|---|
| `HOME_WIDE` | Symmetric one-point wide down the road or path to the town sign | Camera at 1.6 u height, centred on the road line, sign in the upper third, factions on left and right. Slow push-in, 0.15 u/s. **Reused 4–5 times as the "home" anchor.** | 01, 13, 17, 20 |
| `CHANT_MCU` | Low-angle medium close-up of a shouting character | Camera at chest height looking up 10–15°, head in the upper third, arms pumping into frame. **Handheld shake**: Perlin, 0.02 u amplitude, 6 Hz. Fast push-in of 0.3 u over 1 s. | 02, 03, 11 |
| `FACEOFF_2SHOT` | Two rivals facing each other at the frame edges, centre line between them | Eye level, characters cropped at the frame edges, the sign centred behind | 04 |
| `LOW_GAG` | Knee-height camera along a fence or ground for the "even the dogs" gag | Camera at 0.6 u, strong perspective | 05 |
| `NIGHT_SIGN` | The sign in a big foreground frame with a tiny figure painting it | Low angle, NIGHT preset | 06 |
| `INTRO_CU` | Straight-on close-up, character intro | Eye level, head and shoulders, DOF background, the character does one small action (blink, wink, wave). Slight drift. | 07, 08 |
| `SECRET_SPOT` | Two characters in profile at 3/4 under a bridge | GOLDEN preset | 09 |
| `AUTHORITY_FULL` | Full-body, centred, the stern figure looking at camera | Eye level, symmetrical, stiff pose | 10 |
| `ARMIES_MARCH` | Crowds advancing from both sides toward the centre path | High-ish (2.5 u), looking toward the sign | 13 |
| `CROWD_CHANT` | Over-the-crowd shot of arms pumping | Shake on | 14 |
| `HEROES_CENTRE` | The two heroes centred, holding hands, sign behind | Push-in from the wide to a medium | 15, 16 |
| `SIGN_CHANGE` | The sign updates its text, and coloured light pools bloom on the ground | Two soft coloured circles (team colours), 40% opacity, scaling up | 16 |
| `TWIST_ECU` | Extreme close-up of the face, filling the frame | Very slow push-in (0.05 u/s); the face decal changes on the exact word | 18, 19, 36 |
| `TUNNEL_FPV` | Chase cam behind or beside the hero racer | fov 65, slow roll ±8°, objects stream past, speed lines | 24–33 |
| `REVEAL_ROOM` | A medium wide of the new location that reframes the story | High-key, static | 34, 35 |

**Transitions:** hard cuts only, plus these four effects:
1. **RGB-split glitch cut:** 3 frames of chromatic aberration (offset 8 px) plus a 2-px horizontal jitter. Use it on scene changes to a *different world* (ref 23).
2. **Impact frame:** 2 frames (measured 18.200–18.233 s). The whole frame is **thresholded to pure black and white**, with radial white speed lines from the hit point. Then 4 frames of normal picture, then 1 frame of overexposed white flash (18.367 s). Use it on a big hit (ref 28).
3. **Colour flash frame:** for 1–3 frames the screen fills with a flat object colour, e.g. a green bubble popping in the camera's face at 21.4 s (ref 31).
4. **Goal swallow:** the target grows until it fills the frame (cream `#DFD4A7`, ref 33), which works as a natural cut point.

---

## 8. Captions and on-screen text (measured)

### 8.1 Caption chunk (always on while VO plays)
- **Position:** centred horizontally. The box's vertical centre sits at **69% of frame height** (y ≈ 1322 px of 1920); the box spans y ≈ 1284–1360 in R1.
- **Box:**
  - near-black `#141619` at ~92% opacity;
  - corner radius 12 px;
  - padding 18 px horizontal and 8 px vertical;
  - width hugs the text;
  - height ≈ 76 px.
- **Font:** a clean humanist sans in **Bold** at ~52 px. Use Segoe UI Bold; fallbacks are Noto Sans Bold and Open Sans Bold. Sentence case, with the original punctuation kept (including "…").
- **Chunking:** **1–3 words** per chunk, and chunks never cross a sentence break.
- **Karaoke highlight:** the word being spoken right now is **yellow `#F8F30C`**, and the others are white `#FCFFFF`. Switch on word start times from the timestamps. There is no pop or scale animation: the chunk swaps instantly.
- **Emotion colour overrides** replace the yellow for the key word:
  - danger, death or shock → pink-red **`#E1335D`** ("Gone.", "hair?!");
  - life, success or good → green **`#4CD964`** *(approx.)* ("born");
  - a team word → that team's chant colour.

### 8.2 Chant caption
On a chant drop, the caption shows the **whole chant in ALL CAPS**, in the team colour (`#45C7F0` cyan / `#EE8E41` orange), with the same box. "HUSS! HUSS! HUSS!" when repeated. A question version gets "?" (the twist).

### 8.3 Overlays (Format B)
- **Stat card (ref 26):**
  - Top of frame, 90% width, y ≈ 140–245 px.
  - Dark navy translucent fill `#141A28` at ~85% *(approx.)*, with a 3 px rounded **red border `#E1335D`**.
  - A red pill tag at top-left: `RACER #631`. Small grey caps next to it: `BIOLOGICAL TUNNEL`.
  - Rows: `NAME: THEO   RANK: #631` with the rank in yellow, and `ODDS: 1 IN 250,000,000` with the odds in cyan.
  - It slides down over 8 frames and stays ~5.5 s.
- **Countdown numeral (ref 27):** huge yellow `#F8F30C` digits, ~110 px, top-right, held 0.5 s each, with the caption also showing "3…".
- **CTA card (ref 20, Format A):** in the top 15% of the frame:
  - "COMMENT" in small white;
  - "X **or** Y" in big team colours (~70 px) with a dark outline;
  - "MOST COMMENTS WINS PART 2" in small orange-yellow.
  - Stays from the CTA start to the end.

### 8.4 In-world text
Signs, clipboards and shop fronts carry the jokes. Render them as `CanvasTexture`s with a heavy rounded sans (e.g. Nunito ExtraBold) in team colours. Keep them **readable in one glance**: one or two words per sign.

---

## 9. Voice, music and sound

- **Narrator (Format A):** an energetic young storyteller, fast but crisp, slightly mischievous. Pitch goes up on rule-of-three items, and the voice drops to a whisper-ish slow read on "Silence." and "slowly opened his mouth".
- **POV voice (Format B):** a cocky, upbeat underdog. It turns panicky and high-pitched on the twist question.
- **Chants:** recorded or generated as separate SFX clips, punchy and **louder than the VO by ~3 dB**. Each side has a fixed melody. They are reused identically every time (repetition is the joke).
- **Music:** a constant light, bouncy comedic bed (plucky, game-like). Measured level is about **5–7 dB under the voice** (gap level ≈ −20 to −24 dBFS vs −17 dBFS overall).
  - **Hard-cut the music to silence** on the `SILENCE` beat; R1 dropped to −32.7 dB.
  - Bring it back on the twist line.
- **SFX** *(not measured: suggested)*: whoosh on glitch cuts, a deep boom on the impact frame, a bubble pop, a ding on victory, a crowd roar under showdown chants, and a record-scratch or "huh?" sting on the twist reveal.

---

## 10. Originality rules (make it 1 of 1)

- **Never** use the name, logo, UI, fonts or sounds of any real game or platform. The characters are your own blocky avatars; no trademarked marks anywhere in frame.
- **Never** reuse the reference creator's content: their characters (Leo, Nora, Theo), chants ("HUSS", "ALMOST"), or watermark or handle (@pixelatepast).
- Invent **your own two-faction chant pair** with your own melodies, and keep them as your channel's recurring gag (their callback use in R2 is the model).
- Give your channel a **signature detail** that appears in every reel, e.g. a tiny mascot hidden in one shot, your handle on a shop sign, or a recurring narrator line.
- Pick your own team colour pairs per story (e.g. lime vs purple, red vs teal). Keep the contrast as strong as blue/orange.

---

## 11. three.js build (deterministic, frame-accurate)

### 11.1 Stack
- three.js r16x+, `RoundedBoxGeometry` (from `three/examples/jsm/geometries/RoundedBoxGeometry.js`) for **every** body part and prop block.
- Postprocessing: `EffectComposer` → `RenderPass` → N8AO/SSAO → `BokehPass` (close-ups only) → `UnrealBloomPass` → a custom `GradePass` (multiply 0.82, ACES already applied) → a custom `GlitchPass` (RGB split / threshold impact) → `OutputPass`.
- Captions and overlays go in a separate 2D canvas (1080×1920), composited **after** the grade so they keep full brightness.
- Output: 1080×1920, **30 fps** (both refs are 30 fps). Duration = VO length + 0.3 s.

### 11.2 Deterministic render
- `renderFrame(i)` sets `t = i/30` and evaluates every animation from `film.json` as a pure function of `t`. Use no `Date.now()` and no un-seeded `Math.random()`; use a seeded PRNG (mulberry32) for crowds and camera shake.
- Export with Puppeteer: for each frame, call `renderFrame(i)` and save a PNG of the canvas. Then:
  `ffmpeg -framerate 30 -i f_%05d.png -i mix.wav -c:v libx264 -pix_fmt yuv420p -crf 17 -c:a aac -b:a 192k -shortest out.mp4`.

### 11.3 Character factory
```js
makeAvatar({ shirt:'#1D79D9', pants:'#22262E', shoes:'#1D79D9', skin:'#D6C8B8',
             hair:'spiky'|'flat'|'bun'|'cap', top:'hoodie'|'jacket'|'uniform'|'coat',
             face:'smile', scale:1 })
// returns { root, head, torso, armL, armR, legL, legR, setFace(name), pose(name, t) }
```
- Pivots: arms at the shoulder top, legs at the hip. The head is a child of the torso so it inherits the body bob.
- Clothing details (hoodie strings, pocket, jacket stripe, badge) are thin planes or boxes on the torso front.
- The knit normal map is generated once in a canvas (vertical sine ribs plus noise) and shared.

### 11.4 Shot system
Each shot in `film.json` names a shot code from §7. The code gives default camera rig, fov, lighting preset, DOF on/off and shake. Shots may override `from`/`to` camera positions and `lookAt`.

---

## 12. film.json schema (example excerpt)
```json
{
  "fps": 30, "size": [1080, 1920], "format": "A_FEUD", "grade": 0.82,
  "teams": { "A": {"name":"ZIP", "color":"#7A3FF0", "chant":"ZIP! ZIP!", "chantColor":"#B48CFF"},
             "B": {"name":"ZAP", "color":"#3FBF4A", "chant":"ZAAAP-A-ZAP!", "chantColor":"#7CF08A"} },
  "cast": { "hero": {"team":"A","hair":"spiky","top":"hoodie"},
            "friend": {"team":"B","hair":"flat","top":"jacket"},
            "dad": {"team":"A","hair":"cap","top":"uniform"} },
  "shots": [
    {"t":[0.0,2.1], "code":"HOME_WIDE", "set":"town_road", "light":"DAY", "crowd":{"A":6,"B":6}},
    {"t":[2.1,3.1], "code":"CHANT_MCU", "who":"crowdA_1", "pose":"chant_pump", "face":"angry_shout", "caption":"chant:A"},
    {"t":[3.1,4.2], "code":"CHANT_MCU", "who":"crowdB_1", "pose":"chant_pump", "face":"angry_shout", "caption":"chant:B"},
    {"t":[35.6,36.4], "code":"HOME_WIDE", "music":"cut", "caption":"Silence."},
    {"t":[36.4,40.4], "code":"TWIST_ECU", "who":"dad", "faces":[[36.4,"stern"],[38.0,"o_mouth"],[40.0,"smile"]], "caption":"chant:B?"}
  ],
  "overlays": [ {"type":"cta_card", "t":[40.4,44.6]} ],
  "audio": { "vo":"vo.mp3", "music":"bed.mp3", "musicGainDb":-6, "sfx":[{"t":2.1,"file":"chantA.wav"}] },
  "words": "<word timestamps from Whisper>"
}
```

---

## 13. QA checklist (render stills at these points and compare side by side with the refs)

1. Frame 0: is it `HOME_WIDE` with the sign, both sides visible, and caption "In this" with "this" yellow? (compare ref 01)
2. Does the hook line finish by ≤ 2.2 s, and does a chant drop or world switch land by ≤ 5.0 s?
3. Are cube edges visibly bevelled with a soft highlight, and is there a knit weave on the clothes in close-ups? (refs 07, 08, 36)
4. Are the shadows soft and directional, with AO in the head/torso crease?
5. Is the 3D layer dimmed (brightest 3D pixels ≈ 175–215) while caption white is 255?
6. Caption box: centre at 69% height, 1–3 words, yellow current word, no animation?
7. Are chant captions all caps in the team colour, with arms pumping on each syllable?
8. Is the average shot ≈ 2–2.5 s, with no shot > 4.5 s except the CTA?
9. Does the music cut to silence on the SILENCE beat?
10. Does the twist start by 82% of runtime, end on a face or CTA, and leave the joke unexplained?
11. Are there no real logos or brand names, and none of the reference creator's names or chants?
12. Is the output 1080×1920 at 30 fps, with audio in sync (check 3 random word onsets against caption swaps, within ±1 frame)?

---

## 14. Common mistakes (Gemini, avoid these)
- Hard-edged `BoxGeometry` and flat `MeshBasicMaterial`. It looks like a cheap voxel game, not a soft toy render. **Always rounded boxes, Standard material, AO and soft shadows.**
- Animating faces with in-between morphs. Faces are **decal swaps**.
- Elbows, knees or fingers. These characters are rigid blocks.
- Slow narration or long pauses. Keep ~3.6 words/s.
- Explaining the twist, or adding a moral. End on the question or face.
- Caption pop/bounce animations or big MrBeast-style captions. These captions are **small, boxed, static, karaoke-yellow**.
- Dimming the captions with the grade. Grade the 3D only.
- Fast camera whips. Camera moves are slow; the pace comes from cuts and chants.
- Copying the reference reels' names, chants or jokes. Copy the **devices** in §2.2, not the content.

---

## 15. Reference stills (`refs/`, 1080×1920, frame-grabbed from the two reels)
| File | Shows / teaches |
|---|---|
| 01_r1_hook_two_sides_wide | `HOME_WIDE` hook: road → sign, paint splats, team stalls, caption with karaoke yellow |
| 02_r1_chant_side_a_closeup | `CHANT_MCU`: low angle, arms overhead, angry face, cyan chant caption |
| 03_r1_chant_side_b_closeup | Same, other team, orange chant caption, faction shop sign ("ALMOST FOODS") |
| 04_r1_faceoff_two_shot | `FACEOFF_2SHOT`: rivals at frame edges, sign centred |
| 05_r1_third_gag_dogs_fence | `LOW_GAG`: blocky dogs on each side of a fence (the absurd third item) |
| 06_r1_night_sign_repaint | `NIGHT_SIGN`: crossed-out sign text, NIGHT lighting |
| 07_r1_hero_intro_closeup | `INTRO_CU`: smile decal, knit hoodie texture, DOF background |
| 08_r1_heroine_intro_closeup | `INTRO_CU`: grin decal, jacket stripe, headphones prop |
| 09_r1_secret_bridge_goldenhour | `SECRET_SPOT`: brick underpass, crayon drawings, GOLDEN light |
| 10_r1_dad_stern_fullbody | `AUTHORITY_FULL`: police-cap dad, stern face |
| 11_r1_dad_shouting_lowangle | Chant ×3 caption, low-angle shout |
| 12_r1_dragged_away | Drag-away action |
| 13_r1_armies_march | `ARMIES_MARCH`: instanced crowds, grass field, light path |
| 14_r1_crowd_chant_arms_up | `CROWD_CHANT` |
| 15_r1_held_hands_climax | `HEROES_CENTRE`: hands joined |
| 16_r1_sign_changed_magic_ground | `SIGN_CHANGE`: "X - Y" sign, two-colour ground glow |
| 17_r1_silence_wide | `SILENCE` beat: still wide, crowd frozen |
| 18_r1_dad_neutral_face | `TWIST_ECU` start: flat mouth |
| 19_r1_dad_o_mouth_twist | Twist: "o" mouth, the other team's chant as a question |
| 20_r1_cta_comment_card | CTA card layout (top), crowd cheering |
| 21_r2_hook_walk_wide | Format B hook: stern couple walking, suburban set |
| 22_r2_stern_two_shot | Deadpan stern faces at a door |
| 23_r2_house_callback_glitch | Channel callback chant + RGB-split glitch cut |
| 24_r2_tunnel_world_wide | `TUNNEL_FPV` world: crimson rings, racer blobs, beams |
| 25_r2_hero_racer_closeup | Hero racer: red ring, determined brows |
| 26_r2_stats_card_hud | Stat card overlay layout and colours |
| 27_r2_countdown_number | Countdown numeral placement |
| 28_r2_impact_frame_bw | Impact frame: threshold B/W + radial speed lines (2 frames) |
| 29_r2_powerup_bubble | Green bubble hazard |
| 30_r2_spiky_hazard | Spiky ball hazard + roll-call caption |
| 31_r2_flash_frame_green | Colour flash frame |
| 32_r2_goal_in_sight | Goal glowing at the tunnel end |
| 33_r2_goal_fills_frame | Goal-swallow transition |
| 34_r2_twist_room_wide | `REVEAL_ROOM`: CLINIC lighting, doctor, blonde baby |
| 35_r2_clipboard_reveal | The one-image twist clue (clipboard text) + shocked doctor |
| 36_r2_final_shock_ecu | Final frame: wide eyes, sweat drop, red emotion word in caption |

Source reels, for the user's reference only (do not copy content):
- https://www.instagram.com/reel/DgOS8YQB3RY/
- https://www.instagram.com/reel/DgHyCOoH---/
