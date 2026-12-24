import assert from 'node:assert/strict';
import test from 'node:test';
import {
  minMoves,
  totalStates,
  createInitialPegs,
  validateMove,
  applyMove,
  isSolved,
  generateOptimalMoves,
  solveFromState,
  getNextHint,
  getRecursionStages,
  evaluateRun,
  brahmaLegendStats,
  discDimensions,
  stageForMoveIndex,
} from '../../src/hanoi-tower/model.mjs';

test('minMoves matches exact 2^n - 1 formula', () => {
  assert.equal(minMoves(1), 1);
  assert.equal(minMoves(2), 3);
  assert.equal(minMoves(3), 7);
  assert.equal(minMoves(4), 15);
  assert.equal(minMoves(5), 31);
  assert.equal(minMoves(6), 63);
  assert.equal(minMoves(7), 127);
  assert.equal(minMoves(8), 255);
  assert.equal(totalStates(3), 27);
  assert.equal(totalStates(4), 81);
});

test('validateMove enforces big-disc-cannot-sit-on-small rule', () => {
  const pegs = createInitialPegs(3); // [[3,2,1], [], []]
  assert.equal(validateMove(pegs, 0, 0).reason, 'same');
  assert.equal(validateMove(pegs, 1, 2).reason, 'empty');
  assert.equal(validateMove(pegs, 0, 2).ok, true);

  const after1 = applyMove(pegs, 0, 2); // [[3,2], [], [1]]
  assert.equal(validateMove(after1, 0, 2).ok, false);
  assert.equal(validateMove(after1, 0, 2).reason, 'larger');
  assert.equal(validateMove(after1, 0, 1).ok, true);
});

test('generateOptimalMoves produces legal, unique shortest solution for n=3..6', () => {
  for (let n = 3; n <= 6; n++) {
    const seq = generateOptimalMoves(n, 0, 2, 1);
    assert.equal(seq.length, minMoves(n));
    let pegs = createInitialPegs(n);
    for (let i = 0; i < seq.length; i++) {
      const m = seq[i];
      // Optimal rule F3: disc 1 moves on every odd move (0-based even index)
      if (i % 2 === 0) assert.equal(m.disc, 1);
      const next = applyMove(pegs, m.from, m.to);
      assert.ok(next, `move ${i} illegal for n=${n}`);
      pegs = next;
    }
    assert.equal(isSolved(pegs, n, 2), true);
  }
});

test('solveFromState and getNextHint recover optimal remaining path from arbitrary states', () => {
  let pegs = createInitialPegs(4);
  // Make a deliberate sub-optimal move: 1 -> 1 (B), then 2 -> 2 (C)
  pegs = applyMove(pegs, 0, 1);
  pegs = applyMove(pegs, 0, 2);
  const hint = getNextHint(pegs, 2);
  assert.ok(hint);
  const plan = solveFromState(pegs, 2);
  assert.equal(plan.length, hint.remaining);
  for (const step of plan) {
    const next = applyMove(pegs, step.from, step.to);
    assert.ok(next);
    pegs = next;
  }
  assert.equal(isSolved(pegs, 4, 2), true);
  assert.equal(getNextHint(pegs, 2), null);
});

test('recursion stages sum to 2^n - 1 and stageForMoveIndex partitions cleanly', () => {
  const stages = getRecursionStages(4);
  assert.equal(stages[0].moves, 7);
  assert.equal(stages[1].moves, 1);
  assert.equal(stages[2].moves, 7);
  assert.equal(stages.reduce((s, x) => s + x.moves, 0), 15);
  assert.equal(stageForMoveIndex(0, 4), 0);
  assert.equal(stageForMoveIndex(6, 4), 0);
  assert.equal(stageForMoveIndex(7, 4), 1);
  assert.equal(stageForMoveIndex(8, 4), 2);
  assert.equal(stageForMoveIndex(14, 4), 2);
});

test('evaluateRun and brahmaLegendStats produce accurate numbers', () => {
  assert.deepEqual(evaluateRun(7, 3), { optimal: 7, efficiency: 100, stars: 3, perfect: true });
  assert.equal(evaluateRun(9, 3).stars, 2);
  assert.equal(evaluateRun(15, 3).stars, 1);

  const legend = brahmaLegendStats();
  assert.equal(legend.movesText, '18446744073709551615');
  assert.ok(legend.yearsApproxBillion > 580 && legend.yearsApproxBillion < 590);
  assert.ok(legend.universeMultiple > 40);
});

test('discDimensions tapers strictly monotonically from smallest to largest', () => {
  for (let n = 3; n <= 8; n++) {
    let prev = 0;
    for (let d = 1; d <= n; d++) {
      const dim = discDimensions(d, n);
      assert.ok(dim.outerRadius > prev);
      assert.ok(dim.outerRadius > dim.innerRadius);
      assert.ok(dim.height > 0);
      prev = dim.outerRadius;
    }
  }
});
