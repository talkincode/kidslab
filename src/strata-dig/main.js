import {
  FAULT_PRESETS,
  STRATA,
  STRATUM_IDS,
  appendLog,
  buildSnapshotEntry,
  clearLogs,
  cloneState,
  createInitialState,
  digNextLayer,
  digToLayer,
  getActiveStratum,
  getCurrentDepthMeters,
  getFaultNetOffset,
  getStratumById,
  isFaultAligned,
  moveTimelineItem,
  resetPit,
  resetTimelineOrder,
  selectStratum,
  setFaultCorrection,
  setFaultPreset,
  setMode,
  verifyTimeline,
} from './model.mjs';
import { createAudioEngine } from './audio.js';
import { createStrataScene } from './scene.js';

const STORAGE_KEY = 'kidslab.strata-dig.v3';
const DEMO_STEP_MS = 7500;

const TEXT = {
  zh: {
    docTitle: '🦖 地层挖掘队 · KidsLab',
    back: '返回平台',
    title: '地层挖掘队',
    demoStart: '完整演示',
    demoExit: '退出演示',
    panelBtn: '实验台',
    panelTitle: '地质考古实验台',
    nogl: '浏览器暂时跑不了 3D 地层挖掘队，请换一个支持 WebGL 的浏览器再试。',
    hudDepth: '⛏️ 挖掘深度',
    hudFinds: '🦴 出土化石',
    hudEra: '⏳ 地质年代',
    hudFault: '⚡ 地层状态',
    surfaceEra: '地表草皮',
    faultIntact: '完整连续',
    faultAlignedShort: '✅ 已对齐',
    faultOffsetShort: (v) => `错位 ${v > 0 ? '+' : ''}${v.toFixed(1)} 格`,
    modeDig: '⛏️ 逐层挖掘',
    modeTimeline: '⏳ 年代排序',
    modeFault: '⚡ 断层对齐',
    digNext: '向下挖掘一层',
    digDone: '已挖至寒武纪底',
    resetPit: '重置探坑',
    strataLayers: '五层沉积剖面（点击查看档案）',
    locked: '未挖掘',
    dug: '已出土',
    fossilEmpty: '点击「向下挖掘一层」或直接点击 3D 岩层，开启你的地质时光机。',
    badgeFossil: '古生物化石',
    badgeArtifact: '人类遗物',
    metaAge: '地质年代',
    metaEnv: '古环境',
    timelineTip: '根据叠覆律：把最浅、最年轻的地层排在最上面，把最深、最古老的排在最下面！',
    rulerShallow: '⬆ 浅层 · 更年轻 (0 m)',
    rulerDeep: '⬇ 深层 · 更古老 (70 m)',
    verifyOrder: '验证年代排序',
    shuffleOrder: '重新打乱',
    timelineOk: '🎉 完全正确！这就是叠覆律：未倒转的沉积地层越深越古老。',
    timelinePartial: (n) => `目前已排对 ${n} / 5 层，再按「表层现代土 → 寒武纪石灰岩」调整试试！`,
    faultTip: '地壳运动把整块岩层沿断层面错开了！观察亮白色的「火山灰标志层」，拖动滑块让左右两侧严丝合缝重新对齐。',
    faultNormal: '正断层',
    faultReverse: '逆断层',
    faultDeep: '深切大断层',
    faultSliderLabel: '断层滑移校正',
    faultAlignedMsg: '✅ 火山灰标志层已完美对齐！错位岩块恢复了同一地质年代对照。',
    faultUnalignedMsg: '⚡ 尚未对齐：请拖动滑块把右侧火山灰层与左侧对齐',
    logTitle: '📋 考古记录本',
    snapshot: '＋ 记录',
    clearLog: '清空',
    viewOverview: '🏔️ 全景考古',
    viewPit: '⛏️ 探坑俯视',
    viewSection: '🪨 地层剖面',
    viewFault: '⚡ 断层特写',
    demoWhatTag: '这是什么',
    demoHowTag: '怎么玩',
    demoPrev: '上一步',
    demoNext: '下一步',
    demoFinish: '完成演示',
    demoStepBadge: (i, n) => `步骤 ${i} / ${n}`,
    demoAuto: '自动播放中 · 操作任意控件即可接管',
    demoPaused: '已暂停 · 点击下一步继续',
    coachDigStart: '深度就是时光机：从表层现代土一路向下发掘到 5 亿年前的寒武纪海洋！',
    coachDigging: (s) => `已发掘「${s.zh.name}」：出土${s.zh.artifact}（${s.zh.age}），古环境为${s.zh.env}。`,
    coachTimeline: '根据叠覆律，先沉积的岩层压在下面，后沉积的在上面——试试把 5 个地层按从年轻到古老排序。',
    coachFault: (aligned) =>
      aligned
        ? '太棒了！火山灰标志层已经重新接通，即使发生地壳断层，也能靠标志层识别同一时代。'
        : '右侧岩块沿断层面发生了错位！拖动「断层滑移校正」滑块，让亮白色的火山灰标志层严丝合缝对齐。',
    logFormat: (entry) => {
      if (entry.mode === 'fault') {
        const p = FAULT_PRESETS[entry.faultPreset]?.zh.name || entry.faultPreset;
        return `⚡ ${p} · ${entry.faultAligned ? '已对齐' : `错位 ${entry.faultOffset.toFixed(1)}`}`;
      }
      if (entry.mode === 'timeline') {
        return `⏳ 年代排序 · ${entry.timelineCorrect ? '叠覆律验证通过' : '待校准'}`;
      }
      return `⛏️ 深度 ${entry.depthMeters} m · 出土 ${entry.dugDepth}/5 层`;
    },
    demoSteps: [
      {
        title: '认识 3D 地质剖面与叠覆律',
        what: '这是一座切开 70 米深的 3D 沉积岩考古沙盘：从顶面草皮到底部深灰石灰岩，一共叠压着 5 个地质时代。',
        how: '拖动画面可 360° 观察岩层纹理与左侧深度标尺；越深的地层通常越古老，这就是地质学「叠覆律」。',
      },
      {
        title: '向下挖掘浅层人类遗迹',
        what: '我们刚挖开了表层现代土（0–2 m）与古代黏土层（2–6 m），出土了塑料玩具、现代硬币与 3000 年前的彩陶罐。',
        how: '点击右侧「向下挖掘一层」或直接点击 3D 探坑里的文物，就能打开对应的地质年代与古环境档案。',
      },
      {
        title: '深探冰河期、侏罗纪与远古海洋',
        what: '继续下挖到 70 米深，依次露出了猛犸象牙、1.5 亿年前的 3D 恐龙骨架，以及 5 亿年前寒武纪浅海的三叶虫与菊石！',
        how: '切到「年代排序」标签还能亲手验证叠覆律：把 5 个岩层从最浅最年轻一路排到最深最古老。',
      },
      {
        title: '3D 断层错位与标志层对齐',
        what: '地壳运动沿断层面把右侧岩块向下错开了 1.4 格！注意那条亮白色的「火山灰标志层」，它原本是左右连续的。',
        how: '拖动右侧「断层滑移校正」滑块（也可切换正断层/逆断层），亲手把左右两半火山灰标志层重新对齐！',
      },
      {
        title: '地质考古队交给你',
        what: '现在你已经掌握了叠覆律、古环境化石档案与断层标志层对比法，整座 3D 考古探方交给你自由探索。',
        how: '可以继续深挖寒武纪海洋、挑战年代排序，或在「考古记录本」中随时保存你的实验快照。',
      },
    ],
  },
  en: {
    docTitle: '🦖 Strata Dig Team · KidsLab',
    back: 'Back',
    title: 'Strata Dig Team',
    demoStart: 'Guided Demo',
    demoExit: 'Exit Demo',
    panelBtn: 'Lab Panel',
    panelTitle: 'Geology Dig Lab',
    nogl: 'WebGL is unavailable in this browser. Please switch to a WebGL-enabled browser.',
    hudDepth: '⛏️ Depth',
    hudFinds: '🦴 Finds',
    hudEra: '⏳ Era',
    hudFault: '⚡ Strata',
    surfaceEra: 'Grass Surface',
    faultIntact: 'Intact Beds',
    faultAlignedShort: '✅ Aligned',
    faultOffsetShort: (v) => `Offset ${v > 0 ? '+' : ''}${v.toFixed(1)}`,
    modeDig: '⛏️ Excavate',
    modeTimeline: '⏳ Timeline',
    modeFault: '⚡ Fault Lab',
    digNext: 'Dig Down 1 Layer',
    digDone: 'Reached Cambrian Bed',
    resetPit: 'Reset Pit',
    strataLayers: '5 Sedimentary Beds (click for archive)',
    locked: 'Buried',
    dug: 'Uncovered',
    fossilEmpty: 'Click "Dig Down 1 Layer" or tap any 3D rock bed to start your geological time machine.',
    badgeFossil: 'Fossil',
    badgeArtifact: 'Artifact',
    metaAge: 'Geological Age',
    metaEnv: 'Ancient Env',
    timelineTip: 'By the Law of Superposition, order the youngest shallow layer at the top and oldest deep bed at the bottom!',
    rulerShallow: '⬆ Shallow · Younger (0 m)',
    rulerDeep: '⬇ Deep · Older (70 m)',
    verifyOrder: 'Verify Order',
    shuffleOrder: 'Shuffle',
    timelineOk: '🎉 Spot on! In undeformed sedimentary rocks, deeper layers are older.',
    timelinePartial: (n) => `${n} / 5 layers in the right spot—adjust from Modern Topsoil down to Cambrian Limestone!`,
    faultTip: 'Tectonic movement offset the right block along a fault! Watch the bright volcanic ash marker bed and slide to realign both sides.',
    faultNormal: 'Normal',
    faultReverse: 'Reverse',
    faultDeep: 'Deep Fault',
    faultSliderLabel: 'Fault Slip Correction',
    faultAlignedMsg: '✅ Volcanic ash marker bed aligned! Both sides now match their original geological era.',
    faultUnalignedMsg: '⚡ Misaligned: drag the slider to line up the volcanic ash band across the fault',
    logTitle: '📋 Field Logbook',
    snapshot: '+ Log',
    clearLog: 'Clear',
    viewOverview: '🏔️ Overview',
    viewPit: '⛏️ Pit Top',
    viewSection: '🪨 Cutaway',
    viewFault: '⚡ Fault View',
    demoWhatTag: 'What this is',
    demoHowTag: 'How to play',
    demoPrev: 'Prev',
    demoNext: 'Next',
    demoFinish: 'Finish',
    demoStepBadge: (i, n) => `Step ${i} / ${n}`,
    demoAuto: 'Auto-advancing · interact anywhere to take over',
    demoPaused: 'Paused · click Next to continue',
    coachDigStart: 'Depth is a time machine: dig from modern topsoil down to a 500M-year-old Cambrian sea!',
    coachDigging: (s) => `Uncovered ${s.en.name}: ${s.en.artifact} (${s.en.age}) — ${s.en.env}.`,
    coachTimeline: 'Older sediments settle first at the bottom. Order all 5 strata from youngest (top) to oldest (bottom).',
    coachFault: (aligned) =>
      aligned
        ? 'Awesome! The volcanic ash marker bed is reconnected—geologists match marker beds across faults to date rock layers.'
        : 'The right block slipped along the fault plane! Drag the slip slider to align the pale volcanic ash marker bed.',
    logFormat: (entry) => {
      if (entry.mode === 'fault') {
        const p = FAULT_PRESETS[entry.faultPreset]?.en.name || entry.faultPreset;
        return `⚡ ${p} · ${entry.faultAligned ? 'Aligned' : `Offset ${entry.faultOffset.toFixed(1)}`}`;
      }
      if (entry.mode === 'timeline') {
        return `⏳ Timeline · ${entry.timelineCorrect ? 'Verified' : 'In progress'}`;
      }
      return `⛏️ Depth ${entry.depthMeters} m · ${entry.dugDepth}/5 uncovered`;
    },
    demoSteps: [
      {
        title: 'Explore the 3D Cutaway & Superposition',
        what: 'This 70-meter 3D geological block stacks 5 sedimentary eras from modern grass down to deep marine limestone.',
        how: 'Drag to orbit the rock textures and depth ruler. Deeper layers are older—the Law of Superposition.',
      },
      {
        title: 'Excavate Shallow Human Layers',
        what: 'We dug through Modern Topsoil (0–2 m) and Ancient Clay (2–6 m), uncovering a plastic toy, coin, and 3,000-year-old pottery.',
        how: 'Click "Dig Down 1 Layer" or tap any uncovered 3D find to inspect its geological age and environment archive.',
      },
      {
        title: 'Reach Ice Age, Jurassic & Ancient Sea',
        what: 'Digging to 70 m reveals a curved mammoth tusk, a 150M-year-old 3D dinosaur skeleton, and 500M-year-old marine trilobites!',
        how: 'Switch to the Timeline tab to test superposition by ordering all 5 beds from youngest to oldest.',
      },
      {
        title: '3D Fault Offset & Marker-Bed Alignment',
        what: 'A tectonic fault dropped the right rock block by 1.4 units! Notice how the bright pale volcanic ash band is broken apart.',
        how: 'Drag the "Fault Slip Correction" slider (or try Reverse/Deep presets) to snap the volcanic ash band back together.',
      },
      {
        title: 'Your Turn to Lead the Dig',
        what: 'You now know superposition, fossil paleoenvironments, and fault marker-bed correlation.',
        how: 'Dig freely, test the timeline challenge, or record field snapshots in your Field Logbook.',
      },
    ],
  },
};

const DEMO_CONFIGS = [
  { mode: 'dig', dugDepth: 0, selectedStratumId: null, view: 'overview' },
  { mode: 'dig', dugDepth: 2, selectedStratumId: 'clay', view: 'pit' },
  { mode: 'dig', dugDepth: 5, selectedStratumId: 'sandstone', view: 'section' },
  { mode: 'fault', faultPreset: 'normal', faultCorrection: 0, view: 'fault' },
  { mode: 'dig', dugDepth: 3, selectedStratumId: 'loess', view: 'overview' },
];

const $ = (id) => document.getElementById(id);

let lang = (() => {
  try {
    const saved = localStorage.getItem('kidslab.lang');
    if (saved === 'zh' || saved === 'en') return saved;
  } catch { /* ignore */ }
  return navigator.language && navigator.language.startsWith('zh') ? 'zh' : 'en';
})();

let theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
let state = loadState();
let demoActive = false;
let demoStep = 0;
let demoAuto = true;
let demoTimer = null;
let demoSnapshot = null;

const audio = createAudioEngine();
let sceneCtrl = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    const base = createInitialState();
    return {
      ...base,
      mode: ['dig', 'timeline', 'fault'].includes(parsed.mode) ? parsed.mode : base.mode,
      dugDepth: Number.isInteger(parsed.dugDepth) ? Math.max(0, Math.min(5, parsed.dugDepth)) : 0,
      selectedStratumId: getStratumById(parsed.selectedStratumId) ? parsed.selectedStratumId : null,
      timelineOrder: Array.isArray(parsed.timelineOrder) && parsed.timelineOrder.length === 5
        ? parsed.timelineOrder
        : base.timelineOrder,
      timelineChecked: Boolean(parsed.timelineChecked),
      timelineCorrect: Boolean(parsed.timelineCorrect),
      timelineCorrectCount: Number(parsed.timelineCorrectCount) || 0,
      faultPreset: FAULT_PRESETS[parsed.faultPreset] ? parsed.faultPreset : 'normal',
      faultCorrection: Number.isFinite(parsed.faultCorrection) ? parsed.faultCorrection : 0,
      faultAligned: Boolean(parsed.faultAligned),
      view: ['overview', 'pit', 'section', 'fault'].includes(parsed.view) ? parsed.view : 'overview',
      logs: Array.isArray(parsed.logs) ? parsed.logs.slice(0, 12) : [],
    };
  } catch {
    return createInitialState();
  }
}

function saveState() {
  if (demoActive) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch { /* ignore */ }
}

function t() {
  return TEXT[lang] || TEXT.zh;
}

function applyStaticI18n() {
  const dict = t();
  document.title = dict.docTitle;
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  $('langBtn').textContent = lang === 'zh' ? 'EN' : '中文';
  $('themeBtn').textContent = theme === 'dark' ? '☀️' : '🌙';
  $('soundBtn').textContent = audio.isEnabled() ? '🔊' : '🔇';
  $('soundBtn').setAttribute('aria-pressed', String(audio.isEnabled()));

  document.querySelectorAll('[data-t]').forEach((el) => {
    const key = el.dataset.t;
    if (typeof dict[key] === 'string') {
      el.textContent = dict[key];
    }
  });
}

function renderHud() {
  const dict = t();
  const depthM = getCurrentDepthMeters(state);
  $('hudDepth').textContent = `${depthM} m`;
  $('hudFinds').textContent = `${state.dugDepth} / ${STRATA.length}`;

  const active = getActiveStratum(state);
  $('hudEra').textContent = active ? active[lang].era : dict.surfaceEra;

  const faultEl = $('hudFault');
  if (state.mode !== 'fault') {
    faultEl.textContent = dict.faultIntact;
    faultEl.classList.remove('is-aligned');
  } else if (isFaultAligned(state)) {
    faultEl.textContent = dict.faultAlignedShort;
    faultEl.classList.add('is-aligned');
  } else {
    faultEl.textContent = dict.faultOffsetShort(getFaultNetOffset(state));
    faultEl.classList.remove('is-aligned');
  }

  if (state.mode === 'fault') {
    $('coach').textContent = dict.coachFault(isFaultAligned(state));
  } else if (state.mode === 'timeline') {
    $('coach').textContent = dict.coachTimeline;
  } else if (active) {
    $('coach').textContent = dict.coachDigging(active);
  } else {
    $('coach').textContent = dict.coachDigStart;
  }
}

function renderModeTabs() {
  document.querySelectorAll('.mode-tab').forEach((btn) => {
    const active = btn.dataset.mode === state.mode;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  $('paneDig').hidden = state.mode !== 'dig';
  $('paneTimeline').hidden = state.mode !== 'timeline';
  $('paneFault').hidden = state.mode !== 'fault';
}

function renderDigPane() {
  const dict = t();
  const digBtn = $('digNextBtn');
  const done = state.dugDepth >= STRATA.length;
  digBtn.disabled = done;
  digBtn.querySelector('[data-t]').textContent = done ? dict.digDone : dict.digNext;

  const list = $('strataList');
  list.innerHTML = '';
  STRATA.forEach((s, idx) => {
    const isDug = idx < state.dugDepth;
    const isSel = state.selectedStratumId === s.id;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `stratum-row${isSel ? ' is-selected' : ''}${isDug ? '' : ' is-locked'}`;
    btn.dataset.stratum = s.id;
    btn.innerHTML = `
      <span class="stratum-swatch" style="background:${s.colorHex}"></span>
      <span class="stratum-info">
        <strong>${s.icon} ${s[lang].name}</strong>
        <small>${s.depthStart}–${s.depthEnd} m · ${s[lang].age}</small>
      </span>
      <span class="stratum-status">${isDug ? dict.dug : dict.locked}</span>
    `;
    btn.addEventListener('click', () => {
      if (demoActive) handoverDemo();
      const prevDug = state.dugDepth;
      state = selectStratum(state, s.id);
      if (state.dugDepth > prevDug) audio.playDig(s.index);
      else audio.playFossilChime();
      saveState();
      renderAll();
    });
    list.appendChild(btn);
  });

  const active = getActiveStratum(state);
  if (!active) {
    $('fossilEmpty').hidden = false;
    $('fossilBody').hidden = true;
  } else {
    $('fossilEmpty').hidden = true;
    $('fossilBody').hidden = false;
    $('fossilIcon').textContent = active.icon;
    $('fossilName').textContent = active[lang].artifact;
    $('fossilSub').textContent = `${active[lang].name} · ${active.depthStart}–${active.depthEnd} m`;
    $('fossilTypeBadge').textContent = active.isFossil ? dict.badgeFossil : dict.badgeArtifact;
    $('fossilAge').textContent = active[lang].age;
    $('fossilEnv').textContent = active[lang].env;
    $('fossilNote').textContent = active[lang].note;
  }
}

function renderTimelinePane() {
  const dict = t();
  const list = $('timelineList');
  list.innerHTML = '';

  state.timelineOrder.forEach((id, idx) => {
    const s = getStratumById(id);
    if (!s) return;
    const li = document.createElement('li');
    let cls = 'timeline-item';
    if (state.timelineChecked) {
      cls += STRATUM_IDS[idx] === id ? ' is-correct' : ' is-wrong';
    }
    li.className = cls;
    li.dataset.timelineId = id;
    li.innerHTML = `
      <span class="timeline-rank">${idx + 1}</span>
      <span class="stratum-swatch" style="background:${s.colorHex};height:20px;"></span>
      <span class="timeline-label">${s.icon} ${s[lang].name}</span>
      <span class="timeline-moves">
        <button class="move-btn" type="button" data-move="-1" aria-label="up" ${idx === 0 ? 'disabled' : ''}>↑</button>
        <button class="move-btn" type="button" data-move="1" aria-label="down" ${idx === state.timelineOrder.length - 1 ? 'disabled' : ''}>↓</button>
      </span>
    `;
    li.querySelectorAll('.move-btn').forEach((mBtn) => {
      mBtn.addEventListener('click', () => {
        if (demoActive) handoverDemo();
        state = moveTimelineItem(state, id, Number(mBtn.dataset.move));
        saveState();
        renderAll();
      });
    });
    list.appendChild(li);
  });

  const fb = $('timelineFeedback');
  if (!state.timelineChecked) {
    fb.hidden = true;
  } else {
    fb.hidden = false;
    fb.classList.toggle('is-ok', state.timelineCorrect);
    fb.textContent = state.timelineCorrect
      ? dict.timelineOk
      : dict.timelinePartial(state.timelineCorrectCount);
  }
}

function renderFaultPane() {
  const dict = t();
  document.querySelectorAll('[data-fault]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.fault === state.faultPreset);
  });

  const slider = $('faultSlider');
  slider.value = String(state.faultCorrection);
  const net = getFaultNetOffset(state);
  const aligned = isFaultAligned(state);

  $('faultOffsetVal').textContent = aligned ? dict.faultAlignedShort : dict.faultOffsetShort(net);
  const box = $('faultStatusBox');
  box.classList.toggle('is-aligned', aligned);
  $('faultStatusBadge').textContent = aligned ? dict.faultAlignedMsg : dict.faultUnalignedMsg;
}

function renderLogbook() {
  const dict = t();
  $('logCount').textContent = String(state.logs.length);
  const ul = $('logList');
  ul.innerHTML = '';
  state.logs.forEach((entry) => {
    const li = document.createElement('li');
    li.textContent = dict.logFormat(entry);
    ul.appendChild(li);
  });
}

function renderViews() {
  document.querySelectorAll('.view-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.view === state.view);
  });
}

function renderDemoCard() {
  const dict = t();
  const btn = $('demoBtn');
  btn.setAttribute('aria-pressed', String(demoActive));
  $('demoBtnIcon').textContent = demoActive ? '⏹' : '▶';
  $('demoBtnLabel').textContent = demoActive ? dict.demoExit : dict.demoStart;

  const card = $('demoCard');
  card.hidden = !demoActive;
  if (!demoActive) return;

  const steps = dict.demoSteps;
  const current = steps[demoStep];
  $('demoBadge').textContent = dict.demoStepBadge(demoStep + 1, steps.length);
  $('demoTitle').textContent = current.title;
  $('demoWhat').textContent = current.what;
  $('demoHow').textContent = current.how;
  $('demoStatus').textContent = demoAuto ? dict.demoAuto : dict.demoPaused;

  $('demoPrevBtn').disabled = demoStep === 0;
  $('demoNextBtn').textContent = demoStep === steps.length - 1 ? dict.demoFinish : dict.demoNext;

  const dots = $('demoDots').querySelectorAll('span');
  dots.forEach((dot, idx) => {
    dot.classList.toggle('is-done', idx < demoStep);
    dot.classList.toggle('is-active', idx === demoStep);
  });
}

function renderAll() {
  applyStaticI18n();
  renderHud();
  renderModeTabs();
  renderDigPane();
  renderTimelinePane();
  renderFaultPane();
  renderLogbook();
  renderViews();
  renderDemoCard();
  if (sceneCtrl) sceneCtrl.syncState(state);
}

// Guided Demo Engine (strict double-rAF + handover + clean snapshot restore)
function clearDemoTimer() {
  if (demoTimer !== null) {
    clearTimeout(demoTimer);
    demoTimer = null;
  }
}

function scheduleDemoAdvance() {
  clearDemoTimer();
  if (!demoActive || !demoAuto) return;
  if (demoStep >= DEMO_CONFIGS.length - 1) return;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (!demoActive || !demoAuto) return;
      demoTimer = setTimeout(() => {
        if (!demoActive || !demoAuto) return;
        applyDemoStep(demoStep + 1, true);
      }, DEMO_STEP_MS);
    });
  });
}

function closeMobileDrawer() {
  $('panel').classList.remove('is-open');
  $('panelToggleBtn').setAttribute('aria-expanded', 'false');
}

function applyDemoStep(stepIdx, keepAuto) {
  demoStep = Math.max(0, Math.min(DEMO_CONFIGS.length - 1, stepIdx));
  demoAuto = Boolean(keepAuto);
  clearDemoTimer();
  closeMobileDrawer();

  const cfg = DEMO_CONFIGS[demoStep];
  const next = cloneState(state);
  next.mode = cfg.mode;
  if (typeof cfg.dugDepth === 'number') next.dugDepth = cfg.dugDepth;
  if ('selectedStratumId' in cfg) next.selectedStratumId = cfg.selectedStratumId;
  if (cfg.faultPreset) next.faultPreset = cfg.faultPreset;
  if (typeof cfg.faultCorrection === 'number') next.faultCorrection = cfg.faultCorrection;
  next.faultAligned = isFaultAligned(next);
  next.view = cfg.view;
  state = next;

  renderAll();
  if (sceneCtrl) sceneCtrl.setCameraView(cfg.view);
  if (demoAuto) scheduleDemoAdvance();
}

function startDemo() {
  if (demoActive) return;
  demoSnapshot = cloneState(state);
  demoActive = true;
  applyDemoStep(0, true);
}

function stopDemo(restoreSnapshot) {
  if (!demoActive) return;
  clearDemoTimer();
  demoActive = false;
  if (restoreSnapshot && demoSnapshot) {
    state = cloneState(demoSnapshot);
    if (sceneCtrl) sceneCtrl.setCameraView(state.view);
  }
  demoSnapshot = null;
  renderAll();
  if (!restoreSnapshot) saveState();
}

function handoverDemo() {
  if (!demoActive) return;
  stopDemo(false);
}

// Event Wiring
$('demoBtn').addEventListener('click', () => {
  if (demoActive) stopDemo(true);
  else startDemo();
});

$('demoCloseBtn').addEventListener('click', () => stopDemo(true));

$('demoPrevBtn').addEventListener('click', () => {
  if (!demoActive || demoStep <= 0) return;
  applyDemoStep(demoStep - 1, false);
});

$('demoNextBtn').addEventListener('click', () => {
  if (!demoActive) return;
  if (demoStep >= DEMO_CONFIGS.length - 1) {
    stopDemo(true);
    return;
  }
  applyDemoStep(demoStep + 1, false);
});

$('soundBtn').addEventListener('click', () => {
  audio.setEnabled(!audio.isEnabled());
  applyStaticI18n();
});

$('themeBtn').addEventListener('click', () => {
  theme = theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('kidslab.theme', theme); } catch { /* ignore */ }
  if (sceneCtrl) sceneCtrl.applyTheme(theme);
  applyStaticI18n();
});

$('langBtn').addEventListener('click', () => {
  lang = lang === 'zh' ? 'en' : 'zh';
  try { localStorage.setItem('kidslab.lang', lang); } catch { /* ignore */ }
  renderAll();
});

$('panelToggleBtn').addEventListener('click', () => {
  const open = !$('panel').classList.contains('is-open');
  $('panel').classList.toggle('is-open', open);
  $('panelToggleBtn').setAttribute('aria-expanded', String(open));
});

$('panelCloseBtn').addEventListener('click', closeMobileDrawer);

document.querySelectorAll('.mode-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (demoActive) handoverDemo();
    const nextMode = btn.dataset.mode;
    state = setMode(state, nextMode);
    if (nextMode === 'fault') {
      state.view = 'fault';
      if (sceneCtrl) sceneCtrl.setCameraView('fault');
    } else if (state.view === 'fault') {
      state.view = 'overview';
      if (sceneCtrl) sceneCtrl.setCameraView('overview');
    }
    saveState();
    renderAll();
  });
});

$('digNextBtn').addEventListener('click', () => {
  if (demoActive) handoverDemo();
  const prev = state.dugDepth;
  state = digNextLayer(state);
  if (state.dugDepth > prev) audio.playDig(state.dugDepth - 1);
  saveState();
  renderAll();
});

$('resetPitBtn').addEventListener('click', () => {
  if (demoActive) handoverDemo();
  state = resetPit(state);
  saveState();
  renderAll();
});

$('verifyTimelineBtn').addEventListener('click', () => {
  if (demoActive) handoverDemo();
  state = verifyTimeline(state);
  audio.playVerify(state.timelineCorrect);
  saveState();
  renderAll();
});

$('resetTimelineBtn').addEventListener('click', () => {
  if (demoActive) handoverDemo();
  state = resetTimelineOrder(state);
  saveState();
  renderAll();
});

document.querySelectorAll('[data-fault]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (demoActive) handoverDemo();
    state = setFaultPreset(state, btn.dataset.fault);
    audio.playFaultSlide(false);
    saveState();
    renderAll();
  });
});

$('faultSlider').addEventListener('input', (e) => {
  if (demoActive) handoverDemo();
  const wasAligned = isFaultAligned(state);
  state = setFaultCorrection(state, e.target.value);
  const nowAligned = isFaultAligned(state);
  if (nowAligned && !wasAligned) audio.playFaultSlide(true);
  else audio.playFaultSlide(false);
  saveState();
  renderAll();
});

document.querySelectorAll('.view-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (demoActive) handoverDemo();
    state.view = btn.dataset.view;
    if (sceneCtrl) sceneCtrl.setCameraView(state.view);
    saveState();
    renderViews();
  });
});

$('snapshotBtn').addEventListener('click', () => {
  if (demoActive) handoverDemo();
  state = appendLog(state, buildSnapshotEntry(state));
  audio.playFossilChime();
  saveState();
  renderLogbook();
});

$('clearLogBtn').addEventListener('click', () => {
  if (demoActive) handoverDemo();
  state = clearLogs(state);
  saveState();
  renderLogbook();
});

// Initialize WebGL Scene
try {
  sceneCtrl = createStrataScene($('strataScene'), {
    onSelectStratum(id) {
      if (demoActive) handoverDemo();
      if (state.mode === 'fault') return;
      const prevDug = state.dugDepth;
      state = selectStratum(state, id);
      if (state.dugDepth > prevDug) audio.playDig(state.dugDepth - 1);
      else audio.playFossilChime();
      saveState();
      renderAll();
    },
    onUserCamera() {
      if (demoActive) handoverDemo();
    },
  });
  sceneCtrl.setCameraView(state.view, true);
} catch {
  $('nogl').hidden = false;
}

renderAll();
