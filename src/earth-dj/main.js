import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import {
  DAYS_IN_YEAR,
  DEFAULT_TILT_DEG,
  SOLAR_TERMS,
  CITIES,
  normalizeDay,
  clampTilt,
  getCityById,
  computeSnapshot,
  formatSubsolarLat,
  formatLogEntry,
  serializeLogs,
  deserializeLogs,
} from './model.mjs';

const LOG_STORAGE_KEY = 'kidslab.earth-dj.logs.v1';
const ORBIT_A = 12.2;
const ORBIT_B = 11.95;
const SUN_OFFSET_X = -1.1; // Offsets Sun toward Jan perihelion (-X)
const EARTH_R = 2.35;

const I18N = {
  zh: {
    docTitle: '🌍 地球调度员 · KidsLab',
    back: '返回平台',
    title: '地球调度员',
    demoStart: '完整演示',
    demoStop: '退出演示',
    controls: '调度台',
    nogl: '当前环境不支持 WebGL 3D 渲染，仍可使用右侧光能观测窗与调度台探索四季、昼夜长短与地轴倾角规律。',
    hudDate: '日期 / 节气',
    hudSubsolar: '太阳直射点',
    hudTilt: '地轴倾角',
    hudSeasons: '南北半球',
    hudDistance: '日地距离',
    viewOrbit: '🌌 轨道全景',
    viewEarth: '🌍 地球特写',
    viewPole: '🧭 北极俯视',
    viewSun: '☀️ 太阳视角',
    statAltLabel: '正午太阳高度',
    statDayLabel: '白昼时长',
    statEnergyLabel: '单位面积光能',
    cityTitle: '观测城市 / 纬度',
    city_longyearbyen: '朗伊尔城',
    city_beijing: '北京',
    city_quito: '基多',
    city_sydney: '悉尼',
    city_antarctica: '南极站',
    orbitTitle: '公转日期与四大节气',
    playOrbit: '公转',
    pauseOrbit: '暂停',
    spinEarth: '自转',
    term_vernal: '春分',
    term_summer: '夏至',
    term_autumn: '秋分',
    term_winter: '冬至',
    tiltTitle: '地轴倾角调度（0°–45°）',
    tiltZero: '0° 无四季',
    tiltReal: '23.5° 真实地球',
    tiltExtreme: '45° 极端倾斜',
    overlayTitle: '3D 天文透视层',
    toggleRings: '🔴 纬线环（回归线/极圈）与太阳直射点',
    toggleRays: '☀️ 平行阳光射线束与轨道节气标牌',
    logTitle: '📒 调度观测记录本',
    recordLog: '+ 记录快照',
    clearLogs: '清空',
    logEmpty: '还没有记录，试试切换夏至/冬至或 0° 倾角后点击「记录快照」对比吧。',
    demoWhat: '这是什么',
    demoPlay: '怎么玩',
    demoPrev: '← 上一步',
    demoNext: '下一步 →',
    demoFinish: '开始探索 ✓',
    demoAuto: '自动播放中 · 点击画面可自由接管',
    demoPaused: '已暂停自动播放 · 点击下一步继续',
    polarDay: '极昼 24h',
    polarNight: '极夜 0h',
    windowSuffix: '光照能量窗',
    beamSpread: '光束铺开',
    beamNight: '太阳在地平线以下（极夜）',
    seasonNames: {
      spring: '春季 🌱',
      summer: '夏季 ☀️',
      autumn: '秋季 🍂',
      winter: '冬季 ❄️',
      equatorial: '赤道常夏 🌴',
      none: '无四季 ⚖️',
    },
    seasonShort: {
      spring: '春 🌱',
      summer: '夏 ☀️',
      autumn: '秋 🍂',
      winter: '冬 ❄️',
      none: '无四季',
    },
    northPrefix: '北',
    southPrefix: '南',
    noSeasonsGlobal: '全球四季消失 · 昼夜平分',
    distPerihelion: (yi) => `当前日地距离 ${yi} 亿 km（接近 1 月近日点 1.47 亿 km）：北半球冬天反而离太阳更近，彻底破除“近热远冷”误区！`,
    distAphelion: (yi) => `当前日地距离 ${yi} 亿 km（接近 7 月远日点 1.52 亿 km）：北半球盛夏反而离太阳更远，决定冷暖的是直射角度与昼长！`,
    distMid: (yi) => `当前日地距离 ${yi} 亿 km（全年在 1.47–1.52 亿 km 间微幅变化，不是四季成因）。`,
    tiltNoteZero: '地轴已扶正为 0°！太阳全年直射赤道，南北回归线与极圈消失，全球每天 12 小时昼夜平分，四季不复存在。',
    tiltNoteReal: '真实地球倾角 23.5°：太阳直射点在南北回归线（23.5°N–23.5°S）间移动，极圈位于 66.5°，造就四季与极昼极夜。',
    tiltNoteExtreme: (t) => `超高倾角 ${t}°！回归线扩至 ${t}°、极圈压低至 ${(90 - t).toFixed(1)}°，中纬度也会出现漫长酷暑与极夜！`,
    tiltNoteCustom: (t) => `自定义倾角 ${t}°：太阳直射范围 ±${t}°，极圈纬度 ${(90 - t).toFixed(1)}°。`,
    perihelionLabel: '近日点 1月 (1.47亿km)',
    aphelionLabel: '远日点 7月 (1.52亿km)',
    polarisLabel: '北极星 Polaris',
    steps: [
      {
        title: '欢迎来到 3D 地球调度台！',
        what: '这是一座全屏 3D 日地公转观测台：发光的太阳位于轨道焦点，地球带着 23.5° 倾斜的金色地轴逆时针公转，并且地轴始终平行指向北极星方向。',
        play: '你可以拖拽旋转星空视角、滚轮缩放，或点击左下角 4 个视角按钮，先认一认轨道上的春夏秋冬四大节气标牌。',
      },
      {
        title: '夏至（6月21日）：北半球倾往太阳，昼长夜短、北极极昼！',
        what: '此时北极倾向太阳，红点标记的太阳直射点到达北回归线（23.5°N）。北京正午太阳高达 73.6°、白昼近 15 小时，北极圈内出现 24 小时极昼；而南半球悉尼正值寒冬！',
        play: '看看右侧「光照能量窗」里集中的金色光束，也可以点击切换「朗伊尔城 85°N」和「悉尼 34°S」对比南北半球反相季节。',
      },
      {
        title: '冬至（12月21日）：太阳斜射北半球，地球反而离太阳更近！',
        what: '地球公转到轨道另一侧，地轴方向依然不变，于是南半球倾往太阳、太阳直射南回归线（23.5°S）。北京阳光斜射分散、白昼仅 9.2 小时，但此时日地距离仅约 1.472 亿 km，比 6 月还近！',
        play: '这彻底打破了“夏天离太阳更近”的误区！决定四季冷暖的是地轴倾斜带来的太阳高度角与白昼长短，而不是日地距离。',
      },
      {
        title: '如果把地轴扶正到 0° 会怎样？',
        what: '当把地轴倾角归零到 0° 时，地轴垂直于公转轨道面：太阳全年永远直射赤道，南北回归线与极圈瞬间消失，地球上每个城市每天都是 12 小时白昼与 12 小时黑夜，四季彻底消失！',
        play: '演示结束后，你可以拖动「地轴倾角」滑块在 0° 到 45° 之间任意调度，亲眼看极圈与回归线如何跟着扩张收缩。',
      },
      {
        title: '地球调度台交给你！',
        what: '我们已将地球恢复到真实的 23.5° 地轴倾角。你已经掌握了四季交替、昼夜长短、极昼极夜与近日点误区的全部核心奥秘。',
        play: '接下来试试切到「北极俯视」观察极昼极夜、挑战 45° 极端倾角，并点击「+ 记录快照」在调度记录本里对比南北半球的数据吧！',
      },
    ],
  },
  en: {
    docTitle: '🌍 Earth Dispatcher · KidsLab',
    back: 'Back',
    title: 'Earth Dispatcher',
    demoStart: 'Guided Demo',
    demoStop: 'Exit Demo',
    controls: 'Console',
    nogl: 'WebGL 3D is unavailable here, but you can still use the Sunlight Energy window and console to explore seasons, daylight hours, and axial tilt.',
    hudDate: 'Date / Term',
    hudSubsolar: 'Subsolar Point',
    hudTilt: 'Axial Tilt',
    hudSeasons: 'Hemispheres',
    hudDistance: 'Sun Distance',
    viewOrbit: '🌌 Orbit View',
    viewEarth: '🌍 Earth Close-up',
    viewPole: '🧭 North Pole',
    viewSun: '☀️ Sun View',
    statAltLabel: 'Noon Sun Angle',
    statDayLabel: 'Daylight',
    statEnergyLabel: 'Unit Energy',
    cityTitle: 'Observation City / Latitude',
    city_longyearbyen: 'Longyearbyen',
    city_beijing: 'Beijing',
    city_quito: 'Quito',
    city_sydney: 'Sydney',
    city_antarctica: 'Antarctica',
    orbitTitle: 'Orbital Date & Solar Terms',
    playOrbit: 'Orbit',
    pauseOrbit: 'Pause',
    spinEarth: 'Spin',
    term_vernal: 'Vernal',
    term_summer: 'Summer',
    term_autumn: 'Autumn',
    term_winter: 'Winter',
    tiltTitle: 'Axial Tilt Control (0°–45°)',
    tiltZero: '0° No Seasons',
    tiltReal: '23.5° Real Earth',
    tiltExtreme: '45° Extreme',
    overlayTitle: '3D Astronomy Overlays',
    toggleRings: '🔴 Tropics, Polar Circles & Subsolar Marker',
    toggleRays: '☀️ Parallel Sunbeams & Solar Term Plaques',
    logTitle: '📒 Observation Logbook',
    recordLog: '+ Record',
    clearLogs: 'Clear',
    logEmpty: 'No snapshots yet. Switch solstices or 0° tilt and click "+ Record" to compare!',
    demoWhat: 'What it is',
    demoPlay: 'How to play',
    demoPrev: '← Prev',
    demoNext: 'Next →',
    demoFinish: 'Explore ✓',
    demoAuto: 'Auto-playing · Interact anytime to take over',
    demoPaused: 'Auto-play paused · Click Next to continue',
    polarDay: 'Polar Day 24h',
    polarNight: 'Polar Night 0h',
    windowSuffix: 'Sunlight Energy',
    beamSpread: 'Beam spread',
    beamNight: 'Sun stays below horizon (Polar Night)',
    seasonNames: {
      spring: 'Spring 🌱',
      summer: 'Summer ☀️',
      autumn: 'Autumn 🍂',
      winter: 'Winter ❄️',
      equatorial: 'Equatorial 🌴',
      none: 'No Seasons ⚖️',
    },
    seasonShort: {
      spring: 'Spr 🌱',
      summer: 'Sum ☀️',
      autumn: 'Aut 🍂',
      winter: 'Win ❄️',
      none: 'None',
    },
    northPrefix: 'N ',
    southPrefix: 'S ',
    noSeasonsGlobal: 'No Seasons · 12h Day Everywhere',
    distPerihelion: (yi) => `Sun distance ${yi}00M km (near Jan Perihelion 147.1M km): Northern Winter is actually CLOSER to the Sun — busting the distance myth!`,
    distAphelion: (yi) => `Sun distance ${yi}00M km (near Jul Aphelion 152.1M km): Northern Summer is FARTHER from the Sun — tilt angle & daylight drive heat!`,
    distMid: (yi) => `Sun distance ${yi}00M km (varies slightly 147.1–152.1M km; not the cause of seasons).`,
    tiltNoteZero: 'Axial tilt straightened to 0°! Sunlight hits the Equator year-round — 12h day/night everywhere and seasons vanish.',
    tiltNoteReal: 'Real Earth tilt (23.5°): Subsolar point travels between 23.5°N & 23.5°S, with Polar Circles at 66.5° creating seasons and polar day/night.',
    tiltNoteExtreme: (t) => `Extreme ${t}° tilt! Tropics expand to ±${t}° and Polar Circles drop to ${(90 - t).toFixed(1)}°, causing wild seasonal swings!`,
    tiltNoteCustom: (t) => `Custom ${t}° tilt: Subsolar range ±${t}°, Polar Circles at ${(90 - t).toFixed(1)}°.`,
    perihelionLabel: 'Perihelion Jan (147M km)',
    aphelionLabel: 'Aphelion Jul (152M km)',
    polarisLabel: 'Polaris (North Star)',
    steps: [
      {
        title: 'Welcome to the 3D Earth Dispatcher!',
        what: 'This full-screen 3D orbital observatory puts the glowing Sun near the focus while Earth orbits counterclockwise with its golden 23.5° axis always pointing parallel toward Polaris.',
        play: 'Drag to orbit the camera, scroll to zoom, or tap the 4 view presets below to inspect the four glowing solar term markers.',
      },
      {
        title: 'Summer Solstice (Jun 21): North leans in, Polar Day in the Arctic!',
        what: 'The Northern Hemisphere leans toward the Sun, placing the red subsolar point on the Tropic of Cancer (23.5°N). Beijing gets a 73.6° noon Sun and ~14.8h daylight, while Sydney in the South is in winter!',
        play: 'Check the concentrated beam in the Sunlight Energy window, and try switching between Longyearbyen (85°N) and Sydney (34°S) to compare opposite seasons.',
      },
      {
        title: 'Winter Solstice (Dec 21): Oblique rays — yet CLOSER to the Sun!',
        what: 'Half an orbit later, the axis still points the same way, so the South leans in and sunlight strikes the Tropic of Capricorn (23.5°S). Beijing gets oblique rays and 9.2h daylight — even though Earth is closer (~147.2M km) than in June!',
        play: 'This busts the classic myth that summer happens because Earth is closer. Axial tilt controls both sun angle and day length!',
      },
      {
        title: 'What if we straighten the axial tilt to 0°?',
        what: 'At 0° tilt, the axis stands upright perpendicular to the orbit: the subsolar point stays locked on the Equator, tropics and polar circles vanish, every city gets 12h daylight all year, and seasons disappear!',
        play: 'After the demo, drag the Axial Tilt slider from 0° to 45° to watch the Tropics and Polar Circles dynamically expand and shrink.',
      },
      {
        title: 'The Earth Console Is Yours!',
        what: 'We restored Earth to its real 23.5° tilt. You now have the full picture of seasons, daylight duration, polar day/night, and the perihelion myth.',
        play: 'Try North Pole view to inspect 24h polar day, test an extreme 45° tilt, and click "+ Record" to save North vs. South comparisons in your logbook!',
      },
    ],
  },
};

// State
const state = {
  lang: (() => { try { return localStorage.getItem('kidslab.lang') === 'en' ? 'en' : 'zh'; } catch { return 'zh'; } })(),
  theme: (() => { try { return localStorage.getItem('kidslab.theme') === 'light' ? 'light' : 'dark'; } catch { return 'dark'; } })(),
  dayOfYear: 172, // Summer Solstice default — vivid tilt & polar day
  axialTiltDeg: DEFAULT_TILT_DEG,
  cityId: 'beijing',
  viewPreset: 'orbit',
  orbitPlaying: false,
  spinPlaying: true,
  spinAngle: 0.7,
  showRings: true,
  showRays: true,
  soundEnabled: false,
  logs: [],
  drawerOpen: false,
  demoActive: false,
  demoStep: 0,
  demoAuto: true,
  demoSnapshot: null,
};

// DOM references
const dom = {
  stage: document.getElementById('earthScene'),
  nogl: document.getElementById('nogl'),
  demoBtn: document.getElementById('demoBtn'),
  soundBtn: document.getElementById('soundBtn'),
  themeBtn: document.getElementById('themeBtn'),
  langBtn: document.getElementById('langBtn'),
  panelToggleBtn: document.getElementById('panelToggleBtn'),
  controlPanel: document.getElementById('controlPanel'),
  hudDate: document.getElementById('hudDate'),
  hudSubsolar: document.getElementById('hudSubsolar'),
  hudTilt: document.getElementById('hudTilt'),
  hudSeasons: document.getElementById('hudSeasons'),
  hudDistance: document.getElementById('hudDistance'),
  beamWindowTitle: document.getElementById('beamWindowTitle'),
  citySeasonBadge: document.getElementById('citySeasonBadge'),
  beamCanvas: document.getElementById('beamCanvas'),
  statAltitude: document.getElementById('statAltitude'),
  statDaylight: document.getElementById('statDaylight'),
  statEnergy: document.getElementById('statEnergy'),
  hemisphereContrast: document.getElementById('hemisphereContrast'),
  daySlider: document.getElementById('daySlider'),
  dayOut: document.getElementById('dayOut'),
  orbitPlayBtn: document.getElementById('orbitPlayBtn'),
  spinPlayBtn: document.getElementById('spinPlayBtn'),
  distanceNote: document.getElementById('distanceNote'),
  tiltSlider: document.getElementById('tiltSlider'),
  tiltOut: document.getElementById('tiltOut'),
  tiltNote: document.getElementById('tiltNote'),
  ringsToggle: document.getElementById('ringsToggle'),
  raysToggle: document.getElementById('raysToggle'),
  recordLogBtn: document.getElementById('recordLogBtn'),
  clearLogsBtn: document.getElementById('clearLogsBtn'),
  logList: document.getElementById('logList'),
  logEmpty: document.getElementById('logEmpty'),
  demoCard: document.getElementById('demoCard'),
  demoBadge: document.getElementById('demoBadge'),
  demoDots: document.getElementById('demoDots'),
  demoCloseBtn: document.getElementById('demoCloseBtn'),
  demoTitle: document.getElementById('demoTitle'),
  demoWhat: document.getElementById('demoWhat'),
  demoPlay: document.getElementById('demoPlay'),
  demoPrevBtn: document.getElementById('demoPrevBtn'),
  demoNextBtn: document.getElementById('demoNextBtn'),
  demoHint: document.getElementById('demoHint'),
};

const viewButtons = Array.from(document.querySelectorAll('.view-pill'));
const cityButtons = Array.from(document.querySelectorAll('.city-btn'));
const termButtons = Array.from(document.querySelectorAll('.term-btn'));
const tiltPresetButtons = Array.from(document.querySelectorAll('.preset-btn'));

// Audio (muted by default)
let audioCtx = null;
function playTone(freq = 520, duration = 0.11, type = 'sine', gainVal = 0.04) {
  if (!state.soundEnabled) return;
  try {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    if (!audioCtx) audioCtx = new AudioCtor();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0008, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch { /* ignore */ }
}

// LocalStorage logs
function loadLogs() {
  try {
    state.logs = deserializeLogs(localStorage.getItem(LOG_STORAGE_KEY) || '');
  } catch {
    state.logs = [];
  }
}

function saveLogs() {
  try {
    localStorage.setItem(LOG_STORAGE_KEY, serializeLogs(state.logs));
  } catch { /* ignore */ }
}

function t() {
  return I18N[state.lang] || I18N.zh;
}

// ---------------------------------------------------------------------------
// Procedural Textures for 3D Earth, Night City Lights, Sun & Billboard Plaques
// ---------------------------------------------------------------------------
function createEarthTextures() {
  const w = 1024;
  const h = 512;

  // 1. Day albedo canvas
  const dayCanvas = document.createElement('canvas');
  dayCanvas.width = w;
  dayCanvas.height = h;
  const ctx = dayCanvas.getContext('2d');

  // Deep ocean gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, h);
  oceanGrad.addColorStop(0, '#133a6b');
  oceanGrad.addColorStop(0.25, '#0e4c8a');
  oceanGrad.addColorStop(0.5, '#0c5c9e');
  oceanGrad.addColorStop(0.75, '#0e4c8a');
  oceanGrad.addColorStop(1, '#153963');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle ocean bathymetry bands
  ctx.fillStyle = 'rgba(72, 168, 232, 0.14)';
  for (let i = 0; i < 18; i += 1) {
    ctx.beginPath();
    ctx.ellipse((i * 73) % w, 90 + ((i * 59) % 330), 70 + (i % 4) * 30, 26 + (i % 3) * 14, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Helper: map (lon -180..180, lat -90..90) -> canvas (x, y)
  const pt = (lon, lat) => [((lon + 180) / 360) * w, ((90 - lat) / 180) * h];
  const drawContinent = (coords, fill, stroke = 'rgba(220, 240, 200, 0.22)') => {
    ctx.beginPath();
    coords.forEach(([lon, lat], idx) => {
      const [x, y] = pt(lon, lat);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  };

  // North America
  drawContinent([
    [-165, 65], [-140, 70], [-110, 72], [-82, 68], [-60, 52], [-66, 44], [-80, 26],
    [-88, 21], [-97, 19], [-105, 21], [-116, 32], [-125, 48], [-142, 60],
  ], '#3f8f4e');
  // Greenland
  drawContinent([[-52, 60], [-42, 65], [-20, 78], [-45, 83], [-68, 76]], '#dbeaf7');
  // South America
  drawContinent([
    [-80, 10], [-62, 11], [-48, 0], [-35, -6], [-40, -22], [-58, -38],
    [-68, -54], [-74, -46], [-71, -18], [-81, -4],
  ], '#368a4b');
  // Europe
  drawContinent([
    [-10, 36], [4, 43], [16, 41], [28, 42], [44, 50], [60, 66], [30, 70],
    [10, 64], [0, 51], [-9, 43],
  ], '#4d9654');
  // Africa
  drawContinent([
    [-16, 15], [-6, 35], [10, 37], [32, 31], [43, 12], [51, 11], [40, -10],
    [32, -26], [20, -35], [12, -16], [9, 4], [-8, 5],
  ], '#8ea652');
  // Sahara desert warm patch
  drawContinent([[-14, 24], [8, 30], [31, 28], [32, 16], [10, 14], [-13, 17]], '#c9ab6b', 'transparent');
  // Asia
  drawContinent([
    [30, 42], [44, 50], [60, 68], [105, 74], [150, 68], [170, 65], [145, 52],
    [130, 42], [121, 31], [110, 20], [102, 12], [95, 22], [80, 8], [68, 24],
    [55, 25], [38, 32],
  ], '#478f51');
  // Arabian & Central Asian arid highlands
  drawContinent([[36, 30], [56, 23], [52, 15], [40, 18]], '#c7a96c', 'transparent');
  drawContinent([[62, 42], [95, 44], [102, 34], [75, 32]], '#9f9b63', 'transparent');
  // Japan & SE Asia islands
  drawContinent([[130, 31], [141, 38], [145, 44], [139, 42], [132, 34]], '#55a05d');
  drawContinent([[100, 4], [118, 4], [124, -8], [105, -7]], '#3b9454');
  // Australia
  drawContinent([
    [114, -22], [130, -12], [142, -12], [153, -27], [148, -38], [135, -35], [115, -34],
  ], '#be854a');
  // Antarctica
  drawContinent([
    [-180, -72], [-120, -74], [-60, -66], [0, -70], [60, -68], [120, -67], [180, -72], [180, -90], [-180, -90],
  ], '#e8f3ff');
  // Arctic sea ice cap
  ctx.fillStyle = 'rgba(232, 245, 255, 0.85)';
  ctx.fillRect(0, 0, w, 24);

  // Wispy procedural cloud swirls
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  for (let i = 0; i < 42; i += 1) {
    const cx = (i * 97 + 40) % w;
    const cy = 65 + ((i * 53) % (h - 130));
    ctx.beginPath();
    ctx.ellipse(cx, cy, 38 + (i % 5) * 16, 7 + (i % 3) * 4, ((i % 7) - 3) * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Night city lights canvas
  const nightCanvas = document.createElement('canvas');
  nightCanvas.width = 512;
  nightCanvas.height = 256;
  const nctx = nightCanvas.getContext('2d');
  nctx.fillStyle = '#000000';
  nctx.fillRect(0, 0, 512, 256);

  const cityHubs = [
    [116.4, 39.9, 14], [121.4, 31.2, 13], [113.2, 23.1, 11], [139.7, 35.7, 13], // East Asia
    [77.2, 28.6, 12], [72.8, 19.0, 10], [103.8, 1.3, 8], // South/SE Asia
    [2.3, 48.8, 12], [13.4, 52.5, 11], [-0.1, 51.5, 11], [12.5, 41.9, 9], [37.6, 55.7, 10], // Europe
    [31.2, 30.0, 9], [28.0, -26.2, 7], // Africa
    [-74.0, 40.7, 13], [-87.6, 41.8, 10], [-118.2, 34.0, 11], [-99.1, 19.4, 9], // N America
    [-46.6, -23.5, 9], [-58.4, -34.6, 8], // S America
    [151.2, -33.9, 8], [144.9, -37.8, 7], // Australia
  ];
  cityHubs.forEach(([lon, lat, r]) => {
    const cx = ((lon + 180) / 360) * 512;
    const cy = ((90 - lat) / 180) * 256;
    const g = nctx.createRadialGradient(cx, cy, 0.5, cx, cy, r);
    g.addColorStop(0, 'rgba(255, 224, 130, 0.95)');
    g.addColorStop(0.45, 'rgba(255, 168, 60, 0.45)');
    g.addColorStop(1, 'rgba(255, 140, 30, 0)');
    nctx.fillStyle = g;
    nctx.beginPath();
    nctx.arc(cx, cy, r, 0, Math.PI * 2);
    nctx.fill();
  });

  const dayTex = new THREE.CanvasTexture(dayCanvas);
  dayTex.colorSpace = THREE.SRGBColorSpace;
  dayTex.wrapS = THREE.RepeatWrapping;

  const nightTex = new THREE.CanvasTexture(nightCanvas);
  nightTex.colorSpace = THREE.SRGBColorSpace;
  nightTex.wrapS = THREE.RepeatWrapping;

  return { dayTex, nightTex };
}

function createSunTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#ffae2b');
  grad.addColorStop(0.5, '#ffdc6b');
  grad.addColorStop(1, '#ff9d1c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 160; i += 1) {
    const x = (i * 67) % 512;
    const y = (i * 43) % 256;
    const r = 6 + (i % 14);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 252, 210, 0.45)' : 'rgba(255, 120, 15, 0.35)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGlowTexture(innerColor, midColor) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.32, midColor);
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLabelSprite(text, borderColor = '#f6b93b', bgColor = 'rgba(10, 19, 40, 0.88)') {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 76;
  const ctx = c.getContext('2d');

  ctx.clearRect(0, 0, c.width, c.height);
  ctx.fillStyle = bgColor;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 4;
  const r = 24;
  ctx.beginPath();
  ctx.moveTo(r + 8, 8);
  ctx.lineTo(c.width - r - 8, 8);
  ctx.quadraticCurveTo(c.width - 8, 8, c.width - 8, r + 8);
  ctx.lineTo(c.width - 8, c.height - r - 8);
  ctx.quadraticCurveTo(c.width - 8, c.height - 8, c.width - r - 8, c.height - 8);
  ctx.lineTo(r + 8, c.height - 8);
  ctx.quadraticCurveTo(8, c.height - 8, 8, c.height - r - 8);
  ctx.lineTo(8, r + 8);
  ctx.quadraticCurveTo(8, 8, r + 8, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f5f9ff';
  ctx.font = 'bold 26px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, c.width / 2, c.height / 2 + 1);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(3.4, 0.82, 1);
  return sprite;
}

function updateLabelSprite(sprite, text, borderColor = '#f6b93b') {
  if (!sprite || !sprite.material || !sprite.material.map) return;
  const oldTex = sprite.material.map;
  const fresh = createLabelSprite(text, borderColor);
  sprite.material.map = fresh.material.map;
  sprite.material.needsUpdate = true;
  oldTex.dispose();
  fresh.material.dispose();
}

// ---------------------------------------------------------------------------
// 3D Scene Setup
// ---------------------------------------------------------------------------
let renderer = null;
let scene = null;
let camera = null;
let controls = null;
let isSoftwareGL = false;
let sceneReady = false;

let sunMesh = null;
let earthOrbitGroup = null;
let earthTiltGroup = null;
let earthSpinGroup = null;
let earthShaderMat = null;
let ringsGroup = null;
let tropicNorthRing = null;
let tropicSouthRing = null;
let arcticRing = null;
let antarcticRing = null;
let subsolarGroup = null;
let cityMarkerGroup = null;
let raysGroup = null;
let termPlaquesGroup = null;
let polarisSprite = null;
const termSprites = {};
let perihelionSprite = null;
let aphelionSprite = null;

// Camera smooth lerp state
const camTargetPos = new THREE.Vector3(0, 14.5, 25);
const camTargetLook = new THREE.Vector3(0, 0, 0);
let camLerping = false;
let needsRender = true;

function latLonToVec3(latDeg, lonDeg, radius) {
  const phi = (90 - latDeg) * (Math.PI / 180);
  const theta = (lonDeg + 180) * (Math.PI / 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const y = radius * Math.cos(phi);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  return new THREE.Vector3(x, y, z);
}

function createLatRing(color, opacity = 0.85, tube = 0.022) {
  const geo = new THREE.TorusGeometry(1, tube, 10, 84);
  geo.rotateX(Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
  });
  return new THREE.Mesh(geo, mat);
}

function positionLatRing(ringMesh, latDeg, radius = EARTH_R * 1.018) {
  const absLat = Math.abs(latDeg);
  if (absLat >= 89.2 || absLat <= 0.4) {
    ringMesh.visible = false;
    return;
  }
  ringMesh.visible = true;
  const rad = (latDeg * Math.PI) / 180;
  const r = Math.cos(rad) * radius;
  const y = Math.sin(rad) * radius;
  ringMesh.position.set(0, y, 0);
  ringMesh.scale.set(r, 1, r);
}

function initThreeScene() {
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch {
    dom.nogl.hidden = false;
    return;
  }

  const gl = renderer.getContext();
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const rendererName = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
  isSoftwareGL = /swiftshader|llvmpipe|software|mesa/i.test(rendererName);

  renderer.setPixelRatio(isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = false;
  dom.stage.appendChild(renderer.domElement);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(state.theme === 'light' ? 0x16294a : 0x050a16);

  camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 260);
  camera.position.set(0, 14.5, 25);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = false;
  controls.minDistance = 4.2;
  controls.maxDistance = 54;
  controls.addEventListener('start', () => {
    camLerping = false;
    if (state.demoActive) {
      handoverDemoFromUser();
    }
  });
  controls.addEventListener('change', () => {
    needsRender = true;
  });

  // Starfield
  const starCount = isSoftwareGL ? 900 : 1800;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  const palette = [
    new THREE.Color(0xdbeafe),
    new THREE.Color(0xfef3c7),
    new THREE.Color(0xbfdbfe),
    new THREE.Color(0xffffff),
    new THREE.Color(0xc7d2fe),
  ];
  for (let i = 0; i < starCount; i += 1) {
    const r = 68 + Math.random() * 85;
    const u = Math.random() * 2 - 1;
    const th = Math.random() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    starPos[i * 3] = r * s * Math.cos(th);
    starPos[i * 3 + 1] = r * u;
    starPos[i * 3 + 2] = r * s * Math.sin(th);
    const col = palette[i % palette.length];
    starCol[i * 3] = col.r;
    starCol[i * 3 + 1] = col.g;
    starCol[i * 3 + 2] = col.b;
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

  // Sun at focus (SUN_OFFSET_X, 0, 0)
  const sunGroup = new THREE.Group();
  sunGroup.position.set(SUN_OFFSET_X, 0, 0);
  scene.add(sunGroup);

  const sunGeo = new THREE.SphereGeometry(2.05, 36, 28);
  const sunMat = new THREE.MeshBasicMaterial({ map: createSunTexture() });
  sunMesh = new THREE.Mesh(sunGeo, sunMat);
  sunGroup.add(sunMesh);

  const innerCorona = new THREE.Sprite(new THREE.SpriteMaterial({
    map: createGlowTexture('rgba(255, 245, 190, 0.95)', 'rgba(255, 175, 45, 0.45)'),
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  }));
  innerCorona.scale.set(7.8, 7.8, 1);
  sunGroup.add(innerCorona);

  const outerCorona = new THREE.Sprite(new THREE.SpriteMaterial({
    map: createGlowTexture('rgba(255, 190, 70, 0.35)', 'rgba(255, 120, 20, 0.14)'),
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  }));
  outerCorona.scale.set(13.5, 13.5, 1);
  sunGroup.add(outerCorona);

  // Subtle ambient + Sun point light for non-shader accessories
  scene.add(new THREE.AmbientLight(0x88a8dc, 0.65));
  const sunLight = new THREE.PointLight(0xfff1cc, 2.2, 120);
  sunLight.position.set(SUN_OFFSET_X, 0, 0);
  scene.add(sunLight);

  // 3D Elliptical Orbit Ring
  const orbitPts = [];
  const segs = 128;
  for (let i = 0; i < segs; i += 1) {
    const a = (i / segs) * Math.PI * 2;
    orbitPts.push(new THREE.Vector3(Math.sin(a) * ORBIT_A, 0, Math.cos(a) * ORBIT_B));
  }
  const orbitGeo = new THREE.BufferGeometry().setFromPoints(orbitPts);
  const orbitMat = new THREE.LineBasicMaterial({ color: 0x5da9ff, transparent: true, opacity: 0.62 });
  scene.add(new THREE.LineLoop(orbitGeo, orbitMat));

  // Faint ecliptic cross axes
  const axisCrossPts = [
    new THREE.Vector3(-ORBIT_A, 0, 0), new THREE.Vector3(ORBIT_A, 0, 0),
    new THREE.Vector3(0, 0, -ORBIT_B), new THREE.Vector3(0, 0, ORBIT_B),
  ];
  const crossGeo = new THREE.BufferGeometry().setFromPoints(axisCrossPts);
  const crossMat = new THREE.LineBasicMaterial({ color: 0x3a649e, transparent: true, opacity: 0.3 });
  scene.add(new THREE.LineSegments(crossGeo, crossMat));

  // Four Solar Term Beacons & Plaques
  termPlaquesGroup = new THREE.Group();
  scene.add(termPlaquesGroup);

  const termColors = {
    vernal: '#5eead4',
    summer: '#fbbf24',
    autumn: '#fb923c',
    winter: '#60a5fa',
  };
  SOLAR_TERMS.forEach((term) => {
    const rad = (term.longitudeDeg * Math.PI) / 180;
    const x = Math.sin(rad) * ORBIT_A;
    const z = Math.cos(rad) * ORBIT_B;

    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 16, 12),
      new THREE.MeshBasicMaterial({ color: termColors[term.id] }),
    );
    beacon.position.set(x, 0, z);
    termPlaquesGroup.add(beacon);

    const sprite = createLabelSprite(
      `${term.zh} ${term.month}/${term.date}`,
      termColors[term.id],
    );
    sprite.position.set(x * 1.15, 1.45, z * 1.15);
    termPlaquesGroup.add(sprite);
    termSprites[term.id] = sprite;
  });

  // Perihelion & Aphelion Myth-buster orbital tags
  perihelionSprite = createLabelSprite(t().perihelionLabel, '#ff6b6b');
  perihelionSprite.scale.set(3.8, 0.84, 1);
  perihelionSprite.position.set(-ORBIT_A - 1.5, -1.55, 2.5);
  termPlaquesGroup.add(perihelionSprite);

  aphelionSprite = createLabelSprite(t().aphelionLabel, '#38bdf8');
  aphelionSprite.scale.set(3.8, 0.84, 1);
  aphelionSprite.position.set(ORBIT_A + 1.5, -1.55, -2.5);
  termPlaquesGroup.add(aphelionSprite);

  // Earth Orbit Group
  earthOrbitGroup = new THREE.Group();
  scene.add(earthOrbitGroup);

  // Earth Tilt Group (rotates around Z so North Pole tilts toward -X, parallel in space!)
  earthTiltGroup = new THREE.Group();
  earthOrbitGroup.add(earthTiltGroup);

  // Golden Axial Pole Shaft + Polaris pointer
  const axisMat = new THREE.MeshStandardMaterial({
    color: 0xf6c343,
    emissive: 0x8a5b08,
    emissiveIntensity: 0.55,
    metalness: 0.45,
    roughness: 0.25,
  });
  const axisRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, EARTH_R * 3.15, 16),
    axisMat,
  );
  earthTiltGroup.add(axisRod);

  const northCone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.44, 16), axisMat);
  northCone.position.set(0, EARTH_R * 1.65, 0);
  earthTiltGroup.add(northCone);

  const southCap = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), axisMat);
  southCap.position.set(0, -EARTH_R * 1.57, 0);
  earthTiltGroup.add(southCap);

  polarisSprite = createLabelSprite(t().polarisLabel, '#fde047');
  polarisSprite.scale.set(2.3, 0.54, 1);
  polarisSprite.position.set(0, EARTH_R * 2.25, 0);
  earthTiltGroup.add(polarisSprite);

  // Earth Spin Group & Custom Day/Night Terminator Shader Sphere
  earthSpinGroup = new THREE.Group();
  earthTiltGroup.add(earthSpinGroup);

  const { dayTex, nightTex } = createEarthTextures();
  earthShaderMat = new THREE.ShaderMaterial({
    uniforms: {
      uDayTex: { value: dayTex },
      uNightTex: { value: nightTex },
      uSunDir: { value: new THREE.Vector3(-1, 0, 0) },
      uSubsolarLat: { value: 23.5 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vLocalNormal;
      void main() {
        vUv = uv;
        vLocalNormal = normalize(normal);
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPosition.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform sampler2D uDayTex;
      uniform sampler2D uNightTex;
      uniform vec3 uSunDir;
      uniform float uSubsolarLat;
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vLocalNormal;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(uSunDir);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndotl = dot(N, L);

        vec3 dayColor = texture2D(uDayTex, vUv).rgb;
        vec3 nightLights = texture2D(uNightTex, vUv).rgb;

        // Subtle seasonal snow expansion on winter hemisphere
        float latDeg = asin(clamp(vLocalNormal.y, -1.0, 1.0)) * 57.29578;
        float northWinterSnow = smoothstep(56.0, 74.0, latDeg) * clamp(-uSubsolarLat / 23.5, 0.0, 1.0);
        float southWinterSnow = smoothstep(56.0, 74.0, -latDeg) * clamp(uSubsolarLat / 23.5, 0.0, 1.0);
        float snowMix = clamp((northWinterSnow + southWinterSnow) * 0.45, 0.0, 0.55);
        dayColor = mix(dayColor, vec3(0.90, 0.95, 1.0), snowMix);

        // Crisp day/night terminator with soft twilight amber band
        float dayFactor = smoothstep(-0.08, 0.14, ndotl);
        float diffuse = clamp(ndotl * 0.92 + 0.2, 0.0, 1.15);
        vec3 litDay = dayColor * diffuse;

        // Dark night hemisphere with warm glowing city lights
        vec3 darkSide = dayColor * 0.10 + vec3(0.015, 0.03, 0.07) + nightLights * 1.35;

        // Subtle twilight glow right on terminator
        float twilight = exp(-pow((ndotl + 0.01) * 9.0, 2.0));
        vec3 color = mix(darkSide, litDay, dayFactor) + vec3(0.45, 0.22, 0.08) * twilight * 0.35;

        // Atmospheric Fresnel rim
        float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
        vec3 atmoColor = mix(vec3(0.18, 0.45, 0.95), vec3(0.38, 0.78, 1.0), dayFactor);
        color += atmoColor * rim * (0.28 + 0.45 * dayFactor);

        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });

  const earthMesh = new THREE.Mesh(new THREE.SphereGeometry(EARTH_R, 48, 36), earthShaderMat);
  earthSpinGroup.add(earthMesh);

  // Selected City Beacon on Earth's surface
  cityMarkerGroup = new THREE.Group();
  const cityPin = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 12),
    new THREE.MeshBasicMaterial({ color: 0x34d399 }),
  );
  const cityHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.19, 0.028, 10, 28),
    new THREE.MeshBasicMaterial({ color: 0x6ee7b7 }),
  );
  cityMarkerGroup.add(cityPin, cityHalo);
  earthSpinGroup.add(cityMarkerGroup);

  // Latitude Overlay Rings (child of earthTiltGroup)
  ringsGroup = new THREE.Group();
  earthTiltGroup.add(ringsGroup);

  const equatorRing = createLatRing(0xffffff, 0.82, 0.024);
  equatorRing.scale.set(EARTH_R * 1.018, 1, EARTH_R * 1.018);
  ringsGroup.add(equatorRing);

  tropicNorthRing = createLatRing(0xfbbf24, 0.88, 0.022);
  tropicSouthRing = createLatRing(0xfbbf24, 0.88, 0.022);
  arcticRing = createLatRing(0x38bdf8, 0.85, 0.02);
  antarcticRing = createLatRing(0x38bdf8, 0.85, 0.02);
  ringsGroup.add(tropicNorthRing, tropicSouthRing, arcticRing, antarcticRing);

  // Subsolar Point Red Beacon (child of earthOrbitGroup)
  subsolarGroup = new THREE.Group();
  const subCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xff3b3b }),
  );
  const subHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.032, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0xff8080 }),
  );
  subsolarGroup.add(subCore, subHalo);
  earthOrbitGroup.add(subsolarGroup);

  // Parallel Sunlight Ray Bundle (child of earthOrbitGroup, rotated toward Sun)
  raysGroup = new THREE.Group();
  const rayMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.58,
  });
  const rayOffsets = [-1.7, -1.1, -0.55, 0, 0.55, 1.1, 1.7];
  rayOffsets.forEach((yOff) => {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 4.6, 8), rayMat);
    shaft.rotation.z = Math.PI / 2;
    shaft.position.set(EARTH_R + 2.75, yOff, 0);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.28, 10), rayMat);
    tip.rotation.z = Math.PI / 2;
    tip.position.set(EARTH_R + 0.48, yOff, 0);
    raysGroup.add(shaft, tip);
  });
  earthOrbitGroup.add(raysGroup);

  sceneReady = true;
}

// ---------------------------------------------------------------------------
// 3D Geometry Sync & Camera Presets
// ---------------------------------------------------------------------------
function getEarthPosition(solarLongitudeDeg) {
  const rad = (solarLongitudeDeg * Math.PI) / 180;
  return new THREE.Vector3(Math.sin(rad) * ORBIT_A, 0, Math.cos(rad) * ORBIT_B);
}

function syncThreeScene(snapshot) {
  if (!sceneReady) return;

  const earthPos = getEarthPosition(snapshot.solarLongitudeDeg);
  earthOrbitGroup.position.copy(earthPos);

  // Tilt Earth axis toward -X in inertial space (always parallel to Polaris!)
  const tiltRad = (snapshot.axialTiltDeg * Math.PI) / 180;
  earthTiltGroup.rotation.z = tiltRad;

  // Spin Earth around its tilted axis
  earthSpinGroup.rotation.y = state.spinAngle;

  // Direction from Earth to Sun
  const sunPos = new THREE.Vector3(SUN_OFFSET_X, 0, 0);
  const toSun = sunPos.clone().sub(earthPos).normalize();
  earthShaderMat.uniforms.uSunDir.value.copy(toSun);
  earthShaderMat.uniforms.uSubsolarLat.value = snapshot.subsolarLatDeg;

  // Update Latitude Rings dynamically with axialTiltDeg
  ringsGroup.visible = state.showRings;
  positionLatRing(tropicNorthRing, snapshot.tropicLatDeg);
  positionLatRing(tropicSouthRing, -snapshot.tropicLatDeg);
  if (snapshot.axialTiltDeg < 1) {
    arcticRing.visible = false;
    antarcticRing.visible = false;
  } else {
    positionLatRing(arcticRing, snapshot.polarCircleLatDeg);
    positionLatRing(antarcticRing, -snapshot.polarCircleLatDeg);
  }

  // Update Subsolar Red Beacon on the sunlit face along Earth->Sun vector
  subsolarGroup.visible = state.showRings;
  subsolarGroup.position.copy(toSun).multiplyScalar(EARTH_R * 1.03);
  subsolarGroup.lookAt(sunPos);

  // Update Selected City Beacon on Earth's surface
  const cityPos = latLonToVec3(snapshot.city.latDeg, snapshot.city.lonDeg, EARTH_R * 1.028);
  cityMarkerGroup.position.copy(cityPos);
  cityMarkerGroup.lookAt(cityPos.clone().multiplyScalar(2));

  // Orient Parallel Sunlight Ray Bundle along +X -> Earth->Sun direction
  raysGroup.visible = state.showRays;
  termPlaquesGroup.visible = state.showRays && state.viewPreset === 'orbit';
  const angleY = Math.atan2(-toSun.z, toSun.x);
  raysGroup.rotation.set(0, angleY, 0);

  needsRender = true;
}

function setCameraPreset(preset, instant = false) {
  state.viewPreset = preset;
  viewButtons.forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.view === preset);
  });

  if (!sceneReady) return;
  const snap = computeSnapshot(state.dayOfYear, state.axialTiltDeg, state.cityId);
  const earthPos = getEarthPosition(snap.solarLongitudeDeg);
  const sunPos = new THREE.Vector3(SUN_OFFSET_X, 0, 0);
  const toSun = sunPos.clone().sub(earthPos).normalize();
  const tiltRad = (snap.axialTiltDeg * Math.PI) / 180;
  const northDir = new THREE.Vector3(-Math.sin(tiltRad), Math.cos(tiltRad), 0).normalize();

  if (preset === 'orbit') {
    camTargetLook.set(1.8, 0, 0);
    camTargetPos.set(2.2, 16.5, 27.5);
  } else if (preset === 'earth') {
    // Frame Earth with generous breathing room showing sunlit face, golden axis, Polaris, red subsolar point & rays
    const side = new THREE.Vector3(toSun.z, 0, -toSun.x).normalize();
    camTargetLook.copy(earthPos).addScaledVector(toSun, 0.45).add(new THREE.Vector3(0, 0.15, 0));
    camTargetPos.copy(earthPos)
      .addScaledVector(toSun, 5.4)
      .addScaledVector(side, 8.6)
      .add(new THREE.Vector3(0, 3.1, 0));
  } else if (preset === 'pole') {
    // Look down along North Pole axis to inspect Arctic Circle polar day/night
    camTargetLook.copy(earthPos);
    camTargetPos.copy(earthPos)
      .addScaledVector(northDir, 10.2)
      .addScaledVector(toSun, 1.8);
  } else if (preset === 'sun') {
    // Sun's-eye view straight at the sunlit face of Earth
    camTargetLook.copy(earthPos);
    camTargetPos.copy(earthPos)
      .addScaledVector(toSun, 10.0)
      .add(new THREE.Vector3(0, 1.0, 0));
  }

  if (termPlaquesGroup) termPlaquesGroup.visible = state.showRays && preset === 'orbit';
  if (instant) {
    camera.position.copy(camTargetPos);
    controls.target.copy(camTargetLook);
    controls.update();
    camLerping = false;
  } else {
    camLerping = true;
  }
  needsRender = true;
}

// ---------------------------------------------------------------------------
// 2D Direct vs Oblique Sunlight Energy Canvas
// ---------------------------------------------------------------------------
function drawBeamCanvas(snapshot) {
  const canvas = dom.beamCanvas;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const isLight = state.theme === 'light';

  ctx.clearRect(0, 0, W, H);

  // Sky background
  const skyGrad = ctx.createLinearGradient(0, 0, 0, H - 22);
  if (snapshot.noonAltitudeDeg <= 0) {
    skyGrad.addColorStop(0, '#050b1c');
    skyGrad.addColorStop(1, '#101d38');
  } else if (isLight) {
    skyGrad.addColorStop(0, '#1e4e8c');
    skyGrad.addColorStop(1, '#6eb4e6');
  } else {
    skyGrad.addColorStop(0, '#091834');
    skyGrad.addColorStop(1, '#183766');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, W, H);

  // Ground strip
  const groundY = H - 22;
  ctx.fillStyle = isLight ? '#2c5a3f' : '#1b3830';
  ctx.fillRect(0, groundY, W, 22);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(W, groundY);
  ctx.stroke();

  const cx = W * 0.5;
  const altDeg = snapshot.noonAltitudeDeg;

  if (altDeg <= 0.1) {
    // Polar night: draw stars and message
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (let i = 0; i < 16; i += 1) {
      ctx.fillRect(16 + ((i * 39) % (W - 32)), 10 + ((i * 23) % 52), 2, 2);
    }
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 12px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(t().beamNight, cx, groundY * 0.55);
    return;
  }

  // Incoming beam of fixed cross-section width hitting ground at angle altDeg
  const rad = (altDeg * Math.PI) / 180;
  const beamWidth = 36; // perpendicular width of incoming sunbeam
  const sinA = Math.max(0.18, Math.sin(rad));
  const patchW = Math.min(W - 26, beamWidth / sinA);
  const dx = -Math.cos(rad);
  const dy = -Math.sin(rad);
  const rayLen = 135;

  const leftGroundX = cx - patchW / 2;
  const rightGroundX = cx + patchW / 2;

  // Translucent golden beam polygon
  const beamGrad = ctx.createLinearGradient(cx + dx * 80, groundY + dy * 80, cx, groundY);
  beamGrad.addColorStop(0, 'rgba(253, 224, 71, 0.58)');
  beamGrad.addColorStop(1, `rgba(251, 146, 60, ${(0.25 + snapshot.insolationRatio * 0.55).toFixed(2)})`);
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(leftGroundX, groundY);
  ctx.lineTo(rightGroundX, groundY);
  ctx.lineTo(rightGroundX + dx * rayLen, groundY + dy * rayLen);
  ctx.lineTo(leftGroundX + dx * rayLen, groundY + dy * rayLen);
  ctx.closePath();
  ctx.fill();

  // Parallel golden ray lines
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i <= 3; i += 1) {
    const gx = leftGroundX + (patchW * i) / 3;
    ctx.beginPath();
    ctx.moveTo(gx + dx * rayLen, groundY + dy * rayLen);
    ctx.lineTo(gx, groundY);
    ctx.stroke();
  }

  // Heated ground footprint highlight
  const heatColor = snapshot.insolationPct >= 75
    ? '#ff5733'
    : snapshot.insolationPct >= 45
      ? '#f59e0b'
      : '#38bdf8';
  ctx.fillStyle = heatColor;
  ctx.fillRect(leftGroundX, groundY - 3, patchW, 6);

  // Small Sun icon along ray direction
  const sunX = Math.max(18, Math.min(W - 18, cx + dx * 68));
  const sunY = Math.max(16, groundY + dy * 68);
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 8, 0, Math.PI * 2);
  ctx.fill();

  // Angle & spread labels
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11.5px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`α = ${altDeg.toFixed(1)}°`, 8, 17);

  ctx.textAlign = 'right';
  const spreadTxt = snapshot.beamSpreadFactor
    ? `${t().beamSpread} ${snapshot.beamSpreadFactor.toFixed(2)}×`
    : '';
  ctx.fillText(spreadTxt, W - 8, 17);
}

// ---------------------------------------------------------------------------
// UI Rendering & i18n
// ---------------------------------------------------------------------------
function updateStaticI18n() {
  const dict = t();
  document.title = dict.docTitle;
  document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
  dom.langBtn.textContent = state.lang === 'zh' ? 'EN' : '中文';
  dom.themeBtn.textContent = state.theme === 'dark' ? '☀️' : '🌙';
  dom.soundBtn.textContent = state.soundEnabled ? '🔊' : '🔇';
  dom.soundBtn.setAttribute('aria-pressed', String(state.soundEnabled));

  document.querySelectorAll('[data-t]').forEach((el) => {
    const key = el.dataset.t;
    if (key && typeof dict[key] === 'string') {
      el.textContent = dict[key];
    }
  });

  // Update 3D bilingual sprite plaques
  if (sceneReady) {
    SOLAR_TERMS.forEach((term) => {
      const sprite = termSprites[term.id];
      const txt = state.lang === 'zh'
        ? `${term.zh} ${term.month}/${term.date}`
        : `${term.en.split(' ')[0]} ${term.month}/${term.date}`;
      const colors = { vernal: '#5eead4', summer: '#fbbf24', autumn: '#fb923c', winter: '#60a5fa' };
      updateLabelSprite(sprite, txt, colors[term.id]);
    });
    updateLabelSprite(perihelionSprite, dict.perihelionLabel, '#ff6b6b');
    updateLabelSprite(aphelionSprite, dict.aphelionLabel, '#38bdf8');
    updateLabelSprite(polarisSprite, dict.polarisLabel, '#fde047');
    needsRender = true;
  }
}

function renderLogs() {
  const dict = t();
  dom.logList.innerHTML = '';
  dom.logEmpty.hidden = state.logs.length > 0;

  state.logs.forEach((entry) => {
    const city = getCityById(entry.cityId);
    const cityName = state.lang === 'zh' ? city.zh : city.en;
    const dateLabel = state.lang === 'zh' ? entry.dateZh : entry.dateEn;
    const dayStr = entry.polarState === 'polar_day'
      ? dict.polarDay
      : entry.polarState === 'polar_night'
        ? dict.polarNight
        : `${entry.daylightHours.toFixed(1)}h`;
    const seasonStr = dict.seasonNames[entry.citySeason] || entry.citySeason;

    const li = document.createElement('li');
    li.className = 'log-item';
    li.innerHTML = `
      <div class="log-item__top">
        <span>${city.icon} ${cityName} · ${dateLabel}</span>
        <span>${seasonStr}</span>
      </div>
      <div class="log-item__sub">
        ${state.lang === 'zh' ? '倾角' : 'Tilt'} ${entry.tiltDeg}° ·
        ${state.lang === 'zh' ? '太阳高度' : 'Sun'} ${entry.noonAltitudeDeg}° ·
        ${dayStr} · ${entry.insolationPct}%
      </div>
    `;
    dom.logList.appendChild(li);
  });
}

function renderAll() {
  const dict = t();
  const snap = computeSnapshot(state.dayOfYear, state.axialTiltDeg, state.cityId);

  // Sync HUD
  const dateText = state.lang === 'zh' ? snap.dateInfo.zh : snap.dateInfo.en;
  const termSuffix = snap.nearestTerm
    ? ` · ${state.lang === 'zh' ? snap.nearestTerm.zh : snap.nearestTerm.en}`
    : '';
  dom.hudDate.textContent = `${dateText}${termSuffix}`;
  dom.hudSubsolar.textContent = formatSubsolarLat(snap.subsolarLatDeg, state.lang);
  dom.hudTilt.textContent = `${snap.axialTiltDeg.toFixed(1)}°`;

  if (snap.axialTiltDeg < 1) {
    dom.hudSeasons.textContent = dict.noSeasonsGlobal;
    dom.hemisphereContrast.textContent = dict.seasonShort.none;
  } else {
    const nStr = `${dict.northPrefix}${dict.seasonShort[snap.northSeason]}`;
    const sStr = `${dict.southPrefix}${dict.seasonShort[snap.southSeason]}`;
    dom.hudSeasons.textContent = `${nStr} · ${sStr}`;
    dom.hemisphereContrast.textContent = `${nStr} · ${sStr}`;
  }

  dom.hudDistance.textContent = state.lang === 'zh'
    ? `${snap.distance.yiKm.toFixed(3)} 亿 km`
    : `${snap.distance.millionKm.toFixed(1)}M km`;

  // Beam window & city stats
  const cityName = state.lang === 'zh' ? snap.city.zh : snap.city.en;
  const latStr = snap.city.latDeg === 0
    ? '0°'
    : `${Math.abs(snap.city.latDeg).toFixed(1)}°${snap.city.latDeg > 0 ? 'N' : 'S'}`;
  dom.beamWindowTitle.textContent = `${snap.city.icon} ${cityName} (${latStr}) · ${dict.windowSuffix}`;
  dom.citySeasonBadge.textContent = dict.seasonNames[snap.citySeason] || snap.citySeason;

  dom.statAltitude.textContent = `${snap.noonAltitudeDeg.toFixed(1)}°`;
  if (snap.polarState === 'polar_day') {
    dom.statDaylight.textContent = dict.polarDay;
  } else if (snap.polarState === 'polar_night') {
    dom.statDaylight.textContent = dict.polarNight;
  } else {
    dom.statDaylight.textContent = `${snap.daylightHours.toFixed(1)} h`;
  }
  dom.statEnergy.textContent = `${snap.insolationPct}%`;

  drawBeamCanvas(snap);

  // Sliders & active buttons
  dom.daySlider.value = String(Math.round(snap.dayOfYear));
  dom.dayOut.textContent = `Day ${Math.round(snap.dayOfYear)}`;
  dom.orbitPlayBtn.classList.toggle('is-on', state.orbitPlaying);
  dom.orbitPlayBtn.setAttribute('aria-pressed', String(state.orbitPlaying));
  dom.orbitPlayBtn.innerHTML = state.orbitPlaying
    ? `⏸ <span>${dict.pauseOrbit}</span>`
    : `▶ <span>${dict.playOrbit}</span>`;

  dom.spinPlayBtn.classList.toggle('is-on', state.spinPlaying);
  dom.spinPlayBtn.setAttribute('aria-pressed', String(state.spinPlaying));

  termButtons.forEach((btn) => {
    btn.classList.toggle('is-active', Boolean(snap.nearestTerm && snap.nearestTerm.id === btn.dataset.term));
  });

  cityButtons.forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.city === state.cityId);
  });

  // Distance note
  const yiStr = snap.distance.yiKm.toFixed(3);
  if (snap.distance.zone === 'perihelion') {
    dom.distanceNote.textContent = dict.distPerihelion(yiStr);
  } else if (snap.distance.zone === 'aphelion') {
    dom.distanceNote.textContent = dict.distAphelion(yiStr);
  } else {
    dom.distanceNote.textContent = dict.distMid(yiStr);
  }

  // Tilt slider & note
  dom.tiltSlider.value = String(snap.axialTiltDeg);
  dom.tiltOut.textContent = `${snap.axialTiltDeg.toFixed(1)}°`;
  tiltPresetButtons.forEach((btn) => {
    btn.classList.toggle('is-active', Math.abs(Number(btn.dataset.tilt) - snap.axialTiltDeg) < 0.2);
  });

  if (snap.axialTiltDeg < 0.5) {
    dom.tiltNote.textContent = dict.tiltNoteZero;
  } else if (Math.abs(snap.axialTiltDeg - 23.5) < 0.4) {
    dom.tiltNote.textContent = dict.tiltNoteReal;
  } else if (snap.axialTiltDeg >= 38) {
    dom.tiltNote.textContent = dict.tiltNoteExtreme(snap.axialTiltDeg.toFixed(1));
  } else {
    dom.tiltNote.textContent = dict.tiltNoteCustom(snap.axialTiltDeg.toFixed(1));
  }

  // Toggles
  dom.ringsToggle.checked = state.showRings;
  dom.raysToggle.checked = state.showRays;

  // Demo button & card
  dom.demoBtn.classList.toggle('is-active', state.demoActive);
  dom.demoBtn.innerHTML = state.demoActive
    ? `⏹ <span>${dict.demoStop}</span>`
    : `▶ <span>${dict.demoStart}</span>`;

  if (state.demoActive) {
    renderDemoCard();
  }

  syncThreeScene(snap);
}

// ---------------------------------------------------------------------------
// 5-Step Bilingual Guided Demo (kidslab-3d compliant, race-free & clean restore)
// ---------------------------------------------------------------------------
let demoStepToken = 0;
let demoTimer = null;

function clearDemoTimer() {
  if (demoTimer !== null) {
    clearTimeout(demoTimer);
    demoTimer = null;
  }
}

function renderDemoCard() {
  const dict = t();
  const stepData = dict.steps[state.demoStep] || dict.steps[0];
  dom.demoCard.hidden = false;
  dom.demoBadge.textContent = state.lang === 'zh'
    ? `步骤 ${state.demoStep + 1} / 5`
    : `Step ${state.demoStep + 1} / 5`;
  dom.demoTitle.textContent = stepData.title;
  dom.demoWhat.textContent = stepData.what;
  dom.demoPlay.textContent = stepData.play;

  const dots = Array.from(dom.demoDots.querySelectorAll('span'));
  dots.forEach((dot, idx) => {
    dot.classList.toggle('is-done', idx < state.demoStep);
    dot.classList.toggle('is-current', idx === state.demoStep);
  });

  dom.demoPrevBtn.disabled = state.demoStep === 0;
  dom.demoNextBtn.textContent = state.demoStep === 4 ? dict.demoFinish : dict.demoNext;
  dom.demoHint.textContent = state.demoAuto ? dict.demoAuto : dict.demoPaused;
}

function applyDemoStep(index, { autoAdvance = true } = {}) {
  clearDemoTimer();
  demoStepToken += 1;
  const myToken = demoStepToken;
  state.demoStep = Math.max(0, Math.min(4, index));
  state.demoAuto = autoAdvance;
  state.orbitPlaying = false;
  state.showRings = true;
  state.showRays = true;

  // Step-specific astronomical choreography
  if (state.demoStep === 0) {
    state.dayOfYear = 172;
    state.axialTiltDeg = 23.5;
    state.cityId = 'beijing';
    setCameraPreset('orbit', false);
  } else if (state.demoStep === 1) {
    state.dayOfYear = 172; // Summer Solstice
    state.axialTiltDeg = 23.5;
    state.cityId = 'beijing';
    setCameraPreset('earth', false);
  } else if (state.demoStep === 2) {
    state.dayOfYear = 355; // Winter Solstice
    state.axialTiltDeg = 23.5;
    state.cityId = 'beijing';
    setCameraPreset('earth', false);
  } else if (state.demoStep === 3) {
    state.dayOfYear = 172;
    state.axialTiltDeg = 0; // Straighten axis to 0°!
    state.cityId = 'beijing';
    setCameraPreset('sun', false);
  } else if (state.demoStep === 4) {
    state.dayOfYear = 172;
    state.axialTiltDeg = 23.5;
    state.cityId = 'beijing';
    setCameraPreset('orbit', false);
  }

  renderAll();
  playTone(440 + state.demoStep * 70, 0.1, 'triangle', 0.035);

  if (autoAdvance && state.demoStep < 4) {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (!state.demoActive || demoStepToken !== myToken || !state.demoAuto) return;
        demoTimer = setTimeout(() => {
          if (!state.demoActive || demoStepToken !== myToken || !state.demoAuto) return;
          applyDemoStep(state.demoStep + 1, { autoAdvance: true });
        }, 7500);
      });
    });
  }
}

function startDemo() {
  if (state.demoActive) return;
  state.demoSnapshot = {
    dayOfYear: state.dayOfYear,
    axialTiltDeg: state.axialTiltDeg,
    cityId: state.cityId,
    viewPreset: state.viewPreset,
    orbitPlaying: state.orbitPlaying,
    spinPlaying: state.spinPlaying,
    showRings: state.showRings,
    showRays: state.showRays,
  };
  state.demoActive = true;
  // Auto-collapse mobile drawer so the 3D scene & demo card stay clear
  setDrawerOpen(false);
  applyDemoStep(0, { autoAdvance: true });
}

function exitDemo({ restore = true } = {}) {
  if (!state.demoActive) return;
  clearDemoTimer();
  demoStepToken += 1;
  state.demoActive = false;
  dom.demoCard.hidden = true;

  if (restore && state.demoSnapshot) {
    const snap = state.demoSnapshot;
    state.dayOfYear = snap.dayOfYear;
    state.axialTiltDeg = snap.axialTiltDeg;
    state.cityId = snap.cityId;
    state.orbitPlaying = snap.orbitPlaying;
    state.spinPlaying = snap.spinPlaying;
    state.showRings = snap.showRings;
    state.showRays = snap.showRays;
    setCameraPreset(snap.viewPreset, false);
  }
  state.demoSnapshot = null;
  renderAll();
}

function handoverDemoFromUser() {
  if (!state.demoActive) return;
  // Smooth handover: exit demo without reverting the user's new interaction!
  exitDemo({ restore: false });
}

function setDrawerOpen(open) {
  state.drawerOpen = Boolean(open);
  dom.controlPanel.classList.toggle('is-open', state.drawerOpen);
  dom.panelToggleBtn.setAttribute('aria-expanded', String(state.drawerOpen));
}

// ---------------------------------------------------------------------------
// Event Wiring
// ---------------------------------------------------------------------------
function bindEvents() {
  dom.demoBtn.addEventListener('click', () => {
    if (state.demoActive) exitDemo({ restore: true });
    else startDemo();
  });

  dom.demoCloseBtn.addEventListener('click', () => exitDemo({ restore: true }));

  dom.demoPrevBtn.addEventListener('click', () => {
    if (!state.demoActive) return;
    applyDemoStep(state.demoStep - 1, { autoAdvance: false });
  });

  dom.demoNextBtn.addEventListener('click', () => {
    if (!state.demoActive) return;
    if (state.demoStep >= 4) {
      exitDemo({ restore: false });
    } else {
      applyDemoStep(state.demoStep + 1, { autoAdvance: false });
    }
  });

  dom.soundBtn.addEventListener('click', () => {
    state.soundEnabled = !state.soundEnabled;
    updateStaticI18n();
    if (state.soundEnabled) playTone(587, 0.1, 'sine', 0.04);
  });

  dom.themeBtn.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = state.theme;
    try { localStorage.setItem('kidslab.theme', state.theme); } catch { /* ignore */ }
    if (sceneReady) {
      scene.background = new THREE.Color(state.theme === 'light' ? 0x16294a : 0x050a16);
      needsRender = true;
    }
    updateStaticI18n();
    renderAll();
  });

  dom.langBtn.addEventListener('click', () => {
    state.lang = state.lang === 'zh' ? 'en' : 'zh';
    try { localStorage.setItem('kidslab.lang', state.lang); } catch { /* ignore */ }
    updateStaticI18n();
    renderLogs();
    renderAll();
  });

  dom.panelToggleBtn.addEventListener('click', () => {
    setDrawerOpen(!state.drawerOpen);
  });

  viewButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      handoverDemoFromUser();
      setCameraPreset(btn.dataset.view, false);
      playTone(480, 0.08, 'sine', 0.03);
    });
  });

  cityButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      handoverDemoFromUser();
      state.cityId = btn.dataset.city;
      renderAll();
      playTone(540, 0.08, 'sine', 0.03);
    });
  });

  dom.daySlider.addEventListener('input', () => {
    handoverDemoFromUser();
    state.orbitPlaying = false;
    state.dayOfYear = normalizeDay(Number(dom.daySlider.value));
    renderAll();
  });

  dom.orbitPlayBtn.addEventListener('click', () => {
    handoverDemoFromUser();
    state.orbitPlaying = !state.orbitPlaying;
    renderAll();
  });

  dom.spinPlayBtn.addEventListener('click', () => {
    handoverDemoFromUser();
    state.spinPlaying = !state.spinPlaying;
    renderAll();
  });

  termButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      handoverDemoFromUser();
      state.orbitPlaying = false;
      const found = SOLAR_TERMS.find((item) => item.id === btn.dataset.term);
      if (found) {
        state.dayOfYear = found.day;
        renderAll();
        if (state.viewPreset !== 'orbit') setCameraPreset(state.viewPreset, false);
        playTone(620, 0.11, 'triangle', 0.04);
      }
    });
  });

  dom.tiltSlider.addEventListener('input', () => {
    handoverDemoFromUser();
    state.axialTiltDeg = clampTilt(Number(dom.tiltSlider.value));
    renderAll();
  });

  tiltPresetButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      handoverDemoFromUser();
      state.axialTiltDeg = clampTilt(Number(btn.dataset.tilt));
      renderAll();
      playTone(500, 0.09, 'triangle', 0.035);
    });
  });

  dom.ringsToggle.addEventListener('change', () => {
    handoverDemoFromUser();
    state.showRings = dom.ringsToggle.checked;
    renderAll();
  });

  dom.raysToggle.addEventListener('change', () => {
    handoverDemoFromUser();
    state.showRays = dom.raysToggle.checked;
    renderAll();
  });

  dom.recordLogBtn.addEventListener('click', () => {
    if (state.demoActive) return; // Never pollute logs during demo
    const snap = computeSnapshot(state.dayOfYear, state.axialTiltDeg, state.cityId);
    state.logs.unshift(formatLogEntry(snap));
    state.logs = state.logs.slice(0, 16);
    saveLogs();
    renderLogs();
    playTone(680, 0.1, 'sine', 0.04);
  });

  dom.clearLogsBtn.addEventListener('click', () => {
    state.logs = [];
    saveLogs();
    renderLogs();
  });

  window.addEventListener('resize', () => {
    if (!sceneReady) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    needsRender = true;
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      lastFrameTime = performance.now();
      needsRender = true;
    }
  });
}

// ---------------------------------------------------------------------------
// Animation Loop (real deltaTime, software WebGL throttling, hidden pause)
// ---------------------------------------------------------------------------
let lastFrameTime = performance.now();
let lastRenderTime = 0;

function animate(now) {
  requestAnimationFrame(animate);
  if (document.hidden || !sceneReady) return;

  const dt = Math.min(0.1, (now - lastFrameTime) / 1000);
  lastFrameTime = now;

  if (isSoftwareGL && now - lastRenderTime < 45) {
    return;
  }

  let activeMotion = false;

  if (state.orbitPlaying) {
    state.dayOfYear = normalizeDay(state.dayOfYear + dt * 28);
    renderAll();
    if (state.viewPreset !== 'orbit' && !camLerping) {
      setCameraPreset(state.viewPreset, true);
    }
    activeMotion = true;
  }

  if (state.spinPlaying) {
    state.spinAngle = (state.spinAngle + dt * 0.42) % (Math.PI * 2);
    earthSpinGroup.rotation.y = state.spinAngle;
    activeMotion = true;
  }

  if (sunMesh) {
    sunMesh.rotation.y += dt * 0.08;
    activeMotion = true;
  }

  if (camLerping) {
    const factor = 1 - Math.exp(-dt * 5.2);
    camera.position.lerp(camTargetPos, factor);
    controls.target.lerp(camTargetLook, factor);
    controls.update();
    if (
      camera.position.distanceTo(camTargetPos) < 0.04 &&
      controls.target.distanceTo(camTargetLook) < 0.04
    ) {
      camera.position.copy(camTargetPos);
      controls.target.copy(camTargetLook);
      controls.update();
      camLerping = false;
    }
    activeMotion = true;
  }

  if (activeMotion || needsRender) {
    renderer.render(scene, camera);
    needsRender = false;
    lastRenderTime = now;
  }
}

// Boot
document.documentElement.dataset.theme = state.theme;
loadLogs();
initThreeScene();
updateStaticI18n();
bindEvents();
renderLogs();
renderAll();
setCameraPreset('orbit', true);
requestAnimationFrame(animate);
