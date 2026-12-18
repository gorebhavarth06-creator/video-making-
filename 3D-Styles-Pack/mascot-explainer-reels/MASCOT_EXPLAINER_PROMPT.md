# Mascot Explainer Reels: Gemini three.js Master Prompt

> **How to use:** paste this whole file into Gemini (Antigravity / Gemini 4 Neon) together with the `refs/` folder (57 stills, 1080×1920) and your topic. Gemini must look at **every** reference before writing code. *(measured)* = measured frame by frame from the four reference reels. *(approx.)* = estimated by eye.
>
> **Reference reels** (all by one creator):
> - **R1:** "How your phone keyboard really works": https://www.instagram.com/reel/DeZ-ddqMWFE/ (78.6 s, 279 words, 30 fps)
> - **R2:** "Every RAM size explained, ep. 1: 4 GB": https://www.instagram.com/reel/Dfnc9OphEMP/ (65.3 s, 225 words, 30 fps)
> - **R3:** "How to read a processor's name": https://www.instagram.com/reel/DfrdxmWMhY4/ (115.1 s, 387 words, 30 fps)
> - **R4:** "Why build the biggest building in history?": https://www.instagram.com/reel/DgSLa9rh9Y3/ (92.4 s, 323 words, 60 fps)
>
> **The format in one line:** a fast, friendly tech explainer. A **2D cartoon mascot narrator lives in the bottom third**, the **top fifth is a word-by-word caption** with a design-tool "selection box" around the key word, and the **middle is a clean 3D or 2.5D visual explainer that changes about every 1.2 s**. Each visual is either product renders on black, an everyday analogy built as an object, a data card, or (for big-world stories) a full-bleed dusk 3D world.

---

## 0. The non-negotiables

1. **Three fixed screen zones** *(measured at 1080×1920)*:
   - **Caption band:** y ≈ 300–420 px (16–22% of the height), centred.
   - **Visual stage:** y ≈ 430–1350 px (22–70%).
   - **Mascot:** a bust from the head top at ≈ 1400 px (73%) down to the bottom edge, cropped at the chest. It is roughly centred and drifts left or right between poses so it never covers the visual's focal point.
2. **The mascot changes pose about every 1 second**: every **0.85–1.33 s** *(measured: 59, 77 and 90 pose swaps in R1–R3)*. Each swap is a **2–3-frame dissolve between pre-drawn poses** *(measured, median change length 3 frames)*. Between swaps it lip-syncs and blinks. Every pose **acts out the line**: thumbs-up on "all good", hands on cheeks on "freezes", holding the RAM stick on "RAM", a stopwatch on "slower", a game controller on "games", a facepalm on "dollars".
3. **The middle visual changes about every 1.2–1.5 s** *(measured: R1 1.19 s, R2 1.21 s, R3 1.51 s)*, but it **builds on itself**. The same scene accumulates (the desk fills with tabs, the zones grow, the cards fan out) rather than cutting to unrelated pictures.
4. **Captions build word by word in sync with the voice.** Spoken words are grey, the current word is white bold, and **one key word per phrase gets a blue selection box with two round handles** (top-left and bottom-right), exactly like a selected object in a design tool.
5. **Every abstract idea becomes a physical everyday analogy object**: RAM = a **desk**, the disk = a **drawer**, the processor = a **kitchen**, cores = **cooks**, cache = the **counter**, CPU tiers = **plane seat classes**.
6. **Background:** pure black `#000000` (R2, R3) or near-black `#101010` with a faint 1-px grid (R1) for product and tech topics. For big-world stories (R4), a **full-bleed stylised 3D world at dusk** (purple-orange sky, aerial three-quarter view).
7. **Voice pace is fast and conversational**: **3.39–3.59 words/s** *(measured)*, so **≈ 210 wpm**. Reels run 65–115 s.
8. **Every data visual carries a tiny grey source or disclaimer line** (e.g. "Zones drawn visible. On a real iPhone they are invisible.", "1 square = 256 MB", "intel.com, Compare Products", "Illustration: speeds in the Cinebench R23 ratio").
9. **Always end on a CTA that names a person or a choice**: "send this to the friend who blames autocorrect", "that's the next episode, follow so you don't miss it", "a stroke of genius or the biggest mistake of his career? Tell me in the comments!" The final visual is a mock social UI (a DM, a comments panel, a follow button) being tapped.
10. **1 of 1 / originality:** design **your own mascot** (§4). Don't copy the reference boy (brown quiff, green goggles, red tee). Don't use the creator's handle or tool name. Real brands only appear when the topic is about them, shown factually (§11).

---

## 1. Script: how they are written

### 1.1 Measured shape
| Reel | Words | Duration | Words/s | Format |
|---|---|---|---|---|
| R1 keyboard | 279 | 78.6 s | 3.59 | "Hidden mechanism" |
| R2 RAM 4 GB | 225 | 65.3 s | 3.46 | "Series episode, buyer's guide" |
| R3 processor name | 387 | 115.1 s | 3.39 | "Myth-bust + learn to decode" |
| R4 mega-factory | 323 | 92.4 s | 3.53 | "Big news, why it matters" |

### 1.2 The beat formula (use for every topic)
| Beat | % of runtime | What it does | Reference lines |
|---|---|---|---|
| **HOOK** | 0–7% | A surprising, concrete claim about something **in the viewer's hand or life**, using "your/you". Or a series title + episode, a myth the viewer believes, or a giant claim + "but the craziest part isn't…". | "Every key on your iPhone keyboard is smaller than your thumb, and you still hit the right letter almost every time." / "This is an i7 laptop. And this is an i5. If you say the i7 is faster, unfortunately, you're wrong." / "…the biggest building in human history, but the craziest part isn't its size." |
| **QUESTION** | ~7% | One short question that the viewer is now asking. | "So how is that possible?" / "Why?" |
| **TWIST ANSWER** | ~10% | A one-sentence answer that sounds like a paradox. | "Because the keys you see are not the keys you touch, and the ones you touch change size while you type." / "Because i7 on its own means nothing." |
| **OPEN LOOP** (optional) | — | Promise a payoff at the end. | "Let me teach you to read a processor's name. It's as easy as child's play. And at the end, we'll come back to these two laptops." |
| **SCENARIO** | 15–25% | "Imagine you're…": a concrete everyday moment, then the mechanism step by step. | "Imagine you're texting a friend and you've just typed T-I-M." / "You find a really cheap laptop, so you buy it. You open one tab, all good. Three tabs, it lags. Five tabs and a YouTube video, the screen freezes." |
| **ANALOGY** | 15–20% | "X is your computer's desk." Map each technical part to one part of the analogy and keep using it. | "RAM is your computer's desk… paging moves it to a drawer, your disk… except the drawer is hundreds of times slower than the desk." / "The processor is the kitchen… the cores are the cooks… the cache is the counter right next to them." |
| **NUMBERS + PROOF** | 15–20% | Real numbers, origin story, authority. | "a comfortable button needed 44 pixels, and the whole screen was only 320 pixels wide." / "…the engineer who made that keyboard tells the story in his book, and Apple later patented it." |
| **BONUS / QUIZ** | 5–10% | "And it comes with a second trick." / "Quick test: Core i5-1235U, work or gaming? The U gives it away." / practical how-to ("Check three things…"). | |
| **REFRAME PAYOFF** | ~5% | Restate the hook as a new understanding of yourself or the world. | "So you're not that accurate with your thumbs. Your keyboard is quietly moving the target to where your thumb was about to land." |
| **CTA** | last 2–4 s | Follow + a share target or an A/B question. | (see §0.9) |

### 1.3 Sentence rules
- **Short sentences: 4–14 words**, often fragments: "Three tabs, it lags." "One terawatt." "Numbers don't lie." "The catch?"
- **Second person throughout** ("your thumb", "you open one tab").
- **One idea per sentence, one visual per phrase** (2–5 words ≈ 0.6–1.5 s).
- **Numbers always come with a comparison**: "100 million square feet… almost three times Central Park, 15 times the Pentagon." / "a big new game asks for 16 gigabytes, four times this."
- **Spell out tiny actions** so the visual can show them: "the invisible zone around the E gets bigger, and the zones around it get squeezed."
- **Contrast words** drive the rhythm: "but", "except", "because", "so", "then".
- **Mild playful asides:** "Hmm." "It's as easy as child's play." "HX is a monster."
- **Hedge claims about people's plans:** "by his count", "he says", "Musk's forecast".
- **Series hook:** "first episode is on 4 GB… that's the next episode."
- Target **220–390 words** (65–115 s at ~3.5 w/s).

---

## 2. Caption system (exact)

- **Font:** a rounded geometric sans, such as **Figtree / Outfit / Plus Jakarta Sans** (the reference looks like a Gilroy- or Figtree-style face). Use bold for the current word and regular for others.
- **Size:** cap height ≈ 42 px and line height ≈ 60–64 px at 1080 width *(approx., from crops)*. Max **2 lines, ~2–6 words** per caption page.
- **Position:** centred horizontally; first line centred at **y ≈ 360 px (18.75% of the height)**, with the second line below *(measured)*.
- **Colours:**
  - already-spoken words: grey `#6E6E6E`, regular weight;
  - **current word:** white `#FFFFFF`, bold, appearing the instant it is spoken;
  - unspoken words are **not shown yet**.
- **The selection box (signature):** one key word per page (the noun, number or punchline) gets a **1.5–2 px blue rectangle** `#3D77D1` *(measured ≈ rgb 61,119,209)*. It has **≈ 6 px padding**, a faint blue fill (~12%), and **two filled blue circular handles, ≈ 16 px diameter with a 2 px white stroke**, at the **top-left and bottom-right corners**. The keyword stays white bold while boxed. The box draws on in ~4 frames and **stays** until the page clears.
- **Page clears** after punctuation or 5–6 words, with no fade (a hard swap).
- **Emoji may replace or join a word inline:** "your 👍 thumb" (R1, 3.5 s).
- **Quoted terms** keep their quotes and get the box: `"time"`, `"timw"`.

---

## 3. The middle visual: kinds of explainer visuals

All of these are built in **three.js** (with `CSS2DRenderer` or troika-three-text for labels). They sit on black unless the reel is in world mode.

| Code | Visual | How it looks | Refs |
|---|---|---|---|
| `MACRO_3D` | Photoreal macro of the real object | Low camera, shallow DOF, warm rim light, a cartoon-real **thumb** entering from the side or bottom (a stylised 3D finger: skin SSS, glossy nail), and a key "pop" magnifier | 01–04, 08, 14 |
| `LAYER_STACK` | Exploded layers ("what you see" vs "what you touch") | Two or more parallel planes in perspective, thin leader lines + small grey labels, the hidden layer in **gold `#E9B23A` glowing tiles** | 05–07, 40 |
| `UI_MOCK` | Recreated phone or desktop UI | Dark-mode UI, crisp, drawn as a canvas texture on a plane: keyboard, message thread, search box, a frozen Chrome window, comments panel | 09, 10, 19, 37, 57 |
| `DATA_PANEL` | Terminal-style data list | Monospace rows, highlighted row, small header, source line | 10 |
| `MEASURE` | Measurement overlay | Dashed boxes with tick rulers, `=` spacers, percentage labels on keys (0%, 96%) | 11, 12 |
| `DOC_CARD` | Real document or patent figure | White card, line art, a highlight on the key region | 13 |
| `PRODUCT_RENDER` | Hero product on black | Photoreal PBR (RAM stick, laptop, CPU), soft top light, slow 5–10° rotation, size labels on a stack | 15–17, 20 |
| `STATE_METER` | Device + live meter | A laptop with a vertical RAM meter that goes green → yellow → red, the screen freezing, a spinning loader | 18, 19 |
| `ANALOGY_OBJECT` | **The analogy built as an object** | A white desk with a grid top (1 square = 256 MB), windows placed on it as tiles, a drawer sliding out underneath; or a kitchen with a chip die | 21–24, 30 |
| `SPEED_RATIO` | Big comparison number | Huge white `×450` with two small speed labels (8,377 MB/s vs 18.6 MB/s) | 25 |
| `FAIL_TINT` | Failure state | The whole visual tints red and darkens (RAM full, "slows to a crawl") | 26 |
| `RACE` | Side-by-side race | Two laptops, counters racing up %, a crown on the winner | 27 |
| `SPEC_CARDS` | Spec cards fan out | Light-cyan cards `#BFEFFF` with black spec text, the active card bright and the others dimmed | 28, 34, 35 |
| `DECODE_TEXT` | Name decoded | Monospace product name with **each segment colour-coded**: tier green `#4ADE80`, generation yellow `#FACC15`, rank purple `#C084FC`, suffix red `#F87171`; the active segment bright and the rest dim, with a label under it | 29, 32–36 |
| `ZOOM_INSIDE` | Dive into the object | Push into the chip until the die fills the frame | 30, 31 |
| `TIMELINE` | Year or generation timeline | A thin line with dots and the active year glowing yellow | 33 |
| `QUIZ` | Check or cross | A green check on one option and a red slash on the other | 36 |
| `WORLD` | Full-bleed stylised 3D world at dusk (R4) | An aerial three-quarter view of a huge site, a purple-orange sky, lit windows, a dark green landscape | 39–57 |
| `WORLD_OVERLAY` | 3D infographics floating in the world | Gold 3D numbers with rolling digits, a neon question mark, ring gauges (75%), tower bar charts, light beams, a crowd of instanced robots, a measuring tape, a shopping cart stamped "MAXED OUT", balance scales | 46–53, 57 |
| `SCALE_COMPARE` | Overlay a known landmark | "×2.7 Central Park", a city outline under the site | 41, 46 |
| `MAP_PIN` | Region map at night | Glowing borders, a pin | 43 |
| `SPACE` | Earth from orbit, satellites, sun flare | | 54, 55 |
| `CTA_UI` | Social UI being tapped | A profile with a follow button, a DM thread, a comments panel with a typed reply and a cursor | 57 |

**Visual rules:**
- **The stage builds up:** keep the same scene for a whole section (8–25 s) and add, highlight or transform elements on each phrase. Cut to a new scene only when the analogy or topic changes.
- **Highlighting is done with light, not arrows**: the active element glows (gold, blue or green) and everything else dims to ~35%.
- **Labels:** 11–14 px grey `#9A9A9A` or white, small caps optional, with **thin 1 px leader lines** ending in a dot.
- **Motion:** elements pop in with a quick scale overshoot (0 → 1.06 → 1 over ~8 frames), slide 20–40 px, or dissolve *(approx.)*. 3D objects rotate slowly (≤10°/s). Camera moves are short pushes or dollies, not long flights. In world mode, use a slow drone drift of the aerial camera.
- **Transitions:** mostly hard cuts or **morphs**: a RAM stick turns into the desk, a chip zooms into its die, the floor grid becomes the building.

---

## 4. The mascot narrator (design your own, but keep the mechanics)

### 4.1 What the reference does (mechanics to copy)
- **A 2D cartoon bust** in a polished, soft-shaded vector style (Memoji-like): big friendly head, expressive eyebrows, a smile with visible teeth, hands with clear fingers, a solid-colour tee. Clean lines, soft gradient shading, a small drop shadow on the arms.
- **One signature accessory** that becomes the brand (the reference wears reflective green goggles all the time).
- **Pose library ≈ 40+ poses** *(approx.)*: point up, point at the visual, thumbs-up, two thumbs, a peace sign (which doubles as a "two" count), an open-palm wave, "stop" palm, shrug, hands on cheeks (shock), a facepalm, hand on chin (thinking), arms crossed, flexing (for "monster"), hands up (mind-blown), rubbing hands, counting on fingers (3, 4, 5), "tiny gap" fingers, a salute or shield over the eyes ("the sun shines"), covering the eyes ("invisible"), a finger-gun at the viewer ("follow").
- **Prop poses**: the mascot **holds a mini version of the subject**: the RAM stick, a phone, a folder ("drawer"), a stopwatch ("slower"), a game controller ("games"), a price card.
- **Mouth:** lip-sync with 4–6 visemes. **Blinks** every 2–4 s.
- **Swap:** a 2–3-frame crossfade between poses, sometimes with a slight horizontal shift (±40 px) toward the side where the visual's focus is *(measured)*.

### 4.2 Your mascot (fill in before building)
Gemini: make a **character sheet** first and keep it consistent across all poses:
- name, age vibe, hair shape (silhouette must differ from the reference's brown quiff), skin tone;
- **signature accessory** (pick one: headphones, a cap with an icon, round glasses, a hoodie with a logo, a bandana, a robot sidekick);
- tee colour = your brand colour (not red unless you choose it; the caption box stays blue or your accent);
- 3 expressions × 40 poses + 10 prop poses.

### 4.3 Building it in code (choose one)
- **A. SVG part rig (recommended, fully code):** split the character into layers (torso, head, hair, accessory, brows ×2, eyes, mouth visemes, left arm upper/lower/hand, right arm…). Each pose = a JSON preset of part transforms + hand-shape IDs. Render to a `CanvasTexture` on a screen-space plane above the 3D scene. Deterministic and consistent.
- **B. Sprite atlas:** draw or generate each pose as a transparent PNG at 900×900 (same scale and crop for every pose), with separate mouth and eye overlays for lip-sync. Load as an atlas.
- **C. Toon 3D:** a rigged stylised 3D bust with `MeshToonMaterial` + an outline pass, posed via bone presets. This is heavier; only use it if the brand wants 3D.

**Lip-sync:** drive visemes from word timings (vowels → open, m/b/p → closed, f/v → teeth) or from audio amplitude.

**Pose timing rule:** schedule one pose per **caption page** or every **0.8–1.4 s**, whichever is shorter, with the pose chosen by the **verb or emotion of that phrase** (see §1). Never hold a pose longer than 2.5 s.

---

## 5. Lighting and look

**Black-stage mode (R1–R3):**
- Background `#000000` (or `#101010` + a 1 px grid at 4% white, 60 px spacing, as in R1).
- Products: PBR with a studio HDRI (Poly Haven "studio_small"), key from top-left, a soft rim, **no visible floor**. A contact shadow is optional.
- UI planes: emissive, unlit, crisp; sRGB textures at 2× resolution.
- Analogy objects are clean, slightly stylised (rounded edges, white lacquered desk, dark grid tiles).
- Accent colours: gold glow `#E9B23A`, selection blue `#3D77D1`, success green `#22C55E`, warning yellow `#EAB308`, fail red `#EF4444`, spec-card cyan `#BFEFFF`.
- Bloom only on the glowing highlights (threshold 0.8, intensity 0.5).

**World mode (R4):**
- **Sky:** a dusk gradient of deep indigo `#2A2F5E` at the top → violet `#6B4A7A` → orange-pink `#E39A6B` at the horizon *(approx.)*, plus thin clouds and a few stars.
- **Ground:** stylised-realistic aerial textures (fields, forest, dirt) at a low sun angle; buildings with warm emissive windows and lit perimeter lights.
- **Camera:** 30–40° down-angle aerial, slow drift.
- Gold 3D numbers use metallic `MeshStandardMaterial` (metalness 1, roughness 0.25) with an emissive edge.
- Gauges and holograms: emissive with bloom.
- Mean frame brightness is darker than daylight; the mascot pops because the world is moody.

---

## 6. Timing grid

- Output: **1080×1920, 30 fps** (R4 used 60; 30 is fine).
- **Caption page:** ~0.6–1.8 s.
- **Mascot pose:** 0.85–1.33 s.
- **Visual change:** 1.2–1.5 s, rebuilding the same scene.
- **Scene change (new analogy or setting):** every 8–25 s.
- **End:** the CTA UI holds ~2–3 s after the last word.

---

## 7. Audio

- **VO:** one bright, friendly narrator at ~210 wpm with natural pace changes and a smile in the voice. Speech averages **≈ −16 dBFS** *(measured: −15.9 to −16.6)*; integrated loudness is ≈ **−17 LUFS** (R2).
- **Bed:** light upbeat music + SFX, sitting **≈ 7–11 dB under the voice** (gaps measured at −22.9 to −26.5 dBFS).
- **SFX on every visual event:** a soft pop on each element appearing, a click on taps, a whoosh on morphs, a tick on counters, a "ding" on checkmarks, a low thud on the big number, and keyboard taps.
- Gaps between sentences are short (10–22% of the runtime is non-speech).

---

## 8. Build pipeline

```
project/
  script.md         # VO text with [visual] and {pose} cues
  vo.wav + words.json   # word timestamps (faster-whisper word_timestamps or TTS alignment)
  film.json         # scenes → beats → visuals, captions, poses (all timed to words)
  mascot/           # SVG parts or PNG atlas + poses.json + visemes
  assets/           # GLB products (Sketchfab CC0/CC-BY, Poly Pizza), HDRIs (Poly Haven), textures (ambientCG)
  src/
    captions.js     # word-by-word page builder + selection box
    mascot.js       # pose scheduler, dissolve, lip-sync, blink
    visuals/        # MACRO_3D, LAYER_STACK, UI_MOCK, ANALOGY_OBJECT, DECODE_TEXT, WORLD...
    render.js       # renderFrame(i): deterministic, seeded randomness only
  tools/export.mjs  # Puppeteer → PNG frames → ffmpeg + audio mix
  CREDITS.md        # every downloaded asset + licence
```

**Example `film.json` beat:**
```json
{
  "t": [11.86, 13.18],
  "vo": "RAM is your computer's desk.",
  "caption": {"keyword": "desk"},
  "pose": "hold_prop:ram_stick",
  "visual": {"type": "ANALOGY_OBJECT", "scene": "ram_desk", "action": "morph_stick_to_desk",
             "labels": [{"text": "RAM = DESK", "anchor": "desk.top", "leader": true}],
             "source": "1 square = 256 MB"},
  "sfx": ["whoosh_soft", "pop"]
}
```

**Render:** `ffmpeg -framerate 30 -i f_%05d.png -i mix.wav -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k out.mp4`.

---

## 9. QA checklist

- [ ] The caption sits at 16–22% of the height; words appear exactly when spoken; past words are grey, the current word white bold; one blue selection box with two handles per page.
- [ ] The mascot stays in the bottom ~27%, changes pose every ≤1.4 s, each pose matches the phrase, lip-syncs, blinks, and swaps with a 2–3-frame dissolve.
- [ ] The middle visual changes every ~1.2–1.5 s, builds on the same scene, and every number has a visual.
- [ ] Every abstract term has a physical analogy object, used consistently.
- [ ] Every data visual has a tiny grey source or disclaimer line.
- [ ] The VO is 3.4–3.6 words/s; the hook lands in the first sentence; there is a question within 8 s; the CTA names a person or an A/B choice.
- [ ] Background is pure black or near-black with a faint grid, or a dusk world for big-world stories.
- [ ] The mascot is original (not the reference boy), and all assets are logged in `CREDITS.md`.

## 10. Mistakes to avoid

- **A static mascot or slow pose changes.** Its constant acting is half the energy.
- **Full-sentence captions or captions that appear before the words are spoken.**
- **A new unrelated picture every second.** Build and transform one scene per section instead.
- **Abstract diagrams without an everyday analogy.**
- **Busy backgrounds behind product shots.** Black is the stage.
- **Numbers read out without a comparison.**
- **Long intros or "In this video…".** The first sentence must be the hook.
- **A plain "follow for more".** Name a friend to send it to, or ask an either/or question.

## 11. Originality and accuracy

- Design an **original mascot** with a different silhouette, accessory and colour from the reference.
- Don't use the creator's name, handle, tool URL or exact phrasing; write new scripts.
- Real products and companies may be shown when the topic is about them, factually and with sources. Don't invent quotes. Hedge forecasts ("he says", "by his count").
- Never use real people's faces or likenesses; refer to them by name in the VO only.
- Keep the tiny on-screen source lines honest.

---

## 12. Reference stills (`refs/`, 1080×1920)

| # | File | What to learn |
|---|---|---|
| 01 | `01_r1_macro_3d_keyboard_key_pop` | 3D macro keyboard, gold-lit keys, shallow DOF, a magnified key pop |
| 02 | `02_r1_annotation_label_touch_zone` | A thin leader line + a tiny grey label on a 3D scene |
| 03 | `03_r1_macro_thumb_closeup` | A stylised 3D thumb filling the frame; tiny disclaimer lines at the bottom |
| 04 | `04_r1_magnified_key_overlay` | A flat keyboard close-up with a magnified key bubble + touch crosshair |
| 05 | `05_r1_layered_see_vs_touch` | Exploded layers: "what you see" above, the hidden layer below |
| 06 | `06_r1_gold_zone_layer_reveal` | The hidden layer lit with a gold highlight square |
| 07 | `07_r1_invisible_zone_projection_lines` | The full gold layer revealed with a disclaimer line |
| 08 | `08_r1_hit_region_macro_thumb` | Macro hit region, gold key, label "hit region" |
| 09 | `09_r1_phone_mockup_texting` | A phone UI mock with a message thread |
| 10 | `10_r1_prediction_data_panel` | A keyboard with % on keys + a terminal-style data panel |
| 11 | `11_r1_zone_grows_percent_labels` | The zone measurement view, percentages on keys |
| 12 | `12_r1_dashed_measure_same_size` | Dashed measurement boxes + "=" spacers; mascot peace sign |
| 13 | `13_r1_patent_figure_card` | A document/patent figure card with a highlighted region |
| 14 | `14_r1_character_preview_pop` | A finger press with the letter pop-up; the mascot covering its eyes |
| 15 | `15_r2_product_stack_size_labels` | A stack of products with size labels on black |
| 16 | `16_r2_hero_product_render_angle` | A hero product render + small model label + scale row |
| 17 | `17_r2_price_tag_card_character_prop` | A price-tag card; the mascot holding a prop |
| 18 | `18_r2_laptop_meter_red_lag` | A laptop + vertical RAM meter turning yellow |
| 19 | `19_r2_frozen_screen_state` | A frozen screen + red meter; the shock pose |
| 20 | `20_r2_character_holds_real_object` | The mascot holding a mini RAM stick, the product above |
| 21 | `21_r2_analogy_desk_reveal` | The RAM stick becoming a desk (the analogy morph) |
| 22 | `22_r2_analogy_desk_grid_units` | The desk with a grid top (1 square = 256 MB), the OS taking half |
| 23 | `23_r2_analogy_desk_filling_tabs` | The desk filling with tab tiles |
| 24 | `24_r2_analogy_drawer_slide_out` | The drawer (disk) sliding out under the desk; the mascot holding a folder |
| 25 | `25_r2_speed_ratio_x450_card` | Desk vs drawer speeds, dimmed scene |
| 26 | `26_r2_red_failure_tint` | Everything tinted red: "slows to a crawl" |
| 27 | `27_r3_two_laptop_benchmark_race` | Two laptops racing with % counters + a crown |
| 28 | `28_r3_spec_cards_fan_out` | Cyan spec cards fanned out |
| 29 | `29_r3_name_decoded_colour_mono` | A product name in monospace, each segment colour-coded |
| 30 | `30_r3_analogy_kitchen_chip_macro` | A chip on a board ("the kitchen") |
| 31 | `31_r3_inside_die_zoom` | Zooming into the die; the "Inside," keyword box |
| 32 | `32_r3_tier_cards_row` | Tier badges in a row, the active one bright |
| 33 | `33_r3_generation_timeline` | The generation timeline, the active year in yellow |
| 34 | `34_r3_suffix_u_card` | Suffix spec cards: "U means it saves battery", the active card bright |
| 35 | `35_r3_suffix_spec_cards` | The "HX is a monster" card + the flexing pose |
| 36 | `36_r3_quiz_check_and_cross` | A quiz: green check for work, a controller prop for games |
| 37 | `37_r3_search_ui_typing` | A search UI being typed into |
| 38 | `38_r3_thin_laptops_cooling_compare` | Two laptop silhouettes compared ("But careful…") |
| 39 | `39_r4_world_aerial_dusk_establish` | World mode: aerial site at dusk, purple-orange sky |
| 40 | `40_r4_exploded_layer_stack` | A holographic exploded stack of process layers over the site |
| 41 | `41_r4_scale_compare_city_overlay` | The site placed over a city for scale |
| 42 | `42_r4_hero_sign_closeup` | A ground-level close-up of the building facade |
| 43 | `43_r4_map_locator_pin` | Night map with glowing borders |
| 44 | `44_r4_measuring_tape_prop` | A 3D measuring tape stretching across the empty site |
| 45 | `45_r4_rolling_counter_number` | A rolling counter: 100,000,000 sq ft |
| 46 | `46_r4_multiplier_compare_landmark` | "×2.7 Central Park" landmark tiling |
| 47 | `47_r4_money_number_3d` | Gold 3D "16.8" with money stacks |
| 48 | `48_r4_neon_question_mark` | A neon question mark hologram on "Why build…" |
| 49 | `49_r4_shopping_cart_maxed_out` | A shopping cart + supplier shelves |
| 50 | `50_r4_tower_bar_compare` | A tower bar chart with the Earth icon |
| 51 | `51_r4_light_beam_drama` | A light beam from the site ("this is where it gets dizzying") |
| 52 | `52_r4_instanced_crowd_count` | An instanced crowd of robots + 1,000,000,000 |
| 53 | `53_r4_percent_gauge_ring` | A gold 75% gauge ring |
| 54 | `54_r4_space_satellite_earth` | A satellite over Earth |
| 55 | `55_r4_globe_network_links` | A globe with an orbital network |
| 56 | `56_r4_rocket_check` | A rocket with a green check ("about reusable rockets") |
| 57 | `57_r4_comment_ui_cta` | Balance scales + a comments panel being typed into (the CTA) |

*Frames showing the creator's own profile and other users' avatars were deliberately not extracted.*
