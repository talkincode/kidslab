import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import {
  HAT_IDS, TOP_IDS, LEVELS, FREE_INDEX,
  createState, resetLevel, setLevel, nextLevel, equip, chooseStock, submitOrder, setFreeCount,
  unlockNext, totalLooks, wardrobe, isFree, levelOf, outfitKey, progressText, visualState,
} from './model.mjs';

/* ================= Preferences & Storage ================= */
const SAVE_KEY = 'kidslab.combo-closet';
const MUTE_KEY = 'kidslab.sound.muted';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function readJSON(key) {
  try { const v = JSON.parse(localStorage.getItem(key) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
}
let soundOn = true;
try { soundOn = localStorage.getItem(MUTE_KEY) !== 'true'; } catch { /* ignore */ }
let lang = window.cool?.preferences?.lang || (localStorage.getItem('kidslab.lang') === 'en' ? 'en' : 'zh');
if (lang !== 'en') lang = 'zh';
let theme = window.cool?.preferences?.theme || (localStorage.getItem('kidslab.theme') === 'dark' ? 'dark' : 'light');
if (theme !== 'dark') theme = 'light';

/* ================= I18N ================= */
const I18N = {
  zh: {
    docTitle: '搭配衣橱 · KidsLab',
    back: '返回平台', title: '搭配衣橱', demoStart: '完整演示', demoStop: '退出演示', controls: '造型台', panelTitle: '造型台',
    hudLevel: '造型单', hudFormula: '搭配公式', hudFound: '已收集',
    camHero: '全景', camStage: '试衣台', camWall: '照片墙', camTop: '俯瞰',
    mission: '今日造型单', hatRack: '帽子架', topRack: '上衣架', dragTip: '点一点，或把衣物拖到 3D 小驼身上',
    order: '📦 提交进货单', orderTip: '两张不一样的进货单都盖章，就完成大订单！',
    hint: '💡 给我一点提示', reset: '重新开始',
    soundOn: '关闭音效', soundOff: '开启音效', themeDark: '切换深色主题', themeLight: '切换浅色主题',
    showReady: '时装秀战报', stockHats: '进几顶不同的帽子？', stockTops: '进几件不同的上衣？', targetSign: '🎯 目标 12 套',
    freeHats: '衣橱里有几顶帽子？', freeTops: '衣橱里有几件上衣？', freeLevel: '自由衣橱', freeMission: '自选件数，探索搭配总数',
    levels: ['试衣间', '花园秀', '大订单'],
    missions: ['拍齐 2 × 2 = 4 套造型', '拍齐 3 × 2 = 6 套造型', '设计两张 12 套进货单'],
    hats: { straw: '草帽', beret: '贝雷帽', party: '派对帽', top: '小礼帽', cloud: '云朵帽' },
    tops: { star: '星星上衣', rainbow: '彩虹上衣', flower: '花朵上衣', dot: '波点上衣' },
    start: '先给小驼戴上一顶帽子吧！',
    needTop: '帽子真帅！再来一件上衣。',
    needHat: '上衣真好看！再来一顶帽子。',
    found: (count, total) => '咔嚓！新造型上墙，还差 ' + (total - count) + ' 套。',
    foundAll: () => '咔嚓！最后一套也上墙啦！',
    duplicate: (hat, top) => '「' + hat + ' + ' + top + '」已经上墙啦！换一样再拍。',
    freeStart: '自由衣橱：选好帽子和上衣的件数，再给小驼搭配，看看一共有多少套。',
    freeDone: (count, total) => '太棒了！' + total + ' 套全部找齐，一套不多、一套不少。',
    collectHint: (count) => count ? '已经拍到 ' + count + ' 套。固定一顶帽子，把剩下的上衣轮流试完。' : '先固定一顶帽子，把每件上衣都试一遍，再换下一顶帽子。',
    stockStart: '大订单要 12 套不重样！选好两个数，格子刚好摆满 12 格。',
    stockLow: (hats, tops, product, target) => hats + ' × ' + tops + ' = ' + product + ' 套，还差 ' + (target - product) + ' 套，把数字调大一点！',
    stockHigh: (hats, tops, product, target) => hats + ' × ' + tops + ' = ' + product + ' 套，多了 ' + (product - target) + ' 套，把数字调小一点！',
    stockFirst: (hats, tops) => hats + ' × ' + tops + ' = 12，第一张进货单盖章！再找一张数字不一样的。',
    stockDup: '这张进货单已经盖过章啦！换一组数字，乘出来还是 12。',
    stockDone: (hats, tops) => hats + ' × ' + tops + ' = 12，两张进货单都盖章啦！',
    stockHint: '哪两个 2 到 6 的数相乘等于 12？盖章一张后，交换两个数再试试！',
    idleHint: '固定一个选择，按顺序换另一个，就不会漏掉啦。',
    formula: (hats, tops, total) => hats + ' 顶帽子 × ' + tops + ' 件上衣 = ' + total + ' 套',
    stockFormula: (hats, tops, total) => hats + ' × ' + tops + ' = ' + total + ' 套',
    freeInsight: (h, t) => '每顶帽子都能配 ' + t + ' 件上衣，' + h + ' 顶帽子就是 ' + h + ' × ' + t + ' = ' + (h * t) + ' 套。',
    orderCard: (index) => '进货单 ' + index,
    completeTitles: ['四套造型全部上墙！', '六套造型全部上墙！', '两张进货单都盖章啦！'],
    completeTexts: [
      '2 顶帽子，每顶都能配 2 件上衣：2 × 2 = 4 套。照片墙的每一枝，就是一套不重样的搭配。',
      '3 顶帽子，每顶都能配 2 件上衣：3 × 2 = 6 套。顺着树枝一枝枝拍，不重复也不漏掉。',
      '3 × 4、4 × 3、2 × 6、6 × 2 都能配出 12 套。交换两个因数，乘积不变！',
    ],
    next: '下一张造型单', replay: '重新开秀', locked: '先完成前一张造型单',
    hatsCount: (count) => count + ' 顶帽子', topsCount: (count) => count + ' 件上衣',
    wallLabel: '搭配树照片墙', matrixLabel: '搭配矩阵', gridLabel: (hats, tops) => '进货格子：' + hats + ' 行 × ' + tops + ' 列',
    modelLabel: '小羊驼模特', photoOf: (hat, top) => hat + ' + ' + top,
    nogl: '这台设备暂时无法显示 3D 衣帽间，请换一个支持 WebGL 的浏览器。',
    camHint: '拖拽旋转 3D 衣帽间 · 滚轮缩放 · 点衣架上的帽子或上衣给小驼换装',
    signHats: '帽子', signTops: '上衣', signTarget: '目标 12 套',
    demoWhatTag: '这是什么', demoHowTag: '怎么玩', demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始搭配',
    demoSteps: [
      { title: '欢迎来到魔法衣帽间', what: '这是一座 3D 穿搭工坊：中间是会旋转的试衣台和小羊驼模特，左边是帽子架与上衣架，右边墙上是搭配树照片墙。', how: '拖动画面可以 360° 环视，滚轮或双指缩放；上方镜头按钮可切换全景、试衣台、照片墙和俯瞰。' },
      { title: '试衣间：2 × 2 = 4 套', what: '一套造型 = 一顶帽子 + 一件上衣。2 顶帽子、每顶都能配 2 件上衣，所以一共有 2 × 2 = 4 套。', how: '点帽子架上的帽子，再点上衣架上的上衣（也可以拖到小驼身上）。穿好后自动拍照，新造型会飞上照片墙。' },
      { title: '搭配树：不重复、不漏掉', what: '照片墙是一棵搭配树：每顶帽子是一根主枝，主枝再分出每件上衣。末端每一片叶子就是一套唯一的搭配。', how: '固定一顶帽子，把每件上衣依次试完，再换下一顶帽子。重复穿同一套时小驼会提醒你，已上墙的叶子会晃一晃。' },
      { title: '大订单：反过来找因数', what: '这次告诉你总数 12 套，要你设计进货单：帽子数 × 上衣数 = 12。地面上的格子矩阵就是这些搭配。', how: '选帽子数和上衣数，看格子是否刚好 12 格，再点「提交进货单」。3 × 4 和 4 × 3 都是 12，交换两个因数乘积不变。' },
      { title: '自由衣橱：自己探索', what: '自由衣橱里可以自己决定放 1–5 顶帽子、1–4 件上衣，搭配树和矩阵会实时跟着变化。', how: '调整件数，观察总数怎样变成「帽子数 × 上衣数」，再亲手把每一套都搭配出来验证。玩完点「开始搭配」回到你的进度。' },
    ],
  },
  en: {
    docTitle: 'Combo Closet · KidsLab',
    back: 'Back', title: 'Combo Closet', demoStart: 'Guided Demo', demoStop: 'Exit Demo', controls: 'Style Desk', panelTitle: 'Style Desk',
    hudLevel: 'Style card', hudFormula: 'Combo formula', hudFound: 'Collected',
    camHero: 'Overview', camStage: 'Fitting stage', camWall: 'Photo wall', camTop: 'Top view',
    mission: 'Today’s style card', hatRack: 'Hat rack', topRack: 'Top rack', dragTip: 'Tap, or drag onto the 3D alpaca',
    order: '📦 Send the stock order', orderTip: 'Stamp two different stock orders to finish the big job!',
    hint: '💡 Give me a hint', reset: 'Restart',
    soundOn: 'Mute sound', soundOff: 'Turn sound on', themeDark: 'Switch to dark theme', themeLight: 'Switch to light theme',
    showReady: 'Runway report', stockHats: 'How many different hats?', stockTops: 'How many different tops?', targetSign: '🎯 Goal: 12 looks',
    freeHats: 'How many hats in the closet?', freeTops: 'How many tops in the closet?', freeLevel: 'Free Closet', freeMission: 'Pick the counts and explore the total',
    levels: ['Fitting Room', 'Garden Show', 'Big Order'],
    missions: ['Snap all 2 × 2 = 4 outfits', 'Snap all 3 × 2 = 6 outfits', 'Design two orders for 12 looks'],
    hats: { straw: 'Straw hat', beret: 'Beret', party: 'Party hat', top: 'Top hat', cloud: 'Cloud hat' },
    tops: { star: 'Star top', rainbow: 'Rainbow top', flower: 'Flower top', dot: 'Polka-dot top' },
    start: 'Put a hat on the alpaca first!',
    needTop: 'Nice hat! Now add a top.',
    needHat: 'Nice top! Now add a hat.',
    found: (count, total) => 'Snap! A new look is on the wall. ' + (total - count) + ' to go.',
    foundAll: () => 'Snap! The last look is on the wall!',
    duplicate: (hat, top) => '“' + hat + ' + ' + top + '” is already on the wall! Change one thing.',
    freeStart: 'Free Closet: choose how many hats and tops, then dress the alpaca and see how many looks there are.',
    freeDone: (count, total) => 'Wonderful! All ' + total + ' looks found — no more, no less.',
    collectHint: (count) => count ? 'You have ' + count + '. Keep one hat on and try every remaining top.' : 'Keep one hat on, try every top, then switch hats.',
    stockStart: 'The big order needs 12 different looks. Pick two numbers that fill exactly 12 boxes.',
    stockLow: (hats, tops, product, target) => hats + ' × ' + tops + ' = ' + product + '. ' + (target - product) + ' short — make a number bigger!',
    stockHigh: (hats, tops, product, target) => hats + ' × ' + tops + ' = ' + product + '. ' + (product - target) + ' too many — make a number smaller!',
    stockFirst: (hats, tops) => hats + ' × ' + tops + ' = 12. First order stamped! Find one with different numbers.',
    stockDup: 'That order is already stamped! Pick different numbers that still make 12.',
    stockDone: (hats, tops) => hats + ' × ' + tops + ' = 12. Both orders are stamped!',
    stockHint: 'Which two numbers from 2 to 6 multiply to 12? After one order, swap the numbers and try again!',
    idleHint: 'Fix one choice and change the other in order — no look gets missed.',
    formula: (hats, tops, total) => hats + ' hats × ' + tops + ' tops = ' + total + ' looks',
    stockFormula: (hats, tops, total) => hats + ' × ' + tops + ' = ' + total + ' looks',
    freeInsight: (h, t) => 'Each hat pairs with ' + t + ' tops, so ' + h + ' hats make ' + h + ' × ' + t + ' = ' + (h * t) + ' looks.',
    orderCard: (index) => 'Order ' + index,
    completeTitles: ['All four looks are on the wall!', 'All six looks are on the wall!', 'Both orders are stamped!'],
    completeTexts: [
      'Each of 2 hats pairs with 2 tops: 2 × 2 = 4 outfits. Every branch photo on the wall is one unique look.',
      'Each of 3 hats pairs with 2 tops: 3 × 2 = 6 outfits. Following the branches prevents repeats and gaps.',
      '3 × 4, 4 × 3, 2 × 6 and 6 × 2 all make 12 looks. Swapping the two factors never changes the product!',
    ],
    next: 'Next style card', replay: 'Run the show again', locked: 'Finish the previous style card first',
    hatsCount: (count) => count + ' hats', topsCount: (count) => count + ' tops',
    wallLabel: 'Outfit-tree photo wall', matrixLabel: 'Outfit matrix', gridLabel: (hats, tops) => 'Stock grid: ' + hats + ' rows × ' + tops + ' columns',
    modelLabel: 'Alpaca model', photoOf: (hat, top) => hat + ' + ' + top,
    nogl: 'This device cannot show the 3D closet right now. Please try a browser with WebGL support.',
    camHint: 'Drag to orbit the 3D closet · scroll to zoom · tap a hat or top on the racks to dress the alpaca',
    signHats: 'Hats', signTops: 'Tops', signTarget: 'Goal: 12 looks',
    demoWhatTag: 'What it is', demoHowTag: 'How to play', demoPrev: 'Previous', demoNext: 'Next', demoFinish: 'Start styling',
    demoSteps: [
      { title: 'Welcome to the magic closet', what: 'A 3D styling studio: a spinning fitting stage with the alpaca model in the middle, hat and top racks on the left, and the outfit-tree photo wall on the right.', how: 'Drag to orbit 360°, scroll or pinch to zoom; the camera buttons switch between overview, fitting stage, photo wall and top view.' },
      { title: 'Fitting Room: 2 × 2 = 4 looks', what: 'One look = one hat + one top. With 2 hats and 2 tops for each hat, there are 2 × 2 = 4 looks in all.', how: 'Tap a hat on the hat rack, then a top on the top rack (or drag them onto the alpaca). Once dressed, the photo is taken automatically and flies onto the wall.' },
      { title: 'The outfit tree: no repeats, no gaps', what: 'The photo wall is an outfit tree: each hat is a main branch that splits into one leaf per top. Every leaf is one unique outfit.', how: 'Keep one hat on and try every top in turn, then switch hats. Dressing the same outfit again makes the alpaca warn you and the leaf wiggles.' },
      { title: 'Big Order: find the factors', what: 'Now the total is given: 12 looks. Design stock orders where hats × tops = 12. The floor grid shows those outfits as a matrix.', how: 'Choose hat and top counts, check whether the grid fills exactly 12 boxes, then tap “Send the stock order”. 3 × 4 and 4 × 3 both make 12 — swapping factors keeps the product.' },
      { title: 'Free Closet: explore yourself', what: 'In the Free Closet you choose 1–5 hats and 1–4 tops; the outfit tree and matrix update live.', how: 'Change the counts and watch the total become “hats × tops”, then dress every look yourself to check. Tap “Start styling” to return to your own progress.' },
    ],
  },
};
const T = () => I18N[lang] || I18N.zh;

const $ = (s) => document.querySelector(s);
const els = {
  scene: $('#scene'), nogl: $('#nogl'), flash: $('#cameraFlash'),
  demoBtn: $('#demoBtn'), panelToggleBtn: $('#panelToggleBtn'), panelCloseBtn: $('#panelCloseBtn'), sidePanel: $('#sidePanel'),
  soundBtn: $('#soundBtn'), themeBtn: $('#themeBtn'), langBtn: $('#langBtn'),
  hudLevel: $('#hudLevel'), formula: $('#formula'), stamp: $('#orderStamp'), camPresets: $('#camPresets'),
  levels: $('#levelStrip'), mission: $('#missionTitle'), reset: $('#resetBtn'), feedback: $('#feedback'),
  collect: $('#collectGame'), stock: $('#stockGame'), free: $('#freeGame'),
  hats: $('#hatChoices'), tops: $('#topChoices'),
  hatStock: $('#hatStock'), topStock: $('#topStock'), orderCount: $('#orderCount'), order: $('#orderBtn'),
  freeHatRow: $('#freeHatRow'), freeTopRow: $('#freeTopRow'), freeInsight: $('#freeInsight'),
  wallTitle: $('#wallTitle'), tree: $('#comboTree'), hint: $('#hintBtn'),
  modal: $('#modal'), modalTitle: $('#modalTitle'), modalText: $('#modalText'), celebration: $('#celebration'), next: $('#nextBtn'),
  demoCard: $('#demoCard'), demoBadge: $('#demoBadge'), demoProgress: $('#demoProgress'), demoTitle: $('#demoTitle'), demoWhat: $('#demoWhat'),
  demoHow: $('#demoHow'), demoPrevBtn: $('#demoPrevBtn'), demoNextBtn: $('#demoNextBtn'), demoCloseBtn: $('#demoCloseBtn'), camHint: $('#camHint'),
};

/* ================= State ================= */
let state = createState(readJSON(SAVE_KEY));
let modalOpen = false;
let modalTimer = 0;
let idleTimer = 0;
const demo = { active: false, step: 0, autoAdvance: true, timerId: null, saved: null };

function persist() {
  if (demo.active) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ level: isFree(state) ? 0 : state.levelIndex, unlocked: state.unlocked })); } catch { /* ignore */ }
}

/* ================= Audio ================= */
let audioContext = null;
function tone(kind) {
  if (!soundOn) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioContext ||= new AC();
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  } catch { return; }
  const ac = audioContext;
  const patterns = {
    pop: [[392, 0, 0.07, 0.05, 'sine'], [523, 0.05, 0.09, 0.05, 'sine']],
    shutter: [[1500, 0, 0.035, 0.05, 'square'], [98, 0.03, 0.09, 0.08, 'sine']],
    chime: [[523, 0.06, 0.09, 0.06, 'sine'], [659, 0.15, 0.14, 0.07, 'sine']],
    wah: [[233, 0, 0.13, 0.055, 'square'], [175, 0.12, 0.18, 0.05, 'square']],
    tick: [[880, 0, 0.03, 0.04, 'sine']],
    stamp: [[262, 0, 0.08, 0.07, 'sine'], [392, 0.07, 0.11, 0.07, 'sine']],
    fanfare: [[392, 0, 0.11, 0.06, 'sine'], [523, 0.1, 0.11, 0.07, 'sine'], [659, 0.2, 0.12, 0.07, 'sine'], [784, 0.3, 0.22, 0.08, 'sine']],
  };
  const now = ac.currentTime;
  for (const [f, off, dur, vol, type] of patterns[kind] || patterns.pop) {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, now + off);
    g.gain.setValueAtTime(0.0001, now + off);
    g.gain.exponentialRampToValueAtTime(vol, now + off + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + off + dur);
    o.connect(g).connect(ac.destination);
    o.start(now + off);
    o.stop(now + off + dur + 0.02);
  }
}

/* ================= Three.js core ================= */
let renderer = null, scene = null, camera = null, controls = null;
let webglReady = false, isSoftwareGL = false, rafId = null, lastFrameTime = 0;
let hemi = null, keyLight = null, rimLight = null, spotLight = null, spotCone = null;
const groups = { env: new THREE.Group(), racks: new THREE.Group(), stage: new THREE.Group(), wall: new THREE.Group(), floorGrid: new THREE.Group(), fx: new THREE.Group() };
const anims = [];
let sceneClock = 0;
let pickables = [];

function detectSoftwareRenderer(gl) {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const raw = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : String(gl.getParameter(gl.RENDERER) || '');
    return /swiftshader|llvmpipe|software|mesa offscreen/i.test(raw);
  } catch { return false; }
}

function disposeGroup(g) {
  const kids = [...g.children];
  for (const c of kids) {
    g.remove(c);
    c.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
      }
    });
  }
}

function makeCanvasTexture(draw, w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function std(color, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: o.roughness ?? 0.6, metalness: o.metalness ?? 0.04, ...o });
}

function labelSprite(text, opt = {}) {
  const dark = theme === 'dark';
  const bg = opt.bg || (dark ? 'rgba(40,26,46,0.92)' : 'rgba(255,250,244,0.94)');
  const fg = opt.fg || (dark ? '#f7a8bf' : '#a3325a');
  const border = opt.border || (dark ? '#f07a9c' : '#c2436b');
  const W = opt.w || 440;
  const tex = makeCanvasTexture((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = bg; ctx.strokeStyle = border; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(8, 8, w - 16, h - 16, 26); ctx.fill(); ctx.stroke();
    ctx.fillStyle = fg;
    let fs = 54;
    ctx.font = '700 ' + fs + 'px -apple-system, "PingFang SC", sans-serif';
    while (ctx.measureText(text).width > w - 50 && fs > 20) { fs -= 2; ctx.font = '700 ' + fs + 'px -apple-system, "PingFang SC", sans-serif'; }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 2);
  }, W, 120);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  const k = opt.scale || 1;
  s.scale.set(2.3 * (W / 440) * k, 0.63 * k, 1);
  s.renderOrder = 30;
  return s;
}

function initThree() {
  try {
    renderer = new THREE.WebGLRenderer({ canvas: els.scene, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch {
    els.nogl.hidden = false;
    return;
  }
  isSoftwareGL = detectSoftwareRenderer(renderer.getContext());
  renderer.setPixelRatio(isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  scene = new THREE.Scene();
  if (!isSoftwareGL) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch { /* ignore */ }
  }
  const narrow = window.innerWidth < 960;
  camera = new THREE.PerspectiveCamera(narrow ? 56 : 42, window.innerWidth / window.innerHeight, 0.1, 300);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 4;
  controls.maxDistance = 34;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.addEventListener('change', wakeScene);
  controls.addEventListener('start', () => { camAnim.active = false; });

  hemi = new THREE.HemisphereLight(0xfff4ea, 0x8a6a5a, 1.1);
  scene.add(hemi);
  keyLight = new THREE.DirectionalLight(0xfff1dc, 1.8);
  keyLight.position.set(6, 12, 9);
  scene.add(keyLight);
  rimLight = new THREE.DirectionalLight(0xffd0e0, 0.5);
  rimLight.position.set(-9, 7, -6);
  scene.add(rimLight);
  spotLight = new THREE.SpotLight(0xfff3d0, 40, 18, 0.42, 0.5, 1.2);
  spotLight.position.set(STAGE.x, 8.5, STAGE.z + 1.2);
  spotLight.target.position.set(STAGE.x, 1, STAGE.z);
  scene.add(spotLight, spotLight.target);
  Object.values(groups).forEach((g) => scene.add(g));
  webglReady = true;

  applyTheme3D();
  bindPointer();
  window.addEventListener('resize', handleResize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) { cancelAnimationFrame(rafId); rafId = null; }
    else if (!document.hidden) wakeScene();
  });
}

const STAGE = { x: -0.6, z: 0.6 };

function applyTheme3D() {
  if (!webglReady) return;
  const dark = theme === 'dark';
  scene.background = new THREE.Color(dark ? 0x1a1220 : 0xf3dfd0);
  scene.fog = new THREE.Fog(dark ? 0x1a1220 : 0xf3dfd0, 30, 70);
  hemi.intensity = dark ? 0.6 : 1.1;
  keyLight.intensity = dark ? 0.9 : 1.8;
  spotLight.intensity = dark ? 70 : 40;
  buildEnvironment();
}

/* ---------- environment: warm dressing room ---------- */
const PALETTE = {
  light: { wall: 0xf7e3d6, wallTrim: 0xd9a98e, floor: 0xc98f63, floorAlt: 0xb97e55, wood: 0x8a5535, woodDark: 0x5e3822, curtain: 0xd4547a, rug: 0xf2c9d6 },
  dark: { wall: 0x3a2a40, wallTrim: 0x5a3f5c, floor: 0x5a3a2c, floorAlt: 0x4c3024, wood: 0x6a4028, woodDark: 0x3e2618, curtain: 0x8e3a5a, rug: 0x6e3a52 },
};
let bulbMeshes = [];

function buildEnvironment() {
  if (!webglReady) return;
  disposeGroup(groups.env);
  bulbMeshes = [];
  const p = PALETTE[theme === 'dark' ? 'dark' : 'light'];
  const g = groups.env;
  // floor: wooden planks
  const floorTex = makeCanvasTexture((ctx, w, h) => {
    const a = '#' + p.floor.toString(16).padStart(6, '0');
    const b = '#' + p.floorAlt.toString(16).padStart(6, '0');
    ctx.fillStyle = a; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      ctx.fillStyle = (y / 32) % 2 ? b : a; ctx.fillRect(0, y, w, 32);
      ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      for (let x = ((y / 32) % 2) * 64; x < w; x += 128) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 32); ctx.stroke(); }
    }
  }, 512, 512);
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(5, 5);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.55 }));
  floor.rotation.x = -Math.PI / 2;
  g.add(floor);
  // walls
  const wallMat = std(p.wall, { roughness: 0.9 });
  const back = new THREE.Mesh(new THREE.BoxGeometry(30, 12, 0.4), wallMat);
  back.position.set(0, 6, -7.2);
  g.add(back);
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.4, 12, 24), wallMat);
  left.position.set(-11, 6, 3);
  g.add(left);
  const trim = std(p.wallTrim, { roughness: 0.5 });
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(30, 0.5, 0.2), trim);
  base1.position.set(0, 0.25, -6.95);
  g.add(base1);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(30, 0.12, 0.12), trim);
  rail.position.set(0, 3.4, -6.95);
  g.add(rail);
  // striped wallpaper band
  for (let x = -14; x < 15; x += 1.6) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.5, 8, 0.04), std(theme === 'dark' ? 0x45304a : 0xfbeee4, { roughness: 0.95 }));
    stripe.position.set(x + 0.4, 7.6, -6.97);
    g.add(stripe);
  }

  // wooden wardrobe on the back-left
  const wood = std(p.wood, { roughness: 0.45 });
  const woodDark = std(p.woodDark, { roughness: 0.5 });
  const wardrobeG = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(5.2, 5.6, 1.6, 3, 0.08), wood);
  body.position.y = 2.8;
  wardrobeG.add(body);
  const inside = new THREE.Mesh(new THREE.BoxGeometry(4.7, 5.0, 0.2), std(theme === 'dark' ? 0x2a1c30 : 0xf6e0c8, { roughness: 0.9 }));
  inside.position.set(0, 2.8, 0.72);
  wardrobeG.add(inside);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.5, 12), std(0xd8b25a, { metalness: 0.8, roughness: 0.25 }));
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, 4.7, 0.95);
  wardrobeG.add(rod);
  const hanging = [0xe86a8a, 0x5fb8d8, 0xf2c14e, 0x7cc79a, 0xb08ad8];
  hanging.forEach((c, i) => {
    const hg = new THREE.Group();
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 6, 14, Math.PI * 1.4), std(0xd8b25a, { metalness: 0.8 }));
    hook.position.y = 0.02;
    hg.add(hook);
    const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.8, 6), woodDark);
    hanger.rotation.z = Math.PI / 2;
    hanger.position.y = -0.18;
    hg.add(hanger);
    const cloth = new THREE.Mesh(new RoundedBoxGeometry(0.72, 1.7, 0.18, 2, 0.06), std(c, { roughness: 0.8 }));
    cloth.position.y = -1.1;
    hg.add(cloth);
    hg.position.set(-1.8 + i * 0.9, 4.62, 0.98);
    wardrobeG.add(hg);
  });
  // open doors
  [-1, 1].forEach((s) => {
    const door = new THREE.Group();
    const panel = new THREE.Mesh(new RoundedBoxGeometry(1.25, 5.4, 0.12, 2, 0.04), wood);
    door.add(panel);
    const inset = new THREE.Mesh(new THREE.BoxGeometry(0.9, 4.6, 0.04), woodDark);
    inset.position.z = 0.06;
    door.add(inset);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), std(0xd8b25a, { metalness: 0.85, roughness: 0.2 }));
    knob.position.set(-s * 0.48, 0, 0.1);
    door.add(knob);
    door.position.set(s * 3.15, 2.75, 0.95);
    door.rotation.y = s * 0.9;
    wardrobeG.add(door);
  });
  const crown = new THREE.Mesh(new RoundedBoxGeometry(5.6, 0.3, 1.9, 2, 0.06), woodDark);
  crown.position.y = 5.72;
  wardrobeG.add(crown);
  wardrobeG.position.set(-4.6, 0, -6.1);
  g.add(wardrobeG);

  // vanity mirror on the back wall, behind the stage
  const mirrorFrame = new THREE.Mesh(new RoundedBoxGeometry(2.6, 4.2, 0.18, 3, 0.08), std(0xd8b25a, { metalness: 0.7, roughness: 0.3 }));
  mirrorFrame.position.set(STAGE.x, 3.4, -6.85);
  g.add(mirrorFrame);
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3.8), new THREE.MeshStandardMaterial({ color: theme === 'dark' ? 0x6f7f99 : 0xd6ecf5, metalness: 0.9, roughness: 0.08 }));
  mirror.position.set(STAGE.x, 3.4, -6.74);
  g.add(mirror);
  // bulbs around mirror
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff2c0, emissive: 0xffd878, emissiveIntensity: theme === 'dark' ? 2.2 : 1.1 });
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), bulbMat);
    bulb.position.set(STAGE.x + Math.cos(a) * 1.45, 3.4 + Math.sin(a) * 2.25, -6.7);
    g.add(bulb);
    bulbMeshes.push(bulb);
  }

  // curtains flanking the mirror
  const curtainMat = std(p.curtain, { roughness: 0.85 });
  [-1, 1].forEach((s) => {
    for (let k = 0; k < 4; k += 1) {
      const fold = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 5.4, 12), curtainMat);
      fold.position.set(STAGE.x + s * (1.8 + k * 0.36), 4.6, -6.6);
      g.add(fold);
    }
  });
  const curtainRod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 6.4, 12), std(0xd8b25a, { metalness: 0.8, roughness: 0.25 }));
  curtainRod.rotation.z = Math.PI / 2;
  curtainRod.position.set(STAGE.x, 7.35, -6.55);
  g.add(curtainRod);

  // rug under the stage
  const rug = new THREE.Mesh(new THREE.CircleGeometry(3.2, 48), std(p.rug, { roughness: 0.95 }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(STAGE.x, 0.01, STAGE.z + 0.3);
  g.add(rug);
  const rugRing = new THREE.Mesh(new THREE.RingGeometry(2.7, 2.85, 48), std(0xd8b25a, { roughness: 0.4, metalness: 0.4 }));
  rugRing.rotation.x = -Math.PI / 2;
  rugRing.position.set(STAGE.x, 0.015, STAGE.z + 0.3);
  g.add(rugRing);

  // ceiling spotlight rig
  const rig = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.6, 16), std(0x2b2b33, { metalness: 0.6, roughness: 0.4 }));
  rig.position.set(STAGE.x, 8.6, STAGE.z + 1.2);
  g.add(rig);
  spotCone = new THREE.Mesh(
    new THREE.ConeGeometry(2.4, 7.6, 32, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: theme === 'dark' ? 0.12 : 0.07, side: THREE.DoubleSide, depthWrite: false }),
  );
  spotCone.position.set(STAGE.x, 4.8, STAGE.z + 0.6);
  spotCone.rotation.x = -0.08;
  g.add(spotCone);

  // pouf and shoe boxes for charm
  const pouf = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.62, 0.6, 24), std(0x6fb7a8, { roughness: 0.8 }));
  pouf.position.set(-7.6, 0.3, 1.8);
  g.add(pouf);
  [[6.8, -4.8, 0xf2c14e], [7.6, -4.2, 0xe86a8a], [7.1, -4.5, 0x5fb8d8]].forEach(([x, z, c], i) => {
    const box = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.45, 0.7, 2, 0.04), std(c, { roughness: 0.7 }));
    box.position.set(x, 0.23 + (i === 2 ? 0.45 : 0), z);
    g.add(box);
  });
}

/* ---------- garment builders ---------- */
const HAT_COLORS = { straw: 0xf2cf62, beret: 0x6fb3e0, party: 0xd0446c, top: 0x2e2a33, cloud: 0xf4f6fb };
const TOP_COLORS = { star: 0x5b8def, rainbow: 0xf28cb0, flower: 0xf6b84a, dot: 0x7cc79a };

function makeHat(id, scale = 1) {
  const g = new THREE.Group();
  const c = HAT_COLORS[id] ?? 0xffffff;
  if (id === 'straw') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.8, 0.05, 32), std(c, { roughness: 0.85 }));
    g.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.42, 24), std(c, { roughness: 0.85 }));
    crown.position.y = 0.23;
    g.add(crown);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.445, 0.455, 0.12, 24), std(0xc2436b, { roughness: 0.6 }));
    band.position.y = 0.09;
    g.add(band);
    const flower = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), std(0xf3a4b6));
    flower.position.set(0.4, 0.12, 0.16);
    g.add(flower);
  } else if (id === 'beret') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.52, 24, 16), std(c, { roughness: 0.9 }));
    cap.scale.set(1.15, 0.42, 1.05);
    cap.position.set(0.06, 0.12, 0);
    cap.rotation.z = -0.12;
    g.add(cap);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 8), std(c));
    stem.position.set(0.06, 0.36, 0);
    g.add(stem);
  } else if (id === 'party') {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.95, 24), std(c, { roughness: 0.5 }));
    cone.position.y = 0.48;
    g.add(cone);
    [0.25, 0.55].forEach((y, i) => {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.36 * (1 - y / 0.95) + 0.012, 0.36 * (1 - (y - 0.1) / 0.95) + 0.012, 0.1, 24), std(i ? 0x79d8bd : 0xffd966));
      ring.position.y = y;
      g.add(ring);
    });
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), std(0xfff4d6, { roughness: 1 }));
    pom.position.y = 1.0;
    g.add(pom);
  } else if (id === 'top') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 32), std(c, { roughness: 0.4 }));
    g.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.42, 0.85, 28), std(c, { roughness: 0.35 }));
    crown.position.y = 0.45;
    g.add(crown);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.425, 0.43, 0.14, 28), std(0xd8b25a, { metalness: 0.5, roughness: 0.3 }));
    band.position.y = 0.1;
    g.add(band);
  } else {
    [[0, 0.18, 0, 0.36], [-0.32, 0.1, 0.05, 0.26], [0.32, 0.1, 0.02, 0.27], [0.05, 0.12, 0.28, 0.24], [-0.1, 0.1, -0.26, 0.25]].forEach(([x, y, z, r]) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), std(c, { roughness: 1 }));
      puff.position.set(x, y, z);
      g.add(puff);
    });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.08, 28), std(0xbcd4ee, { roughness: 0.8 }));
    brim.position.y = -0.02;
    g.add(brim);
  }
  g.scale.setScalar(scale);
  return g;
}

function shirtTexture(id) {
  return makeCanvasTexture((ctx, w, h) => {
    const base = '#' + (TOP_COLORS[id] ?? 0xffffff).toString(16).padStart(6, '0');
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    if (id === 'rainbow') {
      const cols = ['#e8505b', '#f2a541', '#f7e26b', '#6fcf97', '#5b8def'];
      cols.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, (h / cols.length) * i, w, h / cols.length); });
    } else if (id === 'star') {
      ctx.fillStyle = '#ffe27a';
      for (let y = 30; y < h; y += 70) for (let x = ((y / 70) % 2) * 35 + 20; x < w; x += 70) drawStar(ctx, x, y, 18);
    } else if (id === 'flower') {
      for (let y = 30; y < h; y += 72) for (let x = ((y / 72) % 2) * 36 + 24; x < w; x += 72) {
        ctx.fillStyle = '#fff4f8';
        for (let k = 0; k < 5; k += 1) { const a = (k / 5) * Math.PI * 2; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 11, y + Math.sin(a) * 11, 8, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = '#d0446c'; ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
      }
    } else if (id === 'dot') {
      for (let y = 24; y < h; y += 52) for (let x = ((y / 52) % 2) * 26 + 16; x < w; x += 52) {
        ctx.fillStyle = ((x + y) / 26) % 3 ? '#fff8ec' : '#c2436b';
        ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill();
      }
    }
  }, 256, 256);
}
function drawStar(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const rr = i % 2 ? r * 0.45 : r;
    const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fill();
}
const shirtTexCache = new Map();
function shirtMaterial(id) {
  if (!shirtTexCache.has(id)) shirtTexCache.set(id, shirtTexture(id));
  return new THREE.MeshStandardMaterial({ map: shirtTexCache.get(id), roughness: 0.75 });
}

function makeShirt(id, scale = 1) {
  const g = new THREE.Group();
  const mat = shirtMaterial(id);
  const torso = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.95, 0.62, 3, 0.14), mat);
  g.add(torso);
  [-1, 1].forEach((s) => {
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.3, 4, 12), mat);
    sleeve.position.set(s * 0.6, 0.2, 0);
    sleeve.rotation.z = s * 0.9;
    g.add(sleeve);
  });
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 8, 20), std(0xfff8ec, { roughness: 0.8 }));
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.46;
  g.add(collar);
  g.scale.setScalar(scale);
  return g;
}

/* ---------- alpaca model ---------- */
let alpaca = null; // { root, head, hatSlot, shirtSlot, body, spin }
function makeAlpaca() {
  const root = new THREE.Group();
  const fur = std(0xf7ecd9, { roughness: 0.95 });
  const furDark = std(0xefe0c8, { roughness: 0.95 });
  const body = new THREE.Group();
  root.add(body);
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.78, 28, 20), fur);
  torso.scale.set(1.05, 0.9, 0.85);
  torso.position.y = 1.25;
  body.add(torso);
  // fluffy tufts
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), i % 2 ? fur : furDark);
    tuft.position.set(Math.cos(a) * 0.72, 1.2 + Math.sin(i * 1.7) * 0.25, Math.sin(a) * 0.58);
    body.add(tuft);
  }
  [[-0.42, 0.42], [0.42, 0.42], [-0.3, -0.3], [0.3, -0.3]].forEach(([x, z]) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.55, 4, 12), furDark);
    leg.position.set(x, 0.42, z * 0.9);
    body.add(leg);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.12, 12), std(0x6b4a3a, { roughness: 0.6 }));
    hoof.position.set(x, 0.06, z * 0.9);
    body.add(hoof);
  });
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), fur);
  tail.position.set(0, 1.45, -0.72);
  body.add(tail);
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.9, 6, 16), fur);
  neck.position.set(0, 2.35, 0.12);
  neck.rotation.x = -0.12;
  body.add(neck);
  for (let i = 0; i < 6; i += 1) {
    const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), furDark);
    const a = (i / 6) * Math.PI * 2;
    tuft.position.set(Math.cos(a) * 0.28, 2.05 + (i % 3) * 0.25, 0.1 + Math.sin(a) * 0.26);
    body.add(tuft);
  }
  const head = new THREE.Group();
  head.position.set(0, 3.05, 0.22);
  body.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 18), fur);
  skull.scale.set(1, 0.95, 0.95);
  head.add(skull);
  const fluff = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), furDark);
  fluff.position.set(0, 0.36, -0.05);
  fluff.scale.set(1.3, 0.7, 1);
  head.add(fluff);
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), std(0xfff8ec, { roughness: 0.9 }));
  muzzle.scale.set(1, 0.75, 0.9);
  muzzle.position.set(0, -0.14, 0.36);
  head.add(muzzle);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), std(0xc2436b));
  nose.scale.set(1.4, 0.8, 0.8);
  nose.position.set(0, -0.08, 0.57);
  head.add(nose);
  [-1, 1].forEach((s) => {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.36, 4, 10), fur);
    ear.position.set(s * 0.24, 0.58, -0.05);
    ear.rotation.z = -s * 0.25;
    head.add(ear);
    const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.24, 4, 8), std(0xf3a4b6));
    inner.position.set(s * 0.24, 0.58, 0.02);
    inner.rotation.z = -s * 0.25;
    head.add(inner);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), std(0x2b2028, { roughness: 0.2 }));
    eye.position.set(s * 0.19, 0.06, 0.4);
    head.add(eye);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    shine.position.set(s * 0.21, 0.085, 0.455);
    head.add(shine);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), std(0xf3a4b6, { roughness: 1 }));
    cheek.scale.set(1, 0.6, 0.4);
    cheek.position.set(s * 0.32, -0.1, 0.3);
    head.add(cheek);
  });
  const hatSlot = new THREE.Group();
  hatSlot.position.set(0, 0.5, -0.02);
  head.add(hatSlot);
  const shirtSlot = new THREE.Group();
  shirtSlot.position.set(0, 1.3, 0.05);
  body.add(shirtSlot);
  return { root, body, head, hatSlot, shirtSlot, mood: 0, moodT: 0 };
}

function buildStage() {
  disposeGroup(groups.stage);
  const g = groups.stage;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.05, 0.28, 48), std(PALETTE[theme === 'dark' ? 'dark' : 'light'].woodDark, { roughness: 0.4 }));
  base.position.set(STAGE.x, 0.14, STAGE.z);
  g.add(base);
  const turntable = new THREE.Group();
  turntable.position.set(STAGE.x, 0.28, STAGE.z);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.1, 48), std(0xf4e2cf, { roughness: 0.35 }));
  top.position.y = 0.05;
  turntable.add(top);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.04, 8, 64), std(0xd8b25a, { metalness: 0.8, roughness: 0.25 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.11;
  turntable.add(ring);
  // runway lights on the rim
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshStandardMaterial({ color: 0xfff2c0, emissive: 0xffc857, emissiveIntensity: 1.2 }));
    l.position.set(Math.cos(a) * 1.86, 0.02, Math.sin(a) * 1.86);
    turntable.add(l);
  }
  alpaca = makeAlpaca();
  alpaca.root.position.y = 0.1;
  turntable.add(alpaca.root);
  g.add(turntable);
  stageTurn = turntable;
}
let stageTurn = null;

/* ---------- racks ---------- */
let rackItems = [];
function hangerStand(x, z, color) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.12, 24), std(color, { roughness: 0.5 }));
  base.position.y = 0.06;
  g.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 12), std(0xd8b25a, { metalness: 0.75, roughness: 0.3 }));
  pole.position.y = 1.4;
  g.add(pole);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.6, 12), std(0xd8b25a, { metalness: 0.75, roughness: 0.3 }));
  bar.rotation.z = Math.PI / 2;
  bar.position.y = 2.65;
  g.add(bar);
  [-1, 1].forEach((s) => {
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), std(0xd8b25a, { metalness: 0.8, roughness: 0.25 }));
    knob.position.set(s * 1.82, 2.65, 0);
    g.add(knob);
  });
  g.position.set(x, 0, z);
  return g;
}

function buildRacks(v) {
  disposeGroup(groups.racks);
  rackItems = [];
  if (v.mode === 'stock') return;
  const g = groups.racks;
  const hats = v.hats, tops = v.tops;
  // hat rack (left, back)
  const hatStand = hangerStand(-5.6, -2.6, 0x8a5535);
  g.add(hatStand);
  hats.forEach((id, i) => {
    const item = new THREE.Group();
    const shelf = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 20), std(0xf4e2cf, { roughness: 0.5 }));
    item.add(shelf);
    const hat = makeHat(id, 0.62);
    hat.position.y = 0.05;
    item.add(hat);
    const n = hats.length;
    item.position.set(-5.6 - ((n - 1) * 1.05) / 2 + i * 1.05, 2.78, -2.6);
    // place on a small shelf bar
    item.userData = { type: 'hat', id };
    item.traverse((o) => { o.userData = { type: 'hat', id }; });
    g.add(item);
    rackItems.push(item);
  });
  const shelfBar = new THREE.Mesh(new THREE.BoxGeometry(Math.max(2.2, hats.length * 1.05 + 0.4), 0.08, 1.0), std(0x8a5535, { roughness: 0.5 }));
  shelfBar.position.set(-5.6, 2.68, -2.6);
  g.add(shelfBar);
  const d = T();
  const hatLabel = labelSprite(d.hatRack, { scale: 0.8 });
  hatLabel.position.set(-5.6, 3.9, -2.6);
  g.add(hatLabel);

  // top rack (left, front)
  const topStand = hangerStand(-6.0, 1.6, 0x8a5535);
  g.add(topStand);
  tops.forEach((id, i) => {
    const item = new THREE.Group();
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 6, 12, Math.PI * 1.4), std(0xd8b25a, { metalness: 0.8 }));
    hook.position.y = 0.62;
    item.add(hook);
    const shirt = makeShirt(id, 0.78);
    item.add(shirt);
    const n = tops.length;
    item.position.set(-6.0 - ((n - 1) * 1.15) / 2 + i * 1.15, 1.85, 1.6);
    item.traverse((o) => { o.userData = { type: 'top', id }; });
    g.add(item);
    rackItems.push(item);
  });
  const topLabel = labelSprite(d.topRack, { scale: 0.8 });
  topLabel.position.set(-6.0, 3.55, 1.6);
  g.add(topLabel);
  updateRackHighlight(v);
}

function updateRackHighlight(v) {
  rackItems.forEach((item) => {
    const { type, id } = item.userData;
    const on = type === 'hat' ? v.wornHat === id : v.wornTop === id;
    item.userData.targetScale = on ? 1.18 : 1;
    if (item.userData.ring) { item.remove(item.userData.ring); item.userData.ring = null; }
    if (on) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = type === 'hat' ? -0.02 : -0.55;
      item.add(ring);
      item.userData.ring = ring;
    }
  });
}

/* ---------- outfit photo cards on the wall ---------- */
function photoTexture(hat, top, found, highlight) {
  const dark = theme === 'dark';
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = found ? '#fffaf2' : (dark ? '#4a3852' : '#e2cdbf');
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = highlight ? '#1f9d8f' : found ? '#c2436b' : (dark ? '#6a5570' : '#c9b3a6');
    ctx.lineWidth = highlight ? 14 : 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    if (!found) {
      ctx.fillStyle = dark ? '#b9a3bf' : '#a58c84';
      ctx.font = '800 120px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('?', w / 2, h / 2);
      return;
    }
    // draw hat
    const hc = '#' + (HAT_COLORS[hat] ?? 0xffffff).toString(16);
    ctx.fillStyle = hc; ctx.strokeStyle = '#43323d'; ctx.lineWidth = 5;
    if (hat === 'party') { ctx.beginPath(); ctx.moveTo(w / 2, 22); ctx.lineTo(w / 2 - 40, 100); ctx.lineTo(w / 2 + 40, 100); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else if (hat === 'top') { ctx.fillRect(w / 2 - 36, 22, 72, 76); ctx.strokeRect(w / 2 - 36, 22, 72, 76); ctx.beginPath(); ctx.ellipse(w / 2, 100, 62, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    else if (hat === 'beret') { ctx.beginPath(); ctx.ellipse(w / 2 + 6, 76, 66, 30, -0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    else if (hat === 'cloud') { [[0, 70, 40], [-40, 82, 30], [42, 82, 30]].forEach(([dx, y, r]) => { ctx.beginPath(); ctx.arc(w / 2 + dx, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }); ctx.fillRect(w / 2 - 70, 96, 140, 10); }
    else { ctx.beginPath(); ctx.arc(w / 2, 82, 40, Math.PI, 0); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(w / 2, 88, 74, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    // alpaca face peeking
    ctx.fillStyle = '#f7ecd9'; ctx.strokeStyle = '#43323d'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(w / 2, 135, 46, 40, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2b2028';
    ctx.beginPath(); ctx.arc(w / 2 - 17, 130, 5, 0, Math.PI * 2); ctx.arc(w / 2 + 17, 130, 5, 0, Math.PI * 2); ctx.fill();
    // shirt
    const tc = '#' + (TOP_COLORS[top] ?? 0xffffff).toString(16);
    ctx.fillStyle = tc;
    ctx.beginPath(); ctx.roundRect(w / 2 - 70, 180, 140, 90, 18); ctx.fill(); ctx.stroke();
    if (top === 'rainbow') { ['#e8505b', '#f2a541', '#f7e26b', '#6fcf97', '#5b8def'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(w / 2 - 66, 184 + i * 17, 132, 17); }); ctx.strokeRect(w / 2 - 70, 180, 140, 90); }
    if (top === 'star') { ctx.fillStyle = '#ffe27a'; drawStar(ctx, w / 2, 226, 28); }
    if (top === 'dot') { ctx.fillStyle = '#fff8ec'; [[-36, 205], [0, 226], [36, 205], [-20, 250], [24, 250]].forEach(([dx, y]) => { ctx.beginPath(); ctx.arc(w / 2 + dx, y, 9, 0, Math.PI * 2); ctx.fill(); }); }
    if (top === 'flower') { ctx.fillStyle = '#fff4f8'; for (let k = 0; k < 5; k += 1) { const a = (k / 5) * Math.PI * 2; ctx.beginPath(); ctx.arc(w / 2 + Math.cos(a) * 14, 226 + Math.sin(a) * 14, 11, 0, Math.PI * 2); ctx.fill(); } ctx.fillStyle = '#d0446c'; ctx.beginPath(); ctx.arc(w / 2, 226, 8, 0, Math.PI * 2); ctx.fill(); }
  }, 256, 300);
}

let wallLeaves = new Map(); // key -> { mesh, frame }
const WALL = { x: 5.3, z: -6.6 };

function buildWall(v) {
  disposeGroup(groups.wall);
  wallLeaves = new Map();
  const g = groups.wall;
  const d = T();
  const p = PALETTE[theme === 'dark' ? 'dark' : 'light'];
  if (v.mode === 'stock') {
    // order boards on the wall
    const board = new THREE.Mesh(new RoundedBoxGeometry(6.4, 4.6, 0.2, 3, 0.08), std(p.wood, { roughness: 0.5 }));
    board.position.set(WALL.x, 4.2, WALL.z + 0.1);
    g.add(board);
    const title = labelSprite('🎯 ' + d.signTarget, { scale: 1.0 });
    title.position.set(WALL.x, 6.9, WALL.z + 0.4);
    g.add(title);
    [0, 1].forEach((i) => {
      const o = v.orders[i];
      const card = new THREE.Mesh(new RoundedBoxGeometry(2.6, 3.0, 0.1, 2, 0.05), std(o ? 0xfffaf2 : (theme === 'dark' ? 0x3a2c42 : 0xefe1d6), { roughness: 0.8 }));
      card.position.set(WALL.x - 1.55 + i * 3.1, 4.0, WALL.z + 0.25);
      g.add(card);
      const txt = labelSprite(o ? o.hats + ' × ' + o.tops + ' = ' + (o.hats * o.tops) : d.orderCard(i + 1) + '  ?', { scale: 0.85, fg: o ? '#1f8a5b' : undefined });
      txt.position.set(WALL.x - 1.55 + i * 3.1, 4.0, WALL.z + 0.4);
      g.add(txt);
      if (o) {
        const stamp = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 28), new THREE.MeshBasicMaterial({ color: 0xd0344f }));
        stamp.position.set(WALL.x - 1.55 + i * 3.1 + 0.85, 3.05, WALL.z + 0.36);
        g.add(stamp);
      }
    });
    return;
  }
  const hats = v.hats, tops = v.tops;
  const boardW = 6.6, boardH = 5.6;
  const board = new THREE.Mesh(new RoundedBoxGeometry(boardW, boardH, 0.2, 3, 0.08), std(p.wood, { roughness: 0.5 }));
  board.position.set(WALL.x, 4.0, WALL.z + 0.1);
  g.add(board);
  const inner = new THREE.Mesh(new THREE.BoxGeometry(boardW - 0.4, boardH - 0.4, 0.04), std(theme === 'dark' ? 0x2e2234 : 0xfdf3ea, { roughness: 0.9 }));
  inner.position.set(WALL.x, 4.0, WALL.z + 0.21);
  g.add(inner);
  const title = labelSprite(d.wallLabel, { scale: 0.95 });
  title.position.set(WALL.x, 7.25, WALL.z + 0.4);
  g.add(title);

  // tree: root -> hat branches -> leaves
  const rootX = WALL.x - boardW / 2 + 0.55;
  const rowH = (boardH - 0.9) / hats.length;
  const leafW = Math.min(1.05, (boardW - 3.0) / tops.length - 0.12);
  const leafH = leafW * (300 / 256);
  const branchMat = std(0x9a6a3a, { roughness: 0.7 });
  const rootY = 4.0;
  const trunk = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), branchMat);
  trunk.position.set(rootX, rootY, WALL.z + 0.26);
  g.add(trunk);
  hats.forEach((hat, hi) => {
    const y = rootY + ((hats.length - 1) / 2 - hi) * rowH;
    const branchX = WALL.x - boardW / 2 + 1.75;
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, Math.hypot(branchX - rootX, y - rootY) || 0.01, 8), branchMat);
    line.position.set((rootX + branchX) / 2, (rootY + y) / 2, WALL.z + 0.25);
    line.rotation.z = Math.atan2(-(branchX - rootX), y - rootY);
    g.add(line);
    const hatIcon = makeHat(hat, 0.5);
    hatIcon.rotation.x = 0.25;
    hatIcon.position.set(branchX, y - 0.12, WALL.z + 0.3);
    g.add(hatIcon);
    tops.forEach((top, ti) => {
      const key = outfitKey(hat, top);
      const found = v.discovered.includes(key);
      const lx = branchX + 0.95 + ti * (leafW + 0.18) + leafW / 2;
      const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, Math.max(0.05, lx - branchX - 0.3), 6), branchMat);
      twig.position.set((branchX + lx - leafW / 2) / 2 + 0.15, y, WALL.z + 0.25);
      twig.rotation.z = Math.PI / 2;
      g.add(twig);
      const current = found && v.wornHat === hat && v.wornTop === top;
      const card = new THREE.Mesh(new THREE.PlaneGeometry(leafW, Math.min(leafH, rowH - 0.1)), new THREE.MeshBasicMaterial({ map: photoTexture(hat, top, found, current) }));
      card.position.set(lx, y, WALL.z + 0.27);
      g.add(card);
      wallLeaves.set(key, card);
    });
  });
}

/* ---------- floor matrix (stock / free) ---------- */
function buildFloorGrid(v) {
  disposeGroup(groups.floorGrid);
  const g = groups.floorGrid;
  const d = T();
  if (v.mode === 'collect') return;
  const rows = v.mode === 'stock' ? v.stockHats : v.hats.length;
  const cols = v.mode === 'stock' ? v.stockTops : v.tops.length;
  const cell = Math.min(0.95, 5.4 / Math.max(rows, cols));
  const cx = 4.6, cz = 1.4;
  const stamped = v.mode === 'stock' && v.orders.some((o) => o.hats === rows && o.tops === cols);
  const product = rows * cols;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const hat = HAT_IDS[r % HAT_IDS.length];
      const top = TOP_IDS[c % TOP_IDS.length];
      const key = outfitKey(v.hats[r], v.tops[c]);
      const lit = v.mode === 'stock' ? stamped : v.discovered.includes(key);
      const x = cx + (c - (cols - 1) / 2) * cell;
      const z = cz + (r - (rows - 1) / 2) * cell;
      const tile = new THREE.Mesh(new RoundedBoxGeometry(cell * 0.9, 0.12, cell * 0.9, 2, 0.03), std(lit ? 0xffd98a : (theme === 'dark' ? 0x4a3852 : 0xf8ece2), { roughness: 0.6, emissive: lit ? 0xffb347 : 0x000000, emissiveIntensity: lit ? 0.5 : 0 }));
      tile.position.set(x, 0.07, z);
      g.add(tile);
      const h = makeHat(hat, cell * 0.38);
      h.position.set(x, 0.14 + cell * 0.2, z - cell * 0.18);
      g.add(h);
      const s = makeShirt(top, cell * 0.36);
      s.position.set(x, 0.14 + cell * 0.2, z + cell * 0.2);
      g.add(s);
    }
  }
  // row / column labels
  for (let r = 0; r < rows; r += 1) {
    const lab = labelSprite(String(r + 1), { scale: 0.45, w: 160 });
    lab.position.set(cx - ((cols - 1) / 2) * cell - cell * 0.8, 0.5, cz + (r - (rows - 1) / 2) * cell);
    g.add(lab);
  }
  const eq = v.mode === 'stock'
    ? rows + ' × ' + cols + ' = ' + product + (product === 12 ? ' ✓' : '')
    : d.formula(rows, cols, product);
  const lab = labelSprite(eq, { scale: 0.95, fg: product === 12 || v.mode !== 'stock' ? undefined : (theme === 'dark' ? '#f7a8bf' : '#a3325a') });
  lab.position.set(cx, 0.7, cz + ((rows - 1) / 2) * cell + cell * 1.1);
  g.add(lab);
}

/* ---------- dressing visuals & effects ---------- */
let shownHat = undefined, shownTop = undefined;
function updateAlpaca(v, animate) {
  if (!alpaca) return;
  if (shownHat !== v.wornHat) {
    disposeGroup(alpaca.hatSlot);
    if (v.wornHat) alpaca.hatSlot.add(makeHat(v.wornHat, 0.95));
    shownHat = v.wornHat;
    if (animate && v.wornHat) popSlot(alpaca.hatSlot);
  }
  if (shownTop !== v.wornTop) {
    disposeGroup(alpaca.shirtSlot);
    if (v.wornTop) {
      const shirt = makeShirt(v.wornTop, 1.45);
      shirt.position.y = 0.05;
      alpaca.shirtSlot.add(shirt);
    }
    shownTop = v.wornTop;
    if (animate && v.wornTop) popSlot(alpaca.shirtSlot);
  }
}
function popSlot(slot) {
  if (reducedMotion) return;
  let t = 0;
  anims.push({ update(dt) { t += dt; const k = Math.min(1, t / 0.45); const s = 1 + Math.sin(k * Math.PI) * 0.35 * (1 - k * 0.3); slot.scale.setScalar(s); if (k >= 1) { slot.scale.setScalar(1); return false; } return true; } });
  wakeScene();
}
function bounceAlpaca(happy) {
  if (!alpaca || reducedMotion) return;
  let t = 0;
  anims.push({ update(dt) {
    t += dt; const k = Math.min(1, t / 0.6);
    if (happy) { alpaca.body.position.y = Math.sin(k * Math.PI) * 0.35; alpaca.body.rotation.z = 0; }
    else { alpaca.body.rotation.z = Math.sin(k * Math.PI * 4) * 0.08 * (1 - k); }
    alpaca.head.rotation.z = happy ? Math.sin(k * Math.PI * 2) * 0.12 : -Math.sin(k * Math.PI) * 0.15;
    if (k >= 1) { alpaca.body.position.y = 0; alpaca.body.rotation.z = 0; alpaca.head.rotation.z = 0; return false; }
    return true;
  } });
  wakeScene();
}
function spinStage() {
  if (!stageTurn || reducedMotion) return;
  let t = 0; const start = stageTurn.rotation.y;
  anims.push({ update(dt) { t += dt; const k = Math.min(1, t / 1.4); const e = 1 - Math.pow(1 - k, 3); stageTurn.rotation.y = start + e * Math.PI * 2; if (k >= 1) { stageTurn.rotation.y = start; return false; } return true; } });
  wakeScene();
}
function spotlightPulse() {
  if (!spotLight || reducedMotion) return;
  const base = spotLight.intensity;
  let t = 0;
  anims.push({ update(dt) { t += dt; const k = Math.min(1, t / 0.9); spotLight.intensity = base * (1 + Math.sin(k * Math.PI) * 1.4); if (spotCone) spotCone.material.opacity = (theme === 'dark' ? 0.12 : 0.07) + Math.sin(k * Math.PI) * 0.12; if (k >= 1) { spotLight.intensity = base; return false; } return true; } });
  wakeScene();
}
function burst(pos, colors, count = 36) {
  if (reducedMotion || !webglReady) return;
  const geo = new THREE.BufferGeometry();
  const arr = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const vel = [];
  const c = new THREE.Color();
  for (let i = 0; i < count; i += 1) {
    arr[i * 3] = pos.x; arr[i * 3 + 1] = pos.y; arr[i * 3 + 2] = pos.z;
    c.set(colors[i % colors.length]); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    vel.push(new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 4 + 1.5, (Math.random() - 0.5) * 4));
  }
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.16, vertexColors: true, transparent: true, depthWrite: false }));
  groups.fx.add(pts);
  let t = 0;
  anims.push({ update(dt) {
    t += dt;
    const p = geo.attributes.position.array;
    for (let i = 0; i < count; i += 1) { vel[i].y -= 6 * dt; p[i * 3] += vel[i].x * dt; p[i * 3 + 1] += vel[i].y * dt; p[i * 3 + 2] += vel[i].z * dt; }
    geo.attributes.position.needsUpdate = true;
    pts.material.opacity = Math.max(0, 1 - t / 1.4);
    if (t >= 1.4) { groups.fx.remove(pts); geo.dispose(); pts.material.dispose(); return false; }
    return true;
  } });
  wakeScene();
}
function flashCamera() {
  els.flash.classList.remove('is-on');
  void els.flash.offsetWidth;
  els.flash.classList.add('is-on');
}

/* ---------- camera ---------- */
const camAnim = { active: false, pos: new THREE.Vector3(), look: new THREE.Vector3() };
let camPreset = 'hero';
function presetPose(name) {
  const narrow = window.innerWidth < 960;
  const sx = narrow ? 0 : 1.6;
  const lift = narrow ? (demo.active ? 2.6 : 1.4) : 0;
  const mode = visualState(state).mode;
  if (name === 'stage') return { pos: [STAGE.x + sx * 0.5 + 1.6, 3.6 + lift * 0.3, STAGE.z + (narrow ? 8.5 : 6.6)], look: [STAGE.x + sx * 0.5, 2.2 - lift * 0.2, STAGE.z] };
  if (name === 'wall') return { pos: [WALL.x + sx * 0.3, 4.4 + lift * 0.3, WALL.z + (narrow ? 11 : 8.2)], look: [WALL.x + sx * 0.3, 4.2 - lift * 0.3, WALL.z] };
  if (name === 'top') return { pos: [sx - 0.5, narrow ? 20 : 16, 4.5], look: [sx - 0.5, 0.2, -1.2] };
  if (mode === 'stock') return { pos: [sx + (narrow ? 4.5 : 6.5), 7.2 + lift * 0.2, narrow ? 15.5 : 12.5], look: [sx + 0.6, 2.2 - lift * 0.4, -1.0] };
  return { pos: [sx + (narrow ? 4.2 : 6.0), 6.2 + lift * 0.2, narrow ? 15.5 : 12.2], look: [sx - 0.6, 2.6 - lift * 0.45, -1.2] };
}
function setCameraPreset(name, instant = false) {
  camPreset = name;
  els.camPresets.querySelectorAll('.cam-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.cam === name));
  if (!webglReady) return;
  const { pos, look } = presetPose(name);
  if (instant || isSoftwareGL || reducedMotion) {
    camera.position.set(...pos); controls.target.set(...look); controls.update(); camAnim.active = false;
  } else {
    camAnim.pos.set(...pos); camAnim.look.set(...look); camAnim.active = true;
  }
  wakeScene();
}
function handleResize() {
  if (!webglReady) return;
  const narrow = window.innerWidth < 960;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.fov = narrow ? 56 : 42;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  setCameraPreset(camPreset, true);
  wakeScene();
}
function wakeScene() {
  if (!webglReady || document.hidden || rafId !== null) return;
  lastFrameTime = performance.now();
  rafId = requestAnimationFrame(renderLoop);
}
function renderLoop(now) {
  rafId = null;
  if (!webglReady || document.hidden) return;
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
  lastFrameTime = now;
  sceneClock += dt;
  let moving = false;
  for (let i = anims.length - 1; i >= 0; i -= 1) {
    if (!anims[i].update(dt)) anims.splice(i, 1); else moving = true;
  }
  if (camAnim.active) {
    const k = Math.min(1, dt * 4.5);
    camera.position.lerp(camAnim.pos, k);
    controls.target.lerp(camAnim.look, k);
    if (camera.position.distanceTo(camAnim.pos) < 0.02 && controls.target.distanceTo(camAnim.look) < 0.02) {
      camera.position.copy(camAnim.pos); controls.target.copy(camAnim.look); camAnim.active = false;
    } else moving = true;
  }
  const px = camera.position.x, py = camera.position.y, pz = camera.position.z;
  const tx = controls.target.x, ty = controls.target.y;
  controls.update();
  if ((camera.position.x - px) ** 2 + (camera.position.y - py) ** 2 + (camera.position.z - pz) ** 2 > 1e-8 || Math.abs(controls.target.x - tx) + Math.abs(controls.target.y - ty) > 1e-4) moving = true;
  rackItems.forEach((item) => {
    const target = item.userData.targetScale || 1;
    const s = item.scale.x + (target - item.scale.x) * Math.min(1, dt * 8);
    if (Math.abs(target - s) > 0.002) moving = true;
    item.scale.setScalar(s);
  });
  if (!reducedMotion && alpaca) {
    // gentle breathing & head bob keep the model alive only while other motion runs; idle stays idle
  }
  renderer.render(scene, camera);
  if (moving) rafId = requestAnimationFrame(renderLoop);
}

/* ---------- picking & drag-drop ---------- */
function rayFromEvent(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
  const ray = new THREE.Raycaster();
  ray.setFromCamera(ndc, camera);
  return ray;
}
function bindPointer() {
  const cv = renderer.domElement;
  let down = null;
  cv.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
  cv.addEventListener('pointerup', (e) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    if (moved > 6 || demo.active) return;
    const hit = rayFromEvent(e).intersectObjects(rackItems, true)[0];
    if (hit && hit.object.userData.type) onEquip(hit.object.userData.type, hit.object.userData.id);
  });
}
function alpacaScreenHit(x, y) {
  if (!webglReady || !alpaca) return false;
  const ray = rayFromEvent({ clientX: x, clientY: y });
  if (ray.intersectObject(alpaca.root, true).length) return true;
  // generous drop zone around the stage
  const v = new THREE.Vector3(STAGE.x, 1.8, STAGE.z).project(camera);
  const rect = renderer.domElement.getBoundingClientRect();
  const sx = rect.left + ((v.x + 1) / 2) * rect.width;
  const sy = rect.top + ((1 - v.y) / 2) * rect.height;
  return Math.hypot(x - sx, y - sy) < Math.min(rect.width, rect.height) * 0.2;
}

/* ================= UI ================= */
function messageText(m) {
  const d = T();
  const code = m?.code || 'start';
  const val = d[code];
  if (typeof val === 'function') {
    if (code === 'duplicate') return val(d.hats[m.hat], d.tops[m.top]);
    if (code === 'found' || code === 'foundAll' || code === 'freeDone') return val(m.count, m.total);
    if (code === 'stockLow' || code === 'stockHigh') return val(m.hats, m.tops, m.product, m.target);
    if (code === 'stockFirst' || code === 'stockDone') return val(m.hats, m.tops);
    return val();
  }
  return typeof val === 'string' ? val : code;
}

function levelName() {
  const d = T();
  return isFree(state) ? d.freeLevel : d.levels[state.levelIndex];
}

function renderLevels() {
  const d = T();
  const items = d.levels.map((name, i) => ({ name, i, icon: ['🪞', '🌸', '📦'][i] }));
  items.push({ name: d.freeLevel, i: FREE_INDEX, icon: '✨' });
  els.levels.innerHTML = items.map(({ name, i, icon }) => {
    const disabled = i !== FREE_INDEX && i > state.unlocked;
    const done = i !== FREE_INDEX && (i < state.unlocked || (i === state.levelIndex && state.completed));
    const active = i === state.levelIndex;
    return '<button class="mode-pill ' + (active ? 'is-active ' : '') + (done ? 'is-done' : '') + '" type="button" role="tab" data-level="' + i + '" aria-selected="' + active + '" ' + (disabled ? 'disabled' : '') + ' title="' + (disabled ? d.locked : name) + '">' + icon + ' ' + (i === FREE_INDEX ? '' : (i + 1) + '. ') + name + '</button>';
  }).join('');
}

function renderRacks() {
  const d = T();
  const v = visualState(state);
  els.hats.innerHTML = v.hats.map((hat) => '<button class="choice ' + (v.wornHat === hat ? 'is-selected' : '') + '" type="button" data-hat="' + hat + '" aria-label="' + d.hats[hat] + '" aria-pressed="' + (v.wornHat === hat) + '"><span class="swatch" style="background:#' + HAT_COLORS[hat].toString(16).padStart(6, '0') + '"></span>' + d.hats[hat] + '</button>').join('');
  els.tops.innerHTML = v.tops.map((top) => '<button class="choice ' + (v.wornTop === top ? 'is-selected' : '') + '" type="button" data-top="' + top + '" aria-label="' + d.tops[top] + '" aria-pressed="' + (v.wornTop === top) + '"><span class="swatch" style="background:#' + TOP_COLORS[top].toString(16).padStart(6, '0') + '"></span>' + d.tops[top] + '</button>').join('');
}

function renderStockControls() {
  const d = T();
  const values = [2, 3, 4, 5, 6];
  els.hatStock.innerHTML = values.map((n) => '<button class="number-choice ' + (state.stock.hats === n ? 'is-selected' : '') + '" type="button" data-hat-stock="' + n + '" aria-label="' + d.hatsCount(n) + '">' + n + '</button>').join('');
  els.topStock.innerHTML = values.map((n) => '<button class="number-choice ' + (state.stock.tops === n ? 'is-selected' : '') + '" type="button" data-top-stock="' + n + '" aria-label="' + d.topsCount(n) + '">' + n + '</button>').join('');
  const product = state.stock.hats * state.stock.tops;
  els.orderCount.textContent = d.stockFormula(state.stock.hats, state.stock.tops, product);
  els.orderCount.className = 'order-count ' + (product === 12 ? 'is-exact' : product < 12 ? 'is-low' : 'is-high');
}

function renderFreeControls() {
  const d = T();
  els.freeHatRow.innerHTML = [1, 2, 3, 4, 5].map((n) => '<button class="number-choice ' + (state.free.hats === n ? 'is-selected' : '') + '" type="button" data-free-hat="' + n + '" aria-label="' + d.hatsCount(n) + '">' + n + '</button>').join('');
  els.freeTopRow.innerHTML = [1, 2, 3, 4].map((n) => '<button class="number-choice ' + (state.free.tops === n ? 'is-selected' : '') + '" type="button" data-free-top="' + n + '" aria-label="' + d.topsCount(n) + '">' + n + '</button>').join('');
  els.freeInsight.textContent = d.freeInsight(state.free.hats, state.free.tops);
}

function renderWallPanel() {
  const d = T();
  const v = visualState(state);
  els.tree.setAttribute('aria-label', v.mode === 'stock' ? d.gridLabel(v.stockHats, v.stockTops) : d.wallLabel);
  if (v.mode === 'stock') {
    els.wallTitle.textContent = d.gridLabel(v.stockHats, v.stockTops);
    els.tree.className = 'combo-tree stock-wall';
    els.tree.innerHTML = [0, 1].map((i) => {
      const o = v.orders[i];
      if (!o) return '<div class="order-card"><span class="order-card__label">' + d.orderCard(i + 1) + '</span><span class="order-card__body">?</span></div>';
      return '<div class="order-card is-stamped" data-order="' + o.hats + 'x' + o.tops + '"><span class="order-card__label">' + d.orderCard(i + 1) + '</span><span class="order-card__body">' + d.stockFormula(o.hats, o.tops, o.hats * o.tops) + '</span><span class="order-card__stamp" aria-hidden="true">✓</span></div>';
    }).join('');
    return;
  }
  els.wallTitle.textContent = v.mode === 'free' ? d.wallLabel + ' · ' + d.matrixLabel : d.wallLabel;
  els.tree.className = 'combo-tree';
  const cur = v.wornHat && v.wornTop ? outfitKey(v.wornHat, v.wornTop) : null;
  els.tree.innerHTML = v.hats.map((hat) => '<div class="tree-branch"><span class="branch-hat" title="' + d.hats[hat] + '">' + d.hats[hat] + '</span><div class="branch-leaves" style="--leaves:' + v.tops.length + '">'
    + v.tops.map((top) => {
      const key = outfitKey(hat, top);
      const found = v.discovered.includes(key);
      return '<span class="leaf ' + (found ? 'is-found ' : '') + (found && key === cur ? 'is-current' : '') + '" data-key="' + key + '" title="' + d.photoOf(d.hats[hat], d.tops[top]) + '"><span class="leaf-q" aria-hidden="true">?</span><span class="leaf-name">' + d.tops[top] + '</span></span>';
    }).join('') + '</div></div>').join('');
}

function renderUI() {
  const d = T();
  const v = visualState(state);
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.documentElement.dataset.theme = theme;
  document.title = d.docTitle;
  document.querySelectorAll('[data-t]').forEach((el) => { const val = d[el.getAttribute('data-t')]; if (typeof val === 'string') el.textContent = val; });
  els.langBtn.textContent = lang === 'zh' ? 'EN' : '中';
  els.nogl.textContent = d.nogl;
  els.themeBtn.textContent = theme === 'light' ? '🌙' : '☀️';
  els.themeBtn.setAttribute('aria-label', theme === 'light' ? d.themeDark : d.themeLight);
  els.soundBtn.textContent = soundOn ? '🔊' : '🔇';
  els.soundBtn.setAttribute('aria-pressed', String(!soundOn));
  els.soundBtn.setAttribute('aria-label', soundOn ? d.soundOn : d.soundOff);
  els.reset.setAttribute('aria-label', d.reset);
  els.demoBtn.innerHTML = demo.active ? '■ <span>' + d.demoStop + '</span>' : '▶ <span>' + d.demoStart + '</span>';
  els.demoBtn.classList.toggle('is-active', demo.active);

  els.hudLevel.textContent = levelName();
  els.stamp.textContent = progressText(state);
  els.formula.textContent = v.mode === 'stock' ? d.stockFormula(v.stockHats, v.stockTops, v.stockHats * v.stockTops) : d.formula(v.hats.length, v.tops.length, v.hats.length * v.tops.length);
  els.mission.textContent = isFree(state) ? d.freeMission : d.missions[state.levelIndex];
  els.feedback.textContent = messageText(state.message);
  const code = state.message?.code;
  els.feedback.classList.toggle('is-err', ['duplicate', 'stockLow', 'stockHigh', 'stockDup', 'locked'].includes(code));
  els.feedback.classList.toggle('is-ok', ['found', 'foundAll', 'freeDone', 'stockFirst', 'stockDone'].includes(code));

  els.collect.hidden = v.mode === 'stock';
  els.stock.hidden = v.mode !== 'stock';
  els.free.hidden = v.mode !== 'free';
  if (v.mode !== 'stock') renderRacks();
  if (v.mode === 'stock') renderStockControls();
  if (v.mode === 'free') renderFreeControls();
  renderWallPanel();
  renderLevels();
  if (demo.active) renderDemoCard();
}

let builtMode = null, builtKey = '';
function refreshScene(animate = true) {
  if (!webglReady) return;
  const v = visualState(state);
  const key = v.mode + '|' + v.hats.join(',') + '|' + v.tops.join(',');
  if (key !== builtKey) {
    buildRacks(v);
    builtKey = key;
  } else updateRackHighlight(v);
  updateAlpaca(v, animate);
  buildWall(v);
  buildFloorGrid(v);
  pickables = rackItems;
  if (builtMode !== v.mode) { builtMode = v.mode; }
  wakeScene();
}

/* ================= Game actions ================= */
function scheduleIdleHint() {
  clearTimeout(idleTimer);
  idleTimer = window.setTimeout(() => {
    if (demo.active || state.completed || modalOpen) return;
    const d = T();
    els.feedback.textContent = d[isFree(state) || levelOf(state).mode === 'collect' ? 'idleHint' : 'stockHint'];
  }, 30000);
}

function onEquip(type, id) {
  if (demo.active) return;
  const before = state;
  state = equip(state, type, id);
  if (state === before) return;
  window.cool?.track?.(type === 'hat' ? 'choose_hat' : 'choose_top');
  const code = state.message?.code;
  if (code === 'duplicate') {
    tone('wah');
    bounceAlpaca(false);
    window.cool?.track?.('retry_duplicate_outfit');
    const key = outfitKey(state.wornHat, state.wornTop);
    const leaf = els.tree.querySelector('[data-key="' + key + '"]');
    if (leaf) { leaf.classList.remove('is-wiggle'); void leaf.offsetWidth; leaf.classList.add('is-wiggle'); }
  } else if (code === 'found' || code === 'foundAll' || code === 'freeDone') {
    tone('shutter'); tone('chime');
    flashCamera();
    bounceAlpaca(true);
    spotlightPulse();
    burst(new THREE.Vector3(STAGE.x, 3.6, STAGE.z), [0xffd166, 0xf07a9c, 0x7cc79a, 0x5b8def]);
    window.cool?.track?.('discover_outfit');
    if (code !== 'found' && !isFree(state)) levelComplete();
  } else {
    tone('pop');
    bounceAlpaca(true);
  }
  scheduleIdleHint();
  renderUI();
  refreshScene(true);
}

function onChooseStock(type, value) {
  if (demo.active) return;
  state = chooseStock(state, type, value);
  tone('pop');
  window.cool?.track?.(type === 'hat' ? 'choose_hat_stock' : 'choose_top_stock');
  scheduleIdleHint();
  renderUI();
  refreshScene(false);
}

function onSubmitOrder() {
  if (demo.active) return;
  const before = state.stock.orders.length;
  state = submitOrder(state);
  const code = state.message?.code;
  scheduleIdleHint();
  if (state.stock.orders.length > before) {
    tone('stamp');
    flashCamera();
    spotlightPulse();
    burst(new THREE.Vector3(4.6, 1.2, 1.4), [0xffd166, 0xf07a9c, 0x7cc79a], 30);
    if (state.completed) { window.cool?.track?.('complete_stock_order'); levelComplete(); }
    else window.cool?.track?.('stamp_stock_order');
  } else {
    tone('wah');
    window.cool?.track?.('retry_stock_order');
    if (code === 'stockDup') {
      const card = els.tree.querySelector('[data-order="' + state.stock.hats + 'x' + state.stock.tops + '"]');
      if (card) { card.classList.remove('is-wiggle'); void card.offsetWidth; card.classList.add('is-wiggle'); }
    }
  }
  renderUI();
  refreshScene(false);
}

function onFreeCount(type, value) {
  if (demo.active) return;
  state = setFreeCount(state, type, value);
  tone('pop');
  renderUI();
  refreshScene(false);
}

function levelComplete() {
  state = unlockNext(state);
  persist();
  clearTimeout(idleTimer);
  window.setTimeout(() => tone('fanfare'), 450);
  clearTimeout(modalTimer);
  modalTimer = window.setTimeout(showCompletion, state.levelIndex === 2 ? 1150 : 950);
  if (state.levelIndex === LEVELS.length - 1) window.cool?.complete?.();
  spinStage();
  burst(new THREE.Vector3(STAGE.x, 4.2, STAGE.z), [0xffd166, 0xf07a9c, 0x7cc79a, 0x5b8def, 0xffffff], 70);
}

function showCompletion() {
  if (demo.active || !state.completed || isFree(state)) return;
  const d = T();
  modalOpen = true;
  els.celebration.textContent = state.levelIndex === 2 ? '📦✨' : state.levelIndex === 1 ? '🌸🦙🌸' : '📸';
  els.modalTitle.textContent = d.completeTitles[state.levelIndex];
  els.modalText.textContent = d.completeTexts[state.levelIndex];
  els.next.textContent = state.levelIndex === LEVELS.length - 1 ? d.replay : d.next;
  els.modal.hidden = false;
}

function hideModal() { modalOpen = false; els.modal.hidden = true; clearTimeout(modalTimer); }

function onSetLevel(i) {
  if (demo.active) stopDemo();
  hideModal();
  state = setLevel(state, i);
  persist();
  if (state.message?.code !== 'locked') window.cool?.stage?.('style-card-' + (state.levelIndex + 1));
  renderUI();
  refreshScene(false);
  setCameraPreset('hero');
  scheduleIdleHint();
}

/* ================= Guided demo ================= */
function clearDemoTimers() {
  if (demo.timerId) { clearTimeout(demo.timerId); demo.timerId = null; }
}
function renderDemoCard() {
  const d = T();
  const s = d.demoSteps[demo.step];
  els.demoBadge.textContent = (demo.step + 1) + ' / ' + d.demoSteps.length;
  els.demoTitle.textContent = s.title;
  els.demoWhat.textContent = s.what;
  els.demoHow.textContent = s.how;
  els.demoProgress.querySelectorAll('.demo-seg').forEach((seg, i) => {
    seg.classList.toggle('is-done', i < demo.step);
    seg.classList.toggle('is-active', i === demo.step);
  });
  els.demoPrevBtn.disabled = demo.step === 0;
  els.demoNextBtn.innerHTML = demo.step === d.demoSteps.length - 1 ? '<span>' + d.demoFinish + '</span> ✓' : '<span>' + d.demoNext + '</span> →';
}
function dressSeq(s, seq) {
  for (const [type, id] of seq) s = equip(s, type, id);
  return s;
}
const demoCam = ['hero', 'stage', 'wall', 'hero', 'top'];
function applyDemoStep(i) {
  clearDemoTimers();
  demo.step = i;
  hideModal();
  const keep = { unlocked: state.unlocked, free: state.free };
  let s;
  if (i === 0) {
    s = { ...createState({}), ...keep, levelIndex: 0 };
  } else if (i === 1) {
    s = { ...createState({}), ...keep, levelIndex: 0 };
    s = dressSeq(s, [['hat', 'straw'], ['top', 'star'], ['top', 'rainbow']]);
  } else if (i === 2) {
    s = { ...createState({}), ...keep, levelIndex: 1, unlocked: Math.max(keep.unlocked, 1) };
    s = dressSeq(s, [['hat', 'party'], ['top', 'flower'], ['top', 'dot'], ['hat', 'top'], ['top', 'flower'], ['hat', 'party'], ['top', 'flower']]);
  } else if (i === 3) {
    s = { ...createState({}), ...keep, levelIndex: 2, unlocked: 2 };
    s = chooseStock(s, 'hat', 3); s = chooseStock(s, 'top', 4);
    s = submitOrder(s);
    s = chooseStock(s, 'hat', 4); s = chooseStock(s, 'top', 3);
    s = submitOrder(s);
    s = { ...s, completed: false };
  } else {
    s = { ...createState({}), ...keep, levelIndex: FREE_INDEX, free: { hats: 3, tops: 3 } };
    s = dressSeq(s, [['hat', 'straw'], ['top', 'star'], ['top', 'rainbow'], ['top', 'flower'], ['hat', 'beret'], ['top', 'star']]);
  }
  state = s;
  renderUI();
  refreshScene(false);
  setCameraPreset(demoCam[i]);
  renderDemoCard();
  if (demo.autoAdvance) {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (!demo.active || !demo.autoAdvance || demo.step !== i) return;
        demo.timerId = setTimeout(() => {
          if (!demo.active || !demo.autoAdvance) return;
          if (demo.step < 4) applyDemoStep(demo.step + 1); else stopDemo();
        }, 8000);
      });
    });
  }
}
function startDemo() {
  if (demo.active) { stopDemo(); return; }
  demo.saved = {
    state: structuredClone(state), modalOpen,
    camPos: webglReady ? camera.position.toArray() : null, camLook: webglReady ? controls.target.toArray() : null, camPreset,
  };
  demo.active = true;
  demo.autoAdvance = true;
  hideModal();
  els.sidePanel.classList.remove('is-open');
  els.panelToggleBtn.setAttribute('aria-expanded', 'false');
  els.demoCard.hidden = false;
  els.camHint.hidden = true;
  applyDemoStep(0);
}
function stopDemo() {
  clearDemoTimers();
  demo.active = false;
  els.demoCard.hidden = true;
  els.camHint.hidden = false;
  if (demo.saved) {
    state = demo.saved.state;
    if (demo.saved.modalOpen && state.completed) { modalOpen = true; els.modal.hidden = false; }
    if (webglReady && demo.saved.camPos) {
      camera.position.set(...demo.saved.camPos);
      controls.target.set(...demo.saved.camLook);
      controls.update();
      camPreset = demo.saved.camPreset;
      els.camPresets.querySelectorAll('.cam-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.cam === camPreset));
    }
    demo.saved = null;
  }
  renderUI();
  refreshScene(false);
  wakeScene();
}

/* ================= Events ================= */
function bindEvents() {
  els.demoBtn.addEventListener('click', startDemo);
  els.demoCloseBtn.addEventListener('click', stopDemo);
  els.demoPrevBtn.addEventListener('click', () => { demo.autoAdvance = false; if (demo.step > 0) applyDemoStep(demo.step - 1); });
  els.demoNextBtn.addEventListener('click', () => { demo.autoAdvance = false; if (demo.step < 4) applyDemoStep(demo.step + 1); else stopDemo(); });
  els.panelToggleBtn.addEventListener('click', () => {
    const open = els.sidePanel.classList.toggle('is-open');
    els.panelToggleBtn.setAttribute('aria-expanded', String(open));
  });
  els.panelCloseBtn.addEventListener('click', () => { els.sidePanel.classList.remove('is-open'); els.panelToggleBtn.setAttribute('aria-expanded', 'false'); });
  els.soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    try { localStorage.setItem(MUTE_KEY, String(!soundOn)); } catch { /* ignore */ }
    renderUI();
    if (soundOn) tone('pop');
  });
  els.themeBtn.addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    window.cool?.preferences?.setTheme?.(theme);
    try { localStorage.setItem('kidslab.theme', theme); } catch { /* ignore */ }
    applyTheme3D();
    builtKey = '';
    renderUI();
    refreshScene(false);
  });
  els.langBtn.addEventListener('click', () => {
    lang = lang === 'zh' ? 'en' : 'zh';
    window.cool?.preferences?.setLang?.(lang);
    try { localStorage.setItem('kidslab.lang', lang); } catch { /* ignore */ }
    if (webglReady) buildEnvironment();
    builtKey = '';
    renderUI();
    refreshScene(false);
  });
  els.levels.addEventListener('click', (e) => {
    const b = e.target.closest('[data-level]');
    if (b) onSetLevel(Number(b.dataset.level));
  });
  const bindChoice = (container, type, attr) => {
    container.addEventListener('click', (e) => {
      const b = e.target.closest('[' + attr + ']');
      if (!b) return;
      if (b.dataset.dragged === '1') { b.dataset.dragged = ''; return; }
      onEquip(type, b.getAttribute(attr));
    });
    attachDrag(container, type, attr);
  };
  bindChoice(els.hats, 'hat', 'data-hat');
  bindChoice(els.tops, 'top', 'data-top');
  els.hatStock.addEventListener('click', (e) => { const b = e.target.closest('[data-hat-stock]'); if (b) onChooseStock('hat', Number(b.dataset.hatStock)); });
  els.topStock.addEventListener('click', (e) => { const b = e.target.closest('[data-top-stock]'); if (b) onChooseStock('top', Number(b.dataset.topStock)); });
  els.freeHatRow.addEventListener('click', (e) => { const b = e.target.closest('[data-free-hat]'); if (b) onFreeCount('hat', Number(b.dataset.freeHat)); });
  els.freeTopRow.addEventListener('click', (e) => { const b = e.target.closest('[data-free-top]'); if (b) onFreeCount('top', Number(b.dataset.freeTop)); });
  els.order.addEventListener('click', onSubmitOrder);
  els.hint.addEventListener('click', () => {
    if (demo.active) return;
    const d = T();
    const stock = !isFree(state) && levelOf(state).mode === 'stock';
    els.feedback.textContent = stock ? d.stockHint : d.collectHint(state.discovered.length);
    window.cool?.track?.('open_combo_hint');
    scheduleIdleHint();
  });
  els.reset.addEventListener('click', () => {
    if (demo.active) stopDemo();
    hideModal();
    state = resetLevel(state);
    renderUI();
    refreshScene(false);
    scheduleIdleHint();
  });
  els.next.addEventListener('click', () => {
    hideModal();
    state = nextLevel(state);
    persist();
    renderUI();
    refreshScene(false);
    setCameraPreset('hero');
  });
  els.camPresets.addEventListener('click', (e) => {
    const b = e.target.closest('.cam-btn');
    if (b) setCameraPreset(b.dataset.cam);
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && demo.active) stopDemo();
  });
}

function attachDrag(container, type, attr) {
  let active = null;
  container.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[' + attr + ']');
    if (!b || demo.active) return;
    active = { b, id: b.getAttribute(attr), x: e.clientX, y: e.clientY, ghost: null, pid: e.pointerId };
  });
  container.addEventListener('pointermove', (e) => {
    if (!active || e.pointerId !== active.pid) return;
    if (!active.ghost && Math.hypot(e.clientX - active.x, e.clientY - active.y) > 8) {
      const ghost = document.createElement('div');
      ghost.className = 'drag-ghost';
      ghost.textContent = active.b.textContent;
      const r = active.b.getBoundingClientRect();
      ghost.style.width = r.width + 'px'; ghost.style.height = r.height + 'px';
      ghost.style.left = r.left + 'px'; ghost.style.top = r.top + 'px';
      ghost.__origin = { x: r.left, y: r.top, w: r.width, h: r.height };
      document.body.appendChild(ghost);
      active.ghost = ghost;
      active.b.classList.add('is-dragging');
      try { active.b.setPointerCapture(active.pid); } catch { /* ignore */ }
    }
    if (active.ghost) {
      const o = active.ghost.__origin;
      active.ghost.style.transform = 'translate(' + (e.clientX - o.x - o.w / 2) + 'px, ' + (e.clientY - o.y - o.h / 2) + 'px) scale(1.08)';
      els.scene.classList.toggle('is-drop-ready', alpacaScreenHit(e.clientX, e.clientY));
    }
  });
  const end = (e) => {
    if (!active || e.pointerId !== active.pid) return;
    const a = active; active = null;
    els.scene.classList.remove('is-drop-ready');
    a.b.classList.remove('is-dragging');
    if (a.ghost) {
      a.ghost.remove();
      a.b.dataset.dragged = '1';
      setTimeout(() => { a.b.dataset.dragged = ''; }, 0);
      if (e.type !== 'pointercancel' && alpacaScreenHit(e.clientX, e.clientY)) onEquip(type, a.id);
    } else if (e.type !== 'pointercancel') {
      onEquip(type, a.id);
    }
  };
  container.addEventListener('pointerup', end);
  container.addEventListener('pointercancel', end);
}

/* ================= Boot ================= */
document.documentElement.dataset.theme = theme;
initThree();
if (webglReady) buildStage();
bindEvents();
renderUI();
refreshScene(false);
setCameraPreset('hero', true);
wakeScene();
scheduleIdleHint();
window.cool?.stage?.('style-card-' + (state.levelIndex + 1));
window.__comboCloset = {
  getState: () => structuredClone(state),
  isDemo: () => demo.active,
  webgl: () => webglReady,
};
