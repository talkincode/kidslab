export const MINUS = '−';

export const MISSIONS = [
  { mode: 'move', start: -3, target: 5, min: -10, max: 10 },
  { mode: 'answer', start: -7, target: -2, options: [-2, -7], correct: 0, min: -10, max: 10 },
  { mode: 'answer', start: 7, target: -5, options: [-5, 5, 19], correct: 0, min: -10, max: 10 },
];

export function formatInt(value) {
  if (value > 0) return '+' + value;
  if (value < 0) return MINUS + Math.abs(value);
  return '0';
}

export function clampMove(position, step, min, max) {
  const next = position + step;
  if (next < min) return min;
  if (next > max) return max;
  return next;
}

export function changeBetween(from, to) {
  return to - from;
}

export function compareInts(a, b) {
  if (a > b) return 1;
  if (a < b) return -1;
  return 0;
}

export function addSigned(start, delta) {
  return start + delta;
}

export function ledgerAfterSpend(balance, spend) {
  return addSigned(balance, -spend);
}
