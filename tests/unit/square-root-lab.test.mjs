import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_AREA,
  MAX_TILE_AREA,
  CHALLENGES,
  PYTHAGOREAN_PRESETS,
  formatNumber,
  parseAreaInput,
  simplifyRadical,
  analyzeArea,
  computeTileLayout,
  createBabylonianState,
  stepBabylonian,
  evaluateSideProbe,
  computePythagoreanSquare,
} from '../../src/square-root-lab/model.mjs';

test('parseAreaInput validates empty, negative, non-numeric, large, and valid numbers', () => {
  assert.deepEqual(parseAreaInput(''), { ok: false, error: 'empty' });
  assert.deepEqual(parseAreaInput('-4'), { ok: false, error: 'negative' });
  assert.deepEqual(parseAreaInput('abc'), { ok: false, error: 'invalid' });
  assert.deepEqual(parseAreaInput(MAX_AREA + 1), { ok: false, error: 'tooLarge' });
  assert.deepEqual(parseAreaInput('72'), { ok: true, value: 72 });
  assert.deepEqual(parseAreaInput('1,024.25'), { ok: true, value: 1024.25 });
  assert.deepEqual(parseAreaInput(0), { ok: true, value: 0 });
});

test('simplifyRadical extracts largest perfect square factors', () => {
  assert.deepEqual(simplifyRadical(0), { outside: 0, inside: 0, exact: true, text: '0' });
  assert.deepEqual(simplifyRadical(1), { outside: 1, inside: 1, exact: true, text: '1' });
  assert.deepEqual(simplifyRadical(49), { outside: 7, inside: 1, exact: true, text: '7' });
  assert.deepEqual(simplifyRadical(72), { outside: 6, inside: 2, exact: false, text: '6√2' });
  assert.deepEqual(simplifyRadical(20), { outside: 2, inside: 5, exact: false, text: '2√5' });
  assert.deepEqual(simplifyRadical(2), { outside: 1, inside: 2, exact: false, text: '√2' });
  assert.equal(simplifyRadical(-9), null);
  assert.equal(simplifyRadical(2.5), null);
});

test('analyzeArea handles zero, perfect squares, irrational integers, and decimal squares', () => {
  const zero = analyzeArea(0);
  assert.equal(zero.isZero, true);
  assert.equal(zero.exact, true);
  assert.equal(zero.rootRelation, '=');
  assert.equal(zero.decimalText, '0');

  const sq49 = analyzeArea(49);
  assert.equal(sq49.isPerfectSquare, true);
  assert.equal(sq49.exact, true);
  assert.equal(sq49.rootRelation, '=');
  assert.equal(sq49.lowerInt, 7);
  assert.equal(sq49.upperInt, 7);
  assert.equal(sq49.remainder, 0);

  const sq72 = analyzeArea(72);
  assert.equal(sq72.isPerfectSquare, false);
  assert.equal(sq72.exact, false);
  assert.equal(sq72.rootRelation, '≈');
  assert.equal(sq72.lowerInt, 8);
  assert.equal(sq72.upperInt, 9);
  assert.equal(sq72.remainder, 8);
  assert.equal(sq72.missingToNext, 9);
  assert.equal(sq72.radical.text, '6√2');
  assert.equal(sq72.decimalText, '8.4853');

  const decExact = analyzeArea(2.25);
  assert.equal(decExact.exact, true);
  assert.equal(decExact.rootRelation, '=');
  assert.equal(decExact.decimalText, '1.5');
});

test('computeTileLayout decomposes core square into odd layers and outer L-shape remainder + ghosts', () => {
  const perfect = computeTileLayout(16);
  assert.equal(perfect.k, 4);
  assert.equal(perfect.isPerfect, true);
  assert.deepEqual(perfect.oddLayers, [1, 3, 5, 7]);
  assert.equal(perfect.tiles.length, 16);
  assert.equal(perfect.ghostCount, 0);

  const rem20 = computeTileLayout(20);
  assert.equal(rem20.k, 4);
  assert.equal(rem20.kSq, 16);
  assert.equal(rem20.remainder, 4);
  assert.equal(rem20.ghostCount, 5);
  assert.equal(rem20.gridSpan, 5);
  const coreCount = rem20.tiles.filter((t) => t.kind === 'core').length;
  const remCount = rem20.tiles.filter((t) => t.kind === 'remainder').length;
  const ghostCount = rem20.tiles.filter((t) => t.kind === 'ghost').length;
  assert.equal(coreCount, 16);
  assert.equal(remCount, 4);
  assert.equal(ghostCount, 5);
  assert.equal(coreCount + remCount + ghostCount, 25);

  assert.equal(computeTileLayout(0), null);
  assert.equal(computeTileLayout(MAX_TILE_AREA + 1), null);
});

test('Babylonian iteration converges quadratically to √A while preserving area A', () => {
  let st = createBabylonianState(20, 10);
  assert.equal(st.a, 10);
  assert.equal(st.b, 2);
  assert.ok(Math.abs(st.a * st.b - 20) < 1e-9);

  for (let i = 0; i < 6; i += 1) {
    st = stepBabylonian(st);
    assert.ok(Math.abs(st.a * st.b - 20) < 1e-9);
  }
  assert.equal(st.converged, true);
  assert.ok(Math.abs(st.a - Math.sqrt(20)) < 1e-7);
  assert.equal(st.history.length, 7);
});

test('evaluateSideProbe accurately reports lt, eq, and gt relations', () => {
  const lt = evaluateSideProbe(20, 4.0);
  assert.equal(lt.relation, 'lt');
  assert.equal(lt.trialArea, 16);

  const gt = evaluateSideProbe(20, 5.0);
  assert.equal(gt.relation, 'gt');
  assert.equal(gt.trialArea, 25);

  const eq = evaluateSideProbe(16, 4.0);
  assert.equal(eq.relation, 'eq');
  assert.equal(eq.error, 0);
});

test('computePythagoreanSquare produces exact area p² + q² and valid inscribed corners', () => {
  const sq5 = computePythagoreanSquare(2, 1);
  assert.equal(sq5.frameSize, 3);
  assert.equal(sq5.frameArea, 9);
  assert.equal(sq5.fourTrianglesArea, 4);
  assert.equal(sq5.area, 5);
  assert.equal(sq5.radical.text, '√5');
  assert.equal(sq5.exact, false);
  assert.equal(sq5.corners.length, 4);
  assert.equal(sq5.triangles.length, 4);

  const sq25 = computePythagoreanSquare(3, 4);
  assert.equal(sq25.area, 25);
  assert.equal(sq25.exact, true);
  assert.equal(sq25.radical.text, '5');

  assert.ok(PYTHAGOREAN_PRESETS.length >= 5);
  assert.equal(CHALLENGES.length, 6);
  assert.equal(formatNumber(4.4721359, 4), '4.4721');
});
