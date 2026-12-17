import assert from 'node:assert/strict';
import test from 'node:test';

import {
  FAMILIES,
  FAMILY_IDS,
  MAX_RECORDS,
  VIEW,
  addRecord,
  compareSnapshot,
  defaultParams,
  degenerate,
  equation,
  evaluate,
  expandQuadratic,
  familyCount,
  features,
  fmtPi,
  keyPoints,
  makeRecord,
  normalizeParams,
  restoreRecords,
  sampleCurve,
  slope,
  snapParam,
  takeSnapshot,
} from '../../src/function-grapher/model.mjs';

const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, a + ' ≉ ' + b);

test('three families with defaults inside their slider ranges', () => {
  assert.deepEqual(FAMILY_IDS, ['linear', 'quadratic', 'sine']);
  for (const fam of FAMILY_IDS) {
    for (const spec of FAMILIES[fam].params) {
      assert.ok(spec.value >= spec.min && spec.value <= spec.max, fam + '.' + spec.key);
    }
    assert.equal(normalizeParams(fam, defaultParams(fam)).ok, true);
  }
  // ω never reaches 0 or below, so the period 2π/ω is always defined
  assert.ok(FAMILIES.sine.params.find((p) => p.key === 'w').min > 0);
});

test('evaluate follows y = kx + b, a(x−h)² + k and A·sin(ωx + φ)', () => {
  close(evaluate('linear', { k: 2, b: -1 }, 3), 5);
  close(evaluate('quadratic', { a: -0.5, h: 1, k: 3 }, 3), 1);
  close(evaluate('sine', { A: 2, w: 1, phi: 0 }, Math.PI / 2), 2);
  close(evaluate('sine', { A: 1, w: 2, phi: Math.PI / 2 }, 0), 1);
  assert.throws(() => evaluate('inverse', { k: 1 }, 1), RangeError);
});

test('slope is the tangent steepness and matches a numeric difference quotient', () => {
  const cases = [
    ['linear', { k: -1.5, b: 2 }],
    ['quadratic', { a: 0.8, h: -1, k: 2 }],
    ['sine', { A: -2, w: 1.5, phi: Math.PI / 3 }],
  ];
  for (const [fam, p] of cases) {
    for (const x of [-4.2, -1, 0, 0.7, 3.3]) {
      const d = 1e-5;
      const numeric = (evaluate(fam, p, x + d) - evaluate(fam, p, x - d)) / (2 * d);
      close(slope(fam, p, x), numeric, 1e-5);
    }
  }
  // flat at the vertex and at crests
  close(slope('quadratic', { a: 2, h: 1.5, k: -3 }, 1.5), 0);
  close(slope('sine', { A: 2, w: 1, phi: 0 }, Math.PI / 2), 0);
});

test('vertex form expands to ax² + bx + c with b = −2ah and c = ah² + k', () => {
  const e = expandQuadratic({ a: 2, h: -1, k: -3 });
  assert.deepEqual(e, { a: 2, b: 4, c: -1 });
  for (const x of [-3, -0.5, 0, 2]) close(e.a * x * x + e.b * x + e.c, evaluate('quadratic', { a: 2, h: -1, k: -3 }, x));
  assert.equal(equation('quadratic', { a: 2, h: -1, k: -3 }), 'y = 2(x + 1)² − 3');
  assert.equal(equation('quadratic', { a: 2, h: -1, k: -3 }, { expanded: true }), 'y = 2x² + 4x − 1');
});

test('key points: intercepts, zeros and vertex of a fountain arc', () => {
  const kp = keyPoints('quadratic', { a: -0.5, h: 0, k: 3 });
  assert.deepEqual(kp.vertex, { x: 0, y: 3, kind: 'max' });
  assert.deepEqual(kp.yIntercept, { x: 0, y: 3 });
  assert.equal(kp.zeros.length, 2);
  close(kp.zeros[0].x, -Math.sqrt(6), 1e-5);
  close(kp.zeros[1].x, Math.sqrt(6), 1e-5);
  // touching the axis once, and no real zeros
  assert.deepEqual(keyPoints('quadratic', { a: 1, h: 2, k: 0 }).zeros, [{ x: 2, y: 0 }]);
  assert.deepEqual(keyPoints('quadratic', { a: 1, h: 0, k: 1 }).zeros, []);
  assert.equal(keyPoints('quadratic', { a: 1, h: 0, k: -1 }).vertex.kind, 'min');
});

test('key points of slides and waves', () => {
  const line = keyPoints('linear', { k: 0.5, b: 1 });
  assert.deepEqual(line.zeros, [{ x: -2, y: 0 }]);
  assert.deepEqual(line.yIntercept, { x: 0, y: 1 });
  // zero outside the viewing window is not reported
  assert.deepEqual(keyPoints('linear', { k: 0.1, b: 1 }).zeros, []);
  const wave = keyPoints('sine', { A: 2, w: 1, phi: 0 });
  assert.deepEqual(wave.zeros.map((z) => Math.round(z.x * 1e4) / 1e4), [-3.1416, 0, 3.1416]);
  assert.ok(wave.crests.every((c) => Math.abs(c.y - 2) < 1e-9));
  assert.ok(wave.troughs.every((c) => Math.abs(c.y + 2) < 1e-9));
  // a negative A swaps crests and troughs
  const flipped = keyPoints('sine', { A: -2, w: 1, phi: 0 });
  assert.ok(flipped.crests.every((c) => c.y > 0));
  for (const z of keyPoints('sine', { A: 1.3, w: 2.5, phi: -Math.PI / 4 }).zeros) close(evaluate('sine', { A: 1.3, w: 2.5, phi: -Math.PI / 4 }, z.x), 0, 1e-5);
});

test('degenerate knobs are named instead of misclassified', () => {
  assert.equal(degenerate('linear', { k: 0, b: 2 }), 'constant');
  assert.equal(degenerate('quadratic', { a: 0, h: 1, k: 2 }), 'not-quadratic');
  assert.equal(degenerate('sine', { A: 0, w: 1, phi: 0 }), 'zero');
  assert.equal(degenerate('sine', { A: 1, w: 1, phi: 0 }), null);
  assert.equal(keyPoints('quadratic', { a: 0, h: 1, k: 2 }).vertex, null);
  assert.equal(keyPoints('linear', { k: 0, b: 0 }).allZero, true);
  assert.equal(keyPoints('sine', { A: 0, w: 1, phi: 0 }).allZero, true);
  assert.equal(features('quadratic', { a: 0, h: 1, k: 2 }).opening, 'none');
});

test('features: amplitude, period 2π/ω and horizontal shift −φ/ω', () => {
  const f = features('sine', { A: -1.5, w: 2, phi: Math.PI / 2 });
  assert.equal(f.amplitude, 1.5);
  close(f.period, Math.PI, 1e-4);
  close(f.shift, -Math.PI / 4, 1e-4);
  assert.deepEqual(f.range, [-1.5, 1.5]);
  assert.equal(f.flipped, true);
  const q = features('quadratic', { a: 2, h: -1, k: -3 });
  assert.equal(q.opening, 'up');
  assert.deepEqual(q.vertex, { x: -1, y: -3 });
  assert.equal(q.yIntercept, -1);
  assert.equal(features('linear', { k: -2, b: 1 }).trend, 'down');
});

test('snapping clamps to the slider grid and rejects non-numbers', () => {
  assert.equal(snapParam('linear', 'k', 9), 3);
  assert.equal(snapParam('linear', 'k', 0.44), 0.4);
  assert.equal(snapParam('linear', 'k', 'NaN'), null);
  assert.equal(snapParam('linear', 'zz', 1), null);
  close(snapParam('sine', 'phi', 0.8), Math.PI / 4, 1e-6);
  assert.equal(snapParam('sine', 'w', 0), 0.25);
  assert.equal(normalizeParams('quadratic', { a: Infinity }).ok, false);
  assert.equal(normalizeParams('cubic', {}).ok, false);
});

test('sampled curve stays inside the window and splits where it leaves', () => {
  const segs = sampleCurve('quadratic', { a: -0.5, h: 0, k: 3 });
  assert.equal(segs.length, 1);
  for (const p of segs[0]) assert.ok(p.y >= VIEW.yMin - 1e-9 && p.y <= VIEW.yMax + 1e-9);
  close(segs[0][0].y, VIEW.yMin, 1e-9);
  // a steep line leaves at the top and bottom, but is one connected piece
  assert.equal(sampleCurve('linear', { k: 3, b: 0 }).length, 1);
  // an upward parabola that dips into the window from above forms one piece too
  assert.equal(sampleCurve('quadratic', { a: 2, h: 0, k: -2 }).length, 1);
  const wave = sampleCurve('sine', { A: 2, w: 1, phi: 0 });
  assert.equal(wave.length, 1);
  assert.ok(wave[0].length > 200);
});

test('ghost snapshot compares the live track with the locked one', () => {
  const ghost = takeSnapshot('quadratic', { a: -0.5, h: 0, k: 3 });
  const live = { a: -0.5, h: 2, k: 1 };
  const cmp = compareSnapshot(ghost, 'quadratic', live);
  assert.equal(cmp.ok, true);
  assert.deepEqual(cmp.changed.map((c) => c.key), ['h', 'k']);
  assert.deepEqual(cmp.shifts.vertex, { dx: 2, dy: -2 });
  assert.ok(cmp.maxGap > 0);
  // the snapshot is a copy: tuning the live object later cannot move the ghost
  const params = { k: 1, b: 0 };
  const g2 = takeSnapshot('linear', params);
  params.k = 2;
  assert.equal(g2.params.k, 1);
  assert.equal(compareSnapshot(g2, 'linear', { k: 1, b: 0 }).same, true);
  assert.equal(compareSnapshot(g2, 'linear', { k: 1, b: 1.5 }).shifts.yIntercept, 1.5);
  assert.equal(compareSnapshot(null, 'linear', params).ok, false);
  assert.equal(compareSnapshot(g2, 'sine', { A: 1, w: 1, phi: 0 }).reason, 'family');
  const wave = compareSnapshot(takeSnapshot('sine', { A: 1, w: 1, phi: 0 }), 'sine', { A: 2, w: 2, phi: 0 });
  assert.equal(wave.shifts.amplitude, 1);
  close(wave.shifts.period, -Math.PI, 1e-3);
});

test('notebook keeps distinct records, refuses duplicates and recovers from bad storage', () => {
  let records = [];
  const r1 = makeRecord('linear', { k: 0.5, b: 1 });
  let res = addRecord(records, r1);
  assert.equal(res.ok, true);
  records = res.records;
  res = addRecord(records, makeRecord('linear', { k: 0.5, b: 1 }));
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'duplicate');
  assert.equal(res.records.length, 1);
  assert.equal(addRecord(records, null).reason, 'invalid');
  for (let i = 0; i < 12; i += 1) records = addRecord(records, makeRecord('linear', { k: -3 + i * 0.5, b: 2 })).records;
  assert.equal(records.length, MAX_RECORDS);
  assert.equal(familyCount(records, 'linear'), MAX_RECORDS);
  assert.equal(familyCount(records, 'sine'), 0);
  assert.deepEqual(r1.features, { trend: 'up', steepness: 0.5, yIntercept: 1, degenerate: null });
  const restored = restoreRecords([
    { family: 'quadratic', params: { a: '-1', h: 0, k: 2 } },
    { family: 'inverse', params: { k: 1 } },
    { family: 'sine', params: { A: 'x', w: 1, phi: 0 } },
    null,
    { family: 'sine', params: { A: 1, w: 1, phi: 0 }, features: { hacked: true } },
  ]);
  assert.equal(restored.length, 2);
  assert.equal(restored[0].params.a, -1);
  assert.equal(restored[1].features.amplitude, 1);
  assert.deepEqual(restoreRecords('garbage'), []);
});

test('equations and π formatting read naturally', () => {
  assert.equal(equation('linear', { k: 0.5, b: 1 }), 'y = 0.5x + 1');
  assert.equal(equation('linear', { k: -1, b: -2 }), 'y = −x − 2');
  assert.equal(equation('linear', { k: 0, b: 3 }), 'y = 3');
  assert.equal(equation('sine', { A: -1, w: 0.5, phi: -Math.PI / 4 }), 'y = −sin(0.5x − π/4)');
  assert.equal(equation('sine', { A: 0, w: 1, phi: 0 }), 'y = 0');
  assert.equal(fmtPi(Math.PI), 'π');
  assert.equal(fmtPi(-2 * Math.PI / 3), '−2π/3');
  assert.equal(fmtPi(0), '0');
});
