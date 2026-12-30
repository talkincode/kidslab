export const LEVELS = [
  { ratio: [3, 2], targetTotal: 15, options: [[8, 7], [9, 6], [10, 5]], correct: 1, kind: 'batch' },
  { ratio: [3, 2], targetTotal: 500, options: [[30, 20], [150, 100], [300, 200]], scales: [10, 50, 100], correct: 2, kind: 'scale' },
  { ratio: [2, 3, 5], targetTotal: 100, options: [[25, 25, 50], [20, 30, 50], [20, 40, 40]], correct: 1, kind: 'share' },
];

export function ratioText(values) {
  return values.join(' : ');
}

export function totalOf(values) {
  return values.reduce((sum, value) => sum + value, 0);
}

export function sameRatio(left, right) {
  if (left.length !== right.length || left.length < 2) return false;
  if (left.some((value) => !Number.isInteger(value) || value <= 0)) return false;
  if (right.some((value) => !Number.isInteger(value) || value <= 0)) return false;
  return left.every((value, index) => value * right[0] === right[index] * left[0]);
}

export function shareByRatio(amount, parts) {
  const shares = parts.reduce((sum, value) => sum + value, 0);
  if (!Number.isInteger(amount) || amount <= 0 || shares <= 0 || amount % shares !== 0) return null;
  const one = amount / shares;
  return parts.map((part) => part * one);
}

export function optionIsCorrect(levelIndex, optionIndex) {
  const level = LEVELS[levelIndex];
  const values = level.options[optionIndex];
  if (!values) return false;
  if (level.kind === 'share') {
    const expected = shareByRatio(level.targetTotal, level.ratio);
    return Boolean(expected) && expected.every((value, index) => value === values[index]) && totalOf(values) === level.targetTotal;
  }
  return sameRatio(level.ratio, values) && totalOf(values) === level.targetTotal;
}

export function displayValues(levelIndex, selected) {
  const level = LEVELS[levelIndex];
  if (selected === null || selected === undefined) return level.ratio.slice();
  return level.options[selected].slice();
}
