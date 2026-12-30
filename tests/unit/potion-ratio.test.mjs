import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, ratioText, totalOf, sameRatio, shareByRatio, optionIsCorrect, displayValues } from '../../src/potion-ratio/model.mjs';

test('equivalent ratios keep both parts scaled by the same positive number', () => {
  assert.equal(sameRatio([3, 2], [9, 6]), true);
  assert.equal(sameRatio([3, 2], [300, 200]), true);
  assert.equal(sameRatio([3, 2], [8, 7]), false);
  assert.equal(sameRatio([3, 2], [10, 5]), false);
  assert.equal(ratioText([3, 2]), '3 : 2');
});

test('15 spoons of 3:2 is 9 and 6, and only that slip is correct', () => {
  assert.equal(totalOf([9, 6]), 15);
  assert.equal(optionIsCorrect(0, 1), true);
  assert.equal(optionIsCorrect(0, 0), false);
  assert.equal(optionIsCorrect(0, 2), false);
  assert.deepEqual(displayValues(0, null), [3, 2]);
});

test('scaling 3:2 to 500 spoons multiplies both parts by 100', () => {
  assert.deepEqual(LEVELS[1].options[2], [300, 200]);
  assert.equal(totalOf([300, 200]), 500);
  assert.equal(optionIsCorrect(1, 2), true);
  assert.equal(optionIsCorrect(1, 0), false);
  assert.equal(optionIsCorrect(1, 1), false);
});

test('sharing 100 coins in 2:3:5 gives 20, 30 and 50', () => {
  assert.deepEqual(shareByRatio(100, [2, 3, 5]), [20, 30, 50]);
  assert.equal(optionIsCorrect(2, 1), true);
  assert.equal(optionIsCorrect(2, 0), false);
  assert.equal(optionIsCorrect(2, 2), false);
  assert.equal(shareByRatio(100, [2, 3, 6]), null);
});
