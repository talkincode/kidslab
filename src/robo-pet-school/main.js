import * as THREE from 'three';
import { BASIC, CORRECTIONS, PARK, LABEL_ORDER, checkLabel, narrowGuess, retrainedGuess, parkDecision } from './model.mjs';

const $ = (s) => document.querySelector(s);
const STORAGE_KEY = 'kidslab.robo-pet-school';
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
scene.background = new THREE.Color(0x9fd0ef);
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 160);
const world = new THREE.Group();
scene.add(world);
function mat(color, extra = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.52, metalness: 0.08, ...extra }); }
function box(parent, w, h, d, color, x, y, z, extra) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra));
  m.position.set(x, y, z); parent.add(m); return m;
}
function cylinder(parent, rt, rb, h, color, x, y, z, seg = 16, extra) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color, extra));
  m.position.set(x, y, z); parent.add(m); return m;
}
function sphere(parent, r, color, x, y, z, extra) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), mat(color, extra));
  m.position.set(x, y, z); parent.add(m); return m;
}
scene.add(new THREE.HemisphereLight(0xfff6e4, 0x6a8f4a, 1.15));
const sun = new THREE.DirectionalLight(0xfff1d0, 1.15);
sun.position.set(-3, 8, 5);
scene.add(sun);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(28, 20), mat(0x7fb35a));
ground.rotation.x = -Math.PI / 2;
world.add(ground);
box(world, 8.5, 0.18, 3.2, 0xd7b07a, -0.2, 0.12, 0.4);
cylinder(world, 0.18, 0.22, 1.6, 0x6b4a32, -4.6, 0.8, -2.2);
sphere(world, 0.9, 0x3f8f4a, -4.6, 1.9, -2.2);
cylinder(world, 0.16, 0.2, 1.4, 0x6b4a32, 4.2, 0.7, -2.4);
// training yard
for (const x of [-1.3, -0.5]) {
  cylinder(world, 0.05, 0.05, 0.7, 0xf4efe6, x, 0.4, 2.5, 8);
  cylinder(world, 0.05, 0.05, 0.7, 0xf4efe6, x, 0.4, 2.15, 8);
}
box(world, 0.95, 0.06, 0.06, 0xe07a3a, -0.9, 0.62, 2.5);
box(world, 0.95, 0.06, 0.06, 0xe07a3a, -0.9, 0.42, 2.15);
cylinder(world, 0.38, 0.32, 0.42, 0xc9a36a, 1.7, 0.28, 2.35, 12);
sphere(world, 0.16, 0xd64545, 1.55, 0.55, 2.35);
sphere(world, 0.15, 0x3f9a4a, 1.82, 0.54, 2.28);
box(world, 1.3, 0.85, 0.08, 0x24382c, 0.2, 1.7, -2.3);
const boardCanvas = document.createElement('canvas');
boardCanvas.width = 256; boardCanvas.height = 160;
const bctx = boardCanvas.getContext('2d');
bctx.fillStyle = '#1d3328'; bctx.fillRect(0,0,256,160);
bctx.strokeStyle = '#f4efe6'; bctx.lineWidth = 4;
bctx.beginPath(); bctx.arc(70, 78, 32, 0, Math.PI*2); bctx.stroke();
bctx.fillStyle = '#f4efe6'; bctx.font = '28px sans-serif'; bctx.fillText('球?', 130, 70);
bctx.fillText('例子', 128, 112);
const boardTex = new THREE.CanvasTexture(boardCanvas);
boardTex.colorSpace = THREE.SRGBColorSpace;
const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.76), new THREE.MeshBasicMaterial({ map: boardTex }));
boardFace.position.set(0.2, 1.7, -2.24);
world.add(boardFace);
box(world, 1.42, 0.96, 0.05, 0x6b4226, 0.2, 1.7, -2.36);
box(world, 1.5, 1.1, 1.1, 0xc46a3a, 4.6, 0.55, -1.6);
box(world, 1.7, 0.12, 1.3, 0x8a3d2a, 4.6, 1.2, -1.6);
box(world, 0.42, 0.5, 0.08, 0x3a2418, 4.6, 0.4, -1.02);

sphere(world, 0.8, 0x4c9a52, 4.2, 1.7, -2.4);

const dog = new THREE.Group();
dog.position.set(-2.3, 0, 1.3);
world.add(dog);
const body = sphere(dog, 0.48, 0xd5dee8, 0, 0.72, 0);
body.scale.set(1.35, 0.85, 0.9);
const head = new THREE.Group();
head.position.set(0.72, 1.05, 0);
dog.add(head);
const skull = sphere(head, 0.38, 0xe7eef5, 0, 0, 0);
skull.scale.set(1.05, 0.95, 0.95);
box(head, 0.28, 0.2, 0.32, 0xc5d0dc, 0.32, -0.08, 0);
sphere(head, 0.07, 0x2b3340, 0.46, -0.04, 0);
const eyeScreen = box(head, 0.06, 0.2, 0.42, 0x123044, 0.28, 0.08, 0, { emissive: 0x39d0ff, emissiveIntensity: 0.8 });
sphere(head, 0.045, 0x9af0ff, 0.32, 0.1, 0.12, { emissive: 0x7ee7ff, emissiveIntensity: 1 });
sphere(head, 0.045, 0x9af0ff, 0.32, 0.1, -0.12, { emissive: 0x7ee7ff, emissiveIntensity: 1 });
const earL = new THREE.Group();
earL.position.set(-0.02, 0.28, 0.28);
const earLMesh = box(earL, 0.12, 0.38, 0.16, 0x8aa0b5, 0, 0.16, 0);
head.add(earL);
const earR = new THREE.Group();
earR.position.set(-0.02, 0.28, -0.28);
box(earR, 0.12, 0.38, 0.16, 0x8aa0b5, 0, 0.16, 0);
head.add(earR);
const legs = [];
for (const [x, z] of [[-0.32, 0.22], [0.28, 0.22], [-0.32, -0.22], [0.28, -0.22]]) {
  const leg = new THREE.Group();
  leg.position.set(x, 0.42, z);
  cylinder(leg, 0.07, 0.08, 0.22, 0x9aabbc, 0, -0.08, 0, 10);
  sphere(leg, 0.07, 0xd5dee8, 0, -0.2, 0);
  cylinder(leg, 0.06, 0.07, 0.2, 0x8aa0b5, 0, -0.32, 0, 10);
  box(leg, 0.16, 0.06, 0.12, 0x5d6d7c, 0.02, -0.42, 0);
  dog.add(leg);
  legs.push(leg);
}
const chest = box(dog, 0.34, 0.28, 0.08, 0x1c2c3a, 0.18, 0.68, 0.4);
const bars = [];
for (let i = 0; i < 5; i++) {
  const bar = box(dog, 0.045, 0.06 + i * 0.035, 0.04, 0x314556, 0.06 + i * 0.06, 0.62 + i * 0.01, 0.46);
  bars.push(bar);
}
const tail = new THREE.Group();
tail.position.set(-0.62, 0.86, 0);
dog.add(tail);
const tailMesh = cylinder(tail, 0.045, 0.06, 0.46, 0x8aa0b5, -0.12, 0.16, 0, 8);
tailMesh.rotation.z = 0.9;
sphere(tail, 0.07, 0xf0b429, -0.28, 0.34, 0);
dog.userData = { head, earL, earR, tail, bars };

function person(parent, x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  for (const lx of [-0.12, 0.12]) {
    cylinder(g, 0.075, 0.08, 0.42, 0x3d4c3a, lx, 0.28, 0, 10);
    box(g, 0.16, 0.1, 0.26, 0x4a3424, lx, 0.05, 0.05);
  }
  cylinder(g, 0.24, 0.28, 0.56, 0xf0d7a2, 0, 0.78, 0, 14);
  cylinder(g, 0.26, 0.3, 0.4, 0x3d6f9a, 0, 0.62, 0, 14);
  box(g, 0.32, 0.26, 0.06, 0x345e84, 0, 0.9, 0.2);
  sphere(g, 0.24, 0xf0c7a0, 0, 1.28, 0);
  sphere(g, 0.035, 0x1d1a22, -0.08, 1.32, 0.2);
  sphere(g, 0.035, 0x1d1a22, 0.08, 1.32, 0.2);
  cylinder(g, 0.3, 0.3, 0.05, 0xe0b15a, 0, 1.5, 0, 14);
  cylinder(g, 0.18, 0.2, 0.16, 0xd2a04e, 0, 1.6, 0, 12);
  const armL = cylinder(g, 0.06, 0.065, 0.46, 0xf0d7a2, -0.32, 0.82, 0.02, 10);
  armL.rotation.z = 0.3;
  const armR = cylinder(g, 0.06, 0.065, 0.46, 0xf0d7a2, 0.32, 0.82, 0.02, 10);
  armR.rotation.z = -0.3;
  sphere(g, 0.07, 0xf0c7a0, -0.38, 0.6, 0.04);
  sphere(g, 0.07, 0xf0c7a0, 0.38, 0.6, 0.04);
  box(g, 0.28, 0.34, 0.05, 0xf7f1e4, 0.5, 0.62, 0.16);
  parent.add(g);
  return g;
}
const trainer = person(world, 3.15, 1.7);

const item = new THREE.Group();
item.position.set(0.3, 0, 1.15);
world.add(item);
cylinder(item, 0.55, 0.62, 0.16, 0xc49258, 0, 0.16, 0, 18);

const labels = [];
function addLabel() {
  const node = document.createElement('div');
  node.className = 'scene-label';
  $('#labels').append(node);
  const label = { node, getPos: () => new THREE.Vector3(), visible: true };
  labels.push(label);
  return label;
}
const dogLabel = addLabel();
const itemLabel = addLabel();
const trainerLabel = addLabel();
const feedbackLabel = addLabel();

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
  const dir = new THREE.Vector3(0.05, 0.32, 1).normalize();
  const pts = [];
  const push = (x, y, z) => pts.push(new THREE.Vector3(x, y, z));
  push(-4.2, 0.1, 2.4); push(4.2, 0.1, 2.5); push(-3.4, 2.6, 1.2); push(3.4, 2.4, 1.4); push(-4.6, 2.8, -2.2);
  const target = new THREE.Vector3(0, portrait ? 1.1 : 1.2, 0.4);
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
  setDist(high);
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
  return { level: 0, unlocked: 0, completed: [], basicIndex: 0, phase2: 'test', correctionIndex: 0, parkIndex: 0, parkDecided: false, guess: null, solved: false, feedback: '' };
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
    try { localStorage.setItem('kidslab.progress.robo-pet-school', JSON.stringify({ status: 'completed' })); } catch {}
    window.cool?.complete?.();
  }
}
function setFeedback(text) { state.feedback = text; $('#status').textContent = text; }
let demo = { active: false, step: 0, snapshot: null };
let dogMood = "idle";
let moodUntil = 0;
function button(text, attrs, cls = 'secondary') {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = cls;
  b.textContent = text;
  Object.entries(attrs || {}).forEach(([k, v]) => b.setAttribute(k, v));
  return b;
}
function nameOf(obj) { return zh() ? obj.zh : obj.en; }
function currentObject() {
  if (state.level === 0) return BASIC[Math.min(state.basicIndex, BASIC.length - 1)];
  if (state.level === 1) {
    if (state.phase2 === 'label') return CORRECTIONS[Math.min(state.correctionIndex, CORRECTIONS.length - 1)];
    return CORRECTIONS[0];
  }
  return PARK[Math.min(state.parkIndex, PARK.length - 1)];
}

const COLORS = {
  'red-ball': 0xd64545, tomato: 0xe25b45, cube: 0x6aa0d8, shoe: 0x6b4a32,
  'green-ball': 0x3f9a4a, watermelon: 0x2f7d45, yarn: 0xd98bb0,
  basketball: 0xd9783a, 'cherry-tomato': 0xd64545, 'blue-ball': 0x3d6fbf, frisbee: 0xf0d36a, softball: 0xf4efe6, orange: 0xe0893a,
};
function paintItem() {
  while (item.children.length > 1) item.remove(item.children[item.children.length - 1]);
  const obj = currentObject();
  const color = COLORS[obj.id] || 0xcccccc;
  if (obj.id === 'cube') box(item, 0.55, 0.55, 0.55, color, 0, 0.55, 0);
  else if (obj.id === 'shoe') { box(item, 0.7, 0.28, 0.36, color, 0, 0.42, 0); box(item, 0.28, 0.32, 0.32, color, -0.18, 0.62, 0); }
  else if (obj.id === 'frisbee') cylinder(item, 0.48, 0.48, 0.08, color, 0, 0.36, 0, 20);
  else sphere(item, obj.id === 'watermelon' ? 0.42 : 0.32, color, 0, 0.58, 0);
}

const MISSIONS = {
  zh: [
    { kicker: '第 1 课', title: '机器狗不会猜，要用例子教', prompt: '给每个例子贴上“是球”或“不是球”。标签就是告诉豆豆的正确答案。' },
    { kicker: '第 2 课', title: '只见过红球，豆豆会漏掉绿球', prompt: '先让豆豆判断绿球。若它只见过红球，可能会判错。再补充多样的球和反例，然后重新训练。' },
    { kicker: '第 3 课', title: '公园里的新物体', prompt: '这些物体没有出现在训练里。让豆豆自己判断，再看它的信心。训练样本上的成绩不能单独证明它学会了。' },
  ],
  en: [
    { kicker: 'Lesson 1', title: 'A robo-dog needs examples, not guesses', prompt: 'Label each example ball or not a ball. A label is the correct answer you show Doudou.' },
    { kicker: 'Lesson 2', title: 'Seeing only red balls made Doudou miss green', prompt: 'Ask Doudou about a green ball. Then add varied balls and counterexamples, and train again.' },
    { kicker: 'Lesson 3', title: 'New objects at the park', prompt: 'These objects were not in training. Let Doudou decide, then read its confidence.' },
  ],
};
const DEMO = {
  zh: [
    { title: '这是机器宠物学校', what: '训练员要教机器狗豆豆分辨球和不是球。', how: '先看豆豆、训练员和台上的物体。下一步了解什么是标签。' },
    { title: '标签是例子的正确答案', what: '监督学习用带标签的例子，学习看到什么就给出哪一类。', how: '第一课给红球、番茄、积木和鞋子贴标签。贴错了可以原地重试。' },
    { title: '豆豆会给出判断和信心', what: '训练之后，豆豆会对物体说是球或不是球，并显示它有多确定。信心只是教学示意。', how: '看豆豆头顶的反馈。下一步看样本太少会怎样。' },
    { title: '样本太窄会误判', what: '如果只见过红球，豆豆可能把绿球当成不是球。补充不同的球和反例，再训练，判断会改变。', how: '第二课先测试绿球，再补充例子并重新训练。' },
    { title: '要用没见过的物体检查', what: '只看训练样本上的成绩，不能证明豆豆学会了能推广的规律。公园测试用的是新物体。', how: '第三课让豆豆自己判断六个新物体。看完就可以开始玩。' },
  ],
  en: [
    { title: 'This is robo-pet school', what: 'The trainer teaches robo-dog Doudou to tell balls from things that are not balls.', how: 'Look at Doudou, the trainer, and the object. Next, learn what a label is.' },
    { title: 'A label is the correct answer', what: 'Supervised learning uses labeled examples to connect what it sees with a class.', how: 'Lesson 1 labels a red ball, a tomato, a cube, and a shoe.' },
    { title: 'Doudou shows a decision and confidence', what: 'After training, Doudou says ball or not a ball and shows how sure it is. Confidence is only a teaching picture.', how: 'Read the feedback above Doudou. Next, see what narrow examples do.' },
    { title: 'Narrow examples can cause mistakes', what: 'If Doudou only saw red balls, it may call a green ball not a ball. Varied balls and counterexamples can change that.', how: 'Lesson 2 tests the green ball, then adds examples and retrains.' },
    { title: 'Check with objects it has not seen', what: 'A score on training examples alone does not prove generalization. The park test uses new objects.', how: 'Lesson 3 lets Doudou judge six new objects. Then you can start.' },
  ],
};

function renderPanel() {
  const actions = $('#actions');
  const choices = $('#choiceList');
  actions.innerHTML = '';
  choices.innerHTML = '';
  $('#orderList').innerHTML = '';
  const labeling = (state.level === 0 && state.basicIndex < BASIC.length && !state.solved) || (state.level === 1 && state.phase2 === 'label');
  if (labeling) {
    LABEL_ORDER.forEach((ball) => {
      const b = button(ball ? (zh() ? '是球' : 'Ball') : (zh() ? '不是球' : 'Not a ball'), { 'data-label': ball ? 'ball' : 'not-ball' }, ball ? 'secondary' : 'action');
      b.addEventListener('click', () => labelCurrent(ball));
      choices.append(b);
    });
  } else if (state.level === 1 && state.phase2 === 'test') {
    const b = button(zh() ? '让豆豆判断绿球' : 'Ask about the green ball', { id: 'biasBtn' }, 'action');
    b.addEventListener('click', runBiasTest);
    actions.append(b);
  } else if (state.level === 1 && state.phase2 === 'retrain') {
    const b = button(zh() ? '重新训练' : 'Train again', { id: 'retrainBtn' }, 'action');
    b.addEventListener('click', retrainModel);
    actions.append(b);
  } else if (state.level === 1 && state.phase2 === 'retest') {
    const b = button(zh() ? '再看绿球' : 'Check the green ball', { id: 'retestBtn' }, 'action');
    b.addEventListener('click', retestGreen);
    actions.append(b);
  } else if (state.level === 2 && !state.solved) {
    if (!state.parkDecided) {
      const b = button(zh() ? '让豆豆判断' : 'Let Doudou decide', { id: 'decideBtn' }, 'action');
      b.addEventListener('click', decidePark);
      actions.append(b);
    } else {
      const b = button(zh() ? '下一个物体' : 'Next object', { id: 'nextObjectBtn' }, 'action');
      b.addEventListener('click', advancePark);
      actions.append(b);
    }
  }
  const reset = button(zh() ? '重新开始' : 'Restart', { id: 'resetBtn' });
  reset.addEventListener('click', () => resetLevel());
  const next = button(zh() ? '下一课' : 'Next lesson', { id: 'nextLessonBtn' }, 'action');
  next.hidden = !(state.solved && state.level < 2);
  next.addEventListener('click', goNext);
  actions.append(reset, next);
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
function render() {
  const m = MISSIONS[lang][state.level];
  $('#missionKicker').textContent = m.kicker;
  $('#missionTitle').textContent = m.title;
  $('#missionPrompt').textContent = m.prompt;
  $('#status').textContent = state.feedback || (zh() ? '给眼前的物体贴上“是球”或“不是球”。' : 'Label the object as a ball or not a ball.');
  const learned = state.level === 0 ? state.basicIndex : state.level === 1 ? BASIC.length + (state.phase2 === 'label' ? state.correctionIndex : state.phase2 === 'test' ? 0 : CORRECTIONS.length) : BASIC.length + CORRECTIONS.length;
  $('#readA').textContent = String(learned);
  $('#readALabel').textContent = zh() ? '样本' : 'Examples';
  $('#readBLabel').textContent = zh() ? '判断' : 'Decision';
  $('#readCLabel').textContent = zh() ? '信心' : 'Confidence';
  if (state.guess) {
    $('#readB').textContent = state.guess.ball ? (zh() ? '是球' : 'Ball') : (zh() ? '不是球' : 'Not a ball');
    $('#readC').textContent = state.guess.confidence + '%';
  } else {
    $('#readB').textContent = '—';
    $('#readC').textContent = '—';
  }
  $('#soundBtn').textContent = sound.muted ? '🔇' : '🔊';
  $('#finale').hidden = !(state.completed.includes(2) && state.level === 2 && state.solved && !demo.active);
  $('#finalTitle').textContent = zh() ? '豆豆毕业啦！' : 'Doudou graduated!';
  $('#finalText').textContent = zh() ? '带标签的例子能教分类。样本太窄会造成误判。要用没参加训练的新物体，检查它能不能推广。' : 'Labeled examples teach a class. Narrow data can cause mistakes. New objects check whether the lesson generalizes.';
  renderPanel();
  renderNav();
  paintItem();
  const obj = currentObject();
  dogLabel.visible = true;
  dogLabel.node.textContent = zh() ? '豆豆' : 'Doudou';
  dogLabel.getPos = () => dog.position.clone().add(new THREE.Vector3(0.1, 1.7, 0));
  itemLabel.visible = true;
  itemLabel.node.textContent = nameOf(obj);
  itemLabel.getPos = () => item.position.clone().add(new THREE.Vector3(0, 1.25, 0));
  trainerLabel.visible = true;
  trainerLabel.node.textContent = zh() ? '训练员' : 'Trainer';
  trainerLabel.getPos = () => trainer.position.clone().add(new THREE.Vector3(0, 1.7, 0));
  feedbackLabel.visible = !!state.guess;
  if (state.guess) feedbackLabel.node.textContent = (state.guess.ball ? (zh() ? '是球 ' : 'Ball ') : (zh() ? '不是球 ' : 'Not ball ')) + state.guess.confidence + '%';
  feedbackLabel.getPos = () => dog.position.clone().add(new THREE.Vector3(0.8, 2.15, 0.2));
  placeLabels();
}

function labelCurrent(label) {
  if (demo.active || state.solved) return;
  const list = state.level === 0 ? BASIC : CORRECTIONS;
  const index = state.level === 0 ? state.basicIndex : state.correctionIndex;
  const object = list[index];
  if (!object) return;
  const result = checkLabel(object, label);
  if (!result.ok) {
    setFeedback(zh() ? '再看看“' + nameOf(object) + '”。错误标签不会保存，可以在这里重试。' : 'Look again at “' + nameOf(object) + '”. A wrong label is not saved.');
    dogMood = 'tilt'; moodUntil = performance.now() + 1400;
    sound.tone(180, 0.12);
    render();
    return;
  }
  dogMood = 'wag'; moodUntil = performance.now() + 1600;
  sound.tone(520, 0.07);
  if (state.level === 0) {
    state.basicIndex += 1;
    state.guess = { ball: object.ball, confidence: 88 };
    if (state.basicIndex >= BASIC.length) finishLevel(zh() ? '四个例子都贴好了。豆豆记住了这些标签。下一步进入下一课。' : 'Four examples are labeled. Next lesson.');
    else setFeedback(zh() ? nameOf(object) + ' 的标签记下了。豆豆得到了反馈。下一步给下一个物体贴标签。' : nameOf(object) + ' is labeled. Next, label the next object.');
    if (state.basicIndex < BASIC.length) render();
    return;
  }
  state.correctionIndex += 1;
  state.guess = { ball: object.ball, confidence: 90 };
  if (state.correctionIndex >= CORRECTIONS.length) {
    state.phase2 = 'retrain';
    setFeedback(zh() ? '新例子都贴好了。下一步重新训练，再看绿球。' : 'The new examples are labeled. Next, train again.');
  } else {
    setFeedback(zh() ? nameOf(object) + ' 的标签记下了。下一步继续补贴标签。' : nameOf(object) + ' is labeled. Next, label the next example.');
  }
  render();
}
function runBiasTest() {
  dogMood = 'tilt'; moodUntil = performance.now() + 1800;
  if (demo.active || state.level !== 1 || state.phase2 !== 'test') return;
  state.guess = narrowGuess();
  state.phase2 = 'label';
  state.correctionIndex = 0;
  setFeedback(zh() ? '豆豆说绿球不是球，信心 42%。它只见过红球，样本太窄。下一步给绿球、西瓜和毛线球贴上正确标签。' : 'Doudou says the green ball is not a ball, at 42%. The examples were too narrow. Next, label the new examples.');
  render();
}
function retrainModel() {
  if (demo.active || state.phase2 !== 'retrain') return;
  state.phase2 = 'retest';
  setFeedback(zh() ? '豆豆用更多样的例子重新训练了。下一步再看绿球。' : 'Doudou trained again with more varied examples. Next, check the green ball.');
  render();
}
function retestGreen() {
  dogMood = 'wag'; moodUntil = performance.now() + 1800;
  if (demo.active || state.phase2 !== 'retest') return;
  state.guess = retrainedGuess();
  finishLevel(zh() ? '重新训练后，豆豆说绿球是球，信心 96%。下一步进入公园测试。' : 'After retraining, Doudou says the green ball is a ball, at 96%.');
}
function decidePark() {
  dogMood = 'wag'; moodUntil = performance.now() + 1400;
  if (demo.active || state.level !== 2 || state.parkDecided || state.solved) return;
  const decision = parkDecision(state.parkIndex);
  state.guess = decision;
  state.parkDecided = true;
  const obj = PARK[state.parkIndex];
  setFeedback(zh() ? '豆豆判断' + nameOf(obj) + (decision.ball ? '是球' : '不是球') + '，信心 ' + decision.confidence + '%。这是没见过的物体。下一步看下一个。' : 'Doudou decides ' + nameOf(obj) + '. Next object.');
  render();
}
function advancePark() {
  if (demo.active || !state.parkDecided) return;
  if (state.parkIndex >= PARK.length - 1) {
    finishLevel(zh() ? '豆豆毕业啦！六个没见过的物体都判断完了。' : 'Doudou graduated. Six unseen objects were checked.');
    return;
  }
  state.parkIndex += 1;
  state.parkDecided = false;
  state.guess = null;
  setFeedback(zh() ? '下一个新物体来了。下一步让豆豆判断。' : 'A new object is here. Next, let Doudou decide.');
  render();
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
  state.basicIndex = 0;
  state.phase2 = 'test';
  state.correctionIndex = 0;
  state.parkIndex = 0;
  state.parkDecided = false;
  state.guess = null;
  state.solved = state.completed.includes(state.level);
  setFeedback(keep === true ? (zh() ? '进入这一课。下一步按任务说明操作。' : 'Lesson ready.') : (zh() ? '这一课重新开始。下一步按任务说明操作。' : 'Lesson reset.'));
  render();
}
function goNext() {
  if (!state.solved || state.level >= 2) return;
  state.level += 1;
  state.unlocked = Math.max(state.unlocked, state.level);
  resetLevel(true);
  saveState();
}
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
  state.basicIndex = 0;
  state.phase2 = i >= 3 ? 'label' : 'test';
  state.guess = i >= 2 ? { ball: true, confidence: 88 } : null;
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
  zh: { doc: '机器宠物学校 · KidsLab', back: '返回平台', title: '机器宠物学校', guidedDemo: '完整演示' },
  en: { doc: 'Robo-Pet School · KidsLab', back: 'Back to platform', title: 'Robo-Pet School', guidedDemo: 'Full demo' },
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
state.feedback = zh() ? '给眼前的物体贴上“是球”或“不是球”。' : 'Label the object as a ball or not a ball.';
resize();
render();
function frame() {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  const now = performance.now();
  const active = now < moodUntil ? dogMood : 'idle';
  const parts = dog.userData;
  if (parts && parts.tail) {
    parts.tail.rotation.y = active === 'wag' ? Math.sin(now / 80) * 0.7 : Math.sin(now / 600) * 0.08;
    parts.head.rotation.z = active === 'tilt' ? 0.45 : 0;
    parts.earL.rotation.z = Math.sin(now / 400) * 0.12;
    parts.earR.rotation.z = -Math.sin(now / 400) * 0.12;
    const conf = state.guess ? state.guess.confidence : 0;
    parts.bars.forEach((bar, i) => {
      const lit = conf >= (i + 1) * 18;
      bar.material.color.set(lit ? 0x3dffa8 : 0x314556);
      bar.material.emissive = bar.material.emissive || new THREE.Color(0x000000);
      bar.material.emissive.set(lit ? 0x1ad68a : 0x000000);
    });
  }
  renderer.render(scene, camera);
  placeLabels();
}
window.addEventListener('resize', resize);
requestAnimationFrame(frame);
