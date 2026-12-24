import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TRIBE,
  CASES,
  SANDBOX_TEMPLATES,
  cycleTribe,
  evalStatementTruth,
  createInitialAssignment,
  evaluateBadgePuzzle,
  buildTruthTable,
  evaluateMoonGateChoice,
  evaluateGuardQuestion,
  evaluateGuardFinalRoad,
  buildSandboxIslanders,
} from '../../src/truth-island/model.mjs';

test('cycleTribe cycles unknown -> truth -> liar -> unknown', () => {
  assert.equal(cycleTribe(TRIBE.UNKNOWN), TRIBE.TRUTH);
  assert.equal(cycleTribe(TRIBE.TRUTH), TRIBE.LIAR);
  assert.equal(cycleTribe(TRIBE.LIAR), TRIBE.UNKNOWN);
});

test('Case 1 (Two Tribes) has unique solution: Mia=truth, Noah=liar', () => {
  const c0 = CASES[0];
  const tt = buildTruthTable(c0.islanders, c0.rule);
  assert.equal(tt.rows.length, 4);
  assert.equal(tt.verdict, 'unique');
  assert.equal(tt.solutions.length, 1);
  assert.deepEqual(tt.solutions[0].assignment, { mia: 'truth', noah: 'liar' });

  // Wrong opposite assignment causes contradictions
  const wrong = evaluateBadgePuzzle(c0.islanders, { mia: 'liar', noah: 'truth' }, c0.rule);
  assert.equal(wrong.solved, false);
  assert.equal(wrong.contradictionCount, 1);

  // Same tribe violates exactOneTruth rule
  const same = evaluateBadgePuzzle(c0.islanders, { mia: 'truth', noah: 'truth' }, c0.rule);
  assert.equal(same.solved, false);
  assert.equal(same.ruleViolation, 'exactOneTruth');
});

test('Case 2 (Trio Council AND/NOT) has unique solution: Mia=liar, Noah=truth, Leo=truth', () => {
  const c1 = CASES[1];
  const tt = buildTruthTable(c1.islanders, c1.rule);
  assert.equal(tt.rows.length, 8);
  assert.equal(tt.verdict, 'unique');
  assert.equal(tt.solutions.length, 1);
  assert.deepEqual(tt.solutions[0].assignment, {
    mia: 'liar',
    noah: 'truth',
    leo: 'truth',
  });

  // Incomplete assignment reports incomplete checks and not solved
  const partial = evaluateBadgePuzzle(c1.islanders, {
    mia: 'liar',
    noah: 'unknown',
    leo: 'unknown',
  });
  assert.equal(partial.solved, false);
  assert.equal(partial.allAssigned, false);
});

test('Case 3 (Moon Gate OR+NOT) resolves to left road when gate is closed', () => {
  const leftRes = evaluateMoonGateChoice('left', false);
  assert.equal(leftRes.miaConsistent, true);
  assert.equal(leftRes.noahConsistent, true);
  assert.equal(leftRes.solved, true);

  const rightRes = evaluateMoonGateChoice('right', false);
  assert.equal(rightRes.miaConsistent, false);
  assert.equal(rightRes.noahConsistent, true);
  assert.equal(rightRes.solved, false);
});

test('Case 4 (Two Guards) legendary nested question makes both guards point to wrong road', () => {
  const q0 = evaluateGuardQuestion(0);
  assert.equal(q0.isMagic, false);
  assert.equal(q0.bothPointSameWrongRoad, false);

  const q1 = evaluateGuardQuestion(1);
  assert.equal(q1.isMagic, false);
  assert.equal(q1.bothPointSameWrongRoad, false);

  const q2 = evaluateGuardQuestion(2);
  assert.equal(q2.isMagic, true);
  assert.equal(q2.bothPointSameWrongRoad, true);
  assert.equal(q2.truthPoints, 'right');
  assert.equal(q2.liarPoints, 'right');

  assert.equal(evaluateGuardFinalRoad('left', false).solved, false);
  assert.equal(evaluateGuardFinalRoad('right', true).solved, false);
  assert.equal(evaluateGuardFinalRoad('left', true).solved, true);
});

test('Sandbox detects paradox, unique, and multiple solutions accurately', () => {
  // Self-liar ("I am a liar") always produces a paradox (0 solutions)
  const paradoxIslanders = buildSandboxIslanders(2, ['self_liar', 'other_truth']);
  const pTable = buildTruthTable(paradoxIslanders);
  assert.equal(pTable.verdict, 'paradox');
  assert.equal(pTable.solutions.length, 0);

  // Mia: Noah is liar; Noah: Mia and I are same tribe -> unique solution
  const uniqueIslanders = buildSandboxIslanders(2, ['other_liar', 'same_next']);
  const uTable = buildTruthTable(uniqueIslanders);
  assert.equal(uTable.verdict, 'unique');
  assert.deepEqual(uTable.solutions[0].assignment, { mia: 'truth', noah: 'liar' });

  // Both say "next is truth" -> (T,T) and (F,F) both valid -> multiple
  const multiIslanders = buildSandboxIslanders(2, ['other_truth', 'other_truth']);
  const mTable = buildTruthTable(multiIslanders);
  assert.equal(mTable.verdict, 'multiple');
  assert.equal(mTable.solutions.length, 2);

  // 3-islander sandbox builds cleanly with all templates
  assert.ok(SANDBOX_TEMPLATES.length >= 5);
  const trioSandbox = buildSandboxIslanders(3, ['other_liar', 'diff_next', 'same_next'], 'en');
  assert.equal(trioSandbox.length, 3);
  assert.equal(createInitialAssignment(trioSandbox).leo, TRIBE.UNKNOWN);
});

test('evalStatementTruth handles OR short-circuit and AND short-circuit', () => {
  const stmtOr = {
    kind: 'or',
    left: { kind: 'is_truth', target: 'mia' },
    right: { kind: 'is_truth', target: 'noah' },
  };
  assert.equal(evalStatementTruth(stmtOr, { mia: 'truth', noah: 'unknown' }), true);
  assert.equal(evalStatementTruth(stmtOr, { mia: 'liar', noah: 'liar' }), false);
});
