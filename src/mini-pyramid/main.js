// Mini Pyramid 3D Simple Machines Lab — UI, i18n, persistence & 5-step guided demo
import {
  WORKER_MAX_FORCE,
  appendLogEntry,
  computeMetrics,
  createDefaultState,
  createLogEntry,
  deserializeState,
  sanitizeState,
  serializeState,
} from './model.mjs';
import { createPyramidScene } from './scene.js';
import { createPyramidAudio } from './audio.js';

const STORAGE_KEY = 'kidslab.mini-pyramid.v2';
const AUTO_ADVANCE_MS = 7500;

const TEXT = {
  zh: {
    back: '返回平台',
    title: '小小金字塔',
    demoStart: '完整演示',
    demoExit: '退出演示',
    controls: '工地控制台',
    nogl: '当前环境不支持 WebGL 3D 渲染，仍可使用右侧控制面板体验斜面、杠杆与滑轮组的省力与功计算。',
    hudStatus: '工地状态',
    hudForce: '所需拉力 F',
    hudDistance: '移动距离 d',
    hudWork: '总机械功 W',
    demoWhat: '这是什么',
    demoPlay: '怎么玩',
    demoPrev: '上一步',
    demoNext: '下一步',
    demoFinish: '完成演示',
    demoAuto: '自动播放中',
    demoPaused: '已手动暂停',
    viewOverview: '工地全景',
    viewMechanism: '机械特写',
    viewSide: '侧面几何',
    viewTop: '高台俯视',
    secMachine: '简单机械工位',
    workerLimit: '人力上限 450 N',
    mRamp: '滚木斜面',
    mLever: '撬石杠杆',
    mPulley: '滑轮组',
    secWeight: '石灰岩巨石重量 G',
    secRampLen: '斜坡长度 L（高台 h = 3.0 m）',
    secLever: '支点位置（总长 8.0 m，抬升 1.0 m）',
    secPulley: '承重绳股数（高台 h = 3.0 m）',
    startLiftRamp: '启动搬运',
    startLiftLever: '启动撬动',
    startLiftPulley: '启动吊装',
    resetLift: '复位',
    secConservation: '省力—距离守恒条（W = F × d）',
    barForce: '施力 F',
    barDist: '距离 d',
    toggleForces: '力学与功透视（F / G / d 箭头）',
    toggleFriction: '考虑轻度摩擦阻力（真实额外功）',
    secLogs: '实验对比记录',
    recordBtn: '+ 记录',
    clearLogs: '清空',
    logEmpty: '点击「+ 记录」或完成搬运后保存数据，横向对比力、距离与总功。',
    statusOk: '可以搬运',
    statusLifted: '搬运成功！',
    statusRampSteep: '坡太陡 · 拉不动',
    statusLeverShort: '费力杠杆 · 压不动',
    statusLeverClose: '动力臂不够长',
    statusPulleyFixed: '定滑轮不省力',
    statusPulleyMore: '股数不足 · 拉不动',
    leverForceSaving: '省力杠杆',
    leverEqual: '等臂杠杆',
    leverDistSaving: '费力杠杆',
    noteRampSteep: '坡太陡啦！当前拉力超过工人 450 N 上限，把斜坡拉长变缓再试一次。',
    noteRampOk: (m) => `斜坡长 ${m.rampLength} m（${m.ima}× 省力），所需拉力降至 ${m.actualForce} N ≤ 450 N，但石块要多滚 ${m.distance} m！`,
    noteLeverShort: '支点太靠近工人了！动力臂小于阻力臂变成费力杠杆，把支点往巨石方向移动吧。',
    noteLeverClose: '支点还不够靠近巨石，继续增大动力臂 L₁ 才能把施力降到 450 N 以下。',
    noteLeverOk: (m) => `支点靠近重石（L₁ = ${m.effortArm} m > L₂ = ${m.loadArm} m），省力 ${m.ima}×，但工人端必须下压 ${m.distance} m！`,
    notePulleyFixed: '单定滑轮（1 股绳）只改变用力方向、不省力（F = G），请增加动滑轮承重绳股数！',
    notePulleyMore: '承重绳股数仍不够，继续增加到 3 股或 4 股就能轻松吊起巨石！',
    notePulleyOk: (m) => `${m.pulleyStrands} 股绳共同分担重量，拉力降至 ${m.actualForce} N，同时必须拉出 ${m.distance} m 长绳！`,
    workIdeal: (m) => `理想有用功 ${m.idealWork} J · 省力必费距离，总功守恒！`,
    workFriction: (m) => `理想功 ${m.idealWork} J + 摩擦额外功 ${m.extraWork} J = ${m.actualWork} J（效率 ${Math.round(m.efficiency * 100)}%）`,
    pulleyLabel: (n) => (n === 1 ? '1 股（定滑轮）' : `${n} 股承重绳`),
    strandBtn: (n) => `${n} 股`,
    rampMetaAngle: (deg) => `倾角 ${deg}°`,
    rampMetaIma: (ima) => `省力倍数 ${ima}×`,
    leverArms: (l1, l2) => `动力臂 L₁ ${l1} m · 阻力臂 L₂ ${l2} m`,
    stepBadge: (i, total) => `步骤 ${i} / ${total}`,
    tagOk: '成功',
    tagBad: '超限',
  },
  en: {
    back: 'Back',
    title: 'Mini Pyramid',
    demoStart: 'Guided Demo',
    demoExit: 'Exit Demo',
    controls: 'Worksite Panel',
    nogl: 'WebGL 3D is unavailable here, but you can still explore ramps, levers, and pulleys in the control panel.',
    hudStatus: 'Status',
    hudForce: 'Effort Force F',
    hudDistance: 'Distance d',
    hudWork: 'Total Work W',
    demoWhat: 'What is this',
    demoPlay: 'How to play',
    demoPrev: 'Prev',
    demoNext: 'Next',
    demoFinish: 'Finish',
    demoAuto: 'Auto-playing',
    demoPaused: 'Paused',
    viewOverview: 'Worksite',
    viewMechanism: 'Mechanism',
    viewSide: 'Side View',
    viewTop: 'Top View',
    secMachine: 'Simple Machine Station',
    workerLimit: 'Max Effort 450 N',
    mRamp: 'Log Ramp',
    mLever: 'Stone Lever',
    mPulley: 'Pulley Crane',
    secWeight: 'Limestone Block Weight G',
    secRampLen: 'Ramp Length L (Platform h = 3.0 m)',
    secLever: 'Fulcrum Position (8.0 m beam, lift 1.0 m)',
    secPulley: 'Supporting Strands (Platform h = 3.0 m)',
    startLiftRamp: 'Haul Stone',
    startLiftLever: 'Pry Stone',
    startLiftPulley: 'Hoist Stone',
    resetLift: 'Reset',
    secConservation: 'Force–Distance Tradeoff (W = F × d)',
    barForce: 'Force F',
    barDist: 'Distance d',
    toggleForces: 'Force & Work X-Ray (F / G / d)',
    toggleFriction: 'Include Light Friction (Extra Real Work)',
    secLogs: 'Experiment Log',
    recordBtn: '+ Record',
    clearLogs: 'Clear',
    logEmpty: 'Click "+ Record" or finish a lift to compare force, distance, and work side by side.',
    statusOk: 'Ready to Lift',
    statusLifted: 'Delivered!',
    statusRampSteep: 'Too Steep',
    statusLeverShort: 'Effort Too Short',
    statusLeverClose: 'Move Fulcrum Closer',
    statusPulleyFixed: 'Fixed Pulley Only',
    statusPulleyMore: 'Need More Strands',
    leverForceSaving: 'Force-Saving',
    leverEqual: 'Equal Arms',
    leverDistSaving: 'Speed / High-Force',
    noteRampSteep: 'Too steep! Required force exceeds the 450 N worker limit. Lengthen the ramp to lower the slope.',
    noteRampOk: (m) => `Ramp length ${m.rampLength} m (${m.ima}× advantage) lowers force to ${m.actualForce} N ≤ 450 N, while rolling ${m.distance} m!`,
    noteLeverShort: 'Fulcrum is too close to the worker! Slide the fulcrum closer to the heavy stone.',
    noteLeverClose: 'Move the fulcrum even closer to the stone to lengthen effort arm L₁ below 450 N.',
    noteLeverOk: (m) => `Fulcrum near the stone (L₁ = ${m.effortArm} m > L₂ = ${m.loadArm} m) gives ${m.ima}× gain, requiring ${m.distance} m push!`,
    notePulleyFixed: 'A single fixed pulley (1 strand) only redirects force (F = G). Add movable pulley strands!',
    notePulleyMore: 'Still above 450 N—switch to 3 or 4 supporting strands to hoist the stone smoothly!',
    notePulleyOk: (m) => `${m.pulleyStrands} strands share the load, cutting force to ${m.actualForce} N while pulling ${m.distance} m of rope!`,
    workIdeal: (m) => `Ideal work ${m.idealWork} J · Save force, pay in distance—work stays conserved!`,
    workFriction: (m) => `Ideal ${m.idealWork} J + Friction ${m.extraWork} J = ${m.actualWork} J (Eff. ${Math.round(m.efficiency * 100)}%)`,
    pulleyLabel: (n) => (n === 1 ? '1 Strand (Fixed)' : `${n} Strands`),
    strandBtn: (n) => `${n}×`,
    rampMetaAngle: (deg) => `Slope ${deg}°`,
    rampMetaIma: (ima) => `Gain ${ima}×`,
    leverArms: (l1, l2) => `Effort L₁ ${l1} m · Load L₂ ${l2} m`,
    stepBadge: (i, total) => `Step ${i} / ${total}`,
    tagOk: 'OK',
    tagBad: 'Over',
  },
};

const DEMO_STEPS = [
  {
    view: 'overview',
    state: { machine: 'ramp', stoneWeight: 1200, rampLength: 4.5, frictionEnabled: false, showForces: true },
    action: 'strain',
    zh: {
      title: '欢迎来到 3D 古埃及金字塔工地！',
      what: '前方有一块 1200 N 的石灰岩巨石要运上 3.0 m 高台，但工人人力上限只有 450 N。现在 4.5 m 斜坡太陡，需要 800 N 拉力——根本拉不动！',
      play: '观察蓝色拉力箭头 F 与红色人力上限线，点击「下一步」看怎么用长斜面破解难题。',
    },
    en: {
      title: 'Welcome to the 3D Ancient Egyptian Worksite!',
      what: 'A 1200 N limestone block must reach the 3.0 m platform, but workers max out at 450 N. At 4.5 m, the ramp needs 800 N—too steep to budge!',
      play: 'Notice the blue force arrow F exceeding the 450 N limit, then click Next to lengthen the ramp.',
    },
  },
  {
    view: 'side',
    state: { machine: 'ramp', stoneWeight: 1200, rampLength: 10.0, frictionEnabled: false, showForces: true },
    action: 'lift',
    zh: {
      title: '拉长斜面：坡越缓越省力，但路程变长！',
      what: '把斜坡拉长到 10.0 m 后，倾角变缓，拉力骤降到 360 N（≤ 450 N），巨石顺利滚上高台！不过绿色距离变成 10.0 m，总功 W = 360 × 10 = 3600 J 丝毫没少。',
      play: '这就是机械黄金定律：省多少倍力，就必须多走多少倍距离！',
    },
    en: {
      title: 'Longer Ramp: Less Force, Longer Path!',
      what: 'At 10.0 m, the gentler slope cuts pulling force to 360 N (≤ 450 N) so the stone rolls up! Yet distance grows to 10.0 m—total work stays 360 × 10 = 3600 J.',
      play: 'That is the Golden Rule of Mechanics: trade force for distance, while ideal work stays conserved!',
    },
  },
  {
    view: 'mechanism',
    state: { machine: 'lever', stoneWeight: 1200, effortArm: 6.0, frictionEnabled: false, showForces: true },
    action: 'lift',
    zh: {
      title: '撬石杠杆：把支点移近重石，四两拨千斤！',
      what: '切换到撬石杠杆，将三角石支点移到靠近巨石一侧（动力臂 L₁ = 6.0 m，阻力臂 L₂ = 2.0 m），3 倍省力只需 400 N，但工人端必须向下压出 3.0 m 长行程！',
      play: '演示结束后你可以把支点拖向工人端，亲眼看它变成压不动的「费力杠杆」。',
    },
    en: {
      title: 'Stone Lever: Move the Fulcrum Near the Load!',
      what: 'With effort arm L₁ = 6.0 m and load arm L₂ = 2.0 m, the lever gives 3× mechanical advantage (400 N), while the worker pushes 3.0 m downward to raise the stone 1.0 m.',
      play: 'Later, try sliding the fulcrum toward the worker to see a high-force lever fail to lift.',
    },
  },
  {
    view: 'overview',
    state: { machine: 'pulley', stoneWeight: 1200, pulleyStrands: 4, frictionEnabled: false, showForces: true },
    action: 'lift',
    zh: {
      title: '滑轮组起重机：4 股绳省 4 倍力，也拉 4 倍绳！',
      what: '木架龙门吊装上 4 股承重绳滑轮组后，所需拉力降至 1200 ÷ 4 = 300 N，轻松吊上 3.0 m 高台——但工人手里的绳子必须拉出 4 × 3 = 12.0 m！',
      play: '总功依然是 300 × 12 = 3600 J，和斜面完全一致。',
    },
    en: {
      title: 'Pulley Crane: 4 Strands Cut Force 4×, Pull 4× Rope!',
      what: 'With 4 supporting strands, pulling force drops to 1200 ÷ 4 = 300 N—yet the worker must pull 4 × 3 = 12.0 m of rope to lift the block 3.0 m!',
      play: 'Total ideal work is still 300 × 12 = 3600 J, identical to the ramp.',
    },
  },
  {
    view: 'overview',
    state: { machine: 'pulley', stoneWeight: 1200, pulleyStrands: 4, frictionEnabled: true, showForces: true },
    action: 'none',
    zh: {
      title: '皇家总工程师任务交给你！',
      what: '我们刚刚勾选了「考虑轻度摩擦阻力」：真实世界里的滚木与滑轮轴摩擦会消耗额外能量，让实际总功略大于理想功（3600 J）。',
      play: '自由切换 3 种机械、调节 600–1800 N 巨石重量并点击「+ 记录」，亲自验证功的原理吧！',
    },
    en: {
      title: 'You Are Now the Royal Chief Engineer!',
      what: 'We just enabled light friction: in the real world, rolling and axle friction require extra work above the 3600 J ideal work.',
      play: 'Switch freely between all 3 machines, test 600–1800 N blocks, and log runs to verify W = F × d!',
    },
  },
];

// ---- App State ----
let lang = (() => { try { return localStorage.getItem('kidslab.lang') === 'en' ? 'en' : 'zh'; } catch { return 'zh'; } })();
let theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
let currentView = 'overview';
let liftedOnce = false;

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
  } catch { /* ignore */ }
}

// ---- DOM References ----
const $ = (id) => document.getElementById(id);
const sceneContainer = $('pyramidScene');
const noglBanner = $('nogl');
const demoBtn = $('demoBtn');
const soundBtn = $('soundBtn');
const themeBtn = $('themeBtn');
const langBtn = $('langBtn');
const panelToggleBtn = $('panelToggleBtn');
const controlPanel = $('controlPanel');

const hudStatusChip = $('hudStatusChip');
const hudStatus = $('hudStatus');
const hudForce = $('hudForce');
const hudDistance = $('hudDistance');
const hudWork = $('hudWork');

const demoCard = $('demoCard');
const demoBadge = $('demoBadge');
const demoDots = $('demoDots');
const demoCloseBtn = $('demoCloseBtn');
const demoTitle = $('demoTitle');
const demoWhat = $('demoWhat');
const demoPlay = $('demoPlay');
const demoPrevBtn = $('demoPrevBtn');
const demoNextBtn = $('demoNextBtn');
const demoAutoHint = $('demoAutoHint');

const weightReadout = $('weightReadout');
const rampControls = $('rampControls');
const rampSlider = $('rampSlider');
const rampVal = $('rampVal');
const rampAngleMeta = $('rampAngleMeta');
const rampImaMeta = $('rampImaMeta');

const leverControls = $('leverControls');
const leverSlider = $('leverSlider');
const leverClassBadge = $('leverClassBadge');
const leverArmsMeta = $('leverArmsMeta');
const leverImaMeta = $('leverImaMeta');

const pulleyControls = $('pulleyControls');
const pulleyVal = $('pulleyVal');

const liftBtn = $('liftBtn');
const resetLiftBtn = $('resetLiftBtn');

const workFormula = $('workFormula');
const barForceVal = $('barForceVal');
const barForceFill = $('barForceFill');
const barForceLimit = $('barForceLimit');
const barDistVal = $('barDistVal');
const barDistFill = $('barDistFill');
const workSummary = $('workSummary');
const scienceNote = $('scienceNote');

const toggleForces = $('toggleForces');
const toggleFriction = $('toggleFriction');
const recordBtn = $('recordBtn');
const clearLogsBtn = $('clearLogsBtn');
const logList = $('logList');

const audio = createPyramidAudio();
const scene = createPyramidScene(sceneContainer, {
  onUserInteract() {
    if (demoActive) exitDemo({ restore: false });
  },
});

if (!scene) {
  noglBanner.hidden = false;
} else {
  scene.setTheme(theme);
}

function t(key) {
  return (TEXT[lang] && TEXT[lang][key]) || TEXT.zh[key] || key;
}

function applyI18nStatic() {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  langBtn.textContent = lang === 'zh' ? 'EN' : '中文';
  themeBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
  soundBtn.textContent = audio.isEnabled() ? '🔊' : '🔇';
  soundBtn.setAttribute('aria-pressed', String(audio.isEnabled()));

  document.querySelectorAll('[data-t]').forEach((el) => {
    const k = el.getAttribute('data-t');
    if (k && typeof TEXT[lang][k] === 'string') {
      el.textContent = TEXT[lang][k];
    }
  });

  document.querySelectorAll('[data-strands]').forEach((btn) => {
    const n = Number(btn.getAttribute('data-strands'));
    btn.textContent = TEXT[lang].strandBtn(n);
  });

  demoBtn.innerHTML = demoActive
    ? `⏹ <span>${t('demoExit')}</span>`
    : `▶ <span>${t('demoStart')}</span>`;
  demoBtn.classList.toggle('is-active', demoActive);
}

function renderLogs() {
  logList.innerHTML = '';
  if (!state.logs || state.logs.length === 0) {
    const p = document.createElement('p');
    p.className = 'log-empty';
    p.textContent = t('logEmpty');
    logList.appendChild(p);
    return;
  }
  const mNames = {
    ramp: t('mRamp'),
    lever: t('mLever'),
    pulley: t('mPulley'),
  };
  for (const item of state.logs) {
    const row = document.createElement('div');
    row.className = 'log-item';
    const param = item.machine === 'ramp'
      ? `L=${item.rampLength}m`
      : item.machine === 'lever'
        ? `L₁=${item.effortArm}m`
        : `${item.pulleyStrands}×`;
    const left = document.createElement('span');
    left.textContent = `${mNames[item.machine]} (${param}) · F=${item.actualForce}N · d=${item.distance}m · W=${item.actualWork}J`;
    const badge = document.createElement('span');
    badge.className = `log-item__tag ${item.canLift ? 'is-ok' : 'is-bad'}`;
    badge.textContent = item.canLift ? t('tagOk') : t('tagBad');
    row.append(left, badge);
    logList.appendChild(row);
  }
}

function renderUI({ resetLift = false } = {}) {
  const m = computeMetrics(state);
  const dict = TEXT[lang];

  // Machine & weight active buttons
  document.querySelectorAll('[data-machine]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.getAttribute('data-machine') === state.machine);
  });
  document.querySelectorAll('[data-weight]').forEach((btn) => {
    btn.classList.toggle('is-active', Number(btn.getAttribute('data-weight')) === state.stoneWeight);
  });
  document.querySelectorAll('[data-strands]').forEach((btn) => {
    btn.classList.toggle('is-active', Number(btn.getAttribute('data-strands')) === state.pulleyStrands);
  });
  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.getAttribute('data-view') === currentView);
  });

  weightReadout.textContent = `${state.stoneWeight} N`;

  // Contextual sections
  rampControls.hidden = state.machine !== 'ramp';
  leverControls.hidden = state.machine !== 'lever';
  pulleyControls.hidden = state.machine !== 'pulley';

  rampSlider.value = String(state.rampLength);
  rampVal.textContent = `${state.rampLength.toFixed(1)} m`;
  if (m.machine === 'ramp') {
    rampAngleMeta.textContent = dict.rampMetaAngle(m.angleDeg);
    rampImaMeta.textContent = dict.rampMetaIma(m.ima);
  }

  leverSlider.value = String(state.effortArm);
  if (m.machine === 'lever') {
    leverArmsMeta.textContent = dict.leverArms(m.effortArm, m.loadArm);
    leverImaMeta.textContent = `${m.ima}×`;
    leverClassBadge.textContent =
      m.leverClass === 'force-saving'
        ? dict.leverForceSaving
        : m.leverClass === 'equal'
          ? dict.leverEqual
          : dict.leverDistSaving;
  }

  pulleyVal.textContent = dict.pulleyLabel(state.pulleyStrands);

  // Lift CTA label
  const liftLabel =
    state.machine === 'ramp'
      ? dict.startLiftRamp
      : state.machine === 'lever'
        ? dict.startLiftLever
        : dict.startLiftPulley;
  liftBtn.innerHTML = `▶ <span>${liftLabel}</span>`;

  // Toggles
  toggleForces.checked = Boolean(state.showForces);
  toggleFriction.checked = Boolean(state.frictionEnabled);

  // HUD
  hudForce.textContent = `${m.actualForce} N`;
  hudDistance.textContent = `${m.distance} m`;
  hudWork.textContent = `${m.actualWork} J`;

  hudStatusChip.classList.remove('is-ok', 'is-warn', 'is-bad');
  if (m.canLift) {
    hudStatusChip.classList.add('is-ok');
    hudStatus.textContent = liftedOnce ? dict.statusLifted : dict.statusOk;
  } else {
    hudStatusChip.classList.add('is-bad');
    if (m.verdictKey === 'ramp-steep') hudStatus.textContent = dict.statusRampSteep;
    else if (m.verdictKey === 'lever-effort-short') hudStatus.textContent = dict.statusLeverShort;
    else if (m.verdictKey === 'lever-need-closer') hudStatus.textContent = dict.statusLeverClose;
    else if (m.verdictKey === 'pulley-fixed-only') hudStatus.textContent = dict.statusPulleyFixed;
    else hudStatus.textContent = dict.statusPulleyMore;
  }

  // Work conservation bars
  const maxForceScale = 1200;
  const forcePct = Math.min(100, (m.actualForce / maxForceScale) * 100);
  const limitPct = (WORKER_MAX_FORCE / maxForceScale) * 100;
  barForceVal.textContent = `${m.actualForce} N / ${WORKER_MAX_FORCE} N`;
  barForceFill.style.width = `${forcePct.toFixed(1)}%`;
  barForceFill.classList.toggle('is-over', !m.canLift);
  barForceLimit.style.left = `${limitPct.toFixed(1)}%`;

  const maxDistScale = 12.0;
  const distPct = Math.min(100, (m.distance / maxDistScale) * 100);
  barDistVal.textContent = `${m.distance} m`;
  barDistFill.style.width = `${distPct.toFixed(1)}%`;

  workFormula.textContent = `${m.actualWork} J`;
  workSummary.textContent = state.frictionEnabled ? dict.workFriction(m) : dict.workIdeal(m);

  // Science note
  if (m.machine === 'ramp') {
    scienceNote.textContent = m.canLift ? dict.noteRampOk(m) : dict.noteRampSteep;
  } else if (m.machine === 'lever') {
    scienceNote.textContent = m.canLift
      ? dict.noteLeverOk(m)
      : m.verdictKey === 'lever-effort-short'
        ? dict.noteLeverShort
        : dict.noteLeverClose;
  } else {
    scienceNote.textContent = m.canLift
      ? dict.notePulleyOk(m)
      : m.verdictKey === 'pulley-fixed-only'
        ? dict.notePulleyFixed
        : dict.notePulleyMore;
  }

  renderLogs();
  if (scene) {
    scene.sync(state, m, { resetLift });
  }
}

function triggerLiftAction({ fromDemo = false } = {}) {
  const m = computeMetrics(state);
  if (!m.canLift) {
    liftedOnce = false;
    if (!fromDemo) audio.playStrain();
    if (scene) scene.triggerStrain();
    renderUI({ resetLift: false });
    return;
  }
  liftedOnce = false;
  if (!fromDemo) audio.playLiftStart(state.machine);
  if (scene) {
    scene.startLift(() => {
      liftedOnce = true;
      if (!fromDemo) {
        audio.playSuccess();
        // Record completion progress in KidsLab SDK if available
        try {
          window.KidsLab?.progress?.markCompleted?.('mini-pyramid');
        } catch { /* ignore */ }
      }
      renderUI({ resetLift: false });
    });
  } else {
    liftedOnce = true;
    renderUI({ resetLift: false });
  }
}

// ---- 5-Step Bilingual Guided Demo ----
function clearDemoTimer() {
  if (demoTimer) {
    clearTimeout(demoTimer);
    demoTimer = null;
  }
}

function renderDemoCard() {
  if (!demoActive) {
    demoCard.hidden = true;
    return;
  }
  const step = DEMO_STEPS[demoStep];
  const copy = step[lang] || step.zh;
  demoCard.hidden = false;
  demoBadge.textContent = TEXT[lang].stepBadge(demoStep + 1, DEMO_STEPS.length);
  demoTitle.textContent = copy.title;
  demoWhat.textContent = copy.what;
  demoPlay.textContent = copy.play;
  demoPrevBtn.disabled = demoStep === 0;
  demoNextBtn.textContent = demoStep === DEMO_STEPS.length - 1 ? t('demoFinish') : t('demoNext');
  demoAutoHint.textContent = demoPaused ? t('demoPaused') : t('demoAuto');

  const spans = demoDots.querySelectorAll('span');
  spans.forEach((sp, idx) => {
    sp.classList.toggle('is-active', idx === demoStep);
    sp.classList.toggle('is-done', idx < demoStep);
  });
}

function scheduleDemoAdvance(expectedStep) {
  clearDemoTimer();
  if (!demoActive || demoPaused) return;
  // Double rAF before starting timer so software WebGL renders the step cleanly first
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (!demoActive || demoPaused || demoStep !== expectedStep) return;
      demoTimer = setTimeout(() => {
        if (!demoActive || demoPaused || demoStep !== expectedStep) return;
        if (demoStep < DEMO_STEPS.length - 1) {
          applyDemoStep(demoStep + 1);
        } else {
          exitDemo({ restore: true });
        }
      }, AUTO_ADVANCE_MS);
    });
  });
}

function applyDemoStep(index) {
  clearDemoTimer();
  demoStep = index;
  const step = DEMO_STEPS[demoStep];
  liftedOnce = false;
  state = sanitizeState({ ...state, ...step.state, logs: state.logs });
  currentView = step.view;
  if (scene) scene.setCameraPreset(currentView, false);
  renderUI({ resetLift: true });
  renderDemoCard();

  if (step.action === 'lift') {
    triggerLiftAction({ fromDemo: true });
  } else if (step.action === 'strain') {
    if (scene) scene.triggerStrain();
  }

  scheduleDemoAdvance(demoStep);
}

function startDemo() {
  if (demoActive) return;
  demoSnapshot = {
    state: sanitizeState(JSON.parse(JSON.stringify(state))),
    view: currentView,
    liftedOnce,
  };
  demoActive = true;
  demoPaused = false;

  // Auto-collapse mobile drawer during guided demo
  if (window.innerWidth <= 960) {
    controlPanel.classList.remove('is-open');
    panelToggleBtn.setAttribute('aria-expanded', 'false');
  }

  applyI18nStatic();
  applyDemoStep(0);
}

function exitDemo({ restore = true } = {}) {
  if (!demoActive) return;
  clearDemoTimer();
  demoActive = false;
  demoPaused = false;
  demoCard.hidden = true;

  if (restore && demoSnapshot) {
    state = sanitizeState(demoSnapshot.state);
    currentView = demoSnapshot.view;
    liftedOnce = demoSnapshot.liftedOnce;
    if (scene) scene.setCameraPreset(currentView, true);
    renderUI({ resetLift: true });
  }
  demoSnapshot = null;
  applyI18nStatic();
}

function handoverIfDemo() {
  if (demoActive) {
    exitDemo({ restore: false });
    saveState();
  }
}

// ---- Event Listeners ----
demoBtn.addEventListener('click', () => {
  audio.playClick();
  if (demoActive) exitDemo({ restore: true });
  else startDemo();
});

demoCloseBtn.addEventListener('click', () => {
  audio.playClick();
  exitDemo({ restore: true });
});

demoPrevBtn.addEventListener('click', () => {
  audio.playClick();
  demoPaused = true;
  clearDemoTimer();
  if (demoStep > 0) applyDemoStep(demoStep - 1);
  else renderDemoCard();
});

demoNextBtn.addEventListener('click', () => {
  audio.playClick();
  demoPaused = true;
  clearDemoTimer();
  if (demoStep < DEMO_STEPS.length - 1) applyDemoStep(demoStep + 1);
  else exitDemo({ restore: true });
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && demoActive) {
    exitDemo({ restore: true });
  }
});

soundBtn.addEventListener('click', () => {
  audio.toggle();
  applyI18nStatic();
});

themeBtn.addEventListener('click', () => {
  audio.playClick();
  theme = theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('kidslab.theme', theme); } catch { /* ignore */ }
  if (scene) scene.setTheme(theme);
  applyI18nStatic();
});

langBtn.addEventListener('click', () => {
  audio.playClick();
  lang = lang === 'zh' ? 'en' : 'zh';
  try { localStorage.setItem('kidslab.lang', lang); } catch { /* ignore */ }
  applyI18nStatic();
  renderUI({ resetLift: false });
  if (demoActive) renderDemoCard();
});

panelToggleBtn.addEventListener('click', () => {
  audio.playClick();
  const isOpen = controlPanel.classList.toggle('is-open');
  panelToggleBtn.setAttribute('aria-expanded', String(isOpen));
});

document.querySelectorAll('[data-view]').forEach((btn) => {
  btn.addEventListener('click', () => {
    audio.playClick();
    handoverIfDemo();
    currentView = btn.getAttribute('data-view') || 'overview';
    if (scene) scene.setCameraPreset(currentView, false);
    renderUI({ resetLift: false });
  });
});

document.querySelectorAll('[data-machine]').forEach((btn) => {
  btn.addEventListener('click', () => {
    audio.playClick();
    handoverIfDemo();
    state.machine = btn.getAttribute('data-machine') || 'ramp';
    liftedOnce = false;
    saveState();
    renderUI({ resetLift: true });
  });
});

document.querySelectorAll('[data-weight]').forEach((btn) => {
  btn.addEventListener('click', () => {
    audio.playClick();
    handoverIfDemo();
    state.stoneWeight = Number(btn.getAttribute('data-weight')) || 1200;
    liftedOnce = false;
    saveState();
    renderUI({ resetLift: true });
  });
});

rampSlider.addEventListener('input', () => {
  handoverIfDemo();
  state.rampLength = Number(rampSlider.value);
  liftedOnce = false;
  saveState();
  renderUI({ resetLift: true });
});

leverSlider.addEventListener('input', () => {
  handoverIfDemo();
  state.effortArm = Number(leverSlider.value);
  liftedOnce = false;
  saveState();
  renderUI({ resetLift: true });
});

document.querySelectorAll('[data-strands]').forEach((btn) => {
  btn.addEventListener('click', () => {
    audio.playClick();
    handoverIfDemo();
    state.pulleyStrands = Number(btn.getAttribute('data-strands')) || 1;
    liftedOnce = false;
    saveState();
    renderUI({ resetLift: true });
  });
});

liftBtn.addEventListener('click', () => {
  handoverIfDemo();
  triggerLiftAction({ fromDemo: false });
});

resetLiftBtn.addEventListener('click', () => {
  audio.playClick();
  handoverIfDemo();
  liftedOnce = false;
  if (scene) scene.resetLift();
  renderUI({ resetLift: true });
});

toggleForces.addEventListener('change', () => {
  audio.playClick();
  handoverIfDemo();
  state.showForces = toggleForces.checked;
  saveState();
  renderUI({ resetLift: false });
});

toggleFriction.addEventListener('change', () => {
  audio.playClick();
  handoverIfDemo();
  state.frictionEnabled = toggleFriction.checked;
  liftedOnce = false;
  saveState();
  renderUI({ resetLift: true });
});

recordBtn.addEventListener('click', () => {
  audio.playClick();
  handoverIfDemo();
  const entry = createLogEntry(state, computeMetrics(state));
  state.logs = appendLogEntry(state.logs, entry);
  saveState();
  renderLogs();
});

clearLogsBtn.addEventListener('click', () => {
  audio.playClick();
  handoverIfDemo();
  state.logs = [];
  saveState();
  renderLogs();
});

// Initial render
applyI18nStatic();
renderUI({ resetLift: true });
