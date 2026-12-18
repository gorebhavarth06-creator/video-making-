/**
 * Deterministic easing, interpolation, and seeded noise helpers.
 */

export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(e0, e1, x) {
  if (e0 === e1) return x < e0 ? 0 : 1;
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function easeInOutSine(t) {
  const c = clamp(t, 0, 1);
  if (c <= 0) return 0;
  if (c >= 1) return 1;
  return -(Math.cos(Math.PI * c) - 1) / 2;
}

export function easeOutExpo(t) {
  const c = clamp(t, 0, 1);
  if (c <= 0) return 0;
  if (c >= 1) return 1;
  return 1 - Math.pow(2, -10 * c);
}

export function easeOutBack(t, s = 1.70158) {
  const c = clamp(t, 0, 1);
  if (c <= 0) return 0;
  if (c >= 1) return 1;
  const c3 = s + 1;
  const u = c - 1;
  return 1 + c3 * u * u * u + s * u * u;
}

function hashInt1(i, seed) {
  let h = ((i | 0) ^ Math.imul((seed | 0) + 0x9E3779B9, 0x85EBCA6B)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x7FEB352D) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x846CA68B) >>> 0;
  return (((h ^ (h >>> 16)) >>> 0) / 4294967296) * 2 - 1;
}

function hashInt2(ix, iy, seed) {
  let h = ((ix | 0) * 374761393 + (iy | 0) * 668265263 + (seed | 0) * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return (((h ^ (h >>> 16)) >>> 0) / 4294967296) * 2 - 1;
}

function quintic(t) {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/**
 * Deterministic 1D value noise in [-1, 1].
 */
export function seededNoise1D(x, seed = 1) {
  const i0 = Math.floor(x);
  const fx = x - i0;
  const u = quintic(fx);
  return lerp(hashInt1(i0, seed), hashInt1(i0 + 1, seed), u);
}

/**
 * Deterministic 2D value noise in [-1, 1].
 */
export function seededNoise2D(x, y, seed = 1) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = quintic(fx);
  const v = quintic(fy);
  const n00 = hashInt2(ix, iy, seed);
  const n10 = hashInt2(ix + 1, iy, seed);
  const n01 = hashInt2(ix, iy + 1, seed);
  const n11 = hashInt2(ix + 1, iy + 1, seed);
  return lerp(lerp(n00, n10, u), lerp(n01, n11, u), v);
}
