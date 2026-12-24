import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import {
  CASES,
  WORKSHOP_PROGRAMS,
  createGame,
  activeCase,
  resetCase,
  setMode,
  setWorkshopProgram,
  injectBug,
  pickLine,
  startTrace,
  stepTrace,
  runToBug,
  applyPatch,
  nextCase,
  replay,
  toggleCompare,
  stepCompare,
  visualState,
  predictionCorrect,
} from './model.mjs';

/* ================= Preferences & Storage ================= */
const SAVE_KEY = 'kidslab.bug-hospital';
const MUTE_KEY = 'kidslab.sound.muted';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function readJSON(key) {
  try {
    const v = JSON.parse(localStorage.getItem(key) || '{}');
    return v && typeof v === 'object' ? v : {};
  } catch { return {}; }
}
const saved = readJSON(SAVE_KEY);
let soundOn = true;
try { soundOn = localStorage.getItem(MUTE_KEY) !== 'true'; } catch { /* ignore */ }

let lang = window.cool?.preferences?.lang || (localStorage.getItem('kidslab.lang') === 'en' ? 'en' : 'zh');
if (lang !== 'en') lang = 'zh';
let theme = window.cool?.preferences?.theme || (localStorage.getItem('kidslab.theme') === 'dark' ? 'dark' : 'light');
if (theme !== 'dark') theme = 'light';

/* ================= I18N ================= */
const I18N = {
  zh: {
    docTitle: '🏥 虫虫医院 · KidsLab',
    back: '返回平台', title: '虫虫医院', demoStart: '完整演示', demoStop: '退出演示', controls: '病历台', panelTitle: '病历台',
    hudCase: '病床', hudPhase: '诊断步骤', hudStatus: '病人状态',
    camHero: '斜视', camFront: '正视', camTop: '俯瞰', camBed: '病床特写',
    lv0: '计数器', lv1: '送药机器人', lv2: '巡房车', lvWorkshop: '造虫工坊',
    chart: '电子病历 · 程序', monitor: '变量监护仪', output: '程序说',
    surgery: '微创手术 · 只能改一行', surgeryTitle: '哪一针能让程序恢复正常？',
    chooseLine: '先预测病灶行', startTrace: '开始单步听诊', nextStep: '执行下一步',
    autoTrace: '自动听诊到病灶', compare: '对照健康程序', compareStop: '关闭对照', compareStep: '健康程序 · 下一步',
    nextCase: '下一位病人', finishShift: '查看值班报告', replay: '再值一次班',
    winSeal: '全部康复', winTitle: '首席调试医生！',
    winText: '你没有乱改代码，而是先预测、再单步观察、最后只修病灶。真正的程序员就是这样抓 bug 的。',
    phasePredict: '① 预测', phaseTrace: '② 听诊', phaseOperate: '③ 手术', phaseHealthy: '✓ 康复', phaseFound: '✓ 找到病灶',
    statusSick: '程序发烧中', statusChecking: '正在逐行听诊', statusAlarm: '抓到 bug 现行！', statusHealthy: '程序恢复健康', statusCompare: '健康程序对照中',
    tipPredict: '先点一行：你预测 bug 藏在哪里？',
    tipRightPrediction: '好眼力！预测命中。现在单步执行，亲眼确认。',
    tipWrongPrediction: '大胆猜很好！单步执行会告诉你真正的病灶。',
    tipTrace: '每点一次只执行一行，盯住变量监护仪和 3D 病床上的变化。',
    tipBug: '停！这一行让结果不对。现在只改这一行。',
    tipWrongPatch: '这个方案还会让病人不舒服，再比较一下预期结果。',
    tipHealed: '修复成功！你用证据找到了 bug，而不是靠乱猜。',
    firstAction: '👆 第一步：点一行，猜猜 bug 藏在哪里',
    predicted: '预测', bugMark: '病灶',
    pillOut: (n) => n + ' 颗', posOut: (n) => '位置 ' + n, stepOut: (n) => n === 'loop' ? '循环中…' : n + ' 步',
    reportCase: (n) => '病例 ' + n + ' ✓', predictionScore: (n) => '预测命中 ' + n + '/3',
    wsProgram: '选一个健康程序', wsBug: '植入一个 bug',
    wsPickBug: '选一个 bug 植入健康程序，它会悄悄改掉其中一行。然后像医生一样把它找出来。',
    wsInjected: (label) => '已植入 bug：「' + label + '」。先预测，再单步执行，看它在哪一行露出马脚。',
    wsFound: (n) => '抓到了！病灶就在第 ' + n + ' 行。点「对照健康程序」看看原来那一行应该怎么写。',
    wsCount: (n) => '工坊已抓到 ' + n + ' 个 bug',
    wsHealthyBadge: '健康程序',
    workshopCase: '工坊',
    logStep: (i, line) => '#' + i + ' 行' + line,
    soundOnLabel: '关闭音效', soundOffLabel: '开启音效', reset: '重开本例',
    nogl: '当前浏览器无法启用 WebGL，3D 诊所无法显示；右侧病历台仍可正常诊断。',
    camHint: '拖拽旋转 3D 诊所 · 滚轮缩放 · 点击代码行或空中的指令节点来预测病灶',
    demoWhatTag: '这是什么', demoHowTag: '怎么玩', demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始值班',
    labelBed: '检修病床', labelNodes: '指令节点', labelTarget: '目标',
    demoSteps: [
      { title: '欢迎来到虫虫医院', what: '这里是 3D 程序诊所。生病的小程序躺在检修病床上：配药计数器、送药机器人、夜间巡房车。空中的彩色方块是程序的每一行「指令节点」，信号脉冲会沿着它们一步步执行。', how: '像医生一样按三步抓 bug：① 先预测病灶 → ② 单步听诊看变量 → ③ 只改一行。拖拽可以 360° 环视诊所。' },
      { title: '① 先预测病灶', what: '第一个病人：配药计数器应该发出 4 颗药，却说自己发了 5 颗。蓝色标记是医生的预测。', how: '在右侧病历或空中的指令节点上点一行，猜 bug 藏在哪里。猜错也没关系，接下来的执行会给出证据。' },
      { title: '② 单步听诊', what: '每执行一行，指令节点亮起金色，药丸一颗颗落下，变量监护仪同步跳动。执行到第 4 行时，显示屏变成 5，bug 冒着火花现形！', how: '点「执行下一步」一次只跑一行，盯住变量：药片明明是 4，显示却是 5 —— 问题出在显示那一行。' },
      { title: '③ 只改一行', what: '病灶行被标红，手术台给出三张「药方」，每张只替换一行代码。', how: '选出能让程序恢复正常的那一针。选错不会扣分，可以再比较一次预期结果。' },
      { title: '康复出院 · 造虫工坊', what: '修好后病人亮起康复绿光，还可以「对照健康程序」看修好的代码怎样一步步运行。造虫工坊里，你可以亲手给健康程序植入 bug 再把它找出来。', how: '继续诊断送药机器人（方向写反）和巡房车（循环停不下来），三个病人全部康复就能拿到首席调试医生证书！' },
    ],
  },
  en: {
    docTitle: '🏥 Bug Hospital · KidsLab',
    back: 'Back', title: 'Bug Hospital', demoStart: 'Guided Demo', demoStop: 'Exit Demo', controls: 'Chart Desk', panelTitle: 'Chart Desk',
    hudCase: 'Bed', hudPhase: 'Diagnosis step', hudStatus: 'Patient status',
    camHero: 'Angle', camFront: 'Front', camTop: 'Top', camBed: 'Bed close-up',
    lv0: 'Counter', lv1: 'Delivery bot', lv2: 'Patrol cart', lvWorkshop: 'Bug workshop',
    chart: 'Digital chart · Program', monitor: 'Variable monitor', output: 'Program says',
    surgery: 'One-line surgery', surgeryTitle: 'Which one-line treatment will heal the program?',
    chooseLine: 'Predict a sick line', startTrace: 'Start step-through', nextStep: 'Run next line',
    autoTrace: 'Auto-step to the bug', compare: 'Compare healthy program', compareStop: 'Close comparison', compareStep: 'Healthy program · next',
    nextCase: 'Next patient', finishShift: 'See shift report', replay: 'Work another shift',
    winSeal: 'ALL HEALED', winTitle: 'Chief Debugging Doctor!',
    winText: 'You did not edit at random. You predicted, stepped through, then fixed only the faulty line. That is how real programmers catch bugs.',
    phasePredict: '① Predict', phaseTrace: '② Trace', phaseOperate: '③ Repair', phaseHealthy: '✓ Healed', phaseFound: '✓ Bug found',
    statusSick: 'Program has a fever', statusChecking: 'Stepping line by line', statusAlarm: 'Bug caught in action!', statusHealthy: 'Program is healthy', statusCompare: 'Comparing healthy run',
    tipPredict: 'Pick one line: where do you predict the bug is hiding?',
    tipRightPrediction: 'Sharp eye! Now step through and prove your prediction.',
    tipWrongPrediction: 'A brave guess is useful! Stepping through will reveal the evidence.',
    tipTrace: 'Run one line at a time and watch the variable monitor and the 3D bed.',
    tipBug: 'Stop! This line caused the wrong result. Change only this line.',
    tipWrongPatch: 'That treatment still feels wrong. Compare it with the expected result.',
    tipHealed: 'Repair complete! You found the bug with evidence, not random guesses.',
    firstAction: '👆 Step 1: tap a line where the bug may be hiding',
    predicted: 'guess', bugMark: 'bug',
    pillOut: (n) => n + ' pills', posOut: (n) => 'position ' + n, stepOut: (n) => n === 'loop' ? 'looping…' : n + ' steps',
    reportCase: (n) => 'Case ' + n + ' ✓', predictionScore: (n) => n + '/3 predictions',
    wsProgram: 'Pick a healthy program', wsBug: 'Inject a bug',
    wsPickBug: 'Choose a bug to inject into the healthy program. It quietly rewrites one line. Then find it like a doctor.',
    wsInjected: (label) => 'Bug injected: “' + label + '”. Predict first, then step through to see which line gives it away.',
    wsFound: (n) => 'Caught it! The bug is on line ' + n + '. Use “Compare healthy program” to see the original line.',
    wsCount: (n) => n + ' workshop bugs caught',
    wsHealthyBadge: 'Healthy program',
    workshopCase: 'Lab',
    logStep: (i, line) => '#' + i + ' L' + line,
    soundOnLabel: 'Mute sound', soundOffLabel: 'Unmute sound', reset: 'Restart case',
    nogl: 'WebGL is unavailable, so the 3D clinic cannot be shown. The chart desk on the right still works.',
    camHint: 'Drag to orbit the 3D clinic · scroll to zoom · tap a code line or a floating instruction node to predict',
    demoWhatTag: 'What it is', demoHowTag: 'How to play', demoPrev: 'Previous', demoNext: 'Next', demoFinish: 'Start my shift',
    labelBed: 'Repair bed', labelNodes: 'Instruction nodes', labelTarget: 'Goal',
    demoSteps: [
      { title: 'Welcome to Bug Hospital', what: 'This is a 3D clinic for programs. Sick programs rest on the repair bed: a pill counter, a delivery bot and a night patrol cart. The floating colored blocks are the program lines — instruction nodes — and a signal pulse runs through them step by step.', how: 'Catch bugs like a doctor in three steps: ① predict the faulty line → ② step through and watch variables → ③ fix only one line. Drag to orbit the clinic.' },
      { title: '① Predict the bug', what: 'Patient one: the pill counter should dispense 4 pills but reports 5. The blue marker shows the doctor’s prediction.', how: 'Tap a line in the chart on the right or on a floating node to guess where the bug hides. A wrong guess is fine — the run will give you evidence.' },
      { title: '② Step through', what: 'Each executed line lights its node gold, pills drop one by one, and the variable monitor beats along. At line 4 the display turns to 5 and the bug appears in a burst of sparks!', how: 'Press “Run next line” to execute one line at a time. Watch the variable: pills is 4, yet the display says 5 — the problem is the show line.' },
      { title: '③ Fix one line', what: 'The faulty line is marked red and the surgery tray offers three treatments, each replacing just one line.', how: 'Choose the treatment that makes the program healthy again. A wrong choice costs nothing; compare it with the expected result and try again.' },
      { title: 'Healed · Bug workshop', what: 'After the fix the patient glows healthy green, and “Compare healthy program” replays the repaired code step by step. In the Bug workshop you inject a bug into a healthy program yourself and then hunt it down.', how: 'Next, diagnose the delivery bot (reversed direction) and the patrol cart (a loop that never stops). Heal all three patients to earn the Chief Debugging Doctor certificate!' },
    ],
  },
};
const T = () => I18N[lang] || I18N.zh;
const tx = (pair) => (pair ? pair[lang] || pair.zh : '');

/* ================= DOM ================= */
const $ = (s) => document.querySelector(s);
const els = {
  scene: $('#scene'), nogl: $('#nogl'), demoBtn: $('#demoBtn'), panelToggleBtn: $('#panelToggleBtn'), panelCloseBtn: $('#panelCloseBtn'),
  sidePanel: $('#sidePanel'), soundBtn: $('#soundBtn'), themeBtn: $('#themeBtn'), langBtn: $('#langBtn'),
  hudCase: $('#hudCase'), hudPhase: $('#hudPhase'), hudStatus: $('#hudStatus'), camPresets: $('#camPresets'),
  modePills: $('#modePills'), caseName: $('#caseName'), caseGoal: $('#caseGoal'), progress: $('#progress'), tip: $('#tip'), reset: $('#resetBtn'),
  workshopCard: $('#workshopCard'), wsPrograms: $('#wsPrograms'), wsBugs: $('#wsBugs'), wsInfo: $('#wsInfo'),
  programName: $('#programName'), phaseBadge: $('#phaseBadge'), actionNudge: $('#actionNudge'), codeList: $('#codeList'),
  monitor: $('#monitor'), watchList: $('#watchList'), outputValue: $('#outputValue'), traceLog: $('#traceLog'),
  surgery: $('#surgery'), patches: $('#patches'),
  stepBtn: $('#stepBtn'), autoBtn: $('#autoBtn'), compareBtn: $('#compareBtn'), nextBtn: $('#nextBtn'),
  win: $('#win'), report: $('#report'), replayBtn: $('#replayBtn'),
  demoCard: $('#demoCard'), demoBadge: $('#demoBadge'), demoProgress: $('#demoProgress'), demoTitle: $('#demoTitle'), demoWhat: $('#demoWhat'),
  demoHow: $('#demoHow'), demoPrevBtn: $('#demoPrevBtn'), demoNextBtn: $('#demoNextBtn'), demoCloseBtn: $('#demoCloseBtn'), camHint: $('#camHint'),
};

/* ================= State ================= */
let game = createGame(0);
if (Array.isArray(saved.solved)) game.solved = saved.solved.filter((n) => Number.isInteger(n) && n >= 0 && n < CASES.length);
if (Array.isArray(saved.workshopSolved)) game.workshopSolved = saved.workshopSolved.filter((s) => typeof s === 'string');
let winOpen = false;
const demo = { active: false, step: 0, autoAdvance: true, timerId: null, saved: null };

function persist() {
  if (demo.active) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ solved: game.solved, workshopSolved: game.workshopSolved })); } catch { /* ignore */ }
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
    pick: [[520, 0, 0.07, 0.06, 'triangle'], [690, 0.045, 0.08, 0.045, 'triangle']],
    confirm: [[440, 0, 0.08, 0.055, 'sine'], [660, 0.06, 0.1, 0.05, 'sine']],
    step: [[150, 0, 0.075, 0.055, 'sine'], [230, 0.075, 0.06, 0.035, 'triangle']],
    alarm: [[260, 0, 0.12, 0.045, 'square'], [190, 0.13, 0.16, 0.04, 'square']],
    wrong: [[250, 0, 0.12, 0.04, 'sawtooth'], [165, 0.1, 0.18, 0.035, 'sawtooth']],
    inject: [[330, 0, 0.08, 0.05, 'triangle'], [262, 0.08, 0.12, 0.05, 'triangle']],
    healed: [[523, 0, 0.18, 0.055, 'triangle'], [659, 0.07, 0.18, 0.055, 'triangle'], [784, 0.14, 0.18, 0.055, 'triangle'], [1047, 0.21, 0.24, 0.055, 'triangle']],
  };
  const now = ac.currentTime;
  for (const [f, off, dur, vol, type] of patterns[kind] || patterns.pick) {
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
const groups = { env: new THREE.Group(), patient: new THREE.Group(), nodes: new THREE.Group(), labels: new THREE.Group(), fx: new THREE.Group() };
const anims = []; // {update(dt)->bool}
const tweens = []; // {obj, from, to, t, dur, done}
let pickables = [];
let nodeMeshes = [];
let pulse = null;
let patientRig = null; // {kind, update visuals}
let sceneClock = 0;
let ambientOn = true;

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
        mats.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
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
  const bg = opt.bg || (dark ? 'rgba(12,26,34,0.92)' : 'rgba(250,255,254,0.94)');
  const fg = opt.fg || (dark ? '#7fe6da' : '#0b6b64');
  const border = opt.border || (dark ? '#3fd0c2' : '#0f8f86');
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
  }, opt.w || 440, 120);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  const k = opt.scale || 1;
  s.scale.set((opt.w ? 2.3 * opt.w / 440 : 2.3) * k, 0.63 * k, 1);
  s.renderOrder = 30;
  return s;
}

let hemi = null, keyLight = null, rimLight = null, lampLight = null;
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
  camera = new THREE.PerspectiveCamera(narrow ? 52 : 40, window.innerWidth / window.innerHeight, 0.1, 300);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 5;
  controls.maxDistance = 40;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.addEventListener('change', wakeScene);
  controls.addEventListener('start', () => { camAnim.active = false; });

  hemi = new THREE.HemisphereLight(0xf2fbff, 0x6b7f86, 1.15);
  scene.add(hemi);
  keyLight = new THREE.DirectionalLight(0xfff6ea, 1.7);
  keyLight.position.set(8, 14, 10);
  scene.add(keyLight);
  rimLight = new THREE.DirectionalLight(0x9fe8ff, 0.55);
  rimLight.position.set(-10, 8, -8);
  scene.add(rimLight);
  lampLight = new THREE.PointLight(0xdffcff, 6, 14, 1.6);
  lampLight.position.set(0.6, 4.6, 0.4);
  scene.add(lampLight);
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

function applyTheme3D() {
  if (!webglReady) return;
  const dark = theme === 'dark';
  scene.background = new THREE.Color(dark ? 0x0b1620 : 0xd6ecf2);
  scene.fog = new THREE.Fog(dark ? 0x0b1620 : 0xd6ecf2, 34, 80);
  hemi.intensity = dark ? 0.7 : 1.15;
  keyLight.intensity = dark ? 1.0 : 1.7;
  buildEnvironment();
}

/* ---------- environment: clinic room ---------- */
function buildEnvironment() {
  if (!webglReady) return;
  disposeGroup(groups.env);
  const dark = theme === 'dark';
  const E = groups.env;
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.roughness ?? 0.6, metalness: o.metalness ?? 0.05, ...o });
  const white = mat(dark ? 0xb9c9d4 : 0xf6fbfb, { roughness: 0.45 });
  const mint = mat(dark ? 0x1f6f6a : 0x7fd3c7, { roughness: 0.5 });
  const wood = mat(dark ? 0x5a4534 : 0xb98a5e, { roughness: 0.7 });
  const steel = mat(0xc9d3da, { roughness: 0.3, metalness: 0.7 });

  // 地面：诊所地砖
  const tileTex = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = dark ? '#16232d' : '#e9f3f4'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = dark ? '#22323f' : '#cfe2e4'; ctx.lineWidth = 3;
    for (let i = 0; i <= 8; i += 1) {
      ctx.beginPath(); ctx.moveTo(i * w / 8, 0); ctx.lineTo(i * w / 8, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * h / 8); ctx.lineTo(w, i * h / 8); ctx.stroke();
    }
    ctx.fillStyle = dark ? '#1b3340' : '#d7ecec';
    for (let x = 0; x < 8; x += 1) for (let y = 0; y < 8; y += 1) if ((x + y) % 2 === 0) ctx.fillRect(x * w / 8 + 2, y * h / 8 + 2, w / 8 - 4, h / 8 - 4);
  }, 512, 512);
  tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping;
  tileTex.repeat.set(6, 6);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(42, 72), new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.55 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  E.add(floor);

  // 圆形诊台地台 + 薄荷色环
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.5, 0.28, 72), mat(dark ? 0x233543 : 0xf8fcfc, { roughness: 0.4 }));
  dais.position.y = 0.12;
  E.add(dais);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.07, 10, 96), new THREE.MeshStandardMaterial({ color: 0x3fc7b8, emissive: 0x1f8f84, emissiveIntensity: dark ? 1.2 : 0.35, roughness: 0.4 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.27;
  E.add(ring);

  // 后墙与侧墙
  const wallMat = mat(dark ? 0x172634 : 0xeef7f7, { roughness: 0.85 });
  const back = new THREE.Mesh(new THREE.BoxGeometry(30, 9, 0.4), wallMat);
  back.position.set(0, 4.5, -11);
  E.add(back);
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.4, 9, 22), wallMat);
  left.position.set(-14, 4.5, -1);
  E.add(left);
  const band = new THREE.Mesh(new THREE.BoxGeometry(30, 0.5, 0.46), mint);
  band.position.set(0, 2.6, -11);
  E.add(band);
  const bandL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 22), mint);
  bandL.position.set(-14, 2.6, -1);
  E.add(bandL);
  const base = new THREE.Mesh(new THREE.BoxGeometry(30, 0.3, 0.5), wood);
  base.position.set(0, 0.15, -11);
  E.add(base);

  // 医院十字灯牌
  const crossTex = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = dark ? '#0e2a30' : '#ffffff'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#19b7a6';
    ctx.fillRect(w * 0.4, h * 0.15, w * 0.2, h * 0.7);
    ctx.fillRect(w * 0.15, h * 0.4, w * 0.7, h * 0.2);
  }, 128, 128);
  const cross = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 0.18), [white, white, white, white, new THREE.MeshStandardMaterial({ map: crossTex, emissive: 0xffffff, emissiveMap: crossTex, emissiveIntensity: dark ? 0.9 : 0.25 }), white]);
  cross.position.set(0, 6.3, -10.72);
  E.add(cross);
  const signTex = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = dark ? '#0e2a30' : '#ffffff'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0f8f86';
    ctx.font = '800 64px -apple-system, "PingFang SC", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(lang === 'zh' ? '虫虫医院 · 程序诊所' : 'BUG HOSPITAL · PROGRAM CLINIC', w / 2, h / 2 + 2);
  }, 1024, 128);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.8, 0.12), new THREE.MeshStandardMaterial({ map: signTex, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: dark ? 0.7 : 0.15 }));
  sign.position.set(0, 4.55, -10.72);
  E.add(sign);

  // 窗户（左后）
  const winTex = makeCanvasTexture((ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    if (dark) { g.addColorStop(0, '#0b1a3a'); g.addColorStop(1, '#1d3358'); } else { g.addColorStop(0, '#8fd0f5'); g.addColorStop(1, '#dff3ff'); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    if (dark) { ctx.fillStyle = '#fff7cf'; ctx.beginPath(); ctx.arc(w * 0.72, h * 0.28, 22, 0, Math.PI * 2); ctx.fill(); }
    else { ctx.fillStyle = 'rgba(255,255,255,0.85)'; [[60, 70], [190, 120], [300, 60]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.arc(x + 30, y + 6, 20, 0, Math.PI * 2); ctx.fill(); }); }
  }, 384, 256);
  [-7.2, 7.2].forEach((x) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.1, 0.16), white);
    frame.position.set(x, 5.4, -10.74);
    E.add(frame);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.7), new THREE.MeshBasicMaterial({ map: winTex }));
    glass.position.set(x, 5.4, -10.64);
    E.add(glass);
    const mull = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.7, 0.06), white);
    mull.position.set(x, 5.4, -10.6);
    E.add(mull);
  });

  // 药柜（右侧后墙）
  const cabinet = new THREE.Group();
  const cabBody = new THREE.Mesh(new RoundedBoxGeometry(3.4, 3.6, 1.1, 3, 0.08), white);
  cabBody.position.y = 1.8;
  cabinet.add(cabBody);
  const bottleColors = [0xff8a65, 0x4fc3f7, 0xaed581, 0xffd54f, 0xba8cff, 0xff6f91];
  for (let s = 0; s < 3; s += 1) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.06, 0.9), mint);
    shelf.position.set(0, 0.55 + s * 1.05, 0.12);
    cabinet.add(shelf);
    for (let b = 0; b < 5; b += 1) {
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.5, 14), mat(bottleColors[(s * 5 + b) % bottleColors.length], { roughness: 0.35 }));
      bottle.position.set(-1.2 + b * 0.6, 0.83 + s * 1.05, 0.15);
      cabinet.add(bottle);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 12), white);
      cap.position.set(-1.2 + b * 0.6, 1.12 + s * 1.05, 0.15);
      cabinet.add(cap);
    }
  }
  cabinet.position.set(9.2, 0, -10.2);
  E.add(cabinet);

  // 护士站（左侧）
  const desk = new THREE.Group();
  const deskBody = new THREE.Mesh(new RoundedBoxGeometry(4.2, 1.25, 1.5, 3, 0.1), white);
  deskBody.position.y = 0.62;
  desk.add(deskBody);
  const deskTop = new THREE.Mesh(new RoundedBoxGeometry(4.5, 0.12, 1.7, 3, 0.05), wood);
  deskTop.position.y = 1.3;
  desk.add(deskTop);
  const deskBand = new THREE.Mesh(new THREE.BoxGeometry(4.22, 0.3, 1.52), mint);
  deskBand.position.y = 0.8;
  desk.add(deskBand);
  const pc = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.75, 0.08, 2, 0.03), mat(0x1d2a33, { roughness: 0.3 }));
  pc.position.set(-0.8, 1.78, -0.2);
  pc.rotation.x = -0.15;
  desk.add(pc);
  const pcScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.62), new THREE.MeshBasicMaterial({ color: dark ? 0x2fd6c0 : 0x6fe0d0 }));
  pcScreen.position.set(-0.8, 1.78, -0.15);
  pcScreen.rotation.x = -0.15;
  desk.add(pcScreen);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), steel);
  bell.position.set(1.2, 1.36, 0.2);
  desk.add(bell);
  desk.position.set(-9.4, 0, -8.6);
  desk.rotation.y = 0.35;
  E.add(desk);

  // 候诊椅与排队的小机器人
  const chairMat = mat(dark ? 0x2b6f78 : 0x59b9b0, { roughness: 0.6 });
  for (let i = 0; i < 3; i += 1) {
    const chair = new THREE.Group();
    const seat = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.16, 0.95, 2, 0.06), chairMat);
    seat.position.y = 0.62;
    chair.add(seat);
    const backrest = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.9, 0.14, 2, 0.06), chairMat);
    backrest.position.set(0, 1.1, -0.42);
    chair.add(backrest);
    [[-0.4, -0.36], [0.4, -0.36], [-0.4, 0.36], [0.4, 0.36]].forEach(([x, z]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 8), steel);
      leg.position.set(x, 0.3, z);
      chair.add(leg);
    });
    chair.position.set(-12.6, 0, -5.5 + i * 1.35);
    chair.rotation.y = Math.PI / 2;
    E.add(chair);
    if (i < 3) {
      const bot = makeMiniBot([0xf2b84b, 0x7aa7ff, 0xff8fa3][i], i);
      bot.position.set(-12.55, 0.7, -5.5 + i * 1.35);
      bot.rotation.y = Math.PI / 2;
      E.add(bot);
    }
  }

  // 盆栽
  [[12.2, -6.5], [-5.8, -9.8], [6.4, -9.8]].forEach(([x, z], i) => {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.7, 18), mat(0xd98b62, { roughness: 0.8 }));
    pot.position.set(x, 0.35, z);
    E.add(pot);
    const leaf = mat(i % 2 ? 0x4caf6a : 0x3f9d5c, { roughness: 0.75 });
    for (let k = 0; k < 5; k += 1) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.36 + (k % 2) * 0.1, 12, 10), leaf);
      const a = (k / 5) * Math.PI * 2;
      l.position.set(x + Math.cos(a) * 0.22, 1.0 + (k % 3) * 0.22, z + Math.sin(a) * 0.22);
      l.scale.y = 1.25;
      E.add(l);
    }
  });

  // 检修病床
  const bed = new THREE.Group();
  const mattress = new THREE.Mesh(new RoundedBoxGeometry(3.4, 0.36, 2.3, 4, 0.14), mat(dark ? 0x9fc7d6 : 0xd8f1f5, { roughness: 0.6 }));
  mattress.position.y = 1.08;
  bed.add(mattress);
  const bedFrame = new THREE.Mesh(new RoundedBoxGeometry(3.6, 0.22, 2.5, 3, 0.08), white);
  bedFrame.position.y = 0.84;
  bed.add(bedFrame);
  const pillow = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.22, 1.5, 3, 0.1), white);
  pillow.position.set(-1.2, 1.34, 0);
  bed.add(pillow);
  [[-1.45, -0.95], [1.45, -0.95], [-1.45, 0.95], [1.45, 0.95]].forEach(([x, z]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.75, 10), steel);
    leg.position.set(x, 0.4, z);
    bed.add(leg);
  });
  [[-1.45, 0.12], [1.45, 0.12]].forEach(([x]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 14), mat(0x333a40));
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(x, 0.13, 1.0);
    bed.add(wheel);
    const wheel2 = wheel.clone();
    wheel2.position.z = -1.0;
    bed.add(wheel2);
  });
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.0, 8), steel);
  rail.rotation.z = Math.PI / 2;
  rail.position.set(0, 1.55, -1.2);
  bed.add(rail);
  bed.position.set(0, 0.26, 0);
  E.add(bed);

  // 无影灯
  const lamp = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 5.2, 12), steel);
  pole.position.set(2.9, 2.6, -1.9);
  lamp.add(pole);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 10), steel);
  arm.rotation.z = Math.PI / 2 - 0.35;
  arm.position.set(1.75, 5.25, -1.2);
  lamp.add(arm);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.7, 0.28, 32), white);
  head.position.set(0.6, 4.95, -0.4);
  head.rotation.x = 0.18;
  lamp.add(head);
  const bulbTex = new THREE.Mesh(new THREE.CircleGeometry(0.62, 32), new THREE.MeshBasicMaterial({ color: 0xeafffd }));
  bulbTex.rotation.x = Math.PI / 2 + 0.18;
  bulbTex.position.set(0.6, 4.8, -0.37);
  lamp.add(bulbTex);
  for (let k = 0; k < 4; k += 1) {
    const a = (k / 4) * Math.PI * 2 + 0.4;
    const small = new THREE.Mesh(new THREE.CircleGeometry(0.12, 14), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    small.rotation.x = Math.PI / 2 + 0.18;
    small.position.set(0.6 + Math.cos(a) * 0.36, 4.79, -0.37 + Math.sin(a) * 0.36);
    lamp.add(small);
  }
  E.add(lamp);

  // 器械推车
  const cart = new THREE.Group();
  [0.55, 1.25].forEach((y) => {
    const tray = new THREE.Mesh(new RoundedBoxGeometry(1.4, 0.06, 0.9, 2, 0.03), steel);
    tray.position.y = y;
    cart.add(tray);
  });
  [[-0.62, -0.38], [0.62, -0.38], [-0.62, 0.38], [0.62, 0.38]].forEach(([x, z]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.25, 8), steel);
    leg.position.set(x, 0.62, z);
    cart.add(leg);
  });
  const wrench = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.1), mat(0x8d99a3, { metalness: 0.8, roughness: 0.3 }));
  wrench.position.set(-0.25, 1.31, 0.1);
  wrench.rotation.y = 0.4;
  cart.add(wrench);
  const syringe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 10), mat(0xbfeee6, { roughness: 0.2 }));
  syringe.rotation.z = Math.PI / 2;
  syringe.position.set(0.25, 1.34, -0.15);
  cart.add(syringe);
  const kit = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.3, 0.36, 2, 0.04), mat(0xf25f5c));
  kit.position.set(0, 0.73, 0);
  cart.add(kit);
  cart.position.set(3.9, 0.26, 1.3);
  cart.rotation.y = -0.5;
  E.add(cart);

  // 变量监护仪立架（3D）
  const mon = new THREE.Group();
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.4, 10), steel);
  stand.position.y = 1.2;
  mon.add(stand);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.08, 20), steel);
  foot.position.y = 0.04;
  mon.add(foot);
  mon.position.set(-3.6, 0.26, -1.6);
  E.add(mon);
}

function makeMiniBot(color, seed) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.55, 0.5, 3, 0.12), new THREE.MeshStandardMaterial({ color, roughness: 0.45 }));
  body.position.y = 0.3;
  g.add(body);
  const head = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.4, 0.44, 3, 0.12), new THREE.MeshStandardMaterial({ color: 0xf4f8fa, roughness: 0.35 }));
  head.position.y = 0.8;
  g.add(head);
  const face = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.24, 0.04, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0x10202a, roughness: 0.2 }));
  face.position.set(0, 0.8, 0.22);
  g.add(face);
  [-0.1, 0.1].forEach((x) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial({ color: seed === 1 ? 0xffd166 : 0x5ff2d0 }));
    eye.position.set(x, 0.81, 0.25);
    g.add(eye);
  });
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.02), new THREE.MeshBasicMaterial({ color: 0xfff1d6 }));
  band.position.set(0.12, 0.5, 0.26);
  band.rotation.z = 0.5;
  g.add(band);
  return g;
}

/* ---------- patients ---------- */
const NODE_COLORS = [0x4f8df9, 0x3fc7b8, 0xf2b84b, 0xff7bac, 0x9b7bff];

function std(color, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: o.roughness ?? 0.5, metalness: o.metalness ?? 0.08, ...o });
}

function makeEyes(parent, positions, color = 0x5ff2d0) {
  const eyes = [];
  positions.forEach(([x, y, z]) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), new THREE.MeshBasicMaterial({ color }));
    eye.position.set(x, y, z);
    parent.add(eye);
    eyes.push(eye);
  });
  return eyes;
}

function buildCounterPatient() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.5, 1.7, 1.1, 4, 0.14), std(0xf7fbfb, { roughness: 0.35 }));
  body.position.y = 0.85;
  g.add(body);
  const top = new THREE.Mesh(new RoundedBoxGeometry(1.56, 0.22, 1.16, 3, 0.08), std(0x3fc7b8, { roughness: 0.4 }));
  top.position.y = 1.76;
  g.add(top);
  const face = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.5, 0.05, 2, 0.02), std(0x0f2129, { roughness: 0.2 }));
  face.position.set(0, 1.25, 0.56);
  g.add(face);
  const eyes = makeEyes(g, [[-0.25, 1.27, 0.6], [0.25, 1.27, 0.6]]);
  // 玻璃储药仓
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.9, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xbfeaf0, transparent: true, opacity: 0.32, roughness: 0.1, side: THREE.DoubleSide }));
  tank.position.y = 2.32;
  g.add(tank);
  const tankTop = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.08, 24), std(0x3fc7b8));
  tankTop.position.y = 2.8;
  g.add(tankTop);
  const stored = [];
  for (let i = 0; i < 8; i += 1) {
    const pill = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.12, 4, 10), std(i % 2 ? 0xff8a65 : 0xfff1d6, { roughness: 0.35 }));
    pill.rotation.z = Math.PI / 2;
    pill.position.set(((i % 3) - 1) * 0.2, 2.0 + Math.floor(i / 3) * 0.2, ((i * 7) % 3 - 1) * 0.14);
    g.add(pill);
    stored.push(pill);
  }
  // 出药口与托盘
  const chute = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.3, 0.1), std(0x24343d));
  chute.position.set(0, 0.62, 0.56);
  g.add(chute);
  const tray = new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.1, 0.8, 2, 0.04), std(0xd6e6ea, { metalness: 0.4, roughness: 0.3 }));
  tray.position.set(0, 0.3, 1.0);
  g.add(tray);
  const pills = [];
  for (let i = 0; i < 9; i += 1) {
    const pill = new THREE.Group();
    const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.14, 4, 12), std(0xff7a59, { roughness: 0.3 }));
    a.rotation.z = Math.PI / 2;
    pill.add(a);
    pill.position.set(-0.45 + (i % 3) * 0.45, 0.45, 0.82 + Math.floor(i / 3) * 0.2);
    pill.visible = false;
    g.add(pill);
    pills.push(pill);
  }
  // 显示屏
  const dispGroup = new THREE.Group();
  const dispFrame = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.62, 0.1, 2, 0.04), std(0x1b2b34));
  dispGroup.add(dispFrame);
  const dispTexHolder = { mesh: null };
  dispGroup.position.set(0.0, 2.05, 0.62);
  dispGroup.rotation.x = -0.2;
  g.add(dispGroup);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 8), std(0x8d99a3, { metalness: 0.7 }));
  antenna.position.set(0.55, 2.05, -0.2);
  g.add(antenna);
  return { group: g, eyes, pills, dispGroup, dispTexHolder, kind: 'counter' };
}

function buildRobotPatient() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.9, 0.75, 4, 0.16), std(0x7aa7ff, { roughness: 0.4 }));
  body.position.y = 0.95;
  g.add(body);
  const chest = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.4, 0.06, 2, 0.03), std(0xf7fbfb, { roughness: 0.3 }));
  chest.position.set(0, 0.95, 0.38);
  g.add(chest);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.02), new THREE.MeshBasicMaterial({ color: 0xf25f5c }));
  crossH.position.set(0, 0.95, 0.42);
  g.add(crossH);
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.02), new THREE.MeshBasicMaterial({ color: 0xf25f5c }));
  crossV.position.set(0, 0.95, 0.42);
  g.add(crossV);
  const head = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.62, 0.66, 4, 0.16), std(0xf4f8fa, { roughness: 0.3 }));
  head.position.y = 1.75;
  g.add(head);
  const face = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.38, 0.05, 2, 0.02), std(0x0f2129, { roughness: 0.2 }));
  face.position.set(0, 1.75, 0.33);
  g.add(face);
  const eyes = makeEyes(g, [[-0.15, 1.77, 0.37], [0.15, 1.77, 0.37]], 0x7fe6ff);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.35, 8), std(0x8d99a3, { metalness: 0.7 }));
  ant.position.y = 2.22;
  g.add(ant);
  const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
  antTip.position.y = 2.42;
  g.add(antTip);
  const arms = [];
  [-1, 1].forEach((s) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.5, 4, 10), std(0x5d86d6));
    arm.position.set(s * 0.6, 0.95, 0);
    arm.rotation.z = s * 0.2;
    g.add(arm);
    arms.push(arm);
  });
  const wheels = [];
  [-1, 1].forEach((s) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.16, 20), std(0x2c343b, { roughness: 0.7 }));
    w.rotation.x = Math.PI / 2;
    w.position.set(s * 0.42, 0.28, 0.05);
    g.add(w);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.18, 12), std(0xc9d3da, { metalness: 0.7 }));
    hub.rotation.x = Math.PI / 2;
    hub.position.copy(w.position);
    g.add(hub);
    wheels.push(w);
  });
  // 药箱
  const box = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.36, 0.3, 2, 0.05), std(0xf25f5c));
  box.position.set(0, 1.0, -0.5);
  g.add(box);
  return { group: g, eyes, wheels, arms, kind: 'robot' };
}

function buildCartPatient() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.7, 0.95, 4, 0.14), std(0xfff7f2, { roughness: 0.35 }));
  body.position.y = 0.7;
  g.add(body);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.16, 0.97), std(0xf25f5c));
  stripe.position.y = 0.62;
  g.add(stripe);
  const cabin = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.62, 0.9, 3, 0.12), std(0xfff7f2, { roughness: 0.35 }));
  cabin.position.set(0.45, 1.3, 0);
  g.add(cabin);
  const wind = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.4, 0.7, 2, 0.02), std(0x0f2129, { roughness: 0.2 }));
  wind.position.set(0.81, 1.34, 0);
  g.add(wind);
  const eyes = makeEyes(g, [[0.85, 1.36, -0.17], [0.85, 1.36, 0.17]], 0xffe08a);
  const lightBar = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.12, 0.6, 2, 0.04), new THREE.MeshStandardMaterial({ color: 0x3d7bff, emissive: 0x2a5bd7, emissiveIntensity: 0.8 }));
  lightBar.position.set(0.3, 1.66, 0);
  g.add(lightBar);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.1, 0.34), new THREE.MeshBasicMaterial({ color: 0xf25f5c }));
  crossH.position.set(-0.3, 0.95, 0.49);
  g.add(crossH);
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.34, 0.1), new THREE.MeshBasicMaterial({ color: 0xf25f5c }));
  crossV.position.set(-0.3, 0.95, 0.49);
  g.add(crossV);
  const wheels = [];
  [[-0.48, -0.5], [0.48, -0.5], [-0.48, 0.5], [0.48, 0.5]].forEach(([x, z]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 20), std(0x2c343b, { roughness: 0.7 }));
    w.rotation.x = Math.PI / 2;
    w.position.set(x, 0.24, z);
    g.add(w);
    wheels.push(w);
  });
  return { group: g, eyes, wheels, lightBar, kind: 'cart' };
}

function screenTexture(text, color) {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#06151a'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = color;
    ctx.font = '800 96px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 4);
  }, 256, 160);
}

let screenMesh = null;
let bugSprite = null;
let healthyRing = null;
let trackGroup = null;

function rebuildPatient() {
  if (!webglReady) return;
  disposeGroup(groups.patient);
  screenMesh = null; bugSprite = null; healthyRing = null; trackGroup = null;
  const vs = visualState(game);
  const kind = vs.kind;
  if (kind === 'counter') {
    patientRig = buildCounterPatient();
    patientRig.group.position.set(-0.2, 1.52, -0.1);
    const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5), new THREE.MeshBasicMaterial());
    disp.position.z = 0.056;
    patientRig.dispGroup.add(disp);
    screenMesh = disp;
  } else if (kind === 'robot') {
    patientRig = buildRobotPatient();
    // 病房走廊轨道
    trackGroup = new THREE.Group();
    const rail = new THREE.Mesh(new RoundedBoxGeometry(7.2, 0.08, 1.3, 2, 0.03), std(theme === 'dark' ? 0x2a3b49 : 0xe3eef0, { roughness: 0.6 }));
    rail.position.y = 0.04;
    trackGroup.add(rail);
    for (let p = -3; p <= 3; p += 1) {
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 1.1), std(p === 3 ? 0x2fbf71 : p === 0 ? 0x3fc7b8 : 0x8aa0aa));
      tick.position.set(p * 1.0, 0.09, 0);
      trackGroup.add(tick);
      const lab = labelSprite(String(p).replace('-', '−'), { scale: 0.42, w: 220 });
      lab.position.set(p * 1.0, 0.12, 0.95);
      trackGroup.add(lab);
    }
    const goal = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 10, 32), new THREE.MeshStandardMaterial({ color: 0x2fbf71, emissive: 0x2fbf71, emissiveIntensity: 0.6 }));
    goal.rotation.x = Math.PI / 2;
    goal.position.set(3, 0.1, 0);
    trackGroup.add(goal);
    trackGroup.position.set(0, 1.52, 0.1);
    groups.patient.add(trackGroup);
    patientRig.group.position.set(0, 1.6, 0.1);
  } else {
    patientRig = buildCartPatient();
    trackGroup = new THREE.Group();
    const loop = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.32, 10, 64), std(theme === 'dark' ? 0x2a3b49 : 0xdfe9eb, { roughness: 0.7 }));
    loop.rotation.x = Math.PI / 2;
    loop.scale.y = 0.62;
    loop.position.y = 0.04;
    trackGroup.add(loop);
    for (let k = 0; k < 4; k += 1) {
      const a = -Math.PI / 2 + (k / 4) * Math.PI * 2;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 8), std(0xc9d3da, { metalness: 0.6 }));
      post.position.set(Math.cos(a) * 2.75, 0.35, Math.sin(a) * 1.75);
      trackGroup.add(post);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xffb300, emissiveIntensity: 0.5 }));
      lamp.position.set(Math.cos(a) * 2.75, 0.76, Math.sin(a) * 1.75);
      lamp.userData.check = k;
      trackGroup.add(lamp);
    }
    trackGroup.position.set(0, 1.52, 0);
    groups.patient.add(trackGroup);
    patientRig.group.position.set(0, 1.56, 0);
  }
  groups.patient.add(patientRig.group);

  // 健康光环
  healthyRing = new THREE.Mesh(new THREE.TorusGeometry(kind === 'cart' ? 3.1 : 2.0, 0.05, 10, 64), new THREE.MeshBasicMaterial({ color: 0x3fe08f, transparent: true, opacity: 0.85 }));
  healthyRing.rotation.x = Math.PI / 2;
  healthyRing.position.set(0, 1.6, 0);
  healthyRing.visible = false;
  groups.patient.add(healthyRing);

  // bug 小怪兽
  bugSprite = makeBug();
  bugSprite.visible = false;
  groups.patient.add(bugSprite);
  updatePatientVisuals();
}

function makeBug() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 14), std(0x7b3fa0, { roughness: 0.35 }));
  body.scale.set(1, 0.8, 1.25);
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), std(0x5a2a7a, { roughness: 0.35 }));
  head.position.z = 0.3;
  g.add(head);
  [-1, 1].forEach((s) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff4d4d }));
    eye.position.set(s * 0.07, 0.06, 0.43);
    g.add(eye);
    for (let k = 0; k < 3; k += 1) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 6), std(0x3a1d4f));
      leg.position.set(s * 0.3, -0.08, -0.18 + k * 0.18);
      leg.rotation.z = s * 1.1;
      g.add(leg);
    }
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6), std(0x3a1d4f));
    ant.position.set(s * 0.07, 0.2, 0.38);
    ant.rotation.x = 0.6;
    ant.rotation.z = -s * 0.4;
    g.add(ant);
  });
  const spot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), std(0xc77dff));
  spot.position.set(0, 0.2, -0.05);
  g.add(spot);
  return g;
}

function setScreen(text, color) {
  if (!screenMesh) return;
  if (screenMesh.material.map) screenMesh.material.map.dispose();
  screenMesh.material.map = screenTexture(text, color);
  screenMesh.material.needsUpdate = true;
}

function updatePatientVisuals(animate = true) {
  if (!webglReady || !patientRig) return;
  const vs = visualState(game);
  const c = activeCase(game);
  const alarm = vs.alarm;
  const healthy = vs.healthy;
  patientRig.eyes.forEach((e) => e.material.color.set(healthy ? 0x4dff9e : alarm ? 0xff5a5a : 0x7fe6ff));
  if (healthyRing) {
    healthyRing.visible = healthy;
  }
  if (bugSprite) {
    bugSprite.visible = alarm;
    if (patientRig.kind === 'counter') bugSprite.position.set(1.05, 3.75, 0.6);
    else if (patientRig.kind === 'robot') bugSprite.position.set(patientRig.group.position.x, 4.3, 0.1);
    else bugSprite.position.set(patientRig.group.position.x, 3.6, patientRig.group.position.z);
  }
  if (patientRig.kind === 'counter') {
    const n = Math.max(0, Math.min(9, Math.round(vs.value)));
    patientRig.pills.forEach((p, i) => { p.visible = i < n; });
    const out = vs.output;
    const text = out === null || out === undefined ? (game.traceIndex < 0 && !game.compare ? String(Math.round(vs.value)) : '—') : String(out);
    const bad = alarm || (typeof out === 'number' && out !== vs.target && !healthy);
    setScreen(text, healthy ? '#4dff9e' : bad ? '#ff6b6b' : '#5ff2d0');
  } else if (patientRig.kind === 'robot') {
    const x = Math.max(-3.4, Math.min(3.4, vs.value)) * 1.0;
    const target = new THREE.Vector3(x, 1.6, 0.1);
    if (animate && !reducedMotion && patientRig.group.position.distanceTo(target) > 0.01) {
      tweenTo(patientRig.group, target, 0.45);
    } else patientRig.group.position.copy(target);
    patientRig.group.rotation.y = 0;
  } else {
    const steps = Math.max(0, vs.value);
    const ang = -Math.PI / 2 + steps * (Math.PI / 4);
    const pos = new THREE.Vector3(Math.cos(ang) * 2.2, 1.56, Math.sin(ang) * 2.2 * 0.62);
    if (animate && !reducedMotion && patientRig.group.position.distanceTo(pos) > 0.01) tweenTo(patientRig.group, pos, 0.4);
    else patientRig.group.position.copy(pos);
    patientRig.group.rotation.y = -ang;
    patientRig.lightBar.material.emissiveIntensity = alarm ? 2.2 : 0.8;
    patientRig.lightBar.material.color.set(alarm ? 0xff4d4d : 0x3d7bff);
    if (trackGroup) trackGroup.children.forEach((o) => {
      if (o.userData.check !== undefined) o.material.emissiveIntensity = o.userData.check < steps ? 1.6 : 0.4;
    });
  }
}

function tweenTo(obj, to, dur) {
  for (let i = tweens.length - 1; i >= 0; i -= 1) if (tweens[i].obj === obj) tweens.splice(i, 1);
  tweens.push({ obj, from: obj.position.clone(), to: to.clone(), t: 0, dur });
  wakeScene();
}

/* ---------- instruction nodes ---------- */
const nodePos = (i, n) => {
  const span = Math.min(7.8, (n - 1) * 2.05);
  const x = n === 1 ? 0 : -span / 2 + (span * i) / (n - 1);
  const y = 5.05 + Math.sin((i / Math.max(1, n - 1)) * Math.PI) * 0.25;
  return new THREE.Vector3(x - 0.6, y, -2.2);
};

function patchedLines(c) {
  const lines = [...c.code[lang]];
  let patch = c.patches[lang][c.correctPatch];
  if (c.code[lang][c.bugLine].startsWith('　') && !patch.startsWith('　')) patch = '　' + patch;
  lines[c.bugLine] = patch;
  return lines;
}

function codeForDisplay(c) {
  if (!c) return WORKSHOP_PROGRAMS[game.workshop.program].healthy[lang];
  if (c.workshop) return game.compare ? c.healthyCode[lang] : c.code[lang];
  if (game.compare || game.phase === 'healthy') return patchedLines(c);
  return c.code[lang];
}

function nodeTexture(num, code, state) {
  const dark = theme === 'dark';
  const palette = {
    idle: dark ? ['#132433', '#8fb3c9'] : ['#ffffff', '#34505c'],
    picked: ['#dfe9ff', '#1f4fb8'],
    active: ['#fff1c9', '#8a5a00'],
    bug: ['#ffd9d9', '#a32020'],
    done: ['#d9f8e6', '#126b3e'],
    compare: ['#d9f8e6', '#126b3e'],
  }[state] || ['#ffffff', '#34505c'];
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = palette[0]; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = palette[1];
    ctx.font = '800 40px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(String(num).padStart(2, '0'), 22, 44);
    let fs = 50;
    ctx.font = '700 ' + fs + 'px -apple-system, "PingFang SC", sans-serif';
    const text = code.trim();
    while (ctx.measureText(text).width > w - 40 && fs > 22) { fs -= 2; ctx.font = '700 ' + fs + 'px -apple-system, "PingFang SC", sans-serif'; }
    ctx.textAlign = 'center';
    ctx.fillText(text, w / 2, h / 2 + 30);
  }, 420, 220);
}

function rebuildNodes() {
  if (!webglReady) return;
  disposeGroup(groups.nodes);
  pickables = [];
  nodeMeshes = [];
  pulse = null;
  const c = activeCase(game);
  const lines = codeForDisplay(c);
  const n = lines.length;
  const bugVisible = c && (game.phase === 'operate' || game.phase === 'healthy') && !game.compare && !(game.phase === 'healthy' && !c.workshop);
  const entry = currentTraceEntry();
  const positions = [];
  lines.forEach((line, i) => {
    let state = 'idle';
    if (c && game.prediction === i && game.phase === 'predict') state = 'picked';
    if (entry && entry.line === i) state = game.compare ? 'compare' : 'active';
    if (bugVisible && c.bugLine === i) state = 'bug';
    if (c && game.phase === 'healthy' && !c.workshop && !game.compare && c.bugLine === i) state = 'done';
    const pos = nodePos(i, n);
    positions.push(pos);
    const color = NODE_COLORS[i % NODE_COLORS.length];
    const box = new THREE.Mesh(new RoundedBoxGeometry(1.55, 0.95, 0.34, 3, 0.1), std(color, { roughness: 0.35, metalness: 0.15, emissive: color, emissiveIntensity: state === 'idle' || state === 'picked' ? 0.08 : 0.55 }));
    box.position.copy(pos);
    if (state === 'bug') { box.material.emissive.set(0xff3030); box.material.emissiveIntensity = 0.7; }
    if (state === 'active') { box.material.emissive.set(0xffc23a); box.material.emissiveIntensity = 0.8; }
    if (state === 'done' || state === 'compare') { box.material.emissive.set(0x2fd67f); box.material.emissiveIntensity = 0.6; }
    if (state === 'picked') { box.material.emissive.set(0x3d6bff); box.material.emissiveIntensity = 0.6; }
    box.userData.line = i;
    groups.nodes.add(box);
    nodeMeshes.push(box);
    pickables.push(box);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.74), new THREE.MeshBasicMaterial({ map: nodeTexture(i + 1, line, state) }));
    face.position.copy(pos).add(new THREE.Vector3(0, 0, 0.2));
    face.userData.line = i;
    face.userData.base = pos.clone();
    groups.nodes.add(face);
    pickables.push(face);
    // 吊线
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.2, 6), std(0x9fb3bd, { metalness: 0.5 }));
    cable.position.set(pos.x, pos.y + 0.48 + 0.6, pos.z);
    groups.nodes.add(cable);
    if (c && game.prediction === i && (game.phase === 'predict' || game.phase !== 'predict')) {
      const marker = labelSprite('🔎 ' + T().predicted, { scale: 0.62, border: '#2f6fd6', fg: theme === 'dark' ? '#bcd3ff' : '#1f4fb8' });
      marker.position.copy(pos).add(new THREE.Vector3(0, 0.82, 0.1));
      marker.userData.marker = true;
      groups.nodes.add(marker);
    }
    if (bugVisible && c.bugLine === i) {
      const marker = labelSprite('🦠 ' + T().bugMark, { scale: 0.62, border: '#c43c3c', fg: theme === 'dark' ? '#ffb3b3' : '#a32020' });
      marker.position.copy(pos).add(new THREE.Vector3(0, -0.8, 0.1));
      marker.userData.marker = true;
      groups.nodes.add(marker);
    }
  });
  // 连接线
  for (let i = 0; i < positions.length - 1; i += 1) {
    const a = positions[i], b = positions[i + 1];
    const mid = a.clone().lerp(b, 0.5);
    const len = a.distanceTo(b);
    const link = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, len, 8), new THREE.MeshStandardMaterial({ color: 0x6fd8cc, emissive: 0x2aa99b, emissiveIntensity: 0.35 }));
    link.position.copy(mid);
    link.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    groups.nodes.add(link);
  }
  // 信号脉冲
  pulse = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff1a8 }));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.35 }));
  pulse.add(halo);
  if (entry && nodeMeshes[entry.line]) {
    pulse.position.copy(nodeMeshes[entry.line].position).add(new THREE.Vector3(0, 0, 0.45));
    pulse.visible = true;
  } else pulse.visible = false;
  groups.nodes.add(pulse);
  orientNodes();
}

const nodeBase = [];
function orientNodes() {
  if (!webglReady) return;
  const yaw = Math.atan2(camera.position.x - (-0.2), camera.position.z - (-2.2));
  groups.nodes.children.forEach((o) => {
    if (o.userData.base) o.position.set(o.userData.base.x, o.userData.base.y, o.userData.base.z + 0.2);
  });
}

function currentTraceEntry() {
  const c = activeCase(game);
  if (!c) return null;
  if (game.compare) return game.compareIndex >= 0 ? c.patchedTrace[game.compareIndex] : null;
  return game.traceIndex >= 0 ? c.trace[game.traceIndex] : null;
}

function rebuildLabels() {
  if (!webglReady) return;
  disposeGroup(groups.labels);
  const d = T();
  const vs = visualState(game);
  const bed = labelSprite(d.labelBed, { scale: 0.7 });
  bed.position.set(0, 0.55, 2.3);
  groups.labels.add(bed);
  const nodes = labelSprite(d.labelNodes, { scale: 0.7 });
  nodes.position.set(-0.6, 6.25, -2.2);
  groups.labels.add(nodes);
  if (vs.kind !== 'robot') {
    const tgt = labelSprite(d.labelTarget + ' ' + (vs.kind === 'counter' ? d.pillOut(vs.target) : d.stepOut(vs.target)), { scale: 0.62, border: '#2fbf71', fg: theme === 'dark' ? '#9bf0c0' : '#126b3e' });
    tgt.position.set(vs.kind === 'counter' ? -2.3 : 3.6, vs.kind === 'counter' ? 3.0 : 2.6, 0.8);
    groups.labels.add(tgt);
  }
}

/* ---------- FX ---------- */
function burst(pos, colors, count = 40, up = 2) {
  if (!webglReady || reducedMotion) return;
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const p = new THREE.Mesh(new THREE.TetrahedronGeometry(0.07 + Math.random() * 0.05), new THREE.MeshBasicMaterial({ color: colors[i % colors.length] }));
    p.position.copy(pos);
    const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5).normalize();
    p.userData.v = dir.multiplyScalar(1.2 + Math.random() * up);
    groups.fx.add(p);
    parts.push(p);
  }
  let t = 0;
  anims.push({
    update(dt) {
      t += dt;
      parts.forEach((p) => {
        p.userData.v.y -= 3 * dt;
        p.position.addScaledVector(p.userData.v, dt);
        p.rotation.x += 4 * dt; p.rotation.y += 3 * dt;
        p.scale.setScalar(Math.max(0.01, 1 - t / 1.4));
      });
      if (t > 1.4) { parts.forEach((p) => { groups.fx.remove(p); p.geometry.dispose(); p.material.dispose(); }); return false; }
      return true;
    },
  });
  wakeScene();
}

function healWave() {
  if (!webglReady || reducedMotion) return;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.06, 10, 64), new THREE.MeshBasicMaterial({ color: 0x3fe08f, transparent: true, opacity: 0.9 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, 1.7, 0);
  groups.fx.add(ring);
  let t = 0;
  anims.push({
    update(dt) {
      t += dt;
      const k = t / 1.6;
      ring.scale.setScalar(1 + k * 5);
      ring.material.opacity = Math.max(0, 0.9 * (1 - k));
      if (t > 1.6) { groups.fx.remove(ring); ring.geometry.dispose(); ring.material.dispose(); return false; }
      return true;
    },
  });
  burst(new THREE.Vector3(0, 3, 0), [0x3fe08f, 0x9bf0c0, 0xfff1a8, 0x7fe6ff], 60, 2.5);
}

function bugBurst() {
  const c = activeCase(game);
  if (!c || !webglReady) return;
  const node = nodeMeshes[c.bugLine];
  if (node) burst(node.position.clone().add(new THREE.Vector3(0, 0, 0.4)), [0xff5a3c, 0xffb13c, 0xffe08a, 0xff3c6e], 46, 2.2);
}

/* ---------- camera ---------- */
const camAnim = { active: false, pos: new THREE.Vector3(), look: new THREE.Vector3() };
let camPreset = 'hero';
function presetPose(name) {
  const narrow = window.innerWidth < 960;
  const shiftX = narrow ? 0 : 1.9; // 右侧病历台：注视点右移，让病床落在左侧可视区
  const lift = narrow ? (demo.active ? 3.2 : 2.0) : 0;
  if (name === 'front') return { pos: [shiftX, 4.2 + lift * 0.3, narrow ? 17 : 13.5], look: [shiftX, 2.8 - lift * 0.4, -0.6] };
  if (name === 'top') return { pos: [shiftX + 0.1, narrow ? 20 : 16, 5.5], look: [shiftX, 0.5, -0.5] };
  if (name === 'bed') return { pos: [shiftX * 0.6 + 3.2, 4.2, 6.4], look: [shiftX * 0.6, 2.4 - lift * 0.3, -0.4] };
  return { pos: [shiftX + (narrow ? 5.5 : 6.2), 6.4 + lift * 0.2, narrow ? 14.5 : 11.2], look: [shiftX, 2.9 - lift * 0.45, -0.8] };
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
  camera.fov = narrow ? 52 : 40;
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
  for (let i = tweens.length - 1; i >= 0; i -= 1) {
    const tw = tweens[i];
    tw.t += dt;
    const k = Math.min(1, tw.t / tw.dur);
    const e = 1 - Math.pow(1 - k, 3);
    tw.obj.position.lerpVectors(tw.from, tw.to, e);
    if (k >= 1) tweens.splice(i, 1); else moving = true;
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
  // 轻微的环境动效：bug 漂浮、健康光环旋转、节点轻微起伏；reduced-motion 时关闭
  if (ambientOn && !reducedMotion) {
    if (bugSprite && bugSprite.visible) { bugSprite.position.y += Math.sin(sceneClock * 5) * 0.004; bugSprite.rotation.y = Math.sin(sceneClock * 2) * 0.4; moving = true; }
    if (healthyRing && healthyRing.visible) { healthyRing.rotation.z = sceneClock * 0.6; moving = true; }
    nodeMeshes.forEach((m, i) => { m.position.y = nodePos(i, nodeMeshes.length).y + Math.sin(sceneClock * 1.4 + i) * 0.04; });
    if (pulse && pulse.visible) { pulse.scale.setScalar(1 + Math.sin(sceneClock * 6) * 0.15); moving = true; }
  }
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
    if (hit && hit.object.userData.line !== undefined) onPickLine(hit.object.userData.line);
  });
}

function refreshScene(animate = true) {
  if (!webglReady) return;
  rebuildNodes();
  updatePatientVisuals(animate);
  rebuildLabels();
  wakeScene();
}

/* ================= UI ================= */
function outputText(c, v) {
  if (v === null || v === undefined || v === '…') return '…';
  if (c.kind === 'counter') return T().pillOut(v);
  if (c.kind === 'robot') return T().posOut(String(v).replace('-', '−'));
  return T().stepOut(v);
}

function phaseLabel(c) {
  const d = T();
  if (game.phase === 'healthy' && c && c.workshop) return d.phaseFound;
  return { predict: d.phasePredict, trace: d.phaseTrace, operate: d.phaseOperate, healthy: d.phaseHealthy }[game.phase];
}

function statusText(c) {
  const d = T();
  if (game.compare) return d.statusCompare;
  if (game.phase === 'healthy') return c && c.workshop ? d.statusAlarm : d.statusHealthy;
  if (game.phase === 'operate') return d.statusAlarm;
  if (game.phase === 'trace') return d.statusChecking;
  return d.statusSick;
}

function tipText(c) {
  const d = T();
  if (!c) return d.wsPickBug;
  if (c.workshop) {
    if (game.phase === 'healthy') return d.wsFound(c.bugLine + 1);
    if (game.phase === 'predict') {
      if (game.prediction === null) return d.wsInjected(tx(c.bugLabel));
      return predictionCorrect(game) ? d.tipRightPrediction : d.tipWrongPrediction;
    }
    return d.tipTrace;
  }
  if (game.phase === 'predict') return game.prediction === null ? d.tipPredict : (predictionCorrect(game) ? d.tipRightPrediction : d.tipWrongPrediction);
  if (game.phase === 'trace') return d.tipTrace;
  if (game.phase === 'operate') return game.wrongPatch === null ? d.tipBug : d.tipWrongPatch;
  return d.tipHealed;
}

function renderUI() {
  const d = T();
  const c = activeCase(game);
  const workshop = game.mode === 'workshop';
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.documentElement.dataset.theme = theme;
  document.title = d.docTitle;
  document.querySelectorAll('[data-t]').forEach((el) => { const v = d[el.getAttribute('data-t')]; if (typeof v === 'string') el.textContent = v; });
  els.langBtn.textContent = lang === 'zh' ? 'EN' : '中';
  els.nogl.textContent = d.nogl;
  els.themeBtn.textContent = theme === 'light' ? '🌙' : '☀️';
  els.soundBtn.textContent = soundOn ? '🔊' : '🔇';
  els.soundBtn.setAttribute('aria-pressed', String(!soundOn));
  els.soundBtn.setAttribute('aria-label', soundOn ? d.soundOnLabel : d.soundOffLabel);
  els.reset.setAttribute('aria-label', d.reset);
  els.demoBtn.innerHTML = demo.active ? '■ <span>' + d.demoStop + '</span>' : '▶ <span>' + d.demoStart + '</span>';
  els.demoBtn.classList.toggle('is-active', demo.active);

  const currentMode = workshop ? 'workshop' : String(game.caseIndex);
  els.modePills.querySelectorAll('.mode-pill').forEach((b) => {
    const on = b.dataset.mode === currentMode;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-selected', String(on));
  });

  // HUD
  els.hudCase.textContent = workshop ? d.workshopCase : String(game.caseIndex + 1).padStart(2, '0');
  els.hudPhase.textContent = phaseLabel(c);
  els.hudStatus.textContent = statusText(c);

  // mission
  if (workshop) {
    const p = WORKSHOP_PROGRAMS[game.workshop.program];
    els.caseName.textContent = c ? tx(p.name) + ' · ' + tx(c.bugLabel) : tx(p.name);
    els.caseGoal.textContent = tx(p.goal);
  } else {
    els.caseName.textContent = tx(c.text.name);
    els.caseGoal.textContent = tx(c.text.goal);
  }
  els.progress.innerHTML = workshop
    ? '<span class="progress-dot is-done">' + game.workshopSolved.length + '</span><span style="font-size:12px;align-self:center;color:var(--muted)">' + d.wsCount(game.workshopSolved.length) + '</span>'
    : CASES.map((_, i) => {
      const state = game.solved.includes(i) ? 'is-done' : i === game.caseIndex ? 'is-current' : '';
      return '<span class="progress-dot ' + state + '">' + (game.solved.includes(i) ? '✓' : i + 1) + '</span>';
    }).join('');
  els.tip.textContent = tipText(c);

  // workshop card
  els.workshopCard.hidden = !workshop;
  if (workshop) {
    els.wsPrograms.innerHTML = WORKSHOP_PROGRAMS.map((p, i) => '<button class="preset-btn ' + (i === game.workshop.program ? 'is-active' : '') + '" type="button" data-program="' + i + '">' + ['💊', '🤖', '🚑'][i] + ' ' + tx(p.name) + '</button>').join('');
    const p = WORKSHOP_PROGRAMS[game.workshop.program];
    els.wsBugs.innerHTML = p.bugs.map((b, i) => '<button class="preset-btn is-bug ' + (i === game.workshop.bug ? 'is-active' : '') + '" type="button" data-bug="' + i + '">🦠 ' + tx(b.label) + (game.workshopSolved.includes('workshop-' + p.id + '-' + b.id) ? ' ✓' : '') + '</button>').join('');
    els.wsInfo.textContent = c ? (game.phase === 'healthy' ? d.wsFound(c.bugLine + 1) : d.wsInjected(tx(c.bugLabel))) : d.wsPickBug;
  }

  // code
  els.programName.textContent = c ? tx(c.text.program) : d.wsHealthyBadge;
  els.phaseBadge.textContent = phaseLabel(c);
  els.actionNudge.hidden = !(c && game.phase === 'predict' && game.prediction === null) || demo.active;
  const lines = codeForDisplay(c);
  const entry = currentTraceEntry();
  const bugVisible = c && (game.phase === 'operate' || (game.phase === 'healthy' && c.workshop)) && !game.compare;
  const healedLine = c && game.phase === 'healthy' && !c.workshop && !game.compare;
  els.codeList.innerHTML = lines.map((line, i) => {
    const classes = ['code-line'];
    if (c && game.prediction === i) classes.push('is-picked');
    if (entry && entry.line === i) classes.push(game.compare ? 'is-compare' : 'is-active');
    if (bugVisible && c.bugLine === i) classes.push('is-bug');
    if (healedLine && c.bugLine === i) classes.push('is-bug', 'is-healthy-line');
    let mark = '';
    if ((bugVisible || healedLine) && c.bugLine === i) mark = healedLine ? '✅' : '🦠';
    else if (c && game.prediction === i) mark = '🔎';
    return '<button class="' + classes.join(' ') + '" type="button" data-line="' + i + '" ' + (!c || game.phase !== 'predict' || demo.active ? 'disabled' : '') + '>'
      + '<span class="line-no">' + String(i + 1).padStart(2, '0') + '</span><span>' + line + '</span>'
      + '<span class="line-mark" aria-label="' + (mark ? ((bugVisible || healedLine) ? d.bugMark : d.predicted) : '') + '">' + mark + '</span></button>';
  }).join('');

  // monitor
  const vs = visualState(game);
  const varName = c ? c.varName : WORKSHOP_PROGRAMS[game.workshop.program].varName;
  let value = '—';
  if (c) {
    if (game.phase === 'healthy' && !c.workshop && !game.compare) value = c.healthyVars[c.varName];
    else if (entry) value = entry.vars[c.varName];
  }
  els.watchList.innerHTML = '<div class="watch-row"><span>' + varName + '</span><b>' + String(value).replace('-', '−') + '</b></div>';
  let out = '…';
  if (c) {
    if (game.phase === 'healthy' && !c.workshop && !game.compare) out = outputText(c, c.healthyOutput);
    else if (entry && entry.output !== null) out = outputText(c, entry.output);
  }
  els.outputValue.textContent = out;
  els.monitor.classList.toggle('alarm', Boolean(vs.alarm));
  els.monitor.classList.toggle('healthy', Boolean(vs.healthy && c));
  // 执行记录
  if (c && (game.compare ? game.compareIndex >= 0 : game.traceIndex >= 0)) {
    const trace = game.compare ? c.patchedTrace : c.trace;
    const upto = game.compare ? game.compareIndex : game.traceIndex;
    els.traceLog.innerHTML = trace.slice(0, upto + 1).map((e, i) => '<span class="trace-chip ' + (e.bug && !game.compare ? 'is-bug' : '') + '">' + d.logStep(i + 1, e.line + 1) + ' · ' + c.varName + '=' + String(e.vars[c.varName]).replace('-', '−') + '</span>').join('');
  } else els.traceLog.innerHTML = '';

  // surgery
  const operating = Boolean(c && !c.workshop && game.phase === 'operate');
  els.surgery.hidden = !operating;
  if (operating) {
    els.patches.innerHTML = c.patches[lang].map((patch, i) => '<button class="patch ' + (game.wrongPatch === i ? 'is-wrong' : '') + '" type="button" data-patch="' + i + '">💉 ' + patch + '</button>').join('');
  }

  // controls
  const canStep = Boolean(c) && (game.phase === 'predict' || game.phase === 'trace');
  els.stepBtn.hidden = !canStep;
  if (game.phase === 'predict') {
    els.stepBtn.disabled = !c || game.prediction === null;
    els.stepBtn.innerHTML = '🩺 <span>' + d[!c || game.prediction === null ? 'chooseLine' : 'startTrace'] + '</span>';
  } else if (game.phase === 'trace') {
    els.stepBtn.disabled = false;
    els.stepBtn.innerHTML = '👆 <span>' + d.nextStep + '</span>';
  }
  els.autoBtn.hidden = !(c && game.phase === 'trace');
  const healthyPhase = Boolean(c && game.phase === 'healthy');
  els.compareBtn.hidden = !healthyPhase;
  if (healthyPhase) {
    els.compareBtn.innerHTML = game.compare
      ? (game.compareIndex < c.patchedTrace.length - 1 && game.compareIndex >= 0 ? '▶ <span>' + d.compareStep + '</span>' : '✕ <span>' + d.compareStop + '</span>')
      : '🔁 <span>' + d.compare + '</span>';
    if (game.compare && game.compareIndex < 0) els.compareBtn.innerHTML = '▶ <span>' + d.compareStep + '</span>';
  }
  els.nextBtn.hidden = !(healthyPhase && !workshop);
  if (healthyPhase && !workshop) els.nextBtn.innerHTML = '<span>' + d[game.caseIndex >= CASES.length - 1 ? 'finishShift' : 'nextCase'] + '</span> →';
  els.win.hidden = !winOpen;
  if (demo.active) renderDemoCard();
}

/* ================= Actions ================= */
function onPickLine(i) {
  if (demo.active) return;
  const before = game;
  game = pickLine(game, i);
  if (game === before) return;
  tone('pick');
  window.cool?.track?.('predict-bug-line', { line: i + 1 });
  renderUI();
  refreshScene(false);
}

function onStep() {
  if (demo.active) return;
  if (game.phase === 'predict') {
    const before = game;
    game = startTrace(game);
    if (game === before) return;
    tone('confirm');
    persist();
  } else if (game.phase === 'trace') {
    game = stepTrace(game);
    afterStep();
  }
  renderUI();
  refreshScene();
}

function afterStep() {
  const c = activeCase(game);
  const entry = currentTraceEntry();
  if (entry && entry.bug) {
    tone('alarm');
    bugBurst();
    window.cool?.track?.('observe-bug', { line: c.bugLine + 1 });
    if (c.workshop) persist();
  } else tone('step');
}

function onAuto() {
  if (demo.active || game.phase !== 'trace') return;
  game = runToBug(game);
  afterStep();
  renderUI();
  refreshScene();
}

function onPatch(i) {
  if (demo.active) return;
  const before = game;
  game = applyPatch(game, i);
  if (game === before) return;
  if (game.phase === 'healthy') {
    tone('healed');
    healWave();
    persist();
    window.cool?.track?.('heal-program', { case: game.caseIndex + 1 });
  } else tone('wrong');
  renderUI();
  refreshScene();
}

function onCompare() {
  if (demo.active) return;
  const c = activeCase(game);
  if (!c || game.phase !== 'healthy') return;
  if (!game.compare) { game = toggleCompare(game); game = stepCompare(game); tone('confirm'); }
  else if (game.compareIndex < c.patchedTrace.length - 1) { game = stepCompare(game); tone('step'); }
  else { game = stepCompare(game); game = toggleCompare(game); }
  renderUI();
  refreshScene();
}

function onNext() {
  if (demo.active) return;
  const r = nextCase(game);
  if (r === 'done') {
    showWin();
    return;
  }
  game = r;
  winOpen = false;
  renderUI();
  rebuildPatient();
  refreshScene(false);
  window.cool?.stage?.('bug-hospital-case-' + (game.caseIndex + 1));
}

function showWin() {
  const d = T();
  els.report.innerHTML = CASES.map((_, i) => '<span>' + d.reportCase(i + 1) + '</span>').join('') + '<span>' + d.predictionScore(game.predictionHits.length) + '</span>';
  winOpen = true;
  renderUI();
  window.cool?.stage?.('bug-hospital-complete');
  window.cool?.complete?.();
}

function switchMode(mode) {
  winOpen = false;
  game = setMode(game, mode);
  renderUI();
  rebuildPatient();
  refreshScene(false);
  if (mode !== 'workshop') window.cool?.stage?.('bug-hospital-case-' + (game.caseIndex + 1));
}

/* ================= Guided demo ================= */
function clearDemoTimers() {
  if (demo.timerId) { clearTimeout(demo.timerId); demo.timerId = null; }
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
function stepsN(n) { for (let k = 0; k < n; k += 1) game = stepTrace(game); }
const demoCam = ['hero', 'front', 'front', 'front', 'hero'];
function applyDemoStep(i) {
  clearDemoTimers();
  demo.step = i;
  winOpen = false;
  const keepSolved = { solved: game.solved, predictionHits: game.predictionHits, workshopSolved: game.workshopSolved };
  if (i === 0) {
    game = { ...createGame(0), ...keepSolved };
  } else if (i === 1) {
    game = { ...createGame(0), ...keepSolved };
    game = pickLine(game, 3);
  } else if (i === 2) {
    game = { ...createGame(0), ...keepSolved };
    game = pickLine(game, 3);
    game = startTrace(game);
    game = runToBug(game);
  } else if (i === 3) {
    game = { ...createGame(1), ...keepSolved };
    game = pickLine(game, 2);
    game = startTrace(game);
    game = runToBug(game);
  } else {
    game = { ...createGame(1), ...keepSolved };
    game = pickLine(game, 2);
    game = startTrace(game);
    game = runToBug(game);
    game = applyPatch(game, 1);
  }
  renderUI();
  rebuildPatient();
  refreshScene(false);
  setCameraPreset(demoCam[i]);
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
    game: structuredClone(game), winOpen,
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
    winOpen = demo.saved.winOpen;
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
  rebuildPatient();
  refreshScene(false);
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
    if (soundOn) tone('pick');
  });
  els.themeBtn.addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    window.cool?.preferences?.setTheme?.(theme);
    try { localStorage.setItem('kidslab.theme', theme); } catch { /* ignore */ }
    applyTheme3D();
    renderUI();
    rebuildPatient();
    refreshScene(false);
  });
  els.langBtn.addEventListener('click', () => {
    lang = lang === 'zh' ? 'en' : 'zh';
    window.cool?.preferences?.setLang?.(lang);
    try { localStorage.setItem('kidslab.lang', lang); } catch { /* ignore */ }
    if (webglReady) buildEnvironment();
    renderUI();
    refreshScene(false);
  });
  els.modePills.addEventListener('click', (e) => {
    const b = e.target.closest('.mode-pill');
    if (!b) return;
    if (demo.active) stopDemo();
    switchMode(b.dataset.mode);
  });
  els.codeList.addEventListener('click', (e) => {
    const b = e.target.closest('[data-line]');
    if (b) onPickLine(Number(b.dataset.line));
  });
  els.patches.addEventListener('click', (e) => {
    const b = e.target.closest('[data-patch]');
    if (b) onPatch(Number(b.dataset.patch));
  });
  els.stepBtn.addEventListener('click', onStep);
  els.autoBtn.addEventListener('click', onAuto);
  els.compareBtn.addEventListener('click', onCompare);
  els.nextBtn.addEventListener('click', onNext);
  els.reset.addEventListener('click', () => {
    if (demo.active) stopDemo();
    game = resetCase(game);
    winOpen = false;
    renderUI();
    refreshScene(false);
  });
  els.replayBtn.addEventListener('click', () => {
    game = replay(game);
    winOpen = false;
    renderUI();
    rebuildPatient();
    refreshScene(false);
  });
  els.wsPrograms.addEventListener('click', (e) => {
    const b = e.target.closest('[data-program]');
    if (!b || demo.active) return;
    game = setWorkshopProgram(game, Number(b.dataset.program));
    tone('pick');
    renderUI();
    rebuildPatient();
    refreshScene(false);
  });
  els.wsBugs.addEventListener('click', (e) => {
    const b = e.target.closest('[data-bug]');
    if (!b || demo.active) return;
    game = injectBug(game, Number(b.dataset.bug));
    tone('inject');
    renderUI();
    refreshScene(false);
  });
  els.camPresets.addEventListener('click', (e) => {
    const b = e.target.closest('.cam-btn');
    if (b) setCameraPreset(b.dataset.cam);
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && demo.active) stopDemo();
  });
}

/* ================= Boot ================= */
document.documentElement.dataset.theme = theme;
initThree();
bindEvents();
renderUI();
rebuildPatient();
refreshScene(false);
setCameraPreset('hero', true);
wakeScene();
window.__bugHospital = {
  getState: () => structuredClone(game),
  isDemo: () => demo.active,
};
