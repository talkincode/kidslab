import { createWeatherAudio } from './audio.js';
import {
  PRESETS,
  computeAtmosphere,
  createSnapshot,
  normalizeParams,
} from './model.mjs';
import { createCloudScene } from './scene.js';

const STORAGE_LOG_KEY = 'kidslab.cloud-factory.logs';
const DEMO_AUTO_MS = 7500;

const I18N = {
  zh: {
    doc: '☁️ 云朵工厂 · KidsLab',
    back: '返回平台',
    title: '云朵工厂',
    nogl: '浏览器暂时跑不了 3D 气象实验台，请换一个支持 WebGL 的浏览器再试。',
    panelBtn: '实验台',
    demoStart: '完整演示',
    demoExit: '退出演示',
    demoCloseAria: '关闭演示',
    demoStepBadge: (n, total) => '步骤 ' + n + ' / ' + total,
    tagWhat: '这是什么',
    tagPlay: '怎么玩',
    demoPrev: '上一步',
    demoNext: '下一步',
    demoFinish: '完成演示',
    demoAuto: '自动推进中',
    demoPaused: '已手动暂停自动推进',
    hudCloud: '主要云型',
    hudPrecip: '降水形态',
    hudLcl: '成云高度 LCL',
    hudFreeze: '0°C 冻结层',
    hudDew: '露点温度',
    viewOverview: '全景视角',
    viewCoast: '海岸水汽',
    viewCloud: '云层剖面',
    viewMountain: '山坡抬升',
    secPresets: '1. 天气场景预设',
    preCumulus: '☀️ 淡积云',
    preStratus: '🌫️ 海岸层云',
    preCirrus: '🌬️ 高空卷云',
    preStorm: '⛈️ 积雨云雷暴',
    preSnow: '❄️ 山地暴雪',
    secControls: '2. 气象参数调节',
    lblTemp: '地表温度 / 日照',
    lblHumidity: '海面湿度 / 水汽',
    lblAloft: '5 km 高空温度',
    lblWind: '海风与山坡抬升',
    lblNuclei: '海盐 / 尘埃凝结核',
    nucleiOn: '已开启',
    nucleiOff: '已关闭',
    nucleiHintOn: '海盐与尘埃微粒提供附着表面，水汽升至 LCL 即可迅速凝结成云滴。',
    nucleiHintOff: '无凝结核！即使空气过饱和，纯净水汽也很难自发凝结出云团。',
    secTelemetry: '3. 水循环实时读数',
    mEvap: '蒸发速率',
    mConv: '对流强度',
    mCov: '天空云量',
    mBaseTemp: '云底温度',
    mLapse: '降温梯度',
    secLog: '4. 气象实验记录',
    recordBtn: '记录快照',
    clearBtn: '清空',
    logEmpty: '还没有记录。调出一种典型天气后点「记录快照」对比参数吧！',
    rulerLow: '低云',
    rulerMid: '中云',
    rulerHigh: '高云',
    cloudNames: {
      clear: '晴空无云',
      cumulus: '淡积云 (Cumulus)',
      stratus: '层云 (Stratus)',
      cirrus: '卷云 (Cirrus)',
      cumulonimbus: '积雨云 (Cumulonimbus)',
    },
    precipNames: {
      none: '无降水',
      drizzle: '毛毛雨',
      shower: '阵雨 / 雷阵雨',
      snow: '降雪 / 暴雪',
      hail: '雷阵雨与冰雹',
    },
    coachBlocked: '关闭了凝结核！水汽在空中已过饱和，却缺少海盐/尘埃抓手，试着打开「凝结核」开关看云团瞬间出现！',
    coachStorm: '强对流积雨云成型！暖湿空气剧烈抬升撞上冷高空，顶部摊成铁砧并触发闪电与强降水。',
    coachSnow: '地表与高空都在 0°C 冻结层附近，云中冰晶来不及融化，化作漫天飞雪落向山坡。',
    coachCirrus: '地面较干而高空严寒，水汽在 8–10 km 高空凝华成纤细的冰晶卷云，不会落到地面。',
    coachStratus: '高空较稳、对流偏弱，湿润海风在低空铺开平缓的层云，湿润时飘起细密毛毛雨。',
    coachCumulus: '阳光加热海面升起水汽，到达抬升凝结高度 LCL 后聚成洁白蓬松的淡积云！',
    coachClear: '空气偏干，水汽尚未达到凝结条件；调高海面湿度或加强海风，看看云朵怎么诞生。',
    demoSteps: [
      {
        title: '1. 认识 3D 水循环微缩沙盘与蒸发',
        what: '左侧是阳光照耀的海洋，中间是海岸草地与汇流小河，右侧是分层山脉；蓝色淡点是受热升腾的水汽，右侧竖尺标出 0–12 km 海拔。',
        play: '拖动画面自由旋转，或调高「地表温度 / 日照」滑块，看太阳升高、海面蒸发速率加快。',
      },
      {
        title: '2. 凝结核的秘密：为什么纯净空气难成云',
        what: '现在海面湿度高达 88%，但关闭了「海盐 / 尘埃凝结核」。没有微小颗粒作附着表面，水汽即使过饱和也几乎凝不成云！',
        play: '点击右侧「海盐 / 尘埃凝结核」开关切回「已开启」，观察金色微粒把水汽瞬间凝结成洁白积云。',
      },
      {
        title: '3. 地形抬升与迎风坡 / 雨影区',
        what: '强劲海风推着湿润空气沿山脉迎风坡向上爬升、绝热降温，在抬升凝结高度（蓝色 LCL 线）成云致雨，而山后背风坡保持干燥。',
        play: '拖动「海风与山坡抬升」滑块，或切换「海岸层云 / 高空卷云」预设，对比低云、中云与高云高度差。',
      },
      {
        title: '4. 强对流积雨云、闪电与冻结层降水',
        what: '高温高湿遇上严寒高空，强烈对流冲破 10 km 形成高耸砧状积雨云，内部电荷分离劈出闪电，冰粒上下翻滚裹冰落下冰雹！',
        play: '点「山地暴雪」把地表降到 0°C 冻结层以下看飞雪，或打开顶部喇叭听雨声与雷声。',
      },
      {
        title: '5. 气象实验挑战交给你！',
        what: '你已经掌握蒸发、LCL 凝结高度、凝结核、地形抬升与冻结层五大气象密码，所有云雨雪雹都是同一台水循环机器的作品。',
        play: '自由调节参数造出你的专属天气，点「记录快照」保存多组对照实验数据！',
      },
    ],
  },
  en: {
    doc: '☁️ Cloud Factory · KidsLab',
    back: 'Back',
    title: 'Cloud Factory',
    nogl: 'Your browser cannot run the 3D meteorology lab right now. Please try a WebGL-enabled browser.',
    panelBtn: 'Lab',
    demoStart: 'Guided Demo',
    demoExit: 'Exit Demo',
    demoCloseAria: 'Close demo',
    demoStepBadge: (n, total) => 'Step ' + n + ' / ' + total,
    tagWhat: 'What it is',
    tagPlay: 'How to play',
    demoPrev: 'Prev',
    demoNext: 'Next',
    demoFinish: 'Finish',
    demoAuto: 'Auto-advancing',
    demoPaused: 'Auto-advance paused',
    hudCloud: 'Cloud Type',
    hudPrecip: 'Precipitation',
    hudLcl: 'Cloud Base (LCL)',
    hudFreeze: '0°C Freezing',
    hudDew: 'Dew Point',
    viewOverview: 'Overview',
    viewCoast: 'Coast Vapor',
    viewCloud: 'Cloud Base',
    viewMountain: 'Slope Lift',
    secPresets: '1. Weather Presets',
    preCumulus: '☀️ Cumulus',
    preStratus: '🌫️ Stratus',
    preCirrus: '🌬️ Cirrus',
    preStorm: '⛈️ Thunderstorm',
    preSnow: '❄️ Mountain Snow',
    secControls: '2. Atmosphere Controls',
    lblTemp: 'Surface Temp / Sun',
    lblHumidity: 'Ocean Humidity',
    lblAloft: '5 km Aloft Temp',
    lblWind: 'Sea Breeze & Lift',
    lblNuclei: 'Sea-Salt / Dust Nuclei',
    nucleiOn: 'ON',
    nucleiOff: 'OFF',
    nucleiHintOn: 'Tiny sea-salt and dust particles give water vapor a surface to condense into cloud droplets.',
    nucleiHintOff: 'No nuclei! Even supersaturated vapor struggles to condense into clouds without tiny particles.',
    secTelemetry: '3. Water-Cycle Telemetry',
    mEvap: 'Evaporation',
    mConv: 'Convection',
    mCov: 'Cloud Cover',
    mBaseTemp: 'Cloud Base Temp',
    mLapse: 'Lapse Rate',
    secLog: '4. Experiment Log',
    recordBtn: 'Save Snapshot',
    clearBtn: 'Clear',
    logEmpty: 'No snapshots yet. Dial in a weather pattern and click Save Snapshot to compare.',
    rulerLow: 'Low',
    rulerMid: 'Mid',
    rulerHigh: 'High',
    cloudNames: {
      clear: 'Clear Sky',
      cumulus: 'Cumulus',
      stratus: 'Stratus',
      cirrus: 'Cirrus',
      cumulonimbus: 'Cumulonimbus',
    },
    precipNames: {
      none: 'None',
      drizzle: 'Drizzle',
      shower: 'Rain Shower',
      snow: 'Snowfall',
      hail: 'Thunderstorm & Hail',
    },
    coachBlocked: 'Condensation nuclei are OFF! Moisture is supersaturated yet cannot form clouds—toggle Nuclei ON to watch clouds appear.',
    coachStorm: 'Towering Cumulonimbus! Warm moist air rockets into frigid air aloft, forming an anvil top with lightning and heavy precipitation.',
    coachSnow: 'Temperatures sit below the 0°C freezing level, so ice crystals reach the mountain slopes as snow.',
    coachCirrus: 'Dry surface air and frigid upper skies form wispy ice-crystal Cirrus clouds at 8–10 km with no ground rain.',
    coachStratus: 'Stable upper air spreads moist sea breeze into a flat low Stratus blanket with gentle drizzle.',
    coachCumulus: 'Sun-warmed ocean vapor rises and cools to the LCL, condensing into puffy white Cumulus clouds!',
    coachClear: 'Air is too dry for condensation. Raise ocean humidity or sea-breeze lift to grow clouds.',
    demoSteps: [
      {
        title: '1. Explore the 3D Water-Cycle Diorama',
        what: 'Sun warms the ocean on the left, sending translucent water vapor skyward across the coastal meadow toward the mountain range and 0–12 km altitude ruler.',
        play: 'Drag to orbit the 3D cutaway or raise Surface Temp to watch the sun climb and evaporation accelerate.',
      },
      {
        title: '2. The Secret of Condensation Nuclei',
        what: 'Humidity is a steamy 88%, yet Sea-Salt / Dust Nuclei are turned OFF. Pure vapor has nothing to cling to, so clouds barely form!',
        play: 'Click the Sea-Salt / Dust Nuclei switch to turn it ON and watch golden particles instantly spark puffy clouds.',
      },
      {
        title: '3. Orographic Lift & Rain Shadow',
        what: 'Strong sea breezes push moist air up the windward mountain slope to cool adiabatically past the blue LCL line, leaving the far leeward valley dry.',
        play: 'Slide Sea Breeze & Lift or try the Stratus and Cirrus presets to compare low, mid, and high cloud bands.',
      },
      {
        title: '4. Cumulonimbus Storms, Lightning & Snow',
        what: 'Hot humid air under frigid skies unleashes deep convection up past 10 km, building an anvil storm cloud with lightning bolts and hail!',
        play: 'Try Mountain Snow to drop below the 0°C freezing level, or toggle the top sound icon for rain and thunder.',
      },
      {
        title: '5. Your Turn to Run the Sky!',
        what: 'Evaporation, LCL, condensation nuclei, mountain lift, and the 0°C freezing level drive every cloud, raindrop, snowflake, and hailstone.',
        play: 'Mix your own atmosphere settings and click Save Snapshot to build a weather comparison log!',
      },
    ],
  },
};

const DEMO_CONFIGS = [
  { params: { temp: 28, humidity: 66, aloftTemp: -10, wind: 42, nuclei: true }, view: 'coast' },
  { params: { temp: 26, humidity: 88, aloftTemp: -12, wind: 48, nuclei: false }, view: 'cloud' },
  { params: { temp: 17, humidity: 80, aloftTemp: -4, wind: 86, nuclei: true }, view: 'mountain' },
  { params: { temp: 34, humidity: 92, aloftTemp: -24, wind: 75, nuclei: true }, view: 'overview' },
  { params: { ...PRESETS.sunnyCumulus }, view: 'overview' },
];

const $ = (id) => document.getElementById(id);
const desktopQuery = window.matchMedia('(min-width: 860px)');

function getLang() {
  return document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';
}
function t(key, ...args) {
  const dict = I18N[getLang()] || I18N.zh;
  const val = dict[key];
  return typeof val === 'function' ? val(...args) : val;
}

// State
let params = normalizeParams(PRESETS.sunnyCumulus);
let currentView = 'overview';
let panelOpen = desktopQuery.matches;
let logs = [];
let logSeq = 1;

// Demo state
let demoActive = false;
let demoStep = 0;
let demoAutoPaused = false;
let demoTimer = null;
let demoRaf1 = 0;
let demoRaf2 = 0;
let preDemoSnapshot = null;

// Load persisted logs safely
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_LOG_KEY) || '[]');
  if (Array.isArray(saved)) {
    logs = saved.slice(0, 12);
    logSeq = logs.reduce((m, item) => Math.max(m, Number(item.id) || 0), 0) + 1;
  }
} catch { /* ignore private mode */ }

const audio = createWeatherAudio();

let scene3d = null;
try {
  scene3d = createCloudScene($('cloudScene'), {
    onLightning: () => audio.playThunder(),
    onUserInteract: () => handoverDemo(),
  });
} catch {
  $('nogl').hidden = false;
}

function saveLogs() {
  try {
    localStorage.setItem(STORAGE_LOG_KEY, JSON.stringify(logs));
  } catch { /* ignore */ }
}

function applyPanel() {
  const panel = $('panel');
  panel.classList.toggle('is-open', panelOpen);
  $('panelToggleBtn').setAttribute('aria-expanded', String(panelOpen));
  const inset = desktopQuery.matches ? 344 : 0;
  scene3d?.setRightInset(inset);
}

function setActiveView(viewName, { user = false } = {}) {
  if (user) handoverDemo();
  currentView = viewName;
  scene3d?.setView(viewName);
  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.view === viewName);
  });
}

function coachText(atm) {
  if (atm.suppressedByNoNuclei) return t('coachBlocked');
  if (atm.cloudType === 'cumulonimbus') return t('coachStorm');
  if (atm.precipType === 'snow') return t('coachSnow');
  if (atm.cloudType === 'cirrus') return t('coachCirrus');
  if (atm.cloudType === 'stratus') return t('coachStratus');
  if (atm.cloudType === 'cumulus') return t('coachCumulus');
  return t('coachClear');
}

function matchPresetId(p) {
  for (const [id, pre] of Object.entries(PRESETS)) {
    if (
      pre.temp === p.temp &&
      pre.humidity === p.humidity &&
      pre.aloftTemp === p.aloftTemp &&
      pre.wind === p.wind &&
      pre.nuclei === p.nuclei
    ) {
      return id;
    }
  }
  return null;
}

function renderAll() {
  const atm = computeAtmosphere(params);
  const dict = I18N[getLang()] || I18N.zh;

  // HUD
  $('hudCloud').textContent = dict.cloudNames[atm.cloudType] || atm.cloudType;
  $('hudPrecip').textContent = dict.precipNames[atm.precipType] || atm.precipType;
  $('hudLcl').textContent = atm.lclKm.toFixed(1) + ' km';
  $('hudFreeze').textContent = atm.freezingLevelKm.toFixed(1) + ' km';
  $('hudDew').textContent = atm.dewPoint.toFixed(1) + ' °C';
  $('coach').textContent = coachText(atm);

  // Sliders & values
  $('tempRange').value = String(params.temp);
  $('tempVal').textContent = params.temp + ' °C';
  $('humidityRange').value = String(params.humidity);
  $('humidityVal').textContent = params.humidity + '%';
  $('aloftRange').value = String(params.aloftTemp);
  $('aloftVal').textContent = params.aloftTemp + ' °C';
  $('windRange').value = String(params.wind);
  $('windVal').textContent = params.wind + '%';

  // Nuclei switch
  const nBtn = $('nucleiBtn');
  nBtn.classList.toggle('is-on', params.nuclei);
  nBtn.setAttribute('aria-pressed', String(params.nuclei));
  nBtn.textContent = t(params.nuclei ? 'nucleiOn' : 'nucleiOff');
  $('nucleiHint').textContent = t(params.nuclei ? 'nucleiHintOn' : 'nucleiHintOff');

  // Preset highlights
  const activePreset = matchPresetId(params);
  document.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.preset === activePreset);
  });

  // Telemetry meters
  $('evapBar').style.width = atm.evapRate + '%';
  $('evapVal').textContent = atm.evapRate + '%';
  $('convBar').style.width = atm.convection + '%';
  $('convVal').textContent = atm.convection + '%';
  const covPct = Math.round(atm.cloudCoverage * 100);
  $('covBar').style.width = covPct + '%';
  $('covVal').textContent = covPct + '%';
  $('cloudBaseTempVal').textContent = atm.cloudBaseTemp.toFixed(1) + ' °C';
  $('lapseVal').textContent = atm.lapseRate.toFixed(1) + ' °C/km';

  // 3D scene & audio
  scene3d?.update(atm);
  audio.updateWeather(atm);
  return atm;
}

function renderLogs() {
  const dict = I18N[getLang()] || I18N.zh;
  $('logCount').textContent = String(logs.length);
  const ul = $('logList');
  ul.innerHTML = '';
  if (logs.length === 0) {
    const li = document.createElement('li');
    li.className = 'log-empty';
    li.textContent = t('logEmpty');
    ul.appendChild(li);
    return;
  }
  for (const item of logs) {
    const li = document.createElement('li');
    li.className = 'log-item';
    const cloudTxt = dict.cloudNames[item.cloudType] || item.cloudType;
    const precipTxt = dict.precipNames[item.precipType] || item.precipType;
    const nucTxt = item.nuclei ? t('nucleiOn') : t('nucleiOff');
    li.textContent = '#' + item.id + ' · ' + cloudTxt + ' / ' + precipTxt
      + ' (' + item.temp + '°C, ' + item.humidity + '%, ' + item.wind + '%, ' + nucTxt + ')';
    ul.appendChild(li);
  }
}

// =========================================================================
// 5-Step Guided Demo (kidslab-3d standard, anti-race double-rAF)
// =========================================================================
function clearDemoTimers() {
  if (demoTimer) {
    clearTimeout(demoTimer);
    demoTimer = null;
  }
  if (demoRaf1) {
    cancelAnimationFrame(demoRaf1);
    demoRaf1 = 0;
  }
  if (demoRaf2) {
    cancelAnimationFrame(demoRaf2);
    demoRaf2 = 0;
  }
}

function renderDemoCard() {
  const btn = $('demoBtn');
  btn.setAttribute('aria-pressed', String(demoActive));
  $('demoBtnIcon').textContent = demoActive ? '⏹' : '▶';
  $('demoBtnLabel').textContent = t(demoActive ? 'demoExit' : 'demoStart');

  const card = $('demoCard');
  card.hidden = !demoActive;
  if (!demoActive) return;

  const steps = t('demoSteps');
  const s = steps[demoStep] || steps[0];
  $('demoBadge').textContent = t('demoStepBadge', demoStep + 1, steps.length);
  $('demoTitle').textContent = s.title;
  $('demoWhat').textContent = s.what;
  $('demoPlay').textContent = s.play;
  $('demoCloseBtn').setAttribute('aria-label', t('demoCloseAria'));
  $('demoStatus').textContent = t(demoAutoPaused ? 'demoPaused' : 'demoAuto');
  $('demoPrevBtn').disabled = demoStep <= 0;
  $('demoNextBtn').textContent = demoStep >= steps.length - 1 ? t('demoFinish') : t('demoNext');

  const dots = $('demoDots').children;
  for (let i = 0; i < dots.length; i++) {
    dots[i].classList.toggle('is-active', i === demoStep);
    dots[i].classList.toggle('is-done', i < demoStep);
  }
}

function scheduleDemoAdvance() {
  clearDemoTimers();
  if (!demoActive || demoAutoPaused) return;
  const total = DEMO_CONFIGS.length;
  if (demoStep >= total - 1) return;

  // Wait two animation frames so WebGL renders before starting countdown
  demoRaf1 = requestAnimationFrame(() => {
    demoRaf1 = 0;
    demoRaf2 = requestAnimationFrame(() => {
      demoRaf2 = 0;
      if (!demoActive || demoAutoPaused) return;
      demoTimer = setTimeout(() => {
        demoTimer = null;
        if (!demoActive || demoAutoPaused) return;
        applyDemoStep(demoStep + 1, { manual: false });
      }, DEMO_AUTO_MS);
    });
  });
}

function applyDemoStep(index, { manual = false } = {}) {
  clearDemoTimers();
  if (manual) demoAutoPaused = true;
  demoStep = Math.max(0, Math.min(DEMO_CONFIGS.length - 1, index));
  const cfg = DEMO_CONFIGS[demoStep];
  params = normalizeParams(cfg.params);
  setActiveView(cfg.view, { user: false });
  renderAll();
  renderDemoCard();
  scheduleDemoAdvance();
}

function startDemo() {
  if (demoActive) return;
  preDemoSnapshot = {
    params: { ...params },
    view: currentView,
    panelOpen,
  };
  demoActive = true;
  demoAutoPaused = false;
  if (!desktopQuery.matches && panelOpen) {
    panelOpen = false;
    applyPanel();
  }
  applyDemoStep(0, { manual: false });
}

function exitDemo({ restore = true } = {}) {
  if (!demoActive) return;
  clearDemoTimers();
  demoActive = false;
  demoAutoPaused = false;
  const snap = preDemoSnapshot;
  preDemoSnapshot = null;

  if (restore && snap) {
    params = normalizeParams(snap.params);
    panelOpen = snap.panelOpen;
    setActiveView(snap.view, { user: false });
    applyPanel();
    renderAll();
  }
  renderDemoCard();
}

function handoverDemo() {
  if (demoActive) exitDemo({ restore: false });
}

// =========================================================================
// Chrome, Language & Theme
// =========================================================================
function renderChrome() {
  const lang = getLang();
  document.title = t('doc');
  document.querySelectorAll('[data-t]').forEach((el) => {
    const key = el.dataset.t;
    const val = t(key);
    if (typeof val === 'string') el.textContent = val;
  });
  $('langBtn').textContent = lang === 'zh' ? 'EN' : '中';
  const theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  $('themeBtn').textContent = theme === 'dark' ? '☀️' : '🌙';
  $('soundBtn').textContent = audio.enabled ? '🔊' : '🔇';
  $('soundBtn').setAttribute('aria-pressed', String(audio.enabled));

  scene3d?.setTheme(theme);
  scene3d?.setLabels({
    low: t('rulerLow'),
    mid: t('rulerMid'),
    high: t('rulerHigh'),
    lcl: 'LCL',
    freeze: '0°C',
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
  if (!demoActive || demoStep <= 0) return;
  applyDemoStep(demoStep - 1, { manual: true });
});

$('demoNextBtn').addEventListener('click', () => {
  if (!demoActive) return;
  if (demoStep >= DEMO_CONFIGS.length - 1) {
    exitDemo({ restore: true });
  } else {
    applyDemoStep(demoStep + 1, { manual: true });
  }
});

$('soundBtn').addEventListener('click', () => {
  const next = !audio.enabled;
  audio.setEnabled(next);
  $('soundBtn').textContent = next ? '🔊' : '🔇';
  $('soundBtn').setAttribute('aria-pressed', String(next));
  if (next) audio.updateWeather(computeAtmosphere(params));
});

$('themeBtn').addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('kidslab.theme', next); } catch { /* ignore */ }
  renderChrome();
});

$('langBtn').addEventListener('click', () => {
  const next = getLang() === 'zh' ? 'en' : 'zh';
  document.documentElement.lang = next === 'zh' ? 'zh-CN' : 'en';
  try { localStorage.setItem('kidslab.lang', next); } catch { /* ignore */ }
  renderChrome();
});

$('panelToggleBtn').addEventListener('click', () => {
  panelOpen = !panelOpen;
  applyPanel();
});

desktopQuery.addEventListener('change', (e) => {
  panelOpen = e.matches;
  applyPanel();
});

document.querySelectorAll('[data-view]').forEach((btn) => {
  btn.addEventListener('click', () => setActiveView(btn.dataset.view, { user: true }));
});

document.querySelectorAll('[data-preset]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const pre = PRESETS[btn.dataset.preset];
    if (!pre) return;
    handoverDemo();
    params = normalizeParams(pre);
    renderAll();
  });
});

function bindSlider(id, key) {
  $(id).addEventListener('input', (e) => {
    handoverDemo();
    params = normalizeParams({ ...params, [key]: Number(e.target.value) });
    renderAll();
  });
}
bindSlider('tempRange', 'temp');
bindSlider('humidityRange', 'humidity');
bindSlider('aloftRange', 'aloftTemp');
bindSlider('windRange', 'wind');

$('nucleiBtn').addEventListener('click', () => {
  handoverDemo();
  params = normalizeParams({ ...params, nuclei: !params.nuclei });
  renderAll();
});

$('recordBtn').addEventListener('click', () => {
  handoverDemo();
  const atm = computeAtmosphere(params);
  logs.unshift(createSnapshot(atm, logSeq++));
  logs = logs.slice(0, 12);
  saveLogs();
  renderLogs();
});

$('clearLogBtn').addEventListener('click', () => {
  handoverDemo();
  logs = [];
  saveLogs();
  renderLogs();
});

window.addEventListener('beforeunload', () => {
  clearDemoTimers();
  audio.dispose();
  scene3d?.dispose();
});

// Initialize
applyPanel();
renderChrome();
setActiveView('overview', { user: false });
