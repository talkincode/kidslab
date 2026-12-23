import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_OBSERVATIONS,
  NOTE_PRESETS,
  SOURCES,
  WAVEFORMS,
  addObservation,
  clearObservations,
  computeMetrics,
  createInitialState,
  deserializeState,
  evaluateWave,
  nearestNote,
  sampleWaveform,
  sanitizeState,
  serializeState,
  setAmplitude,
  setFrequency,
  setMuted,
  setSource,
  setTemp,
  setVacuum,
  setWaveform,
  speedOfSound,
} from '../../src/wave-band/model.mjs';

test('speedOfSound follows v = 331 + 0.6*T and clamps temperature', () => {
  assert.equal(speedOfSound(20), 343);
  assert.equal(speedOfSound(0), 331);
  assert.equal(speedOfSound(40), 355);
  assert.equal(speedOfSound(-50), 331);
  assert.equal(speedOfSound(100), 355);
});

test('nearestNote identifies standard 12-TET pitches and octave doubling', () => {
  assert.equal(nearestNote(440).label, 'A4');
  assert.equal(nearestNote(220).label, 'A3');
  assert.equal(nearestNote(880).label, 'A5');
  assert.equal(nearestNote(262).label, 'C4');
  assert.equal(nearestNote(523).label, 'C5');
  assert.equal(NOTE_PRESETS.length, 8);
});

test('evaluateWave stays bounded in [-1, 1] across all 4 waveforms', () => {
  for (const wf of WAVEFORMS) {
    for (let i = 0; i < 32; i++) {
      const val = evaluateWave(wf, (i / 32) * Math.PI * 2);
      assert.ok(Number.isFinite(val) && val >= -1.001 && val <= 1.001, `${wf} out of bounds: ${val}`);
    }
  }
  assert.ok(Math.abs(evaluateWave('sine', Math.PI / 2) - 1) < 1e-6);
  assert.ok(evaluateWave('square', 0.2) > 0.5);
  assert.ok(evaluateWave('square', Math.PI + 0.2) < -0.5);
});

test('computeMetrics obeys v = lambda * f and period T = 1000 / f', () => {
  const s1 = createInitialState({ frequencyHz: 440, amplitude: 65, tempC: 20, vacuum: false });
  const m1 = computeMetrics(s1);
  assert.equal(m1.speedMs, 343);
  assert.ok(Math.abs(m1.wavelengthM * 440 - 343) < 0.5);
  assert.ok(Math.abs(m1.periodMs - 1000 / 440) < 0.02);
  assert.equal(m1.sourceVibrating, true);
  assert.equal(m1.wavePropagating, true);
  assert.ok(m1.loudnessDb > 60);

  // Doubling frequency halves wavelength
  const s2 = setFrequency(s1, 880);
  const m2 = computeMetrics(s2);
  assert.ok(Math.abs(m1.wavelengthM / m2.wavelengthM - 2) < 0.02);
});

test('vacuum silences propagation while sound source keeps vibrating', () => {
  const airState = createInitialState({ frequencyHz: 440, amplitude: 80, vacuum: false });
  const vacState = setVacuum(airState, true);
  const mVac = computeMetrics(vacState);

  assert.equal(mVac.sourceVibrating, true);
  assert.equal(mVac.wavePropagating, false);
  assert.equal(mVac.effectiveAmplitude, 0);
  assert.equal(mVac.loudnessDb, 0);
  assert.equal(mVac.micLevel, 0);

  const pts = sampleWaveform(vacState, 32, 0);
  assert.ok(pts.every((p) => p.y === 0));

  // Zero amplitude stops source vibration too
  const silent = setAmplitude(airState, 0);
  assert.equal(computeMetrics(silent).sourceVibrating, false);
  assert.equal(computeMetrics(silent).loudnessDb, 0);
});

test('setSource syncs default instrument waveform and setWaveform overrides it', () => {
  let s = createInitialState();
  assert.equal(s.source, 'fork');
  assert.equal(s.waveform, SOURCES.fork.defaultWaveform);

  s = setSource(s, 'string');
  assert.equal(s.source, 'string');
  assert.equal(s.waveform, 'triangle');

  s = setSource(s, 'drum');
  assert.equal(s.source, 'drum');
  assert.equal(s.waveform, 'square');

  s = setWaveform(s, 'sawtooth');
  assert.equal(s.waveform, 'sawtooth');
  assert.equal(s.source, 'drum');
});

test('observations record snapshots, cap at MAX_OBSERVATIONS, and clear cleanly', () => {
  let s = createInitialState({ frequencyHz: 262, amplitude: 70 });
  for (let i = 0; i < MAX_OBSERVATIONS + 4; i++) {
    s = addObservation(setFrequency(s, 220 + i * 15), 1700000000000 + i);
  }
  assert.equal(s.observations.length, MAX_OBSERVATIONS);
  assert.equal(s.observations[0].frequencyHz, 220 + (MAX_OBSERVATIONS + 3) * 15);

  s = clearObservations(s);
  assert.equal(s.observations.length, 0);
});

test('serialization and sanitizeState recover gracefully from corrupt input', () => {
  let s = createInitialState({ source: 'string', waveform: 'sawtooth', frequencyHz: 330, amplitude: 85, tempC: 30, vacuum: true, muted: true });
  s = addObservation(s, 1700000000123);
  const restored = deserializeState(serializeState(s));
  assert.equal(restored.source, 'string');
  assert.equal(restored.waveform, 'sawtooth');
  assert.equal(restored.frequencyHz, 330);
  assert.equal(restored.amplitude, 85);
  assert.equal(restored.tempC, 30);
  assert.equal(restored.vacuum, true);
  assert.equal(restored.muted, true);
  assert.equal(restored.observations.length, 1);

  // Malformed JSON and invalid values
  const fallback = deserializeState('{broken json');
  assert.equal(fallback.frequencyHz, 440);
  const clamped = sanitizeState({ source: 'bogus', waveform: 'bogus', frequencyHz: 9999, amplitude: -20, tempC: 999, observations: [null, 42] });
  assert.equal(clamped.source, 'fork');
  assert.equal(clamped.waveform, 'sine');
  assert.equal(clamped.frequencyHz, 880);
  assert.equal(clamped.amplitude, 0);
  assert.equal(clamped.tempC, 40);
  assert.equal(clamped.observations.length, 0);
});
