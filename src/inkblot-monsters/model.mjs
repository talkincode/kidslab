export const AXIS_X = 450;
export const PAPER = { width: 900, height: 460, left: 80, right: 445, top: 55, bottom: 415 };

export function mirrorX(x, axis = AXIS_X) {
  return axis + (axis - x);
}

export function distanceToAxis(x, axis = AXIS_X) {
  return Math.abs(x - axis);
}

export function isLeftHalf(x, y) {
  return x > PAPER.left && x < PAPER.right && y > PAPER.top && y < PAPER.bottom;
}

export function canFold(count) {
  return count >= 3;
}

export function mirrorChoiceMatches(choice, correct) {
  return choice === correct;
}

export function isImpostor(index) {
  return index === 1;
}

export function rotationalOrder(stepDegrees) {
  if (!stepDegrees || 360 % stepDegrees !== 0) return 0;
  return 360 / stepDegrees;
}
