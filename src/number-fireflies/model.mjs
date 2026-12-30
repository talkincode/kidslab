/* 数字萤火虫 · 加法分解与圈选判定（无 DOM / 无 Three.js） */
export function neededSum(level) {
  if (level.type === 'sub') return level.start - level.result;
  return level.target;
}

export function sumOf(nums) {
  return nums.reduce((a, n) => a + n, 0);
}

export function isMakeTen(nums) {
  return nums.length === 2 && sumOf(nums) === 10;
}

export function pointInPoly(p, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    const cross = ((a.z > p.z) !== (b.z > p.z))
      && (p.x < (b.x - a.x) * (p.z - a.z) / ((b.z - a.z) || 1) + a.x);
    if (cross) inside = !inside;
  }
  return inside;
}

export function judgeCatch(nums, target) {
  const sum = sumOf(nums);
  return { sum, ok: nums.length > 0 && sum === target, makeTen: isMakeTen(nums) && sum === target };
}
