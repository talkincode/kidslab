import test from 'node:test';
import assert from 'node:assert/strict';
import { caesar, checkSeal, checkDecode, checkFrequent, checkMapping, DECODE_ANSWERS, LETTER_CHOICES, MAPPING_CHOICES, PLAIN } from '../../src/cipher-club/model.mjs';

test('Caesar shift wraps around the alphabet', () => {
  assert.equal(caesar(PLAIN, 3), 'PHHW DW WUHH');
  assert.equal(caesar('XYZ', 3), 'ABC');
  assert.equal(caesar('ABC', -3), 'XYZ');
  assert.equal(checkSeal(3).ok, true);
  assert.equal(checkSeal(0).ok, false);
});

test('reverse key 5 restores CLUB ROOM', () => {
  assert.equal(checkDecode('CLUB ROOM').ok, true);
  assert.equal(checkDecode('CODE ROOM').ok, false);
  assert.equal(caesar('HQZG WTTR', -5), 'CLUB ROOM');
});

test('frequency clue points to H and H maps to E', () => {
  assert.equal(checkFrequent('H').ok, true);
  assert.equal(checkFrequent('K').ok, false);
  assert.equal(checkMapping('H→E').ok, true);
  assert.equal(checkMapping('H→T').ok, false);
});

test('choice order does not start with the answer', () => {
  assert.notEqual(DECODE_ANSWERS[0], 'CLUB ROOM');
  assert.notEqual(LETTER_CHOICES[0], 'H');
  assert.notEqual(MAPPING_CHOICES[0], 'H→E');
});
