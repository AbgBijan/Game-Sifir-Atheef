// The six worlds (maps). Each level uses the next world: graveyard → kampung → desert → snow → city → volcano.
import * as THREE from 'three';
import { rand, randInt, pick } from './questions.js';

export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

const THEMES = {
  graveyard: { top: '#0f1a2e', bottom: '#3a4d6b', ground: [47, 90, 42], hemi: [0xc8d8ff, 0x2a3a1e, 1.1], sun: [0xffe2b8, 1.0], orb: 'moon', fog: [18, 55] },
  kampung:   { top: '#3b2a6b', bottom: '#ff9a5a', ground: [78, 118, 46], hemi: [0xffd2a8, 0x3a4a1e, 1.05], sun: [0xffb070, 1.1], orb: 'sunset', fog: [20, 60] },
  desert:    { top: '#3f8fd6', bottom: '#e9e1c8', ground: [214, 180, 112], hemi: [0xffffff, 0xb08a50, 1.25], sun: [0xfff2d0, 1.2], orb: 'sun', fog: [25, 75] },
  snow:      { top: '#7fa8d1', bottom: '#e3eef7', ground: [232, 240, 247], hemi: [0xffffff, 0x9fb5c8, 1.1], sun: [0xffffff, 0.8], orb: 'palesun', fog: [16, 55],
               particles: { color: 0xffffff, size: 0.14, speed: -1.4, count: 700 } },
  city:      { top: '#0b0820', bottom: '#4a2c6e', ground: [58, 58, 66], hemi: [0xb0a0ff, 0x202030, 0.95], sun: [0xc0b0ff, 0.6], orb: 'moon', fog: [22, 65], road: true },
  volcano:   { top: '#1a0505', bottom: '#8a2a10', ground: [48, 30, 24], hemi: [0xff9a6a, 0x301010, 1.0], sun: [0xff7a40, 0.9], orb: null, fog: [24, 95], lava: true,
               particles: { color: 0xff7a30, size: 0.12, speed: 0.9, count: 350 } },
};

// Positions: a ring around the player, or nearby but outside the target area in front
function ring(n, rMin, rMax) {
  return Array.from({ length: n }, () => { const a = rand(0, Math.PI * 2), d = rand(rMin, rMax); return [Math.sin(a) * d, -Math.cos(a) * d, a]; });
}
function nearby(n, rMin = 5, rMax = 22) {
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < n * 20) {
    const a = rand(-Math.PI, Math.PI), d = rand(rMin, rMax);
    if (Math.abs(a) < 1.15 && d < 20) continue; // keep the shooting area clear
    out.push([Math.sin(a) * d, -Math.cos(a) * d, a]);
  }
  return out;
}

export function buildWorld(id) {
  const th = THEMES[id];
  const group = new THREE.Group();
  const disposables = [];
  const keep = (o) => { disposables.push(o); return o; };
  const lam = (color, extra = {}) => keep(new THREE.MeshLambertMaterial({ color, ...extra }));
  const basic = (color, extra = {}) => keep(new THREE.MeshBasicMaterial({ color, ...extra }));
  const geo = (g) => keep(g);
  const add = (mesh, x, y, z, parent = group) => { mesh.position.set(x, y, z); parent.add(mesh); return mesh; };

  // Lights
  group.add(new THREE.HemisphereLight(...th.hemi));
  const sun = new THREE.DirectionalLight(...th.sun); sun.position.set(-6, 12, -4); group.add(sun);

  // Sky dome with a gradient
  const sky = new THREE.Mesh(geo(new THREE.SphereGeometry(100, 24, 12)), keep(new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(th.top) }, bottom: { value: new THREE.Color(th.bottom) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = max(vP.y, 0.0); gl_FragColor = vec4(mix(bottom, top, pow(h, 0.55)), 1.0); }',
  })));
  sky.renderOrder = -1; group.add(sky);

  // Sun / moon
  if (th.orb) {
    const cfg = {
      moon: { inner: '#fffbe6', mid: '#fff3b0', size: 14, pos: [-25, 30, -70] },
      sunset: { inner: '#fff4d6', mid: '#ff8a3d', size: 26, pos: [30, 8, -80] },
      sun: { inner: '#ffffff', mid: '#fff6c0', size: 16, pos: [20, 45, -60] },
      palesun: { inner: '#ffffff', mid: '#f4f8ff', size: 12, pos: [-20, 35, -70] },
    }[th.orb];
    const orb = new THREE.Sprite(keep(new THREE.SpriteMaterial({
      map: keep(canvasTex(128, 128, (g) => {
        const gr = g.createRadialGradient(64, 64, 8, 64, 64, 64);
        gr.addColorStop(0, cfg.inner); gr.addColorStop(0.45, cfg.mid); gr.addColorStop(0.52, cfg.mid + '55'); gr.addColorStop(1, cfg.mid + '00');
        g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      })), fog: false, depthWrite: false,
    })));
    orb.scale.set(cfg.size, cfg.size, 1); orb.position.set(...cfg.pos); group.add(orb);
  }

  // Ground
  const [gr, gg, gb] = th.ground;
  const groundTex = keep(canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = `rgb(${gr},${gg},${gb})`; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2500; i++) {
      const v = randInt(-22, 22);
      g.fillStyle = `rgb(${gr + v},${gg + v},${gb + v})`;
      g.fillRect(Math.random() * w, Math.random() * h, 2, 3);
    }
    if (th.lava) {
      g.strokeStyle = '#ff6a1a'; g.lineWidth = 3;
      for (let i = 0; i < 7; i++) {
        g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y);
        for (let k = 0; k < 6; k++) { x += rand(-30, 30); y += rand(-30, 30); g.lineTo(x, y); }
        g.stroke();
      }
    }
  }));
  groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping; groundTex.repeat.set(40, 40);
  const ground = new THREE.Mesh(geo(new THREE.PlaneGeometry(240, 240)),
    lam(0xffffff, th.lava ? { map: groundTex, emissive: 0xff4400, emissiveMap: groundTex, emissiveIntensity: 0.35 } : { map: groundTex }));
  ground.rotation.x = -Math.PI / 2; group.add(ground);
  if (th.road) { // a road leading away from the player
    const road = new THREE.Mesh(geo(new THREE.PlaneGeometry(7, 120)), keep(new THREE.MeshLambertMaterial({
      map: keep(canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#2a2a30'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8d44d'; for (let y = 0; y < h; y += 40) g.fillRect(w / 2 - 2, y, 4, 20); })),
    })));
    road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, -50); road.rotation.z = 0; group.add(road);
  }

  // ---------- Prop builders ----------
  const G = {}; // shared geometries
  const g = (key, make) => (G[key] ||= geo(make()));
  const M = {}; // shared materials
  const m = (key, make) => (M[key] ||= make());

  function pine(x, z, s, snow = false, dark = false) {
    const t = new THREE.Group();
    const trunk = new THREE.Mesh(g('trunk', () => new THREE.CylinderGeometry(0.2, 0.3, 2, 6)), m('trunk', () => lam(dark ? 0x1a1210 : 0x4a3426)));
    trunk.position.y = 1; t.add(trunk);
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Mesh(g('cone' + i, () => new THREE.ConeGeometry(1.6 - i * 0.35, 1.8, 7)), m('leaf', () => lam(snow ? 0x2f5d46 : 0x1f4a2c)));
      c.position.y = 2.2 + i * 0.9; t.add(c);
      if (snow) {
        const cap = new THREE.Mesh(g('cap' + i, () => new THREE.ConeGeometry((1.6 - i * 0.35) * 0.62, 0.7, 7)), m('snow', () => lam(0xffffff)));
        cap.position.y = 2.75 + i * 0.9; t.add(cap);
      }
    }
    t.scale.setScalar(s); add(t, x, 0, z);
  }
  function deadTree(x, z, s) {
    const t = new THREE.Group();
    const mat = m('dead', () => lam(0x1c1412));
    const trunk = new THREE.Mesh(g('dtrunk', () => new THREE.CylinderGeometry(0.12, 0.25, 3, 5)), mat); trunk.position.y = 1.5; t.add(trunk);
    for (let i = 0; i < 3; i++) {
      const br = new THREE.Mesh(g('dbranch', () => new THREE.CylinderGeometry(0.05, 0.1, 1.4, 4)), mat);
      br.position.set(0, 2 + i * 0.4, 0); br.rotation.z = (i % 2 ? 1 : -1) * 0.9; br.rotation.y = i * 2; br.translateY(0.5); t.add(br);
    }
    t.scale.setScalar(s); add(t, x, 0, z);
  }
  function palm(x, z, s) {
    const t = new THREE.Group();
    const trunkMat = m('palmTrunk', () => lam(0x8a6a44));
    const lean = rand(-0.25, 0.25);
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(g('palmSeg', () => new THREE.CylinderGeometry(0.18, 0.22, 0.8, 6)), trunkMat);
      seg.position.set(lean * i * i * 0.12, 0.4 + i * 0.78, 0); seg.rotation.z = -lean * i * 0.15; t.add(seg);
    }
    const topX = lean * 25 * 0.12, topY = 4.9;
    const leafMat = m('palmLeaf', () => lam(0x2f7d32, { side: THREE.DoubleSide }));
    for (let i = 0; i < 7; i++) {
      const leaf = new THREE.Mesh(g('palmLeaf', () => new THREE.BoxGeometry(0.5, 0.06, 2.4)), leafMat);
      leaf.position.set(topX, topY, 0); leaf.rotation.y = (i / 7) * Math.PI * 2; leaf.rotation.x = 0.45; leaf.translateZ(1.1); t.add(leaf);
    }
    for (let i = 0; i < 3; i++) {
      const nut = new THREE.Mesh(g('coconut', () => new THREE.SphereGeometry(0.18, 6, 5)), m('coconut', () => lam(0x5a3d1e)));
      nut.position.set(topX + Math.cos(i * 2) * 0.25, topY - 0.25, Math.sin(i * 2) * 0.25); t.add(nut);
    }
    t.scale.setScalar(s); add(t, x, 0, z);
  }
  function kampungHouse(x, z) {
    const h = new THREE.Group();
    const wood = m('houseWood', () => lam(0x8b5a2b)), dark = m('houseDark', () => lam(0x4a2c14)), roofM = m('roof', () => lam(0x7a2a1a));
    for (const [sx, sz] of [[-1.6, -1.2], [1.6, -1.2], [-1.6, 1.2], [1.6, 1.2]]) add(new THREE.Mesh(g('stilt', () => new THREE.CylinderGeometry(0.1, 0.1, 1.4, 5)), dark), sx, 0.7, sz, h);
    add(new THREE.Mesh(g('houseBody', () => new THREE.BoxGeometry(3.6, 2, 2.8)), wood), 0, 2.4, 0, h);
    const roof = new THREE.Mesh(g('houseRoof', () => new THREE.CylinderGeometry(0.01, 2.6, 1.8, 4, 1)), roofM);
    roof.position.y = 4.3; roof.rotation.y = Math.PI / 4; roof.scale.set(1.15, 1, 0.85); h.add(roof);
    const win = m('houseWin', () => basic(0xffc46b));
    add(new THREE.Mesh(g('houseWinG', () => new THREE.BoxGeometry(0.7, 0.6, 0.05)), win), -0.8, 2.5, 1.42, h);
    add(new THREE.Mesh(g('houseWinG', () => new THREE.BoxGeometry(0.7, 0.6, 0.05)), win), 0.8, 2.5, 1.42, h);
    for (let i = 0; i < 4; i++) add(new THREE.Mesh(g('step', () => new THREE.BoxGeometry(1, 0.1, 0.35)), dark), 0, 0.25 + i * 0.33, 1.7 + (3 - i) * 0.3, h);
    h.position.set(x, 0, z); h.lookAt(0, 0, 0); group.add(h);
  }
  function grave(x, z) {
    const gv = new THREE.Group(); const stone = m('stone', () => lam(0x8a8f96));
    add(new THREE.Mesh(g('slab', () => new THREE.BoxGeometry(0.7, 1, 0.18)), stone), 0, 0.5, 0, gv);
    const top = new THREE.Mesh(g('slabTop', () => new THREE.CylinderGeometry(0.35, 0.35, 0.18, 12, 1, false, 0, Math.PI)), stone);
    top.rotation.x = Math.PI / 2; top.rotation.z = Math.PI / 2; top.position.y = 1; gv.add(top);
    gv.rotation.y = rand(-0.3, 0.3); gv.rotation.z = rand(-0.1, 0.1); add(gv, x, 0, z);
  }
  function cactus(x, z, s) {
    const c = new THREE.Group(); const mat = m('cactus', () => lam(0x3f8f3a));
    add(new THREE.Mesh(g('cacBody', () => new THREE.CylinderGeometry(0.3, 0.35, 3, 8)), mat), 0, 1.5, 0, c);
    for (const side of [-1, 1]) {
      if (Math.random() < 0.3) continue;
      const arm = new THREE.Mesh(g('cacArm', () => new THREE.CylinderGeometry(0.2, 0.2, 1, 8)), mat);
      arm.position.set(side * 0.55, rand(1.4, 2), 0); c.add(arm);
      const join = new THREE.Mesh(g('cacJoin', () => new THREE.CylinderGeometry(0.18, 0.18, 0.5, 8)), mat);
      join.rotation.z = Math.PI / 2; join.position.set(side * 0.35, arm.position.y - 0.4, 0); c.add(join);
    }
    c.rotation.y = rand(0, 6); c.scale.setScalar(s); add(c, x, 0, z);
  }
  function rock(x, z, s, color = 0x8a7a6a, snowCap = false) {
    const r = new THREE.Mesh(g('rock', () => new THREE.DodecahedronGeometry(1, 0)), m('rock' + color, () => lam(color, { flatShading: true })));
    r.scale.set(s * rand(0.8, 1.4), s * rand(0.5, 0.9), s * rand(0.8, 1.3)); r.rotation.set(rand(0, 3), rand(0, 3), 0); add(r, x, s * 0.3, z);
    if (snowCap) { const cap = new THREE.Mesh(g('rock', () => new THREE.DodecahedronGeometry(1, 0)), m('snow', () => lam(0xffffff))); cap.scale.set(s * 0.9, s * 0.25, s * 0.9); add(cap, x, s * 0.75, z); }
  }
  function snowman(x, z) {
    const s = new THREE.Group(); const white = m('snow', () => lam(0xffffff));
    add(new THREE.Mesh(g('sm1', () => new THREE.SphereGeometry(0.7, 12, 10)), white), 0, 0.6, 0, s);
    add(new THREE.Mesh(g('sm2', () => new THREE.SphereGeometry(0.5, 12, 10)), white), 0, 1.5, 0, s);
    add(new THREE.Mesh(g('sm3', () => new THREE.SphereGeometry(0.36, 12, 10)), white), 0, 2.2, 0, s);
    const nose = new THREE.Mesh(g('carrot', () => new THREE.ConeGeometry(0.07, 0.4, 6)), m('carrot', () => lam(0xff7a1a)));
    nose.rotation.x = Math.PI / 2; add(nose, 0, 2.2, 0.45, s);
    const hat = new THREE.Mesh(g('smHat', () => new THREE.CylinderGeometry(0.25, 0.25, 0.4, 10)), m('black', () => lam(0x111111))); add(hat, 0, 2.6, 0, s);
    s.position.set(x, 0, z); s.lookAt(0, 0, 0); group.add(s);
  }
  function building(x, z) {
    const w = rand(5, 9), h = rand(8, 24), d = rand(5, 9);
    const winTex = m('winTex', () => keep(canvasTex(64, 128, (c, W, H) => {
      c.fillStyle = '#1c1a24'; c.fillRect(0, 0, W, H);
      for (let yy = 6; yy < H; yy += 16) for (let xx = 6; xx < W; xx += 14) { c.fillStyle = Math.random() < 0.45 ? '#ffd77a' : '#2c2a38'; c.fillRect(xx, yy, 8, 10); }
    })));
    const tex = winTex.clone(); tex.needsUpdate = true; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(Math.round(w / 3), Math.round(h / 6)); keep(tex);
    const b = new THREE.Mesh(g('bld', () => new THREE.BoxGeometry(1, 1, 1)), keep(new THREE.MeshLambertMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.55 })));
    b.scale.set(w, h, d); add(b, x, h / 2, z); b.lookAt(0, h / 2, 0);
  }
  function lamp(x, z) {
    add(new THREE.Mesh(g('pole', () => new THREE.CylinderGeometry(0.07, 0.09, 4, 6)), m('metal', () => lam(0x444a55))), x, 2, z);
    add(new THREE.Mesh(g('bulb', () => new THREE.SphereGeometry(0.25, 8, 6)), m('bulb', () => basic(0xfff2b0))), x, 4.1, z);
  }
  function car(x, z) {
    const c = new THREE.Group(); const col = pick([0x9b2226, 0x005f73, 0x6c757d, 0xca6702]);
    add(new THREE.Mesh(g('carBody', () => new THREE.BoxGeometry(1.8, 0.7, 3.8)), m('car' + col, () => lam(col))), 0, 0.65, 0, c);
    add(new THREE.Mesh(g('carTop', () => new THREE.BoxGeometry(1.6, 0.6, 2)), m('carTop', () => lam(0x223344))), 0, 1.3, -0.2, c);
    for (const [sx, sz] of [[-0.9, 1.2], [0.9, 1.2], [-0.9, -1.2], [0.9, -1.2]]) {
      const wh = new THREE.Mesh(g('wheel', () => new THREE.CylinderGeometry(0.35, 0.35, 0.25, 10)), m('black', () => lam(0x111111)));
      wh.rotation.z = Math.PI / 2; add(wh, sx, 0.35, sz, c);
    }
    c.rotation.y = rand(0, 6); c.rotation.z = rand(-0.08, 0.08); add(c, x, 0, z);
  }
  function fence(color = 0x6b4a2e) {
    const mat = m('fence', () => lam(color));
    for (let i = -14; i <= 14; i++) {
      const a = i * 0.09;
      const post = new THREE.Mesh(g('post', () => new THREE.BoxGeometry(0.15, 1.3, 0.15)), mat);
      add(post, Math.sin(a) * 21, 0.65, -Math.cos(a) * 21);
    }
    for (const y of [0.95, 0.45]) {
      const rail = new THREE.Mesh(g('rail', () => new THREE.TorusGeometry(21, 0.06, 4, 40, 2.6)), mat);
      rail.rotation.x = Math.PI / 2; rail.rotation.z = Math.PI / 2 - 1.3; rail.position.y = y; group.add(rail);
    }
  }
  function pyramid(x, z, s) {
    const p = new THREE.Mesh(g('pyr', () => new THREE.ConeGeometry(1, 1, 4)), m('pyr', () => lam(0xd8b878, { flatShading: true })));
    p.scale.set(s, s * 0.8, s); p.rotation.y = Math.PI / 4; add(p, x, s * 0.4, z);
  }
  function volcano(x, z) {
    const v = new THREE.Mesh(geo(new THREE.CylinderGeometry(6, 30, 28, 18, 1, true)), lam(0x3a2018, { flatShading: true }));
    add(v, x, 14, z);
    const lava = new THREE.Mesh(geo(new THREE.CircleGeometry(6, 18)), basic(0xff5a10, { fog: false }));
    lava.rotation.x = -Math.PI / 2; add(lava, x, 27.5, z);
    const glow = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: keep(canvasTex(64, 64, (c) => {
      const gr2 = c.createRadialGradient(32, 32, 2, 32, 32, 32); gr2.addColorStop(0, 'rgba(255,140,40,.9)'); gr2.addColorStop(1, 'rgba(255,80,0,0)');
      c.fillStyle = gr2; c.fillRect(0, 0, 64, 64);
    })), fog: false, depthWrite: false, blending: THREE.AdditiveBlending })));
    glow.scale.set(30, 20, 1); add(glow, x, 32, z);
  }
  function lavaPool(x, z) {
    const p = new THREE.Mesh(g('pool', () => new THREE.CircleGeometry(1.6, 14)), m('poolM', () => basic(0xff6a1a)));
    p.rotation.x = -Math.PI / 2; p.scale.set(rand(0.8, 1.6), rand(0.6, 1.2), 1); add(p, x, 0.02, z);
  }
  function torch(x, z) {
    add(new THREE.Mesh(g('torchPole', () => new THREE.CylinderGeometry(0.05, 0.06, 1.6, 5)), m('trunk', () => lam(0x4a3426))), x, 0.8, z);
    add(new THREE.Mesh(g('flame', () => new THREE.ConeGeometry(0.15, 0.4, 6)), m('flame', () => basic(0xffa630))), x, 1.8, z);
  }

  // ---------- Place props for this world ----------
  if (id === 'graveyard') {
    ring(70, 24, 60).forEach(([x, z]) => pine(x, z, rand(0.8, 1.6)));
    nearby(22).forEach(([x, z]) => grave(x, z));
    fence();
  } else if (id === 'kampung') {
    ring(45, 24, 60).forEach(([x, z]) => palm(x, z, rand(0.9, 1.4)));
    ring(18, 30, 60).forEach(([x, z]) => pine(x, z, rand(0.8, 1.2)));
    [[-0.7, 30], [0.5, 34], [2.2, 28], [-2.4, 32], [3.1, 30], [-1.4, 40]].forEach(([a, d]) => kampungHouse(Math.sin(a) * d, -Math.cos(a) * d));
    nearby(10).forEach(([x, z]) => torch(x, z));
    nearby(6, 8, 20).forEach(([x, z]) => palm(x, z, rand(0.8, 1.1)));
  } else if (id === 'desert') {
    ring(28, 24, 60).forEach(([x, z]) => cactus(x, z, rand(0.8, 1.5)));
    nearby(10).forEach(([x, z]) => cactus(x, z, rand(0.6, 1)));
    ring(25, 10, 60).forEach(([x, z, a]) => { if (!(Math.abs(a) < 1.15 && Math.hypot(x, z) < 20)) rock(x, z, rand(0.4, 1.4), 0xb08a5a); });
    pyramid(-35, -62, 22); pyramid(-10, -75, 14); pyramid(40, -55, 16);
  } else if (id === 'snow') {
    ring(70, 24, 60).forEach(([x, z]) => pine(x, z, rand(0.8, 1.6), true));
    nearby(4, 7, 18).forEach(([x, z]) => snowman(x, z));
    nearby(10).forEach(([x, z]) => rock(x, z, rand(0.4, 1.1), 0x7d8b99, true));
  } else if (id === 'city') {
    ring(34, 30, 55).forEach(([x, z, a]) => { if (Math.abs(a) > 0.12) building(x, z); });
    nearby(10, 6, 20).forEach(([x, z]) => lamp(x, z));
    nearby(6, 6, 20).forEach(([x, z]) => car(x, z));
  } else if (id === 'volcano') {
    volcano(-25, -70);
    ring(40, 24, 60).forEach(([x, z]) => deadTree(x, z, rand(0.9, 1.6)));
    nearby(12).forEach(([x, z]) => rock(x, z, rand(0.5, 1.3), 0x2a1c18));
    nearby(8, 7, 22).forEach(([x, z]) => lavaPool(x, z));
  }

  // Falling snow / rising embers
  let particles = null;
  if (th.particles) {
    const p = th.particles; const pos = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { pos[i * 3] = rand(-35, 35); pos[i * 3 + 1] = rand(0, 18); pos[i * 3 + 2] = rand(-40, 12); }
    const pg = geo(new THREE.BufferGeometry()); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    particles = new THREE.Points(pg, keep(new THREE.PointsMaterial({ color: p.color, size: p.size, transparent: true, opacity: 0.9, depthWrite: false })));
    group.add(particles);
  }

  return {
    id, group,
    fogColor: new THREE.Color(th.bottom), fogNear: th.fog[0], fogFar: th.fog[1],
    update(dt, time) {
      if (!particles) return;
      const a = particles.geometry.attributes.position; const sp = th.particles.speed;
      for (let i = 0; i < a.count; i++) {
        let y = a.getY(i) + sp * dt;
        if (y < 0) y = 18; if (y > 18) y = 0;
        a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(time + i) * dt * 0.3);
      }
      a.needsUpdate = true;
    },
    dispose() {
      for (const d of disposables) d.dispose && d.dispose();
      for (const k in G) G[k].dispose();
    },
  };
}
