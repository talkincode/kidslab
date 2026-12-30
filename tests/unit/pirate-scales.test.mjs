import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../../src/pirate-scales/model.mjs';

test('four missions keep the original coin counts and weighing limits', () => {
  assert.equal(M.MISSIONS.length, 4);
  assert.deepEqual(M.MISSIONS.map((m) => [m.coins, m.maxWeigh, m.unknownBias]), [
    [9, 6, false],
    [9, 2, false],
    [27, 3, false],
    [12, 3, true],
  ]);
  assert.equal(M.missionAt(99).id, 'twelve-hard');
  assert.equal(M.missionAt(-2).id, 'nine-free');
});

test('a balance weighing has three mutually exclusive outcomes', () => {
  assert.equal(M.weighResult([1, 2, 3], [4, 5, 6], 5, 'light'), 'left');
  assert.equal(M.weighResult([1, 2, 3], [4, 5, 6], 2, 'light'), 'right');
  assert.equal(M.weighResult([1, 2, 3], [4, 5, 6], 8, 'light'), 'balance');
  assert.equal(M.weighResult([1], [2], 1, 'heavy'), 'left');
  assert.equal(M.weighResult([1], [2], 2, 'heavy'), 'right');
});

test('pans must be non-empty and hold the same number of coins', () => {
  assert.equal(M.canWeighPans([], [1]), 'empty');
  assert.equal(M.canWeighPans([1, 2], [3]), 'unequal');
  assert.equal(M.canWeighPans([1, 2, 3], [4, 5, 6]), 'ok');
});

test('ternary split of nine suspects is 3 / 3 / 3', () => {
  const split = M.ternarySplit([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual(split.left, [1, 2, 3]);
  assert.deepEqual(split.right, [4, 5, 6]);
  assert.deepEqual(split.out, [7, 8, 9]);
});

test('lighter-fake filtering shrinks nine suspects to the light pan or the unweighed group', () => {
  let poss = M.initialPossibilities(9, false);
  assert.equal(poss.length, 9);
  poss = M.filterPossibilities(poss, [1, 2, 3], [4, 5, 6], 'left');
  assert.deepEqual(M.suspectIds(poss), [4, 5, 6]);
  poss = M.filterPossibilities(poss, [4], [5], 'left');
  assert.deepEqual(M.suspectIds(poss), [5]);
  assert.deepEqual(M.genuineIds(9, poss), [1, 2, 3, 4, 6, 7, 8, 9]);
});

test('unknown bias keeps light and heavy hypotheses until a weighing separates them', () => {
  const poss = M.initialPossibilities(12, true);
  assert.equal(poss.length, 24);
  const next = M.filterPossibilities(poss, [1, 2, 3, 4], [5, 6, 7, 8], 'balance');
  assert.deepEqual(M.suspectIds(next), [9, 10, 11, 12]);
  assert.equal(next.length, 8);
});
