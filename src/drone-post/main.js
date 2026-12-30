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
        kicker: '夜航急件 · 坐标城', title: '把图书送到 (4, 7)',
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
      { title: '第 2 步：送到图书馆', what: '第一封急件要送到 (4, 7)。向东让 x 增大，向北让 y 增大。', how: '用加减按钮调好 x 和 y，再点「发射无人机」。停错了可以重置。' },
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
        kicker: 'NIGHT PARCEL · COORDINATE CITY', title: 'Deliver the book to (4, 7)',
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
      { title: 'Step 2: Reach the library', what: 'The first parcel goes to (4, 7). East increases x and north increases y.', how: 'Set x and y with the buttons, then launch. Reset if the drone stops in the wrong place.' },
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
scene.background = new THREE.Color(0x0c1630);
scene.fog = new THREE.Fog(0x0c1630, 60, 120);
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 90);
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

scene.add(new THREE.HemisphereLight(0xb9d4ff, 0x1a2438, 1.05));
const key = new THREE.DirectionalLight(0xdde8ff, 1.15);
key.position.set(-4, 9, 6);
scene.add(key);
const neon = new THREE.PointLight(0x5ce1ff, 1.3, 16);
neon.position.set(2, 3.2, 2);
scene.add(neon);
const warm = new THREE.PointLight(0xffc978, 1.0, 12);
warm.position.set(-2, 2.4, 3);
scene.add(warm);

const CELL = 0.62;
const origin = new THREE.Vector3(-2.7, 0, 2.5);
function gridPos(x, y, h = 0) {
  return new THREE.Vector3(origin.x + x * CELL, h, origin.z - y * CELL);
}

box(city, 40, 0.3, 40, 0x15233d, 0, -0.18, 0, { roughness: 0.9 });
box(city, 8.2, 0.08, 8.2, 0x1d3354, origin.x + 4.5 * CELL, 0.02, origin.z - 4.5 * CELL, { roughness: 0.7 });

for (let i = 0; i <= 9; i++) {
  const a = gridPos(i, 0, 0.08);
  const b = gridPos(i, 9, 0.08);
  const line = box(city, 0.035, 0.02, Math.abs(b.z - a.z), 0xb7e3ff, a.x, 0.08, (a.z + b.z) / 2, { emissive: 0x3d7eae, emissiveIntensity: 0.35 });
  const c = gridPos(0, i, 0.08);
  const d = gridPos(9, i, 0.08);
  box(city, Math.abs(d.x - c.x), 0.02, 0.035, 0xb7e3ff, (c.x + d.x) / 2, 0.08, c.z, { emissive: 0x3d7eae, emissiveIntensity: 0.35 });
}

function building(x, z, w, h, d, color) {
  box(city, w, h, d, color, x, h / 2, z, { roughness: 0.62 });
  for (let row = 0; row < Math.max(1, Math.floor(h / 0.55)); row++) {
    box(city, 0.16, 0.16, 0.04, 0xffe2a0, x - w * 0.22, 0.35 + row * 0.48, z + d / 2 + 0.02, { emissive: 0xffc56a, emissiveIntensity: 0.55 });
    box(city, 0.16, 0.16, 0.04, 0x9fe7ff, x + w * 0.22, 0.35 + row * 0.48, z + d / 2 + 0.02, { emissive: 0x6ad4ff, emissiveIntensity: 0.4 });
  }
}
building(-5.4, -3.6, 1.3, 2.6, 1.2, 0x243656);
building(-4.0, -4.4, 1.1, 3.4, 1.1, 0x2c4068);
building(4.8, -4.2, 1.4, 3.0, 1.2, 0x223454);
building(6.2, -3.2, 1.1, 2.2, 1.0, 0x31486e);
building(-5.6, 3.4, 1.2, 1.6, 1.1, 0x2a3d5e);
building(6.0, 3.6, 1.3, 1.8, 1.1, 0x263a5c);

for (let i = 0; i < 40; i++) {
  const star = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.8 }));
  star.position.set(-8 + (i * 1.7) % 16, 4.2 + (i % 5) * 0.45, -7.5 - (i % 3) * 0.3);
  city.add(star);
}

function landmark(color) {
  const g = new THREE.Group();
  box(g, 0.7, 0.55, 0.7, color, 0, 0.32, 0, { roughness: 0.45 });
  box(g, 0.82, 0.1, 0.82, 0xf2d38a, 0, 0.64, 0);
  city.add(g);
  return g;
}
const post = landmark(0xd97845);
post.position.copy(gridPos(1, 5));
const library = landmark(0x4f8f6a);
library.position.copy(gridPos(4, 7));
const school = landmark(0x6a6ad0);
school.position.copy(gridPos(6, 3));

function person() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.38, 4, 8), mat(0x2f6f8f));
  body.position.y = 0.55;
  g.add(body);
  const vest = box(g, 0.36, 0.32, 0.12, 0xf0b429, 0, 0.58, 0.16);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), mat(0xf0c7a0));
  head.position.y = 1.08;
  g.add(head);
  [-0.07, 0.07].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), mat(0x1b1420));
    eye.position.set(ex, 1.11, 0.19);
    g.add(eye);
  });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 10, Math.PI), mat(0x6a3040));
  smile.rotation.x = Math.PI;
  smile.position.set(0, 0.99, 0.19);
  g.add(smile);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), mat(0x1d4e89));
  cap.scale.set(1.05, 0.48, 1);
  cap.position.y = 1.24;
  g.add(cap);
  const brim = box(g, 0.28, 0.04, 0.16, 0x163a66, 0, 1.18, 0.16);
  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.26, 3, 6), mat(0x2f6f8f));
  armL.position.set(-0.28, 0.62, 0);
  armL.rotation.z = 0.4;
  g.add(armL);
  const armR = armL.clone();
  armR.position.x = 0.28;
  armR.rotation.z = -0.4;
  g.add(armR);
  g.userData.arms = [armL, armR];
  const bag = box(g, 0.22, 0.26, 0.12, 0xc46a32, 0.32, 0.48, -0.05);
  city.add(g);
  return g;
}
const courier = person();
courier.position.copy(gridPos(0, 1, 0));
courier.position.x -= 1.15;
courier.position.z += 0.7;
courier.scale.setScalar(1.35);

const drone = new THREE.Group();
const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), mat(0xe8eef8, { metalness: 0.35, roughness: 0.3 }));
body.scale.set(1.2, 0.7, 1);
drone.add(body);
const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mat(0x1b2a44));
eye.position.set(0, 0.02, 0.2);
drone.add(eye);
const rotors = [];
[[-0.32, -0.22], [0.32, -0.22], [-0.32, 0.22], [0.32, 0.22]].forEach(([x, z]) => {
  const arm = box(drone, 0.28, 0.03, 0.04, 0x8aa0b8, x / 2, 0.04, z / 2, { metalness: 0.4 });
  const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 12), mat(0x9ad7ff, { transparent: true, opacity: 0.7, emissive: 0x4aa8d8, emissiveIntensity: 0.3 }));
  rotor.position.set(x, 0.1, z);
  drone.add(rotor);
  rotors.push(rotor);
});
const parcel = box(drone, 0.16, 0.12, 0.16, 0xd98945, 0, -0.2, 0);
city.add(drone);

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
  lx.getPos = () => gridPos(i, 0, 0.15).add(new THREE.Vector3(0, 0, innerHeight < 740 ? 0.08 : 0.22));
  lx.node.textContent = String(i);
  axisLabels.push(lx);
  const ly = addLabel('tick');
  ly.getPos = () => gridPos(0, i, 0.15).add(new THREE.Vector3(i === 0 ? -0.72 : -0.42, 0, i === 0 ? -0.12 : 0));
  ly.node.textContent = String(i);
  axisLabels.push(ly);
}
const postLabel = addLabel();
postLabel.getPos = () => gridPos(1, 5, 1.05).add(new THREE.Vector3(1.35, 0.2, -0.15));
const placeLabel = addLabel('lead');
placeLabel.getPos = () => {
  const target = mission().target;
  return gridPos(target[0], target[1], 1.15);
};
const droneLabel = addLabel();
droneLabel.getPos = () => { const o = innerWidth <= 960 ? new THREE.Vector3(1.85, 0.75, 0.05) : new THREE.Vector3(-0.15, 0.2, 1.25); return drone.position.clone().add(o); };
const courierLabel = addLabel();
courierLabel.getPos = () => courier.position.clone().add(innerWidth <= 960 ? new THREE.Vector3(0.05, 2.15, 0.1) : new THREE.Vector3(-0.85, 1.7, 0.3));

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
  const p = gridPos(cell[0], cell[1], 0.85);
  drone.scale.setScalar(1.45);
  drone.position.copy(p);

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
  const panel = $('#sidePanel').getBoundingClientRect();
  const portrait = innerWidth <= 960;
  const panelLeft = portrait ? innerWidth : panel.left;
  const panelTop = portrait ? panel.top : innerHeight;
  const statusBottom = $('#status').getBoundingClientRect().bottom;
  const placed = [];
  labels.forEach((label) => {
    if (!label.visible) { label.node.style.visibility = 'hidden'; return; }
    const p = label.getPos().clone().project(camera);
    let x = (p.x * 0.5 + 0.5) * innerWidth;
    let y = (-p.y * 0.5 + 0.5) * innerHeight;
    const w = label.node.offsetWidth || 28;
    const h = label.node.offsetHeight || 20;
    for (const other of placed) {
      if (label.node.classList.contains("tick") && other.tick) continue;
      if (Math.abs(other.x - x) < (other.w + w) / 2 + 4 && Math.abs(other.y - y) < (other.h + h) / 2 + 3) {
        const up = other.y - (other.h + h) / 2 - 4;
        const down = other.y + (other.h + h) / 2 + 4;
        y = up - h / 2 < statusBottom + 4 ? down : up;
      }
    }

    label.node.style.left = x + 'px';
    label.node.style.top = y + 'px';
    const hidden = p.z > 1 || x - w / 2 < 4 || x + w / 2 > panelLeft - 6 || y - h / 2 < statusBottom + 2 || y + h / 2 > panelTop - 4;
    label.node.style.visibility = hidden ? 'hidden' : 'visible';
    if (!hidden) placed.push({ x, y, w, h, tick: label.node.classList.contains("tick") });
  });
}

function applyCamera() {
  const portrait = innerWidth <= 960;
  const usable = (innerWidth > 960 ? $('#sidePanel').getBoundingClientRect().left : innerWidth) / innerWidth;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  const span = portrait ? (innerHeight < 740 ? 6.6 : 5.7) : 7.6;
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const byWidth = span / (tanV * camera.aspect * usable);
  const byHeight = (portrait ? (innerHeight < 740 ? 6.4 : 5.5) : 5.8) / tanV;
  const dist = Math.max(byWidth, byHeight);
  camera.position.set(0.2, dist * 0.82, dist * 0.55);
  const look = new THREE.Vector3(0.1, 0.2, 0.1);
  look.x += (0.5 - usable / 2) * 2 * dist * tanV * camera.aspect;
  if (portrait) {
    const panelTop = $('#sidePanel').getBoundingClientRect().top;
    const statusBottom = $('#status').getBoundingClientRect().bottom;
    const bandMid = (statusBottom + panelTop) / 2;
    look.y -= (0.5 - bandMid / innerHeight) * 2 * dist * tanV;
    look.y += innerHeight < 740 ? 0.42 : 0.28;
  }
  camera.lookAt(look);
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
  drone.position.y = gridPos(droneCell()[0], droneCell()[1], 0.85).y + Math.sin(now / 420) * 0.06;
  rotors.forEach((rotor) => { rotor.rotation.y = now / 80; });
  courier.userData.arms[1].rotation.z = -0.4 + Math.sin(now / 480) * 0.2;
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
