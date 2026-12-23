// Pure physics & stability model for Tiny Harbor (zero DOM dependencies)

export const GRAVITY = 9.81; // m/s^2
export const CAPSIZE_ANGLE_DEG = 28;
export const TILT_WARN_ANGLE_DEG = 14;
export const DRAFT_WARN_RATIO = 0.82;

export const WATER_TYPES = {
  fresh: {
    id: 'fresh',
    densityGcm3: 1.0,
    densityTPerM3: 1.0,
    zh: '淡水河港',
    en: 'Freshwater River',
  },
  sea: {
    id: 'sea',
    densityGcm3: 1.03,
    densityTPerM3: 1.03,
    zh: '咸水海港',
    en: 'Seawater Harbor',
  },
};

export const CARGO_TYPES = {
  light: {
    id: 'light',
    massT: 2,
    color: '#20b2aa',
    zh: '轻箱 2t',
    en: 'Light 2t',
  },
  medium: {
    id: 'medium',
    massT: 5,
    color: '#f59e0b',
    zh: '中箱 5t',
    en: 'Med 5t',
  },
  heavy: {
    id: 'heavy',
    massT: 10,
    color: '#ef4444',
    zh: '重箱 10t',
    en: 'Heavy 10t',
  },
};

export const ZONES = ['port', 'center', 'starboard'];

export const HULL_SPECS = {
  'steel-block': {
    id: 'steel-block',
    zh: '实心钢块',
    en: 'Solid Steel Block',
    hullMassT: 18,
    hullHeightM: 1.2,
    waterplaneAreaM2: 1.92,
    maxDisplacementM3: 2.3, // 18 t / 7.85 t/m^3 ~= 2.29 m^3
    stabilityFactor: 1.0,
    maxContainersPerZone: 0,
    canCarryCargo: false,
  },
  'narrow-boat': {
    id: 'narrow-boat',
    zh: '窄底快艇',
    en: 'Narrow Hull',
    hullMassT: 10,
    hullHeightM: 1.8,
    waterplaneAreaM2: 14,
    maxDisplacementM3: 25.2,
    stabilityFactor: 0.36, // Narrow beam: rolls sharply on asymmetric load
    maxContainersPerZone: 2,
    canCarryCargo: true,
  },
  'wide-cargo': {
    id: 'wide-cargo',
    zh: '宽体货轮',
    en: 'Wide Cargo Ship',
    hullMassT: 18, // Same 18 t of steel as the solid steel block!
    hullHeightM: 2.6,
    waterplaneAreaM2: 34,
    maxDisplacementM3: 88.4,
    stabilityFactor: 1.0, // Wide flat bottom: high roll stability
    maxContainersPerZone: 4,
    canCarryCargo: true,
  },
};

export const DEFAULT_STATE = {
  hull: 'wide-cargo',
  water: 'fresh',
  selectedCargo: 'medium',
  showForces: true,
  cargo: {
    port: ['light'],
    center: ['medium'],
    starboard: ['light'],
  },
};

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function round(v, digits = 2) {
  const f = 10 ** digits;
  return Math.round(v * f) / f;
}

export function normalizeState(raw = {}) {
  const hull = HULL_SPECS[raw.hull] ? raw.hull : DEFAULT_STATE.hull;
  const spec = HULL_SPECS[hull];
  const water = WATER_TYPES[raw.water] ? raw.water : DEFAULT_STATE.water;
  const selectedCargo = CARGO_TYPES[raw.selectedCargo] ? raw.selectedCargo : DEFAULT_STATE.selectedCargo;
  const showForces = typeof raw.showForces === 'boolean' ? raw.showForces : DEFAULT_STATE.showForces;

  const rawCargo = raw.cargo && typeof raw.cargo === 'object' ? raw.cargo : {};
  const cargo = { port: [], center: [], starboard: [] };

  if (spec.canCarryCargo) {
    for (const z of ZONES) {
      const list = Array.isArray(rawCargo[z]) ? rawCargo[z] : [];
      cargo[z] = list
        .filter((item) => Boolean(CARGO_TYPES[item]))
        .slice(0, spec.maxContainersPerZone);
    }
  }

  return {
    hull,
    water,
    selectedCargo,
    showForces,
    cargo,
  };
}

export function addCargo(state, zone, cargoType = state.selectedCargo) {
  const next = normalizeState(state);
  const spec = HULL_SPECS[next.hull];
  if (!spec.canCarryCargo || !ZONES.includes(zone) || !CARGO_TYPES[cargoType]) {
    return next;
  }
  if (next.cargo[zone].length >= spec.maxContainersPerZone) {
    return next;
  }
  return {
    ...next,
    cargo: {
      ...next.cargo,
      [zone]: [...next.cargo[zone], cargoType],
    },
  };
}

export function removeCargo(state, zone) {
  const next = normalizeState(state);
  if (!ZONES.includes(zone) || next.cargo[zone].length === 0) {
    return next;
  }
  return {
    ...next,
    cargo: {
      ...next.cargo,
      [zone]: next.cargo[zone].slice(0, -1),
    },
  };
}

export function clearCargo(state) {
  const next = normalizeState(state);
  return {
    ...next,
    cargo: { port: [], center: [], starboard: [] },
  };
}

export function loadBalancedPreset(state) {
  const next = normalizeState(state);
  if (next.hull === 'steel-block') {
    return clearCargo(next);
  }
  if (next.hull === 'narrow-boat') {
    return {
      ...next,
      cargo: {
        port: ['light'],
        center: ['medium'],
        starboard: ['light'],
      },
    };
  }
  return {
    ...next,
    cargo: {
      port: ['heavy', 'medium'],
      center: ['heavy', 'heavy'],
      starboard: ['heavy', 'medium'],
    },
  };
}

export function emergencyRighting(state) {
  const next = normalizeState(state);
  if (next.hull === 'steel-block') {
    return normalizeState({
      ...next,
      hull: 'wide-cargo',
      cargo: { port: [], center: [], starboard: [] },
    });
  }
  return clearCargo(next);
}

function sumZoneMass(list) {
  return list.reduce((sum, id) => sum + (CARGO_TYPES[id]?.massT || 0), 0);
}

export function computePhysics(rawState) {
  const state = normalizeState(rawState);
  const spec = HULL_SPECS[state.hull];
  const water = WATER_TYPES[state.water];

  const portMassT = sumZoneMass(state.cargo.port);
  const centerMassT = sumZoneMass(state.cargo.center);
  const starboardMassT = sumZoneMass(state.cargo.starboard);
  const cargoMassT = portMassT + centerMassT + starboardMassT;
  const containerCount =
    state.cargo.port.length + state.cargo.center.length + state.cargo.starboard.length;

  const totalMassT = spec.hullMassT + cargoMassT;
  const gravityKN = totalMassT * GRAVITY;
  const maxBuoyancyKN = spec.maxDisplacementM3 * water.densityTPerM3 * GRAVITY;
  const requiredDisplacementM3 = totalMassT / water.densityTPerM3;

  const sunk = requiredDisplacementM3 >= spec.maxDisplacementM3;
  const displacedVolumeM3 = sunk ? spec.maxDisplacementM3 : requiredDisplacementM3;
  const buoyancyKN = sunk ? maxBuoyancyKN : gravityKN;

  const rawDraftM = sunk
    ? spec.hullHeightM
    : displacedVolumeM3 / spec.waterplaneAreaM2;
  const draftM = clamp(rawDraftM, 0, spec.hullHeightM);
  const freeboardM = Math.max(0, spec.hullHeightM - draftM);
  const draftRatio = spec.hullHeightM > 0 ? draftM / spec.hullHeightM : 1;

  // Transverse moment & roll angle
  const netMomentT = starboardMassT - portMassT;
  // Stacking higher slightly raises center of gravity and amplifies roll
  const maxStack = Math.max(
    state.cargo.port.length,
    state.cargo.center.length,
    state.cargo.starboard.length,
    1,
  );
  const cogFactor = 1 + (maxStack - 1) * 0.08;
  const baseRollPerTon = 1.02;
  const rawRollDeg = sunk
    ? clamp(netMomentT * 0.25, -10, 10)
    : (netMomentT * baseRollPerTon * cogFactor) / spec.stabilityFactor;
  const rollDeg = clamp(rawRollDeg, -48, 48);
  const absRollDeg = Math.abs(rollDeg);

  let status = 'safe';
  if (sunk) {
    status = 'sunk';
  } else if (absRollDeg >= CAPSIZE_ANGLE_DEG) {
    status = 'capsize';
  } else if (absRollDeg >= TILT_WARN_ANGLE_DEG || draftRatio >= DRAFT_WARN_RATIO) {
    status = 'tilt-warn';
  }

  // Remaining safe cargo capacity before sinking (in metric tons)
  const maxTotalMassT = spec.maxDisplacementM3 * water.densityTPerM3;
  const remainingCapacityT = Math.max(0, maxTotalMassT - totalMassT);

  // Freshwater vs seawater draft comparison for the same load
  const freshDraftM = clamp(
    (totalMassT / WATER_TYPES.fresh.densityTPerM3) / spec.waterplaneAreaM2,
    0,
    spec.hullHeightM,
  );
  const seaDraftM = clamp(
    (totalMassT / WATER_TYPES.sea.densityTPerM3) / spec.waterplaneAreaM2,
    0,
    spec.hullHeightM,
  );
  const draftDiffCm = round((freshDraftM - seaDraftM) * 100, 1);

  const diagnosis = buildDiagnosis(state, {
    status,
    sunk,
    rollDeg,
    draftM,
    freeboardM,
    draftRatio,
    totalMassT,
    cargoMassT,
    buoyancyKN,
    gravityKN,
    draftDiffCm,
  });

  return {
    hull: spec.id,
    water: water.id,
    densityGcm3: water.densityGcm3,
    hullMassT: spec.hullMassT,
    portMassT,
    centerMassT,
    starboardMassT,
    cargoMassT,
    containerCount,
    totalMassT: round(totalMassT, 2),
    requiredDisplacementM3: round(requiredDisplacementM3, 2),
    displacedVolumeM3: round(displacedVolumeM3, 2),
    maxDisplacementM3: spec.maxDisplacementM3,
    buoyancyKN: round(buoyancyKN, 1),
    maxBuoyancyKN: round(maxBuoyancyKN, 1),
    gravityKN: round(gravityKN, 1),
    draftM: round(draftM, 2),
    hullHeightM: spec.hullHeightM,
    freeboardM: round(freeboardM, 2),
    draftRatio: round(draftRatio, 3),
    netMomentT: round(netMomentT, 2),
    rollDeg: round(rollDeg, 1),
    remainingCapacityT: round(remainingCapacityT, 1),
    draftDiffCm,
    sunk,
    status,
    diagnosis,
  };
}

function buildDiagnosis(state, m) {
  if (state.hull === 'steel-block') {
    return {
      zh: '18 吨实心钢块只能排开 2.3 m³ 水，最大浮力远小于重力，直接沉入港底！试试切换成空心「宽体货轮」对比看看。',
      en: 'An 18 t solid steel block displaces only 2.3 m³ of water—buoyancy is far smaller than gravity, so it sinks! Switch to the hollow Wide Cargo Ship to compare.',
    };
  }
  if (m.status === 'sunk') {
    return {
      zh: '超载进水！总重已超过船体最大排水浮力，船舷没入水中沉没。点击「紧急扶正卸货」恢复安全。',
      en: 'Overloaded and flooded! Total weight exceeded maximum displaced-water buoyancy. Click Emergency Righting to recover.',
    };
  }
  if (m.status === 'capsize') {
    const sideZh = m.rollDeg > 0 ? '右舷' : '左舷';
    const sideEn = m.rollDeg > 0 ? 'starboard' : 'port';
    return {
      zh: `偏载倾覆警报！${sideZh}过重导致横倾达 ${Math.abs(round(m.rollDeg, 1))}°（超过 28° 倾覆线）。请对称配平或点击「紧急扶正卸货」。`,
      en: `Capsize alert! Heavy ${sideEn} load caused a ${Math.abs(round(m.rollDeg, 1))}° roll (beyond 28°). Balance both sides or click Emergency Righting.`,
    };
  }
  if (m.status === 'tilt-warn') {
    if (Math.abs(m.rollDeg) >= TILT_WARN_ANGLE_DEG) {
      return {
        zh: `船体明显倾斜（${round(m.rollDeg, 1)}°），重心偏向一侧！往另一侧补装集装箱可把船身扶正。`,
        en: `Noticeable tilt (${round(m.rollDeg, 1)}°)—center of gravity is off-center! Add cargo to the opposite side to level the ship.`,
      };
    }
    return {
      zh: `吃水接近满载水线（干舷仅剩 ${round(m.freeboardM, 2)} m），再加货可能超载进水！`,
      en: `Draft is close to the load line (only ${round(m.freeboardM, 2)} m freeboard left). More cargo risks flooding!`,
    };
  }
  if (state.water === 'sea') {
    return {
      zh: `稳健浮航！海水密度更高（1.03 g/cm³），相同载重下比淡水吃水浅约 ${m.draftDiffCm} cm，浮力与重力完美平衡。`,
      en: `Steady floating! Denser seawater (1.03 g/cm³) lifts the hull about ${m.draftDiffCm} cm higher than freshwater, keeping buoyancy equal to weight.`,
    };
  }
  return {
    zh: `稳健浮航！空心船壳排开 ${round(m.displacedVolumeM3, 1)} m³ 水，向上浮力（${round(m.buoyancyKN, 0)} kN）与总重力平衡，左右重心居中。`,
    en: `Steady floating! The hollow hull displaces ${round(m.displacedVolumeM3, 1)} m³ of water so upward buoyancy (${round(m.buoyancyKN, 0)} kN) balances weight.`,
  };
}

export function createSnapshot(state, result = computePhysics(state)) {
  const s = normalizeState(state);
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    hull: s.hull,
    water: s.water,
    cargoMassT: result.cargoMassT,
    draftM: result.draftM,
    rollDeg: result.rollDeg,
    status: result.status,
  };
}
