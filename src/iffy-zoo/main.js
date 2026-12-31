import * as THREE from 'three';
import { LEVELS, ZOO, decide } from './model.mjs';

const NAMES = {
  zh: { cow: '奶牛', rabbit: '兔子', lion: '狮子', tiger: '老虎', zebra: '斑马', panda: '熊猫', duck: '鸭子', penguin: '企鹅' },
  en: { cow: 'Cow', rabbit: 'Rabbit', lion: 'Lion', tiger: 'Tiger', zebra: 'Zebra', panda: 'Panda', duck: 'Duck', penguin: 'Penguin' },
};
const COND = {
  zh: { herbivore: '食草的', carnivore: '食肉的', striped: '有条纹', panda: '是熊猫', swims: '会游泳', bird: '是鸟' },
  en: { herbivore: 'herbivore', carnivore: 'carnivore', striped: 'striped', panda: 'panda', swims: 'swims', bird: 'bird' },
};
const FOOD = {
  zh: { grass: '草', meat: '肉', bamboo: '竹子', fish: '鱼' },
  en: { grass: 'grass', meat: 'meat', bamboo: 'bamboo', fish: 'fish' },
};
const TITLES = {
  zh: ['草和肉', '条纹不一定食草', '熊猫要先判断', '会游泳的吃鱼'],
  en: ['Grass and meat', 'Stripes are not diet', 'Panda comes first', 'Swimmers eat fish'],
};
const PROMPTS = {
  zh: [
    '食草的吃草，其余吃肉。先看否则投的是什么，再改规则。',
    '有条纹的不一定吃草。想想真正决定午餐的条件。',
    '熊猫也是食草的，但它只吃竹子。特殊规则要放在前面。',
    '会游泳的朋友来了。给它们加一条鱼的规则。',
  ],
  en: [
    'Herbivores eat grass, the rest eat meat. Check what ELSE drops first.',
    'Stripes do not always mean grass. Find the condition that decides lunch.',
    'A panda is a herbivore, but it eats bamboo. Put the special rule first.',
    'Swimming animals arrived. Add a fish rule for them.',
  ],
};
const DEMO = {
  zh: [
    { title: '第 1 步：走进如果动物园', what: '这里是动物园的喂食口。动物排队过来，饲养员按规则决定投哪一种食物。', how: '看中间的动物和食物门，再看右侧的如果 / 否则规则。' },
    { title: '第 2 步：如果和否则', what: '「如果」后面是条件。条件成立，就执行这一条；都不成立，才走「否则」。', how: '点条件和食物可以改规则。规则从上往下检查。' },
    { title: '第 3 步：哪条分支被执行', what: '营业时，正在检查的规则会高亮。命中的那一条会亮起来，动物走向对应的食物门。', how: '对照高亮的规则、动物走的门和状态条，确认它们是同一次判断。' },
    { title: '第 4 步：顺序会改变结果', what: '第一条成立的规则会先执行。后面的规则不会再检查。', how: '如果特殊动物被前面的一般规则截住，就调整规则的顺序或条件。' },
    { title: '第 5 步：开始营业', what: '每一关都有一队动物。你要让每只动物都吃到它该吃的食物。', how: '点「开始玩」，改好规则后点「营业」。' },
  ],
  en: [
    { title: 'Step 1: Enter the zoo', what: 'Animals line up at the feeding gate. The keeper follows the rules.', how: 'Look at the animals and food gates, then the if / else rules.' },
    { title: 'Step 2: If and else', what: 'An if checks a condition. The first true rule runs. If none match, else runs.', how: 'Tap a condition or food to change a rule. Rules are checked from top to bottom.' },
    { title: 'Step 3: Which branch ran', what: 'The rule being checked is highlighted. The matching branch lights up, and the animal walks to that food gate.', how: 'Match the highlighted rule, the gate, and the status.' },
    { title: 'Step 4: Order matters', what: 'The first true rule runs. Later rules are not checked.', how: 'If a special animal is caught by an earlier general rule, change the order or the condition.' },
    { title: 'Step 5: Open the zoo', what: 'Each level has a line of animals. Feed each one the food it should get.', how: 'Tap Start playing, set the rules, then tap Open.' },
  ],
};

const STORAGE_KEY = 'kidslab.iffy-zoo';
const SOUND_KEY = 'kidslab.sound.muted';
const $ = (s) => document.querySelector(s);
let lang = 'zh';
let t = (key) => key;

function cloneRules(level) {
  return level.start.map((r) => ({ ...r }));
}
function freshState() {
  return { level: 0, unlocked: 0, completed: [], rules: cloneRules(LEVELS[0]), elseFood: LEVELS[0].elseFood, feedback: 'ready', solved: false };
}
function loadState() {
  const state = freshState();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    state.unlocked = Math.min(LEVELS.length - 1, Math.max(0, Number(saved.unlocked) || 0));
    state.level = Math.min(state.unlocked, Math.max(0, Number(saved.level) || 0));
    state.completed = Array.isArray(saved.completed) ? saved.completed.filter((n) => n >= 0 && n < LEVELS.length) : [];
    state.rules = cloneRules(LEVELS[state.level]);
    state.elseFood = LEVELS[state.level].elseFood;
    state.solved = state.completed.includes(state.level);
  } catch {}
  return state;
}
let state = loadState();
let demo = { active: false, step: 0, snapshot: null };
let running = false;
let currentAnimal = null;
let activeBranch = null;
let fed = 0;
function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ level: state.level, unlocked: state.unlocked, completed: state.completed })); } catch {}
}
function done(i) { return state.completed.includes(i); }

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
const canvas = $('#zooScene');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('#nogl').hidden = false; }
const softwareGL = renderer ? detectSoftware() : false;
if (renderer) { renderer.shadowMap.enabled = false; renderer.toneMapping = THREE.ACESFilmicToneMapping; }
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb9ddf2);
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
const world = new THREE.Group();
scene.add(world);
function mat(color, extra = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.04, ...extra }); }
function box(parent, w, h, d, color, x, y, z, extra) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra));
  m.position.set(x, y, z); parent.add(m); return m;
}
function cylinder(parent, rt, rb, h, color, x, y, z, seg = 14, extra) {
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
scene.add(new THREE.HemisphereLight(0xfff6e4, 0x6d8f55, 1.1));
const key = new THREE.DirectionalLight(0xfff1d0, 1.2);
key.position.set(-3, 8, 5);
scene.add(key);
const lamp = new THREE.PointLight(0xffe2a8, 0.8, 16);
lamp.position.set(0, 4.5, 2);
scene.add(lamp);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 24), mat(0x7fb35a, { roughness: 0.9 }));
ground.rotation.x = -Math.PI / 2;
world.add(ground);
box(world, 24, 6, 0.3, 0x8ec8ea, 0, 3, -6.4);
for (const x of [-5.2, 4.8]) {
  cylinder(world, 0.18, 0.24, 1.4, 0x7a4e2a, x, 0.7, -4.6);
  sphere(world, 0.9, 0x3f8a45, x, 1.8, -4.6);
}
box(world, 8, 0.08, 2.2, 0xd7b27a, 0, 0.04, 0.4);
// foreground fence and flowers
for (let i = -4; i <= 4; i++) cylinder(world, 0.05, 0.06, 0.55, 0xc9a36a, i * 0.7, 0.28, 3.5, 8);
box(world, 6.2, 0.06, 0.06, 0xd7b27a, 0, 0.42, 3.5);
sphere(world, 0.12, 0xf2c14e, -2.4, 0.16, 3.2);
sphere(world, 0.12, 0xe36b8a, 2.5, 0.16, 3.25);
cylinder(world, 0.22, 0.28, 0.3, 0x8d5a34, -1.6, 0.15, 4.3);
sphere(world, 0.28, 0x3f8f45, -1.6, 0.48, 4.3);
cylinder(world, 0.2, 0.26, 0.28, 0x8d5a34, 1.7, 0.14, 4.4);
sphere(world, 0.26, 0x4c9a4a, 1.7, 0.44, 4.4);
box(world, 0.7, 0.28, 0.4, 0xc9a36a, 0.1, 0.14, 4.5);
// park gate sign and distant fence, animal houses
for (const x of [-1.15, 1.15]) cylinder(world, 0.1, 0.12, 2.3, 0x8d5a34, x, 1.15, -5.3);
box(world, 2.7, 0.42, 0.12, 0xc9843a, 0, 2.35, -5.3);
box(world, 2.3, 0.28, 0.04, 0xfff4dc, 0, 2.35, -5.22);
for (let i = -7; i <= 7; i++) cylinder(world, 0.04, 0.05, 0.7, 0xb08958, i * 0.7, 0.35, -4.9, 6);
box(world, 10.2, 0.05, 0.05, 0xc9a36a, 0, 0.55, -4.9);
function animalHouse(x, roof) {
  box(world, 1.3, 0.9, 0.9, 0xe7d3a8, x, 0.45, -5.5);
  const r = cone(world, 0.95, 0.55, roof, x, 1.15, -5.5);
  r.rotation.y = Math.PI / 4;
  box(world, 0.32, 0.42, 0.04, 0x6b4226, x, 0.28, -5.04);
}
animalHouse(-3.6, 0xc45c3a);
animalHouse(3.6, 0x3f7d4e);
// foreground hay and buckets
cylinder(world, 0.28, 0.28, 0.42, 0xe0c36a, -2.8, 0.22, 4.6);
cylinder(world, 0.16, 0.13, 0.26, 0xb0b7c0, 2.7, 0.14, 4.55);
sphere(world, 0.1, 0xf2c14e, -0.8, 0.12, 4.7);
sphere(world, 0.1, 0xe36b8a, 1.1, 0.12, 4.65);

const pathMats = {};
function pathStrip(name, x, z, w, d, rot = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.035, d), mat(0xe8d7b0, { roughness: 0.85 }));
  m.position.set(x, 0.06, z);
  m.rotation.y = rot;
  world.add(m);
  pathMats[name] = m;
  return m;
}
pathStrip('in', -1.7, 1.35, 2.4, 0.38, 0.15);
const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 6), mat(0xf0c14a));
fork.position.set(-0.35, 0.07, 0.35);
world.add(fork);
const branchPaths = {};


function eyes(g, y, z, spread = 0.1) {
  sphere(g, 0.045, 0x1d1a22, -spread, y, z);
  sphere(g, 0.045, 0x1d1a22, spread, y, z);
}
function legs(g, color, xs, zs, h = 0.28) {
  for (const x of xs) for (const z of zs) cylinder(g, 0.055, 0.065, h, color, x, h / 2, z);
}
function animal(kind) {
  const g = new THREE.Group();
  if (kind === 'rabbit') {
    sphere(g, 0.3, 0xf7f1e6, 0, 0.38, 0);
    legs(g, 0xf7f1e6, [-0.12, 0.12], [0.08], 0.16);
    sphere(g, 0.24, 0xf7f1e6, 0, 0.78, 0.08);
    for (const x of [-0.09, 0.09]) {
      const ear = cylinder(g, 0.055, 0.07, 0.62, 0xf3e6d4, x, 1.22, 0.02);
      ear.rotation.z = x < 0 ? 0.18 : -0.18;
      const inner = cylinder(g, 0.028, 0.035, 0.46, 0xf0a0a8, x, 1.22, 0.06);
      inner.rotation.z = x < 0 ? 0.18 : -0.18;
    }
    eyes(g, 0.82, 0.28);
    sphere(g, 0.045, 0xe58b8b, 0, 0.72, 0.3);
    sphere(g, 0.1, 0xffffff, 0, 0.36, -0.28);
  } else if (kind === 'cow') {
    const body = sphere(g, 0.42, 0xf7f4ee, 0, 0.62, -0.05);
    body.scale.set(1.15, 0.78, 0.85);
    for (const x of [-0.28, 0.28]) for (const z of [-0.22, 0.18]) {
      cylinder(g, 0.07, 0.08, 0.38, 0xf4efe6, x, 0.2, z);
      cylinder(g, 0.075, 0.08, 0.08, 0x2b2420, x, 0.04, z);
    }
    sphere(g, 0.28, 0xf7f4ee, 0, 0.92, 0.38);
    sphere(g, 0.16, 0xf0b7a8, 0, 0.78, 0.6);
    sphere(g, 0.035, 0x6a4038, -0.06, 0.78, 0.74);
    sphere(g, 0.035, 0x6a4038, 0.06, 0.78, 0.74);
    const earL = sphere(g, 0.12, 0xf7f4ee, -0.3, 1.02, 0.32); earL.scale.set(1.3, 0.55, 0.4);
    const earR = sphere(g, 0.12, 0xf7f4ee, 0.3, 1.02, 0.32); earR.scale.set(1.3, 0.55, 0.4);
    const hL = cone(g, 0.05, 0.26, 0xe8d7a8, -0.16, 1.2, 0.3); hL.rotation.z = 0.7;
    const hR = cone(g, 0.05, 0.26, 0xe8d7a8, 0.16, 1.2, 0.3); hR.rotation.z = -0.7;
    sphere(g, 0.16, 0x2c2c2c, -0.22, 0.7, 0.18);
    sphere(g, 0.13, 0x2c2c2c, 0.2, 0.58, -0.22);
    sphere(g, 0.1, 0x2c2c2c, 0.05, 0.82, -0.32);
    eyes(g, 0.98, 0.6, 0.1);
    cylinder(g, 0.025, 0.025, 0.28, 0xf4efe6, 0, 0.7, -0.42);
    sphere(g, 0.05, 0x2c2c2c, 0, 0.54, -0.44);
  } else if (kind === 'lion') {
    const body = sphere(g, 0.36, 0xe0b15a, 0, 0.5, -0.08);
    body.scale.set(1.2, 0.8, 0.9);
    legs(g, 0xd7a24e, [-0.2, 0.2], [-0.16, 0.12], 0.28);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      sphere(g, 0.16, 0xb56a28, Math.cos(a) * 0.32, 0.98 + Math.sin(a) * 0.28, 0.16);
    }
    sphere(g, 0.26, 0xe8bc68, 0, 0.98, 0.28);
    sphere(g, 0.1, 0xf0d2a0, 0, 0.88, 0.5);
    sphere(g, 0.045, 0x5a3218, 0, 0.9, 0.58);
    eyes(g, 1.04, 0.5, 0.09);
  } else if (kind === 'tiger') {
    const body = sphere(g, 0.36, 0xe8892e, 0, 0.5, -0.06);
    body.scale.set(1.25, 0.78, 0.85);
    legs(g, 0xe8892e, [-0.22, 0.22], [-0.16, 0.12], 0.26);
    sphere(g, 0.28, 0xe8892e, 0, 0.92, 0.28);
    sphere(g, 0.1, 0xf6f1e6, -0.2, 1.16, 0.22);
    sphere(g, 0.1, 0xf6f1e6, 0.2, 1.16, 0.22);
    sphere(g, 0.06, 0x2a2118, -0.2, 1.18, 0.28);
    sphere(g, 0.06, 0x2a2118, 0.2, 1.18, 0.28);
    for (const x of [-0.2, -0.07, 0.07, 0.2]) box(g, 0.045, 0.32, 0.05, 0x241c16, x, 0.52, 0.26);
    for (const x of [-0.12, 0, 0.12]) box(g, 0.04, 0.16, 0.04, 0x241c16, x, 1.02, 0.52);
    sphere(g, 0.09, 0xf6f1e6, 0, 0.82, 0.52);
    eyes(g, 0.98, 0.52, 0.1);
  } else if (kind === 'zebra') {
    const body = sphere(g, 0.34, 0xf7f4ee, 0, 0.58, -0.08);
    body.scale.set(1.25, 0.85, 0.8);
    legs(g, 0xf7f4ee, [-0.22, 0.22], [-0.16, 0.1], 0.32);
    sphere(g, 0.22, 0xf7f4ee, 0.02, 1.02, 0.28);
    const muzzle = sphere(g, 0.12, 0x3a342e, 0.02, 0.9, 0.46);
    muzzle.scale.set(0.8, 0.7, 0.8);
    for (const x of [-0.22, -0.08, 0.06, 0.2]) box(g, 0.05, 0.42, 0.06, 0x222222, x, 0.6, 0.22);
    for (const x of [-0.08, 0.1]) {
      const ear = cone(g, 0.05, 0.2, 0xf7f4ee, x, 1.28, 0.22);
      ear.rotation.z = x < 0 ? 0.2 : -0.2;
    }
    box(g, 0.08, 0.16, 0.06, 0x222222, 0.02, 1.22, 0.22);
    eyes(g, 1.06, 0.46, 0.08);
  } else if (kind === 'panda') {
    sphere(g, 0.38, 0xf7f4ee, 0, 0.48, 0);
    sphere(g, 0.16, 0x1d1a22, -0.22, 0.28, 0.16);
    sphere(g, 0.16, 0x1d1a22, 0.22, 0.28, 0.16);
    sphere(g, 0.3, 0xf7f4ee, 0, 1.0, 0.06);
    sphere(g, 0.12, 0x1d1a22, -0.22, 1.26, 0.02);
    sphere(g, 0.12, 0x1d1a22, 0.22, 1.26, 0.02);
    const pL = sphere(g, 0.1, 0x1d1a22, -0.11, 1.02, 0.28); pL.scale.set(1, 1.3, 0.5);
    const pR = sphere(g, 0.1, 0x1d1a22, 0.11, 1.02, 0.28); pR.scale.set(1, 1.3, 0.5);
    eyes(g, 1.04, 0.34, 0.11);
    sphere(g, 0.04, 0x1d1a22, 0, 0.92, 0.34);
    cylinder(g, 0.03, 0.03, 0.55, 0x7cb342, 0.28, 0.7, 0.22);
  } else if (kind === 'duck') {
    const body = sphere(g, 0.32, 0xf2d15c, 0, 0.4, 0);
    body.scale.set(1.15, 0.85, 1);
    sphere(g, 0.22, 0xf2d15c, 0, 0.82, 0.1);
    const beak = sphere(g, 0.1, 0xe08a32, 0, 0.76, 0.32);
    beak.scale.set(1.1, 0.45, 1.3);
    const wing = sphere(g, 0.16, 0xe6c04a, -0.26, 0.42, 0); wing.scale.set(0.5, 0.8, 1.1);
    const wing2 = sphere(g, 0.16, 0xe6c04a, 0.26, 0.42, 0); wing2.scale.set(0.5, 0.8, 1.1);
    eyes(g, 0.88, 0.28);
    box(g, 0.08, 0.04, 0.16, 0xe08a32, -0.08, 0.06, 0.08);
    box(g, 0.08, 0.04, 0.16, 0xe08a32, 0.08, 0.06, 0.08);
  } else {
    const body = sphere(g, 0.32, 0x1c2838, 0, 0.5, 0);
    body.scale.set(0.9, 1.15, 0.8);
    sphere(g, 0.22, 0xf7f4ee, 0, 0.48, 0.16);
    sphere(g, 0.24, 0x1c2838, 0, 0.98, 0.02);
    sphere(g, 0.16, 0xf7f4ee, 0, 0.96, 0.14);
    const beak = cone(g, 0.055, 0.16, 0xe08a32, 0, 0.92, 0.3);
    beak.rotation.x = Math.PI / 2;
    const flip = sphere(g, 0.16, 0x1c2838, -0.28, 0.5, 0); flip.scale.set(0.35, 1.1, 0.5);
    const flip2 = sphere(g, 0.16, 0x1c2838, 0.28, 0.5, 0); flip2.scale.set(0.35, 1.1, 0.5);
    box(g, 0.12, 0.04, 0.18, 0xe08a32, -0.08, 0.03, 0.1);
    box(g, 0.12, 0.04, 0.18, 0xe08a32, 0.08, 0.03, 0.1);
    eyes(g, 1.0, 0.24);
  }
  return g;
}
const herd = new THREE.Group();
world.add(herd);
let walker = null;
const queue = [];
let queueLevel = -1;
const DECISION = new THREE.Vector3(-0.35, 0, 0.35);
function queueSpot(i) {
  const portrait = innerWidth <= 960;
  if (portrait) return new THREE.Vector3(-1.85 + i * 0.72, 0, 2.35);
  return new THREE.Vector3(-3.3 + i * 0.95, 0, 2.15);
}
function happyMark() {
  const m = new THREE.Group();
  const heart = sphere(m, 0.09, 0xe4576a, 0, 0, 0);
  heart.scale.set(1, 0.9, 0.6);
  sphere(m, 0.06, 0xe4576a, -0.06, 0.05, 0);
  sphere(m, 0.06, 0xe4576a, 0.06, 0.05, 0);
  m.position.set(0.15, 1.72, 0.25);
  m.scale.setScalar(1.7);
  return m;
}
function rebuildQueue() {
  for (const item of queue) herd.remove(item.mesh);
  queue.length = 0;
  level().animals.forEach((kind, i) => {
    const mesh = animal(kind);
    mesh.scale.setScalar(innerWidth <= 960 ? 0.58 : 0.78);
    const spot = queueSpot(i);
    mesh.position.copy(spot);
    mesh.userData.kind = kind;
    herd.add(mesh);
    queue.push({ kind, mesh, state: 'wait', spot });
  });
  queueLevel = state.level;
  walker = queue[0]?.mesh || null;
}
function showWalker(kind) {
  rebuildQueue();
}
function zoneSpot(food, index) {
  const gate = gates[food];
  const side = food === 'grass' || food === 'bamboo' ? -1 : 1;
  return new THREE.Vector3(gate.position.x + side * (1.15 + index * 0.55), 0, gate.position.z + 0.85);
}

function keeper() {
  const g = new THREE.Group();
  // legs and boots
  for (const x of [-0.13, 0.13]) {
    cylinder(g, 0.08, 0.09, 0.46, 0x3d5c3a, x, 0.28, 0);
    box(g, 0.16, 0.1, 0.26, 0x5a3a22, x, 0.05, 0.04);
  }
  // torso shirt
  cylinder(g, 0.24, 0.28, 0.62, 0xf0d7a2, 0, 0.82, 0);
  // overalls
  cylinder(g, 0.26, 0.3, 0.42, 0x3f6f9a, 0, 0.62, 0);
  box(g, 0.34, 0.28, 0.08, 0x3f6f9a, 0, 0.92, 0.2);
  box(g, 0.06, 0.34, 0.04, 0x345e84, -0.12, 1.02, 0.2);
  box(g, 0.06, 0.34, 0.04, 0x345e84, 0.12, 1.02, 0.2);
  sphere(g, 0.035, 0xe0b13a, -0.12, 0.9, 0.25);
  sphere(g, 0.035, 0xe0b13a, 0.12, 0.9, 0.25);
  // arms
  const armL = cylinder(g, 0.065, 0.07, 0.46, 0xf0d7a2, -0.32, 0.86, 0.02);
  armL.rotation.z = 0.25;
  const armR = new THREE.Group();
  armR.position.set(0.3, 1.02, 0.02);
  const armMesh = cylinder(armR, 0.065, 0.07, 0.46, 0xf0d7a2, 0, -0.2, 0);
  const bucket = new THREE.Group();
  cylinder(bucket, 0.13, 0.1, 0.22, 0xc9a36a, 0, -0.48, 0.06);
  cylinder(bucket, 0.14, 0.14, 0.03, 0x8d5a34, 0, -0.36, 0.06);
  sphere(bucket, 0.07, 0x6fbf4a, 0, -0.34, 0.06);
  armR.add(bucket);
  g.add(armR);
  sphere(g, 0.07, 0xf1c7a4, -0.34, 0.62, 0.04);
  // head, face, hat
  sphere(g, 0.26, 0xf1c7a4, 0, 1.42, 0);
  sphere(g, 0.04, 0x1d1a22, -0.08, 1.46, 0.22);
  sphere(g, 0.04, 0x1d1a22, 0.08, 1.46, 0.22);
  box(g, 0.1, 0.025, 0.02, 0xa24b45, 0, 1.34, 0.24);
  cylinder(g, 0.3, 0.3, 0.05, 0xc9a36a, 0, 1.62, 0);
  cylinder(g, 0.18, 0.2, 0.2, 0xb8894e, 0, 1.74, 0);
  box(g, 0.22, 0.05, 0.16, 0x8d5a34, 0, 1.64, 0.22);
  g.userData.arm = armR;
  g.userData.bucket = bucket;
  world.add(g);
  return g;
}
const keeperMesh = keeper();

const gates = {};
const gateColors = { grass: 0x6fbf4a, meat: 0xc4493a, bamboo: 0x8fbf4a, fish: 0x4a90c4 };
function dressGate(g, food) {
  if (food === 'grass') {
    for (const x of [-0.16, 0, 0.16]) {
      const blade = cone(g, 0.05, 0.42, 0x3f9a3a, x, 0.62, 0.16);
      blade.rotation.z = x * 1.4;
    }
  } else if (food === 'meat') {
    sphere(g, 0.16, 0xb5523a, 0, 0.68, 0.18);
    cylinder(g, 0.035, 0.04, 0.22, 0xf2e6d0, 0.16, 0.58, 0.18);
  } else if (food === 'bamboo') {
    for (const x of [-0.1, 0.08]) {
      cylinder(g, 0.035, 0.035, 0.55, 0x6aa84f, x, 0.7, 0.16);
      cylinder(g, 0.04, 0.04, 0.03, 0x3d6b32, x, 0.55, 0.16);
      cylinder(g, 0.04, 0.04, 0.03, 0x3d6b32, x, 0.82, 0.16);
    }
  } else {
    const fish = sphere(g, 0.16, 0x4f8fbf, 0, 0.68, 0.18);
    fish.scale.set(1.5, 0.7, 0.45);
    const tail = cone(g, 0.08, 0.16, 0x3d739c, -0.26, 0.68, 0.18);
    tail.rotation.z = Math.PI / 2;
  }
}
['grass', 'meat', 'bamboo', 'fish'].forEach((food, i) => {
  const g = new THREE.Group();
  box(g, 0.9, 1.3, 0.18, gateColors[food], 0, 0.75, 0);
  box(g, 0.7, 0.9, 0.08, 0xfff6e4, 0, 0.7, 0.1);
  dressGate(g, food);
  g.position.set(-2.4 + i * 1.5, 0, -1.5);
  world.add(g);
  gates[food] = g;
});
Object.entries(gates).forEach(([food, gate]) => {
  const from = new THREE.Vector3(-0.35, 0.07, 0.35);
  const to = new THREE.Vector3(gate.position.x, 0.07, gate.position.z + 0.7);
  const mid = from.clone().add(to).multiplyScalar(0.5);
  const len = from.distanceTo(to);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, len), mat(0xe8d7b0, { roughness: 0.85 }));
  strip.position.copy(mid);
  strip.lookAt(to.x, 0.07, to.z);
  world.add(strip);
  branchPaths[food] = strip;
  gate.userData.zone = new THREE.Vector3(gate.position.x, 0, gate.position.z - 0.9);
});


const labels = [];
function addLabel() {
  const node = document.createElement('div');
  node.className = 'scene-label';
  $('#labels').append(node);
  const label = { node, getPos: () => new THREE.Vector3(), visible: true };
  labels.push(label);
  return label;
}
const animalLabel = addLabel();
const keeperLabel = addLabel();
const signLabel = addLabel();
const gateLabels = Object.fromEntries(Object.keys(gates).map((k) => [k, addLabel()]));

function screenPoint(v) {
  const p = v.clone().project(camera);
  return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight };
}
function overlaps(a, b) {
  return Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 4 && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + 4;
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
    let best = { x: a.x, y: a.y - h / 2 - 10, w, h };
    best.x = Math.min(Math.max(best.x, area.left + w / 2), area.right - w / 2);
    best.y = Math.min(Math.max(best.y, area.top + h / 2), area.bottom - h / 2);
    for (const o of placed) {
      if (overlaps(best, o)) best.y = o.y - h - 6;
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
  keeperMesh.position.set(portrait ? 1.5 : 2.6, 0, portrait ? 1.6 : 1.2);
  const dir = new THREE.Vector3(0, 0.42, 1).normalize();
  const pts = [];
  const push = (x, y, z) => pts.push(new THREE.Vector3(x, y, z));
  push(-3.6, 0, 2.3); push(3.2, 2.3, 1.4); push(-3.4, 1.6, -1.6); push(2.8, 1.6, -1.6); push(-1.4, 2.7, -5.3); push(1.4, 2.7, -5.3);
  push(-3.2, 0.2, 4.7); push(3.0, 0.2, 4.7);
  if (!portrait) { push(-5, 2.6, -4.6); push(5, 2.6, -4.6); }
  const target = new THREE.Vector3(0, 1.0, 0.2);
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
  setDist(high * 1.02);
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

function setFeedback(text) { state.feedback = text; }
function level() { return LEVELS[state.level]; }

function renderRules() {
  const boxEl = $('#rules');
  boxEl.innerHTML = '';
  const lv = level();
  state.rules.forEach((rule, i) => {
    const row = document.createElement('div');
    row.className = 'rule-row' + (activeBranch === i ? ' is-current' : '') + (activeBranch === 'check' + i ? ' is-check' : '');
    row.dataset.rule = String(i);
    const cond = document.createElement('button');
    cond.type = 'button';
    cond.className = 'cmd-card';
    cond.textContent = (lang === 'zh' ? '如果 ' : 'IF ') + COND[lang][rule.c1];
    cond.addEventListener('click', () => {
      if (running || demo.active) return;
      const list = lv.conds;
      rule.c1 = list[(list.indexOf(rule.c1) + 1) % list.length];
      setFeedback(lang === 'zh' ? '条件改好了。下一步继续改规则，或点「营业」。' : 'Condition changed. Next, keep editing or open the zoo.');
      render();
    });
    const food = document.createElement('button');
    food.type = 'button';
    food.className = 'cmd-card';
    food.textContent = (lang === 'zh' ? '投 ' : 'feed ') + FOOD[lang][rule.food];
    food.addEventListener('click', () => {
      if (running || demo.active) return;
      rule.food = lv.foods[(lv.foods.indexOf(rule.food) + 1) % lv.foods.length];
      setFeedback(lang === 'zh' ? '这条规则投的食物改了。下一步点「营业」看看动物走向哪扇门。' : 'Food changed. Next, open the zoo.');
      render();
    });
    row.append(cond, food);
    boxEl.append(row);
  });
  const els = document.createElement('div');
  els.className = 'rule-row' + (activeBranch === -1 ? ' is-current' : '');
  const tag = document.createElement('span');
  tag.textContent = lang === 'zh' ? '否则' : 'ELSE';
  const food = document.createElement('button');
  food.type = 'button';
  food.className = 'cmd-card';
  food.textContent = (lang === 'zh' ? '投 ' : 'feed ') + FOOD[lang][state.elseFood];
  food.addEventListener('click', () => {
    if (running || demo.active) return;
    state.elseFood = lv.foods[(lv.foods.indexOf(state.elseFood) + 1) % lv.foods.length];
    setFeedback(lang === 'zh' ? '否则分支投的食物改了。下一步点「营业」。' : 'Else food changed. Next, open the zoo.');
    render();
  });
  els.append(tag, food);
  boxEl.append(els);
}

function renderNav() {
  const nav = $('#missionNav');
  nav.innerHTML = '';
  LEVELS.forEach((_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = String(i + 1);
    b.className = (i === state.level ? 'is-current' : '') + (done(i) ? ' is-done' : '');
    b.disabled = i > state.unlocked || running;
    b.addEventListener('click', () => {
      if (running || demo.active || i > state.unlocked) return;
      state.level = i;
      state.rules = cloneRules(level());
      state.elseFood = level().elseFood;
      state.solved = done(i);
      fed = 0; currentAnimal = null; activeBranch = null;
      setFeedback(lang === 'zh' ? '换了一关。下一步检查规则，再点「营业」。' : 'Level changed. Next, check the rules.');
      saveState();
      render();
    });
    nav.append(b);
  });
}

function render() {
  const zh = lang === 'zh';
  $('#status').textContent = state.feedback;
  $('#missionKicker').textContent = (zh ? '第 ' : 'Level ') + (state.level + 1) + (zh ? ' 关' : '');
  $('#missionTitle').textContent = TITLES[lang][state.level];
  $('#missionPrompt').textContent = PROMPTS[lang][state.level];
  $('#animalNow').textContent = currentAnimal ? NAMES[lang][currentAnimal] : '—';
  $('#branchNow').textContent = activeBranch === null || String(activeBranch).startsWith('check') ? '—' : (activeBranch === -1 ? (zh ? '否则' : 'ELSE') : ((zh ? '如果 ' : 'IF ') + (activeBranch + 1)));
  $('#fedNow').textContent = fed + ' / ' + level().animals.length;
  $('#nextBtn').hidden = !(state.solved && state.level < LEVELS.length - 1);
  $('#finale').hidden = !(done(LEVELS.length - 1) && state.solved && state.level === LEVELS.length - 1 && !demo.active);
  $('#addRuleBtn').disabled = running || state.rules.length >= level().maxRules;
  renderRules();
  renderNav();
  const kind = currentAnimal || level().animals[0];
  if (queueLevel !== state.level || queue.length !== level().animals.length) rebuildQueue();
  const focus = queue.find((item) => item.kind === kind && item.state !== 'fed') || queue[0];
  walker = focus ? focus.mesh : walker;
  animalLabel.node.textContent = NAMES[lang][kind];
  animalLabel.getPos = () => {
    if (!walker) return new THREE.Vector3();
    const top = { rabbit: 1.55, cow: 1.22, lion: 1.35, tiger: 1.28, zebra: 1.35, panda: 1.3, duck: 1.15, penguin: 1.25 }[walker.userData.kind] || 1.25;
    return walker.position.clone().add(new THREE.Vector3(0, top * (walker.scale.y || 1), 0.42));
  };
  const chosen = activeBranch !== null && !String(activeBranch).startsWith('check')
    ? (activeBranch === -1 ? state.elseFood : state.rules[activeBranch]?.food)
    : null;
  Object.entries(branchPaths).forEach(([food, strip]) => {
    const on = chosen === food;
    strip.material.color.set(on ? 0xff9f1c : 0xe8d7b0);
    strip.material.emissive = strip.material.emissive || new THREE.Color(0x000000);
    strip.material.emissive.set(on ? 0x8a5a00 : 0x000000);
    strip.visible = gates[food].visible;
  });
  if (pathMats.in) pathMats.in.material.color.set(chosen ? 0xffd27a : 0xe8d7b0);
  fork.material.color.set(activeBranch !== null ? 0xffb703 : 0xf0c14a);
  keeperLabel.node.textContent = zh ? '饲养员' : 'Keeper';
  signLabel.node.textContent = zh ? '如果动物园' : 'If Zoo';
  signLabel.getPos = () => new THREE.Vector3(0, 2.45, -5.15);
  keeperLabel.getPos = () => keeperMesh.position.clone().add(new THREE.Vector3(0.45, 2.15, 0));
  Object.entries(gateLabels).forEach(([food, label]) => {
    label.node.textContent = FOOD[lang][food];
    label.visible = level().foods.includes(food) || state.elseFood === food;
    label.getPos = () => gates[food].position.clone().add(new THREE.Vector3(0, 1.85, 0));
    gates[food].visible = label.visible;
    gates[food].scale.setScalar(activeBranch !== null && !String(activeBranch).startsWith('check') && ((activeBranch === -1 && state.elseFood === food) || (activeBranch >= 0 && state.rules[activeBranch]?.food === food)) ? 1.12 : 1);
  });
  $('#soundBtn').textContent = sound.muted ? '🔇' : '🔊';
  placeLabels();
}

function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }
async function moveMesh(mesh, to, ms) {
  const from = mesh.position.clone();
  const steps = Math.max(8, Math.round(ms / 55));
  for (let s = 1; s <= steps; s++) {
    const t = s / steps;
    mesh.position.lerpVectors(from, to, t);
    mesh.position.y = Math.sin(t * Math.PI) * 0.08;
    await wait(ms / steps);
  }
  mesh.position.copy(to);
}

async function runZoo() {
  if (running || demo.active) return;
  running = true;
  fed = 0;
  const animals = level().animals;
  let failed = false;
  for (let n = 0; n < animals.length; n++) {
    currentAnimal = animals[n];
    if (n === 0) {
      rebuildQueue();
      fed = 0;
    }
    const item = queue[n];
    walker = item.mesh;
    item.state = 'judging';
    render();
    await moveMesh(item.mesh, DECISION, 520);
    const result = decide(currentAnimal, state.rules, state.elseFood);
    for (const check of result.checks) {
      activeBranch = 'check' + check.index;
      setFeedback((lang === 'zh' ? '正在检查第 ' : 'Checking rule ') + (check.index + 1) + (lang === 'zh' ? ' 条规则：' : ': ') + NAMES[lang][currentAnimal]);
      render();
      await wait(700);
      if (check.hit) break;
    }
    activeBranch = result.branch;
    const branchName = result.branch < 0 ? (lang === 'zh' ? '否则' : 'ELSE') : ((lang === 'zh' ? '如果 ' : 'IF ') + (result.branch + 1));
    setFeedback((lang === 'zh' ? '执行' : 'Running ') + branchName + (lang === 'zh' ? '，投出' : ', drops ') + FOOD[lang][result.food] + (lang === 'zh' ? '。动物走向这扇门。' : '. The animal walks to that gate.'));
    const gate = gates[result.food];
    render();
    sound.tone(result.ok ? 640 : 180, 0.12);
    if (gate && walker) {
      const keeperHome = keeperMesh.position.clone();
      const feedSpot = new THREE.Vector3(gate.position.x + (gate.position.x < 0 ? 1.15 : -1.15), 0, gate.position.z + 1.55);
      keeperMesh.userData.arm.rotation.x = -1.55;
      keeperMesh.userData.arm.rotation.z = gate.position.x < keeperHome.x ? 0.35 : -0.35;
      await Promise.all([
        moveMesh(walker, new THREE.Vector3(gate.position.x, 0, gate.position.z + 1.7), 900),
        moveMesh(keeperMesh, feedSpot, 700),
      ]);
      await wait(350);
      keeperMesh.userData.arm.rotation.x = 0;
      keeperMesh.userData.arm.rotation.z = 0;
      await moveMesh(keeperMesh, keeperHome, 420);
    } else {
      await wait(1100);
    }
    await wait(280);
    if (!result.ok) {
      failed = true;
      setFeedback(lang === 'zh'
        ? NAMES.zh[currentAnimal] + '吃到的不是它该吃的。停在' + branchName + '。下一步改规则，再点「营业」。'
        : NAMES.en[currentAnimal] + ' got the wrong food. Stopped at ' + branchName + '. Next, fix the rules.');
      break;
    }
    fed += 1;
    item.state = 'fed';
    const mark = happyMark();
    item.mesh.add(mark);
    const zoneIndex = queue.filter((q) => q.state === 'fed' && q !== item && q.food === result.food).length;
    item.food = result.food;
    await moveMesh(item.mesh, zoneSpot(result.food, zoneIndex), 480);
  }
  running = false;
  if (!failed) {
    state.solved = true;
    if (!state.completed.includes(state.level)) state.completed.push(state.level);
    state.unlocked = Math.max(state.unlocked, Math.min(LEVELS.length - 1, state.level + 1));
    setFeedback(lang === 'zh' ? '这一队都吃对了。下一步进入下一关。' : 'Every animal was fed correctly. Next level.');
    if (state.level === LEVELS.length - 1) $('#finale').hidden = false;
  }
  saveState();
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
  $('#demoNextBtn').textContent = i === 4 ? (lang === 'zh' ? '开始玩 ✓' : 'Start playing ✓') : (lang === 'zh' ? '下一步 →' : 'Next →');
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

$('#runBtn').addEventListener('click', runZoo);
$('#addRuleBtn').addEventListener('click', () => {
  if (running || demo.active || state.rules.length >= level().maxRules) return;
  state.rules.push({ c1: level().conds[0], food: level().foods[0] });
  setFeedback(lang === 'zh' ? '加了一条如果规则。下一步改它的条件和食物。' : 'Added an if rule. Next, set its condition and food.');
  render();
});
$('#resetBtn').addEventListener('click', () => {
  if (running) return;
  state.rules = cloneRules(level());
  state.elseFood = level().elseFood;
  state.solved = false;
  fed = 0; activeBranch = null; currentAnimal = null; queueLevel = -1;
  setFeedback(lang === 'zh' ? '规则回到本关开始的样子。下一步再改规则。' : 'Rules reset.');
  render();
});
$('#nextBtn').addEventListener('click', () => {
  if (!state.solved || state.level >= LEVELS.length - 1) return;
  state.level += 1;
  state.rules = cloneRules(level());
  state.elseFood = level().elseFood;
  state.solved = done(state.level);
  fed = 0; activeBranch = null; currentAnimal = null;
  setFeedback(lang === 'zh' ? '下一关。下一步检查规则，再点「营业」。' : 'Next level.');
  saveState();
  render();
});
$('#playAgainBtn').addEventListener('click', () => { state = freshState(); saveState(); render(); });
$('#demoBtn').addEventListener('click', () => demo.active ? stopDemo() : startDemo());
$('#demoCloseBtn').addEventListener('click', stopDemo);
$('#demoPrevBtn').addEventListener('click', () => { if (demo.step > 0) applyDemoStep(demo.step - 1); });
$('#demoNextBtn').addEventListener('click', () => { if (demo.step >= 4) stopDemo(); else applyDemoStep(demo.step + 1); });
$('#soundBtn').addEventListener('click', () => { sound.muted = !sound.muted; render(); });
$('#langBtn').addEventListener('click', () => window.cool.preferences.toggleLang());
$('#themeBtn').addEventListener('click', () => window.cool.preferences.toggleTheme());
window.cool.bindI18n({ zh: { doc: '如果动物园 · KidsLab', back: '返回平台', title: '如果动物园', guidedDemo: '完整演示' }, en: { doc: 'If Zoo · KidsLab', back: 'Back to platform', title: 'If Zoo', guidedDemo: 'Full demo' } }, {
  onChange({ lang: nextLang, theme }) {
    lang = nextLang === 'en' ? 'en' : 'zh';
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    $('#langBtn').textContent = lang === 'zh' ? 'EN' : '中';
    $('#themeBtn').textContent = theme === 'light' ? '🌙' : '☀️';
    if (demo.active) applyDemoStep(demo.step);
    render();
  },
});
state.feedback = lang === 'zh' ? '动物园开门了。下一步先看规则，再点「营业」。' : 'The zoo is open. Next, read the rules, then open.';
resize();
render();
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  keeperMesh.position.y = Math.sin(now / 700) * 0.015;
  
  renderer.render(scene, camera);
  placeLabels();
}
window.addEventListener('resize', resize);
requestAnimationFrame(frame);
