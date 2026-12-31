// 数据包骑士：拆包编号、分路传送、按编号重组；丢包只重传缺失的那一包。
export const LETTER = ['守', '护', '星', '光'];

export const ROUTES = {
  split: [
    { id: 'north', zh: '北岭驿道', en: 'North Ridge', hours: 5 },
    { id: 'south', zh: '南湾驿道', en: 'South Bay', hours: 6 },
  ],
  shortest: [
    { id: 'valley', zh: '河谷驿道', en: 'Valley', segments: [4, 3], delay: 2 },
    { id: 'windmill', zh: '风车驿道', en: 'Windmill', segments: [3, 4], delay: 0 },
    { id: 'ridge', zh: '山脊驿道', en: 'Ridge', segments: [5, 4], delay: 2 },
  ],
  rescue: [
    { id: 'silver', zh: '银桥主路', en: 'Silver Bridge', hours: 6, brokenAfter: true },
    { id: 'valley', zh: '河谷驿道', en: 'Valley', hours: 9, congested: true },
    { id: 'pine', zh: '松林驿道', en: 'Pinewood', hours: 8 },
  ],
};

export function routeCost(route) {
  const segments = route.segments || [route.hours || 0];
  return segments.reduce((sum, n) => sum + n, 0) + (route.delay || 0);
}

export function shortestIndex(routes = ROUTES.shortest) {
  let best = 0;
  routes.forEach((route, i) => {
    if (routeCost(route) < routeCost(routes[best])) best = i;
  });
  return best;
}

export function splitLetter(whole) {
  if (whole) return { ok: false, reason: 'too-wide', packets: [] };
  return {
    ok: true,
    packets: LETTER.map((glyph, i) => ({ id: i + 1, glyph, route: null })),
  };
}

export function assignRoute(packets, packetId, routeId) {
  return packets.map((packet) => (packet.id === packetId ? { ...packet, route: routeId } : packet));
}

export function dispatchSplit(packets) {
  if (packets.length !== 4) return { ok: false, reason: 'not-split' };
  if (packets.some((packet) => !packet.route)) return { ok: false, reason: 'unassigned' };
  const used = new Set(packets.map((packet) => packet.route));
  if (used.size < 2) return { ok: false, reason: 'crowded' };
  const arrivals = packets
    .map((packet) => ({
      ...packet,
      arriveAt: packet.route === 'north' ? packet.id : packet.id + 0.4,
    }))
    .sort((a, b) => a.arriveAt - b.arriveAt || a.id - b.id);
  // 两条路速度不同：南路稍慢，所以到达顺序不是 1→4。
  const order = packets[0].route && used.has('south')
    ? [...packets].sort((a, b) => {
      const ta = (a.route === 'south' ? 1.5 : 0) + a.id * 0.2;
      const tb = (b.route === 'south' ? 1.5 : 0) + b.id * 0.2;
      return tb - ta;
    })
    : arrivals;
  return { ok: true, arrival: order.map((packet) => packet.id), assembled: reassemble(packets) };
}

export function reassemble(packets) {
  return [...packets].sort((a, b) => a.id - b.id).map((packet) => packet.glyph).join('');
}

export function chooseShortest(routeIndex) {
  const route = ROUTES.shortest[routeIndex];
  if (!route) return { ok: false, reason: 'none' };
  const cost = routeCost(route);
  const best = routeCost(ROUTES.shortest[shortestIndex()]);
  if (cost !== best) return { ok: false, reason: 'not-fastest', cost };
  return { ok: true, cost, formula: route.segments.join(' + ') + (route.delay ? ' + ' + route.delay : '') + ' = ' + cost };
}

export function startRescue(routeId) {
  if (routeId !== 'silver') return { ok: false, reason: 'not-main' };
  return {
    ok: true,
    delivered: [1, 2],
    missing: [3, 4],
    lost: [3],
    bridgeDown: true,
  };
}

export function rerouteMissing(routeId, missing = [3, 4]) {
  if (routeId === 'silver') return { ok: false, reason: 'bridge-down' };
  if (routeId === 'valley') return { ok: false, reason: 'congested' };
  if (routeId !== 'pine') return { ok: false, reason: 'unknown' };
  return { ok: true, delivered: [1, 2, 3, 4], retransmitted: missing.includes(3) ? [3] : [], assembled: LETTER.join('') };
}

export function missingAfterLoss(delivered, expected = [1, 2, 3, 4]) {
  return expected.filter((id) => !delivered.includes(id));
}
