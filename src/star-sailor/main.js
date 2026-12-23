import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import {
  CONSTELLATIONS,
  DEG2RAD,
  POLARIS,
  SEASONS,
  WAYPOINTS,
  clampHour,
  clampLatitude,
  computeNavigationState,
  deserializeLog,
  equatorialToUnitVec,
  evaluateLatitudeGuess,
  formatClockHour,
  formatLatitude,
  pickQuizTarget,
  serializeLog,
} from './model.mjs';

const LOG_STORAGE_KEY = 'kidslab.star-sailor.log.v1';

const I18N = {
  zh: {
    back: '返回平台',
    title: '星海水手',
    demoStart: '完整演示',
    demoStop: '退出演示',
    controls: '航海台',
    nogl: '当前环境不支持 WebGL 3D 渲染，仍可使用右侧航海台探索北极星仰角、地理纬度与四季斗柄指向规律。',
    hudLat: '帆船纬度',
    hudSextant: '六分仪仰角',
    hudTime: '星夜时刻',
    hudDipper: '四季斗柄',
    demoWhat: '这是什么',
    demoPlay: '怎么玩',
    demoPrev: '← 上一步',
    demoNext: '下一步 →',
    demoDone: '完成演示 ✓',
    demoAuto: '自动播放中 · 点击画面可自由接管',
    demoPaused: '已暂停自动播放 · 可自由切换步骤',
    viewDeck: '⛵ 甲板仰望星空',
    viewSextant: '📐 六分仪测角',
    viewOverview: '🌊 全船全景',
    viewZenith: '🌌 天顶星图',
    guideTitle: '✨ 天文指极与六分仪',
    statPolaris: '天极仰角',
    statBearing: '指引方位',
    statHandle: '斗柄指向',
    latTitle: '⛵ 帆船航行纬度',
    wp_arctic: '北极冰海',
    wp_beijing: '北京同纬',
    wp_changsha: '长沙/上海',
    wp_equator: '赤道无风带',
    wp_sydney: '悉尼南洋',
    timeTitle: '🌙 星夜流逝与四季斗柄',
    play: '播放星夜',
    pause: '暂停流逝',
    s_spring: '春·东',
    s_summer: '夏·南',
    s_autumn: '秋·西',
    s_winter: '冬·北',
    layersTitle: '🔭 天球辅助图层',
    layerPointer: '✨ 指极连线与六分仪测角',
    layerTrails: '🌀 长曝光星轨（绕天极旋转）',
    layerGrid: '🌐 天球坐标网格（地平/子午线）',
    quizTitle: '🧭 航海导航测验',
    quizStart: '开始盲测',
    quizExit: '退出测验',
    quizPrompt: '已隐藏当前纬度！请观察 3D 六分仪仰角与指极星座，判断帆船所在纬度（误差 ±3° 过关）：',
    quizSubmit: '提交定位',
    quizNext: '换片海域',
    logTitle: '📖 航海日志',
    logRecord: '+ 记录',
    logClear: '清空',
    logEmpty: '尚无航海记录，点击「+ 记录」或通过导航测验写入日志。',
    badgeNorth: '北极星指北',
    badgeEquator: '赤道双极贴地',
    badgeSouth: '南十字指正南',
    bearingN: '正北 N',
    bearingS: '正南 S',
    formulaSubNorth: '天璇→天枢延长 5 倍锁定北极星 · 仰角 ≈ 当地北纬',
    formulaSubEq: '在赤道 0°，北极星贴在正北海平线，仰角约 0°',
    formulaSubSouth: '北极星沉入海平线下，改用南十字座延长 4.5 倍找南天极',
    quizHiddenLat: '???（盲测中）',
    quizPass: (actual, err) => `🎉 定位成功！真实纬度 ${actual}（误差 ${err}°），已写入航海日志。`,
    quizTooNorth: (err) => `🧭 偏北了约 ${err}°！再看看 3D 六分仪仰角和南北方位。`,
    quizTooSouth: (err) => `🧭 偏南了约 ${err}°！再看看 3D 六分仪仰角和南北方位。`,
    steps: [
      {
        title: '欢迎登上 3D 星海双桅帆船！',
        what: '夜空中高悬着北斗七星（大熊座）。将勺口外侧的「天璇 → 天枢」连线向外延长 5 倍，金色光束就会直指几乎不动的北极星，它永远守在正北方！',
        play: '可以拖动 3D 海面环顾四周，观察船尾暖灯、水面 N/E/S/W 罗盘环与空中金色 5 倍指极连线。',
      },
      {
        title: '六分仪的秘密：北极星仰角 = 你的北纬！',
        what: '从甲板射出的黄色 3D 六分仪扇面测量了北极星相对正北海平线的仰角。在北纬 40° 北京同纬海域，仰角恰好是 40.0°——这就是古代水手测纬度的黄金公式！',
        play: '切到「📐 六分仪测角」侧面视角最清楚，拖动右侧纬度滑块看看扇面张角如何随纬度同步伸缩。',
      },
      {
        title: '一路向南驶向赤道与南洋！',
        what: '帆船越过赤道 0° 进入 34°S 悉尼南洋后，北极星沉到了海平面以下看不见！此时改用「南十字座」长轴延长 4.5 倍锁定南天极，测得正南仰角 34.0° = 南纬 34.0°S。',
        play: '试试一键切换「赤道无风带 0°」和「悉尼南洋 34°S」，亲眼对比南北半球星空切换！',
      },
      {
        title: '转动夜空看星轨与四季斗柄！',
        what: '因为地球自西向东自转，整片星空看起来围绕北极星逆时针旋转，长曝光会画出同心圆弧星轨；同一时刻随四季更替，北斗呈现「春东、夏南、秋西、冬北」。',
        play: '勾选「🌀 长曝光星轨」并点击播放星夜或切换春/夏/秋/冬，观察斗柄指向变化。',
      },
      {
        title: '掌舵权交给你，小小航海家！',
        what: '你已经掌握了古法星空航海的三大秘诀：北斗指极、六分仪测纬与四季斗柄。现在整片星海任你自由探索！',
        play: '开启「🧭 开始盲测」挑战根据六分仪仰角猜出神秘海域纬度，把你的发现记入航海日志吧！',
      },
    ],
  },
  en: {
    back: 'Platform',
    title: 'Star Sailor',
    demoStart: 'Guided Demo',
    demoStop: 'Exit Demo',
    controls: 'Helm',
    nogl: 'WebGL 3D is unavailable here, but you can still use the right helm panel to explore Polaris altitude, latitude, and seasonal Big Dipper directions.',
    hudLat: 'Ship Latitude',
    hudSextant: 'Sextant Angle',
    hudTime: 'Night & Season',
    hudDipper: 'Dipper Handle',
    demoWhat: 'What is this',
    demoPlay: 'How to play',
    demoPrev: '← Prev',
    demoNext: 'Next →',
    demoDone: 'Finish ✓',
    demoAuto: 'Auto-playing · Click scene to take over',
    demoPaused: 'Auto-play paused · Step freely',
    viewDeck: '⛵ Deck Sky',
    viewSextant: '📐 Sextant Side',
    viewOverview: '🌊 Sea Panorama',
    viewZenith: '🌌 Zenith Map',
    guideTitle: '✨ Pole Guide & Sextant',
    statPolaris: 'Pole Altitude',
    statBearing: 'Bearing',
    statHandle: 'Dipper Handle',
    latTitle: '⛵ Sailing Latitude',
    wp_arctic: 'Arctic Sea',
    wp_beijing: 'Beijing Lat',
    wp_changsha: 'Changsha/SH',
    wp_equator: 'Equator',
    wp_sydney: 'Sydney Sea',
    timeTitle: '🌙 Night Flow & Seasons',
    play: 'Play Night',
    pause: 'Pause',
    s_spring: 'Spr·E',
    s_summer: 'Sum·S',
    s_autumn: 'Aut·W',
    s_winter: 'Win·N',
    layersTitle: '🔭 Celestial Layers',
    layerPointer: '✨ Pointer Beams & 3D Sextant',
    layerTrails: '🌀 Long-Exposure Star Trails',
    layerGrid: '🌐 Celestial Grid (Horizon/Meridian)',
    quizTitle: '🧭 Navigation Quiz',
    quizStart: 'Start Quiz',
    quizExit: 'Exit Quiz',
    quizPrompt: 'Latitude is hidden! Read the 3D sextant angle and pole constellation to estimate your latitude (within ±3°):',
    quizSubmit: 'Check Fix',
    quizNext: 'New Sea',
    logTitle: '📖 Sailing Log',
    logRecord: '+ Log',
    logClear: 'Clear',
    logEmpty: 'No voyages logged yet. Click "+ Log" or pass a Navigation Quiz!',
    badgeNorth: 'Polaris → North',
    badgeEquator: 'Equator Horizon',
    badgeSouth: 'Crux → South',
    bearingN: 'Due North N',
    bearingS: 'Due South S',
    formulaSubNorth: 'Extend Merak → Dubhe 5× to Polaris · Altitude ≈ North Latitude',
    formulaSubEq: 'At 0° Equator, Polaris sits right on the northern horizon (0°)',
    formulaSubSouth: 'Polaris dips below horizon — extend Southern Cross 4.5× to South Pole',
    quizHiddenLat: '??? (Blind Fix)',
    quizPass: (actual, err) => `🎉 Fix confirmed! True latitude ${actual} (error ${err}°), logged!`,
    quizTooNorth: (err) => `🧭 About ${err}° too far north! Check the 3D sextant angle & N/S bearing.`,
    quizTooSouth: (err) => `🧭 About ${err}° too far south! Check the 3D sextant angle & N/S bearing.`,
    steps: [
      {
        title: 'Welcome aboard the 3D Star Brigantine!',
        what: 'Look up at the Big Dipper! Extending the bowl edge (Merak → Dubhe) 5× sends a golden beam straight to Polaris — the nearly stationary North Star.',
        play: 'Drag the 3D sea to look around: spot the warm stern lantern, N/E/S/W compass ring, and golden 5× pointer line.',
      },
      {
        title: 'Sextant Secret: Polaris Altitude = Latitude!',
        what: 'The yellow 3D sextant fan measures Polaris above the northern horizon. At 40°N, its altitude is 40.0° — the golden formula of celestial navigation!',
        play: 'Watch from the Sextant Side view and drag the latitude slider to see the 3D wedge grow or shrink.',
      },
      {
        title: 'Sail South Across the Equator!',
        what: 'South of 0°, Polaris disappears beneath the horizon. In Sydney seas (34°S), sailors extend the Southern Cross (Crux) 4.5× to locate the South Celestial Pole at 34.0°S!',
        play: 'Tap "Equator 0°" and "Sydney Sea 34°S" to compare northern and southern navigation skies.',
      },
      {
        title: 'Spin the Sky: Star Trails & Four Seasons!',
        what: 'Earth rotates west-to-east, making stars trace counter-clockwise arcs around Polaris. At 21:00 each season, the Dipper handle points East (Spring), South (Summer), West (Autumn), North (Winter).',
        play: 'Toggle Star Trails and play night timelapse or switch seasons to watch the sky revolve.',
      },
      {
        title: 'The Helm Is Yours, Star Navigator!',
        what: 'You now master all three secrets of star sailing: Big Dipper pointers, sextant latitude, and seasonal sky clocks.',
        play: 'Try "Start Quiz" to guess a mystery sea latitude from the 3D sextant and save voyages to your log!',
      },
    ],
  },
};

const DEMO_STEPS = [
  { lat: 40, season: 'spring', hour: 21, view: 'deck', pointer: true, trails: false, grid: false, playing: false },
  { lat: 40, season: 'spring', hour: 21, view: 'sextant', pointer: true, trails: false, grid: true, playing: false },
  { lat: -34, season: 'spring', hour: 21, view: 'sextant', pointer: true, trails: false, grid: false, playing: false },
  { lat: 40, season: 'spring', hour: 21, view: 'deck', pointer: true, trails: true, grid: false, playing: true },
  { lat: 40, season: 'autumn', hour: 21, view: 'overview', pointer: true, trails: false, grid: false, playing: false },
];

const state = {
  lang: (() => { try { return localStorage.getItem('kidslab.lang') === 'en' ? 'en' : 'zh'; } catch { return 'zh'; } })(),
  theme: (() => { try { const saved = localStorage.getItem('kidslab.theme'); return saved === 'light' ? 'light' : 'dark'; } catch { return 'dark'; } })(),
  lat: 40,
  season: 'spring',
  hour: 21,
  playing: false,
  view: 'deck',
  showPointer: true,
  showTrails: false,
  showGrid: false,
  soundOn: false,
  quizActive: false,
  quizTargetLat: 30,
  quizGuessLat: 0,
  log: [],
  demoActive: false,
  demoStep: 0,
  demoAuto: true,
  demoTimer: null,
  demoRaf1: null,
  demoRaf2: null,
  preDemoSnapshot: null,
};

// Load persisted log safely
try {
  state.log = deserializeLog(localStorage.getItem(LOG_STORAGE_KEY));
} catch {
  state.log = [];
}

// DOM refs
const $ = (id) => document.getElementById(id);
const els = {
  stage: $('starScene'),
  nogl: $('nogl'),
  demoBtn: $('demoBtn'),
  soundBtn: $('soundBtn'),
  themeBtn: $('themeBtn'),
  langBtn: $('langBtn'),
  panelToggleBtn: $('panelToggleBtn'),
  panel: $('controlPanel'),
  hudLat: $('hudLat'),
  hudSextant: $('hudSextant'),
  hudTime: $('hudTime'),
  hudDipper: $('hudDipper'),
  demoCard: $('demoCard'),
  demoBadge: $('demoBadge'),
  demoDots: $('demoDots'),
  demoCloseBtn: $('demoCloseBtn'),
  demoTitle: $('demoTitle'),
  demoWhat: $('demoWhat'),
  demoPlay: $('demoPlay'),
  demoPrevBtn: $('demoPrevBtn'),
  demoNextBtn: $('demoNextBtn'),
  demoHint: $('demoHint'),
  guideBadge: $('guideBadge'),
  formulaMain: $('formulaMain'),
  formulaSub: $('formulaSub'),
  statPolaris: $('statPolaris'),
  statBearing: $('statBearing'),
  statHandle: $('statHandle'),
  latVal: $('latVal'),
  latSlider: $('latSlider'),
  hourVal: $('hourVal'),
  hourSlider: $('hourSlider'),
  playBtn: $('playBtn'),
  togglePointer: $('togglePointer'),
  toggleTrails: $('toggleTrails'),
  toggleGrid: $('toggleGrid'),
  quizToggleBtn: $('quizToggleBtn'),
  quizBox: $('quizBox'),
  quizGuessSlider: $('quizGuessSlider'),
  quizGuessVal: $('quizGuessVal'),
  quizSubmitBtn: $('quizSubmitBtn'),
  quizNextBtn: $('quizNextBtn'),
  quizFeedback: $('quizFeedback'),
  recordLogBtn: $('recordLogBtn'),
  clearLogBtn: $('clearLogBtn'),
  logList: $('logList'),
  logEmpty: $('logEmpty'),
};

// Gentle Web Audio (default muted)
let audioCtx = null;
let oceanGain = null;

function ensureAudio() {
  if (!state.soundOn) return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
    // Subtle ocean surf noise
    const bufLen = audioCtx.sampleRate * 2;
    const buf = audioCtx.createBuffer(1, bufLen, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufLen; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (last + 0.02 * white) / 1.02;
      last = data[i];
    }
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    oceanGain = audioCtx.createGain();
    oceanGain.gain.value = 0.04;
    src.connect(filter);
    filter.connect(oceanGain);
    oceanGain.connect(audioCtx.destination);
    src.start();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playChime(freq = 587.33, dur = 0.25) {
  if (!state.soundOn) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + dur);
  g.gain.setValueAtTime(0.06, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

function setSoundEnabled(on) {
  state.soundOn = Boolean(on);
  els.soundBtn.textContent = state.soundOn ? '🔊' : '🔇';
  els.soundBtn.setAttribute('aria-pressed', String(state.soundOn));
  if (state.soundOn) {
    ensureAudio();
    if (oceanGain && audioCtx) oceanGain.gain.setTargetAtTime(0.04, audioCtx.currentTime, 0.2);
    playChime(523.25, 0.2);
  } else if (oceanGain && audioCtx) {
    oceanGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.15);
  }
}

// ---------- Three.js 3D Starry Sea & Celestial Dome ----------
let renderer = null;
let scene = null;
let camera = null;
let controls = null;
let isSoftwareWebGL = false;
let skyUniforms = null;
let oceanUniforms = null;
let shipGroup = null;
let celestialTiltGroup = null;
let celestialSpinGroup = null;
let northPointerGroup = null;
let southPointerGroup = null;
let starTrailsGroup = null;
let gridGroup = null;
let sextantGroup = null;
let sextantFanMesh = null;
let sextantArcLine = null;
let sextantPoleRay = null;
let sextantHorizonRay = null;
let sextantLabelSprite = null;
let sextantLabelTex = null;
let polarisHalo = null;

// Camera smooth transition target
const camAnim = {
  active: false,
  t: 0,
  dur: 0.75,
  fromPos: new THREE.Vector3(),
  toPos: new THREE.Vector3(),
  fromTarget: new THREE.Vector3(),
  toTarget: new THREE.Vector3(),
};

const DOME_RADIUS = 88;
const SEXTANT_RADIUS = 30;

function makeGlowTexture(innerColor = '#ffffff', outerColor = 'rgba(130, 195, 255, 0)') {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.28, innerColor);
  g.addColorStop(1, outerColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeTextSprite(text, {
  bg = 'rgba(8, 17, 38, 0.78)',
  border = 'rgba(246, 196, 69, 0.75)',
  color = '#fef3c7',
  fontSize = 26,
  scaleX = 12,
  scaleY = 3.2,
} = {}) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  const draw = (msg) => {
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.font = `800 ${fontSize}px -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", sans-serif`;
    const metrics = ctx.measureText(msg);
    const padX = 28;
    const w = Math.min(c.width - 16, Math.max(120, metrics.width + padX * 2));
    const h = 68;
    const x = (c.width - w) / 2;
    const y = (c.height - h) / 2;

    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 34);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = border;
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(msg, c.width / 2, c.height / 2 + 1);
  };
  draw(text);
  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleX, scaleY, 1);
  sprite.userData.redraw = (nextText) => {
    draw(nextText);
    tex.needsUpdate = true;
  };
  return { sprite, tex };
}

function buildSkyDome() {
  skyUniforms = {
    uZenith: { value: new THREE.Color('#020714') },
    uMid: { value: new THREE.Color('#091938') },
    uHorizon: { value: new THREE.Color('#183766') },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      varying vec3 vPos;
      void main() {
        float h = clamp(vPos.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
        col = mix(col, uZenith, smoothstep(0.22, 0.85, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(175, 28, 20), mat);
  scene.add(mesh);

  // Distant moon glow on horizon-east-north-east for poetic sea reflections
  const moonTex = makeGlowTexture('#fffbeb', 'rgba(255, 240, 180, 0)');
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({
    map: moonTex,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  moon.position.set(70, 26, -110);
  moon.scale.set(22, 22, 1);
  scene.add(moon);
}

function buildOcean() {
  oceanUniforms = {
    uTime: { value: 0 },
    uDeep: { value: new THREE.Color('#06152c') },
    uShallow: { value: new THREE.Color('#10305a') },
    uShimmer: { value: new THREE.Color('#7ec8ff') },
    uHorizon: { value: new THREE.Color('#183766') },
  };
  const geo = new THREE.PlaneGeometry(260, 260, 44, 44);
  geo.rotateX(-Math.PI / 2);

  const mat = new THREE.ShaderMaterial({
    uniforms: oceanUniforms,
    transparent: false,
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying float vWave;
      void main() {
        vec3 pos = position;
        float w1 = sin(pos.x * 0.22 + uTime * 1.1) * 0.16;
        float w2 = cos(pos.z * 0.19 - uTime * 0.85) * 0.14;
        float w3 = sin((pos.x + pos.z) * 0.35 + uTime * 1.45) * 0.06;
        float distFade = 1.0 - smoothstep(40.0, 115.0, length(pos.xz));
        pos.y += (w1 + w2 + w3) * distFade;
        vWave = (w1 + w2 + w3);
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uDeep;
      uniform vec3 uShallow;
      uniform vec3 uShimmer;
      uniform vec3 uHorizon;
      varying vec3 vWorldPos;
      varying float vWave;
      void main() {
        float dist = length(vWorldPos.xz);
        float crest = smoothstep(-0.22, 0.28, vWave);
        vec3 base = mix(uDeep, uShallow, crest * 0.72);

        // Moonlight shimmer path toward north-east moon
        vec2 dir = normalize(vWorldPos.xz + vec2(0.001));
        float moonAlign = max(0.0, dot(dir, normalize(vec2(0.54, -0.84))));
        float sparkle = pow(moonAlign, 9.0) * smoothstep(0.02, 0.26, vWave) * 0.65;
        base += uShimmer * sparkle;

        // Warm lantern reflection near ship
        float lanternGlow = exp(-dist * 0.14) * 0.32;
        base += vec3(1.0, 0.74, 0.34) * lanternGlow;

        // Horizon atmospheric blend
        float fogT = smoothstep(55.0, 128.0, dist);
        vec3 col = mix(base, uHorizon, fogT);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const ocean = new THREE.Mesh(geo, mat);
  ocean.position.y = 0;
  scene.add(ocean);
}

function buildCompassRing() {
  const ringGroup = new THREE.Group();
  ringGroup.position.y = 0.16;

  // Brass compass ring floating gently around the ship
  const ringGeo = new THREE.RingGeometry(8.1, 8.55, 64);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xf6c445,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  });
  ringGroup.add(new THREE.Mesh(ringGeo, ringMat));

  // Degree tick marks
  const tickPos = [];
  for (let i = 0; i < 36; i++) {
    const a = (i * 10) * DEG2RAD;
    const inner = i % 9 === 0 ? 7.3 : 7.85;
    const outer = 8.55;
    tickPos.push(
      Math.sin(a) * inner, 0.02, -Math.cos(a) * inner,
      Math.sin(a) * outer, 0.02, -Math.cos(a) * outer,
    );
  }
  const tickGeo = new THREE.BufferGeometry();
  tickGeo.setAttribute('position', new THREE.Float32BufferAttribute(tickPos, 3));
  ringGroup.add(new THREE.LineSegments(tickGeo, new THREE.LineBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.55,
  })));

  // Cardinal sprites N / E / S / W
  const cardinals = [
    { label: 'N 北', x: 0, z: -10.2, color: '#fde047', border: 'rgba(250, 204, 21, 0.9)' },
    { label: 'E 东', x: 10.2, z: 0, color: '#bae6fd', border: 'rgba(96, 200, 248, 0.7)' },
    { label: 'S 南', x: 0, z: 10.2, color: '#fca5a5', border: 'rgba(248, 113, 113, 0.85)' },
    { label: 'W 西', x: -10.2, z: 0, color: '#bae6fd', border: 'rgba(96, 200, 248, 0.7)' },
  ];
  for (const c of cardinals) {
    const { sprite } = makeTextSprite(c.label, {
      color: c.color,
      border: c.border,
      fontSize: 34,
      scaleX: 4.8,
      scaleY: 1.4,
    });
    sprite.position.set(c.x, 0.85, c.z);
    ringGroup.add(sprite);
  }

  scene.add(ringGroup);
}

function buildSailingShip() {
  shipGroup = new THREE.Group();

  const woodDark = new THREE.MeshStandardMaterial({ color: 0x4b2c1a, roughness: 0.78, metalness: 0.08 });
  const woodMid = new THREE.MeshStandardMaterial({ color: 0x7a4b2a, roughness: 0.72, metalness: 0.06 });
  const woodLight = new THREE.MeshStandardMaterial({ color: 0xa66f42, roughness: 0.68, metalness: 0.05 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe6b647, roughness: 0.35, metalness: 0.7 });
  const sailMat = new THREE.MeshStandardMaterial({
    color: 0xf4ead2,
    roughness: 0.85,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  // Sculpted ship hull (bow toward -Z North, stern toward +Z South)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, -4.4); // bow tip
  hullShape.quadraticCurveTo(1.75, -2.5, 1.7, 0.8);
  hullShape.quadraticCurveTo(1.55, 3.2, 1.15, 3.8);
  hullShape.lineTo(-1.15, 3.8);
  hullShape.quadraticCurveTo(-1.55, 3.2, -1.7, 0.8);
  hullShape.quadraticCurveTo(-1.75, -2.5, 0, -4.4);

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 1.35,
    bevelEnabled: true,
    bevelThickness: 0.22,
    bevelSize: 0.16,
    bevelSegments: 3,
  });
  hullGeo.rotateX(Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, woodDark);
  hull.position.y = 1.25;
  shipGroup.add(hull);

  // Deck planking
  const deckGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.12, bevelEnabled: false });
  deckGeo.rotateX(Math.PI / 2);
  const deck = new THREE.Mesh(deckGeo, woodLight);
  deck.scale.set(0.92, 1, 0.94);
  deck.position.y = 1.36;
  shipGroup.add(deck);

  // Golden side trim rail
  const trimGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.14, bevelEnabled: false });
  trimGeo.rotateX(Math.PI / 2);
  const trim = new THREE.Mesh(trimGeo, brassMat);
  trim.scale.set(1.03, 1, 1.01);
  trim.position.y = 1.12;
  shipGroup.add(trim);

  // Quarterdeck cabin at stern (+Z)
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.05, 1.9), woodMid);
  cabin.position.set(0, 1.85, 2.55);
  shipGroup.add(cabin);

  // Warm glowing cabin windows
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffd275 });
  for (const sx of [-0.62, 0, 0.62]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.08), winMat);
    win.position.set(sx, 1.9, 3.52);
    shipGroup.add(win);
  }

  // Ship's helm wheel on quarterdeck
  const helmRing = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.045, 8, 20), brassMat);
  helmRing.position.set(0, 2.65, 1.72);
  shipGroup.add(helmRing);
  const helmPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.65, 8), woodDark);
  helmPost.position.set(0, 2.45, 1.76);
  shipGroup.add(helmPost);

  // Warm glowing stern lantern
  const lanternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.15, 8), brassMat);
  lanternPost.position.set(0, 2.8, 3.58);
  shipGroup.add(lanternPost);

  const lanternCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xffe49e }),
  );
  lanternCore.position.set(0, 3.35, 3.62);
  shipGroup.add(lanternCore);

  const glowTex = makeGlowTexture('#ffe9a3', 'rgba(255, 168, 52, 0)');
  const lanternGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  lanternGlow.position.set(0, 3.35, 3.62);
  lanternGlow.scale.set(2.4, 2.4, 1);
  shipGroup.add(lanternGlow);

  const lanternLight = new THREE.PointLight(0xffb84d, 3.2, 18, 1.6);
  lanternLight.position.set(0, 3.6, 3.6);
  shipGroup.add(lanternLight);

  // Bowsprit pointing North (-Z)
  const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.11, 3.1, 8), woodMid);
  bowsprit.rotation.x = Math.PI / 2 - 0.28;
  bowsprit.position.set(0, 1.85, -5.2);
  shipGroup.add(bowsprit);

  // Helper for billowed square sail
  function makeBillowedSail(w, h) {
    const g = new THREE.PlaneGeometry(w, h, 10, 8);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) / (w * 0.5);
      const y = pos.getY(i) / (h * 0.5);
      const bulge = (1 - x * x * 0.45) * (1 - y * y * 0.55) * 0.48;
      pos.setZ(i, -bulge);
    }
    g.computeVertexNormals();
    return new THREE.Mesh(g, sailMat);
  }

  // Two masts (Foremast at z=-1.55, Mainmast at z=+0.55)
  const masts = [
    { z: -1.55, h: 6.4, sailW: 2.9, sailH: 2.2, topW: 2.0, topH: 1.45 },
    { z: 0.55, h: 7.4, sailW: 3.3, sailH: 2.5, topW: 2.3, topH: 1.65 },
  ];

  for (const m of masts) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, m.h, 10), woodMid);
    mast.position.set(0, 1.3 + m.h / 2, m.z);
    shipGroup.add(mast);

    // Lower yard + sail
    const y1 = 1.3 + m.h * 0.48;
    const yard1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, m.sailW + 0.5, 8), woodDark);
    yard1.rotation.z = Math.PI / 2;
    yard1.position.set(0, y1 + m.sailH * 0.5, m.z - 0.12);
    shipGroup.add(yard1);

    const sail1 = makeBillowedSail(m.sailW, m.sailH);
    sail1.position.set(0, y1, m.z - 0.14);
    shipGroup.add(sail1);

    // Upper yard + topsail
    const y2 = 1.3 + m.h * 0.78;
    const yard2 = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, m.topW + 0.4, 8), woodDark);
    yard2.rotation.z = Math.PI / 2;
    yard2.position.set(0, y2 + m.topH * 0.5, m.z - 0.1);
    shipGroup.add(yard2);

    const sail2 = makeBillowedSail(m.topW, m.topH);
    sail2.position.set(0, y2, m.z - 0.12);
    shipGroup.add(sail2);
  }

  // Masthead pennant waving gently
  const pennant = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.9, 4),
    new THREE.MeshBasicMaterial({ color: 0xf6c445 }),
  );
  pennant.rotation.x = Math.PI / 2;
  pennant.position.set(0, 8.75, 0.95);
  shipGroup.add(pennant);

  // Rigging lines
  const rigPts = [
    0, 7.6, -1.55, 0, 2.2, -6.5,
    0, 8.6, 0.55, 0, 7.6, -1.55,
    0, 8.6, 0.55, 0, 3.2, 3.4,
    0, 7.4, 0.55, 1.5, 1.35, 0.55,
    0, 7.4, 0.55, -1.5, 1.35, 0.55,
    0, 6.4, -1.55, 1.4, 1.35, -1.55,
    0, 6.4, -1.55, -1.4, 1.35, -1.55,
  ];
  const rigGeo = new THREE.BufferGeometry();
  rigGeo.setAttribute('position', new THREE.Float32BufferAttribute(rigPts, 3));
  shipGroup.add(new THREE.LineSegments(rigGeo, new THREE.LineBasicMaterial({
    color: 0xcbd5e1,
    transparent: true,
    opacity: 0.35,
  })));

  scene.add(shipGroup);
}

function makeStarPoints(count, seed, radius, { milkyWay = false } = {}) {
  let s = seed;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const palette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#dbeafe'),
    new THREE.Color('#fef3c7'),
    new THREE.Color('#bae6fd'),
    new THREE.Color('#fed7aa'),
  ];

  for (let i = 0; i < count; i++) {
    let x, y, z;
    if (milkyWay) {
      // Concentrated tilted band for Milky Way
      const lon = rand() * Math.PI * 2;
      const lat = (rand() + rand() - 1) * 0.22;
      const bx = Math.cos(lat) * Math.cos(lon);
      const by = Math.sin(lat);
      const bz = Math.cos(lat) * Math.sin(lon);
      // Tilt galactic plane by 62 deg
      const tilt = 62 * DEG2RAD;
      x = bx;
      y = by * Math.cos(tilt) - bz * Math.sin(tilt);
      z = by * Math.sin(tilt) + bz * Math.cos(tilt);
    } else {
      const u = rand() * 2 - 1;
      const theta = rand() * Math.PI * 2;
      const rHoriz = Math.sqrt(1 - u * u);
      x = rHoriz * Math.cos(theta);
      y = u;
      z = rHoriz * Math.sin(theta);
    }
    positions[i * 3] = x * radius;
    positions[i * 3 + 1] = y * radius;
    positions[i * 3 + 2] = z * radius;

    const col = milkyWay
      ? new THREE.Color('#93c5fd').lerp(new THREE.Color('#e0e7ff'), rand())
      : palette[Math.floor(rand() * palette.length)];
    const dim = milkyWay ? (0.28 + rand() * 0.35) : (0.55 + rand() * 0.45);
    colors[i * 3] = col.r * dim;
    colors[i * 3 + 1] = col.g * dim;
    colors[i * 3 + 2] = col.b * dim;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const tex = makeGlowTexture('#ffffff', 'rgba(255,255,255,0)');
  const mat = new THREE.PointsMaterial({
    size: milkyWay ? 2.1 : 1.75,
    map: tex,
    vertexColors: true,
    transparent: true,
    opacity: milkyWay ? 0.45 : 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });
  return new THREE.Points(geo, mat);
}

function buildCelestialDome() {
  celestialTiltGroup = new THREE.Group();
  celestialSpinGroup = new THREE.Group();
  celestialTiltGroup.add(celestialSpinGroup);
  scene.add(celestialTiltGroup);

  // Background stars & Milky Way band
  celestialSpinGroup.add(makeStarPoints(720, 4219, DOME_RADIUS + 4));
  celestialSpinGroup.add(makeStarPoints(420, 9137, DOME_RADIUS + 6, { milkyWay: true }));

  const starGlowTex = makeGlowTexture('#ffffff', 'rgba(180, 225, 255, 0)');
  const goldGlowTex = makeGlowTexture('#fffbeb', 'rgba(250, 204, 21, 0)');

  const eqVec = (ra, dec, r = DOME_RADIUS) => {
    const v = equatorialToUnitVec(ra, dec);
    return new THREE.Vector3(v.x * r, v.y * r, v.z * r);
  };

  // Highlighted constellations
  for (const key of Object.keys(CONSTELLATIONS)) {
    const con = CONSTELLATIONS[key];
    const pts = con.stars.map((s) => eqVec(s.ra, s.dec, DOME_RADIUS));

    // Constellation connecting lines
    const edgeVerts = [];
    for (const [a, b] of con.edges) {
      edgeVerts.push(pts[a].x, pts[a].y, pts[a].z, pts[b].x, pts[b].y, pts[b].z);
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgeVerts, 3));
    const lineMat = new THREE.LineBasicMaterial({
      color: con.color,
      transparent: true,
      opacity: key === 'bigDipper' || key === 'crux' ? 0.88 : 0.6,
    });
    celestialSpinGroup.add(new THREE.LineSegments(lineGeo, lineMat));

    // Constellation star sprites
    con.stars.forEach((star, idx) => {
      const size = Math.max(2.6, 5.2 - star.mag * 0.65);
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: key === 'crux' ? goldGlowTex : starGlowTex,
        color: star.color || 0xffffff,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      sprite.position.copy(pts[idx]);
      sprite.scale.set(size, size, 1);
      celestialSpinGroup.add(sprite);
    });

    // Subtle constellation name label near centroid
    const centroid = pts.reduce((acc, p) => acc.add(p), new THREE.Vector3()).divideScalar(pts.length);
    centroid.normalize().multiplyScalar(DOME_RADIUS - 3);
    const shortLabel = key === 'bigDipper'
      ? '北斗七星'
      : key === 'cassiopeia'
        ? '仙后座 W'
        : key === 'orion'
          ? '猎户座'
          : '南十字座 Crux';
    const { sprite: lbl } = makeTextSprite(shortLabel, {
      bg: 'rgba(8, 18, 42, 0.68)',
      border: 'rgba(125, 211, 252, 0.55)',
      color: '#e0f2fe',
      fontSize: 24,
      scaleX: 11,
      scaleY: 2.8,
    });
    lbl.position.copy(centroid).add(new THREE.Vector3(0, 4.2, 0));
    celestialSpinGroup.add(lbl);
  }

  // Polaris (North Star) with bright golden pulsing halo
  const polarisPos = eqVec(POLARIS.ra, POLARIS.dec, DOME_RADIUS - 0.5);
  const polarisSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: goldGlowTex,
    color: 0xfff3b0,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  polarisSprite.position.copy(polarisPos);
  polarisSprite.scale.set(8.5, 8.5, 1);
  celestialSpinGroup.add(polarisSprite);

  polarisHalo = new THREE.Mesh(
    new THREE.RingGeometry(2.1, 2.55, 32),
    new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
  );
  polarisHalo.position.copy(polarisPos);
  polarisHalo.lookAt(0, 0, 0);
  celestialSpinGroup.add(polarisHalo);

  const { sprite: polarisLbl } = makeTextSprite('★ 北极星 Polaris', {
    bg: 'rgba(22, 16, 4, 0.82)',
    border: 'rgba(250, 204, 21, 0.95)',
    color: '#fef08a',
    fontSize: 27,
    scaleX: 13.5,
    scaleY: 3.3,
  });
  polarisLbl.position.copy(polarisPos).add(new THREE.Vector3(0, 0, 0));
  polarisLbl.position.multiplyScalar(0.95);
  polarisLbl.position.x += 5.5;
  celestialSpinGroup.add(polarisLbl);

  // North Pointer Beam: Merak -> Dubhe -> 5x extension -> Polaris
  northPointerGroup = new THREE.Group();
  const dubhePos = eqVec(CONSTELLATIONS.bigDipper.stars[0].ra, CONSTELLATIONS.bigDipper.stars[0].dec, DOME_RADIUS - 0.6);
  const merakPos = eqVec(CONSTELLATIONS.bigDipper.stars[1].ra, CONSTELLATIONS.bigDipper.stars[1].dec, DOME_RADIUS - 0.6);

  const makeGreatCircleArc = (vStart, vEnd, segs, radius) => {
    const a = vStart.clone().normalize();
    const b = vEnd.clone().normalize();
    const out = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const p = a.clone().lerp(b, t).normalize().multiplyScalar(radius);
      out.push(p);
    }
    return out;
  };

  const pointerPts = [
    ...makeGreatCircleArc(merakPos, dubhePos, 6, DOME_RADIUS - 0.8),
    ...makeGreatCircleArc(dubhePos, polarisPos, 28, DOME_RADIUS - 0.8),
  ];
  const pointerGeo = new THREE.BufferGeometry().setFromPoints(pointerPts);
  const pointerLine = new THREE.Line(pointerGeo, new THREE.LineDashedMaterial({
    color: 0xfacc15,
    dashSize: 2.2,
    gapSize: 1.1,
    transparent: true,
    opacity: 0.95,
  }));
  pointerLine.computeLineDistances();
  northPointerGroup.add(pointerLine);

  // 5x step markers between Dubhe and Polaris
  for (let step = 1; step <= 4; step++) {
    const t = step / 5;
    const p = dubhePos.clone().normalize().lerp(polarisPos.clone().normalize(), t).normalize().multiplyScalar(DOME_RADIUS - 0.9);
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfde047 }),
    );
    dot.position.copy(p);
    northPointerGroup.add(dot);
  }
  const { sprite: fiveXLbl } = makeTextSprite('5× 延长线 → 北极星', {
    bg: 'rgba(20, 16, 4, 0.78)',
    border: 'rgba(250, 204, 21, 0.85)',
    color: '#fde68a',
    fontSize: 23,
    scaleX: 12.5,
    scaleY: 2.8,
  });
  const midPtr = dubhePos.clone().normalize().lerp(polarisPos.clone().normalize(), 0.5).normalize().multiplyScalar(DOME_RADIUS - 2.5);
  fiveXLbl.position.copy(midPtr);
  northPointerGroup.add(fiveXLbl);
  celestialSpinGroup.add(northPointerGroup);

  // South Pointer Beam: Gacrux -> Acrux -> 4.5x -> South Celestial Pole
  southPointerGroup = new THREE.Group();
  const acruxPos = eqVec(CONSTELLATIONS.crux.stars[0].ra, CONSTELLATIONS.crux.stars[0].dec, DOME_RADIUS - 0.6);
  const gacruxPos = eqVec(CONSTELLATIONS.crux.stars[2].ra, CONSTELLATIONS.crux.stars[2].dec, DOME_RADIUS - 0.6);
  const scpPos = new THREE.Vector3(0, -(DOME_RADIUS - 0.6), 0);

  const southPts = [
    ...makeGreatCircleArc(gacruxPos, acruxPos, 6, DOME_RADIUS - 0.8),
    ...makeGreatCircleArc(acruxPos, scpPos, 24, DOME_RADIUS - 0.8),
  ];
  const southGeo = new THREE.BufferGeometry().setFromPoints(southPts);
  const southLine = new THREE.Line(southGeo, new THREE.LineDashedMaterial({
    color: 0xfb923c,
    dashSize: 2.2,
    gapSize: 1.1,
    transparent: true,
    opacity: 0.95,
  }));
  southLine.computeLineDistances();
  southPointerGroup.add(southLine);

  const scpRing = new THREE.Mesh(
    new THREE.RingGeometry(1.9, 2.35, 32),
    new THREE.MeshBasicMaterial({ color: 0xfb923c, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
  );
  scpRing.position.copy(scpPos);
  scpRing.lookAt(0, 0, 0);
  southPointerGroup.add(scpRing);

  const { sprite: scpLbl } = makeTextSprite('4.5× → 南天极 (正南)', {
    bg: 'rgba(28, 12, 6, 0.82)',
    border: 'rgba(251, 146, 60, 0.9)',
    color: '#fed7aa',
    fontSize: 23,
    scaleX: 13.5,
    scaleY: 2.9,
  });
  scpLbl.position.copy(scpPos).multiplyScalar(0.95);
  southPointerGroup.add(scpLbl);
  celestialSpinGroup.add(southPointerGroup);

  // Long-Exposure Star Trails (concentric arcs around North & South Celestial Poles)
  starTrailsGroup = new THREE.Group();
  starTrailsGroup.visible = false;
  const trailDecs = [82, 74, 65, 55, 44, 32, 18, -80, -68, -56, -42];
  trailDecs.forEach((dec, i) => {
    const r = Math.cos(dec * DEG2RAD) * (DOME_RADIUS - 1.5);
    const y = Math.sin(dec * DEG2RAD) * (DOME_RADIUS - 1.5);
    const segs = 48;
    const startAngle = (i * 0.95) % (Math.PI * 2);
    const arcSpan = Math.PI * (0.65 + (i % 3) * 0.25);
    const pts = [];
    for (let k = 0; k <= segs; k++) {
      const a = startAngle + (k / segs) * arcSpan;
      pts.push(new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r));
    }
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: dec > 0 ? (i % 2 === 0 ? 0x7dd3fc : 0xfde68a) : 0xfdba74,
      transparent: true,
      opacity: 0.55,
    });
    starTrailsGroup.add(new THREE.Line(g, mat));
  });
  celestialSpinGroup.add(starTrailsGroup);
}

function buildCelestialGrid() {
  gridGroup = new THREE.Group();
  gridGroup.visible = false;
  const R = DOME_RADIUS - 2;
  const matPrimary = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42 });
  const matSub = new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.28 });

  // Altitude circles at 0°, 30°, 60°
  for (const alt of [0, 30, 60]) {
    const r = Math.cos(alt * DEG2RAD) * R;
    const y = Math.sin(alt * DEG2RAD) * R + (alt === 0 ? 0.3 : 0);
    const pts = [];
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r));
    }
    gridGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), alt === 0 ? matPrimary : matSub));
  }

  // Meridian (N - Zenith - S) and Prime Vertical (E - Zenith - W)
  for (const azDeg of [0, 90]) {
    const az = azDeg * DEG2RAD;
    const pts = [];
    for (let i = 0; i <= 48; i++) {
      const theta = (i / 48) * Math.PI;
      const horiz = Math.cos(theta) * R;
      const y = Math.sin(theta) * R;
      pts.push(new THREE.Vector3(Math.sin(az) * horiz, y, -Math.cos(az) * horiz));
    }
    gridGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), matPrimary));
  }

  scene.add(gridGroup);
}

function buildSextantFan() {
  sextantGroup = new THREE.Group();
  sextantGroup.position.set(0, 1.8, 0);

  const fanMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  sextantFanMesh = new THREE.Mesh(new THREE.BufferGeometry(), fanMat);
  sextantGroup.add(sextantFanMesh);

  sextantArcLine = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.95 }),
  );
  sextantGroup.add(sextantArcLine);

  sextantHorizonRay = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 }),
  );
  sextantGroup.add(sextantHorizonRay);

  sextantPoleRay = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.95 }),
  );
  sextantGroup.add(sextantPoleRay);

  const made = makeTextSprite('40.0° = 北纬 40.0°N', {
    bg: 'rgba(18, 14, 4, 0.86)',
    border: 'rgba(250, 204, 21, 0.95)',
    color: '#fef08a',
    fontSize: 28,
    scaleX: 11.5,
    scaleY: 2.8,
  });
  sextantLabelSprite = made.sprite;
  sextantLabelTex = made.tex;
  sextantGroup.add(sextantLabelSprite);

  scene.add(sextantGroup);
}

function updateSextantGeometry(nav) {
  if (!sextantGroup) return;
  sextantGroup.visible = state.showPointer;
  if (!state.showPointer) return;

  const dirZ = nav.latDeg >= 0 ? -1 : 1; // -Z North, +Z South
  const altDeg = Math.max(0.5, nav.sextantAltDeg);
  const altRad = altDeg * DEG2RAD;
  const R = SEXTANT_RADIUS;
  const segs = 28;

  // Horizon ray from deck to horizon along North/South meridian
  sextantHorizonRay.geometry.dispose();
  sextantHorizonRay.geometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, dirZ * (R + 12)),
  ]);

  // Pole ray from deck toward Polaris / South Celestial Pole
  sextantPoleRay.geometry.dispose();
  sextantPoleRay.geometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, Math.sin(altRad) * (R + 28), dirZ * Math.cos(altRad) * (R + 28)),
  ]);

  // Wedge triangle fan + graduated arc
  const fanVerts = [];
  const arcPts = [];
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * altRad;
    const y = Math.sin(a) * R;
    const z = dirZ * Math.cos(a) * R;
    arcPts.push(new THREE.Vector3(0, y, z));
    if (i < segs) {
      const aNext = ((i + 1) / segs) * altRad;
      fanVerts.push(
        0, 0, 0,
        0, y, z,
        0, Math.sin(aNext) * R, dirZ * Math.cos(aNext) * R,
      );
    }
  }

  sextantFanMesh.geometry.dispose();
  const fanGeo = new THREE.BufferGeometry();
  fanGeo.setAttribute('position', new THREE.Float32BufferAttribute(fanVerts, 3));
  sextantFanMesh.geometry = fanGeo;

  sextantArcLine.geometry.dispose();
  sextantArcLine.geometry = new THREE.BufferGeometry().setFromPoints(arcPts);

  // Label positioned at mid-angle of sector
  const midA = Math.max(8 * DEG2RAD, altRad * 0.5);
  const lblR = R * 0.68;
  sextantLabelSprite.position.set(1.2, Math.sin(midA) * lblR + 0.8, dirZ * Math.cos(midA) * lblR);

  let labelText;
  const altStr = nav.sextantAltDeg.toFixed(1);
  if (state.quizActive) {
    const dirTxt = state.lang === 'en'
      ? (nav.latDeg >= 0 ? 'North' : 'South')
      : (nav.latDeg >= 0 ? '正北' : '正南');
    labelText = state.lang === 'en'
      ? `Alt ${altStr}° (${dirTxt}) = ?`
      : `仰角 ${altStr}° (${dirTxt}) = ?`;
  } else {
    labelText = `${altStr}° = ${formatLatitude(nav.latDeg, state.lang)}`;
  }
  sextantLabelSprite.userData.redraw(labelText);
}

function getCameraPreset(view, latDeg) {
  const isSouth = latDeg < 0;
  const dirZ = isSouth ? 1 : -1; // look North (-Z) or South (+Z)
  const altRad = Math.max(12, Math.min(72, Math.abs(latDeg))) * DEG2RAD;
  switch (view) {
    case 'sextant':
      return {
        pos: new THREE.Vector3(34, 14, dirZ * 14),
        target: new THREE.Vector3(0, Math.min(18, 4 + Math.abs(latDeg) * 0.16), dirZ * 14),
      };
    case 'overview':
      return {
        pos: new THREE.Vector3(17, 11.5, -dirZ * 17),
        target: new THREE.Vector3(0, 3.2, dirZ * 2),
      };
    case 'zenith':
      return {
        pos: new THREE.Vector3(0.1, 38, -dirZ * 16),
        target: new THREE.Vector3(0, 6, dirZ * 10),
      };
    case 'deck':
    default:
      return {
        pos: new THREE.Vector3(17.5, 6.4, -dirZ * 22.5),
        target: new THREE.Vector3(0, 7.2 + Math.sin(altRad) * 6.5, dirZ * 9.5),
      };
  }
}

function setCameraView(view, { instant = false } = {}) {
  state.view = view;
  document.querySelectorAll('.view-pill').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.view === view);
  });
  if (!camera || !controls) return;
  const preset = getCameraPreset(view, state.lat);
  if (instant) {
    camAnim.active = false;
    camera.position.copy(preset.pos);
    controls.target.copy(preset.target);
    controls.update();
  } else {
    camAnim.active = true;
    camAnim.t = 0;
    camAnim.fromPos.copy(camera.position);
    camAnim.toPos.copy(preset.pos);
    camAnim.fromTarget.copy(controls.target);
    camAnim.toTarget.copy(preset.target);
  }
}

function applyThemeToScene() {
  if (!skyUniforms || !oceanUniforms) return;
  if (state.theme === 'light') {
    skyUniforms.uZenith.value.set('#0a1b3d');
    skyUniforms.uMid.value.set('#183666');
    skyUniforms.uHorizon.value.set('#376094');
    oceanUniforms.uDeep.value.set('#0d274a');
    oceanUniforms.uShallow.value.set('#1b497d');
    oceanUniforms.uHorizon.value.set('#376094');
  } else {
    skyUniforms.uZenith.value.set('#020714');
    skyUniforms.uMid.value.set('#091938');
    skyUniforms.uHorizon.value.set('#183766');
    oceanUniforms.uDeep.value.set('#06152c');
    oceanUniforms.uShallow.value.set('#10305a');
    oceanUniforms.uHorizon.value.set('#183766');
  }
}

function initThree() {
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch {
    els.nogl.hidden = false;
    return false;
  }

  // Detect software WebGL (SwiftShader / llvmpipe / Mesa)
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    isSoftwareWebGL = /swiftshader|llvmpipe|software|mesa/i.test(rStr);
  } catch {
    isSoftwareWebGL = false;
  }

  renderer.setPixelRatio(isSoftwareWebGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  els.stage.appendChild(renderer.domElement);

  scene = new THREE.Scene();

  camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.2, 320);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 8;
  controls.maxDistance = 68;
  controls.maxPolarAngle = Math.PI * 0.49;

  // Cancel smooth preset animation if user manually drags
  controls.addEventListener('start', () => {
    camAnim.active = false;
    if (state.demoActive) {
      handoverDemoToUser();
    }
  });

  // Soft moonlight + ambient hemisphere light
  const hemi = new THREE.HemisphereLight(0x9bc4ff, 0x162b4d, 1.1);
  scene.add(hemi);
  const moonDir = new THREE.DirectionalLight(0xdbeafe, 1.35);
  moonDir.position.set(22, 28, -32);
  scene.add(moonDir);

  buildSkyDome();
  buildOcean();
  buildCompassRing();
  buildSailingShip();
  buildCelestialDome();
  buildCelestialGrid();
  buildSextantFan();
  applyThemeToScene();

  setCameraView('deck', { instant: true });

  window.addEventListener('resize', () => {
    if (!renderer || !camera) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Animation loop with document.hidden pause and software WebGL frame pacing
  let lastTime = performance.now();
  let accum = 0;
  let elapsed = 0;
  const minFrameMs = isSoftwareWebGL ? 45 : 0;

  function tick(now) {
    requestAnimationFrame(tick);
    if (document.hidden) {
      lastTime = now;
      return;
    }
    const rawDt = now - lastTime;
    if (minFrameMs > 0 && rawDt < minFrameMs) return;
    lastTime = now;
    const dt = Math.min(rawDt / 1000, 0.05);
    elapsed += dt;

    if (oceanUniforms) {
      oceanUniforms.uTime.value = elapsed;
    }

    if (shipGroup) {
      shipGroup.position.y = Math.sin(elapsed * 1.15) * 0.14;
      shipGroup.rotation.z = Math.sin(elapsed * 0.95) * 0.032;
      shipGroup.rotation.x = Math.cos(elapsed * 0.8) * 0.022;
    }

    if (polarisHalo) {
      const s = 1 + Math.sin(elapsed * 2.8) * 0.1;
      polarisHalo.scale.set(s, s, 1);
    }

    if (state.playing) {
      accum += dt;
      state.hour += dt * 0.65;
      if (state.hour > 29) state.hour = 20;
      if (accum >= 0.12) {
        accum = 0;
        els.hourSlider.value = state.hour.toFixed(1);
        syncAll();
      } else {
        updateCelestialOrientation();
      }
    }

    if (camAnim.active) {
      camAnim.t = Math.min(1, camAnim.t + dt / camAnim.dur);
      const ease = 1 - Math.pow(1 - camAnim.t, 3);
      camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, ease);
      controls.target.lerpVectors(camAnim.fromTarget, camAnim.toTarget, ease);
      if (camAnim.t >= 1) camAnim.active = false;
    }

    controls.update();
    renderer.render(scene, camera);
  }
  requestAnimationFrame(tick);
  return true;
}

function updateCelestialOrientation() {
  const nav = computeNavigationState(state.lat, state.season, state.hour);
  if (celestialTiltGroup && celestialSpinGroup) {
    celestialTiltGroup.rotation.x = (nav.latDeg - 90) * DEG2RAD;
    celestialSpinGroup.rotation.y = -nav.lstHours * 15 * DEG2RAD;
  }
  if (northPointerGroup && southPointerGroup) {
    northPointerGroup.visible = state.showPointer && nav.latDeg >= 0;
    southPointerGroup.visible = state.showPointer && nav.latDeg < 0;
  }
  if (starTrailsGroup) {
    starTrailsGroup.visible = state.showTrails;
  }
  if (gridGroup) {
    gridGroup.visible = state.showGrid;
  }
  return nav;
}

// ---------- UI & State Sync ----------
function t(key) {
  return I18N[state.lang][key];
}

function applyTranslations() {
  document.documentElement.lang = state.lang === 'en' ? 'en' : 'zh-CN';
  document.querySelectorAll('[data-t]').forEach((node) => {
    const key = node.dataset.t;
    if (typeof I18N[state.lang][key] === 'string') {
      node.textContent = I18N[state.lang][key];
    }
  });
  els.langBtn.textContent = state.lang === 'zh' ? 'EN' : '中文';
  els.themeBtn.textContent = state.theme === 'dark' ? '☀️' : '🌙';
  els.demoBtn.innerHTML = state.demoActive
    ? `⏹ <span data-t="demoStop">${t('demoStop')}</span>`
    : `▶ <span data-t="demoStart">${t('demoStart')}</span>`;
  els.playBtn.innerHTML = state.playing
    ? `⏸ <span data-t="pause">${t('pause')}</span>`
    : `▶ <span data-t="play">${t('play')}</span>`;
  els.quizToggleBtn.textContent = state.quizActive ? t('quizExit') : t('quizStart');
}

function renderLog() {
  els.logList.innerHTML = '';
  els.logEmpty.hidden = state.log.length > 0;
  for (const entry of state.log) {
    const li = document.createElement('li');
    li.className = 'log-item';
    const seasonObj = SEASONS[entry.season] || SEASONS.spring;
    const left = document.createElement('span');
    left.textContent = `${entry.quiz ? '🧭 ' : '⛵ '}${formatLatitude(entry.latDeg, state.lang)} · ${state.lang === 'en' ? seasonObj.en : seasonObj.zh}`;
    const right = document.createElement('strong');
    right.textContent = `${Math.abs(entry.latDeg).toFixed(1)}° ${entry.latDeg >= 0 ? 'N' : 'S'}`;
    li.append(left, right);
    els.logList.appendChild(li);
  }
}

function saveLog() {
  if (state.demoActive) return; // Never pollute localStorage during guided demo
  try {
    localStorage.setItem(LOG_STORAGE_KEY, serializeLog(state.log));
  } catch { /* ignore */ }
}

function addLogEntry({ latDeg, season, quiz = false }) {
  if (state.demoActive) return;
  state.log.unshift({ latDeg, season, quiz, at: Date.now() });
  state.log = state.log.slice(0, 12);
  saveLog();
  renderLog();
}

function syncAll() {
  const nav = updateCelestialOrientation();
  updateSextantGeometry(nav);

  const latStr = state.quizActive ? t('quizHiddenLat') : formatLatitude(nav.latDeg, state.lang);
  const seasonObj = nav.dipperHandle;
  const clockStr = formatClockHour(nav.hour);

  els.hudLat.textContent = latStr;
  els.latVal.textContent = latStr;
  els.hourVal.textContent = clockStr;

  const poleName = nav.latDeg >= 0
    ? (state.lang === 'en' ? 'Polaris' : '北极星')
    : (state.lang === 'en' ? 'South Pole' : '南天极');
  const dirLabel = nav.latDeg >= 0 ? t('bearingN') : t('bearingS');
  els.hudSextant.textContent = `${poleName} ${nav.sextantAltDeg.toFixed(1)}° · ${nav.latDeg >= 0 ? (state.lang === 'en' ? 'N' : '正北') : (state.lang === 'en' ? 'S' : '正南')}`;
  els.hudTime.textContent = `${state.lang === 'en' ? seasonObj.en : seasonObj.zh} · ${clockStr}`;
  els.hudDipper.textContent = state.lang === 'en' ? seasonObj.sayingEn : seasonObj.sayingZh;

  els.guideBadge.textContent = nav.hemisphere === 'north'
    ? t('badgeNorth')
    : nav.hemisphere === 'south'
      ? t('badgeSouth')
      : t('badgeEquator');

  if (state.quizActive) {
    els.formulaMain.textContent = `${nav.sextantAltDeg.toFixed(1)}° = ???`;
  } else {
    els.formulaMain.textContent = `${nav.sextantAltDeg.toFixed(1)}° = ${formatLatitude(nav.latDeg, state.lang)}`;
  }
  els.formulaSub.textContent = nav.hemisphere === 'north'
    ? t('formulaSubNorth')
    : nav.hemisphere === 'south'
      ? t('formulaSubSouth')
      : t('formulaSubEq');

  els.statPolaris.textContent = `${nav.sextantAltDeg.toFixed(1)}°`;
  els.statBearing.textContent = dirLabel;
  els.statHandle.textContent = state.lang === 'en'
    ? `${seasonObj.dirEn} · ${seasonObj.en}`
    : `${seasonObj.dirZh} · ${seasonObj.zh}`;

  els.latSlider.value = String(nav.latDeg);
  els.latSlider.disabled = state.quizActive;
  els.hourSlider.value = nav.hour.toFixed(1);
  els.togglePointer.checked = state.showPointer;
  els.toggleTrails.checked = state.showTrails;
  els.toggleGrid.checked = state.showGrid;

  document.querySelectorAll('[data-waypoint]').forEach((btn) => {
    const wp = WAYPOINTS.find((w) => w.id === btn.dataset.waypoint);
    btn.classList.toggle('is-active', !state.quizActive && wp && Math.abs(wp.lat - nav.latDeg) < 0.5);
    btn.disabled = state.quizActive;
  });

  document.querySelectorAll('[data-season]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.season === nav.season);
  });

  els.quizGuessVal.textContent = formatLatitude(state.quizGuessLat, state.lang);

  if (state.demoActive) {
    renderDemoCard();
  }
}

// ---------- 5-Step Bilingual Guided Demo (kidslab-3d compliant) ----------
function clearDemoTimers() {
  if (state.demoTimer) {
    clearTimeout(state.demoTimer);
    state.demoTimer = null;
  }
  if (state.demoRaf1) {
    cancelAnimationFrame(state.demoRaf1);
    state.demoRaf1 = null;
  }
  if (state.demoRaf2) {
    cancelAnimationFrame(state.demoRaf2);
    state.demoRaf2 = null;
  }
}

function renderDemoCard() {
  const steps = t('steps');
  const stepData = steps[state.demoStep] || steps[0];
  els.demoBadge.textContent = state.lang === 'en'
    ? `Step ${state.demoStep + 1} / ${steps.length}`
    : `步骤 ${state.demoStep + 1} / ${steps.length}`;
  els.demoTitle.textContent = stepData.title;
  els.demoWhat.textContent = stepData.what;
  els.demoPlay.textContent = stepData.play;
  els.demoPrevBtn.disabled = state.demoStep === 0;
  els.demoNextBtn.textContent = state.demoStep === steps.length - 1 ? t('demoDone') : t('demoNext');
  els.demoHint.textContent = state.demoAuto ? t('demoAuto') : t('demoPaused');

  const dots = els.demoDots.querySelectorAll('span');
  dots.forEach((dot, idx) => {
    dot.classList.toggle('is-done', idx < state.demoStep);
    dot.classList.toggle('is-current', idx === state.demoStep);
  });
}

function scheduleDemoAdvance() {
  clearDemoTimers();
  if (!state.demoActive || !state.demoAuto) return;
  if (state.demoStep >= DEMO_STEPS.length - 1) return;
  // Double-rAF guard before setting 7.5s timer to prevent frame-race
  state.demoRaf1 = requestAnimationFrame(() => {
    state.demoRaf2 = requestAnimationFrame(() => {
      state.demoTimer = setTimeout(() => {
        if (state.demoActive && state.demoAuto) {
          applyDemoStep(state.demoStep + 1, { keepAuto: true });
        }
      }, 7500);
    });
  });
}

function applyDemoStep(idx, { keepAuto = false } = {}) {
  clearDemoTimers();
  state.demoStep = Math.max(0, Math.min(DEMO_STEPS.length - 1, idx));
  if (!keepAuto) {
    state.demoAuto = false;
  }
  const cfg = DEMO_STEPS[state.demoStep];
  state.lat = cfg.lat;
  state.season = cfg.season;
  state.hour = cfg.hour;
  state.showPointer = cfg.pointer;
  state.showTrails = cfg.trails;
  state.showGrid = cfg.grid;
  state.playing = cfg.playing;
  state.quizActive = false;
  els.quizBox.hidden = true;

  applyTranslations();
  setCameraView(cfg.view);
  syncAll();
  renderDemoCard();
  playChime(440 + state.demoStep * 65, 0.22);

  if (state.demoAuto) {
    scheduleDemoAdvance();
  }
}

function startDemo() {
  if (state.demoActive) {
    stopDemo({ restore: true });
    return;
  }
  // Snapshot pre-demo state for clean restoration
  state.preDemoSnapshot = {
    lat: state.lat,
    season: state.season,
    hour: state.hour,
    playing: state.playing,
    view: state.view,
    showPointer: state.showPointer,
    showTrails: state.showTrails,
    showGrid: state.showGrid,
    quizActive: state.quizActive,
    quizTargetLat: state.quizTargetLat,
  };
  state.demoActive = true;
  state.demoAuto = true;
  els.demoBtn.classList.add('is-active');
  els.demoCard.hidden = false;

  // Auto-collapse mobile drawer cleanly
  els.panel.classList.remove('is-open');
  els.panelToggleBtn.setAttribute('aria-expanded', 'false');

  applyDemoStep(0, { keepAuto: true });
}

function stopDemo({ restore = true } = {}) {
  clearDemoTimers();
  if (!state.demoActive) return;
  state.demoActive = false;
  state.demoAuto = false;
  els.demoBtn.classList.remove('is-active');
  els.demoCard.hidden = true;

  if (restore && state.preDemoSnapshot) {
    const snap = state.preDemoSnapshot;
    state.lat = snap.lat;
    state.season = snap.season;
    state.hour = snap.hour;
    state.playing = snap.playing;
    state.showPointer = snap.showPointer;
    state.showTrails = snap.showTrails;
    state.showGrid = snap.showGrid;
    state.quizActive = snap.quizActive;
    state.quizTargetLat = snap.quizTargetLat;
    els.quizBox.hidden = !state.quizActive;
    setCameraView(snap.view);
  }
  state.preDemoSnapshot = null;
  applyTranslations();
  syncAll();
}

function handoverDemoToUser() {
  if (!state.demoActive) return;
  // User took over: exit demo keeping current interactive state
  stopDemo({ restore: false });
}

// ---------- Event Listeners ----------
function bindEvents() {
  els.demoBtn.addEventListener('click', () => startDemo());
  els.demoCloseBtn.addEventListener('click', () => stopDemo({ restore: true }));
  els.demoPrevBtn.addEventListener('click', () => {
    if (state.demoStep > 0) applyDemoStep(state.demoStep - 1, { keepAuto: false });
  });
  els.demoNextBtn.addEventListener('click', () => {
    if (state.demoStep >= DEMO_STEPS.length - 1) {
      stopDemo({ restore: true });
    } else {
      applyDemoStep(state.demoStep + 1, { keepAuto: false });
    }
  });

  els.soundBtn.addEventListener('click', () => setSoundEnabled(!state.soundOn));

  els.themeBtn.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = state.theme;
    try { localStorage.setItem('kidslab.theme', state.theme); } catch {}
    applyThemeToScene();
    applyTranslations();
  });

  els.langBtn.addEventListener('click', () => {
    state.lang = state.lang === 'zh' ? 'en' : 'zh';
    try { localStorage.setItem('kidslab.lang', state.lang); } catch {}
    applyTranslations();
    renderLog();
    syncAll();
  });

  els.panelToggleBtn.addEventListener('click', () => {
    const open = els.panel.classList.toggle('is-open');
    els.panelToggleBtn.setAttribute('aria-expanded', String(open));
  });

  document.querySelectorAll('.view-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      handoverDemoToUser();
      setCameraView(btn.dataset.view);
    });
  });

  els.latSlider.addEventListener('input', () => {
    handoverDemoToUser();
    const prevSign = state.lat >= 0;
    state.lat = clampLatitude(els.latSlider.value);
    const nextSign = state.lat >= 0;
    if (prevSign !== nextSign) {
      setCameraView(state.view);
    }
    syncAll();
  });

  document.querySelectorAll('[data-waypoint]').forEach((btn) => {
    btn.addEventListener('click', () => {
      handoverDemoToUser();
      const wp = WAYPOINTS.find((w) => w.id === btn.dataset.waypoint);
      if (!wp) return;
      state.lat = wp.lat;
      setCameraView(state.view);
      playChime(520 + (wp.lat + 60) * 2.2, 0.2);
      syncAll();
    });
  });

  els.hourSlider.addEventListener('input', () => {
    handoverDemoToUser();
    state.hour = clampHour(els.hourSlider.value);
    syncAll();
  });

  els.playBtn.addEventListener('click', () => {
    handoverDemoToUser();
    state.playing = !state.playing;
    applyTranslations();
  });

  document.querySelectorAll('[data-season]').forEach((btn) => {
    btn.addEventListener('click', () => {
      handoverDemoToUser();
      state.season = btn.dataset.season;
      state.hour = 21;
      playChime(620, 0.18);
      syncAll();
    });
  });

  els.togglePointer.addEventListener('change', () => {
    handoverDemoToUser();
    state.showPointer = els.togglePointer.checked;
    syncAll();
  });

  els.toggleTrails.addEventListener('change', () => {
    handoverDemoToUser();
    state.showTrails = els.toggleTrails.checked;
    syncAll();
  });

  els.toggleGrid.addEventListener('change', () => {
    handoverDemoToUser();
    state.showGrid = els.toggleGrid.checked;
    syncAll();
  });

  // Navigation Quiz
  els.quizToggleBtn.addEventListener('click', () => {
    handoverDemoToUser();
    state.quizActive = !state.quizActive;
    els.quizBox.hidden = !state.quizActive;
    els.quizFeedback.textContent = '';
    els.quizFeedback.className = 'quiz-feedback';
    if (state.quizActive) {
      state.quizTargetLat = pickQuizTarget(state.lat);
      state.lat = state.quizTargetLat;
      state.showPointer = true;
      state.quizGuessLat = 0;
      els.quizGuessSlider.value = '0';
      setCameraView('sextant');
    }
    applyTranslations();
    syncAll();
  });

  els.quizGuessSlider.addEventListener('input', () => {
    state.quizGuessLat = clampLatitude(els.quizGuessSlider.value);
    els.quizGuessVal.textContent = formatLatitude(state.quizGuessLat, state.lang);
  });

  els.quizSubmitBtn.addEventListener('click', () => {
    const res = evaluateLatitudeGuess(state.quizGuessLat, state.quizTargetLat);
    if (res.passed) {
      els.quizFeedback.className = 'quiz-feedback is-ok';
      els.quizFeedback.textContent = t('quizPass')(formatLatitude(res.actual, state.lang), res.errorDeg.toFixed(1));
      playChime(784, 0.35);
      addLogEntry({ latDeg: res.actual, season: state.season, quiz: true });
    } else {
      els.quizFeedback.className = 'quiz-feedback is-warn';
      els.quizFeedback.textContent = res.hint === 'too-north'
        ? t('quizTooNorth')(res.errorDeg.toFixed(1))
        : t('quizTooSouth')(res.errorDeg.toFixed(1));
      playChime(330, 0.22);
    }
  });

  els.quizNextBtn.addEventListener('click', () => {
    state.quizTargetLat = pickQuizTarget(state.quizTargetLat);
    state.lat = state.quizTargetLat;
    els.quizFeedback.textContent = '';
    els.quizFeedback.className = 'quiz-feedback';
    setCameraView('sextant');
    syncAll();
  });

  // Sailing Log
  els.recordLogBtn.addEventListener('click', () => {
    handoverDemoToUser();
    addLogEntry({ latDeg: state.lat, season: state.season, quiz: false });
    playChime(660, 0.18);
  });

  els.clearLogBtn.addEventListener('click', () => {
    handoverDemoToUser();
    state.log = [];
    saveLog();
    renderLog();
  });
}

// Boot
document.documentElement.dataset.theme = state.theme;
applyTranslations();
renderLog();
bindEvents();
initThree();
syncAll();
