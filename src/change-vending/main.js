import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { DENOMS, changeDue, trayTotal, judgeChange } from './model.mjs';

const $ = (s) => document.querySelector(s);
const canvas = $('#stage');
const nogl = $('#nogl');

const LEVELS = [
  { price: 350, paid: 500, icon: 'juice', customer: 'rabbit', inventory: null },
  { price: 320, paid: 500, icon: 'cookie', customer: 'fox', inventory: { 100: 2, 50: 0, 10: 3 }, exchange: true },
  { price: 730, paid: 1000, icon: 'rice', customer: 'panda', inventory: { 100: 2, 50: 1, 10: 2 } },
];

const I18N = {
  zh: {
    doc: '找零售货机 · KidsLab', back: '返回平台', title: '找零售货机', guidedDemo: '完整演示', controls: '售货台', workbench: '售货台',
    level: '关卡', paidLabel: '顾客投入', trayLabel: '托盘里', clear: '清空托盘', dispense: '叮！弹出找零',
    exchange: '把 1 元换成 10 个 1 角', hint: '💡 给我一点提示', reset: '重新开始',
    camHero: '全景', camMachine: '售货机', camTray: '托盘', camTop: '俯瞰',
    camHint: '点硬币放进托盘 · 金额刚好再弹出找零',
    demoWhatTag: '这是什么', demoHowTag: '怎么玩', demoPrev: '上一步', demoNext: '下一步', demoFinish: '完成演示',
    levels: ['果汁站', '换钱关', '午餐铃'],
    missions: ['给兔兔找回果汁零钱', '零钱不够，先换钱再找零', '为熊猫配出刚好的零钱'],
    products: ['来一瓶果汁！', '我要一袋星星饼！', '午餐要一份饭团！'],
    start: (amount) => '应找 ' + amount + '。点硬币放进托盘，凑好再弹出去！',
    exact: '刚刚好！可以把零钱弹给顾客啦。',
    short: (amount) => '还差 ' + amount + '，再看看哪种硬币最合适。',
    over: (amount) => '多放了 ' + amount + '。点减号拿回几枚，再试一次。',
    unavailable: '这个零钱筒空啦！可以换钱，或者改用别的面额。',
    wrong: (current, target) => '托盘里是 ' + current + '，应找 ' + target + '。零钱还在托盘里，改好就能再试！',
    exchangeReady: '1 元纸币可以换成 10 个 1 角，总金额不会变。',
    exchanged: '哗啦！1 元变成了 10 个 1 角，现在够找零啦。',
    cannotExchange: '没有空闲的 1 元纸币可以换啦。',
    hints: [
      '先算 5 元减 3 元 5 角。可以先放 1 元，再想还差多少。',
      '机器只有 3 个 1 角，不够找 8 角。先把一张 1 元换开。',
      '2 元 7 角可以拆成 2 个 1 元、1 个 5 角和 2 个 1 角。',
    ],
    coinNames: { 100: '1 元', 50: '5 角', 10: '1 角' },
    addCoin: (name) => '添加 ' + name,
    removeCoin: (name) => '拿回一个' + name,
    selected: (count) => '已放 ' + count + ' 个',
    stock: (count) => '剩 ' + count + ' 个',
    unlimited: '充足',
    equation: (paid, price, change) => paid + ' − ' + price + ' = 应找 ' + change,
    completeTitles: ['果汁零钱准确弹出！', '换开纸币，饼干零钱也找对了！', '三位顾客都拿到了正确零钱！'],
    completeTexts: [
      '5 元减 3 元 5 角等于 1 元 5 角。把金额都看成“角”，就是 50 − 35 = 15。',
      '1 元换成 10 个 1 角后，总金额没变，但小面额够用了。',
      '找零就是“付款金额 − 商品价格”。不同硬币组合，也能凑出同一个金额。',
    ],
    next: '下一位顾客', replay: '重新开店', locked: '先服务好前一位顾客',
    orderDone: '找零成功',
  },
  en: {
    doc: 'Change Machine · KidsLab', back: 'Back to platform', title: 'Change Machine', guidedDemo: 'Guided demo', controls: 'Vending desk', workbench: 'Vending desk',
    level: 'Level', paidLabel: 'Paid', trayLabel: 'In tray', clear: 'Clear tray', dispense: 'Ding! Dispense change',
    exchange: 'Exchange ¥1 for ten 10-jiao coins', hint: '💡 Give me a hint', reset: 'Restart',
    camHero: 'Overview', camMachine: 'Machine', camTray: 'Tray', camTop: 'Top',
    camHint: 'Tap coins into the tray · dispense when the amount is exact',
    demoWhatTag: 'What is this', demoHowTag: 'How to play', demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Finish demo',
    levels: ['Juice Stop', 'Exchange', 'Lunch Bell'],
    missions: ['Return the rabbit’s juice change', 'Exchange money before making change', 'Make exact change for the panda'],
    products: ['One juice, please!', 'A bag of star cookies!', 'A rice ball for lunch!'],
    start: (amount) => 'Change due: ' + amount + '. Tap coins into the tray, then dispense.',
    exact: 'Exact! You can dispense the change.',
    short: (amount) => 'Still short by ' + amount + '. Try another coin.',
    over: (amount) => 'Over by ' + amount + '. Remove a coin and try again.',
    unavailable: 'That coin tube is empty. Exchange money, or use another coin.',
    wrong: (current, target) => 'The tray has ' + current + ', but the change is ' + target + '. The coins stay in the tray.',
    exchangeReady: 'A ¥1 note can become ten 10-jiao coins. The total stays the same.',
    exchanged: 'Whoosh! ¥1 became ten 10-jiao coins. Now there is enough change.',
    cannotExchange: 'No spare ¥1 note left to exchange.',
    hints: [
      'First compute ¥5.00 minus ¥3.50. Put in ¥1, then see what is still missing.',
      'The machine has only three 10-jiao coins, not enough for 80 jiao. Exchange a ¥1 note first.',
      '¥2.70 can be two ¥1 coins, one 50-jiao coin and two 10-jiao coins.',
    ],
    coinNames: { 100: '¥1', 50: '50 jiao', 10: '10 jiao' },
    addCoin: (name) => 'Add ' + name,
    removeCoin: (name) => 'Take back one ' + name,
    selected: (count) => count + ' placed',
    stock: (count) => count + ' left',
    unlimited: 'Plenty',
    equation: (paid, price, change) => paid + ' − ' + price + ' = change ' + change,
    completeTitles: ['Juice change dispensed!', 'Note exchanged, cookie change is right!', 'All three customers got the right change!'],
    completeTexts: [
      '¥5.00 minus ¥3.50 is ¥1.50. In jiao, that is 50 − 35 = 15.',
      'Exchanging ¥1 for ten 10-jiao coins keeps the total, but gives smaller coins.',
      'Change is the amount paid minus the price. Different coins can make the same amount.',
    ],
    next: 'Next customer', replay: 'Open shop again', locked: 'Serve the previous customer first',
    orderDone: 'Change delivered',
  },
};

const demoText = {
  zh: [
    { title: '第 1 步：售货站', what: '这是叮当街的自动售货机。顾客投入的钱和商品价格都标在机器上。', how: '先看投入和价格，算出应该找回多少。' },
    { title: '第 2 步：算出找零', what: '应找金额 = 付款金额 − 商品价格。', how: '5 元减 3 元 5 角，应找 1 元 5 角。' },
    { title: '第 3 步：往托盘放硬币', what: '点右侧的硬币，它们会落进机器前面的托盘，面值写在硬币上。', how: '放入 1 元和 5 角，托盘合计正好 1 元 5 角。' },
    { title: '第 4 步：放错了会提示', what: '如果托盘金额不对，机器会亮红灯，并告诉你多了还是少了。', how: '只放 1 元时还差 5 角，改好就能再试。' },
    { title: '第 5 步：投币、出货、找零', what: '金额刚好时，顾客的钱进入投币口，商品落下，找零硬币滚进托盘。', how: '离开演示，从第一位顾客开始自己找零。' },
  ],
  en: [
    { title: 'Step 1: Vending stop', what: 'This is the Ding-Dong Street machine. The amount paid and the price are shown on it.', how: 'Read both amounts and work out the change.' },
    { title: 'Step 2: Compute the change', what: 'Change = amount paid − price.', how: '¥5.00 minus ¥3.50 is ¥1.50.' },
    { title: 'Step 3: Put coins in the tray', what: 'Tap a coin on the right. It drops into the tray, with its value printed on it.', how: 'Place ¥1 and 50 jiao. The tray totals ¥1.50.' },
    { title: 'Step 4: A wrong amount is flagged', what: 'If the tray is wrong, the machine lights red and says whether it is too much or too little.', how: 'With only ¥1, 50 jiao is still missing. Fix it and try again.' },
    { title: 'Step 5: Pay, vend, give change', what: 'When the amount is exact, the payment enters the slot, the product drops, and change coins roll into the tray.', how: 'Leave the demo and serve the first customer yourself.' },
  ],
};

let lang = 'zh';
try { lang = localStorage.getItem('kidslab.lang') || (navigator.language?.startsWith('zh') ? 'zh' : 'en'); } catch {}
if (lang !== 'en') lang = 'zh';
let theme = 'light';
try { theme = localStorage.getItem('kidslab.theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); } catch {}
document.documentElement.dataset.theme = theme;

const t = (key, ...args) => {
  const value = I18N[lang][key];
  return typeof value === 'function' ? value(...args) : value;
};

const SAVE_KEY = 'kidslab.change-vending';
const saved = (() => { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') || {}; } catch { return {}; } })();

let levelIndex = Math.min(LEVELS.length - 1, Math.max(0, Number(saved.level) || 0));
let unlocked = Math.min(LEVELS.length - 1, Math.max(levelIndex, Number(saved.unlocked) || 0));
let selected = { 100: 0, 50: 0, 10: 0 };
let inventory = null;
let completed = false;
let message = '';
let badUntil = 0;
let anim = null;
const demo = { active: false, step: 0, saved: null };

function level() { return LEVELS[levelIndex]; }
function target() { return changeDue(level().paid, level().price); }
function money(cents) {
  if (lang === 'en') return '¥' + (cents / 100).toFixed(2);
  const yuan = Math.floor(cents / 100);
  const jiao = Math.floor((cents % 100) / 10);
  if (yuan && jiao) return yuan + ' 元 ' + jiao + ' 角';
  if (yuan) return yuan + ' 元';
  return jiao + ' 角';
}
function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ level: levelIndex, unlocked })); } catch {}
}
function remaining(value) {
  if (!inventory) return Infinity;
  return inventory[value] - selected[value];
}

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { if (nogl) nogl.hidden = false; }
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 140);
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
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const raw = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return /swiftshader|llvmpipe|software|mesa offscreen/i.test(String(raw || ''));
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

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
function glowTexture() {
  return canvasTex(128, 128, (g) => {
    const grd = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.35, 'rgba(255,230,160,0.55)');
    grd.addColorStop(1, 'rgba(255,210,120,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
  });
}
const glowTex = glowTexture();
function makeGlow(scale, color, opacity = 0.85) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity }));
  sp.scale.setScalar(scale);
  return sp;
}
function labelSprite(text, opt = {}) {
  const c = document.createElement('canvas');
  c.width = opt.w || 256; c.height = opt.h || 128;
  const g = c.getContext('2d');
  g.fillStyle = opt.bg || 'rgba(255,248,230,0.95)';
  g.strokeStyle = opt.border || '#8a4b16';
  g.lineWidth = 8;
  g.beginPath(); g.roundRect(8, 8, c.width - 16, c.height - 16, 22); g.fill(); g.stroke();
  g.fillStyle = opt.fg || '#5a2d0c';
  g.font = '800 ' + (opt.font || 54) + 'px sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(opt.sx || 1.1, opt.sy || 0.55, 1);
  sp.userData.canvas = c;
  return sp;
}
function setLabel(sp, text) {
  const c = sp.userData.canvas;
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = sp.userData.bg || 'rgba(255,248,230,0.95)';
  g.strokeStyle = '#8a4b16';
  g.lineWidth = 8;
  g.beginPath(); g.roundRect(8, 8, c.width - 16, c.height - 16, 22); g.fill(); g.stroke();
  g.fillStyle = sp.userData.fg || '#5a2d0c';
  g.font = '800 ' + (sp.userData.font || 48) + 'px sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, c.height / 2 + 2);
  sp.material.map.needsUpdate = true;
}

const machine = new THREE.Group();
const trayGroup = new THREE.Group();
const customer = new THREE.Group();
const fx = new THREE.Group();
scene.add(machine, trayGroup, customer, fx);

let screenSprite, priceSprite, paidSprite, bubbleSprite, lamp;
let productMesh;
const trayCoins = [];
const rollers = [];
let customerHead;

function coinTexture(value) {
  const name = value === 100 ? '1元' : value === 50 ? '5角' : '1角';
  return canvasTex(128, 128, (g) => {
    g.fillStyle = value === 10 ? '#d7b15a' : value === 50 ? '#e6c36a' : '#f0d27a';
    g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#8a5a12'; g.lineWidth = 8;
    g.beginPath(); g.arc(64, 64, 50, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#6a3e0c';
    g.font = '800 36px sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(name, 64, 66);
  });
}
const coinMaps = { 100: coinTexture(100), 50: coinTexture(50), 10: coinTexture(10) };

function makeCoin(value) {
  const g = new THREE.Group();
  const side = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 24), new THREE.MeshStandardMaterial({ color: 0xd4a43a, metalness: 0.7, roughness: 0.28 }));
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.21, 24), new THREE.MeshStandardMaterial({ map: coinMaps[value], metalness: 0.45, roughness: 0.32 }));
  face.rotation.x = -Math.PI / 2;
  face.position.y = 0.032;
  g.add(side, face);
  g.userData.value = value;
  return g;
}

function makeAnimal(kind) {
  const g = new THREE.Group();
  const colors = { rabbit: 0xf4efe6, fox: 0xe0893a, panda: 0xf7f4ee };
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 16), new THREE.MeshStandardMaterial({ color: colors[kind], roughness: 0.55 }));
  body.scale.set(1, 1.15, 0.9);
  body.position.y = 0.62;
  const head = new THREE.Group();
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), new THREE.MeshStandardMaterial({ color: kind === 'panda' ? 0xf7f4ee : colors[kind], roughness: 0.5 }));
  head.add(skull);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1b1b1b });
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff });
  [-0.15, 0.15].forEach((x) => {
    const ew = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), white);
    ew.position.set(x, 0.06, 0.34);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), eyeMat);
    pupil.position.set(x, 0.05, 0.41);
    head.add(ew, pupil);
  });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshStandardMaterial({ color: 0x3a2418 }));
  nose.position.set(0, -0.06, 0.4);
  head.add(nose);
  if (kind === 'rabbit') {
    [-0.16, 0.16].forEach((x) => {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.42, 4, 8), new THREE.MeshStandardMaterial({ color: 0xf7f1ea }));
      ear.position.set(x, 0.62, -0.02);
      const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.28, 3, 6), new THREE.MeshStandardMaterial({ color: 0xf2a0b4 }));
      inner.position.set(x, 0.62, 0.04);
      head.add(ear, inner);
    });
  } else if (kind === 'fox') {
    [-0.22, 0.22].forEach((x) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.36, 8), new THREE.MeshStandardMaterial({ color: 0xd97830 }));
      ear.position.set(x, 0.48, 0);
      head.add(ear);
    });
  } else {
    [-0.28, 0.28].forEach((x) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshStandardMaterial({ color: 0x222222 }));
      ear.position.set(x, 0.32, 0);
      head.add(ear);
    });
    [-0.15, 0.15].forEach((x) => {
      const patch = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshStandardMaterial({ color: 0x222222 }));
      patch.scale.set(1, 1.2, 0.4);
      patch.position.set(x, 0.06, 0.32);
      head.add(patch);
    });
  }
  head.position.y = 1.28;
  g.add(body, head);
  g.userData.head = head;
  return g;
}

function buildWorld() {
  scene.background = new THREE.Color(0x8ec8ef);
  scene.fog = new THREE.Fog(0xb9dcf4, 18, 42);
  scene.add(new THREE.HemisphereLight(0xfff4dc, 0x6d8a62, 0.85));
  const sun = new THREE.DirectionalLight(0xfff1cc, 1.35);
  sun.position.set(-4, 10, 6);
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xcfe6ff, 0.35);
  fill.position.set(6, 4, 3);
  scene.add(fill);

  const ground = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshStandardMaterial({ color: 0x7faf62, roughness: 0.9 }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(28, 7.2), new THREE.MeshStandardMaterial({ color: 0x6d7380, roughness: 0.85 }));
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.01, 3.4);
  scene.add(road);
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(28, 4.6), new THREE.MeshStandardMaterial({ color: 0xd9c7a4, roughness: 0.8 }));
  walk.rotation.x = -Math.PI / 2;
  walk.position.set(0, 0.02, -0.6);
  scene.add(walk);
  for (let i = -8; i <= 8; i++) {
    const tile = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.03, 1.15), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xe7d7b4 : 0xd2be98, roughness: 0.75 }));
    tile.position.set(i * 1.25, 0.04, -0.4);
    scene.add(tile);
  }

  const hillMat = new THREE.MeshStandardMaterial({ color: 0x6ea15a, roughness: 0.9 });
  [[-10, -16, 5], [2, -18, 6.5], [12, -15, 4.8]].forEach(([x, z, r]) => {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 10), hillMat);
    hill.scale.y = 0.38;
    hill.position.set(x, -0.3, z);
    scene.add(hill);
  });

  const shopColors = [0xf2c14e, 0xef7d6a, 0x7eb6d9, 0xf0a36b, 0x9ccc7a];
  [-8.5, -5.6, 4.8, 7.6, 10.2].forEach((x, i) => {
    const shop = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.6 + (i % 2) * 0.6, 2.2), new THREE.MeshStandardMaterial({ color: shopColors[i], roughness: 0.6 }));
    body.position.y = 1.3 + (i % 2) * 0.3;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.22, 2.5), new THREE.MeshStandardMaterial({ color: 0x8a3e2a, roughness: 0.5 }));
    roof.position.y = 2.7 + (i % 2) * 0.6;
    const awning = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.12, 0.8), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xfff4dc : 0xffe08a }));
    awning.position.set(0, 1.7, 1.3);
    awning.rotation.x = 0.25;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.2, 0.08), new THREE.MeshStandardMaterial({ color: 0x5a3420 }));
    door.position.set(0, 0.62, 1.12);
    shop.add(body, roof, awning, door);
    shop.position.set(x, 0, -5.4);
    scene.add(shop);
  });

  for (let i = 0; i < 8; i++) {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 1.1, 7), new THREE.MeshStandardMaterial({ color: 0x6b4226 }));
    trunk.position.y = 0.55;
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.7 + (i % 3) * 0.08, 12, 10), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x3f8a45 : 0x2f7338, roughness: 0.7 }));
    crown.position.y = 1.45;
    tree.add(trunk, crown);
    tree.position.set(-9 + i * 2.6, 0, -3.3 - (i % 2) * 0.4);
    scene.add(tree);
  }

  [[-3.6, 2.6], [3.4, 3.1], [-5.2, 4.2], [5.6, 4.4], [1.2, 5.2], [-1.6, 4.8]].forEach(([x, z], i) => {
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.38 + (i % 2) * 0.08, 10, 8), new THREE.MeshStandardMaterial({ color: 0x3e8a3a }));
    bush.position.set(x, 0.28, z);
    bush.scale.y = 0.7;
    scene.add(bush);
  });
  [[-4.4, 3.4], [4.6, 2.8], [2.2, 4.6], [-2.4, 5.0]].forEach(([x, z], i) => {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.28, 10), new THREE.MeshStandardMaterial({ color: 0xc46a3a }));
    pot.position.set(x, 0.16, z);
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshStandardMaterial({ color: [0xff7aa2, 0xffd15a, 0xff8d5a, 0xf4f0ff][i] }));
    bloom.position.set(x, 0.42, z);
    scene.add(pot, bloom);
  });

  const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.6, 8), new THREE.MeshStandardMaterial({ color: 0x3d4654, metalness: 0.4, roughness: 0.4 }));
  lampPost.position.set(-4.6, 1.3, 1.6);
  const lampHead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffe7a8, emissive: 0xffc85a, emissiveIntensity: 0.6 }));
  lampHead.position.set(-4.6, 2.7, 1.6);
  const lampGlow = makeGlow(1.4, 0xffd27a, 0.55);
  lampGlow.position.copy(lampHead.position);
  scene.add(lampPost, lampHead, lampGlow);

  const bench = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 0.5), new THREE.MeshStandardMaterial({ color: 0xa86a38 }));
  seat.position.y = 0.42;
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 0.08), new THREE.MeshStandardMaterial({ color: 0x8d5428 }));
  back.position.set(0, 0.72, -0.22);
  bench.add(seat, back);
  bench.position.set(4.8, 0, 1.5);
  scene.add(bench);

  [[-3.2, 5.4], [2.8, 5.6], [0.2, 6.1], [-5.0, 5.8], [4.6, 5.2]].forEach(([x, z], i) => {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 0.55), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xc9843a : 0xa86b32, roughness: 0.7 }));
    crate.position.set(x, 0.24, z);
    scene.add(crate);
  });
  const stripe = new THREE.Mesh(new THREE.PlaneGeometry(18, 0.12), new THREE.MeshStandardMaterial({ color: 0xf2e6b0 }));
  stripe.rotation.x = -Math.PI / 2;
  stripe.position.set(0, 0.025, 3.6);
  scene.add(stripe);
  [[-3.5, 2.7], [3.3, 2.6], [-4.4, 3.3], [4.2, 3.2], [2.6, 3.4]].forEach(([x, z], i) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.5, 0.6), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xd0893c : 0xb56a2e, roughness: 0.65 }));
    box.position.set(x, 0.28, z);
    scene.add(box);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.08, 0.62), new THREE.MeshStandardMaterial({ color: 0xf0d27a }));
    band.position.set(x, 0.32, z);
    scene.add(band);
  });
  [[-2.7, 2.5], [2.5, 2.45], [-3.8, 2.9]].forEach(([x, z], i) => {
    const coin = makeCoin([100, 50, 10][i]);
    coin.scale.setScalar(1.3);
    coin.position.set(x, 0.08, z);
    scene.add(coin);
  });
  const bike = new THREE.Group();
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x2c3340, roughness: 0.4 });
  [-0.42, 0.42].forEach((x) => {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 8, 16), wheelMat);
    wheel.position.set(x, 0.3, 0);
    bike.add(wheel);
  });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.05, 0.05), new THREE.MeshStandardMaterial({ color: 0x3d8ad6, metalness: 0.4 }));
  frame.position.y = 0.48;
  bike.add(frame);
  bike.position.set(4.3, 0, 2.4);
  bike.rotation.y = 0.4;
  scene.add(bike);

  // foreground street details kept inside the portrait frame
  [[-1.7, 3.15, 0xd0893c], [1.55, 3.35, 0xb56a2e], [-0.2, 3.7, 0xc9843a]].forEach(([x, z, color]) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.42, 0.52), new THREE.MeshStandardMaterial({ color, roughness: 0.62 }));
    box.position.set(x, 0.22, z);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.07, 0.54), new THREE.MeshStandardMaterial({ color: 0xf3d27a }));
    band.position.set(x, 0.28, z);
    scene.add(box, band);
  });
  [[-2.15, 3.55, 0xff7aa2], [2.05, 3.65, 0xffd15a], [0.85, 3.15, 0xff8d5a]].forEach(([x, z, color]) => {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.26, 10), new THREE.MeshStandardMaterial({ color: 0xc46a3a }));
    pot.position.set(x, 0.14, z);
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.15 }));
    bloom.position.set(x, 0.4, z);
    scene.add(pot, bloom);
  });
  [[-1.05, 3.05, 100], [1.15, 3.0, 50], [-0.35, 3.25, 10]].forEach(([x, z, value]) => {
    const coin = makeCoin(value);
    coin.scale.setScalar(1.45);
    coin.position.set(x, 0.07, z);
    coin.rotation.x = -Math.PI / 2;
    scene.add(coin);
  });

  buildMachine();
  placeCustomer();
}

function buildMachine() {
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xd6453d, roughness: 0.38, metalness: 0.18 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.5, 1.5), bodyMat);
  body.position.y = 1.75;
  const side = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.5, 1.52), new THREE.MeshStandardMaterial({ color: 0xb4332e, roughness: 0.4, metalness: 0.2 }));
  side.position.set(-1.25, 1.75, 0);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.15, 0.06), new THREE.MeshPhysicalMaterial({ color: 0xd7f3ff, transparent: true, opacity: 0.18, roughness: 0.08, metalness: 0.05 }));
  glass.position.set(-0.22, 2.15, 1.02);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.86, 2.3, 0.05), new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.4 }));
  frame.position.set(-0.22, 2.15, 0.73);
  machine.add(body, side, glass);

  const goods = [
    [0xff6b6b, 0], [0xffd166, 1], [0x6bcB77, 2],
    [0x4d96ff, 0], [0xff9f68, 1], [0xc77dff, 2],
    [0xffe08a, 0], [0x7bdff2, 1], [0xff6b6b, 2],
  ];
  goods.forEach(([color, col], i) => {
    const row = Math.floor(i / 3);
    const item = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.42, 12), new THREE.MeshStandardMaterial({ color, roughness: 0.35 }));
    item.position.set(-0.78 + col * 0.52, 2.85 - row * 0.62, 0.82);
    machine.add(item);
  });

  const top = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.28, 1.7), new THREE.MeshStandardMaterial({ color: 0xfff1c9, roughness: 0.4 }));
  top.position.y = 3.62;
  machine.add(top);
  const sign = labelSprite('DING', { bg: 'rgba(255, 214, 90, 0.96)', sx: 1.5, sy: 0.42, font: 52 });
  sign.position.set(0, 3.64, 0.9);
  machine.add(sign);

  screenSprite = labelSprite(' ', { w: 320, h: 140, bg: 'rgba(18, 42, 36, 0.94)', fg: '#d8ffe8', sx: 1.15, sy: 0.5, font: 36 });
  screenSprite.userData.bg = 'rgba(18, 42, 36, 0.94)';
  screenSprite.userData.fg = '#d8ffe8';
  screenSprite.userData.font = 34;
  screenSprite.position.set(0.78, 2.55, 0.82);
  machine.add(screenSprite);

  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.08), new THREE.MeshStandardMaterial({ color: 0x1c1c1c, metalness: 0.6, roughness: 0.3 }));
  slot.position.set(0.78, 2.05, 0.8);
  machine.add(slot);
  lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshStandardMaterial({ color: 0x7dffb0, emissive: 0x3dff88, emissiveIntensity: 0.8 }));
  lamp.position.set(0.78, 1.78, 0.8);
  machine.add(lamp);

  const chute = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 0.2), new THREE.MeshStandardMaterial({ color: 0x2a211c, roughness: 0.5 }));
  chute.position.set(-0.25, 0.48, 0.78);
  machine.add(chute);

  productMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.46, 12), new THREE.MeshStandardMaterial({ color: 0xffb703, roughness: 0.35 }));
  productMesh.position.set(-0.25, 1.15, 0.5);
  productMesh.visible = false;
  machine.add(productMesh);

  priceSprite = labelSprite(' ', { sx: 1.05, sy: 0.38, font: 40 });
  priceSprite.position.set(-0.35, 3.28, 1.05);
  machine.add(priceSprite);
  paidSprite = labelSprite(' ', { bg: 'rgba(255, 236, 180, 0.96)', sx: 1.05, sy: 0.38, font: 40 });
  paidSprite.position.set(0.9, 3.28, 1.05);
  machine.add(paidSprite);

  const tray = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 1.15), new THREE.MeshStandardMaterial({ color: 0xe8edf2, metalness: 0.75, roughness: 0.22 }));
  tray.position.set(0.15, 0.1, 1.7);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd4a017, metalness: 0.7, roughness: 0.28 });
  [[0, 0.58, 2.25, 0.08], [0, 0.58, 1.14, 0.08]].forEach(([x,y,z,d]) => {});
  const rimF = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 0.08), rimMat); rimF.position.set(0.15, 0.2, 2.26);
  const rimB = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.08), rimMat); rimB.position.set(0.15, 0.18, 1.14);
  const rimL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 1.2), rimMat); rimL.position.set(-1.02, 0.18, 1.7);
  const rimR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 1.2), rimMat); rimR.position.set(1.32, 0.18, 1.7);
  trayGroup.add(rimF, rimB, rimL, rimR);
  const trayLip = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 0.08), new THREE.MeshStandardMaterial({ color: 0x8d97a6, metalness: 0.5, roughness: 0.3 }));
  trayLip.position.set(0.15, 0.2, 2.24);
  trayGroup.add(tray, trayLip);
  machine.position.set(0.15, 0, -0.3);
}

function placeCustomer() {
  while (customer.children.length) customer.remove(customer.children[0]);
  const animal = makeAnimal(level().customer);
  customer.add(animal);
  customerHead = animal.userData.head;
  bubbleSprite = labelSprite(t('products')[levelIndex], { sx: 1.7, sy: 0.46, font: 36 });
  bubbleSprite.position.set(0.55, 2.15, 0.4);
  customer.add(bubbleSprite);
  customer.position.set(-2.05, 0, 1.35);
  customer.rotation.y = 0.45;
}

function rebuildTray() {
  trayCoins.forEach((c) => trayGroup.remove(c));
  trayCoins.length = 0;
  let i = 0;
  DENOMS.forEach((value) => {
    for (let n = 0; n < selected[value]; n++) {
      const coin = makeCoin(value);
      const col = i % 5;
      const row = Math.floor(i / 5);
      coin.scale.setScalar(1.25);
      coin.position.set(-0.7 + col * 0.42, 0.22 + row * 0.07, 1.45 + row * 0.28);
      trayGroup.add(coin);
      trayCoins.push(coin);
      i++;
    }
  });
}

function refreshMachineText() {
  setLabel(priceSprite, (lang === 'zh' ? '价 ' : '') + money(level().price));
  setLabel(paidSprite, (lang === 'zh' ? '付 ' : '') + money(level().paid));
  const total = trayTotal(selected);
  setLabel(screenSprite, money(total));
  if (bubbleSprite) setLabel(bubbleSprite, t('products')[levelIndex]);
}

function startAnim(kind) {
  anim = { kind, t0: performance.now(), coins: [] };
  if (kind === 'success') {
    productMesh.visible = true;
    productMesh.position.set(-0.25, 1.3, 0.45);
    const list = [];
    DENOMS.forEach((value) => { for (let n = 0; n < selected[value]; n++) list.push(value); });
    list.forEach((value, i) => {
      const coin = makeCoin(value);
      coin.position.set(0.2, 0.7, 0.9);
      coin.scale.setScalar(1.35);
      fx.add(coin);
      anim.coins.push({ mesh: coin, delay: i * 90, value });
    });
  }
  if (kind === 'pay') {
    const coin = makeCoin(100);
    coin.position.set(-1.6, 1.6, 1.3);
    fx.add(coin);
    anim.coins.push({ mesh: coin, delay: 0 });
  }
}

function updateAnim(now) {
  if (!anim) return;
  const dt = now - anim.t0;
  if (anim.kind === 'pay') {
    const p = Math.min(1, dt / 900);
    const coin = anim.coins[0].mesh;
    coin.position.lerpVectors(new THREE.Vector3(-1.6, 1.6, 1.3), new THREE.Vector3(0.95, 2.05, 0.55), p);
    coin.rotation.x += 0.2;
    if (p >= 1) { fx.remove(coin); anim = null; }
    return;
  }
  if (anim.kind === 'success') {
    const drop = Math.min(1, dt / 700);
    productMesh.position.y = 1.3 - drop * 0.85;
    productMesh.position.z = 0.45 + drop * 0.35;
    anim.coins.forEach((c, i) => {
      const p = Math.max(0, Math.min(1, (dt - 400 - c.delay) / 700));
      c.mesh.position.set(0.15, 0.55 - p * 0.28, 0.95 + p * 0.85);
      c.mesh.rotation.y += 0.16;
      const col = i % 5;
      c.mesh.position.x = 0.15 + (col - 2) * 0.28 * p;
    });
    if (dt > 1800) {
      anim.coins.forEach((c) => fx.remove(c.mesh));
      anim = null;
    }
  }
}

const cam = { name: 'hero' };
function applyCamera() {
  const portrait = camera.aspect < 0.85;
  const demoLift = demo.active;
  const presets = portrait ? {
    hero: { pos: [-0.55, 8.6, 11.4], look: [-0.55, 2.15, 0.4] },
    machine: { pos: [0.2, 4.2, 6.4], look: [0.2, 1.8, 0] },
    tray: { pos: [0.2, 3.2, 5.6], look: [0.1, 0.4, 1.6] },
    top: { pos: [0.1, 12, 2.2], look: [0.1, 0, 0.4] },
  } : {
    hero: { pos: [-0.6, 5.6, 8.4], look: [0.7, 1.4, 0.2] },
    machine: { pos: [-0.2, 3.6, 6.2], look: [0.6, 1.8, 0] },
    tray: { pos: [-0.1, 2.8, 5.4], look: [0.5, 0.3, 1.5] },
    top: { pos: [0.4, 11, 2.4], look: [0.6, 0, 0.2] },
  };
  const p = presets[cam.name] || presets.hero;
  camera.position.set(p.pos[0], p.pos[1] + (demoLift && portrait ? 0.6 : 0), p.pos[2]);
  controls.target.set(p.look[0], p.look[1] + (demoLift ? 0.4 : 0), p.look[2]);
  camera.lookAt(controls.target);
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
}

function renderLevels() {
  const nav = $('#levelStrip');
  nav.innerHTML = t('levels').map((name, index) => {
    const disabled = index > unlocked;
    return '<button class="chapter-btn ' + (index === levelIndex ? 'is-active' : '') + '" type="button" data-level="' + index + '" ' + (disabled ? 'disabled' : '') + '>' + String(index + 1).padStart(2, '0') + '</button>';
  }).join('');
  nav.querySelectorAll('[data-level]').forEach((b) => b.addEventListener('click', () => setLevel(Number(b.dataset.level))));
}

function renderCoinBank() {
  $('#coinBank').innerHTML = DENOMS.map((value) => {
    const name = t('coinNames')[value];
    return '<div class="coin-control" data-control="' + value + '">' +
      '<button class="coin-add" type="button" data-add="' + value + '" aria-label="' + t('addCoin', name) + '" ' + (remaining(value) <= 0 || completed ? 'disabled' : '') + '>' + name + '</button>' +
      '<div class="coin-count"><b>× ' + selected[value] + '</b></div>' +
      '<button class="coin-remove" type="button" data-remove="' + value + '" aria-label="' + t('removeCoin', name) + '" ' + (selected[value] <= 0 || completed ? 'disabled' : '') + '>−</button>' +
      '</div>';
  }).join('');
  $('#coinBank').querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => addCoin(Number(b.dataset.add))));
  $('#coinBank').querySelectorAll('[data-remove]').forEach((b) => b.addEventListener('click', () => removeCoin(Number(b.dataset.remove))));
}

function renderInventory() {
  $('#inventoryGrid').innerHTML = DENOMS.map((value) => {
    const available = inventory ? Math.max(0, remaining(value)) : null;
    return '<div class="inventory-item"><span>' + t('coinNames')[value] + '</span><b>' + (available === null ? '∞' : available) + '</b><span>' + (available === null ? t('unlimited') : t('stock', available)) + '</span></div>';
  }).join('');
  const box = $('#exchangeBox');
  box.classList.toggle('is-hidden', !level().exchange);
  $('#exchangeBtn').disabled = !(level().exchange && inventory && remaining(100) > 0 && !completed);
}

function render() {
  document.title = t('doc');
  document.querySelectorAll('[data-t]').forEach((node) => {
    const key = node.getAttribute('data-t');
    if (I18N[lang][key]) node.textContent = I18N[lang][key];
  });
  $('#langBtn').textContent = lang === 'zh' ? 'EN' : '中';
  $('#themeBtn').textContent = theme === 'light' ? '🌙' : '☀️';
  $('#themeBtn').setAttribute('aria-label', lang === 'zh' ? (theme === 'light' ? '切换深色主题' : '切换浅色主题') : (theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'));
  $('#levelText').textContent = (levelIndex + 1) + '/3';
  $('#paidText').textContent = money(level().paid);
  $('#trayText').textContent = money(trayTotal(selected));
  $('#missionKicker').textContent = t('levels')[levelIndex];
  $('#missionNumber').textContent = 'V-0' + (levelIndex + 1);
  $('#missionTitle').textContent = t('missions')[levelIndex];
  $('#orderText').textContent = money(level().price) + ' · ' + t('paidLabel') + ' ' + money(level().paid);
  $('#feedback').textContent = message;
  $('#equation').textContent = t('equation', money(level().paid), money(level().price), money(target()));
  $('#dispenseBtn').disabled = completed;
  renderLevels();
  renderCoinBank();
  renderInventory();
  rebuildTray();
  refreshMachineText();
  const bad = performance.now() < badUntil;
  if (lamp) {
    lamp.material.color.set(bad ? 0xff5a4a : 0x7dffb0);
    lamp.material.emissive.set(bad ? 0xff2a1a : 0x3dff88);
  }
  placeCustomerIfNeeded();
}

let shownCustomer = '';
function placeCustomerIfNeeded() {
  const key = level().customer + ':' + lang + ':' + levelIndex;
  if (shownCustomer !== key) {
    shownCustomer = key;
    placeCustomer();
  }
}

function updateAmountFeedback() {
  const current = trayTotal(selected);
  const goal = target();
  const kind = judgeChange(current, goal);
  if (kind === 'exact') message = t('exact');
  else if (kind === 'short') message = t('short', money(goal - current));
  else message = t('over', money(current - goal));
}

function addCoin(value) {
  if (demo.active || completed) return;
  if (remaining(value) <= 0) {
    message = t('unavailable');
    badUntil = performance.now() + 1600;
    render();
    return;
  }
  selected[value] += 1;
  updateAmountFeedback();
  render();
}
function removeCoin(value) {
  if (demo.active || completed || selected[value] <= 0) return;
  selected[value] -= 1;
  updateAmountFeedback();
  render();
}
function clearTray() {
  if (demo.active || completed) return;
  selected = { 100: 0, 50: 0, 10: 0 };
  message = t('start', money(target()));
  render();
}
function exchangeMoney() {
  if (demo.active || completed || !level().exchange || !inventory) return;
  if (remaining(100) <= 0) { message = t('cannotExchange'); render(); return; }
  inventory[100] -= 1;
  inventory[10] += 10;
  message = t('exchanged');
  startAnim('pay');
  render();
}
function showCompletion() {
  if (levelIndex < LEVELS.length - 1) {
    unlocked = Math.max(unlocked, levelIndex + 1);
    persist();
  } else {
    window.cool?.complete?.();
  }
  $('#celebration').textContent = levelIndex === 2 ? '🌧️🪙✨' : levelIndex === 1 ? '🪙🦊🍪' : '🧃🐰✨';
  $('#modalTitle').textContent = t('completeTitles')[levelIndex];
  $('#modalText').textContent = t('completeTexts')[levelIndex];
  $('#coinRain').hidden = levelIndex !== LEVELS.length - 1;
  $('#nextBtn').textContent = levelIndex === LEVELS.length - 1 ? t('replay') : t('next');
  $('#modal').hidden = false;
}
function dispense() {
  if (demo.active || completed) return;
  const current = trayTotal(selected);
  if (current !== target()) {
    message = t('wrong', money(current), money(target()));
    badUntil = performance.now() + 2200;
    render();
    return;
  }
  completed = true;
  message = t('exact');
  startAnim('success');
  render();
  setTimeout(showCompletion, 1500);
}
function resetLevel() {
  selected = { 100: 0, 50: 0, 10: 0 };
  inventory = level().inventory ? { ...level().inventory } : null;
  completed = false;
  badUntil = 0;
  $('#modal').hidden = true;
  message = level().exchange ? t('exchangeReady') : t('start', money(target()));
  productMesh.visible = false;
  startAnim('pay');
  window.cool?.stage?.('customer-' + (levelIndex + 1));
  render();
}
function setLevel(index) {
  if (index > unlocked) { message = t('locked'); render(); return; }
  levelIndex = index;
  persist();
  resetLevel();
}
function nextLevel() {
  $('#modal').hidden = true;
  setLevel(levelIndex === LEVELS.length - 1 ? 0 : levelIndex + 1);
}

function snapshot() {
  return { levelIndex, unlocked, selected: { ...selected }, inventory: inventory ? { ...inventory } : null, completed, message, modal: $('#modal').hidden };
}
function restore(savedState) {
  if (!savedState) return;
  levelIndex = savedState.levelIndex;
  unlocked = savedState.unlocked;
  selected = { ...savedState.selected };
  inventory = savedState.inventory ? { ...savedState.inventory } : null;
  completed = savedState.completed;
  message = savedState.message;
  $('#modal').hidden = savedState.modal;
  badUntil = 0;
  shownCustomer = '';
  render();
}
function applyDemoStep(i) {
  demo.step = i;
  levelIndex = 0;
  selected = { 100: 0, 50: 0, 10: 0 };
  inventory = null;
  completed = false;
  badUntil = 0;
  productMesh.visible = false;
  $('#modal').hidden = true;
  if (i === 0) message = t('start', money(target()));
  if (i === 1) message = t('equation', money(level().paid), money(level().price), money(target()));
  if (i === 2) { selected = { 100: 1, 50: 1, 10: 0 }; message = t('exact'); }
  if (i === 3) { selected = { 100: 1, 50: 0, 10: 0 }; message = t('wrong', money(100), money(150)); badUntil = performance.now() + 60000; }
  if (i === 4) { selected = { 100: 1, 50: 1, 10: 0 }; completed = true; message = t('exact'); startAnim('success'); }
  shownCustomer = '';
  const steps = demoText[lang];
  const s = steps[demo.step];
  $('#demoBadge').textContent = (demo.step + 1) + ' / ' + steps.length;
  $('#demoTitle').textContent = s.title;
  $('#demoWhat').textContent = s.what;
  $('#demoHow').textContent = s.how;
  $('#demoProgress').querySelectorAll('.demo-seg').forEach((seg, idx) => {
    seg.classList.toggle('is-done', idx < demo.step);
    seg.classList.toggle('is-active', idx === demo.step);
  });
  $('#demoPrevBtn').disabled = demo.step === 0;
  $('#demoNextBtn').innerHTML = demo.step === steps.length - 1 ? '<span>' + t('demoFinish') + '</span> ✓' : '<span>' + t('demoNext') + '</span> →';
  render();
  applyCamera();
}
function startDemo() {
  if (!demo.active) demo.saved = snapshot();
  demo.active = true;
  $('#sidePanel').classList.remove('is-open');
  $('#demoCard').hidden = false;
  applyDemoStep(0);
}
function stopDemo() {
  demo.active = false;
  $('#demoCard').hidden = true;
  restore(demo.saved);
  applyCamera();
}

$('#clearBtn').addEventListener('click', clearTray);
$('#dispenseBtn').addEventListener('click', dispense);
$('#exchangeBtn').addEventListener('click', exchangeMoney);
$('#hintBtn').addEventListener('click', () => { if (!demo.active) { message = t('hints')[levelIndex]; render(); } });
$('#resetBtn').addEventListener('click', () => { if (!demo.active) resetLevel(); });
$('#nextBtn').addEventListener('click', nextLevel);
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
  try { localStorage.setItem('kidslab.lang', lang); } catch {}
  shownCustomer = '';
  if (!completed) message = level().exchange ? t('exchangeReady') : t('start', money(target()));
  if (demo.active) applyDemoStep(demo.step); else render();
});
$('#themeBtn').addEventListener('click', () => {
  theme = theme === 'light' ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('kidslab.theme', theme); } catch {}
  render();
});
window.addEventListener('resize', resize);

if (renderer) buildWorld();
resetLevel();
resize();

function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  updateAnim(now);
  if (customerHead) customerHead.rotation.y = Math.sin(now / 800) * 0.25;
  trayCoins.forEach((c, i) => { c.rotation.y = Math.sin(now / 600 + i) * 0.15; });
  if (lamp) lamp.material.emissiveIntensity = 0.55 + Math.sin(now / 400) * 0.25;
  controls?.update();
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);

window.__VENDING__ = {
  getState: () => ({ level: levelIndex, selected: { ...selected }, target: target(), tray: trayTotal(selected), completed, message, demo: demo.active }),
};
