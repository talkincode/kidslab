import {
  createSimulation,
  stepSimulation,
  advanceSteps,
  computeMetrics,
  createBenchmarkEntry,
  serializeLogs,
  deserializeLogs,
  normalizeConfig,
  DEFAULT_SEED,
} from './model.mjs';
import { createVacuumScene } from './scene.js';
import { createVacuumAudio } from './audio.js';

const LANG_KEY = 'kidslab.lang';
const THEME_KEY = 'kidslab.theme';
const STATE_KEY = 'kidslab.vacuum-lab.state.v2';
const LOGS_KEY = 'kidslab.vacuum-lab.logs.v2';

const I18N = {
  zh: {
    pageTitle: '🤖 扫地机器人研究所 · KidsLab',
    back: '返回平台',
    title: '扫地机器人研究所',
    demoStart: '完整演示',
    demoExit: '退出演示',
    drawerBtn: '操控台',
    noglTitle: '当前浏览器暂不支持 WebGL 3D',
    noglBody: '请使用最新版 Chrome、Edge 或 Safari 打开扫地机器人研究所。',
    hudCoverage: '覆盖率',
    hudSteps: '总步数',
    hudRevisit: '重复清扫率',
    hudBattery: '剩余电量',
    viewOverview: '客厅全景',
    viewFollow: '机器人跟拍',
    viewTopdown: '上帝热力图',
    viewLidar: '雷达低视角',
    secRoom: '1. 选择实验户型',
    roomLiving: '标准客厅',
    roomDining: '餐桌迷宫',
    roomDuplex: '双房隔断',
    secAlgo: '2. 装载清扫算法芯片',
    algoRandom: '随机碰撞',
    algoRandomHint: '碰障乱转',
    algoWall: '沿墙贴边',
    algoWallHint: '紧贴边缘',
    algoZigzag: '弓字规律',
    algoZigzagHint: '平行往返',
    algoSmart: '智能建图',
    algoSmartHint: '雷达+BFS',
    secRun: '3. 仿真运行与倍速',
    btnStart: '开始清扫',
    btnPause: '暂停',
    btnStep: '单步',
    btnReset: '撒灰重置',
    speedLbl: '仿真倍速',
    secVisuals: '4. 激光雷达与热力图',
    toggleLidar: '激光雷达透视',
    toggleHeatmap: '覆盖热力图',
    legDust: '未扫',
    legOnce: '1次',
    legTwice: '2次',
    legMulti: '3+次重复',
    secInsight: '5. 算法实时观察',
    secLogs: '6. 算法成绩对比',
    btnRecord: '记录成绩',
    btnClear: '清空',
    logsEmpty: '跑完一轮后点「记录成绩」，就能横向对比不同算法的覆盖率与重复率！',
    stateReady: '待机就绪',
    stateRunning: '清扫中',
    stateReturning: '自动返航中',
    stateDocked: '已满扫回充',
    stateCompleted: '全屋清扫完成',
    stateDepleted: '电量耗尽',
    demoWhat: '这是什么',
    demoHow: '怎么玩',
    demoPrev: '← 上一步',
    demoNext: '下一步 →',
    demoFinish: '完成演示',
    demoAuto: '自动播放中',
    demoPaused: '已暂停 · 手动模式',
    demoStepFmt: (i, n) => `步骤 ${i} / ${n}`,
    metricCov: '覆盖',
    metricSteps: '步数',
    metricRev: '重复',
    metricBat: '电量',
    insightIdle: '地板铺满了微尘！点击「开始清扫」观察激光雷达如何扫描家具，并用热力图记录每一格的清扫次数。',
    insightRandom: (m) => `随机碰撞无需记忆地图，但重复率已达 ${m.revisitRate}%（橙红格子越多越走冤枉路），角落和门洞很难覆盖。`,
    insightWall: (m) => `沿墙贴边靠左手法则紧贴墙壁与家具外沿，边缘很干净，但房间中央大量区域会漏扫（当前覆盖 ${m.coverage}%）。`,
    insightZigzag: (m) => `弓字规律像农夫犁地一样平行往返清扫，开阔房间重复率低（${m.revisitRate}%）；遇到密集椅腿或隔墙时会被打断。`,
    insightSmart: (m) => m.status === 'docked'
      ? `智能建图已实现 ${m.coverage}% 全屋覆盖，并沿 BFS 最短路径自动返回充电座，还剩余 ${m.battery}% 电量！`
      : `激光雷达实时探明地图 + BFS 前沿探索，始终奔向最近未扫区域，轻松穿越窄门洞（当前覆盖 ${m.coverage}%）。`,
  },
  en: {
    pageTitle: '🤖 Robo-Vacuum Lab · KidsLab',
    back: 'Back',
    title: 'Robo-Vacuum Lab',
    demoStart: 'Guided Demo',
    demoExit: 'Exit Demo',
    drawerBtn: 'Controls',
    noglTitle: 'WebGL 3D is unavailable in this browser',
    noglBody: 'Please open Robo-Vacuum Lab in the latest Chrome, Edge, or Safari.',
    hudCoverage: 'Coverage',
    hudSteps: 'Steps',
    hudRevisit: 'Revisit Rate',
    hudBattery: 'Battery',
    viewOverview: 'Room View',
    viewFollow: 'Follow Bot',
    viewTopdown: 'Top Heatmap',
    viewLidar: 'LIDAR Low',
    secRoom: '1. Select Floor Plan',
    roomLiving: 'Living Room',
    roomDining: 'Dining Maze',
    roomDuplex: 'Two Rooms',
    secAlgo: '2. Cleaning Algorithm Chip',
    algoRandom: 'Random Bounce',
    algoRandomHint: 'Turn on bump',
    algoWall: 'Wall Follower',
    algoWallHint: 'Hug edges',
    algoZigzag: 'Zigzag Sweep',
    algoZigzagHint: 'Parallel rows',
    algoSmart: 'Smart LIDAR',
    algoSmartHint: 'Map + BFS',
    secRun: '3. Simulation & Speed',
    btnStart: 'Start',
    btnPause: 'Pause',
    btnStep: 'Step',
    btnReset: 'Reset Dust',
    speedLbl: 'Speed',
    secVisuals: '4. LIDAR & Heatmap',
    toggleLidar: 'LIDAR Laser View',
    toggleHeatmap: 'Coverage Heatmap',
    legDust: 'Dusty',
    legOnce: '1×',
    legTwice: '2×',
    legMulti: '3+×',
    secInsight: '5. Live Algorithm Insight',
    secLogs: '6. Benchmark Comparison',
    btnRecord: 'Record',
    btnClear: 'Clear',
    logsEmpty: 'Run an algorithm and click Record to compare coverage, steps, revisit rate, and battery.',
    stateReady: 'Ready',
    stateRunning: 'Cleaning',
    stateReturning: 'Returning',
    stateDocked: 'Docked 100%',
    stateCompleted: 'Completed',
    stateDepleted: 'Battery Empty',
    demoWhat: 'What is this',
    demoHow: 'How to play',
    demoPrev: '← Prev',
    demoNext: 'Next →',
    demoFinish: 'Finish',
    demoAuto: 'Auto-playing',
    demoPaused: 'Paused · Manual',
    demoStepFmt: (i, n) => `Step ${i} / ${n}`,
    metricCov: 'Cov',
    metricSteps: 'Steps',
    metricRev: 'Revisit',
    metricBat: 'Bat',
    insightIdle: 'Dust covers the hardwood floor! Click Start to watch the LIDAR turret scan furniture and paint the live heatmap.',
    insightRandom: (m) => `Random bounce uses zero memory, so its revisit rate climbs to ${m.revisitRate}% (orange/red tiles = wasted passes) while corners stay dusty.`,
    insightWall: (m) => `Wall following hugs walls and furniture edges tightly, leaving the room center untouched (coverage ${m.coverage}%).`,
    insightZigzag: (m) => `Zigzag boustrophedon sweeps in neat parallel rows with low revisits (${m.revisitRate}%) in open rooms, but dense obstacles break its rhythm.`,
    insightSmart: (m) => m.status === 'docked'
      ? `Smart LIDAR + BFS achieved ${m.coverage}% coverage and automatically returned to the dock with ${m.battery}% battery left!`
      : `LIDAR mapping + BFS frontier search always heads to the nearest dusty tile and crosses narrow doorways (coverage ${m.coverage}%).`,
  },
};

const DEMO_CONFIGS = [
  {
    roomId: 'living',
    algorithm: 'zigzag',
    steps: 14,
    view: 'overview',
    lidarOn: true,
    heatmapOn: true,
    zh: {
      title: '认识 3D 智能客厅与激光雷达机器人',
      what: '这是一间铺满微尘的 3D 现代客厅。扫地机器人顶部旋转的青色光扇就是 360° 激光雷达（LIDAR），射线撞到墙壁或家具就会亮起测距光点。',
      how: '留意左上角的覆盖率、总步数、重复清扫率与剩余电量——它们是评判扫地算法好坏的四大核心指标。',
    },
    en: {
      title: 'Meet the 3D Smart Living Room & LIDAR Bot',
      what: 'This cozy 3D living room is covered with dust motes. The spinning cyan laser fan on top of the robot is a 360° LIDAR scanner lighting up furniture hit points.',
      how: 'Watch the four top-left gauges—Coverage, Steps, Revisit Rate, and Battery—to judge how smart each cleaning algorithm is.',
    },
  },
  {
    roomId: 'living',
    algorithm: 'random',
    steps: 105,
    view: 'topdown',
    lidarOn: true,
    heatmapOn: true,
    zh: {
      title: '随机碰撞：为什么总在原地打转？',
      what: '随机碰撞算法没有地图记忆，撞到墙或沙发就随机换个方向。上帝热力图里大量橙红格子说明机器人反复清扫已经干净的区域。',
      how: '仔细对比绿色（1次清扫）与橙红色（多次重复）——盲目乱撞不仅遗漏角落，还会白白耗掉大量电量。',
    },
    en: {
      title: 'Random Bounce: Why Does It Loop So Much?',
      what: 'Random bounce keeps no map memory and turns randomly on every bump. All the orange and red tiles on the heatmap show repeated wasted passes.',
      how: 'Compare green tiles (cleaned once) with orange/red tiles (revisited 2–3+ times)—random wandering wastes battery and misses corners.',
    },
  },
  {
    roomId: 'living',
    algorithm: 'zigzag',
    steps: 86,
    view: 'overview',
    lidarOn: true,
    heatmapOn: true,
    zh: {
      title: '弓字规律清扫：整齐高效，重复率骤降',
      what: '弓字形（牛耕式）算法让机器人像割草机一样平行往返清扫。开阔客厅里几乎全是清脆的绿色格子，重复清扫率大幅下降！',
      how: '你稍后可以切到「餐桌迷宫」试试看：当满地都是椅腿障碍时，纯弓字算法就会频繁被打断。',
    },
    en: {
      title: 'Zigzag Sweep: Neat Rows & Far Fewer Revisits',
      what: 'Zigzag (boustrophedon) sweeps back and forth in parallel rows like a lawnmower, leaving crisp green coverage with very low revisit waste.',
      how: 'Later, try switching to the Dining Maze to see how dense chair legs interrupt a simple zigzag pattern.',
    },
  },
  {
    roomId: 'duplex',
    algorithm: 'smart',
    steps: 108,
    view: 'lidar',
    lidarOn: true,
    heatmapOn: true,
    zh: {
      title: '双房隔断 + 智能建图：激光雷达穿门全扫',
      what: '面对只有 1 格宽窄门洞的双房隔断，随机和弓字算法常常困在左室；而智能建图结合激光雷达与广度优先搜索（BFS），主动穿门奔向未清扫前沿！',
      how: '全部清扫完毕后，智能算法还会沿着最短路径自动返回绿色呼吸灯充电座。',
    },
    en: {
      title: 'Two-Room Partition + Smart LIDAR Mapping',
      what: 'With a single narrow doorway between rooms, random and zigzag get trapped in Room 1. Smart LIDAR + BFS spots the frontier, crosses the doorway, and cleans both rooms!',
      how: 'Once coverage reaches 100%, the smart algorithm computes the shortest path back to the glowing green charging dock.',
    },
  },
  {
    roomId: 'dining',
    algorithm: 'smart',
    steps: 42,
    view: 'overview',
    lidarOn: true,
    heatmapOn: true,
    zh: {
      title: '扫地算法实验室交给你！',
      what: '现在你已经掌握了四种经典路径规划策略的优缺点：没有万能的极简规则，算法必须匹配房间结构。',
      how: '在三种户型里切换不同算法点击「开始清扫」，跑完后点「记录成绩」，打造你的算法对比排行榜吧！',
    },
    en: {
      title: 'The Robo-Vacuum Lab Is Yours!',
      what: 'You have seen all four classic coverage strategies in action—great algorithms must match the geometry of the room.',
      how: 'Switch floor plans and chips, click Start, and hit Record after each run to build your own benchmark leaderboard!',
    },
  },
];

// =========================================================================
// App State & Elements
// =========================================================================
let config = normalizeConfig();
let sim = createSimulation({ roomId: config.roomId, algorithm: config.algorithm, seed: DEFAULT_SEED });
let logs = [];
let running = false;
let currentView = 'overview';
let panelOpen = false;
let stepIntervalId = null;

// Demo state
let demoActive = false;
let demoPaused = false;
let demoStep = 0;
let demoTimer = null;
let demoSnapshot = null;

const testedAlgos = new Set([config.algorithm]);
const audio = createVacuumAudio();

const el = {
  canvas: document.getElementById('vacuumScene'),
  nogl: document.getElementById('nogl'),
  demoBtn: document.getElementById('demoBtn'),
  demoBtnIcon: document.getElementById('demoBtnIcon'),
  demoBtnLabel: document.getElementById('demoBtnLabel'),
  soundBtn: document.getElementById('soundBtn'),
  themeBtn: document.getElementById('themeBtn'),
  langBtn: document.getElementById('langBtn'),
  panelToggleBtn: document.getElementById('panelToggleBtn'),
  panel: document.getElementById('controlPanel'),
  panelBackdrop: document.getElementById('panelBackdrop'),
  hudCoverage: document.getElementById('hudCoverage'),
  hudSteps: document.getElementById('hudSteps'),
  hudRevisit: document.getElementById('hudRevisit'),
  hudBattery: document.getElementById('hudBattery'),
  hudStatusChip: document.getElementById('hudStatusChip'),
  runStateBadge: document.getElementById('runStateBadge'),
  runBtn: document.getElementById('runBtn'),
  stepBtn: document.getElementById('stepBtn'),
  resetBtn: document.getElementById('resetBtn'),
  lidarToggle: document.getElementById('lidarToggle'),
  heatmapToggle: document.getElementById('heatmapToggle'),
  insightText: document.getElementById('insightText'),
  recordBtn: document.getElementById('recordBtn'),
  clearLogsBtn: document.getElementById('clearLogsBtn'),
  logList: document.getElementById('logList'),
  demoCard: document.getElementById('demoCard'),
  demoBadge: document.getElementById('demoBadge'),
  demoStatus: document.getElementById('demoStatus'),
  demoCloseBtn: document.getElementById('demoCloseBtn'),
  demoDots: document.getElementById('demoDots'),
  demoTitle: document.getElementById('demoTitle'),
  demoWhat: document.getElementById('demoWhat'),
  demoHow: document.getElementById('demoHow'),
  demoPrevBtn: document.getElementById('demoPrevBtn'),
  demoNextBtn: document.getElementById('demoNextBtn'),
};

function getLang() {
  return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'zh';
}

function setLang(lang) {
  localStorage.setItem(LANG_KEY, lang);
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
}

function getTheme() {
  return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
}

function setTheme(theme) {
  localStorage.setItem(THEME_KEY, theme);
  document.documentElement.dataset.theme = theme;
}

function t(key) {
  const dict = I18N[getLang()] || I18N.zh;
  return dict[key] ?? key;
}

function roomLabel(roomId) {
  if (roomId === 'dining') return t('roomDining');
  if (roomId === 'duplex') return t('roomDuplex');
  return t('roomLiving');
}

function algoLabel(algo) {
  if (algo === 'random') return t('algoRandom');
  if (algo === 'wall') return t('algoWall');
  if (algo === 'smart') return t('algoSmart');
  return t('algoZigzag');
}

function loadSaved() {
  setLang(getLang());
  setTheme(getTheme());
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (raw) config = normalizeConfig(JSON.parse(raw));
  } catch { /* ignore */ }
  logs = deserializeLogs(localStorage.getItem(LOGS_KEY));
  sim = createSimulation({ roomId: config.roomId, algorithm: config.algorithm, seed: DEFAULT_SEED });
}

function persistConfig() {
  if (demoActive) return;
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(config));
  } catch { /* ignore */ }
}

function persistLogs() {
  if (demoActive) return;
  try {
    localStorage.setItem(LOGS_KEY, serializeLogs(logs));
  } catch { /* ignore */ }
}

function maybeCompleteCourse() {
  if (demoActive) return;
  if (testedAlgos.size >= 2 && window.KidsLab?.progress) {
    try {
      window.KidsLab.progress.complete('vacuum-lab');
    } catch { /* ignore */ }
  }
}

// =========================================================================
// 3D Scene Setup
// =========================================================================
const scene3d = createVacuumScene(el.canvas, {
  onUserInteract() {
    if (demoActive) exitDemo({ restore: false });
  },
});

if (!scene3d) {
  el.nogl.hidden = false;
}

// =========================================================================
// Simulation Runner
// =========================================================================
function stopRunner() {
  running = false;
  if (stepIntervalId) {
    clearInterval(stepIntervalId);
    stepIntervalId = null;
  }
}

function startRunner() {
  if (sim.status === 'docked' || sim.status === 'depleted' || sim.status === 'completed') {
    sim = createSimulation({ roomId: config.roomId, algorithm: config.algorithm, seed: DEFAULT_SEED });
    scene3d?.syncState(sim, { lidarOn: config.lidarOn, heatmapOn: config.heatmapOn, running: true, snap: true });
  }
  stopRunner();
  running = true;
  const intervalMs = config.speed === 4 ? 75 : config.speed === 2 ? 145 : 280;
  stepIntervalId = setInterval(() => {
    const prevCleaned = sim.cleanedCells;
    stepSimulation(sim);
    if (sim.lastBumped) {
      audio.playBump();
    } else {
      audio.playStep(sim.cleanedCells > prevCleaned);
    }
    if (sim.status === 'docked' || sim.status === 'completed' || sim.status === 'depleted') {
      stopRunner();
      if (sim.status === 'docked' || sim.status === 'completed') audio.playComplete();
      maybeCompleteCourse();
    }
    renderAll();
  }, intervalMs);
  renderAll();
}

function restartRunnerSpeedIfRunning() {
  if (running) startRunner();
}

function resetSimulation({ keepRunning = false } = {}) {
  const wasRunning = running;
  stopRunner();
  sim = createSimulation({ roomId: config.roomId, algorithm: config.algorithm, seed: DEFAULT_SEED });
  scene3d?.syncState(sim, { lidarOn: config.lidarOn, heatmapOn: config.heatmapOn, running: false, snap: true });
  if (keepRunning && wasRunning) {
    startRunner();
  } else {
    renderAll();
  }
}

// =========================================================================
// Guided Demo Controller (kidslab-3d compliant)
// =========================================================================
function clearDemoTimer() {
  if (demoTimer) {
    clearTimeout(demoTimer);
    demoTimer = null;
  }
}

function scheduleDemoAdvance() {
  clearDemoTimer();
  if (!demoActive || demoPaused) return;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (!demoActive || demoPaused) return;
      demoTimer = setTimeout(() => {
        if (!demoActive || demoPaused) return;
        if (demoStep < DEMO_CONFIGS.length - 1) {
          applyDemoStep(demoStep + 1, { manual: false });
        } else {
          exitDemo({ restore: true });
        }
      }, 7500);
    });
  });
}

function cloneSimState(s) {
  return {
    config: { ...config },
    steps: s.steps,
    roomId: s.roomId,
    algorithm: s.algorithm,
    seed: s.seed,
    view: currentView,
    panelOpen,
  };
}

function startDemo() {
  if (demoActive) return;
  stopRunner();
  demoSnapshot = cloneSimState(sim);
  demoActive = true;
  demoPaused = false;
  if (window.innerWidth <= 900) {
    panelOpen = false;
    renderDrawer();
  }
  applyDemoStep(0, { manual: false });
}

function applyDemoStep(index, { manual = false } = {}) {
  demoStep = Math.max(0, Math.min(DEMO_CONFIGS.length - 1, index));
  if (manual) {
    demoPaused = true;
    clearDemoTimer();
  }
  const cfg = DEMO_CONFIGS[demoStep];
  config = normalizeConfig({
    ...config,
    roomId: cfg.roomId,
    algorithm: cfg.algorithm,
    lidarOn: cfg.lidarOn,
    heatmapOn: cfg.heatmapOn,
  });
  sim = createSimulation({ roomId: cfg.roomId, algorithm: cfg.algorithm, seed: DEFAULT_SEED });
  advanceSteps(sim, cfg.steps);
  currentView = cfg.view;
  scene3d?.syncState(sim, { lidarOn: config.lidarOn, heatmapOn: config.heatmapOn, running: false, snap: true });
  scene3d?.setView(currentView);
  renderAll();
  renderDemoCard();
  if (!demoPaused) scheduleDemoAdvance();
}

function exitDemo({ restore = true } = {}) {
  if (!demoActive) return;
  clearDemoTimer();
  demoActive = false;
  demoPaused = false;
  el.demoCard.hidden = true;
  if (restore && demoSnapshot) {
    config = normalizeConfig(demoSnapshot.config);
    sim = createSimulation({
      roomId: demoSnapshot.roomId,
      algorithm: demoSnapshot.algorithm,
      seed: demoSnapshot.seed,
    });
    if (demoSnapshot.steps > 0) advanceSteps(sim, demoSnapshot.steps);
    currentView = demoSnapshot.view;
    panelOpen = demoSnapshot.panelOpen;
    scene3d?.syncState(sim, { lidarOn: config.lidarOn, heatmapOn: config.heatmapOn, running: false, snap: true });
    scene3d?.setView(currentView);
    renderDrawer();
  }
  demoSnapshot = null;
  renderAll();
  renderDemoButton();
}

function takeOverFromDemo() {
  if (demoActive) exitDemo({ restore: false });
}

// =========================================================================
// Rendering UI
// =========================================================================
function applyI18n() {
  document.title = t('pageTitle');
  document.querySelectorAll('[data-t]').forEach((node) => {
    const key = node.getAttribute('data-t');
    if (key) node.textContent = t(key);
  });
  el.langBtn.textContent = getLang() === 'zh' ? 'EN' : '中文';
  el.themeBtn.textContent = getTheme() === 'dark' ? '☀️' : '🌙';
  el.soundBtn.textContent = audio.isEnabled() ? '🔊' : '🔇';
  el.soundBtn.setAttribute('aria-pressed', String(audio.isEnabled()));
}

function renderDemoButton() {
  el.demoBtn.setAttribute('aria-pressed', String(demoActive));
  el.demoBtnIcon.textContent = demoActive ? '⏹' : '▶';
  el.demoBtnLabel.textContent = demoActive ? t('demoExit') : t('demoStart');
}

function renderDemoCard() {
  renderDemoButton();
  if (!demoActive) {
    el.demoCard.hidden = true;
    return;
  }
  el.demoCard.hidden = false;
  const lang = getLang();
  const stepCfg = DEMO_CONFIGS[demoStep];
  const copy = stepCfg[lang] || stepCfg.zh;
  el.demoBadge.textContent = t('demoStepFmt')(demoStep + 1, DEMO_CONFIGS.length);
  el.demoStatus.textContent = demoPaused ? t('demoPaused') : t('demoAuto');
  el.demoTitle.textContent = copy.title;
  el.demoWhat.textContent = copy.what;
  el.demoHow.textContent = copy.how;
  el.demoPrevBtn.disabled = demoStep === 0;
  el.demoNextBtn.textContent = demoStep === DEMO_CONFIGS.length - 1 ? t('demoFinish') : t('demoNext');

  const spans = el.demoDots.querySelectorAll('span');
  spans.forEach((span, idx) => {
    span.classList.toggle('is-now', idx === demoStep);
    span.classList.toggle('is-done', idx < demoStep);
  });
}

function renderDrawer() {
  el.panel.classList.toggle('is-open', panelOpen);
  el.panelBackdrop.hidden = !panelOpen;
  el.panelToggleBtn.setAttribute('aria-expanded', String(panelOpen));
}

function renderLogs() {
  el.logList.innerHTML = '';
  if (logs.length === 0) {
    const p = document.createElement('p');
    p.className = 'log-empty';
    p.textContent = t('logsEmpty');
    el.logList.appendChild(p);
    return;
  }
  for (const item of logs) {
    const row = document.createElement('div');
    row.className = 'log-item';
    const top = document.createElement('div');
    top.className = 'log-item__top';
    top.innerHTML = `<span>${roomLabel(item.roomId)} · ${algoLabel(item.algorithm)}</span><span>${item.coverage.toFixed(1)}%</span>`;
    const met = document.createElement('div');
    met.className = 'log-item__metrics';
    met.textContent = `${t('metricSteps')} ${item.steps} · ${t('metricRev')} ${item.revisitRate.toFixed(1)}% · ${t('metricBat')} ${item.battery}%`;
    row.appendChild(top);
    row.appendChild(met);
    el.logList.appendChild(row);
  }
}

function renderAll() {
  const m = computeMetrics(sim);

  el.hudCoverage.textContent = `${m.coverage.toFixed(1)}%`;
  el.hudSteps.textContent = String(m.steps);
  el.hudRevisit.textContent = `${m.revisitRate.toFixed(1)}%`;
  el.hudBattery.textContent = `${m.battery}%`;

  el.hudStatusChip.classList.remove('is-ok', 'is-warn', 'is-bad');
  if (m.battery <= 20) el.hudStatusChip.classList.add('is-bad');
  else if (m.battery <= 45) el.hudStatusChip.classList.add('is-warn');
  else el.hudStatusChip.classList.add('is-ok');

  // Run state badge
  el.runStateBadge.classList.remove('is-done', 'is-warn');
  if (m.status === 'docked') {
    el.runStateBadge.textContent = t('stateDocked');
    el.runStateBadge.classList.add('is-done');
  } else if (m.status === 'completed') {
    el.runStateBadge.textContent = t('stateCompleted');
    el.runStateBadge.classList.add('is-done');
  } else if (m.status === 'depleted') {
    el.runStateBadge.textContent = t('stateDepleted');
    el.runStateBadge.classList.add('is-warn');
  } else if (m.returning) {
    el.runStateBadge.textContent = t('stateReturning');
    el.runStateBadge.classList.add('is-warn');
  } else if (running) {
    el.runStateBadge.textContent = t('stateRunning');
  } else {
    el.runStateBadge.textContent = t('stateReady');
  }

  // Run button label
  el.runBtn.classList.toggle('is-running', running);
  el.runBtn.textContent = running ? `⏸ ${t('btnPause')}` : `▶ ${t('btnStart')}`;

  // Active buttons
  document.querySelectorAll('[data-room]').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.room === config.roomId);
  });
  document.querySelectorAll('[data-algo]').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.algo === config.algorithm);
  });
  document.querySelectorAll('[data-speed]').forEach((b) => {
    b.classList.toggle('is-active', Number(b.dataset.speed) === config.speed);
  });
  document.querySelectorAll('[data-view]').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.view === currentView);
  });

  el.lidarToggle.checked = config.lidarOn;
  el.heatmapToggle.checked = config.heatmapOn;

  // Dynamic scientific insight
  if (m.steps === 0) {
    el.insightText.textContent = t('insightIdle');
  } else if (config.algorithm === 'random') {
    el.insightText.textContent = t('insightRandom')(m);
  } else if (config.algorithm === 'wall') {
    el.insightText.textContent = t('insightWall')(m);
  } else if (config.algorithm === 'zigzag') {
    el.insightText.textContent = t('insightZigzag')(m);
  } else {
    el.insightText.textContent = t('insightSmart')(m);
  }

  renderLogs();
  scene3d?.syncState(sim, {
    lidarOn: config.lidarOn,
    heatmapOn: config.heatmapOn,
    running,
  });
}

// =========================================================================
// Event Listeners
// =========================================================================
el.demoBtn.addEventListener('click', () => {
  audio.playClick();
  if (demoActive) exitDemo({ restore: true });
  else startDemo();
});

el.demoCloseBtn.addEventListener('click', () => {
  audio.playClick();
  exitDemo({ restore: true });
});

el.demoPrevBtn.addEventListener('click', () => {
  audio.playClick();
  if (demoActive && demoStep > 0) applyDemoStep(demoStep - 1, { manual: true });
});

el.demoNextBtn.addEventListener('click', () => {
  audio.playClick();
  if (!demoActive) return;
  if (demoStep < DEMO_CONFIGS.length - 1) applyDemoStep(demoStep + 1, { manual: true });
  else exitDemo({ restore: true });
});

el.soundBtn.addEventListener('click', () => {
  audio.setEnabled(!audio.isEnabled());
  el.soundBtn.textContent = audio.isEnabled() ? '🔊' : '🔇';
  el.soundBtn.setAttribute('aria-pressed', String(audio.isEnabled()));
  if (audio.isEnabled()) audio.playClick();
});

el.themeBtn.addEventListener('click', () => {
  audio.playClick();
  const next = getTheme() === 'dark' ? 'light' : 'dark';
  setTheme(next);
  el.themeBtn.textContent = next === 'dark' ? '☀️' : '🌙';
  scene3d?.setTheme(next);
});

el.langBtn.addEventListener('click', () => {
  audio.playClick();
  setLang(getLang() === 'zh' ? 'en' : 'zh');
  applyI18n();
  renderAll();
  if (demoActive) renderDemoCard();
});

el.panelToggleBtn.addEventListener('click', () => {
  audio.playClick();
  panelOpen = !panelOpen;
  renderDrawer();
});

el.panelBackdrop.addEventListener('click', () => {
  panelOpen = false;
  renderDrawer();
});

document.querySelectorAll('[data-view]').forEach((btn) => {
  btn.addEventListener('click', () => {
    audio.playClick();
    takeOverFromDemo();
    currentView = btn.dataset.view;
    scene3d?.setView(currentView);
    renderAll();
  });
});

document.querySelectorAll('[data-room]').forEach((btn) => {
  btn.addEventListener('click', () => {
    audio.playClick();
    takeOverFromDemo();
    config.roomId = btn.dataset.room;
    persistConfig();
    resetSimulation();
  });
});

document.querySelectorAll('[data-algo]').forEach((btn) => {
  btn.addEventListener('click', () => {
    audio.playClick();
    takeOverFromDemo();
    config.algorithm = btn.dataset.algo;
    testedAlgos.add(config.algorithm);
    persistConfig();
    resetSimulation();
    maybeCompleteCourse();
  });
});

el.runBtn.addEventListener('click', () => {
  audio.playClick();
  takeOverFromDemo();
  if (running) {
    stopRunner();
    renderAll();
  } else {
    startRunner();
  }
});

el.stepBtn.addEventListener('click', () => {
  audio.playClick();
  takeOverFromDemo();
  stopRunner();
  const prevCleaned = sim.cleanedCells;
  stepSimulation(sim);
  if (sim.lastBumped) audio.playBump();
  else audio.playStep(sim.cleanedCells > prevCleaned);
  renderAll();
});

el.resetBtn.addEventListener('click', () => {
  audio.playClick();
  takeOverFromDemo();
  resetSimulation();
});

document.querySelectorAll('[data-speed]').forEach((btn) => {
  btn.addEventListener('click', () => {
    audio.playClick();
    takeOverFromDemo();
    config.speed = Number(btn.dataset.speed);
    persistConfig();
    restartRunnerSpeedIfRunning();
    renderAll();
  });
});

el.lidarToggle.addEventListener('change', () => {
  takeOverFromDemo();
  config.lidarOn = el.lidarToggle.checked;
  persistConfig();
  renderAll();
});

el.heatmapToggle.addEventListener('change', () => {
  takeOverFromDemo();
  config.heatmapOn = el.heatmapToggle.checked;
  persistConfig();
  renderAll();
});

el.recordBtn.addEventListener('click', () => {
  audio.playClick();
  takeOverFromDemo();
  const entry = createBenchmarkEntry(sim);
  logs = [entry, ...logs].slice(0, 8);
  persistLogs();
  renderLogs();
});

el.clearLogsBtn.addEventListener('click', () => {
  audio.playClick();
  logs = [];
  persistLogs();
  renderLogs();
});

// =========================================================================
// Boot
// =========================================================================
loadSaved();
applyI18n();
scene3d?.setTheme(getTheme());
scene3d?.syncState(sim, { lidarOn: config.lidarOn, heatmapOn: config.heatmapOn, running: false, snap: true });
scene3d?.setView(currentView);
renderAll();
renderDemoButton();
