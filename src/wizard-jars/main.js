import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import {
  JAR_META,
  CARDS,
  LEVELS,
  SANDBOX_INITIAL,
  SANDBOX_JARS,
  cloneState,
  getLevelById,
  applyCard,
  evaluateScript,
  applySandboxPour,
  applySandboxOp,
  computeLiquidRatio,
  computeJarPositions,
} from './model.mjs';

/* ======================== I18N ======================== */
const I18N = {
  zh: {
    doc: '🫙 巫师的罐子 · KidsLab',
    back: '返回平台',
    title: '巫师的罐子',
    demoStart: '完整演示',
    demoStop: '退出演示',
    controls: '咒语台',
    nogl: '当前环境不支持 WebGL 3D 渲染，仍可通过右侧炼金咒语台编写并施放变量咒语。',
    hudStage: '当前章节',
    hudVars: '罐内变量',
    hudGoal: '目标状态',
    console: '炼金咒语书',
    tabCoins: '金币',
    tabDragon: '驯龙',
    tabSwap: '交换',
    tabAlchemy: '合成',
    tabSandbox: '自由台',
    scriptLabel: '你的咒语脚本（从上到下）',
    paletteLabel: '选择咒语卡',
    cast: '开始施法',
    casting: '施法中…',
    hint: '💡 线索',
    reset: '↺ 重置',
    undo: '↩ 撤销',
    next: '下一本咒语书 →',
    replay: '🧪 进入自由炼金台 →',
    resetCam: '🎥 复位最佳视角',
    demoWhat: '这是什么',
    demoHow: '怎么玩',
    demoPrev: '上一步',
    demoNext: '下一步',
    demoDone: '完成演示',
    sandboxTip: '点击桌面上任意两个 3D 药水瓶即可倾倒赋值（目标 = 来源），或点击下方快捷咒语：',
    traceLabel: '最近施法轨迹',
    traceEmpty: '尚未施法，点击药水瓶或下方咒语开始实验。',
    empty: '空 (∅)',
    slotPlaceholder: (n) => `第 ${n} 行：点击下方咒语卡`,
    statusInit: '按顺序放入咒语卡，再点“开始施法”观察 3D 药水瓶的魔法变化 ✨',
    statusRunning: (line, code, expr, val) => `执行第 ${line} 行：${code}（先算右边 ${expr} = ${val ?? '∅'}）`,
    statusInspect: (name, val) => `变量罐「${name}」当前存放的值是 ${val ?? '空 (∅)'}。赋值会先读旧值再写入新值。`,
    statusSandboxSelect: (name, val) => `已选中来源罐「${name}」（值 = ${val ?? '∅'}），再点另一个 3D 药水瓶即可倾倒赋值！`,
    statusSandboxPour: (target, source, val) => `施法成功：${target} = ${source}（将 ${val ?? '∅'} 装入 ${target} 罐）`,
    jarNames: {
      coins: '金币',
      anger: '怒气',
      red: '红罐',
      blue: '蓝罐',
      temp: '暂存',
      sun: '日辉',
      moon: '月华',
      a: '魔药 A',
      b: '魔药 B',
    },
    codes: {
      add5: '金币 = 金币 + 5',
      set5: '金币 = 5',
      sub5: '金币 = 金币 - 5',
      calm3: '怒气 = 怒气 - 3',
      doubleAnger: '怒气 = 怒气 + 怒气',
      add3: '怒气 = 怒气 + 3',
      set2: '怒气 = 2',
      tempRed: '暂存 = 红罐',
      redBlue: '红罐 = 蓝罐',
      blueTemp: '蓝罐 = 暂存',
      blueRed: '蓝罐 = 红罐',
      sunAddMoon: '日辉 = 日辉 + 月华',
      moonDoubleSun: '月华 = 日辉 + 日辉',
      moonAddSun: '月华 = 月华 + 日辉',
      sunSet10: '日辉 = 10',
    },
    cardMeanings: {
      add5: '读出旧金币，加上 5 再装回金币罐',
      set5: '不管旧值，直接把金币罐换成 5',
      sub5: '从旧金币里减去 5',
      calm3: '让怒气减少 3',
      doubleAnger: '读取两次此刻的怒气并相加',
      add3: '让怒气增加 3',
      set2: '直接把怒气换成 2',
      tempRed: '把红罐的值先备份到空罐',
      redBlue: '把蓝罐的值倒进红罐',
      blueTemp: '把暂存罐的值倒进蓝罐',
      blueRed: '直接把红罐倒进蓝罐（会覆盖！）',
      sunAddMoon: '把日辉与月华相加存进日辉',
      moonDoubleSun: '把此刻的日辉翻倍存进月华',
      moonAddSun: '把月华加上日辉存进月华',
      sunSet10: '直接把日辉设为 10',
    },
    stages: {
      coins: {
        name: '金币补货',
        kicker: '第 1 课 · 先算右边，再存左边',
        title: '给金币罐补货',
        desc: '金币现在是 8。选一句赋值咒语，让金币罐变成 13。',
        goal: '目标：金币 = 13',
        hudGoal: '金币 = 13',
        formula: 'coins = coins + 5 → 先读旧值 8，算 8+5=13，再装回 coins',
        hint: '线索：找一张会“读出旧金币，再多加 5”的咒语卡，不要直接覆盖成 5。',
        success: '魔法生效！8 + 5 = 13。赋值会先计算等号右边，再把新结果装进左边的罐子。',
        failOverwrite: '罐子变成了 5！“金币 = 5”会直接覆盖旧值 8。擦掉这行，换用读取旧值的咒语。',
        failDefault: '结果还没到 13，点脚本行擦掉重写，再试一次！',
      },
      dragon: {
        name: '驯龙时刻',
        kicker: '第 2 课 · 顺序执行改变状态',
        title: '先安抚，再让怒气翻倍',
        desc: '怒气现在是 10。第一行先减 3 到 7，第二行再把此刻的怒气翻倍成 14。',
        goal: '目标：怒气 10 → 7 → 14',
        hudGoal: '10 → 7 → 14',
        formula: '顺序执行：第 2 行读取的是第 1 行更新后的新值 (7 + 7 = 14)',
        hint: '线索：顺序很关键！第一行先放“怒气 = 怒气 - 3”，第二行再放“怒气 = 怒气 + 怒气”。',
        success: '驯龙成功！怒气先从 10 降到 7，下一行再读取新值 7 + 7 = 14。',
        failOrder: '顺序不对！先翻倍会得到 20 再减 3 变成 17。擦掉脚本，先安抚减 3 再翻倍！',
        failDefault: '怒气没有按 10 → 7 → 14 变化，点脚本行修改顺序再试！',
      },
      swap: {
        name: '双罐交换',
        kicker: '第 3 课 · 借用临时变量交换',
        title: '交换红蓝两罐的魔药',
        desc: '红罐是 3，蓝罐是 8。借中间的“暂存”空罐先保存一个旧值，再完成互换。',
        goal: '目标：红罐 = 8，蓝罐 = 3',
        hudGoal: '红=8, 蓝=3',
        formula: '经典三步交换：temp = red → red = blue → blue = temp',
        hint: '线索：第一行必须先把红罐暂存到空罐（暂存 = 红罐），再把蓝罐倒进红罐，最后把暂存倒进蓝罐。',
        success: '完美交换！空罐先护住了红罐的 3，红罐接住 8 后，再把 3 稳稳倒进蓝罐。',
        failLost: '旧值被覆盖丢失了！直接互倒会让两罐变成一样的值。先把红罐存进“暂存”空罐！',
        failDefault: '红蓝两罐还没完成互换，检查三行咒语的先后顺序再试。',
      },
      alchemy: {
        name: '日月合成',
        kicker: '第 4 课 · 双变量联动求值',
        title: '合成双倍日辉月华',
        desc: '日辉是 4，月华是 6。先用两罐之和更新日辉到 10，再让月华等于此刻日辉的两倍（20）。',
        goal: '目标：日辉 = 10，月华 = 20',
        hudGoal: '日=10, 月=20',
        formula: 'sun = sun + moon (4+6=10) → moon = sun + sun (10+10=20)',
        hint: '线索：先执行“日辉 = 日辉 + 月华”算出 10，再执行“月华 = 日辉 + 日辉”得到 20。',
        success: '双变量合成成功！前一行更新后的日辉 (10) 立刻被下一行读取并翻倍成 20。',
        failDefault: '还没合成日辉 10 与月华 20，注意前一行算出的新值会直接影响下一行！',
      },
      sandbox: {
        name: '自由炼金台',
        kicker: '自由探索 · 3D 倾倒实验',
        title: '变量倾倒与赋值沙盒',
        desc: '点击桌上任意两个 3D 药水瓶即可执行「目标 = 来源」倾倒，或用快捷咒语观察状态轨迹。',
        goal: '自由实验 · 观察 RHS → LHS',
        hudGoal: '自由探索',
        formula: '点击来源瓶 → 再点目标瓶 = 触发 3D 倾斜倒水与变量赋值',
      },
    },
    demoSteps: [
      {
        title: '认识变量魔法罐',
        what: '每个带黄铜铭牌的 3D 透明玻璃罐就是一个「变量」，铭牌写着变量名，瓶内发光魔药的高度代表它当前存的数值。',
        how: '拖动画面可 360° 环视炼金工作台，点击任意药水瓶可查看它此刻的数值。',
      },
      {
        title: '先算右边，再存左边',
        what: '执行「金币 = 金币 + 5」时，魔法阵先读取金币罐里的旧值 8，算出 8 + 5 = 13，再把 13 装回金币罐。',
        how: '看右侧脚本如何用一条咒语把金币从 8 补满到 13，而不是像「金币 = 5」那样直接覆盖。',
      },
      {
        title: '顺序决定最终结果',
        what: '脚本从上到下逐行执行，后一行总是读取前一行更新后的最新数值：怒气先从 10 减到 7，再 7 + 7 变成 14。',
        how: '如果把两行咒语颠倒顺序，先翻倍再减 3 会得到 17——顺序在编程里至关重要！',
      },
      {
        title: '借用空罐完成交换',
        what: '直接把蓝罐倒进红罐会覆盖掉红罐原本的 3。借用中间的「暂存」空罐（temp），就能三步无损互换两罐数值。',
        how: '观察 3D 药水瓶依次抬起、倾斜并划出魔法液流弧线完成 temp = red → red = blue → blue = temp。',
      },
      {
        title: '在自由炼金台亲手倾倒',
        what: '自由炼金台提供 A、B 和暂存罐 temp，并实时记录每一次赋值的求值轨迹。',
        how: '点完演示后，点击桌面任意两个 3D 药水瓶即可亲手倾倒赋值，或点击快捷咒语继续探索！',
      },
    ],
  },
  en: {
    doc: "🫙 The Wizard's Jars · KidsLab",
    back: 'Back to platform',
    title: "The Wizard's Jars",
    demoStart: 'Guided Demo',
    demoStop: 'Exit Demo',
    controls: 'Spells',
    nogl: 'WebGL 3D is unavailable here, but you can still build and cast variable spells from the console.',
    hudStage: 'Chapter',
    hudVars: 'Jar Values',
    hudGoal: 'Target',
    console: 'Alchemy Spellbook',
    tabCoins: 'Coins',
    tabDragon: 'Dragon',
    tabSwap: 'Swap',
    tabAlchemy: 'Twin',
    tabSandbox: 'Sandbox',
    scriptLabel: 'Your spell script (top to bottom)',
    paletteLabel: 'Choose spell cards',
    cast: 'Cast Spells',
    casting: 'Casting…',
    hint: '💡 Hint',
    reset: '↺ Reset',
    undo: '↩ Undo',
    next: 'Next Spellbook →',
    replay: '🧪 Enter Sandbox →',
    resetCam: '🎥 Reset Camera',
    demoWhat: 'What is this',
    demoHow: 'How to play',
    demoPrev: 'Prev',
    demoNext: 'Next',
    demoDone: 'Finish',
    sandboxTip: 'Click any two 3D jars on the table to pour & assign (target = source), or tap quick spells below:',
    traceLabel: 'Recent Cast Trace',
    traceEmpty: 'No spells cast yet. Click jars or spell buttons to experiment.',
    empty: 'Empty (∅)',
    slotPlaceholder: (n) => `Line ${n}: pick a spell card below`,
    statusInit: 'Place spell cards in order, then click Cast Spells to watch the 3D jars transform ✨',
    statusRunning: (line, code, expr, val) => `Line ${line}: ${code} (RHS ${expr} = ${val ?? '∅'})`,
    statusInspect: (name, val) => `Variable jar "${name}" currently holds ${val ?? 'Empty (∅)'}. Assignments read old values first.`,
    statusSandboxSelect: (name, val) => `Selected source "${name}" (= ${val ?? '∅'}). Click another 3D jar to pour & assign!`,
    statusSandboxPour: (target, source, val) => `Cast: ${target} = ${source} (stored ${val ?? '∅'} into ${target})`,
    jarNames: {
      coins: 'coins',
      anger: 'anger',
      red: 'red',
      blue: 'blue',
      temp: 'temp',
      sun: 'sun',
      moon: 'moon',
      a: 'jar A',
      b: 'jar B',
    },
    codes: {
      add5: 'coins = coins + 5',
      set5: 'coins = 5',
      sub5: 'coins = coins - 5',
      calm3: 'anger = anger - 3',
      doubleAnger: 'anger = anger + anger',
      add3: 'anger = anger + 3',
      set2: 'anger = 2',
      tempRed: 'temp = red',
      redBlue: 'red = blue',
      blueTemp: 'blue = temp',
      blueRed: 'blue = red',
      sunAddMoon: 'sun = sun + moon',
      moonDoubleSun: 'moon = sun + sun',
      moonAddSun: 'moon = moon + sun',
      sunSet10: 'sun = 10',
    },
    cardMeanings: {
      add5: 'Read old coins, add 5, store back',
      set5: 'Overwrite coins directly with 5',
      sub5: 'Subtract 5 from old coins',
      calm3: 'Reduce anger by 3',
      doubleAnger: 'Read current anger twice & add',
      add3: 'Increase anger by 3',
      set2: 'Overwrite anger directly with 2',
      tempRed: 'Back up red into the empty temp jar',
      redBlue: 'Pour blue value into red',
      blueTemp: 'Pour saved temp value into blue',
      blueRed: 'Pour red into blue (overwrites!)',
      sunAddMoon: 'Add sun + moon and store in sun',
      moonDoubleSun: 'Double current sun and store in moon',
      moonAddSun: 'Add moon + sun and store in moon',
      sunSet10: 'Overwrite sun directly with 10',
    },
    stages: {
      coins: {
        name: 'Refill Coins',
        kicker: 'Lesson 1 · RHS Before LHS',
        title: 'Refill the Coins Jar',
        desc: 'Coins start at 8. Pick one assignment spell to bring the jar to 13.',
        goal: 'Goal: coins = 13',
        hudGoal: 'coins = 13',
        formula: 'coins = coins + 5 → read 8, compute 8+5=13, store into coins',
        hint: 'Hint: choose the card that reads old coins and adds 5 instead of overwriting with 5.',
        success: 'Spell worked! 8 + 5 = 13. Assignment evaluates the right side first, then updates the left jar.',
        failOverwrite: 'The jar became 5! "coins = 5" overwrites the old 8. Remove this line and try reading old coins.',
        failDefault: 'Not 13 yet. Click the slot to clear it and try another spell card.',
      },
      dragon: {
        name: 'Tame Dragon',
        kicker: 'Lesson 2 · Sequential State',
        title: 'Calm First, Then Double',
        desc: 'Anger starts at 10. Subtract 3 to reach 7 on line 1, then double that new value to 14.',
        goal: 'Goal: anger 10 → 7 → 14',
        hudGoal: '10 → 7 → 14',
        formula: 'Order matters: line 2 reads the updated value from line 1 (7 + 7 = 14)',
        hint: 'Hint: put "anger = anger - 3" first, then "anger = anger + anger" second.',
        success: 'Dragon tamed! Anger dropped 10 → 7, then line 2 read 7 + 7 = 14.',
        failOrder: 'Wrong order! Doubling first gives 20, then -3 gives 17. Calm the dragon first!',
        failDefault: 'Anger did not follow 10 → 7 → 14. Click slots to reorder and retry.',
      },
      swap: {
        name: 'Swap Jars',
        kicker: 'Lesson 3 · Temp Variable Swap',
        title: 'Swap Red & Blue Potions',
        desc: 'Red holds 3 and Blue holds 8. Borrow the empty temp jar to save one value before swapping.',
        goal: 'Goal: red = 8, blue = 3',
        hudGoal: 'red=8, blue=3',
        formula: 'Classic 3-step swap: temp = red → red = blue → blue = temp',
        hint: 'Hint: first save red into temp (temp = red), then copy blue into red, then temp into blue.',
        success: 'Swap complete! Temp safeguarded 3 while red received 8, then poured 3 into blue.',
        failLost: 'Value overwritten! Pouring directly loses one value so both jars match. Save red into temp first!',
        failDefault: 'Red and blue are not swapped yet. Check the order of your 3 spell lines.',
      },
      alchemy: {
        name: 'Twin Elixir',
        kicker: 'Lesson 4 · Multi-Variable Math',
        title: 'Synthesize Sun & Moon',
        desc: 'Sun is 4, Moon is 6. Set sun to sun + moon (10), then set moon to double the new sun (20).',
        goal: 'Goal: sun = 10, moon = 20',
        hudGoal: 'sun=10, moon=20',
        formula: 'sun = sun + moon (4+6=10) → moon = sun + sun (10+10=20)',
        hint: 'Hint: run "sun = sun + moon" first to get 10, then "moon = sun + sun" to get 20.',
        success: 'Twin elixir complete! The updated sun (10) immediately fed into the second line to yield 20.',
        failDefault: 'Not sun = 10, moon = 20 yet. Remember line 2 reads line 1’s updated variable!',
      },
      sandbox: {
        name: 'Free Alchemy',
        kicker: 'Sandbox · 3D Pouring Lab',
        title: 'Variable Pouring Sandbox',
        desc: 'Click any two 3D jars on the table to execute target = source, or use quick spells and inspect the trace.',
        goal: 'Free Lab · Explore RHS → LHS',
        hudGoal: 'Free Play',
        formula: 'Click source jar → click target jar = 3D tilt-pour variable assignment',
      },
    },
    demoSteps: [
      {
        title: 'Meet the Variable Jars',
        what: 'Each glass alchemy jar with a brass plaque is a variable. Its glowing potion height shows its live stored value.',
        how: 'Drag to orbit 360° around the workbench, or click any 3D jar to inspect its current value.',
      },
      {
        title: 'Evaluate Right, Store Left',
        what: 'Casting "coins = coins + 5" reads old coins (8), computes 8 + 5 = 13, and stores 13 back into the coins jar.',
        how: 'Watch the script refill coins from 8 to 13 without losing the previous value.',
      },
      {
        title: 'Order Changes Everything',
        what: 'Lines execute top to bottom. Line 2 reads line 1’s new result: anger drops 10 → 7, then 7 + 7 = 14.',
        how: 'Reversing the order would double 10 to 20 and subtract 3 to get 17 instead!',
      },
      {
        title: 'Borrow an Empty Jar to Swap',
        what: 'Pouring blue directly into red overwrites 3. Borrowing the empty temp jar lets us swap both values cleanly in 3 lines.',
        how: 'Watch the 3D jars lift, tilt, and arc glowing elixir across temp = red → red = blue → blue = temp.',
      },
      {
        title: 'Pour Freely in the Sandbox',
        what: 'The Free Alchemy bench gives you jars A, B, and temp with a live execution trace.',
        how: 'After this demo, click any two 3D jars to pour & assign directly, or tap quick spells to experiment!',
      },
    ],
  },
};

/* ======================== State ======================== */
const SAVE_KEY = 'kidslab.wizard-jars.v2';
const state = {
  lang: document.documentElement.lang === 'en' ? 'en' : 'zh',
  theme: document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
  sound: true,
  stageId: 'coins',
  values: cloneState(LEVELS[0].initial),
  script: [],
  completed: new Set(),
  running: false,
  activeLine: -1,
  sandboxState: cloneState(SANDBOX_INITIAL),
  sandboxHistory: [],
  sandboxTrace: [],
  selectedJar: null,
  demoActive: false,
  demoStep: 0,
  demoPaused: false,
  demoTimer: 0,
  demoSnapshot: null,
};

function loadProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
    if (Array.isArray(raw.completed)) {
      raw.completed.forEach((id) => {
        if (LEVELS.some((l) => l.id === id)) state.completed.add(id);
      });
    }
  } catch { /* ignore */ }
}

function saveProgress() {
  if (state.demoActive) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ completed: [...state.completed] }));
  } catch { /* ignore */ }
}

function T() {
  return I18N[state.lang] || I18N.zh;
}

/* ======================== Sound Effects (Web Audio) ======================== */
let audioCtx = null;
function playTone(freq, duration = 0.14, type = 'sine', gainVal = 0.08, delay = 0) {
  if (!state.sound) return;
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
    gain.gain.exponentialRampToValueAtTime(gainVal, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  } catch { /* ignore */ }
}

function playSfx(kind) {
  if (kind === 'pick') {
    playTone(587.3, 0.1, 'triangle', 0.06);
  } else if (kind === 'pour') {
    playTone(392, 0.18, 'sine', 0.07, 0);
    playTone(523.25, 0.22, 'sine', 0.07, 0.08);
    playTone(659.25, 0.25, 'triangle', 0.06, 0.16);
  } else if (kind === 'success') {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playTone(f, 0.28, 'triangle', 0.07, i * 0.07));
  } else if (kind === 'warn') {
    playTone(260, 0.18, 'sawtooth', 0.04, 0);
    playTone(210, 0.22, 'sawtooth', 0.04, 0.1);
  } else if (kind === 'click') {
    playTone(440, 0.08, 'sine', 0.05);
  }
}

/* ======================== DOM Refs ======================== */
const $ = (sel) => document.querySelector(sel);
const el = {
  scene: $('#scene'),
  nogl: $('#nogl'),
  demoBtn: $('#demoBtn'),
  soundBtn: $('#soundBtn'),
  themeBtn: $('#themeBtn'),
  langBtn: $('#langBtn'),
  panelToggleBtn: $('#panelToggleBtn'),
  panel: $('#controlPanel'),
  progressPill: $('#progressPill'),
  stageTabs: $('#stageTabs'),
  hudStage: $('#hudStage'),
  hudVars: $('#hudVars'),
  hudGoal: $('#hudGoal'),
  statusText: $('#statusText'),
  missionKicker: $('#missionKicker'),
  missionTitle: $('#missionTitle'),
  missionDesc: $('#missionDesc'),
  goalChip: $('#goalChip'),
  storyBox: $('#storyBox'),
  sandboxBox: $('#sandboxBox'),
  slotCountChip: $('#slotCountChip'),
  scriptSlots: $('#scriptSlots'),
  spellPalette: $('#spellPalette'),
  castBtn: $('#castBtn'),
  hintBtn: $('#hintBtn'),
  resetBtn: $('#resetBtn'),
  nextStageBtn: $('#nextStageBtn'),
  sandboxSpells: $('#sandboxSpells'),
  sandboxUndoBtn: $('#sandboxUndoBtn'),
  sandboxResetBtn: $('#sandboxResetBtn'),
  traceList: $('#traceList'),
  feedbackBox: $('#feedbackBox'),
  feedbackText: $('#feedbackText'),
  formulaChip: $('#formulaChip'),
  resetCamBtn: $('#resetCamBtn'),
  demoCard: $('#demoCard'),
  demoBadge: $('#demoBadge'),
  demoProgress: $('#demoProgress'),
  demoTitle: $('#demoTitle'),
  demoWhatText: $('#demoWhatText'),
  demoHowText: $('#demoHowText'),
  demoPrevBtn: $('#demoPrevBtn'),
  demoNextBtn: $('#demoNextBtn'),
  demoCloseBtn: $('#demoCloseBtn'),
};

/* ======================== Three.js 3D Alchemy Scene ======================== */
let renderer = null;
let scene = null;
let camera = null;
let controls = null;
let webglReady = false;
let isSoftwareWebGL = false;
let pmremGenerator = null;
let envRT = null;

const benchGroup = new THREE.Group();
const jarsGroup = new THREE.Group();
const fxGroup = new THREE.Group();
const jarActors = new Map(); // id -> { root, flaskGroup, liquidMesh, meniscusMesh, stopper, ringMesh, plaqueMat, plaqueCanvas, bubbles, basePos, currentRatio, targetRatio, value, colorHex }
const candleFlames = [];
let fireflyPoints = null;
let runeCircleMat = null;
let ambientLight = null;
let hemiLight = null;
let keyLight = null;
let fillLight = null;
let candleLightL = null;
let candleLightR = null;

let activePourAnim = null;
let activePulseAnims = [];
let sparkleParticles = [];
let cameraTween = null;

let rafId = 0;
let lastFrameTime = performance.now();
let lastAmbientRender = 0;
let controlsMoving = false;
let needsRender = true;

function getDefaultCameraPose() {
  const isDesktop = window.innerWidth > 900;
  // Frame jars cleanly above the bottom-left demo card and left of the right control panel on desktop
  return {
    pos: new THREE.Vector3(isDesktop ? 1.15 : 0, isDesktop ? 4.45 : 4.2, isDesktop ? 9.6 : 9.8),
    target: new THREE.Vector3(isDesktop ? 1.55 : 0, isDesktop ? 0.48 : 0.42, 0),
  };
}

function createWoodTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#3f2818';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 68; i += 1) {
    const y = (i / 68) * 512;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(28, 16, 8, 0.35)' : 'rgba(112, 74, 42, 0.22)';
    ctx.lineWidth = 2 + (i % 4);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + Math.sin(i) * 8, 340, y - Math.cos(i) * 8, 512, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1.5);
  return tex;
}

function createRuneCircleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);
  const cx = 256;
  const cy = 256;

  ctx.strokeStyle = 'rgba(243, 181, 73, 0.78)';
  ctx.lineWidth = 4;
  [230, 212, 152, 140].forEach((r, idx) => {
    ctx.lineWidth = idx % 2 === 0 ? 3.5 : 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 12 arcane radial ticks & star polygon
  ctx.strokeStyle = 'rgba(196, 161, 255, 0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 152, cy + Math.sin(a) * 152);
    ctx.lineTo(cx + Math.cos(a) * 212, cy + Math.sin(a) * 212);
    ctx.stroke();
  }
  ctx.beginPath();
  for (let i = 0; i <= 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(a) * 140;
    const y = cy + Math.sin(a) * 140;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawJarPlaque(canvas, jarId, value) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const meta = JAR_META[jarId] || JAR_META.coins;
  const name = T().jarNames[jarId] || jarId;
  const valStr = value === null || value === undefined ? '∅' : String(value);

  ctx.clearRect(0, 0, w, h);
  // Dark parchment / obsidian brass plate
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#241b35');
  grad.addColorStop(1, '#140f22');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(6, 6, w - 12, h - 12, 24);
  ctx.fill();

  ctx.strokeStyle = meta.accent;
  ctx.lineWidth = 6;
  ctx.stroke();

  // Variable name on top
  ctx.fillStyle = '#e5dcf5';
  ctx.font = '700 44px "PingFang SC", "Inter", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${meta.icon} ${name}`, w / 2, 64);

  // Value large & glowing
  ctx.fillStyle = value === null || value === undefined ? '#9ca3af' : meta.accent;
  ctx.font = '800 84px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(valStr, w / 2, 150);
}

function createFlaskGeometry() {
  // Smooth alchemy flask profile (radius, y)
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.54, 0.0),
    new THREE.Vector2(0.68, 0.14),
    new THREE.Vector2(0.74, 0.52),
    new THREE.Vector2(0.71, 1.05),
    new THREE.Vector2(0.58, 1.42),
    new THREE.Vector2(0.32, 1.66),
    new THREE.Vector2(0.30, 1.98),
    new THREE.Vector2(0.37, 2.08),
    new THREE.Vector2(0.32, 2.12),
  ];
  return new THREE.LatheGeometry(pts, 32);
}

let sharedFlaskGeo = null;

function createJarActor(jarId, initialVal, pos) {
  const meta = JAR_META[jarId] || JAR_META.coins;
  const root = new THREE.Group();
  root.position.set(pos.x, 0, pos.z);
  root.userData.jarId = jarId;

  // Brass pedestal
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a24c,
    roughness: 0.3,
    metalness: 0.82,
  });
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.04, 0.18, 32), brassMat);
  pedestal.position.y = 0.09;
  pedestal.userData.jarId = jarId;
  root.add(pedestal);

  const velvetPad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.82, 0.85, 0.05, 28),
    new THREE.MeshStandardMaterial({ color: 0x261a3d, roughness: 0.85, metalness: 0.08 }),
  );
  velvetPad.position.y = 0.2;
  root.add(velvetPad);

  // Selection / active arcane ring
  const ringMat = new THREE.MeshBasicMaterial({
    color: meta.color,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
  });
  const ringMesh = new THREE.Mesh(new THREE.RingGeometry(0.98, 1.15, 36), ringMat);
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.025;
  root.add(ringMesh);

  // Front brass nameplate
  const plaqueCanvas = document.createElement('canvas');
  plaqueCanvas.width = 512;
  plaqueCanvas.height = 220;
  drawJarPlaque(plaqueCanvas, jarId, initialVal);
  const plaqueTex = new THREE.CanvasTexture(plaqueCanvas);
  plaqueTex.colorSpace = THREE.SRGBColorSpace;
  const plaqueMat = new THREE.MeshBasicMaterial({ map: plaqueTex, transparent: true });
  const plaqueMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.62), plaqueMat);
  plaqueMesh.position.set(0, 0.42, 1.06);
  plaqueMesh.rotation.x = -0.32;
  plaqueMesh.userData.jarId = jarId;
  root.add(plaqueMesh);

  // Flask assembly (lifts and tilts when pouring!)
  const flaskGroup = new THREE.Group();
  flaskGroup.position.y = 0.22;
  root.add(flaskGroup);

  // Liquid cylinder inside flask
  const liquidGeo = new THREE.CylinderGeometry(0.60, 0.64, 1.38, 28);
  liquidGeo.translate(0, 0.69, 0);
  const liquidMat = new THREE.MeshStandardMaterial({
    color: meta.color,
    emissive: meta.emissive,
    emissiveIntensity: 0.62,
    roughness: 0.2,
    metalness: 0.1,
    transparent: true,
    opacity: 0.9,
  });
  const liquidMesh = new THREE.Mesh(liquidGeo, liquidMat);
  liquidMesh.position.y = 0.06;
  liquidMesh.userData.jarId = jarId;
  flaskGroup.add(liquidMesh);

  // Glowing top meniscus disc
  const meniscusMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.55,
  });
  const meniscusMesh = new THREE.Mesh(new THREE.CircleGeometry(0.58, 28), meniscusMat);
  meniscusMesh.rotation.x = -Math.PI / 2;
  flaskGroup.add(meniscusMesh);

  // Effervescent rising bubbles inside potion
  const bubbles = [];
  const bubbleGeo = new THREE.SphereGeometry(0.045, 10, 10);
  const bubbleMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.62,
  });
  const bubbleCount = isSoftwareWebGL ? 4 : 7;
  for (let i = 0; i < bubbleCount; i += 1) {
    const b = new THREE.Mesh(bubbleGeo, bubbleMat);
    const angle = (i / bubbleCount) * Math.PI * 2;
    const rad = 0.15 + (i % 3) * 0.14;
    b.userData = {
      angle,
      rad,
      speed: 0.35 + (i % 4) * 0.12,
      phase: i * 0.37,
    };
    flaskGroup.add(b);
    bubbles.push(b);
  }

  // Translucent glossy glass flask (NO dual-pass transmission for fast SwiftShader!)
  if (!sharedFlaskGeo) sharedFlaskGeo = createFlaskGeometry();
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdff2ff,
    roughness: 0.1,
    metalness: 0.12,
    clearcoat: 0.85,
    clearcoatRoughness: 0.1,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const glassMesh = new THREE.Mesh(sharedFlaskGeo, glassMat);
  glassMesh.userData.jarId = jarId;
  flaskGroup.add(glassMesh);

  // Brass graduation scale rings on jar body
  const tickMat = new THREE.MeshStandardMaterial({
    color: 0xe6b95c,
    roughness: 0.3,
    metalness: 0.85,
    transparent: true,
    opacity: 0.72,
  });
  [0.38, 0.72, 1.06, 1.38].forEach((yTick) => {
    const r = yTick > 1.2 ? 0.64 : 0.735;
    const tick = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 8, 32, Math.PI * 0.55), tickMat);
    tick.rotation.x = Math.PI / 2;
    tick.rotation.z = Math.PI * 0.22;
    tick.position.y = yTick;
    flaskGroup.add(tick);
  });

  // Brass collar around neck
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.032, 10, 28), brassMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.84;
  flaskGroup.add(collar);

  // Cork stopper with brass finial
  const stopper = new THREE.Group();
  const cork = new THREE.Mesh(
    new THREE.CylinderGeometry(0.27, 0.22, 0.28, 20),
    new THREE.MeshStandardMaterial({ color: 0x9c6b3b, roughness: 0.85 }),
  );
  cork.position.y = 0.1;
  stopper.add(cork);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 14), brassMat);
  finial.position.y = 0.28;
  stopper.add(finial);
  stopper.position.y = 2.0;
  flaskGroup.add(stopper);

  const ratio = computeLiquidRatio(initialVal, meta.max);
  const actor = {
    id: jarId,
    meta,
    root,
    flaskGroup,
    liquidMesh,
    meniscusMesh,
    stopper,
    ringMesh,
    plaqueCanvas,
    plaqueTex,
    bubbles,
    basePos: new THREE.Vector3(pos.x, 0, pos.z),
    currentRatio: ratio,
    targetRatio: ratio,
    value: initialVal,
  };
  applyLiquidVisual(actor, ratio);
  return actor;
}

function applyLiquidVisual(actor, ratio) {
  const visible = ratio > 0.01;
  actor.liquidMesh.visible = visible;
  actor.meniscusMesh.visible = visible;
  if (visible) {
    actor.liquidMesh.scale.set(1, ratio, 1);
    actor.meniscusMesh.position.y = 0.06 + 1.38 * ratio + 0.008;
  }
  actor.bubbles.forEach((b) => {
    b.visible = visible;
  });
}

function buildAlchemyEnvironment() {
  // Deep oak alchemy tabletop
  const woodTex = createWoodTexture();
  const tableMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.62,
    metalness: 0.08,
  });
  const table = new THREE.Mesh(new RoundedBoxGeometry(10.8, 0.48, 5.4, 3, 0.08), tableMat);
  table.position.set(0, -0.24, 0);
  benchGroup.add(table);

  // Brass inlay border trim around table
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a24c, roughness: 0.3, metalness: 0.82 });
  const trimFront = new THREE.Mesh(new THREE.BoxGeometry(10.86, 0.07, 0.08), brassMat);
  trimFront.position.set(0, -0.02, 2.7);
  benchGroup.add(trimFront);

  // Glowing engraved arcane transmutation circle on tabletop
  runeCircleMat = new THREE.MeshBasicMaterial({
    map: createRuneCircleTexture(),
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const runePlane = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), runeCircleMat);
  runePlane.rotation.x = -Math.PI / 2;
  runePlane.position.set(0, 0.012, -0.05);
  benchGroup.add(runePlane);

  // Brass candleholders on left & right back corners
  const waxMat = new THREE.MeshStandardMaterial({ color: 0xf7ebd2, roughness: 0.72 });
  const flameOuterMat = new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.9 });
  const flameCoreMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc });

  [
    { x: -4.25, z: -1.45, h: 0.95 },
    { x: 4.15, z: -1.5, h: 0.82 },
  ].forEach((cfg, idx) => {
    const cg = new THREE.Group();
    cg.position.set(cfg.x, 0, cfg.z);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.12, 20), brassMat);
    base.position.y = 0.06;
    cg.add(base);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.25, 16), brassMat);
    stem.position.y = 0.22;
    cg.add(stem);

    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, cfg.h, 18), waxMat);
    wax.position.y = 0.32 + cfg.h / 2;
    cg.add(wax);

    const flame = new THREE.Group();
    flame.position.y = 0.34 + cfg.h + 0.12;
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 12), flameOuterMat);
    const core = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 10), flameCoreMat);
    core.position.y = -0.04;
    flame.add(outer, core);
    cg.add(flame);
    candleFlames.push({ mesh: flame, phase: idx * 2.1 });
    benchGroup.add(cg);
  });

  // Stack of leather spellbooks on back-left
  const bookColors = [0x581c87, 0x7f1d1d, 0x1e3a5f];
  bookColors.forEach((col, i) => {
    const book = new THREE.Mesh(
      new RoundedBoxGeometry(1.45 - i * 0.08, 0.22, 1.05 - i * 0.06, 2, 0.03),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.72, metalness: 0.12 }),
    );
    book.position.set(-3.9, 0.11 + i * 0.22, 0.95);
    book.rotation.y = 0.28 - i * 0.14;
    benchGroup.add(book);
  });

  // Glowing amethyst crystal cluster on back-right
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xa855f7,
    emissive: 0x4c1d95,
    emissiveIntensity: 0.6,
    roughness: 0.22,
    metalness: 0.25,
  });
  [
    { x: 0, h: 0.72, r: 0.16, rx: 0.1, rz: -0.15 },
    { x: 0.2, h: 0.5, r: 0.12, rx: -0.15, rz: 0.22 },
    { x: -0.18, h: 0.46, r: 0.11, rx: 0.18, rz: -0.25 },
  ].forEach((c) => {
    const shard = new THREE.Mesh(new THREE.ConeGeometry(c.r, c.h, 6), crystalMat);
    shard.position.set(3.85 + c.x, c.h / 2, 1.05);
    shard.rotation.set(c.rx, 0.4, c.rz);
    benchGroup.add(shard);
  });

  // Floating magical fireflies
  const moteCount = isSoftwareWebGL ? 28 : 64;
  const positions = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * 9.5;
    positions[i * 3 + 1] = 0.4 + Math.random() * 3.8;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 4.6;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xf7cf76,
    size: 0.085,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  fireflyPoints = new THREE.Points(moteGeo, moteMat);
  benchGroup.add(fireflyPoints);

  scene.add(benchGroup, jarsGroup, fxGroup);
}

function applyThemeToScene() {
  if (!webglReady || !scene) return;
  const dark = state.theme === 'dark';
  scene.background = new THREE.Color(dark ? 0x0c0a18 : 0xeee4d3);
  scene.fog = new THREE.FogExp2(dark ? 0x0c0a18 : 0xeee4d3, dark ? 0.042 : 0.025);
  if (ambientLight) ambientLight.intensity = dark ? 0.65 : 1.05;
  if (hemiLight) {
    hemiLight.color.setHex(dark ? 0x9fa8ff : 0xfff8eb);
    hemiLight.groundColor.setHex(dark ? 0x261812 : 0x9c7b56);
    hemiLight.intensity = dark ? 0.8 : 1.25;
  }
  if (keyLight) keyLight.intensity = dark ? 1.4 : 1.8;
  if (runeCircleMat) runeCircleMat.opacity = dark ? 0.62 : 0.45;
  needsRender = true;
}

function initThree() {
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch {
    webglReady = false;
    el.nogl.hidden = false;
    return;
  }

  const gl = renderer.getContext();
  const dbg = gl && gl.getExtension('WEBGL_debug_renderer_info');
  const rendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
  isSoftwareWebGL = /swiftshader|llvmpipe|software|mesa offscreen/i.test(rendererStr);

  const dpr = isSoftwareWebGL ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  el.scene.appendChild(renderer.domElement);

  scene = new THREE.Scene();

  if (!isSoftwareWebGL) {
    pmremGenerator = new THREE.PMREMGenerator(renderer);
    envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
  }

  camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 60);
  const pose = getDefaultCameraPose();
  camera.position.copy(pose.pos);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 4.6;
  controls.maxDistance = 13.5;
  controls.maxPolarAngle = Math.PI * 0.46;
  controls.minPolarAngle = 0.28;
  controls.target.copy(pose.target);
  controls.update();

  controls.addEventListener('start', () => {
    controlsMoving = true;
    cameraTween = null;
    needsRender = true;
  });
  controls.addEventListener('end', () => {
    controlsMoving = false;
  });
  controls.addEventListener('change', () => {
    needsRender = true;
  });

  // Lighting (no realtime shadow maps for smooth cross-platform & SwiftShader performance)
  ambientLight = new THREE.AmbientLight(0xd9d2f5, 0.65);
  hemiLight = new THREE.HemisphereLight(0x9fa8ff, 0x261812, 0.8);
  keyLight = new THREE.DirectionalLight(0xfff1d6, 1.4);
  keyLight.position.set(4.5, 8.5, 6.2);
  fillLight = new THREE.DirectionalLight(0x9b7bf7, 0.6);
  fillLight.position.set(-5.5, 4.0, -3.5);
  candleLightL = new THREE.PointLight(0xffad42, 1.6, 8.5, 1.6);
  candleLightL.position.set(-4.2, 1.7, -1.4);
  candleLightR = new THREE.PointLight(0xffad42, 1.4, 8.5, 1.6);
  candleLightR.position.set(4.1, 1.6, -1.45);
  scene.add(ambientLight, hemiLight, keyLight, fillLight, candleLightL, candleLightR);

  buildAlchemyEnvironment();
  webglReady = true;
  applyThemeToScene();

  // Pointer click raycasting on 3D jars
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
    const hits = raycaster.intersectObjects(jarsGroup.children, true);
    const hit = hits.find((h) => h.object.userData?.jarId);
    if (hit) {
      handleJarClick(hit.object.userData.jarId);
    }
  });

  window.addEventListener('resize', () => {
    if (!webglReady) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    needsRender = true;
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    } else {
      lastFrameTime = performance.now();
      needsRender = true;
      if (!rafId) rafId = requestAnimationFrame(animate);
    }
  });

  rafId = requestAnimationFrame(animate);
}

function rebuildJarsForCurrentStage() {
  if (!webglReady) return;
  // Clear old jars
  while (jarsGroup.children.length > 0) {
    jarsGroup.remove(jarsGroup.children[0]);
  }
  jarActors.clear();
  clearFx();

  const isSandbox = state.stageId === 'sandbox';
  const jarIds = isSandbox ? SANDBOX_JARS : getLevelById(state.stageId).jars;
  const values = isSandbox ? state.sandboxState : state.values;
  const positions = computeJarPositions(jarIds);

  positions.forEach((pos) => {
    const actor = createJarActor(pos.id, values[pos.id], pos);
    jarsGroup.add(actor.root);
    jarActors.set(pos.id, actor);
  });
  needsRender = true;
}

function updateJarActorVisual(jarId, newValue, refreshPlaqueOnly = false) {
  const actor = jarActors.get(jarId);
  if (!actor) return;
  actor.value = newValue;
  actor.targetRatio = computeLiquidRatio(newValue, actor.meta.max);
  if (refreshPlaqueOnly) {
    actor.currentRatio = actor.targetRatio;
    applyLiquidVisual(actor, actor.currentRatio);
  }
  drawJarPlaque(actor.plaqueCanvas, jarId, newValue);
  actor.plaqueTex.needsUpdate = true;
  needsRender = true;
}

function refreshAllJarPlaques() {
  jarActors.forEach((actor) => {
    drawJarPlaque(actor.plaqueCanvas, actor.id, actor.value);
    actor.plaqueTex.needsUpdate = true;
  });
  needsRender = true;
}

function clearFx() {
  activePourAnim = null;
  activePulseAnims = [];
  sparkleParticles = [];
  while (fxGroup.children.length > 0) {
    const child = fxGroup.children[0];
    fxGroup.remove(child);
    if (child.geometry) child.geometry.dispose();
    if (child.material) child.material.dispose();
  }
}

function spawnSparkleBurst(worldPos, colorHex, count = 14) {
  if (!webglReady) return;
  const n = isSoftwareWebGL ? Math.min(count, 8) : count;
  const geo = new THREE.OctahedronGeometry(0.065, 0);
  for (let i = 0; i < n; i += 1) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(worldPos);
    const angle = (i / n) * Math.PI * 2 + Math.random() * 0.3;
    const speed = 0.8 + Math.random() * 1.4;
    fxGroup.add(mesh);
    sparkleParticles.push({
      mesh,
      vel: new THREE.Vector3(Math.cos(angle) * speed, 1.4 + Math.random() * 1.4, Math.sin(angle) * speed),
      age: 0,
      life: 0.75 + Math.random() * 0.3,
    });
  }
  needsRender = true;
}

function triggerPourAnimation(sourceId, targetId, colorHex) {
  if (!webglReady) return Promise.resolve();
  const src = jarActors.get(sourceId);
  const dst = jarActors.get(targetId);
  if (!src || !dst) return Promise.resolve();

  return new Promise((resolve) => {
    const dir = Math.sign(dst.basePos.x - src.basePos.x) || 1;
    // Build a smooth quadratic arc for the pouring elixir stream
    const p0 = new THREE.Vector3(src.basePos.x + dir * 0.45, 2.55, src.basePos.z);
    const p1 = new THREE.Vector3((src.basePos.x + dst.basePos.x) * 0.5, 3.15, (src.basePos.z + dst.basePos.z) * 0.5);
    const p2 = new THREE.Vector3(dst.basePos.x, 2.28, dst.basePos.z);
    const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
    const streamGeo = new THREE.TubeGeometry(curve, 24, 0.065, 10, false);
    const streamMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0,
    });
    const streamMesh = new THREE.Mesh(streamGeo, streamMat);
    fxGroup.add(streamMesh);

    activePourAnim = {
      src,
      dst,
      dir,
      streamMesh,
      streamMat,
      colorHex,
      elapsed: 0,
      startTime: performance.now(),
      duration: isSoftwareWebGL ? 0.5 : 0.78,
      burstDone: false,
      resolve,
    };
    needsRender = true;
  });
}

function triggerJarPulse(jarId, colorHex) {
  if (!webglReady) return;
  const actor = jarActors.get(jarId);
  if (!actor) return;
  activePulseAnims.push({ actor, elapsed: 0, duration: 0.65 });
  spawnSparkleBurst(new THREE.Vector3(actor.basePos.x, 2.2, actor.basePos.z), colorHex, 14);
  needsRender = true;
}

function tweenCameraTo(pos, target, duration = 0.65) {
  if (!webglReady || !camera || !controls) return;
  cameraTween = {
    startPos: camera.position.clone(),
    endPos: pos.clone(),
    startTarget: controls.target.clone(),
    endTarget: target.clone(),
    elapsed: 0,
    duration,
  };
  needsRender = true;
}

function animate(now) {
  if (document.hidden) {
    rafId = 0;
    return;
  }
  rafId = requestAnimationFrame(animate);
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
  lastFrameTime = now;

  let anyActive = false;

  // 1. Camera tween
  if (cameraTween) {
    cameraTween.elapsed += dt;
    const t = Math.min(1, cameraTween.elapsed / cameraTween.duration);
    const ease = 1 - (1 - t) ** 3;
    camera.position.lerpVectors(cameraTween.startPos, cameraTween.endPos, ease);
    controls.target.lerpVectors(cameraTween.startTarget, cameraTween.endTarget, ease);
    if (t >= 1) cameraTween = null;
    anyActive = true;
  }

  // 2. OrbitControls damping (only wakes while moving or damping)
  const prevCamPos = camera.position.clone();
  controls.update();
  if (controlsMoving || prevCamPos.distanceToSquared(camera.position) > 1e-7) {
    anyActive = true;
  }

  // 3. Smooth liquid transitions & ring selection states
  jarActors.forEach((actor) => {
    const diff = actor.targetRatio - actor.currentRatio;
    if (Math.abs(diff) > 0.002) {
      actor.currentRatio += diff * Math.min(1, dt * 7.5);
      applyLiquidVisual(actor, actor.currentRatio);
      anyActive = true;
    } else if (actor.currentRatio !== actor.targetRatio) {
      actor.currentRatio = actor.targetRatio;
      applyLiquidVisual(actor, actor.currentRatio);
    }

    const isSelected = state.selectedJar === actor.id;
    actor.ringMesh.material.opacity = isSelected ? 0.85 : 0.28;
    actor.ringMesh.scale.setScalar(isSelected ? 1.12 + Math.sin(now * 0.006) * 0.05 : 1);
  });

  // 4. Active 3D pour animation
  if (activePourAnim) {
    const p = activePourAnim;
    p.elapsed = (now - p.startTime) / 1000;
    const u = Math.min(1, p.elapsed / p.duration);
    // Lift & tilt curve: ramp up 0..0.3, pour 0.3..0.75, return 0.75..1
    let lift = 0;
    let tilt = 0;
    let streamOp = 0;
    if (u < 0.28) {
      const k = u / 0.28;
      lift = Math.sin(k * Math.PI * 0.5);
      tilt = lift;
    } else if (u < 0.76) {
      lift = 1;
      tilt = 1;
      streamOp = 0.88;
      if (!p.burstDone && u > 0.45) {
        p.burstDone = true;
        spawnSparkleBurst(new THREE.Vector3(p.dst.basePos.x, 2.25, p.dst.basePos.z), p.colorHex, 14);
      }
    } else {
      const k = (u - 0.76) / 0.24;
      lift = 1 - k;
      tilt = 1 - k;
      streamOp = (1 - k) * 0.6;
    }
    p.src.flaskGroup.position.set(p.dir * 0.25 * lift, 0.22 + 0.85 * lift, 0);
    p.src.flaskGroup.rotation.z = -p.dir * 0.68 * tilt;
    p.src.stopper.position.y = 2.0 + 0.45 * lift;
    p.dst.stopper.position.y = 2.0 + 0.35 * lift;
    p.streamMat.opacity = streamOp;

    if (u >= 1) {
      p.src.flaskGroup.position.set(0, 0.22, 0);
      p.src.flaskGroup.rotation.z = 0;
      p.src.stopper.position.y = 2.0;
      p.dst.stopper.position.y = 2.0;
      fxGroup.remove(p.streamMesh);
      p.streamMesh.geometry.dispose();
      p.streamMat.dispose();
      const done = p.resolve;
      activePourAnim = null;
      done();
    }
    anyActive = true;
  }

  // 5. Jar pulse animations
  for (let i = activePulseAnims.length - 1; i >= 0; i -= 1) {
    const a = activePulseAnims[i];
    a.elapsed += dt;
    const u = Math.min(1, a.elapsed / a.duration);
    const bounce = Math.sin(u * Math.PI);
    a.actor.flaskGroup.position.y = 0.22 + bounce * 0.32;
    a.actor.stopper.position.y = 2.0 + bounce * 0.35;
    if (u >= 1) {
      a.actor.flaskGroup.position.y = 0.22;
      a.actor.stopper.position.y = 2.0;
      activePulseAnims.splice(i, 1);
    }
    anyActive = true;
  }

  // 6. Sparkle burst particles
  for (let i = sparkleParticles.length - 1; i >= 0; i -= 1) {
    const sp = sparkleParticles[i];
    sp.age += dt;
    sp.mesh.position.addScaledVector(sp.vel, dt);
    sp.vel.y -= 2.8 * dt;
    sp.mesh.rotation.y += 4 * dt;
    const rem = Math.max(0, 1 - sp.age / sp.life);
    sp.mesh.material.opacity = rem;
    sp.mesh.scale.setScalar(0.5 + rem * 0.7);
    if (sp.age >= sp.life) {
      fxGroup.remove(sp.mesh);
      sp.mesh.material.dispose();
      sparkleParticles.splice(i, 1);
    }
    anyActive = true;
  }

  // 7. Gentle ambient candle flicker, bubbles & fireflies (throttled when idle to save CPU)
  const ambientInterval = isSoftwareWebGL ? 140 : 40;
  const shouldTickAmbient = anyActive || needsRender || (now - lastAmbientRender >= ambientInterval);
  if (!shouldTickAmbient) return;
  lastAmbientRender = now;

  const tSec = now * 0.001;
  candleFlames.forEach((cf) => {
    const flick = 1 + Math.sin(tSec * 9 + cf.phase) * 0.09 + Math.cos(tSec * 14 + cf.phase) * 0.05;
    cf.mesh.scale.set(1, flick, 1);
  });
  jarActors.forEach((actor) => {
    if (actor.currentRatio > 0.02) {
      const topY = 0.06 + 1.38 * actor.currentRatio;
      actor.bubbles.forEach((b) => {
        const u = (tSec * b.userData.speed + b.userData.phase) % 1;
        b.position.set(
          Math.cos(b.userData.angle + tSec * 0.6) * b.userData.rad,
          0.1 + u * Math.max(0.08, topY - 0.16),
          Math.sin(b.userData.angle + tSec * 0.6) * b.userData.rad,
        );
      });
    }
  });
  if (fireflyPoints) {
    fireflyPoints.rotation.y = tSec * 0.04;
  }

  renderer.render(scene, camera);
  needsRender = false;
}

/* ======================== Interaction Logic ======================== */
function setFeedback(text, tone = 'idle', formula = null) {
  el.feedbackText.textContent = text;
  el.feedbackBox.dataset.tone = tone;
  if (formula !== null) {
    el.formulaChip.textContent = formula;
  }
}

function setStatus(text) {
  el.statusText.textContent = text;
}

function formatVarsSummary() {
  const isSandbox = state.stageId === 'sandbox';
  const vals = isSandbox ? state.sandboxState : state.values;
  const jars = isSandbox ? SANDBOX_JARS : getLevelById(state.stageId).jars;
  return jars
    .map((id) => `${T().jarNames[id]}=${vals[id] === null || vals[id] === undefined ? '∅' : vals[id]}`)
    .join(' · ');
}

function renderAllUI() {
  const t = T();
  const isSandbox = state.stageId === 'sandbox';
  const stageMeta = t.stages[state.stageId];

  document.title = t.doc;
  el.langBtn.textContent = state.lang === 'zh' ? 'EN' : '中';
  el.themeBtn.textContent = state.theme === 'dark' ? '☀️' : '🌙';
  el.soundBtn.textContent = state.sound ? '🔊' : '🔇';
  el.soundBtn.setAttribute('aria-pressed', String(state.sound));

  // Translate static data-t labels
  document.querySelectorAll('[data-t]').forEach((node) => {
    const key = node.dataset.t;
    if (typeof t[key] === 'string') {
      node.textContent = t[key];
    }
  });

  el.demoBtn.classList.toggle('is-active', state.demoActive);
  el.demoBtn.innerHTML = state.demoActive ? `■ <span>${t.demoStop}</span>` : `▶ <span>${t.demoStart}</span>`;

  el.progressPill.textContent = `${state.completed.size} / ${LEVELS.length}`;
  el.hudStage.textContent = stageMeta.name;
  el.hudVars.textContent = formatVarsSummary();
  el.hudGoal.textContent = stageMeta.hudGoal;

  // Stage tabs
  el.stageTabs.querySelectorAll('.stage-tab').forEach((btn) => {
    const sid = btn.dataset.stage;
    const active = sid === state.stageId;
    btn.classList.toggle('is-active', active);
    btn.classList.toggle('is-done', state.completed.has(sid));
    btn.setAttribute('aria-selected', String(active));
  });

  // Mission box
  el.missionKicker.textContent = stageMeta.kicker;
  el.missionTitle.textContent = stageMeta.title;
  el.missionDesc.textContent = stageMeta.desc;
  el.goalChip.textContent = stageMeta.goal;

  el.storyBox.hidden = isSandbox;
  el.sandboxBox.hidden = !isSandbox;

  if (!isSandbox) {
    renderStoryControls();
  } else {
    renderSandboxControls();
  }
}

function renderStoryControls() {
  const t = T();
  const level = getLevelById(state.stageId);
  el.slotCountChip.textContent = `${state.script.length} / ${level.slots}`;

  // Script slots
  const slotsHtml = [];
  for (let i = 0; i < level.slots; i += 1) {
    const cardId = state.script[i];
    const runningCls = state.activeLine === i ? ' is-running' : '';
    if (cardId) {
      slotsHtml.push(`<button class="script-slot is-filled${runningCls}" type="button" data-slot="${i}">
        <span class="script-slot__num">${i + 1}</span>
        <span class="script-slot__code">${t.codes[cardId]}</span>
        <span class="script-slot__rm">✕</span>
      </button>`);
    } else {
      slotsHtml.push(`<button class="script-slot" type="button" data-slot="${i}" disabled>
        <span class="script-slot__num">${i + 1}</span>
        <span>${t.slotPlaceholder(i + 1)}</span>
      </button>`);
    }
  }
  el.scriptSlots.innerHTML = slotsHtml.join('');
  el.scriptSlots.querySelectorAll('[data-slot]').forEach((btn) => {
    btn.addEventListener('click', () => removeCardFromScript(Number(btn.dataset.slot)));
  });

  // Palette cards
  el.spellPalette.innerHTML = level.cards
    .map((cardId) => {
      const used = state.script.includes(cardId);
      const disabled = used || state.running || state.script.length >= level.slots;
      return `<button class="spell-card" type="button" data-card="${cardId}" ${disabled ? 'disabled' : ''}>
        <code>${t.codes[cardId]}</code>
        <span>${t.cardMeanings[cardId]}</span>
      </button>`;
    })
    .join('');
  el.spellPalette.querySelectorAll('[data-card]').forEach((btn) => {
    btn.addEventListener('click', () => addCardToScript(btn.dataset.card));
  });

  el.castBtn.disabled = state.running || state.script.length !== level.slots;
  el.castBtn.innerHTML = `✨ <span>${state.running ? t.casting : t.cast}</span>`;

  const idx = LEVELS.findIndex((l) => l.id === state.stageId);
  const done = state.completed.has(state.stageId);
  el.nextStageBtn.hidden = !done;
  el.nextStageBtn.textContent = idx < LEVELS.length - 1 ? t.next : t.replay;
}

function renderSandboxControls() {
  const t = T();
  el.sandboxUndoBtn.disabled = state.running || state.sandboxHistory.length === 0;
  if (state.sandboxTrace.length === 0) {
    el.traceList.innerHTML = `<li>${t.traceEmpty}</li>`;
  } else {
    el.traceList.innerHTML = state.sandboxTrace
      .slice(-5)
      .reverse()
      .map((line) => `<li>${line}</li>`)
      .join('');
  }
}

function selectStage(stageId, options = {}) {
  if (state.running && !options.force) return;
  state.stageId = stageId;
  state.activeLine = -1;
  state.selectedJar = null;
  state.script = [];

  if (stageId !== 'sandbox') {
    const lvl = getLevelById(stageId);
    state.values = cloneState(lvl.initial);
  }

  const stageMeta = T().stages[stageId];
  setFeedback(stageMeta.desc, 'idle', stageMeta.formula);
  setStatus(T().statusInit);
  rebuildJarsForCurrentStage();
  renderAllUI();
}

function addCardToScript(cardId) {
  if (state.running || state.stageId === 'sandbox') return;
  const level = getLevelById(state.stageId);
  if (state.script.length >= level.slots || state.script.includes(cardId)) return;
  state.script.push(cardId);
  playSfx('pick');
  window.cool?.track?.('add_variable_spell');
  renderAllUI();
}

function removeCardFromScript(slotIndex) {
  if (state.running || slotIndex >= state.script.length) return;
  state.script.splice(slotIndex, 1);
  playSfx('click');
  window.cool?.track?.('rewrite_variable_spell');
  renderAllUI();
}

function waitMs(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function castCurrentScript(options = {}) {
  if (state.running || state.stageId === 'sandbox') return;
  const level = getLevelById(state.stageId);
  if (state.script.length !== level.slots) return;

  state.running = true;
  state.values = cloneState(level.initial);
  level.jars.forEach((id) => updateJarActorVisual(id, state.values[id], true));
  renderAllUI();

  const evalRes = evaluateScript(state.stageId, state.script);
  const t = T();

  for (let i = 0; i < evalRes.steps.length; i += 1) {
    const step = evalRes.steps[i];
    state.activeLine = i;
    renderAllUI();
    setStatus(t.statusRunning(step.line, t.codes[step.cardId], step.rhsExpr, step.rhsValue));
    playSfx('pour');

    const colorHex = (JAR_META[step.source || step.target] || JAR_META.coins).color;
    if (step.isPour && step.source && step.source !== step.target) {
      const animPromise = triggerPourAnimation(step.source, step.target, colorHex);
      await waitMs(options.fast ? 180 : 320);
      state.values = cloneState(step.after);
      updateJarActorVisual(step.target, state.values[step.target]);
      el.hudVars.textContent = formatVarsSummary();
      await animPromise;
    } else {
      state.values = cloneState(step.after);
      updateJarActorVisual(step.target, state.values[step.target]);
      triggerJarPulse(step.target, colorHex);
      el.hudVars.textContent = formatVarsSummary();
      await waitMs(options.fast ? 260 : 620);
    }
  }

  state.activeLine = -1;
  state.running = false;

  const stageMeta = t.stages[state.stageId];
  if (evalRes.passed) {
    if (!state.demoActive) {
      state.completed.add(state.stageId);
      saveProgress();
    }
    playSfx('success');
    setFeedback(stageMeta.success, 'exact', stageMeta.formula);
    setStatus(stageMeta.success);
    window.cool?.track?.('complete_variable_level');
  } else {
    playSfx('warn');
    let msg = stageMeta.failDefault;
    if (evalRes.failureReason === 'overwrite_literal' && stageMeta.failOverwrite) {
      msg = stageMeta.failOverwrite;
    } else if (evalRes.failureReason === 'wrong_order' && stageMeta.failOrder) {
      msg = stageMeta.failOrder;
    } else if (evalRes.failureReason === 'value_lost' && stageMeta.failLost) {
      msg = stageMeta.failLost;
    }
    setFeedback(msg, 'warn', stageMeta.formula);
    setStatus(msg);
  }
  renderAllUI();
}

async function handleJarClick(jarId) {
  if (state.running) return;
  const t = T();

  if (state.stageId !== 'sandbox') {
    state.selectedJar = state.selectedJar === jarId ? null : jarId;
    playSfx('click');
    const val = state.values[jarId];
    setStatus(t.statusInspect(t.jarNames[jarId], val));
    triggerJarPulse(jarId, (JAR_META[jarId] || JAR_META.coins).color);
    needsRender = true;
    return;
  }

  // Sandbox click-to-pour interaction!
  if (!state.selectedJar) {
    state.selectedJar = jarId;
    playSfx('pick');
    setStatus(t.statusSandboxSelect(t.jarNames[jarId], state.sandboxState[jarId]));
    needsRender = true;
    return;
  }

  if (state.selectedJar === jarId) {
    state.selectedJar = null;
    playSfx('click');
    needsRender = true;
    return;
  }

  const sourceId = state.selectedJar;
  const targetId = jarId;
  state.selectedJar = null;
  await runSandboxPour(sourceId, targetId);
}

async function runSandboxPour(sourceId, targetId) {
  if (state.running) return;
  const res = applySandboxPour(state.sandboxState, sourceId, targetId);
  if (!res.valid) return;

  state.running = true;
  state.sandboxHistory.push(cloneState(state.sandboxState));
  playSfx('pour');

  const colorHex = (JAR_META[sourceId] || JAR_META.a).color;
  const animP = triggerPourAnimation(sourceId, targetId, colorHex);
  await waitMs(280);
  state.sandboxState = cloneState(res.after);
  updateJarActorVisual(targetId, state.sandboxState[targetId]);
  await animP;

  const t = T();
  const sName = t.jarNames[sourceId];
  const tName = t.jarNames[targetId];
  const traceLine = `${tName} = ${sName} → ${res.rhsValue ?? '∅'}`;
  state.sandboxTrace.push(traceLine);
  state.running = false;
  setStatus(t.statusSandboxPour(tName, sName, res.rhsValue));
  setFeedback(t.statusSandboxPour(tName, sName, res.rhsValue), 'exact', traceLine);
  renderAllUI();
}

async function runSandboxOp(opId) {
  if (state.running) return;
  if (opId === 'swapAB') {
    await runSandboxPour('a', 'temp');
    await runSandboxPour('b', 'a');
    await runSandboxPour('temp', 'b');
    return;
  }
  const res = applySandboxOp(state.sandboxState, opId);
  if (!res.valid) return;

  state.running = true;
  state.sandboxHistory.push(cloneState(state.sandboxState));
  playSfx('pour');

  const colorHex = (JAR_META[res.source || res.target] || JAR_META.a).color;
  if (res.isPour && res.source) {
    const animP = triggerPourAnimation(res.source, res.target, colorHex);
    await waitMs(260);
    state.sandboxState = cloneState(res.after);
    updateJarActorVisual(res.target, state.sandboxState[res.target]);
    await animP;
  } else {
    state.sandboxState = cloneState(res.after);
    updateJarActorVisual(res.target, state.sandboxState[res.target]);
    triggerJarPulse(res.target, colorHex);
    await waitMs(320);
  }

  const t = T();
  const targetName = t.jarNames[res.target];
  const traceLine = `${targetName} = ${res.rhsExpr} → ${res.rhsValue ?? '∅'}`;
  state.sandboxTrace.push(traceLine);
  state.running = false;
  setFeedback(traceLine, 'exact', `${targetName} ← ${res.rhsValue ?? '∅'}`);
  setStatus(traceLine);
  renderAllUI();
}

/* ======================== 5-Step Guided Demo ======================== */
function clearDemoTimer() {
  if (state.demoTimer) {
    window.clearTimeout(state.demoTimer);
    state.demoTimer = 0;
  }
}

function scheduleDemoAutoAdvance() {
  clearDemoTimer();
  if (!state.demoActive || state.demoPaused) return;
  // Schedule only after two rAF paints so layout & 3D frame are settled
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (!state.demoActive || state.demoPaused) return;
      state.demoTimer = window.setTimeout(() => {
        if (!state.demoActive || state.demoPaused) return;
        if (state.demoStep < 4) {
          goToDemoStep(state.demoStep + 1, false);
        } else {
          stopDemo();
        }
      }, 7500);
    });
  });
}

function renderDemoCard() {
  const t = T();
  const steps = t.demoSteps;
  const idx = state.demoStep;
  const step = steps[idx];

  el.demoBadge.textContent = `${idx + 1} / ${steps.length}`;
  el.demoTitle.textContent = step.title;
  el.demoWhatText.textContent = step.what;
  el.demoHowText.textContent = step.how;

  el.demoProgress.querySelectorAll('i').forEach((bar, i) => {
    bar.classList.toggle('is-done', i < idx);
    bar.classList.toggle('is-active', i === idx);
  });

  el.demoPrevBtn.disabled = idx === 0;
  el.demoNextBtn.textContent = idx === steps.length - 1 ? t.demoDone : t.demoNext;
}

async function goToDemoStep(stepIndex, isManual = false) {
  clearDemoTimer();
  if (isManual) state.demoPaused = true;
  state.demoStep = Math.max(0, Math.min(4, stepIndex));
  renderDemoCard();

  const pose = getDefaultCameraPose();
  if (state.demoStep === 0) {
    selectStage('coins', { force: true });
    tweenCameraTo(pose.pos, pose.target);
  } else if (state.demoStep === 1) {
    selectStage('coins', { force: true });
    state.script = ['add5'];
    renderAllUI();
    await castCurrentScript({ fast: true });
  } else if (state.demoStep === 2) {
    selectStage('dragon', { force: true });
    state.script = ['calm3', 'doubleAnger'];
    renderAllUI();
    await castCurrentScript({ fast: true });
  } else if (state.demoStep === 3) {
    selectStage('swap', { force: true });
    state.script = ['tempRed', 'redBlue', 'blueTemp'];
    renderAllUI();
    await castCurrentScript({ fast: true });
  } else if (state.demoStep === 4) {
    selectStage('sandbox', { force: true });
    state.sandboxState = cloneState(SANDBOX_INITIAL);
    rebuildJarsForCurrentStage();
    renderAllUI();
    await runSandboxPour('a', 'temp');
  }

  if (state.demoActive && !state.demoPaused) {
    scheduleDemoAutoAdvance();
  }
}

function startDemo() {
  if (state.demoActive) {
    stopDemo();
    return;
  }
  // Auto-close mobile drawer so demo card & 3D scene are unobstructed
  el.panel.classList.remove('is-open');
  el.panelToggleBtn.setAttribute('aria-expanded', 'false');

  state.demoSnapshot = {
    stageId: state.stageId,
    values: cloneState(state.values),
    script: [...state.script],
    sandboxState: cloneState(state.sandboxState),
    sandboxHistory: state.sandboxHistory.map(cloneState),
    sandboxTrace: [...state.sandboxTrace],
  };

  state.demoActive = true;
  state.demoPaused = false;
  document.body.classList.add('demo-open');
  el.demoCard.hidden = false;
  renderAllUI();
  goToDemoStep(0, false);
}

function stopDemo() {
  if (!state.demoActive) return;
  clearDemoTimer();
  state.demoActive = false;
  state.demoPaused = false;
  state.running = false;
  document.body.classList.remove('demo-open');
  el.demoCard.hidden = true;

  if (state.demoSnapshot) {
    const snap = state.demoSnapshot;
    state.stageId = snap.stageId;
    state.values = cloneState(snap.values);
    state.script = [...snap.script];
    state.sandboxState = cloneState(snap.sandboxState);
    state.sandboxHistory = snap.sandboxHistory.map(cloneState);
    state.sandboxTrace = [...snap.sandboxTrace];
    state.demoSnapshot = null;
  }

  const pose = getDefaultCameraPose();
  tweenCameraTo(pose.pos, pose.target);
  rebuildJarsForCurrentStage();
  const stageMeta = T().stages[state.stageId];
  setFeedback(stageMeta.desc, 'idle', stageMeta.formula);
  setStatus(T().statusInit);
  renderAllUI();
}

/* ======================== Event Bindings ======================== */
function bindEvents() {
  // Stage tabs
  el.stageTabs.querySelectorAll('.stage-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.demoActive) stopDemo();
      playSfx('click');
      selectStage(btn.dataset.stage);
    });
  });

  el.castBtn.addEventListener('click', () => castCurrentScript());

  el.hintBtn.addEventListener('click', () => {
    if (state.stageId === 'sandbox') return;
    playSfx('pick');
    const stageMeta = T().stages[state.stageId];
    setFeedback(stageMeta.hint, 'idle', stageMeta.formula);
    setStatus(stageMeta.hint);
  });

  el.resetBtn.addEventListener('click', () => {
    if (state.running) return;
    playSfx('click');
    selectStage(state.stageId);
  });

  el.nextStageBtn.addEventListener('click', () => {
    playSfx('click');
    const idx = LEVELS.findIndex((l) => l.id === state.stageId);
    if (idx >= 0 && idx < LEVELS.length - 1) {
      selectStage(LEVELS[idx + 1].id);
    } else {
      selectStage('sandbox');
    }
  });

  // Sandbox buttons
  el.sandboxSpells.querySelectorAll('[data-op]').forEach((btn) => {
    btn.addEventListener('click', () => runSandboxOp(btn.dataset.op));
  });

  el.sandboxUndoBtn.addEventListener('click', () => {
    if (state.running || state.sandboxHistory.length === 0) return;
    playSfx('click');
    state.sandboxState = state.sandboxHistory.pop();
    state.sandboxTrace.pop();
    SANDBOX_JARS.forEach((id) => updateJarActorVisual(id, state.sandboxState[id]));
    renderAllUI();
  });

  el.sandboxResetBtn.addEventListener('click', () => {
    if (state.running) return;
    playSfx('click');
    state.sandboxState = cloneState(SANDBOX_INITIAL);
    state.sandboxHistory = [];
    state.sandboxTrace = [];
    state.selectedJar = null;
    SANDBOX_JARS.forEach((id) => updateJarActorVisual(id, state.sandboxState[id]));
    renderAllUI();
  });

  el.resetCamBtn.addEventListener('click', () => {
    playSfx('click');
    const pose = getDefaultCameraPose();
    tweenCameraTo(pose.pos, pose.target);
  });

  // Topbar actions
  el.demoBtn.addEventListener('click', () => startDemo());
  el.demoCloseBtn.addEventListener('click', () => stopDemo());
  el.demoPrevBtn.addEventListener('click', () => {
    if (state.demoStep > 0) goToDemoStep(state.demoStep - 1, true);
  });
  el.demoNextBtn.addEventListener('click', () => {
    if (state.demoStep < 4) {
      goToDemoStep(state.demoStep + 1, true);
    } else {
      stopDemo();
    }
  });

  el.soundBtn.addEventListener('click', () => {
    state.sound = !state.sound;
    if (state.sound) playSfx('click');
    renderAllUI();
  });

  el.themeBtn.addEventListener('click', () => {
    const next = state.theme === 'dark' ? 'light' : 'dark';
    if (window.cool?.preferences?.setTheme) {
      window.cool.preferences.setTheme(next);
    } else {
      state.theme = next;
      document.documentElement.dataset.theme = next;
      applyThemeToScene();
      renderAllUI();
    }
  });

  el.langBtn.addEventListener('click', () => {
    const next = state.lang === 'zh' ? 'en' : 'zh';
    if (window.cool?.preferences?.setLang) {
      window.cool.preferences.setLang(next);
    } else {
      state.lang = next;
      document.documentElement.lang = next === 'zh' ? 'zh-CN' : 'en';
      refreshAllJarPlaques();
      if (state.demoActive) renderDemoCard();
      renderAllUI();
    }
  });

  el.panelToggleBtn.addEventListener('click', () => {
    const open = el.panel.classList.toggle('is-open');
    el.panelToggleBtn.setAttribute('aria-expanded', String(open));
  });

  // Bind KidsLab SDK preferences
  if (window.cool?.bindI18n) {
    window.cool.bindI18n(I18N, {
      onChange(ctx) {
        state.lang = ctx.lang === 'en' ? 'en' : 'zh';
        state.theme = ctx.theme === 'light' ? 'light' : 'dark';
        document.documentElement.dataset.theme = state.theme;
        document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
        applyThemeToScene();
        refreshAllJarPlaques();
        if (state.demoActive) renderDemoCard();
        renderAllUI();
      },
    });
  }
}

/* ======================== Bootstrap ======================== */
loadProgress();
initThree();
bindEvents();
selectStage('coins', { force: true });
