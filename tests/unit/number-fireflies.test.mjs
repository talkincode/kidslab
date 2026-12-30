import test from 'node:test';
import assert from 'node:assert/strict';
import { neededSum, sumOf, isMakeTen, pointInPoly, judgeCatch } from '../../src/number-fireflies/model.mjs';

test('needed sum follows add, subtraction, and rain targets', () => {
  assert.equal(neededSum({ type: 'add', target: 5 }), 5);
  assert.equal(neededSum({ type: 'sub', start: 12, result: 8 }), 4);
  assert.equal(neededSum({ type: 'rain', target: 10 }), 10);
});

test('lasso judgement accepts the target sum and flags make-ten pairs', () => {
  assert.equal(sumOf([7, 3]), 10);
  assert.equal(isMakeTen([7, 3]), true);
  assert.equal(isMakeTen([6, 4, 0]), false);
  assert.deepEqual(judgeCatch([2, 3], 5), { sum: 5, ok: true, makeTen: false });
  assert.deepEqual(judgeCatch([7, 3], 10), { sum: 10, ok: true, makeTen: true });
  assert.equal(judgeCatch([1, 2], 5).ok, false);
  assert.equal(judgeCatch([], 5).ok, false);
});

test('point in polygon uses the ground plane x/z', () => {
  const square = [{ x: 0, z: 0 }, { x: 2, z: 0 }, { x: 2, z: 2 }, { x: 0, z: 2 }];
  assert.equal(pointInPoly({ x: 1, z: 1 }, square), true);
  assert.equal(pointInPoly({ x: 3, z: 1 }, square), false);
});
