import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { rowOf, colOf, minSteps, validMove, starsFor } from './model.mjs';

const I18N = {
  zh: {
    doc: '百数地铁 · KidsLab', back: '返回平台', title: '百数地铁', guidedDemo: '完整演示', controls: '站台', workbench: '站台',
    passenger: '乘客任务', mission: '路线', moves: '已走', best: '最短',
    tip0: '先坐竖着的 ±10 快车，再坐横着的 ±1 慢车。',
    now: '现在', destination: '终点', drive: '开哪班车？', trackLegend: '轨道：橙色 ±1 慢车 · 青色 ±10 快车',
    routeLegend: '已走路线：粉色慢车 · 紫色快车',  undo: '退一站', hint: '提示', reset: '重新出发',
    secret: '你发现了数位秘密！', next: '下一位乘客 →', again: '从第一位乘客再玩',
    place: (n) => Math.floor(n / 10) + ' 个十 · ' + (n % 10) + ' 个一',
    missionText: (target, place) => '去 ' + target + ' 站' + place + '！',
    edge: '轨道到头啦！换个方向，列车马上就能继续。',
    moved: (delta, current) => (delta > 0 ? '+' : '−') + Math.abs(delta) + ' 列车到达 ' + current + ' 站。',
    undoTip: (current) => '倒回 ' + current + ' 站，路线可以重新选。',
    resetTip: (start) => '回到 ' + start + ' 站，重新规划最短路线！',
    verticalHint: (delta) => '先看十位：试试 ' + (delta > 0 ? '+' : '−') + '10 快车。',
    horizontalHint: (delta) => '十位到位啦！再用 ' + (delta > 0 ? '+' : '−') + '1 慢车。',
    arrived: (target) => '叮咚！' + target + ' 站到了。',
    winPerfect: (steps) => '正好 ' + steps + ' 站，满星到达！',
    winGood: (steps) => steps + ' 站到达，路线很聪明！',
    winExplore: (steps) => steps + ' 站到达，下次试试少绕一点！',
    winPerfectText: '竖着跳十位，横着走个位。整张百数表都变成了地铁图！',
    winText: '成功送到终点！点击“重新出发”，还能挑战更短的路线。',
    camHero: '全景', camTrain: '列车', camGoal: '终点', camTop: '俯瞰', camHint: '竖着坐 ±10 快车，横着坐 ±1 慢车',
    demoWhatTag: '这是什么', demoHowTag: '怎么玩', demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始玩',
    demo: [
      { title: '第 1 步：百数地铁', what: '这是一张立体百数表。1 到 100 排成 10 列，每一站都有号码。', how: '找到列车所在的站，和乘客要去的终点站。' },
      { title: '第 2 步：快车 ±10', what: '同一列上下相邻的两站相差 10。竖着走，就是在改十位。', how: '点 ↑ −10 或 ↓ +10，看列车沿竖线开过去。' },
      { title: '第 3 步：慢车 ±1', what: '同一行左右相邻的两站相差 1。横着走，就是在改个位。行末不能绕到下一行。', how: '点 ← −1 或 +1 →，看列车沿横线开过去。' },
      { title: '第 4 步：最短路线', what: '最短步数等于上下要跳的行数，加上左右要走的列数。', how: '先坐快车对齐十位，再坐慢车对齐个位。' },
      { title: '第 5 步：送到终点', what: '到达终点后，会看到起点怎样用几个十和几个一变成终点。', how: '走错了可以退一站。尽量用最短路线拿到三颗星。' },
    ],
  },
  en: {
    doc: 'Hundred-Chart Metro · KidsLab', back: 'Back', title: 'Hundred-Chart Metro', guidedDemo: 'Guided demo', controls: 'Platform', workbench: 'Platform',
    passenger: 'Passenger mission', mission: 'Trip', moves: 'Moves', best: 'Best',
    tip0: 'Ride the vertical ±10 express, then the horizontal ±1 local.',
    now: 'Now', destination: 'Goal', drive: 'Which train?', trackLegend: 'Tracks: orange ±1 local · teal ±10 express',
    routeLegend: 'Your route: pink local · purple express',  undo: 'Back 1 stop', hint: 'Hint', reset: 'Restart',
    secret: 'You found the place-value secret!', next: 'Next passenger →', again: 'Play from passenger one',
    place: (n) => Math.floor(n / 10) + ' tens · ' + (n % 10) + ' ones',
    missionText: (target, place) => 'Take me to ' + target + ' ' + place + '!',
    edge: 'End of the track! Pick another direction and keep rolling.',
    moved: (delta, current) => (delta > 0 ? '+' : '−') + Math.abs(delta) + ' train reached stop ' + current + '.',
    undoTip: (current) => 'Back at ' + current + '. You can choose a new route.',
    resetTip: (start) => 'Back to ' + start + '. Plan the shortest route!',
    verticalHint: (delta) => 'Look at the tens first: try the ' + (delta > 0 ? '+' : '−') + '10 express.',
    horizontalHint: (delta) => 'Tens are ready! Try the ' + (delta > 0 ? '+' : '−') + '1 local.',
    arrived: (target) => 'Ding ding! Welcome to stop ' + target + '.',
    winPerfect: (steps) => 'Exactly ' + steps + ' stops — three-star trip!',
    winGood: (steps) => steps + ' stops — smart route!',
    winExplore: (steps) => steps + ' stops. Can you make it even shorter?',
    winPerfectText: 'Jump tens vertically and ones horizontally. The whole hundred chart is now a metro map!',
    winText: 'Passenger delivered! Restart this trip to find an even shorter route.',
    camHero: 'Overview', camTrain: 'Train', camGoal: 'Goal', camTop: 'Top', camHint: 'Ride ±10 vertically and ±1 horizontally',
    demoWhatTag: 'What is this', demoHowTag: 'How to play', demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Start',
    demo: [
      { title: 'Step 1: Hundred metro', what: 'This is a 3D hundred chart. Stops 1 to 100 sit in 10 columns.', how: 'Find the train and the passenger’s goal.' },
      { title: 'Step 2: Express ±10', what: 'Neighboring stops in the same column differ by 10.', how: 'Use −10 or +10 and watch the train move vertically.' },
      { title: 'Step 3: Local ±1', what: 'Neighboring stops in the same row differ by 1. A row end does not wrap.', how: 'Use −1 or +1 and watch the train move sideways.' },
      { title: 'Step 4: Shortest route', what: 'The shortest trip is the row difference plus the column difference.', how: 'Match the tens first, then the ones.' },
      { title: 'Step 5: Arrive', what: 'At the goal, the route shows how tens and ones build the number.', how: 'Undo a stop if needed. A shortest route earns three stars.' },
    ],
  },
};

const MISSIONS = [
  { start: 23, target: 67, rider: '🧒', zh: '看恐龙', en: 'to see dinosaurs' },
  { start: 84, target: 31, rider: '👧', zh: '参加画展', en: 'for the art show' },
  { start: 16, target: 52, rider: '🧑', zh: '买草莓', en: 'to buy strawberries' },
  { start: 45, target: 79, rider: '👦', zh: '找机器人', en: 'to find a robot' },
  { start: 92, target: 38, rider: '👩', zh: '去天文台', en: 'for the observatory' },
  { start: 11, target: 99, rider: '🧓', zh: '参加百站庆典', en: 'for the 100-stop party' },
];

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const store = { get(k){ try { return localStorage.getItem(k); } catch { return null; } }, set(k,v){ try { localStorage.setItem(k,v); } catch {} } };
let lang = store.get('kidslab.lang') || (navigator.language?.startsWith('zh') ? 'zh' : 'en');
if (!I18N[lang]) lang = 'zh';
let theme = store.get('kidslab.theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
const t = (k) => I18N[lang][k] ?? I18N.zh[k] ?? k;
const saved = (() => { try { return JSON.parse(store.get('kidslab.hundredmetro')) || {}; } catch { return {}; } })();
const state = { level: 0, path: [], deltas: [], stars: saved.stars || {}, muted: false, complete: false };
const mission = () => MISSIONS[state.level];
const current = () => state.path[state.path.length - 1];
const demo = { active: false, step: 0, snap: null };
const cam = { name: 'hero' };

const canvas = $('#stage');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('#nogl').hidden = false; }
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 160);
const controls = renderer ? new OrbitControls(camera, canvas) : null;
if (controls) { controls.enableDamping = true; controls.enableRotate = false; controls.enablePan = false; controls.enableZoom = false; }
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

const LOCAL = 0xe98545;
const EXPRESS = 0x269eaa;
const LOCAL_HI = 0xff5d8f;
const EXPRESS_HI = 0x7754e8;
const TRAIN_Y = 0.245;

const materialCache = new Map();
function material(color, extra = {}) {
  const key = color + JSON.stringify(extra);
  if (!materialCache.has(key)) materialCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...extra }));
  return materialCache.get(key);
}
function mesh(parent, geometry, color, x = 0, y = 0, z = 0, extra = {}) {
  const m = new THREE.Mesh(geometry, typeof color === 'number' ? material(color, extra) : color);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
const cube = new THREE.BoxGeometry(1, 1, 1);
function box(parent, w, h, d, color, x = 0, y = 0, z = 0, extra = {}) {
  const m = mesh(parent, cube, color, x, y, z, extra);
  m.scale.set(w, h, d);
  return m;
}
function rounded(parent, w, h, d, radius, color, x = 0, y = 0, z = 0) {
  return mesh(parent, new RoundedBoxGeometry(w, h, d, 2, radius), color, x, y, z);
}
function rod(parent, a, b, radius, color) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const dir = vb.clone().sub(va);
  const m = mesh(parent, new THREE.CylinderGeometry(radius, radius, dir.length(), 8), color);
  m.position.copy(va).add(vb).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return m;
}
function boxBatch() {
  const items = [];
  return {
    add(w, h, d, x, y, z, color, ry = 0) { items.push({ w, h, d, x, y, z, color, ry }); },
    flush(parent = scene) {
      if (!items.length) return;
      const im = new THREE.InstancedMesh(cube, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.68 }), items.length);
      const dummy = new THREE.Object3D();
      const c = new THREE.Color();
      items.forEach((it, i) => {
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(0, it.ry, 0);
        dummy.scale.set(it.w, it.h, it.d);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
        im.setColorAt(i, c.set(it.color));
      });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere();
      parent.add(im);
      items.length = 0;
      return im;
    },
  };
}

const stationTextures = new Map();
function numberTexture(n, bg, fg, node = '') {
  const key = [n, bg, fg, node].join('|');
  if (stationTextures.has(key)) return stationTextures.get(key);
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 128, 128);

  // Paving joints and tactile safety strips make each stop read as a platform.
  g.strokeStyle = 'rgba(70,65,55,0.16)';
  g.lineWidth = 1.5;
  for (let i = 16; i < 128; i += 24) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(128, i); g.stroke();
  }
  g.fillStyle = '#e8b84f';
  g.fillRect(5, 5, 118, 9);
  g.fillRect(5, 114, 118, 9);
  g.fillStyle = 'rgba(110,78,25,0.45)';
  for (let x = 10; x < 122; x += 10) {
    g.fillRect(x, 8, 3, 3);
    g.fillRect(x, 117, 3, 3);
  }
  // Short rail continuations at each platform entrance.
  const rail = (vertical, color) => {
    g.save();
    g.translate(64, 64);
    if (!vertical) g.rotate(Math.PI / 2);
    g.fillStyle = color;
    g.fillRect(-17, -64, 34, 13);
    g.fillRect(-17, 51, 34, 13);
    g.fillStyle = '#f7f3e8';
    g.fillRect(-11, -64, 3, 13); g.fillRect(8, -64, 3, 13);
    g.fillRect(-11, 51, 3, 13); g.fillRect(8, 51, 3, 13);
    g.restore();
  };
  rail(true, '#269eaa');
  rail(false, '#e98545');

  g.fillStyle = node ? '#fffdf5' : 'rgba(255,255,255,0.36)';
  g.beginPath();
  g.arc(64, 64, node ? 44 : 0, 0, Math.PI * 2);
  g.fill();
  if (node) {
    g.strokeStyle = node;
    g.lineWidth = 9;
    g.beginPath(); g.arc(64, 64, 43, 0, Math.PI * 2); g.stroke();
  } else {
    g.fillStyle = 'rgba(255,255,255,0.30)';
    g.fillRect(12, 25, 104, 78);
  }
  g.strokeStyle = 'rgba(54,65,79,0.32)';
  g.lineWidth = 3;
  g.strokeRect(1.5, 1.5, 125, 125);

  g.fillStyle = node ? '#243044' : fg;
  g.font = '800 ' + (n === 100 ? 49 : 60) + 'px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(n), 64, 66, 79);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  stationTextures.set(key, tex);
  return tex;
}

const stations = [];
let train, trainBody, routeGroup, passenger, startSign, goalSign;
const trainWheels = [];
const cell = 0.72;
function stationPos(n) {
  const r = rowOf(n), c = colOf(n);
  return new THREE.Vector3((c - 4.5) * cell, 0.16, (r - 4.5) * cell);
}

function cityTree(x, z, s = 1) {
  const tree = new THREE.Group();
  const trunk = mesh(tree, new THREE.CylinderGeometry(0.07, 0.11, 0.55, 8), 0x8b6043, 0, 0.28, 0);
  trunk.name = 'trunk';
  mesh(tree, new THREE.IcosahedronGeometry(0.43, 1), 0x4f9e68, 0, 0.78, 0);
  mesh(tree, new THREE.IcosahedronGeometry(0.29, 1), 0x70b878, 0.22, 0.98, 0.08);
  tree.position.set(x, 0, z);
  tree.scale.setScalar(s);
  scene.add(tree);
}

function buildBuilding(batch, x, z, w, d, h, color, roofColor, kind = 0, ry = 0) {
  const c = Math.cos(ry), s = Math.sin(ry);
  const add = (bw, bh, bd, bx, by, bz, col) => {
    batch.add(bw, bh, bd, x + bx * c + bz * s, by, z - bx * s + bz * c, col, ry);
  };
  add(w + 0.12, 0.12, d + 0.12, 0, 0.06, 0, 0xe9dfc9);
  add(w, h, d, 0, h / 2, 0, color);
  add(w + 0.14, 0.12, d + 0.14, 0, h + 0.03, 0, roofColor);
  add(w - 0.08, 0.05, d - 0.08, 0, h + 0.11, 0, 0xe8dfd0);

  const floors = Math.max(2, Math.floor((h - 0.25) / 0.42));
  const cols = w > 1.25 ? 4 : 3;
  for (let f = 0; f < floors; f++) {
    const y = 0.32 + f * ((h - 0.38) / floors);
    for (let k = 0; k < cols; k++) {
      const bx = -w / 2 + (k + 0.5) * w / cols;
      const lit = (f * 3 + k + kind) % 4 === 0;
      for (const side of [-1, 1]) {
        add(w / cols * 0.62, 0.27, 0.035, bx, y, side * (d / 2 + 0.012), 0xfff5df);
        add(w / cols * 0.45, 0.20, 0.045, bx, y, side * (d / 2 + 0.025), lit ? 0xffdc83 : 0x477c9d);
      }
    }
    for (let k = 0; k < 2; k++) {
      const bz = -d / 2 + (k + 0.5) * d / 2;
      for (const side of [-1, 1]) {
        add(0.035, 0.27, d * 0.29, side * (w / 2 + 0.012), y, bz, 0xfff5df);
        add(0.045, 0.20, d * 0.21, side * (w / 2 + 0.025), y, bz, (f + k) % 3 === 0 ? 0xffdc83 : 0x527f9b);
      }
    }
  }
  // Ground-floor shop awning.
  add(w * 0.76, 0.07, 0.22, 0, 0.48, d / 2 + 0.10, roofColor);
  add(0.23, 0.40, 0.05, 0, 0.22, d / 2 + 0.045, 0x46556b);

  if (kind % 4 === 0) {
    add(0.38, 0.25, 0.32, -w * 0.2, h + 0.25, -d * 0.12, roofColor);
    add(0.46, 0.06, 0.40, -w * 0.2, h + 0.40, -d * 0.12, 0xfff1d6);
    add(0.035, 0.55, 0.035, w * 0.25, h + 0.40, 0.05, 0x62748a);
  } else if (kind % 4 === 1) {
    for (let k = 0; k < 3; k++) add(w * 0.65, 0.05, 0.19, 0, h + 0.17, -d * 0.27 + k * 0.24, 0x426d91);
    add(0.25, 0.22, 0.25, w * 0.32, h + 0.25, d * 0.25, 0x79ad70);
  } else if (kind % 4 === 2) {
    for (let k = 0; k < 3; k++) {
      add(w * (0.85 - k * 0.24), 0.18, d * (0.85 - k * 0.24), 0, h + 0.22 + k * 0.18, 0, roofColor);
    }
  } else {
    add(w * 0.7, 0.13, d * 0.65, 0, h + 0.19, 0, 0x78ad70);
    add(0.3, 0.28, 0.3, w * 0.18, h + 0.35, 0, 0x4d9463);
    add(0.25, 0.22, 0.25, -w * 0.2, h + 0.32, 0.1, 0x91bf77);
  }
}

function makeStationSign(color) {
  const g = new THREE.Group();
  rod(g, [0, 0, 0], [0, 0.48, 0], 0.025, 0x40536b);
  const sign = mesh(g, new THREE.CylinderGeometry(0.13, 0.13, 0.045, 24), color, 0, 0.51, 0);
  sign.rotation.x = Math.PI / 2;
  const inner = mesh(g, new THREE.CylinderGeometry(0.075, 0.075, 0.052, 24), 0xfffaf0, 0, 0.51, 0);
  inner.rotation.x = Math.PI / 2;
  const bar = box(g, 0.20, 0.04, 0.058, color, 0, 0.51, 0);
  bar.name = 'signBar';
  scene.add(g);
  return g;
}

function buildTrain() {
  train = new THREE.Group();
  train.name = 'metroTrain';
  trainBody = new THREE.Group();
  train.add(trainBody);
  const blue = 0x2878db, cream = 0xfff4d8, glass = 0x23445f, dark = 0x303b50;

  box(trainBody, 0.36, 0.07, 0.62, dark, 0, 0.075, 0);
  rounded(trainBody, 0.46, 0.22, 0.72, 0.075, blue, 0, 0.20, 0);
  rounded(trainBody, 0.45, 0.27, 0.70, 0.10, cream, 0, 0.36, 0);
  rounded(trainBody, 0.47, 0.10, 0.72, 0.045, blue, 0, 0.49, 0);
  rounded(trainBody, 0.30, 0.045, 0.42, 0.02, 0xdceaf1, 0, 0.55, 0.08);

  // Yellow waist stripe wraps around the carriage.
  box(trainBody, 0.466, 0.025, 0.54, 0xffcc4d, 0, 0.275, 0);

  for (const end of [-1, 1]) {
    const front = new THREE.Group();
    front.rotation.y = end === 1 ? 0 : Math.PI;
    trainBody.add(front);
    rounded(front, 0.35, 0.17, 0.045, 0.025, glass, 0, 0.375, 0.337);
    box(front, 0.018, 0.16, 0.05, cream, 0, 0.375, 0.35);
    for (const s of [-1, 1]) {
      const shine = box(front, 0.025, 0.105, 0.012, 0x8cc9e5, s * 0.085, 0.38, 0.364);
      shine.rotation.z = -0.45;
      const rim = mesh(front, new THREE.CylinderGeometry(0.052, 0.052, 0.035, 20), 0xfff4d8, s * 0.135, 0.205, 0.353);
      rim.rotation.x = Math.PI / 2;
      const light = mesh(front, new THREE.SphereGeometry(0.037, 16, 12), end === 1 ? 0xffe477 : 0xffb45c, s * 0.135, 0.205, 0.373,
        { emissive: 0xffb82e, emissiveIntensity: 0.65 });
      light.scale.z = 0.45;
    }
    box(front, 0.16, 0.045, 0.035, dark, 0, 0.477, 0.327);
    box(front, 0.40, 0.045, 0.07, 0x56657b, 0, 0.115, 0.35);
    if (end === 1) {
      const smile = mesh(front, new THREE.TorusGeometry(0.065, 0.012, 8, 20, Math.PI), 0xfff4d8, 0, 0.21, 0.367);
      smile.rotation.z = Math.PI;
    }
  }

  for (const side of [-1, 1]) {
    const face = new THREE.Group();
    face.rotation.y = side * Math.PI / 2;
    trainBody.add(face);
    // Face-local +z points outward; local x runs along the carriage.
    for (const x of [-0.235, 0.235]) {
      box(face, 0.135, 0.145, 0.025, glass, x, 0.375, 0.224);
      box(face, 0.025, 0.10, 0.012, 0x8cc9e5, x - 0.025, 0.38, 0.240).rotation.z = -0.4;
    }
    for (const x of [-0.061, 0.061]) {
      box(face, 0.116, 0.275, 0.025, 0x3b91df, x, 0.305, 0.228);
      box(face, 0.078, 0.125, 0.015, glass, x, 0.365, 0.244);
      box(face, 0.012, 0.045, 0.018, 0xfff4d8, x * 0.45, 0.275, 0.246);
    }
    for (const x of [-0.22, 0.22]) {
      const wheel = new THREE.Group();
      wheel.position.set(side * 0.215, 0.075, x);
      trainBody.add(wheel);
      const tire = mesh(wheel, new THREE.CylinderGeometry(0.072, 0.072, 0.065, 16), dark);
      tire.rotation.z = Math.PI / 2;
      const hub = mesh(wheel, new THREE.CylinderGeometry(0.035, 0.035, 0.072, 12), 0xb7c3ce);
      hub.rotation.z = Math.PI / 2;
      box(wheel, 0.076, 0.018, 0.105, 0x77869a);
      trainWheels.push(wheel);
    }
  }

  // Roof pantograph.
  const pant = new THREE.Group();
  pant.position.set(0, 0.555, -0.15);
  trainBody.add(pant);
  box(pant, 0.24, 0.025, 0.20, dark, 0, 0, 0);
  rod(pant, [-0.085, 0.015, 0.07], [0, 0.12, -0.07], 0.014, dark);
  rod(pant, [0.085, 0.015, 0.07], [0, 0.12, -0.07], 0.014, dark);
  rod(pant, [0, 0.12, -0.07], [0, 0.22, 0.035], 0.014, dark);
  rod(pant, [-0.19, 0.22, 0.035], [0.19, 0.22, 0.035], 0.018, 0x3e4b60);
  for (const s of [-1, 1]) rod(pant, [s * 0.19, 0.22, 0.035], [s * 0.22, 0.25, 0.035], 0.014, 0x3e4b60);
  for (let i = 0; i < 3; i++) box(trainBody, 0.20, 0.012, 0.025, 0x7892a5, 0, 0.577, 0.02 + i * 0.07);

  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = shadowCanvas.height = 64;
  const sg = shadowCanvas.getContext('2d');
  const grad = sg.createRadialGradient(32, 32, 4, 32, 32, 32);
  grad.addColorStop(0, 'rgba(20,30,50,0.40)');
  grad.addColorStop(1, 'rgba(20,30,50,0)');
  sg.fillStyle = grad; sg.fillRect(0, 0, 64, 64);
  const shadow = mesh(train, new THREE.PlaneGeometry(0.66, 0.88),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false }), 0, 0.006, 0);
  shadow.rotation.x = -Math.PI / 2;
  train.scale.setScalar(1.08);
  scene.add(train);
}

function buildWorld() {
  scene.background = new THREE.Color(theme === 'dark' ? 0x10182c : 0x8ec8ef);
  scene.fog = new THREE.Fog(theme === 'dark' ? 0x10182c : 0xb7ddf6, 30, 65);
  scene.add(new THREE.HemisphereLight(0xfff8e8, 0x66816b, 1.45));
  const sun = new THREE.DirectionalLight(0xfff2d2, 1.8);
  sun.position.set(-4, 12, 7);
  scene.add(sun);

  const ground = mesh(scene, new THREE.PlaneGeometry(100, 100), 0x88bf79, 0, 0, 0, { roughness: 0.95 });
  ground.rotation.x = -Math.PI / 2;

  const city = boxBatch();
  // Layered city plaza and surrounding streets.
  city.add(9.5, 0.025, 9.5, 0, 0.012, 0, 0xb7b9b0);
  city.add(8.4, 0.08, 8.4, 0, 0.04, 0, 0xf2e7cd);
  city.add(7.9, 0.08, 7.9, 0, 0.065, 0, 0x76958b);
  for (let i = -8; i <= 8; i++) {
    city.add(0.018, 0.012, 7.7, i * 0.44, 0.109, 0, 0x809e94);
  }
  for (const side of [-1, 1]) {
    city.add(8.1, 0.12, 0.16, 0, 0.12, side * 4.02, 0xfff3d7);
    city.add(0.16, 0.12, 8.1, side * 4.02, 0.12, 0, 0xfff3d7);
    for (let i = -6; i <= 6; i++) {
      city.add(0.28, 0.015, 0.045, i * 0.60, 0.032, side * 4.48, 0xfff6df);
      city.add(0.045, 0.015, 0.28, side * 4.48, 0.032, i * 0.60, 0xfff6df);
    }
  }

  const palette = [0xf3d3a5, 0xc9e0ed, 0xf1bba9, 0xc9dec3, 0xe5d5ed, 0xf5e4bd];
  const roofs = [0xc96758, 0x447f9e, 0x4f8d83, 0xb77d55, 0x756c9e];
  for (let i = 0; i < 11; i++) {
    const x = -7.5 + i * 1.5;
    const h = [1.25, 1.75, 1.45, 2.05, 1.35, 1.85, 2.2, 1.5, 1.2, 1.8, 1.4][i];
    buildBuilding(city, x, -5.35 - (i % 2) * 0.20, 1.12 + (i % 3) * 0.08, 1.0, h,
      palette[i % palette.length], roofs[i % roofs.length], i);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      buildBuilding(city, side * (5.45 + (i % 2) * 0.3), -3.8 + i * 1.85, 1.25, 1.0,
        0.95 + ((i + (side > 0 ? 1 : 0)) % 3) * 0.35,
        palette[(i + 2) % palette.length], roofs[(i + 1) % roofs.length], i + 1, -side * Math.PI / 2);
    }
  }

  // A distant, softer skyline sits behind the detailed street.
  const skyline = boxBatch();
  for (let i = 0; i < 25; i++) {
    const x = -15 + i * 1.25;
    const h = 1.8 + ((i * 7 + 3) % 11) * 0.22;
    const z = -8.2 - (i % 3) * 0.65;
    const color = [0x8fb4c4, 0x9ebcc8, 0x82a9bd, 0xa9c4cc][i % 4];
    skyline.add(0.85 + (i % 3) * 0.15, h, 0.9, x, h / 2, z, color);
    skyline.add(0.5, 0.25, 0.5, x, h + 0.12, z, color);
    if (i % 4 === 0) skyline.add(0.045, 0.65, 0.045, x, h + 0.5, z, color);
    for (let y = 0.4; y < h - 0.15; y += 0.38) {
      skyline.add(0.55, 0.10, 0.025, x, y, z + 0.46, 0xbdd3d6);
    }
  }
  skyline.flush();

  [[-4.65, -4.55, 0.8], [4.65, -4.55, 0.8], [-4.65, 4.55, 0.75], [4.65, 4.55, 0.75],
   [-2.8, 5.25, 0.7], [2.8, 5.25, 0.7], [0, 5.4, 0.65], [-5.2, 2.8, 0.75], [5.2, 2.8, 0.75],
   [-4.55, -0.9, 0.55], [4.55, 0.9, 0.55]].forEach(([x, z, s]) => cityTree(x, z, s));

  // Gardens below the board fill the longer view on portrait screens.
  for (const side of [-1, 1]) {
    city.add(3.5, 0.12, 2.0, side * 2.2, 0.06, 7.0, 0xf2e7cd);
    city.add(3.25, 0.14, 1.75, side * 2.2, 0.10, 7.0, 0x72b56c);
    cityTree(side * 3.1, 6.8, 0.8);
    cityTree(side * 1.3, 7.3, 0.65);
    for (let k = 0; k < 8; k++) {
      city.add(0.16, 0.12, 0.16, side * (0.8 + k * 0.36), 0.22, 6.35, [0xf29bb0, 0xffdf78, 0xfff7e6, 0xb9a3df][k % 4]);
    }
    buildBuilding(city, side * 2.5, 10.0, 1.6, 1.1, 0.85, side < 0 ? 0xf1c3ae : 0xc9e0ed,
      side < 0 ? 0xc96758 : 0x447f9e, side < 0 ? 2 : 1, Math.PI);
  }

  // Two distinct rail networks; no connection wraps across a row end.
  for (let n = 1; n <= 100; n++) {
    const a = stationPos(n);
    for (const delta of [1, 10]) {
      if (!validMove(n, delta)) continue;
      const b = stationPos(n + delta);
      const vertical = delta === 10;
      const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
      const color = vertical ? EXPRESS : LOCAL;
      const add = (across, height, along, offset, alongOffset, y, col) => {
        if (vertical) city.add(across, height, along, mx + offset, y, mz + alongOffset, col);
        else city.add(along, height, across, mx + alongOffset, y, mz + offset, col);
      };
      add(0.25, 0.025, 0.30, 0, 0, 0.12, color);
      for (const k of [-1, 0, 1]) add(0.23, 0.025, 0.035, 0, k * 0.085, 0.14, vertical ? 0x175f6c : 0x914c35);
      for (const side of [-1, 1]) add(0.027, 0.035, 0.32, side * 0.068, 0, 0.16, 0xf1eee3);
    }
  }
  city.flush();

  const baseGeo = new RoundedBoxGeometry(0.54, 0.13, 0.54, 1, 0.035);
  const topGeo = new THREE.PlaneGeometry(0.52, 0.52);
  topGeo.rotateX(-Math.PI / 2);
  for (let n = 1; n <= 100; n++) {
    const tile = new THREE.Group();
    tile.position.copy(stationPos(n));
    tile.userData.n = n;
    mesh(tile, baseGeo, 0xb6aa94);
    const topMaterial = new THREE.MeshStandardMaterial({ map: numberTexture(n, '#f5edda', '#243044'), roughness: 0.78 });
    const top = mesh(tile, topGeo, topMaterial, 0, 0.067, 0);
    tile.material = topMaterial;
    top.name = 'platformNumber';
    stations.push(tile);
    scene.add(tile);
  }

  buildTrain();

  passenger = new THREE.Group();
  mesh(passenger, new THREE.CapsuleGeometry(0.075, 0.12, 4, 10), 0xf0a04b, 0, 0.15, 0);
  mesh(passenger, new THREE.SphereGeometry(0.095, 16, 12), 0xffe0bd, 0, 0.35, 0);
  const hair = mesh(passenger, new THREE.SphereGeometry(0.1, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), 0x654535, 0, 0.37, 0);
  hair.name = 'hair';
  for (const s of [-1, 1]) {
    mesh(passenger, new THREE.SphereGeometry(0.014, 8, 6), 0x303044, s * 0.033, 0.36, 0.09);
    mesh(passenger, new THREE.CapsuleGeometry(0.028, 0.08, 4, 8), 0x405675, s * 0.04, 0.055, 0);
  }
  const arm = mesh(passenger, new THREE.CapsuleGeometry(0.027, 0.13, 4, 8), 0xf0a04b, 0.12, 0.25, 0);
  arm.rotation.z = -0.65;
  scene.add(passenger);

  startSign = makeStationSign(0x35a875);
  goalSign = makeStationSign(0xe95f79);
  routeGroup = new THREE.Group();
  scene.add(routeGroup);
}

function hex(color) { return '#' + color.toString(16).padStart(6, '0'); }

const travel = { path: null, level: null, queue: [], active: null, settled: 0 };
let snapTrain = false;
let winTimer = null;
let winPending = false;
let previousFrame = 0;

function travelProgress(u) {
  const p = Math.max(0, Math.min(1, u));
  const accel = 0.22, decel = 0.38;
  const total = 1 - accel / 2 - decel / 2;
  if (p < accel) return (p * p / (2 * accel)) / total;
  if (p <= 1 - decel) return (accel / 2 + p - accel) / total;
  const rest = 1 - p;
  return 1 - (rest * rest / (2 * decel)) / total;
}

function trainPoint(n) {
  const p = stationPos(n);
  return new THREE.Vector3(p.x, TRAIN_Y, p.z);
}
function angleDiff(a, b) {
  return Math.atan2(Math.sin(b - a), Math.cos(b - a));
}
function placeTrain() {
  travel.queue.length = 0;
  travel.active = null;
  travel.settled = state.path.length - 1;
  travel.path = [...state.path];
  travel.level = state.level;
  train.position.copy(trainPoint(current()));
  train.rotation.y = 0;
  travel.edge = [current()];
}

function queueSegment(toStation, index, forward = true) {
  if (!travel.active && !travel.queue.length) previousFrame = performance.now();
  travel.queue.push({ toStation, index, forward });
}

function syncTrain() {
  const next = state.path;
  const old = travel.path;
  if (!old || snapTrain || travel.level !== state.level || !renderer) {
    snapTrain = false;
    placeTrain();
    return true;
  }
  const prefix = (a, b) => a.length <= b.length && a.every((n, i) => n === b[i]);
  if (old.length === next.length && prefix(old, next)) return false;

  if (old.length < next.length && prefix(old, next)) {
    for (let i = old.length; i < next.length; i++) queueSegment(next[i], i, true);
  } else if (next.length < old.length && prefix(next, old)) {
    const target = next.length - 1;
    const targetStation = next[target];
    const active = travel.active;
    const pending = [...(active ? [active] : []), ...travel.queue];
    const keep = pending.findIndex((q) => q.toStation === targetStation && q.index === target);

    if (keep >= 0) {
      // The existing itinerary passes through the retained station.
      const retained = pending.slice(0, keep + 1);
      if (active) travel.queue = retained.slice(1);
      else travel.queue = retained;
    } else {
      travel.active = null;
      travel.queue = [];
      if (!active) {
        for (let i = old.length - 2; i >= target; i--) queueSegment(old[i], i, false);
      } else {
        // Return to an endpoint of the current rail, then retrace the route.
        const low = active.forward ? active.index - 1 : active.index;
        const validEdge = low >= 0 && low + 1 < old.length &&
          onEdge(train.position, old[low], old[low + 1]) &&
          active.stations.includes(old[low]) && active.stations.includes(old[low + 1]);
        if (validEdge && target <= low) {
          for (let i = low; i >= target; i--) queueSegment(old[i], i, false);
        } else if (validEdge) {
          for (let i = low + 1; i <= target; i++) queueSegment(old[i], i, true);
        } else {
          const endpoint = [...active.stations].sort((a, b) =>
            train.position.distanceTo(trainPoint(a)) - train.position.distanceTo(trainPoint(b)))[0];
          queueSegment(endpoint, 0, false);
          for (const n of gridSteps(endpoint, targetStation)) queueSegment(n, target, false);
        }
      }
    }
  } else {
    placeTrain();
    return true;
  }
  travel.path = [...next];
  return true;
}

function onEdge(p, a, b) {
  const va = trainPoint(a), vb = trainPoint(b);
  const ab = vb.sub(va);
  const ap = p.clone().sub(va);
  const t = ab.lengthSq() ? ap.dot(ab) / ab.lengthSq() : 0;
  return t >= -0.001 && t <= 1.001 && ap.addScaledVector(ab, -t).length() < 0.001;
}
function gridSteps(from, to) {
  const steps = [];
  let n = from;
  while (rowOf(n) !== rowOf(to)) { n += rowOf(n) < rowOf(to) ? 10 : -10; steps.push(n); }
  while (colOf(n) !== colOf(to)) { n += colOf(n) < colOf(to) ? 1 : -1; steps.push(n); }
  return steps;
}

const arrowGeo = (() => {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.055);
  shape.lineTo(-0.048, -0.035);
  shape.lineTo(0.048, -0.035);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  return geo;
})();
const arrowMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
let routeSegments = [];

function buildRoute() {
  while (routeGroup.children.length) routeGroup.remove(routeGroup.children[0]);
  routeSegments = [];
  for (let i = 1; i < state.path.length; i++) {
    const a = stationPos(state.path[i - 1]);
    const b = stationPos(state.path[i]);
    const delta = state.path[i] - state.path[i - 1];
    const color = Math.abs(delta) === 10 ? EXPRESS_HI : LOCAL_HI;
    const dir = b.clone().sub(a).normalize();
    const seg = new THREE.Group();
    // Stop at the numbered transit nodes so station numbers remain readable.
    const trim = 0.17;
    seg.position.copy(a).addScaledVector(dir, trim);
    seg.position.y = 0.235;
    seg.rotation.y = Math.atan2(dir.x, dir.z);
    const length = a.distanceTo(b) - trim * 2;
    const body = new THREE.Group();
    seg.add(body);
    box(body, 0.185, 0.018, length, 0xffffff, 0, 0, length / 2, { emissive: 0x555555, emissiveIntensity: 0.25 });
    box(body, 0.13, 0.024, length, color, 0, 0.012, length / 2, { emissive: color, emissiveIntensity: 0.22 });
    const arrow = mesh(body, arrowGeo, arrowMaterial, 0, 0.027, length / 2);
    // ShapeGeometry rotation maps shape +y to world -z; turn it toward +z.
    arrow.rotation.y = Math.PI;
    routeGroup.add(seg);
    routeSegments.push(seg);
  }
  updateRouteVisibility();
}

function updateRouteVisibility() {
  const active = travel.active;
  routeSegments.forEach((seg, i) => {
    const index = i + 1;
    const body = seg.children[0];
    if (active && active.forward && index === active.index) {
      seg.visible = true;
      const p = travelProgress(active.elapsed / active.duration);
      body.scale.z = Math.max(0.001, p);
    } else if (index <= travel.settled) {
      seg.visible = true;
      body.scale.z = 1;
    } else {
      seg.visible = false;
      body.scale.z = 1;
    }
  });
}

function paintStations() {
  const item = mission();
  const here = current();
  stations.forEach((tile) => {
    const n = tile.userData.n;
    let bg = '#f3ead6', fg = '#243044', node = '';
    const idx = state.path.lastIndexOf(n);
    if (idx > 0) {
      node = hex(Math.abs(state.path[idx] - state.path[idx - 1]) === 10 ? EXPRESS_HI : LOCAL_HI);
      bg = '#fff0c9';
    }
    if (n === item.start) { bg = '#a9e5b8'; node = '#238b61'; }
    if (n === item.target) { bg = '#ff9cab'; node = '#df4664'; }
    if (n === here) { bg = '#9fc4fa'; node = '#246bd0'; }
    const tex = numberTexture(n, bg, fg, node);
    if (tile.material.map !== tex) {
      tile.material.map = tex;
      tile.material.needsUpdate = true;
    }
    tile.position.y = 0.16;
  });
  if (syncTrain()) buildRoute();
  const g = stationPos(item.target);
  passenger.position.set(g.x + 0.35, 0.12, g.z - 0.35);
  const s = stationPos(item.start);
  startSign.position.set(s.x - 0.35, 0.12, s.z - 0.35);
  goalSign.position.set(g.x - 0.35, 0.12, g.z - 0.35);
}

function cancelArrival() {
  clearTimeout(winTimer);
  winTimer = null;
  winPending = false;
}
function scheduleArrival() {
  if (!winPending) return;
  winPending = false;
  winTimer = setTimeout(() => {
    winTimer = null;
    if (state.complete && !demo.active) $('#win').hidden = false;
  }, 380);
}

function directRail(from, station) {
  const to = trainPoint(station);
  const dx = Math.abs(from.x - to.x), dz = Math.abs(from.z - to.z);
  return (dx < 0.0001 || dz < 0.0001) && from.distanceTo(to) <= cell + 0.0001;
}

function nextTrainSegment() {
  const next = travel.queue.shift();
  if (directRail(train.position, next.toStation)) return next;

  // If an interrupted reversal left another branch, rejoin the rails via a station.
  const edge = travel.edge || [state.path[0]];
  const endpoint = edge[0];
  const detours = [];
  if (train.position.distanceTo(trainPoint(endpoint)) > 0.0001) detours.push(endpoint);
  detours.push(...gridSteps(endpoint, next.toStation));
  if (detours.length <= 1) return next;
  const planned = detours.slice(0, -1).map((toStation) => ({
    toStation, index: next.index, forward: false,
  }));
  travel.queue.unshift(...planned, next);
  return travel.queue.shift();
}

function updateTrain(now) {
  let remaining = previousFrame ? Math.max(0, now - previousFrame) : 16;
  previousFrame = now;
  if (!train) return;

  for (let guard = 0; guard < 40; guard++) {
    if (!travel.active && travel.queue.length) {
      const next = nextTrainSegment();
      const from = train.position.clone();
      const to = trainPoint(next.toStation);
      const diff = to.clone().sub(from);
      const express = Math.abs(diff.z) > Math.abs(diff.x);
      const originStations = travel.edge || [state.path[0]];
      const other = originStations.find((n) => n !== next.toStation);
      travel.edge = other === undefined ? [next.toStation] : [other, next.toStation];
      travel.active = {
        ...next, from, to,
        stations: [...travel.edge],
        elapsed: 0,
        duration: (express ? 500 : 680) * Math.max(0.35, Math.min(1, diff.length() / cell)),
        startAngle: train.rotation.y,
        targetAngle: diff.lengthSq() > 0.000001 ? Math.atan2(diff.x, diff.z) : train.rotation.y,
      };
    }

    const active = travel.active;
    if (!active) break;
    const rate = 1 + Math.min(travel.queue.length, 8) * 0.65;
    const needed = (active.duration - active.elapsed) / rate;
    const used = Math.min(remaining, needed);
    active.elapsed += used * rate;
    remaining -= used;
    const finished = used >= needed - 0.000001;
    const u = finished ? 1 : Math.min(1, active.elapsed / active.duration);
    const before = train.position.clone();
    train.position.lerpVectors(active.from, active.to, travelProgress(u));
    const turn = Math.min(1, u / 0.28);
    const smoothTurn = turn * turn * (3 - 2 * turn);
    // Reverse along the tracks when undoing, keeping the carriage on the same axis.
    let target = active.targetAngle;
    if (!active.forward && Math.abs(angleDiff(active.startAngle, target)) > Math.PI * 0.75) target += Math.PI;
    train.rotation.y = active.startAngle + angleDiff(active.startAngle, target) * smoothTurn;
    const distance = before.distanceTo(train.position);
    const direction = active.forward ? 1 : -1;
    trainWheels.forEach((wheel) => { wheel.rotation.x += direction * distance / 0.072; });
    if (finished) {
      train.position.copy(active.to);
      travel.settled = active.index;
      travel.edge = [active.toStation];
      travel.active = null;
    }
    updateRouteVisibility();
    if (!finished || remaining <= 0.000001) break;
  }

  canvas.dataset.trainX = train.position.x.toFixed(4);
  canvas.dataset.trainZ = train.position.z.toFixed(4);
  canvas.dataset.trainMoving = String(Boolean(travel.active || travel.queue.length));

  if (!travel.active && !travel.queue.length) {
    if (travel.settled !== state.path.length - 1) {
      travel.settled = state.path.length - 1;
      updateRouteVisibility();
    }
    scheduleArrival();
  }
}

function applyCamera() {
  const portrait = camera.aspect < 0.85;
  const here = stationPos(current() || 23);
  const goal = stationPos(mission().target);
  const presets = portrait ? {
    hero: { pos: [0.0, 18.5, 18.2], look: [0.0, 0, 0.8] },
    train: { pos: [here.x, 6.5, here.z + 5.5], look: [here.x, 0.2, here.z] },
    goal: { pos: [goal.x, 6.5, goal.z + 5.5], look: [goal.x, 0.2, goal.z] },
    top: { pos: [0, 16, 0.2], look: [0, 0, 0] },
  } : {
    hero: { pos: [-0.15, 9.25, 9.65], look: [1.20, 0, -0.05] },
    train: { pos: [here.x + 1.5, 3.5, here.z + 3.8], look: [here.x, 0.35, here.z] },
    goal: { pos: [goal.x + 0.4, 5.2, goal.z + 4.6], look: [goal.x, 0.2, goal.z] },
    top: { pos: [0.3, 15, 0.3], look: [0.3, 0, 0] },
  };
  const p = presets[cam.name] || presets.hero;
  if (cam.name === 'hero' || cam.name === 'top') {
    const w = innerWidth, h = innerHeight;
    const usable = (w > 960 ? $('#sidePanel').getBoundingClientRect().left : w) / w;
    const top = cam.name === 'top';
    const elevation = top ? 1.54 : (portrait ? 0.88 : 0.82);
    const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const dir = new THREE.Vector3(0, Math.sin(elevation), Math.cos(elevation));
    const up = new THREE.Vector3(0, Math.cos(elevation), -Math.sin(elevation));
    const byWidth = (portrait ? 4.20 : 4.65) / (tanV * camera.aspect * usable);
    const byHeight = (portrait ? 5.3 : 4.9) / tanV;
    const dist = Math.max(byWidth, byHeight);
    const screenX = usable / 2;
    const screenY = portrait ? 0.54 : 0.50;
    const look = new THREE.Vector3(0, 0, 0);
    look.x = (0.5 - screenX) * 2 * dist * tanV * camera.aspect;
    look.addScaledVector(up, (screenY - 0.5) * 2 * dist * tanV);
    p.pos = look.clone().addScaledVector(dir, dist).toArray();
    p.look = look.toArray();
  }
  camera.position.set(...p.pos);
  controls?.target.set(...p.look);
  camera.lookAt(new THREE.Vector3(...p.look));
}
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  if (renderer) {
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, softwareGL ? 1 : 2));
    renderer.setSize(innerWidth, innerHeight, false);
  }
  applyCamera();
}

function setTip(message) { $('#tip').textContent = message; }
function missionLabel(item) { return t('missionText')(item.target, lang === 'zh' ? item.zh : item.en); }
function equation(item) {
  const vertical = rowOf(item.target) - rowOf(item.start);
  const horizontal = colOf(item.target) - colOf(item.start);
  const parts = [String(item.start)];
  if (vertical) parts.push((vertical > 0 ? '+' : '−') + ' ' + Math.abs(vertical) + '×10');
  if (horizontal) parts.push((horizontal > 0 ? '+' : '−') + ' ' + Math.abs(horizontal) + '×1');
  return parts.join(' ') + ' = ' + item.target;
}
function render() {
  const item = mission();
  const here = current();
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = t('doc');
  document.querySelectorAll('[data-t]').forEach((node) => {
    const value = I18N[lang][node.dataset.t];
    if (typeof value === 'string') node.textContent = value;
  });
  $('#langBtn').textContent = lang === 'zh' ? 'EN' : '中';
  $('#themeBtn').textContent = theme === 'light' ? '🌙' : '☀️';
  $('#themeBtn').setAttribute('aria-label', lang === 'zh' ? (theme === 'light' ? '切换深色主题' : '切换浅色主题') : (theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'));
  $('#rider').textContent = item.rider;
  $('#missionText').textContent = missionLabel(item);
  $('#startText').textContent = item.start;
  $('#targetText').textContent = item.target;
  $('#sideTargetText').textContent = item.target;
  $('#levelText').textContent = (state.level + 1) + '/' + MISSIONS.length;
  $('#movesText').textContent = state.deltas.length;
  $('#bestText').textContent = minSteps(item.start, item.target);
  const st = state.stars[state.level] || 0;
  $('#stars').textContent = '⭐'.repeat(st) + '☆'.repeat(3 - st);
  $('#currentText').textContent = here;
  $('#placeText').textContent = t('place')(here);
  $('#targetPlaceText').textContent = t('place')(item.target);
  $('#nextBtn').textContent = state.level === MISSIONS.length - 1 ? t('again') : t('next');
  $('#routeLog').textContent = [item.start, ...state.deltas.map((d) => (d > 0 ? '+' : '−') + Math.abs(d))].join('  ');
  $$('.move').forEach((button) => { button.disabled = state.complete || !validMove(here, Number(button.dataset.delta)); });
  $('#undoBtn').disabled = state.complete || state.path.length <= 1;
  if (stations.length) paintStations();
  scene.background = new THREE.Color(theme === 'dark' ? 0x10182c : 0x8ec8ef);
  if (scene.fog) scene.fog.color.set(theme === 'dark' ? 0x10182c : 0xb7ddf6);
}
function startMission(level = state.level) {
  cancelArrival();
  snapTrain = true;
  state.level = level;
  state.path = [mission().start];
  state.deltas = [];
  state.complete = false;
  $('#win').hidden = true;
  setTip(t('tip0'));
  render();
}
function suggestedDelta() {
  const item = mission();
  const here = current();
  if (rowOf(here) !== rowOf(item.target)) return rowOf(here) < rowOf(item.target) ? 10 : -10;
  if (colOf(here) !== colOf(item.target)) return colOf(here) < colOf(item.target) ? 1 : -1;
  return 0;
}
function showHint() {
  if (state.complete || demo.active) return;
  const delta = suggestedDelta();
  if (!delta) return;
  $$('.move').forEach((button) => button.classList.toggle('suggest', Number(button.dataset.delta) === delta));
  setTip(Math.abs(delta) === 10 ? t('verticalHint')(delta) : t('horizontalHint')(delta));
}
function move(delta) {
  if (state.complete || demo.active) return;
  const here = current();
  if (!validMove(here, delta)) { setTip(t('edge')); return; }
  const next = here + delta;
  state.path.push(next);
  state.deltas.push(delta);
  setTip(t('moved')(delta, next));
  render();
  if (next === mission().target) completeTrip();
}
function completeTrip() {
  state.complete = true;
  const item = mission();
  const shortest = minSteps(item.start, item.target);
  const steps = state.deltas.length;
  const stars = starsFor(steps, shortest);
  state.stars[state.level] = Math.max(state.stars[state.level] || 0, stars);
  store.set('kidslab.hundredmetro', JSON.stringify({ stars: state.stars }));
  $('#secretEquation').textContent = equation(item);
  $('#winTitle').textContent = stars === 3 ? t('winPerfect')(steps) : stars === 2 ? t('winGood')(steps) : t('winExplore')(steps);
  $('#winText').textContent = stars === 3 ? t('winPerfectText') : t('winText');
  setTip(t('arrived')(item.target));
  winPending = true;
  render();
  if (!train) scheduleArrival();
}
function snapshot() {
  return { level: state.level, path: [...state.path], deltas: [...state.deltas], complete: state.complete, tip: $('#tip').textContent, win: $('#win').hidden };
}
function restore(s) {
  cancelArrival();
  snapTrain = true;
  state.level = s.level; state.path = [...s.path]; state.deltas = [...s.deltas]; state.complete = s.complete;
  $('#tip').textContent = s.tip; $('#win').hidden = s.win;
  render();
  if (s.complete && s.win) {
    winPending = true;
    scheduleArrival();
  }
}
function applyDemoStep(i) {
  demo.step = i;
  state.level = 0;
  state.complete = false;
  $('#win').hidden = true;
  const routes = [
    [23],
    [23, 33, 43],
    [23, 33, 43, 44, 45],
    [23, 33, 43, 53, 63, 64, 65, 66],
    [23, 33, 43, 53, 63, 64, 65, 66, 67],
  ];
  state.path = routes[i];
  state.deltas = [];
  for (let k = 1; k < state.path.length; k++) state.deltas.push(state.path[k] - state.path[k - 1]);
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
function startDemo() { cancelArrival(); snapTrain = true; demo.snap = snapshot(); demo.active = true; $('#sidePanel').classList.remove('is-open');
  $('#demoCard').hidden = false; applyDemoStep(0); }
function stopDemo() { demo.active = false; $('#demoCard').hidden = true; if (demo.snap) restore(demo.snap); }

$$('.move').forEach((button) => button.addEventListener('click', () => move(Number(button.dataset.delta))));
$('#hintBtn').addEventListener('click', showHint);
$('#resetBtn').addEventListener('click', () => { if (demo.active) return; const start = mission().start; startMission(); setTip(t('resetTip')(start)); });
$('#undoBtn').addEventListener('click', () => {
  if (demo.active || state.path.length <= 1 || state.complete) return;
  state.path.pop(); state.deltas.pop();
  setTip(t('undoTip')(current()));
  render();
});
$('#nextBtn').addEventListener('click', () => startMission((state.level + 1) % MISSIONS.length));
$('#demoBtn').addEventListener('click', () => demo.active ? stopDemo() : startDemo());
$('#demoCloseBtn').addEventListener('click', stopDemo);
$('#demoPrevBtn').addEventListener('click', () => { if (demo.step > 0) applyDemoStep(demo.step - 1); });
$('#demoNextBtn').addEventListener('click', () => { if (demo.step >= 4) stopDemo(); else applyDemoStep(demo.step + 1); });
$('#panelToggleBtn').addEventListener('click', () => { const open = $('#sidePanel').classList.toggle('is-open'); $('#panelToggleBtn').setAttribute('aria-expanded', String(open)); });
$('#panelCloseBtn')?.addEventListener('click', () => $('#sidePanel').classList.remove('is-open'));
$$('.cam-btn').forEach((b) => b.addEventListener('click', () => {
  cam.name = b.dataset.cam;
  $$('.cam-btn').forEach((x) => x.classList.toggle('is-active', x === b));
  applyCamera();
}));
$('#langBtn').addEventListener('click', () => { lang = lang === 'zh' ? 'en' : 'zh'; store.set('kidslab.lang', lang); if (demo.active) applyDemoStep(demo.step); else render(); });
$('#themeBtn').addEventListener('click', () => { theme = theme === 'light' ? 'dark' : 'light'; document.documentElement.dataset.theme = theme; store.set('kidslab.theme', theme); render(); });
$('#soundBtn').addEventListener('click', () => { state.muted = !state.muted; $('#soundBtn').textContent = state.muted ? '🔇' : '🔊'; });
addEventListener('keydown', (event) => {
  if (!$('#win').hidden) return;
  const deltas = { ArrowUp: -10, ArrowDown: 10, ArrowLeft: -1, ArrowRight: 1 };
  if (deltas[event.key]) { event.preventDefault(); move(deltas[event.key]); }
});
addEventListener('resize', resize);
if (renderer) buildWorld();
startMission(0);
resize();
function frame() {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  updateTrain(performance.now());
  controls?.update();
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
