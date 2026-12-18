import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { clamp, easeInOutSine, easeOutBack } from './easing.js';
import { hashString } from './prng.js';
import { FilmTimeline } from './timeline.js';
import { createPaintedMaterial, addHeroOutline, applyInkBoil } from './materials/painted.js';
import { StickmanCharacter } from './characters/Character.js';
import { evaluateRig } from './characters/rig.js';
import { FxManager } from './fx/fxManager.js';
import { buildSet } from './sets/setRegistry.js';
import { LightingRig, LIGHTING_PRESETS } from './lighting.js';
import { PostPipeline } from './post.js';
import { evaluateCamera } from './camera.js';
import { CaptionOverlay } from './captions.js';

let rectAreaInited = false;

const ACCUM_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const ACCUM_FRAG = /* glsl */ `
uniform sampler2D tPrev;
uniform sampler2D tCurr;
uniform float uPrevWeight;
uniform float uCurrWeight;
varying vec2 vUv;
void main() {
  vec4 prevCol = texture2D(tPrev, vUv);
  vec4 currCol = texture2D(tCurr, vUv);
  gl_FragColor = prevCol * uPrevWeight + currCol * uCurrWeight;
}
`;

function buildProceduralProp(spec, seed) {
  const group = new THREE.Group();
  group.name = `prop_${spec.type || 'box'}`;
  const color = spec.color || '#c8a96e';
  const type = spec.type || 'box';

  const matMain = createPaintedMaterial({
    color,
    seed: (seed ^ 0x1234) >>> 0,
    roughness: 0.68,
    metalness: type.includes('metal') || type.includes('plinth') ? 0.25 : 0.06
  });

  if (type === 'ruby-plinth' || type === 'pedestal') {
    const base = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.68, 0.42, 3, 0.025), matMain);
    base.position.y = 0.34;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const cap = new THREE.Mesh(
      new RoundedBoxGeometry(0.48, 0.08, 0.48, 3, 0.015),
      createPaintedMaterial({ color: '#4d4a44', seed: (seed ^ 0x22) >>> 0, metalness: 0.3, roughness: 0.45 })
    );
    cap.position.y = 0.72;
    cap.castShadow = true;
    group.add(cap);

    const ruby = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      new THREE.MeshStandardMaterial({
        color: 0xd92638,
        emissive: 0x550812,
        emissiveIntensity: 0.6,
        roughness: 0.18,
        metalness: 0.1
      })
    );
    ruby.position.y = 0.90;
    ruby.castShadow = true;
    group.add(ruby);
  } else if (type === 'sand-pouch' || type === 'money-bag' || type === 'bag') {
    const bag = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), matMain);
    bag.scale.set(1.0, 1.2, 0.9);
    bag.position.y = 0.14;
    bag.castShadow = true;
    group.add(bag);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.07, 10), matMain);
    neck.position.y = 0.28;
    group.add(neck);
  } else if (type === 'shovel') {
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.95, 10),
      createPaintedMaterial({ color: '#8a623c', pattern: 'wood-planks', seed })
    );
    shaft.position.y = 0.52;
    shaft.castShadow = true;
    group.add(shaft);

    const blade = new THREE.Mesh(
      new RoundedBoxGeometry(0.18, 0.22, 0.03, 2, 0.008),
      createPaintedMaterial({ color: '#8c949e', pattern: 'metal-panels', seed: seed + 1, metalness: 0.5, roughness: 0.4 })
    );
    blade.position.y = 0.10;
    blade.castShadow = true;
    group.add(blade);
  } else if (type === 'lunchbox' || type === 'suitcase' || type === 'briefcase') {
    const box = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.22, 0.14, 3, 0.015), matMain);
    box.position.y = 0.11;
    box.castShadow = true;
    group.add(box);
  } else {
    const w = spec.size?.[0] ?? 0.26;
    const h = spec.size?.[1] ?? 0.26;
    const d = spec.size?.[2] ?? 0.26;
    const bevel = Math.min(w, h, d) * 0.05;
    const box = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, bevel), matMain);
    box.position.y = h * 0.5;
    box.castShadow = true;
    box.receiveShadow = true;
    group.add(box);
  }

  if (spec.hero) {
    addHeroOutline(group, { scale: 0.024, opacity: 0.82, color: 0x231a17 });
  }
  return group;
}

function createPovCanvasTexture(width, height, drawFn) {
  const canvas = typeof document !== 'undefined' && typeof document.createElement === 'function'
    ? Object.assign(document.createElement('canvas'), { width, height })
    : new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (ctx) drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function buildPovArmsRig() {
  const root = new THREE.Group();
  root.name = 'pov_arms_rig';

  const inkMat = new THREE.MeshBasicMaterial({ color: 0x231a17 });
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const disposables = { geos: [], mats: [inkMat, sparkMat], texs: [] };

  const makeArm = (side) => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(side * 0.24, -0.30, -0.32),
      new THREE.Vector3(side * 0.16, -0.16, -0.45),
      new THREE.Vector3(side * 0.09, -0.09, -0.52)
    );
    const tubeGeo = new THREE.TubeGeometry(curve, 12, 0.012, 8, false);
    const handGeo = new THREE.SphereGeometry(0.026, 12, 10);
    const sparkGeo = new THREE.SphereGeometry(0.0045, 8, 8);
    disposables.geos.push(tubeGeo, handGeo, sparkGeo);

    const tube = new THREE.Mesh(tubeGeo, inkMat);
    const hand = new THREE.Mesh(handGeo, inkMat);
    hand.position.set(side * 0.09, -0.09, -0.52);

    // House Signature #1: 2px white highlight spark on dot-hand
    const spark = new THREE.Mesh(sparkGeo, sparkMat);
    spark.position.set(side * 0.09 - 0.007, -0.073, -0.50);

    const armGroup = new THREE.Group();
    armGroup.add(tube, hand, spark);
    return armGroup;
  };

  root.add(makeArm(-1), makeArm(1));

  // Optional POV prop: 'phone'
  const phoneTex = createPovCanvasTexture(256, 448, (ctx, w, h) => {
    ctx.fillStyle = '#091526';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#00d8ff';
    ctx.fillRect(14, 16, w - 28, 36);
    ctx.fillStyle = '#06101c';
    ctx.font = '800 20px "Bahnschrift", "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('TRACKER // LIVE', 24, 34);

    ctx.strokeStyle = 'rgba(0,216,255,0.22)';
    ctx.lineWidth = 2;
    for (let x = 28; x < w - 20; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 66);
      ctx.lineTo(x, h - 74);
      ctx.stroke();
    }
    for (let y = 76; y < h - 74; y += 36) {
      ctx.beginPath();
      ctx.moveTo(20, y);
      ctx.lineTo(w - 20, y);
      ctx.stroke();
    }

    ctx.strokeStyle = '#ffd84a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(46, 310);
    ctx.lineTo(118, 224);
    ctx.lineTo(176, 250);
    ctx.lineTo(204, 146);
    ctx.stroke();

    ctx.fillStyle = '#ff3b4e';
    ctx.beginPath();
    ctx.arc(204, 146, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#14263d';
    ctx.fillRect(18, h - 58, w - 36, 40);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 18px monospace';
    ctx.fillText('PRESSURE: 0.0 OZ', 28, h - 38);
  });
  const phoneBodyGeo = new RoundedBoxGeometry(0.16, 0.28, 0.016, 2, 0.008);
  const phoneBodyMat = new THREE.MeshStandardMaterial({ color: 0x1d222b, roughness: 0.42, metalness: 0.35 });
  const phoneScreenGeo = new THREE.PlaneGeometry(0.136, 0.24);
  const phoneScreenMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: phoneTex,
    emissive: 0xffffff,
    emissiveMap: phoneTex,
    emissiveIntensity: 1.05,
    roughness: 0.2
  });
  disposables.geos.push(phoneBodyGeo, phoneScreenGeo);
  disposables.mats.push(phoneBodyMat, phoneScreenMat);
  disposables.texs.push(phoneTex);

  const phoneGroup = new THREE.Group();
  phoneGroup.name = 'pov_prop_phone';
  const phoneBody = new THREE.Mesh(phoneBodyGeo, phoneBodyMat);
  const phoneScreen = new THREE.Mesh(phoneScreenGeo, phoneScreenMat);
  phoneScreen.position.z = 0.009;
  phoneGroup.add(phoneBody, phoneScreen);
  phoneGroup.position.set(0, -0.06, -0.51);
  phoneGroup.rotation.x = -0.22;
  phoneGroup.visible = false;
  root.add(phoneGroup);

  // Optional POV prop: 'blueprint'
  const bpTex = createPovCanvasTexture(512, 360, (ctx, w, h) => {
    ctx.fillStyle = '#133d72';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(210,235,255,0.22)';
    ctx.lineWidth = 1.5;
    for (let x = 24; x < w; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 16);
      ctx.lineTo(x, h - 16);
      ctx.stroke();
    }
    for (let y = 24; y < h; y += 28) {
      ctx.beginPath();
      ctx.moveTo(16, y);
      ctx.lineTo(w - 16, y);
      ctx.stroke();
    }
    ctx.strokeStyle = '#eef7ff';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.strokeRect(190, 96, 132, 118);
    ctx.beginPath();
    ctx.moveTo(256, 214);
    ctx.lineTo(256, 286);
    ctx.lineTo(396, 286);
    ctx.stroke();
    ctx.fillStyle = '#ffd84a';
    ctx.beginPath();
    ctx.arc(256, 154, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px monospace';
    ctx.fillText('SCHEMATIC // VENT AIRFLOW', 32, 52);
  });
  const bpGeo = new RoundedBoxGeometry(0.28, 0.20, 0.008, 2, 0.003);
  const bpBackMat = new THREE.MeshStandardMaterial({ color: 0x231a17, roughness: 0.78 });
  const bpFaceGeo = new THREE.PlaneGeometry(0.268, 0.188);
  const bpFaceMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: bpTex,
    emissive: 0x16447a,
    emissiveMap: bpTex,
    emissiveIntensity: 0.35,
    roughness: 0.72
  });
  disposables.geos.push(bpGeo, bpFaceGeo);
  disposables.mats.push(bpBackMat, bpFaceMat);
  disposables.texs.push(bpTex);

  const blueprintGroup = new THREE.Group();
  blueprintGroup.name = 'pov_prop_blueprint';
  const bpBack = new THREE.Mesh(bpGeo, bpBackMat);
  const bpFace = new THREE.Mesh(bpFaceGeo, bpFaceMat);
  bpFace.position.z = 0.005;
  blueprintGroup.add(bpBack, bpFace);
  blueprintGroup.position.set(0, -0.08, -0.51);
  blueprintGroup.rotation.x = -0.35;
  blueprintGroup.visible = false;
  root.add(blueprintGroup);

  // Optional POV prop: 'telescope'
  const scopeTubeGeo = new THREE.CylinderGeometry(0.056, 0.042, 0.34, 18);
  const scopeCollarGeo = new THREE.TorusGeometry(0.056, 0.009, 8, 20);
  const scopeBrassMat = new THREE.MeshStandardMaterial({ color: 0xcfa042, roughness: 0.32, metalness: 0.72 });
  const scopeRingGeo = new THREE.RingGeometry(0.23, 0.95, 48);
  const scopeRingMat = new THREE.MeshBasicMaterial({
    color: 0x050608,
    transparent: true,
    opacity: 0.62,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  disposables.geos.push(scopeTubeGeo, scopeCollarGeo, scopeRingGeo);
  disposables.mats.push(scopeBrassMat, scopeRingMat);

  const telescopeGroup = new THREE.Group();
  telescopeGroup.name = 'pov_prop_telescope';
  const scopeTube = new THREE.Mesh(scopeTubeGeo, scopeBrassMat);
  scopeTube.rotation.x = Math.PI * 0.5;
  scopeTube.position.set(0, -0.065, -0.44);
  const scopeCollar = new THREE.Mesh(scopeCollarGeo, scopeBrassMat);
  scopeCollar.position.set(0, -0.065, -0.61);
  const scopeRing = new THREE.Mesh(scopeRingGeo, scopeRingMat);
  scopeRing.position.set(0, 0, -0.34);
  scopeRing.userData.noSSAO = true;
  telescopeGroup.add(scopeTube, scopeCollar, scopeRing);
  telescopeGroup.visible = false;
  root.add(telescopeGroup);

  const propGroups = {
    phone: phoneGroup,
    blueprint: blueprintGroup,
    telescope: telescopeGroup
  };

  root.userData.setProp = (propName) => {
    for (const [k, g] of Object.entries(propGroups)) {
      g.visible = k === propName;
    }
  };
  root.userData.dispose = () => {
    for (const g of disposables.geos) g.dispose?.();
    for (const m of disposables.mats) m.dispose?.();
    for (const t of disposables.texs) t.dispose?.();
  };

  return root;
}

export class StickmanRenderer {
  constructor(canvas) {
    if (!canvas) {
      throw new Error('StickmanRenderer requires a canvas element.');
    }
    this.canvas = canvas;
    this.width = 1080;
    this.height = 1920;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true
    });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(this.width, this.height, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    if (!rectAreaInited) {
      RectAreaLightUniformsLib.init();
      rectAreaInited = true;
    }

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(45, this.width / this.height, 0.05, 250);
    this.auxCamera = new THREE.PerspectiveCamera(45, this.width / this.height, 0.05, 250);

    this.lighting = new LightingRig(this.scene);
    this.fxManager = new FxManager(this.scene);
    this.post = new PostPipeline(this.renderer, this.scene, this.camera, this.width, this.height);
    this.captions = new CaptionOverlay();

    this.auxRenderTarget = new THREE.WebGLRenderTarget(this.width, this.height, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter
    });
    this.subframeTarget = new THREE.WebGLRenderTarget(this.width, this.height, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter
    });
    this.accumTargets = [
      new THREE.WebGLRenderTarget(this.width, this.height, {
        type: THREE.HalfFloatType,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter
      }),
      new THREE.WebGLRenderTarget(this.width, this.height, {
        type: THREE.HalfFloatType,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter
      })
    ];

    this._accumScene = new THREE.Scene();
    this._accumCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this._accumMat = new THREE.ShaderMaterial({
      uniforms: {
        tPrev: { value: null },
        tCurr: { value: null },
        uPrevWeight: { value: 0 },
        uCurrWeight: { value: 0.2 }
      },
      vertexShader: ACCUM_VERT,
      fragmentShader: ACCUM_FRAG,
      depthTest: false,
      depthWrite: false
    });
    this._accumQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this._accumMat);
    this._accumScene.add(this._accumQuad);

    this._povArms = buildPovArmsRig();
    this._povArms.visible = false;
    this.scene.add(this._povArms);

    this.film = null;
    this.timeline = null;
    this.setCache = new Map();
    this.characterCache = new Map();
    this.shotPropGroups = new Map();

    this.activeSetKey = null;
    this.activeSetObj = null;
    this.activePropGroup = null;
    this.activeActorGroups = [];
    this._boundScreenRestore = null;
  }

  _clearFilmCaches() {
    if (this.activeSetObj?.group) {
      this.scene.remove(this.activeSetObj.group);
    }
    for (const setObj of this.setCache.values()) {
      setObj.dispose?.();
    }
    this.setCache.clear();
    this.activeSetKey = null;
    this.activeSetObj = null;

    for (const g of this.activeActorGroups) {
      this.scene.remove(g);
    }
    this.activeActorGroups = [];
    for (const ch of this.characterCache.values()) {
      ch.dispose?.();
    }
    this.characterCache.clear();

    if (this.activePropGroup) {
      this.scene.remove(this.activePropGroup);
      this.activePropGroup = null;
    }
    this.shotPropGroups.clear();
  }

  async loadFilm(film, wordsOverride = null) {
    let filmObj = film;
    if (typeof film === 'string') {
      const resp = await fetch(film);
      if (!resp.ok) throw new Error(`Failed to fetch film JSON: ${film}`);
      filmObj = await resp.json();
    }

    this._clearFilmCaches();
    this.film = filmObj;

    let words = null;
    if (Array.isArray(wordsOverride)) {
      words = wordsOverride;
    } else if (filmObj.wordsFile) {
      const candidates = [];
      const raw = String(filmObj.wordsFile);
      if (/^(https?:)?\//i.test(raw)) {
        candidates.push(raw);
      } else {
        const rawClean = raw.replace(/^\.?\//, '');
        const rootRel = `/${rawClean}`;
        let relPath = null;
        let baseDir = '';
        if (typeof film === 'string') {
          try {
            if (typeof window !== 'undefined' && window.location?.href) {
              const base = new URL(film, window.location.href);
              baseDir = base.pathname.slice(0, base.pathname.lastIndexOf('/') + 1).replace(/^\/+/, '');
              const rel = new URL(raw, base);
              relPath = rel.origin === window.location.origin
                ? rel.pathname + rel.search
                : rel.href;
            } else {
              const slash = film.lastIndexOf('/');
              const dir = slash >= 0 ? film.slice(0, slash + 1) : '';
              baseDir = dir.replace(/^\/+/, '');
              relPath = `${dir}${rawClean}`;
            }
          } catch {
            // Ignore malformed relative base
          }
        }
        const alreadyRootedInFilmDir = baseDir.length > 0 && rawClean.startsWith(baseDir);
        if (alreadyRootedInFilmDir) {
          candidates.push(rootRel);
          if (relPath && !candidates.includes(relPath)) candidates.push(relPath);
        } else {
          if (relPath) candidates.push(relPath);
          if (!candidates.includes(rootRel)) candidates.push(rootRel);
          if (!candidates.includes(raw)) candidates.push(raw);
        }
      }
      for (const url of candidates) {
        try {
          const res = await fetch(url);
          if (res.ok) {
            words = await res.json();
            break;
          }
        } catch {
          // Try next candidate
        }
      }
    }
    if (!Array.isArray(words)) {
      words = Array.isArray(filmObj.words) ? filmObj.words : [];
    }

    this.timeline = new FilmTimeline(filmObj, words);

    const cast = filmObj.cast || {};
    for (const [id, spec] of Object.entries(cast)) {
      this.characterCache.set(id, new StickmanCharacter(id, spec));
    }

    return {
      totalFrames: this.timeline.totalFrames,
      durationSec: this.timeline.durationSec
    };
  }

  _restoreBoundScreen() {
    if (this._boundScreenRestore) {
      const { mesh, map, emissiveMap } = this._boundScreenRestore;
      if (mesh?.material) {
        mesh.material.map = map;
        mesh.material.emissiveMap = emissiveMap;
        mesh.material.needsUpdate = true;
      }
      this._boundScreenRestore = null;
    }
  }

  _applyCameraEval(camEval, cameraObj) {
    cameraObj.fov = camEval.fov ?? 45;
    cameraObj.aspect = this.width / this.height;
    cameraObj.position.copy(camEval.position);
    cameraObj.up.set(0, 1, 0);
    cameraObj.lookAt(camEval.lookAt);
    if (camEval.roll) {
      cameraObj.rotateZ(camEval.roll);
    }
    cameraObj.updateProjectionMatrix();
    cameraObj.updateMatrixWorld(true);
  }

  _getOrBuildShotProps(shot) {
    if (this.shotPropGroups.has(shot.id)) {
      return this.shotPropGroups.get(shot.id);
    }
    const group = new THREE.Group();
    group.name = `shot_props_${shot.id}`;
    const items = [];
    const propSpecs = Array.isArray(shot.props) ? shot.props : [];
    for (let i = 0; i < propSpecs.length; i++) {
      const spec = propSpecs[i];
      const seed = ((this.film.seed || 1) ^ hashString(`${shot.id}:prop:${i}:${spec.type || 'box'}`)) >>> 0;
      const obj = buildProceduralProp(spec, seed);
      const basePos = new THREE.Vector3(...(spec.pos || [0, 0, 0]));
      const baseRot = new THREE.Euler(...(spec.rot || [0, 0, 0]));
      const s = spec.scale;
      const baseScale = Array.isArray(s)
        ? new THREE.Vector3(s[0] ?? 1, s[1] ?? 1, s[2] ?? 1)
        : new THREE.Vector3(s ?? 1, s ?? 1, s ?? 1);

      const childBasePositions = obj.children.map((c) => c.position.clone());
      items.push({ spec, obj, basePos, baseRot, baseScale, childBasePositions, seed });
      group.add(obj);
    }
    const entry = { group, items };
    this.shotPropGroups.set(shot.id, entry);
    return entry;
  }

  _updateShotProps(shot, localTime, frameIndex, cameraObj) {
    if (this.activePropGroup) {
      this.scene.remove(this.activePropGroup);
      this.activePropGroup = null;
    }
    if (!Array.isArray(shot.props) || shot.props.length === 0) return;

    const entry = this._getOrBuildShotProps(shot);
    for (const item of entry.items) {
      const { spec, obj, basePos, baseRot, baseScale, childBasePositions, seed } = item;
      obj.position.copy(basePos);
      obj.rotation.copy(baseRot);
      obj.scale.copy(baseScale);
      for (let i = 0; i < obj.children.length; i++) {
        obj.children[i].position.copy(childBasePositions[i]);
      }

      const anims = Array.isArray(spec.anim) ? spec.anim : [];
      for (const a of anims) {
        const at = a.at ?? 0;
        const dur = Math.max(0.05, a.duration ?? 0.45);
        const p = clamp((localTime - at) / dur, 0, 1);
        if (p <= 0) continue;

        if (a.do === 'explode') {
          for (let ci = 0; ci < obj.children.length; ci++) {
            const stagger = clamp((localTime - at - ci * 0.08) / dur, 0, 1);
            const e = easeOutBack(stagger);
            obj.children[ci].position.y += e * (0.28 + ci * 0.24);
            obj.children[ci].position.x += e * (ci % 2 === 0 ? -0.14 : 0.14);
          }
        } else if (a.do === 'rotate' || a.do === 'spin') {
          obj.rotation.y += (a.angle ?? Math.PI * 2) * easeInOutSine(p);
        } else if (a.do === 'bounce' || a.do === 'pop') {
          const arc = Math.sin(p * Math.PI);
          obj.position.y += arc * (a.height ?? 0.25);
          const s = 1 + arc * 0.12;
          obj.scale.set(baseScale.x * (1 / Math.sqrt(s)), baseScale.y * s, baseScale.z * (1 / Math.sqrt(s)));
        } else if (a.do === 'slide' && Array.isArray(a.to)) {
          const e = easeInOutSine(p);
          obj.position.lerp(new THREE.Vector3(a.to[0], a.to[1], a.to[2]), e);
        } else if (a.do === 'flush-swirl') {
          obj.rotation.y += p * Math.PI * 4;
        }
      }

      if (spec.hero) {
        applyInkBoil(obj, frameIndex, seed, cameraObj);
      }
    }

    this.scene.add(entry.group);
    this.activePropGroup = entry.group;
  }

  _setupShotScene(shot, localTime, localFrame, frameIndex, shotState, cameraObj) {
    this._restoreBoundScreen();

    // 1. Activate cached set
    const setOpts = shot.setOpts || {};
    const setKey = `${shot.set}:${JSON.stringify(setOpts)}`;
    if (this.activeSetKey !== setKey) {
      if (this.activeSetObj?.group) {
        this.scene.remove(this.activeSetObj.group);
      }
      let setObj = this.setCache.get(setKey);
      if (!setObj) {
        const setSeed = ((this.film.seed || 1) ^ hashString(setKey)) >>> 0;
        setObj = buildSet(shot.set, setOpts, setSeed);
        this.setCache.set(setKey, setObj);
      }
      this.scene.add(setObj.group);
      this.activeSetKey = setKey;
      this.activeSetObj = setObj;
    }

    // 2. Camera evaluation
    const durationSec = Math.max(0.1, shot.t1 - shot.t0);
    const camSeed = ((this.film.seed || 1) ^ hashString(`${shot.id}:cam`)) >>> 0;
    const camEval = evaluateCamera(shot.camera || {}, durationSec, localTime, camSeed);
    this._applyCameraEval(camEval, cameraObj);

    // 3. Lighting preset & mid-shot shifts
    this.lighting.applyPreset(
      shot.lighting || 'day-interior-window',
      frameIndex,
      localTime,
      shot.lightingShifts || [],
      cameraObj
    );
    const lightInfo = this.lighting.getPrimaryLightInfo();

    // 4. Update set & screenReveal binding / foreground wipers
    const tState = shotState.transitionState;
    if (shotState.auxTexture && tState?.type === 'screenReveal' && Array.isArray(this.activeSetObj.screenMeshes) && this.activeSetObj.screenMeshes.length > 0) {
      const idx = clamp(tState.screenIndex ?? 0, 0, this.activeSetObj.screenMeshes.length - 1);
      const screenMesh = this.activeSetObj.screenMeshes[idx];
      if (screenMesh?.material) {
        this._boundScreenRestore = {
          mesh: screenMesh,
          map: screenMesh.material.map,
          emissiveMap: screenMesh.material.emissiveMap
        };
        screenMesh.material.map = shotState.auxTexture;
        screenMesh.material.emissiveMap = shotState.auxTexture;
        screenMesh.material.needsUpdate = true;
      }
    }

    if (typeof this.activeSetObj.update === 'function') {
      this.activeSetObj.update(localTime, frameIndex, shotState);
    }

    if (Array.isArray(this.activeSetObj.heroProps)) {
      for (let i = 0; i < this.activeSetObj.heroProps.length; i++) {
        const hp = this.activeSetObj.heroProps[i];
        const hpSeed = ((this.film.seed || 1) ^ hashString(`${shot.id}:setHero:${i}`)) >>> 0;
        applyInkBoil(hp, frameIndex, hpSeed, cameraObj);
      }
    }

    if (Array.isArray(this.activeSetObj.foregroundWipers) && this.activeSetObj.foregroundWipers.length > 0) {
      const wiper = this.activeSetObj.foregroundWipers[0];
      if (tState?.type === 'wipeByForeground' && tState.active) {
        if (!wiper.userData._origPos) wiper.userData._origPos = wiper.position.clone();
        const dir = tState.direction === 'right' ? 1 : -1;
        const p = tState.wipeProgress ?? tState.progress ?? 0;
        const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(cameraObj.quaternion);
        const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cameraObj.quaternion);
        const sweep = (p * 2 - 1) * 1.4 * dir;
        wiper.position
          .copy(cameraObj.position)
          .addScaledVector(forward, 0.85)
          .addScaledVector(right, sweep);
        wiper.visible = true;
      } else if (wiper.userData._origPos) {
        wiper.position.copy(wiper.userData._origPos);
      }
    }

    // 5. Shot props (with hero outline + ink boil)
    this._updateShotProps(shot, localTime, frameIndex, cameraObj);

    // 6. Camera-locked POV stick-arms if requested
    if (setOpts.povArms && !this.activeSetObj.handlesPovArms) {
      this._povArms.visible = true;
      this._povArms.position.copy(cameraObj.position);
      this._povArms.quaternion.copy(cameraObj.quaternion);
      this._povArms.userData.setProp?.(setOpts.povProp ?? null);
    } else {
      this._povArms.visible = false;
      this._povArms.userData.setProp?.(null);
    }

    // 7. Characters
    for (const g of this.activeActorGroups) {
      this.scene.remove(g);
    }
    this.activeActorGroups = [];

    const ws = shotState.wordState;
    const spokenActive = Boolean(ws?.isSpokenActive);
    const activeWord = spokenActive ? (ws.word?.w ?? '') : '';
    const wordProgress = spokenActive ? (ws.wordProgress ?? 0) : 0;
    const wordEmphasis = Boolean(spokenActive && ws.word?.emphasis);
    const actors = Array.isArray(shot.actors) ? shot.actors : [];

    for (const actorSpec of actors) {
      let ch = this.characterCache.get(actorSpec.id);
      if (!ch) {
        ch = new StickmanCharacter(actorSpec.id, this.film.cast?.[actorSpec.id] || {});
        this.characterCache.set(actorSpec.id, ch);
      }
      const actorSeed = ((this.film.seed || 1) ^ hashString(`${shot.id}:${actorSpec.id}`)) >>> 0;
      const isPunchlineHold = actorSpec.punchlineHoldAt != null
        && localTime >= actorSpec.punchlineHoldAt
        && localTime <= actorSpec.punchlineHoldAt + 0.5;

      const rigState = evaluateRig(actorSpec, {
        localTime,
        localFrame,
        fps: this.film.fps || 30,
        activeWord,
        wordProgress,
        wordEmphasis,
        shotSeed: actorSeed,
        isPunchlineHold
      });
      ch.update(rigState, cameraObj, lightInfo, frameIndex, this.width);
      this.scene.add(ch.group);
      this.activeActorGroups.push(ch.group);
    }

    // 8. Procedural FX
    const fxSeed = ((this.film.seed || 1) ^ hashString(`${shot.id}:fx`)) >>> 0;
    this.fxManager.setShotFx(shot.fx || [], fxSeed);
    this.fxManager.update(localTime, frameIndex, cameraObj.position);

    return camEval;
  }

  renderFrame(frameIndex) {
    if (!this.film || !this.timeline) {
      throw new Error('StickmanRenderer.loadFilm() must be called before renderFrame().');
    }

    const total = this.timeline.totalFrames;
    const clampedFrame = total > 0 ? clamp(Math.round(frameIndex), 0, total - 1) : 0;
    const frameState = this.timeline.getFrameState(clampedFrame);
    const { shot, prevShot, nextShot, localFrame, localTime, wordState, endingState, transitionState } = frameState;

    if (!shot) {
      this.renderer.clear();
      return;
    }

    const fps = this.film.fps || 30;
    const evalFrame = endingState.frozen ? endingState.freezeFrame : clampedFrame;
    const evalTime = evalFrame / fps;

    // Step 5: Auxiliary render for dissolve / screenReveal
    let auxTexture = null;
    if (transitionState?.needsAuxRender) {
      const auxShot = transitionState.auxRole === 'next'
        ? (nextShot || prevShot || shot)
        : (prevShot || nextShot || shot);
      const auxDur = Math.max(0.1, auxShot.t1 - auxShot.t0);
      const auxLocalTime = transitionState.type === 'dissolve'
        ? Math.max(0, evalTime - auxShot.t0)
        : (localTime % auxDur);
      const auxLocalFrame = Math.round(auxLocalTime * fps);

      this._setupShotScene(auxShot, auxLocalTime, auxLocalFrame, evalFrame, {
        shot: auxShot,
        prevShot: null,
        nextShot: null,
        transitionState: { type: 'cut', active: false, progress: 1 },
        wordState,
        auxTexture: null
      }, this.auxCamera);

      const prevTarget = this.renderer.getRenderTarget();
      this.renderer.setRenderTarget(this.auxRenderTarget);
      this.renderer.clear();
      this.renderer.render(this.scene, this.auxCamera);
      this.renderer.setRenderTarget(prevTarget);
      auxTexture = this.auxRenderTarget.texture;
    }

    const primaryShotState = {
      shot,
      prevShot,
      nextShot,
      transitionState,
      wordState,
      auxTexture
    };

    // Step 6: 5-subframe motion blur accumulation for whipPan / snapZoom
    const move = shot.camera?.move || 'pushIn';
    const inSubframeBlur = !endingState.frozen && (
      (move === 'whipPan' && localFrame < (shot.camera?.blurFrames ?? 6)) ||
      (move === 'snapZoom' && localFrame < (shot.camera?.blurFrames ?? 4)) ||
      (transitionState?.type === 'whipPan' && transitionState.active)
    );

    let accumTex = null;
    let camEval = null;

    if (inSubframeBlur) {
      let readIdx = 0;
      let writeIdx = 1;
      for (let subIdx = 0; subIdx < 5; subIdx++) {
        const subOffset = -0.5 + (subIdx + 0.5) / 5;
        const subT = clamp(evalTime + subOffset / fps, shot.t0, shot.t1);
        const subLocalTime = Math.max(0, subT - shot.t0);
        const subLocalFrame = Math.round(subLocalTime * fps);

        this._setupShotScene(shot, subLocalTime, subLocalFrame, evalFrame, primaryShotState, this.camera);

        this.renderer.setRenderTarget(this.subframeTarget);
        this.renderer.clear();
        this.renderer.render(this.scene, this.camera);

        this._accumMat.uniforms.tPrev.value = this.accumTargets[readIdx].texture;
        this._accumMat.uniforms.tCurr.value = this.subframeTarget.texture;
        this._accumMat.uniforms.uPrevWeight.value = subIdx === 0 ? 0.0 : 1.0;
        this._accumMat.uniforms.uCurrWeight.value = 0.2;

        this.renderer.setRenderTarget(this.accumTargets[writeIdx]);
        this.renderer.clear();
        this.renderer.render(this._accumScene, this._accumCam);

        const tmp = readIdx;
        readIdx = writeIdx;
        writeIdx = tmp;
      }
      this.renderer.setRenderTarget(null);
      accumTex = this.accumTargets[readIdx].texture;
    }

    // Ensure primary scene & camera are aligned to exact center frame
    camEval = this._setupShotScene(shot, localTime, localFrame, evalFrame, primaryShotState, this.camera);

    // Step 7: Post-processing EffectComposer
    const presetName = shot.lighting || 'day-interior-window';
    const presetMeta = LIGHTING_PRESETS[presetName] || {};
    const lensMm = shot.camera?.lens ?? 45;
    const dofEnabled = Boolean(shot.camera?.dof || lensMm >= 85);
    const dofFocus = shot.camera?.dofFocus ?? camEval.position.distanceTo(camEval.lookAt);

    this.post.configure({
      preset: presetName,
      dof: dofEnabled,
      dofFocus,
      godRays: presetMeta.godRays ?? 0,
      bloomStrength: presetMeta.bloomStrength ?? 0.45,
      vignette: presetMeta.vignette ?? 0.30,
      grade: presetMeta.grade ?? {},
      accumTex,
      frameIndex: clampedFrame,
      flashColor: transitionState?.flashColor ?? '#ffffff',
      flashAlpha: transitionState?.flashAlpha ?? 0,
      dissolveTex: transitionState?.type === 'dissolve' && transitionState.active ? auxTexture : null,
      dissolveMix: transitionState?.type === 'dissolve' && transitionState.active
        ? clamp(1 - (transitionState.progress ?? 0), 0, 1)
        : 0
    });
    this.post.render();

    // Step 8: Post-FX orthographic captions + closing iris stamp
    let irisScreenNorm = null;
    if (endingState?.irisTarget) {
      const targetVec = new THREE.Vector3(
        endingState.irisTarget[0] ?? 0,
        endingState.irisTarget[1] ?? 1.1,
        endingState.irisTarget[2] ?? 0
      );
      targetVec.project(this.camera);
      irisScreenNorm = [targetVec.x * 0.5 + 0.5, targetVec.y * 0.5 + 0.5];
    }

    const prevAutoClear = this.renderer.autoClear;
    this.renderer.autoClear = false;
    this.renderer.clearDepth();
    this.captions.renderOverlay(
      this.renderer,
      wordState ? { word: wordState.word, ageFrames: wordState.ageFrames } : null,
      { frozen: endingState.frozen, irisProgress: endingState.irisProgress },
      irisScreenNorm
    );
    this.renderer.autoClear = prevAutoClear;
  }

  dispose() {
    this._restoreBoundScreen();
    this._clearFilmCaches();
    this.lighting?.dispose?.();
    this.fxManager?.dispose?.();
    this.post?.dispose?.();
    this.captions?.dispose?.();
    this.auxRenderTarget?.dispose?.();
    this.subframeTarget?.dispose?.();
    this.accumTargets.forEach((t) => t.dispose());
    this._accumQuad?.geometry?.dispose?.();
    this._accumMat?.dispose?.();
    this._povArms?.userData?.dispose?.();
    this.renderer?.dispose?.();
  }
}
