import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import {
  MATERIALS, MATERIAL_INFO, ITEMS, ITEM_IDS, SHIFTS, CARBON,
  createState, serialize, openPods, currentItem, setMode, enterShift, selectFreeItem,
  sortInto, nextShift, playAgain, setCarbon, carbonCompare,
} from './model.mjs';

/* ================= Preferences & Storage ================= */
const SAVE_KEY = 'kidslab.trash-transform';
const MUTE_KEY = 'kidslab.sound.muted';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function readJSON(key) {
  try { const v = JSON.parse(localStorage.getItem(key) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
}
let soundOn = true;
try { const m = localStorage.getItem(MUTE_KEY); soundOn = !(m === 'true' || m === '1'); } catch { /* ignore */ }
let lang = window.cool?.preferences?.lang || (localStorage.getItem('kidslab.lang') === 'en' ? 'en' : 'zh');
if (lang !== 'en') lang = 'zh';
let theme = window.cool?.preferences?.theme || (localStorage.getItem('kidslab.theme') === 'dark' ? 'dark' : 'light');
if (theme !== 'dark') theme = 'light';

/* ================= I18N ================= */
const I18N = {
  zh: {
    doc: '♻️ 垃圾变形记 · KidsLab', back: '返回平台', title: '垃圾变形记', demoStart: '完整演示', demoStop: '退出演示',
    controls: '分拣台', panelTitle: '分拣台',
    hudMode: '模式', hudScrap: '传送带上', hudProgress: '已变形 · 图鉴',
    modeShift: '🏭 回收班次', modeFree: '🔧 自由再生', modeCarbon: '🌍 碳足迹',
    modeNames: { free: '自由再生工坊', carbon: '碳足迹对比' },
    incoming: '下一件废品', pickUp: '拿起', held: '已拿起', putDown: '放回',
    choosePod: '变形舱 · 按材料投放', codex: '变身图鉴', shiftNav: '回收班次',
    freePick: '挑一件废品放到传送带', carbonPick: '选一种材料', carbonCount: '回收件数',
    carbonNote: '示意对比：帮助看出再生比新造省多少，不是某座工厂的实测数据。',
    carbonFresh: '新料制造', carbonRecycled: '回收再生',
    hint: '轻提示', replayTransform: '重看变身',
    finalKicker: '三班回收任务完成', finalTitle: '变形工厂开足马力！',
    finalText: '你按材料分拣废品，让塑料、金属、纸张、玻璃和厨余各自找到新生命。',
    shiftDoneKicker: '本班清仓完成', shiftDoneTitle: '本班废品全变形啦！',
    playAgain: '再开一班流水线', nextShift: '进入下一班 →',
    camHero: '全景', camBelt: '传送带', camPods: '变形舱', camStage: '变身展台',
    camHint: '拖拽旋转 3D 再生工坊 · 滚轮缩放 · 点传送带上的废品拿起，再点变形舱投放',
    demoWhatTag: '这是什么', demoHowTag: '怎么玩', demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始分拣',
    soundOff: '关闭音效', soundOn: '打开音效', themeLabel: '切换主题',
    lockedShift: '先完成前一班', lockedPod: '这一班还没开放这个变形舱。',
    materials: {
      plastic: { name: '塑料舱', short: '塑料', hint: '瓶子、瓶盖一类' },
      metal: { name: '金属舱', short: '金属', hint: '易拉罐、铝箔' },
      paper: { name: '纸张舱', short: '纸张', hint: '报纸、纸盒' },
      glass: { name: '玻璃舱', short: '玻璃', hint: '罐子、玻璃瓶' },
      organic: { name: '堆肥舱', short: '厨余', hint: '果皮菜叶' },
    },
    machines: { plastic: '熔融纺丝机', metal: '熔炼炉', paper: '打浆压纸机', glass: '碎熔吹瓶机', organic: '堆肥发酵罐' },
    items: {
      bottle: '塑料瓶', cap: '塑料瓶盖', can: '易拉罐', foil: '铝箔餐盒', newspaper: '旧报纸',
      carton: '纸盒', jar: '玻璃罐', glassBottle: '玻璃瓶', banana: '香蕉皮', leaves: '菜叶',
    },
    tags: { recyclable: '可回收', compost: '可堆肥' },
    transforms: {
      plastic: '塑料瓶熔成纤维，织出抓绒外套！',
      metal: '易拉罐回炉，重生为自行车架！',
      paper: '废纸打浆，变成崭新绘本！',
      glass: '碎玻璃重熔，吹成新瓶子！',
      organic: '果皮菜叶堆肥，变成肥沃黑土！',
    },
    codexNames: { plastic: '抓绒外套', metal: '自行车架', paper: '新绘本', glass: '新玻璃瓶', organic: '黑土养分' },
    shifts: [
      { kicker: '第一班 · 新手分拣', title: '按材料把废品送进变形舱', ready: '点废品，丢进舱。', lesson: '同一类材料才能一起进变形舱，分对了才会变身。', hint: '先看废品是塑料、金属还是纸。瓶子去塑料舱，罐子去金属舱。', done: '第一班完成！塑料、金属和纸张都找到了新去处。' },
      { kicker: '第二班 · 玻璃入厂', title: '别把玻璃瓶扔进塑料舱', ready: '玻璃瓶走玻璃舱。', lesson: '玻璃看起来像塑料，但它更重、会碎，要单独回收重熔。', hint: '玻璃罐和玻璃瓶进玻璃舱；塑料瓶仍然进塑料舱。', done: '第二班完成！玻璃也成功重生成新瓶子。' },
      { kicker: '第三班 · 堆肥上线', title: '厨余也能变形', ready: '果皮去堆肥舱。', lesson: '厨余不是垃圾终点：堆肥后会变成能养土壤的养分。', hint: '香蕉皮和菜叶走堆肥；其余仍按塑料、金属、纸、玻璃分。', done: '第三班完成！可回收物和厨余都各自变形成功。' },
    ],
    wrong: {
      plastic: '这件不是塑料。塑料舱只收瓶子、盖子这类塑料。',
      metal: '这件不是金属。金属舱喜欢易拉罐和铝箔。',
      paper: '这件不是纸。纸张舱收报纸和纸盒。',
      glass: '这件不是玻璃。玻璃舱收罐子和玻璃瓶。',
      organic: '这件不是厨余。堆肥舱只收果皮菜叶。',
    },
    wrongTip: (item, correct) => item + '应该去' + correct + '。',
    holdHint: '废品已拿起。点一个变形舱放进去。',
    noItem: '本班废品全变形啦！点下一班继续。',
    allDoneBelt: '三班任务全部完成！墙上的变身图鉴亮起来了。',
    shiftAlreadyDone: '这一班已经完成，可以看看别的班次或去自由再生工坊。',
    freeStart: '自由再生工坊：挑一件废品，再点它该去的变形舱，看它变身。',
    freePicked: (item) => item + '已放到传送带。点它该去的变形舱。',
    carbonStart: '碳足迹对比：选一种材料，看看回收再生比用新料制造省多少能量。',
    carbonShow: (mat, pct, n) => '回收 ' + n + ' 件' + mat + '来再生，比全部用新料制造大约节省 ' + pct + '% 的能量。',
    carbonOrganic: (n) => n + ' 份厨余拿去堆肥，能变成养分回到土壤，不必全部送去填埋。',
    queueLabel: '排队', queueEmpty: '后面没有排队的废品了',
    starsLabel: (n) => '★'.repeat(n) + '☆'.repeat(3 - n),
    demoSteps: [
      { title: '欢迎来到环保再生工坊', what: '这是一座明亮的 3D 再生工坊：前面是传送带，送来一件件废品；中间是五个带观察窗的变形舱（塑料、金属、纸张、玻璃、堆肥）；后面是对应的再生机器；左侧的变身展台会展示废品变成的新产品。', how: '你的任务是当一名分拣员：看清废品是什么材料，把它送进同一种材料的变形舱，它就会变身成新东西。拖动画面可以 360° 环视，右上角可以切换语言和亮暗主题。' },
      { title: '第一步：拿起废品', what: '传送带上现在是一个塑料瓶，后面还排着易拉罐、旧报纸和瓶盖。', how: '点传送带上的废品（或右侧的“拿起”按钮）把它拿起来。拿起后，可以投放的变形舱会轻轻发光。' },
      { title: '第二步：按材料投放', what: '塑料瓶被送进塑料舱。塑料舱亮起绿光，后面的纺丝机把塑料拉成纤维，变身展台上出现一件抓绒外套！', how: '同类材料才能一起回收。塑料瓶、瓶盖去塑料舱；易拉罐去金属舱；报纸、纸盒去纸张舱。' },
      { title: '投错了也没关系', what: '第二班玻璃瓶入厂。如果把玻璃瓶丢进塑料舱，舱顶的警示灯会闪红，玻璃瓶被弹回传送带，并告诉你它应该去哪里。', how: '玻璃看起来像塑料，但它更重、会碎，要单独回收重熔。看清材料再投，错了就根据提示改正。' },
      { title: '自由再生与碳足迹', what: '“自由再生”里可以任选 10 种废品，观察每一种的变身；“碳足迹”用示意柱状图比较回收再生和用新料制造的能量差别。', how: '比如铝罐回收再生大约只需要新炼铝 5% 的能量。试着切换材料，看看哪种节省最多，然后开始你自己的回收班次吧！' },
    ],
  },
  en: {
    doc: '♻️ Trash Transformers · KidsLab', back: 'Back', title: 'Trash Transformers', demoStart: 'Guided Demo', demoStop: 'Exit demo',
    controls: 'Sort desk', panelTitle: 'Sort desk',
    hudMode: 'Mode', hudScrap: 'On the belt', hudProgress: 'Transformed · Codex',
    modeShift: '🏭 Shifts', modeFree: '🔧 Free lab', modeCarbon: '🌍 Carbon',
    modeNames: { free: 'Free recycling lab', carbon: 'Carbon footprint' },
    incoming: 'Next scrap', pickUp: 'Pick up', held: 'Held', putDown: 'Put back',
    choosePod: 'Transform pods · sort by material', codex: 'Transform codex', shiftNav: 'Recycling shifts',
    freePick: 'Pick a scrap to put on the belt', carbonPick: 'Choose a material', carbonCount: 'Items recycled',
    carbonNote: 'Illustrative comparison: it shows the trend of recycling vs. new material, not a measured factory figure.',
    carbonFresh: 'New material', carbonRecycled: 'Recycled',
    hint: 'Hint', replayTransform: 'Replay transform',
    finalKicker: 'All three shifts complete', finalTitle: 'The transform factory is roaring!',
    finalText: 'You sorted by material so plastic, metal, paper, glass, and food scraps each found a new life.',
    shiftDoneKicker: 'Shift cleared', shiftDoneTitle: 'This shift is clear!',
    playAgain: 'Run the line again', nextShift: 'Start next shift →',
    camHero: 'Overview', camBelt: 'Conveyor', camPods: 'Pods', camStage: 'Transform stage',
    camHint: 'Drag to orbit the 3D workshop · scroll to zoom · tap the scrap to pick it up, then tap a pod',
    demoWhatTag: 'What it is', demoHowTag: 'How to play', demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Start sorting',
    soundOff: 'Turn sound off', soundOn: 'Turn sound on', themeLabel: 'Switch theme',
    lockedShift: 'Finish the previous shift first', lockedPod: 'This pod is not open on this shift yet.',
    materials: {
      plastic: { name: 'Plastic pod', short: 'Plastic', hint: 'Bottles and caps' },
      metal: { name: 'Metal pod', short: 'Metal', hint: 'Cans and foil' },
      paper: { name: 'Paper pod', short: 'Paper', hint: 'News and cartons' },
      glass: { name: 'Glass pod', short: 'Glass', hint: 'Jars and bottles' },
      organic: { name: 'Compost pod', short: 'Compost', hint: 'Peels and greens' },
    },
    machines: { plastic: 'Melt spinner', metal: 'Melting furnace', paper: 'Pulper & press', glass: 'Crush & blow', organic: 'Compost drum' },
    items: {
      bottle: 'Plastic bottle', cap: 'Plastic cap', can: 'Aluminum can', foil: 'Foil tray', newspaper: 'Newspaper',
      carton: 'Cardboard box', jar: 'Glass jar', glassBottle: 'Glass bottle', banana: 'Banana peel', leaves: 'Veggie leaves',
    },
    tags: { recyclable: 'Recyclable', compost: 'Compostable' },
    transforms: {
      plastic: 'The bottle melts into fiber and becomes a fleece jacket!',
      metal: 'The can is remelted into a bicycle frame!',
      paper: 'The scrap is pulped into a brand-new picture book!',
      glass: 'Crushed glass is melted and blown into a new bottle!',
      organic: 'Peels and leaves compost into rich dark soil!',
    },
    codexNames: { plastic: 'Fleece jacket', metal: 'Bike frame', paper: 'New book', glass: 'New glass bottle', organic: 'Garden soil' },
    shifts: [
      { kicker: 'Shift 1 · Rookie sort', title: 'Send each scrap into the right material pod', ready: 'Pick scrap. Drop it in a pod.', lesson: 'Only matching materials share a pod. Sort right to transform.', hint: 'Look for plastic, metal, or paper. Bottles go plastic; cans go metal.', done: 'Shift 1 clear! Plastic, metal, and paper all found new jobs.' },
      { kicker: 'Shift 2 · Glass online', title: 'Do not drop glass into the plastic pod', ready: 'Glass bottles go in the glass pod.', lesson: 'Glass can look like plastic, but it is heavier and recycles by remelting alone.', hint: 'Glass jars and bottles go to glass. Plastic bottles still go to plastic.', done: 'Shift 2 clear! Glass transformed into new bottles too.' },
      { kicker: 'Shift 3 · Compost line', title: 'Food scraps can transform too', ready: 'Peels go in compost.', lesson: 'Food scraps are not the end: compost turns them into soil food.', hint: 'Banana peels and leaves go to compost; everything else still sorts by material.', done: 'Shift 3 clear! Recyclables and organics each transformed.' },
    ],
    wrong: {
      plastic: 'Not plastic. This pod only takes bottles, caps, and similar plastics.',
      metal: 'Not metal. This pod wants cans and foil.',
      paper: 'Not paper. This pod takes newspapers and cardboard.',
      glass: 'Not glass. This pod takes jars and glass bottles.',
      organic: 'Not food scraps. Compost only takes peels and leaves.',
    },
    wrongTip: (item, correct) => item + ' belongs in the ' + correct.toLowerCase() + ' pod.',
    holdHint: 'Scrap picked up. Tap a transform pod to drop it in.',
    noItem: 'This shift is clear! Continue to the next shift.',
    allDoneBelt: 'All three shifts done! The wall codex is glowing.',
    shiftAlreadyDone: 'This shift is already done. Try another shift or the free lab.',
    freeStart: 'Free lab: pick any scrap, then tap the pod it belongs to and watch it transform.',
    freePicked: (item) => item + ' is on the belt. Tap the pod it belongs to.',
    carbonStart: 'Carbon footprint: choose a material and compare the energy of recycling with making it from new material.',
    carbonShow: (mat, pct, n) => 'Recycling ' + n + ' ' + mat.toLowerCase() + ' items uses about ' + pct + '% less energy than making them from new material.',
    carbonOrganic: (n) => n + ' portions of food scraps can be composted into soil food instead of being buried.',
    queueLabel: 'Waiting', queueEmpty: 'No more scraps waiting',
    starsLabel: (n) => '★'.repeat(n) + '☆'.repeat(3 - n),
    demoSteps: [
      { title: 'Welcome to the recycling workshop', what: 'This is a bright 3D recycling workshop: the conveyor in front brings in scraps; five pods with windows sit in the middle (plastic, metal, paper, glass, compost); matching recycling machines stand behind them; the transform stage on the left shows the new products.', how: 'You are the sorter: look at what material a scrap is made of and send it into the pod for that same material, and it transforms into something new. Drag to orbit 360°, and use the top-right buttons for language and light/dark theme.' },
      { title: 'Step 1: pick up the scrap', what: 'A plastic bottle is on the conveyor, with a can, a newspaper and a bottle cap waiting behind it.', how: 'Tap the scrap on the belt (or the "Pick up" button on the right) to hold it. Once held, the pods you can use glow softly.' },
      { title: 'Step 2: sort by material', what: 'The bottle goes into the plastic pod. The pod glows green, the spinner behind pulls plastic into fiber, and a fleece jacket appears on the transform stage!', how: 'Only the same material can be recycled together. Bottles and caps go to plastic; cans go to metal; newspapers and cartons go to paper.' },
      { title: 'A wrong drop is okay', what: 'In shift 2 glass arrives. If a glass bottle is dropped into the plastic pod, the warning lamp flashes red, the bottle bounces back to the belt, and you are told where it belongs.', how: 'Glass can look like plastic, but it is heavier and breaks, so it is remelted separately. Look carefully, and fix a mistake using the hint.' },
      { title: 'Free lab & carbon footprint', what: 'In the "Free lab" you can choose any of the 10 scraps and watch each transformation. "Carbon" compares the energy of recycling with making things from new material using illustrative bars.', how: 'Recycling aluminum cans, for example, needs only about 5% of the energy of making new aluminum. Switch materials to see which saves the most, then start your own shift!' },
    ],
  },
};
const T = () => I18N[lang] || I18N.zh;
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const els = {
  scene: $('#scene'), nogl: $('#nogl'),
  demoBtn: $('#demoBtn'), panelToggleBtn: $('#panelToggleBtn'), panelCloseBtn: $('#panelCloseBtn'), sidePanel: $('#sidePanel'),
  soundBtn: $('#soundBtn'), themeBtn: $('#themeBtn'), langBtn: $('#langBtn'),
  hudMode: $('#hudMode'), hudScrap: $('#hudScrap'), hudProgress: $('#hudProgress'),
  camPresets: $('#camPresets'), modeStrip: $('#modeStrip'),
  missionLabel: $('#missionLabel'), missionTitle: $('#missionTitle'), feedback: $('#feedback'), lessonText: $('#lessonText'), resetBtn: $('#resetBtn'),
  shiftCard: $('#shiftCard'), shiftNav: $('#shiftNav'),
  scrapCard: $('#scrapCard'), scrapBtn: $('#scrapBtn'), scrapIcon: $('#scrapIcon'), scrapName: $('#scrapName'), scrapTag: $('#scrapTag'), scrapHold: $('#scrapHold'),
  progressText: $('#progressText'), queueRow: $('#queueRow'),
  freeCard: $('#freeCard'), freeGrid: $('#freeGrid'),
  podCard: $('#podCard'), podGrid: $('#podGrid'),
  carbonCard: $('#carbonCard'), carbonMats: $('#carbonMats'), carbonCount: $('#carbonCount'), carbonCountVal: $('#carbonCountVal'), carbonBars: $('#carbonBars'), carbonInsight: $('#carbonInsight'),
  codexCard: $('#codexCard'), codexList: $('#codexList'), codexCount: $('#codexCount'),
  hintBtn: $('#hintBtn'), replayTransformBtn: $('#replayTransformBtn'),
  modal: $('#modal'), modalKicker: $('#modalKicker'), modalTitle: $('#modalTitle'), modalText: $('#modalText'), winStars: $('#winStars'), nextShiftBtn: $('#nextShiftBtn'), playAgainBtn: $('#playAgainBtn'),
  demoCard: $('#demoCard'), demoBadge: $('#demoBadge'), demoProgress: $('#demoProgress'), demoTitle: $('#demoTitle'),
  demoWhat: $('#demoWhat'), demoHow: $('#demoHow'), demoPrevBtn: $('#demoPrevBtn'), demoNextBtn: $('#demoNextBtn'), demoCloseBtn: $('#demoCloseBtn'),
  camHint: $('#camHint'),
};

/* ================= State ================= */
let state = createState(readJSON(SAVE_KEY));
let held = false;
let feedback = { text: '', kind: '' };
let lesson = '';
let modalKind = null; // 'shift' | 'all'
const demo = { active: false, step: 0, autoAdvance: true, timerId: null, saved: null };
let modalTimer = 0;

function persist() {
  if (demo.active) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(serialize(state))); } catch { /* ignore */ }
}

/* ================= Audio ================= */
let audioContext = null;
function ac() {
  if (!soundOn) return null;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioContext ||= new AC();
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    return audioContext;
  } catch { return null; }
}
function tone(frequency, duration = 0.12, delay = 0, type = 'sine', gainValue = 0.06, endFrequency = null) {
  const context = ac();
  if (!context) return;
  const o = context.createOscillator();
  const g = context.createGain();
  const start = context.currentTime + delay;
  o.type = type;
  o.frequency.setValueAtTime(frequency, start);
  if (endFrequency) o.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
  g.gain.setValueAtTime(gainValue, start);
  g.gain.exponentialRampToValueAtTime(0.001, start + duration);
  o.connect(g).connect(context.destination);
  o.start(start);
  o.stop(start + duration + 0.03);
}
function playSound(kind) {
  if (!soundOn) return;
  if (kind === 'tap') tone(520, 0.08, 0, 'triangle', 0.03);
  else if (kind === 'pick') { tone(480, 0.07, 0, 'sine', 0.035); tone(640, 0.09, 0.04, 'triangle', 0.03); }
  else if (kind === 'good') { tone(523, 0.11, 0, 'sine', 0.05); tone(659, 0.13, 0.08, 'sine', 0.045); tone(784, 0.16, 0.15, 'triangle', 0.04); }
  else if (kind === 'bad') { tone(210, 0.14, 0, 'sawtooth', 0.03); tone(160, 0.16, 0.05, 'triangle', 0.025); }
  else if (kind === 'transform') { tone(392, 0.1, 0, 'sine', 0.04); tone(523, 0.12, 0.08, 'triangle', 0.04); tone(784, 0.16, 0.18, 'sine', 0.035); tone(1046, 0.22, 0.3, 'sine', 0.03); }
  else if (kind === 'win') [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, i * 0.09, 'sine', 0.045));
}

/* ================= Three.js core ================= */
let renderer = null, scene = null, camera = null, controls = null;
let webglReady = false, isSoftwareGL = false, rafId = null, lastFrameTime = 0;
let hemi = null, keyLight = null, rimLight = null, skyLight = null;
const groups = { env: new THREE.Group(), belt: new THREE.Group(), pods: new THREE.Group(), machines: new THREE.Group(), stage: new THREE.Group(), carbon: new THREE.Group(), fx: new THREE.Group() };
const anims = [];
let sceneClock = 0;
let beltTexture = null;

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
        mats.forEach((m) => { if (m.map && !m.userData.keepMap) m.map.dispose(); m.dispose(); });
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
const brushed = (color = 0xb9c2c9, o = {}) => std(color, { roughness: 0.34, metalness: 0.82, ...o });
const rbox = (w, h, d, r = 0.06, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, r);
function mesh(geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; }

function labelSprite(text, opt = {}) {
  const dark = theme === 'dark';
  const bg = opt.bg || (dark ? 'rgba(14,26,24,0.9)' : 'rgba(252,255,252,0.94)');
  const fg = opt.fg || (dark ? '#8fe0b8' : '#176b45');
  const border = opt.border || (dark ? '#4ccb8e' : '#2a9d66');
  const W = opt.w || 440;
  const H = opt.h || 120;
  const tex = makeCanvasTexture((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = bg; ctx.strokeStyle = border; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(8, 8, w - 16, h - 16, 26); ctx.fill(); ctx.stroke();
    ctx.fillStyle = fg;
    let fs = opt.fs || 54;
    ctx.font = '700 ' + fs + 'px -apple-system, "PingFang SC", sans-serif';
    while (ctx.measureText(text).width > w - 50 && fs > 18) { fs -= 2; ctx.font = '700 ' + fs + 'px -apple-system, "PingFang SC", sans-serif'; }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 2);
  }, W, H);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  const k = opt.scale || 1;
  s.scale.set(2.3 * (W / 440) * k, 0.63 * (H / 120) * k, 1);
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
  camera = new THREE.PerspectiveCamera(narrow ? 58 : 42, window.innerWidth / window.innerHeight, 0.1, 300);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 4;
  controls.maxDistance = 40;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.addEventListener('change', wakeScene);
  controls.addEventListener('start', () => { camAnim.active = false; });

  hemi = new THREE.HemisphereLight(0xf2fbff, 0x7d8a78, 1.0);
  scene.add(hemi);
  keyLight = new THREE.DirectionalLight(0xfff6e6, 1.8);
  keyLight.position.set(6, 13, 9);
  scene.add(keyLight);
  rimLight = new THREE.DirectionalLight(0xcfe8ff, 0.5);
  rimLight.position.set(-9, 7, -6);
  scene.add(rimLight);
  skyLight = new THREE.PointLight(0xdfffe9, 10, 22, 1.4);
  skyLight.position.set(0, 8, 2);
  scene.add(skyLight);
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

const PALETTE = {
  light: { wall: 0xe9f1ea, wallTrim: 0x9cc3ab, floor: 0xd9d3c4, floorLine: 0xc7c0ae, wood: 0xc79a66, woodDark: 0x8f6538, steel: 0xb9c2c9, sky: 0xbfe3f2 },
  dark: { wall: 0x1f2a33, wallTrim: 0x34504a, floor: 0x3a414b, floorLine: 0x30363f, wood: 0x7a5a38, woodDark: 0x4e3822, steel: 0x7d8790, sky: 0x1b2e44 },
};
const P = () => PALETTE[theme === 'dark' ? 'dark' : 'light'];

const MAT_COLORS = {
  plastic: { main: 0x2f7fd6, dark: 0x1f5aa0, light: 0x8fc0f2 },
  metal: { main: 0x8b97a3, dark: 0x5d6873, light: 0xd3dbe2 },
  paper: { main: 0xd9a441, dark: 0xa4771f, light: 0xf1d28a },
  glass: { main: 0x2fa36b, dark: 0x1d7349, light: 0x8fd9b3 },
  organic: { main: 0x8a5a34, dark: 0x5e3b1f, light: 0xc99a6e },
};

function applyTheme3D() {
  if (!webglReady) return;
  const dark = theme === 'dark';
  scene.background = new THREE.Color(dark ? 0x16202c : 0xdcefe6);
  scene.fog = new THREE.Fog(dark ? 0x16202c : 0xdcefe6, 38, 85);
  hemi.intensity = dark ? 0.8 : 1.0;
  keyLight.intensity = dark ? 1.3 : 1.8;
  skyLight.intensity = dark ? 6 : 10;
  buildEnvironment();
  buildMachines();
  envKey = '';
}

/* ---------- textures ---------- */
function tileTexture(base, line) {
  const tex = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#' + base.toString(16).padStart(6, '0');
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#' + line.toString(16).padStart(6, '0');
    ctx.lineWidth = 4;
    for (let i = 0; i <= 4; i += 1) {
      ctx.beginPath(); ctx.moveTo((i * w) / 4, 0); ctx.lineTo((i * w) / 4, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, (i * h) / 4); ctx.lineTo(w, (i * h) / 4); ctx.stroke();
    }
    for (let i = 0; i < 900; i += 1) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.035)';
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  }, 512, 512);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 6);
  return tex;
}
function woodTexture(base, dark) {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#' + base.toString(16).padStart(6, '0');
    ctx.fillRect(0, 0, w, h);
    const dk = '#' + dark.toString(16).padStart(6, '0');
    for (let r = 0; r < 6; r += 1) {
      const y = (r * h) / 6;
      ctx.fillStyle = r % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect(0, y, w, h / 6);
      ctx.strokeStyle = 'rgba(60,30,10,0.28)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    ctx.strokeStyle = dk; ctx.globalAlpha = 0.18;
    for (let g = 0; g < 40; g += 1) {
      const gy = Math.random() * h;
      ctx.beginPath(); ctx.moveTo(0, gy);
      ctx.bezierCurveTo(w * 0.3, gy + 6, w * 0.6, gy - 6, w, gy + 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }, 512, 512);
}
function beltTex() {
  const tex = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#2f3439'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i += 1) {
      const x = (i * w) / 8;
      ctx.fillStyle = i % 2 ? '#343a40' : '#2b3035';
      ctx.fillRect(x, 0, w / 8, h);
      ctx.fillStyle = '#4a8f6a';
      ctx.beginPath();
      ctx.moveTo(x + 18, h * 0.32); ctx.lineTo(x + 44, h * 0.5); ctx.lineTo(x + 18, h * 0.68); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < 300; i += 1) ctx.fillRect(Math.random() * w, Math.random() * h, 2, 1);
  }, 512, 128);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 1);
  return tex;
}
function brushedTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#c3cbd1'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i += 1) {
      const y = Math.random() * h;
      ctx.strokeStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.18)' : 'rgba(60,70,80,0.12)';
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y + (Math.random() - 0.5) * 2); ctx.stroke();
    }
  }, 256, 256);
}

/* ---------- environment: bright eco workshop ---------- */
function buildEnvironment() {
  disposeGroup(groups.env);
  const p = P();
  const dark = theme === 'dark';
  const floor = mesh(new THREE.PlaneGeometry(60, 44), std(0xffffff, { map: tileTexture(p.floor, p.floorLine), roughness: 0.55 }), 0, 0, 0);
  floor.rotation.x = -Math.PI / 2;
  groups.env.add(floor);
  // green lane markings
  const lane = mesh(new THREE.PlaneGeometry(26, 0.12), std(0x3fae74, { roughness: 0.7 }), -1, 0.01, 6.6);
  lane.rotation.x = -Math.PI / 2;
  groups.env.add(lane);

  const wallMat = std(p.wall, { roughness: 0.9 });
  groups.env.add(mesh(new THREE.BoxGeometry(40, 14, 0.5), wallMat, 0, 7, -12.2));
  const leftWall = mesh(new THREE.BoxGeometry(0.5, 14, 30), wallMat, -15.5, 7, 2);
  groups.env.add(leftWall);
  groups.env.add(mesh(new THREE.BoxGeometry(40, 0.5, 0.2), std(p.wallTrim, { roughness: 0.6 }), 0, 1.1, -11.9));
  groups.env.add(mesh(new THREE.BoxGeometry(40, 0.3, 0.25), std(0xffffff, { roughness: 0.5 }), 0, 13.4, -11.9));

  // big windows with sky & trees
  const winTex = makeCanvasTexture((ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    if (dark) { g.addColorStop(0, '#16283f'); g.addColorStop(1, '#27405a'); } else { g.addColorStop(0, '#9fd4f2'); g.addColorStop(1, '#e3f4fb'); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = dark ? '#e6ecf5' : '#fff7d6';
    ctx.beginPath(); ctx.arc(w * 0.78, h * 0.24, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = dark ? 'rgba(220,230,245,0.18)' : 'rgba(255,255,255,0.85)';
    [[0.2, 0.3], [0.5, 0.2]].forEach(([cx, cy]) => { ctx.beginPath(); ctx.ellipse(cx * w, cy * h, 46, 16, 0, 0, Math.PI * 2); ctx.fill(); });
    ctx.fillStyle = dark ? '#1e3b2c' : '#6fb37f';
    ctx.fillRect(0, h * 0.78, w, h * 0.22);
    for (let i = 0; i < 7; i += 1) {
      const x = 20 + i * (w / 6.5);
      ctx.fillStyle = dark ? '#244a35' : '#4f9a66';
      ctx.beginPath(); ctx.moveTo(x, h * 0.82); ctx.lineTo(x - 26, h * 0.82); ctx.lineTo(x - 13, h * 0.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6b4a2c'; ctx.fillRect(x - 16, h * 0.8, 6, h * 0.08);
    }
  }, 512, 320);
  const frameMat = std(0xf4f6f5, { roughness: 0.4, metalness: 0.2 });
  [-9.2, 9.2].forEach((x) => {
    groups.env.add(mesh(rbox(6.6, 4.6, 0.25, 0.08), frameMat, x, 8.6, -11.9));
    groups.env.add(mesh(new THREE.PlaneGeometry(6.1, 4.1), new THREE.MeshBasicMaterial({ map: winTex }), x, 8.6, -11.75));
    groups.env.add(mesh(new THREE.BoxGeometry(0.1, 4.1, 0.06), frameMat, x, 8.6, -11.72));
    groups.env.add(mesh(new THREE.BoxGeometry(6.1, 0.1, 0.06), frameMat, x, 8.6, -11.72));
    groups.env.add(mesh(rbox(7.0, 0.18, 0.5, 0.04), frameMat, x, 6.2, -11.7));
  });
  // central recycling emblem sign
  const signTex = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = dark ? '#16332a' : '#f6fbf7'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#2a9d66'; ctx.lineWidth = 14; ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.font = '190px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('♻️', w * 0.2, h * 0.52);
    ctx.fillStyle = dark ? '#9fe3c0' : '#176b45';
    ctx.font = '700 92px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(lang === 'zh' ? '再生工坊' : 'RECYCLE LAB', w * 0.6, h * 0.42);
    ctx.font = '600 46px -apple-system, "PingFang SC", sans-serif';
    ctx.fillStyle = dark ? '#7fb79a' : '#4b8a6a';
    ctx.fillText(lang === 'zh' ? '按材料分拣 · 让废品变身' : 'Sort by material · Transform', w * 0.6, h * 0.7);
  }, 768, 300);
  groups.env.add(mesh(rbox(6.4, 2.5, 0.2, 0.08), std(0xffffff, { roughness: 0.5 }), 0, 9.0, -11.9));
  groups.env.add(mesh(new THREE.PlaneGeometry(6.2, 2.35), new THREE.MeshBasicMaterial({ map: signTex }), 0, 9.0, -11.78));

  // ceiling light bars
  [-6, 0, 6].forEach((x) => {
    groups.env.add(mesh(new THREE.BoxGeometry(4.2, 0.12, 0.5), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: dark ? 0xbfd8ff : 0xfff8e6, emissiveIntensity: dark ? 0.9 : 0.6 }), x, 12.6, -3));
  });

  // potted plants
  [[-13.2, -9.5], [13.6, -9.2], [13.8, 5.6]].forEach(([x, z]) => {
    const pot = mesh(new THREE.CylinderGeometry(0.55, 0.42, 0.9, 20), std(0xd9d2c5, { roughness: 0.7 }), x, 0.45, z);
    groups.env.add(pot);
    groups.env.add(mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 20), std(0x3a2a1c), x, 0.9, z));
    for (let i = 0; i < 7; i += 1) {
      const leaf = mesh(new THREE.SphereGeometry(0.42, 12, 10), std(i % 2 ? 0x3f9a55 : 0x57b56a, { roughness: 0.6 }), x + Math.cos(i * 0.9) * 0.35, 1.5 + (i % 3) * 0.35, z + Math.sin(i * 0.9) * 0.35);
      leaf.scale.set(0.7, 1.5, 0.35);
      leaf.rotation.z = Math.cos(i) * 0.6;
      leaf.rotation.y = i;
      groups.env.add(leaf);
    }
  });

  // compressed bales of sorted recyclables stacked on the left wall
  const baleAt = (x, y, z, c, ry = 0) => {
    const b = new THREE.Group();
    b.position.set(x, y, z); b.rotation.y = ry;
    b.add(mesh(rbox(1.6, 1.05, 1.15, 0.1), std(c, { roughness: 0.88 }), 0, 0, 0));
    for (let i = 0; i < 9; i += 1) b.add(mesh(new THREE.BoxGeometry(1.62, 0.012, 1.17), std(c, { roughness: 0.95 }), 0, -0.44 + i * 0.11, 0));
    [-0.45, 0.45].forEach((dx) => b.add(mesh(new THREE.BoxGeometry(0.07, 1.08, 1.18), std(0x3d6b52, { roughness: 0.6, metalness: 0.3 }), dx, 0, 0)));
    groups.env.add(b);
  };
  baleAt(-13.6, 0.53, -6.6, 0xd9a441);
  baleAt(-13.6, 0.53, -5.3, 0x3d7fc4, 0.04);
  baleAt(-13.6, 1.58, -5.95, 0xb8c1c8, -0.03);
}


/* ---------- scrap item models (procedural) ---------- */
function lathe(points, mat, seg = 32) {
  return new THREE.Mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), seg), mat);
}
function ridges(group, radius, y0, count, h, mat) {
  for (let i = 0; i < count; i += 1) {
    const t = mesh(new THREE.TorusGeometry(radius, 0.012, 6, 28), mat, 0, y0 + i * h, 0);
    t.rotation.x = Math.PI / 2;
    group.add(t);
  }
}
function plasticGlass(color, opacity = 0.55) {
  return new THREE.MeshPhysicalMaterial({ color, transparent: true, opacity, roughness: 0.12, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.15, side: THREE.DoubleSide });
}

function makeBottle() {
  const g = new THREE.Group();
  const body = lathe([[0, 0], [0.3, 0], [0.36, 0.05], [0.37, 0.2], [0.34, 0.32], [0.37, 0.46], [0.37, 1.05], [0.34, 1.2], [0.22, 1.36], [0.13, 1.44], [0.12, 1.58], [0, 1.58]], plasticGlass(0xbfe6f5, 0.5));
  g.add(body);
  const water = lathe([[0, 0.02], [0.34, 0.02], [0.34, 0.62], [0, 0.62]], plasticGlass(0x8fd0ee, 0.45), 28);
  g.add(water);
  const label = mesh(new THREE.CylinderGeometry(0.378, 0.378, 0.42, 32, 1, true), std(0x2f9e6b, { roughness: 0.5, side: THREE.DoubleSide }), 0, 0.76, 0);
  g.add(label);
  const band = mesh(new THREE.CylinderGeometry(0.381, 0.381, 0.06, 32, 1, true), std(0xf4f7f2, { side: THREE.DoubleSide }), 0, 0.76, 0);
  g.add(band);
  const cap = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.2, 24), std(0x2b6fd1, { roughness: 0.4 }), 0, 1.66, 0);
  g.add(cap);
  ridges(g, 0.152, 1.6, 4, 0.04, std(0x245fb8));
  const ring = mesh(new THREE.TorusGeometry(0.135, 0.02, 6, 24), std(0x2b6fd1), 0, 1.55, 0);
  ring.rotation.x = Math.PI / 2; g.add(ring);
  g.userData.height = 1.8;
  return g;
}
function makeCap() {
  const g = new THREE.Group();
  const cap = mesh(new THREE.CylinderGeometry(0.34, 0.35, 0.26, 28), std(0x2b6fd1, { roughness: 0.38 }), 0, 0.13, 0);
  g.add(cap);
  g.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 28), std(0x3d82e0, { roughness: 0.35 }), 0, 0.27, 0));
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    const rib = mesh(new THREE.BoxGeometry(0.03, 0.22, 0.03), std(0x245fb8, { roughness: 0.45 }), Math.cos(a) * 0.35, 0.13, Math.sin(a) * 0.35);
    rib.rotation.y = -a;
    g.add(rib);
  }
  const tri = mesh(new THREE.TorusGeometry(0.12, 0.018, 6, 3), std(0xd8ecff), 0, 0.285, 0);
  tri.rotation.x = Math.PI / 2; g.add(tri);
  g.userData.height = 0.3;
  return g;
}
function makeCan() {
  const g = new THREE.Group();
  const alu = brushed(0xd5dbe0, { roughness: 0.28 });
  g.add(mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.86, 32), std(0xc8352e, { roughness: 0.32, metalness: 0.6 }), 0, 0.5, 0));
  const stripe = mesh(new THREE.CylinderGeometry(0.363, 0.363, 0.22, 32, 1, true), std(0xf4f1e8, { roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide }), 0, 0.52, 0);
  g.add(stripe);
  g.add(mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.1, 32), alu, 0, 0.98, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.02, 32), brushed(0xb8c0c6), 0, 1.035, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.36, 0.31, 0.08, 32), alu, 0, 0.04, 0));
  const tab = mesh(rbox(0.1, 0.02, 0.26, 0.01), brushed(0xc9d0d5), 0.05, 1.05, 0);
  g.add(tab);
  const rivet = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 10), brushed(0xaab3ba), 0, 1.05, 0);
  g.add(rivet);
  // dent
  const dent = mesh(new THREE.SphereGeometry(0.16, 12, 8), std(0xa92a25, { roughness: 0.35, metalness: 0.6 }), 0.3, 0.3, 0.18);
  dent.scale.set(0.35, 1, 1); g.add(dent);
  g.userData.height = 1.06;
  return g;
}
function makeFoil() {
  const g = new THREE.Group();
  const foil = brushed(0xd8dde1, { roughness: 0.3, side: THREE.DoubleSide });
  const tray = mesh(rbox(1.25, 0.22, 0.9, 0.06), foil, 0, 0.11, 0);
  g.add(tray);
  const inner = mesh(rbox(1.08, 0.16, 0.74, 0.05), brushed(0xb9c1c7, { roughness: 0.36 }), 0, 0.16, 0);
  g.add(inner);
  const rim = mesh(rbox(1.4, 0.04, 1.04, 0.02), brushed(0xe4e8eb, { roughness: 0.25 }), 0, 0.22, 0);
  g.add(rim);
  for (let i = 0; i < 5; i += 1) {
    const rib = mesh(new THREE.BoxGeometry(0.02, 0.2, 0.92), brushed(0xc9d0d5), -0.5 + i * 0.25, 0.11, 0);
    g.add(rib);
  }
  const crumple = mesh(new THREE.SphereGeometry(0.12, 8, 6), brushed(0xcfd5d9), 0.45, 0.26, 0.3);
  crumple.scale.set(1.4, 0.5, 1); g.add(crumple);
  g.userData.height = 0.3;
  return g;
}
function paperTexture(tone = '#f3efe3') {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = tone; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(w * 0.08, h * 0.08, w * 0.84, h * 0.1);
    ctx.fillStyle = '#f3efe3'; ctx.fillRect(w * 0.1, h * 0.1, w * 0.3, h * 0.06);
    for (let c = 0; c < 3; c += 1) {
      const x = w * (0.08 + c * 0.29);
      ctx.fillStyle = '#8a8a86';
      if (c === 1) ctx.fillRect(x, h * 0.24, w * 0.25, h * 0.2);
      for (let l = 0; l < 9; l += 1) {
        const y = h * (0.24 + l * 0.075) + (c === 1 && l < 3 ? h * 0.22 : 0);
        if (y > h * 0.94) break;
        ctx.fillStyle = l % 3 === 0 ? '#3a3a3a' : '#6b6b68';
        ctx.fillRect(x, y, w * (0.2 + ((l * 7 + c) % 5) * 0.01), h * 0.018);
      }
    }
  }, 256, 320);
}
function makeNewspaper() {
  const g = new THREE.Group();
  const tex = paperTexture();
  const sheet = mesh(rbox(1.3, 0.035, 0.95, 0.01), std(0xffffff, { map: tex, roughness: 0.9 }), 0, 0.02, 0);
  g.add(sheet);
  const fold = mesh(rbox(1.3, 0.03, 0.46, 0.01), std(0xe9e4d6, { roughness: 0.9 }), 0, 0.055, -0.24);
  fold.rotation.x = -0.04; g.add(fold);
  const roll = mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.1, 20), std(0xf1ecdf, { roughness: 0.9 }), 0.1, 0.17, 0.3);
  roll.rotation.z = Math.PI / 2; roll.rotation.y = 0.2; g.add(roll);
  const band = mesh(new THREE.TorusGeometry(0.135, 0.018, 6, 20), std(0xc94b3f), 0.1, 0.17, 0.3);
  band.rotation.y = Math.PI / 2 + 0.2; g.add(band);
  g.userData.height = 0.32;
  return g;
}
function cardboardTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#c69a63'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i += 1) {
      ctx.strokeStyle = i % 2 ? 'rgba(120,80,40,0.12)' : 'rgba(255,230,190,0.12)';
      const y = Math.random() * h; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    ctx.fillStyle = '#3d6b8f'; ctx.fillRect(w * 0.35, h * 0.36, w * 0.3, h * 0.28);
    ctx.fillStyle = '#ffffff'; ctx.font = '700 34px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('♻', w * 0.5, h * 0.56);
    ctx.strokeStyle = 'rgba(90,60,30,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(w * 0.5, 0); ctx.lineTo(w * 0.5, h); ctx.stroke();
  }, 256, 256);
}
function makeCarton() {
  const g = new THREE.Group();
  const mat = std(0xffffff, { map: cardboardTexture(), roughness: 0.92 });
  g.add(mesh(rbox(1.1, 0.8, 0.85, 0.03), mat, 0, 0.4, 0));
  const flapL = mesh(new THREE.BoxGeometry(0.52, 0.03, 0.85), std(0xc9a06c, { roughness: 0.92 }), -0.3, 0.86, 0);
  flapL.rotation.z = 0.55; g.add(flapL);
  const flapR = mesh(new THREE.BoxGeometry(0.52, 0.03, 0.85), std(0xbe945f, { roughness: 0.92 }), 0.3, 0.86, 0);
  flapR.rotation.z = -0.55; g.add(flapR);
  const tape = mesh(new THREE.BoxGeometry(0.16, 0.01, 0.86), std(0xe8d6a8, { roughness: 0.4, transparent: true, opacity: 0.85 }), 0, 0.806, 0);
  g.add(tape);
  g.userData.height = 1.0;
  return g;
}
function makeJar() {
  const g = new THREE.Group();
  const glass = plasticGlass(0xcfeee0, 0.42);
  g.add(lathe([[0, 0], [0.36, 0], [0.42, 0.06], [0.43, 0.8], [0.4, 0.9], [0.33, 0.95], [0.33, 1.05], [0, 1.05]], glass));
  g.add(mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.16, 32), std(0xd2a23a, { roughness: 0.35, metalness: 0.7 }), 0, 1.1, 0));
  ridges(g, 0.362, 1.05, 3, 0.05, std(0xb88a2a, { metalness: 0.7, roughness: 0.35 }));
  const jam = lathe([[0, 0.03], [0.39, 0.03], [0.39, 0.5], [0, 0.5]], std(0xb5303a, { roughness: 0.3 }), 28);
  g.add(jam);
  const lbl = mesh(new THREE.CylinderGeometry(0.435, 0.435, 0.26, 32, 1, true), std(0xf6efdc, { roughness: 0.8, side: THREE.DoubleSide }), 0, 0.32, 0);
  g.add(lbl);
  g.userData.height = 1.2;
  return g;
}
function makeGlassBottle() {
  const g = new THREE.Group();
  const glass = plasticGlass(0x2f8f55, 0.62);
  g.add(lathe([[0, 0], [0.3, 0], [0.35, 0.05], [0.35, 0.95], [0.32, 1.12], [0.16, 1.36], [0.11, 1.5], [0.11, 1.82], [0.13, 1.86], [0, 1.86]], glass));
  g.add(mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.12, 24), std(0xd2a23a, { roughness: 0.35, metalness: 0.75 }), 0, 1.88, 0));
  const lbl = mesh(new THREE.CylinderGeometry(0.355, 0.355, 0.4, 32, 1, true), std(0xf3ead2, { roughness: 0.8, side: THREE.DoubleSide }), 0, 0.52, 0);
  g.add(lbl);
  const stripe = mesh(new THREE.CylinderGeometry(0.357, 0.357, 0.05, 32, 1, true), std(0xb5303a, { side: THREE.DoubleSide }), 0, 0.52, 0);
  g.add(stripe);
  g.userData.height = 1.95;
  return g;
}
function makeBanana() {
  const g = new THREE.Group();
  const yellow = std(0xf4cf3a, { roughness: 0.5, side: THREE.DoubleSide });
  const inner = std(0xf9f0cc, { roughness: 0.8, side: THREE.DoubleSide });
  const brown = std(0x8a6a2a, { roughness: 0.8 });
  // three peeled strips curling outward from the stem
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const strip = new THREE.Group();
    strip.rotation.y = a;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.62, 0), new THREE.Vector3(0, 0.42, 0.16), new THREE.Vector3(0, 0.2, 0.42),
      new THREE.Vector3(0, 0.08, 0.72), new THREE.Vector3(0, 0.1, 0.98),
    ]);
    const peel = mesh(new THREE.TubeGeometry(curve, 20, 0.13, 8, false), yellow);
    peel.scale.set(1.25, 0.55, 1);
    strip.add(peel);
    const lining = mesh(new THREE.TubeGeometry(curve, 20, 0.1, 8, false), inner);
    lining.scale.set(1.2, 0.4, 1);
    lining.position.y = 0.035;
    strip.add(lining);
    const tip = mesh(new THREE.SphereGeometry(0.06, 8, 6), brown, 0, 0.1, 1.0);
    strip.add(tip);
    g.add(strip);
  }
  const stem = mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.34, 10), brown, 0, 0.78, 0);
  stem.rotation.z = 0.15;
  g.add(stem);
  g.userData.height = 0.95;
  return g;
}
function makeLeaves() {
  const g = new THREE.Group();
  const greens = [0x4caf50, 0x6cc06a, 0x3d9445, 0x86c95a];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const leaf = mesh(new THREE.SphereGeometry(0.42, 14, 10), std(greens[i % 4], { roughness: 0.6 }), Math.cos(a) * 0.32, 0.08 + (i % 3) * 0.05, Math.sin(a) * 0.28);
    leaf.scale.set(1.25, 0.12, 0.7);
    leaf.rotation.y = -a;
    leaf.rotation.z = Math.sin(i * 1.7) * 0.25;
    g.add(leaf);
    const vein = mesh(new THREE.BoxGeometry(0.9, 0.02, 0.025), std(0xd6efb0, { roughness: 0.7 }), Math.cos(a) * 0.32, 0.13 + (i % 3) * 0.05, Math.sin(a) * 0.28);
    vein.rotation.y = -a; g.add(vein);
  }
  const core = mesh(new THREE.SphereGeometry(0.16, 10, 8), std(0xe8f0c8, { roughness: 0.7 }), 0, 0.1, 0);
  core.scale.y = 0.6; g.add(core);
  g.userData.height = 0.35;
  return g;
}
const ITEM_BUILDERS = {
  bottle: makeBottle, cap: makeCap, can: makeCan, foil: makeFoil, newspaper: makeNewspaper,
  carton: makeCarton, jar: makeJar, glassBottle: makeGlassBottle, banana: makeBanana, leaves: makeLeaves,
};
function makeItemModel(id) {
  const g = (ITEM_BUILDERS[id] || makeBottle)();
  g.traverse((o) => { if (o.isMesh) o.userData.item = id; });
  g.userData.item = id;
  return g;
}

/* ---------- product models on the transform stage ---------- */
function makeJacket() {
  const g = new THREE.Group();
  const fleece = std(0x3f8f6b, { roughness: 0.95 });
  const fleeceDark = std(0x2f7255, { roughness: 0.95 });
  g.add(mesh(rbox(1.25, 1.45, 0.42, 0.14), fleece, 0, 1.05, 0));
  [-1, 1].forEach((s) => {
    const sleeve = mesh(new THREE.CapsuleGeometry(0.22, 0.95, 6, 14), fleece, s * 0.82, 1.1, 0);
    sleeve.rotation.z = s * 0.42; g.add(sleeve);
    const cuff = mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.14, 14), fleeceDark, s * 1.06, 0.55, 0);
    cuff.rotation.z = s * 0.42; g.add(cuff);
    const pocket = mesh(rbox(0.34, 0.3, 0.04, 0.04), fleeceDark, s * 0.32, 0.62, 0.22);
    g.add(pocket);
  });
  g.add(mesh(rbox(1.28, 0.14, 0.45, 0.05), fleeceDark, 0, 0.36, 0));
  const collar = mesh(new THREE.TorusGeometry(0.3, 0.09, 10, 24, Math.PI), fleeceDark, 0, 1.76, 0.02);
  collar.rotation.z = Math.PI; g.add(collar);
  g.add(mesh(new THREE.BoxGeometry(0.05, 1.3, 0.03), std(0xd9d3c4, { metalness: 0.4, roughness: 0.4 }), 0, 1.02, 0.22));
  for (let i = 0; i < 5; i += 1) g.add(mesh(new THREE.BoxGeometry(0.09, 0.03, 0.02), brushed(0xc0c7cc), 0, 0.5 + i * 0.26, 0.235));
  const hanger = mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 20, Math.PI * 1.4), brushed(0xb0b8be), 0, 2.12, 0);
  g.add(hanger);
  return g;
}
function makeBike() {
  const g = new THREE.Group();
  const frame = std(0xd0453a, { roughness: 0.3, metalness: 0.55 });
  const tube = (a, b, r = 0.055) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const len = va.distanceTo(vb);
    const m = mesh(new THREE.CylinderGeometry(r, r, len, 12), frame);
    m.position.copy(va).add(vb).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
    g.add(m);
    return m;
  };
  const rear = [-1.05, 0.62], front = [1.1, 0.62], bb = [-0.15, 0.6], seat = [-0.45, 1.55], head = [0.72, 1.5];
  tube(bb, seat); tube(seat, head, 0.05); tube(bb, head); tube(rear, bb, 0.045); tube(rear, seat, 0.04); tube(head, front, 0.045);
  [rear, front].forEach(([x, y]) => {
    const tire = mesh(new THREE.TorusGeometry(0.58, 0.07, 10, 36), std(0x22262a, { roughness: 0.8 }), x, y, 0);
    g.add(tire);
    const rim = mesh(new THREE.TorusGeometry(0.5, 0.025, 8, 36), brushed(0xd0d6da), x, y, 0);
    g.add(rim);
    for (let i = 0; i < 10; i += 1) {
      const sp = mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.0, 4), brushed(0xc0c6cb), x, y, 0);
      sp.rotation.z = (i / 10) * Math.PI; g.add(sp);
    }
    g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 10), brushed(0x9aa3aa), x, y, 0).rotateX(Math.PI / 2));
  });
  g.add(mesh(rbox(0.42, 0.1, 0.2, 0.04), std(0x2b2f33, { roughness: 0.7 }), seat[0] - 0.05, seat[1] + 0.12, 0));
  tube([seat[0], seat[1], 0], [seat[0] - 0.03, seat[1] + 0.1, 0], 0.035);
  const bar = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), brushed(0x9aa3aa), head[0] + 0.05, head[1] + 0.18, 0);
  bar.rotation.x = Math.PI / 2; g.add(bar);
  tube([head[0], head[1], 0], [head[0] + 0.05, head[1] + 0.18, 0], 0.035);
  const crank = mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 20), brushed(0xaab2b8), bb[0], bb[1], 0.08);
  g.add(crank);
  return g;
}
function makeBook() {
  const g = new THREE.Group();
  const cover = std(0x3d7fc4, { roughness: 0.55 });
  const page = std(0xfbf7ea, { roughness: 0.9 });
  [-1, 1].forEach((s) => {
    const c = mesh(rbox(1.1, 0.06, 1.45, 0.02), cover, s * 0.55, 0.1, 0);
    c.rotation.z = -s * 0.08; g.add(c);
    const p = mesh(rbox(1.02, 0.12, 1.36, 0.02), page, s * 0.52, 0.19, 0);
    p.rotation.z = -s * 0.08; g.add(p);
    for (let i = 0; i < 3; i += 1) {
      const ln = mesh(new THREE.BoxGeometry(0.7, 0.005, 0.035), std(0x9aa3a8), s * 0.52, 0.255 + Math.abs(s) * 0.0, 0.3 + i * 0.12);
      ln.rotation.z = -s * 0.08; g.add(ln);
    }
  });
  const pic = mesh(new THREE.CircleGeometry(0.3, 24), std(0xf2b63d, { roughness: 0.7 }), -0.52, 0.262, -0.25);
  pic.rotation.x = -Math.PI / 2; pic.rotation.z = 0.08; g.add(pic);
  const hill = mesh(new THREE.ConeGeometry(0.22, 0.02, 3), std(0x4caf50), -0.42, 0.27, -0.2);
  g.add(hill);
  g.add(mesh(rbox(0.14, 0.2, 1.46, 0.04), cover, 0, 0.1, 0));
  return g;
}
function makeNewBottle() {
  const g = makeGlassBottle();
  g.traverse((o) => { if (o.isMesh && o.material.transparent) o.material = plasticGlass(0x6fc7e8, 0.5); });
  const ribbon = mesh(new THREE.TorusGeometry(0.16, 0.03, 8, 20), std(0xe05a7a, { roughness: 0.5 }), 0, 1.5, 0);
  ribbon.rotation.x = Math.PI / 2; g.add(ribbon);
  return g;
}
function makeSoil() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.95, 0.8, 0.7, 28), std(0xc26a3d, { roughness: 0.6 }), 0, 0.35, 0));
  g.add(mesh(new THREE.CylinderGeometry(1.02, 0.98, 0.16, 28), std(0xd27c4a, { roughness: 0.55 }), 0, 0.7, 0));
  const soil = mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.08, 28), std(0x3b2a1c, { roughness: 1 }), 0, 0.78, 0);
  g.add(soil);
  for (let i = 0; i < 14; i += 1) {
    const a = Math.random() * Math.PI * 2, r = Math.random() * 0.8;
    g.add(mesh(new THREE.DodecahedronGeometry(0.05 + Math.random() * 0.05), std(i % 2 ? 0x4a3524 : 0x2c1f14, { roughness: 1 }), Math.cos(a) * r, 0.83, Math.sin(a) * r));
  }
  const stem = mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.8, 8), std(0x4caf50, { roughness: 0.6 }), 0, 1.2, 0);
  g.add(stem);
  [-1, 1].forEach((s) => {
    const leaf = mesh(new THREE.SphereGeometry(0.28, 12, 8), std(s > 0 ? 0x6cc06a : 0x55b35a, { roughness: 0.55 }), s * 0.26, 1.45, 0);
    leaf.scale.set(1.2, 0.18, 0.6); leaf.rotation.z = s * 0.45; g.add(leaf);
  });
  const sprout = mesh(new THREE.SphereGeometry(0.1, 10, 8), std(0x8fd36a), 0, 1.62, 0);
  sprout.scale.set(0.7, 1.2, 0.7); g.add(sprout);
  return g;
}
const PRODUCT_BUILDERS = { plastic: makeJacket, metal: makeBike, paper: makeBook, glass: makeNewBottle, organic: makeSoil };


/* ---------- layout ---------- */
const POD_X = { plastic: -6.2, metal: -3.1, paper: 0, glass: 3.1, organic: 6.2 };
const POD_Z = -1.2;
const BELT_TOP = 1.02;
const BELT_Z = 3.9;
const ITEM_X = -2.2;
const STAGE_POS = new THREE.Vector3(-9.9, 0, -2.6);

/* ---------- conveyor ---------- */
const beltParts = { item: null, itemId: null, queue: [], rollers: [], glow: null, label: null, pickables: [] };
function buildBelt() {
  disposeGroup(groups.belt);
  beltParts.rollers = [];
  const steel = brushed(P().steel);
  const wood = std(0xffffff, { map: woodTexture(P().wood, P().woodDark), roughness: 0.7 });
  beltTexture = beltTex();
  const belt = mesh(new THREE.BoxGeometry(12.6, 0.1, 1.7), std(0xffffff, { map: beltTexture, roughness: 0.85 }), -6.0, BELT_TOP - 0.05, BELT_Z);
  groups.belt.add(belt);
  [-1, 1].forEach((s) => {
    groups.belt.add(mesh(rbox(12.8, 0.26, 0.12, 0.03), steel, -6.0, BELT_TOP + 0.02, BELT_Z + s * 0.92));
    groups.belt.add(mesh(rbox(12.8, 0.08, 0.2, 0.02), brushed(0x8d979f), -6.0, BELT_TOP - 0.2, BELT_Z + s * 0.9));
  });
  for (let x = -12.0; x <= 0.2; x += 1.2) {
    const roller = mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.66, 12), brushed(0xa7b0b7, { roughness: 0.3 }), x, BELT_TOP - 0.16, BELT_Z);
    roller.rotation.x = Math.PI / 2;
    groups.belt.add(roller);
    beltParts.rollers.push(roller);
  }
  [-11.6, -6.4, -1.0].forEach((x) => {
    [-1, 1].forEach((s) => {
      groups.belt.add(mesh(rbox(0.18, BELT_TOP - 0.2, 0.18, 0.03), steel, x, (BELT_TOP - 0.2) / 2, BELT_Z + s * 0.75));
      groups.belt.add(mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.06, 16), std(0x3a4046), x, 0.03, BELT_Z + s * 0.75));
    });
    groups.belt.add(mesh(new THREE.BoxGeometry(0.12, 0.1, 1.6), steel, x, 0.35, BELT_Z));
  });
  // wooden side table at the left end with a crate of incoming scraps
  groups.belt.add(mesh(rbox(2.2, 0.12, 2.2, 0.04), wood, -13.2, 1.0, BELT_Z - 0.2));
  [[-14.1, -0.1], [-12.3, -0.1], [-14.1, 0.7], [-12.3, 0.7]].forEach(([x, dz]) => groups.belt.add(mesh(new THREE.BoxGeometry(0.12, 1.0, 0.12), std(P().woodDark), x, 0.5, BELT_Z + dz - 0.2)));
  const crate = mesh(rbox(1.5, 0.7, 1.3, 0.04), std(0xffffff, { map: cardboardTexture(), roughness: 0.9 }), -13.2, 1.4, BELT_Z - 0.2);
  groups.belt.add(crate);
  // drive motor
  groups.belt.add(mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.6, 18), std(0x3f6f8f, { roughness: 0.45, metalness: 0.4 }), 0.55, BELT_TOP - 0.25, BELT_Z + 1.1).rotateX(Math.PI / 2));
  // item pad glow
  beltParts.glow = mesh(new THREE.RingGeometry(0.75, 0.95, 40), new THREE.MeshBasicMaterial({ color: 0x4ccb8e, transparent: true, opacity: 0.0, side: THREE.DoubleSide }), ITEM_X, BELT_TOP + 0.012, BELT_Z);
  beltParts.glow.rotation.x = -Math.PI / 2;
  groups.belt.add(beltParts.glow);
}

let itemAnim = null; // current flight animation owns the item mesh
function rebuildBeltItems(v) {
  if (beltParts.item) { groups.belt.remove(beltParts.item); }
  beltParts.queue.forEach((q) => groups.belt.remove(q));
  beltParts.queue = [];
  beltParts.pickables = [];
  if (beltParts.label) { groups.belt.remove(beltParts.label); beltParts.label = null; }
  beltParts.item = null;
  beltParts.itemId = v.item;
  if (v.item) {
    const m = makeItemModel(v.item);
    m.position.set(ITEM_X, BELT_TOP, BELT_Z);
    m.rotation.y = 0.35;
    groups.belt.add(m);
    beltParts.item = m;
    beltParts.pickables.push(m);
    const d = T();
    beltParts.label = labelSprite(ITEMS[v.item].icon + ' ' + d.items[v.item], { scale: 0.46 });
    beltParts.label.position.set(ITEM_X + 0.9, BELT_TOP + (m.userData.height || 1) + 0.3, BELT_Z + 0.2);
    groups.belt.add(beltParts.label);
  }
  const waiting = v.mode === 'shift' ? v.queue.slice(1, 4) : [];
  waiting.forEach((id, i) => {
    const m = makeItemModel(id);
    m.scale.setScalar(0.8);
    m.position.set(ITEM_X - 2.3 - i * 2.1, BELT_TOP, BELT_Z);
    m.rotation.y = -0.3 + i * 0.4;
    groups.belt.add(m);
    beltParts.queue.push(m);
  });
}

/* ---------- sorting pods ---------- */
const podParts = {};
const podPickables = [];
function badgeTexture(material) {
  const c = MAT_COLORS[material];
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#' + c.main.toString(16).padStart(6, '0');
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.roundRect(12, 12, w - 24, h - 24, 30); ctx.stroke();
    ctx.font = '150px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(MATERIAL_INFO[material].icon, w / 2, h * 0.4);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 70px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(T().materials[material].short, w / 2, h * 0.78);
  }, 256, 256);
}
function buildPods() {
  disposeGroup(groups.pods);
  podPickables.length = 0;
  MATERIALS.forEach((id) => {
    const c = MAT_COLORS[id];
    const g = new THREE.Group();
    g.position.set(POD_X[id], 0, POD_Z);
    g.userData.pod = id;
    const body = mesh(rbox(2.3, 2.3, 1.9, 0.12), std(c.main, { roughness: 0.42, metalness: 0.12 }), 0, 1.2, 0);
    g.add(body);
    // base plinth
    g.add(mesh(rbox(2.5, 0.14, 2.1, 0.04), std(0x3a4046, { roughness: 0.6 }), 0, 0.07, 0));
    // lid with intake slot
    const lid = mesh(rbox(2.42, 0.22, 2.02, 0.07), std(c.dark, { roughness: 0.38, metalness: 0.2 }), 0, 2.45, 0);
    g.add(lid);
    const slot = mesh(rbox(1.3, 0.06, 0.7, 0.02), std(0x15191c, { roughness: 0.9 }), 0, 2.57, 0.25);
    g.add(slot);
    // transparent observation window with contents
    const win = mesh(rbox(1.35, 1.0, 0.06, 0.06), new THREE.MeshPhysicalMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.2, roughness: 0.08, clearcoat: 1, depthWrite: false }), 0, 1.35, 1.0);
    g.add(win);
    const cavity = mesh(new THREE.BoxGeometry(1.3, 0.95, 0.05), std(0x20282d, { roughness: 1 }), 0, 1.35, 0.955);
    g.add(cavity);
    const fill = new THREE.Group();
    fill.position.set(0, 0.92, 0.975);
    g.add(fill);
    const frameMat2 = brushed(0xd5dbe0, { roughness: 0.3 });
    [[0, 0.55, 1.5, 0.08], [0, -0.55, 1.5, 0.08]].forEach(([dx, dy, w, h]) => g.add(mesh(new THREE.BoxGeometry(w, h, 0.06), frameMat2, dx, 1.35 + dy, 0.99)));
    [[-0.72, 0], [0.72, 0]].forEach(([dx]) => g.add(mesh(new THREE.BoxGeometry(0.08, 1.14, 0.06), frameMat2, dx, 1.35, 0.99)));
    // bolts on the frame corners
    [[-0.72, 0.55], [0.72, 0.55], [-0.72, -0.55], [0.72, -0.55]].forEach(([dx, dy]) => g.add(mesh(new THREE.SphereGeometry(0.035, 8, 6), brushed(0x8d979f), dx, 1.35 + dy, 1.03)));
    g.add(win);
    // badge
    const badge = mesh(new THREE.PlaneGeometry(0.72, 0.72), new THREE.MeshStandardMaterial({ map: badgeTexture(id), roughness: 0.5 }), -0.0, 0.45, 0.965);
    g.add(badge);
    // warning lamp + status lamp
    const warn = mesh(new THREE.SphereGeometry(0.13, 14, 10), new THREE.MeshStandardMaterial({ color: 0x552222, emissive: 0x000000, roughness: 0.3 }), 0.85, 2.68, 0.55);
    g.add(warn);
    const ok = mesh(new THREE.SphereGeometry(0.13, 14, 10), new THREE.MeshStandardMaterial({ color: 0x225533, emissive: 0x000000, roughness: 0.3 }), -0.85, 2.68, 0.55);
    g.add(ok);
    [warn, ok].forEach((l) => g.add(mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.08, 14), brushed(0x9aa3aa), l.position.x, 2.58, l.position.z)));
    // side handles
    [-1, 1].forEach((s) => {
      const h = mesh(new THREE.TorusGeometry(0.16, 0.035, 8, 16, Math.PI), brushed(0xc9d0d5), s * 1.17, 1.7, 0);
      h.rotation.y = Math.PI / 2; h.rotation.z = Math.PI / 2 * (s > 0 ? 1 : -1) + (s > 0 ? 0 : Math.PI);
      g.add(h);
    });
    const label = labelSprite(T().materials[id].name, { scale: 0.7, border: '#' + c.main.toString(16).padStart(6, '0'), fg: theme === 'dark' ? '#eaf6ff' : '#' + c.dark.toString(16).padStart(6, '0') });
    label.position.set(0, 3.35, 0.4);
    g.add(label);
    const lock = labelSprite('🔒', { scale: 0.5, w: 160 });
    lock.position.set(0, 1.4, 1.1);
    lock.visible = false;
    g.add(lock);
    g.traverse((o) => { if (o.isMesh) { o.userData.pod = id; podPickables.push(o); } });
    groups.pods.add(g);
    podParts[id] = { group: g, body, lid, warn, ok, fill, label, lock, win };
  });
}
function refreshPods(v) {
  MATERIALS.forEach((id) => {
    const p = podParts[id];
    if (!p) return;
    const open = v.pods.includes(id);
    p.lock.visible = !open;
    p.body.material.color.set(open ? MAT_COLORS[id].main : 0x7b8389);
    p.lid.material.color.set(open ? MAT_COLORS[id].dark : 0x5c636a);
    p.group.traverse((o) => { if (o.isMesh && o.material && 'opacity' in o.material && o !== p.win) { o.material.transparent = !open; o.material.opacity = open ? 1 : 0.55; } });
    // fill level
    while (p.fill.children.length) { const ch = p.fill.children.pop(); ch.geometry.dispose(); ch.material.dispose(); }
    const n = Math.min(6, v.counts[id] || 0);
    for (let i = 0; i < n; i += 1) {
      const piece = mesh(new THREE.DodecahedronGeometry(0.16), std(MAT_COLORS[id].light, { roughness: 0.6 }), -0.42 + (i % 3) * 0.42, 0.14 + Math.floor(i / 3) * 0.3, 0);
      piece.rotation.set(i, i * 0.7, 0);
      p.fill.add(piece);
    }
  });
}

/* ---------- recycling machines behind pods ---------- */
const machineParts = {};
function machineLabel(id) {
  const l = labelSprite(T().machines[id], { scale: 0.66, bg: theme === 'dark' ? 'rgba(20,28,36,0.85)' : 'rgba(255,255,255,0.88)' });
  return l;
}
function buildMachines() {
  disposeGroup(groups.machines);
  const steel = brushed(P().steel, { roughness: 0.32 });
  MATERIALS.forEach((id) => {
    const g = new THREE.Group();
    g.position.set(POD_X[id], 0, -6.2);
    const c = MAT_COLORS[id];
    g.add(mesh(rbox(2.6, 0.3, 2.2, 0.05), std(0x4a5158, { roughness: 0.6 }), 0, 0.15, 0));
    const moving = [];
    if (id === 'plastic') {
      // melt spinner: hopper, barrel with heater bands, spinneret, fiber bobbin
      g.add(mesh(new THREE.CylinderGeometry(0.42, 0.42, 2.6, 24), steel, -0.4, 1.6, 0).rotateZ(Math.PI / 2));
      for (let i = 0; i < 4; i += 1) g.add(mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.14, 24), std(0xd0703a, { roughness: 0.5, emissive: 0x6a2a10, emissiveIntensity: 0.4 }), -1.3 + i * 0.55, 1.6, 0).rotateZ(Math.PI / 2));
      const hopper = mesh(new THREE.CylinderGeometry(0.6, 0.18, 0.9, 4, 1, true), std(c.main, { roughness: 0.4, side: THREE.DoubleSide }), -1.2, 2.45, 0);
      hopper.rotation.y = Math.PI / 4; g.add(hopper);
      g.add(mesh(new THREE.BoxGeometry(0.5, 0.9, 0.5), steel, 1.05, 1.6, 0));
      const spinneret = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 20), brushed(0xe0e5e8), 1.05, 1.1, 0);
      g.add(spinneret);
      for (let i = 0; i < 6; i += 1) g.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.9, 4), std(0xf4f7fb, { transparent: true, opacity: 0.8 }), 0.85 + (i % 3) * 0.2, 0.62, -0.15 + Math.floor(i / 3) * 0.3));
      const bobbin = new THREE.Group();
      bobbin.position.set(1.05, 0.55, 0.75);
      bobbin.add(mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.7, 20), std(0xf1f3f5, { roughness: 0.85 }), 0, 0, 0).rotateZ(Math.PI / 2));
      [-0.38, 0.38].forEach((x) => bobbin.add(mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 20), std(c.dark), x, 0, 0).rotateZ(Math.PI / 2)));
      g.add(bobbin); moving.push({ o: bobbin, axis: 'x', speed: 2.2 });
    } else if (id === 'metal') {
      // melting furnace with glowing crucible and chimney
      g.add(mesh(new THREE.CylinderGeometry(0.95, 1.05, 2.2, 28), std(0x6b4a3a, { roughness: 0.8 }), -0.2, 1.4, 0));
      for (let i = 0; i < 3; i += 1) { const band = mesh(new THREE.TorusGeometry(1.0 - i * 0.03, 0.05, 8, 28), steel, -0.2, 0.7 + i * 0.7, 0); band.rotation.x = Math.PI / 2; g.add(band); }
      const glow = mesh(new THREE.CircleGeometry(0.62, 28), new THREE.MeshStandardMaterial({ color: 0xffa23a, emissive: 0xff7a1a, emissiveIntensity: 1.6 }), -0.2, 2.51, 0);
      glow.rotation.x = -Math.PI / 2; g.add(glow);
      g.add(mesh(new THREE.CylinderGeometry(0.22, 0.26, 1.6, 16), steel, -0.2, 3.2, -0.5));
      const ladle = mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.5, 18), brushed(0x99a2a9), 1.05, 0.6, 0.4);
      g.add(ladle);
      g.add(mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.06, 18), new THREE.MeshStandardMaterial({ color: 0xffb04a, emissive: 0xff8a20, emissiveIntensity: 1.2 }), 1.05, 0.84, 0.4));
      moving.push({ o: glow, pulse: true });
    } else if (id === 'paper') {
      // pulper vat + press rollers + paper sheet
      g.add(mesh(new THREE.CylinderGeometry(0.85, 0.75, 1.6, 24, 1, true), steel, -0.65, 1.1, 0));
      g.add(mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.06, 24), std(0xd9d2bf, { roughness: 0.9 }), -0.65, 1.75, 0));
      const agitator = mesh(new THREE.BoxGeometry(1.2, 0.06, 0.12), std(0x6c757d), -0.65, 1.82, 0);
      g.add(agitator); moving.push({ o: agitator, axis: 'y', speed: 3 });
      [0.55, 1.15].forEach((y, i) => {
        const r = mesh(new THREE.CylinderGeometry(0.26, 0.26, 1.5, 20), brushed(0xd6dce0, { roughness: 0.25 }), 0.75, y, 0);
        r.rotation.x = Math.PI / 2; g.add(r); moving.push({ o: r, axis: 'y', speed: i ? -2.4 : 2.4 });
      });
      [-0.8, 0.8].forEach((z) => g.add(mesh(rbox(0.3, 1.6, 0.2, 0.04), std(c.dark), 0.75, 1.0, z)));
      g.add(mesh(new THREE.BoxGeometry(1.2, 0.03, 1.3), std(0xfaf6ea, { roughness: 0.9 }), 1.35, 0.86, 0));
    } else if (id === 'glass') {
      // cullet crusher + glowing melt tank + blow mold
      g.add(mesh(rbox(1.3, 1.2, 1.4, 0.08), std(c.main, { roughness: 0.45 }), -0.75, 0.9, 0));
      const rollers = new THREE.Group();
      rollers.position.set(-0.75, 1.6, 0);
      [-0.25, 0.25].forEach((x) => { const r = mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.1, 12), brushed(0xaab2b8), x, 0, 0); r.rotation.x = Math.PI / 2; rollers.add(r); });
      g.add(rollers); moving.push({ o: rollers.children[0], axis: 'y', speed: 2 }); moving.push({ o: rollers.children[1], axis: 'y', speed: -2 });
      g.add(mesh(rbox(1.3, 1.3, 1.4, 0.08), std(0x5a4638, { roughness: 0.8 }), 0.75, 0.95, 0));
      g.add(mesh(new THREE.PlaneGeometry(0.7, 0.5), new THREE.MeshStandardMaterial({ color: 0xffb347, emissive: 0xff8a1f, emissiveIntensity: 1.5 }), 0.75, 1.0, 0.71));
      const mold = mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.9, 18, 1, true), std(0x8a949c, { metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide }), 0.75, 2.05, 0);
      g.add(mold);
    } else {
      // compost drum on a stand
      [-0.9, 0.9].forEach((x) => g.add(mesh(new THREE.BoxGeometry(0.16, 1.2, 0.16), steel, x, 0.8, 0)));
      const drum = new THREE.Group();
      drum.position.set(0, 1.75, 0);
      const body = mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.0, 12), std(c.main, { roughness: 0.55 }), 0, 0, 0);
      body.rotation.z = Math.PI / 2; drum.add(body);
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        const rib = mesh(new THREE.BoxGeometry(2.02, 0.06, 0.08), std(c.dark), 0, Math.cos(a) * 0.86, Math.sin(a) * 0.86);
        drum.add(rib);
      }
      const hatch = mesh(rbox(0.6, 0.06, 0.5, 0.02), std(0x3c7a4a), 0, 0.86, 0);
      drum.add(hatch);
      g.add(drum); moving.push({ o: drum, axis: 'x', speed: 0.8 });
      const crank = mesh(new THREE.TorusGeometry(0.25, 0.035, 8, 18), steel, 1.2, 1.75, 0);
      crank.rotation.y = Math.PI / 2; g.add(crank);
    }
    // pipe from machine to pod
    const pipe = mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.2, 12), std(c.light, { roughness: 0.4, metalness: 0.3 }), POD_X[id] * 0 + 0, 0.55, 2.6);
    pipe.rotation.x = Math.PI / 2;
    g.add(pipe);
    const lab = machineLabel(id);
    lab.position.set(0, 3.75, 0.3);
    g.add(lab);
    g.userData.moving = moving;
    machineParts[id] = { group: g, moving, active: 0 };
    groups.machines.add(g);
  });
}


/* ---------- transform stage ---------- */
const stageParts = { turntable: null, from: null, arrow: null, product: null, ring: null, label: null, beam: null, morph: null };
function buildStage() {
  disposeGroup(groups.stage);
  const g = groups.stage;
  const wood = std(0xffffff, { map: woodTexture(P().wood, P().woodDark), roughness: 0.65 });
  g.position.copy(STAGE_POS);
  g.add(mesh(new THREE.CylinderGeometry(2.0, 2.15, 0.3, 48), std(0x3f464c, { roughness: 0.55, metalness: 0.3 }), 0, 0.15, 0));
  g.add(mesh(new THREE.CylinderGeometry(1.75, 1.8, 0.9, 48), wood, 0, 0.75, 0));
  const turntable = new THREE.Group();
  turntable.position.y = 1.22;
  const top = mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.08, 48), std(0xf1f4f2, { roughness: 0.35, metalness: 0.15 }), 0, 0, 0);
  turntable.add(top);
  g.add(turntable);
  stageParts.turntable = turntable;
  const ring = mesh(new THREE.TorusGeometry(1.78, 0.05, 10, 64), new THREE.MeshStandardMaterial({ color: 0x4ccb8e, emissive: 0x2a9d66, emissiveIntensity: 0.6, roughness: 0.3 }), 0, 1.25, 0);
  ring.rotation.x = Math.PI / 2; g.add(ring);
  stageParts.ring = ring;
  // glass dome (single-sided transparent, no transmission)
  const dome = mesh(new THREE.SphereGeometry(1.95, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xe6f7ff, transparent: true, opacity: 0.12, roughness: 0.05, clearcoat: 1, side: THREE.FrontSide, depthWrite: false }), 0, 1.26, 0);
  dome.renderOrder = 5;
  g.add(dome);
  g.add(mesh(new THREE.TorusGeometry(1.95, 0.04, 8, 64), brushed(0xc9d0d5), 0, 1.26, 0).rotateX(Math.PI / 2));
  // spot lamp arc
  const post = mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 12), brushed(0x9aa3aa), -1.9, 2.1, -1.2);
  g.add(post);
  const arm = mesh(new THREE.TorusGeometry(1.2, 0.06, 8, 24, Math.PI / 2), brushed(0x9aa3aa), -0.7, 4.2, -1.2);
  g.add(arm);
  const lamp = mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.4, 18), std(0x2f363b, { metalness: 0.5, roughness: 0.4 }), 0.5, 4.1, -1.2);
  g.add(lamp);
  g.add(mesh(new THREE.CircleGeometry(0.28, 18), new THREE.MeshStandardMaterial({ color: 0xfff4d0, emissive: 0xffe7a8, emissiveIntensity: 1.2 }), 0.5, 3.89, -1.2).rotateX(Math.PI / 2));
  const beam = mesh(new THREE.ConeGeometry(1.5, 2.7, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false }), 0.25, 2.55, -0.6);
  beam.rotation.x = -0.22;
  g.add(beam);
  stageParts.beam = beam;
  stageParts.label = null;
  stageParts.from = null; stageParts.product = null;
}
function setStageContent(transform, animate) {
  const tt = stageParts.turntable;
  if (!tt) return;
  [stageParts.from, stageParts.product, stageParts.arrow].forEach((o) => { if (o) { tt.remove(o); } });
  stageParts.from = null; stageParts.product = null; stageParts.arrow = null;
  if (stageParts.label) { groups.stage.remove(stageParts.label); stageParts.label = null; }
  const d = T();
  if (!transform) {
    const q = labelSprite(lang === 'zh' ? '变身展台' : 'Transform stage', { scale: 0.62 });
    q.position.set(0, 3.6, 0);
    groups.stage.add(q);
    stageParts.label = q;
    return;
  }
  const from = makeItemModel(transform.item);
  from.scale.setScalar(0.62);
  from.position.set(-0.85, 0.05, 0.35);
  tt.add(from);
  stageParts.from = from;
  const arrow = labelSprite('➜', { scale: 0.42, w: 160, bg: 'rgba(0,0,0,0)', border: 'rgba(0,0,0,0)', fg: theme === 'dark' ? '#8fe0b8' : '#1f8a5b' });
  arrow.position.set(0, 0.75, 0.6);
  tt.add(arrow);
  stageParts.arrow = arrow;
  const product = PRODUCT_BUILDERS[transform.material]();
  product.scale.setScalar(0.0001);
  product.position.set(0.6, 0.05, -0.15);
  tt.add(product);
  stageParts.product = product;
  const lab = labelSprite(d.codexNames[transform.material], { scale: 0.6 });
  lab.position.set(0, 3.6, 0);
  groups.stage.add(lab);
  stageParts.label = lab;
  const target = transform.material === 'paper' ? 0.8 : 0.72;
  if (animate && !reducedMotion) {
    tween(1.4, (k) => {
      const e = k < 0.5 ? 0 : (k - 0.5) / 0.5;
      const s = e === 0 ? 0.0001 : target * (1 + 0.18 * Math.sin(e * Math.PI)) * Math.min(1, e * 1.3);
      product.scale.setScalar(Math.max(0.0001, s));
      from.rotation.y += 0.02;
      product.rotation.y = (1 - e) * Math.PI * 1.2 - 0.25;
    }, () => { product.scale.setScalar(target); });
  } else {
    product.scale.setScalar(target);
    product.rotation.y = -0.25;
  }
}

/* ---------- carbon comparison bars (3D) ---------- */
const carbonParts = { bars: null };
function buildCarbon(v) {
  disposeGroup(groups.carbon);
  if (v.mode !== 'carbon') return;
  const cmp = carbonCompare(v.carbon.material, v.carbon.count);
  const d = T();
  const g = groups.carbon;
  g.position.set(-9.9, 0, -2.6);
  g.add(mesh(rbox(4.2, 0.2, 1.8, 0.05), std(0xffffff, { map: woodTexture(P().wood, P().woodDark), roughness: 0.7 }), 0, 0.1, 0));
  const maxH = 3.6;
  const freshH = maxH;
  const recH = Math.max(0.12, maxH * (cmp.recycled / cmp.fresh));
  const mk = (x, h, color, label, value) => {
    const b = mesh(rbox(0.9, h, 0.9, 0.06), std(color, { roughness: 0.4 }), x, 0.2 + h / 2, 0);
    g.add(b);
    const l = labelSprite(label + ' ' + value, { scale: 0.55 });
    l.position.set(x, 0.2 + h + 0.45, 0.55);
    g.add(l);
  };
  mk(-1.0, freshH, 0xc9634c, d.carbonFresh, String(cmp.fresh));
  mk(1.0, recH, 0x3fae74, d.carbonRecycled, String(cmp.recycled));
  const title = labelSprite((lang === 'zh' ? '节省约 ' : 'Save ~') + cmp.savingPct + '%', { scale: 0.7, bg: theme === 'dark' ? 'rgba(16,40,30,0.92)' : 'rgba(240,255,246,0.95)' });
  title.position.set(0, 5.3, 0.3);
  g.add(title);
}

/* ---------- animation helpers ---------- */
function tween(duration, fn, done) {
  let t = 0;
  anims.push({ update(dt) { t += dt; const k = Math.min(1, t / duration); fn(k); if (k >= 1) { done?.(); return false; } return true; } });
  wakeScene();
}
const easeInOut = (k) => (k < 0.5 ? 2 * k * k : 1 - ((-2 * k + 2) ** 2) / 2);
function burst(pos, colors, count = 46) {
  if (reducedMotion || !webglReady) return;
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const geo = i % 3 === 0 ? new THREE.BoxGeometry(0.1, 0.16, 0.02) : new THREE.SphereGeometry(0.07, 6, 5);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: colors[i % colors.length] }));
    m.position.copy(pos);
    groups.fx.add(m);
    parts.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 5, 2.5 + Math.random() * 4, (Math.random() - 0.5) * 5), r: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6) });
  }
  let life = 0;
  anims.push({ update(dt) {
    life += dt;
    parts.forEach((p) => { p.v.y -= 7 * dt; p.m.position.addScaledVector(p.v, dt); p.m.rotation.x += p.r.x * dt; p.m.rotation.y += p.r.y * dt; });
    if (life > 1.7) { parts.forEach((p) => { groups.fx.remove(p.m); p.m.geometry.dispose(); p.m.material.dispose(); }); return false; }
    return true;
  } });
  wakeScene();
}
function pulseLamp(lamp, color, duration = 1.0) {
  if (!lamp) return;
  let t = 0;
  lamp.material.emissive.set(color);
  anims.push({ update(dt) {
    t += dt;
    lamp.material.emissiveIntensity = Math.max(0, Math.sin(t * 18) * 1.6 + 0.6) * Math.max(0, 1 - t / duration);
    if (t >= duration) { lamp.material.emissiveIntensity = 0; lamp.material.emissive.set(0x000000); return false; }
    return true;
  } });
  wakeScene();
}
function shakeObject(obj, duration = 0.45) {
  if (!obj || reducedMotion) return;
  const base = obj.position.x;
  let t = 0;
  anims.push({ update(dt) {
    t += dt;
    obj.position.x = base + Math.sin(t * 50) * 0.08 * (1 - t / duration);
    if (t >= duration) { obj.position.x = base; return false; }
    return true;
  } });
  wakeScene();
}
function activateMachine(id, duration = 2.6) {
  const m = machineParts[id];
  if (m) { m.active = duration; wakeScene(); }
}

/** 抛物线飞行：把 mesh 从 from 抛到 to */
function flyArc(obj, from, to, duration, height, done, shrink = false) {
  if (reducedMotion) { obj.position.copy(to); done?.(); return; }
  tween(duration, (k) => {
    const e = easeInOut(k);
    obj.position.lerpVectors(from, to, e);
    obj.position.y += Math.sin(Math.PI * k) * height;
    obj.rotation.y += 0.06;
    if (shrink && k > 0.75) obj.scale.setScalar(Math.max(0.05, 1 - (k - 0.75) * 3.6));
  }, done);
}

/* ---------- camera ---------- */
const camAnim = { active: false, pos: new THREE.Vector3(), look: new THREE.Vector3() };
let camPreset = 'hero';
function presetPose(name) {
  const narrow = window.innerWidth < 960;
  const carbon = state.mode === 'carbon';
  if (narrow) {
    if (name === 'belt') return { pos: [-2.2, 4.6, 12.2], look: [-3.0, 0.8, 3.4] };
    if (name === 'pods') return { pos: [0, 5.6, 9.6], look: [0, 1.6, -1.6] };
    if (name === 'stage') return { pos: [-9.8, 5.6, 6.4], look: [-9.9, 1.9, -2.6] };
    if (carbon) return { pos: [0.4, 8.4, 21.0], look: [0.2, 0.4, -1.2] };
    return { pos: [-1.6, 11.5, 17.5], look: [-1.8, 0.2, -1.6] };
  }
  if (name === 'belt') return { pos: [-2.0, 4.3, 11.2], look: [-2.2, 1.9, 3.2] };
  if (name === 'pods') return { pos: [-1.6, 4.8, 8.4], look: [-1.8, 1.8, -1.8] };
  if (name === 'stage') return { pos: [-9.9, 5.4, 4.6], look: [-9.9, 2.0, -2.6] };
  if (carbon) return { pos: [0.2, 8.2, 18.6], look: [-1.2, 1.2, -2.0] };
  return { pos: [0.4, 9.2, 19.6], look: [-2.4, 0.6, -1.6] };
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
  camera.fov = narrow ? 58 : 42;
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
  let beltRunning = false;
  MATERIALS.forEach((id) => {
    const m = machineParts[id];
    if (m && m.active > 0) {
      m.active = Math.max(0, m.active - dt);
      m.moving.forEach((mv) => {
        if (mv.pulse) mv.o.material.emissiveIntensity = 1.4 + Math.sin(sceneClock * 9) * 0.6;
        else mv.o.rotation[mv.axis] += dt * mv.speed;
      });
      moving = true;
      beltRunning = true;
    }
  });
  if (beltSlide > 0) {
    beltSlide = Math.max(0, beltSlide - dt);
    beltRunning = true;
    moving = true;
    beltParts.queue.forEach((q) => { q.position.x += dt * 2.3; });
  }
  if (beltRunning && beltTexture) beltTexture.offset.x -= dt * 0.6;
  if (stageParts.turntable && stageParts.turntable.rotation.y !== 0) stageParts.turntable.rotation.y = 0;
  if (held && beltParts.item && !itemAnim && !reducedMotion) {
    beltParts.item.position.y = BELT_TOP + 0.35 + Math.sin(sceneClock * 3) * 0.06;
    beltParts.item.rotation.y += dt * 0.8;
    if (beltParts.label) { beltParts.label.position.x = ITEM_X + 0.9; beltParts.label.position.y = BELT_TOP + (beltParts.item.userData.height || 1) + 0.45; }
    moving = true;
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
  renderer.render(scene, camera);
  if (moving) rafId = requestAnimationFrame(renderLoop);
}
let beltSlide = 0;
let stageSpin = 0;

/* ---------- picking ---------- */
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
    if (moved > 6 || demo.active || itemAnim) return;
    const ray = rayFromEvent(e);
    const podHit = ray.intersectObjects(podPickables, false)[0];
    const itemHit = beltParts.pickables.length ? ray.intersectObjects(beltParts.pickables, true)[0] : null;
    if (itemHit && (!podHit || itemHit.distance < podHit.distance)) { toggleHold(); return; }
    if (podHit) {
      let o = podHit.object;
      while (o && !o.userData.pod) o = o.parent;
      if (o) onSort(o.userData.pod);
    }
  });
}


/* ================= UI ================= */
const POD_CSS = { plastic: '#2f7fd6', metal: '#8b97a3', paper: '#d9a441', glass: '#2fa36b', organic: '#8a5a34' };
const starsText = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

function setFeedback(text, kind = '') { feedback = { text, kind }; }

function messageText(m) {
  const d = T();
  if (!m) return '';
  switch (m.code) {
    case 'wrong': return d.wrong[m.pod] + ' ' + d.wrongTip(d.items[m.item], d.materials[m.correct].name);
    case 'lockedPod': return d.lockedPod;
    case 'lockedShift': return d.lockedShift;
    case 'noItem': return state.finished ? d.allDoneBelt : d.noItem;
    case 'transform': case 'freeTransform': return d.transforms[m.material];
    case 'shiftDone': return d.shifts[m.shift].done;
    case 'allDone': return d.shifts[2].done;
    case 'shiftAlreadyDone': return d.shiftAlreadyDone;
    case 'freeStart': return d.freeStart;
    case 'freePicked': return d.freePicked(d.items[m.item]);
    case 'carbonStart': return d.carbonStart;
    case 'carbonShow': {
      const mat = d.materials[m.material].short;
      return m.material === 'organic' ? d.carbonOrganic(state.carbon.count) : d.carbonShow(mat, carbonCompare(m.material, state.carbon.count).savingPct, state.carbon.count);
    }
    default: return state.mode === 'shift' ? d.shifts[state.shift].ready : '';
  }
}

function applyStaticText() {
  const d = T();
  document.title = d.doc;
  $$('[data-t]').forEach((el) => {
    const v = d[el.dataset.t];
    if (typeof v === 'string') el.textContent = v;
  });
  els.langBtn.textContent = lang === 'zh' ? 'EN' : '中';
  els.langBtn.setAttribute('aria-label', lang === 'zh' ? 'Switch to English' : '切换到中文');
  els.themeBtn.textContent = theme === 'light' ? '🌙' : '☀️';
  els.themeBtn.setAttribute('aria-label', d.themeLabel);
  els.soundBtn.textContent = soundOn ? '🔊' : '🔇';
  els.soundBtn.setAttribute('aria-pressed', String(!soundOn));
  els.soundBtn.setAttribute('aria-label', soundOn ? d.soundOff : d.soundOn);
  els.demoBtn.querySelector('span').textContent = demo.active ? d.demoStop : d.demoStart;
  els.demoBtn.classList.toggle('is-active', demo.active);
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
}

function renderUI() {
  const d = T();
  applyStaticText();
  const mode = state.mode;
  els.modeStrip.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('is-active', b.dataset.mode === mode));
  const item = currentItem(state);
  const codexN = state.codex.length + '/' + MATERIALS.length;

  if (mode === 'shift') {
    const copy = d.shifts[state.shift];
    els.hudMode.textContent = copy.kicker;
    els.missionLabel.textContent = copy.kicker;
    els.missionTitle.textContent = copy.title;
    els.hudProgress.textContent = state.sorted + '/' + state.total + ' · ' + codexN;
  } else {
    els.hudMode.textContent = d.modeNames[mode];
    els.missionLabel.textContent = d.modeNames[mode];
    els.missionTitle.textContent = mode === 'free' ? d.freeStart : d.carbonStart;
    els.hudProgress.textContent = MATERIALS.reduce((a, m) => a + state.counts[m], 0) + ' · ' + codexN;
  }
  els.hudScrap.textContent = item ? ITEMS[item].icon + ' ' + d.items[item] : '—';
  els.feedback.textContent = feedback.text || messageText(state.message);
  els.feedback.classList.toggle('is-good', feedback.kind === 'good');
  els.feedback.classList.toggle('is-warn', feedback.kind === 'warn');
  els.lessonText.textContent = lesson;
  els.lessonText.hidden = !lesson;

  els.shiftCard.hidden = mode !== 'shift';
  els.scrapCard.hidden = mode === 'carbon' || (mode === 'shift' && !item);
  els.freeCard.hidden = mode !== 'free';
  els.podCard.hidden = mode === 'carbon';
  els.carbonCard.hidden = mode !== 'carbon';
  els.replayTransformBtn.disabled = !state.lastTransform;

  // shifts
  els.shiftNav.innerHTML = '';
  SHIFTS.forEach((_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'shift-btn' + (i === state.shift ? ' is-active' : '');
    b.dataset.shift = String(i);
    const locked = i > state.unlocked && !state.completedShifts.includes(i);
    b.disabled = locked || demo.active;
    if (locked) b.title = d.lockedShift;
    const stars = state.stars[i] ? starsText(state.stars[i]) : (state.completedShifts.includes(i) ? '★★★' : '☆☆☆');
    b.innerHTML = '<span>' + (i + 1) + '. ' + d.shifts[i].kicker.split('·')[0].trim() + '</span><small>' + stars + '</small>';
    els.shiftNav.appendChild(b);
  });

  // scrap chip
  if (item) {
    els.scrapIcon.textContent = ITEMS[item].icon;
    els.scrapName.textContent = d.items[item];
    els.scrapTag.textContent = d.tags[ITEMS[item].tag];
    els.scrapBtn.setAttribute('aria-pressed', String(held));
    els.scrapHold.textContent = held ? d.held : d.pickUp;
  }
  els.progressText.textContent = mode === 'shift' ? state.sorted + '/' + state.total : '';
  els.queueRow.innerHTML = '';
  if (mode === 'shift') {
    const rest = state.queue.slice(1);
    if (!rest.length) { const em = document.createElement('em'); em.textContent = d.queueEmpty; els.queueRow.appendChild(em); }
    rest.forEach((id) => { const s = document.createElement('span'); s.textContent = ITEMS[id].icon; s.title = d.items[id]; els.queueRow.appendChild(s); });
  }

  // free grid
  els.freeGrid.innerHTML = '';
  ITEM_IDS.forEach((id) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'item-btn' + (state.free.item === id ? ' is-active' : '');
    b.dataset.item = id;
    b.innerHTML = '<span aria-hidden="true">' + ITEMS[id].icon + '</span><b>' + d.items[id] + '</b>';
    els.freeGrid.appendChild(b);
  });

  // pods
  const open = openPods(state);
  els.podGrid.innerHTML = '';
  MATERIALS.forEach((id) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pod';
    b.dataset.material = id;
    b.style.setProperty('--pod', POD_CSS[id]);
    const isOpen = open.includes(id);
    b.disabled = !isOpen || demo.active;
    b.innerHTML = '<i class="pod__stripe"></i><span class="pod__icon" aria-hidden="true">' + MATERIAL_INFO[id].icon + '</span>'
      + '<span class="pod__copy"><strong>' + d.materials[id].name + '</strong><small>' + (isOpen ? d.materials[id].hint : d.lockedPod) + '</small></span>'
      + '<span class="pod__count">' + state.counts[id] + '</span>';
    els.podGrid.appendChild(b);
  });

  // codex
  els.codexList.innerHTML = '';
  MATERIALS.forEach((id) => {
    const unlocked = state.codex.includes(id);
    const chip = document.createElement('div');
    chip.className = 'codex-chip' + (unlocked ? '' : ' is-locked');
    chip.dataset.codex = id;
    const icon = { plastic: '🧥', metal: '🚲', paper: '📖', glass: '🍾', organic: '🌱' }[id];
    chip.innerHTML = '<span aria-hidden="true">' + (unlocked ? icon : '❔') + '</span><span>' + (unlocked ? d.codexNames[id] : '???') + '</span>';
    els.codexList.appendChild(chip);
  });
  els.codexCount.textContent = codexN;

  // carbon
  els.carbonMats.innerHTML = '';
  MATERIALS.forEach((id) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'mat-btn' + (state.carbon.material === id ? ' is-active' : '');
    b.dataset.carbonMat = id;
    b.innerHTML = '<span aria-hidden="true">' + MATERIAL_INFO[id].icon + '</span><b>' + d.materials[id].short + '</b>';
    els.carbonMats.appendChild(b);
  });
  els.carbonCount.value = String(state.carbon.count);
  els.carbonCountVal.textContent = String(state.carbon.count);
  const cmp = carbonCompare(state.carbon.material, state.carbon.count);
  const maxV = Math.max(cmp.fresh, 1);
  els.carbonBars.innerHTML = '<div class="bar-row"><span>' + d.carbonFresh + '</span><div class="bar-track"><div class="bar-fill bar-fill--fresh" style="width:' + (cmp.fresh / maxV) * 100 + '%"></div></div><b>' + cmp.fresh + '</b></div>'
    + '<div class="bar-row"><span>' + d.carbonRecycled + '</span><div class="bar-track"><div class="bar-fill bar-fill--recycled" style="width:' + (cmp.recycled / maxV) * 100 + '%"></div></div><b>' + cmp.recycled + '</b></div>';
  els.carbonInsight.textContent = state.carbon.material === 'organic'
    ? d.carbonOrganic(state.carbon.count)
    : d.carbonShow(d.materials[state.carbon.material].short, cmp.savingPct, state.carbon.count);

  if (demo.active) renderDemoCard();
}

/* ---------- scene sync ---------- */
let envKey = '';
function refreshScene() {
  if (!webglReady) return;
  const v = {
    mode: state.mode, pods: openPods(state), item: currentItem(state),
    queue: state.mode === 'shift' ? state.queue : [], counts: state.counts, carbon: state.carbon,
  };
  const key = JSON.stringify([v.item, v.queue, lang, theme]);
  if (key !== envKey) { rebuildBeltItems(v); envKey = key; }
  refreshPods(v);
  buildCarbon(v);
  groups.stage.visible = v.mode !== 'carbon';
  wakeScene();
}

/* ---------- modal ---------- */
function showModal(kind) {
  if (demo.active) return;
  modalKind = kind;
  const d = T();
  if (kind === 'all') {
    els.modalKicker.textContent = d.finalKicker;
    els.modalTitle.textContent = d.finalTitle;
    els.modalText.textContent = d.finalText;
    els.nextShiftBtn.hidden = true;
  } else {
    els.modalKicker.textContent = d.shiftDoneKicker;
    els.modalTitle.textContent = d.shiftDoneTitle;
    els.modalText.textContent = d.shifts[state.shift].done;
    els.nextShiftBtn.hidden = false;
  }
  const stars = [0, 1, 2].map((i) => state.stars[i] || (state.completedShifts.includes(i) ? 3 : 0));
  const avg = kind === 'all' ? Math.round(stars.reduce((a, b) => a + b, 0) / 3) : (state.stars[state.shift] || 3);
  els.winStars.textContent = starsText(Math.max(1, avg));
  els.modal.hidden = false;
}
function hideModal() { modalKind = null; els.modal.hidden = true; clearTimeout(modalTimer); }

/* ================= Actions ================= */
function toggleHold() {
  if (demo.active || itemAnim) return;
  if (!currentItem(state)) { setFeedback(messageText({ code: 'noItem' }), ''); renderUI(); return; }
  held = !held;
  if (held) { setFeedback(T().holdHint, ''); playSound('pick'); window.cool?.track?.('pick'); }
  else { setFeedback('', ''); playSound('tap'); resetItemPose(); }
  renderUI();
  wakeScene();
}
function resetItemPose() {
  if (beltParts.item) { beltParts.item.position.set(ITEM_X, BELT_TOP, BELT_Z); }
  if (beltParts.label && beltParts.item) beltParts.label.position.y = BELT_TOP + (beltParts.item.userData.height || 1) + 0.15;
}

function podTop(id) { return new THREE.Vector3(POD_X[id], 2.75, POD_Z + 0.25); }

function onSort(material) {
  if (demo.active || itemAnim || state.mode === 'carbon') return;
  const before = state;
  const itemId = currentItem(state);
  const next = sortInto(state, material);
  const code = next.message.code;
  lesson = '';
  if (code === 'wrong' || code === 'lockedPod' || code === 'noItem') {
    state = next;
    playSound('bad');
    setFeedback(messageText(next.message), 'warn');
    if (code === 'wrong') lesson = T().shifts[state.shift] ? (state.mode === 'shift' ? T().shifts[state.shift].lesson : '') : '';
    const pod = podParts[material];
    if (pod && webglReady) {
      pulseLamp(pod.warn, 0xff3b30, 1.1);
      shakeObject(pod.group);
      if (code === 'wrong' && beltParts.item) {
        const fly = beltParts.item;
        itemAnim = fly;
        if (beltParts.label) beltParts.label.visible = false;
        const start = fly.position.clone();
        flyArc(fly, start, podTop(material).add(new THREE.Vector3(0, 0.3, 0.6)), 0.55, 1.4, () => {
          flyArc(fly, fly.position.clone(), new THREE.Vector3(ITEM_X, BELT_TOP, BELT_Z), 0.55, 1.0, () => {
            fly.rotation.y = 0.35; itemAnim = null;
            if (beltParts.label) beltParts.label.visible = true;
            held = true; renderUI(); wakeScene();
          });
        });
      }
    }
    if (code === 'wrong') window.cool?.track?.('sort_wrong', { pod: material });
    held = code !== 'noItem';
    persist();
    renderUI();
    wakeScene();
    return;
  }
  // correct
  state = next;
  held = false;
  setFeedback(messageText(next.message), 'good');
  playSound('transform');
  window.cool?.track?.('sort_ok', { material });
  const finish = () => {
    if (state.mode === 'shift' && (code === 'shiftDone' || code === 'allDone')) {
      window.cool?.stage?.('shift' + (state.shift + 1) + '_clear');
      if (code === 'allDone') { playSound('win'); window.cool?.complete?.(); window.cool?.track?.('complete'); }
      modalTimer = setTimeout(() => showModal(code === 'allDone' ? 'all' : 'shift'), 500);
    }
  };
  if (webglReady && beltParts.item && itemId) {
    const fly = beltParts.item;
    beltParts.item = null;
    if (beltParts.label) beltParts.label.visible = false;
    itemAnim = fly;
    flyArc(fly, fly.position.clone(), podTop(material), 0.85, 2.0, () => {
      groups.belt.remove(fly);
      itemAnim = null;
      const pod = podParts[material];
      pulseLamp(pod?.ok, 0x34e07a, 1.2);
      activateMachine(material);
      burst(podTop(material).add(new THREE.Vector3(0, 0.3, 0)), [0x4ccb8e, 0xffd36a, 0xffffff, 0x6fb6e0]);
      beltSlide = 0.9;
      stageSpin = 4;
      setStageContent(state.lastTransform, true);
      envKey = '';
      refreshScene();
      renderUI();
      finish();
    }, true);
  } else {
    setStageContent(state.lastTransform, false);
    envKey = '';
    refreshScene();
    finish();
  }
  persist();
  renderUI();
  refreshScene();
  void before;
}

function onEnterShift(i) {
  if (demo.active) return;
  hideModal();
  held = false; lesson = '';
  const next = enterShift(state, i);
  state = next;
  setFeedback('', '');
  playSound('tap');
  persist();
  renderUI(); refreshScene();
  window.cool?.stage?.('shift' + (state.shift + 1));
}
function onSetMode(mode) {
  if (demo.active) return;
  hideModal();
  held = false; lesson = '';
  state = setMode(state, mode);
  setFeedback('', '');
  persist();
  renderUI(); refreshScene();
  setCameraPreset(mode === 'carbon' ? 'hero' : 'hero');
  window.cool?.track?.('switch_mode', { mode });
}
function onHint() {
  if (demo.active) return;
  playSound('tap');
  const d = T();
  if (state.mode === 'shift') { setFeedback(d.shifts[state.shift].hint, ''); lesson = d.shifts[state.shift].lesson; }
  else setFeedback(state.mode === 'free' ? d.freeStart : d.carbonStart, '');
  renderUI();
  window.cool?.track?.('hint');
}
function onReplayTransform() {
  if (!state.lastTransform) return;
  playSound('tap');
  stageSpin = 4;
  setStageContent(state.lastTransform, true);
  setCameraPreset('stage');
}
function onPlayAgain() {
  hideModal();
  state = playAgain(state);
  held = false; lesson = '';
  setStageContent(null, false);
  setFeedback('', '');
  persist();
  renderUI(); refreshScene();
  setCameraPreset('hero');
  window.cool?.track?.('replay');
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
const demoCam = ['hero', 'belt', 'stage', 'pods', 'hero'];
function applyDemoStep(i) {
  clearDemoTimers();
  demo.step = i;
  hideModal();
  lesson = '';
  let s = createState({});
  held = false;
  let stage = null;
  if (i === 1) held = true;
  if (i === 2) {
    s = sortInto(s, 'plastic');
    stage = s.lastTransform;
  }
  if (i === 3) {
    s = enterShift({ ...s, unlocked: 1 }, 1);
    s = sortInto(s, 'plastic');
    setFeedback(messageText(s.message), 'warn');
    lesson = T().shifts[1].lesson;
  }
  if (i === 4) {
    s = setMode(s, 'carbon');
    s = setCarbon(s, 'metal', 10);
  }
  state = s;
  if (i !== 3) setFeedback('', '');
  setStageContent(stage, i === 2);
  envKey = '';
  renderUI();
  refreshScene();
  setCameraPreset(demoCam[i]);
  if (webglReady) {
    if (i === 2) { activateMachine('plastic'); burst(podTop('plastic').add(new THREE.Vector3(0, 0.3, 0)), [0x4ccb8e, 0xffd36a, 0xffffff]); stageSpin = 4; }
    if (i === 3 && podParts.plastic) pulseLamp(podParts.plastic.warn, 0xff3b30, 1.2);
  }
  renderDemoCard();
  if (demo.autoAdvance) {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (!demo.active || !demo.autoAdvance || demo.step !== i) return;
        demo.timerId = setTimeout(() => {
          if (!demo.active || !demo.autoAdvance) return;
          if (demo.step < 4) applyDemoStep(demo.step + 1); else stopDemo();
        }, 9000);
      });
    });
  }
}
function startDemo() {
  if (demo.active) { stopDemo(); return; }
  demo.saved = {
    state: structuredClone(state), held, feedback: { ...feedback }, lesson, modalKind, stage: state.lastTransform,
    camPos: webglReady ? camera.position.toArray() : null, camLook: webglReady ? controls.target.toArray() : null, camPreset,
  };
  demo.active = true;
  demo.autoAdvance = true;
  hideModal();
  els.sidePanel.classList.remove('is-open');
  els.panelToggleBtn.setAttribute('aria-expanded', 'false');
  els.demoCard.hidden = false;
  els.camHint.hidden = true;
  els.camPresets.style.visibility = 'hidden';
  applyDemoStep(0);
}
function stopDemo() {
  clearDemoTimers();
  demo.active = false;
  els.demoCard.hidden = true;
  els.camHint.hidden = false;
  els.camPresets.style.visibility = '';
  if (demo.saved) {
    state = demo.saved.state;
    held = demo.saved.held;
    feedback = demo.saved.feedback;
    lesson = demo.saved.lesson;
    setStageContent(demo.saved.stage, false);
    if (demo.saved.modalKind) showModal(demo.saved.modalKind);
    if (webglReady && demo.saved.camPos) {
      camera.position.set(...demo.saved.camPos);
      controls.target.set(...demo.saved.camLook);
      controls.update();
      camPreset = demo.saved.camPreset;
      els.camPresets.querySelectorAll('.cam-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.cam === camPreset));
    }
    demo.saved = null;
  }
  envKey = '';
  renderUI();
  refreshScene();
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
    if (soundOn) tone(523, 0.1);
  });
  const rebuildThemed = () => {
    if (!webglReady) return;
    buildBelt(); buildPods(); buildStage();
    envKey = '';
  };
  els.themeBtn.addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    window.cool?.preferences?.setTheme?.(theme);
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('kidslab.theme', theme); } catch { /* ignore */ }
    applyTheme3D();
    rebuildThemed();
    setStageContent(state.lastTransform, false);
    renderUI();
    refreshScene();
  });
  els.langBtn.addEventListener('click', () => {
    lang = lang === 'zh' ? 'en' : 'zh';
    window.cool?.preferences?.setLang?.(lang);
    try { localStorage.setItem('kidslab.lang', lang); } catch { /* ignore */ }
    if (webglReady) { buildEnvironment(); buildMachines(); buildPods(); }
    setStageContent(state.lastTransform, false);
    envKey = '';
    setFeedback('', '');
    renderUI();
    refreshScene();
  });
  els.modeStrip.addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b) onSetMode(b.dataset.mode); });
  els.shiftNav.addEventListener('click', (e) => { const b = e.target.closest('[data-shift]'); if (b) onEnterShift(Number(b.dataset.shift)); });
  els.podGrid.addEventListener('click', (e) => { const b = e.target.closest('[data-material]'); if (b) onSort(b.dataset.material); });
  els.scrapBtn.addEventListener('click', toggleHold);
  els.freeGrid.addEventListener('click', (e) => {
    const b = e.target.closest('[data-item]');
    if (!b || demo.active) return;
    state = selectFreeItem(state, b.dataset.item);
    held = false;
    setFeedback('', '');
    playSound('pick');
    renderUI(); refreshScene();
  });
  els.carbonMats.addEventListener('click', (e) => {
    const b = e.target.closest('[data-carbon-mat]');
    if (!b || demo.active) return;
    state = setCarbon(state, b.dataset.carbonMat, null);
    setFeedback('', '');
    playSound('tap');
    renderUI(); refreshScene();
  });
  els.carbonCount.addEventListener('input', () => {
    if (demo.active) return;
    state = setCarbon(state, null, Number(els.carbonCount.value));
    renderUI(); refreshScene();
  });
  els.hintBtn.addEventListener('click', onHint);
  els.replayTransformBtn.addEventListener('click', onReplayTransform);
  els.resetBtn.addEventListener('click', () => {
    if (demo.active) { stopDemo(); return; }
    if (state.mode === 'shift') onEnterShift(state.shift);
    else { setFeedback('', ''); renderUI(); }
  });
  els.playAgainBtn.addEventListener('click', onPlayAgain);
  els.nextShiftBtn.addEventListener('click', () => { hideModal(); state = nextShift(state); setFeedback('', ''); persist(); renderUI(); refreshScene(); setCameraPreset('hero'); });
  els.camPresets.addEventListener('click', (e) => { const b = e.target.closest('.cam-btn'); if (b) setCameraPreset(b.dataset.cam); });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (demo.active) stopDemo(); else if (modalKind) hideModal(); return; }
    if (demo.active) return;
    if (e.key === ' ' && document.activeElement === document.body) { e.preventDefault(); toggleHold(); }
    const pods = openPods(state);
    if (e.key >= '1' && e.key <= '5' && pods[Number(e.key) - 1]) onSort(pods[Number(e.key) - 1]);
  });
}

/* ================= Boot ================= */
document.documentElement.dataset.theme = theme;
initThree();
if (webglReady) { buildBelt(); buildPods(); buildStage(); setStageContent(state.lastTransform, false); }
bindEvents();
renderUI();
refreshScene();
setCameraPreset('hero', true);
wakeScene();
window.cool?.stage?.('shift' + (state.shift + 1));
window.__trashTransform = {
  getState: () => structuredClone(state),
  isDemo: () => demo.active,
  webgl: () => webglReady,
  held: () => held,
  animating: () => Boolean(itemAnim),
  softwareGL: () => isSoftwareGL,
};

