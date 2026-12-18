// Market porter (M01): barrel body, black curly hair + moustache, mustard shirt, cream apron.
// Rough blocking only: Seedance does the real acting. Feet at origin, facing +X, his right = +Z.
import * as THREE from 'three';
import { toon, part, smooth } from './kit.js';

const SKIN = '#E395A0', INK = 6, INK_IN = 3;

function placeBetween(m, a, b) {
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3().subVectors(b, a).normalize());
}
function capsuleBetween(a, b, r, mat, outline) {
  const m = part(new THREE.CapsuleGeometry(r, Math.max(0.001, a.distanceTo(b)), 6, 14), mat, { outline });
  placeBetween(m, a, b); return m;
}

export function buildPorter() {
  const g = new THREE.Group(); g.name = 'porter';
  const shirt = toon('#D2A03A'), trousers = toon('#6B4A34'), boots = toon('#4A2E22'), skin = toon(SKIN);
  const hair = toon('#141414'), apronM = toon('#EDE3C8'), wood = toon('#9A6B42'), orangeM = toon('#F28C28');

  const legs = [];
  for (const z of [-0.24, 0.24]) {
    const leg = new THREE.Group(); leg.position.set(0, 0.78, z); g.add(leg);
    leg.add(capsuleBetween(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.6, 0), 0.17, trousers, INK));
    const boot = part(new THREE.SphereGeometry(0.17, 18, 12), boots, { outline: INK });
    boot.scale.set(1.5, 0.7, 1.0); boot.position.set(0.08, -0.7, 0); leg.add(boot);
    legs.push(leg);
  }
  const body = new THREE.Group(); g.add(body);
  const torso = part(new THREE.SphereGeometry(1, 36, 24), shirt, { outline: INK });
  torso.scale.set(0.55, 0.68, 0.66); torso.position.set(0, 1.25, 0); body.add(torso);
  const apron = part(new THREE.BoxGeometry(0.06, 0.62, 0.7), apronM, { outline: INK });
  apron.position.set(0.5, 0.98, 0); body.add(apron);
  const neck = part(new THREE.CylinderGeometry(0.24, 0.3, 0.28, 20), skin, { outline: INK });
  neck.position.set(0.04, 1.82, 0); body.add(neck);
  const head = new THREE.Group(); head.position.set(0.07, 2.0, 0); body.add(head);
  head.add(part(new THREE.SphereGeometry(0.26, 32, 24), skin, { outline: INK }));
  let seed = 77; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 26; i++) { // curly hair cap
    const th = R() * Math.PI * 2, ph = R() * 1.1;
    const c = part(new THREE.SphereGeometry(0.075, 10, 8), hair, { outline: 2 });
    c.position.set(Math.cos(th) * Math.sin(ph) * 0.25 - 0.04, Math.cos(ph) * 0.25 + 0.03, Math.sin(th) * Math.sin(ph) * 0.25);
    head.add(c);
  }
  const nose = part(new THREE.SphereGeometry(0.09, 20, 14), skin, { outline: INK_IN }); nose.position.set(0.27, -0.02, 0); head.add(nose);
  for (const s of [-1, 1]) {
    const lobe = part(new THREE.SphereGeometry(1, 20, 14), hair, { outline: INK_IN });
    lobe.scale.set(0.07, 0.07, 0.16); lobe.position.set(0.26, -0.11, s * 0.11); lobe.rotation.x = s * 0.3; head.add(lobe);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), new THREE.MeshBasicMaterial({ color: '#0b0b0b' }));
    eye.position.set(0.235, 0.06, s * 0.085); head.add(eye);
  }
  const arms = {};
  for (const side of ['L', 'R']) {
    const upper = part(new THREE.CapsuleGeometry(0.15, 1, 6, 14), shirt, { outline: INK });
    const fist = part(new THREE.SphereGeometry(0.14, 18, 12), skin, { outline: INK });
    body.add(upper, fist);
    arms[side] = { sh: new THREE.Vector3(0.02, 1.62, side === 'R' ? 0.62 : -0.62), upper, fist };
  }
  const crate = new THREE.Group();
  crate.add(part(new THREE.BoxGeometry(0.5, 0.28, 0.42), wood, { outline: INK_IN }));
  for (let i = 0; i < 6; i++) {
    const o = part(new THREE.SphereGeometry(0.075, 14, 10), orangeM, { outline: 2 });
    o.position.set(-0.15 + (i % 3) * 0.15, 0.17, i < 3 ? -0.09 : 0.09); crate.add(o);
  }
  g.add(crate);
  const orange = part(new THREE.SphereGeometry(0.075, 14, 10), orangeM, { outline: INK_IN }); g.add(orange);

  const P = { // hand targets (porter-local)
    carry:  { L: new THREE.Vector3(0.2, 1.05, -0.55), R: new THREE.Vector3(0.05, 2.05, 0.5) },
    set:    { L: new THREE.Vector3(0.72, 1.08, -0.3), R: new THREE.Vector3(0.72, 1.08, 0.3) },
    orange: { L: new THREE.Vector3(0.72, 1.05, -0.32), R: new THREE.Vector3(0.45, 1.8, 0.24) },
  };
  const lerpPose = (a, b, k) => ({ L: a.L.clone().lerp(b.L, k), R: a.R.clone().lerp(b.R, k) });

  // c: { walkUntil, setStart, setEnd, orangeStart, orangeEnd }
  g.userData.update = (t, c) => {
    const walking = t < c.walkUntil;
    const ph = t * 2 * Math.PI * 1.6;
    legs[0].rotation.z = walking ? Math.sin(ph) * 0.45 : 0;
    legs[1].rotation.z = walking ? -Math.sin(ph) * 0.45 : 0;
    body.position.y = walking ? Math.abs(Math.sin(ph)) * 0.05 : 0;
    let pose = lerpPose(P.carry, P.carry, 0);
    if (t >= c.setStart) pose = lerpPose(P.carry, P.set, smooth(c.setStart, c.setEnd, t));
    if (t >= c.orangeStart) pose = lerpPose(P.set, P.orange, smooth(c.orangeStart, c.orangeEnd, t));
    if (walking) pose.L.x += Math.sin(ph) * 0.12;
    for (const side of ['L', 'R']) {
      const a = arms[side], h = pose[side].clone(); h.y += body.position.y;
      const sh = a.sh.clone(); sh.y += body.position.y;
      a.upper.geometry.dispose();
      a.upper.geometry = new THREE.CapsuleGeometry(0.15, Math.max(0.01, sh.distanceTo(h) - 0.1), 6, 14);
      a.upper.children[0].geometry = a.upper.geometry;
      placeBetween(a.upper, sh, h); a.fist.position.copy(h);
    }
    const k = smooth(c.setStart, c.setEnd, t); // crate: shoulder -> cart top
    crate.position.copy(new THREE.Vector3(0.0, 2.1 + body.position.y, 0.5).lerp(new THREE.Vector3(0.9, 1.08, 0), k));
    crate.rotation.z = (1 - k) * 0.15;
    const ko = smooth(c.orangeStart, c.orangeEnd, t); // orange: crate -> right fist
    orange.visible = t >= c.orangeStart - 0.05;
    orange.position.copy(new THREE.Vector3(0.9, 1.25, 0.1).lerp(arms.R.fist.position.clone().add(new THREE.Vector3(0.08, 0.1, 0)), ko));
  };
  return g;
}
