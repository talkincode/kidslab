import {
  STORAGE_KEY,
  TEST_MATERIAL_IDS,
  createDefaultState,
  deserializeState,
  evaluateCircuit,
  getMaterial,
  recordMaterialTest,
  serializeState,
} from './model.mjs';
import { createCircuitScene } from './scene.js';
import { createSoundEngine } from './audio.js';

const I18N = {
  zh: {
    pageTitle: '电工鼠实验室 · KidsLab',
    appTitle: '电工鼠实验室',
    appSub: '3D 创客电路台',
    backLabel: '返回平台',
    demoStart: '▶ 完整演示',
    demoExit: '⏹ 退出演示',
    demoWhatTag: '这是什么',
    demoPlayTag: '怎么玩',
    demoPrev: '← 上一步',
    demoNext: '下一步 →',
    demoDone: '完成自由探索 ✓',
    demoAutoHint: '自动推进中',
    demoPausedHint: '已暂停，点下一步继续',
    stepLabel: (n, total) => '步骤 ' + n + ' / ' + total,
    hudCurrentLabel: '电流',
    views: {
      overview: '实验台全景',
      bulbs: '灯泡特写',
      top: '俯视电路图',
      mouse: '电工鼠特写',
    },
    modeHeading: '电路模式',
    modes: {
      material: '🔎 材料测试',
      series: '🔗 串联双灯',
      parallel: '🔀 并联双灯',
    },
    powerHeading: '电池与总开关',
    flowLabel: '电流粒子',
    batteries: { 1: '1节 1.5V', 2: '2节 3.0V', 3: '3节 4.5V' },
    switchClosed: '⚡ 闸刀已合闸（点击断开）',
    switchOpen: '🔌 闸刀已断开（点击合闸）',
    materialHeading: '鳄鱼夹材料测试槽',
    materials: {
      copper: '🔑 铜钥匙',
      aluminum: '🥄 铝片',
      graphite: '✏️ 铅笔芯',
      saltwater: '🧪 食盐水',
      wood: '🪵 干木块',
      rubber: '🧽 橡皮擦',
      glass: '🧊 玻璃棒',
      wire: '〰️ 直连导线',
      short: '⚡ 短路旁路',
    },
    bulbsHeading: '灯泡拆装实验（模拟断路）',
    bulbAOn: '💡 灯泡 A：已拧紧',
    bulbAOff: '⭕ 灯泡 A：已拧松',
    bulbBOn: '💡 灯泡 B：已拧紧',
    bulbBOff: '⭕ 灯泡 B：已拧松',
    safetyHeading: '安全保险丝（2.5 A 保护）',
    fuseOk: '完好',
    fuseBlown: '已熔断',
    shortBtn: '⚡ 演示短路',
    replaceFuseBtn: '🔧 更换保险丝',
    meterHeading: '实时电路仪表',
    meterTotalLabel: '干路电流 I',
    meterBulbALabel: '灯泡 A',
    meterBulbBLabel: '灯泡 B',
    brightHigh: '明亮',
    brightMid: '柔和微亮',
    brightOff: '熄灭',
    unscrewed: '已拧松',
    logHeading: (n) => '材料导电记录 (' + n + '/' + TEST_MATERIAL_IDS.length + ')',
    clearLog: '清空',
    logEmpty: '合闸后把不同材料放进测试槽，会自动分类记录！',
    categories: {
      conductor: '良导体',
      weak: '弱导体',
      insulator: '绝缘体',
    },
    status: {
      active: '回路导通',
      open: '断路（电流 0）',
      insulator: '绝缘体阻断',
      blown: '保险丝熔断！',
    },
    explain: {
      blown: (peak) => '⚠️ 刚才发生短路，瞬时电流高达 ' + peak.toFixed(1) + ' A（超过 2.5 A），玻璃管保险丝立即熔断保护了电池！点「🔧 更换保险丝」恢复电路。',
      openSwitch: '闸刀开关处于断开状态，电路没有形成闭合回路，电流为 0 A，灯泡不亮。',
      openSeries: '串联电路只有一条通路，拧松任意一只灯泡就会让整条回路断开，两只灯泡同时熄灭！',
      openParallel: '两只灯泡都被拧松了，没有闭合支路，请至少拧紧一只灯泡。',
      openMaterial: '灯泡 A 已被拧松，回路断开，请重新拧紧灯泡 A。',
      insulator: (name) => name + '几乎没有自由移动的电荷，属于绝缘体，电流无法通过，灯泡不亮。',
      materialWeak: (name) => name + '属于弱导体，电阻较大，电流变小，小灯泡发出柔和微光。',
      materialGood: (name) => name + '属于良导体，电阻极小，闭合回路电流顺畅，小灯泡明亮发光！',
      seriesActive: '串联电路中两只灯泡首尾相连、平分电池电压，亮度比单灯暗；试试拧松灯泡 A 看看会发生什么！',
      parallelBoth: '并联电路中 A、B 各自独享电池电压，同样明亮，且干路电流等于两条支路电流之和！',
      parallelSingle: '并联电路各支路互不影响：拧松一只灯泡，另一只灯泡依然保持全亮！',
    },
  },
  en: {
    pageTitle: 'Electric Mouse Lab · KidsLab',
    appTitle: 'Electric Mouse Lab',
    appSub: '3D Maker Circuit Bench',
    backLabel: 'Back to Platform',
    demoStart: '▶ Guided Demo',
    demoExit: '⏹ Exit Demo',
    demoWhatTag: 'What is this',
    demoPlayTag: 'How to play',
    demoPrev: '← Prev',
    demoNext: 'Next →',
    demoDone: 'Explore Freely ✓',
    demoAutoHint: 'Auto-advancing',
    demoPausedHint: 'Paused — click Next',
    stepLabel: (n, total) => 'Step ' + n + ' / ' + total,
    hudCurrentLabel: 'Current',
    views: {
      overview: 'Bench Overview',
      bulbs: 'Bulbs Close-up',
      top: 'Top Schematic',
      mouse: 'Mouse Mascot',
    },
    modeHeading: 'Circuit Mode',
    modes: {
      material: '🔎 Material Test',
      series: '🔗 Series Bulbs',
      parallel: '🔀 Parallel Bulbs',
    },
    powerHeading: 'Battery & Knife Switch',
    flowLabel: 'Current Flow',
    batteries: { 1: '1× 1.5V', 2: '2× 3.0V', 3: '3× 4.5V' },
    switchClosed: '⚡ Switch Closed (Click to Open)',
    switchOpen: '🔌 Switch Open (Click to Close)',
    materialHeading: 'Alligator-Clip Material Slot',
    materials: {
      copper: '🔑 Copper Key',
      aluminum: '🥄 Aluminum Strip',
      graphite: '✏️ Graphite Pencil',
      saltwater: '🧪 Saltwater Cup',
      wood: '🪵 Dry Wood',
      rubber: '🧽 Rubber Eraser',
      glass: '🧊 Glass Rod',
      wire: '〰️ Direct Wire',
      short: '⚡ Short Bypass',
    },
    bulbsHeading: 'Bulb Socket Test (Open Circuit)',
    bulbAOn: '💡 Bulb A: Screwed In',
    bulbAOff: '⭕ Bulb A: Unscrewed',
    bulbBOn: '💡 Bulb B: Screwed In',
    bulbBOff: '⭕ Bulb B: Unscrewed',
    safetyHeading: 'Safety Fuse (2.5 A Protection)',
    fuseOk: 'Intact',
    fuseBlown: 'Blown',
    shortBtn: '⚡ Short-Circuit',
    replaceFuseBtn: '🔧 Replace Fuse',
    meterHeading: 'Live Circuit Telemetry',
    meterTotalLabel: 'Trunk Current I',
    meterBulbALabel: 'Bulb A',
    meterBulbBLabel: 'Bulb B',
    brightHigh: 'Bright',
    brightMid: 'Dim Glow',
    brightOff: 'Off',
    unscrewed: 'Unscrewed',
    logHeading: (n) => 'Conductivity Log (' + n + '/' + TEST_MATERIAL_IDS.length + ')',
    clearLog: 'Clear',
    logEmpty: 'Close the switch and test materials to log conductors vs. insulators!',
    categories: {
      conductor: 'Conductor',
      weak: 'Weak',
      insulator: 'Insulator',
    },
    status: {
      active: 'Closed Loop',
      open: 'Open Circuit (0 A)',
      insulator: 'Blocked by Insulator',
      blown: 'Fuse Blown!',
    },
    explain: {
      blown: (peak) => '⚠️ Short-circuit surge hit ' + peak.toFixed(1) + ' A (> 2.5 A)! The glass fuse melted immediately to protect the batteries. Click Replace Fuse.',
      openSwitch: 'The knife switch is open—without a closed loop, current is 0 A and the bulb stays off.',
      openSeries: 'Series circuits share one single path: unscrewing either bulb opens the whole loop so both go dark!',
      openParallel: 'Both bulbs are unscrewed. Screw in at least one bulb to complete a branch.',
      openMaterial: 'Bulb A is unscrewed, breaking the loop. Screw Bulb A back in.',
      insulator: (name) => name + ' has almost no free charges—it is an insulator that blocks current completely.',
      materialWeak: (name) => name + ' is a weak conductor with higher resistance, giving a gentle dim glow.',
      materialGood: (name) => name + ' is a great conductor with tiny resistance—electrons flow smoothly and the bulb shines bright!',
      seriesActive: 'In series, both bulbs split the battery voltage and glow dimmer. Try unscrewing Bulb A!',
      parallelBoth: 'In parallel, Bulb A and Bulb B each get full battery voltage and shine brightly—trunk current equals A + B!',
      parallelSingle: 'Parallel branches are independent: unscrewing one bulb leaves the other shining bright!',
    },
  },
};

const DEMO_STEPS = [
  {
    view: 'overview',
    patch: {
      mode: 'material',
      batteryCount: 2,
      switchClosed: true,
      bulbAInstalled: true,
      bulbBInstalled: true,
      materialId: 'copper',
      shortBypass: false,
      fuseIntact: true,
      showFlow: true,
    },
    zh: {
      title: '欢迎来到 3D 电工鼠实验室！',
      what: '护目镜电工鼠已经合上闸刀开关：3.0 V 电池、安全保险丝、铜钥匙与小灯泡组成完整闭合回路，发光电流粒子正顺着铜导线飞速流动！',
      play: '观察桌面上的 3D 元件与流动粒子，点击「下一步」测试绝缘体与弱导体。',
    },
    en: {
      title: 'Welcome to the 3D Electric Mouse Lab!',
      what: 'Our goggled Electric Mouse closed the knife switch: the 3.0 V battery, glass fuse, copper key, and bulb form a closed loop with glowing current particles!',
      play: 'Notice the glowing filament and moving particles, then click Next to test an insulator.',
    },
  },
  {
    view: 'bulbs',
    patch: {
      mode: 'material',
      batteryCount: 2,
      switchClosed: true,
      bulbAInstalled: true,
      materialId: 'rubber',
      shortBypass: false,
      fuseIntact: true,
      showFlow: true,
    },
    zh: {
      title: '导体 vs 绝缘体大检验！',
      what: '把鳄鱼夹里的铜钥匙换成粉蓝橡皮擦后，橡胶几乎没有自由电荷，发光粒子瞬间静止、灯泡立刻熄灭！如果换成铅笔芯（石墨）或食盐水，则会发出柔和微光。',
      play: '演示结束后你可以把 7 种材料全测一遍，自动生成「良导体 / 弱导体 / 绝缘体」记录表。',
    },
    en: {
      title: 'Conductors vs. Insulators Test!',
      what: 'Swapping the copper key for a rubber eraser stops current immediately because rubber is an insulator! Graphite or saltwater would produce a soft dim glow.',
      play: 'After the tour, test all 7 materials to fill your Conductivity Log automatically.',
    },
  },
  {
    view: 'top',
    patch: {
      mode: 'series',
      batteryCount: 2,
      switchClosed: true,
      bulbAInstalled: false,
      bulbBInstalled: true,
      shortBypass: false,
      fuseIntact: true,
      showFlow: true,
    },
    zh: {
      title: '串联双灯：平分电压，一灭全灭！',
      what: '切换到串联电路，A、B 两灯共用同一条路径。现在我们把灯泡 A 从灯座拧松了一点——整条回路立刻断开，虽然灯泡 B 完好无损，也跟着一起熄灭！',
      play: '稍后你可以拧紧灯泡 A，对比串联平分电压时的柔和亮度。',
    },
    en: {
      title: 'Series Circuit: Shared Path, One Out = All Out!',
      what: 'In series, Bulbs A and B share one loop. We just unscrewed Bulb A slightly—breaking the single path so Bulb B goes dark too!',
      play: 'Try screwing Bulb A back in later to compare series dimness against parallel.',
    },
  },
  {
    view: 'bulbs',
    patch: {
      mode: 'parallel',
      batteryCount: 2,
      switchClosed: true,
      bulbAInstalled: false,
      bulbBInstalled: true,
      shortBypass: false,
      fuseIntact: true,
      showFlow: true,
    },
    zh: {
      title: '并联双灯：独立支路，同样明亮！',
      what: '切到并联电路，A 和 B 各走一条独立支路！即使灯泡 A 保持拧松，支路 B 依然独享电池电压保持全亮；两灯都拧紧时，干路电流正好等于 A + B 两条支路之和。',
      play: '家里的电灯就是并联接法，关掉客厅灯不会让卧室灯熄灭！',
    },
    en: {
      title: 'Parallel Circuit: Independent & Equally Bright!',
      what: 'In parallel, each bulb has its own branch! Even with Bulb A unscrewed, Bulb B stays bright at full voltage; with both on, trunk current equals A + B.',
      play: 'That is why household lights are wired in parallel!',
    },
  },
  {
    view: 'overview',
    patch: {
      mode: 'material',
      batteryCount: 2,
      switchClosed: true,
      bulbAInstalled: true,
      materialId: 'copper',
      shortBypass: true,
      fuseIntact: false,
      lastBlowCurrent: 5.45,
      showFlow: true,
    },
    triggerSpark: true,
    zh: {
      title: '短路警报与小小电工挑战！',
      what: '红色旁路线直接绕过灯泡接通电池正负极，瞬时电流暴涨至 5.5 A（超过 2.5 A）！玻璃管保险丝瞬间熔断切断电路，电工鼠立刻竖起耳朵捂头提醒安全。',
      play: '点「完成自由探索」或「🔧 更换保险丝」，自由测完 7 种材料，还可以点右上角 🌙 体验夜间灯丝辉光！',
    },
    en: {
      title: 'Short-Circuit Alarm & Your Turn!',
      what: 'A bypass wire directly across the battery surged to 5.5 A (> 2.5 A)! The glass fuse blew instantly to keep the bench safe, alerting our Electric Mouse.',
      play: 'Click Explore Freely or Replace Fuse, test all 7 materials, and try 🌙 Night Filament mode!',
    },
  },
];

// ---- App State ----
let lang = (() => {
  try { return localStorage.getItem('kidslab.lang') === 'en' ? 'en' : 'zh'; } catch { return 'zh'; }
})();
let theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
let currentView = 'overview';

function loadState() {
  try {
    return deserializeState(localStorage.getItem(STORAGE_KEY));
  } catch {
    return createDefaultState();
  }
}

let state = loadState();
let demoActive = false;
let demoStep = 0;
let demoPaused = false;
let demoTimer = null;
let demoSnapshot = null;

function saveState() {
  if (demoActive) return;
  try {
    localStorage.setItem(STORAGE_KEY, serializeState(state));
  } catch {}
}

// ---- DOM References ----
const $ = (id) => document.getElementById(id);
const sceneEl = $('circuitScene');
const controlPanel = $('controlPanel');
const panelToggleBtn = $('panelToggleBtn');
const demoBtn = $('demoBtn');
const demoCard = $('demoCard');
const demoBadge = $('demoBadge');
const demoDots = $('demoDots');
const demoTitle = $('demoTitle');
const demoWhatTag = $('demoWhatTag');
const demoWhat = $('demoWhat');
const demoPlayTag = $('demoPlayTag');
const demoPlay = $('demoPlay');
const demoPrevBtn = $('demoPrevBtn');
const demoNextBtn = $('demoNextBtn');
const demoCloseBtn = $('demoCloseBtn');
const demoHint = $('demoHint');
const soundBtn = $('soundBtn');
const themeBtn = $('themeBtn');
const langBtn = $('langBtn');
const switchBtn = $('switchBtn');
const flowToggle = $('flowToggle');
const materialSection = $('materialSection');
const bulbsSection = $('bulbsSection');
const bulbABtn = $('bulbABtn');
const bulbBBtn = $('bulbBBtn');
const fuseBadge = $('fuseBadge');
const shortBtn = $('shortBtn');
const replaceFuseBtn = $('replaceFuseBtn');
const clearLogBtn = $('clearLogBtn');
const materialLogList = $('materialLogList');

const sound = createSoundEngine();

const circuitScene = createCircuitScene(sceneEl, {
  onInteractComponent(target) {
    handoverFromDemo();
    if (target === 'switch') {
      toggleSwitch();
    } else if (target === 'bulbA') {
      toggleBulb('A');
    } else if (target === 'bulbB') {
      toggleBulb('B');
    } else if (target === 'fuse' && !state.fuseIntact) {
      replaceFuse();
    }
  },
});
circuitScene.setTheme(theme);

function t() {
  return I18N[lang] || I18N.zh;
}

function setView(presetName, instant = false) {
  currentView = presetName;
  circuitScene.setView(presetName, instant);
  document.querySelectorAll('.view-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.view === presetName);
  });
}

function evaluateAndCommit({ recordLog = false, playFx = false } = {}) {
  let evalResult = evaluateCircuit(state);

  // If closing/shorting triggers fuse blow, latch fuseIntact = false
  if (evalResult.wouldBlowFuse && state.fuseIntact) {
    state.fuseIntact = false;
    state.lastBlowCurrent = Number(evalResult.prospectiveCurrent.toFixed(2));
    circuitScene.triggerFuseSpark();
    if (playFx) sound.playFuseBlow();
    evalResult = evaluateCircuit(state);
  } else if (playFx) {
    if (evalResult.status === 'active') sound.playConduct();
    else if (evalResult.status === 'insulator') sound.playInsulator();
  }

  if (recordLog && !demoActive) {
    state.testedMaterials = recordMaterialTest(state.testedMaterials, evalResult);
  }

  saveState();
  circuitScene.applyState(state, evalResult, lang);
  renderUI(evalResult);
}

function formatBulbReadout(installed, voltage, brightness, visible) {
  const dict = t();
  if (!visible) return '—';
  if (!installed) return dict.unscrewed;
  if (brightness <= 0.02) return '0.0 V · ' + dict.brightOff;
  const tag = brightness >= 0.52 ? dict.brightHigh : dict.brightMid;
  return voltage.toFixed(1) + ' V · ' + tag;
}

function renderUI(evalResult) {
  const dict = t();
  document.title = dict.pageTitle;
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';

  $('appTitle').textContent = dict.appTitle;
  $('appSub').textContent = dict.appSub;
  $('backLink').setAttribute('aria-label', dict.backLabel);
  demoBtn.textContent = demoActive ? dict.demoExit : dict.demoStart;
  themeBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
  langBtn.textContent = lang === 'zh' ? 'EN' : '中文';
  soundBtn.textContent = sound.isEnabled() ? '🔊' : '🔇';
  soundBtn.setAttribute('aria-pressed', String(sound.isEnabled()));

  $('hudCurrentLabel').textContent = dict.hudCurrentLabel;
  $('hudVoltage').textContent = evalResult.batteryVoltage.toFixed(1) + ' V';
  $('hudCurrent').textContent = evalResult.totalCurrent.toFixed(2) + ' A';
  const hudStatus = $('hudStatus');
  hudStatus.textContent = dict.status[evalResult.status] || dict.status.open;
  hudStatus.classList.toggle('is-warn', evalResult.status === 'blown' || evalResult.status === 'insulator');

  document.querySelectorAll('.view-btn').forEach((btn) => {
    btn.textContent = dict.views[btn.dataset.view] || btn.dataset.view;
    btn.classList.toggle('is-active', btn.dataset.view === currentView);
  });

  $('modeHeading').textContent = dict.modeHeading;
  document.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.textContent = dict.modes[btn.dataset.mode];
    btn.classList.toggle('is-active', btn.dataset.mode === state.mode);
  });

  $('powerHeading').textContent = dict.powerHeading;
  $('flowLabel').textContent = dict.flowLabel;
  flowToggle.checked = state.showFlow !== false;

  document.querySelectorAll('[data-batteries]').forEach((btn) => {
    const n = Number(btn.dataset.batteries);
    btn.textContent = dict.batteries[n];
    btn.classList.toggle('is-active', n === state.batteryCount);
  });

  switchBtn.textContent = state.switchClosed ? dict.switchClosed : dict.switchOpen;
  switchBtn.classList.toggle('action-btn--on', state.switchClosed);

  // Material section vs Bulb B visibility
  materialSection.hidden = state.mode !== 'material';
  $('materialHeading').textContent = dict.materialHeading;
  document.querySelectorAll('[data-material]').forEach((btn) => {
    btn.textContent = dict.materials[btn.dataset.material];
    btn.classList.toggle('is-active', btn.dataset.material === state.materialId && !state.shortBypass);
  });

  $('bulbsHeading').textContent = dict.bulbsHeading;
  bulbABtn.textContent = state.bulbAInstalled ? dict.bulbAOn : dict.bulbAOff;
  bulbABtn.classList.toggle('is-installed', state.bulbAInstalled);
  bulbBBtn.hidden = state.mode === 'material';
  bulbBBtn.textContent = state.bulbBInstalled ? dict.bulbBOn : dict.bulbBOff;
  bulbBBtn.classList.toggle('is-installed', state.bulbBInstalled);

  $('safetyHeading').textContent = dict.safetyHeading;
  fuseBadge.textContent = state.fuseIntact ? dict.fuseOk : dict.fuseBlown;
  fuseBadge.classList.toggle('is-ok', state.fuseIntact);
  fuseBadge.classList.toggle('is-blown', !state.fuseIntact);
  shortBtn.textContent = dict.shortBtn;
  replaceFuseBtn.textContent = dict.replaceFuseBtn;
  replaceFuseBtn.disabled = state.fuseIntact;

  // Live meters
  $('meterHeading').textContent = dict.meterHeading;
  $('meterTotalLabel').textContent = dict.meterTotalLabel;
  $('meterBulbALabel').textContent = dict.meterBulbALabel;
  $('meterBulbBLabel').textContent = dict.meterBulbBLabel;
  $('readoutCurrent').textContent = evalResult.totalCurrent.toFixed(2) + ' A';
  $('readoutBulbA').textContent = formatBulbReadout(
    evalResult.bulbAInstalled,
    evalResult.bulbAVoltage,
    evalResult.bulbABrightness,
    true,
  );
  $('readoutBulbB').textContent = formatBulbReadout(
    evalResult.bulbBInstalled,
    evalResult.bulbBVoltage,
    evalResult.bulbBBrightness,
    state.mode !== 'material',
  );

  // Friendly status explanation
  let explain = '';
  const matLabel = dict.materials[evalResult.materialId] || evalResult.materialId;
  if (!evalResult.fuseIntact) {
    explain = dict.explain.blown(evalResult.prospectiveCurrent || state.lastBlowCurrent || 5.45);
  } else if (!evalResult.switchClosed) {
    explain = dict.explain.openSwitch;
  } else if (evalResult.mode === 'material') {
    if (!evalResult.bulbAInstalled) explain = dict.explain.openMaterial;
    else if (evalResult.status === 'insulator') explain = dict.explain.insulator(matLabel);
    else if (evalResult.materialCategory === 'weak') explain = dict.explain.materialWeak(matLabel);
    else explain = dict.explain.materialGood(matLabel);
  } else if (evalResult.mode === 'series') {
    explain = evalResult.status === 'active' ? dict.explain.seriesActive : dict.explain.openSeries;
  } else {
    if (!evalResult.bulbAInstalled && !evalResult.bulbBInstalled) explain = dict.explain.openParallel;
    else if (evalResult.bulbAInstalled && evalResult.bulbBInstalled) explain = dict.explain.parallelBoth;
    else explain = dict.explain.parallelSingle;
  }
  $('statusExplain').textContent = explain;

  // Conductivity log
  const tested = Array.isArray(state.testedMaterials) ? state.testedMaterials : [];
  $('logHeading').textContent = dict.logHeading(tested.length);
  clearLogBtn.textContent = dict.clearLog;
  materialLogList.innerHTML = '';
  if (tested.length === 0) {
    const li = document.createElement('li');
    li.className = 'log-empty';
    li.textContent = dict.logEmpty;
    materialLogList.appendChild(li);
  } else {
    tested.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'log-item';
      const nameSpan = document.createElement('span');
      nameSpan.textContent = (dict.materials[item.id] || item.id) + ' · ' + item.current.toFixed(2) + ' A';
      const tag = document.createElement('span');
      tag.className = 'cat-tag cat-tag--' + item.category;
      tag.textContent = dict.categories[item.category] || item.category;
      li.append(nameSpan, tag);
      materialLogList.appendChild(li);
    });
  }

  if (demoActive) {
    renderDemoCard();
  }
}

// ---- Actions ----
function toggleSwitch() {
  state.switchClosed = !state.switchClosed;
  sound.playSwitch(state.switchClosed);
  evaluateAndCommit({ recordLog: state.switchClosed, playFx: false });
}

function toggleBulb(which) {
  if (which === 'A') state.bulbAInstalled = !state.bulbAInstalled;
  else state.bulbBInstalled = !state.bulbBInstalled;
  sound.playSwitch(which === 'A' ? state.bulbAInstalled : state.bulbBInstalled);
  evaluateAndCommit({ recordLog: false, playFx: false });
}

function triggerShortCircuit() {
  state.switchClosed = true;
  state.shortBypass = true;
  evaluateAndCommit({ recordLog: false, playFx: true });
}

function replaceFuse() {
  state.fuseIntact = true;
  state.shortBypass = false;
  if (state.materialId === 'short') state.materialId = 'copper';
  state.lastBlowCurrent = 0;
  sound.playReplaceFuse();
  evaluateAndCommit({ recordLog: false, playFx: false });
}

// ---- 5-Step Guided Demo (kidslab-3d compliant) ----
function clearDemoTimer() {
  if (demoTimer) {
    clearTimeout(demoTimer);
    demoTimer = null;
  }
}

function scheduleDemoAutoAdvance() {
  clearDemoTimer();
  if (!demoActive || demoPaused || demoStep >= DEMO_STEPS.length - 1) return;
  // Double-rAF guard so timer starts only after visual frame settles
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (!demoActive || demoPaused || demoStep >= DEMO_STEPS.length - 1) return;
      demoTimer = setTimeout(() => {
        if (!demoActive || demoPaused) return;
        applyDemoStep(demoStep + 1, false);
      }, 7500);
    });
  });
}

function renderDemoCard() {
  const dict = t();
  const step = DEMO_STEPS[demoStep];
  const copy = step[lang] || step.zh;
  demoBadge.textContent = dict.stepLabel(demoStep + 1, DEMO_STEPS.length);
  demoTitle.textContent = copy.title;
  demoWhatTag.textContent = dict.demoWhatTag;
  demoWhat.textContent = copy.what;
  demoPlayTag.textContent = dict.demoPlayTag;
  demoPlay.textContent = copy.play;
  demoPrevBtn.textContent = dict.demoPrev;
  demoPrevBtn.disabled = demoStep === 0;
  demoNextBtn.textContent = demoStep === DEMO_STEPS.length - 1 ? dict.demoDone : dict.demoNext;
  demoHint.textContent = demoStep === DEMO_STEPS.length - 1
    ? ''
    : (demoPaused ? dict.demoPausedHint : dict.demoAutoHint);

  const dots = demoDots.querySelectorAll('span');
  dots.forEach((dot, idx) => {
    dot.classList.toggle('is-active', idx === demoStep);
    dot.classList.toggle('is-done', idx < demoStep);
  });
}

function applyDemoStep(index, pauseAuto = false) {
  demoStep = Math.max(0, Math.min(DEMO_STEPS.length - 1, index));
  if (pauseAuto) demoPaused = true;
  clearDemoTimer();

  const step = DEMO_STEPS[demoStep];
  state = {
    ...state,
    ...step.patch,
    testedMaterials: demoSnapshot ? demoSnapshot.state.testedMaterials : state.testedMaterials,
  };
  if (step.triggerSpark) {
    circuitScene.triggerFuseSpark();
  }
  setView(step.view, false);
  evaluateAndCommit({ recordLog: false, playFx: false });
  renderDemoCard();
  scheduleDemoAutoAdvance();
}

function startDemo() {
  if (demoActive) {
    exitDemo(true);
    return;
  }
  demoSnapshot = {
    state: deserializeState(serializeState(state)),
    view: currentView,
  };
  demoActive = true;
  demoPaused = false;
  demoStep = 0;

  // Auto-collapse mobile drawer so the demo card and 3D desk are completely clear
  controlPanel.classList.remove('is-open');
  panelToggleBtn.setAttribute('aria-expanded', 'false');

  demoCard.hidden = false;
  applyDemoStep(0, false);
}

function exitDemo(restoreSnapshot = true) {
  if (!demoActive) return;
  clearDemoTimer();
  demoActive = false;
  demoPaused = false;
  demoCard.hidden = true;

  if (restoreSnapshot && demoSnapshot) {
    state = demoSnapshot.state;
    setView(demoSnapshot.view, false);
  }
  demoSnapshot = null;
  evaluateAndCommit({ recordLog: false, playFx: false });
}

function handoverFromDemo() {
  if (!demoActive) return;
  // User took direct control: keep current circuit state & exit demo smoothly, preserving pre-demo log
  const preservedLog = demoSnapshot ? demoSnapshot.state.testedMaterials : [];
  clearDemoTimer();
  demoActive = false;
  demoPaused = false;
  demoCard.hidden = true;
  demoSnapshot = null;
  state.testedMaterials = preservedLog;
}

// ---- Event Bindings ----
demoBtn.addEventListener('click', () => {
  if (demoActive) exitDemo(true);
  else startDemo();
});
demoCloseBtn.addEventListener('click', () => exitDemo(true));
demoPrevBtn.addEventListener('click', () => {
  if (demoStep > 0) applyDemoStep(demoStep - 1, true);
});
demoNextBtn.addEventListener('click', () => {
  if (demoStep < DEMO_STEPS.length - 1) applyDemoStep(demoStep + 1, true);
  else exitDemo(true);
});

soundBtn.addEventListener('click', () => {
  sound.setEnabled(!sound.isEnabled());
  evaluateAndCommit({ recordLog: false, playFx: false });
});

themeBtn.addEventListener('click', () => {
  theme = theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('kidslab.theme', theme); } catch {}
  circuitScene.setTheme(theme);
  evaluateAndCommit({ recordLog: false, playFx: false });
});

langBtn.addEventListener('click', () => {
  lang = lang === 'zh' ? 'en' : 'zh';
  try { localStorage.setItem('kidslab.lang', lang); } catch {}
  evaluateAndCommit({ recordLog: false, playFx: false });
});

panelToggleBtn.addEventListener('click', () => {
  const next = !controlPanel.classList.contains('is-open');
  controlPanel.classList.toggle('is-open', next);
  panelToggleBtn.setAttribute('aria-expanded', String(next));
});

document.querySelectorAll('.view-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    setView(btn.dataset.view, false);
  });
});

document.querySelectorAll('[data-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    handoverFromDemo();
    state.mode = btn.dataset.mode;
    state.shortBypass = false;
    evaluateAndCommit({ recordLog: false, playFx: false });
  });
});

document.querySelectorAll('[data-batteries]').forEach((btn) => {
  btn.addEventListener('click', () => {
    handoverFromDemo();
    state.batteryCount = Number(btn.dataset.batteries);
    evaluateAndCommit({ recordLog: false, playFx: false });
  });
});

switchBtn.addEventListener('click', () => {
  handoverFromDemo();
  toggleSwitch();
});

flowToggle.addEventListener('change', () => {
  handoverFromDemo();
  state.showFlow = flowToggle.checked;
  evaluateAndCommit({ recordLog: false, playFx: false });
});

document.querySelectorAll('[data-material]').forEach((btn) => {
  btn.addEventListener('click', () => {
    handoverFromDemo();
    state.mode = 'material';
    state.shortBypass = false;
    state.materialId = btn.dataset.material;
    evaluateAndCommit({ recordLog: true, playFx: true });
  });
});

bulbABtn.addEventListener('click', () => {
  handoverFromDemo();
  toggleBulb('A');
});

bulbBBtn.addEventListener('click', () => {
  handoverFromDemo();
  toggleBulb('B');
});

shortBtn.addEventListener('click', () => {
  handoverFromDemo();
  triggerShortCircuit();
});

replaceFuseBtn.addEventListener('click', () => {
  handoverFromDemo();
  replaceFuse();
});

clearLogBtn.addEventListener('click', () => {
  state.testedMaterials = [];
  evaluateAndCommit({ recordLog: false, playFx: false });
});

// Initial render
setView('overview', true);
evaluateAndCommit({ recordLog: false, playFx: false });
