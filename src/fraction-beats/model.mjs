export const MEASURE = 8;
export const BEAT_UNITS = { half: 4, quarter: 2, eighth: 1 };

export function totalUnits(beats) {
  return beats.reduce((sum, units) => sum + units, 0);
}

export function canAdd(beats, units) {
  return totalUnits(beats) + units <= MEASURE;
}

export function fillsMeasure(beats) {
  return totalUnits(beats) === MEASURE;
}

export function equalsQuarterByTwoEighths(beats) {
  return beats.length === 2 && beats.every((units) => units === 1);
}

export function matchesDanceOrder(beats) {
  const order = [2, 1, 1, 4];
  return beats.length === 4 && beats.every((units, index) => units === order[index]);
}

export function fractionLabel(units) {
  if (units === 0) return '0';
  if (units === 8) return '1';
  if (units === 4) return '1/2';
  if (units === 2) return '1/4';
  if (units === 1) return '1/8';
  if (units === 6) return '3/4';
  return units + '/8';
}
