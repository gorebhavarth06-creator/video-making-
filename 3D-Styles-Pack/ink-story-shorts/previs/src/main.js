// INK PREVIS main: loads a take, builds the set, renders deterministic frames (preview UI or capture).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { outlineUniforms, smooth } from './kit.js';
import { makeCameraTrack } from './camera.js';
import { buildKeeper } from './figures.js';
import { buildPorter } from './porter.js';
import { buildMarketSet, buildGoldenSun } from './sets/market.js';
import { buildLighthouseSet, buildBlueMoon } from './sets/lighthouse.js';

const params = new URLSearchParams(location.search);
const takeUrl = params.get('take') || '../pilot/T01/take.json';
const capture = params.has('capture');
const scale = parseFloat(params.get('scale') || '1');
if (capture) document.body.classList.add('capture');

const take = await (await fetch(takeUrl)).json();
const FPS = take.fps, W = Math.round(take.size[0] * scale), H = Math.round(take.size[1] * scale);
const NF = Math.round(take.duration * FPS);

const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
outlineUniforms.uRes.value.set(W, H);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 2000);

// ---- set + cast (lighthouse pilot)
const isMarket = take.location === 'market';
const set = isMarket ? buildMarketSet(scene) : buildLighthouseSet(scene);
const sky = isMarket ? buildGoldenSun(scene) : buildBlueMoon(scene, renderer);
const keeper = isMarket ? buildPorter() : buildKeeper();
scene.add(keeper);
const actor = take.actor || {};
if (!isMarket) keeper.position.copy(set.keeperSpot);

const actorAt = t => isMarket ? new THREE.Vector3(Math.min(actor.stopX, actor.startX + actor.speed * t), 0, 0) : new THREE.Vector3();
const track = makeCameraTrack(take, actorAt);

// ---- post: render -> bokeh -> output, into an offscreen target; then accumulate sub-frames for blur
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }));
composer.setSize(W, H);
composer.renderToScreen = false;
composer.addPass(new RenderPass(scene, camera));
const bokeh = new BokehPass(scene, camera, { focus: 10, aperture: 0.002, maxblur: 0.008 });
composer.addPass(bokeh);
composer.addPass(new OutputPass());

const accum = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quadGeo = new THREE.PlaneGeometry(2, 2);
const addMat = new THREE.ShaderMaterial({
  uniforms: { tex: { value: null }, w: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }',
  fragmentShader: 'uniform sampler2D tex; uniform float w; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tex, vUv).rgb * w, 1.); }',
  blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false,
});
const copyMat = new THREE.ShaderMaterial({
  uniforms: { tex: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }',
  fragmentShader: 'uniform sampler2D tex; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tex, vUv).rgb, 1.); }',
  depthTest: false, depthWrite: false,
});
const quadScene = new THREE.Scene();
const quad = new THREE.Mesh(quadGeo, addMat); quadScene.add(quad);

// focus + aperture per beat
function focusFor(p) {
  const beat = take.beats[p.seg.type === 'hold' ? p.seg.i : p.seg.i + 1];
  const close = p.lens >= 40 || p.focusDist < 4;
  return { focus: p.focusDist, aperture: beat.focus === 'far' ? 0.00002 : close ? 0.0045 : 0.0016 };
}

function setStateAt(t) {
  set.update(t);
  const p = track.apply(camera, t);
  sky.update(t, camera);
  // lightning
  let flash = 0;
  for (const ev of take.events || []) if (ev.type === 'lightning') {
    const f = (t - ev.t) * FPS;
    if (f >= 0 && f < ev.frames + 3) flash = Math.max(flash, f < 1 ? 1 : f < 2 ? 0.35 : f < 3 ? 0.9 : Math.max(0, 0.5 - (f - 3) * 0.12));
  }
  sky.setFlash(flash);
  // keeper: lifts the can into frame during the tilt (7.95-8.4 s)
  if (isMarket) { // rough blocking: walk along +X to the cart, then act (Seedance does the real acting)
    keeper.position.set(Math.min(actor.stopX, actor.startX + actor.speed * t), 0, 0);
    keeper.userData.update(t, actor);
  } else keeper.userData.update(t, { canBlend: smooth(7.95, 8.4, t) });
  const fd = focusFor(p);
  bokeh.uniforms.focus.value = fd.focus;
  bokeh.uniforms.aperture.value = fd.aperture;
  return p;
}

function renderOnce() {
  composer.render();
  return composer.readBuffer.texture;
}

const SUB = 8;
export function renderFrame(i) {
  const t = i / FPS;
  const p = setStateAt(t);
  quad.material = copyMat;
  if (!p.blur) {
    copyMat.uniforms.tex.value = renderOnce();
    renderer.setRenderTarget(null); renderer.render(quadScene, quadCam);
    return;
  }
  // motion blur: average SUB sub-frames across a 180° shutter
  renderer.setRenderTarget(accum); renderer.setClearColor(0x000000, 1); renderer.clear();
  quad.material = addMat; addMat.uniforms.w.value = 1 / SUB;
  for (let k = 0; k < SUB; k++) {
    const ts = t + (k / SUB - 0.25) * (1 / FPS);
    setStateAt(ts);
    addMat.uniforms.tex.value = renderOnce();
    renderer.setRenderTarget(accum);
    renderer.autoClear = false; renderer.render(quadScene, quadCam); renderer.autoClear = true;
  }
  quad.material = copyMat; copyMat.uniforms.tex.value = accum.texture;
  renderer.setRenderTarget(null); renderer.render(quadScene, quadCam);
  setStateAt(t);
}

window.INK = {
  take, NF, FPS, W, H,
  renderFrame: i => { renderFrame(i); return true; },
  grab: (type = 'image/png', q) => canvas.toDataURL(type, q),
  beatFrames: () => take.beats.map(b => Math.round(b.t * FPS)),
};

// ---- preview UI
if (!capture) {
  const scrub = document.getElementById('scrub'); scrub.max = NF - 1;
  const info = document.getElementById('info');
  document.getElementById('title').textContent = `INK PREVIS · ${take.id} · ${take.duration}s`;
  const beatsDiv = document.getElementById('beats');
  take.beats.forEach(b => {
    const d = document.createElement('div'); d.className = 'beat';
    d.textContent = `${b.t.toFixed(2)}s  ${b.move_in ? b.move_in.type + ' → ' : ''}${b.text}`;
    d.onclick = () => { scrub.value = Math.round(b.t * FPS); show(); };
    beatsDiv.appendChild(d);
  });
  const show = () => { const i = +scrub.value; renderFrame(i); info.textContent = `f${i}  ${(i / FPS).toFixed(2)}s`; };
  scrub.oninput = show;
  let playing = false, t0 = 0, f0 = 0;
  document.getElementById('play').onclick = () => { playing = !playing; t0 = performance.now(); f0 = +scrub.value; if (playing) loop(); };
  function loop() { if (!playing) return; const f = (f0 + Math.floor((performance.now() - t0) / 1000 * FPS)) % NF; scrub.value = f; show(); requestAnimationFrame(loop); }
  show();
}
window.INK_READY = true;
