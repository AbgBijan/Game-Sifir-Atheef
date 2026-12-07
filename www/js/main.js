import * as THREE from 'three';
import { t, setLang, getLang, applyI18n } from './i18n.js';
import { GEN, YEAR_TABLES, buildChoices, vKey, vText, speakable, rand, randInt, pick } from './questions.js';
import { WEAPONS, weaponById, worldForLevel, streakCoins, KILL_COINS, RUNNER_KILL_COINS, DAILY, DAILY_ALL_OWNED, zombieHp } from './data.js';
import { buildWorld, canvasTex } from './world.js';
import { buildWeaponModel, buildProjectile } from './weapons3d.js';

/* =========================================================
   Settings
   ========================================================= */
const HOST_NAME = 'Atheef';
const DIFF = {
  mudah:     { choices: 3, zSpeed: 1.0,  qTime: 0,  hearts: 5, runChance: 0.15 },
  sederhana: { choices: 4, zSpeed: 1.35, qTime: 15, hearts: 5, runChance: 0.3 },
  sukar:     { choices: 5, zSpeed: 1.8,  qTime: 10, hearts: 3, runChance: 0.45 },
};
const RUNNER_SPEED = 2.1;
const CORRECT_PER_LEVEL = 5;
const TOPICS = ['darab', 'bahagi', 'tambah', 'tolak', 'pecahan'];

const $ = (id) => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const SET = Object.assign({ touch: 1, gyro: true, gyroSens: 1, invX: false, invY: false, assist: true, sound: true, voice: true, readQ: false },
  store.get('sz_set', {}));
setLang(store.get('am_lang', 'en'));

// Saved progress
let COINS = store.get('am_coins', 0);
let OWNED = store.get('am_owned', ['pistol']);
let EQUIPPED = store.get('am_weapon', 'pistol');
let SCORES = store.get('am_scores', []);
let LOGIN = store.get('am_login', { last: null, streak: 0 });
const saveProgress = () => { store.set('am_coins', COINS); store.set('am_owned', OWNED); store.set('am_weapon', EQUIPPED); };

const ATHEEF_SVG = `<svg viewBox="0 0 120 150" xmlns="http://www.w3.org/2000/svg" aria-label="Atheef">
  <path d="M14 150 Q14 104 60 100 Q106 104 106 150 Z" fill="#2563eb"/>
  <path d="M44 102 L60 118 L76 102" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>
  <text x="60" y="142" font-size="20" font-weight="900" text-anchor="middle" fill="#ffcc33" font-family="sans-serif">A</text>
  <rect x="51" y="86" width="18" height="18" rx="4" fill="#b97a4a"/>
  <circle cx="25" cy="62" r="8" fill="#b97a4a"/><circle cx="95" cy="62" r="8" fill="#b97a4a"/>
  <circle cx="60" cy="58" r="35" fill="#c98a56"/>
  <path d="M24 56 Q22 18 60 18 Q98 18 96 56 Q90 40 76 40 Q70 30 58 36 Q46 30 40 40 Q28 40 24 56 Z" fill="#1c1410"/>
  <path d="M30 26 Q60 6 92 28 L94 36 Q60 22 28 36 Z" fill="#e63946"/>
  <path d="M86 30 Q104 30 108 36 L92 38 Z" fill="#b91c1c"/>
  <ellipse cx="47" cy="60" rx="5" ry="6" fill="#1c1410"/><ellipse cx="73" cy="60" rx="5" ry="6" fill="#1c1410"/>
  <circle cx="49" cy="58" r="1.8" fill="#fff"/><circle cx="75" cy="58" r="1.8" fill="#fff"/>
  <path d="M41 50 Q47 46 53 50" stroke="#1c1410" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M67 50 Q73 46 79 50" stroke="#1c1410" stroke-width="3" fill="none" stroke-linecap="round"/>
  <circle cx="38" cy="72" r="6" fill="#f28b82" opacity=".45"/><circle cx="82" cy="72" r="6" fill="#f28b82" opacity=".45"/>
  <path class="mouth-closed" d="M47 74 Q60 86 73 74" stroke="#5a2a0a" stroke-width="4" fill="none" stroke-linecap="round"/>
  <ellipse class="mouth-open" cx="60" cy="78" rx="9" ry="7" fill="#5a2a0a"/>
</svg>`;

/* =========================================================
   Sound effects (made with WebAudio — no sound files)
   ========================================================= */
let actx = null;
function audio() {
  if (!SET.sound) return null;
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (actx.state === 'suspended') actx.resume();
  return actx;
}
function tone(freq, dur, type = 'sine', vol = 0.2, when = 0, slideTo = null) {
  const a = audio(); if (!a) return;
  const tt = a.currentTime + when;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, tt);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, tt + dur);
  g.gain.setValueAtTime(vol, tt); g.gain.exponentialRampToValueAtTime(0.001, tt + dur);
  o.connect(g).connect(a.destination); o.start(tt); o.stop(tt + dur + 0.02);
}
let noiseBuf = null;
function noise(dur, vol = 0.3, cutoff = 1800, when = 0) {
  const a = audio(); if (!a) return;
  if (!noiseBuf) {
    noiseBuf = a.createBuffer(1, a.sampleRate * 1, a.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = a.createBufferSource(); s.buffer = noiseBuf;
  const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff;
  const g = a.createGain(); const tt = a.currentTime + when;
  g.gain.setValueAtTime(vol, tt); g.gain.exponentialRampToValueAtTime(0.001, tt + dur);
  s.connect(f).connect(g).connect(a.destination); s.start(tt); s.stop(tt + dur);
}
const sfx = {
  pistol()  { noise(0.12, 0.35, 2500); tone(180, 0.1, 'square', 0.08, 0, 60); },
  smg()     { noise(0.06, 0.25, 3000); tone(220, 0.05, 'square', 0.05, 0, 90); },
  sniper()  { noise(0.35, 0.5, 1500); tone(90, 0.3, 'sawtooth', 0.12, 0, 40); },
  laser()   { tone(1400, 0.18, 'sawtooth', 0.09, 0, 200); tone(700, 0.18, 'sine', 0.08, 0, 100); },
  bubble()  { tone(500, 0.12, 'sine', 0.15, 0, 1100); },
  bow()     { tone(320, 0.15, 'triangle', 0.15, 0, 140); noise(0.08, 0.1, 4000); },
  bomb()    { tone(300, 0.25, 'sine', 0.1, 0, 120); },
  boom()    { noise(0.7, 0.55, 500); tone(70, 0.6, 'sine', 0.3, 0, 30); },
  pop()     { tone(900, 0.08, 'sine', 0.12, 0, 300); },
  correct() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'triangle', 0.18, i * 0.08)); },
  wrong()   { tone(220, 0.35, 'sawtooth', 0.15, 0, 90); },
  groan()   { tone(rand(70, 95), 0.9, 'sawtooth', 0.09, 0, 45); },
  screech() { tone(rand(260, 320), 0.5, 'sawtooth', 0.08, 0, 120); },
  hitZ()    { tone(140, 0.08, 'square', 0.12, 0, 80); },
  killZ()   { noise(0.3, 0.25, 600); tone(110, 0.3, 'sawtooth', 0.1, 0, 40); },
  hurt()    { noise(0.25, 0.4, 400); tone(90, 0.3, 'square', 0.15, 0, 50); },
  coin()    { tone(988, 0.08, 'square', 0.08); tone(1319, 0.2, 'square', 0.08, 0.08); },
  buy()     { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.12, 'square', 0.08, i * 0.06)); },
  level()   { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.15, 'square', 0.1, i * 0.07)); },
  whoosh()  { noise(0.6, 0.2, 900); },
  over()    { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.35, 'triangle', 0.18, i * 0.25)); },
};

/* ---------- Atheef's voice (text-to-speech) ---------- */
const TTS = () => window.Capacitor?.Plugins?.TextToSpeech; // native plugin inside the Android app
function speak(text, force = false) {
  if (!force && !SET.voice) return;
  const clean = String(text).replace(/<[^>]+>/g, ' ').replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim();
  if (!clean) return;
  const lang = getLang();
  const native = TTS();
  if (native) {
    native.stop?.().catch?.(() => {});
    native.speak({ text: clean, lang: lang === 'ms' ? 'ms-MY' : 'en-GB', rate: 1.0, pitch: 1.25, volume: 1 }).catch(() => {});
    return;
  }
  if (!('speechSynthesis' in window)) return;
  const voices = speechSynthesis.getVoices();
  const want = lang === 'ms' ? ['ms', 'id'] : ['en-gb', 'en'];
  let v = null;
  for (const w of want) { v = voices.find((x) => x.lang.toLowerCase().replace('_', '-').startsWith(w)); if (v) break; }
  if (lang === 'ms' && !v && voices.length) return; // no Malay voice installed: stay quiet
  const u = new SpeechSynthesisUtterance(clean);
  if (v) u.voice = v;
  u.lang = lang === 'ms' ? 'ms-MY' : 'en-GB'; u.pitch = 1.25; u.rate = 1.0;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}
function stopSpeaking() {
  try { TTS()?.stop?.(); } catch {}
  try { window.speechSynthesis?.cancel(); } catch {}
}

/* =========================================================
   Three.js scene
   ========================================================= */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
$('game').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 160);
camera.rotation.order = 'YXZ';
camera.position.set(0, 1.6, 0);
scene.add(camera);

let world = null;
function setWorld(id) {
  if (world) { scene.remove(world.group); world.dispose(); }
  world = buildWorld(id);
  scene.add(world.group);
  scene.fog = new THREE.Fog(world.fogColor, world.fogNear, world.fogFar);
  scene.background = world.fogColor;
}
setWorld('graveyard');

/* ---------- The weapon in your hand ---------- */
const GUN_REST = new THREE.Vector3(0.3, -0.3, -0.62);
const gunHolder = new THREE.Group();
gunHolder.scale.setScalar(0.7); gunHolder.position.copy(GUN_REST); camera.add(gunHolder);
const flash = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff27a }));
flash.visible = false;
const flashLight = new THREE.PointLight(0xffd27a, 0, 8);
let gunModel = null, curWeapon = weaponById(EQUIPPED);
function equipWeapon(id) {
  curWeapon = weaponById(id); EQUIPPED = curWeapon.id; saveProgress();
  if (gunModel) {
    gunHolder.remove(gunModel.group);
    gunModel.group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
  }
  gunModel = buildWeaponModel(curWeapon.id);
  gunHolder.add(gunModel.group);
  flash.position.copy(gunModel.muzzle); gunModel.group.add(flash);
  flashLight.position.copy(gunModel.muzzle); gunModel.group.add(flashLight);
  $('wIcon').textContent = curWeapon.icon; $('wName').textContent = curWeapon.name[getLang()];
}
equipWeapon(EQUIPPED);

/* =========================================================
   Textures for targets, labels, health bars
   ========================================================= */
const FONT = 'system-ui, Roboto, Arial, sans-serif';
function targetTexture(v) {
  return canvasTex(256, 256, (g, w) => {
    const c = w / 2;
    ['#e63946', '#ffffff', '#e63946', '#ffffff'].forEach((col, i) => { g.beginPath(); g.arc(c, c, 126 - i * 16, 0, Math.PI * 2); g.fillStyle = col; g.fill(); });
    g.beginPath(); g.arc(c, c, 126, 0, Math.PI * 2); g.lineWidth = 4; g.strokeStyle = '#222'; g.stroke();
    g.fillStyle = '#1b1b1b'; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (v.d === 1) {
      const s = String(v.n);
      g.font = `900 ${s.length >= 5 ? 58 : s.length === 4 ? 70 : s.length === 3 ? 90 : 118}px ${FONT}`;
      g.fillText(s, c, c + 6);
    } else {
      const len = Math.max(String(v.n).length, String(v.d).length);
      g.font = `900 ${len >= 2 ? 66 : 80}px ${FONT}`;
      g.fillText(String(v.n), c, c - 40); g.fillText(String(v.d), c, c + 48);
      g.fillRect(c - 42 - (len - 1) * 14, c - 1, 84 + (len - 1) * 28, 10);
    }
  });
}
function labelTexture(text, bg) {
  return canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = bg; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 26); g.fill();
    g.lineWidth = 6; g.strokeStyle = '#fff'; g.stroke();
    g.fillStyle = '#fff'; g.font = `900 ${text.length > 7 ? 50 : 64}px ${FONT}`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4);
  });
}
function drawHpBar(z) {
  const c = z.hpCanvas, g = c.getContext('2d'), frac = Math.max(0, z.hp / z.maxHp);
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = 'rgba(0,0,0,.7)'; g.beginPath(); g.roundRect(2, 2, c.width - 4, c.height - 4, 8); g.fill();
  g.fillStyle = frac > 0.5 ? '#4cd964' : frac > 0.25 ? '#ffcc33' : '#ff4d4d';
  g.beginPath(); g.roundRect(6, 6, (c.width - 12) * frac, c.height - 12, 5); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.roundRect(2, 2, c.width - 4, c.height - 4, 8); g.stroke();
  z.hpTex.needsUpdate = true;
}

/* =========================================================
   Effects: particles, tracers, beams, explosions
   ========================================================= */
const particles = [], tracers = [], fx = [], projectiles = [];
const partGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
function burst(pos, color, count = 18, speed = 4, life = 0.8) {
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(partGeo, new THREE.MeshBasicMaterial({ color: Array.isArray(color) ? pick(color) : color, transparent: true }));
    m.position.copy(pos);
    const v = new THREE.Vector3(rand(-1, 1), rand(0.2, 1.4), rand(-1, 1)).normalize().multiplyScalar(rand(speed * 0.4, speed));
    scene.add(m); particles.push({ m, v, life, max: life });
  }
}
function tracer(from, to, color = 0xfff27a) {
  const geo = new THREE.BufferGeometry().setFromPoints([from, to]);
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true }));
  scene.add(line); tracers.push({ obj: line, life: 0.08, max: 0.08 });
}
function beam(from, to, color, radius, life = 0.15) {
  const len = from.distanceTo(to);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 6, 1, true),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.position.copy(from).lerp(to, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
  scene.add(m); tracers.push({ obj: m, life, max: life });
}
function explosion(pos, radius) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff8a1f, transparent: true, opacity: 0.85, depthWrite: false }));
  m.position.copy(pos); m.scale.setScalar(0.3); scene.add(m);
  fx.push({ m, t: 0, dur: 0.5, radius });
  burst(pos.clone().setY(Math.max(0.5, pos.y)), [0xff8a1f, 0xffd23f, 0x444444], 40, 8, 1);
}
function updateEffects(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]; p.life -= dt; p.v.y -= 9 * dt;
    p.m.position.addScaledVector(p.v, dt); p.m.rotation.x += dt * 6; p.m.rotation.y += dt * 5;
    p.m.material.opacity = Math.max(0, p.life / p.max);
    if (p.life <= 0 || p.m.position.y < 0) { scene.remove(p.m); p.m.material.dispose(); particles.splice(i, 1); }
  }
  for (let i = tracers.length - 1; i >= 0; i--) {
    const tr = tracers[i]; tr.life -= dt; tr.obj.material.opacity = Math.max(0, tr.life / tr.max);
    if (tr.life <= 0) { scene.remove(tr.obj); tr.obj.geometry.dispose(); tr.obj.material.dispose(); tracers.splice(i, 1); }
  }
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i]; f.t += dt; const k = f.t / f.dur;
    f.m.scale.setScalar(0.3 + k * f.radius); f.m.material.opacity = 0.85 * (1 - k);
    if (k >= 1) { scene.remove(f.m); f.m.geometry.dispose(); f.m.material.dispose(); fx.splice(i, 1); }
  }
}

/* =========================================================
   Game state
   ========================================================= */
const S = {
  running: false, paused: false, cutscene: false,
  diff: store.get('sz_diff', 'mudah'), year: store.get('sz_year', 3),
  topics: store.get('sz_topics', ['darab']), tables: store.get('sz_tables', [2, 3, 4, 5, 6, 7, 8, 9]),
  score: 0, hearts: 5, maxHearts: 5, streak: 0, bestStreak: 0, correct: 0, wrong: 0, kills: 0, level: 1, coinsEarned: 0,
  q: null, qTimer: 0, missed: new Map(), lastFull: '',
};
const boards = [], zombies = [], hittables = [];
const canAct = () => S.running && !S.paused && !S.cutscene;

/* ---------- Questions and answer targets ---------- */
function newQuestion() {
  let g, tries = 0;
  if (S.missed.size && Math.random() < 0.3) g = pick([...S.missed.values()]);
  else do { g = GEN[pick(S.topics)](S.year, S.tables); } while (g.full === S.lastFull && tries++ < 10);
  S.lastFull = g.full;
  const d = DIFF[S.diff];
  const n = Math.min(S.year === 1 ? 4 : 6, d.choices + Math.floor((S.level - 1) / 2));
  S.q = { ...g, wrongTries: 0, locked: false, tmax: d.qTime * (g.timeMul || 1) };
  S.qTimer = S.q.tmax;
  $('question').innerHTML = g.q;
  $('question').style.borderColor = 'var(--accent)';
  spawnBoards(buildChoices(g, n));
  if (SET.readQ) speak(speakable(g.q), true);
}
function spawnBoards(values) {
  const n = values.length, spread = Math.min(0.95, 0.3 + n * 0.12);
  values.forEach((v, i) => {
    const k = n === 1 ? 0 : i / (n - 1);
    const ang = -spread + k * spread * 2 + rand(-0.06, 0.06), dist = rand(12, 16);
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(1.15, 40), new THREE.MeshBasicMaterial({ map: targetTexture(v), fog: false, transparent: true }));
    const baseY = rand(1.6, 3.4);
    mesh.position.set(Math.sin(ang) * dist, baseY, -Math.cos(ang) * dist); mesh.scale.setScalar(0.01);
    const ent = { kind: 'board', value: v, correct: vKey(v) === vKey(S.q.ans), mesh, baseY, t: 0, phase: rand(0, 6), alive: true };
    mesh.userData.ent = ent; scene.add(mesh); boards.push(ent); hittables.push(mesh);
  });
}
function removeBoard(ent, pop = true) {
  if (!ent.alive) return;
  ent.alive = false;
  if (pop) burst(ent.mesh.position, [0xffffff, 0xe63946], 10, 3, 0.5);
  scene.remove(ent.mesh); ent.mesh.material.map.dispose(); ent.mesh.material.dispose(); ent.mesh.geometry.dispose();
  boards.splice(boards.indexOf(ent), 1); hittables.splice(hittables.indexOf(ent.mesh), 1);
}
const clearBoards = () => [...boards].forEach((b) => removeBoard(b));

/* ---------- Zombies ---------- */
const SHIRTS = [0x7c3aed, 0xb91c1c, 0x1d4ed8, 0x0f766e, 0xbe185d, 0x4b5563];
const bubbleGeo = new THREE.SphereGeometry(1.05, 16, 12);
function spawnZombie(x, z, text) {
  const d = DIFF[S.diff];
  const y1 = S.year === 1;
  const runner = Math.random() < Math.min(0.7, (d.runChance + 0.04 * (S.level - 1)) * (y1 ? 0.3 : 1));
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const mats = {
    skin: new THREE.MeshLambertMaterial({ color: runner ? 0x9ccf5a : 0x86c06c }),
    shirt: new THREE.MeshLambertMaterial({ color: runner ? 0xf97316 : pick(SHIRTS) }),
    pants: new THREE.MeshLambertMaterial({ color: 0x334155 }),
  };
  const eyeMat = new THREE.MeshBasicMaterial({ color: runner ? 0xffee00 : 0xff2222 });
  const box = (w, h, dd, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), m);
  const legs = [];
  for (const sx of [-0.15, 0.15]) {
    const hip = new THREE.Group(); hip.position.set(sx, 0.82, 0);
    const leg = box(0.22, 0.82, 0.24, mats.pants); leg.position.y = -0.41; hip.add(leg); g.add(hip); legs.push(hip);
  }
  const torso = box(0.62, 0.78, 0.36, mats.shirt); torso.position.y = 0.38; body.add(torso);
  const head = box(0.46, 0.46, 0.44, mats.skin); head.position.y = 1.02; body.add(head);
  for (const sx of [-0.1, 0.1]) { const e = box(0.09, 0.07, 0.02, eyeMat); e.position.set(sx, 1.06, 0.225); body.add(e); }
  const mouth = box(0.22, 0.05, 0.02, new THREE.MeshBasicMaterial({ color: 0x3b0a0a })); mouth.position.set(0, 0.9, 0.225); body.add(mouth);
  const arms = [];
  for (const sx of [-0.42, 0.42]) {
    const sh = new THREE.Group(); sh.position.set(sx, 0.68, 0);
    const arm = box(0.18, 0.18, 0.72, mats.skin); arm.position.z = 0.34; sh.add(arm); body.add(sh); arms.push(sh);
  }
  body.position.y = 0.82; if (runner) body.rotation.x = 0.38;
  const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture(runner ? `🏃 ${text}` : `✗ ${text}`, runner ? '#c2410c' : '#b91c1c'), fog: false, depthTest: false }));
  label.scale.set(1.0, 0.5, 1); label.position.y = 2.5; label.renderOrder = 10; g.add(label);
  // Health bar
  const hpCanvas = document.createElement('canvas'); hpCanvas.width = 128; hpCanvas.height = 22;
  const hpTex = new THREE.CanvasTexture(hpCanvas);
  const hpBar = new THREE.Sprite(new THREE.SpriteMaterial({ map: hpTex, fog: false, depthTest: false }));
  hpBar.scale.set(0.95, 0.17, 1); hpBar.position.y = 2.17; hpBar.renderOrder = 11; g.add(hpBar);
  // Bubble (from the bubble gun)
  const bubble = new THREE.Mesh(bubbleGeo, new THREE.MeshLambertMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.35, emissive: 0x1e5a8a, depthWrite: false }));
  bubble.position.y = 1.05; bubble.visible = false; g.add(bubble);

  g.position.set(x, 0, z); g.scale.setScalar(0.01);
  const hp = zombieHp(S.diff, S.level, runner);
  const ent = { kind: 'zombie', g, mats, legs, arms, label, hpBar, hpCanvas, hpTex, bubble, value: text, hp, maxHp: hp, runner, slowT: 0,
    speed: d.zSpeed * (1 + 0.08 * (S.level - 1)) * rand(0.9, 1.15) * (runner ? RUNNER_SPEED : 1) * (y1 ? 0.85 : 1),
    t: rand(0, 6), spawn: 0, state: 'walk', flash: 0, groanAt: rand(1, 4) };
  drawHpBar(ent);
  g.traverse((o) => { o.userData.ent = ent; });
  scene.add(g); zombies.push(ent); hittables.push(g);
  burst(new THREE.Vector3(x, 1, z), runner ? [0xf97316, 0xfacc15, 0x9a3412] : [0x4ade80, 0x166534, 0x86efac], 24, 4, 0.9);
  runner ? sfx.screech() : sfx.groan();
  if (runner) setTimeout(() => canAct() && showBanner(`${t('runner')}<small>${t('runnerSub')}</small>`, 'var(--run)', 1100), 700);
  return ent;
}
function removeZombie(ent) {
  scene.remove(ent.g);
  ent.g.traverse((o) => { if (o.geometry && o.geometry !== bubbleGeo) o.geometry.dispose(); });
  ent.label.material.map.dispose(); ent.hpTex.dispose();
  const zi = zombies.indexOf(ent); if (zi >= 0) zombies.splice(zi, 1);
  const hi = hittables.indexOf(ent.g); if (hi >= 0) hittables.splice(hi, 1);
}
function clearZombies(poof = true) {
  [...zombies].forEach((z) => { if (poof) burst(z.g.position.clone().setY(1.2), [0x4ade80, 0x166534], 14, 4, 0.6); removeZombie(z); });
}
const zombieAlive = (z) => z.state === 'walk';
function damageZombie(z, dmg, point, w) {
  if (!zombieAlive(z)) return;
  z.hp -= dmg; z.flash = 0.12; drawHpBar(z);
  burst(point || z.g.position.clone().setY(1.3), [0x4ade80, 0x15803d], 6, 3, 0.4);
  const push = new THREE.Vector3().copy(z.g.position).setY(0).normalize();
  z.g.position.addScaledVector(push, Math.min(1.2, 0.2 + dmg * 0.012) * (z.runner ? 1.4 : 1));
  if (w && w.slow) { z.slowT = w.slow; z.bubble.visible = true; }
  if (z.hp <= 0) {
    z.state = 'dying'; z.t = 0; S.kills++; S.score += z.runner ? 10 : 5;
    z.hpBar.visible = false; z.label.visible = false; z.bubble.visible = false;
    sfx.killZ();
    const hi = hittables.indexOf(z.g); if (hi >= 0) hittables.splice(hi, 1);
    addCoins(z.runner ? RUNNER_KILL_COINS : KILL_COINS);
    updateHud();
  } else sfx.hitZ();
}

/* =========================================================
   Coins
   ========================================================= */
let coinPopTimer = 0;
function addCoins(n, pop = true) {
  COINS += n; S.coinsEarned += n; saveProgress(); updateCoins();
  if (pop) {
    const el = $('coinPop'); el.textContent = `+${n} 🪙`; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(coinPopTimer); coinPopTimer = setTimeout(() => el.classList.remove('show'), 900);
    sfx.coin();
  }
}
function updateCoins() { for (const id of ['coinsHud', 'menuCoins', 'shopCoins']) $(id).textContent = COINS; }

/* =========================================================
   Shooting
   ========================================================= */
const raycaster = new THREE.Raycaster();
const CENTER = new THREE.Vector2(0, 0);
let lastShot = 0, recoil = 0, shake = 0, firing = false;
const tmpV = new THREE.Vector3(), camDir = new THREE.Vector3();
function entCenter(ent, out = new THREE.Vector3()) {
  return ent.kind === 'board' ? out.copy(ent.mesh.position) : out.copy(ent.g.position).setY(1.4);
}
const entAlive = (e) => (e.kind === 'board' ? e.alive : zombieAlive(e));
function findTarget() {
  raycaster.setFromCamera(CENTER, camera);
  const hits = raycaster.intersectObjects(hittables, true);
  for (const h of hits) { const e = h.object.userData.ent; if (e && entAlive(e)) return { ent: e, point: h.point }; }
  if (!SET.assist) return null;
  camera.getWorldDirection(camDir);
  let best = null, bestAng = 0.07;
  for (const e of [...zombies.filter(zombieAlive), ...boards.filter((b) => b.alive)]) {
    entCenter(e, tmpV);
    const ang = tmpV.clone().sub(camera.position).normalize().angleTo(camDir);
    if (ang < bestAng) { bestAng = ang; best = { ent: e, point: tmpV.clone() }; }
  }
  return best;
}
function hitEntity(w, ent, point) {
  if (!ent || !entAlive(ent)) return;
  if (ent.kind === 'board') hitBoard(ent);
  else damageZombie(ent, w.dmg, point, w);
}

function fire() {
  if (!canAct()) return;
  const w = curWeapon, now = performance.now();
  if (now - lastShot < w.delay) return;
  lastShot = now;
  (sfx[w.id] || sfx.pistol)();
  recoil = w.id === 'sniper' ? 1.8 : w.id === 'smg' ? 0.5 : 1;
  if (w.kind !== 'proj') {
    flash.visible = true; flashLight.intensity = 3;
    setTimeout(() => { flash.visible = false; flashLight.intensity = 0; }, 50);
  }
  if (w.id === 'sniper') shake = Math.max(shake, 0.15);
  const muzzle = new THREE.Vector3(); flash.getWorldPosition(muzzle);
  camera.getWorldDirection(camDir);
  const far = camera.position.clone().addScaledVector(camDir, 45);

  if (w.kind === 'laser') { // goes through zombies, stops at an answer target
    raycaster.setFromCamera(CENTER, camera);
    const seen = new Set(); let end = far, hitSomething = false;
    for (const h of raycaster.intersectObjects(hittables, true)) {
      const e = h.object.userData.ent;
      if (!e || seen.has(e) || !entAlive(e)) continue;
      seen.add(e); hitSomething = true;
      if (e.kind === 'board') { end = h.point; hitBoard(e); break; }
      damageZombie(e, w.dmg, h.point, w); end = h.point.clone().addScaledVector(camDir, 2);
    }
    if (!hitSomething) { const tg = findTarget(); if (tg) { end = tg.point; hitEntity(w, tg.ent, tg.point); } }
    beam(muzzle, end, 0x22d3ee, 0.05, 0.18);
    return;
  }
  const target = findTarget();
  if (w.kind === 'proj') { launchProjectile(w, muzzle, target); return; }
  const end = target ? target.point : far;
  if (w.id === 'sniper') beam(muzzle, end, 0xffffff, 0.03, 0.25);
  else tracer(muzzle, end, w.id === 'smg' ? 0xffb347 : 0xfff27a);
  if (target) hitEntity(w, target.ent, target.point);
}

function launchProjectile(w, from, target) {
  const mesh = buildProjectile(w.id); mesh.position.copy(from); scene.add(mesh);
  let dest;
  if (target) dest = target.point.clone();
  else if (w.arc) {
    camera.getWorldDirection(camDir);
    const dist = camDir.y < -0.03 ? Math.min(30, camera.position.y / -camDir.y) : 25;
    dest = camera.position.clone().addScaledVector(camDir, dist).setY(0);
  } else dest = camera.position.clone().addScaledVector(camDir, 35);
  const dur = Math.max(0.12, from.distanceTo(dest) / w.projSpeed);
  projectiles.push({ w, mesh, ent: target ? target.ent : null, from: from.clone(), dest, prev: from.clone(), t: 0, dur });
}
function updateProjectiles(dt) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.t += dt;
    if (p.ent && entAlive(p.ent)) entCenter(p.ent, p.dest);
    const k = Math.min(1, p.t / p.dur);
    p.prev.copy(p.mesh.position);
    p.mesh.position.lerpVectors(p.from, p.dest, k);
    if (p.w.arc) p.mesh.position.y += Math.sin(k * Math.PI) * Math.max(2, p.dur * 3.5);
    if (p.w.id === 'bow') p.mesh.lookAt(p.prev);
    else p.mesh.rotation.x += dt * 8;
    if (k >= 1) {
      scene.remove(p.mesh); p.mesh.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
      projectiles.splice(i, 1);
      const pos = p.mesh.position.clone();
      if (p.w.splash) {
        explosion(pos, p.w.splash); sfx.boom(); shake = Math.max(shake, 0.35);
        for (const z of [...zombies]) if (zombieAlive(z) && Math.hypot(z.g.position.x - pos.x, z.g.position.z - pos.z) < p.w.splash) damageZombie(z, p.w.dmg, null, p.w);
        if (p.ent && p.ent.kind === 'board') hitEntity(p.w, p.ent, pos);
      } else if (p.ent) {
        if (p.w.id === 'bubble') sfx.pop();
        hitEntity(p.w, p.ent, pos);
      } else if (p.w.id === 'bubble') { burst(pos, [0x7dd3fc, 0xffffff], 6, 2, 0.4); }
    }
  }
}

/* =========================================================
   Answers
   ========================================================= */
function hitBoard(ent) {
  if (!S.q || S.q.locked || !ent.alive) return;
  const q = S.q;
  if (ent.correct) {
    q.locked = true;
    S.correct++; S.streak++; S.bestStreak = Math.max(S.bestStreak, S.streak);
    const pts = 10 + Math.min(S.streak - 1, 10) * 2 + (q.wrongTries === 0 ? 5 : 0);
    S.score += pts;
    burst(ent.mesh.position, [0x4ade80, 0xfacc15, 0x60a5fa, 0xf472b6], 40, 6, 1.1);
    removeBoard(ent, false); clearBoards();
    sfx.correct();
    $('question').innerHTML = q.full; $('question').style.borderColor = 'var(--good)';
    let extra = '';
    if (S.streak % 3 === 0) {
      const c = streakCoins(S.streak);
      extra = `<small style="color:var(--coin)">${t('streak', { n: S.streak })} ${t('coinsPlus', { c })}</small>`;
      setTimeout(() => addCoins(c), 300);
    }
    showBanner(`${pick(t('praise'))}<small>${q.full} &nbsp;(+${pts})</small>${extra}`, 'var(--good)', extra ? 1700 : 1300);
    const levelUp = S.correct % CORRECT_PER_LEVEL === 0;
    updateHud();
    if (levelUp) setTimeout(() => { if (S.running) levelUpCutscene(); }, 1300);
    else setTimeout(() => { if (S.running) newQuestion(); }, 1100);
  } else {
    S.wrong++; S.streak = 0; q.wrongTries++;
    const { wrongTries, locked, tmax, ...gen } = q;
    S.missed.set(q.full, gen);
    sfx.wrong();
    const p = ent.mesh.position;
    spawnZombie(p.x, p.z, vText(ent.value));
    removeBoard(ent, false);
    const hint = q.wrongTries >= 2 ? `${t('hint')} ${q.hint}` : t('wrongSub');
    showBanner(`${t('wrong')}<small>${hint}</small>`, 'var(--bad)', q.wrongTries >= 2 ? 2800 : 1400);
    if (q.wrongTries >= 2) speak(`${t('hint')} ${q.hint}`.replace(/<[^>]+>/g, ' '));
    updateHud();
  }
}

function hurtPlayer(z) {
  S.hearts--; shake = 0.4; sfx.hurt();
  try { navigator.vibrate && navigator.vibrate(250); } catch {}
  const dmg = $('damage'); dmg.style.opacity = 1; setTimeout(() => (dmg.style.opacity = 0), 250);
  burst(z.g.position.clone().setY(1.4), [0x4ade80, 0x166534], 20, 4, 0.6);
  removeZombie(z); updateHud();
  if (S.hearts <= 0) gameOver();
  else showBanner(`${t('ouch')}<small>${t('ouchSub', { v: z.value })}</small>`, 'var(--bad)', 1200);
}

/* =========================================================
   HUD and screens
   ========================================================= */
let bannerTimer = 0;
function showBanner(html, color, ms = 1300) {
  const el = $('banner');
  el.innerHTML = html; el.style.color = color; el.style.border = `3px solid ${color}`;
  el.classList.add('show');
  clearTimeout(bannerTimer); bannerTimer = setTimeout(() => el.classList.remove('show'), ms);
}
function updateHud() {
  $('hearts').textContent = '❤️'.repeat(Math.max(0, S.hearts)) + '🖤'.repeat(Math.max(0, S.maxHearts - S.hearts));
  $('score').textContent = S.score; $('level').textContent = S.level; $('streak').textContent = S.streak;
  updateCoins();
}
const SCREENS = ['menu', 'pause', 'over', 'settings', 'shop', 'scores', 'daily'];
function showScreen(id) {
  for (const s of SCREENS) $(s).classList.toggle('on', s === id);
  const playing = id === null && !S.cutscene;
  $('hud').classList.toggle('on', id === null || id === 'pause' || (S.running && (id === 'settings' || id === 'shop')));
  $('fireBtn').classList.toggle('on', playing && isTouch);
  $('pauseBtn').classList.toggle('on', playing);
  $('centerBtn').classList.toggle('on', playing && isTouch);
  $('weaponBtn').classList.toggle('on', playing);
  document.body.classList.toggle('playing', id === null);
  if (id !== null) firing = false;
}

/* ---------- Menu ---------- */
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
const topicsEl = $('topics'), yearsEl = $('years'), tablesEl = $('tables');
const topicBtns = TOPICS.map((id) => {
  const b = document.createElement('button'); b.className = 'chip small'; b.dataset.t = id;
  b.onclick = () => { const s = new Set(S.topics); s.has(id) ? s.delete(id) : s.add(id); S.topics = TOPICS.filter((x) => s.has(x)); renderMenu(); };
  topicsEl.appendChild(b); return b;
});
const allTopics = document.createElement('button'); allTopics.className = 'chip small';
allTopics.onclick = () => { S.topics = [...TOPICS]; renderMenu(); };
topicsEl.appendChild(allTopics);
for (let y = 1; y <= 6; y++) {
  const b = document.createElement('button'); b.className = 'chip small'; b.textContent = y; b.dataset.y = y;
  b.onclick = () => { S.year = y; S.tables = [...YEAR_TABLES[y]]; renderMenu(); };
  yearsEl.appendChild(b);
}
for (let i = 1; i <= 12; i++) {
  const btn = document.createElement('button'); btn.className = 'chip'; btn.textContent = i; btn.dataset.n = i;
  btn.onclick = () => { const s = new Set(S.tables); s.has(i) ? s.delete(i) : s.add(i); S.tables = [...s].sort((x, y) => x - y); renderMenu(); };
  tablesEl.appendChild(btn);
}
$('allBtn').onclick = () => { S.tables = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]; renderMenu(); };
$('noneBtn').onclick = () => { S.tables = []; renderMenu(); };
document.querySelectorAll('#diffs .chip').forEach((b) => { b.onclick = () => { S.diff = b.dataset.d; renderMenu(); }; });
document.querySelectorAll('[data-lang]').forEach((b) => { b.onclick = () => changeLang(b.dataset.lang); });

function changeLang(l) {
  setLang(l); store.set('am_lang', l);
  applyI18n(); renderMenu(); renderSettings();
  $('wName').textContent = curWeapon.name[getLang()];
  if ($('shop').classList.contains('on')) renderShop();
  if ($('scores').classList.contains('on')) renderScores();
}
function renderMenu() {
  topicBtns.forEach((b) => { b.innerHTML = t('t_' + b.dataset.t); b.classList.toggle('on', S.topics.includes(b.dataset.t)); });
  allTopics.innerHTML = t('t_all'); allTopics.classList.toggle('on', S.topics.length === TOPICS.length);
  yearsEl.querySelectorAll('.chip').forEach((b) => b.classList.toggle('on', +b.dataset.y === S.year));
  tablesEl.querySelectorAll('.chip').forEach((b) => b.classList.toggle('on', S.tables.includes(+b.dataset.n)));
  document.querySelectorAll('#diffs .chip').forEach((b) => b.classList.toggle('on', b.dataset.d === S.diff));
  document.querySelectorAll('[data-lang]').forEach((b) => b.classList.toggle('on', b.dataset.lang === getLang()));
  const usesTables = S.topics.includes('darab') || S.topics.includes('bahagi');
  $('tablesCol').style.opacity = usesTables ? 1 : 0.35; $('tablesCol').style.pointerEvents = usesTables ? 'auto' : 'none';
  $('menuLogin').textContent = LOGIN.streak ? t('loginStreak', { n: LOGIN.streak }) : '';
  $('menuErr').textContent = '';
  updateCoins();
}

$('startBtn').onclick = () => {
  if (!S.topics.length) { $('menuErr').textContent = t('errTopic'); return; }
  if ((S.topics.includes('darab') || S.topics.includes('bahagi')) && !S.tables.length) { $('menuErr').textContent = t('errTable'); return; }
  store.set('sz_tables', S.tables); store.set('sz_diff', S.diff); store.set('sz_year', S.year); store.set('sz_topics', S.topics);
  askMotionPermission(); goFullscreen(); startGame();
};
function goFullscreen() {
  if (!isTouch) return;
  try {
    const p = document.documentElement.requestFullscreen?.({ navigationUI: 'hide' });
    p?.then?.(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
  } catch {}
}

function startGame() {
  audio();
  clearBoards(); clearZombies(false);
  const d = DIFF[S.diff];
  Object.assign(S, { running: true, paused: false, score: 0, hearts: d.hearts, maxHearts: d.hearts, streak: 0, bestStreak: 0,
    correct: 0, wrong: 0, kills: 0, level: 1, coinsEarned: 0, missed: new Map(), lastFull: '', q: null });
  if (world.id !== worldForLevel(1)) setWorld(worldForLevel(1));
  yaw = 0; pitch = 0;
  $('timer').style.display = d.qTime ? 'block' : 'none';
  $('question').innerHTML = '…';
  updateHud();
  const first = !store.get('am_introSeen', false);
  store.set('am_introSeen', true);
  const title = levelTitle(1);
  const steps = first
    ? t('intro').map((say, i) => ({ say, title: i === 0 ? title : null }))
    : [{ say: t('introShort'), title }];
  playCutscene(steps, () => {
    newQuestion();
    if (isTouch) {
      $('lookHint').textContent = SET.gyro && gyroSeen ? t('hintGyro') : t('hintTouch');
      $('lookHint').classList.add('show'); setTimeout(() => $('lookHint').classList.remove('show'), 3500);
    }
  });
}
const levelTitle = (n) => `<div class="lv">${t('levelTitle', { n })}</div><div class="place">${t('w_' + worldForLevel(n))}</div>`;

function levelUpCutscene() {
  const done = S.level;
  S.level++;
  clearBoards(); clearZombies(true); projectiles.splice(0).forEach((p) => scene.remove(p.mesh));
  sfx.level(); updateHud();
  const nextWorld = worldForLevel(S.level);
  playCutscene([
    { say: t('lvlDone', { n: done }) },
    { say: t('lvlNext', { place: t('w_' + nextWorld) }), title: levelTitle(S.level),
      action: () => fadeSwap(() => { if (world.id !== nextWorld) setWorld(nextWorld); }) },
    { say: S.level === 2 ? t('tips')[0] : pick(t('tips')) },
  ], () => newQuestion());
}

function gameOver() {
  S.running = false; firing = false; sfx.over(); stopSpeaking();
  if (document.pointerLockElement) document.exitPointerLock();
  const prevBest = Math.max(SCORES[0]?.score || 0, store.get('sz_best', 0));
  const best = Math.max(prevBest, S.score);
  $('oScore').textContent = S.score; $('oCorrect').textContent = S.correct; $('oWrong').textContent = S.wrong;
  $('oKills').textContent = S.kills; $('oCoins').textContent = `+${S.coinsEarned}`; $('oBest').textContent = best;
  const acc = S.correct + S.wrong ? Math.round((S.correct / (S.correct + S.wrong)) * 100) : 0;
  $('overMsg').textContent = S.score > prevBest ? t('newBest', { a: acc }) : t('accuracy', { a: acc, s: S.bestStreak });
  const rev = $('review'); rev.innerHTML = '';
  [...S.missed.values()].forEach((g) => { const s = document.createElement('span'); s.className = 'item'; s.innerHTML = g.full; rev.appendChild(s); });
  $('reviewWrap').style.display = S.missed.size ? 'block' : 'none';
  // High score entry
  pendingScore = qualifies(S.score) ? { score: S.score, level: S.level, year: S.year, diff: S.diff, date: Date.now() } : null;
  $('nameRow').classList.toggle('on', !!pendingScore);
  $('nameInput').value = store.get('am_name', HOST_NAME);
  $('nameSave').textContent = t('save'); $('nameSave').disabled = false;
  setTimeout(() => showScreen('over'), 700);
}

/* ---------- High scores ---------- */
let pendingScore = null, lastSavedAt = 0;
const qualifies = (score) => score > 0 && (SCORES.length < 10 || score > SCORES[SCORES.length - 1].score);
function savePendingScore() {
  if (!pendingScore) return;
  const name = ($('nameInput').value || HOST_NAME).trim().slice(0, 14) || HOST_NAME;
  store.set('am_name', name);
  SCORES.push({ ...pendingScore, name });
  SCORES.sort((a, b) => b.score - a.score); SCORES = SCORES.slice(0, 10); store.set('am_scores', SCORES);
  lastSavedAt = pendingScore.date; pendingScore = null;
  $('nameSave').textContent = t('saved'); $('nameSave').disabled = true;
}
$('nameSave').onclick = savePendingScore;
$('nameInput').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') savePendingScore(); });
function renderScores() {
  const tb = $('scoreTable');
  if (!SCORES.length) { tb.innerHTML = `<tr><td style="text-align:center;color:var(--muted)">${t('noScores')}</td></tr>`; return; }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  tb.innerHTML = `<tr><th>#</th><th>${t('cName')}</th><th style="text-align:right">${t('cScore')}</th><th>${t('cLevel')}</th><th>${t('cYear')}</th><th>${t('cDate')}</th></tr>` +
    SCORES.map((s, i) => {
      const d = new Date(s.date);
      return `<tr class="${s.date === lastSavedAt ? 'me' : ''}"><td>${['🥇', '🥈', '🥉'][i] || i + 1}</td><td>${esc(s.name)}</td><td class="num">${s.score}</td><td>${s.level}</td><td>${s.year}</td><td>${d.getDate()}/${d.getMonth() + 1}</td></tr>`;
    }).join('');
}

/* ---------- Pause / navigation ---------- */
function pauseGame() {
  if (!S.running || S.paused || S.cutscene) return;
  S.paused = true; firing = false;
  if (document.pointerLockElement) document.exitPointerLock();
  showScreen('pause');
}
function resumeGame() { S.paused = false; showScreen(null); }
const goMenu = () => { savePendingScore(); S.running = false; S.paused = false; clearBoards(); clearZombies(false); renderMenu(); showScreen('menu'); checkDaily(); };
$('pauseBtn').onclick = pauseGame;
$('resumeBtn').onclick = resumeGame;
$('quitBtn').onclick = goMenu;
$('menuBtn').onclick = goMenu;
$('againBtn').onclick = () => { savePendingScore(); goFullscreen(); startGame(); };
$('centerBtn').onclick = () => { yaw = 0; pitch = 0; };
let shopFrom = 'menu', settingsFrom = 'menu';
$('shopBtn').onclick = () => openShop('menu');
$('pauseShopBtn').onclick = () => openShop('pause');
$('overShopBtn').onclick = () => { savePendingScore(); openShop('over'); };
$('shopBack').onclick = () => { showScreen(shopFrom); if (shopFrom === 'menu') renderMenu(); };
$('scoresBtn').onclick = () => { renderScores(); showScreen('scores'); };
$('scoresBack').onclick = () => showScreen('menu');
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { pauseGame(); stopSpeaking(); }
  else if ($('menu').classList.contains('on')) checkDaily();
});

/* ---------- Weapon shop ---------- */
function openShop(from) { shopFrom = from; $('shopMsg').textContent = ''; renderShop(); showScreen('shop'); }
function renderShop() {
  const L = getLang();
  $('shopGrid').innerHTML = WEAPONS.map((w) => {
    const owned = OWNED.includes(w.id), eq = EQUIPPED === w.id;
    const dmgPct = Math.round((w.dmg / 65) * 100), spdPct = Math.round(Math.max(0.08, 1 - (w.delay - 90) / 1010) * 100);
    const btn = eq ? `<button class="chip small on" disabled>${t('inUse')}</button>`
      : owned ? `<button class="chip small" data-use="${w.id}">${t('use')}</button>`
      : `<button class="chip small" data-buy="${w.id}">${t('buy')} <span class="price">🪙 ${w.price}</span></button>`;
    return `<div class="wcard ${owned ? 'owned' : ''} ${eq ? 'equipped' : ''}">
      <div class="top"><span class="icon">${w.icon}</span><div><div class="name">${w.name[L]}</div>${owned ? '' : `<div class="price">🪙 ${w.price}</div>`}</div></div>
      <div class="desc">${w.desc[L]}</div>
      <div class="bar">${t('dmg')}<i><b style="width:${dmgPct}%"></b></i></div>
      <div class="bar">${t('speed')}<i><b style="width:${spdPct}%;background:#60a5fa"></b></i></div>
      ${btn}</div>`;
  }).join('');
  $('shopGrid').querySelectorAll('[data-use]').forEach((b) => { b.onclick = () => { equipWeapon(b.dataset.use); renderShop(); }; });
  $('shopGrid').querySelectorAll('[data-buy]').forEach((b) => {
    b.onclick = () => {
      const w = weaponById(b.dataset.buy);
      if (COINS < w.price) { $('shopMsg').style.color = 'var(--bad)'; $('shopMsg').textContent = t('notEnough'); sfx.wrong(); return; }
      COINS -= w.price; OWNED.push(w.id); equipWeapon(w.id); saveProgress(); updateCoins(); sfx.buy();
      $('shopMsg').style.color = 'var(--good)'; $('shopMsg').textContent = t('bought', { w: w.name[getLang()] });
      renderShop();
    };
  });
  updateCoins();
}
function cycleWeapon(dir = 1) {
  const owned = WEAPONS.filter((w) => OWNED.includes(w.id));
  const i = owned.findIndex((w) => w.id === curWeapon.id);
  equipWeapon(owned[(i + dir + owned.length) % owned.length].id);
  showBanner(`${curWeapon.icon} ${curWeapon.name[getLang()]}`, 'var(--accent)', 700);
}
$('weaponBtn').addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); cycleWeapon(1); });

/* ---------- Daily login reward ---------- */
const dateKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
function daysBetween(a, b) {
  const p = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  return Math.round((p(b) - p(a)) / 86400000);
}
let pendingDaily = null;
function checkDaily() {
  const today = dateKey();
  if (LOGIN.last === today || S.running) return;
  const streak = LOGIN.last && daysBetween(LOGIN.last, today) === 1 ? LOGIN.streak + 1 : 1;
  pendingDaily = { today, streak, idx: (streak - 1) % 7 };
  $('dailyAvatar').innerHTML = ATHEEF_SVG;
  $('dailyStreak').textContent = t('loginStreak', { n: streak });
  $('dailyMsg').textContent = '';
  $('dailyDays').innerHTML = DAILY.map((r, i) => `<div class="dayc ${i < pendingDaily.idx ? 'done' : ''} ${i === pendingDaily.idx ? 'today' : ''}">
    ${t('day', { d: i + 1 })}<b>${r === 'weapon' ? '🎁' : '🪙' + r}</b></div>`).join('');
  $('dailyClaim').disabled = false;
  showScreen('daily');
}
$('dailyClaim').onclick = () => {
  if (!pendingDaily) return;
  const r = DAILY[pendingDaily.idx];
  if (r === 'weapon') {
    const next = WEAPONS.find((w) => !OWNED.includes(w.id));
    if (next) { OWNED.push(next.id); saveProgress(); $('dailyMsg').textContent = t('gotWeapon', { w: `${next.icon} ${next.name[getLang()]}` }); }
    else { COINS += DAILY_ALL_OWNED; saveProgress(); $('dailyMsg').textContent = t('coinsPlus', { c: DAILY_ALL_OWNED }); }
  } else { COINS += r; saveProgress(); $('dailyMsg').textContent = t('coinsPlus', { c: r }); }
  sfx.buy();
  LOGIN = { last: pendingDaily.today, streak: pendingDaily.streak }; store.set('am_login', LOGIN);
  pendingDaily = null; $('dailyClaim').disabled = true; updateCoins();
  setTimeout(() => { renderMenu(); showScreen('menu'); }, 1400);
};

/* =========================================================
   Cutscenes (Atheef talks between levels)
   ========================================================= */
$('csAvatar').innerHTML = ATHEEF_SVG;
const CS = { steps: [], i: 0, chars: [], shown: 0, typing: false, onEnd: null, t: 0, mouthT: 0, busy: false };
function playCutscene(steps, onEnd) {
  S.cutscene = true; firing = false;
  Object.assign(CS, { steps, i: 0, onEnd, t: 0, busy: false });
  $('csTitle').classList.remove('show'); $('csText').textContent = '';
  $('cutscene').classList.add('on');
  showScreen(null);
  sfx.whoosh();
  nextStep();
}
async function nextStep() {
  if (CS.busy) return;
  if (CS.i >= CS.steps.length) { endCutscene(); return; }
  const st = CS.steps[CS.i++];
  if (st.action) { CS.busy = true; await st.action(); CS.busy = false; }
  if (st.title) { $('csTitle').innerHTML = st.title; $('csTitle').classList.add('show'); }
  CS.chars = Array.from(st.say); CS.shown = 0; CS.typing = true;
  $('csText').textContent = ''; $('csNext').style.visibility = 'hidden';
  speak(st.say);
}
function endCutscene() {
  if (!S.cutscene) return;
  stopSpeaking();
  $('cutscene').classList.remove('on'); $('csTitle').classList.remove('show'); $('csAvatar').classList.remove('talk', 'open');
  S.cutscene = false; yaw = 0; pitch = 0;
  showScreen(null);
  const fn = CS.onEnd; CS.onEnd = null; fn && fn();
}
function updateCutscene(dt) {
  CS.t += dt;
  yaw = Math.sin(CS.t * 0.25) * 0.7; pitch = 0.06 + Math.sin(CS.t * 0.4) * 0.03;
  if (CS.typing) {
    CS.shown = Math.min(CS.chars.length, CS.shown + dt * 38);
    $('csText').textContent = CS.chars.slice(0, Math.floor(CS.shown)).join('');
    CS.mouthT += dt; if (CS.mouthT > 0.11) { CS.mouthT = 0; $('csAvatar').classList.toggle('open'); }
    $('csAvatar').classList.add('talk');
    if (CS.shown >= CS.chars.length) { CS.typing = false; $('csAvatar').classList.remove('talk', 'open'); $('csNext').style.visibility = 'visible'; }
  }
}
$('cutscene').addEventListener('pointerdown', (e) => {
  if (e.target.id === 'csSkip') return;
  if (CS.typing) { CS.shown = CS.chars.length; return; }
  nextStep();
});
$('csSkip').addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  // Run any remaining scene change (e.g. the new world) before skipping
  const pending = CS.steps.slice(CS.i).filter((s) => s.action);
  CS.i = CS.steps.length;
  Promise.all(pending.map((s) => s.action())).then(endCutscene);
});
function fadeSwap(fn) {
  return new Promise((resolve) => {
    $('fade').classList.add('on'); sfx.whoosh();
    setTimeout(() => { fn(); setTimeout(() => { $('fade').classList.remove('on'); resolve(); }, 120); }, 480);
  });
}

/* =========================================================
   Settings
   ========================================================= */
const onOff = (v) => (v ? t('on') : t('off'));
const TOGGLES = [['sGyro', 'gyro'], ['sInvX', 'invX'], ['sInvY', 'invY'], ['sAssist', 'assist'], ['sSound', 'sound'], ['sVoice', 'voice'], ['sReadQ', 'readQ']];
function renderSettings() {
  $('sTouch').value = SET.touch; $('oTouch').textContent = `${(+SET.touch).toFixed(1)}×`;
  $('sGyroSens').value = SET.gyroSens; $('oGyro').textContent = `${(+SET.gyroSens).toFixed(1)}×`;
  for (const [id, k] of TOGGLES) { $(id).textContent = onOff(SET[k]); $(id).classList.toggle('on', !!SET[k]); }
  document.querySelectorAll('[data-lang]').forEach((b) => b.classList.toggle('on', b.dataset.lang === getLang()));
  $('gyroStatus').textContent = gyroSeen ? t('gyroOk') : isTouch ? t('gyroNo') : t('gyroDesk');
}
function saveSettings() { store.set('sz_set', SET); renderSettings(); }
$('sTouch').oninput = (e) => { SET.touch = +e.target.value; saveSettings(); };
$('sGyroSens').oninput = (e) => { SET.gyroSens = +e.target.value; saveSettings(); };
for (const [id, k] of TOGGLES) {
  $(id).onclick = () => {
    SET[k] = !SET[k];
    if (k === 'gyro' && SET.gyro) askMotionPermission();
    if ((k === 'voice' || k === 'readQ') && !SET[k]) stopSpeaking();
    saveSettings();
  };
}
function openSettings(from) { settingsFrom = from; renderSettings(); showScreen('settings'); }
$('settingsBtn').onclick = () => openSettings('menu');
$('pauseSettingsBtn').onclick = () => openSettings('pause');
$('settingsDone').onclick = () => showScreen(settingsFrom);

/* =========================================================
   Controls: gyroscope + touch-drag to aim, fire button; mouse on desktop
   ========================================================= */
let yaw = 0, pitch = 0;
const YAW_MAX = 1.35, PITCH_MIN = -0.45, PITCH_MAX = 0.55;
let lookId = null, lastX = 0, lastY = 0;
const canvas = renderer.domElement;
function look(dx, dy, sens) {
  yaw = Math.max(-YAW_MAX, Math.min(YAW_MAX, yaw - dx * sens));
  pitch = Math.max(PITCH_MIN, Math.min(PITCH_MAX, pitch - dy * sens));
}
let gyroSeen = false;
function askMotionPermission() {
  try { if (typeof DeviceMotionEvent?.requestPermission === 'function') DeviceMotionEvent.requestPermission().catch(() => {}); } catch {}
}
window.addEventListener('devicemotion', (e) => {
  const r = e.rotationRate;
  if (!r || r.beta == null || r.gamma == null) return;
  if (!gyroSeen && Math.abs(r.beta) + Math.abs(r.gamma) + Math.abs(r.alpha || 0) > 0) {
    gyroSeen = true; if ($('settings').classList.contains('on')) renderSettings();
  }
  if (!SET.gyro || !canAct()) return;
  let dt = e.interval || 16; dt = dt > 1 ? dt / 1000 : dt; dt = Math.min(dt, 0.1);
  const ang = ((screen.orientation && screen.orientation.angle) ?? window.orientation ?? 0) * Math.PI / 180;
  const c = Math.cos(ang), s = Math.sin(ang);
  const aboutScreenX = r.beta * c - r.gamma * s;   // tilt up / down
  const aboutScreenY = r.beta * s + r.gamma * c;   // turn left / right
  const k = (Math.PI / 180) * SET.gyroSens * dt;
  yaw = Math.max(-YAW_MAX, Math.min(YAW_MAX, yaw + aboutScreenY * k * (SET.invX ? -1 : 1)));
  pitch = Math.max(PITCH_MIN, Math.min(PITCH_MAX, pitch + aboutScreenX * k * (SET.invY ? -1 : 1)));
});
canvas.addEventListener('pointerdown', (e) => {
  if (!canAct()) return;
  if (e.pointerType === 'mouse') {
    if (document.pointerLockElement !== canvas) canvas.requestPointerLock?.();
    else if (e.button === 0) { firing = true; fire(); }
    return;
  }
  if (lookId === null) { lookId = e.pointerId; lastX = e.clientX; lastY = e.clientY; $('lookHint').classList.remove('show'); }
});
window.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') {
    if (document.pointerLockElement === canvas && canAct()) look(e.movementX, e.movementY, 0.0022 * SET.touch);
    return;
  }
  if (e.pointerId !== lookId) return;
  look(e.clientX - lastX, e.clientY - lastY, (2.6 / Math.max(innerWidth, innerHeight)) * SET.touch);
  lastX = e.clientX; lastY = e.clientY;
});
const endPointer = (e) => { if (e.pointerId === lookId) lookId = null; if (e.pointerType === 'mouse') firing = false; };
window.addEventListener('pointerup', endPointer);
window.addEventListener('pointercancel', endPointer);
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && canAct() && !isTouch) pauseGame(); });
const fireBtn = $('fireBtn');
fireBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fireBtn.classList.add('down'); firing = true; fire(); });
['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => fireBtn.addEventListener(ev, () => { fireBtn.classList.remove('down'); firing = false; }));
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Space') { e.preventDefault(); if (S.cutscene) { $('cutscene').dispatchEvent(new PointerEvent('pointerdown')); return; } fire(); }
  if (e.code === 'KeyP') S.paused ? resumeGame() : pauseGame();
  if (!canAct()) return;
  if (e.code === 'KeyQ') cycleWeapon(1);
  if (/^Digit[1-7]$/.test(e.code)) { const w = WEAPONS[+e.code.slice(5) - 1]; if (OWNED.includes(w.id)) equipWeapon(w.id); }
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') look(-40, 0, 0.005);
  if (e.code === 'ArrowRight' || e.code === 'KeyD') look(40, 0, 0.005);
  if (e.code === 'ArrowUp' || e.code === 'KeyW') look(0, -40, 0.005);
  if (e.code === 'ArrowDown' || e.code === 'KeyS') look(0, 40, 0.005);
});
window.addEventListener('contextmenu', (e) => e.preventDefault());

/* =========================================================
   Main loop
   ========================================================= */
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.fov = w / h < 1 ? 85 : 70; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

const clock = new THREE.Clock();
let menuSpin = 0;
function update(dt) {
  const time = clock.elapsedTime;
  if (firing && curWeapon.auto) fire();
  if (S.q && S.q.tmax && !S.q.locked) {
    S.qTimer -= dt;
    const frac = Math.max(0, S.qTimer / S.q.tmax);
    const bar = $('timer').firstElementChild;
    bar.style.width = (frac * 100) + '%'; bar.style.background = frac < 0.3 ? 'var(--bad)' : 'var(--accent)';
    if (S.qTimer <= 0) {
      S.qTimer = S.q.tmax;
      const wrongs = boards.filter((b) => b.alive && !b.correct);
      if (wrongs.length) { const w = pick(wrongs); spawnZombie(w.mesh.position.x, w.mesh.position.z, vText(w.value)); removeBoard(w, false); }
      else { const a = rand(-0.8, 0.8); spawnZombie(Math.sin(a) * 16, -Math.cos(a) * 16, '?'); }
      S.streak = 0; updateHud();
      showBanner(`${t('timeUp')}<small>${t('timeUpSub')}</small>`, 'var(--bad)');
    }
  }
  for (const b of boards) {
    b.t += dt;
    const s = Math.min(1, b.t * 3);
    b.mesh.scale.setScalar(s < 1 ? s * (1.2 - 0.2 * s) : 1);
    b.mesh.position.y = b.baseY + Math.sin(time * 1.6 + b.phase) * 0.18;
    b.mesh.lookAt(camera.position);
  }
  for (let i = zombies.length - 1; i >= 0; i--) {
    const z = zombies[i];
    z.t += dt;
    if (z.spawn < 1) { z.spawn = Math.min(1, z.spawn + dt * 2.5); z.g.scale.setScalar(z.spawn * 1.45); }
    if (z.flash > 0) { z.flash -= dt; for (const m of Object.values(z.mats)) m.emissive.setHex(z.flash > 0 ? 0xff2020 : 0x000000); }
    if (z.slowT > 0) { z.slowT -= dt; z.bubble.scale.setScalar(1 + Math.sin(time * 6) * 0.04); if (z.slowT <= 0) { z.bubble.visible = false; sfx.pop(); } }
    if (zombieAlive(z)) {
      const pos = z.g.position, dist = Math.hypot(pos.x, pos.z);
      if (dist < 1.6) { hurtPlayer(z); continue; }
      const slow = z.slowT > 0 ? 0.4 : 1;
      const step = z.speed * slow * dt * (z.spawn < 1 ? 0.2 : 1);
      pos.x -= (pos.x / dist) * step; pos.z -= (pos.z / dist) * step;
      z.g.lookAt(camera.position.x, 0, camera.position.z);
      const sw = Math.sin(z.t * (z.runner ? 11 : 6 * z.speed) * slow), swing = z.runner ? 0.95 : 0.6;
      z.legs[0].rotation.x = sw * swing; z.legs[1].rotation.x = -sw * swing;
      if (z.runner) { z.arms[0].rotation.x = -0.5 + sw * 0.6; z.arms[1].rotation.x = -0.5 - sw * 0.6; }
      else { z.arms[0].rotation.x = -0.1 + Math.sin(z.t * 3) * 0.15; z.arms[1].rotation.x = -0.1 - Math.sin(z.t * 3) * 0.15; }
      z.g.position.y = Math.abs(sw) * (z.runner ? 0.12 : 0.06);
      z.groanAt -= dt; if (z.groanAt <= 0) { z.groanAt = rand(3, 6); if (dist < 12) (z.runner ? sfx.screech : sfx.groan)(); }
    } else {
      z.g.rotation.x = Math.max(-Math.PI / 2, -z.t * 4);
      if (z.t > 0.5) z.g.position.y -= dt * 1.5;
      if (z.t > 1.3) removeZombie(z);
    }
  }
  updateProjectiles(dt);
  $('crosshair').classList.toggle('lock', !!findTarget());
}

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;
  if (S.cutscene) updateCutscene(dt);
  else if (S.running && !S.paused) update(dt);
  if (!S.running && !$('over').classList.contains('on')) { menuSpin += dt * 0.12; yaw = Math.sin(menuSpin) * 0.6; pitch = 0.05; }
  world.update(dt, time);
  shake = Math.max(0, shake - dt);
  camera.rotation.y = yaw + (shake ? rand(-1, 1) * shake * 0.08 : 0);
  camera.rotation.x = pitch + (shake ? rand(-1, 1) * shake * 0.08 : 0);
  recoil = Math.max(0, recoil - dt * 8);
  gunHolder.visible = !S.cutscene;
  gunHolder.position.set(GUN_REST.x, GUN_REST.y + Math.sin(time * 2) * 0.006, GUN_REST.z + recoil * 0.08);
  gunHolder.rotation.x = recoil * 0.25;
  gunModel.group.traverse((o) => { if (o.userData.spark) o.scale.setScalar(0.8 + Math.random() * 0.6); });
  updateEffects(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

/* =========================================================
   Start
   ========================================================= */
applyI18n();
renderMenu();
showScreen('menu');
checkDaily();
requestAnimationFrame(frame);

if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && window.top === window.self && !window.Capacitor) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
// Test hook
window.__sz = { S, SET, GEN, buildChoices, boards, zombies, projectiles, fire, equipWeapon, changeLang,
  setAim: (y, p) => { yaw = y; pitch = p; }, getAim: () => [yaw, pitch],
  coins: (n) => { if (n != null) { COINS = n; saveProgress(); updateCoins(); } return COINS; },
  owned: () => OWNED, scores: () => SCORES, nextStep, endCutscene, setWorld };
