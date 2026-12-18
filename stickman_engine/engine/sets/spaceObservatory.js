import * as THREE from 'three';
import { mulberry32 } from '../prng.js';
import { createPaintedMaterial } from '../materials/painted.js';
import {
  createBevelBoxMesh,
  createSignMesh,
  createAnimatedScreen,
  registerHeroProp,
  createCoffeeMug,
  createPipeRun,
  createDeskChair,
  createWallPoster,
  createWarningStripe,
  createPottedPlant,
  disposeObjectTree
} from './propHelpers.js';

function createPaintedEarthTexture(seed = 8001) {
  const size = 2048;
  const canvas = typeof OffscreenCanvas !== 'undefined' && typeof document === 'undefined'
    ? new OffscreenCanvas(size, size)
    : Object.assign(document.createElement('canvas'), { width: size, height: size });
  const ctx = canvas.getContext('2d');
  const rng = mulberry32(seed);

  // Deep painted ocean base
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, size);
  oceanGrad.addColorStop(0, '#1d4f82');
  oceanGrad.addColorStop(0.5, '#195f9e');
  oceanGrad.addColorStop(1, '#1a4270');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, size, size);

  // Brush dabs in ocean
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(65,155,220,0.06)' : 'rgba(12,34,68,0.06)';
    ctx.beginPath();
    ctx.ellipse(rng() * size, rng() * size, 30 + rng() * 90, 14 + rng() * 40, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hand-painted continents
  const landmasses = [
    { cx: 0.25, cy: 0.36, rx: 0.14, ry: 0.18, col: '#4a8e4b' },
    { cx: 0.32, cy: 0.62, rx: 0.08, ry: 0.14, col: '#5a994d' },
    { cx: 0.56, cy: 0.35, rx: 0.16, ry: 0.13, col: '#699e4e' },
    { cx: 0.58, cy: 0.58, rx: 0.10, ry: 0.15, col: '#b89b5a' },
    { cx: 0.78, cy: 0.66, rx: 0.08, ry: 0.07, col: '#c4864b' }
  ];
  for (const lm of landmasses) {
    ctx.save();
    ctx.translate(lm.cx * size, lm.cy * size);
    ctx.fillStyle = lm.col;
    ctx.beginPath();
    const pts = 20;
    for (let i = 0; i <= pts; i++) {
      const a = (i / pts) * Math.PI * 2;
      const rad = 0.75 + rng() * 0.45;
      const px = Math.cos(a) * lm.rx * size * rad;
      const py = Math.sin(a) * lm.ry * size * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(35,26,23,0.45)';
    ctx.stroke();
    ctx.restore();
  }

  // Polar ice caps
  ctx.fillStyle = '#edf3f8';
  ctx.fillRect(0, 0, size, size * 0.07);
  ctx.fillRect(0, size * 0.93, size, size * 0.07);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createCloudTexture(seed = 8002) {
  const size = 1024;
  const canvas = typeof OffscreenCanvas !== 'undefined' && typeof document === 'undefined'
    ? new OffscreenCanvas(size, size)
    : Object.assign(document.createElement('canvas'), { width: size, height: size });
  const ctx = canvas.getContext('2d');
  const rng = mulberry32(seed);
  ctx.clearRect(0, 0, size, size);

  for (let i = 0; i < 220; i++) {
    const x = rng() * size;
    const y = (0.1 + rng() * 0.8) * size;
    const rx = 25 + rng() * 90;
    const ry = 10 + rng() * 28;
    const grad = ctx.createRadialGradient(x, y, rx * 0.1, x, y, rx);
    grad.addColorStop(0, 'rgba(255,255,255,0.65)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, (rng() - 0.5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createSunSpriteTexture() {
  const size = 256;
  const canvas = typeof OffscreenCanvas !== 'undefined' && typeof document === 'undefined'
    ? new OffscreenCanvas(size, size)
    : Object.assign(document.createElement('canvas'), { width: size, height: size });
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 124);
  grad.addColorStop(0, 'rgba(255,255,245,1)');
  grad.addColorStop(0.22, 'rgba(255,236,170,0.92)');
  grad.addColorStop(0.55, 'rgba(255,190,90,0.32)');
  grad.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildSpaceObservatory(setOpts = {}, seed = 8008) {
  const rng = mulberry32(seed);
  const group = new THREE.Group();
  group.name = 'set_spaceObservatory';

  const heroProps = [];
  const screenMeshes = [];
  const foregroundWipers = [];
  const screenUpdaters = [];

  // Deep space dome (never outlined)
  const spaceBack = new THREE.Mesh(
    new THREE.SphereGeometry(55, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0x05070e, side: THREE.BackSide })
  );
  group.add(spaceBack);

  // 3-layer parallax twinkling starfield
  const starLayers = [];
  for (let layer = 0; layer < 3; layer++) {
    const count = 90;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = rng() * Math.PI * 2;
      const phi = (rng() - 0.5) * Math.PI * 0.8;
      const dist = 18 + layer * 8;
      positions[i * 3] = Math.cos(theta) * Math.cos(phi) * dist;
      positions[i * 3 + 1] = 2 + Math.sin(phi) * dist;
      positions[i * 3 + 2] = -Math.abs(Math.sin(theta) * Math.cos(phi) * dist) - 4;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: layer === 0 ? 0xffffff : layer === 1 ? 0xcce8ff : 0xffe4b8,
      size: 0.12 + layer * 0.05,
      transparent: true,
      opacity: 0.88,
      toneMapped: false
    });
    const pts = new THREE.Points(geo, mat);
    pts.userData.noSSAO = true;
    group.add(pts);
    starLayers.push(pts);
  }

  // Painted Earth (2048²) + cloud layer + atmospheric rim glow
  const earthGroup = new THREE.Group();
  earthGroup.position.set(-1.1, 2.2, -7.8);
  const earthTex = createPaintedEarthTexture(seed + 1);
  const earthMesh = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 36, 28),
    new THREE.MeshStandardMaterial({ map: earthTex, roughness: 0.72, metalness: 0.05 })
  );
  const cloudTex = createCloudTexture(seed + 2);
  const cloudMesh = new THREE.Mesh(
    new THREE.SphereGeometry(2.66, 32, 24),
    new THREE.MeshStandardMaterial({ map: cloudTex, transparent: true, opacity: 0.78, roughness: 0.9, depthWrite: false })
  );
  const rimShaderMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0x52b8ff) } },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        float rim = 1.0 - max(0.0, dot(normalize(vNormal), normalize(vViewPos)));
        float glow = pow(rim, 2.8) * 1.4;
        gl_FragColor = vec4(uColor * glow, glow * 0.75);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide
  });
  const rimSphere = new THREE.Mesh(new THREE.SphereGeometry(2.74, 32, 24), rimShaderMat);
  rimSphere.userData.noSSAO = true;
  earthGroup.add(earthMesh, cloudMesh, rimSphere);
  group.add(earthGroup);

  // Bloomed Sun sprite + lens flare discs
  const sunTex = createSunSpriteTexture();
  const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: sunTex,
    color: new THREE.Color(2.4, 2.1, 1.5),
    transparent: true,
    blending: THREE.AdditiveBlending,
    toneMapped: false
  }));
  sunSprite.position.set(5.4, 4.4, -10.5);
  sunSprite.scale.set(4.5, 4.5, 1);
  sunSprite.userData.noSSAO = true;
  group.add(sunSprite);

  const flareSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: sunTex,
    color: new THREE.Color(0.55, 0.85, 1.25),
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    toneMapped: false
  }));
  flareSprite.position.set(3.2, 3.3, -8.5);
  flareSprite.scale.set(1.8, 1.8, 1);
  flareSprite.userData.noSSAO = true;
  group.add(flareSprite);

  // Observatory observation deck floor & brass railings (25+ foreground/midground props)
  const deckMat = createPaintedMaterial({
    color: '#202a3c',
    pattern: 'metal-panels',
    patternColor: '#121926',
    size: 1024,
    roughness: 0.52,
    metalness: 0.35,
    dabs: 650,
    seed: seed + 10
  });
  const deckFloor = createBevelBoxMesh(8.4, 0.24, 5.4, deckMat, 0.03);
  deckFloor.position.set(0, -0.12, 0.4);
  group.add(deckFloor);

  // Observation deck orange accent trim & railing
  const orangeMat = createPaintedMaterial({ color: '#d87028', roughness: 0.45, dabs: 320, seed: seed + 11 });
  const railTrim = createBevelBoxMesh(8.0, 0.10, 0.18, orangeMat, 0.05);
  railTrim.position.set(0, 0.05, -2.05);
  group.add(railTrim);

  const brassMat = createPaintedMaterial({ color: '#cfa042', roughness: 0.3, metalness: 0.72, dabs: 300, seed: seed + 12 });
  for (let p = 0; p < 7; p++) {
    const px = -3.6 + p * 1.2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.92, 10), brassMat);
    post.position.set(px, 0.46, -2.05);
    group.add(post);
  }
  const topRail = createPipeRun([[-3.6, 0.92, -2.05], [3.6, 0.92, -2.05]], 0.04, brassMat, 8);
  group.add(topRail);

  // Hero brass telescope on tripod
  const heroTelescope = new THREE.Group();
  heroTelescope.name = 'hero_telescope';
  heroTelescope.position.set(0.85, 0, -0.85);
  heroTelescope.rotation.y = -0.35;
  for (let l = 0; l < 3; l++) {
    const ang = (l / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 1.15, 8), deckMat);
    leg.position.set(Math.cos(ang) * 0.22, 0.52, Math.sin(ang) * 0.22);
    leg.rotation.z = Math.cos(ang) * 0.32;
    leg.rotation.x = -Math.sin(ang) * 0.32;
    heroTelescope.add(leg);
  }
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 1.15, 16), brassMat);
  tube.position.set(0, 1.16, 0);
  tube.rotation.x = Math.PI * 0.38;
  tube.castShadow = true;
  heroTelescope.add(tube);
  group.add(heroTelescope);
  registerHeroProp(heroProps, heroTelescope);

  // Observatory telemetry console & screens + sign + bedside lamp (supports night-sleep-blue)
  const consoleBase = createBevelBoxMesh(1.4, 0.85, 0.65, deckMat, 0.04);
  consoleBase.position.set(-1.35, 0.425, -0.65);
  group.add(consoleBase);

  const orbScreen = createAnimatedScreen({
    width: 1.0,
    height: 0.58,
    mode: 'countdown',
    title: 'ORBITAL LOG',
    accent: '#ffd84a',
    bg: '#081020',
    seed: seed + 20
  });
  orbScreen.group.position.set(-1.35, 1.18, -0.65);
  orbScreen.group.rotation.x = -0.25;
  group.add(orbScreen.group);
  screenMeshes.push(orbScreen.mesh);
  screenUpdaters.push(orbScreen.update);

  const obsSign = createSignMesh({
    text: 'ORBITAL DECK',
    subtext: 'SECTOR 09 OBSERVATORY',
    width: 1.4,
    height: 0.38,
    bgColor: '#162033',
    textColor: '#ffffff',
    borderColor: '#d87028',
    accentColor: '#ffd84a',
    seed: seed + 21,
    emissive: true,
    emissiveIntensity: 0.4
  });
  obsSign.position.set(-2.6, 1.55, -1.85);
  group.add(obsSign);

  // Warm bedside/desk lamp prop (matches night-sleep-blue mood when used)
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-1.85, 0.85, -0.55);
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.14, 12), brassMat);
  const lampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.17, 0.22, 14),
    new THREE.MeshStandardMaterial({ color: 0xffd28a, emissive: 0xffaa44, emissiveIntensity: 1.15, roughness: 0.5 })
  );
  lampShade.position.y = 0.24;
  lampGroup.add(lampBase, lampShade);
  group.add(lampGroup);

  const mug = createCoffeeMug(seed + 25, '#2fb5a6');
  mug.position.set(-0.85, 0.85, -0.52);
  group.add(mug);

  // Small console gauge cluster (3 brass-rimmed dials + control lever)
  const dialFaceMat = createPaintedMaterial({ color: '#eef2f6', roughness: 0.4, seed: seed + 26, dabs: 200 });
  const needleMat = new THREE.MeshStandardMaterial({ color: 0xd9342b, roughness: 0.4 });
  for (let d = 0; d < 3; d++) {
    const gauge = new THREE.Group();
    gauge.position.set(-1.72 + d * 0.19, 0.90, -0.35);
    gauge.rotation.x = -0.35;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.04, 14), brassMat);
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.045, 14), dialFaceMat);
    const needle = createBevelBoxMesh(0.01, 0.048, 0.036, needleMat, 0.03);
    needle.position.set(0.01, 0.01, 0.008);
    needle.rotation.z = -0.45 + d * 0.55;
    gauge.add(rim, face, needle);
    group.add(gauge);
  }

  // Console telemetry lever + logbook clipboard
  const leverBase = createBevelBoxMesh(0.14, 0.04, 0.12, brassMat, 0.05);
  leverBase.position.set(-0.98, 0.87, -0.36);
  const leverStick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 8), deckMat);
  leverStick.position.set(-0.98, 0.94, -0.36);
  leverStick.rotation.x = 0.28;
  const leverKnob = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), orangeMat);
  leverKnob.position.set(-0.98, 1.00, -0.34);
  group.add(leverBase, leverStick, leverKnob);

  const logbook = createBevelBoxMesh(0.24, 0.025, 0.30, createPaintedMaterial({ color: '#e8dec6', roughness: 0.75, seed: seed + 27, dabs: 240 }), 0.05);
  logbook.position.set(-1.35, 0.865, -0.42);
  logbook.rotation.y = 0.14;
  group.add(logbook);

  // Observation stool beside console
  const obsChair = createDeskChair(seed + 28, '#d87028');
  obsChair.position.set(-1.38, 0, 0.22);
  obsChair.rotation.y = 2.95;
  group.add(obsChair);

  // Storage crates (deck right/back)
  const crateMat = createPaintedMaterial({ color: '#45546b', pattern: 'metal-panels', roughness: 0.55, metalness: 0.25, seed: seed + 29, dabs: 360 });
  const storageCrateA = createBevelBoxMesh(0.68, 0.44, 0.52, crateMat, 0.04);
  storageCrateA.position.set(2.35, 0.22, -1.35);
  storageCrateA.rotation.y = -0.22;
  group.add(storageCrateA);

  const storageCrateB = createBevelBoxMesh(0.46, 0.32, 0.38, orangeMat, 0.04);
  storageCrateB.position.set(2.38, 0.60, -1.35);
  storageCrateB.rotation.y = 0.12;
  group.add(storageCrateB);

  const crateLatch = createBevelBoxMesh(0.14, 0.06, 0.04, brassMat, 0.05);
  crateLatch.position.set(2.30, 0.26, -1.08);
  crateLatch.rotation.y = -0.22;
  group.add(crateLatch);

  // Mounted star-chart plaque & side pylon
  const pylon = createBevelBoxMesh(0.24, 1.85, 0.24, deckMat, 0.04);
  pylon.position.set(2.75, 0.925, -1.85);
  group.add(pylon);

  const starChartPlaque = createWallPoster({
    title: 'STAR CHART',
    subtext: 'ORBITAL SECTOR 09',
    width: 0.86,
    height: 0.64,
    bg: '#f2e8cf',
    accent: '#1b3d6e',
    seed: seed + 30
  });
  starChartPlaque.position.set(2.55, 1.48, -1.70);
  starChartPlaque.rotation.y = -0.35;
  group.add(starChartPlaque);

  // Brass astrolabe / orbital ring stand on side pedestal
  const astroPedestal = createBevelBoxMesh(0.44, 0.78, 0.44, deckMat, 0.04);
  astroPedestal.position.set(-2.65, 0.39, -1.05);
  group.add(astroPedestal);

  const astrolabeGroup = new THREE.Group();
  astrolabeGroup.position.set(-2.65, 1.02, -1.05);
  const astroRingA = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.016, 10, 24), brassMat);
  const astroRingB = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.014, 10, 24), brassMat);
  astroRingB.rotation.y = Math.PI * 0.42;
  astroRingB.rotation.x = 0.35;
  const astroCore = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), orangeMat);
  astrolabeGroup.add(astroRingA, astroRingB, astroCore);
  group.add(astrolabeGroup);

  // Coolant / oxygen canisters + deck conduit pipe run
  const canisterMat = createPaintedMaterial({ color: '#2fb5a6', roughness: 0.42, metalness: 0.35, seed: seed + 31, dabs: 300 });
  for (let c = 0; c < 2; c++) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.62, 12), canisterMat);
    tank.position.set(1.75 + c * 0.26, 0.31, -1.62);
    tank.castShadow = true;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.08, 10), brassMat);
    cap.position.set(1.75 + c * 0.26, 0.65, -1.62);
    group.add(tank, cap);
  }

  const floorConduit = createPipeRun(
    [[-1.35, 0.04, -0.35], [-0.45, 0.04, -0.35], [0.45, 0.04, -0.65], [0.85, 0.04, -0.85]],
    0.032,
    orangeMat,
    12
  );
  group.add(floorConduit);

  // Deck warning stripe + potted observatory plant + telemetry antenna
  const deckStripe = createWarningStripe(6.8, 0.14, seed + 32);
  deckStripe.position.set(0, 0.015, -1.92);
  group.add(deckStripe);

  const obsPlant = createPottedPlant(seed + 33);
  obsPlant.position.set(-2.65, 0, -0.25);
  group.add(obsPlant);

  const dishMast = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 1.35, 10), brassMat);
  dishMast.position.set(3.25, 0.675, -1.85);
  const dishBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.06, 0.14, 16), crateMat);
  dishBowl.position.set(3.25, 1.38, -1.85);
  dishBowl.rotation.x = -0.65;
  group.add(dishMast, dishBowl);

  // Dome ribs arching overhead
  for (let a = 0; a < 4; a++) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.11, 8, 28, Math.PI), deckMat);
    arch.position.set(0, 0, -1.8 + a * 1.4);
    arch.rotation.y = (a - 1.5) * 0.18;
    group.add(arch);
  }

  // Foreground wiper: observatory brass stanchion
  const wiper = createBevelBoxMesh(0.28, 4.2, 0.28, deckMat, 0.04);
  wiper.position.set(2.2, 2.0, 1.8);
  group.add(wiper);
  foregroundWipers.push(wiper);

  const update = (localTime, frameIndex, shotState) => {
    for (const u of screenUpdaters) u(localTime, frameIndex, shotState);
    earthMesh.rotation.y = localTime * 0.06;
    cloudMesh.rotation.y = localTime * 0.085;
    for (let i = 0; i < starLayers.length; i++) {
      starLayers[i].rotation.y = localTime * (0.008 + i * 0.005);
      starLayers[i].material.opacity = 0.72 + Math.sin(localTime * (2.2 + i) + i) * 0.22;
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
