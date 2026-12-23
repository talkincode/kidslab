import { createAudio } from './audio.js';
import {
  MAX_CYCLES,
  PROGRAMS,
  addRecord,
  cellKind,
  createMachine,
  decode,
  goalReached,
  isProgram,
  makeRecord,
  nibbles,
  restoreRecords,
  restoreSetup,
  sanitizeInputs,
  snapSpeed,
  step,
} from './model.mjs';
import { createCpuScene } from './scene.js';

const ID = 'cpu-lab';

const I18N = {
  zh: {
    doc: '🖥️ 电脑原理实验室 · KidsLab',
    back: '返回平台',
    title: '电脑原理实验室',
    nogl: '浏览器暂时跑不了 3D 主板，换一个新一点的浏览器再来玩吧。',
    hudPhase: '下一步',
    hudCycles: '指令周期',
    tip0: '按「微步」，看 CPU 先去内存取指令',
    pgAdder: '加法小工厂',
    pgCountdown: '火箭倒计时',
    pgMultiply: '连加乘法器',
    btnMicro: '微步',
    btnInstr: '一条指令',
    btnAuto: '自动运行',
    btnPause: '暂停',
    btnReset: '重置',
    btnClose: '收起',
    btnClear: '清空',
    panelTitle: '实验台',
    labInputs: '内存里的数据',
    labSpeed: '时钟速度',
    spSlow: '🐢 慢慢看',
    spFast: '飞快 ⚡',
    labMem: '内存 16 格',
    lgCode: '指令',
    lgData: '数据',
    logTitle: '实验记录本',
    logEmpty: '程序跑到停机会自动记一条。换个程序或改改数据，再跑一遍比一比。',
    lessonTitle: '观测小问题',
    lessonNote: '真电脑的 CPU 一秒能走几十亿拍，但做的还是同一件事：取指、译码、执行。',
    viewFront: '正面',
    viewOblique: '斜视',
    viewTop: '俯瞰',
    footTip: '拖动转视角 · 滚轮缩放 · 点芯片看它在干什么',
    demoBtn: '完整演示',
    demoStop: '退出演示',
    demoWhat: '这是什么',
    demoPlay: '怎么玩',
    demoPrev: '上一步',
    demoNext: '下一步',
    demoDone: '轮到我来玩',
    demoStepOf: (i, n) => '步骤 ' + i + ' / ' + n,
    demoClose: '结束演示',
    demoSteps: [
      {
        title: '① 认识冯·诺依曼主板',
        what: '这是一台微型电脑：🧠 RAM 内存、🧭 CU 控制单元、💊 ACC 寄存器、🔺 ALU 算术单元、📺 OUT 输出屏，由三条彩色总线连起来——蓝色地址总线、橙色数据总线、紫色控制线。',
        play: '拖动可以转视角，滚轮缩放；演示会自己一步步往下走，也可以点「下一步」翻页，随时点 ✕ 退出。',
      },
      {
        title: '② 内存里装着指令和数据',
        what: '发光的 16 格就是内存。00–04 格存的是「加法小工厂」的指令（LOAD 13、ADD 14、STORE 15、OUT、HALT），13、14 格存着要加的两个数 5 和 3。',
        play: '程序和数据住在同一块内存里——这就是冯·诺依曼结构。记住：CPU 只认地址，按格子编号去取东西。',
      },
      {
        title: '③ 第一步：取指（Fetch）',
        what: 'CPU 的每条指令都分三拍：取指 → 译码 → 执行。取指时，蓝色地址总线告诉内存「我要 00 格」，橙色数据总线把 00 格里的 LOAD 13 送进控制单元的 IR；PC 加 1，指向下一条 01 格。',
        play: '看总线上看不见摸不着的「包裹」怎么飞。以后你自己按「微步」，每按一次就走一拍。',
      },
      {
        title: '④ 译码与执行：把数读进寄存器',
        what: '译码：控制单元读懂 LOAD 13，意思是「把 13 格的数搬进 ACC」，并通过紫色控制线通知内存和 ACC。执行：13 格里的 5 沿数据总线搬进 ACC，8 颗二进制灯珠亮成 0000 0101。',
        play: '盯住 ACC 寄存器的灯珠：右边第 1、3 颗亮，就是二进制的 5。点任意芯片可以看它的详细说明。',
      },
      {
        title: '⑤ ALU 算出 5 + 3 = 8',
        what: '下一条指令是 ADD 14。取指、译码之后执行：ACC 里的 5 和 14 格里的 3 一起送进半透明的 ALU 棱镜，ALU 算出 8，再把结果送回 ACC（0000 1000）。',
        play: 'ALU 只管算，算完交给 ACC 保管。看 ALU 棱镜上显示的算式，和 ACC 灯珠的变化。',
      },
      {
        title: '⑥ 存回内存、输出到屏幕——轮到你动手！',
        what: 'STORE 15 把 ACC 里的 8 写回 15 格（内存被改写了！），OUT 再把 8 送到 OUT 输出屏，最后 HALT 停机。5 + 3 就这样算完了。',
        play: '轮到你：改「数 A / 数 B」再跑一遍；换成「🚀 火箭倒计时」或「✖️ 连加乘法器」，看 PC 怎么跳回去；点任意芯片看原理。每跑完一次会自动记进实验记录本，攒够 3 条不同的记录就解锁「观测小问题」。',
      },
    ],
    musicOn: '关闭背景音乐',
    musicOff: '打开背景音乐',
    sfxOn: '关闭音效',
    sfxOff: '打开音效',
    theme: '切换主题',
    speedLabel: '时钟速度',
    dec: (n) => n + ' 减 1',
    inc: (n) => n + ' 加 1',
    phases: { fetch: '取指', decode: '译码', execute: '执行', halted: '停机' },
    phaseNext: { fetch: '① 取指', decode: '② 译码', execute: '③ 执行', halted: '⏹ 停机' },
    // scene labels
    sRam: 'RAM 内存 · 程序和数据住一起',
    sCu: 'CU 控制单元',
    sReg: 'ACC 累加器（寄存器）',
    sOut: 'OUT 输出屏',
    sAluIdle: '等待计算…',
    sOutEmpty: '还没有输出',
    sPcHint: '下一条在这儿',
    sZHint: '上次结果是 0 吗？',
    sAddrBus: '地址总线 ADDRESS',
    sDataBus: '数据总线 DATA',
    sCtrlBus: '控制线 CONTROL',
    sCuChip: '控制单元',
    // coach lines
    intro: (name) => name + '：按「微步」一步步看，或「自动运行」',
    fetch: (a, text, pc) => '① 取指：按 PC 去 ' + a + ' 号格，取回「' + text + '」放进 IR，PC 变成 ' + pc,
    decode: (m) => '② 译码：CU 看懂了——' + m,
    m: {
      LOAD: (a) => '把 ' + a + ' 号格的数搬进 ACC',
      ADD: (a) => '让 ALU 把 ' + a + ' 号格的数加到 ACC 上',
      SUB: (a) => '让 ALU 从 ACC 里减去 ' + a + ' 号格的数',
      STORE: (a) => '把 ACC 里的数写回 ' + a + ' 号格',
      OUT: () => '把 ACC 里的数送到屏幕',
      JMP: (a) => '下一条改去 ' + a + ' 号格（跳转！）',
      JZ: (a) => '如果 Z 灯亮（上次结果是 0），就跳到 ' + a + ' 号格',
      HALT: () => '程序到头了，准备停机',
    },
    exLOAD: (v, a) => '③ 执行：' + v + ' 从 ' + a + ' 号格搬进了 ACC',
    exALU: (x, op, y, r) => '③ 执行：ALU 算出 ' + x + ' ' + op + ' ' + y + ' = ' + r + '，结果回到 ACC',
    exWrap: (x, op, y, r) => '③ 执行：' + x + ' ' + op + ' ' + y + ' 超出 0–255，8 位只能留下 ' + r,
    exSTORE: (v, a) => '③ 执行：' + v + ' 写进了 ' + a + ' 号格，内存变了！',
    exOUT: (v) => '③ 执行：屏幕亮出 ' + v,
    exJMP: (a) => '③ 执行：PC 改成 ' + a + '——跳回去再来一圈！',
    exJZyes: (a) => '③ 执行：Z 灯亮着，PC 跳到 ' + a,
    exJZno: () => '③ 执行：Z 灯没亮，不跳，接着往下走',
    halted: (c) => '🏁 停机！一共走了 ' + c + ' 个指令周期（' + c * 3 + ' 拍）',
    fault: { 'bad-op': '⚠️ CPU 读到一个看不懂的数，只好停机', 'pc-out': '⚠️ PC 跑出内存了，停机', limit: '⚠️ 转了 ' + MAX_CYCLES + ' 圈还没停，安全刹车' },
    haltedTip: '已经停机啦，按「重置」再跑一遍',
    reset: '内存重新装好了，PC 回到 0',
    inputSet: (a, v) => '数据改好了：' + a + ' 号格现在是 ' + v + '，再跑一遍看看',
    autoOn: '自动运行中，时钟一拍一拍走……',
    autoOff: '暂停了，可以用「微步」慢慢看',
    recorded: '📒 自动记下来了！换个数据或程序再跑一遍',
    duplicate: '这组数据记过啦，改个数字再试',
    cleared: '记录本清空了',
    done: '🎉 记录本里有 3 条不同实验了！打开「观测小问题」想一想',
    nudge: '试试「火箭倒计时」，盯着 PC 怎么跳回前面',
    skip: '⏩ 快进到这一步结束',
    parts: {
      ram: ['🧠 内存 RAM', '16 个小格子，程序（指令）和数据都住在这里，每格存一个 8 位二进制数。CPU 靠「地址」找到格子。'],
      cu: ['🧭 控制单元 CU', '指挥官：PC 记住下一条指令在几号格，IR 放着正在处理的指令；它译码后通过控制线指挥别的部件。'],
      alu: ['🔺 算术逻辑单元 ALU', '只管算：把两个数加起来或减一减，算完把结果交回 ACC。'],
      reg: ['💊 寄存器 ACC', 'CPU 手边的小本本，存着刚搬来或刚算出的数。Z 灯：上次结果是 0 就亮，JZ 靠它决定跳不跳。'],
      out: ['📺 输出屏 OUT', 'OUT 指令把 ACC 里的数送到这里显示，这是电脑把结果告诉人的出口。'],
      clock: ['⏱️ 时钟晶振', '每「滴答」一下，CPU 走一小步：取指、译码或执行。三拍走完一条指令。'],
    },
    live: {
      ram: (pc) => '现在 PC 指着 ' + pc + ' 号格。',
      cu: (pc, ir) => '现在 PC = ' + pc + '，IR = ' + ir + '。',
      alu: (e) => '刚才：' + e,
      aluIdle: '还没算过东西。',
      reg: (acc, bin, z) => 'ACC = ' + acc + '（二进制 ' + bin + '），Z = ' + (z ? 1 : 0) + '。',
      out: (list) => '已输出：' + list,
      outNone: '还没有输出。',
      clock: (t, c) => '已经走了 ' + t + ' 拍，完成 ' + c + ' 条指令。',
    },
    recLine: (icon, name, ins, out, c) => icon + ' ' + name + '　' + ins + ' → ' + out,
    recCycles: (c) => c + ' 个周期',
    q: [
      '火箭倒计时从 3 开始和从 6 开始，总周期差多少？每多数 1 个数，要多走几个周期？',
      '连加乘法器算 3 × 5 和 5 × 3，答案一样，周期一样吗？为什么「加几次」更要紧？',
      '内存里的数 13 写成二进制是 0000 1101，和 HALT 指令长得像。CPU 怎么知道一个格子里装的是指令还是数据？',
    ],
  },
  en: {
    doc: '🖥️ Computer Principles Lab · KidsLab',
    back: 'Back',
    title: 'Computer Principles Lab',
    nogl: 'This browser cannot run the 3D motherboard. Try a newer browser.',
    hudPhase: 'Next',
    hudCycles: 'Cycles',
    tip0: 'Tap “Micro-step” and watch the CPU fetch an instruction',
    pgAdder: 'Adder',
    pgCountdown: 'Countdown',
    pgMultiply: 'Repeat-Add',
    btnMicro: 'Micro-step',
    btnInstr: 'Instruction',
    btnAuto: 'Auto run',
    btnPause: 'Pause',
    btnReset: 'Reset',
    btnClose: 'Hide',
    btnClear: 'Clear',
    panelTitle: 'Lab bench',
    labInputs: 'Data in memory',
    labSpeed: 'Clock speed',
    spSlow: '🐢 Slow',
    spFast: 'Fast ⚡',
    labMem: 'Memory · 16 cells',
    lgCode: 'code',
    lgData: 'data',
    logTitle: 'Lab notebook',
    logEmpty: 'Each run that reaches HALT is saved here. Change the program or the numbers and run again to compare.',
    lessonTitle: 'Things to look for',
    lessonNote: 'A real CPU ticks billions of times a second — but it is still doing the same thing: fetch, decode, execute.',
    viewFront: 'Front',
    viewOblique: 'Angle',
    viewTop: 'Top',
    footTip: 'Drag to orbit · scroll to zoom · tap a chip to see its job',
    demoBtn: 'Guided Demo',
    demoStop: 'Exit Demo',
    demoWhat: 'What it is',
    demoPlay: 'How to play',
    demoPrev: 'Prev',
    demoNext: 'Next',
    demoDone: 'Let me try',
    demoStepOf: (i, n) => 'Step ' + i + ' / ' + n,
    demoClose: 'Close demo',
    demoSteps: [
      {
        title: '① Meet the von Neumann motherboard',
        what: 'This is a tiny computer: 🧠 RAM memory, 🧭 the CU control unit, 💊 the ACC register, 🔺 the ALU arithmetic unit and the 📺 OUT screen, joined by three coloured buses — blue address, orange data and purple control.',
        play: 'Drag to turn the view, scroll to zoom. The demo moves on by itself; you can also tap “Next”, or ✕ to leave at any time.',
      },
      {
        title: '② Memory holds both instructions and data',
        what: 'The 16 glowing cells are memory. Cells 00–04 hold the “Adder” program (LOAD 13, ADD 14, STORE 15, OUT, HALT); cells 13 and 14 hold the two numbers to add, 5 and 3.',
        play: 'Programs and data live in the same memory — that is the von Neumann idea. Remember: the CPU only knows addresses and fetches things by cell number.',
      },
      {
        title: '③ Step one: Fetch',
        what: 'Every instruction takes three ticks: fetch → decode → execute. During fetch the blue address bus tells memory “give me cell 00”, and the orange data bus carries LOAD 13 from cell 00 into the control unit’s IR. PC grows by 1 and points at the next cell, 01.',
        play: 'Watch the little packets fly along the buses. Later, when you tap “Micro-step” yourself, each tap moves one tick.',
      },
      {
        title: '④ Decode and execute: load a number into the register',
        what: 'Decode: the control unit understands LOAD 13 — “copy the number in cell 13 into ACC” — and tells memory and ACC through the purple control lines. Execute: the 5 in cell 13 travels along the data bus into ACC, and its 8 binary lights show 0000 0101.',
        play: 'Look at the ACC lights: the 1st and 3rd from the right are on, which is 5 in binary. Tap any chip to read what it does.',
      },
      {
        title: '⑤ The ALU works out 5 + 3 = 8',
        what: 'The next instruction is ADD 14. After fetch and decode, execute sends the 5 in ACC and the 3 in cell 14 into the see-through ALU prism. The ALU works out 8 and sends the result back to ACC (0000 1000).',
        play: 'The ALU only calculates; ACC keeps the answer. Watch the sum on the ALU prism and how the ACC lights change.',
      },
      {
        title: '⑥ Store it, show it — now it’s your turn!',
        what: 'STORE 15 writes the 8 in ACC back into cell 15 (memory changed!), OUT sends 8 to the OUT screen, and HALT stops the program. That is how 5 + 3 gets computed.',
        play: 'Your turn: change Number A / Number B and run again; switch to “🚀 Countdown” or “✖️ Repeat-Add” and watch PC jump back; tap any chip to learn how it works. Every finished run is saved in the lab notebook — collect 3 different records to unlock “Things to look for”.',
      },
    ],
    musicOn: 'Turn music off',
    musicOff: 'Turn music on',
    sfxOn: 'Turn sound effects off',
    sfxOff: 'Turn sound effects on',
    theme: 'Switch theme',
    speedLabel: 'Clock speed',
    dec: (n) => n + ' minus 1',
    inc: (n) => n + ' plus 1',
    phases: { fetch: 'Fetch', decode: 'Decode', execute: 'Execute', halted: 'Halted' },
    phaseNext: { fetch: '① Fetch', decode: '② Decode', execute: '③ Execute', halted: '⏹ Halted' },
    sRam: 'RAM · programs and data together',
    sCu: 'CU · Control Unit',
    sReg: 'ACC · accumulator register',
    sOut: 'OUT screen',
    sAluIdle: 'waiting to compute…',
    sOutEmpty: 'no output yet',
    sPcHint: 'next one is here',
    sZHint: 'was the last result 0?',
    sAddrBus: 'ADDRESS BUS',
    sDataBus: 'DATA BUS',
    sCtrlBus: 'CONTROL',
    sCuChip: 'CONTROL UNIT',
    intro: (name) => name + ': micro-step through it, or press Auto run',
    fetch: (a, text, pc) => '① Fetch: follow PC to cell ' + a + ', bring “' + text + '” into IR, PC becomes ' + pc,
    decode: (m) => '② Decode: the CU understands — ' + m,
    m: {
      LOAD: (a) => 'copy the number in cell ' + a + ' into ACC',
      ADD: (a) => 'ask the ALU to add cell ' + a + ' to ACC',
      SUB: (a) => 'ask the ALU to take cell ' + a + ' away from ACC',
      STORE: (a) => 'write ACC back into cell ' + a,
      OUT: () => 'send ACC to the screen',
      JMP: (a) => 'go to cell ' + a + ' next (a jump!)',
      JZ: (a) => 'if the Z light is on (last result was 0), jump to cell ' + a,
      HALT: () => 'the program is over — stop',
    },
    exLOAD: (v, a) => '③ Execute: ' + v + ' moved from cell ' + a + ' into ACC',
    exALU: (x, op, y, r) => '③ Execute: the ALU works out ' + x + ' ' + op + ' ' + y + ' = ' + r + ' and puts it in ACC',
    exWrap: (x, op, y, r) => '③ Execute: ' + x + ' ' + op + ' ' + y + ' is outside 0–255, so 8 bits keep only ' + r,
    exSTORE: (v, a) => '③ Execute: ' + v + ' written into cell ' + a + ' — memory changed!',
    exOUT: (v) => '③ Execute: the screen shows ' + v,
    exJMP: (a) => '③ Execute: PC set to ' + a + ' — back round the loop!',
    exJZyes: (a) => '③ Execute: Z is on, so PC jumps to ' + a,
    exJZno: () => '③ Execute: Z is off — no jump, carry on',
    halted: (c) => '🏁 Halted! ' + c + ' instruction cycles (' + c * 3 + ' ticks)',
    fault: { 'bad-op': '⚠️ The CPU read a number it cannot understand and stopped', 'pc-out': '⚠️ PC ran off the end of memory — stopped', limit: '⚠️ Still looping after ' + MAX_CYCLES + ' cycles — safety brake' },
    haltedTip: 'Already halted — press Reset to run again',
    reset: 'Memory reloaded, PC back to 0',
    inputSet: (a, v) => 'Data changed: cell ' + a + ' now holds ' + v + '. Run it again!',
    autoOn: 'Auto running — the clock ticks on…',
    autoOff: 'Paused — micro-step to watch slowly',
    recorded: '📒 Saved to the notebook! Change the data or program and run again',
    duplicate: 'Those numbers are already saved — change one and try again',
    cleared: 'Notebook cleared',
    done: '🎉 Three different runs saved! Open “Things to look for”',
    nudge: 'Try Countdown and watch PC jump back',
    skip: '⏩ Skipped to the end of this step',
    parts: {
      ram: ['🧠 Memory (RAM)', '16 little cells. The program (instructions) and the data live here together, one 8-bit binary number per cell. The CPU finds a cell by its address.'],
      cu: ['🧭 Control Unit (CU)', 'The boss: PC remembers which cell holds the next instruction, IR holds the one being worked on. After decoding it sends control signals to the other parts.'],
      alu: ['🔺 Arithmetic Logic Unit (ALU)', 'The calculator: adds or subtracts two numbers and hands the result back to ACC.'],
      reg: ['💊 Register ACC', 'The CPU’s scratch pad, holding the number it just loaded or worked out. Z light: on when the last result was 0 — JZ uses it to decide.'],
      out: ['📺 Output screen (OUT)', 'The OUT instruction sends ACC here — how the computer tells people the answer.'],
      clock: ['⏱️ Clock crystal', 'Every tick the CPU takes one small step: fetch, decode or execute. Three ticks finish one instruction.'],
    },
    live: {
      ram: (pc) => 'PC points at cell ' + pc + ' now.',
      cu: (pc, ir) => 'PC = ' + pc + ', IR = ' + ir + '.',
      alu: (e) => 'Last sum: ' + e,
      aluIdle: 'Nothing computed yet.',
      reg: (acc, bin, z) => 'ACC = ' + acc + ' (binary ' + bin + '), Z = ' + (z ? 1 : 0) + '.',
      out: (list) => 'Output so far: ' + list,
      outNone: 'No output yet.',
      clock: (t, c) => t + ' ticks so far, ' + c + ' instructions done.',
    },
    recLine: (icon, name, ins, out, c) => icon + ' ' + name + '  ' + ins + ' → ' + out,
    recCycles: (c) => c + ' cycles',
    q: [
      'Countdown from 3 and from 6: how many more cycles does 6 take? How many cycles does each extra number cost?',
      'Repeat-Add: 3 × 5 and 5 × 3 give the same answer. Do they take the same number of cycles? Why does “how many times” matter more?',
      'The number 13 is 0000 1101 in binary — it looks like the HALT instruction. How does the CPU know whether a cell holds an instruction or data?',
    ],
  },
};

let t = (key, ...args) => {
  const v = I18N.zh[key];
  return typeof v === 'function' ? v(...args) : v ?? key;
};
const $ = (id) => document.getElementById(id);
const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const lang = () => (document.documentElement.lang.startsWith('zh') ? 'zh' : 'en');
const T = () => I18N[lang()];

const audio = createAudio('kidslab.' + ID);
const store = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem('kidslab.' + ID + '.' + key)) ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem('kidslab.' + ID + '.' + key, JSON.stringify(value)); } catch { /* private mode */ }
  },
};

const setup = restoreSetup(store.get('setup', null));
const state = {
  program: setup.program,
  inputs: setup.inputs,
  machine: createMachine(setup.program, setup.inputs),
  speed: snapSpeed(store.get('speed', 2)) ?? 2,
  auto: false,
  busy: false,
  focus: null,
  part: null,
};
let records = restoreRecords(store.get('records', []));
let completed = goalReached(records);
let coach = { key: 'tip0', args: [] };
let scene3d = null;
let unlocked = false;
let lessonOpen = false;
let runToken = 0;
let lastInteract = performance.now();
let stepped = false;
let nudged = false;

const panel = $('panel');
const panelBody = $('panelBody');
const panelHandle = $('panelHandle');
const desktop = matchMedia('(min-width: 761px)');
let panelOpen = desktop.matches;

function setCoach(key, ...args) {
  coach = { key, args };
  $('coach').textContent = coachText();
}
function coachText() {
  const { key, args } = coach;
  if (key === 'decode') return T().decode(T().m[args[0]](args[1]));
  if (key === 'fault') return T().fault[args[0]] ?? T().fault['bad-op'];
  return t(key, ...args);
}

// ------------------------------------------------------------ views
function viewOf(m, focus) {
  return {
    program: m.program,
    mem: m.mem.map((value, addr) => {
      const kind = cellKind(m.program, addr);
      return { addr, value, kind, bin: nibbles(value), text: decode(value).text };
    }),
    pc: m.pc,
    irText: m.ir === null ? '—' : decode(m.ir).text,
    irBin: m.ir === null ? '---- ----' : nibbles(m.ir),
    phase: m.phase,
    acc: m.acc,
    accBin: nibbles(m.acc),
    z: m.z,
    alu: m.alu,
    out: m.out.slice(),
    cycle: m.cycle,
    halted: m.halted,
    reason: m.reason,
    focus: focus ?? null,
  };
}
function sceneLabels() {
  const L = T();
  return {
    ram: L.sRam, cu: L.sCu, reg: L.sReg, out: L.sOut, aluIdle: L.sAluIdle, outEmpty: L.sOutEmpty,
    pcHint: L.sPcHint, zHint: L.sZHint, zFlag: 'Z', phases: L.phases,
    addrBus: L.sAddrBus, dataBus: L.sDataBus, ctrlBus: L.sCtrlBus, cuChip: L.sCuChip,
  };
}
function focusOf(event, prev) {
  if (!event) return prev;
  if (event.phase === 'fetch' && event.kind === 'fetch') return { addr: event.addr, mode: 'read' };
  if (event.phase === 'decode') return prev;
  if (['LOAD', 'ADD', 'SUB'].includes(event.kind)) return { addr: event.addr, mode: 'read' };
  if (event.kind === 'STORE') return { addr: event.addr, mode: 'write' };
  return null;
}

// ------------------------------------------------------------ panel & layout
function applyPanel() {
  panel.classList.toggle('is-collapsed', !panelOpen);
  panelBody.hidden = !panelOpen;
  $('panelArrow').textContent = panelOpen ? '▾' : '▸';
  panelHandle.setAttribute('aria-expanded', String(panelOpen));
  updateInset();
}
let mobileReserve = null;
function updateInset() {
  if (!scene3d) return;
  const coachBottom = $('coach').getBoundingClientRect().bottom + 6;
  if (desktop.matches) {
    const viewsTop = document.querySelector('.views').getBoundingClientRect().top;
    scene3d.setInset(panelOpen ? (panel.offsetWidth + 24) / 2 : 0, coachBottom, Math.max(0, innerHeight - viewsTop + 4));
    return;
  }
  if (!panelOpen || !mobileReserve) mobileReserve = { top: coachBottom, bottom: innerHeight - panel.getBoundingClientRect().top + 6 };
  scene3d.setInset(0, mobileReserve.top, mobileReserve.bottom);
}
panelHandle.addEventListener('click', () => {
  panelOpen = !panelOpen;
  audio.click();
  applyPanel();
  if (demoActive) requestAnimationFrame(placeDemoCard);
});
desktop.addEventListener?.('change', () => updateInset());

// ------------------------------------------------------------ render
function renderHud() {
  const m = state.machine;
  $('pcVal').textContent = m.halted ? '—' : String(m.pc);
  $('phaseVal').textContent = T().phaseNext[m.phase] ?? m.phase;
  $('phaseVal').dataset.phase = m.phase;
  $('cycleVal').textContent = String(m.cycle);
}
function renderControls() {
  for (const b of document.querySelectorAll('button[data-program]')) b.setAttribute('aria-pressed', String(b.dataset.program === state.program));
  const halted = state.machine.halted;
  $('microBtn').disabled = halted && !state.busy;
  $('instrBtn').disabled = halted || state.auto;
  $('autoBtn').disabled = halted;
  $('autoBtn').setAttribute('aria-pressed', String(state.auto));
  $('autoText').textContent = t(state.auto ? 'btnPause' : 'btnAuto');
  $('autoIcon').textContent = state.auto ? '⏸' : '⏯';
  $('microBtn').setAttribute('aria-busy', String(state.busy));
  $('speedOut').textContent = String(state.speed);
  $('speedRange').value = String(state.speed);
}
function renderInputs() {
  const p = PROGRAMS[state.program];
  const L = lang();
  $('inputs').innerHTML = p.inputs.map((s) => {
    const v = state.inputs[s.key];
    return '<div class="input" data-key="' + s.key + '">'
      + '<span class="input__label">' + esc(s.label[L]) + ' <small>@' + s.addr + '</small></span>'
      + '<button class="stepper" type="button" data-key="' + s.key + '" data-delta="-1" aria-label="' + esc(t('dec', s.label[L])) + '"' + (v <= s.min ? ' disabled' : '') + '>−</button>'
      + '<b class="input__val" id="in-' + s.key + '">' + v + '</b>'
      + '<button class="stepper" type="button" data-key="' + s.key + '" data-delta="1" aria-label="' + esc(t('inc', s.label[L])) + '"' + (v >= s.max ? ' disabled' : '') + '>+</button>'
      + '<input type="range" min="' + s.min + '" max="' + s.max + '" step="1" value="' + v + '" data-key="' + s.key + '" aria-label="' + esc(s.label[L]) + '" />'
      + '</div>';
  }).join('');
}
function renderMem() {
  const m = state.machine;
  const f = state.focus;
  $('memList').innerHTML = m.mem.map((value, a) => {
    const kind = cellKind(m.program, a);
    const meaning = kind === 'code' ? decode(value).text : kind === 'empty' ? '·' : String(value);
    const cls = 'mem__cell mem__cell--' + kind + (m.pc === a && !m.halted ? ' is-pc' : '') + (f && f.addr === a ? ' is-focus is-' + f.mode : '');
    return '<li class="' + cls + '" data-addr="' + a + '"><span class="mem__addr">' + String(a).padStart(2, '0') + '</span>'
      + '<span class="mem__bin">' + nibbles(value) + '</span><span class="mem__txt">' + esc(meaning) + '</span></li>';
  }).join('');
}
function renderPart() {
  const p = state.part;
  $('partWrap').hidden = !p;
  if (!p) return;
  const L = T();
  const m = state.machine;
  const [title, text] = L.parts[p];
  $('partTitle').textContent = title;
  $('partText').textContent = text;
  let live = '';
  if (p === 'ram') live = L.live.ram(m.pc);
  else if (p === 'cu') live = L.live.cu(m.pc, m.ir === null ? '—' : decode(m.ir).text);
  else if (p === 'alu') live = m.alu ? L.live.alu(m.alu.x + ' ' + m.alu.op + ' ' + m.alu.y + ' = ' + m.alu.r) : L.live.aluIdle;
  else if (p === 'reg') live = L.live.reg(m.acc, nibbles(m.acc), m.z);
  else if (p === 'out') live = m.out.length ? L.live.out(m.out.join(', ')) : L.live.outNone;
  else if (p === 'clock') live = L.live.clock(m.ticks, m.cycle);
  $('partLive').textContent = live;
}
function recInputs(r) {
  const p = PROGRAMS[r.program];
  if (r.program === 'adder') return r.inputs.a + ' + ' + r.inputs.b;
  if (r.program === 'multiply') return r.inputs.a + ' × ' + r.inputs.b;
  return p.inputs.map((s) => s.label[lang()] + ' ' + r.inputs[s.key]).join(' ');
}
function renderLog() {
  $('logEmpty').hidden = records.length > 0;
  $('logList').hidden = records.length === 0;
  $('clearBtn').hidden = records.length === 0;
  const L = lang();
  $('logList').innerHTML = records.slice().reverse().map((r) => {
    const p = PROGRAMS[r.program];
    return '<li data-program="' + r.program + '"><p class="log__line">' + esc(t('recLine', p.icon, p.name[L], recInputs(r), r.out.join(' '), r.cycles)) + '</p>'
      + '<p class="log__meta"><span>⏱ ' + esc(t('recCycles', r.cycles)) + '</span><span>🕹 ' + r.cycles * 3 + '</span></p></li>';
  }).join('');
}
function renderLesson() {
  const qs = t('q');
  ['lesson1', 'lesson2', 'lesson3'].forEach((id, i) => { $(id).textContent = '🔎 ' + qs[i]; });
  $('lessonWrap').hidden = !goalReached(records);
  $('lessonBody').hidden = !lessonOpen;
  $('lessonArrow').textContent = lessonOpen ? '▾' : '▸';
  $('lessonBtn').setAttribute('aria-expanded', String(lessonOpen));
}
function renderAll() {
  renderHud();
  renderControls();
  renderMem();
  renderPart();
  renderLog();
  renderLesson();
}
function renderChrome() {
  document.title = t('doc');
  $('langBtn').textContent = lang() === 'zh' ? 'EN' : '中';
  $('themeBtn').textContent = document.documentElement.dataset.theme === 'light' ? '🌙' : '☀️';
  $('themeBtn').setAttribute('aria-label', t('theme'));
  $('musicBtn').textContent = audio.musicOn ? '♫' : '♪';
  $('musicBtn').setAttribute('aria-pressed', String(audio.musicOn));
  $('musicBtn').setAttribute('aria-label', t(audio.musicOn ? 'musicOn' : 'musicOff'));
  $('soundBtn').textContent = audio.sfxOn ? '🔊' : '🔇';
  $('soundBtn').setAttribute('aria-pressed', String(audio.sfxOn));
  $('soundBtn').setAttribute('aria-label', t(audio.sfxOn ? 'sfxOn' : 'sfxOff'));
  $('speedRange').setAttribute('aria-label', t('speedLabel'));
  for (const b of document.querySelectorAll('[data-view]')) b.setAttribute('aria-label', b.textContent.trim());
  $('coach').textContent = coachText();
  renderInputs();
  renderAll();
  scene3d?.setLabels(sceneLabels());
  scene3d?.setMachine(viewOf(state.machine, state.focus));
  renderDemoCard();
  requestAnimationFrame(updateInset);
}


// ------------------------------------------------------------ guided demo
// Six steps that replay the adder (5 + 3) on the 3D board. Each step owns a
// target micro-step count; moving between steps replays the real CPU forward
// (animated) or rewinds to the exact snapshot (backwards), so the board always
// shows the true machine state for that step.
const DEMO_STEPS = [
  { ticks: 0, view: 'oblique', part: null },
  { ticks: 0, view: 'top', part: 'ram' },
  { ticks: 1, view: 'front', part: 'cu' },   // fetch LOAD 13
  { ticks: 3, view: 'front', part: 'reg' },  // decode + execute LOAD 13 → ACC = 5
  { ticks: 6, view: 'oblique', part: 'alu' }, // LOAD done… ADD 14 executed → ACC = 8
  { ticks: 15, view: 'front', part: 'out' }, // STORE 15, OUT, HALT
];
const DEMO_INPUTS = { a: 5, b: 3 };
const DEMO_HOLD_MS = 6500; // reading time after a step settles, before auto-advance
let demoActive = false;
let demoStep = 0;
let demoToken = 0;
let demoSaved = null;
let demoHoldTimer = 0;
let demoTicks = 0; // micro-steps the demo itself has reached
let demoManual = false; // once the child flips a step by hand, auto-advance stays off

function demoSnapshot(ticks) {
  let m = createMachine('adder', DEMO_INPUTS);
  let focus = null;
  for (let i = 0; i < ticks && !m.halted; i += 1) {
    const r = step(m);
    focus = focusOf(r.event, focus);
    m = r.machine;
  }
  return { machine: m, focus };
}

function renderDemoCard() {
  const card = $('demoCard');
  const btn = $('demoBtn');
  btn.setAttribute('aria-pressed', String(demoActive));
  btn.innerHTML = (demoActive ? '⏹ ' : '▶ ') + '<span>' + t(demoActive ? 'demoStop' : 'demoBtn') + '</span>';
  card.hidden = !demoActive;
  document.body.classList.toggle('is-demo', demoActive);
  if (!demoActive) { card.style.removeProperty('--demo-bottom'); card.style.removeProperty('max-height'); return; }
  placeDemoCard();
  const steps = T().demoSteps;
  const cur = steps[demoStep];
  $('demoBadge').textContent = T().demoStepOf(demoStep + 1, steps.length);
  $('demoTitle').textContent = cur.title;
  $('demoWhatText').textContent = cur.what;
  $('demoPlayText').textContent = cur.play;
  $('demoCloseBtn').setAttribute('aria-label', t('demoClose'));
  $('demoPrevBtn').textContent = t('demoPrev');
  $('demoPrevBtn').disabled = demoStep === 0;
  $('demoNextBtn').textContent = t(demoStep === steps.length - 1 ? 'demoDone' : 'demoNext');
  $('demoSteps').innerHTML = steps.map((_, i) =>
    '<li class="' + (i < demoStep ? 'is-done' : i === demoStep ? 'is-now' : '') + '"></li>'
  ).join('');
}

// On phones the lab bench is a bottom drawer whose height changes when folded;
// keep the card just above it.
function placeDemoCard() {
  if (desktop.matches) return;
  const top = panel.getBoundingClientRect().top;
  const card = $('demoCard');
  card.style.setProperty('--demo-bottom', Math.max(12, Math.round(innerHeight - top + 10)) + 'px');
  // an opened drawer leaves little room: let the card scroll instead of sliding under the top bar
  const room = Math.round(top - 10 - ($('.bar')?.getBoundingClientRect().bottom ?? 56) - 8);
  card.style.maxHeight = Math.max(150, room) + 'px';
}

function clearDemoHold() {
  if (demoHoldTimer) { clearTimeout(demoHoldTimer); demoHoldTimer = 0; }
}

function scheduleDemoHold(token) {
  clearDemoHold();
  if (!demoActive || demoManual || demoStep >= DEMO_STEPS.length - 1) return;
  demoHoldTimer = setTimeout(() => {
    demoHoldTimer = 0;
    if (demoActive && token === demoToken) applyDemoStep(demoStep + 1);
  }, DEMO_HOLD_MS);
}

function showDemoMachine(snap) {
  runToken += 1;
  state.auto = false;
  scene3d?.skip();
  state.busy = false;
  state.machine = snap.machine;
  state.focus = snap.focus;
  renderAll();
  scene3d?.setMachine(viewOf(state.machine, state.focus));
}

async function applyDemoStep(idx) {
  if (!demoActive) return;
  const next = Math.max(0, Math.min(DEMO_STEPS.length - 1, idx));
  const token = ++demoToken;
  clearDemoHold();
  demoStep = next;
  const spec = DEMO_STEPS[next];
  renderDemoCard();

  // forward replay animates; going back (or restarting) snaps to the snapshot
  const forward = spec.ticks > demoTicks;
  if (!forward) showDemoMachine(demoSnapshot(spec.ticks));
  demoTicks = spec.ticks;
  scene3d?.setView(spec.view);
  scene3d?.setSelected(spec.part ?? state.part);

  while (demoActive && token === demoToken && state.machine.ticks < spec.ticks && !state.machine.halted) {
    if (state.busy) { await wait(40); continue; }
    const ok = await microStep();
    if (!ok) break;
    if (token !== demoToken) return;
    await wait(260);
  }
  if (!demoActive || token !== demoToken) return;
  scheduleDemoHold(token);
}

function startDemo() {
  unlockAll();
  audio.click();
  if (state.auto) stopAuto();
  demoSaved = { program: state.program, inputs: { ...state.inputs } };
  demoActive = true;
  demoTicks = 0;
  demoManual = false;
  state.program = 'adder';
  state.inputs = { ...DEMO_INPUTS };
  renderInputs();
  showPart(null);
  showDemoMachine(demoSnapshot(0));
  applyDemoStep(0);
  window.cool?.track?.('demo-start');
}

// reason: 'user' keeps whatever the board shows; otherwise the child's own setup comes back.
function stopDemo() {
  if (!demoActive) return;
  demoActive = false;
  demoToken += 1;
  clearDemoHold();
  renderDemoCard();
  scene3d?.setSelected(state.part);
}

function exitDemoToSaved() {
  if (!demoActive) return;
  const saved = demoSaved;
  stopDemo();
  if (saved) {
    state.program = saved.program;
    state.inputs = { ...saved.inputs };
    renderInputs();
  }
  resetMachine('tip0');
}

// the child touched a run control: hand over exactly where the demo is
function takeOverDemo() {
  if (!demoActive) return;
  stopDemo();
  // keep the demo's adder on the board, but don't overwrite the child's saved setup
  persist();
}

$('demoBtn').addEventListener('click', () => {
  if (demoActive) { audio.click(); exitDemoToSaved(); } else startDemo();
});
$('demoCloseBtn').addEventListener('click', () => { audio.click(); exitDemoToSaved(); });
$('demoPrevBtn').addEventListener('click', () => {
  if (!demoActive || demoStep === 0) return;
  audio.click();
  demoManual = true;
  applyDemoStep(demoStep - 1);
});
$('demoNextBtn').addEventListener('click', () => {
  if (!demoActive) return;
  audio.click();
  demoManual = true;
  if (demoStep >= DEMO_STEPS.length - 1) exitDemoToSaved();
  else applyDemoStep(demoStep + 1);
});
addEventListener('resize', () => { if (demoActive) placeDemoCard(); });

// ------------------------------------------------------------ actions
async function unlockAll() {
  if (unlocked) return;
  unlocked = true;
  window.cool?.stage?.('observe');
  await audio.unlock();
}
const touch = () => { lastInteract = performance.now(); unlockAll(); };
const persist = () => store.set('setup', { program: state.program, inputs: state.inputs });

function soundFor(event) {
  if (!event) return;
  audio.tick(event.phase);
  if (event.kind === 'ADD' || event.kind === 'SUB') setTimeout(() => audio.alu(), 250);
  if (event.kind === 'OUT') setTimeout(() => audio.screen(), 250);
  if ((event.kind === 'JMP' || event.kind === 'JZ') && event.jumped) audio.jump();
}

function coachFor(event, m) {
  if (!event) return;
  if (event.kind === 'fault') { setCoach('fault', event.reason); return; }
  if (event.phase === 'fetch') { setCoach('fetch', event.addr, event.value === undefined ? '' : decode(event.value).text, event.pcAfter); return; }
  if (event.phase === 'decode') { setCoach('decode', event.op, event.addr); return; }
  switch (event.kind) {
    case 'LOAD': setCoach('exLOAD', event.value, event.addr); break;
    case 'ADD': case 'SUB': setCoach(m.alu?.wrapped ? 'exWrap' : 'exALU', event.x, m.alu.op, event.y, event.value); break;
    case 'STORE': setCoach('exSTORE', event.value, event.addr); break;
    case 'OUT': setCoach('exOUT', event.value); break;
    case 'JMP': setCoach('exJMP', event.addr); break;
    case 'JZ': if (event.jumped) setCoach('exJZyes', event.addr); else setCoach('exJZno'); break;
    default: break;
  }
}

// One micro-step with its animation. Resolves false when the run was reset meanwhile.
async function microStep() {
  const token = runToken;
  const before = state.machine;
  if (before.halted) return false;
  const { machine: next, event } = step(before);
  const focus = focusOf(event, state.focus);
  state.busy = true;
  stepped = true;
  renderControls();
  coachFor(event, next);
  soundFor(event);
  if (scene3d) await scene3d.play(event, viewOf(next, focus));
  if (token !== runToken) return false;
  state.machine = next;
  state.focus = focus;
  state.busy = false;
  if (next.halted && !demoActive) onHalt(next, event); // the guided demo never writes the notebook
  renderAll();
  return true;
}

function onHalt(m, event) {
  state.auto = false;
  if (m.reason !== 'halt') { audio.nope(); setCoach('fault', m.reason); return; }
  audio.halt();
  window.cool?.track?.('halt', { program: m.program, cycles: m.cycle });
  const res = addRecord(records, makeRecord(m));
  if (!res.ok) { setCoach('halted', m.cycle); return; }
  records = res.records;
  store.set('records', records);
  setTimeout(() => audio.record(), 420);
  scene3d?.celebrate();
  if (!completed && goalReached(records)) {
    completed = true;
    lessonOpen = true;
    setTimeout(() => audio.cheer(), 700);
    setCoach('done');
    window.cool?.complete?.();
  } else {
    setCoach('halted', m.cycle);
  }
  renderLog();
  renderLesson();
}

async function doMicro() {
  if (state.busy) { scene3d?.skip(); return; }
  if (state.machine.halted) { audio.nope(); setCoach('haltedTip'); return; }
  if (state.auto) stopAuto();
  await microStep();
}
async function doInstruction() {
  if (state.busy) { scene3d?.skip(); return; }
  if (state.machine.halted) { audio.nope(); setCoach('haltedTip'); return; }
  if (state.auto) return;
  window.cool?.track?.('step-instruction', { program: state.program });
  do {
    if (!(await microStep())) return;
  } while (!state.machine.halted && state.machine.phase !== 'fetch' && !state.auto);
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function autoRun() {
  const token = runToken;
  while (state.auto && token === runToken && !state.machine.halted) {
    if (state.busy) { await wait(40); continue; }
    if (!(await microStep())) return;
    await wait([260, 160, 90, 40, 10][state.speed - 1] ?? 120);
  }
  if (token === runToken) { state.auto = false; renderControls(); }
}
function startAuto() {
  if (state.machine.halted) { audio.nope(); setCoach('haltedTip'); return; }
  state.auto = true;
  setCoach('autoOn');
  audio.click();
  window.cool?.track?.('auto-run', { program: state.program, speed: state.speed });
  renderControls();
  autoRun();
}
function stopAuto() {
  state.auto = false;
  renderControls();
}

function resetMachine(coachKey = 'reset', ...args) {
  runToken += 1;
  state.auto = false;
  scene3d?.skip();
  state.busy = false;
  state.machine = createMachine(state.program, state.inputs);
  state.focus = null;
  setCoach(coachKey, ...args);
  renderAll();
  scene3d?.setMachine(viewOf(state.machine, null));
}
function setProgram(id) {
  if (!isProgram(id)) return;
  if (id === state.program && state.machine.ticks === 0) return;
  state.program = id;
  state.inputs = sanitizeInputs(id, store.get('inputs.' + id, null));
  persist();
  audio.program();
  renderInputs();
  resetMachine('intro', PROGRAMS[id].icon + ' ' + PROGRAMS[id].name[lang()]);
  window.cool?.track?.('switch-program', { program: id });
}
function setInput(key, raw) {
  const p = PROGRAMS[state.program];
  const spec = p.inputs.find((s) => s.key === key);
  if (!spec) return;
  const next = sanitizeInputs(state.program, { ...state.inputs, [key]: raw });
  if (next[key] === state.inputs[key] && state.machine.ticks === 0) { renderInputs(); return; }
  state.inputs = next;
  store.set('inputs.' + state.program, next);
  persist();
  audio.tune((next[key] - spec.min) / Math.max(1, spec.max - spec.min));
  resetMachine('inputSet', spec.addr, next[key]);
  // keep the slider focus: update values in place instead of rebuilding when possible
  const box = document.querySelector('.input[data-key="' + key + '"]');
  if (box) {
    box.querySelector('.input__val').textContent = String(next[key]);
    box.querySelector('input').value = String(next[key]);
    box.querySelector('[data-delta="-1"]').disabled = next[key] <= spec.min;
    box.querySelector('[data-delta="1"]').disabled = next[key] >= spec.max;
  }
}
function setSpeed(v) {
  const s = snapSpeed(v);
  if (s === null) return;
  state.speed = s;
  store.set('speed', s);
  scene3d?.setSpeed(s);
  audio.tune((s - 1) / 4);
  renderControls();
}
function showPart(part) {
  if (!part) { state.part = null; scene3d?.setSelected(null); renderPart(); return; }
  state.part = part;
  audio.pick();
  scene3d?.setSelected(part);
  if (!panelOpen) { panelOpen = true; applyPanel(); }
  renderPart();
  $('partWrap').scrollIntoView?.({ block: 'nearest' });
  window.cool?.track?.('inspect-part', { part });
}

for (const b of document.querySelectorAll('button[data-program]')) b.addEventListener('click', () => { touch(); takeOverDemo(); setProgram(b.dataset.program); });
$('microBtn').addEventListener('click', () => { touch(); takeOverDemo(); doMicro(); });
$('instrBtn').addEventListener('click', () => { touch(); takeOverDemo(); doInstruction(); });
$('autoBtn').addEventListener('click', () => {
  touch();
  takeOverDemo();
  if (state.auto) { stopAuto(); setCoach('autoOff'); audio.click(); } else startAuto();
});
$('resetBtn').addEventListener('click', () => { touch(); takeOverDemo(); audio.click(); resetMachine(); });
$('inputs').addEventListener('click', (e) => {
  const btn = e.target instanceof Element ? e.target.closest('button[data-delta]') : null;
  if (!btn) return;
  touch();
  takeOverDemo();
  const key = btn.dataset.key;
  setInput(key, state.inputs[key] + Number(btn.dataset.delta));
});
$('inputs').addEventListener('input', (e) => {
  const el = e.target;
  if (!(el instanceof HTMLInputElement) || !el.dataset.key) return;
  touch();
  takeOverDemo();
  setInput(el.dataset.key, Number(el.value));
});
$('speedRange').addEventListener('input', (e) => { touch(); setSpeed(e.target.value); });
$('partClose').addEventListener('click', () => { touch(); audio.click(); showPart(null); });
$('clearBtn').addEventListener('click', () => {
  touch();
  records = [];
  store.set('records', []);
  audio.click();
  setCoach('cleared');
  renderLog();
  renderLesson();
});
$('lessonBtn').addEventListener('click', () => {
  lessonOpen = !lessonOpen;
  audio.click();
  renderLesson();
});
for (const b of document.querySelectorAll('[data-view]')) {
  b.addEventListener('click', () => {
    touch();
    audio.click();
    scene3d?.setView(b.dataset.view);
    window.cool?.track?.('view', { view: b.dataset.view });
  });
}
$('musicBtn').addEventListener('click', async () => { await unlockAll(); audio.setMusic(!audio.musicOn); renderChrome(); });
$('soundBtn').addEventListener('click', async () => { await unlockAll(); audio.setSfx(!audio.sfxOn); renderChrome(); });
$('langBtn').addEventListener('click', () => { window.cool.preferences.setLang(lang() === 'zh' ? 'en' : 'zh'); });
$('themeBtn').addEventListener('click', () => {
  window.cool.preferences.setTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
});

// ------------------------------------------------------------ boot
try {
  scene3d = createCpuScene({ canvas: $('scene'), cssVar, onFirstInteract: unlockAll, onPick: (part) => { touch(); showPart(part); } });
} catch {
  scene3d = null;
}
// exposed for automated visual checks (clicking a 3D chip in E2E)
window.__cpuScene = scene3d;
if (!scene3d) {
  $('nogl').hidden = false;
  $('scene').hidden = true;
}
scene3d?.setSpeed(state.speed);
addEventListener('resize', updateInset);

window.cool.bindI18n(I18N, {
  onChange({ kind, t: translate }) {
    t = translate;
    if (kind === 'theme') scene3d?.applyTheme();
    renderChrome();
  },
});
renderChrome();
applyPanel();

setInterval(() => {
  if (!nudged && !stepped && performance.now() - lastInteract > 30000) {
    nudged = true;
    setCoach('nudge');
  }
}, 5000);
