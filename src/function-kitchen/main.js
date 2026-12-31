import * as THREE from 'three';
import { STEPS, STEP_POOL, ORDERS, checkSequence, chooseStrategy, makeCake, callMatches } from './model.mjs';

const $ = (s) => document.querySelector(s);
const STORAGE_KEY = 'kidslab.function-kitchen';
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
    gain.gain.exponentialRampToValueAtTime(0.04, now + 0.01);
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
scene.background = new THREE.Color(0xf3d7b0);
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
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
scene.add(new THREE.HemisphereLight(0xfff4e4, 0x8a6238, 1.05));
const key = new THREE.DirectionalLight(0xfff1d0, 1.1);
key.position.set(-2, 8, 5);
scene.add(key);
const lamp = new THREE.PointLight(0xffe0a8, 1.2, 16);
lamp.position.set(0, 4.6, 1.4);
scene.add(lamp);

function tileTexture(a, b, cells, repeatX, repeatY) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const n = cells;
  const s = 128 / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    ctx.fillStyle = (x + y) % 2 ? a : b;
    ctx.fillRect(x * s, y * s, s, s);
    ctx.strokeStyle = 'rgba(90,70,50,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x * s, y * s, s, s);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const floor = new THREE.Mesh(new THREE.PlaneGeometry(28, 22), mat(0xffffff, { roughness: 0.82, map: tileTexture('#f3efe6', '#c46a4a', 2, 10, 8) }));
floor.rotation.x = -Math.PI / 2;
world.add(floor);
box(world, 24, 6.2, 0.25, 0xf7efe2, 0, 3.1, -5.6);
// tiled wainscot
const wainscot = new THREE.Mesh(new THREE.PlaneGeometry(24, 1.7), mat(0xffffff, { roughness: 0.7, map: tileTexture('#f7f1e4', '#7ea0b5', 4, 12, 2) }));
wainscot.position.set(0, 0.95, -5.45);
world.add(wainscot);
box(world, 24, 0.12, 0.18, 0x8d5a34, 0, 1.84, -5.42);
// window
box(world, 2.2, 1.5, 0.08, 0x8d5a34, -0.1, 3.35, -5.42);
box(world, 1.9, 1.22, 0.06, 0x9fd0ea, -0.1, 3.35, -5.36, { emissive: 0x7eb7d6, emissiveIntensity: 0.25 });
box(world, 0.06, 1.22, 0.05, 0xf7efe2, -0.1, 3.35, -5.32);
box(world, 1.9, 0.06, 0.05, 0xf7efe2, -0.1, 3.35, -5.32);
// hanging pots
cylinder(world, 0.03, 0.03, 3.2, 0x5c4636, 3.3, 4.15, -5.15).rotation.z = Math.PI / 2;
for (const [x, color] of [[2.3, 0xb8734a], [3.2, 0x8d99a6], [4.1, 0xc9843a]]) {
  cylinder(world, 0.015, 0.015, 0.28, 0x5c4636, x, 3.95, -5.05);
  cylinder(world, 0.22, 0.18, 0.16, color, x, 3.72, -5.05, 16, { metalness: 0.35, roughness: 0.35 });
  cylinder(world, 0.24, 0.24, 0.04, 0x5c4636, x, 3.82, -5.05);
}
// shelves and jars on the left
for (const x of [-4.2, -3.0]) {
  box(world, 0.9, 0.08, 0.4, 0xb5793e, x, 2.35, -5.2);
  cylinder(world, 0.16, 0.18, 0.42, 0xf2d38a, x - 0.18, 2.61, -5.15);
  cylinder(world, 0.14, 0.16, 0.34, 0xe28aa0, x + 0.2, 2.57, -5.15);
}
// hanging lamps
for (const x of [-1.6, 1.6]) {
  cylinder(world, 0.03, 0.03, 0.8, 0x6b4a32, x, 4.5, -1.4);
  cylinder(world, 0.28, 0.18, 0.22, 0xf0c36a, x, 4.0, -1.4, 16, { emissive: 0xffc857, emissiveIntensity: 0.55 });
}
// counters
box(world, 2.2, 0.7, 1.1, 0xc9844a, -2.5, 0.35, 0.2);
box(world, 2.3, 0.08, 1.2, 0xf7f1e6, -2.5, 0.74, 0.2);
box(world, 2.4, 0.7, 1.1, 0xc9844a, 2.5, 0.35, 0.2);
box(world, 2.5, 0.08, 1.2, 0xf7f1e6, 2.5, 0.74, 0.2);
// oven with glowing glass door
box(world, 1.3, 1.3, 1.0, 0x5e6c78, 0.1, 0.65, -1.5);
box(world, 0.92, 0.68, 0.06, 0x2a3036, 0.1, 0.68, -0.98);
box(world, 0.72, 0.48, 0.04, 0xff9a3c, 0.1, 0.68, -0.93, { emissive: 0xff7a22, emissiveIntensity: 0.95, roughness: 0.2 });
box(world, 0.18, 0.05, 0.05, 0xd9dee6, 0.42, 0.98, -0.9);
box(world, 1.34, 0.08, 1.04, 0x3e4850, 0.1, 1.32, -1.5);
// mixer
cylinder(world, 0.32, 0.36, 0.28, 0xd0d5dc, -2.5, 0.92, -0.15);
cylinder(world, 0.08, 0.08, 0.5, 0x8d99a6, -2.5, 1.28, -0.22);
box(world, 0.42, 0.16, 0.28, 0xc4493a, -2.5, 1.55, -0.22);
// foreground: prep counter edge, fridge, spice rack, stools
box(world, 3.4, 0.72, 0.7, 0xb56b3c, -0.2, 0.36, 3.55);
box(world, 3.6, 0.08, 0.82, 0xf4ead8, -0.2, 0.76, 3.55);
box(world, 0.9, 1.7, 0.7, 0xe7eef2, -3.5, 0.85, 3.15);
box(world, 0.78, 0.7, 0.06, 0xd5e2ea, -3.5, 1.2, 3.52);
box(world, 0.78, 0.55, 0.06, 0xd5e2ea, -3.5, 0.42, 3.52);
box(world, 0.06, 0.28, 0.05, 0x8d99a6, -3.18, 1.15, 3.56);
box(world, 0.06, 0.22, 0.05, 0x8d99a6, -3.18, 0.42, 3.56);
box(world, 0.7, 1.15, 0.28, 0x8d5a34, 3.35, 0.7, 3.35);
for (const y of [0.42, 0.78, 1.12]) {
  box(world, 0.62, 0.05, 0.26, 0xc9a36a, 3.35, y, 3.48);
  cylinder(world, 0.07, 0.08, 0.18, 0xd64545, 3.18, y + 0.12, 3.5, 10);
  cylinder(world, 0.07, 0.08, 0.16, 0xf2c14e, 3.35, y + 0.11, 3.5, 10);
  cylinder(world, 0.07, 0.08, 0.2, 0x6b8f3a, 3.52, y + 0.13, 3.5, 10);
}
for (const x of [1.7, 2.45]) {
  cylinder(world, 0.22, 0.24, 0.08, 0xc4493a, x, 0.62, 3.15);
  cylinder(world, 0.05, 0.06, 0.58, 0x6b4a32, x, 0.3, 3.15);
  cylinder(world, 0.16, 0.18, 0.05, 0x5c4636, x, 0.04, 3.15);
}

function chef() {
  const g = new THREE.Group();
  for (const x of [-0.12, 0.12]) {
    cylinder(g, 0.08, 0.09, 0.42, 0x3d4a62, x, 0.24, 0);
    box(g, 0.16, 0.08, 0.24, 0x3a2a22, x, 0.04, 0.04);
  }
  cylinder(g, 0.26, 0.3, 0.62, 0xf7f4ee, 0, 0.74, 0);
  box(g, 0.46, 0.5, 0.08, 0xf2f2f2, 0, 0.7, 0.2);
  box(g, 0.12, 0.28, 0.04, 0xe7e1d6, 0, 0.78, 0.25);
  const armL = cylinder(g, 0.06, 0.07, 0.42, 0xf7f4ee, -0.32, 0.78, 0.04);
  armL.rotation.z = 0.5;
  const armR = new THREE.Group();
  armR.position.set(0.3, 0.98, 0.04);
  cylinder(armR, 0.06, 0.07, 0.4, 0xf7f4ee, 0, -0.18, 0);
  cylinder(armR, 0.025, 0.025, 0.42, 0xc9a36a, 0.02, -0.42, 0.08);
  sphere(armR, 0.08, 0xd0d5dc, 0.02, -0.64, 0.08);
  g.add(armR);
  sphere(g, 0.22, 0xf1c7a4, 0, 1.22, 0);
  sphere(g, 0.035, 0x1d1a22, -0.07, 1.25, 0.18);
  sphere(g, 0.035, 0x1d1a22, 0.07, 1.25, 0.18);
  box(g, 0.08, 0.02, 0.02, 0xa24b45, 0, 1.14, 0.2);
  cylinder(g, 0.24, 0.26, 0.16, 0xffffff, 0, 1.42, 0);
  sphere(g, 0.22, 0xffffff, 0, 1.58, 0);
  g.userData.arm = armR;
  world.add(g);
  return g;
}
const chefMesh = chef();
chefMesh.position.set(0.15, 0, 0.55);

function cakeMesh(flavor, size) {
  const g = new THREE.Group();
  const cake = makeCake(flavor, size);
  const color = cake.ok ? cake.color : 0xf2d38a;
  const h = cake.ok ? cake.height : 0.7;
  if (size === 'tall') {
    cylinder(g, 0.34, 0.36, 0.42, 0xf6e2b8, 0, 0.21, 0);
    cylinder(g, 0.36, 0.36, 0.1, color, 0, 0.46, 0);
    cylinder(g, 0.26, 0.28, 0.36, 0xf6e2b8, 0, 0.68, 0);
    cylinder(g, 0.28, 0.28, 0.1, color, 0, 0.9, 0);
    sphere(g, 0.09, 0xe23b4a, 0, 1.04, 0);
  } else {
    cylinder(g, 0.28, 0.2, 0.32, 0xc9844a, 0, 0.16, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      box(g, 0.035, 0.3, 0.04, 0xa86b38, Math.cos(a) * 0.25, 0.16, Math.sin(a) * 0.25);
    }
    const frost = sphere(g, 0.3, color, 0, 0.4, 0);
    frost.scale.set(1, 0.72, 1);
    sphere(g, 0.16, color, 0, 0.58, 0);
    sphere(g, 0.07, 0xe23b4a, 0, 0.74, 0);
  }
  void h;
  return g;
}
const outputSlot = new THREE.Group();
outputSlot.position.set(2.5, 0.88, 0.28);
world.add(outputSlot);
const inputSlot = new THREE.Group();
inputSlot.position.set(-2.5, 0.8, 0.35);
world.add(inputSlot);
function egg() {
  const g = new THREE.Group();
  const shell = sphere(g, 0.13, 0xfff6e4, 0, 0.16, 0);
  shell.scale.set(0.82, 1.15, 0.82);
  return g;
}
function flourBag() {
  const g = new THREE.Group();
  box(g, 0.34, 0.42, 0.2, 0xf4efe2, 0, 0.22, 0);
  box(g, 0.36, 0.08, 0.22, 0xe7d3a1, 0, 0.4, 0);
  box(g, 0.2, 0.12, 0.02, 0xc9843a, 0, 0.22, 0.11);
  return g;
}
function strawberry() {
  const g = new THREE.Group();
  const body = sphere(g, 0.14, 0xe23b4a, 0, 0.14, 0);
  body.scale.set(0.9, 1.15, 0.9);
  coneLeaf(g);
  return g;
}
function coneLeaf(g) {
  const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.08, 6), mat(0x3f8a45));
  leaf.position.set(0, 0.3, 0);
  leaf.rotation.x = Math.PI;
  g.add(leaf);
}
const eggs = new THREE.Group();
const e1 = egg(); e1.position.x = -0.12;
const e2 = egg(); e2.position.set(0.12, 0, 0.06);
const bowl = cylinder(eggs, 0.28, 0.22, 0.1, 0xf7f1e6, 0, 0.05, 0);
void bowl;
eggs.add(e1, e2);
eggs.position.x = -0.55;
inputSlot.add(eggs);
const flour = flourBag();
flour.position.x = 0.05;
inputSlot.add(flour);
const berry = strawberry();
berry.position.x = 0.58;
inputSlot.add(berry);
const plate = cylinder(world, 0.55, 0.58, 0.06, 0xf4f7fb, 2.5, 0.84, 0.28);
cylinder(world, 0.58, 0.6, 0.025, 0x6d8eaa, 2.5, 0.81, 0.28);
void plate;

const labels = [];
function addLabel() {
  const node = document.createElement('div');
  node.className = 'scene-label';
  $('#labels').append(node);
  const label = { node, getPos: () => new THREE.Vector3(), visible: true };
  labels.push(label);
  return label;
}
const chefLabel = addLabel();
const inputLabel = addLabel();
const machineLabel = addLabel();
const outputLabel = addLabel();
const signLabel = addLabel();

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
  for (const label of labels) {
    if (!label.visible) { label.node.style.visibility = 'hidden'; continue; }
    const w = label.node.offsetWidth || 40;
    const h = label.node.offsetHeight || 22;
    const a = screenPoint(label.getPos());
    let best = { x: a.x, y: a.y - h / 2 - 8, w, h };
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
  chefMesh.position.set(portrait ? 0.1 : 0.2, 0, portrait ? 0.7 : 0.55);
  chefMesh.scale.setScalar(portrait ? 1.7 : 1);
  const dir = new THREE.Vector3(0, 0.42, 1).normalize();
  const pts = [];
  const push = (x, y, z) => pts.push(new THREE.Vector3(x, y, z));
  push(-4.2, 0, 2.2); push(4.2, 2.2, 1.2); push(-3.8, 2.8, -4.8); push(3.8, 2.8, -4.8);
  push(-1.6, 4.6, -1.4); push(1.6, 4.6, -1.4); push(-3, 0.2, 4.4); push(3, 0.2, 4.4);
  const target = new THREE.Vector3(0, portrait ? 0.8 : 1.1, 0.2);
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
  let low = 2, high = 70;
  for (let i = 0; i < 26; i++) {
    const mid = (low + high) / 2;
    setDist(mid);
    const b = bounds();
    if (b.right - b.left <= area.right - area.left && b.bottom - b.top <= area.bottom - area.top) high = mid; else low = mid;
  }
  setDist(high * (portrait ? 0.80 : 1.02));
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

const STEP_NAMES = {
  zh: { whisk: '打发蛋糊', flavor: '拌入口味', bake: '放进烤箱', frost: '先挤奶油' },
  en: { whisk: 'Whisk batter', flavor: 'Mix in flavor', bake: 'Put in oven', frost: 'Frost first' },
};
const FLAVOR = { zh: { strawberry: '草莓', chocolate: '巧克力', vanilla: '香草' }, en: { strawberry: 'Strawberry', chocolate: 'Chocolate', vanilla: 'Vanilla' } };
const SIZE = { zh: { mini: '迷你', tall: '高杯' }, en: { mini: 'Mini', tall: 'Tall' } };
const MISSIONS = {
  zh: [
    { kicker: '第 1 关', title: '按顺序做一只纸杯蛋糕', prompt: '食材是输入。步骤的先后会影响结果，排出顺序后再开始制作。' },
    { kicker: '第 2 关', title: '把重复步骤收进配方函数', prompt: '六张订单不必抄十八步。定义一次配方，再反复调用。' },
    { kicker: '第 3 关', title: '换参数，成品跟着变', prompt: '同一张配方，传入不同口味和大小，输出不同的蛋糕。' },
  ],
  en: [
    { kicker: 'Level 1', title: 'Build one cupcake in order', prompt: 'Ingredients are the input. The order of the steps matters. Arrange them, then start cooking.' },
    { kicker: 'Level 2', title: 'Package repeated steps as a recipe', prompt: 'Six orders do not need eighteen copied steps. Define the recipe once and call it again.' },
    { kicker: 'Level 3', title: 'Change the parameters, change the output', prompt: 'The same recipe makes a different cake when flavor and size change.' },
  ],
};

function freshState() {
  return {
    level: 0, unlocked: 0, completed: [],
    sequence: [], strategy: '', flavor: '', size: '', served: 0,
    output: null, solved: false, feedback: '',
  };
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
    try { localStorage.setItem('kidslab.progress.function-kitchen', JSON.stringify({ status: 'completed' })); } catch {}
    window.cool?.complete?.();
  }
}
function setFeedback(text) { state.feedback = text; $('#status').textContent = text; }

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
function clearOutput() {
  while (outputSlot.children.length) outputSlot.remove(outputSlot.children[0]);
}
function showCake(flavor, size) {
  clearOutput();
  outputSlot.add(cakeMesh(flavor, size));
  state.output = { flavor, size };
}

function renderPanel() {
  const actions = $('#actions');
  const choices = $('#choiceList');
  const orders = $('#orderList');
  actions.innerHTML = '';
  choices.innerHTML = '';
  orders.innerHTML = '';
  const run = button(zh() ? '开始制作' : 'Start cooking', { id: 'runBtn' }, 'action');
  run.disabled = running;
  run.addEventListener('click', runKitchen);
  const undo = button(zh() ? '撤回一步' : 'Undo', { id: 'undoBtn' });
  undo.addEventListener('click', () => {
    if (running || demo.active) return;
    state.sequence.pop();
    setFeedback(zh() ? '撤回了一步。下一步重新排顺序。' : 'Undid one step. Next, arrange the order again.');
    render();
  });
  const reset = button(zh() ? '重新开始' : 'Restart', { id: 'resetBtn' });
  reset.addEventListener('click', () => resetLevel());
  const next = button(zh() ? '下一班' : 'Next shift', { id: 'nextBtn' }, 'action');
  next.hidden = !(state.solved && state.level < 2);
  next.addEventListener('click', goNext);
  actions.append(run, undo, reset, next);

  if (state.level === 0) {
    STEP_POOL.forEach((id) => {
      const b = button(STEP_NAMES[lang][id], { 'data-step': id });
      b.addEventListener('click', () => {
        if (running || demo.active) return;
        if (state.sequence.length >= 3) {
          setFeedback(zh() ? '已经有三步了。下一步开始制作，或先撤回。' : 'Three steps are already chosen. Next, cook, or undo.');
          render();
          return;
        }
        state.sequence.push(id);
        setFeedback(zh() ? '加入了「' + STEP_NAMES.zh[id] + '」。下一步继续排步骤，或开始制作。' : 'Added a step. Next, continue or start cooking.');
        render();
      });
      choices.append(b);
    });
    state.sequence.forEach((id, i) => {
      const b = button((i + 1) + '. ' + STEP_NAMES[lang][id], {}, 'packet-chip');
      orders.append(b);
    });
  } else if (state.level === 1) {
    const manual = button(zh() ? '逐份抄写步骤' : 'Copy steps by hand', { 'data-strategy': 'manual' });
    const recipe = button(zh() ? '封装成配方函数' : 'Package a recipe function', { 'data-strategy': 'recipe' });
    if (state.strategy === 'manual') manual.classList.add('is-selected');
    if (state.strategy === 'recipe') recipe.classList.add('is-selected');
    manual.addEventListener('click', () => { if (running || demo.active) return; state.strategy = 'manual'; setFeedback(zh() ? '选择了逐份抄写。下一步开始制作，看看六张订单会怎样。' : 'Copying selected. Next, cook and see what six orders do.'); render(); });
    recipe.addEventListener('click', () => { if (running || demo.active) return; state.strategy = 'recipe'; setFeedback(zh() ? '选择了配方函数。下一步开始制作，让同一组步骤被反复调用。' : 'Recipe selected. Next, cook so the same steps can be called again.'); render(); });
    choices.append(manual, recipe);
    if (state.strategy === 'recipe') {
      const card = document.createElement('p');
      card.className = 'recipe-card';
      card.textContent = zh() ? '做蛋糕(口味, 大小)：打发蛋糊 → 拌入口味 → 按大小烘烤' : 'makeCake(flavor, size): whisk → mix flavor → bake by size';
      orders.append(card);
    }
  } else {
    ['chocolate', 'vanilla', 'strawberry'].forEach((id) => {
      const b = button(FLAVOR[lang][id], { 'data-flavor': id });
      if (state.flavor === id) b.classList.add('is-selected');
      b.addEventListener('click', () => { if (running || demo.active) return; state.flavor = id; setFeedback(zh() ? '口味参数选好了。下一步再选大小，然后调用配方。' : 'Flavor chosen. Next, choose a size and call the recipe.'); render(); });
      choices.append(b);
    });
    ['tall', 'mini'].forEach((id) => {
      const b = button(SIZE[lang][id], { 'data-size': id });
      if (state.size === id) b.classList.add('is-selected');
      b.addEventListener('click', () => { if (running || demo.active) return; state.size = id; setFeedback(zh() ? '大小参数选好了。下一步开始制作。' : 'Size chosen. Next, start cooking.'); render(); });
      choices.append(b);
    });
    ORDERS.forEach((order, i) => {
      const b = button('#' + (i + 1) + ' ' + FLAVOR[lang][order.flavor] + ' · ' + SIZE[lang][order.size], {}, 'packet-chip');
      if (i < state.served) b.classList.add('is-selected');
      orders.append(b);
    });
    const preview = document.createElement('p');
    preview.id = 'callPreview';
    preview.textContent = 'makeCake(' + (state.flavor ? FLAVOR[lang][state.flavor] : (zh() ? '口味 ?' : 'flavor ?')) + ', ' + (state.size ? SIZE[lang][state.size] : (zh() ? '大小 ?' : 'size ?')) + ')';
    orders.append(preview);
  }
}
function renderNav() {
  const nav = $('#missionNav');
  nav.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const b = button(String(i + 1), {}, 'mission-btn');
    if (i === state.level) b.classList.add('current');
    if (state.completed.includes(i)) b.classList.add('done');
    b.disabled = i > state.unlocked;
    b.addEventListener('click', () => {
      if (running || demo.active || i > state.unlocked) return;
      state.level = i;
      resetLevel(true);
    });
    nav.append(b);
  }
}
function render() {
  const m = MISSIONS[lang][state.level];
  $('#missionKicker').textContent = m.kicker;
  $('#missionTitle').textContent = m.title;
  $('#missionPrompt').textContent = m.prompt;
  $('#status').textContent = state.feedback || (zh() ? '先按顺序做一份甜点。下一步点步骤卡。' : 'Make one dessert in order. Next, tap the step cards.');
  $('#inputNow').textContent = state.level === 2 && state.flavor ? FLAVOR[lang][state.flavor] : (zh() ? '食材' : 'ingredients');
  $('#processNow').textContent = state.level === 0 ? (state.sequence.map((id) => STEP_NAMES[lang][id]).join(' → ') || '—') : (zh() ? '配方函数' : 'recipe');
  $('#outputNow').textContent = state.output ? (FLAVOR[lang][state.output.flavor] + ' · ' + SIZE[lang][state.output.size]) : '—';
  $('#soundBtn').textContent = sound.muted ? '🔇' : '🔊';
  $('#finale').hidden = !(state.completed.includes(2) && state.solved && state.level === 2 && !demo.active);
  renderPanel();
  renderNav();
  chefLabel.node.textContent = zh() ? '厨师' : 'Chef';
  chefLabel.getPos = () => chefMesh.position.clone().add(new THREE.Vector3(0, chefMesh.scale.y > 1 ? 2.0 * chefMesh.scale.y : 2.15, 0.2));
  inputLabel.node.textContent = zh() ? '输入' : 'Input';
  inputLabel.getPos = () => new THREE.Vector3(-2.5, 1.55, 0.55);
  machineLabel.node.textContent = zh() ? '函数' : 'Function';
  machineLabel.getPos = () => new THREE.Vector3(-0.85, 1.15, -0.85);
  outputLabel.node.textContent = zh() ? '输出' : 'Output';
  outputLabel.getPos = () => new THREE.Vector3(2.55, 1.55, 0.55);
  signLabel.node.textContent = zh() ? '函数厨房' : 'Function Kitchen';
  signLabel.getPos = () => new THREE.Vector3(0, 2.7, -5.2);
  placeLabels();
}

function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }
async function stir() {
  chefMesh.userData.arm.rotation.x = -1.1;
  await wait(420);
  chefMesh.userData.arm.rotation.x = 0;
}

async function runKitchen() {
  if (running || demo.active) return;
  if (state.level === 0) return runFirst();
  if (state.level === 1) return runSecond();
  return runThird();
}
async function runFirst() {
  const result = checkSequence(state.sequence);
  if (!result.ok) {
    setFeedback(zh() ? '顺序乱啦。下一步撤回，再调整步骤的先后。' : 'That order got scrambled. Next, undo and whisk, add flavor, then bake.');
    sound.tone(180, 0.12);
    render();
    return;
  }
  running = true;
  setFeedback(zh() ? '输入进入处理：厨师开始按步骤做。' : 'Input enters the process. The chef follows the steps.');
  render();
  await stir();
  showCake('strawberry', 'mini');
  state.solved = true;
  if (!state.completed.includes(0)) state.completed.push(0);
  state.unlocked = Math.max(state.unlocked, 1);
  setFeedback(zh() ? '第一份甜点出炉！输入经过处理，得到了输出。下一步进入下一班。' : 'The first dessert is out. Input was processed into output. Next shift.');
  running = false;
  saveState();
  render();
}
async function runSecond() {
  const result = chooseStrategy(state.strategy);
  if (!result.ok && result.reason === 'none') {
    setFeedback(zh() ? '先选一种做法。下一步再开始制作。' : 'Choose a strategy before running it.');
    render();
    return;
  }
  if (!result.ok) {
    setFeedback(zh() ? '爆单啦！六份订单抄了十八步，来不及。下一步改用配方函数，定义一次再反复调用。' : 'The rush overflowed. Copying made eighteen steps. Next, package a recipe and call it again.');
    sound.tone(180, 0.12);
    render();
    return;
  }
  running = true;
  await stir();
  showCake('chocolate', 'tall');
  state.solved = true;
  if (!state.completed.includes(1)) state.completed.push(1);
  state.unlocked = Math.max(state.unlocked, 2);
  setFeedback(zh() ? '配方卡封装成功！同一组步骤可以反复调用。下一步进入下一班。' : 'Recipe function packaged. The same steps can be called again. Next shift.');
  running = false;
  saveState();
  render();
}
async function runThird() {
  if (!state.flavor || !state.size) {
    setFeedback(zh() ? '两个参数都要选。下一步选口味和大小。' : 'Choose both parameters. Next, pick flavor and size.');
    render();
    return;
  }
  const order = ORDERS[state.served];
  const result = callMatches(order, state.flavor, state.size);
  if (!result.ok) {
    setFeedback(zh() ? '参数传错。订单要 ' + FLAVOR.zh[order.flavor] + ' · ' + SIZE.zh[order.size] + '。下一步改好参数再调用。' : 'Wrong parameters. This ticket says ' + FLAVOR.en[order.flavor] + ' · ' + SIZE.en[order.size] + '. Next, fix them and call again.');
    sound.tone(180, 0.12);
    render();
    return;
  }
  running = true;
  await stir();
  showCake(state.flavor, state.size);
  state.served += 1;
  setFeedback(zh()
    ? FLAVOR.zh[state.flavor] + ' · ' + SIZE.zh[state.size] + ' 已出餐！同一张配方换参数，就做出了不同蛋糕。下一步看下一张订单。'
    : FLAVOR.en[state.flavor] + ' · ' + SIZE.en[state.size] + ' served. One recipe made a different cake with new parameters.');
  if (state.served >= ORDERS.length) {
    state.solved = true;
    if (!state.completed.includes(2)) state.completed.push(2);
    setFeedback(zh() ? '午高峰全部出餐！同一函数用不同参数，得到了不同输出。' : 'The rush is served. One function, different parameters, different outputs.');
  } else {
    state.flavor = '';
    state.size = '';
  }
  running = false;
  saveState();
  render();
}
function resetLevel(keep) {
  if (running) return;
  state.sequence = [];
  state.strategy = '';
  state.flavor = '';
  state.size = '';
  state.served = 0;
  state.output = null;
  state.solved = state.completed.includes(state.level);
  clearOutput();
  if (keep !== true) setFeedback(zh() ? '这一班重新开始。下一步再选步骤。' : 'Shift reset. Next, choose steps.');
  else setFeedback(zh() ? '进入这一班。下一步按任务说明操作。' : 'Shift ready. Next, follow the task.');
  render();
}
function goNext() {
  if (!state.solved || state.level >= 2) return;
  state.level += 1;
  resetLevel(true);
  saveState();
}

const DEMO = {
  zh: [
    { title: '这是一座函数厨房', what: '厨师和机器代表函数。左边的食材是输入，右边的成品是输出。', how: '先看输入、厨师和输出台。下一步了解处理步骤。' },
    { title: '输入、处理、输出', what: '函数接收输入，按固定步骤处理，再给出输出。', how: '第一班点步骤卡，排出制作顺序，再点「开始制作」。' },
    { title: '步骤要有顺序', what: '处理步骤的先后会影响结果。顺序乱了，蛋糕做不出来。', how: '如果顺序不对，可以撤回一步，再重新排列。' },
    { title: '函数可以复用', what: '把重复步骤写进一张配方，就是定义函数。之后每次调用，都执行同一组步骤。', how: '第二班比较逐份抄写和封装配方。' },
    { title: '参数改变输出', what: '口味和大小是参数。同一张配方传入不同参数，成品的颜色和高低会跟着变。', how: '第三班按订单选择参数，再调用配方。看完就可以开始玩。' },
  ],
  en: [
    { title: 'This is a function kitchen', what: 'The chef and machines stand for a function. Ingredients on the left are input, and the cake on the right is output.', how: 'Look at the input, the chef, and the output counter. Next, see the process.' },
    { title: 'Input, process, output', what: 'A function takes input, processes it with fixed steps, and gives output.', how: 'In the first shift, tap step cards, then start cooking.' },
    { title: 'Steps have an order', what: 'The order of processing steps matters. A scrambled order does not make the cake.', how: 'If the order is wrong, undo a step and arrange it again.' },
    { title: 'A function can be reused', what: 'Writing repeated steps on one recipe defines a function. Each call runs the same steps.', how: 'In the second shift, compare copying with packaging a recipe.' },
    { title: 'Parameters change the output', what: 'Flavor and size are parameters. The same recipe changes color and height when the parameters change.', how: 'In the third shift, choose parameters from the ticket and call the recipe.' },
  ],
};
function applyDemoStep(i) {
  demo.step = i;
  const step = DEMO[lang][i];
  $('#demoBadge').textContent = (i + 1) + ' / 5';
  $('#demoTitle').textContent = step.title;
  $('#demoWhat').textContent = step.what;
  $('#demoHow').textContent = step.how;
  $('#demoPrevBtn').disabled = i === 0;
  $('#demoNextBtn').textContent = i === 4 ? (zh() ? '开始玩 ✓' : 'Start playing ✓') : (zh() ? '下一步 →' : 'Next →');
  document.querySelectorAll('#demoProgress .demo-seg').forEach((seg, idx) => seg.classList.toggle('is-on', idx <= i));
}
function startDemo() {
  if (running) return;
  demo.active = true;
  demo.snapshot = JSON.parse(JSON.stringify(state));
  $('#demoCard').hidden = false;
  applyDemoStep(0);
  render();
}
function stopDemo() {
  demo.active = false;
  $('#demoCard').hidden = true;
  if (demo.snapshot) state = demo.snapshot;
  demo.snapshot = null;
  render();
}
$('#playAgainBtn').addEventListener('click', () => { state = freshState(); clearOutput(); saveState(); render(); });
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
  zh: { doc: '函数厨房 · KidsLab', back: '返回平台', title: '函数厨房', guidedDemo: '完整演示' },
  en: { doc: 'Function Kitchen · KidsLab', back: 'Back to platform', title: 'Function Kitchen', guidedDemo: 'Full demo' },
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
state.feedback = zh() ? '先按顺序做一份甜点。下一步点步骤卡。' : 'Make one dessert in order. Next, tap the step cards.';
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
