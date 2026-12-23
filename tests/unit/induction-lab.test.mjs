import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CIRCUIT_RESISTANCE,
  createState,
  fluxLinkage,
  fluxPerTurn,
  magnetNearPole,
  coilFacePole,
  moveTo,
  patchState,
  poleFluxNumeric,
  poleFluxOnAxis,
  startPulse,
  step,
} from '../../src/induction-lab/model.mjs';

const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b}`);

test('analytic on-axis pole flux matches numerical disk integration', () => {
  for (const [xp, xt] of [[0.1, 0], [-0.1, 0], [0.05, 0.02], [-0.2, -0.04]]) {
    const a = poleFluxOnAxis(260, xp, xt, 0.032);
    const n = poleFluxNumeric(260, xp, 0, xt, 0.032);
    assert.ok(Math.abs(a - n) / Math.abs(a) < 0.01, `${xp},${xt}: ${a} vs ${n}`);
  }
});

test('flux per turn peaks when the magnet is centred and is symmetric', () => {
  const s = createState();
  const at = (x, polarity = 1) => fluxPerTurn({ ...s, x, polarity });
  assert.ok(Math.abs(at(0)) > Math.abs(at(0.1)));
  assert.ok(Math.abs(at(0.1)) > Math.abs(at(0.2)));
  close(at(0.15), at(-0.15), 1e-12);
  close(at(0.1, -1), -at(0.1, 1), 1e-12);
  // 磁铁在线圈内部时磁通不改变符号（B 法向连续）
  assert.ok(at(0.1) < 0 && at(0.03) < 0 && at(0) < 0);
});

test('flux linkage is proportional to turns N', () => {
  const s = createState({ x: 0.1 });
  close(fluxLinkage({ ...s, turns: 400 }), 2 * fluxLinkage({ ...s, turns: 200 }), 1e-12);
  close(fluxLinkage({ ...s, turns: 200 }), 2 * fluxLinkage({ ...s, turns: 100 }), 1e-12);
});

test('Lenz: N pole approaching from the right makes the coil face an N pole (repel); leaving makes S (attract)', () => {
  let s = createState({ x: 0.22 });
  assert.equal(magnetNearPole(s), 'N');
  for (let i = 0; i < 4; i += 1) s = moveTo(s, s.x - 0.01, 1 / 60).state;
  assert.ok(s.emf > 0);
  assert.equal(coilFacePole(s), 'N');
  for (let i = 0; i < 4; i += 1) s = moveTo(s, s.x + 0.01, 1 / 60).state;
  assert.ok(s.emf < 0);
  assert.equal(coilFacePole(s), 'S');
});

test('flipping the magnet reverses the induced emf for the same motion', () => {
  const run = (polarity) => {
    let s = createState({ x: 0.22, polarity });
    for (let i = 0; i < 4; i += 1) s = moveTo(s, s.x - 0.01, 1 / 60).state;
    return s.emf;
  };
  close(run(1), -run(-1), 1e-12);
});

test('quick insert and quick pull-out give opposite peak emfs of equal magnitude', () => {
  const peak = (kind) => {
    let s = startPulse(createState(), kind).state;
    let p = 0;
    let guard = 0;
    while (s.pulse && guard < 600) {
      s = step(s, 1 / 60).state;
      if (Math.abs(s.emf) > Math.abs(p)) p = s.emf;
      guard += 1;
    }
    assert.equal(s.pulse, null);
    return p;
  };
  const a = peak('insert');
  const b = peak('extract');
  assert.ok(a * b < 0);
  close(Math.abs(a), Math.abs(b), 1e-9);
});

test('emf equals -Δ(NΦ)/Δt and current equals emf / R', () => {
  let s = createState({ mode: 'oscillate', freq: 0.8 });
  for (let i = 0; i < 20; i += 1) {
    const prev = s.fluxLinkage;
    const r = step(s, 1 / 120);
    s = r.state;
    close(s.emf, -(s.fluxLinkage - prev) / (1 / 120), 1e-9);
    close(s.current, s.emf / CIRCUIT_RESISTANCE, 1e-12);
  }
});

test('peak emf scales with turns and with frequency', () => {
  const peak = (patch) => {
    let s = createState({ mode: 'oscillate', ...patch });
    let p = 0;
    for (let i = 0; i < 600; i += 1) { s = step(s, 1 / 240).state; p = Math.max(p, Math.abs(s.emf)); }
    return p;
  };
  const p100 = peak({ turns: 100, freq: 0.5 });
  const p400 = peak({ turns: 400, freq: 0.5 });
  assert.ok(Math.abs(p400 / p100 - 4) < 0.02, `ratio ${p400 / p100}`);
  const f1 = peak({ freq: 0.5 });
  const f2 = peak({ freq: 1.0 });
  assert.ok(Math.abs(f2 / f1 - 2) < 0.03, `ratio ${f2 / f1}`);
});

test('generator mode produces alternating emf that reverses sign', () => {
  let s = createState({ mode: 'generator', freq: 1 });
  let pos = false; let neg = false;
  for (let i = 0; i < 120; i += 1) {
    s = step(s, 1 / 60).state;
    if (s.emf > 1e-4) pos = true;
    if (s.emf < -1e-4) neg = true;
  }
  assert.ok(pos && neg);
});

test('invalid input is rejected without changing state; pause freezes emf and resume recovers', () => {
  const s = createState();
  for (const bad of [{ turns: 150 }, { area: 'huge' }, { mode: 'exam' }, { polarity: 0 }, { x: NaN }, { freq: Infinity }]) {
    const r = patchState(s, bad);
    assert.equal(r.ok, false);
    assert.equal(r.state, s);
  }
  assert.equal(moveTo(s, NaN, 0.1).ok, false);
  assert.equal(startPulse(s, 'shake').ok, false);
  assert.equal(step(s, -1).ok, false);
  let o = createState({ mode: 'oscillate' });
  o = patchState(o, { running: false }).state;
  const x0 = o.x;
  o = step(o, 0.02).state;
  assert.equal(o.x, x0);
  assert.equal(o.emf, 0);
  o = patchState(o, { running: true }).state;
  o = step(o, 0.02).state;
  assert.notEqual(o.x, x0);
});

test('area options change the flux; larger coil intercepts less net flux of the short magnet at centre', () => {
  const s = createState({ x: 0 });
  const f = (area) => Math.abs(fluxPerTurn({ ...s, area }));
  assert.ok(f('small') > f('medium') && f('medium') > f('large'));
});
