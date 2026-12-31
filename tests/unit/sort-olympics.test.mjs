import test from 'node:test';
import assert from 'node:assert/strict';
import { START, applyDecision, bubblePass, compareAdjacent, isSorted, nextPair } from '../../src/sort-olympics/model.mjs';

test('adjacent compare says swap only when the left athlete is taller', () => {
  const first = compareAdjacent(START, 0);
  assert.equal(first.left, 5);
  assert.equal(first.right, 2);
  assert.equal(first.shouldSwap, true);
  const second = compareAdjacent([2, 5, 8, 3, 6, 1], 1);
  assert.equal(second.shouldSwap, false);
  assert.equal(compareAdjacent(START, 9).ok, false);
});

test('a wrong decision is rejected and does not change the line', () => {
  const wrong = applyDecision(START, 0, false);
  assert.equal(wrong.ok, false);
  assert.deepEqual(wrong.heights, START);
  assert.equal(wrong.swapped, false);
  const right = applyDecision(START, 0, true);
  assert.equal(right.ok, true);
  assert.equal(right.swapped, true);
  assert.deepEqual(right.heights, [2, 5, 8, 3, 6, 1]);
});

test('one bubble pass counts comparisons and swaps', () => {
  const pass = bubblePass(START);
  assert.equal(pass.compares, 5);
  assert.equal(pass.swaps, 4);
  assert.deepEqual(pass.heights, [2, 5, 3, 6, 1, 8]);
  assert.equal(isSorted(pass.heights), false);
  assert.deepEqual(nextPair(4, 6), { i: 0, wrapped: true });
  assert.equal(isSorted([1, 2, 3, 5, 6, 8]), true);
});
