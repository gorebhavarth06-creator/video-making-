# Mannequin Documentary Style: Gemini three.js Master Prompt

> **How to use:** paste this whole file into Gemini (Antigravity / Gemini 4 Neon) together with the `refs/` folder (61 stills, all 1920×818) and your topic. Gemini must read **every** reference image before it writes any code. Everything marked *(measured)* was measured frame by frame from the reference film. Everything marked *(approx.)* is an estimate from viewing it.
>
> **Reference film:** fern, *"The Kids Who Hacked The CIA"*: https://youtu.be/PmtFtWVrxFE (23:05, 2.35:1, 25 fps, 3840×1634 master).
> A long-form true-crime / investigation documentary. Every person is a **glossy faceless white mannequin dressed in real, textured clothes**, standing in **photoreal, fully textured 3D sets** that are lit like a film. The characters barely move. **The camera does the storytelling**, drifting, pushing in, orbiting and flying through frozen tableaux.

---

## 0. The ten non-negotiables

1. **People are mannequins.** They have glossy white-grey lacquered plastic skin, a smooth egg head with no eyes, mouth or hair (only a faint nose ridge and brow), and realistic adult proportions and hands. Their **clothes are real**: cotton tees with a visible weave, denim, fleece hoodies and wool suits, all with PBR textures and real folds. (refs 06, 31, 56, 43)
2. **The world is photoreal.** Every surface carries a real PBR texture set (albedo + normal + roughness + AO). There is no flat-coloured geometry anywhere, except in the deliberate stylised registers (§3).
3. **The characters are still and the camera moves.** A character holds one storytelling pose (hands on head, phone to ear, hunched over the keyboard) with only micro-motion. Every shot has camera movement, usually a slow creep and sometimes a fast orbit around the frozen moment (§6).
4. **It is lit like cinema, low-key.** Median frame brightness is **0.21** *(measured)*, the blacks crush to ~0, highlights roll off at ~0.8, and the corners sit at ~68% of the centre's brightness. Light comes from motivated sources such as monitors, RGB strips, windows and practical lamps.
5. **The frame is 2.35:1 at 25 fps**, rendered as 1920×818 (no letterbox bars; the whole frame is scope).
6. **Lenses are shallow-focus.** Inserts and close-ups have creamy bokeh with the focus on one object, and wides keep a gentle falloff. Every scene includes 2–4 macro inserts of hands, phones, mice, keyboards and props.
7. **The film is mixed media.** The 3D mannequin scenes are the backbone (~50% of runtime *(approx.)*). They are intercut with highlighted documents, headline cards, a black-and-red grid motion-graphics system, audio-quote cards and maps (§8).
8. **The script is present-tense narrative non-fiction.** It opens on a dramatised cold open with dialogue, has chapters with datelines, ends each chapter on a cliffhanger, and closes with a "this matters to you" kicker (§2).
9. **The on-screen text is a tight system.** Datelines and name labels use a bold white sans-serif with a red outer glow, scramble in from random characters, and sit bottom-left on a faint crosshair grid. Source citations appear as `[n]` in tiny type at the bottom-left corner (§8.1).
10. **Originality.** Don't use fern's name, logo, intro sting or sponsor reads. Don't make likenesses of real people. The mannequin device exists precisely so that nobody real is depicted (§11).

---

## 1. Runtime anatomy of the reference

| Time | Block | Share | What happens |
|---|---|---|---|
| 0:00–1:00 | **Cold open (dramatised)** | 4% | "It's October 2015, a chilly day in autumn." A wireframe of the building **builds in from points and lines** (ref 01). A crane shot looks down on the building with a "2015" dateline (ref 02). The mannequin in a suit takes a call ("Unknown number" phone insert, ref 05). The call is played as audio with an **"AI generated voice"** tag top-right, and the dialogue is shown on the phone and in the lobby. The camera lingers on symmetrical lobby wides (ref 10). |
| 1:00–1:56 | **Reveal + stakes** | 4% | "Across the Atlantic…": a map locator (ref 12) → wireframe city fly-through (13) → textured street (14) → fly to the window (15) → the teen in his room (16), with a name label scrambling in (17). Rapid archival montage, then "And this is their story." |
| 1:56–2:00 | **Title card** | — | The film title on the black-and-red grid. |
| 2:00–6:16 | **Chapter 1: [hacker alias]** | 18% | Chapter card → exterior of the house with dateline "Virginia, 2008" → push through the window → the bedroom. Backstory: the teen, his loves, his first taste of power. |
| 6:16–7:28 | Sponsor read | 5% | This happens on a **black-void spotlight stage** (ref 30). *Skip the sponsor; keep the staging idea for abstract beats.* |
| 7:28–12:12 | Chapter 1 continues | 21% | Escalation, a moral cause, a sidebar on a larger figure (whistleblower apartment, office, studio interview set, refs 36–40). Ends on a cliffhanger: "Ultimately, it won't be enough." |
| 12:12–14:30 | **Chapter 2: [second hacker]** | 10% | "England, 2015." The second protagonist's housing estate and room (refs 42–43). |
| 14:31–19:04 | **Chapter 3: [the big hack]** | 20% | The social-engineering hack, step by step, shown as a split two-room cutaway (44), red-grid diagrams (29) and phone and screen inserts. Peak of the "trolling" phase. |
| 19:06–21:00 | **Chapter 4: [the wrath]** | 8% | Paranoia (red dream tunnel 50–51, low-poly betrayer 53), the slip-up, **the raid** (54–59) and the confiscated hard drive. |
| 21:00–22:00 | **Consequences** | 4% | Police on the street (11), prison cell (60–61), sentences, and a "today he…" epilogue. |
| 22:00–23:05 | **Kicker** | 5% | A thesis line ("messing with the US government will change the course of your life forever, so make sure it's worth it"), a present-day relevance update and a 4-word closing sting ("Maybe they're even surveilling us."). |

Each chapter card is preceded by **~1–2 s of black** and lives on the red grid (ref 20). There are 4 chapters in 23 min, one every ~4–5 min.

---

## 2. Script: how to write it

### 2.1 Voice
- **Present tense throughout** ("Default starts cheating in his video games."). The past tense appears only inside quotes and in the epilogue.
- **Pace:** 3,812 words in 1,385 s, about **2.75 words/s ≈ 165 wpm** *(measured)*. A 10-min film is about 1,650 words, and a 20-min film about 3,300.
- **Register:** a calm, slightly wry, smart friend. It allows dry one-liners: "But after hanging around Anonymous's chats for a while, he starts to find the group… well, cringe." "When the FBI raids you, they don't knock politely." "It was so easy, bro."
- **Sentences** alternate 15–25-word explainers with 2–6-word punches: "It's a mess." "It works." "He blacks out."
- **Jargon gets defined right after it is used:** "The group controls a botnet. A botnet is essentially a large pack of infected computers under someone's control."
- **Honest hedging:** "According to him…", "Default is pretty sure this friend turned him in.", "We tried asking the university if the debt stayed deleted. They did not answer."
- **Rhetorical questions turn a chapter:** "How could he not push it?" "Did these kids really think that they were going to get away with it?"

### 2.2 Structure formula (use for any topic)
1. **COLD_OPEN (45–60 s):** drop into the single most absurd or high-stakes moment, staged as a scene with a time stamp and the weather ("It's October 2015, a chilly day in autumn."). Dramatise the dialogue (label it as a reconstruction). End on a line that recasts the scene: "If John Brennan hadn't been John Brennan, this might have looked like an ordinary prank call."
2. **TURN_TO_PROTAGONIST:** "Across the Atlantic, in a house in…": cut to the culprit, frozen in the aftermath ("the phone still in his hand"), with one humanising detail.
3. **STAKES_PROMISE:** a breathless list of what they went on to do, a montage of archive and headlines, then **"And this is their story."** Then the title card.
4. **CHAPTERS (3–5):** each opens with **place + year** as a dateline ("Virginia, 2008."), introduces one person's backstory (what they love, the friction at home, the first taste of power), escalates, and closes on a **cliffhanger sentence**: "Ultimately, it won't be enough." "He knows there will be consequences. He just doesn't know what they'll exactly be."
5. **SIDEBARS:** a parallel story that explains the motive (here: the whistleblower). Introduce the sidebar person anonymously first ("a 29-year-old US intelligence contractor") and reveal the name late. *(For a real public figure, follow §11.)*
6. **STEP-BY-STEP MECHANICS:** when a technique matters, walk it through in 4–6 concrete steps, each a sentence and a visual: look up the number → call tech support → invent an employee code → get the account → reset the password.
7. **FALL:** the slip-up (a human mistake, never a technical one), then the raid, told in sensory present tense with a gut-punch detail ("watching the agents carry off his hard drive, the hard drive with nearly 1,000 Bitcoin. He blacks out.").
8. **CONSEQUENCES + TODAY:** sentences, where each person is now, and "He did not want to give us an interview."
9. **KICKER:** a thesis sentence addressed to the viewer, then a present-day fact that pulls the story into now, then a 3–6-word dry closing line. No call to action.

### 2.3 Devices that recur
- **Quoted audio:** interview clips are presented as **audio-quote cards** (§8.4), with the speaker's alias as a label and a typed transcript. For your own films, use original interviews or read quotes from public documents with an "AI generated voice" or "voiced by actor" tag.
- **"AI generated voice" tag:** this goes top-right in tiny type over every dramatised line (refs 08–10).
- **Running motifs:** name the stakes object early and pay it off at the fall: the Bitcoin hard drive appears at 9:01 (ref 33) and is confiscated at 20:44 (ref 59).
- **Numbers are said plainly, then given scale:** "more than 1,000. This would amount to a lot of money today, somewhere around $40 million US."

---

## 3. Visual registers (what each layer looks like)

| Register | Share *(approx.)* | Use for | Refs |
|---|---|---|---|
| **A. Photoreal mannequin scene** | ~50% | Everything that *happens*: people in places | 02–11, 14–18, 21–28, 31–34, 36–39, 43–49, 52–61 |
| **B. Wireframe build-in** | ~2% | Entering a new location; it resolves into A | 01, 13, 35 |
| **C. Red-grid stylised void** | ~4% | Inner states, obsession, "inside the network" (a mannequin at a desk on a black floor with red grid lines and floating red light particles) | 19, 50, 51 |
| **D. Black-void spotlight stage** | ~3% | Abstract or explanatory beats (pools of light on black, a desk and a figure) | 30 |
| **E. Red-grid motion graphics** | ~10% | Relationships, networks, money flows, chapter cards | 20, 29 |
| **F. Documents and headlines** | ~15% | Evidence: affidavits, articles and leaked memos, as paper or screen with yellow highlights | (see §8.3) |
| **G. Archive or stand-in footage** | ~12% | News, protests, servers. **In your version use licensed stock or your own 3D.** | — |
| **H. Audio-quote cards** | ~5% | Interview audio | (see §8.4) |
| **I. Maps** | ~2% | Locating a place: a dark map with grey land, the region highlighted and a dateline | 12, 42 |

**Variants of the mannequin:**
- **Default:** glossy white-grey (refs 31, 56).
- **Red-tinted:** in register C, the whole mannequin and its clothes are lit and graded red (ref 50).
- **Low-poly faceted, dark:** for the betrayer or untrustworthy figure. It is a decimated mesh with flat shading, dark clothes and a hard cyan rim light (ref 53).
- **Hooded silhouette:** for anonymous or unknown actors. It is a hood with a dark void in the face (seen at 6:24).

**Who is NOT a mannequin:** faceless authorities (police at a distance and tactical teams in helmets and balaclavas, refs 11, 46, 54, 55) are **realistic human models whose faces are hidden or far away**. Animals are realistic and textured (the dog, refs 24, 31).

---

## 4. Mannequins: build spec

### 4.1 Body
- **Proportions:** a realistic adult or teen, 7–7.5 heads tall, natural shoulders and **fully articulated realistic hands** (the hands are on screen constantly in macro inserts, refs 27, 28, 56).
- **Head:** a smooth elongated egg. Keep a **faint nose ridge, brow and chin plane**, with no eyes, no lips and no ears (or very soft ear bumps). The neck is a clean cylinder that blends into the collar.
- **No joint seams**: it reads as one continuous moulded body.
- **Source pipeline:** MakeHuman / MPFB2 (CC0) base mesh → in Blender headless, delete the eyes and eyebrows, apply a smooth or remesh modifier to the head and sculpt it into the egg → rig with Mixamo (or keep the MPFB rig) → export GLB with Draco. Alternatively, use a free mannequin from Sketchfab (CC0/CC-BY) and log it in `CREDITS.md`.

### 4.2 Skin material (`MeshPhysicalMaterial`)
```js
const mannequinSkin = new THREE.MeshPhysicalMaterial({
  color: 0xE2E4E8,          // cool white-grey (approx.); in shade it reads #8E939B
  roughness: 0.22,
  metalness: 0.0,
  clearcoat: 1.0,
  clearcoatRoughness: 0.06,  // sharp, glossy speculars: see the highlight streaks on the head in ref 56
  sheen: 0.0,
  envMapIntensity: 1.2,      // it must reflect the room (monitor glow and window shapes) on its curves
});
```
- The head and forearms **must show crisp specular highlights and environment reflections** (window rectangles, monitor glow and RGB strips mirrored on the plastic). That one cue sells the realism.
- Under coloured light the plastic takes the light's colour fully (red-lit = pink-red plastic, ref 26).

### 4.3 Clothes (this is where identity lives)
- **Each main character has one signature outfit for the whole film**: hacker A wears a **red cotton tee + blue jeans** (refs 23, 31), hacker B a **dark green fleece hoodie** (16, 43), the official a **black suit, white shirt and blue tie** (06, 10), and the analyst a **light-blue dress shirt** (37–39).
- **Fabric must be textured:** cotton jersey weave normal map, heather noise in the albedo, a roughness of 0.85–0.95 and a slight `sheen` (0.3–0.5, sheenColor tinted to the fabric). Denim gets a twill normal map and faded albedo. Suits get a fine wool normal map.
- Real folds belong in the geometry: wrinkles at the elbows, waist and collar. Prefer MakeHuman clothes, Sketchfab CC clothes, or Blender cloth-simulated garments baked to mesh. A skin-tight coloured shader on the body is **not** acceptable.
- PBR fabric sources: ambientCG (CC0) Fabric0xx sets, Poly Haven fabric textures.

### 4.4 Posing and acting: "frozen-moment acting"
- Every shot gets **one readable storytelling pose**, chosen as the frame's thumbnail. Pose library:
  - seated typing, hunched forward
  - hand on the back of the head while reading a phone (ref 17)
  - phone at the ear, standing (09)
  - both hands on the head after the raid (56)
  - slumped on a couch (47)
  - arms crossed, chin down, for the betrayer (53)
  - standing in a corridor between two agents (58)
  - hands on the bars in a cell (60)
  - leaning back with a glass of wine on a sofa (36)
- **Micro-motion only** inside a shot: typing finger loops, a slow head turn of ≤15° over 2 s, a breathing scale of 0.5–1% on the chest, a mouse nudge, a slow hand lift of a phone. **Never** walk-cycle across the frame in close shots. Walking appears only in wides and top-downs, as small figures (refs 02, 51).
- **The emotion is in the pose and the camera, never in a face.** To show shock, push in fast on the frozen pose. To show isolation, pull up into a top-down. To show menace, drop to a low angle.

---

## 5. Sets, textures and props

### 5.1 Location kit (build each as a full textured room, not a backdrop)
| Location | Must-have dressing | Refs |
|---|---|---|
| **Teen bedroom A** (US suburb) | A full graffiti mural wall (high-res mural texture), dual monitors with readable UI, an RGB tower with LED strips, a mechanical RGB keyboard, a gaming mouse, wooden bookshelves with books, a framed game poster, a messy bed with a patterned duvet, a dog, a soccer ball and sneakers on the floor, a digital clock (1:36) | 22–28, 31–34 |
| **Teen bedroom B** (UK estate) | A grey wall, a dark wood door, an ultrawide monitor with a purple wallpaper, a white desk, RGB fans, an ashtray and props macro, a gaming chair, a window with flat daylight | 16–18, 43, 45, 48–49 |
| **Agency lobby** | A grey hex-tile and marble floor, black steel and glass curtain walls, a giant floor seal (**make your own fictional seal**), symmetrical columns and overhead pot lights | 02–10 |
| **UK terraced street** | Red-brick terraces with satellite dishes, chimney pots, slate roofs, a wet asphalt road, a red post box, streetlamps, an overcast HDRI | 14, 15, 11 |
| **Whistleblower apartment** | Warm wood slat blinds with daylight streaks, a beige sofa, a wood coffee table, plants, warm 3500 K | 36 |
| **Open-plan office** | Dark wood desks, iMacs, black pendant lamps, foreground foliage, cool blue 6500 K | 37–39 |
| **Interview studio** | A cyclorama, lights on stands, a camera on a tripod, silhouetted crew | 40 |
| **Hallway** (raid) | Wood floor, LED cove lights, posters, doorways | 54, 58 |
| **Prison block** | Steel bars, concrete, sodium and teal light, orange jumpsuit | 60, 61 |
| **Red tunnel / alley** (dream) | Graffiti brick tunnel, everything in red monochrome, orange wall lamp | 50–52 |

### 5.2 Texture rules
- Hero surfaces (wall, floor, desk and the hero prop) get **2K–4K PBR** with normal + roughness + AO. Use KTX2 compression.
- **Wear and clutter are mandatory**: cables, cups, papers, crumbs, scuffed floor, dust on screens. Empty clean rooms read as CG.
- **Screens are real content**: monitors and phones carry `CanvasTexture` or video-texture UIs (terminal windows, file browsers, browser pages, a decrypt progress bar, an "Unknown number" call screen). They are emissive (intensity 1.5–3) and light the scene (pair each with a `RectAreaLight`).
- **Readable inserts:** a phone screen, a login form, a progress bar. Design these UIs yourself, with no real logos.

### 5.3 Free asset sources (log every file in `CREDITS.md` with its licence)
Poly Haven (HDRIs, textures, models, CC0) · ambientCG (CC0 PBR) · Kenney / Quaternius (CC0 props, for background filler only) · Sketchfab (filter "Downloadable" + CC0/CC-BY) · Poly Pizza · MakeHuman/MPFB2 (CC0 humans and clothes) · Mixamo (animations) · BlenderKit free tier (check the licence) · Freesound / Pixabay (SFX, music).
Conversion: Blender headless → glTF → `gltf-transform optimize --compress draco --texture-compress ktx2`.

---

## 6. Camera: the core of this style

### 6.1 Format and lenses
- **2.35:1, 1920×818 render, 25 fps.** Use `PerspectiveCamera` with `filmGauge = 36` and set the focal length in mm via `setFocalLength()`.
- Lens kit: **18–24 mm** (top-downs, rooms and corridors), **35 mm** (default wide), **50 mm** (mediums), **85 mm** (singles and over-the-shoulders), **100–135 mm macro** (inserts).
- **Depth of field:** use the pmndrs `DepthOfFieldEffect` / BokehPass. Inserts are at f/1.4–2 equivalent, where only the subject plane is sharp (refs 18, 24, 27, 28, 33, 59). Mediums are at f/2.8–4. Wides are at f/5.6, with a little softness in the extreme foreground.
- **Foreground occlusion** is used constantly: shoot through glass, plants, chair backs, door frames, bars or a dog's head, out of focus in the foreground (refs 03, 07, 32, 38, 60).

### 6.2 Measured movement speeds (px/s at 1920 wide)
| Shot | Pan x | Pan y | Zoom | Roll |
|---|---|---|---|---|
| Top-down through glass | 0.4 | 10.7 | −0.01%/s | 0 |
| Low-angle wide, phone call | 1.7 | −0.8 | −0.13%/s | 0.07°/s |
| Behind-shoulder at the desk (6.8 s) | −4.7 | 3.4 | −0.59%/s | −0.15°/s |
| Front medium with dog | 2.3 | 3.7 | −1.08%/s | 0.08°/s |
| Exterior → window push | −11.7 | −5.5 | +1.13%/s | 0.12°/s |
| Office through foliage | −11.7 | −14.0 | +0.58%/s | 0.51°/s |
| Apartment couch (8.3 s) | −22.8 | −5.4 | +7.08%/s | 0.16°/s |
| Dog insert | −29.5 | −7.5 | +3.24%/s | 0 |
| Room wide with dog | 48.3 | −2.4 | +2.28%/s | 0.11°/s |
| Street fly-through | −49.3 | 16.5 | +6.82%/s | −4.18°/s |
| Bedroom B dolly-in | −110.8 | 38.0 | +9.92%/s | −3.62°/s |
| **Hands-on-head orbit A** | −163.8 | 63.4 | +7.91%/s | 0.14°/s |
| **Over-shoulder screen orbit** | −128.7 | 123.4 | +7.38%/s | −1.05°/s |
| **Hands-on-head orbit B** | 79.8 | 86.7 | −11.39%/s | −2.01°/s |

**This gives two speed tiers:**
- **CREEP (≈80% of 3D shots):** 0–30 px/s and 0–3%/s zoom, so the frame moves **0.1–1.5% of its width per second**. It is barely perceptible but never zero. Roll is ≈0.
- **SWEEP (≈20%, the dramatic beats):** 50–165 px/s and 7–11%/s zoom, with up to 4°/s banking roll on fly-throughs. Use it for arrivals (fly-through into a location), **orbits around a frozen moment** (the raid) and dives.

### 6.3 Move vocabulary (implement each as a named function)
| Code | Move | How | Example |
|---|---|---|---|
| `CREEP_PUSH` | Slow push-in | dolly 2–6% of the subject distance per second, ease in-out | most mediums |
| `CREEP_SLIDE` | Lateral truck | translate parallel to the subject, 0.05–0.15 m/s, keeping the subject centred via a lerped lookAt | refs 25, 32 |
| `CREEP_PULL` | Slow pull-out revealing the room | dolly back + a slight rise | 22 |
| `CRANE_TOPDOWN` | God's-eye looking straight down, slowly rotating (≤3°/s) or drifting | camera.up tweak, FOV 30–40° | 02, 07, 45, 48, 51 |
| `ORBIT_FROZEN` | **Arc around a still character**, 40–120° in 3–4 s, radius 0.8–1.5 m, with the target on the head or hands and DOF on the subject | `Spherical` interpolation of the camera around the target | 56, 57: the raid |
| `FLY_THROUGH` | Continuous flight from exterior → window → interior, with banking roll ≤4°/s | a Catmull-Rom spline through the window opening; disable near-plane clipping problems by hiding the glass for 2 frames | 14 → 15 → 16, 21 → 22 |
| `WIREFRAME_BUILD` | Points and line edges of the set draw on in black void, then the textured materials dissolve in | `EdgesGeometry` + `LineSegments` with a reveal uniform, `Points` at vertices, then a crossfade to PBR with a dissolve noise mask over ~1.0–1.5 s | 01, 13, 35 |
| `MAP_DIVE` | Dark map → zoom to the region → hand off to wireframe city → textured street | three consecutive moves cut as one continuous push | 12 → 13 → 14 |
| `MACRO_SLIDE` | Insert of a prop: 100 mm, slow slide or rack focus, 2–2.5 s | rack the focus distance over 0.6 s | 18, 27, 28 |
| `OTS_SCREEN` | Over-the-shoulder onto a monitor or phone, slight push | the mannequin's shoulder or head soft in the foreground | 04, 23, 57 |
| `LOW_HERO` | Low angle up at a standing figure, 24–35 mm | camera height 0.4–0.7 m | 06, 09 |
| `SYMMETRIC_WIDE` | Locked-centre frontal wide, slow push | for institutions | 10 |
| `FISHEYE_POV` | Webcam or CCTV view of the subject: barrel distortion and a heavy circular vignette | a post-pass barrel shader, k ≈ 0.35 | 41 |
| `SPLIT_CUTAWAY` | Two rooms side by side divided by a wall, both in one frame (a dollhouse section) | build the rooms adjacent, with the camera perpendicular to the cut plane | 44 |
| `HANDHELD_FLOAT` | Layer on **every** move: Perlin noise of 0.05–0.15° rotation and 2–5 mm position at 0.3–0.7 Hz | it keeps CREEP shots alive | all |

### 6.4 Shot lengths and coverage pattern
- **3D shots run 2–8 s.** Inserts are 2–2.5 s, mediums 3–5 s and establishing or orbit shots 4–8 s. The longest hold is the apartment at 8.3 s *(measured from the sample shots)*. Across the whole film, cut detection gives a median of 2.0 s and a mean of 3.2 s per shot (432 shots), but that includes the fast archive and graphics montages.
- **Coverage pattern for a new scene (copy this order):**
  1. Exterior or map establishing shot with a dateline (CREEP or FLY_THROUGH)
  2. Wide interior with a dateline still on screen
  3. Behind-the-shoulder on the screen, with the name label scrambling in
  4. 2–4 inserts: props that characterise the person (sneakers and ball, poster, dog, clock, ashtray)
  5. A front medium (CREEP_PUSH)
  6. ECU of the hands on the keyboard or mouse
  7. Back to a wide at a different angle for the next beat
- **One narration sentence ≈ one shot.** A shot changes when the *idea* changes, not on a beat clock.
- **The frozen-moment orbit is the signature.** At the peak of every chapter, freeze the character in a pose and cut 3–4 orbit or push angles around the same frozen instant, while the VO describes what is happening (raid refs 54–59).

### 6.5 Transitions
- **Hard cuts are the default** (≈90%).
- **Cut to black** for 1–2 s before chapter cards and before big reveals.
- **Wireframe build-in** when entering a new location for the first time.
- **Fly-through** from the outside into the room (it replaces a cut).
- **Glitch / RGB-split + text scramble** when cutting into or out of the red-grid graphics (6–10 frames).
- **Screen dive:** push into a monitor until its UI fills the frame, then cut to the full-frame UI.
- **Fade from white** is rare; use it for the flashback into memory.

---

## 7. Lighting and grade: realistic low-key

### 7.1 Measured frame statistics (52 stills from the 3D scenes)
| Metric | Median | Range |
|---|---|---|
| Mean luma | **0.21** | 0.05 (betrayer) – 0.45 (backlit ECU) |
| Black point (p1) | **0.004** | 0.000–0.053, crushed |
| White point (p99) | **0.78** | 0.34 (red tunnel) – 1.00 (windows and practicals only) |
| Saturation (mean HSV S) | **0.27** | 0.07 (lobby) – 0.78 (red dream) |
| Corner ÷ centre luma | **0.68** | a strong natural vignette from the lighting, plus a post vignette |
| Shadow colour | neutral to cool (`#0A0B0E`) | warm only in the apartment and raid hallway |

### 7.2 Lighting recipes
- **Night bedroom (default for hackers):**
  - Key: a monitor `RectAreaLight` (6500 K, 6–10 nits-equivalent) on the face and hands.
  - Accent: an RGB strip (magenta / cyan / green) as small `RectAreaLight`s, plus bloom on the emissive strips.
  - Fill: a very low cool HDRI (intensity 0.05–0.15).
  - Rim: a window `SpotLight` with a soft penumbra, at moon blue `#6F86A8`. Refs 16, 22, 25, 49.
- **Overcast day exterior:** an overcast HDRI (Poly Haven "kloppenheim", "overcast_soil" type) at intensity 1.0, no hard sun, wet-look road (roughness 0.3), mean luma ≈0.4. Refs 14, 15.
- **Institution lobby:** cool, desaturated (S≈0.1), overhead pot-light pools on the floor (`SpotLight` grid), a reflective floor (SSR or a roughness 0.15 floor with an env map). Refs 02, 10.
- **Warm apartment:** sun through blinds (a slatted gobo via `SpotLight.map` or real geometry slats), 3500 K, bounce on wood. Ref 36.
- **Cool office:** 6500 K blue ambience, black pendants, foliage in the foreground, the window backlight blown to white for ECU silhouettes. Refs 37–39.
- **Black-void spotlight stage:** pure black world, one or two hard top-down `SpotLight` pools (angle 25°, penumbra 0.4) on a dark floor, nothing else. Ref 30.
- **Red register:** all lights red (`#C21A1A` to `#FF3030`), mannequin and set monochrome red, fog, and an orange practical lamp as the only other hue. Refs 50–51.
- **Betrayer:** near-black, with a single hard cyan rim from behind-below and a flat-shaded faceted mesh. Ref 53.
- **Raid:** a warm hallway with LED cove strips, then flashlight cones (`SpotLight` from the rifle) in the dark room. Refs 54–55.

### 7.3 Renderer settings
```js
renderer.toneMapping = THREE.AgXToneMapping;   // or ACESFilmic; must roll highlights off softly
renderer.toneMappingExposure = 0.9;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
// Post (pmndrs/postprocessing): N8AO (aoRadius 0.5, intensity 2) → DepthOfField → Bloom (threshold 0.85, intensity 0.6, mipmapBlur) → Vignette (offset 0.3, darkness 0.6) → Noise (opacity 0.03, film grain) → ChromaticAberration (0.0006 at edges only)
```
- **Recommended for final quality:** because characters are near-static and every frame is pre-rendered, use **`three-gpu-pathtracer`** for final frames (128–512 samples per frame, with denoise). Keep the raster pipeline above for previews. Path tracing gives the soft global-illumination bounce and the glossy mannequin reflections that make the references look like Unreal or Blender.
- **Real motion blur on SWEEP moves:** accumulate 8–16 sub-frames per output frame across the shutter (180° = 1/50 s at 25 fps). CREEP shots need no blur.
- **Grade:** lift nothing. Crush blacks to 0.0–0.01, a gentle S-curve, a slight cyan in the shadows and neutral highlights, saturation ×0.9, except in register C.

---

## 8. 2D graphic system (overlays and cutaways)

### 8.1 Dateline and name label
- **Font:** a geometric bold sans (Inter Bold / Manrope ExtraBold / Gilroy-like), white `#F4F4F4`.
- **Glow:** a soft white outer glow (blur 6 px, 60%), plus a **dark-red outer glow** (`#8E0F14`, blur 14 px, 70%) behind it.
- **Position:** bottom-left, with the left edge at **≈5–9% of the width** and the baseline at **≈84% of the height**. Cap height is **≈5% of the frame height** (≈40 px at 818). *(measured from refs 02, 22)*
- **Faint crosshair grid** behind the text: hairlines at 15% white, spanning ~260×120 px around the label.
- **Animate in by scramble:** 8–12 frames of random glyphs (`A–Z 0–9 > < Û Ñ`) resolving left to right into the real text (refs 17, 23 show mid-scramble). Hold it 2–3 s, then scramble out or cut.
- Datelines: "Virginia, 2008" / "England, 2015" / "2015". Name labels: an alias on its first appearance.

### 8.2 Source index
- `[n]` sits bottom-left at x≈4 px, y≈808 px, in a tiny white sans at ~10 px, 70% opacity, on every shot that is backed by a source. When showing a document, add the full citation: `[18] ; source.org - Document title (2015)`. The numbers map to a description source list.

### 8.3 Documents and headlines
- **Paper documents:** an off-white paper texture, a serif typeface, filmed at a steep angle with a **macro lens and very shallow DOF**, a slow slide across, and a **yellow highlighter swipe** (`#F3E33A`, 80%, multiply) animating left to right over the key phrase in ~0.4 s. Grey vignette.
- **Online headlines:** a light-grey page (`#E9EAEC`), a bold italic sans or serif headline, key words highlighted yellow, a slow push or slide, chromatic aberration at the edges.
- **Write your own documents and headlines as fictionalised reconstructions, or cite real public documents accurately.** Never fabricate a real outlet's headline.

### 8.4 Audio-quote card
- Background: a dark, red-tinted, heavily blurred image (a hooded or hat silhouette).
- Speaker alias in bold white top-left of the text block ("Alias:").
- The quote types on word by word in a small white sans, synced to the audio.
- A **red waveform line** (`#E0245E`) across the lower third reacts to the audio amplitude.
- Duration: the length of the clip, 10–45 s.

### 8.5 Red-grid motion graphics
- **Background:** black with a perspective grid floor (red lines `#5A0E12` at 40%) and a red radial glow at the right or bottom edges.
- **Nodes:** white flat icons (a hooded hacker, a server, a building, a laptop) with a white bold label under each.
- **Links:** thin white lines that draw on, with a **red pulse** travelling along them.
- **The camera** slowly dollies and tilts in 3D over the grid; this is three.js too, not flat 2D.
- **Chapter card:** "Chapter N:" (small, ~3% of the height) above the title (bold, ~6.5% of the height), centred, with white glow and scramble-in, on the grid. Preceded by 1–2 s of black.

### 8.6 Maps
- Dark ocean, mid-grey land, white borders, the highlighted region brighter, a red grid overlay and a dateline bottom-left. Use Natural Earth GeoJSON (public domain), extruded slightly in three.js.

---

## 9. Audio

- **Narration:** a calm male or female documentary voice at ~165 wpm. Speech peaks sit at **≈ −16 dBFS** and the film's integrated loudness is **≈ −18 LUFS** (LRA 5.6) *(measured on 2:00–6:00)*.
- **Music bed:** dark ambient or synth pulses, sitting **≈12–20 dB under the voice** (gaps fall to −28 to −40 dBFS *(measured)*). Swell into chapter cards, then drop out for the raid's first second.
- **Foley sells the 3D:** keyboard clacks on every typing insert, a phone vibration, a mouse click, a door bang, boots, rifle rattle, a hard-drive whir, a distant street ambience under exteriors and room tone under interiors.
- **Graphics:** glitch blips on text scramble, a soft whoosh on node links and a low boom on chapter cards.
- **Dramatised dialogue:** processed as a phone call (band-pass 300–3,400 Hz), tagged "AI generated voice" on screen.

---

## 10. Build pipeline

```
project/
  film.json          # the whole film as data
  script.md          # VO with [shot] markers
  CREDITS.md         # every asset + licence + URL
  assets/{models,textures,hdri,audio,ui}/
  src/
    scenes/          # one module per location: buildBedroomA(), buildLobby()...
    characters/      # mannequin factory: makeMannequin({outfit, pose})
    camera/moves.js  # CREEP_PUSH, ORBIT_FROZEN, FLY_THROUGH... (deterministic, take t∈[0,1])
    fx/              # wireframeBuild, scramble text, fisheye, glitch
    graphics/        # redGrid, nodeDiagram, docInsert, quoteCard, chapterCard, dateline
    render.js        # renderFrame(i): deterministic, no Date.now(), no Math.random() without a seed
  tools/export.mjs   # Puppeteer: renderFrame(i) → PNG sequence → ffmpeg
```

**Example `film.json` shot:**
```json
{
  "id": "c1_s07",
  "start": 128.4, "dur": 4.2,
  "register": "A",
  "location": "bedroomA",
  "characters": [{"id": "hackerA", "outfit": "red_tee_jeans", "pose": "seated_typing", "micro": ["typing_loop", "breath"]}],
  "camera": {"move": "CREEP_PUSH", "lens": 50, "fstop": 2.8,
             "from": [1.2, 1.15, 2.4], "to": [1.1, 1.12, 2.15], "target": "hackerA.head",
             "handheld": 0.1, "speedTier": "CREEP"},
  "lighting": "night_bedroom",
  "overlays": [{"type": "nameLabel", "text": "D3F4ULT", "in": 0.3, "hold": 2.5}, {"type": "sourceIndex", "n": 4}],
  "vo": "He starts learning all that he can about how computers work.",
  "sfx": ["keyboard_clack_loop", "room_tone_night"]
}
```

**Render:** 1920×818 at 25 fps, with PNG frames → `ffmpeg -framerate 25 -i f_%05d.png -i mix.wav -c:v libx264 -crf 16 -pix_fmt yuv420p -c:a aac -b:a 256k out.mp4`. For path tracing, render overnight; at that point every frame is a still.

---

## 11. Originality and ethics

- Don't use fern's name, intro, logo, red-grid exact layouts or sponsor segments. Use your own channel identity (choose your own accent colour if you like; red is common, not owned).
- **Real people:** do **not** build lookalike 3D faces of real individuals. The mannequin device covers depictions of real people (faceless, identified only by name label and outfit). Archival footage of real people needs a licence or fair-use justification. Don't generate fake footage, fake quotes or fake headlines of real people or outlets.
- Dramatised dialogue must be labelled (the "AI generated voice" or "reconstruction" tag) and must be grounded in sourced accounts.
- Logos and seals (agencies, brands) are replaced by fictional equivalents in the 3D sets.
- All downloaded assets go in `CREDITS.md`. CC-BY assets get attribution in the video description.

---

## 12. QA checklist (Gemini must verify every item with rendered stills)

- [ ] Every person is a glossy faceless mannequin **with crisp specular highlights and visible environment reflections** on the head.
- [ ] Every garment shows a fabric texture at 100% zoom (weave or twill, plus folds).
- [ ] No surface uses a flat colour without a texture (outside registers C, D and E).
- [ ] Median mean luma across the 3D frames is 0.15–0.30, blacks ≤0.01 and corners darker than the centre.
- [ ] Every 3D shot has camera motion; CREEP shots move ≤1.5% of the frame width per second, and SWEEP shots are only used on arrivals and frozen-moment beats.
- [ ] Each scene follows the coverage pattern (§6.4) with at least 2 macro inserts with shallow DOF.
- [ ] Each chapter's peak includes a frozen-moment ORBIT sequence (3+ angles on one still pose).
- [ ] Datelines and name labels scramble in, sit bottom-left with a red glow, and carry `[n]` source tags.
- [ ] The frame is 1920×818 at 25 fps, VO ≈165 wpm, music ≥12 dB under the voice.
- [ ] Chapters have black → card → place + year dateline, and each ends on a cliffhanger sentence.
- [ ] `CREDITS.md` lists every asset; no real logos and no real-person likeness.

## 13. Common mistakes to avoid

- **Matte clay mannequins.** They must be glossy plastic, or the look collapses into "untextured placeholder".
- **Characters walking around and gesturing.** This style freezes them, and the camera carries the motion.
- **Static locked-off cameras.** Even a 6 s hold drifts.
- **Over-bright, evenly lit rooms.** Use motivated low-key lighting, with large areas falling into near-black.
- **Clean empty sets.** Add clutter, wear, cables and readable screens.
- **Fast cuts in the 3D scenes.** The montage energy belongs to the archive and graphics layers; the 3D breathes at 3–6 s.
- **Glossy fabric or plastic-looking clothes.** Fabric is rough, with a sheen, and the mannequin skin is the only glossy thing.
- **Text that pops in plainly.** Every label scrambles in.
- **16:9 framing.** Compose for 2.35:1, with characters off-centre on thirds and lots of negative space.

---

## 14. Reference stills (`refs/`, all 1920×818 from the source film)

| # | File | What to learn |
|---|---|---|
| 01 | `01_wireframe_build_in_exterior` | A wireframe plus point cloud assembling the building in black void |
| 02 | `02_crane_topdown_dateline` | Top-down crane on the entrance plaza, a small walking figure, the "2015" dateline with red glow |
| 03 | `03_high_angle_through_glass_entry` | Shooting through steel and glass framing; the mannequin enters the frame edge |
| 04 | `04_ots_phone_in_hand` | Over-the-shoulder onto the phone in the hand, glossy collar, DOF |
| 05 | `05_macro_phone_screen_unknown_number` | Macro on a self-made call UI, shallow DOF |
| 06 | `06_low_angle_hero_suit` | Low-angle hero of the suit mannequin, glass wall, reflections on the head |
| 07 | `07_topdown_through_glass_floor` | God's-eye view through a glass balustrade, slow vertical drift (10.7 px/s) |
| 08 | `08_macro_phone_at_ear` | Macro: glossy plastic ear and hand holding the phone |
| 09 | `09_wide_low_angle_tile_floor` | Wide on the tiles, the figure in the lower third, negative space; "AI generated voice" tag top-right |
| 10 | `10_symmetric_frontal_lobby` | A symmetrical institutional wide with a curtain wall behind |
| 11 | `11_street_police_car_tableau` | Street arrest tableau: police car, distant realistic officers, mannequins in hoodies |
| 12 | `12_dark_map_locator` | Dark map with a red grid; the start of the MAP_DIVE |
| 13 | `13_wireframe_city_flythrough` | Wireframe terraces mid-flight with banking roll |
| 14 | `14_textured_terraced_street` | The same street resolved into photoreal brick, overcast HDRI |
| 15 | `15_fly_to_window_transition` | Fly-through approaching the lit window (motion blur) |
| 16 | `16_bedroom_monitor_glow` | Night room lit by a purple monitor, RGB tower, hoodie fabric |
| 17 | `17_name_label_scramble` | Frozen pose (hand on head, phone) with the name label mid-scramble |
| 18 | `18_macro_desk_props_dof` | Macro props on the desk, extreme bokeh, name label |
| 19 | `19_red_grid_stylised_void` | Register C: the mannequin at a desk in red-grid void with floating red particles |
| 20 | `20_chapter_card_grid` | Chapter card on the black-and-red grid |
| 21 | `21_exterior_window_dateline` | House exterior at dusk, a lit window, "Virginia, 2008" |
| 22 | `22_room_wide_dateline` | Inside after the fly-through: wide bedroom, mural wall, dateline |
| 23 | `23_behind_shoulder_name_label` | Behind-the-head onto dual monitors, red tee weave, label scramble |
| 24 | `24_dog_insert_shallow_dof` | Real textured dog insert, foreground chair blur |
| 25 | `25_three_quarter_back_room` | 3/4 back wide: bookshelves, poster, the full room dressed |
| 26 | `26_red_lowkey_profile` | Low-key red-lit profile, the plastic taking on the coloured light |
| 27 | `27_macro_hand_on_mouse` | Glossy mannequin hand on a gaming mouse, RGB keys bokeh |
| 28 | `28_ecu_keyboard_hands` | ECU of the fingers on an RGB keyboard, a razor-thin focus plane |
| 29 | `29_red_grid_node_diagram` | Botnet node diagram: white icons, white links, red grid |
| 30 | `30_black_void_spotlight_stage` | Register D: spotlight pools on a black floor, figure at a desk |
| 31 | `31_front_medium_with_dog` | **Best mannequin + clothing material ref** (glossy skin, cotton tee, denim) |
| 32 | `32_wide_room_dog_foreground` | A wide with a soft foreground occluder (the dog) |
| 33 | `33_hard_drive_foreground_insert` | Stakes object (hard drive) in the foreground, typing hands behind |
| 34 | `34_profile_screen_glow` | A dark profile lit only by the red screen glow |
| 35 | `35_wireframe_interior_build_in` | Wireframe apartment furniture assembling before the reveal |
| 36 | `36_warm_daylight_apartment` | Warm blinds daylight, wood, sofa; the warm palette exception |
| 37 | `37_office_high_angle_blue` | Blue office, high angle, pendant lamps in the foreground |
| 38 | `38_foliage_foreground_office` | Shooting through out-of-focus plant leaves |
| 39 | `39_backlit_window_ecu` | ECU against a blown window, the blue shirt mannequin |
| 40 | `40_studio_set_silhouettes` | Interview set: cyclorama, lights, camera, black silhouette crew |
| 41 | `41_fisheye_webcam_pov` | Fisheye webcam POV, circular vignette |
| 42 | `42_map_dateline_region` | UK map, highlighted county, "2015" dateline |
| 43 | `43_hoodie_bright_window_room` | Day interior: green hoodie fleece texture, door, window light |
| 44 | `44_split_two_rooms_cutaway` | Dollhouse split: two rooms, two hackers in one frame |
| 45 | `45_high_angle_room_overhead` | High-angle overhead of the room, wooden floor, the figure on the phone |
| 46 | `46_tactical_team_living_room` | Realistic tactical officers (faces hidden), low-key |
| 47 | `47_suit_on_couch_dark` | The suit mannequin slumped on a couch in the dark: posture acting |
| 48 | `48_topdown_desk_night` | Top-down at night onto the desk and the mannequin head |
| 49 | `49_dark_room_window_wide` | Isolation wide: a moonlit window grid, the figure small |
| 50 | `50_red_tunnel_dream` | Register C: red monochrome tunnel, red mannequin |
| 51 | `51_topdown_alley_red` | Red top-down alley, small walking figures, orange lamp |
| 52 | `52_ots_alley_confrontation` | Over-the-shoulder confrontation with the low-poly figure |
| 53 | `53_lowpoly_faceted_betrayer` | Faceted dark betrayer with a cyan rim, arms crossed |
| 54 | `54_tactical_hallway_stack` | Raid: tactical stack at the door, warm hallway, cove LEDs |
| 55 | `55_tactical_doorway_flashlight` | Flashlight-lit rifle entering the room |
| 56 | `56_frozen_hands_on_head` | **Signature frozen pose**, the camera orbiting at 164 px/s |
| 57 | `57_ots_decrypt_bar_screen` | Orbit continues behind the head onto the decrypt progress bar |
| 58 | `58_hallway_arrest_wide` | Wide corridor: the mannequin led out between agents |
| 59 | `59_gloved_hand_hard_drive` | Payoff insert: a gloved hand takes the hard drive |
| 60 | `60_prison_cell_medium` | Orange jumpsuit mannequin behind bars |
| 61 | `61_prison_block_wide` | Wide cell block, teal and sodium light |

*The reference film's archival footage of real people, its sponsor segment and real agency seals were deliberately not extracted.*
