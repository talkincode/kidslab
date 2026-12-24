/**
 * Pure mathematical & geometric engine for Square Root Builder (平方根建筑师).
 * Zero DOM / Three.js dependencies so every calculation is unit-testable.
 */

export const MAX_AREA = 1_000_000_000_000;
export const MAX_TILE_AREA = 100;

export const QUICK_PRESETS = [9, 16, 20, 49, 72, 144];

export const PYTHAGOREAN_PRESETS = [
  { id: 'sqrt2', p: 1, q: 1, area: 2 },
  { id: 'sqrt5', p: 2, q: 1, area: 5 },
  { id: 'sqrt8', p: 2, q: 2, area: 8 },
  { id: 'sqrt10', p: 3, q: 1, area: 10 },
  { id: 'sqrt13', p: 3, q: 2, area: 13 },
  { id: 'sqrt18', p: 3, q: 3, area: 18 },
  { id: 'sqrt20', p: 4, q: 2, area: 20 },
];

export const CHALLENGES = [
  { id: 'c1', area: 49, answer: 1, mode: 'tiles' },
  { id: 'c2', area: 20, answer: 1, mode: 'tiles' },
  { id: 'c3', area: 72, answer: 1, mode: 'tiles' },
  { id: 'c4', area: 10, answer: 1, mode: 'babylonian' },
  { id: 'c5', area: 144, answer: 2, mode: 'tiles' },
  { id: 'c6', area: 5, answer: 1, mode: 'pythagorean', p: 2, q: 1 },
];

/**
 * Format a number cleanly without trailing zeros.
 */
export function formatNumber(value, digits = 4) {
  if (!Number.isFinite(value)) return '—';
  if (Object.is(value, -0) || Math.abs(value) < 1e-12) return '0';
  if (Math.abs(value) >= 1e9) {
    return value.toLocaleString('en-US', { maximumFractionDigits: 2 });
  }
  const rounded = Number(value.toFixed(digits));
  if (Number.isInteger(rounded)) return String(rounded);
  return String(rounded);
}

/**
 * Parse and validate an area input string or number.
 */
export function parseAreaInput(raw) {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) return { ok: false, error: 'invalid' };
    if (raw < 0) return { ok: false, error: 'negative' };
    if (raw > MAX_AREA) return { ok: false, error: 'tooLarge' };
    return { ok: true, value: raw };
  }
  const text = String(raw ?? '').trim();
  if (!text) return { ok: false, error: 'empty' };
  const normalized = text.replace(/,/g, '');
  const value = Number(normalized);
  if (!Number.isFinite(value)) return { ok: false, error: 'invalid' };
  if (value < 0) return { ok: false, error: 'negative' };
  if (value > MAX_AREA) return { ok: false, error: 'tooLarge' };
  return { ok: true, value };
}

/**
 * Simplify √n for a non-negative integer n into k√m where m is square-free.
 */
export function simplifyRadical(n) {
  if (!Number.isInteger(n) || n < 0) {
    return null;
  }
  if (n === 0) {
    return { outside: 0, inside: 0, exact: true, text: '0' };
  }
  let outside = 1;
  let inside = n;
  for (let factor = 2; factor * factor <= inside; factor += 1) {
    while (inside % (factor * factor) === 0) {
      outside *= factor;
      inside /= factor * factor;
    }
  }
  if (inside === 1) {
    return { outside, inside: 1, exact: true, text: String(outside) };
  }
  const text = outside === 1 ? `√${inside}` : `${outside}√${inside}`;
  return { outside, inside, exact: false, text };
}

/**
 * Detect whether a non-negative finite number has an exact finite decimal square root
 * (up to 6 decimal places) or exact integer square root.
 */
function detectExactRoot(area, root) {
  if (area === 0) return { exact: true, exactRoot: 0, isPerfectIntSquare: true };
  if (Number.isInteger(area)) {
    const k = Math.round(root);
    if (k * k === area) {
      return { exact: true, exactRoot: k, isPerfectIntSquare: true };
    }
    return { exact: false, exactRoot: null, isPerfectIntSquare: false };
  }
  // Check finite decimal exact squares like 2.25 -> 1.5, 0.25 -> 0.5, 6.25 -> 2.5
  const candidate = Number(root.toFixed(6));
  if (Math.abs(candidate * candidate - area) <= Math.max(1e-11, area * 1e-12)) {
    return { exact: true, exactRoot: candidate, isPerfectIntSquare: Number.isInteger(candidate) };
  }
  return { exact: false, exactRoot: null, isPerfectIntSquare: false };
}

/**
 * Full mathematical analysis of a square of given area A >= 0.
 */
export function analyzeArea(area) {
  if (!Number.isFinite(area) || area < 0) {
    throw new RangeError('Area must be a finite non-negative number');
  }
  const root = Math.sqrt(area);
  const { exact, exactRoot, isPerfectIntSquare } = detectExactRoot(area, root);
  const lowerInt = Math.floor(root);
  const upperInt = isPerfectIntSquare ? lowerInt : lowerInt + 1;
  const isInteger = Number.isInteger(area);
  const radical = isInteger ? simplifyRadical(area) : null;
  const coreSquares = lowerInt * lowerInt;
  const remainder = isInteger ? area - coreSquares : Number((area - coreSquares).toFixed(4));
  const nextLayerSize = isPerfectIntSquare ? 0 : 2 * lowerInt + 1;
  const missingToNext = isPerfectIntSquare
    ? 0
    : isInteger
      ? upperInt * upperInt - area
      : Number((upperInt * upperInt - area).toFixed(4));

  const decimalText = exact
    ? formatNumber(exactRoot, 6)
    : root.toFixed(4);
  const rootRelation = exact ? '=' : '≈';

  return {
    area,
    root,
    isZero: area === 0,
    isInteger,
    exact,
    exactRoot,
    isPerfectSquare: isPerfectIntSquare,
    lowerInt,
    upperInt,
    coreSquares,
    remainder,
    nextLayerSize,
    missingToNext,
    radical,
    rootRelation,
    decimalText,
    approx2: Number(root.toFixed(2)),
    approx4: Number(root.toFixed(4)),
    canShowDiscreteTiles: isInteger && area >= 1 && area <= MAX_TILE_AREA,
  };
}

/**
 * Compute discrete 3D tile coordinates for integer area n in [1, MAX_TILE_AREA].
 * Core k×k square is decomposed into concentric L-shaped odd layers: 1, 3, 5, ..., (2k-1).
 * Remainder (n - k²) tiles fill the right column then top row of layer (k+1).
 * Remaining ghost slots show what is needed to complete (k+1)².
 */
export function computeTileLayout(n) {
  if (!Number.isInteger(n) || n < 1 || n > MAX_TILE_AREA) {
    return null;
  }
  const k = Math.floor(Math.sqrt(n));
  const kSq = k * k;
  const remainder = n - kSq;
  const isPerfect = remainder === 0;
  const gridSpan = isPerfect ? k : k + 1;
  const tiles = [];

  // Core k×k tiles with odd-layer index (1-based: layer L has 2L-1 tiles)
  for (let row = 0; row < k; row += 1) {
    for (let col = 0; col < k; col += 1) {
      const layer = Math.max(row, col) + 1;
      tiles.push({
        col,
        row,
        layer,
        kind: 'core',
      });
    }
  }

  // L-shaped outer layer (layer k+1) slots: right edge bottom-to-top, then top edge left-to-right, then corner
  if (!isPerfect) {
    const outerSlots = [];
    for (let row = 0; row < k; row += 1) {
      outerSlots.push({ col: k, row });
    }
    for (let col = 0; col < k; col += 1) {
      outerSlots.push({ col, row: k });
    }
    outerSlots.push({ col: k, row: k });

    outerSlots.forEach((slot, idx) => {
      tiles.push({
        col: slot.col,
        row: slot.row,
        layer: k + 1,
        kind: idx < remainder ? 'remainder' : 'ghost',
      });
    });
  }

  const oddLayers = [];
  for (let i = 1; i <= k; i += 1) {
    oddLayers.push(2 * i - 1);
  }

  return {
    n,
    k,
    kSq,
    remainder,
    isPerfect,
    gridSpan,
    oddLayers,
    ghostCount: isPerfect ? 0 : (2 * k + 1) - remainder,
    tiles,
  };
}

/**
 * Create initial state for Babylonian (Heron) rectangle-to-square approximation.
 */
export function createBabylonianState(area, initialWidth) {
  if (!Number.isFinite(area) || area <= 0) {
    return {
      area: 0,
      target: 0,
      step: 0,
      a: 0,
      b: 0,
      error: 0,
      diff: 0,
      converged: true,
      history: [{ step: 0, a: 0, b: 0, error: 0, diff: 0 }],
    };
  }
  const target = Math.sqrt(area);
  // Choose an instructive non-trivial initial rectangle width if not provided
  let a = initialWidth;
  if (!Number.isFinite(a) || a <= 0) {
    if (area <= 1) {
      a = Math.max(0.25, area * 2);
    } else if (area <= 4) {
      a = area;
    } else {
      // Pick a clean integer/half width noticeably wider than √area so kids see the morph
      a = Math.max(Math.ceil(target * 1.85), Math.floor(target) + 2);
      if (a > area) a = area;
    }
  }
  const b = area / a;
  const error = Math.abs(a - target);
  const diff = Math.abs(a - b);
  const entry = { step: 0, a, b, error, diff };
  return {
    area,
    target,
    step: 0,
    a,
    b,
    error,
    diff,
    converged: error < 1e-7,
    history: [entry],
  };
}

/**
 * Execute one Babylonian averaging step: a_{n+1} = (a_n + A/a_n) / 2.
 */
export function stepBabylonian(state) {
  if (!state || state.area <= 0) return state;
  const nextA = (state.a + state.b) / 2;
  const nextB = state.area / nextA;
  const error = Math.abs(nextA - state.target);
  const diff = Math.abs(nextA - nextB);
  const nextStep = state.step + 1;
  const entry = { step: nextStep, a: nextA, b: nextB, error, diff };
  return {
    ...state,
    step: nextStep,
    a: nextA,
    b: nextB,
    error,
    diff,
    converged: error < 1e-7,
    history: [...state.history, entry],
  };
}

/**
 * Evaluate a continuous side-length slider probe s against target area A.
 */
export function evaluateSideProbe(area, side) {
  const safeSide = Math.max(0, Number(side) || 0);
  const trialArea = safeSide * safeSide;
  const diff = trialArea - area;
  const target = Math.sqrt(Math.max(0, area));
  const error = Math.abs(safeSide - target);
  let relation = 'eq';
  if (Math.abs(diff) > Math.max(1e-4, area * 1e-4)) {
    relation = diff < 0 ? 'lt' : 'gt';
  }
  return {
    side: safeSide,
    trialArea,
    diff,
    target,
    error,
    relation,
  };
}

/**
 * Compute exact geometry for a Pythagorean tilted square of area p² + q²
 * nestled inside a (p+q) × (p+q) frame with 4 right triangles of legs (p, q).
 */
export function computePythagoreanSquare(p, q) {
  const safeP = Math.max(1, Math.min(5, Math.round(p)));
  const safeQ = Math.max(1, Math.min(5, Math.round(q)));
  const frameSize = safeP + safeQ;
  const area = safeP * safeP + safeQ * safeQ;
  const side = Math.sqrt(area);
  const angle = Math.atan2(safeQ, safeP);
  const radical = simplifyRadical(area);
  const exact = radical.exact;

  // 4 corners of the inscribed tilted square in [0, frameSize]²
  const corners = [
    { x: safeP, y: 0 },
    { x: frameSize, y: safeP },
    { x: safeQ, y: frameSize },
    { x: 0, y: safeQ },
  ];

  // 4 corner right triangles filling the outer frame
  const triangles = [
    [{ x: 0, y: 0 }, { x: safeP, y: 0 }, { x: 0, y: safeQ }],
    [{ x: frameSize, y: 0 }, { x: frameSize, y: safeP }, { x: safeP, y: 0 }],
    [{ x: frameSize, y: frameSize }, { x: safeQ, y: frameSize }, { x: frameSize, y: safeP }],
    [{ x: 0, y: frameSize }, { x: 0, y: safeQ }, { x: safeQ, y: frameSize }],
  ];

  return {
    p: safeP,
    q: safeQ,
    frameSize,
    frameArea: frameSize * frameSize,
    fourTrianglesArea: 2 * safeP * safeQ,
    area,
    side,
    angle,
    radical,
    exact,
    corners,
    triangles,
  };
}
