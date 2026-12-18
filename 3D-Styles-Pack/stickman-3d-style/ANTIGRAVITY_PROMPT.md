# PROMPT FOR ANTIGRAVITY (Gemini): "Flat Ink Stickmen in a Painted 3D World", a vertical story-short engine in three.js

> Paste everything below the line into Antigravity. Also attach the 21 stills in `refs/`. They are frames from the two reference shorts, and section 0 explains how to use them.

---

## ROLE

You are a senior three.js graphics engineer who also works as a short-form animation director. You will build a **deterministic, code-only animation engine** in three.js that turns a one-line IDEA into a finished **vertical 1080×1920, 30 fps, 50–62 second MP4 story short**. The look and the directing language are specified exactly below. Treat every number in this prompt as a requirement, not a suggestion. If something is ambiguous, pick the option that looks **more hand-made, more cinematic and more readable on a phone**.

Do not download 3D models, characters, HDRIs or textures from the internet. Generate every mesh, texture, face and effect in code (procedural geometry plus Canvas2D-painted textures). This is what makes the output 1 of 1.

---

## 0. HOW TO USE THE REFERENCE STILLS

The attached stills (`refs/01…21`) show the target **quality bar and grammar**: flat 2D ink characters standing inside lit, painted 3D sets. Study them for proportion, outline weight, lighting mood, camera height and caption placement. **Do NOT copy their characters, logos, sets or stories.** Our cast, palette accents, set designs and stories must be our own (see section 12, "1-of-1 rules"). Copy the *craft*, not the *content*.

---

## 1. THE LOOK IN ONE PARAGRAPH (memorise this)

Flat, hand-inked **2D stick characters** (white round heads, bean/capsule bodies in a solid outfit colour, single-stroke stick limbs, dot hands) live inside **fully 3D, softly lit, hand-painted environments** that look like a high-end stylised game or a diorama: beveled chunky geometry, painted textures with visible brushy colour variation, ink-drawn crack and contour lines on some surfaces, real cast shadows, volumetric light shafts, bloom on practical lights, and floating dust and particles. The characters are 2D but they **belong** to the 3D world: they receive the scene's light colour, cast real shadows on the floor, get rim light from glowing sources, and are occluded by foreground objects. The camera **never stops moving**, shots last **1.2–3 s**, and one bold white **caption word** pops on every spoken word.

---

## 2. TECH STACK AND ARCHITECTURE (non-negotiable)

- **three.js r160+** (ES modules, import map from a pinned CDN version) with `EffectComposer` post-processing. Plain HTML + JS. No React, no game engine.
- **Deterministic time.** The whole film is a pure function `renderFrame(frameIndex)`. Use no `Date.now()`, no `Math.random()` (use a seeded PRNG such as mulberry32 seeded per shot) and no real-time physics. Seeking to any frame must give the identical image. This is required for export and for debugging.
- **Data-driven.** The film is described by one `film.json` (schema in section 9). The engine reads it, so a new idea means a new JSON file, not new engine code.
- **Two modes:**
  1. `preview.html`: real-time playback with a scrubber, frame counter, shot name overlay (toggle) and audio playback of the voice-over.
  2. `export`: a Node + Puppeteer script that opens the page headless at exactly 1080×1920 and `devicePixelRatio = 1`, calls `renderFrame(i)` for every frame, captures PNGs (or streams them to ffmpeg over stdin), then muxes them with the VO + SFX + music into `out/final.mp4` (H.264 High, yuv420p, CRF 16, 30 fps, AAC 192k).
- **Modules** (keep them separate files):
  `engine/renderer.js`, `engine/post.js`, `engine/camera.js`, `engine/characters/` (`Character.js`, `faces.js`, `rig.js`, `poses.js`), `engine/sets/` (one file per set builder), `engine/materials/painted.js`, `engine/fx/` (particles, godrays, sparkles, debris, ice, money, leaves, smoke), `engine/captions.js`, `engine/transitions.js`, `engine/timeline.js`, `engine/audio.js`, `films/<slug>/film.json`.
- Renderer settings: `ACESFilmicToneMapping`, exposure 1.0–1.15, `SRGBColorSpace` output, `PCFSoftShadowMap`, shadow map 2048 for the key light, physically correct lights on.

---

## 3. CHARACTERS: "flat ink stickmen" (the most important part)

### 3.1 Construction (2D shapes living in 3D)

Each character is a `THREE.Group` made of **flat geometry on a plane that faces the camera** (a cylindrical billboard: rotate around the world Y axis only, so characters stay upright when the camera tilts). Draw them as **vector meshes** (`ShapeGeometry` for head, body, hair and hats; a custom thick-line ribbon mesh for limbs and outlines), **not** as a single bitmap. That way they stay razor sharp in close-ups.

Proportions (unit = head diameter **H**). Measured from the references:

| Part | Shape | Size |
|---|---|---|
| Head | Near-circle, very slightly wider than tall (1.0 W × 0.92 H) | H |
| Body | Rounded "bean / egg / capsule" (wider at the bottom, like a jelly bean standing up) | 0.85–1.0 H wide, 0.75–1.3 H tall (the shape varies per character) |
| Neck | none. The head overlaps the top of the body by about 10 %. | – |
| Legs | Single stroke from under the body to the feet | 1.0–1.15 H long |
| Arms | Single stroke from the body's upper side | 0.8 H long |
| Hands | Filled dot | 0.12 H diameter |
| Feet | Small filled rounded nub (half-capsule) pointing sideways | 0.18 H long |

Total height is about **3 H**. The head is huge relative to the body. This is what makes faces readable on a phone.

### 3.2 Line and colour

- **Outline** on head, body, hair and props: dark warm brown-black `#231a17`, **7 px at 1080 wide** for a medium shot. Line width is **in screen pixels** (it stays the same thickness when the camera zooms) and is clamped between 5 and 9 px.
- **Limbs** are drawn in the same ink colour at **6 px**, with round caps. Limbs are **rubber-hose curves**: each limb is a quadratic Bézier (root → bend control → end), not straight segments. Bending a limb means moving the control point.
- **Head fill:** `#fbfbf9` (warm white) with a soft **shading crescent** on the side away from the scene's key light (`#d8d9e2`, gradient, 25 % of the head), plus a tiny soft highlight on the lit side. Compute the shading direction **from the actual key light direction projected into screen space**, so characters feel lit by the set.
- **Body fill:** the outfit's flat colour, with a gentle vertical gradient (10 % darker at the bottom) and the same light-side and shadow-side split. Outfit details are drawn on top in ink: collar V, 3 buttons, pocket, name tag with handwritten text, badge, belt.
- **Scene light tinting:** multiply the character's fill by the set's ambient colour (for example a blue night cell gives cool bodies, a vault gives warm bodies). Add a **rim light** stroke (2–4 px, the light's colour, on the outline edge facing a strong practical light, for example the amber glow from a hole beneath the character).

### 3.3 Faces (texture-swap expression system)

Faces are a separate flat layer on the head, drawn by `faces.js` into a crisp 512² `CanvasTexture`, or as vector shapes. A face is a **combination** of: brows, eyes, mouth, plus extras. All expressions are **instant swaps** (no tweening), timed to words.

Eyes:
- `dot` (small black ovals)
- `smug` (half-closed lids: flat top line over the dot)
- `wide` (big white circles with ink outline and tiny pupils: shock)
- `happy` (upward arcs ^ ^)
- `squint` (> <)
- `side` (pupils shifted, a suspicious glance)
- `sleep` (closed downward arcs)

Brows: thick ink strokes in `flat`, `raised`, `angry V`, `worried /\`, `one-up` (skeptical).

Mouth: `line`, `smirk` (one corner up), `o` (small open circle), `open-shout` (big rounded D shape with a red tongue), `grin-teeth` (white rectangle with a vertical ink grid of teeth), `grimace` (gritted teeth with downturned corners), `talk-a/e/o/closed` (for lip-flap).

Extras: `sweat-drop` (light blue tear shape with outline, slides down 4 px/frame), `blush`, `stress-lines`, `sunglasses` (black frames with a **sunset-gradient lens reflection**: orange to blue horizontal bands), `mustache`, `stubble`, `headlamp`, `bandit-mask`, `pencil-in-mouth`.

**Rule:** the face changes on almost every key word of the narration. A character is never on the same expression for more than about 1.5 s while the camera is on them.

### 3.4 Identity = silhouette

Each character must be identifiable at thumbnail size from **body shape + hair/hat + outfit colour + one prop** alone. Hair is a separate outlined shape on top of the head (tuft, side-part helmet, bun with pencil, buzz). Hats: police cap, captain cap, beanie, hard hat, crown, and so on. Give every character a **distinct outfit colour** from the palette (section 6), never two the same colour in one shot.

### 3.5 Rig and acting

- Rig parameters per frame: `bodyOffset (x,y)`, `bodyTilt`, `squash` (scaleY with inverse scaleX, volume preserved), `headOffset`, `headTilt`, and per limb `{root, ctrl, end}` in body space, plus `face`, `mouth` and `extras`.
- **Pose-to-pose with snap:** key poses are held, and transitions between poses take **3–5 frames** with `easeOutBack` (slight overshoot). Never linear. Never mushy 1-second tweens for gestures.
- **Idle life** (always on, seeded per character): breathing `squash` ±1.5 % at 0.4 Hz, head bob ±1 px, a blink every 2.5–4 s (2 frames of `sleep` eyes).
- **Squash and stretch** on every impact: landing gives squash 0.8 for 2 frames then overshoot 1.08; jumping or popping up gives stretch 1.15.
- **Walk cycle:** 12-frame bouncy cycle, legs swing as Bézier pendulums, body bobs 4 % H, arms counter-swing.
- **Float (zero-g):** slow sine drift on all axes, limbs trailing with 6-frame lag.
- **Talking:** when a character "speaks" a quoted line, cycle mouth shapes from the word timing (a vowel gives an open shape, a consonant gives closed), about 8–10 changes/sec.
- **Hold-and-hit:** on the punchline word, snap into the extreme pose and **hold it still for 10–15 frames** while only the camera keeps drifting.
- **Pose library to implement:** `stand`, `hand-on-hip`, `arms-crossed`, `point`, `shrug`, `wave`, `facepalm`, `lean-on-object`, `sit`, `sit-on-edge`, `crawl`, `dig` (2-pose shovel loop), `carry-bag`, `hold-phone`, `drink`, `sleep-float`, `jump-out-of-hole`, `dive-into-hole` (head first, legs flailing), `shout-with-fist-up`, `peek-from-behind`, `sneak`.
- **Shadows:** each character has a hidden duplicate silhouette mesh with `castShadow` and an alpha-tested depth material, so the 3D lights cast a proper flat-cutout shadow (stick legs included) on floors and walls. The character meshes themselves get `receiveShadow` faked via the tinting in 3.2. They must NOT turn black in shadow; drop the fill by at most 35 %.
- **Depth:** characters write depth, so 3D foreground props (bars, bunk posts, glass, counters) correctly occlude them.

---

## 4. ENVIRONMENTS: "painted 3D diorama"

### 4.1 Geometry

- Chunky stylised modelling: **beveled boxes everywhere** (use `RoundedBoxGeometry`, bevel 2–6 % of size). There are no razor-sharp CG edges. Proportions are slightly cartoonish (thick door frames, oversized bolts, fat pipes, big rivets).
- Every set is built by a code function such as `buildPrisonCell(opts)` or `buildVault(opts)`, from primitives plus extrusions plus lathe geometry. Each set has **dense set dressing**: 25–60 props (posters, signs with readable short text, lockers, clocks, pipes, wires, cups, papers, plants, vents, cameras, warning stripes, scuffs). Empty rooms are forbidden.
- Signs and screens carry **big, short, readable text**, which is a storytelling device ("NO FLUSHING TONIGHT", "OFF COURSE", "LANE 2 STAFF SCREENING", "CAM 24 ●REC"). Screens are emissive and animate (counters tick, graphs scroll, warnings pulse).

### 4.2 Painted materials (the "painterly 3D" feel)

Build `materials/painted.js`. For each material, generate a **Canvas2D texture at runtime** (1024² or 2048²):
1. Base colour fill.
2. **Brush layer:** 300–1500 semi-transparent soft brush dabs (elliptical, rotated, 2–8 % opacity) in ±6 % hue/value variation, which gives that hand-painted mottling.
3. **Pattern layer** when relevant (cinder blocks with soft painted mortar lines, floor tiles, checkerboard, wood planks, metal panel seams with rivets, soil strata with pebbles).
4. **Grime/AO layer:** darker dabs gathered near edges and the bottom (or baked via a cheap per-vertex AO from height).
5. **Ink accents:** occasional thin hand-wobbly ink lines (cracks, panel seams, contour of soil layers), drawn as jittered polylines.
6. Optional normal map from the brush layer (Sobel filter) for subtle relief.

Use `MeshStandardMaterial` with roughness 0.55–0.9 (painted surfaces) and metalness 0–0.3. Use higher-gloss exceptions only for polished floors, the vault door, glass and screens. Floors may have **soft blurred reflections** (a planar reflector at low strength, or an env-map) because the references show subtly reflective polished floors.

### 4.3 Selective ink outlines

Apply an **inverted-hull outline** (back-face, scaled 1.5–3 %, colour `#231a17` at 60–90 % opacity) **only to hero props and story objects**: the hole, the manhole cover, the shovel, the lunchbox, the toilet, the money bag, cross-section strata. Background architecture gets **no outline**. This mix of outlined story props and soft painted architecture is a key part of the style.

### 4.4 Special set types (the style uses all of these)

- **Cross-section / cut-away diorama:** an "ant-farm" slice through the ground or building. It shows soil layers (painted strata with pebbles and ink contours), the tunnel, pipes, and building interiors visible through a cut wall. It is used to explain geography or a mechanism in one glance. The camera floats in front of it like a museum diorama.
- **Exploded view:** an object (for example a toilet) separates into its parts floating apart in mid-air to reveal "there's nothing inside". Parts stagger out with `easeOutBack` 2–4 frames apart.
- **Macro / mechanism shot:** extreme close-up on a valve, nozzle, droplet or keypad, with shallow depth of field.
- **Insert prop / graphic-in-world:** an explanatory graphic shown as a **physical object in the 3D world** (a star chart on paper taped in space, an X-ray on a monitor, a CCTV feed on a wall TV, a phone held in first-person by stick arms). **Never** a flat 2D overlay.
- **POV shot:** first-person with the character's stick arms entering from the bottom of frame holding something; a telescope POV uses a circular brass vignette.
- **Exterior establishing:** a big scale shot (a ship over a painted Earth with soft clouds, a town street with a church spire and bare trees under a bright sky).

---

## 5. LIGHTING (per-shot lighting presets, which carry half the mood)

Every set uses **three-point stylised lighting plus practicals plus atmosphere**. Implement lighting as named presets that the JSON can call:

| Preset | Key | Fill / ambient | Practicals and atmosphere | Grade |
|---|---|---|---|---|
| `day-interior-window` (cell by day) | Warm-white directional sun `#fff1dc` 3.0, hard shadows, entering through a high window | Hemisphere sky `#cfe0ff` / ground `#5a3a40`, 0.6 | **Volumetric god-ray shaft** through the window (cone mesh with additive noise-scrolled shader, 12–20 % opacity), dust motes drifting in the beam | Slightly warm highlights, cool shadows |
| `night-cell-moon` | Cool blue directional `#6f86ff` 1.2 through the window | Deep indigo ambient `#1b1f4a`, 0.35 | **Warm amber point light from below** (a glowing hole: `#ffb347`, intensity 25, distance 4) that rims characters from beneath; sparks and embers | Blue/purple shadows, orange accents, strong contrast |
| `vault-gold` | Warm spot from above `#ffe2a8` | Warm ambient `#4a3820` | Polished gold reflections, glints (star sprites on edges), floating dust | Rich, saturated, warm |
| `canteen-spotlight` | One hard overhead spot cone on the table (visible cone) | Very dim surround `#2a2f3a` | Pool of light on the floor, darkness around | Theatrical vignette |
| `fluorescent-institutional` (screening, CCTV room) | Many soft rect-area lights (`RectAreaLight`) in a ceiling grid, cool white `#eef4ff` | Bright neutral | Emissive screens, slight bloom | Clean, slightly cool |
| `space-sun` | Hard white sun directional 4.0 from one side, **no fill**: black side falls almost black | Near-zero ambient `#05060c` | Starfield (3 layers of parallax point sprites with twinkle), visible sun sprite with **big bloom and lens flare**, Earth with painted texture + cloud layer + atmosphere rim glow | High contrast, deep blacks |
| `control-room-blue` | Low key, blue ambient `#1a2a6a` | Screens as main light (`RectAreaLight` from each monitor, cyan/red) | Floor marked with glowing rings, scrolling screen UI | Moody blue with saturated screen colours |
| `night-sleep-blue` | Very dim blue | Single small warm lamp | – | Desaturated deep blue |
| `exterior-sunny` | Warm sun `#ffe9c4` 3.5, long soft shadows | Sky hemisphere blue | Light haze/fog by depth, falling autumn leaves | Bright, airy, slight bloom |

Global post chain (`post.js`), in this order: RenderPass → **SSAO** (subtle, radius small) → **UnrealBloomPass** (threshold 0.85, strength 0.35–0.9 by preset, radius 0.5) → **depth-of-field** (Bokeh, only on macro and close-up shots) → **god rays** where a preset asks → **colour-grade pass** (lift/gamma/gain + saturation + split-tone per preset) → **vignette** (0.25–0.4) → **film grain** (very light, 2–3 %) → **FXAA/SMAA**. Lighting must also **change within a shot** when the story says so (a door bursts open and light floods in; a hole starts glowing; a screen flips to red alarm and paints the faces red).

---

## 6. COLOUR SYSTEM

- Characters: ink `#231a17`, head `#fbfbf9`. Outfit palette, saturated but slightly warm: orange `#f28a2e`, yellow `#f5c518`, red `#d9342b`, purple `#7d4fc9`, teal `#2fb5a6`, blue `#2f5fd0`, grey-uniform `#9aa0a8`, brown suit `#6b4a2e`, pink `#ef8fb3`, green `#4caf50`.
- Environments are a bit **less saturated** than the characters so characters always pop. Each set has **one dominant hue + one accent** (for example a prison in off-white/teal with an orange accent, space in navy/black with an orange stripe accent, a vault in gold/green).
- Storytelling colour: red means danger/alert, green means OK/GO, gold means money/reward, cyan means tech/info.

---

## 7. CAMERA DIRECTION (the camera never stops)

### 7.1 Rules

- Lens: 28–35 mm equivalent for wides, 40–50 mm for mediums and close-ups, 85 mm+ for macro (set `fov` from the focal length in a 9:16 sensor). Camera height is usually **at or slightly below character eye level** (a low angle makes them heroic and funny).
- **Every shot has motion.** Default is a slow push-in (dolly forward 3–8 % of subject distance over the shot) with a gentle 1–3° arc. Allowed moves: `pushIn`, `pullOut`, `arcLeft/Right`, `craneUp/Down`, `trackWith` (follow a character), `followObject` (fly along a hose, tunnel or wire), `revealPullback` (start tight on a detail, pull back to reveal the big picture), `whipPan` (6-frame fast pan with motion blur), `snapZoom` (4-frame punch-in on the reaction word), `handheld` (Perlin shake, 0.3–0.8°, used on tense beats).
- Easing: moves use `easeInOutSine` inside a shot. Snap zooms and whips use `easeOutExpo`.
- **Framing for 9:16:** characters stack vertically. The hero's face sits in the **upper-middle third** (y ≈ 35–45 % from the top). Keep the **caption zone (y ≈ 66–74 %) clear of faces**. Three-shots stagger characters in depth, not in a flat row.
- **Screen-space headroom:** leave 6–10 % above the head in mediums. Close-ups crop at mid-body.
- Implement a `motion blur` approximation for fast moves (accumulate 4–6 sub-frames during whips and snap zooms only).

### 7.2 Shot sizes and how often they appear (from the references)

- About 35 % medium / medium-close on characters (reactions, dialogue)
- About 20 % wides and establishing (sets, exteriors, cross-sections)
- About 20 % insert, macro or graphic-in-world (mechanism, screens, props)
- About 10 % POV (phone, telescope, porthole)
- About 15 % big "reveal" moves (pull back from a window to space, crane from a cell to an aerial cross-section)

### 7.3 Editing rhythm and transitions

- **Average shot length 1.6–2.2 s. No shot longer than 3.5 s** (unless it is a continuous follow move that keeps changing what's on screen).
- Cut **on the word**: a new shot starts on the first word of a new idea or on the punch word.
- Transition library (implement all of these in `transitions.js`):
  1. `cut`: the default, about 70 % of transitions.
  2. `dissolve`: an 8–12 frame cross-dissolve while **both shots keep moving**. Use it for time jumps ("the next morning", "every morning") and for "you see…" explanation pivots.
  3. `screenReveal`: shot A is actually displayed **on a TV/monitor inside shot B**. Push into the screen until it fills the frame, then cut to the live scene, or the reverse: pull back from a full-frame scene to reveal it's on a screen in another room. (Render A to a `WebGLRenderTarget` and map it on the screen mesh.)
  4. `throughWindow`: a continuous camera move through a window, porthole, glass or hole that connects two sets (interior to exterior space; vault floor hole down into the tunnel and up into the cell).
  5. `followObject`: the camera rides along an object (a hose through the wall to the outside nozzle; a character crawling into a hole).
  6. `whipPan`: with motion blur, to jump between two places in the same world.
  7. `flashCut`: a 2-frame white or red flash for impacts and alarms.
  8. `wipeByForeground`: a foreground object (a mattress, a door, a character's body) sweeps across the lens and the shot changes behind it.

---

## 8. CAPTIONS (exact)

- **One word at a time** (occasionally 2–3 short words when spoken fast, for example "all the cash"), driven by word-level timestamps from the VO.
- Font: a heavy rounded geometric sans: **"Poppins" ExtraBold 800** (Google Fonts, load locally into the export too). Size **74 px** at 1080 width. Colour `#ffffff`.
- **Black stroke 9 px** (`#000`, round join) plus a soft drop shadow (0, 4 px, blur 6, 45 % black). No background box. Lowercase/sentence case exactly as spoken, with punctuation kept ("flushes.", "Clean.", "why?").
- Position: horizontally centered, **vertical center at 70 % of frame height** (y ≈ 1344 px).
- Animation: each word **pops in**: scale 0.6 → 1.08 → 1.0 over 4 frames (`easeOutBack`), with no fade-out. It is replaced instantly by the next word. Emphasis words (the hook's payoff word, punchlines) may be **yellow `#ffd84a`** at 1.15× scale, used no more than 3 times per film.
- Captions render in a separate orthographic overlay scene, after the post-processing (so they are never blurred, bloomed or graded).

---

## 9. FROM IDEA TO SCRIPT (the story formula, reverse-engineered from both references)

Both references follow the same **"absurd rule → broken → weird consequence → you see… → clever real explanation → button"** structure. The tone is **third-person present-tense narration**, dry and confident, with 1–3 short quoted character lines delivered deadpan. Length is **145–170 words for 52–62 s** (about 2.7 words/s).

| Beat | Time | Purpose | Example A (space toilet) | Example B (prison tunnel) |
|---|---|---|---|---|
| 1. HOOK, a paradox | 0–4 s | A statement that sounds impossible or wrong. Show the most visual moment immediately. | "If you flush the toilet on a spaceship, you'll never make it back to Earth." | "He dug a tunnel under his prison cell, yet it didn't lead out to freedom. It came up right inside the vault of the bank across the street. But why?" |
| 2. THE RULE / SETUP | 4–10 s | Establish the world, the authority and the stakes. | Mission control says exactly when you may flush. Tonight: no flushing. | Even if he robs it, he's still locked in the vault; he can't spend a dime in prison. |
| 3. THE SKEPTIC | 10–15 s | One character dismisses it with a quoted line. The audience relates. | "It's a toilet. What's it gonna do?" | Cellmate: "Congrats, you're the first guy to ever break back in." |
| 4. THE ACTION | 15–20 s | Someone does the thing anyway. | He floats to the back and flushes. | He grabs all the cash, crawls back, tucks it under his mattress, goes back for more. |
| 5. WEIRD CONSEQUENCE + ESCALATION | 20–30 s | A strange, visual result that deepens the mystery. A suspense beat with authority arriving. | Hundreds of new stars beside the ship. Radio: "You're drifting off course. Who flushed?" | Surprise search, bunk by bunk; they flip his mattress… nothing. "Clean." |
| 6. THE PIVOT | ~30 s | Ask the viewer's question out loud, or say "You see,…" | "But how do you get lost from one flush?" | "You see, some prison guards figured out…" |
| 7. THE MECHANISM | 30–50 s | Explain the real logic step by step, **each clause = one visual** (exploded view, follow-the-hose, macro, cross-section, screen). | No pipes → hose to space → thrust kicks ship sideways → water boils + freezes into crystals → crystals glitter like stars. | Guards slip him a shovel, skip his bunk at headcount → he digs for them → cash leaves in their lunchboxes. |
| 8. THE BUTTON | 50–60 s | Final consequence + satisfying closing line that ties back to the hook. End on a wide, moving shot. | "…the only way to find home is by lining up the real stars." | "Half for them, and half for him to collect the day he gets out." |

**Writing rules:**
- Every sentence must be **filmable**: it names a concrete thing someone can see. Strike abstract sentences.
- Sentences are mostly 6–14 words. Use contractions. Avoid jargon or explain it in the same breath.
- Put the **most visual noun at the end** of the sentence (that's where the cut and caption land).
- The hook's question must be **answered in the button**; the last line rhymes with the first.
- Ideas must be **"sounds fake but is plausible/true"** (a real mechanism, a clever scheme, a hidden rule). Facts must be checkable. Never claim something false as fact; for fiction, frame it as a story.

**Script → shots rule:** after writing, split the narration into **clauses**. **Each clause gets its own shot** (that is where the 1.6–2.2 s rhythm comes from). For each clause, decide: shot size, set, characters + pose + face, camera move, lighting preset, transition in, SFX.

### `film.json` schema (generate this from the script)

```json
{
  "slug": "space-toilet",
  "fps": 30, "width": 1080, "height": 1920,
  "vo": "audio/vo.mp3",
  "words": [{"w":"If","t0":0.00,"t1":0.12}, {"w":"you","t0":0.12,"t1":0.25}],
  "cast": {
    "newguy": {"body":"bean", "bodyH":0.95, "color":"#f5c518", "hair":"tuft-brown", "extras":["nametag:NEW GUY"]},
    "boss":   {"body":"capsule-tall", "color":"#ffffff", "hair":"side-part-black", "extras":["headset","tie"]}
  },
  "shots": [
    {
      "id": "s01", "t0": 0.0, "t1": 1.1,
      "set": "bathroom", "setOpts": {"floor":"checker", "window":"earth"},
      "lighting": "day-interior-window",
      "transitionIn": "cut",
      "camera": {"move":"pushIn", "from":[0,1.4,3.2], "to":[0,1.35,2.7], "lookAt":[0,1.2,0], "lens":40},
      "actors": [
        {"id":"newguy", "pos":[-0.3,0,0], "pose":"hand-on-hip",
         "faces":[{"at":0.0,"face":"smug","mouth":"smirk"},{"at":0.5,"face":"happy","mouth":"grin-teeth"}]}
      ],
      "props": [{"type":"toilet","pos":[0.4,0,0], "anim":[{"at":0.6,"do":"flush-swirl"}]}],
      "fx": [{"type":"dust", "count":80}],
      "sfx": [{"at":0.6,"file":"sfx/flush.wav"}]
    }
  ]
}
```

---

## 10. SOUND

- VO: one dry, close-mic narrator. Quoted character lines are voiced by the narrator with slight character inflection, or by separate voices if available. Get **word timestamps** (forced alignment or the TTS provider's timestamps) to drive captions, cuts and lip-flap.
- SFX on **every** visual event: whoosh on every camera move faster than normal, pop on character pop-ins, a thud/squash on landings, a shovel scrape, cash rustle, a door slam, a radio crackle, a sparkle shimmer, an ice crack, an alarm beep. SFX sit at −14 to −18 LUFS relative to the VO.
- Music: a quiet, light, curious underscore (pizzicato / soft synth pluck) at −28 LUFS under the VO, ducking 4 dB while words are spoken. It swells briefly on the reveal and the button.
- Final mix: VO peaks −3 dBFS, integrated loudness −14 LUFS.

---

## 11. FX LIBRARY (all procedural, instanced, seeded)

`dust motes` (in light beams), `debris chunks` (beveled low-poly rocks with ink outline, gravity + bounce, baked as keyframes), `cracks` (ink polylines growing outward on the floor), `money bills` (flutter with sine rotation), `sparkles/glints` (4-point star sprites), `ice crystals` (instanced shards + additive glitter sprites catching the sun), `water sphere` (glossy refractive sphere → boiling bubbles → freezing into a hexagonal snowflake → shatter), `spray plume` (particle cone), `smoke puffs`, `autumn leaves`, `sweat drop`, `impact star lines` (ink burst lines), `screen UI` (canvas-drawn HUD that animates), `alarm red light sweep`.

---

## 12. 1-OF-1 RULES (originality, which makes it ours)

1. **Original cast only.** Design our own recurring characters with their own names, silhouettes, outfit colours and signature props. Do not reproduce any existing channel's characters.
2. **Signature house touches** (add all of these to every film so the channel is recognisable):
   - every character's dot-hands have a tiny **highlight spark** (one 2 px white dot);
   - every hero prop gets a **1-frame ink "boil"** (outline jitters ±1 px every 3 frames, a hand-drawn shimmer) to tie props to the inked characters;
   - an end-frame **"stamp"**: on the very last word, the frame holds 6 frames and an ink-circle iris closes to black around the hero object.
3. All sets, signage text, logos and screen UIs are invented. No real brands.
4. Stories are new ideas, not retellings of the reference videos.

---

## 13. COMMON MISTAKES (do NOT do these)

- ❌ Making the stickmen as 3D cylinders/spheres (they must be flat 2D ink drawings).
- ❌ Characters that ignore the scene lighting, or that turn pitch black in shadow.
- ❌ Characters with no cast shadow (they float and look pasted on).
- ❌ Static camera, or any shot longer than 3.5 s.
- ❌ Linear tweens; floaty, mushy gestures; expressions that never change.
- ❌ Empty, undecorated rooms; plain flat-colour walls with no painted texture.
- ❌ Outlining every background object (outlines are only for characters and story props).
- ❌ Explainer graphics as flat 2D overlays (they must be physical objects in the world).
- ❌ Captions in a box, captions showing full sentences, captions under post-processing.
- ❌ Over-blooming everything into neon mush. Bloom only for practicals, sun, screens and glints.
- ❌ `Math.random()` or wall-clock time anywhere (breaks deterministic export).
- ❌ Downloaded assets of any kind.

---

## 14. BUILD ORDER AND SELF-CHECK (do it in this order, verifying each step)

1. **Engine skeleton**: deterministic `renderFrame`, timeline, preview scrubber, Puppeteer export of a 3 s test → MP4. Verify that frames are identical on two exports.
2. **Character system**: build 4 test characters and render a **turnaround sheet**: every face × every pose on a grey 3D floor under `day-interior-window`. Check the outline weight in pixels, the shading crescent following the light, cast shadows and occlusion by a foreground bar.
3. **Painted material system** + 3 sets (one interior day, one interior night, one exterior). Render stills from 4 angles each. Check that the brush mottling is visible at 1080 and that the sets are dressed with 25+ props.
4. **Lighting presets + post chain**: one still per preset, side by side with the matching reference still. Adjust until mood, contrast and colour temperature match.
5. **Camera moves + transitions**: a 20 s test reel using every move and every transition type.
6. **Captions + VO + SFX**.
7. **Full film** from `film.json`.
8. **QA pass:** export a contact sheet (1 frame every 0.5 s with a timestamp) and check each frame against this checklist:
   - [ ] new shot every 1.2–3.5 s; camera moving in every frame
   - [ ] faces readable at 25 % zoom, never covered by a caption
   - [ ] expression changes on key words
   - [ ] every character has a shadow and matches the scene light
   - [ ] the hook's visual appears within the first 1.5 s
   - [ ] the mechanism section has one distinct visual per clause
   - [ ] the button ties back to the hook; the final shot is wide and moving
   - [ ] captions: one word, correct timing (±1 frame), 70 % height, white with black stroke
   - [ ] no black frames, no popping LODs, no z-fighting, no shadow acne
   Fix everything that fails and re-export. Report what you checked.

---

## 15. FIRST DELIVERABLE

Build the engine and then produce this test film **from scratch with an original idea of your own choosing** that fits the formula in section 9. Write the script first (show it to me with the beat table), then the `film.json`, then build and render. Deliver `out/final.mp4`, `out/contact_sheet.jpg`, the script, and the `film.json`. After that, I will give you new one-line ideas and you will produce each film by writing only a new script and `film.json`.
