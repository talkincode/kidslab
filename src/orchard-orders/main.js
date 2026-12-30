import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import * as M from './model.mjs';

const SAVE_KEY = 'kidslab.orchard-orders';
const MUTE_KEY = 'kidslab.sound.muted';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function readJSON(k) { try { const v = JSON.parse(localStorage.getItem(k) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } }
const saved = readJSON(SAVE_KEY);

const I18N = {
  zh: {
    doc: '🍎 果园订单 · KidsLab', back: '返回平台', title: '果园订单', controls: '订单台', panelTitle: '订单台',
    demoStart: '完整演示', demoWhatTag: '这是什么', demoHowTag: '怎么玩', demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始接单',
    camHero: '全景', camTop: '俯瞰田地', camCustomer: '客人', camLow: '果树间',
    camHint: '在田里按住拖动画长方形 · 拖田外旋转视角 · 滚轮缩放',
    viewOrders: '🍎 接订单', viewLab: '🔬 阵列实验室',
    orderLabel: '今日订单', hudArray: '田里的阵列', level: '订单', coins: '果园币',
    sizeLabel: '也可以直接选行数和列数', rowsLabel: '行', colsLabel: '列',
    plant: '播种', water: '浇水交货', rotate: '旋转魔法', bookTitle: '口诀图鉴',
    bookHint: '每找到一种新种法，就贴一张苹果贴纸。', next: '下一张订单 →', restart: '从头开园',
    labLead: '拖动苹果数，看看这个数能摆成哪些长方形阵列。每一块木牌是一种种法。', labCount: '苹果数', labGroups: '显示「几个几」分组框',
    order: (emoji, n) => emoji + ' 客人说：我要 ' + n + ' 个苹果！',
    hudOrder: (emoji, n) => emoji + ' ' + n + ' 个苹果',
    splitOrder: (emoji, n) => emoji + ' 石头挡路！请拼两块田，凑 ' + n + ' 个苹果。',
    oddOrder: (emoji, n) => emoji + ' 小猪订单：种 ' + (n + 1) + ' 个、吃掉 1 个，交货 ' + n + ' 个！',
    oddGuide: '23 是质数，不能正好排成长方形。先铺一个 24 格的长方形，小猪会吃掉多出的 1 个。',
    oddHelp: '帮我铺成 4×6',
    oddTip: '特殊玩法：铺一个 24 格的长方形（如 4 行×6 列），点“播种”，再点“浇水交货”。',
    oddSelected: '已经铺好 4×6＝24 格。现在点“播种”！',
    tip0: '在田里按住拖动，画出一个长方形，看看几行几列正好装满订单。',
    live: (r, c, n) => r + ' 行 × ' + c + ' 列 = ' + n + ' 个',
    liveSplit: (sum, n) => '已播种 ' + sum + ' / ' + n + ' 个',
    empty: '先在田里拖出一个长方形，或者选好行数和列数。',
    badStone: '石头地不能种哦，换一块软软的泥土！🪨',
    badOverlap: '这块田已经种过啦，试试旁边的空地。',
    badSize: (got, need) => '现在是 ' + got + ' 个苹果，订单要 ' + need + ' 个。再调一下行数或列数～',
    planted: '种子排队躺好啦！点“浇水交货”让它们唰唰长大。',
    splitNeedTwo: '必须分成两块田！先画一块少于 36 格的田，再用第二块补足。',
    splitPlanted: (sum, rest) => '第一块有 ' + sum + ' 个苹果，还差 ' + rest + ' 个。现在画第二块田！',
    splitSecond: (got, need) => '第二块要有 ' + need + ' 个苹果，现在是 ' + got + ' 个。再调一下～',
    harvest: (fact) => fact + '，装箱交货！',
    comm: (a, b) => a + '×' + b + ' = ' + b + '×' + a + '！果园转个方向，苹果一个没少！',
    oddWin: (grown, n) => grown + ' − 1 = ' + n + '！小猪吃掉多出的 1 个，订单正好完成。',
    splitWin: (r1, c1, r2, c2, n) => r1 + '×' + c1 + ' + ' + r2 + '×' + c2 + ' = ' + n + '！两块田拼起来，就是大订单的秘密。',
    wrongOdd: '23 排不成整整齐齐的长方形。试试画一个 24 格的长方形，比如 4×6 或 3×8，再让小猪帮忙。',
    firework: '七八五十六！最难的口诀被你种成烟花啦！🎆',
    complete: '果园全部订单完成！去图鉴或阵列实验室继续收集不同种法吧。',
    rotatedNote: (a, b) => '转过来以后是 ' + b + ' 行 × ' + a + ' 列。',
    labMany: (n, list) => n + ' 在这块田里有 ' + list + ' 种摆法（旋转算同一种）。每一种都是 ' + n + ' 的因数配对。',
    labOne: (n, r, c) => n + ' 只能摆成 ' + r + ' 行 × ' + c + ' 列这一种长方形。',
    labPrime: (n) => n + ' 是质数：除了 1 × ' + n + ' 这样的一排，摆不成别的长方形' + (n > 12 ? '，而一排 ' + n + ' 个超过了田的 12 列' : '') + '。',
    labNone: (n) => n + ' 在 8 行 × 12 列的田里摆不成长方形。',
    labGroupsText: (r, c) => r + ' 个 ' + c + ' 就是 ' + r + ' × ' + c + ' = ' + r * c,
    soundOff: '关闭声音', soundOn: '打开声音', themeLabel: '切换主题',
    demoSteps: [
      { title: '第 1 步：这是什么', what: '这是一座苹果园。客人会来订苹果，你要把苹果种成整整齐齐的长方形：几行、每行几个。', how: '你是果园小管家。拖动田外面的地面可以转动视角，点「俯瞰田地」最容易数格子。' },
      { title: '第 2 步：拖出一个长方形', what: '在田里按住一个格子，拖到另一个格子，就会框出一个长方形。上方会显示「几行 × 几列 = 几个」。', how: '也可以用右边的 ＋ − 按钮选行数和列数。行数 × 列数就是苹果的总数，这就是乘法。' },
      { title: '第 3 步：播种、浇水、长大', what: '框好以后点「播种」，格子里会出现一粒粒种子；再点「浇水交货」，种子长成小树苗，再结出红苹果。', how: '如果总数和订单不一样，客人会提醒你再调一调，不会扣分。' },
      { title: '第 4 步：转个方向，一样多', what: '交货后点「旋转魔法」，4 行 × 6 列会变成 6 行 × 4 列。苹果一个没多、一个没少。', how: '这就是乘法交换律：a × b = b × a。同一个订单常常有好几种种法，都会贴进图鉴。' },
      { title: '第 5 步：特别订单', what: '小猪订单要 23 个：23 是质数，排不成长方形，可以先种 24 个再让小猪吃掉 1 个。石头订单要把两块田拼起来。', how: '打开「阵列实验室」，拖动苹果数，看看每个数能摆成哪些长方形。现在轮到你接订单啦！' },
    ],
  },
  en: {
    doc: '🍎 Orchard Orders · KidsLab', back: 'Back to platform', title: 'Orchard Orders', controls: 'Order desk', panelTitle: 'Order desk',
    demoStart: 'Guided demo', demoWhatTag: 'What is this', demoHowTag: 'How to play', demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Take orders',
    camHero: 'Overview', camTop: 'Top view', camCustomer: 'Customer', camLow: 'Among trees',
    camHint: 'Drag on the field to draw a rectangle · drag outside to orbit · scroll to zoom',
    viewOrders: '🍎 Orders', viewLab: '🔬 Array lab',
    orderLabel: 'Today’s order', hudArray: 'Array in field', level: 'Order', coins: 'Coins',
    sizeLabel: 'Or pick rows and columns directly', rowsLabel: 'rows', colsLabel: 'cols',
    plant: 'Plant', water: 'Water & deliver', rotate: 'Rotate magic', bookTitle: 'Times-table album',
    bookHint: 'Every new array becomes an apple sticker.', next: 'Next order →', restart: 'Restart orchard',
    labLead: 'Drag the apple count and see which rectangular arrays it can make. Each sign is one layout.', labCount: 'Apples', labGroups: 'Show “groups of” frames',
    order: (emoji, n) => emoji + ' customer says: I want ' + n + ' apples!',
    hudOrder: (emoji, n) => emoji + ' ' + n + ' apples',
    splitOrder: (emoji, n) => emoji + ' Rocks in the way! Use two fields to make ' + n + ' apples.',
    oddOrder: (emoji, n) => emoji + ' Piggy order: grow ' + (n + 1) + ', munch 1, deliver ' + n + '!',
    oddGuide: '23 is prime, so it cannot fill a rectangle. Plant a 24-cell rectangle first; the pig eats the extra 1.',
    oddHelp: 'Lay out 4×6 for me',
    oddTip: 'Special rule: lay out a 24-cell rectangle (like 4 rows × 6 columns), tap Plant, then Water & deliver.',
    oddSelected: '4×6 = 24 cells laid out. Now tap Plant!',
    tip0: 'Drag on the field to draw a rectangle. Rows times columns should match the order.',
    live: (r, c, n) => r + ' rows × ' + c + ' cols = ' + n,
    liveSplit: (sum, n) => 'Planted ' + sum + ' / ' + n,
    empty: 'Drag a rectangle on the field first, or choose rows and columns.',
    badStone: 'Rocks cannot be planted. Pick soft soil instead! 🪨',
    badOverlap: 'This patch is already planted. Try the empty soil beside it.',
    badSize: (got, need) => 'That is ' + got + ' apples, but the order wants ' + need + '. Adjust the rows or columns.',
    planted: 'The seeds are lined up! Tap “Water & deliver” to watch them grow.',
    splitNeedTwo: 'Use two fields! Draw one with fewer than 36 cells, then fill the rest with a second.',
    splitPlanted: (sum, rest) => 'The first field has ' + sum + ' apples, ' + rest + ' to go. Draw the second field!',
    splitSecond: (got, need) => 'The second field needs ' + need + ' apples, but has ' + got + '. Adjust it.',
    harvest: (fact) => fact + ', packed and delivered!',
    comm: (a, b) => a + '×' + b + ' = ' + b + '×' + a + '! Turn the orchard and not one apple is lost!',
    oddWin: (grown, n) => grown + ' − 1 = ' + n + '! The pig ate the extra apple and the order is exactly right.',
    splitWin: (r1, c1, r2, c2, n) => r1 + '×' + c1 + ' + ' + r2 + '×' + c2 + ' = ' + n + '! Two fields together solve the big order.',
    wrongOdd: '23 cannot line up as a full rectangle. Draw a 24-cell rectangle such as 4×6 or 3×8, then let the pig help.',
    firework: 'Seven eights are fifty-six! You planted the hardest fact as fireworks! 🎆',
    complete: 'Every orchard order is done! Keep collecting layouts in the album or the array lab.',
    rotatedNote: (a, b) => 'Turned around, it is ' + b + ' rows × ' + a + ' columns.',
    labMany: (n, list) => n + ' can be laid out in ' + list + ' ways in this field (rotations count once). Each is a factor pair of ' + n + '.',
    labOne: (n, r, c) => n + ' makes only one rectangle here: ' + r + ' rows × ' + c + ' columns.',
    labPrime: (n) => n + ' is prime: apart from a single row 1 × ' + n + ', it makes no other rectangle' + (n > 12 ? ', and a row of ' + n + ' is longer than the field’s 12 columns' : '') + '.',
    labNone: (n) => n + ' cannot fill a rectangle inside the 8 × 12 field.',
    labGroupsText: (r, c) => r + ' groups of ' + c + ' is ' + r + ' × ' + c + ' = ' + r * c,
    soundOff: 'Turn sound off', soundOn: 'Turn sound on', themeLabel: 'Toggle theme',
    demoSteps: [
      { title: 'Step 1: What is this', what: 'This is an apple orchard. Customers order apples, and you plant them in neat rectangles: some rows, with some apples in each row.', how: 'You are the orchard keeper. Drag the ground outside the field to orbit, and “Top view” makes counting cells easiest.' },
      { title: 'Step 2: Draw a rectangle', what: 'Press one cell and drag to another to frame a rectangle. The top shows “rows × columns = total”.', how: 'You can also use the + − buttons to choose rows and columns. Rows times columns is the total number of apples — that is multiplication.' },
      { title: 'Step 3: Plant, water, grow', what: 'Tap “Plant” and seeds appear in the cells. Tap “Water & deliver” and the seeds grow into saplings and then red apples.', how: 'If the total does not match the order, the customer asks you to adjust. Nothing is lost.' },
      { title: 'Step 4: Turn it, same amount', what: 'After delivery, tap “Rotate magic”: 4 rows × 6 columns becomes 6 rows × 4 columns. Not one apple more or less.', how: 'That is the commutative property: a × b = b × a. One order often has several layouts, and each goes into the album.' },
      { title: 'Step 5: Special orders', what: 'The pig orders 23: 23 is prime and cannot fill a rectangle, so grow 24 and let the pig eat 1. The rock order needs two fields joined together.', how: 'Open the “Array lab” and drag the apple count to see which rectangles each number can make. Now it is your turn!' },
    ],
  },
};

let lang = window.cool?.preferences?.lang || (localStorage.getItem('kidslab.lang') === 'en' ? 'en' : 'zh');
let theme = window.cool?.preferences?.theme || (localStorage.getItem('kidslab.theme') === 'dark' ? 'dark' : 'light');
if (lang !== 'en') lang = 'zh';
const T = () => I18N[lang];
const t = (key, ...args) => { const v = T()[key] ?? I18N.zh[key] ?? key; return typeof v === 'function' ? v(...args) : v; };
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const els = {
  scene: $('#scene'), nogl: $('#nogl'), demoBtn: $('#demoBtn'), panelToggleBtn: $('#panelToggleBtn'), panelCloseBtn: $('#panelCloseBtn'),
  soundBtn: $('#soundBtn'), themeBtn: $('#themeBtn'), langBtn: $('#langBtn'), camPresets: $('#camPresets'), sidePanel: $('#sidePanel'),
  hudOrder: $('#hudOrder'), liveMath: $('#liveMath'), levelNum: $('#levelNum'), coins: $('#coins'),
  ordersBody: $('#ordersBody'), labBody: $('#labBody'), customerEmoji: $('#customerEmoji'), orderText: $('#orderText'), tip: $('#tip'), orderDots: $('#orderDots'),
  rowsOut: $('#rowsOut'), colsOut: $('#colsOut'), plantBtn: $('#plantBtn'), waterBtn: $('#waterBtn'), rotateBtn: $('#rotateBtn'),
  oddGuide: $('#oddGuide'), oddHelpBtn: $('#oddHelpBtn'), status: $('#status'), foundCount: $('#foundCount'), cards: $('#cards'),
  nextBtn: $('#nextBtn'), restartBtn: $('#restartBtn'), labCount: $('#labCount'), labOut: $('#labOut'), labInsight: $('#labInsight'),
  layoutList: $('#layoutList'), labGroups: $('#labGroups'), toast: $('#toast'),
  demoCard: $('#demoCard'), demoBadge: $('#demoBadge'), demoProgress: $('#demoProgress'), demoCloseBtn: $('#demoCloseBtn'), demoTitle: $('#demoTitle'),
  demoWhat: $('#demoWhat'), demoHow: $('#demoHow'), demoPrevBtn: $('#demoPrevBtn'), demoNextBtn: $('#demoNextBtn'), camHint: $('#camHint'),
};

/* ================= State ================= */
const { ROWS, COLS } = M;
let orderIndex = Math.min(M.ORDERS.length - 1, Math.max(0, Number(saved.orderIndex) || 0));
let coins = Math.max(0, Number(saved.coins) || 0);
const facts = new Set(Array.isArray(saved.facts) ? saved.facts.filter((k) => typeof k === 'string') : []);
const doneOrders = new Set(Array.isArray(saved.done) ? saved.done : []);
let preview = null;          // rect being drawn
let planted = [];            // planted rects with size + cells
let stage = 'draw';          // draw | planted | growing | done
let lastFact = null;
let rotated = false;
let view = 'orders';
let lab = { n: 24, pick: 0 };
let statusMsg = '';
let statusKind = '';
let soundOn = (() => { try { return localStorage.getItem(MUTE_KEY) !== 'true'; } catch { return true; } })();
const demo = { active: false, step: 0, autoAdvance: true, timerId: null, saved: null };
const order = () => M.ORDERS[orderIndex];
function persist() {
  if (demo.active) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ orderIndex, coins, facts: [...facts], done: [...doneOrders] })); } catch { /* ignore */ }
}

/* ================= Sound ================= */
let actx = null;
function ac() { if (!soundOn) return null; try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume().catch(() => {}); return actx; } catch { return null; } }
function tone(freq, dur = 0.12, delay = 0, type = 'triangle', gain = 0.09) {
  const c = ac(); if (!c) return;
  const o = c.createOscillator(); const g = c.createGain(); const t0 = c.currentTime + delay;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.03);
}
const sfx = {
  pick: () => tone(660, 0.05, 0, 'sine', 0.04),
  plant: () => [392, 523].forEach((f, i) => tone(f, 0.11, i * 0.05)),
  grow: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.12, i * 0.08)),
  wrong: () => tone(150, 0.22, 0, 'sawtooth', 0.05),
  win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.15, i * 0.08)),
};

/* ================= Three ================= */
let renderer = null, scene = null, camera = null, controls = null;
let webglReady = false, isSoftwareGL = false, rafId = null, lastFrameTime = 0, sceneClock = 0;
let hemi, keyLight, rimLight;
const groups = { env: new THREE.Group(), field: new THREE.Group(), crops: new THREE.Group(), marks: new THREE.Group(), props: new THREE.Group(), customer: new THREE.Group(), fx: new THREE.Group(), lab: new THREE.Group() };
const anims = [];

function detectSoftwareRenderer(gl) {
  try { const ext = gl.getExtension('WEBGL_debug_renderer_info'); const raw = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : String(gl.getParameter(gl.RENDERER) || ''); return /swiftshader|llvmpipe|software|mesa offscreen/i.test(raw); } catch { return false; }
}
function disposeGroup(g) {
  [...g.children].forEach((k) => { disposeGroup(k); if (k.geometry) k.geometry.dispose(); const mats = Array.isArray(k.material) ? k.material : k.material ? [k.material] : []; mats.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); g.remove(k); });
}
function makeCanvasTexture(draw, w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = isSoftwareGL ? 1 : 4; return tex; }
function std(color, o = {}) { return new THREE.MeshStandardMaterial({ color, roughness: o.roughness ?? 0.6, metalness: o.metalness ?? 0.04, ...o }); }
const FONT = '-apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
function mulberry(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

function initThree() {
  try { renderer = new THREE.WebGLRenderer({ canvas: els.scene, antialias: true, powerPreference: 'high-performance' }); } catch { els.nogl.hidden = false; return; }
  isSoftwareGL = detectSoftwareRenderer(renderer.getContext());
  renderer.setPixelRatio(isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  scene = new THREE.Scene();
  if (!isSoftwareGL) { try { const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; pmrem.dispose(); } catch { /* ignore */ } }
  const narrow = window.innerWidth < 960;
  camera = new THREE.PerspectiveCamera(narrow ? 58 : 40, window.innerWidth / window.innerHeight, 0.1, 400);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = 4; controls.maxDistance = 50; controls.maxPolarAngle = Math.PI * 0.485;
  controls.addEventListener('change', wakeScene);
  controls.addEventListener('start', () => { camAnim.active = false; });
  hemi = new THREE.HemisphereLight(0xf2f8ff, 0x4a6a2a, 1.0); scene.add(hemi);
  keyLight = new THREE.DirectionalLight(0xfff2d2, 2.4); keyLight.position.set(-6, 14, 8);
  if (!isSoftwareGL) {
    keyLight.castShadow = false; keyLight.shadow.mapSize.set(1536, 1536);
    Object.assign(keyLight.shadow.camera, { left: -16, right: 16, top: 14, bottom: -14, near: 1, far: 50 });
    keyLight.shadow.bias = -0.0008;
  }
  scene.add(keyLight);
  rimLight = new THREE.DirectionalLight(0xd6ecff, 0.5); rimLight.position.set(8, 6, -8); scene.add(rimLight);
  Object.values(groups).forEach((g) => scene.add(g));
  webglReady = true;
  applyTheme3D();
  bindPointer();
  window.addEventListener('resize', handleResize);
  document.addEventListener('visibilitychange', () => { if (document.hidden && rafId) { cancelAnimationFrame(rafId); rafId = null; } else if (!document.hidden) wakeScene(); });
}

const PALETTE = {
  light: { sky: 0xcfe9f5, fog: 0xdcf0f6, grass: 0x7cb852, grassAlt: 0x6aa644, soil: 0x8a5a36, soilAlt: 0x7a4e2e, hill: 0x8fbf6a },
  dark: { sky: 0x14243a, fog: 0x182a3c, grass: 0x33593a, grassAlt: 0x2b4d32, soil: 0x6b4a30, soilAlt: 0x5e4029, hill: 0x2f5239 },
};
const P = () => PALETTE[theme === 'dark' ? 'dark' : 'light'];

const CELL = 0.82;
const cellX = (c) => (c - (COLS - 1) / 2) * CELL;
const cellZ = (r) => (r - (ROWS - 1) / 2) * CELL;

function grassTexture() {
  const p = P();
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#' + p.grass.toString(16).padStart(6, '0'); ctx.fillRect(0, 0, w, h);
    const rnd = mulberry(5);
    for (let i = 0; i < 1800; i += 1) { ctx.fillStyle = rnd() > 0.5 ? '#' + p.grassAlt.toString(16).padStart(6, '0') : 'rgba(255,255,210,0.13)'; ctx.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 3, 3 + rnd() * 5); }
    for (let i = 0; i < 40; i += 1) { ctx.fillStyle = ['#fff4f4', '#ffe98a', '#ffd1e8'][i % 3]; ctx.beginPath(); ctx.arc(rnd() * w, rnd() * h, 2.2, 0, Math.PI * 2); ctx.fill(); }
  }, 256, 256);
}

function appleTree(x, z, s, apples = 5) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.26 * s, 1.6 * s, 8), std(0x6b4423, { roughness: 0.9 }));
  trunk.position.y = 0.8 * s; trunk.castShadow = true; g.add(trunk);
  const cols = theme === 'dark' ? [0x2a5434, 0x32603c] : [0x4c9a3f, 0x5fb04a];
  [[0, 2.2, 0, 1.15], [0.7, 1.9, 0.25, 0.8], [-0.65, 1.95, -0.2, 0.85], [0.1, 2.7, -0.3, 0.75]].forEach(([a, b, c, r], i) => {
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(r * s, 1), std(cols[i % 2], { roughness: 0.85, flatShading: true }));
    crown.position.set(a * s, b * s, c * s); crown.castShadow = true; g.add(crown);
  });
  const rnd = mulberry(Math.round(x * 13 + z * 7) + 3);
  for (let i = 0; i < apples; i += 1) {
    const a = rnd() * Math.PI * 2, rr = 0.9 + rnd() * 0.3;
    const ap = new THREE.Mesh(new THREE.SphereGeometry(0.11 * s, 10, 8), std(0xd8342a, { roughness: 0.35 }));
    ap.position.set(Math.cos(a) * rr * s, (1.7 + rnd() * 0.8) * s, Math.sin(a) * rr * s * 0.9 + 0.3 * s);
    g.add(ap);
  }
  g.position.set(x, 0, z);
  return g;
}

function buildEnvironment() {
  disposeGroup(groups.env);
  const p = P();
  const ground = new THREE.Mesh(new THREE.CircleGeometry(90, 64), std(0xffffff, { map: grassTexture(), roughness: 0.96 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; groups.env.add(ground);
  const rnd = mulberry(4);
  for (let i = 0; i < 12; i += 1) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(8 + rnd() * 6, 14, 10), std(p.hill, { roughness: 0.95, flatShading: true }));
    hill.scale.y = 0.35; hill.position.set(-60 + i * 11, -0.5, -38 - rnd() * 12); groups.env.add(hill);
  }
  const spots = [[-10, -7, 1.3], [-13, -2, 1.6], [-11, 4, 1.2], [-8, -11, 1.5], [10, -8, 1.4], [13, -3, 1.6], [11, 3, 1.2], [8, -12, 1.5], [-4, -13, 1.7], [3, -14, 1.6], [-15, 8, 1.3], [15, 7, 1.4], [0, -10, 1.3]];
  spots.forEach(([x, z, s]) => groups.env.add(appleTree(x, z, s, 6)));
  // 谷仓
  const barn = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(4, 2.6, 3.2, 2, 0.05), std(0xb23a2e, { roughness: 0.8 })); body.position.y = 1.3; body.castShadow = true; barn.add(body);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 3.4, 3, 1), std(0x5a3a2a, { roughness: 0.85, flatShading: true })); roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI; roof.position.y = 3.1; roof.scale.set(1, 1, 0.8); barn.add(roof);
  const door = new THREE.Mesh(new RoundedBoxGeometry(1.4, 1.8, 0.08, 1, 0.02), std(0xf1e6cc)); door.position.set(0, 0.9, 1.62); barn.add(door);
  const cross1 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.1), std(0xb23a2e)); cross1.position.set(0, 0.9, 1.68); cross1.rotation.z = 0.9; barn.add(cross1);
  barn.position.set(-12, 0, -9); barn.rotation.y = 0.6; groups.env.add(barn);
  // 栅栏
  const fenceMat = std(0xe8dcc0, { roughness: 0.8 });
  const fx0 = cellX(0) - 1.2, fx1 = cellX(COLS - 1) + 1.2, fz0 = cellZ(0) - 1.2, fz1 = cellZ(ROWS - 1) + 2.6;
  const posts = [];
  for (let x = fx0; x <= fx1 + 0.01; x += 1.1) { posts.push([x, fz0]); if (x < -2.2 || x > 2.2) posts.push([x, fz1]); }
  for (let z = fz0; z <= fz1 + 0.01; z += 1.1) { posts.push([fx0, z]); posts.push([fx1, z]); }
  posts.forEach(([x, z]) => { const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.12), fenceMat); post.position.set(x, 0.45, z); post.castShadow = true; groups.env.add(post); });
  [[fz0, fx0, fx1], [fz1, fx0, -2.2], [fz1, 2.2, fx1]].forEach(([z, a, b]) => { [0.35, 0.7].forEach((y) => { const rail = new THREE.Mesh(new THREE.BoxGeometry(b - a, 0.08, 0.06), fenceMat); rail.position.set((a + b) / 2, y, z); groups.env.add(rail); }); });
  [fx0, fx1].forEach((x) => { [0.35, 0.7].forEach((y) => { const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, fz1 - fz0), fenceMat); rail.position.set(x, y, (fz0 + fz1) / 2); groups.env.add(rail); }); });
  // 云
  for (let i = 0; i < 5; i += 1) {
    const cloud = new THREE.Group();
    const m = new THREE.MeshStandardMaterial({ color: theme === 'dark' ? 0x34445a : 0xffffff, roughness: 1 });
    [[0, 0, 0, 1.5], [1.4, -0.2, 0.2, 1.05], [-1.3, -0.25, 0.1, 0.95]].forEach(([x, y, z, s]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(s, 12, 10), m); b.position.set(x, y, z); cloud.add(b); });
    cloud.position.set(-30 + i * 15, 13 + (i % 2) * 2, -28 - (i % 3) * 3); cloud.userData.speed = 0.25 + i * 0.05;
    groups.env.add(cloud);
  }
  // 蝴蝶 / 萤火
  buildAmbient();
}
let fireflies = null;
function buildAmbient() {
  if (fireflies) { groups.env.remove(fireflies); fireflies.geometry.dispose(); fireflies.material.dispose(); }
  const dark = theme === 'dark';
  const count = dark ? 50 : 22;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3); const base = [];
  const rnd = mulberry(21);
  for (let i = 0; i < count; i += 1) { const x = (rnd() - 0.5) * 26, y = 0.8 + rnd() * 3, z = (rnd() - 0.5) * 20; pos.set([x, y, z], i * 3); base.push([x, y, z, rnd() * 6]); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  fireflies = new THREE.Points(geo, new THREE.PointsMaterial({ color: dark ? 0xd8ff7a : 0xfff6c0, size: dark ? 0.16 : 0.12, transparent: true, opacity: dark ? 0.9 : 0.75, depthWrite: false }));
  fireflies.userData.base = base;
  groups.env.add(fireflies);
}

/* ---------- field ---------- */
const tiles = [];
function soilTexture(alt) {
  const p = P();
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#' + (alt ? p.soilAlt : p.soil).toString(16).padStart(6, '0'); ctx.fillRect(0, 0, w, h);
    const rnd = mulberry(alt ? 9 : 2);
    for (let i = 0; i < 90; i += 1) { ctx.fillStyle = rnd() > 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,220,170,0.12)'; ctx.beginPath(); ctx.arc(rnd() * w, rnd() * h, 1 + rnd() * 2.5, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = 'rgba(40,20,10,0.25)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, h * 0.5); ctx.lineTo(w, h * 0.5); ctx.stroke();
  }, 64, 64);
}
function buildField() {
  disposeGroup(groups.field);
  tiles.length = 0;
  const bed = new THREE.Mesh(new RoundedBoxGeometry(COLS * CELL + 0.7, 0.3, ROWS * CELL + 0.7, 2, 0.08), std(0x6a4528, { roughness: 0.95 }));
  bed.position.y = 0.1; bed.receiveShadow = true; groups.field.add(bed);
  const texA = soilTexture(false), texB = soilTexture(true);
  for (let r = 0; r < ROWS; r += 1) for (let c = 0; c < COLS; c += 1) {
    const i = r * COLS + c;
    const tile = new THREE.Mesh(new RoundedBoxGeometry(CELL - 0.06, 0.12, CELL - 0.06, 1, 0.03), std(0xffffff, { map: (r + c) % 2 ? texB : texA, roughness: 0.95 }));
    tile.position.set(cellX(c), 0.3, cellZ(r));
    tile.receiveShadow = true;
    tile.userData.cell = i;
    groups.field.add(tile);
    tiles.push(tile);
  }
  // 行列标尺
  buildRulers();
}
const rulerSprites = [];
function buildRulers() {
  rulerSprites.forEach((s) => { groups.field.remove(s); s.material.map.dispose(); s.material.dispose(); });
  rulerSprites.length = 0;
  const mk = (text) => {
    const tex = makeCanvasTexture((ctx, w, h) => {
      ctx.fillStyle = theme === 'dark' ? 'rgba(20,32,26,0.85)' : 'rgba(255,252,240,0.9)';
      ctx.beginPath(); ctx.arc(w / 2, h / 2, w / 2 - 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = theme === 'dark' ? '#f1f3e6' : '#3a2e1c'; ctx.font = '800 60px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(text, w / 2, h / 2 + 3);
    }, 96, 96);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
    s.scale.set(0.42, 0.42, 1);
    groups.field.add(s); rulerSprites.push(s);
    return s;
  };
  for (let c = 0; c < COLS; c += 1) mk(String(c + 1)).position.set(cellX(c), 0.35, cellZ(ROWS - 1) + 0.75);
  for (let r = 0; r < ROWS; r += 1) mk(String(r + 1)).position.set(cellX(0) - 0.8, 0.35, cellZ(r));
}

/* ---------- crops ---------- */
function makeSeed() {
  const g = new THREE.Group();
  const s = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), std(0x5a3a1e, { roughness: 0.7 })); s.scale.set(1, 0.6, 0.75); s.position.y = 0.06; s.castShadow = true; g.add(s);
  return g;
}
function makeSprout() {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.3, 6), std(0x5aa03c)); stem.position.y = 0.15; g.add(stem);
  [-1, 1].forEach((sd) => { const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), std(0x7cc850, { roughness: 0.7 })); leaf.scale.set(1.3, 0.25, 0.7); leaf.position.set(sd * 0.1, 0.28, 0); leaf.rotation.z = sd * 0.5; g.add(leaf); });
  return g;
}
function makeSapling(apples = true) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.5, 7), std(0x7a4e2a, { roughness: 0.9 })); trunk.position.y = 0.25; trunk.castShadow = true; g.add(trunk);
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), std(theme === 'dark' ? 0x2f5e38 : 0x4f9f3e, { roughness: 0.8, flatShading: true })); crown.position.y = 0.68; crown.castShadow = true; g.add(crown);
  const crown2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), std(theme === 'dark' ? 0x376a40 : 0x62b34a, { roughness: 0.8, flatShading: true })); crown2.position.set(0.12, 0.86, 0.05); g.add(crown2);
  if (apples) [[0.2, 0.62, 0.18], [-0.18, 0.7, 0.2], [0.02, 0.55, 0.28]].forEach(([x, y, z]) => { const a = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), std(0xd8342a, { roughness: 0.3 })); a.position.set(x, y, z); g.add(a); });
  return g;
}
function makePig() {
  const g = new THREE.Group();
  const pink = std(0xf4a6b8, { roughness: 0.7 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), pink); body.scale.set(1.2, 0.9, 0.95); body.position.y = 0.32; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), pink); head.position.set(0.3, 0.42, 0); g.add(head);
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 12), std(0xe8889c)); snout.rotation.z = Math.PI / 2; snout.position.set(0.5, 0.38, 0); g.add(snout);
  [-1, 1].forEach((s) => { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.14, 4), pink); ear.position.set(0.24, 0.62, s * 0.1); g.add(ear); const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 5), std(0x1b1410)); eye.position.set(0.44, 0.48, s * 0.08); g.add(eye); });
  return g;
}
function makeRock() {
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3, 0), std(theme === 'dark' ? 0x5a5f68 : 0x8f8b82, { roughness: 0.95, flatShading: true }));
  rock.position.y = 0.2; rock.castShadow = true;
  return rock;
}

let cropKey = '';
const growers = [];
function refreshField(animateGrow = false) {
  if (!webglReady) return;
  const o = order();
  const key = [orderIndex, view, stage, preview ? JSON.stringify(preview) : '', planted.map((p) => p.cells.join('.')).join('|'), theme, lang, lab.n, lab.pick, els.labGroups.checked, animateGrow].join('#');
  if (key === cropKey) return;
  cropKey = key;
  disposeGroup(groups.crops);
  disposeGroup(groups.marks);
  growers.length = 0;
  const tileColor = (i, hex, emissive = 0) => { const m = tiles[i].material; m.color.set(hex); m.emissive.set(emissive); };
  tiles.forEach((tl, i) => { tl.material.color.set(0xffffff); tl.material.emissive.set(0x000000); tl.position.y = 0.3; });

  if (view === 'lab') { renderLabField(); return; }

  for (let i = 0; i < ROWS * COLS; i += 1) {
    if (M.isStone(o, i)) {
      const rock = makeRock(); rock.position.set(cellX(i % COLS), 0.36, cellZ(Math.floor(i / COLS))); groups.crops.add(rock);
      tileColor(i, 0xb8b0a0);
    }
  }
  const pig = M.pigCell(o, planted);
  planted.forEach((p, pi) => {
    p.cells.forEach((i, k) => {
      const x = cellX(i % COLS), z = cellZ(Math.floor(i / COLS));
      let obj;
      if (stage === 'done') {
        if (o.odd && i === pig) { obj = makePig(); }
        else obj = makeSapling(true);
      } else if (stage === 'growing') obj = makeSapling(true);
      else obj = makeSeed();
      obj.position.x = x; obj.position.z = z; obj.position.y += 0.36;
      groups.crops.add(obj);
      if (animateGrow && stage === 'growing') { obj.scale.setScalar(0.01); growers.push({ obj, delay: k * 0.035 + pi * 0.1, t: 0 }); }
      tileColor(i, pi === 1 ? 0xd8c08a : 0xc9a46a);
    });
    addFrame(p, pi === 1 ? 0x4fb3dc : 0xf2c14e, p.rows + '×' + p.cols);
  });
  if (preview && stage === 'draw') {
    const cells = M.rectCells(preview);
    cells.forEach((i) => { if (!M.isStone(o, i)) { tileColor(i, 0xffe08a, 0x3a2a00); tiles[i].position.y = 0.34; } });
    const sz = M.rectSize(preview);
    addFrame(preview, 0xfff1b0, sz.rows + '×' + sz.cols + '=' + sz.total);
  }
  if (stage === 'done' && rotated && planted[0]) {
    // 旋转后显示交换后的算式
  }
  wakeScene();
}

function addFrame(rect, color, label) {
  const x0 = cellX(rect.c0) - CELL / 2, x1 = cellX(rect.c1) + CELL / 2;
  const z0 = cellZ(rect.r0) - CELL / 2, z1 = cellZ(rect.r1) + CELL / 2;
  const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35, roughness: 0.5 });
  const th = 0.07;
  [[(x0 + x1) / 2, z0, x1 - x0 + th, th], [(x0 + x1) / 2, z1, x1 - x0 + th, th], [x0, (z0 + z1) / 2, th, z1 - z0 + th], [x1, (z0 + z1) / 2, th, z1 - z0 + th]].forEach(([x, z, w, d]) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), mat); bar.position.set(x, 0.4, z); groups.marks.add(bar);
  });
  if (label) {
    const sp = labelSprite(label, color);
    sp.position.set((x0 + x1) / 2, 1.55, z0 - 0.1);
    groups.marks.add(sp);
  }
}
function labelSprite(text, color = 0xffffff) {
  const tex = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = theme === 'dark' ? 'rgba(20,32,26,0.92)' : 'rgba(255,253,245,0.94)';
    const r = 40; ctx.beginPath(); ctx.moveTo(r, 4); ctx.arcTo(w - 4, 4, w - 4, h - 4, r); ctx.arcTo(w - 4, h - 4, 4, h - 4, r); ctx.arcTo(4, h - 4, 4, 4, r); ctx.arcTo(4, 4, w - 4, 4, r); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 8; ctx.strokeStyle = '#' + new THREE.Color(color).getHexString(); ctx.stroke();
    ctx.fillStyle = theme === 'dark' ? '#f7f3e6' : '#2c2a1c'; ctx.font = '800 64px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 3);
  }, 320, 110);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(1.7, 0.58, 1); sp.renderOrder = 6;
  return sp;
}

/* ---------- lab field ---------- */
function labLayouts() { return M.layoutsFor(lab.n); }
function renderLabField() {
  const list = labLayouts();
  if (!list.length) {
    const sp = labelSprite(lab.n + ' ✕', 0xc8412f); sp.position.set(0, 1.4, 0); sp.scale.set(2.2, 0.75, 1); groups.marks.add(sp);
    return;
  }
  const [r, c] = list[Math.min(lab.pick, list.length - 1)];
  const rect = { r0: 0, r1: r - 1, c0: 0, c1: c - 1 };
  M.rectCells(rect).forEach((i) => {
    const tree = makeSapling(true); tree.position.set(cellX(i % COLS), 0.36, cellZ(Math.floor(i / COLS))); groups.crops.add(tree);
    tiles[i].material.color.set(0xc9a46a);
  });
  addFrame(rect, 0xf2c14e, r + '×' + c + '=' + r * c);
  if (els.labGroups.checked) {
    for (let rr = 0; rr < r; rr += 1) {
      const z = cellZ(rr);
      const x0 = cellX(0) - CELL / 2 + 0.06, x1 = cellX(c - 1) + CELL / 2 - 0.06;
      const col = [0x4fb3dc, 0xe2557a, 0x7cc850, 0x9b7bff][rr % 4];
      const bar1 = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.03, 0.04), new THREE.MeshBasicMaterial({ color: col })); bar1.position.set((x0 + x1) / 2, 0.38, z - CELL / 2 + 0.08); groups.marks.add(bar1);
      const bar2 = bar1.clone(); bar2.position.z = z + CELL / 2 - 0.08; groups.marks.add(bar2);
    }
  }
}

/* ---------- customer ---------- */
let customerSprite = null;
function buildCustomer() {
  disposeGroup(groups.customer);
  const o = order();
  const stall = new THREE.Group();
  const table = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.12, 1.1, 1, 0.03), std(0xb07a42, { roughness: 0.75 })); table.position.y = 0.95; table.castShadow = true; stall.add(table);
  [-1.1, 1.1].forEach((x) => { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.95, 0.9), std(0x7a4e2a)); leg.position.set(x, 0.47, 0); stall.add(leg); });
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.3, 1.14), std(0xf7f1e0, { roughness: 0.9 })); cloth.position.y = 0.78; stall.add(cloth);
  // 苹果筐
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.36, 14, 1, true), std(0xc99a5b, { roughness: 0.9, side: THREE.DoubleSide })); basket.position.set(0.7, 1.19, 0); stall.add(basket);
  for (let i = 0; i < 5; i += 1) { const a = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), std(0xd8342a, { roughness: 0.35 })); a.position.set(0.7 + Math.cos(i * 1.3) * 0.18, 1.36, Math.sin(i * 1.3) * 0.18); stall.add(a); }
  stall.position.set(0, 0, cellZ(ROWS - 1) + 2.0);
  groups.customer.add(stall);
  // 客人：圆滚滚的身体 + 大表情牌
  const bodyColor = { '🐰': 0xf1ece4, '🦊': 0xe07a2f, '🐻': 0x9a6a3e, '🐼': 0xf4f4f4, '🦝': 0x8c8f96, '🐨': 0xa7adb5, '🦁': 0xd9a441, '🐯': 0xe8952f, '🐷': 0xf4a6b8, '🐵': 0xa9744a, '🦉': 0x8a6a4a }[o.emoji] || 0xf1ece4;
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 16), std(bodyColor, { roughness: 0.8 })); body.scale.set(1, 1.1, 0.9); body.position.set(-1.9, 0.62, cellZ(ROWS - 1) + 2.1); body.castShadow = true; groups.customer.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), std(bodyColor, { roughness: 0.8 })); head.position.set(-1.9, 1.45, cellZ(ROWS - 1) + 2.1); head.castShadow = true; groups.customer.add(head);
  customerSprite = emojiSprite(o.emoji);
  customerSprite.position.set(-1.9, 2.25, cellZ(ROWS - 1) + 2.1);
  groups.customer.add(customerSprite);
  // 订单木牌
  orderBoard = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.6, 7), std(0x6b4423)); post.position.y = 0.8; orderBoard.add(post);
  boardFace = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true }));
  boardFace.scale.set(2.4, 0.8, 1); boardFace.position.y = 1.9; orderBoard.add(boardFace);
  orderBoard.position.set(2.4, 0, cellZ(ROWS - 1) + 2.2);
  groups.customer.add(orderBoard);
  refreshBoard();
}
let orderBoard = null, boardFace = null;
function emojiSprite(emoji) {
  const tex = makeCanvasTexture((ctx, w, h) => { ctx.font = '150px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(emoji, w / 2, h / 2 + 8); }, 192, 192);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  s.scale.set(0.9, 0.9, 1);
  return s;
}
function refreshBoard() {
  if (!boardFace) return;
  const o = order();
  const tex = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#f3dfb4'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#8a5a32'; ctx.lineWidth = 12; ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#4a2f18'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 70px ' + FONT;
    ctx.fillText((lang === 'zh' ? '订单 ' : 'Order ') + o.n + ' 🍎', w / 2, h / 2 + 4);
  }, 420, 140);
  if (boardFace.material.map) boardFace.material.map.dispose();
  boardFace.material.map = tex; boardFace.material.needsUpdate = true;
}

/* ---------- fx ---------- */
function burst(pos, colors, count = 60) {
  if (!webglReady) return;
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), new THREE.MeshBasicMaterial({ color: colors[i % colors.length] }));
    m.position.copy(pos); groups.fx.add(m);
    parts.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 6, 3 + Math.random() * 4, (Math.random() - 0.5) * 6) });
  }
  let life = 0;
  anims.push({ update(dt) {
    life += dt;
    parts.forEach((p) => { p.v.y -= 6 * dt; p.m.position.addScaledVector(p.v, dt); });
    if (life > 1.8) { parts.forEach((p) => { groups.fx.remove(p.m); p.m.geometry.dispose(); p.m.material.dispose(); }); return false; }
    return true;
  } });
}

/* ---------- camera ---------- */
function isPortrait() { return window.innerWidth / Math.max(1, window.innerHeight) < 0.85; }
const PORTRAIT_CAMERAS = (dl) => ({
  hero: { pos: [-0.45, 16.2 + dl, 19.6 + dl], look: [-0.6, 0, 1.4] },
  top: { pos: [0.1, 25.5 + dl, 1.4], look: [0.1, 0, 0.6] },
  customer: { pos: [0.35, 6.6, cellZ(ROWS - 1) + 18.2], look: [0.05, 0.8, cellZ(ROWS - 1) + 1.6] },
  low: { pos: [-8.5, 4.2, 11.5], look: [-1.5, 0.5, 0.8] },
});
const camAnim = { active: false, pos: new THREE.Vector3(), look: new THREE.Vector3() };
let camPreset = 'hero';
function presetPose(name) {
  const narrow = window.innerWidth < 960;
  const tiny = window.innerWidth < 600;
  const bx = narrow ? 0 : 1.5;
  const lift = narrow ? (demo.active ? 1.5 : 0.2) : 0;
  if (isPortrait()) {
    const dl = demo.active ? 1.2 : 0;
    const portrait = PORTRAIT_CAMERAS(dl);
    if (portrait[name]) return portrait[name];
  }
  if (name === 'top') return { pos: [bx * 0.5 + 0.55, tiny ? 17 : narrow ? 15 : 14.6, 1.15], look: [bx * 0.5 + 0.55, 0, 0.85] };
  if (name === 'customer') return { pos: [1.25, 4.6, cellZ(ROWS - 1) + 13.4], look: [1.05, 0.9, cellZ(ROWS - 1) + 1.4] };
  if (name === 'low') return { pos: [-7.5 + bx * 0.3, 3.4, 9.5], look: [-1.2 + bx * 0.6, 0.5, 0.5] };
  if (tiny) return { pos: [0, 13.5 + lift, 15.5], look: [0, 0, 1.6] };
  return { pos: [0.4 + bx, 9.2 + lift, narrow ? 13.5 : 11.2], look: [bx * 0.5, 0.2, 1.0] };
}
function setCameraPreset(name, instant = false) {
  camPreset = name;
  els.camPresets.querySelectorAll('.cam-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.cam === name));
  if (!webglReady) return;
  const { pos, look } = presetPose(name);
  if (instant || isSoftwareGL || reducedMotion) { camera.position.set(...pos); controls.target.set(...look); controls.update(); camAnim.active = false; }
  else { camAnim.pos.set(...pos); camAnim.look.set(...look); camAnim.active = true; }
  wakeScene();
}
function handleResize() {
  if (!webglReady) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.fov = window.innerWidth < 960 ? 58 : 40;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  setCameraPreset(camPreset, true);
}
function wakeScene() { if (!webglReady || document.hidden || rafId !== null) return; lastFrameTime = performance.now(); rafId = requestAnimationFrame(renderLoop); }
const fieldSpin = { angle: 0, target: 0 };
function renderLoop(now) {
  rafId = null;
  if (!webglReady || document.hidden) return;
  if (scene.fog) { const d = camera.position.distanceTo(controls.target); scene.fog.near = Math.max(26, d * 1.3); scene.fog.far = Math.max(80, d * 3.4); }
  const dt = Math.min(0.25, Math.max(0.001, (now - lastFrameTime) / 1000));
  lastFrameTime = now;
  sceneClock += dt;
  for (let i = anims.length - 1; i >= 0; i -= 1) if (!anims[i].update(dt)) anims.splice(i, 1);
  if (camAnim.active) {
    const k = Math.min(1, dt * 4.5);
    camera.position.lerp(camAnim.pos, k); controls.target.lerp(camAnim.look, k);
    if (camera.position.distanceTo(camAnim.pos) < 0.02 && controls.target.distanceTo(camAnim.look) < 0.02) { camera.position.copy(camAnim.pos); controls.target.copy(camAnim.look); camAnim.active = false; }
  }
  for (let i = growers.length - 1; i >= 0; i -= 1) {
    const g = growers[i];
    g.t += dt;
    const k = Math.max(0, Math.min(1, (g.t - g.delay) / 0.45));
    const s = k < 1 ? 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2) : 1; // easeOutBack
    g.obj.scale.setScalar(Math.max(0.01, s * k > 0 ? Math.max(0.01, s) : 0.01));
    if (k >= 1) { g.obj.scale.setScalar(1); growers.splice(i, 1); }
  }
  // 旋转魔法：整块田地与作物一起转动
  fieldSpin.angle += (fieldSpin.target - fieldSpin.angle) * Math.min(1, dt * 3.2);
  [groups.field, groups.crops, groups.marks].forEach((g) => { g.rotation.y = fieldSpin.angle; });
  if (customerSprite && !reducedMotion) customerSprite.position.y = 2.25 + Math.sin(sceneClock * 2.4) * 0.06;
  groups.env.children.forEach((o) => { if (o.userData.speed && !reducedMotion) { o.position.x += o.userData.speed * dt; if (o.position.x > 60) o.position.x = -60; } });
  if (fireflies && !reducedMotion) {
    const arr = fireflies.geometry.attributes.position.array;
    fireflies.userData.base.forEach(([x, y, z, ph], i) => { arr[i * 3] = x + Math.sin(sceneClock * 0.7 + ph) * 0.6; arr[i * 3 + 1] = y + Math.sin(sceneClock * 1.3 + ph) * 0.3; arr[i * 3 + 2] = z + Math.cos(sceneClock * 0.6 + ph) * 0.6; });
    fireflies.geometry.attributes.position.needsUpdate = true;
  }
  controls.update();
  renderer.render(scene, camera);
  if (!reducedMotion || anims.length || camAnim.active || growers.length || Math.abs(fieldSpin.target - fieldSpin.angle) > 0.001) rafId = requestAnimationFrame(renderLoop);
}

/* ---------- pointer: drag rectangle ---------- */
const raycaster = new THREE.Raycaster();
function cellFromEvent(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  // 田地可能被旋转，先把射线变换到田地局部坐标
  const hit = raycaster.intersectObjects(tiles, false)[0];
  return hit ? hit.object.userData.cell : -1;
}
let dragStart = -1;
function bindPointer() {
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', (e) => {
    if (demo.active || view !== 'orders' || stage !== 'draw') return;
    const i = cellFromEvent(e);
    if (i < 0) return;
    if (M.isStone(order(), i)) { show(t('badStone'), 'bad'); sfx.wrong(); return; }
    dragStart = i;
    controls.enabled = false;
    cv.setPointerCapture?.(e.pointerId);
    setPreviewRect(M.rectFrom(i, i));
  });
  cv.addEventListener('pointermove', (e) => {
    if (dragStart < 0) return;
    const i = cellFromEvent(e);
    if (i < 0 || M.isStone(order(), i)) return;
    setPreviewRect(M.rectFrom(dragStart, i));
  });
  const end = () => { if (dragStart >= 0) { dragStart = -1; controls.enabled = true; } };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);
}
function setPreviewRect(rect) {
  if (!rect || demo.active) return;
  preview = rect;
  rotated = false;
  sfx.pick();
  render();
}

/* ================= Game ================= */
function setStatus(msg, kind = '') { statusMsg = msg; statusKind = kind; }
function resetOrder() {
  stage = 'draw'; preview = null; planted = []; lastFact = null; rotated = false;
  fieldSpin.target = 0;
  const o = order();
  els.tip.textContent = o.odd ? t('oddTip') : t('tip0');
  setStatus('');
  if (webglReady) buildCustomer();
  render();
}
function reasonText(res) {
  const o = order();
  switch (res.reason) {
    case 'stone': return t('badStone');
    case 'overlap': return t('badOverlap');
    case 'split-need-two': return t('splitNeedTwo');
    case 'split-second': return t('splitSecond', res.got, res.need);
    case 'odd-need-24': return t('wrongOdd');
    case 'empty': return t('empty');
    default: return t('badSize', res.got ?? 0, res.need ?? o.n);
  }
}
function plant() {
  if (demo.active || view !== 'orders') return;
  if (!preview || stage !== 'draw') { show(t('empty'), 'bad'); return; }
  const o = order();
  const res = M.checkPlant(o, preview, planted);
  if (!res.ok) { show(reasonText(res), 'bad'); sfx.wrong(); return; }
  const entry = { ...preview, rows: res.rows, cols: res.cols, total: res.total, cells: M.rectCells(preview) };
  if (o.split) {
    planted.push(entry);
    preview = null;
    sfx.plant();
    if (planted.length === 2) { stage = 'planted'; show(t('planted'), 'good'); }
    else show(t('splitPlanted', res.total, o.n - res.total));
  } else {
    planted = [entry]; preview = null; stage = 'planted'; sfx.plant(); show(t('planted'), 'good');
  }
  window.cool?.track?.('plant-orchard', { order: o.n, rows: res.rows, cols: res.cols });
  render();
}
function water() {
  if (demo.active || view !== 'orders') return;
  const o = order();
  if (!planted.length) { show(t('empty'), 'bad'); return; }
  if (!M.checkHarvest(o, planted)) { show(o.odd ? t('wrongOdd') : t('badSize', planted.reduce((a, p) => a + p.total, 0), o.n), 'bad'); sfx.wrong(); return; }
  stage = 'growing';
  sfx.grow();
  render(true);
  const token = orderIndex;
  setTimeout(() => { if (token === orderIndex && stage === 'growing') finishHarvest(); }, reducedMotion ? 200 : 1100);
}
function finishHarvest() {
  const o = order();
  stage = 'done';
  if (!doneOrders.has(orderIndex)) { coins += 10 + orderIndex; doneOrders.add(orderIndex); }
  const p = planted[0];
  if (p && !o.split) lastFact = [p.rows, p.cols];
  else if (p) lastFact = [p.rows, p.cols];
  planted.forEach((part) => facts.add(M.keyOf(part.rows, part.cols)));
  if (o.split) { const [a, b] = planted; show(t('splitWin', a.rows, a.cols, b.rows, b.cols, o.n), 'good', true); }
  else if (o.odd) show(t('oddWin', p.total, o.n), 'good', true);
  else show(t('harvest', p.rows + '×' + p.cols + '=' + p.total), 'good');
  const center = new THREE.Vector3(0, 1.2, 0);
  if (o.n === 56 && !o.split) { show(t('firework'), 'good', true); burst(center, [0xf2c14e, 0xe2557a, 0x4fb3dc, 0x7cc850], 120); }
  else burst(center, [0xd8342a, 0xf2c14e, 0x7cc850], 40);
  sfx.win();
  persist();
  window.cool?.stage?.('orchard-order-' + (orderIndex + 1));
  if (doneOrders.size >= M.ORDERS.length) window.cool?.complete?.();
  render();
}
function rotateMagic() {
  if (demo.active || stage !== 'done' || !lastFact) return;
  const [a, b] = lastFact;
  rotated = !rotated;
  fieldSpin.target = rotated ? Math.PI / 2 : 0;
  show(t('comm', a, b) + ' ' + t('rotatedNote', a, b), 'good', true);
  facts.add(M.keyOf(a, b));
  burst(new THREE.Vector3(0, 1.2, 0), [0xf2c14e, 0xe2557a, 0x4fb3dc], 50);
  sfx.win();
  persist();
  render();
}
function showOddExample() {
  if (!order().odd || stage !== 'draw' || demo.active) return;
  preview = { r0: 0, r1: 3, c0: 0, c1: 5 };
  show(t('oddSelected'));
  render();
}
function nextOrder() {
  if (stage !== 'done' || demo.active) return;
  orderIndex += 1;
  if (orderIndex >= M.ORDERS.length) { orderIndex = 0; resetOrder(); show(t('complete'), 'good', true); persist(); return; }
  persist();
  resetOrder();
}
function restart() {
  if (demo.active) return;
  orderIndex = 0; coins = 0; facts.clear(); doneOrders.clear();
  persist();
  resetOrder();
}
function stepSize(which, d) {
  if (demo.active || stage !== 'draw' || view !== 'orders') return;
  const cur = preview ? M.rectSize(preview) : { rows: 0, cols: 0 };
  let rows = cur.rows || 1, cols = cur.cols || 1;
  if (!preview) { rows = which === 'rows' ? 0 : 1; cols = which === 'cols' ? 0 : 1; }
  if (which === 'rows') rows += d; else cols += d;
  rows = Math.min(ROWS, Math.max(1, rows)); cols = Math.min(COLS, Math.max(1, cols));
  const r0 = preview ? preview.r0 : 0, c0 = preview ? preview.c0 : 0;
  const rect = M.rectFromSize(rows, cols, Math.min(r0, ROWS - rows), Math.min(c0, COLS - cols));
  if (rect) { preview = rect; render(); }
}

/* ================= Render DOM ================= */
function render(animateGrow = false) {
  const o = order();
  els.customerEmoji.textContent = o.emoji;
  const orderText = o.split ? t('splitOrder', o.emoji, o.n) : o.odd ? t('oddOrder', o.emoji, o.n) : t('order', o.emoji, o.n);
  els.orderText.textContent = orderText;
  els.hudOrder.textContent = t('hudOrder', o.emoji, o.n);
  els.levelNum.textContent = (orderIndex + 1) + '/' + M.ORDERS.length;
  els.coins.textContent = String(coins);
  els.foundCount.textContent = String(facts.size);
  els.oddGuide.hidden = !o.odd;
  const sum = planted.reduce((a, p) => a + p.total, 0);
  if (preview) { const sz = M.rectSize(preview); els.liveMath.textContent = t('live', sz.rows, sz.cols, sz.total); }
  else if (planted.length) { const p = planted[planted.length - 1]; els.liveMath.textContent = o.split ? t('liveSplit', sum, o.n) : t('live', rotated ? p.cols : p.rows, rotated ? p.rows : p.cols, p.total); }
  else els.liveMath.textContent = '—';
  const sz = preview ? M.rectSize(preview) : null;
  els.rowsOut.textContent = sz ? String(sz.rows) : '–';
  els.colsOut.textContent = sz ? String(sz.cols) : '–';
  els.plantBtn.disabled = stage !== 'draw' || !preview || demo.active;
  els.waterBtn.disabled = !planted.length || stage !== 'planted' || demo.active;
  els.rotateBtn.disabled = stage !== 'done' || !lastFact || demo.active;
  els.nextBtn.disabled = stage !== 'done' || demo.active;
  els.status.textContent = statusMsg;
  els.status.classList.toggle('is-bad', statusKind === 'bad');
  els.status.classList.toggle('is-good', statusKind === 'good');
  els.orderDots.innerHTML = '';
  M.ORDERS.forEach((_, i) => { const d = document.createElement('span'); d.className = 'order-dot' + (doneOrders.has(i) ? ' is-done' : '') + (i === orderIndex ? ' is-current' : ''); els.orderDots.append(d); });
  els.cards.innerHTML = '';
  [...facts].sort((a, b) => Number(a.split('x')[0]) - Number(b.split('x')[0]) || Number(a.split('x')[1]) - Number(b.split('x')[1])).forEach((k) => {
    const [a, b] = k.split('x').map(Number);
    const card = document.createElement('div'); card.className = 'fact'; card.textContent = '🍎 ' + a + '×' + b + '=' + a * b; els.cards.append(card);
  });
  $$('#viewStrip .mode-pill').forEach((b) => b.classList.toggle('is-active', b.dataset.view === view));
  els.ordersBody.hidden = view !== 'orders';
  els.labBody.hidden = view !== 'lab';
  renderLabPanel();
  els.soundBtn.textContent = soundOn ? '🔊' : '🔇';
  els.soundBtn.setAttribute('aria-pressed', String(!soundOn));
  els.soundBtn.setAttribute('aria-label', t(soundOn ? 'soundOff' : 'soundOn'));
  els.themeBtn.textContent = theme === 'light' ? '🌙' : '☀️';
  refreshField(animateGrow);
}
function renderLabPanel() {
  els.labOut.textContent = String(lab.n);
  const list = labLayouts();
  els.layoutList.innerHTML = '';
  list.forEach(([r, c], i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'layout-chip' + (i === lab.pick ? ' is-active' : '');
    b.textContent = r + '×' + c + '=' + r * c + (r !== c ? ' · ' + c + '×' + r : '');
    b.addEventListener('click', () => { lab.pick = i; render(); });
    els.layoutList.append(b);
  });
  if (list.length > 1) els.labInsight.textContent = t('labMany', lab.n, list.length) + ' ' + t('labGroupsText', list[Math.min(lab.pick, list.length - 1)][0], list[Math.min(lab.pick, list.length - 1)][1]);
  else if (list.length === 1) els.labInsight.textContent = M.isPrime(lab.n) ? t('labPrime', lab.n) : t('labOne', lab.n, list[0][0], list[0][1]);
  else els.labInsight.textContent = M.isPrime(lab.n) ? t('labPrime', lab.n) : t('labNone', lab.n);
}
function show(msg, kind = '', magic = false) {
  els.tip.textContent = msg;
  setStatus(msg, kind);
  els.toast.textContent = msg;
  els.toast.hidden = false;
  els.toast.classList.toggle('magic', magic);
  clearTimeout(show.timer);
  show.timer = setTimeout(() => { els.toast.hidden = true; }, magic ? 2800 : 1900);
  render();
}
function setView(v) {
  view = v === 'lab' ? 'lab' : 'orders';
  render();
  setCameraPreset(view === 'lab' ? 'top' : 'hero');
}

function applyLang() {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = t('doc');
  els.langBtn.textContent = lang === 'zh' ? 'EN' : '中';
  $$('[data-t]').forEach((n) => { const v = T()[n.dataset.t]; if (typeof v === 'string') n.textContent = v; });
  const o = order();
  els.tip.textContent = o.odd ? t('oddTip') : t('tip0');
  setStatus('');
  if (webglReady) { buildRulers(); refreshBoard(); }
  cropKey = '';
  render();
  if (demo.active) renderDemoCard();
}
function applyTheme3D() {
  if (!webglReady) return;
  const p = P();
  scene.background = new THREE.Color(p.sky);
  scene.fog = new THREE.Fog(p.fog, 40, 120);
  hemi.intensity = theme === 'dark' ? 0.95 : 1.0;
  keyLight.intensity = theme === 'dark' ? 1.9 : 2.4;
  keyLight.color.set(theme === 'dark' ? 0x9fb8ff : 0xfff2d2);
  buildEnvironment();
  buildField();
  buildCustomer();
  cropKey = '';
  wakeScene();
}
function applyTheme() { document.documentElement.dataset.theme = theme; applyTheme3D(); render(); }

/* ================= Demo ================= */
function clearDemoTimers() { if (demo.timerId) { clearTimeout(demo.timerId); demo.timerId = null; } }
function renderDemoCard() {
  const d = T();
  const s = d.demoSteps[demo.step];
  els.demoBadge.textContent = (demo.step + 1) + ' / ' + d.demoSteps.length;
  els.demoTitle.textContent = s.title;
  els.demoWhat.textContent = s.what;
  els.demoHow.textContent = s.how;
  els.demoProgress.querySelectorAll('.demo-seg').forEach((seg, i) => { seg.classList.toggle('is-done', i < demo.step); seg.classList.toggle('is-active', i === demo.step); });
  els.demoPrevBtn.disabled = demo.step === 0;
  els.demoNextBtn.innerHTML = demo.step === d.demoSteps.length - 1 ? '<span>' + d.demoFinish + '</span> ✓' : '<span>' + d.demoNext + '</span> →';
}
const demoCam = ['hero', 'top', 'top', 'hero', 'top'];
function demoSetup(i) {
  view = 'orders';
  rotated = false; fieldSpin.target = 0;
  orderIndex = 3; // 24
  stage = 'draw'; preview = null; planted = []; lastFact = null;
  setStatus('');
  if (i === 1) preview = { r0: 1, r1: 4, c0: 2, c1: 7 };
  if (i === 2) { planted = [{ r0: 1, r1: 4, c0: 2, c1: 7, rows: 4, cols: 6, total: 24, cells: M.rectCells({ r0: 1, r1: 4, c0: 2, c1: 7 }) }]; stage = 'growing'; }
  if (i === 3) { planted = [{ r0: 1, r1: 4, c0: 2, c1: 7, rows: 4, cols: 6, total: 24, cells: M.rectCells({ r0: 1, r1: 4, c0: 2, c1: 7 }) }]; stage = 'done'; lastFact = [4, 6]; rotated = true; fieldSpin.target = Math.PI / 2; }
  if (i === 4) {
    view = 'lab'; lab = { n: 23, pick: 0 };
  }
  if (webglReady) buildCustomer();
  els.tip.textContent = t('tip0');
  render(i === 2);
  if (i === 3) setStatus(t('comm', 4, 6), 'good');
  render();
}
function applyDemoStep(i) {
  clearDemoTimers();
  demo.step = i;
  demoSetup(i);
  setCameraPreset(demoCam[i]);
  renderDemoCard();
  if (demo.autoAdvance) requestAnimationFrame(() => requestAnimationFrame(() => {
    if (!demo.active || !demo.autoAdvance || demo.step !== i) return;
    demo.timerId = setTimeout(() => { if (!demo.active || !demo.autoAdvance) return; if (demo.step < 4) applyDemoStep(demo.step + 1); else stopDemo(); }, 14000);
  }));
}
function startDemo() {
  if (demo.active) { stopDemo(); return; }
  demo.saved = { orderIndex, preview, planted: structuredClone(planted), stage, lastFact, rotated, view, lab: { ...lab }, camPos: webglReady ? camera.position.toArray() : null, camLook: webglReady ? controls.target.toArray() : null, camPreset };
  demo.active = true; demo.autoAdvance = true;
  els.sidePanel.classList.remove('is-open');
  els.panelToggleBtn.setAttribute('aria-expanded', 'false');
  els.demoCard.hidden = false; els.camHint.hidden = true;
  els.demoBtn.classList.add('is-active');
  applyDemoStep(0);
}
function stopDemo() {
  clearDemoTimers();
  demo.active = false; demo.step = 0;
  els.demoCard.hidden = true; els.camHint.hidden = false;
  els.demoBtn.classList.remove('is-active');
  if (demo.saved) {
    const s = demo.saved;
    orderIndex = s.orderIndex; preview = s.preview; planted = s.planted; stage = s.stage === 'growing' ? 'done' : s.stage; lastFact = s.lastFact; rotated = s.rotated; view = s.view; lab = s.lab;
    fieldSpin.target = rotated ? Math.PI / 2 : 0;
    if (webglReady) buildCustomer();
    if (webglReady && s.camPos) { camera.position.set(...s.camPos); controls.target.set(...s.camLook); controls.update(); camPreset = s.camPreset; els.camPresets.querySelectorAll('.cam-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.cam === camPreset)); }
    demo.saved = null;
  }
  els.labCount.value = String(lab.n);
  setStatus('');
  cropKey = '';
  render();
}

/* ================= Events ================= */
function bindEvents() {
  els.demoBtn.addEventListener('click', startDemo);
  els.demoCloseBtn.addEventListener('click', stopDemo);
  els.demoPrevBtn.addEventListener('click', () => { demo.autoAdvance = false; if (demo.step > 0) applyDemoStep(demo.step - 1); });
  els.demoNextBtn.addEventListener('click', () => { demo.autoAdvance = false; if (demo.step < 4) applyDemoStep(demo.step + 1); else stopDemo(); });
  els.panelToggleBtn.addEventListener('click', () => { const open = els.sidePanel.classList.toggle('is-open'); els.panelToggleBtn.setAttribute('aria-expanded', String(open)); });
  els.panelCloseBtn.addEventListener('click', () => { els.sidePanel.classList.remove('is-open'); els.panelToggleBtn.setAttribute('aria-expanded', 'false'); });
  els.soundBtn.addEventListener('click', () => { soundOn = !soundOn; try { localStorage.setItem(MUTE_KEY, String(!soundOn)); } catch { /* ignore */ } if (soundOn) sfx.plant(); render(); });
  els.themeBtn.addEventListener('click', () => { theme = theme === 'light' ? 'dark' : 'light'; try { localStorage.setItem('kidslab.theme', theme); } catch { /* ignore */ } window.cool?.preferences?.setTheme?.(theme); applyTheme(); });
  els.langBtn.addEventListener('click', () => { lang = lang === 'zh' ? 'en' : 'zh'; try { localStorage.setItem('kidslab.lang', lang); } catch { /* ignore */ } window.cool?.preferences?.setLang?.(lang); applyLang(); });
  els.camPresets.addEventListener('click', (e) => { const b = e.target.closest('[data-cam]'); if (b) setCameraPreset(b.dataset.cam); });
  $('#viewStrip').addEventListener('click', (e) => { const b = e.target.closest('[data-view]'); if (b && !demo.active) setView(b.dataset.view); });
  els.sidePanel.addEventListener('click', (e) => { const b = e.target.closest('[data-step]'); if (b) stepSize(b.dataset.step, Number(b.dataset.d)); });
  els.plantBtn.addEventListener('click', plant);
  els.waterBtn.addEventListener('click', water);
  els.rotateBtn.addEventListener('click', rotateMagic);
  els.oddHelpBtn.addEventListener('click', showOddExample);
  els.nextBtn.addEventListener('click', nextOrder);
  els.restartBtn.addEventListener('click', restart);
  els.labCount.addEventListener('input', () => { lab.n = Number(els.labCount.value); lab.pick = 0; render(); });
  els.labGroups.addEventListener('change', () => render());
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && demo.active) stopDemo(); });
}

/* ================= Boot ================= */
document.documentElement.dataset.theme = theme;
initThree();
bindEvents();
resetOrder();
applyLang();
setCameraPreset('hero', true);
wakeScene();
window.__orchard = {
  getState: () => structuredClone({ orderIndex, order: order(), coins, stage, preview, planted, facts: [...facts], done: [...doneOrders], view, lab, demo: demo.active, demoStep: demo.step, rotated }),
  webgl: () => webglReady,
  cellScreen: (i) => { if (!webglReady) return null; const v = tiles[i].getWorldPosition(new THREE.Vector3()).project(camera); const r = renderer.domElement.getBoundingClientRect(); return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height }; },
};

window.cool?.preferences?.subscribe?.((prefs) => {
  if (!prefs) return;
  if (prefs.theme && prefs.theme !== theme && (prefs.theme === 'light' || prefs.theme === 'dark')) { theme = prefs.theme; applyTheme(); }
  if (prefs.lang && prefs.lang !== lang && (prefs.lang === 'zh' || prefs.lang === 'en')) { lang = prefs.lang; applyLang(); }
  wakeScene();
});
