// Pure-function Decimal Place-Value & Carry/Borrow Engine for Carry-Over Factory

export const PLACE_VALUES = [1000, 100, 10, 1];
export const PLACE_KEYS = ['thousands', 'hundreds', 'tens', 'ones'];

export const ORDERS = [
  { id: 'order-1', a: 47, b: 38, op: 'add', badge: 'carry-1', magic: false },
  { id: 'order-2', a: 68, b: 57, op: 'add', badge: 'carry-2', magic: false },
  { id: 'order-3', a: 286, b: 175, op: 'add', badge: 'carry-3', magic: false },
  { id: 'order-4', a: 999, b: 1, op: 'add', badge: 'chain', magic: true },
  { id: 'order-5', a: 83, b: 47, op: 'subtract', badge: 'borrow-1', magic: false },
  { id: 'order-6', a: 302, b: 178, op: 'subtract', badge: 'borrow-zero', magic: false },
];

export function splitDigits(n) {
  const clamped = Math.max(0, Math.min(9999, Math.trunc(Number(n) || 0)));
  return [
    Math.floor(clamped / 1000) % 10,
    Math.floor(clamped / 100) % 10,
    Math.floor(clamped / 10) % 10,
    clamped % 10,
  ];
}

export function evaluateValue(counts) {
  if (!Array.isArray(counts) || counts.length !== 4) return 0;
  return (
    counts[0] * 1000 +
    counts[1] * 100 +
    counts[2] * 10 +
    counts[3]
  );
}

export function isNormalized(counts) {
  return Array.isArray(counts) && counts.length === 4 && counts.every((c) => c >= 0 && c <= 9);
}

export function canCarry(counts, index) {
  return index >= 1 && index <= 3 && counts[index] >= 10 && counts[index - 1] < 99;
}

export function canBorrow(counts, index) {
  return index >= 0 && index <= 2 && counts[index] > 0;
}

export function findOverflowPlace(counts) {
  for (let i = 3; i >= 1; i--) {
    if (counts[i] >= 10) return i;
  }
  return -1;
}

export function findShortagePlace(counts, demand) {
  for (let i = 3; i >= 0; i--) {
    if (counts[i] < demand[i]) return i;
  }
  return -1;
}

export function findBorrowSource(counts, demand) {
  const shortIdx = findShortagePlace(counts, demand);
  if (shortIdx === -1) return -1;
  // Find the nearest higher place that has at least 1 block to split down
  for (let i = shortIdx - 1; i >= 0; i--) {
    if (counts[i] > 0) return i;
  }
  return -1;
}

export function createOrderState(orderIndex = 0) {
  const idx = ((orderIndex % ORDERS.length) + ORDERS.length) % ORDERS.length;
  const order = ORDERS[idx];
  return createProblemState({
    mode: 'orders',
    orderIndex: idx,
    a: order.a,
    b: order.b,
    op: order.op,
    magic: Boolean(order.magic),
  });
}

export function createProblemState({ mode = 'orders', orderIndex = 0, a = 47, b = 38, op = 'add', magic = false } = {}) {
  const safeOp = op === 'subtract' ? 'subtract' : 'add';
  let safeA = Math.max(0, Math.min(999, Math.trunc(Number(a) || 0)));
  let safeB = Math.max(0, Math.min(999, Math.trunc(Number(b) || 0)));
  if (safeOp === 'subtract' && safeB > safeA) {
    [safeA, safeB] = [safeB, safeA];
  }
  return {
    mode,
    orderIndex,
    a: safeA,
    b: safeB,
    op: safeOp,
    magic,
    phase: 'ready', // 'ready' | 'work' | 'done'
    counts: splitDigits(safeA),
    demand: [0, 0, 0, 0],
    carryMarks: [0, 0, 0, 0], // how many carries arrived at each place
    borrowMarks: [0, 0, 0, 0], // how many borrows were taken from each place
    stepsTaken: 0,
    expectedAnswer: safeOp === 'add' ? safeA + safeB : safeA - safeB,
  };
}

export function createSandboxState(initialValue = 128) {
  return {
    mode: 'sandbox',
    orderIndex: 0,
    a: initialValue,
    b: 0,
    op: 'free',
    magic: false,
    phase: 'free',
    counts: splitDigits(initialValue),
    demand: [0, 0, 0, 0],
    carryMarks: [0, 0, 0, 0],
    borrowMarks: [0, 0, 0, 0],
    stepsTaken: 0,
    expectedAnswer: initialValue,
  };
}

export function loadSecondOperand(state) {
  if (state.phase !== 'ready') return state;
  const bDigits = splitDigits(state.b);
  if (state.op === 'add') {
    const nextCounts = state.counts.map((c, i) => c + bDigits[i]);
    return {
      ...state,
      phase: 'work',
      counts: nextCounts,
      demand: [0, 0, 0, 0],
      stepsTaken: state.stepsTaken + 1,
    };
  }
  // subtract: hang demand tags
  return {
    ...state,
    phase: 'work',
    demand: bDigits,
    stepsTaken: state.stepsTaken + 1,
  };
}

export function applyCarry(state, fromIndex) {
  if (!canCarry(state.counts, fromIndex)) return null;
  const nextCounts = [...state.counts];
  const nextCarries = [...state.carryMarks];
  nextCounts[fromIndex] -= 10;
  nextCounts[fromIndex - 1] += 1;
  nextCarries[fromIndex - 1] += 1;
  return {
    ...state,
    counts: nextCounts,
    carryMarks: nextCarries,
    stepsTaken: state.stepsTaken + 1,
  };
}

export function applyBorrow(state, fromIndex) {
  if (!canBorrow(state.counts, fromIndex)) return null;
  const nextCounts = [...state.counts];
  const nextBorrows = [...state.borrowMarks];
  nextCounts[fromIndex] -= 1;
  nextCounts[fromIndex + 1] += 10;
  nextBorrows[fromIndex] += 1;
  return {
    ...state,
    counts: nextCounts,
    borrowMarks: nextBorrows,
    stepsTaken: state.stepsTaken + 1,
  };
}

export function adjustSandboxPlace(state, index, delta) {
  if (state.mode !== 'sandbox' || state.phase !== 'free') return state;
  if (index < 0 || index > 3) return state;
  const nextCounts = [...state.counts];
  const nextVal = Math.max(0, Math.min(25, nextCounts[index] + delta));
  if (nextVal === nextCounts[index]) return state;
  nextCounts[index] = nextVal;
  return {
    ...state,
    counts: nextCounts,
    expectedAnswer: evaluateValue(nextCounts),
    stepsTaken: state.stepsTaken + 1,
  };
}

export function inspectOrShip(state) {
  if (state.phase !== 'work') {
    return { ok: false, reason: 'not-working', state };
  }
  if (state.op === 'add') {
    const overflow = findOverflowPlace(state.counts);
    if (overflow !== -1) {
      return { ok: false, reason: 'overflow', place: overflow, state };
    }
    const answer = evaluateValue(state.counts);
    return {
      ok: answer === state.expectedAnswer,
      reason: answer === state.expectedAnswer ? 'approved' : 'mismatch',
      answer,
      state: {
        ...state,
        phase: 'done',
        stepsTaken: state.stepsTaken + 1,
      },
    };
  }
  // subtract
  const shortage = findShortagePlace(state.counts, state.demand);
  if (shortage !== -1) {
    return { ok: false, reason: 'shortage', place: shortage, state };
  }
  const remaining = state.counts.map((c, i) => c - state.demand[i]);
  const overflow = findOverflowPlace(remaining);
  if (overflow !== -1) {
    return { ok: false, reason: 'overflow', place: overflow, state };
  }
  const answer = evaluateValue(remaining);
  return {
    ok: answer === state.expectedAnswer,
    reason: answer === state.expectedAnswer ? 'approved' : 'mismatch',
    answer,
    shipped: [...state.demand],
    state: {
      ...state,
      counts: remaining,
      demand: [0, 0, 0, 0],
      phase: 'done',
      stepsTaken: state.stepsTaken + 1,
    },
  };
}

export function getNextRecommendedAction(state) {
  if (state.phase === 'free') {
    const overflow = findOverflowPlace(state.counts);
    if (overflow !== -1) return { type: 'carry', index: overflow };
    return { type: 'explore', index: -1 };
  }
  if (state.phase === 'ready') {
    return { type: 'load', index: -1 };
  }
  if (state.phase === 'done') {
    return { type: 'next', index: -1 };
  }
  if (state.op === 'add') {
    const overflow = findOverflowPlace(state.counts);
    if (overflow !== -1) return { type: 'carry', index: overflow };
    return { type: 'inspect', index: -1 };
  }
  // subtract
  const shortage = findShortagePlace(state.counts, state.demand);
  if (shortage !== -1) {
    const src = findBorrowSource(state.counts, state.demand);
    return { type: 'borrow', index: src, target: shortage };
  }
  return { type: 'ship', index: -1 };
}

export function getVerticalEquation(state) {
  const aDigits = splitDigits(state.a);
  const bDigits = splitDigits(state.b);
  const active = getNextRecommendedAction(state);

  // Determine how many columns to show (at least 2, or enough for max value)
  const maxVal = Math.max(
    state.a,
    state.b,
    state.expectedAnswer,
    evaluateValue(state.counts),
  );
  const startCol = maxVal >= 1000 || state.counts[0] > 0 ? 0 : maxVal >= 100 || state.counts[1] > 0 ? 1 : 2;

  const resultDigits = state.counts.map((c, i) => {
    if (state.phase === 'ready') return null;
    if (state.phase === 'done') return c;
    if (state.op === 'add') return c;
    // subtract in work phase: show remaining if >= demand, else '?'
    return c >= state.demand[i] ? c - state.demand[i] : null;
  });

  return {
    op: state.op,
    phase: state.phase,
    startCol,
    aDigits,
    bDigits,
    carryMarks: [...state.carryMarks],
    borrowMarks: [...state.borrowMarks],
    counts: [...state.counts],
    demand: [...state.demand],
    resultDigits,
    activePlace: active.index,
    targetPlace: active.target ?? -1,
    actionType: active.type,
    value: evaluateValue(state.counts),
    expectedAnswer: state.expectedAnswer,
  };
}
