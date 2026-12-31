import * as THREE from 'three';
import { LEVELS, applyDecision, isSorted, nextPair } from './model.mjs';

const STORAGE_KEY = 'kidslab.sort-olympics';
const SOUND_KEY = 'kidslab.sound.muted';
const $ = (s) => document.querySelector(s);
let lang = 'zh';

const DEMO = {
  zh: [
    { title: '第 1 步：走进排序运动会', what: '跑道上站着一队企鹅运动员。他们身高不同，胸前有号码。教练拿着哨子站在旁边。', how: '看运动员的高矮和号码，再看右侧的比较次数和交换次数。' },
    { title: '第 2 步：只比较相邻的一对', what: '每次只比较相邻的两名运动员。被比较的一对会亮起来。', how: '看亮起来的一对，比较谁更高、号码谁更大。' },
    { title: '第 3 步：交换或不交换', what: '如果左边更高，就交换，让矮的站到左边。否则不交换。比较和交换都会被计数。', how: '由你点「交换」或「不交换」。决定之前，界面不会告诉你该选哪一个。' },
    { title: '第 4 步：一轮一轮往右比', what: '比完一对，就看下一对相邻运动员。一轮结束后，如果还没排好，就再从左边开始。', how: '对照高亮的一对、交换动作和两个计数。' },
    { title: '第 5 步：排成从矮到高', what: '全部从矮到高站好，这一关就完成。', how: '点「开始玩」，自己决定每一对要不要交换。' },
  ],
  en: [
    { title: 'Step 1: Enter the sorting meet', what: 'Penguin athletes stand on the track. They have different heights and numbers.', how: 'Look at heights, numbers, and the compare and swap counters.' },
    { title: 'Step 2: Compare neighbors', what: 'Only two neighboring athletes are compared. That pair lights up.', how: 'Look at the lit pair and compare height and number.' },
    { title: 'Step 3: Swap or keep', what: 'If the left one is taller, swap so the shorter one stands left. Otherwise keep them. Both actions are counted.', how: 'You choose Swap or Keep. The choice is not shown before you decide.' },
    { title: 'Step 4: Move to the next pair', what: 'After one pair, the next neighboring pair is compared. If the line is not sorted, start again from the left.', how: 'Match the highlighted pair, the swap, and the counters.' },
    { title: 'Step 5: Short to tall', what: 'When everyone stands short to tall, the level is done.', how: 'Tap Start playing and decide each pair yourself.' },
  ],
};

function freshState() {
  return { level: 0, unlocked: 0, completed: [], heights: LEVELS[0].heights.slice(), pair: 0, compares: 0, swaps: 0, solved: false, feedback: '' };
}
function loadState() {
  const state = freshState();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    state.unlocked = Math.min(LEVELS.length - 1, Math.max(0, Number(saved.unlocked) || 0));
    state.level = Math.min(state.unlocked, Math.max(0, Number(saved.level) || 0));
    state.completed = Array.isArray(saved.completed) ? saved.completed.filter((n) => n >= 0 && n < LEVELS.length) : [];
    state.heights = LEVELS[state.level].heights.slice();
    state.solved = state.completed.includes(state.level);
  } catch {}
  return state;
}
let state = loadState();
let demo = { active: false, step: 0, snapshot: null };
let busy = false;
let swapFlash = false;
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
const canvas = $('#sortScene');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('#nogl').hidden = false; }
const softwareGL = renderer ? detectSoftware() : false;
if (renderer) { renderer.shadowMap.enabled = false; renderer.toneMapping = THREE.ACESFilmicToneMapping; }
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fd0ef);
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
const world = new THREE.Group();
scene.add(world);

function mat(color, extra = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.04, ...extra }); }
function box(parent, w, h, d, color, x, y, z, extra) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra));
  m.position.set(x, y, z); parent.add(m); return m;
}
function cylinder(parent, rt, rb, h, color, x, y, z, seg = 14) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color));
  m.position.set(x, y, z); parent.add(m); return m;
}
function sphere(parent, r, color, x, y, z) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat(color));
  m.position.set(x, y, z); parent.add(m); return m;
}
function cone(parent, r, h, color, x, y, z) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), mat(color));
  m.position.set(x, y, z); parent.add(m); return m;
}

scene.add(new THREE.HemisphereLight(0xfff6e4, 0x6d8f55, 1.05));
const key = new THREE.DirectionalLight(0xfff1d0, 1.25);
key.position.set(-2, 9, 4);
scene.add(key);
const lamp = new THREE.PointLight(0xffe2a8, 0.7, 18);
lamp.position.set(0, 5.2, 1.5);
scene.add(lamp);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(36, 26), mat(0x6faf55, { roughness: 0.9 }));
ground.rotation.x = -Math.PI / 2;
world.add(ground);
box(world, 28, 7.2, 0.3, 0x7eb6e4, 0, 3.4, -7.2);
for (const x of [-4.6, 4.6]) { cylinder(world, 0.05, 0.05, 3.2, 0xf4efe4, x, 1.6, -6.4, 8); box(world, 0.7, 0.4, 0.03, x < 0 ? 0xe4572e : 0x3d6ea8, x + 0.38, 2.9, -6.4); }
// stands
for (let row = 0; row < 3; row++) {
  box(world, 12, 0.28, 0.7, row % 2 ? 0xd96b4c : 0xe7c36a, 0, 0.45 + row * 0.38, -5.6 - row * 0.55);
  for (let i = -5; i <= 5; i++) sphere(world, 0.12, [0xf2d2a2, 0x3d6ea8, 0xc4493a, 0xf4efe4][(i + row + 8) % 4], i * 0.95, 0.72 + row * 0.38, -5.45 - row * 0.55);
}
box(world, 9.2, 0.06, 2.6, 0xd27a45, 0, 0.03, 0.2);
for (const z of [-0.9, 1.3]) box(world, 9.2, 0.02, 0.06, 0xf6efe2, 0, 0.07, z);
// foreground hurdles and flags
for (const x of [-2.4, 0, 2.4]) {
  cylinder(world, 0.04, 0.04, 0.42, 0xf4efe4, x - 0.28, 0.22, 3.6, 8);
  cylinder(world, 0.04, 0.04, 0.42, 0xf4efe4, x + 0.28, 0.22, 3.6, 8);
  box(world, 0.62, 0.06, 0.06, 0xe4572e, x, 0.4, 3.6);
}
cylinder(world, 0.03, 0.03, 1.1, 0xf4efe4, -3.6, 0.55, 3.3, 8);
box(world, 0.42, 0.26, 0.02, 0x3d6ea8, -3.35, 0.95, 3.3);
cylinder(world, 0.03, 0.03, 1.1, 0xf4efe4, 3.6, 0.55, 3.3, 8);
// nearer foreground so portrait ground is not empty
box(world, 1.1, 0.28, 0.55, 0xe7c36a, -1.5, 0.14, 5.1);
box(world, 0.9, 0.2, 0.5, 0xd96b4c, -0.3, 0.1, 5.2);
box(world, 0.7, 0.14, 0.45, 0xc9a36a, 0.7, 0.07, 5.15);
cylinder(world, 0.16, 0.2, 0.22, 0x8d5a34, 2.2, 0.11, 5.0);
sphere(world, 0.22, 0x3f8f45, 2.2, 0.38, 5.0);
cylinder(world, 0.16, 0.2, 0.22, 0x8d5a34, -2.8, 0.11, 5.0);
sphere(world, 0.22, 0x4c9a4a, -2.8, 0.38, 5.0);
cylinder(world, 0.035, 0.035, 1.3, 0xf4efe4, -3.3, 0.65, 6.0, 8);
box(world, 0.5, 0.3, 0.02, 0xe4572e, -3.02, 1.15, 6.0);
cylinder(world, 0.035, 0.035, 1.3, 0xf4efe4, 3.3, 0.65, 6.0, 8);
box(world, 0.5, 0.3, 0.02, 0x3d6ea8, 3.02, 1.15, 6.0);
box(world, 1.3, 0.36, 0.6, 0xe7c36a, 0, 0.18, 6.0);
box(world, 1.6, 0.22, 0.7, 0xc9843a, -1.2, 0.11, 7.6);
box(world, 1.2, 0.16, 0.6, 0xe7c36a, 0.6, 0.08, 7.8);
cylinder(world, 0.18, 0.22, 0.26, 0x8d5a34, 2.4, 0.13, 7.5);
sphere(world, 0.28, 0x3f8f45, 2.4, 0.46, 7.5);
cylinder(world, 0.18, 0.22, 0.26, 0x8d5a34, -2.6, 0.13, 7.5);
sphere(world, 0.28, 0x4c9a4a, -2.6, 0.46, 7.5);
box(world, 2.2, 0.18, 0.8, 0xd7b27a, 0, 0.09, 9.2);
cylinder(world, 0.04, 0.04, 1.1, 0xf4efe4, -2.2, 0.55, 9.0, 8);
box(world, 0.46, 0.28, 0.02, 0xe4572e, -1.95, 0.95, 9.0);
cylinder(world, 0.04, 0.04, 1.1, 0xf4efe4, 2.2, 0.55, 9.0, 8);
box(world, 0.46, 0.28, 0.02, 0x3d6ea8, 1.95, 0.95, 9.0);



box(world, 0.42, 0.26, 0.02, 0xe0b13a, 3.35, 0.95, 3.3);

function penguin(number) {
  const g = new THREE.Group();
  const scale = 0.72 + number * 0.08;
  const body = sphere(g, 0.28, 0x1c2838, 0, 0.42, 0);
  body.scale.set(0.9, 1.2, 0.78);
  sphere(g, 0.18, 0xf7f4ee, 0, 0.4, 0.14);
  sphere(g, 0.2, 0x1c2838, 0, 0.82, 0.02);
  sphere(g, 0.14, 0xf7f4ee, 0, 0.8, 0.12);
  sphere(g, 0.035, 0x1d1a22, -0.06, 0.84, 0.24);
  sphere(g, 0.035, 0x1d1a22, 0.06, 0.84, 0.24);
  const beak = cone(g, 0.045, 0.14, 0xe08a32, 0, 0.76, 0.28);
  beak.rotation.x = Math.PI / 2;
  const flip = sphere(g, 0.12, 0x1c2838, -0.24, 0.46, 0.02); flip.scale.set(0.35, 1, 0.45);
  const flip2 = sphere(g, 0.12, 0x1c2838, 0.24, 0.42, 0.08); flip2.scale.set(0.35, 1, 0.45);
  box(g, 0.1, 0.035, 0.16, 0xe08a32, -0.07, 0.02, 0.08);
  box(g, 0.1, 0.035, 0.16, 0xe08a32, 0.07, 0.02, 0.08);
  box(g, 0.22, 0.16, 0.03, 0xf4efe4, 0, 0.4, 0.26);
  const baton = cylinder(g, 0.025, 0.025, 0.34, 0xf0c14a, 0.3, 0.55, 0.12, 8);
  baton.rotation.z = 0.5;
  g.scale.setScalar(scale);
  g.userData.number = number;
  return g;
}

function coach() {
  const g = new THREE.Group();
  cylinder(g, 0.24, 0.28, 0.72, 0x2f5d9f, 0, 0.78, 0);
  sphere(g, 0.26, 0xf1c7a4, 0, 1.42, 0);
  sphere(g, 0.28, 0x243044, 0, 1.58, -0.02);
  box(g, 0.36, 0.06, 0.28, 0x243044, 0, 1.52, 0.16);
  sphere(g, 0.04, 0x1d1a22, -0.08, 1.44, 0.22);
  sphere(g, 0.04, 0x1d1a22, 0.08, 1.44, 0.22);
  box(g, 0.1, 0.025, 0.02, 0xa24b45, 0, 1.34, 0.24);
  cylinder(g, 0.06, 0.06, 0.42, 0x2f5d9f, 0.32, 0.95, 0.08);
  const whistle = sphere(g, 0.06, 0xd9dde3, 0.42, 1.12, 0.16);
  whistle.scale.set(1.3, 0.7, 0.8);
  world.add(g);
  return g;
}
const coachMesh = coach();

const athletes = [];
const rings = [];
const labels = [];
function addLabel() {
  const node = document.createElement('div');
  node.className = 'scene-label';
  $('#labels').append(node);
  const label = { node, getPos: () => new THREE.Vector3(), visible: true };
  labels.push(label);
  return label;
}
const coachLabel = addLabel();
const athleteLabels = [];

function slotX(i) { return -2.7 + i * 1.08; }

function rebuildAthletes() {
  for (const a of athletes) world.remove(a.mesh);
  for (const r of rings) world.remove(r);
  athletes.length = 0;
  rings.length = 0;
  state.heights.forEach((n, i) => {
    const mesh = penguin(n);
    mesh.position.set(slotX(i), 0, 0.25);
    world.add(mesh);
    athletes.push({ mesh, number: n });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.035, 8, 24), mat(0xf0b429, { emissive: 0x8a5a00 }));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(slotX(i), 0.04, 0.25);
    ring.visible = false;
    world.add(ring);
    rings.push(ring);
    if (!athleteLabels[i]) athleteLabels[i] = addLabel();
  });
}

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
    let best = { x: a.x, y: a.y + h / 2 + 8, w, h };
    best.x = Math.min(Math.max(best.x, area.left + w / 2), area.right - w / 2);
    best.y = Math.min(Math.max(best.y, area.top + h / 2), area.bottom - h / 2);
    for (const o of placed) {
      if (overlaps(best, o)) best.y = o.y + h + 6;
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
  coachMesh.position.set(portrait ? 2.5 : 3.5, 0, portrait ? 1.5 : 1.3);
  const dir = new THREE.Vector3(0, 0.38, 1).normalize();
  const pts = [];
  const push = (x, y, z) => pts.push(new THREE.Vector3(x, y, z));
  push(-3.3, 0, 0.3); push(3.6, 2.3, 1.3); push(-3.4, 2.2, -0.2); push(3.2, 2.4, 0.2);
  push(portrait ? -3.0 : -3.6, 0.1, portrait ? 9.6 : 6.2); push(portrait ? 3.1 : 3.6, 1.2, portrait ? 9.6 : 6.2);
  if (!portrait) { push(-5.2, 3.6, -6.2); push(5.2, 3.6, -6.2); } else { push(-3.1, 3.2, -6.2); push(3.3, 3.2, -6.2); }
  const target = new THREE.Vector3(0, 0.9, 0.1);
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
function pairText() {
  const a = state.heights[state.pair];
  const b = state.heights[state.pair + 1];
  return lang === 'zh' ? '正在比较 ' + a + ' 号和 ' + b + ' 号' : 'Comparing ' + a + ' and ' + b;
}

function renderNav() {
  const nav = $('#missionNav');
  nav.innerHTML = '';
  LEVELS.forEach((_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = String(i + 1);
    b.className = (i === state.level ? 'is-current' : '') + (done(i) ? ' is-done' : '');
    b.disabled = i > state.unlocked || busy;
    b.addEventListener('click', () => {
      if (busy || demo.active || i > state.unlocked) return;
      loadLevel(i);
      setFeedback(lang === 'zh' ? '换了一队。下一步比较亮起来的相邻两人。' : 'New line. Next, compare the lit neighbors.');
      render();
    });
    nav.append(b);
  });
}
function loadLevel(i) {
  state.level = i;
  state.heights = LEVELS[i].heights.slice();
  state.pair = 0;
  state.compares = 0;
  state.swaps = 0;
  state.solved = done(i);
  swapFlash = false;
  rebuildAthletes();
  saveState();
}

function render() {
  const zh = lang === 'zh';
  $('#status').textContent = state.feedback;
  $('#missionKicker').textContent = (zh ? '第 ' : 'Level ') + (state.level + 1) + (zh ? ' 关' : '');
  $('#missionTitle').textContent = zh ? '按身高排队' : 'Line up by height';
  $('#missionPrompt').textContent = zh ? '相邻两人比较。左边更高，就交换，让矮的站到左边。' : 'Compare neighbors. If the left one is taller, swap.';
  $('#pairHint').textContent = state.solved ? (zh ? '这一队已经从矮到高。' : 'This line is short to tall.') : pairText();
  $('#compareNow').textContent = String(state.compares);
  $('#swapNow').textContent = String(state.swaps);
  $('#sortedNow').textContent = isSorted(state.heights) ? (zh ? '是' : 'Yes') : (zh ? '否' : 'No');
  $('#nextBtn').hidden = !(state.solved && state.level < LEVELS.length - 1);
  $('#finale').hidden = !(done(LEVELS.length - 1) && state.solved && state.level === LEVELS.length - 1 && !demo.active);
  $('#swapBtn').disabled = busy || state.solved || demo.active;
  $('#keepBtn').disabled = busy || state.solved || demo.active;
  $('#stepBtn').disabled = busy || state.solved || demo.active;
  renderNav();
  athletes.forEach((a, i) => {
    const lit = !state.solved && (i === state.pair || i === state.pair + 1);
    rings[i].visible = lit;
    rings[i].material.color.set(swapFlash && lit ? 0xe4572e : 0xf0b429);
    a.mesh.position.x = slotX(i);
    const label = athleteLabels[i];
    label.node.textContent = String(a.number);
    label.visible = true;
    label.getPos = () => new THREE.Vector3(slotX(i), 0.02, 0.85);
  });
  coachLabel.node.textContent = zh ? '教练' : 'Coach';
  coachLabel.getPos = () => coachMesh.position.clone().add(new THREE.Vector3(0.85, 1.15, 0.3));
  $('#soundBtn').textContent = sound.muted ? '🔇' : '🔊';
  placeLabels();
}

function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function animateSwap(i) {
  const left = athletes[i].mesh;
  const right = athletes[i + 1].mesh;
  const x0 = slotX(i);
  const x1 = slotX(i + 1);
  const steps = 18;
  for (let s = 1; s <= steps; s++) {
    const t = s / steps;
    left.position.x = x0 + (x1 - x0) * t;
    right.position.x = x1 + (x0 - x1) * t;
    left.position.z = 0.25 + Math.sin(t * Math.PI) * 0.55;
    right.position.z = 0.25 - Math.sin(t * Math.PI) * 0.35;
    await wait(55);
  }
  left.position.z = 0.25;
  right.position.z = 0.25;
}

async function decide(doSwap) {
  if (busy || state.solved || demo.active) return;
  busy = true;
  const i = state.pair;
  const result = applyDecision(state.heights, i, doSwap);
  state.compares += 1;
  if (!result.ok) {
    setFeedback(lang === 'zh'
      ? '这次决定和这两人的身高不一致。下一步再看亮起来的一对，谁更高。'
      : 'That decision does not match these two heights. Next, look again at the lit pair.');
    sound.tone(180, 0.12);
    busy = false;
    render();
    return;
  }
  if (result.swapped) {
    state.swaps += 1;
    swapFlash = true;
    setFeedback(lang === 'zh' ? '交换这一对。比较 ' + state.compares + ' 次，交换 ' + state.swaps + ' 次。' : 'Swapping this pair.');
    render();
    sound.tone(520, 0.1);
    await animateSwap(i);
    state.heights = result.heights;
    rebuildAthletes();
    swapFlash = false;
  } else {
    setFeedback(lang === 'zh' ? '这一对不交换。比较 ' + state.compares + ' 次，交换 ' + state.swaps + ' 次。' : 'Keeping this pair.');
    sound.tone(420, 0.08);
    render();
    await wait(700);
  }
  if (isSorted(state.heights)) {
    state.solved = true;
    if (!state.completed.includes(state.level)) state.completed.push(state.level);
    state.unlocked = Math.max(state.unlocked, Math.min(LEVELS.length - 1, state.level + 1));
    setFeedback(lang === 'zh'
      ? '全队从矮到高排好了。比较 ' + state.compares + ' 次，交换 ' + state.swaps + ' 次。下一步进入下一关。'
      : 'Sorted short to tall. Next level.');
    saveState();
    busy = false;
    render();
    return;
  }
  const adv = nextPair(state.pair, state.heights.length);
  state.pair = adv.i;
  setFeedback((lang === 'zh' ? '下一步比较 ' : 'Next, compare ') + state.heights[state.pair] + (lang === 'zh' ? ' 号和 ' : ' and ') + state.heights[state.pair + 1] + (lang === 'zh' ? ' 号。' : '.') + (adv.wrapped ? (lang === 'zh' ? ' 这一轮结束，从左边再比。' : ' Pass finished.') : ''));
  busy = false;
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
  if (busy) return;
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
  rebuildAthletes();
  render();
}

$('#swapBtn').addEventListener('click', () => decide(true));
$('#keepBtn').addEventListener('click', () => decide(false));
$('#stepBtn').addEventListener('click', () => {
  if (busy || state.solved || demo.active) return;
  setFeedback(lang === 'zh' ? '教练指向亮起来的一对。下一步由你决定交换或不交换。' : 'The coach points at the lit pair. Next, you choose swap or keep.');
  render();
});
$('#resetBtn').addEventListener('click', () => {
  if (busy) return;
  loadLevel(state.level);
  state.solved = false;
  setFeedback(lang === 'zh' ? '队伍回到开始的顺序。下一步比较亮起来的相邻两人。' : 'Line reset. Next, compare the lit neighbors.');
  render();
});
$('#nextBtn').addEventListener('click', () => {
  if (!state.solved || state.level >= LEVELS.length - 1) return;
  loadLevel(state.level + 1);
  setFeedback(lang === 'zh' ? '下一关。下一步比较亮起来的相邻两人。' : 'Next level.');
  render();
});
$('#playAgainBtn').addEventListener('click', () => { state = freshState(); rebuildAthletes(); saveState(); render(); });
$('#demoBtn').addEventListener('click', () => demo.active ? stopDemo() : startDemo());
$('#demoCloseBtn').addEventListener('click', stopDemo);
$('#demoPrevBtn').addEventListener('click', () => { if (demo.step > 0) applyDemoStep(demo.step - 1); });
$('#demoNextBtn').addEventListener('click', () => { if (demo.step >= 4) stopDemo(); else applyDemoStep(demo.step + 1); });
$('#soundBtn').addEventListener('click', () => { sound.muted = !sound.muted; render(); });
$('#langBtn').addEventListener('click', () => window.cool.preferences.toggleLang());
$('#themeBtn').addEventListener('click', () => window.cool.preferences.toggleTheme());
window.cool.bindI18n({ zh: { doc: '排序运动会 · KidsLab', back: '返回平台', title: '排序运动会', guidedDemo: '完整演示' }, en: { doc: 'Sorting Olympics · KidsLab', back: 'Back to platform', title: 'Sorting Olympics', guidedDemo: 'Full demo' } }, {
  onChange({ lang: nextLang, theme }) {
    lang = nextLang === 'en' ? 'en' : 'zh';
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    $('#langBtn').textContent = lang === 'zh' ? 'EN' : '中';
    $('#themeBtn').textContent = theme === 'light' ? '🌙' : '☀️';
    if (demo.active) applyDemoStep(demo.step);
    render();
  },
});
state.feedback = lang === 'zh' ? '运动会开始了。下一步比较亮起来的相邻两人，再决定交换或不交换。' : 'The meet has started. Next, compare the lit neighbors.';
rebuildAthletes();
resize();
render();
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  coachMesh.position.y = Math.sin(now / 700) * 0.015;
  renderer.render(scene, camera);
  placeLabels();
}
window.addEventListener('resize', resize);
requestAnimationFrame(frame);
