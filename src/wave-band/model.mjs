// Pure acoustic physics model for KidsLab Wave Band (声波乐团)
// Zero DOM dependencies — fully unit-testable.

export const STORAGE_KEY = 'kidslab.wave-band.v2';
export const MIN_FREQ = 110;
export const MAX_FREQ = 880;
export const MIN_AMP = 0;
export const MAX_AMP = 100;
export const MIN_TEMP_C = 0;
export const MAX_TEMP_C = 40;
export const DEFAULT_TEMP_C = 20;
export const MAX_OBSERVATIONS = 16;

export const SOURCES = Object.freeze({
  fork: Object.freeze({
    id: 'fork',
    defaultWaveform: 'sine',
    name: Object.freeze({ zh: '音叉', en: 'Tuning Fork' }),
    timbre: Object.freeze({ zh: '纯净基频 · 正弦波', en: 'Pure fundamental · Sine' }),
  }),
  string: Object.freeze({
    id: 'string',
    defaultWaveform: 'triangle',
    name: Object.freeze({ zh: '吉他弦', en: 'Guitar String' }),
    timbre: Object.freeze({ zh: '柔和泛音 · 三角/锯齿波', en: 'Warm harmonics · Triangle' }),
  }),
  drum: Object.freeze({
    id: 'drum',
    defaultWaveform: 'square',
    name: Object.freeze({ zh: '扬声器', en: 'Acoustic Speaker' }),
    timbre: Object.freeze({ zh: '丰富奇次谐波 · 方波', en: 'Rich odd harmonics · Square' }),
  }),
});

export const SOURCE_IDS = Object.freeze(Object.keys(SOURCES));
export const WAVEFORMS = Object.freeze(['sine', 'triangle', 'square', 'sawtooth']);

export const NOTE_PRESETS = Object.freeze([
  Object.freeze({ id: 'C4', hz: 262, exactHz: 261.63, solfege: 'Do' }),
  Object.freeze({ id: 'D4', hz: 294, exactHz: 293.66, solfege: 'Re' }),
  Object.freeze({ id: 'E4', hz: 330, exactHz: 329.63, solfege: 'Mi' }),
  Object.freeze({ id: 'F4', hz: 349, exactHz: 349.23, solfege: 'Fa' }),
  Object.freeze({ id: 'G4', hz: 392, exactHz: 392.00, solfege: 'Sol' }),
  Object.freeze({ id: 'A4', hz: 440, exactHz: 440.00, solfege: 'La' }),
  Object.freeze({ id: 'B4', hz: 494, exactHz: 493.88, solfege: 'Si' }),
  Object.freeze({ id: 'C5', hz: 523, exactHz: 523.25, solfege: 'Do⁺' }),
]);

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function clamp(value, min, max) {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  return Math.min(max, Math.max(min, num));
}

/**
 * Speed of sound in dry air at standard atmospheric pressure:
 * v ≈ 331 + 0.6 * T (m/s). At 20 °C, v = 343 m/s.
 */
export function speedOfSound(tempC = DEFAULT_TEMP_C) {
  const t = clamp(tempC, MIN_TEMP_C, MAX_TEMP_C);
  return Math.round((331 + 0.6 * t) * 10) / 10;
}

/**
 * Find nearest 12-TET musical note (A4 = 440 Hz).
 */
export function nearestNote(freqHz) {
  const f = clamp(freqHz, MIN_FREQ, MAX_FREQ);
  const midiFloat = 69 + 12 * Math.log2(f / 440);
  const midi = Math.round(midiFloat);
  const name = NOTE_NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  const targetHz = 440 * Math.pow(2, (midi - 69) / 12);
  const cents = Math.round((midiFloat - midi) * 100);
  return {
    midi,
    name,
    octave,
    label: `${name}${octave}`,
    cents,
    targetHz: Math.round(targetHz * 100) / 100,
  };
}

/**
 * Evaluate normalized waveform value in [-1, 1] for phase in radians.
 */
export function evaluateWave(waveform, phaseRad) {
  const twoPi = Math.PI * 2;
  const norm = (((phaseRad % twoPi) + twoPi) % twoPi) / twoPi; // [0, 1)
  switch (waveform) {
    case 'triangle':
      if (norm < 0.25) return norm * 4;
      if (norm < 0.75) return 2 - norm * 4;
      return norm * 4 - 4;
    case 'square':
      // Slightly band-smoothed edge for clean visual rendering while keeping square character
      return norm < 0.5 ? 0.92 : -0.92;
    case 'sawtooth':
      return 2 * norm - 1;
    case 'sine':
    default:
      return Math.sin(phaseRad);
  }
}

export function createInitialState(overrides = {}) {
  const base = {
    source: 'fork',
    waveform: 'sine',
    frequencyHz: 440,
    amplitude: 65,
    tempC: DEFAULT_TEMP_C,
    vacuum: false,
    muted: false,
    observations: [],
  };
  return sanitizeState({ ...base, ...overrides });
}

function sanitizeObservation(item, index) {
  if (!item || typeof item !== 'object') return null;
  const source = SOURCE_IDS.includes(item.source) ? item.source : 'fork';
  const waveform = WAVEFORMS.includes(item.waveform) ? item.waveform : 'sine';
  const frequencyHz = Math.round(clamp(item.frequencyHz, MIN_FREQ, MAX_FREQ));
  const amplitude = Math.round(clamp(item.amplitude, MIN_AMP, MAX_AMP));
  const tempC = Math.round(clamp(item.tempC ?? DEFAULT_TEMP_C, MIN_TEMP_C, MAX_TEMP_C));
  const vacuum = Boolean(item.vacuum);
  const speedMs = speedOfSound(tempC);
  const wavelengthM = Math.round((speedMs / frequencyHz) * 1000) / 1000;
  const note = nearestNote(frequencyHz).label;
  const loudnessDb = vacuum || amplitude <= 0
    ? 0
    : Math.round(30 + 60 * Math.pow(amplitude / 100, 0.55));
  return {
    id: typeof item.id === 'string' && item.id ? item.id : `obs-${index + 1}`,
    source,
    waveform,
    frequencyHz,
    amplitude,
    tempC,
    vacuum,
    wavelengthM,
    note,
    loudnessDb,
    createdAt: typeof item.createdAt === 'number' && Number.isFinite(item.createdAt)
      ? item.createdAt
      : Date.now(),
  };
}

export function sanitizeState(raw) {
  const input = raw && typeof raw === 'object' ? raw : {};
  const source = SOURCE_IDS.includes(input.source) ? input.source : 'fork';
  const waveform = WAVEFORMS.includes(input.waveform)
    ? input.waveform
    : SOURCES[source].defaultWaveform;
  const frequencyHz = Math.round(clamp(input.frequencyHz ?? 440, MIN_FREQ, MAX_FREQ));
  const amplitude = Math.round(clamp(input.amplitude ?? 65, MIN_AMP, MAX_AMP));
  const tempC = Math.round(clamp(input.tempC ?? DEFAULT_TEMP_C, MIN_TEMP_C, MAX_TEMP_C));
  const vacuum = Boolean(input.vacuum);
  const muted = Boolean(input.muted);
  const rawObs = Array.isArray(input.observations) ? input.observations : [];
  const observations = rawObs
    .map((item, idx) => sanitizeObservation(item, idx))
    .filter(Boolean)
    .slice(0, MAX_OBSERVATIONS);

  return {
    source,
    waveform,
    frequencyHz,
    amplitude,
    tempC,
    vacuum,
    muted,
    observations,
  };
}

export function computeMetrics(state) {
  const s = sanitizeState(state);
  const speedMs = speedOfSound(s.tempC);
  const wavelengthM = speedMs / s.frequencyHz;
  const periodMs = 1000 / s.frequencyHz;
  const note = nearestNote(s.frequencyHz);
  const sourceVibrating = s.amplitude > 0;
  const wavePropagating = !s.vacuum && s.amplitude > 0;
  const effectiveAmplitude = wavePropagating ? s.amplitude / 100 : 0;
  const loudnessDb = wavePropagating
    ? Math.round(30 + 60 * Math.pow(s.amplitude / 100, 0.55))
    : 0;
  const micLevel = effectiveAmplitude;
  const pitchBand = s.frequencyHz < 260 ? 'low' : s.frequencyHz <= 520 ? 'mid' : 'high';

  return {
    speedMs,
    wavelengthM: Math.round(wavelengthM * 1000) / 1000,
    periodMs: Math.round(periodMs * 100) / 100,
    note,
    sourceVibrating,
    wavePropagating,
    effectiveAmplitude,
    loudnessDb,
    micLevel,
    pitchBand,
    timbreKey: s.waveform,
  };
}

/**
 * Sample transverse oscilloscope points for rendering 2D HUD SVG or 3D wave ribbon.
 * Visible cycle count scales proportionally with frequencyHz so higher pitch shows
 * visibly shorter wavelength (more cycles in the same spatial window).
 */
export function sampleWaveform(state, sampleCount = 96, phaseOffset = 0) {
  const s = sanitizeState(state);
  const metrics = computeMetrics(s);
  const count = Math.max(8, Math.floor(sampleCount));
  // Reference: 220 Hz -> 1.5 cycles, 440 Hz -> 3.0 cycles, 880 Hz -> 6.0 cycles
  const cycles = (s.frequencyHz / 440) * 3.0;
  const points = [];
  for (let i = 0; i < count; i++) {
    const x = i / (count - 1);
    const phase = x * cycles * Math.PI * 2 - phaseOffset;
    const y = metrics.effectiveAmplitude * evaluateWave(s.waveform, phase);
    points.push({ x, y });
  }
  return points;
}

export function setSource(state, sourceId, syncWaveform = true) {
  const s = sanitizeState(state);
  if (!SOURCE_IDS.includes(sourceId)) return s;
  return {
    ...s,
    source: sourceId,
    waveform: syncWaveform ? SOURCES[sourceId].defaultWaveform : s.waveform,
  };
}

export function setWaveform(state, waveform) {
  const s = sanitizeState(state);
  if (!WAVEFORMS.includes(waveform)) return s;
  return { ...s, waveform };
}

export function setFrequency(state, hz) {
  const s = sanitizeState(state);
  return { ...s, frequencyHz: Math.round(clamp(hz, MIN_FREQ, MAX_FREQ)) };
}

export function setAmplitude(state, amp) {
  const s = sanitizeState(state);
  return { ...s, amplitude: Math.round(clamp(amp, MIN_AMP, MAX_AMP)) };
}

export function setTemp(state, tempC) {
  const s = sanitizeState(state);
  return { ...s, tempC: Math.round(clamp(tempC, MIN_TEMP_C, MAX_TEMP_C)) };
}

export function setVacuum(state, vacuum) {
  const s = sanitizeState(state);
  return { ...s, vacuum: Boolean(vacuum) };
}

export function setMuted(state, muted) {
  const s = sanitizeState(state);
  return { ...s, muted: Boolean(muted) };
}

export function addObservation(state, now = Date.now()) {
  const s = sanitizeState(state);
  const m = computeMetrics(s);
  const entry = {
    id: `obs-${now}-${Math.floor(Math.random() * 1000)}`,
    source: s.source,
    waveform: s.waveform,
    frequencyHz: s.frequencyHz,
    amplitude: s.amplitude,
    tempC: s.tempC,
    vacuum: s.vacuum,
    wavelengthM: m.wavelengthM,
    note: m.note.label,
    loudnessDb: m.loudnessDb,
    createdAt: now,
  };
  return {
    ...s,
    observations: [entry, ...s.observations].slice(0, MAX_OBSERVATIONS),
  };
}

export function clearObservations(state) {
  const s = sanitizeState(state);
  return { ...s, observations: [] };
}

export function serializeState(state) {
  return JSON.stringify(sanitizeState(state));
}

export function deserializeState(rawJson) {
  if (typeof rawJson !== 'string' || !rawJson.trim()) {
    return createInitialState();
  }
  try {
    return sanitizeState(JSON.parse(rawJson));
  } catch {
    return createInitialState();
  }
}
