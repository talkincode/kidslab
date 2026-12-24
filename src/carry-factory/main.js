import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import {
  ORDERS,
  PLACE_VALUES,
  canCarry,
  canBorrow,
  evaluateValue,
  createOrderState,
  createProblemState,
  createSandboxState,
  loadSecondOperand,
  applyCarry,
  applyBorrow,
  adjustSandboxPlace,
  inspectOrShip,
  getNextRecommendedAction,
  getVerticalEquation,
} from './model.mjs';

// ── i18n Dictionary ───────────────────────────────────────────────
const I18N = {
  zh: {
    pageTitle: '⚙️ 进位工厂 · KidsLab',
    back: '返回平台',
    title: '进位工厂',
    demoStart: '完整演示',
    demoStop: '退出演示',
    controls: '控制台',
    nogl: '当前环境不支持 WebGL 3D 渲染，仍可通过右侧控制台完成进位打包、借位拆解与竖式联动。',
    hudValue: '车间总值',
    hudOrder: '当前算式',
    hudStatus: '工位状态',
    tabOrders: '📦 闯关订单',
    tabSandbox: '🔧 自由工坊',
    sbFree: '自由拨块',
    sbCustom: '自定义竖式',
    numA: '数字 A',
    numB: '数字 B',
    startCustom: '投入生产线',
    verticalTitle: '竖式算式联动',
    stationsTitle: '四条数位流水线',
    stationsSub: '满十进一 · 退一当十',
    reset: '重置',
    places: ['千位', '百位', '十位', '个位'],
    placesShort: ['千', '百', '十', '个'],
    packBtn: '压 10→1',
    splitBtn: '拆 1→10',
    needPrefix: '需 -',
    statusReady: '等待装料',
    statusOverflow: (p) => p + '满 10 报警!',
    statusShort: (p) => p + '不够减!',
    statusReadyInspect: '可验收出厂',
    statusReadyShip: '可发货扣减',
    statusDone: '验收通过 ✓',
    statusFree: '自由拼搭中',
    verticalAlign: '数位对齐',
    verticalCarry: '满十进一中',
    verticalBorrow: '退一当十中',
    verticalDone: '运算完成 ✓',
    orderStories: [
      '把 47 和 38 两批积木合在一起，个位满 10 就要压成 1 根十位长条！',
      '68 + 57：个位满 10 进位后，十位也满了 10，试试连续进位！',
      '286 + 175：三位数大订单，观察个位、十位如何依次向高位打包升级。',
      '999 + 1：神奇的连环进位！只要加上 1 颗小方块，就会一路冲上千位！',
      '83 − 47：个位只有 3 颗却要发 7 颗，从十位拆 1 根长条变出 10 颗！',
      '302 − 178：跨零借位挑战！十位是 0，先从百位拆 1 块平板到十位，再拆到个位！',
    ],
    btnLoadAdd: '装载第二批积木 (+)',
    btnLoadSub: '挂出扣减需求 (−)',
    btnInspect: '验收出厂 ✓',
    btnShip: '发货扣减 ✓',
    btnNextOrder: '下一张订单 →',
    btnReplayOrders: '重新挑战订单 ↻',
    btnAutoPack: '一键打包溢出位',
    btnNormalized: '数位已规整 (0–9)',
    fbReadyAdd: (a, b) => '第一批 ' + a + ' 已就位。点击下方按钮将 +' + b + ' 送上流水线！',
    fbReadySub: (a, b) => '库存 ' + a + ' 已就位。点击下方按钮挂出 −' + b + ' 的发货需求！',
    fbNeedCarry: (p) => '⚠️ ' + p + '已满 10！点击「压 10→1」或直接点 3D 发光拱门打包升级。',
    fbNeedBorrow: (src, dst) => '⚠️ ' + dst + '不够减！点击' + src + '的「拆 1→10」或点 3D 发光工位借位拆解。',
    fbCanInspect: '✨ 每个数位都在 0–9 之间了！点击「验收出厂」核对结果。',
    fbCanShip: '✨ 每条流水线库存充足！点击「发货扣减」发出订单。',
    fbEarlyAdd: (p) => '还不能验收：' + p + '仍满 10，请先把它打包进位！',
    fbEarlySub: (p) => '还不能发货：' + p + '库存不足，请先从高位拆 1 换 10！',
    fbDoneAdd: (a, b, ans) => '🎉 验收通过！' + a + ' + ' + b + ' = ' + ans + '，满十进一完美达成！',
    fbDoneSub: (a, b, ans) => '🎉 发货完成！' + a + ' − ' + b + ' = ' + ans + '，退一当十精准无误！',
    fbFree: (val) => '自由工坊：当前总值 ' + val + '。随时增减积木，满 10 可打包，有块可拆解。',
    demoWhat: '这是什么',
    demoHow: '怎么玩',
    demoPrev: '← 上一步',
    demoNext: '下一步 →',
    demoDone: '完成演示 ✓',
    demoSteps: [
      {
        title: '认识十进制积木车间',
        what: '四条流水线从右到左代表个位(1)、十位(10)、百位(100)和千位(1000)。10 颗金方块 = 1 根绿长条，10 根长条 = 1 块蓝平板，10 块平板 = 1 座紫立方。',
        how: '拖拽画面可 360° 旋转观察积木刻度，滚轮缩放，顶部 LED 屏实时显示每位数量与总值。',
      },
      {
        title: '满十进一：机械拱门打包',
        what: '做 47 + 38 时，个位凑到 15 颗，超过 9 会触发金色警示灯。把 10 颗方块压成 1 根十位长条送入左边工位，总值仍是 85。',
        how: '看到警示灯亮起时，点击右侧「压 10→1」或直接点击 3D 发光拱门，观察 10 合 1 的物理打包动效。',
      },
      {
        title: '神奇的连环进位：999 + 1',
        what: '999 加上 1 颗小方块后，个位满 10 推高十位，十位满 10 推高百位，百位满 10 最终压出 1 座千位紫立方，变成 1000！',
        how: '在订单 4 中亲手触发三次连续进位，直观感受“满十进一”在所有数位上完全统一。',
      },
      {
        title: '退一当十：借位拆解',
        what: '做 83 − 47 时，个位只有 3 颗却需要 7 颗。把十位的 1 根绿长条拆成 10 颗金方块落入个位，个位立刻变成 13 颗就够减了！',
        how: '遇到不够减时，点击高一位的「拆 1→10」（或直接点 3D 青色发光工位），再点「发货扣减」。',
      },
      {
        title: '竖式联动与自由工坊',
        what: '右侧竖式卡片会同步标出每一次进位 (+1) 与借位 (−1)，帮你把 3D 积木变化直接对应到纸面竖式计算。',
        how: '关闭演示后可继续闯关 6 张订单，或切换到「自由工坊」自己拨块、自定义任意三位数加减题！',
      },
    ],
  },
  en: {
    pageTitle: '⚙️ Carry-Over Factory · KidsLab',
    back: 'Platform',
    title: 'Carry-Over Factory',
    demoStart: 'Guided Demo',
    demoStop: 'Exit Demo',
    controls: 'Controls',
    nogl: 'WebGL 3D is unavailable here, but you can still carry, borrow, and solve column math in the side panel.',
    hudValue: 'Total Value',
    hudOrder: 'Equation',
    hudStatus: 'Line Status',
    tabOrders: '📦 Orders',
    tabSandbox: '🔧 Sandbox',
    sbFree: 'Free Blocks',
    sbCustom: 'Custom Math',
    numA: 'Number A',
    numB: 'Number B',
    startCustom: 'Run on Line',
    verticalTitle: 'Column Arithmetic Sync',
    stationsTitle: 'Place-Value Lines',
    stationsSub: 'Pack 10→1 · Split 1→10',
    reset: 'Reset',
    places: ['Thousands', 'Hundreds', 'Tens', 'Ones'],
    placesShort: ['1000', '100', '10', '1'],
    packBtn: 'Pack 10→1',
    splitBtn: 'Split 1→10',
    needPrefix: 'Need -',
    statusReady: 'Ready to Load',
    statusOverflow: (p) => p + ' ≥ 10 Alert!',
    statusShort: (p) => p + ' Short!',
    statusReadyInspect: 'Ready to Approve',
    statusReadyShip: 'Ready to Ship',
    statusDone: 'Approved ✓',
    statusFree: 'Free Building',
    verticalAlign: 'Aligned',
    verticalCarry: 'Carrying 10→1',
    verticalBorrow: 'Borrowing 1→10',
    verticalDone: 'Solved ✓',
    orderStories: [
      'Combine 47 and 38. When Ones hits 10+, pack 10 gold cubes into 1 green ten-rod!',
      '68 + 57: Carrying from Ones pushes Tens past 10 too—try a double carry!',
      '286 + 175: A three-digit factory order. Pack each overflowing line from right to left.',
      '999 + 1: Chain-carry magic! Adding just 1 cube cascades all the way to 1,000!',
      '83 − 47: Ones has 3 but needs 7. Split 1 green ten-rod into 10 gold ones-cubes!',
      '302 − 178: Borrow across zero! Tens is 0, so split 1 hundred-flat first, then split 1 ten-rod.',
    ],
    btnLoadAdd: 'Load Second Batch (+)',
    btnLoadSub: 'Hang Demand Tags (−)',
    btnInspect: 'Approve Order ✓',
    btnShip: 'Ship Order ✓',
    btnNextOrder: 'Next Order →',
    btnReplayOrders: 'Replay Orders ↻',
    btnAutoPack: 'Pack Overflow Line',
    btnNormalized: 'All Places 0–9',
    fbReadyAdd: (a, b) => 'Batch ' + a + ' is loaded. Press below to add +' + b + ' onto the belts!',
    fbReadySub: (a, b) => 'Stock ' + a + ' is ready. Press below to hang −' + b + ' demand tags!',
    fbNeedCarry: (p) => '⚠️ ' + p + ' has 10+! Click "Pack 10→1" or tap the glowing 3D arch to carry.',
    fbNeedBorrow: (src, dst) => '⚠️ ' + dst + ' is short! Split 1 from ' + src + ' ("Split 1→10") or tap its glowing 3D bay.',
    fbCanInspect: '✨ Every place is 0–9! Press "Approve Order" to finish.',
    fbCanShip: '✨ Every line meets demand! Press "Ship Order" to subtract.',
    fbEarlyAdd: (p) => 'Not yet: ' + p + ' still has 10 or more. Pack it first!',
    fbEarlySub: (p) => 'Not yet: ' + p + ' is short. Borrow from a higher place first!',
    fbDoneAdd: (a, b, ans) => '🎉 Approved! ' + a + ' + ' + b + ' = ' + ans + '. Place-value carrying mastered!',
    fbDoneSub: (a, b, ans) => '🎉 Shipped! ' + a + ' − ' + b + ' = ' + ans + '. Borrowing nailed!',
    fbFree: (val) => 'Sandbox total: ' + val + '. Add/remove blocks, pack any 10→1, or split 1→10 anytime.',
    demoWhat: 'What is this',
    demoHow: 'How to play',
    demoPrev: '← Prev',
    demoNext: 'Next →',
    demoDone: 'Finish ✓',
    demoSteps: [
      {
        title: 'Meet the Base-10 Workshop',
        what: 'Four stations represent Ones (1), Tens (10), Hundreds (100), and Thousands (1000). 10 gold cubes = 1 green rod, 10 rods = 1 blue flat, 10 flats = 1 purple mega-cube.',
        how: 'Drag to orbit 360° and scroll to zoom. Overhead LED displays show live counts for every place.',
      },
      {
        title: 'Carry 10 → 1 at the Brass Arch',
        what: 'In 47 + 38, Ones reaches 15 and triggers the amber beacon. Pressing 10 ones into 1 ten keeps the total at 85 while normalizing the digits.',
        how: 'Whenever a beacon flashes amber, click "Pack 10→1" or tap the glowing 3D arch directly.',
      },
      {
        title: 'Chain Carry Magic: 999 + 1',
        what: 'Adding 1 cube to 999 overflows Ones → Tens → Hundreds, culminating in a single royal purple Thousands cube: 1,000!',
        how: 'Try Order 4 to trigger three consecutive carries and see the same base-10 rule work everywhere.',
      },
      {
        title: 'Borrow 1 → 10 by Splitting',
        what: 'In 83 − 47, Ones only has 3 cubes but needs 7. Splitting 1 green ten-rod drops 10 gold cubes into Ones so 13 − 7 works cleanly.',
        how: 'Click "Split 1→10" on a higher bay (or tap its glowing cyan 3D bay), then press "Ship Order".',
      },
      {
        title: 'Live Column Math & Free Sandbox',
        what: 'The column equation card mirrors every carry (+1) and borrow (−1) so 3D blocks connect directly to paper arithmetic.',
        how: 'Close the demo to beat all 6 orders, or switch to Sandbox to build custom numbers and equations!',
      },
    ],
  },
};

// ── Preferences & State ───────────────────────────────────────────
let lang = 'zh';
let theme = 'light';
let soundOn = true;
let completedOrders = new Set();
let sandboxSub = 'free';
let customOp = 'add';
let state = createOrderState(0);

try {
  lang = localStorage.getItem('kidslab.lang') === 'en' ? 'en' : 'zh';
  theme = localStorage.getItem('kidslab.theme') === 'dark' ? 'dark' : 'light';
} catch { /* ignore */ }

function T() {
  return I18N[lang];
}

function persistLang(next) {
  lang = next;
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  if (window.cool?.preferences?.setLang) {
    window.cool.preferences.setLang(lang);
  } else {
    try { localStorage.setItem('kidslab.lang', lang); } catch { /* ignore */ }
  }
}

function persistTheme(next) {
  theme = next;
  document.documentElement.dataset.theme = theme;
  if (window.cool?.preferences?.setTheme) {
    window.cool.preferences.setTheme(theme);
  } else {
    try { localStorage.setItem('kidslab.theme', theme); } catch { /* ignore */ }
  }
}

// ── Web Audio Workshop SFX ────────────────────────────────────────
let audioCtx = null;
function playTone(freq, dur = 0.14, type = 'triangle', gainVal = 0.12, delay = 0) {
  if (!soundOn) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  } catch { /* ignore */ }
}

const sfx = {
  load() {
    playTone(330, 0.09, 'triangle', 0.1, 0);
    playTone(440, 0.11, 'triangle', 0.1, 0.06);
  },
  carry() {
    playTone(392, 0.12, 'triangle', 0.12, 0);
    playTone(523.25, 0.14, 'triangle', 0.13, 0.07);
    playTone(659.25, 0.22, 'sine', 0.13, 0.15);
  },
  borrow() {
    playTone(659.25, 0.1, 'triangle', 0.11, 0);
    playTone(493.88, 0.12, 'triangle', 0.11, 0.07);
    playTone(392, 0.18, 'sine', 0.11, 0.14);
  },
  approve() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playTone(f, 0.24, 'triangle', 0.12, i * 0.08));
  },
  warn() {
    playTone(220, 0.14, 'sawtooth', 0.07, 0);
    playTone(185, 0.16, 'sawtooth', 0.07, 0.1);
  },
  click() {
    playTone(480, 0.05, 'sine', 0.06, 0);
  },
};

// ── DOM References ────────────────────────────────────────────────
const $ = (id) => document.getElementById(id);
const els = {
  scene: $('scene'),
  nogl: $('nogl'),
  demoBtn: $('demoBtn'),
  soundBtn: $('soundBtn'),
  themeBtn: $('themeBtn'),
  langBtn: $('langBtn'),
  panelToggleBtn: $('panelToggleBtn'),
  sidePanel: $('sidePanel'),
  hudValue: $('hudValue'),
  hudEquation: $('hudEquation'),
  hudStatus: $('hudStatus'),
  tabOrders: $('tabOrders'),
  tabSandbox: $('tabSandbox'),
  ordersSection: $('ordersSection'),
  sandboxSection: $('sandboxSection'),
  orderPills: $('orderPills'),
  orderBadge: $('orderBadge'),
  orderStory: $('orderStory'),
  sbFreeBtn: $('sbFreeBtn'),
  sbCustomBtn: $('sbCustomBtn'),
  sbFreeControls: $('sbFreeControls'),
  sbCustomControls: $('sbCustomControls'),
  customA: $('customA'),
  customB: $('customB'),
  customOpBtn: $('customOpBtn'),
  customStartBtn: $('customStartBtn'),
  verticalHint: $('verticalHint'),
  verticalEq: $('verticalEq'),
  stationRows: $('stationRows'),
  feedbackBox: $('feedbackBox'),
  primaryBtn: $('primaryBtn'),
  resetBtn: $('resetBtn'),
  demoCard: $('demoCard'),
  demoBadge: $('demoBadge'),
  demoDots: $('demoDots'),
  demoTitle: $('demoTitle'),
  demoWhatText: $('demoWhatText'),
  demoHowText: $('demoHowText'),
  demoPrevBtn: $('demoPrevBtn'),
  demoNextBtn: $('demoNextBtn'),
  demoCloseBtn: $('demoCloseBtn'),
};

// ── Three.js 3D Decimal Workshop Scene ────────────────────────────
const BAY_X = [-5.1, -1.7, 1.7, 5.1];
const PLACE_HEX = [0x8b5cf6, 0x3b82f6, 0x10b981, 0xf59e0b];
const PLACE_CSS = ['var(--c-thousands)', 'var(--c-hundreds)', 'var(--c-tens)', 'var(--c-ones)'];

let renderer = null;
let scene = null;
let camera = null;
let controls = null;
let isSoftwareWebGL = false;
let webglReady = false;

let ambientLight = null;
let hemiLight = null;
let keyLight = null;
let rimLight = null;
let workshopFloor = null;
let conveyorTex = null;

const bayGroups = [null, null, null, null];
const bayHitTargets = [];
const archHitTargets = [];
const archGears = [];
const archBeacons = [];
const ledDisplays = [];

let blockGeos = null;
let blockMats = null;
let activeAnimations = [];
let particles = [];
let particleGeo = null;
let cameraTween = null;

let rafId = 0;
let lastFrameTime = 0;
let needsRender = true;
let controlsMoving = false;
let idleFrames = 0;

function makeGridTexture(baseColor, lineColor, cols, rows, label = '') {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, 'rgba(255,255,255,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0.14)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = lineColor;
  ctx.lineWidth = Math.max(2, Math.round((size / Math.max(cols, rows)) * 0.12));
  for (let i = 0; i <= cols; i++) {
    const x = (i / cols) * size;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size);
    ctx.stroke();
  }
  for (let j = 0; j <= rows; j++) {
    const y = (j / rows) * size;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.42)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, size - 6, size - 6);

  if (label) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 96px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, size / 2, size / 2 + 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeWoodTexture(lightHex, darkHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = lightHex;
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = darkHex;
  for (let y = 0; y < 256; y += 6) {
    ctx.globalAlpha = 0.08 + ((y * 17) % 10) * 0.015;
    ctx.lineWidth = 2 + (y % 3);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(160, y + ((y % 7) - 3) * 2, 340, y - ((y % 5) - 2) * 2, 512, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

function makeConveyorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#252b34';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#3b4554';
  ctx.lineWidth = 10;
  for (let x = -64; x < 320; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 12);
    ctx.lineTo(x + 24, 64);
    ctx.lineTo(x, 116);
    ctx.stroke();
  }
  ctx.fillStyle = '#d49a38';
  ctx.fillRect(0, 0, 256, 6);
  ctx.fillRect(0, 122, 256, 6);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 1);
  return tex;
}

function createGearMesh(radius, teeth, thickness, mat) {
  const shape = new THREE.Shape();
  const outer = radius + 0.08;
  const inner = radius - 0.02;
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.28;
    const a2 = a0 + step * 0.5;
    const a3 = a0 + step * 0.78;
    if (i === 0) shape.moveTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
    else shape.lineTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
    shape.lineTo(Math.cos(a1) * outer, Math.sin(a1) * outer);
    shape.lineTo(Math.cos(a2) * outer, Math.sin(a2) * outer);
    shape.lineTo(Math.cos(a3) * inner, Math.sin(a3) * inner);
  }
  shape.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, radius * 0.32, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 1 });
  geo.center();
  return new THREE.Mesh(geo, mat);
}

function getDefaultCameraPose() {
  const isMobile = window.innerWidth <= 900;
  if (isMobile) {
    return {
      pos: new THREE.Vector3(0, 8.6, 15.6),
      target: new THREE.Vector3(0, 1.0, 0.2),
    };
  }
  return {
    pos: new THREE.Vector3(2.0, 7.6, 14.2),
    target: new THREE.Vector3(2.25, 1.1, -0.2),
  };
}

function setCameraTarget(pos, target, duration = 0.75) {
  if (!camera || !controls) return;
  if (duration <= 0) {
    camera.position.copy(pos);
    controls.target.copy(target);
    controls.update();
    cameraTween = null;
    markDirty();
    return;
  }
  cameraTween = {
    startPos: camera.position.clone(),
    endPos: pos.clone(),
    startTarget: controls.target.clone(),
    endTarget: target.clone(),
    elapsed: 0,
    duration,
  };
  markDirty();
}

function markDirty() {
  needsRender = true;
  idleFrames = 0;
}

function applySceneTheme() {
  if (!scene) return;
  const isDark = theme === 'dark';
  scene.background = new THREE.Color(isDark ? 0x111724 : 0xefe5d6);
  scene.fog = new THREE.Fog(isDark ? 0x111724 : 0xefe5d6, 20, 44);
  if (hemiLight) {
    hemiLight.color.setHex(isDark ? 0x9bb8e8 : 0xfff8ee);
    hemiLight.groundColor.setHex(isDark ? 0x261d17 : 0xc7a882);
    hemiLight.intensity = isDark ? 0.95 : 1.15;
  }
  if (keyLight) {
    keyLight.color.setHex(isDark ? 0xffdfa8 : 0xfff5e4);
    keyLight.intensity = isDark ? 1.55 : 1.45;
  }
  if (rimLight) {
    rimLight.color.setHex(isDark ? 0x5ea3ff : 0xffd28e);
    rimLight.intensity = isDark ? 0.8 : 0.6;
  }
  if (workshopFloor) {
    workshopFloor.material.color.setHex(isDark ? 0x182030 : 0xe3d5c0);
  }
  updateLedDisplays(true);
  markDirty();
}

function initThree() {
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch {
    els.nogl.hidden = false;
    return;
  }

  const gl = renderer.getContext();
  let rendererStr = '';
  try {
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    rendererStr = String(
      (dbg && gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) ||
      gl.getParameter(gl.RENDERER) ||
      '',
    );
  } catch { /* ignore */ }
  isSoftwareWebGL = /swiftshader|llvmpipe|software|mesa offscreen/i.test(rendererStr);

  renderer.setPixelRatio(isSoftwareWebGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = false;
  els.scene.appendChild(renderer.domElement);

  scene = new THREE.Scene();

  if (!isSoftwareWebGL) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch { /* ignore */ }
  }

  camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 80);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.maxPolarAngle = Math.PI * 0.46;
  controls.minPolarAngle = 0.25;
  controls.minDistance = 6.5;
  controls.maxDistance = 24;
  controls.addEventListener('start', () => {
    controlsMoving = true;
    cameraTween = null;
    markDirty();
  });
  controls.addEventListener('end', () => {
    controlsMoving = false;
  });
  controls.addEventListener('change', () => {
    markDirty();
  });

  const pose = getDefaultCameraPose();
  camera.position.copy(pose.pos);
  controls.target.copy(pose.target);
  controls.update();

  ambientLight = new THREE.AmbientLight(0xffffff, 0.35);
  scene.add(ambientLight);
  hemiLight = new THREE.HemisphereLight(0xfff8ee, 0xc7a882, 1.15);
  scene.add(hemiLight);
  keyLight = new THREE.DirectionalLight(0xfff5e4, 1.45);
  keyLight.position.set(7, 13, 9);
  scene.add(keyLight);
  rimLight = new THREE.DirectionalLight(0xffd28e, 0.6);
  rimLight.position.set(-9, 6, -7);
  scene.add(rimLight);

  buildWorkshopGeometry();
  applySceneTheme();
  setupRaycasting();
  webglReady = true;
  syncBlocks3D();
  updateLedDisplays(true);
  startLoop();
}

function buildWorkshopGeometry() {
  const oakTex = makeWoodTexture('#c79b68', '#7d5329');
  const walnutTex = makeWoodTexture('#6b4423', '#3b2210');
  conveyorTex = makeConveyorTexture();

  const oakMat = new THREE.MeshStandardMaterial({ map: oakTex, roughness: 0.65, metalness: 0.05 });
  const walnutMat = new THREE.MeshStandardMaterial({ map: walnutTex, roughness: 0.6, metalness: 0.08 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.28, metalness: 0.78 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x2a323e, roughness: 0.45, metalness: 0.65 });
  const beltMat = new THREE.MeshStandardMaterial({ map: conveyorTex, roughness: 0.8, metalness: 0.1 });

  workshopFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(56, 56),
    new THREE.MeshStandardMaterial({ color: 0xe3d5c0, roughness: 0.92, metalness: 0 }),
  );
  workshopFloor.rotation.x = -Math.PI / 2;
  workshopFloor.position.y = -2.25;
  scene.add(workshopFloor);

  const tableShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(16.6, 6.8),
    new THREE.MeshBasicMaterial({ color: 0x1a120a, transparent: true, opacity: 0.16, depthWrite: false }),
  );
  tableShadow.rotation.x = -Math.PI / 2;
  tableShadow.position.set(0, -2.23, 0.1);
  scene.add(tableShadow);

  const bench = new THREE.Mesh(new RoundedBoxGeometry(15.2, 0.56, 5.4, 3, 0.08), oakMat);
  bench.position.set(0, -0.28, 0.1);
  scene.add(bench);

  const apron = new THREE.Mesh(new RoundedBoxGeometry(14.8, 0.42, 5.0, 2, 0.04), walnutMat);
  apron.position.set(0, -0.72, 0.1);
  scene.add(apron);

  const frontRail = new THREE.Mesh(new RoundedBoxGeometry(15.32, 0.12, 0.12, 2, 0.03), brassMat);
  frontRail.position.set(0, -0.02, 2.8);
  scene.add(frontRail);
  const backRail = frontRail.clone();
  backRail.position.z = -2.6;
  scene.add(backRail);

  const legPositions = [[-6.8, -1.5, 2.1], [6.8, -1.5, 2.1], [-6.8, -1.5, -1.9], [6.8, -1.5, -1.9]];
  for (const [lx, ly, lz] of legPositions) {
    const leg = new THREE.Mesh(new RoundedBoxGeometry(0.46, 1.5, 0.46, 2, 0.04), walnutMat);
    leg.position.set(lx, ly, lz);
    scene.add(leg);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.14, 16), brassMat);
    foot.position.set(lx, -2.18, lz);
    scene.add(foot);
  }

  const beltHousing = new THREE.Mesh(new RoundedBoxGeometry(14.4, 0.18, 0.92, 2, 0.04), darkMetalMat);
  beltHousing.position.set(0, 0.06, 2.02);
  scene.add(beltHousing);
  const beltSurface = new THREE.Mesh(new THREE.BoxGeometry(14.1, 0.04, 0.72), beltMat);
  beltSurface.position.set(0, 0.16, 2.02);
  scene.add(beltSurface);

  for (const rx of [-7.1, 7.1]) {
    const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.84, 14), brassMat);
    roller.rotation.x = Math.PI / 2;
    roller.position.set(rx, 0.09, 2.02);
    scene.add(roller);
  }

  const backboard = new THREE.Mesh(new RoundedBoxGeometry(14.8, 2.75, 0.24, 2, 0.05), walnutMat);
  backboard.position.set(0, 1.45, -2.42);
  scene.add(backboard);
  const topBrassBar = new THREE.Mesh(new RoundedBoxGeometry(14.96, 0.16, 0.34, 2, 0.04), brassMat);
  topBrassBar.position.set(0, 2.86, -2.42);
  scene.add(topBrassBar);

  for (let i = 0; i < 4; i++) {
    const bx = BAY_X[i];

    const plateMat = new THREE.MeshStandardMaterial({
      color: PLACE_HEX[i],
      roughness: 0.45,
      metalness: 0.18,
    });
    const bayBorder = new THREE.Mesh(new RoundedBoxGeometry(3.08, 0.1, 3.32, 2, 0.03), darkMetalMat);
    bayBorder.position.set(bx, 0.05, -0.22);
    scene.add(bayBorder);

    const bayPad = new THREE.Mesh(new RoundedBoxGeometry(2.84, 0.08, 3.06, 2, 0.02), plateMat);
    bayPad.position.set(bx, 0.08, -0.22);
    bayPad.userData = { bayIndex: i };
    scene.add(bayPad);
    bayHitTargets.push(bayPad);

    const innerMat = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 2.8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.14 }),
    );
    innerMat.rotation.x = -Math.PI / 2;
    innerMat.position.set(bx, 0.125, -0.22);
    scene.add(innerMat);

    const grp = new THREE.Group();
    grp.position.set(bx, 0.12, -0.22);
    scene.add(grp);
    bayGroups[i] = grp;

    const ledCanvas = document.createElement('canvas');
    ledCanvas.width = 320;
    ledCanvas.height = 192;
    const ledCtx = ledCanvas.getContext('2d');
    const ledTex = new THREE.CanvasTexture(ledCanvas);
    ledTex.colorSpace = THREE.SRGBColorSpace;
    const ledFrame = new THREE.Mesh(new RoundedBoxGeometry(2.9, 1.56, 0.18, 2, 0.04), darkMetalMat);
    ledFrame.position.set(bx, 1.98, -2.26);
    scene.add(ledFrame);
    const ledScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(2.66, 1.36),
      new THREE.MeshBasicMaterial({ map: ledTex }),
    );
    ledScreen.position.set(bx, 1.98, -2.16);
    scene.add(ledScreen);
    ledDisplays.push({ canvas: ledCanvas, ctx: ledCtx, tex: ledTex, lastKey: '' });
  }

  for (let i = 0; i < 3; i++) {
    const ax = (BAY_X[i] + BAY_X[i + 1]) / 2;
    const archGroup = new THREE.Group();
    archGroup.position.set(ax, 0, -0.22);

    const divider = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.22, 3.3, 2, 0.03), brassMat);
    divider.position.set(0, 0.12, 0);
    archGroup.add(divider);

    for (const pz of [-1.25, 1.25]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 2.35, 14), brassMat);
      pillar.position.set(0, 1.22, pz);
      archGroup.add(pillar);
    }

    const bridge = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.28, 2.8, 2, 0.05), darkMetalMat);
    bridge.position.set(0, 2.42, 0);
    bridge.userData = { archIndex: i };
    archGroup.add(bridge);
    archHitTargets.push(bridge);

    const railCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(1.15, 1.78, 0),
      new THREE.Vector3(0, 2.72, 0),
      new THREE.Vector3(-1.15, 1.78, 0),
    );
    const railMesh = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 20, 0.055, 8, false), brassMat);
    archGroup.add(railMesh);

    const gearA = createGearMesh(0.28, 10, 0.08, brassMat);
    gearA.position.set(0, 2.42, 1.44);
    archGroup.add(gearA);
    archGears.push({ mesh: gearA, speed: 1.1 * (i % 2 === 0 ? 1 : -1) });

    const gearB = createGearMesh(0.19, 8, 0.07, brassMat);
    gearB.position.set(0.34, 2.15, 1.44);
    archGroup.add(gearB);
    archGears.push({ mesh: gearB, speed: -1.6 * (i % 2 === 0 ? 1 : -1) });

    const beaconBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.14, 16), darkMetalMat);
    beaconBase.position.set(0, 2.62, 0);
    archGroup.add(beaconBase);

    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0x6b7280,
      emissive: 0x000000,
      emissiveIntensity: 0.1,
      roughness: 0.2,
      metalness: 0.1,
    });
    const beaconDome = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), beaconMat);
    beaconDome.position.set(0, 2.78, 0);
    beaconDome.userData = { archIndex: i };
    archGroup.add(beaconDome);
    archHitTargets.push(beaconDome);
    archBeacons.push({ dome: beaconDome, mat: beaconMat, mode: 'off' });

    scene.add(archGroup);
  }

  const tex1000 = makeGridTexture('#8b5cf6', 'rgba(40,18,78,0.48)', 10, 10);
  const tex100 = makeGridTexture('#3b82f6', 'rgba(15,40,95,0.48)', 10, 10);
  const tex10Top = makeGridTexture('#10b981', 'rgba(8,66,46,0.52)', 1, 10);
  const tex1 = makeGridTexture('#f59e0b', 'rgba(120,53,15,0.35)', 1, 1, '1');

  blockGeos = [
    new RoundedBoxGeometry(0.86, 0.86, 0.86, 2, 0.045),
    new RoundedBoxGeometry(1.06, 0.13, 1.06, 2, 0.02),
    new RoundedBoxGeometry(0.21, 0.21, 1.85, 2, 0.025),
    new RoundedBoxGeometry(0.3, 0.3, 0.3, 2, 0.035),
  ];

  blockMats = [
    new THREE.MeshStandardMaterial({ map: tex1000, roughness: 0.32, metalness: 0.16 }),
    new THREE.MeshStandardMaterial({ map: tex100, roughness: 0.34, metalness: 0.14 }),
    new THREE.MeshStandardMaterial({ map: tex10Top, roughness: 0.35, metalness: 0.12 }),
    new THREE.MeshStandardMaterial({ map: tex1, roughness: 0.3, metalness: 0.18 }),
  ];

  particleGeo = new THREE.OctahedronGeometry(0.085, 0);
}

function getBlockLocalPos(placeIdx, k) {
  if (placeIdx === 0) {
    const layer = Math.floor(k / 4);
    const inLayer = k % 4;
    const col = inLayer % 2;
    const row = Math.floor(inLayer / 2);
    return new THREE.Vector3(
      (col - 0.5) * 1.08,
      0.44 + layer * 0.9,
      (row - 0.5) * 1.08,
    );
  }
  if (placeIdx === 1) {
    const stackIdx = Math.floor(k / 5) % 4;
    const level = (k % 5) + Math.floor(k / 20) * 5;
    const col = stackIdx % 2;
    const row = Math.floor(stackIdx / 2);
    return new THREE.Vector3(
      (col - 0.5) * 1.24,
      0.075 + level * 0.155,
      (row - 0.5) * 1.24,
    );
  }
  if (placeIdx === 2) {
    const layer = Math.floor(k / 5);
    const col = k % 5;
    return new THREE.Vector3(
      (col - 2) * 0.44,
      0.115 + layer * 0.25,
      0,
    );
  }
  const layer = Math.floor(k / 10);
  const inLayer = k % 10;
  const col = inLayer % 5;
  const row = Math.floor(inLayer / 5);
  return new THREE.Vector3(
    (col - 2) * 0.44,
    0.16 + layer * 0.34,
    (row - 0.5) * 0.52,
  );
}

function syncBlocks3D() {
  if (!webglReady) return;
  for (let i = 0; i < 4; i++) {
    const grp = bayGroups[i];
    const targetCount = Math.min(state.counts[i], 25);
    while (grp.children.length > targetCount) {
      grp.remove(grp.children[grp.children.length - 1]);
    }
    while (grp.children.length < targetCount) {
      const k = grp.children.length;
      const mesh = new THREE.Mesh(blockGeos[i], blockMats[i]);
      mesh.position.copy(getBlockLocalPos(i, k));
      mesh.userData = { bayIndex: i };
      grp.add(mesh);
    }
  }
  updateBeaconStates();
  updateLedDisplays(false);
  markDirty();
}

function updateBeaconStates() {
  if (!webglReady) return;
  const nextAct = getNextRecommendedAction(state);
  for (let i = 0; i < 3; i++) {
    const rightPlace = i + 1;
    const leftPlace = i;
    if (canCarry(state.counts, rightPlace)) {
      archBeacons[i].mode = 'carry';
    } else if (state.phase === 'work' && state.op === 'subtract' && nextAct.type === 'borrow' && nextAct.index === leftPlace) {
      archBeacons[i].mode = 'borrow';
    } else {
      archBeacons[i].mode = 'off';
    }
  }
}

function updateLedDisplays(force = false) {
  if (!webglReady) return;
  const t = T();
  const isDark = theme === 'dark';
  for (let i = 0; i < 4; i++) {
    const count = state.counts[i];
    const dem = state.phase === 'work' && state.op === 'subtract' ? state.demand[i] : 0;
    const isOver = count >= 10 && i > 0;
    const isShort = state.phase === 'work' && state.op === 'subtract' && count < dem;
    const key = [lang, theme, count, dem, isOver, isShort].join('|');
    const led = ledDisplays[i];
    if (!force && led.lastKey === key) continue;
    led.lastKey = key;

    const { ctx, canvas } = led;
    ctx.fillStyle = isDark ? '#0e1626' : '#1b2230';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const hexStr = '#' + PLACE_HEX[i].toString(16).padStart(6, '0');
    ctx.fillStyle = hexStr;
    ctx.fillRect(0, 0, canvas.width, 14);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(t.places[i] + ' ×' + PLACE_VALUES[i], canvas.width / 2, 22);

    ctx.fillStyle = isOver ? '#fb7185' : isShort ? '#38bdf8' : '#fef3c7';
    ctx.font = '900 84px monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(count), canvas.width / 2, 108);

    ctx.font = 'bold 24px sans-serif';
    ctx.textBaseline = 'bottom';
    if (isOver) {
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(lang === 'zh' ? '⚠ 满10进位' : '⚠ CARRY 10→1', canvas.width / 2, 182);
    } else if (dem > 0) {
      ctx.fillStyle = isShort ? '#38bdf8' : '#34d399';
      ctx.fillText(t.needPrefix + dem, canvas.width / 2, 182);
    } else {
      ctx.fillStyle = '#64748b';
      ctx.fillText('= ' + (count * PLACE_VALUES[i]), canvas.width / 2, 182);
    }

    led.tex.needsUpdate = true;
  }
}

function spawnParticles(origin, colorHex, count = 24) {
  if (!webglReady) return;
  const mat = new THREE.MeshBasicMaterial({ color: colorHex });
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(particleGeo, mat);
    m.position.copy(origin);
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const speed = 1.6 + Math.random() * 2.4;
    const vel = new THREE.Vector3(
      Math.cos(angle) * speed,
      2.2 + Math.random() * 2.6,
      Math.sin(angle) * speed,
    );
    scene.add(m);
    particles.push({ mesh: m, vel, life: 0, maxLife: 0.7 + Math.random() * 0.35 });
  }
  markDirty();
}

function animateCarry3D(fromIdx) {
  if (!webglReady) return;
  const toIdx = fromIdx - 1;
  const startX = BAY_X[fromIdx];
  const endX = BAY_X[toIdx];
  const midX = (startX + endX) / 2;

  const group = new THREE.Group();
  const flyers = [];
  for (let k = 0; k < 10; k++) {
    const m = new THREE.Mesh(blockGeos[fromIdx], blockMats[fromIdx]);
    const local = getBlockLocalPos(fromIdx, k);
    m.position.set(startX + local.x, 0.2 + local.y, -0.22 + local.z);
    group.add(m);
    flyers.push({ mesh: m, start: m.position.clone() });
  }
  const merged = new THREE.Mesh(blockGeos[toIdx], blockMats[toIdx]);
  merged.visible = false;
  merged.position.set(midX, 2.25, -0.22);
  group.add(merged);

  const endLocal = getBlockLocalPos(toIdx, Math.max(0, state.counts[toIdx] - 1));
  const endPos = new THREE.Vector3(endX + endLocal.x, 0.12 + endLocal.y, -0.22 + endLocal.z);

  scene.add(group);
  activeAnimations.push({
    elapsed: 0,
    duration: 0.85,
    update(p) {
      if (p < 0.5) {
        const u = p / 0.5;
        const ease = 1 - Math.pow(1 - u, 3);
        for (const f of flyers) {
          f.mesh.position.lerpVectors(f.start, new THREE.Vector3(midX, 2.25, -0.22), ease);
          f.mesh.scale.setScalar(1 - ease * 0.55);
          f.mesh.rotation.y = ease * Math.PI * 1.5;
        }
      } else {
        if (!merged.visible) {
          for (const f of flyers) f.mesh.visible = false;
          merged.visible = true;
          spawnParticles(new THREE.Vector3(midX, 2.35, -0.22), 0xfbbf24, 24);
        }
        const u = (p - 0.5) / 0.5;
        const ease = 1 - Math.pow(1 - u, 3);
        const arcY = Math.sin(u * Math.PI) * 0.85;
        merged.position.lerpVectors(new THREE.Vector3(midX, 2.25, -0.22), endPos, ease);
        merged.position.y += arcY;
        merged.scale.setScalar(0.65 + 0.35 * ease + Math.sin(u * Math.PI) * 0.15);
      }
    },
    finish() {
      scene.remove(group);
      spawnParticles(endPos, PLACE_HEX[toIdx], 18);
    },
  });
  markDirty();
}

function animateBorrow3D(fromIdx) {
  if (!webglReady) return;
  const toIdx = fromIdx + 1;
  const startX = BAY_X[fromIdx];
  const endX = BAY_X[toIdx];
  const midX = (startX + endX) / 2;

  const group = new THREE.Group();
  const source = new THREE.Mesh(blockGeos[fromIdx], blockMats[fromIdx]);
  const startPos = new THREE.Vector3(startX, 0.7, -0.22);
  source.position.copy(startPos);
  group.add(source);

  const shards = [];
  for (let k = 0; k < 10; k++) {
    const m = new THREE.Mesh(blockGeos[toIdx], blockMats[toIdx]);
    m.visible = false;
    m.position.set(midX, 2.25, -0.22);
    const dstLocal = getBlockLocalPos(toIdx, Math.max(0, state.counts[toIdx] - 10 + k));
    const dst = new THREE.Vector3(endX + dstLocal.x, 0.12 + dstLocal.y, -0.22 + dstLocal.z);
    group.add(m);
    shards.push({ mesh: m, dst });
  }

  scene.add(group);
  activeAnimations.push({
    elapsed: 0,
    duration: 0.85,
    update(p) {
      if (p < 0.42) {
        const u = p / 0.42;
        const ease = 1 - Math.pow(1 - u, 2);
        source.position.lerpVectors(startPos, new THREE.Vector3(midX, 2.25, -0.22), ease);
        source.rotation.y = ease * Math.PI;
        source.scale.setScalar(1 + Math.sin(u * Math.PI) * 0.16);
      } else {
        if (source.visible) {
          source.visible = false;
          for (const sh of shards) sh.mesh.visible = true;
          spawnParticles(new THREE.Vector3(midX, 2.3, -0.22), 0x38bdf8, 22);
        }
        const u = (p - 0.42) / 0.58;
        const ease = 1 - Math.pow(1 - u, 3);
        const arc = Math.sin(u * Math.PI) * 0.65;
        for (const sh of shards) {
          sh.mesh.position.lerpVectors(new THREE.Vector3(midX, 2.25, -0.22), sh.dst, ease);
          sh.mesh.position.y += arc;
        }
      }
    },
    finish() {
      scene.remove(group);
      spawnParticles(new THREE.Vector3(endX, 0.8, -0.22), PLACE_HEX[toIdx], 16);
    },
  });
  markDirty();
}

function animateShip3D(shipped) {
  if (!webglReady) return;
  const group = new THREE.Group();
  const movers = [];
  for (let i = 0; i < 4; i++) {
    const n = Math.min(shipped[i] || 0, 6);
    for (let k = 0; k < n; k++) {
      const m = new THREE.Mesh(blockGeos[i], blockMats[i]);
      m.position.set(BAY_X[i] + (k - n / 2) * 0.28, 0.35, 2.02);
      m.scale.setScalar(0.75);
      group.add(m);
      movers.push({ mesh: m, startX: m.position.x });
    }
  }
  if (!movers.length) return;
  scene.add(group);
  activeAnimations.push({
    elapsed: 0,
    duration: 0.9,
    update(p) {
      const ease = p * p;
      for (const mv of movers) {
        mv.mesh.position.x = mv.startX + ease * 8.5;
        mv.mesh.scale.setScalar(0.75 * (1 - p * 0.5));
      }
    },
    finish() {
      scene.remove(group);
    },
  });
  markDirty();
}

function setupRaycasting() {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downX = 0;
  let downY = 0;

  renderer.domElement.addEventListener('pointerdown', (e) => {
    downX = e.clientX;
    downY = e.clientY;
  });

  renderer.domElement.addEventListener('pointerup', (e) => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
    if (demoActive) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const archHits = raycaster.intersectObjects(archHitTargets, false);
    if (archHits.length > 0) {
      const archIdx = archHits[0].object.userData.archIndex;
      if (canCarry(state.counts, archIdx + 1)) {
        handleCarry(archIdx + 1);
        return;
      }
      if (state.phase === 'work' && state.op === 'subtract' && canBorrow(state.counts, archIdx)) {
        handleBorrow(archIdx);
        return;
      }
    }

    const bayHits = raycaster.intersectObjects(bayHitTargets, false);
    if (bayHits.length > 0) {
      const bayIdx = bayHits[0].object.userData.bayIndex;
      if (canCarry(state.counts, bayIdx)) {
        handleCarry(bayIdx);
      } else if (state.phase === 'work' && state.op === 'subtract' && canBorrow(state.counts, bayIdx)) {
        handleBorrow(bayIdx);
      }
    }
  });
}

function startLoop() {
  lastFrameTime = performance.now();
  const tick = (now) => {
    if (document.hidden) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(tick);
    const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
    lastFrameTime = now;

    const hasBeaconActive = archBeacons.some((b) => b.mode !== 'off');
    const isBusy =
      activeAnimations.length > 0 ||
      particles.length > 0 ||
      cameraTween !== null ||
      controlsMoving ||
      hasBeaconActive ||
      demoActive;

    if (cameraTween) {
      cameraTween.elapsed += dt;
      const u = Math.min(1, cameraTween.elapsed / cameraTween.duration);
      const ease = 1 - Math.pow(1 - u, 3);
      camera.position.lerpVectors(cameraTween.startPos, cameraTween.endPos, ease);
      controls.target.lerpVectors(cameraTween.startTarget, cameraTween.endTarget, ease);
      if (u >= 1) cameraTween = null;
      markDirty();
    }

    for (let i = activeAnimations.length - 1; i >= 0; i--) {
      const anim = activeAnimations[i];
      anim.elapsed += dt;
      const p = Math.min(1, anim.elapsed / anim.duration);
      anim.update(p);
      if (p >= 1) {
        anim.finish();
        activeAnimations.splice(i, 1);
      }
      markDirty();
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life += dt;
      pt.vel.y -= 7.8 * dt;
      pt.mesh.position.addScaledVector(pt.vel, dt);
      pt.mesh.rotation.x += 5 * dt;
      pt.mesh.rotation.y += 4 * dt;
      const s = Math.max(0.01, 1 - pt.life / pt.maxLife);
      pt.mesh.scale.setScalar(s);
      if (pt.life >= pt.maxLife) {
        scene.remove(pt.mesh);
        particles.splice(i, 1);
      }
      markDirty();
    }

    if (isBusy) {
      if (conveyorTex) conveyorTex.offset.x -= dt * 0.42;
      for (const g of archGears) g.mesh.rotation.z += g.speed * dt;
      const pulse = 0.55 + 0.45 * Math.sin(now * 0.008);
      for (const b of archBeacons) {
        if (b.mode === 'carry') {
          b.mat.color.setHex(0xfbbf24);
          b.mat.emissive.setHex(0xf97316);
          b.mat.emissiveIntensity = 0.5 + pulse * 1.1;
        } else if (b.mode === 'borrow') {
          b.mat.color.setHex(0x38bdf8);
          b.mat.emissive.setHex(0x0284c7);
          b.mat.emissiveIntensity = 0.5 + pulse * 1.1;
        } else {
          b.mat.color.setHex(0x64748b);
          b.mat.emissive.setHex(0x000000);
          b.mat.emissiveIntensity = 0.05;
        }
      }
      needsRender = true;
    } else {
      for (const b of archBeacons) {
        b.mat.color.setHex(0x64748b);
        b.mat.emissive.setHex(0x000000);
        b.mat.emissiveIntensity = 0.05;
      }
    }

    if (controlsMoving || needsRender || idleFrames < 24) {
      controls.update();
      renderer.render(scene, camera);
      if (!isBusy) {
        idleFrames++;
        if (idleFrames >= 24) needsRender = false;
      }
    }
  };
  rafId = requestAnimationFrame(tick);
}

document.addEventListener('visibilitychange', () => {
  if (!webglReady) return;
  if (document.hidden) {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  } else if (!rafId) {
    markDirty();
    startLoop();
  }
});

window.addEventListener('resize', () => {
  if (!webglReady) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(isSoftwareWebGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  markDirty();
});

// ── UI Rendering ──────────────────────────────────────────────────
function setFeedback(text, kind = '') {
  els.feedbackBox.textContent = text;
  els.feedbackBox.className = 'feedback-box' + (kind ? ' is-' + kind : '');
}

function renderOrderPills() {
  els.orderPills.innerHTML = '';
  ORDERS.forEach((o, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'order-pill' +
      (state.mode === 'orders' && state.orderIndex === i ? ' is-active' : '') +
      (completedOrders.has(i) ? ' is-done' : '');
    const sym = o.op === 'add' ? '+' : '−';
    btn.textContent = o.a + sym + o.b;
    btn.dataset.order = String(i);
    btn.addEventListener('click', () => {
      sfx.click();
      state = createOrderState(i);
      syncBlocks3D();
      renderAll();
    });
    els.orderPills.appendChild(btn);
  });
}

function renderSandboxFreeGrid() {
  const t = T();
  els.sbFreeControls.innerHTML = '';
  for (let i = 0; i < 4; i++) {
    const col = document.createElement('div');
    col.className = 'sb-col';
    col.innerHTML =
      '<span class="sb-col__name" style="color:' + PLACE_CSS[i] + '">' + t.placesShort[i] + '</span>' +
      '<div class="sb-col__btns">' +
      '<button class="mini-btn" type="button" data-place="' + i + '" data-delta="-1" aria-label="-' + PLACE_VALUES[i] + '">−</button>' +
      '<button class="mini-btn" type="button" data-place="' + i + '" data-delta="1" aria-label="+' + PLACE_VALUES[i] + '">+</button>' +
      '</div>';
    els.sbFreeControls.appendChild(col);
  }
  els.sbFreeControls.querySelectorAll('.mini-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.place);
      const delta = Number(btn.dataset.delta);
      const next = adjustSandboxPlace(state, idx, delta);
      if (next !== state) {
        state = next;
        sfx.click();
        syncBlocks3D();
        renderAll();
      }
    });
  });
}

function renderVerticalEquation() {
  const t = T();
  const eq = getVerticalEquation(state);

  if (state.phase === 'free') {
    els.verticalHint.textContent = t.statusFree;
    const digits = state.counts;
    const headerCells = t.placesShort.map((p, i) => '<span style="color:' + PLACE_CSS[i] + '">' + p + '</span>').join('');
    const valCells = digits.map((d, i) => '<span class="veq-cell ' + (d >= 10 && i > 0 ? 'is-overflow' : '') + '">' + d + '</span>').join('');
    els.verticalEq.innerHTML =
      '<div class="veq-row veq-row--marks"><span></span>' + headerCells + '</div>' +
      '<div class="veq-row veq-row--result"><span class="veq-op">=</span>' + valCells + '</div>';
    return;
  }

  if (eq.actionType === 'carry') els.verticalHint.textContent = t.verticalCarry;
  else if (eq.actionType === 'borrow') els.verticalHint.textContent = t.verticalBorrow;
  else if (state.phase === 'done') els.verticalHint.textContent = t.verticalDone;
  else els.verticalHint.textContent = t.verticalAlign;

  const opSym = eq.op === 'add' ? '+' : '−';
  const markCells = [0, 1, 2, 3].map((i) => {
    if (eq.carryMarks[i] > 0) return '<span class="veq-mark--carry">+' + eq.carryMarks[i] + '</span>';
    if (eq.borrowMarks[i] > 0) return '<span class="veq-mark--borrow">−' + eq.borrowMarks[i] + '</span>';
    return '<span style="opacity:0.45;font-size:10px">' + t.placesShort[i] + '</span>';
  }).join('');

  const cellClass = (i, val, isRes = false) => {
    const cls = ['veq-cell'];
    if (i < eq.startCol && val === 0 && !isRes) cls.push('is-dim');
    if (i === eq.activePlace) cls.push('is-active');
    if (isRes && val !== null && val >= 10 && i > 0) cls.push('is-overflow');
    if (isRes && val === null && i === eq.targetPlace) cls.push('is-short');
    return cls.join(' ');
  };

  const rowA = eq.aDigits.map((d, i) => '<span class="' + cellClass(i, d) + '">' + (i < eq.startCol && d === 0 ? '' : d) + '</span>').join('');
  const rowB = eq.bDigits.map((d, i) => '<span class="' + cellClass(i, d) + '">' + (i < eq.startCol && d === 0 ? '' : d) + '</span>').join('');
  const rowR = eq.resultDigits.map((d, i) => {
    const txt = d === null ? (state.phase === 'ready' ? '·' : '?') : (i < eq.startCol && d === 0 ? '' : String(d));
    return '<span class="' + cellClass(i, d, true) + '">' + txt + '</span>';
  }).join('');

  els.verticalEq.innerHTML =
    '<div class="veq-row veq-row--marks"><span></span>' + markCells + '</div>' +
    '<div class="veq-row veq-row--digits"><span></span>' + rowA + '</div>' +
    '<div class="veq-row veq-row--digits"><span class="veq-op">' + opSym + '</span>' + rowB + '</div>' +
    '<div class="veq-row veq-row--result"><span></span>' + rowR + '</div>';
}

function renderStationRows() {
  const t = T();
  const nextAct = getNextRecommendedAction(state);
  els.stationRows.innerHTML = '';

  for (let i = 0; i < 4; i++) {
    const count = state.counts[i];
    const dem = state.phase === 'work' && state.op === 'subtract' ? state.demand[i] : 0;
    const allowCarry = canCarry(state.counts, i) && (state.phase === 'work' || state.phase === 'free');
    const allowBorrow = canBorrow(state.counts, i) && (state.phase === 'work' || state.phase === 'free');
    const isOverflow = allowCarry;
    const isBorrowSrc = state.phase === 'work' && state.op === 'subtract' && nextAct.type === 'borrow' && nextAct.index === i;

    const row = document.createElement('div');
    row.className = 'station-row' + (isOverflow ? ' is-overflow' : '') + (isBorrowSrc ? ' is-borrow-src' : '');
    const demandHtml = dem > 0 ? '<span class="station-row__demand">' + t.needPrefix + dem + '</span>' : '';
    const carryBtn = i > 0 ? '<button class="act-btn act-btn--carry" type="button" data-act="carry" data-idx="' + i + '"' + (allowCarry ? '' : ' disabled') + '>' + t.packBtn + '</button>' : '';
    const borrowBtn = i < 3 ? '<button class="act-btn act-btn--borrow" type="button" data-act="borrow" data-idx="' + i + '"' + (allowBorrow ? '' : ' disabled') + '>' + t.splitBtn + '</button>' : '';
    row.innerHTML =
      '<div class="station-row__label"><span class="station-dot" style="background:' + PLACE_CSS[i] + '"></span><span>' + t.places[i] + '</span></div>' +
      '<div class="station-row__count">' + count + demandHtml + '</div>' +
      '<div class="station-row__actions">' + carryBtn + borrowBtn + '</div>';
    els.stationRows.appendChild(row);
  }

  els.stationRows.querySelectorAll('.act-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.idx);
      if (btn.dataset.act === 'carry') handleCarry(idx);
      else handleBorrow(idx);
    });
  });
}

function renderAll() {
  const t = T();
  document.title = t.pageTitle;
  document.querySelectorAll('[data-t]').forEach((el) => {
    const key = el.dataset.t;
    if (typeof t[key] === 'string') el.textContent = t[key];
  });
  els.langBtn.textContent = lang === 'zh' ? 'EN' : '中文';
  els.themeBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
  els.soundBtn.textContent = soundOn ? '🔊' : '🔇';
  els.soundBtn.setAttribute('aria-pressed', String(soundOn));
  els.demoBtn.innerHTML = demoActive ? ('⏹ <span>' + t.demoStop + '</span>') : ('▶ <span>' + t.demoStart + '</span>');
  els.demoBtn.classList.toggle('is-active', demoActive);

  const isOrders = state.mode === 'orders';
  els.tabOrders.classList.toggle('is-active', isOrders);
  els.tabOrders.setAttribute('aria-selected', String(isOrders));
  els.tabSandbox.classList.toggle('is-active', !isOrders);
  els.tabSandbox.setAttribute('aria-selected', String(!isOrders));
  els.ordersSection.hidden = !isOrders;
  els.sandboxSection.hidden = isOrders;

  els.sbFreeBtn.classList.toggle('is-active', sandboxSub === 'free');
  els.sbCustomBtn.classList.toggle('is-active', sandboxSub === 'custom');
  els.sbFreeControls.hidden = sandboxSub !== 'free';
  els.sbCustomControls.hidden = sandboxSub !== 'custom';
  els.customOpBtn.textContent = customOp === 'add' ? '+' : '−';

  const val = evaluateValue(state.counts);
  els.hudValue.textContent = String(val);
  if (state.phase === 'free') {
    els.hudEquation.textContent = state.counts.join('·');
  } else {
    const sym = state.op === 'add' ? '+' : '−';
    els.hudEquation.textContent = state.phase === 'done'
      ? (state.a + ' ' + sym + ' ' + state.b + ' = ' + val)
      : (state.a + ' ' + sym + ' ' + state.b);
  }

  const nextAct = getNextRecommendedAction(state);
  if (state.phase === 'free') {
    els.hudStatus.textContent = nextAct.type === 'carry' ? t.statusOverflow(t.places[nextAct.index]) : t.statusFree;
  } else if (state.phase === 'ready') {
    els.hudStatus.textContent = t.statusReady;
  } else if (state.phase === 'done') {
    els.hudStatus.textContent = t.statusDone;
  } else if (nextAct.type === 'carry') {
    els.hudStatus.textContent = t.statusOverflow(t.places[nextAct.index]);
  } else if (nextAct.type === 'borrow') {
    els.hudStatus.textContent = t.statusShort(t.places[nextAct.target]);
  } else if (nextAct.type === 'inspect') {
    els.hudStatus.textContent = t.statusReadyInspect;
  } else {
    els.hudStatus.textContent = t.statusReadyShip;
  }

  if (isOrders) {
    renderOrderPills();
    els.orderBadge.textContent = (state.orderIndex + 1) + ' / ' + ORDERS.length;
    els.orderStory.textContent = t.orderStories[state.orderIndex];
  } else {
    renderSandboxFreeGrid();
  }

  renderVerticalEquation();
  renderStationRows();

  if (state.phase === 'free') {
    if (nextAct.type === 'carry') {
      els.primaryBtn.textContent = t.btnAutoPack;
      els.primaryBtn.disabled = false;
      setFeedback(t.fbNeedCarry(t.places[nextAct.index]), 'warn');
    } else {
      els.primaryBtn.textContent = t.btnNormalized;
      els.primaryBtn.disabled = true;
      setFeedback(t.fbFree(val), '');
    }
  } else if (state.phase === 'ready') {
    els.primaryBtn.disabled = false;
    els.primaryBtn.textContent = state.op === 'add' ? t.btnLoadAdd : t.btnLoadSub;
    setFeedback(state.op === 'add' ? t.fbReadyAdd(state.a, state.b) : t.fbReadySub(state.a, state.b), '');
  } else if (state.phase === 'work') {
    els.primaryBtn.disabled = false;
    els.primaryBtn.textContent = state.op === 'add' ? t.btnInspect : t.btnShip;
    if (nextAct.type === 'carry') {
      setFeedback(t.fbNeedCarry(t.places[nextAct.index]), 'warn');
    } else if (nextAct.type === 'borrow') {
      setFeedback(t.fbNeedBorrow(t.places[nextAct.index], t.places[nextAct.target]), 'warn');
    } else if (state.op === 'add') {
      setFeedback(t.fbCanInspect, 'ok');
    } else {
      setFeedback(t.fbCanShip, 'ok');
    }
  } else {
    els.primaryBtn.disabled = false;
    const isLast = state.mode === 'orders' && state.orderIndex === ORDERS.length - 1;
    els.primaryBtn.textContent = state.mode === 'orders'
      ? (isLast ? t.btnReplayOrders : t.btnNextOrder)
      : t.startCustom;
    setFeedback(
      state.op === 'add'
        ? t.fbDoneAdd(state.a, state.b, state.expectedAnswer)
        : t.fbDoneSub(state.a, state.b, state.expectedAnswer),
      'ok',
    );
  }

  if (demoActive) renderDemoCard();
}

// ── Core Interaction Handlers ─────────────────────────────────────
function handleCarry(fromIdx) {
  const next = applyCarry(state, fromIdx);
  if (!next) {
    sfx.warn();
    return;
  }
  state = next;
  sfx.carry();
  syncBlocks3D();
  animateCarry3D(fromIdx);
  renderAll();
}

function handleBorrow(fromIdx) {
  const next = applyBorrow(state, fromIdx);
  if (!next) {
    sfx.warn();
    return;
  }
  state = next;
  sfx.borrow();
  syncBlocks3D();
  animateBorrow3D(fromIdx);
  renderAll();
}

function handlePrimaryAction() {
  const t = T();
  if (state.phase === 'free') {
    const nextAct = getNextRecommendedAction(state);
    if (nextAct.type === 'carry') handleCarry(nextAct.index);
    return;
  }
  if (state.phase === 'ready') {
    state = loadSecondOperand(state);
    sfx.load();
    syncBlocks3D();
    renderAll();
    return;
  }
  if (state.phase === 'work') {
    const res = inspectOrShip(state);
    if (!res.ok) {
      sfx.warn();
      if (res.reason === 'overflow') setFeedback(t.fbEarlyAdd(t.places[res.place]), 'warn');
      else if (res.reason === 'shortage') setFeedback(t.fbEarlySub(t.places[res.place]), 'warn');
      return;
    }
    state = res.state;
    if (state.mode === 'orders') completedOrders.add(state.orderIndex);
    sfx.approve();
    if (res.shipped) animateShip3D(res.shipped);
    syncBlocks3D();
    spawnParticles(new THREE.Vector3(0, 1.8, 0), 0xfbbf24, 30);
    renderAll();
    return;
  }
  sfx.click();
  if (state.mode === 'orders') {
    const nextOrder = (state.orderIndex + 1) % ORDERS.length;
    state = createOrderState(nextOrder);
  } else {
    state = createProblemState({
      mode: 'sandbox',
      a: Number(els.customA.value),
      b: Number(els.customB.value),
      op: customOp,
    });
  }
  syncBlocks3D();
  renderAll();
}

function handleReset() {
  sfx.click();
  if (state.mode === 'orders') {
    state = createOrderState(state.orderIndex);
  } else if (sandboxSub === 'free') {
    state = createSandboxState(128);
  } else {
    state = createProblemState({
      mode: 'sandbox',
      a: Number(els.customA.value),
      b: Number(els.customB.value),
      op: customOp,
    });
  }
  syncBlocks3D();
  renderAll();
}

// ── 5-Step Guided Demo ────────────────────────────────────────────
let demoActive = false;
let demoStep = 0;
let demoPaused = false;
let demoTimer = 0;
let demoStepTimers = [];
let demoSnapshot = null;

function clearDemoTimers() {
  if (demoTimer) {
    clearTimeout(demoTimer);
    demoTimer = 0;
  }
  for (const id of demoStepTimers) clearTimeout(id);
  demoStepTimers = [];
}

function scheduleDemoAdvance() {
  clearTimeout(demoTimer);
  demoTimer = 0;
  if (!demoActive || demoPaused || demoStep >= 4) return;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (!demoActive || demoPaused) return;
      demoTimer = window.setTimeout(() => {
        if (!demoActive || demoPaused) return;
        runDemoStep(demoStep + 1);
      }, 7500);
    });
  });
}

function renderDemoCard() {
  const t = T();
  const stepData = t.demoSteps[demoStep];
  els.demoBadge.textContent = (demoStep + 1) + ' / 5';
  els.demoTitle.textContent = stepData.title;
  els.demoWhatText.textContent = stepData.what;
  els.demoHowText.textContent = stepData.how;
  els.demoPrevBtn.disabled = demoStep === 0;
  els.demoNextBtn.textContent = demoStep === 4 ? t.demoDone : t.demoNext;
  [...els.demoDots.children].forEach((dot, i) => {
    dot.classList.toggle('is-active', i === demoStep);
    dot.classList.toggle('is-done', i < demoStep);
  });
}

function runDemoStep(idx) {
  clearDemoTimers();
  demoStep = Math.max(0, Math.min(4, idx));
  const basePose = getDefaultCameraPose();

  if (demoStep === 0) {
    state = createSandboxState(1111);
    syncBlocks3D();
    setCameraTarget(basePose.pos, basePose.target, 0.7);
  } else if (demoStep === 1) {
    state = loadSecondOperand(createOrderState(0));
    syncBlocks3D();
    setCameraTarget(new THREE.Vector3(3.6, 5.2, 8.8), new THREE.Vector3(3.4, 1.0, -0.1), 0.7);
    demoStepTimers.push(window.setTimeout(() => {
      if (!demoActive || demoStep !== 1) return;
      handleCarry(3);
    }, 1700));
  } else if (demoStep === 2) {
    state = loadSecondOperand(createOrderState(3));
    syncBlocks3D();
    setCameraTarget(basePose.pos, basePose.target, 0.7);
    [1200, 2500, 3800].forEach((delay, stepIdx) => {
      demoStepTimers.push(window.setTimeout(() => {
        if (!demoActive || demoStep !== 2) return;
        handleCarry(3 - stepIdx);
      }, delay));
    });
  } else if (demoStep === 3) {
    state = loadSecondOperand(createOrderState(4));
    syncBlocks3D();
    setCameraTarget(new THREE.Vector3(3.5, 5.3, 8.9), new THREE.Vector3(3.4, 1.0, -0.1), 0.7);
    demoStepTimers.push(window.setTimeout(() => {
      if (!demoActive || demoStep !== 3) return;
      handleBorrow(2);
    }, 1700));
  } else {
    state = createProblemState({ mode: 'sandbox', a: 158, b: 76, op: 'add' });
    state = loadSecondOperand(state);
    sandboxSub = 'custom';
    syncBlocks3D();
    setCameraTarget(basePose.pos, basePose.target, 0.7);
  }

  renderAll();
  renderDemoCard();
  scheduleDemoAdvance();
}

function startDemo() {
  if (demoActive) {
    stopDemo();
    return;
  }
  demoSnapshot = {
    state: structuredClone(state),
    sandboxSub,
    camPos: camera ? camera.position.clone() : null,
    camTarget: controls ? controls.target.clone() : null,
  };
  demoActive = true;
  demoPaused = false;
  els.sidePanel.classList.remove('is-open');
  els.panelToggleBtn.setAttribute('aria-expanded', 'false');
  els.demoCard.hidden = false;
  runDemoStep(0);
}

function stopDemo() {
  if (!demoActive) return;
  clearDemoTimers();
  demoActive = false;
  demoPaused = false;
  els.demoCard.hidden = true;
  if (demoSnapshot) {
    state = demoSnapshot.state;
    sandboxSub = demoSnapshot.sandboxSub;
    if (demoSnapshot.camPos && demoSnapshot.camTarget) {
      setCameraTarget(demoSnapshot.camPos, demoSnapshot.camTarget, 0.55);
    }
    demoSnapshot = null;
  }
  syncBlocks3D();
  renderAll();
}

// ── Event Wiring ──────────────────────────────────────────────────
els.primaryBtn.addEventListener('click', handlePrimaryAction);
els.resetBtn.addEventListener('click', handleReset);

els.tabOrders.addEventListener('click', () => {
  if (demoActive) stopDemo();
  sfx.click();
  state = createOrderState(state.orderIndex || 0);
  syncBlocks3D();
  renderAll();
});

els.tabSandbox.addEventListener('click', () => {
  if (demoActive) stopDemo();
  sfx.click();
  sandboxSub = 'free';
  state = createSandboxState(128);
  syncBlocks3D();
  renderAll();
});

els.sbFreeBtn.addEventListener('click', () => {
  sfx.click();
  sandboxSub = 'free';
  state = createSandboxState(evaluateValue(state.counts) || 128);
  syncBlocks3D();
  renderAll();
});

els.sbCustomBtn.addEventListener('click', () => {
  sfx.click();
  sandboxSub = 'custom';
  state = createProblemState({
    mode: 'sandbox',
    a: Number(els.customA.value),
    b: Number(els.customB.value),
    op: customOp,
  });
  syncBlocks3D();
  renderAll();
});

els.customOpBtn.addEventListener('click', () => {
  sfx.click();
  customOp = customOp === 'add' ? 'subtract' : 'add';
  els.customOpBtn.textContent = customOp === 'add' ? '+' : '−';
});

els.customStartBtn.addEventListener('click', () => {
  sfx.click();
  state = createProblemState({
    mode: 'sandbox',
    a: Number(els.customA.value),
    b: Number(els.customB.value),
    op: customOp,
  });
  syncBlocks3D();
  renderAll();
});

els.soundBtn.addEventListener('click', () => {
  soundOn = !soundOn;
  renderAll();
  if (soundOn) sfx.click();
});

els.themeBtn.addEventListener('click', () => {
  persistTheme(theme === 'dark' ? 'light' : 'dark');
  applySceneTheme();
  renderAll();
});

els.langBtn.addEventListener('click', () => {
  persistLang(lang === 'zh' ? 'en' : 'zh');
  updateLedDisplays(true);
  renderAll();
});

els.panelToggleBtn.addEventListener('click', () => {
  const open = els.sidePanel.classList.toggle('is-open');
  els.panelToggleBtn.setAttribute('aria-expanded', String(open));
});

els.demoBtn.addEventListener('click', startDemo);
els.demoCloseBtn.addEventListener('click', stopDemo);
els.demoPrevBtn.addEventListener('click', () => {
  demoPaused = true;
  if (demoStep > 0) runDemoStep(demoStep - 1);
});
els.demoNextBtn.addEventListener('click', () => {
  demoPaused = true;
  if (demoStep < 4) runDemoStep(demoStep + 1);
  else stopDemo();
});

// ── Boot ──────────────────────────────────────────────────────────
document.documentElement.dataset.theme = theme;
document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
initThree();
renderAll();
