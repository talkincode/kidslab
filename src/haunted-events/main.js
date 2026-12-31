import * as THREE from 'three';
import { LEVELS, connect, checkWiring, runShow } from './model.mjs';

const $ = (s) => document.querySelector(s);
const STORAGE_KEY = 'kidslab.haunted-events';
const SOUND_KEY = 'kidslab.sound.muted';
let lang = 'zh';
const zh = () => lang === 'zh';

const sound = {
  muted: false, ctx: null,
  tone(freq, dur) {
    if (this.muted) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx ||= new AC();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.05, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now); osc.stop(now + dur + 0.02);
  },
};
try { sound.muted = ['1', 'true'].includes(localStorage.getItem(SOUND_KEY)); } catch {}

function detectSoftware() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl') || c.getContext('experimental-webgl');
    if (!gl) return true;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    return /swiftshader|llvmpipe|software/i.test(name);
  } catch { return true; }
}
const canvas = $('#scene');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('#nogl').hidden = false; }
const softwareGL = renderer ? detectSoftware() : false;
if (renderer) { renderer.shadowMap.enabled = false; renderer.toneMapping = THREE.ACESFilmicToneMapping; }
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x2a2450);
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 140);
const world = new THREE.Group();
scene.add(world);
function mat(color, extra = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.04, ...extra }); }
function box(parent, w, h, d, color, x, y, z, extra) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra));
  m.position.set(x, y, z); parent.add(m); return m;
}
function cylinder(parent, rt, rb, h, color, x, y, z, seg = 16, extra) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color, extra));
  m.position.set(x, y, z); parent.add(m); return m;
}
function sphere(parent, r, color, x, y, z, extra) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat(color, extra));
  m.position.set(x, y, z); parent.add(m); return m;
}
function cone(parent, r, h, color, x, y, z) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), mat(color));
  m.position.set(x, y, z); parent.add(m); return m;
}

scene.add(new THREE.HemisphereLight(0xd9d2ff, 0x3a2a55, 1.05));
const key = new THREE.DirectionalLight(0xfff1d0, 1.05);
key.position.set(-3, 8, 6);
scene.add(key);
const moonLight = new THREE.PointLight(0xffe6b0, 0.8, 22);
moonLight.position.set(3.4, 5.2, -2);
scene.add(moonLight);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(32, 24), mat(0x3d6b4a, { roughness: 0.95 }));
ground.rotation.x = -Math.PI / 2;
world.add(ground);
box(world, 28, 8, 0.3, 0x241e46, 0, 4, -7.4);
sphere(world, 0.55, 0xfff1c2, 4.2, 5.3, -6.6, { emissive: 0xffe08a, emissiveIntensity: 0.7 });
for (const [x, y, z] of [[-5, 5.4, -6.8], [-2.4, 6.1, -6.9], [1.2, 5.8, -6.8], [5.4, 4.6, -6.7]]) {
  sphere(world, 0.06, 0xfff6d8, x, y, z, { emissive: 0xfff2c4, emissiveIntensity: 0.8 });
}

// cute house
box(world, 6.4, 2.6, 2.4, 0x6d4c8a, 0.2, 1.3, -2.2);
box(world, 6.8, 0.18, 2.7, 0x8d6bb0, 0.2, 2.65, -2.2);
cone(world, 3.6, 1.8, 0x4a3270, 0.2, 3.6, -2.2).rotation.y = Math.PI / 4;
box(world, 1.15, 1.7, 0.12, 0xf0c36a, -1.7, 0.9, -0.95);
sphere(world, 0.07, 0x6b4a32, -1.28, 0.9, -0.86);
box(world, 0.9, 0.8, 0.08, 0x9fd4ea, 1.5, 1.55, -0.95, { emissive: 0x6eb4d4, emissiveIntensity: 0.25 });
box(world, 0.08, 0.8, 0.06, 0xf7efe2, 1.5, 1.55, -0.9);
box(world, 0.9, 0.08, 0.06, 0xf7efe2, 1.5, 1.55, -0.9);
// porch lamp attached to wall
cylinder(world, 0.04, 0.04, 0.28, 0x5c4636, -0.3, 2.15, -0.9);
sphere(world, 0.16, 0xffd27a, -0.3, 1.92, -0.82, { emissive: 0xffc857, emissiveIntensity: 0.8 });

const anchors = {};
function mark(id, x, y, z) { anchors[id] = new THREE.Vector3(x, y, z); }

// triggers
const doorbell = new THREE.Group();
cylinder(doorbell, 0.16, 0.16, 0.08, 0xf0c36a, 0, 0, 0, 16, { emissive: 0xc9843a, emissiveIntensity: 0.3 }).rotation.x = Math.PI / 2;
sphere(doorbell, 0.07, 0xfff4d2, 0, 0, 0.06);
doorbell.position.set(-2.45, 1.15, -0.82);
world.add(doorbell);
mark('door', -2.45, 1.45, -0.7);

const tile = box(world, 0.7, 0.08, 0.7, 0xd7b27a, -0.2, 0.05, 0.7);
mark('tile', -0.2, 0.55, 1.05);

const portrait = new THREE.Group();
box(portrait, 0.7, 0.86, 0.08, 0xc9a36a, 0, 0, 0);
box(portrait, 0.52, 0.64, 0.04, 0xf4e2c4, 0, 0, 0.05);
sphere(portrait, 0.14, 0xf1c7a4, 0, 0.08, 0.1);
portrait.position.set(0.35, 1.7, -0.92);
world.add(portrait);
mark('portrait', 0.35, 2.25, -0.8);

const windowPane = box(world, 0.9, 0.8, 0.08, 0x8ec8ea, 1.5, 1.55, -0.9);
mark('window', 1.5, 2.1, -0.75);

const closet = new THREE.Group();
box(closet, 0.8, 1.3, 0.4, 0x8d5a34, 0, 0.65, 0);
box(closet, 0.06, 1.1, 0.04, 0x5c4636, 0, 0.65, 0.22);
closet.position.set(2.55, 0, -1.3);
world.add(closet);
mark('closet', 2.55, 1.55, -1.0);

const clock = new THREE.Group();
cylinder(clock, 0.32, 0.32, 0.08, 0xf7efe2, 0, 0, 0).rotation.x = Math.PI / 2;
box(clock, 0.04, 0.18, 0.03, 0x2a211c, 0, 0.06, 0.06);
clock.position.set(-0.3, 2.35, -0.9);
world.add(clock);
mark('clock', -0.3, 2.8, -0.75);

mark('batsDone', -2.8, 2.6, -1.2);
mark('bellRang', 2.9, 2.3, -1.1);
mark('ghostBumped', 3.3, 1.1, -0.4);

// actions
function bat() {
  const g = new THREE.Group();
  sphere(g, 0.16, 0x8d74c4, 0, 0, 0);
  const wl = box(g, 0.42, 0.05, 0.18, 0xc4b0ea, -0.28, 0.02, 0);
  const wr = box(g, 0.42, 0.05, 0.18, 0xc4b0ea, 0.28, 0.02, 0);
  wl.rotation.z = 0.4; wr.rotation.z = -0.4;
  sphere(g, 0.045, 0xfffbe8, -0.05, 0.05, 0.15);
  sphere(g, 0.045, 0xfffbe8, 0.05, 0.05, 0.15);
  return g;
}
const bats = bat();
bats.position.set(-3.5, 2.7, -1.1);
bats.scale.setScalar(2.2);
world.add(bats);
mark('bats', -3.5, 3.35, -0.9);

function personBase(shirt, pants) {
  const g = new THREE.Group();
  for (const x of [-0.1, 0.1]) {
    cylinder(g, 0.06, 0.07, 0.36, pants, x, 0.2, 0);
    box(g, 0.14, 0.07, 0.2, 0x3a2a22, x, 0.04, 0.04);
  }
  cylinder(g, 0.2, 0.24, 0.46, shirt, 0, 0.58, 0);
  const armL = cylinder(g, 0.05, 0.055, 0.34, shirt, -0.26, 0.62, 0.02);
  armL.rotation.z = 0.45;
  const armR = cylinder(g, 0.05, 0.055, 0.34, shirt, 0.26, 0.62, 0.02);
  armR.rotation.z = -0.45;
  sphere(g, 0.18, 0xf1c7a4, 0, 0.98, 0);
  sphere(g, 0.028, 0x1d1a22, -0.06, 1.0, 0.15);
  sphere(g, 0.028, 0x1d1a22, 0.06, 1.0, 0.15);
  g.userData.armR = armR;
  return g;
}
const skeleton = personBase(0xf4efe6, 0xe7e1d6);
box(skeleton, 0.28, 0.22, 0.06, 0xffffff, 0, 0.62, 0.18);
sphere(skeleton, 0.2, 0xf7f4ee, 0, 1.0, 0);
sphere(skeleton, 0.045, 0x1d1a22, -0.07, 1.02, 0.16);
sphere(skeleton, 0.045, 0x1d1a22, 0.07, 1.02, 0.16);
box(skeleton, 0.16, 0.04, 0.03, 0x1d1a22, 0, 0.9, 0.17);
skeleton.position.set(-2.7, 0, 1.7);
skeleton.scale.setScalar(1.25);
world.add(skeleton);
mark('skeleton', -2.7, 1.9, 1.8);

const confetti = new THREE.Group();
cylinder(confetti, 0.16, 0.2, 0.28, 0xe36b8a, 0, 0.2, 0);
sphere(confetti, 0.08, 0xf2c14e, -0.12, 0.42, 0);
sphere(confetti, 0.07, 0x6eb4d4, 0.1, 0.46, 0.04);
sphere(confetti, 0.06, 0x8fd18a, 0.02, 0.52, -0.06);
confetti.position.set(0.9, 0, 0.55);
world.add(confetti);
mark('confetti', 1.35, 0.85, 0.7);

const web = new THREE.Group();
cylinder(web, 0.02, 0.02, 0.7, 0xe8e4f4, 0, 0.4, 0);
for (let i = 0; i < 3; i++) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.12 + i * 0.1, 0.012, 6, 16), mat(0xf4f0ff));
  ring.position.y = 0.55;
  web.add(ring);
}
web.position.set(3.5, 1.1, -0.6);
web.scale.setScalar(1.5);
world.add(web);
mark('cobweb', 3.5, 2.3, -0.4);

const owl = new THREE.Group();
sphere(owl, 0.28, 0xb07a45, 0, 0.4, 0);
sphere(owl, 0.2, 0xf4e2c4, 0, 0.38, 0.16);
sphere(owl, 0.06, 0xffffff, -0.08, 0.46, 0.28);
sphere(owl, 0.06, 0xffffff, 0.08, 0.46, 0.28);
sphere(owl, 0.03, 0x1d1a22, -0.08, 0.46, 0.33);
sphere(owl, 0.03, 0x1d1a22, 0.08, 0.46, 0.33);
cone(owl, 0.05, 0.1, 0xe0a040, 0, 0.38, 0.34).rotation.x = Math.PI / 2;
const wingL = box(owl, 0.12, 0.28, 0.08, 0x8d5a34, -0.28, 0.38, 0);
const wingR = box(owl, 0.12, 0.28, 0.08, 0x8d5a34, 0.28, 0.38, 0);
owl.position.set(-2.2, 0.9, -0.2);
world.add(owl);
mark('owl', -2.2, 1.7, 0);

const ghost = new THREE.Group();
sphere(ghost, 0.32, 0xf7f4ff, 0, 0.7, 0);
cylinder(ghost, 0.32, 0.36, 0.5, 0xf7f4ff, 0, 0.4, 0);
const gArmL = cylinder(ghost, 0.06, 0.07, 0.28, 0xf7f4ff, -0.34, 0.55, 0.04);
gArmL.rotation.z = 0.8;
const gArmR = cylinder(ghost, 0.06, 0.07, 0.28, 0xf7f4ff, 0.34, 0.55, 0.04);
gArmR.rotation.z = -0.8;
sphere(ghost, 0.04, 0x3d4a62, -0.1, 0.76, 0.26);
sphere(ghost, 0.04, 0x3d4a62, 0.1, 0.76, 0.26);
sphere(ghost, 0.05, 0xf2a0b5, 0, 0.64, 0.28);
ghost.position.set(2.3, 0, 0.35);
world.add(ghost);
mark('ghost', 2.3, 1.3, 0.5);

const pumpkin = new THREE.Group();
sphere(pumpkin, 0.38, 0xe07a2f, 0, 0.36, 0);
sphere(pumpkin, 0.05, 0x2a211c, -0.12, 0.42, 0.32);
sphere(pumpkin, 0.05, 0x2a211c, 0.12, 0.42, 0.32);
box(pumpkin, 0.22, 0.05, 0.04, 0x2a211c, 0, 0.26, 0.34);
cylinder(pumpkin, 0.05, 0.06, 0.16, 0x3f8a45, 0, 0.76, 0);
pumpkin.position.set(3.4, 0, 0.7);
world.add(pumpkin);
mark('pumpkin', 3.4, 1.05, 0.85);

const bell = new THREE.Group();
cylinder(bell, 0.04, 0.04, 0.35, 0x6b4a32, 0, 1.15, 0);
sphere(bell, 0.2, 0xf0c36a, 0, 0.9, 0, { emissive: 0xc9843a, emissiveIntensity: 0.25, metalness: 0.4 });
cylinder(bell, 0.22, 0.26, 0.08, 0xd4a017, 0, 0.74, 0);
bell.position.set(2.9, 0.9, -1.15);
world.add(bell);
mark('bell', 2.9, 2.35, -0.9);

// visitor
const visitor = personBase(0x3f6f9a, 0x3d4a62);
cone(visitor, 0.2, 0.28, 0xc4493a, 0, 1.28, 0);
box(visitor, 0.22, 0.28, 0.06, 0xf2d38a, 0.28, 0.55, 0.16);
visitor.position.set(-0.7, 0, 2.15);
visitor.scale.setScalar(1.15);
world.add(visitor);

// foreground props: path stones, pumpkins, flower pots, mat
box(world, 1.3, 0.04, 0.7, 0xc45c6a, -1.7, 0.03, 0.15);
for (const [x, z] of [[-0.4, 2.5], [0.5, 2.8], [1.4, 2.45], [-1.5, 2.7]]) {
  cylinder(world, 0.22, 0.26, 0.06, 0xb9b1a4, x, 0.04, z, 10);
}
for (const [x, z, c] of [[-3.6, 2.6, 0xe07a2f], [3.8, 2.5, 0xd4652f], [2.6, 3.0, 0xe8923a]]) {
  sphere(world, 0.28, c, x, 0.26, z);
  cylinder(world, 0.04, 0.05, 0.12, 0x3f8a45, x, 0.54, z);
}
for (const x of [-4.4, 4.5]) {
  cylinder(world, 0.18, 0.14, 0.28, 0xc46a4a, x, 0.16, 1.8);
  sphere(world, 0.16, 0xe36b8a, x, 0.42, 1.8);
  sphere(world, 0.12, 0xf2c14e, x + 0.12, 0.4, 1.9);
}
for (const [x, z] of [[-5.2, -4.2], [5.2, -4.0], [-3.4, -5.0], [3.2, -5.1]]) {
  cylinder(world, 0.12, 0.16, 0.8, 0x5c4636, x, 0.4, z);
  sphere(world, 0.55, 0x2f6b45, x, 1.15, z);
}

const wireGroup = new THREE.Group();
world.add(wireGroup);

const labels = [];
function addLabel() {
  const node = document.createElement('div');
  node.className = 'scene-label';
  $('#labels').append(node);
  const label = { node, getPos: () => new THREE.Vector3(), visible: true };
  labels.push(label);
  return label;
}

function screenPoint(v) {
  const p = v.clone().project(camera);
  return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight };
}
function availableArea() {
  const portrait = innerWidth <= 960;
  const panel = $('#sidePanel').getBoundingClientRect();
  return {
    left: 6,
    right: portrait ? innerWidth - 6 : panel.left - 8,
    top: Math.max($('#status').getBoundingClientRect().bottom, $('#topbar').getBoundingClientRect().bottom) + 6,
    bottom: portrait ? panel.top - 6 : innerHeight - 8,
  };
}
function placeLabels() {
  const area = availableArea();
  const placed = [];
  const ordered = [...labels].sort((a, b) => (a.node.dataset.pin === 'visitor' ? -1 : 0) - (b.node.dataset.pin === 'visitor' ? -1 : 0));
  for (const label of ordered) {
    if (!label.visible) { label.node.style.visibility = 'hidden'; continue; }
    const w = label.node.offsetWidth || 40;
    const h = label.node.offsetHeight || 22;
    const a = screenPoint(label.getPos());
    let best = { x: a.x, y: a.y - h / 2 - 6, w, h };
    best.x = Math.min(Math.max(best.x, area.left + w / 2), area.right - w / 2);
    best.y = Math.min(Math.max(best.y, area.top + h / 2), area.bottom - h / 2);
    for (const o of placed) {
      if (Math.abs(best.x - o.x) < (best.w + o.w) / 2 + 4 && Math.abs(best.y - o.y) < (best.h + o.h) / 2 + 4) best.y = o.y - h - 6;
    }
    label.node.style.left = best.x + 'px';
    label.node.style.top = best.y + 'px';
    label.node.style.visibility = 'visible';
    placed.push(best);
  }
}
function applyCamera() {
  const portrait = innerWidth <= 960;
  const area = availableArea();
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  visitor.scale.setScalar(portrait ? 1.45 : 1.15);
  const dir = new THREE.Vector3(0, 0.42, 1).normalize();
  const pts = [];
  const push = (x, y, z) => pts.push(new THREE.Vector3(x, y, z));
  push(-4.6, 0, 2.4); push(4.6, 2.2, 1.4); push(-4.2, 3.2, -2.4); push(4.4, 3.4, -2.4);
  push(-1.5, 4.6, -2.2); push(3.2, 5.4, -5.6); push(-3.6, 0.2, 3.4); push(3.6, 0.2, 3.4);
  const target = new THREE.Vector3(0.1, portrait ? 1.1 : 1.3, 0.1);
  function setDist(d) {
    camera.clearViewOffset();
    camera.position.copy(target).addScaledVector(dir, d);
    camera.lookAt(target);
    camera.updateMatrixWorld(true);
  }
  function bounds() {
    const s = pts.map(screenPoint);
    return { left: Math.min(...s.map((p) => p.x)) - 8, right: Math.max(...s.map((p) => p.x)) + 8, top: Math.min(...s.map((p) => p.y)) - 16, bottom: Math.max(...s.map((p) => p.y)) + 12 };
  }
  let low = 2, high = 80;
  for (let i = 0; i < 26; i++) {
    const mid = (low + high) / 2;
    setDist(mid);
    const b = bounds();
    if (b.right - b.left <= area.right - area.left && b.bottom - b.top <= area.bottom - area.top) high = mid; else low = mid;
  }
  setDist(high * (portrait ? 0.78 : 1.0));
  const b = bounds();
  camera.setViewOffset(innerWidth, innerHeight, (b.left + b.right) / 2 - (area.left + area.right) / 2, (b.top + b.bottom) / 2 - (area.top + area.bottom) / 2, innerWidth, innerHeight);
  camera.updateMatrixWorld(true);
}
function resize() {
  if (!renderer) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, softwareGL ? 1 : 2));
  renderer.setSize(innerWidth, innerHeight, false);
  applyCamera();
}

const NAMES = {
  zh: {
    door: '大门打开', tile: '踩到地板', portrait: '看画像', window: '窗户响', closet: '衣柜动', clock: '午夜钟声',
    batsDone: '蝙蝠飞过铃铛', bellRang: '铃铛响起', ghostBumped: '幽灵撞到木桶',
    bats: '蝙蝠起飞', skeleton: '骷髅唱歌', confetti: '画像喷彩纸', cobweb: '蜘蛛网落下',
    owl: '猫头鹰报幕', ghost: '幽灵出来', pumpkin: '南瓜笑脸', bell: '撞响铃铛',
    visitor: '小游客',
  },
  en: {
    door: 'Door opens', tile: 'Step on tile', portrait: 'Look at portrait', window: 'Window knocks', closet: 'Closet shakes', clock: 'Midnight clock',
    batsDone: 'Bats pass the bell', bellRang: 'Bell rings', ghostBumped: 'Ghost bumps barrel',
    bats: 'Bats fly', skeleton: 'Skeleton sings', confetti: 'Portrait confetti', cobweb: 'Cobweb drops',
    owl: 'Owl announces', ghost: 'Ghost pops out', pumpkin: 'Pumpkin smiles', bell: 'Ring the bell',
    visitor: 'Visitor',
  },
};
const MISSIONS = {
  zh: [
    { kicker: '第 1 关', title: '给三个事件接上机关', prompt: '先点一个“当…”，再点一个“就…”。事件发生时，只执行接在它上面的动作。' },
    { kicker: '第 2 关', title: '事件可以不按顺序来', prompt: '今晚的事件没有固定先后。哪个事件先发生，就响应哪个。' },
    { kicker: '第 3 关', title: '接成一条事件链', prompt: '一开始只有大门打开。让一个机关完成后发出下一个事件。' },
  ],
  en: [
    { kicker: 'Level 1', title: 'Wire three events to surprises', prompt: 'Tap a when-event, then a then-action. An action runs only when its own event happens.' },
    { kicker: 'Level 2', title: 'Events can arrive out of order', prompt: 'Tonight the events have no fixed order. Whichever event happens, its action responds.' },
    { kicker: 'Level 3', title: 'Build one event chain', prompt: 'Only the door opens at first. Let each finished action send the next event.' },
  ],
};
const DEMO = {
  zh: [
    { title: '这是一座可爱鬼屋', what: '小游客会碰到门铃、地板和画像。这些是事件触发源。', how: '先看门口、地板和屋里的机关。下一步了解事件。' },
    { title: '事件和动作', what: '事件是“当某件事发生”。动作是“就去做一件事”。', how: '先点左边的事件，再点右边的机关，接上一根导线。' },
    { title: '绑定关系看得见', what: '接好的导线会画在场景里，连着触发源和被触发的对象。', how: '每个事件都要接一个机关。接错了可以重接。' },
    { title: '发生时才响应', what: '导线接好后，开门营业。事件发生时，对应的那条链路会亮起来。', how: '看亮起来的导线，确认是哪个事件叫醒了哪个机关。' },
    { title: '事件可以连成链', what: '一个动作完成后，可以发出下一个事件，后面的机关接着响应。', how: '第三关把机关接成一条链。看完就可以开始玩。' },
  ],
  en: [
    { title: 'This is a friendly haunted house', what: 'A little visitor meets the doorbell, the floor tile, and the portrait. These are event sources.', how: 'Look at the door, the floor, and the surprises inside. Next, learn what an event is.' },
    { title: 'Events and actions', what: 'An event is “when something happens.” An action is “then do something.”', how: 'Tap an event, then an action, to connect a wire.' },
    { title: 'The binding is visible', what: 'A connected wire is drawn in the scene between the source and the object it triggers.', how: 'Wire every event. If a wire is wrong, connect it again.' },
    { title: 'Respond only when it happens', what: 'After wiring, open the house. When an event happens, that link lights up.', how: 'Watch the lit wire to see which event woke which surprise.' },
    { title: 'Events can form a chain', what: 'A finished action can send the next event, and the next surprise responds.', how: 'In level 3, wire the surprises into one chain. Then start playing.' },
  ],
};

function freshState() {
  return { level: 0, unlocked: 0, completed: [], connections: {}, selected: null, solved: false, feedback: '', activeEvent: '', activeAction: '', fired: [] };
}
let state = freshState();
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
  if (saved) {
    state.level = Math.min(2, Math.max(0, saved.level || 0));
    state.unlocked = Math.min(2, Math.max(0, saved.unlocked || 0));
    state.completed = Array.isArray(saved.completed) ? saved.completed.filter((n) => n >= 0 && n < 3) : [];
    state.solved = state.completed.includes(state.level);
  }
} catch {}
function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ level: state.level, unlocked: state.unlocked, completed: state.completed })); } catch {}
  if (state.completed.length === 3) {
    try { localStorage.setItem('kidslab.progress.haunted-events', JSON.stringify({ status: 'completed' })); } catch {}
    window.cool?.complete?.();
  }
}
function setFeedback(text) { state.feedback = text; $('#status').textContent = text; }
function level() { return LEVELS[state.level]; }

let running = false;
let demo = { active: false, step: 0, snapshot: null };

function button(text, attrs, cls = 'secondary') {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = cls;
  b.textContent = text;
  Object.entries(attrs || {}).forEach(([k, v]) => b.setAttribute(k, v));
  return b;
}

function drawWires() {
  while (wireGroup.children.length) {
    const child = wireGroup.children[0];
    wireGroup.remove(child);
    child.geometry?.dispose?.();
  }
  for (const [trigger, action] of Object.entries(state.connections)) {
    const a = anchors[trigger];
    const b = anchors[action];
    if (!a || !b) continue;
    const mid = a.clone().lerp(b, 0.5);
    mid.y += 0.7;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const hot = state.activeEvent === trigger || state.fired.some((f) => f.event === trigger);
    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 24, hot ? 0.045 : 0.028, 6, false),
      mat(hot ? 0xffd15a : 0x8fd18a, { emissive: hot ? 0xffb000 : 0x2f8f55, emissiveIntensity: hot ? 0.9 : 0.25 }),
    );
    wireGroup.add(mesh);
  }
}

function renderPanel() {
  const actions = $('#actions');
  const choices = $('#choiceList');
  const orders = $('#orderList');
  actions.innerHTML = '';
  choices.innerHTML = '';
  orders.innerHTML = '';
  const open = button(zh() ? '开门营业' : 'Open the house', { id: 'openBtn' }, 'action');
  open.disabled = running;
  open.addEventListener('click', startShow);
  const reset = button(zh() ? '重新开始' : 'Restart', { id: 'resetBtn' });
  reset.addEventListener('click', () => resetLevel());
  const next = button(zh() ? '下一间鬼屋' : 'Next room', { id: 'nextBtn' }, 'action');
  next.hidden = !(state.solved && state.level < 2);
  next.addEventListener('click', goNext);
  actions.append(open, reset, next);

  const when = document.createElement('p');
  when.className = 'pool-title';
  when.textContent = zh() ? '当…发生' : 'When…';
  choices.append(when);
  level().triggers.forEach((id) => {
    const b = button(NAMES[lang][id], { 'data-trigger': id });
    if (state.selected === id) b.classList.add('is-selected');
    b.addEventListener('click', () => {
      if (running || demo.active) return;
      state.selected = id;
      setFeedback(zh() ? '选中了事件“' + NAMES.zh[id] + '”。下一步点一个机关。' : 'Selected an event. Next, tap an action.');
      render();
    });
    choices.append(b);
  });
  const then = document.createElement('p');
  then.className = 'pool-title';
  then.textContent = zh() ? '就…启动' : 'Then…';
  orders.append(then);
  level().actions.forEach((id) => {
    const b = button(NAMES[lang][id], { 'data-action': id });
    b.addEventListener('click', () => {
      if (running || demo.active) return;
      if (!state.selected) {
        setFeedback(zh() ? '先点一个事件，再点机关。' : 'Choose an event first, then an action.');
        render();
        return;
      }
      state.connections = connect(state.connections, state.selected, id);
      setFeedback(zh() ? '接好了一根导线。下一步继续接线，或开门营业。' : 'Wire connected. Next, wire the others or open the house.');
      state.selected = null;
      sound.tone(520, 0.08);
      render();
    });
    orders.append(b);
  });
}

function renderNav() {
  const nav = $('#missionNav');
  nav.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const b = button(String(i + 1), { 'data-level': String(i) }, 'mission-btn');
    if (i === state.level) b.classList.add('is-current');
    if (state.completed.includes(i)) b.classList.add('is-done');
    b.disabled = i > state.unlocked;
    b.addEventListener('click', () => {
      if (running || demo.active || i > state.unlocked) return;
      state.level = i;
      resetLevel(true);
    });
    nav.append(b);
  }
}

const labelMap = {};
['door', 'tile', 'portrait', 'window', 'closet', 'clock', 'bats', 'skeleton', 'confetti', 'cobweb', 'owl', 'ghost', 'pumpkin', 'bell', 'visitor'].forEach((id) => {
  labelMap[id] = addLabel();
  if (id === 'visitor') labelMap[id].node.dataset.pin = 'visitor';
});

function syncVisibility() {
  const lv = level();
  const shown = new Set([...lv.triggers, ...lv.actions, 'visitor']);
  const objects = { bats, skeleton, confetti, cobweb: web, owl, ghost, pumpkin, bell, closet, visitor };
  for (const [id, obj] of Object.entries(objects)) obj.visible = shown.has(id) || (id === 'bats' && shown.has('batsDone'));
  doorbell.visible = shown.has('door');
  tile.visible = shown.has('tile');
  portrait.visible = shown.has('portrait');
  clock.visible = shown.has('clock');
}

function render() {
  const m = MISSIONS[lang][state.level];
  $('#missionKicker').textContent = m.kicker;
  $('#missionTitle').textContent = m.title;
  $('#missionPrompt').textContent = m.prompt;
  $('#status').textContent = state.feedback || (zh() ? '先点一个事件，再点一个机关，把它们接起来。' : 'Tap an event, then an action, to connect them.');
  const wired = level().triggers.filter((id) => state.connections[id]).length;
  $('#readA').textContent = wired + ' / ' + level().triggers.length;
  $('#readB').textContent = state.activeEvent ? NAMES[lang][state.activeEvent] : '—';
  $('#readC').textContent = state.activeAction ? NAMES[lang][state.activeAction] : '—';
  $('#soundBtn').textContent = sound.muted ? '🔇' : '🔊';
  $('#finale').hidden = !(state.completed.includes(2) && state.level === 2 && state.solved && !demo.active);
  $('#finalTitle').textContent = zh() ? '多米诺鬼屋大成功！' : 'The event chain worked!';
  $('#finalText').textContent = zh() ? '事件发生时，绑定的动作才会执行。一个动作还可以发出下一个事件。' : 'An action runs when its event happens. An action can also send the next event.';
  renderPanel();
  renderNav();
  syncVisibility();
  drawWires();
  const lv = level();
  Object.entries(labelMap).forEach(([id, label]) => {
    const isVisitor = id === 'visitor';
    label.visible = isVisitor || lv.triggers.includes(id) || lv.actions.includes(id);
    label.node.textContent = NAMES[lang][id];
    const anchor = isVisitor ? visitor.position.clone().add(new THREE.Vector3(0.35, 1.35 * visitor.scale.y, 0.35)) : (anchors[id] || new THREE.Vector3());
    label.getPos = () => anchor.clone().add(new THREE.Vector3(0, id === 'visitor' ? 0.05 : 0.15, 0));
  });
  placeLabels();
}

function resetLevel(keep) {
  if (running) return;
  state.connections = {};
  state.selected = null;
  state.solved = state.completed.includes(state.level);
  state.activeEvent = '';
  state.activeAction = '';
  state.fired = [];
  if (keep !== true) setFeedback(zh() ? '这一间重新开始。下一步先点一个事件。' : 'Room reset. Next, tap an event.');
  else setFeedback(zh() ? '进入这一间。下一步先点一个事件，再点机关。' : 'Room ready. Next, tap an event, then an action.');
  render();
}
function goNext() {
  if (!state.solved || state.level >= 2) return;
  state.level += 1;
  state.unlocked = Math.max(state.unlocked, state.level);
  resetLevel(true);
  saveState();
}

function wait(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

async function startShow() {
  if (running || demo.active) return;
  const checked = checkWiring(level(), state.connections);
  if (!checked.ok && checked.reason === 'incomplete') {
    setFeedback(zh() ? '还有事件没接导线。下一步把每个事件都接上机关。' : 'Some events have no wire yet. Next, connect every event.');
    render();
    return;
  }
  if (!checked.ok) {
    setFeedback(zh() ? '有机关接错了。下一步改一根导线，再开门营业。' : 'A surprise is wired to the wrong event. Next, change one wire and try again.');
    sound.tone(180, 0.12);
    render();
    return;
  }
  const result = runShow(level(), state.connections);
  running = true;
  render();
  for (const step of result.fired) {
    state.activeEvent = step.event;
    state.activeAction = step.action;
    state.fired = result.fired.slice(0, result.fired.indexOf(step) + 1);
    setFeedback(zh() ? '事件发生：' + NAMES.zh[step.event] + '。机关响应：' + NAMES.zh[step.action] + '。' : 'Event: ' + NAMES.en[step.event] + '. Response: ' + NAMES.en[step.action] + '.');
    sound.tone(640, 0.1);
    render();
    await wait(900);
  }
  state.solved = true;
  if (!state.completed.includes(state.level)) state.completed.push(state.level);
  state.unlocked = Math.max(state.unlocked, Math.min(2, state.level + 1));
  const done = [
    zh() ? '三个事件各自叫醒了接在它上面的机关。下一步进入下一间。' : 'Each event woke the action wired to it. Next, go to the next room.',
    zh() ? '事件没有固定先后，谁先发生就响应谁。下一步进入下一间。' : 'Events have no fixed order. Whichever happens is answered. Next room.',
    zh() ? '大门只启动第一步，后面的机关又发出新事件，整条链跑完了。' : 'The door started the chain, and each action sent the next event.',
  ];
  setFeedback(done[state.level]);
  saveState();
  running = false;
  render();
}

function startDemo() {
  if (running) return;
  demo.active = true;
  demo.snapshot = JSON.parse(JSON.stringify(state));
  $('#demoCard').hidden = false;
  applyDemoStep(0);
}
function stopDemo() {
  demo.active = false;
  $('#demoCard').hidden = true;
  if (demo.snapshot) state = demo.snapshot;
  demo.snapshot = null;
  render();
}
function applyDemoStep(i) {
  demo.step = i;
  const step = DEMO[lang][i];
  $('#demoBadge').textContent = (i + 1) + ' / 5';
  $('#demoTitle').textContent = step.title;
  $('#demoWhat').textContent = step.what;
  $('#demoHow').textContent = step.how;
  $('#demoPrevBtn').disabled = i === 0;
  $('#demoNextBtn').textContent = i === 4 ? (zh() ? '开始玩 ✓' : 'Start playing ✓') : (zh() ? '下一步 →' : 'Next →');
  document.querySelectorAll('#demoProgress .demo-seg').forEach((seg, n) => seg.classList.toggle('is-on', n <= i));
  state.connections = {};
  state.activeEvent = '';
  state.activeAction = '';
  state.fired = [];
  if (i >= 2) {
    state.connections = { door: 'cobweb' };
  }
  if (i >= 3) {
    state.activeEvent = 'door';
    state.fired = [{ event: 'door', action: 'cobweb' }];
  }
  render();
}

$('#playAgainBtn').addEventListener('click', () => {
  state = freshState();
  saveState();
  render();
});
$('#demoBtn').addEventListener('click', () => demo.active ? stopDemo() : startDemo());
$('#demoCloseBtn').addEventListener('click', stopDemo);
$('#demoPrevBtn').addEventListener('click', () => { if (demo.step > 0) applyDemoStep(demo.step - 1); });
$('#demoNextBtn').addEventListener('click', () => { if (demo.step >= 4) stopDemo(); else applyDemoStep(demo.step + 1); });
$('#soundBtn').addEventListener('click', () => {
  sound.muted = !sound.muted;
  try { localStorage.setItem(SOUND_KEY, sound.muted ? '1' : '0'); } catch {}
  render();
});
$('#langBtn').addEventListener('click', () => window.cool.preferences.toggleLang());
$('#themeBtn').addEventListener('click', () => window.cool.preferences.toggleTheme());
window.cool.bindI18n({
  zh: { doc: '惊喜鬼屋 · KidsLab', back: '返回平台', title: '惊喜鬼屋', guidedDemo: '完整演示' },
  en: { doc: 'Surprise Haunted House · KidsLab', back: 'Back to platform', title: 'Surprise Haunted House', guidedDemo: 'Full demo' },
}, {
  onChange({ lang: nextLang, theme }) {
    lang = nextLang === 'en' ? 'en' : 'zh';
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    $('#langBtn').textContent = lang === 'zh' ? 'EN' : '中';
    $('#themeBtn').textContent = theme === 'light' ? '🌙' : '☀️';
    if (demo.active) applyDemoStep(demo.step);
    render();
  },
});
state.feedback = zh() ? '先点一个事件，再点一个机关，把它们接起来。' : 'Tap an event, then an action, to connect them.';
resize();
render();
function frame() {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  renderer.render(scene, camera);
  placeLabels();
}
window.addEventListener('resize', resize);
requestAnimationFrame(frame);
