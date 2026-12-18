import * as THREE from 'three';
import { mulberry32 } from './prng.js';
import {
  clamp,
  lerp,
  smoothstep,
  easeInOutSine,
  easeOutExpo,
  easeOutBack,
  seededNoise1D
} from './easing.js';

const DEFAULT_FROM = [0, 1.35, 3.6];
const DEFAULT_LOOK_AT = [0, 1.25, 0];

/**
 * Converts a 35mm-equivalent focal length (vertical 9:16 sensor height 36mm -> half 18mm)
 * into Three.js vertical field of view in degrees.
 * 28-35mm -> ~55-66 deg, 40-50mm -> ~40-49 deg, 85mm+ -> ~23 deg.
 */
export function focalToVerticalFov(lensMm) {
  const mm = Number.isFinite(lensMm) && lensMm > 0 ? lensMm : 45;
  return 2 * Math.atan(18 / mm) * (180 / Math.PI);
}

function getEasingFn(name) {
  switch (name) {
    case 'linear':
      return (t) => clamp(t, 0, 1);
    case 'smoothstep':
      return (t) => smoothstep(0, 1, t);
    case 'easeOutExpo':
      return easeOutExpo;
    case 'easeOutBack':
      return easeOutBack;
    case 'easeInOutSine':
    default:
      return easeInOutSine;
  }
}

function toVec3(arr, fallback) {
  if (Array.isArray(arr) && arr.length >= 3) {
    return new THREE.Vector3(
      Number(arr[0]) || 0,
      Number(arr[1]) || 0,
      Number(arr[2]) || 0
    );
  }
  return new THREE.Vector3(fallback[0], fallback[1], fallback[2]);
}

function rotateAroundLookAtY(pos, pivot, angleRad) {
  if (Math.abs(angleRad) < 1e-7) return pos;
  const rel = pos.clone().sub(pivot);
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  const rx = rel.x * cos - rel.z * sin;
  const rz = rel.x * sin + rel.z * cos;
  return new THREE.Vector3(pivot.x + rx, pos.y, pivot.z + rz);
}

/**
 * Evaluates deterministic continuous camera motion for a shot at localTime.
 * Never returns static frames; defaults to pushIn + 1-3 deg arc when endpoints match.
 *
 * @param {object} cameraSpec
 * @param {number} durationSec
 * @param {number} localTime
 * @param {number} shotSeed
 * @returns {{ position: THREE.Vector3, lookAt: THREE.Vector3, fov: number, roll: number }}
 */
export function evaluateCamera(cameraSpec = {}, durationSec = 1.8, localTime = 0, shotSeed = 1) {
  const spec = cameraSpec || {};
  const rng = mulberry32((shotSeed || 1) >>> 0);
  const arcSign = rng() < 0.5 ? -1 : 1;

  const dur = Math.max(0.001, Number.isFinite(durationSec) ? durationSec : 1.8);
  const tRaw = clamp((Number.isFinite(localTime) ? localTime : 0) / dur, 0, 1);
  const easeFn = getEasingFn(spec.easing);
  const t = easeFn(tRaw);

  const fps = Number.isFinite(spec.fps) && spec.fps > 0 ? spec.fps : 30;
  const move = spec.move || 'pushIn';

  const fromVec = toVec3(spec.from, DEFAULT_FROM);
  const hasExplicitTo = Array.isArray(spec.to) && spec.to.length >= 3;
  const explicitTo = hasExplicitTo ? toVec3(spec.to, DEFAULT_FROM) : fromVec.clone();
  const isSameFromTo = !hasExplicitTo || fromVec.distanceToSquared(explicitTo) < 1e-6;

  const lookAtFrom = toVec3(spec.lookAt, DEFAULT_LOOK_AT);
  const hasLookAtTo = Array.isArray(spec.lookAtTo) && spec.lookAtTo.length >= 3;
  const lookAtTo = hasLookAtTo ? toVec3(spec.lookAtTo, DEFAULT_LOOK_AT) : lookAtFrom.clone();

  const lensBase = Number.isFinite(spec.lens) && spec.lens > 0 ? spec.lens : 45;
  const startFov = focalToVerticalFov(Number.isFinite(spec.lensFrom) ? spec.lensFrom : lensBase);
  let endFov = Number.isFinite(spec.lensTo) ? focalToVerticalFov(spec.lensTo) : startFov;

  let position = new THREE.Vector3();
  let lookAt = lookAtFrom.clone().lerp(lookAtTo, t);
  let fov = lerp(startFov, endFov, t);
  let roll = lerp(Number(spec.roll) || 0, Number(spec.rollTo ?? spec.roll) || 0, t);

  const viewDir = lookAtFrom.clone().sub(fromVec);
  const dist = Math.max(0.35, viewDir.length());
  const fwd = viewDir.clone().normalize();
  const worldUp = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(fwd, worldUp);
  if (right.lengthSq() < 1e-6) {
    right.set(1, 0, 0);
  } else {
    right.normalize();
  }

  // Waypoints / throughWindow spline override
  const hasWaypoints = Array.isArray(spec.waypoints) && spec.waypoints.length > 0;
  const hasPortal = Array.isArray(spec.portalPos) && spec.portalPos.length >= 3;

  if (hasWaypoints) {
    const pts = [fromVec.clone()];
    for (const wp of spec.waypoints) {
      if (Array.isArray(wp) && wp.length >= 3) {
        pts.push(toVec3(wp, DEFAULT_FROM));
      }
    }
    if (hasExplicitTo && (!pts[pts.length - 1].equals(explicitTo))) {
      pts.push(explicitTo.clone());
    } else if (pts.length === 1) {
      pts.push(fromVec.clone().addScaledVector(fwd, dist * 0.15));
    }
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.45);
    position.copy(curve.getPoint(t));

    if (!hasLookAtTo && hasPortal) {
      const portalVec = toVec3(spec.portalPos, DEFAULT_LOOK_AT);
      const midBlend = Math.sin(t * Math.PI) * 0.35;
      lookAt.lerp(portalVec, midBlend);
    }
  } else if (move === 'throughWindow' && hasPortal) {
    const portalVec = toVec3(spec.portalPos, DEFAULT_LOOK_AT);
    const throughDir = portalVec.clone().sub(fromVec);
    if (throughDir.lengthSq() < 1e-5) throughDir.copy(fwd);
    throughDir.normalize();
    const dest = isSameFromTo
      ? portalVec.clone().addScaledVector(throughDir, Math.max(1.2, dist * 0.55))
      : explicitTo.clone();
    const curve = new THREE.CatmullRomCurve3([fromVec.clone(), portalVec, dest], false, 'catmullrom', 0.45);
    position.copy(curve.getPoint(t));
    if (!hasLookAtTo) {
      const ahead = dest.clone().addScaledVector(throughDir, 1.5);
      lookAt.copy(lookAtFrom).lerp(ahead, smoothstep(0.2, 1.0, t));
    }
  } else if (move === 'whipPan') {
    const whipFrames = Math.max(2, spec.blurFrames ?? spec.whipFrames ?? 6);
    const whipDur = Math.min(dur, whipFrames / fps);
    const whipPhase = easeOutExpo(clamp((Number.isFinite(localTime) ? localTime : 0) / whipDur, 0, 1));

    const whipDeg = Number.isFinite(spec.whipDeg) ? spec.whipDeg : 36 * arcSign;
    const startYaw = (whipDeg * Math.PI) / 180;
    const currentYaw = lerp(startYaw, 0, whipPhase);

    const endPos = isSameFromTo
      ? fromVec.clone().lerp(lookAtFrom, spec.pushAmount ?? 0.04)
      : explicitTo.clone();
    position.lerpVectors(fromVec, endPos, t);

    // Subtle whip arc on lookAt + gentle post-whip drift
    const targetLook = lookAtFrom.clone().lerp(lookAtTo, whipPhase);
    const whipOffset = right.clone().multiplyScalar(Math.tan(currentYaw) * dist * 0.85);
    lookAt.copy(targetLook).add(whipOffset);
    // Keep slight continuous motion if whip already settled
    const settleArc = ((1.2 * arcSign * Math.PI) / 180) * t;
    position = rotateAroundLookAtY(position, lookAt, settleArc);
  } else if (move === 'snapZoom') {
    const snapFrames = Math.max(2, spec.blurFrames ?? spec.snapFrames ?? 4);
    const snapDur = Math.min(dur, snapFrames / fps);
    const snapPhase = easeOutExpo(clamp((Number.isFinite(localTime) ? localTime : 0) / snapDur, 0, 1));

    const targetLens = Number.isFinite(spec.lensTo) ? spec.lensTo : lensBase * 1.45;
    endFov = focalToVerticalFov(targetLens);
    const driftFov = endFov - 0.9 * t; // gentle continuous tighten after snap
    fov = lerp(startFov, endFov, snapPhase) + (driftFov - endFov) * smoothstep(0.15, 1, t);

    const snapTarget = isSameFromTo
      ? fromVec.clone().lerp(lookAtFrom, spec.pushAmount ?? 0.14)
      : explicitTo.clone();
    position.lerpVectors(fromVec, snapTarget, snapPhase);
    // Add continuous post-snap micro push so frames keep moving
    position.addScaledVector(fwd, dist * 0.025 * t);
    lookAt.copy(lookAtFrom).lerp(lookAtTo, snapPhase);
  } else if (move === 'arcLeft' || move === 'arcRight') {
    const dirSign = move === 'arcLeft' ? -1 : 1;
    const arcDeg = Number.isFinite(spec.arcDeg) ? spec.arcDeg : 14;
    const angle = (arcDeg * dirSign * Math.PI) / 180;
    const endPos = isSameFromTo
      ? fromVec.clone().lerp(lookAtFrom, spec.pushAmount ?? 0.03)
      : explicitTo.clone();
    const basePos = fromVec.clone().lerp(endPos, t);
    position = rotateAroundLookAtY(basePos, lookAt, angle * t);
  } else if (move === 'craneUp' || move === 'craneDown') {
    const deltaY = move === 'craneUp' ? (spec.craneHeight ?? 0.45) : -(spec.craneHeight ?? 0.34);
    const endPos = isSameFromTo
      ? fromVec.clone().lerp(lookAtFrom, spec.pushAmount ?? 0.03).add(new THREE.Vector3(0, deltaY, 0))
      : explicitTo.clone();
    endPos.y = Math.max(0.22, endPos.y);
    position.lerpVectors(fromVec, endPos, t);
    const gentleArc = ((1.4 * arcSign * Math.PI) / 180) * t;
    position = rotateAroundLookAtY(position, lookAt, gentleArc);
  } else if (move === 'pullOut' || move === 'revealPullback') {
    const pullFrac = move === 'revealPullback'
      ? (spec.pushAmount ?? 0.24)
      : (spec.pushAmount ?? 0.09);
    const liftY = move === 'revealPullback' ? 0.20 : 0.04;
    const endPos = isSameFromTo
      ? fromVec.clone().addScaledVector(fwd, -dist * pullFrac).add(new THREE.Vector3(0, liftY, 0))
      : explicitTo.clone();
    position.lerpVectors(fromVec, endPos, t);
    const arcDeg = Number.isFinite(spec.arcDeg) ? spec.arcDeg : 2.0;
    position = rotateAroundLookAtY(position, lookAt, (arcDeg * arcSign * Math.PI / 180) * t);
  } else if (move === 'trackWith' || move === 'followObject') {
    const endPos = isSameFromTo
      ? fromVec.clone().addScaledVector(right, 0.55 * arcSign).addScaledVector(fwd, dist * 0.03)
      : explicitTo.clone();
    position.lerpVectors(fromVec, endPos, t);
    if (!hasLookAtTo && isSameFromTo) {
      lookAt.addScaledVector(right, 0.35 * arcSign * t);
    }
  } else if (move === 'handheld') {
    const endPos = isSameFromTo
      ? fromVec.clone().lerp(lookAtFrom, spec.pushAmount ?? 0.04)
      : explicitTo.clone();
    position.lerpVectors(fromVec, endPos, t);
    const gentleArc = ((1.2 * arcSign * Math.PI) / 180) * t;
    position = rotateAroundLookAtY(position, lookAt, gentleArc);
  } else {
    // 'pushIn' and any unknown fallback -> 3-8% pushIn + 1-3 deg gentle arc
    const defaultPush = 0.04 + rng() * 0.04;
    const endPos = isSameFromTo
      ? fromVec.clone().lerp(lookAtFrom, spec.pushAmount ?? defaultPush)
      : explicitTo.clone();
    position.lerpVectors(fromVec, endPos, t);
    const arcDeg = Number.isFinite(spec.arcDeg) ? spec.arcDeg : (1.5 + rng() * 1.5);
    position = rotateAroundLookAtY(position, lookAt, (arcDeg * arcSign * Math.PI / 180) * t);
  }

  // Apply seeded handheld shake when move === 'handheld' or spec.handheldAmp > 0
  if (move === 'handheld' || (Number.isFinite(spec.handheldAmp) && spec.handheldAmp > 0)) {
    const lt = Number.isFinite(localTime) ? localTime : 0;
    const degAmp = Number.isFinite(spec.handheldAmp) ? spec.handheldAmp : (0.45 + rng() * 0.25); // 0.3-0.8 deg
    const radAmp = (degAmp * Math.PI) / 180;

    const nx = seededNoise1D(lt * 2.1 + 3.1, (shotSeed ^ 0x101) >>> 0);
    const ny = seededNoise1D(lt * 2.5 + 7.7, (shotSeed ^ 0x202) >>> 0);
    const nr = seededNoise1D(lt * 1.8 + 11.3, (shotSeed ^ 0x303) >>> 0);

    const curDist = Math.max(0.35, position.distanceTo(lookAt));
    const camFwd = lookAt.clone().sub(position).normalize();
    const camRight = new THREE.Vector3().crossVectors(camFwd, worldUp);
    if (camRight.lengthSq() < 1e-6) camRight.set(1, 0, 0);
    else camRight.normalize();
    const camUp = new THREE.Vector3().crossVectors(camRight, camFwd).normalize();

    position.addScaledVector(camRight, nx * 0.016);
    position.addScaledVector(camUp, ny * 0.012);
    lookAt.addScaledVector(camRight, nx * Math.tan(radAmp) * curDist);
    lookAt.addScaledVector(camUp, ny * Math.tan(radAmp * 0.85) * curDist);
    roll += nr * radAmp * 0.75;
  }

  return {
    position,
    lookAt,
    fov,
    roll
  };
}
