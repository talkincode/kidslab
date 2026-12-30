// 图形裁缝铺：平行四边形、三角形、梯形的割补与面积。
export const MISSIONS = [
  { kind: 'parallelogram', base: 8, height: 5, answer: 40, defaultGuess: 30, min: 10, max: 80 },
  { kind: 'triangle', base: 8, height: 6, answer: 24, defaultGuess: 48, min: 8, max: 60 },
  { kind: 'trapezoid', top: 6, bottom: 10, height: 4, answer: 32, defaultGuess: 40, min: 10, max: 70 },
];

export function parallelogramArea(base, height) {
  return base * height;
}

export function triangleArea(base, height) {
  return (base * height) / 2;
}

export function trapezoidArea(top, bottom, height) {
  return ((top + bottom) / 2) * height;
}

export function answerFor(index) {
  const m = MISSIONS[index];
  if (m.kind === 'parallelogram') return parallelogramArea(m.base, m.height);
  if (m.kind === 'triangle') return triangleArea(m.base, m.height);
  return trapezoidArea(m.top, m.bottom, m.height);
}

export function formatLength(value) {
  return value + ' cm';
}

export function formatArea(value) {
  return value + ' cm²';
}

export function quoteResult(guess, answer) {
  if (guess === answer) return 'correct';
  return guess < answer ? 'wrong-low' : 'wrong-high';
}
