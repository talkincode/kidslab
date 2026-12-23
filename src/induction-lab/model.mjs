// induction-lab 物理模型（无 DOM，可在 node 单测中直接运行）
//
// 约定：
// - 线圈（螺线管）轴线沿 x，中心在原点；线圈从右侧（+x）看，正电流方向按右手螺旋使线圈内部磁场指向 +x。
// - 条形磁铁在轴线上，中心位置 x（m）。polarity = +1 表示 N 极朝向 −x（即朝左），polarity = −1 表示翻面后 N 极朝右。
// - 磁铁用「磁荷模型」近似：两端各一个点磁荷 ±q_m，B = (μ0/4π) q_m r̂ / r²。
// - 穿过每匝的磁通用点磁荷对同轴圆盘的解析立体角公式，再对螺线管长度上的各匝求平均，乘以匝数 N。
// - 感应电动势 ε = −d(NΦ)/dt（法拉第电磁感应定律，负号即楞次定律）。

export const MU0 = 4 * Math.PI * 1e-7;
export const G = 9.8;

export const TURNS = [100, 200, 400];
export const AREAS = [
  { id: 'small', radius: 0.024 },
  { id: 'medium', radius: 0.032 },
  { id: 'large', radius: 0.042 },
];
export const MODES = ['manual', 'oscillate', 'generator'];

export const COIL_LENGTH = 0.1; // m，螺线管绕线长度
export const MAGNET_LENGTH = 0.09; // m
export const MAGNET_HALF_W = 0.011; // m，磁铁半宽（横截面 22 mm）
export const POLE_STRENGTH = 260; // A·m，单个磁荷 q_m（对应磁矩 ≈ 23 A·m²，端面附近磁场约 0.2 T 量级）
export const CIRCUIT_RESISTANCE = 8; // Ω，线圈 + 检流计 + 灯泡回路总电阻（理想化为常量）
export const METER_FULL_SCALE = 0.012; // A，检流计满偏电流 ±12 mA
export const BULB_REF_POWER = 0.0015; // W，灯泡亮度参考功率

export const X_MIN = -0.3;
export const X_MAX = 0.3;
export const GEN_X = 0.16; // 发电机模式磁铁中心位置
export const GEN_ANGLE_MAX = 80 * Math.PI / 180; // 发电机摆角幅度（避免磁铁碰到线圈）
export const FREQ_MIN = 0.2;
export const FREQ_MAX = 2;
export const PULSE_OUT = 0.19;
export const PULSE_IN = 0.015;
export const PULSE_DURATION = 0.45; // s

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const finite = (v) => typeof v === 'number' && Number.isFinite(v);

export function areaById(id) {
  return AREAS.find((a) => a.id === id) || null;
}

export function createState(patch = {}) {
  const s = {
    mode: 'manual',
    turns: 200,
    area: 'medium',
    polarity: 1,
    x: 0.19,
    angle: 0,
    freq: 0.6,
    time: 0,
    pulse: null,
    running: true,
    fluxLinkage: 0,
    emf: 0,
    current: 0,
    dFluxDt: 0,
  };
  const r = patchState(s, patch);
  const state = r.ok ? r.state : s;
  state.fluxLinkage = fluxLinkage(state);
  return state;
}

/** 校验并合并参数；非法输入返回 { ok:false, reason }，不改动原状态。 */
export function patchState(state, patch = {}) {
  const next = { ...state };
  if (patch.mode !== undefined) {
    if (!MODES.includes(patch.mode)) return { ok: false, reason: 'mode', state };
    next.mode = patch.mode;
  }
  if (patch.turns !== undefined) {
    if (!TURNS.includes(patch.turns)) return { ok: false, reason: 'turns', state };
    next.turns = patch.turns;
  }
  if (patch.area !== undefined) {
    if (!areaById(patch.area)) return { ok: false, reason: 'area', state };
    next.area = patch.area;
  }
  if (patch.polarity !== undefined) {
    if (patch.polarity !== 1 && patch.polarity !== -1) return { ok: false, reason: 'polarity', state };
    next.polarity = patch.polarity;
  }
  if (patch.x !== undefined) {
    if (!finite(patch.x)) return { ok: false, reason: 'x', state };
    next.x = clamp(patch.x, X_MIN, X_MAX);
  }
  if (patch.freq !== undefined) {
    if (!finite(patch.freq)) return { ok: false, reason: 'freq', state };
    next.freq = clamp(patch.freq, FREQ_MIN, FREQ_MAX);
  }
  if (patch.angle !== undefined) {
    if (!finite(patch.angle)) return { ok: false, reason: 'angle', state };
    next.angle = patch.angle;
  }
  if (patch.running !== undefined) next.running = Boolean(patch.running);
  if (patch.mode !== undefined && patch.mode !== state.mode) {
    next.pulse = null;
    next.time = 0;
    if (next.mode === 'generator') { next.x = GEN_X; next.angle = 0; }
    else { next.angle = 0; if (next.mode === 'oscillate') next.x = 0; else if (state.mode === 'generator') next.x = 0.19; }
  }
  return { ok: true, state: next };
}

// ---------------------------------------------------------------- 磁场与磁通

/** 磁铁两端磁荷：返回 [{ x, y, q }]，坐标相对线圈中心。angle 为磁铁轴线与 +x 的夹角。 */
export function poles(state) {
  const half = MAGNET_LENGTH / 2;
  const a = state.mode === 'generator' ? state.angle : 0;
  const cx = state.mode === 'generator' ? GEN_X : state.x;
  // polarity=+1：N 极朝 −x（左端为 N）
  const dirX = -state.polarity * Math.cos(a);
  const dirY = -state.polarity * Math.sin(a);
  return [
    { x: cx + dirX * half, y: dirY * half, q: POLE_STRENGTH },
    { x: cx - dirX * half, y: -dirY * half, q: -POLE_STRENGTH },
  ];
}

/** 轴线上点磁荷 q 在位于 xt 的同轴圆盘（半径 a）上的磁通（Wb），方向取 +x。 */
export function poleFluxOnAxis(q, xp, xt, a) {
  const d = xt - xp; // 盘相对磁荷的位置
  if (Math.abs(d) < 1e-9) return 0; // 磁荷恰在盘面：左右极限的平均
  const frac = 1 - Math.abs(d) / Math.hypot(d, a);
  return (MU0 * q / 2) * Math.sign(d) * frac;
}

function BxDipolePole(q, px, py, x, y, z) {
  const dx = x - px; const dy = y - py; const dz = z;
  const r2 = dx * dx + dy * dy + dz * dz;
  const r = Math.sqrt(r2);
  if (r < 1e-6) return 0;
  return (MU0 / (4 * Math.PI)) * q * dx / (r2 * r);
}

const RADIAL = 14;
const ANGULAR = 40;
/** 数值积分：任意位置点磁荷穿过位于 xt 的线圈圆盘的磁通。 */
export function poleFluxNumeric(q, px, py, xt, a) {
  let sum = 0;
  for (let i = 0; i < RADIAL; i += 1) {
    const rho = ((i + 0.5) / RADIAL) * a;
    const dA = (a / RADIAL) * rho * ((2 * Math.PI) / ANGULAR);
    for (let j = 0; j < ANGULAR; j += 1) {
      const th = ((j + 0.5) / ANGULAR) * Math.PI * 2;
      sum += BxDipolePole(q, px, py, xt, rho * Math.cos(th), rho * Math.sin(th)) * dA;
    }
  }
  return sum;
}

const TURN_SAMPLES = 48;
export const MAGNET_AREA = (2 * MAGNET_HALF_W) ** 2; // m²，方形截面

/**
 * 单匝平均磁通 Φ（Wb）。
 * 磁荷模型给出的是 μ0·H 的通量；在磁铁内部 B = μ0(H + M)，且 M·A = q_m（方向由 S 指向 N），
 * 因此凡是穿过磁铁实体的匝，都要补上 μ0·M 在磁铁截面上的通量，B 的法向分量才连续。
 */
export function fluxPerTurn(state) {
  const a = areaById(state.area).radius;
  const ps = poles(state);
  const axial = state.mode !== 'generator';
  const half = MAGNET_LENGTH / 2;
  // 磁化方向（S → N）：由 S 极指向 N 极
  const mx = ps[0].x - ps[1].x; const my = ps[0].y - ps[1].y;
  const mLen = Math.hypot(mx, my) || 1;
  const magFlux = MU0 * POLE_STRENGTH * (mx / mLen); // μ0 M_x · A
  let total = 0;
  for (let k = 0; k < TURN_SAMPLES; k += 1) {
    const xt = -COIL_LENGTH / 2 + ((k + 0.5) / TURN_SAMPLES) * COIL_LENGTH;
    for (const p of ps) {
      total += axial ? poleFluxOnAxis(p.q, p.x, xt, a) : poleFluxNumeric(p.q, p.x, p.y, xt, a);
    }
    if (axial) {
      const cx = state.x;
      if (Math.abs(xt - cx) < half && a > MAGNET_HALF_W * Math.SQRT2) total += magFlux;
    }
  }
  return total / TURN_SAMPLES;
}

/** 磁通匝链数 NΦ（Wb）。 */
export function fluxLinkage(state) {
  return state.turns * fluxPerTurn(state);
}

export function coilArea(state) {
  const r = areaById(state.area).radius;
  return Math.PI * r * r;
}

// ---------------------------------------------------------------- 时间推进

function smoothPulse(p) {
  // p: 0 → 1
  const e = p * p * (3 - 2 * p);
  return e;
}

/**
 * 推进 dt 秒。返回新状态（不修改入参）。
 * 手动模式：位置由滑块/拖动决定，可叠加脉冲动画；静止时 ε = 0。
 */
export function step(state, dt) {
  if (!finite(dt) || dt < 0) return { ok: false, reason: 'dt', state };
  const next = { ...state };
  const prevLambda = state.fluxLinkage;
  const h = Math.min(dt, 0.05);
  if (!state.running || h === 0) {
    next.emf = 0;
    next.current = 0;
    next.dFluxDt = 0;
    return { ok: true, state: next, events: [] };
  }
  next.time = state.time + h;
  const events = [];
  if (next.mode === 'oscillate') {
    next.x = 0.15 * Math.sin(2 * Math.PI * next.freq * next.time);
  } else if (next.mode === 'generator') {
    next.x = GEN_X;
    next.angle = (2 * Math.PI * next.freq * next.time) % (2 * Math.PI);
  } else if (next.pulse) {
    const p = { ...next.pulse };
    p.t += h;
    const u = clamp(p.t / PULSE_DURATION, 0, 1);
    next.x = p.from + (p.to - p.from) * smoothPulse(u);
    if (u >= 1) {
      next.pulse = null;
      events.push({ type: 'pulse-end', kind: p.kind });
    } else {
      next.pulse = p;
    }
  }
  const lambda = fluxLinkage(next);
  next.fluxLinkage = lambda;
  next.dFluxDt = (lambda - prevLambda) / h / next.turns;
  next.emf = -(lambda - prevLambda) / h;
  next.current = next.emf / CIRCUIT_RESISTANCE;
  return { ok: true, state: next, events };
}

/** 手动改变位置（滑块或拖动）；用实际经过时间计算 dΦ/dt。 */
export function moveTo(state, x, dt) {
  if (!finite(x)) return { ok: false, reason: 'x', state };
  if (state.mode !== 'manual') return { ok: false, reason: 'mode', state };
  const next = { ...state, x: clamp(x, X_MIN, X_MAX), pulse: null };
  const lambda = fluxLinkage(next);
  next.fluxLinkage = lambda;
  if (finite(dt) && dt > 0) {
    const h = Math.max(dt, 1 / 240);
    next.emf = -(lambda - state.fluxLinkage) / h;
    next.dFluxDt = (lambda - state.fluxLinkage) / h / next.turns;
  } else {
    next.emf = 0;
    next.dFluxDt = 0;
  }
  next.current = next.emf / CIRCUIT_RESISTANCE;
  return { ok: true, state: next };
}

/** 快速插入 / 快速拔出。kind: 'insert' | 'extract'。磁铁从当前所在一侧运动。 */
export function startPulse(state, kind) {
  if (kind !== 'insert' && kind !== 'extract') return { ok: false, reason: 'kind', state };
  if (state.mode !== 'manual') return { ok: false, reason: 'mode', state };
  const side = state.x < 0 ? -1 : 1;
  const from = kind === 'insert' ? side * PULSE_OUT : side * PULSE_IN;
  const to = kind === 'insert' ? side * PULSE_IN : side * PULSE_OUT;
  const next = { ...state, x: from, pulse: { kind, from, to, t: 0, side } };
  next.fluxLinkage = fluxLinkage(next);
  next.emf = 0;
  next.current = 0;
  return { ok: true, state: next };
}

/** 位置静止后让读数归零（检流计回到零位）。 */
export function settle(state) {
  return { ...state, emf: 0, current: 0, dFluxDt: 0 };
}

// ---------------------------------------------------------------- 读数

export function meterDeflection(current) {
  return clamp(current / METER_FULL_SCALE, -1, 1);
}

export function bulbBrightness(emf) {
  const power = (emf * emf) / CIRCUIT_RESISTANCE;
  return clamp(power / BULB_REF_POWER, 0, 1);
}

/** 感应电流方向：+1 表示从右侧看为逆时针（线圈内部产生 +x 磁场），−1 相反，0 无电流。 */
export function currentDirection(current) {
  if (Math.abs(current) < 1e-7) return 0;
  return current > 0 ? 1 : -1;
}

/** 线圈朝向磁铁的一端因感应电流而呈现的磁极：用于「来拒去留」判断。返回 'N' | 'S' | null。 */
export function coilFacePole(state) {
  const dir = currentDirection(state.current);
  if (!dir) return null;
  const side = (state.mode === 'generator' ? GEN_X : state.x) < 0 ? -1 : 1;
  // 电流为正 → 内部磁场 +x → 右端是 N，左端是 S
  const rightPole = dir > 0 ? 'N' : 'S';
  return side > 0 ? rightPole : (rightPole === 'N' ? 'S' : 'N');
}

/** 磁铁朝向线圈一端的磁极。 */
export function magnetNearPole(state) {
  const side = (state.mode === 'generator' ? GEN_X : state.x) < 0 ? -1 : 1;
  // polarity=+1：左端 N、右端 S
  if (state.polarity === 1) return side > 0 ? 'N' : 'S';
  return side > 0 ? 'S' : 'N';
}
