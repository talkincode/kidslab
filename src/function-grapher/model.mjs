// 函数变形记 · Function Grapher — pure math & inquiry model (no DOM).
// Covers three families with everyday imagery:
//   linear    y = k·x + b               (slide)
//   quadratic y = a·(x − h)² + k        (fountain arc), expanded readout a·x² + b·x + c
//   sine      y = A·sin(ω·x + φ)        (sea wave), φ in radians, ω > 0

export const VIEW = Object.freeze({ xMin: -6, xMax: 6, yMin: -4.5, yMax: 4.5 });
export const EPS = 1e-9;
export const MAX_RECORDS = 8;

export const FAMILIES = Object.freeze({
  linear: {
    id: 'linear',
    icon: '🛝',
    params: [
      { key: 'k', min: -3, max: 3, step: 0.1, value: 0.5 },
      { key: 'b', min: -4, max: 4, step: 0.1, value: 1 },
    ],
  },
  quadratic: {
    id: 'quadratic',
    icon: '⛲',
    params: [
      { key: 'a', min: -2, max: 2, step: 0.05, value: -0.5 },
      { key: 'h', min: -4, max: 4, step: 0.1, value: 0 },
      { key: 'k', min: -4, max: 4, step: 0.1, value: 3 },
    ],
  },
  sine: {
    id: 'sine',
    icon: '🌊',
    params: [
      { key: 'A', min: -3, max: 3, step: 0.1, value: 2 },
      { key: 'w', min: 0.25, max: 3, step: 0.25, value: 1 },
      { key: 'phi', min: -Math.PI, max: Math.PI, step: Math.PI / 12, value: 0, unit: Math.PI / 12 },
    ],
  },
});
export const FAMILY_IDS = Object.freeze(Object.keys(FAMILIES));

const round = (v, digits = 6) => {
  const f = 10 ** digits;
  const r = Math.round(v * f) / f;
  return Object.is(r, -0) ? 0 : r;
};

export function isFamily(id) {
  return Object.prototype.hasOwnProperty.call(FAMILIES, id);
}

export function defaultParams(family) {
  if (!isFamily(family)) throw new RangeError('unknown family: ' + family);
  return Object.fromEntries(FAMILIES[family].params.map((p) => [p.key, p.value]));
}

/** Snap a value to the slider grid and clamp it into range. Returns null for non-finite input. */
export function snapParam(family, key, value) {
  if (!isFamily(family)) return null;
  const spec = FAMILIES[family].params.find((p) => p.key === key);
  const n = Number(value);
  if (!spec || !Number.isFinite(n)) return null;
  const clamped = Math.min(spec.max, Math.max(spec.min, n));
  const snapped = spec.min + Math.round((clamped - spec.min) / spec.step) * spec.step;
  return round(Math.min(spec.max, Math.max(spec.min, snapped)), 6);
}

/** Validate a whole parameter set; missing keys fall back to defaults, bad values are rejected. */
export function normalizeParams(family, params = {}) {
  if (!isFamily(family)) return { ok: false, reason: 'family' };
  const out = {};
  for (const spec of FAMILIES[family].params) {
    const raw = params[spec.key] ?? spec.value;
    const v = snapParam(family, spec.key, raw);
    if (v === null) return { ok: false, reason: 'value', key: spec.key };
    out[spec.key] = v;
  }
  return { ok: true, params: out };
}

export function evaluate(family, p, x) {
  switch (family) {
    case 'linear': return p.k * x + p.b;
    case 'quadratic': return p.a * (x - p.h) ** 2 + p.k;
    case 'sine': return p.A * Math.sin(p.w * x + p.phi);
    default: throw new RangeError('unknown family: ' + family);
  }
}

/** Instantaneous slope dy/dx (the tangent's steepness at x). */
export function slope(family, p, x) {
  switch (family) {
    case 'linear': return p.k;
    case 'quadratic': return 2 * p.a * (x - p.h);
    case 'sine': return p.A * p.w * Math.cos(p.w * x + p.phi);
    default: throw new RangeError('unknown family: ' + family);
  }
}

/** Expanded form a·x² + b·x + c of the vertex form a·(x − h)² + k. */
export function expandQuadratic({ a, h, k }) {
  return { a: round(a), b: round(-2 * a * h), c: round(a * h * h + k) };
}

/** Is the function a genuine member of its family? (k≠0 not required for linear in this lab). */
export function degenerate(family, p) {
  if (family === 'linear' && Math.abs(p.k) < EPS) return 'constant';
  if (family === 'quadratic' && Math.abs(p.a) < EPS) return 'not-quadratic';
  if (family === 'sine' && Math.abs(p.A) < EPS) return 'zero';
  return null;
}

function inView(x, view) { return x >= view.xMin - EPS && x <= view.xMax + EPS; }

/** Key points inside the viewing window: y-intercept, zeros, vertex / crests / troughs. */
export function keyPoints(family, p, view = VIEW) {
  const out = { yIntercept: null, zeros: [], vertex: null, crests: [], troughs: [], allZero: false };
  if (inView(0, view)) out.yIntercept = { x: 0, y: round(evaluate(family, p, 0)) };
  const deg = degenerate(family, p);
  if (family === 'linear') {
    if (!deg) {
      const x = -p.b / p.k;
      if (inView(x, view)) out.zeros.push({ x: round(x), y: 0 });
    } else if (Math.abs(p.b) < EPS) out.allZero = true;
  } else if (family === 'quadratic') {
    if (!deg) {
      out.vertex = { x: round(p.h), y: round(p.k), kind: p.a > 0 ? 'min' : 'max' };
      const q = -p.k / p.a;
      if (q > EPS) {
        const r = Math.sqrt(q);
        for (const x of [p.h - r, p.h + r]) if (inView(x, view)) out.zeros.push({ x: round(x), y: 0 });
      } else if (Math.abs(q) <= EPS && inView(p.h, view)) {
        out.zeros.push({ x: round(p.h), y: 0 });
      }
    } else if (Math.abs(p.k) < EPS) out.allZero = true;
  } else if (family === 'sine') {
    if (!deg) {
      const nFrom = Math.ceil((p.w * view.xMin + p.phi) / Math.PI - EPS);
      const nTo = Math.floor((p.w * view.xMax + p.phi) / Math.PI + EPS);
      for (let n = nFrom; n <= nTo; n += 1) {
        const x = (n * Math.PI - p.phi) / p.w;
        if (inView(x, view)) out.zeros.push({ x: round(x), y: 0 });
      }
      // sin(θ) = 1 at θ = π/2 + 2nπ ; = −1 at θ = −π/2 + 2nπ
      const peaks = (offset) => {
        const list = [];
        const from = Math.ceil((p.w * view.xMin + p.phi - offset) / (2 * Math.PI) - EPS);
        const to = Math.floor((p.w * view.xMax + p.phi - offset) / (2 * Math.PI) + EPS);
        for (let n = from; n <= to; n += 1) {
          const x = (offset + 2 * n * Math.PI - p.phi) / p.w;
          if (inView(x, view)) list.push({ x: round(x), y: round(evaluate(family, p, x)) });
        }
        return list;
      };
      const up = peaks(Math.PI / 2);
      const down = peaks(-Math.PI / 2);
      out.crests = p.A > 0 ? up : down;
      out.troughs = p.A > 0 ? down : up;
    } else out.allZero = true;
  }
  out.zeros.sort((m, n) => m.x - n.x);
  return out;
}

/** Plain features a child can compare in the notebook. */
export function features(family, p) {
  const deg = degenerate(family, p);
  if (family === 'linear') {
    return {
      trend: deg ? 'flat' : p.k > 0 ? 'up' : 'down',
      steepness: round(Math.abs(p.k)),
      yIntercept: round(p.b),
      degenerate: deg,
    };
  }
  if (family === 'quadratic') {
    return {
      opening: deg ? 'none' : p.a > 0 ? 'up' : 'down',
      width: deg ? null : round(1 / Math.abs(p.a), 4),
      vertex: deg ? null : { x: round(p.h), y: round(p.k) },
      axis: deg ? null : round(p.h),
      yIntercept: round(evaluate(family, p, 0)),
      expanded: expandQuadratic(p),
      degenerate: deg,
    };
  }
  if (family === 'sine') {
    return {
      amplitude: round(Math.abs(p.A)),
      period: round((2 * Math.PI) / p.w, 4),
      shift: round(-p.phi / p.w, 4),
      range: [round(-Math.abs(p.A)), round(Math.abs(p.A))],
      flipped: p.A < 0,
      degenerate: deg,
    };
  }
  throw new RangeError('unknown family: ' + family);
}

/**
 * Sample the curve inside the window. Pieces leaving the vertical range are split,
 * so the 3D tube never shoots off the board. Each segment has ≥ 2 points.
 */
export function sampleCurve(family, p, { view = VIEW, n = 240 } = {}) {
  const segments = [];
  let cur = [];
  const dx = (view.xMax - view.xMin) / n;
  let prev = null;
  for (let i = 0; i <= n; i += 1) {
    const x = view.xMin + i * dx;
    const y = evaluate(family, p, x);
    const inside = y >= view.yMin && y <= view.yMax;
    if (inside) {
      if (!cur.length && prev && !prev.inside) cur.push(edgePoint(prev, { x, y }, view));
      cur.push({ x, y });
    } else if (cur.length) {
      cur.push(edgePoint(cur[cur.length - 1], { x, y }, view));
      if (cur.length >= 2) segments.push(cur);
      cur = [];
    }
    prev = { x, y, inside };
  }
  if (cur.length >= 2) segments.push(cur);
  return segments;
}

function edgePoint(a, b, view) {
  const edge = (b.y > view.yMax || a.y > view.yMax) ? view.yMax : view.yMin;
  const t = (edge - a.y) / (b.y - a.y || EPS);
  return { x: a.x + (b.x - a.x) * Math.min(1, Math.max(0, t)), y: edge };
}

// ------------------------------------------------------------------ ghost snapshot
export function takeSnapshot(family, p) {
  const norm = normalizeParams(family, p);
  if (!norm.ok) return null;
  return { family, params: { ...norm.params } };
}

/** Compare the live curve with a locked ghost: which knobs moved, and where key points went. */
export function compareSnapshot(snapshot, family, p) {
  if (!snapshot) return { ok: false, reason: 'no-ghost' };
  if (snapshot.family !== family) return { ok: false, reason: 'family' };
  const changed = [];
  for (const spec of FAMILIES[family].params) {
    const before = snapshot.params[spec.key];
    const after = p[spec.key];
    if (Math.abs(after - before) > EPS) changed.push({ key: spec.key, from: before, to: after, delta: round(after - before) });
  }
  const a = features(family, snapshot.params);
  const b = features(family, p);
  const shifts = {};
  if (family === 'quadratic' && a.vertex && b.vertex) {
    shifts.vertex = { dx: round(b.vertex.x - a.vertex.x), dy: round(b.vertex.y - a.vertex.y) };
  }
  if (family === 'linear') shifts.yIntercept = round(b.yIntercept - a.yIntercept);
  if (family === 'sine') {
    shifts.amplitude = round(b.amplitude - a.amplitude);
    shifts.period = round(b.period - a.period, 4);
  }
  // largest vertical gap between ghost and live curve across the window
  let maxGap = 0;
  for (let i = 0; i <= 120; i += 1) {
    const x = VIEW.xMin + (i / 120) * (VIEW.xMax - VIEW.xMin);
    maxGap = Math.max(maxGap, Math.abs(evaluate(family, p, x) - evaluate(family, snapshot.params, x)));
  }
  return { ok: true, same: changed.length === 0, changed, shifts, maxGap: round(maxGap, 4) };
}

// ------------------------------------------------------------------ notebook
export function makeRecord(family, p) {
  const norm = normalizeParams(family, p);
  if (!norm.ok) return null;
  const params = norm.params;
  return { family, params, features: features(family, params), keys: keyPoints(family, params) };
}

/** Append a record (newest last); exact duplicates are refused; keeps at most MAX_RECORDS. */
export function addRecord(records, record, max = MAX_RECORDS) {
  const list = Array.isArray(records) ? records.filter(isValidRecord) : [];
  if (!isValidRecord(record)) return { ok: false, reason: 'invalid', records: list };
  const dup = list.some((r) => r.family === record.family
    && Object.keys(record.params).every((k) => Math.abs(r.params[k] - record.params[k]) < EPS));
  if (dup) return { ok: false, reason: 'duplicate', records: list };
  const next = [...list, record].slice(-max);
  return { ok: true, records: next };
}

export function isValidRecord(r) {
  return Boolean(r && isFamily(r.family) && r.params && normalizeParams(r.family, r.params).ok
    && FAMILIES[r.family].params.every((s) => Number.isFinite(r.params[s.key])));
}

/** Rebuild trusted records from untrusted storage (recomputes derived fields). */
export function restoreRecords(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const r of raw) {
    if (!r || !isFamily(r.family) || !r.params) continue;
    const ok = FAMILIES[r.family].params.every((s) => Number.isFinite(Number(r.params[s.key])));
    if (!ok) continue;
    const rec = makeRecord(r.family, r.params);
    if (rec) out.push(rec);
  }
  return out.slice(-MAX_RECORDS);
}

/** How many distinct records exist for a family — drives the "notebook closed loop". */
export function familyCount(records, family) {
  return (records || []).filter((r) => r.family === family).length;
}

// ------------------------------------------------------------------ formatting
export function fmt(v, digits = 2) {
  if (!Number.isFinite(v)) return '—';
  const r = round(v, digits);
  return String(r);
}

/** Format radians as a multiple of π, e.g. π/4, −2π/3, 0. */
export function fmtPi(v) {
  if (Math.abs(v) < EPS) return '0';
  const twelfths = Math.round((v / Math.PI) * 12);
  if (Math.abs(twelfths / 12 * Math.PI - v) > 1e-6) return fmt(v, 2);
  const g = gcd(Math.abs(twelfths), 12);
  const num = twelfths / g;
  const den = 12 / g;
  const sign = num < 0 ? '−' : '';
  const n = Math.abs(num);
  const head = n === 1 ? 'π' : n + 'π';
  return sign + (den === 1 ? head : head + '/' + den);
}
function gcd(a, b) { return b ? gcd(b, a % b) : a; }

const num = (v, digits = 2) => {
  const s = fmt(Math.abs(v), digits);
  return s;
};
function signed(v, digits = 2) {
  return (v < 0 ? ' − ' : ' + ') + num(v, digits);
}

/** Live equation text with the current numbers. */
export function equation(family, p, { expanded = false } = {}) {
  if (family === 'linear') {
    const kx = Math.abs(p.k) < EPS ? '' : (p.k < 0 ? '−' : '') + (Math.abs(Math.abs(p.k) - 1) < EPS ? '' : num(p.k)) + 'x';
    if (!kx) return 'y = ' + fmt(p.b);
    return 'y = ' + kx + (Math.abs(p.b) < EPS ? '' : signed(p.b));
  }
  if (family === 'quadratic') {
    if (expanded) {
      const e = expandQuadratic(p);
      const parts = [];
      if (Math.abs(e.a) > EPS) parts.push((e.a < 0 ? '−' : '') + (Math.abs(Math.abs(e.a) - 1) < EPS ? '' : num(e.a, 3)) + 'x²');
      if (Math.abs(e.b) > EPS) parts.push(parts.length ? signed(e.b, 3).replace(/$/, 'x') : (e.b < 0 ? '−' : '') + num(e.b, 3) + 'x');
      if (Math.abs(e.c) > EPS || !parts.length) parts.push(parts.length ? signed(e.c, 3) : fmt(e.c, 3));
      return 'y = ' + parts.join('');
    }
    if (Math.abs(p.a) < EPS) return 'y = ' + fmt(p.k);
    const a = (p.a < 0 ? '−' : '') + (Math.abs(Math.abs(p.a) - 1) < EPS ? '' : num(p.a));
    const inner = Math.abs(p.h) < EPS ? 'x²' : '(x' + signed(-p.h) + ')²';
    return 'y = ' + a + inner + (Math.abs(p.k) < EPS ? '' : signed(p.k));
  }
  if (family === 'sine') {
    if (Math.abs(p.A) < EPS) return 'y = 0';
    const A = (p.A < 0 ? '−' : '') + (Math.abs(Math.abs(p.A) - 1) < EPS ? '' : num(p.A));
    const w = Math.abs(p.w - 1) < EPS ? '' : fmt(p.w);
    const ph = Math.abs(p.phi) < EPS ? '' : (p.phi < 0 ? ' − ' : ' + ') + fmtPi(Math.abs(p.phi));
    return 'y = ' + A + 'sin(' + w + 'x' + ph + ')';
  }
  return '';
}
