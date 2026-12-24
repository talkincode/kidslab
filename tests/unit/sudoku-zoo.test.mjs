import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ANIMALS,
  LEVELS,
  boxDims,
  cellCoords,
  getPeers,
  getAllUnits,
  generateSolvedGrid,
  countSolutions,
  makePuzzle,
  findConflicts,
  getCandidates,
  findDeductionHint,
  isSolved,
  computeProgress,
  createGameState,
  placeValue,
  toggleNote,
  eraseCell,
  undoMove,
  resetBoard,
  computeStars,
} from '../../src/sudoku-zoo/model.mjs';

test('LEVELS and ANIMALS cover 4x4, 6x6, and 9x9 tiers', () => {
  assert.equal(ANIMALS.length, 9);
  assert.equal(LEVELS.length, 5);
  assert.deepEqual(boxDims(4), [2, 2]);
  assert.deepEqual(boxDims(6), [2, 3]);
  assert.deepEqual(boxDims(9), [3, 3]);
  assert.throws(() => boxDims(5));
});

test('getPeers and getAllUnits compute exact row/col/box peer sets', () => {
  const peers4 = getPeers(0, 4);
  assert.equal(peers4.row.length, 4);
  assert.equal(peers4.col.length, 4);
  assert.equal(peers4.box.length, 4);
  // 4x4 cell (0,0): 3 in row + 3 in col + 1 extra in box = 7 distinct peers
  assert.equal(peers4.all.size, 7);
  assert.equal(peers4.all.has(0), false);

  const peers6 = getPeers(7, 6); // r=1, c=1 in 2x3 box
  assert.equal(cellCoords(7, 6).box, 0);
  // 5 row + 5 col + 2 extra box = 12 peers
  assert.equal(peers6.all.size, 12);

  assert.equal(getAllUnits(4).length, 12);
  assert.equal(getAllUnits(6).length, 18);
  assert.equal(getAllUnits(9).length, 27);
});

test('makePuzzle generates guaranteed unique-solution puzzles for 4x4, 6x6, and 9x9', () => {
  for (const lv of LEVELS) {
    const { puzzle, solution, holes } = makePuzzle(lv.size, lv.holes, lv.defaultSeed);
    assert.equal(puzzle.length, lv.size * lv.size);
    assert.equal(solution.length, lv.size * lv.size);
    assert.equal(isSolved(solution, lv.size), true, `solution for ${lv.id} must be valid`);
    assert.equal(countSolutions(puzzle, lv.size, 2), 1, `puzzle for ${lv.id} must have unique solution`);
    const zeros = puzzle.filter((v) => v === 0).length;
    assert.equal(zeros, holes);
    assert.ok(holes >= Math.floor(lv.holes * 0.7), `${lv.id} should dig substantial holes`);
  }
});

test('findConflicts detects row, col, and box duplicates with exact pairs', () => {
  const grid = [
    1, 2, 3, 4,
    3, 4, 1, 2,
    2, 1, 4, 3,
    4, 3, 2, 1,
  ];
  assert.equal(findConflicts(grid, 4).pairs.length, 0);

  // Introduce conflict: set index 1 (row 0, col 1, box 0) to 1 -> conflicts with index 0 (row & box) and index 9 (col)
  grid[1] = 1;
  const res = findConflicts(grid, 4);
  assert.ok(res.conflictCells.has(0));
  assert.ok(res.conflictCells.has(1));
  assert.ok(res.conflictCells.has(9));
  assert.ok(res.pairs.some(([a, b]) => a === 0 && b === 1));
  assert.ok(res.pairs.some(([a, b]) => a === 1 && b === 9));
});

test('getCandidates and findDeductionHint identify naked single and blockers', () => {
  // 4x4 grid with one empty cell at index 0 -> must be 1 (blocked by 2, 3, 4)
  const grid = [
    0, 2, 3, 4,
    3, 4, 1, 2,
    2, 1, 4, 3,
    4, 3, 2, 1,
  ];
  assert.deepEqual(getCandidates(grid, 4, 0), [1]);
  const hint = findDeductionHint(grid, 4);
  assert.ok(hint);
  assert.equal(hint.type, 'naked-single');
  assert.equal(hint.index, 0);
  assert.equal(hint.value, 1);
  assert.equal(hint.blockers.length, 3);
});

test('placeValue, toggleNote, auto-prune notes, eraseCell, undoMove, and resetBoard work cleanly', () => {
  let state = createGameState('l1', 4041);
  const emptyIdx = state.grid.findIndex((v) => v === 0);
  const givenIdx = state.grid.findIndex((v) => v !== 0);
  assert.ok(emptyIdx >= 0 && givenIdx >= 0);

  // Locked given cell cannot be overwritten or erased
  assert.equal(placeValue(state, givenIdx, 1).event, 'locked');
  assert.equal(eraseCell(state, givenIdx).event, 'locked');

  // Toggle notes on empty cell
  let r = toggleNote(state, emptyIdx, 2);
  assert.equal(r.event, 'note');
  state = r.state;
  assert.deepEqual(state.notes[emptyIdx], [2]);

  r = toggleNote(state, emptyIdx, 4);
  state = r.state;
  assert.deepEqual(state.notes[emptyIdx], [2, 4]);

  // Place correct solution value -> clears notes in that cell
  const correctVal = state.solution[emptyIdx];
  r = placeValue(state, emptyIdx, correctVal);
  assert.equal(r.event, 'placed');
  state = r.state;
  assert.equal(state.grid[emptyIdx], correctVal);
  assert.deepEqual(state.notes[emptyIdx], []);

  // Undo restores previous grid & notes
  r = undoMove(state);
  assert.equal(r.event, 'undone');
  state = r.state;
  assert.equal(state.grid[emptyIdx], 0);
  assert.deepEqual(state.notes[emptyIdx], [2, 4]);

  // Reset restores initial puzzle cleanly
  state = resetBoard(state);
  assert.deepEqual(state.grid, state.puzzle);
  assert.equal(state.undoStack.length, 0);
});

test('completing a puzzle triggers solved event and computeStars', () => {
  let state = createGameState('l1', 4041);
  const empties = [];
  for (let i = 0; i < state.grid.length; i++) {
    if (state.grid[i] === 0) empties.push(i);
  }
  let lastEvent = '';
  for (const idx of empties) {
    const res = placeValue(state, idx, state.solution[idx]);
    state = res.state;
    lastEvent = res.event;
  }
  assert.equal(lastEvent, 'solved');
  assert.equal(state.solved, true);
  assert.equal(isSolved(state.grid, state.n), true);

  const prog = computeProgress(state.grid, state.given, state.n);
  assert.equal(prog.filledEditable, prog.totalEditable);
  assert.equal(prog.completedUnits.length, 12);

  assert.equal(computeStars(0, 0), 3);
  assert.equal(computeStars(1, 1), 2);
  assert.equal(computeStars(4, 2), 1);
});
