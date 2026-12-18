import * as THREE from 'three';
import { mulberry32 } from '../prng.js';
import { createPaintedMaterial } from '../materials/painted.js';
import {
  createBevelBoxMesh,
  createSignMesh,
  registerHeroProp,
  createWarningStripe,
  disposeObjectTree
} from './propHelpers.js';

function createBareTree(seed, height = 3.8) {
  const rng = mulberry32(seed);
  const g = new THREE.Group();
  const barkMat = createPaintedMaterial({ color: '#5b4638', pattern: 'wood-planks', roughness: 0.85, dabs: 350, seed });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, height * 0.55, 10), barkMat);
  trunk.position.y = height * 0.275;
  trunk.castShadow = true;
  g.add(trunk);

  for (let b = 0; b < 5; b++) {
    const ang = (b / 5) * Math.PI * 2 + rng() * 0.5;
    const len = height * (0.35 + rng() * 0.18);
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.055, len, 8), barkMat);
    branch.position.set(Math.cos(ang) * len * 0.28, height * 0.52 + len * 0.35, Math.sin(ang) * len * 0.28);
    branch.rotation.z = -Math.cos(ang) * 0.55;
    branch.rotation.x = Math.sin(ang) * 0.55;
    branch.castShadow = true;
    g.add(branch);

    for (let t = 0; t < 2; t++) {
      const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.022, len * 0.55, 6), barkMat);
      twig.position.set(
        branch.position.x + Math.cos(ang + (t - 0.5)) * 0.22,
        branch.position.y + len * 0.28,
        branch.position.z + Math.sin(ang + (t - 0.5)) * 0.22
      );
      twig.rotation.z = branch.rotation.z + (t === 0 ? 0.35 : -0.35);
      g.add(twig);
    }
  }
  return g;
}

export function buildStreetExterior(setOpts = {}, seed = 7007) {
  const rng = mulberry32(seed);
  const group = new THREE.Group();
  group.name = 'set_streetExterior';

  const heroProps = [];
  const screenMeshes = [];
  const foregroundWipers = [];

  // Painted sky dome / backdrop
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(48, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0xaed4ef, side: THREE.BackSide })
  );
  group.add(skyDome);

  // Sidewalk & curb (painted concrete)
  const sidewalkMat = createPaintedMaterial({
    color: '#dad4c6',
    pattern: 'tile-grid',
    patternColor: '#b5aea0',
    size: 2048,
    repeat: [4, 4],
    roughness: 0.78,
    normalMap: true,
    dabs: 900,
    cracks: 4,
    seed: seed + 1
  });
  const sidewalk = createBevelBoxMesh(18, 0.26, 7.5, sidewalkMat, 0.02);
  sidewalk.position.set(0, -0.13, -0.2);
  group.add(sidewalk);

  const curb = createBevelBoxMesh(18, 0.20, 0.28, createPaintedMaterial({
    color: '#8e9296',
    roughness: 0.72,
    dabs: 350,
    seed: seed + 2
  }), 0.04);
  curb.position.set(0, -0.05, 3.6);
  group.add(curb);

  const roadMat = createPaintedMaterial({
    color: '#3c434d',
    roughness: 0.85,
    dabs: 700,
    cracks: 5,
    seed: seed + 3
  });
  const road = createBevelBoxMesh(24, 0.2, 8, roadMat, 0.02);
  road.position.set(0, -0.24, 7.5);
  group.add(road);

  // Museum exterior facade (brick + stone trim, NO outlines)
  const brickMat = createPaintedMaterial({
    color: '#a85a48',
    pattern: 'brick',
    patternColor: '#7a453a',
    size: 1024,
    repeat: [2, 2],
    roughness: 0.78,
    normalMap: true,
    dabs: 850,
    seed: seed + 4
  });
  const stoneMat = createPaintedMaterial({
    color: '#e0d6c2',
    pattern: 'cinder-block',
    roughness: 0.72,
    dabs: 650,
    seed: seed + 5
  });
  const facadeMain = createBevelBoxMesh(7.6, 5.4, 2.2, stoneMat, 0.03);
  facadeMain.position.set(-1.4, 2.7, -3.2);
  const facadeBrick = createBevelBoxMesh(6.2, 5.8, 2.4, brickMat, 0.03);
  facadeBrick.position.set(5.6, 2.9, -3.4);
  group.add(facadeMain, facadeBrick);

  const warn = createWarningStripe(4.2, 0.14, seed + 6);
  warn.position.set(-1.4, 0.52, -2.08);
  group.add(warn);

  // Exterior HARBOR HALL sign
  const exteriorSign = createSignMesh({
    text: 'HARBOR HALL',
    subtext: 'MUSEUM & VAULT',
    width: 2.35,
    height: 0.58,
    bgColor: '#f5ecd7',
    accentColor: '#2d5c6e',
    seed: seed + 10
  });
  exteriorSign.position.set(-1.3, 4.15, -2.05);
  group.add(exteriorSign);

  // Hero barred steel shutters / security gate (rattled by Pip in ending!)
  const gateGroup = new THREE.Group();
  gateGroup.name = 'hero_barred_gate';
  gateGroup.position.set(-1.35, 0, -1.92);
  const ironMat = createPaintedMaterial({
    color: '#343c47',
    pattern: 'metal-panels',
    roughness: 0.42,
    metalness: 0.58,
    dabs: 350,
    seed: seed + 12
  });
  const gateFrameTop = createBevelBoxMesh(2.2, 0.18, 0.16, ironMat, 0.05);
  gateFrameTop.position.y = 2.65;
  const gateFrameBot = createBevelBoxMesh(2.2, 0.18, 0.16, ironMat, 0.05);
  gateFrameBot.position.y = 0.09;
  gateGroup.add(gateFrameTop, gateFrameBot);

  for (let b = 0; b < 9; b++) {
    const bx = -0.96 + b * 0.24;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.65, 10), ironMat);
    bar.position.set(bx, 1.35, 0);
    bar.castShadow = true;
    gateGroup.add(bar);
  }
  const lockBox = createBevelBoxMesh(0.24, 0.30, 0.14, createPaintedMaterial({ color: '#d4a342', roughness: 0.32, metalness: 0.7, dabs: 300, seed: seed + 13 }), 0.05);
  lockBox.position.set(0.85, 1.25, 0.08);
  gateGroup.add(lockBox);

  group.add(gateGroup);
  registerHeroProp(heroProps, gateGroup);

  // Sidewalk props: bollards, street lamps, bare autumn trees, crates (25+ props)
  const bollardMat = createPaintedMaterial({ color: '#e6b828', roughness: 0.45, dabs: 300, seed: seed + 20 });
  for (let b = 0; b < 4; b++) {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.10, 0.88, 12), bollardMat);
    bollard.position.set(-3.4 + b * 2.2, 0.44, 2.9);
    bollard.castShadow = true;
    group.add(bollard);
  }

  for (let l = 0; l < 2; l++) {
    const lamp = new THREE.Group();
    const lx = l === 0 ? -4.2 : 3.2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.6, 10), ironMat);
    post.position.y = 1.8;
    const arm = createBevelBoxMesh(0.55, 0.07, 0.07, ironMat, 0.05);
    arm.position.set(0.24, 3.55, 0);
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xfff3d4, emissive: 0xffd584, emissiveIntensity: 1.2 })
    );
    globe.position.set(0.46, 3.38, 0);
    lamp.add(post, arm, globe);
    lamp.position.set(lx, 0, 2.5);
    group.add(lamp);
  }

  for (let t = 0; t < 3; t++) {
    const tree = createBareTree(seed + 30 + t, 3.6 + (t % 2) * 0.6);
    tree.position.set(-4.8 + t * 4.9, 0, 1.4 - (t % 2) * 1.1);
    group.add(tree);
  }

  // Distant city building silhouettes & spire
  const cityMat = createPaintedMaterial({ color: '#7b8898', roughness: 0.85, dabs: 400, seed: seed + 40 });
  for (let c = 0; c < 6; c++) {
    const bh = 3.5 + rng() * 4.0;
    const bldg = createBevelBoxMesh(2.4, bh, 2.2, cityMat, 0.03);
    bldg.position.set(-10 + c * 4.1, bh * 0.5, -11.5);
    group.add(bldg);
  }
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.75, 4.2, 8), createPaintedMaterial({ color: '#f2ece1', dabs: 300, seed: seed + 41 }));
  spire.position.set(6.5, 6.2, -11.5);
  group.add(spire);

  // Deterministic falling & settled autumn leaves (18 leaves)
  const leaves = [];
  const leafPalette = [0xd96b27, 0xe6a82e, 0xb8432a, 0x6ea844];
  for (let i = 0; i < 18; i++) {
    const lMat = new THREE.MeshStandardMaterial({ color: leafPalette[i % leafPalette.length], roughness: 0.7, side: THREE.DoubleSide });
    const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.08), lMat);
    const startPos = new THREE.Vector3(-4.0 + rng() * 8.0, 0.03 + (i % 9) * 0.45, -1.2 + rng() * 4.2);
    leaf.position.copy(startPos);
    leaf.rotation.set(-Math.PI * 0.5, rng() * Math.PI, rng() * Math.PI);
    leaf.userData = {
      startPos,
      falling: i >= 8,
      speed: 0.45 + rng() * 0.35,
      phase: rng() * Math.PI * 2
    };
    group.add(leaf);
    leaves.push(leaf);
  }

  // Foreground wiper: curb post
  const wiperPost = createBevelBoxMesh(0.26, 3.8, 0.26, ironMat, 0.04);
  wiperPost.position.set(2.5, 1.9, 2.8);
  group.add(wiperPost);
  foregroundWipers.push(wiperPost);

  const update = (localTime) => {
    for (let i = 0; i < leaves.length; i++) {
      const lf = leaves[i];
      if (!lf.userData.falling) continue;
      const cycle = (lf.userData.startPos.y + 3.5 - localTime * lf.userData.speed) % 3.6;
      lf.position.y = 0.05 + (cycle < 0 ? cycle + 3.6 : cycle);
      lf.position.x = lf.userData.startPos.x + Math.sin(localTime * 1.8 + lf.userData.phase) * 0.35;
      lf.rotation.x = localTime * 2.1 + lf.userData.phase;
      lf.rotation.z = Math.cos(localTime * 1.5 + lf.userData.phase) * 0.6;
    }
  };

  return {
    group,
    heroProps,
    screenMeshes,
    foregroundWipers,
    update,
    dispose: () => disposeObjectTree(group)
  };
}
