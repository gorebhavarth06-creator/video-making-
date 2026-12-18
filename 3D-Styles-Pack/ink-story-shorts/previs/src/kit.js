// INK PREVIS kit: deterministic RNG, toon materials, screen-space ink outlines, primitive helpers.
import * as THREE from 'three';

export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 3-step toon ramp (shadow / mid / lit)
let _ramp = null;
export function toonRamp() {
  if (_ramp) return _ramp;
  const data = new Uint8Array([70, 70, 70, 255, 160, 160, 160, 255, 255, 255, 255, 255]);
  _ramp = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  _ramp.minFilter = _ramp.magFilter = THREE.NearestFilter;
  _ramp.needsUpdate = true;
  return _ramp;
}

const matCache = new Map();
export function toon(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshToonMaterial({ color, gradientMap: toonRamp(), ...opts });
  matCache.set(key, m);
  return m;
}

export function flat(color, opts = {}) {
  return new THREE.MeshBasicMaterial({ color, ...opts });
}

// Screen-space inverted hull: constant pixel thickness at any distance.
export const outlineUniforms = { uRes: { value: new THREE.Vector2(1080, 1920) } };
const outlineMats = new Map();
export function outlineMat(px = 5, color = '#0b0b0b') {
  const key = px + color;
  if (outlineMats.has(key)) return outlineMats.get(key);
  const m = new THREE.ShaderMaterial({
    uniforms: { uPx: { value: px }, uColor: { value: new THREE.Color(color) }, uRes: outlineUniforms.uRes,
      fogColor: { value: new THREE.Color() }, fogDensity: { value: 0 } },
    vertexShader: `
      uniform float uPx; uniform vec2 uRes;
      varying float vFogDepth;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vec4 clip = projectionMatrix * mv;
        vec3 n = normalize(normalMatrix * normal);
        vec2 cn = (projectionMatrix * vec4(n, 0.0)).xy;
        float l = length(cn);
        if (l > 1e-5) clip.xy += (cn / l) * uPx * 2.0 / uRes * clip.w;
        vFogDepth = -mv.z;
        gl_Position = clip;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform vec3 fogColor; uniform float fogDensity;
      varying float vFogDepth;
      void main() {
        float f = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
        gl_FragColor = vec4(mix(uColor, fogColor, clamp(f, 0.0, 1.0)), 1.0);
      }`,
    side: THREE.BackSide,
    fog: true,
  });
  outlineMats.set(key, m);
  return m;
}

// mesh + optional outline child
export function part(geo, mat, { outline = 0, cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast; m.receiveShadow = receive;
  if (outline > 0) {
    const o = new THREE.Mesh(geo, outlineMat(outline));
    o.castShadow = false; o.receiveShadow = false;
    o.userData.isOutline = true;
    m.add(o);
  }
  return m;
}

export const easeInOutCubic = s => (s < 0.5 ? 4 * s * s * s : 1 - Math.pow(-2 * s + 2, 3) / 2);
export const easeInOutSine = s => -(Math.cos(Math.PI * s) - 1) / 2;
export const easeInQuadOutLand = s => { // accelerating dolly that lands softly in the last 15%
  const k = 0.85;
  if (s < k) { const u = s / k; return 0.92 * u * u; }
  const u = (s - k) / (1 - k); return 0.92 + 0.08 * (1 - (1 - u) * (1 - u));
};
export const clamp01 = x => Math.max(0, Math.min(1, x));
export const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// Vertical FOV from a full-frame-equivalent focal length on a vertical 9:16 frame (36 mm tall side).
export const lensToFov = mm => THREE.MathUtils.radToDeg(2 * Math.atan(18 / mm));
