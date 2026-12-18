import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { SSAOPass } from 'three/examples/jsm/postprocessing/SSAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader.js';
import { SimplexNoise } from 'three/examples/jsm/math/SimplexNoise.js';
import { mulberry32 } from './prng.js';
import { clamp } from './easing.js';

const PRESET_GOD_RAY_COLORS = {
  'day-interior-window': 0xfff1dc,
  'night-cell-moon': 0x7e96ff,
  'vault-gold': 0xffe4a0,
  'canteen-spotlight': 0xfff0d4,
  'fluorescent-institutional': 0xeef4ff,
  'space-sun': 0xfff6dc,
  'control-room-blue': 0x52c8ff,
  'night-sleep-blue': 0x6280c8,
  'exterior-sunny': 0xffe9c4
};

function hasNonDepthMaterial(mat) {
  if (!mat) return false;
  const mats = Array.isArray(mat) ? mat : [mat];
  for (const m of mats) {
    if (!m) continue;
    if (m.colorWrite === false || m.transparent === true || m.depthWrite === false) {
      return true;
    }
    if (m.uniforms && (m.uniforms.uP0 !== undefined || m.uniforms.uOutlinePx !== undefined)) {
      return true;
    }
  }
  return false;
}

function shouldHideInDepthPass(obj) {
  if (!obj) return false;
  if (obj.userData?.noSSAO) return true;
  if (obj.isPoints || obj.isLine || obj.isSprite) return true;
  if (obj.isMesh && hasNonDepthMaterial(obj.material)) return true;
  return false;
}

class AccumInputPass extends Pass {
  constructor() {
    super();
    this.needsSwap = true;
    this.clear = false;
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        tAccum: { value: null }
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tAccum;
        varying vec2 vUv;
        void main() {
          gl_FragColor = texture2D(tAccum, vUv);
        }
      `,
      blending: THREE.NoBlending,
      depthTest: false,
      depthWrite: false
    });
    this.fsQuad = new FullScreenQuad(this.material);
  }

  render(renderer, writeBuffer /*, readBuffer, deltaTime, maskActive */) {
    const oldAutoClear = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    renderer.clear();
    this.fsQuad.render(renderer);
    renderer.autoClear = oldAutoClear;
  }

  dispose() {
    this.material.dispose();
    this.fsQuad.dispose();
  }
}

const HDR_COMPOSITE_SHADER = {
  name: 'LinearHDRCompositeShader',
  uniforms: {
    tDiffuse: { value: null },
    tDissolve: { value: null },
    uDissolveMix: { value: 0.0 },
    uGodRays: { value: 0.0 },
    uGodRayColor: { value: new THREE.Color(0xfff1dc) },
    uFlashColor: { value: new THREE.Color(0xffffff) },
    uFlashAlpha: { value: 0.0 }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform sampler2D tDissolve;
    uniform float uDissolveMix;
    uniform float uGodRays;
    uniform vec3 uGodRayColor;
    uniform vec3 uFlashColor;
    uniform float uFlashAlpha;
    varying vec2 vUv;

    void main() {
      vec4 baseSample = texture2D(tDiffuse, vUv);
      vec3 col = baseSample.rgb;

      if (uGodRays > 0.001) {
        vec2 rayOrigin = vec2(0.66, 0.88);
        vec2 toFrag = vUv - rayOrigin;
        float dist = length(toFrag);
        vec2 stepUv = toFrag * 0.045;
        vec2 sampleUv = vUv;
        float accum = 0.0;
        float weight = 1.0;
        for (int i = 0; i < 8; i++) {
          sampleUv -= stepUv;
          vec3 sCol = texture2D(tDiffuse, clamp(sampleUv, 0.0, 1.0)).rgb;
          float sLuma = dot(sCol, vec3(0.2126, 0.7152, 0.0722));
          accum += smoothstep(0.45, 1.35, sLuma) * weight;
          weight *= 0.86;
        }
        float radial = smoothstep(1.30, 0.05, dist);
        col += uGodRayColor * (accum / 8.0) * radial * uGodRays * 0.34;
      }

      if (uDissolveMix > 0.0005) {
        vec3 prevCol = texture2D(tDissolve, vUv).rgb;
        col = mix(col, prevCol, clamp(uDissolveMix, 0.0, 1.0));
      }

      if (uFlashAlpha > 0.0005) {
        col = mix(col, uFlashColor * 2.2, clamp(uFlashAlpha, 0.0, 1.0));
      }

      gl_FragColor = vec4(col, baseSample.a);
    }
  `
};

const GRADE_VIGNETTE_GRAIN_SHADER = {
  name: 'GradeVignetteGrainShader',
  uniforms: {
    tDiffuse: { value: null },
    uLift: { value: new THREE.Vector3(0, 0, 0) },
    uGamma: { value: new THREE.Vector3(1, 1, 1) },
    uGain: { value: new THREE.Vector3(1, 1, 1) },
    uSaturation: { value: 1.0 },
    uShadowTint: { value: new THREE.Vector3(0, 0, 0) },
    uHighlightTint: { value: new THREE.Vector3(1, 1, 1) },
    uSplitStrength: { value: 0.0 },
    uVignette: { value: 0.30 },
    uAspect: { value: 1080 / 1920 },
    uResolution: { value: new THREE.Vector2(1080, 1920) },
    uFrameIndex: { value: 0.0 },
    uGrainAmount: { value: 0.025 }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec3 uLift;
    uniform vec3 uGamma;
    uniform vec3 uGain;
    uniform float uSaturation;
    uniform vec3 uShadowTint;
    uniform vec3 uHighlightTint;
    uniform float uSplitStrength;
    uniform float uVignette;
    uniform float uAspect;
    uniform vec2 uResolution;
    uniform float uFrameIndex;
    uniform float uGrainAmount;
    varying vec2 vUv;

    float hash12(vec2 p, float frame) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031 + vec3(frame * 0.0713, frame * 0.1137, frame * 0.1791));
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec4 baseSample = texture2D(tDiffuse, vUv);
      vec3 col = clamp(baseSample.rgb, 0.0, 1.0);

      // Lift / Gain / Gamma (guard pow base against 0.0 on SwiftShader)
      col = max(vec3(0.0), col * uGain + uLift);
      vec3 clampedCol = clamp(col, 0.0, 1.0);
      vec3 gammaExp = 1.0 / max(uGamma, vec3(0.1));
      col = mix(vec3(0.0), pow(max(clampedCol, vec3(1e-5)), gammaExp), step(vec3(1e-5), clampedCol));

      // Saturation
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);

      // Split toning (shadowTint / highlightTint)
      if (uSplitStrength > 0.001) {
        float shadowMask = 1.0 - smoothstep(0.08, 0.55, luma);
        float highMask = smoothstep(0.45, 0.92, luma);
        vec3 splitCol = mix(col, col * (0.65 + uShadowTint * 0.7) + uShadowTint * 0.14, shadowMask);
        splitCol = mix(splitCol, splitCol * uHighlightTint, highMask);
        col = mix(col, splitCol, clamp(uSplitStrength, 0.0, 1.0));
      }

      // Vignette (0.25 - 0.40)
      vec2 centered = (vUv - 0.5) * vec2(uAspect, 1.0);
      float r2 = dot(centered, centered);
      float vig = 1.0 - clamp(uVignette, 0.0, 0.75) * smoothstep(0.14, 0.88, r2);
      col *= vig;

      // Deterministic 2.5% film grain seeded by uFrameIndex
      vec2 pxCoord = floor(vUv * uResolution);
      float n1 = hash12(pxCoord, uFrameIndex);
      float n2 = hash12(pxCoord + vec2(17.0, 31.0), uFrameIndex);
      float grain = (n1 + n2 - 1.0) * uGrainAmount;
      col = clamp(col + vec3(grain), 0.0, 1.0);

      gl_FragColor = vec4(col, baseSample.a);
    }
  `
};

export class PostPipeline {
  constructor(renderer, scene, camera, width = 1080, height = 1920) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.width = width;
    this.height = height;

    this._dummyDissolveTex = new THREE.DataTexture(
      new Uint8Array([0, 0, 0, 255]),
      1,
      1,
      THREE.RGBAFormat
    );
    this._dummyDissolveTex.needsUpdate = true;

    const composerTarget = new THREE.WebGLRenderTarget(width, height, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter
    });
    composerTarget.texture.name = 'PostPipeline.rt1';

    this.composer = new EffectComposer(renderer, composerTarget);
    this.composer.setPixelRatio(1);
    this.composer.setSize(width, height);

    // 1. Base scene render pass (disabled when accumTex is provided)
    this.renderPass = new RenderPass(scene, camera);
    this.composer.addPass(this.renderPass);

    // 2. Subframe motion-blur accumulation input pass
    this.accumInputPass = new AccumInputPass();
    this.accumInputPass.enabled = false;
    this.composer.addPass(this.accumInputPass);

    // 3. Deterministic SSAOPass
    this.ssaoPass = new SSAOPass(scene, camera, width, height, 32);
    this.ssaoPass.kernelRadius = 0.45;
    this.ssaoPass.minDistance = 0.002;
    this.ssaoPass.maxDistance = 0.08;
    this.ssaoPass.output = SSAOPass.OUTPUT.Default;
    this._initDeterministicSSAO();
    this.ssaoPass.overrideVisibility = () => {
      const cache = this.ssaoPass._visibilityCache;
      this.scene.traverse((obj) => {
        cache.set(obj, obj.visible);
        if (shouldHideInDepthPass(obj)) {
          obj.visible = false;
        }
      });
    };
    this.composer.addPass(this.ssaoPass);

    // 4. UnrealBloomPass (0.85 threshold, 0.35-0.90 strength)
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.45, 0.5, 0.85);
    this.composer.addPass(this.bloomPass);

    // 5. BokehPass (macro/CU only, enabled when dof === true)
    this.bokehPass = new BokehPass(scene, camera, {
      focus: 2.5,
      aperture: 0.00018,
      maxblur: 0.008
    });
    this.bokehPass.enabled = false;
    this._bokehVisCache = new Map();
    const origBokehRender = this.bokehPass.render.bind(this.bokehPass);
    this.bokehPass.render = (rend, writeBuffer, readBuffer, deltaTime, maskActive) => {
      const cache = this._bokehVisCache;
      this.scene.traverse((obj) => {
        cache.set(obj, obj.visible);
        if (shouldHideInDepthPass(obj)) {
          obj.visible = false;
        }
      });
      try {
        origBokehRender(rend, writeBuffer, readBuffer, deltaTime, maskActive);
      } finally {
        this.scene.traverse((obj) => {
          if (cache.has(obj)) {
            obj.visible = cache.get(obj);
          }
        });
        cache.clear();
      }
    };
    this.composer.addPass(this.bokehPass);

    // 6. Linear-HDR composite pass (god rays, dissolve, flash cut)
    this.compositePass = new ShaderPass(HDR_COMPOSITE_SHADER);
    this.compositePass.uniforms.tDissolve.value = this._dummyDissolveTex;
    this.composer.addPass(this.compositePass);

    // 7. OutputPass (ACESFilmicToneMapping + SRGBColorSpace)
    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);

    // 8. Perceptual color grade + vignette + deterministic 2.5% grain
    this.gradePass = new ShaderPass(GRADE_VIGNETTE_GRAIN_SHADER);
    this.gradePass.uniforms.uAspect.value = width / Math.max(1, height);
    this.gradePass.uniforms.uResolution.value.set(width, height);
    this.composer.addPass(this.gradePass);

    // 9. FXAA final pass
    this.fxaaPass = new ShaderPass(FXAAShader);
    this.fxaaPass.uniforms.resolution.value.set(1 / width, 1 / height);
    this.composer.addPass(this.fxaaPass);

    this._tmpColor = new THREE.Color();
  }

  _initDeterministicSSAO() {
    const rng = mulberry32(0x55A01234);
    const kernelSize = 32;
    const detKernel = [];

    for (let i = 0; i < kernelSize; i++) {
      const sample = new THREE.Vector3(
        rng() * 2 - 1,
        rng() * 2 - 1,
        rng()
      );
      if (sample.lengthSq() < 1e-6) {
        sample.set(0, 0, 1);
      }
      sample.normalize();
      let scale = i / kernelSize;
      scale = THREE.MathUtils.lerp(0.1, 1.0, scale * scale);
      sample.multiplyScalar(scale);
      detKernel.push(sample);
    }

    if (this.ssaoPass.noiseTexture) {
      this.ssaoPass.noiseTexture.dispose();
    }

    const simplex = new SimplexNoise({ random: rng });
    const width = 4;
    const height = 4;
    const size = width * height;
    const data = new Float32Array(size);
    for (let i = 0; i < size; i++) {
      const x = rng() * 2 - 1;
      const y = rng() * 2 - 1;
      data[i] = simplex.noise3d(x, y, 0);
    }

    const detNoiseTex = new THREE.DataTexture(data, width, height, THREE.RedFormat, THREE.FloatType);
    detNoiseTex.wrapS = THREE.RepeatWrapping;
    detNoiseTex.wrapT = THREE.RepeatWrapping;
    detNoiseTex.needsUpdate = true;

    this.ssaoPass.kernel = detKernel;
    this.ssaoPass.noiseTexture = detNoiseTex;
    this.ssaoPass.ssaoMaterial.uniforms.kernel.value = detKernel;
    this.ssaoPass.ssaoMaterial.uniforms.tNoise.value = detNoiseTex;
  }

  configure(opts = {}) {
    const hasAccum = Boolean(opts.accumTex);
    this.renderPass.enabled = !hasAccum;
    this.accumInputPass.enabled = hasAccum;
    this.accumInputPass.material.uniforms.tAccum.value = opts.accumTex || null;

    // SSAO disabled during motion-blur accum frame; keep camera matrices synced
    this.ssaoPass.enabled = !hasAccum;
    this.ssaoPass.ssaoMaterial.uniforms.cameraProjectionMatrix.value.copy(this.camera.projectionMatrix);
    this.ssaoPass.ssaoMaterial.uniforms.cameraInverseProjectionMatrix.value.copy(this.camera.projectionMatrixInverse);
    this.ssaoPass.ssaoMaterial.uniforms.cameraNear.value = this.camera.near;
    this.ssaoPass.ssaoMaterial.uniforms.cameraFar.value = this.camera.far;
    this.ssaoPass.depthRenderMaterial.uniforms.cameraNear.value = this.camera.near;
    this.ssaoPass.depthRenderMaterial.uniforms.cameraFar.value = this.camera.far;

    // Bloom strength clamped [0.35, 0.90]
    this.bloomPass.threshold = 0.85;
    this.bloomPass.radius = 0.5;
    this.bloomPass.strength = clamp(opts.bloomStrength ?? 0.45, 0.35, 0.90);

    // Bokeh DOF (macro/CU only)
    const dofOn = Boolean(opts.dof);
    this.bokehPass.enabled = dofOn;
    this.bokehPass.uniforms.focus.value = Number.isFinite(opts.dofFocus) ? opts.dofFocus : 2.5;
    this.bokehPass.uniforms.aspect.value = this.width / Math.max(1, this.height);
    this.bokehPass.uniforms.nearClip.value = this.camera.near;
    this.bokehPass.uniforms.farClip.value = this.camera.far;

    // Linear-HDR composite uniforms
    const compU = this.compositePass.uniforms;
    compU.uGodRays.value = clamp(opts.godRays ?? 0, 0, 1);
    const rayHex = PRESET_GOD_RAY_COLORS[opts.preset] ?? 0xfff1dc;
    compU.uGodRayColor.value.setHex(rayHex);

    compU.tDissolve.value = opts.dissolveTex || this._dummyDissolveTex;
    compU.uDissolveMix.value = opts.dissolveTex ? clamp(opts.dissolveMix ?? 0, 0, 1) : 0.0;

    if (opts.flashColor) {
      this._tmpColor.set(opts.flashColor);
      compU.uFlashColor.value.copy(this._tmpColor);
    } else {
      compU.uFlashColor.value.setHex(0xffffff);
    }
    compU.uFlashAlpha.value = clamp(opts.flashAlpha ?? 0, 0, 1);

    // Perceptual grade + vignette + grain uniforms
    const grade = opts.grade || {};
    const gradeU = this.gradePass.uniforms;
    const lift = grade.lift || [0, 0, 0];
    const gamma = grade.gamma || [1, 1, 1];
    const gain = grade.gain || [1, 1, 1];
    const shadowTint = grade.shadowTint || [0, 0, 0];
    const highlightTint = grade.highlightTint || [1, 1, 1];

    gradeU.uLift.value.set(lift[0] ?? 0, lift[1] ?? 0, lift[2] ?? 0);
    gradeU.uGamma.value.set(gamma[0] ?? 1, gamma[1] ?? 1, gamma[2] ?? 1);
    gradeU.uGain.value.set(gain[0] ?? 1, gain[1] ?? 1, gain[2] ?? 1);
    gradeU.uSaturation.value = Number.isFinite(grade.saturation) ? grade.saturation : 1.0;
    gradeU.uShadowTint.value.set(shadowTint[0] ?? 0, shadowTint[1] ?? 0, shadowTint[2] ?? 0);
    gradeU.uHighlightTint.value.set(highlightTint[0] ?? 1, highlightTint[1] ?? 1, highlightTint[2] ?? 1);
    gradeU.uSplitStrength.value = clamp(grade.splitStrength ?? 0, 0, 1);
    gradeU.uVignette.value = clamp(opts.vignette ?? 0.30, 0.25, 0.40);
    gradeU.uFrameIndex.value = Number.isFinite(opts.frameIndex) ? opts.frameIndex : 0;
  }

  render() {
    // Explicit fixed delta avoids THREE.Clock.getDelta() wall-clock dependency
    this.composer.render(1 / 30);
  }

  dispose() {
    this.renderPass?.dispose?.();
    this.accumInputPass?.dispose?.();
    if (this.ssaoPass) {
      this.ssaoPass.noiseTexture?.dispose?.();
      this.ssaoPass.ssaoMaterial?.dispose?.();
      this.ssaoPass.dispose?.();
    }
    this.bloomPass?.dispose?.();
    this.bokehPass?.dispose?.();
    this.compositePass?.dispose?.();
    this.outputPass?.dispose?.();
    this.gradePass?.dispose?.();
    this.fxaaPass?.dispose?.();
    this.composer?.dispose?.();
    this._dummyDissolveTex?.dispose?.();
    this._bokehVisCache?.clear?.();
  }
}
