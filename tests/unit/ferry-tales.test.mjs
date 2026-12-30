import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../../src/ferry-tales/model.mjs';

test('three original chapters are kept with their rules', () => {
  assert.equal(M.LEVELS.length, 3);
  assert.deepEqual(M.LEVELS[0].items, ['wolf', 'goat', 'cabbage']);
  assert.equal(M.LEVELS[0].guard, null);
  assert.equal(M.LEVELS[1].guard, 'dog');
  assert.equal(M.LEVELS[2].items.length, 4);
  assert.equal(M.levelAt(99).id, 'forest-festival');
  assert.equal(M.levelAt(-3).id, 'wolf-goat-cabbage');
});

test('classic wolf-goat-cabbage shortest solution is 7 trips and starts with the goat', () => {
  const path = M.solve(M.LEVELS[0]);
  assert.equal(path.length, 7);
  assert.equal(path[0], 'goat');
  assert.ok(path.includes(null), 'solution needs an empty return');
});

test('parrot chapter is solved in 5 trips and festival crew in 7', () => {
  assert.equal(M.solve(M.LEVELS[1]).length, 5);
  assert.equal(M.solve(M.LEVELS[2]).length, 7);
});

test('every solution path is legal step by step and ends at the goal', () => {
  M.LEVELS.forEach((lv) => {
    let s = M.initialState(lv);
    for (const p of M.solve(lv)) {
      const r = M.sail(lv, s, p);
      assert.equal(r.ok, true);
      s = r.state;
    }
    assert.equal(M.isGoal(lv, s), true);
  });
});

test('taking the wolf first leaves goat and cabbage alone and is unsafe', () => {
  const lv = M.LEVELS[0];
  const r = M.sail(lv, M.initialState(lv), 'wolf');
  assert.equal(r.ok, false);
  assert.deepEqual(r.violation.slice(0, 2), ['goat', 'cabbage']);
  assert.equal(r.reason, 'unsafe');
});

test('guard dog keeps quarreling parrots safe on the unattended bank', () => {
  const lv = M.LEVELS[1];
  // 红鹦鹉、蓝鹦鹉、大狗都在故事岸；船把……构造：两只鹦鹉和大狗在庆典岸，船回故事岸
  const s = { pos: [1, 1, 1], boat: 0 };
  assert.equal(M.findViolation(lv, s), null);
  const noDog = { pos: [1, 1, 0], boat: 0 };
  assert.deepEqual(M.findViolation(lv, noDog).slice(0, 2), ['redParrot', 'blueParrot']);
});

test('the watched bank is never checked; only the bank away from the boat', () => {
  const lv = M.LEVELS[0];
  // 狼和羊都在庆典岸，船也在庆典岸：安全
  assert.equal(M.findViolation(lv, { pos: [1, 1, 0], boat: 1 }), null);
  // 同样的两岸分布，船在故事岸：庆典岸无人照看，违规
  assert.deepEqual(M.findViolation(lv, { pos: [1, 1, 0], boat: 0 }).slice(0, 2), ['wolf', 'goat']);
});

test('illegal actions are rejected: unknown passenger, passenger on the other bank, broken state', () => {
  const lv = M.LEVELS[0];
  const s = M.initialState(lv);
  assert.equal(M.sail(lv, s, 'dragon').reason, 'unknown-passenger');
  const moved = M.sail(lv, s, 'goat').state; // 船和羊在庆典岸
  assert.equal(M.sail(lv, moved, 'wolf').reason, 'not-on-boat-side');
  assert.equal(M.sail(lv, { pos: [0, 2, 0], boat: 0 }, null).reason, 'invalid-state');
  assert.equal(M.canBoard(lv, s, 'goat'), true);
});

test('empty boat is allowed and moves only the boat', () => {
  const lv = M.LEVELS[0];
  const s = { pos: [0, 1, 0], boat: 1 };
  const r = M.sail(lv, s, null);
  assert.equal(r.ok, true);
  assert.deepEqual(r.state, { pos: [0, 1, 0], boat: 0 });
});

test('state graph only contains safe states and the solution states are connected', () => {
  M.LEVELS.forEach((lv) => {
    const g = M.stateGraph(lv);
    g.nodes.forEach((n) => assert.equal(M.isSafe(lv, n), true));
    const keys = new Set(g.nodes.map(M.stateKey));
    const sol = M.solutionStates(lv);
    assert.equal(sol.length, M.solve(lv).length + 1);
    sol.forEach((k) => assert.ok(keys.has(k)));
  });
  assert.equal(M.stateGraph(M.LEVELS[0]).nodes.length, 10);
});

test('hint points to a move on a shortest route, and is null at the goal or from unsafe states', () => {
  const lv = M.LEVELS[0];
  assert.equal(M.hint(lv, M.initialState(lv)).passenger, 'goat');
  assert.equal(M.hint(lv, M.goalState(lv)), null);
  assert.equal(M.solve(lv, { pos: [1, 0, 0], boat: 1 }), null);
});
