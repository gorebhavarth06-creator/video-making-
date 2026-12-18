# INK STORY SHORTS: complete replication guide (for Antigravity / Gemini)

**What this file is.** The single source of truth for producing vertical story shorts that match the reference channel 1:1 in style, camera and pacing, with our own stories and characters. It was written after a full day of building, failing and fixing with the user. Every rule here exists because something went wrong without it.

**Read it top to bottom before touching anything.** §1–§4 say what to make. §5–§12 say how. §13 lists every failure we hit and the fix. §14 is the QC gate that must pass before money is spent.

**Status (2026-11-30).** The user approved the market test (`antigravity_kit/06_APPROVED_example_M01/M01_final_1080p_APPROVED_by_user.mp4`) as "much much better… everything else is on point". Its one flaw, a top-down section with no keyframe that leaked the previs, is exactly what §14 now prevents.

**The older file `INK_STORY_SHORTS_PIPELINE.md` is SUPERSEDED where it conflicts with this one.** It is still right on the measured pacing, the script formula, the caption spec and the move library. It is WRONG on:
- the art style of environments ("flat gouache 3D world");
- the Seedance input setup (first frame + video ref);
- the image model.

---

## 0. The rules that are never broken

1. **Look at the source videos before you design anything** (§2). We lost hours building the wrong style from text descriptions.
2. **Environments are FLAT 2D ligne-claire animation art,** not rendered 3D and not painted 3D. The 3D feeling comes ONLY from the camera: perspective, parallax, depth of field.
3. **Every camera setup AND every camera move gets an approved styled keyframe** (`tools/keyplan.mjs`). Any stretch Seedance has to invent without a keyframe copies the grey previs.
4. **Every draft goes through `tools/leakcheck.py` before any 1080p spend.** The 1080p finish only sharpens a draft; it never fixes a leak.
5. **One locked character sheet per character goes into every keyframe and every Seedance run.** Otherwise the body size drifts between shots.
6. **The previs is a camera guide, not an animation.** Seedance does the acting: hands, picking things up, walking weight. The prompt must say so (§10).
7. **Every person in frame is a drawn human** with a face, hair or hat, and clothes. Never silhouettes, never capsules.
8. **The camera never sits still for long and never behaves like a flat zoom.**
   - It travels: orbits, cranes, retreats ahead of the walker, swings over and down.
   - About 5 setups per 10 s; every move lasts 0.8–1.2 s.
   - Foreground objects or people pass close to the lens.
9. **No text in generated images or video, ever.** Captions are added in the edit.
10. **Don't copy the reference channel's characters, stories, names or titles.** Copy the style, camera, pacing and caption treatment only.

---

## 1. The tools and accounts (what we use, and what does NOT work)

| Job | Use | Notes |
|---|---|---|
| Keyframes (styled stills) | **GPT Image 2.6 Flare** on kie.ai, model `gpt-image-2-6/flare-image-to-image` | The user chose it over Nano Banana Pro after a side-by-side (`06_APPROVED_example_M01/model_compare_…png`). Use 2K, quality `high`, aspect 9:16, about 15 credits each. |
| Character sheets | **Nano Banana Pro** (`nano-banana-pro`, 16:9, 2K) or GPT Flare | The porter sheet was made with Nano Banana Pro from approved frames. |
| Video | **Seedance 2.5** on kie.ai, model `bytedance/seedance-2-5`, `omni_reference_task_type: "reference"` | Draft at 480p first (`draft: true`), then finish to 1080p. |
| 1080p finish | `bytedance/seedance-2-5-draft` with `draft_task_id` | Draft ids are valid 7 days. |
| Narrator voice and SFX | **ElevenLabs** TTS (`eleven_multilingual_v2`) and Sound Effects | Key in `D:\B-Documents\claude brain\video-creator\.env` (`ELEVENLABS_API_KEY`). |
| Word timings | faster-whisper `small.en` | `pilot/T01/audio/words.py` |
| Previs | three.js r170 + headless Chrome (puppeteer-core) | `previs/` (§8) |
| Edit, captions, mix | ffmpeg via `tools/finish.py` | Poppins Bold is in `tools/fonts/`. |

**Keys.**
- kie.ai: `KIE_API_KEY` in `D:\B-Documents\claude brain\ink-story-shorts\.env`. Never print it.
- ElevenLabs: see the table above.

**Dead ends (don't retry them):**
- **Midjourney via kie.ai** (`/api/v1/mj/generate`): every task was accepted, then failed with `successFlag 3` and no error, on v7, 8 and 8.1 at every speed. kie's MJ docs are offline (404).
- **The ElevenLabs Image & Video API** (`/v1/flows/*`, `/v1/assets`) returns `402 paid_plan_required`: it needs the Pro plan. TTS and SFX work on the current plan.
- **ElevenLabs `mp3_44100_192`** returns 403 (needs Creator tier). Use `mp3_44100_128`.
- **ElevenLabs concurrency:** at most 4 requests at once (429 otherwise). Generate SFX one at a time.
- **SimpliGen MCP:** the local app was not running ("fetch failed"). It isn't needed.

**kie.ai API facts** (from the docs and tested):
- **Create:** `POST https://api.kie.ai/api/v1/jobs/createTask`, body `{model, input}`, header `Authorization: Bearer <key>`. HTTP is always 200; check the body's `code`.
- **Poll:** `GET /api/v1/jobs/recordInfo?taskId=…`. `state` is waiting, queuing, generating, success or fail. On success, `resultJson` (a JSON string) holds `resultUrls`.
- **Upload local files:** `POST https://kieai.redpandaai.co/api/file-stream-upload` as multipart (`file`, `uploadPath`, `fileName`). It returns `data.downloadUrl`, which lives 24 h.
- **Credits:** `GET /api/v1/chat/credit`.
- **Seedance 2.5 limits:** up to 30 reference images and 10 reference videos; reference video 2–30 s at 480p/720p. Duration 4–30 s.
- **IMPORTANT:** `first_frame_url` / `last_frame_url` cannot be combined with any `reference_*` input. We therefore use reference mode only.
- **`omni_reference_task_type: "edit"`** requires `aspect_ratio: "adaptive"` and `duration: -1`. We tested it and it still leaks, so don't use it.
- **The client** `tools/kie.mjs` does all of this: `node tools/kie.mjs run job1.json job2.json …`. In a job file, any string `"file:<relative path>"` is uploaded automatically. Outputs are saved next to the job, with a `.task.json` record.

**Costs (measured):**

| Item | Credits |
|---|---|
| GPT Flare 2K image | about 15 |
| Nano Banana Pro 2K image | 18 |
| Seedance 2.5 480p draft, 10 s, with a 10 s reference video | 340 |
| Seedance 2.5 480p draft, 8 s | 272 |
| 1080p finish of a 10 s draft | **1,900** |
| A 90 s short at 1080p | ≈ 9 takes × (340 + 1,900) ≈ 20,000, plus keyframes ≈ 1,500 |

So drafts must be judged hard before finishing.

---

## 2. The references: what to look at (mandatory)

**Source shorts** (watch all three in full, at least twice, before designing):

| # | Link | Local copy (downloaded at max resolution) | Runtime | Notes |
|---|---|---|---|---|
| v1 | https://youtube.com/shorts/TeyquR714aM | `refs/videos/TeyquR714aM.mp4` | 105.6 s | Western revenge story. 4K source: use it for close crops. |
| v2 | https://youtube.com/shorts/J7AQB3W_VWY | `refs/videos/J7AQB3W_VWY.mp4` | 90.6 s | Sultan and dogs fable. 4K, blue-moon palette. |
| v3 | https://youtube.com/shorts/4dQZZ1sYVwY | `refs/videos/4dQZZ1sYVwY.mp4` | 85.4 s | School and sea heroism story. 1080p. |

**Reference folder:** `D:\B-Documents\claude brain\ink-story-shorts\antigravity_kit\`

| Folder | What it is | How to use it |
|---|---|---|
| `01_reference_videos_contact_sheets/` | One frame every 2 s of each source short, with timestamps | Overall look, shot variety and pacing at a glance |
| `02_style_environments/` E1–E8 | Caption-free crops of environments from the sources | **Style references for every keyframe.** This is what the backgrounds must look like. |
| `03_style_characters/` | Caption-free character frames (S1–S9) and face close-ups | The character drawing language: ink lines, hatching, pink skin, blush, freckles |
| `04_camera_move_strips/` M01–M16 | Six-frame strips of each signature camera move, with timestamps | The camera grammar (§6) |
| `05_reference_stills_all/` | 65 full stills (captions burned in) | Study only, never upload (captions) |
| `06_APPROVED_example_M01/` | Our approved test: final video, previs, character sheet, keyframes, the in-between keyframe, take.json, the exact Seedance prompt | **The target quality bar.** Match or beat this. |
| `07_FAILURES_do_not_copy/` F01–F10 | Every wrong turn we took, labelled | What NOT to produce (§13) |
| `08_prompt_blocks/` | The exact prompt text blocks for keyframes | Paste verbatim (§9) |

**How to study them** (this is how we finally got it right):
1. Make a 0.5 fps contact sheet of each video and look at the whole thing.
2. Crop **native-resolution 1080×1080 regions of backgrounds only** (walls, floors, sky, crowds) from the 4K files. Look at the surfaces up close.

   `ffmpeg -ss 52 -i J7AQB3W_VWY.mp4 -frames:v 1 -vf "crop=1080:1080:540:0" crop.png`
3. Only then write style prompts.

---

## 3. The style, exactly

### 3.1 Environments: what the 4K crops actually show

- **Flat colour fills:** one base tone per surface plus at most one hard-edged shadow tone. No airbrush gradients, no rendered shading, no painterly brushwork.
- **Clean black ink outlines** on every object: buildings, stalls, crates, doors, fences.
- **Sparse texture from ink marks only:** dry-brush streaks for wood grain (v3 door: `02_style_environments/E2`), thin broken lines for brick and stone joints (v2 walls: E6), and small specks.
- **Light and shadow are flat graphic shapes:** big hard-edged **cobalt-blue shadow blocks** lying across **salmon or peach sunlit ground**, and sun patches as flat pale polygons (v3 classroom: E4).
- **The sky is almost flat,** with a very subtle gradient and a soft glowing sun or moon disc. A little bloom is allowed.
- **Fine colour grain over everything,** like a risograph print.
- **Simple, uncluttered compositions** that read as film stills: a few big shapes and one clear subject.
- **Crowds are simplified caricature people** (v2 arena: E1). Busy but graphic, never a detailed picture book.
- **Depth comes ONLY from the camera:**
  - real perspective;
  - parallax while moving;
  - backgrounds going soft and hazy on close shots (v1 farm: E5; v3 beach).

### 3.2 Characters

- **Bold black variable-weight contour lines** with tapered, slightly wobbly ends; flat fills.
- **Short parallel ink hatch strokes** for wrinkles, stubble and arm hair. Stippled freckles.
- **Round rosy cheek blush.** All skin is warm pink, from `#E07E8C` to `#E8A0A8`.
- **Caricature mass:** huge barrel torsos, bull necks, small or giant heads, sausage fingers, big noses and moustaches. Faces are heavy-lidded and deadpan.
- **Eyes:** tiny black dots under heavy lids, or pale lilac whites when shocked.
- **They receive the scene's light** as flat shapes: a lighter flat area on the lit side and a cobalt shadow shape on the other.

### 3.3 Palette and grade

- **Shadows:** cobalt and indigo (`#30466F`, `#384B76`, `#174F90`).
- **Light:** salmon, peach and pink (`#DE9F8C`, `#EABEA4`).
- **Accents:** mustard `#D2AA36` and teal `#456CAF`.
- **Grade:** median luma 0.36–0.42, mean saturation 0.45–0.52. Never crushed black, except night interiors.

### 3.4 The three wrong styles we built first (don't repeat them)

These are shown in `07_FAILURES_do_not_copy`.
- **F01, "rendered 3D world":** physically lit water, specular highlights, realistic waves. Too 3D. Only the character looked right.
- **F02/F03, "painted 3D" (Arcane/Klaus look):** brush texture on sculpted 3D forms. Wrong. The user said it "doesn't even look like our style".
- **F05, "picture book":** the right flat style but cluttered with detail, plus a character whose body changed size between shots.

---

## 4. The story, script, voice and captions (unchanged from the measured analysis)

### 4.1 Format and pacing (measured on the three sources)

| Metric | Target |
|---|---|
| Runtime | 85–105 s |
| Format | 1080×1920, 24 fps |
| Words | 230–285 |
| Speech rate | 2.7 words/s (≈ 163 wpm) |
| Pauses | one > 0.35 s per sentence |
| New camera framing | every 1.3–1.8 s (median) |
| Hard cuts | 6–14 per short (≈ one per generated take) |
| Camera transition length | 9–14 frames |
| Nearly-still frames | 21–33% (holds on faces during key lines) |
| Loudness | −16 LUFS; bed 7–9 dB under the voice |

### 4.2 Script formula

1. **Cold open, 0–4 s:** one present-tense sentence of 14 words or fewer, on the most extreme moment.
2. **Stakes, 4–15 s:** 2–3 short lines with concrete numbers.
3. **First in-character quote** at 10–25 s.
4. **The counter-intuitive choice.**
5. **Process and escalation:** short declaratives, time jumps ("Years later"), counters, and one beat of irony.
6. **Climax:** fragments of 2–5 words.
7. **Twist or payoff in the last 8–15 s** that re-reads the title. No call to action.

**Sentence rules:**
- Present tense always.
- About 6–7 words per sentence (16 at most), one idea per sentence. Each sentence is one camera beat.
- No adjectives like "heroic".
- 4–6 dialogue lines of 10 words or fewer, spoken in character voices.

**Title:** a paradox question plus one emoji.

**Stories:**
- True history, outlaw legends or fables, fact-checked against 2+ sources (keep a `sources.md`).
- Show threat, not gore. No harm to children on screen.

### 4.3 Voice

**Narrator:** ElevenLabs voice **"Brian – Deep, Resonant and Comforting"** (`nPczCjzI2devNBz1zQrb`). We measured its median f0 at 111 Hz, against the references' 110–117 Hz.
- Model `eleven_multilingual_v2`.
- Settings: `stability 0.6, similarity_boost 0.8, style 0.15, use_speaker_boost true, speed 0.95`.
- Output `mp3_44100_128`.
- **Rejected alternative:** "Adam – Distinct, Deep" (`bfGb7JTLUnZebZRiFYyq`, 96 Hz) is too deep.

**Dialogue:** separate TTS voices per character, at the same loudness as the narrator.

**Timing:** force-align with faster-whisper to get word timings. If the narration must land on exact beats, cut it at its silences and place each sentence at its beat time (see the `adelay` approach in the T01 pilot, `pilot/T01/audio/`).

### 4.4 Captions (`tools/finish.py` already does this)

| Property | Value |
|---|---|
| Font | Poppins Bold, 80 px |
| Colour | fill `#DCA906`, 6 px black `#0B0B0B` stroke, soft shadow 3 px at 40% black |
| Position | centred at y = 1540 (80% of frame height), one line |
| Chunks | 1–4 words, 22 characters or fewer, split at phrase breaks; never split an article from its noun |
| Timing | appears on its first word's start minus 1 frame, with a 3-frame fade; no bounce; stays until the next chunk |
| Faces | the caption must never cover a face (faces live in the upper two thirds) |

---

## 5. Production pipeline (overview)

```
 1 Story + fact check                       -> sources.md
 2 Script (formula §4.2)                     -> script.md
 3 Narrator VO + dialogue + word timings     -> vo.wav, words.json
 4 Take plan: split into takes of 6-12 s     -> one folder per take: take.json (§7)
 5 Character sheets (one per character)      -> char_<name>.png   (LOCKED after approval)
 6 Location style anchor (one per location)  -> one approved wide keyframe per location
 7 three.js previs per take (§8)             -> previs_<ID>.mp4, previs_<ID>_720.mp4, frames/
 8 Keyframe plan + generation + QC (§9, §14) -> keys/keyplan.json, all slots APPROVED
 9 Seedance 2.5 480p draft x2 per take (§10) -> drafts
10 Draft QC: leakcheck + slot check (§14)    -> PASS, or fix and redo 8-9
11 1080p finish of the passing draft (§11)   -> take_1080.mp4
12 Edit: assemble, joins, captions, SFX, mix (§12) -> final.mp4
```

**Folder layout** (copy the pilot):

```
pilot/<ID>/take.json
pilot/<ID>/previs/{frames/, previs_<ID>.mp4, previs_<ID>_720.mp4}
pilot/<ID>/keys/<set>/{keyplan.json, mock/, K01_f0003.png …, qc/}
pilot/<ID>/gen/{<ID>_draft_a.json, .mp4 …}
pilot/<ID>/edit/{edit.json, final.mp4}
```

---

## 6. Camera grammar (how the camera must move)

**The principle:**
- A generated take is **one continuous camera travel** through 3–6 compositions. A new framing lands every 1.3–2 s.
- **The camera moves itself between compositions:** orbit, crane, swing, retreat. It does not cut. Hard cuts happen only between takes, on time jumps and on gunshots.

**Why it must feel 3D (user feedback: "a moving picture" is wrong):**
- the camera physically **travels** through the set, not pan, tilt or zoom on a flat image;
- **foreground elements pass close to the lens:** people crossing, lamps, poles, produce;
- the middle distance moves slower and the background barely moves. That speed difference is the 3D.

**The approved market take M01** (`06_APPROVED_example_M01/take_M01.json`) shows the density to aim for:

| Time | Move | Composition |
|---|---|---|
| 0.0–2.2 s | WALK_TO_LENS: camera retreats ahead of the walker at chest height, slower than him | Frontal medium-wide; a shopper crosses right past the lens at about 1 s |
| 2.2–3.4 s | ORBIT 160° round his side (pivot on his chest) | Ends over his shoulder |
| 3.4–4.5 s | Follow (camera locked to him) | Over the shoulder onto his cart, shoppers coming toward us |
| 4.5–5.5 s | CRANE up and over | True top-down, slow roll |
| 6.2–7.2 s | CRANE down and swing round | Low angle just above the oranges, looking up |
| 8.0–8.8 s | PUSH_INTO | Face close-up |

**Move library:** the strips are in `antigravity_kit/04_camera_move_strips`, and the full table is in `INK_STORY_SHORTS_PIPELINE.md` §4.2. The moves are WALK_TO_LENS, ORBIT_PAST_TO_OTS, FLYOVER_TO_SUBJECT, POINT_PULLBACK_WHIP, TILT_DIVE_LUNGE, SMEAR_WHIP_REVEAL, TOPDOWN_SPIN_ROLL, CRANE_OVER_FOLLOW, CORRIDOR_PUSH_INTO, GESTURE_THEN_ARC_TO_PROFILE, TIME_MONTAGE, FACE_PUSH_TO_EXTREME, OTS_POV_FALL, INSERT_TO_CHARGE, BEHIND_CROWD_REVEAL, SLOW_PUSH_HOLD, LOW_HERO_SYMMETRIC and TOPDOWN_GRAPHIC.

**Rules:**
- **Move duration 0.8–1.2 s.** Our 0.4 s push and 1.0 s crane came out as near-cuts (F06).
- **At most 2 big moves per take** (orbit, crane, spin). Fill the rest with retreats, follows and slow pushes.
- **Mix angles in every take:** at least one each of eye level, high or top-down, and low. Top-down at least once per short; an over-the-shoulder or POV 2–4 times per short.
- **Holds (2–4%/s push) go under dialogue and payoff lines.**
- **Composition:** faces in the upper two thirds (the caption band is 76–84% of the height). The subject is centred about 60% of the time. Foreground occlusion in about 30% of shots.
- **Lens:** 24–35 mm for moves, 40–50 mm for faces. A 9:16 close-up must be framed **by width**: the face fills the frame width. Framed by height it is only a nose.

---

## 7. `take.json` (the plan for one take)

Real, approved example:

```json
{
  "id": "M01", "location": "market", "fps": 24, "size": [1080, 1920], "duration": 10.0,
  "light": "GOLDEN_SUN",
  "character_sheet": "keys/porter_sheet.png",
  "style_anchor": "keys/v5/L4.png",
  "actor": { "startX": -6.0, "speed": 1.3, "stopX": -0.3, "walkUntil": 4.4,
             "setStart": 5.0, "setEnd": 5.7, "orangeStart": 7.1, "orangeEnd": 7.8 },
  "beats": [
    { "t": 0.0, "text": "WALK_TO_LENS …", "comp": "frontal medium-wide at chest height …",
      "cam": { "rel": "actor", "pos": [4.6, 1.35, 0.2], "look": [0, 1.4, 0], "lens": 30 },
      "hold": { "drift": [-0.55, 0, -0.15] }, "focus": "look" },
    { "t": 3.4, "text": "ORBIT_PAST_TO_OTS …", "comp": "over-the-shoulder from behind his left shoulder …",
      "move_in": { "type": "ORBIT", "start": 2.2, "dir": -1, "pivot": [0, 1.6, 0], "pivotRel": "actor" },
      "cam": { "rel": "actor", "pos": [-1.4, 2.05, -0.75], "look": [3.0, 1.1, -0.1], "lens": 30 }, "hold": {}, "focus": "far" },
    { "t": 5.5, "text": "CRANE_UP_TO_TOPDOWN …",
      "move_in": { "type": "CRANE", "start": 4.5, "ctrl": [-1.2, 4.6, -0.5] },
      "cam": { "pos": [0.3, 5.6, 0.0], "look": [0.3, 0, 0], "up": [1, 0, 0], "lens": 28 },
      "hold": { "rollDegPerSec": 8, "push": 0.03 } }
  ]
}
```

**Fields:**
- **`beats[].t`:** the time the composition lands, in seconds.
- **`move_in.start`:** when the move into this beat starts. Its length is `t − start`, 0.8–1.2 s.
- **`cam.pos` / `cam.look`:** in metres. `rel: "actor"` makes them offsets from the walking actor's feet, so the camera travels with him.
- **`up`:** needed for straight-down shots.
- **`lens`:** full-frame-equivalent mm on the vertical 36 mm side.
- **`move_in.type`:**
  - `ORBIT`: cylindrical arc around `pivot` (optionally `pivotRel: actor`); `dir` ±1 picks the side.
  - `CRANE`: quadratic bezier through `ctrl`.
  - `PUSH_INTO`: accelerating dolly.
  - `WHIP`: rotation sweep; set `blur: true` for motion blur.
  - `TILT`: straight move aimed at a travelling look target.
- **`hold`:** `push` (fraction per second toward the look point), `drift` (m/s), `rollDegPerSec`, `lensPerSec`.
- **`actor`:** the rough blocking timings. These are only placeholders; Seedance replaces the acting.
- **`character_sheet`, `style_anchor`:** required by the keyframe tools.

**Split takes at:** time jumps, gunshots, location or time-of-day changes. Keep a take at 6–12 s.

---

## 8. The previs (three.js): the camera guide

**Where it lives:** `previs/`. It is plain three.js r170 with no build step: `index.html`, plus `src/main.js`, `camera.js`, `kit.js`, `figures.js` (lighthouse keeper), `porter.js` (market porter), `sets/lighthouse.js` and `sets/market.js`.

**Commands:**

```
cd previs
node capture.mjs pilot/<ID>/take.json                         # full render: frames/, previs_<ID>.mp4 (1080x1920), _720.mp4, beats strip, report.json
node capture.mjs pilot/<ID>/take.json --scale 0.5 --frames 0,60,120   # quick check stills -> previs/stills/
node sheet.mjs ../pilot/<ID>/previs/stills out.png 7 180       # labelled contact sheet
```

`capture.mjs` uses the system Chrome (`C:/Program Files/Google/Chrome/Application/chrome.exe`). Rendering is deterministic: all randomness is seeded.

**What the previs must contain:**
- **The set as real geometry at the right scale:** stalls with awnings, facades, cart, ground lines, and the light from the right direction (sun or moon disc sprite, hard shadows, fog).
- **Characters with readable silhouettes and REAL hands:** palm, fingers and thumb. Props must have handles that sit in the fist.
- **A crowd of walking humans:** legs that stride, arms that swing, skin-coloured heads, hats and baskets. A few "crossers" walk across the camera path close to the lens, timed to cross the frame, for parallax.
- **Nothing abstract where the camera looks:** rounded natural rocks, not faceted blocks; soft foam, not outline rings; real shapes for lenses and props.

**Previs rules learned the hard way:**
- **Tracking moves** (crane, push, tilt) must aim at a **travelling look target**. Interpolating rotations swings through empty frames.
- **Keep crane paths in the subject's plane,** or tall objects tip sideways.
- **Stage hand actions in the frame plane,** out to the side, so arms don't hide the face or the prop.
- **Check stills at every move's 1/3, 1/2 and 2/3 point,** not just at the landings.
- **The previs mp4 sent to Seedance is the 720×1280 version, 24 fps.**

---

## 9. Keyframes: style plus composition per slot

### 9.1 The character sheet (first, once per character)

- **Layout:** flat mid-grey background, 16:9. Front, ¾ and profile full body at the same scale, plus 3–4 head close-ups (deadpan, three-quarter, surprised). No text.
- **Make it from approved frames of the character,** so the body mass and face are fixed (example: `06_APPROVED_example_M01/character_sheet_porter.png`).
- **Iterate** until the user approves it. It then goes into EVERY keyframe and EVERY Seedance run.

### 9.2 The style anchor (once per location)

- **One approved keyframe of the location** in the target look. For M01, keyframe L4 (low angle, market, sun) was used.
- **Before that, make 3 candidate stills** with environment refs E1–E8 plus the character sheet, and get the user's approval.

### 9.3 Slots: which moments need keyframes (mandatory, tool-enforced)

`node tools/keyplan.mjs plan pilot/<ID>/take.json pilot/<ID>/keys/<set>` creates `keyplan.json` and copies the previs frame for each slot into `mock/`. The slot types:
- **LAND:** every beat, 3 frames after it lands.
- **MID:** the midpoint of every move of 0.5 s or more.
- **MID2:** the 1/3 and 2/3 points of moves of 1.0 s or more that turn the view more than 60° or orbit (crane to top-down, orbits).
- **HOLD:** the middle of holds longer than 2.5 s.
- **EVENT:** the midpoint of each actor action, if no slot is near.

M01 needs **12** slots. We first gave Seedance only 5, and the unkeyed crane-to-top-down leaked (F07, F08).

### 9.4 Generating keyframes

For each slot:
1. Write `slot.shot` in `keyplan.json`: 2–4 sentences on exactly what the finished frame shows at that moment. Cover the angle, the character's pose and action, props, crowd and light.
2. Run `node tools/keygen.mjs pilot/<ID>/take.json pilot/<ID>/keys/<set>` (all missing or rejected slots).

Each generation sends GPT Image 2.6 Flare **three images in this order:**
1. the previs mock frame (composition);
2. the look anchor (the nearest approved keyframe, else `style_anchor`);
3. the character sheet.

The prompt is the verbatim blocks from `tools/style/` (copied to `antigravity_kit/08_prompt_blocks/`):

- **head.txt:**

  > Turn the FIRST image (a rough grey 3D mock-up of a film frame) into a finished frame of the same 2D animated film shown in the SECOND image. Keep the mock-up's camera angle, lens, framing, horizon and the positions and sizes of every character, prop, building and person EXACTLY. Copy the second image's drawing style, colours, light and level of detail exactly. The mock-up's shapes are crude placeholders: draw the real characters, hands, props, architecture and people; nothing in the result may look like a grey or plastic 3D mock-up shape. The main character must match the character sheet (THIRD image) exactly: same face, body proportions, hair and clothes.

- **`SHOT: <slot.shot>`**

- **crowd.txt:**

  > PASSERS-BY: every person in the frame is a fully drawn HUMAN in the same caricature style as the main character: individual faces with noses and eyes, pink skin, distinct hair, hats and headscarves, period clothes in varied flat colours, carrying baskets and bags, mid-stride. Never blank silhouettes, never featureless capsule shapes.

- **style.txt:**

  > STYLE: flat 2D animation art in the exact style of the reference images (ligne claire, Moebius-like European illustration). Characters, buildings, stalls, objects and ground are ALL drawn with clean black ink outlines and filled with FLAT colour: one base tone plus at most one hard-edged shadow tone. No soft airbrush gradients, no rendered 3D shading, no painterly brush strokes, no photographic textures. Texture comes only from sparse hand-drawn ink marks: dry-brush streaks for wood grain, thin broken lines for stone and brick joints, small specks and dots. Light and shadow are flat graphic shapes: hard-edged cobalt-blue cast shadows lying across salmon-pink sunlit ground, sunlight as flat pale shapes. The sky is almost flat with a very subtle gradient and a soft glowing sun disc. Distant background slightly soft and hazy (camera depth of field). Fine colour grain over the whole image like a risograph print. Limited palette: cobalt and indigo shadows, salmon, peach and pink light, mustard yellow, teal, cream. Real cinematic camera perspective and depth.
  > CHARACTER LANGUAGE: caricature humans with bold black contour lines, flat fills, short parallel ink hatch strokes for wrinkles, stubble and arm hair, stippled freckles, round rosy cheek blush, all skin a warm pink.

  For night locations, swap the light sentence for the blue-moon version: cobalt and indigo night, a big glowing moon disc, warm lamp and door light as flat shapes (v2 is the reference).

- **`FIX FROM LAST TRY: <slot.fix>`** (only when retrying)

- **tail.txt:**

  > Vertical 9:16 frame. No text, no letters, no signs with writing, no watermark.

Settings: `aspect_ratio 9:16, resolution 2K, quality high`.

**Keyframe gotchas we hit:**
- **A style ref that contains a character gets its character copied in.** For style, use environment crops (E1–E8) or OUR approved frames.
- **Moon or sun refs put a moon into shots that look straight down.** For top-down shots, say "NO sky, NO horizon, NO moon".
- **An old keyframe used as a ref drags its composition along.** The previs mock must be image #1, and the prompt must say to keep its composition.
- **"Next moment" frames** (e.g. a can turned upside down) need the PREVIOUS keyframe of the same shot as the look anchor.
- **Top-down of a tall object:** describe "a tall tower seen from above tapering DOWN to the ground, NOT a round disc or buoy".
- **Close-ups lose body mass.** Say "thick bull neck as wide as his head, shoulders spreading beyond both frame edges" and lock the framing ("do not widen the shot").
- **Placeholder capsule people left in a keyframe survive into the video.** Reject any keyframe with a leftover mock shape.

### 9.5 Approving keyframes

Use the checklist in §14.1. Every slot must be `approved` in `keyplan.json`. Then `node tools/keyplan.mjs check …` must print **PASS**; it also prints the time-ordered reference list for the Seedance prompt.

---

## 10. Seedance 2.5 draft (480p)

Job file (real, approved; put one per variant, `_a` and `_b`):

```json
{ "model": "bytedance/seedance-2-5", "out": "M01_v2_b.mp4",
  "input": {
    "prompt": "<see below>",
    "reference_image_urls": ["file:../keys/<set>/K01_f0003.png", "… every approved slot in time order …", "file:../keys/porter_sheet.png"],
    "reference_video_urls": ["file:../previs/previs_M01_720.mp4"],
    "omni_reference_task_type": "reference", "draft": true, "resolution": "480p",
    "aspect_ratio": "9:16", "duration": 10, "generate_audio": false, "output_format": "mp4" } }
```

Run it with `node tools/kie.mjs run <ID>_draft_a.json <ID>_draft_b.json` (2 variants; about 3–7 min).

**Prompt template.** The approved M01 version is in `06_APPROVED_example_M01/seedance_prompt_M01_v2.txt`. Keep this structure and order:

```
@Video1 is a crude grey 3D mock-up. Use it ONLY for the camera path, camera timing and where the <characters, props, set, passers-by> are in frame. Its figures are rough placeholders with stiff, wrong poses and fake hands: do NOT copy their poses, motion or look. Animate every person yourself with natural, weighty, believable body and hand motion.
@Image1 (<t>s), @Image2 (<t>s), … @ImageN (<t>s) show exactly how the finished film looks at those moments: match their art style, colours, light, characters and composition, and make every frame in between look like them too. @Image<N+1> is <name>'s character sheet: keep his face, <body description>, <hair/moustache> and clothes identical in every frame.

STYLE: a flat 2D animated film in a ligne claire illustration style: flat colour fills, clean black ink outlines, sparse ink hatching, freckles and round rosy blush on pink skin, hard-edged cobalt-blue shadow shapes across salmon sunlit <ground>, a low glowing <sun/moon>, fine print grain. Vertical 9:16, 24 fps.

CAMERA: the camera physically travels through a real 3D <place> the whole time, never a flat zoom or a 2D pan over a picture. Perspective and parallax change continuously: near people and objects slide past fast and close to the lens, the middle distance moves slower, the buildings and sky barely move. Every move is smooth, eased and continuous, with no cuts.

PASSERS-BY: every <shopper/soldier/guest> is a fully drawn human in the same caricature style (faces, hair, hats, headscarves, baskets, varied clothes), walking with a natural stride. Never silhouettes or featureless shapes.

TIMELINE (one continuous take):
0.0-2.2s: <camera move + what the character does, one line per beat, matching take.json>
…

AVOID: any text, letters, signs with writing, subtitles, logos, watermarks; grey mock-up shapes, capsule-shaped or faceless people; plastic 3D CGI look, photorealism; extra fingers, melting hands, objects passing through hands; morphing face; cuts or scene changes.
```

**Why this works:** Seedance takes the camera path and blocking from the video and the look from the keyframes, and invents good acting. In M01 that was the crate swung down with both hands and an orange picked and turned in the fingers, even though the previs only had rigid blobs.

**Don't:**
- **Don't use `first_frame_url`:** it can't be combined with references.
- **Don't use `edit` mode:** it still leaks.
- **Don't add flash or lightning events:** they came out inconsistent.
- **Don't put 3+ characters in close-up in one take.**

---

## 11. Draft QC, then the 1080p finish

1. **Run the gate in §14.2 on both drafts.** Pick the passing one with the better acting.
2. **Finish it:** `{ "model": "bytedance/seedance-2-5-draft", "out": "<ID>_1080.mp4", "input": { "draft_task_id": "<taskId from the draft's .task.json>", "resolution": "1080p", "output_format": "mp4" } }`. This costs 1,900 credits for 10 s and takes about 3 min. It re-renders the SAME motion sharper and does **not** fix leaks: the M01 top-down measured the same leak at 480p and at 1080p (F08).
3. **Run `leakcheck.py` again on the 1080p file.** It must still pass.

---

## 12. Edit and finish

`python -I tools/finish.py <edit.json>` scales to 1080×1920, adds 24 fps grain and burns the captions, mixes the VO, an SFX bed and timed SFX, and masters to −16 LUFS. It prints the loudness.

```json
{ "video": "../gen/M01_v2_b_1080.mp4", "out": "M01_FINAL_1080p.mp4", "duration": 10.0,
  "vo": "../audio/vo_placed.wav", "captions": "../audio/captions.json",
  "bed": {"file": "../audio/sfx/market.mp3", "db": -6},
  "sfx": [ {"file": "../audio/sfx/whoosh.mp3", "t": 2.15, "db": -10},
           {"file": "../audio/sfx/crate.mp3",  "t": 5.6,  "db": -3} ] }
```

- **`captions.json`:** `[{"t": 0.15, "text": "A ship is breaking"}, …]`, built from `words.json` by the chunk rules in §4.4.
- **SFX:** ElevenLabs `POST /v1/sound-generation?output_format=mp3_44100_128` with `{text, duration_seconds, prompt_influence: 0.5}`, generated one at a time. Use:
  - an ambience bed per location;
  - a soft whoosh on every camera move;
  - an SFX on every on-screen event (thumps, picks, doors, shots, dogs).
- **Joins between takes:**
  - a hard cut by default;
  - on gunshots, 1–2 frames of warm flash (`#FFE2B0`, 80%);
  - a smear-whip join: 3 frames of horizontal blur either side plus a +15% exposure flash on the cut frame.
- **Grade check:** match the takes to each other (median luma 0.36–0.42) and lift any darker take.
- **Export:** H.264 High, 1080×1920, 24 fps, CRF 16, AAC 320 kbps.

---

## 13. Everything that went wrong, and the fix (read this twice)

| # | What went wrong | Where you can see it | Root cause | Fix (now a rule) |
|---|---|---|---|---|
| 1 | Environments looked too 3D (rendered water, specular light). "Only the character looks like the style." | F01 | We designed the style from text descriptions, not from looking at the backgrounds | §2: study 4K background crops FIRST. §3.1: environments are flat ligne claire. |
| 2 | Painted-3D (Arcane/Klaus) look: "doesn't even look like our style" | F02, F03 | A second guess, again without looking | Same as #1. Never "painted 3D", never "rendered". |
| 3 | Busy picture-book images; the character's body size changed between shots | F05 | Prompts didn't ask for film-still simplicity, and there was no locked sheet | The "simple, film still, soft background" wording (§3.1), plus a locked character sheet in every keyframe and video (§9.1) |
| 4 | Grey previs showing through during camera moves (crane, push) | F04, F07, F08 | Seedance has nothing to match where no keyframe exists, so it copies the mock-up | Keyframe every move: `keyplan.mjs`, MID/MID2 slots. Leak-detect every draft: `leakcheck.py`. |
| 5 | We assumed the 1080p finish had fixed the top-down leak | F08 | It only looked better in stills; measurement showed the same leak | Always measure (`leakcheck`). The 1080p finish never fixes leaks. |
| 6 | Faceted rocks and outline-ring foam appeared in the video | F04 | The previs shapes were too abstract where visible | Rounded natural previs shapes; nothing abstract on camera (§8) |
| 7 | Placeholder "capsule" shoppers survived into the video | F06 | A leftover mock shape in a keyframe | QC rejects any keyframe with a mock leftover (§14.1) |
| 8 | Passers-by didn't look human | F06 | The previs crowd was capsules, and the prompt didn't demand humans | Walking human previs crowd plus the crowd block in every keyframe and Seedance prompt |
| 9 | The hand holding the oil can looked like a mitten tipping a kettle | F09 | The previs hand was a sphere and the can had no handle | Real fingers and a handle in the previs; stage actions to the side; Seedance does the acting |
| 10 | Seedance copied stiff previs poses | (T01 rounds) | The prompt gave the video equal authority | The prompt demotes the video to camera and positions only (§10) |
| 11 | Camera felt like "a moving picture"; too few angles | first M01 draft | One slow crane and a push | 5 setups per 10 s, a travelling camera, orbits, close foreground crossers (§6) |
| 12 | Camera moves read as cuts | F06 | Moves of 0.4–1.0 s | Moves of 0.8–1.2 s, plus MID keyframes |
| 13 | The moon appeared in a top-down; the keeper appeared in the lamp shot | F10 | Style refs containing a moon or characters | Style refs = environment crops or our own frames; say "no sky" for top-downs |
| 14 | The top-down lighthouse rendered as a floating disc / "eyeball" | T01 keys | An ambiguous mock-up | Describe "tall tower seen from above tapering down…" |
| 15 | The close-up lost the character's bulk | M01 NB_M3 | Close-ups default to normal bodies | Explicit neck and shoulder mass, and locked framing (§9.4) |
| 16 | A wide shot lost its high angle | GPT_M1 | Generated without the previs mock as image #1 | The previs mock is always image #1, with "keep composition EXACTLY" |
| 17 | Lightning was inconsistent across frames | T01 round 3 | A flash event with no keyframe | No flash events; keyframe any light change |
| 18 | The 9:16 close-up showed only the nose | T01 previs | Framed by height | Frame close-ups by width (§6) |
| 19 | The crane swung through empty, tilted sea | T01 previs | Slerped rotations | The camera aims at a travelling look target (§8) |
| 20 | The script contradicted the picture ("beam sweeping" vs "gone dark") | T01 plan | Not cross-checked | Check every beat's picture against its narration line |
| 21 | Midjourney failed; the ElevenLabs image API is blocked; SimpliGen was offline | §1 | Plan and API limits | Use kie.ai GPT Flare + Seedance 2.5 |
| 22 | The Seedance `edit` mode was rejected, then leaked | T01 r3 | Mode constraints | Use `reference` mode only |

---

## 14. The QC gate (must PASS before any Seedance run and before any 1080p spend)

The Claude-side agent is `ink-shot-qc` (`C:\Users\owner\.claude\agents\ink-shot-qc.md`). Antigravity runs the same procedure by hand. Don't skip a step, and don't approve anything you haven't opened at full size.

### 14.1 Before Seedance: keyframe coverage

1. `node tools/keyplan.mjs plan <take.json> <keysDir>`. Never remove slots; add one if a move looks under-covered.
2. Write `slot.shot` for each slot by looking at its `mock/` frame, then run `node tools/keygen.mjs <take.json> <keysDir>`. Open `_review_generated.png` (mock above, keyframe below) and every keyframe at full size.
3. **Approve a keyframe only if ALL of these pass:**
   - [ ] **Composition:** same angle, framing and horizon as its mock; character and props in the same place and scale (within about 10% of frame).
   - [ ] **Style:** flat fills, clean black ink outlines, sparse hatching, print grain, cobalt shadow shapes on salmon light, a simple film-still background. NOT a mock-up, NOT a 3D render, NOT painterly, NOT a busy picture book.
   - [ ] **Character:** identical to the sheet: face, hair or moustache, body MASS, clothes.
   - [ ] **Crowd:** every person is a drawn human with a face. No silhouettes, capsules or blobs.
   - [ ] **Hands and props:** correct fingers; the held object sits in the hand; the action matches `take.json` at that time.
   - [ ] **Continuity with the neighbouring keyframes:** light direction, sun or moon position, palette, set dressing.
   - [ ] **No text, letters, logos or gibberish signs. No leftover mock-up shapes.**
4. Set `status` to `approved`, or set `rejected` with `fix` and regenerate (3 tries max, then escalate to the user).
5. `node tools/keyplan.mjs check <take.json> <keysDir>` must print PASS. Use its list (file + time) for the `@ImageN (t s)` lines in the prompt.

### 14.2 After each draft

1. `python -I tools/leakcheck.py <draft.mp4> <take>/previs/previs_<ID>_720.mp4 --out qc/leak.json --sheet qc/leak.png`.
   - **FAIL on any run of 4+ frames** where the draft copies the mock-up (`mad_rel < 0.62` and `edgecorr > 0.15`).
   - It is calibrated on M01: the unkeyed top-down scored mad_rel 0.47, while properly repainted stretches sit at about 1.0.
2. Extract the draft frame at every slot and tile it next to its keyframe. Make a 4 fps contact sheet of the whole draft.
3. Check every slot with the §14.1 list, plus motion:
   - [ ] moves are continuous travel with no jump cuts;
   - [ ] the foreground moves faster than the background (parallax);
   - [ ] hands stay intact through the actions;
   - [ ] no face morphing;
   - [ ] no text.
4. **PASS only if leakcheck passes AND every slot passes.** Otherwise write a numbered fix list. Each item gives a time, the problem and the fix:
   - add or regenerate a keyframe;
   - lengthen a move;
   - de-abstract a previs prop;
   - add a prompt line.

   Then loop back to §9 or §10. **Never pay for 1080p on a FAIL.**

---

## 15. Quick checklist for a whole short

- [ ] Runtime 85–105 s, 230–285 words, about 2.7 w/s, present tense; cold open ≤ 4 s; the payoff re-reads the title; no call to action.
- [ ] Each take is 6–12 s, one continuous camera travel, about 5 setups per 10 s, moves 0.8–1.2 s, foreground parallax.
- [ ] Per short: at least one top-down, one low hero, and 2–4 over-the-shoulder or POV shots; hard cuts only between takes and on time jumps or gunshots.
- [ ] Character sheets locked; one style anchor per location; every keyplan slot approved; every draft leakcheck PASS before 1080p.
- [ ] Captions: gold `#DCA906` Poppins Bold 80 px, 6 px black stroke, y = 1540, 1–4 words, never over a face.
- [ ] Mix −16 LUFS, the bed 7–9 dB under the VO, a whoosh on every move, an SFX on every on-screen event.
- [ ] No reference-channel characters, names or stories; no text in any generated frame.

---

## 16. File index

| Path | What |
|---|---|
| `ANTIGRAVITY_GUIDE_INK_STORY_SHORTS.md` | This guide |
| `INK_STORY_SHORTS_PIPELINE.md` | The original measured analysis (pacing, script, captions, move table). Superseded on style, inputs and model. |
| `antigravity_kit/` | All references and examples (§2) |
| `refs/videos/` | The three source shorts (full resolution) |
| `refs/style_refs_v2/`, `refs/seedance_style_refs/`, `refs/moves/`, `refs/stills/` | Originals of the kit images |
| `tools/kie.mjs` | kie.ai client (upload, run, poll, download) |
| `tools/keyplan.mjs` | Keyframe slot planner and coverage checker |
| `tools/keygen.mjs` | Keyframe generator (GPT Image 2.6 Flare) |
| `tools/leakcheck.py` | Previs-leak detector |
| `tools/finish.py` | Captions, mix, grain, loudness, export |
| `tools/style/` | Prompt blocks |
| `tools/fonts/Poppins-Bold.ttf` | Caption font (OFL) |
| `previs/` | The three.js previs: `capture.mjs`, `sheet.mjs`, `src/` |
| `pilot/M01/` | The approved market test (all inputs and outputs) |
| `pilot/T01/` | The lighthouse pilot (history of the wrong turns) and `STYLE_NOTES.md` (dated learnings log) |
