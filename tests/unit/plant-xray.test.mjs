import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import {
  DEFAULT_STATE,
  MAX_OBSERVATIONS,
  ORGANS,
  clearObservations,
  computePhysiology,
  createPlantState,
  deserializeState,
  getOrganInfo,
  recordObservation,
  serializeState,
  setFocus,
  toggleXray,
  updateEnvironment,
} from '../../src/plant-xray/model.mjs';
import { validateFactsDocument } from '../../scripts/facts.mjs';

test('plant-xray facts.md passes knowledge assertion validation', async () => {
  const doc = await readFile(new URL('../../src/plant-xray/facts.md', import.meta.url), 'utf8');
  assert.deepEqual(validateFactsDocument('plant-xray', doc), []);
});

test('createPlantState normalizes out-of-range inputs and defaults safely', () => {
  const s = createPlantState({ sunlight: 140, water: -12, co2: 'bad', xray: 1, focus: 'unknown' });
  assert.equal(s.sunlight, 100);
  assert.equal(s.water, 0);
  assert.equal(s.co2, DEFAULT_STATE.co2);
  assert.equal(s.xray, true);
  assert.equal(s.focus, 'overview');
  assert.deepEqual(s.observations, []);
});

test('thriving conditions produce active xylem, transpiration, photosynthesis, oxygen, and phloem rates', () => {
  const s = createPlantState({ sunlight: 90, water: 80, co2: 85 });
  const p = computePhysiology(s);
  assert.equal(p.statusCode, 'thriving');
  assert.equal(p.wiltRisk, false);
  assert.equal(p.darkness, false);
  assert.ok(p.xylemFlowSpeed > 4.0, 'expected strong xylem flow');
  assert.ok(p.glucoseMgH > 10.0, 'expected strong photosynthesis');
  assert.ok(p.oxygenMlH > 8.0, 'expected strong oxygen release');
  assert.ok(p.phloemFlowSpeed > 2.0, 'expected active phloem downward transport');
  assert.ok(p.turgor > 0.95);
});

test('darkness boundary halts photosynthesis, oxygen release, and phloem transport while keeping respiration notice', () => {
  const s = createPlantState({ sunlight: 0, water: 75, co2: 70 });
  const p = computePhysiology(s);
  assert.equal(p.darkness, true);
  assert.equal(p.statusCode, 'dark');
  assert.equal(p.photosynthesisPct, 0);
  assert.equal(p.glucoseMgH, 0);
  assert.equal(p.oxygenMlH, 0);
  assert.equal(p.phloemFlowSpeed, 0);
  assert.match(p.diagnosis.zh, /呼吸作用/);
  assert.match(p.diagnosis.en, /respiration/i);
});

test('drought boundary triggers wilting alert, lowers turgor and stomatal conductance', () => {
  const wet = computePhysiology(createPlantState({ sunlight: 80, water: 80, co2: 70 }));
  const dry = computePhysiology(createPlantState({ sunlight: 80, water: 10, co2: 70 }));
  assert.equal(dry.wiltRisk, true);
  assert.equal(dry.statusCode, 'drought');
  assert.ok(dry.turgor < wet.turgor);
  assert.ok(dry.stomataOpenPct < wet.stomataOpenPct);
  assert.ok(dry.xylemFlowSpeed < wet.xylemFlowSpeed);
  assert.match(dry.statusLabel.zh, /萎蔫/);
});

test('low CO2 boundary limits photosynthesis and surfaces low-co2 diagnosis', () => {
  const s = createPlantState({ sunlight: 85, water: 75, co2: 5 });
  const p = computePhysiology(s);
  assert.equal(p.lowCo2, true);
  assert.equal(p.statusCode, 'low-co2');
  assert.ok(p.photosynthesisPct < 25);
});

test('higher sunlight, water, and CO2 monotonically increase photosynthesis within active range', () => {
  const low = computePhysiology(createPlantState({ sunlight: 30, water: 40, co2: 30 }));
  const high = computePhysiology(createPlantState({ sunlight: 90, water: 85, co2: 90 }));
  assert.ok(high.photosynthesisPct > low.photosynthesisPct);
  assert.ok(high.xylemFlowSpeed > low.xylemFlowSpeed);
  assert.ok(high.transpirationMlH > low.transpirationMlH);
  assert.ok(high.phloemFlowSpeed > low.phloemFlowSpeed);
});

test('toggleXray, setFocus, updateEnvironment, and organ info work immutably', () => {
  let s = createPlantState();
  s = toggleXray(s);
  assert.equal(s.xray, true);
  s = toggleXray(s, false);
  assert.equal(s.xray, false);

  for (const organ of ORGANS) {
    s = setFocus(s, organ);
    assert.equal(s.focus, organ);
    const info = getOrganInfo(organ);
    assert.ok(info.title.zh && info.title.en);
    assert.ok(info.role.zh && info.role.en);
  }

  s = updateEnvironment(s, { sunlight: 42, water: 33 });
  assert.equal(s.sunlight, 42);
  assert.equal(s.water, 33);
  assert.equal(s.co2, DEFAULT_STATE.co2);
});

test('observations record, cap at MAX_OBSERVATIONS, serialize/deserialize, and recover from corrupt JSON', () => {
  let s = createPlantState({ sunlight: 80, water: 70, co2: 65 });
  for (let i = 0; i < MAX_OBSERVATIONS + 5; i += 1) {
    s = recordObservation(updateEnvironment(s, { sunlight: (i * 7) % 100 })).state;
  }
  assert.equal(s.observations.length, MAX_OBSERVATIONS);

  const raw = serializeState(s);
  const restored = deserializeState(raw);
  assert.equal(restored.observations.length, MAX_OBSERVATIONS);
  assert.equal(restored.sunlight, s.sunlight);

  const cleared = clearObservations(restored);
  assert.equal(cleared.observations.length, 0);

  const recovered = deserializeState('{corrupt-json');
  assert.equal(recovered.sunlight, DEFAULT_STATE.sunlight);
  assert.equal(recovered.water, DEFAULT_STATE.water);
  assert.equal(recovered.observations.length, 0);
});
