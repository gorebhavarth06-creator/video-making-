import { lerp } from '../easing.js';

export const POSE_NAMES = [
  'stand',
  'hand-on-hip',
  'arms-crossed',
  'point',
  'shrug',
  'wave',
  'facepalm',
  'lean-on-object',
  'sit',
  'sit-on-edge',
  'crawl',
  'dig',
  'carry-bag',
  'hold-phone',
  'drink',
  'sleep-float',
  'jump-out-of-hole',
  'dive-into-hole',
  'shout-with-fist-up',
  'peek-from-behind',
  'sneak',
  'walk'
];

const NEUTRAL_POSE = {
  headOffset: [0, 0],
  headTilt: 0,
  torsoOffset: [0, 0],
  torsoTilt: 0,
  leftShoulder: [-0.36, 1.72],
  leftElbow: [-0.46, 1.38],
  leftHand: [-0.42, 1.04],
  rightShoulder: [0.36, 1.72],
  rightElbow: [0.46, 1.38],
  rightHand: [0.42, 1.04],
  leftHip: [-0.15, 1.02],
  leftKnee: [-0.17, 0.54],
  leftFoot: [-0.17, 0.04],
  rightHip: [0.15, 1.02],
  rightKnee: [0.17, 0.54],
  rightFoot: [0.17, 0.04],
  rootOffsetY: 0,
  facingSign: 1
};

function makePose(overrides) {
  return {
    headOffset: [...(overrides.headOffset || NEUTRAL_POSE.headOffset)],
    headTilt: overrides.headTilt ?? NEUTRAL_POSE.headTilt,
    torsoOffset: [...(overrides.torsoOffset || NEUTRAL_POSE.torsoOffset)],
    torsoTilt: overrides.torsoTilt ?? NEUTRAL_POSE.torsoTilt,
    leftShoulder: [...(overrides.leftShoulder || NEUTRAL_POSE.leftShoulder)],
    leftElbow: [...(overrides.leftElbow || NEUTRAL_POSE.leftElbow)],
    leftHand: [...(overrides.leftHand || NEUTRAL_POSE.leftHand)],
    rightShoulder: [...(overrides.rightShoulder || NEUTRAL_POSE.rightShoulder)],
    rightElbow: [...(overrides.rightElbow || NEUTRAL_POSE.rightElbow)],
    rightHand: [...(overrides.rightHand || NEUTRAL_POSE.rightHand)],
    leftHip: [...(overrides.leftHip || NEUTRAL_POSE.leftHip)],
    leftKnee: [...(overrides.leftKnee || NEUTRAL_POSE.leftKnee)],
    leftFoot: [...(overrides.leftFoot || NEUTRAL_POSE.leftFoot)],
    rightHip: [...(overrides.rightHip || NEUTRAL_POSE.rightHip)],
    rightKnee: [...(overrides.rightKnee || NEUTRAL_POSE.rightKnee)],
    rightFoot: [...(overrides.rightFoot || NEUTRAL_POSE.rightFoot)],
    rootOffsetY: overrides.rootOffsetY ?? 0,
    facingSign: overrides.facingSign ?? 1
  };
}

export function lerpPoseParams(a, b, t) {
  const pa = a || NEUTRAL_POSE;
  const pb = b || NEUTRAL_POSE;
  const l2 = (va, vb) => [lerp(va[0], vb[0], t), lerp(va[1], vb[1], t)];
  return {
    headOffset: l2(pa.headOffset, pb.headOffset),
    headTilt: lerp(pa.headTilt, pb.headTilt, t),
    torsoOffset: l2(pa.torsoOffset, pb.torsoOffset),
    torsoTilt: lerp(pa.torsoTilt, pb.torsoTilt, t),
    leftShoulder: l2(pa.leftShoulder, pb.leftShoulder),
    leftElbow: l2(pa.leftElbow, pb.leftElbow),
    leftHand: l2(pa.leftHand, pb.leftHand),
    rightShoulder: l2(pa.rightShoulder, pb.rightShoulder),
    rightElbow: l2(pa.rightElbow, pb.rightElbow),
    rightHand: l2(pa.rightHand, pb.rightHand),
    leftHip: l2(pa.leftHip, pb.leftHip),
    leftKnee: l2(pa.leftKnee, pb.leftKnee),
    leftFoot: l2(pa.leftFoot, pb.leftFoot),
    rightHip: l2(pa.rightHip, pb.rightHip),
    rightKnee: l2(pa.rightKnee, pb.rightKnee),
    rightFoot: l2(pa.rightFoot, pb.rightFoot),
    rootOffsetY: lerp(pa.rootOffsetY, pb.rootOffsetY, t),
    facingSign: t < 0.5 ? pa.facingSign : pb.facingSign
  };
}

export function getPoseParams(poseName, localTime = 0, fps = 30, seed = 1) {
  const t = Math.max(0, Number(localTime) || 0);
  const safeFps = Math.max(1, Number(fps) || 30);
  const phaseSeed = ((seed >>> 0) % 1000) * 0.006283;
  const frameFloat = t * safeFps;

  switch (poseName) {
    case 'hand-on-hip':
      return makePose({
        headTilt: 0.06,
        torsoTilt: -0.04,
        leftElbow: [-0.62, 1.48],
        leftHand: [-0.38, 1.18],
        rightElbow: [0.58, 1.46],
        rightHand: [0.36, 1.16]
      });

    case 'arms-crossed':
      return makePose({
        headTilt: -0.04,
        leftShoulder: [-0.36, 1.70],
        leftElbow: [-0.46, 1.38],
        leftHand: [0.16, 1.46],
        rightShoulder: [0.36, 1.70],
        rightElbow: [0.46, 1.38],
        rightHand: [-0.16, 1.44]
      });

    case 'point':
      return makePose({
        headTilt: -0.05,
        torsoTilt: 0.07,
        leftElbow: [-0.52, 1.40],
        leftHand: [-0.34, 1.14],
        rightElbow: [0.68, 1.76],
        rightHand: [1.06, 1.80]
      });

    case 'shrug':
      return makePose({
        headOffset: [0, -0.03],
        headTilt: 0.08,
        torsoOffset: [0, 0.03],
        leftShoulder: [-0.38, 1.80],
        leftElbow: [-0.64, 1.48],
        leftHand: [-0.74, 1.74],
        rightShoulder: [0.38, 1.80],
        rightElbow: [0.64, 1.48],
        rightHand: [0.74, 1.74]
      });

    case 'wave': {
      const waveSwing = Math.sin(t * 10.5 + phaseSeed) * 0.16;
      return makePose({
        headTilt: 0.07,
        torsoTilt: -0.04,
        leftElbow: [-0.56, 1.44],
        leftHand: [-0.38, 1.16],
        rightElbow: [0.66, 1.98],
        rightHand: [0.72 + waveSwing, 2.38]
      });
    }

    case 'facepalm':
      return makePose({
        headOffset: [0.02, -0.04],
        headTilt: -0.14,
        torsoTilt: -0.06,
        leftElbow: [-0.50, 1.38],
        leftHand: [-0.42, 1.08],
        rightElbow: [0.46, 1.86],
        rightHand: [0.06, 2.26]
      });

    case 'lean-on-object':
      return makePose({
        headOffset: [0.10, -0.02],
        headTilt: -0.08,
        torsoOffset: [0.08, -0.02],
        torsoTilt: -0.16,
        leftElbow: [-0.48, 1.40],
        leftHand: [-0.34, 1.10],
        rightElbow: [0.64, 1.64],
        rightHand: [0.84, 1.46],
        leftHip: [-0.10, 1.00],
        leftKnee: [-0.22, 0.54],
        leftFoot: [-0.24, 0.04],
        rightHip: [0.16, 1.00],
        rightKnee: [0.06, 0.56],
        rightFoot: [-0.04, 0.06]
      });

    case 'sit':
      return makePose({
        headOffset: [0, -0.34],
        torsoOffset: [0, -0.34],
        torsoTilt: -0.05,
        leftShoulder: [-0.36, 1.38],
        leftElbow: [-0.46, 1.12],
        leftHand: [-0.22, 0.90],
        rightShoulder: [0.36, 1.38],
        rightElbow: [0.46, 1.12],
        rightHand: [0.22, 0.90],
        leftHip: [-0.14, 0.68],
        leftKnee: [0.22, 0.66],
        leftFoot: [0.26, 0.08],
        rightHip: [0.14, 0.68],
        rightKnee: [0.44, 0.64],
        rightFoot: [0.48, 0.08]
      });

    case 'sit-on-edge': {
      const dangle = Math.sin(t * 3.4 + phaseSeed) * 0.08;
      return makePose({
        headOffset: [0.03, -0.26],
        headTilt: 0.04,
        torsoOffset: [0.02, -0.26],
        torsoTilt: 0.06,
        leftShoulder: [-0.34, 1.46],
        leftElbow: [-0.42, 1.18],
        leftHand: [-0.22, 0.96],
        rightShoulder: [0.36, 1.46],
        rightElbow: [0.46, 1.18],
        rightHand: [0.30, 0.96],
        leftHip: [-0.12, 0.76],
        leftKnee: [0.24, 0.72],
        leftFoot: [0.28 + dangle, 0.24],
        rightHip: [0.12, 0.76],
        rightKnee: [0.42, 0.70],
        rightFoot: [0.46 - dangle, 0.22]
      });
    }

    case 'crawl': {
      const crawlPhase = (frameFloat % 14) / 14;
      const stride = Math.sin(crawlPhase * Math.PI * 2) * 0.22;
      return makePose({
        headOffset: [0.46, -1.32],
        headTilt: -0.25,
        torsoOffset: [0.08, -0.96],
        torsoTilt: -1.28,
        leftShoulder: [0.30, 0.54],
        leftElbow: [0.36 + stride * 0.5, 0.28],
        leftHand: [0.42 + stride, 0.04],
        rightShoulder: [0.34, 0.52],
        rightElbow: [0.46 - stride * 0.5, 0.28],
        rightHand: [0.54 - stride, 0.04],
        leftHip: [-0.32, 0.44],
        leftKnee: [-0.44 - stride * 0.6, 0.08],
        leftFoot: [-0.74 - stride * 0.5, 0.10],
        rightHip: [-0.24, 0.42],
        rightKnee: [-0.30 + stride * 0.6, 0.08],
        rightFoot: [-0.62 + stride * 0.5, 0.10]
      });
    }

    case 'dig': {
      // 2-pose shovel loop (lift & plunge)
      const digPhase = (frameFloat % 16) / 16;
      const plunge = Math.sin(digPhase * Math.PI * 2);
      const bend = 0.5 + 0.5 * plunge; // 0 = lifted back, 1 = thrust forward/down
      return makePose({
        headOffset: [lerp(0.02, 0.14, bend), lerp(-0.04, -0.16, bend)],
        headTilt: lerp(0.05, -0.22, bend),
        torsoOffset: [lerp(0, 0.08, bend), lerp(-0.02, -0.10, bend)],
        torsoTilt: lerp(-0.12, -0.38, bend),
        leftShoulder: [-0.28, lerp(1.70, 1.58, bend)],
        leftElbow: [lerp(-0.10, 0.12, bend), lerp(1.62, 1.30, bend)],
        leftHand: [lerp(0.24, 0.44, bend), lerp(1.68, 1.06, bend)],
        rightShoulder: [0.34, lerp(1.66, 1.54, bend)],
        rightElbow: [lerp(0.52, 0.58, bend), lerp(1.42, 1.10, bend)],
        rightHand: [lerp(0.42, 0.56, bend), lerp(1.32, 0.80, bend)],
        leftHip: [-0.16, 0.98],
        leftKnee: [-0.22, 0.52],
        leftFoot: [-0.26, 0.04],
        rightHip: [0.16, 0.98],
        rightKnee: [0.28, 0.52],
        rightFoot: [0.26, 0.04]
      });
    }

    case 'carry-bag':
      return makePose({
        headOffset: [-0.04, -0.02],
        headTilt: 0.08,
        torsoOffset: [-0.02, -0.02],
        torsoTilt: 0.14,
        leftShoulder: [-0.36, 1.70],
        leftElbow: [-0.52, 1.88],
        leftHand: [-0.36, 2.06],
        rightShoulder: [0.34, 1.66],
        rightElbow: [0.46, 1.36],
        rightHand: [0.36, 1.08],
        leftHip: [-0.16, 1.00],
        leftKnee: [-0.20, 0.52],
        leftFoot: [-0.22, 0.04],
        rightHip: [0.16, 1.00],
        rightKnee: [0.20, 0.52],
        rightFoot: [0.22, 0.04]
      });

    case 'hold-phone':
      return makePose({
        headTilt: -0.10,
        torsoTilt: -0.04,
        leftElbow: [-0.48, 1.38],
        leftHand: [-0.38, 1.08],
        rightShoulder: [0.36, 1.70],
        rightElbow: [0.56, 1.44],
        rightHand: [0.52, 1.82]
      });

    case 'drink':
      return makePose({
        headTilt: 0.16,
        torsoTilt: 0.05,
        leftElbow: [-0.48, 1.38],
        leftHand: [-0.38, 1.08],
        rightShoulder: [0.36, 1.70],
        rightElbow: [0.58, 1.68],
        rightHand: [0.26, 2.02]
      });

    case 'sleep-float': {
      // Slow multi-axis zero-g drift with 6-frame limb lag
      const lag6 = Math.max(0, t - 6 / safeFps);
      const lag3 = Math.max(0, t - 3 / safeFps);
      const dx = Math.sin(t * 1.4 + phaseSeed) * 0.08;
      const dy = Math.cos(t * 1.1 + phaseSeed) * 0.10;
      const lx = Math.sin(lag6 * 1.4 + phaseSeed) * 0.11;
      const ly = Math.cos(lag6 * 1.1 + phaseSeed) * 0.13;
      const mx = Math.sin(lag3 * 1.4 + phaseSeed) * 0.09;
      const my = Math.cos(lag3 * 1.1 + phaseSeed) * 0.11;

      return makePose({
        headOffset: [dx + 0.06, dy - 0.06],
        headTilt: -0.22 + Math.sin(t * 0.9) * 0.06,
        torsoOffset: [dx, dy],
        torsoTilt: -0.35 + Math.sin(t * 0.8 + phaseSeed) * 0.08,
        leftShoulder: [-0.34 + dx, 1.68 + dy],
        leftElbow: [-0.56 + mx, 1.54 + my],
        leftHand: [-0.68 + lx, 1.32 + ly],
        rightShoulder: [0.34 + dx, 1.64 + dy],
        rightElbow: [0.58 + mx, 1.76 + my],
        rightHand: [0.76 + lx, 1.92 + ly],
        leftHip: [-0.14 + dx, 0.98 + dy],
        leftKnee: [-0.24 + mx, 0.60 + my],
        leftFoot: [-0.34 + lx, 0.22 + ly],
        rightHip: [0.14 + dx, 0.96 + dy],
        rightKnee: [0.30 + mx, 0.62 + my],
        rightFoot: [0.42 + lx, 0.26 + ly],
        rootOffsetY: 0.28 + dy
      });
    }

    case 'jump-out-of-hole':
      return makePose({
        headOffset: [0, 0.22],
        headTilt: 0.08,
        torsoOffset: [0, 0.22],
        torsoTilt: -0.06,
        leftShoulder: [-0.36, 1.94],
        leftElbow: [-0.64, 2.24],
        leftHand: [-0.72, 2.58],
        rightShoulder: [0.36, 1.94],
        rightElbow: [0.64, 2.24],
        rightHand: [0.72, 2.58],
        leftHip: [-0.16, 1.24],
        leftKnee: [-0.34, 0.92],
        leftFoot: [-0.28, 0.56],
        rightHip: [0.16, 1.24],
        rightKnee: [0.34, 0.88],
        rightFoot: [0.30, 0.48],
        rootOffsetY: 0.24
      });

    case 'dive-into-hole': {
      // Head first, legs flailing
      const flail = Math.sin(t * 14 + phaseSeed) * 0.14;
      return makePose({
        headOffset: [0.24, -1.24],
        headTilt: -2.4,
        torsoOffset: [0.12, -0.52],
        torsoTilt: -2.65,
        leftShoulder: [-0.26, 0.96],
        leftElbow: [-0.34, 0.62],
        leftHand: [-0.22, 0.30],
        rightShoulder: [0.30, 0.98],
        rightElbow: [0.44, 0.62],
        rightHand: [0.36, 0.30],
        leftHip: [-0.12, 1.48],
        leftKnee: [-0.26 + flail, 1.92],
        leftFoot: [-0.34 - flail, 2.34],
        rightHip: [0.14, 1.48],
        rightKnee: [0.28 - flail, 1.96],
        rightFoot: [0.38 + flail, 2.38]
      });
    }

    case 'shout-with-fist-up':
      return makePose({
        headOffset: [-0.02, 0.04],
        headTilt: 0.12,
        torsoTilt: 0.08,
        leftElbow: [-0.52, 1.40],
        leftHand: [-0.36, 1.12],
        rightShoulder: [0.36, 1.74],
        rightElbow: [0.58, 2.06],
        rightHand: [0.48, 2.48]
      });

    case 'peek-from-behind':
      return makePose({
        headOffset: [0.26, -0.06],
        headTilt: -0.20,
        torsoOffset: [0.14, -0.04],
        torsoTilt: -0.22,
        leftElbow: [-0.26, 1.56],
        leftHand: [0.06, 1.66],
        rightElbow: [0.48, 1.46],
        rightHand: [0.42, 1.14],
        leftHip: [-0.14, 1.00],
        leftKnee: [-0.18, 0.52],
        leftFoot: [-0.18, 0.04],
        rightHip: [0.14, 1.00],
        rightKnee: [0.22, 0.52],
        rightFoot: [0.24, 0.04]
      });

    case 'sneak': {
      const creep = ((frameFloat % 18) / 18) * Math.PI * 2;
      const step = Math.sin(creep) * 0.16;
      const lift = Math.max(0, Math.cos(creep)) * 0.10;
      return makePose({
        headOffset: [0.12, -0.18],
        headTilt: -0.12,
        torsoOffset: [0.06, -0.18],
        torsoTilt: -0.24,
        leftShoulder: [-0.30, 1.52],
        leftElbow: [-0.46, 1.38],
        leftHand: [-0.18, 1.44],
        rightShoulder: [0.36, 1.50],
        rightElbow: [0.62, 1.44],
        rightHand: [0.76, 1.32],
        leftHip: [-0.14, 0.86],
        leftKnee: [-0.04 + step, 0.48 + lift * 0.5],
        leftFoot: [-0.16 + step, 0.04 + lift],
        rightHip: [0.14, 0.86],
        rightKnee: [0.24 - step, 0.48],
        rightFoot: [0.16 - step, 0.04],
        rootOffsetY: -0.02
      });
    }

    case 'walk': {
      // 12-frame bouncy walk cycle (4% H vertical bob, counter-swinging arms, Bézier pendulum legs)
      const cycle = ((frameFloat % 12) / 12) * Math.PI * 2;
      const swing = Math.sin(cycle);
      const liftL = Math.max(0, Math.cos(cycle)) * 0.14;
      const liftR = Math.max(0, -Math.cos(cycle)) * 0.14;
      const bob = Math.abs(Math.sin(cycle)) * 0.04;

      return makePose({
        headOffset: [0.02, bob],
        headTilt: swing * 0.03,
        torsoOffset: [0, bob],
        torsoTilt: -0.06,
        leftShoulder: [-0.36, 1.72 + bob],
        leftElbow: [-0.38 - swing * 0.24, 1.38 + bob],
        leftHand: [-0.34 - swing * 0.42, 1.08 + bob + Math.abs(swing) * 0.05],
        rightShoulder: [0.36, 1.72 + bob],
        rightElbow: [0.38 + swing * 0.24, 1.38 + bob],
        rightHand: [0.34 + swing * 0.42, 1.08 + bob + Math.abs(swing) * 0.05],
        leftHip: [-0.14, 1.02 + bob],
        leftKnee: [-0.12 + swing * 0.26, 0.54 + bob + liftL * 0.5],
        leftFoot: [-0.14 + swing * 0.42, 0.04 + liftL],
        rightHip: [0.14, 1.02 + bob],
        rightKnee: [0.12 - swing * 0.26, 0.54 + bob + liftR * 0.5],
        rightFoot: [0.14 - swing * 0.42, 0.04 + liftR],
        rootOffsetY: bob
      });
    }

    case 'stand':
    default:
      return makePose({});
  }
}
