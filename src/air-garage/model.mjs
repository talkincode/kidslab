// Pure physics model for Air Garage (空气车库) — zero DOM dependencies.
// Ideal gas relation: P = P0 * (n / n0) * (T / T0) * (V0 / V)

export const P0_KPA = 101.3;
export const T0_C = 22;
export const T0_K = T0_C + 273.15;
export const KPA_TO_PSI = 0.1450377;

export const RIG_IDS = Object.freeze(['piston', 'tire', 'thermal']);

export const THERMAL_BATHS = Object.freeze({
  ice: 0,
  room: 22,
  hot: 85,
});

export const PISTON_MIN_VOL = 25;
export const PISTON_MAX_VOL = 100;
export const TIRE_MAX_PUMPS = 16;
export const TIRE_OVERPRESSURE_PUMPS = 13;
export const TIRE_SAFE_RELIEF_PUMPS = 11;
export const TEMP_MIN_C = 0;
export const TEMP_MAX_C = 95;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function round(v, digits = 1) {
  const f = 10 ** digits;
  return Math.round(v * f) / f;
}

export function createDefaultState() {
  return {
    rig: 'piston',
    pistonVolumePct: 100,
    pistonSealed: true,
    tirePumps: 2,
    temperatureC: 22,
    particleView: true,
  };
}

export function normalizeState(raw = {}) {
  const def = createDefaultState();
  const rig = RIG_IDS.includes(raw.rig) ? raw.rig : def.rig;
  const pistonVolumePct = Number.isFinite(Number(raw.pistonVolumePct))
    ? Math.round(clamp(Number(raw.pistonVolumePct), PISTON_MIN_VOL, PISTON_MAX_VOL))
    : def.pistonVolumePct;
  const pistonSealed = typeof raw.pistonSealed === 'boolean' ? raw.pistonSealed : def.pistonSealed;
  const tirePumps = Number.isFinite(Number(raw.tirePumps))
    ? Math.round(clamp(Number(raw.tirePumps), 0, TIRE_MAX_PUMPS))
    : def.tirePumps;
  const temperatureC = Number.isFinite(Number(raw.temperatureC))
    ? Math.round(clamp(Number(raw.temperatureC), TEMP_MIN_C, TEMP_MAX_C))
    : def.temperatureC;
  const particleView = typeof raw.particleView === 'boolean' ? raw.particleView : def.particleView;

  return {
    rig,
    pistonVolumePct,
    pistonSealed,
    tirePumps,
    temperatureC,
    particleView,
  };
}

export function computeAirPhysics(rawState = {}) {
  const state = normalizeState(rawState);

  // 1. Piston & Syringe Rig (Boyle's law: P * V = const when sealed)
  const volumeRatio = state.pistonVolumePct / 100;
  const pistonPressureKpa = state.pistonSealed
    ? round(P0_KPA / volumeRatio, 1)
    : P0_KPA;
  const pistonReboundForceN = state.pistonSealed
    ? round(Math.max(0, (pistonPressureKpa - P0_KPA) * 0.28), 1)
    : 0;
  const pistonMoleculeCount = state.pistonSealed
    ? 48
    : Math.max(12, Math.round(48 * volumeRatio));
  const pistonCollisionRate = round(pistonPressureKpa / P0_KPA, 2);

  let pistonStatusKey = 'piston_idle';
  let pistonTone = 'ok';
  if (!state.pistonSealed) {
    pistonStatusKey = state.pistonVolumePct < 95 ? 'piston_vented' : 'piston_open_idle';
    pistonTone = 'warn';
  } else if (state.pistonVolumePct <= 35) {
    pistonStatusKey = 'piston_high_pressure';
    pistonTone = 'bad';
  } else if (state.pistonVolumePct <= 75) {
    pistonStatusKey = 'piston_compressed';
    pistonTone = 'warn';
  }

  const piston = {
    sealed: state.pistonSealed,
    volumePct: state.pistonVolumePct,
    volumeRatio: round(volumeRatio, 2),
    pressureKpa: pistonPressureKpa,
    pressureAtm: round(pistonPressureKpa / P0_KPA, 2),
    pressurePsi: round(pistonPressureKpa * KPA_TO_PSI, 1),
    reboundForceN: pistonReboundForceN,
    collisionRate: pistonCollisionRate,
    moleculeCount: pistonMoleculeCount,
    statusKey: pistonStatusKey,
    tone: pistonTone,
  };

  // 2. Bicycle Tire Pump Station (P proportional to n at nearly fixed V)
  const tireNRatio = round(1 + state.tirePumps * 0.26, 2);
  const tirePressureKpa = round(P0_KPA * tireNRatio, 1);
  const tireInflationPct = Math.round(clamp((state.tirePumps / 10) * 100, 0, 100));
  const tireFullness = round(clamp(0.42 + (state.tirePumps / 10) * 0.58, 0.42, 1.14), 2);
  const tireOverpressure = state.tirePumps >= TIRE_OVERPRESSURE_PUMPS;
  const tireMoleculeCount = Math.min(84, 18 + state.tirePumps * 4);
  const tireCollisionRate = round(tirePressureKpa / P0_KPA, 2);

  let tireStatusKey = 'tire_flat';
  let tireTone = 'warn';
  if (state.tirePumps === 0) {
    tireStatusKey = 'tire_flat';
    tireTone = 'warn';
  } else if (state.tirePumps < 6) {
    tireStatusKey = 'tire_soft';
    tireTone = 'warn';
  } else if (state.tirePumps < TIRE_OVERPRESSURE_PUMPS) {
    tireStatusKey = 'tire_optimal';
    tireTone = 'ok';
  } else {
    tireStatusKey = 'tire_overpressure';
    tireTone = 'bad';
  }

  const tire = {
    pumps: state.tirePumps,
    nRatio: tireNRatio,
    pressureKpa: tirePressureKpa,
    pressureAtm: round(tirePressureKpa / P0_KPA, 2),
    pressurePsi: round(tirePressureKpa * KPA_TO_PSI, 1),
    inflationPct: tireInflationPct,
    fullness: tireFullness,
    overpressure: tireOverpressure,
    collisionRate: tireCollisionRate,
    moleculeCount: tireMoleculeCount,
    statusKey: tireStatusKey,
    tone: tireTone,
  };

  // 3. Thermal Expansion Balloon Rig (Charles's law: V proportional to T, slight latex tension)
  const tempK = state.temperatureC + 273.15;
  const speedFactor = round(Math.sqrt(tempK / T0_K), 3);
  const balloonVolumeRatio = round(
    clamp(1 + ((state.temperatureC - T0_C) / 63) * 0.68, 0.62, 1.82),
    2,
  );
  const thermalPressureKpa = round(P0_KPA + (state.temperatureC - T0_C) * 0.14, 1);
  const thermalCollisionRate = round(speedFactor * (thermalPressureKpa / P0_KPA), 2);
  const bathKey = state.temperatureC <= 8
    ? 'ice'
    : state.temperatureC >= 55
      ? 'hot'
      : 'room';

  let thermalStatusKey = 'thermal_room';
  let thermalTone = 'ok';
  if (bathKey === 'ice') {
    thermalStatusKey = 'thermal_cold';
    thermalTone = 'warn';
  } else if (bathKey === 'hot') {
    thermalStatusKey = 'thermal_hot';
    thermalTone = 'warn';
  }

  const thermal = {
    tempC: state.temperatureC,
    tempK: round(tempK, 2),
    speedFactor,
    balloonVolumeRatio,
    pressureKpa: thermalPressureKpa,
    pressureAtm: round(thermalPressureKpa / P0_KPA, 2),
    pressurePsi: round(thermalPressureKpa * KPA_TO_PSI, 1),
    collisionRate: thermalCollisionRate,
    bathKey,
    moleculeCount: 44,
    statusKey: thermalStatusKey,
    tone: thermalTone,
  };

  // Active rig summary for HUD and diagnostics
  const activeSource = state.rig === 'piston'
    ? piston
    : state.rig === 'tire'
      ? tire
      : thermal;

  const active = {
    rig: state.rig,
    pressureKpa: activeSource.pressureKpa,
    pressureAtm: activeSource.pressureAtm,
    pressurePsi: activeSource.pressurePsi,
    collisionRate: activeSource.collisionRate,
    tempC: state.rig === 'thermal' ? state.temperatureC : T0_C,
    statusKey: activeSource.statusKey,
    tone: activeSource.tone,
  };

  return {
    state,
    piston,
    tire,
    thermal,
    active,
  };
}

export function pumpTire(rawState) {
  const s = normalizeState(rawState);
  if (s.tirePumps >= TIRE_MAX_PUMPS) {
    // Safety relief valve pops to prevent jamming/explosion
    return {
      state: { ...s, rig: 'tire', tirePumps: TIRE_SAFE_RELIEF_PUMPS },
      relieved: true,
    };
  }
  return {
    state: { ...s, rig: 'tire', tirePumps: s.tirePumps + 1 },
    relieved: false,
  };
}

export function ventTire(rawState, step = null) {
  const s = normalizeState(rawState);
  const nextPumps = step === null ? 0 : Math.max(0, s.tirePumps - step);
  return { ...s, rig: 'tire', tirePumps: nextPumps };
}

export function releasePiston(rawState) {
  const s = normalizeState(rawState);
  if (!s.pistonSealed) {
    return { state: s, rebounded: false };
  }
  const rebounded = s.pistonVolumePct < PISTON_MAX_VOL;
  return {
    state: { ...s, rig: 'piston', pistonVolumePct: PISTON_MAX_VOL },
    rebounded,
  };
}

export function createLogSnapshot(result) {
  const { state, piston, tire, thermal, active } = result;
  let detail = '';
  if (state.rig === 'piston') {
    detail = `${state.pistonSealed ? 'S' : 'O'} · V=${piston.volumePct}%`;
  } else if (state.rig === 'tire') {
    detail = `${tire.pumps}x · ${tire.inflationPct}%`;
  } else {
    detail = `${thermal.tempC}°C · ${thermal.balloonVolumeRatio}x`;
  }
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    rig: state.rig,
    detail,
    pressureKpa: active.pressureKpa,
    pressureAtm: active.pressureAtm,
    statusKey: active.statusKey,
  };
}

export function serializeLogs(logs) {
  try {
    return JSON.stringify(Array.isArray(logs) ? logs.slice(0, 12) : []);
  } catch {
    return '[]';
  }
}

export function deserializeLogs(raw) {
  if (!raw || typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item === 'object' && RIG_IDS.includes(item.rig))
      .slice(0, 12)
      .map((item) => ({
        id: String(item.id || ''),
        rig: item.rig,
        detail: String(item.detail || ''),
        pressureKpa: Number(item.pressureKpa) || P0_KPA,
        pressureAtm: Number(item.pressureAtm) || 1,
        statusKey: String(item.statusKey || 'piston_idle'),
      }));
  } catch {
    return [];
  }
}
