import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import {
  SYNODIC_MONTH,
  PHASES,
  CHALLENGE_POOL,
  normalizeDay,
  computeSnapshot,
  evaluateChallenge,
  formatLogEntry,
  serializeLogs,
  deserializeLogs,
} from './model.mjs';

const LOG_STORAGE_KEY = 'kidslab.wolf-calendar.logs.v1';

const I18N = {
  zh: {
    docTitle: '🌕 月相狼历 · KidsLab',
    back: '返回平台',
    title: '月相狼历',
    demoStart: '完整演示',
    demoStop: '退出演示',
    controls: '观月控制台',
    nogl: '当前环境不支持 WebGL 3D 渲染，仍可使用右侧地球视角月相窗与时间轴探索月相圆缺、潮汐与月食。',
    hudPhase: '当前月相',
    hudIllum: '亮面比例',
    hudLunar: '农历 / 朔望日',
    hudTide: '海洋潮汐',
    hudEclipse: '天象警报',
    viewOblique: '🌌 斜侧全景',
    viewTop: '🛰 轨道俯视',
    viewMoon: '🌔 月球特写',
    viewWolf: '🐺 小狼仰望',
    earthWindowTitle: '🌲 小狼抬头看月亮 · 地球视角窗',
    riseLabel: '月出',
    transitLabel: '中天',
    setLabel: '月落',
    timelineTitle: '朔望月时间轴（29.53 天）',
    play: '公转',
    pause: '暂停',
    markNew: '初一 新月',
    markFull: '十五 满月',
    markEnd: '三十 朔',
    p_new: '新月',
    p_waxing_crescent: '峨眉月',
    p_first_quarter: '上弦月',
    p_waxing_gibbous: '盈凸月',
    p_full: '满月',
    p_waning_gibbous: '亏凸月',
    p_last_quarter: '下弦月',
    p_waning_crescent: '残月',
    scienceTools: '天文透视与轨道倾角',
    toggleRays: '☀️ 平行阳光射线与地球本影锥',
    toggleAlign: '🔴 对齐黄白道（0° 演示月食/日食）',
    toggleTide: '🌊 海洋潮汐椭球壳',
    noteTilted: '当前开启真实 5.14° 白道倾角（3D 中适度放大）：满月时月球从地球本影锥上方/下方掠过，所以月相不是地球影子挡住的！',
    noteAligned: '已将白道与黄道对齐为 0°：满月（第 14.8 天）会钻入地球本影锥变铜红血月，新月（第 0 天）会触发日食！',
    challengeTitle: '🎯 月相猜猜看挑战',
    challengeIdle: '点击开始，帮小狼把月球拖到指定月相位置！',
    challengeStart: '开始挑战',
    challengeNext: '换一题',
    challengeCheck: '让小狼检验',
    challengeHiddenPhase: '❓ 猜猜看模式',
    challengeWin: '答对啦！小狼给你竖起大拇指 🐾',
    challengeRetry: '还差一点点，看看右侧地球视角窗的亮面形状再调调吧！',
    logTitle: '📒 小狼观月日历',
    recordLog: '+ 记录今晚',
    clearLogs: '清空',
    logEmpty: '还没有观测记录，切到喜欢的月相点「记录今晚」吧。',
    demoWhat: '这是什么',
    demoPlay: '怎么玩',
    demoPrev: '← 上一步',
    demoNext: '下一步 →',
    demoDone: '开始自由探索 ✨',
    demoHintAuto: '自动播放中 · 点击画面可自由探索',
    demoHintManual: '手动步进中 · 点击下一步继续',
    demoStepOf: (i, n) => `步骤 ${i} / ${n}`,
    wolfEclipseLunar: '哇啊！月亮钻进地球影子变成铜红血月啦！🔴🐺',
    wolfEclipseSolar: '白昼变黑夜！月球刚好把太阳挡住发生日食啦！🌑✨',
    demoSteps: [
      {
        title: '1. 欢迎来到 3D 日地月星空观测台！',
        what: '月亮自己不发光，左侧太阳永远只照亮它朝向太阳的一半。现在是农历初一「新月」，月球在太阳和地球之间，亮面完全背对着我们。',
        play: '看看左侧金色平行阳光与右侧「地球视角窗」：亮面比例 0%，小狼正趁黑溜进城买薯片！',
      },
      {
        title: '2. 上弦月（初七八）：从侧面看一半亮、一半暗！',
        what: '月球绕地球走过四分之一圈（第 7.4 天），地球从侧面望向月球，正好看见右半边亮、左半边暗（50%）。',
        play: '同时对比 3D 轨道上的月球昼夜分界线与右侧地球视角窗，是不是严丝合缝？此时海洋也是「上下弦小潮」。',
      },
      {
        title: '3. 满月狼历之夜（十五）与朔望大潮！',
        what: '第 14.8 天月球走到地球背向太阳的一侧，被照亮的整张脸 100% 面向地球！日地月近似排成一线，引潮力叠加拉长海洋潮汐壳形成「朔望大潮」。',
        play: '听！满月之夜小狼在森林里仰头开嚎叫音乐会，地球周围的青蓝色海洋潮汐壳也明显鼓了起来。',
      },
      {
        title: '4. 揭秘经典误区：月相不是地球影子，对齐才会红月亮！',
        what: '我们把 5.14° 白道倾角临时归零对齐黄道：满月瞬间钻入淡紫色的地球本影锥，地球大气把红光折射到月面形成「月全食 · 铜红血月」！',
        play: '平时因为月球轨道倾斜 5.14°，满月会从地影上方或下方安全掠过，所以月相圆缺绝不是地球影子挡住的！',
      },
      {
        title: '5. 切到小狼仰望视角：换你当小小天文学家！',
        what: '我们已经恢复真实 5.14° 轨道倾角，并飞到地球森林小山丘上和小狼一起仰望星空中的真实 3D 月球！',
        play: '点完成或任意拖动时间轴、切换 8 大月相、开启「月相猜猜看挑战」，或者记录你的专属观月日历吧！',
      },
    ],
  },
  en: {
    docTitle: '🌕 Werewolf Moon Calendar · KidsLab',
    back: 'Platform',
    title: 'Werewolf Moon Calendar',
    demoStart: 'Guided Demo',
    demoStop: 'Exit Demo',
    controls: 'Controls',
    nogl: 'WebGL 3D is unavailable here, but you can still explore Moon phases, tides, and eclipses with the Earth-View window and timeline.',
    hudPhase: 'Moon Phase',
    hudIllum: 'Illumination',
    hudLunar: 'Lunar / Synodic Day',
    hudTide: 'Ocean Tide',
    hudEclipse: 'Eclipse Alert',
    viewOblique: '🌌 Oblique',
    viewTop: '🛰 Top Orbit',
    viewMoon: '🌔 Moon Close-up',
    viewWolf: '🐺 Wolf Sky View',
    earthWindowTitle: '🌲 Wolf Looking Up · Earth-View Window',
    riseLabel: 'Rise',
    transitLabel: 'Transit',
    setLabel: 'Set',
    timelineTitle: 'Synodic Month Timeline (29.53 d)',
    play: 'Orbit',
    pause: 'Pause',
    markNew: 'Day 1 New',
    markFull: 'Day 15 Full',
    markEnd: 'Day 30 New',
    p_new: 'New',
    p_waxing_crescent: 'Wax Cres.',
    p_first_quarter: 'First Qtr.',
    p_waxing_gibbous: 'Wax Gib.',
    p_full: 'Full',
    p_waning_gibbous: 'Wan Gib.',
    p_last_quarter: 'Last Qtr.',
    p_waning_crescent: 'Wan Cres.',
    scienceTools: 'Rays, Tilt & Tides',
    toggleRays: '☀️ Parallel Sun Rays & Earth Umbra',
    toggleAlign: '🔴 Align Orbits (0° Eclipse Demo)',
    toggleTide: '🌊 Ocean Tidal Bulge Shell',
    noteTilted: 'Real 5.14° lunar orbit tilt (exaggerated in 3D): Full Moons pass above/below Earth’s shadow — phases are NOT caused by Earth’s shadow!',
    noteAligned: 'Orbits aligned at 0°: Full Moon (Day 14.8) dives into Earth’s umbra for a copper-red Blood Moon; New Moon (Day 0) triggers a Solar Eclipse!',
    challengeTitle: '🎯 Moon Phase Challenge',
    challengeIdle: 'Start a challenge and move the Moon to the phase the wolf needs!',
    challengeStart: 'Start Challenge',
    challengeNext: 'Next Quest',
    challengeCheck: 'Ask the Wolf',
    challengeHiddenPhase: '❓ Mystery Phase',
    challengeWin: 'Spot on! The wolf gives you a happy paw-five 🐾',
    challengeRetry: 'Almost there — check the Earth-View window shape and try again!',
    logTitle: '📒 Wolf Moon Log',
    recordLog: '+ Log Tonight',
    clearLogs: 'Clear',
    logEmpty: 'No entries yet. Pick a favorite Moon phase and click "+ Log Tonight".',
    demoWhat: 'What is this',
    demoPlay: 'How to play',
    demoPrev: '← Prev',
    demoNext: 'Next →',
    demoDone: 'Explore Freely ✨',
    demoHintAuto: 'Auto-playing · Interact anytime to take over',
    demoHintManual: 'Manual step · Click Next to continue',
    demoStepOf: (i, n) => `Step ${i} / ${n}`,
    wolfEclipseLunar: 'Whoa! The Moon entered Earth’s shadow and turned copper red! 🔴🐺',
    wolfEclipseSolar: 'Day turns to night — the Moon is blocking the Sun! 🌑✨',
    demoSteps: [
      {
        title: '1. Welcome to the 3D Sun–Earth–Moon Observatory!',
        what: 'The Moon makes no light of its own — the Sun on the left always lights half of it. At New Moon (Day 0), the lit half faces away from Earth.',
        play: 'Compare the golden Sun rays with the Earth-View window on the right: 0% lit, so our wolf sneaks out for midnight chips!',
      },
      {
        title: '2. First Quarter (Day 7.4): Half Lit from the Side!',
        what: 'A quarter of the way around Earth, we view the Moon from the side and see the right half brightly lit and the left half dark (50%).',
        play: 'Match the 3D day/night terminator on the Moon with the Earth-View window — and notice the gentler Neap Tide.',
      },
      {
        title: '3. Full Moon Howling Night (Day 14.8) & Spring Tide!',
        what: 'Opposite the Sun, 100% of the Moon’s sunlit face points toward Earth! Aligned gravity stretches the ocean shell into a Spring Tide.',
        play: 'Watch the wolf howl at the Full Moon while the teal ocean bulge elongates along the Sun–Earth–Moon line.',
      },
      {
        title: '4. Myth Buster: Phases Aren’t Shadows — Alignment Makes Blood Moons!',
        what: 'With orbital tilt set to 0°, the Full Moon slides straight into Earth’s purple umbra cone and glows copper red (Total Lunar Eclipse)!',
        play: 'Normally, the 5.14° orbital tilt steers the Moon above or below Earth’s shadow, proving everyday phases are pure geometry.',
      },
      {
        title: '5. Wolf Sky View: Your Turn as Astronomer!',
        what: 'We restored the real 5.14° tilt and landed beside our wolf on a pine hilltop to gaze up at the real 3D Moon in the night sky.',
        play: 'Scrub the 29.53-day timeline, jump across all 8 phases, try the Challenge, or record your own Wolf Moon Log!',
      },
    ],
  },
};

// State
const state = {
  lang: (() => { try { return localStorage.getItem('kidslab.lang') === 'en' ? 'en' : 'zh'; } catch { return 'zh'; } })(),
  theme: document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
  day: 14.77,
  playing: false,
  speed: 1,
  aligned: false,
  showRays: true,
  showTide: true,
  view: 'oblique',
  soundOn: false,
  panelOpen: false,
  challengeActive: false,
  challengeIndex: 0,
  challengeSolved: 0,
  challengeAttempts: 0,
  logs: [],
  demoActive: false,
  demoStep: 0,
  demoAuto: true,
};

let demoToken = 0;
let demoTimer = null;
let demoSnapshotBefore = null;
let audioCtx = null;

// DOM refs
const $ = (id) => document.getElementById(id);
const dom = {
  sceneHost: $('wolfScene'),
  nogl: $('nogl'),
  demoBtn: $('demoBtn'),
  soundBtn: $('soundBtn'),
  themeBtn: $('themeBtn'),
  langBtn: $('langBtn'),
  panelToggleBtn: $('panelToggleBtn'),
  panel: $('controlPanel'),
  hudPhase: $('hudPhase'),
  hudIllum: $('hudIllum'),
  hudLunar: $('hudLunar'),
  hudTide: $('hudTide'),
  hudEclipseChip: $('hudEclipseChip'),
  hudEclipse: $('hudEclipse'),
  phaseCanvas: $('phaseCanvas'),
  windowIllumBadge: $('windowIllumBadge'),
  wolfSpeech: $('wolfSpeech'),
  timeRise: $('timeRise'),
  timeTransit: $('timeTransit'),
  timeSet: $('timeSet'),
  daySlider: $('daySlider'),
  playBtn: $('playBtn'),
  speedBtn: $('speedBtn'),
  phaseBtns: [...document.querySelectorAll('.phase-btn')],
  viewBtns: [...document.querySelectorAll('.view-pill')],
  raysToggle: $('raysToggle'),
  alignToggle: $('alignToggle'),
  tideToggle: $('tideToggle'),
  eclipseNote: $('eclipseNote'),
  challengeScore: $('challengeScore'),
  challengePrompt: $('challengePrompt'),
  challengeBtn: $('challengeBtn'),
  checkChallengeBtn: $('checkChallengeBtn'),
  challengeFeedback: $('challengeFeedback'),
  recordLogBtn: $('recordLogBtn'),
  clearLogsBtn: $('clearLogsBtn'),
  logList: $('logList'),
  logEmpty: $('logEmpty'),
  demoCard: $('demoCard'),
  demoBadge: $('demoBadge'),
  demoDots: [...document.querySelectorAll('#demoDots span')],
  demoTitle: $('demoTitle'),
  demoWhatText: $('demoWhatText'),
  demoPlayText: $('demoPlayText'),
  demoPrevBtn: $('demoPrevBtn'),
  demoNextBtn: $('demoNextBtn'),
  demoCloseBtn: $('demoCloseBtn'),
  demoHint: $('demoHint'),
};

function t(key) {
  return I18N[state.lang][key];
}

// Gentle Web Audio synth (muted by default)
function playTone(kind) {
  if (!state.soundOn) return;
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    if (kind === 'howl') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.18);
      osc.frequency.exponentialRampToValueAtTime(390, now + 0.55);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc.start(now);
      osc.stop(now + 0.62);
    } else if (kind === 'eclipse') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(196, now);
      osc.frequency.exponentialRampToValueAtTime(147, now + 0.45);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.08, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      osc.start(now);
      osc.stop(now + 0.5);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(kind === 'win' ? 660 : 528, now);
      if (kind === 'win') osc.frequency.exponentialRampToValueAtTime(880, now + 0.16);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.06, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.start(now);
      osc.stop(now + 0.26);
    }
  } catch { /* ignore */ }
}

// =========================================================================
// Procedural High-Contrast 2D Textures for Earth & Moon
// =========================================================================
function createEarthTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const ocean = ctx.createLinearGradient(0, 0, 0, 256);
  ocean.addColorStop(0, '#cfe6ff');
  ocean.addColorStop(0.11, '#1b5fa7');
  ocean.addColorStop(0.5, '#0e4282');
  ocean.addColorStop(0.89, '#185496');
  ocean.addColorStop(1, '#d8ecff');
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, 512, 256);

  // Stylized continents
  const lands = [
    { x: 105, y: 88, rx: 46, ry: 28, rot: -0.25, color: '#3b8c52' },
    { x: 138, y: 158, rx: 28, ry: 44, rot: 0.2, color: '#4c9a58' },
    { x: 268, y: 78, rx: 52, ry: 26, rot: 0.1, color: '#3f8f54' },
    { x: 278, y: 142, rx: 32, ry: 42, rot: -0.1, color: '#8ea158' },
    { x: 368, y: 86, rx: 64, ry: 34, rot: -0.12, color: '#499357' },
    { x: 416, y: 174, rx: 30, ry: 20, rot: 0.15, color: '#b59457' },
  ];
  for (const l of lands) {
    ctx.save();
    ctx.translate(l.x, l.y);
    ctx.rotate(l.rot);
    ctx.fillStyle = l.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, l.rx, l.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Soft swirling clouds
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  for (let i = 0; i < 24; i += 1) {
    const x = (i * 73 + 21) % 512;
    const y = 38 + ((i * 47) % 180);
    ctx.beginPath();
    ctx.ellipse(x, y, 22 + (i % 4) * 9, 4 + (i % 3) * 2.5, (i % 5) * 0.08 - 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMoonTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d3d8e2';
  ctx.fillRect(0, 0, 512, 256);

  // Lunar maria (dark basalt plains)
  const maria = [
    [160, 96, 48, 34], [218, 118, 42, 30], [268, 92, 34, 24],
    [130, 146, 36, 26], [312, 134, 30, 22], [395, 110, 38, 28],
  ];
  for (const [x, y, rx, ry] of maria) {
    ctx.fillStyle = 'rgba(92, 100, 118, 0.44)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Craters with subtle rims
  for (let i = 0; i < 72; i += 1) {
    const x = ((i * 97 + 31) % 496) + 8;
    const y = ((i * 53 + 19) % 220) + 18;
    const r = 3 + (i % 7) * 2.3;
    ctx.fillStyle = 'rgba(105, 112, 128, 0.36)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(244, 247, 255, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x - 0.8, y - 0.8, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGlowTexture(innerColor, outerColor) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 64);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.42, outerColor);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// =========================================================================
// Three.js 3D Scene
// =========================================================================
let renderer = null;
let scene = null;
let camera = null;
let controls = null;
let isSoftwareGL = false;
let needsRender = true;
let lastFrameTime = performance.now();
let lastDrawTime = 0;

let earthMesh = null;
let tideShell = null;
let solarShadowSpot = null;
let moonGroup = null;
let moonMesh = null;
let moonMat = null;
let bloodGlowSprite = null;
let orbitRingGroup = null;
let raysGroup = null;
let wolfStageGroup = null;
let wolfHeadGroup = null;
let wolfTailMesh = null;
let camLerpTarget = null;

const ORBIT_RADIUS = 11.5;

const VIEW_PRESETS = {
  oblique: { pos: new THREE.Vector3(0.8, 15.2, 28.5), target: new THREE.Vector3(4.2, -0.4, 0) },
  top: { pos: new THREE.Vector3(3.8, 33.0, 0.6), target: new THREE.Vector3(3.8, 0, 0) },
  moon: { pos: new THREE.Vector3(14, 4.5, 14), target: new THREE.Vector3(11.5, 0, 0) },
  wolf: { pos: new THREE.Vector3(0, -14.8, 7.6), target: new THREE.Vector3(0, -12.6, 0) },
};

function requestRender() {
  needsRender = true;
}

function initThreeScene() {
  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) {
      dom.nogl.hidden = false;
      return;
    }
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererName = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    isSoftwareGL = /swiftshader|llvmpipe|software|mesa offscreen/i.test(rendererName);
  } catch {
    dom.nogl.hidden = false;
    return;
  }

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050a18);

  camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 260);
  camera.position.copy(VIEW_PRESETS.oblique.pos);

  renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGL,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  dom.sceneHost.appendChild(renderer.domElement);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = false;
  controls.enablePan = false;
  controls.minDistance = 4.5;
  controls.maxDistance = 52;
  controls.target.copy(VIEW_PRESETS.oblique.target);
  controls.addEventListener('change', () => {
    requestRender();
  });
  controls.addEventListener('start', () => {
    camLerpTarget = null;
    if (state.demoActive) {
      exitDemo(false);
    }
  });

  // Lights: strong directional Sun from -X -> +X, subtle ambient so night side stays readable
  const sunLight = new THREE.DirectionalLight(0xfff5dc, 3.1);
  sunLight.position.set(-45, 0, 0);
  scene.add(sunLight);

  const ambLight = new THREE.AmbientLight(0x2a3c66, 0.28);
  scene.add(ambLight);

  // Starfield dome
  const starCount = isSoftwareGL ? 900 : 1800;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  const palette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xc8dcff),
    new THREE.Color(0xffe7b8),
    new THREE.Color(0xa6c4ff),
  ];
  const hash = (n) => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  };
  for (let i = 0; i < starCount; i += 1) {
    const r = 66 + hash(i * 3 + 1) * 52;
    const theta = hash(i * 3 + 2) * Math.PI * 2;
    const u = hash(i * 3 + 3) * 2 - 1;
    const s = Math.sqrt(Math.max(0, 1 - u * u));
    starPos[i * 3] = r * s * Math.cos(theta);
    starPos[i * 3 + 1] = r * u;
    starPos[i * 3 + 2] = r * s * Math.sin(theta);
    const c = palette[i % palette.length];
    starCol[i * 3] = c.r;
    starCol[i * 3 + 1] = c.g;
    starCol[i * 3 + 2] = c.b;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  const starMat = new THREE.PointsMaterial({
    size: 0.42,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
  });
  scene.add(new THREE.Points(starGeo, starMat));

  // Distant Sun on the left (-X)
  const sunGroup = new THREE.Group();
  sunGroup.position.set(-36, 0, 0);
  const sunMesh = new THREE.Mesh(
    new THREE.SphereGeometry(3.8, 32, 24),
    new THREE.MeshBasicMaterial({ color: 0xffdf80 })
  );
  sunGroup.add(sunMesh);
  const sunHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createGlowTexture('rgba(255,235,160,0.95)', 'rgba(255,168,48,0.35)'),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  sunHalo.scale.set(18, 18, 1);
  sunGroup.add(sunHalo);
  scene.add(sunGroup);

  // Earth group at origin
  const earthGroup = new THREE.Group();
  earthMesh = new THREE.Mesh(
    new THREE.SphereGeometry(2.55, 36, 28),
    new THREE.MeshStandardMaterial({
      map: createEarthTexture(),
      roughness: 0.72,
      metalness: 0.05,
    })
  );
  earthMesh.rotation.z = (23.4 * Math.PI) / 180;
  earthGroup.add(earthMesh);

  // Subtle atmosphere rim
  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(2.74, 32, 24),
    new THREE.MeshBasicMaterial({
      color: 0x5ab2ff,
      transparent: true,
      opacity: 0.16,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  earthGroup.add(atmo);

  // Polar axis needle
  const axisGeo = new THREE.CylinderGeometry(0.035, 0.035, 6.4, 8);
  const axisMesh = new THREE.Mesh(axisGeo, new THREE.MeshBasicMaterial({ color: 0x9ecbff, transparent: true, opacity: 0.55 }));
  axisMesh.rotation.z = (23.4 * Math.PI) / 180;
  earthGroup.add(axisMesh);

  // Ocean tidal bulge shell
  tideShell = new THREE.Mesh(
    new THREE.SphereGeometry(2.85, 32, 24),
    new THREE.MeshBasicMaterial({
      color: 0x3ad5ff,
      transparent: true,
      opacity: 0.22,
      wireframe: false,
      depthWrite: false,
    })
  );
  earthGroup.add(tideShell);

  // Solar eclipse dark spot on Earth's sunlit side (-X)
  solarShadowSpot = new THREE.Mesh(
    new THREE.CircleGeometry(0.55, 24),
    new THREE.MeshBasicMaterial({ color: 0x090b12, transparent: true, opacity: 0.72 })
  );
  solarShadowSpot.position.set(-2.59, 0, 0);
  solarShadowSpot.rotation.y = -Math.PI / 2;
  solarShadowSpot.visible = false;
  earthGroup.add(solarShadowSpot);

  scene.add(earthGroup);

  // Ecliptic reference ring (flat horizontal dashed/faint circle)
  const eclipticPoints = [];
  for (let i = 0; i <= 96; i += 1) {
    const a = (i / 96) * Math.PI * 2;
    eclipticPoints.push(new THREE.Vector3(-ORBIT_RADIUS * Math.cos(a), 0, ORBIT_RADIUS * Math.sin(a)));
  }
  const eclipticLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(eclipticPoints),
    new THREE.LineBasicMaterial({ color: 0x6c88c4, transparent: true, opacity: 0.26 })
  );
  scene.add(eclipticLine);

  // Tilted lunar orbit ring + 8 phase markers
  orbitRingGroup = new THREE.Group();
  const orbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(ORBIT_RADIUS, 0.055, 10, 96),
    new THREE.MeshBasicMaterial({ color: 0xf6c453, transparent: true, opacity: 0.58 })
  );
  orbitRing.rotation.x = Math.PI / 2;
  orbitRingGroup.add(orbitRing);

  for (let i = 0; i < 8; i += 1) {
    const phi = (i / 8) * Math.PI * 2;
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(i % 2 === 0 ? 0.22 : 0.14, 12, 10),
      new THREE.MeshBasicMaterial({ color: i === 4 ? 0xffe48f : 0x8fb8ff })
    );
    dot.position.set(-ORBIT_RADIUS * Math.cos(phi), 0, ORBIT_RADIUS * Math.sin(phi));
    orbitRingGroup.add(dot);
  }
  scene.add(orbitRingGroup);

  // Parallel Sun rays + Earth Umbra shadow cone
  raysGroup = new THREE.Group();
  const rayOffsets = [
    [-3.6, 0], [-1.8, -2.2], [0, 2.8], [1.8, -2.2], [3.6, 0],
  ];
  const rayMat = new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: 0.42 });
  for (const [ry, rz] of rayOffsets) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 12, 8), rayMat);
    shaft.rotation.z = Math.PI / 2;
    shaft.position.set(-19, ry, rz);
    raysGroup.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.68, 10), rayMat);
    tip.rotation.z = -Math.PI / 2;
    tip.position.set(-12.7, ry, rz);
    raysGroup.add(tip);
  }

  // Earth Umbra cone extending along +X behind Earth
  const umbraLength = 15.5;
  const umbraGeo = new THREE.CylinderGeometry(0.95, 2.52, umbraLength, 32, 1, true);
  const umbraMat = new THREE.MeshBasicMaterial({
    color: 0x7b5cd6,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const umbraCone = new THREE.Mesh(umbraGeo, umbraMat);
  umbraCone.rotation.z = -Math.PI / 2;
  umbraCone.position.set(umbraLength / 2 + 0.6, 0, 0);
  raysGroup.add(umbraCone);

  scene.add(raysGroup);

  // Moon group
  moonGroup = new THREE.Group();
  moonMat = new THREE.MeshStandardMaterial({
    map: createMoonTexture(),
    roughness: 0.92,
    metalness: 0.02,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });
  moonMesh = new THREE.Mesh(new THREE.SphereGeometry(1.12, 32, 24), moonMat);
  moonGroup.add(moonMesh);

  bloodGlowSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createGlowTexture('rgba(235, 86, 46, 0.85)', 'rgba(180, 38, 18, 0.25)'),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  bloodGlowSprite.scale.set(4.2, 4.2, 1);
  bloodGlowSprite.visible = false;
  moonGroup.add(bloodGlowSprite);

  scene.add(moonGroup);

  // Miniature Pine Hilltop & Cute 3D Wolf Stage (shown in Wolf Sky View)
  wolfStageGroup = buildWolfHilltopStage();
  wolfStageGroup.position.set(0, -16.2, 0);
  wolfStageGroup.visible = false;
  scene.add(wolfStageGroup);

  window.addEventListener('resize', () => {
    if (!renderer || !camera) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    requestRender();
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      lastFrameTime = performance.now();
      requestRender();
    }
  });

  requestAnimationFrame(tick);
}

function buildWolfHilltopStage() {
  const g = new THREE.Group();

  // Hilltop ground
  const hill = new THREE.Mesh(
    new THREE.SphereGeometry(6.5, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.42),
    new THREE.MeshStandardMaterial({ color: 0x1a3038, roughness: 0.95 })
  );
  hill.position.y = -4.2;
  g.add(hill);

  // Pine trees
  const treePositions = [
    [-3.6, -0.3, -2.1, 1.15],
    [-2.3, 0.1, -3.2, 0.9],
    [3.4, -0.2, -1.8, 1.2],
    [2.1, 0.15, -3.1, 0.85],
    [-4.1, -0.6, 1.2, 0.95],
    [4.0, -0.5, 1.1, 1.0],
  ];
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3424, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x1b4d3e, roughness: 0.88 });
  for (const [tx, ty, tz, sc] of treePositions) {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.9, 8), trunkMat);
    trunk.position.y = 0.45;
    tree.add(trunk);
    const cone1 = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.6, 8), leafMat);
    cone1.position.y = 1.4;
    tree.add(cone1);
    const cone2 = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.3, 8), leafMat);
    cone2.position.y = 2.25;
    tree.add(cone2);
    tree.position.set(tx, ty, tz);
    tree.scale.setScalar(sc);
    g.add(tree);
  }

  // Warm campfire glow
  const fire = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.48, 8),
    new THREE.MeshBasicMaterial({ color: 0xffa63d })
  );
  fire.position.set(1.5, 0.62, 0.8);
  g.add(fire);
  const fireLight = new THREE.PointLight(0xff9b38, 2.2, 10);
  fireLight.position.set(1.5, 1.2, 0.8);
  g.add(fireLight);

  // Cute low-poly 3D wolf
  const wolf = new THREE.Group();
  wolf.position.set(-0.3, 0.55, 0.2);
  const furMat = new THREE.MeshStandardMaterial({ color: 0x7c8aa4, roughness: 0.85 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xd9e1ef, roughness: 0.9 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e2433, roughness: 0.6 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffcf52 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.62, 1.25), furMat);
  body.position.y = 0.56;
  wolf.add(body);
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.48, 0.45), bellyMat);
  chest.position.set(0, 0.54, -0.45);
  wolf.add(chest);

  for (const [lx, lz] of [[-0.22, -0.42], [0.22, -0.42], [-0.22, 0.42], [0.22, 0.42]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, 0.18), furMat);
    leg.position.set(lx, 0.26, lz);
    wolf.add(leg);
  }

  wolfHeadGroup = new THREE.Group();
  wolfHeadGroup.position.set(0, 0.95, -0.58);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.5, 0.56), furMat);
  wolfHeadGroup.add(head);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.36), bellyMat);
  snout.position.set(0, -0.06, -0.4);
  wolfHeadGroup.add(snout);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.08), darkMat);
  nose.position.set(0, 0.0, -0.58);
  wolfHeadGroup.add(nose);
  for (const ex of [-0.15, 0.15]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 4), furMat);
    ear.position.set(ex, 0.36, 0.04);
    wolfHeadGroup.add(ear);
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.05), eyeMat);
    eye.position.set(ex, 0.08, -0.28);
    wolfHeadGroup.add(eye);
  }
  wolf.add(wolfHeadGroup);

  wolfTailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.65), furMat);
  wolfTailMesh.position.set(0, 0.72, 0.85);
  wolfTailMesh.rotation.x = 0.45;
  wolf.add(wolfTailMesh);

  g.add(wolf);
  return g;
}

function syncThreeFromSnapshot(snap) {
  if (!scene || !moonGroup) return;

  // Orbit ring tilt: aligned = 0, tilted = VISUAL_TILT_DEG
  const tiltRad = snap.aligned ? 0 : (13.5 * Math.PI) / 180;
  orbitRingGroup.rotation.z = -tiltRad;

  // Moon position & tidal lock (always faces Earth)
  moonGroup.position.set(snap.position.x, snap.position.y, snap.position.z);
  moonMesh.lookAt(0, 0, 0);

  // Eclipse appearance
  if (snap.eclipse.type === 'lunar-total' || snap.eclipse.type === 'lunar-partial') {
    const k = snap.eclipse.intensity;
    moonMat.color.setRGB(1, 1 - 0.56 * k, 1 - 0.74 * k);
    moonMat.emissive.setHex(0xb82f12);
    moonMat.emissiveIntensity = 0.62 * k;
    bloodGlowSprite.visible = true;
    bloodGlowSprite.material.opacity = 0.75 * k;
  } else {
    moonMat.color.setHex(0xffffff);
    moonMat.emissive.setHex(0x000000);
    moonMat.emissiveIntensity = 0;
    bloodGlowSprite.visible = false;
  }

  solarShadowSpot.visible = snap.eclipse.type === 'solar';

  // Ocean tidal bulge shell oriented toward Moon
  tideShell.visible = state.showTide;
  if (state.showTide) {
    const b = snap.tide.bulgeScale;
    const inv = 1 / Math.sqrt(b);
    tideShell.scale.set(b, inv, inv);
    tideShell.rotation.y = Math.atan2(-snap.position.z, snap.position.x);
  }

  raysGroup.visible = state.showRays;

  // Wolf pose in 3D hilltop stage
  if (wolfStageGroup) {
    wolfStageGroup.visible = state.view === 'wolf';
    if (wolfHeadGroup) {
      if (snap.phase.id === 'full') {
        wolfHeadGroup.rotation.x = 0.62; // howling up at the sky
      } else if (snap.phase.id === 'new') {
        wolfHeadGroup.rotation.x = -0.35; // sleepy
      } else {
        wolfHeadGroup.rotation.x = 0.22; // gazing curiously
      }
    }
  }

  // If in Moon close-up view, keep target tracking Moon
  if (state.view === 'moon' && !camLerpTarget && controls) {
    controls.target.set(snap.position.x, snap.position.y, snap.position.z);
  }

  requestRender();
}

function setCameraView(viewId, instant = false) {
  state.view = viewId;
  for (const btn of dom.viewBtns) {
    btn.classList.toggle('is-active', btn.dataset.view === viewId);
  }
  const snap = computeSnapshot(state);
  if (wolfStageGroup) {
    wolfStageGroup.visible = viewId === 'wolf';
  }
  if (!camera || !controls) return;

  let desiredPos = VIEW_PRESETS.oblique.pos.clone();
  let desiredTarget = VIEW_PRESETS.oblique.target.clone();

  if (viewId === 'top') {
    desiredPos = VIEW_PRESETS.top.pos.clone();
    desiredTarget = VIEW_PRESETS.top.target.clone();
  } else if (viewId === 'moon') {
    const mp = new THREE.Vector3(snap.position.x, snap.position.y, snap.position.z);
    const out = mp.clone().normalize().multiplyScalar(4.8);
    desiredTarget = mp.clone();
    desiredPos = mp.clone().add(out).add(new THREE.Vector3(0, 1.8, 3.2));
  } else if (viewId === 'wolf') {
    // Sit behind the wolf on the pine hilltop looking up toward the real 3D Moon
    desiredPos = new THREE.Vector3(-0.3, -14.2, 4.8);
    desiredTarget = new THREE.Vector3(snap.position.x * 0.42, Math.max(-4, snap.position.y + 1.5), snap.position.z * 0.42);
  }

  if (instant) {
    camera.position.copy(desiredPos);
    controls.target.copy(desiredTarget);
    controls.update();
    camLerpTarget = null;
  } else {
    camLerpTarget = { pos: desiredPos, target: desiredTarget };
  }
  requestRender();
}

function tick(now) {
  requestAnimationFrame(tick);
  if (document.hidden || !renderer || !scene || !camera) return;

  const dt = Math.min(0.08, Math.max(0.001, (now - lastFrameTime) / 1000));
  lastFrameTime = now;

  // Throttle software WebGL to ~24 fps
  if (isSoftwareGL && now - lastDrawTime < 40 && !camLerpTarget) return;

  if (state.playing) {
    state.day = normalizeDay(state.day + dt * 1.8 * state.speed);
    updateAllUI({ fromAnimation: true });
    needsRender = true;
  }

  if (earthMesh && state.playing) {
    earthMesh.rotation.y += dt * 0.55;
  }

  if (wolfTailMesh && state.view === 'wolf') {
    wolfTailMesh.rotation.y = Math.sin(now * 0.006) * 0.35;
    needsRender = true;
  }

  if (camLerpTarget) {
    const alpha = Math.min(1, dt * 6.5);
    camera.position.lerp(camLerpTarget.pos, alpha);
    controls.target.lerp(camLerpTarget.target, alpha);
    controls.update();
    needsRender = true;
    if (
      camera.position.distanceTo(camLerpTarget.pos) < 0.06 &&
      controls.target.distanceTo(camLerpTarget.target) < 0.06
    ) {
      camera.position.copy(camLerpTarget.pos);
      controls.target.copy(camLerpTarget.target);
      controls.update();
      camLerpTarget = null;
    }
  }

  if (needsRender) {
    renderer.render(scene, camera);
    lastDrawTime = now;
    needsRender = false;
  }
}

// =========================================================================
// 2D Earth-View Phase Window Renderer (Accurate Phase Geometry + Wolf)
// =========================================================================
function drawEarthPhaseWindow(snap) {
  const c = dom.phaseCanvas;
  if (!c) return;
  const ctx = c.getContext('2d');
  const w = c.width;
  const h = c.height;

  // Deep night sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#070f26');
  sky.addColorStop(0.7, '#11224a');
  sky.addColorStop(1, '#1a2f59');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Twinkling stars
  for (let i = 0; i < 28; i += 1) {
    const sx = (i * 53 + 17) % w;
    const sy = (i * 29 + 11) % (h * 0.72);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,235,180,0.85)' : 'rgba(210,228,255,0.75)';
    ctx.beginPath();
    ctx.arc(sx, sy, i % 5 === 0 ? 1.5 : 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  const cx = w * 0.56;
  const cy = h * 0.44;
  const r = 42;
  const phi = snap.phaseAngle; // 0 = New, PI/2 = First Q (right lit), PI = Full, 3PI/2 = Last Q (left lit)

  // Soft moon glow
  const glowColor = snap.eclipse.type === 'lunar-total'
    ? 'rgba(224, 72, 36, 0.36)'
    : snap.eclipse.type === 'solar'
      ? 'rgba(255, 206, 84, 0.52)'
      : `rgba(255, 240, 190, ${0.12 + snap.illumination * 0.32})`;
  const glow = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, r * 1.9);
  glow.addColorStop(0, glowColor);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.9, 0, Math.PI * 2);
  ctx.fill();

  if (snap.eclipse.type === 'solar') {
    // Solar Eclipse: bright golden corona + dark Moon disc
    ctx.strokeStyle = '#ffda75';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.96, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#090e1a';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Dark base disc
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = '#182136';
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    // Lit portion via accurate terminator ellipse
    const litColor = snap.eclipse.type === 'lunar-total'
      ? '#c94326'
      : snap.eclipse.type === 'lunar-partial'
        ? '#d97a54'
        : '#f7efd6';
    const cosP = Math.cos(phi); // 1 at New, 0 at Quarters, -1 at Full
    const waxing = phi <= Math.PI;
    const rx = Math.abs(cosP) * r;

    ctx.fillStyle = litColor;
    // Outer lit semicircle
    ctx.beginPath();
    if (waxing) {
      ctx.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2, false); // right half
    } else {
      ctx.arc(cx, cy, r, Math.PI / 2, (Math.PI * 3) / 2, false); // left half
    }
    ctx.closePath();
    ctx.fill();

    // Inner terminator ellipse (adds for gibbous, carves for crescent)
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(0.5, rx), r, 0, 0, Math.PI * 2);
    if (cosP < 0) {
      // Gibbous / Full: add lit ellipse
      ctx.fillStyle = litColor;
      ctx.fill();
    } else {
      // Crescent / New: carve back to dark
      ctx.fillStyle = '#182136';
      ctx.fill();
    }

    // Subtle maria craters over the moon
    ctx.fillStyle = 'rgba(70, 78, 98, 0.16)';
    for (const [dx, dy, cr] of [[-12, -10, 9], [10, -4, 11], [-4, 14, 7], [16, 12, 6]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, cr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Thin crisp rim
    ctx.strokeStyle = 'rgba(210, 224, 255, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Foreground forest hill & pine silhouettes
  ctx.fillStyle = '#08111f';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h - 34);
  ctx.quadraticCurveTo(w * 0.28, h - 54, w * 0.52, h - 22);
  ctx.quadraticCurveTo(w * 0.78, h - 36, w, h - 18);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Pine silhouettes on right
  for (const [px, py, ph] of [[w - 28, h - 16, 30], [w - 50, h - 14, 22], [18, h - 28, 24]]) {
    ctx.beginPath();
    ctx.moveTo(px, py - ph);
    ctx.lineTo(px - ph * 0.34, py);
    ctx.lineTo(px + ph * 0.34, py);
    ctx.closePath();
    ctx.fill();
  }

  // Cute Wolf Silhouette on the left hilltop
  const wx = 58;
  const wy = h - 38;
  ctx.fillStyle = '#0c182c';
  ctx.strokeStyle = '#62b6ff';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  // Seated wolf body
  ctx.moveTo(wx - 14, wy + 12);
  ctx.lineTo(wx - 8, wy - 8);
  if (snap.phase.id === 'full' || snap.eclipse.type === 'lunar-total') {
    // Head tilted up howling
    ctx.lineTo(wx - 4, wy - 20);
    ctx.lineTo(wx + 2, wy - 26); // ear
    ctx.lineTo(wx + 6, wy - 19);
    ctx.lineTo(wx + 16, wy - 24); // snout pointing up
    ctx.lineTo(wx + 12, wy - 12);
  } else if (snap.phase.id === 'new') {
    // Curled up sleeping
    ctx.quadraticCurveTo(wx + 4, wy - 12, wx + 16, wy + 2);
  } else {
    // Alert looking at Moon
    ctx.lineTo(wx - 2, wy - 18);
    ctx.lineTo(wx + 3, wy - 24);
    ctx.lineTo(wx + 7, wy - 17);
    ctx.lineTo(wx + 16, wy - 15);
    ctx.lineTo(wx + 10, wy - 8);
  }
  ctx.lineTo(wx + 14, wy + 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Mood icon above wolf
  ctx.font = '13px sans-serif';
  if (snap.phase.id === 'full') {
    ctx.fillStyle = '#f6c453';
    ctx.fillText('♪ ✨', wx + 18, wy - 22);
  } else if (snap.phase.id === 'new') {
    ctx.fillStyle = '#9eb0d6';
    ctx.fillText('zZz', wx + 16, wy - 12);
  } else if (snap.eclipse.type === 'lunar-total') {
    ctx.fillStyle = '#ff8066';
    ctx.fillText('!! 🔴', wx + 18, wy - 22);
  }
}

// =========================================================================
// UI Sync, Challenge, Logs, i18n, Theme
// =========================================================================
function applyI18n() {
  document.title = t('docTitle');
  document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
  dom.langBtn.textContent = state.lang === 'zh' ? 'EN' : '中文';

  for (const el of document.querySelectorAll('[data-t]')) {
    const k = el.dataset.t;
    const val = t(k);
    if (typeof val === 'string') el.textContent = val;
  }

  dom.demoBtn.innerHTML = state.demoActive
    ? `⏹ <span>${t('demoStop')}</span>`
    : `▶ <span>${t('demoStart')}</span>`;
  dom.playBtn.innerHTML = state.playing
    ? `⏸ <span>${t('pause')}</span>`
    : `▶ <span>${t('play')}</span>`;

  if (state.demoActive) renderDemoCard();
  updateAllUI();
}

function applyTheme() {
  document.documentElement.dataset.theme = state.theme;
  dom.themeBtn.textContent = state.theme === 'dark' ? '☀️' : '🌙';
  try { localStorage.setItem('kidslab.theme', state.theme); } catch { /* ignore */ }
}

function updateAllUI({ fromAnimation = false } = {}) {
  const snap = computeSnapshot(state);

  // Hide phase name during active challenge until answered
  if (state.challengeActive) {
    dom.hudPhase.textContent = t('challengeHiddenPhase');
  } else {
    dom.hudPhase.textContent = `${snap.phase.icon} ${state.lang === 'zh' ? snap.phase.zh : snap.phase.en}`;
  }
  dom.hudIllum.textContent = `${snap.illuminationPercent}%`;
  dom.hudLunar.textContent = `${state.lang === 'zh' ? snap.lunar.zh : snap.lunar.en} · Day ${snap.day.toFixed(1)}`;
  dom.hudTide.textContent = state.lang === 'zh' ? snap.tide.zh : snap.tide.en;

  if (snap.eclipse.type !== 'none') {
    dom.hudEclipseChip.hidden = false;
    dom.hudEclipse.textContent = state.lang === 'zh' ? snap.eclipse.zh : snap.eclipse.en;
  } else {
    dom.hudEclipseChip.hidden = true;
  }

  dom.windowIllumBadge.textContent = `${snap.illuminationPercent}%`;
  if (snap.eclipse.type === 'lunar-total' || snap.eclipse.type === 'lunar-partial') {
    dom.wolfSpeech.textContent = t('wolfEclipseLunar');
  } else if (snap.eclipse.type === 'solar') {
    dom.wolfSpeech.textContent = t('wolfEclipseSolar');
  } else {
    dom.wolfSpeech.textContent = state.lang === 'zh' ? snap.phase.wolfZh : snap.phase.wolfEn;
  }

  dom.timeRise.textContent = snap.times.rise;
  dom.timeTransit.textContent = snap.times.transit;
  dom.timeSet.textContent = snap.times.set;

  if (!fromAnimation) {
    dom.daySlider.value = snap.day.toFixed(2);
  } else {
    dom.daySlider.value = snap.day.toFixed(2);
  }

  for (const btn of dom.phaseBtns) {
    btn.classList.toggle('is-active', !state.challengeActive && btn.dataset.phase === snap.phase.id);
  }

  dom.raysToggle.checked = state.showRays;
  dom.alignToggle.checked = state.aligned;
  dom.tideToggle.checked = state.showTide;
  dom.eclipseNote.textContent = state.aligned ? t('noteAligned') : t('noteTilted');

  dom.playBtn.classList.toggle('is-active', state.playing);
  dom.playBtn.setAttribute('aria-pressed', String(state.playing));
  dom.playBtn.innerHTML = state.playing
    ? `⏸ <span>${t('pause')}</span>`
    : `▶ <span>${t('play')}</span>`;
  dom.speedBtn.textContent = `${state.speed}×`;

  drawEarthPhaseWindow(snap);
  syncThreeFromSnapshot(snap);
  renderChallengeUI();
  renderLogsUI();
}

function renderChallengeUI() {
  dom.challengeScore.textContent = `${state.challengeSolved} / ${state.challengeAttempts}`;
  if (!state.challengeActive) {
    dom.challengePrompt.textContent = t('challengeIdle');
    dom.challengeBtn.textContent = t('challengeStart');
    dom.checkChallengeBtn.hidden = true;
  } else {
    const q = CHALLENGE_POOL[state.challengeIndex % CHALLENGE_POOL.length];
    dom.challengePrompt.textContent = state.lang === 'zh' ? q.promptZh : q.promptEn;
    dom.challengeBtn.textContent = t('challengeNext');
    dom.checkChallengeBtn.hidden = false;
  }
}

function renderLogsUI() {
  dom.logList.innerHTML = '';
  dom.logEmpty.hidden = state.logs.length > 0;
  for (const entry of state.logs) {
    const li = document.createElement('li');
    li.className = 'log-item';
    const label = state.lang === 'zh' ? entry.zh : entry.en;
    const lunar = state.lang === 'zh' ? entry.lunarZh : entry.lunarEn;
    const tide = state.lang === 'zh' ? entry.tideZh : entry.tideEn;
    const eclTag = entry.eclipseType && entry.eclipseType !== 'none' ? ' 🔴' : '';
    li.innerHTML = `<span>${entry.icon} <strong>${label}</strong>${eclTag} · ${entry.percent}%</span><span class="log-item__meta">${lunar} · ${tide}</span>`;
    li.addEventListener('click', () => {
      if (state.demoActive) exitDemo(false);
      state.day = entry.day;
      updateAllUI();
    });
    dom.logList.appendChild(li);
  }
}

function persistLogs() {
  if (state.demoActive) return;
  try {
    localStorage.setItem(LOG_STORAGE_KEY, serializeLogs(state.logs));
  } catch { /* ignore */ }
}

function loadLogs() {
  try {
    state.logs = deserializeLogs(localStorage.getItem(LOG_STORAGE_KEY));
  } catch {
    state.logs = [];
  }
}

// =========================================================================
// 5-Step Guided Demo (kidslab-3d compliant, race-safe, zero-trace restore)
// =========================================================================
const DEMO_CONFIG = [
  { day: 0.0, aligned: false, showRays: true, showTide: true, view: 'top', playing: false },
  { day: 7.38, aligned: false, showRays: true, showTide: true, view: 'oblique', playing: false },
  { day: 14.77, aligned: false, showRays: true, showTide: true, view: 'oblique', playing: false },
  { day: 14.77, aligned: true, showRays: true, showTide: true, view: 'oblique', playing: false },
  { day: 14.77, aligned: false, showRays: true, showTide: true, view: 'wolf', playing: false },
];

function clearDemoTimer() {
  if (demoTimer) {
    clearTimeout(demoTimer);
    demoTimer = null;
  }
}

function renderDemoCard() {
  const steps = t('demoSteps');
  const idx = state.demoStep;
  const s = steps[idx];
  dom.demoBadge.textContent = t('demoStepOf')(idx + 1, steps.length);
  dom.demoTitle.textContent = s.title;
  dom.demoWhatText.textContent = s.what;
  dom.demoPlayText.textContent = s.play;
  dom.demoPrevBtn.disabled = idx === 0;
  dom.demoNextBtn.textContent = idx === steps.length - 1 ? t('demoDone') : t('demoNext');
  dom.demoHint.textContent = state.demoAuto ? t('demoHintAuto') : t('demoHintManual');
  dom.demoDots.forEach((dot, i) => {
    dot.classList.toggle('is-active', i === idx);
    dot.classList.toggle('is-done', i < idx);
  });
}

function applyDemoStep(stepIdx, { autoAdvance = true } = {}) {
  demoToken += 1;
  const myToken = demoToken;
  clearDemoTimer();

  state.demoStep = Math.max(0, Math.min(DEMO_CONFIG.length - 1, stepIdx));
  state.demoAuto = autoAdvance;

  const cfg = DEMO_CONFIG[state.demoStep];
  state.day = cfg.day;
  state.aligned = cfg.aligned;
  state.showRays = cfg.showRays;
  state.showTide = cfg.showTide;
  state.playing = cfg.playing;
  state.challengeActive = false;

  setCameraView(cfg.view, false);
  updateAllUI();
  renderDemoCard();

  if (autoAdvance && state.demoStep < DEMO_CONFIG.length - 1) {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (!state.demoActive || myToken !== demoToken || !state.demoAuto) return;
        demoTimer = setTimeout(() => {
          if (!state.demoActive || myToken !== demoToken || !state.demoAuto) return;
          applyDemoStep(state.demoStep + 1, { autoAdvance: true });
        }, 7500);
      });
    });
  }
}

function startDemo() {
  if (state.demoActive) {
    exitDemo(true);
    return;
  }
  demoSnapshotBefore = {
    day: state.day,
    playing: state.playing,
    speed: state.speed,
    aligned: state.aligned,
    showRays: state.showRays,
    showTide: state.showTide,
    view: state.view,
    challengeActive: state.challengeActive,
    panelOpen: state.panelOpen,
  };

  state.demoActive = true;
  if (window.innerWidth <= 900) {
    setPanelOpen(false);
  }
  dom.demoCard.hidden = false;
  dom.demoBtn.classList.add('is-active');
  dom.demoBtn.innerHTML = `⏹ <span>${t('demoStop')}</span>`;
  applyDemoStep(0, { autoAdvance: true });
}

function exitDemo(restoreSnapshot = true) {
  if (!state.demoActive) return;
  demoToken += 1;
  clearDemoTimer();
  state.demoActive = false;
  dom.demoCard.hidden = true;
  dom.demoBtn.classList.remove('is-active');
  dom.demoBtn.innerHTML = `▶ <span>${t('demoStart')}</span>`;

  if (restoreSnapshot && demoSnapshotBefore) {
    const prev = demoSnapshotBefore;
    state.day = prev.day;
    state.playing = prev.playing;
    state.speed = prev.speed;
    state.aligned = prev.aligned;
    state.showRays = prev.showRays;
    state.showTide = prev.showTide;
    state.challengeActive = prev.challengeActive;
    setPanelOpen(prev.panelOpen);
    setCameraView(prev.view, false);
    updateAllUI();
  }
  demoSnapshotBefore = null;
}

function setPanelOpen(open) {
  state.panelOpen = open;
  dom.panel.classList.toggle('is-open', open);
  dom.panelToggleBtn.setAttribute('aria-expanded', String(open));
}

// =========================================================================
// Event Listeners
// =========================================================================
function bindEvents() {
  dom.demoBtn.addEventListener('click', () => startDemo());
  dom.demoCloseBtn.addEventListener('click', () => exitDemo(true));
  dom.demoPrevBtn.addEventListener('click', () => {
    if (state.demoStep > 0) applyDemoStep(state.demoStep - 1, { autoAdvance: false });
  });
  dom.demoNextBtn.addEventListener('click', () => {
    if (state.demoStep < DEMO_CONFIG.length - 1) {
      applyDemoStep(state.demoStep + 1, { autoAdvance: false });
    } else {
      exitDemo(false);
    }
  });

  dom.soundBtn.addEventListener('click', () => {
    state.soundOn = !state.soundOn;
    dom.soundBtn.textContent = state.soundOn ? '🔊' : '🔇';
    dom.soundBtn.setAttribute('aria-pressed', String(state.soundOn));
    if (state.soundOn) playTone('chime');
  });

  dom.themeBtn.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
  });

  dom.langBtn.addEventListener('click', () => {
    state.lang = state.lang === 'zh' ? 'en' : 'zh';
    try { localStorage.setItem('kidslab.lang', state.lang); } catch { /* ignore */ }
    applyI18n();
  });

  dom.panelToggleBtn.addEventListener('click', () => {
    setPanelOpen(!state.panelOpen);
  });

  dom.daySlider.addEventListener('input', () => {
    if (state.demoActive) exitDemo(false);
    state.playing = false;
    state.day = normalizeDay(parseFloat(dom.daySlider.value));
    updateAllUI();
  });

  dom.playBtn.addEventListener('click', () => {
    if (state.demoActive) exitDemo(false);
    state.playing = !state.playing;
    updateAllUI();
  });

  dom.speedBtn.addEventListener('click', () => {
    state.speed = state.speed === 1 ? 3 : 1;
    updateAllUI();
  });

  for (const btn of dom.phaseBtns) {
    btn.addEventListener('click', () => {
      if (state.demoActive) exitDemo(false);
      state.playing = false;
      const p = PHASES.find((item) => item.id === btn.dataset.phase);
      if (p) {
        state.day = p.centerDay;
        updateAllUI();
        if (p.id === 'full') playTone(state.aligned ? 'eclipse' : 'howl');
        else playTone('chime');
      }
    });
  }

  for (const btn of dom.viewBtns) {
    btn.addEventListener('click', () => {
      if (state.demoActive) exitDemo(false);
      setCameraView(btn.dataset.view, false);
    });
  }

  dom.raysToggle.addEventListener('change', () => {
    if (state.demoActive) exitDemo(false);
    state.showRays = dom.raysToggle.checked;
    updateAllUI();
  });

  dom.alignToggle.addEventListener('change', () => {
    if (state.demoActive) exitDemo(false);
    state.aligned = dom.alignToggle.checked;
    updateAllUI();
    const snap = computeSnapshot(state);
    if (snap.eclipse.type !== 'none') playTone('eclipse');
  });

  dom.tideToggle.addEventListener('change', () => {
    if (state.demoActive) exitDemo(false);
    state.showTide = dom.tideToggle.checked;
    updateAllUI();
  });

  dom.challengeBtn.addEventListener('click', () => {
    if (state.demoActive) exitDemo(false);
    if (!state.challengeActive) {
      state.challengeActive = true;
      state.challengeIndex = 0;
    } else {
      state.challengeIndex = (state.challengeIndex + 1) % CHALLENGE_POOL.length;
    }
    dom.challengeFeedback.textContent = '';
    dom.challengeFeedback.className = 'challenge-feedback';
    // Move moon away from target so user actively drags it
    const q = CHALLENGE_POOL[state.challengeIndex];
    const targetP = PHASES.find((p) => p.id === q.id);
    if (targetP) {
      state.day = normalizeDay(targetP.centerDay + SYNODIC_MONTH * 0.35);
    }
    updateAllUI();
  });

  dom.checkChallengeBtn.addEventListener('click', () => {
    if (!state.challengeActive) return;
    const q = CHALLENGE_POOL[state.challengeIndex % CHALLENGE_POOL.length];
    const res = evaluateChallenge(q.id, state.day);
    state.challengeAttempts += 1;
    if (res.matched) {
      state.challengeSolved += 1;
      dom.challengeFeedback.textContent = t('challengeWin');
      dom.challengeFeedback.className = 'challenge-feedback is-good';
      playTone('win');
    } else {
      dom.challengeFeedback.textContent = t('challengeRetry');
      dom.challengeFeedback.className = 'challenge-feedback is-bad';
      playTone('chime');
    }
    renderChallengeUI();
  });

  dom.recordLogBtn.addEventListener('click', () => {
    if (state.demoActive) return;
    const snap = computeSnapshot(state);
    state.logs.unshift(formatLogEntry(snap));
    if (state.logs.length > 12) state.logs.length = 12;
    persistLogs();
    renderLogsUI();
    playTone('chime');
  });

  dom.clearLogsBtn.addEventListener('click', () => {
    if (state.demoActive) return;
    state.logs = [];
    persistLogs();
    renderLogsUI();
  });
}

// =========================================================================
// Boot
// =========================================================================
loadLogs();
applyTheme();
initThreeScene();
bindEvents();
applyI18n();
setCameraView('oblique', true);
