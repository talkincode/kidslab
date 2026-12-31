import test from 'node:test';
import assert from 'node:assert/strict';
import { checkSequence, chooseStrategy, makeCake, callMatches, reuseChangesOutput, ORDERS } from '../../src/function-kitchen/model.mjs';

test('steps must run whisk, flavor, then bake', () => {
  assert.equal(checkSequence(['flavor', 'whisk', 'bake']).ok, false);
  const ok = checkSequence(['whisk', 'flavor', 'bake']);
  assert.equal(ok.ok, true);
  assert.equal(ok.output.kind, 'cupcake');
});

test('copying repeated steps overflows, a recipe can be reused', () => {
  assert.equal(chooseStrategy('manual').ok, false);
  assert.equal(chooseStrategy('recipe').ok, true);
});

test('changing parameters changes the output', () => {
  const mini = makeCake('strawberry', 'mini');
  const tall = makeCake('chocolate', 'tall');
  assert.notEqual(mini.color, tall.color);
  assert.ok(tall.height > mini.height);
  assert.equal(reuseChangesOutput(), true);
  assert.equal(callMatches(ORDERS[0], 'chocolate', 'tall').ok, false);
  assert.equal(callMatches(ORDERS[0], 'strawberry', 'mini').ok, true);
});
