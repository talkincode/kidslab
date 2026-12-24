import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import {
  MINUTES_PER_DAY,
  ARABIC_NUMERALS,
  ROMAN_NUMERALS,
  TOWN_ORDERS,
  ELAPSED_CHALLENGES,
  wrapDaySeconds,
  addMinutesToSeconds,
  decomposeTime,
  formatDigital,
  formatSpokenTime,
  computeHandAngles,
  computeGearAngles,
  computeElapsed,
  computeSkyState,
  evaluateTimeMatch,
} from './model.mjs';

const SAVE_KEY = 'kidslab.clock-town.v2';
const SOUND_KEY = 'kidslab.sound.muted';
const DEMO_STEP_MS = 7500;
const DIAL_CENTER = new THREE.Vector3(0, 3.72, 1.15);
const DIAL_RADIUS = 1.54;

const I18N = {
  zh: {
    doc: '🕰️ 时钟小镇 · KidsLab',
    back: '返回平台',
    title: '时钟小镇',
    demoStart: '完整演示',
    demoStop: '退出演示',
    controls: '控制台',
    nogl: '当前环境不支持 WebGL 3D 渲染，仍可通过右侧控制台拨动时间、完成小镇订单与经过时间挑战。',
    hudTime: '钟楼时刻',
    hudPhase: '昼夜时段',
    hudRatio: '齿轮联动',
    modeOrders: '居民订单',
    modeElapsed: '经过时间',
    modeExplore: '自由探索',
    check: '敲钟报时',
    checkElapsed: '验证时刻',
    hint: '提示',
    reset: '重置',
    resetStart: '回到起点',
    elapsedNow: '已拨经过',
    stepControls: '⏱️ 拨针微调',
    daySlider: '24 小时昼夜滑块',
    mechControls: '⚙️ 机芯与表盘',
    xray: 'X 光机芯',
    roman: '罗马数字',
    arabic: '阿拉伯数字',
    fmt24: '24小时制',
    fmt12: 'AM/PM',
    speedControls: '⏩ 时间流逝倍速',
    fastDay: '快过一天',
    viewTown: '钟楼全景',
    viewDial: '表盘特写',
    viewGears: '机芯透视',
    viewSky: '昼夜小镇',
    exploreNote: '自由拨动指针或加速时间，开启 X 光机芯透视观察 1:12 时分齿轮与 1:60 擒纵摆轮，并观看 24 小时昼夜交替。',
    demoWhat: '这是什么',
    demoPlay: '怎么玩',
    demoPrev: '← 上一步',
    demoNext: '下一步 →',
    demoFinish: '开始探索 ✓',
    demoAuto: '自动演示中',
    demoPaused: '手动浏览中',
    phaseNames: {
      dawn: '🌅 清晨',
      morning: '☀️ 上午',
      noon: '🌞 正午',
      afternoon: '🌤️ 下午',
      evening: '🌇 黄昏',
      night: '🌙 夜晚',
    },
    orderRound: (i, n) => `订单 ${i} / ${n}`,
    elapsedRound: (i, n) => `挑战 ${i} / ${n}`,
    orderTargetLine: (spoken) => `把钟拨到：${spoken}`,
    elapsedDeltaText: (m) => m >= 60 ? `+${Math.floor(m / 60)} 小时 ${m % 60 ? (m % 60) + ' 分钟' : ''}`.trim() : `+${m} 分钟`,
    elapsedReadout: (h, m) => h > 0 ? `${h} 小时 ${m} 分钟` : `${m} 分钟`,
    toastDefault: '直接拖拽 3D 分针或点击右侧按钮拨动钟楼时间 🕰️',
    toastFastDay: '小镇正在飞快度过 24 小时：看时针走完两圈，太阳与月亮轮班！',
    toastDayDone: '一天转完啦！时针刚好走过两圈（24 小时），分针走了 24 圈。',
    fbDefault: '拖动 3D 长分针，观察短时针如何按 1:12 联动！',
    fbElapsedDefault: '观察表盘上的彩色扇形弧，从起点向前拨动目标时长！',
    fbExact: (win) => `🔔 当——！${win} 全镇都准时啦！`,
    fbWrongPeriod: '表盘指针位置对啦，但昼夜（AM/PM）反了！再拨 12 小时试试。',
    fbClose: (dir) => `就差几分钟！把分针再往${dir === 'forward' ? '前（顺时针）' : '后（逆时针）'}微调一点。`,
    fbWrongHour: (dir) => `分钟完全对啦！把短时针再往${dir === 'forward' ? '前' : '后'}拨几个整点。`,
    fbFar: '时间还有点差距：先看短时针指向几点，再看长分针指向多少分。',
    fbElapsedWin: (m) => `🎉 算得太准啦！恰好经过了 ${m} 分钟，表盘扇形弧完美吻合！`,
    fbElapsedTry: (cur, target) => `当前已拨经过 ${cur} 分钟，目标是 ${target} 分钟，再调调看！`,
    demoSteps: [
      {
        title: '胡桃木黄铜机械钟楼',
        what: '这是一座 3D 机械钟楼：表盘共有 12 个大格（小时）和 60 个小格（分钟），长分针与短时针通过内部机械严格联动。',
        play: '你可以直接用鼠标或手指按住表盘上的长分针旋转，也可以用右侧 +1m / +5m / +15m 按钮精确拨针。',
      },
      {
        title: 'X 光透视：1:12 齿轮联动',
        what: '开启 X 光机芯透视后，能看到隐藏在表盘后的黄铜齿轮组：分针转 1 整圈（60 分钟），经 1:3 与 1:4 两级减速，恰好推动时针前进 1 个大格（1:12）。',
        play: '点击「X 光机芯」开关并配合 60× 倍速，拖动视角近距离观察啮合旋转的铜齿轮与擒纵摆轮。',
      },
      {
        title: '双表盘与居民订单挑战',
        what: '钟楼支持阿拉伯数字（1–12）与经典罗马数字（I–XII）一键切换；小镇居民每天有 8 张从整点到精确分钟的报时订单。',
        play: '在「居民订单」标签查看目标时间，拨准指针后点击「敲钟报时」，钟楼顶部的铜钟会摆动报时！',
      },
      {
        title: '3D 扇形弧与经过时间',
        what: '切换到「经过时间」模式后，表盘上会出现发光的 3D 彩色扇形弧，把看不见的“经过了多少分钟”变成一眼能看懂的几何面积。',
        play: '从起始时刻向前拨动指针，观察彩色扇形随分钟数增长，到达目标时长后点击验证。',
      },
      {
        title: '24 小时昼夜与 AM/PM',
        what: '一天有 24 小时，所以 12 小时钟面的短时针每天要走完两圈！天空上的太阳与弯月随 24 小时轮班，傍晚后小镇屋窗自动亮起暖灯。',
        play: '拖动「24 小时昼夜滑块」或点击「快过一天」，对照 24H 与 AM/PM 两种读法体验完整昼夜变化！',
      },
    ],
  },
  en: {
    doc: '🕰️ Clock Town · KidsLab',
    back: 'Back',
    title: 'Clock Town',
    demoStart: 'Guided Demo',
    demoStop: 'Exit Demo',
    controls: 'Controls',
    nogl: 'WebGL 3D is unavailable here, but you can still use the control panel to set time and solve all challenges.',
    hudTime: 'Tower Time',
    hudPhase: 'Day / Night',
    hudRatio: 'Gear Ratio',
    modeOrders: 'Town Orders',
    modeElapsed: 'Elapsed',
    modeExplore: 'Explore',
    check: 'Ring Bell',
    checkElapsed: 'Check Time',
    hint: 'Hint',
    reset: 'Reset',
    resetStart: 'Reset Start',
    elapsedNow: 'Elapsed',
    stepControls: '⏱️ Fine-Tune Hands',
    daySlider: '24-Hour Day/Night Slider',
    mechControls: '⚙️ Mechanism & Dial',
    xray: 'X-Ray Gears',
    roman: 'Roman XII',
    arabic: 'Arabic 12',
    fmt24: '24-Hour',
    fmt12: 'AM / PM',
    speedControls: '⏩ Time Speed',
    fastDay: 'Fast Day',
    viewTown: 'Tower View',
    viewDial: 'Dial Close-up',
    viewGears: 'Gear Train',
    viewSky: 'Day & Night',
    exploreNote: 'Drag the 3D hands or speed up time, toggle X-Ray to inspect the 1:12 brass gear train & 1:60 escapement, and watch the 24-hour sky.',
    demoWhat: 'What is this',
    demoPlay: 'How to play',
    demoPrev: '← Prev',
    demoNext: 'Next →',
    demoFinish: 'Start Playing ✓',
    demoAuto: 'Auto advancing',
    demoPaused: 'Manual mode',
    phaseNames: {
      dawn: '🌅 Dawn',
      morning: '☀️ Morning',
      noon: '🌞 Noon',
      afternoon: '🌤️ Afternoon',
      evening: '🌇 Dusk',
      night: '🌙 Night',
    },
    orderRound: (i, n) => `Order ${i} / ${n}`,
    elapsedRound: (i, n) => `Challenge ${i} / ${n}`,
    orderTargetLine: (spoken) => `Set the clock to: ${spoken}`,
    elapsedDeltaText: (m) => m >= 60 ? `+${Math.floor(m / 60)}h ${m % 60 ? (m % 60) + 'm' : ''}`.trim() : `+${m} min`,
    elapsedReadout: (h, m) => h > 0 ? `${h} h ${m} min` : `${m} min`,
    toastDefault: 'Drag the 3D minute hand directly or use the panel buttons 🕰️',
    toastFastDay: 'Fast-forwarding 24 hours: watch the hour hand circle twice as sun & moon swap!',
    toastDayDone: '24 hours complete! The hour hand circled twice while the minute hand circled 24 times.',
    fbDefault: 'Drag the long 3D minute hand and watch the short hour hand follow at 1:12!',
    fbElapsedDefault: 'Watch the glowing 3D sector arc on the dial as you advance from the start time!',
    fbExact: (win) => `🔔 Ding-dong! ${win}`,
    fbWrongPeriod: 'Hands match the dial, but AM/PM is flipped! Advance 12 hours to match day or night.',
    fbClose: (dir) => `Almost there! Nudge the minute hand ${dir === 'forward' ? 'forward (clockwise)' : 'backward (counter-clockwise)'}.`,
    fbWrongHour: (dir) => `Minutes are right! Move the hour hand ${dir === 'forward' ? 'forward' : 'backward'}.`,
    fbFar: 'Not quite yet: check which hour the short hand passed, then count minutes on the long hand.',
    fbElapsedWin: (m) => `🎉 Spot on! Exactly ${m} minutes elapsed — the dial arc matches!`,
    fbElapsedTry: (cur, target) => `Currently ${cur} min elapsed (target: ${target} min). Keep adjusting!`,
    demoSteps: [
      {
        title: 'Walnut & Brass Clock Tower',
        what: 'This 3D mechanical clock tower has 12 hour divisions and 60 minute ticks. The long minute hand and short hour hand are mechanically linked.',
        play: 'Grab and drag the long minute hand directly on the 3D dial, or tap +1m / +5m / +15m on the right panel.',
      },
      {
        title: 'X-Ray View: 1:12 Gear Train',
        what: 'X-Ray mode reveals the brass motion works behind the dial: one full turn of the minute hand (60 min) passes through 1:3 and 1:4 reductions to advance the hour hand by 1 hour (1:12).',
        play: 'Toggle "X-Ray Gears" with 60× speed and orbit around the tower to inspect the meshing brass gears and oscillating balance wheel.',
      },
      {
        title: 'Dual Numerals & Town Orders',
        what: 'Switch seamlessly between Arabic (1–12) and Roman (I–XII) numerals, and complete 8 town orders from whole hours to exact minutes.',
        play: 'Pick an order in the Town Orders tab, dial the target time, and click "Ring Bell" to swing the golden belfry bell!',
      },
      {
        title: '3D Sector Arc & Elapsed Time',
        what: 'In Elapsed Time mode, a glowing 3D sector arc sweeps across the dial so children can visually see how many minutes have passed.',
        play: 'Advance the hands from the start time and watch the teal arc grow until it matches the target duration.',
      },
      {
        title: '24-Hour Day/Night & AM/PM',
        what: 'A full day is 24 hours, so the hour hand circles the 12-hour dial twice! The sun and moon arc across the sky while cottage windows glow warmly at dusk.',
        play: 'Scrub the 24-Hour slider or click "Fast Day" while toggling 24H and AM/PM to connect clock time with day and night.',
      },
    ],
  },
};

const CAMERA_PRESETS = {
  town: { pos: new THREE.Vector3(-1.2, 4.6, 12.2), target: new THREE.Vector3(0.6, 3.3, 0.2) },
  dial: { pos: new THREE.Vector3(-0.1, 3.75, 6.2), target: new THREE.Vector3(0.4, 3.65, 0.9) },
  gears: { pos: new THREE.Vector3(1.35, 3.9, 6.35), target: new THREE.Vector3(0.45, 3.68, 0.7) },
  sky: { pos: new THREE.Vector3(-4.2, 6.0, 15.6), target: new THREE.Vector3(0.4, 3.8, -1.5) },
};

// State
const state = {
  lang: document.documentElement.lang === 'en' ? 'en' : 'zh',
  theme: document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
  muted: false,
  mode: 'orders', // 'orders' | 'elapsed' | 'explore'
  orderIdx: 0,
  elapsedIdx: 0,
  solvedOrders: new Set(),
  solvedElapsed: new Set(),
  totalSeconds: TOWN_ORDERS[0].start * 60,
  elapsedStartMin: ELAPSED_CHALLENGES[0].start,
  xray: false,
  roman: false,
  is24h: true,
  speed: 0, // 0, 1, 60, 360
  fastDayActive: false,
  fastDayRemaining: 0,
  bellEnergy: 0,
  view: 'town',
  demoActive: false,
  demoStep: 0,
  demoAuto: true,
  demoSavedState: null,
};

try {
  state.muted = localStorage.getItem(SOUND_KEY) === '1';
  const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
  if (saved) {
    if (Array.isArray(saved.solvedOrders)) saved.solvedOrders.forEach((id) => state.solvedOrders.add(id));
    if (Array.isArray(saved.solvedElapsed)) saved.solvedElapsed.forEach((id) => state.solvedElapsed.add(id));
  }
} catch { /* ignore */ }

function saveProgress() {
  if (state.demoActive) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      solvedOrders: [...state.solvedOrders],
      solvedElapsed: [...state.solvedElapsed],
    }));
  } catch { /* ignore */ }
}

// DOM refs
const $ = (id) => document.getElementById(id);
const dom = {
  scene: $('scene'),
  nogl: $('nogl'),
  demoBtn: $('demoBtn'),
  soundBtn: $('soundBtn'),
  themeBtn: $('themeBtn'),
  langBtn: $('langBtn'),
  panelToggleBtn: $('panelToggleBtn'),
  controlPanel: $('controlPanel'),
  hudTime: $('hudTime'),
  hudPhase: $('hudPhase'),
  hudRatio: $('hudRatio'),
  statusText: $('statusText'),
  demoCard: $('demoCard'),
  demoBadge: $('demoBadge'),
  demoDots: $('demoDots'),
  demoCloseBtn: $('demoCloseBtn'),
  demoTitle: $('demoTitle'),
  demoWhatText: $('demoWhatText'),
  demoPlayText: $('demoPlayText'),
  demoPrevBtn: $('demoPrevBtn'),
  demoNextBtn: $('demoNextBtn'),
  demoAutoLabel: $('demoAutoLabel'),
  ordersSection: $('ordersSection'),
  elapsedSection: $('elapsedSection'),
  exploreSection: $('exploreSection'),
  orderIndexLabel: $('orderIndexLabel'),
  orderDots: $('orderDots'),
  orderAvatar: $('orderAvatar'),
  orderTitle: $('orderTitle'),
  orderSub: $('orderSub'),
  orderTargetBadge: $('orderTargetBadge'),
  orderSpoken: $('orderSpoken'),
  feedbackBox: $('feedbackBox'),
  feedbackText: $('feedbackText'),
  prevOrderBtn: $('prevOrderBtn'),
  nextOrderBtn: $('nextOrderBtn'),
  checkBtn: $('checkBtn'),
  hintBtn: $('hintBtn'),
  resetBtn: $('resetBtn'),
  elapsedIndexLabel: $('elapsedIndexLabel'),
  elapsedDots: $('elapsedDots'),
  elapsedEmoji: $('elapsedEmoji'),
  elapsedTitle: $('elapsedTitle'),
  elapsedDeltaBadge: $('elapsedDeltaBadge'),
  elapsedPrompt: $('elapsedPrompt'),
  elapsedReadout: $('elapsedReadout'),
  elapsedFeedback: $('elapsedFeedback'),
  elapsedFeedbackText: $('elapsedFeedbackText'),
  prevElapsedBtn: $('prevElapsedBtn'),
  nextElapsedBtn: $('nextElapsedBtn'),
  checkElapsedBtn: $('checkElapsedBtn'),
  resetElapsedBtn: $('resetElapsedBtn'),
  exploreDigital: $('exploreDigital'),
  exploreSpoken: $('exploreSpoken'),
  spokenMini: $('spokenMini'),
  timeSlider: $('timeSlider'),
  xrayToggle: $('xrayToggle'),
  numeralToggle: $('numeralToggle'),
  formatToggle: $('formatToggle'),
  fastDayBtn: $('fastDayBtn'),
};

// Lightweight Web Audio SFX (tick + brass bell chime)
let audioCtx = null;
function ensureAudio() {
  if (state.muted) return null;
  if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTick(pitch = 880) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(pitch, now);
  osc.frequency.exponentialRampToValueAtTime(pitch * 0.45, now + 0.035);
  gain.gain.setValueAtTime(0.06, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.045);
}

function playBellChime(success = true) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  const freqs = success ? [523.25, 659.25, 783.99, 1046.5] : [330, 293.66];
  freqs.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const start = now + idx * (success ? 0.09 : 0.11);
    osc.frequency.setValueAtTime(f, start);
    gain.gain.setValueAtTime(0.11, start);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + (success ? 0.95 : 0.35));
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + (success ? 1.0 : 0.38));
  });
}

// =========================================================================
// Three.js 3D Mechanical Clock Tower & 24-Hour Town Scene
// =========================================================================
let renderer = null;
let scene = null;
let camera = null;
let controls = null;
let needsRender = true;
let isSwiftShader = false;

// Animated scene handles
const handles = {
  dialFaceMat: null,
  dialFaceMesh: null,
  dialCanvas: null,
  dialTexture: null,
  hourHandGroup: null,
  minuteHandGroup: null,
  secondHandGroup: null,
  elapsedArcMesh: null,
  elapsedPinMesh: null,
  gears: {},
  gearLight: null,
  pendulumPivot: null,
  bellPivot: null,
  sunGroup: null,
  moonGroup: null,
  starsPoints: null,
  skyCanvas: null,
  skyTexture: null,
  hemiLight: null,
  sunLight: null,
  moonLight: null,
  windowMats: [],
  lanternMats: [],
  camTargetPos: CAMERA_PRESETS.town.pos.clone(),
  camTargetLook: CAMERA_PRESETS.town.target.clone(),
  camAnimating: false,
  lastSkyKey: '',
};

function markDirty() {
  needsRender = true;
}

function createGearMesh(teeth, outerR, thickness, material, spokeCount = 5) {
  const shape = new THREE.Shape();
  const rootR = outerR * 0.84;
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.2;
    const a2 = a0 + step * 0.32;
    const a3 = a0 + step * 0.62;
    const a4 = a0 + step * 0.74;
    if (i === 0) shape.moveTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
    else shape.lineTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
    shape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
    shape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
  }
  shape.closePath();

  // Hollow cutouts for authentic clockwork skeleton look
  if (outerR > 0.34 && spokeCount > 0) {
    const innerHoleR = outerR * 0.66;
    const hubR = outerR * 0.26;
    const spokeGap = (Math.PI * 2) / spokeCount;
    for (let s = 0; s < spokeCount; s++) {
      const sa = s * spokeGap + 0.14;
      const sb = (s + 1) * spokeGap - 0.14;
      if (sb > sa) {
        const hole = new THREE.Path();
        hole.moveTo(Math.cos(sa) * hubR, Math.sin(sa) * hubR);
        hole.absarc(0, 0, innerHoleR, sa, sb, false);
        hole.absarc(0, 0, hubR, sb, sa, true);
        hole.closePath();
        shape.holes.push(hole);
      }
    }
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 4,
  });
  geo.translate(0, 0, -thickness / 2);
  const mesh = new THREE.Mesh(geo, material);
  return mesh;
}

function drawDialTexture(roman) {
  if (!handles.dialCanvas) return;
  const canvas = handles.dialCanvas;
  const ctx = canvas.getContext('2d');
  const size = canvas.width;
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.48;
  const s = size / 1024;

  ctx.clearRect(0, 0, size, size);

  // Warm ivory enamel gradient
  const grad = ctx.createRadialGradient(cx, cy - r * 0.15, r * 0.05, cx, cy, r);
  grad.addColorStop(0, '#fffcf2');
  grad.addColorStop(0.75, '#f4ead2');
  grad.addColorStop(1, '#dfd0ae');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Outer railroad minute track rings
  ctx.strokeStyle = '#6c5230';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.94, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.85, 0, Math.PI * 2);
  ctx.stroke();

  // Inner decorative brass filigree circle
  ctx.strokeStyle = 'rgba(164, 120, 48, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.56, 0, Math.PI * 2);
  ctx.stroke();

  // 60 minute ticks
  for (let i = 0; i < 60; i++) {
    const angle = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const isHour = i % 5 === 0;
    const r0 = isHour ? r * 0.82 : r * 0.87;
    const r1 = r * 0.94;
    ctx.strokeStyle = isHour ? '#2c1e0f' : '#735a38';
    ctx.lineWidth = isHour ? 7 : 3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0);
    ctx.lineTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
    ctx.stroke();
  }

  // Numerals (Arabic or Roman)
  const labels = roman ? ROMAN_NUMERALS : ARABIC_NUMERALS;
  ctx.fillStyle = '#24170a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = roman
    ? `700 ${Math.round(66 * s)}px Georgia, "Times New Roman", serif`
    : `800 ${Math.round(72 * s)}px "Trebuchet MS", "Segoe UI", sans-serif`;

  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const nr = r * 0.69;
    ctx.fillText(labels[i], cx + Math.cos(angle) * nr, cy + Math.sin(angle) * nr + 2);
  }

  // Minute numbers (05..60) subtly near outer track for young learners
  ctx.fillStyle = '#8b6839';
  ctx.font = `700 ${Math.round(22 * s)}px "Segoe UI", sans-serif`;
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const mr = r * 0.90;
    const label = i === 0 ? '60' : String(i * 5).padStart(2, '0');
    ctx.fillText(label, cx + Math.cos(angle) * mr, cy + Math.sin(angle) * mr + 1);
  }

  // Horological signature
  ctx.fillStyle = '#8d6833';
  ctx.font = `600 ${Math.round(22 * s)}px Georgia, serif`;
  ctx.fillText('CLOCK TOWN · 1:12', cx, cy + r * 0.34);

  if (handles.dialTexture) handles.dialTexture.needsUpdate = true;
}

function updateSkyTexture(topHex, horizonHex) {
  const key = `${topHex}-${horizonHex}`;
  if (key === handles.lastSkyKey || !handles.skyCanvas) return;
  handles.lastSkyKey = key;
  const ctx = handles.skyCanvas.getContext('2d');
  const h = handles.skyCanvas.height;
  const w = handles.skyCanvas.width;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  const topStr = '#' + topHex.toString(16).padStart(6, '0');
  const horStr = '#' + horizonHex.toString(16).padStart(6, '0');
  grad.addColorStop(0, topStr);
  grad.addColorStop(0.56, horStr);
  grad.addColorStop(1, '#121826');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  if (handles.skyTexture) handles.skyTexture.needsUpdate = true;
}

function buildCottage({ x, z, rotY, w, h, d, wallColor, roofColor, hasAwning = false, hasChimney = true }) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotY;

  const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.78, metalness: 0.05 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.65, metalness: 0.1 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x4b311d, roughness: 0.72 });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0x263248,
    emissive: 0xffc864,
    emissiveIntensity: 0.4,
    roughness: 0.25,
    metalness: 0.1,
  });
  handles.windowMats.push(winMat);

  // Main house box
  const body = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.06), wallMat);
  body.position.y = h / 2;
  group.add(body);

  // Pitched roof (4-sided cone rotated 45 deg or prism)
  const roofH = Math.max(0.75, w * 0.48);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.76, roofH, 4), roofMat);
  roof.position.y = h + roofH / 2 - 0.06;
  roof.rotation.y = Math.PI / 4;
  group.add(roof);

  // Door
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.08), woodMat);
  door.position.set(0, 0.36, d / 2 + 0.02);
  group.add(door);

  // Front glowing windows
  const winGeo = new THREE.BoxGeometry(0.36, 0.38, 0.08);
  [-w * 0.27, w * 0.27].forEach((wx) => {
    const win = new THREE.Mesh(winGeo, winMat);
    win.position.set(wx, h * 0.62, d / 2 + 0.02);
    group.add(win);
  });

  // Side windows
  const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.36), winMat);
  sideWin.position.set(w / 2 + 0.02, h * 0.6, 0);
  group.add(sideWin);

  if (hasAwning) {
    const awningMat = new THREE.MeshStandardMaterial({ color: 0xd94e3b, roughness: 0.6 });
    const awning = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.12, 0.55), awningMat);
    awning.position.set(0, h * 0.48, d / 2 + 0.26);
    awning.rotation.x = 0.32;
    group.add(awning);
  }

  if (hasChimney) {
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.65, 0.26), new THREE.MeshStandardMaterial({ color: 0x7b4e3a, roughness: 0.85 }));
    chim.position.set(w * 0.24, h + roofH * 0.55, -d * 0.12);
    group.add(chim);
  }

  return group;
}

function buildTree(x, z, scale = 1) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.12, 0.65, 7),
    new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 }),
  );
  trunk.position.y = 0.32;
  g.add(trunk);

  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x2f6e49, roughness: 0.82 });
  const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.0, 8), foliageMat);
  c1.position.y = 1.0;
  const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.85, 8), foliageMat);
  c2.position.y = 1.5;
  g.add(c1, c2);
  return g;
}

function buildLantern(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x28303d, roughness: 0.45, metalness: 0.7 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.55, 8), ironMat);
  pole.position.y = 0.78;
  g.add(pole);
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xffe6a3,
    emissive: 0xffb84d,
    emissiveIntensity: 0.6,
    roughness: 0.2,
  });
  handles.lanternMats.push(lampMat);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), lampMat);
  bulb.position.y = 1.62;
  g.add(bulb);
  return g;
}

function updateElapsedArcGeometry() {
  if (!handles.elapsedArcMesh) return;
  const show = state.mode === 'elapsed' || (state.demoActive && state.demoStep === 3);
  handles.elapsedArcMesh.visible = show;
  if (handles.elapsedPinMesh) handles.elapsedPinMesh.visible = show;
  if (!show) return;

  const curMin = Math.floor(state.totalSeconds / 60);
  const elapsed = computeElapsed(state.elapsedStartMin, curMin);
  // Start angle on standard XY circle (12 o'clock is +PI/2, clockwise is decreasing angle)
  const startRad = Math.PI / 2 - elapsed.startMinuteAngle;
  const sweep = Math.max(0.02, elapsed.sweepAngle);
  const endRad = startRad - sweep;

  const shape = new THREE.Shape();
  const outerR = DIAL_RADIUS * 0.80;
  const innerR = DIAL_RADIUS * 0.24;
  shape.moveTo(Math.cos(startRad) * innerR, Math.sin(startRad) * innerR);
  shape.lineTo(Math.cos(startRad) * outerR, Math.sin(startRad) * outerR);
  shape.absarc(0, 0, outerR, startRad, endRad, true);
  shape.lineTo(Math.cos(endRad) * innerR, Math.sin(endRad) * innerR);
  shape.absarc(0, 0, innerR, endRad, startRad, false);
  shape.closePath();

  handles.elapsedArcMesh.geometry.dispose();
  handles.elapsedArcMesh.geometry = new THREE.ShapeGeometry(shape, 36);

  if (handles.elapsedPinMesh) {
    handles.elapsedPinMesh.position.set(
      Math.cos(startRad) * (DIAL_RADIUS * 0.84),
      Math.sin(startRad) * (DIAL_RADIUS * 0.84),
      0.04,
    );
  }
}

function initThreeScene() {
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch {
    dom.nogl.hidden = false;
    return false;
  }

  const gl = renderer.getContext();
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererName = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
    isSwiftShader = /swiftshader|llvmpipe|software/i.test(rendererName);
  } catch {
    isSwiftShader = false;
  }

  const dpr = isSwiftShader ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = false;
  dom.scene.appendChild(renderer.domElement);

  scene = new THREE.Scene();

  if (!isSwiftShader) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch { /* ignore */ }
  }

  camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 160);
  camera.position.copy(CAMERA_PRESETS.town.pos);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(CAMERA_PRESETS.town.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 3.2;
  controls.maxDistance = 24;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.addEventListener('change', markDirty);

  // Lights
  handles.hemiLight = new THREE.HemisphereLight(0xd9ecff, 0x3b2c20, 0.85);
  scene.add(handles.hemiLight);

  handles.sunLight = new THREE.DirectionalLight(0xfff1d6, 1.35);
  handles.sunLight.position.set(8, 12, 9);
  scene.add(handles.sunLight);

  handles.moonLight = new THREE.DirectionalLight(0x7ca8ff, 0.35);
  handles.moonLight.position.set(-8, 9, -6);
  scene.add(handles.moonLight);

  // Warm front key light so brass & dial always read clearly
  const towerFill = new THREE.PointLight(0xffdfb0, 1.1, 16);
  towerFill.position.set(0.5, 4.4, 5.2);
  scene.add(towerFill);

  // Sky Dome
  handles.skyCanvas = document.createElement('canvas');
  handles.skyCanvas.width = 64;
  handles.skyCanvas.height = 256;
  handles.skyTexture = new THREE.CanvasTexture(handles.skyCanvas);
  handles.skyTexture.colorSpace = THREE.SRGBColorSpace;
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(55, 24, 16),
    new THREE.MeshBasicMaterial({ map: handles.skyTexture, side: THREE.BackSide, depthWrite: false }),
  );
  scene.add(skyDome);

  // Starfield
  const starCount = 320;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.46;
    const r = 42 + Math.random() * 6;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = Math.max(2.5, r * Math.cos(phi));
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  handles.starsPoints = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xf7f2d6, size: 0.24, transparent: true, opacity: 0.8 }),
  );
  scene.add(handles.starsPoints);

  // Glowing 3D Sun & Moon on celestial arc
  handles.sunGroup = new THREE.Group();
  const sunCore = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0xffe48f }),
  );
  const sunHalo = new THREE.Mesh(
    new THREE.SphereGeometry(1.75, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0xffae42, transparent: true, opacity: 0.28 }),
  );
  handles.sunGroup.add(sunCore, sunHalo);
  scene.add(handles.sunGroup);

  handles.moonGroup = new THREE.Group();
  const moonCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.92, 20, 20),
    new THREE.MeshStandardMaterial({ color: 0xdbe9ff, emissive: 0x8bb6ff, emissiveIntensity: 0.85, roughness: 0.6 }),
  );
  const moonHalo = new THREE.Mesh(
    new THREE.SphereGeometry(1.42, 18, 18),
    new THREE.MeshBasicMaterial({ color: 0x7daeff, transparent: true, opacity: 0.2 }),
  );
  handles.moonGroup.add(moonCore, moonHalo);
  scene.add(handles.moonGroup);

  // =========================================================================
  // Town Ground & Cobblestone Plaza
  // =========================================================================
  const meadow = new THREE.Mesh(
    new THREE.CylinderGeometry(24, 24, 0.5, 48),
    new THREE.MeshStandardMaterial({ color: 0x2f4b38, roughness: 0.92 }),
  );
  meadow.position.y = -0.26;
  scene.add(meadow);

  const plaza = new THREE.Mesh(
    new THREE.CylinderGeometry(5.6, 5.9, 0.14, 40),
    new THREE.MeshStandardMaterial({ color: 0x7f7567, roughness: 0.85 }),
  );
  plaza.position.y = 0.05;
  scene.add(plaza);

  const brassPlazaRing = new THREE.Mesh(
    new THREE.TorusGeometry(5.55, 0.07, 10, 48),
    new THREE.MeshStandardMaterial({ color: 0xcfa04c, roughness: 0.35, metalness: 0.82 }),
  );
  brassPlazaRing.rotation.x = Math.PI / 2;
  brassPlazaRing.position.y = 0.13;
  scene.add(brassPlazaRing);

  // =========================================================================
  // Walnut & Brushed Brass Mechanical Clock Tower
  // =========================================================================
  const walnutMat = new THREE.MeshStandardMaterial({ color: 0x4b2e1b, roughness: 0.58, metalness: 0.08 });
  const darkWalnutMat = new THREE.MeshStandardMaterial({ color: 0x331d10, roughness: 0.65, metalness: 0.08 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a84e, roughness: 0.26, metalness: 0.86 });
  const brightBrassMat = new THREE.MeshStandardMaterial({ color: 0xf0c76e, roughness: 0.22, metalness: 0.9 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xb9683d, roughness: 0.3, metalness: 0.84 });
  const patinaMat = new THREE.MeshStandardMaterial({ color: 0x3b7870, roughness: 0.55, metalness: 0.35 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x9aa8ba, roughness: 0.28, metalness: 0.85 });

  const towerGroup = new THREE.Group();
  scene.add(towerGroup);

  // Stepped stone + walnut plinth
  const stoneBase = new THREE.Mesh(
    new RoundedBoxGeometry(3.4, 0.65, 3.4, 3, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x676059, roughness: 0.82 }),
  );
  stoneBase.position.y = 0.38;
  towerGroup.add(stoneBase);

  // Lower walnut tower body with recessed pendulum bay (cleanly below dial)
  const lowerBody = new THREE.Mesh(new RoundedBoxGeometry(2.9, 1.55, 2.1, 3, 0.08), walnutMat);
  lowerBody.position.set(0, 1.32, -0.08);
  towerGroup.add(lowerBody);

  // Pendulum dark alcove + swinging brass pendulum
  const alcove = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 1.12, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x160f0a, roughness: 0.9 }),
  );
  alcove.position.set(0, 1.3, 0.95);
  towerGroup.add(alcove);

  const alcoveFrame = new THREE.Mesh(new RoundedBoxGeometry(1.24, 1.24, 0.08, 2, 0.04), brassMat);
  alcoveFrame.position.set(0, 1.3, 0.92);
  towerGroup.add(alcoveFrame);

  handles.pendulumPivot = new THREE.Group();
  handles.pendulumPivot.position.set(0, 1.82, 1.05);
  const pendRod = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.72, 8), brightBrassMat);
  pendRod.position.y = -0.36;
  const pendBob = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.07, 20), brightBrassMat);
  pendBob.rotation.x = Math.PI / 2;
  pendBob.position.y = -0.74;
  handles.pendulumPivot.add(pendRod, pendBob);
  towerGroup.add(handles.pendulumPivot);

  // Upper clock housing (wide enough to frame the circular dial cleanly with ZERO clipping)
  const upperBack = new THREE.Mesh(new RoundedBoxGeometry(3.45, 3.35, 1.05, 3, 0.08), walnutMat);
  upperBack.position.set(0, 3.72, -0.58);
  towerGroup.add(upperBack);

  // Side walnut walls outside the circular dial
  [-1.68, 1.68].forEach((sx) => {
    const side = new THREE.Mesh(new RoundedBoxGeometry(0.26, 3.35, 1.9, 2, 0.05), darkWalnutMat);
    side.position.set(sx, 3.72, -0.05);
    towerGroup.add(side);
  });

  // Top & bottom walnut/brass ledges strictly above (5.52) and below (2.02) the dial
  const cavityTop = new THREE.Mesh(new RoundedBoxGeometry(3.85, 0.28, 2.25, 3, 0.06), darkWalnutMat);
  cavityTop.position.set(0, 5.52, -0.02);
  const cavityBottom = new THREE.Mesh(new RoundedBoxGeometry(3.75, 0.22, 2.15, 3, 0.05), brassMat);
  cavityBottom.position.set(0, 2.02, -0.05);
  towerGroup.add(cavityTop, cavityBottom);

  // Decorative brass corner columns cleanly flanking the circular dial
  [[-1.74, 0.88], [1.74, 0.88], [-1.74, -0.96], [1.74, -0.96]].forEach(([cx, cz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 3.5, 10), brassMat);
    col.position.set(cx, 3.76, cz);
    towerGroup.add(col);
  });

  // Belfry cupola + swinging gilded brass bell
  const belfryBase = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.42, 0.28, 8), darkWalnutMat);
  belfryBase.position.set(0, 5.76, 0);
  towerGroup.add(belfryBase);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.15, 8), brassMat);
    post.position.set(Math.cos(a) * 0.94, 6.4, Math.sin(a) * 0.94);
    towerGroup.add(post);
  }

  handles.bellPivot = new THREE.Group();
  handles.bellPivot.position.set(0, 6.85, 0);
  const bellCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.56, 0.68, 20), brightBrassMat);
  bellCrown.position.y = -0.38;
  const bellClapper = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), brassMat);
  bellClapper.position.y = -0.74;
  handles.bellPivot.add(bellCrown, bellClapper);
  towerGroup.add(handles.bellPivot);

  // Patina copper spire roof
  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.52, 2.0, 8), patinaMat);
  spire.position.set(0, 7.95, 0);
  towerGroup.add(spire);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), brightBrassMat);
  finial.position.set(0, 9.02, 0);
  towerGroup.add(finial);

  // =========================================================================
  // Internal 3D Brass Gear Train (X-Ray Watchmaking Mechanism)
  // =========================================================================
  const gearGroup = new THREE.Group();
  gearGroup.position.set(0, DIAL_CENTER.y, 0.58);
  gearGroup.scale.setScalar(0.84);
  towerGroup.add(gearGroup);

  // Internal watchmaker's warm illumination
  handles.gearLight = new THREE.PointLight(0xffcb78, 0.55, 5.5);
  handles.gearLight.position.set(0, 0.15, 0.48);
  gearGroup.add(handles.gearLight);

  // Back brass movement plate
  const backPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(1.62, 1.62, 0.06, 32),
    new THREE.MeshStandardMaterial({ color: 0x261a10, roughness: 0.75, metalness: 0.35 }),
  );
  backPlate.rotation.x = Math.PI / 2;
  backPlate.position.z = -0.26;
  gearGroup.add(backPlate);

  // 1. Hour Wheel (40T, large satin brass, concentric, 1:12 ratio)
  handles.gears.hourWheel = createGearMesh(36, 0.96, 0.08, brassMat, 6);
  handles.gears.hourWheel.position.set(0, 0, 0.18);
  gearGroup.add(handles.gears.hourWheel);

  // 2. Center / Minute Wheel (24T, bright brass, 1 rev/hour)
  handles.gears.centerWheel = createGearMesh(24, 0.66, 0.09, brightBrassMat, 5);
  handles.gears.centerWheel.position.set(0, 0, 0.02);
  gearGroup.add(handles.gears.centerWheel);

  // 3. Motion Wheel (32T, warm copper, meshes with center pinion at 1:3)
  handles.gears.motionWheel = createGearMesh(28, 0.74, 0.09, copperMat, 5);
  handles.gears.motionWheel.position.set(-0.88, -0.58, 0.10);
  gearGroup.add(handles.gears.motionWheel);

  // 4. Fourth / Intermediate Wheel (22T, steel-silver, lower right)
  handles.gears.fourthWheel = createGearMesh(20, 0.56, 0.08, steelMat, 4);
  handles.gears.fourthWheel.position.set(0.86, -0.52, 0.06);
  gearGroup.add(handles.gears.fourthWheel);

  // 5. Escape Wheel (15T, bright brass, upper right, 1 rev/minute = 1:60)
  handles.gears.escapeWheel = createGearMesh(15, 0.48, 0.07, brightBrassMat, 3);
  handles.gears.escapeWheel.position.set(0.84, 0.64, 0.14);
  gearGroup.add(handles.gears.escapeWheel);

  // 6. Oscillating Balance Wheel with ruby jewel center (upper left)
  const balanceGroup = new THREE.Group();
  balanceGroup.position.set(-0.82, 0.66, 0.18);
  const balanceRim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 10, 28), brightBrassMat);
  const balanceBar = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.055, 0.04), brassMat);
  const rubyJewel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.09, 14),
    new THREE.MeshStandardMaterial({ color: 0xe62958, emissive: 0x6b0b22, roughness: 0.18, metalness: 0.2 }),
  );
  rubyJewel.rotation.x = Math.PI / 2;
  balanceGroup.add(balanceRim, balanceBar, rubyJewel);
  handles.gears.balanceWheel = balanceGroup;
  gearGroup.add(balanceGroup);

  // Steel arbors & decorative brass bridge
  const arborPositions = [[0, 0], [-0.88, -0.58], [0.86, -0.52], [0.84, 0.64], [-0.82, 0.66]];
  arborPositions.forEach(([ax, ay]) => {
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.56, 10), steelMat);
    pin.rotation.x = Math.PI / 2;
    pin.position.set(ax, ay, 0.05);
    gearGroup.add(pin);
  });

  // =========================================================================
  // 3D Mechanical Dial Face, Bezel, Studs, Elapsed Arc & Metallic Hands
  // =========================================================================
  const dialGroup = new THREE.Group();
  dialGroup.position.copy(DIAL_CENTER);
  towerGroup.add(dialGroup);

  // Sculpted outer brass bezel + 12 brass rivets
  const outerBezel = new THREE.Mesh(new THREE.TorusGeometry(DIAL_RADIUS + 0.08, 0.14, 16, 56), brassMat);
  dialGroup.add(outerBezel);

  const innerBezel = new THREE.Mesh(new THREE.TorusGeometry(DIAL_RADIUS - 0.04, 0.045, 12, 48), brightBrassMat);
  innerBezel.position.z = 0.06;
  dialGroup.add(innerBezel);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), brightBrassMat);
    rivet.position.set(Math.cos(a) * (DIAL_RADIUS + 0.08), Math.sin(a) * (DIAL_RADIUS + 0.08), 0.12);
    dialGroup.add(rivet);
  }

  // Dial canvas texture face (opacity animates down in X-Ray mode!)
  handles.dialCanvas = document.createElement('canvas');
  const dialRes = isSwiftShader ? 512 : 1024;
  handles.dialCanvas.width = dialRes;
  handles.dialCanvas.height = dialRes;
  handles.dialTexture = new THREE.CanvasTexture(handles.dialCanvas);
  handles.dialTexture.colorSpace = THREE.SRGBColorSpace;
  drawDialTexture(state.roman);

  handles.dialFaceMat = new THREE.MeshStandardMaterial({
    map: handles.dialTexture,
    roughness: 0.42,
    metalness: 0.06,
    transparent: true,
    opacity: 0.98,
    depthWrite: true,
  });
  handles.dialFaceMesh = new THREE.Mesh(new THREE.CircleGeometry(DIAL_RADIUS, 64), handles.dialFaceMat);
  handles.dialFaceMesh.position.z = 0.01;
  dialGroup.add(handles.dialFaceMesh);

  // 3D raised brass hour markers (12 radial bars)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const isCardinal = i % 3 === 0;
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(isCardinal ? 0.075 : 0.045, isCardinal ? 0.22 : 0.15, 0.045),
      brightBrassMat,
    );
    bar.position.set(Math.sin(a) * (DIAL_RADIUS * 0.85), Math.cos(a) * (DIAL_RADIUS * 0.85), 0.035);
    bar.rotation.z = -a;
    dialGroup.add(bar);
  }

  // 3D Elapsed Time Colored Sector Arc
  handles.elapsedArcMesh = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshBasicMaterial({
      color: 0x35d6c5,
      transparent: true,
      opacity: 0.46,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  handles.elapsedArcMesh.position.z = 0.045;
  handles.elapsedArcMesh.visible = false;
  dialGroup.add(handles.elapsedArcMesh);

  handles.elapsedPinMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xffc857 }),
  );
  handles.elapsedPinMesh.visible = false;
  dialGroup.add(handles.elapsedPinMesh);

  // Hour Hand (short, ornate dark-blued steel with gold collar)
  const hourMat = new THREE.MeshStandardMaterial({ color: 0x1d2b44, roughness: 0.24, metalness: 0.85 });
  handles.hourHandGroup = new THREE.Group();
  handles.hourHandGroup.position.z = 0.095;
  const hourBlade = new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.84, 0.045, 2, 0.015), hourMat);
  hourBlade.position.y = 0.31;
  const hourTip = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.23, 4), brightBrassMat);
  hourTip.position.y = 0.78;
  hourTip.rotation.y = Math.PI / 4;
  handles.hourHandGroup.add(hourBlade, hourTip);
  dialGroup.add(handles.hourHandGroup);

  // Minute Hand (long, sleek brass with crimson pointer tip & grab ring)
  const minMat = new THREE.MeshStandardMaterial({ color: 0x223656, roughness: 0.22, metalness: 0.86 });
  handles.minuteHandGroup = new THREE.Group();
  handles.minuteHandGroup.position.z = 0.145;
  const minBlade = new THREE.Mesh(new RoundedBoxGeometry(0.088, 1.24, 0.04, 2, 0.012), minMat);
  minBlade.position.y = 0.47;
  const minTip = new THREE.Mesh(
    new THREE.ConeGeometry(0.075, 0.24, 4),
    new THREE.MeshStandardMaterial({ color: 0xe64a3b, roughness: 0.3, metalness: 0.4 }),
  );
  minTip.position.y = 1.15;
  minTip.rotation.y = Math.PI / 4;
  const grabRing = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.026, 10, 20), brightBrassMat);
  grabRing.position.y = 0.90;
  handles.minuteHandGroup.add(minBlade, minTip, grabRing);
  dialGroup.add(handles.minuteHandGroup);

  // Second Hand (slim ruby-red needle)
  const secMat = new THREE.MeshStandardMaterial({ color: 0xf03e4d, roughness: 0.28, metalness: 0.4 });
  handles.secondHandGroup = new THREE.Group();
  handles.secondHandGroup.position.z = 0.185;
  const secBlade = new THREE.Mesh(new THREE.BoxGeometry(0.028, 1.46, 0.022), secMat);
  secBlade.position.y = 0.48;
  const secCounter = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 8, 16), secMat);
  secCounter.position.y = -0.32;
  handles.secondHandGroup.add(secBlade, secCounter);
  dialGroup.add(handles.secondHandGroup);

  // Center brass boss nut
  const centerNut = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.16, 18), brightBrassMat);
  centerNut.rotation.x = Math.PI / 2;
  centerNut.position.z = 0.17;
  dialGroup.add(centerNut);

  // =========================================================================
  // Miniature Town Cottages, School Bus, Pond, Trees & Lanterns
  // =========================================================================
  // Bakery (left front)
  scene.add(buildCottage({
    x: -4.4, z: 1.6, rotY: 0.62,
    w: 2.0, h: 1.5, d: 1.65,
    wallColor: 0xe6ccb0, roofColor: 0xb84a39, hasAwning: true,
  }));

  // Schoolhouse (right back)
  scene.add(buildCottage({
    x: 4.5, z: -1.4, rotY: -0.68,
    w: 2.25, h: 1.65, d: 1.7,
    wallColor: 0xd99b66, roofColor: 0x3b4d6b,
  }));

  // Yellow Miniature School Bus near school
  const busGroup = new THREE.Group();
  busGroup.position.set(3.2, 0.28, 1.35);
  busGroup.rotation.y = -0.45;
  const busBody = new THREE.Mesh(
    new RoundedBoxGeometry(1.15, 0.52, 0.56, 2, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xf2bd38, roughness: 0.42, metalness: 0.15 }),
  );
  busBody.position.y = 0.18;
  busGroup.add(busBody);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.85 });
  [[-0.35, -0.06, 0.28], [0.35, -0.06, 0.28], [-0.35, -0.06, -0.28], [0.35, -0.06, -0.28]].forEach(([wx, wy, wz]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 12), wheelMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, wy, wz);
    busGroup.add(wheel);
  });
  scene.add(busGroup);

  // Cozy Homes (left-back & right-front)
  scene.add(buildCottage({
    x: -4.8, z: -2.4, rotY: 0.95,
    w: 1.85, h: 1.4, d: 1.55,
    wallColor: 0xdcd4c0, roofColor: 0x5c4738,
  }));
  scene.add(buildCottage({
    x: 4.8, z: 2.3, rotY: -0.95,
    w: 1.75, h: 1.35, d: 1.45,
    wallColor: 0xc9d6df, roofColor: 0x8f4338,
  }));

  // Fishing Pond & Wooden Pier (front-left)
  const pond = new THREE.Mesh(
    new THREE.CylinderGeometry(1.55, 1.55, 0.06, 28),
    new THREE.MeshStandardMaterial({ color: 0x2d7da8, roughness: 0.18, metalness: 0.28 }),
  );
  pond.position.set(-2.9, 0.04, 4.4);
  scene.add(pond);

  const pier = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.08, 0.45),
    new THREE.MeshStandardMaterial({ color: 0x7a5130, roughness: 0.85 }),
  );
  pier.position.set(-1.95, 0.12, 4.15);
  pier.rotation.y = 0.3;
  scene.add(pier);

  // Pine Trees & Plaza Street Lanterns
  [[-6.6, -0.2, 1.15], [-3.1, -4.8, 1.25], [2.4, -4.9, 1.1], [6.8, 0.3, 1.2], [-6.1, 3.8, 0.95], [6.2, -3.5, 1.05]].forEach(
    ([tx, tz, sc]) => scene.add(buildTree(tx, tz, sc)),
  );
  [[-2.8, 2.3], [2.8, 2.3], [-2.5, -2.5], [2.5, -2.5]].forEach(([lx, lz]) => scene.add(buildLantern(lx, lz)));

  // =========================================================================
  // Direct 3D Dial Hand Dragging (Pointer Raycast on Dial Plane)
  // =========================================================================
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const dialPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -(DIAL_CENTER.z + 0.14));
  const hitPoint = new THREE.Vector3();
  let draggingHand = false;
  let lastDragAngle = 0;

  function getDialHit(ev) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    if (!raycaster.ray.intersectPlane(dialPlane, hitPoint)) return null;
    const dx = hitPoint.x - DIAL_CENTER.x;
    const dy = hitPoint.y - DIAL_CENTER.y;
    const dist = Math.hypot(dx, dy);
    const angle = Math.atan2(dx, dy); // 0 at 12 o'clock, +PI/2 at 3 o'clock
    return { dist, angle };
  }

  renderer.domElement.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0 || state.fastDayActive) return;
    const hit = getDialHit(ev);
    if (hit && hit.dist <= DIAL_RADIUS * 1.08 && hit.dist >= 0.15) {
      // Check if click is reasonably facing the front of the dial
      if (camera.position.z > DIAL_CENTER.z) {
        draggingHand = true;
        lastDragAngle = hit.angle;
        controls.enabled = false;
        setSpeed(0);
        renderer.domElement.setPointerCapture?.(ev.pointerId);
      }
    }
  });

  renderer.domElement.addEventListener('pointermove', (ev) => {
    if (!draggingHand) return;
    const hit = getDialHit(ev);
    if (!hit) return;
    let delta = hit.angle - lastDragAngle;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    lastDragAngle = hit.angle;

    // 2*PI rad = 60 minutes = 3600 seconds
    const deltaSeconds = (delta / (Math.PI * 2)) * 3600;
    state.totalSeconds = wrapDaySeconds(state.totalSeconds + deltaSeconds);
    syncAll();
  });

  function endDrag(ev) {
    if (!draggingHand) return;
    draggingHand = false;
    controls.enabled = true;
    // Snap cleanly to nearest whole minute on release for crisp readings
    state.totalSeconds = wrapDaySeconds(Math.round(state.totalSeconds / 60) * 60);
    playTick(760);
    syncAll();
    try { renderer.domElement.releasePointerCapture?.(ev.pointerId); } catch { /* ignore */ }
  }
  renderer.domElement.addEventListener('pointerup', endDrag);
  renderer.domElement.addEventListener('pointercancel', endDrag);

  window.addEventListener('resize', () => {
    if (!renderer || !camera) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    markDirty();
  });

  return true;
}

// =========================================================================
// Scene & UI Synchronization
// =========================================================================
function sync3DScene() {
  if (!scene) return;
  const hand = computeHandAngles(state.totalSeconds);
  const gears = computeGearAngles(state.totalSeconds);
  const sky = computeSkyState(state.totalSeconds / 60);

  if (handles.hourHandGroup) handles.hourHandGroup.rotation.z = -hand.hourAngle;
  if (handles.minuteHandGroup) handles.minuteHandGroup.rotation.z = -hand.minuteAngle;
  if (handles.secondHandGroup) handles.secondHandGroup.rotation.z = -hand.secondAngle;

  if (handles.gears.centerWheel) handles.gears.centerWheel.rotation.z = -gears.centerWheelAngle;
  if (handles.gears.motionWheel) handles.gears.motionWheel.rotation.z = -gears.motionWheelAngle;
  if (handles.gears.hourWheel) handles.gears.hourWheel.rotation.z = -gears.hourWheelAngle;
  if (handles.gears.escapeWheel) handles.gears.escapeWheel.rotation.z = -gears.escapeWheelAngle;
  if (handles.gears.fourthWheel) handles.gears.fourthWheel.rotation.z = -gears.fourthWheelAngle;
  if (handles.gears.balanceWheel) handles.gears.balanceWheel.rotation.z = gears.balanceWheelAngle;
  if (handles.pendulumPivot) handles.pendulumPivot.rotation.z = gears.pendulumAngle;

  // X-ray dial translucency & internal watchmaker light
  if (handles.dialFaceMat) {
    handles.dialFaceMat.opacity = state.xray ? 0.16 : 0.98;
    handles.dialFaceMat.depthWrite = !state.xray;
  }
  if (handles.gearLight) {
    handles.gearLight.intensity = state.xray ? 2.4 : 0.5;
  }

  // Sky dome, celestial bodies, lighting & glowing town windows
  updateSkyTexture(sky.skyTopHex, sky.skyHorizonHex);
  if (handles.sunGroup) {
    handles.sunGroup.position.set(sky.sunPos.x, sky.sunPos.y, sky.sunPos.z);
    handles.sunGroup.visible = sky.sunPos.y > -2.5;
  }
  if (handles.moonGroup) {
    handles.moonGroup.position.set(sky.moonPos.x, sky.moonPos.y, sky.moonPos.z);
    handles.moonGroup.visible = sky.moonPos.y > -2.5;
  }
  if (handles.starsPoints) {
    handles.starsPoints.material.opacity = sky.starOpacity * 0.92;
    handles.starsPoints.visible = sky.starOpacity > 0.04;
  }
  if (handles.hemiLight) handles.hemiLight.intensity = sky.ambientIntensity;
  if (handles.sunLight) {
    handles.sunLight.intensity = sky.sunIntensity;
    handles.sunLight.color.setHex(sky.sunColorHex);
    handles.sunLight.position.set(sky.sunPos.x * 0.7, Math.max(2, sky.sunPos.y), 8);
  }
  if (handles.moonLight) handles.moonLight.intensity = sky.moonIntensity;

  const winGlow = 0.08 + sky.windowGlow * 1.35;
  handles.windowMats.forEach((m) => { m.emissiveIntensity = winGlow; });
  const lantGlow = 0.12 + sky.windowGlow * 1.45;
  handles.lanternMats.forEach((m) => { m.emissiveIntensity = lantGlow; });

  updateElapsedArcGeometry();
  markDirty();
}

function syncUI() {
  const dict = I18N[state.lang];
  const t = decomposeTime(state.totalSeconds);
  const digitalShort = formatDigital(state.totalSeconds, { is24h: state.is24h, showSeconds: false, lang: state.lang });
  const digitalFull = formatDigital(state.totalSeconds, { is24h: state.is24h, showSeconds: true, lang: state.lang });
  const spoken = formatSpokenTime(state.totalSeconds, state.lang);

  dom.hudTime.textContent = digitalShort;
  dom.hudPhase.textContent = `${dict.phaseNames[t.phase]} · ${t.period}`;
  if (state.mode === 'elapsed') {
    const el = computeElapsed(state.elapsedStartMin, t.totalMinutes);
    dom.hudRatio.textContent = `+${el.elapsedMinutes}m`;
    dom.elapsedReadout.textContent = dict.elapsedReadout(el.hours, el.minutes);
  } else {
    dom.hudRatio.textContent = state.xray ? '1:12 · X-RAY' : '1:12 · 1:60';
  }

  dom.exploreDigital.textContent = digitalFull;
  dom.exploreSpoken.textContent = spoken;
  dom.spokenMini.textContent = spoken;
  dom.timeSlider.value = String(t.totalMinutes);

  // Toggles active styling
  dom.xrayToggle.classList.toggle('is-active', state.xray);
  dom.xrayToggle.setAttribute('aria-pressed', String(state.xray));
  dom.numeralToggle.classList.toggle('is-active', state.roman);
  dom.numeralToggle.setAttribute('aria-pressed', String(state.roman));
  dom.numeralToggle.querySelector('span').textContent = state.roman ? dict.roman : dict.arabic;
  dom.formatToggle.classList.toggle('is-active', state.is24h);
  dom.formatToggle.setAttribute('aria-pressed', String(state.is24h));
  dom.formatToggle.querySelector('span').textContent = state.is24h ? dict.fmt24 : dict.fmt12;
}

function renderOrderCard() {
  const dict = I18N[state.lang];
  const order = TOWN_ORDERS[state.orderIdx];
  const copy = order[state.lang];
  dom.orderIndexLabel.textContent = dict.orderRound(state.orderIdx + 1, TOWN_ORDERS.length);
  dom.orderAvatar.textContent = order.face;
  dom.orderTitle.textContent = copy.action;
  dom.orderSub.textContent = `${order.emoji} ${copy.activity}`;
  dom.orderTargetBadge.textContent = formatDigital(order.target * 60, { is24h: state.is24h, lang: state.lang });
  dom.orderSpoken.textContent = dict.orderTargetLine(formatSpokenTime(order.target * 60, state.lang));

  dom.orderDots.innerHTML = TOWN_ORDERS.map((o, idx) => {
    const cls = [
      idx === state.orderIdx ? 'is-active' : '',
      state.solvedOrders.has(o.id) ? 'is-solved' : '',
    ].filter(Boolean).join(' ');
    return `<span class="${cls}"></span>`;
  }).join('');
}

function renderElapsedCard() {
  const dict = I18N[state.lang];
  const ch = ELAPSED_CHALLENGES[state.elapsedIdx];
  const copy = ch[state.lang];
  dom.elapsedIndexLabel.textContent = dict.elapsedRound(state.elapsedIdx + 1, ELAPSED_CHALLENGES.length);
  dom.elapsedEmoji.textContent = ch.emoji;
  dom.elapsedTitle.textContent = copy.title;
  dom.elapsedDeltaBadge.textContent = dict.elapsedDeltaText(ch.deltaMinutes);
  dom.elapsedPrompt.textContent = copy.prompt;

  dom.elapsedDots.innerHTML = ELAPSED_CHALLENGES.map((c, idx) => {
    const cls = [
      idx === state.elapsedIdx ? 'is-active' : '',
      state.solvedElapsed.has(c.id) ? 'is-solved' : '',
    ].filter(Boolean).join(' ');
    return `<span class="${cls}"></span>`;
  }).join('');
}

function setFeedback(elBox, elText, message, tone = '') {
  elText.textContent = message;
  elBox.classList.remove('is-ok', 'is-warn');
  if (tone) elBox.classList.add(tone);
}

function syncAll() {
  sync3DScene();
  syncUI();
}

// =========================================================================
// Mode, Orders, Elapsed, Speed & Camera Controls
// =========================================================================
function setMode(mode) {
  state.mode = mode;
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    const active = btn.dataset.mode === mode;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  dom.ordersSection.hidden = mode !== 'orders';
  dom.elapsedSection.hidden = mode !== 'elapsed';
  dom.exploreSection.hidden = mode !== 'explore';

  if (mode === 'orders') {
    loadOrder(state.orderIdx);
  } else if (mode === 'elapsed') {
    loadElapsed(state.elapsedIdx);
  } else {
    syncAll();
  }
}

function loadOrder(idx) {
  state.orderIdx = ((idx % TOWN_ORDERS.length) + TOWN_ORDERS.length) % TOWN_ORDERS.length;
  state.totalSeconds = TOWN_ORDERS[state.orderIdx].start * 60;
  setSpeed(0);
  renderOrderCard();
  setFeedback(dom.feedbackBox, dom.feedbackText, I18N[state.lang].fbDefault);
  syncAll();
}

function loadElapsed(idx) {
  state.elapsedIdx = ((idx % ELAPSED_CHALLENGES.length) + ELAPSED_CHALLENGES.length) % ELAPSED_CHALLENGES.length;
  const ch = ELAPSED_CHALLENGES[state.elapsedIdx];
  state.elapsedStartMin = ch.start;
  state.totalSeconds = ch.start * 60;
  setSpeed(0);
  renderElapsedCard();
  setFeedback(dom.elapsedFeedback, dom.elapsedFeedbackText, I18N[state.lang].fbElapsedDefault);
  syncAll();
}

function setSpeed(spd) {
  state.speed = spd;
  state.fastDayActive = false;
  document.querySelectorAll('.speed-btn[data-speed]').forEach((btn) => {
    btn.classList.toggle('is-active', Number(btn.dataset.speed) === spd);
  });
  dom.fastDayBtn.classList.remove('is-active');
  markDirty();
}

function startFastDay() {
  state.speed = 0;
  state.fastDayActive = true;
  state.fastDayRemaining = MINUTES_PER_DAY * 60;
  document.querySelectorAll('.speed-btn[data-speed]').forEach((btn) => btn.classList.remove('is-active'));
  dom.fastDayBtn.classList.add('is-active');
  dom.statusText.textContent = I18N[state.lang].toastFastDay;
  markDirty();
}

function setCameraView(viewKey) {
  const preset = CAMERA_PRESETS[viewKey];
  if (!preset) return;
  state.view = viewKey;
  handles.camTargetPos.copy(preset.pos);
  handles.camTargetLook.copy(preset.target);
  handles.camAnimating = true;
  document.querySelectorAll('.view-pill').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.view === viewKey);
  });
  markDirty();
}

function applyLanguage(lang) {
  state.lang = lang === 'en' ? 'en' : 'zh';
  const dict = I18N[state.lang];
  document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
  document.title = dict.doc;
  dom.langBtn.textContent = state.lang === 'zh' ? 'EN' : '中文';

  document.querySelectorAll('[data-t]').forEach((el) => {
    const key = el.dataset.t;
    if (typeof dict[key] === 'string') el.textContent = dict[key];
  });

  dom.demoBtn.querySelector('span').textContent = state.demoActive ? dict.demoStop : dict.demoStart;
  dom.statusText.textContent = dict.toastDefault;
  renderOrderCard();
  renderElapsedCard();
  if (state.demoActive) renderDemoCard();
  syncUI();
}

function applyTheme(theme) {
  state.theme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = state.theme;
  dom.themeBtn.textContent = state.theme === 'dark' ? '☀️' : '🌙';
}

function updateSoundBtn() {
  dom.soundBtn.textContent = state.muted ? '🔇' : '🔊';
  dom.soundBtn.setAttribute('aria-pressed', String(!state.muted));
}

// =========================================================================
// 5-Step Bilingual Guided Demo (kidslab-3d standard)
// =========================================================================
let demoTimer = null;

function clearDemoTimer() {
  if (demoTimer) {
    clearTimeout(demoTimer);
    demoTimer = null;
  }
}

function scheduleDemoAdvance() {
  clearDemoTimer();
  if (!state.demoActive || !state.demoAuto) return;
  // Schedule only after two animation frames so initial render paints smoothly
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (!state.demoActive || !state.demoAuto) return;
      demoTimer = setTimeout(() => {
        if (!state.demoActive || !state.demoAuto) return;
        if (state.demoStep < 4) {
          applyDemoStep(state.demoStep + 1);
        } else {
          stopDemo();
        }
      }, DEMO_STEP_MS);
    });
  });
}

function renderDemoCard() {
  const dict = I18N[state.lang];
  const step = dict.demoSteps[state.demoStep];
  dom.demoBadge.textContent = state.lang === 'zh'
    ? `步骤 ${state.demoStep + 1} / 5`
    : `Step ${state.demoStep + 1} / 5`;
  dom.demoTitle.textContent = step.title;
  dom.demoWhatText.textContent = step.what;
  dom.demoPlayText.textContent = step.play;
  dom.demoAutoLabel.textContent = state.demoAuto ? dict.demoAuto : dict.demoPaused;
  dom.demoPrevBtn.disabled = state.demoStep === 0;
  dom.demoNextBtn.textContent = state.demoStep === 4 ? dict.demoFinish : dict.demoNext;

  const spans = dom.demoDots.querySelectorAll('span');
  spans.forEach((sp, i) => {
    sp.classList.toggle('is-active', i === state.demoStep);
    sp.classList.toggle('is-done', i < state.demoStep);
  });
}

function applyDemoStep(stepIdx) {
  state.demoStep = Math.max(0, Math.min(4, stepIdx));
  if (state.demoStep === 0) {
    state.xray = false;
    state.roman = false;
    drawDialTexture(false);
    state.totalSeconds = 8 * 3600; // 08:00 crisp morning
    setSpeed(1);
    setCameraView('town');
  } else if (state.demoStep === 1) {
    state.xray = true;
    state.roman = false;
    drawDialTexture(false);
    state.totalSeconds = 10 * 3600 + 10 * 60; // classic watchmaker 10:10
    setSpeed(60);
    setCameraView('gears');
  } else if (state.demoStep === 2) {
    state.xray = false;
    state.roman = true;
    drawDialTexture(true);
    state.totalSeconds = 7 * 3600; // 07:00 bakery
    state.bellEnergy = 1.0;
    setSpeed(0);
    setCameraView('dial');
  } else if (state.demoStep === 3) {
    state.xray = false;
    state.roman = false;
    drawDialTexture(false);
    state.elapsedStartMin = 480; // 08:00
    state.totalSeconds = 510 * 60; // 08:30 (+30m glowing sector arc)
    setSpeed(0);
    setCameraView('dial');
  } else if (state.demoStep === 4) {
    state.xray = false;
    state.roman = false;
    drawDialTexture(false);
    state.totalSeconds = 18 * 3600 + 15 * 60; // dusk transitioning to glowing night
    setSpeed(360);
    setCameraView('sky');
  }
  renderDemoCard();
  syncAll();
  scheduleDemoAdvance();
}

function startDemo() {
  if (state.demoActive) {
    stopDemo();
    return;
  }
  // Auto-close mobile drawer so demo card is never obscured
  dom.controlPanel.classList.remove('is-open');
  dom.panelToggleBtn.setAttribute('aria-expanded', 'false');

  state.demoSavedState = {
    mode: state.mode,
    orderIdx: state.orderIdx,
    elapsedIdx: state.elapsedIdx,
    totalSeconds: state.totalSeconds,
    elapsedStartMin: state.elapsedStartMin,
    xray: state.xray,
    roman: state.roman,
    speed: state.speed,
    view: state.view,
  };
  state.demoActive = true;
  state.demoAuto = true;
  dom.demoCard.hidden = false;
  dom.demoBtn.classList.add('is-active');
  dom.demoBtn.querySelector('span').textContent = I18N[state.lang].demoStop;
  applyDemoStep(0);
}

function stopDemo() {
  if (!state.demoActive) return;
  clearDemoTimer();
  state.demoActive = false;
  dom.demoCard.hidden = true;
  dom.demoBtn.classList.remove('is-active');
  dom.demoBtn.querySelector('span').textContent = I18N[state.lang].demoStart;

  if (state.demoSavedState) {
    const s = state.demoSavedState;
    state.mode = s.mode;
    state.orderIdx = s.orderIdx;
    state.elapsedIdx = s.elapsedIdx;
    state.totalSeconds = s.totalSeconds;
    state.elapsedStartMin = s.elapsedStartMin;
    state.xray = s.xray;
    state.roman = s.roman;
    drawDialTexture(state.roman);
    setSpeed(s.speed);
    setCameraView(s.view);
    state.demoSavedState = null;
  }
  syncAll();
}

// =========================================================================
// Event Wiring
// =========================================================================
function bindEvents() {
  dom.demoBtn.addEventListener('click', startDemo);
  dom.demoCloseBtn.addEventListener('click', stopDemo);
  dom.demoPrevBtn.addEventListener('click', () => {
    state.demoAuto = false;
    clearDemoTimer();
    applyDemoStep(state.demoStep - 1);
  });
  dom.demoNextBtn.addEventListener('click', () => {
    state.demoAuto = false;
    clearDemoTimer();
    if (state.demoStep >= 4) stopDemo();
    else applyDemoStep(state.demoStep + 1);
  });

  dom.soundBtn.addEventListener('click', () => {
    state.muted = !state.muted;
    try { localStorage.setItem(SOUND_KEY, state.muted ? '1' : '0'); } catch { /* ignore */ }
    updateSoundBtn();
    if (!state.muted) playTick(920);
  });

  dom.themeBtn.addEventListener('click', () => {
    const next = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    if (window.cool?.preferences?.setTheme) window.cool.preferences.setTheme(next);
    else { try { localStorage.setItem('kidslab.theme', next); } catch { /* ignore */ } }
  });

  dom.langBtn.addEventListener('click', () => {
    const next = state.lang === 'zh' ? 'en' : 'zh';
    applyLanguage(next);
    if (window.cool?.preferences?.setLang) window.cool.preferences.setLang(next);
    else { try { localStorage.setItem('kidslab.lang', next); } catch { /* ignore */ } }
  });

  dom.panelToggleBtn.addEventListener('click', () => {
    const open = dom.controlPanel.classList.toggle('is-open');
    dom.panelToggleBtn.setAttribute('aria-expanded', String(open));
  });

  // Mode tabs
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => setMode(btn.dataset.mode));
  });

  // Camera presets
  document.querySelectorAll('.view-pill').forEach((btn) => {
    btn.addEventListener('click', () => setCameraView(btn.dataset.view));
  });

  // Orders controls
  dom.prevOrderBtn.addEventListener('click', () => loadOrder(state.orderIdx - 1));
  dom.nextOrderBtn.addEventListener('click', () => loadOrder(state.orderIdx + 1));
  dom.resetBtn.addEventListener('click', () => loadOrder(state.orderIdx));
  dom.hintBtn.addEventListener('click', () => {
    const order = TOWN_ORDERS[state.orderIdx];
    setFeedback(dom.feedbackBox, dom.feedbackText, `💡 ${order[state.lang].hint}`, 'is-warn');
  });
  dom.checkBtn.addEventListener('click', () => {
    const dict = I18N[state.lang];
    const order = TOWN_ORDERS[state.orderIdx];
    const curMin = Math.round(state.totalSeconds / 60);
    const res = evaluateTimeMatch(curMin, order.target, { matchPeriod: state.is24h, toleranceMin: 0 });
    state.bellEnergy = 1.0;
    markDirty();

    if (res.status === 'exact') {
      state.solvedOrders.add(order.id);
      saveProgress();
      renderOrderCard();
      playBellChime(true);
      setFeedback(dom.feedbackBox, dom.feedbackText, dict.fbExact(order[state.lang].win), 'is-ok');
    } else if (res.status === 'wrongPeriod') {
      playBellChime(false);
      setFeedback(dom.feedbackBox, dom.feedbackText, dict.fbWrongPeriod, 'is-warn');
    } else if (res.status === 'close') {
      playBellChime(false);
      setFeedback(dom.feedbackBox, dom.feedbackText, dict.fbClose(res.direction), 'is-warn');
    } else if (res.status === 'wrongHour') {
      playBellChime(false);
      setFeedback(dom.feedbackBox, dom.feedbackText, dict.fbWrongHour(res.direction), 'is-warn');
    } else {
      playBellChime(false);
      setFeedback(dom.feedbackBox, dom.feedbackText, dict.fbFar, 'is-warn');
    }
  });

  // Elapsed controls
  dom.prevElapsedBtn.addEventListener('click', () => loadElapsed(state.elapsedIdx - 1));
  dom.nextElapsedBtn.addEventListener('click', () => loadElapsed(state.elapsedIdx + 1));
  dom.resetElapsedBtn.addEventListener('click', () => loadElapsed(state.elapsedIdx));
  dom.checkElapsedBtn.addEventListener('click', () => {
    const dict = I18N[state.lang];
    const ch = ELAPSED_CHALLENGES[state.elapsedIdx];
    const curMin = Math.round(state.totalSeconds / 60);
    const el = computeElapsed(ch.start, curMin);
    state.bellEnergy = 0.9;
    markDirty();

    if (el.elapsedMinutes === ch.deltaMinutes) {
      state.solvedElapsed.add(ch.id);
      saveProgress();
      renderElapsedCard();
      playBellChime(true);
      setFeedback(dom.elapsedFeedback, dom.elapsedFeedbackText, dict.fbElapsedWin(ch.deltaMinutes), 'is-ok');
    } else {
      playBellChime(false);
      setFeedback(dom.elapsedFeedback, dom.elapsedFeedbackText, dict.fbElapsedTry(el.elapsedMinutes, ch.deltaMinutes), 'is-warn');
    }
  });

  // Step buttons (-1h..+1h)
  document.querySelectorAll('.step-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const delta = Number(btn.dataset.delta || 0);
      setSpeed(0);
      state.totalSeconds = addMinutesToSeconds(state.totalSeconds, delta);
      playTick(delta > 0 ? 860 : 640);
      syncAll();
    });
  });

  // 24h Day/Night slider
  dom.timeSlider.addEventListener('input', () => {
    setSpeed(0);
    state.totalSeconds = wrapDaySeconds(Number(dom.timeSlider.value) * 60);
    syncAll();
  });

  // Mechanism & display toggles
  dom.xrayToggle.addEventListener('click', () => {
    state.xray = !state.xray;
    if (state.xray && state.view === 'town') setCameraView('gears');
    playTick(state.xray ? 1040 : 720);
    syncAll();
  });

  dom.numeralToggle.addEventListener('click', () => {
    state.roman = !state.roman;
    drawDialTexture(state.roman);
    playTick(820);
    syncAll();
  });

  dom.formatToggle.addEventListener('click', () => {
    state.is24h = !state.is24h;
    renderOrderCard();
    syncUI();
  });

  // Speed buttons & Fast Day
  document.querySelectorAll('.speed-btn[data-speed]').forEach((btn) => {
    btn.addEventListener('click', () => setSpeed(Number(btn.dataset.speed)));
  });
  dom.fastDayBtn.addEventListener('click', startFastDay);
}

// =========================================================================
// Main Animation Loop (Real deltaTime, document.hidden pause, idle-aware)
// =========================================================================
let rafId = null;
let lastTs = 0;
let lastRenderTs = 0;

function tick(ts) {
  rafId = null;
  if (document.hidden) return;
  if (isSwiftShader && lastRenderTs && (ts - lastRenderTs) < 55) {
    rafId = requestAnimationFrame(tick);
    return;
  }
  const dt = lastTs ? Math.min((ts - lastTs) / 1000, 0.1) : 0.016;
  lastTs = ts;

  let activeMotion = false;

  if (state.fastDayActive) {
    const stepSec = dt * 11520; // Full 24h in ~7.5 seconds
    const advance = Math.min(stepSec, state.fastDayRemaining);
    state.totalSeconds = wrapDaySeconds(state.totalSeconds + advance);
    state.fastDayRemaining -= advance;
    activeMotion = true;
    if (state.fastDayRemaining <= 0) {
      state.fastDayActive = false;
      dom.fastDayBtn.classList.remove('is-active');
      document.querySelector('.speed-btn[data-speed="0"]')?.classList.add('is-active');
      dom.statusText.textContent = I18N[state.lang].toastDayDone;
      playBellChime(true);
    }
    syncAll();
  } else if (state.speed > 0) {
    state.totalSeconds = wrapDaySeconds(state.totalSeconds + dt * state.speed);
    activeMotion = true;
    syncAll();
  }

  // Bell ringing decay animation
  if (state.bellEnergy > 0.02 && handles.bellPivot) {
    handles.bellPivot.rotation.z = Math.sin(ts * 0.018) * 0.38 * state.bellEnergy;
    state.bellEnergy *= Math.pow(0.08, dt);
    if (state.bellEnergy <= 0.02) {
      state.bellEnergy = 0;
      handles.bellPivot.rotation.z = 0;
    }
    activeMotion = true;
    needsRender = true;
  }

  // Smooth camera preset transition
  if (handles.camAnimating && camera && controls) {
    const alpha = isSwiftShader ? 1 : (1 - Math.exp(-dt * 8.5));
    camera.position.lerp(handles.camTargetPos, alpha);
    controls.target.lerp(handles.camTargetLook, alpha);
    if (camera.position.distanceTo(handles.camTargetPos) < 0.06 && controls.target.distanceTo(handles.camTargetLook) < 0.06) {
      camera.position.copy(handles.camTargetPos);
      controls.target.copy(handles.camTargetLook);
      handles.camAnimating = false;
    } else {
      activeMotion = true;
    }
    needsRender = true;
  }

  if (controls && renderer && scene && camera) {
    const prevPos = camera.position.clone();
    controls.update();
    if (camera.position.distanceToSquared(prevPos) > 1e-8) {
      needsRender = true;
      activeMotion = true;
    }
    if (needsRender) {
      renderer.render(scene, camera);
      lastRenderTs = ts;
      needsRender = false;
    }
  }

  // Keep looping if actively moving, otherwise idle cleanly until next interaction
  if (activeMotion || needsRender) {
    rafId = requestAnimationFrame(tick);
  }
}

function wakeLoop() {
  if (!rafId && !document.hidden) {
    lastTs = 0;
    rafId = requestAnimationFrame(tick);
  }
}

// Wrap markDirty so any scene change wakes the render loop
const _origMarkDirty = markDirty;
function markDirtyAndWake() {
  _origMarkDirty();
  wakeLoop();
}
// Override pointer/control triggers
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  } else {
    lastTs = 0;
    markDirtyAndWake();
  }
});

// Boot
applyTheme(state.theme);
updateSoundBtn();
const hasWebGL = initThreeScene();
if (hasWebGL && controls) {
  controls.addEventListener('change', markDirtyAndWake);
  controls.addEventListener('start', () => { handles.camAnimating = false; wakeLoop(); });
}
bindEvents();
applyLanguage(state.lang);
loadOrder(0);
markDirtyAndWake();

// Ensure any button click or input wakes the loop cleanly
document.addEventListener('click', wakeLoop, { passive: true });
document.addEventListener('input', wakeLoop, { passive: true });
document.addEventListener('pointermove', () => { if (needsRender) wakeLoop(); }, { passive: true });
