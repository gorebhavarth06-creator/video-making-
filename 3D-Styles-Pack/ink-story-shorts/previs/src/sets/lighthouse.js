// Location: lighthouse_gallery_storm (BLUE_MOON). Lighthouse axis at x=0,z=0; gallery deck top at y=20; reef + wreck toward +X.
import * as THREE from 'three';
import { toon, part, rng, flat } from '../kit.js';

const ENV_INK = 2.5;

export function buildLighthouseSet(scene) {
  const R = rng(7);
  const g = new THREE.Group(); scene.add(g);
  const updaters = [];

  // ---- sea (vertex-animated, deterministic)
  const seaGeo = new THREE.PlaneGeometry(700, 700, 220, 220);
  seaGeo.rotateX(-Math.PI / 2);
  const sea = new THREE.Mesh(seaGeo, toon('#1E3A63'));
  sea.receiveShadow = true; g.add(sea);
  const base = seaGeo.attributes.position.array.slice();
  updaters.push(t => {
    const p = seaGeo.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) {
      const x = base[i], z = base[i + 2];
      p[i + 1] = 0.35 * Math.sin(x * 0.18 + t * 1.6) + 0.25 * Math.sin(z * 0.23 - t * 1.25) + 0.12 * Math.sin((x + z) * 0.6 + t * 2.7);
    }
    seaGeo.attributes.position.needsUpdate = true;
    seaGeo.computeVertexNormals();
  });

  // ---- rocks (island + reef)
  const rockMat = toon('#3E4A66');
  const rocks = [];
  // natural rounded rock: subdivided icosahedron with seeded lumpy displacement (no faceted low-poly look)
  function rockGeo() {
    const geo = new THREE.IcosahedronGeometry(1, 3);
    const p = geo.attributes.position, v = new THREE.Vector3();
    const a1 = R() * 6, a2 = R() * 6, a3 = R() * 6;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      const n = 1 + 0.18 * Math.sin(v.x * 3.1 + a1) * Math.sin(v.y * 2.7 + a2) + 0.1 * Math.sin(v.z * 5.3 + a3) + 0.05 * Math.sin((v.x + v.z) * 9 + a1);
      p.setXYZ(i, v.x * n, v.y * n, v.z * n);
    }
    geo.computeVertexNormals();
    return geo;
  }
  function rock(x, z, s, h) {
    const m = part(rockGeo(), rockMat, { outline: ENV_INK });
    m.scale.set(s, h, s * (0.7 + R() * 0.6)); m.position.set(x, h * 0.25, z);
    m.rotation.set(R() * 0.5, R() * 6.28, R() * 0.5); g.add(m); rocks.push(m);
  }
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.28; rock(Math.cos(a) * (5 + R() * 2.5), Math.sin(a) * (5 + R() * 2.5), 2.5 + R() * 2, 2 + R() * 1.5); }
  for (let i = 0; i < 40 && rocks.length < 28; i++) {
    const x = 9 + R() * 20, z = -10 + R() * 20;
    if (Math.hypot(x - 17, z - 1) < 6.5) continue; // keep the wreck clear
    rock(x, z, 0.8 + R() * 1.6, 0.8 + R() * 1.4);
  }

  // ---- foam rings (pulse)
  // soft irregular foam patches (not hard outline rings)
  const foamMat = flat('#DCE6F2', { transparent: true, opacity: 0.45, depthWrite: false });
  const foams = [];
  function foam(x, z, r) {
    const geo = new THREE.RingGeometry(r * 0.85, r * 1.5, 48, 3);
    const p = geo.attributes.position; const ph = R() * 6;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i), py = p.getY(i), a = Math.atan2(py, px), d = Math.hypot(px, py);
      const k = 1 + 0.15 * Math.sin(a * 7 + ph) + 0.08 * Math.sin(a * 13 + ph * 2);
      p.setXY(i, Math.cos(a) * d * k, Math.sin(a) * d * k);
    }
    const m = new THREE.Mesh(geo, foamMat);
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.45, z); g.add(m); foams.push({ m, r, ph: R() * 6.28 });
  }
  rocks.forEach(r => foam(r.position.x, r.position.z, r.scale.x * 1.05));
  foam(17, 1, 6); foam(17, 1, 8.5);
  updaters.push(t => foams.forEach(f => { const s = 1 + 0.12 * Math.sin(t * 2.2 + f.ph); f.m.scale.set(s, s, 1); }));

  // ---- the wreck: hull broken in two, masts snapped
  const wreck = new THREE.Group(); wreck.position.set(17, 0, 1); wreck.rotation.y = 0.5; g.add(wreck);
  const hullMat = toon('#6B4A34'), deckMat = toon('#A27B52'), sailMat = toon('#E6DCC6', { side: THREE.DoubleSide });
  const bow = part(new THREE.BoxGeometry(8, 2.4, 4), hullMat, { outline: ENV_INK });
  bow.position.set(4.5, 0.4, 0); bow.rotation.set(0.35, 0, 0.22); wreck.add(bow);
  const bowDeck = part(new THREE.BoxGeometry(7.6, 0.2, 3.6), deckMat, { outline: ENV_INK }); bowDeck.position.y = 1.25; bow.add(bowDeck);
  const stern = part(new THREE.BoxGeometry(7, 2.6, 4.2), hullMat, { outline: ENV_INK });
  stern.position.set(-4.6, -0.2, 0.8); stern.rotation.set(-0.3, 0.25, -0.3); wreck.add(stern);
  const sternDeck = part(new THREE.BoxGeometry(6.6, 0.2, 3.8), deckMat, { outline: ENV_INK }); sternDeck.position.y = 1.35; stern.add(sternDeck);
  const mast1 = part(new THREE.CylinderGeometry(0.18, 0.22, 9, 10), hullMat, { outline: ENV_INK });
  mast1.position.set(1, 5, 0); mast1.rotation.z = -0.25; bow.add(mast1);
  const sail1 = part(new THREE.PlaneGeometry(4, 4.5, 4, 4), sailMat, { outline: 0 }); sail1.position.set(1.2, 1.5, 0.3); sail1.rotation.y = 0.4; mast1.add(sail1);
  const mast2 = part(new THREE.CylinderGeometry(0.18, 0.22, 5, 10), hullMat, { outline: ENV_INK });
  mast2.position.set(-1, 3, 0); mast2.rotation.set(0.9, 0, 0.6); stern.add(mast2);
  updaters.push(t => { wreck.rotation.z = Math.sin(t * 0.9) * 0.04; bow.position.y = 0.4 + Math.sin(t * 1.3) * 0.15; stern.position.y = -0.2 + Math.sin(t * 1.1 + 1) * 0.18; });

  // ---- lighthouse tower
  const wall = toon('#E8DCCB'), band = toon('#A6433F'), metal = toon('#22303F'), roof = toon('#2F5E63');
  const tower = part(new THREE.CylinderGeometry(1.95, 3.2, 20, 40), wall, { outline: ENV_INK });
  tower.position.y = 10; g.add(tower);
  for (const y of [6, 13]) { const b = part(new THREE.CylinderGeometry(1.95 + (20 - y - 1.2) / 20 * 1.25 + 0.02, 1.95 + (20 - y) / 20 * 1.25 + 0.02, 2.4, 40), band, { outline: 0 }); b.position.y = y; g.add(b); }
  // warm keeper's-room window (only warm accent)
  const win = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.0), flat('#F5B25E'));
  win.position.set(2.35, 15, 0.6); win.rotation.y = Math.PI / 2 - 0.25; g.add(win);
  // gallery deck + rail
  const deck = part(new THREE.CylinderGeometry(3.45, 3.3, 0.28, 48), metal, { outline: ENV_INK });
  deck.position.y = 19.86; g.add(deck);
  const rail = part(new THREE.TorusGeometry(3.32, 0.045, 8, 96), metal, { outline: ENV_INK });
  rail.rotation.x = Math.PI / 2; rail.position.y = 21.05; g.add(rail);
  const rail2 = part(new THREE.TorusGeometry(3.32, 0.03, 8, 96), metal, { outline: ENV_INK });
  rail2.rotation.x = Math.PI / 2; rail2.position.y = 20.55; g.add(rail2);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const p = part(new THREE.CylinderGeometry(0.03, 0.03, 1.05, 6), metal, { outline: ENV_INK });
    p.position.set(Math.cos(a) * 3.32, 20.52, Math.sin(a) * 3.32); g.add(p);
  }
  // lantern room: glass, mullions, unlit lens, roof
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 2.6, 48, 1, true),
    new THREE.MeshToonMaterial({ color: '#2A3E66', transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }));
  glass.position.y = 21.3; g.add(glass);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const m = part(new THREE.BoxGeometry(0.07, 2.6, 0.07), metal, { outline: ENV_INK });
    m.position.set(Math.cos(a) * 1.5, 21.3, Math.sin(a) * 1.5); m.rotation.y = -a; g.add(m);
  }
  for (const y of [20.0, 22.6]) { const r = part(new THREE.CylinderGeometry(1.58, 1.58, 0.14, 48), metal, { outline: ENV_INK }); r.position.y = y; g.add(r); }
  const lensMat = new THREE.MeshPhongMaterial({ color: '#9FC3D8', specular: '#FFFFFF', shininess: 120, transparent: true, opacity: 0.55 });
  for (let i = 0; i < 7; i++) {
    const r = part(new THREE.CylinderGeometry(0.55 - Math.abs(i - 3) * 0.05, 0.55 - Math.abs(i - 3) * 0.05, 0.13, 32), lensMat, { outline: 2 });
    r.position.y = 20.85 + i * 0.16; g.add(r);
  }
  const lampCore = part(new THREE.SphereGeometry(0.22, 18, 12), toon('#3A3F48'), { outline: 2 });
  lampCore.position.y = 21.35; g.add(lampCore);
  const cone = part(new THREE.ConeGeometry(1.85, 1.3, 48), roof, { outline: ENV_INK }); cone.position.y = 23.3; g.add(cone);
  const ball = part(new THREE.SphereGeometry(0.22, 16, 12), metal, { outline: ENV_INK }); ball.position.y = 24.1; g.add(ball);

  return { group: g, update: t => updaters.forEach(u => u(t)), keeperSpot: new THREE.Vector3(2.6, 20.0, 0) };
}

// Moonlit storm sky + moon disc + rain + lightning
export function buildBlueMoon(scene, renderer) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uFlash: { value: 0 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uFlash; varying vec3 vDir;
      void main(){ float h = clamp(vDir.y*1.3+0.05,0.,1.);
        vec3 hor = vec3(0.36,0.45,0.62), zen = vec3(0.09,0.13,0.27);
        vec3 c = mix(hor, zen, pow(h,0.7));
        c = mix(c, vec3(0.75,0.82,0.95), uFlash*0.8);
        gl_FragColor = vec4(c,1.); }`,
  }));
  sky.renderOrder = -10; scene.add(sky);

  const moonDir = new THREE.Vector3(-0.354, 0.292, -0.888).normalize();
  // moon disc + halo (sprites far away, no fog)
  const moonTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d');
    const gr = x.createRadialGradient(128, 128, 30, 128, 128, 128);
    gr.addColorStop(0, 'rgba(240,244,255,1)'); gr.addColorStop(0.36, 'rgba(232,238,255,1)');
    gr.addColorStop(0.42, 'rgba(160,185,235,0.45)'); gr.addColorStop(1, 'rgba(120,150,220,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, fog: false, depthWrite: false, transparent: true }));
  moon.scale.set(70, 70, 1); scene.add(moon);

  scene.fog = new THREE.FogExp2('#2E3F66', 0.0075);
  const hemi = new THREE.HemisphereLight('#7088BE', '#18223E', 1.35); scene.add(hemi);
  const key = new THREE.DirectionalLight('#9DB8EE', 2.6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  const sc = key.shadow.camera; sc.left = -9; sc.right = 9; sc.top = 9; sc.bottom = -9; sc.near = 1; sc.far = 120;
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  scene.add(key, key.target);
  const target = new THREE.Vector3(2, 20.5, 0);
  key.target.position.copy(target);
  key.position.copy(target).addScaledVector(moonDir, 50);

  // rain: line segments in a box that follows the camera (deterministic)
  const N = 2200, R = rng(99);
  const seeds = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { seeds[i * 4] = R(); seeds[i * 4 + 1] = R(); seeds[i * 4 + 2] = R(); seeds[i * 4 + 3] = 0.6 + R() * 0.8; }
  const rainGeo = new THREE.BufferGeometry();
  const rp = new Float32Array(N * 6); rainGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: '#BFD0EE', transparent: true, opacity: 0.55, fog: true }));
  rain.frustumCulled = false; scene.add(rain);
  const wind = new THREE.Vector3(-3, -16, 1.5);

  return {
    moonDir,
    update(t, camera) {
      moon.position.copy(camera.position).addScaledVector(moonDir, 500);
      sky.position.copy(camera.position);
      const B = 14; // box size
      const c = camera.position;
      for (let i = 0; i < N; i++) {
        const sp = seeds[i * 4 + 3];
        let x = seeds[i * 4] * B + wind.x * t * sp, y = seeds[i * 4 + 1] * B + wind.y * t * sp, z = seeds[i * 4 + 2] * B + wind.z * t * sp;
        x = ((x % B) + B) % B - B / 2 + c.x; y = ((y % B) + B) % B - B / 2 + c.y; z = ((z % B) + B) % B - B / 2 + c.z;
        const k = 0.022 * sp;
        rp[i * 6] = x; rp[i * 6 + 1] = y; rp[i * 6 + 2] = z;
        rp[i * 6 + 3] = x - wind.x * k; rp[i * 6 + 4] = y - wind.y * k; rp[i * 6 + 5] = z - wind.z * k;
      }
      rainGeo.attributes.position.needsUpdate = true;
    },
    setFlash(f) {
      sky.material.uniforms.uFlash.value = f;
      hemi.intensity = 1.35 + f * 3.5;
      key.intensity = 2.6 + f * 4;
    },
  };
}
