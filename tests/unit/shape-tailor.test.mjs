import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MISSIONS, parallelogramArea, triangleArea, trapezoidArea, answerFor,
  formatLength, formatArea, quoteResult,
} from '../../src/shape-tailor/model.mjs';

test('parallelogram area is base times height, with centimetre units', () => {
  assert.equal(parallelogramArea(8, 5), 40);
  assert.equal(answerFor(0), 40);
  assert.equal(formatLength(8), '8 cm');
  assert.equal(formatArea(40), '40 cm²');
});

test('triangle area is half of base times height', () => {
  assert.equal(triangleArea(8, 6), 24);
  assert.equal(parallelogramArea(8, 6), 48);
  assert.equal(triangleArea(8, 6) * 2, parallelogramArea(8, 6));
  assert.equal(answerFor(1), 24);
});

test('trapezoid area is the average of the bases times the height', () => {
  assert.equal(MISSIONS[2].top, 6);
  assert.equal(MISSIONS[2].bottom, 10);
  assert.equal(trapezoidArea(6, 10, 4), 32);
  assert.equal(answerFor(2), 32);
  assert.equal(formatArea(answerFor(2)), '32 cm²');
});

test('a wrong quote only reports whether it is low or high', () => {
  assert.equal(quoteResult(30, 40), 'wrong-low');
  assert.equal(quoteResult(48, 24), 'wrong-high');
  assert.equal(quoteResult(32, 32), 'correct');
});
