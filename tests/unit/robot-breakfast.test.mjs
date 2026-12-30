import test from 'node:test';
import assert from 'node:assert/strict';
import { execute, compact } from '../../src/robot-breakfast/model.mjs';

test('commands run in slot order and empty slots are skipped', () => {
  assert.deepEqual(compact(['bread', null, 'toast', 'serve']), ['bread', 'toast', 'serve']);
  const result = execute(['bread', 'toast', 'serve'], 0);
  assert.equal(result.ok, true);
  assert.equal(result.steps, 3);
  assert.deepEqual(result.trace.map((s) => s.action), ['bread', 'toast', 'serve']);
});

test('a wrong order stops on the step that cannot continue', () => {
  const jam = execute(['bread', 'toast', 'jam', 'unlockJam', 'serve'], 1);
  assert.equal(jam.ok, false);
  assert.equal(jam.stoppedAt, 2);
  assert.equal(jam.reason, 'disasterJam');
  const milk = execute(['milk', 'cup', 'serve'], 2);
  assert.equal(milk.ok, false);
  assert.equal(milk.stoppedAt, 0);
  assert.equal(milk.reason, 'disasterMilk');
});

test('butter before the oven burns, and serving is required', () => {
  const burn = execute(['bread', 'butter', 'toast', 'serve'], 6);
  assert.equal(burn.ok, false);
  assert.equal(burn.reason, 'disasterBurn');
  assert.equal(burn.stoppedAt, 2);
  const missing = execute(['bread', 'toast'], 0);
  assert.equal(missing.ok, false);
  assert.equal(missing.reason, 'disasterServe');
});
