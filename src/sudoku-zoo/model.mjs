// Pure logic engine for Sudoku Zoo 3D (数独动物园)
// Supports 4x4, 6x6, 9x9 grids, unique-solution generation, conflict detection,
// candidate calculation, naked/hidden single deduction hints, notes, and undo.

export const ANIMALS = [
  { id: 1, key: 'panda', emoji: '🐼', color: '#2b303a', accent: '#6ee7b7', name: { zh: '大熊猫', en: 'Panda' } },
  { id: 2, key: 'fox', emoji: '🦊', color: '#f97316', accent: '#fed7aa', name: { zh: '小狐狸', en: 'Fox' } },
  { id: 3, key: 'penguin', emoji: '🐧', color: '#1d4ed8', accent: '#bae6fd', name: { zh: '企鹅', en: 'Penguin' } },
  { id: 4, key: 'elephant', emoji: '🐘', color: '#64748b', accent: '#cbd5e1', name: { zh: '小象', en: 'Elephant' } },
  { id: 5, key: 'giraffe', emoji: '🦒', color: '#eab308', accent: '#fef08a', name: { zh: '长颈鹿', en: 'Giraffe' } },
  { id: 6, key: 'lion', emoji: '🦁', color: '#d97706', accent: '#fde68a', name: { zh: '小狮子', en: 'Lion' } },
  { id: 7, key: 'bunny', emoji: '🐰', color: '#ec4899', accent: '#fbcfe8', name: { zh: '小兔子', en: 'Bunny' } },
  { id: 8, key: 'frog', emoji: '🐸', color: '#16a34a', accent: '#bbf7d0', name: { zh: '小青蛙', en: 'Frog' } },
  { id: 9, key: 'owl', emoji: '🦉', color: '#7c3aed', accent: '#ddd6fe', name: { zh: '猫头鹰', en: 'Owl' } },
];

export const LEVELS = [
  {
    id: 'l1',
    size: 4,
    holes: 7,
    defaultSeed: 4041,
    icon: '🏡',
    color: '#10b981',
    name: { zh: '宠物新手村', en: 'Pet Village' },
    sub: { zh: '4×4 · 2×2 园区', en: '4×4 · 2×2 Pens' },
  },
  {
    id: 'l2',
    size: 6,
    holes: 16,
    defaultSeed: 6061,
    icon: '🚜',
    color: '#f59e0b',
    name: { zh: '快乐农场', en: 'Happy Farm' },
    sub: { zh: '6×6 · 2×3 园区', en: '6×6 · 2×3 Pens' },
  },
  {
    id: 'l3',
    size: 6,
    holes: 21,
    defaultSeed: 6069,
    icon: '🌴',
    color: '#14b8a6',
    name: { zh: '奇妙丛林', en: 'Wild Jungle' },
    sub: { zh: '6×6 · 进阶推理', en: '6×6 · Tricky' },
  },
  {
    id: 'l4',
    size: 9,
    holes: 38,
    defaultSeed: 9091,
    icon: '🦁',
    color: '#f97316',
    name: { zh: '草原大冒险', en: 'Savanna Trek' },
    sub: { zh: '9×9 · 3×3 园区', en: '9×9 · 3×3 Pens' },
  },
  {
    id: 'l5',
    size: 9,
    holes: 48,
    defaultSeed: 9099,
    icon: '🏔️',
    color: '#6366f1',
    name: { zh: '传奇冰雪峰', en: 'Legendary Peak' },
    sub: { zh: '9×9 · 传奇挑战', en: '9×9 · Legend' },
  },
];

export function getLevelById(levelId) {
  return LEVELS.find((lv) => lv.id === levelId) || LEVELS[0];
}

export function getAnimal(value) {
  return ANIMALS[value - 1] || null;
}

/**
 * Returns [boxRows, boxCols] for supported board sizes 4, 6, 9.
 */
export function boxDims(n) {
  if (n === 4) return [2, 2];
  if (n === 6) return [2, 3];
  if (n === 9) return [3, 3];
  throw new Error(`Unsupported sudoku size: ${n}`);
}

/**
 * Deterministic Mulberry32 PRNG.
 */
export function createRng(seed = 123456) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleInPlace(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function cellCoords(index, n) {
  const row = Math.floor(index / n);
  const col = index % n;
  const [br, bc] = boxDims(n);
  const boxRow = Math.floor(row / br);
  const boxCol = Math.floor(col / bc);
  const boxesPerRow = n / bc;
  const box = boxRow * boxesPerRow + boxCol;
  return { row, col, box, boxRow, boxCol };
}

/**
 * Returns peer indices in the same row, column, and box (excluding self in `all`).
 */
export function getPeers(index, n) {
  const { row, col, boxRow, boxCol } = cellCoords(index, n);
  const [br, bc] = boxDims(n);
  const rowIndices = [];
  const colIndices = [];
  const boxIndices = [];
  for (let c = 0; c < n; c++) rowIndices.push(row * n + c);
  for (let r = 0; r < n; r++) colIndices.push(r * n + col);
  const r0 = boxRow * br;
  const c0 = boxCol * bc;
  for (let dr = 0; dr < br; dr++) {
    for (let dc = 0; dc < bc; dc++) {
      boxIndices.push((r0 + dr) * n + (c0 + dc));
    }
  }
  const all = new Set([...rowIndices, ...colIndices, ...boxIndices]);
  all.delete(index);
  return { row: rowIndices, col: colIndices, box: boxIndices, all };
}

/**
 * Returns all units (rows, columns, boxes) of a board of size n.
 */
export function getAllUnits(n) {
  const [br, bc] = boxDims(n);
  const units = [];
  for (let r = 0; r < n; r++) {
    const indices = [];
    for (let c = 0; c < n; c++) indices.push(r * n + c);
    units.push({ type: 'row', id: r, indices });
  }
  for (let c = 0; c < n; c++) {
    const indices = [];
    for (let r = 0; r < n; r++) indices.push(r * n + c);
    units.push({ type: 'col', id: c, indices });
  }
  let boxId = 0;
  for (let r0 = 0; r0 < n; r0 += br) {
    for (let c0 = 0; c0 < n; c0 += bc) {
      const indices = [];
      for (let dr = 0; dr < br; dr++) {
        for (let dc = 0; dc < bc; dc++) {
          indices.push((r0 + dr) * n + (c0 + dc));
        }
      }
      units.push({ type: 'box', id: boxId++, indices });
    }
  }
  return units;
}

/**
 * Fast bitmask MRV solution counter (stops once `limit` solutions are found).
 */
export function countSolutions(grid, n, limit = 2) {
  const [br, bc] = boxDims(n);
  const boxesPerRow = n / bc;
  const fullMask = ((1 << n) - 1) << 1;
  const rowMask = new Int32Array(n);
  const colMask = new Int32Array(n);
  const boxMask = new Int32Array(n);
  const work = grid.slice();

  for (let i = 0; i < n * n; i++) {
    const v = work[i];
    if (!v) continue;
    const bit = 1 << v;
    const r = Math.floor(i / n);
    const c = i % n;
    const b = Math.floor(r / br) * boxesPerRow + Math.floor(c / bc);
    if ((rowMask[r] & bit) || (colMask[c] & bit) || (boxMask[b] & bit)) {
      return 0;
    }
    rowMask[r] |= bit;
    colMask[c] |= bit;
    boxMask[b] |= bit;
  }

  let solutions = 0;

  function popcount(x) {
    let cnt = 0;
    let m = x;
    while (m) {
      m &= m - 1;
      cnt++;
    }
    return cnt;
  }

  function backtrack() {
    if (solutions >= limit) return;
    let bestIdx = -1;
    let bestMask = 0;
    let bestCount = n + 1;

    for (let i = 0; i < n * n; i++) {
      if (work[i] !== 0) continue;
      const r = Math.floor(i / n);
      const c = i % n;
      const b = Math.floor(r / br) * boxesPerRow + Math.floor(c / bc);
      const avail = fullMask & ~(rowMask[r] | colMask[c] | boxMask[b]);
      if (avail === 0) return;
      const cnt = popcount(avail);
      if (cnt < bestCount) {
        bestCount = cnt;
        bestIdx = i;
        bestMask = avail;
        if (cnt === 1) break;
      }
    }

    if (bestIdx === -1) {
      solutions++;
      return;
    }

    const r = Math.floor(bestIdx / n);
    const c = bestIdx % n;
    const b = Math.floor(r / br) * boxesPerRow + Math.floor(c / bc);

    for (let v = 1; v <= n; v++) {
      const bit = 1 << v;
      if (!(bestMask & bit)) continue;
      work[bestIdx] = v;
      rowMask[r] |= bit;
      colMask[c] |= bit;
      boxMask[b] |= bit;
      backtrack();
      work[bestIdx] = 0;
      rowMask[r] &= ~bit;
      colMask[c] &= ~bit;
      boxMask[b] &= ~bit;
      if (solutions >= limit) return;
    }
  }

  backtrack();
  return solutions;
}

/**
 * Generates a valid full solved Sudoku grid of size n using seeded RNG.
 */
export function generateSolvedGrid(n, rng = Math.random) {
  const [br, bc] = boxDims(n);
  const boxesPerRow = n / bc;
  const grid = new Array(n * n).fill(0);
  const rowMask = new Int32Array(n);
  const colMask = new Int32Array(n);
  const boxMask = new Int32Array(n);
  const vals = Array.from({ length: n }, (_, idx) => idx + 1);

  function fill(idx) {
    if (idx === n * n) return true;
    const r = Math.floor(idx / n);
    const c = idx % n;
    const b = Math.floor(r / br) * boxesPerRow + Math.floor(c / bc);
    const used = rowMask[r] | colMask[c] | boxMask[b];
    const order = shuffleInPlace(vals.slice(), rng);
    for (let k = 0; k < n; k++) {
      const v = order[k];
      const bit = 1 << v;
      if (used & bit) continue;
      grid[idx] = v;
      rowMask[r] |= bit;
      colMask[c] |= bit;
      boxMask[b] |= bit;
      if (fill(idx + 1)) return true;
      grid[idx] = 0;
      rowMask[r] &= ~bit;
      colMask[c] &= ~bit;
      boxMask[b] &= ~bit;
    }
    return false;
  }

  fill(0);
  return grid;
}

/**
 * Generates a puzzle with a guaranteed unique solution.
 */
export function makePuzzle(n, holes, seed = Date.now()) {
  const rng = createRng(seed);
  const solution = generateSolvedGrid(n, rng);
  const puzzle = solution.slice();
  const order = shuffleInPlace(Array.from({ length: n * n }, (_, i) => i), rng);

  let removed = 0;
  for (let k = 0; k < order.length && removed < holes; k++) {
    const idx = order[k];
    const backup = puzzle[idx];
    puzzle[idx] = 0;
    if (countSolutions(puzzle, n, 2) === 1) {
      removed++;
    } else {
      puzzle[idx] = backup;
    }
  }

  return { puzzle, solution, holes: removed, seed };
}

/**
 * Detects duplicate animal conflicts across all rows, columns, and boxes.
 */
export function findConflicts(grid, n) {
  const units = getAllUnits(n);
  const pairSet = new Set();
  const pairs = [];
  const conflictCells = new Set();

  for (const unit of units) {
    const seen = new Map();
    for (const idx of unit.indices) {
      const v = grid[idx];
      if (!v) continue;
      if (!seen.has(v)) {
        seen.set(v, [idx]);
      } else {
        const list = seen.get(v);
        for (const prev of list) {
          const a = Math.min(prev, idx);
          const b = Math.max(prev, idx);
          const key = `${a}-${b}`;
          if (!pairSet.has(key)) {
            pairSet.add(key);
            pairs.push([a, b]);
          }
          conflictCells.add(a);
          conflictCells.add(b);
        }
        list.push(idx);
      }
    }
  }

  return { pairs, conflictCells };
}

/**
 * Returns valid candidate animal IDs (1..n) for an empty cell.
 */
export function getCandidates(grid, n, index) {
  if (grid[index] !== 0) return [];
  const peers = getPeers(index, n);
  const used = new Set();
  for (const p of peers.all) {
    if (grid[p] !== 0) used.add(grid[p]);
  }
  const cands = [];
  for (let v = 1; v <= n; v++) {
    if (!used.has(v)) cands.push(v);
  }
  return cands;
}

/**
 * Collects peer cells that block non-candidate values for a target empty cell.
 */
function collectBlockersForCell(grid, n, index, targetValue) {
  const peers = getPeers(index, n);
  const byValue = new Map();
  // Prefer row/col/box peers in a consistent order, one representative per eliminated value
  for (const p of peers.all) {
    const v = grid[p];
    if (v && v !== targetValue && !byValue.has(v)) {
      byValue.set(v, p);
    }
  }
  return Array.from(byValue.values());
}

/**
 * Finds the best logical next deduction step (Naked Single -> Hidden Single -> MRV).
 */
export function findDeductionHint(grid, n) {
  // 1. Naked Single: empty cell with exactly 1 candidate
  let bestMrv = null;
  for (let i = 0; i < n * n; i++) {
    if (grid[i] !== 0) continue;
    const cands = getCandidates(grid, n, i);
    if (cands.length === 1) {
      const value = cands[0];
      return {
        type: 'naked-single',
        index: i,
        value,
        candidates: cands,
        blockers: collectBlockersForCell(grid, n, i, value),
      };
    }
    if (cands.length > 0 && (!bestMrv || cands.length < bestMrv.candidates.length)) {
      bestMrv = { index: i, candidates: cands };
    }
  }

  // 2. Hidden Single: value that can only appear in one cell of a row/col/box
  const units = getAllUnits(n);
  for (const unit of units) {
    for (let v = 1; v <= n; v++) {
      let alreadyPresent = false;
      const spots = [];
      for (const idx of unit.indices) {
        if (grid[idx] === v) {
          alreadyPresent = true;
          break;
        }
        if (grid[idx] === 0 && getCandidates(grid, n, idx).includes(v)) {
          spots.push(idx);
        }
      }
      if (!alreadyPresent && spots.length === 1) {
        const targetIdx = spots[0];
        // Blockers: peers holding `v` that rule out the other empty cells in this unit
        const blockerSet = new Set();
        for (const idx of unit.indices) {
          if (idx === targetIdx || grid[idx] !== 0) continue;
          const peers = getPeers(idx, n);
          for (const p of peers.all) {
            if (grid[p] === v) blockerSet.add(p);
          }
        }
        return {
          type: 'hidden-single',
          index: targetIdx,
          value: v,
          candidates: getCandidates(grid, n, targetIdx),
          unitType: unit.type,
          unitIndices: unit.indices,
          blockers: Array.from(blockerSet),
        };
      }
    }
  }

  // 3. Fallback: MRV cell
  if (bestMrv) {
    return {
      type: 'mrv',
      index: bestMrv.index,
      value: bestMrv.candidates[0],
      candidates: bestMrv.candidates,
      blockers: collectBlockersForCell(grid, n, bestMrv.index, bestMrv.candidates[0]),
    };
  }

  return null;
}

export function isSolved(grid, n) {
  if (grid.length !== n * n) return false;
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] < 1 || grid[i] > n) return false;
  }
  return findConflicts(grid, n).pairs.length === 0;
}

export function computeProgress(grid, given, n) {
  let totalEditable = 0;
  let filledEditable = 0;
  const remaining = new Array(n + 1).fill(n);

  for (let i = 0; i < n * n; i++) {
    if (!given[i]) {
      totalEditable++;
      if (grid[i] !== 0) filledEditable++;
    }
    if (grid[i] >= 1 && grid[i] <= n) {
      remaining[grid[i]] = Math.max(0, remaining[grid[i]] - 1);
    }
  }

  const units = getAllUnits(n);
  const completedUnits = [];
  for (const unit of units) {
    const vals = new Set();
    let ok = true;
    for (const idx of unit.indices) {
      const v = grid[idx];
      if (!v || vals.has(v)) {
        ok = false;
        break;
      }
      vals.add(v);
    }
    if (ok && vals.size === n) completedUnits.push(unit);
  }

  return {
    totalEditable,
    filledEditable,
    remaining,
    completedUnits,
  };
}

/**
 * Creates a fresh immutable-style game state for a level.
 */
export function createGameState(levelId = 'l1', seed) {
  const level = getLevelById(levelId);
  const useSeed = typeof seed === 'number' ? seed : level.defaultSeed;
  const { puzzle, solution, holes } = makePuzzle(level.size, level.holes, useSeed);
  const n = level.size;
  return {
    levelId: level.id,
    n,
    seed: useSeed,
    holes,
    puzzle: puzzle.slice(),
    solution: solution.slice(),
    grid: puzzle.slice(),
    given: puzzle.map((v) => v !== 0),
    notes: Array.from({ length: n * n }, () => []),
    undoStack: [],
    selected: -1,
    brush: 0,
    noteMode: false,
    numberMode: false,
    hintsUsed: 0,
    mistakes: 0,
    activeHint: null,
    solved: false,
  };
}

function cloneNotes(notes) {
  return notes.map((arr) => arr.slice());
}

/**
 * Places an animal value into cell `index`. Returns { state, event }.
 */
export function placeValue(state, index, value) {
  if (index < 0 || index >= state.n * state.n) return { state, event: 'invalid' };
  if (state.given[index]) return { state, event: 'locked' };
  if (value < 1 || value > state.n) return { state, event: 'invalid' };

  const prevVal = state.grid[index];
  if (prevVal === value) return { state, event: 'noop' };

  const prevSnapshot = {
    grid: state.grid.slice(),
    notes: cloneNotes(state.notes),
  };

  const nextGrid = state.grid.slice();
  const nextNotes = cloneNotes(state.notes);
  nextGrid[index] = value;
  nextNotes[index] = [];

  const conflicts = findConflicts(nextGrid, state.n);
  const hasCellConflict = conflicts.conflictCells.has(index);

  // Auto-prune pencil notes of this value in peer cells if placement has no conflict
  if (!hasCellConflict) {
    const peers = getPeers(index, state.n);
    for (const p of peers.all) {
      if (nextNotes[p].length > 0) {
        nextNotes[p] = nextNotes[p].filter((v) => v !== value);
      }
    }
  }

  const solved = isSolved(nextGrid, state.n);
  const nextState = {
    ...state,
    grid: nextGrid,
    notes: nextNotes,
    undoStack: [...state.undoStack.slice(-49), prevSnapshot],
    selected: index,
    mistakes: state.mistakes + (hasCellConflict ? 1 : 0),
    activeHint: null,
    solved,
  };

  return {
    state: nextState,
    event: solved ? 'solved' : hasCellConflict ? 'conflict' : 'placed',
    conflicts,
  };
}

/**
 * Toggles a pencil candidate mark in an empty editable cell.
 */
export function toggleNote(state, index, value) {
  if (index < 0 || index >= state.n * state.n) return { state, event: 'invalid' };
  if (state.given[index] || state.grid[index] !== 0) return { state, event: 'locked' };
  if (value < 1 || value > state.n) return { state, event: 'invalid' };

  const prevSnapshot = {
    grid: state.grid.slice(),
    notes: cloneNotes(state.notes),
  };
  const nextNotes = cloneNotes(state.notes);
  const cur = nextNotes[index];
  if (cur.includes(value)) {
    nextNotes[index] = cur.filter((v) => v !== value);
  } else {
    nextNotes[index] = [...cur, value].sort((a, b) => a - b);
  }

  return {
    state: {
      ...state,
      notes: nextNotes,
      undoStack: [...state.undoStack.slice(-49), prevSnapshot],
      selected: index,
    },
    event: 'note',
  };
}

/**
 * Erases a player-placed animal or clears notes in cell `index`.
 */
export function eraseCell(state, index) {
  if (index < 0 || index >= state.n * state.n) return { state, event: 'invalid' };
  if (state.given[index]) return { state, event: 'locked' };
  if (state.grid[index] === 0 && state.notes[index].length === 0) {
    return { state, event: 'noop' };
  }

  const prevSnapshot = {
    grid: state.grid.slice(),
    notes: cloneNotes(state.notes),
  };
  const nextGrid = state.grid.slice();
  const nextNotes = cloneNotes(state.notes);
  nextGrid[index] = 0;
  nextNotes[index] = [];

  return {
    state: {
      ...state,
      grid: nextGrid,
      notes: nextNotes,
      undoStack: [...state.undoStack.slice(-49), prevSnapshot],
      activeHint: null,
      solved: false,
    },
    event: 'erased',
  };
}

/**
 * Undoes the last move (place, erase, or note toggle).
 */
export function undoMove(state) {
  if (state.undoStack.length === 0) return { state, event: 'empty' };
  const last = state.undoStack[state.undoStack.length - 1];
  return {
    state: {
      ...state,
      grid: last.grid.slice(),
      notes: cloneNotes(last.notes),
      undoStack: state.undoStack.slice(0, -1),
      activeHint: null,
      solved: isSolved(last.grid, state.n),
    },
    event: 'undone',
  };
}

/**
 * Resets all player placements & notes back to the initial puzzle.
 */
export function resetBoard(state) {
  return {
    ...state,
    grid: state.puzzle.slice(),
    notes: Array.from({ length: state.n * state.n }, () => []),
    undoStack: [],
    selected: -1,
    activeHint: null,
    solved: false,
  };
}

/**
 * Computes stars (1..3) upon completion based on mistakes & hints used.
 */
export function computeStars(mistakes, hintsUsed) {
  if (mistakes === 0 && hintsUsed === 0) return 3;
  if (mistakes <= 2 && hintsUsed <= 1) return 2;
  return 1;
}
