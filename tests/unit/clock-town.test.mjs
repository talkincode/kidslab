import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MINUTES_PER_DAY,
  SECONDS_PER_DAY,
  TOWN_ORDERS,
  ELAPSED_CHALLENGES,
  wrapDayMinutes,
  wrapDaySeconds,
  addMinutesToSeconds,
  decomposeTime,
  formatDigital,
  formatSpokenTime,
  computeHandAngles,
  computeGearAngles,
  computeElapsed,
  computeSkyState,
  evaluateTimeMatch,
} from '../../src/clock-town/model.mjs';

test('wrapDayMinutes & wrapDaySeconds normalize negative and overflow values', () => {
  assert.equal(wrapDayMinutes(0), 0);
  assert.equal(wrapDayMinutes(1440), 0);
  assert.equal(wrapDayMinutes(-15), 1425);
  assert.equal(wrapDaySeconds(SECONDS_PER_DAY + 45), 45);
  assert.equal(wrapDaySeconds(-60), SECONDS_PER_DAY - 60);
});

test('decomposeTime and formatDigital handle 12h/24h & AM/PM accurately', () => {
  const morning = decomposeTime(7 * 3600 + 5 * 60 + 9);
  assert.equal(morning.hour24, 7);
  assert.equal(morning.hour12, 7);
  assert.equal(morning.minute, 5);
  assert.equal(morning.second, 9);
  assert.equal(morning.period, 'AM');
  assert.equal(morning.phase, 'dawn');
  assert.equal(formatDigital(morning.totalSeconds, { is24h: true, showSeconds: true }), '07:05:09');
  assert.equal(formatDigital(morning.totalSeconds, { is24h: false, lang: 'en' }), '7:05 AM');
  assert.equal(formatDigital(morning.totalSeconds, { is24h: false, lang: 'zh' }), '上午 7:05');

  const midnight = decomposeTime(0);
  assert.equal(midnight.hour12, 12);
  assert.equal(midnight.period, 'AM');

  const evening = decomposeTime(18 * 3600 + 45 * 60);
  assert.equal(evening.hour24, 18);
  assert.equal(evening.hour12, 6);
  assert.equal(evening.period, 'PM');
  assert.equal(evening.phase, 'evening');
  assert.equal(formatSpokenTime(evening.totalSeconds, 'zh'), '晚上 6 点 45 分');
  assert.equal(formatSpokenTime(evening.totalSeconds, 'en'), 'Quarter to 7 PM');
});

test('computeHandAngles enforces exact 1:12 hour-minute and 1:60 minute-second linkage', () => {
  const at3 = computeHandAngles(3 * 3600);
  assert.ok(Math.abs(at3.hourDeg - 90) < 1e-6);
  assert.ok(Math.abs(at3.minuteDeg - 0) < 1e-6);

  const at330 = computeHandAngles(3 * 3600 + 30 * 60);
  assert.ok(Math.abs(at330.minuteDeg - 180) < 1e-6);
  assert.ok(Math.abs(at330.hourDeg - 105) < 1e-6); // 90 + 15 deg

  // Advancing 1 full hour moves minute hand 360 deg and hour hand 30 deg
  const t0 = computeHandAngles(6 * 3600);
  const t1 = computeHandAngles(7 * 3600);
  assert.ok(Math.abs((t1.hourDeg - t0.hourDeg) - 30) < 1e-6);
});

test('computeGearAngles preserves 1:12 motion-works ratio and counter-rotating motion wheel', () => {
  const g = computeGearAngles(3600); // exactly 1 hour
  assert.ok(Math.abs(g.centerWheelAngle - Math.PI * 2) < 1e-6);
  assert.ok(Math.abs(g.hourWheelAngle - (Math.PI * 2) / 12) < 1e-6);
  assert.ok(Math.abs(g.motionWheelAngle - -(Math.PI * 2) / 3) < 1e-6);
  assert.ok(Math.abs(g.escapeWheelAngle - Math.PI * 2 * 60) < 1e-6);
  assert.equal(g.minuteToHourRatio, 12);
  assert.equal(g.secondToMinuteRatio, 60);
});

test('computeElapsed calculates forward elapsed minutes & sector sweep', () => {
  const e1 = computeElapsed(480, 510); // 08:00 -> 08:30
  assert.equal(e1.elapsedMinutes, 30);
  assert.equal(e1.hours, 0);
  assert.equal(e1.minutes, 30);
  assert.ok(Math.abs(e1.sweepAngle - Math.PI) < 1e-6);

  const e2 = computeElapsed(750, 825); // 12:30 -> 13:45 (+75m)
  assert.equal(e2.elapsedMinutes, 75);
  assert.equal(e2.hours, 1);
  assert.equal(e2.minutes, 15);
  assert.ok(Math.abs(e2.sweepAngle - Math.PI * 2) < 1e-6);

  // Midnight wrap-around: 23:40 -> 00:10 = 30m
  const e3 = computeElapsed(1420, 10);
  assert.equal(e3.elapsedMinutes, 30);
});

test('computeSkyState transitions smoothly across dawn, noon, dusk, and midnight', () => {
  const noon = computeSkyState(720);
  const midnight = computeSkyState(0);
  const dusk = computeSkyState(1080);

  assert.ok(noon.sunElevation > 0.99);
  assert.ok(noon.daylight > 0.95);
  assert.ok(noon.windowGlow < 0.05);
  assert.ok(noon.starOpacity < 0.05);

  assert.ok(midnight.sunElevation < -0.99);
  assert.ok(midnight.daylight < 0.05);
  assert.ok(midnight.windowGlow > 0.95);
  assert.ok(midnight.starOpacity > 0.95);

  assert.ok(dusk.goldenHour > 0.8);
});

test('evaluateTimeMatch distinguishes exact, wrongPeriod, wrongHour, close, and far', () => {
  assert.equal(evaluateTimeMatch(420, 420, { matchPeriod: true }).status, 'exact');
  assert.equal(evaluateTimeMatch(1140, 420, { matchPeriod: true }).status, 'wrongPeriod'); // 19:00 vs 07:00
  assert.equal(evaluateTimeMatch(1140, 420, { matchPeriod: false }).status, 'exact');
  assert.equal(evaluateTimeMatch(417, 420, { matchPeriod: true }).status, 'close');
  assert.equal(evaluateTimeMatch(480, 420, { matchPeriod: true }).status, 'wrongHour');
  assert.equal(evaluateTimeMatch(300, 420, { matchPeriod: true }).status, 'wrongHour');
  assert.equal(evaluateTimeMatch(335, 420, { matchPeriod: true }).status, 'far');
});

test('TOWN_ORDERS & ELAPSED_CHALLENGES datasets are valid and self-consistent', () => {
  assert.equal(TOWN_ORDERS.length, 8);
  for (const o of TOWN_ORDERS) {
    assert.ok(o.target >= 0 && o.target < MINUTES_PER_DAY);
    assert.ok(o.start >= 0 && o.start < MINUTES_PER_DAY);
    assert.ok(o.zh.action && o.en.action);
  }
  assert.equal(ELAPSED_CHALLENGES.length, 5);
  for (const c of ELAPSED_CHALLENGES) {
    assert.equal(wrapDayMinutes(c.start + c.deltaMinutes), c.target);
    assert.ok(c.zh.title && c.en.title);
  }
  assert.equal(addMinutesToSeconds(0, 90), 5400);
});
