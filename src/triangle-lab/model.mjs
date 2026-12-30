// 三角形实验室：内角和、三边关系、斜撑稳定性。
export const STICK_SETS = [
  { lengths: [2, 3, 7], unit: 'cm' },
  { lengths: [4, 5, 6], unit: 'cm' },
  { lengths: [3, 3, 6], unit: 'cm' },
];

export const TRIANGLES = [
  [{ x: -1.6, z: 0.7 }, { x: 0.1, z: -1.15 }, { x: 1.7, z: 0.75 }],
  [{ x: -1.8, z: 0.55 }, { x: -0.7, z: -1.2 }, { x: 1.8, z: 0.8 }],
  [{ x: -1.7, z: 0.8 }, { x: 0.9, z: -1.1 }, { x: 1.75, z: 0.7 }],
];

export function interiorAngles(vertices) {
  const raw = vertices.map((point, index) => {
    const previous = vertices[(index + 2) % 3];
    const next = vertices[(index + 1) % 3];
    const ax = previous.x - point.x;
    const ay = previous.z - point.z;
    const bx = next.x - point.x;
    const by = next.z - point.z;
    const cosine = (ax * bx + ay * by) / (Math.hypot(ax, ay) * Math.hypot(bx, by));
    return Math.acos(Math.max(-1, Math.min(1, cosine))) * 180 / Math.PI;
  });
  const rounded = raw.map((angle) => Math.round(angle));
  rounded[2] = 180 - rounded[0] - rounded[1];
  return rounded;
}

export function angleSum(angles) {
  return angles.reduce((sum, angle) => sum + angle, 0);
}

export function formatDegree(value) {
  return value + '°';
}

export function formatLength(value, unit = 'cm') {
  return value + ' ' + unit;
}

export function sortedSides(lengths) {
  return [...lengths].sort((a, b) => a - b);
}

export function canFormTriangle(lengths) {
  const [a, b, c] = sortedSides(lengths);
  return a > 0 && b > 0 && c > 0 && a + b > c;
}

export function sideRelation(lengths) {
  const [a, b, c] = sortedSides(lengths);
  if (a + b > c) return '>';
  if (a + b === c) return '=';
  return '<';
}

export function stickAnswer(lengths) {
  return canFormTriangle(lengths);
}
