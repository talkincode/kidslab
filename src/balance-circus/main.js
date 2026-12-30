import * as THREE from 'three';
import {
  LEVELS, cloneSide, expression, equationText, constantAmount, canApply,
  applyOperation, isolatedValue, sidePieces,
} from './model.mjs';

const STORAGE_KEY = 'kidslab.balance-circus';
const SOUND_KEY = 'kidslab.sound.muted';
const $ = (s) => document.querySelector(s);

const I18N = {
  zh: {
    doc: '平衡马戏团 · KidsLab', back: '返回平台', title: '平衡马戏团',
    guidedDemo: '完整演示', demoWhatTag: '这是什么', demoHowTag: '怎么玩',
    demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始玩',
    sneakLeft: '只动左边', sneakRight: '只动右边', nowOnStage: '台上现在',
    oneRule: '唯一规则', bothSides: '两边做同一件事', yourMoves: '你的解题动作',
    resetAct: '重演本场', hint: '递个提示', nextAct: '下一场',
    finalKicker: '三场平衡绝技完成', finalTitle: '蒙面演员揭面了！',
    finalText: '你刚才不是在搬演员，而是在用等式性质解方程。每一步都能写成数学！',
    playAgain: '再演一次', soundOff: '关闭声音', soundOn: '打开声音', theme: '切换主题',
    emptyHistory: '第一步还没上场……',
    operationConstant: (n) => '两边都撤 ' + n,
    operationX: '两边都撤 1 个 x',
    operationDivide: (n) => '两边都分成 ' + n + ' 份',
    operationStep: (label, equation) => label + ' → ' + equation,
    solved: (value) => '稳稳水平！蒙面演员 x 重 ' + value + ' kg。',
    stepFeedback: (label, equation, next) => label + '，跷跷板仍然水平：' + equation + '。' + next,
    nextDo: (label) => '下一步可以「' + label + '」。',
    nextLook: '看看两边还剩下什么。',
    invalid: '这一步现在搬不动。看看两边还有没有同样的演员。',
    sneakFail: '哎呀！只动一边，演员全滚下来了——原题还在，再试一次。',
    ringmaster: '团长',
    hintText: [
      '先把两位 10 kg 小丑同时从左右两边请下场。',
      '两边都有一个 x，先同时请走它；再处理 3 kg 道具。',
      '先撤走同样的常数道具，再把两边平均分成 3 份。顺序反过来也能保持平衡！',
    ],
    acts: [
      { kicker: '开场 · 蒙面新星', title: '让 x 独自站稳', prompt: '两边必须同时撤走一样重的演员。', status: '点击「两边都撤 10」，看看跷跷板会不会保持水平。' },
      { kicker: '加演 · 双胞胎谜局', title: 'x 出现在跷跷板两边', prompt: '同样的蒙面演员，也能从两边一起请走。', status: '先找两边都有的东西。等量撤走，平衡不会被破坏。' },
      { kicker: '压轴 · 三人飞台', title: '把 3 个 x 平均拆开', prompt: '撤道具或平均分组，都必须同时照顾两边。', status: '最后一场：让 3 个蒙面演员各自得到相同重量。' },
    ],
    demo: [
      { title: '第 1 步：走进马戏棚', what: '这里是平衡马戏团。跷跷板就是一个等式，左右两边一样重时，板子保持水平。', how: '先看板上的蒙面演员和砝码，它们和右侧的式子一一对应。' },
      { title: '第 2 步：两边做同一件事', what: '等式两边同时减去同一个数，等式仍然成立，跷跷板仍然水平。', how: '点右侧「两边都撤」，左右会同时拿走一样重的砝码。' },
      { title: '第 3 步：蒙面演员也能一起走', what: '两边都有相同的 x 时，同时撤走 1 个 x，平衡也不会被破坏。', how: '先找两边都有的东西，再选择对应的成对动作。' },
      { title: '第 4 步：平均分成几份', what: '等式两边同时除以同一个不为 0 的数，等式仍然成立。', how: '「两边都分成 3 份」会让左右各自只留下原来的三分之一。' },
      { title: '第 5 步：不要只动一边', what: '只从一边拿走重量，跷跷板会失去平衡，演员会滚下来，原来的式子不变。', how: '演示不会改掉你的进度。点「开始玩」，自己让 x 独自站稳。' },
    ],
  },
  en: {
    doc: 'Balance Circus · KidsLab', back: 'Back to platform', title: 'Balance Circus',
    guidedDemo: 'Guided demo', demoWhatTag: 'What is this', demoHowTag: 'How to play',
    demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Start',
    sneakLeft: 'Touch left only', sneakRight: 'Touch right only', nowOnStage: 'On stage',
    oneRule: 'ONE RULE', bothSides: 'Do the same to both sides', yourMoves: 'Your equation moves',
    resetAct: 'Restart act', hint: 'Give me a hint', nextAct: 'Next act',
    finalKicker: 'ALL THREE BALANCE ACTS COMPLETE', finalTitle: 'The masked star is revealed!',
    finalText: 'You were not merely moving performers—you were solving equations with the properties of equality. Every move can be written as math!',
    playAgain: 'Perform again', soundOff: 'Turn sound off', soundOn: 'Turn sound on', theme: 'Switch theme',
    emptyHistory: 'Your first move is waiting in the wings…',
    operationConstant: (n) => 'Remove ' + n + ' from both',
    operationX: 'Remove 1 x from both',
    operationDivide: (n) => 'Split both sides into ' + n,
    operationStep: (label, equation) => label + ' → ' + equation,
    solved: (value) => 'Perfectly balanced! The masked x weighs ' + value + ' kg.',
    stepFeedback: (label, equation, next) => label + '. The seesaw is still level: ' + equation + '. ' + next,
    nextDo: (label) => 'Next you can “' + label + '”.',
    nextLook: 'Look at what remains on both sides.',
    invalid: 'That move cannot happen now. Check whether both sides still share that performer.',
    sneakFail: 'Whoops! Touching one side sent everyone tumbling—the equation is safe, so try again.',
    ringmaster: 'Ringmaster',
    hintText: [
      'Invite one 10 kg weight off each side, twice.',
      'Both sides have an x. Remove that pair first, then handle the 3 kg prop.',
      'Remove matching number props, then split both sides into 3 equal groups. Reversing that order also keeps the balance!',
    ],
    acts: [
      { kicker: 'OPENING · THE MASKED STAR', title: 'Leave x standing alone', prompt: 'Both sides must always lose the same weight.', status: 'Choose “Remove 10 from both” and watch whether the seesaw stays level.' },
      { kicker: 'ENCORE · THE TWIN RIDDLE', title: 'x appears on both sides', prompt: 'Matching masked performers can leave both sides together.', status: 'Find what both sides share. Removing equal amounts preserves the balance.' },
      { kicker: 'FINALE · THE TRIPLE FLYER', title: 'Split 3 x performers evenly', prompt: 'Removing props or making groups must happen equally on both sides.', status: 'Final act: find the equal share for each of the 3 masked performers.' },
    ],
    demo: [
      { title: 'Step 1: Enter the big top', what: 'This is Balance Circus. The seesaw is an equation: when both sides weigh the same, the plank stays level.', how: 'Look at the masked performers and weights. They match the equation on the right.' },
      { title: 'Step 2: Do the same to both sides', what: 'Subtracting the same number from both sides keeps the equality, so the seesaw stays level.', how: 'Use “Remove … from both”. The same weight leaves the left and the right together.' },
      { title: 'Step 3: Masked performers can leave together', what: 'If both sides have the same x, removing 1 x from each side keeps the balance.', how: 'Find what both sides share, then choose the matching paired move.' },
      { title: 'Step 4: Split into equal groups', what: 'Dividing both sides by the same nonzero number keeps the equality.', how: '“Split both sides into 3” leaves one third of each side.' },
      { title: 'Step 5: Never touch only one side', what: 'Removing weight from only one side breaks the balance. The performers tumble, and the equation stays as it was.', how: 'The demo does not change your progress. Press Start and leave x standing alone.' },
    ],
  },
};

let lang = 'zh';
let t = (key, ...args) => {
  const value = I18N[lang][key];
  return typeof value === 'function' ? value(...args) : value;
};

function freshLevel(index) {
  const level = LEVELS[index];
  return { level: index, left: cloneSide(level.left), right: cloneSide(level.right), steps: [], solved: false, completed: false };
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!saved || !Number.isInteger(saved.level) || saved.level < 0 || saved.level >= LEVELS.length) return freshLevel(0);
    const validSide = (side) => side && Number.isFinite(side.x) && Number.isFinite(side.c);
    if (!validSide(saved.left) || !validSide(saved.right) || !Array.isArray(saved.steps)) return freshLevel(saved.level);
    return {
      level: saved.level,
      left: cloneSide(saved.left),
      right: cloneSide(saved.right),
      steps: saved.steps.filter((step) => step && ['constant', 'x', 'divide'].includes(step.type) && Number.isFinite(step.amount) && typeof step.equation === 'string').slice(0, 10),
      solved: Boolean(saved.solved),
      completed: Boolean(saved.completed),
    };
  } catch { return freshLevel(0); }
}

let state = loadState();
let demo = { active: false, step: 0, snapshot: null };
let tilt = 0;
let tiltTarget = 0;
let tumble = 0;
let celebration = 0;
let hop = 0;

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
}

const sound = {
  muted: false, ctx: null,
  tone(freq, dur, type = 'triangle') {
    if (this.muted) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx ||= new AC();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  },
  move() { this.tone(520, 0.1); },
  error() { this.tone(150, 0.18, 'sawtooth'); },
  success() { this.tone(660, 0.16); },
  finale() { this.tone(523, 0.2); },
};
try { sound.muted = localStorage.getItem(SOUND_KEY) === '1' || localStorage.getItem(SOUND_KEY) === 'true'; } catch {}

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

const canvas = $('#circusCanvas');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false }); }
catch { $('#nogl').hidden = false; }
const softwareGL = renderer ? detectSoftware() : false;
if (renderer) renderer.shadowMap.enabled = false;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x6d2740);
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);

function mat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.52, metalness: 0.06, ...extra });
}
function box(parent, w, h, d, color, x, y, z, extra) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

scene.add(new THREE.HemisphereLight(0xfff2dc, 0x6a3048, 1.45));
const key = new THREE.DirectionalLight(0xffe1b0, 2.15);
key.position.set(-3, 8, 6);
scene.add(key);
const rim = new THREE.PointLight(0xffc46a, 1.3, 18);
rim.position.set(3.4, 3.6, 2.2);
scene.add(rim);
const fill = new THREE.PointLight(0xff8aa8, 0.9, 16);
fill.position.set(-4, 3.2, 2.4);
scene.add(fill);

const room = new THREE.Group();
scene.add(room);

// tent, ring, curtains, bunting
const floor = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 7.6, 0.28, 40), mat(0xc9844a, { roughness: 0.7 }));
floor.position.y = -0.14;
room.add(floor);
const ring = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.16, 8, 48), mat(0xf2d38a, { metalness: 0.35, roughness: 0.35 }));
ring.rotation.x = Math.PI / 2;
ring.position.y = 0.02;
room.add(ring);
box(room, 16, 7.4, 0.3, 0x8d2c45, 0, 3.5, -6.1);
for (let i = 0; i < 9; i++) {
  const stripe = box(room, 0.55, 6.6, 0.08, i % 2 ? 0xf3d7a2 : 0xb4334c, -5.2 + i * 1.25, 3.4, -5.9);
  stripe.rotation.z = 0;
}
box(room, 0.7, 6.4, 0.4, 0x6e1e34, -6.3, 3.2, -5.6);
box(room, 0.7, 6.4, 0.4, 0x6e1e34, 6.1, 3.2, -5.6);
for (let i = 0; i < 12; i++) {
  const flag = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 3), mat(i % 3 === 0 ? 0xffd36a : i % 3 === 1 ? 0xfff4dc : 0x3aa0c8));
  flag.position.set(-5.4 + i * 0.95, 5.55, -5.4);
  flag.rotation.x = Math.PI;
  room.add(flag);
}
for (let i = 0; i < 10; i++) {
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), mat(i % 2 ? 0xffe08a : 0xff8fb0, { emissive: i % 2 ? 0xaa7018 : 0xaa3058, emissiveIntensity: 0.85 }));
  bulb.position.set(-4.6 + i * 1.0, 5.15, -5.35);
  room.add(bulb);
}

function person(options) {
  const g = new THREE.Group();
  const skin = options.skin ?? 0xf0c7a0;
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 12), mat(options.coat));
  body.scale.set(1, 1.2, 0.88);
  body.position.y = 0.62;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), mat(skin));
  head.position.y = 1.28;
  g.add(head);
  [-0.1, 0.1].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mat(0x1b1420));
    eye.position.set(ex, 1.32, 0.26);
    g.add(eye);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 4), mat(0xffffff));
    shine.position.set(ex + 0.014, 1.335, 0.3);
    g.add(shine);
  });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.016, 6, 12, Math.PI), mat(0x6a3040));
  smile.rotation.x = Math.PI;
  smile.position.set(0, 1.18, 0.26);
  g.add(smile);
  if (options.mask) {
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.06), mat(0x2a2438, { roughness: 0.4 }));
    mask.position.set(0, 1.34, 0.27);
    g.add(mask);
  }
  if (options.hat === 'top') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 16), mat(0x2a2030));
    brim.position.y = 1.54;
    g.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.42, 16), mat(0x3a2438));
    crown.position.y = 1.76;
    g.add(crown);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.08, 16), mat(0xd4a24a, { metalness: 0.4 }));
    band.position.y = 1.6;
    g.add(band);
  }
  if (options.hat === 'clown') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), mat(options.hatColor || 0xe24b5a));
    cap.scale.set(1.1, 0.55, 1);
    cap.position.y = 1.54;
    g.add(cap);
  }
  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.32, 4, 8), mat(options.coat));
  armL.position.set(-0.4, 0.72, 0);
  armL.rotation.z = 0.5;
  g.add(armL);
  const armR = armL.clone();
  armR.position.x = 0.4;
  armR.rotation.z = -0.5;
  g.add(armR);
  g.userData.arms = [armL, armR];
  return g;
}

const ringmaster = person({ coat: 0xb4334c, hat: 'top', skin: 0xf2c9a4 });
ringmaster.position.set(-3.15, 0, 1.15);
ringmaster.scale.setScalar(1.15);
room.add(ringmaster);
const bow = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), mat(0xf2d38a));
bow.position.set(0, 0.95, 0.32);
ringmaster.add(bow);

const audience = [];
[[-5.3, -2.4, 0xe0a15a], [-4.3, -3.1, 0xd9846a], [4.6, -2.6, 0xc9844a], [5.4, -1.8, 0xe8b888]].forEach(([x, z, color], i) => {
  const who = person({ coat: color, hat: 'clown', hatColor: i % 2 ? 0x3aa0c8 : 0xf0c14a, skin: 0xf3d0b0 });
  who.position.set(x, 0, z);
  who.scale.setScalar(0.78);
  room.add(who);
  audience.push(who);
});
box(room, 2.4, 0.45, 0.7, 0x7a3a32, -4.8, 0.22, -2.7);
box(room, 2.2, 0.45, 0.7, 0x7a3a32, 5.0, 0.22, -2.2);

// props: drum, balls, hoop
const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.55, 16), mat(0xc43b4a, { roughness: 0.4 }));
drum.position.set(4.3, 0.3, 1.7);
room.add(drum);
const drumTop = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.06, 16), mat(0xf6e6c8));
drumTop.position.set(4.3, 0.58, 1.7);
room.add(drumTop);
[0xf0c14a, 0x3aa0c8, 0xe24b5a].forEach((color, i) => {
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), mat(color, { roughness: 0.35 }));
  ball.position.set(-2.6 + i * 0.48, 0.2, 2.7);
  room.add(ball);
});
const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 8, 24), mat(0xf2d38a, { metalness: 0.45, roughness: 0.3 }));
hoop.position.set(3.3, 0.7, 2.5);
hoop.rotation.y = 0.6;
room.add(hoop);
box(room, 1.3, 0.7, 0.7, 0x8a4a32, -5.2, 0.35, 1.5);
box(room, 1.1, 0.18, 0.5, 0xd4a24a, 5.2, 0.55, 0.6);

const seesaw = new THREE.Group();
seesaw.position.set(-0.15, 0, 0.1);
room.add(seesaw);
const fulcrum = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.05, 4), mat(0x8a5438, { roughness: 0.6 }));
fulcrum.position.y = 0.52;
fulcrum.rotation.y = Math.PI / 4;
seesaw.add(fulcrum);
const beam = new THREE.Group();
beam.position.y = 1.12;
seesaw.add(beam);
const plank = box(beam, 6.4, 0.16, 1.15, 0xd7a15a, 0, 0, 0, { roughness: 0.45 });
plank.position.y = 0;
const leftPad = box(beam, 1.7, 0.08, 1.25, 0xc43b4a, -2.15, 0.1, 0);
const rightPad = box(beam, 1.7, 0.08, 1.25, 0x2f78c4, 2.15, 0.1, 0);

const leftGroup = new THREE.Group();
const rightGroup = new THREE.Group();
beam.add(leftGroup, rightGroup);
leftGroup.position.set(-2.15, 0.16, 0);
rightGroup.position.set(2.15, 0.16, 0);

function labelTexture(text, bg, fg) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 128);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(16, 24, 224, 80, 28);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePiece(piece, index, count) {
  const g = new THREE.Group();
  const span = Math.min(0.62, 2.2 / Math.max(count, 1));
  g.position.x = (index - (count - 1) / 2) * span;
  if (piece.kind === 'x') {
    const who = person({ coat: 0x5b4a86, mask: true, skin: 0xf0c7a0, hat: 'clown', hatColor: 0x3d3458 });
    who.scale.setScalar(0.72);
    g.add(who);
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture('x', '#fff6e4', '#6b2d7a'), transparent: true }));
    tag.scale.set(0.78, 0.4, 1);
    tag.position.set(0, 1.55, 0.2);
    g.add(tag);
  } else {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.48), mat(piece.value === 10 ? 0xe0b15a : 0xd9844a, { roughness: 0.45 }));
    crate.position.y = 0.26;
    g.add(crate);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.5), mat(0x8a5438));
    band.position.y = 0.26;
    g.add(band);
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture(piece.label, '#fff8ee', '#3a2418'), transparent: true }));
    tag.scale.set(0.9, 0.46, 1);
    tag.position.set(0, 0.78, 0.15);
    g.add(tag);
  }
  return g;
}

function fillSide(group, side) {
  while (group.children.length) {
    const child = group.children.pop();
    child.traverse((node) => {
      if (node.geometry) node.geometry.dispose();
    });
  }
  const pieces = sidePieces(side);
  pieces.forEach((piece, index) => group.add(makePiece(piece, index, pieces.length)));
}

const labels = [];
function addLabel(className) {
  const node = document.createElement('div');
  node.className = 'scene-label ' + className;
  $('#labels').append(node);
  const item = { node, getPos: () => new THREE.Vector3() };
  labels.push(item);
  return item;
}
const leftLabel = addLabel('lead');
const rightLabel = addLabel('lead');
const hostLabel = addLabel('');
leftLabel.getPos = () => new THREE.Vector3(-2.3, 2.55, 0.4);
rightLabel.getPos = () => new THREE.Vector3(2.05, 2.55, 0.4);
hostLabel.getPos = () => new THREE.Vector3(-3.15, 3.15, 1.3);

function syncScene() {
  fillSide(leftGroup, state.left);
  fillSide(rightGroup, state.right);
  leftLabel.node.textContent = expression(state.left);
  rightLabel.node.textContent = expression(state.right);
  hostLabel.node.textContent = t('ringmaster');
}

function updateLabels() {
  const rect = canvas.getBoundingClientRect();
  const panelLeft = innerWidth > 960 ? $('#sidePanel').getBoundingClientRect().left : innerWidth;
  const panelTop = innerWidth <= 960 ? $('#sidePanel').getBoundingClientRect().top : innerHeight;
  const placed = [];
  labels.forEach((label) => {
    const p = label.getPos().clone().project(camera);
    let x = (p.x * 0.5 + 0.5) * rect.width;
    let y = (-p.y * 0.5 + 0.5) * rect.height;
    label.node.style.left = x + 'px';
    label.node.style.top = y + 'px';
    const w = label.node.offsetWidth;
    const h = label.node.offsetHeight;
    let hidden = p.z > 1 || x - w / 2 < 6 || x + w / 2 > panelLeft - 8 || y - h < 68 || y > panelTop - 6;
    for (const other of placed) {
      if (Math.abs(other.x - x) < (other.w + w) / 2 + 4 && Math.abs(other.y - y) < (other.h + h) / 2 + 2) y -= h + 6;
    }
    label.node.style.top = y + 'px';
    label.node.style.visibility = hidden ? 'hidden' : 'visible';
    if (!hidden) placed.push({ x, y, w, h });
  });
}

function applyCamera() {
  const portrait = innerWidth <= 960;
  const usable = (innerWidth > 960 ? $('#sidePanel').getBoundingClientRect().left : innerWidth) / innerWidth;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  const span = portrait ? 3.7 : 5.15;
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const byWidth = span / (tanV * camera.aspect * usable);
  const byHeight = (portrait ? 2.35 : 2.9) / tanV;
  const dist = Math.max(byWidth, byHeight);
  const elevation = portrait ? 0.42 : 0.32;
  camera.position.set(0, Math.sin(elevation) * dist + 0.6, Math.cos(elevation) * dist);
  const look = new THREE.Vector3(-0.2, portrait ? 1.15 : 1.55, 0.2);
  look.x += (0.5 - usable / 2) * 2 * dist * tanV * camera.aspect;
  if (portrait) {
    const panelTop = $('#sidePanel').getBoundingClientRect().top;
    const visible = Math.max(0.28, panelTop / innerHeight);
    look.y -= (0.5 - visible / 2) * 2 * dist * tanV;
    look.y += 1.05;
    look.x -= 0.28;
  }
  camera.lookAt(look);
}

function resize() {
  if (!renderer) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, softwareGL ? 1 : 2));
  renderer.setSize(innerWidth, innerHeight, false);
  applyCamera();
}

function operationLabel(operation) {
  if (operation.type === 'x') return t('operationX');
  if (operation.type === 'divide') return t('operationDivide', operation.amount);
  return t('operationConstant', constantAmount(operation, state.left, state.right));
}


function stepFeedback() {
  const step = state.steps[state.steps.length - 1];
  const label = operationLabel(step);
  const equation = equationText(state.left, state.right);
  const next = nextStepHint();
  return t('stepFeedback', label, equation, next);
}

function nextStepHint() {
  const ops = LEVELS[state.level].operations;
  const usable = ops.filter((operation) => canApply(operation, state.left, state.right, state.solved));
  if (!usable.length) return t('nextLook');
  return t('nextDo', operationLabel(usable[0]));
}

function setStatus(text, tone = '') {
  const status = $('#status');
  status.textContent = text;
  status.className = 'status' + (tone ? ' ' + tone : '');
}

function renderNav() {
  $('#actNav').innerHTML = LEVELS.map((_, index) => {
    const done = index < state.level || state.completed;
    const current = index === state.level && !state.completed;
    return '<span class="mission-btn ' + (done ? 'done' : current ? 'current' : '') + '">' + (done ? '✓' : index + 1) + '</span>';
  }).join('');
}

function render() {
  const copy = t('acts')[state.level];
  document.title = t('doc');
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  $('#actNumber').textContent = String(state.level + 1);
  $('#actKicker').textContent = copy.kicker;
  $('#actTitle').textContent = copy.title;
  $('#actPrompt').textContent = copy.prompt;
  if (!state.solved && tumble === 0) {
    if (state.steps.length) setStatus(stepFeedback(), 'good');
    else setStatus(copy.status);
  }
  if (state.solved) setStatus(t('solved', LEVELS[state.level].answer), 'good');
  $('#equation').textContent = equationText(state.left, state.right);
  $('#soundBtn').setAttribute('aria-label', sound.muted ? t('soundOn') : t('soundOff'));
  $('#soundBtn').setAttribute('aria-pressed', String(sound.muted));
  $('#soundBtn').textContent = sound.muted ? '🔇' : '🔊';
  $('#themeBtn').setAttribute('aria-label', t('theme'));
  $('#langBtn').textContent = lang === 'zh' ? 'EN' : '中';
  $('#themeBtn').textContent = document.documentElement.dataset.theme === 'light' ? '🌙' : '☀️';
  renderNav();
  $('#operationList').innerHTML = LEVELS[state.level].operations.map((operation, index) =>
    '<button class="operation" type="button" data-operation="' + index + '" ' + (canApply(operation, state.left, state.right, state.solved) || demo.active ? (demo.active ? 'disabled' : '') : 'disabled') + '>' + operationLabel(operation) + '</button>').join('');
  $('#historyList').innerHTML = state.steps.length
    ? state.steps.map((step) => '<li>' + t('operationStep', operationLabel(step), step.equation) + '</li>').join('')
    : '<li class="empty">' + t('emptyHistory') + '</li>';
  $('#nextBtn').hidden = !state.solved || demo.active;
  $('#nextBtn').querySelector('span').textContent = state.level === LEVELS.length - 1 ? t('finalTitle') : t('nextAct');
  syncScene();
}

function checkSolved() {
  const value = isolatedValue(state.left, state.right);
  if (value == null || value !== LEVELS[state.level].answer) return;
  state.solved = true;
  celebration = performance.now();
  hop = 1;
  setStatus(t('solved', value), 'good');
  sound.success();
  window.cool?.stage?.('act' + (state.level + 1));
}

function applyChosen(operation) {
  if (demo.active || tumble > 0) return;
  if (!canApply(operation, state.left, state.right, state.solved)) {
    setStatus(t('invalid'), 'bad');
    sound.error();
    return;
  }
  const label = operationLabel(operation);
  const next = applyOperation(operation, state.left, state.right);
  state.left = next.left;
  state.right = next.right;
  state.steps.push({ type: operation.type, amount: next.amount, equation: equationText(state.left, state.right) });
  sound.move();
  hop = 1;
  window.cool?.track?.('balance_both_sides', { act: state.level + 1, operation: operation.type });
  checkSolved();
  saveState();
  render();
}

function sneak(side) {
  if (demo.active || tumble > 0 || state.solved) return;
  tiltTarget = side === 'left' ? -0.42 : 0.42;
  tumble = 1;
  setStatus(t('sneakFail'), 'bad');
  sound.error();
  window.cool?.track?.('tip_one_side', { act: state.level + 1, side });
  setTimeout(() => {
    tiltTarget = 0;
    tumble = 0;
  }, 1050);
}

function resetLevel() {
  if (demo.active) return;
  state = freshLevel(state.level);
  tiltTarget = 0;
  tumble = 0;
  celebration = 0;
  saveState();
  render();
}

function showFinale() {
  state.completed = true;
  $('#revealWeight').textContent = LEVELS.at(-1).answer + ' kg';
  $('#finalEquations').innerHTML = LEVELS.map((level) =>
    '<span>' + expression(level.left) + ' = ' + expression(level.right) + ' → x = ' + level.answer + '</span>').join('');
  $('#finale').hidden = false;
  $('.course').inert = true;
  requestAnimationFrame(() => $('#playAgainBtn').focus());
}
function hideFinale() {
  $('#finale').hidden = true;
  $('.course').inert = false;
}
function nextLevel() {
  if (!state.solved || demo.active) return;
  if (state.level < LEVELS.length - 1) {
    state = freshLevel(state.level + 1);
    celebration = 0;
    saveState();
    render();
    sound.move();
    return;
  }
  state.completed = true;
  saveState();
  window.cool?.complete?.();
  sound.finale();
  showFinale();
}
function playAgain() {
  hideFinale();
  state = freshLevel(0);
  saveState();
  render();
}

function applyDemoStep(i) {
  demo.step = i;
  const step = I18N[lang].demo[i];
  $('#demoBadge').textContent = (i + 1) + ' / 5';
  $('#demoTitle').textContent = step.title;
  $('#demoWhat').textContent = step.what;
  $('#demoHow').textContent = step.how;
  $('#demoPrevBtn').disabled = i === 0;
  $('#demoNextBtn').innerHTML = i === 4 ? '<span>' + t('demoFinish') + '</span> ✓' : '<span>' + t('demoNext') + '</span> →';
  document.querySelectorAll('#demoProgress .demo-seg').forEach((seg, idx) => seg.classList.toggle('is-on', idx <= i));
  tiltTarget = i === 4 ? -0.28 : 0;
  hop = 1;
}
function startDemo() {
  demo.active = true;
  demo.snapshot = JSON.parse(JSON.stringify(state));
  $('#demoCard').hidden = false;
  applyDemoStep(0);
  render();
}
function stopDemo() {
  demo.active = false;
  $('#demoCard').hidden = true;
  tiltTarget = 0;
  if (demo.snapshot) state = demo.snapshot;
  render();
  if (state.completed) showFinale();
}

$('#operationList').addEventListener('click', (event) => {
  const button = event.target.closest('[data-operation]');
  if (!button) return;
  applyChosen(LEVELS[state.level].operations[Number(button.dataset.operation)]);
});
document.querySelectorAll('.sneak').forEach((button) => button.addEventListener('click', () => sneak(button.dataset.side)));
$('#resetBtn').addEventListener('click', resetLevel);
$('#hintBtn').addEventListener('click', () => { if (demo.active) return; setStatus(t('hintText')[state.level]); sound.move(); });
$('#nextBtn').addEventListener('click', nextLevel);
$('#playAgainBtn').addEventListener('click', playAgain);
$('#soundBtn').addEventListener('click', () => {
  sound.muted = !sound.muted;
  try { localStorage.setItem(SOUND_KEY, sound.muted ? '1' : '0'); } catch {}
  render();
});
$('#langBtn').addEventListener('click', () => window.cool.preferences.toggleLang());
$('#themeBtn').addEventListener('click', () => window.cool.preferences.toggleTheme());
$('#demoBtn').addEventListener('click', () => demo.active ? stopDemo() : startDemo());
$('#demoCloseBtn').addEventListener('click', stopDemo);
$('#demoPrevBtn').addEventListener('click', () => { if (demo.step > 0) applyDemoStep(demo.step - 1); });
$('#demoNextBtn').addEventListener('click', () => { if (demo.step >= 4) stopDemo(); else applyDemoStep(demo.step + 1); });

window.cool.bindI18n(I18N, {
  onChange({ t: translate, lang: next }) {
    lang = next;
    t = translate;
    render();
    if (demo.active) applyDemoStep(demo.step);
    if (state.completed) showFinale();
  },
});

if (state.completed) showFinale();
resize();
render();

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  tilt += (tiltTarget - tilt) * Math.min(1, dt * 8);
  beam.rotation.z = tilt;
  const bob = Math.sin(now / 420) * 0.035;
  ringmaster.position.y = bob;
  ringmaster.rotation.y = Math.sin(now / 900) * 0.15;
  ringmaster.userData.arms[1].rotation.z = -0.5 + Math.sin(now / 280) * 0.35;
  audience.forEach((who, index) => {
    who.position.y = Math.sin(now / 500 + index) * 0.04;
    who.rotation.y = Math.sin(now / 800 + index) * 0.2;
  });
  if (hop > 0) hop = Math.max(0, hop - dt * 1.8);
  [leftGroup, rightGroup].forEach((group) => {
    group.children.forEach((child, index) => {
      child.position.y = hop * Math.sin(now / 90 + index) * 0.12;
      if (tumble) child.rotation.z = Math.sin(now / 70 + index) * 0.5;
      else child.rotation.z *= 0.8;
    });
  });
  renderer.render(scene, camera);
  updateLabels();
}
window.addEventListener('resize', resize);
requestAnimationFrame(frame);
