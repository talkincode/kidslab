import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SYNODIC_MONTH,
  SIDEREAL_MONTH,
  ORBIT_TILT_DEG,
  PHASES,
  normalizeDay,
  dayToPhaseAngle,
  illuminationFraction,
  illuminationPercent,
  classifyPhase,
  lunarDateInfo,
  tideState,
  eclipseState,
  moonTransitTimes,
  moonOrbitPosition,
  evaluateChallenge,
  computeSnapshot,
  formatLogEntry,
  serializeLogs,
  deserializeLogs,
} from '../../src/wolf-calendar/model.mjs';

describe('wolf-calendar astronomical model', () => {
  it('uses accurate synodic/sidereal constants and normalizes days', () => {
    assert.ok(Math.abs(SYNODIC_MONTH - 29.530588) < 1e-6);
    assert.ok(SYNODIC_MONTH > SIDEREAL_MONTH);
    assert.ok(Math.abs(ORBIT_TILT_DEG - 5.145) < 0.01);
    assert.equal(normalizeDay(0), 0);
    assert.ok(Math.abs(normalizeDay(SYNODIC_MONTH) - 0) < 1e-9);
    assert.ok(Math.abs(normalizeDay(-1) - (SYNODIC_MONTH - 1)) < 1e-9);
    assert.equal(normalizeDay(Number.NaN), 0);
  });

  it('computes accurate phase angles and illumination across 8 classic phases', () => {
    assert.equal(illuminationPercent(0), 0);
    assert.equal(illuminationPercent(SYNODIC_MONTH / 4), 50);
    assert.equal(illuminationPercent(SYNODIC_MONTH / 2), 100);
    assert.equal(illuminationPercent((SYNODIC_MONTH * 3) / 4), 50);
    assert.ok(Math.abs(dayToPhaseAngle(SYNODIC_MONTH / 2) - Math.PI) < 1e-9);
    assert.ok(illuminationFraction(SYNODIC_MONTH / 8) > 0.1 && illuminationFraction(SYNODIC_MONTH / 8) < 0.2);

    for (const p of PHASES) {
      const c = classifyPhase(p.centerDay);
      assert.equal(c.id, p.id);
    }
  });

  it('maps synodic days to lunar calendar dates 初一..三十', () => {
    assert.equal(lunarDateInfo(0).zh, '农历初一');
    assert.equal(lunarDateInfo(7.4).zh, '农历初八');
    assert.equal(lunarDateInfo(14.77).zh, '农历十五');
    assert.equal(lunarDateInfo(29.2).zh, '农历三十');
  });

  it('computes spring tides at New/Full Moon and neap tides at Quarters', () => {
    const tNew = tideState(0);
    const tFull = tideState(SYNODIC_MONTH / 2);
    const tFirstQ = tideState(SYNODIC_MONTH / 4);
    const tLastQ = tideState((SYNODIC_MONTH * 3) / 4);
    assert.equal(tNew.id, 'spring');
    assert.equal(tFull.id, 'spring');
    assert.equal(tFirstQ.id, 'neap');
    assert.equal(tLastQ.id, 'neap');
    assert.ok(tFull.bulgeScale > tFirstQ.bulgeScale);
  });

  it('avoids eclipses when tilted and triggers lunar/solar eclipses when aligned', () => {
    // Tilted: no eclipse even at exact Full/New Moon
    assert.equal(eclipseState(SYNODIC_MONTH / 2, false).type, 'none');
    assert.equal(eclipseState(0, false).type, 'none');

    // Aligned: Full Moon -> Total Lunar Eclipse, New Moon -> Solar Eclipse
    const totalLunar = eclipseState(SYNODIC_MONTH / 2, true);
    assert.equal(totalLunar.type, 'lunar-total');
    assert.ok(totalLunar.intensity > 0.8);

    const solar = eclipseState(0, true);
    assert.equal(solar.type, 'solar');
    assert.ok(solar.intensity > 0.8);

    // Aligned at First Quarter: no eclipse
    assert.equal(eclipseState(SYNODIC_MONTH / 4, true).type, 'none');
  });

  it('positions Moon counter-clockwise from North Pole with tilt clearance', () => {
    const pNew = moonOrbitPosition(0, true, 10);
    const pQ1 = moonOrbitPosition(SYNODIC_MONTH / 4, true, 10);
    const pFull = moonOrbitPosition(SYNODIC_MONTH / 2, true, 10);
    assert.ok(Math.abs(pNew.x + 10) < 1e-6 && Math.abs(pNew.y) < 1e-6);
    assert.ok(Math.abs(pQ1.z - 10) < 1e-6);
    assert.ok(Math.abs(pFull.x - 10) < 1e-6);

    const pFullTilted = moonOrbitPosition(SYNODIC_MONTH / 2, false, 10);
    assert.ok(Math.abs(pFullTilted.y) > 1.5, 'tilted Full Moon clears ecliptic plane');
  });

  it('computes transit times, challenge evaluation, and log serialization', () => {
    const tFull = moonTransitTimes(SYNODIC_MONTH / 2);
    assert.equal(tFull.rise, '18:00');
    assert.equal(tFull.transit, '00:00');
    assert.equal(tFull.set, '06:00');

    assert.equal(evaluateChallenge('full', 14.8).matched, true);
    assert.equal(evaluateChallenge('full', 0.2).matched, false);

    const snap = computeSnapshot({ day: 14.77, aligned: true });
    const entry = formatLogEntry(snap);
    const raw = serializeLogs([entry]);
    const restored = deserializeLogs(raw);
    assert.equal(restored.length, 1);
    assert.equal(restored[0].phaseId, 'full');
    assert.equal(restored[0].eclipseType, 'lunar-total');
    assert.deepEqual(deserializeLogs('not-json'), []);
  });
});
