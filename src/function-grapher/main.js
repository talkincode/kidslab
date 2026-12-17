import { createAudio } from './audio.js';
import {
  FAMILIES,
  VIEW,
  addRecord,
  compareSnapshot,
  defaultParams,
  degenerate,
  equation,
  evaluate,
  familyCount,
  features,
  fmt,
  fmtPi,
  isFamily,
  keyPoints,
  makeRecord,
  normalizeParams,
  restoreRecords,
  sampleCurve,
  slope,
  snapParam,
  takeSnapshot,
} from './model.mjs';
import { createGrapherScene } from './scene.js';

const ID = 'function-grapher';
const SYMBOL = { k: 'k', b: 'b', a: 'a', h: 'h', A: 'A', w: 'ω', phi: 'φ' };

const I18N = {
  zh: {
    doc: '📈 函数变形记 · KidsLab',
    back: '返回平台',
    title: '函数变形记',
    nogl: '浏览器暂时跑不了 3D 观测台，换一个新一点的浏览器再来玩吧。',
    hudX: '探针 x',
    hudY: '高度 y',
    hudSlope: '坡度',
    tip0: '拧一拧旋钮，看发光轨道往哪儿变',
    famLinear: '滑梯直线',
    famQuadratic: '喷泉抛物线',
    famSine: '海浪正弦',
    famShort: { linear: '滑梯', quadratic: '喷泉', sine: '海浪' },
    btnGhost: '锁定对照轨',
    btnGhostOff: '收起对照轨',
    btnGlide: '探针滑行',
    btnGlideStop: '停住探针',
    btnRecord: '记下这组',
    btnClear: '清空',
    panelTitle: '观测台',
    formExpanded: '看展开式',
    formVertex: '看顶点式',
    labProbe: '探针位置 x',
    labKeys: '轨道上的发光浮标',
    logTitle: '观测记录本',
    colEq: '轨道',
    colFeature: '我看到的特征',
    logEmpty: '还没有记录。调好一组旋钮，按「记下这组」，再改一个旋钮记一行比一比。',
    lessonTitle: '观测小问题',
    viewFront: '正面',
    viewOblique: '斜视',
    viewTop: '俯瞰',
    footTip: '拖动转视角 · 滚轮缩放 · 拖住发光滚珠沿轨道走',
    musicOn: '关闭背景音乐',
    musicOff: '打开背景音乐',
    sfxOn: '关闭音效',
    sfxOff: '打开音效',
    theme: '切换主题',
    probeLabel: '探针位置',
    param: {
      linear: { k: '倾斜旋钮', b: '起点高度' },
      quadratic: { a: '形状旋钮', h: '左右旋钮', k: '上下旋钮' },
      sine: { A: '浪高旋钮', w: '疏密旋钮', phi: '起跑旋钮' },
    },
    intro_linear: '滑梯直线：拧 k 和 b，看滑梯怎么变',
    intro_quadratic: '喷泉抛物线：拧 a、h、k，盯住金色菱形',
    intro_sine: '海浪正弦：拧 A、ω、φ，看浪怎么呼吸',
    tuned: '好！点「锁定对照轨」，留一条幽灵轨做对照',
    ghostOn: '幽灵轨锁好了。只拧一个旋钮，看新轨道往哪跑',
    ghostOff: '幽灵轨收起来了',
    glideOn: '滚珠出发！留意它经过发光浮标时的叮声',
    glideOff: '滚珠停住了。拖住它，自己沿轨道走走',
    grab: '抓住滚珠了，左右拖着走',
    hit_zero: '叮！滚珠碰到 x 轴了，看看这时 y 读数',
    hit_vertex: '叮！滚珠到了顶点浮标，这时坡度读数是多少？',
    hit_crest: '叮！滚珠到了浪尖或浪谷，这时坡度读数是多少？',
    hit_yint: '叮！滚珠穿过 y 轴，看看 x 读数',
    recorded: '记下来了！再只改一个旋钮记一行，比一比',
    duplicate: '这一组已经记过啦，换个旋钮值再记',
    cleared: '记录本清空了',
    done: (fam) => '🎉 记录本里有 3 组' + fam + '了！打开「观测小问题」比一比',
    nudge: '试试只拖第一个旋钮，从正数一路拖到负数',
    deg_linear: 'k = 0 时滑梯变平：这是常函数 y = b，不算一次函数。',
    deg_quadratic: 'a = 0 时不再是二次函数：轨道退化成一条水平直线 y = k。',
    deg_sine: 'A = 0 时轨道贴在 x 轴上（y = 0），没有起伏，也就没有最小正周期。',
    keyYint: 'y 轴交点',
    keyZero: '零点（碰 x 轴）',
    keyNoZero: '窗口里没碰到 x 轴',
    keyAllZero: '整条轨道都躺在 x 轴上',
    keyVertexMax: '顶点 · 最高点',
    keyVertexMin: '顶点 · 最低点',
    keyCrest: '浪尖',
    keyTrough: '浪谷',
    keyPeriod: '一个完整的浪长',
    keyCount: (n) => n + ' 个',
    ghostSame: '和幽灵轨完全重合，拧个旋钮试试',
    ghostVs: '和幽灵轨比：',
    ghostVertex: (dx, dy) => '顶点 ' + (dx ? (dx > 0 ? '右移 ' : '左移 ') + fmt(Math.abs(dx)) : '左右没动') + '，' + (dy ? (dy > 0 ? '上移 ' : '下移 ') + fmt(Math.abs(dy)) : '上下没动'),
    ghostYint: (d) => 'y 轴交点 ' + (d ? (d > 0 ? '上移 ' : '下移 ') + fmt(Math.abs(d)) : '没动'),
    ghostAmp: (d) => '浪高 ' + (d ? (d > 0 ? '+' : '−') + fmt(Math.abs(d)) : '没变'),
    ghostPeriod: (d) => '浪长 ' + (d ? (d > 0 ? '+' : '−') + fmt(Math.abs(d)) : '没变'),
    ghostGap: (g) => '两条轨道最远相差 ' + fmt(g),
    feat_up: '↗ 往右上坡',
    feat_down: '↘ 往右下坡',
    feat_flat: '→ 平的',
    feat_steep: (v) => '陡度 ' + v,
    feat_cross: (y) => '过 (0, ' + y + ')',
    feat_open_up: '开口朝上',
    feat_open_down: '开口朝下',
    feat_open_none: '没有开口',
    feat_vertex: (x, y) => '顶点 (' + x + ', ' + y + ')',
    feat_yint: (y) => 'y 轴交点 ' + y,
    feat_amp: (v) => '浪高 ' + v,
    feat_period: (v) => '浪长 ≈ ' + v,
    feat_flip: '上下翻转',
    q_linear: [
      '找两行只有 k 不同的记录：k 是负数时，滑梯朝哪边往下？',
      'k 离 0 越远，滑梯变陡还是变缓？',
      '只改 b 时，轨道和 y 轴的交点跟着谁走？',
    ],
    q_quadratic: [
      'a 是正数和负数的两行，喷泉开口分别朝哪儿？',
      'a 离 0 越远，抛物线变宽还是变窄？（用幽灵轨叠着比）',
      '只改 h、只改 k，金色顶点分别往哪儿移？切到展开式，看看 b、c 怎么跟着变。',
    ],
    q_sine: [
      'A 变成负数时，浪尖和浪谷怎么了？',
      'ω 变大时，一个完整的浪变长还是变短？',
      '只改 φ 时，浪的形状变了吗，还是整体挪了位置？',
    ],
  },
  en: {
    doc: '📈 Function Shapeshifter · KidsLab',
    back: 'Back',
    title: 'Function Shapeshifter',
    nogl: 'This browser cannot run the 3D observatory yet. Try a newer browser.',
    hudX: 'Probe x',
    hudY: 'Height y',
    hudSlope: 'Slope',
    tip0: 'Turn a knob and watch where the glowing track goes',
    famLinear: 'Slide line',
    famQuadratic: 'Fountain arc',
    famSine: 'Sea wave',
    famShort: { linear: 'slide', quadratic: 'fountain', sine: 'wave' },
    btnGhost: 'Lock a ghost',
    btnGhostOff: 'Hide ghost',
    btnGlide: 'Glide probe',
    btnGlideStop: 'Stop probe',
    btnRecord: 'Jot it down',
    btnClear: 'Clear',
    panelTitle: 'Observatory',
    formExpanded: 'Expanded form',
    formVertex: 'Vertex form',
    labProbe: 'Probe position x',
    labKeys: 'Glowing buoys on the track',
    logTitle: 'Observation notebook',
    colEq: 'Track',
    colFeature: 'What I noticed',
    logEmpty: 'No notes yet. Set the knobs, tap “Jot it down”, then change one knob and jot again to compare.',
    lessonTitle: 'Things to look for',
    viewFront: 'Front',
    viewOblique: 'Angled',
    viewTop: 'Bird’s eye',
    footTip: 'Drag to orbit · scroll to zoom · grab the glowing bead and slide it',
    musicOn: 'Turn music off',
    musicOff: 'Turn music on',
    sfxOn: 'Turn sound effects off',
    sfxOff: 'Turn sound effects on',
    theme: 'Toggle theme',
    probeLabel: 'Probe position',
    param: {
      linear: { k: 'Tilt knob', b: 'Start height' },
      quadratic: { a: 'Shape knob', h: 'Left–right knob', k: 'Up–down knob' },
      sine: { A: 'Wave height', w: 'Squeeze knob', phi: 'Start-line knob' },
    },
    intro_linear: 'Slide line: turn k and b and watch the slide change',
    intro_quadratic: 'Fountain arc: turn a, h, k and keep an eye on the gold diamond',
    intro_sine: 'Sea wave: turn A, ω, φ and watch the wave breathe',
    tuned: 'Nice! Tap “Lock a ghost” to keep a copy for comparing',
    ghostOn: 'Ghost locked. Turn just one knob and see where the new track goes',
    ghostOff: 'Ghost track hidden',
    glideOn: 'The bead is off! Listen for a ding at each glowing buoy',
    glideOff: 'Bead stopped. Grab it and walk it along the track yourself',
    grab: 'Got the bead — drag it left and right',
    hit_zero: 'Ding! The bead touched the x-axis — check the y reading',
    hit_vertex: 'Ding! The bead reached the vertex buoy — what does the slope read?',
    hit_crest: 'Ding! The bead reached a crest or trough — what does the slope read?',
    hit_yint: 'Ding! The bead crossed the y-axis — check the x reading',
    recorded: 'Saved! Change just one knob and jot another line to compare',
    duplicate: 'That one is already in the notebook — change a knob first',
    cleared: 'Notebook cleared',
    done: (fam) => '🎉 Three ' + fam + ' notes! Open “Things to look for” and compare',
    nudge: 'Try dragging only the first knob, from positive all the way to negative',
    deg_linear: 'With k = 0 the slide goes flat: y = b is a constant function, not a linear (first-degree) one.',
    deg_quadratic: 'With a = 0 it is no longer quadratic: the track collapses into the flat line y = k.',
    deg_sine: 'With A = 0 the track lies on the x-axis (y = 0): no waves, so no smallest period.',
    keyYint: 'y-intercept',
    keyZero: 'Zero (touches x-axis)',
    keyNoZero: 'Never touches the x-axis here',
    keyAllZero: 'The whole track lies on the x-axis',
    keyVertexMax: 'Vertex · highest point',
    keyVertexMin: 'Vertex · lowest point',
    keyCrest: 'Crests',
    keyTrough: 'Troughs',
    keyPeriod: 'One full wave length',
    keyCount: (n) => String(n),
    ghostSame: 'Exactly on the ghost — turn a knob',
    ghostVs: 'Compared with the ghost: ',
    ghostVertex: (dx, dy) => 'vertex ' + (dx ? (dx > 0 ? 'right ' : 'left ') + fmt(Math.abs(dx)) : 'same x') + ', ' + (dy ? (dy > 0 ? 'up ' : 'down ') + fmt(Math.abs(dy)) : 'same y'),
    ghostYint: (d) => 'y-intercept ' + (d ? (d > 0 ? 'up ' : 'down ') + fmt(Math.abs(d)) : 'unchanged'),
    ghostAmp: (d) => 'wave height ' + (d ? (d > 0 ? '+' : '−') + fmt(Math.abs(d)) : 'unchanged'),
    ghostPeriod: (d) => 'wave length ' + (d ? (d > 0 ? '+' : '−') + fmt(Math.abs(d)) : 'unchanged'),
    ghostGap: (g) => 'biggest gap between tracks ' + fmt(g),
    feat_up: '↗ uphill to the right',
    feat_down: '↘ downhill to the right',
    feat_flat: '→ flat',
    feat_steep: (v) => 'steepness ' + v,
    feat_cross: (y) => 'through (0, ' + y + ')',
    feat_open_up: 'opens up',
    feat_open_down: 'opens down',
    feat_open_none: 'no opening',
    feat_vertex: (x, y) => 'vertex (' + x + ', ' + y + ')',
    feat_yint: (y) => 'y-intercept ' + y,
    feat_amp: (v) => 'height ' + v,
    feat_period: (v) => 'length ≈ ' + v,
    feat_flip: 'flipped',
    q_linear: [
      'Find two notes that differ only in k: when k is negative, which way does the slide go down?',
      'As k moves away from 0, does the slide get steeper or gentler?',
      'When you change only b, what follows it on the y-axis?',
    ],
    q_quadratic: [
      'Compare a note with positive a and one with negative a: which way does each fountain open?',
      'As a moves away from 0, does the arc get wider or narrower? (Stack it on a ghost.)',
      'Change only h, then only k: where does the gold vertex move? Switch to expanded form and watch b and c.',
    ],
    q_sine: [
      'What happens to crests and troughs when A turns negative?',
      'As ω grows, does one full wave get longer or shorter?',
      'When you change only φ, does the wave change shape or just slide over?',
    ],
  },
};

let t = (key, ...args) => {
  const v = I18N.zh[key];
  return typeof v === 'function' ? v(...args) : v ?? key;
};
const $ = (id) => document.getElementById(id);
const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const audio = createAudio('kidslab.' + ID);
const store = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem('kidslab.' + ID + '.' + key)) ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem('kidslab.' + ID + '.' + key, JSON.stringify(value)); } catch { /* private mode */ }
  },
};

function loadParams() {
  const saved = store.get('params', {});
  const out = {};
  for (const fam of Object.keys(FAMILIES)) {
    const norm = normalizeParams(fam, saved && typeof saved === 'object' ? saved[fam] : undefined);
    out[fam] = norm.ok ? norm.params : defaultParams(fam);
  }
  return out;
}

const savedFamily = store.get('family', 'linear');
const state = {
  family: isFamily(savedFamily) ? savedFamily : 'linear',
  params: loadParams(),
  expanded: false,
  probeX: 1,
  gliding: false,
  glideDir: 1,
};
let shown = { ...state.params[state.family] };
const ghosts = { linear: null, quadratic: null, sine: null };
let records = restoreRecords(store.get('records', []));
let coachKey = 'tip0';
let coachArgs = [];
let scene3d = null;
let unlocked = false;
let tunedOnce = false;
let hintedLandmark = false;
let completed = false;
let lessonOpen = false;
let lastInteract = performance.now();
let nudged = false;
let curveDirty = true;

const panel = $('panel');
const panelBody = $('panelBody');
const panelHandle = $('panelHandle');
const desktop = matchMedia('(min-width: 761px)');
let panelOpen = desktop.matches;

const current = () => state.params[state.family];

function setCoach(key, ...args) {
  coachKey = key;
  coachArgs = args;
  $('coach').textContent = t(key, ...args);
}

// ------------------------------------------------------------ panel & layout
function applyPanel() {
  panel.classList.toggle('is-collapsed', !panelOpen);
  panelBody.hidden = !panelOpen;
  $('panelArrow').textContent = panelOpen ? '▾' : '▸';
  panelHandle.setAttribute('aria-expanded', String(panelOpen));
  updateInset();
}
let mobileShift = 0;
function updateInset() {
  if (!scene3d) return;
  if (desktop.matches) {
    scene3d.setInset(panelOpen ? (panel.offsetWidth + 24) / 2 : 0, 0);
    return;
  }
  if (!panelOpen) {
    const top = $('coach').getBoundingClientRect().bottom;
    const bottom = panel.getBoundingClientRect().top;
    mobileShift = Math.round(innerHeight / 2 - (top + bottom) / 2);
  }
  scene3d.setInset(0, mobileShift);
}
panelHandle.addEventListener('click', () => {
  panelOpen = !panelOpen;
  audio.click();
  applyPanel();
});
desktop.addEventListener?.('change', () => updateInset());

// ------------------------------------------------------------ readouts
const fmtParam = (key, v) => (key === 'phi' ? fmtPi(v) : fmt(v));

// sliders whose spec has a unit (φ in π/12 steps) run on whole numbers so the browser never sees a float step
const toInput = (spec, v) => (spec.unit ? Math.round(v / spec.unit) : v);
const fromInput = (spec, raw) => (spec.unit ? Number(raw) * spec.unit : Number(raw));
const inputRange = (spec) => (spec.unit
  ? { min: Math.round(spec.min / spec.unit), max: Math.round(spec.max / spec.unit), step: 1 }
  : { min: spec.min, max: spec.max, step: spec.step });

function paramSpec(key) {
  return FAMILIES[state.family].params.find((p) => p.key === key);
}

function renderSliders() {
  const names = t('param')[state.family];
  const ghost = ghosts[state.family];
  $('sliders').innerHTML = FAMILIES[state.family].params.map((spec) => {
    const v = current()[spec.key];
    const rng = inputRange(spec);
    const ghostMark = ghost && Math.abs(ghost.params[spec.key] - v) > 1e-9
      ? '<span class="param__ghost">👻 ' + esc(fmtParam(spec.key, ghost.params[spec.key])) + '</span>' : '';
    return '<div class="param">'
      + '<p class="param__label"><span class="param__name"><i>' + SYMBOL[spec.key] + '</i>' + esc(names[spec.key]) + '</span>'
      + '<span><b class="param__val" id="val-' + spec.key + '">' + esc(fmtParam(spec.key, v)) + '</b>' + ghostMark + '</span></p>'
      + '<input type="range" id="param-' + spec.key + '" data-key="' + spec.key + '" min="' + rng.min + '" max="' + rng.max + '" step="' + rng.step + '" value="' + toInput(spec, v) + '" aria-label="' + esc(SYMBOL[spec.key] + ' · ' + names[spec.key]) + '" />'
      + '</div>';
  }).join('');
}

function updateSliderValues() {
  for (const spec of FAMILIES[state.family].params) {
    const el = $('val-' + spec.key);
    if (el) el.textContent = fmtParam(spec.key, current()[spec.key]);
  }
}

function pointText(p) {
  return '(' + fmt(p.x) + ', ' + fmt(p.y) + ')';
}

function renderKeys() {
  const fam = state.family;
  const p = current();
  const kp = keyPoints(fam, p);
  const rows = [];
  const row = (cls, label, value) => rows.push('<li><span class="dot dot--' + cls + '"></span>' + esc(label) + '<b>' + esc(value) + '</b></li>');
  if (kp.vertex) row('vertex', t(kp.vertex.kind === 'max' ? 'keyVertexMax' : 'keyVertexMin'), pointText(kp.vertex));
  if (kp.yIntercept) row('yint', t('keyYint'), pointText(kp.yIntercept));
  if (kp.allZero) row('zero', t('keyAllZero'), 'y = 0');
  else if (!kp.zeros.length) row('none', t('keyNoZero'), '—');
  else if (fam === 'sine') row('zero', t('keyZero'), t('keyCount', kp.zeros.length));
  else row('zero', t('keyZero'), kp.zeros.map((z) => 'x = ' + fmt(z.x)).join(' , '));
  if (fam === 'sine' && !degenerate(fam, p)) {
    row('vertex', t('keyCrest') + ' / ' + t('keyTrough'), kp.crests.length + ' / ' + kp.troughs.length);
    row('none', t('keyPeriod'), '≈ ' + fmt(features(fam, p).period));
  }
  $('keyList').innerHTML = rows.join('');
  const deg = degenerate(fam, p);
  $('note').hidden = !deg;
  if (deg) $('note').textContent = t('deg_' + fam);
}

function renderGhostInfo() {
  const ghost = ghosts[state.family];
  const box = $('ghostInfo');
  box.hidden = !ghost;
  if (!ghost) return;
  const cmp = compareSnapshot(ghost, state.family, current());
  if (!cmp.ok) { box.hidden = true; return; }
  if (cmp.same) { box.textContent = '👻 ' + t('ghostSame'); return; }
  const parts = cmp.changed.map((c) => SYMBOL[c.key] + ' ' + fmtParam(c.key, c.from) + ' → ' + fmtParam(c.key, c.to));
  const s = cmp.shifts;
  if (s.vertex) parts.push(t('ghostVertex', s.vertex.dx, s.vertex.dy));
  if (s.yIntercept !== undefined) parts.push(t('ghostYint', s.yIntercept));
  if (s.amplitude !== undefined) parts.push(t('ghostAmp', s.amplitude));
  if (s.period !== undefined) parts.push(t('ghostPeriod', s.period));
  parts.push(t('ghostGap', cmp.maxGap));
  box.textContent = '👻 ' + t('ghostVs') + parts.join('；');
}

function featureText(r) {
  const f = r.features;
  if (r.family === 'linear') return [t('feat_' + f.trend), t('feat_steep', fmt(f.steepness)), t('feat_cross', fmt(f.yIntercept))].join(' · ');
  if (r.family === 'quadratic') {
    const bits = [t('feat_open_' + f.opening)];
    if (f.vertex) bits.push(t('feat_vertex', fmt(f.vertex.x), fmt(f.vertex.y)));
    bits.push(t('feat_yint', fmt(f.yIntercept)));
    return bits.join(' · ');
  }
  const bits = [t('feat_amp', fmt(f.amplitude))];
  if (!f.degenerate) bits.push(t('feat_period', fmt(f.period)));
  if (f.flipped) bits.push(t('feat_flip'));
  return bits.join(' · ');
}

function renderLog() {
  $('logEmpty').hidden = records.length > 0;
  $('logTable').hidden = records.length === 0;
  $('clearBtn').hidden = records.length === 0;
  $('logBody').innerHTML = records.slice().reverse().map((r) => '<tr data-family="' + r.family + '">'
    + '<td>' + FAMILIES[r.family].icon + ' ' + esc(equation(r.family, r.params)) + '</td>'
    + '<td>' + esc(featureText(r)) + '</td></tr>').join('');
}

function renderLesson() {
  const qs = t('q_' + state.family);
  ['lesson1', 'lesson2', 'lesson3'].forEach((id, i) => { $(id).textContent = '🔎 ' + qs[i]; });
  $('lessonWrap').hidden = familyCount(records, state.family) < 2;
  $('lessonBody').hidden = !lessonOpen;
  $('lessonArrow').textContent = lessonOpen ? '▾' : '▸';
  $('lessonBtn').setAttribute('aria-expanded', String(lessonOpen));
}

function renderEquation() {
  $('eqText').textContent = equation(state.family, current(), { expanded: state.family === 'quadratic' && state.expanded });
  $('formBtn').hidden = state.family !== 'quadratic';
  $('formBtn').setAttribute('aria-pressed', String(state.expanded));
  $('formText').textContent = t(state.expanded ? 'formVertex' : 'formExpanded');
}

function renderHud() {
  const fam = state.family;
  const p = current();
  const x = state.probeX;
  const y = evaluate(fam, p, x);
  const m = slope(fam, p, x);
  $('xVal').textContent = fmt(x);
  $('yVal').textContent = fmt(y);
  $('slopeVal').textContent = fmt(m);
  const deg = Math.atan(m) * 180 / Math.PI;
  $('slopeIcon').textContent = '→';
  $('slopeIcon').style.transform = 'rotate(' + (-deg).toFixed(1) + 'deg)';
  $('probeOut').textContent = fmt(x);
  $('probeRange').value = String(x);
}

function renderControls() {
  for (const b of document.querySelectorAll('[data-family]')) {
    if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', String(b.dataset.family === state.family));
  }
  const ghostOn = Boolean(ghosts[state.family]);
  $('ghostBtn').setAttribute('aria-pressed', String(ghostOn));
  $('ghostText').textContent = t(ghostOn ? 'btnGhostOff' : 'btnGhost');
  $('glideBtn').setAttribute('aria-pressed', String(state.gliding));
  $('glideText').textContent = t(state.gliding ? 'btnGlideStop' : 'btnGlide');
}

function renderAll() {
  renderSliders();
  renderEquation();
  renderKeys();
  renderGhostInfo();
  renderControls();
  renderHud();
  renderLog();
  renderLesson();
}

function renderChrome() {
  document.title = t('doc');
  $('langBtn').textContent = document.documentElement.lang.startsWith('zh') ? 'EN' : '中';
  $('themeBtn').textContent = document.documentElement.dataset.theme === 'light' ? '🌙' : '☀️';
  $('themeBtn').setAttribute('aria-label', t('theme'));
  $('musicBtn').textContent = audio.musicOn ? '♫' : '♪';
  $('musicBtn').setAttribute('aria-pressed', String(audio.musicOn));
  $('musicBtn').setAttribute('aria-label', t(audio.musicOn ? 'musicOn' : 'musicOff'));
  $('soundBtn').textContent = audio.sfxOn ? '🔊' : '🔇';
  $('soundBtn').setAttribute('aria-pressed', String(audio.sfxOn));
  $('soundBtn').setAttribute('aria-label', t(audio.sfxOn ? 'sfxOn' : 'sfxOff'));
  $('probeRange').setAttribute('aria-label', t('probeLabel'));
  for (const b of document.querySelectorAll('[data-view]')) b.setAttribute('aria-label', b.textContent.trim());
  $('coach').textContent = t(coachKey, ...coachArgs);
  renderAll();
  requestAnimationFrame(updateInset);
}

// ------------------------------------------------------------ 3D sync
function landmarks() {
  const kp = keyPoints(state.family, current());
  const list = [];
  if (kp.vertex) list.push({ kind: 'vertex', x: kp.vertex.x });
  for (const c of [...kp.crests, ...kp.troughs]) list.push({ kind: 'crest', mark: 'vertex', x: c.x });
  if (!kp.allZero) for (const z of kp.zeros) list.push({ kind: 'zero', x: z.x });
  if (kp.yIntercept) list.push({ kind: 'yint', x: 0 });
  return list;
}

function pushScene() {
  if (!scene3d) return;
  const fam = state.family;
  scene3d.setCurve(sampleCurve(fam, shown, { n: fam === 'sine' ? 300 : 200 }));
  const kp = keyPoints(fam, shown);
  scene3d.setMarkers({
    vertex: kp.vertex ? [kp.vertex, ...kp.crests, ...kp.troughs] : [...kp.crests, ...kp.troughs],
    zeros: kp.allZero ? [] : kp.zeros,
    yint: kp.yIntercept ? [kp.yIntercept] : [],
  });
  pushProbe();
}

function pushProbe() {
  if (!scene3d) return;
  const y = evaluate(state.family, shown, state.probeX);
  scene3d.setProbe({
    x: state.probeX,
    y,
    slope: slope(state.family, shown, state.probeX),
    visible: y >= VIEW.yMin && y <= VIEW.yMax,
  });
}

function pushGhost() {
  const g = ghosts[state.family];
  scene3d?.setGhost(g ? sampleCurve(g.family, g.params, { n: g.family === 'sine' ? 300 : 200 }) : null);
}

// ------------------------------------------------------------ probe motion & landmark dings
let lastDing = 0;
function moveProbe(nx, { snap = false } = {}) {
  let x = Math.min(VIEW.xMax, Math.max(VIEW.xMin, nx));
  const marks = landmarks();
  if (snap) {
    let near = null;
    for (const m of marks) if (!near || Math.abs(m.x - x) < Math.abs(near.x - x)) near = m;
    if (near && Math.abs(near.x - x) < 0.2) x = near.x;
  }
  const from = state.probeX;
  state.probeX = Math.round(x * 1000) / 1000;
  const now = performance.now();
  for (const m of marks) {
    const crossed = (from - m.x) * (state.probeX - m.x) < 0 || (Math.abs(state.probeX - m.x) < 1e-6 && Math.abs(from - m.x) > 1e-6);
    if (!crossed) continue;
    scene3d?.pulseMarker(m.mark || m.kind, m.x);
    if (now - lastDing > 160) {
      lastDing = now;
      audio.landmark(m.kind === 'crest' ? 'vertex' : m.kind);
    }
    if (!hintedLandmark || !state.gliding) {
      hintedLandmark = true;
      setCoach('hit_' + m.kind);
    }
    break;
  }
  pushProbe();
  renderHud();
}

// ------------------------------------------------------------ actions
async function unlockAll() {
  if (unlocked) return;
  unlocked = true;
  window.cool?.stage?.('observe');
  await audio.unlock();
}
const touch = () => { lastInteract = performance.now(); unlockAll(); };

function persist() {
  store.set('params', state.params);
  store.set('family', state.family);
}

function setFamily(fam) {
  if (!isFamily(fam) || fam === state.family) return;
  state.family = fam;
  shown = { ...current() };
  persist();
  audio.family();
  setCoach('intro_' + fam);
  pushGhost();
  pushScene();
  renderAll();
  window.cool?.track?.('switch-family', { family: fam });
}

function tune(key, raw) {
  const v = snapParam(state.family, key, raw);
  if (v === null) { audio.nope(); return; }
  current()[key] = v;
  curveDirty = true;
  const spec = paramSpec(key);
  audio.tune((v - spec.min) / (spec.max - spec.min));
  updateSliderValues();
  renderEquation();
  renderKeys();
  renderGhostInfo();
  renderHud();
  if (!tunedOnce) {
    tunedOnce = true;
    if (!ghosts[state.family]) setCoach('tuned');
  }
}

function toggleGhost() {
  const fam = state.family;
  if (ghosts[fam]) {
    ghosts[fam] = null;
    audio.ghost(false);
    setCoach('ghostOff');
  } else {
    ghosts[fam] = takeSnapshot(fam, current());
    audio.ghost(true);
    setCoach('ghostOn');
    window.cool?.track?.('lock-ghost', { family: fam });
  }
  pushGhost();
  renderSliders();
  renderGhostInfo();
  renderControls();
}

function setGlide(on) {
  state.gliding = Boolean(on);
  audio.glide(state.gliding);
  setCoach(state.gliding ? 'glideOn' : 'glideOff');
  renderControls();
  if (state.gliding) window.cool?.track?.('probe-glide', { family: state.family });
}

function record() {
  const rec = makeRecord(state.family, current());
  const res = addRecord(records, rec);
  if (!res.ok) {
    audio.nope();
    setCoach(res.reason === 'duplicate' ? 'duplicate' : 'tip0');
    return;
  }
  records = res.records;
  store.set('records', records.map((r) => ({ family: r.family, params: r.params })));
  audio.record();
  window.cool?.track?.('record', { family: state.family });
  if (!completed && familyCount(records, state.family) >= 3) {
    completed = true;
    audio.cheer();
    scene3d?.celebrate();
    setCoach('done', t('famShort')[state.family]);
    window.cool?.complete?.();
    lessonOpen = true;
  } else {
    setCoach('recorded');
  }
  renderLog();
  renderLesson();
}

for (const b of document.querySelectorAll('button[data-family]')) {
  b.addEventListener('click', () => { touch(); setFamily(b.dataset.family); });
}
$('sliders').addEventListener('input', (e) => {
  const el = e.target;
  if (!(el instanceof HTMLInputElement) || !el.dataset.key) return;
  touch();
  const spec = paramSpec(el.dataset.key);
  if (spec) tune(el.dataset.key, fromInput(spec, el.value));
});
$('sliders').addEventListener('change', (e) => {
  const el = e.target;
  if (!(el instanceof HTMLInputElement) || !el.dataset.key) return;
  persist();
  renderSliders();
  window.cool?.track?.('tune', { family: state.family, knob: el.dataset.key });
});
$('probeRange').addEventListener('input', (e) => {
  touch();
  if (state.gliding) setGlide(false);
  moveProbe(Number(e.target.value));
});
$('ghostBtn').addEventListener('click', () => { touch(); toggleGhost(); });
$('glideBtn').addEventListener('click', () => { touch(); setGlide(!state.gliding); });
$('recordBtn').addEventListener('click', () => { touch(); record(); });
$('clearBtn').addEventListener('click', () => {
  touch();
  records = [];
  store.set('records', []);
  audio.click();
  setCoach('cleared');
  renderLog();
  renderLesson();
});
$('formBtn').addEventListener('click', () => {
  touch();
  state.expanded = !state.expanded;
  audio.click();
  renderEquation();
  window.cool?.track?.('expand-form', { expanded: state.expanded });
});
$('lessonBtn').addEventListener('click', () => {
  lessonOpen = !lessonOpen;
  audio.click();
  renderLesson();
});
for (const b of document.querySelectorAll('[data-view]')) {
  b.addEventListener('click', () => {
    touch();
    audio.click();
    scene3d?.setView(b.dataset.view);
    window.cool?.track?.('view', { view: b.dataset.view });
  });
}
$('musicBtn').addEventListener('click', async () => {
  await unlockAll();
  audio.setMusic(!audio.musicOn);
  renderChrome();
});
$('soundBtn').addEventListener('click', async () => {
  await unlockAll();
  audio.setSfx(!audio.sfxOn);
  renderChrome();
});
$('langBtn').addEventListener('click', () => {
  window.cool.preferences.setLang(document.documentElement.lang.startsWith('zh') ? 'en' : 'zh');
});
$('themeBtn').addEventListener('click', () => {
  window.cool.preferences.setTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
});

function onProbe(ev) {
  touch();
  if (ev.phase === 'grab') {
    if (state.gliding) setGlide(false);
    setCoach('grab');
    audio.click();
    return;
  }
  if (ev.phase === 'move') { moveProbe(ev.x); return; }
  if (ev.phase === 'drop') { moveProbe(state.probeX, { snap: true }); return; }
  if (ev.phase === 'tap') {
    if (state.gliding) setGlide(false);
    moveProbe(ev.x, { snap: true });
  }
}

// ------------------------------------------------------------ boot
try {
  scene3d = createGrapherScene({ canvas: $('scene'), cssVar, onFirstInteract: unlockAll, onProbe });
} catch {
  scene3d = null;
}
if (!scene3d) {
  $('nogl').hidden = false;
  $('scene').hidden = true;
}
addEventListener('resize', updateInset);

pushGhost();
pushScene();
applyPanel();

let lastTick = performance.now();
function tick(now) {
  const dt = Math.min(0.1, Math.max(0, (now - lastTick) / 1000));
  lastTick = now;
  const target = current();
  let moving = false;
  const k = Math.min(1, dt * 11);
  for (const key of Object.keys(target)) {
    const d = target[key] - shown[key];
    if (Math.abs(d) > 1e-4) { shown[key] += d * k; moving = true; } else shown[key] = target[key];
  }
  if (moving || curveDirty) {
    curveDirty = moving;
    pushScene();
  }
  if (state.gliding) {
    let nx = state.probeX + state.glideDir * dt * 1.6;
    if (nx >= VIEW.xMax) { nx = VIEW.xMax; state.glideDir = -1; }
    if (nx <= VIEW.xMin) { nx = VIEW.xMin; state.glideDir = 1; }
    moveProbe(nx);
  }
  if (!nudged && !tunedOnce && now - lastInteract > 30000) {
    nudged = true;
    setCoach('nudge');
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

window.cool.bindI18n(I18N, {
  onChange({ kind, t: translate }) {
    t = translate;
    if (kind === 'theme') {
      scene3d?.applyTheme();
      pushGhost();
      pushScene();
    }
    renderChrome();
  },
});
