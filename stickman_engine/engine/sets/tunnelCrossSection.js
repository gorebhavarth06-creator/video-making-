import * as THREE from 'three';
import { mulberry32 } from '../prng.js';
import { createPaintedMaterial } from '../materials/painted.js';
import {
  createBevelBoxMesh,
  createSignMesh,
  registerHeroProp,
  createPipeRun,
  disposeObjectTree
} from './propHelpers.js';

export function buildTunnelCrossSection(setOpts = {}, seed = 5005) {
  const rng = mulberry32(seed);
  const group = new THREE.Group();
  group.name = 'set_tunnelCrossSection';

  const heroProps = [];
  const screenMeshes = [];
  const foregroundWipers = [];

  // Deep sky / studio backdrop behind cutaway slice
  const skyBack = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 12),
    createPaintedMaterial({ color: '#9cc2de', roughness: 0.9, dabs: 500, cracks: 0, grime: false, seed: seed + 1 })
  );
  skyBack.position.set(0, 3.4, -3.5);
  group.add(skyBack);

  // Soil strata cutaway slice (3 distinct geologic layers, chunky RoundedBoxGeometry)
  const strataColors = ['#c98d4b', '#a86d3a', '#d8b46e'];
  const strataHeights = [0.95, 1.05, 0.90];
  let curY = -1.2;
  for (let s = 0; s < 3; s++) {
    const h = strataHeights[s];
    const mat = createPaintedMaterial({
      color: strataColors[s],
      pattern: 'soil-strata',
      size: 1024,
      repeat: [2, 1],
      roughness: 0.88,
      normalMap: true,
      dabs: 850,
      cracks: 4,
      seed: seed + 10 + s
    });
    const layer = createBevelBoxMesh(9.2, h, 1.85, mat, 0.025);
    layer.position.set(0, curY + h * 0.5, -0.4);
    group.add(layer);
    curY += h;
  }

  // Foundation concrete slab & museum floor slice on top
  const concreteMat = createPaintedMaterial({
    color: '#9aa0a6',
    pattern: 'cinder-block',
    roughness: 0.82,
    dabs: 650,
    cracks: 4,
    seed: seed + 20
  });
  const topSlab = createBevelBoxMesh(9.4, 0.34, 2.0, concreteMat, 0.04);
  topSlab.position.set(0, 1.85, -0.4);
  group.add(topSlab);

  // Basement chamber cutout on bottom left
  const basementWall = createBevelBoxMesh(3.1, 1.45, 1.92, concreteMat, 0.03);
  basementWall.position.set(-2.35, -0.35, -0.36);
  group.add(basementWall);

  const boilerMat = createPaintedMaterial({
    color: '#b84b39',
    pattern: 'metal-panels',
    roughness: 0.45,
    metalness: 0.4,
    dabs: 350,
    seed: seed + 21
  });
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.95, 16), boilerMat);
  boiler.position.set(-2.45, -0.52, -0.1);
  boiler.castShadow = true;
  group.add(boiler);

  // Hero vertical copper vent shaft beneath plinth
  const heroShaftGroup = new THREE.Group();
  heroShaftGroup.name = 'hero_vent_shaft';
  const copperMat = createPaintedMaterial({
    color: '#c96f3b',
    pattern: 'metal-panels',
    roughness: 0.32,
    metalness: 0.72,
    dabs: 350,
    seed: seed + 25
  });

  // Horizontal duct from boiler to vertical shaft + vertical copper shaft up to plinth
  const horizDuct = createPipeRun([[-2.05, -0.45, 0.25], [0.25, -0.45, 0.25]], 0.16, copperMat, 10);
  const vertShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 2.65, 18), copperMat);
  vertShaft.position.set(0.25, 0.78, 0.25);
  vertShaft.castShadow = true;

  // Surface plinth sitting directly on top of the shaft
  const plinth = createBevelBoxMesh(0.76, 0.72, 0.76, createPaintedMaterial({
    color: '#4f5866',
    pattern: 'metal-panels',
    roughness: 0.45,
    metalness: 0.35,
    dabs: 350,
    seed: seed + 26
  }), 0.05);
  plinth.position.set(0.25, 2.38, 0.25);
  const rubyTop = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.11, 0),
    new THREE.MeshStandardMaterial({ color: 0xe61c34, emissive: 0xff2244, emissiveIntensity: 1.3 })
  );
  rubyTop.position.set(0.25, 2.90, 0.25);

  heroShaftGroup.add(horizDuct, vertShaft, plinth, rubyTop);
  group.add(heroShaftGroup);
  registerHeroProp(heroProps, heroShaftGroup);

  // Glowing thermal air arrows / rising warm beads inside and around the shaft
  const arrowMat = new THREE.MeshBasicMaterial({ color: 0xffaa33, transparent: true, opacity: 0.88, toneMapped: false });
  const thermalArrows = [];
  for (let a = 0; a < 7; a++) {
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 8), arrowMat);
    arrow.position.set(0.25, -0.3 + a * 0.42, 0.48);
    arrow.userData.baseIndex = a;
    arrow.userData.noSSAO = true;
    group.add(arrow);
    thermalArrows.push(arrow);
  }

  // Embedded 3D pebbles & buried utility pipes (26+ props)
  const pebbleMat = createPaintedMaterial({ color: '#78726a', roughness: 0.82, dabs: 300, seed: seed + 30 });
  for (let p = 0; p < 22; p++) {
    const px = -4.0 + rng() * 8.0;
    const py = -1.0 + rng() * 2.55;
    const r = 0.05 + rng() * 0.09;
    const pebble = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), pebbleMat);
    pebble.scale.set(1.2, 0.85, 0.7);
    pebble.position.set(px, py, 0.56);
    pebble.rotation.set(rng() * 3, rng() * 3, rng() * 3);
    group.add(pebble);
  }

  // Cross-section utility pipes poking out of soil
  const pipeOffsets = [[-3.1, 0.95], [1.9, 0.55], [2.8, 1.15], [-1.3, 1.25], [3.4, 0.15]];
  for (let i = 0; i < pipeOffsets.length; i++) {
    const [px, py] = pipeOffsets[i];
    const pipeStub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.45, 14),
      createPaintedMaterial({ color: i % 2 === 0 ? '#3e5468' : '#7a5238', roughness: 0.5, metalness: 0.3, dabs: 300, seed: seed + 40 + i })
    );
    pipeStub.rotation.x = Math.PI * 0.5;
    pipeStub.position.set(px, py, 0.42);
    group.add(pipeStub);
  }

  // In-world cutaway labels
  const labelBoiler = createSignMesh({
    text: 'WARM BASEMENT',
    subtext: 'RISING THERMAL DRAFT',
    width: 1.35,
    height: 0.38,
    bgColor: '#f6edd7',
    accentColor: '#ff7722',
    seed: seed + 50
  });
  labelBoiler.position.set(-2.35, 0.55, 0.62);
  group.add(labelBoiler);

  const labelShaft = createSignMesh({
    text: 'VENT SHAFT',
    subtext: 'CHILLED MERCURY LINE',
    width: 1.15,
    height: 0.34,
    bgColor: '#f6edd7',
    accentColor: '#2fb5a6',
    seed: seed + 51
  });
  labelShaft.position.set(1.65, 0.92, 0.62);
  group.add(labelShaft);

  // Foreground wiper: structural cutaway steel beam
  const beamWiper = createBevelBoxMesh(0.28, 5.2, 0.28, createPaintedMaterial({
    color: '#343c47',
    pattern: 'metal-panels',
    roughness: 0.48,
    metalness: 0.4,
    dabs: 320,
    seed: seed + 60
  }), 0.04);
  beamWiper.position.set(3.2, 1.2, 1.6);
  group.add(beamWiper);
  foregroundWipers.push(beamWiper);

  const update = (localTime) => {
    for (let i = 0; i < thermalArrows.length; i++) {
      const a = thermalArrows[i];
      const cycle = ((localTime * 0.85 + i / thermalArrows.length) % 1);
      a.position.y = -0.35 + cycle * 2.45;
      a.scale.setScalar(0.85 + Math.sin(cycle * Math.PI) * 0.35);
    }
    rubyTop.rotation.y = localTime * 0.9;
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
