import * as THREE from 'three';
import { clamp, lerp, easeOutBack } from './easing.js';

const CAPTION_W = 1080;
const CAPTION_H = 360;
const VIEW_W = 1080;
const VIEW_H = 1920;

// y = 70% from top -> 1344px from top -> 1920 - 1344 = 576px in bottom-up ortho coords
const CAPTION_CENTER_Y = VIEW_H * (1 - 0.70);

const FONT_STACK = '800 74px "Poppins", "Bahnschrift", "Segoe UI", "Arial", sans-serif';

const IRIS_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const IRIS_FRAG = /* glsl */ `
uniform float uProgress;
uniform vec2 uCenter;
uniform vec2 uResolution;
uniform vec3 uInkColor;
varying vec2 vUv;

void main() {
  float p = clamp(uProgress, 0.0, 1.0);
  if (p <= 0.0) {
    discard;
  }
  if (p >= 0.999) {
    gl_FragColor = vec4(uInkColor, 1.0);
    return;
  }

  vec2 px = vUv * uResolution;
  vec2 centerPx = clamp(uCenter, vec2(0.05), vec2(0.95)) * uResolution;

  float d00 = length(centerPx - vec2(0.0, 0.0));
  float d10 = length(centerPx - vec2(uResolution.x, 0.0));
  float d01 = length(centerPx - vec2(0.0, uResolution.y));
  float d11 = length(centerPx - uResolution);
  float maxRadius = max(max(d00, d10), max(d01, d11)) + 28.0;

  // Smooth closing curve that starts fast from edges and snaps shut
  float closeT = pow(p, 0.85);
  float baseR = mix(maxRadius, 0.0, closeT);

  vec2 delta = px - centerPx;
  float dist = length(delta);
  float ang = atan(delta.y, delta.x);

  // Hand-inked jagged brush edge harmonics
  float wobble = sin(ang * 11.0 + 0.7) * 7.0
               + sin(ang * 23.0 - 1.4) * 4.2
               + cos(ang * 37.0 + 2.1) * 2.4
               + sin(ang * 53.0 - 0.5) * 1.4;

  float wobbleScale = smoothstep(0.0, 36.0, baseR) * (1.0 - smoothstep(0.90, 1.0, p));
  float edge = baseR + wobble * wobbleScale;

  float alpha = smoothstep(edge - 1.5, edge + 1.5, dist);
  gl_FragColor = vec4(uInkColor, alpha);
}
`;

export class CaptionOverlay {
  constructor() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(0, VIEW_W, VIEW_H, 0, -10, 10);

    // Reusable Canvas2D + CanvasTexture (zero per-frame texture allocations)
    this.canvas = document.createElement('canvas');
    this.canvas.width = CAPTION_W;
    this.canvas.height = CAPTION_H;
    this.ctx = this.canvas.getContext('2d');

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.generateMipmaps = false;

    this.captionMat = new THREE.MeshBasicMaterial({
      map: this.texture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false
    });
    this.captionGeo = new THREE.PlaneGeometry(CAPTION_W, CAPTION_H);
    this.captionMesh = new THREE.Mesh(this.captionGeo, this.captionMat);
    this.captionMesh.position.set(VIEW_W * 0.5, CAPTION_CENTER_Y, 1);
    this.captionMesh.visible = false;
    this.scene.add(this.captionMesh);

    // Closing Ink-Circle Iris Stamp (House Signature #3)
    this.irisGeo = new THREE.PlaneGeometry(VIEW_W, VIEW_H);
    this.irisMat = new THREE.ShaderMaterial({
      uniforms: {
        uProgress: { value: 0 },
        uCenter: { value: new THREE.Vector2(0.5, 0.5) },
        uResolution: { value: new THREE.Vector2(VIEW_W, VIEW_H) },
        uInkColor: { value: new THREE.Color('#0a0808') }
      },
      vertexShader: IRIS_VERT,
      fragmentShader: IRIS_FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false
    });
    this.irisMesh = new THREE.Mesh(this.irisGeo, this.irisMat);
    this.irisMesh.position.set(VIEW_W * 0.5, VIEW_H * 0.5, 2);
    this.irisMesh.visible = false;
    this.scene.add(this.irisMesh);

    this._lastWordKey = null;
  }

  _drawWordTexture(text, isEmphasis) {
    const key = `${text}|${isEmphasis ? 1 : 0}`;
    if (key === this._lastWordKey) return;
    this._lastWordKey = key;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, CAPTION_W, CAPTION_H);
    if (!text) {
      this.texture.needsUpdate = true;
      return;
    }

    ctx.save();
    ctx.font = FONT_STACK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const cx = CAPTION_W * 0.5;
    const cy = CAPTION_H * 0.5;

    // Defensive fit if an unusual multi-word burst exceeds safe horizontal bounds
    const measured = ctx.measureText(text).width;
    const maxSafeWidth = CAPTION_W - 120;
    if (measured > maxSafeWidth && measured > 0) {
      const fitScale = maxSafeWidth / measured;
      ctx.translate(cx, cy);
      ctx.scale(fitScale, fitScale);
      ctx.translate(-cx, -cy);
    }

    // Soft drop shadow + 9px outer black stroke (18px centered Canvas2D stroke)
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 4;
    ctx.shadowBlur = 6;
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 18;
    ctx.strokeText(text, cx, cy);
    ctx.restore();

    // Crisp word fill (#ffd84a emphasis or #ffffff standard)
    ctx.fillStyle = isEmphasis ? '#ffd84a' : '#ffffff';
    ctx.fillText(text, cx, cy);

    ctx.restore();
    this.texture.needsUpdate = true;
  }

  /**
   * Renders post-FX orthographic captions and closing ink-circle iris stamp.
   *
   * @param {THREE.WebGLRenderer} renderer
   * @param {{ word: { w: string, emphasis?: boolean }, ageFrames: number }|null} wordState
   * @param {{ frozen?: boolean, irisProgress?: number }|null} endingState
   * @param {[number, number]|null} irisScreenNorm
   */
  renderOverlay(renderer, wordState, endingState, irisScreenNorm) {
    let hasDraw = false;

    const wordObj = wordState?.word;
    const text = wordObj?.w != null ? String(wordObj.w) : '';
    if (text.length > 0) {
      const isEmphasis = Boolean(wordObj.emphasis);
      this._drawWordTexture(text, isEmphasis);

      const ageFrames = Math.max(0, Number.isFinite(wordState.ageFrames) ? wordState.ageFrames : 0);
      const popT = clamp(ageFrames / 4, 0, 1);
      // 4-frame easeOutBack pop: 0.6 -> ~1.08 -> 1.0, no fade-out
      const popScale = lerp(0.6, 1.0, easeOutBack(popT, 2.5));
      const finalScale = popScale * (isEmphasis ? 1.15 : 1.0);

      this.captionMesh.scale.set(finalScale, finalScale, 1);
      this.captionMesh.visible = true;
      hasDraw = true;
    } else {
      this.captionMesh.visible = false;
    }

    const irisProgress = endingState?.irisProgress ?? 0;
    if (irisProgress > 0) {
      const nx = Array.isArray(irisScreenNorm) && Number.isFinite(irisScreenNorm[0])
        ? clamp(irisScreenNorm[0], 0.05, 0.95)
        : 0.5;
      const ny = Array.isArray(irisScreenNorm) && Number.isFinite(irisScreenNorm[1])
        ? clamp(irisScreenNorm[1], 0.05, 0.95)
        : 0.5;
      this.irisMat.uniforms.uProgress.value = clamp(irisProgress, 0, 1);
      this.irisMat.uniforms.uCenter.value.set(nx, ny);
      this.irisMesh.visible = true;
      hasDraw = true;
    } else {
      this.irisMesh.visible = false;
    }

    if (hasDraw) {
      renderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    this.captionGeo?.dispose();
    this.captionMat?.dispose();
    this.texture?.dispose();
    this.irisGeo?.dispose();
    this.irisMat?.dispose();
  }
}
