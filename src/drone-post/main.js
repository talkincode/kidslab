import * as THREE from 'three';
import { WAYPOINTS, ROUTES, formatPair, arrival, routeMeters } from './model.mjs';

const I18N = {
  zh: {
    doc: '无人机邮局 · KidsLab', back: '返回平台', title: '无人机邮局',
    guidedDemo: '完整演示', demoWhatTag: '这是什么', demoHowTag: '怎么玩',
    demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始玩',
    command: '指令', wind: '风偏', arrival: '预计到达',
    eastWest: '东西 / 横轴', northSouth: '南北 / 纵轴',
    hint: '航管提示', dispatch: '发射无人机', next: '下一封急件', finish: '点亮星光邮路',
    reset: '重置本次指令', playAgain: '重新值夜班',
    finalKicker: '三封夜航急件全部送达', finalTitle: '你成为了“星光领航员”！', finalText: '数对定位、向量修正、比例尺换算——六个航点已经在夜空连成你的专属邮路。',
    soundOff: '关闭声音', soundOn: '打开声音', navLabel: '航班进度',
    post: '邮局', library: '图书馆', school: '学校', drone: '无人机', courier: '邮差',
    missions: [
      {
        kicker: '夜航急件 · 坐标城', title: '把图书送到图书馆',
        prompt: '先报横坐标 x，再报纵坐标 y。调好坐标后发射。',
        target: [4, 7], wind: [0, 0], place: 'library',
        start: '邮局在 (1, 5)。图书馆向东 3 格、向北 2 格，它的坐标是多少？先调横坐标 x，再调纵坐标 y。',
        lesson: '向东让 x 增大，向北让 y 增大：相对方向也能算出新门牌。',
        hintText: '从 (1, 5) 向东 3 格、向北 2 格：1 + 3 = 4，5 + 2 = 7。',
        wrong: (x, y) => '无人机停在 (' + x + ', ' + y + ')。检查一下：横坐标在前，纵坐标在后。下一步改坐标再发射。',
        correct: '精准送达！(4, 7) 就是横街 4、纵街 7，数对次序不能交换。下一步去下一封急件。',
      },
      {
        kicker: '强风急件 · 修正航道', title: '风会把无人机吹偏 (+1, −2)',
        prompt: '学校在 (6, 3)。先反向修正指令，让风把无人机正好推到学校。',
        target: [6, 3], wind: [1, -2], place: 'school',
        start: '目标是 (6, 3)，但风会让 x 加 1、y 减 2。不要直接发送目标坐标。先调指令坐标。',
        lesson: '先倒着想：指令 + 风偏 = 目标，所以指令 = 目标 − 风偏。',
        hintText: 'x 要少报 1，y 要多报 2：6 − 1 = 5，3 − (−2) = 5。',
        wrong: (x, y) => '风把无人机推到了 (' + x + ', ' + y + ')。请从误差反推下一条指令。',
        correct: '修正成功！(5, 5) + (+1, −2) = (6, 3)，风把无人机推到正确位置。下一步去下一封急件。',
      },
      {
        kicker: '跨城急件 · 比例尺航图', title: '选出 3 km 的跨城航线',
        prompt: '航图比例尺不同。算出每条路线的实际距离，选择正好 3 km 的航线。',
        target: [9, 9], wind: [0, 0], place: 'school',
        start: '别只比图上厘米数。每张航图的“1 cm 代表多少米”不同。先选一条航线。',
        lesson: '实际距离 = 图上距离 × 每厘米代表的实际距离；1000 m = 1 km。',
        hintText: 'A 线：6 × 500 = 3000 m = 3 km。',
        wrong: () => '这条航线不是 3 km。把图上厘米数乘每厘米代表的米数，再换成千米。下一步换一条航线。',
        correct: '星光邮路起飞！六段航线都沿横街或纵街飞行，每次转弯都形成直角。下一步点亮星光邮路。',
        routeStart: '比例尺核对完成。依次选 6 个航点：每一段只能沿平行于 x 轴或 y 轴的街道飞行。',
        routeHint: '下一点要和上一点共享 x 或 y；横街与纵街相交成直角。',
        options: [
          ['A', '6 cm，1 cm 代表 500 m'],
          ['B', '4 cm，1 cm 代表 600 m'],
          ['C', '5 cm，1 cm 代表 800 m'],
        ],
      },
    ],
    demo: [
      { title: '第 1 步：走进坐标城', what: '这里是夜航坐标城。地面格子是街道，横轴是 x，纵轴是 y。邮差和无人机在邮局旁边。', how: '先看格子上的坐标，再看右侧的指令。数对写成 (x, y)，横坐标在前。' },
      { title: '第 2 步：送到图书馆', what: '第一封急件要送到图书馆。邮局在 (1, 5)，图书馆向东 3 格、向北 2 格。向东让 x 增大，向北让 y 增大。', how: '用加减按钮调好 x 和 y，再点「发射无人机」。停错了可以重置。' },
      { title: '第 3 步：抵消风偏', what: '第二封急件的风偏是 (+1, −2)。实际到达 = 指令 + 风偏。', how: '目标是学校 (6, 3)。指令要反向修正，不要直接发送目标坐标。' },
      { title: '第 4 步：比例尺和航点', what: '第三封急件先比较实际距离。图上厘米数乘每厘米代表的米数，再换成千米。', how: '选出正好 3 km 的航线后，依次选 6 个航点。每一段只能沿横街或纵街。' },
      { title: '第 5 步：三处要对上', what: '城里的落点、面板上的指令和风偏，必须说的是同一组坐标。答案不会提前写在格子上。', how: '每一步之后，状态条会提示下一步。演示不会改掉你的进度。看完后点「开始玩」。' },
    ],
  },
  en: {
    doc: 'Drone Post Office · KidsLab', back: 'Back to platform', title: 'Drone Post Office',
    guidedDemo: 'Guided demo', demoWhatTag: 'What is this', demoHowTag: 'How to play',
    demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Start',
    command: 'COMMAND', wind: 'WIND', arrival: 'ARRIVAL',
    eastWest: 'EAST–WEST / X', northSouth: 'NORTH–SOUTH / Y',
    hint: 'Tower hint', dispatch: 'Launch drone', next: 'Next urgent parcel', finish: 'Light the star route',
    reset: 'Reset this command', playAgain: 'Take another night shift',
    finalKicker: 'All three night parcels delivered', finalTitle: 'You are a Starlight Navigator!', finalText: 'Ordered pairs, wind correction, and map scale — six waypoints now trace your own night route.',
    soundOff: 'Turn sound off', soundOn: 'Turn sound on', navLabel: 'Flight progress',
    post: 'Post', library: 'Library', school: 'School', drone: 'Drone', courier: 'Courier',
    missions: [
      {
        kicker: 'NIGHT PARCEL · COORDINATE CITY', title: 'Deliver the book to the library',
        prompt: 'Report x first, then y. Set the coordinates, then launch.',
        target: [4, 7], wind: [0, 0], place: 'library',
        start: 'The post office is at (1, 5). The library is 3 blocks east and 2 blocks north. What is its coordinate? Set x, then y.',
        lesson: 'East increases x and north increases y.',
        hintText: 'From (1, 5), go east 3 and north 2: 1 + 3 = 4, 5 + 2 = 7.',
        wrong: (x, y) => 'The drone stopped at (' + x + ', ' + y + '). Check the order: x comes before y. Next, adjust and launch again.',
        correct: 'Delivered! (4, 7) means street 4 across and street 7 up. Next, open the next parcel.',
      },
      {
        kicker: 'WINDY PARCEL · COURSE CORRECTION', title: 'Wind will shift the drone by (+1, −2)',
        prompt: 'The school is at (6, 3). Correct the command so the wind pushes the drone onto the school.',
        target: [6, 3], wind: [1, -2], place: 'school',
        start: 'The target is (6, 3), but wind adds 1 to x and subtracts 2 from y. Do not send the target itself. Set the command first.',
        lesson: 'Work backward: command + wind = target, so command = target − wind.',
        hintText: 'Report 1 less for x and 2 more for y: 6 − 1 = 5, 3 − (−2) = 5.',
        wrong: (x, y) => 'The wind pushed the drone to (' + x + ', ' + y + '). Use the error to plan the next command.',
        correct: 'Corrected! (5, 5) + (+1, −2) = (6, 3). Next, open the next parcel.',
      },
      {
        kicker: 'CROSS-CITY PARCEL · MAP SCALE', title: 'Choose the route that is exactly 3 km',
        prompt: 'The charts use different scales. Find each real distance and choose exactly 3 km.',
        target: [9, 9], wind: [0, 0], place: 'school',
        start: 'Do not compare chart centimetres alone. Each chart uses a different scale. Choose a route first.',
        lesson: 'Real distance = chart distance × metres per centimetre; 1000 m = 1 km.',
        hintText: 'Route A: 6 × 500 = 3000 m = 3 km.',
        wrong: () => 'That route is not 3 km. Multiply chart centimetres by metres per centimetre, then convert to kilometres. Next, choose another route.',
        correct: 'Star route launched! All six legs follow streets parallel to the x-axis or y-axis. Next, light the star route.',
        routeStart: 'Scale confirmed. Pick 6 waypoints in order. Each leg must follow a street parallel to the x- or y-axis.',
        routeHint: 'The next point must share x or y with the previous point.',
        options: [
          ['A', '6 cm, 1 cm = 500 m'],
          ['B', '4 cm, 1 cm = 600 m'],
          ['C', '5 cm, 1 cm = 800 m'],
        ],
      },
    ],
    demo: [
      { title: 'Step 1: Enter coordinate city', what: 'This is the night coordinate city. Grid streets use x across and y up. The courier and drone stand by the post office.', how: 'Read the grid, then the command on the right. An ordered pair is (x, y), with x first.' },
      { title: 'Step 2: Reach the library', what: 'The first parcel goes to the library. The post office is at (1, 5); the library is 3 blocks east and 2 blocks north. East increases x and north increases y.', how: 'Set x and y with the buttons, then launch. Reset if the drone stops in the wrong place.' },
      { title: 'Step 3: Cancel the wind', what: 'The second wind is (+1, −2). Arrival = command + wind.', how: 'The school is (6, 3). Correct the command backward instead of sending the target.' },
      { title: 'Step 4: Scale and waypoints', what: 'The third parcel compares real distances. Multiply chart centimetres by metres per centimetre, then convert to kilometres.', how: 'Choose the 3 km route, then call 6 waypoints. Each leg stays horizontal or vertical.' },
      { title: 'Step 5: Keep three places in step', what: 'The landing point, the command, and the wind must describe the same coordinates. The answer is not printed on the grid early.', how: 'After each step, the status bar says what to do next. The demo does not change your progress. Tap Start when you are ready.' },
    ],
  },
};

const STORAGE_KEY = 'kidslab.drone-post';
const SOUND_KEY = 'kidslab.sound.muted';
const $ = (s) => document.querySelector(s);
let t = (key) => I18N[lang][key] ?? key;
let lang = 'zh';

function freshState() {
  return { missionIndex: 0, x: 0, y: 0, selectedRoute: null, routeReady: false, waypoints: [], solved: false, completed: false, feedback: 'start', flown: false };
}
function loadState() {
  const fallback = freshState();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!saved || !Number.isInteger(saved.missionIndex)) return fallback;
    return {
      missionIndex: Math.max(0, Math.min(2, saved.missionIndex)),
      x: Number.isInteger(saved.x) ? Math.max(0, Math.min(9, saved.x)) : 0,
      y: Number.isInteger(saved.y) ? Math.max(0, Math.min(9, saved.y)) : 0,
      selectedRoute: Number.isInteger(saved.selectedRoute) ? saved.selectedRoute : null,
      routeReady: Boolean(saved.routeReady),
      waypoints: Array.isArray(saved.waypoints) ? saved.waypoints.filter((i) => Number.isInteger(i) && i >= 0 && i < WAYPOINTS.length).slice(0, 6) : [],
      solved: Boolean(saved.solved),
      completed: Boolean(saved.completed),
      feedback: typeof saved.feedback === 'string' ? saved.feedback : 'start',
      flown: Boolean(saved.flown),
    };
  } catch { return fallback; }
}
let state = loadState();
let demo = { active: false, step: 0, snapshot: null };
function saveState() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {} }
function mission() { return t('missions')[state.missionIndex]; }

const sound = {
  muted: false, ctx: null,
  tone(freq, dur, type = 'triangle') {
    if (this.muted) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx ||= new AC();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.04, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now); osc.stop(now + dur + 0.02);
  },
  select() { this.tone(540, 0.08); },
  error() { this.tone(160, 0.16, 'sawtooth'); },
  success() { this.tone(700, 0.16); },
};
try { sound.muted = ['1', 'true'].includes(localStorage.getItem(SOUND_KEY)); } catch {}

function detectSoftware() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl') || c.getContext('experimental-webgl');
    if (!gl) return true;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    return /swiftshader|llvmpipe|software/i.test(name);
  } catch { return true; }
}

const canvas = $('#mapCanvas');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); }
catch { $('#nogl').hidden = false; }
const softwareGL = renderer ? detectSoftware() : false;
if (renderer) renderer.shadowMap.enabled = false;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x314b80);
scene.fog = new THREE.Fog(0x314b80, 70, 140);
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 160);
const city = new THREE.Group();
scene.add(city);

function mat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.08, ...extra });
}
function box(parent, w, h, d, color, x, y, z, extra) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

if (renderer) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
}
scene.add(new THREE.HemisphereLight(0xdce8ff, 0x8790bd, 1.9));
const key = new THREE.DirectionalLight(0xe6efff, 2.35);
key.position.set(-4, 10, 6);
scene.add(key);
const frontFill = new THREE.DirectionalLight(0xffe3bd, 1.05);
frontFill.position.set(3, 4, 9);
scene.add(frontFill);

const CELL = 0.62;
const origin = new THREE.Vector3(-2.7, 0, 2.5);
function gridPos(x, y, h = 0) {
  return new THREE.Vector3(origin.x + x * CELL, h, origin.z - y * CELL);
}
const gridCenter = gridPos(4.5, 4.5, 0);
function cityPos(dx, dz) {
  return { x: gridCenter.x + dx, z: gridCenter.z + dz };
}

const decor = new THREE.Group();
city.add(decor);
box(city, 80, 0.3, 80, 0x3d5086, 0, -0.2, 0, { roughness: 0.9 });

// 网格周围的街道与人行道
box(decor, 80, 0.04, 1.15, 0x354975, 0, -0.025, gridCenter.z - 4.05);
box(decor, 80, 0.04, 1.15, 0x354975, 0, -0.025, gridCenter.z + 4.05);
box(decor, 1.15, 0.04, 80, 0x354975, gridCenter.x - 4.05, -0.022, 0);
box(decor, 1.15, 0.04, 80, 0x354975, gridCenter.x + 4.05, -0.022, 0);
for (let i = -12; i <= 12; i++) {
  box(decor, 0.38, 0.012, 0.045, 0xd7d9df, gridCenter.x + i * 0.85, 0.002, gridCenter.z - 4.05);
  box(decor, 0.38, 0.012, 0.045, 0xd7d9df, gridCenter.x + i * 0.85, 0.002, gridCenter.z + 4.05);
  box(decor, 0.045, 0.012, 0.38, 0xd7d9df, gridCenter.x - 4.05, 0.003, gridCenter.z + i * 0.85);
  box(decor, 0.045, 0.012, 0.38, 0xd7d9df, gridCenter.x + 4.05, 0.003, gridCenter.z + i * 0.85);
}
box(decor, 6.55, 0.12, 6.55, 0xc9bda5, gridCenter.x, 0, gridCenter.z, { roughness: 0.8 });
box(city, 6.4, 0.08, 6.4, 0x294b80, gridCenter.x, 0.035, gridCenter.z, { roughness: 0.72, emissive: 0x11284e, emissiveIntensity: 0.25 });

const gridMaterial = new THREE.MeshBasicMaterial({ color: 0xa8d8f5 });
const axisMaterial = new THREE.MeshBasicMaterial({ color: 0xffdc83 });
function gridLine(w, d, x, z, axis = false) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, d), axis ? axisMaterial : gridMaterial);
  mesh.position.set(x, 0.09, z);
  city.add(mesh);
}
for (let i = 0; i <= 9; i++) {
  const span = 9 * CELL;
  const thickness = i === 0 ? 0.065 : 0.032;
  gridLine(thickness, span + thickness, gridPos(i, 0).x, gridCenter.z, i === 0);
  gridLine(span + thickness, thickness, gridCenter.x, gridPos(0, i).z, i === 0);
}
// 坐标轴方向箭头，位于网格外侧
function axisArrow(at, direction) {
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.25, 12), axisMaterial);
  arrow.position.copy(at);
  arrow.rotation.x = direction === 'y' ? -Math.PI / 2 : 0;
  arrow.rotation.z = direction === 'x' ? -Math.PI / 2 : 0;
  city.add(arrow);
}
axisArrow(gridPos(9, 0, 0.1).add(new THREE.Vector3(0.17, 0, 0)), 'x');
axisArrow(gridPos(0, 9, 0.1).add(new THREE.Vector3(0, 0, -0.17)), 'y');

function cylinder(parent, rt, rb, h, color, x, y, z, segments = 12, extra = {}) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segments), mat(color, extra));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
function sphere(parent, r, color, x, y, z, extra = {}) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat(color, extra));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

const glowCanvas = document.createElement('canvas');
glowCanvas.width = glowCanvas.height = 128;
{
  const ctx = glowCanvas.getContext('2d');
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.28, 'rgba(255,255,255,0.55)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
}
const glowMap = new THREE.CanvasTexture(glowCanvas);
function groundGlow(x, z, size, color = 0xffc76d, opacity = 0.65) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshBasicMaterial({ map: glowMap, color, transparent: true, opacity, depthWrite: false, toneMapped: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, 0.025, z);
  city.add(mesh);
  return mesh;
}

function building(dx, dz, w, h, d, color, variant = 0) {
  const { x, z } = cityPos(dx, dz);
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  decor.add(g);
  box(g, w + 0.12, 0.12, d + 0.12, 0xb7aec2, 0, 0.04, 0);
  box(g, w, h, d, color, 0, h / 2, 0, { roughness: 0.65 });
  box(g, w + 0.14, 0.12, d + 0.14, 0xe0cbb5, 0, h + 0.04, 0);
  if (variant % 3 === 0) {
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.69, 0.5, 4), mat(variant % 2 ? 0x9d5474 : 0xa95755));
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
    roof.position.y = h + 0.34;
    g.add(roof);
  } else if (variant % 3 === 1) {
    box(g, w * 0.45, 0.28, d * 0.4, 0x8294b8, -w * 0.12, h + 0.23, 0);
    cylinder(g, 0.025, 0.025, 0.65, 0xd9d8e6, w * 0.25, h + 0.4, 0, 6);
    sphere(g, 0.055, 0xff9b88, w * 0.25, h + 0.74, 0, { emissive: 0xff795f, emissiveIntensity: 1 });
  } else {
    box(g, w * 0.65, 0.06, d * 0.55, 0x4c91aa, 0, h + 0.13, 0);
  }
  const rows = Math.max(1, Math.floor((h - 0.25) / 0.4));
  const cols = Math.max(2, Math.floor(w / 0.38));
  for (let row = 0; row < rows; row++) {
    const y = 0.3 + row * 0.4;
    for (let col = 0; col < cols; col++) {
      const lit = (row * 3 + col + variant) % 5 !== 0;
      const colorWin = lit ? ((row + col + variant) % 4 === 0 ? 0xa5ecff : 0xffd98a) : 0x35476e;
      const wx = -w / 2 + (col + 0.5) * w / cols;
      box(g, Math.min(0.19, w / cols * 0.52), 0.21, 0.025, colorWin, wx, y, d / 2 + 0.015,
        { emissive: lit ? colorWin : 0x000000, emissiveIntensity: lit ? 0.85 : 0 });
    }
    for (let side of [-1, 1]) {
      for (let col = 0; col < 2; col++) {
        const lit = (row + col + variant) % 3 !== 0;
        box(g, 0.025, 0.21, 0.2, lit ? 0xffd58b : 0x3c507b, side * (w / 2 + 0.015), y, (col - 0.5) * d * 0.45,
          { emissive: lit ? 0xffbf68 : 0x000000, emissiveIntensity: lit ? 0.8 : 0 });
      }
    }
  }
  if (variant % 2 === 1) {
    box(g, w * 0.72, 0.09, 0.28, [0xe77e72, 0x58b7ad, 0xe3b85e][variant % 3], 0, 0.58, d / 2 + 0.13);
  }
}

const cityColors = [0x9a83b5, 0xd58c78, 0x659db0, 0xc5a16e, 0x788fc4, 0xb579a0, 0x6da89b];
[
  [-7.8, -5.3, 1.3, 1.8, 1.2], [-6.1, -5.4, 1.4, 2.5, 1.3],
  [-4.3, -5.3, 1.5, 1.6, 1.2], [-2.5, -5.5, 1.4, 2.2, 1.4],
  [-0.7, -5.3, 1.5, 1.35, 1.2], [1.1, -5.5, 1.5, 2.0, 1.4],
  [2.9, -5.3, 1.4, 1.5, 1.2], [4.7, -5.5, 1.5, 2.3, 1.3],
  [6.6, -5.3, 1.5, 1.8, 1.3], [8.4, -5.4, 1.4, 2.5, 1.2],
  [-5.5, -2.8, 1.35, 1.8, 1.45], [-5.6, -0.9, 1.45, 1.2, 1.35],
  [-5.5, 1.0, 1.35, 1.5, 1.4], [-5.7, 2.9, 1.4, 0.9, 1.3],
  [5.7, -2.8, 1.4, 1.7, 1.4], [5.9, -0.8, 1.6, 2.2, 1.5],
  [5.9, 1.3, 1.5, 1.3, 1.4], [5.8, 3.0, 1.4, 0.95, 1.2],
  [-4.5, 5.25, 1.4, 0.6, 0.9], [-2.4, 5.4, 1.3, 0.5, 0.9],
  [0.0, 5.3, 1.5, 0.65, 0.9], [2.4, 5.4, 1.3, 0.5, 0.9],
  [4.6, 5.25, 1.4, 0.6, 0.9],
].forEach((b, i) => {
  // 将街区移近坐标板，拉近镜头后仍能看到周围城市。
  const [x, z, w, h, d] = b;
  const nx = Math.abs(x) > 5 ? Math.sign(x) * (Math.abs(x) - 0.65) : x * 0.83;
  const nz = z < -4 ? z + 0.75 : z > 4 ? z - 0.55 : z;
  if (Math.abs(x) > 5 && z > -1 && z < 2 && x > 0) {
    building(nx + 0.55, nz, w, h, d, cityColors[i % cityColors.length], i);
  } else {
    building(nx, nz, Math.abs(x) > 5 ? w * 0.8 : w, h, d, cityColors[i % cityColors.length], i);
  }
});
building(4.35, -1.65, 0.95, 1.15, 0.95, 0xd58c78, 0);
building(4.35, 3.05, 0.95, 0.65, 0.8, 0x6da89b, 3);
building(-4.25, -3.45, 0.75, 0.85, 0.75, 0x9a83b5, 3);
building(-4.25, 3.45, 0.7, 0.55, 0.7, 0xc5a16e, 0);

function tree(dx, dz, size = 1) {
  const { x, z } = cityPos(dx, dz);
  cylinder(decor, 0.07 * size, 0.1 * size, 0.45 * size, 0x8b6654, x, 0.22 * size, z, 7);
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34 * size, 1), mat(0x4d9a88, { flatShading: true }));
  crown.scale.y = 1.2;
  crown.position.set(x, 0.65 * size, z);
  decor.add(crown);
  const top = new THREE.Mesh(new THREE.IcosahedronGeometry(0.23 * size, 1), mat(0x69b49a, { flatShading: true }));
  top.position.set(x + 0.08 * size, 0.91 * size, z + 0.03);
  decor.add(top);
}
[[-4.65,-4.5], [-3.65,-3.65], [-4.7,-0.1], [4.7,4.5], [-4.65,4.5], [-3.5,4.65], [5.3,-1.8], [-1.2,4.6], [3.6,4.65]].forEach(([x,z]) => tree(x,z,0.8));

function streetLamp(dx, dz, height = 1.15) {
  const { x, z } = cityPos(dx, dz);
  cylinder(decor, 0.13, 0.15, 0.1, 0x344263, x, 0.05, z);
  cylinder(decor, 0.035, 0.05, height, 0xd5c6a8, x, height / 2, z, 8);
  cylinder(decor, 0.06, 0.17, 0.12, 0xf2c875, x, height + 0.02, z, 8, { emissive: 0xc98b38, emissiveIntensity: 0.7 });
  cylinder(decor, 0.12, 0.09, 0.23, 0xffe5a3, x, height - 0.12, z, 8, { emissive: 0xffc766, emissiveIntensity: 1.5 });
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowMap, color: 0xffbf55, transparent: true, opacity: 0.48,
    depthWrite: false, toneMapped: false,
  }));
  halo.position.set(x, height - 0.12, z);
  halo.scale.set(1.15, 1.15, 1);
  city.add(halo);
  groundGlow(x, z, 1.5, 0xffb84d, 0.7);
}
[
  [-3.45, -3.65], [-1.5, -3.65], [0.2, -3.65],
  [3.55, -3.35], [4.8, 1.55], [3.65, 3.85],
  [-3.85, -2.0], [-3.85, 0.2], [-3.85, 2.4], [-3.85, 3.8],
  [-2.5, 4.15], [-0.3, 4.15], [2.0, 4.15],
].forEach(([x, z]) => streetLamp(x, z, z > 3.4 ? 0.65 : 1.15));

// 柔和月光落在城市两侧，不覆盖坐标网格
groundGlow(gridCenter.x - 4.6, gridCenter.z - 2.6, 5.5, 0x91c8ff, 0.25);
groundGlow(gridCenter.x + 4.3, gridCenter.z + 1.0, 4.5, 0xa9caff, 0.22);

// 合并静态城市网格，减少绘制次数
function mergeStatic(group) {
  group.updateMatrixWorld(true);
  const positions = [], normals = [], colors = [];
  group.traverse((obj) => {
    if (!obj.isMesh) return;
    const geometry = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry;
    const pos = geometry.attributes.position;
    const normal = geometry.attributes.normal;
    const normalMatrix = new THREE.Matrix3().getNormalMatrix(obj.matrixWorld);
    const color = obj.material.color.clone();
    if (obj.material.emissive) color.lerp(obj.material.emissive, 0.65);
    const v = new THREE.Vector3(), n = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
      n.fromBufferAttribute(normal, i).applyMatrix3(normalMatrix).normalize();
      positions.push(v.x, v.y, v.z);
      normals.push(n.x, n.y, n.z);
      colors.push(color.r, color.g, color.b);
    }
  });
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const result = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, emissive: 0x171727, emissiveIntensity: 0.35 }));
  group.clear();
  group.add(result);
}
mergeStatic(decor);

function landmark(color, kind) {
  const g = new THREE.Group();
  cylinder(g, 0.49, 0.52, 0.08, 0xe8dcc0, 0, 0.13, 0, 20);
  box(g, 0.64, 0.48, 0.54, color, 0, 0.4, 0, { roughness: 0.45 });
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.51, 0.3, 4), mat(kind === 'post' ? 0xb94e45 : kind === 'library' ? 0x2f765f : 0x554ca8));
  roof.rotation.y = Math.PI / 4;
  roof.scale.z = 0.85;
  roof.position.y = 0.79;
  g.add(roof);
  box(g, 0.17, 0.28, 0.03, 0x6b463c, 0, 0.3, 0.285);
  for (const side of [-1, 1]) {
    box(g, 0.14, 0.17, 0.03, 0xffe8ae, side * 0.2, 0.43, 0.285, { emissive: 0xffce78, emissiveIntensity: 0.8 });
    cylinder(g, 0.025, 0.025, 0.45, 0xfff0d0, side * 0.3, 0.4, 0.28, 8);
  }
  if (kind === 'post') {
    box(g, 0.27, 0.18, 0.04, 0xfff4da, 0, 0.64, 0.29);
    box(g, 0.17, 0.035, 0.05, 0xc64c42, 0, 0.64, 0.3);
  } else if (kind === 'school') {
    cylinder(g, 0.015, 0.015, 0.45, 0xf4ead5, 0, 1.05, 0, 6);
    box(g, 0.22, 0.13, 0.025, 0xffd66e, 0.11, 1.2, 0);
  } else {
    box(g, 0.24, 0.08, 0.05, 0xfff4da, 0, 0.64, 0.29);
  }
  city.add(g);
  return g;
}
const post = landmark(0xe58a50, 'post');
post.position.copy(gridPos(1, 5));
const library = landmark(0x63ad83, 'library');
library.position.copy(gridPos(4, 7));
const school = landmark(0x8980df, 'school');
school.position.copy(gridPos(6, 3));

function person() {
  const g = new THREE.Group();
  cylinder(g, 0.4, 0.43, 0.1, 0xf0d7a7, 0, 0.03, 0, 24);
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.2, 4, 8), mat(0x304b78));
    leg.position.set(side * 0.12, 0.25, 0);
    g.add(leg);
    const shoe = sphere(g, 0.11, 0x493b43, side * 0.12, 0.12, 0.05);
    shoe.scale.set(0.9, 0.55, 1.4);
  }
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.3, 4, 12), mat(0x347eae));
  body.position.y = 0.61;
  g.add(body);
  box(g, 0.34, 0.34, 0.08, 0xf4bf45, 0, 0.62, 0.19);
  box(g, 0.35, 0.045, 0.09, 0xfff2cd, 0, 0.56, 0.195);
  sphere(g, 0.025, 0x6e5134, 0, 0.7, 0.24);
  const strap = box(g, 0.055, 0.53, 0.04, 0x9e5935, 0, 0.64, 0.245);
  strap.rotation.z = -0.65;

  const head = new THREE.Group();
  head.position.y = 1.17;
  head.rotation.x = -0.48;
  g.add(head);
  const face = sphere(head, 0.3, 0xf5caa3, 0, 0, 0);
  face.scale.set(1, 1.02, 0.9);
  for (const side of [-1, 1]) {
    sphere(head, 0.075, 0xf0bd96, side * 0.29, -0.01, 0);
    const white = sphere(head, 0.061, 0xffffff, side * 0.105, 0.025, 0.252);
    white.scale.set(0.85, 1.15, 0.45);
    const pupil = sphere(head, 0.036, 0x251d2c, side * 0.105, 0.025, 0.278);
    pupil.scale.set(0.85, 1.15, 0.5);
    const cheek = sphere(head, 0.052, 0xef9b88, side * 0.18, -0.07, 0.235);
    cheek.scale.set(1, 0.6, 0.35);
    const brow = box(head, 0.085, 0.022, 0.025, 0x5d4036, side * 0.105, 0.12, 0.26);
    brow.rotation.z = side * -0.08;
  }
  sphere(head, 0.045, 0xe9ae89, 0, -0.025, 0.285);
  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.09, -0.09, 0.252),
    new THREE.Vector3(-0.045, -0.13, 0.26),
    new THREE.Vector3(0, -0.14, 0.265),
    new THREE.Vector3(0.045, -0.13, 0.26),
    new THREE.Vector3(0.09, -0.09, 0.252),
  ]);
  head.add(new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 12, 0.014, 6, false), mat(0x793c40)));
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.25, 0.16, 20), mat(0x285e9e));
  cap.position.set(0, 0.26, -0.015);
  head.add(cap);
  const brim = cylinder(head, 0.25, 0.25, 0.035, 0x20497e, 0, 0.19, 0.09, 20);
  brim.scale.z = 0.85;
  sphere(head, 0.045, 0xffdb78, 0, 0.27, 0.275);

  const armL = new THREE.Group();
  armL.position.set(-0.25, 0.79, 0);
  const leftSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.25, 3, 8), mat(0x347eae));
  leftSleeve.position.y = -0.16;
  armL.add(leftSleeve);
  sphere(armL, 0.075, 0xf5caa3, 0, -0.34, 0);
  armL.rotation.z = -0.2;
  g.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.25, 0.79, 0);
  const rightSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.25, 3, 8), mat(0x347eae));
  rightSleeve.position.y = 0.16;
  armR.add(rightSleeve);
  sphere(armR, 0.08, 0xf5caa3, 0, 0.35, 0);
  armR.rotation.z = -0.65;
  g.add(armR);

  const parcelInHand = box(g, 0.28, 0.23, 0.22, 0xd99555, -0.32, 0.46, 0.2);
  box(parcelInHand, 0.05, 0.24, 0.23, 0xffe6b0, 0, 0, 0);
  const bag = box(g, 0.18, 0.28, 0.25, 0xb96d3d, 0.32, 0.43, -0.02);
  bag.rotation.y = 0.1;
  g.userData.arms = [armL, armR];
  city.add(g);
  return g;
}
const courier = person();
courier.position.copy(gridPos(9, 3, 0));
courier.position.x += 1.05;
courier.scale.setScalar(1.25);

const drone = new THREE.Group();
const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), mat(0xe8eef8, { metalness: 0.35, roughness: 0.3 }));
body.scale.set(1.2, 0.7, 1);
drone.add(body);
const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mat(0x1b2a44));
eye.position.set(0, 0.02, 0.2);
drone.add(eye);
const rotors = [];
[[-0.30, -0.13], [0.30, -0.13], [-0.30, 0.13], [0.30, 0.13]].forEach(([x, z]) => {
  const arm = box(drone, 0.28, 0.03, 0.04, 0x8aa0b8, x / 2, 0.04, z / 2, { metalness: 0.4 });
  const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.02, 12), mat(0x9ad7ff, { transparent: true, opacity: 0.7, emissive: 0x4aa8d8, emissiveIntensity: 0.3 }));
  rotor.position.set(x, 0.1, z);
  drone.add(rotor);
  rotors.push(rotor);
});
const parcel = box(drone, 0.16, 0.12, 0.16, 0xd98945, 0, -0.2, 0);
city.add(drone);

const droneMarker = new THREE.Mesh(
  new THREE.RingGeometry(0.09, 0.14, 24),
  new THREE.MeshBasicMaterial({ color: 0xffe28d, side: THREE.DoubleSide, depthWrite: false }),
);
droneMarker.rotation.x = -Math.PI / 2;
city.add(droneMarker);
const routeLine = new THREE.Group();
city.add(routeLine);

const labels = [];
function addLabel(className = '') {
  const node = document.createElement('div');
  node.className = 'scene-label ' + className;
  $('#labels').append(node);
  const label = { node, getPos: () => new THREE.Vector3(), visible: true };
  labels.push(label);
  return label;
}
const axisLabels = [];
for (let i = 0; i <= 9; i++) {
  const lx = addLabel('tick');
  lx.axis = i === 0 ? 'origin' : 'x';
  lx.index = i;
  lx.getPos = () => gridPos(i, 0, 0.1);
  lx.node.textContent = String(i);
  axisLabels.push(lx);
  if (i > 0) {
    const ly = addLabel('tick');
    ly.axis = 'y';
    ly.index = i;
    ly.getPos = () => gridPos(0, i, 0.1);
    ly.node.textContent = String(i);
    axisLabels.push(ly);
  }
}
const postLabel = addLabel();
postLabel.getPos = () => gridPos(1, 5, 1.0);
const placeLabel = addLabel('lead');
placeLabel.getPos = () => (state.missionIndex === 0 ? library.position : school.position).clone().add(new THREE.Vector3(0, 1.05, 0));
const droneLabel = addLabel();
droneLabel.getPos = () => drone.position.clone();
const courierLabel = addLabel();
courierLabel.getPos = () => courier.position.clone().add(new THREE.Vector3(0, -0.05, 0.35));

function screenPoint(v) {
  const p = v.clone().project(camera);
  return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, z: p.z };
}
function overlaps(a, b, padding = 3) {
  return Math.abs(a.x - b.x) < (a.w + b.w) / 2 + padding &&
    Math.abs(a.y - b.y) < (a.h + b.h) / 2 + padding;
}
function objectRect(object, halfWidth, halfDepth, minY, maxY) {
  const points = [];
  const scale = object.scale.x;
  for (const dx of [-halfWidth, halfWidth]) {
    for (const dz of [-halfDepth, halfDepth]) {
      for (const y of [minY, maxY]) {
        points.push(screenPoint(object.position.clone().add(new THREE.Vector3(dx * scale, y * scale, dz * scale))));
      }
    }
  }
  const left = Math.min(...points.map(p => p.x)), right = Math.max(...points.map(p => p.x));
  const top = Math.min(...points.map(p => p.y)), bottom = Math.max(...points.map(p => p.y));
  return { x: (left + right) / 2, y: (top + bottom) / 2, w: right - left, h: bottom - top };
}

function availableArea() {
  const portrait = innerWidth <= 960;
  const panel = $('#sidePanel').getBoundingClientRect();
  return {
    left: 6,
    right: portrait ? innerWidth - 6 : panel.left - 10,
    top: Math.max($('#status').getBoundingClientRect().bottom, $('#topbar').getBoundingClientRect().bottom) + 8,
    bottom: portrait ? panel.top - 8 : innerHeight - 10,
  };
}

function droneCell() {
  const current = mission();
  if (state.missionIndex === 2) {
    if (state.waypoints.length) return WAYPOINTS[state.waypoints.at(-1)];
    return [0, 0];
  }
  if (state.flown || state.solved) return arrival([state.x, state.y], current.wind);
  return [state.x, state.y];
}

function syncScene() {
  const current = mission();
  postLabel.node.textContent = t('post') + ' (1, 5)';
  courierLabel.node.textContent = t('courier');
  droneLabel.node.textContent = t('drone') + ' ' + formatPair(droneCell());
  library.visible = state.missionIndex === 0;
  school.visible = state.missionIndex !== 0;
  placeLabel.visible = true;
  if (state.missionIndex === 0) placeLabel.node.textContent = t('library');
  else if (state.missionIndex === 1) placeLabel.node.textContent = t('school');
  else placeLabel.node.textContent = state.routeReady ? t('school') : (lang === 'zh' ? '航图' : 'Chart');
  if (state.missionIndex === 2 && !state.routeReady) placeLabel.visible = false;

  const cell = droneCell();
  const p = gridPos(cell[0], cell[1], 0.32);
  drone.scale.setScalar(0.62);
  drone.position.copy(p);
  droneMarker.position.copy(gridPos(cell[0], cell[1], 0.115));

  routeLine.clear();
  if (state.missionIndex === 2 && state.waypoints.length) {
    const pts = [[0, 0], ...state.waypoints.map((i) => WAYPOINTS[i])];
    for (let i = 1; i < pts.length; i++) {
      const a = gridPos(pts[i - 1][0], pts[i - 1][1], 0.2);
      const b = gridPos(pts[i][0], pts[i][1], 0.2);
      const dx = b.x - a.x, dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      const seg = box(routeLine, Math.abs(dx) > Math.abs(dz) ? len : 0.06, 0.04, Math.abs(dz) >= Math.abs(dx) ? len : 0.06, 0xffd56a, (a.x + b.x) / 2, 0.2, (a.z + b.z) / 2, { emissive: 0xffc14a, emissiveIntensity: 0.7 });
    }
  }
}

function updateLabels() {
  const area = availableArea();
  const placed = [];
  const droneRect = objectRect(drone, 0.49, 0.4, -0.27, 0.15);
  const courierRect = objectRect(courier, 0.49, 0.35, 0, 1.53);
  const put = (label, rect, visible = true) => {
    label.node.style.left = rect.x + 'px';
    label.node.style.top = rect.y + 'px';
    label.node.style.visibility = visible ? 'visible' : 'hidden';
    if (visible) placed.push(rect);
  };

  for (const label of axisLabels) {
    const p = screenPoint(label.getPos());
    const w = label.node.offsetWidth || 22;
    const h = label.node.offsetHeight || 18;
    let x = p.x, y = p.y;
    if (label.axis === 'x') y += h / 2 + 6;
    if (label.axis === 'y') x -= w / 2 + 5;
    if (label.axis === 'origin') {
      x -= w / 2 + 12;
      y += h / 2 + 7;
    }
    put(label, { x, y, w, h });
  }

  for (const label of [postLabel, placeLabel, droneLabel, courierLabel]) {
    if (!label.visible) {
      put(label, { x: 0, y: 0, w: 0, h: 0 }, false);
      continue;
    }
    const w = label.node.offsetWidth || 28;
    const h = label.node.offsetHeight || 20;
    const anchor = screenPoint(label.getPos());
    let candidates = [];
    if (label === courierLabel) {
      candidates = [
        { x: courierRect.x, y: courierRect.y + courierRect.h / 2 + h / 2 + 4 },
        { x: courierRect.x, y: courierRect.y - courierRect.h / 2 - h / 2 - 4 },
        { x: courierRect.x + courierRect.w / 2 + w / 2 + 5, y: courierRect.y },
      ];
      if (innerWidth <= 960) {
        candidates.unshift({ x: courierRect.x - courierRect.w / 2 - w / 2 - 6, y: courierRect.y });
      }
    } else if (label === droneLabel) {
      candidates = [
        { x: droneRect.x, y: droneRect.y - droneRect.h / 2 - h / 2 - 4 },
        { x: droneRect.x + droneRect.w / 2 + w / 2 + 6, y: droneRect.y },
        { x: droneRect.x + droneRect.w / 2 + w / 2 + 6, y: droneRect.y + droneRect.h / 3 },
        { x: droneRect.x - droneRect.w / 2 - w / 2 - 6, y: droneRect.y },
        { x: droneRect.x, y: droneRect.y + droneRect.h / 2 + h / 2 + 5 },
      ];
      if (droneCell()[0] <= 1) {
        candidates.unshift(
          { x: droneRect.x + w / 2 + 4, y: droneRect.y - droneRect.h / 2 - h / 2 - 3 },
          { x: droneRect.x + droneRect.w / 2 + w / 2 + 5, y: droneRect.y - 8 },
        );
      }
    } else {
      const landmarkObject = label === postLabel ? post : (state.missionIndex === 0 ? library : school);
      const r = objectRect(landmarkObject, 0.43, 0.35, 0.1, 0.9);
      candidates = [
        { x: r.x + r.w / 2 + w / 2 + 5, y: r.y },
        { x: r.x, y: r.y - r.h / 2 - h / 2 - 4 },
        { x: r.x + r.w / 2 + w / 2 + 5, y: r.y - r.h / 3 },
        { x: r.x, y: r.y + r.h / 2 + h / 2 + 4 },
        { x: r.x - r.w / 2 - w / 2 - 5, y: r.y },
      ];
    }
    const obstacles = [...placed, droneRect, courierRect];
    // Avoid obscuring landmarks with neighbouring labels.
    for (const object of [post, library, school]) {
      if (object.visible) obstacles.push(objectRect(object, 0.43, 0.35, 0.1, 0.9));
    }
    const baseCount = candidates.length;
    for (let ring = 1; ring <= 5; ring++) {
      const distance = ring * (h + 5);
      for (let k = 0; k < 12; k++) {
        const angle = -Math.PI / 2 + k * Math.PI / 6;
        candidates.push({
          x: anchor.x + Math.cos(angle) * (distance + w * 0.3),
          y: anchor.y + Math.sin(angle) * distance,
        });
      }
    }
    let best = null;
    let bestScore = Infinity;
    candidates.forEach((candidate, index) => {
      const rect = { ...candidate, w, h };
      let score = index < baseCount ? index * 3 : 30 + Math.hypot(rect.x - anchor.x, rect.y - anchor.y) * 0.25;
      for (const other of obstacles) if (overlaps(rect, other, 5)) score += 1000;
      if (rect.x - w / 2 < area.left || rect.x + w / 2 > area.right ||
          rect.y - h / 2 < area.top || rect.y + h / 2 > area.bottom) score += 2000;
      if (score < bestScore) { bestScore = score; best = rect; }
    });
    put(label, best, true);
  }
}

let cameraCache = '';
function applyCamera() {
  const portrait = innerWidth <= 960;
  const area = availableArea();
  const cacheKey = [innerWidth, innerHeight, area.left, area.right, area.top, area.bottom, lang].map(v => typeof v === 'number' ? Math.round(v) : v).join(',');
  if (cacheKey === cameraCache) return;
  cameraCache = cacheKey;

  if (portrait) {
    // 竖屏将邮差放在网格后方，给坐标网格留出完整宽度。
    courier.position.copy(gridPos(7.5, 9, 0));
    courier.position.z -= 0.82;
    courier.scale.setScalar(1.0);
  } else {
    courier.position.copy(gridPos(9, 3.5, 0));
    courier.position.x += 1.12;
    courier.scale.setScalar(1.12);
  }

  const outer = portrait ? 2 : 30;
  const width = Math.max(100, area.right - area.left - outer * 2);
  const height = Math.max(100, area.bottom - area.top - outer * 2);
  const tickW = axisLabels[0].node.offsetWidth || 22;
  const tickH = axisLabels[0].node.offsetHeight || 18;
  const center = gridCenter.clone();
  const elevation = THREE.MathUtils.degToRad(portrait ? 57 : 62);
  const direction = new THREE.Vector3(0, Math.sin(elevation), Math.cos(elevation));

  function setDistance(distance) {
    camera.clearViewOffset();
    const halfHeight = distance * Math.tan(THREE.MathUtils.degToRad(28) / 2);
    const halfWidth = halfHeight * innerWidth / innerHeight;
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.position.copy(center).addScaledVector(direction, 40);
    camera.lookAt(center);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  }
  function bounds() {
    const corners = [gridPos(0, 0, 0.1), gridPos(9, 0, 0.1), gridPos(0, 9, 0.1), gridPos(9, 9, 0.1)].map(screenPoint);
    const droneHalf = Math.abs(screenPoint(gridPos(0, 0, 0.3)).x - screenPoint(gridPos(0, 0, 0.3).add(new THREE.Vector3(-0.28, 0, 0))).x);
    let left = Math.min(...corners.map(p => p.x)) - Math.max(tickW + 20, droneHalf + 12);
    let right = Math.max(...corners.map(p => p.x)) + 12;
    let top = Math.min(...corners.map(p => p.y)) - (portrait ? 4 : 14);
    let bottom = Math.max(...corners.map(p => p.y)) + tickH + 16;
    const c = objectRect(courier, 0.5, 0.4, 0, 1.53);
    left = Math.min(left, c.x - c.w / 2);
    right = Math.max(right, c.x + c.w / 2 + (portrait ? 0 : 8));
    top = Math.min(top, c.y - c.h / 2);
    bottom = Math.max(bottom, c.y + c.h / 2 + (portrait ? 0 : 30));
    return { left, right, top, bottom };
  }

  let low = 3, high = 110;
  for (let i = 0; i < 24; i++) {
    const mid = (low + high) / 2;
    setDistance(mid);
    const b = bounds();
    if (b.right - b.left <= width && b.bottom - b.top <= height) high = mid;
    else low = mid;
  }
  setDistance(high);
  const b = bounds();
  const dx = (b.left + b.right) / 2 - (area.left + area.right) / 2;
  const dy = (b.top + b.bottom) / 2 - (area.top + area.bottom) / 2;
  camera.setViewOffset(innerWidth, innerHeight, dx, dy, innerWidth, innerHeight);
  camera.updateMatrixWorld(true);
  courier.rotation.set(0, -0.08, 0);
}
function resize() {
  if (!renderer) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, softwareGL ? 1 : 2));
  renderer.setSize(innerWidth, innerHeight, false);
  applyCamera();
}

function feedbackText() {
  const current = mission();
  if (state.feedback === 'hint') return state.routeReady ? current.routeHint : current.hintText;
  if (state.feedback === 'correct') return current.correct;
  if (state.feedback === 'missing') return lang === 'zh' ? '先选择一条航线，调度台才能发射。' : 'Choose a route before launch.';
  if (state.feedback === 'routeReady') return current.routeStart;
  if (state.feedback === 'routeProgress') {
    const count = state.waypoints.length;
    const left = 6 - count;
    return lang === 'zh'
      ? '已报告 ' + count + '/6 个航点。' + (left ? '下一步再选 ' + left + ' 个，每一段都要保持横飞或竖飞。' : '下一步发射无人机。')
      : count + '/6 waypoints called. ' + (left ? 'Next, choose ' + left + ' more.' : 'Next, launch the drone.');
  }
  if (state.feedback === 'wrongTurn') return lang === 'zh'
    ? '这会斜穿楼群！下一点必须和上一点共享 x 或 y，只沿横街或纵街飞。'
    : 'That cuts diagonally through buildings! The next point must share x or y with the last point.';
  if (state.feedback === 'missingWaypoints') return lang === 'zh'
    ? '还差 ' + (6 - state.waypoints.length) + ' 个航点。连续报满 6 个数对再起飞。'
    : (6 - state.waypoints.length) + ' waypoint(s) left. Call all 6 ordered pairs before launch.';
  if (state.feedback === 'wrong') {
    const [actualX, actualY] = arrival([state.x, state.y], current.wind);
    return current.wrong(actualX, actualY);
  }
  if (state.feedback === 'ready') {
    if (state.missionIndex === 2) return lang === 'zh' ? '航线已选好。下一步发射前再核对一次实际距离。' : 'Route selected. Next, check the real distance before launch.';
    return lang === 'zh' ? '已输入 (' + state.x + ', ' + state.y + ')。下一步发射无人机。' : 'Command (' + state.x + ', ' + state.y + ') entered. Next, launch the drone.';
  }
  return current.start;
}

function renderRoutes() {
  const boxEl = $('#scaleOptions');
  boxEl.replaceChildren();
  const current = mission();
  if (state.missionIndex !== 2) { boxEl.hidden = true; return; }
  boxEl.hidden = state.routeReady;
  current.options.forEach(([code, detail], index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice-btn';
    button.dataset.route = String(index);
    button.setAttribute('aria-pressed', String(state.selectedRoute === index));
    const span = document.createElement('span');
    span.textContent = code + ' · ' + detail;
    button.append(span);
    if (state.selectedRoute === index) button.classList.add('is-selected');
    if (!state.solved && state.feedback === 'wrong' && state.selectedRoute === index) button.classList.add('is-wrong');
    if ((state.routeReady || state.solved) && index === 0) button.classList.add('is-right');
    button.disabled = state.solved || state.routeReady || demo.active;
    boxEl.append(button);
  });
}
function renderWaypoints() {
  const boxEl = $('#waypointOptions');
  boxEl.replaceChildren();
  if (state.missionIndex !== 2 || !state.routeReady) { boxEl.hidden = true; return; }
  boxEl.hidden = false;
  WAYPOINTS.forEach((pair, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice-btn waypoint';
    button.dataset.waypoint = String(index);
    button.textContent = formatPair(pair);
    button.setAttribute('aria-pressed', String(state.waypoints.includes(index)));
    if (state.waypoints.includes(index)) button.classList.add('is-selected');
    button.disabled = state.solved || demo.active || (state.waypoints.includes(index) && state.waypoints.at(-1) !== index);
    boxEl.append(button);
  });
}
function renderNav() {
  const nav = $('#missionNav');
  nav.replaceChildren();
  [0, 1, 2].forEach((index) => {
    const marker = document.createElement('span');
    const done = index < state.missionIndex || (index === state.missionIndex && state.solved);
    marker.textContent = done ? '✓' : String(index + 1);
    if (done) marker.className = 'is-done';
    else if (index === state.missionIndex) marker.className = 'is-current';
    nav.append(marker);
  });
  nav.setAttribute('aria-label', t('navLabel'));
}

function render() {
  const current = mission();
  $('#missionKicker').textContent = current.kicker;
  $('#missionTitle').textContent = current.title;
  if (state.missionIndex === 0 && state.solved) {
    $('#missionTitle').textContent = lang === 'zh' ? '把图书送到 (4, 7)' : 'Deliver the book to (4, 7)';
  }
  $('#missionPrompt').textContent = current.prompt;
  $('#lessonText').textContent = current.lesson;
  $('#xValue').textContent = String(state.x);
  $('#yValue').textContent = String(state.y);
  $('#coordinateControls').hidden = state.missionIndex === 2;
  const actual = arrival([state.x, state.y], current.wind);
  $('#commandReadout').textContent = state.missionIndex === 2 ? '—' : formatPair([state.x, state.y]);
  $('#windReadout').textContent = state.missionIndex === 2 ? '—' : formatPair(current.wind, true);
  if (state.missionIndex === 2) {
    $('#arrivalReadout').textContent = state.routeReady && state.selectedRoute === 0 ? '3 km' : '—';
  } else {
    $('#arrivalReadout').textContent = (state.flown || state.solved) ? formatPair(actual) : '—';
  }
  const status = $('#status');
  status.textContent = feedbackText();
  status.className = 'status' + (state.solved ? ' is-correct' : (state.feedback === 'wrong' || state.feedback === 'wrongTurn' || state.feedback === 'missing' ? ' is-wrong' : ''));
  $('#radar').dataset.result = state.solved ? 'correct' : 'idle';
  renderRoutes();
  renderWaypoints();
  renderNav();
  $('#dispatchBtn').hidden = state.solved;
  $('#nextBtn').hidden = !state.solved || demo.active;
  $('#nextBtn span').textContent = state.missionIndex === 2 ? t('finish') : t('next');
  $('#hintBtn').disabled = state.solved || demo.active;
  $('#resetBtn').disabled = state.solved || demo.active;
  $('#dispatchBtn').disabled = demo.active;
  document.querySelectorAll('[data-axis]').forEach((btn) => { btn.disabled = state.solved || demo.active; });
  $('#soundBtn').textContent = sound.muted ? '🔇' : '🔊';
  $('#soundBtn').setAttribute('aria-label', sound.muted ? t('soundOn') : t('soundOff'));
  $('#soundBtn').setAttribute('aria-pressed', String(sound.muted));
  $('#course').inert = state.completed;
  $('#topbar').inert = state.completed;
  $('#finale').hidden = !state.completed;
  document.body.classList.toggle('course-complete', state.completed);
  const starMapBack = document.querySelector('.kidslab-starmap-back');
  if (starMapBack) { starMapBack.hidden = state.completed; starMapBack.inert = state.completed; }
  if (state.completed) requestAnimationFrame(() => $('#playAgainBtn').focus());
  syncScene();
  applyCamera();
}

function adjust(axis, delta) {
  if (state.solved || demo.active || state.missionIndex === 2) return;
  state[axis] = Math.max(0, Math.min(9, state[axis] + delta));
  state.flown = false;
  state.feedback = 'ready';
  sound.select();
  saveState();
  render();
}
function chooseRoute(index) {
  if (state.solved || demo.active || state.missionIndex !== 2 || state.routeReady) return;
  state.selectedRoute = index;
  state.feedback = 'ready';
  sound.select();
  saveState();
  render();
}
function chooseWaypoint(index) {
  if (state.solved || demo.active || state.missionIndex !== 2 || !state.routeReady || state.waypoints.length >= 6) return;
  if (state.waypoints.includes(index)) {
    if (state.waypoints.at(-1) === index) {
      state.waypoints.pop();
      state.feedback = 'routeProgress';
      saveState();
      render();
    }
    return;
  }
  const previous = state.waypoints.length ? WAYPOINTS[state.waypoints.at(-1)] : [0, 0];
  const next = WAYPOINTS[index];
  if (previous[0] !== next[0] && previous[1] !== next[1]) {
    state.feedback = 'wrongTurn';
    sound.error();
    render();
    return;
  }
  state.waypoints.push(index);
  state.feedback = 'routeProgress';
  sound.select();
  saveState();
  render();
}
function dispatch() {
  if (state.solved || demo.active) return;
  const current = mission();
  if (state.missionIndex === 2) {
    if (state.selectedRoute === null) {
      state.feedback = 'missing';
      sound.error();
      render();
      return;
    }
    if (state.selectedRoute !== 0) {
      state.feedback = 'wrong';
      sound.error();
      render();
      return;
    }
    if (!state.routeReady) {
      state.routeReady = true;
      state.feedback = 'routeReady';
      saveState();
      sound.success();
      render();
      return;
    }
    if (state.waypoints.length < 6) {
      state.feedback = 'missingWaypoints';
      sound.error();
      render();
      return;
    }
  } else {
    const [actualX, actualY] = arrival([state.x, state.y], current.wind);
    state.flown = true;
    if (actualX !== current.target[0] || actualY !== current.target[1]) {
      state.feedback = 'wrong';
      sound.error();
      saveState();
      render();
      return;
    }
  }
  state.solved = true;
  state.feedback = 'correct';
  saveState();
  sound.success();
  window.cool?.stage?.('flight-' + (state.missionIndex + 1));
  render();
}
function nextMission() {
  if (!state.solved || demo.active) return;
  if (state.missionIndex === 2) {
    state.completed = true;
    saveState();
    window.cool?.complete?.();
    render();
    return;
  }
  state = { ...freshState(), missionIndex: state.missionIndex + 1 };
  saveState();
  render();
}
function resetMission() {
  if (demo.active || state.solved) return;
  const index = state.missionIndex;
  state = { ...freshState(), missionIndex: index };
  saveState();
  render();
}
function playAgain() {
  state = freshState();
  saveState();
  $('#finale').hidden = true;
  $('#course').inert = false;
  $('#topbar').inert = false;
  render();
}

function applyDemoStep(i) {
  demo.step = i;
  const step = I18N[lang].demo[i];
  $('#demoBadge').textContent = (i + 1) + ' / 5';
  $('#demoTitle').textContent = step.title;
  $('#demoWhat').textContent = step.what;
  $('#demoHow').textContent = step.how;
  $('#demoPrevBtn').disabled = i === 0;
  $('#demoNextBtn').innerHTML = i === 4 ? '<span>' + t('demoFinish') + '</span> ✓' : '<span>' + t('demoNext') + '</span> →';
  document.querySelectorAll('#demoProgress .demo-seg').forEach((seg, idx) => seg.classList.toggle('is-on', idx <= i));
}
function startDemo() {
  demo.active = true;
  demo.snapshot = JSON.parse(JSON.stringify(state));
  $('#demoCard').hidden = false;
  applyDemoStep(0);
  render();
}
function stopDemo() {
  demo.active = false;
  $('#demoCard').hidden = true;
  if (demo.snapshot) state = demo.snapshot;
  demo.snapshot = null;
  render();
}

document.querySelectorAll('[data-axis]').forEach((btn) => {
  btn.addEventListener('click', () => adjust(btn.dataset.axis, Number(btn.dataset.delta)));
});
$('#scaleOptions').addEventListener('click', (event) => {
  const button = event.target.closest('[data-route]');
  if (button) chooseRoute(Number(button.dataset.route));
});
$('#waypointOptions').addEventListener('click', (event) => {
  const button = event.target.closest('[data-waypoint]');
  if (button) chooseWaypoint(Number(button.dataset.waypoint));
});
$('#dispatchBtn').addEventListener('click', dispatch);
$('#nextBtn').addEventListener('click', nextMission);
$('#hintBtn').addEventListener('click', () => { if (!demo.active && !state.solved) { state.feedback = 'hint'; saveState(); render(); } });
$('#resetBtn').addEventListener('click', resetMission);
$('#playAgainBtn').addEventListener('click', playAgain);
$('#demoBtn').addEventListener('click', () => demo.active ? stopDemo() : startDemo());
$('#demoCloseBtn').addEventListener('click', stopDemo);
$('#demoPrevBtn').addEventListener('click', () => { if (demo.step > 0) applyDemoStep(demo.step - 1); });
$('#demoNextBtn').addEventListener('click', () => { if (demo.step >= 4) stopDemo(); else applyDemoStep(demo.step + 1); });
$('#soundBtn').addEventListener('click', () => {
  sound.muted = !sound.muted;
  try { localStorage.setItem(SOUND_KEY, String(sound.muted)); } catch {}
  render();
});
$('#langBtn').addEventListener('click', () => window.cool.preferences.toggleLang());
$('#themeBtn').addEventListener('click', () => window.cool.preferences.toggleTheme());

window.cool.bindI18n(I18N, {
  onChange({ t: translate, lang: nextLang, theme }) {
    t = translate;
    lang = nextLang;
    document.title = t('doc');
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    $('#langBtn').textContent = lang === 'zh' ? 'EN' : '中';
    $('#themeBtn').textContent = theme === 'light' ? '🌙' : '☀️';
    document.querySelectorAll('[data-t]').forEach((node) => { node.textContent = t(node.dataset.t); });
    document.querySelectorAll('[data-axis]').forEach((btn) => {
      const axis = btn.dataset.axis;
      const minus = Number(btn.dataset.delta) < 0;
      if (lang === 'zh') btn.setAttribute('aria-label', (axis === 'x' ? '横坐标 x ' : '纵坐标 y ') + (minus ? '减 1' : '加 1'));
      else btn.setAttribute('aria-label', (minus ? 'Decrease ' : 'Increase ') + axis + ' by 1');
    });
    if (demo.active) applyDemoStep(demo.step);
    render();
  },
});

resize();
render();
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  drone.position.y = gridPos(droneCell()[0], droneCell()[1], 0.34).y + Math.sin(now / 420) * 0.025;
  rotors.forEach((rotor) => { rotor.rotation.y = now / 80; });
  courier.userData.arms[1].rotation.z = -0.65 + Math.sin(now / 480) * 0.1;
  courier.position.y = Math.sin(now / 700) * 0.02;
  renderer.render(scene, camera);
  updateLabels();
}
window.addEventListener('resize', resize);
requestAnimationFrame(frame);

document.addEventListener('keydown', (event) => {
  if (!state.completed || event.key !== 'Tab') return;
  event.preventDefault();
  $('#playAgainBtn').focus();
});
