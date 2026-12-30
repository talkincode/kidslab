import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { circumference, ratio, acceptGuess, forwardDistance, reverseDiameter, judgeForward, judgeReverse } from './model.mjs';

const I18N = {
  zh: {
    doc: '滚轮乐园 · KidsLab', back: '返回平台', title: '滚轮乐园', guidedDemo: '完整演示', controls: '乐园台', workbench: '乐园台',
    eyebrow: '圆的周长与面积', hero: '把 π 亲手滚出来', modeLabel: '模式', recordLabel: '实测',
    tip0: '车轮蘸了颜料：拖动它或点「滚一圈」，看看滚一圈能画出多长的线。',
    tabRoll: 'A 滚出 π', tabArea: 'B 拼出面积', tabChallenge: 'C 算路程',
    rollTitle: '滚出 π', radius: '车轮大小', autoRoll: '滚一圈', squareRoll: '方轮试试',
    rollTip: '拖动车轮或点「滚一圈」。轮子转满一圈，地上的颜料线就正好是圆的周长。',
    ratio: (c, d, r) => '颜料线 ' + c + ' ÷ 直径 ' + d + ' = ' + r,
    tableHead: '直径 / 颜料线 / 线÷直径',
    needMore: (n) => (n === 1 ? '再换 1 种大小的轮子滚一次，就能比一比了' : '再换 ' + n + ' 种大小的轮子滚滚看'),
    guessAsk: '三种轮子都滚过了。看表格最后一列——这个倍数大约是几？',
    guessBtn: '就是它！',
    guessRetry: '再看看表格最后一列，那三个数字都接近多少？',
    guessOk: '你自己量出来的这个数，名字叫 π（读作「派」）。不管轮子多大，圆的周长都是直径的 π 倍。',
    guessDone: '你的发现：周长 ÷ 直径 = π ≈ 3.14',
    squareTip: '方轮子一颠一颠，小人都被甩飞了。圆轮子中心到地面永远一样高（都是半径），滚起来才平稳。',
    rollDone: '数数看：这条线有几个直径？',
    lblD: '直径 d', lblPaint: '蘸好颜料啦', lblUnit: '下面每格 = 1 个直径', lblClunk: '哐当！',
    areaTitle: '拼出面积', slices: '切几片', slice: '切开', rearrange: '拼成长方形', unarrange: '变回圆形',
    areaTip: '先点「切开」，再点「拼成长方形」。切的片数越多，拼出来越像长方形。',
    areaSliceTip: (n) => '切成了 ' + n + ' 片！现在点「拼成长方形」。',
    areaMagic: '一片朝上、一片朝下：长≈半个圆周=πr，宽=半径 r，所以圆面积 = πr × r = πr²！',
    areaBackTip: '拼回圆形了。换个片数再切一次试试！',
    pickSlice: '先点右边的「切开」', lblSlices: (n) => n + ' 片',
    lblLen: '长 ≈ 半个圆周 = πr', lblWid: '宽 = r', lblR: '半径 r',
    formula: '面积 = πr²',
    challengeTitle: '算路程', verify: '看结果', nextQ: '下一题',
    chGo: '先自己算一算，再点「看结果」让轮子滚给你看。',
    qForward: (d, laps) => '车轮直径 ' + d + ' 米，向前滚 ' + laps + ' 圈，一共前进多少米？（保留 1 位小数）',
    qReverse: (dist, laps) => '要正好滚 ' + laps + ' 圈走完 ' + dist + ' 米，该选直径多少米的轮子？',
    ok: '答对了！轮子正好滚到你算的位置 ✅',
    close: (ans) => '很接近了！答案约是 ' + ans + ' 米。',
    miss: (ans) => '别急：路程 = 直径 × 3.14 × 圈数，答案约是 ' + ans + ' 米。',
    done: '6 题全部完成！你已经会用 π 算轮子走多远了。',
    chD: (d) => '直径 ' + d + ' 米', chLaps: (n) => '滚 ' + n + ' 圈',
    chDist: (x) => '一共 ≈ ' + x + ' 米', chFinish: (x) => '终点 ' + x + ' 米',
    camHero: '全景', camWheel: '车轮', camTrack: '跑道', camTop: '俯瞰',
    camHint: '拖动车轮或点「滚一圈」，看颜料线有几个直径长',
    demoWhatTag: '这是什么', demoHowTag: '怎么玩', demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始玩',
    demo: [
      { title: '第 1 步：滚轮乐园', what: '这是一座游乐园跑道。蘸了颜料的车轮滚一圈，地上会留下一条颜料线。', how: '先看车轮、起点旗和跑道，准备亲手滚出这条线。' },
      { title: '第 2 步：滚一圈', what: '圆轮转满一圈，颜料线的长度就是这个圆的周长。', how: '点「滚一圈」，看轮子转起来，颜料线跟着变长。' },
      { title: '第 3 步：用直径去量', what: '颜料线下面，一格就是一个直径。滚完一圈，大约能摆下 3 个直径。', how: '换几种大小的轮子再滚，比较「颜料线 ÷ 直径」。' },
      { title: '第 4 步：拼出面积', what: '把圆切成扇形，一片朝上、一片朝下，可以拼成近似的长方形。', how: '切的片数越多，拼出来越像长方形，面积就是 πr²。' },
      { title: '第 5 步：算路程', what: '知道直径和圈数，就能算出轮子前进多远。', how: '先自己算，再点「看结果」，看轮子是不是滚到你算的位置。' },
    ],
  },
  en: {
    doc: 'Rolling Wheel Park · KidsLab', back: 'Back to platform', title: 'Rolling Wheel Park', guidedDemo: 'Guided demo', controls: 'Park desk', workbench: 'Park desk',
    eyebrow: 'Circumference & area of a circle', hero: 'Roll out π with your own hands', modeLabel: 'Mode', recordLabel: 'Trials',
    tip0: 'The wheel is dipped in paint: drag it or tap “Roll one turn” and see how long a line one turn draws.',
    tabRoll: 'A Roll out π', tabArea: 'B Build area', tabChallenge: 'C Distance quiz',
    rollTitle: 'Roll out π', radius: 'Wheel size', autoRoll: 'Roll one turn', squareRoll: 'Try a square wheel',
    rollTip: 'Drag the wheel or tap “Roll one turn”. One full turn paints a line exactly one circumference long.',
    ratio: (c, d, r) => 'Paint line ' + c + ' ÷ diameter ' + d + ' = ' + r,
    tableHead: 'Diameter / paint line / line÷diameter',
    needMore: (n) => (n === 1 ? 'Roll one more wheel size, then you can compare' : 'Try ' + n + ' more wheel sizes'),
    guessAsk: 'Three wheels rolled. Look at the last column — about what number is it?',
    guessBtn: 'That’s it!',
    guessRetry: 'Look at the last column again — what number are those three close to?',
    guessOk: 'The number you measured is called π (say “pie”). However big the wheel, a circle’s circumference is π times its diameter.',
    guessDone: 'Your finding: circumference ÷ diameter = π ≈ 3.14',
    squareTip: 'The square wheel bumps along and launches the rider. A round wheel keeps its center at the same height (one radius), so it rolls smoothly.',
    rollDone: 'Count them: how many diameters long is this line?',
    lblD: 'diameter d', lblPaint: 'Paint loaded!', lblUnit: 'each block below = 1 diameter', lblClunk: 'CLUNK!',
    areaTitle: 'Build area', slices: 'Slices', slice: 'Slice it', rearrange: 'Make a rectangle', unarrange: 'Back to circle',
    areaTip: 'Tap “Slice it”, then “Make a rectangle”. More slices make a neater rectangle.',
    areaSliceTip: (n) => 'Sliced into ' + n + ' pieces! Now tap “Make a rectangle”.',
    areaMagic: 'One piece up, one piece down: length ≈ half the circumference = πr, width = radius r, so area = πr × r = πr²!',
    areaBackTip: 'Back to a circle. Try a different number of slices!',
    pickSlice: 'Tap “Slice it” to start', lblSlices: (n) => n + ' pieces',
    lblLen: 'length ≈ half circumference = πr', lblWid: 'width = r', lblR: 'radius r',
    formula: 'Area = πr²',
    challengeTitle: 'Distance quiz', verify: 'Show result', nextQ: 'Next',
    chGo: 'Work it out first, then tap “Show result” to watch the wheel roll.',
    qForward: (d, laps) => 'A wheel with diameter ' + d + ' m rolls ' + laps + ' turns. How many meters does it travel? (1 decimal)',
    qReverse: (dist, laps) => 'To cover ' + dist + ' m in exactly ' + laps + ' turns, which wheel diameter do you pick?',
    ok: 'Correct! The wheel lands right where you predicted ✅',
    close: (ans) => 'So close! The answer is about ' + ans + ' m.',
    miss: (ans) => 'Remember: distance = diameter × 3.14 × turns. The answer is about ' + ans + ' m.',
    done: 'All 6 done! Now you can predict how far a wheel travels with π.',
    chD: (d) => 'diameter ' + d + ' m', chLaps: (n) => n + ' turns',
    chDist: (x) => 'total ≈ ' + x + ' m', chFinish: (x) => 'finish ' + x + ' m',
    camHero: 'Overview', camWheel: 'Wheel', camTrack: 'Track', camTop: 'Top',
    camHint: 'Drag the wheel or tap Roll one turn, then count the diameters',
    demoWhatTag: 'What is this', demoHowTag: 'How to play', demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Start',
    demo: [
      { title: 'Step 1: Rolling park', what: 'This is a park track. A painted wheel leaves a paint line after one full turn.', how: 'Look at the wheel, the start flag and the track.' },
      { title: 'Step 2: One turn', what: 'One full turn paints a line as long as the circumference.', how: 'Tap Roll one turn and watch the paint line grow.' },
      { title: 'Step 3: Measure with diameters', what: 'Each block under the paint line is one diameter. One turn is about 3 diameters.', how: 'Roll different wheel sizes and compare paint line ÷ diameter.' },
      { title: 'Step 4: Build the area', what: 'Slice the circle and rearrange the sectors into a near rectangle.', how: 'More slices make a neater rectangle. The area is πr².' },
      { title: 'Step 5: Distance quiz', what: 'Diameter and turns tell how far the wheel travels.', how: 'Calculate first, then tap Show result and watch the wheel.' },
    ],
  },
};

const $ = (s) => document.querySelector(s);
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};
let lang = store.get('kidslab.lang') || (navigator.language?.startsWith('zh') ? 'zh' : 'en');
if (!I18N[lang]) lang = 'zh';
let theme = store.get('kidslab.theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
const t = (key) => I18N[lang][key] ?? I18N.zh[key] ?? key;

const canvas = $('#stage');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('#nogl').hidden = false; }
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 160);
const controls = renderer ? new OrbitControls(camera, canvas) : null;
if (controls) {
  controls.enableDamping = true;
  controls.enableRotate = false;
  controls.enablePan = false;
  controls.enableZoom = false;
}
function detectSoftware() {
  try {
    const gl = renderer.getContext();
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
    return /swiftshader|llvmpipe|software/i.test(name);
  } catch { return false; }
}
const softwareGL = renderer ? detectSoftware() : false;
if (renderer) {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  if (!softwareGL) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  }
}

function labelSprite(text, opt = {}) {
  const c = document.createElement('canvas');
  c.width = opt.w || 768; c.height = opt.h || 160;
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = opt.bg || 'rgba(255,248,230,0.94)';
  g.strokeStyle = opt.stroke || '#3a2a1a';
  g.lineWidth = 8;
  const r = 36;
  g.beginPath();
  g.moveTo(r, 8); g.arcTo(c.width - 8, 8, c.width - 8, c.height - 8, r); g.arcTo(c.width - 8, c.height - 8, 8, c.height - 8, r); g.arcTo(8, c.height - 8, 8, 8, r); g.arcTo(8, 8, c.width - 8, 8, r); g.closePath();
  g.fill(); g.stroke();
  g.fillStyle = opt.color || '#2a2118';
  g.font = '800 ' + (opt.size || 64) + 'px sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, c.height / 2 + 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(opt.sx || 2.1, opt.sy || 0.62, 1);
  sp.userData.canvas = c;
  return sp;
}
function setLabel(sprite, text, opt = {}) {
  if (!sprite) return;
  const c = sprite.userData.canvas;
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = opt.bg || 'rgba(255,248,230,0.94)';
  g.strokeStyle = '#3a2a1a'; g.lineWidth = 8;
  const r = 36;
  g.beginPath();
  g.moveTo(r, 8); g.arcTo(c.width - 8, 8, c.width - 8, c.height - 8, r); g.arcTo(c.width - 8, c.height - 8, 8, c.height - 8, r); g.arcTo(8, c.height - 8, 8, 8, r); g.arcTo(8, 8, c.width - 8, 8, r); g.closePath();
  g.fill(); g.stroke();
  g.fillStyle = opt.color || '#2a2118';
  g.font = '800 ' + (opt.size || 64) + 'px sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, c.height / 2 + 4);
  sprite.material.map.needsUpdate = true;
}

let mode = 'roll';
let radius = 60;
let roll = 0;
let rolling = false;
let square = { on: false, p: 0 };
const records = [];
let guessed = false;
let guessMsgKey = '';
let slices = 16;
let areaAnim = 0;
let areaTarget = 0;
let areaSliced = false;
let score = 0;
let qIndex = 0;
const questions = [
  { type: 'forward', d: 2, laps: 3 }, { type: 'forward', d: 1.5, laps: 4 }, { type: 'forward', d: 0.8, laps: 10 },
  { type: 'reverse', dist: 31.4, laps: 5, choices: [1, 2, 3] }, { type: 'reverse', dist: 18.8, laps: 4, choices: [1.5, 2.5, 3] },
  { type: 'forward', d: 3, laps: 2 },
];
let muted = false;
let actx = null;
const demo = { active: false, step: 0, snap: null };
const cam = { name: 'hero' };

function tone(freq, dur = 0.12, delay = 0, type = 'sine') {
  if (muted) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const o = actx.createOscillator(); const g = actx.createGain(); const t0 = actx.currentTime + delay;
    o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(0.12, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g).connect(actx.destination); o.start(t0); o.stop(t0 + dur + 0.03);
  } catch {}
}
const fmt = (n) => (Math.round(n * 10) / 10).toFixed(1);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, p) => a + (b - a) * p;
const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

const world = new THREE.Group();
scene.add(world);
let wheel, rider, squareWheel, squareRider, paintLine, blocks = [], diameterLabel, statusLabel, areaGroup, flag, finishFlag;
const labels = {};

function buildWorld() {
  scene.background = new THREE.Color(theme === 'dark' ? 0x1b2740 : 0x8fd0f2);
  scene.fog = new THREE.Fog(theme === 'dark' ? 0x1b2740 : 0xb9e4f7, 18, 42);
  scene.add(new THREE.HemisphereLight(0xfff6e0, 0x6aa05a, 0.95));
  const sun = new THREE.DirectionalLight(0xfff1d0, 1.15);
  sun.position.set(-4, 10, 6);
  scene.add(sun);

  const ground = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshStandardMaterial({ color: 0x7dbe62, roughness: 0.9 }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  const road = new THREE.Mesh(new THREE.BoxGeometry(16, 0.12, 2.4), new THREE.MeshStandardMaterial({ color: 0x6d6a78, roughness: 0.7 }));
  road.position.set(0.4, 0.06, 0.2);
  scene.add(road);
  const curb = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.16, 0.18), new THREE.MeshStandardMaterial({ color: 0xf0d48a }));
  curb.position.set(0.4, 0.1, 1.45);
  scene.add(curb);

  [[-8, -6, 4.2], [2, -8, 5.5], [9, -5.5, 4]].forEach(([x, z, r]) => {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 10), new THREE.MeshStandardMaterial({ color: 0x5ea34e, roughness: 0.92 }));
    hill.scale.y = 0.38;
    hill.position.set(x, -0.5, z);
    scene.add(hill);
  });
  for (let i = 0; i < 9; i++) {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 1.1, 7), new THREE.MeshStandardMaterial({ color: 0x7a4a28 }));
    trunk.position.y = 0.55;
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 10), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x2f8a42 : 0x247538 }));
    crown.position.y = 1.4;
    tree.add(trunk, crown);
    tree.position.set(-8 + i * 1.8, 0, -4.6 - (i % 3) * 0.3);
    scene.add(tree);
  }

  const ferris = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.07, 8, 28), new THREE.MeshStandardMaterial({ color: 0xf2c14e, metalness: 0.45, roughness: 0.3 }));
  ferris.add(rim);
  for (let i = 0; i < 8; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.05, 3.3, 0.05), new THREE.MeshStandardMaterial({ color: 0xf7e7b0 }));
    spoke.rotation.z = (i * Math.PI) / 8;
    ferris.add(spoke);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 0.28), new THREE.MeshStandardMaterial({ color: [0xff6b6b, 0x4dabf7, 0xffd43b, 0x69db7c][i % 4], roughness: 0.4 }));
    const a = (i / 8) * Math.PI * 2;
    cab.position.set(Math.cos(a) * 1.7, Math.sin(a) * 1.7, 0.12);
    ferris.add(cab);
  }
  const standL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.2, 8), new THREE.MeshStandardMaterial({ color: 0xd9486a }));
  standL.position.set(-0.45, -1.5, 0); standL.rotation.z = 0.25;
  const standR = standL.clone(); standR.position.x = 0.45; standR.rotation.z = -0.25;
  ferris.add(standL, standR);
  ferris.position.set(-3.6, 2.8, -5.4);
  ferris.name = 'ferris';
  scene.add(ferris);

  const tent = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.5, 1.1, 12), new THREE.MeshStandardMaterial({ color: 0xfff4dc }));
  body.position.y = 0.55;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.1, 12), new THREE.MeshStandardMaterial({ color: 0xe24b4b }));
  roof.position.y = 1.6;
  tent.add(body, roof);
  tent.position.set(5.4, 0, -4.4);
  scene.add(tent);

  [[-3.4, 3.3], [3.6, 3.5], [-1.2, 4.1], [1.8, 4.3], [5.2, 2.8], [-5.2, 2.6]].forEach(([x, z], i) => {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.24, 8), new THREE.MeshStandardMaterial({ color: 0xc46a3a }));
    pot.position.set(x, 0.12, z);
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshStandardMaterial({ color: [0xff7aa2, 0xffd15a, 0xffffff, 0xff8d5a][i % 4], emissive: 0x442200, emissiveIntensity: 0.12 }));
    bloom.position.set(x, 0.36, z);
    scene.add(pot, bloom);
  });
  [[-4.6, 3.8], [4.4, 3.9], [0.2, 4.6]].forEach(([x, z]) => {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.4), new THREE.MeshStandardMaterial({ color: 0xa86a38 }));
    bench.position.set(x, 0.38, z);
    scene.add(bench);
  });

  [[-2.6, 5.4], [0.4, 5.8], [2.6, 5.2], [-4.2, 5.0], [4.6, 5.6]].forEach(([x, z], i) => {
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x3e8f45 : 0x2f7a3a }));
    bush.scale.y = 0.7; bush.position.set(x, 0.22, z); scene.add(bush);
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshStandardMaterial({ color: [0xff7aa2, 0xffd15a, 0xffffff][i % 3], emissive: 0x331100, emissiveIntensity: 0.2 }));
    bloom.position.set(x + 0.28, 0.28, z + 0.1); scene.add(bloom);
  });

  wheel = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.22, 36), new THREE.MeshStandardMaterial({ color: 0xf0b429, metalness: 0.35, roughness: 0.32 }));
  tire.rotation.x = Math.PI / 2;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.22, 16), new THREE.MeshStandardMaterial({ color: 0xfff4d0, metalness: 0.3 }));
  hub.rotation.x = Math.PI / 2;
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.62, 32), new THREE.MeshStandardMaterial({ color: 0xffe08a, roughness: 0.4, side: THREE.DoubleSide }));
  wheel.add(tire, hub, face);
  for (let i = 0; i < 8; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.28, 0.05), new THREE.MeshStandardMaterial({ color: 0xffe8a3 }));
    spoke.rotation.z = (i * Math.PI) / 8;
    wheel.add(spoke);
  }
  const mark = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshStandardMaterial({ color: 0xe23b6a, emissive: 0xaa2048, emissiveIntensity: 0.4 }));
  mark.position.set(0, -0.72, 0.12);
  wheel.add(mark);
  rider = new THREE.Group();
  const bodyR = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.22, 4, 8), new THREE.MeshStandardMaterial({ color: 0x3d7bd6 }));
  bodyR.position.y = 0.28;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), new THREE.MeshStandardMaterial({ color: 0xffe0bd }));
  head.position.y = 0.62;
  const eyeM = new THREE.MeshStandardMaterial({ color: 0x1b1b1b });
  [-0.06, 0.06].forEach((x) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), eyeM); e.position.set(x, 0.66, 0.15); rider.add(e); });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 10, Math.PI), new THREE.MeshStandardMaterial({ color: 0x8a3b32 }));
  smile.position.set(0, 0.58, 0.15); smile.rotation.z = Math.PI;
  rider.add(bodyR, head, smile);
  rider.position.y = 0.78;
  wheel.add(rider);
  scene.add(wheel);

  squareWheel = new THREE.Group();
  const sq = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 0.28), new THREE.MeshStandardMaterial({ color: 0xf0a04b, roughness: 0.45 }));
  squareWheel.add(sq);
  squareRider = rider.clone();
  squareRider.position.y = 0.85;
  squareWheel.add(squareRider);
  squareWheel.visible = false;
  scene.add(squareWheel);

  paintLine = new THREE.Mesh(new THREE.BoxGeometry(1, 0.04, 0.28), new THREE.MeshStandardMaterial({ color: 0xff5d8f, emissive: 0xff3d78, emissiveIntensity: 0.35 }));
  paintLine.position.y = 0.14;
  scene.add(paintLine);
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(1, 0.05, 0.32), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xffd166 : 0xff9f68 }));
    b.position.y = 0.13;
    b.visible = false;
    blocks.push(b);
    scene.add(b);
  }
  flag = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 8), new THREE.MeshStandardMaterial({ color: 0xf4f0e6 }));
  pole.position.y = 0.55;
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.28), new THREE.MeshStandardMaterial({ color: 0xff5a5a, side: THREE.DoubleSide }));
  cloth.position.set(0.24, 0.92, 0);
  flag.add(pole, cloth);
  scene.add(flag);
  finishFlag = flag.clone();
  finishFlag.visible = false;
  scene.add(finishFlag);

  diameterLabel = labelSprite('直径 d');
  statusLabel = labelSprite('蘸好颜料啦'); statusLabel.visible = false;
  scene.add(diameterLabel, statusLabel);
  areaGroup = new THREE.Group();
  scene.add(areaGroup);
}

function wheelRadius() { return 0.42 + (radius - 35) / 60 * 0.38; }
function startX() { return -4.6; }

function placeWheel() {
  const r = wheelRadius();
  const circ = Math.PI * 2 * r;
  const x = startX() + circ * roll;
  wheel.scale.setScalar(r / 0.72);
  wheel.position.set(x, r * (r / 0.72) / (r / 0.72), 0.25);
  wheel.position.y = r;
  wheel.rotation.y = 0;
  wheel.rotation.z = -roll * Math.PI * 2;
  wheel.visible = mode === 'roll' && !square.on || mode === 'challenge';
  flag.position.set(startX(), 0, 0.9);
  const covered = circ * roll;
  paintLine.visible = mode !== 'area' && roll > 0.01 && !square.on;
  paintLine.scale.x = Math.max(0.02, covered);
  paintLine.position.set(startX() + covered / 2, 0.14, 0.25);
  const d = 2 * r;
  blocks.forEach((b, k) => {
    const bs = k * d;
    const show = mode === 'roll' && covered > bs + 0.02 && !square.on;
    b.visible = show;
    if (!show) return;
    const full = k < 3 ? d : Math.max(0.05, circ - 3 * d);
    const w = Math.min(full, covered - bs);
    b.scale.x = Math.max(0.02, w);
    b.position.set(startX() + bs + w / 2, 0.13, 1.05);
  });
  diameterLabel.position.set(camera.aspect < 0.85 ? x + 2.15 : x - r - 1.15, camera.aspect < 0.85 ? r - 0.15 : r + 0.15, 0.55);
  setLabel(diameterLabel, t('lblD'));
  diameterLabel.visible = mode === 'roll' && !square.on;
  if (square.on && mode === 'roll') {
    squareWheel.visible = true;
    wheel.visible = false;
    const p = square.p;
    squareWheel.position.set(startX() + 4.2 * p, 0.58 + Math.abs(Math.sin(p * Math.PI * 8)) * 0.45, 0.25);
    squareWheel.rotation.z = -p * Math.PI * 4;
    squareRider.position.y = 0.85 + p * 0.8;
    setLabel(statusLabel, t('lblClunk'), { bg: 'rgba(255, 214, 90, 0.95)' });
    statusLabel.position.set(squareWheel.position.x, 2.1, 0.4);
    statusLabel.visible = true;
  } else {
    squareWheel.visible = false;
    if (mode === 'roll') {
      statusLabel.visible = true;
      setLabel(statusLabel, roll >= 0.99 ? t('rollDone') : t('lblPaint'), { bg: roll >= 0.99 ? 'rgba(255, 214, 90, 0.95)' : 'rgba(255,248,230,0.94)' });
      statusLabel.position.set(startX() + circ * 0.45, 2.15, 0.3);
    }
  }
}

function rebuildArea() {
  while (areaGroup.children.length) {
    const c = areaGroup.children.pop();
    c.geometry?.dispose?.();
  }
  areaGroup.visible = mode === 'area';
  areaGroup.position.x = camera.aspect < 0.85 ? -0.7 : -1.5;
  if (mode !== 'area') return;
  statusLabel.visible = false;
  diameterLabel.visible = false;
  wheel.visible = false;
  paintLine.visible = false;
  blocks.forEach((b) => { b.visible = false; });
  squareWheel.visible = false;
  const n = slices;
  const r = 1.35;
  if (!areaSliced) {
    const disk = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.16, 48), new THREE.MeshStandardMaterial({ color: 0xffb703, roughness: 0.45 }));
    disk.position.set(-0.4, 0.2, 0.2);
    areaGroup.add(disk);
    const rad = labelSprite(t('lblR'));
    rad.position.set(0.5, 0.7, 0.6);
    areaGroup.add(rad);
    const tip = labelSprite(t('pickSlice'));
    tip.position.set(-0.4, 2.0, 0.4);
    areaGroup.add(tip);
    return;
  }
  const th = Math.PI * 2 / n;
  for (let i = 0; i < n; i++) {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.absarc(0, 0, r, Math.PI / 2 - th / 2, Math.PI / 2 + th / 2, false);
    shape.lineTo(0, 0);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: false });
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: i % 2 ? 0xffb703 : 0xff8f3d, roughness: 0.42 }));
    const mid = -Math.PI / 2 + i * th + th / 2;
    const pe = ease(clamp01((areaAnim - (i / n) * 0.3) / 0.7));
    const b = 2 * r * Math.sin(th / 2);
    const h = r * Math.cos(th / 2);
    const rowW = (n + 1) * b / 2;
    const x0 = -0.4 - rowW / 2 + b / 2;
    const from = new THREE.Vector3(-0.4 + Math.cos(mid) * 0.08, 0.2, 0.2 + Math.sin(mid) * 0.08);
    const to = new THREE.Vector3(x0 + i * b / 2, 0.22, i % 2 ? 1.15 : 1.15 + h);
    mesh.position.lerpVectors(from, to, pe);
    mesh.rotation.x = -Math.PI / 2;
    const circRot = mid;
    const rowRot = i % 2 ? Math.PI : 0;
    mesh.rotation.z = circRot + (rowRot - circRot) * pe;
    areaGroup.add(mesh);
  }
  const tag = labelSprite(areaAnim > 0.9 ? t('lblLen') : t('lblSlices')(n), { sx: 2.4 });
  tag.position.set(-0.4, 2.3, 0.2);
  areaGroup.add(tag);
  if (areaAnim > 0.9) {
    const wid = labelSprite(t('lblWid'));
    wid.position.set(camera.aspect < 0.85 ? -1.5 : -3.3, 0.8, 1.6);
    areaGroup.add(wid);
  }
}

function placeChallenge() {
  if (mode !== 'challenge') { finishFlag.visible = false; return; }
  const q = questions[qIndex];
  const isFwd = q.type === 'forward';
  const ans = isFwd ? forwardDistance(q.d, q.laps) : reverseDiameter(q.dist, q.laps);
  const d = isFwd ? q.d : Number($('#wheelChoice').value) || ans;
  const laps = q.laps;
  const r = Math.max(0.22, d * 0.28);
  const circ = Math.PI * 2 * r;
  const total = Math.max(circ * laps, isFwd ? 0 : q.dist * (circ / (Math.PI * d)));
  const scale = 8.2 / Math.max(total, 0.1);
  const rr = r * scale;
  const cc = circ * scale;
  const p = clamp01(roll);
  const dist = cc * laps * p;
  wheel.visible = true;
  wheel.scale.setScalar(rr / 0.72);
  wheel.position.set(startX() + dist, rr, 0.25);
  wheel.rotation.y = 0;
  wheel.rotation.z = -p * Math.PI * 2 * laps;
  paintLine.visible = p > 0.01;
  paintLine.scale.x = Math.max(0.02, dist);
  paintLine.position.set(startX() + dist / 2, 0.14, 0.25);
  finishFlag.visible = !isFwd;
  if (!isFwd) {
    const fx = startX() + q.dist * (cc / (Math.PI * d));
    finishFlag.position.set(fx, 0, 0.9);
  }
  diameterLabel.visible = true;
  setLabel(diameterLabel, t('chD')(d));
  diameterLabel.position.set(startX() + 1.4, 2.3, 0.4);
  statusLabel.visible = true;
  setLabel(statusLabel, p >= 0.99 ? t('chDist')(fmt(Math.PI * d * laps)) : t('chLaps')(laps));
  statusLabel.position.set(startX() + Math.max(1.6, dist), 2.2, 0.5);
}

function syncScene() {
  scene.background = new THREE.Color(theme === 'dark' ? 0x172033 : 0x8fd0f2);
  if (mode === 'area') rebuildArea();
  else {
    areaGroup.visible = false;
    if (mode === 'roll') placeWheel();
    else placeChallenge();
  }
}

function applyCamera() {
  const portrait = camera.aspect < 0.85;
  const presets = portrait ? {
    hero: { pos: [-1.6, 7.4, 20.5], look: [-1.5, 0.4, 0.4] },
    wheel: { pos: [-6.5, 4.2, 3.2], look: [-3.6, 0.6, 0.3] },
    track: { pos: [-8.5, 7.2, 1.2], look: [0.6, 0.2, 0.3] },
    top: { pos: [0, 14, 0.2], look: [0, 0, 0.2] },
  } : {
    hero: { pos: [-1.5, 3.1, 10.4], look: [-1.7, 0.85, 0.15] },
    wheel: { pos: [-3.4, 2.8, 5.2], look: [-3.2, 0.7, 0.2] },
    track: { pos: [0.2, 5.2, 8.2], look: [0.4, 0.3, 0.2] },
    top: { pos: [0.2, 13, 0.4], look: [0.2, 0, 0.2] },
  };
  let p = presets[cam.name] || presets.hero;
  if (portrait && mode === 'area' && cam.name === 'hero') p = { pos: [-1.7, 8.6, 20.8], look: [-1.7, 0.2, 0.7] };
  camera.position.set(...p.pos);
  controls?.target.set(...p.look);
  camera.lookAt(controls?.target || new THREE.Vector3(...p.look));
}
function resize() {
  const w = innerWidth, h = innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (renderer) {
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, softwareGL ? 1 : 2));
    renderer.setSize(w, h, false);
  }
  applyCamera();
  if (wheel) syncScene();
}

function recordCurrent() {
  const d = radius * 2;
  const c = circumference(d);
  if (!records.some((r) => Math.abs(r.d - d) < 2)) records.push({ d, c, ratio: ratio(c, d) });
  renderGuess();
}
function renderGuess() {
  const n = records.length;
  const ready = n >= 3;
  $('#guessCard').hidden = n === 0;
  $('#guessAsk').textContent = guessed ? t('guessDone') : ready ? t('guessAsk') : t('needMore')(3 - n);
  $('#guessRow').hidden = !ready || guessed;
  $('#guessOut').hidden = !guessMsgKey;
  $('#guessOut').textContent = guessMsgKey ? t(guessMsgKey) : '';
  $('#guessOut').classList.toggle('is-ok', guessed);
  $('#piBadge').classList.toggle('awake', guessed);
  $('#piState').textContent = guessed ? 'π' : '?';
  $('#recordCount').textContent = Math.min(n, 3) + '/3';
}
function submitGuess() {
  if (demo.active) return;
  const v = $('#guessInput').value;
  if (acceptGuess(v)) {
    guessed = true; guessMsgKey = 'guessOk';
    $('#piBadge').classList.add('awake');
    tone(660); tone(880, 0.16, 0.1);
  } else {
    guessMsgKey = 'guessRetry';
    tone(140, 0.16, 0, 'sawtooth');
  }
  renderGuess();
}
function renderTable() {
  const head = '<div class="row head"><b>' + t('tableHead').split(' / ')[0] + '</b><b>' + t('tableHead').split(' / ')[1] + '</b><b>' + t('tableHead').split(' / ')[2] + '</b></div>';
  $('#recordTable').innerHTML = head + records.map((r) => '<div class="row"><span>' + fmt(r.d) + '</span><span>' + fmt(r.c) + '</span><span>' + r.ratio.toFixed(3) + '</span></div>').join('');
}
function renderRatio() {
  if (roll < 0.99 || mode !== 'roll') { $('#ratioText').textContent = '—'; return; }
  const d = radius * 2;
  const c = circumference(d);
  $('#ratioText').textContent = t('ratio')(fmt(c), fmt(d), ratio(c, d).toFixed(3));
}

function render() {
  document.title = t('doc');
  document.querySelectorAll('[data-t]').forEach((node) => {
    const key = node.getAttribute('data-t');
    if (typeof I18N[lang][key] === 'string') node.textContent = I18N[lang][key];
  });
  $('#langBtn').textContent = lang === 'zh' ? 'EN' : '中';
  $('#themeBtn').textContent = theme === 'light' ? '🌙' : '☀️';
  $('#themeBtn').setAttribute('aria-label', lang === 'zh' ? (theme === 'light' ? '切换深色主题' : '切换浅色主题') : (theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'));
  $('#modeText').textContent = mode === 'roll' ? 'A' : mode === 'area' ? 'B' : 'C';
  $('#missionNumber').textContent = mode === 'roll' ? 'A' : mode === 'area' ? 'B' : 'C';
  document.querySelectorAll('#modeStrip [data-mode]').forEach((b) => b.classList.toggle('is-active', b.dataset.mode === mode));
  $('#rollPanel').hidden = mode !== 'roll';
  $('#areaPanel').hidden = mode !== 'area';
  $('#challengePanel').hidden = mode !== 'challenge';
  $('#rearrangeBtn').textContent = areaTarget >= 0.5 ? t('unarrange') : t('rearrange');
  $('#formulaText').textContent = t('formula');
  renderTable();
  renderRatio();
  renderGuess();
  syncScene();
}

function autoRoll() {
  if (demo.active) return;
  rolling = true; roll = 0; square.on = false;
  tone(330); tone(392, 0.1, 0.08); tone(494, 0.1, 0.16);
  const t0 = performance.now();
  const step = (now) => {
    const d = Math.min(1, (now - t0) / 1600);
    roll = ease(d); syncScene();
    if (d < 1 && rolling) requestAnimationFrame(step);
    else { rolling = false; roll = 1; recordCurrent(); render(); }
  };
  requestAnimationFrame(step);
}
function squareRoll() {
  if (demo.active) return;
  square.on = true; square.p = 0; roll = 0;
  $('#tip').textContent = t('squareTip');
  tone(90, 0.14, 0, 'sawtooth');
  const t0 = performance.now();
  const step = (now) => { square.p = Math.min(1, (now - t0) / 1500); syncScene(); if (square.p < 1 && square.on) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function animateAreaTo(target) {
  areaTarget = target;
  const from = areaAnim; const t0 = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - t0) / 1000);
    areaAnim = lerp(from, target, p);
    syncScene();
    if (p < 1) requestAnimationFrame(step);
    else if (target === 1 && slices >= 32) $('#formulaText').classList.add('glow');
    render();
  };
  requestAnimationFrame(step);
}
function sliceCircle() {
  if (demo.active) return;
  areaSliced = true; $('#tip').textContent = t('areaSliceTip')(slices); tone(420);
  animateAreaTo(0);
}
function rearrange() {
  if (demo.active) return;
  areaSliced = true;
  const to = areaTarget >= 0.5 ? 0 : 1;
  $('#tip').textContent = to === 1 ? t('areaMagic') : t('areaBackTip');
  tone(to === 1 ? 720 : 400);
  animateAreaTo(to);
}
function setupQuestion() {
  const q = questions[qIndex];
  roll = 0;
  $('#questionText').textContent = q.type === 'forward' ? t('qForward')(q.d, q.laps) : t('qReverse')(q.dist, q.laps);
  $('#answer').hidden = q.type !== 'forward';
  $('#wheelChoice').hidden = q.type !== 'reverse';
  $('#answer').value = '';
  if (q.type === 'reverse') $('#wheelChoice').innerHTML = q.choices.map((c) => '<option value="' + c + '">' + c + ' m</option>').join('');
  $('#scoreText').textContent = score + '/' + questions.length;
}
function verify() {
  if (demo.active) return;
  const q = questions[qIndex];
  const ans = q.type === 'forward' ? forwardDistance(q.d, q.laps) : reverseDiameter(q.dist, q.laps);
  let ok = q.type === 'forward' ? judgeForward($('#answer').value, q.d, q.laps) : judgeReverse($('#wheelChoice').value, q.dist, q.laps);
  if (ok) { score += 1; $('#tip').textContent = t('ok'); tone(760); }
  else {
    const near = q.type === 'forward' && Math.abs(Number($('#answer').value) - ans) <= 1;
    $('#tip').textContent = (near ? t('close') : t('miss'))(fmt(ans));
    tone(150, 0.16, 0, 'sawtooth');
  }
  roll = 0;
  const t0 = performance.now();
  const step = (now) => { const d = Math.min(1, (now - t0) / 1300); roll = ease(d); syncScene(); if (d < 1) requestAnimationFrame(step); else render(); };
  requestAnimationFrame(step);
  $('#scoreText').textContent = score + '/' + questions.length;
}
function nextQuestion() {
  if (demo.active) return;
  qIndex += 1;
  if (qIndex >= questions.length) { qIndex = 0; $('#tip').textContent = t('done'); score = 0; }
  else $('#tip').textContent = t('chGo');
  setupQuestion();
  render();
}
function switchMode(next) {
  if (demo.active) return;
  mode = next;
  $('#tip').textContent = mode === 'roll' ? t('rollTip') : mode === 'area' ? t('areaTip') : t('chGo');
  roll = 0; square.on = false;
  if (mode === 'challenge') setupQuestion();
  render();
}

function snapshot() {
  return { mode, radius, roll, records: records.map((r) => ({ ...r })), guessed, guessMsgKey, slices, areaAnim, areaTarget, areaSliced, score, qIndex, tip: $('#tip').textContent, square: { ...square } };
}
function restore(s) {
  mode = s.mode; radius = s.radius; roll = s.roll;
  records.splice(0, records.length, ...s.records);
  guessed = s.guessed; guessMsgKey = s.guessMsgKey; slices = s.slices;
  areaAnim = s.areaAnim; areaTarget = s.areaTarget; areaSliced = s.areaSliced;
  score = s.score; qIndex = s.qIndex; square = { ...s.square };
  $('#radius').value = String(radius); $('#slices').value = String(slices);
  $('#tip').textContent = s.tip;
  setupQuestion();
  render();
}
function applyDemoStep(i) {
  demo.step = i;
  square.on = false;
  if (i === 0) { mode = 'roll'; roll = 0; }
  if (i === 1) { mode = 'roll'; roll = 1; }
  if (i === 2) {
    mode = 'roll'; roll = 1;
    records.splice(0, records.length);
    [42, 60, 82].forEach((r) => { const d = r * 2; records.push({ d, c: circumference(d), ratio: Math.PI }); });
  }
  if (i === 3) { mode = 'area'; areaSliced = true; areaAnim = 1; areaTarget = 1; slices = 16; }
  if (i === 4) { mode = 'challenge'; qIndex = 0; roll = 1; setupQuestion(); }
  const step = t('demo')[i];
  $('#demoBadge').textContent = (i + 1) + ' / 5';
  $('#demoTitle').textContent = step.title;
  $('#demoWhat').textContent = step.what;
  $('#demoHow').textContent = step.how;
  $('#demoPrevBtn').disabled = i === 0;
  $('#demoNextBtn').innerHTML = i === 4 ? '<span>' + t('demoFinish') + '</span> ✓' : '<span>' + t('demoNext') + '</span> →';
  document.querySelectorAll('#demoProgress .demo-seg').forEach((seg, idx) => seg.classList.toggle('is-on', idx <= i));
  render();
}
function startDemo() {
  demo.snap = snapshot();
  demo.active = true;
  $('#sidePanel').classList.remove('is-open');
  $('#demoCard').hidden = false;
  applyDemoStep(0);
}
function stopDemo() {
  demo.active = false;
  $('#demoCard').hidden = true;
  if (demo.snap) restore(demo.snap);
}

$('#autoRoll').addEventListener('click', autoRoll);
$('#squareRoll').addEventListener('click', squareRoll);
$('#guessBtn').addEventListener('click', submitGuess);
$('#guessInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') submitGuess(); });
$('#sliceBtn').addEventListener('click', sliceCircle);
$('#rearrangeBtn').addEventListener('click', rearrange);
$('#verifyBtn').addEventListener('click', verify);
$('#nextQBtn').addEventListener('click', nextQuestion);
$('#radius').addEventListener('input', () => { radius = Number($('#radius').value); roll = 0; square.on = false; render(); });
$('#slices').addEventListener('input', () => { slices = Number($('#slices').value); areaAnim = areaTarget; render(); });
$('#wheelChoice').addEventListener('change', () => { roll = 0; syncScene(); });
document.querySelectorAll('#modeStrip [data-mode]').forEach((b) => b.addEventListener('click', () => switchMode(b.dataset.mode)));
$('#demoBtn').addEventListener('click', () => demo.active ? stopDemo() : startDemo());
$('#demoCloseBtn').addEventListener('click', stopDemo);
$('#demoPrevBtn').addEventListener('click', () => { if (demo.step > 0) applyDemoStep(demo.step - 1); });
$('#demoNextBtn').addEventListener('click', () => { if (demo.step >= 4) stopDemo(); else applyDemoStep(demo.step + 1); });
$('#panelToggleBtn').addEventListener('click', () => { const open = $('#sidePanel').classList.toggle('is-open'); $('#panelToggleBtn').setAttribute('aria-expanded', String(open)); });
$('#panelCloseBtn')?.addEventListener('click', () => $('#sidePanel').classList.remove('is-open'));
document.querySelectorAll('.cam-btn').forEach((b) => b.addEventListener('click', () => {
  cam.name = b.dataset.cam;
  document.querySelectorAll('.cam-btn').forEach((x) => x.classList.toggle('is-active', x === b));
  applyCamera();
}));
$('#langBtn').addEventListener('click', () => {
  lang = lang === 'zh' ? 'en' : 'zh';
  store.set('kidslab.lang', lang);
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  if (mode === 'challenge') setupQuestion();
  if (demo.active) applyDemoStep(demo.step); else render();
});
$('#themeBtn').addEventListener('click', () => {
  theme = theme === 'light' ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  store.set('kidslab.theme', theme);
  render();
});
$('#soundBtn').addEventListener('click', () => {
  muted = !muted;
  $('#soundBtn').setAttribute('aria-pressed', String(muted));
  $('#soundBtn').textContent = muted ? '🔇' : '🔊';
});

let dragging = false;
canvas.addEventListener('pointerdown', (e) => {
  if (mode !== 'roll' || demo.active) return;
  dragging = true;
  canvas.setPointerCapture?.(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!dragging || mode !== 'roll') return;
  const rect = canvas.getBoundingClientRect();
  const nx = (e.clientX - rect.left) / rect.width;
  roll = clamp01((nx - 0.12) / 0.62);
  square.on = false;
  syncScene();
});
addEventListener('pointerup', () => {
  if (!dragging) return;
  dragging = false;
  if (roll > 0.98) { roll = 1; recordCurrent(); }
  render();
});
addEventListener('resize', resize);

if (renderer) buildWorld();
const qp = new URLSearchParams(location.search);
const m0 = qp.get('mode');
if (m0 && ['roll', 'area', 'challenge'].includes(m0)) mode = m0;
if (qp.get('state') === 'done' && mode === 'roll') roll = 1;
if (qp.get('state') === 'guess' && mode === 'roll') {
  for (const r of [42, 60, 82]) { const d = r * 2; records.push({ d, c: circumference(d), ratio: Math.PI }); }
  roll = 1;
}
if (qp.get('state') === 'rect' && mode === 'area') { areaSliced = true; areaAnim = 1; areaTarget = 1; }
setupQuestion();
if (qp.get('state') === 'done' && mode === 'roll') roll = 1;
if (qp.get('state') === 'guess' && mode === 'roll') roll = 1;
render();
resize();

function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  const ferris = scene.getObjectByName('ferris');
  if (ferris) ferris.rotation.z = now / 4000;
  if (rider) rider.rotation.z = Math.sin(now / 500) * 0.04;
  controls?.update();
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
window.__ROLL__ = { getState: () => ({ mode, roll, records: records.length, guessed, demo: demo.active, aspect: camera.aspect, ry: wheel.rotation.y, rz: wheel.rotation.z, order: wheel.rotation.order }) };
