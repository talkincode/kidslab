import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONSTELLATIONS,
  POLARIS,
  SEASONS,
  angularSeparationDeg,
  clampLatitude,
  computeLstHours,
  computeNavigationState,
  deserializeLog,
  equatorialToHorizontal,
  evaluateLatitudeGuess,
  formatClockHour,
  formatLatitude,
  horizontalToCartesian,
  pickQuizTarget,
  serializeLog,
} from '../../src/star-sailor/model.mjs';

test('Big Dipper pointer stars Merak->Dubhe extend ~5x to Polaris', () => {
  const [dubhe, merak] = CONSTELLATIONS.bigDipper.stars;
  const bowlEdge = angularSeparationDeg(merak.ra, merak.dec, dubhe.ra, dubhe.dec);
  const toPolaris = angularSeparationDeg(dubhe.ra, dubhe.dec, POLARIS.ra, POLARIS.dec);
  const ratio = toPolaris / bowlEdge;
  assert.ok(bowlEdge > 5.0 && bowlEdge < 5.8, `expected bowl edge ~5.4°, got ${bowlEdge}`);
  assert.ok(ratio > 4.8 && ratio < 5.8, `expected ~5x extension ratio, got ${ratio}`);
});

test('Polaris altitude matches northern latitude and dips below horizon in south', () => {
  const lst = computeLstHours('spring', 21);
  const beijing = computeNavigationState(40, 'spring', 21);
  assert.equal(beijing.hemisphere, 'north');
  assert.equal(beijing.guideMode, 'polaris');
  assert.equal(beijing.sextantAltDeg, 40);
  assert.ok(Math.abs(beijing.polarisAltDeg - 40) < 1.0, `Polaris alt at 40°N should be ~40°, got ${beijing.polarisAltDeg}`);

  const equator = computeNavigationState(0, 'spring', 21);
  assert.equal(equator.hemisphere, 'equator');
  assert.equal(equator.sextantAltDeg, 0);
  assert.ok(Math.abs(equator.polarisAltDeg) < 1.0);

  const arctic = computeNavigationState(85, 'spring', 21);
  assert.equal(arctic.sextantAltDeg, 85);
  assert.ok(arctic.polarisAltDeg > 84 && arctic.polarisAltDeg <= 86);

  const sydney = computeNavigationState(-34, 'spring', 21);
  assert.equal(sydney.hemisphere, 'south');
  assert.equal(sydney.guideMode, 'crux');
  assert.equal(sydney.polarisVisible, false);
  assert.ok(sydney.polarisAltDeg < -30, 'Polaris must be well below horizon at 34°S');
  assert.equal(sydney.sextantAltDeg, 34);
  assert.equal(sydney.sextantBearing, 'S');
  assert.ok(sydney.cruxAvgAltDeg > 0, 'Southern Cross must be visible above horizon at 34°S');

  // Verify equatorialToHorizontal for exact North Celestial Pole
  const ncp = equatorialToHorizontal(0, 90, 40, lst);
  assert.ok(Math.abs(ncp.altDeg - 40) < 1e-6);
});

test('Four seasons at 21:00 produce classic Big Dipper handle directions', () => {
  assert.equal(SEASONS.spring.handleDir, 'east');
  assert.equal(SEASONS.summer.handleDir, 'south');
  assert.equal(SEASONS.autumn.handleDir, 'west');
  assert.equal(SEASONS.winter.handleDir, 'north');

  const lstSpring = computeLstHours('spring', 21);
  const lstSummer = computeLstHours('summer', 21);
  const lstAutumn = computeLstHours('autumn', 21);
  const lstWinter = computeLstHours('winter', 21);
  assert.equal(lstSpring, 11);
  assert.equal(lstSummer, 17);
  assert.equal(lstAutumn, 23);
  assert.equal(lstWinter, 5);
});

test('horizontalToCartesian maps North to -Z, East to +X, South to +Z, Zenith to +Y', () => {
  const north = horizontalToCartesian(0, 0, 10);
  assert.ok(Math.abs(north.x) < 1e-6 && Math.abs(north.y) < 1e-6 && Math.abs(north.z + 10) < 1e-6);

  const east = horizontalToCartesian(0, 90, 10);
  assert.ok(Math.abs(east.x - 10) < 1e-6 && Math.abs(east.z) < 1e-6);

  const south = horizontalToCartesian(0, 180, 10);
  assert.ok(Math.abs(south.z - 10) < 1e-6);

  const zenith = horizontalToCartesian(90, 0, 10);
  assert.ok(Math.abs(zenith.y - 10) < 1e-6);
});

test('Quiz evaluation, formatting, and sailing log serialization', () => {
  assert.equal(clampLatitude(120), 90);
  assert.equal(clampLatitude(-90), -60);
  assert.equal(formatClockHour(21), '21:00');
  assert.equal(formatClockHour(25.5), '01:30');
  assert.equal(formatLatitude(40, 'zh'), '北纬 40.0°N');
  assert.equal(formatLatitude(-34, 'en'), '34.0°S');

  const target = pickQuizTarget(40, () => 0.5);
  assert.ok(Math.abs(target - 40) >= 8);

  const pass = evaluateLatitudeGuess(38, 40);
  assert.equal(pass.passed, true);
  assert.equal(pass.errorDeg, 2);

  const failNorth = evaluateLatitudeGuess(50, 40);
  assert.equal(failNorth.passed, false);
  assert.equal(failNorth.hint, 'too-north');

  const raw = serializeLog([{ latDeg: 40, season: 'spring', quiz: true }]);
  const parsed = deserializeLog(raw);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].latDeg, 40);
  assert.deepEqual(deserializeLog('not-json'), []);
});
