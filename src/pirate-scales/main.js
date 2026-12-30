import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import {
  MISSIONS, missionAt, initialPossibilities, weighResult, filterPossibilities,
  suspectIds as suspectIdList, genuineIds, canWeighPans,
} from './model.mjs';

const SAVE_KEY = 'kidslab.pirate-scales';
const SOUND_KEY = 'kidslab.sound.muted';
const DEBUG_KEY = 'kidslab.pirate-scales.debug';

  const I18N = {
    zh: {
      doc: '海盗验金室 · KidsLab',
      back: '返回平台',
      title: '海盗验金室',
      soundOff: '关闭声音',
      soundOn: '打开声音',
      themeLabel: '切换主题',
      suspects: '嫌疑',
      weighings: '称量',
      fee: '佣金',
      leftPan: '左盘',
      rightPan: '右盘',
      toLeft: '放左盘',
      toRight: '放右盘',
      hint: '轻提示',
      clearPans: '清空托盘',
      weigh: '称量一次',
      accuseMode: '指认假币',
      accuseOn: '点一枚币指认',
      resetJob: '重开本关',
      next: '下一票货',
      finalKicker: '海盗名人堂 · 验金大师',
      finalTitle: '天平会说三种话！',
      finalText: '每次称量都能把嫌疑砍成三份。最好的问题，一次排除三分之二。',
      playAgain: '再当一回验金官',
      missionsLabel: '验金任务',
      trayLabel: '金币箱',
      trayTitle: '金币箱',
      trayHint: '先点“放左盘/放右盘”，再点金币放上去。',
      trayHintAccuse: '指认模式：直接点你认定的假币。',
      deskTitlePlay: '放币 · 称量 · 指认',
      deskTitleDone: '本票货已结案',
      feeCoins: (n) => `🪙 ${n}`,
      suspectCount: (n) => `${n}`,
      coinAria: (n, state) => {
        if (state === 'genuine') return `第 ${n} 号金币，已确认是真币`;
        if (state === 'selected') return `第 ${n} 号金币，已选中`;
        return `第 ${n} 号金币，仍是嫌疑`;
      },
      m1Kicker: '新手船舱 · 9 枚金币',
      m1Title: '找出那枚轻一点的假币',
      m1Text: '把金币放到左右托盘，按下称量。天平会说：左沉、右沉，还是平衡。',
      m1Rule: '假币比真币轻一点点。天平有三种话：左沉、右沉、平衡。',
      m1Lesson: '最好的称法：左右放一样多，剩下的先看着。一次就能砍掉三分之二嫌疑！',
      m1Ready: '点金币，放到盘上。',
      m1Hint: '先别 4 对 4。试 1·2·3 对 4·5·6，剩下 7·8·9 先旁观——天平三种结果，正好对应三组。',
      m2Kicker: '赏金合约 · 两次内破案',
      m2Title: '9 枚币，最多称 2 次',
      m2Text: '佣金很贵。用三分法，两次就够抓住假币。',
      m2Rule: '假币更轻。称量上限 2 次；超次未指认就亏本。',
      m2Lesson: '3³？不对——每次 3 种结果，2 次最多分出 9 种可能，刚好够 9 枚币。',
      m2Ready: '两次内找出假币。',
      m2Hint: '第一称左右各 3 枚。看结果只留一组 3 枚嫌疑；第二称在这 3 枚里再 1 对 1。',
      m3Kicker: '宝库夜班 · 27 枚金币',
      m3Title: '27 枚币，三次传奇',
      m3Text: '箱子更大了。仍然假币更轻——三次称量的战绩会刻上名人堂。',
      m3Rule: '假币更轻。称量上限 3 次。每次尽量把嫌疑分成三等份。',
      m3Lesson: '3×3×3 = 27。三次三分，就能在 27 枚里锁定那一枚。',
      m3Ready: '点金币，放到盘上。',
      m3Hint: '每次把当前嫌疑大致分成三组：左盘、右盘、不称。平衡就查未称的那组。',
      m4Kicker: '风暴谜题 · 不知轻重',
      m4Title: '12 枚币，假币或轻或重',
      m4Text: '这一票更刁：假币可能更轻，也可能更重。三次内找出它，并判断轻重。',
      m4Rule: '只有一枚假币，可能轻也可能重。称量上限 3 次。',
      m4Lesson: '12 枚 × 2 种 = 24 种可能；3 次称量有 27 种结果，刚好罩得住。',
      m4Ready: '点金币，放到盘上。',
      m4Hint: '第一次左右各 4 枚。平衡则假币在未称的 4 枚；不平衡则假币在已称的 8 枚，并记下哪边沉。',
      selected: (n) => `已选中第 ${n} 号。点左盘或右盘放上去，或再点取消。`,
      placed: (n, side) => `第 ${n} 号放进了${side === 'left' ? '左' : '右'}盘。`,
      removed: (n) => `第 ${n} 号拿回箱子。`,
      cleared: '托盘清空了，金币都回箱子。',
      needBoth: '左右托盘都要放币，而且两边枚数要一样。',
      needEqual: (a, b) => `左盘 ${a} 枚、右盘 ${b} 枚，枚数不同没法公平称。`,
      emptyPan: '托盘是空的。先放上金币。',
      weighing: '天平晃起来了…',
      resultLeft: '左盘沉下去了——左边更重（右边更轻）。',
      resultRight: '右盘沉下去了——右边更重（左边更轻）。',
      resultBalance: '两边一样重！假币不在这次上称的币里。',
      markedLight: (kept, gone) => `嫌疑还剩 ${kept} 枚，排除了 ${gone} 枚真币。`,
      markedUnknown: (n) => `仍有 ${n} 种“谁×轻重”可能。继续缩小！`,
      overWeigh: '称量次数用完了。先指认，或重开本关。',
      wrongAccuse: (n) => `第 ${n} 号是真的！假币还在偷笑。再观察观察。`,
      correctAccuse: (n, w, kind) => {
        const k = kind === 'heavy' ? '偏重' : '偏轻';
        return `抓到了！第 ${n} 号是${k}假币。用了 ${w} 次称量。`;
      },
      failLimit: '次数用尽还没抓到。重开，试试三分法！',
      accuseHelp: '指认模式已打开：点你认定的那一枚。',
      accuseCancel: '已退出指认模式。',
      onlySuspects: '已确认的真币不用再称。点高亮的嫌疑币。',
      magicMoment: '看！一次称量说了三种话里的一句，嫌疑直接少了一大截。',
      lockedMission: '先完成前面的货单',
      wonNext: '结案！点“下一票货”继续。',
      allDone: '四票货全部结清。你已听懂天平的三种话！',
    },
    en: {
      doc: 'Pirate Weighing Room · KidsLab',
      back: 'Back to platform',
      title: 'Pirate Weighing Room',
      soundOff: 'Turn sound off',
      soundOn: 'Turn sound on',
      themeLabel: 'Switch theme',
      suspects: 'Suspects',
      weighings: 'Weighings',
      fee: 'Fee',
      leftPan: 'Left',
      rightPan: 'Right',
      toLeft: 'To left',
      toRight: 'To right',
      hint: 'Small hint',
      clearPans: 'Clear pans',
      weigh: 'Weigh once',
      accuseMode: 'Accuse a coin',
      accuseOn: 'Tap the fake',
      resetJob: 'Restart job',
      next: 'Next shipment',
      finalKicker: 'PIRATE HALL OF FAME',
      finalTitle: 'The Scale Speaks Three Ways!',
      finalText: 'Every weighing splits suspects into three piles. The best question removes two-thirds at once.',
      playAgain: 'Take another shift',
      missionsLabel: 'Weighing jobs',
      trayLabel: 'Coin chest',
      trayTitle: 'Coin chest',
      trayHint: 'Pick “To left/right”, then tap coins to load the pan.',
      trayHintAccuse: 'Accuse mode: tap the coin you think is fake.',
      deskTitlePlay: 'Place · Weigh · Accuse',
      deskTitleDone: 'Shipment closed',
      feeCoins: (n) => `🪙 ${n}`,
      suspectCount: (n) => `${n}`,
      coinAria: (n, state) => {
        if (state === 'genuine') return `Coin ${n}, confirmed genuine`;
        if (state === 'selected') return `Coin ${n}, selected`;
        return `Coin ${n}, still a suspect`;
      },
      m1Kicker: 'ROOKIE HOLD · 9 COINS',
      m1Title: 'Find the Lighter Fake',
      m1Text: 'Load both pans and weigh. The scale answers: left down, right down, or balance.',
      m1Rule: 'The fake is a bit lighter. A balance scale has three answers.',
      m1Lesson: 'Best move: put equal counts on both sides and leave some out. One weighing cuts suspects by about two-thirds!',
      m1Ready: 'Tap a coin, then a pan.',
      m1Hint: 'Skip 4 vs 4. Try 1·2·3 vs 4·5·6 and leave 7·8·9 out — three outcomes, three groups.',
      m2Kicker: 'BOUNTY CONTRACT · TWO WEIGHS',
      m2Title: '9 Coins, At Most 2 Weighings',
      m2Text: 'Fees are steep. With ternary splits, two weighings are enough.',
      m2Rule: 'Fake is lighter. Limit: 2 weighings.',
      m2Lesson: 'Each weighing has 3 results, so 2 weighings separate up to 9 cases — perfect for 9 coins.',
      m2Ready: 'Find the fake in two weighings.',
      m2Hint: 'First: 3 vs 3. Keep only one group of 3. Second: weigh 1 vs 1 inside that group.',
      m3Kicker: 'VAULT NIGHT · 27 COINS',
      m3Title: '27 Coins, Three-Weigh Legend',
      m3Text: 'Bigger chest, still a lighter fake — three perfect weighings earn hall-of-fame bragging rights.',
      m3Rule: 'Fake is lighter. Limit: 3 weighings. Trisect suspects each time.',
      m3Lesson: '3×3×3 = 27. Three ternary cuts pin one coin among twenty-seven.',
      m3Ready: 'Tap a coin, then a pan.',
      m3Hint: 'Each time split current suspects into left, right, and off-scale. Balance means the fake is off-scale.',
      m4Kicker: 'STORM RIDDLE · UNKNOWN BIAS',
      m4Title: '12 Coins, Fake May Be Light or Heavy',
      m4Text: 'Hard mode: the fake might be lighter or heavier. Find it and its bias in three weighs.',
      m4Rule: 'One fake coin, light or heavy. Limit: 3 weighings.',
      m4Lesson: '12 coins × 2 biases = 24 cases; 3 weighings give 27 outcomes — just enough.',
      m4Ready: 'Tap a coin, then a pan.',
      m4Hint: 'First: 4 vs 4. Balance → fake in the 4 left out. Tilt → fake among the 8 weighed; remember which side sank.',
      selected: (n) => `Coin ${n} selected. Tap a pan, or tap again to cancel.`,
      placed: (n, side) => `Coin ${n} placed on the ${side} pan.`,
      removed: (n) => `Coin ${n} returned to the chest.`,
      cleared: 'Pans cleared. Coins back in the chest.',
      needBoth: 'Both pans need coins, and both sides need the same count.',
      needEqual: (a, b) => `Left has ${a}, right has ${b}. Unequal counts are not a fair weigh.`,
      emptyPan: 'Pans are empty. Load some coins first.',
      weighing: 'The beam is swaying…',
      resultLeft: 'Left pan sank — left is heavier (right is lighter).',
      resultRight: 'Right pan sank — right is heavier (left is lighter).',
      resultBalance: 'Balance! The fake was not on the scale this time.',
      markedLight: (kept, gone) => `${kept} suspects remain; ${gone} coins cleared as genuine.`,
      markedUnknown: (n) => `${n} “who × bias” possibilities remain. Keep cutting!`,
      overWeigh: 'No weighings left. Accuse now, or restart the job.',
      wrongAccuse: (n) => `Coin ${n} is genuine! The fake is still grinning. Look again.`,
      correctAccuse: (n, w, kind) => {
        const k = kind === 'heavy' ? 'heavy' : 'light';
        return `Caught it! Coin ${n} is the ${k} fake after ${w} weighing(s).`;
      },
      failLimit: 'Out of weighings. Restart and try a ternary split!',
      accuseHelp: 'Accuse mode on: tap the coin you blame.',
      accuseCancel: 'Accuse mode off.',
      onlySuspects: 'Genuine coins stay off the scale. Tap highlighted suspects.',
      magicMoment: 'See that? One answer from three possible — and a big chunk of suspects vanished.',
      lockedMission: 'Finish the earlier jobs first',
      wonNext: 'Case closed! Tap “Next shipment”.',
      allDone: 'All four shipments cleared. You hear the scale’s three voices!',
    },
  };

const EXTRA = {
  zh: {
    demoStart: '完整演示', demoWhatTag: '这是什么', demoHowTag: '怎么玩', demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始验金',
    controls: '验金台', panelTitle: '验金台', job: '货单', ruleLabel: '本关规则', lessonLabel: '三分法',
    camHero: '全景', camScale: '天平', camChest: '金币箱', camTop: '俯瞰',
    camHint: '拖拽旋转验金室 · 滚轮缩放 · 点金币放进当前托盘，再点「称量一次」',
    demoSteps: [
      { title: '第 1 步：这是什么', what: '这是海盗的验金室。一箱金币里混着一枚假币，桌上的等臂天平一次只能告诉你三种结果：左沉、右沉，或平衡。', how: '拖动画面可以转动房间。点上方「完整演示」可以随时重看。' },
      { title: '第 2 步：怎么放币', what: '金币箱在天平前面。先选「放左盘」或「放右盘」，再点金币，它会跳上对应的托盘。', how: '左右两盘的枚数必须一样，才能公平称量。点盘上的金币可以拿回来。' },
      { title: '第 3 步：三分法', what: '假币更轻时，把嫌疑尽量分成三组：左盘、右盘、不上称。看：1·2·3 对 4·5·6，7·8·9 留在箱里。', how: '左轻，假币在左盘；右轻，假币在右盘；平衡，假币在没上称的那一组。一次就能去掉大约三分之二。' },
      { title: '第 4 步：再称一次', what: '第一次之后只剩一组嫌疑。再在这一组里 1 对 1，就能锁定那一枚。', how: '9 枚轻假币，两次称量就够。称完后点「指认假币」，再点你认定的那一枚。' },
      { title: '第 5 步：更难的货单', what: '后面还有 27 枚、限三次，以及假币可能更轻也可能更重的 12 枚。每次称量仍然只有三种话。', how: '指认错了可以再试。次数用尽还没抓到，就重开本关，继续用三分法。现在轮到你来称！' },
    ],
  },
  en: {
    demoStart: 'Guided demo', demoWhatTag: 'What is this', demoHowTag: 'How to play', demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Start weighing',
    controls: 'Scale desk', panelTitle: 'Scale desk', job: 'Job', ruleLabel: 'Job rules', lessonLabel: 'Split in thirds',
    camHero: 'Overview', camScale: 'Scale', camChest: 'Coin chest', camTop: 'Top',
    camHint: 'Drag to orbit the weighing room · scroll to zoom · tap a coin onto the chosen pan, then Weigh once',
    demoSteps: [
      { title: 'Step 1: What is this', what: 'This is the pirate weighing room. One fake coin hides in the chest. The balance scale gives only three answers: left down, right down, or balance.', how: 'Drag to orbit the room. Tap “Guided demo” any time to watch again.' },
      { title: 'Step 2: Loading the pans', what: 'The coin chest sits in front of the scale. Choose “To left” or “To right”, then tap a coin to send it onto that pan.', how: 'Both pans need the same number of coins. Tap a coin on a pan to take it back.' },
      { title: 'Step 3: Split into thirds', what: 'When the fake is lighter, split the suspects into three groups: left pan, right pan, and off the scale. Here 1·2·3 face 4·5·6, and 7·8·9 stay in the chest.', how: 'If the left is light, the fake is on the left. If the right is light, it is on the right. If the scale balances, it stayed off the scale.' },
      { title: 'Step 4: Weigh again', what: 'After the first weighing only one group remains. Weigh 1 against 1 inside that group to pin the fake.', how: 'Nine lighter-fake coins need only two weighings. Then tap “Accuse a coin” and tap the coin you blame.' },
      { title: 'Step 5: Harder shipments', what: 'Later jobs have 27 coins in three weighings, and 12 coins where the fake may be light or heavy. Each weighing still has three answers.', how: 'A wrong accusation lets you try again. If the limit runs out, restart and keep splitting into thirds. Your turn!' },
    ],
  },
};

const $ = (s) => document.querySelector(s);
let lang = window.cool?.preferences?.lang || (localStorage.getItem('kidslab.lang') === 'en' ? 'en' : 'zh');
let theme = window.cool?.preferences?.theme || (localStorage.getItem('kidslab.theme') === 'dark' ? 'dark' : 'light');
function dict() { return { ...I18N[lang], ...EXTRA[lang] }; }
function t(key, ...args) {
  const v = dict()[key];
  return typeof v === 'function' ? v(...args) : (v ?? key);
}

const els = {
  scene: $('#scene'), nogl: $('#nogl'), demoBtn: $('#demoBtn'), panelToggleBtn: $('#panelToggleBtn'), panelCloseBtn: $('#panelCloseBtn'),
  soundBtn: $('#soundBtn'), themeBtn: $('#themeBtn'), langBtn: $('#langBtn'), sidePanel: $('#sidePanel'),
  missionNumber: $('#missionNumber'), missionStamp: $('#missionStamp'), missionKicker: $('#missionKicker'), missionTitle: $('#missionTitle'),
  missionText: $('#missionText'), missionNav: $('#missionNav'), status: $('#status'), suspectText: $('#suspectText'),
  weighUsed: $('#weighUsed'), weighMax: $('#weighMax'), feeText: $('#feeText'), resultChip: $('#resultChip'),
  tray: $('#tray'), trayHint: $('#trayHint'), targetLeft: $('#targetLeft'), targetRight: $('#targetRight'),
  ruleText: $('#ruleText'), lessonText: $('#lessonText'), hintBtn: $('#hintBtn'), clearBtn: $('#clearBtn'),
  weighBtn: $('#weighBtn'), accuseBtn: $('#accuseBtn'), resetBtn: $('#resetBtn'), nextBtn: $('#nextBtn'),
  completeModal: $('#completeModal'), playAgainBtn: $('#playAgainBtn'), camPresets: $('#camPresets'),
  demoCard: $('#demoCard'), demoBadge: $('#demoBadge'), demoProgress: $('#demoProgress'), demoCloseBtn: $('#demoCloseBtn'),
  demoTitle: $('#demoTitle'), demoWhat: $('#demoWhat'), demoHow: $('#demoHow'), demoPrevBtn: $('#demoPrevBtn'), demoNextBtn: $('#demoNextBtn'),
};

class SoundEngine {
  constructor() {
    try { this.muted = ['true', '1'].includes(localStorage.getItem(SOUND_KEY)); } catch { this.muted = false; }
    this.context = null; this.sources = new Set();
  }
  ensure() {
    if (this.muted) return null;
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try {
      this.context ||= new C();
      if (this.context.state === 'suspended') this.context.resume().catch(() => {});
      return this.context;
    } catch { return null; }
  }
  tone(freq, dur, vol, type = 'sine', delay = 0) {
    const ctx = this.ensure(); if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator(); const gain = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(vol, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain).connect(ctx.destination);
    this.sources.add(osc);
    osc.addEventListener('ended', () => this.sources.delete(osc), { once: true });
    osc.start(start); osc.stop(start + dur + 0.02);
  }
  pick() { this.tone(460, 0.06, 0.018, 'triangle'); }
  place() { this.tone(520, 0.08, 0.02, 'sine'); this.tone(640, 0.07, 0.012, 'triangle', 0.03); }
  weigh() { this.tone(180, 0.12, 0.02, 'sine'); this.tone(240, 0.14, 0.016, 'triangle', 0.05); }
  balance() { this.tone(392, 0.12, 0.02, 'sine'); this.tone(494, 0.12, 0.016, 'sine', 0.08); }
  tilt() { this.tone(300, 0.1, 0.02, 'triangle'); this.tone(220, 0.12, 0.016, 'sine', 0.06); }
  ok() { [392, 523, 659].forEach((f, i) => this.tone(f, 0.16, 0.022, 'triangle', i * 0.05)); }
  bad() { this.tone(160, 0.14, 0.026, 'sawtooth'); this.tone(110, 0.16, 0.018, 'sawtooth', 0.05); }
  finale() { [330, 440, 554, 659, 880].forEach((f, i) => this.tone(f, 0.28, 0.024, 'triangle', i * 0.06)); }
  setMuted(v) {
    this.muted = v;
    try { localStorage.setItem(SOUND_KEY, v ? '1' : '0'); } catch {}
    if (v && this.context) { this.sources.forEach((s) => { try { s.stop(); } catch {} }); this.sources.clear(); }
  }
}
const sound = new SoundEngine();

let unlocked = 0;
let completed = new Set();
try {
  const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
  if (raw && typeof raw === 'object') {
    unlocked = Math.max(0, Math.min(MISSIONS.length - 1, Number(raw.unlocked) || 0));
    completed = new Set((raw.completed || []).map(Number).filter((n) => n >= 0 && n < MISSIONS.length));
    if (completed.size) unlocked = Math.max(unlocked, Math.min(MISSIONS.length - 1, Math.max(...completed) + 1));
  }
} catch {}

let missionIndex = completed.has(MISSIONS.length - 1) ? MISSIONS.length - 1 : Math.min(unlocked, MISSIONS.length - 1);
let coinCount = 9;
let fakeId = 1;
let fakeKind = 'light';
let left = new Set();
let right = new Set();
let genuine = new Set();
let possibilities = [];
let selectedId = null;
let targetSide = 'left';
let accuseMode = false;
let weighCount = 0;
let busy = false;
let won = false;
let lost = false;
let statusKey = { type: 'ready' };
let lastTilt = 'flat';
let beamAngle = 0;
let beamTarget = 0;

function saveProgress() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ unlocked, completed: [...completed] })); } catch {}
}
function mission() { return missionAt(missionIndex); }
function readDebug() {
  try { const raw = JSON.parse(localStorage.getItem(DEBUG_KEY) || 'null'); return raw && typeof raw === 'object' ? raw : null; } catch { return null; }
}
function pickFake(count, unknownBias) {
  const debug = readDebug();
  if (debug && debug.mission === missionIndex) {
    const id = Math.max(1, Math.min(count, Number(debug.fakeId) || 1));
    const kind = debug.fakeKind === 'heavy' ? 'heavy' : 'light';
    if (!unknownBias) return { id, kind: 'light' };
    return { id, kind };
  }
  const id = 1 + Math.floor(Math.random() * count);
  if (!unknownBias) return { id, kind: 'light' };
  return { id, kind: Math.random() < 0.5 ? 'light' : 'heavy' };
}
function suspectIds() { return new Set(suspectIdList(possibilities)); }
function suspectCount() { return suspectIds().size; }
function possibilityCount() { return possibilities.length; }

function startMission(index, opts = {}) {
  missionIndex = index;
  const m = mission();
  coinCount = m.coins;
  const picked = pickFake(coinCount, m.unknownBias);
  fakeId = picked.id;
  fakeKind = m.unknownBias ? picked.kind : 'light';
  left = new Set(); right = new Set(); genuine = new Set();
  possibilities = initialPossibilities(coinCount, m.unknownBias);
  selectedId = null; accuseMode = false; weighCount = 0; busy = false; won = false; lost = false;
  lastTilt = 'flat'; beamTarget = 0;
  statusKey = { type: 'ready' };
  if (els.nextBtn) els.nextBtn.hidden = true;
  if (els.completeModal) els.completeModal.hidden = true;
  if (els.resultChip) els.resultChip.hidden = true;
  if (!opts.silent) window.cool?.stage?.('mission' + (index + 1));
  rebuildCoins();
  render();
}

function setStatus(type, payload = {}) { statusKey = { type, ...payload }; renderStatus(); }
function renderStatus() {
  const s = statusKey;
  const map = {
    ready: () => t('m' + (missionIndex + 1) + 'Ready'),
    selected: () => t('selected', s.n),
    placed: () => t('placed', s.n, s.side),
    removed: () => t('removed', s.n),
    cleared: () => t('cleared'),
    needEqual: () => t('needEqual', s.a, s.b),
    emptyPan: () => t('emptyPan'),
    weighing: () => t('weighing'),
    resultLeft: () => (t('resultLeft') + ' ' + (s.extra || '')).trim(),
    resultRight: () => (t('resultRight') + ' ' + (s.extra || '')).trim(),
    resultBalance: () => (t('resultBalance') + ' ' + (s.extra || '')).trim(),
    overWeigh: () => t('overWeigh'),
    wrongAccuse: () => t('wrongAccuse', s.n),
    correctAccuse: () => t('correctAccuse', s.n, s.w, s.kind),
    failLimit: () => t('failLimit'),
    accuseHelp: () => t('accuseHelp'),
    accuseCancel: () => t('accuseCancel'),
    onlySuspects: () => t('onlySuspects'),
    magicMoment: () => t('magicMoment'),
    hint: () => t('m' + (missionIndex + 1) + 'Hint'),
  };
  els.status.textContent = (map[s.type] || map.ready)();
}

function placeCoin(id, side) {
  if (won || lost || busy || demo.active) return;
  if (genuine.has(id)) { setStatus('onlySuspects'); return; }
  left.delete(id); right.delete(id);
  if (side === 'left') left.add(id); else right.add(id);
  selectedId = null;
  sound.place();
  window.cool?.track?.('place_coin');
  setStatus('placed', { n: id, side });
  render();
}
function toggleSelect(id) {
  if (won || lost || busy || demo.active) return;
  if (accuseMode) { doAccuse(id); return; }
  if (left.has(id) || right.has(id)) {
    left.delete(id); right.delete(id); selectedId = null; sound.pick();
    setStatus('removed', { n: id }); render(); return;
  }
  if (genuine.has(id)) { setStatus('onlySuspects'); return; }
  placeCoin(id, targetSide);
}
function clearPans() {
  if (busy || won || demo.active) return;
  left.clear(); right.clear(); selectedId = null; lastTilt = 'flat'; beamTarget = 0;
  els.resultChip.hidden = true; sound.pick(); setStatus('cleared'); render();
}
function doWeigh() {
  if (busy || won || lost || demo.active) return;
  if (weighCount >= mission().maxWeigh) { setStatus('overWeigh'); sound.bad(); return; }
  const check = canWeighPans([...left], [...right]);
  if (check === 'empty') { setStatus('emptyPan'); sound.bad(); return; }
  if (check === 'unequal') { setStatus('needEqual', { a: left.size, b: right.size }); sound.bad(); return; }
  busy = true; accuseMode = false; selectedId = null; beamTarget = 0;
  setStatus('weighing'); sound.weigh(); window.cool?.track?.('weigh'); render();
  const leftIds = [...left]; const rightIds = [...right];
  const outcome = weighResult(leftIds, rightIds, fakeId, fakeKind);
  window.setTimeout(() => {
    lastTilt = outcome === 'balance' ? 'flat' : outcome;
    beamTarget = outcome === 'left' ? 0.22 : outcome === 'right' ? -0.22 : 0;
    weighCount += 1;
    const before = possibilityCount();
    possibilities = filterPossibilities(possibilities, leftIds, rightIds, outcome);
    genuine = new Set(genuineIds(coinCount, possibilities));
    const after = possibilityCount();
    if (outcome === 'balance') sound.balance(); else sound.tilt();
    const kept = mission().unknownBias ? possibilityCount() : suspectCount();
    const extraText = mission().unknownBias ? t('markedUnknown', kept) : t('markedLight', suspectCount(), Math.max(0, before - after));
    if (before > after && weighCount === 1) setStatus('magicMoment');
    else if (outcome === 'left') setStatus('resultLeft', { extra: extraText });
    else if (outcome === 'right') setStatus('resultRight', { extra: extraText });
    else setStatus('resultBalance', { extra: extraText });
    left.clear(); right.clear();
    els.resultChip.hidden = false;
    els.resultChip.textContent = outcome === 'left' ? t('resultLeft') : outcome === 'right' ? t('resultRight') : t('resultBalance');
    busy = false;
    render();
  }, isSoftwareGL || reducedMotion ? 80 : 700);
}
function doAccuse(id) {
  if (busy || won || lost || demo.active) return;
  if (genuine.has(id)) { setStatus('onlySuspects'); sound.bad(); return; }
  window.cool?.track?.('accuse');
  if (id === fakeId) {
    won = true; accuseMode = false; sound.ok();
    setStatus('correctAccuse', { n: id, w: weighCount, kind: fakeKind });
    completed.add(missionIndex);
    unlocked = Math.max(unlocked, Math.min(MISSIONS.length - 1, missionIndex + 1));
    saveProgress();
    window.cool?.stage?.('cleared' + (missionIndex + 1));
    if (missionIndex >= MISSIONS.length - 1) {
      window.cool?.complete?.();
      els.completeModal.hidden = false;
      sound.finale();
    } else els.nextBtn.hidden = false;
    render();
    return;
  }
  sound.bad();
  setStatus('wrongAccuse', { n: id });
  if (mission().strict && weighCount >= mission().maxWeigh) { lost = true; setStatus('failLimit'); }
  render();
}
function toggleAccuseMode() {
  if (busy || won || lost || demo.active) return;
  accuseMode = !accuseMode; selectedId = null; sound.pick();
  setStatus(accuseMode ? 'accuseHelp' : 'accuseCancel');
  render();
}

/* ---------- three ---------- */
let renderer, scene, camera, controls;
let webglReady = false, isSoftwareGL = false, rafId = null, lastFrameTime = 0;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const groups = { room: new THREE.Group(), scale: new THREE.Group(), coins: new THREE.Group() };
let beam = null;
const coinMeshes = new Map();

function detectSoftwareRenderer(gl) {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const raw = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return /swiftshader|llvmpipe|software|mesa offscreen/i.test(String(raw || ''));
  } catch { return false; }
}
function std(color, opts = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.08, ...opts }); }
function makeCanvasTexture(draw, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = isSoftwareGL ? 1 : 4;
  return tex;
}
function labelSprite(text, opts = {}) {
  const tex = makeCanvasTexture((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = opts.bg || 'rgba(255,248,232,0.94)';
    ctx.strokeStyle = opts.border || '#8a5a22';
    ctx.lineWidth = 8;
    roundRect(ctx, 6, 6, w - 12, h - 12, 28); ctx.fill(); ctx.stroke();
    ctx.fillStyle = opts.fg || '#3b2712';
    ctx.font = '800 ' + (opts.font || 64) + 'px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 2);
  }, opts.w || 256, opts.h || 128);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  s.scale.set(opts.sx || 0.7, opts.sy || 0.34, 1);
  s.renderOrder = 4;
  return s;
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function initThree() {
  try {
    renderer = new THREE.WebGLRenderer({ canvas: els.scene, antialias: true, alpha: false });
  } catch {
    els.nogl.hidden = false; return;
  }
  isSoftwareGL = detectSoftwareRenderer(renderer.getContext());
  renderer.setPixelRatio(isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 200);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.48; controls.minDistance = 4; controls.maxDistance = 28;
  if (!isSoftwareGL) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  }
  scene.add(groups.room, groups.scale, groups.coins);
  buildRoom();
  buildScale();
  webglReady = true;
  setCameraPreset('hero', true);
  window.addEventListener('resize', handleResize);
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wakeScene(); });
  wakeScene();
}

function buildRoom() {
  const wood = std(0x6b4226, { roughness: 0.72 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(28, 22), std(0x8a5a32, { roughness: 0.78 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.02; groups.room.add(floor);
  for (let i = -6; i <= 6; i += 1) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.01, 22), std(0x6e4524, { roughness: 0.8 }));
    plank.position.set(i * 1.15, 0.0, 0); groups.room.add(plank);
  }
  const back = new THREE.Mesh(new THREE.PlaneGeometry(28, 10), std(0x3e2a22, { roughness: 0.9 }));
  back.position.set(0, 4.6, -6.2); groups.room.add(back);
  const table = new THREE.Mesh(new RoundedBoxGeometry(11.2, 0.28, 6.4, 2, 0.06), std(0xa56a38, { roughness: 0.55 }));
  table.position.set(-0.4, 0.55, 0.4); groups.room.add(table);
  [[-5.4, -2.2], [4.6, -2.2], [-5.4, 3.0], [4.6, 3.0]].forEach(([x, z]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.7, 10), wood);
    leg.position.set(x, 0.28, z); groups.room.add(leg);
  });
  const chest = new THREE.Mesh(new RoundedBoxGeometry(2.2, 1.15, 1.4, 2, 0.06), std(0x7a3e22, { roughness: 0.6 }));
  chest.position.set(-4.3, 1.25, -1.6); groups.room.add(chest);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(2.3, 0.18, 1.5, 2, 0.05), std(0x8d4a28, { roughness: 0.55 }));
  lid.position.set(-4.3, 1.95, -1.85); lid.rotation.x = -0.7; groups.room.add(lid);
  const band = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.12, 1.46), std(0xd4a24a, { metalness: 0.7, roughness: 0.32 }));
  band.position.set(-4.3, 1.35, -1.6); groups.room.add(band);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 1.3, 16), std(0x6a4328, { roughness: 0.7 }));
  barrel.position.set(3.6, 0.65, -3.4); groups.room.add(barrel);
  [-0.35, 0.35].forEach((y) => {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.035, 8, 20), std(0xc9a15a, { metalness: 0.65, roughness: 0.35 }));
    hoop.rotation.x = Math.PI / 2; hoop.position.set(3.6, 0.65 + y, -3.4); groups.room.add(hoop);
  });
  const lamp = new THREE.PointLight(0xffd7a0, isSoftwareGL ? 0.6 : 1.4, 16, 1.6);
  lamp.position.set(-2.2, 4.2, 1.5); groups.room.add(lamp);
  const hemi = new THREE.HemisphereLight(0xfff1d6, 0x3a2a1c, theme === 'dark' ? 0.55 : 0.85);
  groups.room.add(hemi);
  const key = new THREE.DirectionalLight(0xfff4e0, theme === 'dark' ? 1.1 : 1.6);
  key.position.set(4, 8, 6); groups.room.add(key);
  scene.background = new THREE.Color(theme === 'dark' ? 0x1a140f : 0xc9a57a);
  scene.fog = new THREE.Fog(scene.background, 16, 36);
}
function buildScale() {
  const brass = std(0xd7b15a, { metalness: 0.82, roughness: 0.28 });
  const dark = std(0x5c3b22, { roughness: 0.6 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 0.22, 24), brass);
  base.position.set(0, 0.8, -0.6); groups.scale.add(base);
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 2.3, 16), brass);
  column.position.set(0, 2.0, -0.6); groups.scale.add(column);
  const pivot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), brass);
  pivot.position.set(0, 3.15, -0.6); groups.scale.add(pivot);
  beam = new THREE.Group();
  beam.position.set(0, 3.15, -0.6);
  groups.scale.add(beam);
  const arm = new THREE.Mesh(new RoundedBoxGeometry(4.6, 0.1, 0.16, 1, 0.03), brass);
  beam.add(arm);
  const needle = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.42, 10), std(0xc4452d, { roughness: 0.4 }));
  needle.position.set(0, 0.28, 0); beam.add(needle);
  [-1, 1].forEach((side) => {
    const hanger = new THREE.Group();
    hanger.position.set(side * 2.05, 0, 0);
    beam.add(hanger);
    [-0.28, 0.28].forEach((dx) => {
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.15, 6), brass);
      chain.position.set(dx, -0.62, 0); hanger.add(chain);
    });
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.7, 0.08, 24), std(0xe0c27a, { metalness: 0.75, roughness: 0.3 }));
    pan.position.y = -1.22; hanger.add(pan);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.035, 8, 24), brass);
    rim.rotation.x = Math.PI / 2; rim.position.y = -1.16; hanger.add(rim);
    hanger.userData.side = side < 0 ? 'left' : 'right';
    pan.userData.pan = hanger.userData.side;
    hanger.userData.panMesh = pan;
  });
  const plate = labelSprite(lang === 'zh' ? '等臂天平' : 'Balance', { sx: 1.15, sy: 0.36 });
  plate.position.set(0, 3.05, 0.42); groups.scale.add(plate);
  groups.scale.userData.plate = plate;
}

function coinTexture(n, genuineCoin) {
  return makeCanvasTexture((ctx, w, h) => {
    const g = ctx.createRadialGradient(w * 0.38, h * 0.32, 8, w / 2, h / 2, w * 0.48);
    g.addColorStop(0, genuineCoin ? '#d9dde3' : '#ffe7a0');
    g.addColorStop(1, genuineCoin ? '#8d949e' : '#c8891d');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.46, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = genuineCoin ? '#6d737c' : '#8a5a12'; ctx.lineWidth = 8; ctx.stroke();
    ctx.fillStyle = genuineCoin ? '#3c424a' : '#5a3708';
    ctx.font = '800 78px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(n), w / 2, h / 2 + 4);
  }, 160, 160);
}

function trayLayout(count) {
  const portrait = isPortrait();
  const cols = portrait ? (count > 12 ? 5 : count > 9 ? 4 : 5) : (count > 12 ? 9 : count > 9 ? 6 : count);
  const rows = Math.ceil(count / cols);
  const spots = [];
  for (let i = 0; i < count; i += 1) {
    const c = i % cols; const r = Math.floor(i / cols);
    const x = (c - (cols - 1) / 2) * 0.72 - 0.3;
    const z = 1.55 + r * 0.7;
    spots.push([x, z]);
  }
  return spots;
}
function panLayout(ids, side) {
  const list = [...ids];
  const cols = Math.min(3, Math.max(1, list.length));
  return list.map((id, i) => {
    const c = i % cols; const r = Math.floor(i / cols);
    const x = side * 2.05 + (c - (cols - 1) / 2) * 0.38;
    const z = -0.6 + (r - 0.4) * 0.36;
    return { id, x, z };
  });
}

function rebuildCoins() {
  if (!webglReady) return;
  while (groups.coins.children.length) {
    const o = groups.coins.children.pop();
    o.traverse((n) => { n.geometry?.dispose?.(); if (n.material?.map) n.material.map.dispose(); n.material?.dispose?.(); });
  }
  coinMeshes.clear();
  for (let id = 1; id <= coinCount; id += 1) {
    const g = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 24), std(0xe2b24a, { metalness: 0.78, roughness: 0.28 }));
    mesh.userData.coin = id;
    g.add(mesh);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.26, 24), new THREE.MeshBasicMaterial({ map: coinTexture(id, false), transparent: true }));
    face.rotation.x = -Math.PI / 2; face.position.y = 0.045; face.userData.coin = id;
    g.add(face);
    g.userData.coin = id; g.userData.face = face;
    groups.coins.add(g);
    coinMeshes.set(id, g);
  }
  layoutCoins();
}
function layoutCoins() {
  if (!webglReady) return;
  const spots = trayLayout(coinCount);
  const leftPos = panLayout(left, -1);
  const rightPos = panLayout(right, 1);
  for (let id = 1; id <= coinCount; id += 1) {
    const g = coinMeshes.get(id); if (!g) continue;
    let x, z, y = 0.78;
    const lp = leftPos.find((p) => p.id === id);
    const rp = rightPos.find((p) => p.id === id);
    if (lp) { x = lp.x; z = lp.z; y = 1.98 + beam.rotation.z * (lp.x); }
    else if (rp) { x = rp.x; z = rp.z; y = 1.98; }
    else { const s = spots[id - 1]; x = s[0]; z = s[1]; }
    g.position.set(x, y, z);
    const isGen = genuine.has(id);
    g.userData.face.material.map = coinTexture(id, isGen);
    g.userData.face.material.needsUpdate = true;
    g.scale.setScalar(selectedId === id ? 1.12 : 1);
  }
}

function isPortrait() { return window.innerWidth / Math.max(1, window.innerHeight) < 0.85; }
let camPreset = 'hero';
const camAnim = { active: false, pos: new THREE.Vector3(), look: new THREE.Vector3() };
function presetPose(name) {
  const portrait = isPortrait();
  const dl = demo.active ? 1.1 : 0;
  if (portrait) {
    if (name === 'scale') return { pos: [0, 6.2, 6.4], look: [0, 2.1, -0.4] };
    if (name === 'chest') return { pos: [0, 7.4, 8.2], look: [-0.2, 0.6, 1.8] };
    if (name === 'top') return { pos: [0, 12.5, 2.2], look: [0, 0.6, 0.6] };
    return { pos: [0, 11.6 + dl, 13.4 + dl * 0.3], look: [-0.15, 1.05, 0.8] };
  }
  if (name === 'scale') return { pos: [1.6, 4.6, 6.2], look: [0.3, 2.2, -0.5] };
  if (name === 'chest') return { pos: [1.8, 5.4, 7.4], look: [0.2, 0.7, 1.6] };
  if (name === 'top') return { pos: [1.4, 11.2, 3.2], look: [0.6, 0.6, 0.4] };
  return { pos: [2.6, 6.4, 9.2], look: [0.7, 1.35, 0.35] };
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
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.fov = window.innerWidth < 700 ? 52 : 42;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  layoutCoins();
  setCameraPreset(camPreset, true);
}

const pointer = { x: 0, y: 0, moved: 0 };
function onPointerDown(e) { pointer.x = e.clientX; pointer.y = e.clientY; pointer.moved = 0; }
function onPointerUp(e) {
  if (Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y) > 7 || demo.active) return;
  if (!webglReady) return;
  const rect = renderer.domElement.getBoundingClientRect();
  const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
  const ray = new THREE.Raycaster(); ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects(groups.coins.children, true);
  if (hits.length) {
    let o = hits[0].object;
    while (o && o.userData.coin == null) o = o.parent;
    if (o) toggleSelect(o.userData.coin);
    return;
  }
  const panHits = ray.intersectObjects(groups.scale.children, true);
  const pan = panHits.find((h) => h.object.userData.pan);
  if (pan) {
    targetSide = pan.object.userData.pan;
    render();
  }
}

function renderLoop(now) {
  rafId = null;
  if (!webglReady || document.hidden) return;
  const dt = Math.min(0.05, (now - lastFrameTime) / 1000 || 0.016);
  lastFrameTime = now;
  if (beam) {
    beamAngle += (beamTarget - beamAngle) * Math.min(1, dt * 4);
    beam.rotation.z = beamAngle;
  }
  if (camAnim.active) {
    camera.position.lerp(camAnim.pos, 0.08);
    controls.target.lerp(camAnim.look, 0.08);
    if (camera.position.distanceTo(camAnim.pos) < 0.02) camAnim.active = false;
  }
  controls.update();
  layoutCoins();
  renderer.render(scene, camera);
  if (!reducedMotion || camAnim.active || Math.abs(beamTarget - beamAngle) > 0.001) rafId = requestAnimationFrame(renderLoop);
  else rafId = requestAnimationFrame(renderLoop);
}
function wakeScene() {
  if (!webglReady || document.hidden || rafId !== null) return;
  lastFrameTime = performance.now();
  rafId = requestAnimationFrame(renderLoop);
}

/* ---------- demo ---------- */
const demo = { active: false, step: 0, saved: null };
function snapshot() {
  return {
    missionIndex, fakeId, fakeKind, left: [...left], right: [...right], genuine: [...genuine],
    possibilities: possibilities.map((p) => ({ ...p })), selectedId, targetSide, accuseMode, weighCount, won, lost, lastTilt, statusKey: { ...statusKey },
  };
}
function restore(s) {
  if (!s) return;
  missionIndex = s.missionIndex; fakeId = s.fakeId; fakeKind = s.fakeKind;
  left = new Set(s.left); right = new Set(s.right); genuine = new Set(s.genuine);
  possibilities = s.possibilities.map((p) => ({ ...p }));
  selectedId = s.selectedId; targetSide = s.targetSide; accuseMode = s.accuseMode;
  weighCount = s.weighCount; won = s.won; lost = s.lost; lastTilt = s.lastTilt; statusKey = s.statusKey;
  beamTarget = lastTilt === 'left' ? 0.22 : lastTilt === 'right' ? -0.22 : 0;
  rebuildCoins(); render();
}
function demoPlace(idsL, idsR) {
  left = new Set(idsL); right = new Set(idsR);
}
function applyDemoStep(i) {
  demo.step = i;
  startMission(0, { silent: true });
  fakeId = 5; fakeKind = 'light';
  possibilities = initialPossibilities(9, false);
  genuine = new Set(); left = new Set(); right = new Set(); weighCount = 0; won = false; lost = false;
  lastTilt = 'flat'; beamTarget = 0; els.resultChip.hidden = true;
  if (i === 2) demoPlace([1, 2, 3], [4, 5, 6]);
  if (i === 3) {
    demoPlace([1, 2, 3], [4, 5, 6]);
    const outcome = weighResult([1, 2, 3], [4, 5, 6], 5, 'light');
    possibilities = filterPossibilities(possibilities, [1, 2, 3], [4, 5, 6], outcome);
    genuine = new Set(genuineIds(9, possibilities));
    weighCount = 1; left = new Set(); right = new Set();
    lastTilt = outcome === 'balance' ? 'flat' : outcome;
    beamTarget = outcome === 'left' ? 0.22 : outcome === 'right' ? -0.22 : 0;
    demoPlace([4], [5]);
  }
  if (i === 4) {
    possibilities = [{ id: 5, kind: 'light' }];
    genuine = new Set([1, 2, 3, 4, 6, 7, 8, 9]);
    weighCount = 2;
  }
  const cams = ['hero', 'hero', 'hero', 'hero', 'hero'];
  setCameraPreset(cams[i], true);
  renderDemoCard();
  render();
}
function renderDemoCard() {
  const steps = dict().demoSteps;
  const s = steps[demo.step];
  els.demoBadge.textContent = (demo.step + 1) + ' / ' + steps.length;
  els.demoTitle.textContent = s.title;
  els.demoWhat.textContent = s.what;
  els.demoHow.textContent = s.how;
  els.demoProgress.querySelectorAll('.demo-seg').forEach((seg, i) => {
    seg.classList.toggle('is-done', i < demo.step);
    seg.classList.toggle('is-active', i === demo.step);
  });
  els.demoPrevBtn.disabled = demo.step === 0;
  els.demoNextBtn.innerHTML = demo.step === steps.length - 1 ? '<span>' + t('demoFinish') + '</span> ✓' : '<span>' + t('demoNext') + '</span> →';
}
function startDemo() {
  if (!demo.active) demo.saved = snapshot();
  els.sidePanel.classList.remove('is-open');
  els.panelToggleBtn.setAttribute('aria-expanded', 'false');
  demo.active = true;
  els.demoCard.hidden = false;
  applyDemoStep(0);
}
function stopDemo() {
  demo.active = false;
  els.demoCard.hidden = true;
  restore(demo.saved);
  setCameraPreset('hero', true);
}

/* ---------- ui ---------- */
function renderNav() {
  els.missionNav.innerHTML = '';
  MISSIONS.forEach((m, index) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chapter-btn' + (index === missionIndex ? ' is-active' : '');
    b.textContent = String(index + 1);
    b.disabled = index > unlocked || demo.active;
    b.title = index > unlocked ? t('lockedMission') : t('m' + (index + 1) + 'Title');
    b.addEventListener('click', () => { if (index <= unlocked && !demo.active) startMission(index); });
    els.missionNav.append(b);
  });
}
function renderTray() {
  els.tray.innerHTML = '';
  for (let id = 1; id <= coinCount; id += 1) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'coin';
    btn.textContent = String(id);
    btn.dataset.coin = String(id);
    btn.setAttribute('role', 'listitem');
    if (left.has(id) || right.has(id)) btn.classList.add('is-on-pan');
    if (genuine.has(id)) btn.classList.add('is-genuine');
    if (accuseMode && !genuine.has(id)) btn.classList.add('is-hot');
    const state = genuine.has(id) ? 'genuine' : 'suspect';
    btn.setAttribute('aria-label', t('coinAria', id, state));
    btn.addEventListener('click', () => toggleSelect(id));
    els.tray.append(btn);
  }
}
function render() {
  const m = mission();
  const n = missionIndex + 1;
  els.missionNumber.textContent = String(n).padStart(2, '0');
  els.missionStamp.textContent = String(n).padStart(2, '0');
  els.missionKicker.textContent = t('m' + n + 'Kicker');
  els.missionTitle.textContent = t('m' + n + 'Title');
  els.missionText.textContent = t('m' + n + 'Text');
  els.ruleText.textContent = t('m' + n + 'Rule');
  els.lessonText.textContent = t('m' + n + 'Lesson');
  els.suspectText.textContent = String(suspectCount());
  els.weighUsed.textContent = String(weighCount);
  els.weighMax.textContent = String(m.maxWeigh);
  els.feeText.textContent = String(weighCount);
  els.targetLeft.classList.toggle('is-active', targetSide === 'left');
  els.targetRight.classList.toggle('is-active', targetSide === 'right');
  els.accuseBtn.classList.toggle('is-active', accuseMode);
  els.trayHint.textContent = accuseMode ? t('trayHintAccuse') : t('trayHint');
  renderNav();
  renderTray();
  renderStatus();
  layoutCoins();
  document.querySelectorAll('[data-t]').forEach((node) => {
    const key = node.getAttribute('data-t');
    const val = dict()[key];
    if (typeof val === 'string') node.textContent = val;
  });
  els.soundBtn.textContent = sound.muted ? '🔇' : '🔊';
  els.themeBtn.textContent = theme === 'light' ? '🌙' : '☀️';
  els.langBtn.textContent = lang === 'zh' ? 'EN' : '中';
  if (demo.active) renderDemoCard();
  wakeScene();
}

els.targetLeft.addEventListener('click', () => { targetSide = 'left'; render(); });
els.targetRight.addEventListener('click', () => { targetSide = 'right'; render(); });
els.clearBtn.addEventListener('click', clearPans);
els.weighBtn.addEventListener('click', doWeigh);
els.accuseBtn.addEventListener('click', toggleAccuseMode);
els.hintBtn.addEventListener('click', () => { if (demo.active) return; sound.pick(); setStatus('hint'); });
els.resetBtn.addEventListener('click', () => { if (!demo.active) startMission(missionIndex); });
els.nextBtn.addEventListener('click', () => { if (missionIndex < MISSIONS.length - 1) startMission(missionIndex + 1); });
els.playAgainBtn.addEventListener('click', () => {
  completed = new Set(); unlocked = 0; saveProgress(); els.completeModal.hidden = true; startMission(0);
});
els.soundBtn.addEventListener('click', () => { sound.setMuted(!sound.muted); render(); });
els.langBtn.addEventListener('click', () => {
    lang = lang === 'zh' ? 'en' : 'zh';
    try { localStorage.setItem('kidslab.lang', lang); } catch {}
    window.cool?.preferences?.setLang?.(lang);
    render();
  });
els.themeBtn.addEventListener('click', () => window.cool.preferences.toggleTheme());
els.demoBtn.addEventListener('click', () => { if (demo.active) stopDemo(); else startDemo(); });
els.demoCloseBtn.addEventListener('click', stopDemo);
els.demoPrevBtn.addEventListener('click', () => { if (demo.step > 0) applyDemoStep(demo.step - 1); });
els.demoNextBtn.addEventListener('click', () => { if (demo.step < dict().demoSteps.length - 1) applyDemoStep(demo.step + 1); else stopDemo(); });
els.panelToggleBtn.addEventListener('click', () => {
  const open = !els.sidePanel.classList.contains('is-open');
  els.sidePanel.classList.toggle('is-open', open);
  els.panelToggleBtn.setAttribute('aria-expanded', String(open));
});
els.panelCloseBtn.addEventListener('click', () => { els.sidePanel.classList.remove('is-open'); els.panelToggleBtn.setAttribute('aria-expanded', 'false'); });
els.camPresets.addEventListener('click', (e) => { const b = e.target.closest('.cam-btn'); if (b) setCameraPreset(b.dataset.cam); });

window.__PIRATE_SCALES__ = {
  getState: () => ({
    missionIndex, fakeId, fakeKind, weighCount, left: [...left], right: [...right], genuine: [...genuine],
    suspects: [...suspectIds()], possibilities: possibilities.map((p) => ({ ...p })), won, lost, busy, demo: demo.active,
  }),
  startMission: (i) => startMission(i),
  setDebug: (fake, kind = 'light', mission = missionIndex) => {
    try { localStorage.setItem(DEBUG_KEY, JSON.stringify({ fakeId: fake, fakeKind: kind, mission })); } catch {}
  },
  clearDebug: () => { try { localStorage.removeItem(DEBUG_KEY); } catch {} },
  weigh: doWeigh, accuse: doAccuse, place: placeCoin, clearPans,
  webgl: () => webglReady,
};

window.cool?.preferences?.subscribe?.((change) => {
  if (change && change.kind === 'lang') lang = change.value === 'en' ? 'en' : 'zh';
  else if (change && change.kind === 'theme') theme = change.value === 'dark' ? 'dark' : 'light';
  else if (change && (change.lang || change.theme)) {
    if (change.lang) lang = change.lang === 'en' ? 'en' : 'zh';
    if (change.theme) theme = change.theme === 'dark' ? 'dark' : 'light';
  }
  document.title = t('doc');
  render();
});
if (window.cool?.bindI18n && !window.cool?.preferences?.subscribe) {
  window.cool.bindI18n(I18N, { onChange({ lang: nextLang, theme: nextTheme }) { lang = nextLang; theme = nextTheme; render(); } });
}

initThree();
rebuildCoins();
startMission(missionIndex, { silent: true });
