# SKILL FILE: "Slow-Mo Pixel Machine" explainer reels (for Gemini 4 Neon, Task mode)

> **How to use:** in Gemini choose **Task** and **Gemini 4 Neon**, upload this file and all 28 images in `refs/`, then type *"Use this skill file."*
> **Reference reels this style is measured from** (all 1080×1920, 60 fps, 22–32 s, music only, no voice):
> 1. https://www.instagram.com/reel/DgNncIuxUZg/ (How does a drill work?) → `refs/01–10`
> 2. https://www.instagram.com/reel/DfzS5ZmR2eK/ (How does a car engine work?) → `refs/11–17`
> 3. https://www.instagram.com/reel/DgCuODdx5Eb/ (How does an electric toothbrush work?) → `refs/18–23`
> 4. https://www.instagram.com/reel/DfwoEfGxUPw/ (How does a radial engine work?) → `refs/24–28`
>
> The pixel size, tempos, cut and ramp timing, speed ladders and main palettes in this file were measured from those reels with frame and audio analysis. Treat them as hard requirements. Accent colours marked *(approx.)* were sampled by eye.

---

## 0. WHAT THIS FORMAT IS (read this first)

A **20–32 second vertical reel that explains how one machine works**, with **no voice-over**. It is driven by an **upbeat instrumental track (115–130 BPM)** and short pixel-font text. The machine is **real 3D, rendered to look like pixel art** (a low-resolution render, cel shading, dithering, dark outlines, limited palette, upscaled with hard pixels).

**The secret of the format is a time ramp that acts as the video's clock:**
1. It opens at **REAL SPEED**: the machine is a blur, the title asks *"HOW DOES A ___ WORK?"*, and a stat says how fast it is.
2. **"TOO FAST TO SEE"**: the video **dives into slow motion**. The speed badge steps down **one notch per beat** (2× → 4× → 8× … → 1024× slower) while the RPM counter falls.
3. In deep slow-mo, the machine is **taken apart chapter by chapter** (① ② ③ …), and every part is labelled.
4. **Each new chapter starts with "x2 FASTER!" on a downbeat**, so the machine visibly speeds up as the explanation progresses.
5. After "ALL TOGETHER" and a payoff fact, the doublings come **every 2 beats** until **"REAL SPEED"** slams in with a flash.
6. A final stat line, then the last frame **matches the first frame**, so the reel **loops seamlessly**.

The viewer always knows where they are in the video, because the speed HUD is counting back up to reality. Every visual change lands on the music grid.

---

## 1. WORKFLOW (follow these stages in order; WAIT where it says WAIT)

### Stage 1: Pick the machine
On "use this skill file", suggest **10 machines** that fit the format: something that moves **too fast to see**, has **3–5 internal parts** with one clear job each, and a **jaw-dropping speed stat** (RPM, strokes per second, bangs per second). Examples: a jet engine, a sewing machine, a camera shutter, a hard drive, a hair dryer, a blender, a chainsaw, a quartz watch, a turbocharger, a hummingbird wing, a washing-machine drum, a mechanical keyboard switch, a nail gun, a Wankel rotary engine, a projector, a printer head.
For each: `HOW DOES A ___ WORK?` + the stat subline + its 3–5 chapter questions. Also ask: **theme WORKSHOP or SYNTHWAVE** (section 3.6). **WAIT.**

### Stage 2: Research and storyboard (one reply)
Verify the real mechanism and real numbers with sources (RPM, strokes/s, part names, the firing order, a history fact). Then output:
- **A. Fact sheet**: real speed, part list, how each part works (1 line each), one surprising real-world payoff fact, sources.
- **B. Speed ladder**: the real speed value, the max slow-mo factor (pick one so the motion is easy to follow, usually 1/64–1/1024), and the doubling steps back to 1×. Show the **HUD counter value at every step** (counter = real value ÷ slow factor; it must always be mathematically correct).
- **C. Bar-by-bar beat sheet** (template in section 2) at the chosen BPM: for each bar, list the shot, camera move, animation, text on screen, and the HUD state.
- **D. All on-screen text**, in final ALL CAPS, with word counts (see section 6).
- **E. Music:** ask the user to **upload the track** (MP3/WAV, upbeat electronic / chiptune / synthwave / funk-pop, 115–130 BPM, ≥ 35 s). Or say: *"No track? I'll render to a 120 BPM grid; add any 120 BPM trending audio in Instagram, starting at 0:00."* **WAIT.**

### Stage 3: Build and render
1. **Analyse the music:** detect the BPM, the **first downbeat** and the bar lines (librosa `beat_track` + onset strength; check that bar 1 beat 1 is a strong hit). Trim the track so the **first downbeat is at 0.000 s**. Choose a total length of a whole number of bars (12–16 bars).
2. Re-time the beat sheet to the real beat grid (section 2.2), so **every event lands on a beat**.
3. Build the scene (sections 3–5), render (section 8), and QA (section 10).
4. Deliver the MP4, a contact sheet (1 frame per beat), and the beat sheet that was used.

---

## 2. STRUCTURE AND PACING (measured)

### 2.1 Measured facts from the references
- Tempos: **117.5 BPM** (drill, toothbrush) and **129.2 BPM** (car, radial). One beat = 0.51 s / 0.465 s.
- Lengths: 22.4 s (12 bars), 28.0 s (≈14 bars), 32.0 s (≈16 bars).
- **Slow-down dive:** on the drill, the badge changes **every beat**: `REAL SPEED → 2x SLOWER → 4x → 8x → 16x → 32x → 128x → 1024x SLOW` (0.0–4.0 s), while the RPM counter halves each time (15360 → 7680 → … → 15).
- **Chapters:** each lasts **2 bars (8 beats ≈ 4 s)** and starts on a bar downbeat (drill: 4.0 / 8.0 / 12.0 / 16.0 / 18.0 / 20.0 / 22.0 s).
- **Final ramp:** "x2 FASTER!" fires **every 2 beats** (toothbrush: 24.06 / 25.05 / 26.05 / 27.05 / 28.05 s, exactly on the beats), then "REAL SPEED".
- Hard cuts are **rare** (1–6 per reel). Almost everything is **continuous camera movement** inside one 3D scene, with a cut or a flash only on a downbeat.

### 2.2 Beat-sheet template (16 bars; scale down to 12 for short reels)

| Bars | Section | What happens (all on the beat) |
|---|---|---|
| 1 | **HOOK** (real speed) | Establishing shot: the machine in action in context (the drill driving a screw, the car on a sunset road, the plane above the clouds, the brush on the teeth). Title box + stat subline type on at beat 1. Optional pointer label (`THE ENGINE: 9 CYLINDERS IN A STAR`). Everything moving is blurred. |
| 2 | **TOO FAST TO SEE → DIVE** | Banner `TOO FAST TO SEE` (+ `LET'S SLOW IT DOWN`). The camera pushes in toward the mechanism. The speed badge steps slower **every beat** (`SLOWING...`, then `2x`, `4x`, … `1024x SLOW` / `SLOW-MO 1/168`). The RPM counter falls. The blur resolves into crisp parts. |
| 3–4 | **① CHAPTER 1** | Numbered question title (`① WHAT SPINS IT?`). Cutaway or x-ray reveals the part. Labels pop on, one per beat. On bar 4 beat 1 the answer subline appears (`COILS PULL A MAGNET`). |
| 5–6 | **② CHAPTER 2** | Downbeat: **`x2 FASTER!`** (section 4.3). New question (`② WHY GEARS?`). Exploded view or camera move to the next part. Answer subline (`16x STRONGER`). |
| 7–8 | **③ CHAPTER 3** | `x2 FASTER!`. Next part. Show a number or variable changing (`FORCE 1 → 2 → 4 → 6`; the firing order `1-3-4-2` highlights cylinder by cylinder on each beat). |
| 9 | **④ CHAPTER 4** (optional) | `x2 FASTER!`. Last part. |
| 10 | **ALL TOGETHER** | `x2 FASTER!`. The camera pulls back to the **whole machine as an x-ray/cutaway**, with all labels shown together for one bar. |
| 11 | **PAYOFF** | A real-world consequence or fact (`TOO TIGHT? IT SLIPS`; the chocolate cleaned off the teeth; `A NINE LIKE THIS FLEW THE ATLANTIC IN 1927`). |
| 12–13 | **RAMP UP** | `x2 FASTER!` **every 2 beats**, and the motion visibly accelerates each time. The last step is `THROTTLE UP!` / `FLOOR IT!`. |
| 13 b3 | **REAL SPEED** | A white/grey **flash frame** (1–2 frames) plus a red italic **`REAL SPEED`** stamp. The HUD reads the real value. The machine is a blur again. |
| 14 | **STAT LINE** | A two-line punch (`256 TURNS A SECOND`, `4 PISTONS. ONE ROAR.` + `180 BANGS A SECOND`, `STILL FLYING 100 YEARS LATER`). |
| 15–16 | **LOOP BACK** | The camera returns to the **exact opening framing**, and the title box re-types. Optionally a 1-bar follow card (`refs/10`) before the return. The **last frame must match frame 0**. |

**Density rule:** something new must happen **on every beat** (a label, a highlight, a chip lighting up, a camera beat, a counter change, a "BANG!"). Never 2 beats in a row with no change.

---

## 3. THE LOOK: "PIXEL 3D" (exact recipe)

### 3.1 Resolution and pixel grid (measured: 4 px blocks)
- Render the 3D scene at **270 × 480** internal resolution, then upscale **exactly 4×** with **nearest-neighbour** to **1080 × 1920**. Every "pixel" is a crisp 4×4 block. Absolutely **no smoothing, no anti-aliasing, no bilinear filtering** anywhere.
- **All UI and text are drawn on the same 4 px grid**: draw them at 270×480 with bitmap/pixel fonts, or snap to multiples of 4 px at 1080p. Mixing in smooth vector text breaks the style.
- Output at **60 fps**. The 3D animation is smooth (60 fps motion), but every frame is pixel-quantised.

### 3.2 Shading (three.js)
- **Cel/toon shading** with **3–4 light bands** per material (a `MeshToonMaterial` with a 4-step gradient map, or a custom shader). One key light from the top-left and front, a soft fill, and a **1-pixel rim highlight** (lighter tint of the base colour) on edges facing the light.
- **Ordered dithering** (4×4 Bayer matrix, applied at internal resolution) where the bands meet and on large gradients (sky, glass, shadows). It produces the visible checker/dot texture in `refs/03, 13`.
- **Palette quantisation:** after lighting, snap every pixel to the theme palette (section 3.6, ~24–32 colours), using dithering between the two nearest palette colours.
- **Outlines:** a **1-internal-pixel dark outline** (`#0c0b22` workshop / `#0d0a1f` synthwave) around every object silhouette and major part boundary (edge detection on depth + normals at internal resolution). Inner detail lines (gear teeth, coil windings, bolts) are also 1 px.
- **Specular glints:** small 1–2 px white highlights on metal (bolts, shafts, chrome).

### 3.3 Materials and how parts are shown
- **Saturated, toy-like colours** per part, so each part reads as a different thing: yellow housings, red/blue magnets with white `N`/`S` letters, copper/orange coils, silver shafts, gold gears, teal/pink valves, peach engine blocks.
- **X-ray / glass shells:** to see inside, the outer casing turns into **translucent glass** (fill 15–30 % with dithering, a **1 px white or light-blue outline**, and a subtle highlight streak) while the internals stay fully opaque (`refs/07, 21, 22`).
- **Cutaways:** a clean planar section through blocks (the engine block cut in half, showing the pistons, `refs/12`). Cut faces are flat, lighter colour.
- **Exploded views:** parts slide apart along the shaft axis with `easeOutBack` over 1 beat, and stay spaced while explained (`refs/04, 05`).
- **"Stuff" inside chambers** is shown as **pixel particles**: a speckled teal/green fill for the fuel-air mix, an orange/red speckle for combustion, a purple speckle for exhaust (`refs/12–14`). Particles are single internal pixels.

### 3.4 Motion and speed effects
- At **high speed**, spinning parts become **pixel motion smears** (2–4 trailing ghost copies at decreasing opacity, dithered) plus a **thick yellow "speed ring" arc** around propellers and rotors (`refs/24, 28`). Pistons become vertical streaks.
- When the speed changes, the blur **visibly reduces or increases on the beat**. At max slow-mo there is **no blur at all**.
- **Sparks / dust:** single-pixel particles with short lifetimes (orange sparks at contact points, white dust).
- Impact words pop as **pixel stickers**: `BANG!`, `POP!`, `CLICK!`, `LEFT` / `RIGHT` (italic, yellow with a dark outline, scale-pop over 4 frames, `refs/12, 19`).

### 3.5 Backgrounds
- **WORKSHOP theme:** a flat deep navy (`#09112d` → `#110f29`) with a few large soft context shapes (a wooden door with a gold studded frame, a tiled bathroom wall with a curtain, a mouth with teeth) and **soft concentric glow rings** behind the hero (`refs/01, 08`). Sparse star-like white specks.
- **SYNTHWAVE theme:** a **pixel sunset**: banded purple-to-peach sky with dithered transitions, pixel clouds, a big sun with a reflection on the sea, distant road and horizon (`refs/11, 24`). In slow-mo sections the sky darkens to deep indigo (`#0d0b20`–`#261b46`), so the machine pops.
- The background **never competes** with the machine: 30–50 % less saturation than the hero, with no detail at full contrast.

### 3.6 Palettes (measured, 4× downsampled frames)
**WORKSHOP** (drill, toothbrush): navy `#09112d` `#110f29` `#1b1a33` `#2b2a3f` `#4a4c6b` · steel `#697194` `#90a6d1` `#636e91` `#3f496a` · yellow `#fcc121` `#fcdb61` · cream `#fef5dd` `#fbf4e1` · red `#c45244` · peach `#fda66a` `#db9c68` · blue `#5688b3` · ice `#c0d7dc` · HUD green LCD `#8ff0c9` *(approx.)*.
**SYNTHWAVE** (car, radial): indigo `#0a0617` `#0d0b20` `#13102e` `#191337` `#1e1840` `#261b46` `#312353` · lavender `#5a5186` · steel-blue `#5271a2` `#5d82b2` · peach block `#ffd7a8` `#f2c69c` · copper `#c8734b` · cream `#e1d3bd` · teal `#1f5265` · and *(approx.)*: sunset orange `#ff8c42` · pink `#ff6fa0` · title yellow `#ffd23f` · HUD cyan `#5fc8ff` · LED green `#4cd964`. When in doubt, sample the exact colour from the matching `refs/` still.

---

## 4. UI KIT (pixel-perfect, on the 4 px grid)

### 4.1 Top HUD (always visible, about 4 % from the top)
**WORKSHOP variant** (`refs/01`):
- **Left:** a **speed badge**: a rounded yellow plate with dark text (`REAL SPEED`, `2x SLOWER`, `1024x SLOW`) and a small icon tab at its left end (a red tab, or a tooth icon for the toothbrush).
- **Middle:** a **progress meter**: a dark panel with ~12 pixel "screws" or bars rising in height, lit from left to right. One more lights up at each speed step (the meter = current speed).
- **Right:** **`MOTOR RPM` / `STROKES A MINUTE`** label + a **green LCD number box** (`15360`) + a lightning icon tab.
- Under the right block: a small watermark handle (use the user's own handle).

**SYNTHWAVE variant** (`refs/11, 26`):
- **Left:** a cyan-outlined box `▶REAL SPEED` (orange) / `‖SLOW-MO 1/84` (cyan), with a row of 6 small segment pips under it (yellow = progress).
- **Right:** a cyan-outlined box with `57.1 RPM` (number cyan, unit lavender) and a **green segment bar** under the number (fill = speed).
- A circular **speedometer** bottom-right (`KM/H` label, a needle, the number in the centre; `refs/11–17`) on vehicle topics.

### 4.2 Titles and text boxes
- **Hook title:** **WORKSHOP:** a cream plate with a dark 1 px outline and **yellow/black hazard-stripe end caps**, dark chunky pixel-serif caps, the key noun in **red** (`HOW DOES A DRILL WORK?`, `refs/01, 18`). **SYNTHWAVE:** a **black box with a white 1 px outline**, white pixel caps, the key noun in **yellow**, three lines (`HOW DOES A / CAR ENGINE / WORK?`, `refs/11, 24`).
- **Stat subline:** a small banner under the title. Workshop: red plate, cream text (`15,360 RPM: FASTER THAN F1`). Synthwave: a yellow outline box, small caps (`4 PISTONS. 180 BANGS A SECOND.`).
- **Chapter title:** the same banner style + a **red numbered circle badge** (①②③…) overlapping its top-left corner (`refs/03–05, 20, 21`).
- **Answer subline:** a smaller plate under the chapter title, red text on cream (`TIGHTER SPRING = MORE FORCE`) or yellow on black (`FIRE SHOVES THE PISTON`).
- **Type-on:** every text box **appears empty first (1 frame)**, then **types left to right at ~40 characters/s**. Titles complete within 1 beat.
- **Position:** titles are centred horizontally, top band (8–16 % from the top). They never cover the mechanism.

### 4.3 The "x2 FASTER!" event (signature move, exact sequence, `refs/23`)
On the downbeat:
1. Frame 0: the speed badge flashes to a **blank pale-yellow pill** (1–2 frames at 60 fps; drawn for 0.1 s).
2. The badge shows **`x2 FASTER!`** in red with a yellow/white plate and a lightning icon, for ~0.3 s.
3. A **white thin ring arc sweeps** outward around the machine (a 1 px white circle expanding over 0.3 s).
4. A pixel sticker **`x2`** (yellow, italic, dark outline) pops near the machine.
5. The **RPM number doubles**, the meter gains one segment, and the animation speed doubles.
6. After ~0.4 s, a blank white badge frame, then the **new state** (`16x SLOWER`).

### 4.4 Labels and leader lines
- A small **cream (workshop) or black-with-light-outline (synthwave) tag** with pixel caps (`COIL`, `SUN GEAR`, `CRANKSHAFT`, `INTAKE VALVE OPEN`), and a **1 px leader line** with a small square end-dot pointing at the part.
- Labels **pop in one per beat** (scale 0 → 1.15 → 1 over 6 frames). The leader line draws from the part to the tag over 4 frames.
- Labels **track the part in 3D** (project the anchor point to the screen every frame), snapped to the 4 px grid.

### 4.5 Process chips and order chips (synthwave engines, `refs/13, 14, 26`)
- **Stroke chips:** a row of 4 small chips `SUCK · SQUEEZE · BANG · BLOW`. The active one is lit (cyan / yellow / orange / lavender), and the others are dim. The big step title shows the number + word (`1 SUCK` / `FUEL + AIR IN`).
- **Firing-order chips:** numbered squares (`1 3 4 2` or `1 3 5 7 9 2 4 6 8`). The firing cylinder's chip lights **yellow on each beat**, and a matching number tag pops beside that cylinder in 3D.

### 4.6 End elements
- **`REAL SPEED` stamp:** italic red pixel caps with a dark outline, slight tilt, scale slam (`refs/09`).
- **Flash:** a 1–2 frame white/grey full-frame flash when returning to real speed (`refs/16`).
- **Follow card** (optional, 1 bar): a framed sign in the scene (`FOLLOW / FOR MORE / CONTENT LIKE THIS` + a gear logo + the handle, `refs/10`), using **the user's own handle and logo**.

---

## 5. CAMERA AND DIRECTING

- **One continuous 3D world per reel.** Explain by **moving the camera** (dolly in, orbit, crane, push through a casing into the inside) rather than cutting. Hard cuts happen **only on a bar downbeat** and only when changing scale drastically (outside world → engine cutaway).
- **Camera moves are beat-quantised:** start and end on beats, with `easeInOutCubic`. A typical move lasts 1 beat (fast) or 2 beats (normal). Between moves, a **slow drift orbit** (2–4° per bar) keeps it alive.
- **The dive (bar 2):** a continuous push-in from the context shot into the mechanism while the slow-mo ladder steps down. It is the most important move: it must feel like falling into the machine.
- **Chapter moves:** orbit to a 3/4 view of the part. Pop the casing to glass, or explode the parts. Frame the part to fill 50–70 % of the frame width, centred between the title band and the bottom 20 %.
- **ALL TOGETHER:** pull back and rotate the whole x-rayed machine to a hero 3/4 angle.
- **Loop:** the final move must land on **exactly** the opening camera transform and the same animation phase.
- Framing respects the 9:16 safe zones: keep the mechanism out of the top 18 % (HUD + title) and the bottom 15 % (Instagram UI).

---

## 6. WRITING THE ON-SCREEN TEXT

- **ALL CAPS, pixel font, as few words as possible.** Hook title: 4–6 words. Stat subline: ≤ 7 words with a real number. Chapter titles are **questions of 2–4 words** (`WHAT SPINS IT?`, `WHY GEARS?`, `WHAT HOLDS THE BIT?`, `WHAT FEEDS IT?`). Answers are 2–5 words, often an equation or a comparison (`COILS PULL A MAGNET`, `16x STRONGER`, `TIGHTER SPRING = MORE FORCE`, `HOTTER THAN LAVA`).
- **Number everything real:** RPM, bangs per second, degrees, years. Every number must be correct and sourced.
- The **payoff** is a real-world consequence or a history fact. The **closing stat** is a two-beat rhythm: `4 PISTONS. ONE ROAR.` / `9 PISTONS. ONE ROAR.` / `256 TURNS A SECOND`.
- There is never a paragraph, and never more than **2 text boxes on screen** plus labels.

---

## 7. MUSIC AND SOUND

- The **music is the narrator.** Use an upbeat, bright, driving instrumental (chiptune-meets-funk / synthwave / electro-pop) at **115–130 BPM** in 4/4 with a clear kick on every beat. (Tempos measured: 117.5 and 129.2 BPM.)
- Start the music **on a downbeat at frame 0** (no intro silence). The video's last bar must loop musically into its first bar.
- **Sync map:** bar downbeats → chapter changes, `x2 FASTER!` and cuts. Beats → labels, chips, counter steps, slow-mo ladder steps, `BANG!` stickers. Off-beats → small secondary motions (blinks, sparks).
- Optional subtle SFX (−18 dB under the music): a bit-crushed "pip" on each label, a rising chirp on `x2 FASTER!`, a pixel "boom" on `BANG!`, a whoosh on the dive. Don't let the SFX fight the music.

---

## 8. RENDER PIPELINE (deterministic, code-only)

- **three.js** in headless Chromium (Puppeteer/Playwright), `renderFrame(n)` as a pure function of the frame number (seeded randomness, no wall clock). Render target 270×480 → post passes at internal resolution (toon bands → outline → dither + palette quantise → UI layer) → 4× nearest upscale to 1080×1920 → capture the PNG → ffmpeg.
- Encode: `libx264 -crf 16 -preset slow -pix_fmt yuv420p -r 60`, AAC 192k, `+faststart`. Length = whole bars of the trimmed track.
- All time is in **beats**: `beat = (t − t0) × BPM / 60`. Every event in the beat sheet is specified in bars.beats (e.g. `5.1` = bar 5, beat 1), and the renderer converts beats to frames using the detected grid (not a nominal tempo), so nothing drifts.
- Mechanism animation is driven by **one machine-time variable**: `machineTime += dt × speedFactor`, where `speedFactor` = 1/slow-mo (stepped on beats). Gears and pistons are kinematically linked to `machineTime`, so the doublings are physically true.

---

## 9. ORIGINALITY (1 of 1)

- Use the **user's own handle, logo and follow card**. Never reproduce the reference creator's handle, watermark or engine-plate text.
- Model every machine fresh in code. Do not trace or copy the reference renders.
- House touch to add: the HUD meter is styled after the machine (screws for a drill, teeth for a brush, cylinders for an engine), like the references, but with **our own icon set**.

---

## 10. QA (check your own render, fix and re-render on any fail)

Export a contact sheet (1 frame per beat) and a 4× zoom crop, then check:
- [ ] The pixel grid is exactly 4 px everywhere (3D, text, UI); no soft or anti-aliased edges.
- [ ] Toon bands + Bayer dithering + palette are visible, and 1 px dark outlines are on all silhouettes.
- [ ] The video opens at REAL SPEED with the title within beat 1, and the dive steps one notch per beat.
- [ ] Every chapter starts on a downbeat with `x2 FASTER!` (section 4.3 sequence complete).
- [ ] The HUD numbers are mathematically consistent at every step (real ÷ slow factor).
- [ ] Something changes on every beat; there are no dead beats.
- [ ] Labels track their parts, never overlap each other or the title, and sit inside the safe zones.
- [ ] Final ramp every 2 beats → flash + `REAL SPEED` → stat line → loop; **the last frame matches frame 0**.
- [ ] Facts and numbers are verified, and the text is ≤ the word limits.
- [ ] Audio starts on a downbeat, ends on a bar line, and loops cleanly.

---

## 11. COMMON MISTAKES (do NOT do these)

- ❌ A smooth, anti-aliased 3D render with a "pixel" filter slapped on top (it must be rendered small and upscaled with nearest-neighbour; UI on the same grid).
- ❌ A mosaic/blur pixelation of a realistic render. (Use clean toon shading + a palette + dithering + outlines.)
- ❌ Events off the beat; chapters that don't start on downbeats; a constant playback speed.
- ❌ Voice-over, long sentences, or subtitles.
- ❌ Fake HUD numbers that don't follow the doubling maths.
- ❌ A static camera, or lots of hard cuts.
- ❌ A non-looping ending.
- ❌ A cluttered background stealing contrast from the machine.

---

## 12. REFERENCE STILLS (`refs/`)

| File | What to learn from it |
|---|---|
| `01_r1_drill_hook_title` | Workshop hook: hazard-stripe title, red keyword, red stat subline, HUD (badge + meter + RPM LCD), drill in context, glow rings |
| `02_r1_drill_too_fast_to_see` | Dive: `TOO FAST TO SEE`, push-in on the spinning bit, the speed badge stepping down |
| `03_r1_drill_ch1_magnets_labels` | ① chapter: casing cut open, red/blue magnets with N/S, labels with leader lines, dithering texture |
| `04_r1_drill_ch2_gears_exploded` | ② exploded planetary gears, `SUN GEAR` / `PLANETS` labels |
| `05_r1_drill_ch3_clutch_numbers` | ③ clutch ring numbers, spring, `FORCE` meter changing per beat |
| `06_r1_drill_all_together` | ALL TOGETHER: the whole drill, internals exposed |
| `07_r1_drill_xray_battery` | Glass x-ray casing with wiring, cells, `BATTERY` / `TRIGGER` / `CHIP` labels |
| `08_r1_drill_too_tight_payoff` | Payoff: `TOO TIGHT? IT SLIPS`, sparks, the force readout |
| `09_r1_drill_real_speed_stamp` | Red italic `REAL SPEED` stamp, motion returning |
| `10_r1_drill_follow_card` | Closing stat `256 TURNS A SECOND` + in-world follow sign (use your own) |
| `11_r2_car_hook_title` | Synthwave hook: pixel sunset, black-box title with a yellow keyword, a pointer label, the speedometer |
| `12_r2_car_cutaway_bang` | Engine-block cutaway, combustion speckle colours, chapter text box |
| `13_r2_car_4stroke_squeeze` | Single-cylinder diagram, `1 SUCK` step title, stroke chips row, valve label |
| `14_r2_car_firing_order` | Firing-order chips with the active cylinder highlighted |
| `15_r2_car_timing_belt_3d` | 3/4 orbit of the block, a belt label, `x2` HUD state |
| `16_r2_car_flash_real_speed` | `FLOOR IT!` final step: chips all lit, heavy motion streaks |
| `17_r2_car_one_roar` | Real-speed blur state of the engine (smears on the pistons) |
| `18_r3_toothbrush_hook_title` | Workshop hook variant: the red-white candy-stripe title plate, a tooth HUD icon, `STROKES A MINUTE` |
| `19_r3_toothbrush_left_right` | Motion explained with `LEFT` / `RIGHT` stickers and a pixel arc indicator |
| `20_r3_toothbrush_lever_wheel` | ① mechanism through a glass casing, `WHEEL` / `LEVER` labels |
| `21_r3_toothbrush_motor` | ② `INSIDE THE MOTOR`: magnets and coils, labels |
| `22_r3_toothbrush_all_together` | ALL TOGETHER x-ray with stacked labels |
| `23_r3_toothbrush_x2_faster_gauge` | **`x2 FASTER!` badge**, the in-scene gauge card, an `x2` sticker, a ring arc, a payoff gag (chocolate on the teeth) |
| `24_r4_radial_hook_propeller` | Synthwave sky, a propeller blur with a yellow speed ring, a pointer label |
| `25_r4_radial_bang` | Front view of the radial during the dive (the speed dropping, blur resolving) |
| `26_r4_radial_firing_order` | Firing order `1 3 5 7 9 2 4 6 8` chips + a star path drawn across the cylinders |
| `27_r4_radial_x2_history_fact` | `x2` + history payoff text, motion smears returning |
| `28_r4_radial_still_flying` | The closing stat typing on (`STILL FLYING…`) back in the opening world, for the loop |
