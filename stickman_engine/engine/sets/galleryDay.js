import * as THREE from 'three';
import { mulberry32 } from '../prng.js';
import { createPaintedMaterial } from '../materials/painted.js';
import {
  createBevelBoxMesh,
  createSignMesh,
  registerHeroProp,
  createVelvetRopePost,
  createVelvetRopeSpan,
  createWallPoster,
  createPottedPlant,
  createVentGrille,
  disposeObjectTree
} from './propHelpers.js';

export function buildGalleryDay(setOpts = {}, seed = 2002) {
  const rng = mulberry32(seed);
  const group = new THREE.Group();
  group.name = 'set_galleryDay';

  const heroProps = [];
  const screenMeshes = [];
  const foregroundWipers = [];

  // 2048² checkerboard marble floor
  const floorMat = createPaintedMaterial({
    color: '#e8e0cf',
    pattern: 'checkerboard',
    patternColor: '#4c5763',
    size: 2048,
    repeat: [3, 3],
    roughness: 0.24,
    metalness: 0.06,
    normalMap: true,
    normalScale: 0.2,
    dabs: 950,
    seed: seed + 1
  });
  const floor = createBevelBoxMesh(12, 0.24, 12, floorMat, 0.02);
  floor.position.set(0, -0.12, 0);
  group.add(floor);

  const wallMat = createPaintedMaterial({
    color: '#ddd5c4',
    pattern: 'none',
    roughness: 0.78,
    metalness: 0.02,
    dabs: 800,
    cracks: 4,
    seed: seed + 2
  });
  const trimMat = createPaintedMaterial({
    color: '#9c7852',
    pattern: 'wood-planks',
    roughness: 0.58,
    dabs: 400,
    seed: seed + 3
  });

  const backWall = createBevelBoxMesh(12, 6.4, 0.35, wallMat, 0.03);
  backWall.position.set(0, 3.2, -3.8);
  const leftWall = createBevelBoxMesh(0.35, 6.4, 12, wallMat, 0.03);
  leftWall.position.set(-4.6, 3.2, 0);
  const ceiling = createBevelBoxMesh(12, 0.3, 12, wallMat, 0.02);
  ceiling.position.set(0, 6.3, 0);
  group.add(backWall, leftWall, ceiling);

  // Right wall with tall arched window openings for daylight
  for (let w = 0; w < 3; w++) {
    const wz = -2.4 + w * 2.4;
    const pillar = createBevelBoxMesh(0.42, 6.4, 0.8, wallMat, 0.04);
    pillar.position.set(4.5, 3.2, wz - 1.2);
    group.add(pillar);

    const frame = createBevelBoxMesh(0.18, 3.4, 1.5, trimMat, 0.04);
    frame.position.set(4.42, 3.3, wz);
    group.add(frame);

    const skyPane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.36, 3.1),
      new THREE.MeshBasicMaterial({ color: 0xfff4de, toneMapped: false })
    );
    skyPane.rotation.y = -Math.PI * 0.5;
    skyPane.position.set(4.52, 3.3, wz);
    group.add(skyPane);

    // Translucent god-ray shaft slanting into gallery
    const shaftMat = new THREE.MeshBasicMaterial({
      color: 0xfff2d6,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.15, 5.2, 14, 1, true), shaftMat);
    shaft.position.set(2.4, 2.2, wz);
    shaft.rotation.z = Math.PI * 0.28;
    shaft.userData.noSSAO = true;
    group.add(shaft);
  }

  // Readable gallery signs
  const hallSign = createSignMesh({
    text: 'HARBOR HALL',
    subtext: 'EAST WING GALLERY',
    width: 2.1,
    height: 0.52,
    bgColor: '#f2ead7',
    accentColor: '#2d5c6e',
    seed: seed + 10
  });
  hallSign.position.set(0, 4.15, -3.58);
  group.add(hallSign);

  const touchSign = createSignMesh({
    text: 'DO NOT TOUCH',
    subtext: 'ALARMED EXHIBITS',
    width: 1.15,
    height: 0.36,
    bgColor: '#f8efd8',
    accentColor: '#d9342b',
    seed: seed + 11
  });
  touchSign.position.set(0, 1.35, -3.56);
  group.add(touchSign);

  // Hero central display plinth & ruby artifact
  const heroPedestal = new THREE.Group();
  heroPedestal.name = 'gallery_hero_pedestal';
  heroPedestal.position.set(0, 0, -0.4);
  const marbleMat = createPaintedMaterial({ color: '#ede7dc', roughness: 0.36, dabs: 400, seed: seed + 12 });
  const baseBlock = createBevelBoxMesh(0.68, 0.92, 0.68, marbleMat, 0.04);
  baseBlock.position.y = 0.46;
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.13, 0),
    new THREE.MeshStandardMaterial({ color: 0xe02438, emissive: 0x6b0b18, emissiveIntensity: 0.7, roughness: 0.16 })
  );
  gem.position.y = 1.08;
  heroPedestal.add(baseBlock, gem);
  group.add(heroPedestal);
  registerHeroProp(heroProps, heroPedestal);

  // Velvet ropes around center
  const ropePts = [[-1.1, 0, 0.5], [1.1, 0, 0.5], [1.1, 0, -1.3], [-1.1, 0, -1.3]];
  for (let i = 0; i < ropePts.length; i++) {
    const p = ropePts[i];
    const { group: post } = createVelvetRopePost(seed + 20 + i);
    post.position.set(p[0], 0, p[2]);
    group.add(post);
    const n = ropePts[(i + 1) % ropePts.length];
    group.add(createVelvetRopeSpan([p[0], 0.82, p[2]], [n[0], 0.82, n[2]], '#8c1d28', seed + 25 + i));
  }

  // Framed paintings on back and left walls (8 paintings)
  const paintingColors = ['#2d5c6e', '#b56c3b', '#4d6f49', '#7d4fc9', '#99403e', '#d19a3e'];
  for (let i = 0; i < 4; i++) {
    const p = createWallPoster({
      width: 0.88,
      height: 1.12,
      bg: '#efe5d0',
      accent: paintingColors[i % paintingColors.length],
      title: `ARCH ${i + 1}`,
      subtext: 'HARBOR COLLECTION',
      seed: seed + 30 + i
    });
    p.position.set(-2.9 + i * 1.93, 2.35, -3.58);
    group.add(p);
  }
  for (let i = 0; i < 3; i++) {
    const p = createWallPoster({
      width: 0.92,
      height: 1.15,
      bg: '#efe5d0',
      accent: paintingColors[(i + 3) % paintingColors.length],
      title: `PORTRAIT ${i + 1}`,
      seed: seed + 40 + i
    });
    p.position.set(-4.38, 2.35, -2.2 + i * 2.1);
    p.rotation.y = Math.PI * 0.5;
    group.add(p);
  }

  // Gallery benches, plants, side busts, vents (15+ props)
  for (let b = 0; b < 2; b++) {
    const bench = new THREE.Group();
    const seat = createBevelBoxMesh(1.45, 0.10, 0.52, trimMat, 0.05);
    seat.position.y = 0.48;
    const leg1 = createBevelBoxMesh(0.12, 0.44, 0.44, marbleMat, 0.04);
    leg1.position.set(-0.52, 0.22, 0);
    const leg2 = createBevelBoxMesh(0.12, 0.44, 0.44, marbleMat, 0.04);
    leg2.position.set(0.52, 0.22, 0);
    bench.add(seat, leg1, leg2);
    bench.position.set(b === 0 ? -2.35 : 2.35, 0, -0.5 + b * 0.9);
    bench.rotation.y = b === 0 ? 0.25 : -0.35;
    group.add(bench);
  }

  for (let pl = 0; pl < 4; pl++) {
    const plant = createPottedPlant(seed + 50 + pl);
    plant.position.set(pl < 2 ? -3.85 : 3.65, 0, -2.9 + (pl % 2) * 3.8);
    group.add(plant);
  }

  for (let v = 0; v < 2; v++) {
    const vent = createVentGrille(0.52, 0.30, seed + 60 + v);
    vent.position.set(-4.39, 4.4, -1.2 + v * 2.4);
    vent.rotation.y = Math.PI * 0.5;
    group.add(vent);
  }

  // Foreground wiper: stone gallery column
  const colWiper = createBevelBoxMesh(0.46, 6.2, 0.46, marbleMat, 0.04);
  colWiper.position.set(-2.6, 3.1, 2.2);
  group.add(colWiper);
  foregroundWipers.push(colWiper);

  const update = (localTime) => {
    gem.rotation.y = localTime * 0.7;
    gem.position.y = 1.08 + Math.sin(localTime * 2.0) * 0.018;
    void rng;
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
