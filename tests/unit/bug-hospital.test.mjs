import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CASES,
  WORKSHOP_PROGRAMS,
  createGame,
  activeCase,
  resetCase,
  setMode,
  setWorkshopProgram,
  injectBug,
  pickLine,
  startTrace,
  stepTrace,
  runToBug,
  applyPatch,
  nextCase,
  replay,
  toggleCompare,
  stepCompare,
  visualState,
  workshopCase,
  predictionCorrect,
} from '../../src/bug-hospital/model.mjs';

function playToBug(game, line) {
  game = pickLine(game, line);
  game = startTrace(game);
  return runToBug(game);
}

test('original three cases keep their bug lines, patches and traces', () => {
  assert.equal(CASES.length, 3);
  assert.deepEqual(CASES.map((c) => c.bugLine), [3, 2, 3]);
  assert.deepEqual(CASES.map((c) => c.correctPatch), [0, 1, 2]);
  assert.equal(CASES[0].trace.at(-1).output, 5);
  assert.equal(CASES[1].trace.at(-1).vars.position, -3);
  assert.equal(CASES[2].trace.at(-1).output, 'loop');
  assert.equal(CASES[2].patchedTrace.at(-1).vars.steps, 4);
  for (const c of CASES) {
    assert.equal(c.trace.filter((e) => e.bug).length, 1);
    assert.equal(c.trace.at(-1).bug, true);
    assert.equal(c.code.zh.length, 4);
    assert.equal(c.code.en.length, 4);
    assert.equal(c.patches.zh.length, 3);
  }
});

test('prediction is required before tracing and records hits per case', () => {
  let g = createGame(0);
  assert.equal(g.phase, 'predict');
  assert.equal(startTrace(g), g);
  g = pickLine(g, 9);
  assert.equal(g.prediction, null);
  g = pickLine(g, 3);
  assert.equal(predictionCorrect(g), true);
  g = startTrace(g);
  assert.equal(g.phase, 'trace');
  assert.equal(g.traceIndex, -1);
  assert.deepEqual(g.predictionHits, [0]);
  g = startTrace(g);
  assert.deepEqual(g.predictionHits, [0]);
});

test('case 1: stepping reveals the extra-pill bug, wrong patch keeps operating, correct patch heals', () => {
  let g = playToBug(createGame(0), 1);
  assert.equal(g.phase, 'operate');
  assert.equal(g.traceIndex, CASES[0].trace.length - 1);
  assert.deepEqual(g.predictionHits, []);
  assert.equal(visualState(g).alarm, true);
  assert.equal(visualState(g).value, 4);
  g = applyPatch(g, 1);
  assert.equal(g.phase, 'operate');
  assert.equal(g.wrongPatch, 1);
  g = applyPatch(g, 0);
  assert.equal(g.phase, 'healthy');
  assert.deepEqual(g.solved, [0]);
  const vs = visualState(g);
  assert.equal(vs.healthy, true);
  assert.equal(vs.output, 4);
  const n = nextCase(g);
  assert.equal(n.caseIndex, 1);
  assert.equal(n.phase, 'predict');
});

test('case 2 robot moves to -3 while sick and +3 when healed', () => {
  let g = playToBug(createGame(1), 2);
  assert.equal(g.phase, 'operate');
  assert.equal(visualState(g).value, -3);
  g = applyPatch(g, 1);
  assert.equal(visualState(g).value, 3);
  assert.equal(visualState(g).output, 3);
});

test('case 3 cart loops forever until the loop variable is incremented', () => {
  let g = playToBug(createGame(2), 3);
  assert.equal(g.phase, 'operate');
  assert.equal(CASES[2].trace[g.traceIndex].vars.steps, 0);
  g = applyPatch(g, 0);
  assert.equal(g.phase, 'operate');
  g = applyPatch(g, 2);
  assert.equal(g.phase, 'healthy');
  assert.equal(visualState(g).value, 4);
  assert.equal(nextCase(g), 'done');
  const r = replay(g);
  assert.equal(r.caseIndex, 0);
  assert.deepEqual(r.solved, []);
});

test('compare mode replays the patched program step by step', () => {
  let g = playToBug(createGame(0), 3);
  assert.equal(toggleCompare(g), g);
  g = applyPatch(g, 0);
  g = toggleCompare(g);
  assert.equal(g.compare, true);
  g = stepCompare(g);
  assert.equal(g.compareIndex, 0);
  while (g.compareIndex < CASES[0].patchedTrace.length - 1) g = stepCompare(g);
  assert.equal(CASES[0].patchedTrace[g.compareIndex].output, 4);
  g = stepCompare(g);
  assert.equal(g.compareIndex, -1);
  g = toggleCompare(g);
  assert.equal(g.compare, false);
  g = resetCase(g);
  assert.equal(g.phase, 'predict');
  assert.deepEqual(g.solved, [0]);
});

test('workshop injects one rewritten line and finds the bug by stepping', () => {
  assert.equal(WORKSHOP_PROGRAMS.length, 3);
  let g = setMode(createGame(0), 'workshop');
  assert.equal(g.mode, 'workshop');
  assert.equal(activeCase(g), null);
  assert.equal(pickLine(g, 0), g);
  g = injectBug(g, 0);
  const c = activeCase(g);
  assert.equal(c.workshop, true);
  assert.equal(c.bugLine, 0);
  assert.equal(c.code.zh[0], '药片 = 1');
  assert.equal(c.code.zh[3], '显示（药片）');
  g = playToBug(g, 2);
  assert.equal(g.phase, 'healthy');
  assert.deepEqual(g.workshopSolved, [c.id]);
  assert.equal(visualState(g).alarm, true);
  g = setWorkshopProgram(g, 2);
  assert.equal(g.workshop.bug, null);
  g = injectBug(g, 2);
  const limit = activeCase(g);
  assert.equal(limit.bugLine, 1);
  assert.equal(limit.code.en[1], 'while steps < 6:');
  assert.equal(limit.patchedTrace.at(-1).output, 4);
});

test('every workshop bug rewrites exactly one line and ends on its bug entry', () => {
  WORKSHOP_PROGRAMS.forEach((p, pi) => {
    p.bugs.forEach((b, bi) => {
      const c = workshopCase(pi, bi);
      const diffs = ['zh', 'en'].map((l) => c.code[l].filter((line, i) => line !== p.healthy[l][i]).length);
      assert.deepEqual(diffs, [1, 1], c.id);
      assert.notEqual(c.code.zh[c.bugLine], p.healthy.zh[c.bugLine]);
      assert.equal(c.trace.filter((e) => e.bug).length, 1);
      assert.equal(c.trace.find((e) => e.bug).line, c.bugLine);
      assert.equal(c.patchedTrace.some((e) => e.bug), false);
    });
  });
});
