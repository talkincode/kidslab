import test from 'node:test';
import assert from 'node:assert/strict';
import {
  G,
  blockSize,
  createState,
  floatOutcome,
  liquidPressure,
  patchState,
  readings,
  release,
  stepFree,
} from '../../src/pressure-buoyancy-lab/model.mjs';

const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b}`);

test('block geometry preserves volume', () => {
  for (const v of [20, 100, 200]) {
    const { side, height, area } = blockSize(v);
    near(area * height, v, 1e-9);
    near(height / side, 1.5, 1e-12);
  }
});

test('Archimedes: F_b = G - F_pull = G_displaced while hanging and partly immersed', () => {
  for (const immersion of [1, 3, 5]) {
    const s = createState({ material: 'aluminum', liquid: 'water', immersion });
    const r = readings(s);
    near(r.apparentLoss, r.overflow, 1e-12);
    near(r.buoyancy, r.overflow, 1e-12);
    near(r.buoyancy, 1000 * G * r.displacedVolume * 1e-6, 1e-12);
  }
  const full = readings(createState({ material: 'iron', immersion: 20 }));
  near(full.displacedVolume, 100, 1e-9);
  near(full.weight, 7.87 * 0.1 * G, 1e-12);
});

test('floating block in hanging mode: string slack, spring reads 0, displaced weight equals block weight', () => {
  const r = readings(createState({ material: 'wood', liquid: 'water', immersion: 20 }));
  near(r.spring, 0, 1e-12);
  near(r.overflow, r.weight, 1e-9);
});

test('free floating and sinking outcomes follow density comparison', () => {
  const cases = [
    ['wood', 'water', 'float'], ['ice', 'water', 'float'], ['ice', 'oil', 'sink'],
    ['iron', 'mercury', 'float'], ['gold', 'mercury', 'sink'], ['aluminum', 'mercury', 'float'],
    ['aluminum', 'brine', 'sink'], ['wood', 'oil', 'float'],
  ];
  for (const [material, liquid, expected] of cases) {
    let s = release(createState({ material, liquid, mode: 'free' })).state;
    assert.equal(floatOutcome(s), expected, `${material}/${liquid}`);
    for (let i = 0; i < 60 * 20; i += 1) s = stepFree(s, 1 / 60).state;
    const r = readings(s);
    if (expected === 'float') {
      near(r.buoyancy, r.weight, 2e-3);
      assert.ok(s.depth < blockSize(s.volume).height);
    } else {
      assert.ok(s.bottom, `${material}/${liquid} should rest on bottom`);
      assert.ok(r.buoyancy < r.weight);
      near(r.displacedVolume, s.volume, 1e-9);
    }
  }
});

test('liquid pressure P = ρgh grows linearly with depth and density', () => {
  near(liquidPressure(1.0, 10), 980, 1e-9);
  near(liquidPressure(13.6, 5), 13.6 * 1000 * G * 0.05, 1e-9);
  near(liquidPressure(1.2, 0), 0, 1e-12);
  near(liquidPressure(0.8, 10) * 1.5, liquidPressure(1.2, 10), 1e-9);
  near(readings(createState({ probe: 5 })).pressure, 490, 1e-9);
});

test('invalid input rejected without state change; lift restores free mode', () => {
  const s = createState();
  for (const bad of [{ material: 'copper' }, { liquid: 'milk' }, { volume: NaN }, { mode: 'quiz' }, { probe: Infinity }, { immersion: NaN }]) {
    const r = patchState(s, bad);
    assert.equal(r.ok, false);
    assert.equal(r.state, s);
  }
  assert.equal(patchState(s, { volume: 1000 }).state.volume, 200);
  assert.equal(patchState(s, { probe: -3 }).state.probe, 0);
  assert.equal(release(s).ok, false);
  let f = release(createState({ mode: 'free', material: 'gold' })).state;
  for (let i = 0; i < 600; i += 1) f = stepFree(f, 1 / 60).state;
  assert.ok(f.bottom);
});

test('dt = 0 or before release leaves free state unchanged; negative dt rejected', () => {
  const s = createState({ mode: 'free' });
  const r = stepFree(s, 0.02).state;
  assert.equal(r.depth, s.depth);
  const rel = release(s).state;
  assert.equal(stepFree(rel, 0).state.depth, rel.depth);
  assert.equal(stepFree(rel, -1).ok, false);
});
