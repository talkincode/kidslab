import test from 'node:test';
import assert from 'node:assert/strict';

import {
  TEMP_MIN,
  TEMP_MAX,
  VOLUME_MIN,
  VOLUME_MAX,
  SUBSTANCES,
  createInitialState,
  normalizeState,
  celsiusToKelvin,
  getPhase,
  computeMetrics,
  computeEnergyCurve,
  setSubstance,
  setTemperature,
  setVolume,
  toggleSlowMotion,
  applyThermalPreset,
  recordObservation,
  clearObservations,
  serializeState,
  deserializeState,
} from '../../src/molecule-disco/model.mjs';

test('initial state starts with solid water at -30 °C and 100% volume', () => {
  const s = createInitialState();
  assert.equal(s.substance, 'water');
  assert.equal(s.temperatureC, -30);
  assert.equal(s.volumePct, 100);
  assert.equal(s.slowMotion, false);
  assert.deepEqual(s.observations, []);

  const m = computeMetrics(s);
  assert.equal(m.phase, 'solid');
  assert.equal(m.temperatureK, 243.15);
  assert.ok(m.latticeOrder >= 85);
});

test('water transitions cleanly across solid, melting, liquid, boiling, and gas', () => {
  assert.equal(getPhase('water', -30), 'solid');
  assert.equal(getPhase('water', 0), 'melting');
  assert.equal(getPhase('water', 25), 'liquid');
  assert.equal(getPhase('water', 100), 'boiling');
  assert.equal(getPhase('water', 135), 'gas');
});

test('ethanol and dry ice (CO2 sublimation) follow their physical phase boundaries', () => {
  assert.equal(getPhase('ethanol', -130), 'solid');
  assert.equal(getPhase('ethanol', -114), 'melting');
  assert.equal(getPhase('ethanol', 25), 'liquid');
  assert.equal(getPhase('ethanol', 78), 'boiling');
  assert.equal(getPhase('ethanol', 110), 'gas');

  // CO2 sublimates directly at -78.5 °C under 1 atm (no liquid phase)
  assert.equal(SUBSTANCES.co2.sublimates, true);
  assert.equal(getPhase('co2', -110), 'solid');
  assert.equal(getPhase('co2', -78), 'sublimating');
  assert.equal(getPhase('co2', 20), 'gas');
});

test('higher temperature monotonically increases kinetic energy and molecular speed', () => {
  const cold = computeMetrics({ substance: 'water', temperatureC: -80, volumePct: 100 });
  const warm = computeMetrics({ substance: 'water', temperatureC: 35, volumePct: 100 });
  const hot = computeMetrics({ substance: 'water', temperatureC: 140, volumePct: 100 });

  assert.equal(celsiusToKelvin(0), 273.15);
  assert.ok(cold.kineticIndex < warm.kineticIndex && warm.kineticIndex < hot.kineticIndex);
  assert.ok(cold.speedIndex < warm.speedIndex && warm.speedIndex < hot.speedIndex);
  assert.ok(cold.latticeOrder > warm.latticeOrder && warm.latticeOrder > hot.latticeOrder);
  assert.ok(cold.spacingIndex < hot.spacingIndex);
});

test('compressing piston in gas phase significantly increases pressure (pV ∝ T)', () => {
  const expanded = computeMetrics({ substance: 'water', temperatureC: 135, volumePct: 100 });
  const compressed = computeMetrics({ substance: 'water', temperatureC: 135, volumePct: 50 });

  assert.equal(expanded.phase, 'gas');
  assert.equal(compressed.phase, 'gas');
  // Halving volume roughly doubles gas pressure at constant temperature
  assert.ok(compressed.pressureAtm > expanded.pressureAtm * 1.85);
  assert.ok(compressed.wallCollisionRate > expanded.wallCollisionRate);
});

test('state setters clamp bounds, presets adapt per substance, and slowMotion toggles', () => {
  let s = createInitialState();
  s = setTemperature(s, 999);
  assert.equal(s.temperatureC, TEMP_MAX);
  s = setTemperature(s, -999);
  assert.equal(s.temperatureC, TEMP_MIN);

  s = setVolume(s, 5);
  assert.equal(s.volumePct, VOLUME_MIN);
  s = setVolume(s, 500);
  assert.equal(s.volumePct, VOLUME_MAX);

  s = toggleSlowMotion(s);
  assert.equal(s.slowMotion, true);
  s = toggleSlowMotion(s, false);
  assert.equal(s.slowMotion, false);

  s = setSubstance(s, 'ethanol');
  s = applyThermalPreset(s, 'cool');
  assert.equal(getPhase(s.substance, s.temperatureC), 'solid');
  s = applyThermalPreset(s, 'heat');
  assert.equal(getPhase(s.substance, s.temperatureC), 'gas');
});

test('observations record, persist via serialize/deserialize, and recover from corrupted JSON', () => {
  let s = createInitialState();
  s = setTemperature(s, 135);
  s = setVolume(s, 50);
  s = recordObservation(s);
  assert.equal(s.observations.length, 1);
  assert.equal(s.observations[0].phase, 'gas');

  const restored = deserializeState(serializeState(s));
  assert.equal(restored.temperatureC, 135);
  assert.equal(restored.volumePct, 50);
  assert.equal(restored.observations.length, 1);

  s = clearObservations(s);
  assert.equal(s.observations.length, 0);

  // Corrupted input falls back safely
  assert.deepEqual(deserializeState('{not-valid-json'), createInitialState());
  const normalized = normalizeState({ substance: 'unknown', temperatureC: NaN, volumePct: -5 });
  assert.equal(normalized.substance, 'water');
  assert.equal(normalized.volumePct, VOLUME_MIN);
});

test('energy curve generates monotonic kinetic energy profile across temperature range', () => {
  const curve = computeEnergyCurve('water', 24);
  assert.equal(curve.length, 25);
  assert.equal(curve[0].temperatureC, TEMP_MIN);
  assert.equal(curve[curve.length - 1].temperatureC, TEMP_MAX);
  assert.ok(curve[0].kineticIndex < curve[curve.length - 1].kineticIndex);
});
