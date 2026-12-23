import test from 'node:test';
import assert from 'node:assert/strict';

import {
  PARAM_BOUNDS,
  PRESETS,
  computeAtmosphere,
  computeDewPoint,
  createSnapshot,
  normalizeParams,
  saturationVaporPressure,
} from '../../src/cloud-factory/model.mjs';

test('saturation vapor pressure rises steeply with temperature', () => {
  const es0 = saturationVaporPressure(0);
  const es20 = saturationVaporPressure(20);
  const es35 = saturationVaporPressure(35);
  assert.ok(es0 > 5.5 && es0 < 6.5);
  assert.ok(es20 > es0 * 3);
  assert.ok(es35 > es20 * 2);
});

test('dew point equals temperature at 100% RH and decreases when air dries', () => {
  const td100 = computeDewPoint(25, 100);
  const td50 = computeDewPoint(25, 50);
  assert.ok(Math.abs(td100 - 25) < 0.01);
  assert.ok(td50 < td100 - 8);
});

test('sunnyCumulus preset produces puffy white cumulus without precipitation', () => {
  const atm = computeAtmosphere(PRESETS.sunnyCumulus);
  assert.equal(atm.cloudType, 'cumulus');
  assert.equal(atm.precipType, 'none');
  assert.equal(atm.lightningActive, false);
  assert.ok(atm.lclKm > 0.5 && atm.lclKm < 3.0);
  assert.ok(atm.freezingLevelKm > 2.5 && atm.freezingLevelKm < 5.0);
});

test('disabling condensation nuclei suppresses cloud formation even at high humidity', () => {
  const withNuclei = computeAtmosphere({ ...PRESETS.noNuclei, nuclei: true });
  const withoutNuclei = computeAtmosphere(PRESETS.noNuclei);
  assert.notEqual(withNuclei.cloudType, 'clear');
  assert.equal(withoutNuclei.cloudType, 'clear');
  assert.equal(withoutNuclei.precipType, 'none');
  assert.equal(withoutNuclei.suppressedByNoNuclei, true);
  assert.equal(withoutNuclei.supersaturated, true);
  assert.ok(withoutNuclei.cloudCoverage < 0.1);
});

test('weather presets produce distinct cloud types and precipitation regimes', () => {
  const stratus = computeAtmosphere(PRESETS.coastalStratus);
  assert.equal(stratus.cloudType, 'stratus');
  assert.equal(stratus.precipType, 'drizzle');

  const cirrus = computeAtmosphere(PRESETS.highCirrus);
  assert.equal(cirrus.cloudType, 'cirrus');
  assert.equal(cirrus.precipType, 'none');
  assert.ok(cirrus.cloudBaseKm >= 7.5);

  const storm = computeAtmosphere(PRESETS.thunderstorm);
  assert.equal(storm.cloudType, 'cumulonimbus');
  assert.equal(storm.lightningActive, true);
  assert.ok(storm.precipType === 'hail' || storm.precipType === 'shower');
  assert.ok(storm.cloudTopKm >= 9.0);

  const snow = computeAtmosphere(PRESETS.snowMountain);
  assert.equal(snow.precipType, 'snow');
  assert.equal(snow.freezingLevelKm, 0);
});

test('normalizeParams clamps out-of-range inputs and createSnapshot records key metrics', () => {
  const p = normalizeParams({ temp: 99, humidity: -5, aloftTemp: -99, wind: 200, nuclei: 0 });
  assert.equal(p.temp, PARAM_BOUNDS.temp.max);
  assert.equal(p.humidity, PARAM_BOUNDS.humidity.min);
  assert.equal(p.aloftTemp, PARAM_BOUNDS.aloftTemp.min);
  assert.equal(p.wind, PARAM_BOUNDS.wind.max);
  assert.equal(p.nuclei, false);

  const atm = computeAtmosphere(PRESETS.thunderstorm);
  const snap = createSnapshot(atm, 3);
  assert.equal(snap.id, 3);
  assert.equal(snap.cloudType, 'cumulonimbus');
  assert.equal(snap.nuclei, true);
});
