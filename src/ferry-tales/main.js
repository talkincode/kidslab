import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import * as M from './model.mjs';

const SAVE_KEY = 'kidslab.ferry-tales';
const MUTE_KEY = 'kidslab.sound.muted';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function readJSON(k) { try { const v = JSON.parse(localStorage.getItem(k) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } }
const save = readJSON(SAVE_KEY);

const EMOJI = { wolf: '🐺', goat: '🐐', cabbage: '🥬', redParrot: '🦜', blueParrot: '🦜', dog: '🐕', cat: '🐈', bird: '🐦', seeds: '🌻' };

const I18N = {
  zh: {
    doc: '⛵ 摆渡奇遇 · KidsLab', back: '返回平台', title: '摆渡奇遇', chapter: '河上故事', trips: '航行',
    hudBoat: '小船在', hudAboard: '船上', hudBest: '最短航程', controls: '摆渡台', panelTitle: '摆渡台',
    demoStart: '完整演示', demoWhatTag: '这是什么', demoHowTag: '怎么玩', demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始摆渡',
    camHero: '全景', camLeft: '故事岸', camRight: '庆典岸', camTop: '俯瞰', camMap: '状态地图',
    camHint: '拖拽旋转 3D 河流 · 滚轮缩放 · 点船这边的角色上船，再点小船或「开船」',
    viewPlay: '⛵ 摆渡故事', viewMap: '🗺 状态地图',
    startBank: '故事岸', goalBank: '庆典岸', undo: '撤销一步', restart: '重来', hint: '轻提示', aboardEmpty: '空船 · 还能坐 1 位', aboardWith: (n) => n + ' · 座位已满', emptySeat: '空座位', loadEmpty: '🛶 船上：空船，还能坐 1 位乘客', loadWith: (n) => '🛶 船上：' + n + '，座位已满', busyTap: '小船正在航行，靠岸后再操作吧。',
    pickLabel: '船这边的乘客（点 3D 角色也可以）', safetyCard: '河岸守则', logTitle: '航程记录',
    mapLead: '每一座浮岛是一种「安全局面」：谁在哪一岸、船在哪一岸。桥是一次合法航行。',
    mapSolution: '点亮一条最短航线（完成本章后解锁）', mapSolutionOpen: '点亮一条最短航线', legendStart: '起点', legendGoal: '终点', legendCur: '现在', legendSeen: '走过',
    mapTap: '点一座浮岛，看看那一刻两岸都有谁。',
    mapInsight: (n, e, best) => '这章有 ' + n + ' 种安全局面、' + e + ' 条合法航线，最短 ' + best + ' 趟到达庆典岸。',
    stateDetailNone: '还没有选浮岛。',
    stateDetail: (l, r, boat) => '故事岸：' + (l || '空') + ' ｜ 庆典岸：' + (r || '空') + ' ｜ 船在' + boat,
    chapterLabel: (n) => '第 ' + n + ' 章',
    chapterNav: (n, title) => '第 ' + n + ' 章：' + title,
    level1Title: '狼、羊和白菜', level1Mission: '一次带一位；危险搭档不能独处。', level1RuleTitle: '谁不能单独相处？',
    level2Title: '鹦鹉停战日', level2Mission: '鹦鹉会吵架；大狗在场就能劝架。', level2RuleTitle: '谁能让争吵停下来？',
    level3Title: '森林庆典队', level3Mission: '两组危险搭档，共用一只守护狗。', level3RuleTitle: '一位守护者，两条规则',
    wolf: '狼', goat: '羊', cabbage: '白菜', redParrot: '红鹦鹉', blueParrot: '蓝鹦鹉', dog: '大狗', cat: '猫', bird: '小鸟', seeds: '种子',
    pairUnsafe: (a, b) => a + ' 会欺负 ' + b,
    pairArgue: (a, b) => a + ' 和 ' + b + ' 会吵架',
    guardSafe: (guard) => guard + '在场时，危险搭档会保持安全。',
    watched: '⛵ 摆渡人看着', alone: '无人照看',
    pickFirst: '先点船这边的一位乘客，再开船。',
    selected: (name) => name + '上船了。现在可以开船！',
    unselected: (name) => name + '又下船了。你也可以让空船出发。',
    passengerButton: (name, bank, selected) => name + '在' + bank + (selected ? '，已上船' : '，点按让它上船'),
    otherBank: (name, bank) => name + '在' + bank + '，不在船这边',
    onBoat: '在船上',
    sailToRight: '⛵ 开船 · 去庆典岸', sailToLeft: '⛵ 开船 · 回故事岸',
    sailing: (bank) => '小船正驶向' + bank + '…',
    arrived: (bank) => '安全抵达' + bank + '。再看看哪一位该上船。',
    emptyReturn: (bank) => '空船安全抵达' + bank + '。',
    violation: (a, b) => '糟糕！' + a + '和' + b + '被单独留下了！',
    rewind: '嗖——时光倒流！这一步已经撤回，请换个办法。',
    undoDone: '退回上一步。现在可以重新规划。',
    nothingToUndo: '还在故事开头，没有更早的一步啦。',
    restarted: '故事重新翻到这一章的开头。',
    hintPassenger: () => '先看看船这一边有谁：想一想，带走其中一位后，无人照看的那一岸还安全吗？',
    hintEmpty: '这一趟船上没有乘客。想想对岸有谁在等船，再看看无人照看的那一岸。',
    alreadySolved: '大家已经到齐，庆典要开始啦！',
    completeKicker: (n) => '第 ' + n + ' 章完成',
    completeTitle: '所有乘客都安全抵达！',
    completeText: '有时候先返回一步，反而能把故事带向终点。',
    completeStat: (trips, best) => trips <= best ? '只用了 ' + trips + ' 趟，正好是最短航程！' : '用了 ' + trips + ' 趟，最短只要 ' + best + ' 趟，再挑战一次？',
    finalTitle: '金色摆渡人',
    finalText: '你会检查每一步的状态，也会为了最终目标勇敢返回。整本河上故事完成！',
    nextChapter: '翻到下一章', playAgain: '再玩一遍',
    soundOff: '关闭声音', soundOn: '打开声音', themeLabel: '切换主题', lockedChapter: '先完成前一章',
    reactionEat: (a, b) => a + '想欺负' + b + '！',
    reactionArgue: (a, b) => a + ' + ' + b + ' 吵成一团！',
    logStart: '大家都在故事岸，准备出发。',
    logTrip: (i, name, bank) => '第 ' + i + ' 趟：' + (name ? '带' + name : '空船') + ' → ' + bank,
    logBack: '↩ 返回',
    bankSignLeft: '故事岸', bankSignRight: '庆典岸',
    demoSteps: [
      { title: '第 1 步：这是什么', what: '一条河把故事岸和庆典岸分开。几位乘客都想去对岸参加庆典，可小船一次只能带一位乘客，而且必须由摆渡人来划。', how: '你就是摆渡人。先看看两岸的路牌：左边是故事岸，右边是庆典岸。拖动画面可以转动河流。' },
      { title: '第 2 步：谁不能单独留下', what: '摆渡人跟着船走，船不在的那一岸就是「无人照看」。有些搭档单独留在无人照看的岸上会出事，河岸守则里写着是哪几对。', how: '每次靠岸后，看看「无人照看」的那一岸都有谁，再对照河岸守则检查安不安全。' },
      { title: '第 3 步：怎么上船、开船', what: '船靠在哪一岸，那一岸能上船的乘客会亮起光圈。点一位乘客，它会跳上船；再点一次，它会跳回岸上。', how: '也可以点面板上的乘客按钮。选好后，点醒目的「开船」按钮或直接点小船，摆渡人就划桨出发。' },
      { title: '第 4 步：走错了会怎样', what: '如果某一次靠岸后，无人照看的岸上留下了危险搭档，它们会闹起来，摆渡人会赶紧喊停。', how: '出错不扣分：小剧场演完后，小船会自动退回出错前的那一步，你可以换一位乘客再试。用「撤销一步」或「重来」也能重新规划。' },
      { title: '第 5 步：记录与状态地图', what: '顶部会显示已经航行了几趟，以及这一章最少需要几趟。「状态地图」把每一种安全局面画成一座浮岛，桥代表一次合法航行。', how: '想一想：有时要先回到原来的岸，才能接着送下一位。完成本章后，状态地图才会解锁最短航线。现在轮到你来摆渡！' },
    ],
  },
  en: {
    doc: '⛵ Ferry Tales · KidsLab', back: 'Back to platform', title: 'Ferry Tales', chapter: 'River tales', trips: 'Trips',
    hudBoat: 'Boat at', hudAboard: 'Aboard', hudBest: 'Shortest', controls: 'Ferry desk', panelTitle: 'Ferry desk',
    demoStart: 'Guided demo', demoWhatTag: 'What is this', demoHowTag: 'How to play', demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Start ferrying',
    camHero: 'Overview', camLeft: 'Story bank', camRight: 'Festival bank', camTop: 'Top', camMap: 'State map',
    camHint: 'Drag to orbit the 3D river · scroll to zoom · tap a character on the boat side, then tap the boat or Sail',
    viewPlay: '⛵ River story', viewMap: '🗺 State map',
    startBank: 'Story bank', goalBank: 'Festival bank', undo: 'Undo', restart: 'Restart', hint: 'Small hint', aboardEmpty: 'Empty · 1 seat free', aboardWith: (n) => n + ' · full', emptySeat: 'empty seat', loadEmpty: '🛶 Aboard: empty boat, 1 seat free', loadWith: (n) => '🛶 Aboard: ' + n + ', full', busyTap: 'The boat is sailing. Wait until it lands.',
    pickLabel: 'Passengers on the boat side (or tap them in 3D)', safetyCard: 'River rules', logTitle: 'Trip log',
    mapLead: 'Each floating island is one safe situation: who stands on which bank, and where the boat is. A bridge is one legal trip.',
    mapSolution: 'Light up a shortest route (unlocks after this chapter)', mapSolutionOpen: 'Light up a shortest route', legendStart: 'Start', legendGoal: 'Goal', legendCur: 'Now', legendSeen: 'Visited',
    mapTap: 'Tap an island to see who is on each bank.',
    mapInsight: (n, e, best) => 'This chapter has ' + n + ' safe situations and ' + e + ' legal trips; the shortest route takes ' + best + ' trips.',
    stateDetailNone: 'No island selected yet.',
    stateDetail: (l, r, boat) => 'Story bank: ' + (l || 'empty') + ' | Festival bank: ' + (r || 'empty') + ' | boat at ' + boat,
    chapterLabel: (n) => 'Chapter ' + n,
    chapterNav: (n, title) => 'Chapter ' + n + ': ' + title,
    level1Title: 'The Wolf, Goat & Cabbage', level1Mission: 'Carry one passenger at a time; dangerous pairs cannot be left alone.', level1RuleTitle: 'Who cannot stay alone together?',
    level2Title: 'Parrot Truce Day', level2Mission: 'The parrots quarrel; the big dog can keep the peace.', level2RuleTitle: 'Who can stop the quarrel?',
    level3Title: 'Forest Festival Crew', level3Mission: 'Two dangerous pairs share one guardian dog.', level3RuleTitle: 'One guardian, two rules',
    wolf: 'Wolf', goat: 'Goat', cabbage: 'Cabbage', redParrot: 'Red parrot', blueParrot: 'Blue parrot', dog: 'Big dog', cat: 'Cat', bird: 'Little bird', seeds: 'Seeds',
    pairUnsafe: (a, b) => a + ' would bully ' + b,
    pairArgue: (a, b) => a + ' and ' + b + ' would quarrel',
    guardSafe: (guard) => 'When the ' + guard.toLowerCase() + ' is there, dangerous pairs stay safe.',
    watched: '⛵ ferryman watching', alone: 'unattended',
    pickFirst: 'Pick a passenger on the boat side, then sail.',
    selected: (name) => name + ' is aboard. Now you can sail!',
    unselected: (name) => name + ' stepped off. The boat may also sail empty.',
    passengerButton: (name, bank, selected) => name + ' at ' + bank + (selected ? ', aboard' : ', tap to board'),
    otherBank: (name, bank) => name + ' at ' + bank + ', not on the boat side',
    onBoat: 'aboard',
    sailToRight: 'Sail to festival bank', sailToLeft: 'Sail to story bank',
    sailing: (bank) => 'The boat is sailing to the ' + bank.toLowerCase() + '…',
    arrived: (bank) => 'Safely arrived at the ' + bank.toLowerCase() + '. Who should board next?',
    emptyReturn: (bank) => 'The empty boat safely reached the ' + bank.toLowerCase() + '.',
    violation: (a, b) => 'Oh no! ' + a + ' and ' + b + ' were left alone!',
    rewind: 'Whoosh — time rewinds! That step is undone. Try another plan.',
    undoDone: 'Back one step. Plan again.',
    nothingToUndo: 'This is the start of the story; there is no earlier step.',
    restarted: 'The story is back at the start of this chapter.',
    hintPassenger: () => 'Look at who is on the boat side: if one of them leaves, is the unattended bank still safe?',
    hintEmpty: 'No passenger is aboard this trip. Think about who is waiting on the other bank and who is on the unattended bank.',
    alreadySolved: 'Everyone has arrived. Let the festival begin!',
    completeKicker: (n) => 'Chapter ' + n + ' complete',
    completeTitle: 'Everyone arrived safely!',
    completeText: 'Sometimes going back one step is what carries the story to the end.',
    completeStat: (trips, best) => trips <= best ? 'Only ' + trips + ' trips — exactly the shortest route!' : trips + ' trips; the shortest is ' + best + '. Try again?',
    finalTitle: 'Golden Ferryman',
    finalText: 'You checked every state and dared to go back for the final goal. The whole river tale is complete!',
    nextChapter: 'Next chapter', playAgain: 'Play again',
    soundOff: 'Turn sound off', soundOn: 'Turn sound on', themeLabel: 'Toggle theme', lockedChapter: 'Finish the previous chapter first',
    reactionEat: (a, b) => a + ' goes after ' + b + '!',
    reactionArgue: (a, b) => a + ' + ' + b + ' in a big quarrel!',
    logStart: 'Everyone is on the story bank, ready to go.',
    logTrip: (i, name, bank) => 'Trip ' + i + ': ' + (name ? 'with ' + name : 'empty boat') + ' → ' + bank,
    logBack: '↩ return',
    bankSignLeft: 'Story bank', bankSignRight: 'Festival bank',
    demoSteps: [
      { title: 'Step 1: What is this', what: 'A river separates the story bank from the festival bank. Several passengers want to reach the festival, but the boat carries only one passenger and the ferryman must row it.', how: 'You are the ferryman. Read the signs: the story bank is on the left, the festival bank on the right. Drag to orbit the river.' },
      { title: 'Step 2: Who cannot be left alone', what: 'The ferryman travels with the boat, so the other bank is unattended. Some pairs cause trouble when left alone on an unattended bank; the river rules list those pairs.', how: 'After every landing, look at who is on the unattended bank and check the river rules.' },
      { title: 'Step 3: Boarding and sailing', what: 'Passengers who can board on the boat’s bank glow with a ring. Tap one and it hops aboard; tap it again and it hops back ashore.', how: 'You can also use the passenger buttons. Then tap the big Sail button or the boat itself, and the ferryman rows across.' },
      { title: 'Step 4: What if it goes wrong', what: 'If a landing leaves a dangerous pair alone on the unattended bank, they start trouble and the ferryman calls a stop.', how: 'Mistakes cost nothing: after the little scene, the boat goes back to the step before the mistake, and you can try someone else. Undo and Restart also help you replan.' },
      { title: 'Step 5: Trip count and state map', what: 'The top bar shows how many trips you have made and the fewest trips this chapter needs. The state map draws every safe situation as an island, and a bridge is one legal trip.', how: 'Think about it: sometimes you must go back before the next passenger can travel. The shortest route unlocks on the map only after you finish the chapter. Now it is your turn!' },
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
  chapterNumber: $('#chapterNumber'), boatSideText: $('#boatSideText'), trips: $('#tripCount'), bestText: $('#bestText'),
  eyebrow: $('#eyebrow'), levelTitle: $('#levelTitle'), mission: $('#missionText'), chapterNav: $('#chapterNav'), chapterStamp: $('#chapterStamp'),
  playBody: $('#playBody'), mapBody: $('#mapBody'), passengerGrid: $('#passengerGrid'), sail: $('#sailBtn'), undo: $('#undoBtn'),
  restart: $('#restartBtn'), hint: $('#hintBtn'), status: $('#status'), ruleTitle: $('#ruleTitle'), rules: $('#ruleList'), bankCheck: $('#bankCheck'),
  tripLog: $('#tripLog'), aboardText: $('#aboardText'), boatLoad: $('#boatLoad'), mapInsight: $('#mapInsight'), mapSolution: $('#mapSolution'), stateDetail: $('#stateDetail'),
  modal: $('#completeModal'), completeKicker: $('#completeKicker'), completeTitle: $('#completeTitle'), completeText: $('#completeText'),
  completeStat: $('#completeStat'), next: $('#nextBtn'), demoCard: $('#demoCard'), demoBadge: $('#demoBadge'), demoProgress: $('#demoProgress'),
  demoCloseBtn: $('#demoCloseBtn'), demoTitle: $('#demoTitle'), demoWhat: $('#demoWhat'), demoHow: $('#demoHow'), demoPrevBtn: $('#demoPrevBtn'),
  demoNextBtn: $('#demoNextBtn'), camHint: $('#camHint'),
};

/* ================= Game state ================= */
const LEVEL_TEXT = [
  { title: 'level1Title', mission: 'level1Mission', ruleTitle: 'level1RuleTitle' },
  { title: 'level2Title', mission: 'level2Mission', ruleTitle: 'level2RuleTitle' },
  { title: 'level3Title', mission: 'level3Mission', ruleTitle: 'level3RuleTitle' },
];
let levelIndex = 0;
let unlocked = Math.min(M.LEVELS.length - 1, Math.max(0, Number(save.unlocked) || 0));
let completed = new Set(Array.isArray(save.completed) ? save.completed.filter((n) => Number.isInteger(n)) : []);
let state = M.initialState(M.LEVELS[0]);
let selected = null;
let voyagePassenger = null; // 航行中随船的乘客（selected 在开船时清空，船上显示仍要正确）
function aboardId() { return selected || (busy ? voyagePassenger : null); }
let trips = 0;
let history = [];   // { before, passenger }
let tripLog = [];   // { passenger, to }
let busy = false;
let won = false;
let statusMessage = { key: 'pickFirst', args: [] };
let statusKind = '';
let reaction = null; // { a, b, kind, side }
let hintId = null;
let hintEmpty = false;
let actionToken = 0;
let view = 'play';
let mapSelected = null;
let soundOn = (() => { try { return localStorage.getItem(MUTE_KEY) !== 'true'; } catch { return true; } })();
const demo = { active: false, step: 0, autoAdvance: true, timerId: null, saved: null };
const timers = new Set();
function later(fn, ms) { const id = setTimeout(() => { timers.delete(id); fn(); }, reducedMotion ? Math.min(ms, 250) : ms); timers.add(id); return id; }
function clearTimers() { timers.forEach((id) => clearTimeout(id)); timers.clear(); }

const level = () => M.LEVELS[levelIndex];
const itemName = (id) => t(id);
const bankName = (side) => t(side === 0 ? 'startBank' : 'goalBank');
function setStatus(key, ...args) { statusMessage = { key, args }; statusKind = ''; }
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ unlocked, completed: [...completed] })); } catch { /* ignore */ } }
function bestTrips() { const p = M.solve(level()); return p ? p.length : 0; }

/* ================= Sound ================= */
let actx = null;
function ac() {
  if (!soundOn) return null;
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume().catch(() => {}); return actx; } catch { return null; }
}
function tone(frequency, duration = 0.12, delay = 0, type = 'sine', gainValue = 0.09, endFrequency = null) {
  const context = ac(); if (!context) return;
  const o = context.createOscillator(); const g = context.createGain(); const start = context.currentTime + delay;
  o.type = type; o.frequency.setValueAtTime(frequency, start);
  if (endFrequency) o.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
  g.gain.setValueAtTime(0.0001, start); g.gain.exponentialRampToValueAtTime(gainValue, start + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  o.connect(g).connect(context.destination); o.start(start); o.stop(start + duration + 0.03);
}
const sfx = {
  select: () => tone(520, 0.08, 0, 'triangle'),
  board: () => { tone(420, 0.1, 0, 'triangle'); tone(640, 0.12, 0.08, 'triangle'); },
  sail: () => { tone(180, 0.5, 0, 'sine', 0.06, 260); tone(240, 0.4, 0.2, 'triangle', 0.04); },
  undo: () => { tone(300, 0.08); tone(220, 0.1, 0.07); },
  error: () => { tone(190, 0.16, 0, 'sawtooth', 0.06); tone(125, 0.22, 0.14, 'sawtooth', 0.06); },
  rewind: () => tone(700, 0.4, 0, 'sine', 0.05, 180),
  success: () => [523, 659, 784].forEach((f, i) => tone(f, 0.14, i * 0.1, 'triangle')),
  complete: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, i * 0.11, 'triangle')),
};

/* ================= Three.js ================= */
let renderer = null, scene = null, camera = null, controls = null;
let webglReady = false, isSoftwareGL = false, rafId = null, lastFrameTime = 0, sceneClock = 0;
let hemi, keyLight, rimLight;
const groups = { env: new THREE.Group(), banks: new THREE.Group(), water: new THREE.Group(), boat: new THREE.Group(), chars: new THREE.Group(), fx: new THREE.Group(), map: new THREE.Group(), labels: new THREE.Group() };
const anims = [];

function detectSoftwareRenderer(gl) {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const raw = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : String(gl.getParameter(gl.RENDERER) || '');
    return /swiftshader|llvmpipe|software|mesa offscreen/i.test(raw);
  } catch { return false; }
}
function disposeGroup(g) {
  const kids = [...g.children];
  kids.forEach((k) => {
    disposeGroup(k);
    if (k.geometry) k.geometry.dispose();
    const mats = Array.isArray(k.material) ? k.material : k.material ? [k.material] : [];
    mats.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
    g.remove(k);
  });
}
function makeCanvasTexture(draw, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = isSoftwareGL ? 1 : 4;
  return tex;
}
function std(color, o = {}) { return new THREE.MeshStandardMaterial({ color, roughness: o.roughness ?? 0.6, metalness: o.metalness ?? 0.04, ...o }); }
const FONT = '-apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
function mulberry(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

function initThree() {
  try { renderer = new THREE.WebGLRenderer({ canvas: els.scene, antialias: true, alpha: false, powerPreference: 'high-performance' }); }
  catch { els.nogl.hidden = false; return; }
  isSoftwareGL = detectSoftwareRenderer(renderer.getContext());
  renderer.setPixelRatio(isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = !isSoftwareGL;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  scene = new THREE.Scene();
  if (!isSoftwareGL) {
    try { const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; pmrem.dispose(); } catch { /* ignore */ }
  }
  const narrow = window.innerWidth < 960;
  camera = new THREE.PerspectiveCamera(narrow ? 58 : 42, window.innerWidth / window.innerHeight, 0.1, 400);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = 4; controls.maxDistance = 48; controls.maxPolarAngle = Math.PI * 0.49;
  controls.addEventListener('change', wakeScene);
  controls.addEventListener('start', () => { camAnim.active = false; userOrbiting = true; });
  hemi = new THREE.HemisphereLight(0xeaf6ff, 0x3d5a2a, 1.0); scene.add(hemi);
  keyLight = new THREE.DirectionalLight(0xfff1d6, 2.3);
  keyLight.position.set(7, 14, 9);
  if (!isSoftwareGL) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1536, 1536);
    Object.assign(keyLight.shadow.camera, { left: -18, right: 18, top: 16, bottom: -16, near: 1, far: 50 });
    keyLight.shadow.bias = -0.0008;
  }
  scene.add(keyLight);
  rimLight = new THREE.DirectionalLight(0xcfe6ff, 0.55); rimLight.position.set(-8, 6, -9); scene.add(rimLight);
  Object.values(groups).forEach((g) => scene.add(g));
  webglReady = true;
  applyTheme3D();
  bindPointer();
  window.addEventListener('resize', handleResize);
  document.addEventListener('visibilitychange', () => { if (document.hidden && rafId) { cancelAnimationFrame(rafId); rafId = null; } else if (!document.hidden) wakeScene(); });
}

const PALETTE = {
  light: { sky: 0xbfe0ea, fog: 0xcfe8ee, grass: 0x6faa4a, grassAlt: 0x5d963d, water: 0x3f9fc4, waterDeep: 0x1f6f96, sand: 0xe6d2a2, hill: 0x7fae62, hillFar: 0x9cc28a, wood: 0x8a5a32, woodDark: 0x5e3b1e },
  dark: { sky: 0x0b1626, fog: 0x0e1b2c, grass: 0x24402c, grassAlt: 0x1d3524, water: 0x1d4f70, waterDeep: 0x12344e, sand: 0x6d6248, hill: 0x1f3a2c, hillFar: 0x274436, wood: 0x6a4528, woodDark: 0x452c18 },
};
const P = () => PALETTE[theme === 'dark' ? 'dark' : 'light'];

function applyTheme3D() {
  if (!webglReady) return;
  const p = P();
  scene.background = new THREE.Color(p.sky);
  scene.fog = new THREE.Fog(p.fog, 38, 110);
  hemi.intensity = theme === 'dark' ? 0.55 : 1.0;
  keyLight.intensity = theme === 'dark' ? 1.1 : 2.3;
  keyLight.color.set(theme === 'dark' ? 0x9fb8ff : 0xfff1d6);
  buildEnvironment();
  buildBanks();
  rebuildCharacters();
  rebuildMap();
  refreshLabels();
  wakeScene();
}

const BANK_TOP = 0.55;
const RIVER_HALF = 3.4;
const DOCK_X = 3.05;

function grassTexture() {
  const p = P();
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#' + p.grass.toString(16).padStart(6, '0'); ctx.fillRect(0, 0, w, h);
    const rnd = mulberry(7);
    for (let i = 0; i < 1400; i += 1) {
      ctx.fillStyle = rnd() > 0.5 ? '#' + p.grassAlt.toString(16).padStart(6, '0') : 'rgba(255,255,220,0.12)';
      const x = rnd() * w, y = rnd() * h;
      ctx.fillRect(x, y, 2 + rnd() * 3, 3 + rnd() * 5);
    }
  }, 256, 256);
}

let waterMesh = null, waterBase = null, waterRipple = null, waterColorTex = null;
function buildEnvironment() {
  disposeGroup(groups.env);
  disposeGroup(groups.water);
  const p = P();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), std(p.grassAlt, { roughness: 0.97 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.35; groups.env.add(ground);
  // 河流：可波动的水面
  const geo = new THREE.PlaneGeometry(RIVER_HALF * 2 + 0.4, 120, isSoftwareGL ? 12 : 28, isSoftwareGL ? 40 : 90);
  geo.rotateX(-Math.PI / 2);
  const ripple = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#8080ff'; ctx.fillRect(0, 0, w, h);
    const rnd = mulberry(9);
    for (let i = 0; i < 900; i += 1) {
      const x = rnd() * w, y = rnd() * h, len = 6 + rnd() * 18;
      const g = ctx.createLinearGradient(x, y, x + len, y);
      g.addColorStop(0, 'rgba(128,128,255,0)'); g.addColorStop(0.5, rnd() > 0.5 ? 'rgba(200,200,255,0.9)' : 'rgba(70,70,255,0.8)'); g.addColorStop(1, 'rgba(128,128,255,0)');
      ctx.strokeStyle = g; ctx.lineWidth = 1 + rnd() * 1.6;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + len / 2, y + (rnd() - 0.5) * 5, x + len, y); ctx.stroke();
    }
  }, 256, 256);
  ripple.wrapS = ripple.wrapT = THREE.RepeatWrapping; ripple.repeat.set(2, 14); ripple.colorSpace = THREE.NoColorSpace;
  waterRipple = ripple;
  const waterCol = makeCanvasTexture((ctx, w, h) => {
    const dark = theme === 'dark';
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, dark ? '#1b4a66' : '#3d8fae'); g.addColorStop(0.5, dark ? '#245f80' : '#4fa6c4'); g.addColorStop(1, dark ? '#1b4a66' : '#3d8fae');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const rnd = mulberry(13);
    for (let i = 0; i < 700; i += 1) {
      const x = rnd() * w, y = rnd() * h, len = 8 + rnd() * 26;
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.08 + rnd() * 0.28).toFixed(2) + ')';
      ctx.lineWidth = 0.8 + rnd() * 1.4;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y + (rnd() - 0.5) * 2); ctx.stroke();
    }
    // 岸边倒影：两侧偏绿偏暗
    const e1 = ctx.createLinearGradient(0, 0, w * 0.18, 0); e1.addColorStop(0, 'rgba(40,80,40,0.45)'); e1.addColorStop(1, 'rgba(40,80,40,0)');
    ctx.fillStyle = e1; ctx.fillRect(0, 0, w * 0.18, h);
    const e2 = ctx.createLinearGradient(w, 0, w * 0.82, 0); e2.addColorStop(0, 'rgba(40,80,40,0.45)'); e2.addColorStop(1, 'rgba(40,80,40,0)');
    ctx.fillStyle = e2; ctx.fillRect(w * 0.82, 0, w * 0.18, h);
  }, 256, 512);
  waterCol.wrapS = waterCol.wrapT = THREE.RepeatWrapping; waterCol.repeat.set(1, 6);
  waterColorTex = waterCol;
  waterMesh = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: waterColorTex, color: 0xffffff, roughness: 0.08, metalness: 0.05, transparent: true, opacity: 0.86, normalMap: ripple, normalScale: new THREE.Vector2(0.35, 0.35), clearcoat: 1, clearcoatRoughness: 0.06, reflectivity: 0.7 }));
  waterMesh.position.y = 0.02;
  waterBase = Float32Array.from(geo.attributes.position.array);
  groups.water.add(waterMesh);
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(RIVER_HALF * 2 + 0.4, 120), std(p.waterDeep, { roughness: 0.8 }));
  bed.rotation.x = -Math.PI / 2; bed.position.y = -0.3; groups.water.add(bed);
  // 远山
  const rnd = mulberry(3);
  for (let i = 0; i < 14; i += 1) {
    const far = i % 2 === 0;
    const hill = new THREE.Mesh(new THREE.ConeGeometry(7 + rnd() * 6, 6 + rnd() * 6, 7), std(far ? p.hillFar : p.hill, { roughness: 0.95, flatShading: true }));
    hill.position.set(-60 + i * 9 + rnd() * 3, 2.2, -34 - rnd() * 14 - (far ? 10 : 0));
    groups.env.add(hill);
  }
  // 树
  const spots = [[-12, -9, 1.2], [-15, -3, 1.5], [-10, 7, 1.1], [-17, 5, 1.3], [-13, 12, 1.4], [12, -8, 1.3], [16, -2, 1.5], [11, 8, 1.1], [18, 6, 1.2], [13, 13, 1.4], [-8, -14, 1.6], [8, -15, 1.5], [-20, -12, 1.7], [21, -11, 1.6]];
  spots.forEach(([x, z, s], i) => groups.env.add(i % 3 === 0 ? roundTree(x, z, s) : pineTree(x, z, s)));
  // 两岸近景补树和灌木，避免庆典岸大片空草地
  [[7.4, 2.6, 0.85], [8.6, -2.4, 0.75], [6.8, 5.4, 0.7], [-8.2, 3.6, 0.8], [-7.6, -3.8, 0.7]].forEach(([x, z, s], i) => groups.env.add(i % 2 ? roundTree(x, z, s) : pineTree(x, z, s)));
  [[6.2, 1.2], [7.6, 4.4], [6.4, -4.2], [8.8, 0.4], [-6.6, 1.6], [-7.2, 5.2], [-6.4, -1.8]].forEach(([x, z]) => {
    const bush = new THREE.Group();
    [[0, 0.38, 0, 0.42], [0.32, 0.3, 0.12, 0.3], [-0.28, 0.28, -0.1, 0.28]].forEach(([a, b, c, r], i) => {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), std(i % 2 ? 0x3f8a3a : 0x57a046, { roughness: 0.9, flatShading: true }));
      m.position.set(a, b, c); m.castShadow = true; bush.add(m);
    });
    bush.position.set(x, BANK_TOP, z); groups.env.add(bush);
  });
  // 云
  for (let i = 0; i < 5; i += 1) {
    const cloud = new THREE.Group();
    const m = new THREE.MeshStandardMaterial({ color: theme === 'dark' ? 0x3a4a60 : 0xffffff, roughness: 1 });
    [[0, 0, 0, 1.4], [1.3, -0.2, 0.2, 1], [-1.2, -0.25, 0.1, 0.9], [0.4, 0.5, -0.2, 0.9]].forEach(([x, y, z, s]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(s, 12, 10), m); b.position.set(x, y, z); cloud.add(b); });
    cloud.position.set(-30 + i * 15, 13 + (i % 2) * 2, -26 - (i % 3) * 3);
    cloud.userData.speed = 0.25 + i * 0.05;
    groups.env.add(cloud);
  }
  // 芦苇与睡莲
  for (let i = 0; i < 18; i += 1) {
    const side = i % 2 ? 1 : -1;
    const z = -16 + rnd() * 32;
    if (Math.abs(z) < 3.2) continue;
    const reed = new THREE.Group();
    for (let k = 0; k < 4; k += 1) {
      const h = 0.9 + rnd() * 0.7;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, h, 5), std(0x6f8f3a, { roughness: 0.9 }));
      stem.position.set((rnd() - 0.5) * 0.4, h / 2, (rnd() - 0.5) * 0.4); stem.rotation.z = (rnd() - 0.5) * 0.25;
      reed.add(stem);
      const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.22, 3, 6), std(0x7a4a28, { roughness: 0.9 }));
      head.position.set(stem.position.x, h + 0.1, stem.position.z); reed.add(head);
    }
    reed.position.set(side * (RIVER_HALF - 0.15), 0, z);
    groups.env.add(reed);
  }
  for (let i = 0; i < 7; i += 1) {
    const pad = new THREE.Mesh(new THREE.CircleGeometry(0.32 + rnd() * 0.15, 14, 0.3, Math.PI * 1.85), std(0x3f8a45, { roughness: 0.7, side: THREE.DoubleSide }));
    pad.rotation.x = -Math.PI / 2; pad.position.set((rnd() - 0.5) * 4.5, 0.08, (rnd() > 0.5 ? 1 : -1) * (4 + rnd() * 9));
    groups.water.add(pad);
    if (i % 2 === 0) { const fl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), std(0xf7b6d2, { roughness: 0.6 })); fl.position.copy(pad.position).add(new THREE.Vector3(0, 0.06, 0)); groups.water.add(fl); }
  }
  // 前景：近处两岸的芦苇丛、石头和睡莲，避免画面下方空荡
  {
    const rnd = mulberry(17);
    [-1, 1].forEach((side) => {
      for (let c = 0; c < 3; c += 1) {
        const z = 6.5 + c * 3.2 + rnd() * 0.8;
        const clump = new THREE.Group();
        for (let k = 0; k < 7; k += 1) {
          const h = 1.1 + rnd() * 0.9;
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, h, 5), std(0x6f8f3a, { roughness: 0.9 }));
          stem.position.set((rnd() - 0.5) * 0.6, h / 2, (rnd() - 0.5) * 0.6); stem.rotation.z = (rnd() - 0.5) * 0.3;
          clump.add(stem);
          const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.26, 3, 6), std(0x7a4a28, { roughness: 0.9 }));
          head.position.set(stem.position.x, h + 0.12, stem.position.z); clump.add(head);
          if (k % 2 === 0) { const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.9), std(0x7fa347, { side: THREE.DoubleSide })); leaf.position.set(stem.position.x + 0.1, h * 0.55, stem.position.z); leaf.rotation.z = 0.5; clump.add(leaf); }
        }
        clump.position.set(side * (RIVER_HALF - 0.1), -0.05, z);
        groups.env.add(clump);
      }
      for (let k = 0; k < 4; k += 1) {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3 + rnd() * 0.35, 0), std(theme === 'dark' ? 0x555a62 : 0x8f8b82, { roughness: 0.95, flatShading: true }));
        rock.position.set(side * (RIVER_HALF + 0.3 + rnd() * 0.8), BANK_TOP - 0.05, 5 + rnd() * 9);
        rock.rotation.set(rnd(), rnd(), rnd()); rock.castShadow = true; groups.env.add(rock);
      }
    });
    for (let i = 0; i < 5; i += 1) {
      const pad = new THREE.Mesh(new THREE.CircleGeometry(0.34 + rnd() * 0.16, 16, 0.3, Math.PI * 1.85), std(0x3f8a45, { roughness: 0.6, side: THREE.DoubleSide }));
      pad.rotation.x = -Math.PI / 2; pad.position.set((rnd() - 0.5) * 4.2, 0.08, 5.5 + rnd() * 8);
      groups.water.add(pad);
      if (i % 2) { const fl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), std(0xf7b6d2)); fl.position.copy(pad.position).add(new THREE.Vector3(0, 0.06, 0)); groups.water.add(fl); }
    }
  }
  // 夜里的萤火 / 白天的光点
  buildAmbient();
}
function pineTree(x, z, s) {
  const g = new THREE.Group(); const p = P();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.26 * s, 1.4 * s, 7), std(p.woodDark, { roughness: 0.9 }));
  trunk.position.y = 0.7 * s; trunk.castShadow = true; g.add(trunk);
  for (let i = 0; i < 3; i += 1) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry((1.25 - i * 0.28) * s, 1.5 * s, 8), std(theme === 'dark' ? 0x1f4632 : 0x2f7a45, { roughness: 0.85, flatShading: true }));
    cone.position.y = (1.5 + i * 0.85) * s; cone.castShadow = true; g.add(cone);
  }
  g.position.set(x, -0.35 + 0.35, z); g.position.y = 0;
  return g;
}
function roundTree(x, z, s) {
  const g = new THREE.Group(); const p = P();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.28 * s, 1.8 * s, 7), std(p.wood, { roughness: 0.9 }));
  trunk.position.y = 0.9 * s; trunk.castShadow = true; g.add(trunk);
  const cols = theme === 'dark' ? [0x27543a, 0x2e6042] : [0x4f9a45, 0x62ad4f];
  [[0, 2.3, 0, 1.2], [0.7, 2.0, 0.3, 0.85], [-0.65, 2.05, -0.2, 0.9]].forEach(([a, b, c, r], i) => {
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(r * s, 1), std(cols[i % 2], { roughness: 0.85, flatShading: true }));
    crown.position.set(a * s, b * s, c * s); crown.castShadow = true; g.add(crown);
  });
  g.position.set(x, 0, z);
  return g;
}

let fireflies = null;
function buildAmbient() {
  if (fireflies) { groups.env.remove(fireflies); fireflies.geometry.dispose(); fireflies.material.dispose(); fireflies = null; }
  const dark = theme === 'dark';
  const count = dark ? 60 : 18;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3); const base = [];
  const rnd = mulberry(11);
  for (let i = 0; i < count; i += 1) { const x = (rnd() - 0.5) * 36, y = 0.6 + rnd() * 4, z = (rnd() - 0.5) * 30; pos.set([x, y, z], i * 3); base.push([x, y, z, rnd() * 6]); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  fireflies = new THREE.Points(geo, new THREE.PointsMaterial({ color: dark ? 0xd8ff7a : 0xfff1b0, size: dark ? 0.18 : 0.1, transparent: true, opacity: dark ? 0.9 : 0.6, depthWrite: false }));
  fireflies.userData.base = base;
  groups.env.add(fireflies);
}
function updateAmbient() {
  if (!fireflies) return;
  const arr = fireflies.geometry.attributes.position.array;
  fireflies.userData.base.forEach(([x, y, z, ph], i) => { arr[i * 3] = x + Math.sin(sceneClock * 0.6 + ph) * 0.5; arr[i * 3 + 1] = y + Math.sin(sceneClock * 1.1 + ph) * 0.3; arr[i * 3 + 2] = z + Math.cos(sceneClock * 0.5 + ph) * 0.5; });
  fireflies.geometry.attributes.position.needsUpdate = true;
}

/* ---------- banks, docks, signs ---------- */
const bankSigns = [];
function buildBanks() {
  disposeGroup(groups.banks);
  bankSigns.length = 0;
  const p = P();
  const grass = grassTexture();
  [-1, 1].forEach((side) => {
    const bank = new THREE.Group();
    const w = 22;
    const land = new THREE.Mesh(new THREE.BoxGeometry(w, BANK_TOP + 0.35, 44), [std(p.sand, { roughness: 0.95 }), std(p.sand, { roughness: 0.95 }), std(0xffffff, { map: grass, roughness: 0.95 }), std(p.sand), std(p.sand), std(p.sand)]);
    land.position.set(side * (RIVER_HALF + w / 2 - 0.1), (BANK_TOP - 0.35) / 2, 0);
    land.receiveShadow = true;
    bank.add(land);
    // 沙滩斜坡
    const slope = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 44), std(p.sand, { roughness: 0.95 }));
    slope.position.set(side * (RIVER_HALF - 0.25), 0.12, 0); slope.rotation.z = side * 0.35; bank.add(slope);
    // 码头
    const dock = new THREE.Group();
    // 码头缩短，伸进河里的一端停在停靠的小船旁边，过河时船身轮廓不被码头挡住
    for (let i = 0; i < 3; i += 1) {
      const plank = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.08, 1.9, 1, 0.02), std(i % 2 ? 0xa9743f : 0x9a6836, { roughness: 0.8 }));
      plank.position.set(-side * i * 0.46, 0, 0); plank.receiveShadow = true; dock.add(plank);
    }
    [[-side * 1.0, 0.85], [-side * 1.0, -0.85], [0, 0.85], [0, -0.85]].forEach(([x, z]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 1.3, 8), std(p.woodDark, { roughness: 0.85 }));
      post.position.set(x, -0.25, z); dock.add(post);
    });
    dock.position.set(side * (RIVER_HALF + 0.05), BANK_TOP + 0.02, 0);
    bank.add(dock);
    // 岸边路牌
    const sign = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.0, 7), std(p.woodDark)); post.position.y = 1.0; sign.add(post);
    const board = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.62, 0.1, 2, 0.03), std(0xb07a42, { roughness: 0.8 })); board.position.y = 1.85; board.castShadow = true; sign.add(board);
    const face = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: false }));
    face.scale.set(1.9, 0.54, 1); face.position.set(0, 1.85, 0.07); face.center.set(0.5, 0.5); sign.add(face);
    // 故事岸牌子往后挪，避免故事岸镜头里压住「狼」标签
    sign.position.set(side * (RIVER_HALF + 3.6), BANK_TOP, side < 0 ? -5.2 : -3.4);
    sign.rotation.y = side * 0.45;
    bank.add(sign);
    bankSigns.push({ face, side, sign });
    // 石头
    const rnd = mulberry(side > 0 ? 5 : 8);
    for (let i = 0; i < 6; i += 1) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25 + rnd() * 0.3, 0), std(theme === 'dark' ? 0x555a62 : 0x9a968c, { roughness: 0.95, flatShading: true }));
      rock.position.set(side * (RIVER_HALF + 0.6 + rnd() * 1.2), BANK_TOP + 0.1, (rnd() > 0.5 ? 1 : -1) * (3 + rnd() * 8));
      rock.rotation.set(rnd(), rnd(), rnd()); rock.castShadow = true; bank.add(rock);
    }
    // 草丛与野花，填满岸边空地
    const tuftMat = std(theme === 'dark' ? 0x2c5236 : 0x5c9a3c, { roughness: 0.95 });
    const flowerCols = [0xf7f1d0, 0xf4a6c1, 0xf6d34a, 0xffffff, 0xc7a6f2];
    for (let i = 0; i < 46; i += 1) {
      const x = side * (RIVER_HALF + 0.5 + rnd() * 12);
      const z = -18 + rnd() * 36;
      if (Math.abs(z) < 1.4 && Math.abs(x) < RIVER_HALF + 2.6) continue;
      if (rnd() > 0.45) {
        const tuft = new THREE.Group();
        for (let k = 0; k < 5; k += 1) {
          const h = 0.22 + rnd() * 0.22;
          const blade = new THREE.Mesh(new THREE.ConeGeometry(0.035, h, 4), tuftMat);
          blade.position.set((rnd() - 0.5) * 0.18, h / 2, (rnd() - 0.5) * 0.18);
          blade.rotation.z = (rnd() - 0.5) * 0.6; blade.rotation.x = (rnd() - 0.5) * 0.6;
          tuft.add(blade);
        }
        tuft.position.set(x, BANK_TOP, z); bank.add(tuft);
      } else {
        const fl = new THREE.Group();
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.26, 4), tuftMat); stem.position.y = 0.13; fl.add(stem);
        const col = flowerCols[Math.floor(rnd() * flowerCols.length)];
        for (let k = 0; k < 5; k += 1) { const a = (k / 5) * Math.PI * 2; const pet = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), std(col, { roughness: 0.7 })); pet.scale.set(1, 0.4, 0.6); pet.position.set(Math.cos(a) * 0.04, 0.27, Math.sin(a) * 0.04); fl.add(pet); }
        const ctr = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), std(0xf2b632)); ctr.position.y = 0.28; fl.add(ctr);
        fl.position.set(x, BANK_TOP, z); bank.add(fl);
      }
    }
    // 码头旁的系船柱与灯笼
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.7, 10), std(p.woodDark, { roughness: 0.85 }));
    bollard.position.set(side * (RIVER_HALF + 0.55), BANK_TOP + 0.35, 1.45); bollard.castShadow = true; bank.add(bollard);
    const lampPost = new THREE.Group();
    const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.2, 8), std(p.woodDark)); lp.position.y = 1.1; lampPost.add(lp);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffa640, emissiveIntensity: theme === 'dark' ? 2.2 : 0.35, roughness: 0.4 }));
    lantern.scale.set(1, 1.2, 1); lantern.position.y = 2.15; lampPost.add(lantern);
    lampPost.position.set(side * (RIVER_HALF + 1.2), BANK_TOP, -2.2);
    bank.add(lampPost);
    groups.banks.add(bank);
  });
  // 左岸小屋，右岸庆典帐篷与彩旗
  const house = new THREE.Group();
  const walls = new THREE.Mesh(new RoundedBoxGeometry(2.6, 1.8, 2.2, 2, 0.05), std(0xf1e2c4, { roughness: 0.85 })); walls.position.y = 0.9; walls.castShadow = true; house.add(walls);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.3, 4), std(0xb5533a, { roughness: 0.8, flatShading: true })); roof.position.y = 2.45; roof.rotation.y = Math.PI / 4; roof.castShadow = true; house.add(roof);
  const door = new THREE.Mesh(new RoundedBoxGeometry(0.6, 1.0, 0.06, 1, 0.02), std(0x6b4423)); door.position.set(0, 0.5, 1.12); house.add(door);
  [-0.8, 0.8].forEach((x) => { const win = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.06), new THREE.MeshStandardMaterial({ color: 0xffe3a1, emissive: 0xffc35a, emissiveIntensity: theme === 'dark' ? 1.6 : 0.2 })); win.position.set(x, 1.05, 1.12); house.add(win); });
  house.position.set(-(RIVER_HALF + 7.5), BANK_TOP, -6.5); house.rotation.y = 0.5;
  groups.banks.add(house);

  const tent = new THREE.Group();
  const canvas = new THREE.Mesh(new THREE.ConeGeometry(2.3, 2.6, 8), std(0xf4efe2, { roughness: 0.8, flatShading: true })); canvas.position.y = 1.3; canvas.castShadow = true; tent.add(canvas);
  for (let i = 0; i < 4; i += 1) { const stripe = new THREE.Mesh(new THREE.ConeGeometry(2.32, 2.6, 8, 1, true, (i * Math.PI) / 2, Math.PI / 4), std(0xd9483b, { roughness: 0.8, side: THREE.DoubleSide })); stripe.position.y = 1.3; tent.add(stripe); }
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.0, 6), std(0x6b4423)); flagPole.position.y = 3.0; tent.add(flagPole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.35), std(0xf2c14e, { side: THREE.DoubleSide })); flag.position.set(0.32, 3.3, 0); tent.add(flag);
  tent.position.set(RIVER_HALF + 7.8, BANK_TOP, -6.8);
  groups.banks.add(tent);
  // 彩旗绳
  const rope = new THREE.Group();
  const colors = [0xe2557a, 0xf2c14e, 0x4fb3dc, 0x5fbf8a, 0x9b7bff];
  for (let i = 0; i < 9; i += 1) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 3), std(colors[i % colors.length], { side: THREE.DoubleSide }));
    f.rotation.x = Math.PI; f.position.set(RIVER_HALF + 3.2 + i * 0.05, 3.1 - Math.sin((i / 8) * Math.PI) * 0.35, -3.2 + i * 0.0);
    f.position.z = -1.5 - i * 0.55;
    f.userData.flutter = i;
    rope.add(f);
  }
  groups.banks.add(rope);
  refreshLabels();
}

function refreshLabels() {
  bankSigns.forEach(({ face, side }) => {
    const tex = makeCanvasTexture((ctx, w, h) => {
      ctx.fillStyle = '#b07a42'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fff4dc'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const label = (side < 0 ? '🏡 ' : '🎪 ') + t(side < 0 ? 'bankSignLeft' : 'bankSignRight');
      let size = 64; ctx.font = '700 ' + size + 'px ' + FONT;
      while (ctx.measureText(label).width > w - 28 && size > 28) { size -= 2; ctx.font = '700 ' + size + 'px ' + FONT; }
      ctx.fillText(label, w / 2, h / 2 + 2);
    }, 384, 108);
    if (face.material.map) face.material.map.dispose();
    face.material.map = tex; face.material.depthTest = false; face.renderOrder = 3; face.material.needsUpdate = true;
  });
}

/* ---------- textures ---------- */
function woodTexture(base = '#9c6234', dark = '#6b3f1d', planks = 7, vertical = false) {
  const tex = makeCanvasTexture((ctx, w, h) => {
    const rnd = mulberry(21);
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    const n = planks;
    for (let i = 0; i < n; i += 1) {
      const y0 = (i / n) * h;
      ctx.fillStyle = i % 2 ? 'rgba(255,220,170,0.08)' : 'rgba(60,30,10,0.08)';
      ctx.fillRect(0, y0, w, h / n);
      ctx.fillStyle = dark; ctx.fillRect(0, y0, w, 2);
    }
    for (let g = 0; g < 160; g += 1) {
      const y = rnd() * h; const x = rnd() * w;
      ctx.strokeStyle = rnd() > 0.5 ? 'rgba(50,25,8,0.22)' : 'rgba(255,225,180,0.16)';
      ctx.lineWidth = 0.6 + rnd() * 1.2;
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + 30, y + (rnd() - 0.5) * 6, x + 70, y + (rnd() - 0.5) * 6, x + 40 + rnd() * 120, y + (rnd() - 0.5) * 4);
      ctx.stroke();
    }
    for (let k = 0; k < 5; k += 1) { const x = rnd() * w, y = rnd() * h; ctx.fillStyle = 'rgba(55,28,10,0.35)'; ctx.beginPath(); ctx.ellipse(x, y, 4 + rnd() * 4, 2.5 + rnd() * 2, 0, 0, Math.PI * 2); ctx.fill(); }
  }, 256, 256);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  if (vertical) tex.rotation = Math.PI / 2;
  return tex;
}
function furTexture(base, dark) {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    const rnd = mulberry(5);
    for (let i = 0; i < 2600; i += 1) {
      ctx.strokeStyle = rnd() > 0.5 ? dark : 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 1;
      const x = rnd() * w, y = rnd() * h;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 2 + rnd() * 3, y + 4 + rnd() * 5); ctx.stroke();
    }
  }, 256, 256);
}

/* ---------- boat ---------- */
const boat = { root: new THREE.Group(), bob: 0, sail: null, flag: null, wake: null, ring: null };
function buildBoat() {
  disposeGroup(boat.root);
  const p = P();
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-1.25, 0); hullShape.quadraticCurveTo(-1.35, 0.55, -0.9, 0.62); hullShape.lineTo(0.9, 0.62); hullShape.quadraticCurveTo(1.35, 0.55, 1.25, 0); hullShape.quadraticCurveTo(0, -0.25, -1.25, 0);
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.9, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 });
  hullGeo.rotateX(Math.PI / 2); hullGeo.translate(0, 0.42, 0.45);
  const hullWood = woodTexture('#9a5b2e', '#5e3416', 6); hullWood.repeat.set(2, 1);
  const hull = new THREE.Mesh(hullGeo, new THREE.MeshStandardMaterial({ map: hullWood, roughness: 0.48, metalness: 0.02 })); hull.castShadow = true; boat.root.add(hull);
  const deckWood = woodTexture('#c99a62', '#8a6236', 5);
  const inside = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.08, 0.62, 1, 0.02), new THREE.MeshStandardMaterial({ map: deckWood, roughness: 0.7 })); inside.position.y = 0.36; boat.root.add(inside);
  const trim = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.045, 6, 30), std(0x5e3b1e, { roughness: 0.7 })); trim.rotation.x = Math.PI / 2; trim.scale.set(1.05, 0.42, 1); trim.position.y = 0.44; boat.root.add(trim);
  [-0.35, 0.35].forEach((x) => { const seat = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.06, 0.8, 1, 0.02), std(0xc08a4e, { roughness: 0.75 })); seat.position.set(x, 0.46, 0); boat.root.add(seat); });
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.1, 8), std(p.woodDark)); mast.position.set(-0.55, 1.45, 0); boat.root.add(mast);
  const sailGeo = new THREE.PlaneGeometry(1.0, 1.35, 6, 6);
  const sailTex = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#fbf6ea'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e7d3a8';
    for (let i = 0; i < 5; i += 1) ctx.fillRect(0, 18 + i * 48, w, 10);
    ctx.strokeStyle = 'rgba(120,80,40,0.35)'; ctx.lineWidth = 3;
    for (let i = 1; i < 4; i += 1) { ctx.beginPath(); ctx.moveTo(0, i * h / 4); ctx.lineTo(w, i * h / 4); ctx.stroke(); }
  }, 128, 192);
  boat.sail = new THREE.Mesh(sailGeo, new THREE.MeshStandardMaterial({ map: sailTex, roughness: 0.88, side: THREE.DoubleSide }));
  // 帆面朝向河的流向，桌面全景能看到帆布；竖屏侧视时帆是侧面，不会挡住摆渡人
  boat.sail.position.set(-0.55, 1.7, 0); boat.sail.rotation.y = 0; boat.sail.scale.set(0.72, 0.78, 1); boat.sail.userData.base = Float32Array.from(sailGeo.attributes.position.array);
  boat.root.add(boat.sail);
  boat.flag = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.2), std(0xe2557a, { side: THREE.DoubleSide })); boat.flag.position.set(-0.36, 2.45, 0); boat.root.add(boat.flag);
  // 船灯
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffb347, emissiveIntensity: theme === 'dark' ? 2 : 0.3 }));
  lamp.position.set(1.15, 0.62, 0); boat.root.add(lamp);
  // 船桨：两侧各一支，航行时划动
  boat.oars = [];
  [-1, 1].forEach((sd) => {
    const pivot = new THREE.Group();
    pivot.position.set(-0.1, 0.6, sd * 0.5);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 1.9, 8), new THREE.MeshStandardMaterial({ map: woodTexture('#b9854c', '#7a5228', 3), roughness: 0.6 }));
    shaft.position.y = -0.55; pivot.add(shaft);
    const blade = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), std(0xa8743f, { roughness: 0.55 }));
    blade.scale.set(0.55, 1.9, 0.22); blade.position.y = -1.5; pivot.add(blade);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 8), std(0x5e3b1e)); grip.position.y = 0.36; pivot.add(grip);
    const lock = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 6, 12), std(0x3d3d3d, { metalness: 0.6, roughness: 0.4 })); lock.position.set(-0.1, 0.64, sd * 0.5); boat.root.add(lock);
    pivot.rotation.x = sd * 0.42;
    pivot.userData.side = sd;
    boat.root.add(pivot);
    boat.oars.push(pivot);
  });
  // 船头缆绳
  const ropeCoil = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.035, 8, 18), std(0xd8c49a, { roughness: 0.95 }));
  ropeCoil.rotation.x = Math.PI / 2; ropeCoil.position.set(0.95, 0.44, 0.12); boat.root.add(ropeCoil);
  // 摆渡人
  boat.ferryman = makeFerryman();
  boat.ferryman.position.set(-0.62, 0.4, 0);
  boat.ferryman.rotation.y = Math.PI / 2 - 0.55;
  boat.root.add(boat.ferryman);
  boat.ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.05, 8, 40), new THREE.MeshBasicMaterial({ color: 0xffd45a, transparent: true, opacity: 0.0 }));
  boat.ring.rotation.x = Math.PI / 2; boat.ring.position.y = 0.1; boat.root.add(boat.ring);
  boat.wake = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.0, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide }));
  boat.wake.rotation.x = -Math.PI / 2; boat.wake.position.y = 0.06; groups.fx.add(boat.wake);
  boat.root.scale.setScalar(1.25);
  groups.boat.add(boat.root);
  boat.root.traverse((o) => { o.userData.boat = true; });
}

function makeFerryman() {
  const g = new THREE.Group();
  const skin = std(0xf1c9a0, { roughness: 0.7 });
  const coat = std(0x2f5d8a, { roughness: 0.8 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.28, 4, 12), coat); torso.position.y = 0.42; torso.castShadow = true; g.add(torso);
  const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.215, 0.22, 14, 1, true), std(0xd98b3a, { roughness: 0.85, side: THREE.DoubleSide })); vest.position.y = 0.42; g.add(vest);
  const head = new THREE.Group(); head.position.y = 0.86; g.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 14), skin); skull.castShadow = true; head.add(skull);
  eyes(head, 0.16, 0.02, 0, 0.8);
  [-1, 1].forEach((sd) => { const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), std(0xf0a08c, { roughness: 0.9 })); cheek.position.set(0.15, -0.05, sd * 0.09); head.add(cheek); });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.01, 5, 12, Math.PI), std(0x7a3b2e)); smile.position.set(0.18, -0.07, 0); smile.rotation.y = Math.PI / 2; smile.rotation.x = Math.PI; head.add(smile);
  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), std(0xe8e2d6, { roughness: 0.95 })); beard.scale.set(0.7, 0.8, 0.95); beard.position.set(0.08, -0.1, 0); head.add(beard);
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.12, 16), std(0xe6c36a, { roughness: 0.9 })); hat.position.y = 0.17; head.add(hat);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.025, 20), std(0xd9b256, { roughness: 0.9 })); brim.position.y = 0.12; head.add(brim);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.222, 0.04, 16), std(0xb23a3a)); band.position.y = 0.14; head.add(band);
  g.userData.head = head;
  boat.ferryHead = head;
  boat.arms = [];
  [-1, 1].forEach((sd) => {
    const arm = new THREE.Group(); arm.position.set(0.02, 0.58, sd * 0.22);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.3, 3, 8), coat); upper.position.set(0.14, -0.08, sd * 0.06); upper.rotation.z = -1.15; arm.add(upper);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), skin); hand.position.set(0.3, -0.02, sd * 0.1); arm.add(hand);
    g.add(arm); boat.arms.push(arm);
  });
  [-1, 1].forEach((sd) => { const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.18, 3, 8), std(0x3b3a44)); leg.position.set(0.16, 0.12, sd * 0.09); leg.rotation.z = Math.PI / 2; g.add(leg); const boot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), std(0x2a211c)); boot.scale.set(1.3, 0.7, 0.9); boot.position.set(0.3, 0.08, sd * 0.09); g.add(boot); });
  g.scale.setScalar(0.95);
  return g;
}

/* ---------- characters ---------- */
const chars = new Map(); // id -> { root, parts }
function eyes(g, x, y, z, s = 1, color = 0x1b1410) {
  [-1, 1].forEach((sd) => {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.045 * s, 10, 8), std(color, { roughness: 0.3 }));
    e.position.set(x, y + sd * 0, z + sd * 0.11 * s); g.add(e);
    const hi = new THREE.Mesh(new THREE.SphereGeometry(0.016 * s, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    hi.position.set(x + 0.035 * s, y + 0.018 * s, z + sd * 0.11 * s + 0.012); g.add(hi);
  });
  if (g.userData.noCheeks) return;
}
function faceDetails(head, x, y, z, s = 1, cheek = 0xf2a0a0, brow = null) {
  [-1, 1].forEach((sd) => {
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.04 * s, 8, 6), std(cheek, { roughness: 0.9 }));
    c.scale.set(0.5, 0.7, 1); c.position.set(x, y - 0.07 * s, z + sd * 0.17 * s); head.add(c);
    if (brow !== null) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.02 * s, 0.018 * s, 0.09 * s), std(brow)); b.position.set(x + 0.01 * s, y + 0.09 * s, z + sd * 0.11 * s); b.rotation.x = sd * 0.35; head.add(b); }
  });
}
function quadruped(o) {
  const g = new THREE.Group();
  const furTex = furTexture('#' + o.color.toString(16).padStart(6, '0'), o.furDark || 'rgba(0,0,0,0.25)');
  const fur = new THREE.MeshStandardMaterial({ map: furTex, roughness: 0.92 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 16), fur); body.scale.set(1.35, 0.95, 0.9); body.position.y = 0.5; body.castShadow = true; g.add(body);
  if (o.belly) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), std(o.belly, { roughness: 0.85 })); b.scale.set(1.2, 0.8, 0.85); b.position.set(0.08, 0.4, 0); g.add(b); }
  [[-0.28, 0.16], [0.26, 0.16], [-0.28, -0.16], [0.26, -0.16]].forEach(([x, z]) => { const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.26, 3, 8), fur); leg.position.set(x, 0.2, z); leg.castShadow = true; g.add(leg); });
  const head = new THREE.Group(); head.position.set(0.46, 0.86, 0); g.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), fur); skull.scale.set(1, 0.95, 0.95); skull.castShadow = true; head.add(skull);
  g.userData.head = head;
  return g;
}
function makeWolf() {
  const g = quadruped({ color: 0x7d828c, belly: 0xc9ccd2 });
  const head = g.userData.head;
  const muzzle = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 10), std(0xb9bcc4)); muzzle.rotation.z = -Math.PI / 2; muzzle.position.set(0.3, -0.06, 0); head.add(muzzle);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), std(0x1b1410)); nose.position.set(0.45, -0.04, 0); head.add(nose);
  [-1, 1].forEach((s) => { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 6), std(0x6a6f79)); ear.position.set(-0.05, 0.27, s * 0.13); head.add(ear); const inner = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 6), std(0xd9a0a8)); inner.position.set(-0.02, 0.26, s * 0.13); head.add(inner); });
  eyes(head, 0.2, 0.06, 0, 1);
  faceDetails(head, 0.2, 0.06, 0, 1, 0xb9a3a8, 0x3a3d45);
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.42, 3, 8), std(0x6a6f79)); tail.position.set(-0.55, 0.62, 0); tail.rotation.z = 0.9; g.add(tail);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), std(0xd9dbe0)); tip.position.set(-0.74, 0.84, 0); g.add(tip);
  g.userData.tail = tail;
  return g;
}
function makeGoat() {
  const g = quadruped({ color: 0xf3efe6, belly: 0xffffff });
  const head = g.userData.head;
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), std(0xe8dcc8)); muzzle.position.set(0.24, -0.08, 0); head.add(muzzle);
  [-1, 1].forEach((s) => {
    const horn = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 6, 12, Math.PI * 1.2), std(0xbfa77a, { roughness: 0.6 })); horn.position.set(-0.06, 0.26, s * 0.1); horn.rotation.y = Math.PI / 2; horn.rotation.x = s * 0.3; head.add(horn);
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.16, 3, 6), std(0xe8dcc8)); ear.position.set(-0.08, 0.12, s * 0.26); ear.rotation.x = s * 1.2; head.add(ear);
  });
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 6), std(0xffffff)); beard.position.set(0.2, -0.24, 0); beard.rotation.x = Math.PI; head.add(beard);
  eyes(head, 0.2, 0.05, 0, 1);
  faceDetails(head, 0.21, 0.05, 0, 1, 0xf3c2c2);
  [-1, 1].forEach((sd) => { const fluff = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), std(0xfbf8f0, { roughness: 1 })); fluff.position.set(-0.1 + sd * 0.05, 0.62, sd * 0.2); g.add(fluff); });
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), std(0xffffff)); tail.position.set(-0.5, 0.66, 0); g.add(tail);
  return g;
}
function makeDog() {
  const g = quadruped({ color: 0xb5793f, belly: 0xecd2a8 });
  const head = g.userData.head;
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), std(0xecd2a8)); muzzle.scale.set(1.2, 0.8, 0.9); muzzle.position.set(0.24, -0.08, 0); head.add(muzzle);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), std(0x1b1410)); nose.position.set(0.38, -0.04, 0); head.add(nose);
  [-1, 1].forEach((s) => { const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.2, 3, 8), std(0x7d4f24)); ear.position.set(-0.04, 0.02, s * 0.24); ear.rotation.x = s * 0.25; head.add(ear); });
  eyes(head, 0.2, 0.07, 0, 1);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 6, 18), std(0xc43c3c)); collar.position.set(0.34, 0.66, 0); collar.rotation.y = Math.PI / 2; g.add(collar);
  const tag = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), std(0xf2c14e, { metalness: 0.6, roughness: 0.3 })); tag.position.set(0.36, 0.46, 0); g.add(tag);
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.3, 3, 8), std(0xb5793f)); tail.position.set(-0.55, 0.72, 0); tail.rotation.z = -0.7; g.add(tail);
  g.userData.tail = tail;
  return g;
}
function makeCat() {
  const g = quadruped({ color: 0xe39a4a, belly: 0xf7e2c2 });
  g.scale.setScalar(0.85);
  const head = g.userData.head;
  [-1, 1].forEach((s) => { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 4), std(0xe39a4a)); ear.position.set(-0.02, 0.27, s * 0.13); head.add(ear); });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), std(0xd97a8a)); nose.position.set(0.26, -0.04, 0); head.add(nose);
  eyes(head, 0.21, 0.05, 0, 1, 0x2f6b3a);
  for (let i = 0; i < 3; i += 1) { const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.33 - i * 0.01, 0.025, 5, 18, Math.PI), std(0xb86f2a)); stripe.position.set(-0.15 + i * 0.16, 0.52, 0); stripe.rotation.y = Math.PI / 2; g.add(stripe); }
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 6, 18, Math.PI * 1.1), std(0xe39a4a)); tail.position.set(-0.5, 0.7, 0); tail.rotation.y = Math.PI / 2; g.add(tail);
  g.userData.tail = tail;
  return g;
}
function makeCabbage() {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 16), std(0xd4ee96, { roughness: 0.62 })); core.scale.set(1, 0.92, 1); core.position.y = 0.4; core.castShadow = true; g.add(core);
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 + 0.4;
    const wrap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), std(i % 2 ? 0xc6e67e : 0xb5dc68, { roughness: 0.7 }));
    wrap.scale.set(0.85, 0.72, 0.28); wrap.position.set(Math.cos(a) * 0.16, 0.46, Math.sin(a) * 0.16); wrap.rotation.y = -a; wrap.castShadow = true; g.add(wrap);
  }
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), std(i % 2 ? 0x7fbf4d : 0x6cae42, { roughness: 0.75 }));
    leaf.scale.set(1, 0.35, 0.75); leaf.position.set(Math.cos(a) * 0.26, 0.26, Math.sin(a) * 0.26); leaf.rotation.y = -a; leaf.rotation.z = Math.cos(a) * 0.5; leaf.rotation.x = -Math.sin(a) * 0.5;
    leaf.castShadow = true; g.add(leaf);
  }
  eyes(g, 0.33, 0.42, 0, 0.9);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 5, 12, Math.PI), std(0x3b5a22)); smile.position.set(0.35, 0.32, 0); smile.rotation.y = Math.PI / 2; smile.rotation.x = Math.PI; g.add(smile);
  return g;
}
function makeBird(body, wing, size = 1, parrot = false) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), std(body, { roughness: 0.7 })); b.scale.set(1, 1.15, 0.95); b.position.y = 0.42; b.castShadow = true; g.add(b);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), std(0xfff1d6, { roughness: 0.8 })); belly.scale.set(0.7, 1, 0.9); belly.position.set(0.14, 0.38, 0); g.add(belly);
  const head = new THREE.Group(); head.position.set(0.06, 0.78, 0); g.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 14), std(body, { roughness: 0.7 })); head.add(skull);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.07, parrot ? 0.2 : 0.16, 8), std(parrot ? 0x2b2b2b : 0xf2a93b)); beak.rotation.z = -Math.PI / 2; beak.position.set(0.22, -0.03, 0); head.add(beak);
  if (parrot) { const hook = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.1, 6), std(0x2b2b2b)); hook.position.set(0.3, -0.1, 0); hook.rotation.x = Math.PI; head.add(hook); }
  eyes(head, 0.14, 0.05, 0, 0.85);
  [-1, 1].forEach((s) => { const w = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), std(wing, { roughness: 0.75 })); w.scale.set(0.9, 1.1, 0.3); w.position.set(-0.04, 0.44, s * 0.24); g.add(w); });
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.1, parrot ? 0.5 : 0.3, 6), std(wing)); tail.position.set(-0.32, parrot ? 0.3 : 0.42, 0); tail.rotation.z = parrot ? 2.4 : 1.9; g.add(tail);
  [-1, 1].forEach((s) => { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 5), std(0xd98a3a)); leg.position.set(0, 0.08, s * 0.07); g.add(leg); });
  g.scale.setScalar(size);
  g.userData.head = head;
  return g;
}
function makeSeeds() {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.36, 14), std(0xc26a3a, { roughness: 0.8 })); pot.position.y = 0.18; pot.castShadow = true; g.add(pot);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 6, 20), std(0xa8552c)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.36; g.add(rim);
  const soil = new THREE.Mesh(new THREE.CircleGeometry(0.28, 16), std(0x4a3220)); soil.rotation.x = -Math.PI / 2; soil.position.y = 0.37; g.add(soil);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.6, 6), std(0x4f8f3a)); stem.position.y = 0.66; g.add(stem);
  [-1, 1].forEach((s) => { const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), std(0x62ad4f)); leaf.scale.set(1.4, 0.25, 0.7); leaf.position.set(s * 0.14, 0.62, 0); leaf.rotation.z = s * 0.5; g.add(leaf); });
  const center = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), std(0x6b4423, { roughness: 0.9 })); center.position.set(0, 1.02, 0.04); g.add(center);
  for (let i = 0; i < 12; i += 1) { const a = (i / 12) * Math.PI * 2; const petal = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), std(0xf6c431, { roughness: 0.6 })); petal.scale.set(1.5, 0.55, 0.35); petal.position.set(Math.cos(a) * 0.24, 1.02 + Math.sin(a) * 0.24, 0.02); petal.rotation.z = a; g.add(petal); }
  eyes(center, 0.12, 0.02, 0, 0.8);
  return g;
}
const MAKERS = {
  wolf: makeWolf, goat: makeGoat, cabbage: makeCabbage, dog: makeDog, cat: makeCat, seeds: makeSeeds,
  redParrot: () => makeBird(0xd9413b, 0xf2c14e, 1.05, true),
  blueParrot: () => makeBird(0x3b78d9, 0x5fd0c4, 1.05, true),
  bird: () => makeBird(0x6aa8e0, 0x4a86c4, 0.8, false),
};

function labelSprite(text, o = {}) {
  const tex = makeCanvasTexture((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = o.bg || 'rgba(255,252,244,0.92)';
    const r = 34; ctx.beginPath(); ctx.moveTo(r, 6); ctx.arcTo(w - 6, 6, w - 6, h - 6, r); ctx.arcTo(w - 6, h - 6, 6, h - 6, r); ctx.arcTo(6, h - 6, 6, 6, r); ctx.arcTo(6, 6, w - 6, 6, r); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = o.border || 'rgba(31,127,168,0.8)'; ctx.stroke();
    ctx.fillStyle = o.color || '#1f2c33'; ctx.font = '700 52px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 2);
  }, 256, 96);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(1.25, 0.47, 1);
  sp.renderOrder = 5;
  return sp;
}

function slotOf(id) { return Math.max(0, level().items.indexOf(id)); }
function rebuildCharacters() {
  disposeGroup(groups.chars);
  chars.clear();
  level().items.forEach((id) => {
    const root = new THREE.Group();
    const body = (MAKERS[id] || makeGoat)();
    root.add(body);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.035, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffd45a, transparent: true, opacity: 0 }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.03; root.add(ring);
    const label = labelSprite(EMOJI[id] + ' ' + itemName(id));
    label.position.set(0, id === 'seeds' ? 1.62 : 1.42, 0);
    label.scale.set(1.02, 0.4, 1);
    root.add(label);
    root.traverse((o) => { o.userData.charId = id; });
    root.scale.setScalar(1.35);
    groups.chars.add(root);
    chars.set(id, { root, body, ring, label, phase: Math.random() * 6, hop: 0 });
  });
  placeCharacters(true);
}

/* 角色站位：每岸按固定槽位排列 */
function slotPosition(side, slot, count) {
  // 沿河岸前后排开，靠近码头，避免跑到右侧面板底下
  const rows = count <= 2 ? [[0, 1.6], [0, -1.3]] : count === 3 ? [[0, 2.3], [0.15, -1.5], [1.9, 0.5]] : [[0, 2.6], [0, -1.9], [1.9, 1.0], [2.0, -0.8]];
  // 竖屏侧视时屏幕左右就是河岸前后，把角色沿河岸拉开，标签才不会叠在一起
  const portraitRows = count <= 2 ? [[0, 2.4], [0, -2.2]] : count === 3 ? [[0, 3.3], [0, -3.1], [1.8, -1.5]] : [[0, 3.6], [0, -3.4], [1.8, 1.5], [1.8, -1.5]];
  const [dx, z] = (isPortrait() ? portraitRows : rows)[Math.min(slot, rows.length - 1)];
  const x = isPortrait()
    ? (side === 0 ? -(RIVER_HALF + 0.85) - dx : (RIVER_HALF + 0.85) + dx)
    : (side === 0 ? -(RIVER_HALF + 2.0) - dx : (RIVER_HALF + 1.5) + dx * 0.6);
  return new THREE.Vector3(x, BANK_TOP, z);
}
const boatTargetX = () => (state.boat === 0 ? -DOCK_X : DOCK_X);
function placeCharacters(instant = false) {
  const items = level().items;
  [0, 1].forEach((side) => {
    const onBank = items.filter((id, i) => state.pos[i] === side && !(selected === id && side === state.boat));
    onBank.forEach((id, slot) => {
      const c = chars.get(id); if (!c) return;
      const target = slotPosition(side, slot, onBank.length);
      moveCharTo(c, target, instant, side === 0 ? -Math.PI / 2 + 0.55 : Math.PI / 2 - 0.55);
    });
  });
  if (selected) {
    const c = chars.get(selected);
    if (c) {
      const bx = boat.root.position.x || boatTargetX();
      moveCharTo(c, new THREE.Vector3(bx + 0.35, 0.42, 0), instant, state.boat === 0 ? -Math.PI / 2 + 0.3 : Math.PI / 2 - 0.3, true);
    }
  }
}
function moveCharTo(c, target, instant, faceY, onBoat = false) {
  c.onBoat = onBoat;
  if (instant || reducedMotion || !webglReady) { c.root.position.copy(target); c.root.rotation.y = faceY; c.anim = null; return; }
  if (c.target && c.target.distanceTo(target) < 0.01) return;
  c.target = target.clone();
  const from = c.root.position.clone();
  const startFace = c.root.rotation.y;
  let e = 0;
  c.anim = { update(dt) {
    e = Math.min(1, e + dt / 0.55);
    const k = e < 0.5 ? 2 * e * e : 1 - Math.pow(-2 * e + 2, 2) / 2;
    c.root.position.lerpVectors(from, target, k);
    c.root.position.y += Math.sin(e * Math.PI) * 0.55;
    c.root.rotation.y = startFace + (faceY - startFace) * k;
    if (e >= 1) { c.root.position.copy(target); c.anim = null; return false; }
    return true;
  } };
}

/* ---------- state map ---------- */
const mapNodes = new Map();
let mapEdges = [];
function rebuildMap() {
  disposeGroup(groups.map);
  mapNodes.clear(); mapEdges = [];
  const graph = M.stateGraph(level());
  const start = M.stateKey(M.initialState(level()));
  const goal = M.stateKey(M.goalState(level()));
  // 按到起点的距离分层
  const dist = new Map([[start, 0]]);
  const adj = new Map();
  graph.edges.forEach(([a, b]) => { if (!adj.has(a)) adj.set(a, []); if (!adj.has(b)) adj.set(b, []); adj.get(a).push(b); adj.get(b).push(a); });
  const q = [start];
  while (q.length) { const k = q.shift(); (adj.get(k) || []).forEach((n) => { if (!dist.has(n)) { dist.set(n, dist.get(k) + 1); q.push(n); } }); }
  const layers = new Map();
  graph.nodes.forEach((s) => { const k = stateKeyOf(s); const d = dist.get(k) ?? 99; if (!layers.has(d)) layers.set(d, []); layers.get(d).push(s); });
  const ds = [...layers.keys()].sort((a, b) => a - b);
  const span = Math.max(1, ds.length - 1);
  ds.forEach((d, li) => {
    const list = layers.get(d);
    list.sort((a, b) => stateKeyOf(a).localeCompare(stateKeyOf(b)));
    list.forEach((s, i) => {
      const k = stateKeyOf(s);
      const x = -7.5 + (li / span) * 15;
      const z = (i - (list.length - 1) / 2) * 2.3;
      const island = new THREE.Group();
      const rock = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.55, 0.5, 9), std(theme === 'dark' ? 0x4a5260 : 0x9a8f7a, { roughness: 0.95, flatShading: true }));
      rock.position.y = -0.25; island.add(rock);
      const topColor = k === start ? 0x3b82c4 : k === goal ? 0xe0a526 : 0x6faa4a;
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.85, 0.1, 18), std(topColor, { roughness: 0.8 }));
      top.position.y = 0.04; island.add(top);
      // 岛上小旗表示船在哪一岸
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 5), std(0x5e3b1e)); pole.position.set(s.boat === 0 ? -0.55 : 0.55, 0.38, -0.5); island.add(pole);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.16), std(0xf4efe2, { side: THREE.DoubleSide })); fl.position.set((s.boat === 0 ? -0.55 : 0.55) + 0.13, 0.6, -0.5); island.add(fl);
      // 乘客小珠：左半边=故事岸，右半边=庆典岸
      const colors = { wolf: 0x7d828c, goat: 0xf3efe6, cabbage: 0x7fbf4d, dog: 0xb5793f, cat: 0xe39a4a, bird: 0x6aa8e0, seeds: 0xf6c431, redParrot: 0xd9413b, blueParrot: 0x3b78d9 };
      [0, 1].forEach((side) => {
        const ids = M.bankItems(level(), s, side);
        ids.forEach((id, j) => {
          const bead = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), std(colors[id] ?? 0xffffff, { roughness: 0.5 }));
          bead.position.set(side === 0 ? -0.32 : 0.32, 0.2, (j - (ids.length - 1) / 2) * 0.3);
          island.add(bead);
        });
      });
      const halo = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.05, 8, 36), new THREE.MeshBasicMaterial({ color: 0xe2557a, transparent: true, opacity: 0 }));
      halo.rotation.x = Math.PI / 2; halo.position.y = 0.1; island.add(halo);
      island.position.set(x, 6.2 + Math.sin(li * 1.3) * 0.3, z - 1.5);
      island.traverse((o) => { o.userData.mapKey = k; });
      groups.map.add(island);
      mapNodes.set(k, { island, state: s, halo, top, base: island.position.clone(), phase: li + i });
    });
  });
  graph.edges.forEach(([a, b]) => {
    const na = mapNodes.get(a), nb = mapNodes.get(b);
    if (!na || !nb) return;
    const curve = new THREE.QuadraticBezierCurve3(na.base, na.base.clone().lerp(nb.base, 0.5).add(new THREE.Vector3(0, -0.35, 0)), nb.base);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.035, 6, false), new THREE.MeshStandardMaterial({ color: 0xd8c7a0, roughness: 0.7, transparent: true, opacity: 0.85 }));
    groups.map.add(tube);
    mapEdges.push({ a, b, tube });
  });
  groups.map.visible = view === 'map';
  updateMapHighlight();
}
function stateKeyOf(s) { return M.stateKey(s); }

function updateMapHighlight() {
  if (!mapNodes.size) return;
  const cur = M.stateKey(state);
  const visited = new Set([M.stateKey(M.initialState(level()))]);
  history.forEach((h) => visited.add(M.stateKey(h.before)));
  visited.add(cur);
  const sol = els.mapSolution.checked && completed.has(levelIndex) ? M.solutionStates(level()) : [];
  const solEdges = new Set();
  for (let i = 0; i + 1 < sol.length; i += 1) solEdges.add([sol[i], sol[i + 1]].sort().join('~'));
  mapNodes.forEach((n, k) => {
    let op = 0;
    if (k === cur) op = 0.95;
    else if (k === mapSelected) op = 0.8;
    else if (sol.includes(k)) op = 0.55;
    else if (visited.has(k)) op = 0.35;
    n.halo.material.opacity = op;
    n.halo.material.color.set(k === cur ? 0xe2557a : k === mapSelected ? 0x4fb3dc : sol.includes(k) ? 0xf2c14e : 0x5fbf8a);
  });
  mapEdges.forEach((e) => {
    const on = solEdges.has([e.a, e.b].sort().join('~'));
    e.tube.material.color.set(on ? 0xf2c14e : 0xd8c7a0);
    e.tube.material.emissive = new THREE.Color(on ? 0xa8741a : 0x000000);
    e.tube.scale.set(on ? 2.2 : 1, 1, on ? 2.2 : 1);
  });
}

/* ---------- fx ---------- */
function burst(pos, colors, count = 60) {
  if (!webglReady) return;
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshBasicMaterial({ color: colors[i % colors.length] }));
    m.position.copy(pos);
    groups.fx.add(m);
    parts.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 5, 3 + Math.random() * 4, (Math.random() - 0.5) * 5) });
  }
  let life = 0;
  anims.push({ update(dt) {
    life += dt;
    parts.forEach((p) => { p.v.y -= 6 * dt; p.m.position.addScaledVector(p.v, dt); p.m.rotation.x += dt * 5; p.m.rotation.y += dt * 4; });
    if (life > 1.8) { parts.forEach((p) => { groups.fx.remove(p.m); p.m.geometry.dispose(); p.m.material.dispose(); }); return false; }
    return true;
  } });
}
let reactionSprite = null;
function showReaction(text) {
  if (!webglReady) return;
  if (reactionSprite) { groups.fx.remove(reactionSprite); reactionSprite.material.map.dispose(); reactionSprite.material.dispose(); reactionSprite = null; }
  const banner = document.getElementById('sceneBanner');
  if (banner) { banner.hidden = !text; banner.textContent = text ? '✋ ' + text : ''; }
  if (!text) return;
  if (isPortrait() || demo.active) return;
  reactionSprite = labelSprite(text.replace(/\n/g, ' '), { bg: 'rgba(196,60,60,0.92)', color: '#fff', border: 'rgba(255,255,255,0.8)' });
  reactionSprite.scale.set(2.3, 0.86, 1);
  const side = reaction ? reaction.side : 1 - state.boat;
  reactionSprite.position.set(side === 0 ? -(RIVER_HALF + 1.6) : RIVER_HALF + 1.6, BANK_TOP + 2.6, 2.4);
  groups.fx.add(reactionSprite);
}

/* ---------- camera ---------- */
const PORTRAIT_CAMERAS = (dl) => ({
  hero: window.innerHeight < 760 ? { pos: [19.5 + dl, 16.5 + dl, 0.6], look: [0, -1.6, 0.6] } : { pos: [15.5 + dl, 13.5 + dl, 0.6], look: [0, -0.4, 0.6] },
  left: { pos: [-3.2, 6.2, 9.5], look: [-5.2, 0.6, -0.2] },
  right: { pos: [3.2, 6.2, 9.5], look: [5.2, 0.6, -0.2] },
  top: { pos: [-0.4, 30 + dl, 6], look: [-0.4, 0, -1.5] },
  map: { pos: [0, 17, 30], look: [0, 6.0, -1.2] },
});
const PORTRAIT_POSES = PORTRAIT_CAMERAS;
function isPortrait() { return window.innerWidth / Math.max(1, window.innerHeight) < 0.85; }
const camAnim = { active: false, pos: new THREE.Vector3(), look: new THREE.Vector3() };
let followX = 0;
let userOrbiting = false;
let camPreset = 'hero';
function presetPose(name) {
  const narrow = window.innerWidth < 960;
  const tiny = window.innerWidth < 600;
  const bx = narrow ? 0 : 1.6; // 桌面右侧面板，主体左移
  const lift = narrow ? (demo.active ? 2.2 : 0.4) : 0;
  if (isPortrait()) {
    const dl = demo.active ? 1.6 : 0;
    const portrait = PORTRAIT_POSES(dl);
    if (portrait[name]) return portrait[name];
  }
  if (name === 'left') return { pos: [-1.0 + bx, 4.6 + lift * 0.3, tiny ? 10 : 8.5], look: [-5.6 + bx, 0.9, 0.8] };
  if (name === 'right') return { pos: [1.0 + bx, 4.6 + lift * 0.3, tiny ? 10 : 8.5], look: [5.6 + bx, 0.9, 0.8] };
  if (name === 'top') return { pos: [bx, narrow ? 22 : 18, 4.5], look: [bx, 0, -0.5] };
  if (isPortrait()) {
    const dl = demo.active ? 1.6 : 0;
    const portrait = {
      hero: { pos: [-1.6, 20.5 + dl, 29.5 + dl], look: [-1.8, 0.2, 0.6] },
      left: { pos: [-0.2, 8.4, 15.5], look: [-5.4, 0.8, 0.4] },
      right: { pos: [0.2, 8.4, 15.5], look: [5.4, 0.8, 0.4] },
      top: { pos: [-0.4, 50 + dl, 9], look: [-0.4, 0, -0.2] },
      map: { pos: [0, 19, 36], look: [0, 6.0, -1.2] },
    };
    if (portrait[name]) return portrait[name];
  }
  if (tiny && name === 'hero') return { pos: [-0.6, 21 + (demo.active ? 2 : 0), 31], look: [-0.9, 0.2, 1.2] };
  if (name === 'map') return { pos: [bx * 0.6, 12.5, narrow ? 24 : 18.5], look: [bx * 0.6, 6.2, -1.5] };
  return { pos: [-0.6 + bx * 1.1, 9.4 + lift, narrow ? 19 : 15.4], look: [-0.5 + bx * 1.1, 0.2 - lift * 0.4, 0.4] };
}
function setCameraPreset(name, instant = false) {
  camPreset = name;
  followX = 0;
  userOrbiting = false;
  els.camPresets.querySelectorAll('.cam-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.cam === name));
  if (!webglReady) return;
  const { pos, look } = presetPose(name);
  if (instant || isSoftwareGL || reducedMotion) { camera.position.set(...pos); controls.target.set(...look); controls.update(); camAnim.active = false; }
  else { camAnim.pos.set(...pos); camAnim.look.set(...look); camAnim.active = true; }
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
let boatAnim = null;

const labelAlignTmp = { label: new THREE.Vector3(), root: new THREE.Vector3(), right: new THREE.Vector3(), probe: new THREE.Vector3() };
function alignCharLabels() {
  if (!webglReady || !camera) return;
  camera.updateMatrixWorld();
  const right = labelAlignTmp.right.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
  chars.forEach((c) => {
    if (!c.label) return;
    c.label.position.x = 0;
    c.label.position.z = 0;
    c.root.updateWorldMatrix(true, true);
    const labelW = c.label.getWorldPosition(labelAlignTmp.label);
    const rootW = c.root.getWorldPosition(labelAlignTmp.root);
    const labelNdc = labelW.clone().project(camera);
    const rootNdc = rootW.clone().project(camera);
    const probeNdc = labelAlignTmp.probe.copy(labelW).add(right).project(camera);
    const pxPerUnit = probeNdc.x - labelNdc.x;
    if (Math.abs(pxPerUnit) < 1e-5) return;
    let worldShift = (rootNdc.x - labelNdc.x) / pxPerUnit;
    if (isPortrait()) {
      const pxPerNdc = window.innerWidth / 2;
      const ppu = Math.abs(pxPerUnit) * pxPerNdc;
      const halfPx = ppu * c.label.getWorldScale(labelAlignTmp.probe).x * 0.5;
      const cx = (labelNdc.x + 1) * pxPerNdc + worldShift * pxPerUnit * pxPerNdc;
      const margin = 8;
      let fixPx = 0;
      if (cx - halfPx < margin) fixPx = margin - (cx - halfPx);
      else if (cx + halfPx > window.innerWidth - margin) fixPx = window.innerWidth - margin - (cx + halfPx);
      worldShift += fixPx / (pxPerUnit * pxPerNdc);
    }
    const desired = labelW.clone().addScaledVector(right, worldShift);
    c.root.worldToLocal(desired);
    c.label.position.x = desired.x;
    c.label.position.z = desired.z;
  });
}

function renderLoop(now) {
  rafId = null;
  if (!webglReady || document.hidden) return;
  if (scene.fog) { const d = camera.position.distanceTo(controls.target); scene.fog.near = Math.max(24, d * 1.25); scene.fog.far = Math.max(70, d * 3.2); }
  const dt = Math.min(0.25, Math.max(0.001, (now - lastFrameTime) / 1000));
  lastFrameTime = now;
  sceneClock += dt;
  for (let i = anims.length - 1; i >= 0; i -= 1) { if (!anims[i].update(dt)) anims.splice(i, 1); }
  chars.forEach((c) => { if (c.anim && !c.anim.update(dt)) c.anim = null; });
  if (boatAnim && !boatAnim.update(dt)) boatAnim = null;
  if (camAnim.active) {
    const k = Math.min(1, dt * 4.5);
    camera.position.lerp(camAnim.pos, k); controls.target.lerp(camAnim.look, k);
    if (camera.position.distanceTo(camAnim.pos) < 0.02 && controls.target.distanceTo(camAnim.look) < 0.02) { camera.position.copy(camAnim.pos); controls.target.copy(camAnim.look); camAnim.active = false; }
  }
  // 水面波动
  if (waterMesh && !reducedMotion && !isSoftwareGL) {
    const arr = waterMesh.geometry.attributes.position.array;
    for (let i = 0; i < arr.length; i += 3) {
      const x = waterBase[i], z = waterBase[i + 2];
      arr[i + 1] = Math.sin(x * 1.3 + sceneClock * 1.6) * 0.045 + Math.sin(z * 0.7 - sceneClock * 1.1) * 0.035;
    }
    waterMesh.geometry.attributes.position.needsUpdate = true;
    waterMesh.geometry.computeVertexNormals();
  }
  if (waterColorTex && !reducedMotion) waterColorTex.offset.y -= dt * 0.02;
  if (waterRipple && !reducedMotion) { waterRipple.offset.y -= dt * 0.035; waterRipple.offset.x = Math.sin(sceneClock * 0.4) * 0.02; }
  // 船的起伏
  boat.root.position.y = reducedMotion ? 0 : Math.sin(sceneClock * 1.8) * 0.04;
  boat.root.rotation.z = reducedMotion ? 0 : Math.sin(sceneClock * 1.3) * 0.025;
  boat.root.rotation.x = boatAnim ? Math.sin(sceneClock * 6) * 0.02 : 0;
  if (boat.sail && !reducedMotion) {
    const arr = boat.sail.geometry.attributes.position.array; const base = boat.sail.userData.base;
    for (let i = 0; i < arr.length; i += 3) arr[i + 2] = Math.sin(base[i] * 3 + sceneClock * 3) * 0.06 * (boatAnim ? 1.6 : 1);
    boat.sail.geometry.attributes.position.needsUpdate = true;
  }
  if (boat.flag && !reducedMotion) boat.flag.rotation.y = Math.sin(sceneClock * 4) * 0.3;
  // 划桨：航行时循环划水，停靠时收桨
  if (boat.oars) boat.oars.forEach((o) => {
    const sd = o.userData.side;
    if (boatAnim && !reducedMotion) {
      const ph = sceneClock * 5.2;
      o.rotation.z = Math.sin(ph) * 0.45;
      o.rotation.x = sd * (0.42 + Math.cos(ph) * 0.18);
    } else {
      o.rotation.z += (-0.9 - o.rotation.z) * Math.min(1, dt * 3);
      o.rotation.x = sd * 0.25;
    }
  });
  if (boat.arms) boat.arms.forEach((a, i) => { a.rotation.z = boatAnim && !reducedMotion ? Math.sin(sceneClock * 5.2 + (i ? 0 : 0)) * 0.35 : 0; });
  if (boat.ferryHead && !reducedMotion) boat.ferryHead.rotation.y = Math.sin(sceneClock * 0.7) * 0.25;
  // 镜头轻跟随小船（仅全景，用户拖动后不抢镜头）
  if (boatAnim && camPreset === 'hero' && view === 'play' && !camAnim.active && !reducedMotion && !userOrbiting) {
    // 横屏沿河平移；竖屏机位在河侧，船的航向是画面纵深，轻轻推近/拉远跟着船
    const want = boat.root.position.x * (isPortrait() ? 0.22 : 0.35);
    const dx = (want - followX) * Math.min(1, dt * 1.6);
    followX += dx; camera.position.x += dx; controls.target.x += dx;
  }
  boat.ring.material.opacity = 0.35 + Math.sin(sceneClock * 3) * 0.2;
  // 角色待机：呼吸、尾巴、提示光环
  chars.forEach((c, id) => {
    if (!reducedMotion) {
      c.body.position.y = Math.sin(sceneClock * 2.2 + c.phase) * 0.025;
      if (c.body.userData.tail) c.body.userData.tail.rotation.y = Math.sin(sceneClock * 5 + c.phase) * 0.35;
    }
    const idx = level().items.indexOf(id);
    const onBoatSide = state.pos[idx] === state.boat;
    const hint = hintId === id;
    const eligible = onBoatSide && !busy && !won && view === 'play';
    const target = selected === id ? 0.95 : hint ? 0.6 + Math.sin(sceneClock * 6) * 0.35 : eligible ? 0.42 + Math.sin(sceneClock * 2.4 + c.phase) * 0.12 : 0;
    c.ring.material.opacity += (target - c.ring.material.opacity) * Math.min(1, dt * 8);
    c.ring.material.color.set(hint ? 0xffb020 : selected === id ? 0x2f9fe0 : 0x7ee08a);
    c.label.material.opacity = onBoatSide || selected === id ? 1 : 0.7;
    if (c.onBoat && !c.anim) { c.root.position.x = boat.root.position.x + 0.35; c.root.position.y = 0.42 + boat.root.position.y; }
  });
  // 危险闪烁
  if (reaction) {
    const blink = 0.5 + Math.sin(sceneClock * 12) * 0.5;
    reaction.ids.forEach((id) => { const c = chars.get(id); if (c) { c.ring.material.opacity = blink; c.ring.material.color.set(0xe23b3b); } });
  }
  if (boat.wake) boat.wake.material.opacity = boatAnim ? 0.35 : Math.max(0, boat.wake.material.opacity - dt);
  // 云漂移
  groups.env.children.forEach((o) => { if (o.userData.speed && !reducedMotion) { o.position.x += o.userData.speed * dt; if (o.position.x > 60) o.position.x = -60; } });
  if (groups.map.visible) mapNodes.forEach((n) => { if (!reducedMotion) n.island.position.y = n.base.y + Math.sin(sceneClock * 1.2 + n.phase) * 0.08; });
  updateAmbient();
  controls.update();
  bankSigns.forEach(({ side, sign }) => {
    if (!sign) return;
    if (isPortrait()) {
      // 竖屏：庆典岸路牌移到近岸左侧空地，矮屏再拉远镜头，避免被底部面板挡住
      sign.visible = true;
      sign.position.set(side * (RIVER_HALF + (side > 0 ? 1.2 : 3.6)), BANK_TOP, side < 0 ? -3.6 : 2.6);
      // 竖屏从 +x 侧看河，庆典岸路牌转过来正对镜头
      sign.rotation.y = side > 0 ? Math.PI / 2 : side * 0.45;
    } else {
      sign.visible = true;
      sign.rotation.y = side * 0.45;
      sign.position.set(side * (RIVER_HALF + (side > 0 ? 1.8 : 3.6)), BANK_TOP, side < 0 ? -5.2 : -4.8);
    }
  });
  alignCharLabels();
  renderer.render(scene, camera);
  // 软件渲染下空闲时停掉逐帧重绘，把主线程留给点击响应；有动画或交互时再唤醒
  const idleSoftware = isSoftwareGL && !anims.length && !camAnim.active && !boatAnim && ![...chars.values()].some((c) => c.anim);
  if (!idleSoftware && (!reducedMotion || anims.length || camAnim.active || boatAnim)) rafId = requestAnimationFrame(renderLoop);
}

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
    if (moved > 7 || demo.active) return;
    const ray = rayFromEvent(e);
    if (view === 'map') {
      const hit = ray.intersectObjects(groups.map.children, true).find((h) => h.object.userData.mapKey);
      if (hit) { mapSelected = hit.object.userData.mapKey; showMapDetail(mapSelected); updateMapHighlight(); sfx.select(); }
      return;
    }
    const hitChar = ray.intersectObjects(groups.chars.children, true).find((h) => h.object.userData.charId);
    if (hitChar) { choosePassenger(hitChar.object.userData.charId); return; }
    const hitBoat = ray.intersectObjects([boat.root], true)[0];
    if (hitBoat) sail();
  });
  cv.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const ray = rayFromEvent(e);
    let pointer = false;
    if (view === 'map') pointer = Boolean(ray.intersectObjects(groups.map.children, true).find((h) => h.object.userData.mapKey));
    else pointer = Boolean(ray.intersectObjects(groups.chars.children, true).find((h) => h.object.userData.charId)) || Boolean(ray.intersectObjects([boat.root], true)[0]);
    cv.style.cursor = pointer ? 'pointer' : '';
  });
}

/* ================= Game flow ================= */
function startLevel(i) {
  actionToken += 1;
  for (let i2 = anims.length - 1; i2 >= 0; i2 -= 1) if (anims[i2].trouble) anims.splice(i2, 1);
  hideStopSign();
  clearTimers();
  levelIndex = Math.min(M.LEVELS.length - 1, Math.max(0, i));
  state = M.initialState(level());
  selected = null; voyagePassenger = null; trips = 0; history = []; tripLog = []; busy = false; won = false; reaction = null; hintId = null; hintEmpty = false;
  mapSelected = null;
  els.modal.hidden = true;
  setStatus('pickFirst');
  if (webglReady) { rebuildCharacters(); rebuildMap(); boat.root.position.x = boatTargetX(); boat.wake.position.x = boatTargetX(); }
  render();
  window.cool?.stage?.('ferry-chapter-' + (levelIndex + 1));
}

function choosePassenger(id) {
  if (demo.active || won) return;
  if (busy) { setStatus('busyTap'); render(); return; }
  const idx = level().items.indexOf(id);
  if (idx < 0) return;
  if (state.pos[idx] !== state.boat) { setStatus('otherBank', itemName(id), bankName(state.pos[idx])); render(); return; }
  selected = selected === id ? null : id;
  hintId = null; hintEmpty = false;
  if (selected) { setStatus('selected', itemName(selected)); sfx.board(); window.cool?.track?.('board-ferry', { passenger: selected, chapter: levelIndex + 1 }); }
  else setStatus('unselected', itemName(id));
  placeCharacters();
  render();
}

function animateBoat(toX, duration, done, reverse = false) {
  if (!webglReady || reducedMotion) { if (webglReady) boat.root.position.x = toX; placeCharacters(true); done(); return; }
  if (isSoftwareGL) duration = Math.min(duration, 0.7);
  const fromX = boat.root.position.x;
  let e = 0;
  const dir = Math.sign(toX - fromX) || 1;
  boatAnim = { update(dt) {
    e = Math.min(1, e + dt / duration);
    const k = e < 0.5 ? 2 * e * e : 1 - Math.pow(-2 * e + 2, 2) / 2;
    boat.root.position.x = fromX + (toX - fromX) * k;
    boat.root.rotation.y = reverse ? (dir > 0 ? Math.PI : 0) : (dir > 0 ? 0 : Math.PI);
    if (boat.wake) { boat.wake.position.x = boat.root.position.x - dir * 1.4; boat.wake.scale.setScalar(1 + k); }
    chars.forEach((c) => { if (c.onBoat && !c.anim) c.root.position.x = boat.root.position.x + 0.35; });
    if (e >= 1) { boat.root.position.x = toX; boat.root.rotation.y = 0; done(); return false; }
    return true;
  } };
  wakeScene();
}

function sail() {
  if (demo.active || won) return;
  if (busy) { setStatus('busyTap'); render(); return; }
  const token = ++actionToken;
  const before = M.cloneState(state);
  const passenger = selected;
  const destination = 1 - state.boat;
  busy = true;
  voyagePassenger = passenger;
  reaction = null;
  hintId = null; hintEmpty = false;
  setStatus('sailing', bankName(destination));
  sfx.sail();
  window.cool?.track?.('sail-ferry', { chapter: levelIndex + 1, passenger: passenger || 'empty', direction: destination === 1 ? 'outward' : 'return' });
  const result = M.sail(level(), state, passenger);
  // 乘客随船：先标记在船上
  if (passenger) { const c = chars.get(passenger); if (c) c.onBoat = true; }
  selected = null;
  render();
  animateBoat(destination === 0 ? -DOCK_X : DOCK_X, 1.3, () => {
    if (token !== actionToken) return;
    state = result.state;
    voyagePassenger = null;
    if (passenger) { const c = chars.get(passenger); if (c) c.onBoat = false; }
    placeCharacters();
    if (!result.ok) {
      const [a, b, kind] = result.violation;
      reaction = { a, b, kind, side: 1 - state.boat, ids: [a, b] };
      setStatus('violation', itemName(a), itemName(b)); statusKind = 'bad';
      showReaction(t(kind === 'argue' ? 'reactionArgue' : 'reactionEat', itemName(a), itemName(b)));
      sfx.error();
      render();
      playTrouble(a, b, kind);
      window.cool?.track?.('rewind-unsafe-bank', { chapter: levelIndex + 1, pair: a + '-' + b });
      later(() => {
        if (token !== actionToken) return;
        sfx.rewind();
        for (let i2 = anims.length - 1; i2 >= 0; i2 -= 1) if (anims[i2].trouble) anims.splice(i2, 1);
        chars.forEach((c) => { if (c.target) c.root.position.copy(c.target); c.anim = null; c.root.rotation.z = 0; });
        hideStopSign();
        animateBoat(before.boat === 0 ? -DOCK_X : DOCK_X, 0.8, () => {
          if (token !== actionToken) return;
          for (let i2 = anims.length - 1; i2 >= 0; i2 -= 1) if (anims[i2].trouble) anims.splice(i2, 1);
          hideStopSign();
          state = before;
          reaction = null;
          showReaction('');
          busy = false;
          setStatus('rewind');
          placeCharacters(true);
          render();
        }, true);
      }, 1100);
      return;
    }
    history.push({ before, passenger });
    tripLog.push({ passenger, to: destination });
    trips += 1;
    busy = false;
    if (M.isGoal(level(), state)) {
      won = true;
      completed.add(levelIndex);
      if (levelIndex < M.LEVELS.length - 1) unlocked = Math.max(unlocked, levelIndex + 1);
      persist();
      if (levelIndex === M.LEVELS.length - 1) window.cool?.complete?.();
      setStatus('alreadySolved'); statusKind = 'good';
      sfx[levelIndex === M.LEVELS.length - 1 ? 'complete' : 'success']();
      burst(new THREE.Vector3(RIVER_HALF + 2.3, BANK_TOP + 1, 0.6), [0xf2c14e, 0xe2557a, 0x4fb3dc, 0x5fbf8a], 90);
      render();
      later(() => { if (token === actionToken) showComplete(); }, 600);
    } else {
      setStatus(passenger ? 'arrived' : 'emptyReturn', bankName(destination));
      render();
    }
    updateMapHighlight();
  });
}

/* 违规小剧场：肇事者扑向对方，对方吓得跳开，摆渡人喊停，然后时光倒流 */
let stopSign = null;
function playTrouble(a, b, kind) {
  if (!webglReady) return;
  const ca = chars.get(a), cb = chars.get(b);
  if (!ca || !cb) return;
  [ca, cb].forEach((c) => { if (c.anim && c.target) { c.root.position.copy(c.target); c.anim = null; } });
  const pa = ca.root.position.clone(), pb = cb.root.position.clone();
  const dir = pb.clone().sub(pa); dir.y = 0; dir.normalize();
  const lungeTo = pb.clone().addScaledVector(dir, -0.75);
  const fleeTo = pb.clone().addScaledVector(dir, 0.55);
  const faceA = Math.atan2(dir.x, dir.z);
  let e = 0;
  const dur = reducedMotion ? 0.3 : 1.0;
  anims.push({ trouble: true, update(dt) {
    e += dt;
    const u = Math.min(1, e / dur);
    if (u < 0.45) {
      const k = u / 0.45;
      ca.root.position.lerpVectors(pa, lungeTo, k);
      ca.root.position.y = pa.y + Math.abs(Math.sin(k * Math.PI * 2)) * 0.35;
      ca.root.rotation.y = faceA;
    } else {
      const k = (u - 0.45) / 0.55;
      ca.root.position.lerpVectors(lungeTo, pa, Math.min(1, k * 1.6));
      cb.root.position.lerpVectors(pb, fleeTo, Math.sin(Math.min(1, k * 1.4) * Math.PI));
      cb.root.position.y = pb.y + Math.sin(Math.min(1, k * 1.4) * Math.PI) * 0.5;
      cb.root.rotation.z = Math.sin(k * Math.PI * 3) * 0.15;
    }
    if (e >= dur + 0.9) { ca.root.position.copy(pa); cb.root.position.copy(pb); cb.root.rotation.z = 0; hideStopSign(); return false; }
    return true;
  } });
  showStopSign(pb, kind);
  wakeScene();
}
function showStopSign(at, kind) {
  hideStopSign();
  if (isPortrait()) return; // 竖屏用屏幕横幅代替，避免贴边被裁
  stopSign = labelSprite(kind === 'argue' ? '✋ 别吵啦！' : '✋ 不许欺负人！', { bg: 'rgba(255,248,230,0.96)', color: '#b23a2a', border: 'rgba(214,120,40,0.9)' });
  stopSign.scale.set(1.9, 0.7, 1);
  stopSign.position.set(isPortrait() ? at.x + (at.x < 0 ? 1.1 : -1.1) : at.x, BANK_TOP + 2.5, at.z + (isPortrait() ? 0.9 : 0));
  if (isPortrait()) stopSign.scale.set(1.5, 0.56, 1);
  groups.fx.add(stopSign);
}
function hideStopSign() { if (stopSign) { groups.fx.remove(stopSign); stopSign.material.map.dispose(); stopSign.material.dispose(); stopSign = null; } }

function undo() {
  if (busy || won || demo.active) return;
  if (!history.length) { setStatus('nothingToUndo'); render(); return; }
  actionToken += 1;
  const last = history.pop();
  tripLog.pop();
  state = M.cloneState(last.before);
  trips = Math.max(0, trips - 1);
  selected = null; hintId = null;
  setStatus('undoDone');
  window.cool?.track?.('undo-ferry-step', { chapter: levelIndex + 1 });
  sfx.undo();
  if (webglReady) boat.root.position.x = boatTargetX();
  placeCharacters();
  updateMapHighlight();
  render();
}
function restart() {
  if (busy && !demo.active) { actionToken += 1; }
  startLevel(levelIndex);
  setStatus('restarted');
  render();
}
function showHint() {
  if (busy || won || demo.active) return;
  const h = M.hint(level(), state);
  if (!h) return;
  if (h.passenger) { hintId = null; hintEmpty = false; selected = null; setStatus('hintPassenger', itemName(h.passenger)); }
  else { hintId = null; hintEmpty = true; setStatus('hintEmpty'); }
  placeCharacters();
  render();
}
function showComplete() {
  const last = levelIndex === M.LEVELS.length - 1;
  els.completeKicker.textContent = t('completeKicker', levelIndex + 1);
  els.completeTitle.textContent = last ? t('finalTitle') : t('completeTitle');
  els.completeText.textContent = last ? t('finalText') : t('completeText');
  els.completeStat.textContent = t('completeStat', trips, bestTrips());
  els.next.textContent = last ? t('playAgain') : t('nextChapter');
  els.modal.hidden = false;
}
function advance() {
  els.modal.hidden = true;
  if (levelIndex < M.LEVELS.length - 1) startLevel(levelIndex + 1);
  else { unlocked = M.LEVELS.length - 1; startLevel(0); }
}

/* ================= Render DOM ================= */
function renderChapterNav() {
  els.chapterNav.innerHTML = '';
  M.LEVELS.forEach((_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chapter-btn' + (i === levelIndex ? ' is-active' : '') + (completed.has(i) ? ' is-done' : '');
    b.textContent = String(i + 1);
    b.disabled = i > unlocked || busy;
    b.setAttribute('aria-label', i > unlocked ? t('lockedChapter') : t('chapterNav', i + 1, t(LEVEL_TEXT[i].title)));
    b.addEventListener('click', () => { if (i <= unlocked && !demo.active) startLevel(i); });
    els.chapterNav.append(b);
  });
}
function renderPassengers() {
  els.passengerGrid.innerHTML = '';
  level().items.forEach((id, i) => {
    const side = state.pos[i];
    const b = document.createElement('button');
    b.type = 'button';
    const isSel = selected === id;
    b.className = 'passenger-btn' + (isSel ? ' is-selected' : '') + (hintId === id ? ' is-hint' : '');
    b.dataset.passenger = id;
    const where = isSel ? t('onBoat') : bankName(side);
    b.innerHTML = '<span class="p-emoji" aria-hidden="true">' + EMOJI[id] + '</span><span>' + itemName(id) + '<small>' + where + '</small></span>';
    b.setAttribute('aria-label', side === state.boat ? t('passengerButton', itemName(id), bankName(side), isSel) : t('otherBank', itemName(id), bankName(side)));
    b.disabled = busy || won || side !== state.boat || demo.active;
    b.addEventListener('click', () => choosePassenger(id));
    els.passengerGrid.append(b);
  });
}
function renderRules() {
  const lv = level();
  els.ruleTitle.textContent = t(LEVEL_TEXT[levelIndex].ruleTitle);
  els.rules.innerHTML = '';
  lv.dangers.forEach(([a, b, kind]) => {
    const d = document.createElement('div');
    d.className = 'rule-item';
    d.textContent = (kind === 'argue' ? '💢 ' : '⚠️ ') + t(kind === 'argue' ? 'pairArgue' : 'pairUnsafe', itemName(a), itemName(b));
    els.rules.append(d);
  });
  if (lv.guard) { const d = document.createElement('div'); d.className = 'rule-item is-guard'; d.textContent = '🛡️ ' + t('guardSafe', itemName(lv.guard)); els.rules.append(d); }
}
function renderBankCheck() {
  els.bankCheck.innerHTML = '';
  [0, 1].forEach((side) => {
    const box = document.createElement('div');
    const watched = state.boat === side;
    const ids = M.bankItems(level(), state, side);
    const danger = !watched && reaction && reaction.side === side;
    box.className = 'bank-box ' + (watched ? 'is-watched' : 'is-alone') + (danger ? ' is-danger' : '');
    box.innerHTML = '<b>' + bankName(side) + ' · ' + (watched ? t('watched') : t('alone')) + '</b><div class="who">' + (ids.map((id) => EMOJI[id]).join('') || '—') + '</div>';
    els.bankCheck.append(box);
  });
}
function renderLog() {
  els.tripLog.innerHTML = '';
  const li0 = document.createElement('li'); li0.textContent = t('logStart'); els.tripLog.append(li0);
  tripLog.forEach((tr, i) => {
    const li = document.createElement('li');
    li.textContent = t('logTrip', i + 1, tr.passenger ? itemName(tr.passenger) : null, bankName(tr.to)) + (tr.to === 0 ? ' ' + t('logBack') : '');
    if (tr.to === 0) li.className = 'back';
    els.tripLog.append(li);
  });
  els.tripLog.scrollTop = els.tripLog.scrollHeight;
}
function showMapDetail(k) {
  const n = mapNodes.get(k);
  if (!n) { els.stateDetail.textContent = t('stateDetailNone'); return; }
  const s = n.state;
  const l = M.bankItems(level(), s, 0).map(itemName).join(lang === 'zh' ? '、' : ', ');
  const r = M.bankItems(level(), s, 1).map(itemName).join(lang === 'zh' ? '、' : ', ');
  els.stateDetail.textContent = t('stateDetail', l, r, bankName(s.boat));
}
function render() {
  const lt = LEVEL_TEXT[levelIndex];
  els.chapterNumber.textContent = t('chapterLabel', levelIndex + 1);
  els.chapterStamp.textContent = String(levelIndex + 1).padStart(2, '0');
  els.eyebrow.textContent = t('chapterLabel', levelIndex + 1);
  els.levelTitle.textContent = t(lt.title);
  els.mission.textContent = t(lt.mission);
  els.boatSideText.textContent = bankName(state.boat);
  els.trips.textContent = String(trips);
  els.bestText.textContent = String(bestTrips());
  const aboard = aboardId();
  if (els.aboardText) els.aboardText.textContent = aboard ? itemName(aboard) : t('aboardEmpty').split(' · ')[0];
  if (els.boatLoad) {
    const seat = aboard ? '<span class="seat is-filled">' + EMOJI[aboard] + ' ' + itemName(aboard) + '</span>' : '<span class="seat">' + t('emptySeat') + '</span>';
    els.boatLoad.innerHTML = '<span class="boat-load__text">' + (aboard ? t('loadWith', itemName(aboard)) : t('loadEmpty')) + '</span>' + seat + '<span class="boat-load__side">⛵ ' + bankName(state.boat) + '</span>';
  }
  const solved = completed.has(levelIndex);
  if (els.mapSolution) {
    els.mapSolution.disabled = !solved;
    if (!solved) els.mapSolution.checked = false;
    const lab = els.mapSolution.parentElement?.querySelector('span');
    if (lab) lab.textContent = t(solved ? 'mapSolutionOpen' : 'mapSolution');
  }
  els.status.textContent = t(statusMessage.key, ...statusMessage.args);
  els.status.classList.toggle('is-bad', statusKind === 'bad');
  els.status.classList.toggle('is-good', statusKind === 'good');
  els.sail.textContent = t(state.boat === 0 ? 'sailToRight' : 'sailToLeft');
  els.sail.classList.toggle('is-ready', Boolean(selected) && !busy && !won && !demo.active);
  els.sail.disabled = busy || won || demo.active;
  els.undo.disabled = busy || won || history.length === 0 || demo.active;
  els.restart.disabled = busy && !demo.active;
  els.hint.disabled = busy || won || demo.active;
  els.soundBtn.textContent = soundOn ? '🔊' : '🔇';
  els.soundBtn.setAttribute('aria-pressed', String(!soundOn));
  els.soundBtn.setAttribute('aria-label', t(soundOn ? 'soundOff' : 'soundOn'));
  els.themeBtn.textContent = theme === 'light' ? '🌙' : '☀️';
  els.themeBtn.setAttribute('aria-label', t('themeLabel'));
  renderChapterNav();
  renderPassengers();
  renderRules();
  renderBankCheck();
  renderLog();
  const g = M.stateGraph(level());
  els.mapInsight.textContent = t('mapInsight', g.nodes.length, g.edges.length, bestTrips());
  showMapDetail(mapSelected);
  $$('#viewStrip .mode-pill').forEach((b) => b.classList.toggle('is-active', b.dataset.view === view));
  els.playBody.hidden = view !== 'play';
  els.mapBody.hidden = view !== 'map';
  if (webglReady) groups.map.visible = view === 'map';
  if (webglReady) wakeScene();
}

function setView(v) {
  view = v === 'map' ? 'map' : 'play';
  render();
  setCameraPreset(view === 'map' ? 'map' : 'hero');
  updateMapHighlight();
  wakeScene();
}

function applyLang() {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = t('doc');
  els.langBtn.textContent = lang === 'zh' ? 'EN' : '中';
  $$('[data-t]').forEach((n) => { const v = T()[n.dataset.t]; if (typeof v === 'string') n.textContent = v; });
  if (webglReady) { rebuildCharacters(); refreshLabels(); }
  render();
  if (demo.active) renderDemoCard();
  if (!els.modal.hidden && won) showComplete();
}
function applyTheme() {
  document.documentElement.dataset.theme = theme;
  applyTheme3D();
  render();
}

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
const demoCam = ['hero', 'top', 'left', 'hero', 'map'];
function setScene(posArr, boatSideNow, sel = null) {
  state = { pos: [...posArr], boat: boatSideNow };
  selected = sel;
  reaction = null; showReaction('');
  if (webglReady) boat.root.position.x = boatTargetX();
  placeCharacters(true);
}
function demoSetup(i) {
  actionToken += 1; clearTimers();
  levelIndex = 0; busy = false; won = false; hintId = null; hintEmpty = false;
  els.modal.hidden = true;
  view = i === 4 ? 'map' : 'play';
  history = []; tripLog = []; trips = 0;
  if (webglReady) { rebuildCharacters(); rebuildMap(); }
  setScene([0, 0, 0], 0);
  setStatus('pickFirst');
  if (i === 2) { setScene([0, 0, 0], 0); setStatus('pickFirst'); }
  if (i === 3) {
    // 羊已送到庆典岸，空船回来后带狼过河 → 故事岸羊不在，剩白菜？演示：狼与…… 用「先带狼」错误示范
    setScene([1, 0, 0], 1);
    reaction = { a: 'goat', b: 'cabbage', kind: 'eat', side: 0, ids: ['goat', 'cabbage'] };
    setStatus('violation', itemName('goat'), itemName('cabbage')); statusKind = 'bad';
    showReaction(t('reactionEat', itemName('goat'), itemName('cabbage')));
  }
  if (i === 4) {
    setScene([0, 0, 0], 0);
  }
  placeCharacters(true);
  render();
  updateMapHighlight();
}
function applyDemoStep(i) {
  clearDemoTimers();
  demo.step = i;
  demoSetup(i);
  setCameraPreset(demoCam[i]);
  renderDemoCard();
  if (demo.autoAdvance) {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!demo.active || !demo.autoAdvance || demo.step !== i) return;
      demo.timerId = setTimeout(() => { if (!demo.active || !demo.autoAdvance) return; if (demo.step < 4) applyDemoStep(demo.step + 1); else stopDemo(); }, 14000);
    }));
  }
}
function snapshotAll() {
  return { levelIndex, state: M.cloneState(state), selected, trips, history: structuredClone(history), tripLog: structuredClone(tripLog), won, view, statusMessage: structuredClone(statusMessage),
    camPos: webglReady ? camera.position.toArray() : null, camLook: webglReady ? controls.target.toArray() : null, camPreset };
}
function startDemo() {
  if (demo.active) { stopDemo(); return; }
  demo.saved = snapshotAll();
  demo.active = true; demo.autoAdvance = true;
  document.body.classList.add('demo-on');
  els.sidePanel.classList.remove('is-open');
  els.panelToggleBtn.setAttribute('aria-expanded', 'false');
  els.demoCard.hidden = false;
  els.camHint.hidden = true;
  els.demoBtn.classList.add('is-active');
  applyDemoStep(0);
}
function stopDemo() {
  clearDemoTimers(); clearTimers(); actionToken += 1;
  demo.active = false; demo.step = 0;
  document.body.classList.remove('demo-on');
  els.demoCard.hidden = true;
  els.camHint.hidden = false;
  els.demoBtn.classList.remove('is-active');
  reaction = null; showReaction('');
  if (demo.saved) {
    const s = demo.saved;
    levelIndex = s.levelIndex; state = s.state; selected = s.selected; trips = s.trips; history = s.history; tripLog = s.tripLog; won = s.won; view = s.view; statusMessage = s.statusMessage; statusKind = '';
    busy = false;
    if (webglReady) { rebuildCharacters(); rebuildMap(); boat.root.position.x = boatTargetX(); }
    if (webglReady && s.camPos) { camera.position.set(...s.camPos); controls.target.set(...s.camLook); controls.update(); camPreset = s.camPreset; els.camPresets.querySelectorAll('.cam-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.cam === camPreset)); }
    demo.saved = null;
  }
  placeCharacters(true);
  render();
  if (won) showComplete();
}

/* ================= Events ================= */
function bindEvents() {
  els.demoBtn.addEventListener('click', startDemo);
  els.demoCloseBtn.addEventListener('click', stopDemo);
  els.demoPrevBtn.addEventListener('click', () => { demo.autoAdvance = false; if (demo.step > 0) applyDemoStep(demo.step - 1); });
  els.demoNextBtn.addEventListener('click', () => { demo.autoAdvance = false; if (demo.step < 4) applyDemoStep(demo.step + 1); else stopDemo(); });
  els.panelToggleBtn.addEventListener('click', () => { const open = els.sidePanel.classList.toggle('is-open'); els.panelToggleBtn.setAttribute('aria-expanded', String(open)); });
  els.panelCloseBtn.addEventListener('click', () => { els.sidePanel.classList.remove('is-open'); els.panelToggleBtn.setAttribute('aria-expanded', 'false'); });
  els.soundBtn.addEventListener('click', () => { soundOn = !soundOn; try { localStorage.setItem(MUTE_KEY, String(!soundOn)); } catch { /* ignore */ } if (soundOn) sfx.select(); render(); });
  els.themeBtn.addEventListener('click', () => {
    theme = theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('kidslab.theme', theme); } catch { /* ignore */ }
    window.cool?.preferences?.setTheme?.(theme);
    applyTheme();
  });
  els.langBtn.addEventListener('click', () => {
    lang = lang === 'zh' ? 'en' : 'zh';
    try { localStorage.setItem('kidslab.lang', lang); } catch { /* ignore */ }
    window.cool?.preferences?.setLang?.(lang);
    applyLang();
  });
  els.camPresets.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cam]');
    if (!b) return;
    const name = b.dataset.cam;
    if (demo.active) { setCameraPreset(name); return; }
    if (name === 'map') { if (view !== 'map') setView('map'); else setCameraPreset('map'); return; }
    if (view === 'map') { view = 'play'; render(); updateMapHighlight(); }
    setCameraPreset(name);
  });
  $('#viewStrip').addEventListener('click', (e) => { const b = e.target.closest('[data-view]'); if (b && !demo.active) setView(b.dataset.view); });
  els.mapSolution.addEventListener('change', updateMapHighlight);
  els.sail.addEventListener('click', sail);
  els.undo.addEventListener('click', undo);
  els.restart.addEventListener('click', restart);
  els.hint.addEventListener('click', showHint);
  els.next.addEventListener('click', advance);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (demo.active) stopDemo(); else if (!els.modal.hidden) els.modal.hidden = true; }
    if (demo.active) return;
    if (e.key === 'Enter' || e.key === ' ') { if (e.target === document.body) { e.preventDefault(); sail(); } }
    if ((e.key === 'z' || e.key === 'Z') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); undo(); }
  });
}

/* ================= Boot ================= */
document.documentElement.dataset.theme = theme;
initThree();
if (webglReady) { buildBoat(); }
bindEvents();
startLevel(Math.min(unlocked, Math.max(0, Number(save.level) || 0)) === 0 ? 0 : 0);
applyLang();
setCameraPreset('hero', true);
wakeScene();
window.__ferryTales = {
  getState: () => structuredClone({ levelIndex, state, selected, trips, busy, won, view, demo: demo.active, demoStep: demo.step, history: history.length, unlocked, completed: [...completed] }),
  solve: () => M.solve(level(), state),
  webgl: () => webglReady,
  charScreen: (id) => { const c = chars.get(id); if (!c) return null; const v = c.root.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.5, 0)).project(camera); const r = renderer.domElement.getBoundingClientRect(); return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height }; },
};

window.cool?.preferences?.subscribe?.((prefs) => {
  if (!prefs) return;
  let changed = false;
  if (prefs.theme && prefs.theme !== theme && (prefs.theme === 'light' || prefs.theme === 'dark')) { theme = prefs.theme; applyTheme(); changed = true; }
  if (prefs.lang && prefs.lang !== lang && (prefs.lang === 'zh' || prefs.lang === 'en')) { lang = prefs.lang; applyLang(); changed = true; }
  if (changed) wakeScene();
});
