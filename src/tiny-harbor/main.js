// Tiny Harbor 3D — Main Controller & 5-Step Guided Demo (kidslab-3d compliant)
import {
  CARGO_TYPES,
  DEFAULT_STATE,
  HULL_SPECS,
  WATER_TYPES,
  addCargo,
  clearCargo,
  computePhysics,
  createSnapshot,
  emergencyRighting,
  loadBalancedPreset,
  normalizeState,
  removeCargo,
} from './model.mjs';
import { createHarborScene } from './scene.js';
import { createHarborAudio } from './audio.js';

const STORAGE_KEY = 'kidslab:tiny-harbor:v2';
const PROGRESS_KEY = 'kidslab:progress:tiny-harbor';

const I18N = {
  zh: {
    back: '返回平台',
    title: '小小港湾',
    demoStart: '完整演示',
    demoExit: '退出演示',
    controls: '港长面板',
    nogl: '当前环境不支持 WebGL 3D 渲染，仍可使用右侧控制面板体验浮力与吃水计算。',
    hudStatus: '航行状态',
    hudDraft: '吃水深度',
    hudRoll: '横倾角',
    hudDisplaced: '排开水量',
    hudForces: '浮力 / 重力',
    statusSafe: '稳健浮航',
    statusWarn: '倾斜/吃水预警',
    statusCapsize: '偏载倾覆！',
    statusSunk: '沉入水底！',
    viewOverview: '港湾全景',
    viewUnderwater: '水下剖面',
    viewDeck: '甲板俯视',
    viewBow: '船头横倾',
    secHull: '1 · 选择船型 / 形态',
    secWater: '2 · 水域密度（载重线实验）',
    secCargo: '3 · 集装箱装载与左右配平',
    hullSteel: '实心钢块',
    hullNarrow: '窄底快艇',
    hullWide: '宽体货轮',
    waterFresh: '💧 淡水河港',
    waterSea: '🌊 咸水海港',
    cargoLight: '轻箱 2t',
    cargoMed: '中箱 5t',
    cargoHeavy: '重箱 10t',
    zonePort: '左舷 Port',
    zoneCenter: '中央 Center',
    zoneStarboard: '右舷 Stbd',
    btnBalanced: '⚖️ 均衡满载',
    btnClear: '🧹 清空甲板',
    btnRighting: '🚨 紧急扶正卸货',
    toggleForces: '🔎 力学透视（浮力 / 重力 / 排水盒）',
    toggleForcesDesc: '在 3D 水槽中显示蓝色浮力箭头、橙红重力箭头与排开水体积',
    secDiag: '🔬 科学诊断',
    secLogs: '📒 港务实验记录',
    btnSaveLog: '+ 记录快照',
    logEmpty: '还没有记录，试试保存当前配载方案。',
    demoWhat: '这是什么',
    demoPlay: '怎么玩',
    demoPrev: '上一步',
    demoNext: '下一步',
    demoFinish: '开始实验',
    demoAuto: '自动演示中 · 点击可接管',
    demoPaused: '已暂停自动推进 · 可随时交互',
    stepBadge: (i, n) => `步骤 ${i} / ${n}`,
    hullMass: (m) => `船体 ${m} t`,
    cargoTotal: (m) => `货重 ${m} t`,
    freeboard: (m) => `干舷 ${m.toFixed(2)} m`,
  },
  en: {
    back: 'Platform',
    title: 'Tiny Harbor',
    demoStart: 'Guided Demo',
    demoExit: 'Exit Demo',
    controls: 'Controls',
    nogl: 'WebGL 3D is unavailable here, but you can still test buoyancy and draft in the panel.',
    hudStatus: 'Vessel Status',
    hudDraft: 'Draft Depth',
    hudRoll: 'Roll Angle',
    hudDisplaced: 'Displaced Water',
    hudForces: 'Buoyancy / Weight',
    statusSafe: 'Steady Float',
    statusWarn: 'Tilt / Draft Warn',
    statusCapsize: 'Capsized!',
    statusSunk: 'Sunk to Bottom!',
    viewOverview: 'Harbor View',
    viewUnderwater: 'Underwater Cut',
    viewDeck: 'Deck Top',
    viewBow: 'Bow Roll View',
    secHull: '1 · Choose Hull Shape',
    secWater: '2 · Water Density (Load Line)',
    secCargo: '3 · Cargo Loading & Balance',
    hullSteel: 'Steel Block',
    hullNarrow: 'Narrow Hull',
    hullWide: 'Wide Cargo',
    waterFresh: '💧 Freshwater',
    waterSea: '🌊 Seawater',
    cargoLight: 'Light 2t',
    cargoMed: 'Med 5t',
    cargoHeavy: 'Heavy 10t',
    zonePort: 'Port (Left)',
    zoneCenter: 'Center',
    zoneStarboard: 'Starboard',
    btnBalanced: '⚖️ Balanced Load',
    btnClear: '🧹 Clear Deck',
    btnRighting: '🚨 Emergency Righting',
    toggleForces: '🔎 Force X-Ray (Fb / G / Volume)',
    toggleForcesDesc: 'Show blue buoyancy arrow, orange weight arrow, and displaced water box',
    secDiag: '🔬 Physics Diagnosis',
    secLogs: '📒 Harbor Lab Log',
    btnSaveLog: '+ Save Snapshot',
    logEmpty: 'No snapshots yet. Save your cargo layout to compare.',
    demoWhat: 'What it is',
    demoPlay: 'How to play',
    demoPrev: 'Prev',
    demoNext: 'Next',
    demoFinish: 'Try it now',
    demoAuto: 'Auto-playing · Interact to take over',
    demoPaused: 'Paused · Interact freely anytime',
    stepBadge: (i, n) => `Step ${i} / ${n}`,
    hullMass: (m) => `Hull ${m} t`,
    cargoTotal: (m) => `Cargo ${m} t`,
    freeboard: (m) => `Freeboard ${m.toFixed(2)} m`,
  },
};

const DEMO_STEPS = [
  {
    view: 'underwater',
    state: {
      hull: 'steel-block',
      water: 'fresh',
      selectedCargo: 'heavy',
      showForces: true,
      cargo: { port: [], center: [], starboard: [] },
    },
    title: {
      zh: '1 · 为什么 18 吨实心钢块会沉底？',
      en: '1 · Why Does an 18 t Solid Steel Block Sink?',
    },
    what: {
      zh: '这是 3D 透明船坞浮力水槽！18 吨实心钢块体积很小，最多只能排开 2.3 m³ 水，向上的蓝色浮力箭头（Fb）远远小于向下的橙色重力箭头（G），所以直接沉到沙床上。',
      en: 'Welcome to the 3D glass buoyancy dock! This 18 t solid steel block displaces only 2.3 m³ of water, so upward buoyancy (Fb) is much smaller than weight (G) and it sinks.',
    },
    play: {
      zh: '盯着水下蓝色 Fb 与橙色 G 箭头的长度差距，准备看同样 18 吨钢铁变成空心船后会发生什么！',
      en: 'Compare the short blue Fb arrow against the long orange G arrow—next we reshape the exact same 18 t of steel into a hollow ship!',
    },
  },
  {
    view: 'overview',
    state: {
      hull: 'wide-cargo',
      water: 'fresh',
      selectedCargo: 'heavy',
      showForces: true,
      cargo: { port: [], center: [], starboard: [] },
    },
    title: {
      zh: '2 · 同样 18 吨钢铁，做成空心宽体货轮就能浮起！',
      en: '2 · Same 18 t of Steel—Hollow Wide Hull Floats!',
    },
    what: {
      zh: '把 18 吨钢铁压成宽平底空心船壳后，船体包住大量空气，能排开高达 18 m³ 的水！此时向上的浮力正好等于重力，钢铁巨轮稳稳浮在水面。',
      en: 'Shaping the same 18 t of steel into a wide hollow hull traps air and displaces 18 m³ of water—upward buoyancy now equals weight!',
    },
    play: {
      zh: '在右侧面板第 1 区，可以随时在「实心钢块 / 窄底快艇 / 宽体货轮」之间切换对比。',
      en: 'Use Section 1 in the right panel anytime to swap between Steel Block, Narrow Hull, and Wide Cargo Ship.',
    },
  },
  {
    view: 'underwater',
    state: {
      hull: 'wide-cargo',
      water: 'fresh',
      selectedCargo: 'heavy',
      showForces: true,
      cargo: {
        port: ['heavy'],
        center: ['heavy', 'heavy'],
        starboard: ['heavy'],
      },
    },
    title: {
      zh: '3 · 装上集装箱：货越重，吃水越深',
      en: '3 · Load Containers: Heavier Cargo Means Deeper Draft',
    },
    what: {
      zh: '我们在甲板装入了 40 吨重型集装箱！为了获得更大的浮力托起总重 58 吨的船与货，船体必须下沉得更深，水下发光的“排开水体积盒”明显变大。',
      en: 'We loaded 40 t of heavy containers! To balance the 58 t total weight, the hull sinks deeper and the glowing displaced-water box expands.',
    },
    play: {
      zh: '观察左侧 3D 吃水刻度标尺的红色游标下降，记住阿基米德规律：排开的水越多，浮力越大。',
      en: 'Watch the red draft marker drop on the left ruler—displacing more water creates greater upward buoyancy.',
    },
  },
  {
    view: 'bow',
    state: {
      hull: 'wide-cargo',
      water: 'fresh',
      selectedCargo: 'heavy',
      showForces: true,
      cargo: {
        port: [],
        center: [],
        starboard: ['heavy', 'heavy', 'heavy'],
      },
    },
    title: {
      zh: '4 · 危险的偏载测试与均衡配平',
      en: '4 · Dangerous Asymmetric Load vs. Balanced Trim',
    },
    what: {
      zh: '如果把 3 个 10 吨重箱全堆在右舷，重心严重偏右，船体立刻向右剧烈横倾并触发倾覆红光警报！',
      en: 'Stacking three 10 t heavy boxes only on the starboard side shifts the center of gravity, causing a severe roll and capsize alarm!',
    },
    play: {
      zh: '实战时请点击左舷/右舷的 +/− 对称配平，或者点击红色「紧急扶正卸货」一键化险为夷。',
      en: 'Balance port and starboard with +/− controls, or press Emergency Righting to recover instantly.',
    },
  },
  {
    view: 'overview',
    state: {
      hull: 'wide-cargo',
      water: 'sea',
      selectedCargo: 'medium',
      showForces: true,
      cargo: {
        port: ['heavy', 'medium'],
        center: ['heavy', 'heavy'],
        starboard: ['heavy', 'medium'],
      },
    },
    title: {
      zh: '5 · 淡水 vs 海水载重线，港长任务交给你！',
      en: '5 · Freshwater vs. Seawater—Over to You, Harbor Master!',
    },
    what: {
      zh: '现在已均衡满载 50 吨货并切到「咸水海港（1.03 g/cm³）」。海水密度比淡水更大，同一艘满载货轮在海里吃水更浅、干舷更安全！',
      en: 'Now balanced with 50 t of cargo in Seawater (1.03 g/cm³). Denser seawater lifts the same loaded ship higher than freshwater!',
    },
    play: {
      zh: '点击「开始实验」自由接管：试试对比窄底快艇的稳性，切回淡水观察吃水变化，并把你的配载方案记进实验记录本吧！',
      en: 'Click Try it now to take over: test the Narrow Hull, toggle Freshwater vs. Seawater, and log your snapshots!',
    },
  },
];

// =========================================================================
// App State & Persistence
// =========================================================================
let lang = (() => { try { return localStorage.getItem('kidslab.lang') === 'en' ? 'en' : 'zh'; } catch { return 'zh'; } })();
let theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
let soundEnabled = false;
let currentView = 'overview';
let panelOpen = false;
let state = normalizeState(DEFAULT_STATE);
let logs = [];
let prevStatus = 'safe';

const audio = createHarborAudio();
let scene3d = null;

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      if (parsed.state) state = normalizeState(parsed.state);
      if (Array.isArray(parsed.logs)) logs = parsed.logs.slice(0, 12);
    }
  } catch { /* ignore */ }
}

function persistState() {
  if (demoActive) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ state, logs }));
  } catch { /* ignore */ }
}

function markCompletedIfExplored(physics) {
  if (demoActive) return;
  if (physics.status === 'safe' && physics.cargoMassT >= 10) {
    try {
      if (window.KidsLab?.progress?.complete) {
        window.KidsLab.progress.complete('tiny-harbor');
      } else {
        localStorage.setItem(PROGRESS_KEY, JSON.stringify({ status: 'completed', updatedAt: Date.now() }));
      }
    } catch { /* ignore */ }
  }
}

// =========================================================================
// Guided Demo State Machine (kidslab-3d compliant)
// =========================================================================
let demoActive = false;
let demoStep = 0;
let demoPaused = false;
let demoTimer = null;
let demoPreSnapshot = null;

function clearDemoTimer() {
  if (demoTimer) {
    clearTimeout(demoTimer);
    demoTimer = null;
  }
}

function scheduleDemoAdvance() {
  clearDemoTimer();
  if (!demoActive || demoPaused || demoStep >= DEMO_STEPS.length - 1) return;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (!demoActive || demoPaused) return;
      demoTimer = setTimeout(() => {
        if (!demoActive || demoPaused) return;
        applyDemoStep(demoStep + 1, { manual: false });
      }, 7500);
    });
  });
}

function startDemo() {
  if (demoActive) return;
  demoPreSnapshot = {
    state: normalizeState(state),
    view: currentView,
    panelOpen,
  };
  demoActive = true;
  demoPaused = false;
  demoStep = 0;
  if (window.innerWidth <= 860) {
    panelOpen = false;
    renderPanelDrawer();
  }
  applyDemoStep(0, { manual: false });
}

function applyDemoStep(index, { manual = false } = {}) {
  demoStep = Math.max(0, Math.min(DEMO_STEPS.length - 1, index));
  if (manual) {
    demoPaused = true;
    clearDemoTimer();
  }
  const cfg = DEMO_STEPS[demoStep];
  state = normalizeState(cfg.state);
  currentView = cfg.view;
  scene3d?.setView(currentView);
  scene3d?.triggerRipple();
  renderAll();
  renderDemoCard();
  if (!demoPaused) scheduleDemoAdvance();
}

function exitDemo({ restore = true } = {}) {
  if (!demoActive) return;
  clearDemoTimer();
  demoActive = false;
  demoPaused = false;
  if (restore && demoPreSnapshot) {
    state = normalizeState(demoPreSnapshot.state);
    currentView = demoPreSnapshot.view;
    panelOpen = demoPreSnapshot.panelOpen;
    scene3d?.setView(currentView);
    renderPanelDrawer();
  } else {
    persistState();
  }
  demoPreSnapshot = null;
  renderAll();
  renderDemoCard();
}

function takeOverFromDemo() {
  if (!demoActive) return;
  exitDemo({ restore: false });
}

// =========================================================================
// DOM Rendering
// =========================================================================
const els = {
  scene: document.getElementById('harborScene'),
  nogl: document.getElementById('nogl'),
  demoBtn: document.getElementById('demoBtn'),
  soundBtn: document.getElementById('soundBtn'),
  themeBtn: document.getElementById('themeBtn'),
  langBtn: document.getElementById('langBtn'),
  panelToggleBtn: document.getElementById('panelToggleBtn'),
  controlPanel: document.getElementById('controlPanel'),
  hudStatusChip: document.getElementById('hudStatusChip'),
  hudStatus: document.getElementById('hudStatus'),
  hudDraft: document.getElementById('hudDraft'),
  hudRoll: document.getElementById('hudRoll'),
  hudDisplaced: document.getElementById('hudDisplaced'),
  hudForces: document.getElementById('hudForces'),
  hullMassTag: document.getElementById('hullMassTag'),
  waterDensityTag: document.getElementById('waterDensityTag'),
  cargoTotalTag: document.getElementById('cargoTotalTag'),
  massPort: document.getElementById('massPort'),
  massCenter: document.getElementById('massCenter'),
  massStarboard: document.getElementById('massStarboard'),
  balancedBtn: document.getElementById('balancedBtn'),
  clearCargoBtn: document.getElementById('clearCargoBtn'),
  rightingBtn: document.getElementById('rightingBtn'),
  toggleForces: document.getElementById('toggleForces'),
  diagCard: document.getElementById('diagCard'),
  freeboardTag: document.getElementById('freeboardTag'),
  diagText: document.getElementById('diagText'),
  logCount: document.getElementById('logCount'),
  logList: document.getElementById('logList'),
  saveLogBtn: document.getElementById('saveLogBtn'),
  demoCard: document.getElementById('demoCard'),
  demoBadge: document.getElementById('demoBadge'),
  demoDots: document.getElementById('demoDots'),
  demoTitle: document.getElementById('demoTitle'),
  demoWhatText: document.getElementById('demoWhatText'),
  demoPlayText: document.getElementById('demoPlayText'),
  demoHint: document.getElementById('demoHint'),
  demoPrevBtn: document.getElementById('demoPrevBtn'),
  demoNextBtn: document.getElementById('demoNextBtn'),
  demoCloseBtn: document.getElementById('demoCloseBtn'),
};

function renderPanelDrawer() {
  els.controlPanel.classList.toggle('is-open', panelOpen);
  els.panelToggleBtn.setAttribute('aria-expanded', String(panelOpen));
}

function renderI18nStatic() {
  const dict = I18N[lang];
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  document.querySelectorAll('[data-t]').forEach((node) => {
    const key = node.getAttribute('data-t');
    if (dict[key] && typeof dict[key] === 'string') {
      node.textContent = dict[key];
    }
  });
  els.langBtn.textContent = lang === 'zh' ? 'EN' : '中文';
  els.themeBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
  els.soundBtn.textContent = soundEnabled ? '🔊' : '🔇';
  els.soundBtn.setAttribute('aria-pressed', String(soundEnabled));
}

function renderDemoCard() {
  const dict = I18N[lang];
  els.demoBtn.classList.toggle('is-active', demoActive);
  els.demoBtn.innerHTML = demoActive
    ? `⏹ <span>${dict.demoExit}</span>`
    : `▶ <span>${dict.demoStart}</span>`;

  els.demoCard.hidden = !demoActive;
  if (!demoActive) return;

  const cfg = DEMO_STEPS[demoStep];
  els.demoBadge.textContent = dict.stepBadge(demoStep + 1, DEMO_STEPS.length);
  els.demoTitle.textContent = cfg.title[lang];
  els.demoWhatText.textContent = cfg.what[lang];
  els.demoPlayText.textContent = cfg.play[lang];
  els.demoHint.textContent = demoPaused ? dict.demoPaused : dict.demoAuto;
  els.demoPrevBtn.disabled = demoStep === 0;
  els.demoNextBtn.textContent = demoStep === DEMO_STEPS.length - 1 ? dict.demoFinish : dict.demoNext;

  [...els.demoDots.children].forEach((dot, i) => {
    dot.classList.toggle('is-active', i === demoStep);
    dot.classList.toggle('is-done', i < demoStep);
  });
}

function renderLogs() {
  const dict = I18N[lang];
  els.logCount.textContent = String(logs.length);
  els.logList.innerHTML = '';
  if (logs.length === 0) {
    const li = document.createElement('li');
    li.className = 'log-empty';
    li.textContent = dict.logEmpty;
    els.logList.appendChild(li);
    return;
  }
  logs.forEach((entry) => {
    const li = document.createElement('li');
    li.className = 'log-item';
    const hullLabel = HULL_SPECS[entry.hull]?.[lang] || entry.hull;
    const waterLabel = entry.water === 'sea' ? (lang === 'zh' ? '海水' : 'Sea') : (lang === 'zh' ? '淡水' : 'Fresh');
    li.innerHTML = `<span>${hullLabel} · ${waterLabel} · ${entry.cargoMassT}t</span><strong>${entry.draftM.toFixed(2)}m / ${entry.rollDeg}°</strong>`;
    els.logList.appendChild(li);
  });
}

function renderAll() {
  const dict = I18N[lang];
  const physics = computePhysics(state);
  const spec = HULL_SPECS[state.hull];

  // Sync 3D scene
  scene3d?.updateFromModel(state, physics);

  // Audio feedback on status transitions
  if (physics.status !== prevStatus) {
    if (physics.status === 'sunk' || physics.status === 'capsize') {
      audio.playAlarm();
    } else if (physics.status === 'safe' && prevStatus !== 'safe') {
      audio.playSteady();
    }
    prevStatus = physics.status;
  }

  // HUD
  const statusMap = {
    safe: { text: dict.statusSafe, cls: 'is-ok' },
    'tilt-warn': { text: dict.statusWarn, cls: 'is-warn' },
    capsize: { text: dict.statusCapsize, cls: 'is-bad' },
    sunk: { text: dict.statusSunk, cls: 'is-bad' },
  };
  const st = statusMap[physics.status] || statusMap.safe;
  els.hudStatus.textContent = st.text;
  els.hudStatusChip.className = `hud__chip hud__chip--verdict ${st.cls}`;
  els.hudDraft.textContent = `${physics.draftM.toFixed(2)} m`;
  els.hudRoll.textContent = `${physics.rollDeg > 0 ? '+' : ''}${physics.rollDeg.toFixed(1)}°`;
  els.hudDisplaced.textContent = `${physics.displacedVolumeM3.toFixed(1)} m³`;
  els.hudForces.textContent = `${Math.round(physics.buoyancyKN)} / ${Math.round(physics.gravityKN)} kN`;

  // Panel tags & segmented buttons
  els.hullMassTag.textContent = dict.hullMass(physics.hullMassT);
  els.waterDensityTag.textContent = `${WATER_TYPES[state.water].densityGcm3.toFixed(2)} g/cm³`;
  els.cargoTotalTag.textContent = dict.cargoTotal(physics.cargoMassT);

  document.querySelectorAll('[data-hull]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.hull === state.hull);
  });
  document.querySelectorAll('[data-water]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.water === state.water);
  });
  document.querySelectorAll('[data-cargo-type]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.cargoType === state.selectedCargo);
  });
  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.view === currentView);
  });

  // Cargo zones
  els.massPort.textContent = `${physics.portMassT} t`;
  els.massCenter.textContent = `${physics.centerMassT} t`;
  els.massStarboard.textContent = `${physics.starboardMassT} t`;

  document.querySelectorAll('[data-zone-add]').forEach((btn) => {
    const z = btn.dataset.zoneAdd;
    btn.disabled = !spec.canCarryCargo || state.cargo[z].length >= spec.maxContainersPerZone;
  });
  document.querySelectorAll('[data-zone-remove]').forEach((btn) => {
    const z = btn.dataset.zoneRemove;
    btn.disabled = !spec.canCarryCargo || state.cargo[z].length === 0;
  });

  els.balancedBtn.disabled = !spec.canCarryCargo;
  els.clearCargoBtn.disabled = !spec.canCarryCargo || physics.containerCount === 0;
  els.rightingBtn.hidden = !(physics.status === 'capsize' || (physics.status === 'sunk' && state.hull !== 'steel-block'));

  // Force X-Ray checkbox
  els.toggleForces.checked = state.showForces;

  // Diagnosis card
  els.diagCard.className = `card card--diag ${st.cls}`;
  els.freeboardTag.textContent = dict.freeboard(physics.freeboardM);
  els.diagText.textContent = physics.diagnosis[lang];

  renderLogs();
  markCompletedIfExplored(physics);
}

// =========================================================================
// Event Wiring
// =========================================================================
function bindEvents() {
  document.querySelectorAll('[data-hull]').forEach((btn) => {
    btn.addEventListener('click', () => {
      takeOverFromDemo();
      state = normalizeState({ ...state, hull: btn.dataset.hull });
      audio.playSplash();
      scene3d?.triggerRipple();
      persistState();
      renderAll();
    });
  });

  document.querySelectorAll('[data-water]').forEach((btn) => {
    btn.addEventListener('click', () => {
      takeOverFromDemo();
      state = normalizeState({ ...state, water: btn.dataset.water });
      audio.playSplash();
      scene3d?.triggerRipple();
      persistState();
      renderAll();
    });
  });

  document.querySelectorAll('[data-cargo-type]').forEach((btn) => {
    btn.addEventListener('click', () => {
      takeOverFromDemo();
      state = normalizeState({ ...state, selectedCargo: btn.dataset.cargoType });
      persistState();
      renderAll();
    });
  });

  document.querySelectorAll('[data-zone-add]').forEach((btn) => {
    btn.addEventListener('click', () => {
      takeOverFromDemo();
      state = addCargo(state, btn.dataset.zoneAdd, state.selectedCargo);
      audio.playDrop();
      scene3d?.triggerRipple();
      persistState();
      renderAll();
    });
  });

  document.querySelectorAll('[data-zone-remove]').forEach((btn) => {
    btn.addEventListener('click', () => {
      takeOverFromDemo();
      state = removeCargo(state, btn.dataset.zoneRemove);
      audio.playDrop();
      scene3d?.triggerRipple();
      persistState();
      renderAll();
    });
  });

  els.balancedBtn.addEventListener('click', () => {
    takeOverFromDemo();
    state = loadBalancedPreset(state);
    audio.playSteady();
    scene3d?.triggerRipple();
    persistState();
    renderAll();
  });

  els.clearCargoBtn.addEventListener('click', () => {
    takeOverFromDemo();
    state = clearCargo(state);
    audio.playSplash();
    scene3d?.triggerRipple();
    persistState();
    renderAll();
  });

  els.rightingBtn.addEventListener('click', () => {
    takeOverFromDemo();
    state = emergencyRighting(state);
    audio.playSteady();
    scene3d?.triggerRipple();
    persistState();
    renderAll();
  });

  els.toggleForces.addEventListener('change', () => {
    takeOverFromDemo();
    state = normalizeState({ ...state, showForces: els.toggleForces.checked });
    persistState();
    renderAll();
  });

  els.saveLogBtn.addEventListener('click', () => {
    takeOverFromDemo();
    const snap = createSnapshot(state);
    logs = [snap, ...logs].slice(0, 12);
    audio.playSteady();
    persistState();
    renderLogs();
  });

  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentView = btn.dataset.view;
      scene3d?.setView(currentView);
      document.querySelectorAll('[data-view]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.view === currentView);
      });
    });
  });

  els.panelToggleBtn.addEventListener('click', () => {
    panelOpen = !panelOpen;
    renderPanelDrawer();
  });

  els.soundBtn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    audio.setEnabled(soundEnabled);
    renderI18nStatic();
  });

  els.themeBtn.addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('kidslab.theme', theme); } catch { /* ignore */ }
    scene3d?.setTheme(theme);
    renderI18nStatic();
  });

  els.langBtn.addEventListener('click', () => {
    lang = lang === 'zh' ? 'en' : 'zh';
    try { localStorage.setItem('kidslab.lang', lang); } catch { /* ignore */ }
    renderI18nStatic();
    renderAll();
    renderDemoCard();
  });

  // Guided Demo Controls
  els.demoBtn.addEventListener('click', () => {
    if (demoActive) exitDemo({ restore: true });
    else startDemo();
  });
  els.demoCloseBtn.addEventListener('click', () => exitDemo({ restore: true }));
  els.demoPrevBtn.addEventListener('click', () => {
    if (demoStep > 0) applyDemoStep(demoStep - 1, { manual: true });
  });
  els.demoNextBtn.addEventListener('click', () => {
    if (demoStep < DEMO_STEPS.length - 1) {
      applyDemoStep(demoStep + 1, { manual: true });
    } else {
      exitDemo({ restore: false });
    }
  });
}

// =========================================================================
// Boot
// =========================================================================
loadSaved();
scene3d = createHarborScene(els.scene, {
  onUserInteract() {
    if (demoActive && !demoPaused) {
      demoPaused = true;
      clearDemoTimer();
      renderDemoCard();
    }
  },
});
if (!scene3d) {
  els.nogl.hidden = false;
} else {
  scene3d.setTheme(theme);
}
bindEvents();
renderI18nStatic();
renderPanelDrawer();
renderAll();
renderDemoCard();
