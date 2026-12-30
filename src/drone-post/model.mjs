export const WAYPOINTS = [[3, 0], [3, 4], [6, 4], [6, 7], [9, 7], [9, 9], [6, 0], [9, 4], [3, 7]];
export const ROUTES = [
  { code: 'A', cm: 6, metersPerCm: 500 },
  { code: 'B', cm: 4, metersPerCm: 600 },
  { code: 'C', cm: 5, metersPerCm: 800 },
];

export function formatCoord(value) {
  return String(value);
}

export function formatSigned(value) {
  if (value > 0) return '+' + value;
  if (value < 0) return '−' + Math.abs(value);
  return '0';
}

export function formatPair(pair, signed = false) {
  const fmt = signed ? formatSigned : formatCoord;
  return '(' + fmt(pair[0]) + ', ' + fmt(pair[1]) + ')';
}

export function arrival(command, wind) {
  return [command[0] + wind[0], command[1] + wind[1]];
}

export function commandForTarget(target, wind) {
  return [target[0] - wind[0], target[1] - wind[1]];
}

export function routeMeters(route) {
  return route.cm * route.metersPerCm;
}

export function metersToKm(meters) {
  return meters / 1000;
}

export function axisAligned(a, b) {
  return a[0] === b[0] || a[1] === b[1];
}

export function routeIsStreetPath(indices) {
  if (indices.length !== 6) return false;
  let prev = [0, 0];
  for (const index of indices) {
    const next = WAYPOINTS[index];
    if (!next || !axisAligned(prev, next)) return false;
    prev = next;
  }
  return true;
}
