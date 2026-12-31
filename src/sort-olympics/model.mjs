// 排序运动会：相邻比较。左边更高（号码更大）就应该交换，让矮的站到左边。
export const START = [5, 2, 8, 3, 6, 1];
export const LEVELS = [
  { id: 'l1', heights: [5, 2, 8, 3, 6, 1] },
  { id: 'l2', heights: [4, 7, 1, 6, 3, 2] },
  { id: 'l3', heights: [6, 3, 8, 1, 5, 2] },
];

export function isSorted(heights) {
  return heights.every((h, i) => i === 0 || heights[i - 1] <= h);
}

export function compareAdjacent(heights, i) {
  if (i < 0 || i >= heights.length - 1) return { ok: false, reason: 'range' };
  const left = heights[i];
  const right = heights[i + 1];
  return { ok: true, left, right, shouldSwap: left > right, adjacent: true };
}

export function applyDecision(heights, i, doSwap) {
  const cmp = compareAdjacent(heights, i);
  if (!cmp.ok) return { ok: false, heights: heights.slice(), swapped: false };
  const next = heights.slice();
  const correct = doSwap === cmp.shouldSwap;
  if (correct && doSwap) {
    const tmp = next[i];
    next[i] = next[i + 1];
    next[i + 1] = tmp;
  }
  return { ok: correct, heights: next, swapped: correct && doSwap, shouldSwap: cmp.shouldSwap, sorted: isSorted(next) };
}

export function bubblePass(heights) {
  const steps = [];
  const a = heights.slice();
  for (let i = 0; i < a.length - 1; i++) {
    const shouldSwap = a[i] > a[i + 1];
    steps.push({ type: 'compare', i, j: i + 1, shouldSwap });
    if (shouldSwap) {
      const tmp = a[i];
      a[i] = a[i + 1];
      a[i + 1] = tmp;
      steps.push({ type: 'swap', i, j: i + 1 });
    }
  }
  return { steps, heights: a, compares: steps.filter((s) => s.type === 'compare').length, swaps: steps.filter((s) => s.type === 'swap').length };
}

export function nextPair(i, length) {
  const next = i + 1;
  if (next >= length - 1) return { i: 0, wrapped: true };
  return { i: next, wrapped: false };
}
