import {
  CROPS,
  createInitialState,
  evaluateEnvironment,
  advanceDays,
  waterPlant,
  fertilizePlant,
  createExperimentSnapshot,
} from './model.mjs';
import { createPlantLabScene } from './scene.js';

const LOG_STORAGE_KEY = 'kidslab.plant-lab.log';
const DEMO_STEP_MS = 7000;

const TEXT = {
  zh: {
    back: '返回平台',
    title: '植物生长实验室',
    demoBtn: '完整演示',
    demoRunning: '结束演示',
    fallback: '当前设备暂不支持 WebGL 3D 视图，仍可使用右侧面板调节环境参数、推进天数并记录生长曲线。',
    hudDay: '天数',
    hudStage: '生长阶段',
    hudHeight: '株高',
    hudHealth: '健康度',
    hudCurve: '生长曲线',
    coachDefault: '选择豌豆、向日葵或番茄，调节光照/温湿度与浇水施肥，观察 3D 温室生长全周期',
    demoWhat: '这是什么',
    demoPlay: '怎么玩',
    demoPrev: '上一步',
    demoNext: '下一步',
    demoFinish: '完成演示',
    viewOverview: '立体',
    viewCloseup: '植株特写',
    viewTop: '俯视',
    viewRoots: '根土窗',
    controls: '控制台',
    cropHeading: '1. 选择作物',
    cropPea: '豌豆',
    cropSunflower: '向日葵',
    cropTomato: '番茄',
    careHeading: '2. 照料与时间',
    waterBtn: '浇水',
    fertBtn: '施肥',
    stepDayBtn: '+1 天',
    autoGrow: '自动生长',
    pauseGrow: '暂停生长',
    resetBtn: '复位重种',
    envHeading: '3. 环境参数',
    lightLabel: '☀️ 光照强度',
    moistureLabel: '💧 土壤湿度',
    tempLabel: '🌡️ 环境温度',
    nutrientLabel: '🧪 土壤养分',
    curveHeading: '4. 实时生长曲线',
    legendHeight: '株高',
    legendHealth: '健康',
    logHeading: '5. 对照实验记录',
    recordBtn: '记录快照',
    clearBtn: '清空',
    logEmpty: '点击「记录快照」保存不同环境条件下的对照实验数据。',
    dayFmt: (d) => `第 ${Math.round(d)} 天`,
    stepFmt: (i, n) => `步骤 ${i} / ${n}`,
    stress: {
      optimal: '生长旺盛',
      suboptimal: '生长偏慢',
      drought: '缺水萎蔫',
      overwater: '积水缺氧',
      etiolated: '光照不足徒长',
      nutrientLow: '缺肥黄叶',
      freeze: '低温冻害',
      heat: '高温热害',
    },
    coachByStress: {
      optimal: '光温水肥协同良好，植株正健康积累有机物！',
      suboptimal: '部分环境参数偏离该作物最适范围，可对照滑块微调。',
      drought: '土壤严重缺水！叶片膨压下降开始萎蔫，快点击「浇水」补救。',
      overwater: '土壤过湿积水会影响根系呼吸，建议调低湿度。',
      etiolated: '光照严重不足！植株正在避荫徒长（茎细长、叶偏黄），请增强补光。',
      nutrientLow: '土壤养分匮乏导致叶色发黄，点击「施肥」补充氮磷钾！',
      freeze: '环境温度过低（≤5°C），植物代谢受阻出现冻害风险！',
      heat: '环境温度过高（≥36°C），蒸腾失水加剧并引发热害！',
    },
    demoSteps: [
      {
        title: '认识 3D 温室培养台与三种作物',
        what: '这是一座配备补光灯架与透明观测窗的 3D 温室实验台，可培育豌豆、向日葵和番茄三种作物。',
        play: '拖拽 3D 画面可 360° 观察，右上「选择作物」可切换耐凉豌豆、喜光向日葵或喜肥番茄。',
      },
      {
        title: '种子萌发与破土幼苗',
        what: '透过花盆前侧透明观测窗，可以看到湿润土壤中埋藏的种子萌发，白色主根与侧根向地下伸展。',
        play: '保持适宜温度与土壤湿度，点「+1 天」或「自动生长」，观察嫩芽破土而出。',
      },
      {
        title: '补光、浇水与施肥，加速抽茎展叶',
        what: '进入抽茎展叶期后，叶片依靠光照合成有机物，同时持续消耗土壤中的水分与养分。',
        play: '点击「浇水」触发水滴淋洒、点击「施肥」撒入金色养分，看看实时生长曲线如何稳步攀升。',
      },
      {
        title: '迎来开花结果与成熟对比',
        what: '培育到后期，番茄会开出小黄花并结出由青转红的果实，向日葵绽放金黄花盘，豌豆结出翠绿豆荚。',
        play: '点左下「植株特写」近距离观察果实细节，再切换不同作物对比它们的成熟天数与株高。',
      },
      {
        title: '动手做对照实验：极端环境会怎样？',
        what: '科学对照实验需要只改变一个变量——比如把湿度拉低到缺水，或关掉光照看植株徒长黄叶。',
        play: '试着拖动环境滑块制造对照，点击「记录快照」保存多组数据对比结论吧！',
      },
    ],
  },
  en: {
    back: 'Back',
    title: 'Plant Growth Lab',
    demoBtn: 'Guided Demo',
    demoRunning: 'Stop Demo',
    fallback: 'WebGL 3D view is unavailable on this device. You can still tune controls and track growth curves on the right.',
    hudDay: 'Day',
    hudStage: 'Stage',
    hudHeight: 'Height',
    hudHealth: 'Health',
    hudCurve: 'Growth Curve',
    coachDefault: 'Pick Pea, Sunflower, or Tomato, adjust light/water/temp/nutrients, and observe the full 3D lifecycle',
    demoWhat: 'What it is',
    demoPlay: 'How to play',
    demoPrev: 'Prev',
    demoNext: 'Next',
    demoFinish: 'Finish',
    viewOverview: '3D View',
    viewCloseup: 'Close-up',
    viewTop: 'Top',
    viewRoots: 'Root Window',
    controls: 'Controls',
    cropHeading: '1. Choose Crop',
    cropPea: 'Pea',
    cropSunflower: 'Sunflower',
    cropTomato: 'Tomato',
    careHeading: '2. Care & Time',
    waterBtn: 'Water',
    fertBtn: 'Fertilize',
    stepDayBtn: '+1 Day',
    autoGrow: 'Auto Grow',
    pauseGrow: 'Pause',
    resetBtn: 'Reset & Replant',
    envHeading: '3. Environment',
    lightLabel: '☀️ Light Intensity',
    moistureLabel: '💧 Soil Moisture',
    tempLabel: '🌡️ Temperature',
    nutrientLabel: '🧪 Soil Nutrients',
    curveHeading: '4. Live Growth Curve',
    legendHeight: 'Height',
    legendHealth: 'Health',
    logHeading: '5. Experiment Log',
    recordBtn: 'Save Snapshot',
    clearBtn: 'Clear',
    logEmpty: 'Click "Save Snapshot" to compare growth across different environmental conditions.',
    dayFmt: (d) => `Day ${Math.round(d)}`,
    stepFmt: (i, n) => `Step ${i} / ${n}`,
    stress: {
      optimal: 'Thriving',
      suboptimal: 'Slow Growth',
      drought: 'Drought Wilting',
      overwater: 'Overwatered',
      etiolated: 'Low-Light Etiolation',
      nutrientLow: 'Nutrient Deficiency',
      freeze: 'Cold Frost Stress',
      heat: 'Heat Stress',
    },
    coachByStress: {
      optimal: 'Light, moisture, warmth, and nutrients are well balanced—healthy growth!',
      suboptimal: 'Some factors are outside this crop’s optimal zone. Fine-tune the sliders.',
      drought: 'Soil is too dry! Leaves are losing turgor and wilting—click Water now.',
      overwater: 'Waterlogged soil limits root oxygen. Lower the soil moisture slider.',
      etiolated: 'Too little light! The stem stretches thin and leaves yellow—boost light.',
      nutrientLow: 'Low soil nutrients cause pale yellow leaves. Click Fertilize to replenish.',
      freeze: 'Too cold (≤5°C)! Metabolism stalls and frost damage begins.',
      heat: 'Too hot (≥36°C)! Rapid water loss causes heat stress.',
    },
    demoSteps: [
      {
        title: 'Meet the 3D Greenhouse & 3 Crops',
        what: 'This 3D greenhouse workbench features an LED grow-light arch and a clear pot window for Pea, Sunflower, and Tomato.',
        play: 'Drag to orbit the 3D plant, and use "Choose Crop" on the right to compare cool-season Pea, sunny Sunflower, and warm Tomato.',
      },
      {
        title: 'Seed Germination & Root Growth',
        what: 'Through the front observation window, watch the buried seed sprout while white taproots and lateral roots expand underground.',
        play: 'Keep moisture and warmth steady, then press "+1 Day" or "Auto Grow" to see the seedling break through the soil.',
      },
      {
        title: 'Light, Watering & Fertilizing',
        what: 'During stem and leaf expansion, leaves convert light into biomass while steadily drawing moisture and nutrients from the soil.',
        play: 'Click "Water" for a droplet shower and "Fertilize" for golden granules, then watch the live growth curve climb.',
      },
      {
        title: 'Flowering, Fruiting & Ripening',
        what: 'In late stages, Tomato develops yellow blossoms and green-to-red fruit, Sunflower opens a golden disc, and Pea grows crisp pods.',
        play: 'Switch to "Close-up" view to inspect the fruit and flowers, or switch crops to compare maturity times and heights.',
      },
      {
        title: 'Run a Controlled Experiment',
        what: 'Controlled experiments change one variable at a time—such as cutting light to trigger etiolation or drying soil to cause wilting.',
        play: 'Drag the environment sliders to create a stress test, then click "Save Snapshot" to log and compare results!',
      },
    ],
  },
};

const $ = (id) => document.getElementById(id);

let lang = document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';
let theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
let state = createInitialState('sunflower');
let autoGrowTimer = 0;
let experimentLog = loadLog();

// Guided demo state
let demoActive = false;
let demoStep = 0;
let demoTimer = 0;
let demoAutoPaused = false;
let preDemoState = null;
let preDemoView = 'overview';
let currentView = 'overview';

function loadLog() {
  try {
    const raw = localStorage.getItem(LOG_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLog() {
  try {
    localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(experimentLog));
  } catch { /* ignore quota */ }
}

const sceneCtrl = createPlantLabScene($('plantLabScene'), {
  onUserInteract() {
    if (demoActive) stopDemo(true);
  },
});

if (!sceneCtrl) {
  $('nogl').hidden = false;
} else {
  sceneCtrl.applyTheme(theme);
}

function renderCurves() {
  const history = state.history && state.history.length > 0
    ? state.history
    : [{ day: 0, heightCm: 0, health: 100 }];
  const crop = CROPS[state.crop] || CROPS.sunflower;
  const maxDay = Math.max(10, history[history.length - 1].day, crop.maturityDays);
  const maxH = Math.max(crop.maxHeightCm * 1.15, ...history.map((p) => p.heightCm), 10);

  // Full curve in panel (280 x 96)
  const W = 280;
  const H = 96;
  const padL = 26;
  const padR = 10;
  const padT = 8;
  const padB = 18;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const toX = (d) => padL + (d / maxDay) * plotW;
  const toYh = (cm) => padT + plotH - (cm / maxH) * plotH;
  const toYhp = (hp) => padT + plotH - (hp / 100) * plotH;

  const hPts = history.map((p) => `${toX(p.day).toFixed(1)},${toYh(p.heightCm).toFixed(1)}`).join(' ');
  const hpPts = history.map((p) => `${toX(p.day).toFixed(1)},${toYhp(p.health).toFixed(1)}`).join(' ');
  const last = history[history.length - 1];

  $('growthCurveSvg').innerHTML = `
    <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="currentColor" stroke-opacity="0.22" stroke-width="1"/>
    <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="currentColor" stroke-opacity="0.22" stroke-width="1"/>
    <text x="2" y="${padT + 8}" font-size="9" fill="currentColor" opacity="0.6">${Math.round(maxH)}</text>
    <text x="8" y="${padT + plotH}" font-size="9" fill="currentColor" opacity="0.6">0</text>
    <text x="${W - padR - 22}" y="${H - 3}" font-size="9" fill="currentColor" opacity="0.6">D${Math.round(maxDay)}</text>
    <polyline fill="none" stroke="#d97706" stroke-width="1.6" stroke-dasharray="3 2.5" points="${hpPts}"/>
    <polyline fill="none" stroke="#16a34a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="${hPts}"/>
    <circle cx="${toX(last.day).toFixed(1)}" cy="${toYh(last.heightCm).toFixed(1)}" r="3.2" fill="#16a34a"/>
  `;

  // Mini HUD curve (96 x 28)
  const mPts = history.map((p) => {
    const mx = 3 + (p.day / maxDay) * 90;
    const my = 24 - (p.heightCm / maxH) * 20;
    return `${mx.toFixed(1)},${my.toFixed(1)}`;
  }).join(' ');
  const mLastX = 3 + (last.day / maxDay) * 90;
  const mLastY = 24 - (last.heightCm / maxH) * 20;
  $('miniCurveSvg').innerHTML = `
    <line x1="2" y1="25" x2="94" y2="25" stroke="currentColor" stroke-opacity="0.2" stroke-width="1"/>
    <polyline fill="none" stroke="#16a34a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="${mPts}"/>
    <circle cx="${mLastX.toFixed(1)}" cy="${mLastY.toFixed(1)}" r="2.5" fill="#16a34a"/>
  `;
}

function renderLog() {
  const t = TEXT[lang];
  $('logCount').textContent = String(experimentLog.length);
  const list = $('logList');
  if (experimentLog.length === 0) {
    list.innerHTML = `<li class="log-empty">${t.logEmpty}</li>`;
    return;
  }
  list.innerHTML = experimentLog.map((item) => {
    const crop = CROPS[item.crop] || CROPS.sunflower;
    const stressLabel = t.stress[item.stressCode] || item.stressCode;
    return `<li class="log-item"><strong>${crop.emoji} ${crop.name[lang]} · ${t.dayFmt(item.day)}</strong> — ${item.heightCm} cm · ${item.health}% (${stressLabel})<br><span style="opacity:0.75">☀️${item.light}% 💧${item.moisture}% 🌡${item.temperature}°C 🧪${item.nutrients}%</span></li>`;
  }).join('');
}

function syncUI() {
  const t = TEXT[lang];
  const evalRes = evaluateEnvironment(state);
  const crop = evalRes.crop;

  $('dayReadout').textContent = t.dayFmt(state.day);
  $('stageReadout').textContent = evalRes.stage.name[lang];
  $('heightReadout').textContent = `${state.heightCm.toFixed(1)} cm`;
  $('healthReadout').textContent = `${Math.round(state.health)}%`;
  $('cropTrait').textContent = crop.trait[lang];

  $('lightRange').value = String(Math.round(state.light));
  $('lightVal').textContent = `${Math.round(state.light)}%`;
  $('moistureRange').value = String(Math.round(state.moisture));
  $('moistureVal').textContent = `${Math.round(state.moisture)}%`;
  $('tempRange').value = String(Math.round(state.temperature));
  $('tempVal').textContent = `${Math.round(state.temperature)} °C`;
  $('nutrientRange').value = String(Math.round(state.nutrients));
  $('nutrientVal').textContent = `${Math.round(state.nutrients)}%`;

  const badge = $('statusBadge');
  badge.textContent = t.stress[evalRes.stressCode] || evalRes.stressCode;
  badge.classList.remove('is-warn', 'is-danger');
  if (evalRes.stressCode === 'freeze' || evalRes.stressCode === 'heat' || evalRes.stressCode === 'drought') {
    badge.classList.add('is-danger');
  } else if (evalRes.stressCode !== 'optimal') {
    badge.classList.add('is-warn');
  }

  $('coachTip').textContent = t.coachByStress[evalRes.stressCode] || t.coachDefault;

  document.querySelectorAll('[data-crop]').forEach((btn) => {
    const active = btn.dataset.crop === state.crop;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });

  const autoBtn = $('autoGrowBtn');
  const playing = Boolean(autoGrowTimer);
  autoBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
  autoBtn.innerHTML = playing
    ? `⏸ <span>${t.pauseGrow}</span>`
    : `▶ <span>${t.autoGrow}</span>`;

  renderCurves();
  if (sceneCtrl) sceneCtrl.updateState(state, evalRes);
}

function applyI18n() {
  const t = TEXT[lang];
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = `🌻 ${t.title} · KidsLab`;
  document.querySelectorAll('[data-t]').forEach((el) => {
    const key = el.dataset.t;
    if (typeof t[key] === 'string') el.textContent = t[key];
  });
  $('langBtn').textContent = lang === 'zh' ? 'EN' : '中文';
  $('themeBtn').textContent = theme === 'dark' ? '☀️' : '🌙';
  $('demoBtn').innerHTML = demoActive
    ? `⏹ <span>${t.demoRunning}</span>`
    : `▶ <span>${t.demoBtn}</span>`;
  renderLog();
  if (demoActive) renderDemoCard();
  syncUI();
}

function setAutoGrow(enabled) {
  if (autoGrowTimer) {
    clearInterval(autoGrowTimer);
    autoGrowTimer = 0;
  }
  if (enabled) {
    autoGrowTimer = setInterval(() => {
      state = advanceDays(state, 1);
      syncUI();
      if (state.progress >= 1 || state.health <= 0) {
        setAutoGrow(false);
      }
    }, 520);
  }
  syncUI();
}

function setView(viewName) {
  currentView = viewName;
  document.querySelectorAll('[data-view]').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.view === viewName);
  });
  if (sceneCtrl) sceneCtrl.setView(viewName);
}

// ==================== 5-Step Bilingual Guided Demo ====================
function buildDemoSnapshot(cropId, targetDays, overrides = {}) {
  let s = createInitialState(cropId);
  for (let i = 0; i < targetDays; i += 1) {
    if (s.moisture < 50) s = waterPlant(s);
    if (s.nutrients < 50) s = fertilizePlant(s);
    s = advanceDays(s, 1);
  }
  return { ...s, ...overrides };
}

function applyDemoStep(index) {
  demoStep = index;
  if (index === 0) {
    state = createInitialState('sunflower');
    setView('overview');
  } else if (index === 1) {
    state = buildDemoSnapshot('pea', 7);
    setView('roots');
  } else if (index === 2) {
    state = buildDemoSnapshot('sunflower', 18);
    setView('overview');
    if (sceneCtrl) {
      sceneCtrl.triggerWaterEffect();
      sceneCtrl.triggerFertilizeEffect();
    }
  } else if (index === 3) {
    state = buildDemoSnapshot('tomato', 40);
    setView('closeup');
  } else if (index === 4) {
    state = buildDemoSnapshot('sunflower', 24, { moisture: 14, light: 18, etiolation: 0.45 });
    setView('overview');
  }
  syncUI();
  renderDemoCard();
}

function renderDemoCard() {
  const t = TEXT[lang];
  const steps = t.demoSteps;
  const info = steps[demoStep];
  $('demoBadge').textContent = t.stepFmt(demoStep + 1, steps.length);
  $('demoTitle').textContent = info.title;
  $('demoWhatText').textContent = info.what;
  $('demoPlayText').textContent = info.play;
  $('demoPrevBtn').disabled = demoStep === 0;
  $('demoNextBtn').textContent = demoStep === steps.length - 1 ? t.demoFinish : t.demoNext;

  const ol = $('demoSteps');
  ol.innerHTML = steps.map((_, i) => {
    const cls = i < demoStep ? 'is-done' : i === demoStep ? 'is-active' : '';
    return `<li class="${cls}"></li>`;
  }).join('');
}

function scheduleDemoAdvance() {
  clearTimeout(demoTimer);
  if (!demoActive || demoAutoPaused) return;
  demoTimer = setTimeout(() => {
    if (!demoActive || demoAutoPaused) return;
    if (demoStep < TEXT[lang].demoSteps.length - 1) {
      applyDemoStep(demoStep + 1);
      scheduleDemoAdvance();
    } else {
      stopDemo(true);
    }
  }, DEMO_STEP_MS);
}

function startDemo() {
  if (demoActive) {
    stopDemo(true);
    return;
  }
  setAutoGrow(false);
  preDemoState = structuredClone(state);
  preDemoView = currentView;
  demoActive = true;
  demoAutoPaused = false;
  $('demoBtn').setAttribute('aria-pressed', 'true');
  $('demoBtn').innerHTML = `⏹ <span>${TEXT[lang].demoRunning}</span>`;
  $('demoCard').hidden = false;
  // Close mobile panel drawer so demo card is unobstructed
  $('panel').classList.remove('is-open');
  $('panelToggle').setAttribute('aria-expanded', 'false');
  applyDemoStep(0);
  scheduleDemoAdvance();
}

function stopDemo(restoreState = true) {
  if (!demoActive) return;
  demoActive = false;
  demoAutoPaused = false;
  clearTimeout(demoTimer);
  $('demoCard').hidden = true;
  $('demoBtn').setAttribute('aria-pressed', 'false');
  $('demoBtn').innerHTML = `▶ <span>${TEXT[lang].demoBtn}</span>`;
  if (restoreState && preDemoState) {
    state = preDemoState;
    setView(preDemoView);
    syncUI();
  }
  preDemoState = null;
}

function exitDemoForUserTakeover() {
  if (demoActive) stopDemo(false);
}

// ==================== Event Bindings ====================
$('demoBtn').addEventListener('click', startDemo);
$('demoCloseBtn').addEventListener('click', () => stopDemo(true));
$('demoPrevBtn').addEventListener('click', () => {
  if (!demoActive || demoStep <= 0) return;
  demoAutoPaused = true;
  clearTimeout(demoTimer);
  applyDemoStep(demoStep - 1);
});
$('demoNextBtn').addEventListener('click', () => {
  if (!demoActive) return;
  demoAutoPaused = true;
  clearTimeout(demoTimer);
  if (demoStep < TEXT[lang].demoSteps.length - 1) {
    applyDemoStep(demoStep + 1);
  } else {
    stopDemo(true);
  }
});

document.querySelectorAll('[data-crop]').forEach((btn) => {
  btn.addEventListener('click', () => {
    exitDemoForUserTakeover();
    setAutoGrow(false);
    state = createInitialState(btn.dataset.crop);
    syncUI();
  });
});

document.querySelectorAll('[data-view]').forEach((btn) => {
  btn.addEventListener('click', () => {
    exitDemoForUserTakeover();
    setView(btn.dataset.view);
  });
});

$('waterBtn').addEventListener('click', () => {
  exitDemoForUserTakeover();
  state = waterPlant(state);
  if (sceneCtrl) sceneCtrl.triggerWaterEffect();
  syncUI();
});

$('fertilizeBtn').addEventListener('click', () => {
  exitDemoForUserTakeover();
  state = fertilizePlant(state);
  if (sceneCtrl) sceneCtrl.triggerFertilizeEffect();
  syncUI();
});

$('stepDayBtn').addEventListener('click', () => {
  exitDemoForUserTakeover();
  state = advanceDays(state, 1);
  syncUI();
});

$('autoGrowBtn').addEventListener('click', () => {
  exitDemoForUserTakeover();
  setAutoGrow(!autoGrowTimer);
});

$('resetBtn').addEventListener('click', () => {
  exitDemoForUserTakeover();
  setAutoGrow(false);
  state = createInitialState(state.crop);
  syncUI();
});

function bindSlider(id, prop) {
  $(id).addEventListener('input', (e) => {
    exitDemoForUserTakeover();
    state = { ...state, [prop]: Number(e.target.value) };
    syncUI();
  });
}
bindSlider('lightRange', 'light');
bindSlider('moistureRange', 'moisture');
bindSlider('tempRange', 'temperature');
bindSlider('nutrientRange', 'nutrients');

$('recordBtn').addEventListener('click', () => {
  exitDemoForUserTakeover();
  experimentLog.unshift(createExperimentSnapshot(state));
  if (experimentLog.length > 20) experimentLog = experimentLog.slice(0, 20);
  saveLog();
  renderLog();
});

$('clearLogBtn').addEventListener('click', () => {
  experimentLog = [];
  saveLog();
  renderLog();
});

$('themeBtn').addEventListener('click', () => {
  theme = theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('kidslab.theme', theme); } catch { /* ignore */ }
  if (sceneCtrl) sceneCtrl.applyTheme(theme);
  applyI18n();
});

$('langBtn').addEventListener('click', () => {
  lang = lang === 'zh' ? 'en' : 'zh';
  try { localStorage.setItem('kidslab.lang', lang); } catch { /* ignore */ }
  applyI18n();
});

$('panelToggle').addEventListener('click', () => {
  const open = $('panel').classList.toggle('is-open');
  $('panelToggle').setAttribute('aria-expanded', open ? 'true' : 'false');
});

// Sync with KidsLab platform SDK if present
if (window.cool && typeof window.cool.onChange === 'function') {
  window.cool.onChange((ev) => {
    if (ev.kind === 'lang' && (ev.value === 'zh' || ev.value === 'en')) {
      lang = ev.value;
      applyI18n();
    } else if (ev.kind === 'theme' && (ev.value === 'light' || ev.value === 'dark')) {
      theme = ev.value;
      document.documentElement.dataset.theme = theme;
      if (sceneCtrl) sceneCtrl.applyTheme(theme);
      applyI18n();
    }
  });
}

applyI18n();
