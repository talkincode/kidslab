import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import {
  CASES, key, createState, startState, resetCase, cur, getMark, ruleUsed, clueDone, pendingDirectTargets,
  nextPendingClue, selectClue, setMarkMode, guideState, markCell, accuse, useHint, progress, starsFor, deductionChain,
  MAKER_PEOPLE, MAKER_VALUES, MAKER_ASSIGNMENTS, makerCluePool, makerClueHolds, makerSolutions, makerVerdict,
} from './model.mjs';

/* ================= Preferences & Storage ================= */
const SAVE_KEY = 'kidslab.detective-board';
const MUTE_KEY = 'kidslab.sound.muted';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function readJSON(k) { try { const v = JSON.parse(localStorage.getItem(k) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } }
let soundOn = true;
try { soundOn = localStorage.getItem(MUTE_KEY) !== 'true'; } catch { /* ignore */ }
let lang = window.cool?.preferences?.lang || (localStorage.getItem('kidslab.lang') === 'en' ? 'en' : 'zh');
if (lang !== 'en') lang = 'zh';
let theme = window.cool?.preferences?.theme || (localStorage.getItem('kidslab.theme') === 'dark' ? 'dark' : 'light');
if (theme !== 'dark') theme = 'light';
const tx = (o) => (o && (o[lang] || o.zh)) || '';

/* ================= I18N ================= */
const I18N = {
  zh: {
    doc: '🕵️ 侦探线索板 · KidsLab', back: '返回平台', title: '侦探线索板', controls: '线索台', panelTitle: '线索台',
    demoStart: '完整演示', demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始查案', demoWhatTag: '这是什么', demoHowTag: '怎么玩',
    hudCase: '案件', hudProgress: '线索进度', hudStars: '星级 · 直觉',
    camHero: '全景', camBoard: '线索板', camDesk: '证据桌', camTop: '俯瞰',
    camHint: '拖拽旋转 3D 推理书房 · 滚轮缩放 · 点线索板上的卡片和格子',
    modeCase: '🕵️ 查案', modeReplay: '🧵 推理链回放', modeMaker: '✍️ 自制案件',
    caseFile: '案件档案', makerFile: '自制案件', replayFile: '推理链',
    nextMove: '下一步', markLabel: '选择图钉', pinNo: '排除', pinYes: '确定',
    cluesTitle: '线索卡', cluesLead: '先点一张线索卡，再照「下一步」在板上钉图钉。也可以直接点 3D 板上的线索卡和格子。',
    hintBtn: (n) => '💡 给我一步提示 ×' + n, resetBtn: '重开本案', closedStamp: '结案', restoreTitle: '案情还原', nextCase: '下一案 →',
    noHints: '本案直觉用完啦。相信排除法！', hintTip: '已为你点亮下一条线索，跟着「下一步」做。', solvedTip: '红线织好了！真相浮出软木板。',
    progressTip: (d, t) => '已经记录 ' + d + '/' + t + ' 条线索。',
    guideStart: '先点一张线索卡。系统会告诉你该钉哪个格子。',
    guidePin: (c, t, p) => '根据「' + c + '」，在 ' + t + ' 钉下 ' + p + '。',
    guideLink: (c) => '「' + c + '」会在相关人物被确定后自动连线。先完成有明确人名的线索。',
    guideDone: '这条线索已经记录。点下一张还没完成的线索。',
    guideLiar: '所有真线索都记录好了。现在指出那一条假证词。',
    chooseClueFirst: '先从亮起的线索卡开始。',
    wrongCell: (t) => '这条线索对应的是 ' + t + '，先找这些格子。',
    wrongPin: (p) => '这一步应该钉下 ' + p + '。',
    clueActive: '正在推理', clueDone: '已记录', clueLink: '等待连线', falseReady: '可以指认',
    falseAsk: '这条是假线索', falsePicked: '已指出假线索', wrongFalse: '这张卡看起来还能成立，别急着说它假。',
    rightFalse: '没错！这条证词和真相矛盾。',
    replayTitle: '逐步推理链', replayLead: '一步一步看每条线索如何排除嫌疑人、推出新的 ✅。金色表示自动推出。',
    replayPlay: '自动播放', replayPause: '暂停', replayStart: '空白线索板：还没有任何图钉。点「下一步」开始推理。',
    replayStep: (i, c, n) => '第 ' + i + ' 步 · 线索「' + c + '」：新钉下 ' + n + ' 个图钉。',
    replayLie: (c) => '最后一步：假证词是「' + c + '」，它和推出来的真相矛盾。',
    replayEnd: '推理链完成，红线织出真相！',
    makerSecret: '① 设定真相：点杯子给每位朋友分配饮料', makerClues: '② 出线索：点选线索卡',
    makerClear: '清空线索', makerPlay: '🔍 用这组线索破案',
    makerEmpty: '还没有线索。可能的安排有 6 种。',
    makerUnique: '✅ 唯一解！这组线索刚好锁定你设定的真相。可以拿去考考朋友。',
    makerAmbiguous: (n) => '还有 ' + n + ' 种安排都符合这些线索，再加一条线索吧。',
    makerContra: '这条线索和你设定的真相矛盾，换一条吧。',
    makerDup: '每位朋友要喝不同的饮料。',
    makerNeedUnique: '先让线索组成唯一解，再开始破案。',
    makerCaseTitle: '✍️ 自制饮料案', makerCaseBrief: '朋友出的谜题：谁喝了什么？',
    demoSteps: [
      { title: '欢迎来到侦探推理书房', what: '这是一块 3D 软木线索板。每个案件都是一道逻辑网格谜题：每位嫌疑人对应一种饮料、宠物或号码，每行每列只能有一个 ✅。', how: '先看板上的格子和右侧的线索卡。接下来 4 步会带你完整破一个案子。' },
      { title: '第一步：读线索卡', what: '线索卡钉在板子右侧，写着案件的证词，比如「妮娜喝的是白白的饮料」。', how: '点一张发光的线索卡（板上或右侧面板都可以），中间的「下一步」会告诉你该钉哪个格子。' },
      { title: '第二步：钉 ❌ 或 ✅', what: '❌ 表示排除，✅ 表示确定。钉下 ✅ 后，同一行同一列的其他格子会自动变成 ❌，这叫排除法。', how: '先选好图钉，再点提示的格子。也可以直接点 3D 板上的格子。' },
      { title: '第三步：看排除法连锁', what: '当一行只剩一个空格时，它会自动变成 ✅，红线把线索和格子连起来。', how: '继续处理剩下的线索，直到每个嫌疑人都找到对应的 ✅。说谎的证人案最后还要指出假证词。' },
      { title: '推理链回放与自制案件', what: '「推理链回放」逐步展示每条线索如何推出结论；「自制案件」让你设定真相、挑选线索，并检查是不是只有一个答案。', how: '切换右侧模式试试。准备好了就点「开始查案」，祝你破案顺利！' },
    ],
  },
  en: {
    doc: '🕵️ Detective Clue Board · KidsLab', back: 'Back to platform', title: 'Detective Clue Board', controls: 'Clue desk', panelTitle: 'Clue desk',
    demoStart: 'Guided Demo', demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Start the case', demoWhatTag: 'What is this', demoHowTag: 'How to play',
    hudCase: 'Case', hudProgress: 'Clue progress', hudStars: 'Stars · hunches',
    camHero: 'Overview', camBoard: 'Clue board', camDesk: 'Evidence desk', camTop: 'Top view',
    camHint: 'Drag to orbit the 3D study · scroll to zoom · tap cards and squares on the board',
    modeCase: '🕵️ Cases', modeReplay: '🧵 Deduction replay', modeMaker: '✍️ Make a case',
    caseFile: 'Case file', makerFile: 'Custom case', replayFile: 'Deduction chain',
    nextMove: 'Next move', markLabel: 'Choose a pin', pinNo: 'Rule out', pinYes: 'Confirm',
    cluesTitle: 'Clue cards', cluesLead: 'Pick a clue card, then follow “Next move” to pin the board. You can also tap cards and squares on the 3D board.',
    hintBtn: (n) => '💡 Show my next move ×' + n, resetBtn: 'Restart case', closedStamp: 'Closed', restoreTitle: 'Case replay', nextCase: 'Next case →',
    noHints: 'No hunches left for this case. Trust elimination!', hintTip: 'The next clue is highlighted. Follow “Next move”.', solvedTip: 'The red strings are complete — truth pops off the corkboard.',
    progressTip: (d, t) => d + '/' + t + ' clues recorded.',
    guideStart: 'Pick a clue card. We will show exactly which square to pin.',
    guidePin: (c, t, p) => 'From “' + c + '”, pin ' + p + ' on ' + t + '.',
    guideLink: (c) => '“' + c + '” will connect automatically once its person is confirmed. Finish the clues with named people first.',
    guideDone: 'This clue is recorded. Pick the next unfinished clue.',
    guideLiar: 'Every true clue is recorded. Now identify the false testimony.',
    chooseClueFirst: 'Start with the glowing clue card.',
    wrongCell: (t) => 'This clue belongs on ' + t + '. Find that square first.',
    wrongPin: (p) => 'This step needs the ' + p + ' pin.',
    clueActive: 'Working on this', clueDone: 'Recorded', clueLink: 'Waiting for a link', falseReady: 'Ready to accuse',
    falseAsk: 'This clue is false', falsePicked: 'False clue marked', wrongFalse: 'This card can still be true. Do not accuse it yet.',
    rightFalse: 'Right! This testimony contradicts the truth.',
    replayTitle: 'Step-by-step deduction', replayLead: 'Watch how each clue rules suspects out and reveals new ✅ marks. Gold marks were deduced automatically.',
    replayPlay: 'Auto play', replayPause: 'Pause', replayStart: 'Empty board: no pins yet. Press “Next” to start.',
    replayStep: (i, c, n) => 'Step ' + i + ' · clue “' + c + '”: ' + n + ' new pins.',
    replayLie: (c) => 'Final step: the false testimony is “' + c + '”, which contradicts the deduced truth.',
    replayEnd: 'Deduction complete — the red strings reveal the truth!',
    makerSecret: '① Set the truth: tap cups to give each friend a drink', makerClues: '② Write clues: tap clue cards',
    makerClear: 'Clear clues', makerPlay: '🔍 Solve with these clues',
    makerEmpty: 'No clues yet. 6 arrangements are possible.',
    makerUnique: '✅ Unique solution! These clues pin down your truth exactly. Try them on a friend.',
    makerAmbiguous: (n) => n + ' arrangements still fit these clues. Add another clue.',
    makerContra: 'That clue contradicts the truth you set. Pick another.',
    makerDup: 'Each friend needs a different drink.',
    makerNeedUnique: 'Make the clues give a unique solution before solving.',
    makerCaseTitle: '✍️ Custom Drink Case', makerCaseBrief: 'A puzzle made by a friend: who drank what?',
    demoSteps: [
      { title: 'Welcome to the detective study', what: 'This is a 3D cork clue board. Every case is a logic-grid puzzle: each suspect matches one drink, pet or number, and every row and column holds exactly one ✅.', how: 'Look at the grid and the clue cards. The next 4 steps walk you through solving a whole case.' },
      { title: 'Step 1: read a clue card', what: 'Clue cards are pinned on the right of the board, e.g. “Nina drank the white drink.”', how: 'Tap a glowing clue card (on the board or in the right panel). “Next move” tells you which square to pin.' },
      { title: 'Step 2: pin ❌ or ✅', what: '❌ means ruled out, ✅ means confirmed. After a ✅, the other squares in its row and column turn ❌ automatically — that is elimination.', how: 'Choose a pin, then tap the highlighted square, or tap the square on the 3D board.' },
      { title: 'Step 3: watch elimination cascade', what: 'When a row has only one open square left, it becomes ✅ automatically, and red strings tie clues to squares.', how: 'Keep working through the clues until every suspect has a ✅. In the lying witness case you also name the false testimony.' },
      { title: 'Deduction replay & make a case', what: '“Deduction replay” shows step by step how each clue leads to conclusions; “Make a case” lets you set a truth, pick clues and check whether only one answer fits.', how: 'Try the modes on the right. When you are ready, press “Start the case”. Happy sleuthing!' },
    ],
  },
};
const T = () => I18N[lang] || I18N.zh;
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const els = {
  scene: $('#scene'), nogl: $('#nogl'),
  demoBtn: $('#demoBtn'), panelToggleBtn: $('#panelToggleBtn'), panelCloseBtn: $('#panelCloseBtn'), sidePanel: $('#sidePanel'),
  soundBtn: $('#soundBtn'), themeBtn: $('#themeBtn'), langBtn: $('#langBtn'),
  hudCase: $('#hudCase'), hudProgress: $('#hudProgress'), hudStars: $('#hudStars'),
  camPresets: $('#camPresets'), modeStrip: $('#modeStrip'),
  missionLabel: $('#missionLabel'), caseTitle: $('#caseTitle'), caseBrief: $('#caseBrief'), caseTabs: $('#caseTabs'), tip: $('#tip'), resetBtn: $('#resetBtn'),
  caseBody: $('#caseBody'), replayBody: $('#replayBody'), makerBody: $('#makerBody'),
  guide: $('#boardGuide'), guideText: $('#guideText'), guideStep: $('#guideStep'),
  clueList: $('#clueList'), progressText: $('#progressText'), hintBtn: $('#hintBtn'), restartBtn: $('#restartBtn'),
  replaySteps: $('#replaySteps'), replayText: $('#replayText'), replayPrevBtn: $('#replayPrevBtn'), replayNextBtn: $('#replayNextBtn'), replayPlayBtn: $('#replayPlayBtn'),
  makerPeople: $('#makerPeople'), makerPool: $('#makerPool'), makerVerdict: $('#makerVerdict'), makerCount: $('#makerCount'), makerClearBtn: $('#makerClearBtn'), makerPlayBtn: $('#makerPlayBtn'),
  modal: $('#winModal'), story: $('#story'), winStars: $('#winStars'), nextBtn: $('#nextBtn'), winEmoji: $('#winEmoji'),
  demoCard: $('#demoCard'), demoBadge: $('#demoBadge'), demoProgress: $('#demoProgress'), demoTitle: $('#demoTitle'),
  demoWhat: $('#demoWhat'), demoHow: $('#demoHow'), demoPrevBtn: $('#demoPrevBtn'), demoNextBtn: $('#demoNextBtn'), demoCloseBtn: $('#demoCloseBtn'),
  camHint: $('#camHint'),
  markTools: $$('[data-mark-mode]'),
};

/* ================= State ================= */
const saved = readJSON(SAVE_KEY);
let state = startState(Number.isInteger(saved.caseIndex) ? saved.caseIndex : 0);
let mode = 'case';
let stars = {}; // caseIndex -> best stars
let hintsUsed = 0;
let maker = { secret: 0, clues: [] };
let makerCase = null; // custom case object when playing
let replay = { step: 0, chain: [], playing: false, timer: 0 };
let modalOpen = false;
let modalTimer = 0;
let tipTimer = 0;
let tipOverride = null;
const demo = { active: false, step: 0, autoAdvance: true, timerId: null, saved: null };

function persist() {
  if (demo.active) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ caseIndex: state.caseIndex, stars })); } catch { /* ignore */ }
}
if (saved.stars && typeof saved.stars === 'object') stars = saved.stars;

/* active case: custom case when playing maker puzzle */
function activeCase() { if (mode === 'maker') return makerPreview || (makerPreview = buildMakerCase()); return makerCase && mode === 'case' ? makerCase : cur(state); }
let makerPreview = null;

/* ================= Audio ================= */
let audioContext = null;
function ac() {
  if (!soundOn) return null;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioContext ||= new AC();
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    return audioContext;
  } catch { return null; }
}
function tone(frequency, duration = 0.12, delay = 0, type = 'sine', gainValue = 0.08, endFrequency = null) {
  const context = ac();
  if (!context) return;
  const o = context.createOscillator();
  const g = context.createGain();
  const start = context.currentTime + delay;
  o.type = type;
  o.frequency.setValueAtTime(frequency, start);
  if (endFrequency) o.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
  g.gain.setValueAtTime(gainValue, start);
  g.gain.exponentialRampToValueAtTime(0.001, start + duration);
  o.connect(g).connect(context.destination);
  o.start(start);
  o.stop(start + duration + 0.03);
}
const sfx = {
  pin: () => { tone(900, 0.05, 0, 'square', 0.04); tone(320, 0.08, 0.02, 'triangle', 0.06); },
  yes: () => { tone(660, 0.1, 0, 'triangle', 0.07); tone(990, 0.14, 0.08, 'triangle', 0.06); },
  auto: () => tone(520, 0.07, 0, 'sine', 0.04),
  bad: () => tone(200, 0.16, 0, 'sawtooth', 0.04, 140),
  card: () => tone(740, 0.06, 0, 'sine', 0.05),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, i * 0.12, 'triangle', 0.08)),
  stamp: () => { tone(120, 0.18, 0, 'square', 0.08, 60); },
};

/* ================= Three.js core ================= */
let renderer = null, scene = null, camera = null, controls = null;
let webglReady = false, isSoftwareGL = false, rafId = null, lastFrameTime = 0;
let hemi = null, keyLight = null, rimLight = null, lampLight = null, spotLight = null;
const groups = { env: new THREE.Group(), board: new THREE.Group(), desk: new THREE.Group(), strings: new THREE.Group(), fx: new THREE.Group() };
const anims = [];
let sceneClock = 0;

function detectSoftwareRenderer(gl) {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const raw = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : String(gl.getParameter(gl.RENDERER) || '');
    return /swiftshader|llvmpipe|software|mesa offscreen/i.test(raw);
  } catch { return false; }
}
function disposeGroup(g) {
  const kids = [...g.children];
  kids.forEach((k) => {
    disposeGroup(k);
    if (k.geometry) k.geometry.dispose();
    const mats = Array.isArray(k.material) ? k.material : k.material ? [k.material] : [];
    mats.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
    g.remove(k);
  });
}
function makeCanvasTexture(draw, w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = isSoftwareGL ? 1 : 4;
  return tex;
}
function std(color, o = {}) { return new THREE.MeshStandardMaterial({ color, roughness: o.roughness ?? 0.6, metalness: o.metalness ?? 0.04, ...o }); }
const brass = (o = {}) => std(0xc9973f, { roughness: 0.32, metalness: 0.85, ...o });
const FONT = '-apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

function fitText(ctx, text, maxW, size, weight = 700) {
  let fs = size;
  ctx.font = weight + ' ' + fs + 'px ' + FONT;
  while (ctx.measureText(text).width > maxW && fs > 10) { fs -= 1; ctx.font = weight + ' ' + fs + 'px ' + FONT; }
  return fs;
}
function wrapText(ctx, text, maxW, maxLines = 4) {
  const lines = [];
  if (lang === 'en' || /\s/.test(text)) {
    const words = text.split(/\s+/);
    let line = '';
    words.forEach((w) => {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
    });
    if (line) lines.push(line);
  } else {
    let line = '';
    [...text].forEach((ch) => {
      if (ctx.measureText(line + ch).width > maxW && line) { lines.push(line); line = ch; } else line += ch;
    });
    if (line) lines.push(line);
  }
  return lines.slice(0, maxLines);
}

function initThree() {
  try {
    renderer = new THREE.WebGLRenderer({ canvas: els.scene, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch { els.nogl.hidden = false; return; }
  isSoftwareGL = detectSoftwareRenderer(renderer.getContext());
  renderer.setPixelRatio(isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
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
  camera = new THREE.PerspectiveCamera(narrow ? 58 : 42, window.innerWidth / window.innerHeight, 0.1, 300);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 3;
  controls.maxDistance = 40;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.addEventListener('change', wakeScene);
  controls.addEventListener('start', () => { camAnim.active = false; });

  hemi = new THREE.HemisphereLight(0xfff3dc, 0x5a4030, 1.0);
  scene.add(hemi);
  keyLight = new THREE.DirectionalLight(0xfff0d6, 1.8);
  keyLight.position.set(5, 12, 9);
  scene.add(keyLight);
  rimLight = new THREE.DirectionalLight(0xbcd8ff, 0.4);
  rimLight.position.set(-8, 7, -6);
  scene.add(rimLight);
  lampLight = new THREE.PointLight(0xffc878, 22, 14, 1.5);
  scene.add(lampLight);
  spotLight = new THREE.SpotLight(0xfff1c8, 0, 30, 0.42, 0.5, 1.2);
  spotLight.position.set(-1.2, 11, 1.5);
  scene.add(spotLight);
  scene.add(spotLight.target);
  Object.values(groups).forEach((g) => scene.add(g));
  webglReady = true;

  applyTheme3D();
  bindPointer();
  window.addEventListener('resize', handleResize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) { cancelAnimationFrame(rafId); rafId = null; }
    else if (!document.hidden) wakeScene();
  });
}

const PALETTE = {
  light: { wall: 0xd9c29a, wallLow: 0x6b4428, floor: 0x8a5a34, floorAlt: 0x7a4d2b, wood: 0x6e4526, walnut: 0x5a3620, cork: 0xc9975a, curtain: 0x5e2f3a, rug: 0x6d3a3a },
  dark: { wall: 0x2b3140, wallLow: 0x3e2b1e, floor: 0x4a3424, floorAlt: 0x3e2b1e, wood: 0x4e321e, walnut: 0x452a18, cork: 0x9a7044, curtain: 0x3e2230, rug: 0x4a2a2e },
};
const P = () => PALETTE[theme === 'dark' ? 'dark' : 'light'];

function applyTheme3D() {
  if (!webglReady) return;
  const dark = theme === 'dark';
  scene.background = new THREE.Color(dark ? 0x121722 : 0xe9dcc0);
  scene.fog = new THREE.Fog(dark ? 0x121722 : 0xe9dcc0, 34, 80);
  hemi.intensity = dark ? 0.5 : 1.0;
  keyLight.intensity = dark ? 0.8 : 1.8;
  rimLight.intensity = dark ? 0.7 : 0.4;
  lampLight.intensity = dark ? 40 : 22;
  buildEnvironment();
  buildDesk();
  builtKey = '';
  refreshScene(false);
}

/* ---------- textures ---------- */
function woodTexture(base, alt, rows = 9) {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < rows; r += 1) {
      const y = (r * h) / rows;
      ctx.fillStyle = r % 2 ? alt : base;
      ctx.fillRect(0, y, w, h / rows);
      ctx.strokeStyle = 'rgba(40,22,10,0.35)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      const off = (r % 3) * w * 0.3;
      ctx.beginPath(); ctx.moveTo(off, y); ctx.lineTo(off, y + h / rows); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(off + w * 0.55, y); ctx.lineTo(off + w * 0.55, y + h / rows); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,220,170,0.06)'; ctx.lineWidth = 1;
      for (let k = 0; k < 6; k += 1) { const yy = y + 4 + k * (h / rows / 7); ctx.beginPath(); ctx.moveTo(0, yy); ctx.bezierCurveTo(w * 0.3, yy + 3, w * 0.6, yy - 3, w, yy + 1); ctx.stroke(); }
    }
  }, 512, 512);
}
function corkTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#' + P().cork.toString(16).padStart(6, '0'); ctx.fillRect(0, 0, w, h);
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 2600; i += 1) {
      const x = rnd() * w, y = rnd() * h, r = 1 + rnd() * 4;
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(90,55,25,0.18)' : 'rgba(255,225,170,0.2)';
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.7, rnd() * 3, 0, Math.PI * 2); ctx.fill();
    }
  }, 512, 512);
}

/* ---------- environment: walnut detective study ---------- */
const ROOM = { boardZ: -6.2 };
function buildEnvironment() {
  if (!webglReady) return;
  disposeGroup(groups.env);
  const p = P();
  const floorTex = woodTexture('#' + p.floor.toString(16).padStart(6, '0'), '#' + p.floorAlt.toString(16).padStart(6, '0'));
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(3, 3);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), std(0xffffff, { map: floorTex, roughness: 0.55 }));
  floor.rotation.x = -Math.PI / 2;
  groups.env.add(floor);
  // rug
  const rug = new THREE.Mesh(new RoundedBoxGeometry(13, 0.04, 7.5, 2, 0.02), std(p.rug, { roughness: 0.95 }));
  rug.position.set(-0.6, 0.02, -0.6);
  groups.env.add(rug);
  const rugIn = new THREE.Mesh(new RoundedBoxGeometry(11.8, 0.045, 6.4, 2, 0.02), std(p.rug, { roughness: 0.95 }));
  rugIn.position.set(-0.6, 0.022, -0.6);
  groups.env.add(rugIn);
  const rugTrim = new THREE.Mesh(new RoundedBoxGeometry(12.3, 0.05, 6.9, 2, 0.02), std(0xb8924f, { roughness: 0.8 }));
  rugTrim.position.set(-0.6, 0.021, -0.6);
  groups.env.add(rugTrim);

  // back wall with wood paneling
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 22), std(p.wall, { roughness: 0.9 }));
  wall.position.set(0, 11, -8.2);
  groups.env.add(wall);
  const panelTex = woodTexture('#' + p.wallLow.toString(16).padStart(6, '0'), '#' + p.wood.toString(16).padStart(6, '0'), 1);
  const wainscot = new THREE.Mesh(new THREE.BoxGeometry(60, 3.2, 0.12), std(0xffffff, { map: panelTex, roughness: 0.6 }));
  wainscot.position.set(0, 1.6, -8.12);
  groups.env.add(wainscot);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(60, 0.16, 0.22), std(p.wood, { roughness: 0.45 }));
  rail.position.set(0, 3.25, -8.08);
  groups.env.add(rail);
  for (let x = -18; x <= 18; x += 3) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.0, 0.04), std(0x2e1c10, { roughness: 0.7 }));
    strip.position.set(x, 1.6, -8.05);
    groups.env.add(strip);
  }
  // left wall
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(40, 22), std(p.wall, { roughness: 0.9 }));
  leftWall.rotation.y = Math.PI / 2; leftWall.position.set(-14, 11, 0);
  groups.env.add(leftWall);
  // window with night/day glow on left part of back wall
  const win = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.2, 0.16), std(p.wood, { roughness: 0.5 }));
  win.add(frame);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 3.8), new THREE.MeshBasicMaterial({ color: theme === 'dark' ? 0x1d2d52 : 0xbfe0f2 }));
  glass.position.z = 0.09; win.add(glass);
  const mull1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.8, 0.06), std(p.wood)); mull1.position.z = 0.1; win.add(mull1);
  const mull2 = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 0.06), std(p.wood)); mull2.position.z = 0.1; win.add(mull2);
  if (theme === 'dark') {
    const moon = new THREE.Mesh(new THREE.CircleGeometry(0.38, 24), new THREE.MeshBasicMaterial({ color: 0xf4ecc8 }));
    moon.position.set(0.7, 1.0, 0.1); win.add(moon);
  }
  win.position.set(-9.6, 6.2, -8.08);
  groups.env.add(win);
  // bookshelf on the right
  const shelf = new THREE.Group();
  const shelfWood = std(p.walnut, { roughness: 0.55 });
  const back = new THREE.Mesh(new THREE.BoxGeometry(4.2, 7.2, 0.1), std(0x2a1a10)); back.position.set(0, 3.6, -0.45); shelf.add(back);
  [-2.1, 2.1].forEach((x) => { const s = new THREE.Mesh(new THREE.BoxGeometry(0.16, 7.2, 1.0), shelfWood); s.position.set(x, 3.6, 0); shelf.add(s); });
  const colors = [0x8c3b2e, 0x2f5d50, 0x314a78, 0xb08a3e, 0x6b3f6b, 0x9a5a2a, 0x3d6b3a];
  for (let r = 0; r <= 4; r += 1) {
    const y = 0.1 + r * 1.7;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 1.0), shelfWood); plank.position.set(0, y, 0); shelf.add(plank);
    if (r === 4) break;
    let x = -1.9;
    let k = 0;
    while (x < 1.7) {
      const bw = 0.22 + ((r * 7 + k * 3) % 4) * 0.05;
      const bh = 1.1 + ((r * 3 + k) % 3) * 0.15;
      const book = new THREE.Mesh(new RoundedBoxGeometry(bw, bh, 0.7, 1, 0.02), std(colors[(r * 5 + k) % colors.length], { roughness: 0.7 }));
      book.position.set(x + bw / 2, y + 0.06 + bh / 2, 0.05);
      if (k === 5 && r % 2) { book.rotation.z = -0.18; book.position.x += 0.1; }
      shelf.add(book);
      const band = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.8, 0.05, 0.02), brass());
      band.position.set(book.position.x, y + 0.3, 0.41); shelf.add(band);
      x += bw + 0.04 + (k === 5 && r % 2 ? 0.2 : 0);
      k += 1;
    }
  }
  const crown = new THREE.Mesh(new RoundedBoxGeometry(4.5, 0.25, 1.1, 2, 0.05), shelfWood); crown.position.set(0, 7.3, 0); shelf.add(crown);
  shelf.position.set(8.6, 0, -7.6);
  groups.env.add(shelf);
  // framed pictures
  [[-5.9, 8.3], [4.9, 8.4]].forEach(([x, y], i) => {
    const fr = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.4, 0.08), brass()); fr.position.set(x, y, -8.1); groups.env.add(fr);
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.15), std(i ? 0x5d6f5a : 0x6b5a48, { roughness: 0.9 })); pic.position.set(x, y, -8.05); groups.env.add(pic);
  });
}

/* ---------- desk & props ---------- */
const DESK_TOP = 1.62;
let deskParts = {};
function buildDesk() {
  if (!webglReady) return;
  disposeGroup(groups.desk);
  const p = P();
  const wood = std(p.walnut, { roughness: 0.42 });
  const topTex = woodTexture('#' + p.walnut.toString(16).padStart(6, '0'), '#' + (p.wood).toString(16).padStart(6, '0'), 3);
  const top = new THREE.Mesh(new RoundedBoxGeometry(13.2, 0.22, 4.4, 3, 0.06), std(0xffffff, { map: topTex, roughness: 0.38 }));
  top.position.set(-0.6, DESK_TOP - 0.11, -0.9);
  groups.desk.add(top);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.5, 3.9), wood);
  apron.position.set(-0.6, DESK_TOP - 0.47, -0.9);
  groups.desk.add(apron);
  [[-6.6, -2.7], [5.4, -2.7], [-6.6, 0.9], [5.4, 0.9]].forEach(([x, z]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, DESK_TOP - 0.22, 12), wood);
    leg.position.set(x, (DESK_TOP - 0.22) / 2, z);
    groups.desk.add(leg);
  });
  // drawers with brass handles
  [-4.6, 3.4].forEach((x) => {
    const dr = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.36, 0.06, 2, 0.02), std(p.wood, { roughness: 0.45 }));
    dr.position.set(x, DESK_TOP - 0.47, 1.06); groups.desk.add(dr);
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 8, 16, Math.PI), brass());
    h.rotation.z = Math.PI; h.position.set(x, DESK_TOP - 0.45, 1.1); groups.desk.add(h);
  });
  // leather desk blotter
  const blot = new THREE.Mesh(new RoundedBoxGeometry(4.6, 0.03, 2.6, 2, 0.01), std(0x2f4a3c, { roughness: 0.8 }));
  blot.position.set(-0.4, DESK_TOP + 0.015, -0.6); groups.desk.add(blot);

  // brass banker's lamp (left)
  const lamp = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.1, 24), brass()); base.position.y = 0.05; lamp.add(base);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.5, 12), brass()); stem.position.y = 0.8; lamp.add(stem);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.62, 0.42, 24, 1, true, 0, Math.PI), std(0x1f6b45, { roughness: 0.25, side: THREE.DoubleSide }));
  shade.rotation.z = Math.PI / 2; shade.rotation.y = Math.PI / 2; shade.position.set(0.25, 1.62, 0); lamp.add(shade);
  const shadeTop = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), brass()); shadeTop.position.set(0.0, 1.66, 0); lamp.add(shadeTop);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe2a0 }));
  bulb.position.set(0.3, 1.5, 0); lamp.add(bulb);
  lamp.position.set(-6.2, DESK_TOP, -1.9);
  groups.desk.add(lamp);
  lampLight.position.set(-5.8, DESK_TOP + 1.45, -1.6);

  // magnifying glass lying on desk
  const mag = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 10, 32), brass()); ring.rotation.x = Math.PI / 2; mag.add(ring);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.03, 32), new THREE.MeshPhysicalMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.35, roughness: 0.05 }));
  mag.add(lens);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.9, 12), std(0x3a2214, { roughness: 0.4 }));
  handle.rotation.x = Math.PI / 2; handle.position.set(0, 0, 0.85); mag.add(handle);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 12), brass()); collar.rotation.x = Math.PI / 2; collar.position.set(0, 0, 0.46); mag.add(collar);
  mag.rotation.y = -0.5;
  mag.position.set(-4.6, DESK_TOP + 0.06, 0.35);
  groups.desk.add(mag);

  // case folders stack (right)
  [0xcaa46a, 0xb98f55, 0xd8b57c].forEach((c, i) => {
    const f = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.06, 1.1, 1, 0.01), std(c, { roughness: 0.85 }));
    f.position.set(4.6, DESK_TOP + 0.03 + i * 0.065, -1.9 + i * 0.05);
    f.rotation.y = (i - 1) * 0.12;
    groups.desk.add(f);
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.065, 0.16), std(c, { roughness: 0.85 }));
    tab.position.set(4.1 + i * 0.4, f.position.y, f.position.z - 0.6); tab.rotation.y = f.rotation.y;
    groups.desk.add(tab);
  });

  // evidence tray
  const tray = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.08, 1.2, 2, 0.03), brass({ roughness: 0.4 }));
  tray.position.set(4.5, DESK_TOP + 0.04, 0.25); groups.desk.add(tray);
  const trayIn = new THREE.Mesh(new RoundedBoxGeometry(1.84, 0.06, 1.04, 2, 0.02), std(0x3b2a1c, { roughness: 0.7 }));
  trayIn.position.set(4.5, DESK_TOP + 0.07, 0.25); groups.desk.add(trayIn);

  // ink pad
  const pad = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.14, 0.5, 2, 0.03), std(0x2a2a30, { roughness: 0.5 }));
  pad.position.set(2.9, DESK_TOP + 0.07, 0.75); groups.desk.add(pad);
  const padInk = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.02, 0.38), std(0x9e1f2a, { roughness: 0.9 }));
  padInk.position.set(2.9, DESK_TOP + 0.15, 0.75); groups.desk.add(padInk);

  // brass stamp with wooden handle — slams on win
  const stamp = new THREE.Group();
  const sBase = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.16, 0.46, 2, 0.03), brass()); sBase.position.y = 0.08; stamp.add(sBase);
  const sNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.18, 12), brass()); sNeck.position.y = 0.25; stamp.add(sNeck);
  const sHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.42, 16), std(0x4a2a16, { roughness: 0.35 })); sHandle.position.y = 0.54; stamp.add(sHandle);
  const sKnob = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 10), std(0x4a2a16, { roughness: 0.35 })); sKnob.position.y = 0.78; stamp.add(sKnob);
  stamp.position.set(2.9, DESK_TOP, -0.05);
  groups.desk.add(stamp);

  // pen holder
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.5, 16), std(0x2d3b36, { roughness: 0.4 }));
  cup.position.set(-3.3, DESK_TOP + 0.25, -2.2); groups.desk.add(cup);
  [[0xe0b040, 0.1], [0xb03030, -0.08], [0x2c2c2c, 0.02]].forEach(([c, dx], i) => {
    const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 8), std(c, { roughness: 0.3 }));
    pen.position.set(-3.3 + dx, DESK_TOP + 0.8, -2.2 + (i - 1) * 0.06); pen.rotation.z = dx * 1.2; groups.desk.add(pen);
  });

  deskParts = { stamp, tray };
  buildSuspects();
  buildEvidence();
}

/* ---------- suspect standees ---------- */
let suspectParts = [];
function portraitTexture(person, opts = {}) {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = opts.bg || '#fbf3df'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#b8893f'; ctx.lineWidth = 10; ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.font = '150px ' + EMOJI_FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(person.emoji, w / 2, h * 0.42);
    ctx.fillStyle = '#3a2a1a';
    const name = tx(person.name);
    fitText(ctx, name, w - 40, 46, 800);
    ctx.fillText(name, w / 2, h * 0.82);
  }, 256, 320);
}
function buildSuspects() {
  suspectParts.forEach((sp) => { groups.desk.remove(sp.group); disposeGroup(sp.group); });
  suspectParts = [];
  const c = activeCase();
  const n = c.people.length;
  const span = Math.min(6.2, n * 1.55);
  c.people.forEach((person, i) => {
    const g = new THREE.Group();
    const x = -0.5 - span / 2 + (span / n) * (i + 0.5);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.58, 0.14, 24), std(0x3a2416, { roughness: 0.4 }));
    base.position.y = 0.07; g.add(base);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.03, 8, 24), brass()); rim.rotation.x = Math.PI / 2; rim.position.y = 0.14; g.add(rim);
    const card = new THREE.Mesh(new RoundedBoxGeometry(0.92, 1.16, 0.06, 2, 0.02), std(0xffffff, { map: portraitTexture(person), roughness: 0.7 }));
    card.position.set(0, 0.74, 0); card.rotation.x = -0.08; g.add(card);
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.6, 0.4), std(0x3a2416)); stand.position.set(0, 0.4, -0.2); stand.rotation.x = -0.3; g.add(stand);
    // solved badge (✅) and glow ring
    const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeCanvasTexture((ctx, w, h) => { ctx.font = '180px ' + EMOJI_FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✅', w / 2, h / 2); }, 200, 200), transparent: true, depthTest: false }));
    badge.scale.set(0.42, 0.42, 1); badge.position.set(0.38, 1.28, 0.1); badge.visible = false; badge.renderOrder = 20; g.add(badge);
    const glow = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 8, 32), new THREE.MeshBasicMaterial({ color: 0x4fd08a, transparent: true, opacity: 0.9 }));
    glow.rotation.x = Math.PI / 2; glow.position.y = 0.16; glow.visible = false; g.add(glow);
    // result chips above: assigned values
    const chip = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false }));
    chip.scale.set(0.95, 0.31, 1); chip.position.set(0, 1.66, 0.05); chip.visible = false; chip.renderOrder = 21; g.add(chip);
    g.position.set(x, DESK_TOP, 0.55);
    g.traverse((o) => { o.userData.person = person.id; });
    groups.desk.add(g);
    suspectParts.push({ id: person.id, group: g, card, badge, glow, chip });
  });
}

/* ---------- evidence props per case ---------- */
function emojiMesh(emoji, size = 0.5) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeCanvasTexture((ctx, w, h) => { ctx.font = Math.floor(w * 0.8) + 'px ' + EMOJI_FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(emoji, w / 2, h / 2 + w * 0.04); }, 160, 160), transparent: true }));
  s.scale.set(size, size, 1);
  return s;
}
function buildEvidence() {
  if (deskParts.evidence) groups.desk.remove(deskParts.evidence);
  const g = new THREE.Group();
  const c = activeCase();
  const items = [c.icon, ...c.dims.map((d) => d.emoji)];
  items.slice(0, 3).forEach((e, i) => {
    const s = emojiMesh(e, 0.46);
    s.position.set(4.0 + i * 0.5, DESK_TOP + 0.34, 0.25);
    g.add(s);
  });
  deskParts.evidence = g;
  groups.desk.add(g);
}


/* ---------- corkboard with logic grids & clue cards ---------- */
const boardParts = { cells: [], cards: [], pickables: [], layout: null, stamp: null, root: null };
let builtKey = '';

const BOARD = { w: 12.4, h: 7.0, cx: -0.9, cy: 5.35, z: -6.0 };

function pinMesh(color) {
  const g = new THREE.Group();
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), std(color, { roughness: 0.3 }));
  head.position.z = 0.07; g.add(head);
  const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.1, 6), std(0xcccccc, { metalness: 0.8, roughness: 0.3 }));
  needle.rotation.x = Math.PI / 2; needle.position.z = 0.02; g.add(needle);
  return g;
}
const PIN_COLORS = [0xd23b3b, 0x2f6fd6, 0xe0b020, 0x2f9e5a, 0x8e44ad, 0xe07b2a];

function sheetTexture(c, d, view) {
  const cols = d.values.length;
  const rows = c.people.length;
  const W = 640, H = Math.round(640 * ((rows + 1.05) / (cols + 1.25)));
  const tex = makeCanvasTexture((ctx) => {
    ctx.fillStyle = '#fbf6e8'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(120,90,50,0.25)'; ctx.lineWidth = 4; ctx.strokeRect(4, 4, W - 8, H - 8);
    const left = W * (1.25 / (cols + 1.25));
    const top = H * (1.05 / (rows + 1.05));
    const cw = (W - left) / cols;
    const ch = (H - top) / rows;
    // title band
    ctx.fillStyle = '#6b4428';
    ctx.font = '800 40px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(d.emoji + ' ' + tx(d.name), 18, top * 0.5);
    // column headers
    d.values.forEach((val, j) => {
      const x = left + cw * (j + 0.5);
      ctx.font = '46px ' + EMOJI_FONT; ctx.textAlign = 'center';
      ctx.fillText(val.emoji, x, top * 0.36);
      ctx.fillStyle = '#4a3520';
      fitText(ctx, tx(val.name), cw - 8, 30, 700);
      ctx.fillText(tx(val.name), x, top * 0.78);
    });
    // row headers
    c.people.forEach((p0, i) => {
      const y = top + ch * (i + 0.5);
      ctx.font = '52px ' + EMOJI_FONT; ctx.textAlign = 'center';
      ctx.fillText(p0.emoji, left * 0.5, y - ch * 0.16);
      ctx.fillStyle = '#4a3520';
      fitText(ctx, tx(p0.name), left - 10, 30, 700);
      ctx.fillText(tx(p0.name), left * 0.5, y + ch * 0.28);
    });
    // cells
    for (let i = 0; i < rows; i += 1) {
      for (let j = 0; j < cols; j += 1) {
        const x = left + cw * j, y = top + ch * i;
        const p0 = c.people[i], val = d.values[j];
        const m = view.marks[key(p0.id, d.id, val.id)] || '';
        ctx.fillStyle = m === 'yes' ? 'rgba(88,190,120,0.22)' : m === 'no' ? 'rgba(210,80,70,0.10)' : (i + j) % 2 ? '#f6efdc' : '#fbf6e8';
        ctx.fillRect(x + 3, y + 3, cw - 6, ch - 6);
        ctx.strokeStyle = 'rgba(90,65,35,0.55)'; ctx.lineWidth = 3;
        ctx.strokeRect(x + 2, y + 2, cw - 4, ch - 4);
        if (m) {
          const auto = view.auto && view.auto[key(p0.id, d.id, val.id)];
          ctx.font = '900 ' + Math.floor(Math.min(cw, ch) * 0.62) + 'px ' + FONT;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = m === 'yes' ? (auto ? '#c8962a' : '#1f8a4c') : (auto ? '#b58a3a' : '#c0392b');
          ctx.fillText(m === 'yes' ? '✓' : '✕', x + cw / 2, y + ch / 2 + 2);
        }
        if (view.highlight && view.highlight.includes(key(p0.id, d.id, val.id))) {
          ctx.strokeStyle = '#f0a020'; ctx.lineWidth = 9;
          ctx.strokeRect(x + 6, y + 6, cw - 12, ch - 12);
        }
        if (view.fresh && view.fresh.includes(key(p0.id, d.id, val.id))) {
          ctx.strokeStyle = '#e0b020'; ctx.lineWidth = 8;
          ctx.setLineDash([14, 8]);
          ctx.strokeRect(x + 7, y + 7, cw - 14, ch - 14);
          ctx.setLineDash([]);
        }
      }
    }
  }, W, H);
  return { tex, aspect: W / H, left: 1.25 / (cols + 1.25), top: 1.05 / (rows + 1.05) };
}

function clueCardTexture(c, i, info) {
  const W = 420, H = 250;
  return makeCanvasTexture((ctx) => {
    ctx.fillStyle = info.lie ? '#f6d9d4' : info.used ? '#e9f3df' : info.active ? '#fff4cf' : '#fffaf0';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = info.lie ? '#c0392b' : info.active ? '#d99020' : 'rgba(120,90,50,0.35)';
    ctx.lineWidth = info.active || info.lie ? 12 : 6;
    if (info.lie) ctx.setLineDash([22, 12]);
    ctx.strokeRect(6, 6, W - 12, H - 12);
    ctx.setLineDash([]);
    ctx.fillStyle = '#9a6a2a'; ctx.font = '800 34px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText((lang === 'zh' ? '线索 ' : 'Clue ') + (i + 1), 26, 40);
    if (info.used) { ctx.fillStyle = '#1f8a4c'; ctx.textAlign = 'right'; ctx.fillText('✓ ' + T().clueDone, W - 26, 40); }
    if (info.lie) { ctx.fillStyle = '#c0392b'; ctx.textAlign = 'right'; ctx.fillText('✗ ' + (lang === 'zh' ? '假证词' : 'False'), W - 26, 40); }
    ctx.fillStyle = '#2f2418'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    const text = tx(c.clues[i].label);
    let fs = 40;
    ctx.font = '700 ' + fs + 'px ' + FONT;
    let lines = wrapText(ctx, text, W - 56, 5);
    while (lines.length > 3 && fs > 24) { fs -= 2; ctx.font = '700 ' + fs + 'px ' + FONT; lines = wrapText(ctx, text, W - 56, 6); }
    lines.forEach((ln, k) => ctx.fillText(ln, 28, 78 + k * (fs + 10)));
    if (info.used) {
      ctx.strokeStyle = 'rgba(31,138,76,0.55)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(24, H * 0.62); ctx.lineTo(W - 24, H * 0.62); ctx.stroke();
    }
  }, W, H);
}

function boardTitleTexture(c) {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#f3e3b8'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 6; ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = '#4a2e16'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const t = c.icon + '  ' + tx(c.title);
    fitText(ctx, t, w - 40, 60, 800);
    ctx.fillText(t, w / 2, h / 2 + 2);
  }, 900, 120);
}

function buildBoard(view) {
  disposeGroup(groups.board);
  boardParts.cells = []; boardParts.cards = []; boardParts.pickables = [];
  const c = view.case;
  const root = new THREE.Group();
  root.position.set(BOARD.cx, BOARD.cy, BOARD.z);
  groups.board.add(root);
  boardParts.root = root;
  // frame
  const frameMat = std(0x5a3620, { roughness: 0.45 });
  const frame = new THREE.Mesh(new RoundedBoxGeometry(BOARD.w + 0.5, BOARD.h + 0.5, 0.22, 2, 0.05), frameMat);
  frame.position.z = -0.08; root.add(frame);
  const brassTrim = new THREE.Mesh(new RoundedBoxGeometry(BOARD.w + 0.22, BOARD.h + 0.22, 0.2, 2, 0.04), brass({ roughness: 0.38 }));
  brassTrim.position.z = -0.04; root.add(brassTrim);
  const cork = new THREE.Mesh(new THREE.BoxGeometry(BOARD.w, BOARD.h, 0.16), std(0xffffff, { map: corkTexture(), roughness: 0.95 }));
  root.add(cork);
  // legs / easel posts down to floor behind desk
  [-BOARD.w / 2 + 0.6, BOARD.w / 2 - 0.6].forEach((x) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, BOARD.cy - BOARD.h / 2 + 0.2, 0.22), frameMat);
    post.position.set(x, -(BOARD.cy) / 2 - BOARD.h / 4 + 0.05, -0.1);
    root.add(post);
  });
  // title plate
  const title = new THREE.Mesh(new RoundedBoxGeometry(4.2, 0.56, 0.05, 2, 0.02), std(0xffffff, { map: boardTitleTexture(c), roughness: 0.8 }));
  title.position.set(0, BOARD.h / 2 - 0.36, 0.1);
  root.add(title);
  [-1.9, 1.9].forEach((dx) => { const pm = pinMesh(0xc9a03a); pm.position.set(dx, BOARD.h / 2 - 0.36, 0.13); root.add(pm); });

  // layout: grids on the left, clue cards on the right
  const nGrids = c.dims.length;
  const gridAreaW = nGrids === 1 ? 5.6 : 8.0;
  const clueAreaW = BOARD.w - gridAreaW - 0.6;
  const gridLeft = -BOARD.w / 2 + 0.3;
  const topY = BOARD.h / 2 - 0.8;
  const bottomY = -BOARD.h / 2 + 0.25;
  const availH = topY - bottomY;
  c.dims.forEach((d, gi) => {
    const { tex, aspect, left, top } = sheetTexture(c, d, view);
    const slotW = gridAreaW / nGrids - 0.25;
    let sw = slotW; let sh = sw / aspect;
    if (sh > availH) { sh = availH; sw = sh * aspect; }
    const cx = gridLeft + (gridAreaW / nGrids) * (gi + 0.5);
    const cy = (topY + bottomY) / 2 + (availH - sh) / 2 * 0.2;
    const sheet = new THREE.Mesh(new RoundedBoxGeometry(sw + 0.08, sh + 0.08, 0.03, 1, 0.01), std(0xf6efe0, { roughness: 0.9 }));
    sheet.position.set(cx, cy, 0.095); root.add(sheet);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }));
    face.position.set(cx, cy, 0.112); root.add(face);
    [[-sw / 2 + 0.12, sh / 2 - 0.1], [sw / 2 - 0.12, sh / 2 - 0.1]].forEach(([dx, dy], k) => { const pm = pinMesh(PIN_COLORS[(gi * 2 + k) % PIN_COLORS.length]); pm.position.set(cx + dx, cy + dy, 0.12); root.add(pm); });
    const cols = d.values.length, rows = c.people.length;
    const cw = (sw * (1 - left)) / cols;
    const ch = (sh * (1 - top)) / rows;
    c.people.forEach((p0, i) => d.values.forEach((val, j) => {
      const x = cx - sw / 2 + sw * left + cw * (j + 0.5);
      const y = cy + sh / 2 - sh * top - ch * (i + 0.5);
      const hit = new THREE.Mesh(new THREE.PlaneGeometry(cw, ch), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.set(x, y, 0.13);
      hit.userData.cell = { person: p0.id, dimId: d.id, val: val.id };
      root.add(hit);
      boardParts.cells.push({ key: key(p0.id, d.id, val.id), pos: new THREE.Vector3(x, y, 0.16), mesh: hit, person: p0.id, dimId: d.id, val: val.id });
      boardParts.pickables.push(hit);
    }));
  });

  // clue cards
  const n = c.clues.length;
  const cardsLeft = gridLeft + gridAreaW + 0.15;
  const cardsRight = BOARD.w / 2 - 0.25;
  const cardW = Math.min(3.4, cardsRight - cardsLeft);
  const gap = 0.12;
  const cardH = Math.min(1.55, (availH + 0.4 - gap * (n - 1)) / n);
  const totalH = cardH * n + gap * (n - 1);
  const startY = (topY + bottomY) / 2 + totalH / 2 - cardH / 2 + 0.1;
  c.clues.forEach((_, i) => {
    const info = view.cards[i] || {};
    const card = new THREE.Mesh(new RoundedBoxGeometry(cardW, cardH, 0.035, 1, 0.012), std(0xffffff, { map: clueCardTexture(c, i, info), roughness: 0.85 }));
    const x = (cardsLeft + cardsRight) / 2;
    const y = startY - i * (cardH + gap);
    card.position.set(x, y, 0.1 + (info.active ? 0.03 : 0));
    card.rotation.z = ((i % 3) - 1) * 0.015;
    card.userData.clue = i;
    root.add(card);
    const pm = pinMesh(info.lie ? 0x222222 : PIN_COLORS[i % PIN_COLORS.length]);
    pm.position.set(x, y + cardH / 2 - 0.1, 0.13);
    root.add(pm);
    boardParts.cards.push({ index: i, mesh: card, pin: new THREE.Vector3(x, y + cardH / 2 - 0.1, 0.2) });
    boardParts.pickables.push(card);
  });

  // closed stamp on board when solved
  if (view.solved) {
    const st = makeCanvasTexture((ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(190,40,40,0.9)'; ctx.lineWidth = 14; ctx.strokeRect(12, 12, w - 24, h - 24);
      ctx.fillStyle = 'rgba(190,40,40,0.9)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      fitText(ctx, lang === 'zh' ? '结 案' : 'CLOSED', w - 60, 110, 900);
      ctx.fillText(lang === 'zh' ? '结 案' : 'CLOSED', w / 2, h / 2 + 4);
    }, 420, 200);
    const stamp = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.15), new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false }));
    stamp.position.set(gridLeft + gridAreaW / 2, bottomY + 0.9, 0.2);
    stamp.rotation.z = -0.18;
    root.add(stamp);
    boardParts.stamp = stamp;
  }
}

/* ---------- strings ---------- */
function addString(a, b, color, dashed = false, sag = 0.25) {
  const mid = a.clone().lerp(b, 0.5);
  mid.z += sag + 0.15;
  mid.y -= sag * 0.6;
  const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
  if (!dashed) {
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.022, 6, false), std(color, { roughness: 0.7 }));
    groups.strings.add(tube);
  } else {
    const pts = curve.getPoints(40);
    for (let i = 0; i < pts.length - 1; i += 3) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, pts[i].distanceTo(pts[i + 1]) * 1.05, 5), std(color, { roughness: 0.7 }));
      seg.position.copy(pts[i].clone().lerp(pts[i + 1], 0.5));
      seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pts[i + 1].clone().sub(pts[i]).normalize());
      groups.strings.add(seg);
    }
  }
}
function worldOf(obj3d, local) { return obj3d.localToWorld(local.clone()); }
function cellWorld(k) {
  const cell = boardParts.cells.find((x) => x.key === k);
  if (!cell || !boardParts.root) return null;
  boardParts.root.updateMatrixWorld(true);
  return worldOf(boardParts.root, cell.pos);
}
function cardWorld(i) {
  const card = boardParts.cards[i];
  if (!card || !boardParts.root) return null;
  boardParts.root.updateMatrixWorld(true);
  return worldOf(boardParts.root, card.pin);
}

function clueForCell(c, person, dimId, val) {
  return c.clues.findIndex((cl, idx) => idx !== c.falseClue && cl.rules.some((r) => {
    if ((r.kind === 'is' || r.kind === 'not') && r.person === person && r.dimId === dimId && r.val === val) return true;
    if (r.kind === 'link') return (r.dimA === dimId && r.valA === val) || (r.dimB === dimId && r.valB === val);
    return false;
  }));
}

function buildStrings(view) {
  disposeGroup(groups.strings);
  if (!boardParts.root) return;
  const c = view.case;
  // link clues: gold strings between the ✅ of linked attributes (via the person's yes cells)
  c.clues.forEach((cl, i) => {
    if (i === c.falseClue) return;
    cl.rules.forEach((r) => {
      if (r.kind !== 'link') return;
      c.people.forEach((p0) => {
        const a = view.marks[key(p0.id, r.dimA, r.valA)] === 'yes';
        const b = view.marks[key(p0.id, r.dimB, r.valB)] === 'yes';
        if (a && b) {
          const pa = cellWorld(key(p0.id, r.dimA, r.valA));
          const pb = cellWorld(key(p0.id, r.dimB, r.valB));
          if (pa && pb) addString(pa, pb, r.neg ? 0x8e44ad : 0xd4a52a, false, 0.35);
        }
      });
    });
  });
  // red strings: ✅ cells to related clue card
  let n = 0;
  boardParts.cells.forEach((cell) => {
    if (view.marks[cell.key] !== 'yes') return;
    const ci = clueForCell(c, cell.person, cell.dimId, cell.val);
    if (ci < 0) return;
    const a = cellWorld(cell.key);
    const b = cardWorld(ci);
    if (a && b && n < 14) { addString(a, b, 0xc8282e, false, 0.2 + (n % 3) * 0.08); n += 1; }
  });
  // selected clue -> its pending targets: dashed light string
  if (view.selected >= 0 && view.targets) {
    const b = cardWorld(view.selected);
    view.targets.forEach((t) => {
      const a = cellWorld(key(t.person, t.dimId, t.val));
      if (a && b) addString(a, b, 0xf2c14e, true, 0.3);
    });
  }
}


/* ---------- animations ---------- */
function tween(duration, fn, done) {
  let t = 0;
  anims.push({ update(dt) { t += dt; const k = Math.min(1, t / duration); fn(k); if (k >= 1) { done?.(); return false; } return true; } });
  wakeScene();
}
function burst(pos, colors, count = 60) {
  if (reducedMotion || !webglReady) return;
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.02), new THREE.MeshBasicMaterial({ color: colors[i % colors.length], side: THREE.DoubleSide }));
    m.position.copy(pos);
    groups.fx.add(m);
    parts.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 7, 3 + Math.random() * 4, (Math.random() - 0.5) * 4), r: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6) });
  }
  let life = 0;
  anims.push({ update(dt) {
    life += dt;
    parts.forEach((p) => { p.v.y -= 6 * dt; p.m.position.addScaledVector(p.v, dt); p.m.rotation.x += p.r.x * dt; p.m.rotation.y += p.r.y * dt; });
    if (life > 2.4) { parts.forEach((p) => { groups.fx.remove(p.m); p.m.geometry.dispose(); p.m.material.dispose(); }); return false; }
    return true;
  } });
  wakeScene();
}
function celebrate() {
  if (!webglReady) return;
  burst(new THREE.Vector3(BOARD.cx, 6.5, -3.5), [0xffd36a, 0xff5a5a, 0x6fd0c0, 0xffffff, 0x7aa2ff]);
  sfx.win();
  if (deskParts.stamp) {
    const s = deskParts.stamp;
    const y0 = s.position.y;
    tween(0.9, (k) => {
      const kk = k < 0.5 ? k * 2 : (1 - k) * 2;
      s.position.y = y0 + (1 - kk) * 0.0 + (k < 0.5 ? k * 1.2 : (1 - k) * 1.2);
      s.rotation.z = Math.sin(k * Math.PI) * 0.2;
    }, () => { s.position.y = y0; s.rotation.z = 0; sfx.stamp(); });
  }
  const t0 = spotLight.intensity;
  tween(1.2, (k) => { spotLight.intensity = 60 * k; spotLight.target.position.set(BOARD.cx, 4.5, BOARD.z); spotLight.target.updateMatrixWorld(); });
  void t0;
}
function clearCelebration() { if (spotLight) { spotLight.intensity = 0; } }

/* ---------- camera ---------- */
const camAnim = { active: false, pos: new THREE.Vector3(), look: new THREE.Vector3() };
let camPreset = 'hero';
function presetPose(name) {
  const narrow = window.innerWidth < 960;
  const lift = narrow ? (demo.active ? 2.2 : 1.0) : 0;
  // 桌面端右侧有线索台面板，看向点右移让主体落在左侧可视区
  const bx = narrow ? 0 : 1.7;
  const tiny = window.innerWidth < 600;
  if (name === 'board') return { pos: [-0.9 + bx, 5.2 + lift * 0.3, tiny ? 13.5 : narrow ? 6.2 : 6.4], look: [-0.9 + bx, 5.1 - lift * 0.4, -6.0] };
  if (name === 'desk') return { pos: [-0.4 + bx * 0.8, 4.3 + lift * 0.3, narrow ? 6.6 : 6.0], look: [-0.5 + bx * 0.8, 2.0 - lift * 0.2, -0.6] };
  if (name === 'top') return { pos: [-0.8 + bx, narrow ? 17 : 13.5, 8.2], look: [-0.8 + bx, 1.2, -2.8] };
  return { pos: [(tiny ? -0.9 : narrow ? 0.4 : 1.0) + bx, 6.2 + lift * 0.2, narrow ? 14.2 : 12.6], look: [-0.9 + bx, 3.8 - lift * 0.6, -3.2] };
}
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
  camera.fov = narrow ? 58 : 42;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  setCameraPreset(camPreset, true);
  wakeScene();
}
function wakeScene() {
  if (!webglReady || document.hidden || rafId !== null) return;
  lastFrameTime = performance.now();
  rafId = requestAnimationFrame(renderLoop);
}
function renderLoop(now) {
  rafId = null;
  if (!webglReady || document.hidden) return;
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
  lastFrameTime = now;
  sceneClock += dt;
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
  const tx0 = controls.target.x, ty0 = controls.target.y;
  controls.update();
  if ((camera.position.x - px) ** 2 + (camera.position.y - py) ** 2 + (camera.position.z - pz) ** 2 > 1e-8 || Math.abs(controls.target.x - tx0) + Math.abs(controls.target.y - ty0) > 1e-4) moving = true;
  renderer.render(scene, camera);
  if (moving) rafId = requestAnimationFrame(renderLoop);
}

/* ---------- picking ---------- */
function rayFromEvent(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
  const ray = new THREE.Raycaster();
  ray.setFromCamera(ndc, camera);
  return ray;
}
function bindPointer() {
  const cv = renderer.domElement;
  let down = null;
  cv.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
  cv.addEventListener('pointerup', (e) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    if (moved > 6 || demo.active) return;
    const ray = rayFromEvent(e);
    const hit = ray.intersectObjects(boardParts.pickables, false)[0];
    if (hit) {
      const o = hit.object;
      if (o.userData.clue !== undefined) { onSelectClue(o.userData.clue); return; }
      if (o.userData.cell) { const c = o.userData.cell; onMarkCell(c.person, c.dimId, c.val); return; }
    }
    const sp = ray.intersectObjects(suspectParts.map((s) => s.group), true)[0];
    if (sp && sp.object.userData.person) onSuspectTap(sp.object.userData.person);
  });
  cv.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || demo.active) return;
    const ray = rayFromEvent(e);
    const hit = ray.intersectObjects(boardParts.pickables, false)[0] || ray.intersectObjects(suspectParts.map((s) => s.group), true)[0];
    cv.style.cursor = hit ? 'pointer' : '';
  });
}


/* ================= Maker helpers ================= */
const L2 = (zh, en) => ({ zh, en });
function makerClueLabel(cl) {
  const p = MAKER_PEOPLE[cl.person];
  const v = MAKER_VALUES.find((x) => x.id === cl.val);
  if (cl.kind === 'is') return L2(tx(p.name) + '喝了' + tx(v.name) + '。', p.name.en + ' drank ' + v.name.en.toLowerCase() + '.');
  return L2(tx(p.name) + '没有喝' + tx(v.name) + '。', p.name.en + ' did not drink ' + v.name.en.toLowerCase() + '.');
}
function buildMakerCase() {
  const pool = makerCluePool();
  const assign = MAKER_ASSIGNMENTS[maker.secret];
  const solution = {};
  MAKER_PEOPLE.forEach((p, i) => { solution[p.id] = { drink: assign[i] }; });
  const clues = maker.clues.map((id) => { const cl = pool.find((x) => x.id === id); return { label: makerClueLabel(cl), rules: [cl.kind === 'is' ? { kind: 'is', person: MAKER_PEOPLE[cl.person].id, dimId: 'drink', val: cl.val } : { kind: 'not', person: MAKER_PEOPLE[cl.person].id, dimId: 'drink', val: cl.val }] }; });
  return {
    icon: '✍️', size: 3, custom: true,
    title: T().makerCaseTitle ? L2('自制饮料案', 'Custom Drink Case') : L2('自制饮料案', 'Custom Drink Case'),
    brief: L2('朋友出的谜题：谁喝了什么？', 'A puzzle made by a friend: who drank what?'),
    people: MAKER_PEOPLE, dims: [{ id: 'drink', emoji: '🥤', name: L2('饮料', 'Drink'), values: MAKER_VALUES }],
    solution, clues,
    story: MAKER_PEOPLE.map((p, i) => { const v = MAKER_VALUES.find((x) => x.id === assign[i]); return L2(tx(p.name) + '喝的是' + tx(v.name) + '。', p.name.en + ' drank ' + v.name.en.toLowerCase() + '.'); }),
  };
}
let makerSlot = -1;
function installMakerCase() {
  const c = buildMakerCase();
  if (makerSlot < 0) { CASES.push(c); makerSlot = CASES.length - 1; } else CASES[makerSlot] = c;
  makerCase = c;
  return makerSlot;
}

/* ================= View model for the board ================= */
let lastAuto = {};
function computeView() {
  const c = activeCase();
  if (mode === 'replay' && !demo.active) {
    const chain = replay.chain;
    const idx = replay.step - 1;
    const marks = idx >= 0 ? chain[idx].marks : {};
    const step = idx >= 0 ? chain[idx] : null;
    const fresh = step ? step.changed.filter((e) => !step.events.some((d) => d.person === e.person && d.dimId === e.dimId && d.val === e.val)).map((e) => key(e.person, e.dimId, e.val)) : [];
    const cards = c.clues.map((_, i) => ({ used: chain.slice(0, replay.step).some((s) => s.clue === i && !s.liar), active: step ? step.clue === i : false, lie: !!(step && step.liar && step.clue === i) }));
    return { case: c, marks, auto: {}, cards, selected: -1, targets: [], fresh, solved: replay.step >= chain.length && chain.length > 0, highlight: [] };
  }
  const guide = guideState(state);
  const cards = c.clues.map((cl, i) => ({ used: clueDone(state, i), active: i === state.hintClue && !state.won, lie: state.falsePick === i && c.liar && i === c.falseClue }));
  const targets = guide.canMark && state.hintClue >= 0 && c.clues[state.hintClue] ? pendingDirectTargets(state, c.clues[state.hintClue]) : [];
  return { case: c, marks: state.marks, auto: lastAuto, cards, selected: state.won ? -1 : state.hintClue, targets, fresh: [], solved: state.won, highlight: targets.map((t) => key(t.person, t.dimId, t.val)) };
}

function refreshScene() {
  if (!webglReady) return;
  const view = computeView();
  const bk = JSON.stringify([state.caseIndex, makerCase ? 'm' : 'c', mode === 'maker' ? 'mk' + maker.secret : '', lang, theme]);
  if (bk !== builtKey) {
    builtKey = bk;
    buildSuspects();
    buildEvidence();
  }
  buildBoard(view);
  buildStrings(view);
  updateSuspects(view);
  wakeScene();
}

function updateSuspects(view) {
  const c = view.case;
  suspectParts.forEach((sp) => {
    const person = c.people.find((p) => p.id === sp.id);
    if (!person) return;
    const solvedAll = c.dims.every((d) => view.marks[key(person.id, d.id, c.solution[person.id][d.id])] === 'yes');
    sp.badge.visible = solvedAll;
    sp.glow.visible = solvedAll;
    if (solvedAll) {
      const chips = c.dims.map((d) => d.values.find((v) => v.id === c.solution[person.id][d.id]));
      const tex = makeCanvasTexture((ctx, w, h) => {
        ctx.fillStyle = 'rgba(255,250,238,0.95)'; ctx.strokeStyle = '#2f9e5a'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.roundRect(6, 6, w - 12, h - 12, 24); ctx.fill(); ctx.stroke();
        ctx.font = '52px ' + EMOJI_FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const label = chips.map((v) => v.emoji).join(' ');
        ctx.fillText(label, w / 2, h / 2 + 2);
      }, 300, 90);
      if (sp.chip.material.map) sp.chip.material.map.dispose();
      sp.chip.material.map = tex; sp.chip.material.needsUpdate = true;
      sp.chip.visible = true;
    } else sp.chip.visible = false;
  });
}

/* ================= UI ================= */
const starsText = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
function targetLabel(c, t) {
  const person = c.people.find((x) => x.id === t.person);
  const d = c.dims.find((x) => x.id === t.dimId);
  const v = d?.values.find((x) => x.id === t.val);
  return '「' + (person?.emoji || '') + tx(person?.name) + ' × ' + (v?.emoji || '') + tx(v?.name) + '」';
}
function pinLabel(m) { return m === 'yes' ? '✅ ' + T().pinYes : '❌ ' + T().pinNo; }
function guideMessage(g) {
  const d = T(); const c = activeCase();
  if (g.code === 'liar') return d.guideLiar;
  if (g.code === 'start') return d.guideStart;
  if (g.code === 'done') return d.guideDone;
  const cl = c.clues[state.hintClue] || c.clues[0] || { label: { zh: '', en: '' } };
  if (g.code === 'link') return d.guideLink(tx(cl.label));
  return d.guidePin(tx(cl.label), g.targets.map((t) => targetLabel(c, t)).join(lang === 'zh' ? '、' : ' or '), pinLabel(g.targets[0].mark));
}
function flashTip(msg, kind = '') {
  tipOverride = { msg, kind };
  els.tip.classList.remove('wiggle'); void els.tip.offsetWidth; els.tip.classList.add('wiggle');
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => { tipOverride = null; renderUI(); }, 2200);
  renderUI();
}

function renderUI() {
  const d = T();
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.documentElement.dataset.theme = theme;
  document.title = d.doc;
  $$('[data-t]').forEach((n) => { const v = d[n.dataset.t]; if (typeof v === 'string') n.textContent = v; });
  els.langBtn.textContent = lang === 'zh' ? 'EN' : '中';
  els.themeBtn.textContent = theme === 'light' ? '🌙' : '☀️';
  els.soundBtn.textContent = soundOn ? '🔊' : '🔇';
  els.soundBtn.setAttribute('aria-pressed', String(!soundOn));
  els.demoBtn.classList.toggle('is-active', demo.active);
  $$('#modeStrip .mode-pill').forEach((b) => b.classList.toggle('is-active', b.dataset.mode === mode));
  els.caseBody.hidden = mode !== 'case';
  els.replayBody.hidden = mode !== 'replay';
  els.makerBody.hidden = mode !== 'maker';

  const c = activeCase();
  const pr = progress(state);
  const bestStars = stars[state.caseIndex] || 0;
  els.hudCase.textContent = c.icon + ' ' + tx(c.title);
  els.caseTitle.textContent = c.icon + ' ' + tx(c.title);
  els.caseBrief.textContent = tx(c.brief);
  els.missionLabel.textContent = makerCase && mode === 'case' ? d.makerFile : mode === 'replay' ? d.replayFile : d.caseFile;
  if (mode === 'replay') {
    els.hudProgress.textContent = replay.step + '/' + replay.chain.length;
    els.progressText.textContent = replay.step + '/' + replay.chain.length;
  } else {
    els.hudProgress.textContent = pr.cluesDone + '/' + pr.cluesTotal;
    els.progressText.textContent = pr.cluesDone + '/' + pr.cluesTotal;
  }
  const liveStars = starsFor(hintsUsed);
  els.hudStars.textContent = (bestStars ? starsText(bestStars) : starsText(liveStars)) + ' · ×' + state.hintsLeft;
  els.hintBtn.textContent = d.hintBtn(state.hintsLeft);

  // case tabs
  els.caseTabs.innerHTML = CASES.slice(0, 6).map((ca, i) => '<button class="case-tab' + (!makerCase && i === state.caseIndex ? ' is-on' : '') + '" type="button" data-case="' + i + '" aria-label="case ' + (i + 1) + '">' + ca.icon + '</button>').join('')
    + (makerCase ? '<button class="case-tab is-on" type="button" data-case="maker" aria-label="custom case">✍️</button>' : '');

  // guide
  const guide = guideState(state);
  els.guideStep.textContent = state.won ? '✓' : guide.step;
  els.guideText.textContent = state.won ? d.solvedTip : guideMessage(guide);
  els.guide.classList.toggle('is-ready', guide.canMark);
  els.markTools.forEach((b) => {
    const on = b.dataset.markMode === state.markMode;
    b.classList.toggle('on', on);
    b.disabled = !guide.canMark || state.won || mode !== 'case';
    b.setAttribute('aria-pressed', String(on));
  });
  if (tipOverride) {
    els.tip.textContent = tipOverride.msg;
    els.tip.classList.toggle('is-warn', tipOverride.kind === 'warn');
    els.tip.classList.toggle('is-good', tipOverride.kind === 'good');
  } else {
    els.tip.classList.remove('is-warn', 'is-good');
    els.tip.textContent = state.won ? d.solvedTip : d.progressTip(pr.cluesDone, pr.cluesTotal);
  }

  // clues
  const canAccuse = c.liar && pr.nonFalseDone === pr.nonFalseTotal;
  els.clueList.innerHTML = c.clues.map((cl, i) => {
    const used = clueDone(state, i);
    const cls = ['clue'];
    if (i === state.hintClue && !state.won) cls.push('active');
    if (i === state.hintClue && !used && !state.won) cls.push('hint');
    if (used) cls.push('used');
    if (state.falsePick === i) cls.push('falsePick');
    let st = '';
    if (used) st = d.clueDone;
    else if (c.liar && i === c.falseClue && canAccuse) st = d.falseReady;
    else if (i === state.hintClue && cl.rules.some((r) => r.kind === 'link') && !pendingDirectTargets(state, cl).length) st = d.clueLink;
    else if (i === state.hintClue && !state.won) st = d.clueActive;
    const fb = c.liar ? '<button class="falseBtn' + (state.falsePick === i ? ' is-picked' : '') + '" type="button" data-false="' + i + '"' + (!canAccuse || state.won ? ' hidden' : '') + '>' + (state.falsePick === i ? d.falsePicked : d.falseAsk) + '</button>' : '';
    return '<article class="' + cls.join(' ') + '" data-clue="' + i + '"><button class="clue__select" type="button" data-select-clue="' + i + '" aria-pressed="' + (i === state.hintClue) + '"><span class="clue__num">' + (i + 1) + '</span><span class="clue__copy">' + tx(cl.label) + '</span><span class="clue__state">' + st + '</span></button>' + fb + '</article>';
  }).join('');

  if (mode === 'replay') renderReplay();
  if (mode === 'maker') renderMaker();
}

function renderReplay() {
  const d = T(); const c = activeCase();
  const n = replay.chain.length;
  els.replaySteps.innerHTML = Array.from({ length: n + 1 }, (_, i) => '<button class="replay-step' + (i === replay.step ? ' is-active' : i < replay.step ? ' is-done' : '') + '" type="button" data-replay="' + i + '">' + i + '</button>').join('');
  if (replay.step === 0) els.replayText.textContent = d.replayStart;
  else {
    const s = replay.chain[replay.step - 1];
    if (s.liar) els.replayText.textContent = d.replayLie(tx(c.clues[s.clue].label));
    else els.replayText.textContent = d.replayStep(replay.step, tx(c.clues[s.clue].label), s.changed.length) + (replay.step === n ? ' ' + d.replayEnd : '');
  }
  els.replayPrevBtn.disabled = replay.step === 0;
  els.replayNextBtn.disabled = replay.step >= n;
  els.replayPlayBtn.innerHTML = replay.playing ? '⏸ <span>' + d.replayPause + '</span>' : '▶ <span>' + d.replayPlay + '</span>';
}

function renderMaker() {
  const d = T();
  const assign = MAKER_ASSIGNMENTS[maker.secret];
  els.makerPeople.innerHTML = MAKER_PEOPLE.map((p, i) => '<div class="maker-person"><span style="font-size:22px">' + p.emoji + '</span><b>' + tx(p.name) + '</b>'
    + MAKER_VALUES.map((v) => '<button class="maker-cup' + (assign[i] === v.id ? ' is-on' : '') + '" type="button" data-maker-person="' + i + '" data-maker-val="' + v.id + '" title="' + tx(v.name) + '">' + v.emoji + '</button>').join('') + '</div>').join('');
  const pool = makerCluePool();
  els.makerPool.innerHTML = pool.map((cl) => {
    const on = maker.clues.includes(cl.id);
    const bad = on && !makerClueHolds(cl, assign);
    const label = makerClueLabel(cl);
    return '<button class="maker-clue' + (on ? ' is-on' : '') + (bad ? ' is-bad' : '') + '" type="button" data-maker-clue="' + cl.id + '" aria-pressed="' + on + '">' + tx(label) + '</button>';
  }).join('');
  const verdict = makerVerdict(maker.secret, maker.clues);
  els.makerCount.textContent = String(verdict.count);
  els.makerVerdict.textContent = verdict.code === 'empty' ? d.makerEmpty : verdict.code === 'unique' ? d.makerUnique : verdict.code === 'contradiction' ? d.makerContra : d.makerAmbiguous(verdict.count);
  els.makerPlayBtn.disabled = verdict.code !== 'unique';
}

/* ================= Actions ================= */
function hideModal() { modalOpen = false; els.modal.hidden = true; clearTimeout(modalTimer); }
function showWin() {
  const c = activeCase();
  els.story.innerHTML = c.story.map((s) => '<p>' + tx(s) + '</p>').join('');
  els.winEmoji.textContent = c.icon;
  const st = starsFor(hintsUsed);
  if (!makerCase) { stars[state.caseIndex] = Math.max(stars[state.caseIndex] || 0, st); persist(); }
  els.winStars.textContent = starsText(st);
  els.modal.hidden = false;
  modalOpen = true;
  renderUI();
}
function afterWin() {
  if (!state.won) return;
  celebrate();
  clearTimeout(modalTimer);
  modalTimer = setTimeout(() => { if (state.won && !demo.active) showWin(); refreshScene(); }, 1100);
  refreshScene();
}

function onSelectClue(i) {
  if (mode !== 'case' || demo.active) return;
  if (state.won) return;
  state = selectClue(state, i);
  sfx.card();
  renderUI(); refreshScene();
}
function onMarkCell(person, dimId, val) {
  if (mode !== 'case' || demo.active || state.won) return;
  const d = T(); const c = activeCase();
  const r = markCell(state, person, dimId, val);
  state = r.state;
  if (r.result === 'ok') {
    (r.auto || []).forEach((e) => { lastAuto[key(e.person, e.dimId, e.val)] = true; });
    if (r.mark === 'yes') sfx.yes(); else sfx.pin();
    if (r.auto && r.auto.length) setTimeout(() => sfx.auto(), 160);
    renderUI(); refreshScene();
    if (r.completed && !state.won) flashTip(d.guideDone, 'good');
    if (state.won) afterWin();
    window.cool?.track?.('pin', { case: state.caseIndex, mark: r.mark });
  } else if (r.result === 'wrongCell') {
    sfx.bad(); flashTip(d.wrongCell(r.targets.map((t) => targetLabel(c, t)).join(lang === 'zh' ? '、' : ' or ')), 'warn');
  } else if (r.result === 'wrongPin') {
    sfx.bad(); flashTip(d.wrongPin(pinLabel(r.need)), 'warn');
  } else if (r.result === 'chooseFirst') {
    flashTip(d.chooseClueFirst, 'warn');
  } else if (r.result === 'blocked') {
    flashTip(guideMessage(r.guide), 'warn');
  }
}
function onAccuse(i) {
  if (mode !== 'case' || demo.active) return;
  const r = accuse(state, i);
  state = r.state;
  if (r.result === 'wrongLie') { sfx.bad(); flashTip(T().wrongFalse, 'warn'); }
  if (r.result === 'rightLie') { sfx.yes(); flashTip(T().rightFalse, 'good'); }
  renderUI(); refreshScene();
  if (state.won) afterWin();
}
function onSuspectTap(id) {
  const c = activeCase();
  const p = c.people.find((x) => x.id === id);
  if (!p) return;
  sfx.card();
  const sp = suspectParts.find((s) => s.id === id);
  if (sp && !reducedMotion) {
    const g = sp.group; const y0 = g.position.y;
    tween(0.45, (k) => { g.position.y = y0 + Math.sin(k * Math.PI) * 0.25; }, () => { g.position.y = y0; });
  }
  const view = computeView();
  const solvedAll = c.dims.every((dd) => view.marks[key(p.id, dd.id, c.solution[p.id][dd.id])] === 'yes');
  if (solvedAll) {
    const parts = c.dims.map((dd) => { const v = dd.values.find((x) => x.id === c.solution[p.id][dd.id]); return tx(dd.name) + '：' + v.emoji + tx(v.name); });
    flashTip(p.emoji + ' ' + tx(p.name) + ' → ' + parts.join(' · '), 'good');
  } else {
    flashTip(p.emoji + ' ' + tx(p.name) + ' · ' + tx(c.brief));
  }
}
function loadCase(i, keepMaker = false) {
  hideModal();
  clearCelebration();
  if (!keepMaker) makerCase = null;
  state = startState(i);
  hintsUsed = 0;
  lastAuto = {};
  replay.chain = deductionChain(activeCase());
  replay.step = 0;
  stopReplayPlay();
  persist();
  renderUI(); refreshScene();
}
function onHint() {
  if (demo.active || mode !== 'case') return;
  const r = useHint(state);
  state = r.state;
  const d = T();
  if (r.result === 'noHints') flashTip(d.noHints, 'warn');
  else if (r.result === 'hint') { hintsUsed += 1; sfx.card(); flashTip(d.hintTip, 'good'); }
  else flashTip(cur(state).liar ? d.guideLiar : d.solvedTip);
  renderUI(); refreshScene();
}
function setMode(m) {
  if (demo.active) return;
  hideModal();
  stopReplayPlay();
  if (mode === 'case' && makerCase && m !== 'case') { /* keep custom case installed but leave play */ }
  mode = m;
  if (m === 'replay') { replay.chain = deductionChain(activeCase()); replay.step = 0; setCameraPreset('board'); }
  if (m === 'maker') { makerCase = null; if (state.caseIndex >= 6) state = startState(0); setCameraPreset('hero'); }
  if (m === 'case' && makerCase) { /* stay */ }
  renderUI(); refreshScene();
  window.cool?.track?.('switch_mode', { mode: m });
}

/* replay */
function stopReplayPlay() { replay.playing = false; clearTimeout(replay.timer); }
function setReplayStep(i) {
  replay.step = Math.max(0, Math.min(replay.chain.length, i));
  sfx.pin();
  renderUI(); refreshScene();
  if (replay.step >= replay.chain.length && replay.chain.length) celebrate();
}
function playReplay() {
  if (replay.playing) { stopReplayPlay(); renderUI(); return; }
  if (replay.step >= replay.chain.length) replay.step = 0;
  replay.playing = true;
  const tick = () => {
    if (!replay.playing) return;
    if (replay.step >= replay.chain.length) { stopReplayPlay(); renderUI(); return; }
    setReplayStep(replay.step + 1);
    replay.timer = setTimeout(tick, 2200);
  };
  renderUI();
  replay.timer = setTimeout(tick, 600);
}

/* maker */
function makerSetDrink(pi, val) {
  makerPreview = null;
  const assign = [...MAKER_ASSIGNMENTS[maker.secret]];
  const other = assign.indexOf(val);
  if (other >= 0 && other !== pi) assign[other] = assign[pi];
  assign[pi] = val;
  maker.secret = MAKER_ASSIGNMENTS.findIndex((a) => a.join() === assign.join());
  sfx.card();
  renderMaker();
}
function makerToggle(id) {
  maker.clues = maker.clues.includes(id) ? maker.clues.filter((x) => x !== id) : [...maker.clues, id];
  sfx.pin();
  renderMaker();
}
function makerPlay() {
  const v = makerVerdict(maker.secret, maker.clues);
  if (v.code !== 'unique') { flashTip(T().makerNeedUnique, 'warn'); return; }
  const slot = installMakerCase();
  mode = 'case';
  loadCase(slot, true);
  window.cool?.track?.('maker_play', { clues: maker.clues.length });
}


/* ================= Guided demo ================= */
function clearDemoTimers() { if (demo.timerId) { clearTimeout(demo.timerId); demo.timerId = null; } }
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
const demoCam = ['hero', 'hero', 'board', 'hero', 'hero'];
function solveClue(i) {
  state = selectClue(state, i);
  let guard = 0;
  while (guard++ < 8) {
    const c = cur(state);
    const pend = pendingDirectTargets(state, c.clues[i]);
    if (!pend.length || clueDone(state, i)) break;
    const t = pend[0];
    state = setMarkMode(state, t.mark);
    const r = markCell(state, t.person, t.dimId, t.val);
    if (r.result !== 'ok') break;
    state = r.state;
    (r.auto || []).forEach((e) => { lastAuto[key(e.person, e.dimId, e.val)] = true; });
  }
}
function applyDemoStep(i) {
  clearDemoTimers();
  demo.step = i;
  hideModal();
  clearCelebration();
  tipOverride = null;
  makerCase = null;
  mode = 'case';
  state = startState(0);
  lastAuto = {};
  hintsUsed = 0;
  if (i === 1) state = selectClue(state, 1);
  if (i === 2) { solveClue(1); }
  if (i === 3) { solveClue(1); solveClue(0); }
  if (i === 4) { solveClue(1); solveClue(0); solveClue(2); }
  renderUI();
  refreshScene();
  setCameraPreset(demoCam[i]);
  if (i === 4 && state.won) celebrate();
  renderDemoCard();
  if (demo.autoAdvance) {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (!demo.active || !demo.autoAdvance || demo.step !== i) return;
        demo.timerId = setTimeout(() => {
          if (!demo.active || !demo.autoAdvance) return;
          if (demo.step < 4) applyDemoStep(demo.step + 1); else stopDemo();
        }, 8500);
      });
    });
  }
}
function startDemo() {
  if (demo.active) { stopDemo(); return; }
  demo.saved = {
    state: structuredClone(state), mode, modalOpen, makerCase, maker: structuredClone(maker), replayStep: replay.step, hintsUsed, lastAuto: { ...lastAuto },
    camPos: webglReady ? camera.position.toArray() : null, camLook: webglReady ? controls.target.toArray() : null, camPreset,
  };
  demo.active = true;
  demo.autoAdvance = true;
  hideModal();
  stopReplayPlay();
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
  clearCelebration();
  if (demo.saved) {
    const s = demo.saved;
    state = s.state; mode = s.mode; makerCase = s.makerCase; maker = s.maker; hintsUsed = s.hintsUsed; lastAuto = s.lastAuto;
    replay.chain = deductionChain(activeCase());
    replay.step = s.replayStep;
    if (s.modalOpen && state.won) showWin();
    if (state.won) spotLight.intensity = 60;
    if (webglReady && s.camPos) {
      camera.position.set(...s.camPos);
      controls.target.set(...s.camLook);
      controls.update();
      camPreset = s.camPreset;
      els.camPresets.querySelectorAll('.cam-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.cam === camPreset));
    }
    demo.saved = null;
  }
  renderUI();
  refreshScene();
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
  });
  els.themeBtn.addEventListener('click', () => {
    theme = theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('kidslab.theme', theme); } catch { /* ignore */ }
    window.cool?.preferences?.setTheme?.(theme);
    builtKey = '';
    applyTheme3D();
    renderUI();
  });
  els.langBtn.addEventListener('click', () => {
    lang = lang === 'zh' ? 'en' : 'zh';
    try { localStorage.setItem('kidslab.lang', lang); } catch { /* ignore */ }
    window.cool?.preferences?.setLang?.(lang);
    builtKey = '';
    renderUI();
    refreshScene();
    if (demo.active) renderDemoCard();
    if (modalOpen) showWin();
  });
  els.modeStrip.addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); });
  els.caseTabs.addEventListener('click', (e) => {
    const b = e.target.closest('[data-case]');
    if (!b || demo.active) return;
    if (b.dataset.case === 'maker') return;
    mode = 'case';
    loadCase(Number(b.dataset.case));
  });
  els.clueList.addEventListener('click', (e) => {
    const f = e.target.closest('[data-false]');
    if (f) { onAccuse(Number(f.dataset.false)); return; }
    const b = e.target.closest('[data-select-clue]');
    if (b) onSelectClue(Number(b.dataset.selectClue));
  });
  els.markTools.forEach((b) => b.addEventListener('click', () => {
    if (b.disabled || demo.active) return;
    state = setMarkMode(state, b.dataset.markMode);
    sfx.card();
    renderUI();
  }));
  els.hintBtn.addEventListener('click', onHint);
  const restart = () => { if (demo.active) return; if (makerCase) loadCase(makerSlot, true); else loadCase(state.caseIndex); };
  els.resetBtn.addEventListener('click', restart);
  els.restartBtn.addEventListener('click', restart);
  els.nextBtn.addEventListener('click', () => {
    hideModal();
    if (makerCase) { makerCase = null; mode = 'maker'; clearCelebration(); renderUI(); refreshScene(); return; }
    loadCase((state.caseIndex + 1) % 6);
  });
  els.replaySteps.addEventListener('click', (e) => { const b = e.target.closest('[data-replay]'); if (b) { stopReplayPlay(); setReplayStep(Number(b.dataset.replay)); } });
  els.replayPrevBtn.addEventListener('click', () => { stopReplayPlay(); setReplayStep(replay.step - 1); });
  els.replayNextBtn.addEventListener('click', () => { stopReplayPlay(); setReplayStep(replay.step + 1); });
  els.replayPlayBtn.addEventListener('click', playReplay);
  els.makerPeople.addEventListener('click', (e) => { const b = e.target.closest('[data-maker-person]'); if (b) makerSetDrink(Number(b.dataset.makerPerson), b.dataset.makerVal); });
  els.makerPool.addEventListener('click', (e) => { const b = e.target.closest('[data-maker-clue]'); if (b) makerToggle(b.dataset.makerClue); });
  els.makerClearBtn.addEventListener('click', () => { maker.clues = []; renderMaker(); });
  els.makerPlayBtn.addEventListener('click', makerPlay);
  els.camPresets.addEventListener('click', (e) => { const b = e.target.closest('.cam-btn'); if (b) setCameraPreset(b.dataset.cam); });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (demo.active) stopDemo(); else if (modalOpen) hideModal(); }
  });
}

/* ================= Boot ================= */
document.documentElement.dataset.theme = theme;
initThree();
if (webglReady) { buildDesk(); }
replay.chain = deductionChain(activeCase());
bindEvents();
renderUI();
refreshScene();
setCameraPreset('hero', true);
wakeScene();
window.cool?.stage?.('case-' + (state.caseIndex + 1));
window.__detectiveBoard = {
  getState: () => structuredClone({ ...state, mode, maker, replayStep: replay.step, hintsUsed, makerPlaying: !!makerCase }),
  isDemo: () => demo.active,
  webgl: () => webglReady,
  cellScreen: (k) => {
    const w = cellWorld(k); if (!w) return null;
    const v = w.project(camera); const r = renderer.domElement.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  },
  cardScreen: (i) => {
    const w = cardWorld(i); if (!w) return null;
    const v = w.project(camera); const r = renderer.domElement.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  },
};

