import test from 'node:test';
import assert from 'node:assert/strict';
import {
  JAR_META,
  CARDS,
  LEVELS,
  SANDBOX_INITIAL,
  SANDBOX_JARS,
  cloneState,
  getLevelById,
  getLevelIndexById,
  applyCard,
  evaluateScript,
  applySandboxPour,
  applySandboxOp,
  computeLiquidRatio,
  computeJarPositions,
} from '../../src/wizard-jars/model.mjs';

test('LEVELS exposes 4 progressive chapters with valid initial & target states', () => {
  assert.equal(LEVELS.length, 4);
  assert.deepEqual(LEVELS.map((l) => l.id), ['coins', 'dragon', 'swap', 'alchemy']);
  assert.equal(getLevelById('coins').initial.coins, 8);
  assert.equal(getLevelById('dragon').initial.anger, 10);
  assert.equal(getLevelById('swap').initial.temp, null);
  assert.equal(getLevelById('nonexistent').id, 'coins');
  assert.equal(getLevelIndexById('swap'), 2);
  assert.equal(getLevelIndexById('unknown'), 0);
});

test('Level 1 (coins) enforces RHS-before-LHS evaluation (F1)', () => {
  const pass = evaluateScript('coins', ['add5']);
  assert.equal(pass.passed, true);
  assert.equal(pass.optimalUsed, true);
  assert.equal(pass.finalState.coins, 13);
  assert.equal(pass.steps[0].rhsExpr, '8 + 5');

  const overwrite = evaluateScript('coins', ['set5']);
  assert.equal(overwrite.passed, false);
  assert.equal(overwrite.failureReason, 'overwrite_literal');
  assert.equal(overwrite.finalState.coins, 5);

  const sub = evaluateScript('coins', ['sub5']);
  assert.equal(sub.passed, false);
  assert.equal(sub.finalState.coins, 3);
});

test('Level 2 (dragon) enforces sequential state updates 10 -> 7 -> 14 (F2)', () => {
  const pass = evaluateScript('dragon', ['calm3', 'doubleAnger']);
  assert.equal(pass.passed, true);
  assert.equal(pass.steps[0].after.anger, 7);
  assert.equal(pass.steps[1].after.anger, 14);
  assert.equal(pass.steps[1].rhsExpr, '7 + 7');

  const wrongOrder = evaluateScript('dragon', ['doubleAnger', 'calm3']);
  assert.equal(wrongOrder.passed, false);
  assert.equal(wrongOrder.failureReason, 'wrong_order');
  assert.equal(wrongOrder.finalState.anger, 17);
});

test('Level 3 (swap) requires temporary jar to avoid overwriting (F3)', () => {
  const pass = evaluateScript('swap', ['tempRed', 'redBlue', 'blueTemp']);
  assert.equal(pass.passed, true);
  assert.equal(pass.finalState.red, 8);
  assert.equal(pass.finalState.blue, 3);
  assert.equal(pass.finalState.temp, 3);
  assert.equal(pass.steps.every((s) => s.isPour), true);

  const lost = evaluateScript('swap', ['redBlue', 'blueRed', 'tempRed']);
  assert.equal(lost.passed, false);
  assert.equal(lost.failureReason, 'value_lost');
  assert.equal(lost.finalState.red, 8);
  assert.equal(lost.finalState.blue, 8);
});

test('Level 4 (alchemy) supports multi-variable synthesis sun=10, moon=20 (F4)', () => {
  const pass = evaluateScript('alchemy', ['sunAddMoon', 'moonDoubleSun']);
  assert.equal(pass.passed, true);
  assert.equal(pass.finalState.sun, 10);
  assert.equal(pass.finalState.moon, 20);

  const incomplete = evaluateScript('alchemy', ['sunAddMoon']);
  assert.equal(incomplete.passed, false);
  assert.equal(incomplete.failureReason, 'incomplete');
});

test('applyCard throws on unknown card id', () => {
  assert.throws(() => applyCard({ coins: 8 }, 'nope'), /Unknown card/);
});

test('Sandbox pouring and operations work cleanly without mutating input state', () => {
  const s0 = cloneState(SANDBOX_INITIAL);
  assert.deepEqual(SANDBOX_JARS, ['a', 'temp', 'b']);

  const badSelf = applySandboxPour(s0, 'a', 'a');
  assert.equal(badSelf.valid, false);

  const p1 = applySandboxPour(s0, 'a', 'temp');
  assert.equal(p1.valid, true);
  assert.equal(p1.after.temp, 6);
  assert.equal(s0.temp, null); // immutable

  const op1 = applySandboxOp(p1.after, 'aAddB');
  assert.equal(op1.valid, true);
  assert.equal(op1.after.a, 15);
  assert.equal(op1.isPour, true);

  const op2 = applySandboxOp(op1.after, 'clearTemp');
  assert.equal(op2.after.temp, null);

  const opBad = applySandboxOp(s0, 'unknownOp');
  assert.equal(opBad.valid, false);
});

test('computeLiquidRatio and computeJarPositions return bounded, symmetric layouts', () => {
  assert.equal(computeLiquidRatio(null, 20), 0);
  assert.equal(computeLiquidRatio(0, 20), 0);
  assert.equal(computeLiquidRatio(1, 20), 0.12);
  assert.equal(computeLiquidRatio(10, 20), 0.5);
  assert.equal(computeLiquidRatio(99, 20), 0.94);

  assert.equal(computeJarPositions(['coins']).length, 1);
  const two = computeJarPositions(['sun', 'moon']);
  assert.equal(two[0].x, -two[1].x);
  const three = computeJarPositions(['red', 'temp', 'blue']);
  assert.equal(three[1].x, 0);
  assert.equal(three[0].x, -three[2].x);
  assert.ok(JAR_META.coins && CARDS.add5);
});
