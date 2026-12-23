import { createAudio } from './audio.js';
import {
  AREAS,
  CIRCUIT_RESISTANCE,
  areaById,
  coilFacePole,
  createState,
  currentDirection,
  fluxLinkage,
  magnetNearPole,
  moveTo,
  patchState,
  settle,
  startPulse,
  step,
} from './model.mjs';
import { createInductionScene } from './scene.js';

const ID = 'induction-lab';
const I18N = {
  zh: {
    doc: '🧲 电磁感应实验室 · KidsLab',
    back: '返回平台',
    title: '电磁感应实验室',
    nogl: '浏览器暂时跑不了 3D 实验室，换一个新一点的浏览器再来观测吧。',
    hudFlux: '磁通量 Φ',
    hudEmf: '电动势 ε',
    hudDir: '感应电流',
    tip0: '拖动磁铁或按「快速插入」，看检流计往哪边偏',
    tipInsert: '磁铁靠近：感应电流的磁场阻碍磁通量增加（来拒）',
    tipExtract: '磁铁离开：感应电流的磁场阻碍磁通量减少（去留）',
    tipStill: '磁铁停住了，磁通量不变，指针回到零位',
    tipFlip: '翻面了！同样的动作，电流方向反过来',
    tipOsc: '往复振荡：磁通量来回变化，感应电动势也来回换向',
    tipGen: '磁铁旋转，穿过线圈的磁通量正负交替，产生交流电',
    tipTurns: '匝数越多，同样的磁通变化产生的电动势越大',
    modeManual: '手动推拉',
    modeOsc: '往复振荡',
    modeGen: '交流发电机',
    btnInsert: '快速插入',
    btnExtract: '快速拔出',
    panelTitle: '实验面板',
    labPos: '磁铁位置',
    posLeft: '← 左侧',
    posMid: '线圈',
    posRight: '右侧 →',
    labFreq: '频率',
    btnPause: '暂停',
    btnResume: '继续',
    labPole: '磁铁朝向',
    poleLeft: 'N 朝左',
    poleRight: 'N 朝右',
    btnFlip: '翻面 N ↔ S',
    labTurns: '线圈匝数 N',
    labArea: '线圈横截面积',
    areaSmall: '小',
    areaMedium: '中',
    areaLarge: '大',
    logTitle: '观测记录',
    btnRecord: '记下峰值',
    logEmpty: '还没有记录。做一次快速插入或拔出，再记下峰值。',
    lessonTitle: '💡 小课堂：楞次定律',
    lessonText: '穿过线圈的磁通量变化得越快，感应电动势越大：ε = −N·ΔΦ/Δt。感应电流的磁场总要阻碍磁通量的变化——磁铁靠近时“来拒”，离开时“去留”。',
    footTip: '拖空白转视角 · 滚轮缩放 · 拖磁铁推拉',
    dirNone: '无电流',
    dirPos: '↺ 正向',
    dirNeg: '↻ 反向',
    musicOn: '关闭背景音乐',
    musicOff: '打开背景音乐',
    sfxOn: '关闭音效',
    sfxOff: '打开音效',
    themeDark: '切换到深色主题',
    themeLight: '切换到浅色主题',
    modeNames: { manual: '手动', oscillate: '振荡', generator: '发电' },
    logLine: (e) => e.mode + ' · N=' + e.turns + ' · 峰值 ' + fmtEmf(e.peak),
    demoBtn: '完整演示',
    demoStop: '退出演示',
    demoWhat: '这是什么',
    demoPlay: '怎么玩',
    demoPrev: '上一步',
    demoNext: '下一步',
    demoReplay: '再看一遍',
    demoDone: '开始实验',
    demoStepOf: (i, n) => '步骤 ' + i + ' / ' + n,
    demoClose: '结束演示',
    demoSteps: [
      {
        title: '① 认识电磁感应实验台',
        what: '左侧是铜绕组螺线管，右侧导轨上是条形磁铁；上方连着检流计、小灯泡与 Φ/ε 实时波形图。',
        play: '拖动 3D 磁铁、滑块，或点「快速插入 / 拔出」，观察磁通量变化如何生电。',
      },
      {
        title: '② 靠近「来拒」，离开「去留」',
        what: '磁铁快速插入时指针偏转、灯泡闪亮；随后拔出时指针反向偏转，停住后电动势归零。',
        play: '盯住顶部示波器：Φ 变化越陡峭，ε 峰值越高，这就是 ε = −N·ΔΦ/Δt。',
      },
      {
        title: '③ 翻转磁极 N ↔ S，电流反向',
        what: '把 N/S 极对调后再次插入，磁通量方向反转，检流计指针和导线电流方向也跟着反转。',
        play: '点右侧「翻面 N ↔ S」可随时切换磁极朝向，亲手验证楞次定律的方向判断。',
      },
      {
        title: '④ 匝数翻倍，电动势更大',
        what: '把线圈升到 400 匝并加大横截面积，同样推拉一次，电动势峰值明显翻倍、灯泡更亮。',
        play: '试着切换 100 / 200 / 400 匝与线圈面积，再点「记下峰值」把数据存进记录本对比。',
      },
      {
        title: '⑤ 交流发电机：连续输出交流电',
        what: '磁铁在线圈旁持续旋转，磁通量周期性正负交替，示波器画出连续正弦交流波形。',
        play: '演示完毕！现在可以自由拖动磁铁、调节频率，或切到「往复振荡」自己探索。',
      },
    ],
  },
  en: {
    doc: '🧲 Electromagnetic Induction Lab · KidsLab',
    back: 'Back to platform',
    title: 'Electromagnetic Induction Lab',
    nogl: 'WebGL is unavailable, so the 3D lab cannot start. Try a newer browser.',
    hudFlux: 'Flux Φ',
    hudEmf: 'EMF ε',
    hudDir: 'Induced current',
    tip0: 'Drag the magnet or tap “Quick insert” and watch which way the needle swings',
    tipInsert: 'Magnet approaching: the induced field opposes the increase in flux',
    tipExtract: 'Magnet leaving: the induced field opposes the decrease in flux',
    tipStill: 'The magnet stopped; flux is steady and the needle returns to zero',
    tipFlip: 'Flipped! The same motion now drives current the other way',
    tipOsc: 'Oscillation: flux swings back and forth, and so does the induced emf',
    tipGen: 'The spinning magnet makes the flux through the coil alternate — alternating current',
    tipTurns: 'More turns: the same flux change gives a larger emf',
    modeManual: 'Push & pull',
    modeOsc: 'Oscillation',
    modeGen: 'AC generator',
    btnInsert: 'Quick insert',
    btnExtract: 'Quick pull-out',
    panelTitle: 'Lab panel',
    labPos: 'Magnet position',
    posLeft: '← Left',
    posMid: 'Coil',
    posRight: 'Right →',
    labFreq: 'Frequency',
    btnPause: 'Pause',
    btnResume: 'Resume',
    labPole: 'Magnet facing',
    poleLeft: 'N to the left',
    poleRight: 'N to the right',
    btnFlip: 'Flip N ↔ S',
    labTurns: 'Coil turns N',
    labArea: 'Coil cross-section',
    areaSmall: 'Small',
    areaMedium: 'Medium',
    areaLarge: 'Large',
    logTitle: 'Lab notes',
    btnRecord: 'Note the peak',
    logEmpty: 'No notes yet. Do a quick insert or pull-out, then note the peak.',
    lessonTitle: '💡 Lenz’s law',
    lessonText: 'The faster the flux through the coil changes, the larger the induced emf: ε = −N·ΔΦ/Δt. The induced current always makes a field that opposes the change in flux.',
    footTip: 'Drag empty space to orbit · scroll to zoom · drag the magnet',
    dirNone: 'No current',
    dirPos: '↺ forward',
    dirNeg: '↻ reverse',
    musicOn: 'Mute music',
    musicOff: 'Unmute music',
    sfxOn: 'Mute sound effects',
    sfxOff: 'Unmute sound effects',
    themeDark: 'Switch to dark theme',
    themeLight: 'Switch to light theme',
    modeNames: { manual: 'manual', oscillate: 'oscill.', generator: 'AC gen.' },
    logLine: (e) => e.mode + ' · N=' + e.turns + ' · peak ' + fmtEmf(e.peak),
    demoBtn: 'Guided Demo',
    demoStop: 'Exit Demo',
    demoWhat: 'What it is',
    demoPlay: 'How to play',
    demoPrev: 'Prev',
    demoNext: 'Next',
    demoReplay: 'Replay',
    demoDone: 'Explore now',
    demoStepOf: (i, n) => 'Step ' + i + ' / ' + n,
    demoClose: 'Close demo',
    demoSteps: [
      {
        title: '① Meet the Induction Bench',
        what: 'A copper solenoid on the left, a bar magnet on a rail on the right, wired to a galvanometer, bulb and live Φ/ε scope.',
        play: 'Drag the 3D magnet, use the slider, or tap “Quick insert / pull out” to generate electricity.',
      },
      {
        title: '② Push in & Pull out (Lenz’s Law)',
        what: 'Inserting swings the needle one way and flashes the bulb; pulling out reverses the needle; stopping drops ε to zero.',
        play: 'Watch the scope: steeper Φ changes create taller ε peaks, showing ε = −N·ΔΦ/Δt.',
      },
      {
        title: '③ Flip N ↔ S to Reverse Current',
        what: 'With the poles flipped, the exact same insertion drives current and the needle in the opposite direction.',
        play: 'Tap “Flip N ↔ S” in the panel anytime to verify Lenz’s law for yourself.',
      },
      {
        title: '④ More Turns, Stronger EMF',
        what: 'Switching to 400 turns and a larger coil multiplies the flux linkage change, making the bulb glow much brighter.',
        play: 'Compare 100 / 200 / 400 turns and coil areas, then tap “Note the peak” to log results.',
      },
      {
        title: '⑤ AC Generator Mode',
        what: 'Spinning the magnet alternates the flux smoothly back and forth, producing a continuous AC sine wave.',
        play: 'Demo complete! Now drag the magnet, adjust frequency, or try Oscillation mode freely.',
      },
    ],
  },
};

const $ = (id) => document.getElementById(id);
const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const lang = () => (document.documentElement.lang.startsWith('zh') ? 'zh' : 'en');
const t = (key) => I18N[lang()][key] ?? key;

function fmtEmf(v) {
  const mv = v * 1000;
  if (Math.abs(mv) >= 1000) return (mv / 1000).toFixed(2) + ' V';
  return mv.toFixed(1) + ' mV';
}
function fmtFlux(wb) {
  return (wb * 1000).toFixed(3) + ' mWb';
}

const audio = createAudio('kidslab.' + ID);
let state = createState();
let lab = null;
let unlocked = false;
let history = [];
let peakWindow = 0;
let coachKey = 'tip0';
let last = performance.now();
let lastMoveAt = 0;
let movedRecently = 0;
const scope = [];

async function unlockAll() {
  if (unlocked) return;
  unlocked = true;
  await audio.unlock();
}

// ------------------------------------------------------------ panel
let panelOpen = matchMedia('(min-width: 761px)').matches;
function applyPanel() {
  $('panel').classList.toggle('is-collapsed', !panelOpen);
  $('panelBody').hidden = !panelOpen;
  $('panelArrow').textContent = panelOpen ? '▾' : '▸';
  $('panelHandle').setAttribute('aria-expanded', String(panelOpen));
}
$('panelHandle').addEventListener('click', () => { panelOpen = !panelOpen; applyPanel(); audio.click(); });
applyPanel();

$('lessonBtn').addEventListener('click', () => {
  const body = $('lessonBody');
  body.hidden = !body.hidden;
  $('lessonArrow').textContent = body.hidden ? '▸' : '▾';
  $('lessonBtn').setAttribute('aria-expanded', String(!body.hidden));
});

function setCoach(key) {
  coachKey = key;
  $('coach').textContent = t(key);
}

function patch(p) {
  const r = patchState(state, p);
  if (r.ok) state = r.state;
  return r.ok;
}


// ------------------------------------------------------------ guided demo
const DEMO_DURATIONS = [4.5, 5.8, 4.8, 5.2, 6.0];
let demoActive = false;
let demoStep = 0;
let demoElapsed = 0;
let demoSubTriggered = false;
let lastActiveAt = performance.now();

function markActive() { lastActiveAt = performance.now(); }

function renderDemoCard() {
  const card = $('demoCard');
  const btn = $('demoBtn');
  btn.setAttribute('aria-pressed', String(demoActive));
  btn.innerHTML = (demoActive ? '⏹ ' : '▶ ') + '<span>' + t(demoActive ? 'demoStop' : 'demoBtn') + '</span>';
  card.hidden = !demoActive;
  $('coach').hidden = demoActive;
  if (!demoActive) return;
  const steps = I18N[lang()].demoSteps;
  const cur = steps[demoStep];
  $('demoBadge').textContent = I18N[lang()].demoStepOf(demoStep + 1, steps.length);
  $('demoTitle').textContent = cur.title;
  $('demoWhatText').textContent = cur.what;
  $('demoPlayText').textContent = cur.play;
  $('demoCloseBtn').setAttribute('aria-label', t('demoClose'));
  $('demoPrevBtn').disabled = demoStep === 0;
  $('demoNextBtn').textContent = t(demoStep === steps.length - 1 ? 'demoDone' : 'demoNext');
  $('demoSteps').innerHTML = steps.map((_, i) =>
    '<li class="' + (i < demoStep ? 'is-done' : i === demoStep ? 'is-now' : '') + '"></li>'
  ).join('');
}

function applyDemoStep(idx) {
  demoStep = Math.max(0, Math.min(DEMO_DURATIONS.length - 1, idx));
  demoElapsed = 0;
  demoSubTriggered = false;
  markActive();
  if (demoStep === 0) {
    state = createState();
    scope.length = 0;
    peakWindow = 0;
    setCoach('tip0');
  } else if (demoStep === 1) {
    patch({ mode: 'manual', polarity: 1, turns: 200, area: 'medium' });
    state = settle({ ...state, x: 0.19, fluxLinkage: fluxLinkage({ ...state, x: 0.19 }) });
    const r = startPulse(state, 'insert');
    if (r.ok) state = r.state;
    setCoach('tipInsert');
  } else if (demoStep === 2) {
    patch({ mode: 'manual', polarity: -1, turns: 200, area: 'medium' });
    state = settle({ ...state, x: 0.19, fluxLinkage: fluxLinkage({ ...state, x: 0.19 }) });
    const r = startPulse(state, 'insert');
    if (r.ok) state = r.state;
    setCoach('tipFlip');
  } else if (demoStep === 3) {
    patch({ mode: 'manual', polarity: 1, turns: 400, area: 'large' });
    state = settle({ ...state, x: 0.19, fluxLinkage: fluxLinkage({ ...state, x: 0.19 }) });
    const r = startPulse(state, 'insert');
    if (r.ok) state = r.state;
    setCoach('tipTurns');
  } else if (demoStep === 4) {
    patch({ mode: 'generator', freq: 0.8, running: true, turns: 200, area: 'medium', polarity: 1 });
    state = settle({ ...state, fluxLinkage: fluxLinkage(state) });
    scope.length = 0;
    setCoach('tipGen');
  }
  render();
  renderHud();
  renderDemoCard();
}

function startDemo() {
  unlockAll();
  audio.click();
  demoActive = true;
  applyDemoStep(0);
  window.cool?.track?.('demo-start');
}

function stopDemo() {
  if (!demoActive) return;
  demoActive = false;
  markActive();
  renderDemoCard();
}

$('demoBtn').addEventListener('click', () => {
  if (demoActive) { audio.click(); stopDemo(); } else startDemo();
});
$('demoCloseBtn').addEventListener('click', () => { audio.click(); stopDemo(); });
$('demoPrevBtn').addEventListener('click', () => {
  if (!demoActive || demoStep === 0) return;
  audio.click();
  applyDemoStep(demoStep - 1);
});
$('demoNextBtn').addEventListener('click', () => {
  if (!demoActive) return;
  audio.click();
  if (demoStep >= DEMO_DURATIONS.length - 1) stopDemo();
  else applyDemoStep(demoStep + 1);
});

// ------------------------------------------------------------ actions
for (const b of document.querySelectorAll('[data-mode]')) {
  b.addEventListener('click', () => {
    stopDemo(); markActive(); unlockAll(); audio.click();
    patch({ mode: b.dataset.mode });
    state = settle({ ...state, fluxLinkage: fluxLinkage(state) });
    scope.length = 0;
    peakWindow = 0;
    setCoach(state.mode === 'manual' ? 'tip0' : state.mode === 'oscillate' ? 'tipOsc' : 'tipGen');
    window.cool?.track?.('mode-' + state.mode);
    render();
  });
}
for (const b of document.querySelectorAll('[data-turns]')) {
  b.addEventListener('click', () => {
    stopDemo(); markActive(); unlockAll(); audio.click();
    patch({ turns: Number(b.dataset.turns) });
    state = settle({ ...state, fluxLinkage: fluxLinkage(state) });
    setCoach('tipTurns');
    window.cool?.track?.('turns');
    render();
  });
}
for (const b of document.querySelectorAll('[data-area]')) {
  b.addEventListener('click', () => {
    stopDemo(); markActive(); unlockAll(); audio.click();
    patch({ area: b.dataset.area });
    state = settle({ ...state, fluxLinkage: fluxLinkage(state) });
    window.cool?.track?.('area');
    render();
  });
}
$('flipBtn').addEventListener('click', () => {
  stopDemo(); markActive(); unlockAll(); audio.click();
  patch({ polarity: state.polarity === 1 ? -1 : 1 });
    state = settle({ ...state, fluxLinkage: fluxLinkage(state) });
  setCoach('tipFlip');
  window.cool?.track?.('flip');
  render();
});
$('posRange').addEventListener('input', () => {
  stopDemo(); markActive(); unlockAll();
  if (state.mode !== 'manual') return;
  const now = performance.now();
  const dt = lastMoveAt ? Math.min(0.1, (now - lastMoveAt) / 1000) : 1 / 30;
  lastMoveAt = now;
  const r = moveTo(state, Number($('posRange').value) / 100, dt);
  if (r.ok) state = r.state;
  movedRecently = 0.12;
  render();
});
function pulse(kind) {
  stopDemo(); markActive(); unlockAll();
  const r = startPulse(state, kind);
  if (!r.ok) return;
  state = r.state;
  peakWindow = 0;
  audio.drop?.();
  setCoach(kind === 'insert' ? 'tipInsert' : 'tipExtract');
  window.cool?.track?.(kind === 'insert' ? 'quick-insert' : 'quick-extract');
  render();
}
$('insertBtn').addEventListener('click', () => pulse('insert'));
$('extractBtn').addEventListener('click', () => pulse('extract'));
$('freqRange').addEventListener('input', () => {
  patch({ freq: Number($('freqRange').value) });
  render();
});
$('runBtn').addEventListener('click', () => {
  unlockAll(); audio.click();
  patch({ running: !state.running });
  render();
});
$('recordBtn').addEventListener('click', () => {
  unlockAll(); audio.record();
  history.push({ mode: state.mode, turns: state.turns, peak: peakWindow });
  history = history.slice(-6);
  window.cool?.track?.('record');
  if (history.length >= 2) window.cool?.complete?.();
  renderLog();
});

$('musicBtn').addEventListener('click', async () => { await unlockAll(); audio.setMusic(!audio.musicOn); renderChrome(); });
$('soundBtn').addEventListener('click', async () => { await unlockAll(); audio.setSfx(!audio.sfxOn); renderChrome(); });
$('langBtn').addEventListener('click', () => { window.cool.preferences.setLang(lang() === 'zh' ? 'en' : 'zh'); });
$('themeBtn').addEventListener('click', () => {
  window.cool.preferences.setTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
});
document.addEventListener('pointerdown', () => { unlockAll(); }, { once: true, capture: true });

// ------------------------------------------------------------ render
function renderChrome() {
  $('musicBtn').setAttribute('aria-pressed', String(audio.musicOn));
  $('soundBtn').setAttribute('aria-pressed', String(audio.sfxOn));
  $('musicBtn').textContent = audio.musicOn ? '♫' : '♪';
  $('soundBtn').textContent = audio.sfxOn ? '🔊' : '🔇';
  $('musicBtn').setAttribute('aria-label', t(audio.musicOn ? 'musicOn' : 'musicOff'));
  $('soundBtn').setAttribute('aria-label', t(audio.sfxOn ? 'sfxOn' : 'sfxOff'));
  const dark = document.documentElement.dataset.theme === 'dark';
  $('themeBtn').textContent = dark ? '🌙' : '☀️';
  $('themeBtn').setAttribute('aria-label', t(dark ? 'themeLight' : 'themeDark'));
  $('langBtn').textContent = lang() === 'zh' ? 'EN' : '中';
}

function renderLog() {
  const list = $('logList');
  if (!history.length) {
    list.innerHTML = '<li>' + t('logEmpty') + '</li>';
    return;
  }
  const names = t('modeNames');
  list.innerHTML = history.slice().reverse().map((e) => '<li>' + I18N[lang()].logLine({ ...e, mode: names[e.mode] }) + '</li>').join('');
}

function render() {
  for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === state.mode));
  for (const b of document.querySelectorAll('[data-turns]')) b.setAttribute('aria-pressed', String(Number(b.dataset.turns) === state.turns));
  for (const b of document.querySelectorAll('[data-area]')) b.setAttribute('aria-pressed', String(b.dataset.area === state.area));
  const manual = state.mode === 'manual';
  $('pulseRow').hidden = !manual;
  $('posGroup').hidden = !manual;
  $('motionGroup').hidden = manual;
  $('posRange').value = String(Math.round(state.x * 1000) / 10);
  const cm = state.x * 100;
  $('posVal').textContent = (cm > 0 ? '+' : cm < 0 ? '−' : '') + Math.abs(cm).toFixed(1) + ' cm';
  $('freqRange').value = String(state.freq);
  $('freqVal').textContent = state.freq.toFixed(1) + ' Hz';
  $('runBtn').textContent = t(state.running ? 'btnPause' : 'btnResume');
  $('poleVal').textContent = t(state.polarity === 1 ? 'poleLeft' : 'poleRight');
  $('turnsVal').textContent = String(state.turns);
  const r = areaById(state.area).radius;
  $('areaVal').textContent = (Math.PI * r * r * 1e4).toFixed(0) + ' cm²';
  $('coach').textContent = t(coachKey);
  renderLog();
  renderChrome();
  renderDemoCard();
}

// ------------------------------------------------------------ HUD + scope
function renderHud() {
  $('fluxVal').textContent = fmtFlux(state.fluxLinkage / state.turns);
  $('emfVal').textContent = fmtEmf(state.emf);
  const dir = currentDirection(state.current);
  $('dirVal').textContent = t(dir === 0 ? 'dirNone' : dir > 0 ? 'dirPos' : 'dirNeg');
}

function drawScope() {
  const cv = $('scope');
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = cv.clientWidth || 200; const h = cv.clientHeight || 74;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  }
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const ink = cssVar('--ink-soft') || '#888';
  ctx.strokeStyle = ink;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, h * 0.27); ctx.lineTo(w, h * 0.27); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, h * 0.74); ctx.lineTo(w, h * 0.74); ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.font = '700 12px ui-rounded, sans-serif';
  ctx.fillStyle = ink;
  ctx.fillText('Φ', 3, 12);
  ctx.fillText('ε', 3, h * 0.5 + 12);
  if (scope.length < 2) return;
  let maxF = 1e-9; let maxE = 1e-6;
  for (const s of scope) { maxF = Math.max(maxF, Math.abs(s.f)); maxE = Math.max(maxE, Math.abs(s.e)); }
  const plot = (key, mid, amp, color, max) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    scope.forEach((s, i) => {
      const x = (i / (SCOPE_LEN - 1)) * (w - 18) + 16;
      const y = mid - (s[key] / max) * amp;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
  };
  plot('f', h * 0.27, h * 0.22, cssVar('--accent-2') || '#2f6fb8', maxF);
  plot('e', h * 0.74, h * 0.22, cssVar('--accent') || '#ff5d8f', maxE);
}
const SCOPE_LEN = 240;

// ------------------------------------------------------------ boot
try {
  lab = createInductionScene({
    canvas: $('scene'),
    cssVar,
    onFirstInteract: () => { markActive(); unlockAll(); },
    onMagnetDrag: (x) => {
      stopDemo(); markActive();
      const now = performance.now();
      const dt = lastMoveAt ? Math.min(0.1, (now - lastMoveAt) / 1000) : 1 / 60;
      lastMoveAt = now;
      const r = moveTo(state, x, dt);
      if (r.ok) state = r.state;
      movedRecently = 0.12;
    },
    onDragEnd: () => { movedRecently = 0.05; },
  });
} catch (err) {
  console.warn(err);
  lab = null;
}
window.__induction = {
  state: () => ({ ...state }),
  stats: () => lab?.stats?.() ?? null,
  magnetScreen: () => lab?.magnetScreen?.() ?? null,
  demo: () => ({ active: demoActive, step: demoStep }),
};
if (!lab) {
  $('nogl').hidden = false;
  $('scene').hidden = true;
}

let hudTick = 0;
let scopeAcc = 0;
let completed = false;
let lastRenderAt = 0;
let pointerDown = false;
$('scene').addEventListener('pointerdown', () => { pointerDown = true; markActive(); });
window.addEventListener('pointerup', () => { pointerDown = false; markActive(); });
$('scene').addEventListener('wheel', () => { markActive(); }, { passive: true });

function tick(now) {
  if (document.hidden) {
    last = now;
    requestAnimationFrame(tick);
    return;
  }
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  if (demoActive) {
    demoElapsed += dt;
    if (demoStep === 1 && !demoSubTriggered && demoElapsed >= 2.6) {
      demoSubTriggered = true;
      const r = startPulse(state, 'extract');
      if (r.ok) { state = r.state; setCoach('tipExtract'); }
    }
    if (demoStep < DEMO_DURATIONS.length - 1 && demoElapsed >= DEMO_DURATIONS[demoStep]) {
      applyDemoStep(demoStep + 1);
    }
  }
  if (state.mode === 'manual') {
    if (state.pulse) {
      const r = step(state, dt);
      if (r.ok) {
        state = r.state;
        for (const ev of r.events) {
          if (ev.type === 'pulse-end') {
            if (!completed) { completed = true; window.cool?.complete?.(); }
          }
        }
      }
    } else if (movedRecently > 0) {
      movedRecently -= dt;
      if (movedRecently <= 0) state = settle(state);
    } else if (state.emf !== 0) {
      // 指针平滑回零
      state = { ...state, emf: state.emf * Math.exp(-dt * 6), current: state.current * Math.exp(-dt * 6) };
      if (Math.abs(state.emf) < 1e-6) state = settle(state);
    }
  } else {
    const r = step(state, dt);
    if (r.ok) state = r.state;
  }
  peakWindow = Math.max(peakWindow * Math.exp(-dt * 0.5), Math.abs(state.emf));
  scopeAcc += dt;
  if (scopeAcc >= 1 / 40) {
    scopeAcc = 0;
    scope.push({ f: state.fluxLinkage / state.turns, e: state.emf });
    if (scope.length > SCOPE_LEN) scope.shift();
  }
  const busy = demoActive || pointerDown || state.mode !== 'manual' || Boolean(state.pulse)
    || movedRecently > 0 || Math.abs(state.emf) > 1e-5 || (now - lastActiveAt) < 1200;
  if (busy || (now - lastRenderAt) >= 110) {
    lastRenderAt = now;
    lab?.update(state, dt);
    lab?.render();
  }
  hudTick += dt;
  if (hudTick > 0.06) {
    hudTick = 0;
    renderHud();
    drawScope();
    if (state.mode === 'manual') $('posRange').value = String(Math.round(state.x * 1000) / 10);
    const cm = state.x * 100;
    if (state.mode === 'manual') $('posVal').textContent = (cm > 0 ? '+' : cm < 0 ? '−' : '') + Math.abs(cm).toFixed(1) + ' cm';
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

window.cool.bindI18n(I18N, {
  onChange({ kind }) {
    if (kind === 'theme') lab?.applyTheme();
    render();
    renderHud();
  },
});
window.cool?.stage?.('observe');
render();
renderHud();
