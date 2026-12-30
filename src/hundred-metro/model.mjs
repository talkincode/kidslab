export const rowOf = (n) => Math.floor((n - 1) / 10);
export const colOf = (n) => (n - 1) % 10;
export function minSteps(a, b) { return Math.abs(rowOf(a) - rowOf(b)) + Math.abs(colOf(a) - colOf(b)); }
export function validMove(from, delta) {
  if (delta === -10) return from > 10;
  if (delta === 10) return from <= 90;
  if (delta === -1) return colOf(from) > 0;
  if (delta === 1) return colOf(from) < 9;
  return false;
}
export function starsFor(steps, shortest) {
  if (steps === shortest) return 3;
  if (steps <= shortest + 2) return 2;
  return 1;
}
