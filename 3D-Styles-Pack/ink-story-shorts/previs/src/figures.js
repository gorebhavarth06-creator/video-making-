// Caricature figures built from primitives. Local frame: feet at origin, facing +X, up +Y, figure's right = +Z.
import * as THREE from 'three';
import { toon, part, smooth } from './kit.js';

const SKIN = '#E395A0';
const INK = 6;    // character outline px at 1080 wide
const INK_IN = 3; // interior features

function capsuleBetween(a, b, r, mat, outline) {
  const len = a.distanceTo(b);
  const g = new THREE.CapsuleGeometry(r, Math.max(0.001, len), 6, 14);
  const m = part(g, mat, { outline });
  m.userData.a = a.clone(); m.userData.b = b.clone();
  placeBetween(m, a, b);
  return m;
}
function placeBetween(m, a, b) {
  m.position.copy(a).add(b).multiplyScalar(0.5);
  const dir = new THREE.Vector3().subVectors(b, a).normalize();
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
}

export function buildKeeper() {
  const g = new THREE.Group();
  g.name = 'keeper';
  const sweater = toon('#26335E');
  const trousers = toon('#5A4232');
  const boots = toon('#1B1B1F');
  const skin = toon(SKIN);
  const white = toon('#F1EEE6');
  const black = new THREE.MeshBasicMaterial({ color: '#0b0b0b' });
  const blush = toon('#E5707A');

  // legs (short)
  for (const z of [-0.24, 0.24]) {
    g.add(capsuleBetween(new THREE.Vector3(0, 0.16, z), new THREE.Vector3(0, 0.72, z), 0.17, trousers, INK));
    const boot = part(new THREE.SphereGeometry(0.17, 18, 12), boots, { outline: INK });
    boot.scale.set(1.5, 0.7, 1.0); boot.position.set(0.08, 0.1, z); g.add(boot);
  }
  // barrel torso
  const torso = part(new THREE.SphereGeometry(1, 36, 24), sweater, { outline: INK });
  torso.scale.set(0.5, 0.66, 0.64); torso.position.set(0, 1.2, 0); g.add(torso);
  // cable-knit ink lines (vertical stripes on chest)
  const knit = new THREE.MeshBasicMaterial({ color: '#0f1530' });
  for (const z of [-0.3, -0.1, 0.1, 0.3]) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.75, 6), knit);
    s.position.set(0.5 * Math.sqrt(Math.max(0, 1 - (z / 0.64) ** 2)) - 0.005, 1.18, z);
    s.rotation.z = 0.0; g.add(s);
  }
  // bull neck
  const neck = part(new THREE.CylinderGeometry(0.2, 0.26, 0.28, 20), skin, { outline: INK });
  neck.position.set(0.04, 1.78, 0); g.add(neck);
  // small bald head
  const head = new THREE.Group(); head.position.set(0.07, 1.97, 0); g.add(head);
  const skull = part(new THREE.SphereGeometry(0.25, 32, 24), skin, { outline: INK });
  skull.scale.set(1.0, 1.05, 0.95); head.add(skull);
  for (const z of [-0.235, 0.235]) {
    const ear = part(new THREE.SphereGeometry(0.06, 14, 10), skin, { outline: INK_IN });
    ear.scale.set(0.6, 1, 0.5); ear.position.set(-0.01, -0.01, z); head.add(ear);
  }
  // giant nose
  const nose = part(new THREE.SphereGeometry(0.095, 20, 14), skin, { outline: INK_IN });
  nose.scale.set(1.1, 0.95, 0.9); nose.position.set(0.27, -0.02, 0); head.add(nose);
  // walrus moustache: two drooping lobes
  for (const s of [-1, 1]) {
    const lobe = part(new THREE.SphereGeometry(1, 20, 14), white, { outline: INK_IN });
    lobe.scale.set(0.07, 0.085, 0.17); lobe.position.set(0.25, -0.12, s * 0.12);
    lobe.rotation.x = s * 0.35; head.add(lobe);
  }
  // tiny dot eyes under heavy lids
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), black);
    eye.position.set(0.225, 0.06, s * 0.085); head.add(eye);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 6), black);
    lid.rotation.x = Math.PI / 2; lid.rotation.y = s * -0.15;
    lid.position.set(0.228, 0.085, s * 0.085); head.add(lid);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), blush);
    b.scale.set(0.25, 0.8, 0.8); b.position.set(0.2, -0.04, s * 0.15); head.add(b);
  }

  // ---- hands: palm + 4 curled sausage fingers + thumb. Hand-local: +x = finger direction, +y = back of hand,
  // grip centre (where a rail or handle sits inside the fist) at GRIP.
  const GRIP = new THREE.Vector3(0.16, -0.06, 0);
  function buildHand(side) {
    const h = new THREE.Group();
    const s = side === 'R' ? 1 : -1;
    const palm = part(new THREE.SphereGeometry(1, 20, 14), skin, { outline: INK });
    palm.scale.set(0.12, 0.07, 0.13); palm.position.set(0.05, 0, 0); h.add(palm);
    for (let k = 0; k < 4; k++) {
      const z = (-0.08 + k * 0.053) * s, r = 0.04 - Math.abs(k - 1.5) * 0.003;
      const k0 = new THREE.Vector3(0.14, 0.01, z), k1 = new THREE.Vector3(0.24, -0.03, z), k2 = new THREE.Vector3(0.2, -0.12, z);
      h.add(capsuleBetween(k0, k1, r, skin, INK), capsuleBetween(k1, k2, r * 0.95, skin, INK));
    }
    h.add(capsuleBetween(new THREE.Vector3(0.04, -0.03, 0.1 * s), new THREE.Vector3(0.15, -0.08, 0.12 * s), 0.045, skin, INK));
    // sleeve cuff at the wrist
    const cuff = part(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 18), sweater, { outline: INK });
    cuff.rotation.z = Math.PI / 2; cuff.position.set(-0.08, 0, 0); h.add(cuff);
    return h;
  }

  const arms = {};
  for (const side of ['L', 'R']) {
    const z = side === 'R' ? 0.6 : -0.6;
    const sh = new THREE.Vector3(0.02, 1.6, z);
    const upper = part(new THREE.CapsuleGeometry(0.15, 1, 6, 14), sweater, { outline: INK });
    const hand = buildHand(side);
    g.add(upper, hand);
    arms[side] = { sh, upper, hand };
  }

  // ---- oil can, gripped by its D-handle in the right fist. canRoot axis (its y) = hand-local z.
  const brass = toon('#B9862E'), brassDark = toon('#7A5A22');
  const canRoot = new THREE.Group(); canRoot.position.set(0.17, -0.22, 0); canRoot.rotation.x = Math.PI / 2;
  const body = part(new THREE.CylinderGeometry(0.075, 0.09, 0.17, 24), brass, { outline: INK_IN });
  const shoulder = part(new THREE.CylinderGeometry(0.03, 0.075, 0.05, 24), brass, { outline: INK_IN }); shoulder.position.y = 0.11;
  const spout = part(new THREE.CylinderGeometry(0.008, 0.02, 0.24, 10), brass, { outline: INK_IN });
  spout.position.set(0, 0.17, 0.09); spout.rotation.x = 0.85;
  const spoutTip = new THREE.Object3D(); spoutTip.position.set(0, 0.12, 0); spout.add(spoutTip);
  const bar = part(new THREE.CylinderGeometry(0.016, 0.016, 0.15, 10), brassDark, { outline: INK_IN }); bar.position.set(-0.01, 0, -0.16);
  for (const y of [-0.06, 0.06]) { const c = part(new THREE.BoxGeometry(0.02, 0.02, 0.08), brassDark, { outline: INK_IN }); c.position.set(-0.005, y, -0.12); canRoot.add(c); }
  canRoot.add(body, shoulder, spout, bar);
  canRoot.visible = false;
  arms.R.hand.add(canRoot);
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), toon('#3A2A12'));
  drop.scale.set(1, 1.5, 1); drop.visible = false;
  g.add(drop);

  // wrist targets (keeper-local) and hand orientations
  const qRail = new THREE.Quaternion(); // fingers forward over the rail, back of hand up
  const qCan = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(
    new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0))); // fist vertical, knuckles to camera, can out to his right
  const RAIL = new THREE.Vector3(0.72, 1.05, 0);
  const POSES = {
    rail: { L: RAIL.clone().setZ(-0.46).sub(GRIP), R: RAIL.clone().setZ(0.46).sub(GRIP) },
    can:  { L: RAIL.clone().setZ(-0.46).sub(GRIP), R: new THREE.Vector3(0.42, 1.92, 0.52) },
  };
  const tipAxis = new THREE.Vector3(1, 0, 0);

  // t-driven update. canBlend: 0 = rail, 1 = can pose
  g.userData.update = (t, { canBlend = 0, tipStart = 8.6, tipEnd = 9.3, dropStart = 9.4 } = {}) => {
    for (const side of ['L', 'R']) {
      const a = arms[side];
      const h = POSES.rail[side].clone().lerp(POSES.can[side], canBlend);
      const sh = a.sh.clone(); sh.y += Math.sin(t * 2.1) * 0.01;
      const wrist = h.clone().add(new THREE.Vector3(-0.1, 0, 0).applyQuaternion(side === 'R' ? qRail.clone().slerp(qCan, canBlend) : qRail));
      const len = sh.distanceTo(wrist);
      a.upper.geometry.dispose();
      a.upper.geometry = new THREE.CapsuleGeometry(0.15, Math.max(0.01, len - 0.1), 6, 14);
      a.upper.children[0].geometry = a.upper.geometry;
      placeBetween(a.upper, sh, wrist);
      a.hand.position.copy(h);
      if (side === 'R') {
        const tip = smooth(tipStart, tipEnd, t);
        const q = qRail.clone().slerp(qCan, canBlend);
        a.hand.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(tipAxis, tip * 2.3).multiply(q));
        a.hand.position.y += tip * 0.04;
      } else a.hand.quaternion.copy(qRail);
    }
    torso.position.y = 1.2 + Math.sin(t * 2.1) * 0.006;
    canRoot.visible = canBlend > 0.01;
    const dt = t - dropStart;
    if (canRoot.visible && dt > 0 && dt < 0.9) {
      g.updateMatrixWorld(true);
      const tipW = spoutTip.getWorldPosition(new THREE.Vector3());
      drop.position.copy(g.worldToLocal(tipW));
      drop.position.y -= 0.5 * 9.8 * Math.max(0, dt - 0.25) ** 2;
      drop.scale.y = dt < 0.25 ? 1 + dt * 4 : 1.6;
      drop.visible = true;
    } else drop.visible = false;
  };
  g.userData.headWorld = () => head.getWorldPosition(new THREE.Vector3());
  return g;
}
