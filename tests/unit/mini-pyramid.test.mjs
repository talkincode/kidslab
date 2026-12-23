import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  LEVER_LIFT_HEIGHT,
  LEVER_TOTAL_LENGTH,
  MAX_LOG_ENTRIES,
  TARGET_HEIGHT,
  WORKER_MAX_FORCE,
  appendLogEntry,
  computeLeverMetrics,
  computeMetrics,
  computePulleyMetrics,
  computeRampMetrics,
  createDefaultState,
  createLogEntry,
  deserializeState,
  sanitizeState,
  serializeState,
} from '../../src/mini-pyramid/model.mjs';

describe('mini-pyramid physics model', () => {
  it('conserves ideal work on inclined ramp while trading force for distance', () => {
    const steep = computeRampMetrics(1200, 4.5, false);
    const gentle = computeRampMetrics(1200, 10.0, false);

    assert.equal(steep.actualForce, 800);
    assert.equal(steep.canLift, false);
    assert.equal(steep.verdictKey, 'ramp-steep');
    assert.equal(steep.idealWork, 3600);
    assert.equal(steep.actualWork, 3600);

    assert.equal(gentle.actualForce, 360);
    assert.equal(gentle.distance, 10);
    assert.equal(gentle.canLift, true);
    assert.equal(gentle.idealWork, 3600);
    assert.equal(gentle.actualWork, 3600);
    assert.ok(gentle.angleDeg < steep.angleDeg);
  });

  it('increases real force and work when ramp friction is enabled', () => {
    const ideal = computeRampMetrics(1200, 10.0, false);
    const real = computeRampMetrics(1200, 10.0, true);
    assert.ok(real.actualForce > ideal.actualForce);
    assert.ok(real.actualWork > ideal.idealWork);
    assert.ok(real.extraWork > 0);
    assert.ok(real.efficiency < 1);
  });

  it('classifies lever types and conserves ideal work across fulcrum positions', () => {
    const forceSaving = computeLeverMetrics(1200, 6.0, false);
    assert.equal(forceSaving.loadArm, 2.0);
    assert.equal(forceSaving.leverClass, 'force-saving');
    assert.equal(forceSaving.actualForce, 400);
    assert.equal(forceSaving.distance, 3.0);
    assert.equal(forceSaving.idealWork, 1200 * LEVER_LIFT_HEIGHT);
    assert.equal(forceSaving.actualWork, 1200);
    assert.equal(forceSaving.canLift, true);

    const equalArm = computeLeverMetrics(1200, LEVER_TOTAL_LENGTH / 2, false);
    assert.equal(equalArm.leverClass, 'equal');
    assert.equal(equalArm.actualForce, 1200);
    assert.equal(equalArm.canLift, false);

    const highForce = computeLeverMetrics(1200, 2.0, false);
    assert.equal(highForce.leverClass, 'distance-saving');
    assert.equal(highForce.actualForce, 3600);
    assert.equal(highForce.canLift, false);
    assert.equal(highForce.verdictKey, 'lever-effort-short');
  });

  it('scales pulley force by 1/n and rope distance by n while conserving ideal work', () => {
    const fixed = computePulleyMetrics(1200, 1, false);
    assert.equal(fixed.isFixedOnly, true);
    assert.equal(fixed.actualForce, 1200);
    assert.equal(fixed.distance, TARGET_HEIGHT);
    assert.equal(fixed.canLift, false);
    assert.equal(fixed.verdictKey, 'pulley-fixed-only');

    const fourStrand = computePulleyMetrics(1200, 4, false);
    assert.equal(fourStrand.actualForce, 300);
    assert.equal(fourStrand.distance, TARGET_HEIGHT * 4);
    assert.equal(fourStrand.idealWork, 3600);
    assert.equal(fourStrand.actualWork, 3600);
    assert.equal(fourStrand.canLift, true);
    assert.ok(fourStrand.actualForce <= WORKER_MAX_FORCE);

    const fourFriction = computePulleyMetrics(1200, 4, true);
    assert.ok(fourFriction.actualWork > fourStrand.actualWork);
  });

  it('sanitizes, serializes, deserializes state and caps log entries', () => {
    const defaults = createDefaultState();
    assert.equal(defaults.machine, 'ramp');
    assert.equal(defaults.stoneWeight, 1200);

    const weird = sanitizeState({
      machine: 'unknown',
      stoneWeight: 9999,
      rampLength: 99,
      effortArm: 0.1,
      pulleyStrands: 10,
      frictionEnabled: 1,
      showForces: false,
    });
    assert.equal(weird.machine, 'ramp');
    assert.equal(weird.stoneWeight, 1200);
    assert.equal(weird.rampLength, 12);
    assert.equal(weird.effortArm, 2);
    assert.equal(weird.pulleyStrands, 4);
    assert.equal(weird.frictionEnabled, true);
    assert.equal(weird.showForces, false);

    let logs = [];
    for (let i = 0; i < MAX_LOG_ENTRIES + 4; i += 1) {
      const entry = createLogEntry(defaults, computeMetrics(defaults));
      logs = appendLogEntry(logs, entry);
    }
    assert.equal(logs.length, MAX_LOG_ENTRIES);

    const roundTrip = deserializeState(serializeState({ ...defaults, machine: 'pulley', pulleyStrands: 4, logs }));
    assert.equal(roundTrip.machine, 'pulley');
    assert.equal(roundTrip.pulleyStrands, 4);
    assert.equal(roundTrip.logs.length, MAX_LOG_ENTRIES);
    assert.equal(deserializeState('invalid-json').machine, 'ramp');
  });
});
