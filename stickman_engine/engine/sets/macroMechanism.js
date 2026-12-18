import * as THREE from 'three';
import { mulberry32 } from '../prng.js';
import { clamp, easeOutBack } from '../easing.js';
import { createPaintedMaterial } from '../materials/painted.js';
import {
  createBevelBoxMesh,
  createSignMesh,
  registerHeroProp,
  createPipeRun,
  disposeObjectTree
} from './propHelpers.js';

export function buildMacroMechanism(setOpts = {}, seed = 6006) {
  const rng = mulberry32(seed);
  const group = new THREE.Group();
  group.name = 'set_macroMechanism';

  const heroProps = [];
  const screenMeshes = [];
  const foregroundWipers = [];

  // Macro housing interior chamber (chunky machined walls, never outlined)
  const housingMat = createPaintedMaterial({
    color: '#2c3645',
    pattern: 'metal-panels',
    patternColor: '#1b222c',
    size: 1024,
    roughness: 0.48,
    metalness: 0.42,
    normalMap: true,
    dabs: 700,
    seed: seed + 1
  });
  const basePlate = createBevelBoxMesh(6.5, 0.35, 6.5, housingMat, 0.03);
  basePlate.position.set(0, -0.175, 0);
  const backPlate = createBevelBoxMesh(6.5, 5.0, 0.35, housingMat, 0.03);
  backPlate.position.set(0, 2.3, -1.8);
  const leftPlate = createBevelBoxMesh(0.35, 5.0, 6.5, housingMat, 0.03);
  leftPlate.position.set(-2.9, 2.3, 0);
  const rightPlate = createBevelBoxMesh(0.35, 5.0, 6.5, housingMat, 0.03);
  rightPlate.position.set(2.9, 2.3, 0);
  group.add(basePlate, backPlate, leftPlate, rightPlate);

  const brassMat = createPaintedMaterial({
    color: '#d4a342',
    roughness: 0.28,
    metalness: 0.78,
    dabs: 350,
    seed: seed + 2
  });
  const copperMat = createPaintedMaterial({
    color: '#c96f3b',
    roughness: 0.32,
    metalness: 0.74,
    dabs: 350,
    seed: seed + 3
  });
  const steelMat = createPaintedMaterial({
    color: '#8894a2',
    roughness: 0.34,
    metalness: 0.68,
    dabs: 350,
    seed: seed + 4
  });

  // Copper draft pipe rising from floor directly under the switch
  const draftPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.30, 0.85, 24), copperMat);
  draftPipe.position.set(0, 0.425, 0);
  draftPipe.castShadow = true;
  const pipeFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 24), brassMat);
  pipeFlange.position.set(0, 0.82, 0);
  group.add(draftPipe, pipeFlange);

  // Coiled copper spring & scale beam fulcrum
  const springMesh = new THREE.Mesh(new THREE.TorusKnotGeometry(0.18, 0.035, 56, 10, 2, 5), copperMat);
  springMesh.position.set(-0.72, 0.92, 0);
  springMesh.castShadow = true;
  group.add(springMesh);

  const fulcrum = createBevelBoxMesh(0.24, 0.78, 0.24, steelMat, 0.05);
  fulcrum.position.set(0, 0.56, -0.45);
  const scaleBeam = createBevelBoxMesh(2.2, 0.12, 0.20, brassMat, 0.05);
  scaleBeam.position.set(0, 1.02, -0.45);
  group.add(fulcrum, scaleBeam);

  // Hero chilled mercury glass bulb switch + trigger pin assembly
  const heroSwitch = new THREE.Group();
  heroSwitch.name = 'hero_mercury_switch';
  heroSwitch.position.set(0, 1.38, 0);

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xc2f2ff,
    emissive: 0x39c8ff,
    emissiveIntensity: 0.75,
    roughness: 0.12,
    metalness: 0.1,
    transparent: true,
    opacity: 0.72
  });
  const glassTube = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.52, 8, 20), glassMat);
  glassTube.rotation.z = Math.PI * 0.5;
  glassTube.castShadow = true;

  const endCapL = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.10, 16), brassMat);
  endCapL.rotation.z = Math.PI * 0.5;
  endCapL.position.x = -0.36;
  const endCapR = endCapL.clone();
  endCapR.position.x = 0.36;

  // Liquid mercury bead inside bulb
  const mercuryBead = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 16, 14),
    new THREE.MeshStandardMaterial({ color: 0xe3ecf5, metalness: 0.96, roughness: 0.08 })
  );
  mercuryBead.scale.set(1.25, 0.85, 0.85);
  mercuryBead.position.set(-0.12, -0.04, 0);

  // Brass trigger pin + electric contact prongs
  const triggerPin = createBevelBoxMesh(0.08, 0.38, 0.08, brassMat, 0.05);
  triggerPin.position.set(0.28, -0.26, 0);
  const contactGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0x62f5ff, emissive: 0x4ae8ff, emissiveIntensity: 1.6 })
  );
  contactGlow.position.set(0.32, -0.02, 0);

  heroSwitch.add(glassTube, endCapL, endCapR, mercuryBead, triggerPin, contactGlow);
  group.add(heroSwitch);
  registerHeroProp(heroProps, heroSwitch);

  // Surrounding bolts, rivets, wires, gauges, dust motes (25+ macro props)
  for (let b = 0; b < 12; b++) {
    const bx = -2.2 + (b % 4) * 1.45;
    const by = 0.65 + Math.floor(b / 4) * 1.15;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 6), steelMat);
    bolt.rotation.x = Math.PI * 0.5;
    bolt.position.set(bx, by, -1.60);
    group.add(bolt);
  }

  // Macro braided wires
  group.add(createPipeRun([[-2.2, 0.25, -0.8], [-1.2, 0.55, -0.2], [-0.4, 1.38, 0]], 0.045, { color: '#d9342b', seed: seed + 10 }));
  group.add(createPipeRun([[2.2, 0.25, -0.8], [1.2, 0.55, -0.2], [0.4, 1.38, 0]], 0.045, { color: '#2f5fd0', seed: seed + 11 }));
  group.add(createPipeRun([[-2.5, 2.4, -1.3], [2.5, 2.4, -1.3]], 0.07, copperMat));

  // Micro etched nameplate inside housing
  const plateSign = createSignMesh({
    text: 'MERCURY SWITCH',
    subtext: 'CHILL SNAP // 0.0 OZ',
    width: 1.55,
    height: 0.44,
    bgColor: '#1f2833',
    textColor: '#ffffff',
    borderColor: '#d4a342',
    accentColor: '#4ae8ff',
    seed: seed + 20,
    emissive: true,
    emissiveIntensity: 0.35
  });
  plateSign.position.set(0, 2.45, -1.58);
  group.add(plateSign);

  // Floating macro dust / frost motes
  const moteMat = new THREE.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.72, toneMapped: false });
  const motes = [];
  for (let m = 0; m < 14; m++) {
    const mote = new THREE.Mesh(new THREE.SphereGeometry(0.018 + rng() * 0.015, 6, 6), moteMat);
    const base = new THREE.Vector3((rng() - 0.5) * 2.8, 0.4 + rng() * 2.0, (rng() - 0.5) * 1.4);
    mote.position.copy(base);
    mote.userData.base = base;
    mote.userData.phase = rng() * Math.PI * 2;
    mote.userData.noSSAO = true;
    group.add(mote);
    motes.push(mote);
  }

  // Foreground wiper: copper instrument rod
  const wiperRod = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.8, 12), copperMat);
  wiperRod.position.set(-1.6, 1.4, 1.3);
  wiperRod.rotation.z = 0.12;
  group.add(wiperRod);
  foregroundWipers.push(wiperRod);

  const update = (localTime) => {
    // Mercury bead shrinks/slides and trigger snaps deterministically
    const snapT = clamp((localTime - 0.65) / 0.25, 0, 1);
    const snapE = easeOutBack(snapT);
    heroSwitch.rotation.z = -0.06 + snapE * 0.18;
    mercuryBead.position.x = -0.14 + snapE * 0.30;
    const shrink = 1.0 - 0.18 * clamp(localTime / 0.8, 0, 1);
    mercuryBead.scale.set(1.25 * shrink, 0.85 * shrink, 0.85 * shrink);
    triggerPin.position.y = -0.26 + snapE * 0.12;
    contactGlow.material.emissiveIntensity = 1.0 + snapE * 2.2;
    scaleBeam.rotation.z = Math.sin(localTime * 1.4) * 0.03 + snapE * 0.05;

    for (let i = 0; i < motes.length; i++) {
      const mt = motes[i];
      mt.position.y = mt.userData.base.y + Math.sin(localTime * 1.6 + mt.userData.phase) * 0.12;
      mt.position.x = mt.userData.base.x + Math.cos(localTime * 1.1 + mt.userData.phase) * 0.08;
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
