import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RULES,
  STAGES,
  getStageById,
  computeIntervals,
  computeExpectedCount,
  computeSawCuts,
  computeStairClimbs,
  evaluateOrder,
  buildLinearLayout,
  buildRingLayout,
  buildSawLayout,
  buildStairLayout,
  evaluateLitMask,
  clampOrder,
} from '../../src/lantern-lane/model.mjs';

test('STAGES covers all 5 classic interval scenarios with accurate expected values', () => {
  assert.equal(STAGES.length, 5);
  assert.equal(getStageById('street').expected, 11);
  assert.equal(getStageById('bridge').expected, 4);
  assert.equal(getStageById('lake').expected, 6);
  assert.equal(getStageById('saw').expected, 4);
  assert.equal(getStageById('stairs').expected, 5);
  assert.equal(getStageById('nonexistent').id, 'street');
});

test('computeIntervals & computeExpectedCount match facts F1-F3', () => {
  assert.equal(computeIntervals(100, 10), 10);
  assert.equal(computeExpectedCount('both', 10), 11);
  assert.equal(computeIntervals(50, 10), 5);
  assert.equal(computeExpectedCount('none', 5), 4);
  assert.equal(computeIntervals(60, 10), 6);
  assert.equal(computeExpectedCount('ring', 6), 6);
  assert.equal(computeExpectedCount('one', 6), 6);

  assert.throws(() => computeIntervals(55, 10), RangeError);
  assert.throws(() => computeIntervals(-10, 5), RangeError);
  assert.throws(() => computeExpectedCount('invalid', 5), RangeError);
  assert.throws(() => computeExpectedCount('both', 0), RangeError);
});

test('computeSawCuts & computeStairClimbs match facts F4-F5', () => {
  assert.equal(computeSawCuts(5), 4);
  assert.equal(computeSawCuts(1), 0);
  assert.equal(computeStairClimbs(3, 8), 5);
  assert.equal(computeStairClimbs(1, 2), 1);

  assert.throws(() => computeSawCuts(0), RangeError);
  assert.throws(() => computeStairClimbs(8, 3), RangeError);
  assert.throws(() => computeStairClimbs(3, 3), RangeError);
});

test('evaluateOrder classifies short, exact, and extra orders accurately', () => {
  const short = evaluateOrder(11, 9, 10);
  assert.equal(short.status, 'short');
  assert.equal(short.placedCount, 9);
  assert.equal(short.missingCount, 2);
  assert.equal(short.overflowCount, 0);

  const exact = evaluateOrder(11, 11, 10);
  assert.equal(exact.status, 'exact');
  assert.equal(exact.placedCount, 11);
  assert.equal(exact.missingCount, 0);
  assert.equal(exact.overflowCount, 0);

  const extra = evaluateOrder(4, 6, 5);
  assert.equal(extra.status, 'extra');
  assert.equal(extra.placedCount, 4);
  assert.equal(extra.missingCount, 0);
  assert.equal(extra.overflowCount, 2);
});

test('buildLinearLayout generates correct slots and gaps for both, one, and none rules', () => {
  const both = buildLinearLayout({ intervals: 10, spacing: 10, ruleId: 'both', span: 14 });
  assert.equal(both.slots.length, 11);
  assert.equal(both.gaps.length, 10);
  assert.equal(both.slots[0].meters, 0);
  assert.equal(both.slots[10].meters, 100);

  const none = buildLinearLayout({ intervals: 5, spacing: 10, ruleId: 'none', span: 12 });
  assert.equal(none.slots.length, 4);
  assert.equal(none.gaps.length, 5);
  assert.equal(none.slots[0].meters, 10);
  assert.equal(none.slots[3].meters, 40);

  const one = buildLinearLayout({ intervals: 6, spacing: 10, ruleId: 'one', span: 12 });
  assert.equal(one.slots.length, 6);
  assert.equal(one.slots[0].meters, 0);
  assert.equal(one.slots[5].meters, 50);
});

test('buildRingLayout places slots evenly around circle with seam at index 0', () => {
  const ring = buildRingLayout({ intervals: 6, spacing: 10, radius: 4.5 });
  assert.equal(ring.slots.length, 6);
  assert.equal(ring.gaps.length, 6);
  assert.equal(ring.perimeter, 60);
  assert.equal(ring.slots[0].isSeam, true);
  assert.equal(ring.slots[1].isSeam, false);
  for (const s of ring.slots) {
    assert.ok(Math.abs(Math.hypot(s.x, s.z) - 4.5) < 1e-6);
  }
});

test('buildSawLayout & buildStairLayout produce exact segments, cuts, floors, and flights', () => {
  const saw = buildSawLayout({ pieces: 5, logLength: 10 });
  assert.equal(saw.segments.length, 5);
  assert.equal(saw.cuts.length, 4);
  assert.equal(saw.expected, 4);

  const stair = buildStairLayout({ startFloor: 3, endFloor: 8, totalFloors: 8 });
  assert.equal(stair.floors.length, 8);
  assert.equal(stair.flights.length, 5);
  assert.equal(stair.expected, 5);
  assert.equal(stair.flights[0].label, '3→4');
  assert.equal(stair.flights[4].label, '7→8');
});

test('evaluateLitMask & clampOrder handle interactive state safely', () => {
  const res = evaluateLitMask([true, false, true, true], 4);
  assert.equal(res.litCount, 3);
  assert.equal(res.allLit, false);
  assert.equal(res.matchesExpected, false);

  const full = evaluateLitMask([true, true, true, true], 4);
  assert.equal(full.allLit, true);
  assert.equal(full.matchesExpected, true);

  assert.equal(clampOrder(25, 1, 16), 16);
  assert.equal(clampOrder(-2, 1, 16), 1);
  assert.equal(clampOrder(Number.NaN, 1, 16), 1);
  assert.ok(RULES.both && RULES.one && RULES.none && RULES.ring);
});
