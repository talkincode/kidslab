// pressure-buoyancy-lab 物理模型（无 DOM，可单测）
//
// 单位约定：密度 g/cm³（= 10³ kg/m³），体积 cm³，长度 cm，力 N。g 取 9.8 N/kg。
// 溢水杯事先装满到溢水口；物块浸入时排开的液体全部溢到旁边接水烧杯中，电子秤读出 G_排。

export const G = 9.8;

export const MATERIALS = [
  { id: 'wood', density: 0.6 },
  { id: 'ice', density: 0.92 },
  { id: 'aluminum', density: 2.7 },
  { id: 'iron', density: 7.87 },
  { id: 'gold', density: 19.3 },
];
export const LIQUIDS = [
  { id: 'water', density: 1.0 },
  { id: 'oil', density: 0.8 },
  { id: 'brine', density: 1.2 },
  { id: 'mercury', density: 13.6 },
];
export const STATES = ['hang', 'free'];

export const VOLUME_MIN = 20; // cm³
export const VOLUME_MAX = 200;
export const BLOCK_RATIO = 1.5; // 物块高 / 底面边长
export const TANK_DEPTH = 16; // cm，溢水口以下液体深度
export const PROBE_MAX = 15; // cm

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const finite = (v) => typeof v === 'number' && Number.isFinite(v);

export const materialById = (id) => MATERIALS.find((m) => m.id === id) || null;
export const liquidById = (id) => LIQUIDS.find((l) => l.id === id) || null;

/** 物块尺寸：正方形底面，高 = 1.5 × 边长。返回 cm。 */
export function blockSize(volume) {
  const side = Math.cbrt(volume / BLOCK_RATIO);
  return { side, height: side * BLOCK_RATIO, area: side * side };
}

export function createState(patch = {}) {
  const base = {
    material: 'aluminum',
    liquid: 'water',
    volume: 100,
    mode: 'hang',
    immersion: 0, // 悬挂模式：设定的浸入深度 cm（物块底面在液面下的深度）
    probe: 5, // 压强探头深度 cm
    // 自由浮沉的动力学状态
    depth: -12, // 自由模式：物块底面在液面下的深度 cm（负 = 在液面上方）
    velocity: 0, // cm/s，向下为正
    released: false,
    bottom: false,
  };
  const r = patchState(base, patch);
  return r.ok ? r.state : base;
}

export function patchState(state, patch = {}) {
  const next = { ...state };
  if (patch.material !== undefined) {
    if (!materialById(patch.material)) return { ok: false, reason: 'material', state };
    next.material = patch.material;
  }
  if (patch.liquid !== undefined) {
    if (!liquidById(patch.liquid)) return { ok: false, reason: 'liquid', state };
    next.liquid = patch.liquid;
  }
  if (patch.volume !== undefined) {
    if (!finite(patch.volume)) return { ok: false, reason: 'volume', state };
    next.volume = clamp(patch.volume, VOLUME_MIN, VOLUME_MAX);
  }
  if (patch.mode !== undefined) {
    if (!STATES.includes(patch.mode)) return { ok: false, reason: 'mode', state };
    next.mode = patch.mode;
  }
  if (patch.immersion !== undefined) {
    if (!finite(patch.immersion)) return { ok: false, reason: 'immersion', state };
    next.immersion = clamp(patch.immersion, 0, maxImmersion(next.volume));
  }
  if (patch.probe !== undefined) {
    if (!finite(patch.probe)) return { ok: false, reason: 'probe', state };
    next.probe = clamp(patch.probe, 0, PROBE_MAX);
  }
  if (patch.volume !== undefined) next.immersion = clamp(next.immersion, 0, maxImmersion(next.volume));
  if (patch.mode !== undefined && patch.mode !== state.mode) {
    next.depth = -blockSize(next.volume).height * 0.9;
    next.velocity = 0;
    next.released = false;
    next.bottom = false;
  }
  if ((patch.material !== undefined || patch.liquid !== undefined || patch.volume !== undefined) && next.mode === 'free') {
    next.depth = -blockSize(next.volume).height * 0.9;
    next.velocity = 0;
    next.released = false;
    next.bottom = false;
  }
  return { ok: true, state: next };
}

/** 悬挂模式下最大浸入深度：物块完全浸没且底面到达杯底之前。 */
export function maxImmersion(volume) {
  const { height } = blockSize(volume);
  return Math.min(TANK_DEPTH - 0.5, height + 6);
}

export function massKg(state) {
  return materialById(state.material).density * state.volume / 1000;
}
export function weight(state) {
  return massKg(state) * G;
}

/** 浸入深度（底面在液面下，cm），按模式取值。 */
export function submergedDepth(state) {
  const { height } = blockSize(state.volume);
  const d = state.mode === 'hang' ? state.immersion : state.depth;
  return clamp(d, 0, height);
}

/** 排开液体体积 cm³。 */
export function displacedVolume(state) {
  const { area } = blockSize(state.volume);
  return area * submergedDepth(state);
}

/** 浮力 N（= 排开液体重力）。 */
export function buoyancy(state, subVol = displacedVolume(state)) {
  const rho = liquidById(state.liquid).density;
  return rho * 1000 * G * subVol * 1e-6;
}

/** 溢到烧杯中液体的重力 G_排（N）。 */
export function overflowWeight(state) {
  return buoyancy(state);
}

/**
 * 弹簧测力计示数（悬挂模式）。
 * 物块被缓慢放下：密度小于液体时，浸入到漂浮深度后绳子松弛，示数为 0，物块不再继续下沉（除非……此处简化为绳子只能拉不能压）。
 */
export function springReading(state) {
  const Wm = weight(state);
  const Fb = buoyancy(state);
  return Math.max(0, Wm - Fb);
}

/** 悬挂模式下物块实际浸入深度：若浮力已等于重力且继续下放支架，绳子松弛，物块保持漂浮深度。 */
export function effectiveHangDepth(state) {
  const rho = liquidById(state.liquid).density;
  const rhoO = materialById(state.material).density;
  const { height } = blockSize(state.volume);
  if (rhoO < rho) return Math.min(state.immersion, height * rhoO / rho);
  return Math.min(state.immersion, height);
}

export function hangState(state) {
  return { ...state, mode: 'hang', immersion: effectiveHangDepth(state) };
}

/** 液体压强 Pa。h 单位 cm。 */
export function liquidPressure(rho, hCm) {
  return rho * 1000 * G * hCm / 100;
}

export function probePressure(state) {
  return liquidPressure(liquidById(state.liquid).density, state.probe);
}

/** 自由浮沉的最终状态：'float' | 'suspend' | 'sink'。 */
export function floatOutcome(state) {
  const rho = liquidById(state.liquid).density;
  const rhoO = materialById(state.material).density;
  if (Math.abs(rhoO - rho) < 1e-9) return 'suspend';
  return rhoO < rho ? 'float' : 'sink';
}

/** 漂浮时露出液面的体积分数 = 1 − ρ物/ρ液。 */
export function exposedFraction(state) {
  const rho = liquidById(state.liquid).density;
  const rhoO = materialById(state.material).density;
  return rhoO < rho ? 1 - rhoO / rho : 0;
}

/** 自由模式：松手。 */
export function release(state) {
  if (state.mode !== 'free') return { ok: false, reason: 'mode', state };
  return { ok: true, state: { ...state, released: true } };
}

/** 自由模式：把物块重新提起到液面上方。 */
export function lift(state) {
  return { ok: true, state: { ...state, depth: -blockSize(state.volume).height * 0.9, velocity: 0, released: false, bottom: false } };
}

/**
 * 自由浮沉动力学：m a = 浮力 − 重力 − 阻尼。depth 为底面在液面下深度（向下为正方向的位移）。
 */
export function stepFree(state, dt) {
  if (!finite(dt) || dt < 0) return { ok: false, reason: 'dt', state };
  if (state.mode !== 'free' || !state.released) return { ok: true, state: { ...state }, events: [] };
  const next = { ...state };
  const events = [];
  const { height, area } = blockSize(state.volume);
  const m = massKg(state);
  const rho = liquidById(state.liquid).density * 1000;
  const steps = Math.max(1, Math.ceil(Math.min(dt, 0.05) / (1 / 240)));
  const h = Math.min(dt, 0.05) / steps;
  const bottomDepth = TANK_DEPTH - 0.4; // 底面触底时的 depth
  for (let i = 0; i < steps; i += 1) {
    const sub = clamp(next.depth, 0, height);
    const vSub = area * sub * 1e-6;
    const Fb = rho * G * vSub;
    const W = m * G;
    const inLiquid = next.depth > 0 ? clamp(next.depth / height, 0.15, 1) : 0;
    const damp = (0.9 + 2.2 * inLiquid) * (rho / 1000) ** 0.5; // N·s/m
    let a = ((W - Fb) - damp * (next.velocity / 100)) / m; // m/s²，向下为正
    // 空气阻力很小，忽略；单位换算：a (m/s²) → cm/s²
    next.velocity += a * 100 * h;
    const before = next.depth;
    next.depth += next.velocity * h;
    if (before <= 0 && next.depth > 0 && next.velocity > 0) events.push({ type: 'splash', speed: Math.abs(next.velocity) });
    if (next.depth >= bottomDepth) {
      if (!next.bottom && next.velocity > 5) events.push({ type: 'bottom' });
      next.depth = bottomDepth;
      next.velocity = 0;
      next.bottom = true;
    } else {
      next.bottom = false;
    }
    // 漂浮稳定后停在平衡位置，避免数值抖动
    if (floatOutcome(next) === 'float') {
      const eq = height * materialById(next.material).density / rho * 1000;
      if (Math.abs(next.depth - eq) < 0.01 && Math.abs(next.velocity) < 0.05) { next.depth = eq; next.velocity = 0; }
    }
  }
  return { ok: true, state: next, events };
}

/** 读数汇总。 */
export function readings(state) {
  const view = state.mode === 'hang' ? hangState(state) : state;
  const G_obj = weight(state);
  const Vdisp = displacedVolume(view);
  const Fb = buoyancy(view);
  const spring = state.mode === 'hang' ? Math.max(0, G_obj - Fb) : null;
  return {
    weight: G_obj,
    mass: massKg(state),
    displacedVolume: Vdisp,
    buoyancy: Fb,
    overflow: Fb,
    spring,
    apparentLoss: spring === null ? null : G_obj - spring,
    submergedDepth: submergedDepth(view),
    pressure: probePressure(state),
    outcome: floatOutcome(state),
  };
}
