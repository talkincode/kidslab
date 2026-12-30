import test from 'node:test';
import assert from 'node:assert/strict';
import { formatInt, clampMove, changeBetween, compareInts, ledgerAfterSpend, MISSIONS } from '../../src/updown-world/model.mjs';

test('integers use a minus sign and a leading plus above zero', () => {
  assert.equal(formatInt(5), '+5');
  assert.equal(formatInt(-3), '−3');
  assert.equal(formatInt(0), '0');
  assert.equal(formatInt(-12), '−12');
});

test('rising from -3 to +5 is 8 steps, and moves stay inside the axis', () => {
  assert.equal(changeBetween(-3, 5), 8);
  assert.equal(5 - (-3), 8);
  assert.equal(clampMove(-3, 5, -10, 10), 2);
  assert.equal(clampMove(9, 5, -10, 10), 10);
  assert.equal(clampMove(-8, -5, -10, 10), -10);
  assert.equal(MISSIONS[0].start, -3);
  assert.equal(MISSIONS[0].target, 5);
});

test('-2 is greater than -7, and spending 12 from 7 lands on -5', () => {
  assert.equal(compareInts(-2, -7), 1);
  assert.equal(compareInts(-7, -2), -1);
  assert.equal(ledgerAfterSpend(7, 12), -5);
  assert.deepEqual(MISSIONS[1].options, [-2, -7]);
  assert.equal(MISSIONS[1].correct, 0);
  assert.deepEqual(MISSIONS[2].options, [-5, 5, 19]);
  assert.equal(MISSIONS[2].target, -5);
});
