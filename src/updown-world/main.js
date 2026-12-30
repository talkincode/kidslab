import * as THREE from 'three';
import { MISSIONS, formatInt, clampMove, changeBetween } from './model.mjs';

const STORAGE_KEY = 'kidslab.updown-world';
const SOUND_KEY = 'kidslab.sound.muted';
const $ = (s) => document.querySelector(s);

const I18N = {
  zh: {
    doc: '上下世界 · KidsLab', back: '返回平台', title: '上下世界',
    guidedDemo: '完整演示', demoWhatTag: '这是什么', demoHowTag: '怎么玩',
    demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始玩',
    seaLevel: '海平面', current: '现在位置', journey: '本次变化', console: '升降艇控制台',
    target: '目标', hint: '给我一点提示', arrive: '确认停靠', check: '确认答案',
    next: '下一层世界', finish: '潜入终点', reset: '回到本关起点', playAgain: '再航行一次',
    soundOff: '关闭声音', soundOn: '打开声音', theme: '切换主题', navLabel: '航程进度',
    deepMoment: '海平面变成头顶的一线光', pilot: '领航员',
    controlTitles: ['每次移动几格？', '哪一处温度更高？', '结账后停在哪里？'],
    rules: [
      '0 是海平面。向上数会变大，向下数会变小。',
      '温度计也是数轴：位置越高，温度越高。',
      '收入是向上，支出是向下。支出 12 元就是加上 −12。',
    ],
    positions: [
      { start: '章鱼家', target: '鸟巢' },
      { start: '冰洞', target: '较暖的观测站' },
      { start: '现有余额', target: '结账余额' },
    ],
    lessons: [
      { kicker: '跨海接送 · 先找到零', title: '从章鱼家升到鸟巢', prompt: '章鱼住在 −3，鸟巢在 +5。驾驶升降艇准确停靠。', start: '先向上越过 0 海平面，再停在 +5。下一步用上升按钮移动。' },
      { kicker: '寒潮巡检 · 负数也能比', title: '−2°C 和 −7°C，哪里更暖？', prompt: '温度计越往上越暖。选出位置更高的观测站。', start: '两个温度都在 0 以下，但离 0 更近的那个位置更高。下一步选一个观测站。' },
      { kicker: '云端账房 · 收支会跨零', title: '有 7 元，支出 12 元', prompt: '账本从 +7 出发，向下走 12 格。最后余额是多少？', start: '支出 12 元就是从 +7 向下 12 格，可能会越过 0。下一步选一个结账结果。' },
    ],
    targetValues: ['+5', '较暖', '7 + (−12)'],
    answerLabels: [['−2°C', '−7°C'], ['−5 元', '+5 元', '+19 元']],
    answerSubs: [['离 0 更近', '离 0 更远'], ['欠 5 元', '还剩 5 元', '收入变多']],
    chooseFirst: ['先移动升降艇，再确认是否停准。', '先选一个观测站。下一步点一个温度。', '先选一个结账结果。下一步点一个余额。'],
    moved: (step, value, target) => (step > 0 ? '上升 ' : '下降 ') + Math.abs(step) + ' 格，现在停在 ' + value + '。目标是 ' + target + '。下一步继续移动，或点「确认停靠」。',
    selected: [
      (value) => '升降艇现在停在 ' + value + '。目标是 +5，下一步点「确认停靠」。',
      (value) => '你选择了 ' + value + '。想想它在温度计的上面还是下面。下一步点「确认答案」。',
      (value) => '账房机显示 ' + value + '。检查从 +7 向下 12 格会不会停在这里。下一步点「确认答案」。',
    ],
    wrong: [
      (value) => '还差一点：现在是 ' + value + '，鸟巢在 +5。升降艇没有重置，下一步继续移动。',
      '−7 在 −2 的下面，所以更冷。题目还在，下一步换一个观测站。',
      '支出会让余额向下走，不会向上增加。题目还在，下一步重新选择。',
    ],
    correct: [
      '精准停靠！从 −3 到 +5 共上升 8 格，因为 5 − (−3) = 8。下一步进入下一层世界。',
      '找到了！−2 在 −7 上方，所以 −2 > −7，也更暖。下一步进入账本。',
      '账本结清！7 + (−12) = −5，表示还欠 5 元。下一步潜入终点。',
    ],
    hints: [
      '先到 0 要上升 3 格，再从 0 到 +5 要上升 5 格。',
      '把两个温度放在数轴上：越靠近 0、越在上面的数越大。',
      '先用 7 元抵掉 7 元支出，还剩 5 元支出没有付。',
    ],
    finalKicker: '海拔、温度、账本全部贯通',
    finalTitle: '你拿到了“零点领航员”徽章！',
    finalText: '负数不是奇怪的暗号：它只是 0 的另一边。沿着数轴向上变大、向下变小，跨过 0 也照样能计算。',
    demo: [
      { title: '第 1 步：走进上下世界', what: '这里是上下世界。竖直数轴上，0 是海平面，上面是正数，下面是负数。', how: '看升降艇停在哪一格，再看右侧的控制台。' },
      { title: '第 2 步：跨过海平面', what: '从 −3 上升到 +5，要先向上越过 0。上升的格数是 5 − (−3) = 8。', how: '用 +1 和 +5 移动。停错了不会重置，可以继续调整，再确认停靠。' },
      { title: '第 3 步：比较两个负数', what: '数轴上越高的数越大。−2 在 −7 的上面，所以 −2 > −7，也更暖。', how: '第二层选出位置更高的观测站，再确认答案。' },
      { title: '第 4 步：支出就是加上负数', what: '有 7 元再支出 12 元，写成 7 + (−12) = −5，结果表示欠 5 元。', how: '第三层从 +7 向下走 12 格，选出结账后的余额。' },
      { title: '第 5 步：三处保持一致', what: '升降艇的位置、面板上的现在位置和算式，必须是同一个数。', how: '每一步之后看状态条的反馈和下一步提示。演示不会改掉你的进度。' },
    ],
  },
  en: {
    doc: 'The Up-Down World · KidsLab', back: 'Back to platform', title: 'The Up-Down World',
    guidedDemo: 'Guided demo', demoWhatTag: 'What is this', demoHowTag: 'How to play',
    demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Start',
    seaLevel: 'Sea level', current: 'CURRENT STOP', journey: 'CHANGE', console: 'LIFT-CRAFT CONSOLE',
    target: 'TARGET', hint: 'Give me a hint', arrive: 'Confirm stop', check: 'Check answer',
    next: 'Next world', finish: 'Dive to the finish', reset: 'Back to this start', playAgain: 'Sail again',
    soundOff: 'Turn sound off', soundOn: 'Turn sound on', theme: 'Switch theme', navLabel: 'Trip progress',
    deepMoment: 'Sea level becomes a thin line of light far above', pilot: 'Pilot',
    controlTitles: ['How far each move?', 'Which station is warmer?', 'Where does the balance land?'],
    rules: [
      'Sea level is 0. Moving up makes numbers larger; moving down makes them smaller.',
      'A thermometer is a number line too: higher positions mean higher temperatures.',
      'Income moves up and spending moves down. Spending 12 means adding −12.',
    ],
    positions: [
      { start: 'Octopus home', target: 'Bird nest' },
      { start: 'Ice cave', target: 'Warmer station' },
      { start: 'Starting balance', target: 'Closing balance' },
    ],
    lessons: [
      { kicker: 'CROSS-SEA DELIVERY · FIND ZERO', title: 'Rise from the octopus to the nest', prompt: 'The octopus lives at −3 and the nest is at +5. Dock the lift-craft exactly.', start: 'Cross sea level at 0, then stop at +5. Next, use a rise button.' },
      { kicker: 'COLD WATCH · COMPARE NEGATIVES', title: 'Which is warmer: −2°C or −7°C?', prompt: 'Higher on a thermometer means warmer. Choose the higher station.', start: 'Both are below zero, but the value closer to 0 sits higher. Next, choose a station.' },
      { kicker: 'CLOUD LEDGER · CROSS ZERO', title: 'You have 7 coins and spend 12', prompt: 'Start at +7 and travel 12 steps down. What is the new balance?', start: 'Spending 12 moves 12 steps down from +7, crossing 0. Next, choose a closing balance.' },
    ],
    targetValues: ['+5', 'WARMER', '7 + (−12)'],
    answerLabels: [['−2°C', '−7°C'], ['−5 coins', '+5 coins', '+19 coins']],
    answerSubs: [['Closer to 0', 'Farther from 0'], ['Owe 5', 'Keep 5', 'Balance grows']],
    chooseFirst: ['Move the lift-craft before confirming the stop.', 'Choose a weather station first. Next, tap a temperature.', 'Choose a closing balance first. Next, tap a balance.'],
    moved: (step, value, target) => (step > 0 ? 'Rose ' : 'Dropped ') + Math.abs(step) + ' steps. Now at ' + value + '. Target is ' + target + '. Next, keep moving or confirm the stop.',
    selected: [
      (value) => 'The lift-craft is at ' + value + '. The target is +5. Next, confirm the stop.',
      (value) => 'You chose ' + value + '. Is it higher or lower on the thermometer? Next, check the answer.',
      (value) => 'The ledger shows ' + value + '. Check where 12 steps down from +7 should land. Next, check the answer.',
    ],
    wrong: [
      (value) => 'Not there yet: you are at ' + value + ' and the nest is at +5. The craft stays put. Next, keep moving.',
      '−7 sits below −2, so it is colder. The question stays. Next, choose the other station.',
      'Spending moves the balance down, not up. The question stays. Next, choose again.',
    ],
    correct: [
      'Perfect dock! From −3 to +5 is 8 steps because 5 − (−3) = 8. Next, go to the next world.',
      'Found it! −2 is above −7, so −2 > −7 and it is warmer. Next, open the ledger.',
      'Ledger balanced! 7 + (−12) = −5, meaning you owe 5. Next, dive to the finish.',
    ],
    hints: [
      'It takes 3 steps to reach 0, then 5 more steps to reach +5.',
      'Place both temperatures on a number line: the one closer to 0 is higher and larger.',
      'Use 7 coins against 7 of the spending. There are still 5 coins left to pay.',
    ],
    finalKicker: 'ALTITUDE, TEMPERATURE, AND LEDGERS CONNECTED',
    finalTitle: 'You earned the Zero-Point Navigator badge!',
    finalText: 'Negative numbers are simply on the other side of 0. Up is larger, down is smaller, and calculations still work when you cross zero.',
    demo: [
      { title: 'Step 1: Enter the up-down world', what: 'This is the Up-Down World. On the vertical number line, 0 is sea level, positives are above, and negatives are below.', how: 'See where the lift-craft is, then use the console on the right.' },
      { title: 'Step 2: Cross sea level', what: 'Rising from −3 to +5 crosses 0. The rise is 5 − (−3) = 8 steps.', how: 'Use +1 and +5. A wrong stop does not reset the craft.' },
      { title: 'Step 3: Compare two negatives', what: 'Higher on the number line means larger. −2 is above −7, so −2 > −7 and it is warmer.', how: 'On the second level, choose the higher station, then check.' },
      { title: 'Step 4: Spending adds a negative', what: 'Having 7 and spending 12 is 7 + (−12) = −5, which means owing 5.', how: 'On the third level, move 12 steps down from +7 and choose the closing balance.' },
      { title: 'Step 5: Keep three places in step', what: 'The craft position, the current-stop panel, and the equation must show the same number.', how: 'After each step, read the status feedback and the next hint. The demo does not change your progress.' },
    ],
  },
};

let lang = 'zh';
let t = (key, ...args) => {
  const value = I18N[lang][key];
  return typeof value === 'function' ? value(...args) : value;
};

function freshState() {
  return { mission: 0, position: -3, selected: null, solved: false, completed: false, feedback: 'start', moved: false, lastStep: 0 };
}
function loadState() {
  const fallback = freshState();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!saved || !Number.isInteger(saved.mission) || saved.mission < 0 || saved.mission > 2) return fallback;
    const mission = MISSIONS[saved.mission];
    const position = Number.isInteger(saved.position) ? Math.max(mission.min, Math.min(mission.max, saved.position)) : mission.start;
    const selected = Number.isInteger(saved.selected) ? saved.selected : null;
    const solved = Boolean(saved.solved);
    return {
      mission: saved.mission,
      position,
      selected,
      solved,
      completed: Boolean(saved.completed),
      feedback: typeof saved.feedback === 'string' ? saved.feedback : 'start',
      moved: Boolean(saved.moved),
      lastStep: Number.isInteger(saved.lastStep) ? saved.lastStep : 0,
    };
  } catch { return fallback; }
}
let state = loadState();
let demo = { active: false, step: 0, snapshot: null };
function saveState() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {} }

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
    osc.start(now);
    osc.stop(now + dur + 0.02);
  },
  select() { this.tone(540, 0.08); },
  error() { this.tone(150, 0.16, 'sawtooth'); },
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

const canvas = $('#worldCanvas');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); }
catch { $('#nogl').hidden = false; }
const softwareGL = renderer ? detectSoftware() : false;
if (renderer) renderer.shadowMap.enabled = false;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8ec8ea);
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 90);
const room = new THREE.Group();
scene.add(room);

function mat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.06, ...extra });
}
function box(parent, w, h, d, color, x, y, z, extra) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

scene.add(new THREE.HemisphereLight(0xeaf6ff, 0x16324a, 1.1));
const key = new THREE.DirectionalLight(0xfff2d2, 1.25);
key.position.set(-3, 8, 6);
scene.add(key);
const seaGlow = new THREE.PointLight(0x7fe0ff, 1.1, 16);
seaGlow.position.set(2, 0.4, 3);
scene.add(seaGlow);

const UNIT = 0.42;
function yOf(value) { return value * UNIT; }

box(room, 28, 8, 0.4, 0x1d4e78, 0, -3.2, -6.2, { roughness: 0.8 });
box(room, 28, 8, 0.4, 0x8ec4ea, 0, 4.2, -6.2, { roughness: 0.7 });
const sea = box(room, 14, 0.08, 6.5, 0x3ec6e0, 0, 0, -1.2, { transparent: true, opacity: 0.55, roughness: 0.2, metalness: 0.2 });
box(room, 12, 0.25, 5, 0x0e3a58, 0, -5.1, -0.4, { roughness: 0.9 });

for (let i = 0; i < 8; i++) {
  const cloud = new THREE.Mesh(new THREE.SphereGeometry(0.45 + (i % 3) * 0.12, 12, 8), mat(0xf4fbff, { roughness: 0.9 }));
  cloud.scale.set(1.6, 0.7, 0.8);
  cloud.position.set(-5.2 + i * 1.4, 3.6 + (i % 2) * 0.4, -4.2);
  room.add(cloud);
}
for (let i = 0; i < 10; i++) {
  const weed = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.8 + (i % 3) * 0.25, 6), mat(0x1f7a62));
  weed.position.set(-5 + i * 1.05, -4.5, -2.4 + (i % 2) * 0.6);
  room.add(weed);
}
for (let i = 0; i < 7; i++) {
  const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.08 + (i % 3) * 0.03, 8, 6), mat(0xbfefff, { transparent: true, opacity: 0.55, roughness: 0.1 }));
  bubble.position.set(-3.8 + i * 1.1, -2.2 - (i % 3) * 0.5, 0.6);
  room.add(bubble);
}

const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 9.2, 10), mat(0xf4e2b0, { metalness: 0.35, roughness: 0.35 }));
axis.position.set(-1.7, 0, 0.2);
room.add(axis);
const ticks = [];
for (let n = -10; n <= 10; n++) {
  const tick = box(room, n === 0 ? 0.7 : 0.38, 0.035, 0.06, n === 0 ? 0xfff4c8 : 0xf7f1de, -1.7, yOf(n), 0.28);
  ticks.push(tick);
}

const craft = new THREE.Group();
room.add(craft);
const hull = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 12), mat(0xe8b24a, { metalness: 0.35, roughness: 0.32 }));
hull.scale.set(1.15, 0.7, 0.9);
hull.position.y = 0;
craft.add(hull);
const cabin = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10), mat(0x8ed4f0, { transparent: true, opacity: 0.75, roughness: 0.15 }));
cabin.position.y = 0.28;
craft.add(cabin);
const pilotHead = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), mat(0xf0c7a0));
pilotHead.position.set(0, 0.42, 0.22);
craft.add(pilotHead);
[-0.09, 0.09].forEach((ex) => {
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mat(0x1b1420));
  eye.position.set(ex, 0.46, 0.46);
  craft.add(eye);
  const shine = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 4), mat(0xffffff));
  shine.position.set(ex + 0.015, 0.475, 0.49);
  craft.add(shine);
});
const pilotSmile = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.014, 6, 12, Math.PI), mat(0x6a3040));
pilotSmile.rotation.x = Math.PI;
pilotSmile.position.set(0, 0.34, 0.46);
craft.add(pilotSmile);
const pilotCap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), mat(0x2f6f9f));
pilotCap.scale.set(1.15, 0.45, 1);
pilotCap.position.set(0, 0.64, 0.2);
craft.add(pilotCap);
const fin = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.35, 6), mat(0xc4453a));
fin.position.set(0, 0.78, -0.12);
craft.add(fin);
craft.position.set(0.15, yOf(-3), 0.7);
craft.scale.setScalar(1.18);

const octopus = new THREE.Group();
const octoBody = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), mat(0xd4658f, { roughness: 0.42 }));
octoBody.scale.set(1, 1.15, 0.92);
octoBody.position.y = 0.28;
octopus.add(octoBody);
[-0.16, 0.16].forEach((ex) => {
  const white = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), mat(0xfff8f2));
  white.position.set(ex, 0.36, 0.34);
  octopus.add(white);
  const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), mat(0x1b1420));
  pupil.position.set(ex, 0.35, 0.44);
  octopus.add(pupil);
  const shine = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), mat(0xffffff));
  shine.position.set(ex + 0.025, 0.38, 0.49);
  octopus.add(shine);
});
const octoSmile = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 6, 14, Math.PI), mat(0x6a3040));
octoSmile.rotation.x = Math.PI;
octoSmile.position.set(0, 0.16, 0.38);
octopus.add(octoSmile);
const tentacles = [];
for (let i = 0; i < 8; i++) {
  const arm = new THREE.Group();
  const angle = (i / 8) * Math.PI * 2;
  arm.position.set(Math.cos(angle) * 0.22, 0.02, Math.sin(angle) * 0.16);
  for (let k = 0; k < 4; k++) {
    const seg = new THREE.Mesh(new THREE.SphereGeometry(0.09 - k * 0.014, 8, 6), mat(0xc45482, { roughness: 0.45 }));
    seg.position.y = -0.12 - k * 0.13;
    seg.position.x = Math.sin(k * 0.7) * 0.03;
    arm.add(seg);
  }
  arm.userData.phase = i * 0.8;
  octopus.add(arm);
  tentacles.push(arm);
}
octopus.position.set(-3.35, yOf(-3), 0.55);
room.add(octopus);

const home = new THREE.Group();
const shellHouse = new THREE.Mesh(new THREE.SphereGeometry(0.72, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), mat(0xf0d2b0, { roughness: 0.45 }));
shellHouse.rotation.x = Math.PI;
shellHouse.position.set(0, 0.15, -0.15);
home.add(shellHouse);
const door = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), mat(0x3a2a38));
door.scale.set(1, 1.1, 0.4);
door.position.set(0.15, -0.05, 0.42);
home.add(door);
for (let i = 0; i < 5; i++) {
  const ridge = new THREE.Mesh(new THREE.TorusGeometry(0.42 + i * 0.04, 0.025, 6, 16, Math.PI), mat(0xe2b48a));
  ridge.rotation.x = Math.PI / 2;
  ridge.position.set(0, 0.05 + i * 0.08, -0.05);
  home.add(ridge);
}
const coral = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7, 6), mat(0xe07a6a));
coral.position.set(-0.7, 0.1, 0.1);
home.add(coral);
home.position.set(-4.15, yOf(-3) - 0.35, -0.15);
room.add(home);

const nestGroup = new THREE.Group();
const nest = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), mat(0x8a5a32, { roughness: 0.9 }));
nest.position.y = 0.02;
nestGroup.add(nest);
for (let i = 0; i < 10; i++) {
  const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.7, 5), mat(i % 2 ? 0x6e4528 : 0xa8743e, { roughness: 0.85 }));
  const a = (i / 10) * Math.PI * 2;
  twig.position.set(Math.cos(a) * 0.28, 0.02, Math.sin(a) * 0.22);
  twig.rotation.z = Math.PI / 2;
  twig.rotation.y = a;
  nestGroup.add(twig);
}
[-0.16, 0.02, 0.18].forEach((x, i) => {
  const egg = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), mat(0xfff6df));
  egg.scale.set(1.05, 1.35, 1.0);
  egg.position.set(x, 0.30, 0.42);
  nestGroup.add(egg);
});
const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.055, 8, 22), mat(0xc48a4a, { roughness: 0.8 }));
rim.rotation.x = Math.PI / 2;
rim.position.y = 0.16;
nestGroup.add(rim);
const bird = new THREE.Group();
const birdBody = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), mat(0xf0c14a));
birdBody.scale.set(1, 0.9, 1.1);
birdBody.position.y = 0.16;
bird.add(birdBody);
const birdHead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), mat(0xffe08a));
birdHead.position.set(0.02, 0.38, 0.08);
bird.add(birdHead);
[-0.08, 0.08].forEach((ex) => {
  const white = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), mat(0xfffdf8));
  white.position.set(ex, 0.42, 0.18);
  bird.add(white);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), mat(0x1b1420));
  eye.position.set(ex, 0.42, 0.24);
  bird.add(eye);
});
const beak = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 6), mat(0xe07a3d));
beak.rotation.x = Math.PI / 2;
beak.position.set(0.02, 0.34, 0.28);
bird.add(beak);
const wing = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), mat(0xe0a83a));
wing.scale.set(0.45, 0.8, 1);
wing.position.set(-0.18, 0.16, 0);
bird.add(wing);
bird.position.set(0.0, 0.22, -0.16);
nestGroup.add(bird);
const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.15, 8), mat(0x8a6238, { roughness: 0.7 }));
pole.position.y = -0.62;
nestGroup.add(pole);
const island = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 8), mat(0x6faf62, { roughness: 0.8 }));
island.scale.set(1.3, 0.35, 1);
island.position.y = -1.15;
nestGroup.add(island);
for (let i = 0; i < 8; i++) {
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.55, 5), mat(i % 2 ? 0x5c3a22 : 0xb07a42, { roughness: 0.9 }));
  const a = (i / 8) * Math.PI * 2 + 0.3;
  stick.position.set(Math.cos(a) * 0.42, 0.05, Math.sin(a) * 0.34);
  stick.rotation.z = Math.PI / 2 + 0.35;
  stick.rotation.y = -a;
  nestGroup.add(stick);
}
nestGroup.position.set(2.55, yOf(5), 0.25);
room.add(nestGroup);

const stationA = box(room, 0.7, 0.9, 0.5, 0x6aa0c8, 2.6, yOf(-2), -0.2, { roughness: 0.45 });
const stationB = box(room, 0.7, 0.9, 0.5, 0x4d78a8, 2.6, yOf(-7), -0.2, { roughness: 0.45 });
const ledger = box(room, 1.3, 0.9, 0.12, 0xf6efe0, 2.7, yOf(2), -0.4, { roughness: 0.6 });

const labels = [];
function addLabel(className = '') {
  const node = document.createElement('div');
  node.className = 'scene-label ' + className;
  $('#labels').append(node);
  const item = { node, getPos: () => new THREE.Vector3(), visible: true };
  labels.push(item);
  return item;
}
const tickLabels = [];
for (let n = -10; n <= 10; n += 1) {
  if (n % 1 !== 0) continue;
  const label = addLabel((n === 0 ? 'lead ' : '') + 'tick');
  label.value = n;
  label.getPos = () => new THREE.Vector3(-2.35, yOf(n), 0.4);
  label.node.textContent = n === 0 ? '0' : formatInt(n);
  tickLabels.push(label);
}
const craftLabel = addLabel('lead');
craftLabel.getPos = () => new THREE.Vector3(1.45, craft.position.y, 0.9);
const seaLabel = addLabel('');
seaLabel.getPos = () => new THREE.Vector3(2.4, 0.15, 0.5);
const placeLabel = addLabel('');
placeLabel.getPos = () => new THREE.Vector3(innerWidth <= 960 ? -5.35 : -4.7, yOf(-3) + (innerWidth <= 960 ? 1.35 : 1.05), 0.8);
const nestLabel = addLabel('');
nestLabel.getPos = () => new THREE.Vector3(3.7, yOf(5) + 1.05, 0.5);

function mission() { return MISSIONS[state.mission]; }

function syncScene() {
  craft.position.y = yOf(state.position);
  const m = state.mission;
  octopus.visible = m === 0;
  nestGroup.visible = m === 0;
  home.visible = m === 0;
  stationA.visible = m === 1;
  stationB.visible = m === 1;
  ledger.visible = m === 2;
  placeLabel.visible = m === 0;
  nestLabel.visible = m === 0;
  craftLabel.node.textContent = formatInt(state.position);
  seaLabel.node.textContent = t('seaLevel');
  placeLabel.node.textContent = t('positions')[0].start;
  nestLabel.node.textContent = t('positions')[0].target;
  scene.background = new THREE.Color(m === 1 ? 0x9eb8d4 : m === 2 ? 0xb7d4ea : 0x8ec8ea);
}

function screenOf(pos) {
  const rect = canvas.getBoundingClientRect();
  const p = pos.clone().project(camera);
  return { x: (p.x * 0.5 + 0.5) * rect.width, y: (-p.y * 0.5 + 0.5) * rect.height, z: p.z };
}

function updateLabels() {
  const panelLeft = innerWidth > 960 ? $('#sidePanel').getBoundingClientRect().left : innerWidth;
  const panelTop = innerWidth <= 960 ? $('#sidePanel').getBoundingClientRect().top : innerHeight;
  const statusBox = $('#status').getBoundingClientRect();
  const topLimit = Math.max(62, statusBox.bottom + 4);
  const a = screenOf(new THREE.Vector3(-1.7, yOf(0), 0.28));
  const b = screenOf(new THREE.Vector3(-1.7, yOf(1), 0.28));
  const spacing = Math.abs(a.y - b.y);
  const showAllTicks = spacing >= 22;
  const keep = new Set([0, mission().start, mission().target, state.position]);
  labels.forEach((label) => {
    if (!label.visible) { label.node.style.visibility = 'hidden'; return; }
    const p = label.getPos().clone().project(camera);
    const rect = canvas.getBoundingClientRect();
    const x = (p.x * 0.5 + 0.5) * rect.width;
    const y = (-p.y * 0.5 + 0.5) * rect.height;
    const w = label.node.offsetWidth || 28;
    const h = label.node.offsetHeight || 20;
    let drawX = x;
    let hidden = p.z > 1 || drawX - w / 2 < 4 || drawX + w / 2 > panelLeft - 6 || y - h / 2 < topLimit || y + h / 2 > panelTop - 4;
    if (label.value !== undefined && !showAllTicks) {
      const oddKept = [...keep].filter((value) => value % 2 !== 0);
      const crowdedByOdd = label.value % 2 === 0 && oddKept.some((value) => Math.abs(value - label.value) === 1) && spacing < (h + 1);
      if (!keep.has(label.value) && (label.value % 2 !== 0 || crowdedByOdd)) hidden = true;
    }
    label.node.style.left = drawX + 'px';
    label.node.style.top = y + 'px';
    label.node.style.visibility = hidden ? 'hidden' : 'visible';
  });
  const tickY = screenOf(new THREE.Vector3(-1.7, yOf(state.position), 0.28)).y;
  const craftY = screenOf(new THREE.Vector3(craft.position.x, craft.position.y, craft.position.z)).y;
  canvas.dataset.alignDelta = String(Math.abs(craftY - tickY));
  canvas.dataset.craftY = craftY.toFixed(2);
  canvas.dataset.tickY = tickY.toFixed(2);
}

function applyCamera() {
  const portrait = innerWidth <= 960;
  const usable = (innerWidth > 960 ? $('#sidePanel').getBoundingClientRect().left : innerWidth) / innerWidth;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  const span = portrait ? 6.4 : 6.6;
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const byWidth = span / (tanV * camera.aspect * usable);
  const statusBox = $('#status').getBoundingClientRect();
  const topPx = Math.max(68, statusBox.bottom + 8);
  const bottomPx = portrait ? $('#sidePanel').getBoundingClientRect().top - 8 : innerHeight - 10;
  const band = Math.max(180, bottomPx - topPx);
  const worldSpan = portrait ? 9.85 : 9.6;
  const byBand = (worldSpan / 2) / tanV * (innerHeight / band);
  const dist = Math.max(byWidth, byBand);
  camera.position.set(0.15, 0, dist);
  const look = new THREE.Vector3(0, 0, 0);
  look.x += (0.5 - usable / 2) * 2 * dist * tanV * camera.aspect;
  const bandMid = (topPx + bottomPx) / 2;
  const ndcMid = 1 - 2 * (bandMid / innerHeight);
  look.y = -ndcMid * dist * tanV;
  camera.lookAt(look);
}
function resize() {
  if (!renderer) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, softwareGL ? 1 : 2));
  renderer.setSize(innerWidth, innerHeight, false);
  applyCamera();
}

function setStatus(text, tone = '') {
  const status = $('#status');
  status.textContent = text;
  status.className = 'status' + (tone ? ' ' + tone : '');
}

function feedbackText() {
  const level = state.mission;
  if (state.feedback === 'wrong') {
    const wrong = t('wrong')[level];
    return typeof wrong === 'function' ? wrong(formatInt(state.position)) : wrong;
  }
  if (state.feedback === 'correct') return t('correct')[level];
  if (state.feedback === 'hint') return t('hints')[level];
  if (state.feedback === 'moved') return t('moved', state.lastStep, formatInt(state.position), formatInt(mission().target));
  if (state.feedback === 'selected' && state.selected !== null) {
    const label = t('answerLabels')[level - 1][state.selected];
    return t('selected')[level](label);
  }
  return t('lessons')[level].start;
}

function renderAnswers() {
  const host = $('#answerControls');
  host.replaceChildren();
  if (mission().mode !== 'answer') return;
  const labelsFor = t('answerLabels')[state.mission - 1];
  const subs = t('answerSubs')[state.mission - 1];
  labelsFor.forEach((label, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'answer-btn';
    button.dataset.answer = String(index);
    button.disabled = state.solved || demo.active;
    if (state.selected === index) button.classList.add('is-selected');
    if (state.feedback === 'wrong' && state.selected === index) button.classList.add('is-wrong');
    if (state.solved && index === mission().correct) button.classList.add('is-right');
    button.innerHTML = '<strong>' + label + '</strong><small>' + subs[index] + '</small>';
    button.addEventListener('click', () => selectAnswer(index));
    host.append(button);
  });
}

function renderNav() {
  const nav = $('#missionNav');
  nav.replaceChildren();
  for (let index = 0; index < MISSIONS.length; index += 1) {
    const dot = document.createElement('span');
    const done = index < state.mission || (index === state.mission && state.solved);
    dot.textContent = done ? '✓' : String(index + 1);
    if (done) dot.className = 'is-done';
    if (index === state.mission) dot.classList.add('is-current');
    nav.append(dot);
  }
  nav.setAttribute('aria-label', t('navLabel'));
}

function render() {
  const lesson = t('lessons')[state.mission];
  $('#missionKicker').textContent = lesson.kicker;
  $('#missionTitle').textContent = lesson.title;
  $('#missionPrompt').textContent = lesson.prompt;
  $('#missionNumber').textContent = String(state.mission + 1);
  $('#controlTitle').textContent = t('controlTitles')[state.mission];
  $('#ruleText').textContent = t('rules')[state.mission];
  const tone = state.feedback === 'wrong' ? 'bad' : state.feedback === 'correct' ? 'good' : '';
  setStatus(feedbackText(), tone);
  $('#shaft').dataset.result = state.solved ? 'right' : state.feedback === 'wrong' ? 'wrong' : 'idle';
  $('#currentValue').textContent = formatInt(state.position);
  const names = t('positions')[state.mission];
  $('#positionName').textContent = state.position === mission().start ? names.start : (state.solved ? names.target : '');
  const delta = changeBetween(mission().start, state.position);
  $('#journeyValue').textContent = formatInt(delta);
  $('#equation').textContent = formatInt(mission().start) + ' + ' + (delta < 0 ? '(' + formatInt(delta) + ')' : formatInt(delta)) + ' = ' + formatInt(state.position);
  $('#targetValue').textContent = t('targetValues')[state.mission];
  $('#targetLabel').textContent = names.target;
  const moving = mission().mode === 'move';
  $('#moveControls').hidden = !moving;
  $('#answerControls').hidden = moving;
  $('#checkLabel').textContent = moving ? t('arrive') : t('check');
  $('#checkBtn').hidden = state.solved;
  $('#checkBtn').disabled = demo.active;
  $('#nextBtn').hidden = !state.solved || demo.active;
  $('#nextBtn').querySelector('span') && ($('#nextBtn').querySelector('span').textContent = state.mission === MISSIONS.length - 1 ? t('finish') : t('next'));
  document.querySelectorAll('[data-step]').forEach((button) => { button.disabled = state.solved || demo.active; });
  renderAnswers();
  renderNav();
  $('#course').inert = state.completed;
  $('#finale').hidden = !state.completed;
  $('#deepFlash').hidden = !state.completed;
  if (state.completed) requestAnimationFrame(() => $('#playAgainBtn').focus());
  $('#soundBtn').textContent = sound.muted ? '🔇' : '🔊';
  $('#soundBtn').setAttribute('aria-pressed', String(sound.muted));
  syncScene();
}

function moveCraft(step) {
  if (demo.active || state.solved || mission().mode !== 'move') return;
  const next = clampMove(state.position, step, mission().min, mission().max);
  state.lastStep = next - state.position;
  state.position = next;
  state.moved = true;
  state.feedback = 'moved';
  sound.select();
  saveState();
  render();
}
function selectAnswer(index) {
  if (demo.active || state.solved || mission().mode !== 'answer') return;
  state.selected = index;
  state.feedback = 'selected';
  sound.select();
  saveState();
  render();
}
function check() {
  if (demo.active || state.solved) return;
  if (mission().mode === 'move') {
    if (!state.moved) {
      setStatus(t('chooseFirst')[0]);
      sound.error();
      return;
    }
    if (state.position !== mission().target) {
      state.feedback = 'wrong';
      sound.error();
      saveState();
      render();
      return;
    }
  } else {
    if (state.selected === null) {
      setStatus(t('chooseFirst')[state.mission]);
      sound.error();
      return;
    }
    if (state.selected !== mission().correct) {
      state.feedback = 'wrong';
      sound.error();
      saveState();
      render();
      return;
    }
    state.position = mission().target;
  }
  state.solved = true;
  state.feedback = 'correct';
  sound.success();
  window.cool?.stage?.('mission' + (state.mission + 1));
  saveState();
  render();
}
function nextMission() {
  if (!state.solved || demo.active) return;
  if (state.mission < MISSIONS.length - 1) {
    const next = state.mission + 1;
    state = { mission: next, position: MISSIONS[next].start, selected: null, solved: false, completed: false, feedback: 'start', moved: false, lastStep: 0 };
    saveState();
    render();
    return;
  }
  state.completed = true;
  saveState();
  window.cool?.complete?.();
  render();
}
function resetMission() {
  if (demo.active) return;
  state.position = mission().start;
  state.selected = null;
  state.solved = false;
  state.feedback = 'start';
  state.moved = false;
  state.lastStep = 0;
  saveState();
  render();
}
function playAgain() {
  state = freshState();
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
  render();
}

$('#moveControls').addEventListener('click', (event) => {
  const button = event.target.closest('[data-step]');
  if (!button) return;
  moveCraft(Number(button.dataset.step));
});
$('#checkBtn').addEventListener('click', check);
$('#nextBtn').addEventListener('click', nextMission);
$('#resetBtn').addEventListener('click', resetMission);
$('#hintBtn').addEventListener('click', () => { if (!demo.active) { state.feedback = 'hint'; saveState(); render(); sound.select(); } });
$('#playAgainBtn').addEventListener('click', playAgain);
$('#soundBtn').addEventListener('click', () => {
  sound.muted = !sound.muted;
  try { localStorage.setItem(SOUND_KEY, sound.muted ? '1' : '0'); } catch {}
  render();
});
$('#langBtn').addEventListener('click', () => window.cool.preferences.toggleLang());
$('#themeBtn').addEventListener('click', () => window.cool.preferences.toggleTheme());
$('#demoBtn').addEventListener('click', () => demo.active ? stopDemo() : startDemo());
$('#demoCloseBtn').addEventListener('click', stopDemo);
$('#demoPrevBtn').addEventListener('click', () => { if (demo.step > 0) applyDemoStep(demo.step - 1); });
$('#demoNextBtn').addEventListener('click', () => { if (demo.step >= 4) stopDemo(); else applyDemoStep(demo.step + 1); });

window.cool.bindI18n(I18N, {
  onChange({ t: translate, lang: next }) {
    lang = next;
    t = translate;
    document.title = t('doc');
    $('#langBtn').textContent = lang === 'zh' ? 'EN' : '中';
    render();
    if (demo.active) applyDemoStep(demo.step);
  },
});

resize();
render();
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  tentacles.forEach((arm) => {
    arm.rotation.z = Math.sin(now / 420 + arm.userData.phase) * 0.22;
  });
  octopus.position.y = yOf(-3) + Math.sin(now / 520) * 0.03;
  bird.rotation.y = Math.sin(now / 700) * 0.2;
  renderer.render(scene, camera);
  updateLabels();
}
window.addEventListener('resize', resize);
requestAnimationFrame(frame);
