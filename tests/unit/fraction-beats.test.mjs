import test from 'node:test';
import assert from 'node:assert/strict';
import { totalUnits, canAdd, fillsMeasure, equalsQuarterByTwoEighths, matchesDanceOrder, fractionLabel } from '../../src/fraction-beats/model.mjs';

test('half, quarter and eighth occupy 4, 2 and 1 eighths', () => {
  assert.equal(totalUnits([4, 2, 2]), 8);
  assert.equal(fillsMeasure([4, 2, 2]), true);
  assert.equal(canAdd([4, 4], 2), false);
});

test('two eighths equal one quarter', () => {
  assert.equal(equalsQuarterByTwoEighths([1, 1]), true);
  assert.equal(equalsQuarterByTwoEighths([1]), false);
  assert.equal(fractionLabel(2), '1/4');
});

test('dance order is 1/4, 1/8, 1/8, 1/2', () => {
  assert.equal(matchesDanceOrder([2, 1, 1, 4]), true);
  assert.equal(matchesDanceOrder([4, 2, 1, 1]), false);
  assert.equal(fractionLabel(8), '1');
});
