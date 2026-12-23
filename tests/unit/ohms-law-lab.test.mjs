import assert from 'node:assert/strict';
import test from 'node:test';

import {
  AMMETER_RANGES_A,
  BULB_COLD_OHM,
  BULB_RATED_MAX_V,
  DEFAULT_SETUP,
  FIXED_RESISTORS,
  MAX_OBSERVATIONS,
  RHEOSTAT_MAX_OHM,
  RHEOSTAT_MIN_OHM,
  VOLTAGE_MAX_V,
  VOLTAGE_MIN_V,
  VOLTMETER_RANGES_V,
  bulbResistanceOhm,
  clearObservations,
  createExperiment,
  currentFromOhmLaw,
  effectiveResistanceOhm,
  measureCircuit,
  needleRatio,
  patchSetup,
  plotPoint,
  recordObservation,
  resistorColorBands,
  restoreExperiment,
  theoryCurvePoints,
} from '../../src/ohms-law-lab/model.mjs';

test('Ohm identity: I = U / R and P = U * I for fixed resistors', () => {
  assert.equal(currentFromOhmLaw(3, 10), 0.3);
  assert.equal(currentFromOhmLaw(6, 10), 0.6);
  assert.equal(currentFromOhmLaw(6, 20), 0.3);
  assert.equal(currentFromOhmLaw(12, 5), 2.4);

  const r1 = measureCircuit({ ...DEFAULT_SETUP, loadType: 'resistor', voltageV: 3, fixedOhm: 10 });
  const r2 = measureCircuit({ ...DEFAULT_SETUP, loadType: 'resistor', voltageV: 6, fixedOhm: 10 });
  const r3 = measureCircuit({ ...DEFAULT_SETUP, loadType: 'resistor', voltageV: 6, fixedOhm: 20 });

  assert.equal(r1.ok, true);
  assert.equal(r1.currentA, 0.3);
  assert.equal(r1.powerW, 0.9);
  assert.equal(r2.currentA, 0.6);
  assert.equal(r2.powerW, 3.6);
  assert.equal(r3.currentA, 0.3);
  assert.equal(r2.currentA / r1.currentA, 2);
  assert.equal(r2.currentA / r3.currentA, 2);
});

test('knife switch open stops current, zeroes power and blocks recording', () => {
  const open = measureCircuit({ ...DEFAULT_SETUP, switchClosed: false, voltageV: 6, fixedOhm: 10 });
  assert.equal(open.ok, false);
  assert.equal(open.status, 'open');
  assert.equal(open.reason, 'switch-open');
  assert.equal(open.currentA, 0);
  assert.equal(open.voltageV, 0);
  assert.equal(open.powerW, 0);

  const exp = createExperiment({ switchClosed: false, voltageV: 6, fixedOhm: 10 });
  const res = recordObservation(exp);
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'switch-open');
  assert.equal(res.experiment.observations.length, 0);
});

test('zero voltage is valid when switch is closed', () => {
  const zero = measureCircuit({ ...DEFAULT_SETUP, switchClosed: true, voltageV: VOLTAGE_MIN_V, fixedOhm: 10 });
  assert.equal(zero.ok, true);
  assert.equal(zero.currentA, 0);
  assert.equal(zero.powerW, 0);
});

test('sliding rheostat adjusts resistance continuously between 5 and 50 ohm', () => {
  const low = measureCircuit({ ...DEFAULT_SETUP, loadType: 'rheostat', voltageV: 6, rheostatOhm: RHEOSTAT_MIN_OHM });
  const high = measureCircuit({ ...DEFAULT_SETUP, loadType: 'rheostat', voltageV: 6, rheostatOhm: RHEOSTAT_MAX_OHM });
  assert.equal(low.ok, true);
  assert.equal(low.resistanceOhm, 5);
  assert.equal(low.currentA, 1.2);
  assert.equal(high.ok, true);
  assert.equal(high.resistanceOhm, 50);
  assert.equal(high.currentA, 0.12);
});

test('light bulb is non-ohmic (R increases with U) and trips overload protection above 9 V', () => {
  const r0 = bulbResistanceOhm(0);
  const r3 = bulbResistanceOhm(3);
  const r9 = bulbResistanceOhm(9);
  assert.equal(r0, BULB_COLD_OHM);
  assert.ok(r3 > r0);
  assert.ok(r9 > r3);

  const safe = measureCircuit({ ...DEFAULT_SETUP, loadType: 'bulb', voltageV: 6 });
  assert.equal(safe.ok, true);
  assert.ok(safe.bulbBrightness > 0.4 && safe.bulbBrightness <= 1);
  assert.ok(safe.powerW > 3);

  const over = measureCircuit({ ...DEFAULT_SETUP, loadType: 'bulb', voltageV: BULB_RATED_MAX_V + 0.4 });
  assert.equal(over.ok, false);
  assert.equal(over.status, 'protected');
  assert.equal(over.reason, 'bulb-overload');
  assert.equal(over.currentA, 0);
  assert.equal(over.bulbBrightness, 0);
});

test('ammeter and voltmeter over-range protection trips and recovers when range is widened', () => {
  const ampTrip = measureCircuit({ ...DEFAULT_SETUP, voltageV: 6, fixedOhm: 5, ammeterRangeA: 0.6, voltmeterRangeV: 15 });
  assert.equal(ampTrip.ok, false);
  assert.equal(ampTrip.reason, 'ammeter-overload');

  const ampOk = measureCircuit({ ...DEFAULT_SETUP, voltageV: 6, fixedOhm: 5, ammeterRangeA: 3, voltmeterRangeV: 15 });
  assert.equal(ampOk.ok, true);
  assert.equal(ampOk.currentA, 1.2);

  const voltTrip = measureCircuit({ ...DEFAULT_SETUP, voltageV: 4, fixedOhm: 20, ammeterRangeA: 3, voltmeterRangeV: 3 });
  assert.equal(voltTrip.ok, false);
  assert.equal(voltTrip.reason, 'voltmeter-overload');
});

test('resistor color bands, needle ratio, theory curve and plot mapping are well-formed', () => {
  FIXED_RESISTORS.forEach((ohm) => {
    assert.equal(resistorColorBands(ohm).length, 4);
  });
  assert.equal(needleRatio(1.5, 3), 0.5);
  assert.equal(needleRatio(10, 3), 1.06);

  const line = theoryCurvePoints({ ...DEFAULT_SETUP, loadType: 'resistor', fixedOhm: 10 }, 12);
  assert.equal(line.length, 13);
  assert.equal(line[0].voltageV, 0);
  assert.equal(line[12].voltageV, VOLTAGE_MAX_V);
  assert.equal(line[12].currentA, 1.2);

  const bulbCurve = theoryCurvePoints({ ...DEFAULT_SETUP, loadType: 'bulb' }, 10);
  assert.equal(bulbCurve[bulbCurve.length - 1].voltageV, BULB_RATED_MAX_V);
  // Concave downward check: slope from 0->4.5 V > slope from 4.5->9 V
  const mid = bulbCurve[5];
  const end = bulbCurve[10];
  assert.ok(mid.currentA / mid.voltageV > (end.currentA - mid.currentA) / (end.voltageV - mid.voltageV));

  const pt = plotPoint(6, 1.25);
  assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.y));
});

test('notebook records, clears, caps observations and restores safely from corrupted storage', () => {
  let exp = createExperiment({ voltageV: 3, fixedOhm: 10 });
  for (let i = 0; i < MAX_OBSERVATIONS + 4; i += 1) {
    exp = patchSetup(exp, { voltageV: (i % 10) + 1 });
    const r = recordObservation(exp);
    assert.equal(r.ok, true);
    exp = r.experiment;
  }
  assert.equal(exp.observations.length, MAX_OBSERVATIONS);

  const cleared = clearObservations(exp);
  assert.equal(cleared.observations.length, 0);

  const restored = restoreExperiment({
    setup: { loadType: 'invalid', voltageV: 99, fixedOhm: 999, ammeterRangeA: 99, voltmeterRangeV: 99 },
    observations: [{ loadType: 'resistor', voltageV: 4, currentA: 0.4, resistanceOhm: 10 }, { voltageV: -5 }],
  });
  assert.equal(restored.setup.loadType, DEFAULT_SETUP.loadType);
  assert.equal(restored.setup.voltageV, VOLTAGE_MAX_V);
  assert.equal(restored.setup.fixedOhm, DEFAULT_SETUP.fixedOhm);
  assert.ok(AMMETER_RANGES_A.includes(restored.setup.ammeterRangeA));
  assert.ok(VOLTMETER_RANGES_V.includes(restored.setup.voltmeterRangeV));
  assert.equal(restored.observations.length, 1);
  assert.equal(effectiveResistanceOhm(restored.setup), 10);
});
