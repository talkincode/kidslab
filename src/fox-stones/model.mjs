/* ============================================================
   狐狸的石子 · 纯博弈逻辑（无 DOM / 无 Three.js）
   减法博弈（subtraction game）：每次拿 1..max 颗，
   普通规则「拿到最后一颗赢」，反转局 misère「拿到最后一颗输」。
   ============================================================ */

export const MODES = [
  { id: 'classic', max: 3, misere: false, chooser: false, setup: false },
  { id: 'max4', max: 4, misere: false, chooser: false, setup: false },
  { id: 'misere', max: 3, misere: true, chooser: false, setup: false },
  { id: 'chooser', max: 3, misere: false, chooser: true, setup: false },
  { id: 'setup', max: 3, misere: false, chooser: false, setup: true },
];

export const SETUP_RANGE = [7, 29];
export const CUSTOM_LIMITS = { minStones: 3, maxStones: 30, minMax: 1, maxMax: 5 };

export function modeById(id) { return MODES.find((m) => m.id === id) || MODES[0]; }
export function base(max) { return max + 1; }

/** 轮到行动的一方必败（双方都最优时）的局面，课件里叫「坑位」。0 颗不是行动局面。 */
export function isPit(n, max, misere = false) {
  if (n <= 0) return false;
  const b = base(max);
  return misere ? n % b === 1 : n % b === 0;
}

/** 某局面下所有能让对手陷入坑位的合法拿法 */
export function winningTakes(n, max, misere = false) {
  const out = [];
  const top = Math.min(max, n);
  for (let take = 1; take <= top; take += 1) {
    const left = n - take;
    if (left === 0) { if (!misere) out.push(take); continue; }
    if (isPit(left, max, misere)) out.push(take);
  }
  return out;
}

/** 最优拿法；当前是坑位（或没有必胜步）时返回 null */
export function bestTake(n, max, misere = false) {
  const w = winningTakes(n, max, misere);
  return w.length ? w[0] : null;
}

/** 狐狸的策略：有必胜步就走必胜步，否则随机走一个合法拿法 */
export function foxTake(n, max, misere = false, rnd = Math.random) {
  const b = bestTake(n, max, misere);
  if (b) return b;
  const top = Math.min(max, n);
  return Math.min(top, 1 + Math.floor(rnd() * top));
}

export function legalTake(take, stones, max) {
  return Number.isInteger(take) && take >= 1 && take <= max && take <= stones;
}

/** 终局判定：stones 归零后，最后行动者 actorSide 是否让「人类一侧」获胜 */
export function humanWinsAtEnd(actorSide, misere, setup = false) {
  const humanSide = actorSide === 'human' || actorSide === 'rabbit' || actorSide === 'p1';
  if (setup) return humanSide;
  return misere ? !humanSide : humanSide;
}

/** 开局石子数：第一局经典固定 9 颗；之后最多 4 颗模式 16–21，其余 13–21 */
export function startCount(modeId, games, rnd = Math.random) {
  if (games === 0 && modeId === 'classic') return 9;
  const min = modeId === 'max4' ? 16 : 13;
  const max = 21;
  return min + Math.floor(rnd() * (max - min + 1));
}

/**
 * 原版规则：若开局对先手是坑位，就让狐狸先拿，这样孩子总有机会靠策略获胜。
 * 「谁先拿？」由孩子自己选；「教兔子」由兔子（孩子指挥）先拿。
 */
export function foxStartsOpening(n, mode) {
  if (mode.chooser || mode.setup) return false;
  return isPit(n, mode.max, mode.misere);
}

/**
 * 把 n 颗石子按「一组 base 颗」分组，用于 3D 分组光环。
 * 普通规则：完整的 base 颗一组；余数 r 就是应该拿走的颗数。
 * 反转局：先留出 1 颗「最后一颗」单独放，其余按 base 分组。
 * 返回 groups: [{ start, size, full }]，按石子序号 0..n-1。
 */
export function groupLayout(n, max, misere = false) {
  const b = base(max);
  const groups = [];
  let i = 0;
  if (misere && n >= 1) { groups.push({ start: 0, size: 1, full: false, lone: true }); i = 1; }
  while (i < n) {
    const size = Math.min(b, n - i);
    groups.push({ start: i, size, full: size === b });
    i += size;
  }
  return groups;
}

/** 余数：普通规则 n mod base；反转局 (n-1) mod base */
export function remainder(n, max, misere = false) {
  const b = base(max);
  return misere ? (Math.max(0, n - 1)) % b : n % b;
}

/** 规律透视：返回 { pit, take, leave, base, rem } */
export function insight(n, max, misere = false) {
  const take = bestTake(n, max, misere);
  return { pit: isPit(n, max, misere), take, leave: take ? n - take : null, base: base(max), rem: remainder(n, max, misere) };
}

/** 对任意局面的胜负（动态规划，独立于公式，用于校验与自由规则） */
export function firstPlayerWins(n, max, misere = false) {
  if (n <= 0) return misere ? true : false; // 面对 0 颗：普通规则下上一位已拿走最后一颗；misère 下上一位输了
  const win = new Array(n + 1).fill(false);
  for (let k = 1; k <= n; k += 1) {
    for (let take = 1; take <= Math.min(max, k); take += 1) {
      const left = k - take;
      if (left === 0) { if (!misere) { win[k] = true; break; } continue; }
      if (!win[left]) { win[k] = true; break; }
    }
  }
  return win[n];
}

export function clampCustom(cfg) {
  const L = CUSTOM_LIMITS;
  const clamp = (v, a, b, d) => { const x = Math.round(Number(v)); return Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : d; };
  return {
    stones: clamp(cfg?.stones, L.minStones, L.maxStones, 12),
    max: clamp(cfg?.max, L.minMax, L.maxMax, 3),
    misere: Boolean(cfg?.misere),
    first: cfg?.first === 'fox' || cfg?.first === 'p2' ? cfg.first : 'human',
    opponent: cfg?.opponent === 'duo' ? 'duo' : 'fox',
  };
}
