// Pure physics model for Mini Pyramid 3D Simple Machines Lab (no DOM dependencies)

export const TARGET_HEIGHT = 3.0; // m (limestone platform height for ramp & pulley)
export const LEVER_LIFT_HEIGHT = 1.0; // m (single-stroke plinth height for stone lever)
export const WORKER_MAX_FORCE = 450; // N (maximum human pulling/pushing force)
export const STONE_WEIGHTS = Object.freeze([600, 1200, 1800]); // N

export const RAMP_MIN_LENGTH = 4.0;
export const RAMP_MAX_LENGTH = 12.0;
export const RAMP_STEP = 0.5;
export const RAMP_FRICTION_MU = 0.08; // light wooden-log rolling friction

export const LEVER_TOTAL_LENGTH = 8.0; // m
export const LEVER_MIN_EFFORT_ARM = 2.0; // m
export const LEVER_MAX_EFFORT_ARM = 6.4; // m
export const LEVER_STEP = 0.2;
export const LEVER_FRICTION_RATE = 0.08; // pivot friction fraction

export const PULLEY_MIN_STRANDS = 1;
export const PULLEY_MAX_STRANDS = 4;
export const PULLEY_FRICTION_PER_STRAND = 0.05; // axle & rope friction per supporting strand

export const MAX_LOG_ENTRIES = 12;

export const MACHINES = Object.freeze(['ramp', 'lever', 'pulley']);

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function round1(n) {
  return Math.round(n * 10) / 10;
}

export function round2(n) {
  return Math.round(n * 100) / 100;
}

export function createDefaultState() {
  return {
    machine: 'ramp',
    stoneWeight: 1200,
    rampLength: 4.5,
    effortArm: 5.6,
    pulleyStrands: 1,
    frictionEnabled: false,
    showForces: true,
    logs: [],
  };
}

export function sanitizeState(raw) {
  const base = createDefaultState();
  if (!raw || typeof raw !== 'object') return base;
  const machine = MACHINES.includes(raw.machine) ? raw.machine : base.machine;
  const stoneWeight = STONE_WEIGHTS.includes(Number(raw.stoneWeight))
    ? Number(raw.stoneWeight)
    : base.stoneWeight;
  const rampLength = Number.isFinite(Number(raw.rampLength))
    ? round1(clamp(Number(raw.rampLength), RAMP_MIN_LENGTH, RAMP_MAX_LENGTH))
    : base.rampLength;
  const effortArm = Number.isFinite(Number(raw.effortArm))
    ? round1(clamp(Number(raw.effortArm), LEVER_MIN_EFFORT_ARM, LEVER_MAX_EFFORT_ARM))
    : base.effortArm;
  const pulleyStrands = Number.isFinite(Number(raw.pulleyStrands))
    ? Math.round(clamp(Number(raw.pulleyStrands), PULLEY_MIN_STRANDS, PULLEY_MAX_STRANDS))
    : base.pulleyStrands;
  const frictionEnabled = Boolean(raw.frictionEnabled);
  const showForces = raw.showForces === undefined ? true : Boolean(raw.showForces);
  const logs = Array.isArray(raw.logs)
    ? raw.logs.slice(0, MAX_LOG_ENTRIES).filter((entry) => entry && typeof entry === 'object' && MACHINES.includes(entry.machine))
    : [];

  return {
    machine,
    stoneWeight,
    rampLength,
    effortArm,
    pulleyStrands,
    frictionEnabled,
    showForces,
    logs,
  };
}

export function computeRampMetrics(stoneWeight, rampLength, frictionEnabled = false) {
  const G = STONE_WEIGHTS.includes(stoneWeight) ? stoneWeight : 1200;
  const L = clamp(Number(rampLength) || 4.5, RAMP_MIN_LENGTH, RAMP_MAX_LENGTH);
  const h = TARGET_HEIGHT;
  const sinTheta = h / L;
  const cosTheta = Math.sqrt(Math.max(0, 1 - sinTheta * sinTheta));
  const angleDeg = (Math.asin(sinTheta) * 180) / Math.PI;
  const ima = L / h;

  const idealForce = G * sinTheta;
  const frictionForce = frictionEnabled ? RAMP_FRICTION_MU * G * cosTheta : 0;
  const actualForce = idealForce + frictionForce;
  const distance = L;
  const idealWork = G * h;
  const actualWork = actualForce * distance;
  const extraWork = Math.max(0, actualWork - idealWork);
  const efficiency = actualWork > 0 ? idealWork / actualWork : 1;
  const canLift = actualForce <= WORKER_MAX_FORCE + 1e-6;

  return {
    machine: 'ramp',
    stoneWeight: G,
    liftHeight: h,
    rampLength: round1(L),
    angleDeg: round1(angleDeg),
    ima: round2(ima),
    idealForce: round1(idealForce),
    frictionForce: round1(frictionForce),
    actualForce: round1(actualForce),
    distance: round2(distance),
    idealWork: Math.round(idealWork),
    actualWork: Math.round(actualWork),
    extraWork: Math.round(extraWork),
    efficiency: round2(efficiency),
    canLift,
    verdictKey: canLift ? 'ok' : 'ramp-steep',
  };
}

export function computeLeverMetrics(stoneWeight, effortArmInput, frictionEnabled = false) {
  const G = STONE_WEIGHTS.includes(stoneWeight) ? stoneWeight : 1200;
  const effortArm = clamp(Number(effortArmInput) || 5.6, LEVER_MIN_EFFORT_ARM, LEVER_MAX_EFFORT_ARM);
  const loadArm = LEVER_TOTAL_LENGTH - effortArm;
  const h = LEVER_LIFT_HEIGHT;
  const ima = effortArm / loadArm;

  let leverClass = 'equal';
  if (effortArm - loadArm > 0.05) leverClass = 'force-saving';
  else if (loadArm - effortArm > 0.05) leverClass = 'distance-saving';

  const idealForce = G * (loadArm / effortArm);
  const frictionForce = frictionEnabled ? idealForce * LEVER_FRICTION_RATE : 0;
  const actualForce = idealForce + frictionForce;
  const distance = h * ima;
  const idealWork = G * h;
  const actualWork = actualForce * distance;
  const extraWork = Math.max(0, actualWork - idealWork);
  const efficiency = actualWork > 0 ? idealWork / actualWork : 1;
  const canLift = actualForce <= WORKER_MAX_FORCE + 1e-6;

  let verdictKey = 'ok';
  if (!canLift) {
    verdictKey = leverClass === 'distance-saving' ? 'lever-effort-short' : 'lever-need-closer';
  }

  return {
    machine: 'lever',
    stoneWeight: G,
    liftHeight: h,
    effortArm: round1(effortArm),
    loadArm: round1(loadArm),
    leverClass,
    ima: round2(ima),
    idealForce: round1(idealForce),
    frictionForce: round1(frictionForce),
    actualForce: round1(actualForce),
    distance: round2(distance),
    idealWork: Math.round(idealWork),
    actualWork: Math.round(actualWork),
    extraWork: Math.round(extraWork),
    efficiency: round2(efficiency),
    canLift,
    verdictKey,
  };
}

export function computePulleyMetrics(stoneWeight, strandsInput, frictionEnabled = false) {
  const G = STONE_WEIGHTS.includes(stoneWeight) ? stoneWeight : 1200;
  const strands = Math.round(clamp(Number(strandsInput) || 1, PULLEY_MIN_STRANDS, PULLEY_MAX_STRANDS));
  const h = TARGET_HEIGHT;
  const ima = strands;

  const idealForce = G / strands;
  const frictionForce = frictionEnabled ? idealForce * (PULLEY_FRICTION_PER_STRAND * strands) : 0;
  const actualForce = idealForce + frictionForce;
  const distance = h * strands;
  const idealWork = G * h;
  const actualWork = actualForce * distance;
  const extraWork = Math.max(0, actualWork - idealWork);
  const efficiency = actualWork > 0 ? idealWork / actualWork : 1;
  const canLift = actualForce <= WORKER_MAX_FORCE + 1e-6;

  let verdictKey = 'ok';
  if (!canLift) {
    verdictKey = strands === 1 ? 'pulley-fixed-only' : 'pulley-more-strands';
  }

  return {
    machine: 'pulley',
    stoneWeight: G,
    liftHeight: h,
    pulleyStrands: strands,
    isFixedOnly: strands === 1,
    ima: round2(ima),
    idealForce: round1(idealForce),
    frictionForce: round1(frictionForce),
    actualForce: round1(actualForce),
    distance: round2(distance),
    idealWork: Math.round(idealWork),
    actualWork: Math.round(actualWork),
    extraWork: Math.round(extraWork),
    efficiency: round2(efficiency),
    canLift,
    verdictKey,
  };
}

export function computeMetrics(state) {
  const s = sanitizeState(state);
  if (s.machine === 'lever') {
    return computeLeverMetrics(s.stoneWeight, s.effortArm, s.frictionEnabled);
  }
  if (s.machine === 'pulley') {
    return computePulleyMetrics(s.stoneWeight, s.pulleyStrands, s.frictionEnabled);
  }
  return computeRampMetrics(s.stoneWeight, s.rampLength, s.frictionEnabled);
}

export function createLogEntry(state, metrics = computeMetrics(state)) {
  const s = sanitizeState(state);
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    machine: s.machine,
    stoneWeight: metrics.stoneWeight,
    liftHeight: metrics.liftHeight,
    rampLength: s.rampLength,
    effortArm: s.effortArm,
    loadArm: round1(LEVER_TOTAL_LENGTH - s.effortArm),
    pulleyStrands: s.pulleyStrands,
    ima: metrics.ima,
    actualForce: metrics.actualForce,
    distance: metrics.distance,
    idealWork: metrics.idealWork,
    actualWork: metrics.actualWork,
    frictionEnabled: s.frictionEnabled,
    canLift: metrics.canLift,
  };
}

export function appendLogEntry(logs, entry) {
  const list = Array.isArray(logs) ? logs : [];
  return [entry, ...list].slice(0, MAX_LOG_ENTRIES);
}

export function serializeState(state) {
  return JSON.stringify(sanitizeState(state));
}

export function deserializeState(rawJson) {
  if (typeof rawJson !== 'string' || !rawJson.trim()) return createDefaultState();
  try {
    return sanitizeState(JSON.parse(rawJson));
  } catch {
    return createDefaultState();
  }
}
