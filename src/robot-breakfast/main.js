import * as THREE from 'three';
import { LEVELS, compact, execute } from './model.mjs';

const I18N = {
  zh: {
    doc: '机器人早餐 · KidsLab', back: '返回平台', title: '机器人早餐',
    guidedDemo: '完整演示', demoWhatTag: '这是什么', demoHowTag: '怎么玩',
    demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始玩',
    run: '运行程序', clear: '重排', next: '下一关', playAgain: '再做一次早餐',
    pool: '指令卡', program: '程序轨道', stepNow: '当前步', stepTotal: '已排', orderNow: '订单',
    soundOff: '关闭声音', soundOn: '打开声音',
    robot: '早餐机器人', kid: '小主人',
    finalKicker: '早餐厨房全部完成', finalTitle: '机器人把早餐端上桌了！',
    finalText: '你按顺序排好指令，机器人一步一步照做。顺序对了，早餐才完整。',
    cards: { bread: '拿面包', toast: '放进烤箱', butter: '涂黄油', unlockJam: '打开瓶盖', jam: '涂果酱', cup: '拿杯子', milk: '倒牛奶', bowl: '拿碗', cereal: '倒麦片', serve: '端上桌', plate: '摆盘子' },
    titles: ['烤面包', '果酱吐司', '一杯牛奶', '一碗麦片', '吐司加牛奶', '果酱吐司，格子更少', '黄油果酱吐司', '自由厨房'],
    prompts: [
      '排出机器人做烤面包的步骤，再点「运行程序」。',
      '果酱有瓶盖。排出能做出果酱吐司的步骤。',
      '牛奶要倒进杯子。排出步骤后运行。',
      '麦片要有碗。排出步骤后运行。',
      '这一单要吐司和牛奶。注意格子比卡片少，想想哪些步骤是必须的。',
      '格子有限。排出能做出果酱吐司的步骤。',
      '黄油和果酱都要出现，而且要在合适的时候。',
      '自由厨房：做出一份能吃的早餐并端上桌。',
    ],
    ready: '厨房准备好了。下一步从指令卡里选一张，放进程序轨道。',
    picked: (name) => '已拿起「' + name + '」。下一步点一个空槽放进去。',
    placed: (name, n) => '「' + name + '」放进程序了，现在排了 ' + n + ' 张。下一步继续放卡，或点「运行程序」。',
    removed: (n) => '拿掉了一张，现在排了 ' + n + ' 张。下一步可以重新放卡。',
    cleared: '程序轨道清空了。下一步重新选指令卡。',
    emptyRun: '程序轨道还是空的。下一步先放指令卡，再运行。',
    running: (k, n, name) => '正在执行第 ' + k + ' / ' + n + ' 步：「' + name + '」。机器人正在做这一步。',
    stepOk: (k, n, name) => '第 ' + k + ' / ' + n + ' 步「' + name + '」做完了。下一步看机器人执行下一张。',
    win: (n) => '程序执行完了，早餐上桌。一共执行了 ' + n + ' 步。下一步进入下一关。',
    winLast: (n) => '程序执行完了，早餐上桌。一共执行了 ' + n + ' 步。全部关卡完成。',
    fail: (k, why) => '机器人停在第 ' + k + ' 步。' + why + ' 下一步点「重排」，调整顺序后再运行。',
    disasterBurn: '黄油在进烤箱前就涂上了，面包糊了。',
    disasterJam: '瓶盖还没打开，果酱挤不出来。',
    disasterMilk: '还没有杯子或碗，牛奶倒到了地上。',
    disasterCereal: '还没有碗，麦片撒了一桌。',
    disasterServe: '程序结束了，早餐还没有端上桌。',
    disasterOrder: '这一步和这份订单对不上。',
    disasterMissing: '少了做这份早餐需要的步骤。',
    locked: '这一关还没打开。下一步先完成前面的关卡。',
    switched: (name) => '现在是「' + name + '」。下一步选指令卡，放进程序轨道。',
    demo: [
      { title: '第 1 步：走进早餐厨房', what: '这里是机器人早餐厨房。早餐机器人会按程序轨道里的指令，一张一张地做。', how: '看中间的机器人和料理台，再看右侧的指令卡和程序轨道。' },
      { title: '第 2 步：指令卡和程序轨道', what: '指令卡是机器人能做的动作。程序轨道是它要执行的顺序。', how: '先点一张指令卡，再点一个空槽。点已放入的槽，可以拿掉那张卡。' },
      { title: '第 3 步：一步一步执行', what: '点「运行程序」后，机器人从第 1 张开始执行。当前这一步会高亮，计数器显示第几步。', how: '看高亮的指令、机器人的动作和计数器，三者应对上同一步。' },
      { title: '第 4 步：顺序错了会停住', what: '机器人不会自己改顺序。某一步做不下去时，它停在那一步，状态条说明原因。', how: '停住后点「重排」，改顺序再运行。不要指望机器人跳过错误的一步。' },
      { title: '第 5 步：开始排程序', what: '每一关有一份订单。你要自己排出顺序，运行后看机器人是否把早餐做好。', how: '点「开始玩」，从第 1 关开始。做对后状态条会请你进入下一关。' },
    ],
  },
  en: {
    doc: 'Robot Breakfast · KidsLab', back: 'Back to platform', title: 'Robot Breakfast',
    guidedDemo: 'Full demo', demoWhatTag: 'What is this', demoHowTag: 'How to play',
    demoPrev: 'Previous', demoNext: 'Next', demoFinish: 'Start playing',
    run: 'Run program', clear: 'Reset', next: 'Next level', playAgain: 'Cook again',
    pool: 'Command cards', program: 'Program track', stepNow: 'Current', stepTotal: 'Placed', orderNow: 'Order',
    soundOff: 'Turn sound off', soundOn: 'Turn sound on',
    robot: 'Breakfast robot', kid: 'Little host',
    finalKicker: 'Breakfast kitchen complete', finalTitle: 'The robot served breakfast!',
    finalText: 'You lined up the commands in order. The robot followed them one by one.',
    cards: { bread: 'Take bread', toast: 'Toast it', butter: 'Spread butter', unlockJam: 'Open the lid', jam: 'Spread jam', cup: 'Take a cup', milk: 'Pour milk', bowl: 'Take a bowl', cereal: 'Pour cereal', serve: 'Serve it', plate: 'Set a plate' },
    titles: ['Toast', 'Jam toast', 'A cup of milk', 'A bowl of cereal', 'Toast and milk', 'Jam toast, fewer slots', 'Butter and jam toast', 'Free kitchen'],
    prompts: [
      'Arrange the steps for toast, then tap Run program.',
      'The jam has a lid. Arrange the steps for jam toast.',
      'Milk goes into a cup. Arrange the steps, then run.',
      'Cereal needs a bowl. Arrange the steps, then run.',
      'This order wants toast and milk. There are fewer slots than cards.',
      'Slots are limited. Arrange the steps for jam toast.',
      'Both butter and jam should appear, at the right time.',
      'Free kitchen: make an edible breakfast and serve it.',
    ],
    ready: 'The kitchen is ready. Next, pick a command card and put it on the program track.',
    picked: (name) => 'Holding “' + name + '”. Next, tap an empty slot.',
    placed: (name, n) => '“' + name + '” is on the track. ' + n + ' cards placed. Next, add more, or tap Run program.',
    removed: (n) => 'Removed a card. ' + n + ' cards left. Next, place cards again.',
    cleared: 'The track is empty. Next, pick command cards again.',
    emptyRun: 'The track is empty. Next, place command cards, then run.',
    running: (k, n, name) => 'Running step ' + k + ' / ' + n + ': “' + name + '”. The robot is doing this step.',
    stepOk: (k, n, name) => 'Step ' + k + ' / ' + n + ' “' + name + '” is done. Next, watch the following card.',
    win: (n) => 'The program finished and breakfast is served. ' + n + ' steps ran. Next, go to the next level.',
    winLast: (n) => 'The program finished and breakfast is served. ' + n + ' steps ran. All levels are done.',
    fail: (k, why) => 'The robot stopped at step ' + k + '. ' + why + ' Next, tap Reset, fix the order, and run again.',
    disasterBurn: 'Butter went on before the oven, and the bread burned.',
    disasterJam: 'The lid is still closed, so the jam cannot come out.',
    disasterMilk: 'There is no cup or bowl, so the milk spilled.',
    disasterCereal: 'There is no bowl, so the cereal scattered.',
    disasterServe: 'The program ended, but breakfast was not served.',
    disasterOrder: 'This step does not match this order.',
    disasterMissing: 'A step this breakfast needs is missing.',
    locked: 'This level is still locked. Next, finish the earlier levels.',
    switched: (name) => 'Now on “' + name + '”. Next, pick a command card.',
    demo: [
      { title: 'Step 1: Enter the kitchen', what: 'This is the robot breakfast kitchen. The robot follows the program track one card at a time.', how: 'Look at the robot and counter, then at the cards and track on the right.' },
      { title: 'Step 2: Cards and the track', what: 'Command cards are actions. The track is the order the robot will follow.', how: 'Tap a card, then an empty slot. Tap a filled slot to remove that card.' },
      { title: 'Step 3: One step at a time', what: 'After Run program, the robot starts at card 1. The current step is highlighted, and the counter shows which step.', how: 'The highlighted card, the robot action, and the counter should match.' },
      { title: 'Step 4: A wrong order stops', what: 'The robot does not fix the order. If a step cannot continue, it stops there.', how: 'After a stop, tap Reset, change the order, and run again.' },
      { title: 'Step 5: Start arranging', what: 'Each level has an order. You arrange the steps and watch whether breakfast is made.', how: 'Tap Start playing and begin at level 1.' },
    ],
  },
};

const STORAGE_KEY = 'kidslab.robot-breakfast';
const SOUND_KEY = 'kidslab.sound.muted';
const $ = (s) => document.querySelector(s);
let lang = 'zh';
let t = (key) => I18N[lang][key] ?? key;

function freshState() {
  return { level: 0, unlocked: 0, completed: [], program: Array(LEVELS[0].slots).fill(null), selected: null, running: false, current: -1, feedback: 'ready', feedbackArgs: [], solved: false };
}
function loadState() {
  const state = freshState();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    state.unlocked = Math.min(LEVELS.length - 1, Math.max(0, Number(saved.unlocked) || 0));
    state.level = Math.min(state.unlocked, Math.max(0, Number(saved.level) || 0));
    state.completed = Array.isArray(saved.completed) ? saved.completed.filter((n) => n >= 0 && n < LEVELS.length) : [];
    const slots = LEVELS[state.level].slots;
    if (Array.isArray(saved.program)) state.program = Array.from({ length: slots }, (_, i) => saved.program[i] || null);
    else state.program = Array(slots).fill(null);
    state.solved = state.completed.includes(state.level);
    if (typeof saved.feedback === 'string') state.feedback = saved.feedback;
  } catch {}
  return state;
}
let state = loadState();
let demo = { active: false, step: 0, snapshot: null };
function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ level: state.level, unlocked: state.unlocked, completed: state.completed, program: state.program, feedback: state.feedback })); } catch {}
}
function done(i) { return state.completed.includes(i); }

const sound = {
  muted: false, ctx: null,
  tone(freq, dur, type = 'triangle', delay = 0) {
    if (this.muted) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx ||= new AC();
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.035, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now); osc.stop(now + dur + 0.02);
  },
  select() { this.tone(520, 0.08); },
  error() { this.tone(170, 0.16, 'sawtooth'); },
  success() { this.tone(640, 0.12); this.tone(860, 0.16, 'triangle', 0.1); },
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
const canvas = $('#kitchenScene');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); }
catch { $('#nogl').hidden = false; }
const softwareGL = renderer ? detectSoftware() : false;
if (renderer) {
  renderer.shadowMap.enabled = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
}
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf3e2c8);
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);

const world = new THREE.Group();
scene.add(world);
function mat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...extra });
}
function box(parent, w, h, d, color, x, y, z, extra) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
function cylinder(parent, rt, rb, h, color, x, y, z, segments = 16, extra = {}) {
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

scene.add(new THREE.HemisphereLight(0xfff4e0, 0x8a6240, 1.15));
const key = new THREE.DirectionalLight(0xfff1d6, 1.25);
key.position.set(-3, 8, 6);
scene.add(key);
const fill = new THREE.DirectionalLight(0xffd2a8, 0.4);
fill.position.set(4, 3, 3);
scene.add(fill);

const floor = new THREE.Mesh(new THREE.PlaneGeometry(28, 22), mat(0xd7a56a, { roughness: 0.85 }));
floor.rotation.x = -Math.PI / 2;
world.add(floor);
box(world, 22, 7, 0.3, 0xf6e7cf, 0, 3.4, -6.2);
box(world, 3.2, 2.2, 0.12, 0x8ec6e6, -4.6, 3.6, -6.0);
box(world, 2.8, 0.12, 0.08, 0xffffff, -4.6, 3.6, -5.92);
box(world, 0.12, 2.0, 0.08, 0xffffff, -4.6, 3.6, -5.92);
// shelves
box(world, 3.4, 0.12, 0.5, 0x8d5a34, 3.6, 3.3, -5.7);
box(world, 3.4, 0.12, 0.5, 0x8d5a34, 3.6, 2.3, -5.7);
cylinder(world, 0.22, 0.22, 0.42, 0xe7b15a, 2.7, 3.58, -5.6);
cylinder(world, 0.2, 0.2, 0.36, 0xd4544a, 3.5, 3.55, -5.6);
cylinder(world, 0.18, 0.2, 0.4, 0xf2efe6, 4.3, 3.56, -5.6);
sphere(world, 0.2, 0xf0c14a, 2.8, 2.58, -5.55);
sphere(world, 0.18, 0xe36b4a, 3.6, 2.55, -5.55);
box(world, 0.46, 0.32, 0.28, 0xf4d7a2, 4.4, 2.52, -5.55);
// counter
box(world, 5.6, 1.05, 1.8, 0xc9844a, -0.2, 0.52, 0.2);
box(world, 5.8, 0.12, 2.0, 0xf3efe6, -0.2, 1.1, 0.2);
// oven
box(world, 1.3, 1.15, 1.1, 0x5d6b78, 2.3, 1.7, -0.15);
box(world, 0.9, 0.62, 0.08, 0x2b333c, 2.3, 1.72, 0.42);
const ovenGlow = box(world, 0.7, 0.42, 0.04, 0xff8a3d, 2.3, 1.7, 0.47, { emissive: 0xff6a22, emissiveIntensity: 0.15 });
cylinder(world, 0.06, 0.06, 0.08, 0xd9dde2, 1.9, 2.15, 0.42);
// foreground
cylinder(world, 0.28, 0.34, 0.42, 0xc46a3a, -3.5, 0.21, 3.1);
sphere(world, 0.32, 0x3f8f55, -3.5, 0.62, 3.1);
cylinder(world, 0.22, 0.26, 0.42, 0xf4efe6, 3.25, 0.21, 3.0);
sphere(world, 0.18, 0xf7f2e8, 3.25, 0.48, 3.0);
cylinder(world, 0.16, 0.18, 0.36, 0xf7fbff, 3.7, 0.18, 2.75);

function buildRobot() {
  const g = new THREE.Group();
  const metal = { metalness: 0.72, roughness: 0.28 };
  const dark = { metalness: 0.55, roughness: 0.35 };
  box(g, 0.62, 0.7, 0.42, 0xb7c3d1, 0, 0.95, 0, metal);
  box(g, 0.5, 0.16, 0.44, 0x8ea0b3, 0, 0.58, 0, dark);
  sphere(g, 0.055, 0x3dffa8, -0.12, 1.05, 0.22, { emissive: 0x2dff9a, emissiveIntensity: 0.9 });
  sphere(g, 0.055, 0xffd15a, 0, 1.05, 0.22, { emissive: 0xffc23a, emissiveIntensity: 0.8 });
  sphere(g, 0.055, 0xff6b6b, 0.12, 1.05, 0.22, { emissive: 0xff4d4d, emissiveIntensity: 0.7 });
  box(g, 0.28, 0.12, 0.28, 0x8ea0b3, 0, 1.36, 0, dark);
  box(g, 0.7, 0.52, 0.5, 0xc5d0dc, 0, 1.7, 0, metal);
  box(g, 0.52, 0.28, 0.04, 0x163044, 0, 1.7, 0.26, { metalness: 0.3, roughness: 0.2 });
  const eyeL = box(g, 0.14, 0.1, 0.03, 0x5cf0ff, -0.13, 1.72, 0.29, { emissive: 0x3ad7ff, emissiveIntensity: 1.1 });
  const eyeR = box(g, 0.14, 0.1, 0.03, 0x5cf0ff, 0.13, 1.72, 0.29, { emissive: 0x3ad7ff, emissiveIntensity: 1.1 });
  box(g, 0.22, 0.035, 0.02, 0x7dffe0, 0, 1.58, 0.28, { emissive: 0x49e0c0, emissiveIntensity: 0.6 });
  cylinder(g, 0.025, 0.025, 0.28, 0x9aabbd, 0, 2.08, 0, 10, metal);
  sphere(g, 0.06, 0xff5d6c, 0, 2.24, 0, { emissive: 0xff3b4e, emissiveIntensity: 0.8 });
  cylinder(g, 0.34, 0.36, 0.08, 0xf7f4ee, 0, 1.98, 0);
  cylinder(g, 0.2, 0.24, 0.2, 0xf7f4ee, 0, 2.1, 0);
  function arm(side) {
    const a = new THREE.Group();
    a.position.set(side * 0.42, 1.18, 0);
    sphere(a, 0.09, 0x8ea0b3, 0, 0, 0, dark);
    cylinder(a, 0.06, 0.07, 0.28, 0xb7c3d1, 0, -0.18, 0, 12, metal);
    sphere(a, 0.075, 0x6f8296, 0, -0.34, 0, dark);
    cylinder(a, 0.055, 0.06, 0.26, 0xb7c3d1, 0, -0.5, 0, 12, metal);
    box(a, 0.12, 0.1, 0.1, 0x8ea0b3, 0, -0.66, 0.02, dark);
    g.add(a);
    return a;
  }
  const armL = arm(-1);
  const armR = arm(1);
  cylinder(g, 0.08, 0.09, 0.36, 0x8ea0b3, -0.16, 0.28, 0, 12, dark);
  cylinder(g, 0.08, 0.09, 0.36, 0x8ea0b3, 0.16, 0.28, 0, 12, dark);
  box(g, 0.2, 0.08, 0.28, 0x6f8296, -0.16, 0.06, 0.04, dark);
  box(g, 0.2, 0.08, 0.28, 0x6f8296, 0.16, 0.06, 0.04, dark);
  g.userData = { armL, armR, eyeL, eyeR };
  return g;
}
function person(kind) {
  const g = new THREE.Group();
  const skin = kind === 'robot' ? 0xd5dee8 : 0xf1c7a4;
  const shirt = kind === 'robot' ? 0xe8eef4 : 0x3d7ec9;
  cylinder(g, 0.28, 0.32, 0.7, shirt, 0, 0.85, 0);
  if (kind === 'robot') {
    box(g, 0.42, 0.38, 0.08, 0xf4f7fb, 0, 0.9, 0.28);
    box(g, 0.5, 0.12, 0.36, 0xc45c3e, 0, 1.22, 0.02);
  } else {
    box(g, 0.5, 0.16, 0.34, 0xf2c14e, 0, 1.18, 0);
  }
  const head = sphere(g, 0.34, skin, 0, 1.62, 0);
  sphere(g, 0.055, 0x243044, -0.12, 1.66, 0.28);
  sphere(g, 0.055, 0x243044, 0.12, 1.66, 0.28);
  sphere(g, 0.02, 0xffffff, -0.1, 1.68, 0.32);
  sphere(g, 0.02, 0xffffff, 0.14, 1.68, 0.32);
  const mouth = box(g, 0.12, 0.03, 0.03, 0xa24b45, 0, 1.52, 0.3);
  if (kind === 'robot') {
    cylinder(g, 0.36, 0.38, 0.12, 0xf7f4ee, 0, 1.92, 0);
    cylinder(g, 0.22, 0.26, 0.22, 0xf7f4ee, 0, 2.06, 0);
  } else {
    sphere(g, 0.36, 0x3a2a22, 0, 1.78, -0.04);
    sphere(g, 0.16, 0x3a2a22, 0, 1.95, 0.02);
  }
  const armL = new THREE.Group();
  const armR = new THREE.Group();
  armL.position.set(-0.38, 1.15, 0);
  armR.position.set(0.38, 1.15, 0);
  cylinder(armL, 0.08, 0.08, 0.55, shirt, 0, -0.26, 0);
  cylinder(armR, 0.08, 0.08, 0.55, shirt, 0, -0.26, 0);
  sphere(armL, 0.09, skin, 0, -0.56, 0);
  sphere(armR, 0.09, skin, 0, -0.56, 0);
  g.add(armL, armR);
  cylinder(g, 0.09, 0.1, 0.5, kind === 'robot' ? 0x8ea0b3 : 0x2c4d78, -0.14, 0.28, 0);
  cylinder(g, 0.09, 0.1, 0.5, kind === 'robot' ? 0x8ea0b3 : 0x2c4d78, 0.14, 0.28, 0);
  g.userData = { armL, armR, head, mouth };
  return g;
}
const robot = buildRobot();
const kid = person('kid');
world.add(robot, kid);
const rug = new THREE.Mesh(new THREE.CircleGeometry(1.6, 28), mat(0xc46b4a, { roughness: 0.9 }));
rug.rotation.x = -Math.PI / 2;
rug.position.set(0.1, 0.01, 3.3);
world.add(rug);
cylinder(world, 0.32, 0.26, 0.28, 0xf3efe6, -1.55, 0.14, 3.45);
sphere(world, 0.12, 0xe23b3b, -1.68, 0.34, 3.45);
sphere(world, 0.11, 0xf0c14a, -1.42, 0.34, 3.5);
sphere(world, 0.1, 0x7dbe55, -1.55, 0.36, 3.32);
cylinder(world, 0.2, 0.22, 0.16, 0xe7d3b0, 1.55, 0.08, 3.4);
sphere(world, 0.16, 0xe0b15a, 1.55, 0.24, 3.4);
sphere(world, 0.13, 0xd7a15a, 1.78, 0.22, 3.32);

const bread = box(world, 0.55, 0.16, 0.38, 0xe0b15a, -0.7, 1.26, 0.35);
bread.visible = false;
const butter = box(world, 0.4, 0.04, 0.26, 0xf6e08a, -0.7, 1.36, 0.35);
butter.visible = false;
const jam = box(world, 0.36, 0.035, 0.22, 0xc43b4a, -0.7, 1.38, 0.35);
jam.visible = false;
const cup = cylinder(world, 0.16, 0.13, 0.32, 0xf7fbff, 0.5, 1.32, 0.4);
cup.visible = false;
const milk = cylinder(world, 0.12, 0.11, 0.16, 0xfff8ea, 0.5, 1.34, 0.4);
milk.visible = false;
const bowl = cylinder(world, 0.28, 0.18, 0.2, 0x7eb6d9, 0.55, 1.28, 0.35);
bowl.visible = false;
const plate = cylinder(world, 0.38, 0.38, 0.05, 0xffffff, 1.3, 1.2, 0.55);
plate.visible = false;

const labels = [];
function addLabel() {
  const node = document.createElement('div');
  node.className = 'scene-label';
  $('#labels').append(node);
  const label = { node, getPos: () => new THREE.Vector3(), visible: true, prefer: [[0, -1]] };
  labels.push(label);
  return label;
}
const robotLabel = addLabel();
const kidLabel = addLabel();
const counterLabel = addLabel();
counterLabel.prefer = [[0, -1], [1, -1]];

function screenPoint(v) {
  const p = v.clone().project(camera);
  return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight };
}
function overlaps(a, b, pad = 4) {
  return Math.abs(a.x - b.x) < (a.w + b.w) / 2 + pad && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + pad;
}
function availableArea() {
  const portrait = innerWidth <= 960;
  const panel = $('#sidePanel').getBoundingClientRect();
  return {
    left: 6,
    right: portrait ? innerWidth - 6 : panel.left - 8,
    top: Math.max($('#status').getBoundingClientRect().bottom, $('#topbar').getBoundingClientRect().bottom) + 6,
    bottom: portrait ? panel.top - 6 : innerHeight - 8,
  };
}
function placeLabels() {
  const area = availableArea();
  const placed = [];
  for (const label of labels) {
    if (!label.visible) { label.node.style.visibility = 'hidden'; continue; }
    const w = label.node.offsetWidth || 40;
    const h = label.node.offsetHeight || 22;
    const a = screenPoint(label.getPos());
    const dirs = label.prefer || [[0, -1]];
    let best = null, bestScore = Infinity, i = 0;
    for (let ring = 0; ring < 6; ring++) {
      for (const [dx, dy] of dirs) {
        const gap = ring * (h * 0.6 + 4);
        const c = {
          x: a.x + dx * ((dx ? w / 2 + 10 : 0) + (dx ? gap : 0)),
          y: a.y + dy * ((dy ? h / 2 + 8 : 0) + (dy ? gap : 0)),
        };
        const rect = { x: c.x, y: c.y, w, h };
        let score = i++;
        for (const o of placed) if (overlaps(rect, o)) score += 1000;
        if (rect.x - w / 2 < area.left || rect.x + w / 2 > area.right || rect.y - h / 2 < area.top || rect.y + h / 2 > area.bottom) score += 2000;
        if (score < bestScore) { bestScore = score; best = rect; }
      }
    }
    best.x = Math.min(Math.max(best.x, area.left + w / 2), area.right - w / 2);
    best.y = Math.min(Math.max(best.y, area.top + h / 2), area.bottom - h / 2);
    label.node.style.left = best.x + 'px';
    label.node.style.top = best.y + 'px';
    label.node.style.visibility = 'visible';
    placed.push(best);
  }
}
function subjectPoints() {
  const pts = [];
  const push = (x, y, z) => pts.push(new THREE.Vector3(x, y, z));
  for (const p of [robot, kid]) for (const y of [0, 2.3]) push(p.position.x, y, p.position.z);
  push(-2.8, 1.2, 0.2); push(2.8, 2.4, -0.2);
  push(-3.4, 0.2, 3.2); push(3.2, 0.2, 3.1); push(0.1, 0.1, 3.8);
  if (innerWidth > 960) { push(-5.2, 4.6, -5.8); push(4.8, 3.6, -5.6); }
  return pts;
}
function applyCamera() {
  const portrait = innerWidth <= 960;
  const area = availableArea();
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  robot.position.set(portrait ? -1.05 : -2.3, 0, portrait ? 2.15 : 1.5);
  robot.scale.setScalar(portrait ? 1.35 : 1);
  kid.scale.setScalar(portrait ? 1.3 : 1);
  kid.position.set(portrait ? 1.15 : 2.55, 0, portrait ? 2.35 : 1.7);
  robot.rotation.y = 0.35;
  kid.rotation.y = -0.45;
  const dir = new THREE.Vector3(0, 0.42, 1).normalize();
  const pts = subjectPoints();
  const target = new THREE.Vector3(0, 1.15, 0.2);
  function setDist(d) {
    camera.clearViewOffset();
    camera.position.copy(target).addScaledVector(dir, d);
    camera.lookAt(target);
    camera.updateMatrixWorld(true);
  }
  function bounds() {
    const s = pts.map(screenPoint);
    return {
      left: Math.min(...s.map((p) => p.x)) - 8, right: Math.max(...s.map((p) => p.x)) + 8,
      top: Math.min(...s.map((p) => p.y)) - 18, bottom: Math.max(...s.map((p) => p.y)) + 12,
    };
  }
  const width = area.right - area.left;
  const height = area.bottom - area.top;
  let low = 2, high = 70;
  for (let i = 0; i < 26; i++) {
    const mid = (low + high) / 2;
    setDist(mid);
    const b = bounds();
    if (b.right - b.left <= width && b.bottom - b.top <= height) high = mid; else low = mid;
  }
  setDist(high * 1.02);
  const b = bounds();
  camera.setViewOffset(innerWidth, innerHeight, (b.left + b.right) / 2 - (area.left + area.right) / 2, (b.top + b.bottom) / 2 - (area.top + area.bottom) / 2, innerWidth, innerHeight);
  camera.updateMatrixWorld(true);
}
function resize() {
  if (!renderer) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, softwareGL ? 1 : 2));
  renderer.setSize(innerWidth, innerHeight, false);
  applyCamera();
}

function cardName(id) { return t('cards')[id]; }
function setFeedback(key, args = []) { state.feedback = key; state.feedbackArgs = args; }
function statusText() {
  const pack = I18N[lang];
  const value = pack[state.feedback];
  if (typeof value === 'function') return value(...(state.feedbackArgs || []));
  return typeof value === 'string' ? value : pack.ready;
}

function showKitchen(kitchen) {
  bread.visible = Boolean(kitchen?.bread || kitchen?.toasted);
  bread.material.color.set(kitchen?.toasted ? 0xc9843a : 0xe0b15a);
  butter.visible = Boolean(kitchen?.butter);
  jam.visible = Boolean(kitchen?.jam);
  cup.visible = Boolean(kitchen?.cup);
  bowl.visible = Boolean(kitchen?.bowl) && !kitchen?.cup;
  milk.visible = Boolean(kitchen?.milk && (kitchen?.cup || kitchen?.bowl));
  plate.visible = Boolean(kitchen?.plate || kitchen?.served);
}
let kitchenNow = null;
let acting = null;

function renderNav() {
  const nav = $('#missionNav');
  nav.innerHTML = '';
  LEVELS.forEach((_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = String(i + 1);
    b.className = (i === state.level ? 'is-current' : '') + (done(i) ? ' is-done' : '');
    b.disabled = i > state.unlocked || state.running;
    b.addEventListener('click', () => {
      if (state.running || demo.active) return;
      if (i > state.unlocked) { setFeedback('locked'); render(); return; }
      state.level = i;
      state.program = Array(LEVELS[i].slots).fill(null);
      state.selected = null;
      state.current = -1;
      state.solved = done(i);
      kitchenNow = null;
      setFeedback(state.solved ? (i === LEVELS.length - 1 ? 'winLast' : 'win') : 'switched', state.solved ? [LEVELS[i].solution.length] : [t('titles')[i]]);
      if (!state.solved) setFeedback('switched', [t('titles')[i]]);
      saveState();
      render();
    });
    nav.append(b);
  });
}

function render() {
  const level = LEVELS[state.level];
  const zh = lang === 'zh';
  $('#status').textContent = statusText();
  $('#missionKicker').textContent = (zh ? '第 ' : 'Level ') + (state.level + 1) + (zh ? ' 关' : '');
  $('#missionTitle').textContent = t('titles')[state.level];
  $('#missionPrompt').textContent = t('prompts')[state.level];
  const filled = compact(state.program);
  const pool = $('#cardPool');
  pool.innerHTML = '';
  [...level.cards].sort((a, b) => a.localeCompare(b)).forEach((id) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cmd-card' + (state.selected === id ? ' is-selected' : '');
    b.dataset.card = id;
    b.textContent = cardName(id);
    b.disabled = state.running || demo.active;
    b.addEventListener('click', () => {
      if (state.running || demo.active || state.solved) return;
      state.selected = state.selected === id ? null : id;
      setFeedback(state.selected ? 'picked' : 'ready', state.selected ? [cardName(id)] : []);
      sound.select();
      render();
    });
    pool.append(b);
  });
  const slots = $('#slots');
  slots.innerHTML = '';
  state.program.forEach((id, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'slot' + (id ? '' : ' is-empty') + (state.running && compact(state.program).indexOf(id) === state.current && id && filled[state.current] === id && filled.indexOf(id) >= 0 ? '' : '');
    const filledIndex = state.program.slice(0, i + 1).filter(Boolean).length - 1;
    if (state.running && id && filledIndex === state.current) b.classList.add('is-current');
    b.dataset.slot = String(i);
    b.innerHTML = '<span class="slot-num">' + (i + 1) + '</span><span>' + (id ? cardName(id) : (zh ? '空槽' : 'empty')) + '</span>';
    b.disabled = state.running || demo.active;
    b.addEventListener('click', () => {
      if (state.running || demo.active || state.solved) return;
      if (state.selected) {
        state.program[i] = state.selected;
        const name = cardName(state.selected);
        state.selected = null;
        setFeedback('placed', [name, compact(state.program).length]);
        sound.select();
      } else if (state.program[i]) {
        state.program[i] = null;
        setFeedback('removed', [compact(state.program).length]);
        sound.select();
      }
      saveState();
      render();
    });
    slots.append(b);
  });
  const n = filled.length;
  $('#stepBadge').textContent = state.running && state.current >= 0
    ? ((zh ? '第 ' : 'Step ') + (state.current + 1) + ' / ' + n + (zh ? ' 步' : ''))
    : ((zh ? '已排 ' : '') + n + (zh ? ' 张' : ' placed'));
  $('#stepNow').textContent = state.current >= 0 ? String(state.current + 1) + ' / ' + n : '—';
  $('#stepTotal').textContent = String(n);
  $('#orderNow').textContent = t('titles')[state.level];
  $('#runBtn').disabled = state.running || demo.active;
  $('#clearBtn').disabled = state.running || demo.active;
  $('#nextBtn').hidden = !(state.solved && state.level < LEVELS.length - 1);
  $('#finale').hidden = !(state.solved && state.level === LEVELS.length - 1 && done(LEVELS.length - 1) && !demo.active);
  renderNav();
  robotLabel.node.textContent = t('robot');
  kidLabel.node.textContent = t('kid');
  counterLabel.node.textContent = state.running && state.current >= 0
    ? ((zh ? '第 ' : '') + (state.current + 1) + ' / ' + n + (zh ? ' 步' : ''))
    : (zh ? '料理台' : 'Counter');
  robotLabel.getPos = () => robot.position.clone().add(new THREE.Vector3(innerWidth <= 960 ? -0.15 : 0, innerWidth <= 960 ? 3.7 : 2.35, 0));
  kidLabel.getPos = () => kid.position.clone().add(new THREE.Vector3(innerWidth <= 960 ? 0.15 : 0.7, innerWidth <= 960 ? 2.85 : 2.15, 0.2));
  counterLabel.getPos = () => new THREE.Vector3(-0.2, 1.7, 0.3);
  showKitchen(kitchenNow);
  $('#soundBtn').textContent = sound.muted ? '🔇' : '🔊';
  placeLabels();
}

function wait(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

async function runProgram() {
  if (state.running || demo.active) return;
  const program = compact(state.program);
  if (!program.length) { setFeedback('emptyRun'); sound.error(); render(); return; }
  const result = execute(state.program, state.level);
  state.running = true;
  state.current = -1;
  kitchenNow = null;
  render();
  const last = result.ok ? program.length - 1 : result.stoppedAt;
  for (let i = 0; i <= last; i++) {
    state.current = i;
    acting = program[i];
    setFeedback('running', [i + 1, program.length, cardName(program[i])]);
    kitchenNow = result.trace[i]?.kitchen || kitchenNow;
    render();
    sound.select();
    await wait(420);
    if (i < last || result.ok) setFeedback('stepOk', [i + 1, program.length, cardName(program[i])]);
  }
  acting = null;
  state.running = false;
  state.current = result.ok ? last : result.stoppedAt;
  if (result.ok) {
    state.solved = true;
    if (!state.completed.includes(state.level)) state.completed.push(state.level);
    state.unlocked = Math.max(state.unlocked, Math.min(LEVELS.length - 1, state.level + 1));
    sound.success();
    setFeedback(state.level === LEVELS.length - 1 ? 'winLast' : 'win', [program.length]);
    if (state.level === LEVELS.length - 1) $('#finale').hidden = false;
  } else {
    sound.error();
    setFeedback('fail', [result.stoppedAt + 1, t(result.reason)]);
  }
  saveState();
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
  if (state.running) return;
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

$('#runBtn').addEventListener('click', runProgram);
$('#clearBtn').addEventListener('click', () => {
  if (state.running || demo.active) return;
  state.program = Array(LEVELS[state.level].slots).fill(null);
  state.selected = null;
  state.current = -1;
  state.solved = false;
  kitchenNow = null;
  setFeedback('cleared');
  saveState();
  render();
});
$('#nextBtn').addEventListener('click', () => {
  if (!state.solved || state.level >= LEVELS.length - 1) return;
  state.level += 1;
  state.program = Array(LEVELS[state.level].slots).fill(null);
  state.selected = null;
  state.solved = done(state.level);
  state.current = -1;
  kitchenNow = null;
  setFeedback('switched', [t('titles')[state.level]]);
  saveState();
  render();
});
$('#playAgainBtn').addEventListener('click', () => {
  state = freshState();
  kitchenNow = null;
  saveState();
  $('#finale').hidden = true;
  render();
});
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
    if (demo.active) applyDemoStep(demo.step);
    render();
  },
});

resize();
render();
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  robot.position.y = Math.sin(now / 700) * 0.02;
  kid.position.y = Math.sin(now / 820 + 1) * 0.016;
  const swing = acting ? Math.sin(now / 120) : Math.sin(now / 540) * 0.08;
  if (acting === 'toast') {
    robot.userData.armR.rotation.x = -1.15 + swing * 0.15;
    robot.userData.armR.rotation.z = -0.15;
    robot.userData.armL.rotation.z = 0.2;
  } else if (acting === 'bread' || acting === 'serve') {
    robot.userData.armR.rotation.x = -0.85 + swing * 0.25;
    robot.userData.armL.rotation.x = -0.7 - swing * 0.2;
    robot.userData.armR.rotation.z = -0.35;
    robot.userData.armL.rotation.z = 0.35;
  } else if (acting) {
    robot.userData.armR.rotation.x = -0.55 + swing * 0.45;
    robot.userData.armL.rotation.x = -0.25;
    robot.userData.armR.rotation.z = -0.2;
  } else {
    robot.userData.armR.rotation.x = 0;
    robot.userData.armL.rotation.x = 0;
    robot.userData.armR.rotation.z = -0.18 + swing;
    robot.userData.armL.rotation.z = 0.18 + swing * 0.5;
  }
  kid.userData.armL.rotation.z = 0.25 + Math.sin(now / 600) * 0.1;
  ovenGlow.material.emissiveIntensity = acting === 'toast' ? 0.9 : 0.18;
  renderer.render(scene, camera);
  placeLabels();
}
window.addEventListener('resize', resize);
requestAnimationFrame(frame);
