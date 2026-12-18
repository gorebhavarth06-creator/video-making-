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
  createWallPoster,
  createVentGrille,
  createWarningStripe,
  createPipeRun,
  disposeObjectTree
} from './propHelpers.js';

export function buildBriefingRoom(setOpts = {}, seed = 3003) {
  const rng = mulberry32(seed);
  const group = new THREE.Group();
  group.name = 'set_briefingRoom';

  const heroProps = [];
  const screenMeshes = [];
  const foregroundWipers = [];
  const screenUpdaters = [];

  // Institutional floor & cinder-block walls (no outlines on architecture)
  const floorMat = createPaintedMaterial({
    color: '#bfc5c8',
    pattern: 'tile-grid',
    patternColor: '#7e8890',
    size: 1024,
    repeat: [3, 3],
    roughness: 0.48,
    metalness: 0.05,
    normalMap: true,
    dabs: 750,
    seed: seed + 1
  });
  const floor = createBevelBoxMesh(11, 0.24, 11, floorMat, 0.02);
  floor.position.set(0, -0.12, 0);
  group.add(floor);

  const wallMat = createPaintedMaterial({
    color: '#cad6d2',
    pattern: 'cinder-block',
    patternColor: '#8d9ca0',
    size: 1024,
    repeat: [2, 1],
    roughness: 0.78,
    dabs: 700,
    cracks: 3,
    seed: seed + 2
  });
  const backWall = createBevelBoxMesh(11, 5.6, 0.32, wallMat, 0.03);
  backWall.position.set(0, 2.8, -3.4);
  const leftWall = createBevelBoxMesh(0.32, 5.6, 11, wallMat, 0.03);
  leftWall.position.set(-4.2, 2.8, 0);
  const rightWall = createBevelBoxMesh(0.32, 5.6, 11, wallMat, 0.03);
  rightWall.position.set(4.2, 2.8, 0);
  const ceiling = createBevelBoxMesh(11, 0.3, 11, createPaintedMaterial({
    color: '#dce2e4',
    pattern: 'tile-grid',
    patternColor: '#a6b0b5',
    roughness: 0.7,
    dabs: 400,
    seed: seed + 3
  }), 0.02);
  ceiling.position.set(0, 5.5, 0);
  group.add(backWall, leftWall, rightWall, ceiling);

  // Ceiling fluorescent light panels (6 emissive panels)
  const panelMat = new THREE.MeshStandardMaterial({
    color: 0xf4f8ff,
    emissive: 0xeef4ff,
    emissiveIntensity: 1.55,
    roughness: 0.25
  });
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const panel = createBevelBoxMesh(1.3, 0.08, 0.55, panelMat, 0.05);
      panel.position.set(-2.2 + c * 2.2, 5.32, -1.8 + r * 2.2);
      group.add(panel);
    }
  }

  // Dado teal accent stripe & warning stripe
  const tealDadoMat = createPaintedMaterial({ color: '#39737a', roughness: 0.65, dabs: 400, seed: seed + 4 });
  const dadoBack = createBevelBoxMesh(8.2, 0.14, 0.06, tealDadoMat, 0.04);
  dadoBack.position.set(0, 1.15, -3.22);
  group.add(dadoBack);

  const warn = createWarningStripe(8.2, 0.14, seed + 5);
  warn.position.set(0, 0.07, -3.22);
  group.add(warn);

  // Readable signage
  const staffSign = createSignMesh({
    text: 'STAFF ONLY',
    subtext: 'SECURITY BRIEFING',
    width: 1.45,
    height: 0.46,
    bgColor: '#f5ecd5',
    accentColor: '#d9342b',
    seed: seed + 10
  });
  staffSign.position.set(-2.35, 3.35, -3.20);
  group.add(staffSign);

  // In-world corkboard / blueprint graphic wall
  const boardFrame = createBevelBoxMesh(2.45, 1.38, 0.08, createPaintedMaterial({
    color: '#6e5237',
    pattern: 'wood-planks',
    seed: seed + 11,
    dabs: 350
  }), 0.04);
  boardFrame.position.set(0.25, 2.35, -3.20);
  group.add(boardFrame);

  const corkMat = createPaintedMaterial({ color: '#b88c5e', roughness: 0.85, dabs: 500, seed: seed + 12 });
  const corkInner = createBevelBoxMesh(2.26, 1.18, 0.04, corkMat, 0.03);
  corkInner.position.set(0.25, 2.35, -3.15);
  group.add(corkInner);

  const blueprintCard = createSignMesh({
    text: 'PLINTH SCHEMATIC',
    subtext: 'VENT -> MERCURY -> LOCK',
    width: 1.15,
    height: 0.72,
    bgColor: '#193b68',
    textColor: '#ffffff',
    accentColor: '#ffd84a',
    borderColor: '#dfe9f5',
    seed: seed + 13,
    emissive: true,
    emissiveIntensity: 0.25
  });
  blueprintCard.position.set(-0.22, 2.40, -3.11);
  blueprintCard.rotation.z = 0.03;
  group.add(blueprintCard);

  const photoCard = createWallPoster({
    width: 0.72,
    height: 0.86,
    bg: '#f4ecd8',
    accent: '#d9342b',
    title: 'SHIFT 03',
    subtext: 'RULE: NO SWAP',
    seed: seed + 14
  });
  photoCard.position.set(0.85, 2.34, -3.11);
  photoCard.rotation.z = -0.05;
  group.add(photoCard);

  // Wall wall-mounted diagnostic screen
  const diagScreen = createAnimatedScreen({
    width: 1.1,
    height: 0.68,
    mode: 'waveform',
    title: 'SENSOR CHECK',
    accent: '#4de2ff',
    bg: '#0b1826',
    seed: seed + 15
  });
  diagScreen.group.position.set(2.65, 2.35, -3.18);
  group.add(diagScreen.group);
  screenMeshes.push(diagScreen.mesh);
  screenUpdaters.push(diagScreen.update);

  // Bank of lockers on left wall (5 lockers)
  const lockerMat = createPaintedMaterial({
    color: '#5a7080',
    pattern: 'metal-panels',
    roughness: 0.48,
    metalness: 0.3,
    seed: seed + 20,
    dabs: 450
  });
  for (let l = 0; l < 5; l++) {
    const locker = createBevelBoxMesh(0.55, 2.05, 0.52, lockerMat, 0.04);
    locker.position.set(-3.75, 1.025, -2.1 + l * 0.58);
    group.add(locker);

    const handle = createBevelBoxMesh(0.04, 0.14, 0.04, createPaintedMaterial({ color: '#231a17', dabs: 300, seed: seed + 21 }), 0.05);
    handle.position.set(-3.45, 1.15, -2.1 + l * 0.58);
    group.add(handle);
  }

  // Briefing desk + hero clipboard/pouch + chairs + mugs
  const woodMat = createPaintedMaterial({
    color: '#9c734b',
    pattern: 'wood-planks',
    roughness: 0.62,
    dabs: 500,
    seed: seed + 25
  });
  const desk = new THREE.Group();
  desk.position.set(0, 0, -0.5);
  const deskTop = createBevelBoxMesh(2.3, 0.10, 0.95, woodMat, 0.04);
  deskTop.position.y = 0.78;
  desk.add(deskTop);
  for (const lx of [-0.95, 0.95]) {
    for (const lz of [-0.36, 0.36]) {
      const leg = createBevelBoxMesh(0.09, 0.76, 0.09, lockerMat, 0.05);
      leg.position.set(lx, 0.38, lz);
      desk.add(leg);
    }
  }
  group.add(desk);

  // Hero clipboard prop on desk
  const clipboard = new THREE.Group();
  clipboard.name = 'hero_clipboard';
  clipboard.position.set(0.32, 0.85, -0.42);
  clipboard.rotation.y = -0.22;
  const board = createBevelBoxMesh(0.30, 0.03, 0.40, createPaintedMaterial({ color: '#8f5f35', dabs: 300, seed: seed + 26 }), 0.05);
  const paper = createBevelBoxMesh(0.24, 0.02, 0.32, createPaintedMaterial({ color: '#f7f3e8', dabs: 300, seed: seed + 27 }), 0.04);
  paper.position.y = 0.02;
  clipboard.add(board, paper);
  group.add(clipboard);
  registerHeroProp(heroProps, clipboard);

  // 3 chairs + 3 mugs + folders + clock + vents + pipes
  for (let c = 0; c < 3; c++) {
    const chair = createDeskChair(seed + 30 + c, c === 1 ? '#2f5fd0' : '#4a5568');
    chair.position.set(-0.85 + c * 0.85, 0, 0.35 + (c % 2) * 0.15);
    chair.rotation.y = Math.PI + (rng() - 0.5) * 0.4;
    group.add(chair);
  }

  for (let m = 0; m < 3; m++) {
    const mug = createCoffeeMug(seed + 40 + m, ['#d9342b', '#2fb5a6', '#f5c518'][m]);
    mug.position.set(-0.75 + m * 0.68, 0.83, -0.32 + (m % 2) * 0.12);
    group.add(mug);
  }

  // Wall clock (animated second hand)
  const clockGroup = new THREE.Group();
  clockGroup.position.set(2.45, 3.65, -3.20);
  const clockFace = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.06, 20),
    createPaintedMaterial({ color: '#f6f2e9', dabs: 300, seed: seed + 50 })
  );
  clockFace.rotation.x = Math.PI * 0.5;
  const clockHand = createBevelBoxMesh(0.03, 0.20, 0.03, createPaintedMaterial({ color: '#d9342b', dabs: 300, seed: seed + 51 }), 0.05);
  clockHand.position.set(0, 0.06, 0.04);
  clockGroup.add(clockFace, clockHand);
  group.add(clockGroup);

  // Overhead pipes & vents
  group.add(createPipeRun([[-4.0, 4.7, -3.05], [4.0, 4.7, -3.05]], 0.055, { color: '#788490', seed: seed + 55 }));
  group.add(createPipeRun([[-4.0, 4.45, -3.05], [4.0, 4.45, -3.05]], 0.04, { color: '#c4863b', seed: seed + 56 }));
  const vent1 = createVentGrille(0.65, 0.34, seed + 57);
  vent1.position.set(-2.35, 4.35, -3.21);
  const vent2 = createVentGrille(0.65, 0.34, seed + 58);
  vent2.position.set(4.02, 3.8, -1.2);
  vent2.rotation.y = -Math.PI * 0.5;
  group.add(vent1, vent2);

  // Foreground wiper: rolling security file cart
  const wiperCart = new THREE.Group();
  wiperCart.name = 'briefing_cart_wiper';
  const cartBody = createBevelBoxMesh(0.75, 0.95, 0.45, lockerMat, 0.04);
  cartBody.position.y = 0.55;
  const folderStack = createBevelBoxMesh(0.45, 0.22, 0.32, createPaintedMaterial({ color: '#e6b828', dabs: 300, seed: seed + 60 }), 0.05);
  folderStack.position.y = 1.12;
  wiperCart.add(cartBody, folderStack);
  wiperCart.position.set(-2.4, 0, 1.85);
  group.add(wiperCart);
  foregroundWipers.push(wiperCart);

  const update = (localTime, frameIndex, shotState) => {
    for (const u of screenUpdaters) u(localTime, frameIndex, shotState);
    clockHand.rotation.z = -localTime * 1.2;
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
