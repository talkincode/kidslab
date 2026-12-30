import test from 'node:test';
import assert from 'node:assert/strict';
import { sureNumber, worstCaseFilled } from '../../src/bet-party/model.mjs';

test('sure number is one more than the worst case without a repeat', () => {
  assert.equal(sureNumber(12, 2), 13);
  assert.equal(sureNumber(3, 2), 4);
  assert.equal(sureNumber(12, 3), 25);
  assert.equal(sureNumber(26, 2), 27);
  assert.equal(worstCaseFilled(12, 2), 12);
});
