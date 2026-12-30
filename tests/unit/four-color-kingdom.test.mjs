import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS, parsePath, conflictsOf, usedColors } from '../../src/four-color-kingdom/model.mjs';

test('parses kingdom outlines', () => {
  assert.equal(MAPS.length, 4);
  assert.ok(parsePath(MAPS[0].regions[0].d).length >= 4);
});

test('flags adjacent regions that share a color', () => {
  const pairs = conflictsOf(MAPS[0], { crown: 'rose', east: 'rose', west: 'mint' });
  assert.equal(pairs.length, 1);
  assert.deepEqual(pairs[0].slice().sort(), ['crown', 'east']);
  assert.equal(conflictsOf(MAPS[0], { crown: 'rose', east: 'sun', west: 'mint', south: 'sky' }).length, 0);
  assert.equal(usedColors({ a: 'rose', b: 'rose', c: 'sun' }).size, 2);
});
