import test from 'node:test';
import assert from 'node:assert/strict';
import { totals, assumedTripodLegs, quadpodsFromAssumption, solveEyesAndLegs } from '../../src/alien-farm/model.mjs';

test('eyes and legs follow one eye and three legs, or two eyes and four legs', () => {
  assert.deepEqual(totals(5, 7), { creatures: 12, eyes: 19, legs: 43 });
  assert.deepEqual(totals(8, 6), { creatures: 14, eyes: 20, legs: 48 });
  assert.deepEqual(totals(14, 0), { creatures: 14, eyes: 14, legs: 42 });
});

test('assuming all tripods leaves one extra leg per quadpod', () => {
  assert.equal(assumedTripodLegs(14), 42);
  assert.equal(quadpodsFromAssumption(14, 48), 6);
  assert.equal(quadpodsFromAssumption(12, 43), 7);
  assert.equal(totals(12, 0).legs, 36);
});

test('eye and leg sensors recover eight tripods and six quadpods', () => {
  assert.deepEqual(solveEyesAndLegs(20, 48), { tri: 8, quad: 6 });
  const counts = totals(8, 6);
  assert.equal(counts.eyes, 20);
  assert.equal(counts.legs, 48);
});
