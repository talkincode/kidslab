import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  CROPS,
  CROP_IDS,
  STAGES,
  createInitialState,
  evaluateEnvironment,
  computeHeightCm,
  advanceDays,
  waterPlant,
  fertilizePlant,
  createExperimentSnapshot,
  getStageForProgress,
} from '../../src/plant-lab/model.mjs';

describe('plant-lab scientific growth model', () => {
  it('defines 3 distinct crops with unique environmental optima and maturity days', () => {
    assert.deepEqual(CROP_IDS.sort(), ['pea', 'sunflower', 'tomato']);
    assert.ok(CROPS.pea.optTemp < CROPS.tomato.optTemp);
    assert.ok(CROPS.sunflower.optLight > CROPS.pea.optLight);
    assert.ok(CROPS.tomato.maturityDays > CROPS.pea.maturityDays);
    assert.equal(STAGES.length, 5);
  });

  it('progresses through all 5 lifecycle stages under optimal care', () => {
    let s = createInitialState('pea');
    const seenStages = new Set([getStageForProgress(s.progress).id]);

    for (let d = 0; d < 35; d += 1) {
      if (s.moisture < 52) s = waterPlant(s);
      if (s.nutrients < 50) s = fertilizePlant(s);
      s = advanceDays(s, 1);
      seenStages.add(getStageForProgress(s.progress).id);
    }

    assert.equal(seenStages.has('seed'), true);
    assert.equal(seenStages.has('sprout'), true);
    assert.equal(seenStages.has('vegetative'), true);
    assert.equal(seenStages.has('flowering'), true);
    assert.equal(seenStages.has('fruiting'), true);
    assert.ok(s.heightCm >= CROPS.pea.maxHeightCm * 0.9);
    assert.ok(s.health >= 85);
    assert.ok(s.history.length >= 25);
  });

  it('detects drought wilting, freeze, heat, low-light etiolation, and nutrient deficiency', () => {
    const base = { ...createInitialState('sunflower'), progress: 0.4 };

    const drought = evaluateEnvironment({ ...base, moisture: 10 });
    assert.equal(drought.stressCode, 'drought');
    assert.ok(drought.turgor < 0.5);

    const freeze = evaluateEnvironment({ ...base, temperature: 2 });
    assert.equal(freeze.stressCode, 'freeze');
    assert.equal(freeze.dailyProgressDelta, 0);

    const heat = evaluateEnvironment({ ...base, temperature: 40 });
    assert.equal(heat.stressCode, 'heat');
    assert.equal(heat.dailyProgressDelta, 0);

    const dark = evaluateEnvironment({ ...base, light: 10 });
    assert.equal(dark.stressCode, 'etiolated');

    const lowNut = evaluateEnvironment({ ...base, nutrients: 10 });
    assert.equal(lowNut.stressCode, 'nutrientLow');
    assert.ok(lowNut.chlorophyll < 0.75);
  });

  it('accumulates etiolation in darkness and stretches stem height while reducing health', () => {
    let darkPlant = { ...createInitialState('sunflower'), progress: 0.2, light: 8 };
    for (let i = 0; i < 6; i += 1) {
      darkPlant = advanceDays(darkPlant, 1);
    }
    assert.ok(darkPlant.etiolation > 0.35);
    assert.ok(darkPlant.health < 85);
    assert.ok(
      computeHeightCm('sunflower', 0.5, 0.8) > computeHeightCm('sunflower', 0.5, 0),
    );
  });

  it('watering and fertilizing replenish soil moisture/nutrients and produce valid snapshots', () => {
    let s = { ...createInitialState('tomato'), moisture: 20, nutrients: 18, health: 70 };
    s = waterPlant(s);
    assert.ok(s.moisture >= 45);
    assert.equal(s.waterCount, 1);

    s = fertilizePlant(s);
    assert.ok(s.nutrients >= 45);
    assert.equal(s.fertilizeCount, 1);
    assert.ok(s.health > 70);

    const snap = createExperimentSnapshot(s);
    assert.equal(snap.crop, 'tomato');
    assert.equal(snap.day, 0);
    assert.equal(snap.stageId, 'seed');
  });
});
