import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAPSIZE_ANGLE_DEG,
  DEFAULT_STATE,
  addCargo,
  clearCargo,
  computePhysics,
  createSnapshot,
  emergencyRighting,
  loadBalancedPreset,
  normalizeState,
  removeCargo,
} from '../../src/tiny-harbor/model.mjs';

test('18 t solid steel block sinks because max buoyancy is far below gravity', () => {
  const res = computePhysics({
    hull: 'steel-block',
    water: 'fresh',
    cargo: { port: ['heavy'], center: [], starboard: [] },
  });
  assert.equal(res.sunk, true);
  assert.equal(res.status, 'sunk');
  assert.equal(res.cargoMassT, 0); // Steel block cannot carry cargo
  assert.ok(res.buoyancyKN < res.gravityKN);
  assert.equal(res.displacedVolumeM3, 2.3);
});

test('same 18 t of steel shaped as hollow wide cargo ship floats steadily', () => {
  const res = computePhysics({
    hull: 'wide-cargo',
    water: 'fresh',
    cargo: { port: [], center: [], starboard: [] },
  });
  assert.equal(res.sunk, false);
  assert.equal(res.status, 'safe');
  assert.equal(res.hullMassT, 18);
  assert.equal(res.buoyancyKN, res.gravityKN);
  assert.ok(res.draftM > 0.4 && res.draftM < 0.7);
  assert.equal(res.rollDeg, 0);
});

test('loading heavier cargo deepens draft and increases displaced water volume', () => {
  const empty = computePhysics({
    hull: 'wide-cargo',
    water: 'fresh',
    cargo: { port: [], center: [], starboard: [] },
  });
  let state = { ...DEFAULT_STATE, hull: 'wide-cargo', water: 'fresh', cargo: { port: [], center: [], starboard: [] } };
  state = addCargo(state, 'center', 'heavy');
  state = addCargo(state, 'port', 'heavy');
  state = addCargo(state, 'starboard', 'heavy');
  const loaded = computePhysics(state);

  assert.equal(loaded.cargoMassT, 30);
  assert.ok(loaded.draftM > empty.draftM);
  assert.ok(loaded.displacedVolumeM3 > empty.displacedVolumeM3);
  assert.equal(loaded.rollDeg, 0);
  assert.equal(loaded.status, 'safe');
});

test('asymmetric starboard load causes positive roll and triggers capsize past 28 deg', () => {
  const tilted = computePhysics({
    hull: 'wide-cargo',
    water: 'fresh',
    cargo: { port: [], center: [], starboard: ['heavy', 'heavy', 'heavy'] },
  });
  assert.ok(tilted.rollDeg >= CAPSIZE_ANGLE_DEG);
  assert.equal(tilted.status, 'capsize');

  // Narrow hull has weaker roll stability and capsizes on a single 10 t side box
  const narrowCapsize = computePhysics({
    hull: 'narrow-boat',
    water: 'fresh',
    cargo: { port: ['heavy'], center: [], starboard: [] },
  });
  assert.ok(narrowCapsize.rollDeg <= -CAPSIZE_ANGLE_DEG);
  assert.equal(narrowCapsize.status, 'capsize');
});

test('seawater (1.03 g/cm3) produces shallower draft than freshwater (1.00 g/cm3) for same load', () => {
  const cargo = { port: ['heavy', 'medium'], center: ['heavy', 'heavy'], starboard: ['heavy', 'medium'] };
  const fresh = computePhysics({ hull: 'wide-cargo', water: 'fresh', cargo });
  const sea = computePhysics({ hull: 'wide-cargo', water: 'sea', cargo });

  assert.ok(sea.draftM < fresh.draftM);
  assert.ok(sea.displacedVolumeM3 < fresh.displacedVolumeM3);
  assert.ok(sea.draftDiffCm > 0);
  assert.equal(sea.buoyancyKN, fresh.buoyancyKN);
});

test('overloading narrow boat sinks it, and emergency righting recovers to safe state', () => {
  const overloaded = computePhysics({
    hull: 'narrow-boat',
    water: 'fresh',
    cargo: { port: ['heavy', 'heavy'], center: ['heavy', 'heavy'], starboard: ['heavy', 'heavy'] },
  });
  assert.equal(overloaded.sunk, true);
  assert.equal(overloaded.status, 'sunk');

  const recoveredState = emergencyRighting({
    hull: 'narrow-boat',
    water: 'fresh',
    cargo: { port: ['heavy', 'heavy'], center: ['heavy', 'heavy'], starboard: ['heavy', 'heavy'] },
  });
  const recovered = computePhysics(recoveredState);
  assert.equal(recovered.status, 'safe');
  assert.equal(recovered.cargoMassT, 0);
});

test('cargo helpers, presets, normalization, and snapshots work cleanly', () => {
  let s = normalizeState({ hull: 'invalid', water: 'lava', cargo: { port: ['bad', 'light'] } });
  assert.equal(s.hull, 'wide-cargo');
  assert.equal(s.water, 'fresh');
  assert.deepEqual(s.cargo.port, ['light']);

  s = removeCargo(s, 'port');
  assert.deepEqual(s.cargo.port, []);

  s = loadBalancedPreset(s);
  const res = computePhysics(s);
  assert.equal(res.status, 'safe');
  assert.equal(res.rollDeg, 0);
  assert.equal(res.cargoMassT, 50);

  const snap = createSnapshot(s, res);
  assert.equal(snap.cargoMassT, 50);
  assert.equal(snap.hull, 'wide-cargo');

  s = clearCargo(s);
  assert.equal(computePhysics(s).cargoMassT, 0);
});
