import { clamp, lerp, easeInOutSine, easeOutBack } from '../easing.js';
import { getPoseParams, lerpPoseParams } from './poses.js';

function evalPoseTimeline(actorSpec, evalTime, fps, shotSeed, autoWalk) {
  const basePose = autoWalk ? 'walk' : (actorSpec.pose || 'stand');
  const transitions = Array.isArray(actorSpec.poseTransitions)
    ? [...actorSpec.poseTransitions].sort((a, b) => (a.at ?? 0) - (b.at ?? 0))
    : [];

  if (transitions.length === 0) {
    return {
      poseName: basePose,
      poseParams: getPoseParams(basePose, evalTime, fps, shotSeed)
    };
  }

  let prevPose = basePose;
  let activeTransition = null;

  for (let i = 0; i < transitions.length; i++) {
    const tr = transitions[i];
    const at = tr.at ?? 0;
    if (evalTime >= at) {
      if (activeTransition) {
        prevPose = activeTransition.pose || prevPose;
      }
      activeTransition = tr;
    } else {
      break;
    }
  }

  if (!activeTransition) {
    return {
      poseName: basePose,
      poseParams: getPoseParams(basePose, evalTime, fps, shotSeed)
    };
  }

  const nextPose = activeTransition.pose || prevPose;
  const transFrames = clamp(activeTransition.durationFrames ?? 4, 3, 5);
  const dtFrames = Math.max(0, (evalTime - (activeTransition.at ?? 0)) * fps);
  const rawT = clamp(dtFrames / transFrames, 0, 1);

  const poseB = getPoseParams(nextPose, evalTime, fps, shotSeed);
  if (rawT >= 1 || prevPose === nextPose) {
    return { poseName: nextPose, poseParams: poseB };
  }

  const poseA = getPoseParams(prevPose, evalTime, fps, shotSeed);
  const e = easeOutBack(rawT);
  return {
    poseName: nextPose,
    poseParams: lerpPoseParams(poseA, poseB, e)
  };
}

function evalImpactSquash(impactAt, evalTime, fps) {
  if (impactAt == null) return 1.0;
  const dtFrames = (evalTime - impactAt) * fps;
  if (dtFrames < 0 || dtFrames >= 9) return 1.0;
  if (dtFrames < 2) {
    return 0.80;
  }
  if (dtFrames < 5) {
    const t = clamp((dtFrames - 2) / 3, 0, 1);
    return lerp(0.80, 1.08, easeOutBack(t, 1.2));
  }
  const t = clamp((dtFrames - 5) / 4, 0, 1);
  return lerp(1.08, 1.0, easeInOutSine(t));
}

function evalPopStretch(actorSpec, activePose, evalTime, fps) {
  const popAt = actorSpec.popAt ?? (activePose === 'jump-out-of-hole' ? 0 : null);
  if (popAt == null) return 1.0;
  const dtFrames = (evalTime - popAt) * fps;
  if (dtFrames < 0 || dtFrames >= 6) return 1.0;
  if (dtFrames < 2) return 1.15;
  const t = clamp((dtFrames - 2) / 4, 0, 1);
  return lerp(1.15, 1.0, easeInOutSine(t));
}

function resolveActiveFace(actorSpec, evalTime) {
  const faces = Array.isArray(actorSpec.faces) ? actorSpec.faces : [];
  let chosen = null;
  let bestAt = -Infinity;
  for (const f of faces) {
    const at = f.at ?? 0;
    if (at <= evalTime + 1e-6 && at >= bestAt) {
      bestAt = at;
      chosen = f;
    }
  }
  if (!chosen && faces.length > 0) {
    chosen = faces[0];
  }
  const eyes = chosen?.eyes || chosen?.face || 'dot';
  const brows = chosen?.brows || 'flat';
  const mouth = chosen?.mouth || 'line';
  const extras = Array.isArray(chosen?.extras) ? [...chosen.extras] : [];
  return { eyes, brows, mouth, extras };
}

function inAnySpeakingRange(localTime, speakingRanges) {
  if (!Array.isArray(speakingRanges) || speakingRanges.length === 0) return false;
  for (const r of speakingRanges) {
    if (!r) continue;
    let t0;
    let t1;
    if (Array.isArray(r)) {
      t0 = Number(r[0]);
      t1 = Number(r[1]);
    } else if (typeof r === 'object') {
      t0 = Number(r.t0);
      t1 = Number(r.t1);
    } else {
      continue;
    }
    if (Number.isFinite(t0) && Number.isFinite(t1) && localTime >= t0 - 1e-6 && localTime <= t1 + 1e-6) {
      return true;
    }
  }
  return false;
}

export function evaluateRig(actorSpec = {}, shotContext = {}) {
  const fps = Math.max(1, Number(shotContext.fps) || 30);
  const localTime = Math.max(0, Number(shotContext.localTime) || 0);
  const localFrame = Math.max(0, Math.floor(shotContext.localFrame ?? Math.round(localTime * fps)));
  const shotSeed = (Number(shotContext.shotSeed) || 1) >>> 0;

  const punchAt = actorSpec.punchlineHoldAt;
  const holdActive = Boolean(
    shotContext.isPunchlineHold ||
    (punchAt != null && localTime >= punchAt && localTime <= punchAt + 0.5)
  );
  const evalTime = (holdActive && punchAt != null) ? Math.min(localTime, punchAt) : localTime;

  // Position & travel interpolation
  const basePos = Array.isArray(actorSpec.pos) ? actorSpec.pos : [0, 0, 0];
  let px = basePos[0] ?? 0;
  let py = basePos[1] ?? 0;
  let pz = basePos[2] ?? 0;

  let isMoving = false;
  let travelDirX = 0;
  if (Array.isArray(actorSpec.posTo)) {
    const tx = actorSpec.posTo[0] ?? px;
    const ty = actorSpec.posTo[1] ?? py;
    const tz = actorSpec.posTo[2] ?? pz;
    const dist = Math.hypot(tx - px, ty - py, tz - pz);
    if (dist > 1e-4) {
      const moveStart = actorSpec.moveAt ?? 0;
      const moveDur = Math.max(0.15, actorSpec.moveDuration ?? 1.2);
      const moveT = clamp((evalTime - moveStart) / moveDur, 0, 1);
      const easedMove = easeInOutSine(moveT);
      px = lerp(px, tx, easedMove);
      py = lerp(py, ty, easedMove);
      pz = lerp(pz, tz, easedMove);
      isMoving = moveT > 0 && moveT < 1;
      travelDirX = tx - basePos[0];
    }
  }

  const basePoseName = actorSpec.pose || 'stand';
  const autoWalk = Boolean(
    actorSpec.walkCycle === true ||
    (isMoving && actorSpec.walkCycle !== false && basePoseName !== 'sneak' && basePoseName !== 'crawl' && basePoseName !== 'sleep-float')
  );

  const { poseName, poseParams } = evalPoseTimeline(actorSpec, evalTime, fps, shotSeed, autoWalk);

  // Facing sign: explicit or inferred from travel / pose
  if (actorSpec.facingSign != null) {
    poseParams.facingSign = actorSpec.facingSign >= 0 ? 1 : -1;
  } else if (Math.abs(travelDirX) > 0.05) {
    poseParams.facingSign = travelDirX >= 0 ? 1 : -1;
  }

  // Zero-G multi-axis sine drift with 6-frame limb lag (if zeroG flag is set on non-sleep-float pose)
  if (actorSpec.zeroG && poseName !== 'sleep-float') {
    const phaseSeed = (shotSeed % 1000) * 0.006283;
    const lag6 = Math.max(0, evalTime - 6 / fps);
    const dx = Math.sin(evalTime * 1.3 + phaseSeed) * 0.07;
    const dy = Math.cos(evalTime * 1.05 + phaseSeed) * 0.09 + 0.14;
    const ldx = Math.sin(lag6 * 1.3 + phaseSeed) * 0.09 - dx;
    const ldy = Math.cos(lag6 * 1.05 + phaseSeed) * 0.11 - (dy - 0.14);

    px += dx * 0.42;
    py += dy * 0.42;
    poseParams.torsoTilt += Math.sin(evalTime * 0.7 + phaseSeed) * 0.12;
    poseParams.headTilt += Math.cos(evalTime * 0.8 + phaseSeed) * 0.08;
    poseParams.leftHand[0] += ldx;
    poseParams.leftHand[1] += ldy;
    poseParams.rightHand[0] += ldx;
    poseParams.rightHand[1] += ldy;
    poseParams.leftFoot[0] += ldx;
    poseParams.leftFoot[1] += ldy;
    poseParams.rightFoot[0] += ldx;
    poseParams.rightFoot[1] += ldy;
  }

  // Squash & stretch + seeded idle life
  const phaseSeed = (shotSeed % 1000) * 0.006283;
  let sy = 1.0;

  if (!holdActive) {
    // Seeded breathing ±1.5% at 0.4 Hz
    const breathe = Math.sin(evalTime * 0.4 * Math.PI * 2 + phaseSeed) * 0.015;
    sy *= (1.0 + breathe);
    // Subtle seeded head bob (~±1 px)
    poseParams.headOffset[1] += Math.sin(evalTime * 0.8 * Math.PI * 2 + phaseSeed) * 0.004;
  }

  const impactSy = evalImpactSquash(actorSpec.impactAt, evalTime, fps);
  const popSy = evalPopStretch(actorSpec, poseName, evalTime, fps);
  sy *= impactSy * popSy;

  // Volume preservation in 2D
  const sx = 1.0 / Math.max(0.5, sy);

  // Face expression + seeded 2-frame blink every 2.5-4.0s
  const faceSpec = resolveActiveFace(actorSpec, evalTime);
  if (!holdActive && faceSpec.eyes !== 'sleep' && faceSpec.eyes !== 'happy' && faceSpec.eyes !== 'squint') {
    const blinkPeriod = 2.5 + ((shotSeed % 150) / 100); // [2.5, 4.0)
    const blinkOffset = ((shotSeed >>> 8) % 100) / 100 * blinkPeriod;
    const cyclePos = (evalTime + blinkOffset) % blinkPeriod;
    const blinkWindow = 2 / fps;
    if (cyclePos < blinkWindow) {
      faceSpec.eyes = 'sleep';
    }
  }

  const speaking = !holdActive && (
    Boolean(actorSpec.speaking) ||
    inAnySpeakingRange(localTime, actorSpec.speakingRanges)
  );

  return {
    pos: [px, py, pz],
    poseName,
    poseParams,
    squash: [sx, sy],
    faceSpec,
    speakingWord: speaking ? (shotContext.activeWord || '') : '',
    wordProgress: speaking ? clamp(Number(shotContext.wordProgress) || 0, 0, 1) : 0,
    wordEmphasis: speaking ? Boolean(shotContext.wordEmphasis) : false,
    frameIndex: localFrame,
    isPunchlineHold: holdActive
  };
}
