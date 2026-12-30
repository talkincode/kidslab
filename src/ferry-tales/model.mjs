/* ============================================================
   摆渡奇遇 · 纯状态规划逻辑（无 DOM / 无 Three.js）
   状态 state = { pos: number[], boat: 0|1 }
   pos[i] 为第 i 位乘客所在河岸：0 = 故事岸（出发），1 = 庆典岸（目标）。
   船一次最多载一位乘客；摆渡人总在船所在的岸，另一岸「无人照看」。
   ============================================================ */

export const LEVELS = [
  {
    id: 'wolf-goat-cabbage',
    items: ['wolf', 'goat', 'cabbage'],
    dangers: [
      ['wolf', 'goat', 'eat'],
      ['goat', 'cabbage', 'eat'],
    ],
    guard: null,
  },
  {
    id: 'parrot-truce',
    items: ['redParrot', 'blueParrot', 'dog'],
    dangers: [['redParrot', 'blueParrot', 'argue']],
    guard: 'dog',
  },
  {
    id: 'forest-festival',
    items: ['cat', 'bird', 'seeds', 'dog'],
    dangers: [
      ['cat', 'bird', 'eat'],
      ['bird', 'seeds', 'eat'],
    ],
    guard: 'dog',
  },
];

export function levelAt(index) {
  return LEVELS[Math.min(LEVELS.length - 1, Math.max(0, Number(index) || 0))];
}

export function initialState(level) {
  return { pos: level.items.map(() => 0), boat: 0 };
}

export function goalState(level) {
  return { pos: level.items.map(() => 1), boat: 1 };
}

export function cloneState(s) {
  return { pos: [...s.pos], boat: s.boat };
}

export function stateKey(s) {
  return s.pos.join('') + '|' + s.boat;
}

export function isGoal(level, s) {
  return s.boat === 1 && s.pos.every((p) => p === 1);
}

export function isValidState(level, s) {
  return Boolean(s) && Array.isArray(s.pos) && s.pos.length === level.items.length
    && s.pos.every((p) => p === 0 || p === 1) && (s.boat === 0 || s.boat === 1);
}

/** 某一岸上的乘客 id 列表 */
export function bankItems(level, s, side) {
  return level.items.filter((_, i) => s.pos[i] === side);
}

/**
 * 检查「无人照看的岸」（船不在的那一岸）。
 * 返回违规的危险搭档 [a, b, kind]，安全则返回 null。
 * 守护者（大狗）在该岸时，危险搭档保持安全。
 */
export function findViolation(level, s) {
  const unattendedSide = 1 - s.boat;
  const unattended = new Set(bankItems(level, s, unattendedSide));
  if (level.guard && unattended.has(level.guard)) return null;
  return level.dangers.find(([a, b]) => unattended.has(a) && unattended.has(b)) || null;
}

export function isSafe(level, s) {
  return findViolation(level, s) === null;
}

/** 乘客能否上船：必须和船在同一岸 */
export function canBoard(level, s, id) {
  const i = level.items.indexOf(id);
  return i >= 0 && s.pos[i] === s.boat;
}

/**
 * 开船：passenger 为 null 表示空船。
 * 返回 { ok, state, violation, reason }。
 * 违规时 state 仍是到达后的状态（供动画展示），调用方负责时光倒流。
 */
export function sail(level, s, passenger = null) {
  if (!isValidState(level, s)) return { ok: false, reason: 'invalid-state', state: s, violation: null };
  if (passenger !== null && passenger !== undefined) {
    if (!level.items.includes(passenger)) return { ok: false, reason: 'unknown-passenger', state: s, violation: null };
    if (!canBoard(level, s, passenger)) return { ok: false, reason: 'not-on-boat-side', state: s, violation: null };
  }
  const next = cloneState(s);
  next.boat = 1 - s.boat;
  if (passenger) next.pos[level.items.indexOf(passenger)] = next.boat;
  const violation = findViolation(level, next);
  return { ok: !violation, state: next, violation, reason: violation ? 'unsafe' : null, passenger: passenger || null };
}

/** 从某状态出发的所有合法后继（含空船），违规动作被剔除 */
export function successors(level, s) {
  const out = [];
  const options = [null, ...level.items.filter((id) => canBoard(level, s, id))];
  for (const p of options) {
    const r = sail(level, s, p);
    if (r.ok) out.push({ passenger: p, state: r.state });
  }
  return out;
}

/** BFS 求从 s 到目标的最短动作序列；不可解返回 null。动作是 passenger id 或 null（空船）。 */
export function solve(level, s = initialState(level)) {
  if (!isValidState(level, s) || !isSafe(level, s)) return null;
  if (isGoal(level, s)) return [];
  const seen = new Set([stateKey(s)]);
  const queue = [{ state: s, path: [] }];
  while (queue.length) {
    const cur = queue.shift();
    for (const nx of successors(level, cur.state)) {
      const k = stateKey(nx.state);
      if (seen.has(k)) continue;
      seen.add(k);
      const path = [...cur.path, nx.passenger];
      if (isGoal(level, nx.state)) return path;
      queue.push({ state: nx.state, path });
    }
  }
  return null;
}

/** 轻提示：下一步建议。返回 { passenger } 或 null（已完成/不可解） */
export function hint(level, s) {
  const path = solve(level, s);
  if (!path || !path.length) return null;
  return { passenger: path[0], remaining: path.length };
}

/** 状态图：所有安全状态与合法转移（用于 3D 状态地图） */
export function stateGraph(level) {
  const nodes = [];
  const n = level.items.length;
  for (let mask = 0; mask < (1 << n); mask += 1) {
    for (const boat of [0, 1]) {
      const s = { pos: level.items.map((_, i) => ((mask >> i) & 1)), boat };
      if (isSafe(level, s)) nodes.push(s);
    }
  }
  const keys = new Set(nodes.map(stateKey));
  const edges = [];
  const edgeSeen = new Set();
  for (const s of nodes) {
    for (const nx of successors(level, s)) {
      const a = stateKey(s), b = stateKey(nx.state);
      if (!keys.has(b)) continue;
      const ek = [a, b].sort().join('~');
      if (edgeSeen.has(ek)) continue;
      edgeSeen.add(ek);
      edges.push([a, b]);
    }
  }
  return { nodes, edges };
}

/** 沿最短解走一遍，返回经过的状态 key（含起点） */
export function solutionStates(level, s = initialState(level)) {
  const path = solve(level, s);
  if (!path) return [];
  const out = [stateKey(s)];
  let cur = cloneState(s);
  for (const p of path) {
    cur = sail(level, cur, p).state;
    out.push(stateKey(cur));
  }
  return out;
}
