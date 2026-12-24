import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import {
  LEVELS,
  ZONE_COLORS,
  createGame,
  blueprintFor,
  zonesFor,
  currentQuestion,
  selectZone,
  answer,
  demolishFloor,
  nextHint,
  xrayLines,
  distributiveText,
  updateSandbox,
} from './model.mjs';

/* ================= Preferences & Storage ================= */
const SAVE_KEY = 'kidslab.grid-tower';
const MUTE_KEY = 'kidslab.sound.muted';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function readJSON(key) {
  try {
    const v = JSON.parse(localStorage.getItem(key) || '{}');
    return v && typeof v === 'object' ? v : {};
  } catch { return {}; }
}
const saved = readJSON(SAVE_KEY);
let unlocked = Math.min(2, Math.max(0, Number(saved.unlocked) || 0));
let soundOn = true;
try { soundOn = localStorage.getItem(MUTE_KEY) !== 'true'; } catch { /* ignore */ }

let lang = window.cool?.preferences?.lang || (localStorage.getItem('kidslab.lang') === 'en' ? 'en' : 'zh');
let theme = window.cool?.preferences?.theme || (localStorage.getItem('kidslab.theme') === 'dark' ? 'dark' : 'light');

/* ================= I18N ================= */
const I18N = {
  zh: {
    docTitle: '🏗️ 格子大厦 · KidsLab',
    back: '返回平台', title: '格子大厦', demoStart: '完整演示', demoStop: '退出演示', controls: '施工台', panelTitle: '施工台',
    hudPlan: '施工图', hudZones: '已建施工区', hudEquation: '面积算式',
    camHero: '斜视', camFront: '正视', camTop: '俯瞰', camSide: '侧视',
    lv0: '热身楼', lv1: '摩天楼', lv2: '拆迁队', lvSandbox: '自由工地',
    mission: '今日任务', chooseZone: '选中施工区后，在这里报数', demolishAsk: '随时可以抢答：一共能拆几层？',
    hint: '施工提示', xray: '竖式 X 光', zoneList: '施工区',
    sbWidth: '横向房间 a', sbHeight: '楼层 b', sbSplitA: '竖向拆分位置', sbSplitB: '横向拆分位置（自下）', sbNone: '不拆',
    missions: ['盖一座 13 × 6 的公寓', '盖一座 23 × 14 的摩天楼', '把 312 间房的旧楼一层层拆掉'],
    sandboxMission: (a, b) => '自由工地：自己设计 ' + a + ' × ' + b + ' 的大厦',
    start: '先点亮一块施工区！点楼面上的彩色区域或右侧施工区列表。',
    select: (a, b) => '这块是 ' + a + ' × ' + b + '，一共有多少间？',
    correct: (n) => n + ' 扇窗全亮了！继续盖下一块。',
    wrongHigh: '数大了，这批窗户装不下，再算一次。',
    wrongLow: '数小了，还有房间没数到，再算一次。',
    totalAsk: (a, b) => '施工区都盖好啦！整栋 ' + a + ' × ' + b + ' 有多少间？',
    totalCorrect: '总数核对正确，准备封顶！',
    sandboxDone: (a, b, n) => '自由工地完工！' + a + ' × ' + b + ' = ' + n + ' 间。换个尺寸或拆法再试试。',
    demolishBtn: '拆一层',
    demolishStart: '这栋旧楼共 312 间，每层 24 间。点 🧨 拆一层，或直接抢答能拆几层！',
    demolished: (f, left) => '轰！已拆 ' + f + ' 层，还剩 ' + left + ' 间。看出规律了吗？',
    demolishDone: '全拆完了！数一数一共拆了几层，快去报数！',
    wrongFloorsHigh: '太多了——楼没有这么高，先拆一层找找感觉。',
    wrongFloorsLow: '太少了——还有好多房间没拆呢，再想想。',
    floorsCorrect: '答对了！312 ÷ 24 = 13 层。',
    hintZone1: (a, b) => '提示 1/3：这块施工区每层有 ' + a + ' 间，一共 ' + b + ' 层。',
    hintZone2: (a, b, tens, ones) => tens > 0 && ones > 0
      ? '提示 2/3：把 ' + a + ' 拆成 ' + tens + ' 和 ' + ones + '，分别乘 ' + b + ' 再相加。'
      : '提示 2/3：也可以把 ' + a + ' 连加 ' + b + ' 次。',
    hintZone3: (a, b, v) => '提示 3/3：' + a + ' × ' + b + ' = ' + v + '。',
    hintTotal1: () => '提示 1/3：把每块施工区的房间数加起来，就是整栋楼的房间数。',
    hintTotal2: (parts) => '提示 2/3：各施工区分别是 ' + parts.join('、') + ' 间。',
    hintTotal3: (parts, total) => '提示 3/3：' + parts.join(' + ') + ' = ' + total + '。',
    hintDiv1: () => '提示 1/3：每拆一层就少 24 间，这就是重复减法。',
    hintDiv2: (f, left) => '提示 2/3：已拆 ' + f + ' 层，还剩 ' + left + ' 间；再看看还能拆几层。',
    hintDiv3: (expr) => '提示 3/3：反过来想乘저에게：' + expr,
    completeTitles: ['第一栋楼封顶！', '摩天楼全部亮灯！', '拆迁规划完成！'],
    completeTexts: [
      '把 13 拆成 10 和 3，两块分开算再相加，算起来更轻松。',
      '四块施工区加起来：200 + 30 + 80 + 12 = 322。',
      '312 ÷ 24 = 13，因为 24 × 13 = 312。除法也能用乘法施工图检查。',
    ],
    xrayTitle: '竖式 X 光：每一行就是一块施工区',
    next: '下一张施工图', replay: '重新挑战',
    equationStart: (a, b) => a + ' × ' + b + ' = 等待施工…',
    demolishLogStart: '312 间 · 每层 24 间',
    demolishLog: (f, gone, left) => '已拆 ' + f + ' 层 · 拆掉 ' + gone + ' 间 · 还剩 ' + left + ' 间',
    demolishFinal: '312 ÷ 24 = 13 层',
    locked: '先完成前一张施工图',
    floorsWord: '层',
    demoWhatTag: '这是什么', demoHowTag: '怎么玩', demoPrev: '上一步', demoNext: '下一步', demoFinish: '完成演示',
    camHint: '拖拽旋转 3D 工地 · 滚轮缩放 · 点击楼面上的施工区开始答题',
    nogl: '当前环境不支持 WebGL 3D 渲染，仍可通过右侧施工台完成全部关卡。',
    langBtn: 'EN', soundOnLabel: '关闭音效', soundOffLabel: '打开音效', reset: '重新开始',
    demoSteps: [
      { title: '格子大厦：房间就是乘法', what: '一栋楼横向 a 间、纵向 b 层，一共就有 a × b 间房。每扇窗代表一间房，整面楼就是一个长方形阵列。', how: '拖拽可以 360° 旋转工地，滚轮缩放；左下角镜头按钮可切换斜视、正视、俯瞰和侧视。' },
      { title: '拆成施工区：13 × 6', what: '把 13 拆成 10 和 3，大厦分成蓝色 10 × 6 和橙色 3 × 6 两块施工区。', how: '点一块施工区，再在右侧选出它的房间数。答对后这片区域的窗户会逐格亮起：10 × 6 = 60。' },
      { title: '四块合一：23 × 14', what: '23 = 20 + 3，14 = 10 + 4，摩天楼被分成四块。部分积相加：200 + 30 + 80 + 12 = 322。', how: '每块都算对后，再报出整栋楼的总数。点「竖式 X 光」能看到竖式里每一行正好对应一块施工区。' },
      { title: '拆迁队：除法是倒过来的乘法', what: '旧楼共 312 间，每层 24 间。每拆一层就少 24 间，这是重复减法，也就是除法。', how: '点「拆一层」看剩余房间一层层减少，或随时抢答一共能拆几层：312 ÷ 24 = 13，因为 24 × 13 = 312。' },
      { title: '自由工地：自己当设计师', what: '自由工地里可以自己设定横向房间数、楼层数和拆分位置，最多拆成四块施工区。', how: '拖动滑杆改变尺寸和拆分，观察分配律算式如何变化。退出演示后就能亲手挑战三张施工图！' },
    ],
  },
  en: {
    docTitle: '🏗️ Grid Tower · KidsLab',
    back: 'Back to platform', title: 'Grid Tower', demoStart: 'Guided Demo', demoStop: 'Exit Demo', controls: 'Site Office', panelTitle: 'Site Office',
    hudPlan: 'Blueprint', hudZones: 'Zones built', hudEquation: 'Area equation',
    camHero: 'Angle', camFront: 'Front', camTop: 'Top', camSide: 'Side',
    lv0: 'Warm-up', lv1: 'Skyscraper', lv2: 'Demolition', lvSandbox: 'Free Site',
    mission: 'Today’s mission', chooseZone: 'Select a zone, then report the room count here', demolishAsk: 'Buzz in any time: how many floors in total?',
    hint: 'Construction hint', xray: 'Long-mult X-ray', zoneList: 'Build zones',
    sbWidth: 'Rooms across a', sbHeight: 'Floors b', sbSplitA: 'Vertical split at', sbSplitB: 'Horizontal split (from bottom)', sbNone: 'none',
    missions: ['Build a 13 × 6 apartment', 'Build a 23 × 14 skyscraper', 'Tear down a 312-room tower floor by floor'],
    sandboxMission: (a, b) => 'Free site: design your own ' + a + ' × ' + b + ' tower',
    start: 'Light up a construction zone first! Tap a coloured zone on the tower or in the list.',
    select: (a, b) => 'This zone is ' + a + ' × ' + b + '. How many rooms?',
    correct: (n) => 'All ' + n + ' windows are lit! Build the next zone.',
    wrongHigh: 'Too many — those windows will not fit. Try again.',
    wrongLow: 'Too few — some rooms are still uncounted. Try again.',
    totalAsk: (a, b) => 'All zones are built! How many rooms in ' + a + ' × ' + b + '?',
    totalCorrect: 'The total checks out. Ready to top out!',
    sandboxDone: (a, b, n) => 'Free site complete! ' + a + ' × ' + b + ' = ' + n + ' rooms. Try another size or split.',
    demolishBtn: 'Tear down a floor',
    demolishStart: 'This old tower has 312 rooms, 24 per floor. Tap 🧨 to demolish, or buzz in with the floor count!',
    demolished: (f, left) => 'Boom! ' + f + ' floors down, ' + left + ' rooms left. See the pattern?',
    demolishDone: 'All torn down! Count the floors and report the answer!',
    wrongFloorsHigh: 'Too many — the tower is not that tall. Tear one down to get a feel.',
    wrongFloorsLow: 'Too few — plenty of rooms are still standing. Think again.',
    floorsCorrect: 'Correct! 312 ÷ 24 = 13 floors.',
    hintZone1: (a, b) => 'Hint 1/3: this zone has ' + a + ' rooms per floor and ' + b + ' floors.',
    hintZone2: (a, b, tens, ones) => tens > 0 && ones > 0
      ? 'Hint 2/3: split ' + a + ' into ' + tens + ' and ' + ones + ', multiply each by ' + b + ', then add.'
      : 'Hint 2/3: or add ' + a + ' together ' + b + ' times.',
    hintZone3: (a, b, v) => 'Hint 3/3: ' + a + ' × ' + b + ' = ' + v + '.',
    hintTotal1: () => 'Hint 1/3: add the room counts from every zone to get the whole building.',
    hintTotal2: (parts) => 'Hint 2/3: the zones hold ' + parts.join(', ') + ' rooms.',
    hintTotal3: (parts, total) => 'Hint 3/3: ' + parts.join(' + ') + ' = ' + total + '.',
    hintDiv1: () => 'Hint 1/3: each floor removed takes away 24 rooms — repeated subtraction.',
    hintDiv2: (f, left) => 'Hint 2/3: ' + f + ' floors down, ' + left + ' rooms left; how many more floors fit?',
    hintDiv3: (expr) => 'Hint 3/3: think backward with multiplication: ' + expr,
    completeTitles: ['First tower topped out!', 'Every skyscraper light is on!', 'Demolition plan complete!'],
    completeTexts: [
      'Split 13 into 10 and 3, solve each block, then add — much easier.',
      'Add the four zones: 200 + 30 + 80 + 12 = 322.',
      '312 ÷ 24 = 13 because 24 × 13 = 312. Division can be checked with a multiplication plan.',
    ],
    xrayTitle: 'Long-multiplication X-ray: every line is a build zone',
    next: 'Next blueprint', replay: 'Challenge again',
    equationStart: (a, b) => a + ' × ' + b + ' = waiting for construction…',
    demolishLogStart: '312 rooms · 24 per floor',
    demolishLog: (f, gone, left) => f + ' floors down · ' + gone + ' rooms gone · ' + left + ' rooms left',
    demolishFinal: '312 ÷ 24 = 13 floors',
    locked: 'Finish the previous blueprint first',
    floorsWord: 'floors',
    demoWhatTag: 'What is this', demoHowTag: 'How to play', demoPrev: 'Prev', demoNext: 'Next', demoFinish: 'Finish',
    camHint: 'Drag to orbit the 3D site · scroll to zoom · tap a zone on the tower to start',
    nogl: 'WebGL 3D is unavailable here; every level can still be played from the site office panel.',
    langBtn: '中', soundOnLabel: 'Mute sound', soundOffLabel: 'Turn sound on', reset: 'Restart',
    demoSteps: [
      { title: 'Grid Tower: rooms are multiplication', what: 'A tower with a rooms across and b floors holds a × b rooms. Each window is one room, so the facade is a rectangular array.', how: 'Drag to orbit the site through 360°, scroll to zoom, and use the camera buttons for angle, front, top and side views.' },
      { title: 'Split into zones: 13 × 6', what: 'Split 13 into 10 and 3: the tower becomes a blue 10 × 6 zone and an orange 3 × 6 zone.', how: 'Tap a zone, then choose its room count on the right. When correct, its windows light up one by one: 10 × 6 = 60.' },
      { title: 'Four zones in one: 23 × 14', what: '23 = 20 + 3 and 14 = 10 + 4, so the skyscraper splits into four zones. Partial products add up: 200 + 30 + 80 + 12 = 322.', how: 'Solve every zone, then report the total. The Long-mult X-ray shows that each line of the written multiplication is exactly one zone.' },
      { title: 'Demolition: division is multiplication backwards', what: 'The old tower has 312 rooms, 24 per floor. Each floor removed takes away 24 rooms — repeated subtraction, which is division.', how: 'Tap “Tear down a floor” and watch the rooms left shrink, or buzz in with the total floors: 312 ÷ 24 = 13 because 24 × 13 = 312.' },
      { title: 'Free site: be the designer', what: 'On the free site you set the rooms across, the floors and the split positions, making up to four zones.', how: 'Drag the sliders and watch the distributive equation change. Exit the demo to try the three blueprints yourself!' },
    ],
  },
};
// 修正一处误输入
I18N.zh.hintDiv3 = (expr) => '提示 3/3：反过来想乘法：' + expr;
const T = () => I18N[lang] || I18N.zh;

/* ================= DOM ================= */
const $ = (s) => document.querySelector(s);
const els = {
  scene: $('#scene'), nogl: $('#nogl'), demoBtn: $('#demoBtn'), panelToggleBtn: $('#panelToggleBtn'), panelCloseBtn: $('#panelCloseBtn'),
  sidePanel: $('#sidePanel'), soundBtn: $('#soundBtn'), themeBtn: $('#themeBtn'), langBtn: $('#langBtn'),
  hudPlan: $('#hudPlan'), hudZones: $('#hudZones'), equation: $('#equation'), camPresets: $('#camPresets'),
  modePills: $('#modePills'), mission: $('#missionTitle'), feedback: $('#feedback'), feedbackText: $('#feedbackText'), foreman: $('#foremanFace'),
  hintText: $('#hintText'), reset: $('#resetBtn'), sandboxCard: $('#sandboxCard'),
  sbA: $('#sbA'), sbB: $('#sbB'), sbSplitA: $('#sbSplitA'), sbSplitB: $('#sbSplitB'),
  sbAVal: $('#sbAVal'), sbBVal: $('#sbBVal'), sbSplitAVal: $('#sbSplitAVal'), sbSplitBVal: $('#sbSplitBVal'), sbFormula: $('#sbFormula'),
  zoneCard: $('#zoneCard'), zoneList: $('#zoneList'), demolish: $('#demolishBtn'), questionLabel: $('#questionLabel'), questionText: $('#questionText'),
  answers: $('#answerGrid'), hint: $('#hintBtn'), xrayBtn: $('#xrayBtn'), xrayCard: $('#xrayCard'), xrayBody: $('#xrayBody'),
  modal: $('#modal'), modalTitle: $('#modalTitle'), modalText: $('#modalText'), modalXray: $('#modalXray'), modalConfetti: $('#modalConfetti'),
  celebration: $('#celebration'), next: $('#nextBtn'),
  demoCard: $('#demoCard'), demoBadge: $('#demoBadge'), demoProgress: $('#demoProgress'), demoTitle: $('#demoTitle'), demoWhat: $('#demoWhat'),
  demoHow: $('#demoHow'), demoPrevBtn: $('#demoPrevBtn'), demoNextBtn: $('#demoNextBtn'), demoCloseBtn: $('#demoCloseBtn'), camHint: $('#camHint'),
};

/* ================= State ================= */
let game = createGame(0);
let sandboxCfg = { a: 16, b: 9, splitA: 10, splitB: 0 };
let xrayOpen = false;
let feedbackOverride = null; // {text, face}
const demo = { active: false, step: 0, autoAdvance: true, timerId: null, subTimerId: null, saved: null };

function persist() {
  if (demo.active) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ unlocked })); } catch { /* ignore */ }
}

/* ================= Audio ================= */
let audioContext = null;
function tone(kind) {
  if (!soundOn) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioContext ||= new AC();
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  } catch { return; }
  const ac = audioContext;
  const patterns = {
    pop: [[392, 0, 0.07, 0.05, 'sine'], [523, 0.05, 0.09, 0.05, 'sine']],
    build: [[262, 0, 0.08, 0.05, 'triangle'], [330, 0.09, 0.08, 0.05, 'triangle'], [392, 0.18, 0.1, 0.05, 'triangle']],
    wah: [[233, 0, 0.13, 0.05, 'square'], [175, 0.12, 0.18, 0.045, 'square']],
    whoosh: [[330, 0, 0.09, 0.05, 'sine'], [440, 0.07, 0.09, 0.05, 'sine'], [587, 0.14, 0.12, 0.05, 'sine']],
    crash: [[220, 0, 0.08, 0.06, 'sawtooth'], [110, 0.06, 0.14, 0.07, 'sawtooth'], [65, 0.14, 0.2, 0.07, 'sine']],
    stamp: [[262, 0, 0.08, 0.06, 'sine'], [392, 0.07, 0.11, 0.06, 'sine']],
    fanfare: [[392, 0, 0.11, 0.05, 'sine'], [523, 0.1, 0.11, 0.06, 'sine'], [659, 0.2, 0.12, 0.06, 'sine'], [784, 0.3, 0.22, 0.07, 'sine']],
  };
  const now = ac.currentTime;
  for (const [f, off, dur, vol, type] of patterns[kind] || patterns.pop) {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, now + off);
    g.gain.setValueAtTime(0.0001, now + off);
    g.gain.exponentialRampToValueAtTime(vol, now + off + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + off + dur);
    o.connect(g).connect(ac.destination);
    o.start(now + off);
    o.stop(now + off + dur + 0.02);
  }
}

/* ================= Three.js ================= */
let renderer = null, scene = null, camera = null, controls = null;
let webglReady = false, isSoftwareGL = false, rafId = null, lastFrameTime = 0;
const groups = { env: new THREE.Group(), tower: new THREE.Group(), labels: new THREE.Group(), fx: new THREE.Group() };
const anims = []; // {update(dt)->bool}
let pickables = [];
let crane = null;
let windowTex = null;

function detectSoftwareRenderer(gl) {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const raw = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : String(gl.getParameter(gl.RENDERER) || '');
    return /swiftshader|llvmpipe|software|mesa offscreen/i.test(raw);
  } catch { return false; }
}

function disposeGroup(g) {
  const kids = [...g.children];
  for (const c of kids) {
    g.remove(c);
    c.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => { if (m.map && m.map !== windowTex) m.map.dispose(); m.dispose(); });
      }
    });
  }
}

function makeCanvasTexture(draw, w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function labelSprite(text, opt = {}) {
  const dark = theme === 'dark';
  const bg = opt.bg || (dark ? 'rgba(18,28,43,0.92)' : 'rgba(255,252,245,0.94)');
  const fg = opt.fg || (dark ? '#f6d186' : '#7c430d');
  const border = opt.border || opt.color || (dark ? '#e5a349' : '#c2872e');
  const tex = makeCanvasTexture((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = bg; ctx.strokeStyle = border; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(8, 8, w - 16, h - 16, 26); ctx.fill(); ctx.stroke();
    ctx.fillStyle = fg;
    let fs = 52;
    ctx.font = '700 ' + fs + 'px -apple-system, "PingFang SC", sans-serif';
    while (ctx.measureText(text).width > w - 50 && fs > 22) { fs -= 2; ctx.font = '700 ' + fs + 'px -apple-system, "PingFang SC", sans-serif'; }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 2);
  }, 440, 120);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  const k = opt.scale || 1;
  s.scale.set(2.3 * k, 0.63 * k, 1);
  s.renderOrder = 30;
  return s;
}

function initThree() {
  try {
    renderer = new THREE.WebGLRenderer({ canvas: els.scene, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch { els.nogl.hidden = false; return; }
  const gl = renderer.getContext();
  isSoftwareGL = detectSoftwareRenderer(gl);
  renderer.setPixelRatio(isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  scene = new THREE.Scene();
  if (!isSoftwareGL) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch { /* ignore */ }
  }
  const narrow = window.innerWidth < 960;
  camera = new THREE.PerspectiveCamera(narrow ? 50 : 40, window.innerWidth / window.innerHeight, 0.1, 300);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 6;
  controls.maxDistance = 70;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.addEventListener('change', wakeScene);
  controls.addEventListener('start', () => { camAnim.active = false; });

  scene.add(new THREE.HemisphereLight(0xfff6e6, 0x3a4658, 1.1));
  const key = new THREE.DirectionalLight(0xfff1dc, 1.6);
  key.position.set(10, 18, 14);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x9cc8ff, 0.6);
  rim.position.set(-12, 9, -10);
  scene.add(rim);
  Object.values(groups).forEach((g) => scene.add(g));
  webglReady = true;

  windowTex = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#c8c8c8'); g.addColorStop(1, '#ffffff');
    ctx.fillStyle = g; ctx.fillRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#000'; ctx.fillRect(w / 2 - 2, 6, 4, h - 12); ctx.fillRect(6, h / 2 - 2, w - 12, 4);
  }, 64, 80);

  buildEnvironment();
  applyTheme3D();
  setCameraPreset('hero', true);
  bindPointer();
  window.addEventListener('resize', handleResize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) { cancelAnimationFrame(rafId); rafId = null; }
    else if (!document.hidden) wakeScene();
  });
}

function applyTheme3D() {
  if (!webglReady) return;
  const dark = theme === 'dark';
  scene.background = new THREE.Color(dark ? 0x0d1420 : 0xbfd9ee);
  scene.fog = new THREE.Fog(dark ? 0x0d1420 : 0xbfd9ee, 55, 130);
  buildEnvironment();
}

/* ---------- environment: ground, crane, props ---------- */
const envMats = {};
function buildEnvironment() {
  if (!webglReady) return;
  disposeGroup(groups.env);
  const dark = theme === 'dark';
  const ground = new THREE.Mesh(new THREE.CircleGeometry(70, 64), new THREE.MeshStandardMaterial({ color: dark ? 0x1b2533 : 0x8fae7a, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  groups.env.add(ground);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(15, 15.4, 0.35, 64), new THREE.MeshStandardMaterial({ color: dark ? 0x2b3544 : 0xb9b2a4, roughness: 0.85 }));
  pad.position.y = 0.15;
  groups.env.add(pad);
  // 工地围挡（条纹）
  const stripeTex = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#f4f1ea'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2f6fd6';
    for (let x = -h; x < w; x += 32) { ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + 16, h); ctx.lineTo(x + 16 + h, 0); ctx.lineTo(x + h, 0); ctx.fill(); }
  }, 256, 32);
  stripeTex.wrapS = THREE.RepeatWrapping; stripeTex.repeat.x = 14;
  const fence = new THREE.Mesh(new THREE.CylinderGeometry(16.2, 16.2, 0.9, 64, 1, true), new THREE.MeshStandardMaterial({ map: stripeTex, side: THREE.DoubleSide, roughness: 0.7 }));
  fence.position.y = 0.45;
  groups.env.add(fence);

  // 塔吊
  crane = new THREE.Group();
  const yellow = new THREE.MeshStandardMaterial({ color: 0xf2b425, roughness: 0.45, metalness: 0.35 });
  const mast = new THREE.Mesh(new THREE.BoxGeometry(0.55, 15, 0.55), yellow);
  mast.position.y = 7.5;
  crane.add(mast);
  for (let y = 1; y < 15; y += 1.5) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.62), yellow);
    brace.position.y = y;
    crane.add(brace);
  }
  const jibPivot = new THREE.Group();
  jibPivot.position.y = 15;
  const jib = new THREE.Mesh(new THREE.BoxGeometry(13, 0.4, 0.4), yellow);
  jib.position.x = 3.6;
  jibPivot.add(jib);
  const counter = new THREE.Mesh(new RoundedBoxGeometry(1.2, 0.9, 0.9, 2, 0.1), new THREE.MeshStandardMaterial({ color: 0x555b66, roughness: 0.6 }));
  counter.position.set(-2.6, -0.2, 0);
  jibPivot.add(counter);
  const cab = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.9, 0.9, 2, 0.1), new THREE.MeshStandardMaterial({ color: 0xdfe9f5, roughness: 0.3, metalness: 0.2 }));
  cab.position.set(0.6, -0.55, 0);
  jibPivot.add(cab);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 4.2, 6), new THREE.MeshStandardMaterial({ color: 0x222222 }));
  cable.position.set(7.4, -2.1, 0);
  jibPivot.add(cable);
  const hook = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.45, 0.35), yellow);
  hook.position.set(7.4, -4.3, 0);
  jibPivot.add(hook);
  crane.add(jibPivot);
  crane.userData.jib = jibPivot;
  crane.position.set(-11.5, 0.3, -5);
  groups.env.add(crane);

  // 材料堆与路锥
  const pallet = new THREE.MeshStandardMaterial({ color: 0xa9713f, roughness: 0.8 });
  for (let i = 0; i < 3; i += 1) {
    const stack = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.5, 1.1, 2, 0.05), i % 2 ? pallet : new THREE.MeshStandardMaterial({ color: 0xc9553d, roughness: 0.8 }));
    stack.position.set(10.5, 0.6 + i * 0.52, 4.5 - i * 0.1);
    groups.env.add(stack);
  }
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xff6a1a, roughness: 0.5 });
  [[-7, 8], [7.5, 8.5], [-9, 3], [9.5, 0]].forEach(([x, z]) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.8, 14), coneMat);
    cone.position.set(x, 0.75, z);
    groups.env.add(cone);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.7), new THREE.MeshStandardMaterial({ color: 0x333333 }));
    base.position.set(x, 0.37, z);
    groups.env.add(base);
  });
  // 背景楼群剪影
  const skylineMat = new THREE.MeshStandardMaterial({ color: dark ? 0x1a2638 : 0x9fb3c8, roughness: 0.9 });
  for (let i = 0; i < 14; i += 1) {
    const h = 4 + ((i * 37) % 9);
    const b = new THREE.Mesh(new THREE.BoxGeometry(3 + (i % 3), h, 3), skylineMat);
    const ang = (i / 14) * Math.PI * 2 + 0.2;
    b.position.set(Math.cos(ang) * 40, h / 2, Math.sin(ang) * 40 - 6);
    groups.env.add(b);
  }
}

/* ---------- tower ---------- */
const CELL = 0.5;
let towerInfo = { a: 13, b: 6, height: 3, width: 6.5 };

function easeOutCubic(x) { return 1 - Math.pow(1 - x, 3); }

function buildTower(animateNew) {
  if (!webglReady) return;
  disposeGroup(groups.tower);
  disposeGroup(groups.labels);
  pickables = [];
  anims.length = 0;
  disposeGroup(groups.fx);
  const dark = theme === 'dark';
  const bp = blueprintFor(game);
  const division = Boolean(bp.division);
  const a = division ? bp.per : bp.a;
  const b = division ? bp.floors : bp.b;
  const W = a * CELL, H = b * CELL, D = 3.2;
  towerInfo = { a, b, width: W, height: H };
  const zones = division ? [] : zonesFor(bp);

  // 楼体
  const bodyMat = new THREE.MeshStandardMaterial({ color: division ? (dark ? 0x5a4a44 : 0xa08a7c) : (dark ? 0x3d4a5e : 0xd9d2c4), roughness: 0.75 });
  const body = new THREE.Mesh(new RoundedBoxGeometry(W + 0.3, H + 0.2, D, 2, 0.06), bodyMat);
  body.position.set(0, 0.35 + H / 2, 0);
  body.name = 'body';
  groups.tower.add(body);
  // 屋顶
  const roof = new THREE.Mesh(new RoundedBoxGeometry(W + 0.6, 0.28, D + 0.3, 2, 0.06), new THREE.MeshStandardMaterial({ color: dark ? 0x55657c : 0x8d8474, roughness: 0.6 }));
  roof.position.set(0, 0.35 + H + 0.2, 0);
  roof.name = 'roof';
  groups.tower.add(roof);
  const roofUnit = new THREE.Mesh(new RoundedBoxGeometry(1.2, 0.5, 1, 2, 0.06), new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.5, roughness: 0.4 }));
  roofUnit.position.set(-W / 4, 0.35 + H + 0.58, -0.4);
  groups.tower.add(roofUnit);
  // 基座
  const podium = new THREE.Mesh(new RoundedBoxGeometry(W + 1.4, 0.35, D + 1.2, 2, 0.05), new THREE.MeshStandardMaterial({ color: dark ? 0x46536a : 0xa9a293, roughness: 0.7 }));
  podium.position.set(0, 0.35 + 0.0 - 0.0, 0);
  podium.position.y = 0.35;
  groups.tower.add(podium);
  // 侧面窗户（装饰）
  const sideWinMat = new THREE.MeshStandardMaterial({ color: dark ? 0xffcf7a : 0x6f8aa8, emissive: dark ? 0x6b4a12 : 0x000000, roughness: 0.3 });
  const standingNow = division ? b - game.demolished : b;
  for (const sx of [-1, 1]) {
    for (let f = 0; f < standingNow; f += 1) {
      for (let k = 0; k < 4; k += 1) {
        const w = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), sideWinMat);
        w.rotation.y = (sx * Math.PI) / 2;
        w.position.set(sx * (W / 2 + 0.155), 0.35 + (f + 0.5) * CELL, -D / 2 + 0.45 + k * ((D - 0.9) / 3));
        groups.tower.add(w);
      }
    }
  }

  // 正面房间窗户（实例化）
  const winGeo = new THREE.PlaneGeometry(CELL * 0.66, CELL * 0.72);
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffffff, map: windowTex });
  const total = a * b;
  const wins = new THREE.InstancedMesh(winGeo, winMat, total);
  const m4 = new THREE.Matrix4();
  const col = new THREE.Color();
  const zoneOfCell = [];
  let idx = 0;
  for (let f = 0; f < b; f += 1) { // f = 0 底层
    const rowFromTop = b - 1 - f;
    for (let c = 0; c < a; c += 1) {
      m4.makeTranslation(-W / 2 + (c + 0.5) * CELL, 0.35 + (f + 0.5) * CELL, D / 2 + 0.16);
      wins.setMatrixAt(idx, m4);
      // 找到所属施工区
      let zi = -1;
      if (!division) {
        let acc = 0, ri = 0;
        for (let r = 0; r < bp.rows.length; r += 1) { acc += bp.rows[r]; if (rowFromTop < acc) { ri = r; break; } }
        let accC = 0, ci = 0;
        for (let q = 0; q < bp.columns.length; q += 1) { accC += bp.columns[q]; if (c < accC) { ci = q; break; } }
        zi = zones.findIndex((z) => z.row === ri && z.column === ci);
      }
      zoneOfCell.push({ zi, f, c, rowFromTop });
      idx += 1;
    }
  }

  // 施工区面板（可点击）
  const zoneMeshes = [];
  if (!division) {
    let rowTop = 0;
    bp.rows.forEach((rh, ri) => {
      let colLeft = 0;
      bp.columns.forEach((cw, ci) => {
        const z = zones.find((zz) => zz.row === ri && zz.column === ci);
        const built = game.built.includes(z.id);
        const selected = game.selected === z.id;
        const pw = cw * CELL, ph = rh * CELL;
        const panel = new THREE.Mesh(
          new THREE.PlaneGeometry(pw - 0.04, ph - 0.04),
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(z.color), transparent: true, opacity: built ? 0.08 : selected ? 0.42 : 0.24,
            roughness: 0.5, depthWrite: false, side: THREE.DoubleSide,
          }),
        );
        const px = -W / 2 + colLeft * CELL + pw / 2;
        const py = 0.35 + H - rowTop * CELL - ph / 2;
        panel.position.set(px, py, D / 2 + 0.2);
        panel.userData.zoneId = z.id;
        groups.tower.add(panel);
        pickables.push(panel);
        // 边框
        const frameMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(z.color), emissive: new THREE.Color(z.color), emissiveIntensity: selected ? 0.9 : built ? 0.35 : 0.15, roughness: 0.4 });
        const t = selected ? 0.09 : 0.055;
        const zf = D / 2 + 0.22;
        [[pw, t, 0, ph / 2], [pw, t, 0, -ph / 2], [t, ph, -pw / 2, 0], [t, ph, pw / 2, 0]].forEach(([fw, fh, ox, oy]) => {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(fw + t, fh + t, 0.06), frameMat);
          bar.position.set(px + ox, py + oy, zf);
          groups.tower.add(bar);
        });
        // 标签
        const lab = labelSprite(built ? z.a + ' × ' + z.b + ' = ' + z.value : z.a + ' × ' + z.b, { border: z.color, color: z.color, scale: Math.min(1, Math.max(0.55, pw / 3.2)) });
        lab.position.set(px, py, D / 2 + 0.75);
        groups.labels.add(lab);
        zoneMeshes.push({ z, panel, px, py });
        colLeft += cw;
      });
      rowTop += rh;
    });
  }

  // 窗户颜色与点亮动画
  const litColor = new THREE.Color(dark ? 0xffd98a : 0xffc95c);
  const dimColor = new THREE.Color(division ? (dark ? 0x6d7f95 : 0x8ea3ba) : (dark ? 0x2c3a4d : 0x7f93a8));
  const glowCells = [];
  zoneOfCell.forEach((cell, i) => {
    let lit = false;
    if (division) {
      const standing = b - game.demolished; // 剩余层数（从底往上）
      lit = cell.f < standing ? false : false;
    } else if (cell.zi >= 0) {
      lit = game.built.includes(zones[cell.zi].id) || game.completed;
    }
    if (lit) {
      const zc = new THREE.Color(zones[cell.zi].color).lerp(litColor, 0.75);
      wins.setColorAt(i, zc);
      if (animateNew && animateNew.zoneId === zones[cell.zi].id) glowCells.push(i);
    } else {
      wins.setColorAt(i, dimColor);
    }
  });
  wins.instanceColor.needsUpdate = true;
  groups.tower.add(wins);

  if (glowCells.length && !reducedMotion) {
    glowCells.sort((i, j) => zoneOfCell[i].rowFromTop - zoneOfCell[j].rowFromTop || zoneOfCell[i].c - zoneOfCell[j].c);
    let t = 0;
    const dur = Math.min(1.2, glowCells.length * 0.025);
    anims.push({
      update(dt) {
        t += dt;
        const shown = Math.floor((t / dur) * glowCells.length);
        glowCells.forEach((ci, k) => {
          if (k < shown) wins.setColorAt(ci, new THREE.Color(0xfff4cc));
        });
        wins.instanceColor.needsUpdate = true;
        if (t > dur + 0.25) {
          glowCells.forEach((ci) => {
            const zi = zoneOfCell[ci].zi;
            wins.setColorAt(ci, new THREE.Color(zones[zi].color).lerp(litColor, 0.75));
          });
          wins.instanceColor.needsUpdate = true;
          return false;
        }
        return true;
      },
    });
  }

  // 拆除：楼层整体可见性用缩放处理 —— 将已拆楼层的窗户与楼体分段
  if (division) {
    buildDemolitionFloors(a, b, W, H, D, wins, zoneOfCell, dimColor, animateNew);
  }

  // 尺寸标尺标签
  if (!division) {
    const top = labelSprite(bp.columns.length > 1 ? bp.columns.join(' + ') + ' = ' + a : String(a), { scale: 0.9 });
    top.position.set(W / 6, 0.35 + H + 1.35, D / 2 + 0.3);
    groups.labels.add(top);
    const side = labelSprite(bp.rows.length > 1 ? bp.rows.join(' + ') + ' = ' + b : String(b), { scale: 0.9 });
    side.position.set(-W / 2 - (window.innerWidth < 960 ? 0.5 : 1.5), 0.35 + H / 2, D / 2 + 0.3);
    groups.labels.add(side);
  } else {
    const top = labelSprite(a + ' / ' + (lang === 'zh' ? '层' : 'floor'), { scale: 0.9 });
    top.position.set(0, 0.35 + H + 1.25, D / 2 + 0.3);
    groups.labels.add(top);
    const standing = b - game.demolished;
    const side = labelSprite((lang === 'zh' ? '剩 ' : 'left ') + standing + ' ' + (lang === 'zh' ? '层' : 'fl'), { scale: 0.9 });
    side.position.set(-W / 2 - (window.innerWidth < 960 ? 0.5 : 1.5), 0.35 + Math.max(0.5, standing * CELL) / 2, D / 2 + 0.3);
    groups.labels.add(side);
  }
  fitCameraDistance();
}

let floorSlabs = [];
function buildDemolitionFloors(a, b, W, H, D, wins, cells, dimColor, animateNew) {
  floorSlabs = [];
  const dark = theme === 'dark';
  const slabMat = new THREE.MeshStandardMaterial({ color: dark ? 0x6b564c : 0xb08f7a, roughness: 0.8 });
  const standing = b - game.demolished;
  // 用楼层板覆盖楼体正面，已拆楼层隐藏
  for (let f = 0; f < b; f += 1) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(W + 0.34, CELL * 0.96, 0.08), slabMat);
    slab.position.set(0, 0.35 + (f + 0.5) * CELL, D / 2 + 0.1);
    const alive = f < standing;
    slab.visible = alive;
    groups.tower.add(slab);
    floorSlabs.push(slab);
  }
  // 隐藏已拆楼层的窗户：移到远处
  const m4 = new THREE.Matrix4();
  cells.forEach((cell, i) => {
    if (cell.f >= standing) {
      m4.makeScale(0, 0, 0);
      wins.setMatrixAt(i, m4);
    }
  });
  wins.instanceMatrix.needsUpdate = true;
  // 主体按剩余高度缩放：用一个覆盖已拆部分的“天空”不可行，改为把主体换成剩余高度的楼体
  const body = groups.tower.getObjectByName('body');
  if (body && standing < b) {
    const remainH = Math.max(0.05, standing * CELL);
    body.scale.y = remainH / (H + 0.2);
    body.position.y = 0.35 + remainH / 2;
    const roof = groups.tower.getObjectByName('roof');
    if (roof) roof.position.y = 0.35 + remainH + 0.2;
  }
  if (standing === 0) {
    const body2 = body; if (body2) body2.visible = false;
  }
  // 拆除动画：被拆楼层碎块飞散
  if (animateNew && animateNew.demolishedFloor != null && !reducedMotion) {
    const f = animateNew.demolishedFloor;
    const debrisMat = new THREE.MeshStandardMaterial({ color: dark ? 0x7a645a : 0xb08f7a, roughness: 0.9 });
    const pieces = [];
    for (let k = 0; k < 26; k += 1) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.18 + Math.random() * 0.2, 0.16, 0.18), debrisMat);
      p.position.set(-W / 2 + Math.random() * W, 0.35 + (f + 0.5) * CELL, D / 2 + 0.3);
      p.userData.v = new THREE.Vector3((Math.random() - 0.5) * 4, 1.5 + Math.random() * 2.5, 1 + Math.random() * 3);
      p.userData.r = new THREE.Vector3(Math.random() * 5, Math.random() * 5, Math.random() * 5);
      groups.fx.add(p);
      pieces.push(p);
    }
    // 尘雾
    const dust = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), new THREE.MeshBasicMaterial({ color: 0xd8cfc2, transparent: true, opacity: 0.55, depthWrite: false }));
    dust.position.set(0, 0.35 + (f + 0.5) * CELL, D / 2 + 0.4);
    dust.scale.set(W / 2, 0.6, 1);
    groups.fx.add(dust);
    let t = 0;
    anims.push({
      update(dt) {
        t += dt;
        pieces.forEach((p) => {
          p.userData.v.y -= 9.8 * dt;
          p.position.addScaledVector(p.userData.v, dt);
          p.rotation.x += p.userData.r.x * dt; p.rotation.y += p.userData.r.y * dt;
          if (p.position.y < 0.4) { p.position.y = 0.4; p.userData.v.y *= -0.3; p.userData.v.x *= 0.6; }
        });
        dust.scale.x += dt * 3; dust.scale.y += dt * 1.2;
        dust.material.opacity = Math.max(0, 0.55 - t * 0.45);
        if (t > 1.4) {
          pieces.forEach((p) => { groups.fx.remove(p); p.geometry.dispose(); });
          groups.fx.remove(dust); dust.geometry.dispose(); dust.material.dispose();
          debrisMat.dispose();
          return false;
        }
        return true;
      },
    });
  }
}

function celebrate() {
  if (!webglReady || reducedMotion) return;
  const colors = [0x4f8df9, 0xff9f3f, 0x3fd08f, 0xff7bac, 0xf2c14e];
  const parts = [];
  for (let i = 0; i < 90; i += 1) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.22), new THREE.MeshBasicMaterial({ color: colors[i % colors.length], side: THREE.DoubleSide }));
    p.position.set((Math.random() - 0.5) * towerInfo.width, towerInfo.height + 1 + Math.random() * 2, 2 + Math.random() * 2);
    p.userData.v = new THREE.Vector3((Math.random() - 0.5) * 3, -1 - Math.random() * 1.5, (Math.random() - 0.5) * 2);
    p.userData.r = Math.random() * 6;
    groups.fx.add(p);
    parts.push(p);
  }
  let t = 0;
  anims.push({
    update(dt) {
      t += dt;
      parts.forEach((p) => {
        p.position.addScaledVector(p.userData.v, dt);
        p.rotation.x += p.userData.r * dt; p.rotation.y += p.userData.r * 0.7 * dt;
      });
      if (t > 3.2) { parts.forEach((p) => { groups.fx.remove(p); p.geometry.dispose(); p.material.dispose(); }); return false; }
      return true;
    },
  });
  wakeScene();
}

/* ---------- camera ---------- */
const camAnim = { active: false, pos: new THREE.Vector3(), look: new THREE.Vector3() };
let camPreset = 'hero';
function presetPose(name) {
  const narrow = window.innerWidth < 960;
  const H = towerInfo.height, W = towerInfo.width;
  const cy = 0.35 + H / 2 - (narrow ? (demo.active ? 4.6 : 1.2) : 0.2); // 移动端底部有演示卡，楼体略上移
  const dist = Math.max(12, H * 1.35 + 7, W * 1.25 + 7) * (narrow ? 1.5 : 1);
  // 桌面右侧有施工台面板：注视点右移，让楼体落在左侧可视区中央
  const shiftX = narrow ? 0 : dist * 0.17;
  const look = [shiftX, cy, 0];
  if (name === 'front') return { pos: [shiftX, cy + 0.5, dist], look };
  if (name === 'top') return { pos: [shiftX + 0.1, cy + dist * 0.95, dist * 0.45], look: [shiftX, 0.5, 0] };
  if (name === 'side') return { pos: [shiftX + dist * 0.95, cy + 1.5, dist * 0.35], look };
  return { pos: [shiftX + dist * 0.42, cy + dist * 0.32, dist * 0.86], look };
}
function fitCameraDistance() { /* 切换关卡时不强制重置镜头 */ }
function setCameraPreset(name, instant = false) {
  camPreset = name;
  els.camPresets.querySelectorAll('.cam-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.cam === name));
  if (!webglReady) return;
  const { pos, look } = presetPose(name);
  if (instant || isSoftwareGL || reducedMotion) {
    camera.position.set(...pos); controls.target.set(...look); controls.update(); camAnim.active = false;
  } else {
    camAnim.pos.set(...pos); camAnim.look.set(...look); camAnim.active = true;
  }
  wakeScene();
}

function handleResize() {
  if (!webglReady) return;
  const narrow = window.innerWidth < 960;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.fov = narrow ? 50 : 40;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  wakeScene();
}

function wakeScene() {
  if (!webglReady || document.hidden || rafId !== null) return;
  lastFrameTime = performance.now();
  rafId = requestAnimationFrame(renderLoop);
}

let craneTime = 0;
function renderLoop(now) {
  rafId = null;
  if (!webglReady || document.hidden) return;
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
  lastFrameTime = now;
  let moving = false;
  for (let i = anims.length - 1; i >= 0; i -= 1) {
    if (!anims[i].update(dt)) anims.splice(i, 1); else moving = true;
  }
  if (camAnim.active) {
    const k = Math.min(1, dt * 4.5);
    camera.position.lerp(camAnim.pos, k);
    controls.target.lerp(camAnim.look, k);
    if (camera.position.distanceTo(camAnim.pos) < 0.02 && controls.target.distanceTo(camAnim.look) < 0.02) {
      camera.position.copy(camAnim.pos); controls.target.copy(camAnim.look); camAnim.active = false;
    } else moving = true;
  }
  const px = camera.position.x, py = camera.position.y, pz = camera.position.z;
  const tx = controls.target.x, ty = controls.target.y;
  controls.update();
  if ((camera.position.x - px) ** 2 + (camera.position.y - py) ** 2 + (camera.position.z - pz) ** 2 > 1e-8 || Math.abs(controls.target.x - tx) + Math.abs(controls.target.y - ty) > 1e-4) moving = true;
  // 塔吊缓慢回转（仅在有其它动画或交互时推进；静止时不空转）
  renderer.render(scene, camera);
  if (moving) rafId = requestAnimationFrame(renderLoop);
}

/* ---------- picking (real pointer events only) ---------- */
function bindPointer() {
  const ray = new THREE.Raycaster();
  let down = null;
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  cv.addEventListener('pointerup', (e) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    if (moved > 6) return;
    const rect = cv.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    if (hit) onZonePicked(hit.object.userData.zoneId);
  });
}

/* ================= Game actions ================= */
function onZonePicked(id) {
  if (demo.active) return;
  const before = game;
  game = selectZone(game, id);
  if (game === before) return;
  feedbackOverride = null;
  els.hintText.hidden = true;
  tone('pop');
  window.cool?.track?.('select_building_zone');
  renderUI();
  buildTower();
  wakeScene();
}

function onAnswer(value, btn) {
  if (demo.active || game.completed) return;
  const q = currentQuestion(game);
  if (q.kind === 'none') return;
  const next = answer(game, value);
  feedbackOverride = null;
  els.hintText.hidden = true;
  if (Number(value) !== q.expected) {
    game = next;
    btn.classList.add('is-wrong');
    tone('wah');
    window.cool?.track?.('retry_room_count');
    renderUI();
    setTimeout(() => btn.classList.remove('is-wrong'), 360);
    return;
  }
  const solvedZone = q.kind === 'zone' ? game.selected : null;
  game = next;
  btn.classList.add('is-right');
  if (q.kind === 'zone') {
    tone('build');
    window.cool?.track?.('build_zone');
    if (game.askingTotal) setTimeout(() => tone('whoosh'), 500);
    renderUI();
    buildTower({ zoneId: solvedZone });
  } else {
    tone('stamp');
    window.cool?.track?.(q.kind === 'floors' ? 'solve_division_plan' : 'finish_tower');
    renderUI();
    buildTower(q.kind === 'floors' ? { demolishedFloor: null } : null);
    celebrate();
    if (game.mode === 'sandbox') {
      const bp = blueprintFor(game);
      feedbackOverride = { text: T().sandboxDone(bp.a, bp.b, bp.a * bp.b), face: '🎉' };
      renderUI();
    } else {
      setTimeout(showCompletion, reducedMotion ? 80 : 600);
    }
  }
  wakeScene();
}

function onDemolish() {
  const bp = blueprintFor(game);
  if (!bp.division || game.completed || game.demolished >= bp.floors) return;
  const floor = bp.floors - 1 - game.demolished;
  game = demolishFloor(game);
  feedbackOverride = null;
  tone('crash');
  window.cool?.track?.('demolish_floor');
  renderUI();
  buildTower({ demolishedFloor: floor });
  wakeScene();
}

function onHint() {
  if (demo.active || game.completed) return;
  const res = nextHint(game);
  game = res.game;
  const d = T();
  const h = res.hint;
  let text = '';
  if (h.key === 'hintZone1') text = d.hintZone1(h.a, h.b);
  else if (h.key === 'hintZone2') text = d.hintZone2(h.a, h.b, h.tens, h.ones);
  else if (h.key === 'hintZone3') text = d.hintZone3(h.a, h.b, h.value);
  else if (h.key === 'hintTotal1') text = d.hintTotal1();
  else if (h.key === 'hintTotal2') text = d.hintTotal2(h.parts);
  else if (h.key === 'hintTotal3') text = d.hintTotal3(h.parts, h.total);
  else if (h.key === 'hintDiv1') text = d.hintDiv1();
  else if (h.key === 'hintDiv2') text = d.hintDiv2(h.floors, h.left);
  else if (h.key === 'hintDiv3') text = d.hintDiv3(h.expr);
  els.hintText.textContent = text;
  els.hintText.hidden = false;
  feedbackOverride = null;
  window.cool?.track?.('open_construction_hint');
  renderUI();
  buildTower();
  wakeScene();
}

function resetLevel() {
  const mode = game.mode === 'sandbox' ? 'sandbox' : game.levelIndex;
  game = createGame(mode, sandboxCfg);
  feedbackOverride = null;
  els.hintText.hidden = true;
  els.modal.hidden = true;
  window.cool?.stage?.('blueprint-' + (game.mode === 'sandbox' ? 'sandbox' : game.levelIndex + 1));
  renderUI();
  buildTower();
  wakeScene();
}

function setMode(mode, force = false) {
  if (mode !== 'sandbox') {
    const idx = Number(mode);
    if (idx > unlocked && !force) {
      feedbackOverride = { text: T().locked, face: '🔒' };
      renderUI();
      return;
    }
    game = createGame(idx);
  } else {
    game = createGame('sandbox', sandboxCfg);
  }
  feedbackOverride = null;
  els.hintText.hidden = true;
  els.modal.hidden = true;
  xrayOpen = false;
  window.cool?.stage?.('blueprint-' + mode);
  renderUI();
  buildTower();
  setCameraPreset(camPreset);
  wakeScene();
}

/* ================= X-ray markup ================= */
function xrayMarkup() {
  const d = T();
  const x = xrayLines(game);
  if (x.division) return '<p class="xray__check">312 − 24 × 13 = 0　✓</p>';
  const rows = x.lines.map((l) => '<div class="xray__row' + (l.shift ? ' xray__row--shift' : '') + '"><i style="--zc:' + l.color + '"></i><b>' + l.value + '</b><small>' + l.a + ' × ' + l.b + (l.shift ? ' × 10' : '') + '</small></div>').join('');
  return '<p class="xray__title">' + d.xrayTitle + '</p><div class="xray__sheet">'
    + '<div class="xray__row xray__row--head"><i></i><b>' + x.a + '</b><small></small></div>'
    + '<div class="xray__row xray__row--head"><i>×</i><b>' + x.b + '</b><small></small></div>'
    + '<div class="xray__rule"></div>' + rows + '<div class="xray__rule"></div>'
    + '<div class="xray__row xray__row--sum"><i></i><b>' + x.total + '</b><small></small></div></div>';
}

function showCompletion() {
  if (demo.active || game.mode === 'sandbox') return;
  const d = T();
  const li = game.levelIndex;
  if (li < LEVELS.length - 1) { unlocked = Math.max(unlocked, li + 1); persist(); }
  else window.cool?.complete?.();
  els.celebration.textContent = li === 2 ? '🏚️➡️🏢' : li === 1 ? '🌃' : '🏙️';
  els.modalTitle.textContent = d.completeTitles[li];
  els.modalText.textContent = d.completeTexts[li];
  els.modalXray.innerHTML = xrayMarkup();
  els.modalConfetti.innerHTML = Array.from({ length: 14 }, (_, i) => '<i class="confetti-piece confetti-piece--' + (i % 7) + '"></i>').join('');
  els.next.textContent = li === LEVELS.length - 1 ? d.replay : d.next;
  els.modal.hidden = false;
  tone('fanfare');
  renderUI();
}

/* ================= UI ================= */
function feedbackFor() {
  const d = T();
  if (feedbackOverride) return feedbackOverride;
  const f = game.feedback;
  const bp = blueprintFor(game);
  if (!f) return { text: bp.division ? d.demolishStart : d.start, face: bp.division ? '🧨' : '👷' };
  switch (f.type) {
    case 'select': return { text: d.select(f.a, f.b), face: '👷‍♀️' };
    case 'wrong': return { text: f.kind === 'floors' ? (f.dir === 'high' ? d.wrongFloorsHigh : d.wrongFloorsLow) : (f.dir === 'high' ? d.wrongHigh : d.wrongLow), face: '🧑‍🔧' };
    case 'zoneCorrect': return { text: d.correct(f.value), face: '👷‍♀️' };
    case 'totalAsk': return { text: d.totalAsk(f.a, f.b), face: '🧮' };
    case 'totalCorrect': return { text: d.totalCorrect, face: '🎉' };
    case 'floorsCorrect': return { text: d.floorsCorrect, face: '🎉' };
    case 'demolished': return { text: d.demolished(f.floors, f.left), face: '🧨' };
    case 'demolishDone': return { text: d.demolishDone, face: '🧨' };
    default: return { text: d.start, face: '👷' };
  }
}

function renderUI() {
  const d = T();
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.documentElement.dataset.theme = theme;
  document.title = d.docTitle;
  document.querySelectorAll('[data-t]').forEach((el) => { const v = d[el.getAttribute('data-t')]; if (typeof v === 'string') el.textContent = v; });
  els.langBtn.textContent = d.langBtn;
  els.nogl.textContent = d.nogl;
  els.themeBtn.textContent = theme === 'light' ? '🌙' : '☀️';
  els.soundBtn.textContent = soundOn ? '🔊' : '🔇';
  els.soundBtn.setAttribute('aria-pressed', String(!soundOn));
  els.soundBtn.setAttribute('aria-label', soundOn ? d.soundOnLabel : d.soundOffLabel);
  els.reset.setAttribute('aria-label', d.reset);
  els.demoBtn.innerHTML = demo.active ? '■ <span>' + d.demoStop + '</span>' : '▶ <span>' + d.demoStart + '</span>';
  els.demoBtn.classList.toggle('is-active', demo.active);

  const bp = blueprintFor(game);
  const division = Boolean(bp.division);
  const sandbox = game.mode === 'sandbox';
  const currentMode = sandbox ? 'sandbox' : String(game.levelIndex);
  els.modePills.querySelectorAll('.mode-pill').forEach((b) => {
    const active = b.dataset.mode === currentMode;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-selected', String(active));
    const idx = Number(b.dataset.mode);
    b.classList.toggle('is-locked', b.dataset.mode !== 'sandbox' && idx > unlocked && !demo.active);
  });

  els.hudPlan.textContent = division ? bp.total + ' ÷ ' + bp.per : bp.a + ' × ' + bp.b;
  const zones = division ? [] : zonesFor(bp);
  els.hudZones.textContent = division ? (bp.floors - game.demolished) + ' / ' + bp.floors + ' ' + d.floorsWord : game.built.length + ' / ' + zones.length;
  els.mission.textContent = sandbox ? d.sandboxMission(bp.a, bp.b) : d.missions[game.levelIndex];

  // equation
  if (division) {
    if (game.completed) els.equation.textContent = d.demolishFinal;
    else if (game.demolished === 0) els.equation.textContent = d.demolishLogStart;
    else els.equation.textContent = d.demolishLog(game.demolished, bp.per * game.demolished, bp.total - bp.per * game.demolished);
  } else if (game.built.length === 0) {
    els.equation.textContent = d.equationStart(bp.a, bp.b);
  } else {
    const chips = zones.filter((z) => game.built.includes(z.id)).map((z) => z.value);
    els.equation.textContent = game.completed ? bp.a + ' × ' + bp.b + ' = ' + chips.join(' + ') + ' = ' + bp.a * bp.b : chips.join(' + ');
  }

  const fb = feedbackFor();
  els.feedbackText.textContent = fb.text;
  els.foreman.textContent = fb.face;
  els.feedback.classList.toggle('is-err', game.feedback?.type === 'wrong' && !feedbackOverride);
  els.feedback.classList.toggle('is-ok', ['zoneCorrect', 'totalCorrect', 'floorsCorrect'].includes(game.feedback?.type) && !feedbackOverride);

  // sandbox controls
  els.sandboxCard.hidden = !sandbox;
  if (sandbox) {
    const sb = game.sandbox;
    els.sbA.value = sb.a; els.sbB.value = sb.b;
    els.sbSplitA.max = sb.a - 1; els.sbSplitA.value = sb.splitA;
    els.sbSplitB.max = sb.b - 1; els.sbSplitB.value = sb.splitB;
    els.sbAVal.textContent = sb.a; els.sbBVal.textContent = sb.b;
    els.sbSplitAVal.textContent = sb.splitA || d.sbNone; els.sbSplitBVal.textContent = sb.splitB || d.sbNone;
    els.sbFormula.textContent = distributiveText(game);
  }

  // zone list
  els.zoneCard.hidden = division;
  els.zoneList.innerHTML = zones.map((z) => {
    const built = game.built.includes(z.id);
    return '<button type="button" class="zone-chip' + (built ? ' is-built' : '') + (game.selected === z.id ? ' is-selected' : '') + '" data-zone="' + z.id + '" style="--zc:' + z.color + '"' + (built || game.askingTotal || game.completed ? ' disabled' : '') + ' aria-label="' + z.a + ' × ' + z.b + ' = ?"><i></i><span>' + (built ? z.a + ' × ' + z.b + ' = ' + z.value : z.a + ' × ' + z.b + ' = ?') + '</span></button>';
  }).join('');

  // question + answers
  els.demolish.hidden = !division;
  els.demolish.disabled = division && (game.completed || game.demolished >= bp.floors);
  const q = currentQuestion(game);
  if (division) {
    els.questionLabel.textContent = d.demolishAsk;
    els.questionText.textContent = bp.total + ' ÷ ' + bp.per + ' = ?';
  } else if (q.kind === 'total') {
    els.questionLabel.textContent = d.totalAsk(bp.a, bp.b);
    els.questionText.textContent = bp.a + ' × ' + bp.b + ' = ?';
  } else if (q.kind === 'zone') {
    els.questionLabel.textContent = d.chooseZone;
    els.questionText.textContent = q.zone.a + ' × ' + q.zone.b + ' = ?';
  } else {
    els.questionLabel.textContent = d.chooseZone;
    els.questionText.textContent = game.completed ? '✓ ' + (division ? '' : bp.a * bp.b) : '—';
  }
  els.answers.hidden = q.kind === 'none';
  els.answers.innerHTML = q.choices.map((v) => '<button type="button" class="answer-btn" data-answer="' + v + '" aria-label="' + v + '">' + v + '</button>').join('');

  els.xrayCard.hidden = !xrayOpen;
  if (xrayOpen) els.xrayBody.innerHTML = xrayMarkup();
  if (demo.active) renderDemoCard();
}

/* ================= Guided demo ================= */
function clearDemoTimers() {
  if (demo.timerId) { clearTimeout(demo.timerId); demo.timerId = null; }
  if (demo.subTimerId) { clearTimeout(demo.subTimerId); demo.subTimerId = null; }
}
function renderDemoCard() {
  const d = T();
  const s = d.demoSteps[demo.step];
  els.demoBadge.textContent = (demo.step + 1) + ' / ' + d.demoSteps.length;
  els.demoTitle.textContent = s.title;
  els.demoWhat.textContent = s.what;
  els.demoHow.textContent = s.how;
  els.demoProgress.querySelectorAll('.demo-seg').forEach((seg, i) => {
    seg.classList.toggle('is-done', i < demo.step);
    seg.classList.toggle('is-active', i === demo.step);
  });
  els.demoPrevBtn.disabled = demo.step === 0;
  els.demoNextBtn.innerHTML = demo.step === d.demoSteps.length - 1 ? '<span>' + d.demoFinish + '</span> ✓' : '<span>' + d.demoNext + '</span> →';
}
function solveZonesUpTo(n) {
  const zones = zonesFor(blueprintFor(game));
  for (let i = 0; i < n && i < zones.length; i += 1) {
    game = selectZone(game, zones[i].id);
    game = answer(game, zones[i].value);
  }
}
const demoCam = ['hero', 'front', 'hero', 'hero', 'hero'];
function applyDemoStep(i) {
  clearDemoTimers();
  demo.step = i;
  feedbackOverride = null;
  els.hintText.hidden = true;
  els.modal.hidden = true;
  xrayOpen = false;
  let anim = null;
  if (i === 0) {
    game = createGame(0);
  } else if (i === 1) {
    game = createGame(0);
    solveZonesUpTo(1);
    game = selectZone(game, '0-1');
    anim = { zoneId: '0-0' };
  } else if (i === 2) {
    game = createGame(1);
    solveZonesUpTo(4);
    game = answer(game, 322);
    xrayOpen = true;
  } else if (i === 3) {
    game = createGame(2);
    for (let k = 0; k < 4; k += 1) game = demolishFloor(game);
  } else {
    game = createGame('sandbox', { a: 18, b: 12, splitA: 10, splitB: 5 });
    solveZonesUpTo(2);
    anim = { zoneId: '0-1' };
  }
  renderUI();
  buildTower(anim);
  setCameraPreset(demoCam[i]);
  wakeScene();
  renderDemoCard();
  if (demo.autoAdvance) {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (!demo.active || !demo.autoAdvance || demo.step !== i) return;
        demo.timerId = setTimeout(() => {
          if (!demo.active || !demo.autoAdvance) return;
          if (demo.step < 4) applyDemoStep(demo.step + 1); else stopDemo();
        }, 7500);
      });
    });
  }
}
function startDemo() {
  if (demo.active) { stopDemo(); return; }
  demo.saved = {
    game: structuredClone(game), xrayOpen, unlocked,
    camPos: webglReady ? camera.position.toArray() : null, camLook: webglReady ? controls.target.toArray() : null, camPreset,
  };
  demo.active = true;
  demo.autoAdvance = true;
  els.sidePanel.classList.remove('is-open');
  els.panelToggleBtn.setAttribute('aria-expanded', 'false');
  els.demoCard.hidden = false;
  els.camHint.hidden = true;
  applyDemoStep(0);
}
function stopDemo() {
  clearDemoTimers();
  demo.active = false;
  els.demoCard.hidden = true;
  els.camHint.hidden = false;
  if (demo.saved) {
    game = demo.saved.game;
    xrayOpen = demo.saved.xrayOpen;
    if (webglReady && demo.saved.camPos) {
      camera.position.set(...demo.saved.camPos);
      controls.target.set(...demo.saved.camLook);
      controls.update();
      camPreset = demo.saved.camPreset;
      els.camPresets.querySelectorAll('.cam-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.cam === camPreset));
    }
    demo.saved = null;
  }
  renderUI();
  buildTower();
  wakeScene();
}

/* ================= Events ================= */
function bindEvents() {
  els.demoBtn.addEventListener('click', startDemo);
  els.demoCloseBtn.addEventListener('click', stopDemo);
  els.demoPrevBtn.addEventListener('click', () => { demo.autoAdvance = false; if (demo.step > 0) applyDemoStep(demo.step - 1); });
  els.demoNextBtn.addEventListener('click', () => { demo.autoAdvance = false; if (demo.step < 4) applyDemoStep(demo.step + 1); else stopDemo(); });
  els.panelToggleBtn.addEventListener('click', () => {
    const open = els.sidePanel.classList.toggle('is-open');
    els.panelToggleBtn.setAttribute('aria-expanded', String(open));
  });
  els.panelCloseBtn.addEventListener('click', () => { els.sidePanel.classList.remove('is-open'); els.panelToggleBtn.setAttribute('aria-expanded', 'false'); });
  els.soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    try { localStorage.setItem(MUTE_KEY, String(!soundOn)); } catch { /* ignore */ }
    renderUI();
    if (soundOn) tone('pop');
  });
  els.themeBtn.addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    window.cool?.preferences?.setTheme?.(theme);
    try { localStorage.setItem('kidslab.theme', theme); } catch { /* ignore */ }
    renderUI();
    applyTheme3D();
    buildTower();
    wakeScene();
  });
  els.langBtn.addEventListener('click', () => {
    lang = lang === 'zh' ? 'en' : 'zh';
    window.cool?.preferences?.setLang?.(lang);
    try { localStorage.setItem('kidslab.lang', lang); } catch { /* ignore */ }
    renderUI();
    buildTower();
    wakeScene();
  });
  els.modePills.addEventListener('click', (e) => {
    const b = e.target.closest('.mode-pill');
    if (!b) return;
    if (demo.active) stopDemo();
    setMode(b.dataset.mode);
  });
  els.zoneList.addEventListener('click', (e) => {
    const b = e.target.closest('[data-zone]');
    if (b) onZonePicked(b.dataset.zone);
  });
  els.answers.addEventListener('click', (e) => {
    const b = e.target.closest('[data-answer]');
    if (b) onAnswer(Number(b.dataset.answer), b);
  });
  els.demolish.addEventListener('click', onDemolish);
  els.hint.addEventListener('click', onHint);
  els.reset.addEventListener('click', () => { if (demo.active) stopDemo(); resetLevel(); });
  els.xrayBtn.addEventListener('click', () => { xrayOpen = !xrayOpen; renderUI(); });
  els.next.addEventListener('click', () => {
    els.modal.hidden = true;
    const li = game.levelIndex;
    setMode(String(li === LEVELS.length - 1 ? 0 : li + 1), true);
  });
  els.camPresets.addEventListener('click', (e) => {
    const b = e.target.closest('.cam-btn');
    if (b) setCameraPreset(b.dataset.cam);
  });
  const sbInput = () => {
    sandboxCfg = { a: Number(els.sbA.value), b: Number(els.sbB.value), splitA: Number(els.sbSplitA.value), splitB: Number(els.sbSplitB.value) };
    game = updateSandbox(game, sandboxCfg);
    sandboxCfg = { ...game.sandbox };
    feedbackOverride = null;
    els.hintText.hidden = true;
    renderUI();
    buildTower();
    wakeScene();
  };
  [els.sbA, els.sbB, els.sbSplitA, els.sbSplitB].forEach((s) => s.addEventListener('input', sbInput));
}

/* ================= Boot ================= */
document.documentElement.dataset.theme = theme;
initThree();
bindEvents();
game = createGame(0);
renderUI();
buildTower();
setCameraPreset('hero', true);
wakeScene();
window.__gridTower = { getState: () => structuredClone(game), getUnlocked: () => unlocked };
