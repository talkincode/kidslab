/* 七巧板皮影戏 · 纯几何与吸附判定（无 DOM / 无 Three.js） */

export const PIECE_DEFS = [
  { id: 'large-a', shape: 'triangle', size: 1.18, points: [[-0.82, -0.82], [-0.82, 0.82], [0.82, 0.82]] },
  { id: 'large-b', shape: 'triangle', size: 1.18, points: [[-0.82, -0.82], [-0.82, 0.82], [0.82, 0.82]] },
  { id: 'medium', shape: 'triangle', size: 0.91, points: [[-0.76, -0.76], [-0.76, 0.76], [0.76, 0.76]] },
  { id: 'small-a', shape: 'triangle', size: 0.7, points: [[-0.72, -0.72], [-0.72, 0.72], [0.72, 0.72]] },
  { id: 'small-b', shape: 'triangle', size: 0.7, points: [[-0.72, -0.72], [-0.72, 0.72], [0.72, 0.72]] },
  { id: 'square', shape: 'square', size: 0.7, points: [[-0.63, -0.63], [0.63, -0.63], [0.63, 0.63], [-0.63, 0.63]] },
  { id: 'para', shape: 'para', size: 0.82, points: [[-0.9, -0.55], [0.4, -0.55], [0.9, 0.55], [-0.4, 0.55]] },
];

export const TARGETS = [
  [
    [0.35, 0.45, 225, 1], [0.55, 0.45, 315, 1], [0.45, 0.28, 45, 1],
    [0.25, 0.60, 45, 1], [0.65, 0.60, 135, 1], [0.45, 0.50, 45, 1], [0.45, 0.66, 0, 1],
  ],
  [
    [0.43, 0.48, 45, 1], [0.55, 0.53, 225, 1], [0.34, 0.34, 315, 1],
    [0.28, 0.25, 45, 1], [0.34, 0.62, 135, 1], [0.49, 0.66, 0, 1], [0.67, 0.42, 335, -1],
  ],
  [
    [0.48, 0.51, 225, 1], [0.59, 0.47, 45, 1], [0.37, 0.35, 315, 1],
    [0.31, 0.24, 45, 1], [0.66, 0.62, 225, 1], [0.45, 0.65, 0, 1], [0.68, 0.34, 25, 1],
  ],
];

export const COLORS = [0xe07a5f, 0x3d7ea6, 0xe0b03a, 0x3f9b74, 0x8d6bb8, 0xc4454d, 0x3d7ea6];

export function normalizeAngle(angle) {
  return ((angle % 360) + 360) % 360;
}

export function angleDistance(a, b) {
  const difference = Math.abs(normalizeAngle(a) - normalizeAngle(b));
  return Math.min(difference, 360 - difference);
}

export function homePose(index, sceneIndex) {
  const row = index < 4 ? 0 : 1;
  const col = index < 4 ? index : index - 4;
  const count = row === 0 ? 4 : 3;
  return {
    x: -2.7 + col * 1.7 + (row ? 0.85 : 0),
    z: 1.95 + row * 1.35,
    rotation: (index * 45 + sceneIndex * 15) % 360,
    flip: 1,
  };
}

/** 把原来的舞台比例坐标映射到戏台平面。 */
export function targetPose(sceneIndex, index) {
  const scene = TARGETS[Math.min(TARGETS.length - 1, Math.max(0, sceneIndex))];
  const [nx, ny, rotation, flip] = scene[index];
  return {
    x: (nx - 0.46) * 7.4,
    z: (ny - 0.46) * 6.2 - 0.35,
    rotation,
    flip,
  };
}

export function transformedPoints(points, pose, scale) {
  const rotation = pose.rotation * Math.PI / 180;
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  return points.map(([px, py]) => {
    const sx = px * scale * pose.flip;
    const sy = py * scale;
    return [pose.x + sx * cos - sy * sin, pose.z + sx * sin + sy * cos];
  });
}

export function pointInPolygon(x, z, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const [xi, zi] = points[i];
    const [xj, zj] = points[j];
    const intersect = ((zi > z) !== (zj > z))
      && (x < (xj - xi) * (z - zi) / (zj - zi || 0.00001) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

export function snapMatches(piece, target, scale) {
  const distance = Math.hypot(piece.x - target.x, piece.z - target.z);
  const closeEnough = distance <= Math.max(0.55, scale * 0.95);
  const angleMatches = angleDistance(piece.rotation, target.rotation) <= 24;
  const flipMatches = piece.flip === target.flip;
  return closeEnough && angleMatches && flipMatches;
}

export function pieceScale(index) {
  return PIECE_DEFS[index].size * 0.56;
}
