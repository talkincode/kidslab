import test from 'node:test';
import assert from 'node:assert/strict';

import {
  PRESETS,
  applyIntervention,
  classifyEcosystem,
  computeCarryingCapacity,
  createPresetState,
  formatSnapshotSummary,
  stepEco,
} from '../../src/eco-island/model.mjs';

test('balanced ecosystem sustains all trophic levels with natural oscillation', () => {
  const start = createPresetState('balanced');
  const after = stepEco(start, 60);
  assert.equal(after.tick, 60);
  assert.ok(after.grass > 60 && after.grass <= 300, 'grass stays viable');
  assert.ok(after.rabbit >= 8 && after.rabbit <= 70, 'rabbits stay in viable band');
  assert.ok(after.fox >= 1 && after.fox <= 16, 'foxes stay in viable band');
  assert.ok(after.decomposer >= 3, 'decomposers remain active');
  assert.equal(after.history.length, 61);
});

test('removing foxes triggers rabbit boom and heavy overgrazing', () => {
  const noFox = createPresetState('noFox');
  const mid = stepEco(noFox, 14);
  assert.equal(mid.fox, 0);
  assert.ok(mid.rabbit > 45, 'rabbits surge without predators');
  assert.ok(mid.grass < noFox.grass * 0.72, 'grass drops noticeably under overgrazing');
  assert.equal(classifyEcosystem(mid).id, 'overgrazed');
});

test('drought shock lowers carrying capacity and stresses the food web', () => {
  const lush = createPresetState('balanced');
  const dry = createPresetState('drought');
  assert.ok(
    computeCarryingCapacity(dry) < computeCarryingCapacity(lush) * 0.55,
    'low rainfall dramatically reduces carrying capacity',
  );
  const afterDry = stepEco(dry, 24);
  assert.ok(afterDry.grass < 95, 'grass declines sharply during drought');
  assert.ok(['drought', 'starving', 'collapsed'].includes(classifyEcosystem(afterDry).id));
});

test('missing decomposers locks soil nutrients and piles up carcasses', () => {
  const noDec = createPresetState('noDecomposer');
  const after = stepEco(noDec, 25);
  assert.equal(after.decomposer, 0);
  assert.ok(after.carcasses > 35, 'carcasses remain piled up without decomposers');
  assert.equal(classifyEcosystem(after).id, 'locked');

  const restored = applyIntervention(after, { type: 'deltaSpecies', species: 'decomposer', delta: 12 });
  const recovered = stepEco(restored, 25);
  assert.ok(recovered.carcasses < after.carcasses * 0.45, 'adding decomposers clears carcasses');
  assert.ok(recovered.nutrients > after.nutrients, 'soil nutrients recover');
});

test('interventions clamp values within safe ecological bounds and format snapshots', () => {
  let s = createPresetState('rewild');
  s = applyIntervention(s, { type: 'deltaSpecies', species: 'fox', delta: 99 });
  assert.equal(s.fox, 18);
  s = applyIntervention(s, { type: 'setClimate', sunlight: 2.5, rainfall: 0.05 });
  assert.equal(s.sunlight, 1.5);
  assert.equal(s.rainfall, 0.2);

  const zhSummary = formatSnapshotSummary(s, 'zh');
  const enSummary = formatSnapshotSummary(s, 'en');
  assert.match(zhSummary, /第0月.*草.*兔.*狐/);
  assert.match(enSummary, /M0.*Grass.*Rabbit.*Fox/);
  assert.ok(Object.keys(PRESETS).length === 5);
});
