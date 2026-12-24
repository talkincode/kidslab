import assert from 'node:assert/strict';
import test from 'node:test';

import {
  AU_KM,
  BELT,
  DEFAULT_SPEED,
  EARTH_TRUE_RADIUS,
  EARTH_VIEW_RADIUS,
  J2000_MS,
  NOTEBOOK_GOAL,
  PLANETS,
  PLANET_IDS,
  SPEEDS,
  SUN,
  SUN_VIEW_RADIUS,
  advanceDays,
  dateFromDays,
  daysPerSecond,
  daysSinceJ2000,
  displayRadius,
  distanceKm,
  isPlanet,
  keplerPeriodDays,
  keplerPeriodYears,
  meanLongitude,
  meanMotionDegPerDay,
  notebookDone,
  notebookProgress,
  observationPrompts,
  orbitPosition,
  orbitRadius,
  periodLabel,
  planetById,
  restoreNotebook,
  restoreSettings,
  rotationLabel,
  sizeVsEarth,
  snapSpeed,
  sunVsEarth,
  visitPlanet,
  visualSpinRate,
  wrapDeg,
} from '../../src/solar-explorer/model.mjs';

const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, (msg ?? '') + ' ' + a + ' ≉ ' + b);

test('八大行星按离太阳由近到远排列，数据完整且为正', () => {
  assert.deepEqual(PLANET_IDS, ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']);
  for (let i = 1; i < PLANETS.length; i += 1) assert.ok(PLANETS[i].a > PLANETS[i - 1].a);
  for (const p of PLANETS) {
    for (const k of ['a', 'diameterKm', 'periodDays', 'speedKms']) assert.ok(Number.isFinite(p[k]) && p[k] > 0, p.id + '.' + k);
    assert.ok(Number.isInteger(p.moons) && p.moons >= 0);
    assert.ok(p.tiltDeg >= 0 && p.tiltDeg <= 180);
    assert.ok(Object.isFrozen(p));
  }
  assert.ok(Object.isFrozen(PLANETS));
});

test('事实表关键数值（NSSDCA）', () => {
  assert.equal(planetById('earth').diameterKm, 12756);
  assert.equal(planetById('jupiter').diameterKm, 142984);
  assert.equal(planetById('saturn').moons, 274);
  assert.equal(planetById('jupiter').moons, 95);
  assert.equal(planetById('venus').rotationHours < 0, true, '金星逆向自转');
  assert.equal(planetById('uranus').rotationHours < 0, true, '天王星逆向自转');
  assert.equal(planetById('uranus').tiltDeg, 97.8);
  assert.equal(planetById('venus').tempC, 464);
  assert.ok(planetById('venus').tempC > planetById('mercury').tempC, '金星比水星更热');
  close(sizeVsEarth('jupiter'), 11.21, 0.01);
  close(sunVsEarth(), 109.1, 0.2);
  assert.equal(SUN.diameterKm, 1391400);
});

test('开普勒第三定律：T = a^1.5，地球 1 年', () => {
  assert.equal(keplerPeriodYears(1), 1);
  close(keplerPeriodYears(4), 8, 1e-12);
  close(keplerPeriodYears(9) ** 2, 9 ** 3, 1e-9, 'T² = a³');
  close(keplerPeriodDays(1), 365.25, 1e-9);
});

test('开普勒周期与事实表公转周期误差 < 1%', () => {
  for (const p of PLANETS) {
    const err = Math.abs(keplerPeriodDays(p.a) - p.periodDays) / p.periodDays;
    assert.ok(err < 0.01, p.id + ' 误差 ' + (err * 100).toFixed(2) + '%');
  }
});

test('离太阳越远：周期越长、角速度越慢、轨道速度越小', () => {
  for (let i = 1; i < PLANETS.length; i += 1) {
    const inner = PLANETS[i - 1];
    const outer = PLANETS[i];
    assert.ok(keplerPeriodDays(outer.a) > keplerPeriodDays(inner.a));
    assert.ok(meanMotionDegPerDay(outer.a) < meanMotionDegPerDay(inner.a));
    assert.ok(outer.speedKms < inner.speedKms);
  }
  close(meanMotionDegPerDay(1) * 365.25, 360, 1e-9);
});

test('非法半长轴被拒绝', () => {
  for (const bad of [0, -1, NaN, Infinity, 'x']) assert.throws(() => keplerPeriodYears(bad), RangeError);
  assert.throws(() => orbitRadius(0), RangeError);
  assert.throws(() => meanLongitude('pluto', 0), RangeError);
  assert.throws(() => meanLongitude('earth', NaN), RangeError);
  assert.throws(() => displayRadius('pluto'), RangeError);
});

test('平黄经：J2000 时等于 L0，一个开普勒周期后回到原处', () => {
  for (const p of PLANETS) {
    close(meanLongitude(p.id, 0), wrapDeg(p.L0), 1e-9, p.id);
    close(meanLongitude(p.id, keplerPeriodDays(p.a)), wrapDeg(p.L0), 1e-6, p.id + ' 一圈');
    const half = meanLongitude(p.id, keplerPeriodDays(p.a) / 2);
    close(wrapDeg(half - p.L0), 180, 1e-6, p.id + ' 半圈');
  }
  assert.equal(wrapDeg(-30), 330);
  assert.equal(wrapDeg(725), 5);
});

test('日期换算与 J2000 互逆', () => {
  assert.equal(daysSinceJ2000(J2000_MS), 0);
  assert.equal(dateFromDays(0).toISOString(), '2000-01-01T12:00:00.000Z');
  const d = 9480.25;
  close(daysSinceJ2000(dateFromDays(d).getTime()), d, 1e-6);
});

test('时间档位：暂停/慢/正常/飞快，吸附与 deltaTime 推进', () => {
  assert.deepEqual(SPEEDS.map((s) => s.id), ['pause', 'slow', 'normal', 'fast']);
  assert.equal(daysPerSecond(0), 0);
  assert.equal(snapSpeed(2.4), 2);
  assert.equal(snapSpeed(-5), 0);
  assert.equal(snapSpeed(99), 3);
  assert.equal(snapSpeed('abc'), DEFAULT_SPEED);
  assert.equal(advanceDays(100, 1, 0), 100, '暂停不走');
  assert.equal(advanceDays(100, 0.1, 2), 102);
  assert.equal(advanceDays(0, 10, 3), 0.25 * 100, '卡顿时 dt 被夹住，行星不瞬移');
  assert.equal(advanceDays(5, -1, 3), 5, '负 dt 不倒退');
  assert.equal(advanceDays(5, NaN, 3), 5);
});

test('同一档位下各行星角速度之比等于真实角速度之比', () => {
  const dt = 0.1;
  const days = advanceDays(0, dt, 2) - 0;
  const dE = wrapDeg(meanLongitude('earth', days) - meanLongitude('earth', 0));
  const dJ = wrapDeg(meanLongitude('jupiter', days) - meanLongitude('jupiter', 0));
  close(dE / dJ, keplerPeriodYears(planetById('jupiter').a), 1e-6);
});

test('距离映射单调且留出太阳与小行星带的位置', () => {
  let prev = SUN_VIEW_RADIUS * 2;
  for (const p of PLANETS) {
    const r = orbitRadius(p.a);
    assert.ok(r > prev, p.id);
    prev = r;
  }
  assert.ok(orbitRadius(BELT.inner) > orbitRadius(planetById('mars').a));
  assert.ok(orbitRadius(BELT.outer) < orbitRadius(planetById('jupiter').a));
  const o = orbitPosition('earth', 1234);
  close(Math.hypot(o.x, o.z), orbitRadius(1), 1e-9);
});

test('大小比例：真实模式严格按直径比，观赏模式保序但压缩', () => {
  close(displayRadius('earth', 'true'), EARTH_TRUE_RADIUS, 1e-12);
  close(displayRadius('earth', 'view'), EARTH_VIEW_RADIUS, 1e-12);
  for (const p of PLANETS) {
    close(displayRadius(p.id, 'true') / displayRadius('earth', 'true'), p.diameterKm / 12756, 1e-9, p.id);
  }
  close(displayRadius('jupiter', 'true') / displayRadius('earth', 'true'), 11.21, 0.01);
  assert.ok(displayRadius('jupiter', 'view') / displayRadius('earth', 'view') < 5, '观赏比例压缩差距');
  const order = (mode) => [...PLANET_IDS].sort((a, b) => displayRadius(a, mode) - displayRadius(b, mode)).join();
  assert.equal(order('view'), order('true'), '两种模式大小次序一致');
  // 真实大小下巨行星（含土星光环）也不会撞上相邻轨道
  const sat = planetById('saturn');
  assert.ok(displayRadius('saturn', 'true') * 2.3 + displayRadius('jupiter', 'true') < orbitRadius(sat.a) - orbitRadius(planetById('jupiter').a));
});

test('自转屏幕速度：暂停为 0，逆行星为负，快慢次序保留', () => {
  for (const id of PLANET_IDS) assert.equal(visualSpinRate(id, 0), 0);
  assert.ok(visualSpinRate('venus', 2) < 0);
  assert.ok(visualSpinRate('uranus', 2) < 0);
  assert.ok(visualSpinRate('jupiter', 2) > visualSpinRate('earth', 2));
  assert.ok(visualSpinRate('earth', 2) > Math.abs(visualSpinRate('mercury', 2)));
  assert.ok(visualSpinRate('earth', 3) > visualSpinRate('earth', 1));
  assert.equal(visualSpinRate('pluto', 2), 0);
});

test('格式化：周期与自转标签', () => {
  assert.deepEqual(periodLabel(88), { value: 88, unit: 'day' });
  assert.deepEqual(periodLabel(4331), { value: 11.9, unit: 'year' });
  assert.equal(periodLabel(0), null);
  assert.deepEqual(rotationLabel(-5832.5), { value: 243, unit: 'day', retro: true });
  assert.deepEqual(rotationLabel(9.9), { value: 9.9, unit: 'hour', retro: false });
  close(distanceKm('earth'), AU_KM, 1e-6);
});

test('探索记录本：去重、拒绝非法、不可变、3 颗解锁', () => {
  let list = [];
  let r = visitPlanet(list, 'earth');
  assert.equal(r.added, true);
  assert.deepEqual(list, [], '不修改原数组');
  list = r.list;
  r = visitPlanet(list, 'earth');
  assert.equal(r.added, false, '重复不计');
  r = visitPlanet(list, 'pluto');
  assert.equal(r.added, false, '非法 id 不计');
  r = visitPlanet(list, 'sun');
  assert.equal(r.added, false, '太阳不计入行星记录本');
  assert.equal(notebookDone(list), false);
  assert.deepEqual(observationPrompts(list), []);
  list = visitPlanet(list, 'jupiter').list;
  assert.equal(notebookProgress(list), 2);
  list = visitPlanet(list, 'mercury').list;
  assert.equal(NOTEBOOK_GOAL, 3);
  assert.equal(notebookDone(list), true);
  assert.equal(notebookProgress(visitPlanet(list, 'mars').list), 3, '进度封顶');
  const prompts = observationPrompts(list);
  assert.deepEqual(prompts.map((p) => p.key), ['speed', 'size', 'tilt']);
  assert.equal(prompts[0].near, 'mercury');
  assert.equal(prompts[0].far, 'jupiter');
  close(prompts[0].ratio, Math.round((keplerPeriodYears(5.20289) / keplerPeriodYears(0.3871)) * 10) / 10, 1e-9);
  assert.equal(prompts[1].big, 'jupiter');
  assert.equal(prompts[1].ratio, 11.2);
  assert.equal(prompts[2].id, 'earth', '三者中自转轴最接近“躺倒”的是地球');
  assert.equal(observationPrompts(['uranus', 'earth', 'venus'])[2].id, 'uranus');
});

test('记录本恢复：坏数据容错', () => {
  assert.deepEqual(restoreNotebook(null), []);
  assert.deepEqual(restoreNotebook('not json'), []);
  assert.deepEqual(restoreNotebook('["mars","mars","pluto",3,"venus"]'), ['mars', 'venus']);
  assert.deepEqual(restoreNotebook({ a: 1 }), []);
  assert.equal(isPlanet('earth'), true);
  assert.equal(isPlanet('moon'), false);
});

test('设置恢复：默认值与非法值回退', () => {
  assert.deepEqual(restoreSettings(null), { speed: DEFAULT_SPEED, scale: 'view', orbits: true, labels: true, frame: 'helio', tilt: 1, ecliptic: false, bary: false });
  assert.deepEqual(restoreSettings({ speed: 9, scale: 'huge', orbits: false, labels: 0 }), { speed: 3, scale: 'view', orbits: false, labels: true, frame: 'helio', tilt: 1, ecliptic: false, bary: false });
  assert.deepEqual(restoreSettings({ speed: 0, scale: 'true' }), { speed: 0, scale: 'true', orbits: true, labels: true, frame: 'helio', tilt: 1, ecliptic: false, bary: false });
  assert.deepEqual(restoreSettings({ frame: 'galaxy', tilt: 3, ecliptic: true, bary: true }), { speed: DEFAULT_SPEED, scale: 'view', orbits: true, labels: true, frame: 'galaxy', tilt: 3, ecliptic: true, bary: true });
  assert.equal(restoreSettings({ frame: 'warp', tilt: 7 }).frame, 'helio');
  assert.equal(restoreSettings({ frame: 'warp', tilt: 7 }).tilt, 1);
});

// ------------------------------------------------------------ orbital inclination, eccentricity, barycenter, galactic helices
import {
  GALACTIC_TILT_DEG,
  GALAXY_UNITS_PER_DAY,
  ORBIT_ELEMENTS,
  SUN_RADIUS_AU,
  barycenterFromSunAU,
  elementsOf,
  galaxyTravel,
  helioEclipticAU,
  maxEclipticHeightAU,
  orbitEllipsePoints,
  planetGalaxyPosition,
  planetHelio,
  solveKepler,
  sunGalaxyPosition,
  sunWobbleScene,
  tiltToGalactic,
} from '../../src/solar-explorer/model.mjs';

test('轨道根数：JPL 倾角、升交点黄经与偏心率', () => {
  const want = { mercury: 7.005, venus: 3.395, earth: 0, mars: 1.850, jupiter: 1.304, saturn: 2.486, uranus: 0.773, neptune: 1.770 };
  for (const [id, inc] of Object.entries(want)) close(elementsOf(id).inc, inc, 0.001, id);
  close(elementsOf('mercury').node, 48.331, 0.001);
  close(elementsOf('mercury').ecc, 0.2056, 0.0001);
  assert.equal(elementsOf('pluto'), null);
  assert.ok(Object.isFrozen(ORBIT_ELEMENTS));
});

test('开普勒方程：E − e·sin E = M', () => {
  for (const e of [0, 0.0167, 0.2056]) {
    for (let M = -3; M <= 3; M += 0.37) close(solveKepler(M, e) - e * Math.sin(solveKepler(M, e)), M, 1e-10);
  }
});

test('倾角：行星离黄道面的最大高度 ≈ a·sin I，地球恒为 0', () => {
  for (const p of PLANETS) {
    const el = elementsOf(p.id);
    const h = maxEclipticHeightAU(p.id, 1);
    if (p.id === 'earth') { assert.equal(h, 0); continue; }
    const expect = p.a * Math.sin((el.inc * Math.PI) / 180);
    // the farthest point from the Sun is a(1+e), so the peak height lies between a(1−e)·sin I and a(1+e)·sin I
    assert.ok(h <= expect * (1 + el.ecc) + 1e-9 && h >= expect * (1 - el.ecc) - 1e-9, p.id + ' ' + h + ' vs ' + expect);
  }
  // 3× teaching boost raises heights, never changes the in-plane radius ordering
  assert.ok(maxEclipticHeightAU('mercury', 3) > 2.8 * maxEclipticHeightAU('mercury', 1));
  // Mercury is the most inclined planet
  const incs = PLANETS.map((p) => elementsOf(p.id).inc);
  assert.equal(Math.max(...incs), elementsOf('mercury').inc);
});

test('日心距在近日点 a(1−e) 与远日点 a(1+e) 之间，且回到一个周期后位置复原', () => {
  for (const p of PLANETS) {
    let mn = Infinity; let mx = 0;
    const T = keplerPeriodDays(p.a);
    for (let i = 0; i < 400; i += 1) {
      const r = helioEclipticAU(p.id, (i / 400) * T).r;
      mn = Math.min(mn, r); mx = Math.max(mx, r);
    }
    assert.ok(mn >= p.a * (1 - elementsOf(p.id).ecc) - 1e-6 && mn <= p.a * (1 - elementsOf(p.id).ecc) + 2e-3, p.id);
    assert.ok(mx <= p.a * (1 + elementsOf(p.id).ecc) + 1e-6 && mx >= p.a * (1 + elementsOf(p.id).ecc) - 2e-3, p.id);
    const a = helioEclipticAU(p.id, 123);
    const b = helioEclipticAU(p.id, 123 + T);
    close(a.x, b.x, 1e-6); close(a.y, b.y, 1e-6); close(a.z, b.z, 1e-6);
  }
  assert.throws(() => helioEclipticAU('pluto', 0), RangeError);
  assert.throws(() => helioEclipticAU('mars', NaN), RangeError);
});

test('场景坐标：行星位于自己的椭圆轨道上，黄道面上方为 +y', () => {
  for (const p of PLANETS) {
    const pts = orbitEllipsePoints(p.id, 1, 720);
    assert.equal(pts.length, 720);
    const q = planetHelio(p.id, 4321, 1);
    const best = Math.min(...pts.map((o) => Math.hypot(o.x - q.x, o.y - q.y, o.z - q.z)));
    assert.ok(best < orbitRadius(p.a) * 0.01, p.id + ' off orbit by ' + best);
  }
  const m = planetHelio('mercury', 0, 1);
  close(m.y, m.heightAU * (orbitRadius(0.38710) / 0.38710), 1e-9);
});

test('太阳系质心：离太阳约 0.01–2.2 个太阳半径，主要由木星和土星决定', () => {
  let mn = Infinity; let mx = 0;
  for (let d = 0; d < 365.25 * 40; d += 20) {
    const b = barycenterFromSunAU(d);
    mn = Math.min(mn, b.rSun); mx = Math.max(mx, b.rSun);
  }
  assert.ok(mn < 0.3, 'min ' + mn);
  assert.ok(mx > 1.0 && mx < 2.3, 'max ' + mx);
  // the Sun centre is on the opposite side of the barycenter
  const b = barycenterFromSunAU(500);
  const w = sunWobbleScene(500);
  assert.ok(b.x * -w.x >= 0);
  close(Math.hypot(w.x, w.y, w.z) / (SUN_VIEW_RADIUS), b.rSun, 1e-9);
  assert.ok(SUN_RADIUS_AU > 0.0046 && SUN_RADIUS_AU < 0.0047);
});

test('银河前进：太阳沿 +x 匀速前进，行星到太阳的距离保持不变，轨迹是螺旋', () => {
  assert.equal(GALACTIC_TILT_DEG, 60);
  close(galaxyTravel(100, 0), 100 * GALAXY_UNITS_PER_DAY, 1e-12);
  const s0 = sunGalaxyPosition(0, 0, 1, false);
  const s1 = sunGalaxyPosition(1000, 0, 1, false);
  close(s1.x - s0.x, 1000 * GALAXY_UNITS_PER_DAY, 1e-9);
  close(s1.y, 0, 1e-12);
  for (const d of [0, 300, 900]) {
    const sp = sunGalaxyPosition(d, 0, 1, true);
    const pp = planetGalaxyPosition('earth', d, 0, 1, true);
    const h = planetHelio('earth', d, 1);
    close(Math.hypot(pp.x - sp.x, pp.y - sp.y, pp.z - sp.z), Math.hypot(h.x, h.y, h.z), 1e-6);
  }
  // tilt: the ecliptic normal (+y) tips toward −x by 60°, so the flight path meets the ecliptic at 60°
  const n = tiltToGalactic({ x: 0, y: 1, z: 0 });
  close(n.x, -Math.sin(Math.PI / 3), 1e-12);
  close(n.y, Math.cos(Math.PI / 3), 1e-12);
  // a planet returns to the same offset from the Sun after one period, but is displaced forward
  const T = keplerPeriodDays(planetById('earth').a);
  const a = planetGalaxyPosition('earth', 50, 0, 1, false);
  const b = planetGalaxyPosition('earth', 50 + T, 0, 1, false);
  const sa = sunGalaxyPosition(50, 0, 1, false);
  const sb = sunGalaxyPosition(50 + T, 0, 1, false);
  close(a.x - sa.x, b.x - sb.x, 1e-6);
  close(a.y - sa.y, b.y - sb.y, 1e-6);
  assert.ok(sb.x - sa.x > 100);
  assert.throws(() => planetGalaxyPosition('pluto', 0, 0), RangeError);
});
