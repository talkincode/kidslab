import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LEVELS, expression, equationText, canApply, applyOperation, isolatedValue,
  sidesBalanced, sidePieces, pieceTotal, removeOneSide, constantAmount,
} from '../../src/balance-circus/model.mjs';

test('three acts use equals signs and integer solutions 18, 5 and 8', () => {
  assert.deepEqual(LEVELS.map((level) => equationText(level.left, level.right)), [
    'x + 20 = 38',
    '2x + 3 = x + 8',
    '3x + 6 = 30',
  ]);
  assert.deepEqual(LEVELS.map((level) => level.answer), [18, 5, 8]);
  LEVELS.forEach((level) => {
    assert.equal(sidesBalanced(level.left, level.right, level.answer), true);
    assert.match(equationText(level.left, level.right), / = /);
    assert.doesNotMatch(equationText(level.left, level.right), /＝|==/);
  });
});

test('doing the same operation on both sides preserves balance', () => {
  LEVELS.forEach((level) => {
    let left = { ...level.left };
    let right = { ...level.right };
    for (const operation of level.operations) {
      if (!canApply(operation, left, right)) continue;
      const next = applyOperation(operation, left, right);
      assert.equal(sidesBalanced(next.left, next.right, level.answer), true, equationText(next.left, next.right));
      left = next.left;
      right = next.right;
    }
  });

  let left = { ...LEVELS[0].left };
  let right = { ...LEVELS[0].right };
  let next = applyOperation(LEVELS[0].operations[0], left, right);
  assert.equal(equationText(next.left, next.right), 'x + 10 = 28');
  next = applyOperation(LEVELS[0].operations[0], next.left, next.right);
  assert.equal(equationText(next.left, next.right), 'x = 18');
  assert.equal(isolatedValue(next.left, next.right), 18);

  next = applyOperation(LEVELS[1].operations[0], LEVELS[1].left, LEVELS[1].right);
  assert.equal(equationText(next.left, next.right), 'x + 3 = 8');
  next = applyOperation(LEVELS[1].operations[1], next.left, next.right);
  assert.equal(equationText(next.left, next.right), 'x = 5');
  assert.equal(isolatedValue(next.left, next.right), 5);

  next = applyOperation(LEVELS[2].operations[1], LEVELS[2].left, LEVELS[2].right);
  assert.equal(equationText(next.left, next.right), 'x + 2 = 10');
  assert.equal(constantAmount(LEVELS[2].operations[0], next.left, next.right), 2);
  next = applyOperation(LEVELS[2].operations[0], next.left, next.right);
  assert.equal(equationText(next.left, next.right), 'x = 8');
  assert.equal(isolatedValue(next.left, next.right), 8);
});

test('changing only one side breaks the balance and is not a solution step', () => {
  const level = LEVELS[0];
  const leftOnly = removeOneSide(level.left, level.operations[0], level.right);
  assert.equal(sidesBalanced(leftOnly, level.right, level.answer), false);
  const rightOnly = removeOneSide(level.right, level.operations[0], level.left);
  assert.equal(sidesBalanced(level.left, rightOnly, level.answer), false);
});

test('scene pieces match each side of the equation and do not reveal x early', () => {
  const samples = [
    LEVELS[0].left, LEVELS[0].right,
    LEVELS[1].left, LEVELS[1].right,
    LEVELS[2].left, LEVELS[2].right,
    { x: 1, c: 10 }, { x: 0, c: 28 }, { x: 1, c: 0 }, { x: 0, c: 18 },
    { x: 1, c: 2 }, { x: 0, c: 10 }, { x: 3, c: 0 },
  ];
  for (const side of samples) {
    const pieces = sidePieces(side);
    assert.equal(pieces.filter((piece) => piece.kind === 'x').length, side.x);
    const kg = pieces.filter((piece) => piece.kind === 'kg').reduce((sum, piece) => sum + piece.value, 0);
    assert.equal(kg, side.c, expression(side));
    pieces.filter((piece) => piece.kind === 'x').forEach((piece) => assert.equal(piece.label, 'x'));
  }
  assert.deepEqual(sidePieces(LEVELS[0].right).map((piece) => piece.label), ['10', '10', '10', '8']);
  assert.equal(pieceTotal(sidePieces(LEVELS[0].left), 18), pieceTotal(sidePieces(LEVELS[0].right), 18));
});

test('division by zero is rejected and unsolved boards are not isolated', () => {
  assert.equal(canApply({ type: 'divide', amount: 0 }, { x: 3, c: 6 }, { x: 0, c: 30 }), false);
  assert.equal(isolatedValue(LEVELS[0].left, LEVELS[0].right), null);
  assert.equal(isolatedValue({ x: 1, c: 10 }, { x: 0, c: 28 }), null);
});
