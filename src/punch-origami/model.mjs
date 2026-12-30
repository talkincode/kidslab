/* 折纸打孔 · 镜像孔位与折叠姿态（无 DOM / 无 Three.js） */

export const LEVELS = [
  { code: 'F-01', folds: ['v50'], punch: { c: 0, r: 1 } },
  { code: 'F-02', folds: ['v50', 'h50'], punch: { c: 0, r: 0 } },
  { code: 'F-03', folds: ['v50', 'h50', 'v25'], punch: { c: 0, r: 0 } },
  { code: 'F-04', folds: ['v50', 'h50', 'v25', 'h25'], punch: { c: 0, r: 0 } },
];

export function keyOf(point) {
  return point.c + ',' + point.r;
}

export function reflect(point, fold) {
  if (fold === 'v50') return { c: 3 - point.c, r: point.r };
  if (fold === 'h50') return { c: point.c, r: 3 - point.r };
  if (fold === 'v25') return { c: 1 - point.c, r: point.r };
  return { c: point.c, r: 1 - point.r };
}

export function expectedPoints(level) {
  let points = [level.punch];
  [...level.folds].reverse().forEach((fold) => {
    points = [...points, ...points.map((point) => reflect(point, fold))];
  });
  return points;
}

export function expectedKeys(level) {
  return new Set(expectedPoints(level).map(keyOf));
}

export function judgePrediction(selected, level) {
  const expected = expectedKeys(level);
  if (!selected.size) return { ok: false, reason: 'needPick', wrong: [] };
  if (selected.size > expected.size) return { ok: false, reason: 'tooMany', wrong: [], count: expected.size };
  const wrong = [...selected].filter((key) => !expected.has(key));
  const ok = selected.size === expected.size && wrong.length === 0;
  if (!ok && !wrong.length) return { ok: false, reason: 'wrong', wrong: [...selected] };
  return { ok, reason: ok ? 'correct' : 'wrong', wrong };
}

const MOVES = {
  v50: (c) => c >= 2,
  h50: (_c, r) => r >= 2,
  v25: (c) => c === 1 || c === 2,
  h25: (_c, r) => r === 1 || r === 2,
};

export function movesCell(fold, c, r) {
  return MOVES[fold](c, r);
}

export function stackLayer(folds, c, r) {
  return folds.filter((fold) => movesCell(fold, c, r)).length;
}

/** Fold angles in fold order. unfold 0 = fully folded, 1 = fully open. Last fold opens first. */
export function foldAngles(folds, unfold) {
  const n = folds.length;
  const t = Math.min(1, Math.max(0, unfold)) * n;
  return folds.map((_, i) => {
    const openIndexFromEnd = n - 1 - i;
    const local = Math.min(1, Math.max(0, t - openIndexFromEnd));
    return Math.PI * (1 - local);
  });
}

function rotZ(x, y, angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [c * x - s * y, s * x + c * y];
}

function rotX(z, y, angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [c * z - s * y, s * z + c * y];
}

/** Center pose of cell (c,r). Sheet centered, x right, z down the rows, y up. */
export function cellPose(folds, c, r, unfold) {
  const angles = foldAngles(folds, unfold);
  let x = c + 0.5 - 2;
  let z = r + 0.5 - 2;
  let y = 0.03 + stackLayer(folds, c, r) * 0.028;
  let up = [0, 1, 0];
  let ax = [1, 0, 0];
  let az = [0, 0, 1];
  folds.forEach((fold, i) => {
    if (!movesCell(fold, c, r)) return;
    const angle = angles[i];
    if (fold === 'v50' || fold === 'v25') {
      const crease = fold === 'v50' ? 0 : -1;
      const [nx, ny] = rotZ(x - crease, y, angle);
      x = nx + crease;
      y = ny;
      const [ux, uy] = rotZ(up[0], up[1], angle);
      up = [ux, uy, up[2]];
      const [xx, xy] = rotZ(ax[0], ax[1], angle);
      ax = [xx, xy, ax[2]];
      const [zx, zy] = rotZ(az[0], az[1], angle);
      az = [zx, zy, az[2]];
    } else {
      const crease = fold === 'h50' ? 0 : -1;
      const [nz, ny] = rotX(z - crease, y, -angle);
      z = nz + crease;
      y = ny;
      const [uz, uy] = rotX(up[2], up[1], -angle);
      up = [up[0], uy, uz];
      const [xz, xy2] = rotX(ax[2], ax[1], -angle);
      ax = [ax[0], xy2, xz];
      const [zz, zy] = rotX(az[2], az[1], -angle);
      az = [az[0], zy, zz];
    }
  });
  if (up[1] < 0) y += 0.02;
  return { x, y, z, up, ax, az, flipped: up[1] < 0 };
}

export function holeCountAt(unfold, folds) {
  const n = folds.length;
  const opened = Math.min(n, Math.floor(Math.min(1, Math.max(0, unfold)) * n + 1e-6));
  return 2 ** opened;
}
