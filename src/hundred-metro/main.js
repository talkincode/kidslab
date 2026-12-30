import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { rowOf, colOf, minSteps, validMove, starsFor } from './model.mjs';

const I18N = {
  zh: {
    doc: '百数地铁 · KidsLab', back: '返回平台', title: '百数地铁', guidedDemo: '完整演示', controls: '站台', workbench: '站台',
    passenger: '乘客任务', mission: '路线', moves: '已走', best: '最短',
    tip0: '先坐竖着的 ±10 快车，再坐横着的 ±1 慢车。',
    now: '现在', destination: '终点', drive: '开哪班车？', undo: '退一站', hint: '提示', reset: '重新出发',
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
    doc: 'Hundred Metro · KidsLab', back: 'Back', title: 'Hundred Metro', guidedDemo: 'Guided demo', controls: 'Platform', workbench: 'Platform',
    passenger: 'Passenger mission', mission: 'Trip', moves: 'Moves', best: 'Best',
    tip0: 'Ride the vertical ±10 express, then the horizontal ±1 local.',
    now: 'Now', destination: 'Goal', drive: 'Which train?', undo: 'Back 1 stop', hint: 'Hint', reset: 'Restart',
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

function numberTexture(n, bg, fg) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 128, 128);
  g.fillStyle = fg; g.font = '800 62px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(n), 64, 70);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const stations = [];
let train, routeGroup, passenger;
const cell = 0.72;
function stationPos(n) {
  const r = rowOf(n), c = colOf(n);
  return new THREE.Vector3((c - 4.5) * cell, 0.18, (r - 4.5) * cell);
}

function buildWorld() {
  scene.background = new THREE.Color(theme === 'dark' ? 0x10182c : 0x8ec8ef);
  scene.fog = new THREE.Fog(theme === 'dark' ? 0x10182c : 0xb7ddf6, 22, 48);
  scene.add(new THREE.HemisphereLight(0xeaf4ff, 0x4d6a55, 0.9));
  const sun = new THREE.DirectionalLight(0xfff2d2, 1.1);
  sun.position.set(4, 12, 6);
  scene.add(sun);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(36, 40), new THREE.MeshStandardMaterial({ color: 0x6faf62, roughness: 0.9 }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.16, 9.2), new THREE.MeshStandardMaterial({ color: 0xd9c7a2, roughness: 0.7 }));
  plaza.position.y = 0.02;
  scene.add(plaza);

  for (let i = 0; i < 8; i++) {
    const b = new THREE.Group();
    const h = 1.4 + (i % 3) * 0.6;
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, h, 1.0), new THREE.MeshStandardMaterial({ color: [0xf2d2a2, 0xd7e6f5, 0xf6c1b0, 0xc9d7c2][i % 4], roughness: 0.55 }));
    body.position.y = h / 2;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 1.1), new THREE.MeshStandardMaterial({ color: 0xc45c48 }));
    roof.position.y = h + 0.06;
    b.add(body, roof);
    const x = -7.2 + i * 2.0;
    b.position.set(x, 0, -7.4 - (i % 2) * 0.4);
    scene.add(b);
  }
  [[-6.2, 5.6], [6.1, 5.4], [-5.4, 6.6], [5.2, 6.5], [0, 6.8]].forEach(([x, z], i) => {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.7, 6), new THREE.MeshStandardMaterial({ color: 0x7a4b2a }));
    trunk.position.y = 0.35;
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 8), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x2f8a42 : 0x246b34 }));
    crown.position.y = 0.95;
    tree.add(trunk, crown);
    tree.position.set(x, 0, z);
    scene.add(tree);
  });

  for (let n = 1; n <= 100; n++) {
    const tile = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.62), new THREE.MeshStandardMaterial({ map: numberTexture(n, '#fff8ea', '#243044'), roughness: 0.45 }));
    tile.position.copy(stationPos(n));
    tile.userData.n = n;
    stations.push(tile);
    scene.add(tile);
  }
  train = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.7), new THREE.MeshStandardMaterial({ color: 0x2f6fe0, metalness: 0.35, roughness: 0.3 }));
  body.position.y = 0.28;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.22, 0.28), new THREE.MeshStandardMaterial({ color: 0xd7f1ff, metalness: 0.2, roughness: 0.2 }));
  cabin.position.set(0, 0.48, 0.16);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshStandardMaterial({ color: 0xfff1a8, emissive: 0xffd15a, emissiveIntensity: 0.8 }));
  lamp.position.set(0, 0.3, 0.38);
  train.add(body, cabin, lamp);
  scene.add(train);
  passenger = new THREE.Group();
  const pb = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.18, 4, 8), new THREE.MeshStandardMaterial({ color: 0xf0a04b }));
  pb.position.y = 0.28;
  const ph = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffe0bd }));
  ph.position.y = 0.56;
  passenger.add(pb, ph);
  scene.add(passenger);
  routeGroup = new THREE.Group();
  scene.add(routeGroup);
}

function paintStations() {
  const item = mission();
  const here = current();
  stations.forEach((tile) => {
    const n = tile.userData.n;
    let bg = '#fff8ea', fg = '#243044';
    if (state.path.includes(n)) { bg = '#ffe08a'; fg = '#5a3b00'; }
    if (n === item.start) { bg = '#7ddea0'; fg = '#114422'; }
    if (n === item.target) { bg = '#ff7b8a'; fg = '#ffffff'; }
    if (n === here) { bg = '#3d7bd6'; fg = '#ffffff'; }
    tile.material.map = numberTexture(n, bg, fg);
    tile.material.needsUpdate = true;
    tile.position.y = n === here ? 0.26 : 0.18;
  });
  const p = stationPos(here);
  train.position.set(p.x, 0.22, p.z);
  const g = stationPos(item.target);
  passenger.position.set(g.x + 0.28, 0.2, g.z + 0.28);
  while (routeGroup.children.length) routeGroup.remove(routeGroup.children[0]);
  for (let i = 1; i < state.path.length; i++) {
    const a = stationPos(state.path[i - 1]);
    const b = stationPos(state.path[i]);
    const len = a.distanceTo(b);
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, len), new THREE.MeshStandardMaterial({ color: Math.abs(state.deltas[i - 1]) === 10 ? 0x2bb3a8 : 0xff7a59, emissive: 0x331100, emissiveIntensity: 0.2 }));
    seg.position.copy(a).lerp(b, 0.5);
    seg.position.y = 0.3;
    seg.lookAt(b.x, 0.3, b.z);
    routeGroup.add(seg);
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
    hero: { pos: [-0.2, 10.6, 11.2], look: [1.15, 0, 0] },
    train: { pos: [here.x + 0.4, 5.2, here.z + 4.6], look: [here.x, 0.2, here.z] },
    goal: { pos: [goal.x + 0.4, 5.2, goal.z + 4.6], look: [goal.x, 0.2, goal.z] },
    top: { pos: [0.3, 15, 0.3], look: [0.3, 0, 0] },
  };
  const p = presets[cam.name] || presets.hero;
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
}
function startMission(level = state.level) {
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
  render();
  setTimeout(() => { $('#win').hidden = false; }, 380);
}
function snapshot() {
  return { level: state.level, path: [...state.path], deltas: [...state.deltas], complete: state.complete, tip: $('#tip').textContent, win: $('#win').hidden };
}
function restore(s) {
  state.level = s.level; state.path = [...s.path]; state.deltas = [...s.deltas]; state.complete = s.complete;
  $('#tip').textContent = s.tip; $('#win').hidden = s.win;
  render();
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
function startDemo() { demo.snap = snapshot(); demo.active = true; $('#sidePanel').classList.remove('is-open');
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
  if (train) train.position.y = 0.22 + Math.sin(performance.now() / 400) * 0.03;
  controls?.update();
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
