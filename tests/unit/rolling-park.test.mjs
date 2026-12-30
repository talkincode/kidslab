import test from 'node:test';
import assert from 'node:assert/strict';
import { circumference, ratio, acceptGuess, forwardDistance, reverseDiameter, judgeForward, judgeReverse } from '../../src/rolling-park/model.mjs';

test('circumference over diameter is pi', () => {
  for (const d of [80, 130, 184]) {
    assert.ok(Math.abs(ratio(circumference(d), d) - Math.PI) < 1e-9);
  }
});

test('guess accepts rough estimates between 2.9 and 3.3', () => {
  assert.equal(acceptGuess('3'), true);
  assert.equal(acceptGuess('3.14'), true);
  assert.equal(acceptGuess('10'), false);
  assert.equal(acceptGuess('2.8'), false);
});

test('challenge answers use pi', () => {
  assert.ok(Math.abs(forwardDistance(2, 3) - 18.84) < 0.02);
  assert.ok(judgeForward(18.8, 2, 3));
  assert.equal(judgeForward(10, 2, 3), false);
  assert.ok(Math.abs(reverseDiameter(31.4, 5) - 2) < 0.01);
  assert.equal(judgeReverse(2, 31.4, 5), true);
  assert.equal(judgeReverse(1, 31.4, 5), false);
});
