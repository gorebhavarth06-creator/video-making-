import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as THREE from 'three';
import puppeteer from 'puppeteer-core';
import { startServer } from '../tools/server.mjs';
import { hashString } from '../engine/prng.js';
import { evaluateCamera } from '../engine/camera.js';
import { evaluateRig } from '../engine/characters/rig.js';
import { resolveLipFlapMouth } from '../engine/characters/faces.js';
import { STICKMAN_H } from '../engine/characters/Character.js';
import { FilmTimeline } from '../engine/timeline.js';
import { LIGHTING_PRESETS } from '../engine/lighting.js';
import { TRANSITION_TYPES } from '../engine/transitions.js';

const VALID_FACE_EYES = new Set(['dot', 'smug', 'wide', 'happy', 'squint', 'side', 'sleep']);
const VALID_FACE_BROWS = new Set(['flat', 'raised', 'angry', 'worried', 'one-up']);
const VALID_FACE_MOUTHS = new Set([
  'line', 'smirk', 'o', 'open-shout', 'grin-teeth', 'grimace',
  'talk-a', 'talk-e', 'talk-o', 'talk-closed'
]);
const VALID_FACE_EXTRAS = new Set([
  'blush', 'stubble', 'mustache', 'bandit-mask', 'sunglasses',
  'pencil-in-mouth', 'stress-lines', 'headlamp', 'sweat-drop'
]);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const WORKSPACE_ROOT = path.resolve(ROOT_DIR, '..');

const REQUIRED_LIGHTING_PRESETS = [
  'day-interior-window',
  'night-cell-moon',
  'vault-gold',
  'canteen-spotlight',
  'fluorescent-institutional',
  'space-sun',
  'control-room-blue',
  'night-sleep-blue',
  'exterior-sunny'
];

const REQUIRED_TRANSITIONS = [
  'cut',
  'dissolve',
  'screenReveal',
  'throughWindow',
  'followObject',
  'whipPan',
  'flashCut',
  'wipeByForeground'
];

const EXPECTED_SET_NAMES = [
  'vaultHall',
  'galleryDay',
  'briefingRoom',
  'controlRoom',
  'tunnelCrossSection',
  'macroMechanism',
  'streetExterior',
  'spaceObservatory'
];

const BROWSER_CANDIDATES = [
  process.env.PUPPETEER_EXECUTABLE_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].filter(Boolean);

function resolveBrowserExecutable() {
  for (const candidate of BROWSER_CANDIDATES) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error(`No Chromium/Edge executable found. Checked: ${BROWSER_CANDIDATES.join(', ')}`);
}

async function launchHeadlessBrowser() {
  const executablePath = resolveBrowserExecutable();
  return puppeteer.launch({
    executablePath,
    headless: true,
    defaultViewport: { width: 1080, height: 1920, deviceScaleFactor: 1 },
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader-webgl',
      '--enable-webgl',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--no-sandbox'
    ]
  });
}

function attachPageErrorTrap(page) {
  const errors = [];
  const failedUrls = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('response', (res) => {
    if (res.status() >= 400) {
      failedUrls.push(`${res.status()} ${res.url()}`);
    }
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const extra = failedUrls.length > 0 ? ` [${failedUrls[failedUrls.length - 1]}]` : '';
      errors.push(`console.error: ${msg.text()}${extra}`);
    }
  });
  page.on('requestfailed', (req) => {
    errors.push(`requestfailed: ${req.url()} (${req.failure()?.errorText || 'failed'})`);
  });
  return errors;
}

function runCommand(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const proc = spawn(cmd, args, {
      cwd: opts.cwd || ROOT_DIR,
      stdio: ['ignore', 'pipe', 'pipe']
    });
    let stdout = '';
    let stderr = '';
    proc.stdout.on('data', (d) => { stdout += d.toString(); });
    proc.stderr.on('data', (d) => { stderr += d.toString(); });
    proc.on('error', reject);
    proc.on('close', (code) => {
      resolve({ code, stdout, stderr });
    });
  });
}

function walkFiles(dirPath, { skipDirs = new Set(), includeExts = null } = {}) {
  const results = [];
  if (!fs.existsSync(dirPath)) return results;
  const stack = [dirPath];
  while (stack.length > 0) {
    const cur = stack.pop();
    const entries = fs.readdirSync(cur, { withFileTypes: true });
    for (const ent of entries) {
      if (ent.isDirectory()) {
        if (!skipDirs.has(ent.name)) {
          stack.push(path.join(cur, ent.name));
        }
      } else if (ent.isFile()) {
        const full = path.join(cur, ent.name);
        if (!includeExts || includeExts.has(path.extname(ent.name).toLowerCase())) {
          results.push(full);
        }
      }
    }
  }
  return results.sort();
}

function countDirsAndFiles(dirPath, skipDirs = new Set()) {
  let dirs = 0;
  let files = 0;
  if (!fs.existsSync(dirPath)) return { dirs, files };
  const stack = [dirPath];
  while (stack.length > 0) {
    const cur = stack.pop();
    const entries = fs.readdirSync(cur, { withFileTypes: true });
    for (const ent of entries) {
      if (ent.isDirectory()) {
        if (!skipDirs.has(ent.name)) {
          dirs++;
          stack.push(path.join(cur, ent.name));
        }
      } else if (ent.isFile()) {
        files++;
      }
    }
  }
  return { dirs, files };
}

function decodeDataUrlPng(dataUrl) {
  const idx = dataUrl.indexOf(',');
  if (idx < 0) throw new Error('Invalid PNG data URL');
  return Buffer.from(dataUrl.slice(idx + 1), 'base64');
}

function sha256Hex(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function assert(cond, msg) {
  if (!cond) {
    throw new Error(msg);
  }
}

function validateFilmSchemaAndFraming(film, wordsOverride = null, label = 'film.json') {
  const errors = [];
  const check = (cond, msg) => {
    if (!cond) errors.push(`${label}: ${msg}`);
  };

  check(film && typeof film === 'object', 'film must be an object');
  if (!film || typeof film !== 'object') return errors;

  check(film.fps === 30, `fps must be 30, got ${film.fps}`);
  check(film.width === 1080, `width must be 1080, got ${film.width}`);
  check(film.height === 1920, `height must be 1920, got ${film.height}`);

  const words = Array.isArray(wordsOverride)
    ? wordsOverride
    : (Array.isArray(film.words) ? film.words : []);
  check(words.length >= 145 && words.length <= 170, `word count must be 145..170, got ${words.length}`);

  let emphasisCount = 0;
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (w?.emphasis === true) emphasisCount++;
    if (typeof w?.t0 !== 'number' || typeof w?.t1 !== 'number' || !(w.t0 < w.t1)) {
      errors.push(`${label}: word[${i}] ("${w?.w}") invalid timings t0=${w?.t0}, t1=${w?.t1}`);
    }
    if (i > 0 && words[i - 1].t0 > w.t0 + 1e-6) {
      errors.push(`${label}: word[${i}] t0=${w.t0} is earlier than previous word t0=${words[i - 1].t0}`);
    }
  }
  check(emphasisCount <= 3, `max 3 emphasis words allowed, got ${emphasisCount}`);

  const joinedText = words.map((w) => String(w?.w || '')).join(' ');
  const bannedPatterns = [/zack\s*d/i, /@pixelatepast/i, /\bHUSS\b/, /\bALMOST\b/];
  for (const pat of bannedPatterns) {
    check(!pat.test(joinedText), `1-of-1 originality violation: matched ${pat}`);
  }

  const shots = Array.isArray(film.shots) ? film.shots : [];
  check(shots.length > 0, 'shots array must be non-empty');
  if (shots.length === 0) return errors;

  const durationSec = shots[shots.length - 1].t1;
  check(durationSec >= 50.0 && durationSec <= 62.0, `total duration must be 50.0..62.0s, got ${durationSec?.toFixed?.(3)}`);

  const beatsSeen = new Set();
  let prevBeat = 1;
  for (let i = 0; i < shots.length; i++) {
    const s = shots[i];
    const dur = (s.t1 ?? 0) - (s.t0 ?? 0);
    check(dur >= 1.2 - 1e-6 && dur <= 3.5 + 1e-6, `shot ${s.id || i} duration ${dur.toFixed(3)}s outside [1.2, 3.5]`);
    if (i === 0) {
      check(Math.abs((s.t0 ?? -1) - 0) < 1e-6, `first shot t0 must be 0, got ${s.t0}`);
    } else {
      check(Math.abs(shots[i - 1].t1 - s.t0) < 1e-6, `shot ${s.id} t0=${s.t0} not contiguous with prev t1=${shots[i - 1].t1}`);
    }

    const beat = Number(s.beat);
    check(Number.isInteger(beat) && beat >= 1 && beat <= 8, `shot ${s.id} invalid beat=${s.beat}`);
    if (beat < prevBeat) {
      errors.push(`${label}: beat went backwards at ${s.id} (${beat} < ${prevBeat})`);
    }
    prevBeat = beat;
    beatsSeen.add(beat);

    check(REQUIRED_LIGHTING_PRESETS.includes(s.lighting), `shot ${s.id} unknown lighting "${s.lighting}"`);
    const trType = typeof s.transitionIn === 'string' ? s.transitionIn : (s.transitionIn?.type || 'cut');
    check(REQUIRED_TRANSITIONS.includes(trType), `shot ${s.id} unknown transition "${trType}"`);

    const actors = Array.isArray(s.actors) ? s.actors : [];
    const camSeed = ((film.seed || 1) ^ hashString(`${s.id}:cam`)) >>> 0;
    const midTime = dur * 0.5;
    const camEval = evaluateCamera(s.camera || {}, dur, midTime, camSeed);
    const cam = new THREE.PerspectiveCamera(camEval.fov, 1080 / 1920, 0.05, 250);
    cam.position.copy(camEval.position);
    cam.up.set(0, 1, 0);
    cam.lookAt(camEval.lookAt);
    if (camEval.roll) cam.rotateZ(camEval.roll);
    cam.updateMatrixWorld(true);
    cam.updateProjectionMatrix();

    for (const actor of actors) {
      const faces = Array.isArray(actor.faces) ? [...actor.faces].sort((a, b) => (a.at ?? 0) - (b.at ?? 0)) : [];
      if (faces.length === 0) {
        if (dur > 1.5 + 1e-6) {
          errors.push(`${label}: shot ${s.id} actor ${actor.id} has no face swaps for ${dur.toFixed(2)}s shot (>1.5s)`);
        }
      } else {
        if ((faces[0].at ?? 0) > 1.5 + 1e-6) {
          errors.push(`${label}: shot ${s.id} actor ${actor.id} initial face hold before first entry exceeds 1.5s`);
        }
        for (let fi = 0; fi < faces.length; fi++) {
          const curAt = faces[fi].at ?? 0;
          const nextAt = fi + 1 < faces.length ? (faces[fi + 1].at ?? dur) : dur;
          const hold = nextAt - curAt;
          if (hold > 1.5 + 1e-6) {
            errors.push(`${label}: shot ${s.id} actor ${actor.id} face hold ${hold.toFixed(2)}s exceeds 1.5s`);
          }
        }
      }

      // Projected character head-Y framing check at shot midpoint
      const castSpec = film.cast?.[actor.id] || {};
      const bodyH = Math.min(1.30, Math.max(0.75, castSpec.bodyH ?? 0.95));
      const rigState = evaluateRig(actor, {
        localTime: midTime,
        localFrame: Math.round(midTime * 30),
        fps: 30,
        shotSeed: ((film.seed || 1) ^ hashString(`${s.id}:${actor.id}`)) >>> 0
      });
      const headBaseY = 1.0 + bodyH - 0.092 + 0.46;
      const headYLocal = (headBaseY + (rigState.poseParams.headOffset?.[1] ?? 0) + (rigState.poseParams.rootOffsetY ?? 0)) * STICKMAN_H;
      const headXLocal = (rigState.poseParams.headOffset?.[0] ?? 0) * STICKMAN_H;
      const headWorld = new THREE.Vector3(
        (rigState.pos[0] ?? 0) + headXLocal,
        (rigState.pos[1] ?? 0) + headYLocal,
        rigState.pos[2] ?? 0
      );
      const ndc = headWorld.clone().project(cam);
      const inFront = ndc.z >= -1 && ndc.z <= 1;
      const inHoriz = Math.abs(ndc.x) <= 1.02;
      const yFromTop = (1 - ndc.y) * 0.5;
      if (inFront && inHoriz && yFromTop >= 0.0 && yFromTop <= 1.0) {
        if (yFromTop >= 0.66 && yFromTop <= 0.74) {
          errors.push(`${label}: shot ${s.id} actor ${actor.id} head y=${yFromTop.toFixed(3)} intrudes into caption safe band [0.66, 0.74]`);
        }
        if (yFromTop < 0.34 || yFromTop > 0.46) {
          errors.push(`${label}: shot ${s.id} actor ${actor.id} head y=${yFromTop.toFixed(3)} outside target [0.34, 0.46]`);
        }
      }
    }
  }

  for (let b = 1; b <= 8; b++) {
    check(beatsSeen.has(b), `missing beat ${b} (must cover beats 1..8)`);
  }

  const fps = film.fps || 30;
  const totalFrames = Math.round(durationSec * fps);
  const ending = film.ending || {};
  const holdFrames = ending.holdFrames ?? 6;
  const irisFrames = ending.irisFrames ?? 12;
  const lastWord = words[words.length - 1];
  const freezeFrame = lastWord ? Math.round(lastWord.t0 * fps) : totalFrames;
  check(
    totalFrames >= freezeFrame + holdFrames + irisFrames,
    `ending iris incomplete: totalFrames=${totalFrames} < freezeFrame(${freezeFrame}) + holdFrames(${holdFrames}) + irisFrames(${irisFrames})`
  );

  return errors;
}

// ============================================================================
// Gate 1: Static Scan
// ============================================================================
async function gate1StaticScan() {
  const codeExts = new Set(['.js', '.mjs', '.html', '.css', '.py']);
  const scanRoots = [
    path.join(ROOT_DIR, 'engine'),
    path.join(ROOT_DIR, 'tools'),
    path.join(ROOT_DIR, 'post.js'),
    path.join(ROOT_DIR, 'preview.html')
  ];

  const files = [];
  for (const target of scanRoots) {
    if (!fs.existsSync(target)) continue;
    const st = fs.statSync(target);
    if (st.isDirectory()) {
      files.push(...walkFiles(target, { skipDirs: new Set(['node_modules', 'tests', 'out', '__pycache__']), includeExts: codeExts }));
    } else if (st.isFile()) {
      files.push(target);
    }
  }

  const violations = [];
  const bannedTokens = [
    { name: 'Date.now(', re: /Date\.now\s*\(/g },
    { name: 'Math.random(', re: /Math\.random\s*\(/g },
    { name: 'external 3D/HDRI loader', re: /\b(GLTFLoader|RGBELoader|EXRLoader|OBJLoader|FBXLoader|TextureLoader)\b/g },
    { name: 'external 3D/HDRI ext', re: /\.(glb|gltf|obj|fbx|hdr|exr)\b/gi }
  ];

  for (const fileAbs of files) {
    const rel = path.relative(ROOT_DIR, fileAbs).replace(/\\/g, '/');
    const content = fs.readFileSync(fileAbs, 'utf8');

    for (const tok of bannedTokens) {
      const m = content.match(tok.re);
      if (m) {
        violations.push(`${rel}: forbidden ${tok.name} (${m.length}x)`);
      }
    }

    // Check external URLs (allow local loopback inside server.mjs / render.mjs)
    const urlMatches = content.match(/https?:\/\/[^\s'"`)]+/gi) || [];
    for (const u of urlMatches) {
      const isLoopback = /^https?:\/\/(127\.0\.0\.1|localhost|\$\{host\})/i.test(u);
      const inServerOrRender = rel === 'tools/server.mjs' || rel === 'tools/render.mjs';
      if (!(isLoopback && inServerOrRender)) {
        violations.push(`${rel}: forbidden external URL ${u}`);
      }
    }

    // Check image texture string literals (excluding server.mjs MIME keys and render.mjs output/temp sequence patterns)
    const imgLitRe = /(['"`])([^'"`\r\n]*\.(?:png|jpe?g|webp|ktx2|dds|tga))\1/gi;
    let litMatch;
    while ((litMatch = imgLitRe.exec(content)) !== null) {
      const val = litMatch[2];
      const isMimeKey = rel === 'tools/server.mjs' && /^\.(png|jpe?g)$/i.test(val);
      const isRenderOut = rel === 'tools/render.mjs' && (/contact_sheet\.jpg$/i.test(val) || /^f_%0\d+d\.png$/i.test(val));
      if (!isMimeKey && !isRenderOut) {
        violations.push(`${rel}: forbidden image texture reference "${val}"`);
      }
    }
  }

  // Check read-only reference packs
  const contentSkillsDir = path.join(WORKSPACE_ROOT, 'content-skills');
  const stylesPackDir = path.join(WORKSPACE_ROOT, '3D-Styles-Pack');
  assert(fs.existsSync(contentSkillsDir), 'content-skills/ missing');
  assert(fs.existsSync(stylesPackDir), '3D-Styles-Pack/ missing');

  if (fs.existsSync(path.join(contentSkillsDir, '.git'))) {
    const gitRes = await runCommand('git', ['-C', contentSkillsDir, 'status', '--porcelain']);
    const unexpected = gitRes.stdout
      .split(/\r?\n/)
      .filter((line) => line.length > 0 && line !== ' D assets/header.png' && line.trim() !== 'D assets/header.png');
    if (gitRes.code !== 0 || unexpected.length > 0) {
      violations.push(`content-skills/ git dirty or failed: ${unexpected.join('; ')} ${gitRes.stderr.trim()}`.trim());
    }
  }
  const parentGitRes = await runCommand('git', ['-C', WORKSPACE_ROOT, 'status', '--porcelain']);
  if (parentGitRes.code === 0) {
    const dirtyLines = parentGitRes.stdout.split(/\r?\n/).filter((l) =>
      /(content-skills|3D-Styles-Pack)[/\\]/.test(l)
    );
    if (dirtyLines.length > 0) {
      violations.push(`Read-only pack modified in git: ${dirtyLines.join('; ')}`);
    }
  }

  const csCounts = countDirsAndFiles(contentSkillsDir, new Set(['.git']));
  const spCounts = countDirsAndFiles(stylesPackDir, new Set(['.git']));
  if (csCounts.files !== 83) {
    violations.push(`content-skills/ file count changed: expected 83, got ${csCounts.files}`);
  }
  if (spCounts.files !== 657) {
    violations.push(`3D-Styles-Pack/ file count changed: expected 657, got ${spCounts.files}`);
  }

  assert(violations.length === 0, `Static scan violations:\n  - ${violations.join('\n  - ')}`);
  return {
    scannedFiles: files.length,
    contentSkillsFiles: csCounts.files,
    stylesPackFiles: spCounts.files
  };
}

// ============================================================================
// Gate 2: Direct post.js & engine/post.js + Poppins Font Verification
// ============================================================================
async function gate2PostAndFonts(srv, browser) {
  const rootPost = path.join(ROOT_DIR, 'post.js');
  const enginePost = path.join(ROOT_DIR, 'engine', 'post.js');
  const fontPath = path.join(ROOT_DIR, 'fonts', 'Poppins-Bold.ttf');
  assert(fs.existsSync(rootPost), 'Missing root post.js');
  assert(fs.existsSync(enginePost), 'Missing engine/post.js');
  assert(fs.existsSync(fontPath), 'Missing fonts/Poppins-Bold.ttf');

  const page = await browser.newPage();
  const errors = attachPageErrorTrap(page);
  try {
    await page.goto(`${srv.url}/preview.html?mode=export`, { waitUntil: 'networkidle0' });
    const check = await page.evaluate(async () => {
      const mRoot = await import('/post.js');
      const mEngine = await import('/engine/post.js');
      await document.fonts.ready;
      await document.fonts.load('800 74px "Poppins"');
      const poppinsLoaded = document.fonts.check('800 74px "Poppins"');

      const renderer = window.__stickmanRenderer;
      const gl = renderer?.renderer?.getContext?.();
      const glErr = gl ? gl.getError() : -1;

      return {
        hasRootExport: typeof mRoot.PostPipeline === 'function',
        hasEngineExport: typeof mEngine.PostPipeline === 'function',
        sameClass: mRoot.PostPipeline === mEngine.PostPipeline,
        poppinsLoaded,
        glErr
      };
    });

    assert(check.hasRootExport, 'root post.js does not export PostPipeline');
    assert(check.hasEngineExport, 'engine/post.js does not export PostPipeline');
    assert(check.sameClass, 'root post.js PostPipeline !== engine/post.js PostPipeline');
    assert(check.poppinsLoaded, 'Poppins 800 font failed to load in preview.html');
    assert(check.glErr === 0, `WebGL error after init: ${check.glErr}`);
    assert(errors.length === 0, `Browser errors in post/font check:\n${errors.join('\n')}`);
    return check;
  } finally {
    await page.close();
  }
}

// ============================================================================
// Gate 3: Bit-Identical Determinism Across Two Independent Browser Processes
// ============================================================================
async function gate3Determinism(srv) {
  const filmRel = 'films/sample/film.json';
  const filmAbs = path.join(ROOT_DIR, filmRel);
  assert(fs.existsSync(filmAbs), `Missing sample film: ${filmAbs}`);

  async function renderSamplesInFreshBrowser(sampleFrames) {
    const b = await launchHeadlessBrowser();
    try {
      const page = await b.newPage();
      const errors = attachPageErrorTrap(page);
      await page.goto(`${srv.url}/preview.html?mode=export&film=${encodeURIComponent(filmRel)}`, { waitUntil: 'networkidle0' });
      const meta = await page.evaluate(async (fUrl) => window.initEngine(fUrl), filmRel);
      const framesToRun = sampleFrames.filter((f) => f >= 0 && f < meta.totalFrames);
      if (!framesToRun.includes(meta.totalFrames - 1)) {
        framesToRun.push(meta.totalFrames - 1);
      }

      const hashes = {};
      for (const fIdx of framesToRun) {
        const dataUrl = await page.evaluate(async (idx) => {
          await window.renderFrame(idx);
          return document.getElementById('renderCanvas').toDataURL('image/png');
        }, fIdx);
        hashes[fIdx] = sha256Hex(decodeDataUrlPng(dataUrl));
      }
      assert(errors.length === 0, `Errors during determinism run:\n${errors.join('\n')}`);
      return { totalFrames: meta.totalFrames, hashes };
    } finally {
      await b.close();
    }
  }

  const targetFrames = [0, 120, 600, 1450];
  const runA = await renderSamplesInFreshBrowser(targetFrames);
  const runB = await renderSamplesInFreshBrowser(targetFrames);

  const compared = {};
  const uniqueHashes = new Set();
  for (const key of Object.keys(runA.hashes)) {
    const hA = runA.hashes[key];
    const hB = runB.hashes[key];
    assert(hA === hB, `Non-deterministic frame ${key}: ${hA} !== ${hB}`);
    compared[key] = hA;
    uniqueHashes.add(hA);
    console.log(`  [SHA-256] frame ${key}: ${hA}`);
  }
  assert(uniqueHashes.size >= 2, 'Determinism check produced identical hashes across distinct frames (likely blank/frozen)');

  return { framesChecked: Object.keys(compared), hashes: compared };
}

// ============================================================================
// Gate 4: Feature & Coverage Matrix (9 presets, 8 transitions, faces, poses, sets)
// ============================================================================
function buildSyntheticCoverageFilm() {
  const mkWords = (count, totalDur) => {
    const arr = [];
    const step = (totalDur - 0.8) / count;
    for (let i = 0; i < count; i++) {
      const t0 = Number((i * step).toFixed(3));
      const t1 = Number((t0 + step * 0.82).toFixed(3));
      arr.push({ w: i === count - 1 ? 'lock.' : `word${i}`, t0, t1, emphasis: i === 2 || i === 12 });
    }
    return arr;
  };

  // 10 shots exercising all 9 lighting presets, all 8 transitions, all 8 sets,
  // all special set modes, POV props, face/pose swaps, walk, impact squash, punchline hold.
  const shotSpecs = [
    {
      id: 'cov01', beat: 1, set: 'vaultHall', setOpts: { mode: 'pedestal', rubyPresent: true },
      lighting: 'vault-gold', transitionIn: 'cut',
      camera: { move: 'pushIn', from: [0, 1.4, 3.2], to: [0, 1.38, 2.8], lookAt: [0, 1.0, -0.35], lens: 40 },
      actors: [{
        id: 'a1', pos: [-0.6, 0, 0.2], posTo: [0.2, 0, 0.2], walkCycle: true, speaking: true, impactAt: 0.7,
        pose: 'walk', poseTransitions: [{ at: 1.0, pose: 'point', durationFrames: 4 }],
        faces: [
          { at: 0.0, eyes: 'dot', brows: 'flat', mouth: 'talk-a', extras: ['sweat-drop'] },
          { at: 0.9, eyes: 'smug', brows: 'one-up', mouth: 'grin-teeth', extras: ['sunglasses'] }
        ]
      }]
    },
    {
      id: 'cov02', beat: 2, set: 'galleryDay', setOpts: {},
      lighting: 'day-interior-window', lightingShifts: [{ at: 0.4, duration: 0.5, type: 'door-open' }],
      transitionIn: 'dissolve',
      camera: { move: 'arcLeft', from: [0, 1.45, 3.4], lookAt: [0, 1.0, -0.3], lens: 35 },
      actors: [{
        id: 'a2', pos: [0, 0, 0.3], pose: 'shrug', punchlineHoldAt: 0.9,
        faces: [
          { at: 0.0, eyes: 'wide', brows: 'raised', mouth: 'open-shout', extras: ['stress-lines'] },
          { at: 1.0, eyes: 'happy', brows: 'flat', mouth: 'smirk', extras: ['pencil-in-mouth'] }
        ]
      }]
    },
    {
      id: 'cov03', beat: 3, set: 'controlRoom', setOpts: { povArms: true, povProp: 'phone' },
      lighting: 'control-room-blue', transitionIn: 'screenReveal',
      camera: { move: 'snapZoom', from: [0, 1.5, 2.8], lookAt: [0, 1.3, -1.0], lens: 45, lensTo: 65 },
      actors: [{
        id: 'a1', pos: [-0.8, 0, 0.0], pose: 'hold-phone',
        faces: [{ at: 0.0, eyes: 'squint', brows: 'angry', mouth: 'grimace', extras: ['headlamp'] }]
      }]
    },
    {
      id: 'cov04', beat: 4, set: 'tunnelCrossSection', setOpts: { mode: 'cutaway' },
      lighting: 'night-cell-moon', lightingShifts: [{ at: 0.5, duration: 0.5, type: 'hole-glow' }],
      transitionIn: { type: 'throughWindow', portalPos: [0, 1.1, 0.6] },
      camera: { move: 'throughWindow', from: [0, 1.2, 4.2], portalPos: [0, 1.1, 1.2], to: [0, 1.0, 2.6], lookAt: [0, 0.8, 0], lens: 32 },
      actors: [{
        id: 'a2', pos: [-0.9, 0, 0.5], pose: 'dig',
        faces: [{ at: 0.0, eyes: 'side', brows: 'worried', mouth: 'o', extras: ['bandit-mask'] }]
      }]
    },
    {
      id: 'cov05', beat: 5, set: 'vaultHall', setOpts: { mode: 'exploded', rubyPresent: false },
      lighting: 'canteen-spotlight', lightingShifts: [{ at: 0.4, duration: 0.6, type: 'red-alarm' }],
      transitionIn: 'followObject',
      camera: { move: 'followObject', from: [-0.4, 1.4, 3.0], lookAt: [0, 1.1, -0.35], lens: 42 },
      actors: [{
        id: 'a1', pos: [-0.9, 0, 0.3], pose: 'facepalm',
        faces: [{ at: 0.0, eyes: 'sleep', brows: 'worried', mouth: 'talk-o', extras: [] }]
      }]
    },
    {
      id: 'cov06', beat: 6, set: 'briefingRoom', setOpts: { povArms: true, povProp: 'blueprint' },
      lighting: 'fluorescent-institutional', transitionIn: 'whipPan',
      camera: { move: 'whipPan', from: [0, 1.4, 2.9], lookAt: [0, 1.1, -0.5], lens: 45 },
      actors: [{
        id: 'a2', pos: [0.5, 0, 0.2], pose: 'arms-crossed',
        faces: [{ at: 0.0, eyes: 'dot', brows: 'raised', mouth: 'talk-e', extras: ['mustache'] }]
      }]
    },
    {
      id: 'cov07', beat: 6, set: 'macroMechanism', setOpts: { mode: 'macro' },
      lighting: 'vault-gold', transitionIn: 'flashCut',
      camera: { move: 'pushIn', from: [0, 1.45, 2.1], to: [0, 1.42, 1.85], lookAt: [0, 1.35, 0], lens: 85, dof: true },
      actors: []
    },
    {
      id: 'cov08', beat: 7, set: 'spaceObservatory', setOpts: { povArms: true, povProp: 'telescope' },
      lighting: 'space-sun', transitionIn: 'wipeByForeground',
      camera: { move: 'craneUp', from: [0, 1.2, 3.4], lookAt: [0, 1.1, -1.0], lens: 35 },
      actors: [{
        id: 'a1', pos: [-0.7, 0, 0.1], pose: 'sleep-float', zeroG: true,
        faces: [{ at: 0.0, eyes: 'sleep', brows: 'flat', mouth: 'talk-closed', extras: [] }]
      }]
    },
    {
      id: 'cov09', beat: 7, set: 'spaceObservatory', setOpts: {},
      lighting: 'night-sleep-blue', transitionIn: 'cut',
      camera: { move: 'handheld', from: [0, 1.35, 3.2], lookAt: [0, 1.0, -0.6], lens: 40 },
      actors: [{
        id: 'a2', pos: [0.4, 0, 0.2], pose: 'wave',
        faces: [{ at: 0.0, eyes: 'happy', brows: 'raised', mouth: 'line', extras: ['blush'] }]
      }]
    },
    {
      id: 'cov10', beat: 8, set: 'streetExterior', setOpts: {},
      lighting: 'exterior-sunny', transitionIn: 'cut',
      camera: { move: 'revealPullback', from: [0, 1.4, 3.2], lookAt: [0, 1.0, -0.4], lens: 32 },
      actors: [{
        id: 'a1', pos: [0, 0, 0.2], pose: 'shout-with-fist-up',
        faces: [{ at: 0.0, eyes: 'wide', brows: 'raised', mouth: 'open-shout', extras: [] }]
      }]
    }
  ];

  const shotDur = 1.6;
  const shots = shotSpecs.map((s, idx) => ({
    ...s,
    t0: Number((idx * shotDur).toFixed(2)),
    t1: Number(((idx + 1) * shotDur).toFixed(2)),
    props: idx === 0 ? [{ type: 'sand-pouch', pos: [-0.2, 0.85, -0.2], hero: true, anim: [{ at: 0.2, do: 'bounce', duration: 0.5 }] }] : [],
    fx: idx === 0 ? [{ type: 'sparkles', count: 20, pos: [0, 1.2, -0.3] }] : []
  }));

  const totalDur = shots[shots.length - 1].t1;
  return {
    slug: 'qa-coverage-matrix',
    title: 'QA Coverage Matrix',
    seed: 4242,
    fps: 30,
    width: 1080,
    height: 1920,
    words: mkWords(32, totalDur),
    ending: { holdFrames: 6, irisFrames: 12, irisTarget: [0, 1.1, 0] },
    cast: {
      a1: { body: 'bean', bodyW: 0.90, bodyH: 0.92, color: '#f28a2e', hair: 'beanie-teal', extras: ['nametag:A1'] },
      a2: { body: 'egg', bodyW: 0.92, bodyH: 1.02, color: '#2fb5a6', hair: 'bun-pencil', extras: ['nametag:A2', 'pocket'] }
    },
    shots
  };
}

async function gate4CoverageMatrix(srv, browser) {
  for (const p of REQUIRED_LIGHTING_PRESETS) {
    assert(Boolean(LIGHTING_PRESETS[p]), `Missing lighting preset in engine/lighting.js: ${p}`);
  }
  for (const t of REQUIRED_TRANSITIONS) {
    assert(TRANSITION_TYPES.includes(t), `Missing transition type in engine/transitions.js: ${t}`);
  }

  const coverageFilm = buildSyntheticCoverageFilm();
  const page = await browser.newPage();
  const errors = attachPageErrorTrap(page);
  try {
    await page.goto(`${srv.url}/preview.html?mode=export`, { waitUntil: 'networkidle0' });

    const setPropCounts = await page.evaluate(async (expectedSets) => {
      const { SET_NAMES, buildSet } = await import('/engine/sets/setRegistry.js');
      const counts = {};
      for (const name of expectedSets) {
        if (!SET_NAMES.includes(name)) {
          throw new Error(`Set "${name}" missing from SET_NAMES`);
        }
        const built = buildSet(name, {}, 1001);
        let propUnits = 0;
        built.group.traverse((obj) => {
          if (obj.userData?.isHeroOutline || obj.userData?.isOutline) return;
          if (obj.isMesh || obj.isSprite || obj.isPoints) {
            propUnits++;
          }
        });
        counts[name] = propUnits;
        built.dispose?.();
      }
      return counts;
    }, EXPECTED_SET_NAMES);

    for (const [setName, propCount] of Object.entries(setPropCounts)) {
      assert(propCount >= 25, `Set "${setName}" built only ${propCount} prop meshes (< 25)`);
    }

    const renderRes = await page.evaluate(async (filmObj) => {
      await document.fonts.ready;
      await document.fonts.load('800 74px "Poppins"').catch(() => {});
      const info = await window.__stickmanRenderer.loadFilm(filmObj);
      const framesToTest = [];
      for (let i = 0; i < filmObj.shots.length; i++) {
        const s = filmObj.shots[i];
        const f0 = Math.round(s.t0 * 30);
        framesToTest.push(Math.min(info.totalFrames - 1, f0 + 2));  // active transition / blur
        framesToTest.push(Math.min(info.totalFrames - 1, f0 + 30)); // mid-shot face/pose swap
      }
      framesToTest.push(info.totalFrames - 1); // final iris frame

      const rendered = [];
      for (const fIdx of framesToTest) {
        await window.renderFrame(fIdx);
        const canvas = document.getElementById('renderCanvas');
        const dataUrl = canvas.toDataURL('image/png');
        rendered.push({ fIdx, bytes: dataUrl.length });
      }
      const gl = window.__stickmanRenderer.renderer.getContext();
      return {
        totalFrames: info.totalFrames,
        framesRendered: rendered.length,
        minDataUrlBytes: Math.min(...rendered.map((r) => r.bytes)),
        glError: gl ? gl.getError() : -1
      };
    }, coverageFilm);

    assert(renderRes.glError === 0, `WebGL error during coverage render: ${renderRes.glError}`);
    assert(renderRes.minDataUrlBytes > 2000, 'Rendered frame looks unexpectedly empty');

    // Regression probe (Challenger screenUI Bug #1): rendering frame 11 then scrubbing back to frame 10
    // must match rendering frame 10 directly on a shot with visible screenUI FX.
    const screenUiFilm = {
      slug: 'qa-screenui-regression',
      title: 'screenUI Regression Probe',
      seed: 777,
      fps: 30,
      width: 1080,
      height: 1920,
      words: [{ w: 'test', t0: 0.0, t1: 1.5, emphasis: false }],
      ending: { holdFrames: 6, irisFrames: 12, irisTarget: [0, 1.35, 0.8] },
      cast: {},
      shots: [{
        id: 'sui01',
        beat: 1,
        t0: 0.0,
        t1: 1.6,
        set: 'controlRoom',
        setOpts: {},
        lighting: 'control-room-blue',
        transitionIn: 'cut',
        camera: { move: 'pushIn', from: [0, 1.35, 3.0], to: [0, 1.35, 2.95], lookAt: [0, 1.35, 0.8], lens: 45 },
        actors: [],
        props: [],
        fx: [{ type: 'screenUI', pos: [0, 1.35, 0.8], width: 1.2, height: 0.7, label: 'FLOW CHECK' }]
      }]
    };

    const screenUiProbe = await page.evaluate(async (probeFilm) => {
      await window.__stickmanRenderer.loadFilm(probeFilm);
      await window.renderFrame(10);
      const direct10 = document.getElementById('renderCanvas').toDataURL('image/png');

      await window.__stickmanRenderer.loadFilm(probeFilm);
      await window.renderFrame(11);
      await window.renderFrame(10);
      const scrubbed10 = document.getElementById('renderCanvas').toDataURL('image/png');
      return { direct10, scrubbed10 };
    }, screenUiFilm);

    const direct10Sha = sha256Hex(decodeDataUrlPng(screenUiProbe.direct10));
    const scrubbed10Sha = sha256Hex(decodeDataUrlPng(screenUiProbe.scrubbed10));
    assert(
      direct10Sha === scrubbed10Sha,
      `screenUI Bug #1 regression: frame 10 after frame 11 (${scrubbed10Sha}) !== direct frame 10 (${direct10Sha})`
    );
    assert(errors.length === 0, `Browser errors during coverage matrix:\n${errors.join('\n')}`);

    return {
      presetsChecked: REQUIRED_LIGHTING_PRESETS.length,
      transitionsChecked: REQUIRED_TRANSITIONS.length,
      setPropCounts,
      framesRendered: renderRes.framesRendered,
      screenUiRegressionSha256: direct10Sha
    };
  } finally {
    await page.close();
  }
}

// ============================================================================
// Gate 5: One-Line Idea Builder + Offline Audio Synth + Headless Render
// ============================================================================
async function gate5BuilderAndAudio(srv, browser) {
  const { buildFilmFromIdea } = await import('../tools/build_film.mjs');
  const { synthesizeFilmAudio } = await import('../tools/synth_audio.mjs');

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'stickman_qa_'));
  const page = await browser.newPage();
  const errors = attachPageErrorTrap(page);

  try {
    const idea = 'A clockmaker replaces a brass gear with frozen butter inside a heated tower.';
    const builtFilm = await buildFilmFromIdea({
      idea,
      slug: 'qa-clockmaker-butter',
      seed: 9001,
      voPath: 'audio/vo.wav',
      musicPath: 'audio/music.wav',
      wordsPath: 'words.json'
    });

    const schemaErrs = validateFilmSchemaAndFraming(builtFilm, null, 'builtFilm');
    assert(schemaErrs.length === 0, `Built film schema/framing errors:\n  - ${schemaErrs.join('\n  - ')}`);

    await synthesizeFilmAudio(builtFilm, { rootDir: tempDir });

    // Verify generated WAV files and words.json if written
    const voAbs = path.join(tempDir, builtFilm.vo || 'audio/vo.wav');
    const musicAbs = path.join(tempDir, builtFilm.music || 'audio/music.wav');
    for (const wavPath of [voAbs, musicAbs]) {
      assert(fs.existsSync(wavPath), `Missing synthesized WAV: ${wavPath}`);
      const hdr = fs.readFileSync(wavPath).subarray(0, 12);
      assert(hdr.subarray(0, 4).toString('ascii') === 'RIFF', `Invalid RIFF header in ${wavPath}`);
      assert(hdr.subarray(8, 12).toString('ascii') === 'WAVE', `Invalid WAVE header in ${wavPath}`);
      assert(fs.statSync(wavPath).size > 44100, `Synthesized WAV too small: ${wavPath}`);
    }

    const sfxSet = new Set();
    for (const s of builtFilm.shots) {
      for (const fx of (s.sfx || [])) {
        if (fx.file) sfxSet.add(fx.file);
      }
    }
    for (const relSfx of sfxSet) {
      const sfxAbs = path.join(tempDir, relSfx);
      assert(fs.existsSync(sfxAbs), `Missing synthesized SFX WAV: ${sfxAbs}`);
      const hdr = fs.readFileSync(sfxAbs).subarray(0, 12);
      assert(hdr.subarray(0, 4).toString('ascii') === 'RIFF', `Invalid RIFF header in ${sfxAbs}`);
    }

    // Headlessly render key frames of the freshly built film
    await page.goto(`${srv.url}/preview.html?mode=export`, { waitUntil: 'networkidle0' });
    const renderInfo = await page.evaluate(async (filmObj) => {
      await document.fonts.ready;
      await document.fonts.load('800 74px "Poppins"').catch(() => {});
      const info = await window.__stickmanRenderer.loadFilm(filmObj, filmObj.words);
      const samples = [
        0,
        Math.floor(info.totalFrames * 0.25),
        Math.floor(info.totalFrames * 0.55),
        Math.floor(info.totalFrames * 0.85),
        info.totalFrames - 1
      ];
      for (const f of samples) {
        await window.renderFrame(f);
      }
      const gl = window.__stickmanRenderer.renderer.getContext();
      return { totalFrames: info.totalFrames, sampledCount: samples.length, glError: gl ? gl.getError() : -1 };
    }, builtFilm);

    assert(renderInfo.glError === 0, `WebGL error rendering built film: ${renderInfo.glError}`);
    assert(errors.length === 0, `Browser errors rendering built film:\n${errors.join('\n')}`);

    return {
      slug: builtFilm.slug,
      wordCount: builtFilm.words.length,
      shotCount: builtFilm.shots.length,
      totalFrames: renderInfo.totalFrames,
      sfxCount: sfxSet.size
    };
  } finally {
    await page.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

// ============================================================================
// Gate 6: Sample Film (films/sample/film.json) + ffprobe MP4 Verification
// ============================================================================
function parseWavPcm(wavAbs) {
  const buf = fs.readFileSync(wavAbs);
  assert(buf.length >= 44, `WAV too small: ${wavAbs}`);
  assert(buf.subarray(0, 4).toString('ascii') === 'RIFF', `Invalid RIFF header in ${wavAbs}`);
  assert(buf.subarray(8, 12).toString('ascii') === 'WAVE', `Invalid WAVE header in ${wavAbs}`);

  let offset = 12;
  let audioFormat = 1;
  let numChannels = 1;
  let sampleRate = 44100;
  let bitsPerSample = 16;
  let dataStart = -1;
  let dataSize = 0;

  while (offset + 8 <= buf.length) {
    const chunkId = buf.subarray(offset, offset + 4).toString('ascii');
    const chunkSize = buf.readUInt32LE(offset + 4);
    const bodyStart = offset + 8;
    if (chunkId === 'fmt ') {
      audioFormat = buf.readUInt16LE(bodyStart);
      numChannels = buf.readUInt16LE(bodyStart + 2);
      sampleRate = buf.readUInt32LE(bodyStart + 4);
      bitsPerSample = buf.readUInt16LE(bodyStart + 14);
    } else if (chunkId === 'data') {
      dataStart = bodyStart;
      dataSize = Math.min(chunkSize, buf.length - bodyStart);
      break;
    }
    offset = bodyStart + chunkSize + (chunkSize % 2);
  }

  assert(dataStart >= 0 && dataSize > 0, `Missing PCM data chunk in ${wavAbs}`);
  const bytesPerSample = Math.max(1, bitsPerSample / 8);
  const totalSamples = Math.floor(dataSize / bytesPerSample);
  const channels = Math.max(1, numChannels);
  const frameCount = Math.floor(totalSamples / channels);
  const durationSec = frameCount / Math.max(1, sampleRate);
  const samples = new Float64Array(totalSamples);

  for (let i = 0; i < totalSamples; i++) {
    const bytePos = dataStart + i * bytesPerSample;
    let norm = 0;
    if (audioFormat === 3 && bitsPerSample === 32) {
      norm = buf.readFloatLE(bytePos);
    } else if (bitsPerSample === 16) {
      norm = buf.readInt16LE(bytePos) / 32768;
    } else if (bitsPerSample === 32) {
      norm = buf.readInt32LE(bytePos) / 2147483648;
    } else if (bitsPerSample === 8) {
      norm = (buf.readUInt8(bytePos) - 128) / 128;
    }
    samples[i] = norm;
  }

  return {
    audioFormat,
    numChannels: channels,
    sampleRate,
    bitsPerSample,
    totalSamples,
    frameCount,
    durationSec,
    samples
  };
}

function measureWavWindowEnergy(wav, t0, t1) {
  const startFrame = Math.max(0, Math.floor(t0 * wav.sampleRate));
  const endFrame = Math.min(wav.frameCount, Math.ceil(t1 * wav.sampleRate));
  if (endFrame <= startFrame) {
    return { rms: 0, peak: 0, sampleCount: 0 };
  }
  const s0 = startFrame * wav.numChannels;
  const s1 = endFrame * wav.numChannels;
  let sumSq = 0;
  let peak = 0;
  for (let i = s0; i < s1; i++) {
    const v = wav.samples[i];
    const absV = Math.abs(v);
    if (absV > peak) peak = absV;
    sumSq += v * v;
  }
  const count = Math.max(1, s1 - s0);
  return {
    rms: Math.sqrt(sumSq / count),
    peak,
    sampleCount: count
  };
}

function analyzeWavFile(wavAbs) {
  const wav = parseWavPcm(wavAbs);
  let sumSq = 0;
  let maxClipRun = 0;
  let curClipRun = 0;
  let clippedCount = 0;

  for (let i = 0; i < wav.totalSamples; i++) {
    const norm = wav.samples[i];
    sumSq += norm * norm;
    if (Math.abs(norm) >= 0.999) {
      clippedCount++;
      curClipRun++;
      if (curClipRun > maxClipRun) maxClipRun = curClipRun;
    } else {
      curClipRun = 0;
    }
  }

  const rms = Math.sqrt(sumSq / Math.max(1, wav.totalSamples));
  const rmsDb = rms > 0 ? 20 * Math.log10(rms) : -120;
  return {
    durationSec: wav.durationSec,
    sampleRate: wav.sampleRate,
    numChannels: wav.numChannels,
    bitsPerSample: wav.bitsPerSample,
    rmsDb,
    maxClipRun,
    clippedRatio: clippedCount / Math.max(1, wav.totalSamples)
  };
}

async function gate6SampleAndFfprobe() {
  const filmAbs = path.join(ROOT_DIR, 'films', 'sample', 'film.json');
  const mp4Abs = path.join(ROOT_DIR, 'out', 'final.mp4');
  const sheetAbs = path.join(ROOT_DIR, 'out', 'contact_sheet.jpg');

  assert(fs.existsSync(filmAbs), `Missing sample film: ${filmAbs}`);
  assert(fs.existsSync(mp4Abs), `Missing rendered MP4: ${mp4Abs}`);
  assert(fs.existsSync(sheetAbs), `Missing contact sheet: ${sheetAbs}`);

  const filmJson = JSON.parse(fs.readFileSync(filmAbs, 'utf8'));
  let wordsOverride = null;
  if (filmJson.wordsFile) {
    const wordsAbs = path.resolve(ROOT_DIR, filmJson.wordsFile);
    assert(fs.existsSync(wordsAbs), `Missing wordsFile: ${wordsAbs}`);
    wordsOverride = JSON.parse(fs.readFileSync(wordsAbs, 'utf8'));
  }

  const schemaErrs = validateFilmSchemaAndFraming(filmJson, wordsOverride, 'films/sample/film.json');
  assert(schemaErrs.length === 0, `Sample film invariants failed:\n  - ${schemaErrs.join('\n  - ')}`);

  // Verify sample VO WAV exists, has non-silent speech RMS, zero sustained clipping, and matching duration
  const voRel = filmJson.vo || 'films/sample/audio/vo.wav';
  const voAbs = path.isAbsolute(voRel) ? voRel : path.resolve(ROOT_DIR, voRel);
  assert(fs.existsSync(voAbs), `Missing sample VO WAV: ${voAbs}`);
  const voStats = analyzeWavFile(voAbs);
  const expectedDur = filmJson.shots[filmJson.shots.length - 1].t1;
  assert(
    Math.abs(voStats.durationSec - expectedDur) <= 0.25,
    `VO WAV duration ${voStats.durationSec.toFixed(3)}s differs from film.json ${expectedDur.toFixed(3)}s by > 0.25s`
  );
  assert(voStats.rmsDb > -45, `VO WAV appears silent/too quiet: RMS=${voStats.rmsDb.toFixed(2)} dBFS (expected > -45 dB)`);
  assert(
    voStats.maxClipRun < 16 && voStats.clippedRatio < 0.005,
    `VO WAV sustained clipping detected: maxRun=${voStats.maxClipRun}, ratio=${voStats.clippedRatio.toFixed(4)}`
  );

  const probe = await runCommand('ffprobe', [
    '-v', 'error',
    '-show_format',
    '-show_streams',
    '-of', 'json',
    mp4Abs
  ]);
  assert(probe.code === 0, `ffprobe failed (${probe.code}): ${probe.stderr}`);

  const info = JSON.parse(probe.stdout);
  const streams = Array.isArray(info.streams) ? info.streams : [];
  const vStream = streams.find((s) => s.codec_type === 'video');
  const aStream = streams.find((s) => s.codec_type === 'audio');
  const duration = Number(info.format?.duration);

  assert(Boolean(vStream), 'No video stream in out/final.mp4');
  assert(vStream.codec_name === 'h264', `Expected h264 video, got ${vStream.codec_name}`);
  assert(vStream.width === 1080, `Expected width 1080, got ${vStream.width}`);
  assert(vStream.height === 1920, `Expected height 1920, got ${vStream.height}`);
  assert(vStream.pix_fmt === 'yuv420p', `Expected yuv420p, got ${vStream.pix_fmt}`);
  assert(vStream.r_frame_rate === '30/1', `Expected 30/1 fps, got ${vStream.r_frame_rate}`);
  assert(duration >= 50.0 && duration <= 62.0, `Expected duration 50.0..62.0s, got ${duration}`);

  assert(Boolean(aStream), 'No audio stream in out/final.mp4');
  assert(aStream.codec_name === 'aac', `Expected aac audio, got ${aStream.codec_name}`);
  const audioBitRate = Number(aStream.bit_rate || info.format?.bit_rate || 0);
  assert(audioBitRate >= 128000, `Expected audio bit_rate >= 128000 (~192k), got ${audioBitRate}`);

  const sheetBytes = fs.statSync(sheetAbs).size;
  assert(sheetBytes > 10000, `Contact sheet too small (${sheetBytes} bytes)`);

  return {
    durationSec: Number(duration.toFixed(3)),
    video: `${vStream.codec_name} ${vStream.width}x${vStream.height} ${vStream.pix_fmt} ${vStream.r_frame_rate}`,
    audio: `${aStream.codec_name} ${Math.round(audioBitRate / 1000)}kbps`,
    voWav: {
      durationSec: Number(voStats.durationSec.toFixed(3)),
      rmsDb: Number(voStats.rmsDb.toFixed(2)),
      maxClipRun: voStats.maxClipRun
    },
    contactSheetBytes: sheetBytes
  };
}

// ============================================================================
// Gate 7: preview.html Live Interactive Check
// ============================================================================
async function gate7PreviewInteractive(srv, browser) {
  const page = await browser.newPage();
  const errors = attachPageErrorTrap(page);
  try {
    await page.setViewport({ width: 1280, height: 960, deviceScaleFactor: 1 });
    await page.goto(`${srv.url}/preview.html?film=films/sample/film.json`, { waitUntil: 'domcontentloaded' });

    await page.waitForFunction(() => {
      const scr = document.getElementById('scrubber');
      return scr && Number(scr.max) > 100 && Boolean(window.__stickmanRenderer?.timeline);
    }, { timeout: 30000 });

    const initial = await page.evaluate(() => {
      const scr = document.getElementById('scrubber');
      const readout = document.querySelector('#frameCounter, #timeReadout');
      return {
        max: Number(scr.max),
        val: Number(scr.value),
        readout: readout?.textContent || '',
        hasFilm: Boolean(window.__stickmanRenderer?.film),
        hasAudio: Boolean(window.__audioController)
      };
    });
    assert(initial.hasFilm && initial.hasAudio, 'preview.html failed to initialize film/audio controllers');

    // Scrubber seek to frame 120
    await page.evaluate(() => {
      const scr = document.getElementById('scrubber');
      scr.value = '120';
      scr.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const afterScrub = await page.evaluate(() => ({
      val: Number(document.getElementById('scrubber').value),
      readout: document.querySelector('#frameCounter, #timeReadout')?.textContent || ''
    }));
    assert(afterScrub.val === 120 && /0120/.test(afterScrub.readout), `Scrubber failed: ${JSON.stringify(afterScrub)}`);

    // Step +1
    await page.click('#btnStepFwd, #btnNext');
    const afterStep = await page.evaluate(() => ({
      val: Number(document.getElementById('scrubber').value),
      readout: document.querySelector('#frameCounter, #timeReadout')?.textContent || ''
    }));
    assert(afterStep.val === 121 && /0121/.test(afterStep.readout), `Step +1 failed: ${JSON.stringify(afterStep)}`);

    // Play -> brief wait -> Pause
    await page.click('#btnPlay');
    await new Promise((r) => setTimeout(r, 320));
    const duringPlay = await page.evaluate(() => ({
      btnText: document.getElementById('btnPlay').textContent,
      val: Number(document.getElementById('scrubber').value)
    }));
    assert(duringPlay.btnText === 'Pause' || duringPlay.val > 121, `Play did not activate: ${JSON.stringify(duringPlay)}`);
    if (duringPlay.btnText === 'Pause') {
      await page.click('#btnPlay');
    }

    // Reset
    await page.click('#btnReset');
    const afterReset = await page.evaluate(() => ({
      val: Number(document.getElementById('scrubber').value),
      readout: document.querySelector('#frameCounter, #timeReadout')?.textContent || ''
    }));
    assert(afterReset.val === 0 && /0000/.test(afterReset.readout), `Reset failed: ${JSON.stringify(afterReset)}`);
    assert(errors.length === 0, `Errors during preview.html interactive check:\n${errors.join('\n')}`);

    return {
      totalScrubberFrames: initial.max + 1,
      scrubbedTo: afterScrub.val,
      steppedTo: afterStep.val,
      resetTo: afterReset.val
    };
  } finally {
    await page.close();
  }
}

// ============================================================================
// Gate 8: Visual Inspection Stills Export (out/qa_frames/)
// ============================================================================
async function gate8ExtractQaStills() {
  const filmAbs = path.join(ROOT_DIR, 'films', 'sample', 'film.json');
  const mp4Abs = path.join(ROOT_DIR, 'out', 'final.mp4');
  const qaDir = path.join(ROOT_DIR, 'out', 'qa_frames');
  fs.mkdirSync(qaDir, { recursive: true });

  const film = JSON.parse(fs.readFileSync(filmAbs, 'utf8'));
  const words = film.wordsFile
    ? JSON.parse(fs.readFileSync(path.resolve(ROOT_DIR, film.wordsFile), 'utf8'))
    : (film.words || []);
  const fps = film.fps || 30;
  const shots = film.shots || [];
  const totalFrames = Math.round(shots[shots.length - 1].t1 * fps);
  const ending = film.ending || {};
  const holdFrames = ending.holdFrames ?? 6;
  const irisFrames = ending.irisFrames ?? 12;
  const lastWord = words[words.length - 1];
  const freezeFrame = lastWord ? Math.round(lastWord.t0 * fps) : Math.max(0, totalFrames - (holdFrames + irisFrames));

  const faceSwapShot = shots.find((s) => (s.actors || []).some((a) => (a.faces || []).length >= 2)) || shots[1] || shots[0];
  const heroPropShot = shots.find((s) => (s.props || []).some((p) => p.hero)) || shots[0];
  const emphWord = words.find((w) => w.emphasis) || words[Math.floor(words.length / 2)];
  const specialShot = shots.find((s) =>
    s.setOpts?.mode === 'exploded' || s.set === 'macroMechanism' || s.set === 'tunnelCrossSection' || s.setOpts?.povArms
  ) || shots[Math.floor(shots.length * 0.6)];

  const targets = [
    { name: '01_hook.png', frame: Math.min(totalFrames - 1, Math.round((shots[0].t0 + 0.7) * fps)) },
    { name: '02_face_closeup.png', frame: Math.min(totalFrames - 1, Math.round(((faceSwapShot.t0 + faceSwapShot.t1) * 0.55) * fps)) },
    { name: '03_hero_prop_set.png', frame: Math.min(totalFrames - 1, Math.round(((heroPropShot.t0 + heroPropShot.t1) * 0.5) * fps)) },
    { name: '04_caption_emphasis.png', frame: Math.min(totalFrames - 1, Math.round(emphWord.t0 * fps) + 4) },
    { name: '05_special_mode.png', frame: Math.min(totalFrames - 1, Math.round(((specialShot.t0 + specialShot.t1) * 0.5) * fps)) },
    { name: '06_final_hold.png', frame: Math.min(totalFrames - 1, freezeFrame + 2) },
    { name: '07_iris_closing.png', frame: Math.min(totalFrames - 1, freezeFrame + holdFrames + Math.floor(irisFrames * 0.55)) },
    { name: '08_iris_closed.png', frame: totalFrames - 1 }
  ];

  const extracted = [];
  for (const tgt of targets) {
    const outPng = path.join(qaDir, tgt.name);
    const res = await runCommand('ffmpeg', [
      '-y',
      '-v', 'error',
      '-i', mp4Abs,
      '-vf', `select='eq(n\\,${tgt.frame})'`,
      '-vsync', '0',
      '-frames:v', '1',
      outPng
    ]);
    assert(res.code === 0, `ffmpeg still extract failed for ${tgt.name}: ${res.stderr}`);
    assert(fs.existsSync(outPng) && fs.statSync(outPng).size > 1024, `Extracted still invalid: ${outPng}`);
    extracted.push({ file: `out/qa_frames/${tgt.name}`, frame: tgt.frame, bytes: fs.statSync(outPng).size });
  }

  return { qaDir: 'out/qa_frames', stills: extracted };
}

// ============================================================================
// Gate 9: R7 Acoustic VO <-> Subtitle <-> Expression & Lip-Sync Coherence
// ============================================================================
async function gate9VoSubtitleExpressionSync() {
  const filmAbs = path.join(ROOT_DIR, 'films', 'sample', 'film.json');
  const wordsAbs = path.join(ROOT_DIR, 'films', 'sample', 'words.json');
  assert(fs.existsSync(filmAbs), `Missing sample film: ${filmAbs}`);
  assert(fs.existsSync(wordsAbs), `Missing sample words.json: ${wordsAbs}`);

  const filmJson = JSON.parse(fs.readFileSync(filmAbs, 'utf8'));
  const words = JSON.parse(fs.readFileSync(wordsAbs, 'utf8'));
  assert(Array.isArray(words) && words.length > 0, 'films/sample/words.json must be a non-empty array');

  const voRel = filmJson.vo || 'films/sample/audio/vo.wav';
  const voAbs = path.isAbsolute(voRel) ? voRel : path.resolve(ROOT_DIR, voRel);
  assert(fs.existsSync(voAbs), `Missing sample VO WAV: ${voAbs}`);

  const wav = parseWavPcm(voAbs);
  assert(wav.audioFormat === 1 && wav.bitsPerSample === 16,
    `Expected 16-bit PCM WAV for VO, got format=${wav.audioFormat}, bits=${wav.bitsPerSample}`);

  // 1. Acoustic VO <-> Subtitle word boundary check
  const pastDurationWords = [];
  const inactiveWords = [];
  const deadWords = [];
  let activeSpeechCount = 0;

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (!(typeof w?.t0 === 'number' && typeof w?.t1 === 'number' && w.t0 >= 0 && w.t0 < w.t1)) {
      throw new Error(`Invalid word[${i}] timing in words.json: ${JSON.stringify(w)}`);
    }
    if (w.t1 > wav.durationSec + 0.05) {
      pastDurationWords.push({ i, w: w.w, t1: w.t1, wavDur: Number(wav.durationSec.toFixed(3)) });
    }
    const winStart = Math.max(0, w.t0 - 0.04);
    const winEnd = Math.min(wav.durationSec, w.t1 + 0.04);
    const { rms, peak } = measureWavWindowEnergy(wav, winStart, winEnd);
    const isActive = rms >= 0.008 || peak >= 0.025;
    if (isActive) {
      activeSpeechCount++;
    } else {
      inactiveWords.push({ i, w: w.w, t0: w.t0, t1: w.t1, rms: Number(rms.toFixed(5)), peak: Number(peak.toFixed(5)) });
    }
    if (rms < 0.002 && peak < 0.008) {
      deadWords.push({ i, w: w.w, t0: w.t0, t1: w.t1, rms: Number(rms.toFixed(5)), peak: Number(peak.toFixed(5)) });
    }
  }

  assert(pastDurationWords.length === 0,
    `Words fall past VO WAV duration (${wav.durationSec.toFixed(3)}s): ${JSON.stringify(pastDurationWords.slice(0, 5))}`);
  assert(deadWords.length === 0,
    `Silent/dead words with negligible VO energy: ${JSON.stringify(deadWords.slice(0, 8))}`);
  const activeRatio = activeSpeechCount / words.length;
  assert(activeRatio >= 0.95,
    `Only ${(activeRatio * 100).toFixed(1)}% (${activeSpeechCount}/${words.length}) words have active VO speech energy (required >= 95%); examples: ${JSON.stringify(inactiveWords.slice(0, 8))}`);

  // 2. FilmTimeline._getWordState isSpokenActive during active words vs inter-sentence silence gaps
  const fps = filmJson.fps || 30;
  const timeline = new FilmTimeline(filmJson, words);
  let activeWordFramesChecked = 0;
  let gapCount = 0;
  let gapFramesChecked = 0;

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const isLast = i === words.length - 1;
    const nextStartFrame = isLast ? Infinity : Math.round(words[i + 1].t0 * fps);
    const startFrame = Math.round(w.t0 * fps);
    const midFrame = Math.round(((w.t0 + w.t1) * 0.5) * fps);
    const probeFrame = (midFrame >= startFrame && midFrame < nextStartFrame) ? midFrame : startFrame;
    const probeTime = probeFrame / fps;

    if (probeFrame >= startFrame && probeFrame < nextStartFrame && probeTime >= w.t0 - 0.025 && probeTime <= w.t1 + 0.025) {
      const ws = timeline._getWordState(probeFrame);
      assert(ws !== null && ws.isSpokenActive === true,
        `FilmTimeline._getWordState(${probeFrame}) expected isSpokenActive=true during word[${i}] "${w.w}" [${w.t0}, ${w.t1}], got ${JSON.stringify(ws)}`);
      activeWordFramesChecked++;
    }

    if (!isLast) {
      const gap = words[i + 1].t0 - w.t1;
      if (gap > 0.25) {
        gapCount++;
        const firstSilentFrame = Math.ceil((w.t1 + 0.055) * fps);
        const lastSilentFrame = Math.min(nextStartFrame - 1, Math.floor((words[i + 1].t0 - 0.035) * fps));
        assert(firstSilentFrame <= lastSilentFrame,
          `Expected at least one frame inside >0.25s silence gap after word[${i}] "${w.w}" (${w.t1}..${words[i + 1].t0})`);
        for (let f = firstSilentFrame; f <= lastSilentFrame; f++) {
          const ws = timeline._getWordState(f);
          assert(!ws || ws.isSpokenActive === false,
            `FilmTimeline._getWordState(${f}) at ${(f / fps).toFixed(3)}s expected isSpokenActive=false in silence gap after "${w.w}" (t1=${w.t1}), got ${JSON.stringify(ws)}`);
          gapFramesChecked++;
        }
      }
    }
  }
  assert(activeWordFramesChecked >= Math.floor(words.length * 0.8),
    `Too few active word frames checked (${activeWordFramesChecked}/${words.length})`);
  assert(gapCount > 0 && gapFramesChecked > 0,
    `Expected inter-sentence silence gaps (> 0.25s) in sample words.json, found ${gapCount}`);

  // 3. evaluateRig + resolveLipFlapMouth lip-sync & pause fallback coherence
  const lipFlapShapes = new Set(['talk-a', 'talk-e', 'talk-o', 'talk-closed', 'open-shout']);
  const rangedActor = {
    id: 'qa_speaker',
    pos: [0, 0, 0],
    pose: 'stand',
    speakingRanges: [[0.2, 0.9], [1.4, 2.0]],
    faces: [{ at: 0, eyes: 'smug', brows: 'one-up', mouth: 'smirk', extras: [] }]
  };

  const rigInRange = evaluateRig(rangedActor, {
    localTime: 0.5,
    localFrame: 15,
    fps: 30,
    activeWord: 'ruby',
    wordProgress: 0.35,
    wordEmphasis: false,
    shotSeed: 101
  });
  assert(rigInRange.speakingWord === 'ruby', `Expected speakingWord="ruby" inside speakingRange, got "${rigInRange.speakingWord}"`);
  const activeMouth = resolveLipFlapMouth(rigInRange.speakingWord, rigInRange.wordProgress, rigInRange.faceSpec.mouth, rigInRange.wordEmphasis);
  assert(lipFlapShapes.has(activeMouth), `Expected lip-flap mouth inside speakingRange, got "${activeMouth}"`);

  const rigEmph = evaluateRig(rangedActor, {
    localTime: 0.5,
    localFrame: 15,
    fps: 30,
    activeWord: 'sand',
    wordProgress: 0.4,
    wordEmphasis: true,
    shotSeed: 101
  });
  const emphMouth = resolveLipFlapMouth(rigEmph.speakingWord, rigEmph.wordProgress, rigEmph.faceSpec.mouth, rigEmph.wordEmphasis);
  assert(emphMouth === 'open-shout', `Expected emphasized vowel word "sand" to trigger open-shout, got "${emphMouth}"`);

  const rigPause = evaluateRig(rangedActor, {
    localTime: 1.15,
    localFrame: 34,
    fps: 30,
    activeWord: 'ruby',
    wordProgress: 0.5,
    wordEmphasis: false,
    shotSeed: 101
  });
  assert(rigPause.speakingWord === '', `Expected empty speakingWord during pause outside speakingRanges, got "${rigPause.speakingWord}"`);
  const pauseMouth = resolveLipFlapMouth(rigPause.speakingWord, rigPause.wordProgress, rigPause.faceSpec.mouth, rigPause.wordEmphasis);
  assert(pauseMouth === 'smirk', `Expected fallback to baseMouth "smirk" outside speakingRanges, got "${pauseMouth}"`);

  const boolSpeaker = {
    id: 'qa_bool_speaker',
    pos: [0, 0, 0],
    pose: 'stand',
    speaking: true,
    punchlineHoldAt: 1.5,
    faces: [{ at: 0, eyes: 'dot', brows: 'flat', mouth: 'line', extras: [] }]
  };
  const rigSilentPause = evaluateRig(boolSpeaker, {
    localTime: 0.8,
    localFrame: 24,
    fps: 30,
    activeWord: '', // renderer clears activeWord when isSpokenActive === false
    wordProgress: 0,
    wordEmphasis: false,
    shotSeed: 202
  });
  assert(rigSilentPause.speakingWord === '', 'Expected empty speakingWord when isSpokenActive is false');
  assert(
    resolveLipFlapMouth(rigSilentPause.speakingWord, rigSilentPause.wordProgress, rigSilentPause.faceSpec.mouth, rigSilentPause.wordEmphasis) === 'line',
    'Expected fallback to baseMouth "line" during non-speaking pause'
  );
  const rigHold = evaluateRig(boolSpeaker, {
    localTime: 1.6,
    localFrame: 48,
    fps: 30,
    activeWord: 'alarm',
    wordProgress: 0.25,
    wordEmphasis: false,
    shotSeed: 202
  });
  assert(rigHold.isPunchlineHold === true && rigHold.speakingWord === '', 'Expected punchlineHold to suppress lip-flap speakingWord');

  // 4. Sample film face keys, holds <= 1.5s, and speaking / speakingRanges coherence
  let totalActorsChecked = 0;
  let speakingActorsCount = 0;
  let speakingRangeCount = 0;
  let maxFaceHoldSec = 0;

  for (const s of filmJson.shots || []) {
    const dur = (s.t1 ?? 0) - (s.t0 ?? 0);
    for (const actor of (s.actors || [])) {
      totalActorsChecked++;
      const faces = Array.isArray(actor.faces) ? [...actor.faces].sort((a, b) => (a.at ?? 0) - (b.at ?? 0)) : [];
      assert(faces.length > 0 || dur <= 1.5 + 1e-6,
        `Shot ${s.id} actor ${actor.id} missing faces for ${dur.toFixed(2)}s shot`);

      if (faces.length > 0) {
        assert((faces[0].at ?? 0) >= -1e-6 && (faces[0].at ?? 0) <= 1.5 + 1e-6,
          `Shot ${s.id} actor ${actor.id} invalid initial face timestamp at=${faces[0].at}`);
        for (let fi = 0; fi < faces.length; fi++) {
          const f = faces[fi];
          assert(typeof f.at === 'number' && f.at >= -1e-6 && f.at <= dur + 1e-6,
            `Shot ${s.id} actor ${actor.id} face[${fi}].at=${f.at} outside shot bounds [0, ${dur.toFixed(3)}]`);
          assert(VALID_FACE_EYES.has(f.eyes), `Shot ${s.id} actor ${actor.id} invalid face.eyes="${f.eyes}"`);
          assert(VALID_FACE_BROWS.has(f.brows), `Shot ${s.id} actor ${actor.id} invalid face.brows="${f.brows}"`);
          assert(VALID_FACE_MOUTHS.has(f.mouth), `Shot ${s.id} actor ${actor.id} invalid face.mouth="${f.mouth}"`);
          if (f.extras !== undefined) {
            assert(Array.isArray(f.extras), `Shot ${s.id} actor ${actor.id} face.extras must be an array`);
            for (const ex of f.extras) {
              assert(VALID_FACE_EXTRAS.has(ex), `Shot ${s.id} actor ${actor.id} invalid face extra "${ex}"`);
            }
          }
          const nextAt = fi + 1 < faces.length ? faces[fi + 1].at : dur;
          const hold = nextAt - f.at;
          if (hold > maxFaceHoldSec) maxFaceHoldSec = hold;
          assert(hold <= 1.5 + 1e-6,
            `Shot ${s.id} actor ${actor.id} face[${fi}] hold ${hold.toFixed(3)}s > 1.5s`);
        }
      }

      if (actor.speakingRanges !== undefined) {
        assert(Array.isArray(actor.speakingRanges) && actor.speakingRanges.length > 0,
          `Shot ${s.id} actor ${actor.id} speakingRanges must be a non-empty array when specified`);
        speakingActorsCount++;
        for (const r of actor.speakingRanges) {
          const r0 = Array.isArray(r) ? Number(r[0]) : Number(r?.t0);
          const r1 = Array.isArray(r) ? Number(r[1]) : Number(r?.t1);
          assert(Number.isFinite(r0) && Number.isFinite(r1) && r0 >= -1e-6 && r0 < r1 && r1 <= dur + 1e-6,
            `Shot ${s.id} actor ${actor.id} speakingRange [${r0}, ${r1}] outside shot bounds [0, ${dur.toFixed(3)}]`);
          const g0 = s.t0 + r0;
          const g1 = s.t0 + r1;
          const overlapsWord = words.some((w) => w.t1 >= g0 - 0.05 && w.t0 <= g1 + 0.05);
          assert(overlapsWord,
            `Shot ${s.id} actor ${actor.id} speakingRange [${r0.toFixed(3)}, ${r1.toFixed(3)}] (global ${g0.toFixed(3)}..${g1.toFixed(3)}s) does not align with any word in words.json`);
          speakingRangeCount++;
        }
      } else if (actor.speaking === true) {
        speakingActorsCount++;
        const shotOverlapsWord = words.some((w) => w.t1 >= s.t0 - 0.05 && w.t0 <= s.t1 + 0.05);
        assert(shotOverlapsWord,
          `Shot ${s.id} actor ${actor.id} has speaking=true but shot [${s.t0}, ${s.t1}] overlaps no words in words.json`);
      }
    }
  }

  assert(totalActorsChecked > 0 && speakingActorsCount > 0,
    `Expected speaking actors in films/sample/film.json (actors=${totalActorsChecked}, speaking=${speakingActorsCount})`);

  return {
    wordCount: words.length,
    voDurationSec: Number(wav.durationSec.toFixed(3)),
    activeSpeechWords: activeSpeechCount,
    activeSpeechPct: Number((activeRatio * 100).toFixed(1)),
    deadWords: deadWords.length,
    silenceGapsChecked: gapCount,
    silenceGapFramesChecked: gapFramesChecked,
    activeWordFramesChecked,
    actorsChecked: totalActorsChecked,
    speakingActorsCount,
    speakingRangeCount,
    maxFaceHoldSec: Number(maxFaceHoldSec.toFixed(3))
  };
}

// ============================================================================
// Runner
// ============================================================================
async function main() {
  const summary = {
    passed: true,
    gates: {}
  };

  let srv = null;
  let browser = null;

  const runGate = async (name, fn) => {
    try {
      const details = await fn();
      summary.gates[name] = { status: 'PASS', details };
      console.log(`[PASS] ${name}`);
    } catch (err) {
      summary.passed = false;
      summary.gates[name] = { status: 'FAIL', error: err?.stack || err?.message || String(err) };
      console.error(`[FAIL] ${name}: ${err?.message || err}`);
    }
  };

  try {
    await runGate('gate1_static_scan', gate1StaticScan);

    srv = await startServer({ rootDir: ROOT_DIR, port: 0 });
    browser = await launchHeadlessBrowser();

    await runGate('gate2_post_and_fonts', () => gate2PostAndFonts(srv, browser));
    await runGate('gate3_determinism_sha256', () => gate3Determinism(srv));
    await runGate('gate4_coverage_matrix', () => gate4CoverageMatrix(srv, browser));
    await runGate('gate5_builder_and_audio', () => gate5BuilderAndAudio(srv, browser));
    await runGate('gate6_sample_and_ffprobe', gate6SampleAndFfprobe);
    await runGate('gate7_preview_interactive', () => gate7PreviewInteractive(srv, browser));
    await runGate('gate8_qa_stills_export', gate8ExtractQaStills);
    await runGate('gate9_vo_subtitle_expression_sync', gate9VoSubtitleExpressionSync);
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (srv) await srv.close().catch(() => {});
  }

  console.log('\n=== VERIFY_ALL SUMMARY ===');
  console.log(JSON.stringify(summary, null, 2));
  process.exit(summary.passed ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
