import { DEFAULT_STATE, WATER_SOURCES, computePurification, normalizeState } from './model.mjs';
import { createIslandWaterScene } from './scene.js';
import { createWaterAudio } from './audio.js';

const STORAGE_KEY = 'kidslab.island-water';
const PROGRESS_KEY = 'kidslab.progress.island-water';
const $ = (id) => document.getElementById(id);

const I18N = {
  zh: {
    pageTitle: '🏝️ 荒岛净水师 · KidsLab',
    back: '返回平台',
    title: '荒岛净水师',
    demoStart: '完整演示',
    demoStop: '退出演示',
    panelBtn: '实验台',
    nogl: '浏览器暂时跑不了 3D 净水实验台，请换一个支持 WebGL 的浏览器再试。',
    hudTurbidity: '浊度',
    hudSalt: '含盐度 TDS',
    hudOdor: '异味残余',
    hudVerdict: '饮用判定',
    viewOverview: '全景流水线',
    viewFilter: '沉淀与过滤',
    viewMicro: '微粒透视',
    viewDistill: '蒸馏冷凝',
    demoWhatTag: '这是什么',
    demoPlayTag: '怎么玩',
    demoPrev: '上一步',
    demoNext: '下一步',
    demoFinish: '完成演示',
    demoAuto: '自动播放中 · 点击场景或按钮可随时接管',
    demoPaused: '已暂停 · 点击下一步继续',
    secSource: '1. 选择原水',
    srcRiver: '🌊 浑浊河水',
    srcSea: '🧂 清澈海水',
    srcMixed: '🏝️ 泥沙咸水',
    secPipeline: '2. 净水流水线工位',
    microToggle: '🔬 微粒透视',
    stSediment: '工位 1 · 沉淀池',
    stAlum: '加明矾絮凝（加速沉降）',
    stFilter: '工位 2 · 多层过滤塔',
    stCarbon: '启用活性炭层（去异味色素）',
    stDistill: '工位 3 · 加热蒸馏器',
    runPipeline: '启动净水流水线',
    secDiag: '3. 科学水质诊断',
    stg1Short: '沉淀后',
    stg2Short: '过滤后',
    stg3Short: '蒸馏后',
    secLogs: '4. 实验记录',
    saveLog: '记录本次',
    clearLog: '清空',
    logEmpty: '点击「记录本次」对比不同原水与净水组合。',
    lblS1: '1 · 沉淀池',
    lblS2: '2 · 多层过滤塔',
    lblS3: '3 · 加热蒸馏器',
    lblCup: '成品收集杯',
    sourceMeta: {
      river: '原水含大量泥沙与腐叶异味（88 NTU），但几乎不含盐（180 ppm）。',
      sea: '原水看起来清澈（6 NTU），但溶解了超高浓度海盐（35000 ppm）。',
      mixed: '荒岛最棘手的混合水：既有重度泥沙异味（96 NTU），又含大量海盐（28000 ppm）。',
    },
    verdicts: {
      drinkable: { badge: '安全直饮', title: '✅ 达标！可以安全直饮', body: '浊度、含盐度与异味全部达标。' },
      drinkable_with_scaling: { badge: '可饮（易结垢）', title: '⚠️ 可饮用，但蒸馏瓶易结垢', body: '蒸馏获得了纯净淡水，但未先除泥沙。' },
      clear_but_salty: { badge: '清澈但仍咸', title: '🧂 清澈见底的水依然是咸的！', body: '多层过滤拦住了泥沙让水变清，但溶解的盐离子会畅通无阻穿过所有滤层，必须加热蒸馏才能除盐。' },
      clear_but_odor: { badge: '清澈但有异味', title: '🫧 水变清了，但仍有异味色素', body: '开启活性炭吸附层（或蒸馏）即可去除残留异味。' },
      turbid_and_salty: { badge: '浑浊且含盐', title: '🚫 既浑浊又含高盐，不能饮用', body: '需要先沉淀过滤除掉悬浮泥沙，再通过加热蒸馏分离溶解盐。' },
      turbid: { badge: '浑浊不可饮', title: '🚫 仍有悬浮泥沙，不能直接喝', body: '开启沉淀池与多层过滤塔即可让河水清澈达标。' },
      raw_unprocessed: { badge: '未处理原水', title: '💧 尚未开启任何净水工位', body: '打开下方的沉淀、过滤或蒸馏工位，再启动净水流水线观察变化。' },
    },
    efficiencyHint: {
      river_optimal: ' 河水含盐极低，用沉淀 + 过滤（含活性炭）即可直饮，省去蒸馏更节能！',
      river_overkill: ' 提示：河水原本就不咸，只用沉淀 + 过滤其实就够了，无需额外消耗燃料蒸馏。',
      sea_optimal: ' 清澈海水几乎无泥沙，直接加热蒸馏就能高效取得纯淡水！',
      sea_overkill: ' 提示：海水本身较清澈，跳过沉淀过滤直接蒸馏会更省事。',
      mixed_optimal: ' 沉淀 → 过滤 → 蒸馏三步协同，既除泥防结垢又脱盐，是最优方案！',
    },
    scalingWarn: '⚠️ 泥沙未先沉淀过滤就直接烧煮，容易在烧瓶底形成厚泥垢甚至暴沸，建议先沉淀与过滤！',
    bypassed: '已跳过',
    demoSteps: [
      {
        title: '认识 3D 荒岛净水工坊与三类原水',
        what: '工作台上依次排列着沉淀池、多层过滤塔与加热蒸馏器；当前注入的是最棘手的「泥沙咸水」（96 NTU 浊度、28000 ppm 含盐）。',
        play: '先看左上角实时仪表：此时三大工位都未开启，收集杯亮红灯，水既浑浊又很咸。',
      },
      {
        title: '工位 1 · 沉淀池：重力让大颗粒泥沙先沉底',
        what: '开启沉淀池并加入明矾絮凝后，较重的泥沙颗粒聚团沉到缸底形成泥层，上层水浊度大幅下降，但溶解盐丝毫未减。',
        play: '观察左侧透明水缸底部渐渐堆起的泥沙层，以及左上角浊度直降、含盐度却仍为 28000 ppm。',
      },
      {
        title: '工位 2 · 多层过滤塔与“清澈的咸水”真相',
        what: '水流穿过粗鹅卵石 → 细石英砂 → 黑色活性炭 → 白色滤棉后变得清澈见底；开启「微粒透视」可见青白色溶解盐离子依然畅通穿过所有滤层！',
        play: '这就是核心科学真相：清澈不等于能喝！过滤只能拦住不溶悬浮物，拦不住溶解在溶液里的盐。',
      },
      {
        title: '工位 3 · 加热蒸馏与冷凝取纯淡水',
        what: '篝火把水加热汽化成水蒸气，经冷凝管液化成晶莹纯水滴落收集杯；不易挥发的海盐留在烧瓶底部析出白色结晶盐壳！',
        play: '看看右侧收集杯亮起安全直饮绿灯：含盐度接近 0 ppm，微粒透视下盐离子彻底消失。',
      },
      {
        title: '荒岛净水任务交给你！',
        what: '不同水源的最优方案不同：例如现在切换为「浑浊河水」，它原本就不咸，只需沉淀 + 过滤（含活性炭）即可安全直饮，不必浪费篝火燃料。',
        play: '点击退出或直接操作右侧实验台，试试为「清澈海水」「浑浊河水」「泥沙咸水」搭配最省力的净水流水线并记录对比！',
      },
    ],
  },
  en: {
    pageTitle: '🏝️ Island Water Master · KidsLab',
    back: 'Back',
    title: 'Island Water Master',
    demoStart: 'Guided Demo',
    demoStop: 'Exit Demo',
    panelBtn: 'Lab Panel',
    nogl: 'Your browser cannot run the 3D WebGL water lab right now. Please try a WebGL-capable browser.',
    hudTurbidity: 'Turbidity',
    hudSalt: 'Salinity TDS',
    hudOdor: 'Odor Left',
    hudVerdict: 'Drinkability',
    viewOverview: 'Full Line',
    viewFilter: 'Settle & Filter',
    viewMicro: 'Micro X-Ray',
    viewDistill: 'Distillation',
    demoWhatTag: 'What it is',
    demoPlayTag: 'How to play',
    demoPrev: 'Prev',
    demoNext: 'Next',
    demoFinish: 'Finish',
    demoAuto: 'Auto-playing · Interact anytime to take over',
    demoPaused: 'Paused · Click Next to continue',
    secSource: '1. Raw Water Source',
    srcRiver: '🌊 Muddy River',
    srcSea: '🧂 Clear Seawater',
    srcMixed: '🏝️ Muddy Saltwater',
    secPipeline: '2. Purification Stations',
    microToggle: '🔬 Micro X-Ray',
    stSediment: 'Station 1 · Sedimentation',
    stAlum: 'Add Alum Flocculant (faster)',
    stFilter: 'Station 2 · Multi-Layer Filter',
    stCarbon: 'Activated Carbon (odor/color)',
    stDistill: 'Station 3 · Distillation Rig',
    runPipeline: 'Run Water Pipeline',
    secDiag: '3. Water Quality Diagnosis',
    stg1Short: 'Settled',
    stg2Short: 'Filtered',
    stg3Short: 'Distilled',
    secLogs: '4. Experiment Log',
    saveLog: 'Save Run',
    clearLog: 'Clear',
    logEmpty: 'Click "Save Run" to compare sources and station combos.',
    lblS1: '1 · Settling Tank',
    lblS2: '2 · Filter Tower',
    lblS3: '3 · Distillation',
    lblCup: 'Output Cup',
    sourceMeta: {
      river: 'High mud & leaf odor (88 NTU), but very low dissolved salt (180 ppm).',
      sea: 'Looks clear (6 NTU), but packed with dissolved sea salt (35,000 ppm).',
      mixed: 'Toughest island water: heavy mud & odor (96 NTU) plus high salt (28,000 ppm).',
    },
    verdicts: {
      drinkable: { badge: 'Safe to Drink', title: '✅ Safe Drinking Water!', body: 'Turbidity, salinity, and odor all meet safe drinking limits.' },
      drinkable_with_scaling: { badge: 'Safe (Scaling!)', title: '⚠️ Drinkable, but Mud Scaling Risk', body: 'Distillation produced fresh water, but skipping pre-filtration coats the flask with mud.' },
      clear_but_salty: { badge: 'Clear but Salty', title: '🧂 Crystal-Clear Water Can Still Be Salty!', body: 'Filtration traps insoluble mud, yet dissolved salt ions pass straight through every filter layer. Distill to remove salt.' },
      clear_but_odor: { badge: 'Clear, Has Odor', title: '🫧 Clear Water, Odor Remains', body: 'Enable the activated carbon layer (or distill) to remove remaining odor and tint.' },
      turbid_and_salty: { badge: 'Muddy & Salty', title: '🚫 Both Muddy and Salty', body: 'Settle and filter out suspended mud first, then distill to separate dissolved salt.' },
      turbid: { badge: 'Too Muddy', title: '🚫 Suspended Mud Remains', body: 'Turn on sedimentation and multi-layer filtration to clarify river water.' },
      raw_unprocessed: { badge: 'Raw Water', title: '💧 No Stations Active Yet', body: 'Enable settling, filtering, or distillation below and run the water pipeline.' },
    },
    efficiencyHint: {
      river_optimal: ' River water is already fresh—settling + carbon filtration is the smart, fuel-saving choice!',
      river_overkill: ' Tip: River water has almost no salt, so settling + filtering alone saves campfire fuel.',
      sea_optimal: ' Clear seawater has little mud—direct distillation gets pure freshwater efficiently!',
      sea_overkill: ' Tip: Seawater is already clear, so direct distillation is simpler.',
      mixed_optimal: ' Settle → Filter → Distill prevents flask scaling and removes all salt—optimal!',
    },
    scalingWarn: '⚠️ Boiling muddy water without settling & filtering causes heavy mud scaling inside the flask!',
    bypassed: 'Bypassed',
    demoSteps: [
      {
        title: 'Meet the 3D Island Water Lab & 3 Sources',
        what: 'Three transparent stations sit on the beach workbench: Settling Tank, Multi-Layer Filter Tower, and Distillation Rig. Loaded with Muddy Saltwater (96 NTU, 28,000 ppm salt).',
        play: 'Check the top-left HUD: with all stations off, the cup glows red—both muddy and salty.',
      },
      {
        title: 'Station 1 · Gravity Settling Drops Heavy Mud',
        what: 'Turning on Sedimentation with alum flocculant pulls suspended mud to the bottom bed, slashing turbidity while leaving dissolved salt unchanged.',
        play: 'Watch the mud layer build at the tank floor as turbidity plunges—yet salinity stays 28,000 ppm.',
      },
      {
        title: 'Station 2 · Filter Tower & the "Clear Salty Water" Truth',
        what: 'Pebbles → quartz sand → activated carbon → cotton make water crystal clear. With Micro X-Ray ON, glowing cyan salt ions stream straight through every layer!',
        play: 'Key science insight: clear does not mean drinkable! Filters trap insoluble particles, never dissolved salt.',
      },
      {
        title: 'Station 3 · Boiling & Condensation Yield Pure Freshwater',
        what: 'The campfire boils water into rising steam that condenses into pure droplets in the cup, leaving white sea-salt crystals behind in the flask.',
        play: 'The output cup halo turns emerald green: salinity drops near 0 ppm and all salt ions vanish!',
      },
      {
        title: 'Your Turn to Master Island Water!',
        what: 'Match the rig to the source: Muddy River water has almost no salt, so Settling + Carbon Filtering makes it drinkable without wasting fuel on distillation.',
        play: 'Exit or adjust any switch to find the smartest pipeline for River, Seawater, and Muddy Saltwater, then save runs to compare!',
      },
    ],
  },
};

const DEMO_CONFIGS = [
  {
    state: { sourceId: 'mixed', sediment: false, alum: false, filter: false, carbon: true, distill: false, microView: false },
    view: 'overview',
  },
  {
    state: { sourceId: 'mixed', sediment: true, alum: true, filter: false, carbon: true, distill: false, microView: false },
    view: 'filter',
  },
  {
    state: { sourceId: 'mixed', sediment: true, alum: true, filter: true, carbon: true, distill: false, microView: true },
    view: 'micro',
  },
  {
    state: { sourceId: 'mixed', sediment: true, alum: true, filter: true, carbon: true, distill: true, microView: true },
    view: 'distill',
  },
  {
    state: { sourceId: 'river', sediment: true, alum: false, filter: true, carbon: true, distill: false, microView: false },
    view: 'overview',
  },
];

function getLang() {
  return document.documentElement.lang.startsWith('en') ? 'en' : 'zh';
}

function t(key) {
  const dict = I18N[getLang()] || I18N.zh;
  return dict[key] ?? I18N.zh[key] ?? key;
}

// =========================================================================
// App State & Persistence
// =========================================================================
let state = normalizeState(DEFAULT_STATE);
let currentView = 'overview';
let panelOpen = false;
let logs = [];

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
  if (demoActive) return; // Never pollute localStorage during guided demo
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ state, logs }));
  } catch { /* ignore */ }
}

function markCompletedIfDrinkable(result) {
  if (demoActive || !result?.final?.drinkable) return;
  try {
    if (window.KidsLab?.progress?.complete) {
      window.KidsLab.progress.complete('island-water');
    } else {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify({ status: 'completed', updatedAt: Date.now() }));
    }
  } catch { /* ignore */ }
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
  if (!demoActive || demoPaused || demoStep >= DEMO_CONFIGS.length - 1) return;
  // Double-rAF ensures the step renders visually before starting the 7.5s timer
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
    state: { ...state },
    view: currentView,
    panelOpen,
  };
  demoActive = true;
  demoPaused = false;
  demoStep = 0;
  // Auto-collapse drawer on mobile so the 3D scene & demo card are unobstructed
  if (window.innerWidth <= 860) {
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
  state = normalizeState(cfg.state);
  currentView = cfg.view;
  scene3d?.setView(currentView);
  scene3d?.triggerFlow();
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
    // Handover mode: keep current demo state and persist it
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
const audio = createWaterAudio();
const scene3d = createIslandWaterScene($('waterScene'), {
  onInteract: () => handoverIfDemo(),
});
if (!scene3d) {
  $('nogl').hidden = false;
}

// =========================================================================
// Rendering UI & Syncing to 3D Scene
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
    const srcLabel = entry.sourceId === 'river' ? dict.srcRiver
      : entry.sourceId === 'sea' ? dict.srcSea : dict.srcMixed;
    const verdict = dict.verdicts[entry.verdictKey]?.badge || entry.verdictKey;
    const left = document.createElement('span');
    left.textContent = `${srcLabel} · ${entry.stepsText}`;
    const right = document.createElement('b');
    right.textContent = `${entry.turbidityNtu} NTU / ${entry.saltPpm} ppm · ${verdict}`;
    li.append(left, right);
    list.appendChild(li);
  }
}

function renderAll() {
  const result = computePurification(state);
  const dict = I18N[getLang()] || I18N.zh;
  const { final, afterSediment, afterFilter, afterDistill } = result;

  // Sync HUD
  $('hudTurbidity').textContent = `${final.turbidityNtu} NTU`;
  $('hudSalt').textContent = `${final.saltPpm.toLocaleString()} ppm`;
  $('hudOdor').textContent = `${final.odorPct}%`;

  const vInfo = dict.verdicts[final.verdictKey] || dict.verdicts.raw_unprocessed;
  $('hudVerdict').textContent = vInfo.badge;
  const toneClass = final.drinkable ? 'is-ok'
    : (final.verdictKey === 'clear_but_salty' || final.verdictKey === 'clear_but_odor') ? 'is-warn' : 'is-bad';
  const vChip = $('hudVerdictChip');
  vChip.classList.remove('is-ok', 'is-warn', 'is-bad');
  vChip.classList.add(toneClass);

  // Sync Source buttons & meta
  document.querySelectorAll('[data-source]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.source === state.sourceId);
  });
  $('sourceMeta').textContent = dict.sourceMeta[state.sourceId];

  // Sync Station checkboxes
  $('toggleSediment').checked = state.sediment;
  $('toggleAlum').checked = state.alum;
  $('toggleAlum').disabled = !state.sediment;
  $('toggleAlum').closest('.sub-toggle').classList.toggle('is-disabled', !state.sediment);

  $('toggleFilter').checked = state.filter;
  $('toggleCarbon').checked = state.carbon;
  $('toggleCarbon').disabled = !state.filter;
  $('toggleCarbon').closest('.sub-toggle').classList.toggle('is-disabled', !state.filter);

  $('toggleDistill').checked = state.distill;
  $('toggleMicro').checked = state.microView;

  // Sync Camera preset pills
  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.view === currentView);
  });

  // Sync Diagnosis Card
  const diag = $('diagCard');
  diag.classList.remove('is-ok', 'is-warn', 'is-bad');
  diag.classList.add(toneClass);
  $('diagTitle').textContent = vInfo.title;

  let extra = '';
  if (final.drinkable) {
    const effKey = `${state.sourceId}_${final.efficiency}`;
    if (dict.efficiencyHint[effKey]) extra = dict.efficiencyHint[effKey];
  }
  $('diagBody').textContent = vInfo.body + extra;

  const warnEl = $('diagScaling');
  warnEl.hidden = !final.scalingRisk;
  warnEl.textContent = dict.scalingWarn;

  // Stage-by-stage readout
  $('stage1Val').textContent = afterSediment.active
    ? `${afterSediment.turbidityNtu} NTU`
    : dict.bypassed;
  $('stage2Val').textContent = afterFilter.active
    ? `${afterFilter.turbidityNtu} NTU / ${afterFilter.saltPpm} ppm`
    : dict.bypassed;
  $('stage3Val').textContent = afterDistill.active
    ? `${afterDistill.saltPpm} ppm`
    : dict.bypassed;

  // Update 3D scene
  scene3d?.applyResult(result);
  markCompletedIfDrinkable(result);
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
  const theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  $('themeBtn').textContent = theme === 'dark' ? '☀️' : '🌙';
  $('soundBtn').textContent = audio.enabled ? '🔊' : '🔇';
  $('soundBtn').setAttribute('aria-pressed', String(audio.enabled));

  scene3d?.setTheme(theme);
  scene3d?.setLabels({
    s1: dict.lblS1,
    s2: dict.lblS2,
    s3: dict.lblS3,
    cup: dict.lblCup,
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
  if (next) audio.playDrop(820);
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
  renderPanelDrawer();
});

document.querySelectorAll('[data-source]').forEach((btn) => {
  btn.addEventListener('click', () => {
    handoverIfDemo();
    state = normalizeState({ ...state, sourceId: btn.dataset.source });
    scene3d?.triggerFlow();
    audio.playFlow();
    persistState();
    renderAll();
  });
});

function bindToggle(id, field) {
  $(id).addEventListener('change', (e) => {
    handoverIfDemo();
    state = normalizeState({ ...state, [field]: e.target.checked });
    scene3d?.triggerFlow();
    audio.playDrop(e.target.checked ? 920 : 620);
    persistState();
    renderAll();
  });
}

bindToggle('toggleSediment', 'sediment');
bindToggle('toggleAlum', 'alum');
bindToggle('toggleFilter', 'filter');
bindToggle('toggleCarbon', 'carbon');
bindToggle('toggleDistill', 'distill');
bindToggle('toggleMicro', 'microView');

$('runPipelineBtn').addEventListener('click', () => {
  handoverIfDemo();
  scene3d?.triggerFlow();
  const res = computePurification(state);
  audio.playFlow();
  setTimeout(() => {
    if (res.final.drinkable) audio.playSuccess();
    else audio.playWarning();
  }, 450);
  renderAll();
});

document.querySelectorAll('[data-view]').forEach((btn) => {
  btn.addEventListener('click', () => {
    handoverIfDemo();
    currentView = btn.dataset.view;
    scene3d?.setView(currentView);
    renderAll();
  });
});

$('saveLogBtn').addEventListener('click', () => {
  handoverIfDemo();
  const res = computePurification(state);
  const steps = [];
  if (state.sediment) steps.push(state.alum ? 'S1+' : 'S1');
  if (state.filter) steps.push(state.carbon ? 'S2+' : 'S2');
  if (state.distill) steps.push('S3');
  logs.unshift({
    sourceId: state.sourceId,
    stepsText: steps.length ? steps.join('→') : '-',
    turbidityNtu: res.final.turbidityNtu,
    saltPpm: res.final.saltPpm,
    verdictKey: res.final.verdictKey,
  });
  logs = logs.slice(0, 12);
  persistState();
  renderLogs();
  audio.playDrop(1040);
});

$('clearLogBtn').addEventListener('click', () => {
  handoverIfDemo();
  logs = [];
  persistState();
  renderLogs();
});

// Initial paint
renderChrome();
renderPanelDrawer();
