/* ============================================================
   eco-island · 3D 生态小岛主控逻辑
   - 双语 i18n (zh / en) + 亮暗主题同步
   - 离散生态步进 + 实时 SVG 三物种种群折线图 + 对照快照记录
   - 5 步中英双语流程化引导演示（双帧防竞态、交互平滑接管、退出无痕恢复）
   ============================================================ */

import {
  LIMITS,
  PRESETS,
  applyIntervention,
  classifyEcosystem,
  cloneState,
  computeCarryingCapacity,
  createPresetState,
  formatSnapshotSummary,
  roundMetric,
  stepEco,
} from './model.mjs';
import { createEcoIslandScene } from './scene.js';
import { createEcoAudio } from './audio.js';

const LOG_STORAGE_KEY = 'kidslab.eco-island.logs.v1';

const I18N = {
  zh: {
    back: '返回平台',
    title: '生态小岛',
    nogl: '浏览器暂时跑不了 3D 生态小岛，请换一个支持 WebGL 的浏览器再试。',
    demoStart: '完整演示',
    demoStop: '退出演示',
    panelBtn: '实验台',
    hudGrass: '🌿 牧草',
    hudRabbit: '🐇 兔群',
    hudFox: '🦊 狐群',
    hudDecomposer: '🍄 分解者',
    hudStatus: '💚 生态状态',
    demoWhatLabel: '这是什么',
    demoHowLabel: '怎么玩',
    demoPrev: '上一步',
    demoNext: '下一步',
    demoFinish: '开始实验',
    demoAuto: '自动推进中',
    demoPaused: '已暂停自动推进',
    viewOverview: '全景鸟瞰',
    viewMeadow: '草地近景',
    viewBay: '海湾俯视',
    viewSection: '生态剖面',
    secSim: '1. 演化与种群曲线',
    monthLabel: '第',
    monthUnit: '月',
    playBtn: '▶ 播放',
    pauseBtn: '⏸ 暂停',
    stepBtn: '+1月',
    resetBtn: '重置',
    legGrass: '牧草 (0–300)',
    legRabbit: '兔群 (0–120)',
    legFox: '狐群 (0–18)',
    secPresets: '2. 典型生态情景',
    pBalanced: '🌿 平衡生态',
    pNoFox: '🐇 移除红狐',
    pDrought: '☀️ 干旱冲击',
    pNoDecomp: '🍄 缺分解者',
    pRewild: '🌱 荒岛物种重建',
    secIntervene: '3. 物种投放与气候条件',
    spGrass: '🌱 牧草',
    spRabbit: '🐇 兔群',
    spFox: '🦊 狐群',
    spDecomp: '🍄 分解者',
    lblSun: '☀️ 阳光日照',
    lblRain: '🌧️ 岛屿降水',
    mCap: '草地承载力',
    mNutrients: '土壤养分',
    secLog: '4. 对照实验记录',
    recordBtn: '记录快照',
    clearBtn: '清空',
    logEmpty: '还没有快照，调好生态情景后点「记录快照」做对照。',
    status: {
      thriving: '蓬勃平衡',
      oscillating: '动态震荡',
      overgrazed: '兔群泛滥',
      drought: '干旱胁迫',
      starving: '草枯饥荒',
      locked: '养分锁死',
      collapsed: '生态崩溃',
    },
    coach: {
      thriving: '草 → 兔 → 狐与分解者运转顺畅，种群在动态平衡中呼吸起伏。',
      oscillating: '捕食者与猎物正相互牵制，观察右侧曲线上的周期波浪！',
      overgrazed: '缺少红狐压制！兔群正在爆发，很快会把整座岛的牧草啃光。',
      drought: '降水过低导致牧草承载力骤降，枯黄草地会沿食物链波及兔和狐。',
      starving: '牧草严重不足，兔群开始挨饿下降，稍后狐群也会随之缩减。',
      locked: '缺少分解者！遗体堆积、土壤养分被锁死，快投放蘑菇/蚯蚓解锁循环。',
      collapsed: '整座岛几乎空了！试试重新投放牧草、兔群与红狐，重启生态链。',
    },
    demoSteps: [
      {
        title: '1. 认识 3D 生态孤岛与三级食物链',
        what: '这座碧海环绕的 3D 孤岛上住着生产者（牧草）、初级消费者（蹦跳白兔）、次级消费者（巡游红狐）以及树下的分解者（蘑菇）。',
        how: '拖动画面可 360° 环视孤岛，顶部 HUD 实时显示四个角色的数量与整体健康状态。',
      },
      {
        title: '2. 生产者与环境承载力',
        what: '阳光和降水决定了牧草能长多茂密——这就是「环境承载力」，它像底座一样托起整条食物链。',
        how: '我们已拉高阳光与降水到 135%，拉近草地视角，看看牧草变得翠绿丰茂、养分充足的模样！',
      },
      {
        title: '3. 捕食者-猎物动态震荡',
        what: '生态平衡不是一动不动，而是「兔增 → 狐增 → 兔减 → 狐减 → 草再茂」的负反馈周期波浪。',
        how: '现在已开启 4× 加速演化，留意右侧折线图里绿、蓝、橙三条曲线此起彼伏的节奏。',
      },
      {
        title: '4. 当生态失去平衡：移除红狐',
        what: '如果人为移除所有红狐，没有天敌约束的兔群会迅速泛滥，把翡翠草地啃成枯黄荒坡。',
        how: '观察岛上密密麻麻的白兔和迅速下跌的绿色牧草曲线——食物链断掉一环，整座岛都会遭殃。',
      },
      {
        title: '5. 生态保护官挑战交给你',
        what: '现在切换到了「荒岛物种重建」起点：牧草稀少、红狐缺失，就像等待狼群回归的黄石公园。',
        how: '点击「开始实验」或直接点右侧「+」投放牧草、兔、狐和分解者，让小岛重回蓬勃平衡！',
      },
    ],
  },
  en: {
    back: 'Back',
    title: 'Eco Island',
    nogl: 'WebGL is unavailable in this browser. Please switch to a WebGL-capable browser to explore the 3D Eco Island.',
    demoStart: 'Guided Demo',
    demoStop: 'Exit Demo',
    panelBtn: 'Lab Panel',
    hudGrass: '🌿 Grass',
    hudRabbit: '🐇 Rabbits',
    hudFox: '🦊 Foxes',
    hudDecomposer: '🍄 Fungi',
    hudStatus: '💚 Status',
    demoWhatLabel: 'What is this',
    demoHowLabel: 'How to play',
    demoPrev: 'Prev',
    demoNext: 'Next',
    demoFinish: 'Start Lab',
    demoAuto: 'Auto-advancing',
    demoPaused: 'Auto-advance paused',
    viewOverview: 'Overview',
    viewMeadow: 'Meadow',
    viewBay: 'Bay View',
    viewSection: 'Profile',
    secSim: '1. Simulation & Population Chart',
    monthLabel: 'Month',
    monthUnit: '',
    playBtn: '▶ Play',
    pauseBtn: '⏸ Pause',
    stepBtn: '+1 Mo',
    resetBtn: 'Reset',
    legGrass: 'Grass (0–300)',
    legRabbit: 'Rabbits (0–120)',
    legFox: 'Foxes (0–18)',
    secPresets: '2. Ecosystem Scenarios',
    pBalanced: '🌿 Balanced',
    pNoFox: '🐇 No Foxes',
    pDrought: '☀️ Drought',
    pNoDecomp: '🍄 No Fungi',
    pRewild: '🌱 Rewilding Challenge',
    secIntervene: '3. Species & Climate',
    spGrass: '🌱 Grass',
    spRabbit: '🐇 Rabbits',
    spFox: '🦊 Foxes',
    spDecomp: '🍄 Fungi',
    lblSun: '☀️ Sunlight',
    lblRain: '🌧️ Rainfall',
    mCap: 'Carrying Cap.',
    mNutrients: 'Soil Nutrients',
    secLog: '4. Experiment Snapshots',
    recordBtn: 'Save Snapshot',
    clearBtn: 'Clear',
    logEmpty: 'No snapshots yet. Tune the island and click Save Snapshot to compare.',
    status: {
      thriving: 'Thriving',
      oscillating: 'Oscillating',
      overgrazed: 'Overgrazed',
      drought: 'Drought Stress',
      starving: 'Starvation',
      locked: 'Nutrients Locked',
      collapsed: 'Collapsed',
    },
    coach: {
      thriving: 'Grass → Rabbits → Foxes & Decomposers form a resilient, living food web.',
      oscillating: 'Predators and prey keep each other in check — watch the rhythmic waves on the chart!',
      overgrazed: 'No foxes left! Rabbits are booming and chewing the emerald meadow bare.',
      drought: 'Low rainfall shrinks grass carrying capacity, cascading up to rabbits and foxes.',
      starving: 'Grass is critically low; rabbits are declining and foxes will follow.',
      locked: 'Without decomposers, carcasses pile up and lock away soil nutrients.',
      collapsed: 'The island is nearly barren! Reintroduce grass, rabbits, and foxes to restart life.',
    },
    demoSteps: [
      {
        title: '1. Meet the 3D Island Food Web',
        what: 'This miniature 3D island hosts Producers (grass), Primary Consumers (hopping rabbits), Secondary Consumers (prowling foxes), and Decomposers (mushrooms).',
        how: 'Drag anywhere to orbit 360°. The top HUD tracks all four roles and island health in real time.',
      },
      {
        title: '2. Producers & Carrying Capacity',
        what: 'Sunlight and rainfall set the grass carrying capacity — the green foundation that supports every animal above it.',
        how: 'We boosted sunlight & rainfall to 135% and zoomed into the meadow so you can watch lush grass expand!',
      },
      {
        title: '3. Predator–Prey Oscillations',
        what: 'Balance is dynamic: more rabbits feed more foxes, more foxes reduce rabbits, then grass rebounds in classic cycles.',
        how: 'Running at 4× speed now — watch the green, blue, and orange curves rise and fall in rhythm on the chart.',
      },
      {
        title: '4. When Balance Breaks: Removing Foxes',
        what: 'Without predators, rabbit numbers explode and strip the emerald hills down to parched soil.',
        how: 'Watch rabbits swarm the meadow while the green grass curve plunges — breaking one link shakes the whole island.',
      },
      {
        title: '5. Your Turn as Island Ranger',
        what: 'We switched to the Rewilding Challenge: sparse grass and zero foxes, waiting for keystone species to return.',
        how: 'Click Start Lab or tap "+" on the panel to reintroduce grass, rabbits, foxes, and fungi to restore balance!',
      },
    ],
  },
};

// ---- DOM 引用 ----
const $ = (id) => document.getElementById(id);
const canvas = $('ecoScene');
const nogl = $('nogl');
const panel = $('panel');
const panelToggleBtn = $('panelToggleBtn');
const langBtn = $('langBtn');
const themeBtn = $('themeBtn');
const soundBtn = $('soundBtn');
const demoBtn = $('demoBtn');
const demoBtnIcon = $('demoBtnIcon');
const demoBtnLabel = $('demoBtnLabel');
const demoCard = $('demoCard');
const demoBadge = $('demoBadge');
const demoDots = $('demoDots');
const demoCloseBtn = $('demoCloseBtn');
const demoTitle = $('demoTitle');
const demoWhat = $('demoWhat');
const demoHow = $('demoHow');
const demoStatus = $('demoStatus');
const demoPrevBtn = $('demoPrevBtn');
const demoNextBtn = $('demoNextBtn');

const hudGrass = $('hudGrass');
const hudRabbit = $('hudRabbit');
const hudFox = $('hudFox');
const hudDecomposer = $('hudDecomposer');
const hudStatus = $('hudStatus');
const coach = $('coach');
const tickVal = $('tickVal');
const playBtn = $('playBtn');
const stepBtn = $('stepBtn');
const resetBtn = $('resetBtn');
const curveGrass = $('curveGrass');
const curveRabbit = $('curveRabbit');
const curveFox = $('curveFox');
const spGrassVal = $('spGrassVal');
const spRabbitVal = $('spRabbitVal');
const spFoxVal = $('spFoxVal');
const spDecompVal = $('spDecompVal');
const sunRange = $('sunRange');
const sunVal = $('sunVal');
const rainRange = $('rainRange');
const rainVal = $('rainVal');
const capVal = $('capVal');
const nutrientVal = $('nutrientVal');
const logCount = $('logCount');
const logList = $('logList');
const recordBtn = $('recordBtn');
const clearLogBtn = $('clearLogBtn');

const viewButtons = [...document.querySelectorAll('[data-view]')];
const presetButtons = [...document.querySelectorAll('[data-preset]')];
const speedButtons = [...document.querySelectorAll('[data-speed]')];
const speciesButtons = [...document.querySelectorAll('[data-species]')];

// ---- 状态 ----
let lang = document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';
let theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
let state = createPresetState('balanced');
let running = true;
let speed = 1;
let currentView = 'overview';
let simTimer = null;

// 实验记录（持久化，演示中绝不写入）
let logs = loadLogs();

// 引导演示状态
let demoActive = false;
let demoStepIndex = 0;
let demoAutoPaused = false;
let demoAutoTimer = null;
let demoRaf1 = 0;
let demoRaf2 = 0;
let preDemoSnapshot = null;

const audio = createEcoAudio();
let sceneApi = null;

function loadLogs() {
  try {
    const raw = localStorage.getItem(LOG_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLogs() {
  try {
    localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(logs));
  } catch { /* ignore */ }
}

function t(key) {
  return I18N[lang][key] ?? key;
}

// ---- SVG 三物种曲线渲染 ----
function buildPolyline(history, key, maxVal) {
  if (!history.length) return '0,100 300,100';
  const n = history.length;
  const pts = [];
  for (let i = 0; i < n; i += 1) {
    const x = n === 1 ? 0 : (i / (n - 1)) * 300;
    const norm = Math.max(0, Math.min(1, history[i][key] / maxVal));
    const y = 98 - norm * 90;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  if (n === 1) pts.push(`300,${pts[0].split(',')[1]}`);
  return pts.join(' ');
}

function renderLogs() {
  logCount.textContent = String(logs.length);
  logList.innerHTML = '';
  if (!logs.length) {
    const li = document.createElement('li');
    li.className = 'log-empty';
    li.textContent = t('logEmpty');
    logList.appendChild(li);
    return;
  }
  for (const item of logs) {
    const li = document.createElement('li');
    li.textContent = item[lang] || item.zh || item.en;
    logList.appendChild(li);
  }
}

function renderAll() {
  const health = classifyEcosystem(state);
  const g = roundMetric(state.grass);
  const r = roundMetric(state.rabbit);
  const f = roundMetric(state.fox);
  const d = roundMetric(state.decomposer);

  hudGrass.textContent = String(g);
  hudRabbit.textContent = String(r);
  hudFox.textContent = String(f);
  hudDecomposer.textContent = String(d);
  hudStatus.textContent = I18N[lang].status[health.id] || health.id;
  coach.textContent = I18N[lang].coach[health.id] || '';

  tickVal.textContent = String(state.tick);
  spGrassVal.textContent = String(g);
  spRabbitVal.textContent = String(r);
  spFoxVal.textContent = String(f);
  spDecompVal.textContent = String(d);

  const sunPct = Math.round(state.sunlight * 100);
  const rainPct = Math.round(state.rainfall * 100);
  sunRange.value = String(sunPct);
  sunVal.textContent = `${sunPct}%`;
  rainRange.value = String(rainPct);
  rainVal.textContent = `${rainPct}%`;
  capVal.textContent = String(Math.round(computeCarryingCapacity(state)));
  nutrientVal.textContent = String(roundMetric(state.nutrients));

  curveGrass.setAttribute('points', buildPolyline(state.history, 'grass', LIMITS.grass[1]));
  curveRabbit.setAttribute('points', buildPolyline(state.history, 'rabbit', LIMITS.rabbit[1]));
  curveFox.setAttribute('points', buildPolyline(state.history, 'fox', LIMITS.fox[1]));

  playBtn.setAttribute('aria-pressed', String(running));
  playBtn.textContent = running ? t('pauseBtn') : t('playBtn');

  for (const btn of speedButtons) {
    btn.classList.toggle('is-active', Number(btn.dataset.speed) === speed);
  }
  for (const btn of presetButtons) {
    btn.classList.toggle('is-active', btn.dataset.preset === state.presetId);
  }
  for (const btn of viewButtons) {
    btn.classList.toggle('is-active', btn.dataset.view === currentView);
  }

  if (sceneApi) {
    sceneApi.setEcosystemState(state, health.score);
  }
  audio.updateAtmosphere(state);
}

function applyI18n() {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  for (const el of document.querySelectorAll('[data-t]')) {
    const key = el.dataset.t;
    if (I18N[lang][key] !== undefined) {
      el.textContent = I18N[lang][key];
    }
  }
  langBtn.textContent = lang === 'zh' ? 'EN' : '中';
  demoBtnLabel.textContent = demoActive ? t('demoStop') : t('demoStart');
  renderLogs();
  renderAll();
  if (demoActive) renderDemoCard();
}

function applyTheme() {
  document.documentElement.dataset.theme = theme;
  themeBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
  if (sceneApi) sceneApi.setTheme(theme);
}

function restartSimLoop() {
  if (simTimer) {
    clearInterval(simTimer);
    simTimer = null;
  }
  if (!running) return;
  const intervalMs = Math.max(160, Math.round(760 / speed));
  simTimer = setInterval(() => {
    if (document.hidden) return;
    state = stepEco(state, 1);
    renderAll();
  }, intervalMs);
}

function setCameraView(viewName, immediate = false) {
  currentView = viewName;
  if (sceneApi) sceneApi.setView(viewName, immediate);
  renderAll();
}

// ---- 5 步流程化引导演示 ----
const DEMO_STEP_CONFIGS = [
  () => {
    state = createPresetState('balanced');
    running = true;
    speed = 1;
    setCameraView('overview');
  },
  () => {
    state = applyIntervention(createPresetState('balanced'), {
      type: 'setClimate',
      sunlight: 1.35,
      rainfall: 1.35,
    });
    state = stepEco(state, 8);
    running = true;
    speed = 2;
    setCameraView('meadow');
  },
  () => {
    state = createPresetState('balanced');
    state = stepEco(state, 18);
    running = true;
    speed = 4;
    setCameraView('bay');
  },
  () => {
    state = createPresetState('noFox');
    state = stepEco(state, 12);
    running = true;
    speed = 4;
    setCameraView('meadow');
  },
  () => {
    state = createPresetState('rewild');
    running = true;
    speed = 1;
    setCameraView('section');
  },
];

function clearDemoTimers() {
  if (demoAutoTimer) {
    clearTimeout(demoAutoTimer);
    demoAutoTimer = null;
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
  const stepText = I18N[lang].demoSteps[demoStepIndex];
  const total = DEMO_STEP_CONFIGS.length;
  demoBadge.textContent = lang === 'zh'
    ? `步骤 ${demoStepIndex + 1} / ${total}`
    : `Step ${demoStepIndex + 1} / ${total}`;
  demoTitle.textContent = stepText.title;
  demoWhat.textContent = stepText.what;
  demoHow.textContent = stepText.how;
  demoStatus.textContent = demoAutoPaused ? t('demoPaused') : t('demoAuto');
  demoPrevBtn.disabled = demoStepIndex === 0;
  demoNextBtn.textContent = demoStepIndex === total - 1 ? t('demoFinish') : t('demoNext');

  const dotEls = [...demoDots.querySelectorAll('span')];
  dotEls.forEach((dot, idx) => {
    dot.classList.toggle('is-done', idx < demoStepIndex);
    dot.classList.toggle('is-current', idx === demoStepIndex);
  });
}

function scheduleDemoAutoAdvance() {
  clearDemoTimers();
  if (!demoActive || demoAutoPaused) return;
  if (demoStepIndex >= DEMO_STEP_CONFIGS.length - 1) return;
  // 双帧渲染后再计时 7.5s，避免慢帧竞态
  demoRaf1 = requestAnimationFrame(() => {
    demoRaf2 = requestAnimationFrame(() => {
      if (!demoActive || demoAutoPaused) return;
      demoAutoTimer = setTimeout(() => {
        if (!demoActive || demoAutoPaused) return;
        applyDemoStep(demoStepIndex + 1, false);
      }, 7500);
    });
  });
}

function applyDemoStep(index, manual = false) {
  demoStepIndex = Math.max(0, Math.min(DEMO_STEP_CONFIGS.length - 1, index));
  if (manual) demoAutoPaused = true;
  DEMO_STEP_CONFIGS[demoStepIndex]();
  restartSimLoop();
  renderAll();
  renderDemoCard();
  scheduleDemoAutoAdvance();
}

function startDemo() {
  if (demoActive) return;
  preDemoSnapshot = {
    state: cloneState(state),
    running,
    speed,
    view: currentView,
  };
  demoActive = true;
  demoAutoPaused = false;
  demoBtn.setAttribute('aria-pressed', 'true');
  demoBtnIcon.textContent = '⏹';
  demoBtnLabel.textContent = t('demoStop');
  demoCard.hidden = false;

  // 移动端启动演示时自动收起实验抽屉，保证 3D 视野清晰
  panel.classList.remove('is-open');
  panelToggleBtn.setAttribute('aria-expanded', 'false');

  applyDemoStep(0, false);
  audio.playChime(580);
}

function exitDemo({ restore = true } = {}) {
  if (!demoActive) return;
  clearDemoTimers();
  demoActive = false;
  demoCard.hidden = true;
  demoBtn.setAttribute('aria-pressed', 'false');
  demoBtnIcon.textContent = '▶';
  demoBtnLabel.textContent = t('demoStart');

  if (restore && preDemoSnapshot) {
    state = cloneState(preDemoSnapshot.state);
    running = preDemoSnapshot.running;
    speed = preDemoSnapshot.speed;
    currentView = preDemoSnapshot.view;
    if (sceneApi) sceneApi.setView(currentView);
    restartSimLoop();
    renderAll();
  }
  preDemoSnapshot = null;
}

function handoverDemo() {
  if (!demoActive) return;
  exitDemo({ restore: false });
}

// ---- 事件绑定 ----
demoBtn.addEventListener('click', () => {
  if (demoActive) exitDemo({ restore: true });
  else startDemo();
});

demoCloseBtn.addEventListener('click', () => exitDemo({ restore: true }));

demoPrevBtn.addEventListener('click', () => {
  if (demoStepIndex > 0) applyDemoStep(demoStepIndex - 1, true);
});

demoNextBtn.addEventListener('click', () => {
  if (demoStepIndex < DEMO_STEP_CONFIGS.length - 1) {
    applyDemoStep(demoStepIndex + 1, true);
  } else {
    // 最后一步点「开始实验」平滑接管当前重建挑战起点
    handoverDemo();
  }
});

playBtn.addEventListener('click', () => {
  handoverDemo();
  running = !running;
  restartSimLoop();
  renderAll();
});

stepBtn.addEventListener('click', () => {
  handoverDemo();
  state = stepEco(state, 1);
  renderAll();
});

resetBtn.addEventListener('click', () => {
  handoverDemo();
  state = createPresetState(state.presetId || 'balanced');
  renderAll();
});

for (const btn of speedButtons) {
  btn.addEventListener('click', () => {
    handoverDemo();
    speed = Number(btn.dataset.speed) || 1;
    restartSimLoop();
    renderAll();
  });
}

for (const btn of presetButtons) {
  btn.addEventListener('click', () => {
    handoverDemo();
    const pid = btn.dataset.preset;
    if (!PRESETS[pid]) return;
    state = createPresetState(pid);
    renderAll();
    audio.playChime(480);
  });
}

for (const btn of speciesButtons) {
  btn.addEventListener('click', () => {
    handoverDemo();
    const species = btn.dataset.species;
    const delta = Number(btn.dataset.delta) || 0;
    state = applyIntervention(state, { type: 'deltaSpecies', species, delta });
    renderAll();
    audio.playChime(delta > 0 ? 640 : 390);
  });
}

sunRange.addEventListener('input', () => {
  handoverDemo();
  state = applyIntervention(state, { type: 'setClimate', sunlight: Number(sunRange.value) / 100 });
  renderAll();
});

rainRange.addEventListener('input', () => {
  handoverDemo();
  state = applyIntervention(state, { type: 'setClimate', rainfall: Number(rainRange.value) / 100 });
  renderAll();
});

for (const btn of viewButtons) {
  btn.addEventListener('click', () => {
    handoverDemo();
    setCameraView(btn.dataset.view);
  });
}

recordBtn.addEventListener('click', () => {
  handoverDemo();
  logs.unshift({
    zh: formatSnapshotSummary(state, 'zh'),
    en: formatSnapshotSummary(state, 'en'),
  });
  if (logs.length > 20) logs.length = 20;
  saveLogs();
  renderLogs();
  audio.playChime(720);
});

clearLogBtn.addEventListener('click', () => {
  logs = [];
  saveLogs();
  renderLogs();
});

soundBtn.addEventListener('click', () => {
  const on = audio.setEnabled(!audio.isEnabled());
  soundBtn.setAttribute('aria-pressed', String(on));
  soundBtn.textContent = on ? '🔊' : '🔇';
  if (on) {
    audio.updateAtmosphere(state);
    audio.playChime(520);
  }
});

themeBtn.addEventListener('click', () => {
  theme = theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('kidslab.theme', theme); } catch { /* ignore */ }
  applyTheme();
});

langBtn.addEventListener('click', () => {
  lang = lang === 'zh' ? 'en' : 'zh';
  try { localStorage.setItem('kidslab.lang', lang); } catch { /* ignore */ }
  applyI18n();
});

panelToggleBtn.addEventListener('click', () => {
  const open = panel.classList.toggle('is-open');
  panelToggleBtn.setAttribute('aria-expanded', String(open));
});

// ---- 初始化 3D 场景 ----
try {
  sceneApi = createEcoIslandScene(canvas, {
    onUserInteract: () => {
      handoverDemo();
    },
  });
} catch {
  nogl.hidden = false;
}

applyTheme();
applyI18n();
restartSimLoop();
