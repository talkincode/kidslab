/**
 * Lantern Lane — Pure Mathematical & Scene-Layout Engine for Interval Problems
 * Covers all 5 classic interval scenarios (both ends, no ends, ring, saw cuts, stairs)
 * plus a free exploration sandbox with 4 endpoint rules (both, one, none, ring).
 */

export const RULES = Object.freeze({
  both: {
    id: 'both',
    offset: 1,
    formulaZh: '点数 = 间隔数 + 1',
    formulaEn: 'Points = Gaps + 1',
    closed: false,
    includeStart: true,
    includeEnd: true,
  },
  one: {
    id: 'one',
    offset: 0,
    formulaZh: '点数 = 间隔数',
    formulaEn: 'Points = Gaps',
    closed: false,
    includeStart: true,
    includeEnd: false,
  },
  none: {
    id: 'none',
    offset: -1,
    formulaZh: '点数 = 间隔数 − 1',
    formulaEn: 'Points = Gaps − 1',
    closed: false,
    includeStart: false,
    includeEnd: false,
  },
  ring: {
    id: 'ring',
    offset: 0,
    formulaZh: '点数 = 间隔数（首尾重合）',
    formulaEn: 'Points = Gaps (closed loop)',
    closed: true,
    includeStart: true,
    includeEnd: false,
  },
});

export const STAGES = Object.freeze([
  {
    id: 'street',
    index: 0,
    kind: 'street',
    rule: 'both',
    length: 100,
    spacing: 10,
    intervals: 10,
    expected: 11,
    defaultOrder: 10,
    minOrder: 1,
    maxOrder: 16,
  },
  {
    id: 'bridge',
    index: 1,
    kind: 'bridge',
    rule: 'none',
    length: 50,
    spacing: 10,
    intervals: 5,
    expected: 4,
    defaultOrder: 5,
    minOrder: 1,
    maxOrder: 12,
  },
  {
    id: 'lake',
    index: 2,
    kind: 'lake',
    rule: 'ring',
    length: 60,
    spacing: 10,
    intervals: 6,
    expected: 6,
    defaultOrder: 7,
    minOrder: 1,
    maxOrder: 12,
  },
  {
    id: 'saw',
    index: 3,
    kind: 'saw',
    rule: 'none',
    pieces: 5,
    intervals: 5,
    expected: 4,
    defaultOrder: 5,
    minOrder: 1,
    maxOrder: 10,
  },
  {
    id: 'stairs',
    index: 4,
    kind: 'stairs',
    rule: 'one',
    startFloor: 3,
    endFloor: 8,
    totalFloors: 8,
    intervals: 5,
    expected: 5,
    defaultOrder: 6,
    minOrder: 1,
    maxOrder: 10,
  },
]);

export function getStageById(id) {
  return STAGES.find((s) => s.id === id) || STAGES[0];
}

/**
 * Compute number of equal intervals along a path of totalLength with given spacing.
 */
export function computeIntervals(totalLength, spacing) {
  const L = Number(totalLength);
  const d = Number(spacing);
  if (!Number.isFinite(L) || !Number.isFinite(d) || L <= 0 || d <= 0) {
    throw new RangeError('totalLength and spacing must be positive finite numbers');
  }
  if (L % d !== 0) {
    throw new RangeError('totalLength must be divisible by spacing');
  }
  return L / d;
}

/**
 * Compute expected number of placed items for a rule and interval count.
 */
export function computeExpectedCount(ruleId, intervals) {
  const rule = RULES[ruleId];
  if (!rule) {
    throw new RangeError(`Unknown rule: ${ruleId}`);
  }
  const n = Math.floor(Number(intervals));
  if (!Number.isFinite(n) || n < 1) {
    throw new RangeError('intervals must be an integer >= 1');
  }
  return Math.max(0, n + rule.offset);
}

/**
 * Compute cuts required to saw a log into n equal pieces.
 */
export function computeSawCuts(pieces) {
  const n = Math.floor(Number(pieces));
  if (!Number.isFinite(n) || n < 1) {
    throw new RangeError('pieces must be an integer >= 1');
  }
  return n - 1;
}

/**
 * Compute floor intervals climbed from startFloor to endFloor (endFloor > startFloor).
 */
export function computeStairClimbs(startFloor, endFloor) {
  const a = Math.floor(Number(startFloor));
  const b = Math.floor(Number(endFloor));
  if (!Number.isFinite(a) || !Number.isFinite(b) || a < 1 || b <= a) {
    throw new RangeError('endFloor must be greater than startFloor >= 1');
  }
  return b - a;
}

/**
 * Evaluate a student's ordered count against the expected count of a stage or sandbox config.
 */
export function evaluateOrder(expected, orderCount, intervals = expected) {
  const exp = Math.max(0, Math.floor(Number(expected)));
  const ord = Math.max(0, Math.floor(Number(orderCount)));
  const diff = ord - exp;
  const status = diff === 0 ? 'exact' : diff < 0 ? 'short' : 'extra';
  const placedCount = Math.min(ord, exp);
  const missingCount = Math.max(0, exp - ord);
  const overflowCount = Math.max(0, ord - exp);

  return {
    status,
    expected: exp,
    orderCount: ord,
    intervals,
    diff,
    placedCount,
    missingCount,
    overflowCount,
  };
}

/**
 * Compute 3D slot descriptors for a linear path (street, bridge, or sandbox line).
 * Returns { slots, gaps } where:
 *  - slots: [{ index, markIndex, meters, x, label, isEndpoint, active }]
 *  - gaps:  [{ index, xStart, xEnd, xMid, metersStart, metersEnd }]
 */
export function buildLinearLayout({
  intervals = 10,
  spacing = 10,
  ruleId = 'both',
  span = 14.0,
} = {}) {
  const rule = RULES[ruleId] || RULES.both;
  const n = Math.max(1, Math.min(12, Math.floor(intervals)));
  const stepX = span / n;
  const startX = -span / 2;

  const allMarks = [];
  for (let i = 0; i <= n; i++) {
    const isStart = i === 0;
    const isEnd = i === n;
    const included =
      (isStart && rule.includeStart) ||
      (isEnd && rule.includeEnd) ||
      (!isStart && !isEnd);
    allMarks.push({
      markIndex: i,
      meters: i * spacing,
      x: startX + i * stepX,
      isStart,
      isEnd,
      isEndpoint: isStart || isEnd,
      included,
      label: `${i * spacing}m`,
    });
  }

  const slots = allMarks
    .filter((m) => m.included)
    .map((m, idx) => ({ ...m, slotIndex: idx, number: idx + 1 }));

  const gaps = [];
  for (let i = 0; i < n; i++) {
    const xStart = startX + i * stepX;
    const xEnd = startX + (i + 1) * stepX;
    gaps.push({
      index: i + 1,
      xStart,
      xEnd,
      xMid: (xStart + xEnd) / 2,
      metersStart: i * spacing,
      metersEnd: (i + 1) * spacing,
    });
  }

  return {
    rule: rule.id,
    intervals: n,
    spacing,
    totalLength: n * spacing,
    expected: slots.length,
    allMarks,
    slots,
    gaps,
  };
}

/**
 * Compute 3D slot descriptors for a circular ring layout (Moon Lake or sandbox ring).
 */
export function buildRingLayout({
  intervals = 6,
  spacing = 10,
  radius = 4.6,
} = {}) {
  const n = Math.max(2, Math.min(12, Math.floor(intervals)));
  const slots = [];
  const gaps = [];
  for (let i = 0; i < n; i++) {
    const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
    const nextAngle = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2;
    const midAngle = (angle + nextAngle) / 2;
    slots.push({
      slotIndex: i,
      number: i + 1,
      angle,
      x: Math.cos(angle) * radius,
      z: Math.sin(angle) * radius,
      meters: i * spacing,
      label: `${i * spacing}m`,
      isSeam: i === 0,
    });
    gaps.push({
      index: i + 1,
      angleStart: angle,
      angleEnd: nextAngle,
      midAngle,
      xMid: Math.cos(midAngle) * (radius + 0.55),
      zMid: Math.sin(midAngle) * (radius + 0.55),
    });
  }

  return {
    rule: 'ring',
    intervals: n,
    spacing,
    perimeter: n * spacing,
    expected: n,
    radius,
    slots,
    gaps,
  };
}

/**
 * Compute saw-cut layout for a cylindrical log divided into n equal pieces.
 */
export function buildSawLayout({ pieces = 5, logLength = 9.0 } = {}) {
  const n = Math.max(2, Math.min(10, Math.floor(pieces)));
  const cutsCount = n - 1;
  const pieceLen = logLength / n;
  const startX = -logLength / 2;

  const segments = [];
  for (let i = 0; i < n; i++) {
    segments.push({
      index: i + 1,
      xCenter: startX + (i + 0.5) * pieceLen,
      length: pieceLen,
    });
  }

  const cuts = [];
  for (let i = 1; i < n; i++) {
    cuts.push({
      slotIndex: i - 1,
      number: i,
      x: startX + i * pieceLen,
      label: `#${i}`,
    });
  }

  return {
    pieces: n,
    expected: cutsCount,
    logLength,
    pieceLen,
    segments,
    cuts,
  };
}

/**
 * Compute stair-tower layout for climbing from startFloor to endFloor.
 */
export function buildStairLayout({
  startFloor = 3,
  endFloor = 8,
  totalFloors = 8,
  floorHeight = 0.92,
} = {}) {
  const total = Math.max(endFloor, totalFloors);
  const floors = [];
  for (let f = 1; f <= total; f++) {
    floors.push({
      floor: f,
      y: (f - 1) * floorHeight,
      isStart: f === startFloor,
      isEnd: f === endFloor,
      inClimb: f >= startFloor && f <= endFloor,
      label: `${f}F`,
    });
  }

  const flights = [];
  for (let f = startFloor; f < endFloor; f++) {
    flights.push({
      slotIndex: f - startFloor,
      number: f - startFloor + 1,
      fromFloor: f,
      toFloor: f + 1,
      yStart: (f - 1) * floorHeight,
      yEnd: f * floorHeight,
      yMid: (f - 0.5) * floorHeight,
      label: `${f}→${f + 1}`,
    });
  }

  return {
    startFloor,
    endFloor,
    totalFloors: total,
    floorHeight,
    expected: endFloor - startFloor,
    floors,
    flights,
  };
}

/**
 * Evaluate interactive manual lighting state (array of booleans).
 */
export function evaluateLitMask(litMask, expected) {
  const arr = Array.isArray(litMask) ? litMask : [];
  const litCount = arr.filter(Boolean).length;
  const totalSlots = arr.length;
  return {
    litCount,
    totalSlots,
    expected,
    allLit: totalSlots > 0 && litCount === totalSlots,
    matchesExpected: litCount === expected,
  };
}

export function clampOrder(value, min = 1, max = 16) {
  const v = Math.round(Number(value));
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}
