import * as THREE from 'three';
import {
  TARGETS, WALL_NUMBERS, FACTOR_CHOICES, isPrime, validSplit, product,
  recipeText, splitLeaves, wallMismatches, factorTree, leafValues,
} from './model.mjs';

const STORAGE_KEY = 'kidslab.crystal-cave';
const SOUND_KEY = 'kidslab.sound.muted';
const $ = (s) => document.querySelector(s);

const I18N = {
  zh: {
    doc: '因数水晶洞 · KidsLab', back: '返回平台', title: '因数水晶洞',
    guidedDemo: '完整演示', demoWhatTag: '这是什么', demoHowTag: '怎么玩',
    demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始玩',
    selectedCrystal: '当前水晶', chooseHammer: '选择因数锤', tuningFork: '3 号音叉',
    findMultiples: '点亮所有 3 的倍数', forkLabel: '敲响 3 号音叉', checkWall: '检查共振矿墙',
    notes: '探险记录', reset: '重探本厅', hint: '问问引路蝙蝠', next: '深入下一层',
    finish: '领取宇宙配方', playAgain: '重新勘探', pouch: '原石袋',
    soundOff: '关闭声音', soundOn: '打开声音', theme: '切换主题',
    emptyHistory: '第一锤还没有落下……',
    splitRecord: (from, a, b) => from + ' 裂成 ' + a + ' × ' + b,
    primeRecord: (values) => '收集质数原石：' + values.join('、'),
    invalidSplit: (value, a, b) => a + ' × ' + b + ' 不等于 ' + value + '，水晶只是晃了晃。换一把锤！',
    validSplit: (value, a, b) => '咔嚓！' + value + ' 沿着因数裂缝分成了 ' + a + ' 和 ' + b + '。',
    factorSolved: (value, recipe) => value + ' 已全部变成质数原石：' + recipe + '。',
    uniqueDiscovery: '两条矿脉都敲到底了。质数原石会组成每个数独一无二的宇宙配方！',
    selectWall: '敲响 3 号音叉，再点亮矿墙上所有 3 的倍数。',
    forkStatus: '嗡——凡是能写成 3 × 某个正整数的水晶，都会与 3 号音叉共振。',
    wallWrong: '还有水晶发错了光，或有 3 的倍数没亮。错误选择已标红，可以原地调整。',
    wallSolved: '整面矿墙共振成功！12、15、18、21、24、27、30 都是 3 的倍数。',
    wallRecord: (values) => '3 的倍数：' + values.join('、'),
    explorer: '勘探员',
    hints: [
      '找两个都大于 1、相乘正好等于 12 的数。质数 2 和 3 已经不能再敲。',
      '18 可以先裂成 3 × 6，也可以先裂成 2 × 9；只要继续敲到底，原石袋会一样。',
      '从 3 × 4、3 × 5、3 × 6 一路数到 3 × 10，就能找到墙上所有共振水晶。',
    ],
    missions: [
      { kicker: '第一矿层 · 紫晶裂谷', title: '把 12 敲成质数原石', prompt: '选择真正相乘等于水晶数字的因数锤。', start: '12 能被哪两个大于 1 的整数整齐敲开？' },
      { kicker: '第二矿层 · 双路晶脉', title: '追踪 18 的秘密配方', prompt: '从不同裂缝出发，最后都会抵达同一袋质数。', start: '18 有不止一条裂缝。选一条，继续敲到全是质数。' },
      { kicker: '第三矿层 · 共振长廊', title: '让 3 的倍数一起发光', prompt: '同一个数的倍数，会回应它的音叉。', start: '敲响 3 号音叉，再点亮矿墙上所有 3 的倍数。' },
    ],
    certificateKicker: '因数水晶洞勘探完成', certificateTitle: '宇宙配方证书',
    certificateText: '无论从哪条裂缝开始，同一个数最后都会留下同一袋质数原石，只是排列顺序可能不同。',
    demo: [
      { title: '第 1 步：走进水晶洞', what: '这里是因数水晶洞。每块水晶上的数字，可以沿着因数裂缝敲开。', how: '先看当前水晶，再看右侧的因数锤。' },
      { title: '第 2 步：选对因数锤', what: '如果两个大于 1 的整数相乘等于这块水晶，它们就是它的因数。', how: '点一把锤。乘积不等于水晶时，水晶只晃一下，不会裂开。' },
      { title: '第 3 步：敲到质数为止', what: '质数只有 1 和它本身两个正因数，不能再敲开。合数还能继续分解。', how: '继续敲合数，直到袋子里全是质数原石。' },
      { title: '第 4 步：不同裂缝，同一袋原石', what: '同一个合数可以从不同裂缝开始，最后留下的质数原石相同，只是顺序可能不同。', how: '第二洞厅可以换一条裂缝，再对照原石袋。' },
      { title: '第 5 步：点亮 3 的倍数', what: '3 的倍数都能写成 3 × 某个正整数。', how: '第三洞厅先敲响 3 号音叉，再点亮矿墙上所有 3 的倍数，然后检查。演示不会改掉你的进度。' },
    ],
  },
  en: {
    doc: 'Factor Crystal Cave · KidsLab', back: 'Back to platform', title: 'Factor Crystal Cave',
    guidedDemo: 'Guided demo', demoWhatTag: 'What is this', demoHowTag: 'How to play',
    demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Start',
    selectedCrystal: 'CURRENT CRYSTAL', chooseHammer: 'Choose a factor hammer', tuningFork: 'NO. 3 TUNING FORK',
    findMultiples: 'Light every multiple of 3', forkLabel: 'Strike the No. 3 tuning fork', checkWall: 'Check the resonance wall',
    notes: 'Expedition notes', reset: 'Restart chamber', hint: 'Ask the guide bat', next: 'Descend deeper',
    finish: 'Claim cosmic recipe', playAgain: 'Explore again', pouch: 'Stone pouch',
    soundOff: 'Turn sound off', soundOn: 'Turn sound on', theme: 'Switch theme',
    emptyHistory: 'Your first hammer strike is waiting…',
    splitRecord: (from, a, b) => from + ' cracked into ' + a + ' × ' + b,
    primeRecord: (values) => 'Prime stones collected: ' + values.join(', '),
    invalidSplit: (value, a, b) => a + ' × ' + b + ' is not ' + value + '. The crystal only wobbled—try another hammer!',
    validSplit: (value, a, b) => 'Crack! ' + value + ' split along its factor seam into ' + a + ' and ' + b + '.',
    factorSolved: (value, recipe) => value + ' is now all prime stones: ' + recipe + '.',
    uniqueDiscovery: 'Both veins are fully cracked. Prime stones form a unique cosmic recipe for each number!',
    selectWall: 'Strike the No. 3 fork, then light every multiple of 3 on the wall.',
    forkStatus: 'Hummm—every crystal that can be written as 3 × a positive whole number resonates with fork 3.',
    wallWrong: 'A wrong crystal is glowing, or a multiple of 3 is still dark. Red choices can be fixed right here.',
    wallSolved: 'Full-wall resonance! 12, 15, 18, 21, 24, 27, and 30 are all multiples of 3.',
    wallRecord: (values) => 'Multiples of 3: ' + values.join(', '),
    explorer: 'Explorer',
    hints: [
      'Find two numbers greater than 1 whose product is exactly 12. Prime numbers 2 and 3 cannot crack again.',
      '18 can begin as 3 × 6 or 2 × 9. Keep cracking and the final pouch will be the same.',
      'Count 3 × 4, 3 × 5, 3 × 6, all the way to 3 × 10 to find every resonating crystal.',
    ],
    missions: [
      { kicker: 'LAYER ONE · AMETHYST RIFT', title: 'Crack 12 into prime stones', prompt: 'Choose a factor hammer whose numbers truly multiply to the crystal.', start: 'Which two whole numbers greater than 1 crack 12 evenly?' },
      { kicker: 'LAYER TWO · THE TWIN VEINS', title: 'Trace the secret recipe of 18', prompt: 'Different first cracks still lead to the same pouch of primes.', start: '18 has more than one seam. Pick one and keep cracking until every piece is prime.' },
      { kicker: 'LAYER THREE · RESONANCE HALL', title: 'Make every multiple of 3 glow', prompt: 'Multiples of the same number answer its tuning fork.', start: 'Strike fork 3, then light every multiple of 3 on the wall.' },
    ],
    certificateKicker: 'FACTOR CRYSTAL CAVE EXPEDITION COMPLETE', certificateTitle: 'Cosmic Recipe Certificate',
    certificateText: 'Whichever seam you start with, a number leaves the same pouch of prime stones. Only their order may change.',
    demo: [
      { title: 'Step 1: Enter the crystal cave', what: 'This is Factor Crystal Cave. The number on a crystal can be cracked along a factor seam.', how: 'Look at the current crystal, then at the factor hammers on the right.' },
      { title: 'Step 2: Choose a true factor hammer', what: 'If two whole numbers greater than 1 multiply to the crystal, they are factors of it.', how: 'Tap a hammer. If the product is not the crystal, it only wobbles and does not split.' },
      { title: 'Step 3: Crack until every stone is prime', what: 'A prime has only 1 and itself as positive factors, so it cannot be cracked again. A composite can.', how: 'Keep cracking composites until the pouch holds only prime stones.' },
      { title: 'Step 4: Different seams, the same primes', what: 'A composite can start from different seams, but the prime stones are the same. Only the order may change.', how: 'In the second chamber, try another seam and compare the pouch.' },
      { title: 'Step 5: Light the multiples of 3', what: 'A multiple of 3 can be written as 3 × a positive whole number.', how: 'In the third chamber, strike fork 3, light every multiple of 3, then check the wall. The demo does not change your progress.' },
    ],
  },
};

let lang = 'zh';
let t = (key, ...args) => {
  const value = I18N[lang][key];
  return typeof value === 'function' ? value(...args) : value;
};

function freshState() {
  return {
    chamber: 0,
    factors: TARGETS.map((target) => ({ leaves: [target], history: [], solved: false })),
    resonance: [],
    resonanceSolved: false,
    completed: false,
  };
}

function loadState() {
  const fallback = freshState();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!saved || !Number.isInteger(saved.chamber) || saved.chamber < 0 || saved.chamber > 2) return fallback;
    const factors = TARGETS.map((target, index) => {
      const entry = saved.factors?.[index];
      const leaves = Array.isArray(entry?.leaves)
        ? entry.leaves.filter((value) => Number.isInteger(value) && value > 1 && value <= target)
        : [];
      if (!leaves.length || product(leaves) !== target) return fallback.factors[index];
      return {
        leaves,
        history: Array.isArray(entry.history)
          ? entry.history.filter((item) => item && Number.isInteger(item.from) && Array.isArray(item.pair) && item.pair.length === 2 && item.pair.every(Number.isInteger)).slice(0, 8)
          : [],
        solved: leaves.every(isPrime),
      };
    });
    return {
      chamber: saved.chamber,
      factors,
      resonance: Array.isArray(saved.resonance) ? [...new Set(saved.resonance.filter((value) => WALL_NUMBERS.includes(value)))] : [],
      resonanceSolved: Boolean(saved.resonanceSolved),
      completed: Boolean(saved.completed),
    };
  } catch { return fallback; }
}

let state = loadState();
let demo = { active: false, step: 0, snapshot: null };
let wrongWall = [];
let shake = 0;
let burst = 0;
let swing = 0;

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
}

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
  crack() { this.tone(480, 0.1); },
  error() { this.tone(150, 0.16, 'sawtooth'); },
  success() { this.tone(720, 0.16); },
  select() { this.tone(560, 0.08); },
  fork() { this.tone(640, 0.22, 'sine'); },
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

const canvas = $('#caveCanvas');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); }
catch { $('#nogl').hidden = false; }
const softwareGL = renderer ? detectSoftware() : false;
if (renderer) renderer.shadowMap.enabled = false;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1b1630);
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 90);

function mat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.48, metalness: 0.08, ...extra });
}
function box(parent, w, h, d, color, x, y, z, extra) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

scene.add(new THREE.HemisphereLight(0xc9d7ff, 0x2a2040, 1.15));
const key = new THREE.DirectionalLight(0xdde7ff, 1.6);
key.position.set(-2, 7, 5);
scene.add(key);
const glow = new THREE.PointLight(0xb48cff, 2.2, 16);
glow.position.set(0.2, 3.2, 1.2);
scene.add(glow);
const cyan = new THREE.PointLight(0x5ce1e6, 1.4, 14);
cyan.position.set(3.2, 2.4, 1.6);
scene.add(cyan);

const room = new THREE.Group();
scene.add(room);
box(room, 18, 0.4, 14, 0x3a3148, 0, -0.2, 0, { roughness: 0.85 });
box(room, 18, 8, 0.4, 0x2a2340, 0, 3.6, -6.2);
box(room, 0.5, 8, 12, 0x241e38, -7.2, 3.4, -1);
box(room, 0.5, 8, 12, 0x241e38, 7.0, 3.4, -1);

for (let i = 0; i < 14; i++) {
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.28 + (i % 3) * 0.08, 0), mat(i % 2 ? 0x8d6bff : 0x4fd2d8, {
    emissive: i % 2 ? 0x4a2ea8 : 0x14686e, emissiveIntensity: 0.55, roughness: 0.22, metalness: 0.15,
  }));
  crystal.position.set(-6.4 + (i % 7) * 1.75, 0.42 + (i % 3) * 0.18, -5.55);
  crystal.scale.setScalar(1.15);
  crystal.rotation.y = i * 0.4;
  room.add(crystal);
}
for (let i = 0; i < 8; i++) {
  const stal = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.1 + (i % 3) * 0.3, 6), mat(0x5a4e72));
  stal.position.set(-5.5 + i * 1.5, 5.6, -5.4);
  stal.rotation.x = Math.PI;
  room.add(stal);
}
[[-5.4, 2.2], [4.8, 2.4], [-3.6, 2.8], [3.4, 2.6]].forEach(([x, z], i) => {
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + (i % 2) * 0.15, 0), mat(0x4a425c, { roughness: 0.8 }));
  rock.position.set(x, 0.28, z);
  room.add(rock);
});
[-2.8, 2.6].forEach((x, i) => {
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), mat(i ? 0x6fe0d2 : 0xb08cff, { emissive: i ? 0x14686e : 0x4a2ea8, emissiveIntensity: 0.4, roughness: 0.25 }));
  gem.position.set(x, 0.28, 3.1);
  room.add(gem);
});
box(room, 1.6, 0.18, 0.28, 0x6b4a32, -1.4, 0.16, 3.3);
box(room, 0.16, 0.7, 0.16, 0x5a4030, -2.0, 0.35, 3.3);
box(room, 0.16, 0.7, 0.16, 0x5a4030, -0.8, 0.35, 3.3);
const cart = box(room, 1.1, 0.45, 0.7, 0x6b4a32, 4.6, 0.4, 1.8);
box(room, 0.12, 0.12, 0.12, 0x222, 4.25, 0.12, 2.05);
box(room, 0.12, 0.12, 0.12, 0x222, 4.95, 0.12, 2.05);
const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), mat(0xffe1a0, { emissive: 0xaa7020, emissiveIntensity: 0.9 }));
lamp.position.set(-4.6, 1.7, 1.2);
room.add(lamp);
box(room, 0.08, 1.6, 0.08, 0x5a4636, -4.6, 0.8, 1.2);


// rock wall texture, glowing clusters, rails, lamp halo, foreground shards
for (let i = 0; i < 16; i++) {
  const slab = box(room, 1.15, 0.7 + (i % 3) * 0.25, 0.12, i % 2 ? 0x3a3154 : 0x322a48, -6.2 + (i % 8) * 1.7, 1.3 + Math.floor(i / 8) * 1.5, -5.95, { roughness: 0.92 });
  slab.rotation.z = ((i % 5) - 2) * 0.04;
}
[[-5.6, 3.9], [-4.6, 4.6], [4.7, 4.1], [5.5, 3.4], [-2.8, 4.8], [2.6, 4.7]].forEach(([x, y], i) => {
  const cluster = new THREE.Group();
  for (let k = 0; k < 3; k++) {
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28 + k * 0.08, 0), mat(i % 2 ? 0x7af0ea : 0xb79bff, {
      emissive: i % 2 ? 0x1aa7ad : 0x6a45d6, emissiveIntensity: 0.85, roughness: 0.2, metalness: 0.18,
    }));
    gem.position.set((k - 1) * 0.28, k * 0.22, 0);
    gem.rotation.z = (k - 1) * 0.35;
    cluster.add(gem);
  }
  cluster.position.set(x, y, -5.35);
  room.add(cluster);
});
const railL = box(room, 8.6, 0.06, 0.08, 0x8a8174, 0.4, 0.05, 2.55, { metalness: 0.45, roughness: 0.35 });
const railR = box(room, 8.6, 0.06, 0.08, 0x8a8174, 0.4, 0.05, 3.05, { metalness: 0.45, roughness: 0.35 });
for (let i = 0; i < 9; i++) box(room, 0.12, 0.05, 0.7, 0x5a4030, -3.4 + i * 0.95, 0.03, 2.8);
const cartBody = box(room, 1.15, 0.55, 0.78, 0x7a5236, 2.3, 0.48, 2.8, { roughness: 0.55 });
box(room, 1.2, 0.08, 0.84, 0x5c3b28, 2.3, 0.78, 2.8);
[-0.38, 0.38].forEach((dx) => {
  [-0.28, 0.28].forEach((dz) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 12), mat(0x2a2430, { metalness: 0.4 }));
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(2.3 + dx, 0.16, 2.8 + dz);
    room.add(wheel);
  });
});
const ore = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), mat(0x8d6bff, { emissive: 0x5a38b0, emissiveIntensity: 0.7 }));
ore.position.set(2.3, 0.95, 2.8);
room.add(ore);
const halo = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.16, depthWrite: false }));
halo.position.set(-4.6, 1.7, 1.2);
room.add(halo);
const lampLight = new THREE.PointLight(0xffc878, 1.6, 7);
lampLight.position.set(-4.6, 1.8, 1.3);
scene.add(lampLight);
[[-1.6, 3.5, 0x9b7bff], [0.2, 3.8, 0x5ce1e6], [1.5, 3.4, 0xc9a6ff], [-3.3, 3.6, 0x6fe0d2], [3.5, 3.7, 0xb08cff]].forEach(([x, z, color]) => {
  const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), mat(color, { emissive: color, emissiveIntensity: 0.35, roughness: 0.25 }));
  shard.position.set(x, 0.12, z);
  shard.rotation.z = 0.6;
  room.add(shard);
});
function explorer() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), mat(0xc9843a));
  body.scale.set(1, 1.15, 0.9);
  body.position.y = 0.68;
  g.add(body);
  const vest = new THREE.Mesh(new THREE.SphereGeometry(0.41, 16, 12), mat(0x3e6d62));
  vest.scale.set(1.02, 0.7, 0.92);
  vest.position.y = 0.62;
  g.add(vest);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), mat(0xf0c7a0));
  head.position.y = 1.32;
  g.add(head);
  [-0.1, 0.1].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mat(0x1b1420));
    eye.position.set(ex, 1.36, 0.26);
    g.add(eye);
  });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.015, 6, 12, Math.PI), mat(0x6a3040));
  smile.rotation.x = Math.PI;
  smile.position.set(0, 1.22, 0.26);
  g.add(smile);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xe0b15a, { metalness: 0.25, roughness: 0.4 }));
  helmet.position.y = 1.42;
  g.add(helmet);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 16), mat(0xd4a24a));
  brim.position.y = 1.42;
  g.add(brim);
  const lampHead = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), mat(0xfff1c2, { emissive: 0xffcc66, emissiveIntensity: 0.8 }));
  lampHead.position.set(0, 1.5, 0.28);
  g.add(lampHead);
  const arm = new THREE.Group();
  arm.position.set(0.42, 0.9, 0.1);
  const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.28, 4, 8), mat(0xc9843a));
  upper.rotation.z = -0.8;
  arm.add(upper);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.7, 8), mat(0x6b4428));
  handle.position.set(0.28, 0.15, 0.1);
  handle.rotation.z = -0.6;
  arm.add(handle);
  const headPick = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.08), mat(0xb7c0cc, { metalness: 0.6, roughness: 0.3 }));
  headPick.position.set(0.48, 0.42, 0.1);
  arm.add(headPick);
  g.add(arm);
  g.userData.arm = arm;
  return g;
}
const miner = explorer();
miner.position.set(-3.15, 0, 1.7);
miner.scale.setScalar(1.12);
room.add(miner);

const bat = new THREE.Group();
const batBody = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mat(0x3a3048));
bat.add(batBody);
[-1, 1].forEach((side) => {
  const wing = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), mat(0x4a3d5c));
  wing.scale.set(1.4, 0.25, 0.7);
  wing.position.x = side * 0.28;
  bat.add(wing);
  wing.userData.side = side;
});
bat.position.set(2.6, 3.4, -1.2);
room.add(bat);

const treeRoot = new THREE.Group();
treeRoot.position.set(-0.15, 0.45, 0.6);
room.add(treeRoot);
const wallRoot = new THREE.Group();
wallRoot.position.set(-0.1, 0.55, -0.2);
room.add(wallRoot);

function numberTexture(text, prime) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = prime ? '#e7fffb' : '#f4ecff';
  ctx.font = 'bold 120px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(text), 128, 136);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function crystalMesh(value, prime, selected) {
  const g = new THREE.Group();
  const color = prime ? 0x5ce1e6 : 0x9b7bff;
  const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), mat(color, {
    emissive: prime ? 0x1b8f96 : 0x5a38b0,
    emissiveIntensity: selected ? 0.95 : 0.45,
    roughness: 0.18,
    metalness: 0.2,
    transparent: true,
    opacity: 0.92,
  }));
  mesh.scale.set(0.85, 1.25, 0.85);
  mesh.position.y = 0.85;
  g.add(mesh);
  const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: numberTexture(value, prime), transparent: true, depthTest: false }));
  label.center.set(0.5, 0.5);
  label.scale.set(0.72, 0.72, 1);
  label.position.set(0, 0.86, 0.15);
  label.visible = false;
  g.add(label);
  g.userData.numberSprite = label;
  g.userData.value = value;
  return g;
}

function clearGroup(group) {
  while (group.children.length) group.remove(group.children[0]);
}

function currentFactor() {
  return state.chamber < 2 ? state.factors[state.chamber] : null;
}
function selectedCompositeIndex() {
  return currentFactor()?.leaves.findIndex((value) => !isPrime(value)) ?? -1;
}
function selectedComposite() {
  const index = selectedCompositeIndex();
  return index >= 0 ? currentFactor().leaves[index] : null;
}

function layoutTree() {
  clearGroup(treeRoot);
  const factor = currentFactor();
  if (!factor) return;
  const nodes = factorTree(TARGETS[state.chamber], factor.history);
  const leaves = leafValues(nodes);
  const selected = selectedComposite();
  const byDepth = new Map();
  nodes.forEach((node) => {
    if (!byDepth.has(node.depth)) byDepth.set(node.depth, []);
    byDepth.get(node.depth).push(node);
  });
  const positions = new Map();
  const maxDepth = Math.max(...nodes.map((node) => node.depth));
  nodes.forEach((node) => {
    const row = byDepth.get(node.depth);
    const index = row.indexOf(node);
    const x = (index - (row.length - 1) / 2) * 1.7;
    const y = 2.6 - node.depth * 1.35;
    positions.set(node.id, new THREE.Vector3(x, y, 0));
  });
  nodes.forEach((node) => {
    const prime = isPrime(node.value);
    const isLeaf = !nodes.some((child) => child.parent === node.id);
    const mesh = crystalMesh(node.value, prime, isLeaf && node.value === selected);
    const pos = positions.get(node.id);
    mesh.position.copy(pos);
    mesh.scale.setScalar(node.depth === 0 ? 1.05 : 0.9);
    treeRoot.add(mesh);
    if (node.parent != null) {
      const a = positions.get(node.parent);
      const b = pos;
      const dir = new THREE.Vector3().subVectors(b, a);
      const len = dir.length();
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, len, 6), mat(0xd7c7ff, { emissive: 0x6a58a8, emissiveIntensity: 0.3 }));
      seg.position.copy(a).add(b).multiplyScalar(0.5);
      seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      treeRoot.add(seg);
    }
  });
  treeRoot.userData.leaves = leaves;
  void maxDepth;
}

function layoutWall() {
  clearGroup(wallRoot);
  WALL_NUMBERS.forEach((value, index) => {
    const col = index % 5;
    const row = Math.floor(index / 5);
    const lit = state.resonance.includes(value);
    const wrong = wrongWall.includes(value);
    const mesh = crystalMesh(value, lit, false);
    mesh.position.set((col - 2) * 1.25, 2.3 - row * 1.55, 0);
    if (wrong) mesh.children[0].material.emissive = new THREE.Color(0xaa2030);
    else if (lit) mesh.children[0].material.emissiveIntensity = 1.1;
    else mesh.children[0].material.emissiveIntensity = 0.15;
    wallRoot.add(mesh);
  });
}

function syncScene() {
  const wall = state.chamber === 2;
  treeRoot.visible = !wall;
  wallRoot.visible = wall;
  if (wall) layoutWall();
  else layoutTree();
}

const labels = [];
function addLabel() {
  const node = document.createElement('div');
  node.className = 'scene-label';
  $('#labels').append(node);
  const item = { node, getPos: () => new THREE.Vector3() };
  labels.push(item);
  return item;
}
const minerLabel = addLabel();
minerLabel.getPos = () => new THREE.Vector3(-3.15, 2.45, 1.8);

const crystalLabels = [];
function syncCrystalLabels() {
  const roots = [treeRoot, wallRoot].filter((root) => root.visible);
  const items = [];
  roots.forEach((root) => {
    root.children.forEach((child) => {
      if (child.userData.value != null) items.push(child);
    });
  });
  while (crystalLabels.length < items.length) {
    const node = document.createElement('div');
    node.className = 'crystal-number';
    $('#labels').append(node);
    crystalLabels.push(node);
  }
  crystalLabels.forEach((node, index) => {
    const item = items[index];
    if (!item) { node.hidden = true; return; }
    node.hidden = false;
    node.textContent = String(item.userData.value);
    const world = new THREE.Vector3();
    item.children[0].getWorldPosition(world);
    const p = world.project(camera);
    const rect = canvas.getBoundingClientRect();
    node.style.left = ((p.x * 0.5 + 0.5) * rect.width) + 'px';
    node.style.top = ((-p.y * 0.5 + 0.5) * rect.height) + 'px';
    const panelLeft = innerWidth > 960 ? $('#sidePanel').getBoundingClientRect().left : innerWidth;
    const panelTop = innerWidth <= 960 ? $('#sidePanel').getBoundingClientRect().top : innerHeight;
    const x = (p.x * 0.5 + 0.5) * rect.width;
    const y = (-p.y * 0.5 + 0.5) * rect.height;
    node.style.visibility = (p.z > 1 || x > panelLeft - 8 || y > panelTop - 4) ? 'hidden' : 'visible';
  });
}

function updateLabels() {
  syncCrystalLabels();
  minerLabel.node.textContent = t('explorer');
  const rect = canvas.getBoundingClientRect();
  const panelLeft = innerWidth > 960 ? $('#sidePanel').getBoundingClientRect().left : innerWidth;
  const panelTop = innerWidth <= 960 ? $('#sidePanel').getBoundingClientRect().top : innerHeight;
  labels.forEach((label) => {
    const p = label.getPos().clone().project(camera);
    const x = (p.x * 0.5 + 0.5) * rect.width;
    const y = (-p.y * 0.5 + 0.5) * rect.height;
    label.node.style.left = x + 'px';
    label.node.style.top = y + 'px';
    const half = label.node.offsetWidth / 2;
    const hidden = p.z > 1 || x + half > panelLeft - 8 || x - half < 6 || y < 68 || y > panelTop - 4;
    label.node.style.visibility = hidden ? 'hidden' : 'visible';
  });
}

function applyCamera() {
  const portrait = innerWidth <= 960;
  const usable = (innerWidth > 960 ? $('#sidePanel').getBoundingClientRect().left : innerWidth) / innerWidth;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  const span = portrait ? 3.8 : 5.4;
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const byWidth = span / (tanV * camera.aspect * usable);
  const byHeight = (portrait ? 4.2 : 3.8) / tanV;
  const dist = Math.max(byWidth, byHeight);
  const elevation = portrait ? 0.42 : 0.32;
  camera.position.set(0, Math.sin(elevation) * dist + 0.8, Math.cos(elevation) * dist);
  const look = new THREE.Vector3(-0.15, 1.5, 0);
  look.x += (0.5 - usable / 2) * 2 * dist * tanV * camera.aspect;
  if (portrait) {
    const panelTop = $('#sidePanel').getBoundingClientRect().top;
    const visible = Math.max(0.28, panelTop / innerHeight);
    look.y -= (0.5 - visible / 2) * 2 * dist * tanV;
    look.y += 1.15;
  }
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

function render(resetStatus = true) {
  const mission = t('missions')[state.chamber];
  const factor = currentFactor();
  const selected = selectedComposite();
  document.title = t('doc');
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  $('#chamberNumber').textContent = String(state.chamber + 1);
  $('#missionKicker').textContent = mission.kicker;
  $('#missionTitle').textContent = mission.title;
  $('#missionPrompt').textContent = mission.prompt;
  if (resetStatus) {
    if (state.chamber < 2 && factor.solved) {
      const recipe = recipeText(factor.leaves);
      setStatus(state.chamber === 1 ? t('uniqueDiscovery') : t('factorSolved', TARGETS[state.chamber], recipe), 'good');
    } else if (state.chamber === 2 && state.resonanceSolved) setStatus(t('wallSolved'), 'good');
    else setStatus(mission.start);
  }
  $('#progressDots').innerHTML = [0, 1, 2].map((index) => {
    const done = index < state.chamber || state.completed;
    const current = index === state.chamber && !state.completed;
    return '<span class="' + (done ? 'is-done' : current ? 'is-current' : '') + '"><b>' + (done ? '✓' : index + 1) + '</b></span>';
  }).join('');
  $('#factorTools').hidden = state.chamber === 2;
  $('#resonanceTools').hidden = state.chamber !== 2;
  if (factor) {
    $('#selectedValue').textContent = String(selected ?? TARGETS[state.chamber]);
    $('#factorOptions').innerHTML = selected
      ? (FACTOR_CHOICES[selected] || []).map(([a, b], index) =>
        '<button class="factor-choice" type="button" data-factor="' + index + '" data-a="' + a + '" data-b="' + b + '">' + a + ' × ' + b + '</button>').join('')
      : '';
    const primes = factor.leaves.filter(isPrime);
    $('#primePouch').innerHTML = primes.length ? primes.map((value) => '<span><b>' + value + '</b></span>').join('') : '<span><b>?</b></span>';
    $('#historyList').innerHTML = factor.history.length
      ? [...factor.history.map(({ from, pair }) => '<li>' + t('splitRecord', from, pair[0], pair[1]) + '</li>'),
        ...(factor.solved ? ['<li>' + t('primeRecord', [...factor.leaves].sort((a, b) => a - b)) + '</li>'] : [])].join('')
      : '<li class="empty">' + t('emptyHistory') + '</li>';
  } else {
    $('#primePouch').innerHTML = '<span><b>2</b></span><span><b>3</b></span><span><b>5</b></span><span><b>7</b></span>';
    $('#numberWall').innerHTML = WALL_NUMBERS.map((value) =>
      '<button class="number-stone ' + (wrongWall.includes(value) ? 'is-wrong' : '') + '" type="button" data-number="' + value + '" aria-pressed="' + state.resonance.includes(value) + '">' + value + '</button>').join('');
    $('#historyList').innerHTML = state.resonanceSolved
      ? '<li>' + t('wallRecord', WALL_NUMBERS.filter((value) => value % 3 === 0)) + '</li>'
      : '<li class="empty">' + t('selectWall') + '</li>';
  }
  const solved = state.chamber < 2 ? factor.solved : state.resonanceSolved;
  $('#nextBtn').hidden = !solved || demo.active;
  $('#nextBtn').querySelector('span').textContent = state.chamber === 2 ? t('finish') : t('next');
  $('#soundBtn').setAttribute('aria-label', sound.muted ? t('soundOn') : t('soundOff'));
  $('#soundBtn').setAttribute('aria-pressed', String(sound.muted));
  $('#soundBtn').textContent = sound.muted ? '🔇' : '🔊';
  $('#themeBtn').setAttribute('aria-label', t('theme'));
  $('#themeBtn').textContent = document.documentElement.dataset.theme === 'light' ? '🌙' : '☀️';
  $('#langBtn').textContent = lang === 'zh' ? 'EN' : '中';
  $('#forkBtn').setAttribute('aria-label', t('forkLabel'));
  syncScene();
}

function splitCrystal(pair) {
  if (demo.active) return;
  const factor = currentFactor();
  const index = selectedCompositeIndex();
  if (!factor || index < 0 || factor.solved) return;
  const value = factor.leaves[index];
  const [a, b] = pair;
  swing = 1;
  if (!validSplit(value, a, b)) {
    setStatus(t('invalidSplit', value, a, b), 'bad');
    shake = 1;
    sound.error();
    window.cool?.track?.('strike_wrong_factor', { chamber: state.chamber + 1, crystal: value });
    return;
  }
  const next = splitLeaves(factor.leaves, index, a, b);
  factor.leaves = next;
  factor.history.push({ from: value, pair: [a, b] });
  factor.solved = factor.leaves.every(isPrime);
  burst = 1;
  sound.crack();
  if (factor.solved) {
    const recipe = recipeText(factor.leaves);
    setStatus(state.chamber === 1 ? t('uniqueDiscovery') : t('factorSolved', TARGETS[state.chamber], recipe), 'good');
    sound.success();
    window.cool?.stage?.('chamber' + (state.chamber + 1));
  } else setStatus(t('validSplit', value, a, b), 'good');
  saveState();
  render(false);
}

function toggleWallNumber(value) {
  if (demo.active || state.resonanceSolved) return;
  const index = state.resonance.indexOf(value);
  if (index >= 0) state.resonance.splice(index, 1);
  else state.resonance.push(value);
  wrongWall = wrongWall.filter((number) => number !== value);
  sound.select();
  saveState();
  render(false);
}
function ringFork() {
  if (demo.active) return;
  setStatus(t('forkStatus'));
  sound.fork();
  burst = 1;
}
function checkWall() {
  if (demo.active || state.resonanceSolved) return;
  wrongWall = wallMismatches(state.resonance);
  if (wrongWall.length) {
    setStatus(t('wallWrong'), 'bad');
    sound.error();
    render(false);
    return;
  }
  state.resonanceSolved = true;
  setStatus(t('wallSolved'), 'good');
  sound.success();
  window.cool?.stage?.('chamber3');
  saveState();
  render(false);
}
function resetChamber() {
  if (demo.active) return;
  if (state.chamber < 2) state.factors[state.chamber] = { leaves: [TARGETS[state.chamber]], history: [], solved: false };
  else { state.resonance = []; state.resonanceSolved = false; wrongWall = []; }
  saveState();
  render();
}
function showCertificate() {
  state.completed = true;
  $('#certificate').hidden = false;
  $('#course').inert = true;
  requestAnimationFrame(() => $('#playAgainBtn').focus());
}
function hideCertificate() {
  $('#certificate').hidden = true;
  $('#course').inert = false;
}
function nextChamber() {
  const solved = state.chamber < 2 ? currentFactor().solved : state.resonanceSolved;
  if (!solved || demo.active) return;
  if (state.chamber < 2) {
    state.chamber += 1;
    wrongWall = [];
    saveState();
    render();
    return;
  }
  state.completed = true;
  saveState();
  window.cool?.complete?.();
  sound.success();
  showCertificate();
}
function playAgain() {
  hideCertificate();
  state = freshState();
  wrongWall = [];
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
  swing = 1;
}
function startDemo() {
  demo.active = true;
  demo.snapshot = JSON.parse(JSON.stringify({ state, wrongWall }));
  $('#demoCard').hidden = false;
  applyDemoStep(0);
  render(false);
}
function stopDemo() {
  demo.active = false;
  $('#demoCard').hidden = true;
  if (demo.snapshot) {
    state = demo.snapshot.state;
    wrongWall = demo.snapshot.wrongWall;
  }
  render();
  if (state.completed) showCertificate();
}

$('#factorOptions').addEventListener('click', (event) => {
  const button = event.target.closest('[data-factor]');
  if (!button) return;
  splitCrystal([Number(button.dataset.a), Number(button.dataset.b)]);
});
$('#numberWall').addEventListener('click', (event) => {
  const button = event.target.closest('[data-number]');
  if (!button) return;
  toggleWallNumber(Number(button.dataset.number));
});
$('#forkBtn').addEventListener('click', ringFork);
$('#checkWallBtn').addEventListener('click', checkWall);
$('#resetBtn').addEventListener('click', resetChamber);
$('#hintBtn').addEventListener('click', () => { if (!demo.active) { setStatus(t('hints')[state.chamber]); sound.select(); } });
$('#nextBtn').addEventListener('click', nextChamber);
$('#playAgainBtn').addEventListener('click', playAgain);
$('#soundBtn').addEventListener('click', () => {
  sound.muted = !sound.muted;
  try { localStorage.setItem(SOUND_KEY, sound.muted ? '1' : '0'); } catch {}
  render(false);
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
    render();
    if (demo.active) applyDemoStep(demo.step);
    if (state.completed) showCertificate();
  },
});

if (state.completed) showCertificate();
resize();
render();

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  miner.position.y = Math.sin(now / 480) * 0.03;
  miner.rotation.y = Math.sin(now / 1100) * 0.12;
  if (swing > 0) swing = Math.max(0, swing - dt * 2.2);
  miner.userData.arm.rotation.z = -swing * 0.9;
  bat.position.y = 3.4 + Math.sin(now / 360) * 0.18;
  bat.position.x = 2.6 + Math.sin(now / 1400) * 0.4;
  bat.children.forEach((wing) => {
    if (wing.userData.side) wing.rotation.z = wing.userData.side * Math.sin(now / 120) * 0.45;
  });
  if (shake > 0) shake = Math.max(0, shake - dt * 2);
  if (burst > 0) burst = Math.max(0, burst - dt * 1.6);
  treeRoot.rotation.z = shake ? Math.sin(now / 40) * 0.05 * shake : 0;
  treeRoot.children.forEach((child, index) => {
    if (child.userData.value && child.children[0]) child.children[0].rotation.y = now / 1800 + index * 0.2;
  });
  renderer.render(scene, camera);
  updateLabels();
}
window.addEventListener('resize', resize);
requestAnimationFrame(frame);
