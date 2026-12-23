import test from 'node:test';
import assert from 'node:assert/strict';

import {
  P0_KPA,
  TIRE_MAX_PUMPS,
  TIRE_OVERPRESSURE_PUMPS,
  TIRE_SAFE_RELIEF_PUMPS,
  computeAirPhysics,
  createDefaultState,
  createLogSnapshot,
  deserializeLogs,
  normalizeState,
  pumpTire,
  releasePiston,
  serializeLogs,
  ventTire,
} from '../../src/air-garage/model.mjs';

test('default state starts at sealed piston rig at standard atmospheric pressure', () => {
  const s = createDefaultState();
  const res = computeAirPhysics(s);
  assert.equal(res.state.rig, 'piston');
  assert.equal(res.state.pistonSealed, true);
  assert.equal(res.state.particleView, true);
  assert.equal(res.active.pressureKpa, P0_KPA);
  assert.equal(res.active.pressureAtm, 1);
  assert.equal(res.piston.reboundForceN, 0);
  assert.equal(res.piston.statusKey, 'piston_idle');
});

test('sealed piston follows Boyle law P * V = const and builds rebound force', () => {
  const half = computeAirPhysics({ rig: 'piston', pistonSealed: true, pistonVolumePct: 50 });
  assert.equal(half.piston.pressureKpa, 202.6);
  assert.equal(half.piston.pressureAtm, 2);
  assert.ok(half.piston.reboundForceN > 20);
  assert.equal(half.piston.statusKey, 'piston_compressed');

  const quarter = computeAirPhysics({ rig: 'piston', pistonSealed: true, pistonVolumePct: 25 });
  assert.equal(quarter.piston.pressureKpa, 405.2);
  assert.equal(quarter.piston.pressureAtm, 4);
  assert.equal(quarter.piston.statusKey, 'piston_high_pressure');
  assert.ok(quarter.piston.reboundForceN > half.piston.reboundForceN);

  const rel = releasePiston(quarter.state);
  assert.equal(rel.rebounded, true);
  assert.equal(rel.state.pistonVolumePct, 100);
});

test('open vent piston lets air escape, keeps 101.3 kPa, and has zero rebound force', () => {
  const open = computeAirPhysics({ rig: 'piston', pistonSealed: false, pistonVolumePct: 35 });
  assert.equal(open.piston.pressureKpa, P0_KPA);
  assert.equal(open.piston.reboundForceN, 0);
  assert.equal(open.piston.statusKey, 'piston_vented');
  assert.ok(open.piston.moleculeCount < 48);

  const rel = releasePiston(open.state);
  assert.equal(rel.rebounded, false);
  assert.equal(rel.state.pistonVolumePct, 35);
});

test('tire pump increases molecules and pressure monotonically, warns on overpressure, and safety-relieves', () => {
  const flat = computeAirPhysics({ rig: 'tire', tirePumps: 0 });
  const opt = computeAirPhysics({ rig: 'tire', tirePumps: 8 });
  const red = computeAirPhysics({ rig: 'tire', tirePumps: TIRE_OVERPRESSURE_PUMPS });

  assert.equal(flat.tire.statusKey, 'tire_flat');
  assert.equal(flat.tire.pressureKpa, P0_KPA);
  assert.equal(opt.tire.statusKey, 'tire_optimal');
  assert.ok(opt.tire.pressureKpa > flat.tire.pressureKpa);
  assert.ok(opt.tire.fullness > flat.tire.fullness);
  assert.equal(red.tire.overpressure, true);
  assert.equal(red.tire.statusKey, 'tire_overpressure');

  // Pumping at max triggers safe relief valve rather than jamming
  const atMax = pumpTire({ rig: 'tire', tirePumps: TIRE_MAX_PUMPS });
  assert.equal(atMax.relieved, true);
  assert.equal(atMax.state.tirePumps, TIRE_SAFE_RELIEF_PUMPS);

  const vented = ventTire(opt.state, 3);
  assert.equal(vented.tirePumps, 5);
  assert.equal(ventTire(opt.state).tirePumps, 0);
});

test('thermal expansion rig increases balloon volume and molecular speed with temperature', () => {
  const ice = computeAirPhysics({ rig: 'thermal', temperatureC: 0 });
  const room = computeAirPhysics({ rig: 'thermal', temperatureC: 22 });
  const hot = computeAirPhysics({ rig: 'thermal', temperatureC: 85 });

  assert.equal(ice.thermal.bathKey, 'ice');
  assert.equal(ice.thermal.statusKey, 'thermal_cold');
  assert.equal(room.thermal.bathKey, 'room');
  assert.equal(room.thermal.balloonVolumeRatio, 1);
  assert.equal(hot.thermal.bathKey, 'hot');
  assert.equal(hot.thermal.statusKey, 'thermal_hot');

  assert.ok(ice.thermal.balloonVolumeRatio < room.thermal.balloonVolumeRatio);
  assert.ok(hot.thermal.balloonVolumeRatio > room.thermal.balloonVolumeRatio);
  assert.ok(hot.thermal.speedFactor > room.thermal.speedFactor);
  assert.ok(ice.thermal.speedFactor < room.thermal.speedFactor);
  assert.ok(hot.thermal.pressureKpa > ice.thermal.pressureKpa);
});

test('normalizeState clamps invalid inputs and log snapshots serialize cleanly', () => {
  const clamped = normalizeState({
    rig: 'invalid',
    pistonVolumePct: 5,
    tirePumps: 99,
    temperatureC: -40,
  });
  assert.equal(clamped.rig, 'piston');
  assert.equal(clamped.pistonVolumePct, 25);
  assert.equal(clamped.tirePumps, TIRE_MAX_PUMPS);
  assert.equal(clamped.temperatureC, 0);

  const snap = createLogSnapshot(computeAirPhysics({ rig: 'thermal', temperatureC: 85 }));
  const raw = serializeLogs([snap]);
  const parsed = deserializeLogs(raw);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].rig, 'thermal');
  assert.equal(parsed[0].pressureKpa, snap.pressureKpa);
  assert.deepEqual(deserializeLogs('bad-json'), []);
});
