import * as THREE from 'three';
import { mulberry32 } from '../prng.js';
import { clamp, easeOutBack } from '../easing.js';
import { createPaintedMaterial } from '../materials/painted.js';
import {
  makeRoundedBox,
  createBevelBoxMesh,
  createSignMesh,
  createAnimatedScreen,
  registerHeroProp,
  createPipeRun,
  createVelvetRopePost,
  createVelvetRopeSpan,
  createWallPoster,
  createVentGrille,
  createWarningStripe,
  disposeObjectTree
} from './propHelpers.js';

export function buildVaultHall(setOpts = {}, seed = 1001) {
  const rng = mulberry32(seed);
  const group = new THREE.Group();
  group.name = 'set_vaultHall';

  const heroProps = [];
  const screenMeshes = [];
  const foregroundWipers = [];
  const screenUpdaters = [];

  const mode = setOpts.mode || 'pedestal';
  const rubyPresent = setOpts.rubyPresent !== false;

  // Architecture (NEVER outlined)
  const floorMat = createPaintedMaterial({
    color: '#d4cab8',
    pattern: 'tile-grid',
    patternColor: '#8d8578',
    size: 2048,
    repeat: [3, 3],
    roughness: 0.26,
    metalness: 0.08,
    normalMap: true,
    normalScale: 0.25,
    dabs: 900,
    seed: seed + 1
  });
  const floor = createBevelBoxMesh(12, 0.24, 12, floorMat, 0.02);
  floor.position.set(0, -0.12, 0);
  group.add(floor);

  const wallMat = createPaintedMaterial({
    color: '#25324a',
    pattern: 'metal-panels',
    patternColor: '#192233',
    size: 1024,
    repeat: [2, 1],
    roughness: 0.65,
    metalness: 0.22,
    normalMap: true,
    dabs: 700,
    seed: seed + 2
  });
  const backWall = createBevelBoxMesh(12, 6.2, 0.35, wallMat, 0.03);
  backWall.position.set(0, 3.0, -3.6);
  const leftWall = createBevelBoxMesh(0.35, 6.2, 12, wallMat, 0.03);
  leftWall.position.set(-4.6, 3.0, 0);
  const rightWall = createBevelBoxMesh(0.35, 6.2, 12, wallMat, 0.03);
  rightWall.position.set(4.6, 3.0, 0);
  const ceiling = createBevelBoxMesh(12, 0.3, 12, wallMat, 0.02);
  ceiling.position.set(0, 6.0, 0);
  group.add(backWall, leftWall, rightWall, ceiling);

  // Trim & warning stripes
  const goldTrimMat = createPaintedMaterial({
    color: '#c99b3b',
    roughness: 0.32,
    metalness: 0.68,
    dabs: 350,
    seed: seed + 3
  });
  const steelMat = createPaintedMaterial({
    color: '#7d8794',
    pattern: 'metal-panels',
    roughness: 0.34,
    metalness: 0.65,
    dabs: 400,
    seed: seed + 4
  });

  // Giant circular vault door on back wall (chunky props)
  const vaultDoor = new THREE.Group();
  vaultDoor.position.set(0, 2.25, -3.32);
  const doorRing = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.22, 32), steelMat);
  doorRing.rotation.x = Math.PI * 0.5;
  doorRing.castShadow = true;
  vaultDoor.add(doorRing);

  const doorInner = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, 0.26, 28), goldTrimMat);
  doorInner.rotation.x = Math.PI * 0.5;
  vaultDoor.add(doorInner);

  for (let b = 0; b < 14; b++) {
    const ang = (b / 14) * Math.PI * 2;
    const bolt = createBevelBoxMesh(0.14, 0.28, 0.14, steelMat, 0.05);
    bolt.position.set(Math.cos(ang) * 1.62, Math.sin(ang) * 1.62, 0.06);
    bolt.rotation.z = ang - Math.PI * 0.5;
    vaultDoor.add(bolt);
  }
  const wheelHub = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.05, 10, 24), steelMat);
  wheelHub.position.z = 0.18;
  vaultDoor.add(wheelHub);
  group.add(vaultDoor);

  // Warning stripes along skirting
  const stripeBack = createWarningStripe(8.8, 0.16, seed + 5);
  stripeBack.position.set(0, 0.08, -3.40);
  const stripeLeft = createWarningStripe(8.0, 0.16, seed + 6);
  stripeLeft.rotation.y = Math.PI * 0.5;
  stripeLeft.position.set(-4.40, 0.08, 0);
  const stripeRight = createWarningStripe(8.0, 0.16, seed + 7);
  stripeRight.rotation.y = -Math.PI * 0.5;
  stripeRight.position.set(4.40, 0.08, 0);
  group.add(stripeBack, stripeLeft, stripeRight);

  // Readable Canvas2D signage
  const headerSign = createSignMesh({
    text: 'HARBOR HALL VAULTS',
    subtext: 'PRESSURE LOCK SECTOR',
    width: 2.3,
    height: 0.52,
    bgColor: '#f3e7cb',
    accentColor: '#c99b3b',
    seed: seed + 10,
    emissive: true,
    emissiveIntensity: 0.28
  });
  headerSign.position.set(0, 4.35, -3.38);
  group.add(headerSign);

  const ruleSign = createSignMesh({
    text: 'DO NOT RE-WEIGHT',
    subtext: 'THERMAL SEAL ACTIVE',
    width: 1.35,
    height: 0.44,
    bgColor: '#f4e8d2',
    accentColor: '#d9342b',
    seed: seed + 11
  });
  ruleSign.position.set(-2.55, 2.25, -3.38);
  group.add(ruleSign);

  // Animated vault telemetry monitor
  const wallScreen = createAnimatedScreen({
    width: 1.15,
    height: 0.70,
    mode: 'telemetry',
    title: 'PLINTH LOAD',
    accent: '#ffd84a',
    bg: '#0e1622',
    seed: seed + 12
  });
  wallScreen.group.position.set(2.55, 2.25, -3.36);
  group.add(wallScreen.group);
  screenMeshes.push(wallScreen.mesh);
  screenUpdaters.push(wallScreen.update);

  // Hero Central Pedestal (supports mode === 'exploded')
  const heroPlinth = new THREE.Group();
  heroPlinth.name = 'hero_vault_plinth';
  heroPlinth.position.set(0, 0, -0.35);

  const plinthBaseMat = createPaintedMaterial({
    color: '#4e5563',
    pattern: 'metal-panels',
    roughness: 0.42,
    metalness: 0.35,
    dabs: 450,
    seed: seed + 20
  });
  const plinthCasing = createBevelBoxMesh(0.74, 0.88, 0.74, plinthBaseMat, 0.04);
  plinthCasing.position.y = 0.44;
  heroPlinth.add(plinthCasing);

  const plinthCollar = createBevelBoxMesh(0.84, 0.12, 0.84, goldTrimMat, 0.05);
  plinthCollar.position.y = 0.92;
  heroPlinth.add(plinthCollar);

  // Internal exploded parts: copper pipe, coiled spring, chilled mercury bulb switch
  const copperMat = createPaintedMaterial({
    color: '#c96f3b',
    roughness: 0.32,
    metalness: 0.74,
    dabs: 320,
    seed: seed + 21
  });
  const copperPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.72, 16), copperMat);
  copperPipe.position.y = 0.36;
  copperPipe.castShadow = true;
  heroPlinth.add(copperPipe);

  const spring = new THREE.Mesh(
    new THREE.TorusKnotGeometry(0.09, 0.018, 42, 8, 2, 5),
    steelMat
  );
  spring.position.y = 0.56;
  heroPlinth.add(spring);

  const mercurySwitch = new THREE.Group();
  mercurySwitch.position.y = 0.74;
  const glassBulb = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.07, 0.14, 6, 12),
    new THREE.MeshStandardMaterial({
      color: 0xbfefff,
      emissive: 0x3ad5ff,
      emissiveIntensity: 0.85,
      roughness: 0.15,
      metalness: 0.1,
      transparent: true,
      opacity: 0.78
    })
  );
  glassBulb.rotation.z = Math.PI * 0.5;
  const mercuryDrop = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xd8e2ec, metalness: 0.95, roughness: 0.1 })
  );
  mercuryDrop.position.x = -0.04;
  mercurySwitch.add(glassBulb, mercuryDrop);
  heroPlinth.add(mercurySwitch);

  // Glass display case hood
  const hoodMat = new THREE.MeshStandardMaterial({
    color: 0xdaf2ff,
    roughness: 0.1,
    metalness: 0.05,
    transparent: true,
    opacity: 0.28
  });
  const glassHood = createBevelBoxMesh(0.56, 0.48, 0.56, hoodMat, 0.04);
  glassHood.position.y = 1.22;
  glassHood.userData.noOutline = true;
  heroPlinth.add(glassHood);

  // Ruby hero gem
  const rubyGroup = new THREE.Group();
  rubyGroup.position.y = 1.14;
  const rubyMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 0),
    new THREE.MeshStandardMaterial({
      color: 0xe61c34,
      emissive: 0xff1e38,
      emissiveIntensity: 1.4,
      roughness: 0.14,
      metalness: 0.15
    })
  );
  rubyMesh.castShadow = true;
  rubyGroup.add(rubyMesh);
  rubyGroup.visible = rubyPresent;
  heroPlinth.add(rubyGroup);

  group.add(heroPlinth);
  registerHeroProp(heroProps, heroPlinth, { scale: 0.02, opacity: 0.75 });

  // Velvet rope stanchions (8 props)
  const postCoords = [
    [-1.25, 0, 0.55],
    [1.25, 0, 0.55],
    [1.25, 0, -1.25],
    [-1.25, 0, -1.25]
  ];
  for (let i = 0; i < postCoords.length; i++) {
    const p = postCoords[i];
    const { group: post } = createVelvetRopePost(seed + 30 + i);
    post.position.set(p[0], p[1], p[2]);
    group.add(post);

    const next = postCoords[(i + 1) % postCoords.length];
    const rope = createVelvetRopeSpan([p[0], 0.82, p[2]], [next[0], 0.82, next[2]], '#9e1c28', seed + 40 + i);
    group.add(rope);
  }

  // Side display pedestals, gold bullion stacks, pipes, vents, posters (25+ props)
  const sidePedOffsets = [-2.9, 2.9];
  for (let s = 0; s < sidePedOffsets.length; s++) {
    const sx = sidePedOffsets[s];
    for (let j = 0; j < 2; j++) {
      const sz = -1.7 + j * 1.9;
      const ped = createBevelBoxMesh(0.62, 0.82, 0.62, plinthBaseMat, 0.04);
      ped.position.set(sx, 0.41, sz);
      group.add(ped);

      const bar = createBevelBoxMesh(0.32, 0.14, 0.18, goldTrimMat, 0.05);
      bar.position.set(sx, 0.89, sz);
      bar.rotation.y = (rng() - 0.5) * 0.4;
      group.add(bar);

      const caseGlass = createBevelBoxMesh(0.48, 0.36, 0.48, hoodMat, 0.04);
      caseGlass.position.set(sx, 1.00, sz);
      group.add(caseGlass);
    }
  }

  // Wall pipes & vents
  for (let p = 0; p < 4; p++) {
    const py = 4.65 - p * 0.28;
    const pipe = createPipeRun([[-4.35, py, -3.2], [4.35, py, -3.2]], 0.055, {
      color: p % 2 === 0 ? '#5c6672' : '#c96f3b',
      seed: seed + 50 + p
    });
    group.add(pipe);
  }

  for (let v = 0; v < 4; v++) {
    const vent = createVentGrille(0.58, 0.34, seed + 60 + v);
    vent.position.set(v < 2 ? -4.40 : 4.40, 3.6 - (v % 2) * 2.2, -1.8 + (v % 2) * 2.0);
    vent.rotation.y = v < 2 ? Math.PI * 0.5 : -Math.PI * 0.5;
    group.add(vent);
  }

  // Posters on side walls
  const posterSpecs = [
    { x: -4.38, z: -0.4, rot: Math.PI * 0.5, title: 'WEIGHT LOCK', subtext: '0.1 OZ SENSITIVITY' },
    { x: 4.38, z: -0.4, rot: -Math.PI * 0.5, title: 'VAULT CODE', subtext: 'SECTOR B-04' }
  ];
  for (let i = 0; i < posterSpecs.length; i++) {
    const ps = posterSpecs[i];
    const poster = createWallPoster({
      title: ps.title,
      subtext: ps.subtext,
      accent: i === 0 ? '#d9342b' : '#2f5fd0',
      seed: seed + 70 + i
    });
    poster.position.set(ps.x, 2.05, ps.z);
    poster.rotation.y = ps.rot;
    group.add(poster);
  }

  // Laser security beams
  const laserGroup = new THREE.Group();
  laserGroup.name = 'vault_lasers';
  const laserMat = new THREE.MeshBasicMaterial({
    color: 0xff2233,
    transparent: true,
    opacity: 0.72,
    toneMapped: false
  });
  const lasers = [];
  for (let l = 0; l < 5; l++) {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 6.2, 8), laserMat);
    beam.rotation.z = Math.PI * 0.5;
    beam.position.set(0, 0.55 + l * 0.42, -1.6 + (l % 3) * 0.7);
    beam.userData.noSSAO = true;
    laserGroup.add(beam);
    lasers.push(beam);
  }
  group.add(laserGroup);

  // Security bollards & floor crates
  for (let c = 0; c < 4; c++) {
    const crate = createBevelBoxMesh(0.45, 0.38, 0.45, createPaintedMaterial({
      color: c % 2 === 0 ? '#3a4b5e' : '#574636',
      pattern: 'wood-planks',
      seed: seed + 80 + c,
      dabs: 320
    }), 0.05);
    crate.position.set(c < 2 ? -3.8 : 3.8, 0.19, 1.4 + (c % 2) * 0.7);
    crate.rotation.y = rng() * 0.5;
    group.add(crate);
  }

  // Foreground wiper: rolling brass/steel vault cart
  const cart = new THREE.Group();
  cart.name = 'vault_cart_wiper';
  const cartTray = createBevelBoxMesh(0.82, 0.08, 0.50, steelMat, 0.05);
  cartTray.position.y = 1.05;
  const cartBottom = createBevelBoxMesh(0.82, 0.08, 0.50, steelMat, 0.05);
  cartBottom.position.y = 0.25;
  for (const lx of [-0.36, 0.36]) {
    for (const lz of [-0.20, 0.20]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.05, 8), steelMat);
      leg.position.set(lx, 0.525, lz);
      cart.add(leg);
    }
  }
  cart.add(cartTray, cartBottom);
  cart.position.set(2.3, 0, 1.8);
  group.add(cart);
  foregroundWipers.push(cart);

  const update = (localTime, frameIndex, shotState) => {
    for (const u of screenUpdaters) u(localTime, frameIndex, shotState);

    // Exploded view animation when mode === 'exploded'
    if (mode === 'exploded') {
      const p0 = easeOutBack(clamp(localTime / 0.55, 0, 1));
      const p1 = easeOutBack(clamp((localTime - 0.10) / 0.55, 0, 1));
      const p2 = easeOutBack(clamp((localTime - 0.20) / 0.55, 0, 1));
      const p3 = easeOutBack(clamp((localTime - 0.30) / 0.55, 0, 1));

      plinthCasing.position.y = 0.44 - p0 * 0.10;
      copperPipe.position.y = 0.36 + p0 * 0.38;
      spring.position.y = 0.56 + p1 * 0.58;
      mercurySwitch.position.y = 0.74 + p2 * 0.78;
      plinthCollar.position.y = 0.92 + p2 * 0.92;
      glassHood.position.y = 1.22 + p3 * 1.15;
      rubyGroup.position.y = 1.14 + p3 * 1.05;
    } else {
      plinthCasing.position.y = 0.44;
      copperPipe.position.y = 0.36;
      spring.position.y = 0.56;
      mercurySwitch.position.y = 0.74;
      plinthCollar.position.y = 0.92;
      glassHood.position.y = 1.22;
      rubyGroup.position.y = 1.14 + Math.sin(localTime * 2.2) * 0.02;
    }

    rubyMesh.rotation.y = localTime * 0.9;

    for (let i = 0; i < lasers.length; i++) {
      lasers[i].visible = ((frameIndex + i * 2) % 16) !== 0;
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
