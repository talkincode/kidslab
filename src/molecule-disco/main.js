import {
  SUBSTANCES,
  TEMP_MIN,
  TEMP_MAX,
  createInitialState,
  computeMetrics,
  computeEnergyCurve,
  setSubstance,
  setTemperature,
  setVolume,
  toggleSlowMotion,
  applyThermalPreset,
  recordObservation,
  clearObservations,
  serializeState,
  deserializeState,
} from './model.mjs';
import { createMoleculeDiscoScene } from './scene.js';

const STORAGE_KEY = 'kidslab.molecule-disco.v2';
const DEMO_AUTO_MS = 7500;

const I18N = {
  zh: {
    pageTitle: '🪩 分子迪斯科 · KidsLab',
    courseTitle: '🪩 分子迪斯科',
    home: '首页',
    demoStart: '完整演示',
    demoStop: '退出演示',
    controls: '控制台',
    hudTemp: '温度',
    hudPhase: '当前相态',
    hudKinetic: '分子动能',
    hudPressure: '容器气压',
    hudOrder: (v) => `晶格度 ${v}%`,
    hudSpeed: (v) => `速率 ${v}`,
    spacing: (v) => `分子间距 ${v.toFixed(1)}×`,
    phaseNames: {
      solid: '固态',
      melting: '熔化共存',
      liquid: '液态',
      boiling: '沸腾共存',
      sublimating: '升华共存',
      gas: '气态',
    },
    subWater: '水',
    subEthanol: '乙醇',
    subCo2: '干冰',
    phasePointNormal: (m, b) => `熔点 ${m}°C · 沸点 ${b}°C`,
    phasePointSubl: (s) => `常压升华点 ${s}°C`,
    secSubstance: '实验物质',
    secTemp: '温控板温度',
    secVolume: '液压活塞容积',
    secChart: '温度-动能与相态曲线',
    chartAxis: '1 atm',
    secLog: '对照实验记录',
    presetCool: '制冷',
    presetRoom: '室温',
    presetHeat: '加热',
    slowMotion: '慢动作观察',
    btnRecord: '+ 记录',
    btnClear: '清空',
    obsEmpty: '调节温度或活塞后点击「+ 记录」保存对照数据',
    viewOverview: '立体',
    viewLattice: '晶格微距',
    viewPiston: '活塞气压',
    viewTop: '俯视',
    tagWhat: '这是什么',
    tagPlay: '怎么玩',
    demoPrev: '上一步',
    demoNext: '下一步',
    demoFinish: '完成演示',
    demoAuto: '自动推进中',
    demoManual: '手动浏览中',
    stepBadge: (i, n) => `步骤 ${i} / ${n}`,
    nogl: '当前浏览器暂不支持 WebGL，无法显示 3D 实验舱，但仍可通过右侧控制台进行相变与气压计算。',
    steps: [
      {
        title: '固态晶格：冰中的水分子在原地振动',
        what: '108 颗水分子（红氧+双白氢）在 -30 °C 下被分子间引力牢牢拉在整齐的 3D 晶格节点上，蓝色连线就是晶格束缚，它们虽未离开座位，但仍在不停做微小热振动。',
        play: '仔细看下方冰蓝色温控板和微距晶格；你也可以稍后拖动鼠标旋转观察三维立方排列。',
      },
      {
        title: '跨过 0 °C 熔点：固态熔化为液态',
        what: '温度升到 35 °C 时，分子平均动能增大、打破固定晶格束缚，彼此之间依然紧密挨在一起，但在舱底自由滑移翻滚，这就是液态能流动的原因。',
        play: '拖动右侧「温控板温度」滑块在 0 °C 附近来回滑动，感受固液共存到完全液态的变化。',
      },
      {
        title: '突破 100 °C 沸点：汽化为高速乱撞的气体',
        what: '加热到 135 °C，温控板发出赤红热光，水分子获得足够动能挣脱引力，间距暴增并向四面八方高速乱飞，迅速充满整个实验舱。',
        play: '开启「慢动作观察」可以更清楚地看清单个水分子撞击玻璃壁反弹的轨迹。',
      },
      {
        title: '下压液压活塞：直观揭秘气体压强本质',
        what: '气体压强来自无数分子撞击器壁的合力。把顶部活塞压到 45% 容积后，单位空间里的分子密度翻倍，撞击活塞和舱壁更频繁，右侧气压表指针飙升！',
        play: '左右拖动「液压活塞容积」滑块，对比 100% 与 45% 时顶部发光撞击环与气压读数。',
      },
      {
        title: '对比不同物质：干冰 -78.5 °C 直接升华',
        what: '不同物质的分子间作用力不同，相变点各具特色：标准大气压下，干冰（CO₂）没有液态，在 -78.5 °C 直接从固态升华为气体！',
        play: '点击「水 / 乙醇 / 干冰」切换物质，并点「+ 记录」把不同温度和容积的对照数据存进实验本。',
      },
    ],
  },
  en: {
    pageTitle: '🪩 Molecule Disco · KidsLab',
    courseTitle: '🪩 Molecule Disco',
    home: 'Home',
    demoStart: 'Guided Demo',
    demoStop: 'Exit Demo',
    controls: 'Controls',
    hudTemp: 'Temperature',
    hudPhase: 'Phase',
    hudKinetic: 'Kinetic Energy',
    hudPressure: 'Pressure',
    hudOrder: (v) => `Order ${v}%`,
    hudSpeed: (v) => `Speed ${v}`,
    spacing: (v) => `Spacing ${v.toFixed(1)}×`,
    phaseNames: {
      solid: 'Solid',
      melting: 'Melting',
      liquid: 'Liquid',
      boiling: 'Boiling',
      sublimating: 'Sublimating',
      gas: 'Gas',
    },
    subWater: 'Water',
    subEthanol: 'Ethanol',
    subCo2: 'Dry Ice',
    phasePointNormal: (m, b) => `Melt ${m}°C · Boil ${b}°C`,
    phasePointSubl: (s) => `Sublimes at ${s}°C`,
    secSubstance: 'Substance',
    secTemp: 'Thermal Plate Temp',
    secVolume: 'Hydraulic Piston Volume',
    secChart: 'Temp–Kinetic & Phase Curve',
    chartAxis: '1 atm',
    secLog: 'Experiment Log',
    presetCool: 'Cool',
    presetRoom: 'Room',
    presetHeat: 'Heat',
    slowMotion: 'Slow Motion',
    btnRecord: '+ Record',
    btnClear: 'Clear',
    obsEmpty: 'Adjust temperature or piston, then click "+ Record" to log data.',
    viewOverview: '3D View',
    viewLattice: 'Lattice',
    viewPiston: 'Piston',
    viewTop: 'Top',
    tagWhat: 'What is this',
    tagPlay: 'How to play',
    demoPrev: 'Prev',
    demoNext: 'Next',
    demoFinish: 'Finish',
    demoAuto: 'Auto-advancing',
    demoManual: 'Manual step',
    stepBadge: (i, n) => `Step ${i} / ${n}`,
    nogl: 'WebGL is unavailable in this browser. You can still explore phase transitions and pressure calculations in the panel.',
    steps: [
      {
        title: 'Solid Lattice: Ice Molecules Vibrate in Place',
        what: 'At -30 °C, 108 H₂O molecules (red oxygen + white hydrogens) are locked into a regular 3D crystal lattice by intermolecular forces, vibrating around fixed spots.',
        play: 'Notice the icy blue thermal plate and blue lattice bonds; drag the 3D scene anytime to inspect the crystal from any angle.',
      },
      {
        title: 'Past 0 °C Melting Point: Flowing Liquid',
        what: 'At 35 °C, higher kinetic energy breaks the rigid lattice. Molecules remain closely packed yet glide and tumble freely across the chamber floor.',
        play: 'Slide Temperature back and forth across 0 °C to watch melting coexistence turn into a fluid liquid.',
      },
      {
        title: 'Past 100 °C Boiling Point: High-Speed Gas',
        what: 'Heated to 135 °C, the glowing red plate gives molecules enough kinetic energy to escape attraction and zip across the entire chamber.',
        play: 'Toggle Slow Motion to trace individual molecules bouncing elastically off the glass walls.',
      },
      {
        title: 'Compress the Piston: Microscopic Origin of Pressure',
        what: 'Gas pressure comes from molecules colliding with the container walls. Compressing the piston to 45% doubles density and collision rate, sending the 3D pressure gauge soaring!',
        play: 'Drag Piston Volume between 100% and 45% to compare the impact glow ring and atm readout.',
      },
      {
        title: 'Compare Substances: Dry Ice Sublimes at -78.5 °C',
        what: 'Different substances have unique transition temperatures. At 1 atm, dry ice (CO₂) skips the liquid phase and sublimates straight from solid to gas at -78.5 °C!',
        play: 'Switch between Water, Ethanol, and Dry Ice, then click "+ Record" to save comparison trials.',
      },
    ],
  },
};

const DEMO_STEPS = [
  { substance: 'water', temperatureC: -30, volumePct: 100, slowMotion: false, view: 'lattice' },
  { substance: 'water', temperatureC: 35, volumePct: 100, slowMotion: false, view: 'overview' },
  { substance: 'water', temperatureC: 135, volumePct: 100, slowMotion: false, view: 'overview' },
  { substance: 'water', temperatureC: 135, volumePct: 45, slowMotion: false, view: 'piston' },
  { substance: 'co2', temperatureC: -78, volumePct: 80, slowMotion: false, view: 'overview' },
];

// DOM references
const canvas = document.getElementById('moleculeScene');
const nogl = document.getElementById('nogl');
const noglText = document.getElementById('noglText');
const courseTitle = document.getElementById('courseTitle');
const demoBtn = document.getElementById('demoBtn');
const demoBtnLabel = document.getElementById('demoBtnLabel');
const langBtn = document.getElementById('langBtn');
const themeBtn = document.getElementById('themeBtn');
const panelToggle = document.getElementById('panelToggle');
const panel = document.getElementById('panel');

const hudTemp = document.getElementById('hudTemp');
const hudKelvin = document.getElementById('hudKelvin');
const hudPhase = document.getElementById('hudPhase');
const hudOrder = document.getElementById('hudOrder');
const hudKinetic = document.getElementById('hudKinetic');
const hudSpeed = document.getElementById('hudSpeed');
const hudPressure = document.getElementById('hudPressure');
const hudEnergyFill = document.getElementById('hudEnergyFill');

const phasePointNote = document.getElementById('phasePointNote');
const substanceGroup = document.getElementById('substanceGroup');
const tempRange = document.getElementById('tempRange');
const tempVal = document.getElementById('tempVal');
const thermalPresets = document.getElementById('thermalPresets');
const volRange = document.getElementById('volRange');
const volVal = document.getElementById('volVal');
const slowBtn = document.getElementById('slowBtn');
const spacingNote = document.getElementById('spacingNote');
const energyChart = document.getElementById('energyChart');
const recordBtn = document.getElementById('recordBtn');
const clearLogBtn = document.getElementById('clearLogBtn');
const obsList = document.getElementById('obsList');
const obsEmpty = document.getElementById('obsEmpty');
const viewsNav = document.getElementById('viewsNav');

const demoCard = document.getElementById('demoCard');
const demoStepBadge = document.getElementById('demoStepBadge');
const demoDots = document.getElementById('demoDots');
const demoCloseBtn = document.getElementById('demoCloseBtn');
const demoStepTitle = document.getElementById('demoStepTitle');
const demoStepWhat = document.getElementById('demoStepWhat');
const demoStepPlay = document.getElementById('demoStepPlay');
const demoPrevBtn = document.getElementById('demoPrevBtn');
const demoNextBtn = document.getElementById('demoNextBtn');
const demoAutoHint = document.getElementById('demoAutoHint');

let lang = document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';
let theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
let currentView = 'overview';

// Load persisted state
let state = createInitialState();
try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) state = deserializeState(saved);
} catch { /* ignore */ }

// Guided demo state
let demoActive = false;
let demoIndex = 0;
let demoAutoPaused = false;
let demoTimer = null;
let preDemoSnapshot = null;

function persistState() {
  if (demoActive) return; // Never pollute persisted state or logs during demo
  try {
    localStorage.setItem(STORAGE_KEY, serializeState(state));
  } catch { /* ignore */ }
}

const sceneApi = createMoleculeDiscoScene(canvas, {
  onUserInteract() {
    if (demoActive) {
      exitDemo({ restore: false }); // Smooth handover when user grabs 3D camera
    }
  },
});

if (!sceneApi) {
  nogl.hidden = false;
}

function setActiveViewButton(viewName) {
  currentView = viewName;
  viewsNav.querySelectorAll('.view-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.view === viewName);
  });
}

function drawEnergyChart(metrics) {
  const ctx = energyChart.getContext('2d');
  if (!ctx) return;
  const w = energyChart.width;
  const h = energyChart.height;
  const padL = 26;
  const padR = 10;
  const padT = 12;
  const padB = 20;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  ctx.clearRect(0, 0, w, h);

  const isDark = theme === 'dark';
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(15, 23, 42, 0.10)';
  const textColor = isDark ? '#94a3b8' : '#475569';
  const sub = SUBSTANCES[metrics.substance];

  const xOf = (t) => padL + ((t - TEMP_MIN) / (TEMP_MAX - TEMP_MIN)) * plotW;
  const yOf = (k) => padT + (1 - k / 100) * plotH;

  // Phase background bands
  if (sub.sublimates) {
    const xSub = xOf(sub.meltC);
    ctx.fillStyle = isDark ? 'rgba(56, 189, 248, 0.10)' : 'rgba(2, 132, 199, 0.09)';
    ctx.fillRect(padL, padT, Math.max(0, xSub - padL), plotH);
    ctx.fillStyle = isDark ? 'rgba(251, 146, 60, 0.10)' : 'rgba(234, 88, 12, 0.09)';
    ctx.fillRect(xSub, padT, Math.max(0, padL + plotW - xSub), plotH);
  } else {
    const xMelt = xOf(sub.meltC);
    const xBoil = xOf(sub.boilC);
    ctx.fillStyle = isDark ? 'rgba(56, 189, 248, 0.10)' : 'rgba(2, 132, 199, 0.09)';
    ctx.fillRect(padL, padT, Math.max(0, xMelt - padL), plotH);
    ctx.fillStyle = isDark ? 'rgba(45, 212, 191, 0.10)' : 'rgba(13, 148, 136, 0.09)';
    ctx.fillRect(xMelt, padT, Math.max(0, xBoil - xMelt), plotH);
    ctx.fillStyle = isDark ? 'rgba(251, 146, 60, 0.10)' : 'rgba(234, 88, 12, 0.09)';
    ctx.fillRect(xBoil, padT, Math.max(0, padL + plotW - xBoil), plotH);
  }

  // Axes
  ctx.strokeStyle = gridColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padL, padT);
  ctx.lineTo(padL, padT + plotH);
  ctx.lineTo(padL + plotW, padT + plotH);
  ctx.stroke();

  // Phase transition dashed lines
  ctx.save();
  ctx.setLineDash([3, 3]);
  ctx.strokeStyle = isDark ? 'rgba(226, 232, 240, 0.35)' : 'rgba(15, 23, 42, 0.28)';
  const markers = sub.sublimates ? [sub.meltC] : [sub.meltC, sub.boilC];
  for (const mt of markers) {
    const mx = xOf(mt);
    ctx.beginPath();
    ctx.moveTo(mx, padT);
    ctx.lineTo(mx, padT + plotH);
    ctx.stroke();
  }
  ctx.restore();

  // Kinetic energy curve
  const pts = computeEnergyCurve(metrics.substance, 36);
  ctx.strokeStyle = isDark ? '#38bdf8' : '#0284c7';
  ctx.lineWidth = 2;
  ctx.beginPath();
  pts.forEach((p, idx) => {
    const px = xOf(p.temperatureC);
    const py = yOf(p.kineticIndex);
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();

  // Current operating dot
  const cx = xOf(metrics.temperatureC);
  const cy = yOf(metrics.kineticIndex);
  ctx.fillStyle = '#ea580c';
  ctx.beginPath();
  ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Axis labels
  ctx.fillStyle = textColor;
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('-150°', padL, h - 5);
  ctx.textAlign = 'center';
  ctx.fillText('0°C', xOf(0), h - 5);
  ctx.textAlign = 'right';
  ctx.fillText('160°', padL + plotW, h - 5);
  ctx.textAlign = 'left';
  ctx.fillText('Ek', 4, padT + 8);
}

function renderObservations() {
  const dict = I18N[lang];
  obsList.innerHTML = '';
  const list = state.observations || [];
  obsEmpty.hidden = list.length > 0;

  for (const item of list) {
    const sub = SUBSTANCES[item.substance] || SUBSTANCES.water;
    const li = document.createElement('li');
    li.className = 'obs-item';
    const phaseLabel = dict.phaseNames[item.phase] || item.phase;
    li.innerHTML = `<span><strong>${sub.formula}</strong> · ${item.temperatureC}°C · ${item.volumePct}%</span><span>${phaseLabel} · ${item.pressureAtm.toFixed(2)} atm</span>`;
    obsList.appendChild(li);
  }
}

function renderDemoCard() {
  const dict = I18N[lang];
  demoBtn.setAttribute('aria-pressed', String(demoActive));
  demoBtnLabel.textContent = demoActive ? dict.demoStop : dict.demoStart;
  demoCard.hidden = !demoActive;
  if (!demoActive) return;

  const total = DEMO_STEPS.length;
  const copy = dict.steps[demoIndex];
  demoStepBadge.textContent = dict.stepBadge(demoIndex + 1, total);
  demoStepTitle.textContent = copy.title;
  demoStepWhat.textContent = copy.what;
  demoStepPlay.textContent = copy.play;
  demoPrevBtn.disabled = demoIndex === 0;
  demoNextBtn.textContent = demoIndex === total - 1 ? dict.demoFinish : dict.demoNext;
  demoAutoHint.textContent = demoAutoPaused ? dict.demoManual : dict.demoAuto;

  demoDots.querySelectorAll('span').forEach((dot, i) => {
    dot.classList.toggle('is-active', i === demoIndex);
    dot.classList.toggle('is-done', i < demoIndex);
  });
}

function applyLanguage() {
  const dict = I18N[lang];
  document.title = dict.pageTitle;
  courseTitle.textContent = dict.courseTitle;
  noglText.textContent = dict.nogl;
  langBtn.textContent = lang === 'zh' ? 'EN' : '中文';
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (typeof dict[key] === 'string') {
      el.textContent = dict[key];
    }
  });
  render();
}

function applyTheme() {
  document.documentElement.dataset.theme = theme;
  themeBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
  if (sceneApi) sceneApi.setTheme(theme);
  drawEnergyChart(computeMetrics(state));
}

function render() {
  const dict = I18N[lang];
  const m = computeMetrics(state);
  const sub = SUBSTANCES[m.substance];

  // HUD
  hudTemp.textContent = `${m.temperatureC} °C`;
  hudKelvin.textContent = `${m.temperatureK.toFixed(2)} K`;
  hudPhase.textContent = dict.phaseNames[m.phase] || m.phase;
  hudPhase.dataset.phase = m.phase;
  hudOrder.textContent = dict.hudOrder(m.latticeOrder);
  hudKinetic.textContent = `${m.kineticIndex} / 100`;
  hudSpeed.textContent = dict.hudSpeed(m.speedIndex);
  hudPressure.textContent = `${m.pressureAtm.toFixed(2)} atm`;
  hudEnergyFill.style.width = `${m.kineticIndex}%`;

  // Controls
  phasePointNote.textContent = sub.sublimates
    ? dict.phasePointSubl(sub.meltC)
    : dict.phasePointNormal(sub.meltC, sub.boilC);

  substanceGroup.querySelectorAll('.sub-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.substance === state.substance);
  });

  tempRange.value = String(state.temperatureC);
  tempVal.textContent = `${state.temperatureC} °C`;
  volRange.value = String(state.volumePct);
  volVal.textContent = `${state.volumePct}%`;
  slowBtn.setAttribute('aria-pressed', String(state.slowMotion));
  spacingNote.textContent = dict.spacing(m.spacingIndex);

  if (sceneApi) sceneApi.setState(state);
  drawEnergyChart(m);
  renderObservations();
  renderDemoCard();
}

// =========================================================
// Guided Demo Lifecycle (kidslab-3d compliant)
// =========================================================
function clearDemoTimer() {
  if (demoTimer) {
    clearTimeout(demoTimer);
    demoTimer = null;
  }
}

function scheduleDemoAdvance() {
  clearDemoTimer();
  if (!demoActive || demoAutoPaused) return;
  demoTimer = setTimeout(() => {
    if (!demoActive || demoAutoPaused) return;
    if (demoIndex < DEMO_STEPS.length - 1) {
      applyDemoStep(demoIndex + 1, { manual: false });
    } else {
      exitDemo({ restore: true });
    }
  }, DEMO_AUTO_MS);
}

function applyDemoStep(index, { manual = false } = {}) {
  demoIndex = Math.max(0, Math.min(DEMO_STEPS.length - 1, index));
  if (manual) demoAutoPaused = true;
  const step = DEMO_STEPS[demoIndex];
  state = {
    ...state,
    substance: step.substance,
    temperatureC: step.temperatureC,
    volumePct: step.volumePct,
    slowMotion: step.slowMotion,
  };
  setActiveViewButton(step.view);
  if (sceneApi) sceneApi.setView(step.view);
  render();
  scheduleDemoAdvance();
}

function startDemo() {
  if (demoActive) return;
  panel.classList.remove('is-open');
  panelToggle.setAttribute('aria-expanded', 'false');
  preDemoSnapshot = {
    state: deserializeState(serializeState(state)),
    view: currentView,
  };
  demoActive = true;
  demoAutoPaused = false;
  applyDemoStep(0, { manual: false });
}

function exitDemo({ restore = true } = {}) {
  if (!demoActive) return;
  clearDemoTimer();
  demoActive = false;
  demoAutoPaused = false;
  if (restore && preDemoSnapshot) {
    state = preDemoSnapshot.state;
    setActiveViewButton(preDemoSnapshot.view);
    if (sceneApi) sceneApi.setView(preDemoSnapshot.view);
  }
  preDemoSnapshot = null;
  render();
  persistState();
}

function interruptDemoForManualControl() {
  if (demoActive) {
    exitDemo({ restore: false });
  }
}

// =========================================================
// Event Listeners
// =========================================================
demoBtn.addEventListener('click', () => {
  if (demoActive) exitDemo({ restore: true });
  else startDemo();
});

demoCloseBtn.addEventListener('click', () => exitDemo({ restore: true }));

demoPrevBtn.addEventListener('click', () => {
  if (demoIndex > 0) applyDemoStep(demoIndex - 1, { manual: true });
});

demoNextBtn.addEventListener('click', () => {
  if (demoIndex < DEMO_STEPS.length - 1) {
    applyDemoStep(demoIndex + 1, { manual: true });
  } else {
    exitDemo({ restore: true });
  }
});

langBtn.addEventListener('click', () => {
  lang = lang === 'zh' ? 'en' : 'zh';
  try { localStorage.setItem('kidslab.lang', lang); } catch { /* ignore */ }
  applyLanguage();
});

themeBtn.addEventListener('click', () => {
  theme = theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('kidslab.theme', theme); } catch { /* ignore */ }
  applyTheme();
});

panelToggle.addEventListener('click', () => {
  const open = !panel.classList.contains('is-open');
  panel.classList.toggle('is-open', open);
  panelToggle.setAttribute('aria-expanded', String(open));
});

viewsNav.addEventListener('click', (e) => {
  const btn = e.target.closest('.view-btn');
  if (!btn) return;
  interruptDemoForManualControl();
  const view = btn.dataset.view;
  setActiveViewButton(view);
  if (sceneApi) sceneApi.setView(view);
});

substanceGroup.addEventListener('click', (e) => {
  const btn = e.target.closest('.sub-btn');
  if (!btn) return;
  interruptDemoForManualControl();
  state = setSubstance(state, btn.dataset.substance);
  render();
  persistState();
});

tempRange.addEventListener('input', () => {
  interruptDemoForManualControl();
  state = setTemperature(state, Number(tempRange.value));
  render();
  persistState();
});

thermalPresets.addEventListener('click', (e) => {
  const btn = e.target.closest('.preset-btn');
  if (!btn) return;
  interruptDemoForManualControl();
  state = applyThermalPreset(state, btn.dataset.preset);
  render();
  persistState();
});

volRange.addEventListener('input', () => {
  interruptDemoForManualControl();
  state = setVolume(state, Number(volRange.value));
  render();
  persistState();
});

slowBtn.addEventListener('click', () => {
  interruptDemoForManualControl();
  state = toggleSlowMotion(state);
  render();
  persistState();
});

recordBtn.addEventListener('click', () => {
  interruptDemoForManualControl();
  state = recordObservation(state);
  render();
  persistState();
});

clearLogBtn.addEventListener('click', () => {
  interruptDemoForManualControl();
  state = clearObservations(state);
  render();
  persistState();
});

window.addEventListener('beforeunload', () => {
  clearDemoTimer();
  if (sceneApi) sceneApi.dispose();
});

// Initial paint
applyTheme();
applyLanguage();
