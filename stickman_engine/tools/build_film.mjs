import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { mulberry32, hashString } from '../engine/prng.js';
import { clamp } from '../engine/easing.js';
import { evaluateCamera } from '../engine/camera.js';
import { LIGHTING_PRESETS } from '../engine/lighting.js';
import { TRANSITION_TYPES } from '../engine/transitions.js';
import { STICKMAN_H } from '../engine/characters/Character.js';
import { getPoseParams } from '../engine/characters/poses.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, '..');

const VALID_EYE_TYPES = ['dot', 'smug', 'wide', 'happy', 'squint', 'side', 'sleep'];
const VALID_BROW_TYPES = ['flat', 'raised', 'angry', 'worried', 'one-up'];
const VALID_MOUTH_TYPES = ['line', 'smirk', 'o', 'open-shout', 'grin-teeth', 'grimace'];

const MOOD_FACE_SEQUENCES = {
  'smug-heist': [
    { eyes: 'side', brows: 'raised', mouth: 'smirk' },
    { eyes: 'smug', brows: 'one-up', mouth: 'grin-teeth' },
    { eyes: 'smug', brows: 'one-up', mouth: 'smirk' }
  ],
  alert: [
    { eyes: 'dot', brows: 'flat', mouth: 'line' },
    { eyes: 'side', brows: 'raised', mouth: 'line' },
    { eyes: 'squint', brows: 'angry', mouth: 'line' }
  ],
  'skeptic-boast': [
    { eyes: 'smug', brows: 'one-up', mouth: 'smirk' },
    { eyes: 'smug', brows: 'raised', mouth: 'grin-teeth' },
    { eyes: 'happy', brows: 'one-up', mouth: 'smirk' }
  ],
  nervous: [
    { eyes: 'wide', brows: 'worried', mouth: 'o' },
    { eyes: 'side', brows: 'worried', mouth: 'grimace' },
    { eyes: 'wide', brows: 'raised', mouth: 'o' }
  ],
  'panic-alarm': [
    { eyes: 'wide', brows: 'worried', mouth: 'open-shout' },
    { eyes: 'squint', brows: 'angry', mouth: 'open-shout' },
    { eyes: 'wide', brows: 'worried', mouth: 'grimace' }
  ],
  shocked: [
    { eyes: 'wide', brows: 'raised', mouth: 'o' },
    { eyes: 'wide', brows: 'worried', mouth: 'o' },
    { eyes: 'side', brows: 'worried', mouth: 'grimace' }
  ],
  curious: [
    { eyes: 'side', brows: 'one-up', mouth: 'line' },
    { eyes: 'wide', brows: 'one-up', mouth: 'o' },
    { eyes: 'squint', brows: 'one-up', mouth: 'line' }
  ],
  triumph: [
    { eyes: 'happy', brows: 'raised', mouth: 'grin-teeth' },
    { eyes: 'smug', brows: 'one-up', mouth: 'grin-teeth' },
    { eyes: 'happy', brows: 'raised', mouth: 'smirk' }
  ],
  defeated: [
    { eyes: 'squint', brows: 'angry', mouth: 'open-shout' },
    { eyes: 'wide', brows: 'worried', mouth: 'grimace' },
    { eyes: 'squint', brows: 'worried', mouth: 'grimace' }
  ]
};

function round3(n) {
  return Math.round(n * 1000) / 1000;
}

function slugify(str) {
  return String(str || 'custom-short')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'custom-short';
}

function titleFromIdea(idea) {
  const words = String(idea || '')
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 6);
  if (words.length === 0) return 'Untitled Clockwork Short';
  return words.map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' ');
}

function inferMoodFromFaces(faces) {
  const first = Array.isArray(faces) && faces.length > 0 ? faces[0] : null;
  if (!first) return 'alert';
  if (first.mouth === 'open-shout') return first.brows === 'angry' ? 'defeated' : 'panic-alarm';
  if (first.mouth === 'grin-teeth') return first.eyes === 'happy' ? 'triumph' : 'smug-heist';
  if (first.mouth === 'smirk') return first.eyes === 'smug' ? 'skeptic-boast' : 'smug-heist';
  if (first.mouth === 'o') return first.brows === 'worried' ? 'nervous' : 'shocked';
  if (first.brows === 'one-up') return 'curious';
  return 'alert';
}

/**
 * Generates deterministic, emotion-coherent face keyframes spaced <= 1.25s apart
 * so no face holds > 1.5s and every transition stays within the shot's mood.
 */
function buildFacesTrack(durationSec, baseSpec = {}, _rng = null) {
  void _rng;
  const dur = Math.max(1.2, durationSec);
  const step = dur > 2.2 ? 1.05 : Math.min(1.25, dur * 0.52);
  const mood = baseSpec.mood && MOOD_FACE_SEQUENCES[baseSpec.mood]
    ? baseSpec.mood
    : inferMoodFromFaces([baseSpec]);
  const seq = MOOD_FACE_SEQUENCES[mood] || MOOD_FACE_SEQUENCES.alert;
  const extras = Array.isArray(baseSpec.extras) ? [...baseSpec.extras] : [];

  const track = [];
  let t = 0;
  let idx = 0;
  while (t < dur - 0.18) {
    const template = seq[idx % seq.length];
    let eyes = idx === 0 && VALID_EYE_TYPES.includes(baseSpec.eyes) ? baseSpec.eyes : template.eyes;
    let brows = idx === 0 && VALID_BROW_TYPES.includes(baseSpec.brows) ? baseSpec.brows : template.brows;
    let mouth = idx === 0 && VALID_MOUTH_TYPES.includes(baseSpec.mouth) ? baseSpec.mouth : template.mouth;

    if (track.length > 0) {
      const prev = track[track.length - 1];
      if (prev.eyes === eyes && prev.brows === brows && prev.mouth === mouth) {
        const alt = seq[(idx + 1) % seq.length];
        eyes = alt.eyes;
        brows = alt.brows;
        mouth = alt.mouth;
      }
    }

    track.push({
      at: idx === 0 ? 0 : round3(t),
      eyes,
      brows,
      mouth,
      extras: [...extras]
    });

    t += step;
    idx++;
  }
  return track;
}

function computeSpeakingRangesFromWords(shotWords, shotT0, shotDur, wordRange = null) {
  if (!Array.isArray(shotWords) || shotWords.length === 0) return [];
  const startIdx = Array.isArray(wordRange) ? Math.max(0, Number(wordRange[0]) || 0) : 0;
  const endIdx = Array.isArray(wordRange)
    ? Math.min(shotWords.length - 1, Number(wordRange[1]) ?? (shotWords.length - 1))
    : (shotWords.length - 1);
  if (endIdx < startIdx) return [];

  const raw = [];
  for (let i = startIdx; i <= endIdx; i++) {
    const w = shotWords[i];
    if (!w) continue;
    const r0 = round3(clamp(w.t0 - shotT0 - 0.02, 0, shotDur));
    const r1 = round3(clamp(w.t1 - shotT0 + 0.02, 0, shotDur));
    if (r1 > r0 + 0.01) {
      raw.push([r0, r1]);
    }
  }
  if (raw.length === 0) return [];

  const merged = [raw[0]];
  for (let i = 1; i < raw.length; i++) {
    const prev = merged[merged.length - 1];
    const cur = raw[i];
    if (cur[0] <= prev[1] + 0.03) {
      prev[1] = Math.max(prev[1], cur[1]);
    } else {
      merged.push(cur);
    }
  }
  return merged;
}

/**
 * Projects an actor's head center into normalized screen coordinates (0% = top, 100% = bottom)
 * using exact Three.js camera projection + Character.js geometry constants.
 */
function measureActorHeadScreenY(shot, actor, castSpec, localTime, filmSeed) {
  const dur = Math.max(0.1, shot.t1 - shot.t0);
  const safeSeed = (filmSeed !== undefined && filmSeed !== null) ? (Number(filmSeed) >>> 0) : 1;
  const camSeed = (safeSeed ^ hashString(`${shot.id}:cam`)) >>> 0;
  const actorSeed = (safeSeed ^ hashString(`${shot.id}:${actor.id}`)) >>> 0;
  const camEval = evaluateCamera(shot.camera || {}, dur, localTime, camSeed);

  const cam = new THREE.PerspectiveCamera(camEval.fov ?? 45, 1080 / 1920, 0.05, 250);
  cam.position.copy(camEval.position);
  cam.up.set(0, 1, 0);
  cam.lookAt(camEval.lookAt);
  if (camEval.roll) cam.rotateZ(camEval.roll);
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();

  const bodyH = clamp(castSpec?.bodyH ?? 0.95, 0.75, 1.30);
  const pose = getPoseParams(actor.pose || 'stand', localTime, 30, actorSeed);
  const H = STICKMAN_H;
  const headBaseY = 1.0 + bodyH - 0.092 + 0.46;

  const basePos = actor.pos || [0, 0, 0];
  let ax = basePos[0] ?? 0;
  let ay = basePos[1] ?? 0;
  let az = basePos[2] ?? 0;
  if (Array.isArray(actor.posTo)) {
    const p = clamp(localTime / Math.max(0.15, actor.moveDuration ?? 1.2), 0, 1);
    ax += (actor.posTo[0] - ax) * p;
    ay += (actor.posTo[1] - ay) * p;
    az += (actor.posTo[2] - az) * p;
  }

  const headX = ax + (pose.headOffset?.[0] ?? 0) * H;
  const headY = ay + ((pose.rootOffsetY ?? 0) + headBaseY + (pose.headOffset?.[1] ?? 0)) * H;
  const headZ = az;

  const vCenter = new THREE.Vector3(headX, headY, headZ).project(cam);
  const vBottom = new THREE.Vector3(headX, headY - 0.46 * H, headZ).project(cam);

  const pctCenter = (1 - (vCenter.y * 0.5 + 0.5)) * 100;
  const pctBottom = (1 - (vBottom.y * 0.5 + 0.5)) * 100;
  return { pctCenter, pctBottom, headY };
}

/**
 * Calibrates shot camera lookAt.y (and vertical camera offset if needed) so visible character
 * heads project to y ~ 35-45% and stay strictly above the y = 66-74% caption band.
 */
function calibrateShotFraming(shot, cast, filmSeed) {
  const actors = Array.isArray(shot.actors) ? shot.actors : [];
  if (actors.length === 0) return shot;

  const dur = Math.max(0.1, shot.t1 - shot.t0);
  const midT = dur * 0.5;
  const primary = actors[0];
  const castSpec = cast[primary.id] || {};

  // Iteratively adjust lookAt[1] so primary actor head lands near 40% screen height
  for (let iter = 0; iter < 8; iter++) {
    const m = measureActorHeadScreenY(shot, primary, castSpec, midT, filmSeed);
    if (m.pctCenter >= 36.5 && m.pctCenter <= 43.5 && m.pctBottom < 63.0) {
      break;
    }
    const targetPct = 40.0;
    const errPct = m.pctCenter - targetPct;
    const dist = Math.hypot(
      (shot.camera.from?.[0] ?? 0) - (primary.pos?.[0] ?? 0),
      (shot.camera.from?.[1] ?? 1.2) - m.headY,
      (shot.camera.from?.[2] ?? 3.0) - (primary.pos?.[2] ?? 0)
    );
    const fovRad = THREE.MathUtils.degToRad(2 * Math.atan(18 / (shot.camera.lens || 45)) * (180 / Math.PI));
    const viewH = 2 * Math.tan(fovRad * 0.5) * Math.max(0.8, dist);
    // If pctCenter > targetPct (head is too low on screen), move lookAt DOWN (negative delta)
    // so head rises toward 40% screen height.
    const deltaLookY = clamp(-(errPct / 100) * viewH, -1.2, 1.2);
    shot.camera.lookAt[1] = round3((shot.camera.lookAt[1] ?? 0.85) + deltaLookY);
    if (Array.isArray(shot.camera.lookAtTo)) {
      shot.camera.lookAtTo[1] = round3(shot.camera.lookAtTo[1] + deltaLookY);
    }
  }
  return shot;
}

/**
 * Distributes a word list deterministically inside [t0, t1] without exceeding shot bounds.
 */
function timeShotWords(wordSpecs, t0, t1, reserveEndSec = 0) {
  const count = wordSpecs.length;
  if (count === 0) return [];
  const availStart = t0 + 0.03;
  const availEnd = Math.max(availStart + 0.25, t1 - 0.04 - reserveEndSec);
  const totalSpan = availEnd - availStart;

  const weights = wordSpecs.map((ws) => {
    const clean = String(ws.w).replace(/[^a-zA-Z0-9]/g, '');
    const punctPause = /[.,!?;:—]$/.test(ws.w) ? 0.28 : 0;
    return 0.45 + Math.min(8, clean.length) * 0.09 + punctPause;
  });
  const sumW = weights.reduce((a, b) => a + b, 0);

  const out = [];
  let cur = availStart;
  for (let i = 0; i < count; i++) {
    const slice = (weights[i] / sumW) * totalSpan;
    const wT0 = round3(cur);
    const wT1 = round3(Math.min(availEnd, cur + Math.max(0.11, slice * 0.88)));
    out.push({
      w: wordSpecs[i].w,
      t0: wT0,
      t1: wT1 > wT0 ? wT1 : round3(wT0 + 0.12),
      emphasis: Boolean(wordSpecs[i].emphasis)
    });
    cur += slice;
  }
  return out;
}

function makeWordSpecs(sentence, emphasisWordsSet) {
  return sentence
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => {
      const bare = w.toLowerCase().replace(/[^a-z0-9]/g, '');
      let emphasis = false;
      if (emphasisWordsSet && emphasisWordsSet.has(bare)) {
        emphasisWordsSet.delete(bare);
        emphasis = true;
      }
      return { w, emphasis };
    });
}

function buildHarborCast() {
  return {
    pip: {
      body: 'bean',
      bodyW: 0.90,
      bodyH: 0.90,
      color: '#f28a2e',
      hair: 'beanie-teal',
      extras: ['nametag:PIP', 'backpack-strap']
    },
    mira: {
      body: 'egg',
      bodyW: 0.92,
      bodyH: 0.98,
      color: '#2fb5a6',
      hair: 'bun-pencil',
      details: { pocket: true },
      extras: ['nametag:MIRA', 'headset']
    },
    chief: {
      body: 'capsule-tall',
      bodyW: 0.96,
      bodyH: 1.18,
      color: '#2f5fd0',
      hat: 'cap-police',
      details: { collar: 'V', buttons: 3, badge: true, belt: true },
      extras: ['nametag:CHIEF']
    },
    bart: {
      body: 'capsule',
      bodyW: 0.95,
      bodyH: 1.05,
      color: '#9aa0a8',
      hair: 'side-part-black',
      details: { buttons: 3, belt: true },
      extras: ['nametag:BART']
    }
  };
}

function buildHarborHeist({ slug, seed, voPath, musicPath, wordsPath }) {
  const cast = buildHarborCast();
  const emphasisQueue = new Set(['sand', 'mercury', 'outside']);

  const shotPlan = [
    // Beat 1: Paradox Hook (0.0 - 4.0 s)
    {
      id: 's01', beat: 1, dur: 1.9,
      set: 'vaultHall', setOpts: { mode: 'pedestal', rubyPresent: true },
      lighting: 'vault-gold', transitionIn: 'cut',
      camera: { move: 'pushIn', from: [0.15, 1.05, 2.75], to: [0.08, 1.00, 2.45], lookAt: [-0.25, 0.78, -0.15], lens: 40 },
      actors: [{
        id: 'pip', pos: [-0.72, 0, 0.25], posTo: [-0.58, 0, 0.18], pose: 'sneak',
        poseTransitions: [{ at: 0.95, pose: 'point', durationFrames: 4 }],
        mood: 'smug-heist', speaking: false,
        faces: buildFacesTrack(1.9, { mood: 'smug-heist', extras: ['bandit-mask'] })
      }],
      props: [{ type: 'sand-pouch', pos: [-0.25, 0.88, -0.22], hero: true, anim: [] }],
      fx: [{ type: 'dust', count: 40, pos: [0, 1.2, -0.3] }, { type: 'sparkles', count: 14, pos: [0, 1.15, -0.35], spread: 0.4 }],
      sfx: [{ at: 0.0, file: 'films/sample/audio/sfx_whoosh.wav', gain: 0.34 }],
      text: 'If you swap this ruby for the exact'
    },
    {
      id: 's02', beat: 1, dur: 2.1,
      set: 'vaultHall', setOpts: { mode: 'pedestal', rubyPresent: true },
      lighting: 'vault-gold',
      lightingShifts: [{ at: 0.9, duration: 0.8, type: 'red-alarm' }],
      transitionIn: 'cut',
      camera: { move: 'snapZoom', from: [-0.45, 1.02, 2.35], to: [-0.45, 0.98, 2.05], lookAt: [-0.48, 0.82, 0.1], lens: 38, lensTo: 54 },
      actors: [{
        id: 'pip', pos: [-0.52, 0, 0.15], pose: 'hand-on-hip',
        poseTransitions: [{ at: 1.05, pose: 'shrug', durationFrames: 4 }],
        mood: 'smug-heist', speaking: false,
        faces: buildFacesTrack(2.1, { mood: 'smug-heist', eyes: 'smug', brows: 'one-up', mouth: 'grin-teeth', extras: ['bandit-mask'] })
      }],
      props: [{ type: 'sand-pouch', pos: [-0.22, 0.85, -0.25], hero: true }],
      fx: [{ type: 'dust', count: 28, pos: [0, 1.1, -0.2] }],
      sfx: [{ at: 0.85, file: 'films/sample/audio/sfx_snap.wav', gain: 0.42 }],
      text: 'same weight in sand, you lock yourself inside.'
    },

    // Beat 2: Rule / Setup (4.0 - 10.0 s)
    {
      id: 's03', beat: 2, dur: 2.0,
      set: 'galleryDay', setOpts: {},
      lighting: 'day-interior-window',
      transitionIn: 'throughWindow',
      camera: { move: 'throughWindow', from: [3.4, 1.55, 2.2], to: [1.1, 1.15, 2.55], portalPos: [2.6, 1.55, 0.8], lookAt: [-0.2, 0.85, -0.4], lens: 32 },
      actors: [{
        id: 'bart', pos: [-0.45, 0, -0.35], posTo: [0.15, 0, -0.35], pose: 'walk',
        mood: 'alert', speaking: false,
        faces: buildFacesTrack(2.0, { mood: 'alert' })
      }],
      fx: [{ type: 'dust', count: 45, pos: [1.2, 1.6, 0.1] }],
      sfx: [{ at: 0.0, file: 'films/sample/audio/sfx_whoosh.wav', gain: 0.35 }],
      text: 'Harbor Hall seals every steel'
    },
    {
      id: 's04', beat: 2, dur: 2.0,
      set: 'briefingRoom', setOpts: {},
      lighting: 'fluorescent-institutional', transitionIn: 'cut',
      camera: { move: 'arcLeft', from: [0.35, 1.12, 2.8], to: [-0.2, 1.12, 2.75], lookAt: [-0.1, 0.86, -0.25], lens: 42 },
      actors: [
        {
          id: 'chief', pos: [-0.55, 0, 0.05], pose: 'point',
          poseTransitions: [{ at: 0.9, pose: 'arms-crossed', durationFrames: 4 }],
          mood: 'alert', speaking: false,
          faces: buildFacesTrack(2.0, { mood: 'alert', eyes: 'squint', brows: 'angry', mouth: 'line' })
        },
        {
          id: 'bart', pos: [0.65, 0, -0.05], pose: 'stand',
          mood: 'nervous', speaking: false,
          faces: buildFacesTrack(2.0, { mood: 'nervous' })
        }
      ],
      sfx: [{ at: 0.1, file: 'films/sample/audio/sfx_pop.wav', gain: 0.32 }],
      text: 'gate whenever the plinth senses zero'
    },
    {
      id: 's05', beat: 2, dur: 2.0,
      set: 'vaultHall', setOpts: { mode: 'pedestal', rubyPresent: true },
      lighting: 'canteen-spotlight', transitionIn: 'cut',
      camera: { move: 'craneDown', from: [0.25, 1.45, 2.55], to: [0.15, 1.05, 2.35], lookAt: [0, 0.82, -0.25], lens: 45 },
      actors: [{
        id: 'pip', pos: [-0.85, 0, -0.1], pose: 'peek-from-behind',
        mood: 'curious', speaking: false,
        faces: buildFacesTrack(2.0, { mood: 'curious', eyes: 'wide', brows: 'one-up', mouth: 'o', extras: ['bandit-mask'] })
      }],
      fx: [{ type: 'dust', count: 35, pos: [0, 1.4, -0.2] }],
      sfx: [{ at: 0.3, file: 'films/sample/audio/sfx_thud.wav', gain: 0.36 }],
      text: 'weight, never lift that glass hood.'
    },

    // Beat 3: Skeptic Quote (10.0 - 15.0 s)
    {
      id: 's06', beat: 3, dur: 2.6,
      set: 'vaultHall', setOpts: { mode: 'pedestal', rubyPresent: true },
      lighting: 'vault-gold', transitionIn: 'cut',
      camera: { move: 'pushIn', from: [-0.35, 1.04, 2.25], to: [-0.28, 1.02, 1.98], lookAt: [-0.42, 0.82, 0.2], lens: 50 },
      actors: [{
        id: 'pip', pos: [-0.45, 0, 0.2], pose: 'shrug',
        poseTransitions: [{ at: 1.15, pose: 'arms-crossed', durationFrames: 4 }],
        mood: 'skeptic-boast', speaking: false, speakingWordRange: [5, 7],
        faces: buildFacesTrack(2.6, { mood: 'skeptic-boast', extras: ['bandit-mask'] })
      }],
      sfx: [{ at: 0.05, file: 'films/sample/audio/sfx_pop.wav', gain: 0.30 }],
      text: 'Pip smirks into his headset: Same mass, same'
    },
    {
      id: 's07', beat: 3, dur: 2.4,
      set: 'controlRoom', setOpts: {},
      lighting: 'control-room-blue', transitionIn: 'cut',
      camera: { move: 'arcRight', from: [-0.25, 1.08, 2.45], to: [0.25, 1.08, 2.35], lookAt: [0.05, 0.86, -0.35], lens: 46 },
      actors: [{
        id: 'mira', pos: [0.1, 0, -0.2], pose: 'hold-phone',
        poseTransitions: [{ at: 1.1, pose: 'facepalm', durationFrames: 4 }],
        mood: 'curious', speaking: false,
        faces: buildFacesTrack(2.4, { mood: 'curious', eyes: 'squint', brows: 'one-up', mouth: 'line' })
      }],
      fx: [{ type: 'screenUI', pos: [-0.85, 1.45, -1.5], label: 'MASS: 14.2 OZ' }],
      text: 'pressure, nothing trips a simple spring scale.'
    },

    // Beat 4: Action (15.0 - 20.2 s)
    {
      id: 's08', beat: 4, dur: 1.7,
      set: 'vaultHall', setOpts: { mode: 'pedestal', rubyPresent: true },
      lighting: 'vault-gold', transitionIn: 'followObject',
      camera: { move: 'followObject', from: [-0.85, 1.08, 2.35], to: [-0.15, 1.04, 2.15], lookAt: [-0.35, 0.82, -0.1], lens: 42 },
      actors: [{
        id: 'pip', pos: [-0.72, 0, 0.15], posTo: [-0.35, 0, 0.05], pose: 'sneak',
        mood: 'smug-heist', speaking: false,
        faces: buildFacesTrack(1.7, { mood: 'smug-heist', extras: ['bandit-mask'] })
      }],
      props: [{
        type: 'sand-pouch', pos: [-0.45, 0.86, -0.25], hero: true,
        anim: [{ do: 'slide', at: 0.2, duration: 0.9, to: [0.0, 0.98, -0.35] }]
      }],
      sfx: [{ at: 0.0, file: 'films/sample/audio/sfx_whoosh.wav', gain: 0.38 }],
      text: 'He slides the sand pouch onto'
    },
    {
      id: 's09', beat: 4, dur: 1.6,
      set: 'vaultHall', setOpts: { mode: 'pedestal', rubyPresent: false },
      lighting: 'vault-gold', transitionIn: 'whipPan',
      camera: { move: 'whipPan', from: [-0.25, 1.05, 2.15], to: [0.1, 1.02, 2.05], lookAt: [-0.15, 0.84, -0.1], lens: 48, whipDeg: 32 },
      actors: [{
        id: 'pip', pos: [-0.30, 0, 0.05], pose: 'carry-bag', impactAt: 0.45,
        mood: 'triumph', speaking: false,
        faces: buildFacesTrack(1.6, { mood: 'triumph', extras: ['bandit-mask'] })
      }],
      fx: [
        { type: 'sparkles', count: 22, pos: [0, 1.15, -0.35], spread: 0.55 },
        { type: 'impactLines', count: 14, pos: [0, 1.12, -0.35], at: 0.35, duration: 0.35 }
      ],
      sfx: [{ at: 0.2, file: 'films/sample/audio/sfx_shimmer.wav', gain: 0.45 }],
      text: 'the brass plate, snatches the ruby,'
    },
    {
      id: 's10', beat: 4, dur: 1.9,
      set: 'vaultHall', setOpts: { mode: 'pedestal', rubyPresent: false },
      lighting: 'night-cell-moon',
      lightingShifts: [{ at: 0.65, duration: 0.75, type: 'door-open' }],
      transitionIn: 'cut',
      camera: { move: 'pullOut', from: [0.25, 1.02, 2.3], to: [0.45, 1.08, 2.65], lookAt: [0.2, 0.82, 0.0], lens: 36 },
      actors: [{
        id: 'pip', pos: [0.55, 0, 0.2], pose: 'lean-on-object',
        poseTransitions: [{ at: 0.9, pose: 'hand-on-hip', durationFrames: 4 }],
        mood: 'smug-heist', speaking: false,
        faces: buildFacesTrack(1.9, { mood: 'smug-heist', eyes: 'smug', brows: 'one-up', mouth: 'smirk', extras: ['bandit-mask', 'sunglasses'] })
      }],
      sfx: [{ at: 0.6, file: 'films/sample/audio/sfx_pop.wav', gain: 0.35 }],
      text: 'and waits beside the vault door.'
    },

    // Beat 5: Weird Consequence + Escalation (20.2 - 29.6 s)
    {
      id: 's11', beat: 5, dur: 2.2,
      set: 'streetExterior', setOpts: {},
      lighting: 'night-sleep-blue', transitionIn: 'flashCut',
      camera: { move: 'snapZoom', from: [-1.35, 1.25, 2.4], to: [-1.35, 1.25, 1.6], lookAt: [-1.35, 1.15, -1.92], lens: 34, lensTo: 48 },
      actors: [],
      props: [{ type: 'briefcase', pos: [-1.35, 0.0, -1.1], hero: true, anim: [{ do: 'bounce', at: 0.3, duration: 0.5 }] }],
      fx: [
        { type: 'debris', count: 22, pos: [-1.35, 0.8, -1.7], at: 0.2 },
        { type: 'impactLines', count: 14, pos: [-1.35, 1.25, -1.85], at: 0.2, duration: 0.4 }
      ],
      sfx: [{ at: 0.15, file: 'films/sample/audio/sfx_thud.wav', gain: 0.55 }],
      text: 'Heavy shutters slam shut!'
    },
    {
      id: 's12', beat: 5, dur: 2.6,
      set: 'vaultHall', setOpts: { mode: 'pedestal', rubyPresent: false },
      lighting: 'night-cell-moon',
      lightingShifts: [{ at: 0.0, duration: 2.6, type: 'red-alarm' }],
      transitionIn: 'cut',
      camera: { move: 'handheld', from: [0.0, 1.08, 2.85], to: [0.12, 1.06, 2.65], lookAt: [0.0, 0.84, 0.0], lens: 42 },
      actors: [
        {
          id: 'pip', pos: [-0.45, 0, 0.15], pose: 'shout-with-fist-up',
          poseTransitions: [{ at: 1.2, pose: 'facepalm', durationFrames: 4 }],
          mood: 'panic-alarm', speaking: false,
          faces: buildFacesTrack(2.6, { mood: 'panic-alarm', extras: ['bandit-mask', 'sweat-drop', 'stress-lines'] })
        },
        {
          id: 'bart', pos: [1.1, 0, -0.35], posTo: [-0.15, 0, -0.25], pose: 'walk',
          mood: 'alert', speaking: false,
          faces: buildFacesTrack(2.6, { mood: 'alert', eyes: 'squint', brows: 'angry', mouth: 'line' })
        }
      ],
      fx: [{ type: 'alarmSweep', pos: [0, 2.5, -0.5], speed: 5.5 }],
      sfx: [{ at: 0.05, file: 'films/sample/audio/sfx_alarm.wav', gain: 0.48 }],
      text: 'Red alarms paint the hall, guards sprint'
    },
    {
      id: 's13', beat: 5, dur: 2.4,
      set: 'controlRoom', setOpts: {},
      lighting: 'control-room-blue', transitionIn: 'screenReveal',
      camera: { move: 'pushIn', from: [-0.12, 1.32, 2.95], to: [-0.08, 1.28, 2.55], lookAt: [0.0, 0.96, -0.5], lens: 36 },
      actors: [{
        id: 'mira', pos: [-0.62, 0, 0.15], pose: 'point',
        poseTransitions: [{ at: 1.05, pose: 'shrug', durationFrames: 4 }],
        mood: 'shocked', speaking: false,
        faces: buildFacesTrack(2.4, { mood: 'shocked', extras: ['stress-lines'] })
      }],
      fx: [],
      sfx: [{ at: 0.0, file: 'films/sample/audio/sfx_snap.wav', gain: 0.36 }],
      text: 'past, yet the monitor'
    },
    {
      id: 's14', beat: 5, dur: 2.2,
      set: 'briefingRoom', setOpts: {},
      lighting: 'fluorescent-institutional', transitionIn: 'wipeByForeground',
      camera: { move: 'trackWith', from: [-0.35, 1.10, 2.65], to: [0.30, 1.10, 2.60], lookAt: [0.0, 0.88, 0.0], lens: 40 },
      actors: [
        {
          id: 'chief', pos: [-0.45, 0, 0.05], pose: 'facepalm',
          poseTransitions: [{ at: 1.0, pose: 'arms-crossed', durationFrames: 4 }],
          mood: 'defeated', speaking: false,
          faces: buildFacesTrack(2.2, { mood: 'defeated', eyes: 'squint', brows: 'angry', mouth: 'grimace' })
        },
        {
          id: 'bart', pos: [0.55, 0, -0.1], pose: 'shrug',
          mood: 'shocked', speaking: false,
          faces: buildFacesTrack(2.2, { mood: 'shocked', eyes: 'side', brows: 'worried', mouth: 'o' })
        }
      ],
      sfx: [{ at: 0.0, file: 'films/sample/audio/sfx_whoosh.wav', gain: 0.40 }],
      text: 'reads zero ounces.'
    },

    // Beat 6: Pivot (29.6 - 34.2 s)
    {
      id: 's15', beat: 6, dur: 2.4,
      set: 'vaultHall', setOpts: { mode: 'pedestal', rubyPresent: false },
      lighting: 'canteen-spotlight', transitionIn: 'dissolve',
      camera: { move: 'arcLeft', from: [0.25, 1.10, 2.55], to: [-0.30, 1.10, 2.45], lookAt: [0.0, 0.86, -0.1], lens: 46 },
      actors: [
        {
          id: 'mira', pos: [-0.58, 0, 0.05], pose: 'hand-on-hip',
          poseTransitions: [{ at: 1.1, pose: 'point', durationFrames: 4 }],
          mood: 'curious', speaking: true,
          faces: buildFacesTrack(2.4, { mood: 'curious' })
        },
        {
          id: 'chief', pos: [0.62, 0, -0.1], pose: 'lean-on-object',
          mood: 'curious', speaking: false,
          faces: buildFacesTrack(2.4, { mood: 'curious', eyes: 'dot', brows: 'worried', mouth: 'line' })
        }
      ],
      sfx: [{ at: 0.1, file: 'films/sample/audio/sfx_pop.wav', gain: 0.34 }],
      text: "Wait, the sand matches the ruby's weight, so"
    },
    {
      id: 's16', beat: 6, dur: 2.2,
      set: 'controlRoom', setOpts: {},
      lighting: 'control-room-blue', transitionIn: 'cut',
      camera: { move: 'pushIn', from: [0.0, 1.10, 2.25], to: [0.0, 1.06, 1.95], lookAt: [0.0, 0.88, -0.15], lens: 52 },
      actors: [{
        id: 'mira', pos: [0.05, 0, -0.05], pose: 'shrug',
        poseTransitions: [{ at: 1.0, pose: 'point', durationFrames: 4 }],
        mood: 'curious', speaking: true,
        faces: buildFacesTrack(2.2, { mood: 'curious', eyes: 'wide', brows: 'one-up', mouth: 'o' })
      }],
      fx: [{ type: 'screenUI', pos: [0, 1.55, -1.5], label: 'SEAL TRIPPED!' }],
      sfx: [{ at: 0.35, file: 'films/sample/audio/sfx_snap.wav', gain: 0.38 }],
      text: 'what tripped that silent ceiling lock?'
    },

    // Beat 7: Mechanism — 1 clause = 1 shot (34.2 - 52.2 s)
    {
      id: 's17', beat: 7, dur: 2.0,
      set: 'vaultHall', setOpts: { mode: 'exploded', rubyPresent: false },
      lighting: 'vault-gold', transitionIn: 'cut',
      camera: { move: 'revealPullback', from: [0.35, 1.35, 2.05], to: [0.55, 1.55, 2.55], lookAt: [0, 1.15, -0.35], lens: 38 },
      actors: [],
      fx: [{ type: 'sparkles', count: 20, pos: [0, 1.2, -0.35], spread: 0.7 }],
      sfx: [{ at: 0.05, file: 'films/sample/audio/sfx_shimmer.wav', gain: 0.42 }],
      text: 'Watch closely: an exploded view splits the'
    },
    {
      id: 's18', beat: 7, dur: 1.8,
      set: 'vaultHall', setOpts: { mode: 'exploded', rubyPresent: false },
      lighting: 'vault-gold', transitionIn: 'cut',
      camera: { move: 'pushIn', from: [-0.25, 0.85, 1.85], to: [-0.10, 0.78, 1.52], lookAt: [0, 0.65, -0.35], lens: 55 },
      actors: [],
      sfx: [{ at: 0.1, file: 'films/sample/audio/sfx_pop.wav', gain: 0.32 }],
      text: 'marble base, a copper pipe hides'
    },
    {
      id: 's19', beat: 7, dur: 1.9,
      set: 'tunnelCrossSection', setOpts: {},
      lighting: 'day-interior-window', transitionIn: 'cut',
      camera: { move: 'craneUp', from: [-1.1, 0.15, 3.3], to: [-0.9, 0.55, 3.1], lookAt: [-0.85, 0.2, 0.1], lens: 34 },
      actors: [],
      fx: [{ type: 'smoke', count: 24, pos: [-2.1, 0.1, 0.2], dir: [0.4, 1, 0] }],
      sfx: [{ at: 0.0, file: 'films/sample/audio/sfx_whoosh.wav', gain: 0.34 }],
      text: 'underneath, a basement boiler pushes warm'
    },
    {
      id: 's20', beat: 7, dur: 1.7,
      set: 'tunnelCrossSection', setOpts: {},
      lighting: 'day-interior-window',
      lightingShifts: [{ at: 0.35, duration: 0.9, type: 'hole-glow' }],
      transitionIn: 'cut',
      camera: { move: 'craneUp', from: [0.35, 0.35, 2.85], to: [0.30, 1.25, 2.75], lookAt: [0.25, 0.95, 0.25], lens: 42 },
      actors: [],
      fx: [{ type: 'dust', count: 36, pos: [0.25, 1.1, 0.3] }],
      text: 'air upward, a chilled mercury'
    },
    {
      id: 's21', beat: 7, dur: 1.9,
      set: 'macroMechanism', setOpts: {},
      lighting: 'canteen-spotlight', transitionIn: 'cut',
      camera: { move: 'pushIn', from: [0.0, 1.48, 2.25], to: [0.0, 1.44, 1.85], lookAt: [0.0, 1.38, 0.0], lens: 85, dof: true },
      actors: [],
      fx: [{ type: 'ice', count: 22, pos: [0, 1.35, 0.1] }],
      sfx: [{ at: 0.1, file: 'films/sample/audio/sfx_shimmer.wav', gain: 0.38 }],
      text: 'bulb caps the shaft, warm'
    },
    {
      id: 's22', beat: 7, dur: 1.8,
      set: 'macroMechanism', setOpts: {},
      lighting: 'canteen-spotlight', transitionIn: 'cut',
      camera: { move: 'arcRight', from: [-0.35, 1.45, 1.85], to: [0.25, 1.42, 1.80], lookAt: [0.0, 1.36, 0.0], lens: 90, dof: true },
      actors: [],
      fx: [{ type: 'sparkles', count: 16, pos: [0.1, 1.38, 0.05], spread: 0.35 }],
      text: 'sand tilts the liquid bead,'
    },
    {
      id: 's23', beat: 7, dur: 1.7,
      set: 'macroMechanism', setOpts: {},
      lighting: 'night-cell-moon', transitionIn: 'cut',
      camera: { move: 'snapZoom', from: [0.20, 1.38, 1.90], to: [0.26, 1.36, 1.55], lookAt: [0.28, 1.34, 0.0], lens: 85, lensTo: 105, dof: true },
      actors: [],
      fx: [{ type: 'impactLines', count: 16, pos: [0.32, 1.36, 0.02], at: 0.55, duration: 0.35 }],
      sfx: [{ at: 0.5, file: 'films/sample/audio/sfx_snap.wav', gain: 0.50 }],
      text: 'twin prongs spark, blueprints trace'
    },
    {
      id: 's24', beat: 7, dur: 1.8,
      set: 'briefingRoom', setOpts: { povArms: true, povProp: 'blueprint' },
      lighting: 'fluorescent-institutional', transitionIn: 'cut',
      camera: { move: 'pushIn', from: [0.0, 1.25, 2.35], to: [0.0, 1.20, 2.05], lookAt: [0.0, 0.96, -0.3], lens: 40 },
      actors: [{
        id: 'chief', pos: [0.15, 0, -0.45], pose: 'point',
        mood: 'curious', speaking: false,
        faces: buildFacesTrack(1.8, { mood: 'curious', eyes: 'dot', brows: 'raised', mouth: 'o' })
      }],
      sfx: [{ at: 0.05, file: 'films/sample/audio/sfx_pop.wav', gain: 0.32 }],
      text: 'the airflow loop, and'
    },
    {
      id: 's25', beat: 7, dur: 1.8,
      set: 'controlRoom', setOpts: {},
      lighting: 'control-room-blue', transitionIn: 'cut',
      camera: { move: 'pushIn', from: [0.15, 1.12, 2.40], to: [0.05, 1.10, 2.08], lookAt: [0.0, 0.88, -0.2], lens: 48 },
      actors: [{
        id: 'mira', pos: [-0.25, 0, 0.05], pose: 'shout-with-fist-up',
        mood: 'shocked', speaking: false,
        faces: buildFacesTrack(1.8, { mood: 'shocked', eyes: 'wide', brows: 'raised', mouth: 'o' })
      }],
      fx: [{ type: 'screenUI', pos: [0.55, 1.45, -1.4], label: 'LOCK ENGAGED' }],
      text: 'heavy steel bolts'
    },
    {
      id: 's26', beat: 7, dur: 1.6,
      set: 'vaultHall', setOpts: { mode: 'pedestal', rubyPresent: false },
      lighting: 'vault-gold',
      lightingShifts: [{ at: 0.25, duration: 0.85, type: 'red-alarm' }],
      transitionIn: 'cut',
      camera: { move: 'pullOut', from: [0.0, 1.10, 2.25], to: [0.0, 1.16, 2.65], lookAt: [0.0, 0.86, -0.1], lens: 38 },
      actors: [{
        id: 'bart', pos: [0.0, 0, 0.15], pose: 'wave',
        mood: 'nervous', speaking: false,
        faces: buildFacesTrack(1.6, { mood: 'nervous' })
      }],
      sfx: [{ at: 0.25, file: 'films/sample/audio/sfx_thud.wav', gain: 0.52 }],
      text: 'slam home.'
    },

    // Beat 8: Button — wide moving shot, rhymes with hook, 6f hold + 12f closing iris (52.2 - 58.0 s)
    {
      id: 's27', beat: 8, dur: 1.9,
      set: 'streetExterior', setOpts: {},
      lighting: 'exterior-sunny', transitionIn: 'cut',
      camera: { move: 'pullOut', from: [-1.1, 1.05, 1.85], to: [-1.15, 1.12, 2.25], lookAt: [-1.25, 0.82, -0.5], lens: 32 },
      actors: [{
        id: 'pip', pos: [-1.25, 0, -0.8], pose: 'shout-with-fist-up',
        poseTransitions: [{ at: 0.9, pose: 'facepalm', durationFrames: 4 }],
        mood: 'defeated', speaking: false,
        faces: buildFacesTrack(1.9, { mood: 'defeated', extras: ['bandit-mask', 'stress-lines'] })
      }],
      fx: [{ type: 'leaves', count: 24, pos: [-1.2, 1.5, -0.6] }],
      sfx: [{ at: 0.1, file: 'films/sample/audio/sfx_rattle.wav', gain: 0.45 }],
      text: 'Now Pip rattles those iron bars'
    },
    {
      id: 's28', beat: 8, dur: 1.9,
      set: 'streetExterior', setOpts: {},
      lighting: 'exterior-sunny', transitionIn: 'cut',
      camera: { move: 'arcLeft', from: [-1.05, 1.04, 1.55], to: [-1.45, 1.04, 1.48], lookAt: [-1.25, 0.82, -0.55], lens: 46 },
      actors: [{
        id: 'pip', pos: [-1.25, 0, -0.6], pose: 'carry-bag',
        mood: 'nervous', speaking: false,
        faces: buildFacesTrack(1.9, { mood: 'nervous', eyes: 'wide', brows: 'worried', mouth: 'grimace', extras: ['bandit-mask', 'sweat-drop'] })
      }],
      props: [{ type: 'ruby-plinth', pos: [-0.65, 0.0, -0.85], hero: true }],
      fx: [{ type: 'leaves', count: 18, pos: [-1.2, 1.4, -0.5] }, { type: 'sparkles', count: 14, pos: [-0.65, 0.95, -0.85], spread: 0.35 }],
      sfx: [{ at: 0.1, file: 'films/sample/audio/sfx_shimmer.wav', gain: 0.36 }],
      text: 'at dawn, holding a glowing ruby'
    },
    {
      id: 's29', beat: 8, dur: 2.0,
      set: 'streetExterior', setOpts: {},
      lighting: 'exterior-sunny', transitionIn: 'cut',
      camera: { move: 'revealPullback', from: [-1.25, 1.10, 1.65], to: [-1.25, 1.24, 2.35], lookAt: [-1.32, 0.84, -0.95], lens: 30 },
      actors: [{
        id: 'pip', pos: [-1.35, 0, -0.85], pose: 'shout-with-fist-up',
        punchlineHoldAt: 1.36,
        mood: 'defeated', speaking: false,
        faces: buildFacesTrack(2.0, { mood: 'defeated', eyes: 'wide', brows: 'worried', mouth: 'grimace', extras: ['bandit-mask', 'sweat-drop'] })
      }],
      fx: [{ type: 'leaves', count: 28, pos: [-1.3, 1.6, -0.8] }],
      sfx: [{ at: 0.05, file: 'films/sample/audio/sfx_rattle.wav', gain: 0.42 }],
      text: 'locked out from the outside.'
    }
  ];

  // Assemble contiguous shots + synchronized words
  const shots = [];
  const words = [];
  let cursor = 0;

  for (let i = 0; i < shotPlan.length; i++) {
    const sp = shotPlan[i];
    const t0 = round3(cursor);
    const t1 = round3(cursor + sp.dur);
    cursor = t1;

    const isLastShot = i === shotPlan.length - 1;
    const wSpecs = makeWordSpecs(sp.text, emphasisQueue);
    let shotWords;
    if (isLastShot) {
      // Reserve 19 frames (0.633s >= 0.60s) before t1 so lastWord.t0 lands at freezeFrame = totalFrames - 19,
      // giving 6f hold + 12f iris that reaches 1.0 (solid black) right on totalFrames - 1.
      const leadWords = wSpecs.slice(0, -1);
      const lastW = wSpecs[wSpecs.length - 1];
      const lastT0 = round3(t1 - 19 / 30);
      const lastT1 = round3(t1 - 5 / 30);
      const timedLead = timeShotWords(leadWords, t0, lastT0 - 0.03, 0);
      shotWords = [
        ...timedLead,
        {
          w: lastW.w,
          t0: lastT0,
          t1: lastT1,
          emphasis: Boolean(lastW.emphasis)
        }
      ];
    } else {
      shotWords = timeShotWords(wSpecs, t0, t1, 0);
    }
    words.push(...shotWords);

    const actors = (sp.actors || []).map((a) => {
      const copy = { ...a };
      if (Array.isArray(copy.speakingWordRange)) {
        copy.speakingRanges = computeSpeakingRangesFromWords(shotWords, t0, sp.dur, copy.speakingWordRange);
      } else if (copy.speaking) {
        copy.speakingRanges = computeSpeakingRangesFromWords(shotWords, t0, sp.dur);
      }
      return copy;
    });

    const shot = {
      id: sp.id,
      beat: sp.beat,
      t0,
      t1,
      set: sp.set,
      setOpts: sp.setOpts || {},
      lighting: sp.lighting,
      transitionIn: sp.transitionIn,
      camera: { ...sp.camera },
      actors,
      props: sp.props || [],
      fx: sp.fx || [],
      sfx: sp.sfx || []
    };
    if (sp.lightingShifts) shot.lightingShifts = sp.lightingShifts;

    calibrateShotFraming(shot, cast, seed);
    shots.push(shot);
  }

  return {
    slug: slug || 'harbor-ruby-switch',
    title: 'The Zero-Weight Ruby Switch',
    idea: 'A thief swaps a museum ruby for the exact same weight in sand, unaware the plinth uses an airflow mercury switch instead of a scale.',
    seed,
    fps: 30,
    width: 1080,
    height: 1920,
    vo: voPath || 'films/sample/audio/vo.wav',
    music: musicPath || 'films/sample/audio/music.wav',
    wordsFile: wordsPath || 'films/sample/words.json',
    words,
    ending: {
      holdFrames: 6,
      irisFrames: 12,
      irisTarget: [-1.35, 1.25, -1.92]
    },
    cast,
    shots
  };
}

function extractKeywords(idea, rng) {
  const stop = new Set([
    'a', 'an', 'the', 'to', 'of', 'in', 'on', 'at', 'for', 'and', 'or', 'but', 'with', 'from',
    'into', 'that', 'this', 'his', 'her', 'their', 'is', 'are', 'was', 'were', 'by', 'as', 'unaware', 'instead'
  ]);
  const tokens = String(idea || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stop.has(w));
  const unique = [...new Set(tokens)];
  const nounA = unique[0] || 'gadget';
  const nounB = unique[1] || 'chamber';
  const nounC = unique[2] || 'switch';
  const nounD = unique[3] || 'pressure';
  const isSpace = /space|orbit|astronaut|moon|zero.?g|station|earth|star|rocket/i.test(idea);
  const isVault = /vault|museum|heist|gem|ruby|gold|safe|bank|lock/i.test(idea);
  const isLab = /lab|boiler|machine|valve|mercury|sensor|freeze|ice|heat|sauna|steam/i.test(idea);
  const picked = { nounA, nounB, nounC, nounD, isSpace, isVault, isLab };
  void rng;
  return picked;
}

function buildGenericIdeaFilm({ idea, slug, seed, voPath, musicPath, wordsPath }) {
  const rng = mulberry32(seed >>> 0);
  const kw = extractKeywords(idea, rng);
  const dirPrefix = slug ? `films/${slug}/audio` : 'films/custom/audio';
  const finalVo = voPath || `${dirPrefix}/vo.wav`;
  const finalMusic = musicPath || `${dirPrefix}/music.wav`;
  const finalWords = wordsPath || (slug ? `films/${slug}/words.json` : 'films/custom/words.json');

  const cast = {
    pip: {
      body: 'bean', bodyW: 0.90, bodyH: 0.92, color: '#f28a2e',
      hair: 'beanie-teal', extras: ['nametag:PIP', 'backpack-strap']
    },
    mira: {
      body: 'egg', bodyW: 0.92, bodyH: 0.98, color: '#2fb5a6',
      hair: 'bun-pencil', details: { pocket: true }, extras: ['nametag:MIRA', 'headset']
    },
    chief: {
      body: 'capsule-tall', bodyW: 0.96, bodyH: 1.16, color: '#2f5fd0',
      hat: 'hard-hat', details: { collar: 'V', buttons: 3, badge: true, belt: true }, extras: ['nametag:CHIEF']
    },
    bart: {
      body: 'capsule', bodyW: 0.95, bodyH: 1.04, color: '#9aa0a8',
      hair: 'side-part-black', details: { buttons: 3, belt: true }, extras: ['nametag:BART']
    }
  };

  const heroSet = kw.isSpace ? 'spaceObservatory' : (kw.isVault ? 'vaultHall' : 'galleryDay');
  const heroLight = kw.isSpace ? 'space-sun' : (kw.isVault ? 'vault-gold' : 'day-interior-window');

  const emphasisQueue = new Set([kw.nounA, kw.nounC, 'outside']);

  const clauses = [
    // Beat 1 (2 shots, 20 words)
    { beat: 1, dur: 1.9, set: heroSet, light: heroLight, trans: 'cut', move: 'pushIn', lens: 40, actor: 'pip', pose: 'sneak', mood: 'smug-heist',
      text: `If you rig this ${kw.nounA} near ${kw.nounB}, you lock yourself inside.` },
    { beat: 1, dur: 2.0, set: 'briefingRoom', light: 'fluorescent-institutional', trans: 'cut', move: 'snapZoom', lens: 42, actor: 'mira', pose: 'point', mood: 'curious',
      text: `Warning signs point to one hidden ${kw.nounC}.` },

    // Beat 2 (3 shots, 16 words)
    { beat: 2, dur: 2.0, set: 'galleryDay', light: 'day-interior-window', trans: 'throughWindow', move: 'throughWindow', lens: 32, actor: 'bart', pose: 'walk', mood: 'alert',
      text: `Station rules seal every steel` },
    { beat: 2, dur: 2.0, set: 'briefingRoom', light: 'fluorescent-institutional', trans: 'cut', move: 'arcLeft', lens: 44, actor: 'chief', pose: 'arms-crossed', mood: 'alert',
      text: `hatch whenever that sensor reads` },
    { beat: 2, dur: 1.9, set: heroSet, light: 'canteen-spotlight', trans: 'cut', move: 'craneDown', lens: 45, actor: 'pip', pose: 'peek-from-behind', mood: 'curious',
      text: `zero ${kw.nounD}, never lift that hood.` },

    // Beat 3 (2 shots, 14 words)
    { beat: 3, dur: 2.4, set: heroSet, light: heroLight, trans: 'cut', move: 'pushIn', lens: 50, actor: 'pip', pose: 'shrug', mood: 'skeptic-boast', speaking: false, speakingWordRange: [5, 6],
      text: `Pip smirks into his mic: Same load,` },
    { beat: 3, dur: 2.2, set: 'controlRoom', light: 'control-room-blue', trans: 'cut', move: 'arcRight', lens: 46, actor: 'mira', pose: 'hold-phone', mood: 'curious',
      text: `same balance, nothing trips a simple dial.` },

    // Beat 4 (3 shots, 15 words)
    { beat: 4, dur: 1.8, set: heroSet, light: heroLight, trans: 'followObject', move: 'followObject', lens: 42, actor: 'pip', pose: 'sneak', mood: 'smug-heist',
      text: `He slides the decoy onto` },
    { beat: 4, dur: 1.7, set: heroSet, light: heroLight, trans: 'whipPan', move: 'whipPan', lens: 48, actor: 'pip', pose: 'carry-bag', mood: 'triumph',
      text: `the plate, grabs the prize,` },
    { beat: 4, dur: 1.9, set: 'vaultHall', light: 'night-cell-moon', trans: 'cut', move: 'pullOut', lens: 36, actor: 'pip', pose: 'lean-on-object', mood: 'smug-heist',
      text: `and waits beside the door.` },

    // Beat 5 (4 shots, 19 words)
    { beat: 5, dur: 2.1, set: 'streetExterior', light: 'night-sleep-blue', trans: 'flashCut', move: 'snapZoom', lens: 34, actor: null, pose: null,
      text: `Steel shutters drop fast!` },
    { beat: 5, dur: 2.4, set: 'vaultHall', light: 'night-cell-moon', trans: 'cut', move: 'handheld', lens: 42, actor: 'pip', pose: 'shout-with-fist-up', mood: 'panic-alarm',
      shift: { at: 0.0, duration: 2.4, type: 'red-alarm' },
      text: `Red alarms sweep the hall, guards` },
    { beat: 5, dur: 2.2, set: 'controlRoom', light: 'control-room-blue', trans: 'screenReveal', move: 'pushIn', lens: 44, actor: 'mira', pose: 'point', mood: 'shocked',
      text: `sprint past, yet the monitor` },
    { beat: 5, dur: 2.1, set: 'briefingRoom', light: 'fluorescent-institutional', trans: 'wipeByForeground', move: 'trackWith', lens: 40, actor: 'chief', pose: 'facepalm', mood: 'defeated',
      text: `still reads steady weight.` },

    // Beat 6 (2 shots, 11 words)
    { beat: 6, dur: 2.3, set: 'vaultHall', light: 'canteen-spotlight', trans: 'dissolve', move: 'arcLeft', lens: 46, actor: 'mira', pose: 'hand-on-hip', mood: 'curious', speaking: true,
      text: `Wait, if the mass matches, what` },
    { beat: 6, dur: 2.1, set: 'controlRoom', light: 'control-room-blue', trans: 'cut', move: 'pushIn', lens: 52, actor: 'mira', pose: 'shrug', mood: 'curious', speaking: true,
      text: `snapped the silent ceiling lock?` },

    // Beat 7 (9 shots, 43 words: exploded, cutaway, macro, povArms blueprint)
    { beat: 7, dur: 1.9, set: 'vaultHall', setOpts: { mode: 'exploded', rubyPresent: false }, light: 'vault-gold', trans: 'cut', move: 'revealPullback', lens: 38, actor: null,
      text: `Watch closely: an exploded view splits` },
    { beat: 7, dur: 1.8, set: 'tunnelCrossSection', light: 'day-interior-window', trans: 'cut', move: 'craneUp', lens: 34, actor: null,
      text: `the casing, a copper line hides` },
    { beat: 7, dur: 1.8, set: 'tunnelCrossSection', light: 'day-interior-window', trans: 'cut', move: 'pushIn', lens: 42, actor: null,
      shift: { at: 0.3, duration: 0.8, type: 'hole-glow' },
      text: `underneath, a boiler pushes warm` },
    { beat: 7, dur: 1.8, set: 'macroMechanism', light: 'canteen-spotlight', trans: 'cut', move: 'pushIn', lens: 85, dof: true, actor: null,
      text: `air upward, a chilled bulb` },
    { beat: 7, dur: 1.8, set: 'macroMechanism', light: 'canteen-spotlight', trans: 'cut', move: 'arcRight', lens: 90, dof: true, actor: null,
      text: `holds the ${kw.nounC} bead,` },
    { beat: 7, dur: 1.7, set: 'macroMechanism', light: 'night-cell-moon', trans: 'cut', move: 'snapZoom', lens: 85, dof: true, actor: null,
      text: `heat shifts the drop, twin` },
    { beat: 7, dur: 1.8, set: 'briefingRoom', setOpts: { povArms: true, povProp: 'blueprint' }, light: 'fluorescent-institutional', trans: 'cut', move: 'pushIn', lens: 40, actor: 'chief', pose: 'point', mood: 'curious',
      text: `prongs spark, blueprints trace` },
    { beat: 7, dur: 1.7, set: 'spaceObservatory', light: 'space-sun', trans: 'cut', move: 'arcLeft', lens: 36, actor: 'bart', pose: 'sleep-float', mood: 'nervous',
      text: `the loop, and heavy` },
    { beat: 7, dur: 1.7, set: 'controlRoom', light: 'control-room-blue', trans: 'cut', move: 'pullOut', lens: 44, actor: 'mira', pose: 'shout-with-fist-up', mood: 'shocked',
      text: `steel bolts slam shut.` },

    // Beat 8 (3 shots, 16 words — button rhymes with hook "inside." -> "outside.")
    { beat: 8, dur: 1.9, set: 'streetExterior', light: 'exterior-sunny', trans: 'cut', move: 'pullOut', lens: 32, actor: 'pip', pose: 'shout-with-fist-up', mood: 'defeated',
      text: `Now Pip rattles cold bars at dawn,` },
    { beat: 8, dur: 1.9, set: 'streetExterior', light: 'exterior-sunny', trans: 'cut', move: 'arcLeft', lens: 46, actor: 'pip', pose: 'carry-bag', mood: 'nervous',
      text: `holding his ${kw.nounA} trophy` },
    { beat: 8, dur: 2.0, set: 'streetExterior', light: 'exterior-sunny', trans: 'cut', move: 'revealPullback', lens: 30, actor: 'pip', pose: 'facepalm', mood: 'defeated',
      text: `locked out from the outside.` }
  ];

  const shots = [];
  const words = [];
  let cursor = 0;

  for (let i = 0; i < clauses.length; i++) {
    const c = clauses[i];
    const t0 = round3(cursor);
    const t1 = round3(cursor + c.dur);
    cursor = t1;

    const cam = {
      move: c.move,
      from: c.set === 'streetExterior' ? [-1.2, 1.08, 1.95] : [0.0, 1.10, 2.50],
      to: c.set === 'streetExterior' ? [-1.25, 1.14, 2.30] : [0.08, 1.06, 2.20],
      lookAt: c.set === 'streetExterior' ? [-1.3, 0.85, -0.75] : [0.0, 0.85, -0.25],
      lens: c.lens,
      dof: Boolean(c.dof)
    };
    if (c.move === 'throughWindow') {
      cam.from = [3.2, 1.5, 2.2];
      cam.to = [0.9, 1.15, 2.5];
      cam.portalPos = [2.4, 1.5, 0.8];
    }
    if (c.set === 'macroMechanism') {
      cam.from = [0.0, 1.44, 2.05];
      cam.to = [0.1, 1.42, 1.75];
      cam.lookAt = [0.0, 1.38, 0.0];
    }
    if (c.set === 'tunnelCrossSection') {
      cam.from = [-0.6, 0.35, 3.1];
      cam.to = [0.1, 0.95, 2.9];
      cam.lookAt = [0.0, 0.65, 0.2];
    }

    const isLast = i === clauses.length - 1;
    const wSpecs = makeWordSpecs(c.text, emphasisQueue);
    let shotWords;
    if (isLast) {
      const lead = wSpecs.slice(0, -1);
      const lastW = wSpecs[wSpecs.length - 1];
      const lastT0 = round3(t1 - 19 / 30);
      const lastT1 = round3(t1 - 5 / 30);
      shotWords = [
        ...timeShotWords(lead, t0, lastT0 - 0.03, 0),
        {
          w: lastW.w,
          t0: lastT0,
          t1: lastT1,
          emphasis: Boolean(lastW.emphasis)
        }
      ];
    } else {
      shotWords = timeShotWords(wSpecs, t0, t1, 0);
    }
    words.push(...shotWords);

    const actors = [];
    if (c.actor) {
      const aPos = c.set === 'streetExterior' ? [-1.3, 0, -0.75] : [-0.15, 0, 0.05];
      const nextPose = c.pose === 'sneak' ? 'point' : (c.pose === 'point' ? 'arms-crossed' : 'hand-on-hip');
      const actorMood = c.mood || 'alert';
      const actorObj = {
        id: c.actor,
        pos: aPos,
        pose: c.pose || 'stand',
        poseTransitions: [{ at: round3(c.dur * 0.5), pose: nextPose, durationFrames: 4 }],
        mood: actorMood,
        speaking: Boolean(c.speaking),
        punchlineHoldAt: isLast ? round3(c.dur - 0.63) : null,
        faces: buildFacesTrack(c.dur, {
          mood: actorMood,
          extras: c.beat === 5 || c.beat === 8 ? ['sweat-drop'] : []
        })
      };
      if (Array.isArray(c.speakingWordRange)) {
        actorObj.speakingWordRange = c.speakingWordRange;
        actorObj.speakingRanges = computeSpeakingRangesFromWords(shotWords, t0, c.dur, c.speakingWordRange);
      } else if (actorObj.speaking) {
        actorObj.speakingRanges = computeSpeakingRangesFromWords(shotWords, t0, c.dur);
      }
      actors.push(actorObj);
    }

    const sfxPool = [
      'films/sample/audio/sfx_whoosh.wav',
      'films/sample/audio/sfx_pop.wav',
      'films/sample/audio/sfx_snap.wav',
      'films/sample/audio/sfx_shimmer.wav'
    ];
    const shot = {
      id: `s${String(i + 1).padStart(2, '0')}`,
      beat: c.beat,
      t0,
      t1,
      set: c.set,
      setOpts: c.setOpts || {},
      lighting: c.light,
      transitionIn: c.trans,
      camera: cam,
      actors,
      props: c.set === 'vaultHall' ? [{ type: 'sand-pouch', pos: [0.35, 0.85, -0.25], hero: true }] : [],
      fx: c.set === 'streetExterior'
        ? [{ type: 'leaves', count: 20, pos: [-1.2, 1.5, -0.6] }]
        : [{ type: 'dust', count: 24, pos: [0, 1.2, -0.2] }],
      sfx: i % 2 === 0 ? [{ at: 0.05, file: sfxPool[i % sfxPool.length], gain: 0.35 }] : []
    };
    if (c.shift) shot.lightingShifts = [c.shift];

    calibrateShotFraming(shot, cast, seed);
    shots.push(shot);
  }

  return {
    slug: slug || slugify(idea),
    title: titleFromIdea(idea),
    idea: String(idea || '').trim(),
    seed,
    fps: 30,
    width: 1080,
    height: 1920,
    vo: finalVo,
    music: finalMusic,
    wordsFile: finalWords,
    words,
    ending: {
      holdFrames: 6,
      irisFrames: 12,
      irisTarget: [-1.3, 1.2, -1.5]
    },
    cast,
    shots
  };
}

export function validateFilmSchema(film) {
  const issues = [];
  if (!film || typeof film !== 'object') throw new Error('Film must be an object.');
  if (film.fps !== 30) issues.push(`fps must be 30 (got ${film.fps})`);
  if (film.width !== 1080 || film.height !== 1920) issues.push(`dimensions must be 1080x1920`);
  if (!Array.isArray(film.words) || film.words.length < 145 || film.words.length > 170) {
    issues.push(`word count must be 145-170 (got ${film.words?.length ?? 0})`);
  }
  const emphasisCount = (film.words || []).filter((w) => w.emphasis).length;
  if (emphasisCount > 3) issues.push(`emphasis word count must be <= 3 (got ${emphasisCount})`);

  for (let i = 0; i < (film.words || []).length; i++) {
    const w = film.words[i];
    if (!(w.t0 < w.t1)) issues.push(`word[${i}] "${w.w}" has t0 >= t1`);
    if (i > 0 && w.t0 < film.words[i - 1].t0) issues.push(`word[${i}] t0 is not monotonic`);
  }

  const shots = film.shots || [];
  if (shots.length === 0) issues.push('shots cannot be empty');
  const totalDur = shots[shots.length - 1]?.t1 ?? 0;
  if (totalDur < 50 || totalDur > 62) issues.push(`total duration must be 50-62s (got ${totalDur})`);

  const beatsSeen = new Set();
  for (let i = 0; i < shots.length; i++) {
    const s = shots[i];
    beatsSeen.add(s.beat);
    const sd = s.t1 - s.t0;
    if (sd < 1.2 || sd > 3.5) issues.push(`shot ${s.id} duration ${sd} outside [1.2, 3.5]`);
    if (i === 0 && s.t0 !== 0) issues.push('first shot must start at t0 = 0');
    if (i > 0 && Math.abs(s.t0 - shots[i - 1].t1) > 1e-6) {
      issues.push(`shot ${s.id} not contiguous with ${shots[i - 1].id}`);
    }
    if (!LIGHTING_PRESETS[s.lighting]) issues.push(`shot ${s.id} unknown lighting ${s.lighting}`);
    const tr = typeof s.transitionIn === 'string' ? s.transitionIn : s.transitionIn?.type;
    if (!TRANSITION_TYPES.includes(tr)) issues.push(`shot ${s.id} unknown transition ${tr}`);

    for (const actor of s.actors || []) {
      const faces = actor.faces || [];
      if (faces.length === 0) {
        issues.push(`shot ${s.id} actor ${actor.id} missing faces`);
      } else {
        for (let f = 0; f < faces.length; f++) {
          const nextAt = f < faces.length - 1 ? faces[f + 1].at : sd;
          if (nextAt - faces[f].at > 1.5001) {
            issues.push(`shot ${s.id} actor ${actor.id} face hold > 1.5s (${nextAt - faces[f].at})`);
          }
        }
      }
      const m = measureActorHeadScreenY(s, actor, film.cast?.[actor.id], sd * 0.5, film.seed);
      if (m.pctCenter < 33 || m.pctCenter > 47) {
        issues.push(`shot ${s.id} actor ${actor.id} head y=${m.pctCenter.toFixed(1)}% outside 35-45%`);
      }
      if (m.pctBottom >= 65.5) {
        issues.push(`shot ${s.id} actor ${actor.id} face bottom y=${m.pctBottom.toFixed(1)}% overlaps caption band 66-74%`);
      }
    }
  }
  for (let b = 1; b <= 8; b++) {
    if (!beatsSeen.has(b)) issues.push(`missing beat ${b}`);
  }

  const lastW = film.words?.[film.words.length - 1];
  if (lastW && totalDur < lastW.t0 + 0.6) {
    issues.push(`ending iris duration insufficient: t1 (${totalDur}) < lastWord.t0 + 0.6 (${lastW.t0 + 0.6})`);
  }

  if (issues.length > 0) {
    throw new Error(`Film validation failed:\n - ${issues.join('\n - ')}`);
  }
  return true;
}

export function retimeFilmToWords(filmJson, alignedWords) {
  const film = JSON.parse(JSON.stringify(filmJson));
  const oldWords = Array.isArray(film.words) ? film.words : [];
  const words = Array.isArray(alignedWords) && alignedWords.length > 0 ? alignedWords : oldWords;
  const shots = Array.isArray(film.shots) ? film.shots : [];
  if (shots.length === 0 || words.length === 0) return film;

  const fps = film.fps || 30;
  const minDur = 1.25;
  const maxDur = 3.45;
  const N = shots.length;

  // Map each shot to its original word slice
  const shotWordRanges = [];
  let cursorW = 0;
  for (let i = 0; i < N; i++) {
    const s = shots[i];
    const startW = cursorW;
    while (
      cursorW < oldWords.length &&
      (i === N - 1 || oldWords[cursorW].t0 < s.t1 - 1e-4)
    ) {
      cursorW++;
    }
    const endW = Math.min(words.length - 1, Math.max(startW, cursorW - 1));
    shotWordRanges.push({
      startW: Math.min(startW, words.length - 1),
      endW,
      hasWords: cursorW > startW
    });
  }

  const lastWord = words[words.length - 1];
  const minEndForIris = Math.max(lastWord.t0 + 19 / fps, lastWord.t1 + 0.05);
  const totalDurRaw = Math.max(50.0, Math.min(62.0, Math.max(minEndForIris, N * minDur)));
  const totalDur = round3(Math.min(62.0, Math.ceil(totalDurRaw * fps) / fps));

  const idealCuts = new Array(N + 1);
  idealCuts[0] = 0;
  idealCuts[N] = totalDur;
  for (let i = 1; i < N; i++) {
    const prevRange = shotWordRanges[i - 1];
    const nextRange = shotWordRanges[i];
    const prevWord = words[prevRange.endW];
    const nextWord = words[nextRange.startW];
    if (prevWord && nextWord && nextWord.t0 >= prevWord.t1) {
      idealCuts[i] = (prevWord.t1 + nextWord.t0) * 0.5;
    } else if (nextWord) {
      idealCuts[i] = nextWord.t0;
    } else {
      idealCuts[i] = (i / N) * totalDur;
    }
  }

  // Relax cut boundaries to satisfy [minDur, maxDur] while staying close to idealCuts
  const cuts = [...idealCuts];
  for (let iter = 0; iter < 24; iter++) {
    for (let i = 1; i < N; i++) {
      const lo = Math.max(cuts[i - 1] + minDur, cuts[i + 1] - maxDur);
      const hi = Math.min(cuts[i - 1] + maxDur, cuts[i + 1] - minDur);
      cuts[i] = lo <= hi ? clamp(idealCuts[i], lo, hi) : (cuts[i - 1] + cuts[i + 1]) * 0.5;
    }
    for (let i = N - 1; i >= 1; i--) {
      const lo = Math.max(cuts[i - 1] + minDur, cuts[i + 1] - maxDur);
      const hi = Math.min(cuts[i - 1] + maxDur, cuts[i + 1] - minDur);
      cuts[i] = lo <= hi ? clamp(cuts[i], lo, hi) : (cuts[i - 1] + cuts[i + 1]) * 0.5;
    }
  }

  for (let i = 1; i < N; i++) {
    cuts[i] = round3(cuts[i]);
  }
  cuts[N] = round3(totalDur);

  const seed = (film.seed !== undefined && film.seed !== null) ? (Number(film.seed) >>> 0) : 1337;

  for (let i = 0; i < N; i++) {
    const s = shots[i];
    const oldT0 = s.t0;
    const oldT1 = s.t1;
    const oldDur = Math.max(0.1, oldT1 - oldT0);
    const newT0 = cuts[i];
    const newT1 = cuts[i + 1];
    const newDur = Math.max(0.1, newT1 - newT0);
    const scale = newDur / oldDur;

    s.t0 = newT0;
    s.t1 = newT1;

    const swr = shotWordRanges[i];
    const shotWords = swr && swr.hasWords
      ? words.slice(swr.startW, swr.endW + 1)
      : [];

    if (Array.isArray(s.lightingShifts)) {
      for (const ls of s.lightingShifts) {
        if (ls.at != null) ls.at = round3(clamp(ls.at * scale, 0, Math.max(0, newDur - 0.1)));
        if (ls.duration != null) ls.duration = round3(Math.max(0.1, ls.duration * scale));
      }
    }

    if (Array.isArray(s.props)) {
      for (const p of s.props) {
        if (Array.isArray(p.anim)) {
          for (const a of p.anim) {
            if (a.at != null) a.at = round3(clamp(a.at * scale, 0, Math.max(0, newDur - 0.05)));
            if (a.duration != null) a.duration = round3(Math.max(0.05, a.duration * scale));
          }
        }
      }
    }

    if (Array.isArray(s.fx)) {
      for (const f of s.fx) {
        if (f.at != null) f.at = round3(clamp(f.at * scale, 0, Math.max(0, newDur - 0.05)));
        if (f.duration != null) f.duration = round3(Math.max(0.05, f.duration * scale));
      }
    }

    if (Array.isArray(s.sfx)) {
      for (const sx of s.sfx) {
        if (sx.at != null) sx.at = round3(clamp(sx.at * scale, 0, Math.max(0, newDur - 0.1)));
      }
    }

    if (Array.isArray(s.actors)) {
      for (const actor of s.actors) {
        if (actor.moveAt != null) actor.moveAt = round3(clamp(actor.moveAt * scale, 0, newDur));
        if (actor.moveDuration != null) actor.moveDuration = round3(Math.max(0.15, actor.moveDuration * scale));
        if (actor.impactAt != null) actor.impactAt = round3(clamp(actor.impactAt * scale, 0, Math.max(0, newDur - 0.1)));
        if (actor.punchlineHoldAt != null) {
          actor.punchlineHoldAt = i === N - 1
            ? round3(Math.max(0, lastWord.t0 - newT0))
            : round3(clamp(actor.punchlineHoldAt * scale, 0, Math.max(0, newDur - 0.1)));
        }
        if (Array.isArray(actor.poseTransitions)) {
          for (const pt of actor.poseTransitions) {
            if (pt.at != null) pt.at = round3(clamp(pt.at * scale, 0, Math.max(0, newDur - 0.1)));
          }
        }

        if (Array.isArray(actor.speakingWordRange) && shotWords.length > 0) {
          actor.speakingRanges = computeSpeakingRangesFromWords(shotWords, newT0, newDur, actor.speakingWordRange);
        } else if (actor.speaking && shotWords.length > 0) {
          actor.speakingRanges = computeSpeakingRangesFromWords(shotWords, newT0, newDur);
        } else if (Array.isArray(actor.speakingRanges) && actor.speakingRanges.length > 0) {
          actor.speakingRanges = actor.speakingRanges
            .map((r) => {
              const r0 = Array.isArray(r) ? Number(r[0]) : Number(r?.t0);
              const r1 = Array.isArray(r) ? Number(r[1]) : Number(r?.t1);
              if (!Number.isFinite(r0) || !Number.isFinite(r1)) return null;
              const s0 = round3(clamp(r0 * scale, 0, newDur));
              const s1 = round3(clamp(r1 * scale, 0, newDur));
              return s1 > s0 + 0.01 ? [s0, s1] : null;
            })
            .filter(Boolean);
        }

        if (Array.isArray(actor.faces) && actor.faces.length > 0) {
          const mood = actor.mood && MOOD_FACE_SEQUENCES[actor.mood]
            ? actor.mood
            : inferMoodFromFaces(actor.faces);
          const moodSeq = MOOD_FACE_SEQUENCES[mood] || MOOD_FACE_SEQUENCES.alert;

          const rescaled = actor.faces.map((f, idx) => ({
            ...f,
            at: idx === 0 ? 0 : round3(clamp((f.at ?? 0) * scale, 0.05, Math.max(0.05, newDur - 0.15)))
          }));
          // Guarantee no face expression holds > 1.5s while preserving curated mood
          const fixed = [];
          let padCursor = 0;
          for (let fIdx = 0; fIdx < rescaled.length; fIdx++) {
            const curF = rescaled[fIdx];
            fixed.push(curF);
            const nextAt = fIdx < rescaled.length - 1 ? rescaled[fIdx + 1].at : newDur;
            let gapStart = curF.at;
            while (nextAt - gapStart > 1.42) {
              const midAt = round3(gapStart + 1.15);
              if (midAt >= nextAt - 0.12) break;
              let cand = moodSeq[padCursor % moodSeq.length];
              if (cand.eyes === curF.eyes && cand.brows === curF.brows && cand.mouth === curF.mouth) {
                cand = moodSeq[(padCursor + 1) % moodSeq.length];
              }
              padCursor++;
              fixed.push({
                at: midAt,
                eyes: cand.eyes,
                brows: cand.brows,
                mouth: cand.mouth,
                extras: Array.isArray(curF.extras) ? [...curF.extras] : []
              });
              gapStart = midAt;
            }
          }
          actor.faces = fixed;
        }
      }
    }

    calibrateShotFraming(s, film.cast || {}, seed);
  }

  film.words = words.map((w) => ({
    w: w.w,
    t0: round3(w.t0),
    t1: round3(w.t1),
    emphasis: Boolean(w.emphasis)
  }));

  validateFilmSchema(film);
  return film;
}

export function buildFilmFromIdea({
  idea = '',
  slug = '',
  preset = '',
  seed = 1337,
  voPath = '',
  musicPath = '',
  wordsPath = ''
} = {}) {
  const cleanSeed = (seed !== undefined && seed !== null && seed !== '') ? (Number(seed) >>> 0) : 1337;
  const cleanIdea = String(idea || '').trim();
  const isHarbor = preset === 'harbor-heist'
    || (!preset && (!cleanIdea || /harbor\s*hall|ruby.*sand|mercury\s*switch/i.test(cleanIdea)));

  const film = isHarbor
    ? buildHarborHeist({
      slug: slug || 'harbor-ruby-switch',
      seed: cleanSeed,
      voPath: voPath || 'films/sample/audio/vo.wav',
      musicPath: musicPath || 'films/sample/audio/music.wav',
      wordsPath: wordsPath || 'films/sample/words.json'
    })
    : buildGenericIdeaFilm({
      idea: cleanIdea,
      slug: slug || slugify(cleanIdea),
      seed: cleanSeed,
      voPath,
      musicPath,
      wordsPath
    });

  validateFilmSchema(film);
  return film;
}

export function formatScriptMarkdown(film) {
  const byBeat = new Map();
  for (const s of film.shots) {
    if (!byBeat.has(s.beat)) byBeat.set(s.beat, []);
    byBeat.get(s.beat).push(s);
  }
  const beatTitles = {
    1: 'Beat 1 — Paradox Hook (0–4 s)',
    2: 'Beat 2 — Rule / Setup (4–10 s)',
    3: 'Beat 3 — Skeptic Quote (10–15 s)',
    4: 'Beat 4 — Action (15–20 s)',
    5: 'Beat 5 — Weird Consequence & Escalation (20–30 s)',
    6: 'Beat 6 — Pivot (~30 s)',
    7: 'Beat 7 — Mechanism (30–50 s)',
    8: 'Beat 8 — Button & Iris Stamp (50–58 s)'
  };
  const lines = [
    `# ${film.title}`,
    '',
    `- **Slug:** \`${film.slug}\``,
    `- **Idea:** ${film.idea}`,
    `- **Duration:** ${film.shots[film.shots.length - 1].t1.toFixed(2)} s (${Math.round(film.shots[film.shots.length - 1].t1 * film.fps)} frames @ ${film.fps} fps)`,
    `- **Word Count:** ${film.words.length} words (~${(film.words.length / film.shots[film.shots.length - 1].t1).toFixed(2)} w/s)`,
    `- **Emphasis Words (Gold #ffd84a):** ${film.words.filter((w) => w.emphasis).map((w) => `\`${w.w}\``).join(', ')}`,
    '',
    '## Original 1-of-1 Cast',
    ''
  ];
  for (const [id, c] of Object.entries(film.cast)) {
    lines.push(`- **${id}**: ${c.body} (${c.bodyW}W × ${c.bodyH}H), color \`${c.color}\`, head \`${c.hat || c.hair || 'none'}\``);
  }
  lines.push('', '## 8-Beat Breakdown', '');
  for (let b = 1; b <= 8; b++) {
    lines.push(`### ${beatTitles[b]}`);
    const beatShots = byBeat.get(b) || [];
    for (const s of beatShots) {
      const sw = film.words.filter((w) => w.t0 >= s.t0 - 1e-4 && w.t0 < s.t1 - 1e-4).map((w) => w.w).join(' ');
      const tr = typeof s.transitionIn === 'string' ? s.transitionIn : s.transitionIn?.type;
      lines.push(`- **${s.id}** (${s.t0.toFixed(1)}–${s.t1.toFixed(1)}s) | \`${s.set}\` | \`${s.lighting}\` | \`${tr}\` | *"${sw}"*`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

function parseArgs(argv) {
  const opts = {
    idea: '',
    preset: '',
    slug: '',
    seed: 1337,
    out: 'films/sample/film.json',
    wordsOut: '',
    scriptOut: '',
    vo: '',
    music: '',
    syncWords: '',
    film: ''
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--idea' && argv[i + 1]) opts.idea = argv[++i];
    else if (a === '--preset' && argv[i + 1]) opts.preset = argv[++i];
    else if (a === '--slug' && argv[i + 1]) opts.slug = argv[++i];
    else if (a === '--seed' && argv[i + 1]) {
      const n = Number(argv[++i]);
      opts.seed = Number.isFinite(n) ? (n >>> 0) : 1337;
    }
    else if (a === '--out' && argv[i + 1]) opts.out = argv[++i];
    else if (a === '--words-out' && argv[i + 1]) opts.wordsOut = argv[++i];
    else if (a === '--script-out' && argv[i + 1]) opts.scriptOut = argv[++i];
    else if (a === '--vo' && argv[i + 1]) opts.vo = argv[++i];
    else if (a === '--music' && argv[i + 1]) opts.music = argv[++i];
    else if (a === '--sync-words' && argv[i + 1]) opts.syncWords = argv[++i];
    else if (a === '--film' && argv[i + 1]) opts.film = argv[++i];
  }
  return opts;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.syncWords) {
    const filmInAbs = path.isAbsolute(opts.film || opts.out)
      ? (opts.film || opts.out)
      : path.resolve(DEFAULT_ROOT, opts.film || opts.out);
    const wordsInAbs = path.isAbsolute(opts.syncWords)
      ? opts.syncWords
      : path.resolve(DEFAULT_ROOT, opts.syncWords);
    const outAbs = path.isAbsolute(opts.out) ? opts.out : path.resolve(DEFAULT_ROOT, opts.out);
    const filmIn = JSON.parse(fs.readFileSync(filmInAbs, 'utf8'));
    const wordsIn = JSON.parse(fs.readFileSync(wordsInAbs, 'utf8'));
    const retimed = retimeFilmToWords(filmIn, wordsIn);
    fs.writeFileSync(outAbs, JSON.stringify(retimed, null, 2) + '\n', 'utf8');
    const scriptAbs = opts.scriptOut
      ? (path.isAbsolute(opts.scriptOut) ? opts.scriptOut : path.resolve(DEFAULT_ROOT, opts.scriptOut))
      : path.join(path.dirname(outAbs), 'script.md');
    fs.writeFileSync(scriptAbs, formatScriptMarkdown(retimed), 'utf8');
    console.log(`Retimed film "${retimed.title}" -> ${outAbs} (${retimed.shots.length} shots, ${retimed.words.length} words, ${retimed.shots[retimed.shots.length - 1].t1}s)`);
    process.exit(0);
  }
  const outAbs = path.isAbsolute(opts.out) ? opts.out : path.resolve(DEFAULT_ROOT, opts.out);
  const outDir = path.dirname(outAbs);
  const wordsAbs = opts.wordsOut
    ? (path.isAbsolute(opts.wordsOut) ? opts.wordsOut : path.resolve(DEFAULT_ROOT, opts.wordsOut))
    : path.join(outDir, 'words.json');
  const wordsRel = path.relative(DEFAULT_ROOT, wordsAbs).replace(/\\/g, '/');

  const film = buildFilmFromIdea({
    idea: opts.idea,
    slug: opts.slug,
    preset: opts.preset,
    seed: opts.seed,
    voPath: opts.vo,
    musicPath: opts.music,
    wordsPath: wordsRel
  });

  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(path.dirname(wordsAbs), { recursive: true });
  fs.writeFileSync(outAbs, JSON.stringify(film, null, 2) + '\n', 'utf8');
  fs.writeFileSync(wordsAbs, JSON.stringify(film.words, null, 2) + '\n', 'utf8');

  const scriptAbs = opts.scriptOut
    ? (path.isAbsolute(opts.scriptOut) ? opts.scriptOut : path.resolve(DEFAULT_ROOT, opts.scriptOut))
    : path.join(outDir, 'script.md');
  fs.writeFileSync(scriptAbs, formatScriptMarkdown(film), 'utf8');

  console.log(`Built film "${film.title}" -> ${outAbs}`);
  console.log(`Shots: ${film.shots.length}, Words: ${film.words.length}, Duration: ${film.shots[film.shots.length - 1].t1}s`);
}
