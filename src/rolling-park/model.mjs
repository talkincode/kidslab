export const PI = Math.PI;
export const GUESS_MIN = 2.9;
export const GUESS_MAX = 3.3;
export function diameterOf(radius) { return radius * 2; }
export function circumference(diameter) { return PI * diameter; }
export function ratio(circumferenceValue, diameter) { return circumferenceValue / diameter; }
export function acceptGuess(value) {
  const v = Number(String(value).trim().replace(',', '.'));
  return Number.isFinite(v) && v >= GUESS_MIN && v <= GUESS_MAX;
}
export function forwardDistance(diameter, laps) { return diameter * PI * laps; }
export function reverseDiameter(distance, laps) { return distance / (PI * laps); }
export function judgeForward(answer, diameter, laps) {
  return Math.abs(Number(answer) - forwardDistance(diameter, laps)) <= 0.35;
}
export function judgeReverse(choice, distance, laps) {
  return Math.abs(Number(choice) - reverseDiameter(distance, laps)) <= 0.15;
}
