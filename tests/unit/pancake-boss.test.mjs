import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateSchedule, minimumMinutes, finishClock, parallelMinutes, scheduleMinutes, tokensForMission,
} from '../../src/pancake-boss/model.mjs';

test('two pancakes need four sides and finish in 6 minutes', () => {
  assert.deepEqual(tokensForMission(0), ['A1', 'A2', 'B1', 'B2']);
  assert.equal(scheduleMinutes(0), 6);
  assert.equal(minimumMinutes(2), 6);
  assert.equal(validateSchedule(['A1', 'B1', 'A2', 'B2'], 0).ok, true);
});

test('three pancakes reach the 9 minute lower bound only when sides rotate', () => {
  assert.equal(minimumMinutes(3), 9);
  assert.equal(scheduleMinutes(1), 9);
  assert.equal(validateSchedule(['A1', 'B1', 'A2', 'C1', 'B2', 'C2'], 1).ok, true);
  const same = validateSchedule(['A1', 'A2', 'B1', 'C1', 'B2', 'C2'], 1);
  assert.equal(same.key, 'sameRound');
  assert.equal(same.args[0], 'A');
});

test('empty and incomplete schedules are rejected', () => {
  assert.equal(validateSchedule([null, null, null, null], 0).key, 'empty');
  assert.equal(validateSchedule(['A1', null, null, null], 0).key, 'incomplete');
});

test('7:52 plus 9 minutes is 8:01, and soy finishes inside the pancake time', () => {
  assert.equal(finishClock('7:52', 9), '8:01');
  assert.equal(parallelMinutes(9, 6), 9);
  assert.equal(parallelMinutes(9, 6) === 15, false);
});
