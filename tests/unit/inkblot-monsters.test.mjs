import test from 'node:test';
import assert from 'node:assert/strict';
import { mirrorX, distanceToAxis, isLeftHalf, canFold, mirrorChoiceMatches, isImpostor, rotationalOrder } from '../../src/inkblot-monsters/model.mjs';

test('reflection keeps equal perpendicular distance to the axis', () => {
  const x = 295;
  const reflected = mirrorX(x);
  assert.equal(distanceToAxis(x), distanceToAxis(reflected));
  assert.equal(mirrorX(reflected), x);
});

test('ink is accepted only on the left half of the sheet', () => {
  assert.equal(isLeftHalf(295, 190), true);
  assert.equal(isLeftHalf(605, 190), false);
  assert.equal(isLeftHalf(40, 190), false);
});

test('folding needs at least three blots', () => {
  assert.equal(canFold(2), false);
  assert.equal(canFold(3), true);
});

test('mirror rounds and impostor match the lab rules', () => {
  assert.equal(mirrorChoiceMatches(1, 1), true);
  assert.equal(mirrorChoiceMatches(0, 1), false);
  assert.equal(isImpostor(1), true);
  assert.equal(isImpostor(0), false);
});

test('a 60 degree repeat gives order-6 rotational symmetry', () => {
  assert.equal(rotationalOrder(60), 6);
});
