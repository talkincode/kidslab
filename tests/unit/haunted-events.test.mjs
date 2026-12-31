import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, connect, checkWiring, runShow, poolPairsByIndex } from '../../src/haunted-events/model.mjs';

test('an action runs only for the event wired to it', () => {
  const level = LEVELS[0];
  let wires = {};
  wires = connect(wires, 'door', 'confetti');
  wires = connect(wires, 'tile', 'skeleton');
  wires = connect(wires, 'portrait', 'bats');
  assert.equal(checkWiring(level, wires).ok, false);
  wires = { door: 'bats', tile: 'skeleton', portrait: 'confetti' };
  assert.equal(checkWiring(level, wires).ok, true);
});

test('out-of-order events still fire their own handlers', () => {
  const level = LEVELS[1];
  const result = runShow(level, { window: 'owl', closet: 'ghost', clock: 'pumpkin' });
  assert.equal(result.ok, true);
  assert.deepEqual(result.fired.map((step) => step.event), ['closet', 'clock', 'window']);
});

test('a finished action can emit the next event in a chain', () => {
  const level = LEVELS[2];
  const result = runShow(level, { door: 'bats', batsDone: 'bell', bellRang: 'ghost', ghostBumped: 'pumpkin' });
  assert.deepEqual(result.fired.map((step) => step.action), ['bats', 'bell', 'ghost', 'pumpkin']);
});

test('action pools are not lined up with the correct wiring', () => {
  for (const level of LEVELS) assert.equal(poolPairsByIndex(level), false);
});
