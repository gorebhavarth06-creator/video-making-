// Beat-keyed camera: holds (push / drift / roll) + parametric moves between beats.
// A beat's cam may be "rel": "actor" -> pos/look are offsets from the actor's feet at that moment (camera travels with him).
// Move types: WHIP (rotation sweep), ORBIT (cylindrical arc around the look target; dir +1/-1, optional extra turns via "deg"),
// CRANE / PUSH_INTO / TILT / any other (translation along a straight line or a quadratic bezier through "ctrl", aimed at a travelling look target).
import * as THREE from 'three';
import { easeInOutCubic, easeInOutSine, easeInQuadOutLand, lensToFov } from './kit.js';

const V = a => new THREE.Vector3(...a);
const Z = new THREE.Vector3(0, 0, 1);

function baseQuat(pos, look, up) {
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(pos, look, up));
}

export function makeCameraTrack(take, actorAt = () => new THREE.Vector3()) {
  const beats = take.beats;

  function holdPose(beat, t) {
    const c = beat.cam, h = beat.hold || {};
    const dt = Math.max(0, t - beat.t);
    const off = c.rel === 'actor' ? actorAt(t) : new THREE.Vector3();
    const pos = V(c.pos).add(off), look = V(c.look).add(off);
    if (h.drift) pos.add(V(h.drift).multiplyScalar(dt));
    if (h.lookDrift) look.add(V(h.lookDrift).multiplyScalar(dt));
    pos.lerp(look, Math.min(0.9, (h.push || 0) * dt));
    const up = c.up ? V(c.up) : new THREE.Vector3(0, 1, 0);
    const roll = THREE.MathUtils.degToRad((c.roll || 0) + (h.rollDegPerSec || 0) * dt);
    const q = baseQuat(pos, look, up).multiply(new THREE.Quaternion().setFromAxisAngle(Z, roll));
    return { pos, look, q, up, roll, lens: c.lens + (h.lensPerSec || 0) * dt, focusDist: pos.distanceTo(look) };
  }

  const segs = [];
  for (let i = 0; i < beats.length; i++) {
    const next = beats[i + 1];
    segs.push({ type: 'hold', i, a: beats[i].t, b: next ? next.move_in.start : take.duration });
    if (next) segs.push({ type: 'move', i, a: next.move_in.start, b: next.t, mv: next.move_in });
  }

  function evalAt(t) {
    const s = segs.find(s => t >= s.a && t < s.b) || segs[segs.length - 1];
    if (s.type === 'hold') return { ...holdPose(beats[s.i], t), seg: s, blur: false };
    const A = holdPose(beats[s.i], s.a), B = holdPose(beats[s.i + 1], s.b);
    // live versions of the end keys (so a camera keyed to the moving actor keeps tracking him through the move)
    const Al = holdPose(beats[s.i], t), Bl = holdPose(beats[s.i + 1], s.b);
    if (beats[s.i + 1].cam.rel === 'actor') { const d = actorAt(t).sub(actorAt(s.b)); Bl.pos.add(d); Bl.look.add(d); }
    const u = (t - s.a) / (s.b - s.a), type = s.mv.type;
    const e = type === 'WHIP' ? easeInOutSine(u) : type === 'PUSH_INTO' ? easeInQuadOutLand(u) : easeInOutCubic(u);
    const eL = type === 'WHIP' ? e : easeInOutCubic(Math.min(1, u * (s.mv.lookLead || 1.25)));
    const look = Al.look.clone().lerp(Bl.look, eL);
    let pos;
    if (type === 'ORBIT') {
      const P0 = s.mv.pivot ? V(s.mv.pivot).add(s.mv.pivotRel === 'actor' ? actorAt(t) : new THREE.Vector3()) : null;
      const pivA = P0 || Al.look, pivB = P0 || Bl.look;
      const pivot = P0 || Al.look.clone().lerp(Bl.look, e);
      const a0 = Al.pos.clone().sub(pivA), a1 = Bl.pos.clone().sub(pivB);
      const r0 = Math.hypot(a0.x, a0.z), r1 = Math.hypot(a1.x, a1.z);
      const t0 = Math.atan2(a0.z, a0.x); let t1 = Math.atan2(a1.z, a1.x);
      const dir = s.mv.dir || 1;
      let d = t1 - t0; while (dir > 0 && d < 0) d += 2 * Math.PI; while (dir < 0 && d > 0) d -= 2 * Math.PI;
      const th = t0 + d * e, r = r0 + (r1 - r0) * e, y = a0.y + (a1.y - a0.y) * e;
      pos = pivot.clone().add(new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r));
    } else if (s.mv.ctrl) {
      const C = V(s.mv.ctrl); if (s.mv.ctrlRel === 'actor') C.add(actorAt(t));
      pos = Al.pos.clone().multiplyScalar((1 - e) ** 2).add(C.multiplyScalar(2 * (1 - e) * e)).add(Bl.pos.clone().multiplyScalar(e * e));
    } else pos = Al.pos.clone().lerp(Bl.pos, e);
    let q;
    if (type === 'WHIP') q = A.q.clone().slerp(B.q, e);
    else {
      const up = A.up.clone().lerp(B.up, eL).normalize();
      q = baseQuat(pos, look, up).multiply(new THREE.Quaternion().setFromAxisAngle(Z, A.roll + (B.roll - A.roll) * eL));
    }
    return { pos, q, look, lens: A.lens + (B.lens - A.lens) * e, focusDist: pos.distanceTo(look), seg: s, blur: !!s.mv.blur };
  }

  return {
    evalAt, segs,
    apply(camera, t) {
      const p = evalAt(t);
      camera.position.copy(p.pos); camera.quaternion.copy(p.q);
      camera.fov = lensToFov(p.lens); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      return p;
    },
  };
}
