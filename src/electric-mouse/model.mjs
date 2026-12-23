// Pure circuit physics model for Electric Mouse 3D Lab (no DOM dependencies)

export const STORAGE_KEY = 'kidslab.electricMouse.v1';

export const CELL_VOLTAGE = 1.5; // V per AA cell
export const BATTERY_INTERNAL_R = 0.5; // Ohms
export const BULB_R = 10.0; // Ohms per incandescent mini bulb
export const SHORT_BYPASS_R = 0.05; // Ohms for direct short-circuit wire
export const FUSE_BLOW_CURRENT = 2.5; // Amperes threshold

export const MODES = ['material', 'series', 'parallel'];

export const MATERIALS = [
  { id: 'copper', resistance: 0.1, category: 'conductor', isTestMaterial: true },
  { id: 'aluminum', resistance: 0.2, category: 'conductor', isTestMaterial: true },
  { id: 'graphite', resistance: 8.0, category: 'weak', isTestMaterial: true },
  { id: 'saltwater', resistance: 18.0, category: 'weak', isTestMaterial: true },
  { id: 'wood', resistance: Infinity, category: 'insulator', isTestMaterial: true },
  { id: 'rubber', resistance: Infinity, category: 'insulator', isTestMaterial: true },
  { id: 'glass', resistance: Infinity, category: 'insulator', isTestMaterial: true },
  { id: 'wire', resistance: 0.0, category: 'conductor', isTestMaterial: false },
  { id: 'short', resistance: SHORT_BYPASS_R, category: 'short', isTestMaterial: false },
];

export const TEST_MATERIAL_IDS = MATERIALS.filter((m) => m.isTestMaterial).map((m) => m.id);

export function getMaterial(id) {
  return MATERIALS.find((m) => m.id === id) || MATERIALS[0];
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function createDefaultState() {
  return {
    mode: 'material', // 'material' | 'series' | 'parallel'
    batteryCount: 2, // 1 (1.5V) | 2 (3.0V) | 3 (4.5V)
    switchClosed: true,
    bulbAInstalled: true,
    bulbBInstalled: true,
    materialId: 'copper',
    shortBypass: false,
    fuseIntact: true,
    lastBlowCurrent: 0,
    showFlow: true,
    testedMaterials: [], // [{ id, category, current, brightness, voltage }]
  };
}

export function computeBulbBrightness(bulbVoltage, bulbCurrent) {
  if (!Number.isFinite(bulbVoltage) || !Number.isFinite(bulbCurrent) || bulbCurrent <= 1e-4) {
    return 0;
  }
  return clamp(Math.pow(bulbVoltage / 3.65, 1.12), 0.06, 1.0);
}

/**
 * Pure Ohm's law evaluation of the 3D circuit bench.
 * Does not mutate input state; returns derived electrical values and whether
 * the current configuration would trigger a fuse blow.
 */
export function evaluateCircuit(rawState) {
  const state = { ...createDefaultState(), ...rawState };
  const batteryCount = clamp(Math.round(Number(state.batteryCount) || 2), 1, 3);
  const batteryVoltage = Number((batteryCount * CELL_VOLTAGE).toFixed(2));
  const mode = MODES.includes(state.mode) ? state.mode : 'material';
  const material = getMaterial(state.materialId);
  const isShortRequested = Boolean(state.shortBypass) || (mode === 'material' && material.id === 'short');

  const baseResult = {
    mode,
    batteryCount,
    batteryVoltage,
    switchClosed: Boolean(state.switchClosed),
    fuseIntact: Boolean(state.fuseIntact),
    bulbAInstalled: Boolean(state.bulbAInstalled),
    bulbBInstalled: Boolean(state.bulbBInstalled),
    materialId: material.id,
    materialCategory: material.category,
    materialResistance: material.resistance,
    isShortRequested,
    status: 'open', // 'active' | 'open' | 'insulator' | 'blown' | 'short_trip'
    totalResistance: Infinity,
    totalCurrent: 0,
    prospectiveCurrent: 0,
    wouldBlowFuse: false,
    bulbACurrent: 0,
    bulbAVoltage: 0,
    bulbABrightness: 0,
    bulbBCurrent: 0,
    bulbBVoltage: 0,
    bulbBBrightness: 0,
    totalPower: 0,
  };

  if (!state.fuseIntact) {
    return {
      ...baseResult,
      status: 'blown',
      prospectiveCurrent: Number(state.lastBlowCurrent || 0),
    };
  }

  if (!state.switchClosed) {
    return {
      ...baseResult,
      status: 'open',
    };
  }

  // Short-circuit bypass directly across battery terminals
  if (isShortRequested) {
    const totalResistance = BATTERY_INTERNAL_R + SHORT_BYPASS_R;
    const prospectiveCurrent = batteryVoltage / totalResistance;
    const wouldBlowFuse = prospectiveCurrent > FUSE_BLOW_CURRENT;
    return {
      ...baseResult,
      status: wouldBlowFuse ? 'short_trip' : 'active',
      totalResistance,
      totalCurrent: wouldBlowFuse ? 0 : prospectiveCurrent,
      prospectiveCurrent,
      wouldBlowFuse,
      totalPower: wouldBlowFuse ? 0 : batteryVoltage * prospectiveCurrent,
    };
  }

  if (mode === 'material') {
    if (!state.bulbAInstalled) {
      return { ...baseResult, status: 'open' };
    }
    if (!Number.isFinite(material.resistance)) {
      return { ...baseResult, status: 'insulator' };
    }
    const totalResistance = BATTERY_INTERNAL_R + BULB_R + material.resistance;
    const totalCurrent = batteryVoltage / totalResistance;
    const bulbAVoltage = totalCurrent * BULB_R;
    const bulbABrightness = computeBulbBrightness(bulbAVoltage, totalCurrent);
    return {
      ...baseResult,
      status: 'active',
      totalResistance,
      totalCurrent,
      prospectiveCurrent: totalCurrent,
      bulbACurrent: totalCurrent,
      bulbAVoltage,
      bulbABrightness,
      totalPower: batteryVoltage * totalCurrent,
    };
  }

  if (mode === 'series') {
    if (!state.bulbAInstalled || !state.bulbBInstalled) {
      return { ...baseResult, status: 'open' };
    }
    const totalResistance = BATTERY_INTERNAL_R + BULB_R * 2;
    const totalCurrent = batteryVoltage / totalResistance;
    const bulbVoltage = totalCurrent * BULB_R;
    const brightness = computeBulbBrightness(bulbVoltage, totalCurrent);
    return {
      ...baseResult,
      status: 'active',
      totalResistance,
      totalCurrent,
      prospectiveCurrent: totalCurrent,
      bulbACurrent: totalCurrent,
      bulbAVoltage: bulbVoltage,
      bulbABrightness: brightness,
      bulbBCurrent: totalCurrent,
      bulbBVoltage: bulbVoltage,
      bulbBBrightness: brightness,
      totalPower: batteryVoltage * totalCurrent,
    };
  }

  // Parallel mode
  const aOn = Boolean(state.bulbAInstalled);
  const bOn = Boolean(state.bulbBInstalled);
  if (!aOn && !bOn) {
    return { ...baseResult, status: 'open' };
  }
  const loadR = aOn && bOn ? BULB_R / 2 : BULB_R;
  const totalResistance = BATTERY_INTERNAL_R + loadR;
  const totalCurrent = batteryVoltage / totalResistance;
  const branchVoltage = totalCurrent * loadR;
  const bulbACurrent = aOn ? branchVoltage / BULB_R : 0;
  const bulbBCurrent = bOn ? branchVoltage / BULB_R : 0;
  const bulbAVoltage = aOn ? branchVoltage : 0;
  const bulbBVoltage = bOn ? branchVoltage : 0;
  return {
    ...baseResult,
    status: 'active',
    totalResistance,
    totalCurrent,
    prospectiveCurrent: totalCurrent,
    bulbACurrent,
    bulbAVoltage,
    bulbABrightness: computeBulbBrightness(bulbAVoltage, bulbACurrent),
    bulbBCurrent,
    bulbBVoltage,
    bulbBBrightness: computeBulbBrightness(bulbBVoltage, bulbBCurrent),
    totalPower: batteryVoltage * totalCurrent,
  };
}

/**
 * Records a tested material entry into testedMaterials (deduped by id, newest first).
 */
export function recordMaterialTest(testedMaterials, evaluation) {
  const mat = getMaterial(evaluation.materialId);
  if (!mat.isTestMaterial || evaluation.mode !== 'material') {
    return testedMaterials;
  }
  if (!evaluation.switchClosed || !evaluation.fuseIntact || !evaluation.bulbAInstalled) {
    return testedMaterials;
  }
  const entry = {
    id: mat.id,
    category: mat.category,
    current: Number(evaluation.totalCurrent.toFixed(3)),
    brightness: Number(evaluation.bulbABrightness.toFixed(2)),
    voltage: evaluation.batteryVoltage,
  };
  const filtered = (Array.isArray(testedMaterials) ? testedMaterials : []).filter(
    (item) => item.id !== mat.id,
  );
  return [entry, ...filtered].slice(0, TEST_MATERIAL_IDS.length);
}

export function serializeState(state) {
  const clean = {
    mode: MODES.includes(state.mode) ? state.mode : 'material',
    batteryCount: clamp(Math.round(Number(state.batteryCount) || 2), 1, 3),
    switchClosed: Boolean(state.switchClosed),
    bulbAInstalled: Boolean(state.bulbAInstalled),
    bulbBInstalled: Boolean(state.bulbBInstalled),
    materialId: getMaterial(state.materialId).id,
    shortBypass: Boolean(state.shortBypass),
    fuseIntact: Boolean(state.fuseIntact),
    lastBlowCurrent: Number(state.lastBlowCurrent || 0),
    showFlow: state.showFlow !== false,
    testedMaterials: Array.isArray(state.testedMaterials)
      ? state.testedMaterials.filter((item) => item && TEST_MATERIAL_IDS.includes(item.id))
      : [],
  };
  return JSON.stringify(clean);
}

export function deserializeState(raw) {
  const def = createDefaultState();
  if (!raw) return def;
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!parsed || typeof parsed !== 'object') return def;
    return {
      mode: MODES.includes(parsed.mode) ? parsed.mode : def.mode,
      batteryCount: clamp(Math.round(Number(parsed.batteryCount) || def.batteryCount), 1, 3),
      switchClosed: typeof parsed.switchClosed === 'boolean' ? parsed.switchClosed : def.switchClosed,
      bulbAInstalled: typeof parsed.bulbAInstalled === 'boolean' ? parsed.bulbAInstalled : def.bulbAInstalled,
      bulbBInstalled: typeof parsed.bulbBInstalled === 'boolean' ? parsed.bulbBInstalled : def.bulbBInstalled,
      materialId: MATERIALS.some((m) => m.id === parsed.materialId) ? parsed.materialId : def.materialId,
      shortBypass: Boolean(parsed.shortBypass),
      fuseIntact: typeof parsed.fuseIntact === 'boolean' ? parsed.fuseIntact : def.fuseIntact,
      lastBlowCurrent: Number.isFinite(Number(parsed.lastBlowCurrent)) ? Number(parsed.lastBlowCurrent) : 0,
      showFlow: typeof parsed.showFlow === 'boolean' ? parsed.showFlow : def.showFlow,
      testedMaterials: Array.isArray(parsed.testedMaterials)
        ? parsed.testedMaterials.filter((item) => item && TEST_MATERIAL_IDS.includes(item.id))
        : [],
    };
  } catch {
    return def;
  }
}
