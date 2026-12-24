// Pure optical physics & puzzle model for 3D Laser Mirror House (KidsLab)
// Coordinate system: 2D optical breadboard plane (x right 0..GRID_W-1, y down 0..GRID_H-1)
// In Three.js 3D space: worldX = (x - (GRID_W-1)/2) * CELL_SIZE, worldZ = (y - (GRID_H-1)/2) * CELL_SIZE

export const GRID_W = 8;
export const GRID_H = 6;
export const CELL_SIZE = 1.15;

export const LASER_WAVELENGTHS = [
  { id: 'white', nm: 550, hex: '#f4fbff', glow: '#7be8ff', zh: '全光谱白光', en: 'White Beam' },
  { id: 'cyan', nm: 488, hex: '#3cf2ff', glow: '#00c8e6', zh: '488nm 青色激光', en: '488nm Cyan' },
  { id: 'red', nm: 650, hex: '#ff5268', glow: '#ff2048', zh: '650nm 红光激光', en: '650nm Red' },
  { id: 'gold', nm: 589, hex: '#ffd857', glow: '#ffae19', zh: '589nm 金黄激光', en: '589nm Gold' },
  { id: 'violet', nm: 405, hex: '#b87dff', glow: '#8944ff', zh: '405nm 紫光激光', en: '405nm Violet' },
];

export const ROOMS = [
  {
    id: 'L-01',
    code: 'L-01',
    kickerKey: 'room1Kicker',
    titleKey: 'room1Title',
    textKey: 'room1Text',
    goalKey: 'goal1',
    lessonKey: 'lesson1',
    hintKey: 'hint1',
    limit: 1,
    source: { y: 4, color: 'white' },
    targets: [{ x: 3, y: 0, color: 'white' }],
    fixed: [],
    solution: [{ x: 3, y: 4, mirror: '/' }],
  },
  {
    id: 'L-02',
    code: 'L-02',
    kickerKey: 'room2Kicker',
    titleKey: 'room2Title',
    textKey: 'room2Text',
    goalKey: 'goal2',
    lessonKey: 'lesson2',
    hintKey: 'hint2',
    limit: 2,
    source: { y: 1, color: 'white' },
    targets: [{ x: 6, y: 5, color: 'white' }],
    fixed: [
      { x: 4, y: 1, type: 'wall' },
      { x: 4, y: 2, type: 'wall' },
      { x: 4, y: 3, type: 'wall' },
      { x: 4, y: 4, type: 'wall' },
    ],
    solution: [
      { x: 2, y: 1, mirror: '\\' },
      { x: 2, y: 5, mirror: '\\' },
    ],
  },
  {
    id: 'L-03',
    code: 'L-03',
    kickerKey: 'room3Kicker',
    titleKey: 'room3Title',
    textKey: 'room3Text',
    goalKey: 'goal3',
    lessonKey: 'lesson3',
    hintKey: 'hint3',
    limit: 2,
    source: { y: 3, color: 'white' },
    targets: [
      { x: 6, y: 5, color: 'white' },
      { x: 0, y: 1, color: 'white' },
    ],
    fixed: [{ x: 3, y: 3, type: 'splitter', mirror: '/' }],
    solution: [
      { x: 6, y: 3, mirror: '\\' },
      { x: 3, y: 1, mirror: '\\' },
    ],
  },
  {
    id: 'L-04',
    code: 'L-04',
    kickerKey: 'room4Kicker',
    titleKey: 'room4Title',
    textKey: 'room4Text',
    goalKey: 'goal4',
    lessonKey: 'lesson4',
    hintKey: 'hint4',
    limit: 2,
    source: { y: 2, color: 'white' },
    targets: [
      { x: 6, y: 0, color: 'red' },
      { x: 0, y: 5, color: 'blue' },
    ],
    fixed: [
      { x: 2, y: 2, type: 'splitter', mirror: '\\' },
      { x: 4, y: 2, type: 'filter', color: 'red' },
      { x: 2, y: 3, type: 'filter', color: 'blue' },
    ],
    solution: [
      { x: 6, y: 2, mirror: '/' },
      { x: 2, y: 5, mirror: '/' },
    ],
  },
  {
    id: 'L-05',
    code: 'L-05',
    kickerKey: 'room5Kicker',
    titleKey: 'room5Title',
    textKey: 'room5Text',
    goalKey: 'goal5',
    lessonKey: 'lesson5',
    hintKey: 'hint5',
    limit: 3,
    source: { y: 1, color: 'white' },
    targets: [{ x: 4, y: 0, color: 'white' }],
    fixed: [
      { x: 3, y: 1, type: 'wall' },
      { x: 3, y: 2, type: 'wall' },
      { x: 3, y: 3, type: 'wall' },
      { x: 5, y: 3, type: 'wall' },
      { x: 5, y: 4, type: 'wall' },
      { x: 5, y: 5, type: 'wall' },
    ],
    solution: [
      { x: 2, y: 1, mirror: '\\' },
      { x: 2, y: 4, mirror: '\\' },
      { x: 4, y: 4, mirror: '/' },
    ],
  },
  {
    id: 'L-06',
    code: 'L-06',
    kickerKey: 'room6Kicker',
    titleKey: 'room6Title',
    textKey: 'room6Text',
    goalKey: 'goal6',
    lessonKey: 'lesson6',
    hintKey: 'hint6',
    limit: 3,
    source: { y: 2, color: 'white' },
    targets: [
      { x: 7, y: 0, color: 'red' },
      { x: 1, y: 5, color: 'blue' },
      { x: 7, y: 5, color: 'white' },
    ],
    fixed: [
      { x: 2, y: 2, type: 'splitter', mirror: '\\' },
      { x: 5, y: 2, type: 'splitter', mirror: '\\' },
      { x: 6, y: 2, type: 'filter', color: 'red' },
      { x: 2, y: 3, type: 'filter', color: 'blue' },
    ],
    solution: [
      { x: 7, y: 2, mirror: '/' },
      { x: 2, y: 5, mirror: '/' },
      { x: 5, y: 5, mirror: '\\' },
    ],
  },
];

export const SANDBOX_PRESET = {
  source: { x: -0.5, y: 3, dx: 1, dy: 0, color: 'cyan' },
  items: [
    { id: 'sb-m1', type: 'mirror', x: 3, y: 3, angleDeg: 120 },
    { id: 'sb-m2', type: 'mirror', x: 5, y: 1, angleDeg: 45 },
    { id: 'sb-t1', type: 'target', x: 6, y: 4, color: 'white' },
  ],
};

export function cellKey(x, y) {
  return `${x},${y}`;
}

export function normalizeAngleDeg(deg) {
  const mod = ((Number(deg) || 0) % 180 + 180) % 180;
  return Math.round(mod * 100) / 100;
}

export function mirrorSymbolToAngle(symbol) {
  return symbol === '/' ? 135 : 45;
}

export function angleToMirrorSymbol(angleDeg) {
  const a = normalizeAngleDeg(angleDeg);
  return Math.abs(a - 135) < Math.abs(a - 45) ? '/' : '\\';
}

export function gridToWorld(x, y) {
  return {
    wx: (x - (GRID_W - 1) / 2) * CELL_SIZE,
    wz: (y - (GRID_H - 1) / 2) * CELL_SIZE,
  };
}

export function worldToGrid(wx, wz) {
  const gx = Math.round(wx / CELL_SIZE + (GRID_W - 1) / 2);
  const gy = Math.round(wz / CELL_SIZE + (GRID_H - 1) / 2);
  if (gx < 0 || gx >= GRID_W || gy < 0 || gy >= GRID_H) return null;
  return { x: gx, y: gy };
}

/**
 * Compute exact 2D reflection of unit direction (dx, dy) off a plane mirror
 * oriented at `angleDeg` (0° = horizontal +X, 45° = \\, 135° = /).
 */
export function reflectDirection(dx, dy, angleDeg) {
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const rad = (normalizeAngleDeg(angleDeg) * Math.PI) / 180;
  // Mirror surface tangent
  const tx = Math.cos(rad);
  const ty = Math.sin(rad);
  // Candidate normal perpendicular to tangent
  let nx = -ty;
  let ny = tx;
  let dot = ux * nx + uy * ny;
  // Flip normal so it faces the incoming ray (dot < 0)
  if (dot > 0) {
    nx = -nx;
    ny = -ny;
    dot = -dot;
  }
  if (Math.abs(dot) < 1e-5) {
    // Grazing ray parallel to mirror
    return {
      grazing: true,
      rx: ux,
      ry: uy,
      nx,
      ny,
      incidentDeg: 90,
      reflectedDeg: 90,
    };
  }
  const rx = ux - 2 * dot * nx;
  const ry = uy - 2 * dot * ny;
  const rLen = Math.hypot(rx, ry) || 1;
  const cosTheta = Math.min(1, Math.max(0, -dot));
  const incidentDeg = Math.round(((Math.acos(cosTheta) * 180) / Math.PI) * 10) / 10;
  return {
    grazing: false,
    rx: rx / rLen,
    ry: ry / rLen,
    nx,
    ny,
    incidentDeg,
    reflectedDeg: incidentDeg,
  };
}

export function colorsMatch(beamColor, targetColor) {
  if (!targetColor || targetColor === 'white') return true;
  return beamColor === targetColor;
}

export function isCellOccupiedByFixed(room, x, y) {
  if (room.targets.some((t) => t.x === x && t.y === y)) return true;
  if (room.fixed.some((f) => f.x === x && f.y === y)) return true;
  return false;
}

/**
 * Trace discrete 90-degree orthogonal laser beams for a Puzzle Room.
 * Uses exact reflection vectors so every bounce also carries normal & angle metadata (45° = 45°).
 */
export function traceRoomBeams(room, placedMirrors) {
  const mirrorMap = new Map();
  if (placedMirrors instanceof Map) {
    for (const [k, v] of placedMirrors.entries()) {
      mirrorMap.set(k, typeof v === 'string' ? mirrorSymbolToAngle(v) : normalizeAngleDeg(v));
    }
  } else if (Array.isArray(placedMirrors)) {
    for (const m of placedMirrors) {
      mirrorMap.set(cellKey(m.x, m.y), m.mirror ? mirrorSymbolToAngle(m.mirror) : normalizeAngleDeg(m.angleDeg));
    }
  }

  const fixedMap = new Map();
  for (const item of room.fixed) {
    fixedMap.set(cellKey(item.x, item.y), item);
  }
  const targetMap = new Map();
  room.targets.forEach((t, idx) => {
    targetMap.set(cellKey(t.x, t.y), { ...t, index: idx });
  });

  const segments = [];
  const bounces = [];
  const litTargets = new Set();
  const wrongColorTargets = new Set();

  // Queue items: { x, y, dx, dy, color, depth }
  const queue = [
    {
      x: -0.5,
      y: room.source.y,
      dx: 1,
      dy: 0,
      color: room.source.color || 'white',
      depth: 0,
    },
  ];
  const visitedStates = new Set();
  const MAX_SEGMENTS = 64;

  while (queue.length > 0 && segments.length < MAX_SEGMENTS) {
    const ray = queue.shift();
    let cx = ray.x;
    let cy = ray.y;
    let dx = ray.dx;
    let dy = ray.dy;
    let color = ray.color;

    // Step cell by cell
    let nxCell = Math.round(cx + (cx < 0 ? 0.5 : dx));
    let nyCell = Math.round(cy + (cx < 0 ? 0 : dy));

    let segStartX = cx;
    let segStartY = cy;

    let steps = 0;
    while (steps < 32) {
      steps++;
      if (nxCell < 0 || nxCell >= GRID_W || nyCell < 0 || nyCell >= GRID_H) {
        // Clip cleanly at breadboard boundary
        const endX = nxCell < 0 ? -0.5 : nxCell >= GRID_W ? GRID_W - 0.5 : nxCell;
        const endY = nyCell < 0 ? -0.5 : nyCell >= GRID_H ? GRID_H - 0.5 : nyCell;
        segments.push({ x1: segStartX, y1: segStartY, x2: endX, y2: endY, color, depth: ray.depth });
        break;
      }

      const key = cellKey(nxCell, nyCell);
      const stateKey = `${key}:${dx},${dy}:${color}`;
      if (visitedStates.has(stateKey)) {
        segments.push({ x1: segStartX, y1: segStartY, x2: nxCell, y2: nyCell, color, depth: ray.depth });
        break;
      }
      visitedStates.add(stateKey);

      const target = targetMap.get(key);
      if (target) {
        segments.push({ x1: segStartX, y1: segStartY, x2: nxCell, y2: nyCell, color, depth: ray.depth });
        if (colorsMatch(color, target.color)) {
          litTargets.add(target.index);
        } else {
          wrongColorTargets.add(target.index);
        }
        break;
      }

      const fixed = fixedMap.get(key);
      if (fixed) {
        if (fixed.type === 'wall') {
          segments.push({
            x1: segStartX,
            y1: segStartY,
            x2: nxCell - dx * 0.42,
            y2: nyCell - dy * 0.42,
            color,
            depth: ray.depth,
          });
          break;
        }
        if (fixed.type === 'filter') {
          segments.push({ x1: segStartX, y1: segStartY, x2: nxCell, y2: nyCell, color, depth: ray.depth });
          color = fixed.color;
          segStartX = nxCell;
          segStartY = nyCell;
          nxCell += dx;
          nyCell += dy;
          continue;
        }
        if (fixed.type === 'splitter') {
          segments.push({ x1: segStartX, y1: segStartY, x2: nxCell, y2: nyCell, color, depth: ray.depth });
          const angleDeg = mirrorSymbolToAngle(fixed.mirror);
          const ref = reflectDirection(dx, dy, angleDeg);
          const rdx = Math.round(ref.rx);
          const rdy = Math.round(ref.ry);
          bounces.push({
            x: nxCell,
            y: nyCell,
            nx: ref.nx,
            ny: ref.ny,
            inDx: dx,
            inDy: dy,
            outDx: rdx,
            outDy: rdy,
            incidentDeg: ref.incidentDeg,
            reflectedDeg: ref.reflectedDeg,
            mirrorAngleDeg: angleDeg,
            color,
            kind: 'splitter',
          });
          // Reflected branch
          queue.push({
            x: nxCell,
            y: nyCell,
            dx: rdx,
            dy: rdy,
            color,
            depth: ray.depth + 1,
          });
          // Transmitted straight branch continues
          segStartX = nxCell;
          segStartY = nyCell;
          nxCell += dx;
          nyCell += dy;
          continue;
        }
      }

      if (mirrorMap.has(key)) {
        segments.push({ x1: segStartX, y1: segStartY, x2: nxCell, y2: nyCell, color, depth: ray.depth });
        const angleDeg = mirrorMap.get(key);
        const ref = reflectDirection(dx, dy, angleDeg);
        const rdx = Math.round(ref.rx);
        const rdy = Math.round(ref.ry);
        bounces.push({
          x: nxCell,
          y: nyCell,
          nx: ref.nx,
          ny: ref.ny,
          inDx: dx,
          inDy: dy,
          outDx: rdx,
          outDy: rdy,
          incidentDeg: ref.incidentDeg,
          reflectedDeg: ref.reflectedDeg,
          mirrorAngleDeg: angleDeg,
          color,
          kind: 'mirror',
        });
        dx = rdx;
        dy = rdy;
        segStartX = nxCell;
        segStartY = nyCell;
        nxCell += dx;
        nyCell += dy;
        continue;
      }

      nxCell += dx;
      nyCell += dy;
    }
  }

  return {
    segments,
    bounces,
    litTargets: [...litTargets].sort((a, b) => a - b),
    wrongColorTargets: [...wrongColorTargets].sort((a, b) => a - b),
    allLit: litTargets.size === room.targets.length && room.targets.length > 0,
  };
}

function intersectRaySegment(ox, oy, dx, dy, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const denom = dx * vy - dy * vx;
  if (Math.abs(denom) < 1e-7) return null;
  const wx = ax - ox;
  const wy = ay - oy;
  const t = (wx * vy - wy * vx) / denom;
  const u = (wx * dy - wy * dx) / denom;
  if (t > 1e-4 && u >= 0 && u <= 1) {
    return { t, x: ox + t * dx, y: oy + t * dy };
  }
  return null;
}

function intersectRayCircle(ox, oy, dx, dy, cx, cy, r) {
  const fx = ox - cx;
  const fy = oy - cy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - r * r;
  const disc = b * b - 4 * c;
  if (disc < 0) return null;
  const sq = Math.sqrt(disc);
  const t1 = (-b - sq) / 2;
  const t2 = (-b + sq) / 2;
  const t = t1 > 1e-4 ? t1 : t2 > 1e-4 ? t2 : -1;
  if (t <= 1e-4) return null;
  return { t, x: ox + t * dx, y: oy + t * dy };
}

function intersectBoardBounds(ox, oy, dx, dy) {
  const minX = -0.5;
  const maxX = GRID_W - 0.5;
  const minY = -0.5;
  const maxY = GRID_H - 0.5;
  let bestT = Infinity;
  if (Math.abs(dx) > 1e-7) {
    const tx1 = (minX - ox) / dx;
    const tx2 = (maxX - ox) / dx;
    if (tx1 > 1e-4 && tx1 < bestT) bestT = tx1;
    if (tx2 > 1e-4 && tx2 < bestT) bestT = tx2;
  }
  if (Math.abs(dy) > 1e-7) {
    const ty1 = (minY - oy) / dy;
    const ty2 = (maxY - oy) / dy;
    if (ty1 > 1e-4 && ty1 < bestT) bestT = ty1;
    if (ty2 > 1e-4 && ty2 < bestT) bestT = ty2;
  }
  if (!Number.isFinite(bestT)) bestT = 12;
  return { t: bestT, x: ox + bestT * dx, y: oy + bestT * dy };
}

/**
 * Continuous 2D/3D vector ray-tracer for Free Optical Sandbox mode.
 * Supports arbitrary mirror angles (0°–180°), beam splitters, color filters, walls, and crystal targets.
 */
export function traceSandboxRays(source, items, maxBounces = 20) {
  const segments = [];
  const bounces = [];
  const litTargets = new Set();
  const wrongColorTargets = new Set();

  const len0 = Math.hypot(source.dx, source.dy) || 1;
  const queue = [
    {
      ox: source.x,
      oy: source.y,
      dx: source.dx / len0,
      dy: source.dy / len0,
      color: source.color || 'cyan',
      depth: 0,
      skipId: null,
    },
  ];

  while (queue.length > 0 && segments.length < maxBounces * 2) {
    const ray = queue.shift();
    if (ray.depth > maxBounces) continue;

    let best = null;

    items.forEach((item, idx) => {
      if (item.id && item.id === ray.skipId) return;
      if (item.type === 'mirror' || item.type === 'splitter') {
        const rad = (normalizeAngleDeg(item.angleDeg) * Math.PI) / 180;
        const half = 0.44;
        const ax = item.x - Math.cos(rad) * half;
        const ay = item.y - Math.sin(rad) * half;
        const bx = item.x + Math.cos(rad) * half;
        const by = item.y + Math.sin(rad) * half;
        const hit = intersectRaySegment(ray.ox, ray.oy, ray.dx, ray.dy, ax, ay, bx, by);
        if (hit && (!best || hit.t < best.t)) {
          best = { ...hit, item, idx };
        }
      } else if (item.type === 'target' || item.type === 'wall' || item.type === 'filter') {
        const radius = item.type === 'wall' ? 0.42 : 0.34;
        const hit = intersectRayCircle(ray.ox, ray.oy, ray.dx, ray.dy, item.x, item.y, radius);
        if (hit && (!best || hit.t < best.t)) {
          best = { ...hit, item, idx };
        }
      }
    });

    const bound = intersectBoardBounds(ray.ox, ray.oy, ray.dx, ray.dy);
    if (!best || bound.t < best.t) {
      segments.push({
        x1: ray.ox,
        y1: ray.oy,
        x2: bound.x,
        y2: bound.y,
        color: ray.color,
        depth: ray.depth,
      });
      continue;
    }

    const { item, idx, x: hx, y: hy } = best;
    segments.push({
      x1: ray.ox,
      y1: ray.oy,
      x2: hx,
      y2: hy,
      color: ray.color,
      depth: ray.depth,
    });

    if (item.type === 'wall') {
      continue;
    }

    if (item.type === 'target') {
      if (colorsMatch(ray.color, item.color || 'white')) {
        litTargets.add(idx);
      } else {
        wrongColorTargets.add(idx);
      }
      continue;
    }

    if (item.type === 'filter') {
      queue.push({
        ox: hx + ray.dx * 0.02,
        oy: hy + ray.dy * 0.02,
        dx: ray.dx,
        dy: ray.dy,
        color: item.color || 'red',
        depth: ray.depth + 1,
        skipId: item.id || `filter-${idx}`,
      });
      continue;
    }

    if (item.type === 'mirror' || item.type === 'splitter') {
      const ref = reflectDirection(ray.dx, ray.dy, item.angleDeg);
      if (!ref.grazing) {
        bounces.push({
          x: hx,
          y: hy,
          nx: ref.nx,
          ny: ref.ny,
          inDx: ray.dx,
          inDy: ray.dy,
          outDx: ref.rx,
          outDy: ref.ry,
          incidentDeg: ref.incidentDeg,
          reflectedDeg: ref.reflectedDeg,
          mirrorAngleDeg: normalizeAngleDeg(item.angleDeg),
          color: ray.color,
          kind: item.type,
        });
        queue.push({
          ox: hx + ref.rx * 0.005,
          oy: hy + ref.ry * 0.005,
          dx: ref.rx,
          dy: ref.ry,
          color: ray.color,
          depth: ray.depth + 1,
          skipId: item.id || `obj-${idx}`,
        });
      }
      if (item.type === 'splitter') {
        queue.push({
          ox: hx + ray.dx * 0.01,
          oy: hy + ray.dy * 0.01,
          dx: ray.dx,
          dy: ray.dy,
          color: ray.color,
          depth: ray.depth + 1,
          skipId: item.id || `obj-${idx}`,
        });
      }
    }
  }

  return {
    segments,
    bounces,
    litTargets: [...litTargets].sort((a, b) => a - b),
    wrongColorTargets: [...wrongColorTargets].sort((a, b) => a - b),
  };
}
