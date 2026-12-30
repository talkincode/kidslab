import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, expectedKeys, judgePrediction, cellPose, foldAngles, holeCountAt } from '../../src/punch-origami/model.mjs';

test('mirror holes double with each fold', () => {
  assert.deepEqual([...expectedKeys(LEVELS[0])].sort(), ['0,1', '3,1']);
  assert.equal(expectedKeys(LEVELS[1]).size, 4);
  assert.equal(expectedKeys(LEVELS[2]).size, 8);
  assert.equal(expectedKeys(LEVELS[3]).size, 16);
});

test('prediction judge reports empty, extra, and wrong picks', () => {
  assert.equal(judgePrediction(new Set(), LEVELS[0]).reason, 'needPick');
  assert.equal(judgePrediction(new Set(['0,1', '3,1', '1,1']), LEVELS[0]).reason, 'tooMany');
  assert.equal(judgePrediction(new Set(['0,0']), LEVELS[0]).reason, 'wrong');
  assert.equal(judgePrediction(new Set(['0,1', '3,1']), LEVELS[0]).ok, true);
});

test('folded packet stacks and open sheet returns cells home', () => {
  const folded = cellPose(LEVELS[3].folds, 3, 3, 0);
  const home = cellPose(LEVELS[3].folds, 0, 0, 0);
  assert.ok(Math.abs(folded.x - home.x) < 1e-6);
  assert.ok(Math.abs(folded.z - home.z) < 1e-6);
  const open = cellPose(LEVELS[3].folds, 3, 3, 1);
  assert.ok(Math.abs(open.x - 1.5) < 1e-6);
  assert.ok(Math.abs(open.z - 1.5) < 1e-6);
  const angles = foldAngles(LEVELS[3].folds, 0);
  assert.ok(angles.every((a) => Math.abs(a - Math.PI) < 1e-6));
  assert.equal(holeCountAt(0, LEVELS[3].folds), 1);
  assert.equal(holeCountAt(1, LEVELS[3].folds), 16);
});
