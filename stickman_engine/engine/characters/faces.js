import * as THREE from 'three';
import { clamp } from '../easing.js';

const FACE_SIZE = 512;
const INK = '#231a17';

const EYE_TYPES = new Set(['dot', 'smug', 'wide', 'happy', 'squint', 'side', 'sleep']);
const BROW_TYPES = new Set(['flat', 'raised', 'angry', 'worried', 'one-up']);
const MOUTH_TYPES = new Set([
  'line', 'smirk', 'o', 'open-shout', 'grin-teeth', 'grimace',
  'talk-a', 'talk-e', 'talk-o', 'talk-closed'
]);

function createFallbackCanvas(size) {
  const noop = () => {};
  const grad = { addColorStop: noop };
  const ctx = {
    clearRect: noop,
    fillRect: noop,
    strokeRect: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    quadraticCurveTo: noop,
    bezierCurveTo: noop,
    arc: noop,
    ellipse: noop,
    rect: noop,
    fill: noop,
    stroke: noop,
    save: noop,
    restore: noop,
    clip: noop,
    translate: noop,
    rotate: noop,
    scale: noop,
    createLinearGradient: () => grad,
    createRadialGradient: () => grad
  };
  return {
    width: size,
    height: size,
    getContext: () => ctx
  };
}

function createCanvas(size) {
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    return c;
  }
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(size, size);
  }
  return createFallbackCanvas(size);
}

/**
 * Deterministically maps active word + wordProgress (~8-10 changes/s) to mouth shapes.
 */
export function resolveLipFlapMouth(speakingWord, wordProgress = 0, fallbackMouth = 'talk-closed', wordEmphasis = false) {
  const raw = String(speakingWord || '').trim().toLowerCase();
  if (!raw) return fallbackMouth;

  const cleaned = raw.replace(/[^a-z0-9]/g, '');
  if (!cleaned) return 'talk-closed';

  const p = clamp(Number(wordProgress) || 0, 0, 0.9999);
  // Quantize into ~8-10 phonetic beats/sec across typical 0.25-0.4s words (min 2-3 steps/word)
  const slotCount = Math.max(2, Math.min(cleaned.length, 4));
  const slot = Math.floor(p * slotCount);
  const charIdx = Math.min(cleaned.length - 1, Math.floor((slot / slotCount) * cleaned.length));
  const ch = cleaned[charIdx];

  const isWideShout = fallbackMouth === 'open-shout' || Boolean(wordEmphasis);
  if (ch === 'a') return isWideShout ? 'open-shout' : 'talk-a';
  if (ch === 'e' || ch === 'i' || ch === 'y') return 'talk-e';
  if (ch === 'o') return isWideShout ? 'open-shout' : 'talk-o';
  if (ch === 'u') return 'talk-o';
  return 'talk-closed';
}

function drawBrows(ctx, browType, eyesType) {
  const leftX = 186;
  const rightX = 326;
  const baseY = eyesType === 'wide' ? 142 : 158;

  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (browType === 'raised') {
    ctx.beginPath();
    ctx.moveTo(leftX - 30, baseY - 8);
    ctx.quadraticCurveTo(leftX, baseY - 26, leftX + 30, baseY - 10);
    ctx.moveTo(rightX - 30, baseY - 10);
    ctx.quadraticCurveTo(rightX, baseY - 26, rightX + 30, baseY - 8);
    ctx.stroke();
  } else if (browType === 'angry') {
    ctx.beginPath();
    ctx.moveTo(leftX - 32, baseY - 10);
    ctx.lineTo(leftX + 26, baseY + 14);
    ctx.moveTo(rightX + 32, baseY - 10);
    ctx.lineTo(rightX - 26, baseY + 14);
    ctx.stroke();
  } else if (browType === 'worried') {
    ctx.beginPath();
    ctx.moveTo(leftX - 32, baseY + 12);
    ctx.quadraticCurveTo(leftX, baseY + 2, leftX + 26, baseY - 14);
    ctx.moveTo(rightX + 32, baseY + 12);
    ctx.quadraticCurveTo(rightX, baseY + 2, rightX - 26, baseY - 14);
    ctx.stroke();
  } else if (browType === 'one-up') {
    ctx.beginPath();
    ctx.moveTo(leftX - 28, baseY + 2);
    ctx.lineTo(leftX + 28, baseY + 2);
    ctx.moveTo(rightX - 28, baseY - 10);
    ctx.quadraticCurveTo(rightX, baseY - 28, rightX + 30, baseY - 12);
    ctx.stroke();
  } else {
    // flat
    ctx.beginPath();
    ctx.moveTo(leftX - 28, baseY);
    ctx.quadraticCurveTo(leftX, baseY - 5, leftX + 28, baseY);
    ctx.moveTo(rightX - 28, baseY);
    ctx.quadraticCurveTo(rightX, baseY - 5, rightX + 28, baseY);
    ctx.stroke();
  }

  ctx.restore();
}

function drawEyes(ctx, eyesType) {
  const leftX = 188;
  const rightX = 324;
  const eyeY = 216;

  ctx.save();
  ctx.fillStyle = INK;
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (eyesType === 'smug') {
    // Half-closed lids: flat top line over bottom half of dot
    for (const cx of [leftX, rightX]) {
      ctx.beginPath();
      ctx.arc(cx, eyeY + 2, 16, 0, Math.PI, false);
      ctx.closePath();
      ctx.fill();

      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(cx - 24, eyeY + 2);
      ctx.lineTo(cx + 24, eyeY + 2);
      ctx.stroke();
    }
  } else if (eyesType === 'wide') {
    for (const cx of [leftX, rightX]) {
      ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.ellipse(cx, eyeY - 2, 34, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(cx, eyeY, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (eyesType === 'happy') {
    ctx.lineWidth = 13;
    for (const cx of [leftX, rightX]) {
      ctx.beginPath();
      ctx.moveTo(cx - 24, eyeY + 8);
      ctx.quadraticCurveTo(cx, eyeY - 22, cx + 24, eyeY + 8);
      ctx.stroke();
    }
  } else if (eyesType === 'squint') {
    ctx.lineWidth = 12;
    // > <
    ctx.beginPath();
    ctx.moveTo(leftX - 20, eyeY - 14);
    ctx.lineTo(leftX + 16, eyeY);
    ctx.lineTo(leftX - 20, eyeY + 14);
    ctx.moveTo(rightX + 20, eyeY - 14);
    ctx.lineTo(rightX - 16, eyeY);
    ctx.lineTo(rightX + 20, eyeY + 14);
    ctx.stroke();
  } else if (eyesType === 'side') {
    for (const cx of [leftX, rightX]) {
      ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.ellipse(cx, eyeY, 24, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(cx + 9, eyeY + 1, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (eyesType === 'sleep') {
    ctx.lineWidth = 12;
    for (const cx of [leftX, rightX]) {
      ctx.beginPath();
      ctx.moveTo(cx - 24, eyeY + 2);
      ctx.quadraticCurveTo(cx, eyeY + 18, cx + 24, eyeY + 2);
      ctx.stroke();
    }
  } else {
    // dot (default): clean ink ovals with tiny subtle catchlight
    for (const cx of [leftX, rightX]) {
      ctx.beginPath();
      ctx.ellipse(cx, eyeY, 14, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawMouth(ctx, mouthType) {
  const cx = 256;
  const cy = 326;

  ctx.save();
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (mouthType === 'smirk') {
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(cx - 42, cy + 4);
    ctx.quadraticCurveTo(cx + 8, cy + 12, cx + 44, cy - 12);
    ctx.stroke();
  } else if (mouthType === 'o' || mouthType === 'talk-o') {
    const rx = mouthType === 'talk-o' ? 24 : 20;
    const ry = mouthType === 'talk-o' ? 30 : 25;
    ctx.fillStyle = '#3c1418';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (mouthType === 'open-shout') {
    // Rounded D shape with red tongue
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - 64, cy - 22);
    ctx.lineTo(cx + 64, cy - 22);
    ctx.bezierCurveTo(cx + 68, cy + 56, cx - 68, cy + 56, cx - 64, cy - 22);
    ctx.closePath();
    ctx.fillStyle = '#401216';
    ctx.fill();
    ctx.clip();

    // Tongue
    ctx.fillStyle = '#d94854';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 36, 40, 26, 0, 0, Math.PI * 2);
    ctx.fill();

    // Top tooth strip
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 56, cy - 24, 112, 16);
    ctx.restore();

    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(cx - 64, cy - 22);
    ctx.lineTo(cx + 64, cy - 22);
    ctx.bezierCurveTo(cx + 68, cy + 56, cx - 68, cy + 56, cx - 64, cy - 22);
    ctx.closePath();
    ctx.stroke();
  } else if (mouthType === 'grin-teeth') {
    // White rounded rectangle with vertical ink teeth grid
    const w = 132;
    const h = 58;
    const x0 = cx - w / 2;
    const y0 = cy - 20;
    const r = 20;

    ctx.beginPath();
    ctx.moveTo(x0 + r, y0);
    ctx.lineTo(x0 + w - r, y0);
    ctx.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r);
    ctx.lineTo(x0 + w, y0 + h - r);
    ctx.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
    ctx.lineTo(x0 + r, y0 + h);
    ctx.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r);
    ctx.lineTo(x0, y0 + r);
    ctx.quadraticCurveTo(x0, y0, x0 + r, y0);
    ctx.closePath();

    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.stroke();

    // Horizontal & vertical teeth lines
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x0 + 6, y0 + h * 0.5);
    ctx.lineTo(x0 + w - 6, y0 + h * 0.5);
    for (let i = 1; i <= 4; i++) {
      const tx = x0 + (w * i) / 5;
      ctx.moveTo(tx, y0 + 3);
      ctx.lineTo(tx, y0 + h - 3);
    }
    ctx.stroke();
  } else if (mouthType === 'grimace') {
    const w = 116;
    const h = 44;
    const x0 = cx - w / 2;
    const y0 = cy - 12;

    ctx.beginPath();
    ctx.moveTo(x0, y0 + 18);
    ctx.quadraticCurveTo(cx, y0 - 8, x0 + w, y0 + 18);
    ctx.lineTo(x0 + w, y0 + h);
    ctx.quadraticCurveTo(cx, y0 + h - 10, x0, y0 + h);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 9;
    ctx.stroke();

    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let i = 1; i <= 4; i++) {
      const tx = x0 + (w * i) / 5;
      ctx.moveTo(tx, y0 + 8);
      ctx.lineTo(tx, y0 + h - 4);
    }
    ctx.stroke();
  } else if (mouthType === 'talk-a') {
    ctx.fillStyle = '#401216';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 8, 38, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#d94854';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 28, 22, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mouthType === 'talk-e') {
    ctx.fillStyle = '#401216';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, 48, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 32, cy - 14, 64, 10);
  } else if (mouthType === 'talk-closed') {
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(cx - 36, cy + 2);
    ctx.quadraticCurveTo(cx, cy + 6, cx + 36, cy + 2);
    ctx.stroke();
  } else {
    // line (default)
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(cx - 42, cy + 4);
    ctx.quadraticCurveTo(cx, cy + 10, cx + 42, cy + 4);
    ctx.stroke();
  }

  ctx.restore();
}

function drawExtras(ctx, extras, frameIndex) {
  if (!Array.isArray(extras) || extras.length === 0) return;

  for (const rawExtra of extras) {
    const extra = String(rawExtra || '').trim();
    if (!extra) continue;

    if (extra === 'blush') {
      ctx.save();
      ctx.fillStyle = 'rgba(242, 118, 126, 0.55)';
      ctx.beginPath();
      ctx.ellipse(142, 266, 30, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(370, 266, 30, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (extra === 'stubble') {
      ctx.save();
      ctx.fillStyle = 'rgba(42, 34, 32, 0.42)';
      for (let i = 0; i < 24; i++) {
        const angle = (i / 23) * Math.PI * 0.85 + Math.PI * 0.075;
        const r = 135 + (i % 3) * 14;
        const sx = 256 + Math.cos(angle) * r;
        const sy = 255 + Math.sin(angle) * (r * 0.92);
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (extra === 'mustache') {
      ctx.save();
      ctx.fillStyle = '#3a2b24';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(256, 274);
      ctx.bezierCurveTo(222, 256, 178, 280, 172, 304);
      ctx.quadraticCurveTo(212, 304, 256, 290);
      ctx.quadraticCurveTo(300, 304, 340, 304);
      ctx.bezierCurveTo(334, 280, 290, 256, 256, 274);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (extra === 'bandit-mask') {
      ctx.save();
      ctx.fillStyle = '#2c292b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(106, 186);
      ctx.quadraticCurveTo(256, 166, 406, 186);
      ctx.lineTo(414, 248);
      ctx.quadraticCurveTo(256, 266, 98, 248);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Eye cutouts
      ctx.fillStyle = '#fbfbf9';
      ctx.beginPath();
      ctx.ellipse(188, 216, 30, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(324, 216, 30, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(188, 216, 11, 14, 0, 0, Math.PI * 2);
      ctx.ellipse(324, 216, 11, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (extra === 'sunglasses') {
      ctx.save();
      const drawLens = (x, y, w, h) => {
        ctx.beginPath();
        ctx.moveTo(x + 8, y);
        ctx.lineTo(x + w - 8, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + 10);
        ctx.lineTo(x + w - 10, y + h);
        ctx.quadraticCurveTo(x + w - 14, y + h + 6, x + 14, y + h + 6);
        ctx.quadraticCurveTo(x + 4, y + h, x, y + 10);
        ctx.closePath();

        // Orange-to-blue horizontal sunset gradient reflection
        const grad = ctx.createLinearGradient(x, y, x, y + h);
        grad.addColorStop(0.0, '#ff8a2b');
        grad.addColorStop(0.45, '#ffd05b');
        grad.addColorStop(0.55, '#4bb6e8');
        grad.addColorStop(1.0, '#183b7a');
        ctx.fillStyle = grad;
        ctx.fill();

        // Crisp diagonal specular glint strips
        ctx.save();
        ctx.clip();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.beginPath();
        ctx.moveTo(x + 12, y);
        ctx.lineTo(x + 28, y);
        ctx.lineTo(x + 10, y + h + 6);
        ctx.lineTo(x - 6, y + h + 6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        ctx.strokeStyle = '#111114';
        ctx.lineWidth = 12;
        ctx.stroke();
      };

      // Frame arms & bridge
      ctx.strokeStyle = '#111114';
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(104, 198);
      ctx.lineTo(408, 198);
      ctx.stroke();

      drawLens(122, 184, 114, 72);
      drawLens(276, 184, 114, 72);
      ctx.restore();
    } else if (extra === 'pencil-in-mouth') {
      ctx.save();
      ctx.translate(292, 336);
      ctx.rotate(-0.18);
      // Pencil shaft
      ctx.fillStyle = '#f5c518';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.rect(0, -10, 128, 20);
      ctx.fill();
      ctx.stroke();
      // Eraser
      ctx.fillStyle = '#ef8fb3';
      ctx.fillRect(108, -10, 22, 20);
      ctx.strokeRect(108, -10, 22, 20);
      // Wood tip
      ctx.fillStyle = '#e5be90';
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(-26, 0);
      ctx.lineTo(0, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (extra === 'stress-lines') {
      ctx.save();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      // Comic tension mark near upper-left forehead
      ctx.beginPath();
      ctx.moveTo(88, 116);
      ctx.quadraticCurveTo(104, 130, 88, 146);
      ctx.moveTo(122, 110);
      ctx.quadraticCurveTo(106, 128, 124, 144);
      ctx.moveTo(74, 132);
      ctx.lineTo(94, 132);
      ctx.stroke();
      ctx.restore();
    } else if (extra === 'headlamp') {
      ctx.save();
      // Elastic strap across top of head
      ctx.fillStyle = '#333740';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.rect(86, 98, 340, 26);
      ctx.fill();
      ctx.stroke();

      // Glowing lamp housing
      ctx.fillStyle = '#ffd966';
      ctx.beginPath();
      ctx.arc(256, 111, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(250, 105, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (extra === 'sweat-drop') {
      // Slides down 4 px/frame deterministically within a looping 15-frame travel window
      const slidePx = ((Math.max(0, Math.floor(frameIndex || 0)) % 15) * 4);
      const dx = 398;
      const dy = 136 + slidePx;
      ctx.save();
      ctx.fillStyle = '#6fd3ff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(dx, dy - 26);
      ctx.bezierCurveTo(dx + 22, dy + 2, dx + 22, dy + 32, dx, dy + 32);
      ctx.bezierCurveTo(dx - 22, dy + 32, dx - 22, dy + 2, dx, dy - 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Highlight glint inside tear
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(dx - 5, dy + 10, 4, 8, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

export function getFaceTexture(faceSpec = {}, opts = {}) {
  const eyes = EYE_TYPES.has(faceSpec?.eyes) ? faceSpec.eyes : 'dot';
  const brows = BROW_TYPES.has(faceSpec?.brows) ? faceSpec.brows : 'flat';
  const baseMouth = MOUTH_TYPES.has(faceSpec?.mouth) ? faceSpec.mouth : 'line';
  const extras = Array.isArray(faceSpec?.extras) ? faceSpec.extras : [];

  const frameIndex = Math.max(0, Math.floor(opts.frameIndex ?? 0));
  const hasSweat = extras.includes('sweat-drop');
  const sweatPhase = hasSweat ? (frameIndex % 15) : -1;

  const mouth = opts.speakingWord
    ? resolveLipFlapMouth(opts.speakingWord, opts.wordProgress ?? 0, baseMouth, Boolean(opts.wordEmphasis))
    : baseMouth;

  const signature = JSON.stringify({
    eyes,
    brows,
    mouth,
    extras,
    sweatPhase
  });

  let canvas = opts.targetCanvas || opts.targetTexture?.image || null;
  if (!canvas) {
    canvas = createCanvas(FACE_SIZE);
  } else {
    if (canvas.width !== FACE_SIZE) canvas.width = FACE_SIZE;
    if (canvas.height !== FACE_SIZE) canvas.height = FACE_SIZE;
  }

  let texture = opts.targetTexture || null;
  if (!texture) {
    texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.userData = texture.userData || {};
  } else if (!texture.userData) {
    texture.userData = {};
  }

  if (texture.userData._faceSignature === signature) {
    return texture;
  }

  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, FACE_SIZE, FACE_SIZE);
    // Draw facial layers in crisp painter order
    drawBrows(ctx, brows, eyes);
    drawEyes(ctx, eyes);
    drawMouth(ctx, mouth);
    drawExtras(ctx, extras, frameIndex);
  }

  texture.userData._faceSignature = signature;
  if (opts.cacheKey) {
    texture.userData._cacheKey = opts.cacheKey;
  }
  texture.needsUpdate = true;
  return texture;
}
