export function parseAngle(value) {
  const raw = String(value).trim();
  if (!/^\d+$/.test(raw)) return null;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed >= 0 && parsed <= 180 ? parsed : null;
}

export function angleKind(value) {
  if (value === 0) return 'zeroAngle';
  if (value < 90) return 'acuteAngle';
  if (value === 90) return 'rightAngle';
  if (value < 180) return 'obtuseAngle';
  return 'straightAngle';
}

export function missPath(holeIndex, hole, shotAngle) {
  const radians = shotAngle * Math.PI / 180;
  let x = hole.tee.x;
  let y = hole.tee.y;
  let dx = Math.cos(radians);
  let dy = -Math.sin(radians);
  const points = [{ x, y }];
  if (holeIndex !== 2 || dx <= 0 || Math.abs(dy) < 0.000001) {
    const candidates = [];
    if (dx > 0) candidates.push((785 - x) / dx);
    if (dx < 0) candidates.push((15 - x) / dx);
    if (dy < 0) candidates.push((18 - y) / dy);
    if (dy > 0) candidates.push((385 - y) / dy);
    const distance = Math.min(...candidates.filter((n) => n > 0));
    points.push({ x: x + dx * distance, y: y + dy * distance });
    return points;
  }
  for (let bounce = 0; bounce < 7 && x < 785; bounce += 1) {
    const wallY = dy < 0 ? 60 : 380;
    const wallDistance = (wallY - y) / dy;
    const edgeDistance = (785 - x) / dx;
    const distance = Math.min(wallDistance, edgeDistance);
    x += dx * distance;
    y += dy * distance;
    points.push({ x, y });
    if (edgeDistance <= wallDistance) break;
    dy *= -1;
  }
  return points;
}
