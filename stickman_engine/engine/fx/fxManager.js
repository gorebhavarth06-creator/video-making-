import * as THREE from 'three';
import { mulberry32, hashString } from '../prng.js';
import { clamp, lerp, easeOutBack, easeOutExpo } from '../easing.js';

function createFxCanvas(w, h) {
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

function createStarSparkleTexture() {
  const size = 128;
  const c = createFxCanvas(size, size);
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const cx = size * 0.5;
    const cy = size * 0.5;
    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, size * 0.48);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.25, 'rgba(255,245,200,0.7)');
    grad.addColorStop(1, 'rgba(255,245,200,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // 4-point crisp star flare
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx, 6);
    ctx.quadraticCurveTo(cx + 6, cy - 6, size - 6, cy);
    ctx.quadraticCurveTo(cx + 6, cy + 6, cx, size - 6);
    ctx.quadraticCurveTo(cx - 6, cy + 6, 6, cy);
    ctx.quadraticCurveTo(cx - 6, cy - 6, cx, 6);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSoftCircleTexture(colorCss = '255,255,255') {
  const size = 64;
  const c = createFxCanvas(size, size);
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, `rgba(${colorCss}, 1)`);
    grad.addColorStop(0.45, `rgba(${colorCss}, 0.55)`);
    grad.addColorStop(1, `rgba(${colorCss}, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createMoneyTexture() {
  const c = createFxCanvas(128, 64);
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#5eb86c';
    ctx.fillRect(0, 0, 128, 64);
    ctx.strokeStyle = '#234a28';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 120, 56);
    ctx.fillStyle = '#d7f2c9';
    ctx.beginPath();
    ctx.ellipse(64, 32, 16, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#234a28';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('$', 64, 33);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export class FxManager {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'fx_manager_group';
    if (this.scene) {
      this.scene.add(this.group);
    }

    this._activeSig = '';
    this._controllers = [];
    this._sharedTextures = {
      sparkle: createStarSparkleTexture(),
      softDot: createSoftCircleTexture('255,250,235'),
      smokeDot: createSoftCircleTexture('225,228,235'),
      money: createMoneyTexture()
    };
    this._dummy = new THREE.Object3D();
    this._tmpColor = new THREE.Color();
  }

  setShotFx(fxList = [], shotSeed = 1) {
    const list = Array.isArray(fxList) ? fxList : [];
    const sig = `${shotSeed >>> 0}:${JSON.stringify(list)}`;
    if (sig === this._activeSig) return;

    this.clear();
    this._activeSig = sig;

    for (let i = 0; i < list.length; i++) {
      const spec = list[i] || {};
      const type = String(spec.type || '').trim();
      if (!type) continue;
      const fxSeed = ((shotSeed >>> 0) ^ hashString(`${type}:${i}`)) >>> 0;
      const ctrl = this._buildFxItem(type, spec, fxSeed);
      if (ctrl) {
        this._controllers.push(ctrl);
        if (ctrl.object) {
          this.group.add(ctrl.object);
        }
      }
    }
  }

  _buildFxItem(type, spec, seed) {
    const rng = mulberry32(seed);
    const origin = new THREE.Vector3(...(spec.pos || [0, 1.0, 0]));
    const count = Math.max(1, Math.min(300, Math.round(spec.count ?? 24)));

    if (type === 'dust') {
      const spread = spec.spread ?? 2.6;
      const positions = new Float32Array(count * 3);
      const basePts = [];
      for (let i = 0; i < count; i++) {
        const bx = origin.x + (rng() - 0.5) * spread;
        const by = Math.max(0.15, origin.y + (rng() - 0.5) * spread * 0.8);
        const bz = origin.z + (rng() - 0.5) * spread;
        basePts.push({
          bx, by, bz,
          sx: (rng() - 0.5) * 0.14,
          sy: 0.04 + rng() * 0.08,
          phase: rng() * Math.PI * 2
        });
        positions[i * 3] = bx;
        positions[i * 3 + 1] = by;
        positions[i * 3 + 2] = bz;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.PointsMaterial({
        map: this._sharedTextures.softDot,
        color: new THREE.Color(spec.color || '#fff3d6'),
        size: spec.size ?? 0.055,
        transparent: true,
        opacity: spec.opacity ?? 0.55,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const pts = new THREE.Points(geo, mat);
      return {
        object: pts,
        update: (localTime) => {
          const posAttr = geo.attributes.position;
          for (let i = 0; i < count; i++) {
            const p = basePts[i];
            const x = p.bx + Math.sin(localTime * 0.9 + p.phase) * 0.16 + p.sx * localTime;
            const y = p.by + Math.cos(localTime * 0.7 + p.phase) * 0.12 + p.sy * localTime;
            const z = p.bz + Math.sin(localTime * 0.5 + p.phase * 1.3) * 0.12;
            posAttr.setXYZ(i, x, y, z);
          }
          posAttr.needsUpdate = true;
        },
        dispose: () => { geo.dispose(); mat.dispose(); }
      };
    }

    if (type === 'sparkles') {
      const spread = spec.spread ?? 0.65;
      const geo = new THREE.PlaneGeometry(0.14, 0.14);
      const mat = new THREE.MeshBasicMaterial({
        map: this._sharedTextures.sparkle,
        color: new THREE.Color(spec.color || '#fff2b2'),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        toneMapped: false
      });
      const mesh = new THREE.InstancedMesh(geo, mat, count);
      const items = [];
      for (let i = 0; i < count; i++) {
        items.push({
          x: origin.x + (rng() - 0.5) * spread,
          y: origin.y + (rng() - 0.5) * spread,
          z: origin.z + (rng() - 0.5) * spread,
          freq: 2.5 + rng() * 3.5,
          phase: rng() * Math.PI * 2,
          scale: 0.45 + rng() * 0.85
        });
      }
      return {
        object: mesh,
        update: (localTime, _frameIndex, cameraPos) => {
          for (let i = 0; i < count; i++) {
            const it = items[i];
            const tw = Math.pow(Math.max(0, Math.sin(localTime * it.freq + it.phase)), 3);
            this._dummy.position.set(it.x, it.y + Math.sin(localTime + it.phase) * 0.05, it.z);
            if (cameraPos) this._dummy.lookAt(cameraPos);
            this._dummy.rotation.z += localTime * 0.6 + it.phase;
            this._dummy.scale.setScalar(it.scale * (0.15 + tw * 1.15));
            this._dummy.updateMatrix();
            mesh.setMatrixAt(i, this._dummy.matrix);
          }
          mesh.instanceMatrix.needsUpdate = true;
        },
        dispose: () => { geo.dispose(); mat.dispose(); }
      };
    }

    if (type === 'debris') {
      const n = Math.min(48, count);
      const geo = new THREE.DodecahedronGeometry(0.055, 0);
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(spec.color || '#7c7468'),
        roughness: 0.82,
        metalness: 0.05
      });
      const outMat = new THREE.MeshBasicMaterial({
        color: 0x231a17,
        side: THREE.BackSide
      });
      const mesh = new THREE.InstancedMesh(geo, mat, n);
      const outMesh = new THREE.InstancedMesh(geo, outMat, n);
      mesh.castShadow = true;
      const grp = new THREE.Group();
      grp.add(outMesh, mesh);

      const at = spec.at ?? 0;
      const items = [];
      for (let i = 0; i < n; i++) {
        const ang = rng() * Math.PI * 2;
        const spd = 0.5 + rng() * 1.6;
        items.push({
          vx: Math.cos(ang) * spd,
          vy: 1.4 + rng() * 2.2,
          vz: Math.sin(ang) * spd,
          rx: (rng() - 0.5) * 8,
          ry: (rng() - 0.5) * 8,
          s: 0.5 + rng() * 0.9
        });
      }
      return {
        object: grp,
        update: (localTime) => {
          const dt = Math.max(0, localTime - at);
          const g = 6.8;
          for (let i = 0; i < n; i++) {
            const it = items[i];
            let x = origin.x + it.vx * dt;
            let y = origin.y + it.vy * dt - 0.5 * g * dt * dt;
            let z = origin.z + it.vz * dt;
            if (y < 0.04) {
              // Deterministic single bounce
              const tHit = (it.vy + Math.sqrt(it.vy * it.vy + 2 * g * origin.y)) / g;
              const dt2 = Math.max(0, dt - tHit);
              const vBounce = it.vy * 0.42;
              y = Math.max(0.04, 0.04 + vBounce * dt2 - 0.5 * g * dt2 * dt2);
              x = origin.x + it.vx * (tHit + dt2 * 0.55);
              z = origin.z + it.vz * (tHit + dt2 * 0.55);
            }
            this._dummy.position.set(x, y, z);
            this._dummy.rotation.set(it.rx * dt, it.ry * dt, 0);
            this._dummy.scale.setScalar(localTime < at ? 0.001 : it.s);
            this._dummy.updateMatrix();
            mesh.setMatrixAt(i, this._dummy.matrix);

            this._dummy.scale.setScalar(localTime < at ? 0.001 : it.s * 1.16);
            this._dummy.updateMatrix();
            outMesh.setMatrixAt(i, this._dummy.matrix);
          }
          mesh.instanceMatrix.needsUpdate = true;
          outMesh.instanceMatrix.needsUpdate = true;
        },
        dispose: () => { geo.dispose(); mat.dispose(); outMat.dispose(); }
      };
    }

    if (type === 'cracks') {
      const arms = Math.min(12, Math.max(4, Math.round(spec.count ?? 7)));
      const grp = new THREE.Group();
      const mat = new THREE.LineBasicMaterial({ color: 0x231a17, linewidth: 2 });
      const lines = [];
      const at = spec.at ?? 0;
      const dur = Math.max(0.2, spec.duration ?? 0.6);

      for (let a = 0; a < arms; a++) {
        const baseAngle = (a / arms) * Math.PI * 2 + (rng() - 0.5) * 0.4;
        const pts = [new THREE.Vector3(origin.x, 0.012, origin.z)];
        let cx = origin.x;
        let cz = origin.z;
        let ang = baseAngle;
        const segs = 6;
        for (let s = 0; s < segs; s++) {
          ang += (rng() - 0.5) * 0.7;
          const step = 0.08 + rng() * 0.12;
          cx += Math.cos(ang) * step;
          cz += Math.sin(ang) * step;
          pts.push(new THREE.Vector3(cx, 0.012, cz));
        }
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        const line = new THREE.Line(geo, mat);
        grp.add(line);
        lines.push({ geo, totalVerts: pts.length });
      }
      return {
        object: grp,
        update: (localTime) => {
          const p = clamp((localTime - at) / dur, 0, 1);
          for (const l of lines) {
            const drawVerts = Math.max(0, Math.round(p * l.totalVerts));
            l.geo.setDrawRange(0, drawVerts);
          }
        },
        dispose: () => {
          for (const l of lines) l.geo.dispose();
          mat.dispose();
        }
      };
    }

    if (type === 'money') {
      const n = Math.min(48, count);
      const geo = new THREE.PlaneGeometry(0.18, 0.09);
      const mat = new THREE.MeshStandardMaterial({
        map: this._sharedTextures.money,
        roughness: 0.75,
        side: THREE.DoubleSide
      });
      const mesh = new THREE.InstancedMesh(geo, mat, n);
      const items = [];
      for (let i = 0; i < n; i++) {
        items.push({
          x: origin.x + (rng() - 0.5) * 1.6,
          y: origin.y + 0.6 + rng() * 1.6,
          z: origin.z + (rng() - 0.5) * 1.4,
          fall: 0.35 + rng() * 0.35,
          swayFreq: 2.2 + rng() * 2.0,
          phase: rng() * Math.PI * 2
        });
      }
      return {
        object: mesh,
        update: (localTime) => {
          for (let i = 0; i < n; i++) {
            const it = items[i];
            const ySpan = 2.4;
            const y = 0.08 + (((it.y - localTime * it.fall) % ySpan) + ySpan) % ySpan;
            const x = it.x + Math.sin(localTime * it.swayFreq + it.phase) * 0.22;
            this._dummy.position.set(x, y, it.z);
            this._dummy.rotation.set(
              Math.sin(localTime * 3 + it.phase) * 0.6,
              localTime * 1.5 + it.phase,
              Math.cos(localTime * it.swayFreq + it.phase) * 0.4
            );
            this._dummy.scale.setScalar(1);
            this._dummy.updateMatrix();
            mesh.setMatrixAt(i, this._dummy.matrix);
          }
          mesh.instanceMatrix.needsUpdate = true;
        },
        dispose: () => { geo.dispose(); mat.dispose(); }
      };
    }

    if (type === 'ice') {
      const n = Math.min(60, count);
      const geo = new THREE.OctahedronGeometry(0.045, 0);
      const mat = new THREE.MeshStandardMaterial({
        color: 0xcbefff,
        emissive: 0x3b7ca8,
        emissiveIntensity: 0.45,
        roughness: 0.15,
        metalness: 0.2,
        transparent: true,
        opacity: 0.88
      });
      const mesh = new THREE.InstancedMesh(geo, mat, n);
      const items = [];
      for (let i = 0; i < n; i++) {
        items.push({
          x: origin.x + (rng() - 0.5) * 1.5,
          y: origin.y + (rng() - 0.5) * 1.2,
          z: origin.z + (rng() - 0.5) * 1.5,
          vx: (rng() - 0.5) * 0.25,
          vy: (rng() - 0.5) * 0.25,
          s: 0.6 + rng() * 1.1,
          phase: rng() * Math.PI * 2
        });
      }
      return {
        object: mesh,
        update: (localTime) => {
          for (let i = 0; i < n; i++) {
            const it = items[i];
            this._dummy.position.set(
              it.x + it.vx * localTime,
              it.y + it.vy * localTime + Math.sin(localTime * 2 + it.phase) * 0.04,
              it.z
            );
            this._dummy.rotation.set(localTime * 1.2 + it.phase, localTime * 1.7, it.phase);
            this._dummy.scale.set(it.s * 0.6, it.s * 1.6, it.s * 0.6);
            this._dummy.updateMatrix();
            mesh.setMatrixAt(i, this._dummy.matrix);
          }
          mesh.instanceMatrix.needsUpdate = true;
        },
        dispose: () => { geo.dispose(); mat.dispose(); }
      };
    }

    if (type === 'water') {
      const grp = new THREE.Group();
      grp.position.copy(origin);
      const sphereGeo = new THREE.SphereGeometry(spec.radius ?? 0.18, 24, 18);
      const sphereMat = new THREE.MeshStandardMaterial({
        color: 0x7fd4ff,
        emissive: 0x164a70,
        emissiveIntensity: 0.35,
        roughness: 0.12,
        metalness: 0.15,
        transparent: true,
        opacity: 0.82
      });
      const sphere = new THREE.Mesh(sphereGeo, sphereMat);
      const hexGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.025, 6);
      const hexMat = new THREE.MeshStandardMaterial({
        color: 0xdff6ff,
        roughness: 0.2,
        transparent: true,
        opacity: 0.0
      });
      const hex = new THREE.Mesh(hexGeo, hexMat);
      hex.rotation.x = Math.PI * 0.5;
      grp.add(sphere, hex);

      return {
        object: grp,
        update: (localTime) => {
          const freezeStart = spec.freezeAt ?? 1.2;
          const p = clamp((localTime - freezeStart) / 0.6, 0, 1);
          const wobble = 1 + Math.sin(localTime * 8) * 0.06 * (1 - p);
          sphere.scale.set(wobble, 1 / wobble, wobble);
          sphereMat.opacity = lerp(0.82, 0.15, p);
          hexMat.opacity = lerp(0, 0.92, p);
          hex.scale.setScalar(0.5 + 0.6 * easeOutBack(p));
          hex.rotation.z = localTime * 0.8;
        },
        dispose: () => { sphereGeo.dispose(); sphereMat.dispose(); hexGeo.dispose(); hexMat.dispose(); }
      };
    }

    if (type === 'spray' || type === 'smoke') {
      const isSmoke = type === 'smoke';
      const n = Math.min(64, count);
      const geo = new THREE.PlaneGeometry(isSmoke ? 0.28 : 0.12, isSmoke ? 0.28 : 0.12);
      const mat = new THREE.MeshBasicMaterial({
        map: isSmoke ? this._sharedTextures.smokeDot : this._sharedTextures.softDot,
        color: new THREE.Color(spec.color || (isSmoke ? '#d7dce3' : '#b8ebff')),
        transparent: true,
        opacity: isSmoke ? 0.45 : 0.72,
        depthWrite: false
      });
      const mesh = new THREE.InstancedMesh(geo, mat, n);
      const dir = new THREE.Vector3(...(spec.dir || [0, 1, 0])).normalize();
      const items = [];
      for (let i = 0; i < n; i++) {
        items.push({
          ox: (rng() - 0.5) * 0.32,
          oy: (rng() - 0.5) * 0.2,
          oz: (rng() - 0.5) * 0.32,
          speed: (isSmoke ? 0.55 : 1.4) + rng() * 0.8,
          phase: rng()
        });
      }
      return {
        object: mesh,
        update: (localTime, _frameIndex, cameraPos) => {
          for (let i = 0; i < n; i++) {
            const it = items[i];
            const life = (localTime * 0.8 + it.phase) % 1;
            const x = origin.x + dir.x * life * it.speed + it.ox * (0.4 + life);
            const y = origin.y + dir.y * life * it.speed + it.oy * (0.4 + life);
            const z = origin.z + dir.z * life * it.speed + it.oz * (0.4 + life);
            this._dummy.position.set(x, y, z);
            if (cameraPos) this._dummy.lookAt(cameraPos);
            const s = isSmoke ? (0.4 + life * 1.6) : (0.5 + (1 - life) * 0.8);
            this._dummy.scale.setScalar(s);
            this._dummy.updateMatrix();
            mesh.setMatrixAt(i, this._dummy.matrix);
          }
          mesh.instanceMatrix.needsUpdate = true;
        },
        dispose: () => { geo.dispose(); mat.dispose(); }
      };
    }

    if (type === 'leaves') {
      const n = Math.min(45, count);
      const leafShape = new THREE.Shape();
      leafShape.moveTo(0, -0.05);
      leafShape.quadraticCurveTo(0.04, 0, 0, 0.06);
      leafShape.quadraticCurveTo(-0.04, 0, 0, -0.05);
      const geo = new THREE.ShapeGeometry(leafShape, 6);
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.78,
        side: THREE.DoubleSide
      });
      const mesh = new THREE.InstancedMesh(geo, mat, n);
      const palette = ['#d9692b', '#e8a238', '#c43e2b', '#b87b2e'];
      const items = [];
      for (let i = 0; i < n; i++) {
        this._tmpColor.set(palette[i % palette.length]);
        mesh.setColorAt(i, this._tmpColor);
        items.push({
          x: origin.x + (rng() - 0.5) * 4.2,
          y: 0.4 + rng() * 3.0,
          z: origin.z + (rng() - 0.5) * 3.6,
          fall: 0.45 + rng() * 0.35,
          phase: rng() * Math.PI * 2
        });
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      return {
        object: mesh,
        update: (localTime) => {
          for (let i = 0; i < n; i++) {
            const it = items[i];
            const span = 3.2;
            const y = 0.05 + (((it.y - localTime * it.fall) % span) + span) % span;
            const x = it.x + Math.sin(localTime * 1.8 + it.phase) * 0.35 + localTime * 0.15;
            this._dummy.position.set(x, y, it.z);
            this._dummy.rotation.set(localTime * 2 + it.phase, localTime * 1.4, Math.sin(localTime * 2.5 + it.phase));
            this._dummy.scale.setScalar(1.2);
            this._dummy.updateMatrix();
            mesh.setMatrixAt(i, this._dummy.matrix);
          }
          mesh.instanceMatrix.needsUpdate = true;
        },
        dispose: () => { geo.dispose(); mat.dispose(); }
      };
    }

    if (type === 'impactLines') {
      const rays = Math.min(18, Math.max(8, count));
      const grp = new THREE.Group();
      grp.position.copy(origin);
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(spec.color || '#231a17'),
        side: THREE.DoubleSide,
        toneMapped: false
      });
      const geos = [];
      for (let i = 0; i < rays; i++) {
        const ang = (i / rays) * Math.PI * 2 + (rng() - 0.5) * 0.12;
        const rIn = 0.20 + rng() * 0.08;
        const rOut = 0.42 + rng() * 0.24;
        const halfW = 0.015;
        const shape = new THREE.Shape();
        shape.moveTo(Math.cos(ang - halfW) * rIn, Math.sin(ang - halfW) * rIn);
        shape.lineTo(Math.cos(ang) * rOut, Math.sin(ang) * rOut);
        shape.lineTo(Math.cos(ang + halfW) * rIn, Math.sin(ang + halfW) * rIn);
        shape.closePath();
        const g = new THREE.ShapeGeometry(shape);
        geos.push(g);
        grp.add(new THREE.Mesh(g, mat));
      }
      const at = spec.at ?? 0;
      const dur = Math.max(0.12, spec.duration ?? 0.3);
      return {
        object: grp,
        update: (localTime, _frameIndex, cameraPos) => {
          const p = (localTime - at) / dur;
          if (p < 0 || p > 1) {
            grp.visible = false;
            return;
          }
          grp.visible = true;
          if (cameraPos) grp.lookAt(cameraPos);
          grp.scale.setScalar(0.6 + easeOutExpo(p) * 0.75);
        },
        dispose: () => {
          for (const g of geos) g.dispose();
          mat.dispose();
        }
      };
    }

    if (type === 'screenUI') {
      const canvas = createFxCanvas(512, 256);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      const geo = new THREE.PlaneGeometry(spec.width ?? 0.9, spec.height ?? 0.45);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(origin);
      if (Array.isArray(spec.rot)) {
        mesh.rotation.set(spec.rot[0] ?? 0, spec.rot[1] ?? 0, spec.rot[2] ?? 0);
      }
      let lastTick = null;
      return {
        object: mesh,
        update: (localTime, frameIndex) => {
          const tick = `${frameIndex}:${Math.round(localTime * 1000)}`;
          if (tick === lastTick) return;
          lastTick = tick;
          const ctx = canvas.getContext('2d');
          if (!ctx) return;
          ctx.fillStyle = '#091a24';
          ctx.fillRect(0, 0, 512, 256);
          ctx.strokeStyle = '#00e5ff';
          ctx.lineWidth = 6;
          ctx.strokeRect(6, 6, 500, 244);

          // Scrolling deterministic telemetry waveform
          ctx.strokeStyle = '#48f0ff';
          ctx.lineWidth = 4;
          ctx.beginPath();
          for (let x = 24; x <= 488; x += 12) {
            const y = 148 + Math.sin(x * 0.04 + localTime * 5.0) * 32 + Math.cos(x * 0.09 - localTime * 3.0) * 14;
            if (x === 24) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 28px monospace';
          ctx.fillText(spec.label || `SYS FLOW ${(100 + Math.sin(localTime * 3) * 12).toFixed(1)}%`, 24, 54);
          tex.needsUpdate = true;
        },
        dispose: () => { geo.dispose(); mat.dispose(); tex.dispose(); }
      };
    }

    if (type === 'alarmSweep') {
      const grp = new THREE.Group();
      grp.position.copy(origin);
      const coneGeo = new THREE.ConeGeometry(0.55, 2.2, 20, 1, true);
      coneGeo.translate(0, -1.1, 0);
      coneGeo.rotateX(Math.PI * 0.5);
      const coneMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(spec.color || '#ff2222'),
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        toneMapped: false
      });
      const coneA = new THREE.Mesh(coneGeo, coneMat);
      const coneB = new THREE.Mesh(coneGeo, coneMat);
      coneB.rotation.y = Math.PI;
      grp.add(coneA, coneB);
      const speed = spec.speed ?? 4.2;
      return {
        object: grp,
        update: (localTime) => {
          grp.rotation.y = localTime * speed;
          coneMat.opacity = 0.16 + 0.12 * Math.abs(Math.sin(localTime * 6));
        },
        dispose: () => { coneGeo.dispose(); coneMat.dispose(); }
      };
    }

    return null;
  }

  update(localTime = 0, frameIndex = 0, cameraPos = null) {
    for (const ctrl of this._controllers) {
      ctrl.update?.(localTime, frameIndex, cameraPos);
    }
  }

  clear() {
    for (const ctrl of this._controllers) {
      if (ctrl.object && ctrl.object.parent === this.group) {
        this.group.remove(ctrl.object);
      }
      ctrl.dispose?.();
    }
    this._controllers = [];
    this._activeSig = '';
  }

  dispose() {
    this.clear();
    if (this.group.parent) {
      this.group.parent.remove(this.group);
    }
    for (const tex of Object.values(this._sharedTextures)) {
      tex?.dispose?.();
    }
  }
}
