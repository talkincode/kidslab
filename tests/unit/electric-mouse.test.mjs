import assert from 'node:assert/strict';
import test from 'node:test';

import {
  BATTERY_INTERNAL_R,
  BULB_R,
  FUSE_BLOW_CURRENT,
  createDefaultState,
  deserializeState,
  evaluateCircuit,
  recordMaterialTest,
  serializeState,
} from '../../src/electric-mouse/model.mjs';

test('closed material loop with copper key lights Bulb A using Ohm law', () => {
  const res = evaluateCircuit({
    ...createDefaultState(),
    mode: 'material',
    batteryCount: 2, // 3.0 V
    switchClosed: true,
    materialId: 'copper', // 0.1 Ohm
  });
  const expectedI = 3.0 / (BATTERY_INTERNAL_R + BULB_R + 0.1);
  assert.equal(res.status, 'active');
  assert.ok(Math.abs(res.totalCurrent - expectedI) < 1e-6);
  assert.ok(res.bulbABrightness > 0.65);
  assert.equal(res.materialCategory, 'conductor');
});

test('open knife switch drops current and brightness to zero', () => {
  const res = evaluateCircuit({
    ...createDefaultState(),
    switchClosed: false,
  });
  assert.equal(res.status, 'open');
  assert.equal(res.totalCurrent, 0);
  assert.equal(res.bulbABrightness, 0);
});

test('insulator (rubber/wood/glass) blocks current while weak conductors (graphite/saltwater) glow dimly', () => {
  const rubber = evaluateCircuit({ ...createDefaultState(), materialId: 'rubber' });
  assert.equal(rubber.status, 'insulator');
  assert.equal(rubber.totalCurrent, 0);
  assert.equal(rubber.bulbABrightness, 0);

  const graphite = evaluateCircuit({ ...createDefaultState(), materialId: 'graphite' });
  assert.equal(graphite.status, 'active');
  assert.equal(graphite.materialCategory, 'weak');
  assert.ok(graphite.totalCurrent > 0.1 && graphite.totalCurrent < 0.2);
  assert.ok(graphite.bulbABrightness > 0.2 && graphite.bulbABrightness < 0.55);

  const saltwater = evaluateCircuit({ ...createDefaultState(), materialId: 'saltwater' });
  assert.equal(saltwater.status, 'active');
  assert.equal(saltwater.materialCategory, 'weak');
  assert.ok(saltwater.bulbABrightness > 0.05 && saltwater.bulbABrightness < graphite.bulbABrightness);
});

test('series bulbs split voltage and unscrewing Bulb A extinguishes Bulb B too', () => {
  const both = evaluateCircuit({
    ...createDefaultState(),
    mode: 'series',
    batteryCount: 2,
    bulbAInstalled: true,
    bulbBInstalled: true,
  });
  assert.equal(both.status, 'active');
  assert.ok(Math.abs(both.bulbAVoltage - both.bulbBVoltage) < 1e-6);
  assert.ok(both.bulbAVoltage > 1.4 && both.bulbAVoltage < 1.5);

  const aOut = evaluateCircuit({
    ...createDefaultState(),
    mode: 'series',
    batteryCount: 2,
    bulbAInstalled: false,
    bulbBInstalled: true,
  });
  assert.equal(aOut.status, 'open');
  assert.equal(aOut.totalCurrent, 0);
  assert.equal(aOut.bulbBBrightness, 0);
});

test('parallel bulbs share full voltage, sum currents, and unscrewing Bulb A leaves Bulb B bright', () => {
  const both = evaluateCircuit({
    ...createDefaultState(),
    mode: 'parallel',
    batteryCount: 2,
    bulbAInstalled: true,
    bulbBInstalled: true,
  });
  assert.equal(both.status, 'active');
  assert.ok(Math.abs(both.bulbACurrent + both.bulbBCurrent - both.totalCurrent) < 1e-6);
  assert.ok(both.bulbABrightness > 0.65 && both.bulbBBrightness > 0.65);

  const aOut = evaluateCircuit({
    ...createDefaultState(),
    mode: 'parallel',
    batteryCount: 2,
    bulbAInstalled: false,
    bulbBInstalled: true,
  });
  assert.equal(aOut.status, 'active');
  assert.equal(aOut.bulbACurrent, 0);
  assert.ok(aOut.bulbBBrightness > 0.65);
});

test('short-circuit bypass exceeds 2.5A threshold and trips the fuse', () => {
  const trip = evaluateCircuit({
    ...createDefaultState(),
    batteryCount: 2,
    switchClosed: true,
    shortBypass: true,
    fuseIntact: true,
  });
  assert.equal(trip.wouldBlowFuse, true);
  assert.ok(trip.prospectiveCurrent > FUSE_BLOW_CURRENT);
  assert.equal(trip.status, 'short_trip');

  const blown = evaluateCircuit({
    ...createDefaultState(),
    fuseIntact: false,
    lastBlowCurrent: trip.prospectiveCurrent,
  });
  assert.equal(blown.status, 'blown');
  assert.equal(blown.totalCurrent, 0);
});

test('material test log records real materials and state serializes cleanly', () => {
  const copperEval = evaluateCircuit({ ...createDefaultState(), materialId: 'copper' });
  const wireEval = evaluateCircuit({ ...createDefaultState(), materialId: 'wire' });
  let log = recordMaterialTest([], copperEval);
  log = recordMaterialTest(log, wireEval); // wire is not a test material
  assert.equal(log.length, 1);
  assert.equal(log[0].id, 'copper');
  assert.equal(log[0].category, 'conductor');

  const raw = serializeState({ ...createDefaultState(), mode: 'parallel', batteryCount: 3, testedMaterials: log });
  const restored = deserializeState(raw);
  assert.equal(restored.mode, 'parallel');
  assert.equal(restored.batteryCount, 3);
  assert.equal(restored.testedMaterials.length, 1);
});
