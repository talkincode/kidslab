import {
  MAX_DAY,
  GUESTS,
  analyzeGuestState,
  getDayForStage,
  clampDay,
  checkPupaRoomQuiz,
  createInitialState,
  createObservationEntry,
  addObservationLog,
  serializeState,
  deserializeState,
} from './model.mjs';
import { createMetamorphScene } from './scene3d.js';

const STORAGE_KEY = 'kidslab.metamorph-hotel.v2';

const I18N = {
  zh: {
    back: '返回',
    title: '变形旅馆',
    demo: '完整演示',
    exitDemo: '退出演示',
    panel: '观察台',
    demoWhatTag: '这是什么',
    demoHowTag: '怎么玩',
    prev: '上一步',
    next: '下一步',
    finish: '完成演示',
    viewOverview: '温室全景',
    viewCloseup: '生物特写',
    viewTopdown: '生态俯视',
    viewXray: '器官透视',
    guestsTitle: '🏨 选择入住旅客',
    guestButterfly: '1 号房 · 帝王蝶',
    guestButterflySub: '完全变态 · 含蝶蛹',
    guestFrog: '2 号房 · 绿树蛙',
    guestFrogSub: '两栖变态 · 水生→水陆',
    guestHopper: '3 号房 · 绿蝗虫',
    guestHopperSub: '不完全变态 · 无蛹期！',
    timelineTitle: '⏳ 生命阶段与延时成长',
    skipPupaBadge: '⚡ 跳过蛹期',
    dayLabel: '成长天数',
    timelapse: '延时成长',
    pause: '暂停成长',
    xrayTitle: '🔬 发育透视与器官档案',
    habitatKey: '栖息环境',
    breathKey: '呼吸方式',
    feedKey: '口器 / 食性',
    quizTitle: '🔑 房型快测：需要蝶蛹房吗？',
    quizYes: '🟢 需要蛹期',
    quizNo: '🚫 没有蛹期',
    logTitle: '📓 成长观察本',
    saveLog: '📝 记录',
    clearLog: '清空',
    logEmpty: '点击“记录”保存不同旅客的关键阶段，横向对比有没有蛹期！',
    pupaYes: '有蛹期',
    pupaNo: '无蛹期',
  },
  en: {
    back: 'Back',
    title: 'Metamorphosis Hotel',
    demo: 'Guided Demo',
    exitDemo: 'Exit Demo',
    panel: 'Controls',
    demoWhatTag: 'What is this?',
    demoHowTag: 'How to play',
    prev: 'Prev',
    next: 'Next',
    finish: 'Finish',
    viewOverview: 'Terrarium',
    viewCloseup: 'Close-Up',
    viewTopdown: 'Top View',
    viewXray: 'X-Ray View',
    guestsTitle: '🏨 Choose a Guest Room',
    guestButterfly: 'Room 1 · Monarch',
    guestButterflySub: 'Complete · Has pupa',
    guestFrog: 'Room 2 · Tree Frog',
    guestFrogSub: 'Amphibian · Water→Land',
    guestHopper: 'Room 3 · Grasshopper',
    guestHopperSub: 'Incomplete · NO pupa!',
    timelineTitle: '⏳ Life Stages & Time-Lapse',
    skipPupaBadge: '⚡ Skips Pupa',
    dayLabel: 'Growth Day',
    timelapse: 'Time-Lapse',
    pause: 'Pause',
    xrayTitle: '🔬 Anatomy X-Ray & Profile',
    habitatKey: 'Habitat',
    breathKey: 'Breathing',
    feedKey: 'Mouthparts / Diet',
    quizTitle: '🔑 Room Check: Needs a Pupa Room?',
    quizYes: '🟢 Needs Pupa',
    quizNo: '🚫 No Pupa',
    logTitle: '📓 Observation Log',
    saveLog: '📝 Record',
    clearLog: 'Clear',
    logEmpty: 'Tap Record to compare species side by side — spot who has a pupa stage!',
    pupaYes: 'Has Pupa',
    pupaNo: 'No Pupa',
  },
};

const DEMO_STEPS = [
  {
    guestId: 'butterfly',
    day: 10,
    view: 'overview',
    xray: true,
    title: { zh: '欢迎入住 3D 变形旅馆！', en: 'Welcome to the 3D Metamorphosis Hotel!' },
    what: {
      zh: '你正在观察 1 号房的阳光马利筋玻璃温室：帝王蝶正处于毛毛虫幼虫期，用咀嚼式口器大口啃叶攒能量。',
      en: 'You are looking into Room 1’s sunny milkweed terrarium: the monarch caterpillar is chewing leaves to store energy.',
    },
    how: {
      zh: '拖动空白处可 360° 旋转温室，点击下方视角按钮可随时拉近观察，我们马上看看下一阶段！',
      en: 'Drag to orbit the 3D glass terrarium or tap camera presets below. Let’s watch what happens next!',
    },
  },
  {
    guestId: 'butterfly',
    day: 22,
    view: 'xray',
    xray: true,
    title: { zh: '神奇的“蝶蛹”：表面安静，内部大改造！', en: 'The Jade Chrysalis: Quiet Shell, Busy Inside!' },
    what: {
      zh: '这是完全变态最关键的第 3 阶段——翠绿金点蝶蛹！开启透视后，能看到蛹壳里正在成形的橙色卷曲翅芽。',
      en: 'This is Stage 3 of complete metamorphosis — the jade-and-gold pupa! With X-Ray on, glowing orange wing buds appear inside.',
    },
    how: {
      zh: '你可以稍后拖动“成长天数”滑块，亲眼看蛹内翅芽随着天数推进越来越清晰。',
      en: 'Try dragging the Growth Day slider later to watch the folded wings mature inside the chrysalis.',
    },
  },
  {
    guestId: 'butterfly',
    day: 31,
    view: 'overview',
    xray: true,
    title: { zh: '破蛹成蝶：从啃叶虫到花间飞舞的帝王蝶', en: 'Monarch Emerges: From Leaf-Chewer to Nectar Sipper' },
    what: {
      zh: '帝王蝶展开橙黑斑纹双翅！口器从咀嚼“剪刀”变成卷曲虹吸“吸管”，与毛毛虫分食不同食物，减少竞争。',
      en: 'The adult monarch unfolds its wings with a coiled nectar proboscis — eating different food than larvae avoids competition!',
    },
    how: {
      zh: '对比刚才的毛毛虫与现在的蝴蝶，这就是“卵→幼虫→蛹→成虫”四阶段完全变态。',
      en: 'Compare the caterpillar and butterfly: 4 distinct stages (Egg → Larva → Pupa → Adult) define complete metamorphosis.',
    },
  },
  {
    guestId: 'frog',
    day: 21,
    view: 'closeup',
    xray: true,
    title: { zh: '2 号房绿树蛙：从水生鳃呼吸走向陆地！', en: 'Room 2 Tree Frog: From Pond Gills to Land!' },
    what: {
      zh: '两栖变态没有蛹期：小蝌蚪先长后腿再长前腿，尾巴慢慢被身体吸收，呼吸从水下用鳃切换到肺与湿润皮肤。',
      en: 'Amphibians have no pupa: tadpoles grow hind then front legs, absorb their tail, and switch from gills to lungs + moist skin.',
    },
    how: {
      zh: '待会儿可以切回“蝌蚪”和“成蛙”阶段，观察它如何从透明水池跃上绿色荷叶！',
      en: 'Switch between Tadpole and Adult later to follow its journey from underwater swimmer to lily-pad leaper!',
    },
  },
  {
    guestId: 'grasshopper',
    day: 15,
    view: 'overview',
    xray: true,
    title: { zh: '3 号房绿蝗虫与管理员任务交给你！', en: 'Room 3 Grasshopper & Your Hotel Manager Mission!' },
    what: {
      zh: '绿蝗虫是不完全变态（卵→若虫→成虫），直接跳过蛹期！若虫长得像迷你成虫，只带短短翅芽，靠多次蜕皮长大。',
      en: 'Grasshoppers use incomplete metamorphosis (Egg → Nymph → Adult) with NO pupa! Nymphs look like mini adults and molt to grow.',
    },
    how: {
      zh: '现在交给你啦：自由切换 3 位旅客、点击“延时成长”或做“房型快测”，并把发现记进成长观察本！',
      en: 'Your turn! Switch guests, play Time-Lapse, try the Pupa Room Check, and record entries in your Observation Log!',
    },
  },
];

// Gentle procedural Web Audio (muted by default)
let audioCtx = null;
function playChime(freq = 523.25, duration = 0.14) {
  if (state.muted) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch {
    // Ignore audio restrictions
  }
}

// Load saved state
let state = createInitialState();
try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) state = deserializeState(saved);
} catch {}

let lang = 'zh';
try {
  if (localStorage.getItem('kidslab.lang') === 'en') lang = 'en';
} catch {}
let theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
let lastStageKey = '';

const demo = {
  active: false,
  stepIndex: 0,
  autoPaused: false,
  timerId: null,
  rafId1: 0,
  rafId2: 0,
  snapshot: null,
};

const els = {
  scene: document.getElementById('metamorphScene'),
  xrayPin: document.getElementById('xrayPin'),
  xrayPinTitle: document.getElementById('xrayPinTitle'),
  xrayPinTags: document.getElementById('xrayPinTags'),
  hudType: document.getElementById('hudType'),
  hudStage: document.getElementById('hudStage'),
  hudDay: document.getElementById('hudDay'),
  hudBreath: document.getElementById('hudBreath'),
  demoBtn: document.getElementById('demoBtn'),
  soundBtn: document.getElementById('soundBtn'),
  themeBtn: document.getElementById('themeBtn'),
  langBtn: document.getElementById('langBtn'),
  drawerBtn: document.getElementById('drawerBtn'),
  controlPanel: document.getElementById('controlPanel'),
  demoCard: document.getElementById('demoCard'),
  demoBadge: document.getElementById('demoBadge'),
  demoProgress: document.getElementById('demoProgress'),
  demoTitle: document.getElementById('demoTitle'),
  demoWhat: document.getElementById('demoWhat'),
  demoHow: document.getElementById('demoHow'),
  demoPrev: document.getElementById('demoPrev'),
  demoNext: document.getElementById('demoNext'),
  demoClose: document.getElementById('demoClose'),
  guestTypeBadge: document.getElementById('guestTypeBadge'),
  pupaSkipBadge: document.getElementById('pupaSkipBadge'),
  stageBtns: document.getElementById('stageBtns'),
  daySlider: document.getElementById('daySlider'),
  dayReadout: document.getElementById('dayReadout'),
  playBtn: document.getElementById('playBtn'),
  resetBtn: document.getElementById('resetBtn'),
  toggleXray: document.getElementById('toggleXray'),
  bioHabitat: document.getElementById('bioHabitat'),
  bioBreath: document.getElementById('bioBreath'),
  bioFeed: document.getElementById('bioFeed'),
  bioFact: document.getElementById('bioFact'),
  bioNiche: document.getElementById('bioNiche'),
  quizYesBtn: document.getElementById('quizYesBtn'),
  quizNoBtn: document.getElementById('quizNoBtn'),
  quizFeedback: document.getElementById('quizFeedback'),
  saveLogBtn: document.getElementById('saveLogBtn'),
  clearLogBtn: document.getElementById('clearLogBtn'),
  logCount: document.getElementById('logCount'),
  logList: document.getElementById('logList'),
};

function t(key) {
  return (I18N[lang] && I18N[lang][key]) || I18N.zh[key] || key;
}

function saveState() {
  if (demo.active) return; // Never pollute localStorage during Guided Demo
  try {
    localStorage.setItem(STORAGE_KEY, serializeState(state));
  } catch {}
}

function formatDay(dayVal) {
  const d = Math.round(dayVal);
  return lang === 'en' ? `Day ${d} / ${MAX_DAY}` : `第 ${d} / ${MAX_DAY} 天`;
}

// Create 3D Scene
const scene3d = createMetamorphScene(els.scene, {
  onUserInteract() {
    if (demo.active) {
      takeoverDemo();
    }
  },
  onFrame(dt) {
    if (!state.playing) return;
    const nextDay = state.day + dt * 2.4 * state.speed;
    if (nextDay >= MAX_DAY) {
      state.day = MAX_DAY;
      state.playing = false;
      renderUI();
      saveState();
    } else {
      state.day = clampDay(nextDay);
      syncSceneAndHud();
    }
  },
  onCalloutProject({ x, y, visible }) {
    if (!visible || !state.xray) {
      els.xrayPin.hidden = true;
      return;
    }
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const maxX = vw > 900 ? vw - 365 : vw - 220;
    const minY = vw > 900 ? 115 : 140;
    const maxY = demo.active ? vh - 260 : vh - 95;
    const cx = Math.max(18, Math.min(maxX, x));
    const cy = Math.max(minY, Math.min(maxY, y));
    els.xrayPin.style.left = `${Math.round(cx)}px`;
    els.xrayPin.style.top = `${Math.round(cy)}px`;
    els.xrayPin.hidden = false;
  },
});

scene3d.setTheme(theme);

function syncSceneAndHud() {
  const a = analyzeGuestState(state);
  scene3d.applyStageState({
    guestId: a.guest.id,
    stageId: a.stage.id,
    stageProgress: a.stageProgress,
    xray: state.xray,
  });

  els.hudDay.textContent = formatDay(a.day);
  els.daySlider.value = String(a.day);
  els.dayReadout.textContent = formatDay(a.day);

  const stageKey = `${a.guest.id}:${a.stage.id}`;
  if (stageKey !== lastStageKey) {
    lastStageKey = stageKey;
    renderUI();
  }
}

function renderI18nStatic() {
  document.querySelectorAll('[data-t]').forEach((node) => {
    const key = node.getAttribute('data-t');
    if (key) node.textContent = t(key);
  });
  els.langBtn.textContent = lang === 'zh' ? 'EN' : '中文';
  els.themeBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
  els.soundBtn.textContent = state.muted ? '🔇' : '🔊';
  els.demoBtn.innerHTML = demo.active
    ? `⏹ <span>${t('exitDemo')}</span>`
    : `▶ <span>${t('demo')}</span>`;
  els.demoBtn.classList.toggle('is-active', demo.active);
}

function renderUI() {
  renderI18nStatic();
  const a = analyzeGuestState(state);
  lastStageKey = `${a.guest.id}:${a.stage.id}`;

  // Sync 3D
  scene3d.applyStageState({
    guestId: a.guest.id,
    stageId: a.stage.id,
    stageProgress: a.stageProgress,
    xray: state.xray,
  });

  // Top HUD
  els.hudType.textContent = lang === 'en' ? a.meta.en : a.meta.zh;
  els.hudStage.textContent = `${a.stage.icon} ${a.stage.shortName[lang]}`;
  els.hudDay.textContent = formatDay(a.day);
  els.hudBreath.textContent = a.stage.breathing[lang];

  // Guest buttons
  document.querySelectorAll('[data-guest]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.getAttribute('data-guest') === a.guest.id);
  });
  els.guestTypeBadge.textContent = lang === 'en'
    ? `${a.meta.en} · ${a.meta.stageSummaryEn}`
    : `${a.meta.zh} · ${a.meta.stageSummaryZh}`;
  els.pupaSkipBadge.hidden = !a.skippedPupa;

  // Dynamic stage buttons (4 for butterfly/frog, 3 for grasshopper)
  els.stageBtns.innerHTML = '';
  a.guest.stages.forEach((st, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'stage-btn' + (idx === a.stageIndex ? ' is-active' : '');
    btn.setAttribute('data-stage', st.id);
    btn.innerHTML = `<span>${st.icon}</span><span>${st.shortName[lang]}</span>`;
    btn.addEventListener('click', () => {
      if (demo.active) takeoverDemo();
      state.playing = false;
      state.day = getDayForStage(a.guest.id, idx);
      playChime(440 + idx * 90);
      renderUI();
      if (state.view === 'closeup' || state.view === 'xray') {
        scene3d.setCameraPreset(state.view);
      }
      saveState();
    });
    els.stageBtns.appendChild(btn);
  });

  // Slider & playback
  els.daySlider.value = String(a.day);
  els.dayReadout.textContent = formatDay(a.day);
  els.playBtn.classList.toggle('is-playing', state.playing);
  els.playBtn.innerHTML = state.playing
    ? `⏸ <span>${t('pause')}</span>`
    : `▶ <span>${t('timelapse')}</span>`;

  document.querySelectorAll('[data-speed]').forEach((btn) => {
    btn.classList.toggle('is-active', Number(btn.getAttribute('data-speed')) === state.speed);
  });

  // X-Ray & Bio readout
  els.toggleXray.checked = Boolean(state.xray);
  els.xrayPinTitle.textContent = a.stage.xrayTitle[lang];
  els.xrayPinTags.innerHTML = a.stage.xrayTags.map((tg) => `<span>• ${tg[lang]}</span>`).join('');
  if (!state.xray) els.xrayPin.hidden = true;

  els.bioHabitat.textContent = a.stage.habitat[lang];
  els.bioBreath.textContent = a.stage.breathing[lang];
  els.bioFeed.textContent = a.stage.feeding[lang];
  els.bioFact.textContent = a.stage.fact[lang];
  els.bioNiche.textContent = a.guest.nicheNote[lang];

  // Camera buttons
  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.getAttribute('data-view') === state.view);
  });

  // Observation notebook
  els.logCount.textContent = String(state.logs.length);
  els.logList.innerHTML = '';
  if (state.logs.length === 0) {
    const li = document.createElement('li');
    li.className = 'log-empty';
    li.textContent = t('logEmpty');
    els.logList.appendChild(li);
  } else {
    for (const item of state.logs) {
      const li = document.createElement('li');
      li.className = 'log-item';
      const pupaTag = item.hasPupa ? t('pupaYes') : t('pupaNo');
      li.innerHTML = `
        <div class="log-item__top">
          <span>${item.guestIcon} ${item.guestName[lang]} · ${item.stageName[lang]}</span>
          <span>${pupaTag} (${item.stageCount})</span>
        </div>
        <div>${item.breathing[lang]} · ${item.feeding[lang]}</div>
      `;
      els.logList.appendChild(li);
    }
  }

  if (demo.active) {
    renderDemoCard();
  }
}

// ==========================================================
// 5-STEP GUIDED DEMO CONTROLLER (Race-Condition Safe)
// ==========================================================
function clearDemoTimers() {
  if (demo.timerId) {
    clearTimeout(demo.timerId);
    demo.timerId = null;
  }
  if (demo.rafId1) {
    cancelAnimationFrame(demo.rafId1);
    demo.rafId1 = 0;
  }
  if (demo.rafId2) {
    cancelAnimationFrame(demo.rafId2);
    demo.rafId2 = 0;
  }
}

function renderDemoCard() {
  const step = DEMO_STEPS[demo.stepIndex];
  els.demoCard.hidden = false;
  els.demoBadge.textContent = lang === 'en'
    ? `Step ${demo.stepIndex + 1} / ${DEMO_STEPS.length}`
    : `步骤 ${demo.stepIndex + 1} / ${DEMO_STEPS.length}`;
  els.demoTitle.textContent = step.title[lang];
  els.demoWhat.textContent = step.what[lang];
  els.demoHow.textContent = step.how[lang];

  const dots = els.demoProgress.querySelectorAll('span');
  dots.forEach((dot, idx) => dot.classList.toggle('is-done', idx <= demo.stepIndex));

  els.demoPrev.disabled = demo.stepIndex === 0;
  els.demoNext.innerHTML = demo.stepIndex === DEMO_STEPS.length - 1
    ? `<span>${t('finish')}</span> ✓`
    : `<span>${t('next')}</span> →`;
}

function applyDemoStep(index, scheduleAuto = true) {
  clearDemoTimers();
  demo.stepIndex = Math.max(0, Math.min(DEMO_STEPS.length - 1, index));
  const step = DEMO_STEPS[demo.stepIndex];
  state.guestId = step.guestId;
  state.day = step.day;
  state.playing = false;
  state.xray = step.xray;
  state.view = step.view;
  els.quizFeedback.hidden = true;

  renderUI();
  scene3d.setCameraPreset(step.view);

  if (scheduleAuto && !demo.autoPaused && demo.stepIndex < DEMO_STEPS.length - 1) {
    // Double-rAF before starting 7.5s timer to prevent WebGL cold-start race
    demo.rafId1 = requestAnimationFrame(() => {
      demo.rafId2 = requestAnimationFrame(() => {
        if (!demo.active || demo.autoPaused) return;
        demo.timerId = setTimeout(() => {
          if (demo.active && !demo.autoPaused) {
            applyDemoStep(demo.stepIndex + 1, true);
          }
        }, 7500);
      });
    });
  }
}

function startDemo() {
  if (demo.active) {
    stopDemo(true);
    return;
  }
  demo.snapshot = {
    guestId: state.guestId,
    day: state.day,
    playing: state.playing,
    speed: state.speed,
    xray: state.xray,
    view: state.view,
    logs: state.logs.slice(),
  };
  demo.active = true;
  demo.autoPaused = false;

  // Collapse mobile drawer so 3D scene & demo card are unobstructed
  if (window.innerWidth <= 900) {
    els.controlPanel.classList.remove('is-open');
    els.drawerBtn.setAttribute('aria-expanded', 'false');
  }

  playChime(587.33);
  applyDemoStep(0, true);
}

function stopDemo(restoreSnapshot = true) {
  clearDemoTimers();
  demo.active = false;
  demo.autoPaused = false;
  els.demoCard.hidden = true;

  if (restoreSnapshot && demo.snapshot) {
    state.guestId = demo.snapshot.guestId;
    state.day = demo.snapshot.day;
    state.playing = demo.snapshot.playing;
    state.speed = demo.snapshot.speed;
    state.xray = demo.snapshot.xray;
    state.view = demo.snapshot.view;
    state.logs = demo.snapshot.logs;
    scene3d.setCameraPreset(state.view);
  }
  demo.snapshot = null;
  renderUI();
}

function takeoverDemo() {
  clearDemoTimers();
  demo.active = false;
  demo.autoPaused = false;
  demo.snapshot = null;
  els.demoCard.hidden = true;
  renderI18nStatic();
}

// ==========================================================
// EVENT LISTENERS
// ==========================================================
document.querySelectorAll('[data-guest]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (demo.active) takeoverDemo();
    const gId = btn.getAttribute('data-guest');
    if (!gId) return;
    state.guestId = gId;
    state.playing = false;
    state.day = getDayForStage(gId, 1); // Start on vivid middle larval/tadpole/nymph stage
    els.quizFeedback.hidden = true;
    playChime(523.25);
    renderUI();
    scene3d.setCameraPreset(state.view);
    saveState();
  });
});

els.daySlider.addEventListener('input', () => {
  if (demo.active) takeoverDemo();
  state.playing = false;
  state.day = clampDay(Number(els.daySlider.value));
  syncSceneAndHud();
  saveState();
});

els.playBtn.addEventListener('click', () => {
  if (demo.active) takeoverDemo();
  if (state.day >= MAX_DAY) state.day = 0;
  state.playing = !state.playing;
  playChime(state.playing ? 659.25 : 392);
  renderUI();
});

els.resetBtn.addEventListener('click', () => {
  if (demo.active) takeoverDemo();
  state.playing = false;
  state.day = 0;
  playChime(392);
  renderUI();
  saveState();
});

document.querySelectorAll('[data-speed]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (demo.active) takeoverDemo();
    state.speed = Number(btn.getAttribute('data-speed')) || 1;
    renderUI();
    saveState();
  });
});

els.toggleXray.addEventListener('change', () => {
  if (demo.active) takeoverDemo();
  state.xray = els.toggleXray.checked;
  playChime(state.xray ? 698.46 : 440);
  renderUI();
  saveState();
});

document.querySelectorAll('[data-view]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (demo.active) takeoverDemo();
    const v = btn.getAttribute('data-view');
    if (!v) return;
    state.view = v;
    scene3d.setCameraPreset(v);
    renderUI();
    saveState();
  });
});

function handleQuiz(userSaysNeedsPupa) {
  if (demo.active) takeoverDemo();
  const res = checkPupaRoomQuiz(state.guestId, userSaysNeedsPupa);
  els.quizFeedback.hidden = false;
  els.quizFeedback.classList.toggle('is-wrong', !res.correct);
  els.quizFeedback.textContent = (res.correct ? '✅ ' : '💡 ') + res.explanation[lang];
  playChime(res.correct ? 783.99 : 330);
}

els.quizYesBtn.addEventListener('click', () => handleQuiz(true));
els.quizNoBtn.addEventListener('click', () => handleQuiz(false));

els.saveLogBtn.addEventListener('click', () => {
  if (demo.active) takeoverDemo();
  const entry = createObservationEntry(state);
  state.logs = addObservationLog(state.logs, entry);
  playChime(659.25);
  renderUI();
  saveState();
});

els.clearLogBtn.addEventListener('click', () => {
  if (demo.active) takeoverDemo();
  state.logs = [];
  renderUI();
  saveState();
});

els.demoBtn.addEventListener('click', startDemo);
els.demoClose.addEventListener('click', () => stopDemo(true));
els.demoPrev.addEventListener('click', () => {
  demo.autoPaused = true;
  applyDemoStep(demo.stepIndex - 1, false);
});
els.demoNext.addEventListener('click', () => {
  demo.autoPaused = true;
  if (demo.stepIndex >= DEMO_STEPS.length - 1) {
    stopDemo(true);
  } else {
    applyDemoStep(demo.stepIndex + 1, false);
  }
});

els.soundBtn.addEventListener('click', () => {
  state.muted = !state.muted;
  renderI18nStatic();
  if (!state.muted) playChime(587.33);
});

els.themeBtn.addEventListener('click', () => {
  theme = theme === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', theme);
  scene3d.setTheme(theme);
  try { localStorage.setItem('kidslab.theme', theme); } catch {}
  renderI18nStatic();
});

els.langBtn.addEventListener('click', () => {
  lang = lang === 'zh' ? 'en' : 'zh';
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  try { localStorage.setItem('kidslab.lang', lang); } catch {}
  renderUI();
});

els.drawerBtn.addEventListener('click', () => {
  const open = els.controlPanel.classList.toggle('is-open');
  els.drawerBtn.setAttribute('aria-expanded', String(open));
});

// Initial render & camera placement
scene3d.setCameraPreset(state.view, true);
renderUI();
