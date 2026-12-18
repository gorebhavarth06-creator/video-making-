# "5 Antigravity skills": director and on-screen notes

**Deliverable**
- Format: a 20.3 s vertical reel, 1080×1920, 30 fps.
- Audio: `vo_skills_reel.mp3`
  - ElevenLabs v4, voice "Adam – Confident and Conversational"
  - pauses tightened, then sped up ×1.154
  - −16.9 LUFS, peak −1.1 dBFS
- Topic: the 5 skills that help an agent make the ink-style story short (2D ink characters in a lit 3D world) from `../INK_STORY_SHORTS_PIPELINE.md`.

**Look**
- Dark UI-style background `#0E0F14`, with the ink-short footage as the hero B-roll.
- Captions copy the reference shorts so the reel feels like part of that world:
  - gold `#DCA906` with a 6 px black stroke;
  - Poppins Bold 80 px;
  - centred at y = 1540;
  - 1–4 words per chunk, 3-frame fade.
- Skill titles are a separate large label at the top (y ≈ 300), white Poppins ExtraBold 96 px, with a gold number badge.

**Timing.** All times below are measured from the final VO (whisper word timestamps). Cut picture to these, not to the script.

---

## Beat sheet

### B0 · HOOK · 0.00–3.30
| | |
|---|---|
| **VO** | "Here are five Antigravity skills / that would help you a lot in this video." |
| **Picture** | 0.00: a full-screen ink-short clip (the boy aiming in the golden sun, or a reference move like the crane over the principal), playing. At 1.36 ("skills") a 5-slot row of empty icon cards slides up from the bottom, staggered by 3 frames, over a 30% black scrim. At 2.86 ("this video") the clip pushes in 8% and gets a thin gold frame. |
| **On-screen text** | Top label at 0.00: **5 ANTIGRAVITY SKILLS** (white). The gold word "SKILLS" lands at 1.36. |
| **Captions** | `Here are five` 0.00 · `Antigravity skills` 0.66 · `that would help you` 1.60 · `a lot` 2.18 · `in this video.` 2.64 |
| **SFX** | A low whoosh into the frame at 0.00, 5 soft ticks as the cards land (1.36–1.50), and a riser that peaks at 3.40. |

### B1 · #1 THREE.JS SKILLS · 3.44–7.00
| | |
|---|---|
| **VO** | "One, Three J S Skills. / Builds your 3D scenes, cameras, and lighting." |
| **Picture** | 3.44: card 1 flips to fill the screen. 3.44–4.90: a screen recording of the Antigravity agent panel with `npx skills add cloudai-x/threejs-skills` typing in. 4.98–7.00: a three.js greybox hallway (toon outline figures) with the camera doing the crane-over move (`../refs/moves/M07`). Beat accents: "scenes" 5.54 → the wireframe fills with flat colour; "cameras" 6.14 → a camera-path spline draws in; "lighting" 6.74 → the sun disc pops in and long shadows swing. |
| **On-screen text** | Badge **1**, title **THREE.JS SKILLS**. Small grey mono line under it: `cloudai-x/threejs-skills` |
| **Captions** | `One,` 3.44 · `Three.js Skills.` 3.84 · `Builds your 3D scenes,` 4.98 · `cameras,` 6.14 · `and lighting.` 6.66 |
| **SFX** | Card flip at 3.44, keyboard typing 3.5–4.6, a soft "pop" on each of the 3 accents. |

### B2 · #2 WATCH · 7.16–10.30
| | |
|---|---|
| **VO** | "Two, Watch. / Your agent watches any video frame by frame." |
| **Picture** | 7.16: a whip-smear transition (6 frames) to card 2. 8.06: a reference short plays inside a phone frame on the left. On "frame by frame" (9.36) it explodes into a contact sheet of timestamped frames that cascades down the right side, with transcript lines ticking in beside it. Use real sheets from this project (the 2 fps contact sheets). |
| **On-screen text** | Badge **2**, title **WATCH**. Mono line: `bradautomates/claude-video`. Chip at 8.6: **+ Gemini engine** |
| **Captions** | `Two,` 7.16 · `Watch.` 7.50 · `Your agent watches` 8.06 · `any video` 8.60 · `frame by frame.` 9.36 |
| **SFX** | Whoosh at 7.16, a film-projector clatter under the cascade (9.3–10.2), quiet. |

### B3 · #3 REA VIDEO · 10.44–14.22
| | |
|---|---|
| **VO** | "Three, R-E-A Video. / Reverse engineers any video shot by shot." |
| **Picture** | 10.44: card 3. 12.02: the reference short's timeline appears as a horizontal shot strip. On "shot by shot" (13.42–13.98) three shots get stamped one per word with labels **AI**, **3D**, **AI** (red stamp on "shot", "by" and "shot"). For the last 0.2 s, show a markdown breakdown file (`VIDEO.md`) sliding up. |
| **On-screen text** | Badge **3**, title **REA VIDEO** (spell it R·E·A so viewers read it as letters). Mono line: `JuneYaooo/rea-video`. Small tag: *filmed? AI? code? it tells you* |
| **Captions** | `Three,` 10.44 · `REA Video.` 10.86 · `Reverse engineers` 12.02 · `any video` 12.56 · `shot by shot.` 13.42 |
| **SFX** | A whoosh, then 3 rubber-stamp thuds synced to 13.42 / 13.78 / 13.98. |

### B4 · #4 SHOT DIRECTOR · 14.38–17.16
| | |
|---|---|
| **VO** | "Four, Shot Director. / Real camera language for every shot." |
| **Picture** | 14.38: card 4. 15.58: a storyboard of 4 ink-style frames (use `../refs/moves/M01`, `M03`, `M07`, `M09`). Camera-move arrows draw over each panel in gold: an orbit arc, a pull-back, a crane arc, an arc-to-profile. Arrows land on "camera" 15.74 / "language" 16.02 / "every" 16.54 / "shot" 16.86. |
| **On-screen text** | Badge **4**, title **SHOT DIRECTOR**. Mono line: `AustinZ21/cinematic-skills`. Tag: *niche · barely known* |
| **Captions** | `Four,` 14.38 · `Shot Director.` 14.88 · `Real camera language` 15.58 · `for every shot.` 16.36 |
| **SFX** | A whoosh, then 4 pen-scratch swishes on the arrows. |

### B5 · #5 WEBAPP TESTING · 17.28–20.30
| | |
|---|---|
| **VO** | "Five, Web App Testing. / Your agent checks its own renders." |
| **Picture** | 17.28: card 5. 18.62: a browser window rendering the three.js previs. Screenshot flashes (white, 2 frames) at 18.96 ("checks"); 3 thumbnails pop out beside it and get green ✓ marks at 19.20 / 19.40 / 19.62. Final frame from 19.9: all 5 cards in a row, gold-framed, held. |
| **On-screen text** | Badge **5**, title **WEBAPP TESTING**. Mono line: `anthropics/skills → webapp-testing`. End card at 19.9: **SAVE THIS** 🔖 (small, top) |
| **Captions** | `Five,` 17.28 · `Web App Testing.` 17.82 · `Your agent checks` 18.62 · `its own renders.` 19.20 |
| **SFX** | A whoosh, a camera shutter at 18.96, 3 soft checkmark dings, and a final low hit at 19.9. |

---

## Global notes

- **Music:** an upbeat minimal tech/lofi pulse at about 120 BPM, sitting **10–12 dB under the VO**. Cut it dead on the final hit (19.9) and let the hit ring out to 20.3.
- **Transitions:**
  - every new skill starts with the card flip or a 6-frame whip-smear;
  - never a plain cut on a number word ("One,", "Two,"…);
  - the number word always lands on a fresh frame.
- **Safe zones:**
  - keep titles inside y 220–420;
  - keep demos inside y 460–1400;
  - keep captions at 1540;
  - nothing important below y 1700 (the platform UI covers it).
- **Install lines:**
  - show each repo id on screen long enough to read (≥ 1.2 s);
  - put the full install commands in the pinned comment or the description, not in the video.
- **Accuracy:**
  - Antigravity isn't named in the READMEs of the Watch, REA Video or Shot Director skills. They are standard SKILL.md skills, and Antigravity reads that format.
  - Don't say "official Antigravity skill" on screen.
  - If asked, the install fallback is: copy the skill folder into `.agents/skills/`.

## Description / pinned comment (paste)

```
5 Antigravity skills for AI story videos:
1. Three.js Skills: npx skills add cloudai-x/threejs-skills
2. Watch (lets your agent watch any video): npx skills add bradautomates/claude-video -g --skill watch
3. REA Video (reverse-engineer any video, shot by shot): github.com/JuneYaooo/rea-video
4. Shot Director (camera language): github.com/AustinZ21/cinematic-skills → copy skills into .agents/skills
5. Webapp Testing: npx skills add anthropics/skills --skill webapp-testing
Watch + REA Video need Python 3.10+ and FFmpeg. Read each SKILL.md before installing.
```

## Files

- `vo_skills_reel.mp3`: final VO (20.3 s, use this).
- `vo_raw.mp3`: the untouched 28.2 s ElevenLabs take, in case you'd rather re-time it yourself.
