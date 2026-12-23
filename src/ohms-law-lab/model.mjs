// ohms-law-lab — 纯函数物理模型与实验记录本（零 DOM / 零 Three.js 依赖）

export const VOLTAGE_MIN_V = 0;
export const VOLTAGE_MAX_V = 12;
export const RHEOSTAT_MIN_OHM = 5;
export const RHEOSTAT_MAX_OHM = 50;
export const FIXED_RESISTORS = Object.freeze([5, 10, 20]);
export const LOAD_TYPES = Object.freeze(['resistor', 'rheostat', 'bulb']);
export const AMMETER_RANGES_A = Object.freeze([0.6, 3]);
export const VOLTMETER_RANGES_V = Object.freeze([3, 15]);

export const BULB_COLD_OHM = 4.0;
export const BULB_THERMAL_COEFF = 0.22; // R(U) = 4 * (1 + 0.22 * U)
export const BULB_RATED_MAX_V = 9.0;
export const BULB_RATED_MAX_W = 6.8;
export const MAX_OBSERVATIONS = 18;

export const DEFAULT_SETUP = Object.freeze({
  loadType: 'resistor', // 'resistor' | 'rheostat' | 'bulb'
  switchClosed: true,
  voltageV: 3.0,
  fixedOhm: 10,
  rheostatOhm: 15,
  ammeterRangeA: 3,
  voltmeterRangeV: 15,
});

export function roundTo(value, digits = 3) {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function clamp(value, min, max) {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

export function sanitizeSetup(input = {}) {
  const loadType = LOAD_TYPES.includes(input.loadType) ? input.loadType : DEFAULT_SETUP.loadType;
  const switchClosed = typeof input.switchClosed === 'boolean' ? input.switchClosed : DEFAULT_SETUP.switchClosed;
  const voltageV = roundTo(clamp(Number(input.voltageV ?? DEFAULT_SETUP.voltageV), VOLTAGE_MIN_V, VOLTAGE_MAX_V), 1);
  const rawFixed = Number(input.fixedOhm ?? input.resistanceOhm ?? DEFAULT_SETUP.fixedOhm);
  const fixedOhm = FIXED_RESISTORS.includes(rawFixed) ? rawFixed : DEFAULT_SETUP.fixedOhm;
  const rheostatOhm = Math.round(clamp(Number(input.rheostatOhm ?? DEFAULT_SETUP.rheostatOhm), RHEOSTAT_MIN_OHM, RHEOSTAT_MAX_OHM));
  const rawAmp = Number(input.ammeterRangeA ?? DEFAULT_SETUP.ammeterRangeA);
  const ammeterRangeA = AMMETER_RANGES_A.includes(rawAmp) ? rawAmp : DEFAULT_SETUP.ammeterRangeA;
  const rawVolt = Number(input.voltmeterRangeV ?? DEFAULT_SETUP.voltmeterRangeV);
  const voltmeterRangeV = VOLTMETER_RANGES_V.includes(rawVolt) ? rawVolt : DEFAULT_SETUP.voltmeterRangeV;
  return {
    loadType,
    switchClosed,
    voltageV,
    fixedOhm,
    rheostatOhm,
    ammeterRangeA,
    voltmeterRangeV,
  };
}

/**
 * 欧姆定律：I = U / R (SI 单位: V, Ω -> A)
 */
export function currentFromOhmLaw(voltageV, resistanceOhm) {
  if (!Number.isFinite(voltageV) || voltageV < 0) {
    throw new RangeError('Voltage must be a finite non-negative number');
  }
  if (!Number.isFinite(resistanceOhm) || resistanceOhm <= 0) {
    throw new RangeError('Resistance must be a finite positive number');
  }
  return roundTo(voltageV / resistanceOhm, 4);
}

/**
 * 小灯泡非欧姆升温电阻模型：温度随电压升高，电阻单调增大
 */
export function bulbResistanceOhm(voltageV) {
  const u = clamp(Number(voltageV) || 0, 0, VOLTAGE_MAX_V);
  return roundTo(BULB_COLD_OHM * (1 + BULB_THERMAL_COEFF * u), 2);
}

/**
 * 当前负载的等效电阻 (Ω)
 */
export function effectiveResistanceOhm(setup) {
  const s = sanitizeSetup(setup);
  if (s.loadType === 'resistor') return s.fixedOhm;
  if (s.loadType === 'rheostat') return s.rheostatOhm;
  return bulbResistanceOhm(s.switchClosed ? s.voltageV : 0);
}

/**
 * 4 色环定值电阻配色（用于 3D 陶瓷电阻渲染）
 */
export function resistorColorBands(ohm) {
  if (ohm === 5) return ['#2ea043', '#1c1f24', '#d4a63a', '#d4a63a'];   // 绿 黑 金 金 (5.0 Ω ±5%)
  if (ohm === 20) return ['#d93838', '#1c1f24', '#1c1f24', '#d4a63a'];  // 红 黑 黑 金 (20 Ω ±5%)
  return ['#8b4513', '#1c1f24', '#1c1f24', '#d4a63a'];                  // 棕 黑 黑 金 (10 Ω ±5%)
}

/**
 * 计算实时电路状态（含刀闸断开、量程超限、灯泡过载保护）
 */
export function measureCircuit(rawSetup) {
  const setup = sanitizeSetup(rawSetup);
  const resistanceOhm = effectiveResistanceOhm(setup);

  if (!setup.switchClosed) {
    return {
      ok: false,
      status: 'open',
      reason: 'switch-open',
      supplyVoltageV: setup.voltageV,
      voltageV: 0,
      currentA: 0,
      resistanceOhm,
      powerW: 0,
      theoreticalCurrentA: 0,
      bulbBrightness: 0,
      overloaded: false,
    };
  }

  const theoreticalCurrentA = currentFromOhmLaw(setup.voltageV, resistanceOhm);
  const theoreticalPowerW = roundTo(setup.voltageV * theoreticalCurrentA, 3);

  if (setup.loadType === 'bulb' && setup.voltageV > BULB_RATED_MAX_V + 1e-9) {
    return {
      ok: false,
      status: 'protected',
      reason: 'bulb-overload',
      supplyVoltageV: setup.voltageV,
      voltageV: 0,
      currentA: 0,
      resistanceOhm,
      powerW: 0,
      theoreticalCurrentA,
      bulbBrightness: 0,
      overloaded: true,
    };
  }

  if (setup.voltageV > setup.voltmeterRangeV + 1e-9) {
    return {
      ok: false,
      status: 'protected',
      reason: 'voltmeter-overload',
      supplyVoltageV: setup.voltageV,
      voltageV: 0,
      currentA: 0,
      resistanceOhm,
      powerW: 0,
      theoreticalCurrentA,
      bulbBrightness: 0,
      overloaded: true,
    };
  }

  if (theoreticalCurrentA > setup.ammeterRangeA + 1e-9) {
    return {
      ok: false,
      status: 'protected',
      reason: 'ammeter-overload',
      supplyVoltageV: setup.voltageV,
      voltageV: 0,
      currentA: 0,
      resistanceOhm,
      powerW: 0,
      theoreticalCurrentA,
      bulbBrightness: 0,
      overloaded: true,
    };
  }

  const bulbBrightness = setup.loadType === 'bulb'
    ? clamp(Math.pow(theoreticalPowerW / BULB_RATED_MAX_W, 0.72), 0, 1)
    : 0;

  return {
    ok: true,
    status: 'live',
    reason: null,
    supplyVoltageV: setup.voltageV,
    voltageV: setup.voltageV,
    currentA: theoreticalCurrentA,
    resistanceOhm,
    powerW: theoreticalPowerW,
    theoreticalCurrentA,
    bulbBrightness,
    overloaded: false,
  };
}

/**
 * 指针偏转归一化 [0, 1]（带表盘满量程保护）
 */
export function needleRatio(value, range) {
  if (!Number.isFinite(value) || !Number.isFinite(range) || range <= 0) return 0;
  return clamp(value / range, 0, 1.06);
}

/**
 * 生成当前负载的理论 U-I 曲线采样点（用于迷你 HUD 与观测图）
 */
export function theoryCurvePoints(setup, steps = 24) {
  const s = sanitizeSetup(setup);
  const maxU = s.loadType === 'bulb' ? BULB_RATED_MAX_V : VOLTAGE_MAX_V;
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const u = roundTo((i / steps) * maxU, 2);
    const r = s.loadType === 'resistor'
      ? s.fixedOhm
      : s.loadType === 'rheostat'
        ? s.rheostatOhm
        : bulbResistanceOhm(u);
    const curr = roundTo(u / r, 4);
    pts.push({ voltageV: u, currentA: curr });
  }
  return pts;
}

/**
 * 映射 (U, I) 到 SVG 坐标
 */
export function plotPoint(voltageV, currentA, bounds = { x0: 36, y0: 146, w: 256, h: 124, maxU: 12, maxI: 2.5 }) {
  const x = bounds.x0 + clamp(voltageV / bounds.maxU, 0, 1) * bounds.w;
  const y = bounds.y0 - clamp(currentA / bounds.maxI, 0, 1) * bounds.h;
  return { x: roundTo(x, 1), y: roundTo(y, 1) };
}

/**
 * 实验状态容器
 */
export function createExperiment(initialSetup = {}, observations = []) {
  return {
    setup: sanitizeSetup(initialSetup),
    observations: sanitizeObservations(observations),
  };
}

export function sanitizeObservations(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const loadType = LOAD_TYPES.includes(item.loadType) ? item.loadType : 'resistor';
    const voltageV = Number(item.voltageV);
    const currentA = Number(item.currentA);
    const resistanceOhm = Number(item.resistanceOhm);
    if (!Number.isFinite(voltageV) || !Number.isFinite(currentA) || !Number.isFinite(resistanceOhm)) continue;
    if (voltageV < 0 || voltageV > VOLTAGE_MAX_V || currentA < 0 || resistanceOhm <= 0) continue;
    out.push({
      loadType,
      voltageV: roundTo(voltageV, 1),
      currentA: roundTo(currentA, 3),
      resistanceOhm: roundTo(resistanceOhm, 2),
      powerW: roundTo(Number.isFinite(Number(item.powerW)) ? Number(item.powerW) : voltageV * currentA, 2),
    });
    if (out.length >= MAX_OBSERVATIONS) break;
  }
  return out;
}

export function patchSetup(experiment, patch) {
  return {
    ...experiment,
    setup: sanitizeSetup({ ...experiment.setup, ...patch }),
  };
}

export function recordObservation(experiment) {
  const reading = measureCircuit(experiment.setup);
  if (!reading.ok) {
    return { ok: false, reason: reading.reason, experiment, reading };
  }
  const entry = {
    loadType: experiment.setup.loadType,
    voltageV: reading.voltageV,
    currentA: roundTo(reading.currentA, 3),
    resistanceOhm: reading.resistanceOhm,
    powerW: roundTo(reading.powerW, 2),
  };
  const nextObs = [...experiment.observations, entry].slice(-MAX_OBSERVATIONS);
  return {
    ok: true,
    reason: null,
    entry,
    reading,
    experiment: { ...experiment, observations: nextObs },
  };
}

export function clearObservations(experiment) {
  return { ...experiment, observations: [] };
}

export function restoreExperiment(raw) {
  if (!raw || typeof raw !== 'object') return createExperiment();
  return createExperiment(raw.setup || {}, raw.observations || []);
}

export function fmtNum(value, maxDecimals = 2) {
  if (!Number.isFinite(value)) return '0';
  return Number(value.toFixed(maxDecimals)).toString();
}
