import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import {
  MIN_DEN,
  MAX_DEN,
  WALL_DENOMINATORS,
  clampInt,
  normalizeFraction,
  simplifyFraction,
  toMixedNumber,
  formatDecimal,
  getEquivalentFractions,
  getWallMatches,
  compareFractions,
  operateFractions,
  CHALLENGES,
  evaluateChallenge,
} from './model.mjs';

const SAVE_KEY = 'kidslab.fraction-lab.v2';
const SOUND_KEY = 'kidslab.sound.muted';
const DEMO_STEP_MS = 7500;

const I18N = {
  zh: {
    doc: '🍕 分数披萨店 · KidsLab',
    back: '返回平台',
    title: '分数披萨店',
    demoStart: '完整演示',
    demoStop: '退出演示',
    controls: '控制台',
    nogl: '当前环境不支持 WebGL 3D 渲染，仍可通过右侧控制台探索分数、等值转换、通分比较与加减运算。',
    hudFraction: '当前分数',
    hudDecPct: '小数 · 百分数',
    hudForm: '最简 / 带分数',
    viewOverview: '工作台全景',
    viewPie: '切片特写',
    viewWall: '等值砖墙',
    viewRuler: '数轴标尺',
    modeExplore: '探究',
    modeCompare: '比较',
    modeOperate: '运算',
    modeChallenge: '挑战',
    numerator: '分子（取几份）',
    denominator: '分母（均分几份）',
    presetsTitle: '经典分数速切',
    stylePizza: '🍕 手工披萨',
    styleCeramic: '🏺 釉面圆盘',
    equivTitle: '等值分数与化简',
    simplifyBtn: '✂️ 一键约分',
    fracA: '分数 A',
    fracB: '分数 B',
    lcdTitle: '通分放大镜',
    cmpPresets: '经典对比组',
    animateOp: '播放合并 / 扣除动画',
    opStepsTitle: '通分运算步骤',
    opPresets: '经典算式',
    checkBtn: '端上餐桌',
    hintBtn: '提示',
    demoWhat: '这是什么',
    demoPlay: '怎么玩',
    demoPrev: '← 上一步',
    demoNext: '下一步 →',
    demoFinish: '开始探索 ✓',
    demoAuto: '自动演示中',
    demoPaused: '手动浏览中',
    simplifiedTag: (s) => `最简 ${s}`,
    mixedTag: (m) => `带分数 ${m}`,
    wholeTag: (w) => `整数 ${w}`,
    statusExplore: '点击 3D 披萨切片即可增减分子，或拖动画布旋转观察分数砖墙 🍕',
    statusCompare: '并排对比两块 3D 分数披萨，观察黄铜数轴游标谁更靠右 ⚖️',
    statusOperate: '点击播放动画，看异分母分数如何先通分再合并或扣除 ➕',
    statusChallenge: '根据订单要求切出正确分数，然后点击「端上餐桌」验收 🏆',
    exploreZero: '分子为 0，表示 1 份也没有取，数值等于 0。',
    exploreWhole: (n, d, w) => `${n}/${d} 刚好凑满 ${w} 个完整圆盘！`,
    exploreImproper: (n, d, mixed, simp) =>
      `假分数 ${n}/${d} 超过 1 个整体，第二块 3D 披萨已展开，等于带分数 ${mixed}${simp ? `（最简 ${simp}）` : ''}。`,
    exploreCanSimplify: (n, d, sn, sd, g) =>
      `${n}/${d} 的分子分母有公因数 ${g}，约分后等于最简分数 ${sn}/${sd}；砖墙上的竖向光束已标出所有等值切法。`,
    exploreSimplest: (n, d, left) =>
      `${n}/${d} 已经是最简分数，同盘还剩 ${left}/${d}；看看后方等值砖墙上哪几行与它精准对齐。`,
    cmpEqual: (a, b, lcd) => `通分到分母 ${lcd} 后，两个分数分子完全相同，它们是等值分数（${a} = ${b}）！`,
    cmpDiff: (bigger, smaller, diff) => `${bigger} 大于 ${smaller}，两者相差 ${diff}，数轴上靠右的游标数值更大。`,
    opNegWarn: '减法中分数 A 小于分数 B，请增大 A 或减小 B 以保证结果为非负分数。',
    opResultNote: (lcd, simp, mixed, dec) =>
      `先通分到最小公倍数 ${lcd} 再运算，结果约分为 ${simp}${mixed ? `（带分数 ${mixed}）` : ''}，小数 ${dec}。`,
    challengeRound: (i, n) => `关卡 ${i} / ${n}`,
    challengeSolved: (k, n) => `已完成 ${k} / ${n}`,
    fbOk: '太棒了！这份 3D 分数披萨精准达标，客人赞不绝口！🎉',
    fbWrongDen: (reqD) => `分母还不对哦，这道题需要把披萨平均切成 ${reqD} 份（分母 = ${reqD}）。`,
    fbNotSimplified: '数值已经对了，但还可以继续约分！试着把分子和分母同时除以公因数。',
    fbTooSmall: '目前切出的份量偏少了一点，再多加几块试试看！',
    fbTooBig: '目前切出的份量偏多了一点，减少几块试试看！',
  },
  en: {
    doc: '🍕 Fraction Pizzeria · KidsLab',
    back: 'Back',
    title: 'Fraction Pizzeria',
    demoStart: 'Guided Demo',
    demoStop: 'Exit Demo',
    controls: 'Controls',
    nogl: 'WebGL 3D is unavailable here, but you can still explore fractions, equivalents, comparison, and arithmetic using the panel.',
    hudFraction: 'Fraction',
    hudDecPct: 'Decimal · Percent',
    hudForm: 'Simplified / Mixed',
    viewOverview: 'Workbench',
    viewPie: 'Pie Close-up',
    viewWall: 'Brick Wall',
    viewRuler: 'Number Line',
    modeExplore: 'Explore',
    modeCompare: 'Compare',
    modeOperate: 'Operate',
    modeChallenge: 'Challenge',
    numerator: 'Numerator (taken)',
    denominator: 'Denominator (parts)',
    presetsTitle: 'Quick Slices',
    stylePizza: '🍕 Artisan Pizza',
    styleCeramic: '🏺 Ceramic Glaze',
    equivTitle: 'Equivalents & Simplifying',
    simplifyBtn: '✂️ Simplify',
    fracA: 'Fraction A',
    fracB: 'Fraction B',
    lcdTitle: 'Common Denominator',
    cmpPresets: 'Classic Pairs',
    animateOp: 'Animate Merge / Subtract',
    opStepsTitle: 'Step-by-Step LCD',
    opPresets: 'Classic Equations',
    checkBtn: 'Serve Order',
    hintBtn: 'Hint',
    demoWhat: 'What is this',
    demoPlay: 'How to play',
    demoPrev: '← Prev',
    demoNext: 'Next →',
    demoFinish: 'Start Exploring ✓',
    demoAuto: 'Auto-playing',
    demoPaused: 'Manual step',
    simplifiedTag: (s) => `Simplest ${s}`,
    mixedTag: (m) => `Mixed ${m}`,
    wholeTag: (w) => `Whole ${w}`,
    statusExplore: 'Click any 3D pizza slice to change the numerator, or drag to orbit the workshop 🍕',
    statusCompare: 'Compare two 3D pizzas side-by-side and check which cursor sits further right ⚖️',
    statusOperate: 'Press Animate to watch unlike fractions find a common denominator and combine ➕',
    statusChallenge: 'Slice the exact order requested, then hit Serve Order to check 🏆',
    exploreZero: 'Numerator is 0 — no slices taken, total value is 0.',
    exploreWhole: (n, d, w) => `${n}/${d} fills exactly ${w} whole pizza${w > 1 ? 's' : ''}!`,
    exploreImproper: (n, d, mixed, simp) =>
      `Improper fraction ${n}/${d} exceeds 1 whole — a second 3D board slides in, showing mixed number ${mixed}${simp ? ` (simplest ${simp})` : ''}.`,
    exploreCanSimplify: (n, d, sn, sd, g) =>
      `${n}/${d} shares factor ${g} and simplifies to ${sn}/${sd}. Check the glowing vertical beam on the brick wall!`,
    exploreSimplest: (n, d, left) =>
      `${n}/${d} is already in lowest terms, leaving ${left}/${d} on the board. Check the brick wall for aligned rows.`,
    cmpEqual: (a, b, lcd) => `With common denominator ${lcd}, both numerators match — ${a} and ${b} are equivalent!`,
    cmpDiff: (bigger, smaller, diff) => `${bigger} is greater than ${smaller} by ${diff}; its brass ruler cursor sits further right.`,
    opNegWarn: 'For subtraction, make Fraction A at least as large as Fraction B to keep the result non-negative.',
    opResultNote: (lcd, simp, mixed, dec) =>
      `Using LCD = ${lcd}, the simplified result is ${simp}${mixed ? ` (mixed ${mixed})` : ''}, or ${dec}.`,
    challengeRound: (i, n) => `Level ${i} / ${n}`,
    challengeSolved: (k, n) => `Solved ${k} / ${n}`,
    fbOk: 'Spot on! Your 3D fraction pizza matches the order perfectly! 🎉',
    fbWrongDen: (reqD) => `Check the denominator — this order requires ${reqD} equal slices (d = ${reqD}).`,
    fbNotSimplified: 'The value is right, but it can still be simplified! Divide numerator and denominator by their GCD.',
    fbTooSmall: 'A little too small — try adding a slice or two!',
    fbTooBig: 'A little too much — try taking fewer slices!',
  },
};

const DEMO_STEPS = [
  {
    view: 'overview',
    mode: 'explore',
    n: 3,
    d: 4,
    style: 'pizza',
    title: { zh: '欢迎来到 3D 分数工坊', en: 'Welcome to the 3D Fraction Workshop' },
    what: {
      zh: '眼前是橡木切板上的 3D 立体披萨、后方等值分数砖墙与前方 0–2 黄铜数轴，三者实时联动表示同一个分数 3/4。',
      en: 'Before you are the 3D pizza board, the equivalent brick wall behind it, and the 0–2 brass number line — all synchronized to show 3/4.',
    },
    play: {
      zh: '直接点击 3D 披萨上的任意一块切片即可增减分子，也可以拖动空白处旋转视角、滚轮缩放。',
      en: 'Click any 3D pizza slice directly to change the numerator, or drag to orbit and scroll to zoom.',
    },
  },
  {
    view: 'wall',
    mode: 'explore',
    n: 4,
    d: 8,
    style: 'pizza',
    title: { zh: '等值砖墙与一键约分', en: 'Equivalent Brick Wall & Simplifying' },
    what: {
      zh: '我们切出了 4/8。看后方等值砖墙上那道垂直的金色对齐光束：1/2、2/4、3/6、4/8、6/12 的砖缝完全重合！',
      en: 'Here is 4/8. Follow the vertical golden beam down the brick wall — seams align exactly at 1/2, 2/4, 3/6, 4/8, and 6/12!',
    },
    play: {
      zh: '在右侧面板点击「✂️ 一键约分」或任意等值分数芯片，观察不同切法如何保持面积与数轴位置完全不变。',
      en: 'Click "Simplify" or any equivalent chip in the panel to see how different cuts keep the exact same value.',
    },
  },
  {
    view: 'pie',
    mode: 'explore',
    n: 7,
    d: 4,
    style: 'pizza',
    title: { zh: '假分数与带分数：双盘展开', en: 'Improper & Mixed Numbers: Two Boards' },
    what: {
      zh: '当分子 7 大于分母 4 时，1 张披萨放不下，第二块 3D 木板自动端上来，直观展示假分数 7/4 = 带分数 1 又 3/4！',
      en: 'When numerator 7 exceeds denominator 4, a second 3D wooden board slides in, showing 7/4 = 1 3/4 at a glance!',
    },
    play: {
      zh: '把分子滑块推过分母，观察第二块圆盘出现；也可点击「釉面圆盘」切换几何教具风格。',
      en: 'Push the numerator slider past the denominator to trigger the second board, or toggle Ceramic Glaze style.',
    },
  },
  {
    view: 'overview',
    mode: 'operate',
    opA: { n: 1, d: 2 },
    opB: { n: 1, d: 3 },
    op: '+',
    title: { zh: '异分母通分与加减动画', en: 'Unlike Denominators & Animated Merge' },
    what: {
      zh: '1/2 和 1/3 的切片大小不同，不能直接相加；系统先通分到分母 6（3/6 + 2/6），再合并得到 5/6。',
      en: '1/2 and 1/3 have different slice sizes. First we convert both to sixths (3/6 + 2/6), then combine them into 5/6.',
    },
    play: {
      zh: '切到「比较」或「运算」页签，调整 A 和 B 并点击「播放合并 / 扣除动画」看动态演示。',
      en: 'Switch to Compare or Operate tabs, adjust A and B, and click Animate Merge / Subtract to watch.',
    },
  },
  {
    view: 'ruler',
    mode: 'explore',
    n: 5,
    d: 4,
    style: 'pizza',
    title: { zh: '黄铜数轴标尺与 8 关挑战', en: 'Brass Number Line & 8 Challenges' },
    what: {
      zh: '前方 0–2 精密黄铜标尺会按当前分母动态刻出细分刻度，发光游标精准落在 5/4 = 1.25（125%）处。',
      en: 'The 0–2 brass ruler dynamically marks subdivisions for the active denominator, sliding its glowing cursor to 5/4 = 1.25.',
    },
    play: {
      zh: '点击「开始探索 ✓」退出演示，切换到右侧「🏆 挑战」页签完成 8 道披萨主厨订单吧！',
      en: 'Click "Start Exploring" to exit the tour, then open the Challenge tab to solve all 8 chef orders!',
    },
  },
];

const CAMERA_PRESETS = {
  overview: { pos: new THREE.Vector3(1.15, 6.2, 8.3), target: new THREE.Vector3(0.55, 0.65, -0.15) },
  pie: { pos: new THREE.Vector3(0.65, 5.6, 5.5), target: new THREE.Vector3(0.45, 0.35, 0.72) },
  wall: { pos: new THREE.Vector3(0.65, 2.55, 4.55), target: new THREE.Vector3(0.55, 1.48, -1.65) },
  ruler: { pos: new THREE.Vector3(0.55, 2.35, 6.35), target: new THREE.Vector3(0.45, 0.32, 2.45) },
};

const ROW_COLORS = [
  0xd9532f, // 1
  0xe07a2f, // 1/2
  0xd9a326, // 1/3
  0x579e54, // 1/4
  0x268674, // 1/6
  0x3578b8, // 1/8
  0x7c57ad, // 1/12
];

// ---------- State ----------
const state = {
  lang: 'zh',
  theme: 'light',
  muted: false,
  mode: 'explore', // explore | compare | operate | challenge
  view: 'overview',
  style: 'pizza', // pizza | ceramic
  n: 3,
  d: 4,
  cmpA: { n: 2, d: 3 },
  cmpB: { n: 3, d: 4 },
  opA: { n: 1, d: 2 },
  opB: { n: 1, d: 3 },
  op: '+',
  opAnimProgress: 1,
  opAnimActive: false,
  challengeIdx: 0,
  solvedChallenges: [],
  demoActive: false,
  demoStep: 0,
  demoAuto: true,
  demoTimer: null,
  demoSnapshot: null,
};

// ---------- Audio (Web Audio tactile SFX; BGM is managed by window.cool.bgm) ----------
let audioCtx = null;
function ensureAudio() {
  if (state.muted) return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try { audioCtx = new Ctx(); } catch { return null; }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq = 520, duration = 0.09, type = 'triangle', gainPeak = 0.08, delay = 0) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playSliceClick(idx = 0) {
  const scale = [392, 440, 493.88, 523.25, 587.33, 659.25, 783.99, 880];
  playTone(scale[idx % scale.length], 0.08, 'triangle', 0.07);
}

function playSuccessChime() {
  playTone(523.25, 0.14, 'triangle', 0.09, 0);
  playTone(659.25, 0.14, 'triangle', 0.09, 0.09);
  playTone(783.99, 0.18, 'triangle', 0.1, 0.18);
  playTone(1046.5, 0.28, 'sine', 0.1, 0.28);
}

function playSoftWarn() {
  playTone(260, 0.14, 'sine', 0.07, 0);
  playTone(220, 0.16, 'sine', 0.06, 0.1);
}

// ---------- Persistence & Preferences ----------
function loadPrefs() {
  try {
    const savedTheme = localStorage.getItem('kidslab.theme');
    state.theme = savedTheme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    state.lang = localStorage.getItem('kidslab.lang') === 'en' ? 'en' : 'zh';
    state.muted = localStorage.getItem(SOUND_KEY) === '1';
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Number.isInteger(parsed.n) && Number.isInteger(parsed.d)) {
        const norm = normalizeFraction(parsed.n, parsed.d, 2);
        state.n = norm.n;
        state.d = norm.d;
      }
      if (parsed.style === 'ceramic' || parsed.style === 'pizza') state.style = parsed.style;
      if (Array.isArray(parsed.solvedChallenges)) state.solvedChallenges = parsed.solvedChallenges;
    }
  } catch { /* ignore */ }
}

function saveProgress() {
  if (state.demoActive) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      n: state.n,
      d: state.d,
      style: state.style,
      solvedChallenges: state.solvedChallenges,
    }));
  } catch { /* ignore */ }
}

function setLangPref(nextLang) {
  state.lang = nextLang === 'en' ? 'en' : 'zh';
  document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
  try {
    if (window.cool?.preferences?.setLang) {
      window.cool.preferences.setLang(state.lang);
    } else {
      localStorage.setItem('kidslab.lang', state.lang);
    }
  } catch { /* ignore */ }
}

function setThemePref(nextTheme) {
  state.theme = nextTheme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = state.theme;
  try {
    if (window.cool?.preferences?.setTheme) {
      window.cool.preferences.setTheme(state.theme);
    } else {
      localStorage.setItem('kidslab.theme', state.theme);
    }
  } catch { /* ignore */ }
  applySceneTheme();
}

// ---------- Three.js Scene ----------
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

let renderer = null;
let scene = null;
let camera = null;
let controls = null;
let isSwiftShader = false;
let webglReady = false;
let rafId = null;
let needsRender = true;
let lastFrameMs = 0;

// Camera transition
let camLerpActive = false;
const camGoalPos = new THREE.Vector3();
const camGoalTarget = new THREE.Vector3();

// Scene groups & objects
let ambientLight = null;
let hemiLight = null;
let keyLight = null;
let rimLight = null;
let tableMat = null;
let wallBackMat = null;

let pieGroupA = null;
let pieGroupB = null;
let pieSlicesA = [];
let pieSlicesB = [];
let centerBadgeMesh = null;
let centerBadgeTex = null;

let wallGroup = null;
let wallRowGroups = [];
let wallBeamMesh = null;
let wallBeamCapMesh = null;

let rulerGroup = null;
let rulerTicksGroup = null;
let lastRulerDen = -1;
let cursorA = null;
let cursorB = null;
let cursorRes = null;
let cursorALabelTex = null;
let cursorBLabelTex = null;
let cursorResLabelTex = null;

let opMergeGroup = null;
let opAnimMesh = null;
let opAnimParams = null;
let sparkleGroup = null;
let sparkles = [];

// Smoothly animated targets
const animState = {
  pieAX: -0.35,
  pieBX: 1.55,
  pieBScale: 0.001,
  beamX: -0.35,
  cursorAX: -0.35,
  cursorBX: 0,
  cursorResX: 0,
  badgeScale: 0.001,
};

const clickableMeshes = [];
const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
let pointerDownPos = null;

function createWoodTexture(baseHex, grainHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = grainHex;
  for (let i = 0; i < 64; i += 1) {
    const y = (i / 64) * 512;
    ctx.globalAlpha = 0.08 + (i % 5) * 0.025;
    ctx.lineWidth = 1.5 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 64) {
      ctx.lineTo(x, y + Math.sin(x * 0.015 + i * 0.7) * 5);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTileTexture(bgHex, groutHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = groutHex;
  ctx.lineWidth = 3;
  for (let y = 0; y <= 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  for (let row = 0; row < 4; row += 1) {
    const offset = (row % 2) * 64;
    for (let x = offset; x <= 256; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, row * 64);
      ctx.lineTo(x, (row + 1) * 64);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLabelTexture(text, bg = '#2e2015', fg = '#fff8ee', border = '#e5b357') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 128);
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(10, 14, 236, 100, 28);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.font = 'bold 54px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 66);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function updateLabelTexture(tex, text, bg = '#2e2015', fg = '#fff8ee', border = '#e5b357') {
  const cacheKey = `${text}|${bg}|${fg}|${border}`;
  if (tex.userData && tex.userData.cacheKey === cacheKey) return;
  tex.userData = { cacheKey };
  const canvas = tex.image;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(10, 14, canvas.width - 20, canvas.height - 28, 28);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.font = 'bold 50px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2);
  tex.needsUpdate = true;
}

function createSliceWedgeGeometry(radius, height, a0, a1, bevel = 0.03) {
  const span = Math.max(0.02, a1 - a0);
  const shape = new THREE.Shape();
  if (span >= Math.PI * 1.999) {
    shape.absarc(0, 0, radius, 0, Math.PI * 2, false);
  } else {
    shape.moveTo(0, 0);
    shape.lineTo(Math.cos(a0) * radius, Math.sin(a0) * radius);
    shape.absarc(0, 0, radius, a0, a1, false);
    shape.lineTo(0, 0);
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: isSwiftShader ? 1 : 2,
    curveSegments: isSwiftShader ? 8 : Math.max(10, Math.round(span * 14)),
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function createCrustArcGeometry(innerR, outerR, height, a0, a1) {
  const span = Math.max(0.02, a1 - a0);
  const shape = new THREE.Shape();
  if (span >= Math.PI * 1.999) {
    shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  } else {
    shape.absarc(0, 0, outerR, a0, a1, false);
    shape.absarc(0, 0, innerR, a1, a0, true);
    shape.closePath();
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: isSwiftShader ? 1 : 2,
    curveSegments: isSwiftShader ? 8 : Math.max(10, Math.round(span * 14)),
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function buildWoodenBoard(radius = 1.62) {
  const group = new THREE.Group();
  const boardWood = createWoodTexture('#c8935a', '#7c4c23');
  const boardMat = new THREE.MeshStandardMaterial({
    map: boardWood,
    roughness: 0.52,
    metalness: 0.04,
  });

  // Main circular board
  const baseGeo = new THREE.CylinderGeometry(radius, radius * 1.03, 0.14, 48);
  const baseMesh = new THREE.Mesh(baseGeo, boardMat);
  baseMesh.position.y = 0.07;
  group.add(baseMesh);

  // Brass inlay ring
  const ringGeo = new THREE.TorusGeometry(radius * 0.96, 0.022, 10, 48);
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a84e,
    roughness: 0.28,
    metalness: 0.78,
  });
  const ringMesh = new THREE.Mesh(ringGeo, brassMat);
  ringMesh.rotation.x = Math.PI / 2;
  ringMesh.position.y = 0.145;
  group.add(ringMesh);

  // Subtle recessed inner rim on the platter
  const innerRingGeo = new THREE.TorusGeometry(radius * 0.87, 0.014, 8, 48);
  const innerRingMesh = new THREE.Mesh(innerRingGeo, brassMat);
  innerRingMesh.rotation.x = Math.PI / 2;
  innerRingMesh.position.y = 0.142;
  group.add(innerRingMesh);

  return group;
}

function disposeGroupChildren(group) {
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    child.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  }
}

function populatePieSlices(container, sliceStore, { den, activeCount, accentHex, boardIndex, interactive, style }) {
  disposeGroupChildren(container);
  sliceStore.length = 0;

  const radius = 1.38;
  const innerRadius = 1.18;
  const gap = den > 1 ? 0.032 : 0;

  const ghostMat = new THREE.MeshStandardMaterial({
    color: state.theme === 'dark' ? 0x3a322a : 0xe6d4bc,
    roughness: 0.78,
    metalness: 0.02,
    transparent: true,
    opacity: 0.55,
  });

  const activeFillMat = new THREE.MeshStandardMaterial({
    color: style === 'pizza' ? (boardIndex === 1 && state.mode !== 'explore' && state.mode !== 'challenge' ? 0x338f6e : 0xdf582e) : accentHex,
    roughness: style === 'pizza' ? 0.42 : 0.2,
    metalness: style === 'pizza' ? 0.04 : 0.14,
  });

  const cheeseMat = new THREE.MeshStandardMaterial({
    color: boardIndex === 1 && state.mode !== 'explore' && state.mode !== 'challenge' ? 0xd9f0c2 : 0xf7cf6b,
    roughness: 0.36,
    metalness: 0.02,
  });

  const crustMat = new THREE.MeshStandardMaterial({
    color: style === 'pizza' ? 0xd48e44 : 0xf2e7d5,
    roughness: style === 'pizza' ? 0.62 : 0.24,
    metalness: style === 'pizza' ? 0.02 : 0.12,
  });

  const pepMat = new THREE.MeshStandardMaterial({
    color: boardIndex === 1 && state.mode !== 'explore' && state.mode !== 'challenge' ? 0x267a59 : 0xb3261e,
    roughness: 0.35,
  });

  const basilMat = new THREE.MeshStandardMaterial({
    color: 0x388e3c,
    roughness: 0.45,
  });

  for (let i = 0; i < den; i += 1) {
    const startAngle = (i / den) * Math.PI * 2 + Math.PI / 2;
    const endAngle = ((i + 1) / den) * Math.PI * 2 + Math.PI / 2;
    const midAngle = (startAngle + endAngle) / 2;
    const a0 = startAngle + gap * 0.5;
    const a1 = endAngle - gap * 0.5;
    const active = i < activeCount;

    const sliceGroup = new THREE.Group();
    const baseR = active ? innerRadius : radius * 0.96;
    const sliceH = active ? 0.16 : 0.055;

    const bodyGeo = createSliceWedgeGeometry(baseR, sliceH, a0, a1, active ? 0.022 : 0.012);
    const bodyMesh = new THREE.Mesh(bodyGeo, active ? activeFillMat : ghostMat);
    bodyMesh.position.y = 0.15;
    if (interactive) {
      bodyMesh.userData = { sliceIndex: i, boardIndex };
      clickableMeshes.push(bodyMesh);
    }
    sliceGroup.add(bodyMesh);

    if (active) {
      // Crust rim
      const crustGeo = createCrustArcGeometry(innerRadius - 0.03, radius, 0.21, a0, a1);
      const crustMesh = new THREE.Mesh(crustGeo, crustMat);
      crustMesh.position.y = 0.145;
      if (interactive) {
        crustMesh.userData = { sliceIndex: i, boardIndex };
        clickableMeshes.push(crustMesh);
      }
      sliceGroup.add(crustMesh);

      if (style === 'pizza') {
        // Melted cheese layer
        const cheeseGeo = createSliceWedgeGeometry(innerRadius * 0.9, 0.035, a0 + 0.01, a1 - 0.01, 0.008);
        const cheeseMesh = new THREE.Mesh(cheeseGeo, cheeseMat);
        cheeseMesh.position.y = 0.315;
        sliceGroup.add(cheeseMesh);

        // Toppings (pepperoni & basil) positioned inside wedge
        const rPep = den === 1 ? 0.52 : Math.min(0.76, 0.46 + den * 0.022);
        const pepGeo = new THREE.CylinderGeometry(den >= 10 ? 0.085 : 0.115, den >= 10 ? 0.085 : 0.115, 0.03, 14);
        const pep = new THREE.Mesh(pepGeo, pepMat);
        pep.position.set(Math.cos(midAngle) * rPep, 0.365, -Math.sin(midAngle) * rPep);
        sliceGroup.add(pep);

        if (den <= 8) {
          const leafGeo = new THREE.SphereGeometry(0.068, 10, 8);
          leafGeo.scale(1.3, 0.25, 0.75);
          const leaf = new THREE.Mesh(leafGeo, basilMat);
          const rLeaf = rPep * 0.56;
          leaf.position.set(Math.cos(midAngle + 0.1) * rLeaf, 0.37, -Math.sin(midAngle + 0.1) * rLeaf);
          leaf.rotation.y = -midAngle;
          sliceGroup.add(leaf);
        }
      }
    }

    const popOut = active ? (den === 1 ? 0 : 0.045) : 0;
    sliceGroup.userData = {
      midAngle,
      targetY: active ? 0.05 : 0,
      targetOut: popOut,
      curY: active ? 0.22 : 0, // spring-drop on rebuild
      curOut: active ? popOut + 0.08 : 0,
    };
    sliceGroup.position.set(
      Math.cos(midAngle) * sliceGroup.userData.curOut,
      sliceGroup.userData.curY,
      -Math.sin(midAngle) * sliceGroup.userData.curOut,
    );
    container.add(sliceGroup);
    sliceStore.push(sliceGroup);
  }
}

function buildFractionWall() {
  wallGroup = new THREE.Group();
  wallGroup.position.set(-0.35, 0.18, -1.78);

  // Oak & brass display frame
  const oakTex = createWoodTexture('#8a5a32', '#4c2d14');
  const frameMat = new THREE.MeshStandardMaterial({ map: oakTex, roughness: 0.5, metalness: 0.05 });
  const backMat = new THREE.MeshStandardMaterial({ color: 0x3b2818, roughness: 0.75 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xdca94b, roughness: 0.28, metalness: 0.8 });

  const wallW = 6.2;
  const wallH = 2.62;
  const backBoard = new THREE.Mesh(new RoundedBoxGeometry(wallW + 0.42, wallH + 0.36, 0.18, 3, 0.05), frameMat);
  backBoard.position.set(0, wallH / 2 + 0.14, -0.18);
  wallGroup.add(backBoard);

  const recess = new THREE.Mesh(new THREE.BoxGeometry(wallW + 0.14, wallH + 0.08, 0.06), backMat);
  recess.position.set(0, wallH / 2 + 0.14, -0.07);
  wallGroup.add(recess);

  // Top brass rail
  const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, wallW + 0.46, 16), brassMat);
  topRail.rotation.z = Math.PI / 2;
  topRail.position.set(0, wallH + 0.33, -0.05);
  wallGroup.add(topRail);

  // Build 7 rows of bricks (1, 1/2, 1/3, 1/4, 1/6, 1/8, 1/12)
  const rowHeight = 0.31;
  const rowGap = 0.055;
  const brickWidthTotal = 6.0;

  wallRowGroups = [];
  WALL_DENOMINATORS.forEach((rowDen, rowIdx) => {
    const rowY = wallH - 0.12 - rowIdx * (rowHeight + rowGap);
    const rowColor = ROW_COLORS[rowIdx % ROW_COLORS.length];
    const rowObj = { den: rowDen, bricks: [], rowY, rowColor };

    const cellW = brickWidthTotal / rowDen;
    const brickGap = 0.035;
    for (let i = 0; i < rowDen; i += 1) {
      const w = Math.max(0.12, cellW - brickGap);
      const geo = isSwiftShader ? new THREE.BoxGeometry(w, rowHeight, 0.2) : new RoundedBoxGeometry(w, rowHeight, 0.2, 2, 0.035);
      const mat = new THREE.MeshStandardMaterial({
        color: rowColor,
        roughness: 0.32,
        metalness: 0.08,
        emissive: new THREE.Color(rowColor),
        emissiveIntensity: 0.0,
      });
      const mesh = new THREE.Mesh(geo, mat);
      const cx = -brickWidthTotal / 2 + (i + 0.5) * cellW;
      mesh.position.set(cx, rowY, 0.04);
      wallGroup.add(mesh);

      // Subtle label on front of first brick in each row
      if (i === 0) {
        const lblTex = createLabelTexture(rowDen === 1 ? '1' : `1/${rowDen}`, 'rgba(26,18,12,0.72)', '#fff8ee', 'rgba(255,255,255,0.28)');
        const lblMat = new THREE.MeshBasicMaterial({ map: lblTex, transparent: true });
        const lblW = Math.min(w * 0.85, 0.44);
        const lblPlane = new THREE.Mesh(new THREE.PlaneGeometry(lblW, rowHeight * 0.72), lblMat);
        lblPlane.position.set(0, 0, 0.105);
        mesh.add(lblPlane);
      }

      rowObj.bricks.push({ mesh, mat, targetZ: 0.04, targetEmissive: 0 });
    }
    wallRowGroups.push(rowObj);
  });

  // Vertical golden alignment plumb-line beam
  const beamMat = new THREE.MeshStandardMaterial({
    color: 0xffd25a,
    emissive: 0xf5a623,
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.6,
  });
  wallBeamMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, wallH + 0.24, 14), beamMat);
  wallBeamMesh.position.set(0, wallH / 2 + 0.14, 0.22);
  wallGroup.add(wallBeamMesh);

  wallBeamCapMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), beamMat);
  wallBeamCapMesh.position.set(0, wallH + 0.34, 0.22);
  wallGroup.add(wallBeamCapMesh);

  scene.add(wallGroup);
}

function buildBrassRuler() {
  rulerGroup = new THREE.Group();
  rulerGroup.position.set(-0.35, 0.18, 2.52);

  const walnutMat = new THREE.MeshStandardMaterial({ color: 0x4b2f1c, roughness: 0.48, metalness: 0.06 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe0b156, roughness: 0.25, metalness: 0.82 });

  const railLen = 6.0; // maps 0..2 -> x in [-3.0, +3.0]
  const base = new THREE.Mesh(new RoundedBoxGeometry(railLen + 0.5, 0.16, 0.46, 3, 0.04), walnutMat);
  base.position.y = 0.08;
  rulerGroup.add(base);

  const brassStrip = new THREE.Mesh(new THREE.BoxGeometry(railLen + 0.12, 0.03, 0.14), brassMat);
  brassStrip.position.y = 0.165;
  rulerGroup.add(brassStrip);

  // Major plaques: 0, 1, 2
  [0, 1, 2].forEach((val) => {
    const x = -railLen / 2 + (val / 2) * railLen;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.14, 0.28), brassMat);
    post.position.set(x, 0.19, 0);
    rulerGroup.add(post);

    const tex = createLabelTexture(String(val), '#352214', '#ffe7b3', '#e0b156');
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(0.36, 0.22),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true }),
    );
    plaque.position.set(x, 0.19, 0.24);
    plaque.rotation.x = -0.35;
    rulerGroup.add(plaque);
  });

  rulerTicksGroup = new THREE.Group();
  rulerGroup.add(rulerTicksGroup);

  // Sliding cursor A (ruby / terracotta)
  const makeCursor = (colorHex, initialLabel) => {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.45,
      roughness: 0.22,
      metalness: 0.3,
    });
    const needle = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 16), bodyMat);
    needle.rotation.x = Math.PI;
    needle.position.y = 0.32;
    g.add(needle);

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), brassMat);
    gem.position.y = 0.48;
    g.add(gem);

    const tex = createLabelTexture(initialLabel, '#261a12', '#ffffff', '#' + colorHex.toString(16).padStart(6, '0'));
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
    sprite.scale.set(0.68, 0.34, 1);
    sprite.position.set(0, 0.72, 0);
    g.add(sprite);
    return { group: g, tex };
  };

  const cA = makeCursor(0xd9532f, '3/4');
  cursorA = cA.group;
  cursorALabelTex = cA.tex;
  rulerGroup.add(cursorA);

  const cB = makeCursor(0x268674, '3/4');
  cursorB = cB.group;
  cursorBLabelTex = cB.tex;
  cursorB.position.z = -0.14;
  cursorB.visible = false;
  rulerGroup.add(cursorB);

  const cRes = makeCursor(0xe5a93c, '5/6');
  cursorRes = cRes.group;
  cursorResLabelTex = cRes.tex;
  cursorRes.position.z = 0.14;
  cursorRes.visible = false;
  rulerGroup.add(cursorRes);

  scene.add(rulerGroup);
}

function rebuildRulerTicks(den) {
  if (!rulerTicksGroup || den === lastRulerDen) return;
  lastRulerDen = den;
  disposeGroupChildren(rulerTicksGroup);
  const railLen = 6.0;
  const tickMat = new THREE.MeshStandardMaterial({ color: 0xf0c975, roughness: 0.3, metalness: 0.7 });
  const totalSteps = den * 2;
  for (let i = 1; i < totalSteps; i += 1) {
    if (i === den) continue; // major post at 1
    const x = -railLen / 2 + (i / totalSteps) * railLen;
    const isHalf = totalSteps % 2 === 0 && (i === totalSteps / 4 || i === (totalSteps * 3) / 4);
    const h = isHalf ? 0.095 : 0.06;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.02, h, 0.18), tickMat);
    tick.position.set(x, 0.165 + h / 2, 0);
    rulerTicksGroup.add(tick);
  }
}

function spawnSparkles(centerX = -0.35) {
  if (!sparkleGroup) return;
  const colors = [0xffcf56, 0xff6f42, 0x38bfa3, 0xffffff];
  for (let i = 0; i < 24; i += 1) {
    const mat = new THREE.MeshBasicMaterial({
      color: colors[i % colors.length],
      transparent: true,
      opacity: 1,
    });
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), mat);
    mesh.position.set(centerX + (Math.random() - 0.5) * 0.8, 0.65, 0.72 + (Math.random() - 0.5) * 0.8);
    sparkleGroup.add(mesh);
    sparkles.push({
      mesh,
      vel: new THREE.Vector3((Math.random() - 0.5) * 3.2, 2.2 + Math.random() * 2.4, (Math.random() - 0.5) * 3.2),
      life: 1.0,
    });
  }
  requestRender();
}

function applySceneTheme() {
  if (!scene || !renderer) return;
  const dark = state.theme === 'dark';
  const bgColor = dark ? 0x151923 : 0xf3eadc;
  scene.background = new THREE.Color(bgColor);
  scene.fog = new THREE.Fog(bgColor, 14, 28);
  if (ambientLight) ambientLight.intensity = dark ? 0.55 : 0.75;
  if (hemiLight) {
    hemiLight.color.setHex(dark ? 0xffe6c2 : 0xfff8ee);
    hemiLight.groundColor.setHex(dark ? 0x202738 : 0xcfb493);
    hemiLight.intensity = dark ? 0.65 : 0.92;
  }
  if (keyLight) keyLight.intensity = dark ? 1.35 : 1.55;
  if (wallBackMat) {
    wallBackMat.map = createTileTexture(dark ? '#232938' : '#f7f1e7', dark ? '#181d28' : '#dccab3');
    wallBackMat.needsUpdate = true;
  }
  sync3DScene();
  requestRender();
}

function initThree() {
  const container = $('#scene');
  if (!container) return;

  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch {
    $('#nogl').hidden = false;
    return;
  }

  const gl = renderer.getContext();
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const rendererStr = String(
    (dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '') || gl.getParameter(gl.RENDERER) || '',
  );
  isSwiftShader = /swiftshader|llvmpipe|software/i.test(rendererStr);

  renderer.setPixelRatio(isSwiftShader ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = false;
  container.appendChild(renderer.domElement);

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(
    42,
    (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
    0.1,
    60,
  );
  camera.position.copy(CAMERA_PRESETS.overview.pos);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(CAMERA_PRESETS.overview.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.47;
  controls.minPolarAngle = 0.22;
  controls.minDistance = 3.2;
  controls.maxDistance = 15.5;
  controls.addEventListener('change', () => requestRender());
  controls.addEventListener('start', () => { camLerpActive = false; });

  if (!isSwiftShader) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const env = new RoomEnvironment();
      scene.environment = pmrem.fromScene(env, 0.04).texture;
      pmrem.dispose();
    } catch { /* skip */ }
  }

  // Lighting
  ambientLight = new THREE.AmbientLight(0xfff5e6, 0.75);
  scene.add(ambientLight);
  hemiLight = new THREE.HemisphereLight(0xfff8ee, 0xcfb493, 0.9);
  scene.add(hemiLight);
  keyLight = new THREE.DirectionalLight(0xfff4df, 1.55);
  keyLight.position.set(5.5, 9.5, 6.2);
  scene.add(keyLight);
  rimLight = new THREE.DirectionalLight(0x9ec5ff, 0.52);
  rimLight.position.set(-6.5, 5.0, -5.5);
  scene.add(rimLight);

  // Oak workbench tabletop
  const oakTex = createWoodTexture('#cfa16b', '#8d5d2f');
  tableMat = new THREE.MeshStandardMaterial({ map: oakTex, roughness: 0.54, metalness: 0.04 });
  const tableMesh = new THREE.Mesh(new RoundedBoxGeometry(11.8, 0.36, 7.2, 4, 0.08), tableMat);
  tableMesh.position.set(-0.35, 0, 0.2);
  scene.add(tableMesh);

  // Ceramic kitchen backsplash wall
  const tileTex = createTileTexture('#f7f1e7', '#dccab3');
  wallBackMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.42, metalness: 0.04 });
  const backsplash = new THREE.Mesh(new THREE.BoxGeometry(12.2, 4.2, 0.22), wallBackMat);
  backsplash.position.set(-0.35, 2.0, -3.45);
  scene.add(backsplash);

  // Pie cutting boards
  pieGroupA = new THREE.Group();
  pieGroupA.position.set(-0.35, 0.18, 0.72);
  pieGroupA.add(buildWoodenBoard(1.62));
  const slicesContainerA = new THREE.Group();
  slicesContainerA.name = 'slicesContainer';
  pieGroupA.add(slicesContainerA);
  scene.add(pieGroupA);

  pieGroupB = new THREE.Group();
  pieGroupB.position.set(1.55, 0.18, 0.72);
  pieGroupB.add(buildWoodenBoard(1.62));
  const slicesContainerB = new THREE.Group();
  slicesContainerB.name = 'slicesContainer';
  pieGroupB.add(slicesContainerB);
  pieGroupB.visible = false;
  scene.add(pieGroupB);

  // Floating 3D center badge (<, =, >, +, -)
  centerBadgeTex = createLabelTexture('+', '#2e2015', '#ffd878', '#e0b156');
  centerBadgeMesh = new THREE.Sprite(new THREE.SpriteMaterial({ map: centerBadgeTex, transparent: true }));
  centerBadgeMesh.position.set(-0.35, 1.35, 0.72);
  centerBadgeMesh.scale.set(0.001, 0.001, 1);
  centerBadgeMesh.visible = false;
  scene.add(centerBadgeMesh);

  // Operation merge bar (shown in operate mode)
  opMergeGroup = new THREE.Group();
  opMergeGroup.position.set(-0.35, 0.22, -0.45);
  opMergeGroup.visible = false;
  scene.add(opMergeGroup);

  // Sparkle group
  sparkleGroup = new THREE.Group();
  scene.add(sparkleGroup);

  buildFractionWall();
  buildBrassRuler();

  // Pointer interaction on 3D slices (only genuine click, not orbit drag)
  renderer.domElement.addEventListener('pointerdown', (e) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
  });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!pointerDownPos) return;
    const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    pointerDownPos = null;
    if (dist > 6) return;
    if (state.mode !== 'explore' && state.mode !== 'challenge') return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(clickableMeshes, false);
    if (hits.length > 0) {
      const { sliceIndex, boardIndex } = hits[0].object.userData;
      if (Number.isInteger(sliceIndex)) {
        const clickedRank = boardIndex * state.d + sliceIndex + 1;
        const nextN = state.n === clickedRank ? clickedRank - 1 : clickedRank;
        state.n = clampInt(nextN, 0, state.d * 2);
        playSliceClick(sliceIndex);
        saveProgress();
        renderAll();
      }
    }
  });

  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    } else {
      lastFrameMs = performance.now();
      requestRender();
    }
  });

  webglReady = true;
  applySceneTheme();
  requestRender();
}

function onResize() {
  if (!renderer || !camera) return;
  const container = $('#scene');
  const w = container.clientWidth || window.innerWidth;
  const h = container.clientHeight || window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  requestRender();
}

function setCameraView(viewName, instant = false) {
  const preset = CAMERA_PRESETS[viewName] || CAMERA_PRESETS.overview;
  state.view = viewName;
  $$('.view-pill').forEach((btn) => btn.classList.toggle('is-active', btn.dataset.view === viewName));
  if (!camera || !controls) return;
  if (instant) {
    camera.position.copy(preset.pos);
    controls.target.copy(preset.target);
    controls.update();
    camLerpActive = false;
  } else {
    camGoalPos.copy(preset.pos);
    camGoalTarget.copy(preset.target);
    camLerpActive = true;
  }
  requestRender();
}

function updateOpAnimTransform() {
  if (!opAnimMesh || !opAnimParams) return;
  const p = state.opAnimProgress;
  if (opAnimParams.kind === 'add') {
    opAnimMesh.position.set(
      opAnimParams.startX + (opAnimParams.endX - opAnimParams.startX) * p,
      0.12 + (1 - p) * 0.28,
      0,
    );
  } else if (opAnimParams.kind === 'sub') {
    opAnimMesh.position.set(opAnimParams.x, 0.13 + p * 0.38, 0);
    opAnimMesh.material.opacity = 1 - p * 0.65;
  }
}

function rebuildOpMergeBar() {
  if (!opMergeGroup) return;
  disposeGroupChildren(opMergeGroup);
  opAnimMesh = null;
  opAnimParams = null;
  if (state.mode !== 'operate') {
    opMergeGroup.visible = false;
    return;
  }
  opMergeGroup.visible = true;
  const res = operateFractions(state.opA, state.opB, state.op);
  const railW = 5.4;
  const unitW = railW / 2;

  const baseMat = new THREE.MeshStandardMaterial({ color: 0x3b2818, roughness: 0.7 });
  const tray = new THREE.Mesh(new RoundedBoxGeometry(railW + 0.16, 0.08, 0.36, 2, 0.02), baseMat);
  opMergeGroup.add(tray);

  const aVal = Math.min(2, state.opA.n / state.opA.d);
  const bVal = Math.min(2, state.opB.n / state.opB.d);

  const matA = new THREE.MeshStandardMaterial({ color: 0xd9532f, roughness: 0.3 });
  const matB = new THREE.MeshStandardMaterial({ color: 0x268674, roughness: 0.3 });

  if (aVal > 0.001) {
    const wA = aVal * unitW;
    const barA = new THREE.Mesh(new RoundedBoxGeometry(wA, 0.16, 0.28, 2, 0.03), matA);
    barA.position.set(-railW / 2 + wA / 2, 0.12, 0);
    opMergeGroup.add(barA);
  }

  if (state.op === '+' && bVal > 0.001) {
    const clippedB = Math.min(bVal, Math.max(0, 2 - aVal));
    if (clippedB > 0.001) {
      const wB = clippedB * unitW;
      const startX = -railW / 2 + wB / 2 + 1.4;
      const endX = -railW / 2 + aVal * unitW + wB / 2;
      const barB = new THREE.Mesh(new RoundedBoxGeometry(wB, 0.16, 0.28, 2, 0.03), matB);
      opMergeGroup.add(barB);
      opAnimMesh = barB;
      opAnimParams = { kind: 'add', startX, endX };
      updateOpAnimTransform();
    }
  } else if (state.op === '-' && !res.negative && bVal > 0.001) {
    const wB = Math.min(bVal, aVal) * unitW;
    const remVal = Math.max(0, aVal - bVal);
    const barSub = new THREE.Mesh(
      new RoundedBoxGeometry(wB, 0.18, 0.3, 2, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x268674, transparent: true, opacity: 1, roughness: 0.3 }),
    );
    opMergeGroup.add(barSub);
    opAnimMesh = barSub;
    opAnimParams = { kind: 'sub', x: -railW / 2 + remVal * unitW + wB / 2 };
    updateOpAnimTransform();
  }
}

function sync3DScene() {
  if (!webglReady) return;
  clickableMeshes.length = 0;

  const containerA = pieGroupA.getObjectByName('slicesContainer');
  const containerB = pieGroupB.getObjectByName('slicesContainer');

  if (state.mode === 'explore' || state.mode === 'challenge') {
    const firstActive = Math.min(state.n, state.d);
    const secondActive = Math.max(0, state.n - state.d);
    const showSecond = state.n > state.d;

    populatePieSlices(containerA, pieSlicesA, {
      den: state.d,
      activeCount: firstActive,
      accentHex: 0xd9532f,
      boardIndex: 0,
      interactive: true,
      style: state.style,
    });

    if (showSecond) {
      pieGroupB.visible = true;
      populatePieSlices(containerB, pieSlicesB, {
        den: state.d,
        activeCount: secondActive,
        accentHex: 0xd9532f,
        boardIndex: 1,
        interactive: true,
        style: state.style,
      });
      animState.pieAX = -2.05;
      animState.pieBX = 1.35;
      animState.pieBScale = 1;
    } else {
      animState.pieAX = -0.35;
      animState.pieBScale = 0.001;
    }

    animState.badgeScale = 0.001;
    centerBadgeMesh.visible = false;

    // Wall & Ruler sync
    const val = state.n / state.d;
    const wallFrac = val <= 1 ? val : (val === 2 ? 1 : val - 1);
    animState.beamX = -3.0 + wallFrac * 6.0;
    updateWallHighlights(state.n, state.d, wallFrac);
    rebuildRulerTicks(state.d);

    animState.cursorAX = -3.0 + Math.min(2, val) * 3.0;
    updateLabelTexture(cursorALabelTex, `${state.n}/${state.d}`, '#2e2015', '#ffffff', '#f06d44');
    cursorB.visible = false;
    cursorRes.visible = false;
  } else if (state.mode === 'compare') {
    pieGroupB.visible = true;
    const cmp = compareFractions(state.cmpA, state.cmpB);
    populatePieSlices(containerA, pieSlicesA, {
      den: state.cmpA.d,
      activeCount: Math.min(state.cmpA.n, state.cmpA.d),
      accentHex: 0xd9532f,
      boardIndex: 0,
      interactive: false,
      style: state.style,
    });
    populatePieSlices(containerB, pieSlicesB, {
      den: state.cmpB.d,
      activeCount: Math.min(state.cmpB.n, state.cmpB.d),
      accentHex: 0x268674,
      boardIndex: 1,
      interactive: false,
      style: state.style,
    });
    animState.pieAX = -2.15;
    animState.pieBX = 1.45;
    animState.pieBScale = 0.96;

    centerBadgeMesh.visible = true;
    updateLabelTexture(centerBadgeTex, cmp.sign, '#2e2015', '#ffd878', '#e0b156');
    animState.badgeScale = 1.05;

    const valA = Math.min(2, state.cmpA.n / state.cmpA.d);
    const valB = Math.min(2, state.cmpB.n / state.cmpB.d);
    const wallFrac = valA <= 1 ? valA : valA - 1;
    animState.beamX = -3.0 + wallFrac * 6.0;
    updateWallHighlights(state.cmpA.n, state.cmpA.d, wallFrac);
    rebuildRulerTicks(Math.min(12, cmp.lcd));

    animState.cursorAX = -3.0 + valA * 3.0;
    animState.cursorBX = -3.0 + valB * 3.0;
    updateLabelTexture(cursorALabelTex, `A ${state.cmpA.n}/${state.cmpA.d}`, '#2e2015', '#ffffff', '#f06d44');
    updateLabelTexture(cursorBLabelTex, `B ${state.cmpB.n}/${state.cmpB.d}`, '#142a26', '#ffffff', '#38bfa3');
    cursorB.visible = true;
    cursorRes.visible = false;
  } else if (state.mode === 'operate') {
    pieGroupB.visible = true;
    const res = operateFractions(state.opA, state.opB, state.op);
    populatePieSlices(containerA, pieSlicesA, {
      den: state.opA.d,
      activeCount: Math.min(state.opA.n, state.opA.d),
      accentHex: 0xd9532f,
      boardIndex: 0,
      interactive: false,
      style: state.style,
    });
    populatePieSlices(containerB, pieSlicesB, {
      den: state.opB.d,
      activeCount: Math.min(state.opB.n, state.opB.d),
      accentHex: 0x268674,
      boardIndex: 1,
      interactive: false,
      style: state.style,
    });
    animState.pieAX = -2.15;
    animState.pieBX = 1.45;
    animState.pieBScale = 0.92;

    centerBadgeMesh.visible = true;
    updateLabelTexture(centerBadgeTex, state.op === '-' ? '−' : '+', '#2e2015', '#ffd878', '#e0b156');
    animState.badgeScale = 1.05;

    const resVal = Math.min(2, res.simplified.n / res.simplified.d);
    const wallFrac = resVal <= 1 ? resVal : (resVal === 2 ? 1 : resVal - 1);
    animState.beamX = -3.0 + wallFrac * 6.0;
    updateWallHighlights(res.simplified.n, res.simplified.d, wallFrac);
    rebuildRulerTicks(Math.min(12, res.lcd));

    animState.cursorAX = -3.0 + Math.min(2, state.opA.n / state.opA.d) * 3.0;
    animState.cursorBX = -3.0 + Math.min(2, state.opB.n / state.opB.d) * 3.0;
    animState.cursorResX = -3.0 + resVal * 3.0;
    updateLabelTexture(cursorALabelTex, `A ${state.opA.n}/${state.opA.d}`, '#2e2015', '#ffffff', '#f06d44');
    updateLabelTexture(cursorBLabelTex, `B ${state.opB.n}/${state.opB.d}`, '#142a26', '#ffffff', '#38bfa3');
    updateLabelTexture(cursorResLabelTex, `= ${res.simplified.n}/${res.simplified.d}`, '#352214', '#ffe7b3', '#e0b156');
    cursorB.visible = true;
    cursorRes.visible = !res.negative;
  }

  rebuildOpMergeBar();
  requestRender();
}

function updateWallHighlights(n, d, wallFrac) {
  const matches = getWallMatches(n, d, WALL_DENOMINATORS);
  wallRowGroups.forEach((rowObj, idx) => {
    const matchInfo = matches[idx];
    const activeCount = wallFrac * rowObj.den;
    rowObj.bricks.forEach((b, i) => {
      const filled = i + 0.001 < activeCount;
      b.targetZ = filled ? (matchInfo.exactMatch ? 0.14 : 0.09) : 0.02;
      b.targetEmissive = filled ? (matchInfo.exactMatch ? 0.34 : 0.16) : 0.0;
      b.mat.opacity = filled ? 1 : 0.42;
      b.mat.transparent = !filled;
    });
  });
}

function requestRender() {
  if (!webglReady || document.hidden) return;
  needsRender = true;
  if (!rafId) {
    lastFrameMs = performance.now();
    rafId = requestAnimationFrame(animateLoop);
  }
}

function animateLoop(now) {
  rafId = null;
  if (!webglReady || document.hidden) return;

  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameMs) / 1000));
  lastFrameMs = now;
  const k = isSwiftShader ? 0.65 : 1 - Math.exp(-10 * dt);
  let moving = false;

  // Camera transition
  if (camLerpActive) {
    camera.position.lerp(camGoalPos, k);
    controls.target.lerp(camGoalTarget, k);
    if (camera.position.distanceTo(camGoalPos) < 0.015 && controls.target.distanceTo(camGoalTarget) < 0.015) {
      camera.position.copy(camGoalPos);
      controls.target.copy(camGoalTarget);
      camLerpActive = false;
    } else {
      moving = true;
    }
  }

  // OrbitControls damping check
  const prevPos = camera.position.clone();
  controls.update();
  if (prevPos.distanceToSquared(camera.position) > (isSwiftShader ? 1e-4 : 1e-7)) moving = true;

  // Board positions & scales
  if (Math.abs(pieGroupA.position.x - animState.pieAX) > 0.004) {
    pieGroupA.position.x += (animState.pieAX - pieGroupA.position.x) * k;
    moving = true;
  }
  if (Math.abs(pieGroupB.position.x - animState.pieBX) > 0.004) {
    pieGroupB.position.x += (animState.pieBX - pieGroupB.position.x) * k;
    moving = true;
  }
  const curBScale = pieGroupB.scale.x;
  if (Math.abs(curBScale - animState.pieBScale) > 0.006) {
    const ns = curBScale + (animState.pieBScale - curBScale) * k;
    pieGroupB.scale.set(ns, ns, ns);
    moving = true;
  } else if (animState.pieBScale < 0.01) {
    pieGroupB.visible = false;
  }

  // Center badge
  const curBadge = centerBadgeMesh.scale.x;
  if (Math.abs(curBadge - animState.badgeScale) > 0.006) {
    const ns = curBadge + (animState.badgeScale - curBadge) * k;
    centerBadgeMesh.scale.set(ns, ns * 0.55, 1);
    moving = true;
  }

  // Slice lift springs
  const animateSlices = (list) => {
    for (const s of list) {
      const ud = s.userData;
      if (Math.abs(ud.curY - ud.targetY) > 0.002 || Math.abs(ud.curOut - ud.targetOut) > 0.002) {
        ud.curY += (ud.targetY - ud.curY) * k;
        ud.curOut += (ud.targetOut - ud.curOut) * k;
        s.position.set(Math.cos(ud.midAngle) * ud.curOut, ud.curY, -Math.sin(ud.midAngle) * ud.curOut);
        moving = true;
      }
    }
  };
  animateSlices(pieSlicesA);
  animateSlices(pieSlicesB);

  // Wall bricks & alignment beam
  if (Math.abs(wallBeamMesh.position.x - animState.beamX) > 0.004) {
    wallBeamMesh.position.x += (animState.beamX - wallBeamMesh.position.x) * k;
    wallBeamCapMesh.position.x = wallBeamMesh.position.x;
    moving = true;
  }
  for (const row of wallRowGroups) {
    for (const b of row.bricks) {
      if (Math.abs(b.mesh.position.z - b.targetZ) > 0.002) {
        b.mesh.position.z += (b.targetZ - b.mesh.position.z) * k;
        moving = true;
      }
      if (Math.abs(b.mat.emissiveIntensity - b.targetEmissive) > 0.005) {
        b.mat.emissiveIntensity += (b.targetEmissive - b.mat.emissiveIntensity) * k;
        moving = true;
      }
    }
  }

  // Ruler cursors
  if (Math.abs(cursorA.position.x - animState.cursorAX) > 0.004) {
    cursorA.position.x += (animState.cursorAX - cursorA.position.x) * k;
    moving = true;
  }
  if (cursorB.visible && Math.abs(cursorB.position.x - animState.cursorBX) > 0.004) {
    cursorB.position.x += (animState.cursorBX - cursorB.position.x) * k;
    moving = true;
  }
  if (cursorRes.visible && Math.abs(cursorRes.position.x - animState.cursorResX) > 0.004) {
    cursorRes.position.x += (animState.cursorResX - cursorRes.position.x) * k;
    moving = true;
  }

  // Operation merge animation
  if (state.opAnimActive) {
    state.opAnimProgress = Math.min(1, state.opAnimProgress + dt * 1.45);
    updateOpAnimTransform();
    if (state.opAnimProgress >= 1) {
      state.opAnimActive = false;
    } else {
      moving = true;
    }
  }

  // Celebration sparkles
  if (sparkles.length > 0) {
    for (let i = sparkles.length - 1; i >= 0; i -= 1) {
      const sp = sparkles[i];
      sp.life -= dt * 1.1;
      sp.vel.y -= 5.8 * dt;
      sp.mesh.position.addScaledVector(sp.vel, dt);
      sp.mesh.rotation.y += dt * 5;
      sp.mesh.material.opacity = Math.max(0, sp.life);
      if (sp.life <= 0) {
        sparkleGroup.remove(sp.mesh);
        sp.mesh.geometry.dispose();
        sp.mesh.material.dispose();
        sparkles.splice(i, 1);
      }
    }
    if (sparkles.length > 0) moving = true;
  }

  renderer.render(scene, camera);
  needsRender = false;

  if (moving || needsRender) {
    rafId = requestAnimationFrame(animateLoop);
  }
}

// ---------- UI Rendering ----------
function applyI18nStatic() {
  const t = I18N[state.lang];
  document.title = t.doc;
  $$('[data-t]').forEach((el) => {
    const key = el.dataset.t;
    if (typeof t[key] === 'string') el.textContent = t[key];
  });
  $('#langBtn').textContent = state.lang === 'zh' ? 'EN' : '中文';
  $('#themeBtn').textContent = state.theme === 'dark' ? '☀️' : '🌙';
  $('#soundBtn').textContent = state.muted ? '🔇' : '🔊';
  $('#soundBtn').setAttribute('aria-pressed', String(!state.muted));
  $('#styleToggleText').textContent = state.style === 'pizza' ? t.stylePizza : t.styleCeramic;
  $('#styleToggleBtn').setAttribute('aria-pressed', String(state.style === 'ceramic'));

  const demoBtnSpan = $('#demoBtn span');
  if (demoBtnSpan) demoBtnSpan.textContent = state.demoActive ? t.demoStop : t.demoStart;
  $('#demoBtn').classList.toggle('is-active', state.demoActive);
}

function renderHud() {
  const t = I18N[state.lang];
  let showN = state.n;
  let showD = state.d;
  let hudMainText = '';

  if (state.mode === 'compare') {
    const cmp = compareFractions(state.cmpA, state.cmpB);
    hudMainText = `${state.cmpA.n}/${state.cmpA.d} ${cmp.sign} ${state.cmpB.n}/${state.cmpB.d}`;
    const decA = formatDecimal(state.cmpA.n, state.cmpA.d);
    const decB = formatDecimal(state.cmpB.n, state.cmpB.d);
    $('#hudFraction').textContent = hudMainText;
    $('#hudDecPct').textContent = `${decA.decimalText} vs ${decB.decimalText}`;
    $('#hudForm').textContent = `LCD = ${cmp.lcd}`;
    return;
  }

  if (state.mode === 'operate') {
    const res = operateFractions(state.opA, state.opB, state.op);
    const opSym = state.op === '-' ? '−' : '+';
    $('#hudFraction').textContent = res.negative
      ? `${state.opA.n}/${state.opA.d} − ${state.opB.n}/${state.opB.d}`
      : `${state.opA.n}/${state.opA.d} ${opSym} ${state.opB.n}/${state.opB.d} = ${res.simplified.n}/${res.simplified.d}`;
    $('#hudDecPct').textContent = res.negative ? 'A < B' : `${res.decimal.decimalText} · ${res.decimal.percentText}`;
    $('#hudForm').textContent = res.negative
      ? `LCD = ${res.lcd}`
      : res.mixed.isImproper
        ? t.mixedTag(res.mixed.simplifiedText)
        : t.simplifiedTag(`${res.simplified.n}/${res.simplified.d}`);
    return;
  }

  const dec = formatDecimal(showN, showD);
  const simp = simplifyFraction(showN, showD);
  const mixed = toMixedNumber(showN, showD);

  $('#hudFraction').textContent = `${showN}/${showD}`;
  $('#hudDecPct').textContent = `${dec.decimalText} · ${dec.percentText}`;
  if (mixed.isWhole) {
    $('#hudForm').textContent = t.wholeTag(mixed.whole);
  } else if (mixed.isImproper) {
    $('#hudForm').textContent = t.mixedTag(mixed.simplifiedText);
  } else {
    $('#hudForm').textContent = t.simplifiedTag(`${simp.n}/${simp.d}`);
  }
}

function renderExplorePanel() {
  const t = I18N[state.lang];
  const maxN = state.d * 2;
  $('#numVal').textContent = String(state.n);
  $('#denVal').textContent = String(state.d);
  $('#numRangeHint').textContent = `0 – ${maxN}`;
  const numRange = $('#numRange');
  numRange.max = String(maxN);
  numRange.value = String(state.n);
  $('#denRange').value = String(state.d);

  // Equivalents chips
  const eq = getEquivalentFractions(state.n, state.d, MAX_DEN);
  const chipsEl = $('#equivChips');
  chipsEl.innerHTML = '';
  const list = eq.withinMax.length > 0 ? eq.withinMax : eq.multiples;
  list.forEach((item) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'equiv-chip' + (item.n === state.n && item.d === state.d ? ' is-current' : '');
    btn.textContent = `${item.n}/${item.d}`;
    btn.addEventListener('click', () => {
      state.n = item.n;
      state.d = item.d;
      playSliceClick(item.d);
      saveProgress();
      renderAll();
    });
    chipsEl.appendChild(btn);
  });

  // Simplify button state
  const simp = eq.simplified;
  $('#simplifyBtn').disabled = simp.isSimplified || state.n === 0;

  // Insight copy
  const mixed = toMixedNumber(state.n, state.d);
  let insight = '';
  if (state.n === 0) {
    insight = t.exploreZero;
  } else if (mixed.isWhole) {
    insight = t.exploreWhole(state.n, state.d, mixed.whole);
  } else if (mixed.isImproper) {
    insight = t.exploreImproper(
      state.n,
      state.d,
      mixed.simplifiedText,
      simp.isSimplified ? '' : `${simp.n}/${simp.d}`,
    );
  } else if (!simp.isSimplified) {
    insight = t.exploreCanSimplify(state.n, state.d, simp.n, simp.d, simp.g);
  } else {
    insight = t.exploreSimplest(state.n, state.d, state.d - state.n);
  }
  $('#exploreInsight').textContent = insight;
}

function renderComparePanel() {
  const t = I18N[state.lang];
  const cmp = compareFractions(state.cmpA, state.cmpB);
  $('#cmpAN').textContent = String(state.cmpA.n);
  $('#cmpAD').textContent = String(state.cmpA.d);
  $('#cmpBN').textContent = String(state.cmpB.n);
  $('#cmpBD').textContent = String(state.cmpB.d);
  $('#cmpSignBadge').textContent = cmp.sign;
  $('#cmpLcdPill').textContent = `LCD = ${cmp.lcd}`;
  $('#cmpLcdEq').textContent =
    `${state.cmpA.n}/${state.cmpA.d} = ${cmp.aScaled.n}/${cmp.lcd} ${cmp.sign} ${cmp.bScaled.n}/${cmp.lcd} = ${state.cmpB.n}/${state.cmpB.d}`;

  if (cmp.sign === '=') {
    $('#cmpInsight').textContent = t.cmpEqual(
      `${state.cmpA.n}/${state.cmpA.d}`,
      `${state.cmpB.n}/${state.cmpB.d}`,
      cmp.lcd,
    );
  } else {
    const aStr = `${state.cmpA.n}/${state.cmpA.d}`;
    const bStr = `${state.cmpB.n}/${state.cmpB.d}`;
    const bigger = cmp.sign === '>' ? aStr : bStr;
    const smaller = cmp.sign === '>' ? bStr : aStr;
    $('#cmpInsight').textContent = t.cmpDiff(bigger, smaller, `${cmp.diff.n}/${cmp.diff.d}`);
  }
}

function renderOperatePanel() {
  const t = I18N[state.lang];
  const res = operateFractions(state.opA, state.opB, state.op);
  const opSym = state.op === '-' ? '−' : '+';
  $('#opAN').textContent = String(state.opA.n);
  $('#opAD').textContent = String(state.opA.d);
  $('#opBN').textContent = String(state.opB.n);
  $('#opBD').textContent = String(state.opB.d);
  $('#opPlusBtn').classList.toggle('is-active', state.op === '+');
  $('#opPlusBtn').setAttribute('aria-pressed', String(state.op === '+'));
  $('#opMinusBtn').classList.toggle('is-active', state.op === '-');
  $('#opMinusBtn').setAttribute('aria-pressed', String(state.op === '-'));
  $('#opLcdPill').textContent = `LCD = ${res.lcd}`;

  if (res.negative) {
    $('#opEqText').textContent = `${state.opA.n}/${state.opA.d} − ${state.opB.n}/${state.opB.d} < 0`;
    $('#opInsight').textContent = t.opNegWarn;
  } else {
    const rawStr = `${res.rawN}/${res.lcd}`;
    const simpStr = `${res.simplified.n}/${res.simplified.d}`;
    const tail = rawStr === simpStr ? ` = ${simpStr}` : ` = ${rawStr} = ${simpStr}`;
    $('#opEqText').textContent =
      `${state.opA.n}/${state.opA.d} ${opSym} ${state.opB.n}/${state.opB.d} = ${res.aScaled.n}/${res.lcd} ${opSym} ${res.bScaled.n}/${res.lcd}${tail}`;
    $('#opInsight').textContent = t.opResultNote(
      res.lcd,
      simpStr,
      res.mixed.isImproper && !res.mixed.isWhole ? res.mixed.simplifiedText : '',
      res.decimal.decimalText,
    );
  }
}

function renderChallengePanel() {
  const t = I18N[state.lang];
  const ch = CHALLENGES[state.challengeIdx];
  $('#challengeIndexLabel').textContent = t.challengeRound(state.challengeIdx + 1, CHALLENGES.length);
  $('#challengeIcon').textContent = ch.icon;
  $('#challengeTitle').textContent = ch.title[state.lang];
  $('#challengePrompt').textContent = ch.prompt[state.lang];
  $('#challengeScoreLabel').textContent = t.challengeSolved(state.solvedChallenges.length, CHALLENGES.length);
  $('#chNumVal').textContent = String(state.n);
  $('#chDenVal').textContent = String(state.d);

  const dotsEl = $('#challengeDots');
  dotsEl.innerHTML = '';
  CHALLENGES.forEach((item, idx) => {
    const span = document.createElement('span');
    if (idx === state.challengeIdx) span.classList.add('is-current');
    if (state.solvedChallenges.includes(item.id)) span.classList.add('is-solved');
    dotsEl.appendChild(span);
  });
}

function renderStatusToast() {
  const t = I18N[state.lang];
  const map = {
    explore: t.statusExplore,
    compare: t.statusCompare,
    operate: t.statusOperate,
    challenge: t.statusChallenge,
  };
  $('#statusText').textContent = map[state.mode] || t.statusExplore;
}

function setMode(nextMode, { loadChallengeStart = true } = {}) {
  state.mode = nextMode;
  $$('.tab-btn').forEach((btn) => {
    const active = btn.dataset.mode === nextMode;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  $('#exploreSection').hidden = nextMode !== 'explore';
  $('#compareSection').hidden = nextMode !== 'compare';
  $('#operateSection').hidden = nextMode !== 'operate';
  $('#challengeSection').hidden = nextMode !== 'challenge';

  if (nextMode === 'challenge' && loadChallengeStart) {
    const ch = CHALLENGES[state.challengeIdx];
    state.n = ch.startN;
    state.d = ch.startD;
    const fb = $('#feedbackBox');
    fb.hidden = true;
    fb.className = 'feedback-box';
  }
  renderAll();
}

function renderAll() {
  applyI18nStatic();
  renderHud();
  renderStatusToast();
  renderExplorePanel();
  renderComparePanel();
  renderOperatePanel();
  renderChallengePanel();
  if (state.demoActive) renderDemoCard();
  sync3DScene();
}

// ---------- Guided Demo (5-Step Bilingual Tour) ----------
function clearDemoTimer() {
  if (state.demoTimer) {
    clearTimeout(state.demoTimer);
    state.demoTimer = null;
  }
}

function scheduleDemoAdvance() {
  clearDemoTimer();
  if (!state.demoActive || !state.demoAuto) return;
  if (state.demoStep >= DEMO_STEPS.length - 1) return;
  // Double rAF before scheduling auto-advance
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (!state.demoActive || !state.demoAuto) return;
      state.demoTimer = setTimeout(() => {
        if (state.demoActive && state.demoAuto && state.demoStep < DEMO_STEPS.length - 1) {
          goDemoStep(state.demoStep + 1, { keepAuto: true });
        }
      }, DEMO_STEP_MS);
    });
  });
}

function renderDemoCard() {
  const t = I18N[state.lang];
  const step = DEMO_STEPS[state.demoStep];
  $('#demoBadge').textContent = state.lang === 'zh'
    ? `步骤 ${state.demoStep + 1} / ${DEMO_STEPS.length}`
    : `Step ${state.demoStep + 1} / ${DEMO_STEPS.length}`;
  $('#demoTitle').textContent = step.title[state.lang];
  $('#demoWhatText').textContent = step.what[state.lang];
  $('#demoPlayText').textContent = step.play[state.lang];
  $('#demoAutoLabel').textContent = state.demoAuto ? t.demoAuto : t.demoPaused;
  $('#demoPrevBtn').disabled = state.demoStep === 0;
  $('#demoNextBtn').textContent = state.demoStep === DEMO_STEPS.length - 1 ? t.demoFinish : t.demoNext;

  $$('#demoDots span').forEach((dot, idx) => {
    dot.classList.toggle('is-active', idx === state.demoStep);
    dot.classList.toggle('is-done', idx < state.demoStep);
  });
}

function goDemoStep(index, { keepAuto = false } = {}) {
  clearDemoTimer();
  state.demoStep = clampInt(index, 0, DEMO_STEPS.length - 1);
  if (!keepAuto) state.demoAuto = false;

  const step = DEMO_STEPS[state.demoStep];
  if (step.style) state.style = step.style;
  if (step.mode === 'explore') {
    state.n = step.n;
    state.d = step.d;
    setMode('explore', { loadChallengeStart: false });
  } else if (step.mode === 'operate') {
    state.opA = { ...step.opA };
    state.opB = { ...step.opB };
    state.op = step.op;
    state.opAnimProgress = 0;
    state.opAnimActive = true;
    setMode('operate', { loadChallengeStart: false });
  }
  setCameraView(step.view);
  renderDemoCard();
  if (state.demoAuto) scheduleDemoAdvance();
}

function startDemo() {
  if (state.demoActive) {
    stopDemo();
    return;
  }
  // Auto-close mobile drawer
  const panel = $('#controlPanel');
  if (panel.classList.contains('is-open')) {
    panel.classList.remove('is-open');
    $('#panelToggleBtn').setAttribute('aria-expanded', 'false');
  }

  state.demoSnapshot = {
    mode: state.mode,
    view: state.view,
    style: state.style,
    n: state.n,
    d: state.d,
    cmpA: { ...state.cmpA },
    cmpB: { ...state.cmpB },
    opA: { ...state.opA },
    opB: { ...state.opB },
    op: state.op,
  };
  state.demoActive = true;
  state.demoAuto = true;
  $('#demoCard').hidden = false;
  goDemoStep(0, { keepAuto: true });
}

function stopDemo() {
  if (!state.demoActive) return;
  clearDemoTimer();
  state.demoActive = false;
  $('#demoCard').hidden = true;
  if (state.demoSnapshot) {
    const snap = state.demoSnapshot;
    state.style = snap.style;
    state.n = snap.n;
    state.d = snap.d;
    state.cmpA = { ...snap.cmpA };
    state.cmpB = { ...snap.cmpB };
    state.opA = { ...snap.opA };
    state.opB = { ...snap.opB };
    state.op = snap.op;
    state.opAnimProgress = 1;
    state.opAnimActive = false;
    setMode(snap.mode, { loadChallengeStart: false });
    setCameraView(snap.view);
    state.demoSnapshot = null;
  } else {
    renderAll();
  }
}

// ---------- Event Binding ----------
function bindEvents() {
  $('#themeBtn').addEventListener('click', () => {
    setThemePref(state.theme === 'dark' ? 'light' : 'dark');
    applyI18nStatic();
  });

  $('#langBtn').addEventListener('click', () => {
    setLangPref(state.lang === 'zh' ? 'en' : 'zh');
    renderAll();
  });

  $('#soundBtn').addEventListener('click', () => {
    state.muted = !state.muted;
    try { localStorage.setItem(SOUND_KEY, state.muted ? '1' : '0'); } catch { /* ignore */ }
    applyI18nStatic();
    if (!state.muted) playSliceClick(3);
  });

  $('#panelToggleBtn').addEventListener('click', () => {
    const panel = $('#controlPanel');
    const open = panel.classList.toggle('is-open');
    $('#panelToggleBtn').setAttribute('aria-expanded', String(open));
  });

  // View bar
  $$('.view-pill').forEach((btn) => {
    btn.addEventListener('click', () => setCameraView(btn.dataset.view));
  });

  // Mode tabs
  $$('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      playSliceClick(2);
      setMode(btn.dataset.mode);
    });
  });

  // Explore controls
  const setExplore = (nextN, nextD) => {
    const norm = normalizeFraction(nextN, nextD, 2);
    state.n = norm.n;
    state.d = norm.d;
    playSliceClick(state.n);
    saveProgress();
    renderAll();
  };

  $('#numMinusBtn').addEventListener('click', () => setExplore(state.n - 1, state.d));
  $('#numPlusBtn').addEventListener('click', () => setExplore(state.n + 1, state.d));
  $('#denMinusBtn').addEventListener('click', () => setExplore(state.n, state.d - 1));
  $('#denPlusBtn').addEventListener('click', () => setExplore(state.n, state.d + 1));
  $('#numRange').addEventListener('input', (e) => setExplore(Number(e.target.value), state.d));
  $('#denRange').addEventListener('input', (e) => setExplore(state.n, Number(e.target.value)));

  $('#styleToggleBtn').addEventListener('click', () => {
    state.style = state.style === 'pizza' ? 'ceramic' : 'pizza';
    playSliceClick(5);
    saveProgress();
    renderAll();
  });

  $$('#explorePresets .preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      setExplore(Number(btn.dataset.n), Number(btn.dataset.d));
    });
  });

  $('#simplifyBtn').addEventListener('click', () => {
    const simp = simplifyFraction(state.n, state.d);
    if (!simp.isSimplified && state.n > 0) {
      setExplore(simp.n, simp.d);
      playSuccessChime();
    }
  });

  // Compare & Operate dual steppers
  $$('.mini-step .icon-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetKey = btn.dataset.target;
      const part = btn.dataset.part;
      const delta = Number(btn.dataset.delta);
      const frac = state[targetKey];
      if (!frac) return;
      if (part === 'd') {
        const nextD = clampInt(frac.d + delta, MIN_DEN, MAX_DEN);
        frac.d = nextD;
        frac.n = clampInt(frac.n, 0, nextD);
      } else {
        frac.n = clampInt(frac.n + delta, 0, frac.d);
      }
      playSliceClick(frac.n + frac.d);
      renderAll();
    });
  });

  $$('#cmpPresets .preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.cmpA = { n: Number(btn.dataset.an), d: Number(btn.dataset.ad) };
      state.cmpB = { n: Number(btn.dataset.bn), d: Number(btn.dataset.bd) };
      playSliceClick(4);
      renderAll();
    });
  });

  // Operate controls
  $('#opPlusBtn').addEventListener('click', () => {
    state.op = '+';
    state.opAnimProgress = 1;
    state.opAnimActive = false;
    playSliceClick(3);
    renderAll();
  });
  $('#opMinusBtn').addEventListener('click', () => {
    state.op = '-';
    state.opAnimProgress = 1;
    state.opAnimActive = false;
    playSliceClick(1);
    renderAll();
  });
  $('#animateOpBtn').addEventListener('click', () => {
    state.opAnimProgress = 0;
    state.opAnimActive = true;
    playSliceClick(6);
    requestRender();
  });
  $$('#opPresets .preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.opA = { n: Number(btn.dataset.an), d: Number(btn.dataset.ad) };
      state.opB = { n: Number(btn.dataset.bn), d: Number(btn.dataset.bd) };
      state.op = btn.dataset.op;
      state.opAnimProgress = 0;
      state.opAnimActive = true;
      playSliceClick(5);
      renderAll();
    });
  });

  // Challenge controls
  const loadChallenge = (idx) => {
    state.challengeIdx = (idx + CHALLENGES.length) % CHALLENGES.length;
    const ch = CHALLENGES[state.challengeIdx];
    state.n = ch.startN;
    state.d = ch.startD;
    const fb = $('#feedbackBox');
    fb.hidden = true;
    fb.className = 'feedback-box';
    renderAll();
  };
  $('#prevChallengeBtn').addEventListener('click', () => loadChallenge(state.challengeIdx - 1));
  $('#nextChallengeBtn').addEventListener('click', () => loadChallenge(state.challengeIdx + 1));
  $('#chNumMinusBtn').addEventListener('click', () => setExplore(state.n - 1, state.d));
  $('#chNumPlusBtn').addEventListener('click', () => setExplore(state.n + 1, state.d));
  $('#chDenMinusBtn').addEventListener('click', () => setExplore(state.n, state.d - 1));
  $('#chDenPlusBtn').addEventListener('click', () => setExplore(state.n, state.d + 1));

  $('#hintChallengeBtn').addEventListener('click', () => {
    const ch = CHALLENGES[state.challengeIdx];
    const fb = $('#feedbackBox');
    fb.hidden = false;
    fb.className = 'feedback-box';
    fb.textContent = `💡 ${ch.hint[state.lang]}`;
  });

  $('#checkChallengeBtn').addEventListener('click', () => {
    const t = I18N[state.lang];
    const ch = CHALLENGES[state.challengeIdx];
    const result = evaluateChallenge(ch, state.n, state.d);
    const fb = $('#feedbackBox');
    fb.hidden = false;
    if (result.ok) {
      fb.className = 'feedback-box is-ok';
      fb.textContent = t.fbOk;
      if (!state.solvedChallenges.includes(ch.id)) {
        state.solvedChallenges.push(ch.id);
        saveProgress();
      }
      playSuccessChime();
      spawnSparkles(state.n > state.d ? -0.35 : -0.35);
      renderChallengePanel();
    } else {
      fb.className = 'feedback-box is-warn';
      if (result.reason === 'wrongDen') {
        fb.textContent = t.fbWrongDen(ch.requiredD || ch.targetD);
      } else if (result.reason === 'notSimplified') {
        fb.textContent = t.fbNotSimplified;
      } else if (result.reason === 'tooSmall') {
        fb.textContent = t.fbTooSmall;
      } else {
        fb.textContent = t.fbTooBig;
      }
      playSoftWarn();
    }
  });

  // Guided demo buttons
  $('#demoBtn').addEventListener('click', startDemo);
  $('#demoCloseBtn').addEventListener('click', stopDemo);
  $('#demoPrevBtn').addEventListener('click', () => {
    if (state.demoStep > 0) goDemoStep(state.demoStep - 1, { keepAuto: false });
  });
  $('#demoNextBtn').addEventListener('click', () => {
    if (state.demoStep >= DEMO_STEPS.length - 1) {
      stopDemo();
    } else {
      goDemoStep(state.demoStep + 1, { keepAuto: false });
    }
  });
}

// ---------- Boot ----------
loadPrefs();
document.documentElement.dataset.theme = state.theme;
document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
bindEvents();
initThree();
renderAll();
