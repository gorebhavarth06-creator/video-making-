import * as THREE from 'three';
import { clamp } from '../easing.js';
import { getFaceTexture } from './faces.js';

export const STICKMAN_H = 0.42; // ~3H ≈ 1.26 m total height
const INK_HEX = 0x231a17;
const INK_CSS = '#231a17';

const HEAD_VERT = /* glsl */ `
varying vec2 vNormPos;
void main() {
  vNormPos = uv * 2.0 - 1.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const HEAD_FRAG = /* glsl */ `
uniform vec2 uKeyDir2D;
uniform vec3 uAmbientColor;
varying vec2 vNormPos;

void main() {
  vec3 baseWhite = vec3(0.984, 0.984, 0.976); // #fbfbf9
  vec3 crescentCol = vec3(0.847, 0.851, 0.886); // #d8d9e2

  float ndl = dot(vNormPos, normalize(uKeyDir2D));
  // 25% shadow crescent on the side away from key light
  float shadowMask = smoothstep(-0.18, -0.58, ndl);
  vec3 col = mix(baseWhite, crescentCol, shadowMask);

  // Tiny soft highlight on the lit upper side
  float hlDist = length(vNormPos - normalize(uKeyDir2D) * 0.45);
  float hl = smoothstep(0.24, 0.04, hlDist) * 0.06;
  col += vec3(hl);

  // Ambient tint clamped so shadowed fill drops at most 35%
  vec3 clampedAmb = max(uAmbientColor, vec3(0.65));
  col *= mix(vec3(1.0), clampedAmb, 0.65);

  gl_FragColor = vec4(col, 1.0);
}
`;

const BODY_VERT = /* glsl */ `
varying vec2 vNormPos;
varying vec2 vUv;
void main() {
  vUv = uv;
  vNormPos = uv * 2.0 - 1.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const BODY_FRAG = /* glsl */ `
uniform vec3 uOutfitColor;
uniform vec2 uKeyDir2D;
uniform vec3 uAmbientColor;
uniform sampler2D uDetailMap;
uniform float uHasDetails;
varying vec2 vNormPos;
varying vec2 vUv;

void main() {
  // 10% darker vertical gradient toward bottom
  float grad = mix(0.90, 1.02, clamp(vUv.y, 0.0, 1.0));
  vec3 col = uOutfitColor * grad;

  // Light/shadow side split aligned to screen-projected key light
  float ndl = dot(vNormPos, normalize(uKeyDir2D));
  float shade = mix(0.84, 1.05, smoothstep(-0.55, 0.45, ndl));
  col *= shade;

  // Ambient tint clamped so total drop <= 35%
  vec3 clampedAmb = max(uAmbientColor, vec3(0.65));
  col *= mix(vec3(1.0), clampedAmb, 0.65);

  if (uHasDetails > 0.5) {
    vec4 det = texture2D(uDetailMap, vUv);
    col = mix(col, det.rgb, det.a);
  }

  gl_FragColor = vec4(col, 1.0);
}
`;

const HAIR_VERT = /* glsl */ `
varying vec2 vNormPos;
void main() {
  vNormPos = uv * 2.0 - 1.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const HAIR_FRAG = /* glsl */ `
uniform vec3 uFillColor;
uniform vec2 uKeyDir2D;
uniform vec3 uAmbientColor;
varying vec2 vNormPos;

void main() {
  float ndl = dot(vNormPos, normalize(uKeyDir2D));
  float shade = mix(0.82, 1.08, smoothstep(-0.5, 0.5, ndl));
  vec3 col = uFillColor * shade;
  vec3 clampedAmb = max(uAmbientColor, vec3(0.65));
  col *= mix(vec3(1.0), clampedAmb, 0.65);
  gl_FragColor = vec4(col, 1.0);
}
`;

const CONTOUR_OUTLINE_VERT = /* glsl */ `
attribute vec2 aNormal2D;
attribute float aSide;
uniform vec2 uResolution;
uniform float uOutlinePx;
varying vec2 vNormalScreen;
varying float vSide;

void main() {
  vec4 clip0 = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  vec4 clip1 = projectionMatrix * modelViewMatrix * vec4(position + vec3(aNormal2D * 0.02, 0.0), 1.0);

  vec2 ndc0 = clip0.xy / max(0.0001, clip0.w);
  vec2 ndc1 = clip1.xy / max(0.0001, clip1.w);
  vec2 pxDelta = (ndc1 - ndc0) * uResolution * 0.5;
  vec2 dirPx = length(pxDelta) > 1e-5 ? normalize(pxDelta) : normalize(aNormal2D);

  vNormalScreen = dirPx;
  vSide = aSide;

  vec2 offsetNdc = dirPx * (aSide * uOutlinePx) * (2.0 / uResolution);
  clip0.xy += offsetNdc * clip0.w;
  gl_Position = clip0;
}
`;

const CONTOUR_OUTLINE_FRAG = /* glsl */ `
uniform vec3 uInkColor;
uniform vec3 uPracticalColor;
uniform vec2 uPracticalDir2D;
uniform float uPracticalStrength;
varying vec2 vNormalScreen;
varying float vSide;

void main() {
  vec3 col = uInkColor;
  if (uPracticalStrength > 0.01 && vSide > 0.42) {
    float rimAlign = smoothstep(0.32, 0.88, dot(normalize(vNormalScreen), normalize(uPracticalDir2D)));
    float rimAmt = clamp(rimAlign * uPracticalStrength, 0.0, 0.92);
    col = mix(col, uPracticalColor, rimAmt);
  }
  gl_FragColor = vec4(col, 1.0);
}
`;

const BEZIER_LIMB_VERT = /* glsl */ `
attribute float aT;
attribute float aSide;
attribute float aCapEnd;
attribute float aCapAngle;
uniform vec2 uP0;
uniform vec2 uP1;
uniform vec2 uP2;
uniform vec2 uResolution;
uniform float uLimbPx;
uniform float uZOffset;
varying vec2 vNormalScreen;

void main() {
  float t = aT;
  float omt = 1.0 - t;
  vec2 pos2D = omt * omt * uP0 + 2.0 * omt * t * uP1 + t * t * uP2;
  vec2 tan2D = 2.0 * omt * (uP1 - uP0) + 2.0 * t * (uP2 - uP1);
  if (length(tan2D) < 1e-5) {
    tan2D = uP2 - uP0;
  }
  if (length(tan2D) < 1e-5) {
    tan2D = vec2(0.0, -1.0);
  }
  vec2 tanDir = normalize(tan2D);

  vec4 clip0 = projectionMatrix * modelViewMatrix * vec4(pos2D, uZOffset, 1.0);
  vec4 clip1 = projectionMatrix * modelViewMatrix * vec4(pos2D + tanDir * 0.02, uZOffset, 1.0);

  vec2 ndc0 = clip0.xy / max(0.0001, clip0.w);
  vec2 ndc1 = clip1.xy / max(0.0001, clip1.w);
  vec2 pxDelta = (ndc1 - ndc0) * uResolution * 0.5;
  vec2 tPx = length(pxDelta) > 1e-5 ? normalize(pxDelta) : normalize(tanDir);
  vec2 nPx = vec2(-tPx.y, tPx.x);

  float halfPx = uLimbPx * 0.5;
  vec2 offPx;
  if (abs(aCapEnd) > 0.5) {
    float c = cos(aCapAngle);
    float s = sin(aCapAngle);
    vec2 capDir = (aCapEnd < 0.0 ? -tPx : tPx) * c + nPx * s;
    offPx = capDir * (halfPx * aSide);
    vNormalScreen = capDir;
  } else {
    offPx = nPx * (halfPx * aSide);
    vNormalScreen = nPx * sign(aSide);
  }

  clip0.xy += offPx * (2.0 / uResolution) * clip0.w;
  gl_Position = clip0;
}
`;

const BEZIER_LIMB_FRAG = /* glsl */ `
uniform vec3 uInkColor;
uniform vec3 uPracticalColor;
uniform vec2 uPracticalDir2D;
uniform float uPracticalStrength;
varying vec2 vNormalScreen;

void main() {
  vec3 col = uInkColor;
  if (uPracticalStrength > 0.01) {
    float rimAlign = smoothstep(0.45, 0.92, dot(normalize(vNormalScreen), normalize(uPracticalDir2D)));
    col = mix(col, uPracticalColor, clamp(rimAlign * uPracticalStrength * 0.7, 0.0, 0.85));
  }
  gl_FragColor = vec4(col, 1.0);
}
`;

function normalizeShapeUVs(geo, minX, maxX, minY, maxY) {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const dx = Math.max(1e-5, maxX - minX);
  const dy = Math.max(1e-5, maxY - minY);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, (x - minX) / dx, (y - minY) / dy);
  }
  uv.needsUpdate = true;
}

function buildContourOutlineGeometry(shape, divisions = 48, zPos = 0) {
  let pts = shape.getPoints(divisions);
  if (pts.length > 2 && pts[0].distanceTo(pts[pts.length - 1]) < 1e-5) {
    pts = pts.slice(0, -1);
  }
  const n = pts.length;
  if (n < 3) return new THREE.BufferGeometry();

  // Compute signed area to determine winding (CCW > 0, CW < 0)
  let area2 = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    area2 += a.x * b.y - b.x * a.y;
  }
  const ccwSign = area2 >= 0 ? 1 : -1;

  const edgeNormals = new Array(n);
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const ex = b.x - a.x;
    const ey = b.y - a.y;
    const len = Math.hypot(ex, ey) || 1;
    // For CCW, outward normal is (ey, -ex)
    edgeNormals[i] = new THREE.Vector2((ey / len) * ccwSign, (-ex / len) * ccwSign);
  }

  const miters = new Array(n);
  for (let i = 0; i < n; i++) {
    const nPrev = edgeNormals[(i - 1 + n) % n];
    const nCurr = edgeNormals[i];
    const mx = nPrev.x + nCurr.x;
    const my = nPrev.y + nCurr.y;
    const mLen = Math.hypot(mx, my);
    if (mLen < 1e-4) {
      miters[i] = nCurr.clone();
    } else {
      const m = new THREE.Vector2(mx / mLen, my / mLen);
      const dot = Math.max(0.55, m.dot(nCurr));
      m.multiplyScalar(Math.min(1.8, 1.0 / dot));
      miters[i] = m;
    }
  }

  const positions = [];
  const normals2D = [];
  const sides = [];
  const indices = [];

  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const m = miters[i];
    // Inner vertex slightly tucked (-0.25) to avoid hairline AA seams
    positions.push(p.x, p.y, zPos);
    normals2D.push(m.x, m.y);
    sides.push(-0.25);

    // Outer vertex expanded by full outline width (+1.0)
    positions.push(p.x, p.y, zPos);
    normals2D.push(m.x, m.y);
    sides.push(1.0);
  }

  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    const i0 = i * 2;
    const o0 = i * 2 + 1;
    const i1 = next * 2;
    const o1 = next * 2 + 1;
    indices.push(i0, o0, o1);
    indices.push(i0, o1, i1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('aNormal2D', new THREE.Float32BufferAttribute(normals2D, 2));
  geo.setAttribute('aSide', new THREE.Float32BufferAttribute(sides, 1));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

function buildBezierLimbGeometry(segments = 16, capSegments = 8) {
  const positions = [];
  const aT = [];
  const aSide = [];
  const aCapEnd = [];
  const aCapAngle = [];
  const indices = [];

  // Main ribbon strip: (segments + 1) pairs of vertices
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    for (const s of [-1, 1]) {
      positions.push(0, 0, 0);
      aT.push(t);
      aSide.push(s);
      aCapEnd.push(0);
      aCapAngle.push(0);
    }
  }
  for (let i = 0; i < segments; i++) {
    const v0 = i * 2;
    const v1 = v0 + 1;
    const v2 = v0 + 2;
    const v3 = v0 + 3;
    indices.push(v0, v1, v3);
    indices.push(v0, v3, v2);
  }

  const addCap = (tVal, capEnd) => {
    const centerIdx = positions.length / 3;
    positions.push(0, 0, 0);
    aT.push(tVal);
    aSide.push(0);
    aCapEnd.push(capEnd);
    aCapAngle.push(0);

    const arcStart = positions.length / 3;
    for (let j = 0; j <= capSegments; j++) {
      const ang = -Math.PI * 0.5 + (j / capSegments) * Math.PI;
      positions.push(0, 0, 0);
      aT.push(tVal);
      aSide.push(1);
      aCapEnd.push(capEnd);
      aCapAngle.push(ang);
    }
    for (let j = 0; j < capSegments; j++) {
      indices.push(centerIdx, arcStart + j, arcStart + j + 1);
    }
  };

  addCap(0, -1);
  addCap(1, 1);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('aT', new THREE.Float32BufferAttribute(aT, 1));
  geo.setAttribute('aSide', new THREE.Float32BufferAttribute(aSide, 1));
  geo.setAttribute('aCapEnd', new THREE.Float32BufferAttribute(aCapEnd, 1));
  geo.setAttribute('aCapAngle', new THREE.Float32BufferAttribute(aCapAngle, 1));
  geo.setIndex(indices);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 5.0);
  return geo;
}

function createTorsoShape(bodyType, w, h) {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const shape = new THREE.Shape();

  if (bodyType === 'capsule' || bodyType === 'capsule-tall') {
    const r = Math.min(hw * 0.92, hh * 0.45);
    shape.moveTo(-hw, -hh + r);
    shape.lineTo(-hw, hh - r);
    shape.absarc(0, hh - r, hw, Math.PI, 0, true);
    shape.lineTo(hw, -hh + r);
    shape.absarc(0, -hh + r, hw, 0, Math.PI, true);
    shape.closePath();
    return shape;
  }

  if (bodyType === 'egg') {
    shape.moveTo(0, -hh);
    shape.bezierCurveTo(hw * 1.05, -hh, hw * 0.98, -hh * 0.1, hw * 0.72, hh * 0.65);
    shape.bezierCurveTo(hw * 0.52, hh * 1.0, -hw * 0.52, hh * 1.0, -hw * 0.72, hh * 0.65);
    shape.bezierCurveTo(-hw * 0.98, -hh * 0.1, -hw * 1.05, -hh, 0, -hh);
    shape.closePath();
    return shape;
  }

  // Default: 'bean' (slightly wider rounded bottom, gentle taper at shoulders)
  shape.moveTo(0, -hh);
  shape.bezierCurveTo(hw * 1.08, -hh, hw * 1.05, -hh * 0.2, hw * 0.84, hh * 0.58);
  shape.bezierCurveTo(hw * 0.72, hh * 1.02, -hw * 0.72, hh * 1.02, -hw * 0.84, hh * 0.58);
  shape.bezierCurveTo(-hw * 1.05, -hh * 0.2, -hw * 1.08, -hh, 0, -hh);
  shape.closePath();
  return shape;
}

function createHeadShape(H) {
  const rx = 0.50 * H;
  const ry = 0.46 * H;
  const shape = new THREE.Shape();
  shape.absellipse(0, 0, rx, ry, 0, Math.PI * 2, false, 0);
  return shape;
}

function createFootShape(H) {
  // Half-capsule nub pointing right (+x), length 0.18H, height ~0.075H
  const len = 0.18 * H;
  const r = 0.042 * H;
  const shape = new THREE.Shape();
  shape.moveTo(-r * 0.6, -r * 0.7);
  shape.lineTo(len - r, -r * 0.7);
  shape.absarc(len - r, 0, r * 0.75, -Math.PI * 0.5, Math.PI * 0.5, false);
  shape.quadraticCurveTo(0, r * 0.85, -r * 0.6, r * 0.4);
  shape.closePath();
  return shape;
}

function createTorsoDetailsTexture(castSpec = {}) {
  const details = castSpec.details || {};
  const extras = Array.isArray(castSpec.extras) ? castSpec.extras : [];
  const hasAny = Boolean(
    details.collar || details.buttons || details.pocket || details.belt || details.badge ||
    extras.some((e) => String(e).startsWith('nametag:') || e === 'backpack-strap' || e === 'tie' || e === 'headset')
  );
  if (!hasAny) return null;

  const size = 512;
  let canvas;
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
  } else if (typeof OffscreenCanvas !== 'undefined') {
    canvas = new OffscreenCanvas(size, size);
  } else {
    return null;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, size, size);

  ctx.strokeStyle = INK_CSS;
  ctx.fillStyle = INK_CSS;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Note: Canvas y=0 is TOP of torso (vUv.y = 1 in GLSL if flipY=true, which is default for CanvasTexture)
  // Backpack strap
  if (extras.includes('backpack-strap')) {
    ctx.fillStyle = '#3c342e';
    ctx.strokeStyle = INK_CSS;
    ctx.lineWidth = 8;
    for (const sx of [146, 366]) {
      ctx.beginPath();
      ctx.moveTo(sx - 20, 24);
      ctx.quadraticCurveTo(sx + (sx < 256 ? 12 : -12), 240, sx - 16, 468);
      ctx.lineTo(sx + 18, 468);
      ctx.quadraticCurveTo(sx + (sx < 256 ? 44 : -44), 240, sx + 18, 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Collar V
  if (details.collar === 'V' || details.collar === true) {
    ctx.strokeStyle = INK_CSS;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(192, 34);
    ctx.lineTo(256, 108);
    ctx.lineTo(320, 34);
    ctx.stroke();
  }

  // Tie
  if (extras.includes('tie')) {
    ctx.fillStyle = '#2d3240';
    ctx.strokeStyle = INK_CSS;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(240, 62);
    ctx.lineTo(272, 62);
    ctx.lineTo(276, 188);
    ctx.lineTo(256, 224);
    ctx.lineTo(236, 188);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Buttons
  const btnCount = Number(details.buttons) || 0;
  if (btnCount > 0) {
    ctx.strokeStyle = INK_CSS;
    ctx.lineWidth = 6;
    for (let i = 0; i < Math.min(4, btnCount); i++) {
      const by = 132 + i * 44;
      ctx.fillStyle = '#f5f2eb';
      ctx.beginPath();
      ctx.arc(256, by, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK_CSS;
      ctx.beginPath();
      ctx.arc(253, by - 2, 2.2, 0, Math.PI * 2);
      ctx.arc(259, by + 2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Pocket
  if (details.pocket) {
    ctx.strokeStyle = INK_CSS;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(298, 178);
    ctx.lineTo(368, 178);
    ctx.lineTo(368, 240);
    ctx.quadraticCurveTo(333, 260, 298, 240);
    ctx.closePath();
    ctx.stroke();
  }

  // Badge
  if (details.badge) {
    ctx.fillStyle = '#ffd24a';
    ctx.strokeStyle = INK_CSS;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(164, 128);
    ctx.lineTo(198, 138);
    ctx.lineTo(190, 178);
    ctx.lineTo(164, 190);
    ctx.lineTo(138, 178);
    ctx.lineTo(130, 138);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Belt
  if (details.belt) {
    ctx.fillStyle = '#2a2422';
    ctx.strokeStyle = INK_CSS;
    ctx.lineWidth = 6;
    ctx.fillRect(46, 378, 420, 36);
    ctx.strokeRect(46, 378, 420, 36);
    ctx.fillStyle = '#e8c454';
    ctx.fillRect(230, 374, 52, 44);
    ctx.strokeRect(230, 374, 52, 44);
  }

  // Nametag
  const nametagEntry = extras.find((e) => String(e).startsWith('nametag:'));
  if (nametagEntry) {
    const label = String(nametagEntry).slice('nametag:'.length).trim() || 'STAFF';
    ctx.save();
    ctx.translate(328, 138);
    ctx.rotate(-0.04);
    ctx.fillStyle = '#fffdf7';
    ctx.strokeStyle = INK_CSS;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.rect(-72, -26, 144, 52);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK_CSS;
    ctx.font = '800 30px "Bahnschrift", "Segoe UI", "Arial", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label.slice(0, 9), 0, 2);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function resolveColorFromName(name, fallback) {
  if (!name) return fallback;
  if (name.includes('teal')) return '#2fb5a6';
  if (name.includes('brown')) return '#8f633e';
  if (name.includes('black')) return '#2a2422';
  if (name.includes('blonde') || name.includes('gold')) return '#e8be4a';
  if (name.includes('red')) return '#c93a32';
  if (name.includes('grey') || name.includes('gray')) return '#7f8791';
  if (name.includes('blue')) return '#3862c7';
  if (name.includes('yellow')) return '#f5c518';
  return fallback;
}

function buildHeadAccessory(castSpec, H, sharedUniforms) {
  const hairSpec = String(castSpec.hair || '').toLowerCase();
  const hatSpec = String(castSpec.hat || '').toLowerCase();
  const tag = hatSpec || hairSpec;
  if (!tag || tag === 'none' || tag === 'bald') return null;

  const group = new THREE.Group();
  const rx = 0.50 * H;
  const ry = 0.46 * H;

  const makePiece = (shape, colorHex, zOff) => {
    const geo = new THREE.ShapeGeometry(shape, 20);
    geo.computeBoundingBox();
    const bb = geo.boundingBox;
    normalizeShapeUVs(geo, bb.min.x, bb.max.x, bb.min.y, bb.max.y);

    const fillMat = new THREE.ShaderMaterial({
      uniforms: {
        uFillColor: { value: new THREE.Color(colorHex) },
        uKeyDir2D: sharedUniforms.uKeyDir2D,
        uAmbientColor: sharedUniforms.uAmbientColor
      },
      vertexShader: HAIR_VERT,
      fragmentShader: HAIR_FRAG,
      depthWrite: true,
      depthTest: true
    });
    const mesh = new THREE.Mesh(geo, fillMat);
    mesh.position.z = zOff;

    const outGeo = buildContourOutlineGeometry(shape, 36, zOff - 0.001);
    const outMat = new THREE.ShaderMaterial({
      uniforms: {
        uInkColor: sharedUniforms.uInkColor,
        uPracticalColor: sharedUniforms.uPracticalColor,
        uPracticalDir2D: sharedUniforms.uPracticalDir2D,
        uPracticalStrength: sharedUniforms.uPracticalStrength,
        uResolution: sharedUniforms.uResolution,
        uOutlinePx: sharedUniforms.uOutlinePx
      },
      vertexShader: CONTOUR_OUTLINE_VERT,
      fragmentShader: CONTOUR_OUTLINE_FRAG,
      depthWrite: true,
      depthTest: true
    });
    const outMesh = new THREE.Mesh(outGeo, outMat);

    group.add(outMesh, mesh);
    return { geo, fillMat, outGeo, outMat };
  };

  const parts = [];
  if (tag.includes('beanie')) {
    const beanieCol = resolveColorFromName(tag, castSpec.color || '#2fb5a6');
    const dome = new THREE.Shape();
    dome.moveTo(-rx * 0.96, ry * 0.42);
    dome.bezierCurveTo(-rx * 0.95, ry * 1.42, rx * 0.95, ry * 1.42, rx * 0.96, ry * 0.42);
    dome.quadraticCurveTo(0, ry * 0.58, -rx * 0.96, ry * 0.42);
    parts.push(makePiece(dome, beanieCol, 0.009));

    const cuff = new THREE.Shape();
    cuff.moveTo(-rx * 1.00, ry * 0.30);
    cuff.quadraticCurveTo(0, ry * 0.46, rx * 1.00, ry * 0.30);
    cuff.lineTo(rx * 0.98, ry * 0.56);
    cuff.quadraticCurveTo(0, ry * 0.72, -rx * 0.98, ry * 0.56);
    cuff.closePath();
    parts.push(makePiece(cuff, beanieCol, 0.011));
  } else if (tag.includes('bun')) {
    const hairCol = resolveColorFromName(tag, '#523b2c');
    const crown = new THREE.Shape();
    crown.moveTo(-rx * 0.96, ry * 0.25);
    crown.bezierCurveTo(-rx * 0.85, ry * 1.15, rx * 0.85, ry * 1.15, rx * 0.96, ry * 0.25);
    crown.quadraticCurveTo(0, ry * 0.65, -rx * 0.96, ry * 0.25);
    parts.push(makePiece(crown, hairCol, 0.009));

    const bun = new THREE.Shape();
    bun.absellipse(0, ry * 1.12, rx * 0.30, ry * 0.26, 0, Math.PI * 2, false, 0);
    parts.push(makePiece(bun, hairCol, 0.008));

    if (tag.includes('pencil')) {
      const pencil = new THREE.Shape();
      pencil.moveTo(-rx * 0.52, ry * 1.02);
      pencil.lineTo(rx * 0.55, ry * 1.32);
      pencil.lineTo(rx * 0.58, ry * 1.22);
      pencil.lineTo(-rx * 0.49, ry * 0.92);
      pencil.closePath();
      parts.push(makePiece(pencil, '#f5c518', 0.010));
    }
  } else if (tag.includes('side-part') || tag.includes('helmet')) {
    const hairCol = resolveColorFromName(tag, '#2a2422');
    const cap = new THREE.Shape();
    cap.moveTo(-rx * 0.98, ry * 0.22);
    cap.bezierCurveTo(-rx * 0.96, ry * 1.22, rx * 0.96, ry * 1.22, rx * 0.98, ry * 0.22);
    cap.quadraticCurveTo(rx * 0.40, ry * 0.72, -rx * 0.20, ry * 0.54);
    cap.quadraticCurveTo(-rx * 0.65, ry * 0.72, -rx * 0.98, ry * 0.22);
    parts.push(makePiece(cap, hairCol, 0.009));
  } else if (tag.includes('cap') || tag.includes('police') || tag.includes('captain')) {
    const capCol = tag.includes('captain') ? '#f2f2ef' : '#2d3748';
    const crown = new THREE.Shape();
    crown.moveTo(-rx * 1.02, ry * 0.48);
    crown.lineTo(-rx * 0.92, ry * 1.15);
    crown.quadraticCurveTo(0, ry * 1.32, rx * 0.92, ry * 1.15);
    crown.lineTo(rx * 1.02, ry * 0.48);
    crown.closePath();
    parts.push(makePiece(crown, capCol, 0.009));

    const brim = new THREE.Shape();
    brim.moveTo(-rx * 1.05, ry * 0.44);
    brim.quadraticCurveTo(0, ry * 0.60, rx * 1.18, ry * 0.38);
    brim.lineTo(rx * 1.10, ry * 0.52);
    brim.quadraticCurveTo(0, ry * 0.70, -rx * 1.05, ry * 0.54);
    brim.closePath();
    parts.push(makePiece(brim, '#1d222b', 0.011));
  } else if (tag.includes('hard-hat')) {
    const dome = new THREE.Shape();
    dome.moveTo(-rx * 1.08, ry * 0.42);
    dome.bezierCurveTo(-rx * 1.00, ry * 1.35, rx * 1.00, ry * 1.35, rx * 1.08, ry * 0.42);
    dome.lineTo(rx * 1.22, ry * 0.36);
    dome.lineTo(-rx * 1.12, ry * 0.36);
    dome.closePath();
    parts.push(makePiece(dome, '#f5c518', 0.009));
  } else if (tag.includes('crown')) {
    const crown = new THREE.Shape();
    crown.moveTo(-rx * 0.58, ry * 0.76);
    crown.lineTo(-rx * 0.66, ry * 1.32);
    crown.lineTo(-rx * 0.25, ry * 1.02);
    crown.lineTo(0, ry * 1.44);
    crown.lineTo(rx * 0.25, ry * 1.02);
    crown.lineTo(rx * 0.66, ry * 1.32);
    crown.lineTo(rx * 0.58, ry * 0.76);
    crown.closePath();
    parts.push(makePiece(crown, '#ffd23f', 0.009));
  } else {
    // Default 'tuft-brown' / 'tuft' / 'buzz'
    const hairCol = resolveColorFromName(tag, '#8c613b');
    const tuft = new THREE.Shape();
    tuft.moveTo(-rx * 0.96, ry * 0.26);
    tuft.bezierCurveTo(-rx * 0.92, ry * 1.08, -rx * 0.45, ry * 1.18, -rx * 0.14, ry * 1.26);
    tuft.lineTo(-rx * 0.06, ry * 1.08);
    tuft.lineTo(rx * 0.16, ry * 1.28);
    tuft.lineTo(rx * 0.30, ry * 1.08);
    tuft.bezierCurveTo(rx * 0.68, ry * 1.12, rx * 0.94, ry * 0.85, rx * 0.96, ry * 0.26);
    tuft.quadraticCurveTo(rx * 0.45, ry * 0.68, 0, ry * 0.64);
    tuft.quadraticCurveTo(-rx * 0.45, ry * 0.68, -rx * 0.96, ry * 0.26);
    parts.push(makePiece(tuft, hairCol, 0.009));
  }

  group.userData._disposables = parts;
  return group;
}

function drawSilhouetteToCanvas(ctx, w, h, H, bodyW, bodyH, bodyType, poseParams, squash) {
  ctx.clearRect(0, 0, w, h);

  // Map character local H-coords x in [-1.25H, 1.25H], y in [0, 3.15H] into [0..w, 0..h]
  const pxPerH = h / 3.15;
  const cx = w * 0.5;
  const floorY = h - 4;
  const sx = squash[0] ?? 1;
  const sy = squash[1] ?? 1;

  const toCanvas = (hx, hy) => [
    cx + hx * sx * pxPerH,
    floorY - (hy + (poseParams.rootOffsetY ?? 0)) * sy * pxPerH
  ];

  ctx.save();
  ctx.fillStyle = '#000000';
  ctx.strokeStyle = '#000000';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Limbs
  ctx.lineWidth = Math.max(4, 0.085 * pxPerH);
  const drawLimb = (p0, p1, p2) => {
    const [x0, y0] = toCanvas(p0[0], p0[1]);
    const [x1, y1] = toCanvas(p1[0], p1[1]);
    const [x2, y2] = toCanvas(p2[0], p2[1]);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(x1, y1, x2, y2);
    ctx.stroke();
  };

  drawLimb(poseParams.leftShoulder, poseParams.leftElbow, poseParams.leftHand);
  drawLimb(poseParams.rightShoulder, poseParams.rightElbow, poseParams.rightHand);
  drawLimb(poseParams.leftHip, poseParams.leftKnee, poseParams.leftFoot);
  drawLimb(poseParams.rightHip, poseParams.rightKnee, poseParams.rightFoot);

  // Dot hands
  const handR = 0.065 * pxPerH;
  for (const hp of [poseParams.leftHand, poseParams.rightHand]) {
    const [hx, hy] = toCanvas(hp[0], hp[1]);
    ctx.beginPath();
    ctx.arc(hx, hy, handR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Feet nubs
  for (const fp of [poseParams.leftFoot, poseParams.rightFoot]) {
    const [fx, fy] = toCanvas(fp[0], fp[1]);
    ctx.beginPath();
    ctx.ellipse(fx + (poseParams.facingSign >= 0 ? 0.07 : -0.07) * pxPerH, fy, 0.09 * pxPerH, 0.045 * pxPerH, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Torso
  const torsoCenterY = 1.0 + bodyH * 0.5 + (poseParams.torsoOffset?.[1] ?? 0);
  const torsoCenterX = poseParams.torsoOffset?.[0] ?? 0;
  const [tx, ty] = toCanvas(torsoCenterX, torsoCenterY);
  ctx.save();
  ctx.translate(tx, ty);
  ctx.rotate(-(poseParams.torsoTilt ?? 0));
  ctx.beginPath();
  ctx.ellipse(0, 0, bodyW * 0.5 * sx * pxPerH, bodyH * 0.5 * sy * pxPerH, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Head
  const headCenterY = 1.0 + bodyH + 0.37 + (poseParams.headOffset?.[1] ?? 0);
  const headCenterX = poseParams.headOffset?.[0] ?? 0;
  const [hdx, hdy] = toCanvas(headCenterX, headCenterY);
  ctx.save();
  ctx.translate(hdx, hdy);
  ctx.rotate(-(poseParams.headTilt ?? 0));
  ctx.beginPath();
  ctx.ellipse(0, 0, 0.52 * sx * pxPerH, 0.48 * sy * pxPerH, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

export class StickmanCharacter {
  constructor(id, castSpec = {}) {
    this.id = id;
    this.castSpec = castSpec || {};
    this.H = STICKMAN_H;
    this.bodyType = this.castSpec.body || 'bean';
    this.bodyW = clamp(this.castSpec.bodyW ?? 0.90, 0.85, 1.00);
    this.bodyH = clamp(this.castSpec.bodyH ?? 0.95, 0.75, 1.30);

    this.group = new THREE.Group();
    this.group.name = `character_${id}`;

    // Root squash/stretch group anchored at feet (y = 0)
    this.bodyGroup = new THREE.Group();
    this.group.add(this.bodyGroup);

    this.sharedUniforms = {
      uKeyDir2D: { value: new THREE.Vector2(-0.55, 0.65).normalize() },
      uAmbientColor: { value: new THREE.Color(0xffffff) },
      uInkColor: { value: new THREE.Color(INK_HEX) },
      uPracticalColor: { value: new THREE.Color(0xffb347) },
      uPracticalDir2D: { value: new THREE.Vector2(0, -1) },
      uPracticalStrength: { value: 0.0 },
      uResolution: { value: new THREE.Vector2(1080, 1920) },
      uOutlinePx: { value: 7.0 },
      uLimbPx: { value: 6.0 }
    };

    // 1. Torso group (pivoted around torso center)
    const torsoShape = createTorsoShape(this.bodyType, this.bodyW * this.H, this.bodyH * this.H);
    const torsoGeo = new THREE.ShapeGeometry(torsoShape, 24);
    normalizeShapeUVs(
      torsoGeo,
      -0.5 * this.bodyW * this.H,
      0.5 * this.bodyW * this.H,
      -0.5 * this.bodyH * this.H,
      0.5 * this.bodyH * this.H
    );
    const torsoOutlineGeo = buildContourOutlineGeometry(torsoShape, 48, 0.001);

    this._detailTexture = createTorsoDetailsTexture(this.castSpec);
    this.torsoMat = new THREE.ShaderMaterial({
      uniforms: {
        uOutfitColor: { value: new THREE.Color(this.castSpec.color || '#2fb5a6') },
        uKeyDir2D: this.sharedUniforms.uKeyDir2D,
        uAmbientColor: this.sharedUniforms.uAmbientColor,
        uDetailMap: { value: this._detailTexture },
        uHasDetails: { value: this._detailTexture ? 1.0 : 0.0 }
      },
      vertexShader: BODY_VERT,
      fragmentShader: BODY_FRAG,
      depthWrite: true,
      depthTest: true
    });

    this.outlineMat = new THREE.ShaderMaterial({
      uniforms: {
        uInkColor: this.sharedUniforms.uInkColor,
        uPracticalColor: this.sharedUniforms.uPracticalColor,
        uPracticalDir2D: this.sharedUniforms.uPracticalDir2D,
        uPracticalStrength: this.sharedUniforms.uPracticalStrength,
        uResolution: this.sharedUniforms.uResolution,
        uOutlinePx: this.sharedUniforms.uOutlinePx
      },
      vertexShader: CONTOUR_OUTLINE_VERT,
      fragmentShader: CONTOUR_OUTLINE_FRAG,
      depthWrite: true,
      depthTest: true
    });

    this.torsoPivot = new THREE.Group();
    this.torsoMesh = new THREE.Mesh(torsoGeo, this.torsoMat);
    this.torsoMesh.position.z = 0.002;
    this.torsoOutlineMesh = new THREE.Mesh(torsoOutlineGeo, this.outlineMat);
    this.torsoPivot.add(this.torsoOutlineMesh, this.torsoMesh);
    this.bodyGroup.add(this.torsoPivot);

    // 2. Head group (10% vertical overlap with torso top)
    const headShape = createHeadShape(this.H);
    const headGeo = new THREE.ShapeGeometry(headShape, 28);
    normalizeShapeUVs(headGeo, -0.50 * this.H, 0.50 * this.H, -0.46 * this.H, 0.46 * this.H);
    const headOutlineGeo = buildContourOutlineGeometry(headShape, 56, 0.004);

    this.headMat = new THREE.ShaderMaterial({
      uniforms: {
        uKeyDir2D: this.sharedUniforms.uKeyDir2D,
        uAmbientColor: this.sharedUniforms.uAmbientColor
      },
      vertexShader: HEAD_VERT,
      fragmentShader: HEAD_FRAG,
      depthWrite: true,
      depthTest: true
    });

    this.headPivot = new THREE.Group();
    this.headMesh = new THREE.Mesh(headGeo, this.headMat);
    this.headMesh.position.z = 0.005;
    this.headOutlineMesh = new THREE.Mesh(headOutlineGeo, this.outlineMat);

    // Face layer (512x512 CanvasTexture reused per character)
    this._faceTexture = getFaceTexture({}, { cacheKey: `${id}:init`, frameIndex: 0 });
    this._faceCanvas = this._faceTexture.image;
    const facePlaneGeo = new THREE.PlaneGeometry(0.94 * this.H, 0.94 * this.H);
    this.faceMat = new THREE.MeshBasicMaterial({
      map: this._faceTexture,
      transparent: true,
      alphaTest: 0.08,
      depthWrite: false,
      depthTest: true
    });
    this.faceMesh = new THREE.Mesh(facePlaneGeo, this.faceMat);
    this.faceMesh.position.z = 0.007;
    this.faceMesh.userData.noSSAO = true;

    this.headPivot.add(this.headOutlineMesh, this.headMesh, this.faceMesh);

    // Optional hair / hat silhouette
    this.hairGroup = buildHeadAccessory(this.castSpec, this.H, this.sharedUniforms);
    if (this.hairGroup) {
      this.headPivot.add(this.hairGroup);
    }
    this.bodyGroup.add(this.headPivot);

    // 3. Quadratic-Bézier ribbon limbs (16 segments + semicircular round end-caps)
    this._limbGeo = buildBezierLimbGeometry(16, 8);
    const makeLimb = (zOff) => {
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uP0: { value: new THREE.Vector2(0, 1) },
          uP1: { value: new THREE.Vector2(0, 0.5) },
          uP2: { value: new THREE.Vector2(0, 0) },
          uResolution: this.sharedUniforms.uResolution,
          uLimbPx: this.sharedUniforms.uLimbPx,
          uZOffset: { value: zOff },
          uInkColor: this.sharedUniforms.uInkColor,
          uPracticalColor: this.sharedUniforms.uPracticalColor,
          uPracticalDir2D: this.sharedUniforms.uPracticalDir2D,
          uPracticalStrength: this.sharedUniforms.uPracticalStrength
        },
        vertexShader: BEZIER_LIMB_VERT,
        fragmentShader: BEZIER_LIMB_FRAG,
        side: THREE.DoubleSide,
        depthWrite: true,
        depthTest: true
      });
      const mesh = new THREE.Mesh(this._limbGeo, mat);
      mesh.frustumCulled = false;
      this.bodyGroup.add(mesh);
      return { mesh, mat };
    };

    this.limbs = {
      leftLeg: makeLimb(0.000),
      rightLeg: makeLimb(0.000),
      leftArm: makeLimb(0.006),
      rightArm: makeLimb(0.006)
    };

    // 4. Hands (0.12H filled circle + 2px white spark House Signature #1)
    const handShape = new THREE.Shape();
    handShape.absarc(0, 0, 0.06 * this.H, 0, Math.PI * 2, false);
    this._handGeo = new THREE.ShapeGeometry(handShape, 16);
    this._handMat = new THREE.MeshBasicMaterial({ color: INK_HEX, depthWrite: true, depthTest: true });

    const sparkShape = new THREE.Shape();
    sparkShape.absarc(0, 0, 1.0, 0, Math.PI * 2, false);
    this._sparkGeo = new THREE.ShapeGeometry(sparkShape, 10);
    this._sparkMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      toneMapped: false,
      depthWrite: true,
      depthTest: true
    });

    const makeHand = () => {
      const hg = new THREE.Group();
      const dot = new THREE.Mesh(this._handGeo, this._handMat);
      dot.position.z = 0.008;
      const spark = new THREE.Mesh(this._sparkGeo, this._sparkMat);
      spark.position.set(-0.022 * this.H, 0.024 * this.H, 0.011);
      spark.scale.setScalar(0.012 * this.H);
      hg.add(dot, spark);
      this.bodyGroup.add(hg);
      return { group: hg, spark };
    };
    this.leftHandObj = makeHand();
    this.rightHandObj = makeHand();

    // 5. Feet (0.18H half-capsule nub)
    const footShape = createFootShape(this.H);
    this._footGeo = new THREE.ShapeGeometry(footShape, 12);
    this.leftFootMesh = new THREE.Mesh(this._footGeo, this._handMat);
    this.rightFootMesh = new THREE.Mesh(this._footGeo, this._handMat);
    this.leftFootMesh.position.z = 0.001;
    this.rightFootMesh.position.z = 0.001;
    this.bodyGroup.add(this.leftFootMesh, this.rightFootMesh);

    // 6. Hidden alpha-tested silhouette shadow-caster proxy
    this._shadowCanvas = this._createShadowCanvas(256, 512);
    this._shadowTexture = new THREE.CanvasTexture(this._shadowCanvas);
    this._shadowTexture.minFilter = THREE.LinearFilter;
    this._shadowTexture.magFilter = THREE.LinearFilter;
    this._lastShadowSig = '';

    const proxyGeo = new THREE.PlaneGeometry(2.5 * this.H, 3.15 * this.H);
    proxyGeo.translate(0, 1.575 * this.H, 0);
    const proxyMat = new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: false,
      depthTest: false,
      transparent: true,
      opacity: 0
    });
    const proxyDepthMat = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: this._shadowTexture,
      alphaTest: 0.45,
      side: THREE.DoubleSide
    });
    this.shadowProxy = new THREE.Mesh(proxyGeo, proxyMat);
    this.shadowProxy.customDepthMaterial = proxyDepthMat;
    this.shadowProxy.castShadow = true;
    this.shadowProxy.receiveShadow = false;
    this.shadowProxy.userData.noSSAO = true;
    this._proxyDepthMat = proxyDepthMat;
    this.group.add(this.shadowProxy);

    this._tmpVec = new THREE.Vector3();
    this._tmpLightVec = new THREE.Vector3();
  }

  _createShadowCanvas(w, h) {
    if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    }
    if (typeof OffscreenCanvas !== 'undefined') {
      return new OffscreenCanvas(w, h);
    }
    return { width: w, height: h, getContext: () => null };
  }

  update(rigState = {}, camera = null, lightInfo = null, frameIndex = 0, viewportWidth = 1080) {
    const H = this.H;
    const pos = rigState.pos || [0, 0, 0];
    const pose = rigState.poseParams || {};
    const squash = rigState.squash || [1, 1];

    this.group.position.set(pos[0] ?? 0, pos[1] ?? 0, pos[2] ?? 0);

    // Cylindrical billboard: rotate ONLY around world Y axis toward camera
    let camYaw = 0;
    if (camera) {
      camYaw = Math.atan2(
        camera.position.x - this.group.position.x,
        camera.position.z - this.group.position.z
      );
      this.group.rotation.set(0, camYaw, 0);
    }

    // Screen-space line thickness clamped [5, 9] px for outlines and ~6px for limbs
    const vw = Math.max(320, Number(viewportWidth) || 1080);
    const vh = Math.round(vw * (1920 / 1080));
    this.sharedUniforms.uResolution.value.set(vw, vh);
    this.sharedUniforms.uOutlinePx.value = clamp((7 * vw) / 1080, 5, 9);
    this.sharedUniforms.uLimbPx.value = clamp((6 * vw) / 1080, 4.5, 8);

    // Light alignment in screen space
    if (lightInfo) {
      const keyDir = lightInfo.keyDirWorld || new THREE.Vector3(0.5, 0.8, 0.5).normalize();
      if (camera) {
        this._tmpLightVec.copy(keyDir).transformDirection(camera.matrixWorldInverse);
        const len2 = Math.hypot(this._tmpLightVec.x, this._tmpLightVec.y);
        if (len2 > 0.08) {
          this.sharedUniforms.uKeyDir2D.value.set(this._tmpLightVec.x / len2, this._tmpLightVec.y / len2);
        } else {
          this.sharedUniforms.uKeyDir2D.value.set(-0.55, 0.65).normalize();
        }
      } else {
        this.sharedUniforms.uKeyDir2D.value.set(keyDir.x, keyDir.y).normalize();
      }

      if (lightInfo.ambientColor) {
        this.sharedUniforms.uAmbientColor.value.copy(lightInfo.ambientColor);
      } else {
        this.sharedUniforms.uAmbientColor.value.setHex(0xffffff);
      }

      // Practical rim light direction & strength
      if (lightInfo.practicalColor && lightInfo.practicalStrength > 0.01 && lightInfo.practicalPosWorld) {
        this.sharedUniforms.uPracticalColor.value.copy(lightInfo.practicalColor);
        this.sharedUniforms.uPracticalStrength.value = clamp(lightInfo.practicalStrength, 0, 1);

        this._tmpVec.copy(lightInfo.practicalPosWorld).sub(this.group.position);
        if (camera) {
          this._tmpVec.transformDirection(camera.matrixWorldInverse);
        }
        const plen = Math.hypot(this._tmpVec.x, this._tmpVec.y);
        if (plen > 1e-4) {
          this.sharedUniforms.uPracticalDir2D.value.set(this._tmpVec.x / plen, this._tmpVec.y / plen);
        }
      } else {
        this.sharedUniforms.uPracticalStrength.value = 0.0;
      }

      // Orient hidden shadow-caster proxy around world Y toward keyDirWorld in XZ
      const lightYaw = Math.atan2(keyDir.x, keyDir.z);
      this.shadowProxy.rotation.set(0, lightYaw - camYaw, 0);
    }

    // Apply squash & stretch anchored at feet (y = 0)
    const sx = squash[0] ?? 1;
    const sy = squash[1] ?? 1;
    this.bodyGroup.scale.set(sx, sy, 1);
    this.bodyGroup.position.y = (pose.rootOffsetY ?? 0) * H;

    // Position torso & head with 10% head/torso overlap and bodyH adaptation
    const bodyDeltaH = this.bodyH - 0.95;
    const torsoCenterY = (1.0 + this.bodyH * 0.5 + (pose.torsoOffset?.[1] ?? 0)) * H;
    const torsoCenterX = (pose.torsoOffset?.[0] ?? 0) * H;
    this.torsoPivot.position.set(torsoCenterX, torsoCenterY, 0);
    this.torsoPivot.rotation.z = pose.torsoTilt ?? 0;

    // Head bottom overlaps top of torso by 10% of head height (0.092H)
    const headBaseY = 1.0 + this.bodyH - 0.092 + 0.46;
    const headCenterY = (headBaseY + (pose.headOffset?.[1] ?? 0)) * H;
    const headCenterX = (pose.headOffset?.[0] ?? 0) * H;
    this.headPivot.position.set(headCenterX, headCenterY, 0);
    this.headPivot.rotation.z = pose.headTilt ?? 0;

    // Adapt shoulder anchors to character's bodyW & bodyH
    const shoulderWScale = this.bodyW / 0.90;
    const setLimbPts = (limb, p0, p1, p2, xScale0 = 1, yShift0 = 0) => {
      limb.mat.uniforms.uP0.value.set(p0[0] * xScale0 * H, (p0[1] + yShift0) * H);
      limb.mat.uniforms.uP1.value.set(p1[0] * H, (p1[1] + yShift0 * 0.35) * H);
      limb.mat.uniforms.uP2.value.set(p2[0] * H, p2[1] * H);
    };

    const lSh = pose.leftShoulder || [-0.36, 1.72];
    const lEl = pose.leftElbow || [-0.46, 1.38];
    const lHa = pose.leftHand || [-0.42, 1.04];
    const rSh = pose.rightShoulder || [0.36, 1.72];
    const rEl = pose.rightElbow || [0.46, 1.38];
    const rHa = pose.rightHand || [0.42, 1.04];

    const lHi = pose.leftHip || [-0.15, 1.02];
    const lKn = pose.leftKnee || [-0.17, 0.54];
    const lFo = pose.leftFoot || [-0.17, 0.04];
    const rHi = pose.rightHip || [0.15, 1.02];
    const rKn = pose.rightKnee || [0.17, 0.54];
    const rFo = pose.rightFoot || [0.17, 0.04];

    setLimbPts(this.limbs.leftArm, lSh, lEl, lHa, shoulderWScale, bodyDeltaH);
    setLimbPts(this.limbs.rightArm, rSh, rEl, rHa, shoulderWScale, bodyDeltaH);
    setLimbPts(this.limbs.leftLeg, lHi, lKn, lFo, 1, 0);
    setLimbPts(this.limbs.rightLeg, rHi, rKn, rFo, 1, 0);

    // Hands & 2px white highlight spark on lit upper edge
    const key2D = this.sharedUniforms.uKeyDir2D.value;
    let sparkScale = 0.011 * H;
    if (camera) {
      const dist = Math.max(0.25, camera.position.distanceTo(this.group.position));
      const fovRad = THREE.MathUtils.degToRad(camera.fov || 45);
      const viewH = 2 * Math.tan(fovRad * 0.5) * dist;
      const pxWorld = viewH / Math.max(1, vh);
      sparkScale = clamp(pxWorld * 1.15, 0.0025, 0.018);
    }

    const updateHand = (handObj, hp) => {
      handObj.group.position.set(hp[0] * H, hp[1] * H, 0);
      handObj.spark.position.set(key2D.x * 0.032 * H, key2D.y * 0.032 * H, 0.011);
      handObj.spark.scale.setScalar(sparkScale);
    };
    updateHand(this.leftHandObj, lHa);
    updateHand(this.rightHandObj, rHa);

    // Feet nubs oriented along facingSign
    const facing = (pose.facingSign ?? 1) >= 0 ? 1 : -1;
    this.leftFootMesh.position.set(lFo[0] * H, lFo[1] * H, 0.001);
    this.leftFootMesh.scale.set(facing, 1, 1);
    this.rightFootMesh.position.set(rFo[0] * H, rFo[1] * H, 0.001);
    this.rightFootMesh.scale.set(facing, 1, 1);

    // Update 512x512 CanvasTexture face in-place (zero per-frame texture allocation)
    getFaceTexture(rigState.faceSpec || {}, {
      targetCanvas: this._faceCanvas,
      targetTexture: this._faceTexture,
      frameIndex: rigState.frameIndex ?? frameIndex,
      speakingWord: rigState.speakingWord || '',
      wordProgress: rigState.wordProgress ?? 0,
      wordEmphasis: Boolean(rigState.wordEmphasis)
    });

    // Update shadow silhouette only when quantized pose signature changes
    const q = (v) => Math.round((v ?? 0) * 50);
    const shadowSig = `${this.bodyW}|${this.bodyH}|${q(pose.torsoTilt)}|${q(pose.headTilt)}|${q(lHa[0])},${q(lHa[1])}|${q(rHa[0])},${q(rHa[1])}|${q(lFo[0])},${q(lFo[1])}|${q(rFo[0])},${q(rFo[1])}|${q(sx)},${q(sy)}`;
    if (this._lastShadowSig !== shadowSig) {
      const sCtx = this._shadowCanvas.getContext('2d');
      if (sCtx) {
        drawSilhouetteToCanvas(
          sCtx,
          this._shadowCanvas.width,
          this._shadowCanvas.height,
          H,
          this.bodyW,
          this.bodyH,
          this.bodyType,
          pose,
          squash
        );
        this._shadowTexture.needsUpdate = true;
      }
      this._lastShadowSig = shadowSig;
    }
  }

  dispose() {
    this.torsoMesh?.geometry?.dispose?.();
    this.torsoOutlineMesh?.geometry?.dispose?.();
    this.headMesh?.geometry?.dispose?.();
    this.headOutlineMesh?.geometry?.dispose?.();
    this.faceMesh?.geometry?.dispose?.();
    this.torsoMat?.dispose?.();
    this.outlineMat?.dispose?.();
    this.headMat?.dispose?.();
    this.faceMat?.dispose?.();
    this._faceTexture?.dispose?.();
    this._detailTexture?.dispose?.();
    this._limbGeo?.dispose?.();
    for (const limb of Object.values(this.limbs)) {
      limb.mat?.dispose?.();
    }
    this._handGeo?.dispose?.();
    this._handMat?.dispose?.();
    this._sparkGeo?.dispose?.();
    this._sparkMat?.dispose?.();
    this._footGeo?.dispose?.();

    if (this.hairGroup?.userData?._disposables) {
      for (const p of this.hairGroup.userData._disposables) {
        p.geo?.dispose?.();
        p.fillMat?.dispose?.();
        p.outGeo?.dispose?.();
        p.outMat?.dispose?.();
      }
    }

    this.shadowProxy?.geometry?.dispose?.();
    this.shadowProxy?.material?.dispose?.();
    this._proxyDepthMat?.dispose?.();
    this._shadowTexture?.dispose?.();
  }
}
