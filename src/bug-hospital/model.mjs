/**
 * bug-hospital 纯逻辑核心引擎（虫虫医院）
 *
 * 调试三步法：① 预测病灶行 → ② 单步执行（听诊）观察变量 → ③ 只改一行让程序康复。
 * 三个经典病例完整保留：多吃一颗的计数器（输出多 1）、倒着走的送药机器人（方向写反）、
 * 永远下不了班的巡房车（循环变量没有更新，死循环）。
 * 新增「造虫工坊」：在健康程序里亲手植入一个 bug，再按同样的三步法把它找出来。
 */

export const PHASES = ['predict', 'trace', 'operate', 'healthy'];

const L = (zh, en) => ({ zh, en });

export const CASES = [
  {
    id: 'counter',
    kind: 'counter',
    emoji: '💊',
    varName: 'pills',
    target: 4,
    bugLine: 3,
    correctPatch: 0,
    bugType: 'output',
    text: {
      name: L('多吃一颗的计数器', 'The extra-pill counter'),
      goal: L('药盒应该发出 4 颗药，却说自己发了 5 颗。', 'The dispenser should count 4 pills, but reports 5.'),
      program: L('自动配药计数器', 'Automatic pill counter'),
      symptom: L('目标 4 颗 · 实际显示 5 颗', 'Goal: 4 pills · Reported: 5'),
      healed: L('准确发出 4 颗药！', 'Exactly 4 pills dispensed!'),
    },
    code: {
      zh: ['药片 = 0', '重复 4 次：', '　药片 = 药片 + 1', '显示（药片 + 1）'],
      en: ['pills = 0', 'repeat 4 times:', '  pills = pills + 1', 'show (pills + 1)'],
    },
    trace: [
      { line: 0, vars: { pills: 0 }, output: null },
      { line: 1, vars: { pills: 0 }, output: null },
      { line: 2, vars: { pills: 1 }, output: null },
      { line: 2, vars: { pills: 2 }, output: null },
      { line: 2, vars: { pills: 3 }, output: null },
      { line: 2, vars: { pills: 4 }, output: null },
      { line: 3, vars: { pills: 4 }, output: 5, bug: true },
    ],
    patches: {
      zh: ['显示（药片）', '显示（药片 + 2）', '药片 = 1'],
      en: ['show (pills)', 'show (pills + 2)', 'pills = 1'],
    },
    patchTargets: [3, 3, 0],
    patchedTrace: [
      { line: 0, vars: { pills: 0 }, output: null },
      { line: 1, vars: { pills: 0 }, output: null },
      { line: 2, vars: { pills: 1 }, output: null },
      { line: 2, vars: { pills: 2 }, output: null },
      { line: 2, vars: { pills: 3 }, output: null },
      { line: 2, vars: { pills: 4 }, output: null },
      { line: 3, vars: { pills: 4 }, output: 4 },
    ],
    healthyVars: { pills: 4 },
    healthyOutput: 4,
  },
  {
    id: 'robot',
    kind: 'robot',
    emoji: '🤖',
    varName: 'position',
    target: 3,
    bugLine: 2,
    correctPatch: 1,
    bugType: 'direction',
    text: {
      name: L('倒着走的送药机器人', 'The backward delivery bot'),
      goal: L('机器人应该向右走 3 格，却跑到了 −3 格。', 'The bot should move right 3 spaces, but lands at −3.'),
      program: L('病房送药路线', 'Ward delivery route'),
      symptom: L('目标 +3 格 · 实际位置 −3', 'Goal: +3 · Actual position: −3'),
      healed: L('机器人顺利到达 +3！', 'The bot arrived at +3!'),
    },
    code: {
      zh: ['位置 = 0', '重复 3 次：', '　位置 = 位置 − 1', '报告（位置）'],
      en: ['position = 0', 'repeat 3 times:', '  position = position − 1', 'report (position)'],
    },
    trace: [
      { line: 0, vars: { position: 0 }, output: null },
      { line: 1, vars: { position: 0 }, output: null },
      { line: 2, vars: { position: -1 }, output: null },
      { line: 2, vars: { position: -2 }, output: null },
      { line: 2, vars: { position: -3 }, output: null, bug: true },
    ],
    patches: {
      zh: ['位置 = 位置 − 2', '位置 = 位置 + 1', '位置 = 1'],
      en: ['position = position − 2', 'position = position + 1', 'position = 1'],
    },
    patchTargets: [2, 2, 0],
    patchedTrace: [
      { line: 0, vars: { position: 0 }, output: null },
      { line: 1, vars: { position: 0 }, output: null },
      { line: 2, vars: { position: 1 }, output: null },
      { line: 2, vars: { position: 2 }, output: null },
      { line: 2, vars: { position: 3 }, output: null },
      { line: 3, vars: { position: 3 }, output: 3 },
    ],
    healthyVars: { position: 3 },
    healthyOutput: 3,
  },
  {
    id: 'cart',
    kind: 'cart',
    emoji: '🚑',
    varName: 'steps',
    target: 4,
    bugLine: 3,
    correctPatch: 2,
    bugType: 'infinite',
    text: {
      name: L('永远下不了班的巡房车', 'The cart that never clocks out'),
      goal: L('走满 4 步就该停下，可它一直转圈。', 'It should stop after 4 steps, but loops forever.'),
      program: L('夜间巡房循环', 'Night patrol loop'),
      symptom: L('目标 4 步停止 · 实际不停循环', 'Goal: stop at 4 · Actual: endless loop'),
      healed: L('第 4 步准时停下！', 'Stopped right on step 4!'),
    },
    code: {
      zh: ['步数 = 0', '当 步数 < 4：', '　向前走一步', '　步数 = 步数'],
      en: ['steps = 0', 'while steps < 4:', '  move one step', '  steps = steps'],
    },
    trace: [
      { line: 0, vars: { steps: 0 }, output: 0 },
      { line: 1, vars: { steps: 0 }, output: 0 },
      { line: 2, vars: { steps: 0 }, output: 1 },
      { line: 3, vars: { steps: 0 }, output: 1 },
      { line: 1, vars: { steps: 0 }, output: 1 },
      { line: 2, vars: { steps: 0 }, output: 2 },
      { line: 3, vars: { steps: 0 }, output: 'loop', bug: true },
    ],
    patches: {
      zh: ['步数 = 0', '步数 = 步数 − 1', '步数 = 步数 + 1'],
      en: ['steps = 0', 'steps = steps − 1', 'steps = steps + 1'],
    },
    patchTargets: [3, 3, 3],
    patchedTrace: [
      { line: 0, vars: { steps: 0 }, output: 0 },
      { line: 1, vars: { steps: 0 }, output: 0 },
      { line: 2, vars: { steps: 0 }, output: 1 },
      { line: 3, vars: { steps: 1 }, output: 1 },
      { line: 1, vars: { steps: 1 }, output: 1 },
      { line: 2, vars: { steps: 1 }, output: 2 },
      { line: 3, vars: { steps: 2 }, output: 2 },
      { line: 1, vars: { steps: 2 }, output: 2 },
      { line: 2, vars: { steps: 2 }, output: 3 },
      { line: 3, vars: { steps: 3 }, output: 3 },
      { line: 1, vars: { steps: 3 }, output: 3 },
      { line: 2, vars: { steps: 3 }, output: 4 },
      { line: 3, vars: { steps: 4 }, output: 4 },
      { line: 1, vars: { steps: 4 }, output: 4 },
    ],
    healthyVars: { steps: 4 },
    healthyOutput: 4,
  },
];

/* ---------------- 造虫工坊 ---------------- */

export const WORKSHOP_PROGRAMS = [
  {
    id: 'counter',
    kind: 'counter',
    varName: 'pills',
    target: 4,
    name: L('配药计数器', 'Pill counter'),
    goal: L('健康目标：显示 4 颗。', 'Healthy goal: show 4 pills.'),
    healthy: {
      zh: ['药片 = 0', '重复 4 次：', '　药片 = 药片 + 1', '显示（药片）'],
      en: ['pills = 0', 'repeat 4 times:', '  pills = pills + 1', 'show (pills)'],
    },
    healthyTrace: [
      { line: 0, vars: { pills: 0 }, output: null },
      { line: 1, vars: { pills: 0 }, output: null },
      { line: 2, vars: { pills: 1 }, output: null },
      { line: 2, vars: { pills: 2 }, output: null },
      { line: 2, vars: { pills: 3 }, output: null },
      { line: 2, vars: { pills: 4 }, output: null },
      { line: 3, vars: { pills: 4 }, output: 4 },
    ],
    bugs: [
      {
        id: 'init',
        bugLine: 0,
        label: L('从 1 开始数', 'Start counting from 1'),
        line: L('药片 = 1', 'pills = 1'),
        trace: [
          { line: 0, vars: { pills: 1 }, output: null, bug: true },
          { line: 1, vars: { pills: 1 }, output: null },
          { line: 2, vars: { pills: 2 }, output: null },
          { line: 2, vars: { pills: 3 }, output: null },
          { line: 2, vars: { pills: 4 }, output: null },
          { line: 2, vars: { pills: 5 }, output: null },
          { line: 3, vars: { pills: 5 }, output: 5 },
        ],
      },
      {
        id: 'double',
        bugLine: 2,
        label: L('每次加 2', 'Add 2 each time'),
        line: L('　药片 = 药片 + 2', '  pills = pills + 2'),
        trace: [
          { line: 0, vars: { pills: 0 }, output: null },
          { line: 1, vars: { pills: 0 }, output: null },
          { line: 2, vars: { pills: 2 }, output: null, bug: true },
          { line: 2, vars: { pills: 4 }, output: null },
          { line: 2, vars: { pills: 6 }, output: null },
          { line: 2, vars: { pills: 8 }, output: null },
          { line: 3, vars: { pills: 8 }, output: 8 },
        ],
      },
      {
        id: 'plus1',
        bugLine: 3,
        label: L('显示时多加 1', 'Show one extra'),
        line: L('显示（药片 + 1）', 'show (pills + 1)'),
        trace: [
          { line: 0, vars: { pills: 0 }, output: null },
          { line: 1, vars: { pills: 0 }, output: null },
          { line: 2, vars: { pills: 1 }, output: null },
          { line: 2, vars: { pills: 2 }, output: null },
          { line: 2, vars: { pills: 3 }, output: null },
          { line: 2, vars: { pills: 4 }, output: null },
          { line: 3, vars: { pills: 4 }, output: 5, bug: true },
        ],
      },
    ],
  },
  {
    id: 'robot',
    kind: 'robot',
    varName: 'position',
    target: 3,
    name: L('送药机器人', 'Delivery bot'),
    goal: L('健康目标：到达 +3 格。', 'Healthy goal: reach +3.'),
    healthy: {
      zh: ['位置 = 0', '重复 3 次：', '　位置 = 位置 + 1', '报告（位置）'],
      en: ['position = 0', 'repeat 3 times:', '  position = position + 1', 'report (position)'],
    },
    healthyTrace: [
      { line: 0, vars: { position: 0 }, output: null },
      { line: 1, vars: { position: 0 }, output: null },
      { line: 2, vars: { position: 1 }, output: null },
      { line: 2, vars: { position: 2 }, output: null },
      { line: 2, vars: { position: 3 }, output: null },
      { line: 3, vars: { position: 3 }, output: 3 },
    ],
    bugs: [
      {
        id: 'minus',
        bugLine: 2,
        label: L('方向写反了', 'Direction reversed'),
        line: L('　位置 = 位置 − 1', '  position = position − 1'),
        trace: [
          { line: 0, vars: { position: 0 }, output: null },
          { line: 1, vars: { position: 0 }, output: null },
          { line: 2, vars: { position: -1 }, output: null, bug: true },
          { line: 2, vars: { position: -2 }, output: null },
          { line: 2, vars: { position: -3 }, output: null },
          { line: 3, vars: { position: -3 }, output: -3 },
        ],
      },
      {
        id: 'stay',
        bugLine: 2,
        label: L('原地不动', 'Stays in place'),
        line: L('　位置 = 位置 + 0', '  position = position + 0'),
        trace: [
          { line: 0, vars: { position: 0 }, output: null },
          { line: 1, vars: { position: 0 }, output: null },
          { line: 2, vars: { position: 0 }, output: null, bug: true },
          { line: 2, vars: { position: 0 }, output: null },
          { line: 2, vars: { position: 0 }, output: null },
          { line: 3, vars: { position: 0 }, output: 0 },
        ],
      },
      {
        id: 'report',
        bugLine: 3,
        label: L('报告时少数 1', 'Report one less'),
        line: L('报告（位置 − 1）', 'report (position − 1)'),
        trace: [
          { line: 0, vars: { position: 0 }, output: null },
          { line: 1, vars: { position: 0 }, output: null },
          { line: 2, vars: { position: 1 }, output: null },
          { line: 2, vars: { position: 2 }, output: null },
          { line: 2, vars: { position: 3 }, output: null },
          { line: 3, vars: { position: 3 }, output: 2, bug: true },
        ],
      },
    ],
  },
  {
    id: 'cart',
    kind: 'cart',
    varName: 'steps',
    target: 4,
    name: L('巡房车', 'Patrol cart'),
    goal: L('健康目标：走 4 步后停下。', 'Healthy goal: stop after 4 steps.'),
    healthy: {
      zh: ['步数 = 0', '当 步数 < 4：', '　向前走一步', '　步数 = 步数 + 1'],
      en: ['steps = 0', 'while steps < 4:', '  move one step', '  steps = steps + 1'],
    },
    healthyTrace: [
      { line: 0, vars: { steps: 0 }, output: 0 },
      { line: 1, vars: { steps: 0 }, output: 0 },
      { line: 2, vars: { steps: 0 }, output: 1 },
      { line: 3, vars: { steps: 1 }, output: 1 },
      { line: 1, vars: { steps: 1 }, output: 1 },
      { line: 2, vars: { steps: 1 }, output: 2 },
      { line: 3, vars: { steps: 2 }, output: 2 },
      { line: 1, vars: { steps: 2 }, output: 2 },
      { line: 2, vars: { steps: 2 }, output: 3 },
      { line: 3, vars: { steps: 3 }, output: 3 },
      { line: 1, vars: { steps: 3 }, output: 3 },
      { line: 2, vars: { steps: 3 }, output: 4 },
      { line: 3, vars: { steps: 4 }, output: 4 },
      { line: 1, vars: { steps: 4 }, output: 4 },
    ],
    bugs: [
      {
        id: 'noop',
        bugLine: 3,
        label: L('步数没有增加', 'Steps never increase'),
        line: L('　步数 = 步数', '  steps = steps'),
        trace: [
          { line: 0, vars: { steps: 0 }, output: 0 },
          { line: 1, vars: { steps: 0 }, output: 0 },
          { line: 2, vars: { steps: 0 }, output: 1 },
          { line: 3, vars: { steps: 0 }, output: 1 },
          { line: 1, vars: { steps: 0 }, output: 1 },
          { line: 2, vars: { steps: 0 }, output: 2 },
          { line: 3, vars: { steps: 0 }, output: 'loop', bug: true },
        ],
      },
      {
        id: 'down',
        bugLine: 3,
        label: L('步数越减越少', 'Steps count downward'),
        line: L('　步数 = 步数 − 1', '  steps = steps − 1'),
        trace: [
          { line: 0, vars: { steps: 0 }, output: 0 },
          { line: 1, vars: { steps: 0 }, output: 0 },
          { line: 2, vars: { steps: 0 }, output: 1 },
          { line: 3, vars: { steps: -1 }, output: 1, bug: true },
          { line: 1, vars: { steps: -1 }, output: 1 },
          { line: 2, vars: { steps: -1 }, output: 2 },
          { line: 3, vars: { steps: -2 }, output: 'loop' },
        ],
      },
      {
        id: 'limit',
        bugLine: 1,
        label: L('停止条件写错', 'Wrong stop condition'),
        line: L('当 步数 < 6：', 'while steps < 6:'),
        trace: [
          { line: 0, vars: { steps: 0 }, output: 0 },
          { line: 1, vars: { steps: 0 }, output: 0, bug: true },
          { line: 2, vars: { steps: 0 }, output: 1 },
          { line: 3, vars: { steps: 1 }, output: 1 },
          { line: 1, vars: { steps: 1 }, output: 1 },
          { line: 2, vars: { steps: 1 }, output: 2 },
          { line: 3, vars: { steps: 2 }, output: 2 },
          { line: 1, vars: { steps: 2 }, output: 2 },
          { line: 2, vars: { steps: 2 }, output: 3 },
          { line: 3, vars: { steps: 3 }, output: 3 },
          { line: 1, vars: { steps: 3 }, output: 3 },
          { line: 2, vars: { steps: 3 }, output: 4 },
          { line: 3, vars: { steps: 4 }, output: 4 },
          { line: 1, vars: { steps: 4 }, output: 4 },
          { line: 2, vars: { steps: 4 }, output: 5 },
          { line: 3, vars: { steps: 5 }, output: 5 },
          { line: 1, vars: { steps: 5 }, output: 5 },
          { line: 2, vars: { steps: 5 }, output: 6 },
          { line: 3, vars: { steps: 6 }, output: 6 },
          { line: 1, vars: { steps: 6 }, output: 6 },
        ],
      },
    ],
  },
];

const clampIndex = (v, n) => Math.min(n - 1, Math.max(0, Math.trunc(Number(v) || 0)));

/** 工坊：把 bug 植入健康程序，返回一个与病例同结构的诊断对象 */
export function workshopCase(programIndex = 0, bugIndex = 0) {
  const p = WORKSHOP_PROGRAMS[clampIndex(programIndex, WORKSHOP_PROGRAMS.length)];
  const bi = clampIndex(bugIndex, p.bugs.length);
  const bug = p.bugs[bi];
  const code = {};
  for (const lang of ['zh', 'en']) {
    code[lang] = p.healthy[lang].map((line, i) => (i === bug.bugLine ? bug.line[lang] : line));
  }
  const last = bug.trace[bug.trace.length - 1];
  return {
    id: 'workshop-' + p.id + '-' + bug.id,
    workshop: true,
    programIndex: WORKSHOP_PROGRAMS.indexOf(p),
    bugIndex: bi,
    kind: p.kind,
    varName: p.varName,
    target: p.target,
    bugLine: bug.bugLine,
    correctPatch: null,
    bugType: bug.id,
    text: { name: p.name, goal: p.goal, program: p.name },
    bugLabel: bug.label,
    code,
    trace: bug.trace,
    patches: { zh: [], en: [] },
    patchTargets: [],
    patchedTrace: p.healthyTrace,
    healthyCode: p.healthy,
    healthyVars: { [p.varName]: p.target },
    healthyOutput: p.healthyTrace[p.healthyTrace.length - 1].output,
    sickOutput: last.output,
  };
}

/** 新建一局 */
export function createGame(mode = 0, workshop = { program: 0, bug: null }) {
  const isWorkshop = mode === 'workshop';
  return {
    mode: isWorkshop ? 'workshop' : 'case',
    caseIndex: isWorkshop ? -1 : clampIndex(mode, CASES.length),
    workshop: {
      program: clampIndex(workshop?.program ?? 0, WORKSHOP_PROGRAMS.length),
      bug: workshop?.bug === null || workshop?.bug === undefined ? null : clampIndex(workshop.bug, 3),
    },
    phase: 'predict',
    prediction: null,
    traceIndex: -1,
    wrongPatch: null,
    solved: [],
    predictionHits: [],
    workshopSolved: [],
    compare: false,
    compareIndex: -1,
  };
}

/** 当前诊断对象；工坊未植入 bug 时返回 null */
export function activeCase(game) {
  if (game.mode === 'workshop') {
    return game.workshop.bug === null ? null : workshopCase(game.workshop.program, game.workshop.bug);
  }
  return CASES[game.caseIndex];
}

function resetRun(game) {
  return { ...game, phase: 'predict', prediction: null, traceIndex: -1, wrongPatch: null, compare: false, compareIndex: -1 };
}

export function resetCase(game) {
  return resetRun(game);
}

export function setMode(game, mode) {
  if (mode === 'workshop') return resetRun({ ...game, mode: 'workshop' });
  return resetRun({ ...game, mode: 'case', caseIndex: clampIndex(mode, CASES.length) });
}

export function setWorkshopProgram(game, program) {
  return resetRun({
    ...game,
    mode: 'workshop',
    workshop: { program: clampIndex(program, WORKSHOP_PROGRAMS.length), bug: null },
  });
}

export function injectBug(game, bugIndex) {
  if (game.mode !== 'workshop') return game;
  return resetRun({ ...game, workshop: { ...game.workshop, bug: clampIndex(bugIndex, 3) } });
}

export function pickLine(game, index) {
  const c = activeCase(game);
  if (!c || game.phase !== 'predict') return game;
  const i = Math.trunc(Number(index));
  if (!(i >= 0 && i < c.code.zh.length)) return game;
  return { ...game, prediction: i };
}

export function startTrace(game) {
  const c = activeCase(game);
  if (!c || game.phase !== 'predict' || game.prediction === null) return game;
  const hits = game.prediction === c.bugLine && game.mode === 'case' && !game.predictionHits.includes(game.caseIndex)
    ? [...game.predictionHits, game.caseIndex]
    : game.predictionHits;
  return { ...game, phase: 'trace', traceIndex: -1, predictionHits: hits };
}

export function stepTrace(game) {
  const c = activeCase(game);
  if (!c || game.phase !== 'trace') return game;
  const next = game.traceIndex + 1;
  if (next >= c.trace.length) return game;
  const entry = c.trace[next];
  if (!entry.bug) return { ...game, traceIndex: next };
  if (c.workshop) {
    const key = c.id;
    return {
      ...game,
      traceIndex: next,
      phase: 'healthy',
      workshopSolved: game.workshopSolved.includes(key) ? game.workshopSolved : [...game.workshopSolved, key],
    };
  }
  return { ...game, traceIndex: next, phase: 'operate' };
}

/** 直接执行到 bug 现形（自动听诊） */
export function runToBug(game) {
  let g = game.phase === 'predict' ? startTrace(game) : game;
  let guard = 0;
  while (g.phase === 'trace' && guard < 200) { g = stepTrace(g); guard += 1; }
  return g;
}

export function applyPatch(game, index) {
  const c = activeCase(game);
  if (!c || c.workshop || game.phase !== 'operate') return game;
  const i = Math.trunc(Number(index));
  if (i !== c.correctPatch) return { ...game, wrongPatch: i };
  return {
    ...game,
    phase: 'healthy',
    wrongPatch: null,
    solved: game.solved.includes(game.caseIndex) ? game.solved : [...game.solved, game.caseIndex],
  };
}

/** 病例康复后进入下一位病人；最后一位返回 'done' */
export function nextCase(game) {
  if (game.mode !== 'case' || game.phase !== 'healthy') return game;
  if (game.caseIndex >= CASES.length - 1) return 'done';
  return resetRun({ ...game, caseIndex: game.caseIndex + 1 });
}

export function replay(game) {
  return resetRun({ ...game, mode: 'case', caseIndex: 0, solved: [], predictionHits: [] });
}

/** 修复后对照：播放健康程序 */
export function toggleCompare(game) {
  if (game.phase !== 'healthy') return game;
  return { ...game, compare: !game.compare, compareIndex: -1 };
}

export function stepCompare(game) {
  const c = activeCase(game);
  if (!c || !game.compare) return game;
  const next = game.compareIndex + 1;
  return { ...game, compareIndex: next >= c.patchedTrace.length ? -1 : next };
}

/** 当前（或对照）执行到的轨迹条目 */
export function currentEntry(game) {
  const c = activeCase(game);
  if (!c) return null;
  if (game.compare && game.compareIndex >= 0) return c.patchedTrace[game.compareIndex];
  if (game.phase === 'healthy' && !c.workshop) return null;
  return game.traceIndex >= 0 ? c.trace[game.traceIndex] : null;
}

/** 病人当前的可视化数值：计数器药丸数、机器人位置、巡房车步数 */
export function visualState(game) {
  const c = activeCase(game);
  if (!c) {
    const p = WORKSHOP_PROGRAMS[game.workshop.program];
    return { kind: p.kind, value: 0, target: p.target, output: null, healthy: true, alarm: false, line: -1 };
  }
  const healthy = game.phase === 'healthy' && !game.compare && !c.workshop;
  if (healthy) {
    return { kind: c.kind, value: c.target, target: c.target, output: c.healthyOutput, healthy: true, alarm: false, line: -1 };
  }
  const entry = currentEntry(game);
  const value = entry ? entry.vars[c.varName] : 0;
  let moved = value;
  if (c.kind === 'cart' && entry) moved = typeof entry.output === 'number' ? entry.output : 0;
  return {
    kind: c.kind,
    value: c.kind === 'cart' ? moved : value,
    variable: value,
    target: c.target,
    output: entry ? entry.output : null,
    healthy: false,
    alarm: !game.compare && (game.phase === 'operate' || (c.workshop && game.phase === 'healthy')),
    line: entry ? entry.line : -1,
    comparing: game.compare,
  };
}

/** 预测是否命中 */
export function predictionCorrect(game) {
  const c = activeCase(game);
  return Boolean(c && game.prediction !== null && game.prediction === c.bugLine);
}
