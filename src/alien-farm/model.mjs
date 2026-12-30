// 外星农场：三脚独眼兽与四脚双眼兽的数量关系。
export const MISSIONS = [
  { creatures: 12, eyes: null, legs: 43 },
  { creatures: 14, eyes: null, legs: 48 },
  { creatures: null, eyes: 20, legs: 48 },
];

export function totals(tri, quad) {
  return {
    creatures: tri + quad,
    eyes: tri + 2 * quad,
    legs: 3 * tri + 4 * quad,
  };
}

export function assumedTripodLegs(count) {
  return 3 * count;
}

export function quadpodsFromAssumption(count, legs) {
  return legs - assumedTripodLegs(count);
}

export function solveEyesAndLegs(eyes, legs) {
  // tri + 2 quad = eyes, 3 tri + 4 quad = legs
  const quad = (3 * eyes - legs) / 2;
  const tri = eyes - 2 * quad;
  return { tri, quad };
}
