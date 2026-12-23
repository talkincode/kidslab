import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialState,
  cloneState,
  setMode,
  setRgb,
  applyRgbPreset,
  setCmy,
  applyCmyPreset,
  setPrism,
  computeRgbMix,
  computeCmyMix,
  cauchyIndex,
  tracePrismRay,
  computePrismSpectrum,
  buildSnapshotEntry,
  appendLog,
  clearLogs,
} from '../../src/rainbow-stage/model.mjs';

describe('rainbow-stage optical physics model', () => {
  it('computes RGB additive light mixtures accurately', () => {
    const white = computeRgbMix({ r: 100, g: 100, b: 100 });
    assert.equal(white.colorKey, 'white');
    assert.equal(white.hex, '#ffffff');
    assert.equal(white.luminance, 100);

    const yellow = computeRgbMix({ r: 100, g: 100, b: 0 });
    assert.equal(yellow.colorKey, 'yellow');
    assert.equal(yellow.hex, '#ffff00');

    const cyan = computeRgbMix({ r: 0, g: 100, b: 100 });
    assert.equal(cyan.colorKey, 'cyan');
    assert.equal(cyan.hex, '#00ffff');

    const magenta = computeRgbMix({ r: 100, g: 0, b: 100 });
    assert.equal(magenta.colorKey, 'magenta');
    assert.equal(magenta.hex, '#ff00ff');

    const dark = computeRgbMix({ r: 0, g: 0, b: 0 });
    assert.equal(dark.colorKey, 'dark');
    assert.equal(dark.luminance, 0);
  });

  it('computes CMY subtractive pigment absorption accurately', () => {
    const green = computeCmyMix({ c: 100, m: 0, y: 100 });
    assert.equal(green.colorKey, 'green');
    assert.ok(green.g255 > green.r255 && green.g255 > green.b255);
    assert.deepEqual(green.reflected, ['G']);

    const red = computeCmyMix({ c: 0, m: 100, y: 100 });
    assert.equal(red.colorKey, 'red');
    assert.ok(red.r255 > red.g255 && red.r255 > red.b255);

    const blue = computeCmyMix({ c: 100, m: 100, y: 0 });
    assert.equal(blue.colorKey, 'blue');
    assert.ok(blue.b255 > red.b255);

    const charcoal = computeCmyMix({ c: 100, m: 100, y: 100 });
    assert.equal(charcoal.colorKey, 'charcoal');
    assert.ok(charcoal.luminance < 15);

    const paper = computeCmyMix({ c: 0, m: 0, y: 0 });
    assert.equal(paper.colorKey, 'paper');
    assert.equal(paper.luminance, 100);
  });

  it('follows Cauchy dispersion and Snell law: violet bends more than red, flint > crown', () => {
    const nRedFlint = cauchyIndex('flint', 660);
    const nVioletFlint = cauchyIndex('flint', 415);
    assert.ok(nVioletFlint > nRedFlint);

    const redRay = tracePrismRay(48, 'flint', 660);
    const violetRay = tracePrismRay(48, 'flint', 415);
    assert.equal(redRay.tir, false);
    assert.equal(violetRay.tir, false);
    assert.ok(violetRay.deviationDeg > redRay.deviationDeg);

    const crownSpec = computePrismSpectrum({ incidentDeg: 48, material: 'crown', filter: 'white' });
    const flintSpec = computePrismSpectrum({ incidentDeg: 48, material: 'flint', filter: 'white' });
    assert.equal(crownSpec.visibleCount, 7);
    assert.equal(flintSpec.visibleCount, 7);
    assert.ok(flintSpec.angularSpreadDeg > crownSpec.angularSpreadDeg);
  });

  it('filters prism spectrum bands correctly for white, rg, and bv', () => {
    const white = computePrismSpectrum({ incidentDeg: 48, material: 'flint', filter: 'white' });
    assert.equal(white.visibleCount, 7);

    const rg = computePrismSpectrum({ incidentDeg: 48, material: 'flint', filter: 'rg' });
    assert.equal(rg.visibleCount, 4); // red, orange, yellow, green
    assert.equal(rg.rays.find((r) => r.id === 'red').transmitted, true);
    assert.equal(rg.rays.find((r) => r.id === 'violet').transmitted, false);

    const bv = computePrismSpectrum({ incidentDeg: 48, material: 'flint', filter: 'bv' });
    assert.equal(bv.visibleCount, 3); // cyan, blue, violet
    assert.equal(bv.rays.find((r) => r.id === 'violet').transmitted, true);
    assert.equal(bv.rays.find((r) => r.id === 'red').transmitted, false);
  });

  it('manages state transitions, presets, cloning, and logbook snapshots cleanly', () => {
    let s = createInitialState();
    s = applyRgbPreset(s, 'yellow');
    assert.equal(s.mode, 'rgb');
    assert.equal(s.rgb.b, 0);

    s = applyCmyPreset(s, 'green');
    assert.equal(s.mode, 'cmy');
    assert.equal(s.cmy.c, 100);
    assert.equal(s.cmy.y, 100);

    s = setMode(s, 'prism');
    s = setPrism(s, { incidentDeg: 55, material: 'crown', filter: 'rg' });
    assert.equal(s.prism.incidentDeg, 55);
    assert.equal(s.prism.material, 'crown');

    const snap = buildSnapshotEntry(s);
    assert.equal(snap.mode, 'prism');
    assert.equal(snap.visibleCount, 4);

    s = appendLog(s, snap);
    assert.equal(s.logs.length, 1);

    const copy = cloneState(s);
    copy.logs.push({ mode: 'rgb' });
    assert.equal(s.logs.length, 1);

    s = clearLogs(s);
    assert.equal(s.logs.length, 0);
  });
});
