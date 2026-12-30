import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAngle, angleKind, missPath } from '../../src/angle-golf/model.mjs';

test('angle input accepts integers from 0 to 180', () => {
  assert.equal(parseAngle('0'), 0);
  assert.equal(parseAngle('180'), 180);
  assert.equal(parseAngle('-1'), null);
  assert.equal(parseAngle('18.5'), null);
  assert.equal(parseAngle('181'), null);
});

test('classifies angles', () => {
  assert.equal(angleKind(0), 'zeroAngle');
  assert.equal(angleKind(27), 'acuteAngle');
  assert.equal(angleKind(90), 'rightAngle');
  assert.equal(angleKind(120), 'obtuseAngle');
  assert.equal(angleKind(180), 'straightAngle');
});

test('a straight miss stays on the baseline', () => {
  const hole = { tee: { x: 92, y: 324 } };
  const pts = missPath(0, hole, 0);
  assert.equal(pts.length, 2);
  assert.ok(Math.abs(pts[1].y - 324) < 1e-6);
});
