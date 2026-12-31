import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, decide, runQueue } from '../../src/iffy-zoo/model.mjs';

test('rules are checked top to bottom and the first true branch runs', () => {
  const rules = [{ c1: 'herbivore', food: 'grass' }, { c1: 'panda', food: 'bamboo' }];
  const panda = decide('panda', rules, 'meat');
  assert.equal(panda.branch, 0);
  assert.equal(panda.food, 'grass');
  assert.equal(panda.ok, false);
  const ordered = decide('panda', [{ c1: 'panda', food: 'bamboo' }, { c1: 'herbivore', food: 'grass' }], 'meat');
  assert.equal(ordered.branch, 0);
  assert.equal(ordered.food, 'bamboo');
  assert.equal(ordered.ok, true);
});

test('else runs only when no if condition matches', () => {
  const lion = decide('lion', [{ c1: 'herbivore', food: 'grass' }], 'meat');
  assert.equal(lion.branch, -1);
  assert.equal(lion.food, 'meat');
  assert.equal(lion.ok, true);
  const wrongElse = decide('lion', LEVELS[0].start, LEVELS[0].elseFood);
  assert.equal(wrongElse.branch, -1);
  assert.equal(wrongElse.ok, false);
});

test('a queue succeeds only when every animal gets its own food', () => {
  const bad = runQueue(LEVELS[0].animals, LEVELS[0].start, LEVELS[0].elseFood);
  assert.equal(bad.ok, false);
  const good = runQueue(LEVELS[0].animals, [{ c1: 'herbivore', food: 'grass' }], 'meat');
  assert.equal(good.ok, true);
  const striped = runQueue(LEVELS[1].animals, [{ c1: 'striped', food: 'grass' }], 'meat');
  assert.equal(striped.ok, false);
  const diet = runQueue(LEVELS[1].animals, [{ c1: 'herbivore', food: 'grass' }], 'meat');
  assert.equal(diet.ok, true);
});
