import * as THREE from 'three';
import { BITS, DECODE_ROUNDS, MESSAGE, signalValue, bitsForValue, toggleBit, checkSend, checkDecode, binaryText } from './model.mjs';

const $ = (s) => document.querySelector(s);
const STORAGE_KEY = 'kidslab.binary-lighthouse';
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
scene.background = new THREE.Color(0x8ec4e6);
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 160);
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
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), mat(color));
  m.position.set(x, y, z); parent.add(m); return m;
}

scene.add(new THREE.HemisphereLight(0xfff6e4, 0x3d6f8a, 1.05));
const key = new THREE.DirectionalLight(0xfff1d0, 1.15);
key.position.set(-3, 9, 5);
scene.add(key);
const topLight = new THREE.PointLight(0xffe2a8, 0.7, 18);
topLight.position.set(0, 6, 2);
scene.add(topLight);

const sea = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), mat(0x2f78a8, { roughness: 0.35, metalness: 0.08 }));
sea.rotation.x = -Math.PI / 2;
world.add(sea);
const island = cylinder(world, 4.6, 5.2, 0.45, 0xd8c48a, -0.6, 0.16, -0.4, 24);
const grass = cylinder(world, 4.2, 4.5, 0.12, 0x6aa85a, -0.6, 0.42, -0.4, 24);
box(world, 36, 7, 0.3, 0x9fd0ea, 0, 3.4, -8.2);
sphere(world, 0.48, 0xffe08a, -5.2, 5.2, -7.2, { emissive: 0xffc857, emissiveIntensity: 0.65 });

// lighthouse
cylinder(world, 0.85, 1.15, 3.4, 0xf7f3ea, -0.4, 2.1, -1.1, 20);
for (const [y, r, color] of [[0.85, 1.12, 0xc4493a], [1.35, 1.06, 0xf7f3ea], [1.85, 1.01, 0xc4493a], [2.35, 0.96, 0xf7f3ea], [2.85, 0.91, 0xc4493a], [3.35, 0.87, 0xf7f3ea]] ) {
  cylinder(world, r, r + 0.02, 0.32, color, -0.4, y, -1.1, 20);
}
cylinder(world, 2.15, 2.15, 0.16, 0x5c4636, -0.35, 3.85, -0.7, 24);
// glass lantern room joins the gallery to the red roof
cylinder(world, 1.02, 1.08, 0.95, 0x9fd8f2, -0.4, 4.38, -1.05, 18, { transparent: true, opacity: 0.55 });
cylinder(world, 1.08, 1.08, 0.08, 0x6b4a32, -0.4, 3.94, -1.05, 18);
cylinder(world, 1.05, 1.05, 0.08, 0x6b4a32, -0.4, 4.84, -1.05, 18);
for (const a of [0.4, 1.9, 3.5, 5.0]) {
  cylinder(world, 0.035, 0.035, 0.92, 0x5c4636, -0.4 + Math.cos(a) * 1.02, 4.38, -1.05 + Math.sin(a) * 1.02, 8);
}
sphere(world, 0.22, 0xffe08a, -0.4, 4.35, -1.05, { emissive: 0xffc857, emissiveIntensity: 0.8 });
cone(world, 1.22, 0.72, 0xc4493a, -0.4, 5.22, -1.05);
box(world, 0.42, 0.7, 0.08, 0x6b4a32, -0.4, 0.85, -0.05);

const lampMeshes = [];
const lampXs = [-2.15, -1.25, -0.35, 0.55, 1.45];
lampXs.forEach((x, i) => {
  const lamp = new THREE.Group();
  cylinder(lamp, 0.16, 0.18, 0.12, 0x5c4636, 0, 0, 0);
  const bulb = sphere(lamp, 0.2, 0x6d6258, 0, 0.22, 0);
  lamp.userData.bulb = bulb;
  lamp.position.set(x, 3.95, -0.15);
  world.add(lamp);
  lampMeshes.push(lamp);
  cylinder(world, 0.03, 0.03, 0.18, 0x5c4636, x, 3.9, -0.55);
});

function keeper() {
  const g = new THREE.Group();
  for (const x of [-0.11, 0.11]) {
    cylinder(g, 0.07, 0.08, 0.4, 0x2f4a6d, x, 0.22, 0);
    box(g, 0.15, 0.08, 0.22, 0x3a2a22, x, 0.04, 0.04);
  }
  cylinder(g, 0.24, 0.28, 0.58, 0x1f4e79, 0, 0.7, 0);
  box(g, 0.42, 0.16, 0.08, 0xf0c36a, 0, 0.78, 0.22);
  const armL = cylinder(g, 0.055, 0.06, 0.38, 0x1f4e79, -0.3, 0.74, 0.02);
  armL.rotation.z = 0.5;
  const armR = new THREE.Group();
  armR.position.set(0.28, 0.92, 0.04);
  cylinder(armR, 0.055, 0.06, 0.34, 0x1f4e79, 0, -0.14, 0);
  cylinder(armR, 0.08, 0.1, 0.16, 0xf0c36a, 0.02, -0.38, 0.06, 12, { emissive: 0xffc857, emissiveIntensity: 0.45 });
  g.add(armR);
  sphere(g, 0.2, 0xf1c7a4, 0, 1.16, 0);
  sphere(g, 0.03, 0x1d1a22, -0.06, 1.18, 0.16);
  sphere(g, 0.03, 0x1d1a22, 0.06, 1.18, 0.16);
  cylinder(g, 0.22, 0.24, 0.1, 0x1d3557, 0, 1.36, 0);
  cylinder(g, 0.14, 0.16, 0.16, 0x1d3557, 0, 1.48, 0);
  g.userData.arm = armR;
  world.add(g);
  return g;
}
const keeperMesh = keeper();
keeperMesh.position.set(-2.5, 0.42, 1.1);

const boat = new THREE.Group();
box(boat, 1.5, 0.28, 0.62, 0xc4493a, 0, 0.2, 0);
box(boat, 1.2, 0.16, 0.46, 0xf4efe6, 0, 0.38, 0);
cylinder(boat, 0.04, 0.04, 0.9, 0x6b4a32, 0.1, 0.85, 0);
const sail = box(boat, 0.06, 0.7, 0.55, 0xf7f1e4, 0.16, 0.9, 0.1);
boat.position.set(4.15, 0.02, 2.35);
world.add(boat);

// dock and foreground harbor props
box(world, 3.2, 0.16, 1.3, 0xb08958, 2.3, 0.42, 1.3);
for (const x of [1.1, 2.3, 3.5]) cylinder(world, 0.08, 0.1, 0.5, 0x6b4a32, x, 0.22, 1.85);
for (const x of [1.3, 3.3]) {
  cylinder(world, 0.12, 0.14, 0.42, 0x4a5560, x, 0.7, 1.15);
  cylinder(world, 0.16, 0.16, 0.06, 0x4a5560, x, 0.92, 1.15);
}
const rope = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.06, 8, 18), mat(0xc9a36a));
rope.rotation.x = Math.PI / 2;
rope.position.set(-3.6, 0.5, 2.3);
world.add(rope);
cylinder(world, 0.28, 0.32, 0.42, 0x3f6f9a, -2.6, 0.64, 2.5);
cylinder(world, 0.22, 0.26, 0.36, 0xc46a4a, 4.3, 0.6, 2.2);
for (const [x, z] of [[-4.6, -2.6], [3.8, -3.2]]) {
  sphere(world, 0.35, 0x8d99a6, x, 0.4, z);
}

const labels = [];
function addLabel() {
  const node = document.createElement('div');
  node.className = 'scene-label';
  $('#labels').append(node);
  const label = { node, getPos: () => new THREE.Vector3(), visible: true };
  labels.push(label);
  return label;
}
const bitLabels = BITS.map(() => { const label = addLabel(); label.node.classList.add("bit-label"); return label; });
const sumLabel = addLabel();
const keeperLabel = addLabel();
const boatLabel = addLabel();
const dockLabel = addLabel();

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
  if (bitLabels.length) {
    const tops = bitLabels.map((label) => parseFloat(label.node.style.top) || 0);
    let row = Math.min(...tops);
    if (innerWidth > 960) {
      const roof = screenPoint(new THREE.Vector3(-0.4, 5.7, -1.05));
      row = Math.min(row, roof.y - 18);
    }
    const xs = bitLabels.map((label) => parseFloat(label.node.style.left) || 0);
    const mid = (Math.min(...xs) + Math.max(...xs)) / 2;
    const gap = innerWidth <= 960 ? 46 : 62;
    bitLabels.forEach((label, i) => {
      label.node.style.top = row + 'px';
      label.node.style.left = (mid + (i - 2) * gap) + 'px';
    });
  }
}
function applyCamera() {
  const portrait = innerWidth <= 960;
  const area = availableArea();
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  keeperMesh.scale.setScalar(portrait ? 1.35 : 1);
  const dir = new THREE.Vector3(0.05, 0.38, 1).normalize();
  const pts = [];
  const push = (x, y, z) => pts.push(new THREE.Vector3(x, y, z));
  push(-4.4, 0.2, 2.6); push(4.6, 1.2, 2.4); push(-3.6, 4.8, -1.4); push(2.2, 5.3, -1.4);
  push(-5.2, 5.4, -6.4); push(5.2, -0.3, 3.2); push(4.2, -0.4, 3.4); push(-3.8, 0.3, 3.1);
  const target = new THREE.Vector3(0, portrait ? 1.6 : 1.8, 0.2);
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
  setDist(high * (portrait ? 1.16 : 1.0));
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

const MISSIONS = {
  zh: [
    { kicker: '第 1 关', title: '用灯光发送数字 19', prompt: '五盏灯从左到右是 16、8、4、2、1。亮灯是 1，灭灯是 0。亮着的位值加起来就是信号。' },
    { kicker: '第 2 关', title: '读懂三艘船的灯语', prompt: '来船的灯已经亮好。只把亮着的位值相加，再选出这个数。' },
    { kicker: '第 3 关', title: '把 SOS 编成三组灯语', prompt: 'A=1，B=2，一直到 Z=26。按当前字母的编号点亮对应的灯。' },
  ],
  en: [
    { kicker: 'Level 1', title: 'Send the number 19 with light', prompt: 'The five lamps are 16, 8, 4, 2, and 1. Lit is 1, dark is 0. Add the lit place values.' },
    { kicker: 'Level 2', title: 'Read three ships’ signals', prompt: 'The ship lamps are already set. Add only the lit place values, then choose that number.' },
    { kicker: 'Level 3', title: 'Encode SOS as three signals', prompt: 'A=1, B=2, through Z=26. Light the lamps for the current letter number.' },
  ],
};
const DEMO = {
  zh: [
    { title: '这是一座信号灯塔', what: '守塔人用五盏灯给海上的船发信号。船看懂信号才会靠港。', how: '先看灯塔、守塔人和码头。下一步了解每盏灯的位值。' },
    { title: '每盏灯有自己的位值', what: '从左到右，五盏灯代表 16、8、4、2、1。', how: '灯上标着位值。下一步看亮和灭表示什么。' },
    { title: '亮是 1，灭是 0', what: '亮着的灯算 1，要把它的位值加进去。灭掉的灯算 0，不加。', how: '点一盏灯可以切换亮灭。灯塔旁会显示当前加起来的结果。' },
    { title: '信号对了，船才靠港', what: '当前信号等于港口要的数字时，船会驶向码头。', how: '第一关要发出指定数字。不对就改灯，再发送。' },
    { title: '灯语也能表示字母', what: '按 A=1 到 Z=26 的约定，字母可以编成一组亮灭。', how: '第二关读来船灯语，第三关把字母编成灯语。看完就可以开始玩。' },
  ],
  en: [
    { title: 'This is a signal lighthouse', what: 'The keeper uses five lamps to signal ships. A ship docks only when it reads the right signal.', how: 'Look at the lighthouse, the keeper, and the dock. Next, see each lamp’s place value.' },
    { title: 'Each lamp has a place value', what: 'From left to right, the five lamps stand for 16, 8, 4, 2, and 1.', how: 'Each lamp is labeled with its value. Next, see what on and off mean.' },
    { title: 'On is 1, off is 0', what: 'A lit lamp counts as 1, so add its place value. A dark lamp counts as 0.', how: 'Tap a lamp to switch it. The lighthouse shows the current sum.' },
    { title: 'The ship docks on the right signal', what: 'When the current signal matches the harbor number, the boat sails to the dock.', how: 'Level 1 asks for a target number. If it is wrong, change the lamps and send again.' },
    { title: 'Light patterns can stand for letters', what: 'With A=1 through Z=26, a letter can be written as a pattern of lights.', how: 'Level 2 reads incoming signals. Level 3 encodes letters. Then start playing.' },
  ],
};

function freshState() {
  return { level: 0, unlocked: 0, completed: [], bits: [], decodeRound: 0, letterIndex: 0, solved: false, docked: false, feedback: '' };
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
    try { localStorage.setItem('kidslab.progress.binary-lighthouse', JSON.stringify({ status: 'completed' })); } catch {}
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

function shownBits() {
  if (state.level === 1) return bitsForValue(DECODE_ROUNDS[Math.min(state.decodeRound, DECODE_ROUNDS.length - 1)].value);
  return state.bits;
}
function currentValue() { return signalValue(shownBits()); }

function targetText() {
  if (state.level === 0) return '19';
  if (state.level === 1) return zh() ? '读灯语' : 'Read';
  const item = MESSAGE[Math.min(state.letterIndex, MESSAGE.length - 1)];
  return item.letter + ' = ' + item.value;
}

function paintLamps() {
  const bits = shownBits();
  lampMeshes.forEach((lamp, i) => {
    const on = bits.includes(BITS[i]);
    lamp.userData.bulb.material.color.set(on ? 0xffe08a : 0x6d6258);
    lamp.userData.bulb.material.emissive = lamp.userData.bulb.material.emissive || new THREE.Color(0x000000);
    lamp.userData.bulb.material.emissive.set(on ? 0xffb000 : 0x000000);
    lamp.userData.bulb.material.emissiveIntensity = on ? 0.95 : 0;
  });
  const portraitBoat = innerWidth <= 960;
  boat.scale.setScalar(portraitBoat ? 0.78 : 1);
  boat.position.set(portraitBoat ? (state.docked ? 1.6 : 1.1) : (state.docked ? 4.0 : 4.15), portraitBoat ? 0.18 : 0.02, portraitBoat ? (state.docked ? 5.3 : 5.7) : (state.docked ? 2.05 : 2.35));
}

function renderPanel() {
  const actions = $('#actions');
  const choices = $('#choiceList');
  const orders = $('#orderList');
  actions.innerHTML = '';
  choices.innerHTML = '';
  orders.innerHTML = '';
  const send = button(state.level === 1 ? (zh() ? '确认读数' : 'Confirm') : (zh() ? '发送信号' : 'Send signal'), { id: 'actionBtn' }, 'action');
  send.disabled = running || state.level === 1;
  send.hidden = state.level === 1;
  send.addEventListener('click', transmit);
  const reset = button(zh() ? '重新开始' : 'Restart', { id: 'resetBtn' });
  reset.addEventListener('click', () => resetLevel());
  const next = button(zh() ? '下一班' : 'Next shift', { id: 'nextBtn' }, 'action');
  next.hidden = !(state.solved && state.level < 2);
  next.addEventListener('click', goNext);
  actions.append(send, reset, next);

  if (state.level !== 1) {
    BITS.forEach((bit) => {
      const on = state.bits.includes(bit);
      const b = button(bit + ' · ' + (on ? '1' : '0'), { 'data-bit': String(bit) });
      if (on) b.classList.add('is-selected');
      b.addEventListener('click', () => {
        if (running || demo.active || state.level === 1) return;
        state.bits = [...toggleBit(state.bits, bit)];
        state.docked = false;
        const value = signalValue(state.bits);
        setFeedback(zh() ? '当前信号是 ' + value + '。下一步继续点灯，或发送信号。' : 'The signal is ' + value + '. Next, change lamps or send.');
        sound.tone(on ? 280 : 420, 0.06);
        render();
      });
      choices.append(b);
    });
  } else {
    const round = DECODE_ROUNDS[Math.min(state.decodeRound, DECODE_ROUNDS.length - 1)];
    round.options.forEach((option) => {
      const b = button(String(option), { 'data-answer': String(option) });
      b.addEventListener('click', () => chooseAnswer(option));
      choices.append(b);
    });
  }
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

function render() {
  const m = MISSIONS[lang][state.level];
  $('#missionKicker').textContent = m.kicker;
  $('#missionTitle').textContent = m.title;
  $('#missionPrompt').textContent = m.prompt;
  $('#status').textContent = state.feedback || (zh() ? '点灯塔上的灯，组成要发送的信号。' : 'Tap the lighthouse lamps to build a signal.');
  const bits = shownBits();
  const lit = BITS.filter((bit) => bits.includes(bit));
  $('#readA').textContent = lit.length ? lit.join('+') : '0';
  $('#readB').textContent = String(currentValue());
  $('#readC').textContent = targetText();
  $('#soundBtn').textContent = sound.muted ? '🔇' : '🔊';
  $('#finale').hidden = !(state.completed.includes(2) && state.level === 2 && state.solved && !demo.active);
  $('#finalTitle').textContent = zh() ? '秘密信穿过暴风雨！' : 'The secret message got through!';
  $('#finalText').textContent = zh() ? '亮灯是 1，灭灯是 0。亮着的位值相加，就是这组灯语的数。' : 'Lit is 1 and dark is 0. Add the lit place values to read the signal.';
  renderPanel();
  renderNav();
  paintLamps();
  bitLabels.forEach((label, i) => {
    const on = bits.includes(BITS[i]);
    label.visible = true;
    label.node.textContent = BITS[i] + ' · ' + (on ? '1' : '0');
    label.getPos = () => lampMeshes[i].position.clone().add(new THREE.Vector3(0, innerWidth <= 960 ? 1.85 : 2.1, 0.15));
  });
  sumLabel.visible = true;
  sumLabel.node.textContent = (zh() ? '合计 ' : 'Sum ') + currentValue();
  sumLabel.getPos = () => new THREE.Vector3(-0.4, 5.45, -1.0);
  keeperLabel.visible = true;
  keeperLabel.node.textContent = zh() ? '守塔人' : 'Keeper';
  keeperLabel.getPos = () => keeperMesh.position.clone().add(new THREE.Vector3(0, 1.85 * keeperMesh.scale.y, 0));
  boatLabel.visible = true;
  boatLabel.node.textContent = zh() ? '来船' : 'Ship';
  boatLabel.getPos = () => boat.position.clone().add(new THREE.Vector3(0.15, innerWidth <= 960 ? 1.15 : 1.7, 0));
  dockLabel.visible = true;
  dockLabel.node.textContent = zh() ? '码头' : 'Dock';
  dockLabel.getPos = () => new THREE.Vector3(2.3, 1.15, 1.3);
  placeLabels();
  if (innerWidth <= 960) {
    const tops = bitLabels.map((label) => parseFloat(label.node.style.top) || 0);
    const row = Math.min(...tops);
    const xs = bitLabels.map((label) => parseFloat(label.node.style.left) || 0);
    const mid = (Math.min(...xs) + Math.max(...xs)) / 2;
    bitLabels.forEach((label, i) => {
      label.node.style.top = row + 'px';
      label.node.style.left = (mid + (i - 2) * 46) + 'px';
    });
  }
}

function resetLevel(keep) {
  if (running) return;
  state.bits = [];
  state.decodeRound = 0;
  state.letterIndex = 0;
  state.solved = state.completed.includes(state.level);
  state.docked = false;
  if (keep !== true) setFeedback(zh() ? '这一班重新开始。下一步点灯，组成信号。' : 'Shift reset. Next, tap lamps to build a signal.');
  else setFeedback(zh() ? '进入这一班。下一步按任务说明操作。' : 'Shift ready. Next, follow the task.');
  render();
}
function goNext() {
  if (!state.solved || state.level >= 2) return;
  state.level += 1;
  state.unlocked = Math.max(state.unlocked, state.level);
  resetLevel(true);
  saveState();
}

function finishLevel(message) {
  state.solved = true;
  state.docked = true;
  if (!state.completed.includes(state.level)) state.completed.push(state.level);
  state.unlocked = Math.max(state.unlocked, Math.min(2, state.level + 1));
  setFeedback(message);
  saveState();
  render();
}

function transmit() {
  if (running || demo.active || state.level === 1) return;
  if (state.level === 0) {
    const result = checkSend(state.bits, 19);
    if (!result.ok) {
      state.docked = false;
      setFeedback(zh() ? '现在是 ' + result.value + '，还不是港口要的信号。检查亮灯的位值，再发送一次。' : 'This signal is ' + result.value + ', not the harbor signal. Check the lit place values and send again.');
      sound.tone(180, 0.12);
      render();
      return;
    }
    finishLevel(zh() ? '货船收到 19！船按正确信号靠港。下一步进入下一班。' : 'The cargo ship received 19 and docked. Next shift.');
    sound.tone(620, 0.12);
    return;
  }
  const target = MESSAGE[state.letterIndex];
  const result = checkSend(state.bits, target.value);
  if (!result.ok) {
    state.docked = false;
    setFeedback(zh() ? target.letter + ' 现在是 ' + result.value + '，还不是这个字母的编号。把编号拆成位值，再发送。' : target.letter + ' is ' + result.value + ', not this letter number. Split the number into place values and send again.');
    sound.tone(180, 0.12);
    render();
    return;
  }
  state.letterIndex += 1;
  state.bits = [];
  if (state.letterIndex >= MESSAGE.length) {
    finishLevel(zh() ? '秘密信穿过暴风雨！SOS 已完整送达。' : 'The secret message got through. SOS is complete.');
  } else {
    state.docked = true;
    setFeedback(zh() ? target.letter + ' 已送达。下一步给下一个字母点灯。' : target.letter + ' was delivered. Next, light the next letter.');
    render();
  }
}

function chooseAnswer(answer) {
  if (running || demo.active || state.level !== 1) return;
  const round = DECODE_ROUNDS[state.decodeRound];
  const result = checkDecode(answer, round);
  if (!result.ok) {
    setFeedback(zh() ? answer + ' 还不是这组灯语的值。只加亮着的位值，再选一次。' : answer + ' is not this signal yet. Add only the lit place values and choose again.');
    sound.tone(180, 0.12);
    render();
    return;
  }
  state.decodeRound += 1;
  if (state.decodeRound >= DECODE_ROUNDS.length) {
    finishLevel(zh() ? '来船全部识别！三艘船都按灯语靠港。下一步进入下一班。' : 'All incoming ships were read and docked. Next shift.');
  } else {
    setFeedback(zh() ? '读对了。下一步读下一艘船的灯语。' : 'Correct. Next, read the next ship.');
    render();
  }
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
  state.bits = i >= 2 ? [8] : [];
  state.docked = false;
  render();
}

$('#playAgainBtn').addEventListener('click', () => { state = freshState(); saveState(); render(); });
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
  zh: { doc: '二进制灯塔 · KidsLab', back: '返回平台', title: '二进制灯塔', guidedDemo: '完整演示' },
  en: { doc: 'Binary Lighthouse · KidsLab', back: 'Back to platform', title: 'Binary Lighthouse', guidedDemo: 'Full demo' },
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
state.feedback = zh() ? '点灯塔上的灯，组成要发送的信号。' : 'Tap the lighthouse lamps to build a signal.';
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
