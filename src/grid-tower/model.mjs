/**
 * grid-tower 纯函数核心引擎
 * 面积模型多位数乘法：把 a × b 的格子大厦拆成施工区，逐块求解后求和；
 * 拆迁队：312 间房、每层 24 间，逐层拆除 = 重复减法 = 除法。
 */

export const ZONE_COLORS = ['#4f8df9', '#ff9f3f', '#3fd08f', '#ff7bac'];

export const LEVELS = [
  {
    id: 'warmup',
    a: 13,
    b: 6,
    columns: [10, 3],
    rows: [6],
    answers: { 60: [60, 50, 70, 16], 18: [18, 16, 24, 9], total: [72, 78, 83, 68] },
  },
  {
    id: 'skyscraper',
    a: 23,
    b: 14,
    columns: [20, 3],
    rows: [10, 4],
    answers: {
      200: [200, 140, 230, 34],
      80: [80, 60, 24, 100],
      30: [30, 23, 40, 13],
      12: [12, 7, 14, 24],
      total: [312, 322, 332, 342],
    },
  },
  {
    id: 'demolition',
    division: true,
    total: 312,
    per: 24,
    floors: 13,
    answers: { total: [12, 13, 14, 24] },
  },
];

export const SANDBOX_LIMITS = { minA: 2, maxA: 30, minB: 2, maxB: 20 };

const clampInt = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.round(Number(v) || lo)));

/** 施工区列表（阅读顺序：自上而下、自左而右） */
export function zonesFor(level) {
  if (!level || level.division) return [];
  const zones = [];
  level.rows.forEach((row, rowIndex) => {
    level.columns.forEach((column, columnIndex) => {
      zones.push({
        id: `${rowIndex}-${columnIndex}`,
        a: column,
        b: row,
        value: column * row,
        row: rowIndex,
        column: columnIndex,
        colorIndex: (rowIndex * level.columns.length + columnIndex) % ZONE_COLORS.length,
        color: ZONE_COLORS[(rowIndex * level.columns.length + columnIndex) % ZONE_COLORS.length],
      });
    });
  });
  return zones;
}

/** 创建一局游戏状态 */
export function createGame(mode = 0, sandbox = null) {
  const isSandbox = mode === 'sandbox';
  const levelIndex = isSandbox ? -1 : clampInt(mode, 0, LEVELS.length - 1);
  const sb = isSandbox ? normalizeSandbox(sandbox || {}) : null;
  return {
    mode: isSandbox ? 'sandbox' : 'level',
    levelIndex,
    sandbox: sb,
    built: [],
    selected: null,
    askingTotal: false,
    completed: false,
    demolished: 0,
    mistakes: 0,
    hintLevel: 0,
    feedback: null,
  };
}

export function normalizeSandbox(sb) {
  const a = clampInt(sb.a ?? 16, SANDBOX_LIMITS.minA, SANDBOX_LIMITS.maxA);
  const b = clampInt(sb.b ?? 9, SANDBOX_LIMITS.minB, SANDBOX_LIMITS.maxB);
  let splitA = sb.splitA === undefined ? (a > 10 ? 10 : Math.floor(a / 2)) : Number(sb.splitA);
  let splitB = sb.splitB === undefined ? 0 : Number(sb.splitB);
  splitA = Number.isFinite(splitA) ? Math.round(splitA) : 0;
  splitB = Number.isFinite(splitB) ? Math.round(splitB) : 0;
  if (splitA <= 0 || splitA >= a) splitA = 0;
  if (splitB <= 0 || splitB >= b) splitB = 0;
  return { a, b, splitA, splitB };
}

/** 当前关卡的“蓝图”（沙盒由拆分参数生成） */
export function blueprintFor(game) {
  if (game.mode === 'sandbox') {
    const { a, b, splitA, splitB } = game.sandbox;
    return {
      id: 'sandbox',
      a,
      b,
      columns: splitA ? [splitA, a - splitA] : [a],
      rows: splitB ? [b - splitB, splitB] : [b],
    };
  }
  return LEVELS[game.levelIndex];
}

export function isDivision(game) {
  return Boolean(blueprintFor(game).division);
}

/** 与原课件一致的确定性选项排序 */
export function orderChoices(values, seed) {
  return [...values].sort((x, y) => ((x * 17 + seed * 13) % 29) - ((y * 17 + seed * 13) % 29));
}

function distractors(correct, a, b) {
  const pool = [correct + 10, correct - 10, correct + b, correct - a, a + b, correct + 1, correct - 1, correct + 2];
  const out = [];
  for (const v of pool) {
    if (v > 0 && v !== correct && !out.includes(v)) out.push(v);
    if (out.length === 3) break;
  }
  return out;
}

/** 当前题目：{ kind: 'zone'|'total'|'floors'|'none', expected, choices, zone? } */
export function currentQuestion(game) {
  const bp = blueprintFor(game);
  const seed = game.mode === 'sandbox' ? 3 : game.levelIndex + 1;
  if (game.completed) return { kind: 'none', expected: null, choices: [] };
  if (bp.division) {
    return { kind: 'floors', expected: bp.floors, choices: orderChoices(bp.answers.total, seed) };
  }
  const zones = zonesFor(bp);
  if (game.askingTotal) {
    const total = bp.a * bp.b;
    const base = bp.answers?.total || [total, ...distractors(total, bp.a, bp.b)];
    return { kind: 'total', expected: total, choices: orderChoices(base, seed) };
  }
  if (!game.selected) return { kind: 'none', expected: null, choices: [] };
  const zone = zones.find((z) => z.id === game.selected);
  if (!zone) return { kind: 'none', expected: null, choices: [] };
  const base = bp.answers?.[zone.value] && game.mode !== 'sandbox'
    ? bp.answers[zone.value]
    : [zone.value, ...distractors(zone.value, zone.a, zone.b)];
  return { kind: 'zone', expected: zone.value, choices: orderChoices(base, seed), zone };
}

export function selectZone(game, id) {
  const bp = blueprintFor(game);
  if (bp.division || game.completed || game.askingTotal || game.built.includes(id)) return game;
  const zone = zonesFor(bp).find((z) => z.id === id);
  if (!zone) return game;
  return { ...game, selected: id, hintLevel: 0, feedback: { type: 'select', a: zone.a, b: zone.b } };
}

/** 提交答案，返回新状态（不修改入参） */
export function answer(game, value) {
  const q = currentQuestion(game);
  if (q.kind === 'none') return game;
  const v = Number(value);
  if (v !== q.expected) {
    return {
      ...game,
      mistakes: game.mistakes + 1,
      feedback: { type: 'wrong', dir: v > q.expected ? 'high' : 'low', kind: q.kind },
    };
  }
  if (q.kind === 'floors') {
    const bp = blueprintFor(game);
    return { ...game, completed: true, demolished: bp.floors, feedback: { type: 'floorsCorrect' } };
  }
  if (q.kind === 'total') {
    return { ...game, completed: true, feedback: { type: 'totalCorrect' } };
  }
  const bp = blueprintFor(game);
  const built = [...game.built, game.selected];
  const allBuilt = built.length === zonesFor(bp).length;
  return {
    ...game,
    built,
    selected: null,
    askingTotal: allBuilt,
    hintLevel: 0,
    feedback: allBuilt
      ? { type: 'totalAsk', a: bp.a, b: bp.b }
      : { type: 'zoneCorrect', value: q.expected },
  };
}

export function demolishFloor(game) {
  const bp = blueprintFor(game);
  if (!bp.division || game.completed || game.demolished >= bp.floors) return game;
  const demolished = game.demolished + 1;
  const left = bp.total - bp.per * demolished;
  return {
    ...game,
    demolished,
    feedback: demolished >= bp.floors ? { type: 'demolishDone' } : { type: 'demolished', floors: demolished, left },
  };
}

export function demolitionLog(game) {
  const bp = blueprintFor(game);
  if (!bp.division) return [];
  const rows = [];
  for (let f = 0; f <= bp.floors; f += 1) rows.push({ floors: f, left: bp.total - bp.per * f });
  return rows;
}

/** 渐进提示：每次调用提示更具体，第 3 级给出算式 */
export function nextHint(game) {
  const bp = blueprintFor(game);
  const level = Math.min(3, (game.hintLevel || 0) + 1);
  if (bp.division) {
    const texts = [
      { key: 'hintDiv1' },
      { key: 'hintDiv2', floors: game.demolished, left: bp.total - bp.per * game.demolished },
      { key: 'hintDiv3', expr: `${bp.per} × ? = ${bp.total}` },
    ];
    return { game: { ...game, hintLevel: level }, hint: { level, ...texts[level - 1] } };
  }
  let g = game;
  const zones = zonesFor(bp);
  if (!game.askingTotal && !game.selected) {
    const first = zones.find((z) => !game.built.includes(z.id));
    if (first) g = { ...game, selected: first.id };
  }
  if (g.askingTotal) {
    const parts = zones.map((z) => z.value);
    const texts = [
      { key: 'hintTotal1' },
      { key: 'hintTotal2', parts },
      { key: 'hintTotal3', parts, total: bp.a * bp.b },
    ];
    return { game: { ...g, hintLevel: level }, hint: { level, ...texts[level - 1] } };
  }
  const zone = zones.find((z) => z.id === g.selected);
  const texts = [
    { key: 'hintZone1', a: zone.a, b: zone.b },
    { key: 'hintZone2', a: zone.a, b: zone.b, tens: Math.floor(zone.a / 10) * 10, ones: zone.a % 10 },
    { key: 'hintZone3', a: zone.a, b: zone.b, value: zone.value },
  ];
  return { game: { ...g, hintLevel: level }, hint: { level, ...texts[level - 1] } };
}

/** 竖式 X 光：部分积按位值排列（自下而上 = 施工区阅读顺序的倒序） */
export function xrayLines(game) {
  const bp = blueprintFor(game);
  if (bp.division) {
    return { division: true, total: bp.total, per: bp.per, floors: bp.floors };
  }
  const zones = zonesFor(bp);
  const lines = [];
  // 长乘竖式：先乘个位（最下面的行带），再乘十位
  for (let r = bp.rows.length - 1; r >= 0; r -= 1) {
    for (let c = bp.columns.length - 1; c >= 0; c -= 1) {
      const z = zones.find((zz) => zz.row === r && zz.column === c);
      lines.push({ value: z.value, a: z.a, b: z.b, color: z.color, shift: bp.rows.length - 1 - r });
    }
  }
  return { division: false, a: bp.a, b: bp.b, lines, total: bp.a * bp.b };
}

/** 分配律展开式文本 */
export function distributiveText(game) {
  const bp = blueprintFor(game);
  if (bp.division) return `${bp.total} ÷ ${bp.per} = ${bp.floors}`;
  const parts = zonesFor(bp).map((z) => `${z.a} × ${z.b}`);
  const vals = zonesFor(bp).map((z) => z.value);
  return `${bp.a} × ${bp.b} = ${parts.join(' + ')} = ${vals.join(' + ')} = ${bp.a * bp.b}`;
}

export function updateSandbox(game, patch) {
  if (game.mode !== 'sandbox') return game;
  const sb = normalizeSandbox({ ...game.sandbox, ...patch });
  return { ...createGame('sandbox', sb) };
}
