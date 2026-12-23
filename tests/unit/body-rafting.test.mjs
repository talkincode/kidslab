import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FOODS,
  FOOD_IDS,
  STATIONS,
  NUTRIENT_KEYS,
  computeDigestionState,
  computeElapsedHours,
  computePh,
  getStationByProgress,
  createLogEntry,
  serializeLogs,
  deserializeLogs,
} from '../../src/body-rafting/model.mjs';

test('body-rafting model: 6 stations cover 0..1 continuously and total ~30h', () => {
  assert.equal(STATIONS.length, 6);
  assert.equal(STATIONS[0].id, 'mouth');
  assert.equal(STATIONS[5].id, 'rectum');
  assert.equal(getStationByProgress(0).id, 'mouth');
  assert.equal(getStationByProgress(0.16).id, 'esophagus');
  assert.equal(getStationByProgress(0.32).id, 'stomach');
  assert.equal(getStationByProgress(0.58).id, 'small_intestine');
  assert.equal(getStationByProgress(0.83).id, 'large_intestine');
  assert.equal(getStationByProgress(1).id, 'rectum');

  assert.equal(computeElapsedHours(0), 0);
  const totalH = computeElapsedHours(1);
  assert.ok(totalH >= 24 && totalH <= 36, 'total transit time should be 24-36h');
});

test('body-rafting model: physiological pH profile across organs', () => {
  assert.equal(computePh(0.0), 7.0);
  assert.ok(computePh(0.32) <= 2.0 && computePh(0.32) >= 1.5, 'stomach should be strongly acidic (1.5-2.0)');
  assert.ok(computePh(0.58) >= 7.5 && computePh(0.58) <= 8.0, 'small intestine should be weakly alkaline');
  assert.ok(computePh(0.82) >= 6.0 && computePh(0.82) <= 7.0, 'large intestine should be near neutral');
});

test('body-rafting model: 4 foods have 5 nutrients summing to 100', () => {
  assert.deepEqual(FOOD_IDS, ['apple', 'rice', 'burger', 'broccoli']);
  for (const id of FOOD_IDS) {
    const sum = NUTRIENT_KEYS.reduce((acc, k) => acc + FOODS[id].nutrients[k], 0);
    assert.equal(sum, 100, id + ' nutrients should sum to 100');
  }
});

test('body-rafting model: nutrient digestion & absorption curves reflect human physiology', () => {
  // Rice starch starts breaking down in mouth, absorbed mostly in small intestine
  const riceMouth = computeDigestionState('rice', 0.09);
  assert.ok(riceMouth.nutrients.starch.brokenPct >= 15, 'salivary amylase starts starch breakdown in mouth');
  assert.equal(riceMouth.nutrients.starch.absorbedPct, 0);

  // Burger protein starts breaking down in stomach, fat waits for small intestine + bile
  const burgerStomach = computeDigestionState('burger', 0.36);
  assert.equal(burgerStomach.station.id, 'stomach');
  assert.ok(burgerStomach.nutrients.protein.brokenPct >= 20, 'pepsin breaks down protein in stomach');
  assert.ok(burgerStomach.nutrients.fat.absorbedPct === 0, 'fat is not absorbed in stomach');
  assert.equal(burgerStomach.activeHelpers.gastricAcid, true);

  // Small intestine: liver bile + pancreas absorb starch, protein, fat
  const burgerSmall = computeDigestionState('burger', 0.72);
  assert.ok(burgerSmall.nutrients.starch.absorbedPct >= 90);
  assert.ok(burgerSmall.nutrients.protein.absorbedPct >= 90);
  assert.ok(burgerSmall.nutrients.fat.absorbedPct >= 90);
  assert.equal(burgerSmall.activeHelpers.bile, true);
  assert.equal(burgerSmall.activeHelpers.pancreas, true);

  // Large intestine reclaims water; dietary fiber is never absorbed
  const brocSmallEnd = computeDigestionState('broccoli', 0.74);
  const brocColonEnd = computeDigestionState('broccoli', 0.92);
  assert.ok(brocColonEnd.nutrients.water.absorbedPct > brocSmallEnd.nutrients.water.absorbedPct);
  assert.equal(brocColonEnd.nutrients.fiber.absorbedPct, 0);
  assert.equal(brocColonEnd.nutrients.fiber.remaining, FOODS.broccoli.nutrients.fiber);

  // Rice (low fiber) achieves higher overall absorbed % than broccoli (high fiber)
  const riceEnd = computeDigestionState('rice', 0.96);
  const brocEnd = computeDigestionState('broccoli', 0.96);
  assert.ok(riceEnd.totalAbsorbedPct > brocEnd.totalAbsorbedPct + 15);
});

test('body-rafting model: log entry serialization round-trip', () => {
  const sim = computeDigestionState('apple', 0.58);
  const entry = createLogEntry(sim);
  const raw = serializeLogs([entry]);
  const restored = deserializeLogs(raw);
  assert.equal(restored.length, 1);
  assert.equal(restored[0].foodId, 'apple');
  assert.equal(restored[0].stationId, 'small_intestine');
  assert.deepEqual(deserializeLogs('invalid json'), []);
});
