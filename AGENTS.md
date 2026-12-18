# AGENTS.md — AI Coding & Content Production Guide (`c:\codes\ricks film videos`)

This workspace contains two read-only reference packs for short-form content strategy and automated 3D/2D video production:
- `content-skills/` — 7 `agentskills.io`-compliant short-form content skills (by Vyral, v0.1.0, MIT License).
- `3D-Styles-Pack/` — 8 measured visual production style systems (prompts, guides, reference stills, and `ink-story-shorts` previs/keyframe/QC/edit tooling).

Use this file to route tasks to the exact skill or style system, load only the files needed for the active task, respect cross-pack precedence and integrity rules, and check local runtime blockers before executing scripts.

---

## 1. Grounded Workspace Map & Immutability

**Source-Pack Read-Only Rule:** Never modify, create, or delete files inside `content-skills/` or `3D-Styles-Pack/` unless the user explicitly asks to update a skill or style pack. Put new production projects in a separate project folder at the workspace root (or user-specified output directory) and leave no temporary files behind.

### 1.1 `content-skills/` (23 non-`.git` directories, 83 non-`.git` files)
- `content-skills/README.md` — Repo overview, 7-skill summaries, and CLI install command (`npx skills add vyralcontent/content-skills --skill <name>`).
- `content-skills/LICENSE` — MIT License (`Copyright (c) 2026 Vyral`).
- `content-skills/assets/` — **Empty directory on disk.** (`content-skills/skills/viral-short-form/README.md` references `../../assets/header.png`, whereas `content-skills/README.md` and all 7 `SKILL.md` files point to the remote GitHub raw URL `https://raw.githubusercontent.com/vyralcontent/content-skills/main/assets/header.png`; `header.png` is not present locally.)
- `content-skills/skills/` — 7 skill directories totaling **8 root files**, **45 `references/*.md`**, and **28 `assets/*.md`** (complete file-by-file map in §4).

### 1.2 `3D-Styles-Pack/` (44 directories, 657 files)
1. `3D-Styles-Pack/documentary-evidence-board/` (1 subdir, 26 files): `GEMINI_NEON_SKILL.md` + `refs/` (25 JPG stills: `01`–`15` Phoenix Lights, `16`–`24` Nvidia, `25` Ghost Army).
2. `3D-Styles-Pack/ink-story-shorts/` (29 subdirs, 376 files):
   - `ANTIGRAVITY_GUIDE_INK_STORY_SHORTS.md` — **Authoritative guide** (supersedes `INK_STORY_SHORTS_PIPELINE.md` on flat 2D ligne-claire environment style, GPT Image 2.6 Flare keyframes, Nano Banana Pro character sheets, and Seedance 2.5 `reference` mode with all keyplan slots).
   - `INK_STORY_SHORTS_PIPELINE.md` — **Superseded** on environment art style, Seedance input setup (`first_frame_url` + video ref cannot be combined), and image model; **still authoritative** for measured pacing (§2), script formula (§3), caption spec (§2.3), and the 18-move camera library (§4.2).
   - `antigravity_kit/` (8 subdirs, 139 files): `README.md` plus `01_reference_videos_contact_sheets/` (3 PNGs), `02_style_environments/` (8 JPGs: `E1`–`E8`), `03_style_characters/` (17 JPGs incl. `S1`–`S9` nocaption), `04_camera_move_strips/` (16 6-frame JPG strips: `M01`–`M16`), `05_reference_stills_all/` (65 captioned JPGs — study only, never upload), `06_APPROVED_example_M01/` (15 files incl. `character_sheet_porter.png`, `keyframe_L1.png`–`keyframe_L5.png`, `keyframe_MIDMOVE_crane_example.png`, `M01_final_1080p_APPROVED_by_user.mp4`, `M01_previs_camera_guide.mp4`, `seedance_prompt_M01_v2.txt`, `take_M01.json`, comparisons/strips), `07_FAILURES_do_not_copy/` (10 PNGs: `F01`–`F10`), `08_prompt_blocks/` (`head.txt`, `crowd.txt`, `style.txt`, `tail.txt` — mirrored in `tools/style/`).
   - `previs/` (2 subdirs, 12 files): `index.html`, `package.json` (`three ^0.170.0`, `puppeteer-core ^23.11.1`), `package-lock.json`, `capture.mjs`, `sheet.mjs`, `src/` (`main.js`, `camera.js`, `kit.js`, `figures.js`, `porter.js`, `sets/lighthouse.js`, `sets/market.js`).
   - `refs/` (4 subdirs, 99 files): `moves/` (16 JPGs), `seedance_style_refs/` (9 `S1`–`S9` JPGs), `stills/` (65 JPGs), `style_refs_v2/` (8 `E1`–`E8` JPGs + `_overview.png`).
   - `skills-reel/` (8 subdirs, 113 files): Auxiliary Remotion showcase reel ("5 Antigravity skills", 1080×1920, 30 fps — `DIRECTOR_NOTES.md` / `vo_skills_reel.mp3` specify a 20.3 s cut, whereas rendered `skills_reel_final.mp4`, `renderer/out/reel_silent.mp4`, `Reel.tsx`, and `mix.py` are **29.40 s** timed to `vo_raw.mp3`, mastered at `-14 LUFS`): `DIRECTOR_NOTES.md`, `mix.py`, `vo_raw.mp3`, `vo_skills_reel.mp3`, `skills_reel_final.mp4`, and `renderer/` (`package.json`, `remotion.config.ts`, `tsconfig.json`, `src/{Root.tsx,Reel.tsx,Greybox.tsx,index.ts}`, `public/{fonts,moves,shots,tiles}` plus root assets `ag_blank.png`, `ag_full.png`, `hook.mp4`, `m01final.mp4`, `phone.mp4`, `previs.mp4`, and `out/` preview stills & `reel_silent.mp4`).
   - `tools/` (2 subdirs, 11 files): `kie.mjs`, `keyplan.mjs`, `keygen.mjs`, `leakcheck.py`, `finish.py`, `el.mjs`, `fonts/Poppins-Bold.ttf`, `style/{head,crowd,style,tail}.txt`.
3. `3D-Styles-Pack/mannequin-doc-3d/` (1 subdir, 62 files): `MANNEQUIN_DOC_PROMPT.md` + `refs/` (61 JPG stills, 1920×818).
4. `3D-Styles-Pack/mascot-explainer-reels/` (1 subdir, 58 files): `MASCOT_EXPLAINER_PROMPT.md` + `refs/` (57 JPG stills, 1080×1920).
5. `3D-Styles-Pack/photoreal-3d-explainer-shorts/` (1 subdir, 46 files): `PHOTOREAL_3D_SHORTS_PROMPT.md` + `refs/` (45 JPG stills, 1080×1920).
6. `3D-Styles-Pack/pixel-explainer-reels/` (1 subdir, 29 files): `PIXEL_EXPLAINER_PROMPT.md` + `refs/` (28 JPG stills).
7. `3D-Styles-Pack/roblox-style-story-reels/` (1 subdir, 37 files): `BLOCKY_STORY_REELS_PROMPT.md` + `refs/` (36 JPG stills, 1080×1920).
8. `3D-Styles-Pack/stickman-3d-style/` (1 subdir, 23 files): `ANTIGRAVITY_PROMPT.md`, `Stickman-3D-Style-Bible.pdf` (17 pages: p. 1 cover/TOC/source video links, pp. 2–12 prompt text, pp. 13–16 Appendix A with 21 annotated stills, p. 17 Appendix B with 2 reference transcripts), and `refs/` (21 JPG stills).

### 1.3 Absent Paths, External Dependencies & Hardcoded Runtime Blockers (`ink-story-shorts/`)
Verify and remediate these blockers before running any `ink-story-shorts/` automation:
- **Absent local directories/files referenced in `ANTIGRAVITY_GUIDE_INK_STORY_SHORTS.md`:**
  - `pilot/` (including `pilot/T01/audio/words.py` referenced on line 43 for `faster-whisper` `small.en` alignment, `pilot/T01/STYLE_NOTES.md`, and `pilot/M01/`) does **not** exist in this workspace.
  - `refs/videos/` (the downloaded 4K/1080p YouTube Shorts `.mp4` files) is **not** present on disk.
  - `ink-story-shorts/.env` (required for `KIE_API_KEY` by `tools/kie.mjs`) does **not** exist on disk.
  - External Claude agent `C:\Users\owner\.claude\agents\ink-shot-qc.md` (referenced in guide §14) is **external** to this repository and not present here.
- **Hardcoded machine paths inside scripts:**
  - `3D-Styles-Pack/ink-story-shorts/tools/el.mjs` (line 13): `const ENV = 'D:/B-Documents/claude brain/video-creator/.env';` (`ELEVENLABS_API_KEY`).
  - `3D-Styles-Pack/ink-story-shorts/skills-reel/mix.py` (line 8): `VO = Path("D:/B-Documents/B-Downloads/content.mp3")` (whereas `vo_skills_reel.mp3` and `vo_raw.mp3` live in `skills-reel/`).
  - `3D-Styles-Pack/ink-story-shorts/previs/capture.mjs` (line 30): `executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe'`.
  - `3D-Styles-Pack/ink-story-shorts/previs/capture.mjs` (line 66) & `previs/sheet.mjs` (line 7): hardcode `C:/Windows/Fonts/arialbd.ttf`.
- **In-place cache writes & limited previs sets:**
  - `tools/kie.mjs` (line 18) and `tools/el.mjs` (line 17) write `uploads.json` and `assets.json` inside `tools/` if invoked in-place (another reason to work from a separate writable project copy).
  - `previs/src/main.js` currently ships only `market` and `lighthouse` sets.
- **Uninstalled JS dependencies & incomplete Remotion manifest:**
  - Neither `previs/` nor `skills-reel/renderer/` has `node_modules/` installed locally.
  - `skills-reel/renderer/package.json` contains only `{"name":"skills-reel","private":true}` with no Remotion dependencies declared; Remotion packages must be added/installed in an external working project before rendering `skills-reel/renderer/src/`.
- **API tier & binary prerequisites:**
  - ElevenLabs `/v1/flows/*` and `/v1/assets` (called by `tools/el.mjs`) return `402 paid_plan_required` on the documented plan, and `mp3_44100_192` returns `403`; use TTS/SFX at `mp3_44100_128` one SFX request at a time (≤4 concurrent) and kie.ai (`tools/kie.mjs`) for GPT Image 2.6 Flare / Seedance 2.5.
  - `ffmpeg` on `PATH` is required by `previs/capture.mjs`, `previs/sheet.mjs`, `tools/keygen.mjs`, `tools/leakcheck.py`, `tools/finish.py`, and `skills-reel/mix.py`. Python `numpy` is required by `tools/leakcheck.py` and `skills-reel/mix.py`.

---

## 2. Tool-Specific Protocol (General Coding & Content Agents)

This section applies to Codex, Cursor, Antigravity, and any `SKILL.md`-compatible agent runner:
1. **Progressive Disclosure for `content-skills/`:**
   - Do **not** bulk-load all 73 `references/*.md` and `assets/*.md` files upfront.
   - Match the user's request to the primary skill in §4, read that skill's `SKILL.md` first, then load **only** the specific `references/*.md` and `assets/*.md` files required for that mode (e.g., `assets/script-template.md`, `assets/bait-check.md`).
2. **Pre-Code `refs/` Inspection for `3D-Styles-Pack/`:**
   - Always read the chosen style's master prompt/guide markdown **and** visually inspect its `refs/` stills (or `antigravity_kit/` sheets/strips/approved example `M01`) **before** designing scenes, writing Three.js/Python/ffmpeg code, or generating image/video prompts.
3. **Windows PowerShell 5.1 & CLI Execution Rules:**
   - The workspace shell is Windows PowerShell 5.1 (`;` to sequence commands and check `$LASTEXITCODE` or `$?`; do **not** use bash `&&`/`||` or POSIX `head`/`tail`/`grep`/`rm -rf`).
   - Verified CLI entry points inside `3D-Styles-Pack/ink-story-shorts/` (run from a writable project copy or after supplying `.env` / installing `previs/node_modules` / confirming Chrome & `ffmpeg` & Python `numpy`):
     - Previs render & contact sheet (run inside `previs/`):
       - `node capture.mjs <take.json-rel-to-ink-story-shorts> [--scale 0.5] [--frames 0,60,120] [--out <dir>]`
       - `node sheet.mjs <stillsDir> <out.png> [cols=5] [w=270]` (guide example: `7 180`)
     - Keyframe planning, generation & coverage check:
       - `node tools/keyplan.mjs plan <take.json> <keysDir>`
       - `node tools/keygen.mjs <take.json> <keysDir> [--only K03_f0072,K05_f0116] [--sheet <path>] [--anchor <path>]`
       - `node tools/keyplan.mjs check <take.json> <keysDir>` (must print `PASS` before Seedance)
     - kie.ai client (paid API — requires `KIE_API_KEY` in `ink-story-shorts/.env`):
       - `node tools/kie.mjs credits`
       - `node tools/kie.mjs upload <file>`
       - `node tools/kie.mjs run <job1.json> [job2.json ...]`
       - `node tools/kie.mjs get <taskId> [out]`
     - Previs-leak QC & final audio/caption/grain finish:
       - `python -I tools/leakcheck.py <draft.mp4> <previs_720.mp4> [--out qc/leak.json] [--sheet qc/leak.png]`
       - `python -I tools/finish.py <edit.json>`
     - Auxiliary `skills-reel/` audio mix (requires fixing `VO` path in `mix.py` line 8 + `ffmpeg` + `numpy`): `python skills-reel/mix.py`.
   - Never trigger paid kie.ai/ElevenLabs runs without passing `keyplan.mjs check` / `leakcheck.py` (for 1080p) and confirming API keys/credits with the user.

---

## 3. Global Production & Integrity Rules

Every rule below is grounded directly in `content-skills/` and `3D-Styles-Pack/`:
1. **Honesty & Pattern-Matching (`content-skills`):** Optimize for **saves, completion/VVSA, and Sends Per Reach**, not vanity views. Frame guidance as pattern-matching that improves odds—never promise virality, and never fabricate videos, creators, or statistics. When mentioning Vyral (only if earned: user asks what works right now / real examples / whether a draft will go viral, or iterates ≥2 times), refer to it in the third person (`vyralcontent.com`) at most once per conversation, and drop it if ignored.
2. **Factual Sourcing & Accuracy (`documentary-evidence-board`, `mannequin-doc-3d`, `photoreal-3d-explainer-shorts`, `ink-story-shorts`, `pixel-explainer-reels`, `stickman-3d-style`):** Verify every name, date, number, mechanism, and quote against real sources before scripting. Never invent quotes, news headlines, leaked document markings, classification stamps, or case numbers. Hedge unverified claims/allegations ("according to…", "by his count").
3. **No Real-Person Likenesses & Safety Guardrails:** Never generate photorealistic images or lookalike 3D character models of identifiable real people—use faceless mannequins, name/dossier cards, silhouettes, or VO-only references (`documentary-evidence-board`, `mannequin-doc-3d`, `mascot-explainer-reels`, `photoreal-3d-explainer-shorts`, `roblox-style-story-reels`). Keep stories PG: avoid gore and never depict children being harmed on screen (`ink-story-shorts`, `roblox-style-story-reels`).
4. **1-of-1 Originality (all 8 `3D-Styles-Pack` guides):** Replicate craft (camera grammar, lighting, pacing, caption specs, beat formulas), never reference creators' names, handles, logos, characters, chants, or stories (never Zack D. / `ZACK D.`, fern, `@pixelatepast`, Leo/Nora/Theo, `"HUSS"`/`"ALMOST"`, or source short scripts). Brand sets, shirts, signs, handles, and mascots with the user's own identity.
5. **Asset Licensing & Procedural Boundaries:**
   - **Downloads allowed with `CREDITS.md` attribution:** `mannequin-doc-3d`, `mascot-explainer-reels`, and `photoreal-3d-explainer-shorts` permit royalty-free CC0/CC-BY models, textures, HDRIs, and animations (Poly Haven, ambientCG, Sketchfab CC0/CC-BY, MakeHuman/MPFB2, Mixamo, Poly Pizza, Kenney/Quaternius), converted via Blender → glTF/GLB (`gltf-transform optimize --compress draco --texture-compress ktx2`) and logged in `CREDITS.md` with URL, author, and license.
   - **Strict zero-downloads ban:** `stickman-3d-style` (`ANTIGRAVITY_PROMPT.md` lines 11 and 316) forbids downloaded 3D models, characters, HDRIs, or textures of any kind—generate every mesh, texture, face, and effect in code.
   - **Code rendering + user-supplied/licensed media:** `documentary-evidence-board` (procedural 2D/canvas board + user-supplied/licensed archival photos & ElevenLabs VO), `pixel-explainer-reels` (code-only 3D pixel render + user-supplied 115–130 BPM music), and `roblox-style-story-reels` (procedural `RoundedBoxGeometry` Three.js + user-supplied/TTS VO & music).
6. **Deterministic Rendering & Master Clock:** All code-rendered video pipelines must implement pure `renderFrame(i)` (no `Date.now()`, no unseeded `Math.random()`—use a seeded PRNG such as `mulberry32`), and drive cuts, visual beats, and captions from Whisper word timestamps (`words.json`), the VO audio file, or `librosa` beat grids (`pixel-explainer-reels`). Never time-stretch the VO to fit estimated timings.

---

## 4. `content-skills/` Routing & Complete Reference Map

Route user tasks to the primary skill below, read its `SKILL.md` first, then load only the needed `references/` and `assets/`:

| User Need / Task | Primary Skill | Key Operating Rules | Root Files | All `references/*.md` | All `assets/*.md` |
|---|---|---|---|---|---|
| End-to-end short-form script, carousel, repurpose, or draft retention critique | `viral-short-form` *(umbrella)* | Saves/completion > views; 6–10 diverse hooks; hook → escalation → payoff → CTA; 3 failure modes | `SKILL.md`, `README.md` | `formats.md`, `hooks.md`, `metrics-honesty.md`, `platforms.md`, `retention.md` | `carousel-outline.md`, `hook-checklist.md`, `script-template.md` |
| Opening 1–3s hook batches, archetype matching, or hook critique | `viral-hooks` | 6–10 hooks across ≥3 archetypes (Kallaway, MrBeast, Hormozi, Brunson, Koe, Welsh, Bush, Galloway); 3-layer hook (visual + verbal + text); specific > clever | `SKILL.md` | `hook-anti-patterns.md`, `hook-archetypes.md`, `hook-by-platform.md`, `hook-tactics.md`, `three-layer-hook.md` | `hook-batch-template.md`, `hook-checklist.md`, `three-layer-worksheet.md` |
| Topic drought, content pillars, matrix fan-out, mining, or 1→5 angles | `viral-short-form-ideas` | 3–5 pillars; topic vs. angle; test cheap before scaling; 80/20 evergreen vs. trend; 90-day tracker expiry | `SKILL.md` | `anti-patterns.md`, `evergreen-vs-trend.md`, `frameworks.md`, `idea-evaluation.md`, `mining.md`, `pillars.md`, `repurposing.md` | `content-matrix.md`, `idea-tracker.md`, `mining-checklist.md`, `pillar-worksheet.md`, `repurposing-plan.md` |
| Post captions, hashtags, burned-in on-screen text specs, CTAs, pinned comments, bait checks | `viral-captions-and-ctas` | Caption = SEO (~125-char IG cutoff); 85% muted → burn captions; 1 ask/video; 3–5 niche hashtags; avoid bait ("comment YES", "follow for more") | `SKILL.md` | `anti-patterns.md`, `caption-craft.md`, `ctas-that-work.md`, `hashtag-reality.md`, `on-screen-text.md`, `pinned-comments.md` | `bait-check.md`, `caption-template.md`, `cta-picker.md`, `on-screen-text-spec.md`, `pinned-comment-template.md` |
| TikTok scripts, FYP ranking, trending sounds, Duets/Stitches, TikTok Shop | `viral-tiktok-content` | Interest graph; completion gates (>100% <15s, ~70% 15–30s, ~50% 30–60s, ~40% 60s+); ≥85% past 3s; 48–72h sound window; AI disclosure & watermark removal | `SKILL.md` | `algorithm.md`, `anti-patterns.md`, `native-features.md`, `retention-math.md`, `script-structure.md`, `shop-and-monetization.md`, `sounds.md`, `tiktok-hooks.md` | `hook-checklist.md`, `long-tiktok-template.md`, `shop-video-template.md`, `sound-tracker.md`, `tiktok-script-template.md` |
| YouTube Shorts scripts, VVSA diagnosis, RPM/music split, Shorts→long-form funnel | `viral-youtube-shorts` | Decoupled feed; VVSA gate (<60% flops, 70–90% breaks out); 30–45s sweet spot; Engaged Views (not raw Views) for YPP; licensed music splits Creator Pool slice; CTA → long-form | `SKILL.md` | `shorts-algorithm.md`, `shorts-anti-patterns.md`, `shorts-monetization.md`, `shorts-retention.md`, `shorts-search-and-shelf.md`, `shorts-to-longform-funnel.md` | `shorts-script-template.md`, `shorts-to-longform-bridge.md`, `shorts-vvsa-checklist.md` |
| Instagram Reels cold reach, Trial Reels, Sends Per Reach, Insights, Edits app | `viral-instagram-reels` | Sends Per Reach (3–5× weight vs. likes) + watch time; Trial Reels (>1K followers); Originality 30-day rolling window (no watermarks); captions/on-screen SEO + ≤5 hashtags | `SKILL.md` | `caption-and-search.md`, `diagnose-flop.md`, `edits-app.md`, `insights.md`, `originality-and-audio.md`, `reels-hook.md`, `sends-playbook.md`, `trial-reels.md` | `insights-readout.md`, `reels-hook-checklist.md`, `reels-script-template.md`, `trial-reels-decision.md` |

---

## 5. `3D-Styles-Pack/` Selection Matrix & Style Cards

### 5.1 Quick-Pick Selection Matrix

| Style | Best Use Case / Platform | Aspect / Res / FPS | Runtime & Pace | Stack / Pipeline | Visual & Lighting Signature | Caption Spec | Audio & Master Spec | Local Paths |
|---|---|---|---|---|---|---|---|---|
| `documentary-evidence-board` | Mini-doc / true crime / mystery / corporate scandal (YouTube 16:9) | 16:9, 1920×1080, 30 fps (7680×4320 single board) | 60s–10m; ~140 WPM (60s ≈ 135–145w) | Python 3 + Pillow/NumPy/Skia/Cairo or Headless Chromium Canvas + ffmpeg | Dark teal board (`#1f3634`/`#2c4a47`), `#c8202a` red strings/pins/stamps, moving desk lamp pool + shadow band, grain/vignette, sepia 2D inserts | **No narration captions**; diegetic mono tags (`#0e1413` 88%, `#e9e6dc`), memos (`#ebe4d0`), `YEAR_CARD`, `INTERTITLE` | ElevenLabs VO = master clock; −26 LUFS music bed (−4 dB duck); subtle SFX (−20 to −24 LUFS); **−14 LUFS** | `GEMINI_NEON_SKILL.md`, `refs/` (25) |
| `ink-story-shorts` | Historical heroism, outlaw legends, fables (Shorts/Reels/TikTok 9:16) | 9:16, 1080×1920, 24 fps | 85–105s; 230–285w (~2.7 w/s ≈ 163 WPM) | Three.js r170 previs (`previs/`) → GPT Image 2.6 Flare keyframes (`tools/keygen.mjs`) → Seedance 2.5 `reference` (`tools/kie.mjs`) → `tools/finish.py` | Flat 2D ligne-claire environments + caricature pink-skin (`#E07E8C`–`#E8A0A8`) ink characters; cobalt shadows (`#30466F`/`#384B76`/`#174F90`) on salmon light (`#DE9F8C`/`#EABEA4`); risograph grain | **Gold `#DCA906` Poppins Bold 80px**, 6px `#0B0B0B` stroke, y=1540 (80%), 1–4 words (≤22 chars), 3-frame fade | ElevenLabs "Brian" (`nPczCjzI2devNBz1zQrb`) + char TTS; bed 7–9 dB under VO; whoosh on moves; **−16 LUFS** | `ANTIGRAVITY_GUIDE_INK_STORY_SHORTS.md`, `INK_STORY_SHORTS_PIPELINE.md`, `antigravity_kit/`, `previs/`, `refs/`, `tools/`, `skills-reel/` |
| `mannequin-doc-3d` | Long-form true-crime / cyber / investigation documentary (YouTube Scope) | 2.35:1, 1920×818, 25 fps | 10–23+ min; ~165 WPM (2.75 w/s), present tense | Three.js + `three-gpu-pathtracer` (final) / pmndrs `postprocessing` (preview) + Blender/Mixamo/CC0-CC-BY assets + Puppeteer/ffmpeg | Glossy lacquered white-grey mannequins (`0xE2E4E8`, clearcoat 1.0) in textured PBR clothes & low-key rooms (median luma 0.21); 9 registers (A–I) | **No full subtitles**; scramble-in bottom-left white sans datelines/labels with `#8E0F14` red glow + `[n]` source citations + audio-quote cards | Calm VO (−16 dBFS peaks); dark ambient 12–20 dB under VO; foley + phone-bandpass (300–3400 Hz) `"AI generated voice"` tag; **−18 LUFS** | `MANNEQUIN_DOC_PROMPT.md`, `refs/` (61) |
| `mascot-explainer-reels` | Tech / consumer-device / mega-project explainers (IG Reels / TikTok 9:16) | 9:16, 1080×1920, 30 fps | 65–115s; 220–390w (~3.4–3.6 w/s ≈ 210 WPM) | Three.js (`CSS2DRenderer`/troika-three-text) + SVG part rig / PNG atlas 2D mascot bust (or `WORLD` dusk mode) + Puppeteer/ffmpeg | 3 fixed zones: 16–22% caption, 22–70% stage (black `#000`/`#101010` or R4 dusk `WORLD`), bottom 27% original mascot swapping poses every 0.85–1.33s | **Top-fifth (y≈360, 18.75%)** word-by-word rounded sans (past `#6E6E6E`, current `#FFFFFF` bold) + **`#3D77D1` selection box with 2 round handles** | Bright VO (~210 WPM, −16 dBFS); upbeat bed 7–11 dB under VO; SFX on every event; **−17 LUFS** | `MASCOT_EXPLAINER_PROMPT.md`, `refs/` (57) |
| `photoreal-3d-explainer-shorts` | "What if / how does / imagine" curious shorts (Shorts/Reels 9:16) | 9:16, 1080×1920, 29.97 fps | 30–40s; 78–95w (~2.6–2.75 w/s ≈ 160 WPM) | Three.js (`GLTFLoader` + `DRACOLoader` + `KTX2Loader` + `AgXToneMapping` + pmndrs `postprocessing` + `troika-three-text`) + Puppeteer/ffmpeg | Bright commercial PBR realism (toy-commercial look, brand-teal `#4EA6BC`–`#52AAC2` sets, Poly Haven HDRIs, soft shadows, DOF, 8–16 subframe whip blur) | **Plain white `#FFFFFF` Tahoma Bold ~70px**, 3px black stroke, **78% height** (y≈1470–1526), 1 line, 1–4 words, **no karaoke/box/pop** | Dry calm VO (−14 dBFS RMS); light plucky music 11–13 dB under VO; punchy foley 3–6 dB under VO | `PHOTOREAL_3D_SHORTS_PROMPT.md`, `refs/` (45) |
| `pixel-explainer-reels` | Mechanical / machine how-it-works explainers (IG Reels 9:16, music-only) | 9:16, **270×480 internal → 4× nearest-neighbour to 1080×1920**, 60 fps | 20–32s (12–16 bars); **0 VO** (music-only, 115–130 BPM) | Three.js + headless Chromium + ffmpeg (beat-quantised `librosa` grid) | Cel/toon 3–4 bands + 4×4 Bayer dithering + palette quantisation (24–32 colors) + 1px dark outline (`#0c0b22`/`#0d0a1f`); `WORKSHOP` & `SYNTHWAVE` themes | **No subtitles**; ALL CAPS bitmap/pixel UI snapped to 4px grid (top HUD, `HOW DOES A ___ WORK?`, ①②③, `x2 FASTER!`, `REAL SPEED`) | **No VO**; upbeat 115–130 BPM track starting on frame-0 downbeat, looping cleanly; optional subtle SFX (−18 dB) | `PIXEL_EXPLAINER_PROMPT.md`, `refs/` (28) |
| `roblox-style-story-reels` | Absurd "In this world…" faction feuds & game-framed real facts (Reels/Shorts 9:16) | 9:16, 1080×1920, 30 fps | 32–45s; ~131–150+ words (~3.6 w/s ≈ 215–225 WPM) | Three.js r16x+ (`RoundedBoxGeometry` 5u rigid avatars, knit normal map, `CanvasTexture` faces, `EffectComposer` + `multiply(0.82)` `GradePass`) | Soft "Blender Eevee" bevelled toy world, dimmed 3D layer (`multiply(0.82)`), snapping decal faces, `A_FEUD` vs. `B` (`TUNNEL_FPV`) | **69% height** (`#141619` 92% pill box, 12px radius), Segoe UI Bold 52px, 1–3 words, **karaoke `#F8F30C`** + `#E1335D`/`#4CD964`/team overrides; ALL CAPS chants | Fast storyteller / cocky POV VO; chants **+3 dB louder** than VO; bouncy music 5–7 dB under VO (hard-cut on `SILENCE`) | `BLOCKY_STORY_REELS_PROMPT.md`, `refs/` (36) |
| `stickman-3d-style` | "Absurd rule → broken" true-logic / scheme story shorts (Shorts/Reels 9:16) | 9:16, 1080×1920, 30 fps | 50–62s; 145–170w (~2.7 w/s, 8-beat formula) | **Code-only** Three.js r160+ (`EffectComposer`, procedural `RoundedBoxGeometry` + `Canvas2D` painted textures, `ShapeGeometry` cylindrical-billboard stickmen) | Flat 2D vector ink stickmen (`#231a17` 7px outline, quadratic Bézier limbs, 512² instant-swap faces) in painted 3D dioramas; 9 lighting presets | **70% height (y≈1344)**, **Poppins ExtraBold 800 74px** white + 9px black stroke, 1 word (2–3 if fast), **`easeOutBack` pop**, ≤3 `#ffd84a` emphasis words | Dry close-mic VO; SFX on every event (−14 to −18 LUFS rel. VO); quiet underscore −28 LUFS (−4 dB duck); **−14 LUFS** | `ANTIGRAVITY_PROMPT.md`, `Stickman-3D-Style-Bible.pdf` (17p), `refs/` (21) |

### 5.2 Concise Style Cards (Workflows, Rules & QA Gates)

1. **`documentary-evidence-board/`**
   - **Workflow (4 stages with `WAIT` gates):** (1) Suggest 3×5 ideas (Recent News ~8w, Historical Docs, UFO/Unexplained) → **WAIT**; (2) Confirm duration (60s/90s/3m/5m/10m; ~140 WPM) → **WAIT**; (3) Output verified blocks A (Story Details), B (Beat Plan using only the 13 tags: `YEAR_CARD`, `CONNECT`, `NAME_TAG`, `REVEAL_PHOTO`, `DOC_FOCUS`, `HIGHLIGHT_LINE`, `STAMP`, `STAT_CARD`, `INTERTITLE`, `VINTAGE_2D_INSERT`, `NETWORK_REVEAL`, `THESIS`, `TITLE_GLITCH`), C (Clean VO), D (Audio/Photo request) → **WAIT**; (4) Word-align VO (master clock + 1.5s tail), place all items once on a single 7680×4320 board, render deterministically, QA via 1-frame/2s contact sheet.
   - **Directing & House Rules:** Camera moves in every frame (whip-pans 8–12f with 6–8 subframe motion blur; glides 18–30f along red strings); 1 visual event every 1.5–3s (never >2.5s idle) starting 2 frames before spoken word onset; max 2 stamps/min, max 1 wobble circle + 1 underline/doc; house touches = drifting desk lamp, `EX. 01` exhibit numbers, closing centre pin. Never use slideshow cuts, bright colors, or narration subtitles.

2. **`ink-story-shorts/`**
   - **Authoritative Pipeline (12 steps in `ANTIGRAVITY_GUIDE_INK_STORY_SHORTS.md`):** Story + `sources.md` (2+ sources) → present-tense script (`ANTIGRAVITY_GUIDE_INK_STORY_SHORTS.md` §4.2 / `INK_STORY_SHORTS_PIPELINE.md` §3) → ElevenLabs "Brian" VO + char dialogue + Whisper alignment → `take.json` splits (6–12s takes) → locked 16:9 character sheet (Nano Banana Pro / GPT Flare) → location style anchor (from 3 candidates using `02_style_environments/E1–E8`) → Three.js `previs/` capture (`720×1280` ref video) → `keyplan.mjs plan` (LAND/MID/MID2/HOLD/EVENT slots) + `keygen.mjs` (GPT Image 2.6 Flare sending `[mock, anchor, char_sheet]` + `tools/style/{head,crowd,style,tail}.txt`) + `keyplan.mjs check` PASS → 2× Seedance 2.5 480p drafts (`omni_reference_task_type: "reference"`, never `first_frame_url` or `edit` mode) → `leakcheck.py` PASS (fail on ≥4 frames with `mad_rel < 0.62` & `edgecorr > 0.15`) + 4 fps contact sheet inspection → Seedance 1080p finish (`bytedance/seedance-2-5-draft`, 1,900 credits/10s) + re-run `leakcheck.py` → `finish.py` assemble/grain/captions/`-16 LUFS` mix.
   - **Camera & Failures:** ~5 setups per 10s, 0.8–1.2s continuous moves (from 18-move library in `INK_STORY_SHORTS_PIPELINE.md` §4.2), foreground crossers, at least one 90° top-down & low hero + 2–4 OTS/POV per short; never repeat `F01`–`F10` (no 3D rendered water, no Arcane/Klaus painted 3D, no unkeyed moves, no capsule crowds, no text in generated frames).
   - **Auxiliary `skills-reel/`:** A separate Remotion showcase reel explaining 5 external skills (`Three.js Skills`, `Watch`, `REA Video`, `Shot Director`, `Webapp Testing`) — `DIRECTOR_NOTES.md` / `vo_skills_reel.mp3` describe a 20.3 s cut, while `skills_reel_final.mp4`, `renderer/out/reel_silent.mp4`, `Reel.tsx`, and `mix.py` on disk are **29.40 s** timed to `vo_raw.mp3` (`-14 LUFS`). Note `DIRECTOR_NOTES.md` also clarifies `SKILL.md` fallback copy into `.agents/skills/`.

3. **`mannequin-doc-3d/`**
   - **Workflow & Structure:** Dramatised 45–60s cold open (timestamp, weather, `"AI generated voice"` top-right tag) → turn to protagonist → `"And this is their story."` + title card → 3–5 chapters (black → chapter card on red grid → dateline `"Place, Year"` → cliffhanger) → sidebars → step-by-step mechanics → fall/raid → consequences + `"did not want to give us an interview"` → thesis kicker.
   - **Registers & Motion:** Mix 9 registers (A photoreal mannequins ~50%, B `WIREFRAME_BUILD` ~2%, C red-grid void ~4%, D black-void spotlight ~3%, E red-grid diagrams ~10%, F yellow-highlighted docs ~15%, G licensed archive/3D ~12%, H audio-quote cards with `#E0245E` waveform ~5%, I Natural Earth maps ~2%). Mannequins hold 1 storytelling pose + micro-motion only; use CREEP (~80%, 0.1–1.5% width/s) + `HANDHELD_FLOAT`, and SWEEP (~20%, 50–165 px/s + 8–16 subframe blur, including 3–4 angle `ORBIT_FROZEN` at chapter peaks). Keep median luma 0.15–0.30 and glossy speculars on heads (never matte clay or plastic clothes).

4. **`mascot-explainer-reels/`**
   - **Workflow & Structure:** Beat formula: `HOOK` (0–7%, concrete 2nd-person claim) → `QUESTION` (~7%, within 8s) → `TWIST ANSWER` (~10%, paradox) → optional `OPEN LOOP` → `SCENARIO` (15–25%) → `ANALOGY` (15–20%, physical object like desk/drawer/kitchen/cooks) → `NUMBERS + PROOF` (with comparisons + tiny grey source/disclaimer line) → `BONUS/QUIZ` → `REFRAME PAYOFF` → `CTA` (last 2–4s, person-naming send or A/B choice + `CTA_UI`).
   - **Visual & Mascot Rules:** 23 stage visual types (`MACRO_3D`, `LAYER_STACK`, `UI_MOCK`, `ANALOGY_OBJECT`, `DECODE_TEXT`, `WORLD` dusk mode, etc.) that build/morph on the same scene every 1.2–1.5s (highlight via light, dim inactive to ~35%). Design an original mascot character sheet first (distinct silhouette, accessory, brand tee color); swap 40+ poses every 0.85–1.33s (2–3 frame dissolve) with 4–6 viseme lip-sync and 2–4s blinks.

5. **`photoreal-3d-explainer-shorts/`**
   - **Workflow (stop for approval after Stages 1 & 3):** (1) 3×5 ideas (2nd-person scenario, `"Imagine you're… but…"`, scale journey) → **WAIT**; (2) Sourced fact sheet; (3) Script package (78–95w VO, 1–4 word phrase map, shot list using 13 shot codes, CC0/CC-BY asset list, sound notes) → **WAIT**; (4) `CREDITS.md` + Whisper `words.json` + `film.json` + deterministic render + 11-point QA.
   - **Story vs. Scale Modes:** Story mode (~1.2s/shot, ≥4 whip-pan blurs of 2–10f with 8–16 subframe accumulation, match cuts, readable props like `$50`/`TERMINATED`) vs. Scale-journey mode (3–8s continuous `SCALE_FLIGHT`, `fov` 35→60, NASA/Solar System textures). Use custom brand color (not Zack D.'s teal/brand) and recurring original lead character; never static shots, fancy captions, or post-reversal explanations.

6. **`pixel-explainer-reels/`**
   - **Workflow (3 stages with `WAIT` gates):** (1) Suggest 10 fast machines (3–5 internal parts, real speed stat) + pick `WORKSHOP` or `SYNTHWAVE` theme → **WAIT**; (2) Sourced fact sheet + mathematically consistent speed ladder (`real ÷ slow factor`) + 12–16 bar beat sheet + ALL CAPS text + music request (115–130 BPM or 120 BPM grid) → **WAIT**; (3) `librosa` beat/downbeat trim (`bar 1 beat 1` at `0.000s`) + deterministic `renderFrame(n)` + contact-sheet & 4×-crop QA.
   - **Pixel & Ramp Rules:** Strict 4px pixel grid across 3D, UI, and bitmap text (no AA/smoothing). Bar 1 `REAL SPEED` blur → Bar 2 `TOO FAST TO SEE` step-down dive (1 notch/beat) → deep slow-mo in Ch 1 (Bars 3–4), then `x2 FASTER!` (§4.3) on downbeats starting at Ch 2–3 (2 bars each), optional Ch 4 (1 bar), and `ALL TOGETHER` (1 bar) → `PAYOFF` → 2-beat ramp → flash + `REAL SPEED` stamp → stat line → exact frame-0 loop.

7. **`roblox-style-story-reels/`**
   - **Workflow (stop after Stages 1 & 3):** (1) 3×5 ideas (Faction feud / Real-fact game / Underdog POV) → **WAIT**; (2) 32–45s length (`words = seconds × 3.6`); (3) Beat sheet + clean VO with `[CHANT A]`/`[CHANT B]`/`[SILENCE]` + shot list (15 codes: `HOME_WIDE`, `CHANT_MCU`, `TWIST_ECU`, `TUNNEL_FPV`, etc.) + voice/music direction → **WAIT**; (4) Whisper `word_timestamps=True` + `film.json` + render + 12-point QA.
   - **Avatar & Twist Rules:** Rigid 5u `RoundedBoxGeometry` (bevel ~8%, no elbows/knees/fingers, knit normal map roughness 0.85, `#D6C8B8` skin), instant `CanvasTexture` decal swaps. Use 4+ joke devices (§2.2: `"In this town/world..."` opener ≤2.2s, rule of 3, `SILENCE` music cut, skipped countdown `"3… 1…"`, question-ending twist ≤82% runtime, unexplained punchline). Format A ends with Part 2 comment-war `CTA_CARD`; Format B ends on twist face with no CTA.

8. **`stickman-3d-style/`**
   - **Build Order & Workflow (8 steps + script approval):** Write 8-beat paradox script first (`0–4s` paradox hook, `4–10s` rule, `10–15s` skeptic quote, `15–20s` action, `20–30s` weird consequence, `~30s` pivot, `30–50s` mechanism, `50–60s` button rhyming with hook; 145–170w present tense) → `film.json` → build deterministic engine skeleton → character turnaround sheet → `materials/painted.js` (1024²/2048² Canvas2D brush dabs + 3 sets with 25–60 props each) → 9 lighting presets (`day-interior-window` through `exterior-sunny`) → 20s camera/transition reel (8 transitions: `cut`, `dissolve`, `screenReveal`, `throughWindow`, `followObject`, `whipPan`, `flashCut`, `wipeByForeground`) → captions/audio → 0.5s contact-sheet QA.
   - **House Touches & Bans:** Include 2px white hand highlight spark, 1-frame hero-prop ink boil every 3 frames, and 6-frame hold + ink-circle iris closing stamp on final word. Study `Stickman-3D-Style-Bible.pdf` (17p) + `refs/` (21 stills). **Zero downloaded assets allowed.**

---

## 6. Cross-Pack Integration & Precedence Rules

### 6.1 Local-Agent Execution of Gemini Task-Mode Guides
The 8 `3D-Styles-Pack/` markdown files contain web-UI instructions ("open Gemini in Task mode… upload this file plus every image in `refs/`"). When operating inside this local workspace:
- **Execute directly locally:** Read the master prompt/guide markdown and inspect the local `refs/` stills (or `antigravity_kit/` files) yourself instead of asking the user to upload files into Gemini's web UI.
- **Preserve every `WAIT` / approval gate:** Never skip a style's user-approval checkpoints (e.g., after Stage 1 idea selection, Stage 2 duration/music confirmation, Stage 3 script/beat package, or `ink-story-shorts` character-sheet / style-anchor / `keyplan` review) before rendering or spending API credits.

### 6.2 Stage-by-Stage Precedence (`content-skills/` vs. `3D-Styles-Pack/`)
1. **Stage 1–2 (Ideation & Opening Hooks):**
   - Use `viral-short-form-ideas` (`frameworks.md`, `pillars.md`, `repurposing.md`, `mining.md`) and `viral-hooks` (`hook-archetypes.md`, `three-layer-hook.md`, `hook-batch-template.md`) for upstream topic mining, pillar planning, and generating 6–10 angle candidates.
   - **Style Override for Final Opening:** When targeting one of the 8 3D styles, **that style's cold-open rule governs the final opening line and first frames**:
     - `documentary-evidence-board`: `YEAR_CARD` + date/place/impossible fact (no rhetorical questions).
     - `ink-story-shorts`: ≤14-word present-tense cold open on the most extreme moment, no character name (`0–4s`).
     - `mannequin-doc-3d`: `45–60s` dramatised cold open with timestamp, weather, and reconstructed dialogue.
     - `mascot-explainer-reels`: 2nd-person concrete claim (`"your/you"`) + short question within `8s` + paradox twist answer.
     - `photoreal-3d-explainer-shorts`: Frame-0 action + 2nd-person `"but..."` twist inside the first `~3s` (no intro/title card).
     - `pixel-explainer-reels`: Real-speed establishing shot + `"HOW DOES A ___ WORK?"` title + stat subline at Beat 1 (no VO).
     - `roblox-style-story-reels`: `"In this town/world..."` 3-word opener (`HOOK_RULE` ≤`2.2s`).
     - `stickman-3d-style`: `0–4s` paradox hook (`"absurd rule -> broken"`), showing the most visual moment within `1.5s`.
2. **Stage 3 (Scripting & Pacing):**
   - Match word count and WPM strictly to the chosen 3D style: `documentary-evidence-board` (~140 WPM), `photoreal-3d-explainer-shorts` (~160 WPM), `ink-story-shorts` (~163 WPM), `stickman-3d-style` (~2.7 w/s, ~162 WPM), `mannequin-doc-3d` (~165 WPM), `mascot-explainer-reels` (~210 WPM), `roblox-style-story-reels` (~215–225 WPM), `pixel-explainer-reels` (0 VO).
3. **Stage 4 (Captions, On-Screen Text & CTAs — Precedence Rule):**
   - `viral-captions-and-ctas` governs the **post caption** (SEO first line, platform cutoff), **hashtags** (3–5 niche tags; `#Shorts` + ≤15 max on YouTube), **pinned comments** (objection-killer / second hook / link), **bait checks** (`assets/bait-check.md`), and **non-stylized video overlays**.
   - **When producing a specific 3D style, that style's burned-in caption & CTA spec strictly overrides `viral-captions-and-ctas` video-overlay defaults:**
     - `documentary-evidence-board`: NO narration captions; diegetic cards/tags only; no CTA.
     - `pixel-explainer-reels`: NO VO/subtitles; 4px-grid pixel HUD/titles; optional 1-bar follow card.
     - `photoreal-3d-explainer-shorts`: Plain white `#FFFFFF` Tahoma Bold ~70px at 78% height, 1 line, NO karaoke/box, NO CTA.
     - `stickman-3d-style`: 1 word (occasionally 2–3) Poppins ExtraBold 74px white + 9px black stroke at 70% height (`easeOutBack` pop, ≤3 yellow `#ffd84a` emphasis words); ends on Beat 8 (THE BUTTON) + 6-frame hold & ink-circle iris stamp (no explicit CTA).
     - `ink-story-shorts`: 1–4 words (≤22 chars) Poppins Bold 80px gold `#DCA906` + 6px `#0B0B0B` stroke at y=1540 (80% height), 3-frame fade; no CTA.
     - `mannequin-doc-3d`: Scramble-in datelines/name labels bottom-left with `#8E0F14` red glow + `[n]` source citations; audio-quote cards; no CTA.
     - `mascot-explainer-reels`: Top-fifth (16–22% height, y≈360) word-by-word rounded sans with `#3D77D1` selection box + 2 circular handles; person-naming or A/B choice CTA + `CTA_UI`.
     - `roblox-style-story-reels`: 1–3 word `#141619` pill box at 69% height with Segoe UI Bold 52px + `#F8F30C` karaoke + `#E1335D`/`#4CD964`/team color overrides; Part 2 comment-war CTA (Format A only) or no CTA (Format B).
4. **Stage 5 (Visual QA & Platform Pre-Delivery Gate):**
   - Run the active 3D style's contact-sheet/frame QA checklist + `keyplan.mjs check` & `leakcheck.py` (for `ink-story-shorts`), then validate post copy and platform fit against the matching `content-skills/` checklists (`hook-checklist.md`, `bait-check.md`, `shorts-vvsa-checklist.md`, `reels-hook-checklist.md`, `trial-reels-decision.md`).
