// Pure thermodynamics, phase-change & kinetic theory model for Molecule Disco (3D)

export const TEMP_MIN = -150;
export const TEMP_MAX = 160;
export const VOLUME_MIN = 40;
export const VOLUME_MAX = 100;
export const KELVIN_OFFSET = 273.15;
export const MAX_OBSERVATIONS = 8;

export const SUBSTANCES = Object.freeze({
  water: Object.freeze({
    id: 'water',
    formula: 'H₂O',
    meltC: 0,
    boilC: 100,
    sublimates: false,
    molarMass: 18.015,
    coolTempC: -35,
    roomTempC: 25,
    heatTempC: 135,
    defaultTempC: -30,
  }),
  ethanol: Object.freeze({
    id: 'ethanol',
    formula: 'C₂H₅OH',
    meltC: -114,
    boilC: 78,
    sublimates: false,
    molarMass: 46.07,
    coolTempC: -130,
    roomTempC: 25,
    heatTempC: 115,
    defaultTempC: 25,
  }),
  co2: Object.freeze({
    id: 'co2',
    formula: 'CO₂',
    meltC: -78.5,
    boilC: -78.5,
    sublimates: true,
    molarMass: 44.01,
    coolTempC: -115,
    roomTempC: 25,
    heatTempC: 45,
    defaultTempC: -105,
  }),
});

export const SUBSTANCE_IDS = Object.freeze(['water', 'ethanol', 'co2']);

export function clamp(val, min, max) {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

export function celsiusToKelvin(tempC) {
  return +(clamp(Number(tempC), TEMP_MIN, TEMP_MAX) + KELVIN_OFFSET).toFixed(2);
}

export function createInitialState() {
  return {
    substance: 'water',
    temperatureC: -30,
    volumePct: 100,
    slowMotion: false,
    observations: [],
  };
}

export function normalizeState(raw) {
  const base = createInitialState();
  if (!raw || typeof raw !== 'object') return base;

  const substance = SUBSTANCE_IDS.includes(raw.substance) ? raw.substance : base.substance;
  const temperatureC = Math.round(clamp(Number(raw.temperatureC), TEMP_MIN, TEMP_MAX));
  const volumePct = Math.round(clamp(Number(raw.volumePct), VOLUME_MIN, VOLUME_MAX));
  const slowMotion = Boolean(raw.slowMotion);

  let observations = [];
  if (Array.isArray(raw.observations)) {
    observations = raw.observations
      .filter((item) => item && typeof item === 'object' && SUBSTANCE_IDS.includes(item.substance))
      .slice(0, MAX_OBSERVATIONS)
      .map((item, idx) => ({
        id: typeof item.id === 'string' && item.id ? item.id : `obs-${idx + 1}`,
        substance: item.substance,
        temperatureC: Math.round(clamp(Number(item.temperatureC), TEMP_MIN, TEMP_MAX)),
        volumePct: Math.round(clamp(Number(item.volumePct), VOLUME_MIN, VOLUME_MAX)),
        phase: typeof item.phase === 'string' ? item.phase : 'solid',
        pressureAtm: Number.isFinite(Number(item.pressureAtm)) ? +Number(item.pressureAtm).toFixed(2) : 0.1,
        speedIndex: Number.isFinite(Number(item.speedIndex)) ? Math.round(Number(item.speedIndex)) : 10,
        kineticIndex: Number.isFinite(Number(item.kineticIndex)) ? Math.round(Number(item.kineticIndex)) : 10,
      }));
  }

  return {
    substance,
    temperatureC: Number.isFinite(temperatureC) ? temperatureC : base.temperatureC,
    volumePct: Number.isFinite(volumePct) ? volumePct : base.volumePct,
    slowMotion,
    observations,
  };
}

export function getPhase(substanceId, temperatureC) {
  const sub = SUBSTANCES[substanceId] || SUBSTANCES.water;
  const t = clamp(Number(temperatureC), TEMP_MIN, TEMP_MAX);

  if (sub.sublimates) {
    if (t < sub.meltC - 3) return 'solid';
    if (t <= sub.meltC + 3) return 'sublimating';
    return 'gas';
  }

  if (t < sub.meltC - 2) return 'solid';
  if (t <= sub.meltC + 2) return 'melting';
  if (t < sub.boilC - 2) return 'liquid';
  if (t <= sub.boilC + 2) return 'boiling';
  return 'gas';
}

export function computeMetrics(state) {
  const s = normalizeState(state);
  const sub = SUBSTANCES[s.substance];
  const tempC = s.temperatureC;
  const tempK = celsiusToKelvin(tempC);
  const volRatio = s.volumePct / 100; // 0.40 .. 1.00
  const phase = getPhase(s.substance, tempC);

  // Continuous phase progress: 0 (deep solid) -> 0.5 (liquid) -> 1.0 (gas)
  let phaseProgress = 0;
  if (sub.sublimates) {
    if (tempC <= sub.meltC - 3) phaseProgress = 0;
    else if (tempC >= sub.meltC + 3) phaseProgress = 1;
    else phaseProgress = (tempC - (sub.meltC - 3)) / 6;
  } else {
    if (tempC <= sub.meltC - 2) {
      phaseProgress = 0;
    } else if (tempC < sub.meltC + 2) {
      phaseProgress = 0.5 * ((tempC - (sub.meltC - 2)) / 4);
    } else if (tempC <= sub.boilC - 2) {
      phaseProgress = 0.5;
    } else if (tempC < sub.boilC + 2) {
      phaseProgress = 0.5 + 0.5 * ((tempC - (sub.boilC - 2)) / 4);
    } else {
      phaseProgress = 1;
    }
  }

  // Average kinetic energy is strictly proportional to absolute temperature T (Kelvin)
  const minK = TEMP_MIN + KELVIN_OFFSET; // 123.15 K
  const maxK = TEMP_MAX + KELVIN_OFFSET; // 433.15 K
  const kineticIndex = Math.round(clamp(8 + ((tempK - minK) / (maxK - minK)) * 92, 5, 100));

  // RMS molecular speed v_rms ∝ sqrt(T / M)
  // Reference: water (M=18.015) at 433.15 K -> ~100
  const refV = Math.sqrt(maxK / 18.015);
  const rawV = Math.sqrt(tempK / sub.molarMass);
  const speedIndex = Math.round(clamp((rawV / refV) * 100, 8, 100));

  // Lattice order (crystal regularity, 0..100%)
  let latticeOrder = 0;
  if (phase === 'solid') {
    const margin = Math.max(0, sub.meltC - tempC);
    latticeOrder = Math.round(clamp(84 + Math.min(14, margin * 0.22), 82, 98));
  } else if (phase === 'melting') {
    latticeOrder = Math.round(82 - phaseProgress * 108);
  } else if (phase === 'sublimating') {
    latticeOrder = Math.round((1 - phaseProgress) * 82);
  } else if (phase === 'liquid') {
    const frac = clamp((tempC - sub.meltC) / Math.max(1, sub.boilC - sub.meltC), 0, 1);
    latticeOrder = Math.round(32 - frac * 16);
  } else if (phase === 'boiling') {
    latticeOrder = Math.round((1 - (phaseProgress - 0.5) * 2) * 16);
  } else {
    latticeOrder = Math.round(clamp(3 * (1 - volRatio * 0.5), 1, 4));
  }

  // Average intermolecular spacing index (relative to solid = 1.0)
  let spacingIndex = 1.0;
  if (phase === 'solid') {
    spacingIndex = 1.0;
  } else if (phase === 'melting') {
    spacingIndex = +(1.0 + phaseProgress * 0.24).toFixed(2);
  } else if (phase === 'liquid') {
    spacingIndex = 1.14;
  } else if (phase === 'boiling' || phase === 'sublimating') {
    const gasFrac = sub.sublimates ? phaseProgress : (phaseProgress - 0.5) * 2;
    spacingIndex = +(1.14 + gasFrac * (2.6 * volRatio)).toFixed(2);
  } else {
    // Gas fills the available piston volume -> spacing grows with cube root of volume
    spacingIndex = +(2.6 + volRatio * 2.4).toFixed(2);
  }

  // Container internal pressure (atm)
  // Gas phase follows ideal gas law trend: P = 1.0 * (T / T_boil) * (1 / volRatio)
  const boilK = sub.boilC + KELVIN_OFFSET;
  let pressureAtm = 0.05;
  if (phase === 'solid') {
    pressureAtm = +(0.03 + (kineticIndex / 100) * 0.06).toFixed(2);
  } else if (phase === 'melting') {
    pressureAtm = +(0.08 + phaseProgress * 0.14).toFixed(2);
  } else if (phase === 'liquid') {
    const frac = clamp((tempC - sub.meltC) / Math.max(1, sub.boilC - sub.meltC), 0, 1);
    const vapor = 0.12 + frac * frac * 0.78;
    // Liquids are nearly incompressible; slight headroom vapor compression
    pressureAtm = +(vapor * (1 + (1 - volRatio) * 0.35)).toFixed(2);
  } else if (phase === 'boiling') {
    const gasFrac = (phaseProgress - 0.5) * 2;
    const baseGasP = (tempK / boilK) / volRatio;
    pressureAtm = +(0.9 + gasFrac * Math.max(0.1, baseGasP - 0.9)).toFixed(2);
  } else if (phase === 'sublimating') {
    const baseGasP = (tempK / boilK) / volRatio;
    pressureAtm = +(0.08 + phaseProgress * Math.max(0.85, baseGasP - 0.08)).toFixed(2);
  } else {
    // Full gas phase: pV ∝ T
    pressureAtm = +clamp((tempK / boilK) / volRatio, 0.95, 6.5).toFixed(2);
  }

  // Wall collision intensity (0..100) for visual feedback & gauges
  const wallCollisionRate = Math.round(clamp((pressureAtm / 3.8) * 100, 2, 100));

  // Thermal color mix: 0 (-150°C ice blue) -> 0.5 (20°C neutral) -> 1 (+160°C glowing red)
  const thermalColorMix = +clamp((tempC - TEMP_MIN) / (TEMP_MAX - TEMP_MIN), 0, 1).toFixed(3);

  return {
    substance: s.substance,
    formula: sub.formula,
    meltC: sub.meltC,
    boilC: sub.boilC,
    sublimates: sub.sublimates,
    temperatureC: tempC,
    temperatureK: tempK,
    volumePct: s.volumePct,
    phase,
    phaseProgress: +phaseProgress.toFixed(3),
    kineticIndex,
    speedIndex,
    latticeOrder,
    spacingIndex,
    pressureAtm,
    wallCollisionRate,
    thermalColorMix,
  };
}

export function setSubstance(state, substanceId) {
  const s = normalizeState(state);
  if (!SUBSTANCE_IDS.includes(substanceId)) return s;
  return { ...s, substance: substanceId };
}

export function setTemperature(state, temperatureC) {
  const s = normalizeState(state);
  return { ...s, temperatureC: Math.round(clamp(Number(temperatureC), TEMP_MIN, TEMP_MAX)) };
}

export function setVolume(state, volumePct) {
  const s = normalizeState(state);
  return { ...s, volumePct: Math.round(clamp(Number(volumePct), VOLUME_MIN, VOLUME_MAX)) };
}

export function toggleSlowMotion(state, forced) {
  const s = normalizeState(state);
  const next = typeof forced === 'boolean' ? forced : !s.slowMotion;
  return { ...s, slowMotion: next };
}

export function applyThermalPreset(state, preset) {
  const s = normalizeState(state);
  const sub = SUBSTANCES[s.substance];
  if (preset === 'cool') return { ...s, temperatureC: sub.coolTempC };
  if (preset === 'room') return { ...s, temperatureC: sub.roomTempC };
  if (preset === 'heat') return { ...s, temperatureC: sub.heatTempC };
  return s;
}

export function recordObservation(state) {
  const s = normalizeState(state);
  const m = computeMetrics(s);
  const entry = {
    id: `obs-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    substance: s.substance,
    temperatureC: s.temperatureC,
    volumePct: s.volumePct,
    phase: m.phase,
    pressureAtm: m.pressureAtm,
    speedIndex: m.speedIndex,
    kineticIndex: m.kineticIndex,
  };
  return {
    ...s,
    observations: [entry, ...s.observations].slice(0, MAX_OBSERVATIONS),
  };
}

export function clearObservations(state) {
  const s = normalizeState(state);
  return { ...s, observations: [] };
}

export function serializeState(state) {
  return JSON.stringify(normalizeState(state));
}

export function deserializeState(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return createInitialState();
  try {
    return normalizeState(JSON.parse(raw));
  } catch {
    return createInitialState();
  }
}

export function computeEnergyCurve(substanceId, steps = 32) {
  const sub = SUBSTANCES[substanceId] || SUBSTANCES.water;
  const count = Math.max(8, Math.min(120, Math.round(steps)));
  const points = [];
  for (let i = 0; i <= count; i++) {
    const t = Math.round(TEMP_MIN + ((TEMP_MAX - TEMP_MIN) * i) / count);
    const m = computeMetrics({ substance: sub.id, temperatureC: t, volumePct: 100 });
    points.push({
      temperatureC: t,
      kineticIndex: m.kineticIndex,
      phase: m.phase,
    });
  }
  return points;
}
