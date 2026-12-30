/* ============================================================
   果园订单 · 纯玩法模型（无 DOM / 无 Three.js）
   田地：ROWS 行 × COLS 列。矩形 rect = { r0, r1, c0, c1 }（含端点）。
   ============================================================ */

export const ROWS = 8;
export const COLS = 12;
export const STONES = [18, 19, 30, 31, 42, 43];

export const ORDERS = [
  { n: 12, emoji: '🐰' }, { n: 18, emoji: '🦊' }, { n: 20, emoji: '🐻' }, { n: 24, emoji: '🐼' },
  { n: 30, emoji: '🦝' }, { n: 36, emoji: '🐨' }, { n: 42, emoji: '🦁' }, { n: 48, emoji: '🐯' },
  { n: 23, emoji: '🐷', odd: true }, { n: 36, emoji: '🐵', split: true }, { n: 56, emoji: '🦉' },
];

export function orderAt(i) {
  const k = Number.isInteger(i) ? Math.min(ORDERS.length - 1, Math.max(0, i)) : 0;
  return ORDERS[k];
}

export function inField(i) { return Number.isInteger(i) && i >= 0 && i < ROWS * COLS; }

export function isStone(order, i) { return Boolean(order && order.split) && STONES.includes(i); }

/** 由两个格子编号得到包含它们的矩形；非法编号返回 null */
export function rectFrom(a, b) {
  if (!inField(a) || !inField(b)) return null;
  const ar = Math.floor(a / COLS), ac = a % COLS, br = Math.floor(b / COLS), bc = b % COLS;
  return { r0: Math.min(ar, br), r1: Math.max(ar, br), c0: Math.min(ac, bc), c1: Math.max(ac, bc) };
}

export function rectFromSize(rows, cols, r0 = 0, c0 = 0) {
  if (![rows, cols, r0, c0].every(Number.isInteger) || rows < 1 || cols < 1) return null;
  if (r0 < 0 || c0 < 0 || r0 + rows > ROWS || c0 + cols > COLS) return null;
  return { r0, r1: r0 + rows - 1, c0, c1: c0 + cols - 1 };
}

export function rectCells(rect) {
  if (!rect) return [];
  const out = [];
  for (let r = rect.r0; r <= rect.r1; r += 1) for (let c = rect.c0; c <= rect.c1; c += 1) out.push(r * COLS + c);
  return out;
}

export function rectSize(rect) {
  const rows = rect.r1 - rect.r0 + 1;
  const cols = rect.c1 - rect.c0 + 1;
  return { rows, cols, total: rows * cols };
}

/** 图鉴键：旋转视为同一种种法 */
export function keyOf(r, c) { return Math.min(r, c) + 'x' + Math.max(r, c); }

/** 在 8×12 田里，乘积为 n 的不同种法（不计旋转） */
export function layoutsFor(n) {
  const out = [];
  for (let r = 1; r <= ROWS; r += 1) for (let c = r; c <= COLS; c += 1) if (r * c === n) out.push([r, c]);
  return out;
}

export function factorPairs(n) {
  const out = [];
  for (let d = 1; d * d <= n; d += 1) if (n % d === 0) out.push([d, n / d]);
  return out;
}

export function isPrime(n) {
  if (!Number.isInteger(n) || n < 2) return false;
  for (let d = 2; d * d <= n; d += 1) if (n % d === 0) return false;
  return true;
}

/**
 * 播种校验。
 * planted: 已播下的矩形数组（含 rows/cols/total/cells）。
 * 返回 { ok, reason }，reason ∈ stone | overlap | split-need-two | split-second | odd-need-24 | size
 */
export function checkPlant(order, rect, planted = []) {
  if (!rect) return { ok: false, reason: 'empty' };
  const cells = rectCells(rect);
  if (cells.some((i) => isStone(order, i))) return { ok: false, reason: 'stone' };
  if (cells.some((i) => planted.some((p) => p.cells.includes(i)))) return { ok: false, reason: 'overlap' };
  const sz = rectSize(rect);
  const current = planted.reduce((a, p) => a + p.total, 0);
  if (order.split) {
    if (current === 0 && sz.total >= order.n) return { ok: false, reason: sz.total === order.n ? 'split-need-two' : 'size', got: sz.total, need: order.n };
    if (current > 0 && current + sz.total !== order.n) return { ok: false, reason: 'split-second', got: sz.total, need: order.n - current };
    return { ok: true, ...sz };
  }
  if (order.odd) {
    if (sz.total !== order.n + 1) return { ok: false, reason: 'odd-need-24', got: sz.total, need: order.n + 1 };
    return { ok: true, ...sz };
  }
  if (sz.total !== order.n) return { ok: false, reason: 'size', got: sz.total, need: order.n };
  return { ok: true, ...sz };
}

/** 浇水交货校验 */
export function checkHarvest(order, planted = []) {
  const total = planted.reduce((a, p) => a + p.total, 0);
  if (!planted.length) return false;
  if (order.split) return planted.length === 2 && total === order.n;
  if (order.odd) return total === order.n + 1;
  return total === order.n;
}

/** 绕田地中心旋转 90°（顺时针）：(r, c) -> (c, ROWS-1-r)，田地变为 COLS 行 × ROWS 列。
 *  为了让旋转后的田仍能放进原来的 8×12 视图，这里返回旋转后的矩形在「转置田」中的坐标。 */
export function rotateRect(rect) {
  return { r0: rect.c0, r1: rect.c1, c0: ROWS - 1 - rect.r1, c1: ROWS - 1 - rect.r0 };
}

/** 交货后小猪吃掉的那一格（小猪订单：24 格中的最后一格） */
export function pigCell(order, planted) {
  if (!order.odd || !planted.length) return -1;
  const all = planted.flatMap((p) => p.cells);
  return all.length === order.n + 1 ? all[all.length - 1] : -1;
}
