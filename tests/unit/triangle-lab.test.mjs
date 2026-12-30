import test from 'node:test';
import assert from 'node:assert/strict';
import { TRIANGLES, STICK_SETS, interiorAngles, angleSum, formatDegree, formatLength, canFormTriangle, sideRelation } from '../../src/triangle-lab/model.mjs';

test('interior angles of every lab triangle sum to 180 degrees', () => {
  for (const triangle of TRIANGLES) {
    const angles = interiorAngles(triangle);
    assert.equal(angles.length, 3);
    assert.equal(angleSum(angles), 180);
    assert.ok(angles.every((angle) => angle > 0 && angle < 180));
  }
});

test('degree and length labels use the degree sign and centimetres', () => {
  assert.equal(formatDegree(60), '60°');
  assert.equal(formatLength(4), '4 cm');
  assert.equal(formatLength(7, 'cm'), '7 cm');
});

test('triangle inequality is strict: equality degenerates to a line', () => {
  assert.equal(canFormTriangle([2, 3, 7]), false);
  assert.equal(sideRelation([2, 3, 7]), '<');
  assert.equal(canFormTriangle([4, 5, 6]), true);
  assert.equal(sideRelation([4, 5, 6]), '>');
  assert.equal(canFormTriangle([3, 3, 6]), false);
  assert.equal(sideRelation([3, 3, 6]), '=');
  assert.deepEqual(STICK_SETS.map((set) => set.lengths), [[2, 3, 7], [4, 5, 6], [3, 3, 6]]);
  assert.ok(STICK_SETS.every((set) => set.unit === 'cm'));
});
