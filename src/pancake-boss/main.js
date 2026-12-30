import * as THREE from 'three';
import { MISSIONS, tokensForMission, tokenParts, validateSchedule, scheduleMinutes } from './model.mjs';

const SAVE_KEY = 'kidslab.pancake-boss';
const SOUND_KEY = 'kidslab.sound.muted';
const $ = (s) => document.querySelector(s);
const SIDE_COLOR = { A: 0xe0a24a, B: 0xd97848, C: 0xc9844a };

const I18N = {
  zh: {
    doc: '煎饼老板 · KidsLab', back: '返回平台', title: '煎饼老板',
    soundOff: '关闭声音', soundOn: '打开声音', themeLabel: '切换主题', missionsLabel: '订单',
    scheduleLabel: '铁板时间表', tokenTrayLabel: '待排饼面', totalTime: '总用时', minutes: '分钟',
    prepDesk: '备餐台', chooseSide: '先选饼面，再放进铁板', check: '检查排班', next: '下一单',
    undo: '撤回', clear: '清空', hint: '提示', ruleTitle: '铁板规则', ruleText: '一轮 3 分钟，同时最多煎 2 个面。',
    startSoy: '启动豆浆机', soyRunning: '豆浆制作中', soyText: '让它和煎饼同时开工，就不用多等 6 分钟。',
    clockQuestion: '7:52 开始，9 分钟后是几点？',
    guidedDemo: '完整演示',
    finalKicker: '早餐赶上了 8:15 的公交', finalTitle: '早高峰统筹大师！', finalText: '三张饼最快 9 分钟。豆浆同时做，7:52 开始，8:01 全部出餐！', playAgain: '再开一摊', demoWhatTag: '这是什么', demoHowTag: '怎么玩', demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始玩',
    demo: [
      { title: '第 1 步：双格铁板', what: '这是早餐摊。铁板一轮 3 分钟，同时最多煎 2 个面。每张饼有正面和反面。', how: '先点备餐台上的饼面，再点铁板空位。' },
      { title: '第 2 步：两张饼别空着', what: '两张饼共 4 个面，排满 2 轮就是 6 分钟。', how: '同一张饼的正反面不能放在同一轮。' },
      { title: '第 3 步：三张饼 9 分钟', what: '三张饼共 6 个面，铁板一次煎 2 面，所以至少 9 分钟。', how: '三轮都放满，并且每轮是两张不同的饼。' },
      { title: '第 4 步：豆浆同时做', what: '豆浆机要 6 分钟。和 9 分钟的煎饼同时开始，全部完成仍是 9 分钟。', how: '排好铁板后启动豆浆机，不要把 6 分钟再加一遍。' },
      { title: '第 5 步：算出餐时刻', what: '7:52 开始，经过 9 分钟，跨过 8:00，到达 8:01。', how: '选出 8:01，再检查排班。然后开始玩。' },
    ],
    mission1Kicker: '开摊热身', mission1Title: '两张饼，铁板别空着', mission1Text: '每张饼两面各煎 3 分钟。把 4 个饼面排进 2 轮。',
    mission2Kicker: '早高峰挑战', mission2Title: '三张饼，9 分钟出餐', mission2Text: '6 个饼面、2 个铁板位。排满 3 轮就是最快方案。',
    mission3Kicker: '公交倒计时', mission3Title: '煎饼豆浆一起做', mission3Text: '排好 9 分钟铁板，启动豆浆机，再算出餐时刻。',
    missionLabel: (n, title) => '第 ' + n + ' 单：' + title,
    lockedMission: '先完成前一单',
    ready1: '先点一个饼面，再点铁板空位。',
    ready2: '三张饼要轮换：每一轮都别让铁板空着。',
    ready3: '排铁板、开豆浆机、选时间，三件事都要完成。',
    sideLabel: (pancake, side) => pancake + ' 号饼 · ' + side + '面',
    sideShort: (pancake, side) => pancake + ' · ' + side + '面',
    cellLabel: (round, spot) => '第 ' + round + ' 轮，第 ' + spot + ' 个铁板位',
    cellEmpty: '空位',
    roundLabel: (start, end) => start + '–' + end + '分',
    selected: (label) => '拿起 ' + label + '，现在点一个铁板空位。',
    placed: (label) => label + ' 放好了，继续排。',
    replaced: (label) => '这个位置换成了 ' + label + '。',
    empty: '铁板还是空的，先把所有饼面排进去。',
    incomplete: (count) => '还有 ' + count + ' 个饼面没排，铁板不能空等。',
    sameRound: (pancake) => pancake + ' 号饼的两面不能同时煎，换一面到别的轮次。',
    done1: '两张饼 6 分钟完成，铁板每分钟都没浪费！',
    done2: '神操作！6 个面刚好占满 3 轮，三张饼最快 9 分钟。',
    needSoy: '铁板排好了，再启动豆浆机让两项任务并行。',
    needClock: '最后算时间：7:52 再过 9 分钟，跨过 8 点。',
    wrongClock: '不是这个时刻。7:52 到 8:00 是 8 分钟，再走 1 分钟。',
    done3: '8:01 全部出餐，比 8:15 的公交早 14 分钟！',
    cleared: '排班清空了，重新安排吧。',
    undone: '撤回最后一个饼面。',
    cannotUndo: '还没有可以撤回的饼面。',
    hint1: '第一轮放 A正、B正；第二轮放 A反、B反。',
    hint2: '试试：A正+B正，A反+C正，B反+C反。',
    hint3: '沿用三轮排法，豆浆机一开始就开；7:52 + 8 分钟到 8:00。',
    soyStarted: '豆浆机开工！它会在煎饼完成前做好。',
    missionCompleted: '这一单已经完成，可以再排一次。',
  },
  en: {
    doc: 'Pancake Boss · KidsLab', back: 'Back to platform', title: 'Pancake Boss',
    soundOff: 'Turn sound off', soundOn: 'Turn sound on', themeLabel: 'Switch theme', missionsLabel: 'Orders',
    scheduleLabel: 'Griddle schedule', tokenTrayLabel: 'Pancake sides', totalTime: 'Total time', minutes: 'min',
    prepDesk: 'Prep desk', chooseSide: 'Pick a side, then place it', check: 'Check schedule', next: 'Next order',
    undo: 'Undo', clear: 'Clear', hint: 'Hint', ruleTitle: 'Griddle rules', ruleText: 'Each round is 3 minutes and holds 2 sides.',
    startSoy: 'Start soy maker', soyRunning: 'Soy is cooking', soyText: 'Start it with the pancakes so you do not wait another 6 minutes.',
    clockQuestion: 'Start at 7:52. What time is it 9 minutes later?',
    guidedDemo: 'Guided demo',
    finalKicker: 'Breakfast is ready before the 8:15 bus', finalTitle: 'Morning rush planner!', finalText: 'Three pancakes take 9 minutes. Soy cooks in parallel, from 7:52 to 8:01.', playAgain: 'Open again', demoWhatTag: 'What is this', demoHowTag: 'How to play', demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Start',
    demo: [
      { title: 'Step 1: Two-slot griddle', what: 'This breakfast stall cooks for 3 minutes a round, with room for 2 sides.', how: 'Pick a pancake side, then tap an empty griddle slot.' },
      { title: 'Step 2: Keep both spots busy', what: 'Two pancakes have 4 sides and finish in 2 rounds, 6 minutes.', how: 'The two sides of one pancake cannot cook in the same round.' },
      { title: 'Step 3: Three pancakes in 9 minutes', what: 'Six sides, two at a time, need at least 9 minutes.', how: 'Fill all three rounds with two different pancakes.' },
      { title: 'Step 4: Soy in parallel', what: 'Soy takes 6 minutes. Started together with the 9-minute pancakes, everything is done in 9 minutes.', how: 'Start the soy maker after the griddle is planned.' },
      { title: 'Step 5: Read the clock', what: 'From 7:52, nine minutes later is 8:01.', how: 'Choose 8:01 and check the schedule. Then start playing.' },
    ],
    mission1Kicker: 'Warm-up', mission1Title: 'Keep Both Griddle Spots Busy', mission1Text: 'Each side takes 3 minutes. Place 4 sides into 2 rounds.',
    mission2Kicker: 'Morning rush', mission2Title: 'Three Pancakes in 9 Minutes', mission2Text: 'Six sides and two slots. Filling 3 rounds is the fastest plan.',
    mission3Kicker: 'Bus countdown', mission3Title: 'Cook Pancakes and Soy Together', mission3Text: 'Plan the 9-minute griddle, start the soy maker, then find the finish time.',
    missionLabel: (n, title) => 'Order ' + n + ': ' + title,
    lockedMission: 'Finish the previous order first',
    ready1: 'Pick a pancake side, then tap an empty slot.',
    ready2: 'Rotate the three pancakes and keep the griddle full.',
    ready3: 'Plan the griddle, start the soy maker, and choose the time.',
    sideLabel: (pancake, side) => 'Pancake ' + pancake + ' · side ' + side,
    sideShort: (pancake, side) => pancake + ' · ' + side,
    cellLabel: (round, spot) => 'Round ' + round + ', slot ' + spot,
    cellEmpty: 'Empty',
    roundLabel: (start, end) => start + '–' + end + ' min',
    selected: (label) => 'Holding ' + label + '. Tap an empty slot.',
    placed: (label) => label + ' is placed.',
    replaced: (label) => 'This slot now has ' + label + '.',
    empty: 'The griddle is empty. Place every side first.',
    incomplete: (count) => count + ' sides are still waiting.',
    sameRound: (pancake) => 'Both sides of pancake ' + pancake + ' cannot cook together.',
    done1: 'Two pancakes finish in 6 minutes.',
    done2: 'Six sides fill 3 rounds. Three pancakes finish in 9 minutes.',
    needSoy: 'The griddle is ready. Start the soy maker.',
    needClock: 'Now find the time: 9 minutes after 7:52.',
    wrongClock: 'Not that time. 7:52 to 8:00 is 8 minutes, then one more.',
    done3: 'Everything is ready at 8:01.',
    cleared: 'Schedule cleared.',
    undone: 'Last side undone.',
    cannotUndo: 'Nothing to undo.',
    hint1: 'Round 1: A front and B front. Round 2: A back and B back.',
    hint2: 'Try A front + B front, A back + C front, B back + C back.',
    hint3: 'Use the three-round plan and start soy immediately.',
    soyStarted: 'Soy maker started.',
    missionCompleted: 'This order is complete. You can schedule it again.',
  },
};

const MISSION_COPY = [
  { kicker: 'mission1Kicker', title: 'mission1Title', text: 'mission1Text', ready: 'ready1' },
  { kicker: 'mission2Kicker', title: 'mission2Title', text: 'mission2Text', ready: 'ready2' },
  { kicker: 'mission3Kicker', title: 'mission3Title', text: 'mission3Text', ready: 'ready3' },
];

let lang = 'zh';
let t = (key, ...args) => {
  const value = I18N[lang][key];
  return typeof value === 'function' ? value(...args) : value;
};
let missionIndex = 0;
let unlocked = 0;
let completed = new Set();
let schedules = [Array(4).fill(null), Array(6).fill(null), Array(6).fill(null)];
let selectedToken = null;
let history = [];
let soyRunning = false;
let statusMessage = { key: 'ready1', args: [], tone: '' };
let demo = { active: false, step: 0, snapshot: null };
let pulse = 0;

try {
  const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
  unlocked = Math.min(2, Math.max(0, Number(saved.unlocked) || 0));
  completed = new Set(Array.isArray(saved.completed) ? saved.completed.filter((v) => v >= 0 && v <= 2) : []);
} catch {}

function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ unlocked, completed: [...completed] })); } catch {}
}
const sound = {
  muted: false,
  ctx: null,
  setMuted(v) { this.muted = v; try { localStorage.setItem(SOUND_KEY, String(v)); } catch {} },
  tone(freq, dur, type = 'triangle') {
    if (this.muted) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx ||= new AC();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  },
  play(kind) {
    if (kind === 'error') this.tone(150, 0.16, 'sawtooth');
    else if (kind === 'success' || kind === 'complete') this.tone(620, 0.16);
    else this.tone(420, 0.08);
  },
};
try { sound.muted = localStorage.getItem(SOUND_KEY) === 'true'; } catch {}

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
const canvas = $('#stage');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('#nogl').hidden = false; }
const softwareGL = renderer ? detectSoftware() : false;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x6a4332);
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
function mat(color, extra = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.06, ...extra }); }
function box(parent, w, h, d, color, x, y, z, extra) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
scene.add(new THREE.HemisphereLight(0xffe2c0, 0x4a2a22, 1.05));
const sun = new THREE.DirectionalLight(0xffd0a0, 1.3);
sun.position.set(-2, 7, 4);
scene.add(sun);
const lamp = new THREE.PointLight(0xffb15a, 1.3, 14);
lamp.position.set(2.4, 3.2, 1.2);
scene.add(lamp);

const room = new THREE.Group();
scene.add(room);
box(room, 18, 0.28, 14, 0x8a5536, 0, -0.14, 0, { roughness: 0.32, metalness: 0.12 });
box(room, 18, 7, 0.28, 0x8a5640, 0, 3.3, -5.5);
box(room, 3.6, 1.5, 0.1, 0xf6e2c4, -3.6, 3.3, -5.28);
box(room, 2.2, 0.12, 0.7, 0x5a3424, 3.5, 2.3, -5.1);
// kitchen shelf plates
box(room, 2.6, 0.1, 0.55, 0x5a3424, -4.4, 2.5, -5.05);
[-5.1, -4.4, -3.7].forEach((x, i) => {
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 16), mat([0xf6e6c8, 0xf0d2a0, 0xe8c48a][i]));
  plate.position.set(x, 2.62, -5.0);
  room.add(plate);
});
const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.5, 12), mat(0xf0c27a));
jar.position.set(3.2, 2.62, -5.05);
room.add(jar);

function chef() {
  const g = new THREE.Group();
  g.position.set(-3.3, 0, 1.3);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 12), mat(0xf4efe6));
  body.scale.set(1, 1.2, 0.9);
  body.position.y = 0.78;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), mat(0xe7b48a));
  head.position.y = 1.5;
  g.add(head);
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, emissive: 0xffffff, emissiveIntensity: 0.18 });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.16, 16), white);
  band.position.y = 1.86;
  g.add(band);
  [[0, 2.12, 0, 0.28], [-0.16, 2.08, 0.04, 0.2], [0.16, 2.08, 0.02, 0.2], [0, 2.1, -0.14, 0.2], [0.02, 2.22, 0.02, 0.18]].forEach(([x, y, z, r]) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), white);
    puff.position.set(x, y, z);
    g.add(puff);
  });
  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.7, 0.08), white);
  apron.position.set(0, 0.72, 0.4);
  g.add(apron);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.06), white);
  strap.position.set(0, 1.05, 0.38);
  g.add(strap);
  const spatula = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.7, 8), mat(0x6b4226));
  handle.rotation.z = 0.9;
  spatula.add(handle);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.42), mat(0xcfd6de, { metalness: 0.55, roughness: 0.25 }));
  blade.position.set(0.42, -0.28, 0);
  spatula.add(blade);
  spatula.position.set(0.55, 1.05, 0.35);
  g.add(spatula);
  g.userData.spatula = spatula;
  [-0.12, 0.12].forEach((x) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), mat(0x241810));
    eye.position.set(x, 1.54, 0.32);
    g.add(eye);
  });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 6, 10, Math.PI), mat(0x7a3a2a));
  smile.rotation.x = Math.PI;
  smile.position.set(0, 1.38, 0.32);
  g.add(smile);
  room.add(g);
  return g;
}
const cook = chef();

const decoSoy = new THREE.Group();
decoSoy.position.set(-2.7, 0, 0.15);
decoSoy.scale.setScalar(0.82);
const decoBody = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 1.45, 18), mat(0xe7edf4, { metalness: 0.5, roughness: 0.25 }));
decoBody.position.y = 0.85;
decoSoy.add(decoBody);
const decoLid = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.12, 16), mat(0x7f97b0, { metalness: 0.55 }));
decoLid.position.y = 1.62;
decoSoy.add(decoLid);
room.add(decoSoy);


// stall atmosphere
const signBoard = box(room, 3.4, 1.15, 0.12, 0xf3d7a2, -0.2, 4.15, -5.2);
const signTexCanvas = document.createElement('canvas');
signTexCanvas.width = 512; signTexCanvas.height = 160;
{
  const ctx = signTexCanvas.getContext('2d');
  ctx.fillStyle = '#f6e2b8';
  ctx.fillRect(0, 0, 512, 160);
  ctx.fillStyle = '#8a3b22';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('朝食煎饼', 110, 100);
}
const signTex = new THREE.CanvasTexture(signTexCanvas);
signTex.colorSpace = THREE.SRGBColorSpace;
signBoard.material = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6 });
[[-2.4, 0xffc27a], [1.6, 0xffd7a0]].forEach(([x, color]) => {
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 6), mat(0x3a2a22));
  cord.position.set(x, 5.3, -2.2);
  room.add(cord);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.32, 16, 1, true), mat(color, { emissive: 0xaa6a20, emissiveIntensity: 0.45, side: THREE.DoubleSide }));
  shade.position.set(x, 4.85, -2.2);
  room.add(shade);
  const light = new THREE.PointLight(0xffc27a, 1.1, 8);
  light.position.set(x, 4.6, -1.8);
  scene.add(light);
});
[[-4.6, 1.6, 0xc44536], [-4.1, 1.7, 0xe0b13a], [-3.6, 1.55, 0x6a8f3a]].forEach(([x, z, color]) => {
  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.42, 10), mat(color, { roughness: 0.3 }));
  bottle.position.set(x, 0.95, z);
  room.add(bottle);
});
function customer(color, x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), mat(color));
  body.scale.set(1, 1.15, 0.9);
  body.position.y = 0.55;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), mat(0xf0c8a0));
  head.position.y = 1.08;
  g.add(head);
  [-0.08, 0.08].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), mat(0x241810));
    eye.position.set(ex, 1.12, 0.22);
    g.add(eye);
  });
  room.add(g);
  return g;
}
const queue = [customer(0xd97848, 3.6, 2.5), customer(0x6f8fbf, 4.3, 2.15), customer(0xc9844a, 4.9, 1.8)];
const steam = [];
for (let i = 0; i < 6; i++) {
  const puff = new THREE.Mesh(new THREE.SphereGeometry(0.12 + (i % 3) * 0.04, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff6ea, transparent: true, opacity: 0.28, depthWrite: false }));
  puff.position.set(-0.4 + (i % 3) * 0.7, 1.5, -0.4);
  room.add(puff);
  steam.push(puff);
}


box(room, 5.4, 0.22, 3.6, 0x8d939c, 0.3, 0.72, -0.2, { metalness: 0.72, roughness: 0.22 });
box(room, 5.8, 0.7, 3.9, 0x6b422c, 0.3, 0.32, -0.2);

const pancakeCanvas = document.createElement('canvas');
pancakeCanvas.width = 128;
pancakeCanvas.height = 128;
{
  const ctx = pancakeCanvas.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  g.addColorStop(0, '#f6d27a');
  g.addColorStop(0.7, '#e0a24a');
  g.addColorStop(1, '#b86a28');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = 'rgba(120, 60, 20,' + (0.12 + (i % 4) * 0.05) + ')';
    ctx.beginPath();
    ctx.arc((i * 37) % 128, (i * 53) % 128, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
}
const pancakeTex = new THREE.CanvasTexture(pancakeCanvas);
pancakeTex.colorSpace = THREE.SRGBColorSpace;
const slots = [];
for (let i = 0; i < 6; i++) {
  const round = Math.floor(i / 2);
  const spot = i % 2;
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.76, 0.08, 24), mat(0x2a2428, { metalness: 0.4, roughness: 0.3 }));
  pad.position.set(-0.9 + spot * 2.15, 0.88, -1.35 + round * 1.45);
  room.add(pad);
  const cake = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.22, 22), new THREE.MeshStandardMaterial({ map: pancakeTex, color: 0xffffff, roughness: 0.55 }));
  cake.position.copy(pad.position);
  cake.position.y = 1.08;
  cake.visible = false;
  room.add(cake);
  slots.push({ pad, cake, token: null });
}

const soy = new THREE.Group();
soy.position.set(3.15, 0, 0.6);
soy.scale.setScalar(1.45);
room.add(soy);
const soyBody = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 1.1, 18), mat(0xd9dde6, { metalness: 0.45, roughness: 0.28 }));
soyBody.position.y = 0.7;
soy.add(soyBody);
const soyLid = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.1, 16), mat(0x8aa0b8, { metalness: 0.5 }));
soyLid.position.y = 1.3;
soy.add(soyLid);
const soyLight = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), mat(0x66d18a, { emissive: 0x1d7a40, emissiveIntensity: 0.2 }));
soyLight.position.set(0, 0.95, 0.46);
soy.add(soyLight);

const clock = new THREE.Group();
clock.position.set(2.6, 3.5, -5.2);
room.add(clock);
const face = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 24), mat(0xfff6e8));
face.rotation.x = Math.PI / 2;
clock.add(face);
const hand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 0.04), mat(0x3a241c));
hand.position.set(0, 0.12, 0.06);
clock.add(hand);

const labelsRoot = $('#labels');
const labels = [];
function addLabel(getText, getPos) {
  const node = document.createElement('div');
  node.className = 'scene-label';
  labelsRoot.append(node);
  labels.push({ node, getText, getPos });
}
slots.forEach((slot, index) => {
  addLabel(() => {
    const round = Math.floor(index / 2) + 1;
    if (!slot.cake.visible) return lang === 'zh' ? '第' + round + '轮' : 'R' + round;
    const { pancake, side } = tokenParts(slot.token);
    return t('sideShort', pancake, side === '1' ? (lang === 'zh' ? '正' : 'front') : (lang === 'zh' ? '反' : 'back'));
  }, () => new THREE.Vector3(slot.pad.position.x, 1.48, slot.pad.position.z));
});
addLabel(() => lang === 'zh' ? '煎饼师傅' : 'Chef', () => new THREE.Vector3(-3.3, 2.35, 1.3));
addLabel(() => soyRunning ? (lang === 'zh' ? '豆浆制作中' : 'Soy cooking') : (lang === 'zh' ? '豆浆机' : 'Soy maker'), () => new THREE.Vector3(3.3, 1.8, 1.1));

function demoSchedule() {
  if (demo.step <= 1) return ['A1', 'B1', 'A2', 'B2', null, null];
  return ['A1', 'B1', 'A2', 'C1', 'B2', 'C2'];
}
function currentSchedule() {
  if (demo.active) return demoSchedule();
  const schedule = schedules[missionIndex].slice();
  while (schedule.length < 6) schedule.push(null);
  return schedule;
}

function syncScene() {
  const schedule = currentSchedule();
  const rounds = demo.active ? (demo.step <= 1 ? 2 : 3) : MISSIONS[missionIndex].rounds;
  slots.forEach((slot, index) => {
    const round = Math.floor(index / 2);
    slot.pad.visible = round < rounds;
    const token = schedule[index];
    slot.token = token;
    slot.cake.visible = Boolean(token) && round < rounds;
    if (token) slot.cake.material.color.setHex(SIDE_COLOR[token[0]] || 0xe0a24a);
  });
  soy.visible = demo.active ? demo.step >= 3 : missionIndex === 2;
  soyLight.material.emissiveIntensity = soyRunning || (demo.active && demo.step >= 3) ? 1.1 : 0.15;
  const minutes = demo.active ? (demo.step <= 1 ? 6 : 9) : (schedules[missionIndex].some(Boolean) ? scheduleMinutes(missionIndex) : 0);
  $('#totalTime').textContent = String(minutes);
}

function updateLabels() {
  const rect = canvas.getBoundingClientRect();
  const panelLeft = innerWidth > 960 ? $('#sidePanel').getBoundingClientRect().left : innerWidth;
  const panelTop = innerWidth <= 960 ? $('#sidePanel').getBoundingClientRect().top : innerHeight;
  labels.forEach((label) => {
    label.node.textContent = label.getText();
    const p = label.getPos().clone().project(camera);
    const x = (p.x * 0.5 + 0.5) * rect.width;
    const y = (-p.y * 0.5 + 0.5) * rect.height;
    label.node.style.left = x + 'px';
    label.node.style.top = y + 'px';
    const half = label.node.offsetWidth / 2;
    const hide = x + half > panelLeft - 6 || x - half < 4 || y < 68 || y > panelTop - 4 || p.z > 1;
    label.node.style.visibility = hide ? 'hidden' : 'visible';
    const slotIndex = labels.indexOf(label);
    if (slotIndex < 6 && !slots[slotIndex].pad.visible) label.node.style.visibility = 'hidden';
    if (label.getPos().x > 3 && !soy.visible && label.getText().includes(lang === 'zh' ? '豆浆' : 'Soy')) label.node.style.visibility = 'hidden';
  });
}

function applyCamera() {
  const portrait = innerWidth <= 960;
  const usable = (innerWidth > 960 ? $('#sidePanel').getBoundingClientRect().left : innerWidth) / innerWidth;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  const span = portrait ? 3.9 : 5.3;
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const dist = Math.max(span / (tanV * camera.aspect * usable), (portrait ? 3.1 : 3.7) / tanV);
  const elevation = portrait ? 0.62 : 0.55;
  camera.position.set(0.2, Math.sin(elevation) * dist + 0.3, Math.cos(elevation) * dist);
  const look = new THREE.Vector3(0, 1.0, 0);
  look.x += (0.5 - usable / 2) * 2 * dist * tanV * camera.aspect;
  if (portrait) { look.y -= 1.35; look.x -= 0.85; }
  camera.lookAt(look);
}
function resize() {
  if (!renderer) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, softwareGL ? 0.75 : 2));
  renderer.setSize(innerWidth, innerHeight, false);
  applyCamera();
}

function say(key, args = [], tone = '') {
  statusMessage = { key, args, tone };
  renderStatus();
}
function renderStatus() {
  $('#status').textContent = t(statusMessage.key, ...(statusMessage.args || []));
  $('#status').className = 'status' + (statusMessage.tone ? ' ' + statusMessage.tone : '');
}
function renderNav() {
  const nav = $('#missionNav');
  nav.replaceChildren();
  MISSION_COPY.forEach((mission, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'mission-btn' + (index === missionIndex ? ' current' : '') + (completed.has(index) ? ' done' : '');
    button.textContent = String(index + 1);
    button.disabled = index > unlocked;
    button.setAttribute('aria-label', index > unlocked ? t('lockedMission') : t('missionLabel', index + 1, t(mission.title)));
    button.addEventListener('click', () => switchMission(index));
    nav.append(button);
  });
}
function renderSchedule() {
  const mission = MISSIONS[missionIndex];
  const schedule = schedules[missionIndex];
  const root = $('#schedule');
  root.replaceChildren();
  for (let round = 0; round < mission.rounds; round += 1) {
    const row = document.createElement('div');
    row.className = 'schedule-row';
    const label = document.createElement('div');
    label.className = 'time-label';
    label.textContent = t('roundLabel', round * 3, (round + 1) * 3);
    row.append(label);
    for (let spot = 0; spot < 2; spot += 1) {
      const index = round * 2 + spot;
      const token = schedule[index];
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'griddle-cell' + (token ? ' filled' : '') + (selectedToken && !token ? ' ready' : '');
      button.dataset.cell = String(index);
      button.textContent = token ? t('sideShort', token[0], token[1] === '1' ? (lang === 'zh' ? '正' : '1') : (lang === 'zh' ? '反' : '2')) : t('cellEmpty');
      button.setAttribute('aria-label', t('cellLabel', round + 1, spot + 1) + ': ' + (token ? t('sideLabel', token[0], token[1]) : t('cellEmpty')));
      button.addEventListener('click', () => placeToken(index));
      row.append(button);
    }
    root.append(row);
  }
}
function renderTray() {
  const used = new Set(schedules[missionIndex].filter(Boolean));
  const tray = $('#tokenTray');
  tray.replaceChildren();
  tokensForMission(missionIndex).forEach((token) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'token' + (selectedToken === token ? ' selected' : '');
    button.dataset.token = token;
    button.disabled = used.has(token);
    const side = token[1] === '1' ? (lang === 'zh' ? '正' : '1') : (lang === 'zh' ? '反' : '2');
    button.textContent = t('sideShort', token[0], side);
    button.setAttribute('aria-label', t('sideLabel', token[0], token[1]));
    button.addEventListener('click', () => {
      if (demo.active) return;
      selectedToken = selectedToken === token ? null : token;
      if (selectedToken) { sound.play('pick'); say('selected', [t('sideLabel', token[0], token[1])]); }
      renderTray();
      renderSchedule();
    });
    tray.append(button);
  });
}
function renderMission() {
  const mission = MISSION_COPY[missionIndex];
  $('#missionNumber').textContent = String(missionIndex + 1).padStart(2, '0');
  $('#missionKicker').textContent = t(mission.kicker);
  $('#missionTitle').textContent = t(mission.title);
  $('#missionText').textContent = t(mission.text);
  $('#parallelPanel').hidden = missionIndex !== 2;
  $('#clockPanel').hidden = missionIndex !== 2;
  $('#soyBtn').textContent = soyRunning ? t('soyRunning') : t('startSoy');
  $('#soyBtn').setAttribute('aria-pressed', String(soyRunning));
  $('#nextBtn').hidden = !completed.has(missionIndex) || missionIndex === 2;
  $('#checkBtn').hidden = completed.has(missionIndex) && missionIndex < 2;
  $('#langBtn').textContent = lang === 'zh' ? 'EN' : '中';
  $('#soundBtn').textContent = sound.muted ? '🔇' : '🔊';
  $('#soundBtn').setAttribute('aria-pressed', String(sound.muted));
  $('#soundBtn').setAttribute('aria-label', t(sound.muted ? 'soundOn' : 'soundOff'));
  $('#themeBtn').textContent = document.documentElement.dataset.theme === 'light' ? '🌙' : '☀️';
  $('#missionNav').setAttribute('aria-label', t('missionsLabel'));
  document.title = t('doc');
  renderNav();
  renderTray();
  renderSchedule();
  renderStatus();
  syncScene();
}
function placeToken(index) {
  if (demo.active) return;
  const schedule = schedules[missionIndex];
  if (!selectedToken) {
    if (schedule[index]) {
      const removed = schedule[index];
      history.push({ index, previous: removed, token: null });
      schedule[index] = null;
      selectedToken = removed;
      sound.play('pick');
      say('selected', [t('sideLabel', removed[0], removed[1])]);
      renderTray();
      renderSchedule();
      syncScene();
    }
    return;
  }
  const previous = schedule[index];
  const token = selectedToken;
  const existingIndex = schedule.indexOf(token);
  if (existingIndex >= 0) schedule[existingIndex] = null;
  schedule[index] = token;
  history.push({ index, previous, token, existingIndex });
  selectedToken = previous || null;
  pulse = 1;
  sound.play('place');
  say(previous ? 'replaced' : 'placed', [t('sideLabel', token[0], token[1])]);
  renderTray();
  renderSchedule();
  syncScene();
}
function checkMission() {
  if (demo.active) return;
  const result = validateSchedule(schedules[missionIndex], missionIndex);
  $('#schedule').querySelectorAll('.bad').forEach((cell) => cell.classList.remove('bad'));
  if (!result.ok) {
    sound.play('error');
    say(result.key, result.args || [], result.tone);
    if (Number.isInteger(result.round)) {
      [...$('#schedule').querySelectorAll('.schedule-row')][result.round]?.querySelectorAll('.griddle-cell').forEach((cell) => cell.classList.add('bad'));
    }
    return;
  }
  if (missionIndex === 2) {
    if (!soyRunning) { sound.play('error'); say('needSoy', [], 'bad'); $('#soyBtn').focus(); return; }
    const finishTime = document.querySelector('input[name="finish-time"]:checked')?.value;
    if (!finishTime) { sound.play('error'); say('needClock', [], 'bad'); return; }
    if (finishTime !== '8:01') { sound.play('error'); say('wrongClock', [], 'bad'); return; }
  }
  completed.add(missionIndex);
  unlocked = Math.max(unlocked, Math.min(2, missionIndex + 1));
  save();
  pulse = 1;
  if (missionIndex === 2) {
    sound.play('complete');
    say('done3', [], 'good');
    window.cool?.complete?.();
    $('#completeModal').hidden = false;
    requestAnimationFrame(() => $('#playAgainBtn').focus());
  } else {
    sound.play('success');
    say(missionIndex === 0 ? 'done1' : 'done2', [], 'good');
  }
  renderNav();
  $('#nextBtn').hidden = missionIndex === 2;
  $('#checkBtn').hidden = missionIndex < 2;
}
function switchMission(index) {
  if (index > unlocked || demo.active) return;
  missionIndex = index;
  selectedToken = null;
  history = [];
  statusMessage = { key: completed.has(index) ? 'missionCompleted' : MISSION_COPY[index].ready, args: [], tone: completed.has(index) ? 'good' : '' };
  renderMission();
}
function clearSchedule() {
  if (demo.active) return;
  schedules[missionIndex] = Array(MISSIONS[missionIndex].rounds * 2).fill(null);
  selectedToken = null;
  history = [];
  say('cleared');
  renderTray();
  renderSchedule();
  syncScene();
}

$('#checkBtn').addEventListener('click', checkMission);
$('#nextBtn').addEventListener('click', () => switchMission(Math.min(2, missionIndex + 1)));
$('#clearBtn').addEventListener('click', clearSchedule);
$('#undoBtn').addEventListener('click', () => {
  const last = history.pop();
  if (!last) { sound.play('error'); say('cannotUndo', [], 'bad'); return; }
  const schedule = schedules[missionIndex];
  schedule[last.index] = last.previous || null;
  if (last.existingIndex >= 0) schedule[last.existingIndex] = last.token;
  selectedToken = null;
  say('undone');
  renderTray();
  renderSchedule();
  syncScene();
});
$('#hintBtn').addEventListener('click', () => say('hint' + (missionIndex + 1)));
$('#soyBtn').addEventListener('click', () => {
  if (demo.active) return;
  soyRunning = !soyRunning;
  sound.play('machine');
  say(soyRunning ? 'soyStarted' : 'ready3');
  renderMission();
});
$('#soundBtn').addEventListener('click', () => { sound.setMuted(!sound.muted); renderMission(); });
$('#langBtn').addEventListener('click', () => window.cool.preferences.toggleLang());
$('#themeBtn').addEventListener('click', () => window.cool.preferences.toggleTheme());
$('#playAgainBtn').addEventListener('click', () => {
  $('#completeModal').hidden = true;
  missionIndex = 0;
  unlocked = 0;
  completed = new Set();
  schedules = [Array(4).fill(null), Array(6).fill(null), Array(6).fill(null)];
  selectedToken = null;
  history = [];
  soyRunning = false;
  document.querySelectorAll('input[name="finish-time"]').forEach((input) => { input.checked = false; });
  save();
  say('ready1');
  renderMission();
});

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
  syncScene();
}
function startDemo() {
  demo.active = true;
  $('#demoCard').hidden = false;
  applyDemoStep(0);
}
function stopDemo() {
  demo.active = false;
  $('#demoCard').hidden = true;
  renderMission();
}
$('#demoBtn').addEventListener('click', () => demo.active ? stopDemo() : startDemo());
$('#demoCloseBtn').addEventListener('click', stopDemo);
$('#demoPrevBtn').addEventListener('click', () => { if (demo.step > 0) applyDemoStep(demo.step - 1); });
$('#demoNextBtn').addEventListener('click', () => { if (demo.step >= 4) stopDemo(); else applyDemoStep(demo.step + 1); });

window.cool.bindI18n(I18N, {
  onChange({ t: translate, lang: next }) {
    lang = next;
    t = translate;
    renderMission();
    if (demo.active) applyDemoStep(demo.step);
  },
});

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  cook.position.y = Math.sin(now / 480) * 0.03;
  cook.rotation.y = Math.sin(now / 1100) * 0.12;
  if (cook.userData.spatula) cook.userData.spatula.rotation.z = pulse > 0 ? -0.9 * Math.sin((1 - pulse) * Math.PI) : Math.sin(now / 700) * 0.08;
  steam.forEach((puff, i) => { puff.position.y = 1.35 + ((now / 900 + i * 0.35) % 1.4); puff.material.opacity = 0.32 * (1 - ((now / 900 + i * 0.35) % 1.4) / 1.4); });
  queue.forEach((who, i) => { who.position.y = Math.sin(now / 420 + i) * 0.04; });
  slots.forEach((slot, index) => {
    if (!slot.cake.visible) return;
    const hop = pulse > 0 ? Math.sin((1 - pulse) * Math.PI) * 0.55 : 0;
    slot.cake.position.y = 1.02 + Math.sin(now / 360 + index) * 0.015 + hop;
    slot.cake.rotation.z = pulse > 0 ? (1 - pulse) * Math.PI * 2 : 0;
  });
  if (pulse > 0) pulse = Math.max(0, pulse - dt * 1.8);
  if (soy.visible && (soyRunning || demo.active)) soy.rotation.y += dt * 0.6;
  hand.rotation.z = -now / 4000;
  renderer.render(scene, camera);
  updateLabels();
}
window.addEventListener('resize', resize);
resize();
renderMission();
requestAnimationFrame(frame);
