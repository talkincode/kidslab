import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import {
  RULES,
  STAGES,
  getStageById,
  computeExpectedCount,
  evaluateOrder,
  buildLinearLayout,
  buildRingLayout,
  buildSawLayout,
  buildStairLayout,
  evaluateLitMask,
  clampOrder,
} from './model.mjs';

/* ======================== I18N ======================== */
const I18N = {
  zh: {
    doc: '🏮 灯笼街 · KidsLab',
    back: '返回平台',
    title: '灯笼街',
    demoStart: '完整演示',
    demoStop: '退出演示',
    controls: '控制台',
    nogl: '当前环境不支持 WebGL 3D 渲染，仍可通过右侧布景控制台报数、校验规律并切换五大间隔场景。',
    hudScene: '当前场景',
    hudGaps: '间隔数 · 规律',
    hudLit: '已点亮 / 目标',
    console: '布景台账',
    tabStreet: '长街',
    tabBridge: '石桥',
    tabLake: '月湖',
    tabSaw: '锯木',
    tabStairs: '爬楼',
    tabSandbox: '自由坊',
    metricLen: '总长 / 目标',
    metricGap: '间距',
    metricIntervals: '间隔数',
    metricRule: '端点规则',
    sandboxGaps: '间隔段数',
    ruleBoth: '两端都挂',
    ruleOne: '只挂一端',
    ruleNone: '两端不挂',
    ruleRing: '环形闭合',
    place: '🏮 挂上现场',
    hint: '💡 提示',
    reset: '↺ 重置',
    next: '下一处布景 →',
    resetCam: '🎥 复位最佳视角',
    demoWhat: '这是什么',
    demoHow: '怎么玩',
    demoPrev: '上一步',
    demoNext: '下一步',
    demoDone: '完成演示',
    statusInit: '先报数领货，再点“挂上现场”，也可直接点击 3D 红灯笼逐盏点亮 🏮',
    statusClickLantern: (lit, exp) => `已亲手点亮 ${lit} / ${exp} 盏！点亮或熄灭任意 3D 灯笼来数一数间隔与端点。`,
    statusAllLit: (exp) => `太棒了！全部 ${exp} 处都已点亮，灯火通明！✨`,
    sandboxTitle: (n, ruleName) => `${n * 10} 米自由古巷 · ${ruleName}`,
    sandboxKicker: '自由工坊 · 任意探索',
    sandboxDesc: '滑动间隔数或切换 4 种端点规则，也可以直接点击 3D 灯笼观察点数如何随规则变化。',
    sandboxStepper: '预测数量',
    sandboxUnit: '盏灯笼',
    gapUnit: (n) => `${n} 段 (${n * 10} m)`,
    hudGapFmt: (n, off) => `${n} 段 · ${off === 1 ? '+1' : off === -1 ? '−1' : '相等'}`,
    ruleNames: { both: '两端都挂', one: '只挂一端', none: '两端不挂', ring: '环形闭合' },
    stageNames: {
      street: '长街 · 两端都挂',
      bridge: '石桥 · 两端不挂',
      lake: '月湖 · 环形闭合',
      saw: '木工坊 · 锯木头',
      stairs: '灯笼塔 · 爬楼梯',
      sandbox: '自由工坊',
    },
    stages: {
      street: {
        kicker: '元宵夜 · 两端都挂',
        title: '100 米长街，每 10 米一盏',
        desc: '先报数领货，再点“挂上现场”。多了剩货，少了发黑！',
        len: '100 m',
        gap: '10 m',
        rule: '两端都挂',
        stepper: '领货数量',
        unit: '盏灯笼',
        formula: '间隔数 = 100 ÷ 10 = 10；两端都挂 → 灯数 = 10 + 1 = 11',
        hint: '先算间隔：100 ÷ 10 = 10 段。起点 0m 和终点 100m 都要挂，还要再加 1 盏！',
        short: (n, exp) => `少了！只挂了 ${n} 盏，长街还有黑缺口。两端都挂需要 ${exp} 盏。`,
        extra: (n, exp) => `多了！货架还剩 ${n - exp} 盏摆不下。两端都挂只要 ${exp} 盏。`,
        exact: '全街点亮！100 ÷ 10 = 10 个间隔，两端都挂 → 10 + 1 = 11 盏红灯笼！',
      },
      bridge: {
        kicker: '石拱桥 · 两端不挂',
        title: '50 米石桥，每 10 米一根柱',
        desc: '桥两头紧连河岸不立柱。先报数，再把雕花灯柱立上桥面。',
        len: '50 m',
        gap: '10 m',
        rule: '两端不挂',
        stepper: '立柱数量',
        unit: '根灯柱',
        formula: '间隔数 = 50 ÷ 10 = 5；两端不挂 → 柱数 = 5 − 1 = 4',
        hint: '先算间隔：50 ÷ 10 = 5 段。桥两头不立柱，所以要比间隔数少 1！',
        short: (n, exp) => `柱子不够：只立了 ${n} 根，桥面内部点位还空着。两端不挂需要 ${exp} 根。`,
        extra: (n, exp) => `柱子多了：多了 ${n - exp} 根装不下。两端不挂只要 ${exp} 根。`,
        exact: '石桥亮灯！50 ÷ 10 = 5 个间隔，两端不立柱 → 5 − 1 = 4 根灯柱！',
      },
      lake: {
        kicker: '月湖边 · 环形布置',
        title: '周长 60 米月湖，每 10 米一盏',
        desc: '绕湖一圈首尾相接没有额外端点。先报数，再挂满一圈花灯。',
        len: '60 m',
        gap: '10 m',
        rule: '环形闭合',
        stepper: '灯笼数量',
        unit: '盏花灯',
        formula: '环形首尾重合：灯数 = 间隔数 = 60 ÷ 10 = 6',
        hint: '环形路径起点和终点是同一盏灯，不能重复数！灯数刚好等于间隔数。',
        short: (n, exp) => `湖边还缺灯：只挂了 ${n} 盏，环形一圈需要 ${exp} 盏。`,
        extra: (n, exp) => `灯多了：环形首尾重合，只要 ${exp} 盏，多出 ${n - exp} 盏。`,
        exact: '月湖灯圈全亮！首尾相接无额外端点，灯数 = 间隔数 = 6 盏！',
      },
      saw: {
        kicker: '木工坊 · 锯木头',
        title: '把一根圆木锯成 5 段',
        desc: '每次只锯一刀，锯口在段与段之间。先报刀数，再落锯分段。',
        len: '5 段圆木',
        gap: '等长段',
        rule: '段数 − 1',
        stepper: '下刀次数',
        unit: '刀',
        formula: '锯口在段与段之间：刀数 = 段数 − 1 = 5 − 1 = 4',
        hint: '把 5 段圆木排成一排，段与段之间的切缝只有几条？最后一段右边不用再锯！',
        short: (n, exp) => `刀数不够：只锯了 ${n} 刀，还切不出 5 段。正确需要 ${exp} 刀。`,
        extra: (n, exp) => `刀数多了：锯 ${n} 刀会多出碎段！锯成 5 段只要 ${exp} 刀。`,
        exact: '落锯精准！5 段圆木之间只有 4 道锯口，刀数 = 段数 − 1 = 4 刀！',
      },
      stairs: {
        kicker: '灯笼塔 · 爬楼梯',
        title: '从 3 楼爬到 8 楼',
        desc: '数的是楼层之间的台阶间隔，不是楼牌号。先报层数再点亮灯笼塔。',
        len: '3 → 8 楼',
        gap: '1 层',
        rule: '终点 − 起点',
        stepper: '要爬层数',
        unit: '层间隔',
        formula: '爬楼梯数层间隔：层数 = 终点楼 − 起点楼 = 8 − 3 = 5',
        hint: '站在 3 楼还没迈步！从 3→4 是第 1 层，4→5 是第 2 层……一直数到 8 楼。',
        short: (n, exp) => `层数少了：你报了 ${n} 层，从 3 楼到 8 楼实际要爬 ${exp} 层。`,
        extra: (n, exp) => `层数多了：你报了 ${n} 层，但 8 − 3 = ${exp} 层间隔。`,
        exact: '灯笼塔点亮！从 3 楼爬到 8 楼，层间隔 = 8 − 3 = 5 层！',
      },
    },
    demoSteps: [
      {
        title: '① 元宵古巷 · 两端都挂（+1）',
        what: '这是一条 100 米的 3D 暮色灯笼街，每 10 米一段共 10 个金色间隔。因为 0m 起点和 100m 终点两端都挂灯，所以需要 10 + 1 = 11 盏丝绸红金灯笼！',
        how: '观察路面金色间隔段与灯笼上的编号；你也可以随时拖动旋转视角，或点击任意 3D 灯笼开关灯光。',
      },
      {
        title: '② 古石拱桥 · 两端不挂（−1）',
        what: '来到 50 米长的古石拱桥：每 10 米一段共 5 个间隔。但桥两头紧连河岸不立柱，只在内部 4 个分点立雕花灯柱，因此柱数 = 5 − 1 = 4。',
        how: '对比桥头灰色“不立柱”岸墩与桥面发光灯柱，体会“两端都不算”为什么比间隔少 1。',
      },
      {
        title: '③ 月湖花灯 · 环形闭合（相等）',
        what: '绕周长 60 米的月湖挂灯，每 10 米一段共 6 个间隔。由于环形首尾重合在同一点，没有额外端点，灯笼数刚好等于间隔数（6 盏）。',
        how: '旋转观察 0m 处“首尾重合”的双环金标，看看它怎样把直线首尾接成一个圆！',
      },
      {
        title: '④ 木工锯木 & 灯笼塔爬楼',
        what: '把圆木锯成 5 段只需 4 刀（段数 − 1），就像两端不挂；从 3 楼爬到 8 楼要爬 5 层间隔（8 − 3 = 5）。五种场景背后全是同一道间隔题！',
        how: '演示后可点右侧“锯木”“爬楼”标签，先报数再点“挂上现场”，亲眼看圆木切开与八层宝塔逐层点亮。',
      },
      {
        title: '⑤ 自由工坊 · 亲手验证规律',
        what: '自由工坊支持 2–10 段任意长度，并可一键切换“两端都挂 / 只挂一端 / 两端不挂 / 环形闭合”四种规则，实时对照公式。',
        how: '点击“完成演示”后，试着拖动滑块、点击任意 3D 红灯笼逐盏点亮，用自己的眼睛记住间隔规律！',
      },
    ],
  },
  en: {
    doc: '🏮 Lantern Lane · KidsLab',
    back: 'Back to platform',
    title: 'Lantern Lane',
    demoStart: 'Guided Demo',
    demoStop: 'Exit Demo',
    controls: 'Controls',
    nogl: 'WebGL 3D is unavailable here, but you can still use the right console to order stock and master all 5 interval scenes.',
    hudScene: 'SCENE',
    hudGaps: 'GAPS · RULE',
    hudLit: 'LIT / TARGET',
    console: 'PROP DESK',
    tabStreet: 'Street',
    tabBridge: 'Bridge',
    tabLake: 'Lake',
    tabSaw: 'Saw',
    tabStairs: 'Stairs',
    tabSandbox: 'Sandbox',
    metricLen: 'LENGTH / GOAL',
    metricGap: 'SPACING',
    metricIntervals: 'GAPS',
    metricRule: 'ENDPOINT RULE',
    sandboxGaps: 'Intervals',
    ruleBoth: 'Both Ends',
    ruleOne: 'One End',
    ruleNone: 'No Ends',
    ruleRing: 'Closed Ring',
    place: '🏮 Place on Scene',
    hint: '💡 Hint',
    reset: '↺ Reset',
    next: 'Next Scene →',
    resetCam: '🎥 Reset Camera',
    demoWhat: 'What is this',
    demoHow: 'How to play',
    demoPrev: 'Previous',
    demoNext: 'Next',
    demoDone: 'Finish Demo',
    statusInit: 'Order stock first then tap “Place on Scene”, or click any 3D lantern directly 🏮',
    statusClickLantern: (lit, exp) => `Lit ${lit} / ${exp}! Click any 3D lantern to toggle and count gaps vs endpoints.`,
    statusAllLit: (exp) => `Bravo! All ${exp} lights are glowing across the scene! ✨`,
    sandboxTitle: (n, ruleName) => `${n * 10} m Free Alley · ${ruleName}`,
    sandboxKicker: 'SANDBOX · FREE EXPLORE',
    sandboxDesc: 'Slide the gap count or switch among 4 endpoint rules, and click 3D lanterns to compare formulas live.',
    sandboxStepper: 'Predict count',
    sandboxUnit: 'lanterns',
    gapUnit: (n) => `${n} gaps (${n * 10} m)`,
    hudGapFmt: (n, off) => `${n} gaps · ${off === 1 ? '+1' : off === -1 ? '−1' : 'equal'}`,
    ruleNames: { both: 'Both Ends', one: 'One End', none: 'No Ends', ring: 'Closed Ring' },
    stageNames: {
      street: 'Street · Both Ends',
      bridge: 'Bridge · No Ends',
      lake: 'Lake · Ring',
      saw: 'Woodshop · Saw Cuts',
      stairs: 'Tower · Stairs',
      sandbox: 'Free Sandbox',
    },
    stages: {
      street: {
        kicker: 'FESTIVAL NIGHT · BOTH ENDS',
        title: '100 m street, one lantern every 10 m',
        desc: 'Order stock first, then place on scene. Too few leaves dark gaps; too many leaves leftovers.',
        len: '100 m',
        gap: '10 m',
        rule: 'Both ends',
        stepper: 'Order count',
        unit: 'lanterns',
        formula: 'Gaps = 100 ÷ 10 = 10; both ends → 10 + 1 = 11 lanterns',
        hint: 'Count gaps first: 100 ÷ 10 = 10. Both 0 m and 100 m get a lantern, so add 1!',
        short: (n, exp) => `Too few! ${n} hung leaves dark gaps. Both ends need ${exp} lanterns.`,
        extra: (n, exp) => `Too many! ${n - exp} leftovers remain on the rack. Both ends need only ${exp}.`,
        exact: 'Street fully lit! 100 ÷ 10 = 10 gaps, both ends → 10 + 1 = 11 lanterns!',
      },
      bridge: {
        kicker: 'STONE BRIDGE · NO END POSTS',
        title: '50 m bridge, one post every 10 m',
        desc: 'No posts on the bridge banks. Order first, then stand carved lantern posts on the deck.',
        len: '50 m',
        gap: '10 m',
        rule: 'No ends',
        stepper: 'Post count',
        unit: 'posts',
        formula: 'Gaps = 50 ÷ 10 = 5; no ends → 5 − 1 = 4 posts',
        hint: 'Count gaps first: 50 ÷ 10 = 5. With both ends excluded, subtract 1!',
        short: (n, exp) => `Not enough posts: only ${n} standing. No-end posts need ${exp}.`,
        extra: (n, exp) => `Too many posts: ${n - exp} extra cannot fit. No-end posts need only ${exp}.`,
        exact: 'Bridge glowing! 50 ÷ 10 = 5 gaps, no ends → 5 − 1 = 4 lantern posts!',
      },
      lake: {
        kicker: 'MOON LAKE · CLOSED RING',
        title: '60 m lakeside ring, one every 10 m',
        desc: 'A closed loop joins head to tail with no extra endpoints. Order and light the ring.',
        len: '60 m',
        gap: '10 m',
        rule: 'Closed ring',
        stepper: 'Lantern count',
        unit: 'lanterns',
        formula: 'Closed ring joins ends: count = gaps = 60 ÷ 10 = 6',
        hint: 'Start and finish are the same point on a ring, so count equals gaps.',
        short: (n, exp) => `Ring incomplete: only ${n} hung. A 60 m ring needs ${exp} lanterns.`,
        extra: (n, exp) => `Too many! A ring needs only ${exp}, leaving ${n - exp} extra.`,
        exact: 'Moon Lake glowing! Closed ring has no extra ends: count = gaps = 6!',
      },
      saw: {
        kicker: 'WOOD SHOP · SAW CUTS',
        title: 'Saw one log into 5 equal pieces',
        desc: 'One cut at a time between pieces. Pick the cut count, then saw the log.',
        len: '5 pieces',
        gap: 'equal parts',
        rule: 'Pieces − 1',
        stepper: 'Cut count',
        unit: 'cuts',
        formula: 'Cuts sit between pieces: cuts = 5 − 1 = 4',
        hint: 'Line up 5 pieces. How many seams sit between them? No cut after the last piece!',
        short: (n, exp) => `Not enough cuts: ${n} cuts cannot make 5 pieces. You need ${exp} cuts.`,
        extra: (n, exp) => `Too many cuts: ${n} cuts oversplit the log. 5 pieces need only ${exp} cuts.`,
        exact: 'Clean cuts! 5 pieces have only 4 seams: cuts = pieces − 1 = 4!',
      },
      stairs: {
        kicker: 'LANTERN TOWER · STAIRS',
        title: 'Climb from floor 3 to floor 8',
        desc: 'Count flights between floors, not doorplates. Choose a count to light the pagoda.',
        len: '3 → 8F',
        gap: '1 floor',
        rule: 'End − Start',
        stepper: 'Floors to climb',
        unit: 'flights',
        formula: 'Flights between floors: 8 − 3 = 5 floors',
        hint: 'You start on 3F! Walking 3→4 is flight 1, up to 8F.',
        short: (n, exp) => `Too low: you chose ${n}, but 3F to 8F takes ${exp} flights.`,
        extra: (n, exp) => `Too high: you chose ${n}, but 8 − 3 = ${exp} flights.`,
        exact: 'Tower lit! From 3F to 8F is 8 − 3 = 5 floor intervals!',
      },
    },
    demoSteps: [
      {
        title: '① Festival Alley · Both Ends (+1)',
        what: 'This 100 m 3D night alley has 10 golden 10 m gaps. Because both 0 m and 100 m hold a lantern, you need 10 + 1 = 11 glowing silk lanterns!',
        how: 'Compare the numbered road gaps with the hanging lantern badges. Drag to orbit or click any 3D lantern anytime.',
      },
      {
        title: '② Stone Arch Bridge · No Ends (−1)',
        what: 'On this 50 m stone bridge, 5 gaps sit between the banks. Because the two bridge ends have no posts, only 5 − 1 = 4 interior posts stand.',
        how: 'Notice the stone piers marking excluded ends versus the 4 glowing bridge lantern posts.',
      },
      {
        title: '③ Moon Lake · Closed Ring (Equal)',
        what: 'Around a 60 m lakeside loop, 6 gaps form a closed circle. Start and finish meet at one point, so lanterns equal gaps (6).',
        how: 'Orbit to inspect the 0 m golden seam ring where head meets tail!',
      },
      {
        title: '④ Woodshop Cuts & Pagoda Stairs',
        what: 'Sawing a log into 5 pieces takes 4 cuts (pieces − 1), and climbing 3F to 8F covers 5 flights (8 − 3). Five stories, one interval rule!',
        how: 'After the tour, switch to Saw or Stairs on the right to split the 3D log and light the 8-story pagoda.',
      },
      {
        title: '⑤ Free Sandbox · Experiment Live',
        what: 'In Sandbox mode, adjust 2–10 intervals and toggle Both Ends, One End, No Ends, or Closed Ring to see the formula update in 3D.',
        how: 'Tap “Finish Demo”, then slide the controls or click individual 3D lanterns to test your intuition!',
      },
    ],
  },
};

/* ======================== STATE ======================== */
const state = {
  lang: document.documentElement.lang === 'en' ? 'en' : 'zh',
  theme: document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
  soundOn: true,
  stageId: 'street', // 'street' | 'bridge' | 'lake' | 'saw' | 'stairs' | 'sandbox'
  orderCount: 10,
  placed: false,
  lastEval: null,
  solvedStages: new Set(),
  litMask: [],
  sandboxGaps: 6,
  sandboxRule: 'both',
  demoActive: false,
  demoStep: 0,
  demoTimer: null,
  demoPaused: false,
  demoSnapshot: null,
};

/* ======================== DOM REFS ======================== */
const $ = (id) => document.getElementById(id);
const sceneEl = $('scene');
const noglEl = $('nogl');
const demoBtn = $('demoBtn');
const soundBtn = $('soundBtn');
const themeBtn = $('themeBtn');
const langBtn = $('langBtn');
const panelToggleBtn = $('panelToggleBtn');
const controlPanel = $('controlPanel');
const hudScene = $('hudScene');
const hudGaps = $('hudGaps');
const hudLit = $('hudLit');
const statusText = $('statusText');
const demoCard = $('demoCard');
const demoBadge = $('demoBadge');
const demoProgress = $('demoProgress');
const demoTitle = $('demoTitle');
const demoWhatText = $('demoWhatText');
const demoHowText = $('demoHowText');
const demoPrevBtn = $('demoPrevBtn');
const demoNextBtn = $('demoNextBtn');
const demoCloseBtn = $('demoCloseBtn');
const progressPill = $('progressPill');
const stageTabs = $('stageTabs');
const missionKicker = $('missionKicker');
const missionTitle = $('missionTitle');
const missionDesc = $('missionDesc');
const metricLen = $('metricLen');
const metricGap = $('metricGap');
const metricIntervals = $('metricIntervals');
const metricRule = $('metricRule');
const sandboxBox = $('sandboxBox');
const gapSlider = $('gapSlider');
const gapSliderVal = $('gapSliderVal');
const rulePills = $('rulePills');
const stepperLabel = $('stepperLabel');
const orderUnit = $('orderUnit');
const orderValue = $('orderValue');
const minusBtn = $('minusBtn');
const plusBtn = $('plusBtn');
const placeBtn = $('placeBtn');
const hintBtn = $('hintBtn');
const resetBtn = $('resetBtn');
const nextStageBtn = $('nextStageBtn');
const feedbackBox = $('feedbackBox');
const feedbackText = $('feedbackText');
const formulaChip = $('formulaChip');
const resetCamBtn = $('resetCamBtn');

/* ======================== AUDIO (Pentatonic Chimes) ======================== */
let audioCtx = null;
const PENTA = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

function playTone(freq, duration = 0.22, type = 'triangle', gainVal = 0.11, delay = 0) {
  if (!state.soundOn) return;
  try {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const t0 = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(gainVal, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  } catch { /* ignore */ }
}

function playLanternChime(idx = 0) {
  playTone(PENTA[idx % PENTA.length], 0.28, 'triangle', 0.1);
}

function playSuccessArpeggio() {
  [0, 2, 3, 5].forEach((n, i) => playTone(PENTA[n], 0.36, 'triangle', 0.11, i * 0.075));
}

function playSoftError() {
  playTone(260, 0.18, 'sine', 0.09, 0);
  playTone(215, 0.24, 'sine', 0.08, 0.1);
}

/* ======================== HELPER CONFIG ======================== */
function getCurrentConfig() {
  if (state.stageId === 'sandbox') {
    const expected = computeExpectedCount(state.sandboxRule, state.sandboxGaps);
    return {
      id: 'sandbox',
      kind: state.sandboxRule === 'ring' ? 'lake' : 'street',
      rule: state.sandboxRule,
      intervals: state.sandboxGaps,
      spacing: 10,
      length: state.sandboxGaps * 10,
      expected,
      minOrder: 1,
      maxOrder: 15,
      defaultOrder: state.sandboxGaps,
    };
  }
  return getStageById(state.stageId);
}

/* ======================== THREE.JS 3D ENGINE ======================== */
let renderer = null;
let scene = null;
let camera = null;
let controls = null;
let isSoftwareWebGL = false;
let webglReady = false;
let rafId = null;
let lastTime = 0;
let elapsed = 0;
let envRT = null;

// Scene groups & animated references
let stageGroup = null;
let envGroup = null;
let starsMesh = null;
let moonMesh = null;
let hemiLight = null;
let keyLight = null;
let fillLight = null;
let interactiveItems = []; // { slotIndex, group, hitMesh, setLit(bool), basePhase, swayPivot, worldPos }
let overflowGroup = null;
let waterMesh = null;
let sparkSystem = null;
let sparkData = null;

// Smooth camera tween
const camTween = {
  active: false,
  t: 0,
  duration: 0.75,
  fromPos: new THREE.Vector3(),
  toPos: new THREE.Vector3(),
  fromTarget: new THREE.Vector3(),
  toTarget: new THREE.Vector3(),
};

let needsRender = true;
let controlsMoving = false;
let lastFrameDraw = 0;

/* Procedural Textures */
function createCobbleTexture(isDark) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = isDark ? '#1c2434' : '#9aa0a6';
  ctx.fillRect(0, 0, 256, 256);
  const rows = 8;
  const cols = 4;
  const rh = 256 / rows;
  const cw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const shade = ((r * 7 + col * 13) & 15) - 8;
      if (isDark) {
        ctx.fillStyle = `rgb(${40 + shade}, ${48 + shade}, ${64 + shade})`;
      } else {
        ctx.fillStyle = `rgb(${172 + shade}, ${168 + shade}, ${160 + shade})`;
      }
      ctx.fillRect(col * cw + offset + 2, r * rh + 2, cw - 4, rh - 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let glowTexCache = null;
function getGlowTexture() {
  if (glowTexCache) return glowTexCache;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(255, 214, 120, 0.92)');
  g.addColorStop(0.38, 'rgba(255, 130, 52, 0.45)');
  g.addColorStop(1, 'rgba(255, 90, 30, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  glowTexCache = new THREE.CanvasTexture(c);
  glowTexCache.colorSpace = THREE.SRGBColorSpace;
  return glowTexCache;
}

function createBadgeSprite(text, { lit = false, accent = null } = {}) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d');

  const draw = (isLit, customAccent) => {
    ctx.clearRect(0, 0, 256, 96);
    const bg = customAccent || (isLit ? 'rgba(180, 42, 22, 0.94)' : 'rgba(20, 28, 48, 0.86)');
    const border = isLit ? '#ffd166' : 'rgba(185, 200, 230, 0.45)';
    ctx.fillStyle = bg;
    ctx.strokeStyle = border;
    ctx.lineWidth = isLit ? 6 : 4;
    ctx.beginPath();
    ctx.roundRect(10, 12, 236, 72, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isLit ? '#fff7df' : '#cbd5e1';
    ctx.font = 'bold 34px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 50);
  };

  draw(lit, accent);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.25, 0.47, 1);
  sprite.renderOrder = 10;
  sprite.userData.updateLit = (isLit, customAccent = null) => {
    draw(isLit, customAccent);
    tex.needsUpdate = true;
  };
  return sprite;
}

function createSmallGapBadge(text) {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 72;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(28, 22, 14, 0.82)';
  ctx.strokeStyle = '#f5b942';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(8, 10, 144, 52, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffe08a';
  ctx.font = 'bold 26px "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 80, 37);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(0.86, 0.39, 1);
  sp.renderOrder = 8;
  return sp;
}

/* Shared Geometries for Lanterns */
let sharedLanternGeo = null;
function getLanternGeometries() {
  if (sharedLanternGeo) return sharedLanternGeo;
  const pts = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const angle = t * Math.PI;
    const r = 0.08 + Math.sin(angle) * 0.36;
    const y = (t - 0.5) * 0.84;
    pts.push(new THREE.Vector2(r, y));
  }
  sharedLanternGeo = {
    body: new THREE.LatheGeometry(pts, 18),
    cap: new THREE.CylinderGeometry(0.16, 0.19, 0.09, 16),
    core: new THREE.SphereGeometry(0.18, 12, 10),
    tasselKnot: new THREE.SphereGeometry(0.055, 10, 8),
    tasselBody: new THREE.ConeGeometry(0.065, 0.34, 10),
    cord: new THREE.CylinderGeometry(0.012, 0.012, 0.55, 6),
    rib: new THREE.TorusGeometry(0.415, 0.011, 6, 18),
    glowDisc: new THREE.PlaneGeometry(2.3, 2.3),
    hitSphere: new THREE.SphereGeometry(0.58, 10, 8),
  };
  return sharedLanternGeo;
}

/* Build one exquisite 3D Red-Gold Silk Lantern */
function createLanternAssembly({ slotIndex, labelText, groundY = 0, hangY = 3.15, scale = 1 }) {
  const geo = getLanternGeometries();
  const root = new THREE.Group();

  const swayPivot = new THREE.Group();
  swayPivot.position.y = hangY;
  root.add(swayPivot);

  const cordMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.8 });
  const cord = new THREE.Mesh(geo.cord, cordMat);
  cord.position.y = -0.27;
  swayPivot.add(cord);

  const lanternGroup = new THREE.Group();
  lanternGroup.position.y = -0.88;
  lanternGroup.scale.setScalar(scale);
  swayPivot.add(lanternGroup);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x6b2220,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.45,
    metalness: 0.08,
  });
  const body = new THREE.Mesh(geo.body, bodyMat);
  lanternGroup.add(body);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd8a84e,
    emissive: 0x2a1804,
    emissiveIntensity: 0.25,
    roughness: 0.3,
    metalness: 0.72,
  });

  const topCap = new THREE.Mesh(geo.cap, goldMat);
  topCap.position.y = 0.44;
  lanternGroup.add(topCap);

  const botCap = new THREE.Mesh(geo.cap, goldMat);
  botCap.position.y = -0.44;
  lanternGroup.add(botCap);

  // Subtle decorative gold ribs
  for (let i = 0; i < 4; i++) {
    const rib = new THREE.Mesh(geo.rib, goldMat);
    rib.rotation.y = (i / 4) * Math.PI;
    rib.scale.set(0.87, 1.0, 0.87);
    lanternGroup.add(rib);
  }

  const coreMat = new THREE.MeshBasicMaterial({ color: 0xffe9a6, transparent: true, opacity: 0.0 });
  const core = new THREE.Mesh(geo.core, coreMat);
  lanternGroup.add(core);

  // Flowing tassel
  const tasselPivot = new THREE.Group();
  tasselPivot.position.y = -0.49;
  lanternGroup.add(tasselPivot);

  const knot = new THREE.Mesh(geo.tasselKnot, goldMat);
  tasselPivot.add(knot);

  const tasselMat = new THREE.MeshStandardMaterial({
    color: 0xc92c24,
    emissive: 0x3b0905,
    emissiveIntensity: 0.2,
    roughness: 0.6,
  });
  const tassel = new THREE.Mesh(geo.tasselBody, tasselMat);
  tassel.position.y = -0.21;
  tasselPivot.add(tassel);

  // Invisible hit sphere for comfortable raycasting
  const hitMesh = new THREE.Mesh(
    geo.hitSphere,
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.userData.slotIndex = slotIndex;
  lanternGroup.add(hitMesh);

  // Ground warm glow pool (zero shadow-map cost)
  const glowMat = new THREE.MeshBasicMaterial({
    map: getGlowTexture(),
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const glowDisc = new THREE.Mesh(geo.glowDisc, glowMat);
  glowDisc.rotation.x = -Math.PI / 2;
  glowDisc.position.y = groundY + 0.03;
  root.add(glowDisc);

  // Floating number/meter badge above lantern
  const badge = createBadgeSprite(labelText, { lit: false });
  badge.position.set(0, hangY + 0.36, 0);
  root.add(badge);

  let isLit = false;
  const setLit = (lit) => {
    isLit = Boolean(lit);
    if (isLit) {
      bodyMat.color.setHex(0xe83b28);
      bodyMat.emissive.setHex(0xff6b22);
      bodyMat.emissiveIntensity = 1.15;
      coreMat.opacity = 0.95;
      glowMat.opacity = state.theme === 'dark' ? 0.78 : 0.35;
      tasselMat.emissiveIntensity = 0.55;
    } else {
      bodyMat.color.setHex(0x4a2a2d);
      bodyMat.emissive.setHex(0x000000);
      bodyMat.emissiveIntensity = 0;
      coreMat.opacity = 0.0;
      glowMat.opacity = 0.0;
      tasselMat.emissiveIntensity = 0.08;
    }
    badge.userData.updateLit(isLit);
    needsRender = true;
  };

  return {
    slotIndex,
    root,
    swayPivot,
    tasselPivot,
    hitMesh,
    setLit,
    getLit: () => isLit,
    basePhase: slotIndex * 0.73,
    worldPos: new THREE.Vector3(),
  };
}

/* Sparkle Light-Dust Particle System */
function createSparkSystem() {
  const count = 90;
  const positions = new Float32Array(count * 3);
  const velocities = new Float32Array(count * 3);
  const life = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3 + 1] = -999;
    life[i] = 0;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xffdf85,
    size: 0.16,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  sparkData = { count, positions, velocities, life, active: false, cursor: 0 };
  return pts;
}

function emitSparks(x, y, z, burst = 14) {
  if (!sparkData) return;
  sparkData.active = true;
  for (let i = 0; i < burst; i++) {
    const idx = sparkData.cursor % sparkData.count;
    sparkData.cursor++;
    sparkData.positions[idx * 3] = x + (Math.random() - 0.5) * 0.7;
    sparkData.positions[idx * 3 + 1] = y + (Math.random() - 0.5) * 0.5;
    sparkData.positions[idx * 3 + 2] = z + (Math.random() - 0.5) * 0.7;
    sparkData.velocities[idx * 3] = (Math.random() - 0.5) * 0.65;
    sparkData.velocities[idx * 3 + 1] = 0.6 + Math.random() * 1.1;
    sparkData.velocities[idx * 3 + 2] = (Math.random() - 0.5) * 0.65;
    sparkData.life[idx] = 0.8 + Math.random() * 0.9;
  }
  needsRender = true;
}

function updateSparks(dt) {
  if (!sparkData || !sparkData.active) return;
  let anyAlive = false;
  const { count, positions, velocities, life } = sparkData;
  for (let i = 0; i < count; i++) {
    if (life[i] > 0) {
      life[i] -= dt;
      if (life[i] <= 0) {
        positions[i * 3 + 1] = -999;
      } else {
        anyAlive = true;
        positions[i * 3] += velocities[i * 3] * dt;
        positions[i * 3 + 1] += velocities[i * 3 + 1] * dt;
        positions[i * 3 + 2] += velocities[i * 3 + 2] * dt;
      }
    }
  }
  sparkData.active = anyAlive;
  sparkSystem.geometry.attributes.position.needsUpdate = true;
  needsRender = true;
}

/* Build Persistent Ancient Alley Backdrop (Sky, Moon, Stars) */
function buildBackdrop() {
  envGroup = new THREE.Group();
  scene.add(envGroup);

  // Starfield dome (visible in dark mode)
  const starCount = 260;
  const sPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42;
    const r = 42;
    sPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    sPos[i * 3 + 1] = 6 + r * Math.cos(phi);
    sPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  starsMesh = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xffeec8, size: 0.22, transparent: true, opacity: 0.8 })
  );
  envGroup.add(starsMesh);

  // Glowing full festival moon
  moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.55, 24, 18),
    new THREE.MeshBasicMaterial({ color: 0xfff0c2 })
  );
  moonMesh.position.set(1.8, 9.2, -23);
  envGroup.add(moonMesh);
}

/* Helper: Dispose stage group cleanly */
function clearStageGroup() {
  if (!stageGroup) return;
  while (stageGroup.children.length > 0) {
    const child = stageGroup.children[0];
    stageGroup.remove(child);
  }
  interactiveItems = [];
  overflowGroup = null;
  waterMesh = null;
}

/* Build Alley Houses & Eaves flanking a linear street */
function addAlleyHouses(parent, span = 15) {
  const isDark = state.theme === 'dark';
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3624, roughness: 0.65, metalness: 0.1 });
  const lacquerMat = new THREE.MeshStandardMaterial({ color: 0x9c2c22, roughness: 0.45, metalness: 0.14 });
  const wallMat = new THREE.MeshStandardMaterial({ color: isDark ? 0x3b445c : 0xe7dfd1, roughness: 0.82 });
  const roofMat = new THREE.MeshStandardMaterial({ color: isDark ? 0x263147 : 0x455066, roughness: 0.58, metalness: 0.18 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xd9a44a, roughness: 0.38, metalness: 0.55 });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xffe2a8,
    emissive: 0xff9f38,
    emissiveIntensity: isDark ? 0.95 : 0.2,
    roughness: 0.45,
  });

  // Back row of traditional timber-and-tile alley facades (leaves front completely open for camera)
  const houseCount = 5;
  const startX = -span * 0.5;
  const step = span / (houseCount - 1);

  for (let i = 0; i < houseCount; i++) {
    const hx = startX + i * step;
    const hVar = i % 2 === 0 ? 4.3 : 3.85;
    const g = new THREE.Group();
    g.position.set(hx, 0, -4.35);

    // Main plastered brick facade
    const body = new THREE.Mesh(new RoundedBoxGeometry(3.25, hVar, 2.3, 2, 0.06), wallMat);
    body.position.y = hVar / 2;
    g.add(body);

    // Vermilion front corridor pillars
    for (const px of [-1.42, 1.42]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, hVar, 10), lacquerMat);
      pillar.position.set(px, hVar / 2, 1.32);
      g.add(pillar);
    }

    // Glowing paper lattice window + mullions
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 1.28), winMat);
    win.position.set(0, hVar * 0.56, 1.17);
    g.add(win);

    for (const mx of [-0.4, 0, 0.4]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.3, 0.05), woodMat);
      bar.position.set(mx, hVar * 0.56, 1.19);
      g.add(bar);
    }
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.06, 0.05), woodMat);
    hBar.position.set(0, hVar * 0.56, 1.19);
    g.add(hBar);

    // Double-tiered tiled eaves with upturned ridge
    const eave = new THREE.Mesh(new RoundedBoxGeometry(3.65, 0.24, 3.35, 2, 0.05), roofMat);
    eave.position.set(0, hVar + 0.18, 0.42);
    eave.rotation.x = 0.24;
    g.add(eave);

    const ridge = new THREE.Mesh(new RoundedBoxGeometry(3.75, 0.14, 0.26, 2, 0.03), trimMat);
    ridge.position.set(0, hVar + 0.62, -0.95);
    g.add(ridge);

    // Carved wooden lintel beam
    const beam = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.2, 0.2), woodMat);
    beam.position.set(0, hVar - 0.35, 1.32);
    g.add(beam);

    parent.add(g);
  }
}

/* Build Overflow Lantern Rack beside scene */
function addOverflowRack(parent, pos = new THREE.Vector3(0, 0, 3.35)) {
  const rack = new THREE.Group();
  rack.position.copy(pos);
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x52311f, roughness: 0.7 });
  const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.35, 0.1), woodMat);
  leftPost.position.set(-1.1, 0.67, 0);
  const rightPost = leftPost.clone();
  rightPost.position.x = 1.1;
  const bar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.09, 0.1), woodMat);
  bar.position.set(0, 1.3, 0);
  rack.add(leftPost, rightPost, bar);

  overflowGroup = new THREE.Group();
  rack.add(overflowGroup);
  parent.add(rack);
}

function updateOverflowVisual(overflowCount) {
  if (!overflowGroup) return;
  while (overflowGroup.children.length > 0) overflowGroup.remove(overflowGroup.children[0]);
  const n = Math.min(5, Math.max(0, overflowCount));
  if (n === 0) return;

  const geo = getLanternGeometries();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xff5a3c,
    emissive: 0xff4518,
    emissiveIntensity: 0.75,
    roughness: 0.4,
  });
  for (let i = 0; i < n; i++) {
    const x = -0.8 + (n === 1 ? 0.8 : (i / (n - 1)) * 1.6);
    const mini = new THREE.Mesh(geo.body, mat);
    mini.scale.setScalar(0.45);
    mini.position.set(x, 0.92, 0);
    overflowGroup.add(mini);
  }
  const warnBadge = createBadgeSprite(`+${overflowCount} 余货`, { lit: true, accent: 'rgba(185, 36, 48, 0.94)' });
  warnBadge.position.set(0, 1.72, 0);
  warnBadge.scale.set(1.1, 0.42, 1);
  overflowGroup.add(warnBadge);
}

/* ======================== 5 STAGE + SANDBOX 3D BUILDERS ======================== */
function buildStreetScene(cfg) {
  const span = Math.min(15.2, Math.max(8.5, cfg.intervals * 1.48));
  const layout = buildLinearLayout({
    intervals: cfg.intervals,
    spacing: cfg.spacing || 10,
    ruleId: cfg.rule,
    span,
  });

  // Cobblestone road
  const roadMat = new THREE.MeshStandardMaterial({
    map: createCobbleTexture(state.theme === 'dark'),
    roughness: 0.58,
    metalness: 0.12,
  });
  const road = new THREE.Mesh(new RoundedBoxGeometry(span + 4.4, 0.36, 6.2, 2, 0.06), roadMat);
  road.position.y = -0.18;
  stageGroup.add(road);

  // Stone curbs
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x3b4152, roughness: 0.75 });
  for (const s of [-1, 1]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(span + 4.4, 0.24, 0.35), curbMat);
    curb.position.set(0, 0.1, s * 2.95);
    stageGroup.add(curb);
  }

  // Ancient alley houses
  addAlleyHouses(stageGroup, span + 1.4);

  // Overhead support arch posts + silk rope along the center
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x4b2a1c, roughness: 0.65 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x261710, roughness: 0.85 });
  for (const endX of [-span / 2 - 0.5, span / 2 + 0.5]) {
    for (const s of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.8, 10), woodMat);
      post.position.set(endX, 1.9, s * 2.35);
      stageGroup.add(post);
    }
    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.9, 10), woodMat);
    cross.rotation.x = Math.PI / 2;
    cross.position.set(endX, 3.6, 0);
    stageGroup.add(cross);
  }

  const mainRope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, span + 1.0, 8), ropeMat);
  mainRope.rotation.z = Math.PI / 2;
  mainRope.position.set(0, 3.45, 0);
  stageGroup.add(mainRope);

  // Golden interval ruler segments on the ground
  const gapLineMat = new THREE.MeshStandardMaterial({
    color: 0xf4b942,
    emissive: 0x8f5908,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });
  for (const gap of layout.gaps) {
    const segLen = gap.xEnd - gap.xStart - 0.24;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.2, segLen), 0.05, 0.1), gapLineMat);
    bar.position.set(gap.xMid, 0.03, 1.35);
    stageGroup.add(bar);

    const gBadge = createSmallGapBadge(`①`.charCodeAt(0) && `${gap.index}`);
    gBadge.position.set(gap.xMid, 0.36, 1.35);
    gBadge.scale.set(0.55, 0.28, 1);
    stageGroup.add(gBadge);
  }

  // Excluded endpoint stone markers (for 'one' or 'none' rules)
  const exclMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 });
  for (const mark of layout.allMarks) {
    const tick = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.16, 12), mark.included ? gapLineMat : exclMat);
    tick.position.set(mark.x, 0.08, 1.35);
    stageGroup.add(tick);

    if (!mark.included) {
      const noLabel = state.lang === 'zh' ? `${mark.label} 不挂` : `${mark.label} Skip`;
      const sp = createBadgeSprite(noLabel, { lit: false, accent: 'rgba(51, 65, 85, 0.88)' });
      sp.position.set(mark.x, 1.05, 0);
      sp.scale.set(1.15, 0.42, 1);
      stageGroup.add(sp);
    }
  }

  // Hanging 3D Silk Lanterns on every included slot
  layout.slots.forEach((slot) => {
    const lantern = createLanternAssembly({
      slotIndex: slot.slotIndex,
      labelText: `#${slot.number} · ${slot.label}`,
      groundY: 0,
      hangY: 3.45,
      scale: cfg.intervals > 8 ? 0.86 : 0.98,
    });
    lantern.root.position.set(slot.x, 0, 0);
    lantern.worldPos.set(slot.x, 2.55, 0);
    stageGroup.add(lantern.root);
    interactiveItems.push(lantern);
  });

  addOverflowRack(stageGroup, new THREE.Vector3(0, 0, 3.05));
  return layout.slots.length;
}

function buildBridgeScene(cfg) {
  const span = 12.0;
  const layout = buildLinearLayout({
    intervals: cfg.intervals,
    spacing: cfg.spacing,
    ruleId: 'none',
    span,
  });

  // Gentle flowing river underneath
  const waterMat = new THREE.MeshStandardMaterial({
    color: state.theme === 'dark' ? 0x0f273d : 0x3b8ea5,
    roughness: 0.25,
    metalness: 0.35,
  });
  waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(24, 16), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = -1.15;
  stageGroup.add(waterMesh);

  // Stone river banks at both ends
  const bankMat = new THREE.MeshStandardMaterial({ color: 0x3a404f, roughness: 0.82 });
  for (const s of [-1, 1]) {
    const bank = new THREE.Mesh(new RoundedBoxGeometry(4.2, 1.8, 7.6, 2, 0.08), bankMat);
    bank.position.set(s * (span / 2 + 2.1), -0.35, 0);
    stageGroup.add(bank);

    // Bank stone lion pier (marks excluded endpoints)
    const pier = new THREE.Mesh(new RoundedBoxGeometry(0.75, 1.35, 0.75, 2, 0.06), bankMat);
    pier.position.set(s * (span / 2), 0.72, 0);
    stageGroup.add(pier);

    const noEndTxt = state.lang === 'zh' ? '桥头不立柱' : 'No End Post';
    const sp = createBadgeSprite(noEndTxt, { lit: false, accent: 'rgba(51, 65, 85, 0.9)' });
    sp.position.set(s * (span / 2), 1.95, 0);
    sp.scale.set(1.3, 0.45, 1);
    stageGroup.add(sp);
  }

  // Gently arched stone bridge deck made of segments
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x5d6473, roughness: 0.75 });
  const deckSegs = 20;
  for (let i = 0; i < deckSegs; i++) {
    const t = (i + 0.5) / deckSegs;
    const x = -span / 2 + t * span;
    const archY = Math.sin(t * Math.PI) * 0.85;
    const seg = new THREE.Mesh(new RoundedBoxGeometry(span / deckSegs + 0.08, 0.34, 3.6, 2, 0.04), stoneMat);
    seg.position.set(x, archY, 0);
    stageGroup.add(seg);

    // Bridge low parapet curbs
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(span / deckSegs + 0.04, 0.46, 0.22), stoneMat);
      rail.position.set(x, archY + 0.36, side * 1.65);
      stageGroup.add(rail);
    }
  }

  // Golden interval markers along bridge edge
  const gapMat = new THREE.MeshStandardMaterial({ color: 0xf4b942, emissive: 0x8a5209, emissiveIntensity: 0.45 });
  for (const gap of layout.gaps) {
    const tMid = (gap.xMid + span / 2) / span;
    const yMid = Math.sin(tMid * Math.PI) * 0.85 + 0.22;
    const marker = new THREE.Mesh(new THREE.BoxGeometry(gap.xEnd - gap.xStart - 0.35, 0.06, 0.12), gapMat);
    marker.position.set(gap.xMid, yMid, 1.3);
    stageGroup.add(marker);

    const gb = createSmallGapBadge(`${gap.index}`);
    gb.position.set(gap.xMid, yMid + 0.36, 1.3);
    gb.scale.set(0.55, 0.28, 1);
    stageGroup.add(gb);
  }

  // Interior carved lantern posts
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x61271c, roughness: 0.55 });
  layout.slots.forEach((slot) => {
    const t = (slot.x + span / 2) / span;
    const deckY = Math.sin(t * Math.PI) * 0.85 + 0.18;

    const postGroup = new THREE.Group();
    postGroup.position.set(slot.x, deckY, 0);

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.35, 12), woodMat);
    pillar.position.y = 1.18;
    postGroup.add(pillar);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.72), woodMat);
    arm.position.set(0, 2.28, 0.28);
    postGroup.add(arm);
    stageGroup.add(postGroup);

    const lantern = createLanternAssembly({
      slotIndex: slot.slotIndex,
      labelText: `#${slot.number} · ${slot.label}`,
      groundY: deckY,
      hangY: deckY + 2.26,
      scale: 0.85,
    });
    lantern.root.position.set(slot.x, 0, 0.55);
    lantern.worldPos.set(slot.x, deckY + 1.45, 0.55);
    stageGroup.add(lantern.root);
    interactiveItems.push(lantern);
  });

  addOverflowRack(stageGroup, new THREE.Vector3(0, 0.35, 3.6));
  return layout.slots.length;
}

function buildLakeScene(cfg) {
  const layout = buildRingLayout({
    intervals: cfg.intervals,
    spacing: cfg.spacing || 10,
    radius: 4.5,
  });

  // Circular stone promenade around the moon lake
  const shoreMat = new THREE.MeshStandardMaterial({
    map: createCobbleTexture(state.theme === 'dark'),
    roughness: 0.65,
  });
  const shore = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.1, 0.4, 40), shoreMat);
  shore.position.y = -0.2;
  stageGroup.add(shore);

  // Moon lake water disc
  const waterMat = new THREE.MeshStandardMaterial({
    color: state.theme === 'dark' ? 0x102a46 : 0x3891a6,
    roughness: 0.18,
    metalness: 0.4,
  });
  waterMesh = new THREE.Mesh(new THREE.CircleGeometry(3.85, 40), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = 0.03;
  stageGroup.add(waterMesh);

  // Moon reflection on lake center
  const refl = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 24),
    new THREE.MeshBasicMaterial({ color: 0xffe8a3, transparent: true, opacity: state.theme === 'dark' ? 0.35 : 0.18 })
  );
  refl.rotation.x = -Math.PI / 2;
  refl.position.set(-0.6, 0.05, -0.5);
  stageGroup.add(refl);

  // Circular golden interval ring on shore
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xf4b942, emissive: 0x8a5209, emissiveIntensity: 0.5 });
  const ringTrack = new THREE.Mesh(new THREE.TorusGeometry(layout.radius, 0.05, 8, 48), ringMat);
  ringTrack.rotation.x = Math.PI / 2;
  ringTrack.position.y = 0.05;
  stageGroup.add(ringTrack);

  // Gap badges around the ring
  for (const gap of layout.gaps) {
    const gb = createSmallGapBadge(`${gap.index}`);
    gb.position.set(gap.xMid, 0.4, gap.zMid);
    gb.scale.set(0.55, 0.28, 1);
    stageGroup.add(gb);
  }

  // Ring lantern posts & silk lanterns
  const postMat = new THREE.MeshStandardMaterial({ color: 0x6c241b, roughness: 0.5 });
  layout.slots.forEach((slot) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.05, 10), postMat);
    post.position.set(slot.x * 1.1, 1.52, slot.z * 1.1);
    stageGroup.add(post);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.7), postMat);
    arm.position.set(slot.x * 1.04, 2.95, slot.z * 1.04);
    arm.lookAt(0, 2.95, 0);
    stageGroup.add(arm);

    const label = slot.isSeam
      ? (state.lang === 'zh' ? '#1 · 首尾重合' : '#1 · Seam')
      : `#${slot.number} · ${slot.label}`;
    const lantern = createLanternAssembly({
      slotIndex: slot.slotIndex,
      labelText: label,
      groundY: 0,
      hangY: 2.95,
      scale: 0.88,
    });
    lantern.root.position.set(slot.x, 0, slot.z);
    lantern.worldPos.set(slot.x, 2.1, slot.z);
    stageGroup.add(lantern.root);
    interactiveItems.push(lantern);
  });

  addOverflowRack(stageGroup, new THREE.Vector3(0, 0, 6.2));
  return layout.slots.length;
}

function buildSawScene(cfg) {
  const layout = buildSawLayout({ pieces: cfg.pieces || 5, logLength: 9.0 });

  // Workshop wooden floor platform
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x2b211a, roughness: 0.8 });
  const floor = new THREE.Mesh(new RoundedBoxGeometry(14, 0.35, 8.5, 2, 0.06), floorMat);
  floor.position.y = -0.18;
  stageGroup.add(floor);

  // Two sawhorses
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.72 });
  for (const bx of [-3.3, 3.3]) {
    const top = new THREE.Mesh(new RoundedBoxGeometry(0.45, 0.22, 2.4, 2, 0.04), benchMat);
    top.position.set(bx, 1.35, 0);
    stageGroup.add(top);
    for (const bz of [-0.9, 0.9]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.35, 0.18), benchMat);
      leg.position.set(bx, 0.67, bz);
      stageGroup.add(leg);
    }
  }

  // 5 Log segments (they gently slide apart when cuts are lit!)
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.85 });
  const grainMat = new THREE.MeshStandardMaterial({ color: 0xe6be8a, roughness: 0.6 });
  const segMeshes = [];
  layout.segments.forEach((seg, idx) => {
    const segGroup = new THREE.Group();
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.68, seg.length - 0.06, 20),
      [barkMat, grainMat, grainMat]
    );
    cyl.rotation.z = Math.PI / 2;
    segGroup.add(cyl);

    const segBadge = createSmallGapBadge(state.lang === 'zh' ? `第${seg.index}段` : `P${seg.index}`);
    segBadge.position.set(0, -1.05, 0.65);
    segBadge.scale.set(0.75, 0.34, 1);
    segGroup.add(segBadge);

    segGroup.position.set(seg.xCenter, 2.05, 0);
    segGroup.userData.baseX = seg.xCenter;
    segGroup.userData.offsetIndex = idx - (layout.segments.length - 1) / 2;
    stageGroup.add(segGroup);
    segMeshes.push(segGroup);
  });

  // Update segment separation based on how many cuts are lit
  const updateLogSeparation = () => {
    const litCount = interactiveItems.filter((it) => it.getLit()).length;
    const sep = litCount > 0 ? 0.18 * (litCount / layout.cuts.length) : 0;
    segMeshes.forEach((m) => {
      m.position.x = m.userData.baseX + m.userData.offsetIndex * sep;
    });
  };

  // Interactive glowing saw-cut rings & badges
  layout.cuts.forEach((cut) => {
    const root = new THREE.Group();
    root.position.set(cut.x, 2.05, 0);

    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.3,
      metalness: 0.5,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.055, 10, 28), ringMat);
    ring.rotation.y = Math.PI / 2;
    root.add(ring);

    // Stylized brass saw blade hovering above cut
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.78,
      roughness: 0.25,
    });
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.52, 1.3), bladeMat);
    blade.position.set(0, 1.05, 0);
    root.add(blade);

    const handle = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.32, 0.38, 2, 0.04), benchMat);
    handle.position.set(0, 1.15, 0.76);
    root.add(handle);

    const hitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 0.65, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.rotation.z = Math.PI / 2;
    hitMesh.userData.slotIndex = cut.slotIndex;
    root.add(hitMesh);

    const badge = createBadgeSprite(
      state.lang === 'zh' ? `第 ${cut.number} 刀` : `Cut #${cut.number}`,
      { lit: false }
    );
    badge.position.set(0, 1.85, 0);
    root.add(badge);

    stageGroup.add(root);

    let isLit = false;
    const setLit = (lit) => {
      isLit = Boolean(lit);
      if (isLit) {
        ringMat.color.setHex(0xffd166);
        ringMat.emissive.setHex(0xff8c24);
        ringMat.emissiveIntensity = 1.1;
        blade.position.y = 0.72;
      } else {
        ringMat.color.setHex(0x64748b);
        ringMat.emissive.setHex(0x000000);
        ringMat.emissiveIntensity = 0;
        blade.position.y = 1.15;
      }
      badge.userData.updateLit(isLit);
      updateLogSeparation();
      needsRender = true;
    };

    interactiveItems.push({
      slotIndex: cut.slotIndex,
      root,
      swayPivot: null,
      tasselPivot: null,
      hitMesh,
      setLit,
      getLit: () => isLit,
      basePhase: cut.slotIndex * 0.9,
      worldPos: new THREE.Vector3(cut.x, 2.5, 0),
    });
  });

  addOverflowRack(stageGroup, new THREE.Vector3(0, 0, 3.25));
  return layout.cuts.length;
}

function buildStairsScene(cfg) {
  const layout = buildStairLayout({
    startFloor: cfg.startFloor || 3,
    endFloor: cfg.endFloor || 8,
    totalFloors: cfg.totalFloors || 8,
    floorHeight: 0.95,
  });

  // Stone courtyard base
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x2d3344, roughness: 0.78 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.0, 0.36, 8), baseMat);
  base.position.y = -0.18;
  stageGroup.add(base);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c261c, roughness: 0.58 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e2536, roughness: 0.62 });
  const startMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x15803d, emissiveIntensity: 0.65 });
  const endMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.75 });

  // Build 8-story pagoda lantern tower
  layout.floors.forEach((fl) => {
    const r = 2.6 - (fl.floor - 1) * 0.1;
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.86, r * 0.9, layout.floorHeight - 0.12, 8),
      fl.isStart ? startMat : fl.isEnd ? endMat : woodMat
    );
    body.position.y = fl.y + layout.floorHeight * 0.5;
    stageGroup.add(body);

    const eave = new THREE.Mesh(new THREE.ConeGeometry(r * 1.18, 0.32, 8), roofMat);
    eave.position.y = fl.y + layout.floorHeight;
    stageGroup.add(eave);

    const tag = fl.isStart
      ? (state.lang === 'zh' ? `${fl.label} 起点` : `${fl.label} Start`)
      : fl.isEnd
        ? (state.lang === 'zh' ? `${fl.label} 终点` : `${fl.label} Goal`)
        : fl.label;
    const fBadge = createBadgeSprite(tag, {
      lit: fl.isStart || fl.isEnd,
      accent: fl.isStart ? 'rgba(21, 128, 61, 0.92)' : fl.isEnd ? 'rgba(185, 28, 28, 0.92)' : null,
    });
    fBadge.position.set(-r - 0.85, fl.y + 0.45, 0.3);
    fBadge.scale.set(1.05, 0.38, 1);
    stageGroup.add(fBadge);
  });

  // Top spire finial
  const spire = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 1.35, 12),
    new THREE.MeshStandardMaterial({ color: 0xf4c44e, metalness: 0.78, roughness: 0.28 })
  );
  spire.position.y = layout.totalFloors * layout.floorHeight + 0.75;
  stageGroup.add(spire);

  // Interactive climbing flights (3→4, 4→5, 5→6, 6→7, 7→8) on the right side
  layout.flights.forEach((flight) => {
    const xPos = 2.65;
    const root = new THREE.Group();
    root.position.set(xPos, flight.yMid, 0.4);

    // Glowing stair block
    const stairMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.45,
    });
    const stairMesh = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.26, 0.85, 2, 0.04), stairMat);
    stairMesh.rotation.z = 0.32;
    root.add(stairMesh);

    // Hanging mini lantern beside each flight
    const lantern = createLanternAssembly({
      slotIndex: flight.slotIndex,
      labelText: `#${flight.number} (${flight.label})`,
      groundY: -flight.yMid,
      hangY: 0.55,
      scale: 0.62,
    });
    lantern.root.position.set(0.85, 0, 0);
    lantern.worldPos.set(xPos + 0.85, flight.yMid, 0.4);
    root.add(lantern.root);

    stageGroup.add(root);

    const origSetLit = lantern.setLit;
    lantern.setLit = (lit) => {
      origSetLit(lit);
      if (lit) {
        stairMat.color.setHex(0xffc857);
        stairMat.emissive.setHex(0xf97316);
        stairMat.emissiveIntensity = 0.9;
      } else {
        stairMat.color.setHex(0x475569);
        stairMat.emissive.setHex(0x000000);
        stairMat.emissiveIntensity = 0;
      }
    };

    interactiveItems.push(lantern);
  });

  addOverflowRack(stageGroup, new THREE.Vector3(0, 0, 4.5));
  return layout.flights.length;
}

/* Camera Presets per Scene */
function getCameraPreset(stageId) {
  switch (stageId) {
    case 'bridge':
      return { pos: new THREE.Vector3(0, 5.4, 13.8), target: new THREE.Vector3(0, 1.4, 0) };
    case 'lake':
      return { pos: new THREE.Vector3(0, 8.6, 12.2), target: new THREE.Vector3(0, 1.0, 0) };
    case 'saw':
      return { pos: new THREE.Vector3(0, 4.8, 10.6), target: new THREE.Vector3(0, 1.9, 0) };
    case 'stairs':
      return { pos: new THREE.Vector3(1.8, 5.4, 13.6), target: new THREE.Vector3(0.4, 4.1, 0) };
    case 'sandbox':
      return state.sandboxRule === 'ring'
        ? { pos: new THREE.Vector3(1.2, 8.8, 13.2), target: new THREE.Vector3(1.1, 1.0, 0) }
        : { pos: new THREE.Vector3(1.2, 4.9, 15.8), target: new THREE.Vector3(1.4, 1.8, -0.4) };
    case 'street':
    default:
      return { pos: new THREE.Vector3(2.3, 5.1, 19.8), target: new THREE.Vector3(2.5, 1.7, -0.4) };
  }
}

function animateCameraTo(pos, target, immediate = false) {
  if (!camera || !controls) return;
  if (immediate || isSoftwareWebGL) {
    camera.position.copy(pos);
    controls.target.copy(target);
    controls.update();
    camTween.active = false;
    needsRender = true;
    return;
  }
  camTween.active = true;
  camTween.t = 0;
  camTween.fromPos.copy(camera.position);
  camTween.toPos.copy(pos);
  camTween.fromTarget.copy(controls.target);
  camTween.toTarget.copy(target);
  needsRender = true;
}

/* Rebuild Current 3D Stage */
function rebuildCurrentScene({ resetCamera = true } = {}) {
  const cfg = getCurrentConfig();
  state.litMask = new Array(cfg.expected).fill(false);
  if (!webglReady) return;

  clearStageGroup();
  if (cfg.kind === 'bridge') buildBridgeScene(cfg);
  else if (cfg.kind === 'lake') buildLakeScene(cfg);
  else if (cfg.kind === 'saw') buildSawScene(cfg);
  else if (cfg.kind === 'stairs') buildStairsScene(cfg);
  else buildStreetScene(cfg);

  if (resetCamera) {
    const preset = getCameraPreset(state.stageId);
    animateCameraTo(preset.pos, preset.target);
  }
  needsRender = true;
}

/* Apply Lighting & Sky Theme */
function applySceneTheme() {
  if (!webglReady) return;
  const isDark = state.theme === 'dark';
  scene.background = new THREE.Color(isDark ? 0x0b1224 : 0xf1dfc8);
  scene.fog = new THREE.FogExp2(isDark ? 0x0b1224 : 0xf1dfc8, isDark ? 0.017 : 0.012);

  if (hemiLight) {
    hemiLight.color.setHex(isDark ? 0x5c75b0 : 0xfff5e4);
    hemiLight.groundColor.setHex(isDark ? 0x1b1521 : 0xa3856b);
    hemiLight.intensity = isDark ? 0.95 : 1.15;
  }
  if (keyLight) {
    keyLight.color.setHex(isDark ? 0xffd29d : 0xfff1d6);
    keyLight.intensity = isDark ? 1.45 : 1.5;
  }
  if (starsMesh) starsMesh.visible = isDark;
  if (moonMesh) moonMesh.visible = isDark;

  // Refresh lantern glow opacity for theme contrast
  interactiveItems.forEach((it) => it.setLit(it.getLit()));
  needsRender = true;
}

/* Init Three.js Renderer */
function initThree() {
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch {
    noglEl.hidden = false;
    return;
  }

  const gl = renderer.getContext();
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const rendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
  isSoftwareWebGL = /swiftshader|llvmpipe|software|mesa/i.test(rendererStr);

  renderer.setPixelRatio(isSoftwareWebGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  sceneEl.appendChild(renderer.domElement);

  scene = new THREE.Scene();

  camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.2, 120);
  camera.position.set(-1.6, 5.2, 14.5);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.minDistance = 5.5;
  controls.maxDistance = 28;
  controls.addEventListener('start', () => { controlsMoving = true; camTween.active = false; });
  controls.addEventListener('change', () => { needsRender = true; });
  controls.addEventListener('end', () => { controlsMoving = false; });

  if (!isSoftwareWebGL) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;
      pmrem.dispose();
    } catch { /* ignore */ }
  }

  hemiLight = new THREE.HemisphereLight(0x5c75b0, 0x1b1521, 0.65);
  scene.add(hemiLight);

  keyLight = new THREE.DirectionalLight(0xffcb8c, 1.15);
  keyLight.position.set(8, 15, 10);
  scene.add(keyLight);

  fillLight = new THREE.DirectionalLight(0x6ea8fe, 0.42);
  fillLight.position.set(-10, 6, -8);
  scene.add(fillLight);

  buildBackdrop();
  stageGroup = new THREE.Group();
  scene.add(stageGroup);

  sparkSystem = createSparkSystem();
  scene.add(sparkSystem);

  webglReady = true;
  applySceneTheme();
  setupPointerPicking();

  window.addEventListener('resize', () => {
    if (!renderer || !camera) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(isSoftwareWebGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    needsRender = true;
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    } else if (!rafId) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(animate);
    }
  });

  lastTime = performance.now();
  rafId = requestAnimationFrame(animate);
}

/* Raycast Direct Click on 3D Lanterns / Saw Cuts / Stair Flights */
function setupPointerPicking() {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downX = 0;
  let downY = 0;

  renderer.domElement.addEventListener('pointerdown', (e) => {
    downX = e.clientX;
    downY = e.clientY;
  });

  renderer.domElement.addEventListener('pointerup', (e) => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(interactiveItems.map((it) => it.hitMesh), false);
    if (!hits.length) return;

    const slotIndex = hits[0].object.userData.slotIndex;
    toggleInteractiveSlot(slotIndex);
  });
}

function toggleInteractiveSlot(slotIndex) {
  const item = interactiveItems.find((it) => it.slotIndex === slotIndex);
  if (!item) return;

  const nextLit = !item.getLit();
  item.setLit(nextLit);
  state.litMask[slotIndex] = nextLit;

  if (nextLit) {
    playLanternChime(slotIndex);
    emitSparks(item.worldPos.x, item.worldPos.y, item.worldPos.z, 12);
  } else {
    playTone(330, 0.12, 'sine', 0.06);
  }

  const cfg = getCurrentConfig();
  const res = evaluateLitMask(state.litMask, cfg.expected);
  const t = I18N[state.lang];
  if (res.allLit) {
    statusText.textContent = t.statusAllLit(cfg.expected);
    if (state.stageId !== 'sandbox') {
      state.solvedStages.add(state.stageId);
      playSuccessArpeggio();
    }
  } else {
    statusText.textContent = t.statusClickLantern(res.litCount, cfg.expected);
  }
  updateHudAndProgress();
}

/* Main Render Loop */
function animate(now) {
  rafId = requestAnimationFrame(animate);
  if (document.hidden || !webglReady) return;

  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;
  elapsed += dt;

  // Smooth camera tween
  if (camTween.active) {
    camTween.t = Math.min(1, camTween.t + dt / camTween.duration);
    const k = 1 - Math.pow(1 - camTween.t, 3);
    camera.position.lerpVectors(camTween.fromPos, camTween.toPos, k);
    controls.target.lerpVectors(camTween.fromTarget, camTween.toTarget, k);
    if (camTween.t >= 1) camTween.active = false;
    needsRender = true;
  }

  // OrbitControls damping only while moving or settling
  if (controlsMoving || camTween.active) {
    controls.update();
    needsRender = true;
  }

  // Spark particles
  if (sparkData && sparkData.active) {
    updateSparks(dt);
  }

  // Software WebGL throttle (~12fps idle breeze) vs full 60fps on GPU
  const hasLit = interactiveItems.some((it) => it.getLit());
  const minInterval = isSoftwareWebGL ? (controlsMoving || camTween.active ? 32 : 90) : 0;
  if (!needsRender && !hasLit && !controlsMoving && !camTween.active) {
    return;
  }
  if (minInterval > 0 && now - lastFrameDraw < minInterval && !controlsMoving) {
    return;
  }

  // Gentle breeze sway on hanging lanterns & tassels
  for (const item of interactiveItems) {
    if (item.swayPivot) {
      item.swayPivot.rotation.z = Math.sin(elapsed * 1.65 + item.basePhase) * 0.045;
      item.swayPivot.rotation.x = Math.cos(elapsed * 1.15 + item.basePhase) * 0.025;
    }
    if (item.tasselPivot) {
      item.tasselPivot.rotation.z = Math.sin(elapsed * 2.5 + item.basePhase + 0.6) * 0.11;
    }
  }

  renderer.render(scene, camera);
  lastFrameDraw = now;
  needsRender = false;
}

/* ======================== GAMEPLAY ACTIONS ======================== */
function applyLitCount(count, overflowCount = 0) {
  const cfg = getCurrentConfig();
  state.litMask = new Array(cfg.expected).fill(false);
  interactiveItems.forEach((item, idx) => {
    const lit = idx < count;
    item.setLit(lit);
    state.litMask[idx] = lit;
    if (lit) {
      emitSparks(item.worldPos.x, item.worldPos.y, item.worldPos.z, 6);
    }
  });
  updateOverflowVisual(overflowCount);
}

function handlePlaceOnScene() {
  const cfg = getCurrentConfig();
  const res = evaluateOrder(cfg.expected, state.orderCount, cfg.intervals);
  state.placed = true;
  state.lastEval = res;

  applyLitCount(res.placedCount, res.overflowCount);

  const t = I18N[state.lang];
  feedbackBox.dataset.tone = res.status;

  if (state.stageId === 'sandbox') {
    const rName = t.ruleNames[cfg.rule];
    if (res.status === 'exact') {
      feedbackText.textContent =
        state.lang === 'zh'
          ? `完全正确！${cfg.intervals} 段间隔在「${rName}」下正好需要 ${cfg.expected} 盏灯笼！`
          : `Spot on! ${cfg.intervals} gaps with “${rName}” needs exactly ${cfg.expected} lanterns!`;
      playSuccessArpeggio();
    } else if (res.status === 'short') {
      feedbackText.textContent =
        state.lang === 'zh'
          ? `还差 ${res.missingCount} 盏！${cfg.intervals} 段间隔在「${rName}」下需要 ${cfg.expected} 盏。`
          : `${res.missingCount} short! ${cfg.intervals} gaps with “${rName}” needs ${cfg.expected}.`;
      playSoftError();
    } else {
      feedbackText.textContent =
        state.lang === 'zh'
          ? `多出 ${res.overflowCount} 盏余货！「${rName}」只需要 ${cfg.expected} 盏。`
          : `${res.overflowCount} extra! “${rName}” needs only ${cfg.expected}.`;
      playSoftError();
    }
  } else {
    const st = t.stages[state.stageId];
    if (res.status === 'exact') {
      feedbackText.textContent = st.exact;
      state.solvedStages.add(state.stageId);
      playSuccessArpeggio();
      nextStageBtn.hidden = false;
    } else if (res.status === 'short') {
      feedbackText.textContent = st.short(state.orderCount, cfg.expected);
      playSoftError();
    } else {
      feedbackText.textContent = st.extra(state.orderCount, cfg.expected);
      playSoftError();
    }
  }

  statusText.textContent = feedbackText.textContent;
  updateHudAndProgress();
}

function selectStage(stageId, { resetCamera = true } = {}) {
  state.stageId = stageId;
  const cfg = getCurrentConfig();
  state.orderCount = cfg.defaultOrder;
  state.placed = false;
  state.lastEval = null;
  nextStageBtn.hidden = true;
  feedbackBox.dataset.tone = 'idle';

  rebuildCurrentScene({ resetCamera });
  updateOverflowVisual(0);
  renderUI();
}

/* ======================== UI RENDERING ======================== */
function updateHudAndProgress() {
  const cfg = getCurrentConfig();
  const t = I18N[state.lang];
  const ruleObj = RULES[cfg.rule] || RULES.both;
  const litCount = state.litMask.filter(Boolean).length;

  hudScene.textContent = t.stageNames[state.stageId];
  hudGaps.textContent = t.hudGapFmt(cfg.intervals, ruleObj.offset);
  hudLit.textContent = `${litCount} / ${cfg.expected}`;
  progressPill.textContent = `${state.solvedStages.size} / 5`;

  stageTabs.querySelectorAll('.stage-tab').forEach((btn) => {
    const id = btn.dataset.stage;
    const isAct = id === state.stageId;
    btn.classList.toggle('is-active', isAct);
    btn.setAttribute('aria-selected', String(isAct));
    btn.classList.toggle('is-solved', state.solvedStages.has(id));
  });
}

function renderUI() {
  const t = I18N[state.lang];
  const cfg = getCurrentConfig();
  const isSandbox = state.stageId === 'sandbox';

  document.title = t.doc;
  document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
  document.documentElement.dataset.theme = state.theme;

  document.querySelectorAll('[data-t]').forEach((el) => {
    const key = el.dataset.t;
    if (typeof t[key] === 'string') el.textContent = t[key];
  });

  demoBtn.querySelector('[data-t="demoStart"]').textContent = state.demoActive ? t.demoStop : t.demoStart;
  demoBtn.classList.toggle('is-active', state.demoActive);
  langBtn.textContent = state.lang === 'zh' ? 'EN' : '中文';
  themeBtn.textContent = state.theme === 'dark' ? '☀️' : '🌙';
  soundBtn.textContent = state.soundOn ? '🔊' : '🔇';
  soundBtn.setAttribute('aria-pressed', String(state.soundOn));

  sandboxBox.hidden = !isSandbox;
  orderValue.textContent = String(state.orderCount);

  if (isSandbox) {
    const rName = t.ruleNames[cfg.rule];
    const rObj = RULES[cfg.rule];
    missionKicker.textContent = t.sandboxKicker;
    missionTitle.textContent = t.sandboxTitle(cfg.intervals, rName);
    missionDesc.textContent = t.sandboxDesc;
    metricLen.textContent = `${cfg.length} m`;
    metricGap.textContent = '10 m';
    metricIntervals.textContent = String(cfg.intervals);
    metricRule.textContent = rName;
    stepperLabel.textContent = t.sandboxStepper;
    orderUnit.textContent = t.sandboxUnit;
    gapSlider.value = String(state.sandboxGaps);
    gapSliderVal.textContent = t.gapUnit(state.sandboxGaps);
    formulaChip.textContent = state.lang === 'zh' ? rObj.formulaZh : rObj.formulaEn;
    rulePills.querySelectorAll('.rule-pill').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.rule === state.sandboxRule);
    });
    if (!state.placed) {
      feedbackText.textContent = t.sandboxDesc;
    }
  } else {
    const st = t.stages[state.stageId];
    missionKicker.textContent = st.kicker;
    missionTitle.textContent = st.title;
    missionDesc.textContent = st.desc;
    metricLen.textContent = st.len;
    metricGap.textContent = st.gap;
    metricIntervals.textContent = String(cfg.intervals);
    metricRule.textContent = st.rule;
    stepperLabel.textContent = st.stepper;
    orderUnit.textContent = st.unit;
    formulaChip.textContent = st.formula;
    if (!state.placed) {
      feedbackText.textContent = st.desc;
      statusText.textContent = t.statusInit;
    }
  }

  if (state.demoActive) {
    renderDemoCard();
  }
  updateHudAndProgress();
}

/* ======================== 5-STEP GUIDED DEMO ======================== */
function clearDemoTimer() {
  if (state.demoTimer) {
    clearTimeout(state.demoTimer);
    state.demoTimer = null;
  }
}

function scheduleDemoAdvance() {
  clearDemoTimer();
  if (!state.demoActive || state.demoPaused) return;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (!state.demoActive || state.demoPaused) return;
      state.demoTimer = setTimeout(() => {
        if (!state.demoActive || state.demoPaused) return;
        if (state.demoStep < 4) {
          goToDemoStep(state.demoStep + 1, { manual: false });
        } else {
          stopDemo();
        }
      }, 7500);
    });
  });
}

function renderDemoCard() {
  const t = I18N[state.lang];
  const step = t.demoSteps[state.demoStep];
  demoBadge.textContent = `${state.demoStep + 1} / 5`;
  demoTitle.textContent = step.title;
  demoWhatText.textContent = step.what;
  demoHowText.textContent = step.how;
  demoPrevBtn.disabled = state.demoStep === 0;
  demoNextBtn.textContent = state.demoStep === 4 ? t.demoDone : t.demoNext;

  const dots = demoProgress.querySelectorAll('i');
  dots.forEach((dot, idx) => {
    dot.classList.toggle('is-done', idx < state.demoStep);
    dot.classList.toggle('is-current', idx === state.demoStep);
  });
}

function goToDemoStep(stepIndex, { manual = false } = {}) {
  state.demoStep = Math.max(0, Math.min(4, stepIndex));
  if (manual) {
    state.demoPaused = true;
    clearDemoTimer();
  }

  if (state.demoStep === 0) {
    selectStage('street', { resetCamera: true });
    state.orderCount = 11;
    applyLitCount(11, 0);
  } else if (state.demoStep === 1) {
    selectStage('bridge', { resetCamera: true });
    state.orderCount = 4;
    applyLitCount(4, 0);
  } else if (state.demoStep === 2) {
    selectStage('lake', { resetCamera: true });
    state.orderCount = 6;
    applyLitCount(6, 0);
  } else if (state.demoStep === 3) {
    selectStage('saw', { resetCamera: true });
    state.orderCount = 4;
    applyLitCount(4, 0);
  } else if (state.demoStep === 4) {
    state.sandboxGaps = 6;
    state.sandboxRule = 'both';
    selectStage('sandbox', { resetCamera: true });
    state.orderCount = 7;
    applyLitCount(7, 0);
  }

  renderDemoCard();
  updateHudAndProgress();
  if (!manual) scheduleDemoAdvance();
}

function startDemo() {
  if (state.demoActive) {
    stopDemo();
    return;
  }
  // Auto-close mobile drawer
  controlPanel.classList.remove('is-open');
  panelToggleBtn.setAttribute('aria-expanded', 'false');

  // Snapshot prior state without touching localStorage
  state.demoSnapshot = {
    stageId: state.stageId,
    orderCount: state.orderCount,
    placed: state.placed,
    litMask: [...state.litMask],
    sandboxGaps: state.sandboxGaps,
    sandboxRule: state.sandboxRule,
    solvedStages: new Set(state.solvedStages),
  };

  state.demoActive = true;
  state.demoPaused = false;
  document.body.classList.add('demo-active');
  demoCard.hidden = false;
  renderUI();
  goToDemoStep(0, { manual: false });
}

function stopDemo() {
  if (!state.demoActive) return;
  clearDemoTimer();
  state.demoActive = false;
  state.demoPaused = false;
  document.body.classList.remove('demo-active');
  demoCard.hidden = true;

  if (state.demoSnapshot) {
    const snap = state.demoSnapshot;
    state.sandboxGaps = snap.sandboxGaps;
    state.sandboxRule = snap.sandboxRule;
    state.solvedStages = snap.solvedStages;
    selectStage(snap.stageId, { resetCamera: true });
    state.orderCount = snap.orderCount;
    state.placed = snap.placed;
    state.litMask = [...snap.litMask];
    interactiveItems.forEach((it, idx) => it.setLit(Boolean(state.litMask[idx])));
    state.demoSnapshot = null;
  }
  renderUI();
}

/* ======================== EVENT BINDINGS ======================== */
stageTabs.addEventListener('click', (e) => {
  const btn = e.target.closest('.stage-tab');
  if (!btn) return;
  if (state.demoActive) stopDemo();
  selectStage(btn.dataset.stage, { resetCamera: true });
});

minusBtn.addEventListener('click', () => {
  const cfg = getCurrentConfig();
  state.orderCount = clampOrder(state.orderCount - 1, cfg.minOrder, cfg.maxOrder);
  orderValue.textContent = String(state.orderCount);
  playTone(440, 0.08, 'sine', 0.05);
});

plusBtn.addEventListener('click', () => {
  const cfg = getCurrentConfig();
  state.orderCount = clampOrder(state.orderCount + 1, cfg.minOrder, cfg.maxOrder);
  orderValue.textContent = String(state.orderCount);
  playTone(554, 0.08, 'sine', 0.05);
});

placeBtn.addEventListener('click', handlePlaceOnScene);

hintBtn.addEventListener('click', () => {
  const t = I18N[state.lang];
  const cfg = getCurrentConfig();
  feedbackBox.dataset.tone = 'idle';
  if (state.stageId === 'sandbox') {
    const rObj = RULES[cfg.rule];
    feedbackText.textContent = state.lang === 'zh'
      ? `提示：${rObj.formulaZh}，所以 ${cfg.intervals} 段间隔需要 ${cfg.expected} 盏。`
      : `Hint: ${rObj.formulaEn}, so ${cfg.intervals} gaps need ${cfg.expected}.`;
  } else {
    feedbackText.textContent = t.stages[state.stageId].hint;
  }
  statusText.textContent = feedbackText.textContent;
});

resetBtn.addEventListener('click', () => {
  const cfg = getCurrentConfig();
  state.orderCount = cfg.defaultOrder;
  state.placed = false;
  state.lastEval = null;
  nextStageBtn.hidden = true;
  feedbackBox.dataset.tone = 'idle';
  applyLitCount(0, 0);
  renderUI();
});

nextStageBtn.addEventListener('click', () => {
  const ids = STAGES.map((s) => s.id);
  const idx = ids.indexOf(state.stageId);
  const nextId = idx >= 0 && idx < ids.length - 1 ? ids[idx + 1] : 'sandbox';
  selectStage(nextId, { resetCamera: true });
});

gapSlider.addEventListener('input', () => {
  state.sandboxGaps = Number(gapSlider.value);
  state.orderCount = computeExpectedCount(state.sandboxRule, state.sandboxGaps);
  state.placed = false;
  rebuildCurrentScene({ resetCamera: false });
  renderUI();
});

rulePills.addEventListener('click', (e) => {
  const btn = e.target.closest('.rule-pill');
  if (!btn) return;
  state.sandboxRule = btn.dataset.rule;
  state.orderCount = computeExpectedCount(state.sandboxRule, state.sandboxGaps);
  state.placed = false;
  rebuildCurrentScene({ resetCamera: true });
  renderUI();
});

resetCamBtn.addEventListener('click', () => {
  const preset = getCameraPreset(state.stageId);
  animateCameraTo(preset.pos, preset.target);
});

demoBtn.addEventListener('click', startDemo);
demoCloseBtn.addEventListener('click', stopDemo);
demoPrevBtn.addEventListener('click', () => goToDemoStep(state.demoStep - 1, { manual: true }));
demoNextBtn.addEventListener('click', () => {
  if (state.demoStep < 4) goToDemoStep(state.demoStep + 1, { manual: true });
  else stopDemo();
});

soundBtn.addEventListener('click', () => {
  state.soundOn = !state.soundOn;
  renderUI();
});

themeBtn.addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  if (window.cool?.preferences?.setTheme) {
    window.cool.preferences.setTheme(state.theme);
  } else {
    try { localStorage.setItem('kidslab.theme', state.theme); } catch { /* ignore */ }
  }
  applySceneTheme();
  rebuildCurrentScene({ resetCamera: false });
  interactiveItems.forEach((it, idx) => it.setLit(Boolean(state.litMask[idx])));
  renderUI();
});

langBtn.addEventListener('click', () => {
  state.lang = state.lang === 'zh' ? 'en' : 'zh';
  if (window.cool?.preferences?.setLang) {
    window.cool.preferences.setLang(state.lang);
  } else {
    try { localStorage.setItem('kidslab.lang', state.lang); } catch { /* ignore */ }
  }
  rebuildCurrentScene({ resetCamera: false });
  interactiveItems.forEach((it, idx) => it.setLit(Boolean(state.litMask[idx])));
  renderUI();
});

panelToggleBtn.addEventListener('click', () => {
  const open = controlPanel.classList.toggle('is-open');
  panelToggleBtn.setAttribute('aria-expanded', String(open));
});

/* ======================== BOOT ======================== */
initThree();
selectStage('street', { resetCamera: true });
// Pre-light 3 welcome lanterns softly on boot so the initial night alley glows warmly
if (webglReady) {
  [0, 5, 10].forEach((idx) => {
    if (interactiveItems[idx]) {
      interactiveItems[idx].setLit(true);
      state.litMask[idx] = true;
    }
  });
  updateHudAndProgress();
}
