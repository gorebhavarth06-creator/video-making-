// Location: market street at golden hour (M01). Street runs along X; the low sun sits at the far (-X) end.
import * as THREE from 'three';
import { toon, part, rng } from '../kit.js';

const ENV_INK = 2.5;

export function buildMarketSet(scene) {
  const R = rng(11);
  const g = new THREE.Group(); scene.add(g);
  const updaters = [];
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 60), toon('#E89F86'));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; g.add(ground);
  const pts = []; // thin ink cobble grid
  for (let x = -60; x <= 8; x += 0.5) pts.push(x, 0.01, -2.6, x, 0.01, 2.6);
  for (let z = -2.6; z <= 2.6; z += 0.4) pts.push(-60, 0.01, z, 8, 0.01, z);
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#8E5A55', transparent: true, opacity: 0.45 })));

  const woodM = toon('#9A6B42'), teal = toon('#3E9C96'), cream = toon('#EFE6CC'), wall = toon('#E8A79A'), wall2 = toon('#D98E86'), win = toon('#3A4E8A');
  const produce = [toon('#F28C28'), toon('#7DB04A'), toon('#E4C65A'), toon('#C9D6E8')];
  function stall(x, side) {
    const s = new THREE.Group(); s.position.set(x, 0, side * 3.2); g.add(s);
    const counter = part(new THREE.BoxGeometry(2.2, 0.9, 1.0), woodM, { outline: ENV_INK }); counter.position.y = 0.45; s.add(counter);
    const pm = produce[Math.floor(R() * produce.length)];
    for (let i = 0; i < 10; i++) { const o = part(new THREE.SphereGeometry(0.12, 10, 8), pm, { outline: 1.5 }); o.position.set(-0.9 + (i % 5) * 0.45, 1.0, i < 5 ? -0.2 : 0.2); s.add(o); }
    for (const px of [-1.05, 1.05]) for (const pz of [-0.45, 0.45]) { const p = part(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 6), woodM, { outline: ENV_INK }); p.position.set(px, 1.3, pz); s.add(p); }
    for (let i = 0; i < 8; i++) { // striped awning sloping toward the street
      const st = part(new THREE.BoxGeometry(2.6 / 8, 0.04, 1.6), i % 2 ? cream : teal, { outline: 0 });
      st.position.set(-1.3 + (i + 0.5) * 2.6 / 8, 2.55, -side * 0.35); st.rotation.x = side * 0.35; s.add(st);
    }
  }
  for (let x = -40; x <= 4; x += 3) { stall(x, -1); stall(x + 1.5, 1); }
  for (let x = -60; x <= 8; x += 4.2) for (const side of [-1, 1]) { // facades
    const h = 6 + R() * 4;
    const b = part(new THREE.BoxGeometry(4, h, 2), R() > 0.5 ? wall : wall2, { outline: ENV_INK }); b.position.set(x, h / 2, side * 6); g.add(b);
    for (let wy = 3.5; wy < h - 1; wy += 2.2) for (const wx of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.1), win); w.position.set(x + wx, wy, side * 4.99); w.rotation.y = side > 0 ? Math.PI : 0; g.add(w);
    }
  }
  const cart = new THREE.Group(); cart.position.set(0.6, 0, 0); g.add(cart); // the porter's own fruit cart
  const ctop = part(new THREE.BoxGeometry(0.9, 0.9, 1.8), woodM, { outline: ENV_INK }); ctop.position.y = 0.47; cart.add(ctop);
  for (let i = 0; i < 18; i++) { const o = part(new THREE.SphereGeometry(0.1, 12, 10), produce[0], { outline: 1.5 }); o.position.set(-0.25 + (i % 3) * 0.25, 1.0, -0.75 + Math.floor(i / 3) * 0.3); cart.add(o); }
  // ---- crowd: simple walking humans (legs, arms, skin heads, hats), varied clothes
  const clothes = ['#2F4A9A', '#3A57A8', '#6A4F7E', '#2E6E77', '#B0624F', '#C9A04A', '#7A8F5A', '#9E4A5C', '#E6DCC6'].map(c => toon(c));
  const skinM = toon('#E395A0'), dark = toon('#3A2E2A'), hatM = [toon('#C9A04A'), toon('#EFE6CC'), toon('#2F3F6E'), toon('#8A4B3A')];
  function person() {
    const p = new THREE.Group();
    const top = clothes[Math.floor(R() * clothes.length)], bottom = R() > 0.4 ? dark : clothes[Math.floor(R() * clothes.length)];
    const fat = 0.85 + R() * 0.5, tall = 0.9 + R() * 0.2;
    const legs = [];
    for (const z of [-0.1, 0.1]) {
      const leg = new THREE.Group(); leg.position.set(0, 0.85 * tall, z * fat);
      const l = part(new THREE.CapsuleGeometry(0.08, 0.62 * tall, 4, 8), bottom, { outline: ENV_INK }); l.position.y = -0.4 * tall; leg.add(l);
      p.add(leg); legs.push(leg);
    }
    const torso = part(new THREE.CapsuleGeometry(0.2 * fat, 0.45 * tall, 4, 12), top, { outline: ENV_INK }); torso.position.y = 1.2 * tall; p.add(torso);
    const arms = [];
    for (const z of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(0, 1.42 * tall, z * 0.24 * fat);
      const a = part(new THREE.CapsuleGeometry(0.06, 0.5, 4, 8), top, { outline: ENV_INK }); a.position.y = -0.28; arm.add(a);
      const hnd = part(new THREE.SphereGeometry(0.06, 8, 6), skinM, { outline: 1.5 }); hnd.position.y = -0.58; arm.add(hnd);
      p.add(arm); arms.push(arm);
    }
    const head = part(new THREE.SphereGeometry(0.15, 14, 10), skinM, { outline: ENV_INK }); head.position.y = 1.72 * tall; p.add(head);
    const hk = R();
    if (hk < 0.3) { const h = part(new THREE.CylinderGeometry(0.13, 0.16, 0.16, 12), hatM[Math.floor(R() * 4)], { outline: ENV_INK }); h.position.y = 1.85 * tall; p.add(h); }
    else if (hk < 0.5) { const h = part(new THREE.CylinderGeometry(0.28, 0.28, 0.03, 16), hatM[0], { outline: ENV_INK }); h.position.y = 1.83 * tall; p.add(h); const c = part(new THREE.CylinderGeometry(0.12, 0.14, 0.12, 12), hatM[0], { outline: ENV_INK }); c.position.y = 1.9 * tall; p.add(c); }
    else if (hk < 0.7) { const h = part(new THREE.SphereGeometry(0.17, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), dark, { outline: ENV_INK }); h.position.y = 1.74 * tall; p.add(h); }
    if (R() < 0.35) { const b = part(new THREE.CylinderGeometry(0.14, 0.11, 0.2, 10), toon('#B98A4E'), { outline: 1.5 }); b.position.set(0.05, 0.85, 0.3 * fat); p.add(b); }
    return { p, legs, arms, ph: R() * 6.28 };
  }
  const people = [];
  const walk = (o, t, speed) => { const ph = t * 2 * Math.PI * 1.5 * Math.min(1.4, Math.abs(speed)) + o.ph; o.legs[0].rotation.z = Math.sin(ph) * 0.45; o.legs[1].rotation.z = -Math.sin(ph) * 0.45; o.arms[0].rotation.z = -Math.sin(ph) * 0.35; o.arms[1].rotation.z = Math.sin(ph) * 0.35; };
  for (let i = 0; i < 70; i++) { // along the street
    const z = (R() - 0.5) * 4.4, x0 = -45 + R() * 50, v = (R() > 0.5 ? 1 : -1) * (0.6 + R() * 0.6);
    if (Math.abs(z) < 0.95 && x0 > -9) continue; // keep the porter's lane clear
    const o = person(); g.add(o.p); people.push({ ...o, x0, z, v, along: 'x' });
  }
  // foreground crossers: walk across the street close to the camera path (parallax)
  for (const [x, z0, v, t0] of [[-1.2, -3, 1.1, 0.2], [0.2, 3, -1.0, 0.9], [-3.6, -3, 0.9, 2.4], [2.6, 3, -1.1, 6.6]]) {
    const o = person(); g.add(o.p); people.push({ ...o, x0: x, z0, v, t0, along: 'z' });
  }
  updaters.push(t => people.forEach(o => {
    if (o.along === 'x') { let x = o.x0 + o.v * t; x = ((x + 45) % 52 + 52) % 52 - 45; o.p.position.set(x, 0, o.z); o.p.rotation.y = o.v > 0 ? 0 : Math.PI; }
    else { o.p.position.set(o.x0, 0, o.z0 + o.v * (t - o.t0)); o.p.rotation.y = o.v > 0 ? -Math.PI / 2 : Math.PI / 2; }
    walk(o, t, o.v);
  }));
  // hanging brass lamps along the awnings (foreground objects the camera passes)
  const brass = toon('#C99A3E');
  for (let x = -30; x <= 4; x += 3) for (const side of [-1, 1]) {
    const l = part(new THREE.ConeGeometry(0.16, 0.22, 10, 1, true), brass, { outline: 1.5 }); l.position.set(x + 0.7, 2.25, side * 2.45); g.add(l);
  }
  return { group: g, update: t => updaters.forEach(u => u(t)) };
}

export function buildGoldenSun(scene) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 vDir; void main(){ float h = clamp(vDir.y*1.6,0.,1.); vec3 c = mix(vec3(0.98,0.80,0.66), vec3(0.62,0.72,0.88), pow(h,0.6)); gl_FragColor = vec4(c,1.); }',
  }));
  scene.add(sky);
  const sunDir = new THREE.Vector3(-1, 0.16, 0.05).normalize();
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const gr = x.createRadialGradient(128, 128, 20, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,248,230,1)'); gr.addColorStop(0.3, 'rgba(255,236,200,1)'); gr.addColorStop(0.38, 'rgba(255,210,170,0.5)'); gr.addColorStop(1, 'rgba(255,190,150,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, fog: false, depthWrite: false, transparent: true })); sun.scale.set(80, 80, 1); scene.add(sun);
  scene.fog = new THREE.FogExp2('#E9B9A4', 0.012);
  scene.add(new THREE.HemisphereLight('#8EA4DC', '#3A508A', 2.4));
  const key = new THREE.DirectionalLight('#FFC59A', 3.0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 200 });
  key.shadow.bias = -0.0005; key.shadow.normalBias = 0.03;
  const target = new THREE.Vector3(-3, 0, 0); key.target.position.copy(target); key.position.copy(target).addScaledVector(sunDir, 80);
  scene.add(key, key.target);
  return { update(t, camera) { sun.position.copy(camera.position).addScaledVector(sunDir, 500); sky.position.copy(camera.position); }, setFlash() {} };
}
