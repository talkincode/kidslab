import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DRINKABLE_LIMITS,
  WATER_SOURCES,
  DEFAULT_STATE,
  normalizeState,
  getClarityGrade,
  computePurification,
} from '../../src/island-water/model.mjs';

describe('island-water model', () => {
  it('normalizes invalid or missing inputs to safe defaults', () => {
    const s = normalizeState({ sourceId: 'unknown', sediment: 1, alum: 0 });
    assert.equal(s.sourceId, DEFAULT_STATE.sourceId);
    assert.equal(s.sediment, true);
    assert.equal(s.alum, false);
    assert.equal(s.filter, DEFAULT_STATE.filter);
  });

  it('river water becomes safely drinkable with sedimentation + carbon filtration (no distillation needed)', () => {
    const res = computePurification({
      sourceId: 'river',
      sediment: true,
      alum: false,
      filter: true,
      carbon: true,
      distill: false,
    });
    assert.equal(res.final.drinkable, true);
    assert.equal(res.final.verdictKey, 'drinkable');
    assert.equal(res.final.efficiency, 'optimal');
    assert.ok(res.final.turbidityNtu <= DRINKABLE_LIMITS.maxTurbidityNtu);
    assert.ok(res.final.saltPpm <= DRINKABLE_LIMITS.maxSaltPpm);
    assert.ok(res.final.odorPct <= DRINKABLE_LIMITS.maxOdorPct);
  });

  it('river water without activated carbon is clear but retains odor', () => {
    const res = computePurification({
      sourceId: 'river',
      sediment: true,
      filter: true,
      carbon: false,
      distill: false,
    });
    assert.equal(res.final.clearEnough, true);
    assert.equal(res.final.freshEnough, true);
    assert.equal(res.final.odorFree, false);
    assert.equal(res.final.drinkable, false);
    assert.equal(res.final.verdictKey, 'clear_but_odor');
  });

  it('clear seawater filtered only stays crystal-clear yet dangerously salty', () => {
    const res = computePurification({
      sourceId: 'sea',
      sediment: false,
      filter: true,
      carbon: true,
      distill: false,
    });
    assert.equal(res.final.clarityGrade, 'clear');
    assert.equal(res.afterFilter.saltPassedThrough, true);
    assert.equal(res.final.saltPpm, WATER_SOURCES.sea.saltPpm);
    assert.equal(res.final.drinkable, false);
    assert.equal(res.final.verdictKey, 'clear_but_salty');
  });

  it('clear seawater distilled directly becomes drinkable with crystallized salt left behind', () => {
    const res = computePurification({
      sourceId: 'sea',
      sediment: false,
      filter: false,
      distill: true,
    });
    assert.equal(res.final.drinkable, true);
    assert.equal(res.final.verdictKey, 'drinkable');
    assert.equal(res.final.efficiency, 'optimal');
    assert.ok(res.final.saltPpm <= 15);
    assert.ok(res.afterDistill.saltCrystallizedG >= 30);
    assert.equal(res.final.scalingRisk, false);
  });

  it('muddy saltwater distilled without pre-filtration triggers mud scaling warning', () => {
    const res = computePurification({
      sourceId: 'mixed',
      sediment: false,
      filter: false,
      distill: true,
    });
    assert.equal(res.final.drinkable, true);
    assert.equal(res.final.scalingRisk, true);
    assert.equal(res.final.verdictKey, 'drinkable_with_scaling');
  });

  it('muddy saltwater with settle + filter + distill is optimal and alum speeds settling', () => {
    const noAlum = computePurification({
      sourceId: 'mixed',
      sediment: true,
      alum: false,
      filter: true,
      carbon: true,
      distill: true,
    });
    const withAlum = computePurification({
      sourceId: 'mixed',
      sediment: true,
      alum: true,
      filter: true,
      carbon: true,
      distill: true,
    });
    assert.ok(withAlum.afterSediment.turbidityNtu < noAlum.afterSediment.turbidityNtu);
    assert.equal(withAlum.final.drinkable, true);
    assert.equal(withAlum.final.scalingRisk, false);
    assert.equal(withAlum.final.efficiency, 'optimal');
  });

  it('sedimentation alone never removes dissolved salt and reports clarity grades accurately', () => {
    const res = computePurification({
      sourceId: 'mixed',
      sediment: true,
      alum: true,
      filter: false,
      distill: false,
    });
    assert.equal(res.final.saltPpm, WATER_SOURCES.mixed.saltPpm);
    assert.equal(res.final.drinkable, false);
    assert.equal(res.final.verdictKey, 'turbid_and_salty');
    assert.equal(getClarityGrade(2), 'clear');
    assert.equal(getClarityGrade(18), 'hazy');
    assert.equal(getClarityGrade(80), 'muddy');
  });
});
