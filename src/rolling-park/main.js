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

const matCache = new Map();
function mat(color, extra = {}) {
  const key = color + JSON.stringify(extra);
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.62, ...extra }));
  return matCache.get(key);
}
function part(parent, geo, color, x = 0, y = 0, z = 0, extra = {}) {
  const m = new THREE.Mesh(geo, typeof color === 'number' ? mat(color, extra) : color);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
function box(parent, w, h, d, color, x = 0, y = 0, z = 0, extra = {}) {
  return part(parent, new THREE.BoxGeometry(w, h, d), color, x, y, z, extra);
}
function cyl(parent, rt, rb, h, color, x = 0, y = 0, z = 0, seg = 20, extra = {}) {
  return part(parent, new THREE.CylinderGeometry(rt, rb, h, seg), color, x, y, z, extra);
}
function ball(parent, r, color, x = 0, y = 0, z = 0, extra = {}) {
  return part(parent, new THREE.SphereGeometry(r, 16, 12), color, x, y, z, extra);
}
function between(parent, a, b, radius, color) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const dir = vb.clone().sub(va);
  const m = cyl(parent, radius, radius, dir.length(), color, 0, 0, 0, 8);
  m.position.copy(va).add(vb).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return m;
}

let hemi, sun, foreground;
const animatedPark = [];
const labelRegistry = new Set();
let labelLayer;

function labelSprite(text, opt = {}) {
  if (!labelLayer) {
    labelLayer = document.createElement('div');
    labelLayer.id = 'sceneLabels';
    labelLayer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(labelLayer);
  }
  const anchor = new THREE.Object3D();
  const el = document.createElement('div');
  el.className = 'scene-label' + (opt.small ? ' scene-label--tick' : '');
  el.textContent = text;
  labelLayer.appendChild(el);
  anchor.userData.el = el;
  anchor.userData.priority = opt.priority || 0;
  labelRegistry.add(anchor);
  if (opt.done) el.classList.add('is-done');
  return anchor;
}
function setLabel(sprite, text, opt = {}) {
  if (!sprite) return;
  const el = sprite.userData.el;
  if (el.textContent !== text) el.textContent = text;
  el.classList.toggle('is-done', !!opt.done);
}
function removeLabel(obj) {
  obj.traverse((o) => {
    if (labelRegistry.has(o)) {
      o.userData.el.remove();
      labelRegistry.delete(o);
    }
  });
}
function visibleInScene(o) {
  let p = o;
  while (p) {
    if (!p.visible) return false;
    if (p === scene) return true;
    p = p.parent;
  }
  return false;
}
function updateLabels() {
  scene.updateMatrixWorld(true);
  camera.updateMatrixWorld();
  const w = innerWidth, h = innerHeight;
  const rightLimit = w > 960 ? $('#sidePanel').getBoundingClientRect().left - 10 : w - 10;
  const occupied = [];
  const demoCard = $('#demoCard');
  if (demoCard && !demoCard.hidden) {
    const r = demoCard.getBoundingClientRect();
    occupied.push({ x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height });
  }
  const list = [...labelRegistry].sort((a, b) => b.userData.priority - a.userData.priority);
  for (const anchor of list) {
    const el = anchor.userData.el;
    if (!visibleInScene(anchor)) { el.hidden = true; continue; }
    const v = anchor.getWorldPosition(new THREE.Vector3()).project(camera);
    if (v.z < -1 || v.z > 1) { el.hidden = true; continue; }
    el.hidden = false;
    const ew = el.offsetWidth, eh = el.offsetHeight;
    let x = (v.x * 0.5 + 0.5) * w;
    let y = (-v.y * 0.5 + 0.5) * h;
    x = Math.max(10 + ew / 2, Math.min(rightLimit - ew / 2, x));
    y = Math.max(12 + eh / 2, Math.min(h - 12 - eh / 2, y));
    const hit = () => occupied.some((r) => Math.abs(r.x - x) < (r.w + ew) / 2 + 3 && Math.abs(r.y - y) < (r.h + eh) / 2 + 3);
    if (hit()) {
      const base = y;
      for (const off of [eh + 4, -eh - 4, 2 * (eh + 4), -2 * (eh + 4), -3 * (eh + 4), -4 * (eh + 4), -5 * (eh + 4), -6 * (eh + 4)]) {
        y = base + off;
        if (!hit()) break;
      }
    }
    occupied.push({ x, y, w: ew, h: eh });
    el.style.transform = 'translate(-50%, -50%) translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
  }
}

function makeTree(parent, x, z, s = 1, pink = false) {
  const g = new THREE.Group();
  g.position.set(x, 0, z); g.scale.setScalar(s);
  cyl(g, 0.12, 0.2, 1.2, 0x8b5b3c, 0, 0.6, 0, 9);
  const colors = pink ? [0xf4a6b8, 0xf7bed0, 0xe98ca8] : [0x4eaa68, 0x69bb70, 0x3d965e];
  [[0, 1.55, 0, 0.68], [-0.43, 1.28, 0.08, 0.48], [0.43, 1.32, 0.02, 0.5]].forEach(([a, b, c, r], i) => {
    const leaf = part(g, new THREE.IcosahedronGeometry(r, 1), colors[i], a, b, c, { flatShading: true });
    leaf.scale.y = 0.92;
  });
  parent.add(g);
  return g;
}
function flowerBed(parent, x, z, sx = 1.6, sz = 0.65) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const rim = cyl(g, 1, 1, 0.18, 0xfff0ce, 0, 0.09, 0, 32);
  rim.scale.set(sx, 1, sz);
  const soil = cyl(g, 0.91, 0.91, 0.19, 0x5c9b50, 0, 0.11, 0, 32);
  soil.scale.set(sx, 1, sz);
  const count = Math.max(8, Math.round(sx * 7));
  for (let i = 0; i < count; i++) {
    const a = i * 2.399;
    const rr = Math.sqrt((i + 0.5) / count);
    const fx = Math.cos(a) * rr * sx * 0.78, fz = Math.sin(a) * rr * sz * 0.72;
    const fh = 0.25 + (i % 3) * 0.07;
    cyl(g, 0.018, 0.018, fh, 0x347b43, fx, 0.2 + fh / 2, fz, 5);
    const color = [0xff7c9c, 0xffd45c, 0xfff8e8, 0xb99af0][i % 4];
    ball(g, 0.105, color, fx, 0.2 + fh, fz).scale.y = 0.55;
    ball(g, 0.04, 0xf5a623, fx, 0.25 + fh, fz);
  }
  return g;
}
function lamp(parent, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  cyl(g, 0.12, 0.16, 0.12, 0x355d70, 0, 0.06, 0);
  cyl(g, 0.035, 0.05, 1.65, 0x355d70, 0, 0.88, 0, 10);
  ball(g, 0.16, 0xfff2bd, 0, 1.77, 0, { emissive: 0xffd98a, emissiveIntensity: 0.55 });
  cyl(g, 0.03, 0.22, 0.16, 0xd95362, 0, 1.94, 0, 12);
}
function parkBench(parent, x, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  for (let i = 0; i < 3; i++) box(g, 1.25, 0.055, 0.12, 0xc88b50, 0, 0.4, -0.14 + i * 0.14);
  for (let i = 0; i < 2; i++) box(g, 1.25, 0.12, 0.055, 0xd99c5e, 0, 0.58 + i * 0.17, -0.23);
  for (const s of [-1, 1]) {
    box(g, 0.06, 0.4, 0.38, 0x355d70, s * 0.46, 0.2, 0);
    box(g, 0.06, 0.48, 0.06, 0x355d70, s * 0.46, 0.6, -0.23);
  }
}
function candyKiosk(parent, x, z, color = 0xe85d75, scale = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(scale); parent.add(g);
  box(g, 1.8, 1.25, 1.15, 0xfff2d6, 0, 0.65, 0);
  box(g, 1.35, 0.62, 0.04, 0x485c70, 0, 0.88, 0.59);
  box(g, 1.95, 0.12, 1.4, color, 0, 0.55, 0.08);
  for (let i = 0; i < 8; i++) {
    const stripe = box(g, 0.25, 0.1, 0.8, i % 2 ? 0xfff8e8 : color, -0.875 + i * 0.25, 1.48, 0.65);
    stripe.rotation.x = 0.22;
    const flap = part(g, new THREE.CylinderGeometry(0.125, 0.125, 0.06, 12), i % 2 ? 0xfff8e8 : color, -0.875 + i * 0.25, 1.36, 1.04);
    flap.rotation.x = Math.PI / 2;
  }
  const roof = part(g, new THREE.ConeGeometry(1.35, 0.75, 4), color, 0, 1.91, 0);
  roof.rotation.y = Math.PI / 4;
  cyl(g, 0.025, 0.025, 0.55, 0xfff2d6, 0, 2.45, 0, 6);
  box(g, 0.38, 0.22, 0.03, 0xffd15c, 0.19, 2.6, 0);
  for (let i = 0; i < 4; i++) {
    cyl(g, 0.1, 0.07, 0.2, 0xfff8e8, -0.45 + i * 0.3, 0.7, 0.66, 10);
    ball(g, 0.11, [0xff8fab, 0x9ee6cf, 0xffdc70, 0xb7a0ef][i], -0.45 + i * 0.3, 0.84, 0.66);
  }
  return g;
}
function carousel(parent, x, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  cyl(g, 1.65, 1.75, 0.22, 0x477f91, 0, 0.11, 0, 32);
  cyl(g, 1.52, 1.62, 0.12, 0xffe8b8, 0, 0.28, 0, 32);
  const spin = new THREE.Group(); g.add(spin);
  cyl(spin, 0.16, 0.2, 2.2, 0xf2c45c, 0, 1.35, 0, 12, { metalness: 0.3, roughness: 0.35 });
  for (let i = 0; i < 12; i++) {
    const a0 = i / 12 * Math.PI * 2, a1 = (i + 1) / 12 * Math.PI * 2;
    const shape = new THREE.BufferGeometry();
    const verts = new Float32Array([0, 3.05, 0, Math.cos(a1) * 1.85, 2.25, Math.sin(a1) * 1.85, Math.cos(a0) * 1.85, 2.25, Math.sin(a0) * 1.85]);
    shape.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    shape.computeVertexNormals();
    part(spin, shape, i % 2 ? 0xfff5df : 0xe76880, 0, 0, 0, { side: THREE.DoubleSide });
  }
  const band = part(spin, new THREE.TorusGeometry(1.83, 0.08, 8, 40), 0xf2c45c, 0, 2.23, 0);
  band.rotation.x = Math.PI / 2;
  ball(spin, 0.14, 0xf2c45c, 0, 3.1, 0);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    const px = Math.cos(a) * 1.12, pz = Math.sin(a) * 1.12;
    cyl(spin, 0.025, 0.025, 1.9, 0xe8c36e, px, 1.28, pz, 6);
    const horse = new THREE.Group(); horse.position.set(px, 0.85 + (i % 2) * 0.15, pz); horse.rotation.y = -a; spin.add(horse);
    const hc = [0xfffaf0, 0x8ed5e5, 0xf5b5c8][i % 3];
    const hb = ball(horse, 0.22, hc, 0, 0, 0); hb.scale.set(0.65, 0.75, 1.45);
    box(horse, 0.18, 0.38, 0.18, hc, 0, 0.23, 0.25).rotation.x = 0.3;
    const hh = ball(horse, 0.14, hc, 0, 0.42, 0.35); hh.scale.z = 1.5;
    for (const lx of [-0.09, 0.09]) for (const lz of [-0.18, 0.18]) box(horse, 0.06, 0.32, 0.06, hc, lx, -0.23, lz);
    box(horse, 0.3, 0.06, 0.22, 0xd95362, 0, 0.15, 0);
  }
  animatedPark.push((now) => { spin.rotation.y = now / 6500; });
  return g;
}
function fountain(parent, x, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  cyl(g, 1.35, 1.45, 0.3, 0xffefd0, 0, 0.15, 0, 40);
  cyl(g, 1.16, 1.16, 0.06, 0x55c4d2, 0, 0.32, 0, 40, { roughness: 0.2, metalness: 0.1 });
  cyl(g, 0.18, 0.3, 0.75, 0xffefd0, 0, 0.65, 0);
  cyl(g, 0.65, 0.3, 0.18, 0xe8c58f, 0, 1.02, 0, 24);
  cyl(g, 0.55, 0.55, 0.04, 0x70d5de, 0, 1.12, 0, 24);
  const drops = [];
  for (let i = 0; i < 10; i++) drops.push(ball(g, 0.055, 0xc5f5fa, 0, 1, 0, { transparent: true, opacity: 0.85 }));
  animatedPark.push((now) => {
    drops.forEach((d, i) => {
      const p = ((now / 1400) + i / 10) % 1;
      const a = i * 2.4;
      d.position.set(Math.cos(a) * p * 0.8, 1.12 + Math.sin(p * Math.PI) * 0.65 - p * 0.65, Math.sin(a) * p * 0.8);
    });
  });
  return g;
}
function bunting(parent, x1, x2, y, z) {
  const n = 16;
  let prev = null;
  for (let i = 0; i <= n; i++) {
    const p = i / n;
    const x = lerp(x1, x2, p);
    const yy = y - Math.sin(p * Math.PI) * 0.45;
    if (prev) between(parent, prev, [x, yy, z], 0.012, 0xfff4dc);
    prev = [x, yy, z];
    if (i < n) {
      const shape = new THREE.Shape();
      shape.moveTo(-0.13, 0); shape.lineTo(0.13, 0); shape.lineTo(0, -0.28); shape.closePath();
      part(parent, new THREE.ShapeGeometry(shape), [0xf2748d, 0xffd166, 0x5ec4c1, 0x8f9cf0][i % 4], x + (x2 - x1) / n / 2, yy, z + 0.01, { side: THREE.DoubleSide });
    }
  }
  for (const x of [x1, x2]) cyl(parent, 0.045, 0.055, y, 0xfff4dc, x, y / 2, z, 8);
}

function makeRider() {
  const g = new THREE.Group();
  const body = part(g, new THREE.CapsuleGeometry(0.13, 0.17, 4, 10), 0x3c83d8, 0, 0.25, 0);
  body.scale.z = 0.8;
  ball(g, 0.17, 0xffdfbd, 0, 0.55, 0);
  const cap = part(g, new THREE.SphereGeometry(0.18, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0xef5d69, 0, 0.59, 0);
  cap.scale.y = 0.8;
  box(g, 0.25, 0.035, 0.17, 0xef5d69, 0.06, 0.6, 0.14);
  for (const s of [-1, 1]) {
    ball(g, 0.025, 0x252532, s * 0.06, 0.55, 0.155);
    const arm = part(g, new THREE.CapsuleGeometry(0.045, 0.16, 4, 8), 0x3c83d8, s * 0.2, 0.34, 0);
    arm.rotation.z = s * 0.8;
    ball(g, 0.05, 0xffdfbd, s * 0.27, 0.43, 0);
    ball(g, 0.07, 0x3c3c50, s * 0.09, 0.05, 0.05);
  }
  const smile = part(g, new THREE.TorusGeometry(0.045, 0.012, 6, 12, Math.PI), 0x7b3934, 0, 0.49, 0.16);
  smile.rotation.z = Math.PI;
  return g;
}

let wheelFace, dripGroup, shadowBlob, mark, tickDividers = [], tickLabels = [], diameterBar;
const dripItems = [];

function buildWorld() {
  scene.background = new THREE.Color(theme === 'dark' ? 0x1b2740 : 0x8fd0f2);
  scene.fog = new THREE.Fog(theme === 'dark' ? 0x1b2740 : 0xbce6f5, 48, 100);
  hemi = new THREE.HemisphereLight(0xfff8e8, 0x73965e, 1.45);
  scene.add(hemi);
  sun = new THREE.DirectionalLight(0xfff1d0, 2.0);
  sun.position.set(-4, 10, 7);
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xcce8ff, 0.65);
  fill.position.set(6, 5, 3); scene.add(fill);

  const ground = part(scene, new THREE.PlaneGeometry(120, 120), 0x8ccb77, 0, 0, 0, { roughness: 0.95 });
  ground.rotation.x = -Math.PI / 2;

  [[-12, -12, 6], [-4, -14, 7], [6, -13, 6.5], [14, -11, 5]].forEach(([x, z, r], i) => {
    const hill = ball(scene, r, i % 2 ? 0x79bba0 : 0x6eaf82, x, -1.4, z);
    hill.scale.y = 0.42;
  });

  // A designed runway with a raised cream border and a separate measuring lane.
  box(scene, 40, 0.12, 3.65, 0xfff1d2, 0, 0.06, 0.42);
  box(scene, 40, 0.13, 2.0, 0x303b57, 0, 0.07, -0.05);
  box(scene, 40, 0.13, 0.72, 0x46516b, 0, 0.07, 1.39);
  for (const z of [-1.38, 2.22]) {
    box(scene, 40, 0.22, 0.16, 0xf5ddb4, 0, 0.1, z);
  }
  for (let i = -30; i <= 30; i++) {
    box(scene, 0.52, 0.035, 0.17, i % 2 ? 0xe56e7d : 0xfff8e8, i * 0.65, 0.225, -1.38);
    box(scene, 0.52, 0.035, 0.17, i % 2 ? 0xe56e7d : 0xfff8e8, i * 0.65, 0.225, 2.22);
  }
  box(scene, 40, 0.015, 0.035, 0x78849f, 0, 0.145, -0.91);
  const startStripe = box(scene, 0.07, 0.025, 1.9, 0xfff4dc, 0, 0.15, -0.05);
  startStripe.name = 'startStripe';

  const backFence = new THREE.Group(); scene.add(backFence);
  for (let i = -20; i <= 20; i++) {
    box(backFence, 0.09, 0.62, 0.09, 0xfff5df, i * 0.8, 0.31, -1.85);
  }
  box(backFence, 32, 0.07, 0.06, 0xfff5df, 0, 0.25, -1.85);
  box(backFence, 32, 0.07, 0.06, 0xfff5df, 0, 0.49, -1.85);

  // Ferris wheel: the supports stay fixed while the rim rotates.
  const ferrisBase = new THREE.Group();
  ferrisBase.position.set(-3.0, 0, -6.0);
  ferrisBase.scale.setScalar(0.55); scene.add(ferrisBase);
  between(ferrisBase, [-1.15, 0, -0.15], [0, 2.65, -0.15], 0.09, 0xd65e78);
  between(ferrisBase, [1.15, 0, -0.15], [0, 2.65, -0.15], 0.09, 0xd65e78);
  between(ferrisBase, [-1.15, 0, 0.15], [0, 2.65, 0.15], 0.06, 0xd65e78);
  between(ferrisBase, [1.15, 0, 0.15], [0, 2.65, 0.15], 0.06, 0xd65e78);
  box(ferrisBase, 2.8, 0.18, 0.9, 0xffefd0, 0, 0.09, 0);
  const ferris = new THREE.Group();
  ferris.position.set(0, 2.65, 0); ferris.name = 'parkFerris'; ferrisBase.add(ferris);
  part(ferris, new THREE.TorusGeometry(1.8, 0.065, 8, 56), 0xf3c65e, 0, 0, 0, { metalness: 0.35, roughness: 0.3 });
  part(ferris, new THREE.TorusGeometry(1.55, 0.035, 8, 56), 0xfff1cf);
  const hubF = cyl(ferris, 0.23, 0.23, 0.3, 0xd65e78); hubF.rotation.x = Math.PI / 2;
  const cabins = [];
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2;
    between(ferris, [0, 0, 0], [Math.cos(a) * 1.8, Math.sin(a) * 1.8, 0], 0.022, 0xfff1cf);
    const cab = new THREE.Group();
    cab.position.set(Math.cos(a) * 1.8, Math.sin(a) * 1.8, 0.08);
    ferris.add(cab);
    const color = [0xf07886, 0x62b6df, 0xffd166, 0x8dcc8b, 0xb69be0][i % 5];
    box(cab, 0.4, 0.3, 0.3, color, 0, -0.22, 0);
    box(cab, 0.28, 0.12, 0.32, 0xe9f7ff, 0, -0.15, 0);
    cyl(cab, 0.05, 0.29, 0.12, 0xfff5df, 0, -0.02, 0, 4);
    cabins.push(cab);
  }
  animatedPark.push((now) => {
    ferris.rotation.z = now / 9000;
    cabins.forEach((c) => { c.rotation.z = -ferris.rotation.z; });
  });

  const tent = new THREE.Group(); tent.position.set(3.6, 0, -6.0); tent.scale.setScalar(0.85); scene.add(tent);
  for (let i = 0; i < 16; i++) {
    const a0 = i / 16 * Math.PI * 2;
    const span = Math.PI * 2 / 16;
    const color = i % 2 ? 0xfff4dc : 0x4e9fc5;
    part(tent, new THREE.CylinderGeometry(1.35, 1.45, 1.35, 1, 1, true, a0, span), color, 0, 0.68, 0, { side: THREE.DoubleSide });
  }
  const roofGeo = [];
  for (let i = 0; i < 16; i++) {
    const a0 = i / 16 * Math.PI * 2, a1 = (i + 1) / 16 * Math.PI * 2;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 2.5, 0, Math.cos(a1) * 1.72, 1.32, Math.sin(a1) * 1.72, Math.cos(a0) * 1.72, 1.32, Math.sin(a0) * 1.72]), 3));
    geo.computeVertexNormals();
    part(tent, geo, i % 2 ? 0xfff4dc : 0x4e9fc5, 0, 0, 0, { side: THREE.DoubleSide });
  }
  box(tent, 0.65, 0.95, 0.08, 0x3c496e, 0, 0.48, 1.43);
  cyl(tent, 0.03, 0.03, 0.7, 0xfff4dc, 0, 2.75, 0, 6);
  box(tent, 0.5, 0.28, 0.03, 0xffd166, 0.25, 2.98, 0);

  candyKiosk(scene, 0.5, -3.8, 0xe96d83, 0.78);
  candyKiosk(scene, 8.0, -3.8, 0x4aa9a0, 0.9);
  candyKiosk(scene, -8.0, -3.7, 0x8e7bd0, 0.9);
  [[-10, -5.5, 1.3], [-6.6, -6.2, 1.0], [-5.2, -8.0, 0.85], [-0.45, -7.4, 1.05], [1.7, -7.6, 1.0], [6.7, -6.4, 1.2], [10, -5.6, 1.2], [-11.5, -3, 1]].forEach(([x, z, s], i) => makeTree(scene, x, z, s, i % 3 === 1));
  bunting(scene, -5.4, -0.65, 1.25, -3.0);
  bunting(scene, 1.65, 5.5, 1.25, -3.1);
  for (const x of [-6.2, -1.25, 5.8]) lamp(scene, x, -2.05);

  // Foreground plaza: a central circular garden and symmetrical attractions.
  foreground = new THREE.Group(); scene.add(foreground);
  const plaza = cyl(foreground, 1, 1, 0.06, 0xf4e5c5, 0, 0.025, 7.0, 64);
  plaza.scale.set(8.0, 1, 3.1);
  const walk = box(foreground, 40, 0.035, 1.35, 0xead9b8, 0, 0.018, 2.98);
  walk.receiveShadow = false;
  for (let i = -18; i <= 18; i++) box(foreground, 0.025, 0.04, 1.3, 0xdcc9a6, i * 0.9, 0.02, 2.98);

  flowerBed(foreground, -3.5, 3.75, 1.55, 0.48);
  flowerBed(foreground, 3.5, 3.75, 1.55, 0.48);
  flowerBed(foreground, -7.2, 3.8, 1.3, 0.48);
  flowerBed(foreground, 7.2, 3.8, 1.3, 0.48);

  fountain(foreground, 0, 5.1, 1.0).name = 'frontFountain';
  carousel(foreground, -4.3, 5.65, 0.92).name = 'frontCarousel';
  // Teacup ride on the right mirrors the carousel.
  const tea = new THREE.Group(); tea.name = 'frontTea'; tea.position.set(4.3, 0, 5.65); foreground.add(tea);
  cyl(tea, 1.55, 1.65, 0.18, 0xd97b91, 0, 0.09, 0, 40);
  cyl(tea, 1.4, 1.4, 0.08, 0xfff0d5, 0, 0.22, 0, 40);
  const teaSpin = new THREE.Group(); tea.add(teaSpin);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    const cup = new THREE.Group(); cup.position.set(Math.cos(a) * 0.82, 0.28, Math.sin(a) * 0.82); teaSpin.add(cup);
    const color = [0x5cb8c5, 0xf2b84b, 0xa58bd5, 0xed8295][i];
    cyl(cup, 0.48, 0.34, 0.45, color, 0, 0.28, 0, 24);
    cyl(cup, 0.4, 0.4, 0.03, 0xfff8e8, 0, 0.51, 0, 24);
    const handle = part(cup, new THREE.TorusGeometry(0.17, 0.055, 8, 16), color, 0.49, 0.3, 0);
    handle.rotation.y = 0;
  }
  animatedPark.push((now) => { teaSpin.rotation.y = -now / 5000; });

  parkBench(foreground, -1.85, 5.4, Math.PI / 2);
  parkBench(foreground, 1.85, 5.4, -Math.PI / 2);
  [[-7.4, 6.2], [7.4, 6.2], [-9, 9], [9, 9], [-3, 10], [3, 10]].forEach(([x, z], i) => makeTree(foreground, x, z, 1.15, i % 2 === 0));
  flowerBed(foreground, -2.1, 8.4, 1.7, 0.8);
  flowerBed(foreground, 2.1, 8.4, 1.7, 0.8);
  flowerBed(foreground, 0, 11.5, 3.0, 1.0);
  for (const x of [-6.3, 6.3]) lamp(foreground, x, 4.6);

  // Side gardens remain visible in wider views.
  flowerBed(scene, -2, -2.45, 1.0, 0.32);
  flowerBed(scene, 0.0, -2.45, 0.65, 0.32);

  wheel = new THREE.Group(); scene.add(wheel);
  const rubber = 0x293044;
  const tire = part(wheel, new THREE.TorusGeometry(0.855, 0.115, 16, 64), rubber, 0, 0, 0, { roughness: 0.85 });
  tire.scale.z = 1.65;
  const tireCore = cyl(wheel, 0.79, 0.79, 0.12, 0x217f91, 0, 0, 0, 64);
  tireCore.rotation.x = Math.PI / 2;
  // Open up the center visually by covering the core with a dark inner ring.
  const treadGeo = new THREE.BoxGeometry(0.13, 0.065, 0.39);
  const treads = new THREE.InstancedMesh(treadGeo, mat(0x3d465c, { roughness: 0.8 }), 32);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 32; i++) {
    const a = i / 32 * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 0.966, Math.sin(a) * 0.966, 0);
    dummy.rotation.set(0, 0, a - Math.PI / 2);
    dummy.updateMatrix();
    treads.setMatrixAt(i, dummy.matrix);
  }
  wheel.add(treads);

  // Front and back rims.
  for (const z of [-0.16, 0.16]) {
    part(wheel, new THREE.TorusGeometry(0.72, 0.065, 12, 64), 0xffc94d, 0, 0, z, { metalness: 0.3, roughness: 0.3 });
    part(wheel, new THREE.TorusGeometry(0.65, 0.025, 8, 64), 0xfff0bd, 0, 0, z + Math.sign(z) * 0.02);
  }
  const innerBand = part(wheel, new THREE.CylinderGeometry(0.71, 0.71, 0.3, 64, 1, true), 0xe8a93c, 0, 0, 0, { side: THREE.DoubleSide, metalness: 0.2 });
  innerBand.rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    const spoke = box(wheel, 0.085, 0.46, 0.1, i % 2 ? 0x36a9b5 : 0x58c1c5, Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0.02, { roughness: 0.35 });
    spoke.rotation.z = a - Math.PI / 2;
    const bolt = ball(wheel, 0.035, 0xfff4d6, Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0.23);
    bolt.scale.z = 0.5;
  }

  // Pink paint coats part of the outer tire and runs down its side.
  const paintColor = 0xff3f8e;
  const paintExtra = { emissive: 0x8f104d, emissiveIntensity: 0.25, roughness: 0.25 };
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * 1.5 + (i - 3) * 0.16;
    const blob = ball(wheel, 0.12, paintColor, Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0.17, paintExtra);
    blob.scale.set(1.35, 0.65, 0.65);
    blob.rotation.z = a + Math.PI / 2;
  }
  const dripLens = [0.16, 0.27, 0.12, 0.23];
  dripLens.forEach((len, i) => {
    const a = Math.PI * 1.5 + (i - 1.5) * 0.25;
    const x = Math.cos(a), y = Math.sin(a);
    between(wheel, [x * 0.9, y * 0.9, 0.23], [x * (0.9 - len), y * (0.9 - len), 0.23], 0.035, paintColor);
    ball(wheel, 0.052, paintColor, x * (0.9 - len), y * (0.9 - len), 0.23, paintExtra);
  });
  mark = ball(wheel, 0.085, 0xffffff, 0, -0.77, 0.27);
  const markRing = part(wheel, new THREE.TorusGeometry(0.1, 0.025, 8, 20), paintColor, 0, -0.77, 0.27);

  const hub = cyl(wheel, 0.34, 0.34, 0.4, 0xffc94d, 0, 0, 0.04, 40, { metalness: 0.2, roughness: 0.32 });
  hub.rotation.x = Math.PI / 2;
  wheelFace = new THREE.Group(); wheelFace.position.z = 0.255; wheel.add(wheelFace);
  const faceDisc = part(wheelFace, new THREE.CircleGeometry(0.3, 40), 0xfff1c9);
  faceDisc.renderOrder = 1;
  const eyes = new THREE.Group(); wheelFace.add(eyes); wheelFace.userData.eyes = eyes;
  for (const s of [-1, 1]) {
    const eye = ball(eyes, 0.073, 0xffffff, s * 0.105, 0.065, 0.015);
    eye.scale.set(0.8, 1.2, 0.4);
    const pupil = ball(eyes, 0.042, 0x202638, s * 0.105 + 0.012, 0.063, 0.045);
    pupil.scale.set(0.85, 1.25, 0.45);
    ball(eyes, 0.014, 0xffffff, s * 0.105 + 0.022, 0.087, 0.064);
    const cheek = ball(wheelFace, 0.052, 0xff9eaa, s * 0.19, -0.055, 0.012);
    cheek.scale.set(1.2, 0.65, 0.2);
  }
  const smile = part(wheelFace, new THREE.TorusGeometry(0.085, 0.018, 8, 20, Math.PI), 0x713b40, 0, -0.045, 0.025);
  smile.rotation.z = Math.PI;

  rider = new THREE.Group(); scene.add(rider);
  const riderBody = makeRider(); riderBody.scale.setScalar(0.78); rider.add(riderBody);
  rider.userData.body = riderBody;

  squareWheel = new THREE.Group();
  box(squareWheel, 1.5, 1.5, 0.38, 0xf0a04b);
  box(squareWheel, 1.25, 1.25, 0.42, 0xffd58a);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) ball(squareWheel, 0.07, 0x8b5b3c, sx * 0.52, sy * 0.52, 0.23);
  for (const s of [-1, 1]) ball(squareWheel, 0.1, 0x293044, s * 0.23, 0.12, 0.23);
  const worried = part(squareWheel, new THREE.TorusGeometry(0.15, 0.035, 8, 16, Math.PI), 0x713b40, 0, -0.25, 0.23);
  worried.scale.y = 0.7;
  squareRider = makeRider(); squareRider.position.y = 0.76; squareWheel.add(squareRider);
  squareWheel.visible = false; scene.add(squareWheel);

  const shadowTexCanvas = document.createElement('canvas');
  shadowTexCanvas.width = shadowTexCanvas.height = 64;
  const sg = shadowTexCanvas.getContext('2d');
  const grad = sg.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0, 'rgba(20,30,45,.48)'); grad.addColorStop(1, 'rgba(20,30,45,0)');
  sg.fillStyle = grad; sg.fillRect(0, 0, 64, 64);
  const shadowMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowTexCanvas), transparent: true, depthWrite: false });
  shadowBlob = part(scene, new THREE.PlaneGeometry(1, 1), shadowMat, 0, 0.15, 0);
  shadowBlob.rotation.x = -Math.PI / 2;

  dripGroup = new THREE.Group(); scene.add(dripGroup);
  for (let i = 0; i < 6; i++) {
    const drop = ball(dripGroup, 0.045, paintColor, 0, 0, 0, paintExtra);
    drop.scale.y = 1.5;
    dripItems.push(drop);
  }
  // Paint dispenser standing behind the start line.
  const dispenser = new THREE.Group(); dispenser.name = 'paintDispenser'; scene.add(dispenser);
  cyl(dispenser, 0.25, 0.2, 0.42, 0xfff4dc, 0, 0.34, 0);
  cyl(dispenser, 0.26, 0.26, 0.06, paintColor, 0, 0.56, 0);
  cyl(dispenser, 0.21, 0.21, 0.015, 0xdc2878, 0, 0.595, 0);
  const handle = part(dispenser, new THREE.TorusGeometry(0.22, 0.025, 8, 20, Math.PI), 0x526078, 0, 0.55, 0);
  handle.rotation.y = 0;
  for (let i = 0; i < 3; i++) {
    const d = ball(dispenser, 0.055, paintColor, -0.12 + i * 0.12, 0.43 - (i % 2) * 0.06, 0.23, paintExtra);
    d.scale.y = 1.8;
  }

  paintLine = box(scene, 1, 0.035, 0.62, paintColor, 0, 0.16, 0.12, paintExtra);

  // Diameter indicator attached independently so it stays readable.
  diameterBar = new THREE.Group(); scene.add(diameterBar);
  between(diameterBar, [0, -1, 0], [0, 1, 0], 0.018, 0xffffff);
  for (const s of [-1, 1]) box(diameterBar, 0.2, 0.035, 0.04, 0xffffff, 0, s, 0);

  const blockColors = [0x63d6cf, 0xffdc70, 0x8eb5ff, 0xff8fbd];
  for (let i = 0; i < 4; i++) {
    const b = box(scene, 1, 0.09, 0.46, blockColors[i], 0, 0.18, 1.39, { roughness: 0.38 });
    b.visible = false; blocks.push(b);
    const tick = box(scene, 0.045, 0.05, 0.48, 0xfffdf5, 0, 0.19, 0.12);
    tick.visible = false; tickDividers.push(tick);
    const lab = labelSprite(i < 3 ? (i + 1) + 'd' : '0.14d', { small: true, priority: 1 });
    lab.visible = false;
    tickLabels.push(lab); scene.add(lab);
  }

  flag = new THREE.Group();
  cyl(flag, 0.035, 0.035, 1.25, 0xfff8e8, 0, 0.62, 0, 10);
  ball(flag, 0.065, 0xffcc4d, 0, 1.28, 0);
  for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) {
    box(flag, 0.12, 0.12, 0.025, (row + col) % 2 ? 0x303b57 : 0xffffff, 0.06 + col * 0.12, 1.16 - row * 0.12, 0);
  }
  flag.scale.setScalar(0.8);
  scene.add(flag);
  finishFlag = flag.clone(); finishFlag.visible = false; scene.add(finishFlag);

  diameterLabel = labelSprite('直径 d', { priority: 3 });
  statusLabel = labelSprite('蘸好颜料啦', { priority: 5 }); statusLabel.visible = false;
  scene.add(diameterLabel, statusLabel);
  areaGroup = new THREE.Group(); scene.add(areaGroup);
}

const ROAD_Y = 0.14;
function wheelRadius() { return 0.82 + (radius - 35) / 60 * 0.4; }
function startX() {
  if (mode === 'challenge') return -3.7;
  return -Math.PI * wheelRadius();
}

function placeWheel() {
  const r = wheelRadius();
  const circ = Math.PI * 2 * r;
  const x = startX() + circ * roll;
  wheel.scale.setScalar(r);
  wheel.position.set(x, ROAD_Y + r, 0.12);
  wheel.rotation.set(0, 0, -roll * Math.PI * 2);
  wheel.visible = mode === 'roll' && !square.on;
  flag.position.set(startX() - 0.1, ROAD_Y, -1.02);
  const covered = circ * roll;
  paintLine.visible = mode !== 'area' && roll > 0.01 && !square.on;
  paintLine.scale.x = Math.max(0.02, covered);
  paintLine.position.set(startX() + covered / 2, 0.16, 0.12);

  const d = 2 * r;
  blocks.forEach((b, k) => {
    const bs = k * d;
    const full = k < 3 ? d : Math.max(0.05, circ - 3 * d);
    const show = mode === 'roll' && covered > bs + 0.001 && !square.on;
    b.visible = show;
    tickDividers[k].visible = show && covered >= bs + full - 0.015;
    tickLabels[k].visible = tickDividers[k].visible;
    if (!show) return;
    const w = Math.min(full, covered - bs);
    const gap = Math.min(0.035, w * 0.15);
    b.scale.x = Math.max(0.015, w - gap);
    b.position.set(startX() + bs + w / 2, 0.18, 1.39);
    tickDividers[k].position.set(startX() + bs + full, 0.19, 0.12);
    tickDividers[k].scale.z = 1.4;
    if (k < 3) {
      setLabel(tickLabels[k], (k + 1) + 'd');
      tickLabels[k].position.set(startX() + bs + full / 2, 0.27, 1.43);
    } else {
      setLabel(tickLabels[k], '+0.14d');
      tickLabels[k].position.set(startX() + circ + (camera.aspect < 0.85 ? 0.55 : 0.48), 0.27, 1.43);
    }
  });

  // The diameter bracket is shown beside the wheel, on whichever side has room.
  diameterBar.visible = mode === 'roll' && !square.on;
  diameterBar.scale.setScalar(r);
  const side = roll < 0.12 ? 1 : -1;
  diameterBar.position.set(x + side * (r + 0.16), ROAD_Y + r, -0.05);
  diameterLabel.position.set(x + side * (r + 0.82), ROAD_Y + r + 0.28, -0.05);
  setLabel(diameterLabel, t('lblD'));
  diameterLabel.visible = diameterBar.visible;

  if (square.on && mode === 'roll') {
    squareWheel.visible = true;
    wheel.visible = false;
    const p = square.p;
    squareWheel.position.set(startX() + 4.2 * p, ROAD_Y + 0.75 + Math.abs(Math.sin(p * Math.PI * 8)) * 0.45, 0.12);
    squareWheel.rotation.z = -p * Math.PI * 4;
    squareRider.position.y = 0.76 + p * 0.8;
    setLabel(statusLabel, t('lblClunk'), { done: true });
  } else {
    squareWheel.visible = false;
    if (mode === 'roll') {
      setLabel(statusLabel, roll >= 0.99 ? t('rollDone') : t('lblPaint'), { done: roll >= 0.99 });
    }
  }
  statusLabel.visible = true;
  let statusX = 0;
  if (camera.aspect < 0.85) {
    const progress = square.on ? square.p : roll;
    const initialCenter = startX() + 0.675;
    statusX = lerp(initialCenter, 0, progress);
  }
  statusLabel.position.set(statusX, 0.12, 2.85);
}

function rebuildArea() {
  while (areaGroup.children.length) {
    const c = areaGroup.children.pop();
    areaGroup.remove(c);
    removeLabel(c);
    c.traverse((o) => o.geometry?.dispose?.());
  }
  areaGroup.visible = mode === 'area';
  areaGroup.position.set(0.4, 0, -1.42);
  if (mode !== 'area') return;
  statusLabel.visible = false;
  diameterLabel.visible = false;
  wheel.visible = false;
  paintLine.visible = false;
  blocks.forEach((b) => { b.visible = false; });
  squareWheel.visible = false;
  const n = slices;
  const r = 1.35;
  const platform = box(areaGroup, 5.25, 0.12, 3.35, 0xfff4dc, -0.4, 0.12, 1.82);
  platform.name = 'areaPlatform';
  const inset = box(areaGroup, 5.05, 0.04, 3.15, 0x40516e, -0.4, 0.19, 1.82);

  if (!areaSliced) {
    const disk = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.16, 48), new THREE.MeshStandardMaterial({ color: 0xffb703, roughness: 0.45 }));
    disk.position.set(-0.4, 0.28, 1.82);
    areaGroup.add(disk);
    const rad = labelSprite(t('lblR'));
    rad.position.set(0.27, 0.48, 2.18);
    areaGroup.add(rad);
    between(areaGroup, [-0.4, 0.38, 1.82], [0.95, 0.38, 1.82], 0.025, 0xffffff);
    ball(areaGroup, 0.06, 0xffffff, -0.4, 0.39, 1.82);
    const tip = labelSprite(t('pickSlice'));
    tip.position.set(-0.4, 0.3, 3.85);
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
    const from = new THREE.Vector3(-0.4 + Math.cos(mid) * 0.08, 0.2, 1.82 + Math.sin(mid) * 0.08);
    const to = new THREE.Vector3(x0 + i * b / 2, 0.22, i % 2 ? 1.15 : 1.15 + h);
    mesh.position.lerpVectors(from, to, pe);
    mesh.rotation.x = -Math.PI / 2;
    const circRot = mid;
    const rowRot = i % 2 ? Math.PI : 0;
    mesh.rotation.z = circRot + (rowRot - circRot) * pe;
    areaGroup.add(mesh);
  }
  const tag = labelSprite(areaAnim > 0.9 ? t('lblLen') : t('lblSlices')(n), { sx: 2.4 });
  tag.position.set(-0.4, 0.3, 3.85);
  areaGroup.add(tag);
  if (areaAnim > 0.9) {
    const wid = labelSprite(t('lblWid'));
    wid.position.set(-0.4, 0.3, 0.48);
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
  const scale = 7.4 / Math.max(total, 0.1);
  const rr = r * scale;
  const cc = circ * scale;
  const p = clamp01(roll);
  const dist = cc * laps * p;
  wheel.visible = true;
  squareWheel.visible = false;
  blocks.forEach((b) => { b.visible = false; });
  wheel.scale.setScalar(rr);
  wheel.position.set(startX() + dist, ROAD_Y + rr, 0.12);
  wheel.rotation.set(0, 0, -p * Math.PI * 2 * laps);
  paintLine.visible = p > 0.01;
  paintLine.scale.x = Math.max(0.02, dist);
  paintLine.position.set(startX() + dist / 2, 0.16, 0.12);
  flag.position.set(startX() - 0.1, ROAD_Y, -1.02);
  finishFlag.visible = !isFwd;
  if (!isFwd) {
    const fx = startX() + q.dist * (cc / (Math.PI * d));
    finishFlag.position.set(fx, ROAD_Y, -1.02);
  }
  diameterLabel.visible = true;
  setLabel(diameterLabel, t('chD')(d));
  diameterLabel.position.set(-1.35, 0.12, 2.65);
  statusLabel.visible = true;
  setLabel(statusLabel, p >= 0.99 ? t('chDist')(fmt(Math.PI * d * laps)) : t('chLaps')(laps), { done: p >= 0.99 });
  statusLabel.position.set(1.35, 0.12, 2.65);
}

let cameraModeKey = '';
function syncScene() {
  if (!wheel) return;
  const dark = theme === 'dark';
  scene.background = new THREE.Color(dark ? 0x172033 : 0x9ddcf5);
  scene.fog.color.set(dark ? 0x172033 : 0xbce6f5);
  hemi.intensity = dark ? 0.95 : 1.45;
  sun.intensity = dark ? 1.15 : 2.0;
  tickDividers.forEach((o) => { if (mode !== 'roll') o.visible = false; });
  tickLabels.forEach((o) => { if (mode !== 'roll') o.visible = false; });
  if (mode === 'area') {
    rebuildArea();
    diameterBar.visible = false;
  } else {
    areaGroup.visible = false;
    if (mode === 'roll') placeWheel();
    else {
      placeChallenge();
      diameterBar.visible = false;
    }
  }
  flag.visible = mode !== 'area';
  const stripe = scene.getObjectByName('startStripe');
  stripe.visible = mode !== 'area';
  stripe.position.x = startX();
  const dispenser = scene.getObjectByName('paintDispenser');
  dispenser.visible = mode !== 'area';
  dispenser.position.set(startX() - 0.85, 0, -0.85);
  const key = [mode, radius, camera.aspect.toFixed(3), innerWidth, cam.name].join('|');
  if (key !== cameraModeKey || (camera.aspect < 0.85 && cam.name === 'hero')) {
    cameraModeKey = key;
    applyCamera();
  }
  updateCharacters(performance.now());
}

function framedCamera(left, right, opts = {}) {
  const w = innerWidth, h = innerHeight;
  const portrait = camera.aspect < 0.85;
  const panelLeft = w > 960 ? $('#sidePanel').getBoundingClientRect().left : w;
  const usableW = panelLeft / w;
  const fov = THREE.MathUtils.degToRad(camera.fov);
  const tanV = Math.tan(fov / 2);
  const elevation = opts.elevation || (portrait ? 0.72 : 0.56);
  const span = right - left;
  const margin = portrait ? 0.90 : 0.96;
  let dist = span / (2 * tanV * camera.aspect * usableW * margin);
  dist = Math.max(dist, opts.minDist || (portrait ? 10 : 7.5));
  const centerX = (left + right) / 2;
  const focusZ = opts.z ?? 0.55;
  const halfW = dist * tanV * camera.aspect;
  const halfH = dist * tanV;
  const screenX = usableW / 2;
  const screenY = opts.screenY || (portrait ? 0.43 : 0.49);
  const shiftX = (0.5 - screenX) * 2 * halfW;
  const shiftScreenY = (screenY - 0.5) * 2 * halfH;
  // Move the target so the focus appears at the desired screen position.
  const look = new THREE.Vector3(centerX + shiftX, 0.55, focusZ);
  const dir = new THREE.Vector3(0, Math.sin(elevation), Math.cos(elevation));
  const up = new THREE.Vector3(0, Math.cos(elevation), -Math.sin(elevation));
  look.addScaledVector(up, shiftScreenY);
  const pos = look.clone().addScaledVector(dir, dist);
  return { pos: pos.toArray(), look: look.toArray() };
}

function heroCamera() {
  const portrait = camera.aspect < 0.85;
  if (mode === 'area') {
    return framedCamera(-3.05, 3.05, { elevation: portrait ? 0.92 : 0.78, z: 0.4, minDist: portrait ? 10 : 9.2, screenY: portrait ? 0.44 : 0.53 });
  }
  if (mode === 'challenge') {
    return framedCamera(-4.55, 4.55, { z: 0.55 });
  }
  const r = wheelRadius();
  const circ = 2 * Math.PI * r;
  const left = startX() - r - (portrait ? 0.18 : 0.55);
  const right = startX() + circ + r + (portrait ? 0.18 : 0.45);
  if (portrait) {
    // Begin closer to the wheel, then widen to reveal the whole painted length.
    const progress = square.on ? square.p : roll;
    const initialLeft = startX() - r - 0.65;
    const initialRight = startX() + r + 2.0;
    const l = lerp(initialLeft, left, progress);
    const rr = lerp(initialRight, right, progress);
    return framedCamera(l, rr, { z: 0.55, screenY: 0.43 });
  }
  return framedCamera(left, right, { z: 0.55 });
}

function applyCamera() {
  const portrait = camera.aspect < 0.85;
  const r = wheelRadius();
  let p;
  if (cam.name === 'wheel') {
    const x = wheel ? wheel.position.x : startX();
    p = framedCamera(x - r * 1.5, x + r * 1.5, { elevation: 0.22, z: 0.12, minDist: portrait ? 8 : 6.5 });
  } else if (cam.name === 'track') {
    p = framedCamera(startX() - 1, startX() + 2 * Math.PI * r + 1, { elevation: 0.85, z: 0.8 });
  } else if (cam.name === 'top') {
    p = framedCamera(startX() - r, startX() + 2 * Math.PI * r + r, { elevation: 1.48, z: 0.6 });
  } else {
    p = heroCamera();
  }
  if (foreground) {
    if (portrait) {
      const distance = new THREE.Vector3(...p.pos).distanceTo(new THREE.Vector3(...p.look));
      const sc = Math.min(1, Math.max(0.48, distance / 23));
      foreground.scale.setScalar(sc);
      foreground.position.set(p.pos[0], 0, 2.3 * (1 - sc));
    } else {
      const sc = 0.58;
      foreground.scale.setScalar(sc);
      foreground.position.set(0, 0, 2.3 * (1 - sc));
    }
  }
  camera.position.set(...p.pos);
  controls?.target.set(...p.look);
  camera.lookAt(new THREE.Vector3(...p.look));
  camera.updateMatrixWorld();
}

function updateCharacters(now) {
  if (!wheel) return;
  const active = square.on && mode === 'roll' ? squareWheel : wheel;
  wheelFace.rotation.z = -wheel.rotation.z;
  const r = wheel.scale.x;
  rider.visible = wheel.visible && mode !== 'area';
  rider.position.set(wheel.position.x, wheel.position.y + r + 0.01, wheel.position.z - 0.02);
  rider.scale.setScalar(Math.max(0.45, r * 0.78));
  const happy = roll >= 0.99;
  rider.userData.body.position.y = happy ? Math.abs(Math.sin(now / 230)) * 0.1 : 0;
  rider.userData.body.rotation.z = Math.sin(now / 350) * 0.05;
  const blink = (now % 3600) < 130;
  wheelFace.userData.eyes.scale.y = blink ? 0.15 : 1;
  shadowBlob.visible = active.visible && mode !== 'area';
  shadowBlob.position.set(active.position.x, 0.15, active.position.z);
  const ar = mode === 'roll' && square.on ? 0.85 : r;
  shadowBlob.scale.set(ar * 2.1, 1.0, 1);
  dripGroup.visible = wheel.visible && mode !== 'area';
  dripItems.forEach((drop, i) => {
    const phase = ((now / 900) + i / dripItems.length) % 1;
    drop.position.set(
      wheel.position.x - r * (0.15 + i * 0.12),
      ROAD_Y + 0.04 + (1 - phase) * r * 0.35,
      0.48 + (i % 2) * 0.07
    );
    drop.visible = rolling || roll < 0.03 || phase < 0.5;
    drop.scale.set(r * 0.65, r * 1.05, r * 0.65);
  });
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
  roll = s.roll;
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
  if (i === 4) { mode = 'challenge'; qIndex = 0; setupQuestion(); roll = 1; }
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
  const start = new THREE.Vector3(startX(), ROAD_Y, 0.12).project(camera);
  const end = new THREE.Vector3(startX() + Math.PI * 2 * wheelRadius(), ROAD_Y, 0.12).project(camera);
  const sx = (start.x * 0.5 + 0.5) * innerWidth;
  const ex = (end.x * 0.5 + 0.5) * innerWidth;
  const nx = (e.clientX - rect.left) / rect.width;
  roll = clamp01((e.clientX - sx) / Math.max(1, ex - sx));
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
  animatedPark.forEach((fn) => fn(now));
  updateCharacters(now);
  controls?.update();
  updateLabels();
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
window.__ROLL__ = { getState: () => ({ mode, roll, records: records.length, guessed, demo: demo.active, aspect: camera.aspect, ry: wheel.rotation.y, rz: wheel.rotation.z, order: wheel.rotation.order }) };
