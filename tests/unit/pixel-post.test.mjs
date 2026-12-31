import test from 'node:test';
import assert from 'node:assert/strict';
import { STAMP_BITS, RECEIVE_ROWS, RLE_TASKS, stampIndexes, checkStamp, checkRow, encodeRle, checkRle, optionsRevealAnswer } from '../../src/pixel-post/model.mjs';

test('heart stamp is an 8×8 grid of 0 and 1', () => {
  assert.equal(STAMP_BITS.length, 64);
  assert.equal(stampIndexes().length, 32);
  assert.equal(checkStamp(stampIndexes()).ok, true);
  assert.equal(checkStamp([]).missing, 32);
  assert.equal(checkStamp([...stampIndexes(), 0]).extra, 1);
});

test('telegram rows rebuild dark pixels from 1', () => {
  assert.deepEqual(RECEIVE_ROWS, ['00111100', '01000010', '10100101']);
  assert.equal(checkRow([2, 3, 4, 5], 0).ok, true);
  assert.equal(checkRow([0], 0).ok, false);
  assert.equal(checkRow([1, 6], 1).ok, true);
  assert.equal(checkRow([0, 2, 5, 7], 2).ok, true);
});

test('run-length encoding writes count and value', () => {
  assert.equal(encodeRle('00001111'), '4×0 · 4×1');
  assert.equal(encodeRle('00111000'), '2×0 · 3×1 · 3×0');
  assert.equal(checkRle('4×0 · 4×1', 0).ok, true);
  assert.equal(checkRle('1×0 · 1×1', 0).ok, false);
});

test('RLE option order does not put the answer first', () => {
  for (const task of RLE_TASKS) {
    assert.equal(optionsRevealAnswer(task), false);
    assert.ok(task.options.includes(task.correct));
  }
});
