import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import {
  QUICK_PRESETS,
  PYTHAGOREAN_PRESETS,
  CHALLENGES,
  formatNumber,
  parseAreaInput,
  analyzeArea,
  computeTileLayout,
  createBabylonianState,
  stepBabylonian,
  evaluateSideProbe,
  computePythagoreanSquare,
} from './model.mjs';

/* ================= Preferences & Storage ================= */
const STORAGE_KEY = 'kidslab.square-root-lab.v2';

function loadPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { sound: parsed.sound !== false };
    }
  } catch { /* ignore */ }
  return { sound: true };
}

function savePrefs(data) {
  if (demo.active) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch { /* ignore */ }
}

const persisted = loadPrefs();
let lang = localStorage.getItem('kidslab.lang') === 'en' ? 'en' : 'zh';
let theme = localStorage.getItem('kidslab.theme') === 'dark' ? 'dark' : 'light';
let soundOn = persisted.sound;

/* ================= I18N ================= */
const I18N = {
  zh: {
    docTitle: '📐 平方根建筑师 · KidsLab',
    back: '返回平台',
    title: '平方根建筑师',
    demoStart: '完整演示',
    demoStop: '退出演示',
    controls: '控制台',
    panelTitle: '几何实验台',
    hudArea: '面积 A',
    hudRoot: '边长 √A',
    hudBounds: '整数夹逼',
    modeTiles: '方砖拼方',
    modeBabylonian: '巴比伦逼近',
    modePythagorean: '勾股无理数',
    modeChallenge: '蓝图闯关',
    areaLabel: '正方形面积 A (0 ~ 1万亿)',
    measure: '测量',
    oddLayers: '奇数列配色',
    resetCam: '复位视角',
    radicalLabel: '最简根式',
    decimalLabel: '小数近似',
    babAreaTitle: '目标面积 A',
    babStep: '巴比伦逼近一步',
    babReset: '重置',
    babWidth: '当前宽 a',
    babHeight: '高 b = A/a',
    probeTitle: '手调边长游标 s',
    pythPresetsTitle: '经典无理数斜边',
    legPLabel: '直角边 p',
    legQLabel: '直角边 q',
    pythAreaLabel: '斜边正方形面积',
    pythSideLabel: '斜边长度',
    challengeTitle: '建筑蓝图验收',
    nextPlan: '下一张蓝图 →',
    restartPlans: '再闯一轮',
    demoWhatTag: '这是什么',
    demoHowTag: '怎么玩',
    demoPrev: '上一步',
    demoNext: '下一步',
    demoFinish: '完成演示',
    camHint: '拖拽旋转 3D 工作台 · 滚轮缩放 · 点击模式切换几何实验',
    nogl: '当前环境不支持 WebGL 3D 渲染，仍可通过右侧控制台完成全部平方根探索与蓝图闯关。',
    langBtn: 'EN',
    soundOnLabel: '关闭音效',
    soundOffLabel: '打开音效',
    errEmpty: '请先输入一个面积数值。',
    errNegative: '面积不能为负数；实数范围内负数没有平方根。',
    errInvalid: '请输入有效的非负数字。',
    errTooLarge: '请把面积控制在 0 到 1 万亿之间。',
    zeroSummary: '0 的算术平方根是 0，面积收缩为一个点。',
    perfectTileSummary: (k, n) => `刚好！${k}×${k} = ${n} 块方砖拼成严丝合缝的完整正方形，边长 √${n} = ${k}。`,
    remainderTileSummary: (k, kSq, rem, miss, nextK) =>
      `先拼出 ${k}×${k} = ${kSq} 块核心正方形，多出 ${rem} 块琥珀色 L 形余砖；再添 ${miss} 块就凑满 ${nextK}² = ${nextK * nextK}。`,
    largePerfectSummary: (a, r) => `大面积完全平方：边长精确等于 ${r}，即 ${r}² = ${a}。`,
    largeApproxSummary: (a, lo, hi) => `面积 ${a} 落在 ${lo}² (${lo * lo}) 与 ${hi}² (${hi * hi}) 之间，因此 ${lo} < √${a} < ${hi}。`,
    oddSumLine: (layers, k) => `奇数列规律：${layers.join(' + ')} = ${k}² = ${k * k}`,
    oddSumLarge: (k) => `前 ${k} 个奇数之和恒等于 ${k}² = ${k * k}`,
    babNote: (a, b, nextA, err) => `矩形 ${a} × ${b} 面积恒为 A；取平均 (a+b)/2 = ${nextA}，误差仅 ${err}。`,
    babConverged: (r) => `已高度收敛至正方形！边长 ≈ ${r}，宽与高几乎完全相等。`,
    babStepRow: (s, a, b, err) => [`第 ${s} 步`, `${a} × ${b}`, `误差 ${err}`],
    probeLt: (s, s2, a) => `s² = ${s2} < ${a}，正方形还小了一点，把游标向右拉。`,
    probeGt: (s, s2, a) => `s² = ${s2} > ${a}，正方形偏大了，把游标向左收一点。`,
    probeEq: (s, s2) => `太准了！s² = ${s2} 几乎严丝合缝贴合目标面积。`,
    pythProof: (p, q, frameArea, triArea, area, rad) =>
      `外框 (${p}+${q})² = ${frameArea}，减去 4 个直角三角形 4×(${p}×${q}/2) = ${triArea}，中间倾斜正方形面积精确为 ${area}，边长即 ${rad}！`,
    correctMsg: '蓝图验收通过！几何尺寸完全吻合。',
    wrongMsg: '这块尺寸对不上，再看看 3D 工作台上的夹逼范围或根式。',
    completedMsg: '全部 6 张建筑蓝图通过验收！你已经掌握平方根的几何奥秘。',
    challenges: [
      { prompt: '一块正方形地砖面积是 49 cm²，它的边长是多少？', choices: ['6 cm', '7 cm', '8 cm'] },
      { prompt: '观察 3D 方砖：√20 在哪两个相邻整数之间？', choices: ['3 和 4', '4 和 5', '5 和 6'] },
      { prompt: '√72 提取最大完全平方因子后，最简根式是哪一项？', choices: ['3√8', '6√2', '8√2'] },
      { prompt: '√10 保留两位小数约等于多少？', choices: ['3.06', '3.16', '3.26'] },
      { prompt: '哪个数的算术平方根恰好是 12？', choices: ['24', '122', '144'] },
      { prompt: '直角边为 2 和 1 的直角三角形，以斜边作正方形面积为 5，斜边长是多少？', choices: ['2.5', '√5 (≈ 2.2361)', '√3 (≈ 1.7321)'] },
    ],
    demoSteps: [
      {
        title: '1. 面积反推边长：完全平方数',
        what: '工作台上 16 块釉面方砖刚好拼成 4×4 的完整正方形，黄铜游标卡尺夹出的边长就是算术平方根 √16 = 4。',
        how: '拖拽旋转 3D 工作台观察卡尺刻度，或在右侧点击其他完全平方数（如 9、49）。',
      },
      {
        title: '2. L 形余砖与奇数列规律',
        what: '把面积换成 20：中间是 4×4 = 16 块彩色奇数列（1+3+5+7）核心方砖，外围多出 4 块琥珀色 L 形余砖，再添 5 块虚影就能拼满 5² = 25，一眼看懂 4 < √20 < 5！',
        how: '点击「奇数列配色」体会连续奇数之和等于完全平方数，观察前方发光数轴上的夹逼区间。',
      },
      {
        title: '3. 巴比伦矩形平均逼近法',
        what: '古巴比伦人把面积 20 先排成 10×2 的长方形，再不断取宽和高的平均值 (a+b)/2，仅需两三步，3D 矩形就平滑收缩成金色目标正方形 √20 ≈ 4.4721。',
        how: '点击「巴比伦逼近一步」观看矩形变形，也可以拖动下方边长游标 s 手动逼近。',
      },
      {
        title: '4. 勾股斜边上的无理数',
        what: '外框 (2+1)² = 9 里放进 4 个 2×1 直角三角形，中间围出的倾斜晶石正方形面积精确等于 5，所以它的真实物理边长就是无理数 √5！',
        how: '点击预设 √2、√5、√10，或拖动直角边 p、q 滑块，亲眼看到无理数真实存在。',
      },
      {
        title: '5. 根式化简与建筑师闯关',
        what: '面积 72 拼出 8×8 核心与 8 块余砖，化简为 6√2 ≈ 8.4853（小数只是近似值，用 ≈ 表示）。',
        how: '退出演示后，试试「蓝图闯关」的 6 道验收题，或输入任意 0 到 1 万亿的面积！',
      },
    ],
  },
  en: {
    docTitle: '📐 Square Root Builder · KidsLab',
    back: 'Back',
    title: 'Square Root Builder',
    demoStart: 'Guided Demo',
    demoStop: 'Exit Demo',
    controls: 'Controls',
    panelTitle: 'Geometry Workbench',
    hudArea: 'Area A',
    hudRoot: 'Side √A',
    hudBounds: 'Integer Bounds',
    modeTiles: 'Tile Square',
    modeBabylonian: 'Babylonian',
    modePythagorean: 'Irrational √',
    modeChallenge: 'Challenges',
    areaLabel: 'Square Area A (0 ~ 1T)',
    measure: 'Measure',
    oddLayers: 'Odd Layers',
    resetCam: 'Reset View',
    radicalLabel: 'Exact Radical',
    decimalLabel: 'Decimal Est.',
    babAreaTitle: 'Target Area A',
    babStep: 'Step Average (a+b)/2',
    babReset: 'Reset',
    babWidth: 'Width a',
    babHeight: 'Depth b = A/a',
    probeTitle: 'Manual Side Slider s',
    pythPresetsTitle: 'Classic Irrational Diagonals',
    legPLabel: 'Leg p',
    legQLabel: 'Leg q',
    pythAreaLabel: 'Tilted Square Area',
    pythSideLabel: 'Hypotenuse Length',
    challengeTitle: 'Blueprint Inspection',
    nextPlan: 'Next Blueprint →',
    restartPlans: 'Play Again',
    demoWhatTag: 'What is this',
    demoHowTag: 'How to play',
    demoPrev: 'Prev',
    demoNext: 'Next',
    demoFinish: 'Finish',
    camHint: 'Drag to orbit 3D workbench · Scroll to zoom · Switch modes to explore',
    nogl: 'WebGL 3D is unavailable here, but all square-root tools and challenges remain usable in the side panel.',
    langBtn: '中文',
    soundOnLabel: 'Mute sound',
    soundOffLabel: 'Enable sound',
    errEmpty: 'Enter an area value first.',
    errNegative: 'Area cannot be negative; real square roots require A ≥ 0.',
    errInvalid: 'Please enter a valid non-negative number.',
    errTooLarge: 'Please keep area between 0 and 1 trillion.',
    zeroSummary: 'The principal square root of 0 is 0 — the square shrinks to a point.',
    perfectTileSummary: (k, n) => `Exact fit! ${k}×${k} = ${n} tiles form a complete square with side √${n} = ${k}.`,
    remainderTileSummary: (k, kSq, rem, miss, nextK) =>
      `Core ${k}×${k} = ${kSq} tiles plus ${rem} amber L-edge tiles; add ${miss} more to complete ${nextK}² = ${nextK * nextK}.`,
    largePerfectSummary: (a, r) => `Exact large square: side equals ${r}, since ${r}² = ${a}.`,
    largeApproxSummary: (a, lo, hi) => `Area ${a} sits between ${lo}² (${lo * lo}) and ${hi}² (${hi * hi}), so ${lo} < √${a} < ${hi}.`,
    oddSumLine: (layers, k) => `Odd-layer sum: ${layers.join(' + ')} = ${k}² = ${k * k}`,
    oddSumLarge: (k) => `Sum of first ${k} odd numbers equals ${k}² = ${k * k}`,
    babNote: (a, b, nextA, err) => `Rectangle ${a} × ${b} keeps area A; mean (a+b)/2 = ${nextA}, error ${err}.`,
    babConverged: (r) => `Converged to a square! Side ≈ ${r}, width and depth match.`,
    babStepRow: (s, a, b, err) => [`Step ${s}`, `${a} × ${b}`, `err ${err}`],
    probeLt: (s, s2, a) => `s² = ${s2} < ${a}. Slightly too small — slide right.`,
    probeGt: (s, s2, a) => `s² = ${s2} > ${a}. Slightly too big — slide left.`,
    probeEq: (s, s2) => `Spot on! s² = ${s2} matches the target area.`,
    pythProof: (p, q, frameArea, triArea, area, rad) =>
      `Outer frame (${p}+${q})² = ${frameArea} minus 4 right triangles 4×(${p}×${q}/2) = ${triArea} leaves tilted area ${area}, so its exact side is ${rad}!`,
    correctMsg: 'Blueprint matched! Your geometry is spot on.',
    wrongMsg: 'Not quite — check the 3D square bounds or simplified radical.',
    completedMsg: 'All 6 blueprints approved! You mastered square root geometry.',
    challenges: [
      { prompt: 'A square tile has area 49 cm². What is its side length?', choices: ['6 cm', '7 cm', '8 cm'] },
      { prompt: 'Check the 3D tiles: between which consecutive integers is √20?', choices: ['3 and 4', '4 and 5', '5 and 6'] },
      { prompt: 'Which is the simplified radical form of √72?', choices: ['3√8', '6√2', '8√2'] },
      { prompt: 'What is √10 rounded to two decimal places?', choices: ['3.06', '3.16', '3.26'] },
      { prompt: 'Which number has principal square root 12?', choices: ['24', '122', '144'] },
      { prompt: 'A tilted square on the hypotenuse of a 2×1 right triangle has area 5. What is its side?', choices: ['2.5', '√5 (≈ 2.2361)', '√3 (≈ 1.7321)'] },
    ],
    demoSteps: [
      {
        title: '1. Area to Side: Perfect Squares',
        what: '16 glazed tiles lock into a seamless 4×4 square. The brass vernier calipers measure its side: √16 = 4.',
        how: 'Drag to orbit the 3D drafting bench, or tap another perfect square like 9 or 49.',
      },
      {
        title: '2. L-Shaped Remainder & Odd Layers',
        what: 'For area 20, the 4×4 = 16 core is built from odd layers (1+3+5+7), leaving 4 amber L-edge tiles and 5 ghost slots short of 5² = 25. Thus 4 < √20 < 5!',
        how: 'Toggle Odd Layers to see consecutive odd sums make squares, and watch the glowing front number line.',
      },
      {
        title: '3. Babylonian Rectangle Averaging',
        what: 'Start with a 10×2 rectangle of area 20 and repeatedly average width & depth (a+b)/2. In just a few steps it morphs into the golden √20 ≈ 4.4721 square!',
        how: 'Click Step Average to watch the 3D prism morph, or drag the manual side slider s.',
      },
      {
        title: '4. Pythagorean Irrational Diagonals',
        what: 'Four 2×1 right triangles inside a 3×3 frame surround a tilted crystal square of exact area 5 — proving √5 is a real physical length!',
        how: 'Try √2, √5, √10 presets or slide legs p and q to build your own irrational square.',
      },
      {
        title: '5. Simplified Radicals & Challenges',
        what: 'Area 72 forms an 8×8 core with 8 remainder tiles and simplifies to 6√2 ≈ 8.4853 (always ≈ for decimal approximations).',
        how: 'Exit the demo to try the 6 Blueprint Challenges or enter any area up to 1 trillion!',
      },
    ],
  },
};

const T = () => I18N[lang];

/* ================= Tactile Web Audio ================= */
let audioCtx = null;
function playTone(freq, duration = 0.09, type = 'triangle', gainPeak = 0.06) {
  if (!soundOn) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(gainPeak, audioCtx.currentTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration + 0.01);
  } catch { /* ignore */ }
}

function playSuccessChime() {
  playTone(523.25, 0.11, 'sine', 0.06);
  setTimeout(() => playTone(659.25, 0.12, 'sine', 0.06), 75);
  setTimeout(() => playTone(783.99, 0.18, 'sine', 0.065), 150);
}

/* ================= Application State ================= */
const state = {
  mode: 'tiles', // 'tiles' | 'babylonian' | 'pythagorean' | 'challenge'
  area: 20,
  oddLayersOn: true,
  babylonian: createBabylonianState(20),
  probeSide: Math.sqrt(20),
  probeActive: false,
  pythP: 2,
  pythQ: 1,
  challengeIndex: 0,
  challengeSolved: false,
  challengeDone: false,
};

const demo = {
  active: false,
  step: 0,
  autoAdvance: true,
  timerId: null,
  subTimerId: null,
  savedState: null,
};

/* ================= DOM Elements ================= */
const $ = (sel) => document.querySelector(sel);
const els = {
  scene: $('#scene'),
  nogl: $('#nogl'),
  demoBtn: $('#demoBtn'),
  panelToggleBtn: $('#panelToggleBtn'),
  panelCloseBtn: $('#panelCloseBtn'),
  sidePanel: $('#sidePanel'),
  soundBtn: $('#soundBtn'),
  themeBtn: $('#themeBtn'),
  langBtn: $('#langBtn'),
  hudArea: $('#hudArea'),
  hudRoot: $('#hudRoot'),
  hudBounds: $('#hudBounds'),
  modePills: $('#modePills'),
  tilesControls: $('#tilesControls'),
  babylonianControls: $('#babylonianControls'),
  pythagoreanControls: $('#pythagoreanControls'),
  challengeControls: $('#challengeControls'),
  areaForm: $('#areaForm'),
  areaInput: $('#areaInput'),
  areaError: $('#areaError'),
  presetRow: $('#presetRow'),
  oddLayersBtn: $('#oddLayersBtn'),
  resetCamBtn: $('#resetCamBtn'),
  readoutRadical: $('#readoutRadical'),
  readoutDecimal: $('#readoutDecimal'),
  readoutTileBreakdown: $('#readoutTileBreakdown'),
  readoutOddSum: $('#readoutOddSum'),
  babAreaVal: $('#babAreaVal'),
  babPresetRow: $('#babPresetRow'),
  babStepBtn: $('#babStepBtn'),
  babResetBtn: $('#babResetBtn'),
  babWidthVal: $('#babWidthVal'),
  babHeightVal: $('#babHeightVal'),
  babFormulaNote: $('#babFormulaNote'),
  babHistory: $('#babHistory'),
  sideProbeSlider: $('#sideProbeSlider'),
  probeSideVal: $('#probeSideVal'),
  probeReadout: $('#probeReadout'),
  pythPresetRow: $('#pythPresetRow'),
  legPSlider: $('#legPSlider'),
  legQSlider: $('#legQSlider'),
  legPVal: $('#legPVal'),
  legQVal: $('#legQVal'),
  pythAreaVal: $('#pythAreaVal'),
  pythSideVal: $('#pythSideVal'),
  pythProofText: $('#pythProofText'),
  challengeProgress: $('#challengeProgress'),
  challengePrompt: $('#challengePrompt'),
  challengeChoices: $('#challengeChoices'),
  challengeFeedback: $('#challengeFeedback'),
  challengeNextBtn: $('#challengeNextBtn'),
  demoCard: $('#demoCard'),
  demoBadge: $('#demoBadge'),
  demoProgress: $('#demoProgress'),
  demoTitle: $('#demoTitle'),
  demoWhat: $('#demoWhat'),
  demoHow: $('#demoHow'),
  demoPrevBtn: $('#demoPrevBtn'),
  demoNextBtn: $('#demoNextBtn'),
  demoCloseBtn: $('#demoCloseBtn'),
  camHint: $('#camHint'),
};

/* ================= Three.js 3D Workbench ================= */
let renderer = null;
let scene = null;
let camera = null;
let controls = null;
let webglReady = false;
let isSoftwareGL = false;
let rafId = null;
let lastFrameTime = 0;
let needsRender = true;
let activeTransition = 0;

// Scene groups & animated references
const groups = {
  desk: new THREE.Group(),
  caliper: new THREE.Group(),
  numberLine: new THREE.Group(),
  tiles: new THREE.Group(),
  babylonian: new THREE.Group(),
  pythagorean: new THREE.Group(),
};

const deskMaterials = {};
const animatedTiles = [];
const babAnim = {
  curW: 6,
  curD: 2,
  targetW: 6,
  targetD: 2,
  prismMesh: null,
  prismEdge: null,
  targetWire: null,
  probeWire: null,
  labelW: null,
  labelD: null,
};

const camAnim = {
  active: false,
  targetPos: new THREE.Vector3(0, 11.2, 11.6),
  targetLook: new THREE.Vector3(0.6, 0.2, 0.35),
};

const BOARD_INNER = 7.4; // Max visual span of geometry inside the drafting mat

const ODD_LAYER_PALETTE = [
  0x2b7a78, // Layer 1 (1) - deep teal
  0x3f8f6b, // Layer 2 (3) - jade sage
  0x4b77be, // Layer 3 (5) - blueprint cobalt
  0x7c62a8, // Layer 4 (7) - soft indigo-plum
  0xc96a4b, // Layer 5 (9) - architectural terracotta
  0x2f8fa8, // Layer 6 (11) - cerulean
  0x6a994e, // Layer 7 (13) - olive
  0xb56576, // Layer 8 (15) - dusty rose
  0x457b9d, // Layer 9 (17) - steel blue
  0x8d6e63, // Layer 10 (19) - warm umber
];

function detectSoftwareRenderer(gl) {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const raw = ext
      ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    return /swiftshader|llvmpipe|software|mesa offscreen|angle.*swiftshader/i.test(raw);
  } catch {
    return false;
  }
}

function makeCanvasTexture(drawFn, width = 512, height = 512) {
  const cvs = document.createElement('canvas');
  cvs.width = width;
  cvs.height = height;
  const ctx = cvs.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(cvs);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = isSoftwareGL ? 1 : 4;
  tex.needsUpdate = true;
  return tex;
}

function createDraftingMatTexture(isDark) {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = isDark ? '#152236' : '#f6f1e6';
    ctx.fillRect(0, 0, w, h);

    // Fine millimeter grid
    const stepMinor = w / 32;
    ctx.strokeStyle = isDark ? 'rgba(90, 155, 220, 0.13)' : 'rgba(130, 108, 76, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 1; i < 32; i += 1) {
      const p = i * stepMinor;
      ctx.moveTo(p, 0); ctx.lineTo(p, h);
      ctx.moveTo(0, p); ctx.lineTo(w, p);
    }
    ctx.stroke();

    // Major architectural grid
    const stepMajor = w / 8;
    ctx.strokeStyle = isDark ? 'rgba(115, 185, 245, 0.28)' : 'rgba(148, 114, 68, 0.26)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i <= 8; i += 1) {
      const p = i * stepMajor;
      ctx.moveTo(p, 0); ctx.lineTo(p, h);
      ctx.moveTo(0, p); ctx.lineTo(w, p);
    }
    ctx.stroke();

    // Subtle border ticks
    ctx.strokeStyle = isDark ? 'rgba(229, 163, 73, 0.45)' : 'rgba(168, 112, 42, 0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, w - 20, h - 20);
  }, 512, 512);
}

function createLabelSprite(text, { bg = '#1e293b', fg = '#ffffff', border = '#e5a349', scale = 1.55 } = {}) {
  const tex = makeCanvasTexture((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const pad = 10;
    const r = 22;
    ctx.fillStyle = bg;
    ctx.strokeStyle = border;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, r);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = fg;
    let fontSize = 42;
    const fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif';
    ctx.font = `700 ${fontSize}px ${fontFamily}`;
    while (ctx.measureText(text).width > w - 48 && fontSize > 22) {
      fontSize -= 2;
      ctx.font = `700 ${fontSize}px ${fontFamily}`;
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 2);
  }, 460, 104);

  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scale * 2.2, scale * 0.6, 1);
  sprite.renderOrder = 20;
  return sprite;
}

function disposeGroup(group) {
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    child.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m.map) m.map.dispose();
          m.dispose();
        });
      }
    });
  }
}

function buildWorkbenchDesk() {
  disposeGroup(groups.desk);
  const isDark = theme === 'dark';

  // Main warm oak / slate-navy architect desk slab
  const woodMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x1b2638 : 0xc8a374,
    roughness: isDark ? 0.55 : 0.62,
    metalness: isDark ? 0.18 : 0.04,
  });
  deskMaterials.wood = woodMat;

  const deskGeo = new RoundedBoxGeometry(11.6, 0.58, 11.2, 4, 0.12);
  const deskMesh = new THREE.Mesh(deskGeo, woodMat);
  deskMesh.position.set(0, -0.34, 0.35);
  groups.desk.add(deskMesh);

  // Recessed drafting mat
  const matTex = createDraftingMatTexture(isDark);
  const matMaterial = new THREE.MeshStandardMaterial({
    map: matTex,
    roughness: 0.85,
    metalness: 0.02,
  });
  deskMaterials.mat = matMaterial;
  const matMesh = new THREE.Mesh(new THREE.BoxGeometry(9.3, 0.06, 9.0), matMaterial);
  matMesh.position.set(0, -0.02, -0.15);
  groups.desk.add(matMesh);

  // Brushed brass outer bezel rails around the drafting mat
  const brassMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0xd9a24c : 0xc68f3c,
    roughness: 0.28,
    metalness: 0.78,
  });
  deskMaterials.brass = brassMat;

  const railSpecs = [
    { w: 9.54, d: 0.14, x: 0, z: -4.72 },
    { w: 9.54, d: 0.14, x: 0, z: 4.42 },
    { w: 0.14, d: 9.28, x: -4.72, z: -0.15 },
    { w: 0.14, d: 9.28, x: 4.72, z: -0.15 },
  ];
  railSpecs.forEach((r) => {
    const rail = new THREE.Mesh(new RoundedBoxGeometry(r.w, 0.13, r.d, 2, 0.03), brassMat);
    rail.position.set(r.x, 0.02, r.z);
    groups.desk.add(rail);
  });

  // Subtle decorative brass corner rivets
  [[-4.72, -4.72], [4.72, -4.72], [-4.72, 4.42], [4.72, 4.42]].forEach(([x, z]) => {
    const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 16), brassMat);
    rivet.position.set(x, 0.04, z);
    groups.desk.add(rivet);
  });

  // Decorative architectural set-square prop resting at top-left outside active area
  const triShape = new THREE.Shape();
  triShape.moveTo(0, 0);
  triShape.lineTo(1.5, 0);
  triShape.lineTo(0, 1.5);
  triShape.closePath();
  const hole = new THREE.Path();
  hole.moveTo(0.28, 0.28);
  hole.lineTo(0.88, 0.28);
  hole.lineTo(0.28, 0.88);
  hole.closePath();
  triShape.holes.push(hole);
  const setSquareGeo = new THREE.ExtrudeGeometry(triShape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 });
  const setSquareMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x3b8ea5 : 0x2b7a78,
    roughness: 0.35,
    metalness: 0.2,
    transparent: true,
    opacity: 0.78,
  });
  const setSquare = new THREE.Mesh(setSquareGeo, setSquareMat);
  setSquare.rotation.x = -Math.PI / 2;
  setSquare.rotation.z = 0.22;
  setSquare.position.set(-5.35, 0.01, -3.55);
  groups.desk.add(setSquare);
}

function buildCalipers(width, depth, originX, originZ, labelXText, labelZText) {
  disposeGroup(groups.caliper);
  if (width <= 0.01 || depth <= 0.01) return;

  const isDark = theme === 'dark';
  const brassMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0xeab055 : 0xc2872e,
    roughness: 0.25,
    metalness: 0.82,
  });

  // Bottom X-axis caliper bar
  const xBarZ = originZ + depth + 0.36;
  const xBar = new THREE.Mesh(new RoundedBoxGeometry(width + 0.14, 0.09, 0.11, 2, 0.02), brassMat);
  xBar.position.set(originX + width / 2, 0.08, xBarZ);
  groups.caliper.add(xBar);

  // X-axis jaw tips
  [originX, originX + width].forEach((jx) => {
    const jaw = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.18, 0.32, 2, 0.02), brassMat);
    jaw.position.set(jx, 0.1, xBarZ - 0.12);
    groups.caliper.add(jaw);
  });

  // Left Z-axis caliper bar
  const zBarX = originX - 0.36;
  const zBar = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.09, depth + 0.14, 2, 0.02), brassMat);
  zBar.position.set(zBarX, 0.08, originZ + depth / 2);
  groups.caliper.add(zBar);

  [originZ, originZ + depth].forEach((jz) => {
    const jaw = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.18, 0.08, 2, 0.02), brassMat);
    jaw.position.set(zBarX + 0.12, 0.1, jz);
    groups.caliper.add(jaw);
  });

  const labelStyle = isDark
    ? { bg: 'rgba(18, 28, 43, 0.94)', fg: '#f6d186', border: '#e5a349', scale: 0.95 }
    : { bg: 'rgba(255, 251, 242, 0.95)', fg: '#7c430d', border: '#c2872e', scale: 0.95 };

  if (labelXText) {
    const spX = createLabelSprite(labelXText, labelStyle);
    spX.position.set(originX + width / 2, 0.42, xBarZ + 0.38);
    groups.caliper.add(spX);
  }
  if (labelZText) {
    const spZ = createLabelSprite(labelZText, labelStyle);
    spZ.position.set(zBarX - 0.65, 0.42, originZ + depth / 2);
    groups.caliper.add(spZ);
  }
}

function buildNumberLine(info, babState = null) {
  disposeGroup(groups.numberLine);
  const isDark = theme === 'dark';

  const zPos = 5.15;
  const railLen = 8.6;
  const railMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x3b4d66 : 0x8b7355,
    roughness: 0.4,
    metalness: 0.6,
  });
  const rail = new THREE.Mesh(new RoundedBoxGeometry(railLen, 0.09, 0.18, 2, 0.03), railMat);
  rail.position.set(0, 0.08, zPos);
  groups.numberLine.add(rail);

  // Determine visible integer window [minInt, maxInt]
  const lo = info.lowerInt;
  const hi = info.isPerfectSquare ? lo + 1 : info.upperInt;
  let minInt = Math.max(0, lo - 1);
  let maxInt = hi + 1;
  if (babState && babState.area > 0) {
    minInt = Math.max(0, Math.floor(Math.min(lo - 1, babState.b)));
    maxInt = Math.ceil(Math.max(hi + 1, babState.a));
  }
  const span = Math.max(2, maxInt - minInt);
  const valToX = (v) => -railLen / 2 + 0.5 + ((v - minInt) / span) * (railLen - 1.0);

  // Highlighted integer bracket [lo, hi]
  if (!info.isPerfectSquare && !info.isZero) {
    const x1 = valToX(lo);
    const x2 = valToX(hi);
    const bracketMat = new THREE.MeshStandardMaterial({
      color: isDark ? 0x49c5b6 : 0x1d7a74,
      emissive: isDark ? 0x1a5e56 : 0x0f4c47,
      emissiveIntensity: 0.55,
      roughness: 0.3,
    });
    const bracket = new THREE.Mesh(new RoundedBoxGeometry(Math.max(0.15, x2 - x1), 0.13, 0.24, 2, 0.03), bracketMat);
    bracket.position.set((x1 + x2) / 2, 0.09, zPos);
    groups.numberLine.add(bracket);
  }

  // Integer ticks (limit to at most 9 ticks for clarity)
  const tickStep = Math.max(1, Math.ceil(span / 8));
  const tickMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0xcbd8e8 : 0x4b3f30,
    roughness: 0.35,
    metalness: 0.5,
  });
  const labelStyle = isDark
    ? { bg: 'rgba(18, 28, 43, 0.9)', fg: '#d6e3f3', border: '#4c6585', scale: 0.56 }
    : { bg: 'rgba(255, 251, 242, 0.92)', fg: '#2f2920', border: '#a38963', scale: 0.56 };

  for (let v = minInt; v <= maxInt; v += tickStep) {
    const tx = valToX(v);
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.28), tickMat);
    tick.position.set(tx, 0.12, zPos);
    groups.numberLine.add(tick);

    const lbl = createLabelSprite(String(v), labelStyle);
    lbl.position.set(tx, 0.16, zPos + 0.44);
    groups.numberLine.add(lbl);
  }

  // Golden diamond pointer at exact √A
  const rootX = valToX(Math.min(maxInt, Math.max(minInt, info.root)));
  const pinMat = new THREE.MeshStandardMaterial({
    color: 0xf0ad4e,
    emissive: 0xb86a1f,
    emissiveIntensity: 0.5,
    roughness: 0.2,
    metalness: 0.75,
  });
  const pin = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), pinMat);
  pin.position.set(rootX, 0.44, zPos);
  groups.numberLine.add(pin);

  const rootTag = createLabelSprite(
    `√${formatNumber(info.area, 2)} ${info.rootRelation} ${info.decimalText}`,
    isDark
      ? { bg: '#2c1e0c', fg: '#ffd791', border: '#f0ad4e', scale: 0.78 }
      : { bg: '#fff8ec', fg: '#8c4b0e', border: '#d18426', scale: 0.78 },
  );
  rootTag.position.set(rootX, 0.88, zPos);
  groups.numberLine.add(rootTag);

  // Babylonian dual converging markers (a and b)
  if (babState && babState.area > 0) {
    const markers = [
      { val: babState.a, color: 0xe67e22 },
      { val: babState.b, color: 0x2ec4b6 },
    ];
    markers.forEach((m) => {
      const mx = valToX(Math.min(maxInt, Math.max(minInt, m.val)));
      const mat = new THREE.MeshStandardMaterial({ color: m.color, emissive: m.color, emissiveIntensity: 0.35, roughness: 0.25 });
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), mat);
      sphere.position.set(mx, 0.30, zPos - 0.22);
      groups.numberLine.add(sphere);
    });
  }
}

function rebuildTilesScene() {
  disposeGroup(groups.tiles);
  animatedTiles.length = 0;

  const info = analyzeArea(state.area);
  const isDark = theme === 'dark';

  if (info.isZero) {
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 20, 20),
      new THREE.MeshStandardMaterial({ color: 0xe5a349, roughness: 0.25, metalness: 0.7 }),
    );
    dot.position.set(0, 0.26, -0.15);
    groups.tiles.add(dot);
    buildCalipers(0, 0, 0, 0, '', '');
    buildNumberLine(info);
    wakeScene();
    return;
  }

  if (info.canShowDiscreteTiles) {
    const layout = computeTileLayout(info.area);
    const span = layout.gridSpan;
    const cellSize = Math.min(1.18, BOARD_INNER / Math.max(span, 2));
    const gap = cellSize * 0.08;
    const tileW = cellSize - gap;
    const totalW = span * cellSize;
    const originX = -totalW / 2;
    const originZ = -totalW / 2 - 0.15;

    const coreUniformColor = isDark ? 0x3b8ea5 : 0x2b7a78;
    const remColor = isDark ? 0xf2a93b : 0xd97d1e;
    const ghostMat = new THREE.MeshStandardMaterial({
      color: isDark ? 0x7cb9e8 : 0x8f7e6a,
      transparent: true,
      opacity: isDark ? 0.18 : 0.16,
      roughness: 0.6,
    });
    const ghostEdgeMat = new THREE.LineBasicMaterial({
      color: isDark ? 0x8bc4f0 : 0x8f7e6a,
      transparent: true,
      opacity: 0.55,
    });

    const seg = isSoftwareGL ? 1 : 2;
    const coreGeo = new RoundedBoxGeometry(tileW, 0.34, tileW, seg, tileW * 0.09);
    const remGeo = new RoundedBoxGeometry(tileW, 0.42, tileW, seg, tileW * 0.09);
    const ghostGeo = new THREE.BoxGeometry(tileW * 0.94, 0.16, tileW * 0.94);
    const ghostEdgesGeo = new THREE.EdgesGeometry(ghostGeo);

    // Cache materials per layer for crisp batching
    const layerMats = new Map();
    const getCoreMat = (layer) => {
      const key = state.oddLayersOn ? layer : 0;
      if (!layerMats.has(key)) {
        const col = state.oddLayersOn
          ? ODD_LAYER_PALETTE[(layer - 1) % ODD_LAYER_PALETTE.length]
          : coreUniformColor;
        layerMats.set(key, new THREE.MeshStandardMaterial({
          color: col,
          roughness: 0.32,
          metalness: 0.12,
        }));
      }
      return layerMats.get(key);
    };

    const remMat = new THREE.MeshStandardMaterial({
      color: remColor,
      emissive: isDark ? 0x5c3305 : 0x3d1f00,
      emissiveIntensity: 0.25,
      roughness: 0.26,
      metalness: 0.22,
    });

    layout.tiles.forEach((tile, idx) => {
      const x = originX + (tile.col + 0.5) * cellSize;
      // Row 0 at back-left or front-left? Put row 0 at front (larger z) so L grows right & back (visually upward)
      const z = originZ + (span - 1 - tile.row + 0.5) * cellSize;

      if (tile.kind === 'ghost') {
        const gMesh = new THREE.Mesh(ghostGeo, ghostMat);
        gMesh.position.set(x, 0.09, z);
        const edges = new THREE.LineSegments(ghostEdgesGeo, ghostEdgeMat);
        gMesh.add(edges);
        groups.tiles.add(gMesh);
      } else {
        const isRem = tile.kind === 'remainder';
        const mesh = new THREE.Mesh(isRem ? remGeo : coreGeo, isRem ? remMat : getCoreMat(tile.layer));
        const targetY = isRem ? 0.22 : 0.18;
        if (isSoftwareGL) {
          mesh.position.set(x, targetY, z);
          groups.tiles.add(mesh);
        } else {
          mesh.position.set(x, targetY + 0.45, z);
          mesh.scale.set(0.82, 0.82, 0.82);
          groups.tiles.add(mesh);
          animatedTiles.push({
            mesh,
            targetY,
            delay: Math.min(0.28, idx * 0.004),
            progress: 0,
          });
        }
      }
    });

    const caliperSpan = layout.isPerfect ? totalW : layout.k * cellSize;
    const caliperOriginZ = layout.isPerfect ? originZ : originZ + cellSize;
    const sideLbl = info.isPerfectSquare
      ? `√${info.area} = ${info.lowerInt}`
      : `${info.lowerInt} < √${info.area} < ${info.upperInt}`;
    buildCalipers(caliperSpan, caliperSpan, originX, caliperOriginZ, sideLbl, `k = ${layout.k}`);
  } else {
    // Large or decimal area -> scaled precision glass-and-brass architectural slab
    const visualSide = 5.8;
    const originX = -visualSide / 2;
    const originZ = -visualSide / 2 - 0.15;

    const slabMat = new THREE.MeshStandardMaterial({
      color: isDark ? 0x2d8a8a : 0x247874,
      roughness: 0.28,
      metalness: 0.18,
    });
    const slab = new THREE.Mesh(new RoundedBoxGeometry(visualSide, 0.36, visualSide, 3, 0.08), slabMat);
    slab.position.set(0, 0.19, -0.15);
    groups.tiles.add(slab);

    // Highlight k×k core ratio inside the slab if not a perfect integer square
    if (!info.isPerfectSquare && info.root > 0) {
      const ratio = info.lowerInt / info.root;
      const coreSide = visualSide * ratio;
      const coreEdge = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(coreSide, 0.4, coreSide)),
        new THREE.LineBasicMaterial({ color: 0xf5b942 }),
      );
      coreEdge.position.set(originX + coreSide / 2, 0.2, originZ + visualSide - coreSide / 2);
      groups.tiles.add(coreEdge);
    }

    const sideLbl = `√${formatNumber(info.area, 2)} ${info.rootRelation} ${info.decimalText}`;
    buildCalipers(visualSide, visualSide, originX, originZ, sideLbl, sideLbl);
  }

  buildNumberLine(info);
  activeTransition = isSoftwareGL ? 0 : 0.7;
  wakeScene();
}

function rebuildBabylonianScene(snapImmediate = false) {
  disposeGroup(groups.babylonian);

  const bab = state.babylonian;
  const info = analyzeArea(state.area);
  const isDark = theme === 'dark';

  if (bab.area <= 0) {
    buildCalipers(0, 0, 0, 0, '', '');
    buildNumberLine(info, bab);
    wakeScene();
    return;
  }

  const maxDim = Math.max(bab.a, bab.b, bab.target, state.probeSide, 1);
  const scale = Math.min(1.2, (BOARD_INNER * 0.88) / maxDim);
  const targetSide = bab.target * scale;
  const rectW = Math.max(0.28, bab.a * scale);
  const rectD = Math.max(0.28, bab.b * scale);

  babAnim.targetW = rectW;
  babAnim.targetD = rectD;
  if (snapImmediate || isSoftwareGL || !babAnim.prismMesh) {
    babAnim.curW = rectW;
    babAnim.curD = rectD;
  }

  // Constant-area 3D translucent architectural prism (unit 1×1 scaled dynamically)
  const prismMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x3ba6b8 : 0x26828e,
    roughness: 0.28,
    metalness: 0.18,
    transparent: true,
    opacity: 0.86,
  });
  const prism = new THREE.Mesh(new RoundedBoxGeometry(1, 0.36, 1, 2, 0.04), prismMat);
  prism.position.set(0, 0.19, -0.15);
  prism.scale.set(babAnim.curW, 1, babAnim.curD);
  groups.babylonian.add(prism);
  babAnim.prismMesh = prism;

  // Golden target square √A × √A wireframe overlay
  const targetGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(targetSide, 0.44, targetSide));
  const targetWire = new THREE.LineSegments(
    targetGeo,
    new THREE.LineBasicMaterial({ color: 0xf2b138 }),
  );
  targetWire.position.set(0, 0.23, -0.15);
  groups.babylonian.add(targetWire);
  babAnim.targetWire = targetWire;

  // Manual side probe square overlay (when active)
  if (state.probeActive) {
    const probeSpan = Math.max(0.2, state.probeSide * scale);
    const probeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(probeSpan, 0.5, probeSpan));
    const probeWire = new THREE.LineSegments(
      probeGeo,
      new THREE.LineBasicMaterial({ color: 0xe66a4c }),
    );
    probeWire.position.set(0, 0.26, -0.15);
    groups.babylonian.add(probeWire);
    babAnim.probeWire = probeWire;
  }

  buildCalipers(
    rectW,
    rectD,
    -rectW / 2,
    -rectD / 2 - 0.15,
    `a = ${formatNumber(bab.a, 4)}`,
    `b = ${formatNumber(bab.b, 4)}`,
  );
  buildNumberLine(info, bab);
  activeTransition = isSoftwareGL ? 0 : 0.85;
  wakeScene();
}

function rebuildPythagoreanScene() {
  disposeGroup(groups.pythagorean);
  const geom = computePythagoreanSquare(state.pythP, state.pythQ);
  const isDark = theme === 'dark';

  const scale = Math.min(1.25, (BOARD_INNER * 0.9) / geom.frameSize);
  const totalSpan = geom.frameSize * scale;
  const originX = -totalSpan / 2;
  const originZ = -totalSpan / 2 - 0.15;

  // Four beveled right-triangle blocks in the corners
  const triMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x2e5b75 : 0x4e857a,
    roughness: 0.42,
    metalness: 0.12,
  });

  geom.triangles.forEach((pts) => {
    const shape = new THREE.Shape();
    shape.moveTo(pts[0].x * scale, -pts[0].y * scale);
    shape.lineTo(pts[1].x * scale, -pts[1].y * scale);
    shape.lineTo(pts[2].x * scale, -pts[2].y * scale);
    shape.closePath();

    const extrude = new THREE.ExtrudeGeometry(shape, {
      depth: 0.28,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    const mesh = new THREE.Mesh(extrude, triMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(originX, 0.03, originZ);
    groups.pythagorean.add(mesh);
  });

  // Central tilted luminous crystal-amber square of exact area p² + q²
  const tiltedSide = geom.side * scale;
  const crystalMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0xf2a93b : 0xd98324,
    emissive: isDark ? 0x6b3a05 : 0x4a2500,
    emissiveIntensity: 0.35,
    roughness: 0.22,
    metalness: 0.3,
  });
  const tiltedSquare = new THREE.Mesh(
    new RoundedBoxGeometry(tiltedSide * 0.985, 0.38, tiltedSide * 0.985, 3, 0.05),
    crystalMat,
  );
  tiltedSquare.position.set(0, 0.21, -0.15);
  tiltedSquare.rotation.y = -Math.atan2(geom.p, geom.q);
  groups.pythagorean.add(tiltedSquare);

  // Floating 3D label above the tilted square
  const radText = geom.exact
    ? `√${geom.area} = ${geom.radical.text}`
    : `${geom.radical.text} ≈ ${geom.side.toFixed(4)}`;
  const tag = createLabelSprite(
    `A = ${geom.area} · s = ${radText}`,
    isDark
      ? { bg: 'rgba(24, 34, 52, 0.94)', fg: '#ffd791', border: '#f2a93b', scale: 1.05 }
      : { bg: 'rgba(255, 251, 242, 0.96)', fg: '#7a3f0a', border: '#d98324', scale: 1.05 },
  );
  tag.position.set(0, 0.98, -0.15);
  groups.pythagorean.add(tag);

  buildCalipers(
    totalSpan,
    totalSpan,
    originX,
    originZ,
    `p + q = ${geom.p} + ${geom.q} = ${geom.frameSize}`,
    `p=${geom.p}, q=${geom.q}`,
  );
  buildNumberLine(analyzeArea(geom.area));
  activeTransition = isSoftwareGL ? 0 : 0.6;
  wakeScene();
}

function syncActive3DScene(snapImmediate = false) {
  if (!webglReady) return;
  const activeMode = state.mode === 'challenge'
    ? CHALLENGES[state.challengeIndex].mode
    : state.mode;

  groups.tiles.visible = activeMode === 'tiles';
  groups.babylonian.visible = activeMode === 'babylonian';
  groups.pythagorean.visible = activeMode === 'pythagorean';

  if (activeMode === 'tiles') {
    rebuildTilesScene();
  } else if (activeMode === 'babylonian') {
    rebuildBabylonianScene(snapImmediate);
  } else if (activeMode === 'pythagorean') {
    rebuildPythagoreanScene();
  }
}

function updateSceneTheme() {
  if (!webglReady) return;
  const isDark = theme === 'dark';
  scene.background = new THREE.Color(isDark ? 0x0f1722 : 0xece5d8);
  buildWorkbenchDesk();
  syncActive3DScene(true);
  wakeScene();
}

function initThree() {
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: els.scene,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch {
    els.nogl.hidden = false;
    return;
  }

  const gl = renderer.getContext();
  isSoftwareGL = detectSoftwareRenderer(gl);
  renderer.setPixelRatio(isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(theme === 'dark' ? 0x0f1722 : 0xece5d8);

  if (!isSoftwareGL) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch { /* ignore */ }
  }

  const isNarrow = window.innerWidth < 700;
  camera = new THREE.PerspectiveCamera(isNarrow ? 46 : 40, window.innerWidth / window.innerHeight, 0.1, 120);
  camera.position.set(0.2, isNarrow ? 14.5 : 11.0, isNarrow ? 15.2 : 11.8);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 6.5;
  controls.maxDistance = 24;
  controls.maxPolarAngle = Math.PI * 0.46;
  controls.target.set(0.65, 0.15, 0.35);
  controls.update();

  controls.addEventListener('change', () => {
    needsRender = true;
    scheduleFrame();
  });
  controls.addEventListener('start', () => {
    camAnim.active = false;
  });

  // Clean 3-point architectural lighting (no shadow maps)
  const hemi = new THREE.HemisphereLight(0xfff8ec, 0x3b4859, 1.15);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.35);
  keyLight.position.set(9, 16, 10);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x9bd1ff, 0.55);
  rimLight.position.set(-10, 8, -9);
  scene.add(rimLight);

  Object.values(groups).forEach((g) => scene.add(g));
  webglReady = true;
  buildWorkbenchDesk();
  syncActive3DScene(true);

  window.addEventListener('resize', handleResize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    } else if (!document.hidden) {
      wakeScene();
    }
  });
}

function handleResize() {
  if (!webglReady) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  wakeScene();
}

function animateCameraTo(pos, look) {
  if (!webglReady) return;
  if (isSoftwareGL) {
    camera.position.set(pos[0], pos[1], pos[2]);
    controls.target.set(look[0], look[1], look[2]);
    controls.update();
    camAnim.active = false;
    wakeScene();
    return;
  }
  camAnim.targetPos.set(pos[0], pos[1], pos[2]);
  camAnim.targetLook.set(look[0], look[1], look[2]);
  camAnim.active = true;
  wakeScene();
}

function wakeScene() {
  needsRender = true;
  scheduleFrame();
}

function scheduleFrame() {
  if (!webglReady || document.hidden || rafId !== null) return;
  lastFrameTime = performance.now();
  rafId = requestAnimationFrame(renderLoop);
}

function renderLoop(now) {
  rafId = null;
  if (!webglReady || document.hidden) return;

  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
  lastFrameTime = now;

  let stillMoving = false;

  // Tile entrance spring animations
  if (animatedTiles.length > 0) {
    let anyPending = false;
    for (let i = 0; i < animatedTiles.length; i += 1) {
      const item = animatedTiles[i];
      if (item.progress >= 1) continue;
      if (item.delay > 0) {
        item.delay -= dt;
        anyPending = true;
        continue;
      }
      item.progress = Math.min(1, item.progress + dt * 4.2);
      const ease = 1 - Math.pow(1 - item.progress, 3);
      item.mesh.position.y = item.targetY + (1 - ease) * 0.45;
      const sc = 0.82 + 0.18 * ease;
      item.mesh.scale.set(sc, sc, sc);
      if (item.progress < 1) anyPending = true;
    }
    if (anyPending) stillMoving = true;
  }

  // Babylonian rectangle smooth morph
  if (groups.babylonian.visible && babAnim.prismMesh) {
    const dw = babAnim.targetW - babAnim.curW;
    const dd = babAnim.targetD - babAnim.curD;
    if (Math.abs(dw) > 0.004 || Math.abs(dd) > 0.004) {
      const k = Math.min(1, dt * 7.5);
      babAnim.curW += dw * k;
      babAnim.curD += dd * k;
      babAnim.prismMesh.scale.set(babAnim.curW, 1, babAnim.curD);
      stillMoving = true;
    }
  }

  // Camera smooth transition
  if (camAnim.active) {
    const k = Math.min(1, dt * 5.0);
    camera.position.lerp(camAnim.targetPos, k);
    controls.target.lerp(camAnim.targetLook, k);
    if (
      camera.position.distanceTo(camAnim.targetPos) < 0.03 &&
      controls.target.distanceTo(camAnim.targetLook) < 0.03
    ) {
      camera.position.copy(camAnim.targetPos);
      controls.target.copy(camAnim.targetLook);
      camAnim.active = false;
    } else {
      stillMoving = true;
    }
  }

  // OrbitControls damping: check if camera actually moved
  const prevX = camera.position.x;
  const prevY = camera.position.y;
  const prevZ = camera.position.z;
  controls.update();
  const movedSq =
    (camera.position.x - prevX) ** 2 +
    (camera.position.y - prevY) ** 2 +
    (camera.position.z - prevZ) ** 2;
  if (movedSq > 1e-7) {
    stillMoving = true;
  }

  if (activeTransition > 0) {
    activeTransition = Math.max(0, activeTransition - dt);
    if (activeTransition > 0) stillMoving = true;
  }

  renderer.render(scene, camera);
  needsRender = false;

  if (stillMoving || needsRender) {
    rafId = requestAnimationFrame(renderLoop);
  }
}

/* ================= UI Rendering ================= */
function applyI18n() {
  const dict = T();
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = dict.docTitle;
  els.langBtn.textContent = dict.langBtn;
  els.nogl.textContent = dict.nogl;

  document.querySelectorAll('[data-t]').forEach((el) => {
    const key = el.getAttribute('data-t');
    if (typeof dict[key] === 'string') {
      el.textContent = dict[key];
    }
  });

  els.demoBtn.innerHTML = demo.active
    ? `■ <span>${dict.demoStop}</span>`
    : `▶ <span>${dict.demoStart}</span>`;
  els.demoBtn.classList.toggle('is-active', demo.active);

  els.soundBtn.textContent = soundOn ? '🔊' : '🔇';
  els.soundBtn.setAttribute('aria-pressed', String(!soundOn));
  els.soundBtn.setAttribute('aria-label', soundOn ? dict.soundOnLabel : dict.soundOffLabel);
  els.themeBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
}

function renderPresets() {
  // Tiles mode presets
  els.presetRow.innerHTML = QUICK_PRESETS.map(
    (n) => `<button class="preset-btn ${state.area === n ? 'is-active' : ''}" type="button" data-area="${n}">A=${n}</button>`,
  ).join('');

  // Babylonian presets
  const babPresets = [2, 10, 20, 50, 72];
  els.babPresetRow.innerHTML = babPresets.map(
    (n) => `<button class="preset-btn ${state.area === n ? 'is-active' : ''}" type="button" data-bab-area="${n}">A=${n}</button>`,
  ).join('');

  // Pythagorean presets
  els.pythPresetRow.innerHTML = PYTHAGOREAN_PRESETS.map((item) => {
    const active = item.p === state.pythP && item.q === state.pythQ;
    return `<button class="preset-btn ${active ? 'is-active' : ''}" type="button" data-pyth="${item.p},${item.q}">√${item.area}</button>`;
  }).join('');
}

function updateHUD() {
  const activeMode = state.mode === 'challenge'
    ? CHALLENGES[state.challengeIndex].mode
    : state.mode;

  if (activeMode === 'pythagorean') {
    const geom = computePythagoreanSquare(state.pythP, state.pythQ);
    els.hudArea.textContent = String(geom.area);
    els.hudRoot.textContent = geom.exact
      ? `= ${geom.radical.text}`
      : `${geom.radical.text} ≈ ${geom.side.toFixed(4)}`;
    els.hudBounds.textContent = `${geom.p}² + ${geom.q}² = ${geom.area}`;
    return;
  }

  const info = analyzeArea(state.area);
  els.hudArea.textContent = formatNumber(info.area, 4);

  if (info.isZero) {
    els.hudRoot.textContent = '= 0';
    els.hudBounds.textContent = '0² = 0';
  } else if (info.exact) {
    els.hudRoot.textContent = `= ${info.decimalText}`;
    els.hudBounds.textContent = `${info.decimalText}² = ${formatNumber(info.area, 4)}`;
  } else {
    const radPrefix = info.radical && !info.radical.exact ? `${info.radical.text} ` : '';
    els.hudRoot.textContent = `${radPrefix}≈ ${info.decimalText}`;
    els.hudBounds.textContent = `${info.lowerInt}² < ${formatNumber(info.area, 2)} < ${info.upperInt}²`;
  }
}

function renderTilesUI() {
  const dict = T();
  const info = analyzeArea(state.area);
  els.areaInput.value = String(state.area);
  els.oddLayersBtn.classList.toggle('is-active', state.oddLayersOn);
  els.oddLayersBtn.setAttribute('aria-pressed', String(state.oddLayersOn));

  els.readoutRadical.textContent = info.radical ? info.radical.text : `√${formatNumber(info.area, 4)}`;
  els.readoutDecimal.textContent = `${info.rootRelation} ${info.decimalText}`;

  if (info.isZero) {
    els.readoutTileBreakdown.textContent = dict.zeroSummary;
    els.readoutOddSum.hidden = true;
  } else if (info.canShowDiscreteTiles) {
    const layout = computeTileLayout(info.area);
    els.readoutTileBreakdown.textContent = layout.isPerfect
      ? dict.perfectTileSummary(layout.k, layout.n)
      : dict.remainderTileSummary(layout.k, layout.kSq, layout.remainder, layout.ghostCount, layout.k + 1);
    els.readoutOddSum.hidden = false;
    els.readoutOddSum.textContent = dict.oddSumLine(layout.oddLayers, layout.k);
  } else {
    els.readoutTileBreakdown.textContent = info.exact
      ? dict.largePerfectSummary(formatNumber(info.area, 4), info.decimalText)
      : dict.largeApproxSummary(formatNumber(info.area, 4), info.lowerInt, info.upperInt);
    els.readoutOddSum.hidden = info.lowerInt < 1;
    els.readoutOddSum.textContent = dict.oddSumLarge(info.lowerInt);
  }
}

function renderBabylonianUI() {
  const dict = T();
  const bab = state.babylonian;
  els.babAreaVal.textContent = formatNumber(bab.area, 4);
  els.babWidthVal.textContent = formatNumber(bab.a, 4);
  els.babHeightVal.textContent = formatNumber(bab.b, 4);
  els.babStepBtn.disabled = bab.area <= 0 || bab.converged;

  if (bab.converged && bab.area > 0) {
    els.babFormulaNote.textContent = dict.babConverged(bab.target.toFixed(4));
  } else if (bab.area > 0) {
    const nextA = (bab.a + bab.b) / 2;
    els.babFormulaNote.textContent = dict.babNote(
      formatNumber(bab.a, 3),
      formatNumber(bab.b, 3),
      formatNumber(nextA, 4),
      formatNumber(bab.error, 4),
    );
  } else {
    els.babFormulaNote.textContent = dict.zeroSummary;
  }

  els.babHistory.innerHTML = bab.history
    .slice(-5)
    .map((h) => {
      const [col1, col2, col3] = dict.babStepRow(
        h.step,
        formatNumber(h.a, 3),
        formatNumber(h.b, 3),
        formatNumber(h.error, 4),
      );
      return `<div class="history-item"><span>${col1}</span><span>${col2}</span><span>${col3}</span></div>`;
    })
    .join('');

  // Side probe slider bounds
  const maxS = Math.max(2, Math.ceil(Math.sqrt(Math.max(1, bab.area)) * 1.8));
  els.sideProbeSlider.min = '0.2';
  els.sideProbeSlider.max = String(maxS);
  els.sideProbeSlider.value = String(Math.min(maxS, Math.max(0.2, state.probeSide)).toFixed(2));
  els.probeSideVal.textContent = Number(els.sideProbeSlider.value).toFixed(2);

  const probe = evaluateSideProbe(bab.area, Number(els.sideProbeSlider.value));
  const sStr = probe.side.toFixed(2);
  const s2Str = probe.trialArea.toFixed(2);
  const aStr = formatNumber(bab.area, 2);
  if (probe.relation === 'lt') {
    els.probeReadout.textContent = dict.probeLt(sStr, s2Str, aStr);
  } else if (probe.relation === 'gt') {
    els.probeReadout.textContent = dict.probeGt(sStr, s2Str, aStr);
  } else {
    els.probeReadout.textContent = dict.probeEq(sStr, s2Str);
  }
}

function renderPythagoreanUI() {
  const dict = T();
  const geom = computePythagoreanSquare(state.pythP, state.pythQ);
  els.legPSlider.value = String(geom.p);
  els.legQSlider.value = String(geom.q);
  els.legPVal.textContent = String(geom.p);
  els.legQVal.textContent = String(geom.q);
  els.pythAreaVal.textContent = String(geom.area);
  els.pythSideVal.textContent = geom.exact
    ? `= ${geom.radical.text}`
    : `${geom.radical.text} ≈ ${geom.side.toFixed(4)}`;
  els.pythProofText.textContent = dict.pythProof(
    geom.p,
    geom.q,
    geom.frameArea,
    geom.fourTrianglesArea,
    geom.area,
    geom.radical.text,
  );
}

function renderChallengeUI() {
  const dict = T();
  const item = CHALLENGES[state.challengeIndex];
  const q = dict.challenges[state.challengeIndex];
  els.challengeProgress.textContent = `${state.challengeIndex + 1} / ${CHALLENGES.length}`;
  els.challengePrompt.textContent = q.prompt;

  els.challengeChoices.innerHTML = q.choices
    .map((label, idx) => `<button class="choice-btn" type="button" data-choice="${idx}">${label}</button>`)
    .join('');

  els.challengeFeedback.textContent = '';
  els.challengeFeedback.className = 'challenge-feedback';
  els.challengeNextBtn.hidden = true;
}

function renderModeVisibility() {
  els.modePills.querySelectorAll('.mode-pill').forEach((btn) => {
    const active = btn.dataset.mode === state.mode;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  els.tilesControls.hidden = state.mode !== 'tiles';
  els.babylonianControls.hidden = state.mode !== 'babylonian';
  els.pythagoreanControls.hidden = state.mode !== 'pythagorean';
  els.challengeControls.hidden = state.mode !== 'challenge';
}

function renderAllUI() {
  applyI18n();
  renderModeVisibility();
  renderPresets();
  updateHUD();
  renderTilesUI();
  renderBabylonianUI();
  renderPythagoreanUI();
  if (state.mode === 'challenge' && !state.challengeSolved) {
    renderChallengeUI();
  }
  if (demo.active) {
    renderDemoCard();
  }
}

/* ================= State Actions ================= */
function setArea(newArea, { resetBab = true } = {}) {
  state.area = newArea;
  state.probeSide = Math.sqrt(Math.max(0, newArea));
  state.probeActive = false;
  if (resetBab) {
    state.babylonian = createBabylonianState(newArea);
  }
  els.areaError.hidden = true;
  renderAllUI();
  syncActive3DScene(true);
}

function setMode(newMode) {
  state.mode = newMode;
  if (newMode === 'challenge') {
    const item = CHALLENGES[state.challengeIndex];
    state.area = item.area;
    state.babylonian = createBabylonianState(item.area);
    if (item.p && item.q) {
      state.pythP = item.p;
      state.pythQ = item.q;
    }
    state.challengeSolved = false;
    renderChallengeUI();
  } else if (newMode === 'babylonian') {
    if (state.area <= 0) state.area = 20;
    state.babylonian = createBabylonianState(state.area);
    state.probeSide = Math.sqrt(state.area);
    state.probeActive = false;
  }
  renderAllUI();
  syncActive3DScene(true);
  playTone(440, 0.07, 'sine', 0.045);
}

/* ================= Guided Demo (5 Steps) ================= */
function clearDemoTimers() {
  if (demo.timerId) {
    clearTimeout(demo.timerId);
    demo.timerId = null;
  }
  if (demo.subTimerId) {
    clearTimeout(demo.subTimerId);
    demo.subTimerId = null;
  }
}

function renderDemoCard() {
  const dict = T();
  const stepData = dict.demoSteps[demo.step];
  els.demoBadge.textContent = `${demo.step + 1} / ${dict.demoSteps.length}`;
  els.demoTitle.textContent = stepData.title;
  els.demoWhat.textContent = stepData.what;
  els.demoHow.textContent = stepData.how;

  els.demoProgress.querySelectorAll('.demo-seg').forEach((seg, idx) => {
    seg.classList.toggle('is-done', idx < demo.step);
    seg.classList.toggle('is-active', idx === demo.step);
  });

  els.demoPrevBtn.disabled = demo.step === 0;
  els.demoNextBtn.innerHTML = demo.step === dict.demoSteps.length - 1
    ? `<span>${dict.demoFinish}</span> ✓`
    : `<span>${dict.demoNext}</span> →`;
}

function applyDemoStep(stepIndex) {
  clearDemoTimers();
  demo.step = stepIndex;

  if (stepIndex === 0) {
    state.mode = 'tiles';
    state.oddLayersOn = false;
    state.area = 16;
    state.babylonian = createBabylonianState(16);
    animateCameraTo([0.2, 10.6, 11.2], [0.5, 0.15, 0.35]);
  } else if (stepIndex === 1) {
    state.mode = 'tiles';
    state.oddLayersOn = true;
    state.area = 20;
    state.babylonian = createBabylonianState(20);
    animateCameraTo([2.4, 10.2, 10.6], [0.5, 0.15, 0.35]);
  } else if (stepIndex === 2) {
    state.mode = 'babylonian';
    state.area = 20;
    state.probeActive = false;
    state.babylonian = createBabylonianState(20, 10);
    animateCameraTo([-1.6, 10.8, 11.2], [0.4, 0.15, 0.35]);
    // Trigger one live morph step after 1.6s so learners see the rectangle shrink into a square
    demo.subTimerId = setTimeout(() => {
      if (!demo.active || demo.step !== 2) return;
      state.babylonian = stepBabylonian(state.babylonian);
      renderBabylonianUI();
      updateHUD();
      rebuildBabylonianScene(false);
    }, 1600);
  } else if (stepIndex === 3) {
    state.mode = 'pythagorean';
    state.pythP = 2;
    state.pythQ = 1;
    animateCameraTo([0.8, 11.4, 9.8], [0.4, 0.15, 0.2]);
  } else if (stepIndex === 4) {
    state.mode = 'tiles';
    state.oddLayersOn = true;
    state.area = 72;
    state.babylonian = createBabylonianState(72);
    animateCameraTo([0.2, 11.2, 11.8], [0.55, 0.15, 0.35]);
  }

  renderAllUI();
  syncActive3DScene(true);
  renderDemoCard();

  if (demo.autoAdvance) {
    // Schedule auto-advance only after two rAF paints
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (!demo.active || !demo.autoAdvance || demo.step !== stepIndex) return;
        demo.timerId = setTimeout(() => {
          if (!demo.active || !demo.autoAdvance) return;
          if (demo.step < 4) {
            applyDemoStep(demo.step + 1);
          } else {
            stopDemo();
          }
        }, 7500);
      });
    });
  }
}

function startDemo() {
  if (demo.active) {
    stopDemo();
    return;
  }
  demo.savedState = {
    mode: state.mode,
    area: state.area,
    oddLayersOn: state.oddLayersOn,
    pythP: state.pythP,
    pythQ: state.pythQ,
    challengeIndex: state.challengeIndex,
    camPos: webglReady ? camera.position.toArray() : null,
    camLook: webglReady ? controls.target.toArray() : null,
  };
  demo.active = true;
  demo.autoAdvance = true;

  // Auto-close mobile drawer so 3D scene and demo card stay unobstructed
  els.sidePanel.classList.remove('is-open');
  els.panelToggleBtn.setAttribute('aria-expanded', 'false');

  els.demoCard.hidden = false;
  els.camHint.hidden = true;
  applyDemoStep(0);
  playTone(587.33, 0.1, 'sine', 0.05);
}

function stopDemo() {
  clearDemoTimers();
  demo.active = false;
  els.demoCard.hidden = true;
  els.camHint.hidden = false;

  if (demo.savedState) {
    state.mode = demo.savedState.mode;
    state.area = demo.savedState.area;
    state.oddLayersOn = demo.savedState.oddLayersOn;
    state.pythP = demo.savedState.pythP;
    state.pythQ = demo.savedState.pythQ;
    state.challengeIndex = demo.savedState.challengeIndex;
    state.babylonian = createBabylonianState(state.area);
    state.probeSide = Math.sqrt(Math.max(0, state.area));
    state.probeActive = false;
    if (demo.savedState.camPos && demo.savedState.camLook) {
      animateCameraTo(demo.savedState.camPos, demo.savedState.camLook);
    }
    demo.savedState = null;
  }
  renderAllUI();
  syncActive3DScene(true);
}

/* ================= Event Wiring ================= */
function bindEvents() {
  // Top bar
  els.demoBtn.addEventListener('click', startDemo);
  els.demoCloseBtn.addEventListener('click', stopDemo);
  els.demoPrevBtn.addEventListener('click', () => {
    demo.autoAdvance = false;
    if (demo.step > 0) applyDemoStep(demo.step - 1);
  });
  els.demoNextBtn.addEventListener('click', () => {
    demo.autoAdvance = false;
    if (demo.step < 4) {
      applyDemoStep(demo.step + 1);
    } else {
      stopDemo();
    }
  });

  els.panelToggleBtn.addEventListener('click', () => {
    const open = els.sidePanel.classList.toggle('is-open');
    els.panelToggleBtn.setAttribute('aria-expanded', String(open));
  });
  els.panelCloseBtn.addEventListener('click', () => {
    els.sidePanel.classList.remove('is-open');
    els.panelToggleBtn.setAttribute('aria-expanded', 'false');
  });

  els.soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    savePrefs({ sound: soundOn });
    applyI18n();
    if (soundOn) playTone(523.25, 0.08, 'sine', 0.05);
  });

  els.themeBtn.addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    if (window.cool?.preferences?.setTheme) {
      window.cool.preferences.setTheme(theme);
    }
    try { localStorage.setItem('kidslab.theme', theme); } catch { /* ignore */ }
    applyI18n();
    updateSceneTheme();
  });

  els.langBtn.addEventListener('click', () => {
    lang = lang === 'zh' ? 'en' : 'zh';
    if (window.cool?.preferences?.setLang) {
      window.cool.preferences.setLang(lang);
    }
    try { localStorage.setItem('kidslab.lang', lang); } catch { /* ignore */ }
    renderAllUI();
    syncActive3DScene(true);
  });

  // Mode tabs
  els.modePills.addEventListener('click', (e) => {
    const btn = e.target.closest('.mode-pill');
    if (!btn) return;
    if (demo.active) stopDemo();
    setMode(btn.dataset.mode);
  });

  // Tiles form & presets
  els.areaForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const parsed = parseAreaInput(els.areaInput.value);
    const dict = T();
    if (!parsed.ok) {
      const map = {
        empty: dict.errEmpty,
        negative: dict.errNegative,
        invalid: dict.errInvalid,
        tooLarge: dict.errTooLarge,
      };
      els.areaError.textContent = map[parsed.error] || dict.errInvalid;
      els.areaError.hidden = false;
      playTone(210, 0.12, 'sawtooth', 0.04);
      return;
    }
    setArea(parsed.value);
    playTone(523.25, 0.09, 'triangle', 0.05);
  });

  els.presetRow.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-area]');
    if (!btn) return;
    setArea(Number(btn.dataset.area));
    playTone(493.88, 0.08, 'triangle', 0.05);
  });

  els.oddLayersBtn.addEventListener('click', () => {
    state.oddLayersOn = !state.oddLayersOn;
    renderTilesUI();
    syncActive3DScene(true);
    playTone(state.oddLayersOn ? 587.33 : 392, 0.08, 'sine', 0.045);
  });

  els.resetCamBtn.addEventListener('click', () => {
    animateCameraTo([0.2, 11.0, 11.8], [0.65, 0.15, 0.35]);
  });

  // Babylonian controls
  els.babPresetRow.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-bab-area]');
    if (!btn) return;
    setArea(Number(btn.dataset.babArea));
    playTone(466.16, 0.08, 'triangle', 0.05);
  });

  els.babStepBtn.addEventListener('click', () => {
    state.babylonian = stepBabylonian(state.babylonian);
    renderBabylonianUI();
    updateHUD();
    rebuildBabylonianScene(false);
    playTone(523.25 + state.babylonian.step * 45, 0.1, 'sine', 0.055);
  });

  els.babResetBtn.addEventListener('click', () => {
    state.babylonian = createBabylonianState(state.area);
    state.probeActive = false;
    renderBabylonianUI();
    updateHUD();
    rebuildBabylonianScene(true);
    playTone(349.23, 0.08, 'sine', 0.045);
  });

  els.sideProbeSlider.addEventListener('input', () => {
    state.probeSide = Number(els.sideProbeSlider.value);
    state.probeActive = true;
    renderBabylonianUI();
    rebuildBabylonianScene(true);
  });

  // Pythagorean controls
  els.pythPresetRow.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-pyth]');
    if (!btn) return;
    const [p, q] = btn.dataset.pyth.split(',').map(Number);
    state.pythP = p;
    state.pythQ = q;
    renderAllUI();
    rebuildPythagoreanScene();
    playTone(523.25, 0.08, 'triangle', 0.05);
  });

  const onLegChange = () => {
    state.pythP = Number(els.legPSlider.value);
    state.pythQ = Number(els.legQSlider.value);
    renderAllUI();
    rebuildPythagoreanScene();
  };
  els.legPSlider.addEventListener('input', onLegChange);
  els.legQSlider.addEventListener('input', onLegChange);

  // Challenge choices
  els.challengeChoices.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-choice]');
    if (!btn || state.challengeSolved) return;
    const picked = Number(btn.dataset.choice);
    const item = CHALLENGES[state.challengeIndex];
    const dict = T();

    if (picked === item.answer) {
      btn.classList.add('is-correct');
      state.challengeSolved = true;
      playSuccessChime();
      const isLast = state.challengeIndex === CHALLENGES.length - 1;
      els.challengeFeedback.textContent = isLast ? dict.completedMsg : dict.correctMsg;
      els.challengeFeedback.className = 'challenge-feedback is-ok';
      els.challengeNextBtn.textContent = isLast ? dict.restartPlans : dict.nextPlan;
      els.challengeNextBtn.hidden = false;
    } else {
      btn.classList.add('is-wrong');
      els.challengeFeedback.textContent = dict.wrongMsg;
      els.challengeFeedback.className = 'challenge-feedback is-err';
      playTone(220, 0.12, 'sawtooth', 0.045);
    }
  });

  els.challengeNextBtn.addEventListener('click', () => {
    state.challengeIndex = (state.challengeIndex + 1) % CHALLENGES.length;
    state.challengeSolved = false;
    const item = CHALLENGES[state.challengeIndex];
    state.area = item.area;
    state.babylonian = createBabylonianState(item.area);
    if (item.p && item.q) {
      state.pythP = item.p;
      state.pythQ = item.q;
    }
    renderAllUI();
    renderChallengeUI();
    syncActive3DScene(true);
    playTone(587.33, 0.08, 'sine', 0.05);
  });
}

/* ================= Boot ================= */
document.documentElement.dataset.theme = theme;
bindEvents();
renderAllUI();
initThree();
