/**
 * Pure-function variable & assignment engine for The Wizard's Jars (巫师的罐子).
 * Covers RHS-before-LHS evaluation, sequential state updates, temporary-variable swap,
 * twin-variable synthesis, and free-form 3D alchemy jar pouring.
 */

export const JAR_META = Object.freeze({
  coins: { id: 'coins', max: 20, color: 0xf5b82e, emissive: 0x9a5b08, accent: '#f5b82e', icon: '🪙' },
  anger: { id: 'anger', max: 24, color: 0xf2553a, emissive: 0x8f1d0e, accent: '#f2553a', icon: '🐉' },
  red: { id: 'red', max: 12, color: 0xe63956, emissive: 0x881337, accent: '#e63956', icon: '🔴' },
  blue: { id: 'blue', max: 12, color: 0x3b82f6, emissive: 0x1d4ed8, accent: '#3b82f6', icon: '🔵' },
  temp: { id: 'temp', max: 12, color: 0xa855f7, emissive: 0x581c87, accent: '#a855f7', icon: '✨' },
  sun: { id: 'sun', max: 24, color: 0xfbbf24, emissive: 0x92400e, accent: '#fbbf24', icon: '☀️' },
  moon: { id: 'moon', max: 24, color: 0x38bdf8, emissive: 0x0369a1, accent: '#38bdf8', icon: '🌙' },
  a: { id: 'a', max: 24, color: 0x10b981, emissive: 0x065f46, accent: '#10b981', icon: '🧪' },
  b: { id: 'b', max: 24, color: 0x60a5fa, emissive: 0x1e40af, accent: '#60a5fa', icon: '⚗️' },
});

export const CARDS = Object.freeze({
  add5: {
    id: 'add5',
    target: 'coins',
    source: null,
    isPour: false,
    evalRhs: (s) => (s.coins ?? 0) + 5,
    rhsDesc: (s) => `${s.coins} + 5`,
  },
  set5: {
    id: 'set5',
    target: 'coins',
    source: null,
    isPour: false,
    isLiteralOverwrite: true,
    evalRhs: () => 5,
    rhsDesc: () => '5',
  },
  sub5: {
    id: 'sub5',
    target: 'coins',
    source: null,
    isPour: false,
    evalRhs: (s) => Math.max(0, (s.coins ?? 0) - 5),
    rhsDesc: (s) => `${s.coins} - 5`,
  },
  calm3: {
    id: 'calm3',
    target: 'anger',
    source: null,
    isPour: false,
    evalRhs: (s) => Math.max(0, (s.anger ?? 0) - 3),
    rhsDesc: (s) => `${s.anger} - 3`,
  },
  doubleAnger: {
    id: 'doubleAnger',
    target: 'anger',
    source: null,
    isPour: false,
    evalRhs: (s) => (s.anger ?? 0) + (s.anger ?? 0),
    rhsDesc: (s) => `${s.anger} + ${s.anger}`,
  },
  add3: {
    id: 'add3',
    target: 'anger',
    source: null,
    isPour: false,
    evalRhs: (s) => (s.anger ?? 0) + 3,
    rhsDesc: (s) => `${s.anger} + 3`,
  },
  set2: {
    id: 'set2',
    target: 'anger',
    source: null,
    isPour: false,
    isLiteralOverwrite: true,
    evalRhs: () => 2,
    rhsDesc: () => '2',
  },
  tempRed: {
    id: 'tempRed',
    target: 'temp',
    source: 'red',
    isPour: true,
    evalRhs: (s) => s.red,
    rhsDesc: (s) => `${s.red ?? '∅'}`,
  },
  redBlue: {
    id: 'redBlue',
    target: 'red',
    source: 'blue',
    isPour: true,
    evalRhs: (s) => s.blue,
    rhsDesc: (s) => `${s.blue ?? '∅'}`,
  },
  blueTemp: {
    id: 'blueTemp',
    target: 'blue',
    source: 'temp',
    isPour: true,
    evalRhs: (s) => s.temp,
    rhsDesc: (s) => `${s.temp ?? '∅'}`,
  },
  blueRed: {
    id: 'blueRed',
    target: 'blue',
    source: 'red',
    isPour: true,
    evalRhs: (s) => s.red,
    rhsDesc: (s) => `${s.red ?? '∅'}`,
  },
  sunAddMoon: {
    id: 'sunAddMoon',
    target: 'sun',
    source: 'moon',
    isPour: true,
    evalRhs: (s) => (s.sun ?? 0) + (s.moon ?? 0),
    rhsDesc: (s) => `${s.sun} + ${s.moon}`,
  },
  moonDoubleSun: {
    id: 'moonDoubleSun',
    target: 'moon',
    source: 'sun',
    isPour: true,
    evalRhs: (s) => (s.sun ?? 0) + (s.sun ?? 0),
    rhsDesc: (s) => `${s.sun} + ${s.sun}`,
  },
  moonAddSun: {
    id: 'moonAddSun',
    target: 'moon',
    source: 'sun',
    isPour: true,
    evalRhs: (s) => (s.moon ?? 0) + (s.sun ?? 0),
    rhsDesc: (s) => `${s.moon} + ${s.sun}`,
  },
  sunSet10: {
    id: 'sunSet10',
    target: 'sun',
    source: null,
    isPour: false,
    isLiteralOverwrite: true,
    evalRhs: () => 10,
    rhsDesc: () => '10',
  },
});

export const LEVELS = Object.freeze([
  {
    id: 'coins',
    initial: Object.freeze({ coins: 8 }),
    jars: Object.freeze(['coins']),
    slots: 1,
    cards: Object.freeze(['add5', 'set5', 'sub5']),
    answer: Object.freeze(['add5']),
    target: Object.freeze({ coins: 13 }),
  },
  {
    id: 'dragon',
    initial: Object.freeze({ anger: 10 }),
    jars: Object.freeze(['anger']),
    slots: 2,
    cards: Object.freeze(['calm3', 'doubleAnger', 'add3', 'set2']),
    answer: Object.freeze(['calm3', 'doubleAnger']),
    target: Object.freeze({ anger: 14 }),
    intermediateCheck: (steps) => steps.length >= 1 && steps[0].after.anger === 7,
  },
  {
    id: 'swap',
    initial: Object.freeze({ red: 3, temp: null, blue: 8 }),
    jars: Object.freeze(['red', 'temp', 'blue']),
    slots: 3,
    cards: Object.freeze(['tempRed', 'redBlue', 'blueTemp', 'blueRed']),
    answer: Object.freeze(['tempRed', 'redBlue', 'blueTemp']),
    target: Object.freeze({ red: 8, blue: 3 }),
  },
  {
    id: 'alchemy',
    initial: Object.freeze({ sun: 4, moon: 6 }),
    jars: Object.freeze(['sun', 'moon']),
    slots: 2,
    cards: Object.freeze(['sunAddMoon', 'moonDoubleSun', 'moonAddSun', 'sunSet10']),
    answer: Object.freeze(['sunAddMoon', 'moonDoubleSun']),
    target: Object.freeze({ sun: 10, moon: 20 }),
  },
]);

export const SANDBOX_INITIAL = Object.freeze({ a: 6, temp: null, b: 9 });
export const SANDBOX_JARS = Object.freeze(['a', 'temp', 'b']);

export function cloneState(state) {
  return { ...state };
}

export function getLevelById(id) {
  return LEVELS.find((lvl) => lvl.id === id) || LEVELS[0];
}

export function getLevelIndexById(id) {
  const idx = LEVELS.findIndex((lvl) => lvl.id === id);
  return idx >= 0 ? idx : 0;
}

export function applyCard(state, cardId) {
  const card = CARDS[cardId];
  if (!card) {
    throw new Error(`Unknown card: ${cardId}`);
  }
  const before = cloneState(state);
  const rhsValue = card.evalRhs(before);
  const rhsExpr = card.rhsDesc(before);
  const after = cloneState(before);
  const prevTargetVal = before[card.target];
  after[card.target] = rhsValue;

  return {
    cardId,
    target: card.target,
    source: card.source,
    isPour: Boolean(card.isPour),
    isLiteralOverwrite: Boolean(card.isLiteralOverwrite),
    before,
    after,
    prevTargetVal,
    rhsValue,
    rhsExpr,
    changed: prevTargetVal !== rhsValue,
  };
}

export function evaluateScript(levelId, script) {
  const level = getLevelById(levelId);
  const steps = [];
  let current = cloneState(level.initial);

  for (let i = 0; i < script.length; i += 1) {
    const step = applyCard(current, script[i]);
    steps.push({ line: i + 1, ...step });
    current = step.after;
  }

  if (script.length < level.slots) {
    return {
      passed: false,
      failureReason: 'incomplete',
      steps,
      finalState: current,
      optimalUsed: false,
    };
  }

  let targetMatched = true;
  for (const [key, expected] of Object.entries(level.target)) {
    if (current[key] !== expected) {
      targetMatched = false;
      break;
    }
  }

  const intermediateOk = level.intermediateCheck ? level.intermediateCheck(steps) : true;
  const passed = targetMatched && intermediateOk;

  let failureReason = null;
  if (!passed) {
    if (level.id === 'coins' && script.includes('set5')) {
      failureReason = 'overwrite_literal';
    } else if (level.id === 'dragon' && !intermediateOk) {
      failureReason = 'wrong_order';
    } else if (level.id === 'swap' && current.red === current.blue) {
      failureReason = 'value_lost';
    } else {
      failureReason = 'wrong_target';
    }
  }

  const optimalUsed =
    passed &&
    script.length === level.answer.length &&
    script.every((id, idx) => id === level.answer[idx]);

  return {
    passed,
    failureReason,
    steps,
    finalState: current,
    optimalUsed,
  };
}

export function applySandboxPour(state, sourceJar, targetJar) {
  if (!sourceJar || !targetJar || sourceJar === targetJar) {
    return { valid: false, before: cloneState(state), after: cloneState(state), rhsValue: null, source: sourceJar, target: targetJar };
  }
  if (!(sourceJar in state) || !(targetJar in state)) {
    return { valid: false, before: cloneState(state), after: cloneState(state), rhsValue: null, source: sourceJar, target: targetJar };
  }
  const before = cloneState(state);
  const rhsValue = before[sourceJar];
  const after = cloneState(before);
  after[targetJar] = rhsValue;

  return {
    valid: true,
    before,
    after,
    source: sourceJar,
    target: targetJar,
    rhsValue,
    prevTargetVal: before[targetJar],
    isPour: true,
  };
}

export function applySandboxOp(state, opId) {
  const before = cloneState(state);
  const after = cloneState(before);
  const clampVal = (v) => Math.max(0, Math.min(24, v));

  switch (opId) {
    case 'aPlus3':
      after.a = clampVal((before.a ?? 0) + 3);
      return { valid: true, opId, target: 'a', source: null, isPour: false, before, after, rhsValue: after.a, rhsExpr: `${before.a ?? 0} + 3` };
    case 'aDouble':
      after.a = clampVal((before.a ?? 0) * 2);
      return { valid: true, opId, target: 'a', source: null, isPour: false, before, after, rhsValue: after.a, rhsExpr: `${before.a ?? 0} × 2` };
    case 'bMinus2':
      after.b = clampVal((before.b ?? 0) - 2);
      return { valid: true, opId, target: 'b', source: null, isPour: false, before, after, rhsValue: after.b, rhsExpr: `${before.b ?? 0} - 2` };
    case 'aAddB':
      after.a = clampVal((before.a ?? 0) + (before.b ?? 0));
      return { valid: true, opId, target: 'a', source: 'b', isPour: true, before, after, rhsValue: after.a, rhsExpr: `${before.a ?? 0} + ${before.b ?? 0}` };
    case 'clearTemp':
      after.temp = null;
      return { valid: true, opId, target: 'temp', source: null, isPour: false, before, after, rhsValue: null, rhsExpr: '∅' };
    default:
      return { valid: false, opId, target: null, source: null, isPour: false, before, after, rhsValue: null, rhsExpr: '' };
  }
}

export function computeLiquidRatio(value, maxCapacity = 20) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return 0;
  }
  const n = Number(value);
  if (n <= 0) return 0;
  const raw = n / Math.max(1, maxCapacity);
  return Math.min(0.94, Math.max(0.12, raw));
}

export function computeJarPositions(jarIds) {
  const count = jarIds.length;
  if (count === 1) {
    return [{ id: jarIds[0], x: 0, z: 0 }];
  }
  if (count === 2) {
    return [
      { id: jarIds[0], x: -1.85, z: 0.1 },
      { id: jarIds[1], x: 1.85, z: 0.1 },
    ];
  }
  // 3 jars: slight crescent arc on the alchemy table for great depth & readability
  const spacing = 2.45;
  return jarIds.map((id, idx) => {
    const offset = idx - (count - 1) / 2;
    return {
      id,
      x: Number((offset * spacing).toFixed(3)),
      z: idx === 1 ? -0.35 : 0.25,
    };
  });
}
