import * as THREE from 'three';
import { mulberry32, hashString } from '../prng.js';
import { clamp } from '../easing.js';

const TEXTURE_CACHE = new Map();

function createCanvas(size) {
  if (typeof OffscreenCanvas !== 'undefined' && typeof document === 'undefined') {
    return new OffscreenCanvas(size, size);
  }
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

function parseColorToRgb(color) {
  const c = new THREE.Color(color ?? 0xb8b2a6);
  return {
    r: Math.round(clamp(c.r, 0, 1) * 255),
    g: Math.round(clamp(c.g, 0, 1) * 255),
    b: Math.round(clamp(c.b, 0, 1) * 255),
    c
  };
}

function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn: h = (gn - bn) / d + (gn < bn ? 6 : 0); break;
      case gn: h = (bn - rn) / d + 2; break;
      case bn: h = (rn - gn) / d + 4; break;
    }
    h /= 6;
  }
  return { h, s, l };
}

function hslToCss(h, s, l, a = 1) {
  const hh = (((h % 1) + 1) % 1) * 360;
  const ss = clamp(s, 0, 1) * 100;
  const ll = clamp(l, 0, 1) * 100;
  return `hsla(${hh.toFixed(1)}, ${ss.toFixed(1)}%, ${ll.toFixed(1)}%, ${clamp(a, 0, 1).toFixed(3)})`;
}

function drawJitteredPolyline(ctx, pts, rng, jitterPx, strokeStyle, lineWidth) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const [px, py] = pts[i];
    const jx = px + (rng() * 2 - 1) * jitterPx;
    const jy = py + (rng() * 2 - 1) * jitterPx;
    if (i === 0) ctx.moveTo(jx, jy);
    else ctx.lineTo(jx, jy);
  }
  ctx.stroke();
  ctx.restore();
}

function drawPatternLayer(ctx, size, pattern, baseHsl, patternColor, rng) {
  if (!pattern || pattern === 'none') return;
  const patRgb = patternColor ? parseColorToRgb(patternColor) : null;
  const patHsl = patRgb ? rgbToHsl(patRgb.r, patRgb.g, patRgb.b) : {
    h: baseHsl.h,
    s: clamp(baseHsl.s * 0.9, 0, 1),
    l: clamp(baseHsl.l * 0.68, 0.05, 0.85)
  };
  const mortarCss = hslToCss(patHsl.h, patHsl.s, clamp(patHsl.l * 0.82, 0.04, 0.7), 0.55);
  const scale = size / 1024;

  if (pattern === 'cinder-block' || pattern === 'brick') {
    const rows = pattern === 'brick' ? 12 : 8;
    const cols = pattern === 'brick' ? 6 : 4;
    const rowH = size / rows;
    const colW = size / cols;
    const lw = (pattern === 'brick' ? 5 : 7) * scale;

    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const offset = (r % 2) * (colW * 0.5);
      // Subtle per-block tone variation
      for (let c = -1; c <= cols; c++) {
        const x = c * colW + offset;
        const deltaL = (rng() * 2 - 1) * 0.045;
        ctx.fillStyle = hslToCss(baseHsl.h, baseHsl.s, clamp(baseHsl.l + deltaL, 0.04, 0.95), 0.25);
        ctx.fillRect(x + lw * 0.5, y + lw * 0.5, colW - lw, rowH - lw);
      }
      // Horizontal mortar line (jittered segments)
      const pts = [];
      const steps = 16;
      for (let s = 0; s <= steps; s++) {
        pts.push([(s / steps) * size, y]);
      }
      drawJitteredPolyline(ctx, pts, rng, 1.6 * scale, mortarCss, lw);
      for (let c = 0; c <= cols; c++) {
        const vx = ((c * colW + offset) % size + size) % size;
        drawJitteredPolyline(ctx, [[vx, y], [vx, y + rowH * 0.5], [vx, y + rowH]], rng, 1.4 * scale, mortarCss, lw);
      }
    }
  } else if (pattern === 'tile-grid') {
    const grid = 8;
    const step = size / grid;
    const lw = 5 * scale;
    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        const dl = (rng() * 2 - 1) * 0.035;
        ctx.fillStyle = hslToCss(baseHsl.h, baseHsl.s, clamp(baseHsl.l + dl, 0.05, 0.95), 0.22);
        ctx.fillRect(c * step + lw, r * step + lw, step - lw * 2, step - lw * 2);
      }
    }
    for (let i = 0; i <= grid; i++) {
      const p = i * step;
      drawJitteredPolyline(ctx, [[0, p], [size * 0.5, p], [size, p]], rng, 1.1 * scale, mortarCss, lw);
      drawJitteredPolyline(ctx, [[p, 0], [p, size * 0.5], [p, size]], rng, 1.1 * scale, mortarCss, lw);
    }
  } else if (pattern === 'checkerboard') {
    const grid = 8;
    const step = size / grid;
    const altCss = patRgb
      ? hslToCss(patHsl.h, patHsl.s, patHsl.l, 0.85)
      : hslToCss(baseHsl.h, baseHsl.s * 0.85, clamp(baseHsl.l > 0.5 ? baseHsl.l - 0.22 : baseHsl.l + 0.22, 0.05, 0.92), 0.82);
    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        if ((r + c) % 2 === 1) {
          ctx.fillStyle = altCss;
          ctx.fillRect(c * step, r * step, step, step);
        }
        // Subtle dab inside square
        ctx.fillStyle = hslToCss(baseHsl.h, baseHsl.s, clamp(baseHsl.l + (rng() - 0.5) * 0.05, 0.05, 0.95), 0.14);
        ctx.beginPath();
        ctx.ellipse(
          (c + 0.5) * step,
          (r + 0.5) * step,
          step * 0.36,
          step * 0.28,
          rng() * Math.PI,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }
    for (let i = 0; i <= grid; i++) {
      const p = i * step;
      drawJitteredPolyline(ctx, [[0, p], [size, p]], rng, 0.9 * scale, 'rgba(35,26,23,0.22)', 2.5 * scale);
      drawJitteredPolyline(ctx, [[p, 0], [p, size]], rng, 0.9 * scale, 'rgba(35,26,23,0.22)', 2.5 * scale);
    }
  } else if (pattern === 'wood-planks') {
    const planks = 6;
    const plankH = size / planks;
    for (let r = 0; r < planks; r++) {
      const y = r * plankH;
      const dl = (rng() * 2 - 1) * 0.05;
      ctx.fillStyle = hslToCss(baseHsl.h, baseHsl.s, clamp(baseHsl.l + dl, 0.05, 0.9), 0.28);
      ctx.fillRect(0, y, size, plankH);
      // Wood grain lines
      for (let g = 0; g < 6; g++) {
        const gy = y + (0.12 + 0.76 * (g / 5)) * plankH;
        const pts = [];
        for (let s = 0; s <= 12; s++) {
          const wave = Math.sin(s * 0.7 + r * 2.1 + g) * 4 * scale;
          pts.push([(s / 12) * size, gy + wave]);
        }
        drawJitteredPolyline(ctx, pts, rng, 1.3 * scale, hslToCss(patHsl.h, patHsl.s, clamp(baseHsl.l - 0.12, 0.04, 0.8), 0.24), 2.2 * scale);
      }
      drawJitteredPolyline(ctx, [[0, y], [size * 0.5, y], [size, y]], rng, 1.2 * scale, 'rgba(35,26,23,0.52)', 4 * scale);
      const joinX = ((r * 0.37 + 0.25) % 1) * size;
      drawJitteredPolyline(ctx, [[joinX, y], [joinX, y + plankH]], rng, 1.0 * scale, 'rgba(35,26,23,0.48)', 3.5 * scale);
    }
  } else if (pattern === 'metal-panels') {
    const cols = 4;
    const rows = 4;
    const cw = size / cols;
    const rh = size / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cw;
        const y = r * rh;
        const dl = (rng() * 2 - 1) * 0.04;
        ctx.fillStyle = hslToCss(baseHsl.h, baseHsl.s, clamp(baseHsl.l + dl, 0.05, 0.92), 0.25);
        ctx.fillRect(x + 2 * scale, y + 2 * scale, cw - 4 * scale, rh - 4 * scale);
        // Corner rivets
        const margin = 18 * scale;
        const rivets = [
          [x + margin, y + margin],
          [x + cw - margin, y + margin],
          [x + margin, y + rh - margin],
          [x + cw - margin, y + rh - margin]
        ];
        for (const [rx, ry] of rivets) {
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.beginPath();
          ctx.arc(rx - 1.5 * scale, ry - 1.5 * scale, 5 * scale, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(35,26,23,0.58)';
          ctx.beginPath();
          ctx.arc(rx, ry, 4.5 * scale, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    for (let i = 0; i <= cols; i++) {
      drawJitteredPolyline(ctx, [[i * cw, 0], [i * cw, size]], rng, 0.8 * scale, 'rgba(35,26,23,0.52)', 3.5 * scale);
    }
    for (let j = 0; j <= rows; j++) {
      drawJitteredPolyline(ctx, [[0, j * rh], [size, j * rh]], rng, 0.8 * scale, 'rgba(35,26,23,0.52)', 3.5 * scale);
    }
  } else if (pattern === 'soil-strata') {
    const strata = 5;
    const bandH = size / strata;
    for (let s = 0; s < strata; s++) {
      const y0 = s * bandH;
      const y1 = (s + 1) * bandH;
      const pts = [];
      const steps = 16;
      for (let i = 0; i <= steps; i++) {
        const px = (i / steps) * size;
        const py = y0 + Math.sin(i * 0.6 + s * 1.9) * 14 * scale;
        pts.push([px, py]);
      }
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, y1 + 20 * scale);
      for (const [px, py] of pts) ctx.lineTo(px, py);
      ctx.lineTo(size, y1 + 20 * scale);
      ctx.closePath();
      const dl = (s - 2) * -0.045 + (rng() - 0.5) * 0.03;
      ctx.fillStyle = hslToCss(baseHsl.h, baseHsl.s, clamp(baseHsl.l + dl, 0.06, 0.88), 0.45);
      ctx.fill();
      ctx.restore();

      // Pebbles inside band
      const pebbleCount = 16;
      for (let p = 0; p < pebbleCount; p++) {
        const px = rng() * size;
        const py = y0 + 24 * scale + rng() * (bandH - 40 * scale);
        const rx = (6 + rng() * 14) * scale;
        const ry = (4 + rng() * 9) * scale;
        const rot = rng() * Math.PI;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(rot);
        ctx.fillStyle = hslToCss(baseHsl.h, clamp(baseHsl.s * 0.7, 0, 1), clamp(baseHsl.l + (rng() - 0.5) * 0.16, 0.06, 0.9), 0.68);
        ctx.strokeStyle = 'rgba(35,26,23,0.48)';
        ctx.lineWidth = 2 * scale;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      if (s > 0) {
        drawJitteredPolyline(ctx, pts, rng, 2.5 * scale, 'rgba(35,26,23,0.62)', 3.5 * scale);
      }
    }
  }
}

function buildSobelNormalTexture(srcCanvas, size, strength = 2.0) {
  const srcCtx = srcCanvas.getContext('2d');
  const imgData = srcCtx.getImageData(0, 0, size, size).data;
  const lum = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    const o = i * 4;
    lum[i] = (0.299 * imgData[o] + 0.587 * imgData[o + 1] + 0.114 * imgData[o + 2]) / 255;
  }

  const outBytes = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const tl = lum[ym * size + xm];
      const t  = lum[ym * size + x];
      const tr = lum[ym * size + xp];
      const l  = lum[y * size + xm];
      const r  = lum[y * size + xp];
      const bl = lum[yp * size + xm];
      const b  = lum[yp * size + x];
      const br = lum[yp * size + xp];

      const gx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const gy = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -gx * strength;
      let ny = -gy * strength;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * size + x) * 4;
      outBytes[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      outBytes[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      outBytes[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      outBytes[idx + 3] = 255;
    }
  }

  const nCanvas = createCanvas(size);
  const nCtx = nCanvas.getContext('2d');
  const nImg = nCtx.createImageData(size, size);
  nImg.data.set(outBytes);
  nCtx.putImageData(nImg, 0, 0);

  const normalMap = new THREE.CanvasTexture(nCanvas);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.needsUpdate = true;
  return normalMap;
}

export function createPaintedTexture(opts = {}) {
  const size = opts.size === 2048 ? 2048 : 1024;
  const seed = (opts.seed ?? hashString(JSON.stringify({
    color: opts.color ?? '#b8b2a6',
    pattern: opts.pattern ?? 'none'
  }))) >>> 0;
  const dabCount = Math.round(clamp(opts.dabs ?? 750, 300, 1500));
  const pattern = opts.pattern ?? 'none';
  const cracks = opts.cracks ?? 3;
  const wantNormal = Boolean(opts.normalMap);
  const repeat = opts.repeat ?? [1, 1];
  const baseRgb = parseColorToRgb(opts.color ?? '#b8b2a6');

  const cacheKey = JSON.stringify({
    r: baseRgb.r,
    g: baseRgb.g,
    b: baseRgb.b,
    size,
    seed,
    pattern,
    patternColor: opts.patternColor ?? null,
    dabs: dabCount,
    cracks,
    normalMap: wantNormal,
    repeat,
    grime: opts.grime ?? true
  });

  if (TEXTURE_CACHE.has(cacheKey)) {
    return TEXTURE_CACHE.get(cacheKey);
  }

  const rng = mulberry32(seed);
  const canvas = createCanvas(size);
  const ctx = canvas.getContext('2d');
  const baseHsl = rgbToHsl(baseRgb.r, baseRgb.g, baseRgb.b);
  const scale = size / 1024;

  // 1. Base color fill
  ctx.fillStyle = `rgb(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b})`;
  ctx.fillRect(0, 0, size, size);

  // 2. Brush layer: 300-1500 rotated elliptical soft brush dabs (±6% hue/value, 2-8% opacity)
  for (let i = 0; i < dabCount; i++) {
    const cx = rng() * size;
    const cy = rng() * size;
    const rx = (28 + rng() * 96) * scale;
    const ry = (10 + rng() * 36) * scale;
    const rot = rng() * Math.PI * 2;
    const hueShift = (rng() * 2 - 1) * 0.06;
    const valShift = (rng() * 2 - 1) * 0.06;
    const alpha = 0.02 + rng() * 0.06;

    const h = baseHsl.h + hueShift;
    const l = clamp(baseHsl.l + valShift, 0.02, 0.98);
    const grad = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
    grad.addColorStop(0, hslToCss(h, baseHsl.s, l, alpha));
    grad.addColorStop(0.7, hslToCss(h, baseHsl.s, l, alpha * 0.55));
    grad.addColorStop(1, hslToCss(h, baseHsl.s, l, 0));

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 3. Pattern layer
  drawPatternLayer(ctx, size, pattern, baseHsl, opts.patternColor, rng);

  // 4. Grime / AO layer near borders & bottom edge
  if (opts.grime !== false) {
    const edgeDabs = Math.round(90 * scale);
    for (let i = 0; i < edgeDabs; i++) {
      const alongBottom = i < edgeDabs * 0.6;
      const cx = alongBottom ? rng() * size : (rng() < 0.5 ? rng() * 0.12 * size : size - rng() * 0.12 * size);
      const cy = alongBottom ? size - rng() * 0.22 * size : rng() * size;
      const rx = (45 + rng() * 90) * scale;
      const alpha = 0.03 + rng() * 0.05;
      const grad = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
      grad.addColorStop(0, `rgba(25, 19, 17, ${alpha.toFixed(3)})`);
      grad.addColorStop(1, 'rgba(25, 19, 17, 0)');
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    const bottomGrad = ctx.createLinearGradient(0, size * 0.75, 0, size);
    bottomGrad.addColorStop(0, 'rgba(22, 16, 14, 0)');
    bottomGrad.addColorStop(1, 'rgba(22, 16, 14, 0.16)');
    ctx.fillStyle = bottomGrad;
    ctx.fillRect(0, size * 0.75, size, size * 0.25);
  }

  // 5. Ink accents: jittered #231a17 cracks/seams
  const crackCount = typeof cracks === 'number' ? cracks : cracks ? 4 : 0;
  for (let c = 0; c < crackCount; c++) {
    let x = (0.1 + rng() * 0.8) * size;
    let y = (0.1 + rng() * 0.8) * size;
    let angle = rng() * Math.PI * 2;
    const segs = 5 + Math.floor(rng() * 5);
    const pts = [[x, y]];
    for (let s = 0; s < segs; s++) {
      angle += (rng() - 0.5) * 0.9;
      const len = (18 + rng() * 34) * scale;
      x += Math.cos(angle) * len;
      y += Math.sin(angle) * len;
      pts.push([x, y]);
    }
    drawJitteredPolyline(ctx, pts, rng, 1.5 * scale, 'rgba(35, 26, 23, 0.42)', 2.1 * scale);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  if (Array.isArray(repeat)) {
    map.repeat.set(repeat[0] ?? 1, repeat[1] ?? 1);
  }
  map.anisotropy = 4;
  map.needsUpdate = true;

  const result = { map };
  if (wantNormal) {
    result.normalMap = buildSobelNormalTexture(canvas, size, opts.normalStrength ?? 2.0);
    if (Array.isArray(repeat)) {
      result.normalMap.repeat.set(repeat[0] ?? 1, repeat[1] ?? 1);
    }
  }

  TEXTURE_CACHE.set(cacheKey, result);
  return result;
}

export function createPaintedMaterial(opts = {}) {
  const tex = opts.map
    ? { map: opts.map, normalMap: opts.normalMap }
    : createPaintedTexture(opts);

  const matOpts = {
    map: tex.map,
    roughness: clamp(opts.roughness ?? 0.72, 0.05, 1.0),
    metalness: clamp(opts.metalness ?? 0.06, 0.0, 1.0)
  };

  if (tex.normalMap) {
    matOpts.normalMap = tex.normalMap;
    matOpts.normalScale = opts.normalScale instanceof THREE.Vector2
      ? opts.normalScale
      : new THREE.Vector2(opts.normalScale ?? 0.45, opts.normalScale ?? 0.45);
  }
  if (opts.emissive !== undefined) matOpts.emissive = new THREE.Color(opts.emissive);
  if (opts.emissiveIntensity !== undefined) matOpts.emissiveIntensity = opts.emissiveIntensity;
  if (opts.emissiveMap !== undefined) matOpts.emissiveMap = opts.emissiveMap;
  if (opts.transparent !== undefined) matOpts.transparent = opts.transparent;
  if (opts.opacity !== undefined) matOpts.opacity = opts.opacity;
  if (opts.side !== undefined) matOpts.side = opts.side;
  if (opts.envMapIntensity !== undefined) matOpts.envMapIntensity = opts.envMapIntensity;

  return new THREE.MeshStandardMaterial(matOpts);
}

function buildExtrudedOutlineGeometry(srcGeo, amount) {
  const geo = srcGeo.clone();
  if (!geo.attributes.normal) {
    geo.computeVertexNormals();
  }
  const posAttr = geo.attributes.position;
  const normAttr = geo.attributes.normal;
  if (!posAttr || !normAttr) return geo;

  // Average normals at shared positions so hard-edged bevels stay welded cleanly
  const accum = new Map();
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const key = `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`;
    let entry = accum.get(key);
    if (!entry) {
      entry = [0, 0, 0];
      accum.set(key, entry);
    }
    entry[0] += normAttr.getX(i);
    entry[1] += normAttr.getY(i);
    entry[2] += normAttr.getZ(i);
  }

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const key = `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`;
    const avg = accum.get(key);
    let nx = avg[0];
    let ny = avg[1];
    let nz = avg[2];
    const len = Math.hypot(nx, ny, nz);
    if (len > 1e-6) {
      nx /= len;
      ny /= len;
      nz /= len;
      posAttr.setXYZ(i, x + nx * amount, y + ny * amount, z + nz * amount);
    }
  }
  posAttr.needsUpdate = true;
  geo.computeBoundingSphere();
  return geo;
}

export function addHeroOutline(target, opts = {}) {
  const scalePct = clamp(opts.scale ?? 0.022, 0.015, 0.03);
  const opacity = clamp(opts.opacity ?? 0.78, 0.60, 0.90);
  const color = opts.color ?? 0x231a17;

  const meshes = [];
  target.traverse((obj) => {
    if (obj.isMesh && !obj.userData?.isHeroOutline && !obj.userData?.noOutline) {
      meshes.push(obj);
    }
  });

  const outlineMat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.BackSide,
    transparent: true,
    opacity,
    depthWrite: true
  });

  for (const mesh of meshes) {
    // Avoid duplicating outlines if called repeatedly on cached prop
    const already = mesh.children.some((c) => c.userData?.isHeroOutline);
    if (already || !mesh.geometry) continue;

    mesh.geometry.computeBoundingBox();
    const box = mesh.geometry.boundingBox;
    const size = new THREE.Vector3();
    if (box) box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 0.08);
    const extrudeAmount = maxDim * scalePct;

    const outlineGeo = buildExtrudedOutlineGeometry(mesh.geometry, extrudeAmount);
    const outlineMesh = new THREE.Mesh(outlineGeo, outlineMat);
    outlineMesh.name = `${mesh.name || 'prop'}_heroOutline`;
    outlineMesh.userData.isHeroOutline = true;
    outlineMesh.castShadow = false;
    outlineMesh.receiveShadow = false;
    mesh.add(outlineMesh);
  }

  if (target.isGroup) {
    return target;
  }
  const wrapper = target.parent?.isGroup ? target.parent : new THREE.Group();
  if (!target.parent) {
    wrapper.add(target);
  }
  return wrapper;
}

const _worldPos = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _camUp = new THREE.Vector3();
const _worldOffset = new THREE.Vector3();
const _parentQuat = new THREE.Quaternion();
const _parentScale = new THREE.Vector3();
const _localOffset = new THREE.Vector3();

export function applyInkBoil(group, frameIndex, seed, camera) {
  if (!group) return;

  const outlines = [];
  group.traverse((obj) => {
    if (obj.userData?.isHeroOutline) {
      outlines.push(obj);
    }
  });

  const isBoilFrame = (frameIndex % 3) === 0;
  if (!isBoilFrame) {
    for (const o of outlines) {
      o.position.set(0, 0, 0);
    }
    if (outlines.length === 0 && group.userData._boilOffset) {
      group.position.sub(group.userData._boilOffset);
      group.userData._boilOffset.set(0, 0, 0);
    }
    return;
  }

  const boilTick = Math.floor(frameIndex / 3);
  const rng = mulberry32(((seed >>> 0) ^ Math.imul(boilTick + 1, 0x9E3779B1)) >>> 0);
  const dxPx = (rng() > 0.5 ? 1 : -1) * (0.65 + rng() * 0.35);
  const dyPx = (rng() > 0.5 ? 1 : -1) * (0.65 + rng() * 0.35);

  group.updateMatrixWorld(true);
  group.getWorldPosition(_worldPos);

  let pxToWorld = 0.0022;
  if (camera) {
    const dist = Math.max(0.2, _worldPos.distanceTo(camera.position));
    const fovRad = THREE.MathUtils.degToRad(camera.fov || 45);
    const viewHeightWorld = 2 * Math.tan(fovRad * 0.5) * dist;
    pxToWorld = viewHeightWorld / 1920;
    _camRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
    _camUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
  } else {
    _camRight.set(1, 0, 0);
    _camUp.set(0, 1, 0);
  }

  _worldOffset
    .copy(_camRight).multiplyScalar(dxPx * pxToWorld)
    .addScaledVector(_camUp, dyPx * pxToWorld);

  if (outlines.length > 0) {
    for (const o of outlines) {
      if (o.parent) {
        o.parent.getWorldQuaternion(_parentQuat);
        o.parent.getWorldScale(_parentScale);
        _localOffset.copy(_worldOffset).applyQuaternion(_parentQuat.invert());
        _localOffset.set(
          _localOffset.x / (Math.abs(_parentScale.x) > 1e-5 ? _parentScale.x : 1),
          _localOffset.y / (Math.abs(_parentScale.y) > 1e-5 ? _parentScale.y : 1),
          _localOffset.z / (Math.abs(_parentScale.z) > 1e-5 ? _parentScale.z : 1)
        );
        o.position.copy(_localOffset);
      }
    }
  } else {
    if (!group.userData._boilOffset) {
      group.userData._boilOffset = new THREE.Vector3();
    } else {
      group.position.sub(group.userData._boilOffset);
    }
    if (group.parent) {
      group.parent.getWorldQuaternion(_parentQuat);
      _localOffset.copy(_worldOffset).applyQuaternion(_parentQuat.invert());
    } else {
      _localOffset.copy(_worldOffset);
    }
    group.userData._boilOffset.copy(_localOffset);
    group.position.add(_localOffset);
  }
}
