import {
  THERMAL_BATHS,
  computeAirPhysics,
  createDefaultState,
  createLogSnapshot,
  deserializeLogs,
  normalizeState,
  pumpTire,
  releasePiston,
  serializeLogs,
  ventTire,
} from './model.mjs';
import { createAirGarageScene } from './scene.js';
import { createAirAudio } from './audio.js';

const STORAGE_STATE_KEY = 'kidslab.air-garage.state.v3';
const STORAGE_LOGS_KEY = 'kidslab.air-garage.logs.v3';
const LANG_KEY = 'kidslab.lang';
const THEME_KEY = 'kidslab.theme';

const $ = (id) => document.getElementById(id);

const I18N = {
  zh: {
    pageTitle: '🎈 空气车库 · KidsLab',
    back: '返回平台',
    title: '空气车库',
    demoStart: '完整演示',
    demoStop: '退出演示',
    demoAuto: '自动播放中',
    demoPaused: '已暂停 · 点下一步继续',
    demoTagWhat: '这是什么',
    demoTagPlay: '怎么玩',
    demoPrev: '上一步',
    demoNext: '下一步',
    demoFinish: '完成演示',
    drawerBtn: '操控台',
    noglTitle: '当前浏览器暂不支持 WebGL 3D',
    noglBody: '请使用最新版 Chrome、Edge 或 Safari 打开空气车库。',
    hudPressure: '当前气压',
    hudAtm: '相对大气压',
    hudCollision: '分子撞击率',
    hudStatusLbl: '气压状态',
    viewOverview: '车库全景',
    viewRig: '实验特写',
    viewMolecules: '分子微观',
    viewGauge: '气压表',
    secRig: '1. 选择 3D 气压实验台',
    rigPiston: '活塞压缩',
    rigTire: '轮胎打气',
    rigThermal: '热胀冷缩',
    toggleParticles: '微粒透视（显示高速撞击的空气分子）',
    secCtrl: '2. 实时操控台',
    btnSeal: '🔒 堵住气口',
    btnVent: '💨 拔掉塞子',
    lblVolume: '气缸体积（压缩活塞）',
    lblRebound: '弹性反推力',
    btnRebound: '⤴ 松手看活塞回弹',
    btnPump: '⬆️ 用力打气 (+1)',
    btnTireVent: '💨 放气阀',
    lblPumps: '已打气次数',
    lblInflation: '轮胎饱满度',
    bathIce: '❄️ 冰水 0°C',
    bathRoom: '🌡️ 室温 22°C',
    bathHot: '🔥 热水 85°C',
    lblTemp: '水浴温度',
    lblBalloonVol: '气球体积倍率',
    secDiag: '3. 科学气压诊断',
    secLogs: '4. 实验记录',
    saveLog: '记录本次',
    clearLog: '清空',
    logEmpty: '还没有实验记录，试试压缩活塞、打气或调温后点击“记录本次”。',
    pumpUnit: '次',
    tireWarnHigh: '⚠️ 已进入高压红区！继续充气会触发自动安全泄压阀，避免爆胎。',
    tireWarnRelief: '🛡️ 安全泄压阀已自动开启！气压已回落到安全骑行区间。',
    lblRigPiston: '透明大活塞压缩舱',
    lblRigTire: '自行车轮胎打气站',
    lblRigThermal: '热胀冷缩气球台',
    statuses: {
      piston_idle: {
        badge: '标准大气压',
        title: '密闭气缸处于 1 atm 平衡状态',
        body: '虽然看不见空气，但缸内满是不断乱撞的空气分子。试着拖动滑块向下压缩活塞，观察分子如何变密、气压表如何飙升！',
      },
      piston_compressed: {
        badge: '压缩升压中',
        title: '体积变小，空气分子撞击更频繁！',
        body: '堵住气口后，分子总数不变但活动空间缩小，单位面积内撞击缸壁的次数成倍增加（玻意耳定律 P ∝ 1/V）。点击“松手看活塞回弹”感受压缩空气的弹力！',
      },
      piston_high_pressure: {
        badge: '高压强弹性',
        title: '高压红区！压缩空气蕴含强大弹性反推力',
        body: '体积被压缩到不到三分之一，气压已超过 3 倍大气压！缸壁泛起橙红压力光晕，这就是气动工具和减震器的核心原理。',
      },
      piston_open_idle: {
        badge: '气口已打开',
        title: '塞子已拔掉，气缸与外界大气连通',
        body: '现在向下推活塞试试看：空气分子会从底部喷嘴呼啸跑出，气压表会不会上升呢？',
      },
      piston_vented: {
        badge: '放气无弹力',
        title: '空气跑出去了，气压维持 101.3 kPa！',
        body: '因为气口没堵住，压缩时空气分子直接从喷嘴逃逸，缸内分子密度不变，所以没有压缩弹力，松手活塞也不会回弹。',
      },
      tire_flat: {
        badge: '轮胎全瘪',
        title: '轮胎里只有 1 atm 的常压空气',
        body: '胎内外气压相等，支撑不住自行车重量。点击“用力打气”往内胎充进更多空气分子吧！',
      },
      tire_soft: {
        badge: '气压偏低',
        title: '轮胎正在鼓起来，但还偏软',
        body: '每按一次打气筒，就有更多空气分子涌入密闭内胎，分子撞击胎壁越来越频繁。继续打气到 6–12 次进入最佳骑行胎压！',
      },
      tire_optimal: {
        badge: '最佳骑行胎压',
        title: '轮胎饱满坚挺，弹性减震刚刚好！',
        body: '内胎分子密度适中，气压达到 2.5–4.1 atm，既能稳稳撑起车身，又保留了压缩空气的弹性缓冲。',
      },
      tire_overpressure: {
        badge: '高压警告红区',
        title: '胎压过高！请使用放气阀或注意安全泄压',
        body: '分子塞得太密，胎壁承受极大撞击力。继续打气将触发自动安全泄压阀保护轮胎，也可以点“放气阀”手动降压。',
      },
      thermal_room: {
        badge: '室温平衡 22°C',
        title: '室温下气球与烧瓶处于平衡状态',
        body: '试着把烧瓶浸入“热水 85°C”或“冰水 0°C”，看看空气分子运动快慢如何改变气球大小！',
      },
      thermal_cold: {
        badge: '遇冷收缩',
        title: '冰水降温：分子变慢，气球明显瘪缩！',
        body: '低温让空气分子热运动明显变慢（发光分子变成冰蓝色），撞击气球内壁的力度减弱，外界大气压把气球压小了。',
      },
      thermal_hot: {
        badge: '受热膨胀',
        title: '热水升温：分子飞奔，气球大幅鼓起！',
        body: '高温让空气分子获得更多动能、运动速度肉眼可见地加快（发光分子变橙红），猛烈撞击把气球撑得鼓鼓的（查理定律 V ∝ T）。',
      },
    },
    demoSteps: [
      {
        title: '认识 3D 空气车库与“看不见的空气分子”',
        what: '你眼前是透明大活塞压缩舱，缸内闪耀的小球代表肉眼看不见的空气分子，它们正以每秒数百米的速度不停撞击缸壁，产生约 101.3 kPa 的标准大气压。',
        play: '先看看右侧气压表稳稳指在 101 kPa；你也可以随时拖动画面旋转视角，或点击下一步看压缩实验。',
      },
      {
        title: '堵住气口压缩活塞：体积越小，气压越大',
        what: '现在底部红塞子堵住了气口，活塞把体积压到了 40%。空气分子跑不出去、挤在狭小空间里疯狂撞壁，气压飙升到 253 kPa，缸壁也泛起橙色压力光晕！',
        play: '等演示结束或现在拖动“气缸体积”滑块，再点“松手看活塞回弹”，就能亲眼看到压缩空气的强大弹力。',
      },
      {
        title: '打开放气阀对比：空气跑出去就没有弹力了',
        what: '同样压到 40% 体积，但我们拔掉了底部的塞子！空气分子从喷嘴呼啸逃逸，缸内分子不再拥挤，气压瞬间回到 101.3 kPa，松手也不会回弹。',
        play: '对比“堵住气口”与“拔掉塞子”两种模式，就能明白：只有密闭的空气被压缩时，才会产生气压和弹力。',
      },
      {
        title: '轮胎打气站：充进更多空气分子让轮胎鼓起来',
        what: '这里是自行车轮胎打气站！通过立式打气筒压入 8 筒空气后，内胎里的分子数量大幅增加、撞击更密集，轮胎变得饱满坚挺，气压表升到最佳骑行区间。',
        play: '点击“用力打气”听打气嗤嗤声并看轮胎鼓胀，也可以故意打到高压红区体验安全泄压阀，或点“放气阀”放气。',
      },
      {
        title: '热胀冷缩与自由探索',
        what: '最后是热胀冷缩实验台！烧瓶浸在 85°C 热水中，空气分子变成高速飞奔的橙红色小球，把气球撑得圆滚滚；若换成 0°C 冰水，分子变慢、气球立刻瘪缩。',
        play: '演示即将结束！自由切换三大实验台，试试拖动温度滑块、开关“微粒透视”，把你的对比数据存进“实验记录”吧。',
      },
    ],
  },
  en: {
    pageTitle: '🎈 Air Garage · KidsLab',
    back: 'Platform',
    title: 'Air Garage',
    demoStart: 'Guided Demo',
    demoStop: 'Exit Demo',
    demoAuto: 'Auto-playing',
    demoPaused: 'Paused · Click Next',
    demoTagWhat: 'What is this',
    demoTagPlay: 'How to play',
    demoPrev: 'Prev',
    demoNext: 'Next',
    demoFinish: 'Finish',
    drawerBtn: 'Controls',
    noglTitle: 'WebGL 3D is unavailable',
    noglBody: 'Please open Air Garage in a recent Chrome, Edge, or Safari browser.',
    hudPressure: 'Pressure',
    hudAtm: 'Relative Pressure',
    hudCollision: 'Collision Rate',
    hudStatusLbl: 'Status',
    viewOverview: 'Garage View',
    viewRig: 'Rig Close-up',
    viewMolecules: 'Molecules',
    viewGauge: 'Gauge',
    secRig: '1. Choose 3D Air Rig',
    rigPiston: 'Piston Rig',
    rigTire: 'Tire Pump',
    rigThermal: 'Thermal Lab',
    toggleParticles: 'Particle X-Ray (show bouncing air molecules)',
    secCtrl: '2. Live Controls',
    btnSeal: '🔒 Plug Port',
    btnVent: '💨 Open Vent',
    lblVolume: 'Cylinder Volume (Compress)',
    lblRebound: 'Elastic Rebound Force',
    btnRebound: '⤴ Release & Watch Rebound',
    btnPump: '⬆️ Pump Air (+1)',
    btnTireVent: '💨 Release Valve',
    lblPumps: 'Pump Strokes',
    lblInflation: 'Tire Fullness',
    bathIce: '❄️ Ice 0°C',
    bathRoom: '🌡️ Room 22°C',
    bathHot: '🔥 Hot 85°C',
    lblTemp: 'Water Bath Temp',
    lblBalloonVol: 'Balloon Volume Ratio',
    secDiag: '3. Scientific Diagnosis',
    secLogs: '4. Lab Log',
    saveLog: 'Save Run',
    clearLog: 'Clear',
    logEmpty: 'No entries yet. Compress, pump, or heat air and click "Save Run".',
    pumpUnit: 'x',
    tireWarnHigh: '⚠️ High-pressure red zone! Pumping further triggers the safety relief valve.',
    tireWarnRelief: '🛡️ Safety relief valve popped! Pressure dropped back to the safe riding zone.',
    lblRigPiston: 'Glass Piston Rig',
    lblRigTire: 'Bicycle Tire Pump Station',
    lblRigThermal: 'Thermal Expansion Rig',
    statuses: {
      piston_idle: {
        badge: '1 atm Standard',
        title: 'Sealed cylinder balanced at 101.3 kPa',
        body: 'Invisible air molecules constantly bounce off the walls. Drag the volume slider down to compress them and watch the 3D gauge climb!',
      },
      piston_compressed: {
        badge: 'Compressed',
        title: 'Smaller volume means faster wall collisions!',
        body: 'With the port plugged, the same molecules crowd into less space (Boyle’s Law P ∝ 1/V). Click Release to watch the piston spring back!',
      },
      piston_high_pressure: {
        badge: 'High Pressure',
        title: 'Red Zone! Huge elastic rebound force stored',
        body: 'Compressed below a third of its volume, pressure exceeds 3 atm and the glass glows coral-orange — just like pneumatic tools.',
      },
      piston_open_idle: {
        badge: 'Vent Open',
        title: 'Stopper removed — open to outside air',
        body: 'Push the piston down now: air molecules escape through the brass nozzle instead of building up pressure.',
      },
      piston_vented: {
        badge: 'Vented (No Spring)',
        title: 'Air escaped — pressure stays at 101.3 kPa!',
        body: 'Because the vent is open, molecules flow out during compression so density stays constant and there is zero rebound force.',
      },
      tire_flat: {
        badge: 'Flat Tire',
        title: 'Only 1 atm ambient air inside the tube',
        body: 'With equal pressure inside and out, the tire is flat. Click Pump Air to pack more molecules into the inner tube!',
      },
      tire_soft: {
        badge: 'Underinflated',
        title: 'Filling up, still a bit soft',
        body: 'Each pump stroke forces more molecules into the sealed tube. Keep pumping to 6–12 strokes for optimal riding firmness.',
      },
      tire_optimal: {
        badge: 'Optimal Tire PSI',
        title: 'Plump, firm, and ready to ride!',
        body: 'Balanced molecular density (2.5–4.1 atm) supports the bicycle while giving bouncy air-cushion shock absorption.',
      },
      tire_overpressure: {
        badge: 'Overpressure',
        title: 'High-pressure red zone — vent or watch relief valve',
        body: 'Too many molecules are slamming the tire walls. Use the release valve, or the built-in safety relief valve will protect the tire.',
      },
      thermal_room: {
        badge: 'Room Temp 22°C',
        title: 'Flask and balloon balanced at room temperature',
        body: 'Switch to Hot 85°C or Ice 0°C to see how molecular speed expands or shrinks the latex balloon!',
      },
      thermal_cold: {
        badge: 'Cold Contraction',
        title: 'Ice bath: slower molecules, shrinking balloon!',
        body: 'Cooling slows the molecules down (glowing icy blue), reducing wall impacts so outside air squeezes the balloon smaller.',
      },
      thermal_hot: {
        badge: 'Heat Expansion',
        title: 'Hot bath: zipping molecules inflate the balloon!',
        body: 'Heating boosts molecular kinetic energy (glowing orange-red), pushing the elastic balloon much larger (Charles’s Law V ∝ T).',
      },
    },
    demoSteps: [
      {
        title: 'Meet the 3D Air Garage & Invisible Molecules',
        what: 'This glass piston rig shows glowing spheres representing invisible air molecules bouncing off the walls to create 101.3 kPa atmospheric pressure.',
        play: 'Check the brass 3D gauge pointing near 101 kPa. Drag anywhere to orbit, or click Next to compress the air.',
      },
      {
        title: 'Plug & Compress: Less Volume, Higher Pressure',
        what: 'With the red stopper sealing the nozzle, compressing to 40% volume crowds the molecules together so pressure jumps to 253 kPa!',
        play: 'Try dragging the volume slider yourself and hitting Release to watch the compressed air bounce the piston back.',
      },
      {
        title: 'Open the Vent: Escaping Air Has No Spring',
        what: 'At the same 40% volume with the stopper pulled out, molecules rush out of the nozzle and pressure drops straight back to 101.3 kPa.',
        play: 'Compare Plug Port vs Open Vent to see why only trapped air builds elastic compression force.',
      },
      {
        title: 'Tire Pump Station: Packing In More Molecules',
        what: 'Pumping 8 strokes into the bicycle tire packs far more molecules into the tube, plumping up the tire into the optimal riding pressure zone.',
        play: 'Click Pump Air to watch the 3D pump stroke and molecules multiply, or use the release valve to let air out.',
      },
      {
        title: 'Thermal Expansion & Free Exploration',
        what: 'In the 85°C hot bath, air molecules zip rapidly in orange-red and inflate the latex balloon; in 0°C ice water they slow down and the balloon shrinks.',
        play: 'Demo complete! Switch freely among all 3 rigs, toggle Particle X-Ray, and save your measurements to the Lab Log.',
      },
    ],
  },
};

const DEMO_CONFIGS = [
  { view: 'overview',  state: { rig: 'piston', pistonVolumePct: 100, pistonSealed: true, particleView: true } },
  { view: 'rig',       state: { rig: 'piston', pistonVolumePct: 40,  pistonSealed: true, particleView: true } },
  { view: 'molecules', state: { rig: 'piston', pistonVolumePct: 40,  pistonSealed: false, particleView: true } },
  { view: 'rig',       state: { rig: 'tire',   tirePumps: 8,         particleView: true } },
  { view: 'overview',  state: { rig: 'thermal', temperatureC: 85,    particleView: true } },
];

// =========================================================================
// App State & Persistence
// =========================================================================
let state = createDefaultState();
let logs = [];
let currentView = 'overview';
let panelOpen = false;
let safetyRelievedNotice = false;
let exploredRigs = new Set(['piston']);

let demoActive = false;
let demoStep = 0;
let demoPaused = false;
let demoTimer = null;
let demoPreSnapshot = null;

function getLang() {
  const saved = localStorage.getItem(LANG_KEY);
  return saved === 'en' ? 'en' : 'zh';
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

function loadSaved() {
  setLang(getLang());
  setTheme(getTheme());
  try {
    const raw = localStorage.getItem(STORAGE_STATE_KEY);
    if (raw) state = normalizeState(JSON.parse(raw));
  } catch { /* ignore */ }
  logs = deserializeLogs(localStorage.getItem(STORAGE_LOGS_KEY));
  exploredRigs.add(state.rig);
}

function persistState() {
  if (demoActive) return;
  try {
    localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(state));
  } catch { /* ignore */ }
}

function persistLogs() {
  try {
    localStorage.setItem(STORAGE_LOGS_KEY, serializeLogs(logs));
  } catch { /* ignore */ }
}

function markProgressIfReady() {
  if (demoActive) return;
  if (exploredRigs.size >= 3 && window.KidsLab?.progress) {
    try {
      window.KidsLab.progress.complete('air-garage');
    } catch { /* ignore */ }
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
  // Double rAF before scheduling 7.5s timer so 3D frame settles cleanly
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

function startDemo() {
  if (demoActive) return;
  demoPreSnapshot = {
    state: { ...state },
    view: currentView,
    panelOpen,
    safetyRelievedNotice,
  };
  demoActive = true;
  demoPaused = false;
  safetyRelievedNotice = false;
  // Auto-collapse mobile drawer when guided demo begins
  if (window.innerWidth <= 900) {
    panelOpen = false;
    renderPanelDrawer();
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
  state = normalizeState({ ...state, ...cfg.state });
  currentView = cfg.view;
  scene3d?.setView(currentView);
  if (demoStep === 2) scene3d?.triggerVentPuff();
  if (demoStep === 3) scene3d?.triggerPump();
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
    safetyRelievedNotice = demoPreSnapshot.safetyRelievedNotice;
    scene3d?.setView(currentView);
    renderPanelDrawer();
  } else {
    persistState();
  }
  demoPreSnapshot = null;
  renderAll();
  renderDemoCard();
}

function handoverIfDemo() {
  if (demoActive) exitDemo({ restore: false });
}

// =========================================================================
// Initialize 3D Scene & Audio
// =========================================================================
loadSaved();
const audio = createAirAudio();
const scene3d = createAirGarageScene($('airScene'), {
  onInteract: () => handoverIfDemo(),
});
if (!scene3d) {
  $('nogl').hidden = false;
}

// =========================================================================
// UI Rendering
// =========================================================================
function renderPanelDrawer() {
  $('panel').classList.toggle('is-open', panelOpen);
  $('panelToggleBtn').setAttribute('aria-expanded', String(panelOpen));
}

function renderDemoCard() {
  const card = $('demoCard');
  const btn = $('demoBtn');
  btn.setAttribute('aria-pressed', String(demoActive));
  $('demoBtnIcon').textContent = demoActive ? '⏹' : '▶';
  $('demoBtnLabel').textContent = demoActive ? t('demoStop') : t('demoStart');

  if (!demoActive) {
    card.hidden = true;
    return;
  }
  card.hidden = false;
  const lang = getLang();
  const steps = I18N[lang].demoSteps;
  const stepData = steps[demoStep];
  $('demoBadge').textContent = lang === 'zh'
    ? `步骤 ${demoStep + 1} / ${steps.length}`
    : `Step ${demoStep + 1} / ${steps.length}`;
  $('demoTitle').textContent = stepData.title;
  $('demoWhat').textContent = stepData.what;
  $('demoPlay').textContent = stepData.play;
  $('demoStatus').textContent = demoPaused ? t('demoPaused') : t('demoAuto');

  const dots = $('demoDots').children;
  for (let i = 0; i < dots.length; i++) {
    dots[i].classList.toggle('is-done', i < demoStep);
    dots[i].classList.toggle('is-active', i === demoStep);
  }
  $('demoPrevBtn').disabled = demoStep === 0;
  $('demoNextBtn').textContent = demoStep === steps.length - 1 ? t('demoFinish') : t('demoNext');
}

function renderLogs() {
  $('logCount').textContent = String(logs.length);
  const list = $('logList');
  list.innerHTML = '';
  if (logs.length === 0) {
    const li = document.createElement('li');
    li.className = 'log-empty';
    li.textContent = t('logEmpty');
    list.appendChild(li);
    return;
  }
  const dict = I18N[getLang()] || I18N.zh;
  for (const entry of logs) {
    const li = document.createElement('li');
    li.className = 'log-item';
    const rigLabel = entry.rig === 'piston'
      ? dict.rigPiston
      : entry.rig === 'tire'
        ? dict.rigTire
        : dict.rigThermal;
    const left = document.createElement('span');
    left.textContent = `${rigLabel} · ${entry.detail}`;
    const right = document.createElement('b');
    right.textContent = `${entry.pressureKpa} kPa`;
    li.append(left, right);
    list.appendChild(li);
  }
}

function renderAll() {
  const result = computeAirPhysics(state);
  const dict = I18N[getLang()] || I18N.zh;
  const { piston, tire, thermal, active } = result;

  // HUD
  $('hudPressure').textContent = `${active.pressureKpa.toFixed(1)} kPa`;
  $('hudAtm').textContent = `${active.pressureAtm.toFixed(2)} atm · ${active.pressurePsi.toFixed(1)} PSI`;
  $('hudCollision').textContent = `${active.collisionRate.toFixed(2)}×`;

  const statusInfo = dict.statuses[active.statusKey] || dict.statuses.piston_idle;
  $('hudStatus').textContent = statusInfo.badge;
  const toneClass = `is-${active.tone}`;
  const chip = $('hudStatusChip');
  chip.classList.remove('is-ok', 'is-warn', 'is-bad');
  chip.classList.add(toneClass);

  // Rig tabs & visibility
  document.querySelectorAll('[data-rig]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.rig === state.rig);
  });
  $('ctrlPiston').hidden = state.rig !== 'piston';
  $('ctrlTire').hidden = state.rig !== 'tire';
  $('ctrlThermal').hidden = state.rig !== 'thermal';
  $('toggleParticles').checked = state.particleView;

  // Piston controls
  $('sealBtn').classList.toggle('is-active', state.pistonSealed);
  $('ventBtn').classList.toggle('is-active', !state.pistonSealed);
  $('pistonSlider').value = String(state.pistonVolumePct);
  $('pistonVolVal').textContent = `${piston.volumePct}%`;
  $('pistonForceVal').textContent = `${piston.reboundForceN.toFixed(1)} N`;
  $('reboundBtn').disabled = !state.pistonSealed || state.pistonVolumePct >= 100;

  // Tire controls
  $('tirePumpVal').textContent = `${tire.pumps} ${dict.pumpUnit}`;
  $('tireInflVal').textContent = `${tire.inflationPct}%`;
  const warnEl = $('tireWarn');
  if (safetyRelievedNotice) {
    warnEl.hidden = false;
    warnEl.textContent = dict.tireWarnRelief;
  } else if (tire.overpressure) {
    warnEl.hidden = false;
    warnEl.textContent = dict.tireWarnHigh;
  } else {
    warnEl.hidden = true;
  }

  // Thermal controls
  document.querySelectorAll('[data-bath]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.bath === thermal.bathKey);
  });
  $('tempSlider').value = String(state.temperatureC);
  $('tempVal').textContent = `${thermal.tempC} °C`;
  $('balloonVolVal').textContent = `${thermal.balloonVolumeRatio.toFixed(2)}×`;

  // View preset pills
  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.view === currentView);
  });

  // Diagnosis card
  const diag = $('diagCard');
  diag.classList.remove('is-ok', 'is-warn', 'is-bad');
  diag.classList.add(toneClass);
  $('diagTitle').textContent = statusInfo.title;
  $('diagBody').textContent = statusInfo.body;

  scene3d?.applyResult(result);
  markProgressIfReady();
}

function renderChrome() {
  const lang = getLang();
  const dict = I18N[lang] || I18N.zh;
  document.title = dict.pageTitle;
  document.querySelectorAll('[data-t]').forEach((el) => {
    const key = el.dataset.t;
    if (dict[key]) el.textContent = dict[key];
  });
  $('langBtn').textContent = lang === 'zh' ? 'EN' : '中文';
  const theme = getTheme();
  $('themeBtn').textContent = theme === 'dark' ? '☀️' : '🌙';
  $('soundBtn').textContent = audio.enabled ? '🔊' : '🔇';
  $('soundBtn').setAttribute('aria-pressed', String(audio.enabled));

  scene3d?.setTheme(theme);
  scene3d?.setLabels({
    piston: dict.lblRigPiston,
    tire: dict.lblRigTire,
    thermal: dict.lblRigThermal,
  });
  renderAll();
  renderLogs();
  renderDemoCard();
}

// =========================================================================
// Event Listeners
// =========================================================================
$('demoBtn').addEventListener('click', () => {
  if (demoActive) exitDemo({ restore: true });
  else startDemo();
});
$('demoCloseBtn').addEventListener('click', () => exitDemo({ restore: true }));
$('demoPrevBtn').addEventListener('click', () => {
  if (demoStep > 0) applyDemoStep(demoStep - 1, { manual: true });
});
$('demoNextBtn').addEventListener('click', () => {
  if (demoStep < DEMO_CONFIGS.length - 1) applyDemoStep(demoStep + 1, { manual: true });
  else exitDemo({ restore: true });
});

$('soundBtn').addEventListener('click', () => {
  audio.setEnabled(!audio.enabled);
  renderChrome();
});
$('themeBtn').addEventListener('click', () => {
  setTheme(getTheme() === 'dark' ? 'light' : 'dark');
  renderChrome();
});
$('langBtn').addEventListener('click', () => {
  setLang(getLang() === 'zh' ? 'en' : 'zh');
  renderChrome();
});
$('panelToggleBtn').addEventListener('click', () => {
  panelOpen = !panelOpen;
  renderPanelDrawer();
});

// Camera views
document.querySelectorAll('[data-view]').forEach((btn) => {
  btn.addEventListener('click', () => {
    handoverIfDemo();
    currentView = btn.dataset.view;
    scene3d?.setView(currentView);
    renderAll();
  });
});

// Rig switching
document.querySelectorAll('[data-rig]').forEach((btn) => {
  btn.addEventListener('click', () => {
    handoverIfDemo();
    state = normalizeState({ ...state, rig: btn.dataset.rig });
    exploredRigs.add(state.rig);
    safetyRelievedNotice = false;
    persistState();
    renderAll();
  });
});

// Particle X-Ray toggle
$('toggleParticles').addEventListener('change', (e) => {
  handoverIfDemo();
  state = normalizeState({ ...state, particleView: e.target.checked });
  persistState();
  renderAll();
});

// Rig 1: Piston events
$('sealBtn').addEventListener('click', () => {
  handoverIfDemo();
  state = normalizeState({ ...state, rig: 'piston', pistonSealed: true });
  persistState();
  renderAll();
});
$('ventBtn').addEventListener('click', () => {
  handoverIfDemo();
  state = normalizeState({ ...state, rig: 'piston', pistonSealed: false });
  scene3d?.triggerVentPuff();
  audio.playVent();
  persistState();
  renderAll();
});
$('pistonSlider').addEventListener('input', (e) => {
  handoverIfDemo();
  state = normalizeState({ ...state, rig: 'piston', pistonVolumePct: Number(e.target.value) });
  if (!state.pistonSealed) {
    scene3d?.triggerVentPuff();
  }
  persistState();
  renderAll();
});
$('reboundBtn').addEventListener('click', () => {
  handoverIfDemo();
  const res = releasePiston(state);
  state = res.state;
  if (res.rebounded) {
    scene3d?.triggerRebound();
    audio.playRebound();
  }
  persistState();
  renderAll();
});

// Rig 2: Tire events
$('pumpBtn').addEventListener('click', () => {
  handoverIfDemo();
  const res = pumpTire(state);
  state = res.state;
  safetyRelievedNotice = res.relieved;
  scene3d?.triggerPump();
  if (res.relieved) {
    audio.playVent();
  } else {
    audio.playPump();
    if (state.tirePumps >= 13) audio.playAlert();
  }
  persistState();
  renderAll();
});
$('tireVentBtn').addEventListener('click', () => {
  handoverIfDemo();
  state = ventTire(state, 3);
  safetyRelievedNotice = false;
  audio.playVent();
  persistState();
  renderAll();
});

// Rig 3: Thermal events
document.querySelectorAll('[data-bath]').forEach((btn) => {
  btn.addEventListener('click', () => {
    handoverIfDemo();
    const nextTemp = THERMAL_BATHS[btn.dataset.bath] ?? 22;
    state = normalizeState({ ...state, rig: 'thermal', temperatureC: nextTemp });
    audio.playWarmth(nextTemp >= 50);
    persistState();
    renderAll();
  });
});
$('tempSlider').addEventListener('input', (e) => {
  handoverIfDemo();
  state = normalizeState({ ...state, rig: 'thermal', temperatureC: Number(e.target.value) });
  persistState();
  renderAll();
});

// Logs
$('saveLogBtn').addEventListener('click', () => {
  handoverIfDemo();
  const result = computeAirPhysics(state);
  logs = [createLogSnapshot(result), ...logs].slice(0, 12);
  persistLogs();
  renderLogs();
});
$('clearLogBtn').addEventListener('click', () => {
  handoverIfDemo();
  logs = [];
  persistLogs();
  renderLogs();
});

// Boot
renderChrome();
renderPanelDrawer();
