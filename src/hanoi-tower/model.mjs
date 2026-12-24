/**
 * Pure domain logic for 3D Tower of Hanoi (汉诺塔挑战).
 * Framework-free ES module so both browser UI and Node unit tests import it directly.
 */

export const DISC_PALETTE = [
  '#f43f5e', // 1 - coral rose (smallest)
  '#fb923c', // 2 - warm amber orange
  '#facc15', // 3 - sunlit gold
  '#22c55e', // 4 - jade emerald
  '#06b6d4', // 5 - turquoise cyan
  '#3b82f6', // 6 - cobalt blue
  '#8b5cf6', // 7 - royal violet
  '#ec4899', // 8 - magenta orchid (largest)
];

export const PEG_NAMES = {
  zh: ['A · 起点', 'B · 借用', 'C · 终点'],
  en: ['A · Start', 'B · Spare', 'C · Goal'],
};

export const PEG_SHORT = ['A', 'B', 'C'];

export const MIN_DISCS = 3;
export const MAX_DISCS = 8;

/** Exact minimum moves for n discs: 2^n - 1 */
export function minMoves(n) {
  const count = Math.max(0, Math.floor(Number(n) || 0));
  return Math.pow(2, count) - 1;
}

/** Total legal state count: 3^n */
export function totalStates(n) {
  const count = Math.max(0, Math.floor(Number(n) || 0));
  return Math.pow(3, count);
}

/** Create initial puzzle state with all n discs stacked largest-to-smallest on peg 0 */
export function createInitialPegs(n) {
  const count = Math.min(MAX_DISCS, Math.max(MIN_DISCS, Math.floor(Number(n) || 4)));
  const start = [];
  for (let d = count; d >= 1; d--) start.push(d);
  return [start, [], []];
}

/** Deep-clone pegs array */
export function clonePegs(pegs) {
  return [pegs[0].slice(), pegs[1].slice(), pegs[2].slice()];
}

/** Return top disc number on a peg, or null if empty */
export function topDisc(pegs, pegIdx) {
  const stack = pegs[pegIdx];
  if (!stack || stack.length === 0) return null;
  return stack[stack.length - 1];
}

/**
 * Validate moving the top disc from `from` peg to `to` peg.
 * Returns { ok, reason, disc } where reason is 'same' | 'empty' | 'larger' | 'ok'.
 */
export function validateMove(pegs, from, to) {
  if (from === to) return { ok: false, reason: 'same', disc: null };
  if (from < 0 || from > 2 || to < 0 || to > 2) return { ok: false, reason: 'invalid', disc: null };
  const moving = topDisc(pegs, from);
  if (moving === null) return { ok: false, reason: 'empty', disc: null };
  const destTop = topDisc(pegs, to);
  if (destTop !== null && moving > destTop) {
    return { ok: false, reason: 'larger', disc: moving, blocking: destTop };
  }
  return { ok: true, reason: 'ok', disc: moving };
}

/** Apply a validated move immutably, returning new pegs array (or null if illegal). */
export function applyMove(pegs, from, to) {
  const check = validateMove(pegs, from, to);
  if (!check.ok) return null;
  const next = clonePegs(pegs);
  const disc = next[from].pop();
  next[to].push(disc);
  return next;
}

/** Check whether all n discs are legally stacked on target peg (default 2 = C). */
export function isSolved(pegs, n, target = 2) {
  if (!pegs[target] || pegs[target].length !== n) return false;
  for (let i = 0; i < n; i++) {
    if (pegs[target][i] !== n - i) return false;
  }
  return true;
}

/**
 * Generate the unique optimal move sequence from `from` to `to` using `aux`.
 * Each item: { from, to, disc, stage: 'top-to-aux' | 'bottom-to-goal' | 'aux-to-goal' }.
 */
export function generateOptimalMoves(n, from = 0, to = 2, aux = 1) {
  const moves = [];
  function rec(k, a, b, c, topStage) {
    if (k <= 0) return;
    rec(k - 1, a, c, b, topStage === 'root' ? 'top-to-aux' : topStage);
    moves.push({
      from: a,
      to: b,
      disc: k,
      stage: topStage === 'root' ? 'bottom-to-goal' : topStage,
    });
    rec(k - 1, c, b, a, topStage === 'root' ? 'aux-to-goal' : topStage);
  }
  rec(n, from, to, aux, 'root');
  return moves;
}

/**
 * Compute the EXACT optimal remaining moves from ANY legal peg configuration to `target`.
 * Uses the classic recursive backward deduction in O(n) time — guaranteed shortest path.
 */
export function solveFromState(pegs, target = 2) {
  const discPeg = new Map();
  let n = 0;
  for (let p = 0; p < 3; p++) {
    for (const d of pegs[p]) {
      discPeg.set(d, p);
      if (d > n) n = d;
    }
  }
  if (n === 0) return [];

  const moves = [];
  function plan(k, goalPeg) {
    if (k <= 0) return;
    const curPeg = discPeg.get(k);
    if (curPeg === goalPeg) {
      plan(k - 1, goalPeg);
    } else {
      const auxPeg = 3 - curPeg - goalPeg;
      plan(k - 1, auxPeg);
      moves.push({ from: curPeg, to: goalPeg, disc: k });
      discPeg.set(k, goalPeg);
      plan(k - 1, goalPeg);
    }
  }
  plan(n, target);
  return moves;
}

/** Return the next optimal hint move from the current state, or null if already solved. */
export function getNextHint(pegs, target = 2) {
  const plan = solveFromState(pegs, target);
  if (plan.length === 0) return null;
  return { ...plan[0], remaining: plan.length };
}

/** Return the 3 high-level recursion stages for n discs */
export function getRecursionStages(n) {
  const sub = Math.max(0, n - 1);
  const subMoves = minMoves(sub);
  return [
    { id: 'top-to-aux', discRange: sub > 0 ? `1..${sub}` : '-', from: 0, to: 1, moves: subMoves },
    { id: 'bottom-to-goal', discRange: `${n}`, from: 0, to: 2, moves: 1 },
    { id: 'aux-to-goal', discRange: sub > 0 ? `1..${sub}` : '-', from: 1, to: 2, moves: subMoves },
  ];
}

/** Efficiency & star rating when a run completes */
export function evaluateRun(moves, n) {
  const opt = minMoves(n);
  if (moves <= 0) return { optimal: opt, efficiency: 0, stars: 0, perfect: false };
  const efficiency = Math.min(100, Math.round((opt / moves) * 100));
  const perfect = moves === opt;
  const stars = perfect ? 3 : efficiency >= 75 ? 2 : 1;
  return { optimal: opt, efficiency, stars, perfect };
}

/** Compute the iconic 64-disc Brahma legend duration (1 move/second) using BigInt */
export function brahmaLegendStats() {
  const moves = (1n << 64n) - 1n; // 18,446,744,073,709,551,615
  const secsPerYear = 365n * 24n * 3600n + 6n * 3600n; // ~365.25 days
  const years = Number(moves / secsPerYear);
  const universeAgeYears = 13.8e9;
  return {
    movesText: moves.toString(),
    yearsApproxBillion: Math.round((years / 1e9) * 10) / 10, // ~584.5B years
    universeMultiple: Math.round(years / universeAgeYears),
  };
}

/**
 * Geometric radius and height of disc `d` (1 = smallest, n = largest)
 * so discs visually taper harmoniously on the 3D turned-brass pegs.
 */
export function discDimensions(d, n) {
  const minR = 0.42;
  const maxR = 1.24;
  const t = n <= 1 ? 0.5 : (d - 1) / (n - 1);
  const outerRadius = minR + t * (maxR - minR);
  const height = n >= 7 ? 0.25 : n >= 5 ? 0.29 : 0.34;
  return {
    outerRadius,
    innerRadius: 0.145,
    height,
    color: DISC_PALETTE[(d - 1) % DISC_PALETTE.length],
  };
}

/**
 * Determine which recursion stage a move index belongs to inside the optimal sequence of n discs.
 */
export function stageForMoveIndex(idx, n) {
  const sub = minMoves(n - 1);
  if (idx < sub) return 0;
  if (idx === sub) return 1;
  return 2;
}
