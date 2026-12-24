import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import * as M from './model.mjs';

/* ================= Preferences & Storage ================= */
const SAVE_KEY = 'kidslab.foxstones';
const MUTE_KEY = 'kidslab.sound.muted';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function readJSON(k) { try { const v = JSON.parse(localStorage.getItem(k) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } }
const save = readJSON(SAVE_KEY);
let soundOn = true;
try { soundOn = localStorage.getItem(MUTE_KEY) !== 'true'; } catch { /* ignore */ }
let lang = window.cool?.preferences?.lang || (localStorage.getItem('kidslab.lang') === 'en' ? 'en' : 'zh');
if (lang !== 'en') lang = 'zh';
let theme = window.cool?.preferences?.theme || (localStorage.getItem('kidslab.theme') === 'dark' ? 'dark' : 'light');
if (theme !== 'dark') theme = 'light';

/* ================= I18N ================= */
const I18N = {
  zh: {
    doc: '🦊 狐狸的石子 · KidsLab', back: '返回平台', title: '狐狸的石子', controls: '策略台', panelTitle: '策略台',
    demoStart: '完整演示', demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始对局', demoWhatTag: '这是什么', demoHowTag: '怎么玩',
    hudMode: '玩法', hudLeft: '剩余石子', hudTurn: '回合', hudStreak: '连胜挑战',
    camHero: '全景', camTable: '石桌特写', camFox: '狐狸视角', camTop: '俯瞰',
    camHint: '拖拽旋转 3D 林间石阵 · 滚轮缩放 · 点石子或按数量拿取',
    viewPlay: '🦊 对战狐狸', viewPattern: '🔍 规律透视', viewFree: '🎲 自由规则',
    eyebrow: '逆向推理森林', rulePick: '选择玩法', takeLabel: '拿几颗？（也可以直接点 3D 石子）',
    patternLead: '模数实验室：拖动石子数，看石阵怎样按「一组 k+1 颗」分组。',
    misereRule: '反转规则：拿到最后一颗输',
    freeLead: '自定义规则，和狐狸斗智，或和同学轮流对弈。', freeMax: '每次最多拿',
    oppFox: '🦊 挑战狐狸', oppDuo: '👫 双人对战', firstMe: '我先拿', firstFox: '狐狸先拿', firstP1: '玩家 A 先', firstP2: '玩家 B 先',
    freeStart: '▶ 按这个规则开局', freeMode: '自由规则',
    freeWinFirst: (b) => '这个开局先手有必胜策略：每次和对手凑成一组 ' + b + ' 颗。',
    freeWinSecond: '这个开局先手会陷入坑位，后手有必胜策略。',
    xray: '石阵分组光环（k+1 一组）',
    chooseFirst: '这一局谁先拿？', humanFirst: '我先拿', foxFirst: '狐狸先拿',
    gotIt: '我懂了', howTo: '❓ 怎么玩',
    labTitle: '策略实验室', glasses: '提示眼镜（玩 3 局后解锁）', stonesCount: '石子数', newRound: '新开一局', openReplay: '打开复盘板', again: '再来一局', badgeTitle: '策略大师', badgeSub: '我不是运气好，我是算出来的。',
    classic: '经典 1–3', max4: '变体 1–4', misere: '反转局', chooser: '谁先拿？', setup: '教兔子',
    classicSub: '每次拿 1–3 颗，最后一颗赢', max4Sub: '每次最多拿 4 颗', misereSub: '拿最后一颗反而输', chooserSub: '先选谁开始', setupSub: '替兔子选择拿几颗',
    modeRule: (max, misere) => '每次可以拿 1–' + max + ' 颗，' + (misere ? '拿到最后一颗的人输' : '拿到最后一颗的人赢') + '。',
    ruleTake: '① 你先拿', ruleFox: '② 狐狸再拿', ruleWin: '③ 最后一颗赢', ruleLose: '③ 最后一颗输',
    ruleP1: '① 玩家 A 拿', ruleP2: '② 玩家 B 拿', ruleBunny: '① 兔子先拿',
    takeButton: (n) => '拿 ' + n + ' 颗', stonesLabel: (n) => '桌上还剩 ' + n + ' 颗石子',
    remain: (n) => '还剩 ' + n + ' 颗', turnHuman: '🟠 你的回合', turnFox: '🦊 狐狸的回合', turnRabbit: '🐰 帮兔子选', turnP1: '🟠 玩家 A', turnP2: '🔵 玩家 B',
    streak: (n) => n + '/3',
    foxThink: '正在挑…', foxSmug: '嘿嘿，看我的～', foxSad: '帽子飞啦！', foxIdle: '等你先拿',
    startMove: '石子都在这里。现在轮到你先选。', foxStarts: '这局狐狸先拿。看看它拿几颗。', rabbitStarts: '小兔子等你替它选。',
    p1Starts: '玩家 A 先拿。', p2Starts: '玩家 B 先拿。',
    youTook: (n, left) => '你拿走 ' + n + ' 颗，还剩 ' + left + ' 颗。', foxTook: (n, left) => '狐狸拿走 ' + n + ' 颗，还剩 ' + left + ' 颗。轮到你！', rabbitTook: (n, left) => '兔子照你说的拿走 ' + n + ' 颗，还剩 ' + left + ' 颗。',
    pTook: (p, n, left) => '玩家 ' + p + ' 拿走 ' + n + ' 颗，还剩 ' + left + ' 颗。',
    taking: (n) => '拿起 ' + n + ' 颗石子…', foxTaking: '狐狸正在拿石子…', waitFox: '狐狸正在选，不用点，马上又轮到你。',
    tooMany: (k) => '一次最多拿 ' + k + ' 颗，换一颗更靠近末端的石子试试。',
    firstTakeTip: (max, misere) => '先试一次：点“拿 1 颗”到“拿 ' + max + ' 颗”，或直接点桌上的石子。' + (misere ? '小心，拿到最后一颗反而会输！' : '谁拿到最后一颗，谁就赢！'),
    takeTip: (max) => '轮到你：点橙色按钮或桌上的石子，拿走 1–' + max + ' 颗。',
    duoTip: (p, max) => '玩家 ' + p + '：点按钮或石子，拿走 1–' + max + ' 颗。',
    bestTip: (n, pit) => '提示眼镜说：拿 ' + n + ' 颗，给对手留下 ' + pit + ' 颗。', noBest: '现在没有稳稳的一步，先选一个合法拿法。',
    rabbitAsk: '小兔子问：我该拿几颗呀？请替它选一个橙色按钮。',
    humanWin: '你拿到了最后一颗，你赢了！', foxWin: '狐狸拿到了最后一颗。看看复盘板，再试一次！', humanWinMisere: '狐狸拿了最后一颗，所以你赢了！', foxWinMisere: '你拿了最后一颗，所以这一局狐狸赢。', rabbitWin: '你和兔子拿到了最后一颗，配合成功！', rabbitLose: '狐狸拿到了最后一颗。再帮兔子想想！',
    pWin: (p, misere, last) => misere ? '玩家 ' + last + ' 拿了最后一颗，玩家 ' + p + ' 赢！' : '玩家 ' + p + ' 拿到了最后一颗，玩家 ' + p + ' 赢！',
    replayTitle: '这一局发生了什么？', replayIntro: '点一点经过的数字。红色数字很难赢，我们把它叫作“坑位”。',
    pitExplain: (n, b) => '剩 ' + n + ' 颗是“坑位”。对手可以让两人这一轮合计拿 ' + b + ' 颗，把好机会一直留给自己。',
    safeExplain: (n, take, pit) => '剩 ' + n + ' 颗时，拿 ' + take + ' 颗，把红色的 ' + pit + ' 留给对手。',
    unlocked: '提示眼镜解锁了！打开它，看看该选哪个橙色按钮。',
    patPit: (n, b, mis) => '剩 ' + n + ' 颗是坑位' + (mis ? '（反转规则：比 ' + b + ' 的倍数多 1）' : '（正好是 ' + b + ' 的倍数）') + '：轮到谁拿，谁都难赢。',
    patSafe: (n, take, leave, b) => '剩 ' + n + ' 颗不是坑位：拿走 ' + take + ' 颗，给对手留下 ' + leave + ' 颗（凑成一组 ' + b + '）。',
    patLone: '反转规则下只剩 1 颗：只能拿走最后一颗，所以输。',
    boardTitle: '必胜石碑', boardGroup: (b) => '一组 ' + b + ' 颗',
    demoSteps: [
      { title: '第 1 步：认识林间石阵', what: '这是森林里的苔藓石桌博弈台。桌上摆着一排排润泽的鹅卵石，对面坐着小狐狸，旁边是你的木碗和狐狸的布袋。', how: '你和狐狸轮流拿石子，每次可以拿 1–3 颗。谁拿到最后一颗，谁就赢。拖动画面可以 360° 环视。' },
      { title: '第 2 步：拿走石子', what: '桌上有 9 颗石子。发光的石子就是这一步要拿走的。', how: '点右侧的「拿 1 颗」到「拿 3 颗」，或者直接点桌上的石子：点第几颗（从末端数），就拿走几颗。石子会飞进你的木碗。' },
      { title: '第 3 步：狐狸的回合', what: '你拿走 1 颗后剩 8 颗。狐狸想了想，也拿走了几颗。', how: '狐狸很狡猾：只要有机会，它就会把「4 的倍数」留给你。注意看狐狸前倾思考、挥爪取石的动作。' },
      { title: '第 4 步：规律透视', what: '打开石阵分组光环后，石子按「一组 4 颗（k+1）」分开。红色数字是坑位：4、8、12、16……', how: '每次轮到你，就拿走余下的零头，让剩下的石子刚好凑满整组，把坑位留给狐狸。' },
      { title: '第 5 步：用策略赢下狐狸', what: '只要每次都把 4 的倍数留给狐狸，最后一颗就一定是你的。', how: '现在轮到你了！试试「反转局」「谁先拿？」「教兔子」，再到「规律透视」和「自由规则」里和同学对战。' },
    ],
  },
  en: {
    doc: "🦊 The Fox's Stones · KidsLab", back: 'Back', title: "The Fox's Stones", controls: 'Strategy', panelTitle: 'Strategy desk',
    demoStart: 'Guided Demo', demoPrev: 'Previous', demoNext: 'Next', demoFinish: 'Start playing', demoWhatTag: 'What is this', demoHowTag: 'How to play',
    hudMode: 'Game', hudLeft: 'Stones left', hudTurn: 'Turn', hudStreak: 'Win streak',
    camHero: 'Overview', camTable: 'Stone table', camFox: 'Fox view', camTop: 'Top view',
    camHint: 'Drag to orbit the forest stone arena · scroll to zoom · tap stones or pick a count',
    viewPlay: '🦊 Vs Fox', viewPattern: '🔍 Pattern X-ray', viewFree: '🎲 Free rules',
    eyebrow: 'Backward Reasoning Forest', rulePick: 'Choose a game', takeLabel: 'How many? (or tap the 3D stones)',
    patternLead: 'Modulo lab: drag the stone count and watch the stones split into groups of k+1.',
    misereRule: 'Reverse rule: the last stone loses',
    freeLead: 'Design your own rules and challenge the fox, or take turns with a friend.', freeMax: 'Most per turn',
    oppFox: '🦊 Vs fox', oppDuo: '👫 Two players', firstMe: 'I go first', firstFox: 'Fox goes first', firstP1: 'Player A first', firstP2: 'Player B first',
    freeStart: '▶ Start with these rules', freeMode: 'Free rules',
    freeWinFirst: (b) => 'The first player has a winning strategy here: always complete a group of ' + b + ' with the opponent.',
    freeWinSecond: 'The first player starts in a pit here, so the second player has the winning strategy.',
    xray: 'Group rings on the stones (k+1 each)',
    chooseFirst: 'Who takes first?', humanFirst: 'I go first', foxFirst: 'Fox goes first',
    gotIt: 'Got it', howTo: '❓ How to play',
    labTitle: 'Strategy lab', glasses: 'Hint glasses (unlock after 3 games)', stonesCount: 'Stones', newRound: 'New round', openReplay: 'Open replay', again: 'Play again', badgeTitle: 'Strategy Master', badgeSub: 'Not luck — I calculated it.',
    classic: 'Classic 1–3', max4: 'Variant 1–4', misere: 'Reverse game', chooser: 'Who starts?', setup: 'Teach Bunny',
    classicSub: 'Take 1–3; the last stone wins', max4Sub: 'Take up to 4 stones', misereSub: 'The last stone loses', chooserSub: 'Choose who starts', setupSub: 'Choose each move for Bunny',
    modeRule: (max, misere) => 'Take 1–' + max + ' stones each turn. ' + (misere ? 'Whoever takes the last stone loses.' : 'Whoever takes the last stone wins.'),
    ruleTake: '① Your pick', ruleFox: "② Fox's pick", ruleWin: '③ Last stone wins', ruleLose: '③ Last stone loses',
    ruleP1: '① Player A picks', ruleP2: '② Player B picks', ruleBunny: '① Bunny picks first',
    takeButton: (n) => 'Take ' + n, stonesLabel: (n) => n + ' stones remain on the table',
    remain: (n) => n + ' left', turnHuman: '🟠 Your turn', turnFox: "🦊 Fox's turn", turnRabbit: '🐰 Help Bunny', turnP1: '🟠 Player A', turnP2: '🔵 Player B',
    streak: (n) => n + '/3',
    foxThink: 'Choosing…', foxSmug: 'Hehe, watch this~', foxSad: 'My hat flew off!', foxIdle: 'Waiting for you',
    startMove: 'All stones are ready. You choose first.', foxStarts: 'The fox goes first this round. Watch how many it takes.', rabbitStarts: 'Bunny is waiting for you to choose.',
    p1Starts: 'Player A goes first.', p2Starts: 'Player B goes first.',
    youTook: (n, left) => 'You took ' + n + '. ' + left + ' stones remain.', foxTook: (n, left) => 'Fox took ' + n + '. ' + left + ' remain — your turn!', rabbitTook: (n, left) => 'Bunny took ' + n + ' as you said. ' + left + ' remain.',
    pTook: (p, n, left) => 'Player ' + p + ' took ' + n + '. ' + left + ' remain.',
    taking: (n) => 'Picking up ' + n + '…', foxTaking: 'The fox is picking up stones…', waitFox: 'The fox is choosing. Wait a moment — you are next.',
    tooMany: (k) => 'You can take at most ' + k + ' at a time. Try a stone closer to the end.',
    firstTakeTip: (max, misere) => 'Try it: tap “Take 1” through “Take ' + max + '”, or tap a stone on the table. ' + (misere ? 'Careful: taking the last stone loses!' : 'Whoever takes the last stone wins!'),
    takeTip: (max) => 'Your turn: tap an orange button or a stone to take 1–' + max + '.',
    duoTip: (p, max) => 'Player ' + p + ': tap a button or a stone to take 1–' + max + '.',
    bestTip: (n, pit) => 'Hint glasses say: take ' + n + ' and leave ' + pit + ' for your opponent.', noBest: 'There is no guaranteed move here. Pick any legal move.',
    rabbitAsk: 'Bunny asks how many to take. Choose an orange button for it.',
    humanWin: 'You took the last stone. You win!', foxWin: 'The fox took the last stone. Check the replay and try again!', humanWinMisere: 'The fox took the last stone, so you win!', foxWinMisere: 'You took the last stone, so the fox wins this round.', rabbitWin: 'You and Bunny took the last stone. Teamwork wins!', rabbitLose: 'The fox took the last stone. Help Bunny think again!',
    pWin: (p, misere, last) => misere ? 'Player ' + last + ' took the last stone, so Player ' + p + ' wins!' : 'Player ' + p + ' took the last stone. Player ' + p + ' wins!',
    replayTitle: 'What happened this round?', replayIntro: 'Tap a number you visited. Red numbers are hard to win from; we call them “pits.”',
    pitExplain: (n, b) => n + ' stones is a “pit.” An opponent can make both moves total ' + b + ' each round and keep the good chances.',
    safeExplain: (n, take, pit) => 'With ' + n + ' left, take ' + take + ' to leave the red ' + pit + ' for your opponent.',
    unlocked: 'Hint glasses unlocked! Turn them on to see which orange button to choose.',
    patPit: (n, b, mis) => n + ' stones is a pit' + (mis ? ' (reverse rule: one more than a multiple of ' + b + ')' : ' (exactly a multiple of ' + b + ')') + ': whoever moves now is in trouble.',
    patSafe: (n, take, leave, b) => n + ' is not a pit: take ' + take + ' and leave ' + leave + ' for the opponent (complete a group of ' + b + ').',
    patLone: 'Reverse rule with 1 stone left: you must take the last stone, so you lose.',
    boardTitle: 'Winning Stone', boardGroup: (b) => 'groups of ' + b,
    demoSteps: [
      { title: 'Step 1: meet the forest stone arena', what: 'This is a mossy stone game table in the forest. Rows of glossy pebbles sit on it, the little fox waits across the table, and beside it are your wooden bowl and the fox’s pouch.', how: 'You and the fox take turns picking up 1–3 stones. Whoever takes the last stone wins. Drag to look around in 360°.' },
      { title: 'Step 2: take some stones', what: 'There are 9 stones on the table. The glowing stones are the ones this move will take.', how: 'Tap “Take 1” to “Take 3” on the right, or tap a stone on the table: counting from the end, the stone you tap sets how many you take. The stones fly into your bowl.' },
      { title: 'Step 3: the fox’s turn', what: 'After you took 1, 8 stones remain. The fox thinks, then takes some too.', how: 'The fox is sly: whenever it can, it leaves a multiple of 4 for you. Watch it lean in to think and swipe the stones with its paw.' },
      { title: 'Step 4: pattern X-ray', what: 'With the group rings on, the stones split into groups of 4 (k+1). Red numbers are pits: 4, 8, 12, 16…', how: 'On each turn, take the leftover stones so the rest exactly fills whole groups, and leave the pit for the fox.' },
      { title: 'Step 5: beat the fox with a strategy', what: 'If you always leave a multiple of 4 for the fox, the last stone will be yours.', how: 'Your turn now! Try the Reverse game, Who starts? and Teach Bunny, then explore Pattern X-ray and Free rules to play a friend.' },
    ],
  },
};
const T = () => I18N[lang];
const t = (key) => T()[key] ?? I18N.zh[key] ?? key;

/* ================= DOM ================= */
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const els = {
  scene: $('#scene'), nogl: $('#nogl'), demoBtn: $('#demoBtn'), panelToggleBtn: $('#panelToggleBtn'), soundBtn: $('#soundBtn'), themeBtn: $('#themeBtn'), langBtn: $('#langBtn'),
  modeTitle: $('#modeTitle'), remaining: $('#remaining'), turn: $('#turnBadge'), streak: $('#streak'), camPresets: $('#camPresets'),
  sidePanel: $('#sidePanel'), panelCloseBtn: $('#panelCloseBtn'), viewStrip: $('#viewStrip'), ruleTitle: $('#ruleTitle'), tip: $('#tip'),
  playBody: $('#playBody'), patternBody: $('#patternBody'), freeBody: $('#freeBody'), modes: $('#modeTabs'),
  patternCount: $('#patternCount'), patternOut: $('#patternOut'), patternMax: $('#patternMax'), patternMisere: $('#patternMisere'), patternInsight: $('#patternInsight'), pitStrip: $('#pitStrip'),
  freeStones: $('#freeStones'), freeStonesOut: $('#freeStonesOut'), freeMax: $('#freeMax'), freeMaxOut: $('#freeMaxOut'), freeMisere: $('#freeMisere'), freeFirstA: $('#freeFirstA'), freeFirstB: $('#freeFirstB'), freeStart: $('#freeStart'), freeVerdict: $('#freeVerdict'),
  quickRules: $('#quickRules'), ruleTake: $('#ruleTake'), ruleFox: $('#ruleFox'), ruleGoal: $('#ruleGoal'), dismissRules: $('#dismissRules'), rulesBtn: $('#rulesBtn'), moveLog: $('#moveLog'),
  choice: $('#choicePanel'), humanFirst: $('#humanFirst'), foxFirst: $('#foxFirst'), stones: $('#stones'), takes: $$('.take'), coach: $('#coach'),
  glasses: $('#glasses'), xray: $('#xray'), setupBox: $('#setupBox'), setupCount: $('#setupCount'), setupOut: $('#setupOut'), newRound: $('#newRound'), newRoundBtn: $('#newRoundBtn'),
  replayBtn: $('#replayBtn'), replay: $('#replayModal'), closeReplay: $('#closeReplay'), resultEmoji: $('#resultEmoji'), resultTitle: $('#resultTitle'), resultText: $('#resultText'), line: $('#numberLine'), explain: $('#explain'), again: $('#againBtn'), badge: $('#badge'),
  demoCard: $('#demoCard'), demoBadge: $('#demoBadge'), demoProgress: $('#demoProgress'), demoCloseBtn: $('#demoCloseBtn'), demoTitle: $('#demoTitle'), demoWhat: $('#demoWhat'), demoHow: $('#demoHow'), demoPrevBtn: $('#demoPrevBtn'), demoNextBtn: $('#demoNextBtn'), camHint: $('#camHint'),
};

/* ================= State ================= */
const MODES = M.MODES;
let modeIndex = Math.max(0, MODES.findIndex((m) => m.id === (save.games ? (save.mode || 'classic') : 'classic')));
let view = 'play'; // play | pattern | free
let custom = M.clampCustom(save.custom || { stones: 12, max: 3 });
let pattern = { n: 13, max: 3, misere: false };
let stones = 9;
let initial = 9;
let turn = 'human';
let over = false;
let moving = false;
let roundToken = 0;
let foxMood = 'idle';
let history = [];
let games = save.games || 0;
let noGlassesStreak = save.noGlassesStreak || 0;
let glassesUnlocked = games >= 3;
let lastWinner = null; // 'human' | 'fox' | 'p1' | 'p2'
let lastActor = null;
let waitingChoice = false;
let rulesOpen = !save.rulesSeen;
let moveMessage = { key: 'startMove', args: [] };
let preview = 0; // 预览要拿的颗数
let modalOpen = false;
const demo = { active: false, step: 0, autoAdvance: true, timerId: null, saved: null };
const timers = new Set();
function later(fn, ms) { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; }
function clearTimers() { timers.forEach((id) => clearTimeout(id)); timers.clear(); }

function persist() {
  if (demo.active) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* ignore */ }
}

/** 当前规则 */
function rule() {
  if (view === 'free') return { id: 'free', max: custom.max, misere: custom.misere, chooser: false, setup: false, duo: custom.opponent === 'duo' };
  if (view === 'pattern') return { id: 'pattern', max: pattern.max, misere: pattern.misere, chooser: false, setup: false };
  return { ...MODES[modeIndex], duo: false };
}
function mode() { return MODES[modeIndex]; }
function base() { return rule().max + 1; }
function isPit(n) { const r = rule(); return M.isPit(n, r.max, r.misere); }
function bestTake(n) { const r = rule(); return M.bestTake(n, r.max, r.misere) ?? Math.min(r.max, n); }
function xrayOn() { return view === 'pattern' || els.xray.checked || Boolean(els.glasses.checked && glassesUnlocked); }
function setMoveMessage(key, ...args) { moveMessage = { key, args }; }
function moveMessageText() { const v = t(moveMessage.key); return typeof v === 'function' ? v(...moveMessage.args) : v; }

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
function tone(frequency, duration = 0.12, delay = 0, type = 'sine', gainValue = 0.08, endFrequency = null) {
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
function clack(delay = 0, pitch = 1) {
  tone(1350 * pitch, 0.045, delay, 'triangle', 0.05, 700 * pitch);
  tone(420 * pitch, 0.07, delay, 'sine', 0.05, 260 * pitch);
}
const sfx = {
  pick: (i = 0) => clack(i * 0.06, 1 + i * 0.08),
  land: (i = 0) => clack(i * 0.05, 0.8),
  hover: () => tone(1500, 0.03, 0, 'sine', 0.02),
  bad: () => tone(200, 0.16, 0, 'sawtooth', 0.04, 140),
  fox: () => { tone(520, 0.08, 0, 'square', 0.025, 700); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, i * 0.12, 'triangle', 0.08)),
  lose: () => [440, 392, 330].forEach((f, i) => tone(f, 0.2, i * 0.14, 'triangle', 0.06)),
  ring: () => tone(880, 0.12, 0, 'sine', 0.04, 1320),
};

/* ================= Three.js core ================= */
let renderer = null, scene = null, camera = null, controls = null;
let webglReady = false, isSoftwareGL = false, rafId = null, lastFrameTime = 0;
let hemi = null, keyLight = null, rimLight = null, lanternLight = null, lanternLight2 = null;
const groups = { env: new THREE.Group(), table: new THREE.Group(), stones: new THREE.Group(), rings: new THREE.Group(), props: new THREE.Group(), fox: new THREE.Group(), board: new THREE.Group(), fx: new THREE.Group(), ambient: new THREE.Group() };
const anims = [];
let sceneClock = 0;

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
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = isSoftwareGL ? 1 : 4;
  return tex;
}
function std(color, o = {}) { return new THREE.MeshStandardMaterial({ color, roughness: o.roughness ?? 0.6, metalness: o.metalness ?? 0.04, ...o }); }
const FONT = '-apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
function fitText(ctx, text, maxW, size, weight = 700) {
  let fs = size;
  ctx.font = weight + ' ' + fs + 'px ' + FONT;
  while (ctx.measureText(text).width > maxW && fs > 10) { fs -= 1; ctx.font = weight + ' ' + fs + 'px ' + FONT; }
  return fs;
}
function mulberry(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

function initThree() {
  try {
    renderer = new THREE.WebGLRenderer({ canvas: els.scene, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch { els.nogl.hidden = false; return; }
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
  camera = new THREE.PerspectiveCamera(narrow ? 56 : 40, window.innerWidth / window.innerHeight, 0.1, 300);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 3.5;
  controls.maxDistance = 34;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.addEventListener('change', wakeScene);
  controls.addEventListener('start', () => { camAnim.active = false; });

  hemi = new THREE.HemisphereLight(0xfff4dc, 0x3d5a2a, 1.0);
  scene.add(hemi);
  keyLight = new THREE.DirectionalLight(0xfff0cf, 2.2);
  keyLight.position.set(6, 12, 7);
  scene.add(keyLight);
  rimLight = new THREE.DirectionalLight(0xcfe6ff, 0.5);
  rimLight.position.set(-7, 6, -8);
  scene.add(rimLight);
  lanternLight = new THREE.PointLight(0xffb85a, 0, 12, 1.6);
  lanternLight2 = new THREE.PointLight(0xffc878, 0, 10, 1.6);
  scene.add(lanternLight, lanternLight2);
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
  light: { sky: 0xcfe6ee, fogNear: 40, grass: 0x6f9a45, grassAlt: 0x5e8a3a, moss: 0x5f8a3c, bark: 0x6b4729, barkDark: 0x4e321c, pine: 0x2f6b3e, pineAlt: 0x3b7d49, stone: 0x8d8a80, path: 0x9a958a },
  dark: { sky: 0x0b1224, fogNear: 34, grass: 0x1f3326, grassAlt: 0x1a2c21, moss: 0x2c4a30, bark: 0x4a3120, barkDark: 0x332215, pine: 0x1c3f2c, pineAlt: 0x244c34, stone: 0x5d5f66, path: 0x55575e },
};
const P = () => PALETTE[theme === 'dark' ? 'dark' : 'light'];

function applyTheme3D() {
  if (!webglReady) return;
  const dark = theme === 'dark';
  scene.background = new THREE.Color(P().sky);
  scene.fog = new THREE.Fog(P().sky, P().fogNear, 95);
  hemi.color.set(dark ? 0x8fa6d8 : 0xfff4dc);
  hemi.groundColor.set(dark ? 0x1a2a22 : 0x3d5a2a);
  hemi.intensity = dark ? 0.75 : 1.0;
  keyLight.color.set(dark ? 0x9fb6ff : 0xfff0cf);
  keyLight.intensity = dark ? 1.0 : 2.2;
  keyLight.position.set(dark ? -6 : 6, 12, dark ? -4 : 7);
  rimLight.intensity = dark ? 0.5 : 0.5;
  lanternLight.intensity = dark ? 26 : 3;
  lanternLight2.intensity = dark ? 18 : 2;
  buildEnvironment();
  buildTable();
  buildProps();
  buildBoard();
  buildFox();
  buildAmbient();
  stonesKey = '';
  refreshStones(false);
}

/* ---------- textures ---------- */
function grassTexture() {
  const p = P();
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#' + p.grass.toString(16).padStart(6, '0'); ctx.fillRect(0, 0, w, h);
    const rnd = mulberry(11);
    for (let i = 0; i < 5200; i += 1) {
      const x = rnd() * w, y = rnd() * h;
      ctx.strokeStyle = rnd() > 0.5 ? 'rgba(255,255,210,0.10)' : 'rgba(20,50,15,0.16)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rnd() - 0.5) * 4, y - 3 - rnd() * 5); ctx.stroke();
    }
    for (let i = 0; i < 60; i += 1) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(250,230,120,0.55)' : 'rgba(240,240,255,0.5)';
      ctx.beginPath(); ctx.arc(rnd() * w, rnd() * h, 1.5 + rnd() * 1.5, 0, Math.PI * 2); ctx.fill();
    }
  }, 512, 512);
}
function barkTexture() {
  const p = P();
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#' + p.bark.toString(16).padStart(6, '0'); ctx.fillRect(0, 0, w, h);
    const rnd = mulberry(5);
    for (let i = 0; i < 90; i += 1) {
      const x = rnd() * w;
      ctx.strokeStyle = rnd() > 0.4 ? 'rgba(30,16,8,0.45)' : 'rgba(200,160,110,0.18)';
      ctx.lineWidth = 1 + rnd() * 3;
      ctx.beginPath(); ctx.moveTo(x, 0);
      for (let y = 0; y <= h; y += 32) ctx.lineTo(x + Math.sin(y * 0.05 + i) * 6, y);
      ctx.stroke();
    }
  }, 256, 256);
}
function mossTopTexture() {
  const p = P();
  return makeCanvasTexture((ctx, w, h) => {
    const cx = w / 2, cy = h / 2;
    ctx.fillStyle = '#' + p.moss.toString(16).padStart(6, '0'); ctx.fillRect(0, 0, w, h);
    const rnd = mulberry(23);
    for (let i = 0; i < 4200; i += 1) {
      const x = rnd() * w, y = rnd() * h;
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(190,220,120,0.16)' : 'rgba(20,50,20,0.18)';
      ctx.beginPath(); ctx.arc(x, y, 1 + rnd() * 3, 0, Math.PI * 2); ctx.fill();
    }
    // 年轮（局部露出的木头）
    ctx.strokeStyle = 'rgba(120,80,40,0.22)'; ctx.lineWidth = 2;
    for (let r = 30; r < w * 0.5; r += 26) { ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.96, 0, 0, Math.PI * 2); ctx.stroke(); }
    // 石板镶边
    ctx.strokeStyle = 'rgba(150,150,145,0.55)'; ctx.lineWidth = 18;
    ctx.beginPath(); ctx.ellipse(cx, cy, w * 0.47, h * 0.47, 0, 0, Math.PI * 2); ctx.stroke();
  }, 512, 512);
}
function stoneTexture(seed) {
  return makeCanvasTexture((ctx, w, h) => {
    const rnd = mulberry(seed);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    const hue = 200 + rnd() * 20;
    g.addColorStop(0, 'hsl(' + hue + ', 10%, 70%)'); g.addColorStop(1, 'hsl(' + hue + ', 12%, 50%)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i += 1) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(20,30,40,0.10)';
      ctx.beginPath(); ctx.ellipse(rnd() * w, rnd() * h, 1 + rnd() * 5, 1 + rnd() * 3, rnd() * 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(240,245,250,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(rnd() * w, rnd() * h); ctx.quadraticCurveTo(w * 0.5, h * 0.4, w * 0.2 + rnd() * w * 0.6, h * 0.8); ctx.stroke();
  }, 128, 128);
}

/* ---------- environment: forest clearing ---------- */
let lanternHeads = [];
function pineTree(x, z, s, rnd) {
  const g = new THREE.Group();
  const p = P();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.26 * s, 1.4 * s, 7), std(p.bark, { roughness: 0.9 }));
  trunk.position.y = 0.7 * s; g.add(trunk);
  const layers = 4;
  for (let i = 0; i < layers; i += 1) {
    const r = (1.35 - i * 0.25) * s;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, 1.5 * s, 8), std(i % 2 ? p.pineAlt : p.pine, { roughness: 0.85, flatShading: true }));
    cone.position.y = (1.5 + i * 0.85) * s;
    cone.rotation.y = rnd() * 3;
    g.add(cone);
    if (theme === 'dark' && i > 0) {
      const snow = new THREE.Mesh(new THREE.ConeGeometry(r * 0.55, 0.5 * s, 8), std(0xdfe8f5, { roughness: 0.9, flatShading: true }));
      snow.position.y = cone.position.y + 0.55 * s; g.add(snow);
    }
  }
  g.position.set(x, 0, z);
  return g;
}
function mushroom(x, z, s, color) {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * s, 0.1 * s, 0.32 * s, 8), std(0xf3ead6, { roughness: 0.8 }));
  stem.position.y = 0.16 * s; g.add(stem);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.24 * s, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(color, { roughness: 0.55 }));
  cap.position.y = 0.3 * s; cap.scale.y = 0.75; g.add(cap);
  for (let i = 0; i < 4; i += 1) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.035 * s, 6, 5), std(0xfff6e6));
    const a = i * 1.7; dot.position.set(Math.cos(a) * 0.13 * s, 0.4 * s, Math.sin(a) * 0.13 * s); g.add(dot);
  }
  g.position.set(x, 0, z);
  return g;
}
function lantern(x, z, h = 2.4) {
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, h, 8), std(0x4a311e, { roughness: 0.85 }));
  post.position.y = h / 2; g.add(post);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 0.07), std(0x4a311e));
  arm.position.set(0.3, h - 0.05, 0); g.add(arm);
  const dark = theme === 'dark';
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.36, 6), new THREE.MeshStandardMaterial({ color: 0xffd28a, emissive: 0xffa53a, emissiveIntensity: dark ? 2.2 : 0.35, roughness: 0.4 }));
  head.position.set(0.62, h - 0.32, 0); g.add(head);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.18, 6), std(0x3a2616));
  cap.position.set(0.62, h - 0.08, 0); g.add(cap);
  const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.255, 0.38, 6, 1, true), std(0x2a1c10, { roughness: 0.7, side: THREE.DoubleSide, transparent: true, opacity: 0.35 }));
  frame.position.copy(head.position); g.add(frame);
  g.position.set(x, 0, z);
  lanternHeads.push(head);
  return { g, headPos: new THREE.Vector3(x + 0.62, h - 0.32, z) };
}
function buildEnvironment() {
  disposeGroup(groups.env);
  lanternHeads = [];
  const p = P();
  const rnd = mulberry(42);
  const groundTex = grassTexture();
  groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping;
  groundTex.repeat.set(14, 14);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 64), std(0xffffff, { map: groundTex, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; groups.env.add(ground);
  // 溪畔鹅卵石地基：石桌周围一圈扁圆卵石
  for (let i = 0; i < 70; i += 1) {
    const a = (i / 70) * Math.PI * 2;
    const r = 4.3 + rnd() * 1.6;
    const s = 0.18 + rnd() * 0.22;
    const peb = new THREE.Mesh(new THREE.SphereGeometry(s, 10, 7), std(new THREE.Color().setHSL(0.1 + rnd() * 0.08, 0.08, 0.45 + rnd() * 0.2), { roughness: 0.6 }));
    peb.scale.set(1.2, 0.45, 1);
    peb.rotation.y = rnd() * 3;
    peb.position.set(Math.cos(a) * r * 1.15, s * 0.3, Math.sin(a) * r * 0.95);
    groups.env.add(peb);
  }
  // 小溪（右侧后方）
  const stream = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 40, 1, 1), new THREE.MeshStandardMaterial({ color: theme === 'dark' ? 0x2a4a70 : 0x5aa8c8, roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.9 }));
  stream.rotation.x = -Math.PI / 2; stream.rotation.z = 0.35; stream.position.set(12.5, 0.02, -6); groups.env.add(stream);
  for (let i = 0; i < 26; i += 1) {
    const s = 0.2 + rnd() * 0.3;
    const peb = new THREE.Mesh(new THREE.SphereGeometry(s, 8, 6), std(0x8a8d90, { roughness: 0.55 }));
    peb.scale.y = 0.5;
    const side = i % 2 ? 1 : -1;
    peb.position.set(12.5 + side * (1.8 + rnd() * 0.5) - (i - 13) * 0.0 + Math.sin(i) * 0.3, s * 0.25, -24 + i * 1.5);
    groups.env.add(peb);
  }
  // 松树环
  const spots = [[-9, -8, 1.5], [-13, -3, 1.9], [-7, -14, 2.1], [-15, -11, 1.6], [8, -12, 1.8], [3, -16, 2.2], [-2, -12, 1.4], [15, -9, 1.7], [-17, 4, 1.8], [17, 2, 1.9], [-12.5, 9, 1.3], [12, 9, 1.6], [-5, -19, 2.4], [6, -20, 2.0], [19, -15, 2.2], [-20, -16, 2.3]];
  spots.forEach(([x, z, s]) => groups.env.add(pineTree(x, z, s, rnd)));
  // 远处圆润灌木
  for (let i = 0; i < 18; i += 1) {
    const a = rnd() * Math.PI * 2, r = 9 + rnd() * 10;
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6 + rnd() * 0.6, 1), std(theme === 'dark' ? 0x24402c : 0x4f8a3e, { flatShading: true, roughness: 0.9 }));
    bush.position.set(Math.cos(a) * r, 0.4, Math.sin(a) * r - 3);
    bush.scale.y = 0.75;
    groups.env.add(bush);
  }
  // 蘑菇丛
  [[-4.6, 2.8, 1.2, 0xc8453a], [-5.1, 3.3, 0.8, 0xd98a3a], [4.9, 3.4, 1.1, 0xc8453a], [5.4, 2.7, 0.7, 0xe8d8b0], [-3.9, -4.6, 1.0, 0xb5543a], [6.2, -3.8, 1.3, 0xc8453a]].forEach(([x, z, s, c]) => groups.env.add(mushroom(x, z, s, c)));
  // 蕨类与小花
  for (let i = 0; i < 14; i += 1) {
    const a = rnd() * Math.PI * 2, r = 5.6 + rnd() * 2.5;
    const fern = new THREE.Group();
    for (let k = 0; k < 5; k += 1) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.7, 4), std(theme === 'dark' ? 0x2d5a38 : 0x4c8c3a, { flatShading: true }));
      leaf.position.y = 0.3; leaf.rotation.z = (k - 2) * 0.35; leaf.rotation.y = k;
      fern.add(leaf);
    }
    fern.position.set(Math.cos(a) * r * 1.1, 0, Math.sin(a) * r);
    groups.env.add(fern);
  }
  // 灯笼
  const l1 = lantern(-5.6, -1.6, 2.8);
  const l2 = lantern(5.4, -2.2, 2.6);
  groups.env.add(l1.g, l2.g);
  lanternLight.position.copy(l1.headPos);
  lanternLight2.position.copy(l2.headPos);
  // 木牌路标
  const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.8, 7), std(p.bark));
  signPost.position.set(-7.6, 0.9, -2.4); groups.env.add(signPost);
  const signBoard = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.55, 0.08, 2, 0.03), std(0xa9743f, { roughness: 0.8 }));
  signBoard.position.set(-7.4, 1.55, -2.34); signBoard.rotation.y = 0.3; groups.env.add(signBoard);
  const signTex = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#a9743f'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#3a2412'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 60px ' + FONT; ctx.fillText(lang === 'zh' ? '← 石子林' : '← Stone Wood', w / 2, h / 2);
  }, 320, 110);
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.5), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.8 }));
  signFace.position.set(-7.4 + Math.sin(0.3) * 0.045, 1.55, -2.34 + Math.cos(0.3) * 0.045); signFace.rotation.y = 0.3; groups.env.add(signFace);
  // 月夜：月亮与星星
  if (theme === 'dark') {
    const moon = new THREE.Mesh(new THREE.SphereGeometry(2.2, 24, 18), new THREE.MeshBasicMaterial({ color: 0xf4f0d8, fog: false }));
    moon.position.set(-18, 24, -40); groups.env.add(moon);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(3.2, 24, 18), new THREE.MeshBasicMaterial({ color: 0xbcd0ff, transparent: true, opacity: 0.12, fog: false }));
    halo.position.copy(moon.position); groups.env.add(halo);
    const starGeo = new THREE.BufferGeometry();
    const pos = [];
    for (let i = 0; i < 260; i += 1) {
      const a = rnd() * Math.PI * 2, e = 0.15 + rnd() * 1.2;
      pos.push(Math.cos(a) * Math.cos(e) * 80, Math.sin(e) * 80, Math.sin(a) * Math.cos(e) * 80);
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    groups.env.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.45, fog: false, transparent: true, opacity: 0.9 })));
  } else {
    // 日光：几朵蓬松低多边形云
    for (let i = 0; i < 5; i += 1) {
      const cloud = new THREE.Group();
      for (let k = 0; k < 4; k += 1) {
        const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4 + rnd() * 0.8, 1), std(0xffffff, { flatShading: true, roughness: 1 }));
        puff.position.set(k * 1.6 - 2.4, rnd() * 0.4, rnd() * 0.6);
        puff.scale.y = 0.6;
        cloud.add(puff);
      }
      cloud.position.set(-30 + i * 14, 18 + rnd() * 4, -40 - rnd() * 6);
      groups.env.add(cloud);
    }
  }
  // 远处山丘
  for (let i = 0; i < 6; i += 1) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(10 + rnd() * 6, 16, 10), std(theme === 'dark' ? 0x16283a : 0x7fa36a, { roughness: 1, flatShading: true }));
    hill.scale.y = 0.35;
    hill.position.set(-40 + i * 16, -1, -48 - rnd() * 6);
    groups.env.add(hill);
  }
}

/* ---------- 苔藓石桌（古树桩） ---------- */
const TABLE_TOP = 1.42;
function buildTable() {
  disposeGroup(groups.table);
  const p = P();
  const bark = barkTexture();
  bark.wrapS = bark.wrapT = THREE.RepeatWrapping; bark.repeat.set(3, 1);
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(3.05, 3.35, TABLE_TOP - 0.12, 28, 1), std(0xffffff, { map: bark, roughness: 0.9 }));
  stump.scale.z = 0.82;
  stump.position.y = (TABLE_TOP - 0.12) / 2;
  groups.table.add(stump);
  // 树根
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    const root = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 1.3, 7), std(p.barkDark, { roughness: 0.9 }));
    root.rotation.z = Math.PI / 2 - 0.35;
    root.rotation.y = -a;
    root.position.set(Math.cos(a) * 3.5, 0.2, Math.sin(a) * 2.9);
    groups.table.add(root);
  }
  const top = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.1, 0.14, 40), [std(0x7a5331, { roughness: 0.8 }), std(0xffffff, { map: mossTopTexture(), roughness: 0.85 }), std(0x6a472a)]);
  top.scale.z = 0.82;
  top.position.y = TABLE_TOP - 0.07;
  groups.table.add(top);
  // 桌沿苔藓垂坠
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    const drip = new THREE.Mesh(new THREE.SphereGeometry(0.16 + (i % 3) * 0.05, 8, 6), std(p.moss, { roughness: 0.95 }));
    drip.scale.set(1.3, 0.7 + (i % 2) * 0.5, 0.6);
    drip.position.set(Math.cos(a) * 3.12, TABLE_TOP - 0.16, Math.sin(a) * 2.56);
    groups.table.add(drip);
  }
  // 树桩侧面的小蘑菇
  const m = mushroom(0, 0, 0.9, 0xd98a3a); m.position.set(2.6, 0.55, 1.55); m.rotation.z = -0.9; groups.table.add(m);
}

/* ---------- 木碗、布袋、兔子 ---------- */
let bowl = null, pouch = null, bunny = null;
function buildProps() {
  disposeGroup(groups.props);
  bowl = new THREE.Group();
  const bowlMat = std(0xb07a42, { roughness: 0.55 });
  const bowlBody = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), bowlMat);
  bowlBody.scale.y = 0.7;
  bowl.add(bowlBody);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 8, 32), std(0x8a5a2c, { roughness: 0.5 }));
  rim.rotation.x = Math.PI / 2; bowl.add(rim);
  const inside = new THREE.Mesh(new THREE.CircleGeometry(0.58, 24), std(0x6e4526, { roughness: 0.8 }));
  inside.rotation.x = -Math.PI / 2; inside.position.y = -0.2; bowl.add(inside);
  bowl.position.set(2.35, TABLE_TOP + 0.44, 1.45);
  groups.props.add(bowl);

  pouch = new THREE.Group();
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 14), std(0x8c6a45, { roughness: 0.95 }));
  sack.scale.set(1, 1.1, 0.9); sack.position.y = 0.1; pouch.add(sack);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.3, 14, 1, true), std(0x7a5a38, { roughness: 0.95, side: THREE.DoubleSide }));
  neck.position.y = 0.68; pouch.add(neck);
  const rope = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 6, 20), std(0xd8b46a, { roughness: 0.7 }));
  rope.rotation.x = Math.PI / 2; rope.position.y = 0.58; pouch.add(rope);
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.25, 16), std(0x2a1c10));
  mouth.rotation.x = -Math.PI / 2; mouth.position.y = 0.83; pouch.add(mouth);
  pouch.position.set(-2.45, TABLE_TOP + 0.45, -0.75);
  groups.props.add(pouch);

  // 小兔子（「教兔子」模式出现）
  bunny = new THREE.Group();
  const fur = std(0xf4efe6, { roughness: 0.85 });
  const bb = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 14), fur); bb.scale.set(1, 1.15, 0.9); bb.position.y = 0.4; bunny.add(bb);
  const bh = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 14), fur); bh.position.y = 0.95; bunny.add(bh);
  [-1, 1].forEach((s) => {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.42, 4, 8), fur);
    ear.position.set(s * 0.11, 1.38, -0.02); ear.rotation.z = -s * 0.15; bunny.add(ear);
    const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.32, 4, 8), std(0xf2b6b6));
    inner.position.set(s * 0.11, 1.38, 0.04); inner.rotation.z = -s * 0.15; bunny.add(inner);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), std(0x201510));
    eye.position.set(s * 0.1, 0.98, 0.25); bunny.add(eye);
  });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), std(0xe58a9a)); nose.position.set(0, 0.9, 0.28); bunny.add(nose);
  bunny.position.set(2.55, TABLE_TOP, -0.55);
  bunny.rotation.y = -0.6;
  bunny.visible = false;
  groups.props.add(bunny);
}

/* ---------- 必胜石碑 ---------- */
let boardTiny = false;
let boardFace = null;
function boardTexture() {
  const r = rule();
  const b = base();
  const n = stones;
  const ins = M.insight(n, r.max, r.misere);
  return makeCanvasTexture((ctx, w, h) => {
    const dark = theme === 'dark';
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#6b4526'); g.addColorStop(1, '#4e3018');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(30,16,6,0.35)'; ctx.lineWidth = 3;
    for (let y = 30; y < h; y += 46) { ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(w * 0.3, y + 6, w * 0.7, y - 6, w, y); ctx.stroke(); }
    ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 14; ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff3d6';
    fitText(ctx, t('boardTitle'), w - 60, 58, 800); ctx.fillText(t('boardTitle'), w / 2, 62);
    ctx.fillStyle = '#ffe08a';
    { const l2 = 'k = ' + r.max + '  ·  ' + t('boardGroup')(b); fitText(ctx, l2, w - 60, 50, 800); ctx.fillText(l2, w / 2, 128); }
    void ('k = ' + r.max + '  ·  ' + t('boardGroup')(b), w / 2, 128);
    // 坑位列表
    const pits = [];
    for (let i = 1; i <= Math.max(n, 12) && pits.length < 7; i += 1) if (M.isPit(i, r.max, r.misere)) pits.push(i);
    const label = lang === 'zh' ? '坑位' : 'Pits';
    ctx.fillStyle = '#fff3d6'; fitText(ctx, label + ': ' + pits.join('  '), w - 60, 40, 700); ctx.fillText(label + ': ' + pits.join('  '), w / 2, 190);
    // 当前局面
    const on = xrayOn();
    ctx.fillStyle = ins.pit ? '#ff8a7a' : '#b8f0c0';
    let line;
    if (n <= 0) line = lang === 'zh' ? '本局结束' : 'Round over';
    else if (!on) line = lang === 'zh' ? '打开分组光环看秘密' : 'Turn on group rings';
    else if (ins.pit) line = lang === 'zh' ? '剩 ' + n + '：坑位！' : n + ' left: a pit!';
    else line = lang === 'zh' ? '剩 ' + n + ' → 拿 ' + ins.take + '，留 ' + ins.leave : n + ' left → take ' + ins.take + ', leave ' + ins.leave;
    fitText(ctx, line, w - 60, 50, 800); ctx.fillText(line, w / 2, 262);
    void dark;
  }, 512, 320);
}
function buildBoard() {
  disposeGroup(groups.board);
  const post = std(0x5a3a1f, { roughness: 0.85 });
  [-0.85, 0.85].forEach((x) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.5, 8), post); p.position.set(x, 1.25, -0.12); groups.board.add(p); });
  const frame = new THREE.Mesh(new RoundedBoxGeometry(2.25, 1.5, 0.12, 2, 0.04), std(0x6e4726, { roughness: 0.8 }));
  frame.position.set(0, 2.05, 0); groups.board.add(frame);
  boardFace = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.32), new THREE.MeshStandardMaterial({ map: boardTexture(), roughness: 0.75 }));
  if (theme === 'dark') { boardFace.material.emissive = new THREE.Color(0xffffff); boardFace.material.emissiveMap = boardFace.material.map; boardFace.material.emissiveIntensity = 0.55; }
  boardFace.position.set(0, 2.05, 0.065); groups.board.add(boardFace);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.5, 4), std(theme === 'dark' ? 0x2b3a30 : 0x4f7a3c, { roughness: 0.9, flatShading: true }));
  roof.rotation.y = Math.PI / 4; roof.scale.z = 0.5; roof.position.set(0, 3.0, 0); groups.board.add(roof);
  // 小石堆底座
  [[-0.9, 0.2], [0.95, -0.15], [0.1, 0.3]].forEach(([x, z], i) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.22 - i * 0.03, 10, 7), std(0x8d8a80, { roughness: 0.7 })); s.scale.y = 0.6; s.position.set(x, 0.1, z); groups.board.add(s); });
  const tinyBoard = window.innerWidth < 600;
  groups.board.position.set(tinyBoard ? -2.35 : -4.2, 0, 1.3);
  boardTiny = tinyBoard;
  groups.board.rotation.y = 0.32;
  groups.board.scale.setScalar(tinyBoard ? 0.92 : 1.12);
}
function refreshBoard() {
  if (!boardFace) return;
  if (boardFace.material.map) boardFace.material.map.dispose();
  boardFace.material.map = boardTexture();
  if (theme === 'dark') boardFace.material.emissiveMap = boardFace.material.map;
  boardFace.material.needsUpdate = true;
}

/* ---------- 程序化 3D 小狐狸 ---------- */
const fox = { root: null, body: null, head: null, tail: null, eyes: [], lids: [], armR: null, armL: null, hat: null, brows: [], mouth: null, action: null, actionT: 0, blinkT: 2 };
function buildFox() {
  disposeGroup(groups.fox);
  const root = new THREE.Group();
  const orange = std(0xe07a2f, { roughness: 0.75 });
  const orangeDark = std(0xc4621f, { roughness: 0.8 });
  const cream = std(0xf8ecd8, { roughness: 0.8 });
  const dark = std(0x2a1a12, { roughness: 0.5 });

  const body = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 18), orange);
  torso.scale.set(1, 1.12, 0.9); torso.position.y = 0.72; body.add(torso);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14), cream);
  belly.scale.set(0.9, 1.05, 0.5); belly.position.set(0, 0.64, 0.36); body.add(belly);
  [-1, 1].forEach((s) => {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), orangeDark);
    foot.scale.set(1, 0.55, 1.4); foot.position.set(s * 0.3, 0.11, 0.28); body.add(foot);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), dark);
    tip.scale.set(1, 0.5, 1); tip.position.set(s * 0.3, 0.08, 0.52); body.add(tip);
  });
  root.add(body);

  // 手臂
  const armL = new THREE.Group(), armR = new THREE.Group();
  [[armL, -1], [armR, 1]].forEach(([arm, s]) => {
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.42, 4, 10), orange);
    upper.position.y = -0.28; arm.add(upper);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), dark);
    paw.position.y = -0.58; paw.scale.set(1, 0.85, 1.1); arm.add(paw);
    arm.position.set(s * 0.52, 1.0, 0.18);
    arm.rotation.z = s * 0.25;
    body.add(arm);
  });

  // 头
  const head = new THREE.Group();
  head.position.set(0, 1.62, 0.05);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.56, 26, 20), orange);
  skull.scale.set(1.05, 0.95, 0.95); head.add(skull);
  [-1, 1].forEach((s) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), cream);
    cheek.scale.set(1.1, 0.7, 0.7); cheek.position.set(s * 0.36, -0.14, 0.3); head.add(cheek);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.62, 4), orange);
    ear.position.set(s * 0.36, 0.62, -0.04); ear.rotation.z = -s * 0.28; ear.rotation.y = Math.PI / 4; head.add(ear);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.4, 4), std(0x4a2a22, { roughness: 0.8 }));
    inner.position.set(s * 0.36, 0.6, 0.03); inner.rotation.z = -s * 0.28; inner.rotation.y = Math.PI / 4; head.add(inner);
    const earTip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 4), dark);
    earTip.position.set(s * 0.45, 0.86, -0.04); earTip.rotation.z = -s * 0.28; earTip.rotation.y = Math.PI / 4; head.add(earTip);
  });
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.25, 18, 12), cream);
  muzzle.scale.set(1.1, 0.75, 1.1); muzzle.position.set(0, -0.16, 0.42); head.add(muzzle);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), dark);
  nose.scale.set(1.2, 0.85, 0.9); nose.position.set(0, -0.07, 0.66); head.add(nose);
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.018, 6, 16, Math.PI), dark);
  mouth.position.set(0, -0.2, 0.62); mouth.rotation.z = Math.PI; head.add(mouth);
  const eyes = [], lids = [], brows = [];
  [-1, 1].forEach((s) => {
    const white = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), std(0xfffbf2, { roughness: 0.3 }));
    white.scale.set(1, 1.1, 0.6); white.position.set(s * 0.21, 0.08, 0.47); head.add(white);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), std(0x3a2410, { roughness: 0.2 }));
    eye.position.set(s * 0.21, 0.08, 0.53); head.add(eye);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    shine.position.set(s * 0.19, 0.11, 0.59); head.add(shine);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.128, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), orange);
    lid.scale.set(1, 1.1, 0.65); lid.position.copy(white.position); lid.rotation.x = -Math.PI / 2; lid.visible = false; head.add(lid);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.03), orangeDark);
    brow.position.set(s * 0.22, 0.25, 0.5); brow.rotation.z = s * 0.1; head.add(brow);
    eyes.push(eye); lids.push(lid); brows.push(brow);
  });
  // 小帽子（探险帽）
  const hat = new THREE.Group();
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.42, 0.035, 24), std(0x6b7a3a, { roughness: 0.8 }));
  hat.add(brim);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.28, 20), std(0x7c8a44, { roughness: 0.8 }));
  crown.position.y = 0.15; hat.add(crown);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.345, 0.35, 0.07, 20), std(0x8c3b2e, { roughness: 0.7 }));
  band.position.y = 0.06; hat.add(band);
  hat.position.set(0.02, 0.47, -0.06); hat.rotation.z = -0.06; hat.rotation.x = -0.12;
  head.add(hat);
  root.add(head);

  // 围巾
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.11, 10, 26), std(0xb83a3a, { roughness: 0.85 }));
  scarf.rotation.x = Math.PI / 2; scarf.position.set(0, 1.28, 0.04); root.add(scarf);
  const scarfTail = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.5, 0.07, 2, 0.03), std(0xb83a3a, { roughness: 0.85 }));
  scarfTail.position.set(0.2, 1.02, 0.42); scarfTail.rotation.z = 0.15; root.add(scarfTail);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.07, 0.075), cream);
  stripe.position.set(0.23, 0.86, 0.43); stripe.rotation.z = 0.15; root.add(stripe);

  // 蓬松尾巴
  const tail = new THREE.Group();
  tail.position.set(-0.3, 0.4, -0.45);
  const segs = [[0, 0.1, -0.2, 0.3], [-0.2, 0.32, -0.45, 0.36], [-0.25, 0.66, -0.62, 0.38], [-0.1, 0.98, -0.66, 0.32]];
  segs.forEach(([x, y, z, r], i) => {
    const seg = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), i === segs.length - 1 ? cream : orange);
    seg.position.set(x, y, z); seg.scale.set(1, 1.15, 1); tail.add(seg);
  });
  root.add(tail);

  root.position.set(-0.35, 0, -3.75);
  root.rotation.y = 0.08;
  groups.fox.add(root);
  // 树桩凳
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.3, 16), std(0x6b4729, { roughness: 0.9 }));
  seat.position.set(-0.35, 0.02, -3.85); groups.fox.add(seat);
  Object.assign(fox, { root, body, head, tail, eyes, lids, armR, armL, hat, brows, mouth });
  fox.hatBase = hat.position.clone();
}

let foxMoodState = 'idle';
function setFoxMood(m) { foxMoodState = m; foxMood = m; }
function foxAction(name, dur = 1) { fox.action = name; fox.actionT = 0; fox.actionDur = dur; wakeScene(); }

function updateFox(dt) {
  if (!fox.root) return;
  const c = sceneClock;
  const breathe = Math.sin(c * 2.1) * 0.025;
  fox.body.scale.set(1 + breathe * 0.5, 1 + breathe, 1 + breathe * 0.5);
  fox.tail.rotation.y = Math.sin(c * 1.6) * 0.35;
  fox.tail.rotation.z = Math.sin(c * 1.1) * 0.08;
  // 眨眼
  fox.blinkT -= dt;
  const blinking = fox.blinkT < 0.14;
  if (fox.blinkT <= 0) fox.blinkT = 2.4 + Math.random() * 2.5;
  fox.lids.forEach((l) => { l.visible = blinking; });
  // 默认姿态
  let lean = 0, headTilt = Math.sin(c * 0.7) * 0.04, headTurn = 0, armSwing = 0, hop = 0, hatFly = 0;
  const m = foxMoodState;
  if (m === 'think') { lean = 0.22; headTilt = 0.18; headTurn = Math.sin(c * 3) * 0.08; }
  if (m === 'smug') { headTilt = -0.08; }
  if (m === 'sad') { headTilt = 0.3; lean = -0.05; }
  if (fox.action) {
    fox.actionT += dt;
    const k = Math.min(1, fox.actionT / fox.actionDur);
    const s = Math.sin(k * Math.PI);
    if (fox.action === 'swipe') { armSwing = s * 1.6; lean = 0.3 * s; }
    if (fox.action === 'happy') { hop = Math.abs(Math.sin(k * Math.PI * 3)) * 0.45; armSwing = s * 2.4; }
    if (fox.action === 'sad') { hatFly = s; }
    if (k >= 1) fox.action = null;
  }
  fox.body.rotation.x = lean;
  fox.head.rotation.x = headTilt + lean * 0.4;
  fox.head.rotation.y = headTurn;
  fox.head.rotation.z = m === 'think' ? 0.12 : 0;
  fox.armR.rotation.x = -armSwing - (m === 'think' ? 0.9 : 0);
  fox.armR.rotation.z = 0.25 - (m === 'think' ? 0.5 : 0);
  fox.armL.rotation.x = fox.action === 'happy' ? -armSwing : (m === 'sad' ? -0.3 : 0);
  fox.root.position.y = hop;
  fox.hat.position.set(fox.hatBase.x, fox.hatBase.y + hatFly * 0.9, fox.hatBase.z);
  fox.hat.rotation.z = -0.08 + hatFly * 1.2;
  fox.hat.rotation.x = hatFly * 0.8;
  fox.mouth.rotation.z = m === 'sad' ? 0 : Math.PI;
  fox.brows.forEach((b, i) => { const s = i ? 1 : -1; b.rotation.z = m === 'sad' ? -s * 0.4 : m === 'think' ? s * 0.3 : s * 0.1; });
}

/* ---------- 萤火 / 落叶 ---------- */
let fireflies = null;
function buildAmbient() {
  disposeGroup(groups.ambient);
  const dark = theme === 'dark';
  const count = dark ? 70 : 26;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const rnd = mulberry(9);
  for (let i = 0; i < count; i += 1) {
    pos[i * 3] = (rnd() - 0.5) * 22;
    pos[i * 3 + 1] = 0.6 + rnd() * 4.5;
    pos[i * 3 + 2] = (rnd() - 0.5) * 18 - 2;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: dark ? 0xd8ff7a : 0xf2c46a, size: dark ? 0.16 : 0.11, transparent: true, opacity: dark ? 0.9 : 0.7, depthWrite: false });
  fireflies = new THREE.Points(geo, mat);
  fireflies.userData.base = pos.slice();
  groups.ambient.add(fireflies);
}
function updateAmbient() {
  if (!fireflies) return;
  const arr = fireflies.geometry.attributes.position.array;
  const b = fireflies.userData.base;
  for (let i = 0; i < arr.length / 3; i += 1) {
    arr[i * 3] = b[i * 3] + Math.sin(sceneClock * 0.6 + i) * 0.4;
    arr[i * 3 + 1] = b[i * 3 + 1] + Math.sin(sceneClock * 0.9 + i * 1.7) * 0.25;
    arr[i * 3 + 2] = b[i * 3 + 2] + Math.cos(sceneClock * 0.5 + i * 0.8) * 0.4;
  }
  fireflies.geometry.attributes.position.needsUpdate = true;
  fireflies.material.opacity = (theme === 'dark' ? 0.65 : 0.55) + Math.sin(sceneClock * 2.3) * 0.25;
}

/* ---------- 石阵 ---------- */
let stoneMeshes = []; // 当前桌上的石子 { mesh, index }
let stonesKey = '';
const stoneTexCache = [];
function stoneMaterial(i) {
  if (!stoneTexCache[i % 4]) stoneTexCache[i % 4] = stoneTexture(17 + (i % 4) * 31);
  const gems = [0x9fb6c8, 0xc9b08a, 0xa8c0a0, 0xb9a6c8];
  return new THREE.MeshStandardMaterial({ color: gems[i % 4], map: stoneTexCache[i % 4], roughness: 0.28, metalness: 0.08 });
}
/** 计算每颗石子的桌面位置：按 k+1 分组排布，末端（最后拿走的）在左后，起点（先拿走）在右前 */
function layoutStones(n, max, misere) {
  const groupsL = M.groupLayout(n, max, misere);
  const perRow = n > 20 ? 3 : n > 12 ? 3 : 4;
  const rowsOfGroups = [];
  for (let i = 0; i < groupsL.length; i += perRow) rowsOfGroups.push(groupsL.slice(i, i + perRow));
  const spacing = 0.56;
  const gap = 0.34;
  const rowGap = 0.86;
  const pos = new Array(n);
  const rings = [];
  const totalRows = rowsOfGroups.length;
  rowsOfGroups.forEach((row, ri) => {
    const widths = row.map((g) => (g.size - 1) * spacing);
    const total = widths.reduce((a, b) => a + b, 0) + gap * (row.length - 1);
    let x = -total / 2;
    const z = (ri - (totalRows - 1) / 2) * rowGap - 0.1;
    row.forEach((g, gi) => {
      const x0 = x;
      for (let k = 0; k < g.size; k += 1) pos[g.start + k] = { x: x + k * spacing, z, group: groupsL.indexOf(g) };
      rings.push({ x0, x1: x + widths[gi], z, full: g.full, lone: Boolean(g.lone), size: g.size });
      x += widths[gi] + gap;
    });
  });
  return { pos, rings };
}

const RING_COLORS = [0x5fd0c4, 0xf2c14e, 0x9b8cff, 0xff8f6b, 0x7fd36a];
function refreshStones(animate = true) {
  if (!webglReady) return;
  const r = rule();
  const key = [stones, r.max, r.misere, xrayOn(), theme, preview].join('|');
  if (key === stonesKey) { updateStoneHighlights(); return; }
  const layoutChanged = !stonesKey.startsWith(stones + '|' + r.max + '|' + r.misere + '|');
  stonesKey = key;
  const { pos, rings } = layoutStones(stones, r.max, r.misere);
  if (layoutChanged || stoneMeshes.length !== stones) {
    disposeGroup(groups.stones);
    stoneMeshes = [];
    for (let i = 0; i < stones; i += 1) {
      const geo = new THREE.SphereGeometry(0.25, 20, 14);
      const mesh = new THREE.Mesh(geo, stoneMaterial(i));
      const rnd = mulberry(i * 7 + 3);
      mesh.scale.set(1.08 + rnd() * 0.12, 0.66 + rnd() * 0.08, 0.92 + rnd() * 0.1);
      mesh.rotation.y = rnd() * 3;
      const p = pos[i];
      mesh.position.set(p.x, TABLE_TOP + 0.15, p.z);
      mesh.userData.stone = i;
      mesh.userData.baseY = TABLE_TOP + 0.15;
      groups.stones.add(mesh);
      // 软阴影斑
      const blob = new THREE.Mesh(new THREE.CircleGeometry(0.27, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18, depthWrite: false }));
      blob.rotation.x = -Math.PI / 2; blob.position.set(p.x, TABLE_TOP + 0.006, p.z + 0.02); blob.scale.set(1.15, 1, 1);
      groups.stones.add(blob);
      stoneMeshes.push({ mesh, index: i, blob });
      if (animate && !reducedMotion) {
        mesh.position.y += 1.2;
        mesh.scale.multiplyScalar(0.01);
        const target = mesh.scale.clone().multiplyScalar(100);
        tween(0.35 + i * 0.015, (k) => { const e = 1 - (1 - k) ** 3; mesh.position.y = TABLE_TOP + 0.15 + (1 - e) * 1.2; mesh.scale.copy(target).multiplyScalar(Math.max(0.01, e)); });
      }
    }
  } else {
    stoneMeshes.forEach((s) => { const p = pos[s.index]; s.mesh.position.x = p.x; s.mesh.position.z = p.z; s.blob.position.x = p.x; s.blob.position.z = p.z + 0.02; });
  }
  disposeGroup(groups.rings);
  if (xrayOn()) {
    rings.forEach((rg, gi) => {
      const w = rg.x1 - rg.x0 + 0.62;
      const color = rg.lone ? 0xff5a5a : rg.full ? RING_COLORS[gi % RING_COLORS.length] : 0xffd45a;
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.5, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.0 }));
      // 用圆角矩形环：拉伸圆环
      ring.geometry.dispose();
      const shape = roundedRectRing(w, 0.8, 0.38, 0.11);
      const plate = new THREE.Mesh(roundedRectFill(w, 0.8, 0.38), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }));
      plate.rotation.x = -Math.PI / 2; plate.position.set((rg.x0 + rg.x1) / 2, TABLE_TOP + 0.009, rg.z); groups.rings.add(plate);
      const m = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
      m.rotation.x = -Math.PI / 2;
      m.position.set((rg.x0 + rg.x1) / 2, TABLE_TOP + 0.012, rg.z);
      groups.rings.add(m);
      if (!reducedMotion) { m.material.opacity = 0; tween(0.5, (k) => { m.material.opacity = 0.85 * k; }); }
    });
  }
  updateStoneHighlights();
  refreshBoard();
}
function roundedRectFill(w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + rr, y);
  s.lineTo(x + w - rr, y); s.quadraticCurveTo(x + w, y, x + w, y + rr);
  s.lineTo(x + w, y + h - rr); s.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  s.lineTo(x + rr, y + h); s.quadraticCurveTo(x, y + h, x, y + h - rr);
  s.lineTo(x, y + rr); s.quadraticCurveTo(x, y, x + rr, y);
  return new THREE.ShapeGeometry(s, 8);
}
function roundedRectRing(w, h, r, thick) {
  const outer = new THREE.Shape();
  const rr = Math.min(r, w / 2, h / 2);
  const x = -w / 2, y = -h / 2;
  outer.moveTo(x + rr, y);
  outer.lineTo(x + w - rr, y); outer.quadraticCurveTo(x + w, y, x + w, y + rr);
  outer.lineTo(x + w, y + h - rr); outer.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  outer.lineTo(x + rr, y + h); outer.quadraticCurveTo(x, y + h, x, y + h - rr);
  outer.lineTo(x, y + rr); outer.quadraticCurveTo(x, y, x + rr, y);
  const iw = w - thick * 2, ih = h - thick * 2, ir = Math.max(0.02, rr - thick);
  const ix = -iw / 2, iy = -ih / 2;
  const hole = new THREE.Path();
  hole.moveTo(ix + ir, iy);
  hole.lineTo(ix + iw - ir, iy); hole.quadraticCurveTo(ix + iw, iy, ix + iw, iy + ir);
  hole.lineTo(ix + iw, iy + ih - ir); hole.quadraticCurveTo(ix + iw, iy + ih, ix + iw - ir, iy + ih);
  hole.lineTo(ix + ir, iy + ih); hole.quadraticCurveTo(ix, iy + ih, ix, iy + ih - ir);
  hole.lineTo(ix, iy + ir); hole.quadraticCurveTo(ix, iy, ix + ir, iy);
  outer.holes.push(hole);
  return new THREE.ShapeGeometry(outer, 8);
}
let hoverStone = -1;
function updateStoneHighlights() {
  const canAct = canHumanAct();
  stoneMeshes.forEach((s) => {
    const fromEnd = stones - s.index; // 点这颗会拿走几颗
    const picked = preview > 0 && fromEnd <= preview;
    const hovered = hoverStone >= 0 && s.index >= hoverStone && canAct;
    const lift = picked || hovered ? 0.16 : 0;
    s.mesh.position.y = s.mesh.userData.baseY + lift;
    const mat = s.mesh.material;
    if (picked) { mat.emissive.set(0xffa33a); mat.emissiveIntensity = 0.55; }
    else if (hovered) { mat.emissive.set(0xffd27a); mat.emissiveIntensity = 0.35; }
    else { mat.emissive.set(0x000000); mat.emissiveIntensity = 0; }
  });
  wakeScene();
}

/* ---------- animations ---------- */
function tween(duration, fn, done) {
  let tt = 0;
  anims.push({ update(dt) { tt += dt; const k = Math.min(1, tt / duration); fn(k); if (k >= 1) { done?.(); return false; } return true; } });
  wakeScene();
}
/** 把末端 n 颗石子沿抛物线飞向目标（木碗 / 布袋） */
function flyStones(n, target, done) {
  const picked = stoneMeshes.slice(-n);
  stoneMeshes = stoneMeshes.slice(0, -n);
  if (!webglReady || !picked.length) { done?.(); return; }
  let finished = 0;
  picked.forEach((s, i) => {
    groups.stones.remove(s.blob);
    const start = s.mesh.position.clone();
    const end = target.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.3, 0, (Math.random() - 0.5) * 0.25));
    const delay = i * 0.07;
    let tt = -delay;
    sfx.pick(i);
    anims.push({ update(dt) {
      tt += dt;
      if (tt < 0) return true;
      const k = Math.min(1, tt / 0.55);
      const e = k * k * (3 - 2 * k);
      s.mesh.position.lerpVectors(start, end, e);
      s.mesh.position.y += Math.sin(k * Math.PI) * 1.3;
      s.mesh.rotation.x += dt * 6;
      if (k >= 1) {
        sfx.land(i);
        groups.stones.remove(s.mesh);
        s.mesh.geometry.dispose(); s.mesh.material.dispose();
        finished += 1;
        if (finished === picked.length) done?.();
        return false;
      }
      return true;
    } });
  });
  wakeScene();
}
function burst(pos, colors, count = 70) {
  if (reducedMotion || !webglReady) return;
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.02), new THREE.MeshBasicMaterial({ color: colors[i % colors.length], side: THREE.DoubleSide }));
    m.position.copy(pos);
    groups.fx.add(m);
    parts.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 6, 3 + Math.random() * 4, (Math.random() - 0.5) * 4), r: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6) });
  }
  let life = 0;
  anims.push({ update(dt) {
    life += dt;
    parts.forEach((p) => { p.v.y -= 6 * dt; p.m.position.addScaledVector(p.v, dt); p.m.rotation.x += p.r.x * dt; p.m.rotation.y += p.r.y * dt; });
    if (life > 2.4) { parts.forEach((p) => { groups.fx.remove(p.m); p.m.geometry.dispose(); p.m.material.dispose(); }); return false; }
    return true;
  } });
  wakeScene();
}

/* ---------- camera ---------- */
const camAnim = { active: false, pos: new THREE.Vector3(), look: new THREE.Vector3() };
let camPreset = 'hero';
function presetPose(name) {
  const narrow = window.innerWidth < 960;
  const tiny = window.innerWidth < 600;
  const lift = narrow ? (demo.active ? 3.0 : 0.6) : 0;
  // 桌面端右侧有策略台面板，看向点右移让主体落在左侧可视区
  const bx = narrow ? 0 : 1.15;
  if (name === 'table') return { pos: [-0.4 + bx, 4.6 + lift * 0.3, tiny ? 7.2 : narrow ? 6.4 : 5.4], look: [-0.2 + bx, 1.3 - lift * 0.3, -0.2] };
  if (name === 'fox') return { pos: [3.6 + bx * 0.5, 3.4 + lift * 0.3, -0.6], look: [-0.6 + bx * 0.5, 2.0 - lift * 0.3, -3.2] };
  if (name === 'top') return { pos: [-0.3 + bx, narrow ? 14 : 11, 3.2], look: [-0.3 + bx, 1.2, -0.8] };
  return { pos: [0.6 + bx, 6.0 + lift * 0.2, narrow ? 13.5 : 12.4], look: [-0.6 + bx, 1.6 - lift * 0.5, -1.4] };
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
  camera.fov = narrow ? 56 : 40;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  if ((window.innerWidth < 600) !== boardTiny && boardFace) buildBoard();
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
  const dt = Math.min(0.25, Math.max(0.001, (now - lastFrameTime) / 1000));
  lastFrameTime = now;
  sceneClock += dt;
  for (let i = anims.length - 1; i >= 0; i -= 1) {
    if (!anims[i].update(dt)) anims.splice(i, 1);
  }
  if (camAnim.active) {
    const k = Math.min(1, dt * 4.5);
    camera.position.lerp(camAnim.pos, k);
    controls.target.lerp(camAnim.look, k);
    if (camera.position.distanceTo(camAnim.pos) < 0.02 && controls.target.distanceTo(camAnim.look) < 0.02) {
      camera.position.copy(camAnim.pos); controls.target.copy(camAnim.look); camAnim.active = false;
    }
  }
  controls.update();
  updateFox(dt);
  updateAmbient();
  renderer.render(scene, camera);
  // 狐狸呼吸、摆尾与萤火是持续的环境动效；减少动态效果时静止即停渲
  // 常驻环境动效（呼吸、摆尾、萤火）持续渲染；减少动态效果时仅在动画/镜头运动期间续帧
  if (!reducedMotion || anims.length || camAnim.active || fox.action) rafId = requestAnimationFrame(renderLoop);
}

/* ---------- picking ---------- */
function rayFromEvent(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
  const ray = new THREE.Raycaster();
  ray.setFromCamera(ndc, camera);
  return ray;
}
function stoneFromRay(ray) {
  const hit = ray.intersectObjects(stoneMeshes.map((s) => s.mesh), false)[0];
  return hit ? hit.object.userData.stone : -1;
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
    const ray = rayFromEvent(e);
    const i = stoneFromRay(ray);
    if (i >= 0) { onStoneTap(i); return; }
    const b = ray.intersectObjects(groups.board.children, false)[0];
    if (b) { els.xray.checked = !els.xray.checked; sfx.ring(); refreshStones(false); render(); }
  });
  cv.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || demo.active) return;
    const ray = rayFromEvent(e);
    const i = canHumanAct() ? stoneFromRay(ray) : -1;
    if (i !== hoverStone) {
      hoverStone = i;
      preview = i >= 0 ? stones - i : 0;
      if (i >= 0) sfx.hover();
      updateStoneHighlights();
      syncTakePreview();
    }
    cv.style.cursor = i >= 0 ? 'pointer' : '';
  });
  cv.addEventListener('pointerleave', () => { if (hoverStone >= 0) { hoverStone = -1; preview = 0; updateStoneHighlights(); syncTakePreview(); } });
}

/* ================= Game ================= */
function isDuo() { return view === 'free' && custom.opponent === 'duo'; }
function canHumanAct() {
  if (view === 'pattern') return false;
  if (over || moving || waitingChoice) return false;
  if (isDuo()) return turn === 'p1' || turn === 'p2';
  return turn === 'human' || turn === 'rabbit';
}
function humanSideOf(actor) { return actor === 'human' || actor === 'rabbit' || actor === 'p1' || actor === 'p2'; }

function randStart() { return M.startCount(mode().id, games); }

function newRound() {
  clearTimers();
  roundToken += 1;
  moving = false;
  over = false;
  lastWinner = null;
  lastActor = null;
  preview = 0; hoverStone = -1;
  hideReplay();
  const r = rule();
  if (view === 'pattern') {
    stones = pattern.n; initial = stones;
    history = [{ who: 'start', left: stones, take: 0 }];
    turn = 'human'; waitingChoice = false;
    setMoveMessage('startMove');
  } else if (view === 'free') {
    stones = custom.stones; initial = stones;
    history = [{ who: 'start', left: stones, take: 0 }];
    waitingChoice = false;
    if (isDuo()) { turn = custom.first === 'fox' || custom.first === 'p2' ? 'p2' : 'p1'; setMoveMessage(turn === 'p2' ? 'p2Starts' : 'p1Starts'); }
    else { turn = custom.first === 'fox' ? 'fox' : 'human'; setMoveMessage(turn === 'fox' ? 'foxStarts' : 'startMove'); }
  } else {
    const m = mode();
    stones = m.setup ? Number(els.setupCount.value) : randStart();
    initial = stones;
    history = [{ who: 'start', left: stones, take: 0 }];
    waitingChoice = m.chooser;
    turn = m.setup ? 'rabbit' : 'human';
    if (!waitingChoice && M.foxStartsOpening(stones, m)) turn = 'fox';
    setMoveMessage(turn === 'fox' ? 'foxStarts' : m.setup ? 'rabbitStarts' : 'startMove');
  }
  setFoxMood('idle');
  if (bunny) bunny.visible = view === 'play' && mode().setup;
  stonesKey = '';
  refreshStones(true);
  render();
  if (turn === 'fox') { const token = roundToken; later(() => foxMove(token), 650); }
}

function legalTake(n) { return M.legalTake(n, stones, rule().max); }

function bowlTarget(actor) {
  if (actor === 'fox' || actor === 'p2') return pouch.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.4, 0));
  return bowl.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.05, 0));
}

function humanMove(n) {
  if (!canHumanAct() || demo.active) return;
  if (!legalTake(n)) { sfx.bad(); return; }
  const wasGlasses = els.glasses.checked;
  const actor = turn;
  const token = roundToken;
  moving = true;
  preview = n;
  setMoveMessage('taking', n);
  updateStoneHighlights();
  render();
  if (!demo.active) {
    window.cool?.stage?.('fox-stones-play');
    window.cool?.track?.('take-stones', { actor, count: n, mode: rule().id });
  }
  flyStones(n, bowlTarget(actor), () => {
    if (token !== roundToken) return;
    stones -= n;
    history.push({ who: actor, take: n, left: stones });
    if (isDuo()) setMoveMessage('pTook', actor === 'p1' ? 'A' : 'B', n, stones);
    else setMoveMessage(actor === 'rabbit' ? 'rabbitTook' : 'youTook', n, stones);
    moving = false;
    preview = 0;
    stonesKey = '';
    refreshStones(false);
    if (checkEnd(actor, wasGlasses)) return;
    if (isDuo()) { turn = actor === 'p1' ? 'p2' : 'p1'; render(); return; }
    turn = 'fox';
    setFoxMood('think');
    render();
    later(() => foxMove(token), 700);
  });
}

function foxMove(token = roundToken) {
  if (token !== roundToken || over || moving || turn !== 'fox') return;
  const r = rule();
  const n = M.foxTake(stones, r.max, r.misere);
  moving = true;
  preview = n;
  setMoveMessage('foxTaking');
  setFoxMood('think');
  foxAction('swipe', 0.9);
  sfx.fox();
  updateStoneHighlights();
  render();
  later(() => {
    if (token !== roundToken) return;
    flyStones(n, bowlTarget('fox'), () => {
      if (token !== roundToken) return;
      stones -= n;
      history.push({ who: 'fox', take: n, left: stones });
      setMoveMessage('foxTook', n, stones);
      moving = false;
      preview = 0;
      stonesKey = '';
      refreshStones(false);
      if (checkEnd('fox', false)) return;
      turn = rule().setup && view === 'play' ? 'rabbit' : 'human';
      setFoxMood('smug');
      render();
      window.cool?.track?.('fox-take-stones', { count: n, mode: rule().id });
    });
  }, 420);
}

function checkEnd(actor, usedGlasses) {
  if (stones > 0) return false;
  over = true;
  lastActor = actor;
  const r = rule();
  if (isDuo()) {
    const aWins = r.misere ? false : true;
    const winnerIsActor = !r.misere;
    lastWinner = winnerIsActor ? actor : (actor === 'p1' ? 'p2' : 'p1');
    void aWins;
    setFoxMood('idle');
  } else {
    const humanWon = M.humanWinsAtEnd(actor, r.misere, view === 'play' && r.setup);
    lastWinner = humanWon ? 'human' : 'fox';
    setFoxMood(humanWon ? 'sad' : 'happy');
    foxAction(humanWon ? 'sad' : 'happy', 1.4);
    if (view === 'play') {
      games += 1;
      save.games = games;
      glassesUnlocked = games >= 3;
      if (humanWon && !usedGlasses && !els.glasses.checked) noGlassesStreak += 1; else if (!humanWon) noGlassesStreak = 0;
      save.noGlassesStreak = noGlassesStreak;
      persist();
    }
    if (humanWon) {
      window.cool?.track?.('win-stone-round', { mode: r.id, usedGlasses });
      if (view === 'play' && r.id === 'classic') window.cool?.complete?.();
    }
  }
  const humanWon = lastWinner !== 'fox';
  if (humanWon) { sfx.win(); burst(new THREE.Vector3(0, TABLE_TOP + 0.6, 0), [0xffd36a, 0xff8f3a, 0x6fd0c0, 0xffffff, 0x9b8cff]); }
  else sfx.lose();
  render();
  const token = roundToken;
  if (!demo.active) later(() => { if (token === roundToken) showReplay(); }, 1100);
  if (view === 'play' && glassesUnlocked && games === 3) later(() => { els.tip.textContent = t('unlocked'); }, 900);
  if (view === 'play' && noGlassesStreak >= 3) later(showBadge, 1050);
  return true;
}

function showBadge() {
  els.badge.hidden = false;
  later(() => { els.badge.hidden = true; }, 3600);
}

function onStoneTap(i) {
  if (!canHumanAct()) return;
  const n = stones - i;
  if (n > rule().max) {
    sfx.bad();
    els.coach.textContent = t('tooMany')(rule().max);
    return;
  }
  humanMove(n);
}

function setView(v) {
  if (demo.active) return;
  view = v;
  newRound();
  window.cool?.track?.('change-stone-view', { view: v });
}
function setMode(i) {
  modeIndex = i;
  save.mode = mode().id;
  persist();
  view = 'play';
  newRound();
  window.cool?.track?.('change-stone-rule', { mode: mode().id });
}
function chooseFirst(who) {
  waitingChoice = false;
  turn = who;
  setMoveMessage(who === 'fox' ? 'foxStarts' : 'startMove');
  render();
  if (turn === 'fox') { const token = roundToken; later(() => foxMove(token), 550); }
}

/* ================= UI ================= */
function modeTitleText() {
  if (view === 'free') return t('freeMode');
  if (view === 'pattern') return t('viewPattern').replace(/^\S+\s/, '');
  return t(mode().id);
}
function buildModes() {
  els.modes.innerHTML = MODES.map((m, i) => '<button class="modeBtn ' + (i === modeIndex && view === 'play' ? 'on' : '') + '" type="button" role="tab" aria-selected="' + (i === modeIndex) + '" data-mode="' + i + '">' + t(m.id) + '<small>' + t(m.id + 'Sub') + '</small></button>').join('');
  els.modes.querySelectorAll('.modeBtn').forEach((b) => b.addEventListener('click', () => setMode(Number(b.dataset.mode))));

}
function syncTakePreview() {
  els.takes.forEach((btn) => btn.classList.toggle('preview', Number(btn.dataset.take) === preview && preview > 0));
}
function turnText() {
  if (waitingChoice) return t('chooseFirst');
  if (turn === 'fox') return t('turnFox');
  if (turn === 'rabbit') return t('turnRabbit');
  if (turn === 'p1') return t('turnP1');
  if (turn === 'p2') return t('turnP2');
  return t('turnHuman');
}
function resultMessage() {
  const r = rule();
  if (isDuo()) {
    const p = lastWinner === 'p1' ? 'A' : 'B';
    return t('pWin')(p, r.misere, lastActor === 'p1' ? 'A' : 'B');
  }
  if (lastWinner === 'human') {
    if (view === 'play' && r.setup) return t('rabbitWin');
    return t(r.misere ? 'humanWinMisere' : 'humanWin');
  }
  if (view === 'play' && r.setup) return t(r.misere ? 'humanWinMisere' : 'rabbitLose');
  return t(r.misere ? 'foxWinMisere' : 'foxWin');
}

function renderPattern() {
  const ins = M.insight(pattern.n, pattern.max, pattern.misere);
  els.patternOut.textContent = String(pattern.n);
  els.patternCount.value = String(pattern.n);
  els.patternMisere.checked = pattern.misere;
  els.patternMax.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('is-active', Number(b.dataset.pmax) === pattern.max));
  let text;
  if (pattern.misere && pattern.n === 1) text = t('patLone');
  else if (ins.pit) text = t('patPit')(pattern.n, ins.base, pattern.misere);
  else text = t('patSafe')(pattern.n, ins.take, ins.leave, ins.base);
  els.patternInsight.textContent = text;
  let html = '';
  for (let i = 1; i <= 30; i += 1) html += '<span class="pit-cell' + (M.isPit(i, pattern.max, pattern.misere) ? ' pit' : '') + (i === pattern.n ? ' cur' : '') + '">' + i + '</span>';
  els.pitStrip.innerHTML = html;
}
function renderFree() {
  els.freeStones.value = String(custom.stones); els.freeStonesOut.textContent = String(custom.stones);
  els.freeMax.value = String(custom.max); els.freeMaxOut.textContent = String(custom.max);
  els.freeMisere.checked = custom.misere;
  const duo = custom.opponent === 'duo';
  $$('[data-opp]').forEach((b) => b.classList.toggle('is-active', b.dataset.opp === custom.opponent));
  els.freeFirstA.textContent = duo ? t('firstP1') : t('firstMe');
  els.freeFirstB.textContent = duo ? t('firstP2') : t('firstFox');
  const second = custom.first === 'fox' || custom.first === 'p2';
  els.freeFirstA.classList.toggle('is-active', !second);
  els.freeFirstB.classList.toggle('is-active', second);
  els.freeFirstB.dataset.first = duo ? 'p2' : 'fox';
  const fp = M.firstPlayerWins(custom.stones, custom.max, custom.misere);
  els.freeVerdict.textContent = fp ? t('freeWinFirst')(custom.max + 1) : t('freeWinSecond');
}

function render() {
  if (!els.modeTitle) return;
  const r = rule();
  document.querySelectorAll('[data-t]').forEach((nd) => { const v = T()[nd.dataset.t]; if (typeof v === 'string') nd.textContent = v; });
  els.viewStrip.querySelectorAll('.mode-pill').forEach((b) => b.classList.toggle('is-active', b.dataset.view === view));
  els.playBody.hidden = view !== 'play';
  els.patternBody.hidden = view !== 'pattern';
  els.freeBody.hidden = view !== 'free';
  buildModes();
  const title = modeTitleText();
  els.modeTitle.textContent = title;
  els.ruleTitle.textContent = title + (view === 'free' ? ' · 1–' + r.max : '');
  els.tip.textContent = t('modeRule')(r.max, r.misere);
  els.remaining.textContent = t('remain')(stones);
  els.stones.setAttribute('aria-label', t('stonesLabel')(stones));
  els.turn.textContent = view === 'pattern' ? '—' : turnText();
  els.streak.textContent = t('streak')(noGlassesStreak);
  els.quickRules.hidden = !rulesOpen;
  const duo = isDuo();
  els.ruleTake.textContent = duo ? t('ruleP1') : view === 'play' && r.setup ? t('ruleBunny') : t('ruleTake');
  els.ruleFox.textContent = duo ? t('ruleP2') : t('ruleFox');
  els.ruleGoal.textContent = t(r.misere ? 'ruleLose' : 'ruleWin');
  els.moveLog.textContent = view === 'pattern' ? els.patternInsight.textContent || moveMessageText() : moveMessageText();
  els.choice.hidden = !waitingChoice;
  els.setupBox.hidden = !(view === 'play' && r.setup);
  els.setupOut.textContent = els.setupCount.value;
  els.glasses.disabled = !glassesUnlocked;
  els.replayBtn.disabled = history.length <= 1;
  const canTake = canHumanAct() && !demo.active;
  els.takes.forEach((btn) => {
    const n = Number(btn.dataset.take);
    btn.textContent = t('takeButton')(n);
    btn.setAttribute('aria-label', t('takeButton')(n));
    btn.hidden = n > r.max;
    btn.disabled = !canTake || n > stones;
    const showBest = Boolean(canTake && ((els.glasses.checked && glassesUnlocked) || view === 'free' && false) && n === bestTake(stones) && !isPit(stones));
    btn.classList.toggle('best', showBest || Boolean(view === 'pattern' && false));
  });
  syncTakePreview();
  const b = bestTake(stones);
  const pit = Math.max(0, stones - b);
  if (view === 'pattern') {
    renderPattern();
    els.coach.textContent = els.patternInsight.textContent;
    els.moveLog.textContent = els.patternInsight.textContent;
  } else if (over) els.coach.textContent = resultMessage();
  else if (moving) els.coach.textContent = moveMessageText();
  else if (waitingChoice) els.coach.textContent = t('chooseFirst');
  else if (turn === 'fox') els.coach.textContent = t('waitFox');
  else if (view === 'play' && r.setup) els.coach.textContent = t('rabbitAsk');
  else if (duo) els.coach.textContent = t('duoTip')(turn === 'p1' ? 'A' : 'B', r.max);
  else if (games === 0 && history.length === 1 && view === 'play') els.coach.textContent = t('firstTakeTip')(r.max, r.misere);
  else if (els.glasses.checked && glassesUnlocked && canTake) els.coach.textContent = isPit(stones) ? t('noBest') : t('bestTip')(b, pit);
  else els.coach.textContent = t('takeTip')(r.max);
  if (view === 'free') renderFree();
  els.soundBtn.textContent = soundOn ? '🔊' : '🔇';
  els.soundBtn.setAttribute('aria-pressed', String(!soundOn));
  els.themeBtn.textContent = theme === 'light' ? '🌙' : '☀️';
  els.langBtn.textContent = lang === 'zh' ? 'EN' : '中';
  wakeScene();
}

function applyLang() {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = t('doc');
  els.langBtn.textContent = lang === 'zh' ? 'EN' : '中';
  if (webglReady) { buildEnvironment(); buildBoard(); }
  stonesKey = '';
  refreshStones(false);
  render();
  if (demo.active) renderDemoCard();
  if (modalOpen) fillReplay();
}
function applyTheme() {
  document.documentElement.dataset.theme = theme;
  applyTheme3D();
  render();
}

/* ---------- replay ---------- */
function showReplay() {
  fillReplay();
  els.replay.hidden = false;
  modalOpen = true;
}
function hideReplay() { els.replay.hidden = true; modalOpen = false; }
function fillReplay() {
  els.resultEmoji.textContent = lastWinner === 'fox' ? '🦊' : '🏆';
  els.resultTitle.textContent = t('replayTitle');
  els.resultText.textContent = over ? resultMessage() : t('replayIntro');
  buildNumberLine();
}
function buildNumberLine() {
  const played = new Map();
  history.forEach((h, i) => played.set(h.left, i));
  els.line.innerHTML = '';
  for (let n = 0; n <= initial; n += 1) {
    const node = document.createElement('button');
    node.type = 'button';
    const pit = isPit(n) && n !== 0;
    node.className = 'num ' + (pit ? 'pit' : '') + ' ' + (games >= 3 && pit ? 'glow' : '') + ' ' + (played.has(n) ? 'step' : '');
    node.textContent = String(n);
    if (played.has(n)) node.dataset.step = String(played.get(n));
    node.addEventListener('click', () => explainNumber(n));
    els.line.appendChild(node);
  }
  els.explain.textContent = t('replayIntro');
}
function explainNumber(n) {
  if (n === 0) { els.explain.textContent = t('replayIntro'); return; }
  if (isPit(n)) els.explain.textContent = t('pitExplain')(n, base());
  else {
    const take = bestTake(n);
    els.explain.textContent = t('safeExplain')(n, take, n - take);
  }
}

/* ================= Guided demo ================= */
function clearDemoTimers() { if (demo.timerId) { clearTimeout(demo.timerId); demo.timerId = null; } }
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
const demoCam = ['hero', 'table', 'fox', 'top', 'table'];
function demoSetup(i) {
  view = 'play';
  modeIndex = 0;
  clearTimers();
  roundToken += 1;
  moving = false; over = false; waitingChoice = false; lastWinner = null;
  hideReplay();
  stones = 9; initial = 9;
  history = [{ who: 'start', left: 9, take: 0 }];
  turn = 'human';
  preview = 0; hoverStone = -1;
  setFoxMood('idle');
  els.xray.checked = false;
  rulesOpen = false;
  setMoveMessage('startMove');
  if (i === 1) { preview = 1; setMoveMessage('taking', 1); }
  if (i === 2) {
    stones = 5;
    history = [{ who: 'start', left: 9, take: 0 }, { who: 'human', take: 1, left: 8 }, { who: 'fox', take: 3, left: 5 }];
    setMoveMessage('foxTook', 3, 5);
    setFoxMood('smug');
  }
  if (i === 3) {
    stones = 5;
    history = [{ who: 'start', left: 9, take: 0 }, { who: 'human', take: 1, left: 8 }, { who: 'fox', take: 3, left: 5 }];
    els.xray.checked = true;
    setMoveMessage('foxTook', 3, 5);
    preview = 1;
  }
  if (i === 4) {
    stones = 4;
    history = [{ who: 'start', left: 9, take: 0 }, { who: 'human', take: 1, left: 8 }, { who: 'fox', take: 3, left: 5 }, { who: 'human', take: 1, left: 4 }];
    els.xray.checked = true;
    turn = 'fox';
    setFoxMood('think');
  }
  if (bunny) bunny.visible = false;
  stonesKey = '';
  refreshStones(false);
  render();
}
function applyDemoStep(i) {
  clearDemoTimers();
  demo.step = i;
  demoSetup(i);
  setCameraPreset(demoCam[i]);
  if (i === 2) foxAction('swipe', 1.2);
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
function snapshot() {
  return {
    view, modeIndex, custom: { ...custom }, pattern: { ...pattern }, stones, initial, turn, over, moving, history: structuredClone(history),
    lastWinner, lastActor, waitingChoice, rulesOpen, moveMessage: structuredClone(moveMessage), foxMoodState, glassesChecked: els.glasses.checked, xrayChecked: els.xray.checked,
    modalOpen, games, noGlassesStreak, glassesUnlocked,
    camPos: webglReady ? camera.position.toArray() : null, camLook: webglReady ? controls.target.toArray() : null, camPreset,
  };
}
function startDemo() {
  if (demo.active) { stopDemo(); return; }
  demo.saved = snapshot();
  demo.active = true;
  demo.autoAdvance = true;
  clearTimers();
  roundToken += 1;
  hideReplay();
  els.sidePanel.classList.remove('is-open');
  els.panelToggleBtn.setAttribute('aria-expanded', 'false');
  els.demoCard.hidden = false;
  els.camHint.hidden = true;
  els.demoBtn.classList.add('is-active');
  applyDemoStep(0);
}
function stopDemo() {
  clearDemoTimers();
  clearTimers();
  roundToken += 1;
  demo.active = false;
  demo.step = 0;
  els.demoCard.hidden = true;
  els.camHint.hidden = false;
  els.demoBtn.classList.remove('is-active');
  if (demo.saved) {
    const s = demo.saved;
    view = s.view; modeIndex = s.modeIndex; custom = s.custom; pattern = s.pattern; stones = s.stones; initial = s.initial; turn = s.turn;
    over = s.over; history = s.history; lastWinner = s.lastWinner; lastActor = s.lastActor; waitingChoice = s.waitingChoice; rulesOpen = s.rulesOpen;
    moveMessage = s.moveMessage; games = s.games; noGlassesStreak = s.noGlassesStreak; glassesUnlocked = s.glassesUnlocked;
    els.glasses.checked = s.glassesChecked; els.xray.checked = s.xrayChecked;
    moving = false; preview = 0; hoverStone = -1;
    setFoxMood(s.foxMoodState);
    if (bunny) bunny.visible = view === 'play' && mode().setup;
    if (s.modalOpen) showReplay();
    if (webglReady && s.camPos) {
      camera.position.set(...s.camPos);
      controls.target.set(...s.camLook);
      controls.update();
      camPreset = s.camPreset;
      els.camPresets.querySelectorAll('.cam-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.cam === camPreset));
    }
    demo.saved = null;
    // 若退出时狐狸/动画仍在进行中，恢复回合推进
    if (!over && turn === 'fox' && !waitingChoice) { const token = roundToken; later(() => foxMove(token), 600); }
  }
  stonesKey = '';
  refreshStones(false);
  render();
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
    render();
  });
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
  els.viewStrip.addEventListener('click', (e) => { const b = e.target.closest('[data-view]'); if (b) setView(b.dataset.view); });
  els.camPresets.addEventListener('click', (e) => { const b = e.target.closest('.cam-btn'); if (b) setCameraPreset(b.dataset.cam); });
  els.takes.forEach((button) => {
    const count = Number(button.dataset.take);
    button.addEventListener('click', () => humanMove(count));
    button.addEventListener('pointerenter', () => { if (canHumanAct() && !demo.active) { preview = count; updateStoneHighlights(); syncTakePreview(); } });
    button.addEventListener('pointerleave', () => { if (!moving) { preview = 0; updateStoneHighlights(); syncTakePreview(); } });
    button.addEventListener('focus', () => { if (canHumanAct()) { preview = count; updateStoneHighlights(); syncTakePreview(); } });
    button.addEventListener('blur', () => { if (!moving) { preview = 0; updateStoneHighlights(); syncTakePreview(); } });
  });
  els.humanFirst.addEventListener('click', () => chooseFirst('human'));
  els.foxFirst.addEventListener('click', () => chooseFirst('fox'));
  els.newRound.addEventListener('click', () => { if (!demo.active) newRound(); });
  els.newRoundBtn.addEventListener('click', () => { if (!demo.active) newRound(); });
  els.replayBtn.addEventListener('click', showReplay);
  els.closeReplay.addEventListener('click', hideReplay);
  els.again.addEventListener('click', () => { hideReplay(); newRound(); });
  els.dismissRules.addEventListener('click', () => {
    rulesOpen = false;
    if (!demo.active) { save.rulesSeen = true; persist(); }
    render();
    window.cool?.track?.('dismiss-how-to-play');
  });
  els.rulesBtn.addEventListener('click', () => { rulesOpen = true; render(); });
  els.glasses.addEventListener('change', () => { stonesKey = ''; refreshStones(false); render(); });
  els.xray.addEventListener('change', () => { sfx.ring(); stonesKey = ''; refreshStones(false); render(); });
  els.setupCount.addEventListener('input', () => {
    els.setupOut.textContent = els.setupCount.value;
    if (view === 'play' && mode().setup && over && !demo.active) newRound();
  });
  // pattern lab
  els.patternCount.addEventListener('input', () => { pattern.n = Number(els.patternCount.value); stones = pattern.n; initial = stones; history = [{ who: 'start', left: stones, take: 0 }]; stonesKey = ''; refreshStones(false); render(); });
  els.patternMax.addEventListener('click', (e) => { const b = e.target.closest('[data-pmax]'); if (!b) return; pattern.max = Number(b.dataset.pmax); stonesKey = ''; refreshStones(false); render(); });
  els.patternMisere.addEventListener('change', () => { pattern.misere = els.patternMisere.checked; stonesKey = ''; refreshStones(false); render(); });
  // free rules
  const updateCustom = () => {
    custom = M.clampCustom({ ...custom, stones: Number(els.freeStones.value), max: Number(els.freeMax.value), misere: els.freeMisere.checked });
    save.custom = custom; persist();
    renderFree();
  };
  els.freeStones.addEventListener('input', updateCustom);
  els.freeMax.addEventListener('input', updateCustom);
  els.freeMisere.addEventListener('change', updateCustom);
  els.freeBody.addEventListener('click', (e) => {
    const o = e.target.closest('[data-opp]');
    if (o) { custom.opponent = o.dataset.opp; if (custom.opponent === 'duo' && custom.first === 'fox') custom.first = 'p2'; if (custom.opponent === 'fox' && custom.first === 'p2') custom.first = 'fox'; save.custom = custom; persist(); renderFree(); return; }
    const f = e.target.closest('[data-first]');
    if (f) { custom.first = f.dataset.first; save.custom = custom; persist(); renderFree(); }
  });
  els.freeStart.addEventListener('click', () => { if (demo.active) return; view = 'free'; newRound(); window.cool?.track?.('start-free-stones', { ...custom }); });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (demo.active) stopDemo(); else if (modalOpen) hideReplay(); }
    if (!demo.active && /^[1-5]$/.test(e.key) && canHumanAct()) { const n = Number(e.key); if (n <= rule().max) humanMove(n); }
  });
}

/* ================= Boot ================= */
document.documentElement.dataset.theme = theme;
initThree();
bindEvents();
newRound();
applyLang();
setCameraPreset('hero', true);
wakeScene();
window.__foxStones = {
  getState: () => structuredClone({ view, modeIndex, modeId: rule().id, rule: rule(), custom, pattern, stones, initial, turn, over, moving, history, games, noGlassesStreak, glassesUnlocked, lastWinner, waitingChoice, demo: demo.active, demoStep: demo.step, xray: xrayOn() }),
  bestTake: (n) => { const r = rule(); return M.bestTake(n, r.max, r.misere); },
  webgl: () => webglReady,
  software: () => isSoftwareGL,
  stoneScreen: (i) => {
    const s = stoneMeshes.find((x) => x.index === i); if (!s) return null;
    const v = s.mesh.getWorldPosition(new THREE.Vector3()).project(camera); const rr = renderer.domElement.getBoundingClientRect();
    return { x: rr.left + ((v.x + 1) / 2) * rr.width, y: rr.top + ((1 - v.y) / 2) * rr.height };
  },
  stoneCount3D: () => stoneMeshes.length,
};
