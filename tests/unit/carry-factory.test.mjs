import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ORDERS,
  PLACE_VALUES,
  splitDigits,
  evaluateValue,
  isNormalized,
  canCarry,
  canBorrow,
  findOverflowPlace,
  findShortagePlace,
  findBorrowSource,
  createOrderState,
  createProblemState,
  createSandboxState,
  loadSecondOperand,
  applyCarry,
  applyBorrow,
  adjustSandboxPlace,
  inspectOrShip,
  getNextRecommendedAction,
  getVerticalEquation,
} from '../../src/carry-factory/model.mjs';

test('carry-factory: splitDigits and evaluateValue round-trip accurately', () => {
  assert.deepEqual(PLACE_VALUES, [1000, 100, 10, 1]);
  assert.deepEqual(splitDigits(0), [0, 0, 0, 0]);
  assert.deepEqual(splitDigits(47), [0, 0, 4, 7]);
  assert.deepEqual(splitDigits(302), [0, 3, 0, 2]);
  assert.deepEqual(splitDigits(9999), [9, 9, 9, 9]);
  assert.equal(evaluateValue([1, 2, 3, 4]), 1234);
  assert.equal(evaluateValue([0, 0, 7, 15]), 85);
  assert.equal(isNormalized([0, 0, 8, 5]), true);
  assert.equal(isNormalized([0, 0, 7, 15]), false);
});

test('carry-factory: Order 1 (47 + 38 = 85) single carry flow', () => {
  let s = createOrderState(0);
  assert.equal(s.a, 47);
  assert.equal(s.b, 38);
  assert.equal(s.phase, 'ready');
  assert.deepEqual(s.counts, [0, 0, 4, 7]);
  assert.deepEqual(getNextRecommendedAction(s), { type: 'load', index: -1 });

  s = loadSecondOperand(s);
  assert.equal(s.phase, 'work');
  assert.deepEqual(s.counts, [0, 0, 7, 15]);
  assert.equal(findOverflowPlace(s.counts), 3);
  assert.equal(canCarry(s.counts, 3), true);
  assert.equal(canCarry(s.counts, 2), false);

  // Early inspection should fail due to overflow at ones
  const early = inspectOrShip(s);
  assert.equal(early.ok, false);
  assert.equal(early.reason, 'overflow');
  assert.equal(early.place, 3);

  // Carry 10 ones -> 1 ten
  s = applyCarry(s, 3);
  assert.deepEqual(s.counts, [0, 0, 8, 5]);
  assert.deepEqual(s.carryMarks, [0, 0, 1, 0]);
  assert.equal(evaluateValue(s.counts), 85);
  assert.deepEqual(getNextRecommendedAction(s), { type: 'inspect', index: -1 });

  const done = inspectOrShip(s);
  assert.equal(done.ok, true);
  assert.equal(done.answer, 85);
  assert.equal(done.state.phase, 'done');
});

test('carry-factory: Order 4 (999 + 1 = 1000) chain carry across all 4 places', () => {
  let s = createOrderState(3);
  assert.equal(s.a, 999);
  assert.equal(s.b, 1);
  assert.equal(s.magic, true);

  s = loadSecondOperand(s);
  assert.deepEqual(s.counts, [0, 9, 9, 10]);

  s = applyCarry(s, 3);
  assert.deepEqual(s.counts, [0, 9, 10, 0]);
  assert.equal(findOverflowPlace(s.counts), 2);

  s = applyCarry(s, 2);
  assert.deepEqual(s.counts, [0, 10, 0, 0]);
  assert.equal(findOverflowPlace(s.counts), 1);

  s = applyCarry(s, 1);
  assert.deepEqual(s.counts, [1, 0, 0, 0]);
  assert.deepEqual(s.carryMarks, [1, 1, 1, 0]);
  assert.equal(findOverflowPlace(s.counts), -1);

  const done = inspectOrShip(s);
  assert.equal(done.ok, true);
  assert.equal(done.answer, 1000);
});

test('carry-factory: Order 5 (83 - 47 = 36) single borrow and ship flow', () => {
  let s = createOrderState(4);
  assert.equal(s.op, 'subtract');
  assert.deepEqual(s.counts, [0, 0, 8, 3]);

  s = loadSecondOperand(s);
  assert.deepEqual(s.demand, [0, 0, 4, 7]);
  assert.equal(findShortagePlace(s.counts, s.demand), 3);
  assert.equal(findBorrowSource(s.counts, s.demand), 2);

  // Early ship fails
  const early = inspectOrShip(s);
  assert.equal(early.ok, false);
  assert.equal(early.reason, 'shortage');

  // Borrow 1 ten -> 10 ones
  s = applyBorrow(s, 2);
  assert.deepEqual(s.counts, [0, 0, 7, 13]);
  assert.deepEqual(s.borrowMarks, [0, 0, 1, 0]);
  assert.equal(evaluateValue(s.counts), 83);
  assert.deepEqual(getNextRecommendedAction(s), { type: 'ship', index: -1 });

  const done = inspectOrShip(s);
  assert.equal(done.ok, true);
  assert.equal(done.answer, 36);
  assert.deepEqual(done.state.counts, [0, 0, 3, 6]);
});

test('carry-factory: Order 6 (302 - 178 = 124) borrowing across zero', () => {
  let s = createOrderState(5);
  s = loadSecondOperand(s);
  assert.deepEqual(s.counts, [0, 3, 0, 2]);
  assert.deepEqual(s.demand, [0, 1, 7, 8]);

  // Shortage at ones (2 < 8), tens is 0, so nearest borrow source is hundreds (index 1)
  assert.deepEqual(getNextRecommendedAction(s), { type: 'borrow', index: 1, target: 3 });
  assert.equal(canBorrow(s.counts, 2), false);
  assert.equal(canBorrow(s.counts, 1), true);

  // Split 1 hundred -> 10 tens
  s = applyBorrow(s, 1);
  assert.deepEqual(s.counts, [0, 2, 10, 2]);
  assert.deepEqual(getNextRecommendedAction(s), { type: 'borrow', index: 2, target: 3 });

  // Split 1 ten -> 10 ones
  s = applyBorrow(s, 2);
  assert.deepEqual(s.counts, [0, 2, 9, 12]);
  assert.deepEqual(getNextRecommendedAction(s), { type: 'ship', index: -1 });

  const done = inspectOrShip(s);
  assert.equal(done.ok, true);
  assert.equal(done.answer, 124);
  assert.deepEqual(done.state.counts, [0, 1, 2, 4]);
});

test('carry-factory: all 6 built-in orders solve cleanly via recommended actions', () => {
  assert.equal(ORDERS.length, 6);
  for (let i = 0; i < ORDERS.length; i++) {
    let s = createOrderState(i);
    let guard = 0;
    while (s.phase !== 'done' && guard < 20) {
      guard++;
      const act = getNextRecommendedAction(s);
      if (act.type === 'load') s = loadSecondOperand(s);
      else if (act.type === 'carry') s = applyCarry(s, act.index);
      else if (act.type === 'borrow') s = applyBorrow(s, act.index);
      else if (act.type === 'inspect' || act.type === 'ship') {
        const res = inspectOrShip(s);
        assert.equal(res.ok, true, `Order ${i + 1} failed inspection`);
        s = res.state;
      }
    }
    assert.equal(s.phase, 'done');
    assert.equal(evaluateValue(s.counts), s.expectedAnswer);
    assert.equal(isNormalized(s.counts), true);
  }
});

test('carry-factory: sandbox free adjustments and custom problem swapping when b > a', () => {
  let sb = createSandboxState(19);
  assert.deepEqual(sb.counts, [0, 0, 1, 9]);
  sb = adjustSandboxPlace(sb, 3, 1);
  assert.deepEqual(sb.counts, [0, 0, 1, 10]);
  assert.equal(evaluateValue(sb.counts), 20);
  sb = applyCarry(sb, 3);
  assert.deepEqual(sb.counts, [0, 0, 2, 0]);
  assert.equal(evaluateValue(sb.counts), 20);

  // Custom subtraction where b > a swaps cleanly so no negative result
  const custom = createProblemState({ mode: 'sandbox', a: 25, b: 80, op: 'subtract' });
  assert.equal(custom.a, 80);
  assert.equal(custom.b, 25);
  assert.equal(custom.expectedAnswer, 55);
});

test('carry-factory: getVerticalEquation syncs active columns and carry/borrow marks', () => {
  let s = createOrderState(2); // 286 + 175 = 461
  s = loadSecondOperand(s);
  const eq1 = getVerticalEquation(s);
  assert.equal(eq1.startCol, 1); // 3-digit
  assert.equal(eq1.activePlace, 3);
  assert.deepEqual(eq1.resultDigits, [0, 3, 15, 11]);

  s = applyCarry(s, 3);
  s = applyCarry(s, 2);
  const eq2 = getVerticalEquation(s);
  assert.deepEqual(eq2.carryMarks, [0, 1, 1, 0]);
  assert.deepEqual(eq2.resultDigits, [0, 4, 6, 1]);
  assert.equal(eq2.actionType, 'inspect');
});
