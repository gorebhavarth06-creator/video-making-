import * as THREE from 'three';
import { mulberry32 } from '../prng.js';
import { createPaintedMaterial } from '../materials/painted.js';
import {
  createBevelBoxMesh,
  createSignMesh,
  createAnimatedScreen,
  registerHeroProp,
  createDeskChair,
  createCoffeeMug,
  createPipeRun,
  createVentGrille,
  disposeObjectTree
} from './propHelpers.js';

export function buildControlRoom(setOpts = {}, seed = 4004) {
  const rng = mulberry32(seed);
  const group = new THREE.Group();
  group.name = 'set_controlRoom';

  const heroProps = [];
  const screenMeshes = [];
  const foregroundWipers = [];
  const screenUpdaters = [];

  // Dark tech floor & metal-panel walls
  const floorMat = createPaintedMaterial({
    color: '#1b273b',
    pattern: 'tile-grid',
    patternColor: '#0e1624',
    size: 1024,
    repeat: [4, 4],
    roughness: 0.35,
    metalness: 0.18,
    normalMap: true,
    dabs: 750,
    seed: seed + 1
  });
  const floor = createBevelBoxMesh(12, 0.24, 12, floorMat, 0.02);
  floor.position.set(0, -0.12, 0);
  group.add(floor);

  const wallMat = createPaintedMaterial({
    color: '#1f2b42',
    pattern: 'metal-panels',
    patternColor: '#121927',
    size: 1024,
    repeat: [2, 1],
    roughness: 0.62,
    metalness: 0.25,
    dabs: 700,
    seed: seed + 2
  });
  const backWall = createBevelBoxMesh(12, 6.0, 0.34, wallMat, 0.03);
  backWall.position.set(0, 3.0, -3.5);
  const leftWall = createBevelBoxMesh(0.34, 6.0, 12, wallMat, 0.03);
  leftWall.position.set(-4.5, 3.0, 0);
  const rightWall = createBevelBoxMesh(0.34, 6.0, 12, wallMat, 0.03);
  rightWall.position.set(4.5, 3.0, 0);
  const ceiling = createBevelBoxMesh(12, 0.3, 12, wallMat, 0.02);
  ceiling.position.set(0, 5.9, 0);
  group.add(backWall, leftWall, rightWall, ceiling);

  // Glowing floor telemetry rings
  const ringMatCyan = new THREE.MeshBasicMaterial({ color: 0x00d8ff, transparent: true, opacity: 0.72, toneMapped: false });
  const ringMatAmber = new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.75, toneMapped: false });
  for (let r = 0; r < 3; r++) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.42 + r * 0.38, 0.46 + r * 0.38, 32), r % 2 === 0 ? ringMatCyan : ringMatAmber);
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.set(0, 0.015, -0.35);
    group.add(ring);
  }

  // Primary center monitor (screenMeshes[0] for screenReveal) + thermal + CCTV monitors
  const mainScreen = createAnimatedScreen({
    width: 1.95,
    height: 1.15,
    mode: 'thermal',
    title: 'CAM 12 ●REC',
    accent: '#00d8ff',
    bg: '#081322',
    seed: seed + 10,
    emissiveIntensity: 1.45
  });
  mainScreen.group.position.set(0, 2.35, -3.26);
  group.add(mainScreen.group);
  screenMeshes.push(mainScreen.mesh);
  screenUpdaters.push(mainScreen.update);

  const leftScreen = createAnimatedScreen({
    width: 1.05,
    height: 0.72,
    mode: 'cctv',
    title: 'VAULT CAM 04',
    accent: '#39e5ff',
    bg: '#07111e',
    seed: seed + 11
  });
  leftScreen.group.position.set(-1.75, 2.35, -3.12);
  leftScreen.group.rotation.y = 0.22;
  group.add(leftScreen.group);
  screenMeshes.push(leftScreen.mesh);
  screenUpdaters.push(leftScreen.update);

  const rightScreen = createAnimatedScreen({
    width: 1.05,
    height: 0.72,
    mode: 'waveform',
    title: 'VENT THERMAL',
    accent: '#ff5252',
    bg: '#160b14',
    seed: seed + 12
  });
  rightScreen.group.position.set(1.75, 2.35, -3.12);
  rightScreen.group.rotation.y = -0.22;
  group.add(rightScreen.group);
  screenMeshes.push(rightScreen.mesh);
  screenUpdaters.push(rightScreen.update);

  // Readable signage above screens
  const camSign = createSignMesh({
    text: 'CAM 12 ●REC',
    subtext: 'HARBOR SECURITY GRID',
    width: 1.85,
    height: 0.42,
    bgColor: '#131d2e',
    textColor: '#ffffff',
    borderColor: '#39e5ff',
    accentColor: '#ff3344',
    seed: seed + 13,
    emissive: true,
    emissiveIntensity: 0.65
  });
  camSign.position.set(0, 3.45, -3.26);
  group.add(camSign);

  // Curved multi-section console desk
  const consoleMat = createPaintedMaterial({
    color: '#2c374b',
    pattern: 'metal-panels',
    roughness: 0.42,
    metalness: 0.35,
    seed: seed + 20,
    dabs: 450
  });
  const topMat = createPaintedMaterial({ color: '#455166', roughness: 0.36, metalness: 0.25, seed: seed + 21, dabs: 350 });

  for (let c = -1; c <= 1; c++) {
    const seg = new THREE.Group();
    const base = createBevelBoxMesh(1.32, 0.78, 0.72, consoleMat, 0.04);
    base.position.y = 0.39;
    const top = createBevelBoxMesh(1.38, 0.08, 0.80, topMat, 0.05);
    top.position.y = 0.82;
    seg.add(base, top);
    seg.position.set(c * 1.32, 0, -1.75 + Math.abs(c) * 0.24);
    seg.rotation.y = -c * 0.22;
    group.add(seg);
  }

  // Hero control console button/lever unit
  const heroConsoleUnit = new THREE.Group();
  heroConsoleUnit.name = 'hero_control_unit';
  heroConsoleUnit.position.set(0, 0.86, -1.68);
  const deck = createBevelBoxMesh(0.75, 0.08, 0.42, consoleMat, 0.05);
  const ledRed = new THREE.Mesh(
    new THREE.SphereGeometry(0.04, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xff2233, emissive: 0xff2233, emissiveIntensity: 1.8 })
  );
  ledRed.position.set(-0.20, 0.06, 0.04);
  const ledCyan = new THREE.Mesh(
    new THREE.SphereGeometry(0.04, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0x00d8ff, emissive: 0x00d8ff, emissiveIntensity: 1.8 })
  );
  ledCyan.position.set(0.20, 0.06, 0.04);
  const lever = createBevelBoxMesh(0.04, 0.16, 0.04, topMat, 0.05);
  lever.position.set(0, 0.10, 0);
  lever.rotation.x = 0.3;
  heroConsoleUnit.add(deck, ledRed, ledCyan, lever);
  group.add(heroConsoleUnit);
  registerHeroProp(heroProps, heroConsoleUnit);

  // Blinking telemetry LED strip on console front
  const leds = [];
  for (let i = 0; i < 8; i++) {
    const ledMat = new THREE.MeshStandardMaterial({
      color: i % 2 === 0 ? 0x00e5ff : 0xff3b4e,
      emissive: i % 2 === 0 ? 0x00e5ff : 0xff3b4e,
      emissiveIntensity: 1.6
    });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), ledMat);
    led.position.set(-1.4 + i * 0.40, 0.87, -1.52);
    group.add(led);
    leds.push(led);
  }

  // Chairs, mugs, server racks, cables, vents (25+ props)
  for (let i = 0; i < 3; i++) {
    const ch = createDeskChair(seed + 30 + i, '#273854');
    ch.position.set(-1.1 + i * 1.1, 0, -0.75 + (i % 2) * 0.18);
    ch.rotation.y = Math.PI + (rng() - 0.5) * 0.3;
    group.add(ch);
  }

  for (let m = 0; m < 2; m++) {
    const mug = createCoffeeMug(seed + 40 + m, m === 0 ? '#f5c518' : '#2fb5a6');
    mug.position.set(-0.9 + m * 1.8, 0.86, -1.55);
    group.add(mug);
  }

  // Side server racks
  for (let s = 0; s < 4; s++) {
    const rack = createBevelBoxMesh(0.75, 2.35, 0.65, consoleMat, 0.04);
    rack.position.set(s < 2 ? -3.95 : 3.95, 1.175, -2.1 + (s % 2) * 1.3);
    group.add(rack);
  }

  // Overhead cable tray & wall pipes
  group.add(createPipeRun([[-3.8, 3.85, -3.15], [3.8, 3.85, -3.15]], 0.06, { color: '#2b3648', seed: seed + 50 }));
  group.add(createPipeRun([[-1.8, 0.06, -1.5], [-0.5, 0.06, -0.8], [1.6, 0.06, -1.4]], 0.035, { color: '#1b222e', seed: seed + 51 }));
  group.add(createPipeRun([[-4.2, 4.4, -2.8], [4.2, 4.4, -2.8]], 0.045, { color: '#00a8cc', seed: seed + 52 }));

  const vent = createVentGrille(0.7, 0.38, seed + 55);
  vent.position.set(-4.30, 3.8, -0.5);
  vent.rotation.y = Math.PI * 0.5;
  group.add(vent);

  // Foreground wiper: control pillar
  const wiperPillar = createBevelBoxMesh(0.38, 5.8, 0.38, consoleMat, 0.04);
  wiperPillar.position.set(2.4, 2.9, 1.9);
  group.add(wiperPillar);
  foregroundWipers.push(wiperPillar);

  const update = (localTime, frameIndex, shotState) => {
    for (const u of screenUpdaters) u(localTime, frameIndex, shotState);
    for (let i = 0; i < leds.length; i++) {
      const pulse = Math.sin(localTime * 6.0 + i * 1.1) > 0 ? 1.8 : 0.25;
      leds[i].material.emissiveIntensity = pulse;
    }
    ledRed.material.emissiveIntensity = Math.sin(localTime * 8.0) > 0 ? 2.1 : 0.4;
    ledCyan.material.emissiveIntensity = 1.4 + Math.cos(localTime * 4.0) * 0.5;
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
