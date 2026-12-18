import * as THREE from 'three';
import { clamp, smoothstep } from './easing.js';

export const LIGHTING_PRESETS = {
  'day-interior-window': {
    godRays: 0.55,
    bloomStrength: 0.42,
    vignette: 0.26,
    grade: {
      lift: [0.0, 0.0, 0.01],
      gamma: [1.0, 1.0, 1.0],
      gain: [1.04, 1.01, 0.96],
      saturation: 1.05,
      shadowTint: [0.05, 0.07, 0.14],
      highlightTint: [1.0, 0.96, 0.88],
      splitStrength: 0.12
    }
  },
  'night-cell-moon': {
    godRays: 0.12,
    bloomStrength: 0.62,
    vignette: 0.36,
    grade: {
      lift: [0.01, 0.01, 0.05],
      gamma: [0.96, 0.97, 1.03],
      gain: [0.95, 0.96, 1.08],
      saturation: 1.10,
      shadowTint: [0.08, 0.10, 0.32],
      highlightTint: [1.0, 0.78, 0.48],
      splitStrength: 0.24
    }
  },
  'vault-gold': {
    godRays: 0.25,
    bloomStrength: 0.58,
    vignette: 0.32,
    grade: {
      lift: [0.02, 0.01, 0.0],
      gamma: [1.02, 1.00, 0.95],
      gain: [1.08, 1.02, 0.88],
      saturation: 1.14,
      shadowTint: [0.18, 0.12, 0.06],
      highlightTint: [1.0, 0.91, 0.68],
      splitStrength: 0.20
    }
  },
  'canteen-spotlight': {
    godRays: 0.60,
    bloomStrength: 0.48,
    vignette: 0.40,
    grade: {
      lift: [-0.01, -0.01, 0.0],
      gamma: [0.98, 0.98, 1.0],
      gain: [1.05, 1.02, 0.96],
      saturation: 0.96,
      shadowTint: [0.07, 0.09, 0.14],
      highlightTint: [1.0, 0.95, 0.82],
      splitStrength: 0.16
    }
  },
  'fluorescent-institutional': {
    godRays: 0.0,
    bloomStrength: 0.38,
    vignette: 0.25,
    grade: {
      lift: [0.0, 0.01, 0.02],
      gamma: [1.01, 1.02, 1.03],
      gain: [0.97, 1.01, 1.05],
      saturation: 0.95,
      shadowTint: [0.08, 0.12, 0.16],
      highlightTint: [0.94, 0.98, 1.0],
      splitStrength: 0.10
    }
  },
  'space-sun': {
    godRays: 0.08,
    bloomStrength: 0.86,
    vignette: 0.30,
    grade: {
      lift: [-0.02, -0.02, -0.01],
      gamma: [0.96, 0.98, 1.02],
      gain: [1.08, 1.06, 1.02],
      saturation: 1.12,
      shadowTint: [0.02, 0.03, 0.08],
      highlightTint: [1.0, 0.98, 0.92],
      splitStrength: 0.14
    }
  },
  'control-room-blue': {
    godRays: 0.10,
    bloomStrength: 0.72,
    vignette: 0.35,
    grade: {
      lift: [0.0, 0.02, 0.06],
      gamma: [0.96, 0.99, 1.06],
      gain: [0.92, 1.00, 1.10],
      saturation: 1.18,
      shadowTint: [0.05, 0.10, 0.28],
      highlightTint: [0.68, 0.94, 1.0],
      splitStrength: 0.24
    }
  },
  'night-sleep-blue': {
    godRays: 0.0,
    bloomStrength: 0.36,
    vignette: 0.38,
    grade: {
      lift: [0.0, 0.01, 0.04],
      gamma: [0.95, 0.97, 1.05],
      gain: [0.88, 0.92, 1.06],
      saturation: 0.78,
      shadowTint: [0.05, 0.08, 0.22],
      highlightTint: [0.85, 0.88, 1.0],
      splitStrength: 0.18
    }
  },
  'exterior-sunny': {
    godRays: 0.22,
    bloomStrength: 0.44,
    vignette: 0.25,
    grade: {
      lift: [0.01, 0.01, 0.0],
      gamma: [1.02, 1.01, 0.99],
      gain: [1.06, 1.03, 0.96],
      saturation: 1.08,
      shadowTint: [0.12, 0.16, 0.24],
      highlightTint: [1.0, 0.96, 0.86],
      splitStrength: 0.12
    }
  }
};

function createGodRayCone() {
  const geo = new THREE.ConeGeometry(1.75, 5.8, 24, 1, true);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xfff1dc) },
      uOpacity: { value: 0.16 },
      uTime: { value: 0 }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        float fresnel = abs(dot(normalize(vNormalView), normalize(vViewPos)));
        float edgeFade = pow(clamp(fresnel, 0.0, 1.0), 1.4);
        float lenFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
        float streaks = 0.65 + 0.35 * noise(vec2(vUv.x * 12.0, vUv.y * 3.0 - uTime * 0.45));
        float alpha = uOpacity * edgeFade * lenFade * streaks;
        gl_FragColor = vec4(uColor * 1.25, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'lighting_god_ray_cone';
  mesh.userData.noSSAO = true;
  mesh.visible = false;
  return mesh;
}

function configureShadowCamera(shadowCam, halfSize = 5.0) {
  shadowCam.left = -halfSize;
  shadowCam.right = halfSize;
  shadowCam.top = halfSize;
  shadowCam.bottom = -halfSize;
  shadowCam.near = 0.4;
  shadowCam.far = 28;
  shadowCam.updateProjectionMatrix();
}

export class LightingRig {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'lighting_rig';

    // Key Directional Light (2048 shadow)
    this.keyDir = new THREE.DirectionalLight(0xfff1dc, 3.0);
    this.keyDir.castShadow = true;
    this.keyDir.shadow.mapSize.set(2048, 2048);
    this.keyDir.shadow.bias = -0.0005;
    this.keyDir.shadow.normalBias = 0.02;
    configureShadowCamera(this.keyDir.shadow.camera, 5.5);
    this.keyDir.target.position.set(0, 0.8, 0);
    this.group.add(this.keyDir, this.keyDir.target);

    // Key Spot Light (2048 shadow)
    this.keySpot = new THREE.SpotLight(0xffe2a8, 0, 18, 0.55, 0.35, 1.4);
    this.keySpot.castShadow = true;
    this.keySpot.shadow.mapSize.set(2048, 2048);
    this.keySpot.shadow.bias = -0.0005;
    this.keySpot.shadow.normalBias = 0.02;
    this.keySpot.shadow.camera.near = 0.4;
    this.keySpot.shadow.camera.far = 20;
    this.keySpot.target.position.set(0, 0.5, -0.3);
    this.group.add(this.keySpot, this.keySpot.target);

    // Ambient & Hemisphere
    this.ambient = new THREE.AmbientLight(0xffffff, 0.25);
    this.hemi = new THREE.HemisphereLight(0xcfe0ff, 0x5a3a40, 0.6);
    this.group.add(this.ambient, this.hemi);

    // Rim / Fill Directional Light
    this.fillDir = new THREE.DirectionalLight(0xdce8ff, 0.3);
    this.fillDir.position.set(-4, 3, 4);
    this.group.add(this.fillDir);

    // Practical Point Light (under-glow / bedside lamp / hole-glow)
    this.practicalPoint = new THREE.PointLight(0xffb347, 0, 5, 2);
    this.group.add(this.practicalPoint);

    // Shift / Alarm / Door-Open Point Light
    this.shiftPoint = new THREE.PointLight(0xff2222, 0, 8, 1.8);
    this.group.add(this.shiftPoint);

    // 4 Reusable RectAreaLights for ceiling grid & monitors
    this.rectLights = [];
    for (let i = 0; i < 4; i++) {
      const rl = new THREE.RectAreaLight(0xeef4ff, 0, 1.4, 0.8);
      this.group.add(rl);
      this.rectLights.push(rl);
    }

    // God-ray cone mesh
    this.godRayCone = createGodRayCone();
    this.group.add(this.godRayCone);

    this._fog = new THREE.FogExp2(0xcde2f2, 0.016);

    // Primary info cache
    this._keyDirWorld = new THREE.Vector3(0.5, 0.8, 0.3).normalize();
    this._ambientColor = new THREE.Color(0x9aa4b4);
    this._practicalColor = null;
    this._practicalPosWorld = null;
    this._practicalStrength = 0;

    this.scene.add(this.group);
  }

  applyPreset(presetName, frameIndex = 0, localTime = 0, shifts = [], camera = null) {
    void frameIndex;
    void camera;

    const name = LIGHTING_PRESETS[presetName] ? presetName : 'day-interior-window';

    // Reset baseline state
    this.keyDir.intensity = 0;
    this.keyDir.castShadow = false;
    this.keySpot.intensity = 0;
    this.keySpot.castShadow = false;
    this.ambient.intensity = 0.2;
    this.ambient.color.setHex(0xffffff);
    this.hemi.intensity = 0;
    this.fillDir.intensity = 0;
    this.practicalPoint.intensity = 0;
    this.shiftPoint.intensity = 0;
    for (const rl of this.rectLights) rl.intensity = 0;
    this.godRayCone.visible = false;
    this.scene.fog = null;

    this._practicalColor = null;
    this._practicalPosWorld = null;
    this._practicalStrength = 0;

    let activeKeyPos = new THREE.Vector3(4, 6, 3);
    let activeKeyTarget = new THREE.Vector3(0, 0.8, 0);

    if (name === 'day-interior-window') {
      this.keyDir.color.setHex(0xfff1dc);
      this.keyDir.intensity = 3.0;
      this.keyDir.castShadow = true;
      activeKeyPos.set(5.2, 5.0, 1.4);
      activeKeyTarget.set(0, 0.8, -0.2);
      this.keyDir.position.copy(activeKeyPos);
      this.keyDir.target.position.copy(activeKeyTarget);

      this.hemi.color.setHex(0xcfe0ff);
      this.hemi.groundColor.setHex(0x5a3a40);
      this.hemi.intensity = 0.6;
      this.ambient.color.setHex(0xfff5e8);
      this.ambient.intensity = 0.22;

      this.godRayCone.visible = true;
      this.godRayCone.position.set(2.3, 2.7, 0.4);
      this.godRayCone.rotation.set(0, 0, Math.PI * 0.27);
      this.godRayCone.material.uniforms.uColor.value.setHex(0xfff1dc);
      this.godRayCone.material.uniforms.uOpacity.value = 0.16;
      this.godRayCone.material.uniforms.uTime.value = localTime;

      this._ambientColor.setHex(0xcfe0ff);
    } else if (name === 'night-cell-moon') {
      this.keyDir.color.setHex(0x6f86ff);
      this.keyDir.intensity = 1.2;
      this.keyDir.castShadow = true;
      activeKeyPos.set(4.0, 5.5, 2.2);
      activeKeyTarget.set(0, 0.8, 0);
      this.keyDir.position.copy(activeKeyPos);
      this.keyDir.target.position.copy(activeKeyTarget);

      this.ambient.color.setHex(0x1b1f4a);
      this.ambient.intensity = 0.35;
      this.hemi.color.setHex(0x2d3a78);
      this.hemi.groundColor.setHex(0x3a2614);
      this.hemi.intensity = 0.35;

      // Warm amber under-glow point light (intensity 25)
      this.practicalPoint.color.setHex(0xffb347);
      this.practicalPoint.intensity = 25;
      this.practicalPoint.distance = 4.2;
      this.practicalPoint.decay = 2;
      this.practicalPoint.position.set(0, 0.22, -0.2);

      this._ambientColor.setHex(0x6677b8);
      this._practicalColor = new THREE.Color(0xffb347);
      this._practicalPosWorld = this.practicalPoint.position.clone();
      this._practicalStrength = 0.95;
    } else if (name === 'vault-gold') {
      this.keySpot.color.setHex(0xffe2a8);
      this.keySpot.intensity = 34;
      this.keySpot.angle = 0.65;
      this.keySpot.penumbra = 0.45;
      this.keySpot.distance = 16;
      this.keySpot.decay = 1.3;
      this.keySpot.castShadow = true;
      activeKeyPos.set(0.5, 5.2, 1.4);
      activeKeyTarget.set(0, 0.6, -0.35);
      this.keySpot.position.copy(activeKeyPos);
      this.keySpot.target.position.copy(activeKeyTarget);

      this.ambient.color.setHex(0x4a3820);
      this.ambient.intensity = 0.65;
      this.hemi.color.setHex(0xffe6b8);
      this.hemi.groundColor.setHex(0x3b2c1a);
      this.hemi.intensity = 0.48;
      this.fillDir.color.setHex(0xffd78a);
      this.fillDir.intensity = 0.55;

      this._ambientColor.setHex(0xffe2a8);
      this._practicalColor = new THREE.Color(0xffd84a);
      this._practicalPosWorld = new THREE.Vector3(0, 1.15, -0.35);
      this._practicalStrength = 0.55;
    } else if (name === 'canteen-spotlight') {
      this.keySpot.color.setHex(0xfff0d4);
      this.keySpot.intensity = 46;
      this.keySpot.angle = 0.42;
      this.keySpot.penumbra = 0.25;
      this.keySpot.distance = 16;
      this.keySpot.decay = 1.4;
      this.keySpot.castShadow = true;
      activeKeyPos.set(0.0, 5.0, 0.4);
      activeKeyTarget.set(0, 0.2, -0.2);
      this.keySpot.position.copy(activeKeyPos);
      this.keySpot.target.position.copy(activeKeyTarget);

      this.ambient.color.setHex(0x2a2f3a);
      this.ambient.intensity = 0.26;
      this.hemi.color.setHex(0x3b4558);
      this.hemi.groundColor.setHex(0x1b1e26);
      this.hemi.intensity = 0.25;

      this.godRayCone.visible = true;
      this.godRayCone.position.set(0, 2.5, -0.1);
      this.godRayCone.rotation.set(0, 0, 0);
      this.godRayCone.material.uniforms.uColor.value.setHex(0xfff0d4);
      this.godRayCone.material.uniforms.uOpacity.value = 0.14;
      this.godRayCone.material.uniforms.uTime.value = localTime;

      this._ambientColor.setHex(0x525c70);
    } else if (name === 'fluorescent-institutional') {
      this.keyDir.color.setHex(0xeef4ff);
      this.keyDir.intensity = 1.4;
      this.keyDir.castShadow = true;
      activeKeyPos.set(1.5, 5.2, 2.5);
      activeKeyTarget.set(0, 0.7, -0.3);
      this.keyDir.position.copy(activeKeyPos);
      this.keyDir.target.position.copy(activeKeyTarget);

      this.ambient.color.setHex(0xeef4ff);
      this.ambient.intensity = 0.62;
      this.hemi.color.setHex(0xf2f7ff);
      this.hemi.groundColor.setHex(0x7c8790);
      this.hemi.intensity = 0.52;

      const gridPos = [
        [-1.8, 5.2, -1.5],
        [1.8, 5.2, -1.5],
        [-1.8, 5.2, 1.0],
        [1.8, 5.2, 1.0]
      ];
      for (let i = 0; i < 4; i++) {
        const rl = this.rectLights[i];
        rl.color.setHex(0xeef4ff);
        rl.intensity = 7.5;
        rl.width = 1.5;
        rl.height = 0.7;
        rl.position.set(gridPos[i][0], gridPos[i][1], gridPos[i][2]);
        rl.lookAt(gridPos[i][0], 0, gridPos[i][2]);
      }
      this._ambientColor.setHex(0xeef4ff);
    } else if (name === 'space-sun') {
      this.keyDir.color.setHex(0xffffff);
      this.keyDir.intensity = 4.0;
      this.keyDir.castShadow = true;
      activeKeyPos.set(6.5, 3.2, 2.0);
      activeKeyTarget.set(0, 1.0, -1.0);
      this.keyDir.position.copy(activeKeyPos);
      this.keyDir.target.position.copy(activeKeyTarget);

      this.ambient.color.setHex(0x05060c);
      this.ambient.intensity = 0.08;
      this.hemi.intensity = 0.04;
      this.hemi.color.setHex(0x101830);
      this.hemi.groundColor.setHex(0x04050a);

      this._ambientColor.setHex(0x4c5878);
      this._practicalColor = new THREE.Color(0x52b8ff);
      this._practicalPosWorld = new THREE.Vector3(-1.1, 2.2, -7.8);
      this._practicalStrength = 0.45;
    } else if (name === 'control-room-blue') {
      this.keyDir.color.setHex(0x6da4ff);
      this.keyDir.intensity = 1.05;
      this.keyDir.castShadow = true;
      activeKeyPos.set(-1.5, 4.2, 3.2);
      activeKeyTarget.set(0, 0.8, -1.0);
      this.keyDir.position.copy(activeKeyPos);
      this.keyDir.target.position.copy(activeKeyTarget);

      this.ambient.color.setHex(0x1a2a6a);
      this.ambient.intensity = 0.42;
      this.hemi.color.setHex(0x28459e);
      this.hemi.groundColor.setHex(0x121830);
      this.hemi.intensity = 0.35;

      // Cyan & red RectAreaLight monitors
      const monSpecs = [
        { pos: [0, 2.35, -3.15], look: [0, 1.2, 0.5], col: 0x00d8ff, int: 9.0, w: 1.9, h: 1.1 },
        { pos: [-1.75, 2.35, -3.0], look: [0, 1.1, 0.5], col: 0x00d8ff, int: 6.5, w: 1.0, h: 0.7 },
        { pos: [1.75, 2.35, -3.0], look: [0, 1.1, 0.5], col: 0xff3344, int: 7.0, w: 1.0, h: 0.7 },
        { pos: [0, 0.9, -1.6], look: [0, 0.9, 1.0], col: 0x00c8ff, int: 3.5, w: 1.2, h: 0.4 }
      ];
      for (let i = 0; i < 4; i++) {
        const ms = monSpecs[i];
        const rl = this.rectLights[i];
        rl.color.setHex(ms.col);
        rl.intensity = ms.int;
        rl.width = ms.w;
        rl.height = ms.h;
        rl.position.set(ms.pos[0], ms.pos[1], ms.pos[2]);
        rl.lookAt(ms.look[0], ms.look[1], ms.look[2]);
      }

      this._ambientColor.setHex(0x5278d8);
      this._practicalColor = new THREE.Color(0x00d8ff);
      this._practicalPosWorld = new THREE.Vector3(0, 2.2, -3.1);
      this._practicalStrength = 0.72;
    } else if (name === 'night-sleep-blue') {
      this.keyDir.color.setHex(0x4160a8);
      this.keyDir.intensity = 0.65;
      this.keyDir.castShadow = true;
      activeKeyPos.set(3.2, 4.8, 2.6);
      activeKeyTarget.set(0, 0.8, 0);
      this.keyDir.position.copy(activeKeyPos);
      this.keyDir.target.position.copy(activeKeyTarget);

      this.ambient.color.setHex(0x162040);
      this.ambient.intensity = 0.28;
      this.hemi.color.setHex(0x1f2f5c);
      this.hemi.groundColor.setHex(0x0d1224);
      this.hemi.intensity = 0.25;

      // Single small warm bedside/desk lamp
      this.practicalPoint.color.setHex(0xffbb66);
      this.practicalPoint.intensity = 8.5;
      this.practicalPoint.distance = 4.5;
      this.practicalPoint.decay = 2;
      this.practicalPoint.position.set(-1.85, 1.25, -0.55);

      this._ambientColor.setHex(0x4862a8);
      this._practicalColor = new THREE.Color(0xffbb66);
      this._practicalPosWorld = this.practicalPoint.position.clone();
      this._practicalStrength = 0.65;
    } else if (name === 'exterior-sunny') {
      this.keyDir.color.setHex(0xffe9c4);
      this.keyDir.intensity = 3.5;
      this.keyDir.castShadow = true;
      activeKeyPos.set(5.8, 6.2, 4.4);
      activeKeyTarget.set(0, 0.8, 0);
      this.keyDir.position.copy(activeKeyPos);
      this.keyDir.target.position.copy(activeKeyTarget);

      this.hemi.color.setHex(0x9bd2ff);
      this.hemi.groundColor.setHex(0x7c6a56);
      this.hemi.intensity = 0.85;
      this.ambient.color.setHex(0xfff4e2);
      this.ambient.intensity = 0.24;

      this.scene.fog = this._fog;
      this._ambientColor.setHex(0xc8e4ff);
    }

    // Apply mid-shot dynamic lightingShifts
    if (Array.isArray(shifts)) {
      for (const sh of shifts) {
        const at = sh.at ?? 0;
        const dur = Math.max(0.05, sh.duration ?? 0.5);
        if (localTime < at) continue;

        if (sh.type === 'door-open') {
          const p = smoothstep(0, 1, clamp((localTime - at) / dur, 0, 1));
          this.shiftPoint.color.setHex(0xffe0a4);
          this.shiftPoint.position.set(2.4, 1.8, 0.4);
          this.shiftPoint.distance = 8;
          this.shiftPoint.intensity = 22 * p;
          this.fillDir.color.setHex(0xffe2ae);
          this.fillDir.intensity += 0.9 * p;
          this._practicalColor = new THREE.Color(0xffe0a4);
          this._practicalPosWorld = this.shiftPoint.position.clone();
          this._practicalStrength = Math.max(this._practicalStrength, 0.85 * p);
        } else if (sh.type === 'hole-glow') {
          const p = smoothstep(0, 1, clamp((localTime - at) / dur, 0, 1));
          this.practicalPoint.color.setHex(0xffb347);
          this.practicalPoint.position.set(0, 0.24, -0.2);
          this.practicalPoint.distance = 4.5;
          this.practicalPoint.decay = 2;
          this.practicalPoint.intensity = 25 * p;
          this._practicalColor = new THREE.Color(0xffb347);
          this._practicalPosWorld = this.practicalPoint.position.clone();
          this._practicalStrength = Math.max(this._practicalStrength, p);
        } else if (sh.type === 'red-alarm') {
          if (localTime <= at + dur) {
            const pulse = 0.45 + 0.55 * (Math.sin((localTime - at) * 18.0) * 0.5 + 0.5);
            this.shiftPoint.color.setHex(0xff2222);
            this.shiftPoint.position.set(0, 2.4, 1.2);
            this.shiftPoint.distance = 10;
            this.shiftPoint.intensity = 26 * pulse;
            this._practicalColor = new THREE.Color(0xff2222);
            this._practicalPosWorld = this.shiftPoint.position.clone();
            this._practicalStrength = 0.95 * pulse;
          }
        }
      }
    }

    this._keyDirWorld.copy(activeKeyPos).sub(activeKeyTarget).normalize();
    this.keyDir.target.updateMatrixWorld(true);
    this.keySpot.target.updateMatrixWorld(true);
  }

  getPrimaryLightInfo() {
    return {
      keyDirWorld: this._keyDirWorld.clone(),
      ambientColor: this._ambientColor.clone(),
      practicalColor: this._practicalColor ? this._practicalColor.clone() : null,
      practicalPosWorld: this._practicalPosWorld ? this._practicalPosWorld.clone() : null,
      practicalStrength: this._practicalStrength
    };
  }

  dispose() {
    if (this.scene.fog === this._fog) {
      this.scene.fog = null;
    }
    this.keyDir.shadow?.map?.dispose?.();
    this.keySpot.shadow?.map?.dispose?.();
    this.godRayCone.geometry.dispose();
    this.godRayCone.material.dispose();
    this.scene.remove(this.group);
  }
}
