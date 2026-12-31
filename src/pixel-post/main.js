import * as THREE from 'three';
import { STAMP, STAMP_BITS, RECEIVE_ROWS, RLE_TASKS, stampIndexes, checkStamp, checkRow, rowBits, encodeRle, checkRle } from './model.mjs';

const $ = (s) => document.querySelector(s);
const STORAGE_KEY = 'kidslab.pixel-post';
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
scene.background = new THREE.Color(0xf3d7b0);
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

scene.add(new THREE.HemisphereLight(0xfff6e4, 0x8a6238, 1.15));
const key = new THREE.DirectionalLight(0xfff1d0, 1.2);
key.position.set(-3, 8, 6);
scene.add(key);

const floor = new THREE.Mesh(new THREE.PlaneGeometry(28, 20), mat(0xc9844a));
floor.rotation.x = -Math.PI / 2;
world.add(floor);
box(world, 16, 3.2, 0.3, 0xf6e2c4, -0.4, 1.6, -3.4);
box(world, 16, 0.18, 0.3, 0xb5523a, -0.4, 3.25, -3.3);
box(world, 7.4, 1.05, 2.2, 0x8d5a32, -0.2, 0.55, 0.6);
box(world, 7.6, 0.12, 2.4, 0xd7a15a, -0.2, 1.12, 0.6);

function person(parent, x, z, coat, hat, pants) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  for (const lx of [-0.12, 0.12]) {
    cylinder(g, 0.075, 0.08, 0.42, pants || 0x2f3d55, lx, 0.28, 0, 10);
    box(g, 0.16, 0.1, 0.26, 0x3a2a22, lx, 0.05, 0.05);
  }
  cylinder(g, 0.24, 0.28, 0.58, coat, 0, 0.78, 0);
  box(g, 0.42, 0.16, 0.28, coat, 0, 0.52, 0);
  sphere(g, 0.24, 0xf0c7a0, 0, 1.28, 0);
  sphere(g, 0.035, 0x1d1a22, -0.08, 1.32, 0.2);
  sphere(g, 0.035, 0x1d1a22, 0.08, 1.32, 0.2);
  cylinder(g, 0.28, 0.28, 0.08, hat, 0, 1.5, 0);
  cylinder(g, 0.17, 0.18, 0.16, hat, 0, 1.6, 0);
  const armL = cylinder(g, 0.06, 0.065, 0.46, coat, -0.32, 0.82, 0.02, 10);
  armL.rotation.z = 0.35;
  const armR = cylinder(g, 0.06, 0.065, 0.46, coat, 0.32, 0.82, 0.02, 10);
  armR.rotation.z = -0.35;
  sphere(g, 0.07, 0xf0c7a0, -0.4, 0.6, 0.04);
  sphere(g, 0.07, 0xf0c7a0, 0.4, 0.6, 0.04);
  parent.add(g);
  return g;
}
const clerk = person(world, -3.55, 2.45, 0x2f6f8f, 0x1f3d55, 0x24344c);
box(clerk, 0.46, 0.5, 0.06, 0x245a78, 0, 0.78, 0.16);
box(clerk, 0.16, 0.12, 0.04, 0xf0d36a, 0, 0.98, 0.2);
box(clerk, 0.28, 0.36, 0.16, 0xc4493a, -0.48, 0.62, 0.08);
box(clerk, 0.34, 0.26, 0.22, 0xc4493a, 0.62, 0.42, 0.18);
const visitor = person(world, 3.7, 2.45, 0xd9783a, 0x6b3a22, 0x5a4636);
box(visitor, 0.32, 0.26, 0.2, 0xf4efe6, 0.48, 0.55, 0.12);
box(visitor, 0.34, 0.04, 0.22, 0xc4493a, 0.48, 0.7, 0.12);

// parcel scale
cylinder(world, 0.28, 0.32, 0.08, 0x8d99a6, -2.35, 1.22, 0.95, 16);
cylinder(world, 0.06, 0.06, 0.28, 0x6d7782, -2.35, 1.38, 0.95, 10);
box(world, 0.62, 0.06, 0.42, 0xd9dee6, -2.35, 1.54, 0.95);
box(world, 0.36, 0.22, 0.28, 0xc9a36a, -2.35, 1.68, 0.95);
// stamp album
box(world, 0.62, 0.08, 0.46, 0x7a3e6a, 2.15, 1.22, 1.0);
box(world, 0.56, 0.04, 0.4, 0xfff8ee, 2.15, 1.28, 1.0);
box(world, 0.16, 0.02, 0.18, 0xc4493a, 2.02, 1.31, 1.0);
box(world, 0.16, 0.02, 0.18, 0x2f6f8f, 2.28, 1.31, 1.0);
cylinder(world, 0.22, 0.26, 0.5, 0x3f6f9a, 3.6, 0.28, 0.4);
box(world, 0.9, 1.3, 0.35, 0xb5523a, -4.6, 0.7, -1.6);
box(world, 0.7, 0.18, 0.08, 0xf4efe6, -4.6, 0.85, -1.4);

const CELL = 0.36;
const board = new THREE.Group();
board.position.set(-0.15, 1.22, -0.15);
world.add(board);
box(board, 8 * CELL + 0.28, 8 * CELL + 0.28, 0.12, 0x6b4226, 0, 4 * CELL, -0.08);
const cells = [];
const digitTextures = {};
function digitTexture(text, dark) {
  const keyName = text + (dark ? 'd' : 'l');
  if (digitTextures[keyName]) return digitTextures[keyName];
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = dark ? '#243044' : '#f7f1e4';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = dark ? '#f7f1e4' : '#5c4636';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 32, 36);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  digitTextures[keyName] = tex;
  return tex;
}
for (let i = 0; i < 64; i++) {
  const col = i % 8;
  const row = Math.floor(i / 8);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(CELL - 0.04, CELL - 0.04, 0.08), mat(0xf7f1e4));
  mesh.position.set((col - 3.5) * CELL, (7.5 - row) * CELL, 0.04);
  mesh.userData.index = i;
  board.add(mesh);
  cells.push(mesh);
}
const sample = new THREE.Group();
sample.position.set(-3.55, 2.15, -1.7);
world.add(sample);
box(sample, 1.7, 1.7, 0.08, 0xfff8ee, 0, 0.85, 0);
const sampleCells = [];
for (let i = 0; i < 64; i++) {
  const col = i % 8;
  const row = Math.floor(i / 8);
  const mesh = box(sample, 0.16, 0.16, 0.04, STAMP_BITS[i] === '1' ? 0xc4493a : 0xf3e6d4, (col - 3.5) * 0.18, 1.48 - row * 0.18, 0.06);
  sampleCells.push(mesh);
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
const boardLabel = addLabel();
const sampleLabel = addLabel();
const clerkLabel = addLabel();
const codeLabel = addLabel();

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
}
function applyCamera() {
  const portrait = innerWidth <= 960;
  const area = availableArea();
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  const dir = new THREE.Vector3(0.08, 0.28, 1).normalize();
  const pts = [];
  const push = (x, y, z) => pts.push(new THREE.Vector3(x, y, z));
  push(-4.8, 0.1, 2.2); push(4.4, 0.2, 2.4); push(-4.6, 3.6, -2.2); push(3.2, 4.4, -1.2);
  push(-1.8, 4.3, 0.2); push(1.6, 4.3, 0.2); push(-3.6, 3.9, -1.4);
  const target = new THREE.Vector3(-0.3, portrait ? 1.8 : 1.9, 0);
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
  setDist(high * (portrait ? 1.02 : 1.0));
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

function freshState() {
  return { level: 0, unlocked: 0, completed: [], painted: [], receiveRound: 0, row: [], doneRows: [], rleRound: 0, solved: false, feedback: '' };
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
    try { localStorage.setItem('kidslab.progress.pixel-post', JSON.stringify({ status: 'completed' })); } catch {}
    window.cool?.complete?.();
  }
}
function setFeedback(text) { state.feedback = text; $('#status').textContent = text; }

let demo = { active: false, step: 0, snapshot: null };
function button(text, attrs, cls = 'secondary') {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = cls;
  b.textContent = text;
  Object.entries(attrs || {}).forEach(([k, v]) => b.setAttribute(k, v));
  return b;
}

function paintedSet() { return new Set(state.painted); }
function currentGridBits() {
  if (state.level === 0) return Array.from({ length: 64 }, (_, i) => (state.painted.includes(i) ? '1' : '0')).join('');
  if (state.level === 1) {
    const rows = state.doneRows.slice();
    const current = rowBits(state.row);
    while (rows.length < 3) rows.push(rows.length === state.receiveRound ? current : '00000000');
    return rows.join('') + '0'.repeat(40);
  }
  const task = RLE_TASKS[Math.min(state.rleRound, RLE_TASKS.length - 1)];
  return task.bits + task.bits + task.bits + task.bits + task.bits + task.bits + task.bits + task.bits;
}

function paintBoard() {
  const bits = currentGridBits();
  cells.forEach((mesh, i) => {
    const on = bits[i] === '1';
    mesh.material.map = digitTexture(on ? '1' : '0', on);
    mesh.material.color.set(0xffffff);
    mesh.userData.on = on;
    mesh.material.needsUpdate = true;
  });
  sample.visible = state.level === 0;
}

const MISSIONS = {
  zh: [
    { kicker: '第 1 关', title: '复制心形邮票', prompt: '每个格子是一个像素。涂上的格子记 1，空白记 0。对照左边的样张，把心形复制到大格子上。' },
    { kicker: '第 2 关', title: '把 0 和 1 还原成图', prompt: '电报按行送来 0 和 1。1 涂成深色，0 保持空白。三行拼起来就是一只小猫。' },
    { kicker: '第 3 关', title: '用行程长度压缩电报', prompt: '连续相同的数字可以写成“次数×数字”。例如 00001111 是 4×0 · 4×1。选出和这一行相符的编码。' },
  ],
  en: [
    { kicker: 'Level 1', title: 'Copy the heart stamp', prompt: 'Each cell is a pixel. A painted cell is 1 and a blank cell is 0. Copy the heart from the sample.' },
    { kicker: 'Level 2', title: 'Turn 0s and 1s back into a picture', prompt: 'The telegram arrives row by row. Paint 1 dark and leave 0 blank. Three rows make a cat.' },
    { kicker: 'Level 3', title: 'Compress the telegram with run lengths', prompt: 'A run of the same digit can be written as count × value. For example, 00001111 is 4×0 · 4×1.' },
  ],
};
const DEMO = {
  zh: [
    { title: '这是一间像素邮局', what: '邮局只能寄数字。墙上的大格子是一张 8×8 的像素纸。', how: '先看邮递员、样张和大格子。下一步了解每个格子怎样变成数字。' },
    { title: '每个格子是一个像素', what: '像素是网格里有固定位置的小格。涂上记 1，空白记 0。', how: '点一个格子就会切换 0 和 1。格子上直接写出这个数字。' },
    { title: '按同样的顺序读出图像', what: '从左到右、从上到下，把 0 和 1 排成一串，就能把图变成电报。', how: '第一关对照心形样张涂格子。涂错了可以再点一次擦掉。' },
    { title: '数字也能还原成图', what: '收到 0 和 1 以后，按同一顺序涂回去，图像就会重新出现。', how: '第二关按每一行的电报涂色。三行合起来是小猫。' },
    { title: '重复的数字可以写短', what: '行程长度编码把连续重复写成“次数×数字”。变化太频繁时，它不一定更短。', how: '第三关选出和这一行相符的编码。看完就可以开始玩。' },
  ],
  en: [
    { title: 'This is a pixel post office', what: 'The office can only send digits. The big board is an 8×8 pixel sheet.', how: 'Look at the clerk, the sample, and the board. Next, see how a cell becomes a digit.' },
    { title: 'Each cell is a pixel', what: 'A pixel is a grid cell with a fixed place. Painted is 1, blank is 0.', how: 'Tap a cell to switch 0 and 1. The digit is written on the cell.' },
    { title: 'Read the picture in one order', what: 'Left to right, top to bottom, the 0s and 1s become a telegram.', how: 'Level 1 copies the heart. Tap again to erase a mistake.' },
    { title: 'Digits can become a picture again', what: 'Paint the received 0s and 1s in the same order and the picture returns.', how: 'Level 2 paints each telegram row. Three rows make a cat.' },
    { title: 'Repeated digits can be shortened', what: 'Run-length encoding writes a repeat as count × value. If values change often, it may not get shorter.', how: 'Level 3 chooses the matching code. Then you can start.' },
  ],
};

function renderPanel() {
  const actions = $('#actions');
  const choices = $('#choiceList');
  const orders = $('#orderList');
  actions.innerHTML = '';
  choices.innerHTML = '';
  orders.innerHTML = '';
  const actionName = state.level === 0 ? (zh() ? '交给邮递员' : 'Give to postie') : state.level === 1 ? (zh() ? '检查这一行' : 'Check this row') : (zh() ? '选择编码' : 'Choose a code');
  const act = button(actionName, { id: 'actionBtn' }, 'action');
  act.hidden = state.level === 2;
  act.addEventListener('click', runAction);
  const reset = button(zh() ? '重新开始' : 'Restart', { id: 'resetBtn' });
  reset.addEventListener('click', () => resetLevel());
  const next = button(zh() ? '下一站' : 'Next stop', { id: 'nextBtn' }, 'action');
  next.hidden = !(state.solved && state.level < 2);
  next.addEventListener('click', goNext);
  actions.append(act, reset, next);

  if (state.level < 2) {
    for (let i = 0; i < 64; i++) {
      if (state.level === 1) {
        const row = Math.floor(i / 8);
        if (row !== state.receiveRound && !state.solved) continue;
        if (state.solved && row > 2) continue;
      }
      const b = button('', { 'data-pixel': String(i), 'aria-label': (zh() ? '格子 ' : 'Cell ') + (i + 1) }, 'pixel-hit');
      b.addEventListener('click', () => toggleCell(i));
      choices.append(b);
    }
    choices.classList.add('pixel-bank');
  } else {
    choices.classList.remove('pixel-bank');
    const task = RLE_TASKS[Math.min(state.rleRound, RLE_TASKS.length - 1)];
    task.options.forEach((option) => {
      const b = button(option, { 'data-rle': option });
      b.addEventListener('click', () => chooseRle(option));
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
      if (demo.active || i > state.unlocked) return;
      state.level = i;
      resetLevel(true);
    });
    nav.append(b);
  }
}

function readout() {
  if (state.level === 0) {
    const bits = currentGridBits();
    return [String(state.painted.length), bits.slice(0, 8), zh() ? '心形邮票' : 'Heart'];
  }
  if (state.level === 1) {
    const row = RECEIVE_ROWS[Math.min(state.receiveRound, RECEIVE_ROWS.length - 1)];
    return [String(state.receiveRound + (state.solved ? 0 : 1)) + '/3', rowBits(state.row), row];
  }
  const task = RLE_TASKS[Math.min(state.rleRound, RLE_TASKS.length - 1)];
  return [String(state.rleRound + 1) + '/3', task.bits, zh() ? '选编码' : 'Pick code'];
}

function render() {
  const m = MISSIONS[lang][state.level];
  $('#missionKicker').textContent = m.kicker;
  $('#missionTitle').textContent = m.title;
  $('#missionPrompt').textContent = m.prompt;
  $('#status').textContent = state.feedback || (zh() ? '点格子，把心形邮票复制下来。' : 'Tap cells to copy the heart stamp.');
  const [a, b, c] = readout();
  $('#readA').textContent = a;
  $('#readB').textContent = b;
  $('#readC').textContent = c;
  $('#readALabel').textContent = state.level === 0 ? (zh() ? '已涂' : 'Painted') : (zh() ? '进度' : 'Progress');
  $('#readBLabel').textContent = zh() ? '当前编码' : 'Code';
  $('#readCLabel').textContent = zh() ? '目标' : 'Target';
  $('#soundBtn').textContent = sound.muted ? '🔇' : '🔊';
  $('#finale').hidden = !(state.completed.includes(2) && state.level === 2 && state.solved && !demo.active);
  $('#finalTitle').textContent = zh() ? '电报费砍半，包裹发车！' : 'The telegram is shorter, and the parcel is off!';
  $('#finalText').textContent = zh() ? '像素按格子记录颜色。0 和 1 按固定顺序就能变成图。重复的一段可以写成次数×数字。' : 'Pixels store color on a grid. 0s and 1s in a fixed order become a picture. A repeated run can be written as count × value.';
  renderPanel();
  renderNav();
  paintBoard();
  canvas.dataset.cellColors = cells.map((mesh) => (mesh.userData.on ? '1' : '0') + ':' + mesh.material.color.getHexString()).join(',');
  boardLabel.visible = true;
  boardLabel.node.textContent = zh() ? '像素格' : 'Pixels';
  boardLabel.getPos = () => new THREE.Vector3(-0.15, 1.22 + 8 * CELL + 0.25, 0);
  sampleLabel.visible = state.level === 0;
  sampleLabel.node.textContent = zh() ? '心形样张' : 'Heart sample';
  sampleLabel.getPos = () => new THREE.Vector3(-3.55, 4.05, -1.7);
  clerkLabel.visible = true;
  clerkLabel.node.textContent = zh() ? '邮递员' : 'Postie';
  clerkLabel.getPos = () => clerk.position.clone().add(new THREE.Vector3(0, 1.75, 0));
  codeLabel.visible = true;
  if (state.level === 2) codeLabel.node.textContent = RLE_TASKS[Math.min(state.rleRound, 2)].bits;
  else if (state.level === 1) codeLabel.node.textContent = RECEIVE_ROWS[Math.min(state.receiveRound, 2)];
  else codeLabel.node.textContent = zh() ? '1 深色 · 0 空白' : '1 dark · 0 blank';
  codeLabel.getPos = () => new THREE.Vector3(innerWidth <= 960 ? 1.7 : 2.15, 4.55, 0.05);
  placeLabels();
}

function toggleCell(index) {
  if (demo.active || state.solved) return;
  if (state.level === 2) return;
  if (state.level === 0) {
    const set = new Set(state.painted);
    if (set.has(index)) set.delete(index); else set.add(index);
    state.painted = [...set];
    const bit = set.has(index) ? '1' : '0';
    setFeedback(zh() ? '这一格现在是 ' + bit + '。下一步继续对照样张，或交给邮递员。' : 'This cell is now ' + bit + '. Next, keep copying or give it to the postie.');
  } else {
    const col = index % 8;
    const row = Math.floor(index / 8);
    if (row !== state.receiveRound) return;
    const set = new Set(state.row);
    if (set.has(col)) set.delete(col); else set.add(col);
    state.row = [...set];
    setFeedback(zh() ? '这一行现在是 ' + rowBits(state.row) + '。下一步对照电报，或检查这一行。' : 'This row is now ' + rowBits(state.row) + '. Next, compare the telegram or check the row.');
  }
  sound.tone(420, 0.05);
  render();
}

function runAction() {
  if (demo.active || state.solved) return;
  if (state.level === 0) {
    const result = checkStamp(state.painted);
    if (!result.ok) {
      setFeedback(zh() ? '还有 ' + result.missing + ' 格没点亮，多涂了 ' + result.extra + ' 格。对照样张再改。' : result.missing + ' cells are still blank and ' + result.extra + ' extra cells are painted. Compare the sample and fix them.');
      sound.tone(180, 0.12);
      render();
      return;
    }
    finishLevel(zh() ? '邮票装进了 64 个格子！每个格子都写成了 0 或 1。下一步进入下一站。' : 'The stamp fits in 64 cells. Each cell is 0 or 1. Next stop.');
    return;
  }
  if (state.level === 1) {
    const result = checkRow(state.row, state.receiveRound);
    if (!result.ok) {
      setFeedback(zh() ? '这一行还没有对上。电报是 ' + result.expected + '，你涂的是 ' + result.actual + '。1 涂深色，0 留空白。' : 'This row does not match yet. The telegram is ' + result.expected + ' and you painted ' + result.actual + '.');
      sound.tone(180, 0.12);
      render();
      return;
    }
    state.doneRows.push(result.expected);
    state.row = [];
    state.receiveRound += 1;
    if (state.receiveRound >= RECEIVE_ROWS.length) {
      finishLevel(zh() ? '小猫从电报里出现了！00111100 这一行就是图的一部分。下一步进入下一站。' : 'The cat appeared from the telegram. Next stop.');
    } else {
      setFeedback(zh() ? '这一行对上了。下一步按下一行电报涂色。' : 'This row matches. Next, paint the next telegram row.');
      render();
    }
  }
}

function chooseRle(answer) {
  if (demo.active || state.level !== 2 || state.solved) return;
  const result = checkRle(answer, state.rleRound);
  if (!result.ok) {
    setFeedback(zh() ? '这段报码不匹配。按从左到右数连续的 0 和 1，再选一次。' : 'That code does not match. Count runs from left to right and choose again.');
    sound.tone(180, 0.12);
    render();
    return;
  }
  state.rleRound += 1;
  if (state.rleRound >= RLE_TASKS.length) {
    finishLevel(zh() ? '电报费砍半，包裹发车！重复的数字写成了次数×数字。' : 'The telegram is shorter and the parcel is off.');
  } else {
    setFeedback(zh() ? '编码对上了。下一步看下一行电报。' : 'That code matches. Next, read the next row.');
    render();
  }
}

function finishLevel(message) {
  state.solved = true;
  if (!state.completed.includes(state.level)) state.completed.push(state.level);
  state.unlocked = Math.max(state.unlocked, Math.min(2, state.level + 1));
  setFeedback(message);
  saveState();
  sound.tone(640, 0.12);
  render();
}
function resetLevel(keep) {
  state.painted = [];
  state.receiveRound = 0;
  state.row = [];
  state.doneRows = [];
  state.rleRound = 0;
  state.solved = state.completed.includes(state.level);
  if (keep !== true) setFeedback(zh() ? '这一站重新开始。下一步按任务说明操作。' : 'Stop reset. Next, follow the task.');
  else setFeedback(zh() ? '进入这一站。下一步按任务说明操作。' : 'Stop ready. Next, follow the task.');
  render();
}
function goNext() {
  if (!state.solved || state.level >= 2) return;
  state.level += 1;
  state.unlocked = Math.max(state.unlocked, state.level);
  resetLevel(true);
  saveState();
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
canvas.addEventListener('pointerup', (event) => {
  if (!renderer || demo.active) return;
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(cells, false)[0];
  if (hit) toggleCell(hit.object.userData.index);
});

function startDemo() {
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
  $('#demoNextBtn').textContent = i >= 4 ? (zh() ? '开始玩' : 'Start') : (zh() ? '下一步 →' : 'Next →');
  document.querySelectorAll('#demoProgress .demo-seg').forEach((seg, n) => seg.classList.toggle('is-on', n <= i));
  state.level = i >= 4 ? 2 : i >= 3 ? 1 : 0;
  state.painted = i >= 2 ? stampIndexes().slice(0, 8) : [];
  state.receiveRound = 0;
  state.row = i >= 3 ? [2, 3, 4, 5] : [];
  state.doneRows = [];
  state.rleRound = 0;
  state.solved = false;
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
  zh: { doc: '像素邮局 · KidsLab', back: '返回平台', title: '像素邮局', guidedDemo: '完整演示' },
  en: { doc: 'Pixel Post Office · KidsLab', back: 'Back to platform', title: 'Pixel Post Office', guidedDemo: 'Full demo' },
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
state.feedback = zh() ? '点格子，把心形邮票复制下来。' : 'Tap cells to copy the heart stamp.';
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
