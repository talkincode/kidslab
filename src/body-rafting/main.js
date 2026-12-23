// Controller for 3D Digestive Rafting Lab (i18n, UI, 5-step Guided Demo, Audio & Logs)
import {
  FOODS,
  NUTRIENT_KEYS,
  computeDigestionState,
  getStationById,
  createLogEntry,
  serializeLogs,
  deserializeLogs,
} from './model.mjs';
import { createDigestiveScene } from './scene.js';
import { createAudio } from './audio.js';

const STORAGE_LOGS = 'kidslab.bodyRafting.logs';
const DEMO_STEP_MS = 7500;

const TEXT = {
  zh: {
    title: '消化道漂流记',
    sub: '3D 人体消化实验室',
    demoStart: '▶ 完整演示',
    demoStop: '⏹ 退出演示',
    hudTimeLabel: '耗时',
    hudAbsorbLabel: '已吸收',
    viewOverview: '全身全景',
    viewRaft: '跟随小船',
    viewStomach: '胃与肝胆胰',
    viewIntestine: '小肠吸收',
    foodCardTitle: '1. 选择漂流食物',
    voyageTitle: '2. 漂流进度与 6 大站点',
    play: '▶ 自动漂流',
    pause: '⏸ 暂停漂流',
    xrayLabel: '🔬 消化液与吸收透视',
    torsoLabel: '🧬 透明人体罩',
    nutrientTitle: '3. 营养分解仪表盘',
    totalAbsorbPrefix: '已吸收入血',
    stationCardTitle: '为什么需要这一站？',
    logTitle: '4. 漂流观测记录',
    recordLogBtn: '📝 记录本站',
    clearLogBtn: '清空',
    logEmpty: '点击「记录本站」保存食物在不同器官的 pH 与吸收率。',
    remShort: '余',
    absShort: '吸',
    notAbsorbed: '不吸收（促蠕动）',
    nutrients: {
      starch: '🌾 淀粉',
      protein: '🥩 蛋白质',
      fat: '🧈 脂肪',
      water: '💧 水分',
      fiber: '🥬 膳食纤维',
    },
    demoWhatTag: '这是什么',
    demoPlayTag: '怎么玩',
    demoPrev: '← 上一步',
    demoNext: '下一步 →',
    demoDone: '完成演示 ✓',
    demoAutoHint: '自动播放中 · 点击画面可自由接管',
    demoManualHint: '手动步进 · 随时可继续探索',
    demoSteps: [
      {
        title: '欢迎登上 3D 食物漂流小船！',
        what: '这是一座透明 3D 人体消化实验室。我们给小船装上了营养最全的「芝士汉堡」，从口腔出发：牙齿先把它嚼碎，发光唾液腺分泌的唾液淀粉酶立刻开工分解淀粉！',
        play: '拖动 3D 人体可旋转观察口腔、食道、胃、肝胆胰、小肠和大肠的真实空间位置。',
      },
      {
        title: '胃部搅拌站：强酸 pH 1.8 拆解蛋白质！',
        what: '小船经由 25 cm 肌肉蠕动的食道滑进 J 形胃袋。胃里冒泡的强酸胃液（pH≈1.8）能杀菌并激活胃蛋白酶，把汉堡里的蛋白质初步拆成小段！',
        play: '观察左侧实时 HUD 的 pH 骤降到 1.8，以及胃里不断上升的酸性气泡动画。',
      },
      {
        title: '小肠 + 肝胆胰：真正的吸收主战场！',
        what: '进入约 6 米长的盘曲小肠！红褐色肝脏旁的翡翠绿胆囊发射胆汁乳化脂肪，金黄色胰腺派出全套消化酶，淀粉、蛋白质和脂肪在这里彻底变成发光微粒被绒毛吸收入血！',
        play: '看右侧「营养分解仪表盘」，三大营养的吸收进度条正快速飙升，小肠周围绽放出发光营养微粒！',
      },
      {
        title: '大肠回收站：回收水分，膳食纤维立大功！',
        what: '小船驶入外圈约 1.5 米的大肠，蓝色水分子正不断被管壁吸回身体；无法被人体吸收的膳食纤维像温和的小扫帚，帮助残渣顺畅成形并送往直肠。',
        play: '注意看「膳食纤维」始终显示 0% 吸收，它正是守护大肠通畅的功臣！',
      },
      {
        title: '换你当人体消化指挥官！',
        what: '一场约 8–9 米、耗时 24–36 小时的生命漂流全貌尽在眼前！不同食物的营养吸收曲线大不相同。',
        play: '试试切换 🍎 脆苹果、🍚 香米饭或 🥦 绿西兰花，点击右上角 🌙 还能切到科技 X 光模式自由探索！',
      },
    ],
  },
  en: {
    title: 'Digestive Rafting',
    sub: '3D Human Digestion Lab',
    demoStart: '▶ Guided Demo',
    demoStop: '⏹ Exit Demo',
    hudTimeLabel: 'Time',
    hudAbsorbLabel: 'Absorbed',
    viewOverview: 'Full Body',
    viewRaft: 'Follow Raft',
    viewStomach: 'Stomach & Helpers',
    viewIntestine: 'Small Intestine',
    foodCardTitle: '1. Choose Food Cargo',
    voyageTitle: '2. Voyage & 6 Stations',
    play: '▶ Auto Raft',
    pause: '⏸ Pause',
    xrayLabel: '🔬 Enzymes & Absorption X-Ray',
    torsoLabel: '🧬 Translucent Torso',
    nutrientTitle: '3. Nutrient Breakdown',
    totalAbsorbPrefix: 'Absorbed',
    stationCardTitle: 'Why Do We Need This Station?',
    logTitle: '4. Observation Log',
    recordLogBtn: '📝 Log Station',
    clearLogBtn: 'Clear',
    logEmpty: 'Click "Log Station" to record pH and absorption at any organ.',
    remShort: 'Left',
    absShort: 'Abs',
    notAbsorbed: 'Not absorbed (sweeps colon)',
    nutrients: {
      starch: '🌾 Starch',
      protein: '🥩 Protein',
      fat: '🧈 Fat',
      water: '💧 Water',
      fiber: '🥬 Fiber',
    },
    demoWhatTag: 'What is this',
    demoPlayTag: 'How to play',
    demoPrev: '← Prev',
    demoNext: 'Next →',
    demoDone: 'Finish ✓',
    demoAutoHint: 'Auto-playing · Interact anytime to take over',
    demoManualHint: 'Manual step · Explore freely anytime',
    demoSteps: [
      {
        title: 'Welcome Aboard the 3D Food Raft!',
        what: 'Inside this translucent 3D human lab, our raft loads a nutrient-packed Cheeseburger at the mouth: teeth grind it while salivary amylase starts breaking down starch!',
        play: 'Drag to orbit the 3D body and inspect how the mouth, esophagus, stomach, liver, pancreas, and intestines fit together.',
      },
      {
        title: 'Stomach Churner: Strong Acid pH 1.8!',
        what: 'After 25 cm of wave-like esophagus peristalsis, the raft enters the J-shaped stomach. Strong acid (pH ~1.8) kills germs and activates pepsin to break down protein!',
        play: 'Watch the HUD pH plunge to 1.8 and see green acid bubbles churning inside the stomach.',
      },
      {
        title: 'Small Intestine + Liver & Pancreas: Absorption HQ!',
        what: 'Inside the 6-meter coiled small intestine, emerald bile from the gallbladder emulsifies fats and golden pancreatic enzymes finish breaking down starch, protein, and fat for villi absorption!',
        play: 'Watch the Nutrient Dashboard surge as glowing glucose and amino acid particles radiate into the bloodstream!',
      },
      {
        title: 'Large Intestine: Water Reclaim & Fiber Hero!',
        what: 'In the 1.5 m colon framing the abdomen, glowing blue water droplets are reclaimed while indigestible dietary fiber sweeps residue smoothly toward the rectum.',
        play: 'Notice Fiber stays at 0% absorbed—that is exactly how it keeps the colon moving smoothly!',
      },
      {
        title: 'Your Turn to Command Digestion!',
        what: 'You just toured the entire ~8–9 m, 24–36 hour voyage! Every food creates a completely different nutrient absorption curve.',
        play: 'Switch between 🍎 Apple, 🍚 Rice, and 🥦 Broccoli, or tap 🌙 for Sci-Fi X-Ray dark mode!',
      },
    ],
  },
};

const DEMO_CONFIGS = [
  { foodId: 'burger', progress: 0.04, view: 'overview', xray: true, torsoVisible: true },
  { foodId: 'burger', progress: 0.32, view: 'stomach_helpers', xray: true, torsoVisible: true },
  { foodId: 'burger', progress: 0.58, view: 'intestine', xray: true, torsoVisible: true },
  { foodId: 'burger', progress: 0.83, view: 'intestine', xray: true, torsoVisible: true },
  { foodId: 'burger', progress: 0.58, view: 'overview', xray: true, torsoVisible: true },
];

const $ = (id) => document.getElementById(id);
const els = {
  scene: $('digestiveScene'),
  appTitle: $('appTitle'),
  appSub: $('appSub'),
  demoBtn: $('demoBtn'),
  soundBtn: $('soundBtn'),
  themeBtn: $('themeBtn'),
  langBtn: $('langBtn'),
  panelToggleBtn: $('panelToggleBtn'),
  panel: $('controlPanel'),
  demoCard: $('demoCard'),
  demoBadge: $('demoBadge'),
  demoDots: $('demoDots'),
  demoCloseBtn: $('demoCloseBtn'),
  demoTitle: $('demoTitle'),
  demoWhatTag: $('demoWhatTag'),
  demoWhat: $('demoWhat'),
  demoPlayTag: $('demoPlayTag'),
  demoPlay: $('demoPlay'),
  demoPrevBtn: $('demoPrevBtn'),
  demoHint: $('demoHint'),
  demoNextBtn: $('demoNextBtn'),
  hudStation: $('hudStation'),
  hudPhPill: $('hudPhPill'),
  hudPh: $('hudPh'),
  hudTimeLabel: $('hudTimeLabel'),
  hudTime: $('hudTime'),
  hudAbsorbLabel: $('hudAbsorbLabel'),
  hudAbsorbed: $('hudAbsorbed'),
  foodCardTitle: $('foodCardTitle'),
  foodDesc: $('foodDesc'),
  voyageTitle: $('voyageTitle'),
  progressReadout: $('progressReadout'),
  playBtn: $('playBtn'),
  progressSlider: $('progressSlider'),
  xrayToggle: $('xrayToggle'),
  xrayLabel: $('xrayLabel'),
  torsoToggle: $('torsoToggle'),
  torsoLabel: $('torsoLabel'),
  nutrientTitle: $('nutrientTitle'),
  totalAbsorbPill: $('totalAbsorbPill'),
  totalAbsorbBar: $('totalAbsorbBar'),
  stationCardTitle: $('stationCardTitle'),
  stationEnzyme: $('stationEnzyme'),
  stationAction: $('stationAction'),
  stationWhy: $('stationWhy'),
  logTitle: $('logTitle'),
  recordLogBtn: $('recordLogBtn'),
  clearLogBtn: $('clearLogBtn'),
  logList: $('logList'),
};

const foodButtons = Array.from(document.querySelectorAll('[data-food]'));
const stationButtons = Array.from(document.querySelectorAll('[data-station]'));
const viewButtons = Array.from(document.querySelectorAll('[data-view]'));

const state = {
  lang: (() => { try { return localStorage.getItem('kidslab.lang') === 'en' ? 'en' : 'zh'; } catch { return 'zh'; } })(),
  theme: (() => { try { return localStorage.getItem('kidslab.theme') === 'dark' ? 'dark' : 'light'; } catch { return 'light'; } })(),
  foodId: 'burger',
  progress: 0.04,
  playing: false,
  xray: true,
  torsoVisible: true,
  view: 'overview',
  lastStationId: 'mouth',
  logs: [],
};

try {
  state.logs = deserializeLogs(localStorage.getItem(STORAGE_LOGS));
} catch {
  state.logs = [];
}

const demo = {
  active: false,
  step: 0,
  auto: true,
  timer: 0,
  rafA: 0,
  rafB: 0,
  snapshot: null,
};

const audio = createAudio();
const scene3d = createDigestiveScene(els.scene, {
  onUserInteract() {
    if (demo.active) exitDemo({ restore: false });
  },
});

function t() {
  return TEXT[state.lang] || TEXT.zh;
}

function saveLogs() {
  if (demo.active) return;
  try {
    localStorage.setItem(STORAGE_LOGS, serializeLogs(state.logs));
  } catch {
    // Ignore storage quota errors
  }
}

function renderLogs() {
  const dict = t();
  els.logList.innerHTML = '';
  if (!state.logs.length) {
    const li = document.createElement('li');
    li.className = 'log-empty';
    li.textContent = dict.logEmpty;
    els.logList.appendChild(li);
    return;
  }
  for (const item of state.logs) {
    const food = FOODS[item.foodId] || FOODS.burger;
    const station = getStationById(item.stationId);
    const li = document.createElement('li');
    li.className = 'log-item';
    const left = document.createElement('span');
    left.textContent = food.emoji + ' ' + station.name[state.lang] + ' (' + item.progressPct + '%)';
    const right = document.createElement('span');
    right.textContent = 'pH ' + item.ph.toFixed(1) + ' · ' + item.totalAbsorbedPct + '%';
    li.appendChild(left);
    li.appendChild(right);
    els.logList.appendChild(li);
  }
}

function renderI18n() {
  const dict = t();
  document.documentElement.lang = state.lang === 'en' ? 'en' : 'zh-CN';
  document.title = dict.title + ' · KidsLab';

  els.appTitle.textContent = dict.title;
  els.appSub.textContent = dict.sub;
  els.demoBtn.textContent = demo.active ? dict.demoStop : dict.demoStart;
  els.themeBtn.textContent = state.theme === 'dark' ? '☀️' : '🌙';
  els.langBtn.textContent = state.lang === 'zh' ? 'EN' : '中文';

  els.hudTimeLabel.textContent = dict.hudTimeLabel;
  els.hudAbsorbLabel.textContent = dict.hudAbsorbLabel;

  $('viewOverview').textContent = dict.viewOverview;
  $('viewRaft').textContent = dict.viewRaft;
  $('viewStomach').textContent = dict.viewStomach;
  $('viewIntestine').textContent = dict.viewIntestine;

  els.foodCardTitle.textContent = dict.foodCardTitle;
  for (const btn of foodButtons) {
    const f = FOODS[btn.dataset.food];
    if (f) btn.textContent = f.emoji + ' ' + f.name[state.lang];
  }

  els.voyageTitle.textContent = dict.voyageTitle;
  els.playBtn.textContent = state.playing ? dict.pause : dict.play;
  for (const btn of stationButtons) {
    const s = getStationById(btn.dataset.station);
    btn.textContent = s.shortName[state.lang];
  }

  els.xrayLabel.textContent = dict.xrayLabel;
  els.torsoLabel.textContent = dict.torsoLabel;
  els.nutrientTitle.textContent = dict.nutrientTitle;
  els.stationCardTitle.textContent = dict.stationCardTitle;
  els.logTitle.textContent = dict.logTitle;
  els.recordLogBtn.textContent = dict.recordLogBtn;
  els.clearLogBtn.textContent = dict.clearLogBtn;

  $('labelStarch').textContent = dict.nutrients.starch;
  $('labelProtein').textContent = dict.nutrients.protein;
  $('labelFat').textContent = dict.nutrients.fat;
  $('labelWater').textContent = dict.nutrients.water;
  $('labelFiber').textContent = dict.nutrients.fiber;

  els.demoWhatTag.textContent = dict.demoWhatTag;
  els.demoPlayTag.textContent = dict.demoPlayTag;
  els.demoPrevBtn.textContent = dict.demoPrev;

  renderLogs();
  if (demo.active) renderDemoCard();
}

function renderState() {
  const dict = t();
  const sim = computeDigestionState(state.foodId, state.progress);

  if (sim.station.id !== state.lastStationId) {
    state.lastStationId = sim.station.id;
    if (!demo.active) audio.playStation(sim.station.index);
  }

  scene3d.updateFromState(sim);
  scene3d.setXray(state.xray);
  scene3d.setTorsoVisible(state.torsoVisible);

  els.hudStation.textContent = sim.station.name[state.lang];
  els.hudPh.textContent = sim.ph.toFixed(1);
  els.hudPhPill.classList.remove('is-acidic', 'is-alkaline');
  if (sim.phCategory === 'acidic') els.hudPhPill.classList.add('is-acidic');
  if (sim.phCategory === 'alkaline') els.hudPhPill.classList.add('is-alkaline');
  els.hudTime.textContent = sim.elapsedHours.toFixed(1) + ' h';
  els.hudAbsorbed.textContent = sim.totalAbsorbedPct + '%';

  for (const btn of foodButtons) {
    btn.classList.toggle('is-active', btn.dataset.food === state.foodId);
  }
  els.foodDesc.textContent = sim.food.summary[state.lang];

  els.progressSlider.value = String(sim.progressPct);
  els.progressReadout.textContent = sim.progressPct + '% · ' + sim.elapsedHours.toFixed(1) + ' h';
  els.playBtn.textContent = state.playing ? dict.pause : dict.play;

  for (const btn of stationButtons) {
    btn.classList.toggle('is-active', btn.dataset.station === sim.station.id);
  }
  for (const btn of viewButtons) {
    btn.classList.toggle('is-active', btn.dataset.view === state.view);
  }

  els.xrayToggle.checked = state.xray;
  els.torsoToggle.checked = state.torsoVisible;

  els.totalAbsorbPill.textContent = dict.totalAbsorbPrefix + ' ' + sim.totalAbsorbedPct + '%';
  els.totalAbsorbBar.style.width = sim.totalAbsorbedPct + '%';

  for (const key of NUTRIENT_KEYS) {
    const n = sim.nutrients[key];
    const cap = key.charAt(0).toUpperCase() + key.slice(1);
    const statEl = $('stat' + cap);
    const barEl = $('bar' + cap);
    if (key === 'fiber') {
      statEl.textContent = dict.remShort + ' ' + n.remaining + ' · ' + dict.notAbsorbed;
      barEl.style.width = Math.min(100, n.initial * 3) + '%';
    } else {
      statEl.textContent = dict.remShort + ' ' + n.remaining + ' / ' + dict.absShort + ' ' + n.absorbedPct + '%';
      barEl.style.width = n.remainingPct + '%';
    }
  }

  els.stationEnzyme.textContent = sim.station.enzymes[state.lang];
  els.stationAction.textContent = sim.station.action[state.lang];
  els.stationWhy.textContent = sim.station.why[state.lang];
}

function clearDemoTimers() {
  if (demo.timer) clearTimeout(demo.timer);
  if (demo.rafA) cancelAnimationFrame(demo.rafA);
  if (demo.rafB) cancelAnimationFrame(demo.rafB);
  demo.timer = 0;
  demo.rafA = 0;
  demo.rafB = 0;
}

function renderDemoCard() {
  const dict = t();
  const total = DEMO_CONFIGS.length;
  const info = dict.demoSteps[demo.step] || dict.demoSteps[0];
  els.demoBadge.textContent = state.lang === 'zh'
    ? '步骤 ' + (demo.step + 1) + ' / ' + total
    : 'Step ' + (demo.step + 1) + ' / ' + total;
  els.demoTitle.textContent = info.title;
  els.demoWhat.textContent = info.what;
  els.demoPlay.textContent = info.play;
  els.demoPrevBtn.disabled = demo.step === 0;
  els.demoNextBtn.textContent = demo.step === total - 1 ? dict.demoDone : dict.demoNext;
  els.demoHint.textContent = demo.auto ? dict.demoAutoHint : dict.demoManualHint;

  const dots = Array.from(els.demoDots.children);
  dots.forEach((dot, idx) => {
    dot.classList.toggle('is-done', idx < demo.step);
    dot.classList.toggle('is-active', idx === demo.step);
  });
}

function applyDemoStep(stepIndex) {
  clearDemoTimers();
  demo.step = Math.max(0, Math.min(DEMO_CONFIGS.length - 1, stepIndex));
  const cfg = DEMO_CONFIGS[demo.step];
  state.playing = false;
  state.foodId = cfg.foodId;
  state.progress = cfg.progress;
  state.view = cfg.view;
  state.xray = cfg.xray;
  state.torsoVisible = cfg.torsoVisible;

  scene3d.setView(cfg.view, false);
  renderState();
  renderDemoCard();

  if (demo.auto && demo.step < DEMO_CONFIGS.length - 1) {
    demo.rafA = requestAnimationFrame(() => {
      demo.rafB = requestAnimationFrame(() => {
        if (!demo.active || !demo.auto) return;
        demo.timer = setTimeout(() => {
          if (demo.active && demo.auto) applyDemoStep(demo.step + 1);
        }, DEMO_STEP_MS);
      });
    });
  }
}

function startDemo() {
  if (demo.active) {
    exitDemo({ restore: true });
    return;
  }
  demo.snapshot = {
    foodId: state.foodId,
    progress: state.progress,
    playing: state.playing,
    xray: state.xray,
    torsoVisible: state.torsoVisible,
    view: state.view,
    panelOpen: els.panel.classList.contains('is-open'),
  };
  demo.active = true;
  demo.auto = true;

  if (window.innerWidth <= 860) {
    els.panel.classList.remove('is-open');
    els.panelToggleBtn.setAttribute('aria-expanded', 'false');
  }

  els.demoCard.hidden = false;
  els.demoBtn.textContent = t().demoStop;
  applyDemoStep(0);
}

function exitDemo({ restore = true } = {}) {
  if (!demo.active) return;
  clearDemoTimers();
  demo.active = false;
  els.demoCard.hidden = true;
  els.demoBtn.textContent = t().demoStart;

  if (restore && demo.snapshot) {
    const snap = demo.snapshot;
    state.foodId = snap.foodId;
    state.progress = snap.progress;
    state.playing = snap.playing;
    state.xray = snap.xray;
    state.torsoVisible = snap.torsoVisible;
    state.view = snap.view;
    scene3d.setView(snap.view, false);
    if (window.innerWidth <= 860) {
      els.panel.classList.toggle('is-open', Boolean(snap.panelOpen));
      els.panelToggleBtn.setAttribute('aria-expanded', String(Boolean(snap.panelOpen)));
    }
    renderState();
  }
  demo.snapshot = null;
}

function handoverIfDemo() {
  if (demo.active) exitDemo({ restore: false });
}

let autoLast = performance.now();
function autoRaftTick(now) {
  requestAnimationFrame(autoRaftTick);
  const dt = Math.min(0.05, Math.max(0.001, (now - autoLast) / 1000));
  autoLast = now;
  if (!state.playing || document.hidden || demo.active) return;

  state.progress += dt * 0.055;
  if (state.progress >= 1) {
    state.progress = 1;
    state.playing = false;
  }
  renderState();
}
requestAnimationFrame(autoRaftTick);

els.demoBtn.addEventListener('click', () => {
  audio.playClick();
  startDemo();
});
els.demoCloseBtn.addEventListener('click', () => {
  audio.playClick();
  exitDemo({ restore: true });
});
els.demoPrevBtn.addEventListener('click', () => {
  audio.playClick();
  demo.auto = false;
  if (demo.step > 0) applyDemoStep(demo.step - 1);
});
els.demoNextBtn.addEventListener('click', () => {
  audio.playClick();
  demo.auto = false;
  if (demo.step < DEMO_CONFIGS.length - 1) {
    applyDemoStep(demo.step + 1);
  } else {
    exitDemo({ restore: true });
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && demo.active) exitDemo({ restore: true });
});

els.soundBtn.addEventListener('click', () => {
  const next = !audio.isEnabled();
  audio.setEnabled(next);
  els.soundBtn.textContent = next ? '🔊' : '🔇';
  els.soundBtn.setAttribute('aria-pressed', String(next));
  if (next) audio.playBubble();
});

els.themeBtn.addEventListener('click', () => {
  audio.playClick();
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = state.theme;
  scene3d.setTheme(state.theme === 'dark');
  els.themeBtn.textContent = state.theme === 'dark' ? '☀️' : '🌙';
  try {
    localStorage.setItem('kidslab.theme', state.theme);
  } catch {}
});

els.langBtn.addEventListener('click', () => {
  audio.playClick();
  state.lang = state.lang === 'zh' ? 'en' : 'zh';
  try {
    localStorage.setItem('kidslab.lang', state.lang);
  } catch {}
  renderI18n();
  renderState();
});

els.panelToggleBtn.addEventListener('click', () => {
  audio.playClick();
  const open = els.panel.classList.toggle('is-open');
  els.panelToggleBtn.setAttribute('aria-expanded', String(open));
});

for (const btn of foodButtons) {
  btn.addEventListener('click', () => {
    handoverIfDemo();
    audio.playClick();
    state.foodId = btn.dataset.food;
    renderState();
  });
}

els.playBtn.addEventListener('click', () => {
  handoverIfDemo();
  audio.playBubble();
  if (state.progress >= 0.99) state.progress = 0;
  state.playing = !state.playing;
  renderState();
});

els.progressSlider.addEventListener('input', () => {
  handoverIfDemo();
  state.playing = false;
  state.progress = Number(els.progressSlider.value) / 100;
  renderState();
});

for (const btn of stationButtons) {
  btn.addEventListener('click', () => {
    handoverIfDemo();
    audio.playClick();
    const s = getStationById(btn.dataset.station);
    state.playing = false;
    state.progress = s.center;
    renderState();
  });
}

els.xrayToggle.addEventListener('change', () => {
  handoverIfDemo();
  audio.playClick();
  state.xray = els.xrayToggle.checked;
  renderState();
});

els.torsoToggle.addEventListener('change', () => {
  handoverIfDemo();
  audio.playClick();
  state.torsoVisible = els.torsoToggle.checked;
  renderState();
});

for (const btn of viewButtons) {
  btn.addEventListener('click', () => {
    handoverIfDemo();
    audio.playClick();
    state.view = btn.dataset.view;
    scene3d.setView(state.view, false);
    renderState();
  });
}

els.recordLogBtn.addEventListener('click', () => {
  handoverIfDemo();
  audio.playClick();
  const sim = computeDigestionState(state.foodId, state.progress);
  state.logs.unshift(createLogEntry(sim));
  state.logs = state.logs.slice(0, 10);
  saveLogs();
  renderLogs();
});

els.clearLogBtn.addEventListener('click', () => {
  handoverIfDemo();
  audio.playClick();
  state.logs = [];
  saveLogs();
  renderLogs();
});

scene3d.setTheme(state.theme === 'dark');
renderI18n();
renderState();
