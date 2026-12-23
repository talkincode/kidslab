import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CIRCUIT_BRIDGES,
  CLASSIC_BRIDGES,
  DEFAULT_STATE,
  EIGHTH_BRIDGES,
  analyzeGraph,
  computeGameStatus,
  createSnapshot,
  crossBridge,
  findEulerianPath,
  normalizeState,
  resetRun,
  selectLevel,
  toggleEngineerBridge,
  undoMove,
} from '../../src/ice-bridges/model.mjs';

test('classic 1736 Konigsberg seven bridges has degrees 3,5,3,3 and 4 odd vertices -> unsolvable', () => {
  const a = analyzeGraph(CLASSIC_BRIDGES);
  assert.equal(a.bridgeCount, 7);
  assert.deepEqual(a.degrees, { N: 3, C: 5, S: 3, E: 3 });
  assert.equal(a.oddCount, 4);
  assert.equal(a.connected, true);
  assert.equal(a.solvability, 'unsolvable');
  const sol = findEulerianPath(CLASSIC_BRIDGES);
  assert.equal(sol.solvable, false);
});

test('adding 8th bridge (N-C) reduces odd vertices to 2 (S, E) -> Eulerian trail solvable', () => {
  const a = analyzeGraph(EIGHTH_BRIDGES);
  assert.equal(a.bridgeCount, 8);
  assert.deepEqual(a.degrees, { N: 4, C: 6, S: 3, E: 3 });
  assert.equal(a.oddCount, 2);
  assert.equal(a.solvability, 'trail');
  assert.deepEqual(a.validStarts.sort(), ['E', 'S']);

  const sol = findEulerianPath(EIGHTH_BRIDGES, 'S');
  assert.equal(sol.solvable, true);
  assert.equal(sol.startNode, 'S');
  assert.equal(sol.bridgeOrder.length, 8);
  assert.equal(new Set(sol.bridgeOrder).size, 8);

  // Execute every step through crossBridge to prove legality
  let st = selectLevel(normalizeState(DEFAULT_STATE), 'eighth-bridge');
  st = resetRun(st, sol.startNode);
  for (const bid of sol.bridgeOrder) {
    st = crossBridge(st, bid);
  }
  const gs = computeGameStatus(st);
  assert.equal(gs.phase, 'complete');
  assert.equal(gs.crossed, 8);
  assert.equal(st.currentNode, 'E');
});

test('perfect 8-bridge Euler circuit has 0 odd vertices and returns to any starting landmass', () => {
  const a = analyzeGraph(CIRCUIT_BRIDGES);
  assert.equal(a.bridgeCount, 8);
  assert.deepEqual(a.degrees, { N: 4, C: 4, S: 4, E: 4 });
  assert.equal(a.oddCount, 0);
  assert.equal(a.solvability, 'circuit');

  for (const start of ['N', 'C', 'S', 'E']) {
    const sol = findEulerianPath(CIRCUIT_BRIDGES, start);
    assert.equal(sol.solvable, true);
    assert.equal(sol.startNode, start);
    assert.equal(sol.bridgeOrder.length, 8);
    assert.equal(sol.nodeOrder[0], start);
    assert.equal(sol.nodeOrder[sol.nodeOrder.length - 1], start);
  }
});

test('crossing bridges, dead-end detection at 6/7, and undo work cleanly', () => {
  let st = normalizeState(DEFAULT_STATE);
  const deadEndPath = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6'];
  for (const bid of deadEndPath) st = crossBridge(st, bid);
  let gs = computeGameStatus(st);
  assert.equal(gs.crossed, 6);
  assert.equal(gs.remaining, 1);
  assert.equal(gs.phase, 'stuck');
  assert.equal(st.currentNode, 'N');

  // Re-crossing an already used bridge is ignored
  const same = crossBridge(st, 'b1');
  assert.equal(same, st);

  // Undo brings skater back to E with 5 bridges crossed
  st = undoMove(st);
  assert.equal(st.crossedBridges.length, 5);
  assert.equal(st.currentNode, 'E');
});

test('Bridge Engineer mode toggles bridges, detects disconnected graphs, and snapshots cleanly', () => {
  let st = selectLevel(normalizeState(DEFAULT_STATE), 'engineer');
  // Adding b8 turns classic 7 -> 2 odd vertices (trail)
  st = toggleEngineerBridge(st, 'b8');
  assert.equal(analyzeGraph(st.activeBridges).oddCount, 2);
  assert.equal(analyzeGraph(st.activeBridges).solvability, 'trail');

  // Adding b9 (S-E) turns all 4 vertices even (circuit!)
  st = toggleEngineerBridge(st, 'b9');
  assert.equal(analyzeGraph(st.activeBridges).oddCount, 0);
  assert.equal(analyzeGraph(st.activeBridges).solvability, 'circuit');

  // Disconnected graph: only b1 (N-C) and b7 (S-E)
  const disc = analyzeGraph(['b1', 'b7']);
  assert.equal(disc.connected, false);
  assert.equal(disc.solvability, 'disconnected');

  const snap = createSnapshot(st);
  assert.equal(snap.level, 'engineer');
  assert.equal(snap.oddCount, 0);
  assert.equal(snap.solvability, 'circuit');
});
