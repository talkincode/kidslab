import test from 'node:test';
import assert from 'node:assert/strict';
import { minSteps, validMove, starsFor, rowOf, colOf } from '../../src/hundred-metro/model.mjs';

test('hundred chart rows and columns', () => {
  assert.equal(rowOf(23), 2);
  assert.equal(colOf(23), 2);
  assert.equal(minSteps(23, 67), 8);
});

test('row ends do not wrap', () => {
  assert.equal(validMove(10, 1), false);
  assert.equal(validMove(11, -1), false);
  assert.equal(validMove(5, -10), false);
  assert.equal(validMove(95, 10), false);
  assert.equal(validMove(23, 10), true);
});

test('stars reward shortest routes', () => {
  assert.equal(starsFor(8, 8), 3);
  assert.equal(starsFor(10, 8), 2);
  assert.equal(starsFor(12, 8), 1);
});
