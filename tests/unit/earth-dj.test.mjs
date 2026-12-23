import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DAYS_IN_YEAR,
  DEFAULT_TILT_DEG,
  SOLAR_TERMS,
  CITIES,
  normalizeDay,
  clampTilt,
  dayOfYearToDate,
  computeSolarLongitudeDeg,
  computeSubsolarLatDeg,
  computeSunDistance,
  computeNoonAltitudeDeg,
  computeDaylight,
  computeInsolation,
  getHemisphereSeasons,
  computeSnapshot,
  formatSubsolarLat,
  formatLogEntry,
  serializeLogs,
  deserializeLogs,
} from '../../src/earth-dj/model.mjs';

describe('earth-dj astronomical seasons & axial tilt model', () => {
  it('normalizes day of year and clamps axial tilt safely', () => {
    assert.equal(normalizeDay(1), 1);
    assert.equal(normalizeDay(365), 365);
    assert.equal(normalizeDay(366), 1);
    assert.equal(normalizeDay(0), 365);
    assert.equal(clampTilt(-5), 0);
    assert.equal(clampTilt(23.5), 23.5);
    assert.equal(clampTilt(99), 45);
  });

  it('maps cardinal solar term days to exact calendar dates and solar longitudes', () => {
    assert.deepEqual(dayOfYearToDate(79), { month: 3, day: 20, zh: '3月20日', en: 'Mar 20' });
    assert.deepEqual(dayOfYearToDate(172), { month: 6, day: 21, zh: '6月21日', en: 'Jun 21' });
    assert.deepEqual(dayOfYearToDate(265), { month: 9, day: 22, zh: '9月22日', en: 'Sep 22' });
    assert.deepEqual(dayOfYearToDate(355), { month: 12, day: 21, zh: '12月21日', en: 'Dec 21' });

    assert.equal(computeSolarLongitudeDeg(79), 0);
    assert.equal(computeSolarLongitudeDeg(172), 90);
    assert.equal(computeSolarLongitudeDeg(265), 180);
    assert.equal(computeSolarLongitudeDeg(355), 270);
  });

  it('computes exact subsolar latitude on solstices, equinoxes, and 0° tilt', () => {
    assert.ok(Math.abs(computeSubsolarLatDeg(79, 23.5)) < 1e-6);
    assert.ok(Math.abs(computeSubsolarLatDeg(172, 23.5) - 23.5) < 1e-6);
    assert.ok(Math.abs(computeSubsolarLatDeg(265, 23.5)) < 1e-6);
    assert.ok(Math.abs(computeSubsolarLatDeg(355, 23.5) + 23.5) < 1e-6);

    // 0° tilt -> subsolar always locked on Equator
    for (const term of SOLAR_TERMS) {
      assert.equal(computeSubsolarLatDeg(term.day, 0), 0);
    }
    // 45° extreme tilt -> reaches ±45°
    assert.ok(Math.abs(computeSubsolarLatDeg(172, 45) - 45) < 1e-6);
  });

  it('proves Northern Winter (Dec/Jan) is closer to the Sun than Northern Summer (Jun/Jul)', () => {
    const perihelion = computeSunDistance(3);
    const winterSolstice = computeSunDistance(355);
    const summerSolstice = computeSunDistance(172);
    const aphelion = computeSunDistance(185);

    assert.ok(perihelion.millionKm < 147.3 && perihelion.millionKm > 146.9);
    assert.ok(aphelion.millionKm > 151.9 && aphelion.millionKm < 152.3);
    assert.ok(winterSolstice.millionKm < summerSolstice.millionKm);
    assert.equal(winterSolstice.zone, 'perihelion');
    assert.equal(summerSolstice.zone, 'aphelion');
  });

  it('computes opposite Northern & Southern seasons, polar day 24h & polar night 0h', () => {
    const beijingSummer = computeSnapshot(172, 23.5, 'beijing');
    assert.equal(beijingSummer.northSeason, 'summer');
    assert.equal(beijingSummer.southSeason, 'winter');
    assert.equal(beijingSummer.citySeason, 'summer');
    assert.ok(beijingSummer.noonAltitudeDeg > 73 && beijingSummer.noonAltitudeDeg < 74);
    assert.ok(beijingSummer.daylightHours > 14.5 && beijingSummer.daylightHours < 15.2);
    assert.ok(beijingSummer.insolationPct >= 95);

    const sydneyJune = computeSnapshot(172, 23.5, 'sydney');
    assert.equal(sydneyJune.citySeason, 'winter');
    assert.ok(sydneyJune.daylightHours < 10.2);

    const arcticSummer = computeSnapshot(172, 23.5, 'longyearbyen');
    assert.equal(arcticSummer.polarState, 'polar_day');
    assert.equal(arcticSummer.daylightHours, 24);

    const arcticWinter = computeSnapshot(355, 23.5, 'longyearbyen');
    assert.equal(arcticWinter.polarState, 'polar_night');
    assert.equal(arcticWinter.daylightHours, 0);
    assert.equal(arcticWinter.insolationPct, 0);

    const antarcticaWinter = computeSnapshot(172, 23.5, 'antarctica');
    assert.equal(antarcticaWinter.polarState, 'polar_night');
    assert.equal(antarcticaWinter.daylightHours, 0);

    const antarcticaSummer = computeSnapshot(355, 23.5, 'antarctica');
    assert.equal(antarcticaSummer.polarState, 'polar_day');
    assert.equal(antarcticaSummer.daylightHours, 24);
  });

  it('produces 12h equal day/night globally and removes seasons when axial tilt is 0°', () => {
    for (const city of CITIES) {
      const snap = computeSnapshot(172, 0, city.id);
      assert.equal(snap.northSeason, 'none');
      assert.equal(snap.southSeason, 'none');
      assert.equal(snap.citySeason, 'none');
      assert.equal(snap.daylightHours, 12);
      assert.equal(snap.polarState, 'normal');
    }
    assert.equal(getHemisphereSeasons(90, 0).north, 'none');
    assert.equal(formatSubsolarLat(0, 'zh'), '0.0°（赤道）');
    assert.equal(formatSubsolarLat(23.5, 'en'), '23.5° N');
  });

  it('computes noon altitude and insolation accurately', () => {
    assert.equal(computeNoonAltitudeDeg(23.5, 23.5).clampedDeg, 90);
    assert.equal(computeInsolation(90).pct, 100);
    assert.equal(computeInsolation(30).pct, 50);
    assert.equal(computeInsolation(0).pct, 0);
    assert.equal(computeDaylight(0, 23.5).hours, 12);
    assert.equal(DAYS_IN_YEAR, 365);
    assert.equal(DEFAULT_TILT_DEG, 23.5);
  });

  it('serializes and deserializes observation logs safely', () => {
    const snap = computeSnapshot(355, 23.5, 'beijing');
    const entry = formatLogEntry(snap);
    const json = serializeLogs([entry]);
    const restored = deserializeLogs(json);
    assert.equal(restored.length, 1);
    assert.equal(restored[0].dayOfYear, 355);
    assert.equal(restored[0].cityId, 'beijing');
    assert.deepEqual(deserializeLogs('not-json'), []);
  });
});
