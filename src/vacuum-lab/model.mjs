// Pure deterministic simulation model for 3D Robo-Vacuum Lab (zero DOM dependencies)

export const GRID_COLS = 13;
export const GRID_ROWS = 10;
export const MAX_STEPS = 320;
export const DEFAULT_SEED = 20261224;

export const DIRS = [
  { dx: 1, dy: 0, name: 'E', angle: 0 },
  { dx: 0, dy: 1, name: 'S', angle: Math.PI / 2 },
  { dx: -1, dy: 0, name: 'W', angle: Math.PI },
  { dx: 0, dy: -1, name: 'N', angle: -Math.PI / 2 },
];

export const ALGORITHMS = [
  { id: 'random', icon: '🎲' },
  { id: 'wall', icon: '🧱' },
  { id: 'zigzag', icon: '〰️' },
  { id: 'smart', icon: '🧠' },
];

export const ROOM_PRESETS = {
  living: {
    id: 'living',
    icon: '🛋️',
    cols: GRID_COLS,
    rows: GRID_ROWS,
    dock: { x: 0, y: 0 },
    rug: { cx: 5.5, cy: 4.5, radius: 2.3 },
    furniture: [
      { id: 'sofa-1', kind: 'sofa', x: 4, y: 0, w: 4, h: 2, facing: 'S' },
      { id: 'table-1', kind: 'table', x: 4, y: 5, w: 3, h: 2 },
      { id: 'shelf-1', kind: 'bookshelf', x: 11, y: 4, w: 2, h: 3 },
      { id: 'plant-1', kind: 'plant', x: 11, y: 1, w: 1, h: 1 },
      { id: 'plant-2', kind: 'plant', x: 1, y: 8, w: 1, h: 1 },
    ],
  },
  dining: {
    id: 'dining',
    icon: '🪑',
    cols: GRID_COLS,
    rows: GRID_ROWS,
    dock: { x: 0, y: 0 },
    rug: { cx: 8, cy: 4, radius: 2.4 },
    furniture: [
      { id: 'island-1', kind: 'island', x: 2, y: 2, w: 2, h: 3 },
      { id: 'dtable-1', kind: 'table', x: 7, y: 3, w: 3, h: 3 },
      { id: 'chair-1', kind: 'chair', x: 6, y: 3, w: 1, h: 1 },
      { id: 'chair-2', kind: 'chair', x: 6, y: 5, w: 1, h: 1 },
      { id: 'chair-3', kind: 'chair', x: 10, y: 3, w: 1, h: 1 },
      { id: 'chair-4', kind: 'chair', x: 10, y: 5, w: 1, h: 1 },
      { id: 'chair-5', kind: 'chair', x: 8, y: 2, w: 1, h: 1 },
      { id: 'chair-6', kind: 'chair', x: 8, y: 6, w: 1, h: 1 },
      { id: 'shelf-2', kind: 'bookshelf', x: 2, y: 8, w: 3, h: 1 },
      { id: 'plant-3', kind: 'plant', x: 11, y: 1, w: 1, h: 1 },
      { id: 'plant-4', kind: 'plant', x: 11, y: 8, w: 1, h: 1 },
    ],
  },
  duplex: {
    id: 'duplex',
    icon: '🏠',
    cols: GRID_COLS,
    rows: GRID_ROWS,
    dock: { x: 0, y: 0 },
    rug: { cx: 2.5, cy: 5.5, radius: 1.7 },
    doorway: { x: 6, y: 5 },
    furniture: [
      { id: 'wall-top', kind: 'partition', x: 6, y: 0, w: 1, h: 5 },
      { id: 'wall-bot', kind: 'partition', x: 6, y: 6, w: 1, h: 4 },
      { id: 'sofa-2', kind: 'sofa', x: 1, y: 2, w: 3, h: 2, facing: 'S' },
      { id: 'table-2', kind: 'table', x: 2, y: 6, w: 2, h: 1 },
      { id: 'plant-5', kind: 'plant', x: 0, y: 8, w: 1, h: 1 },
      { id: 'desk-1', kind: 'island', x: 9, y: 1, w: 3, h: 2 },
      { id: 'chair-7', kind: 'chair', x: 10, y: 3, w: 1, h: 1 },
      { id: 'bed-1', kind: 'sofa', x: 9, y: 6, w: 3, h: 3, facing: 'W' },
      { id: 'plant-6', kind: 'plant', x: 7, y: 1, w: 1, h: 1 },
    ],
  },
};

export function createRng(seed = DEFAULT_SEED) {
  let s = (Number(seed) >>> 0) || DEFAULT_SEED;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildRoomGrid(roomId = 'living') {
  const preset = ROOM_PRESETS[roomId] || ROOM_PRESETS.living;
  const { cols, rows, furniture, dock } = preset;
  const cells = new Uint8Array(cols * rows); // 0 = free, 1 = obstacle
  const kindMap = new Array(cols * rows).fill('floor');

  for (const item of furniture) {
    for (let dy = 0; dy < item.h; dy++) {
      for (let dx = 0; dx < item.w; dx++) {
        const cx = item.x + dx;
        const cy = item.y + dy;
        if (cx >= 0 && cx < cols && cy >= 0 && cy < rows) {
          const idx = cy * cols + cx;
          cells[idx] = 1;
          kindMap[idx] = item.kind;
        }
      }
    }
  }

  // Ensure dock is always free
  const dockIdx = dock.y * cols + dock.x;
  cells[dockIdx] = 0;
  kindMap[dockIdx] = 'dock';

  let totalFreeCells = 0;
  for (let i = 0; i < cells.length; i++) {
    if (cells[i] === 0) totalFreeCells++;
  }

  return {
    id: preset.id,
    cols,
    rows,
    dock: { ...dock },
    rug: preset.rug ? { ...preset.rug } : null,
    doorway: preset.doorway ? { ...preset.doorway } : null,
    furniture: furniture.map((f) => ({ ...f })),
    cells,
    kindMap,
    totalFreeCells,
  };
}

export function cellIndex(room, x, y) {
  return y * room.cols + x;
}

export function isPassable(room, x, y) {
  if (x < 0 || y < 0 || x >= room.cols || y >= room.rows) return false;
  return room.cells[y * room.cols + x] === 0;
}

/**
 * Cast 360-degree LIDAR rays from (rx + 0.5, ry + 0.5) in grid coordinates.
 * Returns ray hit points in grid-unit space [0..cols] x [0..rows].
 */
export function castLidarRays(room, rx, ry, headingRad = 0, rayCount = 24, maxRange = 6.5) {
  const ox = rx + 0.5;
  const oy = ry + 0.5;
  const rays = [];
  const stepSize = 0.08;

  for (let i = 0; i < rayCount; i++) {
    const angle = headingRad + (i / rayCount) * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    let dist = 0;
    let hitType = 'none';
    let hitX = ox + cos * maxRange;
    let hitY = oy + sin * maxRange;

    while (dist < maxRange) {
      dist += stepSize;
      const px = ox + cos * dist;
      const py = oy + sin * dist;
      if (px <= 0.02 || py <= 0.02 || px >= room.cols - 0.02 || py >= room.rows - 0.02) {
        hitX = Math.max(0.02, Math.min(room.cols - 0.02, px));
        hitY = Math.max(0.02, Math.min(room.rows - 0.02, py));
        hitType = 'wall';
        break;
      }
      const gx = Math.floor(px);
      const gy = Math.floor(py);
      if (room.cells[gy * room.cols + gx] === 1) {
        hitX = px;
        hitY = py;
        hitType = room.kindMap[gy * room.cols + gx] === 'partition' ? 'wall' : 'furniture';
        break;
      }
    }

    rays.push({
      angle,
      hitX,
      hitY,
      distance: Math.min(dist, maxRange),
      hitType,
    });
  }
  return rays;
}

function revealWithLidar(sim) {
  const { room, known, x, y, dir } = sim;
  const rays = castLidarRays(room, x, y, DIRS[dir].angle, 24, 5.5);
  known[cellIndex(room, x, y)] = 1;
  // Reveal 8-neighborhood immediately
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < room.cols && ny < room.rows) {
        known[cellIndex(room, nx, ny)] = 1;
      }
    }
  }
  // Reveal cells along LIDAR rays
  for (const ray of rays) {
    const steps = Math.ceil(ray.distance * 2);
    const cos = Math.cos(ray.angle);
    const sin = Math.sin(ray.angle);
    for (let s = 1; s <= steps; s++) {
      const d = (s / steps) * ray.distance;
      const gx = Math.floor(x + 0.5 + cos * d);
      const gy = Math.floor(y + 0.5 + sin * d);
      if (gx >= 0 && gy >= 0 && gx < room.cols && gy < room.rows) {
        known[cellIndex(room, gx, gy)] = 1;
      }
    }
  }
  sim.lastRays = rays;
}

/**
 * BFS shortest path from (sx, sy) to target predicate.
 * Returns array of cell coords [{x, y}, ...] excluding start, or null if unreachable.
 */
export function bfsPath(room, sx, sy, isGoal, preferredDir = 0) {
  const total = room.cols * room.rows;
  const visited = new Uint8Array(total);
  const parent = new Int32Array(total).fill(-1);
  const startIdx = cellIndex(room, sx, sy);

  if (isGoal(sx, sy, startIdx)) return [];

  const queue = [startIdx];
  visited[startIdx] = 1;

  // Order directions starting with preferredDir so tie-breaks keep straight smooth sweeps
  const dirOrder = [
    preferredDir,
    (preferredDir + 1) % 4,
    (preferredDir + 3) % 4,
    (preferredDir + 2) % 4,
  ];

  let foundIdx = -1;
  let head = 0;
  while (head < queue.length) {
    const curr = queue[head++];
    const cx = curr % room.cols;
    const cy = Math.floor(curr / room.cols);

    for (const d of dirOrder) {
      const nx = cx + DIRS[d].dx;
      const ny = cy + DIRS[d].dy;
      if (!isPassable(room, nx, ny)) continue;
      const nIdx = cellIndex(room, nx, ny);
      if (visited[nIdx]) continue;
      visited[nIdx] = 1;
      parent[nIdx] = curr;
      if (isGoal(nx, ny, nIdx)) {
        foundIdx = nIdx;
        break;
      }
      queue.push(nIdx);
    }
    if (foundIdx !== -1) break;
  }

  if (foundIdx === -1) return null;

  const path = [];
  let cur = foundIdx;
  while (cur !== startIdx && cur !== -1) {
    path.push({ x: cur % room.cols, y: Math.floor(cur / room.cols) });
    cur = parent[cur];
  }
  path.reverse();
  return path;
}

export function createSimulation({
  roomId = 'living',
  algorithm = 'zigzag',
  seed = DEFAULT_SEED,
} = {}) {
  const room = buildRoomGrid(roomId);
  const validAlgo = ALGORITHMS.some((a) => a.id === algorithm) ? algorithm : 'zigzag';
  const total = room.cols * room.rows;
  const visits = new Uint16Array(total);
  const known = new Uint8Array(total);

  const startX = room.dock.x;
  const startY = room.dock.y;
  const startIdx = cellIndex(room, startX, startY);
  visits[startIdx] = 1;
  known[startIdx] = 1;

  const sim = {
    roomId: room.id,
    room,
    algorithm: validAlgo,
    seed,
    rng: createRng(seed),
    x: startX,
    y: startY,
    prevX: startX,
    prevY: startY,
    dir: 0, // facing East
    visits,
    known,
    cleanedCells: 1,
    steps: 0,
    revisitCount: 0,
    bumps: 0,
    battery: 100,
    status: 'ready', // 'ready' | 'running' | 'completed' | 'docked' | 'depleted'
    returning: false,
    lastBumped: false,
    trail: [{ x: startX, y: startY }],
    lastRays: [],
    // Algorithm-specific memory
    zigzagHoriz: 0, // 0 = East (+x), 2 = West (-x)
    zigzagVert: 1,  // 1 = South (+y), 3 = North (-y)
    wallHugging: false,
    stepsSinceTurn: 0,
  };

  revealWithLidar(sim);
  return sim;
}

function directionFromDelta(dx, dy, fallback = 0) {
  for (let i = 0; i < 4; i++) {
    if (DIRS[i].dx === dx && DIRS[i].dy === dy) return i;
  }
  return fallback;
}

function chooseNextRandom(sim) {
  const { room, x, y, dir, rng } = sim;
  const fx = x + DIRS[dir].dx;
  const fy = y + DIRS[dir].dy;
  let bumped = false;

  // Occasionally deflect slightly even in open space after a long straight run
  const shouldDeflect = sim.stepsSinceTurn >= 5 && rng() < 0.22;

  if (isPassable(room, fx, fy) && !shouldDeflect) {
    sim.stepsSinceTurn++;
    return { nx: fx, ny: fy, ndir: dir, bumped: false };
  }

  if (!isPassable(room, fx, fy)) {
    bumped = true;
  }

  const candidates = [];
  const reverseDir = (dir + 2) % 4;
  for (let d = 0; d < 4; d++) {
    const nx = x + DIRS[d].dx;
    const ny = y + DIRS[d].dy;
    if (isPassable(room, nx, ny)) {
      candidates.push({ d, nx, ny });
    }
  }
  if (candidates.length === 0) {
    return { nx: x, ny: y, ndir: dir, bumped: true };
  }
  const nonReverse = candidates.filter((c) => c.d !== reverseDir);
  const pool = nonReverse.length > 0 ? nonReverse : candidates;
  const pick = pool[Math.floor(rng() * pool.length)];
  sim.stepsSinceTurn = 0;
  return { nx: pick.nx, ny: pick.ny, ndir: pick.d, bumped };
}

function chooseNextWall(sim) {
  const { room, x, y, dir } = sim;
  // Left-hand rule: starting at (0,0) facing East, North wall is on the left.
  // Try left -> straight -> right -> U-turn so the robot smoothly traces the room perimeter.
  const leftDir = (dir + 3) % 4;
  const order = [leftDir, dir, (dir + 1) % 4, (dir + 2) % 4];
  const leftBlocked = !isPassable(room, x + DIRS[leftDir].dx, y + DIRS[leftDir].dy);
  const frontBlocked = !isPassable(room, x + DIRS[dir].dx, y + DIRS[dir].dy);

  if (!sim.wallHugging) {
    if (leftBlocked || frontBlocked) {
      sim.wallHugging = true;
    } else {
      return {
        nx: x + DIRS[dir].dx,
        ny: y + DIRS[dir].dy,
        ndir: dir,
        bumped: false,
      };
    }
  }

  for (const d of order) {
    const nx = x + DIRS[d].dx;
    const ny = y + DIRS[d].dy;
    if (isPassable(room, nx, ny)) {
      return { nx, ny, ndir: d, bumped: frontBlocked && d !== dir };
    }
  }
  return { nx: x, ny: y, ndir: dir, bumped: true };
}

function chooseNextZigzag(sim) {
  const { room, x, y } = sim;
  const hDir = sim.zigzagHoriz;
  const vDir = sim.zigzagVert;

  // 1. Continue sweeping horizontally across the current row
  const hx = x + DIRS[hDir].dx;
  const hy = y + DIRS[hDir].dy;
  if (isPassable(room, hx, hy)) {
    return { nx: hx, ny: hy, ndir: hDir, bumped: false };
  }

  // 2. Hit wall or furniture -> step 1 cell vertically and flip horizontal direction
  const vx = x + DIRS[vDir].dx;
  const vy = y + DIRS[vDir].dy;
  if (isPassable(room, vx, vy)) {
    sim.zigzagHoriz = hDir === 0 ? 2 : 0;
    return { nx: vx, ny: vy, ndir: vDir, bumped: true };
  }

  // 3. Reached top/bottom boundary -> flip vertical sweep direction and step
  const altVDir = vDir === 1 ? 3 : 1;
  const avx = x + DIRS[altVDir].dx;
  const avy = y + DIRS[altVDir].dy;
  if (isPassable(room, avx, avy)) {
    sim.zigzagVert = altVDir;
    sim.zigzagHoriz = hDir === 0 ? 2 : 0;
    return { nx: avx, ny: avy, ndir: altVDir, bumped: true };
  }

  // 4. Dead-end corner -> reverse horizontal sweep
  const revH = hDir === 0 ? 2 : 0;
  const rx = x + DIRS[revH].dx;
  const ry = y + DIRS[revH].dy;
  if (isPassable(room, rx, ry)) {
    sim.zigzagHoriz = revH;
    return { nx: rx, ny: ry, ndir: revH, bumped: true };
  }

  return { nx: x, ny: y, ndir: sim.dir, bumped: true };
}

function chooseNextSmart(sim) {
  const { room, x, y, dir, visits } = sim;

  // Check if we should return to charging dock (either 100% covered or battery low)
  const dockPath = bfsPath(
    room,
    x,
    y,
    (cx, cy) => cx === room.dock.x && cy === room.dock.y,
    dir,
  );
  const stepsToDock = dockPath ? dockPath.length : 0;
  const reserveBattery = stepsToDock * 0.38 + 4;

  if (sim.cleanedCells >= room.totalFreeCells || sim.battery <= reserveBattery) {
    sim.returning = true;
  }

  if (sim.returning) {
    if (x === room.dock.x && y === room.dock.y) {
      sim.status = 'docked';
      return { nx: x, ny: y, ndir: dir, bumped: false, done: true };
    }
    if (dockPath && dockPath.length > 0) {
      const next = dockPath[0];
      return {
        nx: next.x,
        ny: next.y,
        ndir: directionFromDelta(next.x - x, next.y - y, dir),
        bumped: false,
      };
    }
  }

  // Frontier BFS: find nearest uncleaned free cell, preferring straight sweeps
  const frontierPath = bfsPath(
    room,
    x,
    y,
    (_cx, _cy, idx) => visits[idx] === 0,
    dir,
  );

  if (frontierPath && frontierPath.length > 0) {
    const next = frontierPath[0];
    return {
      nx: next.x,
      ny: next.y,
      ndir: directionFromDelta(next.x - x, next.y - y, dir),
      bumped: false,
    };
  }

  // Everything reachable is cleaned -> return to dock
  sim.returning = true;
  if (dockPath && dockPath.length > 0) {
    const next = dockPath[0];
    return {
      nx: next.x,
      ny: next.y,
      ndir: directionFromDelta(next.x - x, next.y - y, dir),
      bumped: false,
    };
  }
  sim.status = 'completed';
  return { nx: x, ny: y, ndir: dir, bumped: false, done: true };
}

export function stepSimulation(sim) {
  if (sim.status === 'docked' || sim.status === 'depleted' || sim.status === 'completed') {
    return sim;
  }
  if (sim.steps >= MAX_STEPS || sim.battery <= 0) {
    sim.battery = Math.max(0, sim.battery);
    sim.status = 'depleted';
    return sim;
  }

  sim.status = 'running';
  sim.prevX = sim.x;
  sim.prevY = sim.y;

  let move;
  switch (sim.algorithm) {
    case 'random':
      move = chooseNextRandom(sim);
      break;
    case 'wall':
      move = chooseNextWall(sim);
      break;
    case 'zigzag':
      move = chooseNextZigzag(sim);
      break;
    case 'smart':
    default:
      move = chooseNextSmart(sim);
      break;
  }

  if (move.done) {
    revealWithLidar(sim);
    return sim;
  }

  const turned = move.ndir !== sim.dir;
  sim.x = move.nx;
  sim.y = move.ny;
  sim.dir = move.ndir;
  sim.steps += 1;
  sim.lastBumped = Boolean(move.bumped);
  if (move.bumped) sim.bumps += 1;

  const idx = cellIndex(sim.room, sim.x, sim.y);
  const prevVisits = sim.visits[idx];
  sim.visits[idx] = prevVisits + 1;
  if (prevVisits === 0) {
    sim.cleanedCells += 1;
  } else {
    sim.revisitCount += 1;
  }

  // Battery drain model
  const drain = 0.30 + (turned ? 0.05 : 0) + (move.bumped ? 0.14 : 0);
  sim.battery = Math.max(0, Number((sim.battery - drain).toFixed(2)));

  sim.trail.push({ x: sim.x, y: sim.y });
  if (sim.trail.length > 360) sim.trail.shift();

  revealWithLidar(sim);

  // Check completion states
  if (sim.algorithm === 'smart' && sim.returning && sim.x === sim.room.dock.x && sim.y === sim.room.dock.y) {
    sim.status = 'docked';
  } else if (sim.algorithm !== 'smart' && sim.cleanedCells >= sim.room.totalFreeCells) {
    sim.status = 'completed';
  } else if (sim.battery <= 0 || sim.steps >= MAX_STEPS) {
    sim.status = 'depleted';
  }

  return sim;
}

export function advanceSteps(sim, count = 1) {
  const n = Math.max(0, Math.floor(count));
  for (let i = 0; i < n; i++) {
    stepSimulation(sim);
    if (sim.status === 'docked' || sim.status === 'depleted' || sim.status === 'completed') {
      break;
    }
  }
  return sim;
}

export function computeMetrics(sim) {
  const total = Math.max(1, sim.room.totalFreeCells);
  const coverage = Number(((sim.cleanedCells / total) * 100).toFixed(1));
  const revisitRate = sim.steps > 0 ? Number(((sim.revisitCount / sim.steps) * 100).toFixed(1)) : 0;
  const battery = Number(Math.max(0, Math.min(100, sim.battery)).toFixed(0));

  let rating = 'idle';
  if (sim.steps === 0) {
    rating = 'idle';
  } else if (sim.status === 'docked') {
    rating = 'docked';
  } else if (coverage >= 95 && revisitRate <= 25) {
    rating = 'excellent';
  } else if (revisitRate >= 45) {
    rating = 'wasteful';
  } else if (sim.status === 'depleted') {
    rating = 'depleted';
  } else {
    rating = 'active';
  }

  return {
    roomId: sim.roomId,
    algorithm: sim.algorithm,
    cleanedCells: sim.cleanedCells,
    totalFreeCells: sim.room.totalFreeCells,
    coverage,
    steps: sim.steps,
    revisitCount: sim.revisitCount,
    revisitRate,
    bumps: sim.bumps,
    battery,
    status: sim.status,
    returning: sim.returning,
    rating,
  };
}

export function createBenchmarkEntry(sim) {
  const m = computeMetrics(sim);
  return {
    id: `${m.roomId}-${m.algorithm}-${m.steps}-${Date.now()}`,
    roomId: m.roomId,
    algorithm: m.algorithm,
    coverage: m.coverage,
    steps: m.steps,
    revisitRate: m.revisitRate,
    battery: m.battery,
    bumps: m.bumps,
    status: m.status,
  };
}

export function serializeLogs(logs) {
  try {
    return JSON.stringify(Array.isArray(logs) ? logs.slice(0, 8) : []);
  } catch {
    return '[]';
  }
}

export function deserializeLogs(raw) {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((e) => e && typeof e.roomId === 'string' && typeof e.algorithm === 'string' && typeof e.coverage === 'number')
      .slice(0, 8);
  } catch {
    return [];
  }
}

export function normalizeConfig(input = {}) {
  const roomId = ROOM_PRESETS[input.roomId] ? input.roomId : 'living';
  const algorithm = ALGORITHMS.some((a) => a.id === input.algorithm) ? input.algorithm : 'zigzag';
  const speed = [1, 2, 4].includes(Number(input.speed)) ? Number(input.speed) : 2;
  const lidarOn = input.lidarOn !== undefined ? Boolean(input.lidarOn) : true;
  const heatmapOn = input.heatmapOn !== undefined ? Boolean(input.heatmapOn) : true;
  return { roomId, algorithm, speed, lidarOn, heatmapOn };
}
