import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import {
  MIN_DISCS,
  MAX_DISCS,
  PEG_SHORT,
  minMoves,
  totalStates,
  createInitialPegs,
  clonePegs,
  topDisc,
  validateMove,
  applyMove,
  isSolved,
  generateOptimalMoves,
  solveFromState,
  getNextHint,
  getRecursionStages,
  evaluateRun,
  brahmaLegendStats,
  discDimensions,
  stageForMoveIndex,
} from './model.mjs';

const I18N = {
  zh: {
    doc: '汉诺塔挑战 · KidsLab',
    back: '返回平台',
    title: '汉诺塔挑战',
    langBtn: 'EN',
    demoStart: '完整演示',
    controls: '工坊台',
    hudMoves: '已走步数',
    hudFormula: '最少步数 2ⁿ−1',
    hudLeft: '距终点最少还需',
    pegA: '起点',
    pegB: '借用',
    pegC: '终点',
    viewFront: '📐 经典正视',
    viewOrbit: '✨ 工艺侧赏',
    viewTop: '🛰 俯视全局',
    viewClose: '🔍 塔顶特写',
    discTitle: '🎨 圆盘层数',
    actionTitle: '⚡ 操控与提示',
    undo: '撤销',
    hint: '下一步提示',
    solve: '自动演示解',
    stopSolve: '停止演示',
    reset: '重新开始',
    speedLabel: '演示速度',
    recTitle: '🧩 递归拆解三部曲',
    legendTitle: '🏛 梵塔 64 层传说',
    kbdHint: '快捷键：按 1 / 2 / 3 选柱 · Z 撤销 · H 提示 · R 重置 · 拖拽旋转视角',
    nogl: '当前环境不支持 WebGL 3D 渲染，仍可使用下方柱子按钮完成汉诺塔挑战与最优解法演示。',
    demoWhat: '这是什么',
    demoPlay: '怎么玩',
    demoPrev: '← 上一步',
    demoNext: '下一步 →',
    demoFinish: '开始挑战 ✓',
    demoAuto: '自动播放中 · 点击画面可接管',
    demoPaused: '已自由接管 · 点按钮继续',
    winMoves: '步数',
    winMin: '最少',
    winEff: '效率',
    again: '再来一局',
    nextLevel: '挑战下一层',
    tipStart: '点一根黄铜柱拿起最上面的圆盘，再点另一根放下 🙌',
    tipHold: (d, p) => `已拿起 ${d} 号盘（来自 ${p} 柱），请选要放下的柱子`,
    tipBadLarger: (d, b) => `⚠️ 大盘子（${d} 号）不能压在小盘子（${b} 号）上面！`,
    tipBadEmpty: '这根柱子上还没有圆盘哦，换一根试试',
    tipUndo: '已撤销上一步',
    tipHint: (d, from, to, left) => `💡 推荐：把 ${d} 号盘从 ${from} 移到 ${to}（剩余最少 ${left} 步）`,
    tipSolving: '🤖 正在按最优递归序列演示搬运……',
    tipStopped: '已暂停演示，轮到你继续操作！',
    tipSolvedTitle: '太棒了！搬运成功！',
    tipSolvedPerfect: (m) => `你只用了 ${m} 步 —— 正好是最少步数 2ⁿ−1，完美三星！🌟`,
    tipSolvedOk: (m, opt) => `你用了 ${m} 步完成（最少 ${opt} 步），再试试更接近最优解？`,
    tipSolvedBot: (m) => `自动演示用了最少 ${m} 步完成！轮到你亲手挑战啦！`,
    layers: (n) => `${n} 层`,
    stepsLeft: (k) => (k === 0 ? '已完成 ✓' : `${k} 步`),
    stateNote: (n, s, m) => `合法摆法总数 3^${n} = ${s} 种 · 最少 2^${n}−1 = ${m} 步`,
    stage0Title: (sub) => `先把 1..${sub} 号移到 B 柱`,
    stage0Sub: (m) => `借用 C 柱 · 需 ${m} 步`,
    stage1Title: (n) => `把最大 ${n} 号盘移到 C 柱`,
    stage1Sub: '一步到位 · 需 1 步',
    stage2Title: (sub) => `把 1..${sub} 号从 B 移回 C 柱`,
    stage2Sub: (m) => `借用 A 柱 · 需 ${m} 步`,
    legendYears: (y) => `≈ ${y} 亿年`,
    legendDesc: (mult) => `若每秒搬 1 个盘子，搬完 64 层需要 2⁶⁴−1 步，约是宇宙年龄（138 亿年）的 ${mult} 倍！`,
    stepsBadge: (i, t) => `步骤 ${i} / ${t}`,
    demoSteps: [
      {
        title: '欢迎来到 3D 汉诺塔工坊！',
        what: '这是一座胡桃木与黄铜打造的经典「汉诺塔」：所有彩漆圆盘起初按大在下、小在上叠在 A 柱，目标是一次搬一个，把整座塔完整搬到 C 柱。',
        play: '拖拽画面可以 360° 欣赏木纹与漆面光泽；点黄铜柱或下方 A/B/C 按钮（快捷键 1/2/3）即可拿起和放下圆盘。',
      },
      {
        title: '唯一铁律：大盘不能压小盘！',
        what: '每次只能拿柱子最顶端的 1 个圆盘；看看现在，尝试把 2 号盘直接放到 1 号盘上会立刻弹回并亮起红光提示。',
        play: '所以你需要灵活借用中间的 B 柱做「中转站」，先给大盘腾出空位。',
      },
      {
        title: '最小奇迹：先移开上方小塔',
        what: '我们切到 3 层塔演示：想搬动底部最大的 3 号盘，第一步不是碰它，而是先把上面 2 个小盘子整体挪到借用柱 B！',
        play: '留意金色虚线弧光 —— 它会画出最优解法中下一个圆盘的飞行轨迹。',
      },
      {
        title: '递归三部曲：T(n) = 2·T(n−1) + 1',
        what: '现在 3 号盘一步落入 C 柱，最后只需再把 B 柱的小塔整体搬到 C 柱！3 层塔最少只需要 3 + 1 + 3 = 7 步。',
        play: '每次多加 1 个圆盘，最少步数就要翻倍再加 1，这就是计算机科学著名的「递归」与指数增长！',
      },
      {
        title: '挑战 2ⁿ − 1 极限与 64 层传说！',
        what: '传说印度神庙有 64 层金盘，每秒搬 1 步要 5845 亿年才能搬完！而在工坊里，你可以从 3 层一路挑战到 8 层（255 步）。',
        play: '点击「开始挑战」回到你的桌面，试着拿满三星完美效率，或者点「下一步提示」随时求助！',
      },
    ],
  },
  en: {
    doc: 'Tower of Hanoi · KidsLab',
    back: 'Back',
    title: 'Tower of Hanoi',
    langBtn: '中',
    demoStart: 'Guided Demo',
    controls: 'Workshop',
    hudMoves: 'Moves',
    hudFormula: 'Minimum 2ⁿ−1',
    hudLeft: 'Optimal Left',
    pegA: 'Start',
    pegB: 'Spare',
    pegC: 'Goal',
    viewFront: '📐 Front',
    viewOrbit: '✨ Workshop',
    viewTop: '🛰 Top',
    viewClose: '🔍 Close-up',
    discTitle: '🎨 Discs',
    actionTitle: '⚡ Controls & Hint',
    undo: 'Undo',
    hint: 'Hint',
    solve: 'Auto Solve',
    stopSolve: 'Stop',
    reset: 'Restart',
    speedLabel: 'Speed',
    recTitle: '🧩 Recursion Stages',
    legendTitle: '🏛 64-Disc Legend',
    kbdHint: 'Keys: 1 / 2 / 3 pick peg · Z undo · H hint · R reset · Drag to orbit',
    nogl: 'WebGL 3D is unavailable here; you can still play using the A/B/C peg buttons below.',
    demoWhat: 'What is this',
    demoPlay: 'How to play',
    demoPrev: '← Prev',
    demoNext: 'Next →',
    demoFinish: 'Start Playing ✓',
    demoAuto: 'Auto-playing · Interact to take over',
    demoPaused: 'Free control · Click next to resume',
    winMoves: 'Moves',
    winMin: 'Min',
    winEff: 'Efficiency',
    again: 'Play Again',
    nextLevel: 'Next Level',
    tipStart: 'Tap a brass peg to lift its top disc, then tap another peg to place it 🙌',
    tipHold: (d, p) => `Holding disc ${d} from peg ${p} — choose a destination peg`,
    tipBadLarger: (d, b) => `⚠️ Disc ${d} is too big to sit on disc ${b}!`,
    tipBadEmpty: 'That peg has no discs yet — pick another one',
    tipUndo: 'Undid last move',
    tipHint: (d, from, to, left) => `💡 Hint: move disc ${d} from ${from} → ${to} (${left} left)`,
    tipSolving: '🤖 Playing the optimal recursive solution…',
    tipStopped: 'Demo paused — your turn!',
    tipSolvedTitle: 'Bravo! Tower Complete!',
    tipSolvedPerfect: (m) => `Solved in ${m} moves — exact 2ⁿ−1 minimum! 3-star perfection! 🌟`,
    tipSolvedOk: (m, opt) => `Solved in ${m} moves (minimum is ${opt}). Can you get even closer?`,
    tipSolvedBot: (m) => `Auto-solve finished in ${m} optimal moves! Your turn to try!`,
    layers: (n) => `${n} Discs`,
    stepsLeft: (k) => (k === 0 ? 'Solved ✓' : `${k} moves`),
    stateNote: (n, s, m) => `Total legal states 3^${n} = ${s} · Min 2^${n}−1 = ${m} moves`,
    stage0Title: (sub) => `Move discs 1..${sub} to Peg B`,
    stage0Sub: (m) => `Using C as spare · ${m} moves`,
    stage1Title: (n) => `Move largest disc ${n} to Peg C`,
    stage1Sub: 'Single direct move · 1 move',
    stage2Title: (sub) => `Move discs 1..${sub} from B to C`,
    stage2Sub: (m) => `Using A as spare · ${m} moves`,
    legendYears: (y) => `≈ ${y}B years`,
    legendDesc: (mult) => `At 1 move/second, 64 discs need 2⁶⁴−1 moves — about ${mult}× the age of the universe (13.8B yrs)!`,
    stepsBadge: (i, t) => `Step ${i} / ${t}`,
    demoSteps: [
      {
        title: 'Welcome to the 3D Tower of Hanoi!',
        what: 'Crafted in walnut and brushed brass, all lacquered rainbow discs begin stacked largest-to-smallest on Peg A. Move the entire tower to Peg C, one disc at a time.',
        play: 'Drag to orbit 360° and admire the lacquer sheen; click pegs or press A/B/C (keys 1/2/3) to pick up and drop discs.',
      },
      {
        title: 'One Golden Rule: Big Never on Small!',
        what: 'You may only lift a peg’s top disc. Watch what happens when we try dropping disc 2 onto disc 1 — it bounces back with a red warning ring.',
        play: 'Use the middle Spare peg B creatively as your staging platform to free up larger discs.',
      },
      {
        title: 'Recursive Secret: Clear the Sub-Tower',
        what: 'On a 3-disc tower, don’t touch the bottom disc 3 first. Move the smaller 2-disc sub-tower over to Peg B together!',
        play: 'Notice the glowing golden arc — it previews the optimal flying path of the next recommended disc.',
      },
      {
        title: 'Three Stages: T(n) = 2·T(n−1) + 1',
        what: 'Now disc 3 slides cleanly to Goal Peg C, and the 2-disc sub-tower hops onto C! Total: 3 + 1 + 3 = 7 optimal moves.',
        play: 'Each added disc doubles the minimum moves plus 1 — pure recursion and exponential growth!',
      },
      {
        title: 'Challenge 2ⁿ − 1 & the 64-Disc Myth!',
        what: 'A legendary 64-disc tower takes ~584.5 billion years at 1 move per second! Try mastering 3 to 8 discs (up to 255 moves) right here.',
        play: 'Click Start Playing to restore your desk, earn 3 stars, or tap Hint anytime you want guidance!',
      },
    ],
  },
};

const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));

let lang = window.cool?.preferences?.lang === 'en' ? 'en' : (localStorage.getItem('kidslab.lang') === 'en' ? 'en' : 'zh');
let theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
let soundOn = true;

const t = () => I18N[lang];

const state = {
  n: 4,
  pegs: createInitialPegs(4),
  history: [],
  moves: 0,
  selectedPeg: null,
  hoverPeg: null,
  solving: false,
  solveQueue: [],
  solveSpeed: 1,
  solveTotal: 0,
  solveIdx: 0,
  botWin: false,
  hintMove: null,
  activeStage: -1,
  anim: null, // active flying disc animation
  badFlash: { peg: -1, timer: 0 },
  demo: {
    active: false,
    step: 0,
    paused: false,
    timer: 0,
    snapshot: null,
  },
};

/* ---------- Web Audio Semantic Sound ---------- */
let audioCtx = null;
function ensureAudio() {
  if (!soundOn) return null;
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
function playDiscTone(disc, type = 'drop') {
  const ctx = ensureAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const idx = Math.max(0, Math.min(7, state.n - disc));
  const baseFreq = PENTATONIC[idx] * (type === 'pick' ? 1.18 : 1.0);
  osc.type = type === 'pick' ? 'sine' : 'triangle';
  osc.frequency.setValueAtTime(baseFreq, now);
  if (type === 'drop') {
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.96, now + 0.14);
  }
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(type === 'pick' ? 0.08 : 0.14, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + (type === 'pick' ? 0.12 : 0.24));
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.26);
}

function playErrorKnock() {
  const ctx = ensureAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(140, now);
  osc.frequency.exponentialRampToValueAtTime(92, now + 0.12);
  gain.gain.setValueAtTime(0.09, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.15);
}

function playWinFanfare() {
  const ctx = ensureAudio();
  if (!ctx) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => {
    const now = ctx.currentTime + i * 0.09;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.13, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.45);
  });
}

/* ---------- Toast helper ---------- */
function setToast(msg, kind = 'neutral') {
  const box = $('#statusToast');
  const txt = $('#statusText');
  txt.textContent = msg;
  box.classList.toggle('is-bad', kind === 'bad');
  box.classList.toggle('is-good', kind === 'good');
}

/* ---------- Three.js Scene ---------- */
const container = $('#hanoiScene');
let renderer = null;
let scene = null;
let camera = null;
let controls = null;
let hasWebGL = true;

const PEG_X = [-3.1, 0, 3.1];
const BASE_TOP_Y = 0.56;
const PEG_HEIGHT = 3.25;
const LIFT_Y = BASE_TOP_Y + PEG_HEIGHT + 0.68;

const VIEWS = {
  front: { pos: new THREE.Vector3(1.55, 4.9, 13.0), target: new THREE.Vector3(1.55, 1.35, 0) },
  orbit: { pos: new THREE.Vector3(8.2, 5.6, 10.6), target: new THREE.Vector3(1.4, 1.3, 0) },
  top: { pos: new THREE.Vector3(1.5, 14.5, 2.8), target: new THREE.Vector3(1.5, 0.6, 0) },
  close: { pos: new THREE.Vector3(-2.6, 3.5, 6.2), target: new THREE.Vector3(-1.4, 1.6, 0) },
};
let camGoal = null;

let pegGroups = [];
let pegHalos = [];
let pegPickMeshes = [];
let plaqueMaterials = [];
let discMeshes = new Map(); // disc number -> THREE.Group
let discGroup = null;
let hintArcGroup = null;
let hintArcLine = null;
let hintBead = null;
let confettiGroup = null;
let confettiItems = [];
let ambientLights = {};
let tableMat = null;
let skyMesh = null;

function makeWoodTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5c3b23';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 190; i++) {
    const y = (i / 190) * 512;
    const tone = 68 + Math.floor(Math.sin(i * 0.27) * 18 + Math.cos(i * 0.09) * 12);
    ctx.strokeStyle = `rgba(${tone + 26}, ${Math.floor(tone * 0.68)}, ${Math.floor(tone * 0.36)}, 0.42)`;
    ctx.lineWidth = 1.5 + (i % 4);
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 64) {
      ctx.lineTo(x, y + Math.sin(x * 0.015 + i * 0.2) * 3.5);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePlaqueTexture(letter, subLabel) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 256, 96);
  grad.addColorStop(0, '#f3d078');
  grad.addColorStop(0.5, '#d9a441');
  grad.addColorStop(1, '#b87d1c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#6d470e';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 246, 86);
  ctx.fillStyle = '#2d1a06';
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${letter} · ${subLabel}`, 128, 50);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDiscBadgeTexture(num, hex) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = 'rgba(255, 250, 236, 0.94)';
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = hex;
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.fillStyle = '#2a1f16';
  ctx.font = '900 66px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(num), 64, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFloorTexture(isDark) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = isDark ? '#1a1512' : '#ece3d5';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = isDark ? 'rgba(245, 198, 120, 0.06)' : 'rgba(120, 88, 52, 0.07)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSkyDome(isDark) {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  if (isDark) {
    g.addColorStop(0, '#0c0a0d');
    g.addColorStop(0.55, '#1d1612');
    g.addColorStop(1, '#2a1f16');
  } else {
    g.addColorStop(0, '#dfeaf2');
    g.addColorStop(0.45, '#f4ede2');
    g.addColorStop(1, '#e8dac6');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function initThree() {
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch {
    hasWebGL = false;
    $('#nogl').hidden = false;
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = theme === 'dark' ? 1.12 : 1.04;
  container.appendChild(renderer.domElement);

  scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 80);
  const initV = getResponsiveView('front');
  camera.position.copy(initV.pos);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.target.copy(initV.target);
  controls.minDistance = 4.2;
  controls.maxDistance = 19;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.addEventListener('start', () => {
    camGoal = null;
    if (state.demo.active && !state.demo.paused) {
      pauseDemoForTakeover();
    }
  });

  // Sky dome
  const skyGeo = new THREE.SphereGeometry(38, 24, 16);
  const skyMat = new THREE.MeshBasicMaterial({ map: buildSkyDome(theme === 'dark'), side: THREE.BackSide });
  skyMesh = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyMesh);

  // Lights
  const hemi = new THREE.HemisphereLight('#fff8eb', '#5e442c', theme === 'dark' ? 0.55 : 0.9);
  const key = new THREE.DirectionalLight('#fff2da', theme === 'dark' ? 2.2 : 1.9);
  key.position.set(6.5, 11.5, 7.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 2;
  key.shadow.camera.far = 30;
  key.shadow.camera.left = -7;
  key.shadow.camera.right = 7;
  key.shadow.camera.top = 7;
  key.shadow.camera.bottom = -7;
  key.shadow.bias = -0.0005;

  const rim = new THREE.DirectionalLight('#93c5fd', theme === 'dark' ? 0.85 : 0.45);
  rim.position.set(-7, 5, -6);
  const fill = new THREE.PointLight('#fbbf24', theme === 'dark' ? 14 : 6, 18);
  fill.position.set(0, 4.5, 5.5);

  scene.add(hemi, key, rim, fill);
  ambientLights = { hemi, key, rim, fill };

  // Gallery floor / tabletop
  tableMat = new THREE.MeshStandardMaterial({
    map: makeFloorTexture(theme === 'dark'),
    roughness: 0.78,
    metalness: 0.04,
  });
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 0.2, 64), tableMat);
  floor.position.y = -0.1;
  floor.receiveShadow = true;
  scene.add(floor);

  // Stepped Walnut Artisan Base
  const walnutMat = new THREE.MeshStandardMaterial({
    map: makeWoodTexture(),
    roughness: 0.36,
    metalness: 0.06,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#e5b857',
    metalness: 0.9,
    roughness: 0.24,
  });
  const darkBrassMat = new THREE.MeshStandardMaterial({
    color: '#a87c2d',
    metalness: 0.85,
    roughness: 0.32,
  });

  const baseLower = new THREE.Mesh(new RoundedBoxGeometry(10.2, 0.34, 3.8, 5, 0.09), walnutMat);
  baseLower.position.y = 0.17;
  baseLower.castShadow = true;
  baseLower.receiveShadow = true;
  scene.add(baseLower);

  const brassStrip = new THREE.Mesh(new RoundedBoxGeometry(9.92, 0.06, 3.52, 3, 0.025), brassMat);
  brassStrip.position.y = 0.345;
  scene.add(brassStrip);

  const baseUpper = new THREE.Mesh(new RoundedBoxGeometry(9.6, 0.24, 3.24, 5, 0.08), walnutMat);
  baseUpper.position.y = 0.44;
  baseUpper.castShadow = true;
  baseUpper.receiveShadow = true;
  scene.add(baseUpper);

  // Decorative corner brass rivets
  const rivetGeo = new THREE.CylinderGeometry(0.075, 0.095, 0.05, 16);
  for (const sx of [-4.45, 4.45]) {
    for (const sz of [-1.28, 1.28]) {
      const r = new THREE.Mesh(rivetGeo, brassMat);
      r.position.set(sx, BASE_TOP_Y + 0.02, sz);
      scene.add(r);
    }
  }

  // Three Turned Brass Pegs + Plaques + Selection Halos
  const pegProfile = [
    new THREE.Vector2(0.0, 0),
    new THREE.Vector2(0.36, 0),
    new THREE.Vector2(0.34, 0.07),
    new THREE.Vector2(0.24, 0.12),
    new THREE.Vector2(0.16, 0.19),
    new THREE.Vector2(0.135, 0.26),
    new THREE.Vector2(0.12, PEG_HEIGHT - 0.18),
    new THREE.Vector2(0.155, PEG_HEIGHT - 0.11),
    new THREE.Vector2(0.13, PEG_HEIGHT - 0.05),
    new THREE.Vector2(0.065, PEG_HEIGHT),
    new THREE.Vector2(0.0, PEG_HEIGHT + 0.025),
  ];
  const pegGeo = new THREE.LatheGeometry(pegProfile, 32);

  pegGroups = [];
  pegHalos = [];
  pegPickMeshes = [];
  plaqueMaterials = [];

  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group();
    g.position.set(PEG_X[i], BASE_TOP_Y, 0);

    const pegMesh = new THREE.Mesh(pegGeo, brassMat);
    pegMesh.castShadow = true;
    pegMesh.receiveShadow = true;
    g.add(pegMesh);

    // Subtle inlaid dark brass base ring
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.025, 12, 32), darkBrassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.012;
    g.add(ring);

    // Glow halo ring for hover / select / hint / error
    const haloMat = new THREE.MeshBasicMaterial({
      color: '#f59e0b',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const halo = new THREE.Mesh(new THREE.RingGeometry(1.16, 1.36, 48), haloMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.018;
    g.add(halo);
    pegHalos.push(halo);

    // Engraved brass front plaque
    const subLabels = lang === 'zh' ? ['起点', '借用', '终点'] : ['START', 'SPARE', 'GOAL'];
    const pMat = new THREE.MeshStandardMaterial({
      map: makePlaqueTexture(PEG_SHORT[i], subLabels[i]),
      metalness: 0.72,
      roughness: 0.28,
    });
    plaqueMaterials.push(pMat);
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.46, 0.48), pMat);
    plaque.rotation.x = -0.32;
    plaque.position.set(0, -0.12, 1.88);
    g.add(plaque);

    // Invisible generous hit-cylinder for effortless touch/mouse raycasting
    const pick = new THREE.Mesh(
      new THREE.CylinderGeometry(1.36, 1.36, PEG_HEIGHT + 0.9, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    pick.position.y = (PEG_HEIGHT + 0.5) / 2;
    pick.userData.pegIdx = i;
    g.add(pick);
    pegPickMeshes.push(pick);

    scene.add(g);
    pegGroups.push(g);
  }

  // Subtle decorative workshop props (back left brass compass, back right miniature books)
  buildWorkshopProps(brassMat, walnutMat);

  // Discs container
  discGroup = new THREE.Group();
  scene.add(discGroup);

  // Hint Ghost Arc
  hintArcGroup = new THREE.Group();
  hintArcGroup.visible = false;
  const arcMat = new THREE.LineDashedMaterial({ color: '#f59e0b', dashSize: 0.24, gapSize: 0.14, linewidth: 2 });
  const arcGeo = new THREE.BufferGeometry();
  hintArcLine = new THREE.Line(arcGeo, arcMat);
  hintBead = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 16, 16),
    new THREE.MeshBasicMaterial({ color: '#fde047' })
  );
  hintArcGroup.add(hintArcLine, hintBead);
  scene.add(hintArcGroup);

  // Confetti group
  confettiGroup = new THREE.Group();
  scene.add(confettiGroup);

  rebuildDiscMeshes();
  layoutDiscsInstant();

  // Pointer interaction on canvas
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downPos = null;

  renderer.domElement.addEventListener('pointermove', (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pegPickMeshes, false);
    state.hoverPeg = hits.length > 0 ? hits[0].object.userData.pegIdx : null;
    renderer.domElement.style.cursor = state.hoverPeg !== null ? 'pointer' : 'grab';
  });

  renderer.domElement.addEventListener('pointerdown', (e) => {
    downPos = { x: e.clientX, y: e.clientY };
  });

  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!downPos) return;
    const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    downPos = null;
    if (dist > 8) return; // user was orbiting camera
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pegPickMeshes, false);
    if (hits.length > 0) {
      if (state.demo.active && !state.demo.paused) pauseDemoForTakeover();
      handlePegClick(hits[0].object.userData.pegIdx);
    }
  });

  window.addEventListener('resize', () => {
    if (!renderer || !camera) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Expose light debug hook for E2E inspection
  window.__HANOI_DEBUG__ = {
    getState: () => ({
      n: state.n,
      moves: state.moves,
      pegs: clonePegs(state.pegs),
      selectedPeg: state.selectedPeg,
      solving: state.solving,
      demoActive: state.demo.active,
      demoStep: state.demo.step,
    }),
    setView: (v) => setViewPreset(v),
  };

  requestAnimationFrame(animate);
}

function buildWorkshopProps(brassMat, walnutMat) {
  // Miniature brass hourglass at back-left (symbolizing Brahma's 64-disc legend)
  const hg = new THREE.Group();
  hg.position.set(-5.8, 0, -2.5);
  const capGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.08, 24);
  const capBot = new THREE.Mesh(capGeo, walnutMat);
  capBot.position.y = 0.04;
  const capTop = new THREE.Mesh(capGeo, walnutMat);
  capTop.position.y = 1.24;
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#fff9ec',
    roughness: 0.12,
    metalness: 0.18,
    transparent: true,
    opacity: 0.36,
  });
  const coneBot = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.56, 20), glassMat);
  coneBot.position.y = 0.36;
  const coneTop = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.56, 20), glassMat);
  coneTop.rotation.x = Math.PI;
  coneTop.position.y = 0.92;
  const sandMat = new THREE.MeshStandardMaterial({ color: '#e5a93c', roughness: 0.85 });
  const sand = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.28, 16), sandMat);
  sand.position.y = 0.22;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.18, 10), brassMat);
    rod.position.set(Math.cos(a) * 0.38, 0.64, Math.sin(a) * 0.38);
    hg.add(rod);
  }
  hg.add(capBot, capTop, coneBot, coneTop, sand);
  scene.add(hg);

  // Stacked miniature reference blocks at back-right
  const stackColors = ['#1e3a5f', '#7c2d12', '#14532d'];
  stackColors.forEach((col, i) => {
    const b = new THREE.Mesh(
      new RoundedBoxGeometry(1.15 - i * 0.14, 0.22, 0.78 - i * 0.08, 2, 0.03),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 })
    );
    b.position.set(5.75, 0.11 + i * 0.22, -2.45);
    b.rotation.y = (i - 1) * 0.18;
    b.castShadow = true;
    b.receiveShadow = true;
    scene.add(b);
  });
}

function updatePlaqueLanguage() {
  if (plaqueMaterials.length !== 3) return;
  const subLabels = lang === 'zh' ? ['起点', '借用', '终点'] : ['START', 'SPARE', 'GOAL'];
  plaqueMaterials.forEach((mat, i) => {
    if (mat.map) mat.map.dispose();
    mat.map = makePlaqueTexture(PEG_SHORT[i], subLabels[i]);
    mat.needsUpdate = true;
  });
}

function createDiscGroup(disc, n) {
  const { outerRadius, innerRadius, height, color } = discDimensions(disc, n);
  const g = new THREE.Group();
  const bevel = Math.min(0.075, height * 0.3);
  const profile = [
    new THREE.Vector2(innerRadius, 0),
    new THREE.Vector2(outerRadius - bevel, 0),
    new THREE.Vector2(outerRadius, bevel),
    new THREE.Vector2(outerRadius, height - bevel),
    new THREE.Vector2(outerRadius - bevel, height),
    new THREE.Vector2(innerRadius + 0.02, height),
    new THREE.Vector2(innerRadius, height - 0.025),
    new THREE.Vector2(innerRadius, 0),
  ];
  const geo = new THREE.LatheGeometry(profile, 40);
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.22,
    metalness: 0.12,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);

  // Subtle brass inlay groove near rim
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(outerRadius - bevel * 0.6, 0.011, 8, 40),
    new THREE.MeshStandardMaterial({ color: '#f7d98b', metalness: 0.9, roughness: 0.25 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = height * 0.5;
  g.add(rim);

  // Number badge on front & back rim
  const badgeTex = makeDiscBadgeTexture(disc, color);
  const badgeSize = Math.max(0.22, height * 0.88);
  const badgeMat = new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true });
  for (const sgn of [1, -1]) {
    const badge = new THREE.Mesh(new THREE.PlaneGeometry(badgeSize, badgeSize), badgeMat);
    badge.position.set(0, height * 0.5, sgn * (outerRadius + 0.008));
    if (sgn < 0) badge.rotation.y = Math.PI;
    g.add(badge);
  }
  g.userData.height = height;
  g.userData.disc = disc;
  return g;
}

function rebuildDiscMeshes() {
  if (!discGroup) return;
  while (discGroup.children.length > 0) {
    discGroup.remove(discGroup.children[0]);
  }
  discMeshes.clear();
  for (let d = 1; d <= state.n; d++) {
    const g = createDiscGroup(d, state.n);
    discMeshes.set(d, g);
    discGroup.add(g);
  }
}

function targetYForStack(pegIdx, stackPos) {
  let y = BASE_TOP_Y;
  const stack = state.pegs[pegIdx];
  for (let i = 0; i < stackPos; i++) {
    y += discDimensions(stack[i], state.n).height + 0.008;
  }
  return y;
}

function layoutDiscsInstant() {
  if (!discGroup) return;
  for (let p = 0; p < 3; p++) {
    const stack = state.pegs[p];
    for (let i = 0; i < stack.length; i++) {
      const d = stack[i];
      const mesh = discMeshes.get(d);
      if (!mesh) continue;
      const lifted = state.selectedPeg === p && i === stack.length - 1;
      mesh.position.set(PEG_X[p], lifted ? LIFT_Y : targetYForStack(p, i), 0);
      mesh.scale.set(1, 1, 1);
    }
  }
}

function updateHintArc(move) {
  state.hintMove = move;
  if (!hintArcGroup) return;
  if (!move) {
    hintArcGroup.visible = false;
    return;
  }
  const fromIdx = move.from;
  const toIdx = move.to;
  const yStart = targetYForStack(fromIdx, Math.max(0, state.pegs[fromIdx].length - 1)) + 0.3;
  const yEnd = targetYForStack(toIdx, state.pegs[toIdx].length) + 0.3;
  const start = new THREE.Vector3(PEG_X[fromIdx], yStart, 0);
  const end = new THREE.Vector3(PEG_X[toIdx], yEnd, 0);
  const mid = new THREE.Vector3((start.x + end.x) / 2, LIFT_Y + 0.65, 0);
  const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
  const pts = curve.getPoints(36);
  hintArcLine.geometry.dispose();
  hintArcLine.geometry = new THREE.BufferGeometry().setFromPoints(pts);
  hintArcLine.computeLineDistances();
  hintArcGroup.userData.curve = curve;
  hintArcGroup.visible = true;
}

function spawnConfetti() {
  if (!confettiGroup) return;
  while (confettiGroup.children.length > 0) confettiGroup.remove(confettiGroup.children[0]);
  confettiItems = [];
  const colors = ['#f43f5e', '#fb923c', '#facc15', '#22c55e', '#06b6d4', '#8b5cf6', '#fbbf24'];
  const geo = new THREE.BoxGeometry(0.11, 0.03, 0.17);
  for (let i = 0; i < 64; i++) {
    const m = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ color: colors[i % colors.length] })
    );
    m.position.set(PEG_X[2], BASE_TOP_Y + 1.8, 0);
    const angle = Math.random() * Math.PI * 2;
    const speed = 1.4 + Math.random() * 2.8;
    confettiItems.push({
      mesh: m,
      vx: Math.cos(angle) * speed,
      vy: 3.4 + Math.random() * 3.8,
      vz: Math.sin(angle) * speed,
      rx: (Math.random() - 0.5) * 9,
      ry: (Math.random() - 0.5) * 9,
      life: 2.2 + Math.random() * 1.1,
    });
    confettiGroup.add(m);
  }
}

/* ---------- Move Animation ---------- */
function startMoveAnimation(from, to, disc, onComplete) {
  const fromStack = state.pegs[from];
  const startY = targetYForStack(from, Math.max(0, fromStack.length - 1));
  const endY = targetYForStack(to, state.pegs[to].length);
  state.anim = {
    disc,
    from,
    to,
    startX: PEG_X[from],
    endX: PEG_X[to],
    startY,
    endY,
    t: 0,
    dur: state.solving ? Math.max(0.16, 0.52 / state.solveSpeed) : 0.34,
    onComplete,
  };
}

function executeMove(from, to, { isAuto = false, onDone = null } = {}) {
  const check = validateMove(state.pegs, from, to);
  if (!check.ok) {
    if (check.reason === 'larger') {
      playErrorKnock();
      state.badFlash = { peg: to, timer: 0.7 };
      setToast(t().tipBadLarger(check.disc, check.blocking), 'bad');
    }
    return false;
  }
  if (!isAuto) state.history.push(clonePegs(state.pegs));
  updateHintArc(null);
  state.selectedPeg = null;
  playDiscTone(check.disc, 'pick');

  const afterApply = () => {
    const next = applyMove(state.pegs, from, to);
    if (!next) return;
    state.pegs = next;
    state.moves += 1;
    layoutDiscsInstant();
    playDiscTone(check.disc, 'drop');
    syncUI();

    if (isSolved(state.pegs, state.n, 2)) {
      if (state.solving) state.botWin = true;
      state.solving = false;
      state.solveQueue = [];
      state.activeStage = -1;
      spawnConfetti();
      playWinFanfare();
      if (!state.demo.active) showWinModal();
    }
    if (onDone) onDone();
  };

  if (hasWebGL) {
    startMoveAnimation(from, to, check.disc, afterApply);
  } else {
    afterApply();
  }
  return true;
}

function handlePegClick(pegIdx) {
  if (state.solving || state.anim) return;
  if (state.selectedPeg === null) {
    const d = topDisc(state.pegs, pegIdx);
    if (d === null) {
      setToast(t().tipBadEmpty, 'bad');
      playErrorKnock();
      return;
    }
    state.selectedPeg = pegIdx;
    playDiscTone(d, 'pick');
    setToast(t().tipHold(d, PEG_SHORT[pegIdx]));
    layoutDiscsInstant();
    syncUI();
    return;
  }
  if (state.selectedPeg === pegIdx) {
    state.selectedPeg = null;
    setToast(t().tipStart);
    layoutDiscsInstant();
    syncUI();
    return;
  }
  const src = state.selectedPeg;
  const check = validateMove(state.pegs, src, pegIdx);
  if (!check.ok) {
    if (check.reason === 'larger') {
      playErrorKnock();
      state.badFlash = { peg: pegIdx, timer: 0.75 };
      setToast(t().tipBadLarger(check.disc, check.blocking), 'bad');
    }
    state.selectedPeg = null;
    layoutDiscsInstant();
    syncUI();
    return;
  }
  executeMove(src, pegIdx, { isAuto: false });
}

/* ---------- Auto-Solve ---------- */
function stopSolving() {
  state.solving = false;
  state.solveQueue = [];
  state.activeStage = -1;
  updateHintArc(null);
  setToast(t().tipStopped);
  syncUI();
}

function startSolving() {
  if (state.solving) {
    stopSolving();
    return;
  }
  if (isSolved(state.pegs, state.n, 2)) {
    resetPuzzle(state.n);
  }
  state.selectedPeg = null;
  state.botWin = false;
  const plan = state.moves === 0
    ? generateOptimalMoves(state.n, 0, 2, 1)
    : solveFromState(state.pegs, 2);
  state.solveQueue = plan;
  state.solveTotal = plan.length;
  state.solveIdx = 0;
  state.solving = true;
  setToast(t().tipSolving);
  syncUI();
  pumpSolveQueue();
}

function pumpSolveQueue() {
  if (!state.solving) return;
  if (state.solveQueue.length === 0) {
    state.solving = false;
    state.activeStage = -1;
    syncUI();
    return;
  }
  const next = state.solveQueue.shift();
  if (state.moves === state.solveIdx) {
    state.activeStage = stageForMoveIndex(state.solveIdx, state.n);
  } else {
    state.activeStage = -1;
  }
  state.solveIdx += 1;
  syncUI();
  executeMove(next.from, next.to, {
    isAuto: true,
    onDone: () => {
      if (!state.solving) return;
      const delay = Math.max(40, 180 / state.solveSpeed);
      setTimeout(pumpSolveQueue, delay);
    },
  });
}

/* ---------- Reset / Undo / Hint ---------- */
function resetPuzzle(newN = state.n) {
  state.solving = false;
  state.solveQueue = [];
  state.anim = null;
  state.n = Math.min(MAX_DISCS, Math.max(MIN_DISCS, newN));
  state.pegs = createInitialPegs(state.n);
  state.history = [];
  state.moves = 0;
  state.selectedPeg = null;
  state.botWin = false;
  state.activeStage = -1;
  updateHintArc(null);
  $('#winModal').hidden = true;
  rebuildDiscMeshes();
  layoutDiscsInstant();
  setToast(t().tipStart);
  syncUI();
}

function undoMove() {
  if (state.solving || state.anim || state.history.length === 0) return;
  state.pegs = state.history.pop();
  state.moves = Math.max(0, state.moves - 1);
  state.selectedPeg = null;
  updateHintArc(null);
  layoutDiscsInstant();
  setToast(t().tipUndo);
  syncUI();
}

function showHint() {
  if (state.solving || state.anim) return;
  const h = getNextHint(state.pegs, 2);
  if (!h) {
    setToast(t().stepsLeft(0), 'good');
    return;
  }
  updateHintArc(h);
  setToast(t().tipHint(h.disc, PEG_SHORT[h.from], PEG_SHORT[h.to], h.remaining), 'good');
  syncUI();
}

function showWinModal() {
  const ev = evaluateRun(state.moves, state.n);
  $('#winStars').textContent = state.botWin
    ? '🤖'
    : '★'.repeat(ev.stars) + '☆'.repeat(Math.max(0, 3 - ev.stars));
  $('#winTitle').textContent = t().tipSolvedTitle;
  $('#winSummary').textContent = state.botWin
    ? t().tipSolvedBot(state.moves)
    : (ev.perfect ? t().tipSolvedPerfect(state.moves) : t().tipSolvedOk(state.moves, ev.optimal));
  $('#winMovesVal').textContent = String(state.moves);
  $('#winMinVal').textContent = String(ev.optimal);
  $('#winEffVal').textContent = state.botWin ? '100%' : `${ev.efficiency}%`;
  $('#winNextBtn').disabled = state.n >= MAX_DISCS;
  $('#winModal').hidden = false;
}

/* ---------- Views & Theme ---------- */
function getResponsiveView(name) {
  const v = VIEWS[name];
  if (!v) return null;
  if (window.innerWidth <= 960) {
    return {
      pos: new THREE.Vector3(v.pos.x - v.target.x, v.pos.y + 0.6, v.pos.z * 1.18),
      target: new THREE.Vector3(0, v.target.y, v.target.z),
    };
  }
  return { pos: v.pos.clone(), target: v.target.clone() };
}
function setViewPreset(name) {
  const v = getResponsiveView(name);
  if (!v) return;
  camGoal = v;
  $$('.view-pill').forEach((b) => b.classList.toggle('is-active', b.dataset.view === name));
}

function applyTheme(next) {
  theme = next === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  if (window.cool?.preferences?.setTheme) window.cool.preferences.setTheme(theme);
  try { localStorage.setItem('kidslab.theme', theme); } catch { /* ignore */ }
  $('#themeBtn').textContent = theme === 'dark' ? '☀️' : '🌙';
  if (skyMesh) {
    skyMesh.material.map?.dispose();
    skyMesh.material.map = buildSkyDome(theme === 'dark');
    skyMesh.material.needsUpdate = true;
  }
  if (tableMat) {
    tableMat.map?.dispose();
    tableMat.map = makeFloorTexture(theme === 'dark');
    tableMat.needsUpdate = true;
  }
  if (renderer) renderer.toneMappingExposure = theme === 'dark' ? 1.12 : 1.04;
  if (ambientLights.hemi) {
    ambientLights.hemi.intensity = theme === 'dark' ? 0.55 : 0.9;
    ambientLights.key.intensity = theme === 'dark' ? 2.2 : 1.9;
    ambientLights.rim.intensity = theme === 'dark' ? 0.85 : 0.45;
    ambientLights.fill.intensity = theme === 'dark' ? 14 : 6;
  }
}

/* ---------- 5-Step Bilingual Guided Demo ---------- */
function clearDemoTimer() {
  if (state.demo.timer) {
    clearTimeout(state.demo.timer);
    state.demo.timer = 0;
  }
}

function startGuidedDemo() {
  if (!state.demo.active) {
    state.demo.snapshot = {
      n: state.n,
      pegs: clonePegs(state.pegs),
      history: state.history.map(clonePegs),
      moves: state.moves,
      camPos: camera ? camera.position.clone() : null,
      camTarget: controls ? controls.target.clone() : null,
    };
  }
  state.solving = false;
  state.solveQueue = [];
  state.anim = null;
  state.demo.active = true;
  state.demo.paused = false;
  $('#winModal').hidden = true;
  $('#demoCard').hidden = false;
  goDemoStep(0);
}

function pauseDemoForTakeover() {
  clearDemoTimer();
  state.demo.paused = true;
  $('#demoHint').textContent = t().demoPaused;
}

function endGuidedDemo({ restore = true } = {}) {
  clearDemoTimer();
  state.demo.active = false;
  state.demo.paused = false;
  state.activeStage = -1;
  state.solving = false;
  state.anim = null;
  updateHintArc(null);
  $('#demoCard').hidden = true;

  if (restore && state.demo.snapshot) {
    const snap = state.demo.snapshot;
    state.n = snap.n;
    state.pegs = clonePegs(snap.pegs);
    state.history = snap.history.map(clonePegs);
    state.moves = snap.moves;
    state.selectedPeg = null;
    rebuildDiscMeshes();
    layoutDiscsInstant();
    if (snap.camPos && snap.camTarget) {
      camGoal = { pos: snap.camPos.clone(), target: snap.camTarget.clone() };
    }
    state.demo.snapshot = null;
  }
  setToast(t().tipStart);
  syncUI();
}

function goDemoStep(stepIdx) {
  clearDemoTimer();
  const clamped = Math.max(0, Math.min(4, stepIdx));
  state.demo.step = clamped;
  state.demo.paused = false;
  renderDemoCard();

  if (clamped === 0) {
    state.activeStage = -1;
    updateHintArc(null);
    setViewPreset('orbit');
    state.n = 4;
    state.pegs = createInitialPegs(4);
    state.moves = 0;
    rebuildDiscMeshes();
    layoutDiscsInstant();
    syncUI();
  } else if (clamped === 1) {
    state.n = 3;
    state.pegs = [[3, 2], [], [1]];
    state.moves = 1;
    state.activeStage = -1;
    rebuildDiscMeshes();
    layoutDiscsInstant();
    setViewPreset('front');
    updateHintArc(null);
    state.badFlash = { peg: 2, timer: 1.5 };
    setToast(t().tipBadLarger(2, 1), 'bad');
    syncUI();
  } else if (clamped === 2) {
    state.n = 3;
    state.pegs = createInitialPegs(3);
    state.moves = 0;
    state.activeStage = 0;
    rebuildDiscMeshes();
    layoutDiscsInstant();
    setViewPreset('front');
    updateHintArc({ from: 0, to: 1, disc: 2 });
    // Gently show 3 quick moves to move discs 1..2 onto peg B
    const subMoves = [[0, 2], [0, 1], [2, 1]];
    let i = 0;
    const playNext = () => {
      if (!state.demo.active || state.demo.step !== 2 || i >= subMoves.length) return;
      const [a, b] = subMoves[i++];
      executeMove(a, b, { isAuto: true, onDone: () => {
        if (state.demo.active && state.demo.step === 2) {
          state.demo.timer = setTimeout(playNext, 360);
        }
      } });
    };
    state.demo.timer = setTimeout(playNext, 500);
    syncUI();
  } else if (clamped === 3) {
    state.n = 3;
    state.pegs = [[3], [2, 1], []];
    state.moves = 3;
    state.activeStage = 1;
    rebuildDiscMeshes();
    layoutDiscsInstant();
    setViewPreset('front');
    updateHintArc({ from: 0, to: 2, disc: 3 });
    state.demo.timer = setTimeout(() => {
      if (!state.demo.active || state.demo.step !== 3) return;
      executeMove(0, 2, { isAuto: true, onDone: () => {
        state.activeStage = 2;
        syncUI();
        const finishMoves = [[1, 0], [1, 2], [0, 2]];
        let j = 0;
        const nextFin = () => {
          if (!state.demo.active || state.demo.step !== 3 || j >= finishMoves.length) return;
          const [a, b] = finishMoves[j++];
          executeMove(a, b, { isAuto: true, onDone: () => {
            state.demo.timer = setTimeout(nextFin, 280);
          } });
        };
        state.demo.timer = setTimeout(nextFin, 420);
      } });
    }, 650);
    syncUI();
  } else if (clamped === 4) {
    state.activeStage = -1;
    updateHintArc(null);
    setViewPreset('orbit');
    syncUI();
  }

  // Schedule auto-advance except on final step
  if (clamped < 4 && !state.demo.paused) {
    const dur = clamped === 2 || clamped === 3 ? 10500 : 9500;
    state.demo.timer = setTimeout(() => {
      if (state.demo.active && !state.demo.paused && state.demo.step === clamped) {
        goDemoStep(clamped + 1);
      }
    }, dur);
  }
}

function renderDemoCard() {
  const s = t().demoSteps[state.demo.step];
  $('#demoBadge').textContent = t().stepsBadge(state.demo.step + 1, 5);
  $('#demoTitle').textContent = s.title;
  $('#demoWhatText').textContent = s.what;
  $('#demoPlayText').textContent = s.play;
  $('#demoHint').textContent = state.demo.paused ? t().demoPaused : t().demoAuto;
  $('#demoPrevBtn').disabled = state.demo.step === 0;
  $('#demoNextBtn').textContent = state.demo.step === 4 ? t().demoFinish : t().demoNext;
  $$('#demoDots span').forEach((el, idx) => el.classList.toggle('is-active', idx === state.demo.step));
}

/* ---------- UI Sync ---------- */
function buildDiscPicker() {
  const host = $('#discPick');
  host.innerHTML = '';
  for (let d = MIN_DISCS; d <= MAX_DISCS; d++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'disc-btn';
    btn.dataset.n = String(d);
    btn.textContent = String(d);
    btn.addEventListener('click', () => {
      if (state.demo.active) pauseDemoForTakeover();
      resetPuzzle(d);
    });
    host.appendChild(btn);
  }
}

function syncUI() {
  const opt = minMoves(state.n);
  const rem = solveFromState(state.pegs, 2).length;
  const sup = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
  const expStr = String(state.n).split('').map((ch) => sup[Number(ch)] || ch).join('');

  $('#hudMoves').textContent = `${state.moves} / ${opt}`;
  $('#hudFormula').textContent = `2${expStr} − 1 = ${opt}`;
  $('#hudLeft').textContent = t().stepsLeft(rem);

  $('#discCountLabel').textContent = t().layers(state.n);
  $('#stateSpaceNote').textContent = t().stateNote(state.n, totalStates(state.n).toLocaleString(), opt);
  $$('.disc-btn').forEach((b) => b.classList.toggle('is-active', Number(b.dataset.n) === state.n));

  for (let i = 0; i < 3; i++) {
    $('#pegCount' + i).textContent = String(state.pegs[i].length);
  }
  $$('.peg-btn').forEach((b) => {
    const idx = Number(b.dataset.peg);
    b.classList.toggle('is-selected', state.selectedPeg === idx);
    b.classList.toggle('is-hint', state.hintMove && (state.hintMove.from === idx || state.hintMove.to === idx));
  });

  $('#undoBtn').disabled = state.solving || state.history.length === 0;
  $('#solveBtn').innerHTML = state.solving
    ? `⏹ <span data-t="stopSolve">${t().stopSolve}</span>`
    : `🤖 <span data-t="solve">${t().solve}</span>`;

  // Recursion stages card
  const stages = getRecursionStages(state.n);
  $('#recBadge').textContent = `T(${state.n}) = 2·T(${state.n - 1})+1`;
  $('#stageTitle0').textContent = t().stage0Title(state.n - 1);
  $('#stageSub0').textContent = t().stage0Sub(stages[0].moves);
  $('#stageTitle1').textContent = t().stage1Title(state.n);
  $('#stageSub1').textContent = t().stage1Sub;
  $('#stageTitle2').textContent = t().stage2Title(state.n - 1);
  $('#stageSub2').textContent = t().stage2Sub(stages[2].moves);
  $$('.stage-item').forEach((el) => {
    el.classList.toggle('is-active', Number(el.dataset.stage) === state.activeStage);
  });

  const legend = brahmaLegendStats();
  $('#legendYears').textContent = t().legendYears(legend.yearsApproxBillion.toLocaleString());
  $('#legendDesc').textContent = t().legendDesc(legend.universeMultiple);
}

function applyLang() {
  document.title = t().doc;
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  $('#langBtn').textContent = t().langBtn;
  $$('[data-t]').forEach((el) => {
    const key = el.dataset.t;
    if (typeof t()[key] === 'string') el.textContent = t()[key];
  });
  updatePlaqueLanguage();
  if (state.demo.active) renderDemoCard();
  else setToast(t().tipStart);
  syncUI();
}

/* ---------- Animation Loop ---------- */
let prevTime = performance.now();
let clockSec = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - prevTime) / 1000);
  prevTime = now;
  clockSec += dt;

  // Smooth camera transition
  if (camGoal && controls && camera) {
    camera.position.lerp(camGoal.pos, Math.min(1, dt * 4.5));
    controls.target.lerp(camGoal.target, Math.min(1, dt * 4.5));
    if (camera.position.distanceTo(camGoal.pos) < 0.04) {
      camera.position.copy(camGoal.pos);
      controls.target.copy(camGoal.target);
      camGoal = null;
    }
  }
  controls?.update();

  // Gentle hover bob for selected disc
  if (state.selectedPeg !== null && !state.anim) {
    const d = topDisc(state.pegs, state.selectedPeg);
    const m = d !== null ? discMeshes.get(d) : null;
    if (m) m.position.y = LIFT_Y + Math.sin(clockSec * 5.2) * 0.08;
  }

  // Parabolic arc animation for moving disc
  if (state.anim) {
    const a = state.anim;
    a.t = Math.min(1, a.t + dt / a.dur);
    const mesh = discMeshes.get(a.disc);
    if (mesh) {
      const e = a.t < 0.5 ? 2 * a.t * a.t : 1 - Math.pow(-2 * a.t + 2, 2) / 2;
      if (a.t < 0.25) {
        const u = a.t / 0.25;
        mesh.position.set(a.startX, THREE.MathUtils.lerp(a.startY, LIFT_Y, 1 - (1 - u) * (1 - u)), 0);
      } else if (a.t < 0.72) {
        const u = (a.t - 0.25) / 0.47;
        const arcBoost = Math.sin(u * Math.PI) * 0.55;
        mesh.position.set(THREE.MathUtils.lerp(a.startX, a.endX, u), LIFT_Y + arcBoost, 0);
      } else {
        const u = (a.t - 0.72) / 0.28;
        const bounce = Math.sin(u * Math.PI) * 0.06;
        mesh.position.set(a.endX, THREE.MathUtils.lerp(LIFT_Y, a.endY, u * u), 0);
        mesh.scale.set(1 + bounce * 0.35, 1 - bounce * 0.45, 1 + bounce * 0.35);
      }
      void e;
    }
    if (a.t >= 1) {
      const done = a.onComplete;
      state.anim = null;
      if (done) done();
    }
  }

  // Peg halo highlights
  if (state.badFlash.timer > 0) state.badFlash.timer = Math.max(0, state.badFlash.timer - dt);
  for (let i = 0; i < 3; i++) {
    const halo = pegHalos[i];
    if (!halo) continue;
    const isBad = state.badFlash.peg === i && state.badFlash.timer > 0;
    const isSel = state.selectedPeg === i;
    const isHint = state.hintMove && (state.hintMove.from === i || state.hintMove.to === i);
    const isHover = state.hoverPeg === i;
    if (isBad) {
      halo.material.color.set('#ef4444');
      halo.material.opacity = 0.78 * Math.abs(Math.sin(clockSec * 14));
    } else if (isSel) {
      halo.material.color.set('#f59e0b');
      halo.material.opacity = 0.72 + Math.sin(clockSec * 6) * 0.14;
    } else if (isHint) {
      halo.material.color.set('#10b981');
      halo.material.opacity = 0.52 + Math.sin(clockSec * 5) * 0.18;
    } else if (isHover) {
      halo.material.color.set('#fbbf24');
      halo.material.opacity = 0.38;
    } else {
      halo.material.opacity = 0;
    }
  }

  // Animated traveling bead along hint arc
  if (hintArcGroup?.visible && hintArcGroup.userData.curve) {
    const u = (clockSec * 0.85) % 1;
    hintBead.position.copy(hintArcGroup.userData.curve.getPoint(u));
  }

  // Confetti physics
  for (let i = confettiItems.length - 1; i >= 0; i--) {
    const c = confettiItems[i];
    c.life -= dt;
    c.vy -= 9.8 * dt;
    c.mesh.position.x += c.vx * dt;
    c.mesh.position.y += c.vy * dt;
    c.mesh.position.z += c.vz * dt;
    c.mesh.rotation.x += c.rx * dt;
    c.mesh.rotation.y += c.ry * dt;
    if (c.mesh.position.y < 0.04) {
      c.mesh.position.y = 0.04;
      c.vy *= -0.35;
      c.vx *= 0.65;
      c.vz *= 0.65;
    }
    if (c.life <= 0) {
      confettiGroup.remove(c.mesh);
      confettiItems.splice(i, 1);
    }
  }

  renderer?.render(scene, camera);
}

/* ---------- Event Wiring ---------- */
function bindEvents() {
  buildDiscPicker();

  $$('.peg-btn').forEach((b) => {
    b.addEventListener('click', () => {
      if (state.demo.active && !state.demo.paused) pauseDemoForTakeover();
      handlePegClick(Number(b.dataset.peg));
    });
  });

  $$('.view-pill').forEach((b) => {
    b.addEventListener('click', () => setViewPreset(b.dataset.view));
  });

  $('#undoBtn').addEventListener('click', undoMove);
  $('#hintBtn').addEventListener('click', showHint);
  $('#solveBtn').addEventListener('click', () => {
    if (state.demo.active) pauseDemoForTakeover();
    startSolving();
  });
  $('#resetBtn').addEventListener('click', () => {
    if (state.demo.active) endGuidedDemo({ restore: false });
    resetPuzzle(state.n);
  });

  $$('#speedChips .chip-btn').forEach((b) => {
    b.addEventListener('click', () => {
      state.solveSpeed = Number(b.dataset.speed) || 1;
      $$('#speedChips .chip-btn').forEach((x) => x.classList.toggle('is-active', x === b));
    });
  });

  $('#themeBtn').addEventListener('click', () => applyTheme(theme === 'dark' ? 'light' : 'dark'));
  $('#langBtn').addEventListener('click', () => {
    lang = lang === 'zh' ? 'en' : 'zh';
    try { localStorage.setItem('kidslab.lang', lang); } catch { /* ignore */ }
    if (window.cool?.preferences?.setLang) window.cool.preferences.setLang(lang);
    applyLang();
  });
  $('#soundBtn').addEventListener('click', () => {
    soundOn = !soundOn;
    $('#soundBtn').textContent = soundOn ? '🔊' : '🔇';
    $('#soundBtn').setAttribute('aria-pressed', String(soundOn));
  });

  $('#panelToggleBtn').addEventListener('click', () => {
    const open = $('#controlPanel').classList.toggle('is-open');
    $('#panelToggleBtn').setAttribute('aria-expanded', String(open));
  });

  $('#demoBtn').addEventListener('click', startGuidedDemo);
  $('#demoCloseBtn').addEventListener('click', () => endGuidedDemo({ restore: true }));
  $('#demoPrevBtn').addEventListener('click', () => { goDemoStep(state.demo.step - 1); pauseDemoForTakeover(); });
  $('#demoNextBtn').addEventListener('click', () => {
    if (state.demo.step >= 4) endGuidedDemo({ restore: true });
    else { goDemoStep(state.demo.step + 1); pauseDemoForTakeover(); }
  });

  $('#winReplayBtn').addEventListener('click', () => resetPuzzle(state.n));
  $('#winNextBtn').addEventListener('click', () => resetPuzzle(Math.min(MAX_DISCS, state.n + 1)));

  window.addEventListener('keydown', (e) => {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === '1' || e.key === '2' || e.key === '3') handlePegClick(Number(e.key) - 1);
    else if (e.key === 'z' || e.key === 'Z') undoMove();
    else if (e.key === 'h' || e.key === 'H') showHint();
    else if (e.key === 'r' || e.key === 'R') resetPuzzle(state.n);
    else if (e.key === 'Escape' && state.demo.active) endGuidedDemo({ restore: true });
  });
}

bindEvents();
applyTheme(theme);
applyLang();
initThree();
syncUI();
