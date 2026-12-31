import test from 'node:test';
import assert from 'node:assert/strict';
import { BASIC, CORRECTIONS, PARK, LABEL_ORDER, checkLabel, narrowGuess, retrainedGuess, parkDecision } from '../../src/robo-pet-school/model.mjs';

test('basic examples have ball and not-ball labels', () => {
  assert.equal(BASIC.length, 4);
  assert.equal(checkLabel(BASIC[0], true).ok, true);
  assert.equal(checkLabel(BASIC[1], true).ok, false);
  assert.equal(BASIC[0].ball, true);
});

test('narrow training misclassifies the green ball until varied examples', () => {
  assert.equal(CORRECTIONS[0].id, 'green-ball');
  assert.deepEqual(narrowGuess(), { ball: false, confidence: 42, reason: 'narrow' });
  assert.deepEqual(retrainedGuess(), { ball: true, confidence: 96, reason: 'varied' });
});

test('park tests use unseen objects and fixed teaching confidence', () => {
  assert.equal(PARK.length, 6);
  assert.equal(parkDecision(0).ball, true);
  assert.equal(parkDecision(0).confidence, 92);
  assert.equal(parkDecision(3).ball, false);
});

test('label buttons do not start with the first correct answer', () => {
  assert.equal(LABEL_ORDER[0], false);
  assert.equal(BASIC[0].ball, true);
});
