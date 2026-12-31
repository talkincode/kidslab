import test from 'node:test';
import assert from 'node:assert/strict';
import { BITS, DECODE_ROUNDS, MESSAGE, signalValue, bitsForValue, checkSend, checkDecode, letterValue } from '../../src/binary-lighthouse/model.mjs';

test('five lamps are 16, 8, 4, 2, 1 and lit values add up', () => {
  assert.deepEqual(BITS, [16, 8, 4, 2, 1]);
  assert.equal(signalValue([16, 2, 1]), 19);
  assert.deepEqual(bitsForValue(19), [16, 2, 1]);
  assert.equal(checkSend([16], 19).ok, false);
  assert.equal(checkSend([16, 2, 1], 19).value, 19);
});

test('decode rounds and SOS letter numbers', () => {
  assert.equal(checkDecode(18, DECODE_ROUNDS[0]).ok, false);
  assert.equal(checkDecode(22, DECODE_ROUNDS[0]).ok, true);
  assert.equal(letterValue('S'), 19);
  assert.equal(letterValue('O'), 15);
  assert.deepEqual(MESSAGE.map((item) => item.value), [19, 15, 19]);
});

test('decode options are not sorted with the answer in a fixed reveal', () => {
  for (const round of DECODE_ROUNDS) {
    const sorted = [...round.options].sort((a, b) => a - b);
    assert.notDeepEqual(round.options, sorted);
    assert.notEqual(round.options[1], round.value);
  }
});
