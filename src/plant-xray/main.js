// plant-xray — 3D 植物解剖与微循环透视实验室主控制器
import {
  clearObservations,
  computePhysiology,
  createPlantState,
  deserializeState,
  getOrganInfo,
  recordObservation,
  serializeState,
  setFocus,
  toggleXray,
  updateEnvironment,
} from './model.mjs';
import { createPlantScene } from './scene.js';

const STORAGE_KEY = 'kidslab.plant-xray.state.v1';
const DEMO_INTERVAL_MS = 7000;

const I18N = {
  zh: {
    back: '返回平台',
    title: '植物透视园',
    demoBtn: '完整演示',
    demoStop: '结束演示',
    fallback: '这台设备暂时不能显示 3D 植物标本台，仍可使用右侧面板调节光照、水分与 CO₂ 并记录生理数据。',
    hudWater: '木质部输水',
    hudPhoto: '光合产糖',
    hudGas: '蒸腾 / 释氧',
    hudFocus: '聚焦器官',
    coachDefault: '点击 3D 根/茎/叶/花聚焦观察，或开启 X 光透视查看木质部与韧皮部双通道',
    demoWhat: '这是什么',
    demoPlay: '怎么玩',
    demoPrev: '上一步',
    demoNext: '下一步',
    demoFinish: '完成演示',
    viewOverview: '立体',
    viewRoot: '根系',
    viewStem: '茎叶',
    viewXray: '透视',
    record: '记下观察点',
    xrayOn: 'X 光：开',
    xrayOff: 'X 光：关',
    panelTitle: '微循环控制台',
    organLabel: '聚焦器官',
    organOverview: '全景',
    organRoot: '根系',
    organStem: '茎干',
    organLeaf: '叶片',
    organFlower: '花朵',
    sunlightLabel: '☀️ 光照强度',
    waterLabel: '💧 土壤水分',
    co2Label: '🌬️ 空气 CO₂',
    phloemLabel: '韧皮部下运',
    formulaArrow: '--光能→',
    notebookTitle: '实验观察记录',
    clear: '清空',
    colEnv: '光/水/气',
    colFlow: '输水',
    colPhoto: '光合',
    colState: '状态',
    emptyObs: '调整光、水、气后点击「记下观察点」做对照实验',
    stepBadge: (i, n) => `步骤 ${i} / ${n}`,
    langSwitch: 'EN',
  },
  en: {
    back: 'Platform',
    title: 'Plant X-Ray Garden',
    demoBtn: 'Guided Demo',
    demoStop: 'Stop Demo',
    fallback: 'WebGL is unavailable on this device. You can still adjust light, water, and CO₂ on the right panel.',
    hudWater: 'Xylem Flow',
    hudPhoto: 'Glucose Rate',
    hudGas: 'Vapor / O₂',
    hudFocus: 'Focused Organ',
    coachDefault: 'Click the 3D root, stem, leaf, or flower to inspect, or toggle X-Ray to expose vascular channels',
    demoWhat: 'What it is',
    demoPlay: 'How to play',
    demoPrev: 'Prev',
    demoNext: 'Next',
    demoFinish: 'Finish',
    viewOverview: '3D View',
    viewRoot: 'Roots',
    viewStem: 'Stem',
    viewXray: 'X-Ray',
    record: 'Log Reading',
    xrayOn: 'X-Ray: ON',
    xrayOff: 'X-Ray: OFF',
    panelTitle: 'Micro-Circulation Lab',
    organLabel: 'Focus Organ',
    organOverview: 'All',
    organRoot: 'Root',
    organStem: 'Stem',
    organLeaf: 'Leaf',
    organFlower: 'Flower',
    sunlightLabel: '☀️ Sunlight',
    waterLabel: '💧 Soil Water',
    co2Label: '🌬️ Air CO₂',
    phloemLabel: 'Phloem Down',
    formulaArrow: '--Light→',
    notebookTitle: 'Observation Log',
    clear: 'Clear',
    colEnv: 'L/W/C',
    colFlow: 'Xylem',
    colPhoto: 'Sugar',
    colState: 'State',
    emptyObs: 'Adjust light, water, or CO₂ and click "Log Reading" to compare',
    stepBadge: (i, n) => `Step ${i} / ${n}`,
    langSwitch: '中',
  },
};

const DEMO_STEPS = [
  {
    view: 'overview',
    focus: 'overview',
    xray: false,
    env: { sunlight: 75, water: 70, co2: 65 },
    title: { zh: '认识 3D 植物标本与四大器官', en: 'Meet the 3D Plant & Four Organs' },
    what: {
      zh: '这是一株完整的 3D 开花植物标本，由地下根系、地上茎干、多层叶片和顶端花朵组成。',
      en: 'A complete 3D flowering plant specimen with underground roots, stem, glossy leaves, and a blooming crown.',
    },
    play: {
      zh: '拖拽可自由旋转视角，直接点击 3D 里的根、茎、叶或花就能拉近镜头单独观察。',
      en: 'Drag to orbit freely, or click directly on the 3D root, stem, leaf, or flower to focus the camera.',
    },
  },
  {
    view: 'root',
    focus: 'root',
    xray: true,
    env: { sunlight: 75, water: 85, co2: 65 },
    title: { zh: '开启 X 光透视：根毛吸水与木质部输水', en: 'X-Ray Mode: Root Uptake & Xylem Flow' },
    what: {
      zh: 'X 光模式让土层与茎干外皮变透明，清晰露出地下根毛网络和向上输水的蓝色木质部导管。',
      en: 'X-Ray turns soil and epidermis translucent, exposing root hairs and blue xylem vessels lifting water upward.',
    },
    play: {
      zh: '观察发光的蓝色水珠如何从根毛汇入主根并一路升向叶片；调低水分可见流速骤降。',
      en: 'Watch glowing blue water droplets enter root hairs and climb toward leaves; lower soil water to slow them down.',
    },
  },
  {
    view: 'leaf',
    focus: 'leaf',
    xray: true,
    env: { sunlight: 95, water: 80, co2: 90 },
    title: { zh: '阳光照耀叶片：光合产糖与蒸腾释氧', en: 'Sunlit Leaves: Photosynthesis & O₂' },
    what: {
      zh: '叶绿体在阳光下吸收淡紫 CO₂ 微粒和水分，制造葡萄糖并释放晶莹的薄荷绿 O₂ 氧气泡与水蒸气。',
      en: 'Sunlit chloroplasts take in lavender CO₂ and water to make glucose, releasing mint O₂ bubbles and vapor.',
    },
    play: {
      zh: '试着把光照拖到 0%，看看光合作用如何瞬间归零，叶片周围的氧气泡也会立刻停止冒出。',
      en: 'Drag Sunlight down to 0% to see photosynthesis drop to zero and oxygen bubbles stop immediately.',
    },
  },
  {
    view: 'stem',
    focus: 'stem',
    xray: true,
    env: { sunlight: 90, water: 80, co2: 85 },
    title: { zh: '双通道对比：金色养分沿韧皮部下运', en: 'Dual Channels: Golden Phloem Transport' },
    what: {
      zh: '茎干内部并行两条通道：左侧蓝色木质部向上送水，右侧金色韧皮部把叶片合成的糖分向下运给根部。',
      en: 'Inside the stem run two highways: blue xylem moves water up, while golden phloem sends sugars down to roots.',
    },
    play: {
      zh: '拉近茎干剖面，同时对比上下双向流动的蓝、金粒子流速度。',
      en: 'Inspect the stem cutaway to compare the upward blue water stream and downward golden sugar stream.',
    },
  },
  {
    view: 'xray',
    focus: 'overview',
    xray: true,
    env: { sunlight: 75, water: 70, co2: 65 },
    title: { zh: '动手做对照实验并记录观察笔记', en: 'Run Controlled Experiments & Log Notes' },
    what: {
      zh: '光、水、CO₂ 任意一项严重不足都会拖慢微循环；缺水低于 18% 时叶片还会萎蔫下垂。',
      en: 'Shortage of light, water, or CO₂ slows micro-circulation; soil water below 18% triggers visible leaf wilting.',
    },
    play: {
      zh: '调出「缺水」「无光」「旺盛」三组条件，分别点「记下观察点」在实验记录本里对比数据！',
      en: 'Test drought, darkness, and thriving setups, then click "Log Reading" to compare them in the log table!',
    },
  },
];

// DOM elements
const canvas = document.getElementById('plantScene');
const nogl = document.getElementById('nogl');
const demoBtn = document.getElementById('demoBtn');
const themeBtn = document.getElementById('themeBtn');
const langBtn = document.getElementById('langBtn');
const panel = document.getElementById('panel');
const panelHandle = document.getElementById('panelHandle');
const panelArrow = document.getElementById('panelArrow');
const recordBtn = document.getElementById('recordBtn');
const xrayBtn = document.getElementById('xrayBtn');
const clearObsBtn = document.getElementById('clearObsBtn');
const coachTip = document.getElementById('coachTip');

const waterFlowReadout = document.getElementById('waterFlowReadout');
const photoReadout = document.getElementById('photoReadout');
const transpireReadout = document.getElementById('transpireReadout');
const focusReadout = document.getElementById('focusReadout');
const organName = document.getElementById('organName');
const organRole = document.getElementById('organRole');
const statusBadge = document.getElementById('statusBadge');
const phloemReadout = document.getElementById('phloemReadout');
const diagnosisText = document.getElementById('diagnosisText');
const obsCount = document.getElementById('obsCount');
const obsRows = document.getElementById('obsRows');

const sunlightRange = document.getElementById('sunlightRange');
const waterRange = document.getElementById('waterRange');
const co2Range = document.getElementById('co2Range');
const sunlightVal = document.getElementById('sunlightVal');
const waterVal = document.getElementById('waterVal');
const co2Val = document.getElementById('co2Val');

const demoCard = document.getElementById('demoCard');
const demoBadge = document.getElementById('demoBadge');
const demoStepsEl = document.getElementById('demoSteps');
const demoTitle = document.getElementById('demoTitle');
const demoWhatText = document.getElementById('demoWhatText');
const demoPlayText = document.getElementById('demoPlayText');
const demoPrevBtn = document.getElementById('demoPrevBtn');
const demoNextBtn = document.getElementById('demoNextBtn');
const demoCloseBtn = document.getElementById('demoCloseBtn');

const focusButtons = Array.from(document.querySelectorAll('[data-focus]'));
const viewButtons = Array.from(document.querySelectorAll('[data-view]'));

// State
let lang = document.documentElement.lang.startsWith('en') ? 'en' : 'zh';
let theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
let state = loadState();
let activeView = 'overview';

// Demo state
let demoActive = false;
let demoIndex = 0;
let demoTimer = null;
let demoAutoPaused = false;
let preDemoState = null;

function loadState() {
  try {
    return deserializeState(localStorage.getItem(STORAGE_KEY));
  } catch {
    return createPlantState();
  }
}

function saveState() {
  if (demoActive) return;
  try {
    localStorage.setItem(STORAGE_KEY, serializeState(state));
  } catch { /* ignore quota / private mode */ }
}

// Three.js scene
const scene3d = createPlantScene(canvas, {
  onOrganClick(organ) {
    if (demoActive) stopDemo({ restore: false });
    state = setFocus(state, organ);
    activeView = organ === 'flower' ? 'flower' : organ;
    if (scene3d) scene3d.setView(activeView);
    saveState();
    render();
  },
  onUserInteract() {
    if (demoActive) {
      stopDemo({ restore: false });
    }
  },
});

if (!scene3d) {
  nogl.hidden = false;
} else {
  scene3d.applyTheme(theme);
}

// Build demo progress segments
demoStepsEl.innerHTML = DEMO_STEPS.map(() => '<li></li>').join('');

function t(key) {
  return (I18N[lang] && I18N[lang][key]) || I18N.zh[key] || key;
}

function applyI18n() {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.querySelectorAll('[data-t]').forEach((el) => {
    const key = el.getAttribute('data-t');
    if (key && typeof t(key) === 'string') {
      el.textContent = t(key);
    }
  });
  langBtn.textContent = t('langSwitch');
  themeBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
}

function renderDemoCard() {
  if (!demoActive) {
    demoCard.hidden = true;
    coachTip.hidden = false;
    demoBtn.setAttribute('aria-pressed', 'false');
    demoBtn.innerHTML = `▶ <span data-t="demoBtn">${t('demoBtn')}</span>`;
    return;
  }
  const step = DEMO_STEPS[demoIndex];
  demoCard.hidden = false;
  coachTip.hidden = true;
  demoBtn.setAttribute('aria-pressed', 'true');
  demoBtn.innerHTML = `■ <span>${t('demoStop')}</span>`;

  demoBadge.textContent = I18N[lang].stepBadge(demoIndex + 1, DEMO_STEPS.length);
  demoTitle.textContent = step.title[lang];
  demoWhatText.textContent = step.what[lang];
  demoPlayText.textContent = step.play[lang];

  Array.from(demoStepsEl.children).forEach((li, idx) => {
    li.className = idx < demoIndex ? 'is-done' : idx === demoIndex ? 'is-now' : '';
  });

  demoPrevBtn.disabled = demoIndex === 0;
  demoNextBtn.textContent = demoIndex === DEMO_STEPS.length - 1 ? t('demoFinish') : t('demoNext');
}

function applyDemoStep(index) {
  demoIndex = Math.max(0, Math.min(DEMO_STEPS.length - 1, index));
  const step = DEMO_STEPS[demoIndex];
  state = {
    ...state,
    sunlight: step.env.sunlight,
    water: step.env.water,
    co2: step.env.co2,
    xray: step.xray,
    focus: step.focus,
  };
  activeView = step.view;
  if (scene3d) scene3d.setView(step.view);
  render();
  scheduleDemoNext();
}

function scheduleDemoNext() {
  clearTimeout(demoTimer);
  if (!demoActive || demoAutoPaused) return;
  demoTimer = setTimeout(() => {
    if (!demoActive) return;
    if (demoIndex < DEMO_STEPS.length - 1) {
      applyDemoStep(demoIndex + 1);
    } else {
      stopDemo({ restore: true });
    }
  }, DEMO_INTERVAL_MS);
}

function startDemo() {
  if (demoActive) {
    stopDemo({ restore: true });
    return;
  }
  preDemoState = createPlantState(state);
  demoActive = true;
  demoAutoPaused = false;
  applyDemoStep(0);
}

function stopDemo({ restore = true } = {}) {
  if (!demoActive) return;
  clearTimeout(demoTimer);
  demoTimer = null;
  demoActive = false;
  demoAutoPaused = false;
  if (restore && preDemoState) {
    state = createPlantState(preDemoState);
    activeView = state.xray ? 'xray' : (state.focus || 'overview');
    if (scene3d) scene3d.setView(activeView);
  } else if (preDemoState) {
    // Keep current interactive env/focus, but preserve original observations so demo never pollutes notebook
    state = { ...state, observations: preDemoState.observations };
  }
  preDemoState = null;
  render();
}

function renderObservations() {
  obsCount.textContent = String(state.observations.length);
  if (state.observations.length === 0) {
    obsRows.innerHTML = `<tr><td colspan="5" class="log-empty">${t('emptyObs')}</td></tr>`;
    return;
  }
  obsRows.innerHTML = state.observations.map((obs) => {
    const p = computePhysiology(obs);
    const shortStatus = p.statusLabel[lang];
    return `<tr>
      <td>${obs.id}</td>
      <td>${obs.sunlight}/${obs.water}/${obs.co2}</td>
      <td>${p.xylemFlowSpeed.toFixed(1)}</td>
      <td>${p.glucoseMgH.toFixed(1)}</td>
      <td>${shortStatus}</td>
    </tr>`;
  }).join('');
}

function render() {
  const phys = computePhysiology(state);
  const organ = getOrganInfo(state.focus);

  // HUD
  waterFlowReadout.textContent = `${phys.xylemFlowSpeed.toFixed(1)} mm/s`;
  photoReadout.textContent = `${phys.glucoseMgH.toFixed(1)} mg/h`;
  transpireReadout.textContent = `${phys.transpirationMlH.toFixed(1)} / ${phys.oxygenMlH.toFixed(1)} mL/h`;
  focusReadout.textContent = organ.title[lang];

  // Panel controls
  sunlightRange.value = String(state.sunlight);
  waterRange.value = String(state.water);
  co2Range.value = String(state.co2);
  sunlightVal.textContent = `${state.sunlight}%`;
  waterVal.textContent = `${state.water}%`;
  co2Val.textContent = `${state.co2}%`;

  xrayBtn.setAttribute('aria-pressed', String(state.xray));
  xrayBtn.textContent = state.xray ? t('xrayOn') : t('xrayOff');

  organName.textContent = organ.title[lang];
  organRole.textContent = organ.role[lang];
  focusButtons.forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.focus === state.focus));
  });
  viewButtons.forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.view === activeView);
  });

  // Status & diagnosis
  statusBadge.textContent = phys.statusLabel[lang];
  statusBadge.dataset.status = phys.statusCode;
  phloemReadout.textContent = `${phys.phloemFlowSpeed.toFixed(1)} mm/s`;
  diagnosisText.textContent = phys.diagnosis[lang];

  renderObservations();
  renderDemoCard();

  if (scene3d) {
    scene3d.updateState(state, phys);
  }
}

// Event bindings
demoBtn.addEventListener('click', startDemo);
demoCloseBtn.addEventListener('click', () => stopDemo({ restore: true }));
demoPrevBtn.addEventListener('click', () => {
  if (!demoActive || demoIndex <= 0) return;
  demoAutoPaused = true;
  clearTimeout(demoTimer);
  applyDemoStep(demoIndex - 1);
});
demoNextBtn.addEventListener('click', () => {
  if (!demoActive) return;
  demoAutoPaused = true;
  clearTimeout(demoTimer);
  if (demoIndex < DEMO_STEPS.length - 1) {
    applyDemoStep(demoIndex + 1);
  } else {
    stopDemo({ restore: true });
  }
});

themeBtn.addEventListener('click', () => {
  theme = theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('kidslab.theme', theme); } catch { /* ignore */ }
  if (scene3d) scene3d.applyTheme(theme);
  applyI18n();
});

langBtn.addEventListener('click', () => {
  lang = lang === 'zh' ? 'en' : 'zh';
  try { localStorage.setItem('kidslab.lang', lang); } catch { /* ignore */ }
  applyI18n();
  render();
});

panelHandle.addEventListener('click', () => {
  const collapsed = panel.classList.toggle('is-collapsed');
  panelHandle.setAttribute('aria-expanded', String(!collapsed));
  panelArrow.textContent = collapsed ? '▸' : '▾';
});

xrayBtn.addEventListener('click', () => {
  if (demoActive) stopDemo({ restore: false });
  state = toggleXray(state);
  saveState();
  render();
});

recordBtn.addEventListener('click', () => {
  if (demoActive) stopDemo({ restore: false });
  const res = recordObservation(state);
  state = res.state;
  saveState();
  render();
});

clearObsBtn.addEventListener('click', () => {
  if (demoActive) stopDemo({ restore: false });
  state = clearObservations(state);
  saveState();
  render();
});

function handleEnvInput(key, value) {
  if (demoActive) stopDemo({ restore: false });
  state = updateEnvironment(state, { [key]: Number(value) });
  saveState();
  render();
}
sunlightRange.addEventListener('input', (e) => handleEnvInput('sunlight', e.target.value));
waterRange.addEventListener('input', (e) => handleEnvInput('water', e.target.value));
co2Range.addEventListener('input', (e) => handleEnvInput('co2', e.target.value));

focusButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    if (demoActive) stopDemo({ restore: false });
    const focus = btn.dataset.focus;
    state = setFocus(state, focus);
    activeView = focus;
    if (scene3d) scene3d.setView(focus);
    saveState();
    render();
  });
});

viewButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    if (demoActive) stopDemo({ restore: false });
    const view = btn.dataset.view;
    activeView = view;
    if (view === 'xray') {
      state = toggleXray(state, true);
    } else if (view === 'root' || view === 'stem' || view === 'overview') {
      state = setFocus(state, view);
    }
    if (scene3d) scene3d.setView(view);
    saveState();
    render();
  });
});

// Auto-collapse panel on narrow mobile screens for clean 3D view
if (window.innerWidth <= 820) {
  panel.classList.add('is-collapsed');
  panelHandle.setAttribute('aria-expanded', 'false');
  panelArrow.textContent = '▸';
}

applyI18n();
render();
