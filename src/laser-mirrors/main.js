import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import {
  GRID_W,
  GRID_H,
  CELL_SIZE,
  ROOMS,
  SANDBOX_PRESET,
  LASER_WAVELENGTHS,
  cellKey,
  normalizeAngleDeg,
  mirrorSymbolToAngle,
  gridToWorld,
  worldToGrid,
  isCellOccupiedByFixed,
  traceRoomBeams,
  traceSandboxRays,
} from './model.mjs';

const SAVE_KEY = 'kidslab.laser-mirrors';
const SOUND_KEY = 'kidslab.sound.muted';
const BEAM_Y = 0.54;
const DEMO_STEP_MS = 7500;

const COLOR_HEX = {
  white: { core: 0xf6fcff, glow: 0x5be8ff, css: '#7be8ff' },
  cyan: { core: 0xc2fbff, glow: 0x19e3ff, css: '#2ae8ff' },
  red: { core: 0xffd0d8, glow: 0xff3656, css: '#ff4b66' },
  blue: { core: 0xcce8ff, glow: 0x3b8bff, css: '#4895ff' },
  gold: { core: 0xfff3c4, glow: 0xffbe2e, css: '#ffd15c' },
  violet: { core: 0xeadbff, glow: 0x9b5cff, css: '#b17dff' },
};

const I18N = {
  zh: {
    doc: '激光镜屋 · KidsLab',
    back: '返回平台',
    title: '激光镜屋',
    demoStart: '完整演示',
    demoStop: '退出演示',
    controls: '实验台',
    nogl: '当前环境不支持 WebGL 3D 渲染，仍可通过右侧实验台按钮切换关卡、检验光路与学习反射定律。',
    hudRoom: '当前场景',
    hudMirrors: '镜子 / 水晶',
    hudLaw: '反射定律',
    modePuzzle: '镜屋关卡',
    modeSandbox: '自由沙盒',
    toolRack: '🪞 镀银平面镜',
    slashMirror: '右斜镜 (135°)',
    backslashMirror: '左斜镜 (45°)',
    gridTip: '点空格放镜 · 点已有镜旋转 90° · 再次点击可收回',
    actionTitle: '⚡ 发射与光学显示',
    liveBeam: '实时光束',
    showAngles: '法线与角度',
    fire: '发射激光',
    hint: '轻提示',
    clear: '收回镜子',
    nextRoom: '下一间',
    wavelengthTitle: '🌈 激光波长',
    sandboxToolTitle: '🧰 沙盒器件（点击实验台放置）',
    sbMirror: '平面镜',
    sbSplitter: '分光镜',
    sbCrystal: '水晶靶',
    sbErase: '移除',
    angleSliderTitle: '🎚 选中镜面角度',
    sbReset: '重置沙盒',
    sbLawSummary: '拖动滑块旋转平面镜，观察蓝色法线两侧：无论镜面转到什么角度，入射角 θᵢ 始终等于反射角 θᵣ！',
    kbdHint: '快捷键：1/2 切斜镜 · Space 发射 · H 提示 · R 清空 · 拖拽旋转 3D 视角',
    viewIso: '📐 经典斜视',
    viewTop: '🛰 俯视光路',
    viewClose: '🔍 镜面特写',
    viewLow: '✨ 光束漫游',
    demoWhat: '这是什么',
    demoPlay: '怎么玩',
    demoPrev: '← 上一步',
    demoNext: '下一步 →',
    demoFinish: '开始实验 ✓',
    demoAuto: '自动播放中 · 点击画面可接管',
    demoPaused: '已暂停自动播放 · 手动切步',
    winMirrors: '使用镜子',
    winBounces: '反射次数',
    winLaw: '反射角',
    again: '再试一次',
    sandboxBadge: '自由沙盒',
    room1Kicker: '入门廊 · 单镜转向',
    room1Title: '一面镜子，第一次转弯',
    room1Text: '点击光学实验台上的格子摆放 45° 镀银平面镜，让水平激光精确转折 90° 点亮水晶。',
    room2Kicker: '回音厅 · 绕墙折返',
    room2Title: '两次转弯，绕过高墙',
    room2Text: '黑色消光挡板挡住了直线通道，用两面镀银镜让光束先向下、再向右绕行。',
    room3Kicker: '双光廊 · 一束变两束',
    room3Title: '分光以后，两路都要到达',
    room3Text: '紫色分光镜让一半光直行、一半光 90° 反射。分别引导两路激光点亮两颗水晶。',
    room4Kicker: '双色厅 · 红蓝双航线',
    room4Title: '红蓝分流，各找各的水晶',
    room4Text: '白光分光后穿过红色和蓝色滤镜染色，把对应颜色的激光送进同色水晶靶。',
    room5Kicker: '折光廊 · 三镜迂回',
    room5Title: '三次反射，穿越迷宫挡板',
    room5Text: '利用 3 面平面镜在两道黑色挡板之间完成 Z 字折返，直击顶部水晶。',
    room6Kicker: '棱镜殿 · 三晶协奏',
    room6Title: '双分光镜，点亮三颗水晶',
    room6Text: '终极光学大考：结合两块分光镜与红蓝滤镜，用 3 面镜子同时点亮红、蓝、白三颗水晶！',
    lesson1: '入射角 θᵢ 永远等于反射角 θᵣ；45° 斜镜让水平光精确转折 90°。',
    lesson2: '同一面左斜镜 (45°) 会按来光方向分别把向右的光折向下、把向下的光折向右。',
    lesson3: '分光镜会同时保留直行透射光和 90° 反射光，把一束光变成两条光路。',
    lesson4: '彩色滤镜只让对应颜色的光通过；水晶靶需要匹配颜色的光才能激活能量环。',
    lesson5: '连续多次反射时，每次入射角都严格等于反射角，逐步反推光路最清晰。',
    lesson6: '先追踪主干直行光，再逐条核对两条分支与滤镜后的颜色，三路即可一气呵成。',
    hint1: '提示：激光在最下方一行向右射出，在水晶体正下方（第 4 列）放一面右斜镜 ╱。',
    hint2: '提示：在挡板左侧（第 3 列）放一面左斜镜 ╲ 让光向下，再在最底行同列放一面 ╲ 向右。',
    hint3: '提示：直行光到第 7 列用 ╲ 折向下；上方分光支路到第 2 行用 ╲ 折向左。',
    hint4: '提示：红光穿过红滤镜后在最右列用 ╱ 折向上；蓝光穿过滤镜后在底行用 ╱ 折向左。',
    hint5: '提示：第 3 列先用 ╲ 折向下，到底部第 5 行再用 ╲ 折向右，第 5 列用 ╱ 折向上。',
    hint6: '提示：最右红光用 ╱ 向上，左侧蓝光在底行用 ╱ 向左，中间白光在底行用 ╲ 向右。',
    statusReady: '点击光学实验台上的网格放置镀银平面镜 ✨',
    statusPlaced: '已放置镀银镜：观察蓝色法线与 θᵢ = θᵣ 扇面！',
    statusRotated: '镜面已旋转 90°，光路实时更新。',
    statusRemoved: '已收回该镜子。',
    statusLimit: (n) => `本间最多使用 ${n} 面镜子，点击已有镜子可旋转或收回。`,
    statusCleared: '已清空本间镜子，重新规划光路吧。',
    statusMiss: '激光已发射，但还没点亮全部水晶——看看光束停在哪里。',
    statusWrongColor: '激光击中了水晶，但颜色不匹配！检查经过了哪块滤镜。',
    statusWin: '🎉 全部水晶点亮！反射定律完美命中！',
    statusSandboxPlaced: '已放置在自由沙盒，拖动右侧滑块可连续调节 0°–175°！',
    statusSandboxSelected: (a) => `已选中镜面（${a}°），拖动滑块微调任意反射角。`,
    winTitle: '全室水晶已点亮！',
    winSummary: (code) => `你用精准的光学反射通过了 ${code}，入射角与反射角完美相等！`,
    winAllDone: '太棒了！你已通关全部 6 间 3D 光学镜屋，快去自由沙盒探索任意角度反射吧！',
    sandboxPromptBtn: '进入自由沙盒',
  },
  en: {
    doc: 'Laser Mirror House · KidsLab',
    back: 'Platform',
    title: 'Laser Mirror House',
    demoStart: 'Guided Demo',
    demoStop: 'Exit Demo',
    controls: 'Optics Deck',
    nogl: 'WebGL 3D is unavailable here; you can still switch levels, fire beams, and explore reflection.',
    hudRoom: 'Chamber',
    hudMirrors: 'Mirrors / Crystals',
    hudLaw: 'Reflection Law',
    modePuzzle: 'Puzzle Rooms',
    modeSandbox: 'Free Sandbox',
    toolRack: '🪞 Silvered Mirrors',
    slashMirror: 'Slash (135°)',
    backslashMirror: 'Backslash (45°)',
    gridTip: 'Click empty cell to place · Click mirror to rotate 90° · Click again to remove',
    actionTitle: '⚡ Laser & Overlays',
    liveBeam: 'Live Beam',
    showAngles: 'Normal & Angles',
    fire: 'Fire Laser',
    hint: 'Hint',
    clear: 'Clear Mirrors',
    nextRoom: 'Next Room',
    wavelengthTitle: '🌈 Laser Wavelength',
    sandboxToolTitle: '🧰 Sandbox Optics (Click Board)',
    sbMirror: 'Mirror',
    sbSplitter: 'Splitter',
    sbCrystal: 'Crystal',
    sbErase: 'Remove',
    angleSliderTitle: '🎚 Selected Mirror Angle',
    sbReset: 'Reset Sandbox',
    sbLawSummary: 'Drag the angle slider to rotate the mirror: at every angle, incidence θᵢ always equals reflection θᵣ!',
    kbdHint: 'Keys: 1/2 mirror · Space fire · H hint · R clear · Drag to orbit 3D bench',
    viewIso: '📐 Isometric',
    viewTop: '🛰 Top View',
    viewClose: '🔍 Mirror Close-up',
    viewLow: '✨ Low Glide',
    demoWhat: 'What is this',
    demoPlay: 'How to play',
    demoPrev: '← Prev',
    demoNext: 'Next →',
    demoFinish: 'Start Lab ✓',
    demoAuto: 'Auto-playing · Click scene to take over',
    demoPaused: 'Auto-play paused · Manual step',
    winMirrors: 'Mirrors',
    winBounces: 'Bounces',
    winLaw: 'Angles',
    again: 'Replay',
    sandboxBadge: 'Sandbox',
    room1Kicker: 'Entry Hall · Single Turn',
    room1Title: 'One Mirror, First 90° Turn',
    room1Text: 'Place a 45° silvered mirror on the optical breadboard to bend the laser 90° into the crystal.',
    room2Kicker: 'Echo Chamber · Around Baffles',
    room2Title: 'Two Turns Around the Wall',
    room2Text: 'Anodized beam blocks seal the direct path. Use two mirrors to route down and across.',
    room3Kicker: 'Twin Gallery · Beam Splitter',
    room3Title: 'Split One Beam Into Two',
    room3Text: 'The dichroic splitter transmits one ray straight and reflects a twin ray 90°. Light both crystals.',
    room4Kicker: 'Chroma Hall · Red & Blue',
    room4Title: 'Filter Colors to Matching Crystals',
    room4Text: 'White light splits and passes through red and blue optical filters. Route each beam to its matching crystal.',
    room5Kicker: 'Zigzag Corridor · Three Mirrors',
    room5Title: 'Three Bounces Through Baffles',
    room5Text: 'Thread the laser in a Z-path around two staggered baffles using three silvered mirrors.',
    room6Kicker: 'Prism Sanctum · Triple Crystal',
    room6Title: 'Dual Splitters, Three Crystals',
    room6Text: 'Master challenge: combine two splitters, color filters, and three mirrors to energize all three crystals!',
    lesson1: 'Angle of incidence θᵢ always equals angle of reflection θᵣ; a 45° mirror turns a ray by 90°.',
    lesson2: 'The same backslash (45°) mirror turns rightward light down and downward light right.',
    lesson3: 'A beam splitter lets straight light pass while reflecting a synchronized 90° twin beam.',
    lesson4: 'Optical filters tint white light; colored crystal targets only energize for matching colors.',
    lesson5: 'Trace backwards from the crystal target to plan multi-bounce mirror coordinates cleanly.',
    lesson6: 'Solve the main transmitted branch first, then align each split branch and check filter colors.',
    hint1: 'Hint: Place a slash mirror ╱ directly below the crystal on the emitter row (column 4).',
    hint2: 'Hint: Place a backslash ╲ left of the wall (column 3) to go down, and another ╲ on the bottom row.',
    hint3: 'Hint: Use ╲ on column 7 to send the straight ray down, and ╲ on row 2 to turn the upper ray left.',
    hint4: 'Hint: Place ╱ on the right for the red beam going up, and ╱ on the bottom for the blue beam going left.',
    hint5: 'Hint: Put ╲ at col 3 row 2, ╲ at col 3 row 5, and ╱ at col 5 row 5 to reach the top crystal.',
    hint6: 'Hint: Put ╱ at col 8 row 3 (red up), ╱ at col 3 row 6 (blue left), and ╲ at col 6 row 6 (white right).',
    statusReady: 'Click any open breadboard cell to place a silvered mirror ✨',
    statusPlaced: 'Mirror placed — check the blue normal line and equal θᵢ = θᵣ fans!',
    statusRotated: 'Mirror rotated 90° — beam updated.',
    statusRemoved: 'Mirror removed from bench.',
    statusLimit: (n) => `This room allows up to ${n} mirrors. Click an existing mirror to rotate or remove it.`,
    statusCleared: 'Mirrors cleared — ready for a fresh route.',
    statusMiss: 'Laser fired, not all crystals lit yet. Follow where the beam ends.',
    statusWrongColor: 'Beam hit a crystal with the wrong color! Check the optical filter.',
    statusWin: '🎉 All crystals energized! Law of reflection mastered!',
    statusSandboxPlaced: 'Placed in Sandbox! Drag the angle slider to test 0°–175°.',
    statusSandboxSelected: (a) => `Selected mirror (${a}°). Drag the slider to rotate smoothly.`,
    winTitle: 'All Crystals Energized!',
    winSummary: (code) => `You cleared ${code} with exact optical reflection (θᵢ = θᵣ)!`,
    winAllDone: 'Amazing! You cleared all 6 optical chambers. Try Free Sandbox for any-angle reflection!',
    sandboxPromptBtn: 'Open Sandbox',
  },
};

const DEMO_STEPS = [
  {
    zh: {
      title: '欢迎来到 3D 光学激光实验台！',
      what: '这是一张精密暗色光学面包板：左侧金属筒是激光发射器，远处晶莹剔透的是光敏水晶靶标。',
      play: '你可以自由拖拽旋转 3D 视角、滚轮缩放，或点击底部 4 个视角按钮快速切换观察角度。',
    },
    en: {
      title: 'Welcome to the 3D Optical Laser Bench!',
      what: 'A precision dark optical breadboard with a metallic laser emitter on the left and crystalline photoreceptor targets.',
      play: 'Drag to orbit in 3D, scroll to zoom, or pick any of the 4 camera presets along the bottom bar.',
    },
  },
  {
    zh: {
      title: '摆放镀银平面镜与「入射角 = 反射角」',
      what: '当水平激光击中 45° 镀银平面镜时，蓝色虚线标出镜面法线，两侧扇面直观展示 θᵢ = 45° = θᵣ！',
      play: '点击实验台空格即可放镜，再次点击镜子可旋转 90° 或收回；随时开关「法线与角度」辅助线。',
    },
    en: {
      title: 'Silvered Mirrors & Equal Angles (θᵢ = θᵣ)',
      what: 'When the beam hits a 45° silvered mirror, the dashed blue normal line and glowing sectors prove θᵢ = 45° = θᵣ.',
      play: 'Click an open cell to place a mirror, click again to rotate 90° or pick up, and toggle angle overlays anytime.',
    },
  },
  {
    zh: {
      title: '点亮光敏水晶与实时/预测模式',
      what: '当反射激光精准命中水晶靶标时，水晶能量环会瞬间激活并绽放庆祝光粒！',
      play: '默认开启「实时光束」方便探索；关闭它即可进入经典「先在脑中预测，再按 ⚡ 发射激光」挑战模式。',
    },
    en: {
      title: 'Energizing Crystals & Live / Predict Mode',
      what: 'When the reflected beam hits a crystal sensor, its energy halos spin up and release celebratory sparks!',
      play: 'Keep Live Beam on to experiment freely, or toggle it off to predict the route mentally before clicking ⚡ Fire.',
    },
  },
  {
    zh: {
      title: '分光镜与彩色滤镜：多路光束协奏',
      what: '进阶关卡加入紫色分光镜（一束变两束）与红/蓝光学滤镜，不同颜色的激光必须命中同色水晶！',
      play: '在右侧面板切换 L-01 到 L-06 六间镜屋，卡住时可点「💡 轻提示」获取思路启发。',
    },
    en: {
      title: 'Beam Splitters & Color Filters',
      what: 'Advanced chambers add violet beam splitters and red/blue optical filters — each crystal demands matching light!',
      play: 'Switch across rooms L-01 through L-06 on the right deck, or tap 💡 Hint whenever you want a nudge.',
    },
  },
  {
    zh: {
      title: '自由光学沙盒：验证任意角度反射',
      what: '切换到「自由沙盒」后，可以自由切换 5 种激光波长，并连续调节镜面 0°–175° 的任意角度！',
      play: '看这面 120° 镜面：入射角与反射角同步变为 30° = 30°。演示结束后，亲手拖动滑块试试吧！',
    },
    en: {
      title: 'Free Sandbox: Any-Angle Reflection',
      what: 'Switch to Free Sandbox to pick from 5 laser wavelengths and rotate mirrors continuously from 0° to 175°!',
      play: 'Watch this 120° mirror produce θᵢ = 30° = θᵣ in real time. After the demo, drag the slider to test any angle!',
    },
  },
];

const CAMERA_PRESETS = {
  iso: { pos: new THREE.Vector3(1.4, 8.2, 8.8), target: new THREE.Vector3(0.9, 0.2, 0.35) },
  top: { pos: new THREE.Vector3(0, 11.4, 0.65), target: new THREE.Vector3(0, 0, 0) },
  close: { pos: new THREE.Vector3(0.2, 3.8, 4.4), target: new THREE.Vector3(-0.3, 0.55, 0.4) },
  low: { pos: new THREE.Vector3(-6.4, 3.1, 5.4), target: new THREE.Vector3(0.5, 0.45, 0) },
};

const $ = (s) => document.querySelector(s);

class SoundEngine {
  constructor() {
    try {
      this.muted = ['true', '1'].includes(localStorage.getItem(SOUND_KEY));
    } catch {
      this.muted = false;
    }
    this.ctx = null;
  }
  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }
  tone(freq, dur = 0.1, type = 'sine', gain = 0.08, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }
  click() { this.tone(540, 0.06, 'triangle', 0.06); }
  rotate() { this.tone(680, 0.07, 'sine', 0.055); }
  fire() { this.tone(280, 0.14, 'sawtooth', 0.035); this.tone(840, 0.16, 'sine', 0.04, 0.03); }
  win() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.24, 'triangle', 0.07, i * 0.08));
  }
  toggle() {
    this.muted = !this.muted;
    try { localStorage.setItem(SOUND_KEY, String(this.muted)); } catch {}
    return !this.muted;
  }
}

const sfx = new SoundEngine();

// App state
const state = {
  lang: document.documentElement.lang === 'en' ? 'en' : 'zh',
  theme: document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
  mode: 'puzzle', // 'puzzle' | 'sandbox'
  roomIndex: 0,
  completed: new Set(),
  selectedTool: 'slash', // 'slash' | 'backslash'
  mirrors: new Map(), // cellKey -> '/' | '\'
  liveBeam: true,
  beamLit: true,
  showAngles: true,
  viewPreset: 'iso',
  // Sandbox state
  sandboxSource: { ...SANDBOX_PRESET.source },
  sandboxItems: SANDBOX_PRESET.items.map((it) => ({ ...it })),
  sandboxTool: 'mirror', // 'mirror' | 'splitter' | 'target' | 'erase'
  selectedSandboxId: SANDBOX_PRESET.items[0].id,
  // Trace results
  trace: { segments: [], bounces: [], litTargets: [], wrongColorTargets: [], allLit: false },
  wonThisRoom: false,
  // Demo state
  demoActive: false,
  demoStep: 0,
  demoAutoPaused: false,
  demoTimer: 0,
  demoSnapshot: null,
};

function loadProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
    if (Array.isArray(raw.completed)) {
      raw.completed.forEach((idx) => {
        if (Number.isInteger(idx) && idx >= 0 && idx < ROOMS.length) state.completed.add(idx);
      });
    }
  } catch { /* ignore */ }
}

function saveProgress() {
  if (state.demoActive) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      completed: [...state.completed],
      unlocked: Math.min(ROOMS.length - 1, state.completed.size),
    }));
  } catch { /* ignore */ }
}

function tr(key, ...args) {
  const val = I18N[state.lang][key] ?? I18N.zh[key] ?? key;
  return typeof val === 'function' ? val(...args) : val;
}

// ============================================================
// Three.js 3D Optical Breadboard Engine
// ============================================================
let renderer = null;
let scene = null;
let camera = null;
let controls = null;
let isSoftwareGL = false;
let webglReady = false;

const sceneGroups = {
  staticBench: new THREE.Group(),
  components: new THREE.Group(),
  beams: new THREE.Group(),
  angles: new THREE.Group(),
  particles: new THREE.Group(),
};

let raycaster = null;
let boardHitPlane = null;
let hoverTile = null;
let emitterGroup = null;
let emitterLensMat = null;
let ambientLight = null;
let hemiLight = null;
let keyLight = null;
let rimLight = null;

// Dynamic animation registries
let animatedMirrors = []; // { group, targetRotY }
let animatedCrystals = []; // { group, halo1, halo2, coreMat, lit, wrong }
let photonPulses = []; // { mesh, p1, p2, speed, offset }
let sparkleParticles = []; // { mesh, vx, vy, vz, life, maxLife }

// Camera smooth tween
let camTween = null;
let controlsMoving = false;
let needsRender = true;
let rafId = 0;
let lastFrameTime = 0;
let hiddenPaused = false;

function makeBreadboardTexture() {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = Math.round((size * GRID_H) / GRID_W);
  const ctx = c.getContext('2d');
  const w = c.width;
  const h = c.height;

  // Anodized optical aluminum gradient
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#101d2e');
  bg.addColorStop(0.5, '#0c1725');
  bg.addColorStop(1, '#08101b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const cw = w / GRID_W;
  const ch = h / GRID_H;

  // Precision M6 mounting holes (3x3 per cell)
  ctx.fillStyle = 'rgba(130, 215, 255, 0.16)';
  for (let gy = 0; gy < GRID_H; gy++) {
    for (let gx = 0; gx < GRID_W; gx++) {
      for (let sy = 1; sy <= 3; sy++) {
        for (let sx = 1; sx <= 3; sx++) {
          const px = gx * cw + (sx / 4) * cw;
          const py = gy * ch + (sy / 4) * ch;
          ctx.beginPath();
          ctx.arc(px, py, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // Grid lines
  ctx.strokeStyle = 'rgba(72, 210, 248, 0.24)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= GRID_W; x++) {
    ctx.beginPath();
    ctx.moveTo(x * cw, 0);
    ctx.lineTo(x * cw, h);
    ctx.stroke();
  }
  for (let y = 0; y <= GRID_H; y++) {
    ctx.beginPath();
    ctx.moveTo(0, y * ch);
    ctx.lineTo(w, y * ch);
    ctx.stroke();
  }

  // Subtle cell center crosshairs
  ctx.strokeStyle = 'rgba(92, 232, 255, 0.16)';
  ctx.lineWidth = 1.4;
  for (let gy = 0; gy < GRID_H; gy++) {
    for (let gx = 0; gx < GRID_W; gx++) {
      const cx = (gx + 0.5) * cw;
      const cy = (gy + 0.5) * ch;
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy);
      ctx.lineTo(cx + 8, cy);
      ctx.moveTo(cx, cy - 8);
      ctx.lineTo(cx, cy + 8);
      ctx.stroke();
    }
  }

  // Coordinate engravings
  ctx.fillStyle = 'rgba(130, 224, 255, 0.36)';
  ctx.font = 'bold 16px monospace';
  for (let gx = 0; gx < GRID_W; gx++) {
    ctx.fillText(String.fromCharCode(65 + gx), gx * cw + 8, 20);
  }
  for (let gy = 0; gy < GRID_H; gy++) {
    ctx.fillText(String(gy + 1), 8, gy * ch + ch - 8);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = isSoftwareGL ? 1 : 4;
  return tex;
}

function makeAngleSprite(text, colorHex = '#7be8ff') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 76;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(7, 16, 28, 0.86)';
  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(6, 6, 244, 64, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f2fbff';
  ctx.font = 'bold 30px "Avenir Next", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 39);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.28, 0.38, 1);
  return sprite;
}

function buildOpticalBench() {
  const bw = GRID_W * CELL_SIZE;
  const bh = GRID_H * CELL_SIZE;

  // Main anodized optical breadboard plate
  const tex = makeBreadboardTexture();
  const topGeo = new THREE.PlaneGeometry(bw, bh);
  const topMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.42,
    metalness: 0.55,
  });
  const topPlate = new THREE.Mesh(topGeo, topMat);
  topPlate.rotation.x = -Math.PI / 2;
  topPlate.position.y = 0.005;
  sceneGroups.staticBench.add(topPlate);

  // Heavy machined aluminum chassis underneath
  const chassisGeo = new RoundedBoxGeometry(bw + 0.58, 0.42, bh + 0.58, 3, 0.08);
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x162436,
    roughness: 0.35,
    metalness: 0.72,
  });
  const chassis = new THREE.Mesh(chassisGeo, chassisMat);
  chassis.position.y = -0.21;
  sceneGroups.staticBench.add(chassis);

  // Subtle cyan optical rail trim
  const trimGeo = new RoundedBoxGeometry(bw + 0.64, 0.05, bh + 0.64, 2, 0.02);
  const trimMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.38,
  });
  const trim = new THREE.Mesh(trimGeo, trimMat);
  trim.position.y = -0.06;
  sceneGroups.staticBench.add(trim);

  // 4 vibration-isolation rubber/brass feet
  const footGeo = new THREE.CylinderGeometry(0.28, 0.34, 0.24, 18);
  const footMat = new THREE.MeshStandardMaterial({ color: 0x263241, roughness: 0.6, metalness: 0.4 });
  const fx = bw / 2 - 0.15;
  const fz = bh / 2 - 0.15;
  [[-fx, -fz], [fx, -fz], [-fx, fz], [fx, fz]].forEach(([x, z]) => {
    const f = new THREE.Mesh(footGeo, footMat);
    f.position.set(x, -0.52, z);
    sceneGroups.staticBench.add(f);
  });

  // Invisible raycast target plane
  const hitGeo = new THREE.PlaneGeometry(bw, bh);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  boardHitPlane = new THREE.Mesh(hitGeo, hitMat);
  boardHitPlane.rotation.x = -Math.PI / 2;
  boardHitPlane.position.y = 0.015;
  sceneGroups.staticBench.add(boardHitPlane);

  // Hover highlight frame
  const hGeo = new THREE.RingGeometry(CELL_SIZE * 0.34, CELL_SIZE * 0.44, 4);
  hGeo.rotateZ(Math.PI / 4);
  hGeo.rotateX(-Math.PI / 2);
  const hMat = new THREE.MeshBasicMaterial({
    color: 0x3cf2ff,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
  });
  hoverTile = new THREE.Mesh(hGeo, hMat);
  hoverTile.position.y = 0.025;
  hoverTile.visible = false;
  sceneGroups.staticBench.add(hoverTile);
}

function buildLaserEmitter() {
  const g = new THREE.Group();
  // Pedestal base
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.38, 0.22, 20),
    new THREE.MeshStandardMaterial({ color: 0x1d2d40, metalness: 0.78, roughness: 0.28 }),
  );
  base.position.y = 0.11;
  g.add(base);

  // Vertical post
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 0.42, 16),
    new THREE.MeshStandardMaterial({ color: 0x8ea4b8, metalness: 0.85, roughness: 0.22 }),
  );
  post.position.y = 0.36;
  g.add(post);

  // Horizontal laser barrel along +X
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.19, 0.82, 20),
    new THREE.MeshStandardMaterial({ color: 0x22364d, metalness: 0.82, roughness: 0.25 }),
  );
  barrel.rotation.z = -Math.PI / 2;
  barrel.position.set(-0.08, BEAM_Y, 0);
  g.add(barrel);

  // Brass collar & cooling rings
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a64a, metalness: 0.88, roughness: 0.22 });
  [-0.28, -0.14, 0.18].forEach((ox) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.024, 10, 22), brassMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(ox, BEAM_Y, 0);
    g.add(ring);
  });

  // Glowing aperture lens
  emitterLensMat = new THREE.MeshBasicMaterial({ color: 0x62f0ff });
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 18), emitterLensMat);
  lens.rotation.z = -Math.PI / 2;
  lens.position.set(0.34, BEAM_Y, 0);
  g.add(lens);

  emitterGroup = g;
  sceneGroups.staticBench.add(emitterGroup);
}

function createMirrorMesh(angleDeg, isSelected = false) {
  const g = new THREE.Group();

  // Rotary stage base
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.43, 0.1, 24),
    new THREE.MeshStandardMaterial({ color: 0x1b2b3d, metalness: 0.75, roughness: 0.32 }),
  );
  base.position.y = 0.05;
  g.add(base);

  // Graduated brass ring
  const brassRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.36, 0.022, 10, 28),
    new THREE.MeshStandardMaterial({ color: 0xd8ad56, metalness: 0.88, roughness: 0.22 }),
  );
  brassRing.rotation.x = Math.PI / 2;
  brassRing.position.y = 0.105;
  g.add(brassRing);

  // Rotating turret sub-group
  const turret = new THREE.Group();
  const targetRotY = -(normalizeAngleDeg(angleDeg) * Math.PI) / 180;
  turret.rotation.y = targetRotY;
  g.add(turret);

  // Fork posts
  const postMat = new THREE.MeshStandardMaterial({ color: 0x8ea4ba, metalness: 0.82, roughness: 0.24 });
  [-0.36, 0.36].forEach((px) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.62, 10), postMat);
    p.position.set(px, 0.4, 0);
    turret.add(p);
  });

  // Silvered glass mirror plate (aligned along local X axis)
  const plateGeo = new RoundedBoxGeometry(0.84, 0.56, 0.06, 2, 0.015);
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xdff6ff,
    metalness: 0.94,
    roughness: 0.07,
    emissive: 0x184866,
    emissiveIntensity: 0.35,
  });
  const plate = new THREE.Mesh(plateGeo, silverMat);
  plate.position.y = BEAM_Y;
  turret.add(plate);

  // Brushed frame top/bottom rail
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x263b52, metalness: 0.78, roughness: 0.28 });
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.045, 0.085), frameMat);
  topBar.position.y = BEAM_Y + 0.28;
  turret.add(topBar);
  const botBar = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.045, 0.085), frameMat);
  botBar.position.y = BEAM_Y - 0.28;
  turret.add(botBar);

  if (isSelected) {
    const selRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.53, 28),
      new THREE.MeshBasicMaterial({ color: 0x3cf2ff, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
    );
    selRing.rotation.x = -Math.PI / 2;
    selRing.position.y = 0.025;
    g.add(selRing);
  }

  animatedMirrors.push({ turret, targetRotY });
  return g;
}

function createSplitterMesh(angleDeg) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.4, 0.1, 20),
    new THREE.MeshStandardMaterial({ color: 0x2a1f44, metalness: 0.72, roughness: 0.3 }),
  );
  base.position.y = 0.05;
  g.add(base);

  const turret = new THREE.Group();
  turret.rotation.y = -(normalizeAngleDeg(angleDeg) * Math.PI) / 180;
  g.add(turret);

  // Dichroic semi-transparent violet glass plate
  const glass = new THREE.Mesh(
    new RoundedBoxGeometry(0.82, 0.58, 0.09, 2, 0.02),
    new THREE.MeshStandardMaterial({
      color: 0xc8a4ff,
      emissive: 0x6d35e8,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.62,
      roughness: 0.1,
      metalness: 0.3,
    }),
  );
  glass.position.y = BEAM_Y;
  turret.add(glass);

  // Brass frame edges
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xe3b85d, metalness: 0.88, roughness: 0.22 });
  [-0.41, 0.41].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.66, 10), frameMat);
    post.position.set(px, 0.44, 0);
    turret.add(post);
  });

  return g;
}

function createFilterMesh(colorName) {
  const g = new THREE.Group();
  const col = COLOR_HEX[colorName] || COLOR_HEX.red;

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.34, 0.1, 18),
    new THREE.MeshStandardMaterial({ color: 0x1d2d3d, metalness: 0.75, roughness: 0.3 }),
  );
  base.position.y = 0.05;
  g.add(base);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.035, 12, 24),
    new THREE.MeshStandardMaterial({ color: 0x9bb0c4, metalness: 0.85, roughness: 0.2 }),
  );
  ring.position.y = BEAM_Y;
  ring.rotation.y = Math.PI / 4;
  g.add(ring);

  const disk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.29, 0.29, 0.06, 22),
    new THREE.MeshStandardMaterial({
      color: col.glow,
      emissive: col.glow,
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.62,
      roughness: 0.12,
    }),
  );
  disk.rotation.x = Math.PI / 2;
  disk.rotation.z = Math.PI / 4;
  disk.position.y = BEAM_Y;
  g.add(disk);

  return g;
}

function createWallMesh() {
  const g = new THREE.Group();
  const pillar = new THREE.Mesh(
    new RoundedBoxGeometry(0.86, 0.92, 0.86, 2, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x1a222d, metalness: 0.55, roughness: 0.62 }),
  );
  pillar.position.y = 0.46;
  g.add(pillar);

  // Optical baffle fins
  const finMat = new THREE.MeshStandardMaterial({ color: 0x2a3545, metalness: 0.65, roughness: 0.45 });
  [0.24, 0.5, 0.76].forEach((y) => {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.9), finMat);
    fin.position.y = y;
    g.add(fin);
  });

  // Subtle amber warning strip
  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(0.88, 0.04, 0.88),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.6 }),
  );
  strip.position.y = 0.9;
  g.add(strip);

  return g;
}

function createCrystalMesh(colorName, lit, wrong) {
  const g = new THREE.Group();
  const col = COLOR_HEX[colorName] || COLOR_HEX.white;

  // Sensor socket
  const socket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.42, 0.14, 22),
    new THREE.MeshStandardMaterial({ color: 0x1c2d40, metalness: 0.78, roughness: 0.28 }),
  );
  socket.position.y = 0.07;
  g.add(socket);

  // Crystal cluster
  const coreMat = new THREE.MeshStandardMaterial({
    color: lit ? col.core : col.glow,
    emissive: wrong ? 0xff9f1c : col.glow,
    emissiveIntensity: lit ? 1.55 : wrong ? 0.85 : 0.28,
    roughness: 0.12,
    metalness: 0.15,
    transparent: true,
    opacity: lit ? 0.96 : 0.76,
  });

  const mainCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), coreMat);
  mainCrystal.scale.set(0.82, 1.52, 0.82);
  mainCrystal.position.y = BEAM_Y + 0.06;
  g.add(mainCrystal);

  const side1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), coreMat);
  side1.scale.set(0.75, 1.3, 0.75);
  side1.position.set(0.22, 0.38, 0.12);
  side1.rotation.z = -0.35;
  g.add(side1);

  const side2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), coreMat);
  side2.scale.set(0.75, 1.25, 0.75);
  side2.position.set(-0.2, 0.34, -0.14);
  side2.rotation.z = 0.38;
  g.add(side2);

  // Energy halo rings
  const haloMat = new THREE.MeshBasicMaterial({
    color: wrong ? 0xffa62b : col.glow,
    transparent: true,
    opacity: lit ? 0.9 : wrong ? 0.65 : 0.22,
  });
  const halo1 = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.024, 10, 28), haloMat);
  halo1.rotation.x = Math.PI / 2;
  halo1.position.y = 0.18;
  g.add(halo1);

  const halo2 = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.018, 8, 24), haloMat);
  halo2.position.y = BEAM_Y + 0.05;
  halo2.visible = lit || wrong;
  g.add(halo2);

  animatedCrystals.push({ group: g, mainCrystal, halo1, halo2, coreMat, lit, wrong });
  return g;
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

function spawnCelebrationSparks(wx, wz, colorHex) {
  const geo = new THREE.OctahedronGeometry(0.055, 0);
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const count = isSoftwareGL ? 8 : 16;
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(geo, mat.clone());
    mesh.position.set(wx, BEAM_Y, wz);
    const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const spd = 0.9 + Math.random() * 1.4;
    sceneGroups.particles.add(mesh);
    sparkleParticles.push({
      mesh,
      vx: Math.cos(ang) * spd,
      vy: 1.4 + Math.random() * 1.6,
      vz: Math.sin(ang) * spd,
      life: 0,
      maxLife: 0.9 + Math.random() * 0.5,
    });
  }
}

function buildBeamVisuals(trace) {
  disposeGroup(sceneGroups.beams);
  disposeGroup(sceneGroups.angles);
  photonPulses = [];

  if (!state.beamLit) return;

  const up = new THREE.Vector3(0, 1, 0);

  trace.segments.forEach((seg, idx) => {
    const p1w = gridToWorld(seg.x1, seg.y1);
    const p2w = gridToWorld(seg.x2, seg.y2);
    const v1 = new THREE.Vector3(p1w.wx, BEAM_Y, p1w.wz);
    const v2 = new THREE.Vector3(p2w.wx, BEAM_Y, p2w.wz);
    const dir = new THREE.Vector3().subVectors(v2, v1);
    const len = dir.length();
    if (len < 0.02) return;

    const mid = new THREE.Vector3().addVectors(v1, v2).multiplyScalar(0.5);
    const quat = new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize());
    const col = COLOR_HEX[seg.color] || COLOR_HEX.white;

    // Outer volumetric additive glow sheath
    const outerMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, len, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: col.glow,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    outerMesh.position.copy(mid);
    outerMesh.quaternion.copy(quat);
    sceneGroups.beams.add(outerMesh);

    // Bright hot core
    const coreMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, len, 10),
      new THREE.MeshBasicMaterial({ color: col.core }),
    );
    coreMesh.position.copy(mid);
    coreMesh.quaternion.copy(quat);
    sceneGroups.beams.add(coreMesh);

    // Animated traveling photon pulse
    const pulse = new THREE.Mesh(
      new THREE.SphereGeometry(0.072, 10, 10),
      new THREE.MeshBasicMaterial({
        color: col.core,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    sceneGroups.beams.add(pulse);
    photonPulses.push({
      mesh: pulse,
      v1,
      v2,
      speed: 1.5 / Math.max(len, 0.8),
      offset: (idx * 0.27) % 1,
    });
  });

  // Bounce impact flares + 3D Normal & Angle Sector Overlays
  trace.bounces.forEach((b) => {
    const bw = gridToWorld(b.x, b.y);
    const col = COLOR_HEX[b.color] || COLOR_HEX.white;

    // Impact glow sphere
    const flare = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 12, 12),
      new THREE.MeshBasicMaterial({
        color: col.core,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    flare.position.set(bw.wx, BEAM_Y, bw.wz);
    sceneGroups.beams.add(flare);

    if (!state.showAngles) return;

    // 1. Dashed 3D Normal Line (extending in both +n and -n along the optical plane)
    const normalLen = 0.92;
    const nStart = new THREE.Vector3(bw.wx - b.nx * 0.3, BEAM_Y + 0.01, bw.wz - b.ny * 0.3);
    const nEnd = new THREE.Vector3(bw.wx + b.nx * normalLen, BEAM_Y + 0.01, bw.wz + b.ny * normalLen);
    const nGeo = new THREE.BufferGeometry().setFromPoints([nStart, nEnd]);
    const nMat = new THREE.LineDashedMaterial({
      color: 0x7dd3fc,
      dashSize: 0.1,
      gapSize: 0.07,
      transparent: true,
      opacity: 0.95,
    });
    const normalLine = new THREE.Line(nGeo, nMat);
    normalLine.computeLineDistances();
    sceneGroups.angles.add(normalLine);

    // 2. Incident & Reflected 3D Angle Sectors (fans on XZ plane at BEAM_Y)
    const fanRadius = 0.62;
    const nAng = Math.atan2(b.ny, b.nx);
    const inAng = Math.atan2(-b.inDy, -b.inDx); // points back toward incoming source
    const outAng = Math.atan2(b.outDy, b.outDx);

    function addSector(a1, a2, hexColor) {
      let diff = a2 - a1;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) < 0.02) return;
      const segs = 14;
      const verts = [];
      for (let i = 0; i < segs; i++) {
        const t0 = a1 + (diff * i) / segs;
        const t1 = a1 + (diff * (i + 1)) / segs;
        verts.push(
          bw.wx, BEAM_Y - 0.01, bw.wz,
          bw.wx + Math.cos(t0) * fanRadius, BEAM_Y - 0.01, bw.wz + Math.sin(t0) * fanRadius,
          bw.wx + Math.cos(t1) * fanRadius, BEAM_Y - 0.01, bw.wz + Math.sin(t1) * fanRadius,
        );
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      const m = new THREE.MeshBasicMaterial({
        color: hexColor,
        transparent: true,
        opacity: 0.36,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      sceneGroups.angles.add(new THREE.Mesh(g, m));
    }

    addSector(nAng, inAng, 0xffd15c); // Incident angle sector (warm amber)
    addSector(nAng, outAng, 0x34e3a0); // Reflected angle sector (emerald)

    // 3. Floating angle label sprite
    const label = `${b.incidentDeg}° = ${b.reflectedDeg}°`;
    const sprite = makeAngleSprite(label, col.css);
    sprite.position.set(bw.wx + b.nx * 0.45, BEAM_Y + 0.64, bw.wz + b.ny * 0.45);
    sceneGroups.angles.add(sprite);
  });
}

function rebuildSceneComponents() {
  if (!webglReady) return;
  disposeGroup(sceneGroups.components);
  animatedMirrors = [];
  animatedCrystals = [];

  if (state.mode === 'puzzle') {
    const room = ROOMS[state.roomIndex];
    // Position emitter
    const ew = gridToWorld(-0.56, room.source.y);
    emitterGroup.position.set(ew.wx, 0, ew.wz);
    const eCol = COLOR_HEX[room.source.color] || COLOR_HEX.white;
    emitterLensMat.color.setHex(eCol.glow);

    // Fixed items
    room.fixed.forEach((f) => {
      const w = gridToWorld(f.x, f.y);
      let mesh = null;
      if (f.type === 'wall') mesh = createWallMesh();
      else if (f.type === 'splitter') mesh = createSplitterMesh(mirrorSymbolToAngle(f.mirror));
      else if (f.type === 'filter') mesh = createFilterMesh(f.color);
      if (mesh) {
        mesh.position.set(w.wx, 0, w.wz);
        sceneGroups.components.add(mesh);
      }
    });

    // Targets
    room.targets.forEach((t, idx) => {
      const w = gridToWorld(t.x, t.y);
      const lit = state.beamLit && state.trace.litTargets.includes(idx);
      const wrong = state.beamLit && state.trace.wrongColorTargets.includes(idx);
      const mesh = createCrystalMesh(t.color, lit, wrong);
      mesh.position.set(w.wx, 0, w.wz);
      sceneGroups.components.add(mesh);
    });

    // Placed user mirrors
    for (const [key, sym] of state.mirrors.entries()) {
      const [gx, gy] = key.split(',').map(Number);
      const w = gridToWorld(gx, gy);
      const mesh = createMirrorMesh(mirrorSymbolToAngle(sym), false);
      mesh.position.set(w.wx, 0, w.wz);
      sceneGroups.components.add(mesh);
    }
  } else {
    // Sandbox mode
    const ew = gridToWorld(-0.56, state.sandboxSource.y);
    emitterGroup.position.set(ew.wx, 0, ew.wz);
    const eCol = COLOR_HEX[state.sandboxSource.color] || COLOR_HEX.cyan;
    emitterLensMat.color.setHex(eCol.glow);

    state.sandboxItems.forEach((item, idx) => {
      const w = gridToWorld(item.x, item.y);
      let mesh = null;
      const selected = item.id === state.selectedSandboxId;
      if (item.type === 'mirror') mesh = createMirrorMesh(item.angleDeg, selected);
      else if (item.type === 'splitter') mesh = createSplitterMesh(item.angleDeg);
      else if (item.type === 'target') {
        const lit = state.trace.litTargets.includes(idx);
        const wrong = state.trace.wrongColorTargets.includes(idx);
        mesh = createCrystalMesh(item.color || 'white', lit, wrong);
      }
      if (mesh) {
        mesh.position.set(w.wx, 0, w.wz);
        sceneGroups.components.add(mesh);
      }
    });
  }

  buildBeamVisuals(state.trace);
  needsRender = true;
}

function applySceneTheme() {
  if (!scene) return;
  if (state.theme === 'dark') {
    scene.background = new THREE.Color(0x070e18);
    scene.fog = new THREE.FogExp2(0x070e18, 0.024);
    if (ambientLight) ambientLight.intensity = 0.65;
    if (hemiLight) hemiLight.intensity = 0.85;
    if (keyLight) keyLight.intensity = 1.45;
  } else {
    scene.background = new THREE.Color(0xd7e6f5);
    scene.fog = new THREE.FogExp2(0xd7e6f5, 0.018);
    if (ambientLight) ambientLight.intensity = 0.95;
    if (hemiLight) hemiLight.intensity = 1.15;
    if (keyLight) keyLight.intensity = 1.6;
  }
  needsRender = true;
}

function tweenCamera(presetKey) {
  const p = CAMERA_PRESETS[presetKey] || CAMERA_PRESETS.iso;
  state.viewPreset = presetKey;
  document.querySelectorAll('.view-pill').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.view === presetKey);
  });
  if (!camera || !controls) return;
  camTween = {
    startPos: camera.position.clone(),
    endPos: p.pos.clone(),
    startTarget: controls.target.clone(),
    endTarget: p.target.clone(),
    t: 0,
    dur: 0.65,
  };
  needsRender = true;
}

function initThree() {
  const host = $('#scene');
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch {
    $('#nogl').hidden = false;
    return;
  }

  const gl = renderer.getContext();
  const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
  const rendererStr = debugExt ? String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) || '') : '';
  isSoftwareGL = /SwiftShader|llvmpipe|Software|Mesa/i.test(rendererStr);

  const dpr = isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  host.appendChild(renderer.domElement);

  scene = new THREE.Scene();

  if (!isSoftwareGL) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch { /* ignore */ }
  }

  camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.copy(CAMERA_PRESETS.iso.pos);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.maxPolarAngle = Math.PI * 0.47;
  controls.minDistance = 4.2;
  controls.maxDistance = 18;
  controls.target.copy(CAMERA_PRESETS.iso.target);
  controls.addEventListener('start', () => {
    controlsMoving = true;
    camTween = null;
    needsRender = true;
    if (state.demoActive) {
      pauseDemoAuto();
    }
  });
  controls.addEventListener('change', () => {
    needsRender = true;
  });
  controls.addEventListener('end', () => {
    controlsMoving = false;
  });

  ambientLight = new THREE.AmbientLight(0xbbe0ff, 0.65);
  hemiLight = new THREE.HemisphereLight(0xa6dcff, 0x101c2c, 0.85);
  keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
  keyLight.position.set(6, 12, 7);
  rimLight = new THREE.DirectionalLight(0x38bdf8, 0.7);
  rimLight.position.set(-7, 5, -6);
  scene.add(ambientLight, hemiLight, keyLight, rimLight);

  scene.add(
    sceneGroups.staticBench,
    sceneGroups.components,
    sceneGroups.beams,
    sceneGroups.angles,
    sceneGroups.particles,
  );

  buildOpticalBench();
  buildLaserEmitter();
  applySceneTheme();

  raycaster = new THREE.Raycaster();
  bindPointerInteraction(renderer.domElement);

  window.addEventListener('resize', () => {
    if (!renderer || !camera) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    needsRender = true;
  });

  document.addEventListener('visibilitychange', () => {
    hiddenPaused = document.hidden;
    if (!hiddenPaused) {
      lastFrameTime = performance.now();
      needsRender = true;
      if (!rafId) rafId = requestAnimationFrame(animate);
    }
  });

  webglReady = true;
  lastFrameTime = performance.now();
  rafId = requestAnimationFrame(animate);
}

function getGridCellFromPointer(ev, domEl) {
  if (!raycaster || !boardHitPlane || !camera) return null;
  const rect = domEl.getBoundingClientRect();
  const ndc = new THREE.Vector2(
    ((ev.clientX - rect.left) / rect.width) * 2 - 1,
    -((ev.clientY - rect.top) / rect.height) * 2 + 1,
  );
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObject(boardHitPlane);
  if (hits.length === 0) return null;
  return worldToGrid(hits[0].point.x, hits[0].point.z);
}

function bindPointerInteraction(domEl) {
  let downPos = null;

  domEl.addEventListener('pointermove', (ev) => {
    const cell = getGridCellFromPointer(ev, domEl);
    if (cell && hoverTile) {
      const w = gridToWorld(cell.x, cell.y);
      hoverTile.position.set(w.wx, 0.025, w.wz);
      hoverTile.visible = true;
      needsRender = true;
    } else if (hoverTile && hoverTile.visible) {
      hoverTile.visible = false;
      needsRender = true;
    }
  });

  domEl.addEventListener('pointerdown', (ev) => {
    downPos = { x: ev.clientX, y: ev.clientY };
  });

  domEl.addEventListener('pointerup', (ev) => {
    if (!downPos) return;
    const dist = Math.hypot(ev.clientX - downPos.x, ev.clientY - downPos.y);
    downPos = null;
    if (dist > 7) return; // Was an orbit drag
    const cell = getGridCellFromPointer(ev, domEl);
    if (!cell) return;
    if (state.demoActive) {
      stopDemo();
    }
    handleBoardCellClick(cell.x, cell.y);
  });
}

let frameAccumulator = 0;
function animate(now) {
  rafId = 0;
  if (hiddenPaused || !renderer || !scene || !camera) return;

  const dt = Math.min(Math.max((now - lastFrameTime) / 1000, 0.001), 0.05);
  lastFrameTime = now;

  // On software WebGL, gently cap redraw cadence to ~25fps when continuously animating
  if (isSoftwareGL) {
    frameAccumulator += dt;
    if (frameAccumulator < 0.038 && !camTween && !controlsMoving) {
      rafId = requestAnimationFrame(animate);
      return;
    }
    frameAccumulator = 0;
  }

  let active = false;

  if (camTween) {
    camTween.t = Math.min(1, camTween.t + dt / camTween.dur);
    const ease = 1 - Math.pow(1 - camTween.t, 3);
    camera.position.lerpVectors(camTween.startPos, camTween.endPos, ease);
    controls.target.lerpVectors(camTween.startTarget, camTween.endTarget, ease);
    if (camTween.t >= 1) camTween = null;
    active = true;
  }

  if (controlsMoving || camTween) {
    controls.update();
    active = true;
  }

  // Animate crystals & photon pulses when beam is lit
  if (state.beamLit) {
    const tSec = now * 0.001;
    animatedCrystals.forEach((c, idx) => {
      if (c.lit) {
        c.mainCrystal.rotation.y = tSec * 1.4 + idx;
        c.halo1.rotation.z = tSec * 1.8;
        c.halo2.rotation.y = -tSec * 2.2;
        c.halo2.rotation.x = Math.sin(tSec * 1.5) * 0.5;
      } else if (c.wrong) {
        c.halo1.rotation.z = -tSec * 2.5;
      }
    });

    photonPulses.forEach((p) => {
      p.offset = (p.offset + dt * p.speed) % 1;
      p.mesh.position.lerpVectors(p.v1, p.v2, p.offset);
    });
    if (photonPulses.length > 0 || animatedCrystals.some((c) => c.lit || c.wrong)) {
      active = true;
    }
  }

  // Update celebration particles
  if (sparkleParticles.length > 0) {
    for (let i = sparkleParticles.length - 1; i >= 0; i--) {
      const sp = sparkleParticles[i];
      sp.life += dt;
      if (sp.life >= sp.maxLife) {
        sceneGroups.particles.remove(sp.mesh);
        sp.mesh.geometry.dispose();
        sp.mesh.material.dispose();
        sparkleParticles.splice(i, 1);
      } else {
        sp.mesh.position.x += sp.vx * dt;
        sp.mesh.position.y += sp.vy * dt;
        sp.mesh.position.z += sp.vz * dt;
        sp.vy -= 3.2 * dt;
        sp.mesh.material.opacity = 1 - sp.life / sp.maxLife;
      }
    }
    active = true;
  }

  if (needsRender || active) {
    renderer.render(scene, camera);
    needsRender = false;
  }

  rafId = requestAnimationFrame(animate);
}

// ============================================================
// Game & Lab Logic
// ============================================================
function setStatus(text, tone = '') {
  const toast = $('#statusToast');
  $('#statusText').textContent = text;
  toast.classList.remove('is-good', 'is-warn');
  if (tone) toast.classList.add(tone);
}

function recomputeAndRender({ triggerWinModal = false } = {}) {
  if (state.mode === 'puzzle') {
    const room = ROOMS[state.roomIndex];
    state.trace = traceRoomBeams(room, state.mirrors);
    if (state.liveBeam) state.beamLit = true;

    const litCount = state.beamLit ? state.trace.litTargets.length : 0;
    $('#hudRoom').textContent = room.code;
    $('#hudMirrors').textContent = `${state.mirrors.size}/${room.limit} · ${litCount}/${room.targets.length}`;
    $('#mirrorQuota').textContent = `${state.mirrors.size} / ${room.limit}`;

    const firstBounce = state.beamLit ? state.trace.bounces[0] : null;
    $('#hudAngle').textContent = firstBounce
      ? `θᵢ ${firstBounce.incidentDeg}° = θᵣ ${firstBounce.reflectedDeg}°`
      : 'θᵢ = θᵣ';

    if (state.beamLit && state.trace.allLit && !state.wonThisRoom) {
      state.wonThisRoom = true;
      if (!state.demoActive) {
        state.completed.add(state.roomIndex);
        saveProgress();
      }
      sfx.win();
      setStatus(tr('statusWin'), 'is-good');
      room.targets.forEach((t) => {
        const w = gridToWorld(t.x, t.y);
        const col = COLOR_HEX[t.color] || COLOR_HEX.white;
        spawnCelebrationSparks(w.wx, w.wz, col.glow);
      });
      $('#nextRoomBtn').hidden = state.roomIndex >= ROOMS.length - 1;
      if (triggerWinModal && !state.demoActive) {
        showWinModal();
      }
    } else if (state.beamLit && !state.trace.allLit) {
      state.wonThisRoom = false;
      $('#nextRoomBtn').hidden = !state.completed.has(state.roomIndex) || state.roomIndex >= ROOMS.length - 1;
    }
  } else {
    state.beamLit = true;
    state.trace = traceSandboxRays(state.sandboxSource, state.sandboxItems);
    const bCount = state.trace.bounces.length;
    $('#hudRoom').textContent = tr('sandboxBadge');
    $('#hudMirrors').textContent = `${state.sandboxItems.length} · ${bCount} ↗`;
    const firstBounce = state.trace.bounces[0];
    $('#hudAngle').textContent = firstBounce
      ? `θᵢ ${firstBounce.incidentDeg}° = θᵣ ${firstBounce.reflectedDeg}°`
      : 'θᵢ = θᵣ';
  }

  renderRoomNav();
  rebuildSceneComponents();
}

function handleBoardCellClick(gx, gy) {
  if (state.mode === 'puzzle') {
    const room = ROOMS[state.roomIndex];
    if (isCellOccupiedByFixed(room, gx, gy)) return;

    const key = cellKey(gx, gy);
    if (state.mirrors.has(key)) {
      const cur = state.mirrors.get(key);
      if (cur === '/') {
        state.mirrors.set(key, '\\');
        sfx.rotate();
        setStatus(tr('statusRotated'));
      } else {
        state.mirrors.delete(key);
        sfx.click();
        setStatus(tr('statusRemoved'));
      }
    } else {
      if (state.mirrors.size >= room.limit) {
        setStatus(tr('statusLimit', room.limit), 'is-warn');
        return;
      }
      state.mirrors.set(key, state.selectedTool === 'slash' ? '/' : '\\');
      sfx.click();
      setStatus(tr('statusPlaced'));
    }

    if (!state.liveBeam) {
      state.beamLit = false;
    }
    recomputeAndRender({ triggerWinModal: state.liveBeam });
  } else {
    // Sandbox mode click
    const existingIdx = state.sandboxItems.findIndex((it) => it.x === gx && it.y === gy);
    if (state.sandboxTool === 'erase') {
      if (existingIdx >= 0) {
        const removed = state.sandboxItems.splice(existingIdx, 1)[0];
        if (state.selectedSandboxId === removed.id) {
          const nextMirror = state.sandboxItems.find((it) => it.type === 'mirror' || it.type === 'splitter');
          state.selectedSandboxId = nextMirror ? nextMirror.id : null;
        }
        sfx.click();
        syncSandboxControls();
        recomputeAndRender();
      }
      return;
    }

    if (existingIdx >= 0) {
      const item = state.sandboxItems[existingIdx];
      if (item.type === 'mirror' || item.type === 'splitter') {
        state.selectedSandboxId = item.id;
        syncSandboxControls();
        sfx.rotate();
        setStatus(tr('statusSandboxSelected', item.angleDeg));
        recomputeAndRender();
      }
      return;
    }

    const id = `sb-${Date.now()}-${Math.floor(Math.random() * 999)}`;
    const newItem = {
      id,
      type: state.sandboxTool,
      x: gx,
      y: gy,
      angleDeg: state.sandboxTool === 'mirror' ? 120 : 45,
      color: 'white',
    };
    state.sandboxItems.push(newItem);
    if (newItem.type === 'mirror' || newItem.type === 'splitter') {
      state.selectedSandboxId = id;
    }
    sfx.click();
    setStatus(tr('statusSandboxPlaced'));
    syncSandboxControls();
    recomputeAndRender();
  }
}

function loadRoom(index) {
  state.roomIndex = Math.max(0, Math.min(ROOMS.length - 1, index));
  state.mirrors.clear();
  state.wonThisRoom = false;
  state.beamLit = state.liveBeam;
  $('#winModal').hidden = true;
  updateRoomCopy();
  setStatus(tr('statusReady'));
  recomputeAndRender();
}

function setMode(mode) {
  state.mode = mode;
  $('#modePuzzleBtn').classList.toggle('is-active', mode === 'puzzle');
  $('#modePuzzleBtn').setAttribute('aria-selected', String(mode === 'puzzle'));
  $('#modeSandboxBtn').classList.toggle('is-active', mode === 'sandbox');
  $('#modeSandboxBtn').setAttribute('aria-selected', String(mode === 'sandbox'));
  $('#puzzleSections').hidden = mode !== 'puzzle';
  $('#sandboxSections').hidden = mode !== 'sandbox';
  $('#winModal').hidden = true;
  if (mode === 'sandbox') {
    syncSandboxControls();
    setStatus(tr('sbLawSummary'));
  } else {
    updateRoomCopy();
    setStatus(tr('statusReady'));
  }
  recomputeAndRender();
}

function showWinModal() {
  const room = ROOMS[state.roomIndex];
  const isLast = state.roomIndex >= ROOMS.length - 1;
  $('#winTitle').textContent = tr('winTitle');
  $('#winSummary').textContent = isLast ? tr('winAllDone') : tr('winSummary', room.code);
  $('#winMirrorsVal').textContent = String(state.mirrors.size);
  $('#winBouncesVal').textContent = String(state.trace.bounces.length);
  const b0 = state.trace.bounces[0];
  $('#winAngleVal').textContent = b0 ? `${b0.incidentDeg}° = ${b0.reflectedDeg}°` : '45° = 45°';
  const nextBtn = $('#winNextBtn');
  nextBtn.textContent = isLast ? tr('sandboxPromptBtn') : `${tr('nextRoom')} →`;
  $('#winModal').hidden = false;
}

// ============================================================
// Guided 5-Step Bilingual Demo (kidslab-3d)
// ============================================================
function snapshotState() {
  return {
    mode: state.mode,
    roomIndex: state.roomIndex,
    mirrors: new Map(state.mirrors),
    liveBeam: state.liveBeam,
    beamLit: state.beamLit,
    showAngles: state.showAngles,
    viewPreset: state.viewPreset,
    sandboxSource: { ...state.sandboxSource },
    sandboxItems: state.sandboxItems.map((it) => ({ ...it })),
    selectedSandboxId: state.selectedSandboxId,
  };
}

function restoreSnapshot(snap) {
  if (!snap) return;
  state.mode = snap.mode;
  state.roomIndex = snap.roomIndex;
  state.mirrors = new Map(snap.mirrors);
  state.liveBeam = snap.liveBeam;
  state.beamLit = snap.beamLit;
  state.showAngles = snap.showAngles;
  state.sandboxSource = { ...snap.sandboxSource };
  state.sandboxItems = snap.sandboxItems.map((it) => ({ ...it }));
  state.selectedSandboxId = snap.selectedSandboxId;
  state.wonThisRoom = false;

  $('#modePuzzleBtn').classList.toggle('is-active', state.mode === 'puzzle');
  $('#modeSandboxBtn').classList.toggle('is-active', state.mode === 'sandbox');
  $('#puzzleSections').hidden = state.mode !== 'puzzle';
  $('#sandboxSections').hidden = state.mode !== 'sandbox';
  $('#liveBeamToggle').classList.toggle('is-active', state.liveBeam);
  $('#angleToggle').classList.toggle('is-active', state.showAngles);
  $('#sbAngleToggle').classList.toggle('is-active', state.showAngles);
  updateRoomCopy();
  syncSandboxControls();
  tweenCamera(snap.viewPreset || 'iso');
  recomputeAndRender();
}

function scheduleDemoAdvance() {
  clearTimeout(state.demoTimer);
  if (!state.demoActive || state.demoAutoPaused) return;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (!state.demoActive || state.demoAutoPaused) return;
      state.demoTimer = setTimeout(() => {
        if (!state.demoActive || state.demoAutoPaused) return;
        if (state.demoStep < DEMO_STEPS.length - 1) {
          applyDemoStep(state.demoStep + 1, false);
        } else {
          stopDemo();
        }
      }, DEMO_STEP_MS);
    });
  });
}

function pauseDemoAuto() {
  if (!state.demoActive) return;
  state.demoAutoPaused = true;
  clearTimeout(state.demoTimer);
  $('#demoHint').textContent = tr('demoPaused');
}

function renderDemoCard() {
  const stepObj = DEMO_STEPS[state.demoStep][state.lang];
  const stepNum = state.demoStep + 1;
  $('#demoBadge').textContent = state.lang === 'zh'
    ? `步骤 ${stepNum} / ${DEMO_STEPS.length}`
    : `Step ${stepNum} / ${DEMO_STEPS.length}`;
  $('#demoTitle').textContent = stepObj.title;
  $('#demoWhatText').textContent = stepObj.what;
  $('#demoPlayText').textContent = stepObj.play;
  $('#demoPrevBtn').disabled = state.demoStep === 0;
  $('#demoNextBtn').textContent = state.demoStep === DEMO_STEPS.length - 1 ? tr('demoFinish') : tr('demoNext');
  $('#demoHint').textContent = state.demoAutoPaused ? tr('demoPaused') : tr('demoAuto');

  const dots = document.querySelectorAll('#demoDots span');
  dots.forEach((dot, i) => {
    dot.classList.toggle('is-done', i < state.demoStep);
    dot.classList.toggle('is-current', i === state.demoStep);
  });
}

function applyDemoStep(stepIdx, manual = false) {
  state.demoStep = Math.max(0, Math.min(DEMO_STEPS.length - 1, stepIdx));
  if (manual) pauseDemoAuto();

  state.showAngles = true;
  state.liveBeam = true;
  state.beamLit = true;
  $('#angleToggle').classList.add('is-active');
  $('#sbAngleToggle').classList.add('is-active');
  $('#liveBeamToggle').classList.add('is-active');

  if (state.demoStep === 0) {
    // Step 1: L-01 overview, beam firing horizontally
    state.mode = 'puzzle';
    state.roomIndex = 0;
    state.mirrors.clear();
    state.wonThisRoom = false;
    $('#puzzleSections').hidden = false;
    $('#sandboxSections').hidden = true;
    $('#modePuzzleBtn').classList.add('is-active');
    $('#modeSandboxBtn').classList.remove('is-active');
    updateRoomCopy();
    tweenCamera('iso');
    recomputeAndRender();
  } else if (state.demoStep === 1) {
    // Step 2: Place 45° mirror in L-01 and zoom close to angle sector
    state.mode = 'puzzle';
    state.roomIndex = 0;
    state.mirrors = new Map([[cellKey(3, 4), '/']]);
    state.wonThisRoom = false;
    $('#puzzleSections').hidden = false;
    $('#sandboxSections').hidden = true;
    updateRoomCopy();
    tweenCamera('close');
    recomputeAndRender();
  } else if (state.demoStep === 2) {
    // Step 3: Show crystal energized in L-01 from classic angle
    state.mode = 'puzzle';
    state.roomIndex = 0;
    state.mirrors = new Map([[cellKey(3, 4), '/']]);
    state.wonThisRoom = false;
    $('#puzzleSections').hidden = false;
    $('#sandboxSections').hidden = true;
    updateRoomCopy();
    tweenCamera('iso');
    recomputeAndRender();
  } else if (state.demoStep === 3) {
    // Step 4: L-04 beam splitter + red/blue filters solved
    state.mode = 'puzzle';
    state.roomIndex = 3;
    state.mirrors = new Map([
      [cellKey(6, 2), '/'],
      [cellKey(2, 5), '/'],
    ]);
    state.wonThisRoom = false;
    $('#puzzleSections').hidden = false;
    $('#sandboxSections').hidden = true;
    updateRoomCopy();
    tweenCamera('top');
    recomputeAndRender();
  } else if (state.demoStep === 4) {
    // Step 5: Free Sandbox with 120° continuous mirror -> 30° = 30°
    state.mode = 'sandbox';
    state.sandboxSource = { ...SANDBOX_PRESET.source, color: 'cyan' };
    state.sandboxItems = SANDBOX_PRESET.items.map((it) => ({ ...it }));
    state.selectedSandboxId = state.sandboxItems[0].id;
    $('#puzzleSections').hidden = true;
    $('#sandboxSections').hidden = false;
    $('#modePuzzleBtn').classList.remove('is-active');
    $('#modeSandboxBtn').classList.add('is-active');
    syncSandboxControls();
    tweenCamera('iso');
    recomputeAndRender();
  }

  renderDemoCard();
  if (!manual) scheduleDemoAdvance();
}

function startDemo() {
  if (state.demoActive) {
    stopDemo();
    return;
  }
  // Auto-close mobile drawer
  $('#controlPanel').classList.remove('is-open');
  $('#panelToggleBtn').setAttribute('aria-expanded', 'false');
  $('#winModal').hidden = true;

  state.demoSnapshot = snapshotState();
  state.demoActive = true;
  state.demoAutoPaused = false;
  document.body.classList.add('demo-active');
  $('#demoCard').hidden = false;
  $('#demoBtn').classList.add('is-active');
  $('#demoBtn').innerHTML = `■ <span data-t="demoStop">${tr('demoStop')}</span>`;

  applyDemoStep(0, false);
}

function stopDemo() {
  if (!state.demoActive) return;
  clearTimeout(state.demoTimer);
  state.demoActive = false;
  state.demoAutoPaused = false;
  document.body.classList.remove('demo-active');
  $('#demoCard').hidden = true;
  $('#demoBtn').classList.remove('is-active');
  $('#demoBtn').innerHTML = `▶ <span data-t="demoStart">${tr('demoStart')}</span>`;

  const snap = state.demoSnapshot;
  state.demoSnapshot = null;
  restoreSnapshot(snap);
}

// ============================================================
// UI Sync & Localization
// ============================================================
function renderRoomNav() {
  const nav = $('#roomNav');
  if (!nav) return;
  if (nav.children.length !== ROOMS.length) {
    nav.innerHTML = '';
    ROOMS.forEach((r, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'room-btn';
      btn.textContent = String(idx + 1);
      btn.dataset.room = String(idx);
      btn.addEventListener('click', () => {
        if (state.demoActive) stopDemo();
        loadRoom(idx);
      });
      nav.appendChild(btn);
    });
  }
  [...nav.children].forEach((btn, idx) => {
    btn.classList.toggle('is-active', idx === state.roomIndex);
    btn.classList.toggle('is-done', state.completed.has(idx));
    btn.setAttribute('aria-pressed', String(idx === state.roomIndex));
  });
}

function updateRoomCopy() {
  const room = ROOMS[state.roomIndex];
  $('#roomKicker').textContent = tr(room.kickerKey);
  $('#roomCode').textContent = room.code;
  $('#roomDesc').textContent = tr(room.textKey);
  $('#lessonText').textContent = tr(room.lessonKey);
}

function syncSandboxControls() {
  const waveHost = $('#waveChips');
  if (waveHost.children.length !== LASER_WAVELENGTHS.length) {
    waveHost.innerHTML = '';
    LASER_WAVELENGTHS.forEach((w) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'wave-btn';
      b.dataset.wave = w.id;
      b.innerHTML = `<span class="wave-dot" style="background:${w.glow}"></span><span>${w.nm}nm</span>`;
      b.addEventListener('click', () => {
        state.sandboxSource.color = w.id;
        syncSandboxControls();
        recomputeAndRender();
      });
      waveHost.appendChild(b);
    });
  }
  const activeWave = LASER_WAVELENGTHS.find((w) => w.id === state.sandboxSource.color) || LASER_WAVELENGTHS[1];
  $('#wavelengthLabel').textContent = activeWave[state.lang];
  waveHost.querySelectorAll('.wave-btn').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.wave === activeWave.id);
  });

  const sel = state.sandboxItems.find((it) => it.id === state.selectedSandboxId);
  const ang = sel && typeof sel.angleDeg === 'number' ? sel.angleDeg : 120;
  $('#sandboxAngleSlider').value = String(ang);
  $('#sandboxAngleVal').textContent = `${ang}°`;
  $('#sbLawSummary').textContent = tr('sbLawSummary');
}

function applyLanguage() {
  document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
  document.title = tr('doc');
  $('#langBtn').textContent = state.lang === 'zh' ? 'EN' : '中文';

  document.querySelectorAll('[data-t]').forEach((node) => {
    const key = node.dataset.t;
    if (key) node.textContent = tr(key);
  });

  $('#demoBtn').innerHTML = state.demoActive
    ? `■ <span data-t="demoStop">${tr('demoStop')}</span>`
    : `▶ <span data-t="demoStart">${tr('demoStart')}</span>`;

  updateRoomCopy();
  syncSandboxControls();
  if (state.demoActive) renderDemoCard();
  recomputeAndRender();
}

function applyTheme() {
  document.documentElement.dataset.theme = state.theme;
  $('#themeBtn').textContent = state.theme === 'dark' ? '☀️' : '🌙';
  applySceneTheme();
}

function adjustSelectedSandboxAngle(delta) {
  let sel = state.sandboxItems.find((it) => it.id === state.selectedSandboxId);
  if (!sel) {
    sel = state.sandboxItems.find((it) => it.type === 'mirror' || it.type === 'splitter');
    if (sel) state.selectedSandboxId = sel.id;
  }
  if (!sel) return;
  sel.angleDeg = normalizeAngleDeg((sel.angleDeg || 0) + delta);
  if (sel.angleDeg >= 180) sel.angleDeg = 0;
  syncSandboxControls();
  recomputeAndRender();
}

function bindUI() {
  $('#demoBtn').addEventListener('click', startDemo);
  $('#demoCloseBtn').addEventListener('click', stopDemo);
  $('#demoPrevBtn').addEventListener('click', () => {
    if (state.demoStep > 0) applyDemoStep(state.demoStep - 1, true);
  });
  $('#demoNextBtn').addEventListener('click', () => {
    if (state.demoStep < DEMO_STEPS.length - 1) {
      applyDemoStep(state.demoStep + 1, true);
    } else {
      stopDemo();
    }
  });

  $('#soundBtn').addEventListener('click', () => {
    const on = sfx.toggle();
    $('#soundBtn').textContent = on ? '🔊' : '🔇';
    $('#soundBtn').setAttribute('aria-pressed', String(on));
  });
  $('#soundBtn').textContent = sfx.muted ? '🔇' : '🔊';
  $('#soundBtn').setAttribute('aria-pressed', String(!sfx.muted));

  $('#themeBtn').addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
    if (window.cool?.preferences?.setTheme) {
      window.cool.preferences.setTheme(state.theme);
    } else {
      try { localStorage.setItem('kidslab.theme', state.theme); } catch {}
    }
  });

  $('#langBtn').addEventListener('click', () => {
    state.lang = state.lang === 'zh' ? 'en' : 'zh';
    applyLanguage();
    if (window.cool?.preferences?.setLang) {
      window.cool.preferences.setLang(state.lang);
    } else {
      try { localStorage.setItem('kidslab.lang', state.lang); } catch {}
    }
  });

  $('#panelToggleBtn').addEventListener('click', () => {
    const panel = $('#controlPanel');
    const open = panel.classList.toggle('is-open');
    $('#panelToggleBtn').setAttribute('aria-expanded', String(open));
  });

  // Camera presets
  document.querySelectorAll('.view-pill').forEach((btn) => {
    btn.addEventListener('click', () => tweenCamera(btn.dataset.view));
  });

  // Mode switch
  $('#modePuzzleBtn').addEventListener('click', () => {
    if (state.demoActive) stopDemo();
    setMode('puzzle');
  });
  $('#modeSandboxBtn').addEventListener('click', () => {
    if (state.demoActive) stopDemo();
    setMode('sandbox');
  });

  // Puzzle mirror tool buttons
  document.querySelectorAll('[data-tool]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedTool = btn.dataset.tool;
      document.querySelectorAll('[data-tool]').forEach((b) => {
        const active = b.dataset.tool === state.selectedTool;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
    });
  });

  // Live beam & angle overlays
  $('#liveBeamToggle').addEventListener('click', () => {
    state.liveBeam = !state.liveBeam;
    state.beamLit = state.liveBeam;
    $('#liveBeamToggle').classList.toggle('is-active', state.liveBeam);
    $('#liveBeamToggle').setAttribute('aria-pressed', String(state.liveBeam));
    recomputeAndRender();
  });

  const toggleAngles = () => {
    state.showAngles = !state.showAngles;
    $('#angleToggle').classList.toggle('is-active', state.showAngles);
    $('#angleToggle').setAttribute('aria-pressed', String(state.showAngles));
    $('#sbAngleToggle').classList.toggle('is-active', state.showAngles);
    $('#sbAngleToggle').setAttribute('aria-pressed', String(state.showAngles));
    recomputeAndRender();
  };
  $('#angleToggle').addEventListener('click', toggleAngles);
  $('#sbAngleToggle').addEventListener('click', toggleAngles);

  // Fire laser button
  $('#fireBtn').addEventListener('click', () => {
    state.beamLit = true;
    sfx.fire();
    recomputeAndRender({ triggerWinModal: true });
    if (!state.trace.allLit) {
      if (state.trace.wrongColorTargets.length > 0) {
        setStatus(tr('statusWrongColor'), 'is-warn');
      } else {
        setStatus(tr('statusMiss'), 'is-warn');
      }
    }
  });

  $('#hintBtn').addEventListener('click', () => {
    const room = ROOMS[state.roomIndex];
    setStatus(tr(room.hintKey), 'is-warn');
  });

  $('#clearBtn').addEventListener('click', () => {
    state.mirrors.clear();
    state.wonThisRoom = false;
    if (!state.liveBeam) state.beamLit = false;
    sfx.click();
    setStatus(tr('statusCleared'));
    recomputeAndRender();
  });

  $('#nextRoomBtn').addEventListener('click', () => {
    if (state.roomIndex < ROOMS.length - 1) loadRoom(state.roomIndex + 1);
  });

  // Win modal
  $('#winReplayBtn').addEventListener('click', () => {
    $('#winModal').hidden = true;
    loadRoom(state.roomIndex);
  });
  $('#winNextBtn').addEventListener('click', () => {
    $('#winModal').hidden = true;
    if (state.roomIndex < ROOMS.length - 1) {
      loadRoom(state.roomIndex + 1);
    } else {
      setMode('sandbox');
    }
  });

  // Sandbox tools
  document.querySelectorAll('[data-sb-tool]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.sandboxTool = btn.dataset.sbTool;
      document.querySelectorAll('[data-sb-tool]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.sbTool === state.sandboxTool);
      });
    });
  });

  $('#sandboxAngleSlider').addEventListener('input', (ev) => {
    const deg = normalizeAngleDeg(ev.target.value);
    let sel = state.sandboxItems.find((it) => it.id === state.selectedSandboxId);
    if (!sel) {
      sel = state.sandboxItems.find((it) => it.type === 'mirror' || it.type === 'splitter');
      if (sel) state.selectedSandboxId = sel.id;
    }
    if (!sel) return;
    sel.angleDeg = deg;
    $('#sandboxAngleVal').textContent = `${deg}°`;
    recomputeAndRender();
  });

  $('#angleMinus15').addEventListener('click', () => adjustSelectedSandboxAngle(-15));
  $('#angleMinus5').addEventListener('click', () => adjustSelectedSandboxAngle(-5));
  $('#anglePlus5').addEventListener('click', () => adjustSelectedSandboxAngle(5));
  $('#anglePlus15').addEventListener('click', () => adjustSelectedSandboxAngle(15));

  $('#sbResetBtn').addEventListener('click', () => {
    state.sandboxSource = { ...SANDBOX_PRESET.source };
    state.sandboxItems = SANDBOX_PRESET.items.map((it) => ({ ...it }));
    state.selectedSandboxId = state.sandboxItems[0].id;
    syncSandboxControls();
    recomputeAndRender();
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (ev) => {
    if (ev.target && ['INPUT', 'TEXTAREA'].includes(ev.target.tagName)) return;
    if (ev.key === '1') {
      state.selectedTool = 'slash';
      document.querySelector('[data-tool="slash"]')?.click();
    } else if (ev.key === '2') {
      state.selectedTool = 'backslash';
      document.querySelector('[data-tool="backslash"]')?.click();
    } else if (ev.key === ' ') {
      ev.preventDefault();
      if (state.mode === 'puzzle') $('#fireBtn').click();
    } else if (ev.key.toLowerCase() === 'h') {
      if (state.mode === 'puzzle') $('#hintBtn').click();
    } else if (ev.key.toLowerCase() === 'r') {
      if (state.mode === 'puzzle') $('#clearBtn').click();
    } else if (ev.key === 'Escape' && state.demoActive) {
      stopDemo();
    }
  });
}

// Boot
loadProgress();
bindUI();
initThree();
applyTheme();
applyLanguage();
loadRoom(0);
