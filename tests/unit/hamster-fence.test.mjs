import test from 'node:test';
import assert from 'node:assert/strict';
import { occupiedCells, metrics, isSuccess } from '../../src/hamster-fence/model.mjs';

const normal = { kind: 'normal', budget: 14, goal: 12 };

test('rectangle perimeter and area match the fence budget', () => {
  const m = metrics(normal, { w: 3, h: 4 });
  assert.equal(m.area, 12);
  assert.equal(m.perimeter, 14);
  assert.equal(isSuccess(normal, { w: 3, h: 4 }), true);
  assert.equal(isSuccess(normal, { w: 1, h: 4 }), false);
});

test('a wall skips the top edge and an L shape counts only outer edges', () => {
  const wall = metrics({ kind: 'wall' }, { w: 8, h: 4 });
  assert.equal(wall.area, 32);
  assert.equal(wall.perimeter, 16);
  const ell = { kind: 'l' };
  const shape = { w: 3, h: 3, ew: 2, eh: 2 };
  assert.equal(occupiedCells(ell, shape).size, 13);
  const m = metrics(ell, shape);
  assert.equal(m.area, 13);
  assert.equal(m.perimeter, 16);
});

test('reverse level keeps area 24 and asks for a short perimeter', () => {
  const reverse = { kind: 'reverse', area: 24, goalPerimeter: 20 };
  assert.equal(isSuccess(reverse, { w: 3, h: 8 }), false);
  assert.equal(metrics(reverse, { w: 4, h: 6 }).perimeter, 20);
  assert.equal(isSuccess(reverse, { w: 4, h: 6 }), true);
});
