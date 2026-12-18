import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mulberry32, hashString } from '../prng.js';
import { clamp, lerp } from '../easing.js';
import { createPaintedMaterial, addHeroOutline } from '../materials/painted.js';

export function makeRoundedBox(w, h, d, bevelPct = 0.04, segments = 3) {
  const minDim = Math.max(0.01, Math.min(w, h, d));
  const pct = clamp(bevelPct, 0.02, 0.06);
  const radius = minDim * pct;
  return new RoundedBoxGeometry(w, h, d, segments, radius);
}

export function createBevelBoxMesh(w, h, d, matOrOpts, bevelPct = 0.04) {
  const mat = matOrOpts?.isMaterial ? matOrOpts : createPaintedMaterial(matOrOpts || {});
  const geo = makeRoundedBox(w, h, d, bevelPct, 3);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createCanvas2D(w, h) {
  if (typeof OffscreenCanvas !== 'undefined' && typeof document === 'undefined') {
    return new OffscreenCanvas(w, h);
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

export function createSignMesh(opts = {}) {
  const {
    text = 'SIGN',
    subtext = '',
    width = 1.1,
    height = 0.38,
    depth = 0.05,
    bgColor = '#f4ebd4',
    borderColor = '#231a17',
    textColor = '#231a17',
    accentColor = '#d9342b',
    seed = 101,
    emissive = false,
    emissiveIntensity = 0.45
  } = opts;

  const cw = 512;
  const ch = Math.max(128, Math.round(512 * (height / Math.max(0.1, width))));
  const canvas = createCanvas2D(cw, ch);
  const ctx = canvas.getContext('2d');
  const rng = mulberry32((seed ^ hashString(text + subtext)) >>> 0);

  // Hand-painted sign background
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, cw, ch);

  for (let i = 0; i < 65; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(35,26,23,0.05)';
    ctx.beginPath();
    ctx.ellipse(
      rng() * cw,
      rng() * ch,
      20 + rng() * 60,
      8 + rng() * 24,
      rng() * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // Accent top stripe if subtext or warning
  ctx.fillStyle = accentColor;
  ctx.fillRect(10, 10, cw - 20, Math.round(ch * 0.14));

  // Hand-inked border
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = Math.max(6, Math.round(ch * 0.045));
  ctx.strokeRect(6, 6, cw - 12, ch - 12);

  // Main headline
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const hasSub = Boolean(subtext);
  const mainSize = Math.round(ch * (hasSub ? 0.31 : 0.38));
  ctx.font = `800 ${mainSize}px "Poppins", "Bahnschrift", "Segoe UI", "Arial", sans-serif`;
  ctx.fillText(text, cw * 0.5, ch * (hasSub ? 0.50 : 0.57), cw - 44);

  if (hasSub) {
    const subSize = Math.round(ch * 0.17);
    ctx.font = `700 ${subSize}px "Poppins", "Bahnschrift", "Segoe UI", "Arial", sans-serif`;
    ctx.fillStyle = accentColor;
    ctx.fillText(subtext, cw * 0.5, ch * 0.80, cw - 44);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  const group = new THREE.Group();
  group.name = `sign_${text.slice(0, 16)}`;

  const frameMat = createPaintedMaterial({
    color: borderColor,
    seed: (seed + 7) >>> 0,
    roughness: 0.65,
    dabs: 320
  });
  const backing = new THREE.Mesh(makeRoundedBox(width, height, depth, 0.05), frameMat);
  backing.castShadow = true;
  backing.receiveShadow = true;
  group.add(backing);

  const faceMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.45,
    metalness: 0.04,
    ...(emissive ? { emissive: new THREE.Color(0xffffff), emissiveMap: tex, emissiveIntensity } : {})
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.94, height * 0.90), faceMat);
  face.position.z = depth * 0.5 + 0.002;
  group.add(face);

  return group;
}

export function createAnimatedScreen(opts = {}) {
  const {
    width = 1.0,
    height = 0.62,
    depth = 0.08,
    mode = 'telemetry',
    title = 'CAM 12',
    accent = '#00d8ff',
    bg = '#071320',
    seed = 202,
    emissiveIntensity = 1.35,
    bezelColor = '#2a303a'
  } = opts;

  const cw = 512;
  const ch = Math.max(256, Math.round(512 * (height / Math.max(0.2, width))));
  const canvas = createCanvas2D(cw, ch);
  const ctx = canvas.getContext('2d');

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;

  const screenMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tex,
    emissiveIntensity,
    roughness: 0.22,
    metalness: 0.08
  });

  const group = new THREE.Group();
  group.name = `screen_${mode}_${title}`;

  const bezelMat = createPaintedMaterial({
    color: bezelColor,
    pattern: 'metal-panels',
    seed: (seed + 11) >>> 0,
    roughness: 0.52,
    metalness: 0.25,
    dabs: 320
  });
  const bezel = new THREE.Mesh(makeRoundedBox(width + 0.08, height + 0.08, depth, 0.05), bezelMat);
  bezel.castShadow = true;
  bezel.receiveShadow = true;
  group.add(bezel);

  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), screenMat);
  screenMesh.position.z = depth * 0.5 + 0.003;
  screenMesh.name = `screenMesh_${title}`;
  group.add(screenMesh);

  let lastFrameDrawn = null;

  const draw = (localTime, frameIndex, shotState) => {
    // Do not overwrite texture when renderer bound auxTexture for screenReveal
    if (screenMat.map !== tex) return;
    const drawKey = `${frameIndex}:${Math.round(localTime * 1000)}`;
    if (lastFrameDrawn === drawKey) return;
    lastFrameDrawn = drawKey;

    const rng = mulberry32((seed ^ ((frameIndex + 1) * 2654435761)) >>> 0);
    const alarmOn = shotState?.shot?.lightingShifts?.some(
      (s) => s.type === 'red-alarm' && localTime >= (s.at ?? 0) && localTime <= (s.at ?? 0) + (s.duration ?? 0.6)
    );
    const activeAccent = alarmOn ? '#ff3344' : accent;

    ctx.fillStyle = alarmOn ? '#24070b' : bg;
    ctx.fillRect(0, 0, cw, ch);

    // Subtle scanlines
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (let y = 0; y < ch; y += 6) {
      ctx.fillRect(0, y, cw, 2);
    }

    // Header bar
    ctx.fillStyle = activeAccent;
    ctx.fillRect(14, 14, cw - 28, 36);
    ctx.fillStyle = '#060a10';
    ctx.font = '800 22px "Bahnschrift", "Segoe UI", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(alarmOn ? 'ALERT // BREACH' : title, 24, 32);

    // Deterministic REC dot + counter
    const recBlink = Math.floor(localTime * 2) % 2 === 0;
    if (recBlink) {
      ctx.fillStyle = '#ff3344';
      ctx.beginPath();
      ctx.arc(cw - 44, 32, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    if (mode === 'thermal') {
      // Thermal silhouette & vent draft heatmap
      const grad = ctx.createRadialGradient(cw * 0.5, ch * 0.58, 16, cw * 0.5, ch * 0.58, cw * 0.38);
      grad.addColorStop(0, '#ffd84a');
      grad.addColorStop(0.35, '#ff5a1f');
      grad.addColorStop(0.7, '#6f1d78');
      grad.addColorStop(1, '#091130');
      ctx.fillStyle = grad;
      ctx.fillRect(20, 62, cw - 40, ch - 102);

      // Draft arrow pulses rising
      ctx.strokeStyle = '#62f2ff';
      ctx.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        const yOff = ((localTime * 90 + i * 48) % (ch - 140));
        const ay = ch - 52 - yOff;
        ctx.beginPath();
        ctx.moveTo(cw * 0.5 - 16, ay + 12);
        ctx.lineTo(cw * 0.5, ay);
        ctx.lineTo(cw * 0.5 + 16, ay + 12);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 18px monospace';
      ctx.fillText(`DRAFT: ${(22.4 + Math.sin(localTime * 3) * 1.8).toFixed(1)} C`, 28, ch - 22);
    } else if (mode === 'waveform' || mode === 'telemetry') {
      // Scrolling telemetry graph
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1.5;
      for (let gx = 28; gx < cw - 28; gx += 48) {
        ctx.beginPath();
        ctx.moveTo(gx, 66);
        ctx.lineTo(gx, ch - 46);
        ctx.stroke();
      }
      ctx.strokeStyle = activeAccent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) {
        const px = lerp(24, cw - 24, i / 48);
        const py = ch * 0.52 + Math.sin(i * 0.45 - localTime * 5.2) * (ch * 0.16) + Math.cos(i * 1.1 + localTime * 2.1) * (ch * 0.06);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Bars on right
      for (let b = 0; b < 5; b++) {
        const bh = 16 + ((Math.sin(localTime * 4 + b * 1.4) * 0.5 + 0.5) * 32);
        ctx.fillStyle = b === 4 && alarmOn ? '#ff3344' : activeAccent;
        ctx.fillRect(28 + b * 24, ch - 20 - bh * 0.4, 16, bh * 0.4);
      }
    } else if (mode === 'countdown') {
      const val = Math.max(0, Math.ceil(9 - (localTime % 9)));
      ctx.strokeStyle = '#ffd84a';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(cw * 0.5, ch * 0.58, ch * 0.25, -Math.PI * 0.5, -Math.PI * 0.5 + ((localTime * 1.5) % 1) * Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = `800 ${Math.round(ch * 0.34)}px "Bahnschrift", sans-serif`;
      ctx.fillText(String(val), cw * 0.5, ch * 0.60);
    } else {
      // CCTV / blueprint schematic
      ctx.strokeStyle = activeAccent;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(24, 64, cw - 48, ch - 112);
      const scanX = 24 + ((localTime * 120) % (cw - 48));
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.moveTo(scanX, 64);
      ctx.lineTo(scanX, ch - 48);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '700 18px monospace';
      const sec = Math.floor(localTime).toString().padStart(2, '0');
      const frm = String(frameIndex % 30).padStart(2, '0');
      ctx.fillText(`00:00:${sec}:${frm}  SIG:${Math.round(92 + rng() * 6)}%`, 26, ch - 22);
    }

    tex.needsUpdate = true;
  };

  draw(0, 0, null);

  return {
    group,
    mesh: screenMesh,
    canvas,
    texture: tex,
    update: draw
  };
}

export function registerHeroProp(heroProps, obj, opts = {}) {
  addHeroOutline(obj, {
    scale: opts.scale ?? 0.024,
    opacity: opts.opacity ?? 0.80,
    color: opts.color ?? 0x231a17
  });
  heroProps.push(obj);
  return obj;
}

export function createPipeRun(points, radius = 0.055, matOrOpts = {}, bevelSteps = 14) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const geo = new THREE.TubeGeometry(curve, bevelSteps, radius, 12, false);
  const mat = matOrOpts?.isMaterial ? matOrOpts : createPaintedMaterial({
    color: '#6e7682',
    pattern: 'metal-panels',
    roughness: 0.42,
    metalness: 0.45,
    dabs: 320,
    ...matOrOpts
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createDeskChair(seed = 11, seatColor = '#3f5168') {
  const g = new THREE.Group();
  const frameMat = createPaintedMaterial({ color: '#2b303a', roughness: 0.5, metalness: 0.35, seed, dabs: 300 });
  const padMat = createPaintedMaterial({ color: seatColor, roughness: 0.72, seed: seed + 1, dabs: 320 });

  const seat = createBevelBoxMesh(0.46, 0.07, 0.46, padMat, 0.05);
  seat.position.y = 0.46;
  const back = createBevelBoxMesh(0.44, 0.44, 0.07, padMat, 0.05);
  back.position.set(0, 0.72, -0.20);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.38, 10), frameMat);
  stem.position.y = 0.24;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.05, 12), frameMat);
  base.position.y = 0.03;

  g.add(seat, back, stem, base);
  return g;
}

export function createCoffeeMug(seed = 21, color = '#d9483b') {
  const g = new THREE.Group();
  const mat = createPaintedMaterial({ color, roughness: 0.42, seed, dabs: 300 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.10, 12), mat);
  body.position.y = 0.05;
  body.castShadow = true;
  const coffee = new THREE.Mesh(
    new THREE.CylinderGeometry(0.038, 0.038, 0.01, 10),
    new THREE.MeshStandardMaterial({ color: 0x2c1b12, roughness: 0.25 })
  );
  coffee.position.y = 0.095;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 8, 12, Math.PI), mat);
  handle.rotation.z = -Math.PI * 0.5;
  handle.position.set(0.045, 0.052, 0);
  g.add(body, coffee, handle);
  return g;
}

export function createVelvetRopePost(seed = 31, postColor = '#d4a644', ropeColor = '#9b1c26') {
  const g = new THREE.Group();
  const brassMat = createPaintedMaterial({ color: postColor, roughness: 0.3, metalness: 0.72, seed, dabs: 300 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.05, 16), brassMat);
  base.position.y = 0.025;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.88, 12), brassMat);
  pole.position.y = 0.46;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), brassMat);
  finial.position.y = 0.92;
  pole.castShadow = true;
  base.castShadow = true;
  g.add(base, pole, finial);
  return { group: g, ropeColor };
}

export function createVelvetRopeSpan(p1, p2, ropeColor = '#9b1c26', seed = 32) {
  const mid = [
    (p1[0] + p2[0]) * 0.5,
    (p1[1] + p2[1]) * 0.5 - 0.18,
    (p1[2] + p2[2]) * 0.5
  ];
  return createPipeRun([p1, mid, p2], 0.022, { color: ropeColor, pattern: 'none', roughness: 0.78, metalness: 0.02, seed }, 14);
}

export function createWallPoster(opts = {}) {
  const {
    width = 0.72,
    height = 0.96,
    bg = '#e7ddc6',
    accent = '#2b4d6e',
    title = 'EXHIBIT',
    seed = 44
  } = opts;
  return createSignMesh({
    text: title,
    subtext: opts.subtext || '',
    width,
    height,
    depth: 0.03,
    bgColor: bg,
    borderColor: '#231a17',
    textColor: '#231a17',
    accentColor: accent,
    seed
  });
}

export function createVentGrille(width = 0.55, height = 0.35, seed = 55) {
  const g = new THREE.Group();
  const metal = createPaintedMaterial({ color: '#7a828c', pattern: 'metal-panels', roughness: 0.45, metalness: 0.4, seed, dabs: 300 });
  const dark = createPaintedMaterial({ color: '#1b1f26', roughness: 0.85, seed: seed + 1, dabs: 300 });
  const frame = createBevelBoxMesh(width, height, 0.04, metal, 0.05);
  g.add(frame);
  const slats = 4;
  for (let i = 0; i < slats; i++) {
    const slat = createBevelBoxMesh(width * 0.82, height * 0.09, 0.05, dark, 0.04);
    slat.position.y = lerp(-height * 0.30, height * 0.30, i / (slats - 1));
    slat.position.z = 0.008;
    g.add(slat);
  }
  return g;
}

export function createWarningStripe(width = 4.0, height = 0.16, seed = 66) {
  const canvas = createCanvas2D(512, 64);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e6b828';
  ctx.fillRect(0, 0, 512, 64);
  ctx.fillStyle = '#231a17';
  for (let x = -64; x < 576; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 24, 64);
    ctx.lineTo(x + 56, 0);
    ctx.lineTo(x + 32, 0);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(Math.max(1, Math.round(width * 1.5)), 1);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 });
  const mesh = new THREE.Mesh(makeRoundedBox(width, height, 0.03, 0.05), mat);
  mesh.receiveShadow = true;
  return mesh;
}

export function createPottedPlant(seed = 77) {
  const g = new THREE.Group();
  const rng = mulberry32(seed);
  const potMat = createPaintedMaterial({ color: '#9c5a3c', roughness: 0.72, seed, dabs: 300 });
  const leafMat = createPaintedMaterial({ color: '#3b7d48', roughness: 0.65, seed: seed + 1, dabs: 300 });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.26, 12), potMat);
  pot.position.y = 0.13;
  pot.castShadow = true;
  g.add(pot);

  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + rng() * 0.4;
    const leaf = createBevelBoxMesh(0.12, 0.26 + rng() * 0.12, 0.04, leafMat, 0.05);
    leaf.position.set(Math.cos(angle) * 0.08, 0.34 + rng() * 0.08, Math.sin(angle) * 0.08);
    leaf.rotation.set((rng() - 0.5) * 0.4, angle, (rng() - 0.5) * 0.5);
    g.add(leaf);
  }
  return g;
}

export function disposeObjectTree(root) {
  if (!root) return;
  const geos = new Set();
  const mats = new Set();
  root.traverse((obj) => {
    if (obj.geometry) geos.add(obj.geometry);
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => mats.add(m));
      else mats.add(obj.material);
    }
  });
  for (const g of geos) g.dispose?.();
  for (const m of mats) {
    m.map?.dispose?.();
    m.normalMap?.dispose?.();
    m.emissiveMap?.dispose?.();
    m.dispose?.();
  }
}
