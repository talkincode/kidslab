/* ============================================================
   eco-island · KidsLab 3D 生态小岛动力学模型
   纯函数/确定性离散时间步仿真（无 DOM 依赖，便于单测与回放）
   包含：生产者(牧草) → 初级消费者(兔) → 次级消费者(狐) + 分解者(蘑菇/蚯蚓)
   支持环境承载力(阳光/降水)、捕食者-猎物周期震荡、干旱冲击与生态崩溃/恢复。
   ============================================================ */

export const MAX_HISTORY = 100;

export const LIMITS = {
  grass: [0, 300],
  rabbit: [0, 120],
  fox: [0, 18],
  decomposer: [0, 24],
  carcasses: [0, 120],
  nutrients: [10, 140],
  sunlight: [0.4, 1.5],
  rainfall: [0.2, 1.5],
};

export const PRESETS = {
  balanced: {
    id: 'balanced',
    grass: 185,
    rabbit: 30,
    fox: 5,
    decomposer: 12,
    carcasses: 6,
    nutrients: 92,
    sunlight: 1.0,
    rainfall: 1.0,
  },
  noFox: {
    id: 'noFox',
    grass: 190,
    rabbit: 28,
    fox: 0,
    decomposer: 10,
    carcasses: 8,
    nutrients: 88,
    sunlight: 1.0,
    rainfall: 1.0,
  },
  drought: {
    id: 'drought',
    grass: 170,
    rabbit: 30,
    fox: 5,
    decomposer: 10,
    carcasses: 10,
    nutrients: 78,
    sunlight: 1.35,
    rainfall: 0.25,
  },
  noDecomposer: {
    id: 'noDecomposer',
    grass: 145,
    rabbit: 24,
    fox: 4,
    decomposer: 0,
    carcasses: 58,
    nutrients: 42,
    sunlight: 1.0,
    rainfall: 0.95,
  },
  rewild: {
    id: 'rewild',
    grass: 55,
    rabbit: 6,
    fox: 0,
    decomposer: 3,
    carcasses: 24,
    nutrients: 52,
    sunlight: 1.05,
    rainfall: 1.05,
  },
};

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function roundMetric(val) {
  return Math.max(0, Math.round(val));
}

function makeHistoryPoint(s) {
  return {
    tick: s.tick,
    grass: Math.round(s.grass),
    rabbit: Math.round(s.rabbit),
    fox: Math.round(s.fox),
    decomposer: Math.round(s.decomposer),
    nutrients: Math.round(s.nutrients),
  };
}

export function createPresetState(presetId = 'balanced') {
  const base = PRESETS[presetId] || PRESETS.balanced;
  const state = {
    presetId: base.id,
    grass: base.grass,
    rabbit: base.rabbit,
    fox: base.fox,
    decomposer: base.decomposer,
    carcasses: base.carcasses,
    nutrients: base.nutrients,
    sunlight: base.sunlight,
    rainfall: base.rainfall,
    tick: 0,
    history: [],
  };
  state.history.push(makeHistoryPoint(state));
  return state;
}

export function cloneState(state) {
  return {
    presetId: state.presetId,
    grass: state.grass,
    rabbit: state.rabbit,
    fox: state.fox,
    decomposer: state.decomposer,
    carcasses: state.carcasses,
    nutrients: state.nutrients,
    sunlight: state.sunlight,
    rainfall: state.rainfall,
    tick: state.tick,
    history: state.history.map((pt) => ({ ...pt })),
  };
}

/**
 * 计算当前环境下的草地承载力（受降水、阳光、土壤养分共同制约）。
 */
export function computeCarryingCapacity(state) {
  const rainFactor = clamp(0.18 + state.rainfall * 0.85, 0.2, 1.38);
  const sunFactor = clamp(0.55 + state.sunlight * 0.45, 0.65, 1.25);
  const nutrientFactor = clamp(0.32 + (state.nutrients / 100) * 0.72, 0.35, 1.25);
  return clamp(240 * rainFactor * sunFactor * nutrientFactor, 28, LIMITS.grass[1]);
}

/**
 * 单步离散生态动力学推进（返回新 state，不修改入参）。
 * 采用带承载力的改良 Lotka-Volterra + 分解者养分循环模型，
 * 既能展现经典捕食者-猎物周期震荡，也能清晰体现去捕食者爆发、干旱与缺分解者连锁反应。
 */
export function stepEco(prev, steps = 1) {
  const s = cloneState(prev);
  const count = Math.max(1, Math.floor(steps));

  for (let i = 0; i < count; i += 1) {
    const cap = computeCarryingCapacity(s);
    const hasGrass = s.grass > 0.2;
    const hasRabbit = s.rabbit > 0.2;
    const hasFox = s.fox > 0.15;
    const hasDecomposer = s.decomposer >= 0.5;

    // 1. 生产者（牧草）：逻辑斯谛再生 - 兔子啃食
    const growthRate = 0.42 * clamp(s.sunlight, 0.4, 1.5) * clamp(0.32 + s.rainfall * 0.68, 0.28, 1.42);
    const grassRegrow = hasGrass
      ? growthRate * s.grass * (1 - s.grass / cap)
      : 0;
    // 干旱过热且降水极低时牧草会额外枯萎
    const droughtStress = s.rainfall < 0.45 ? (0.45 - s.rainfall) * 0.26 * s.grass : 0;
    const perRabbitNeed = 0.62;
    const grassEaten = hasRabbit && hasGrass
      ? Math.min(s.grass * 0.78, s.rabbit * perRabbitNeed * (s.grass / (s.grass + 24)))
      : 0;

    let nextGrass = s.grass + grassRegrow - droughtStress - grassEaten;
    if (hasGrass && nextGrass < 2.0 && s.rainfall >= 0.4) {
      nextGrass = 2.0;
    }
    nextGrass = clamp(nextGrass, LIMITS.grass[0], LIMITS.grass[1]);

    // 2. 初级消费者（兔）：吃草繁殖 - 自然死亡 - 狐狸捕食
    const foodRatio = hasGrass ? clamp(s.grass / 115, 0, 1.45) : 0;
    const rabbitBirth = hasRabbit ? s.rabbit * 0.165 * foodRatio * (1 - s.rabbit / 116) : 0;
    const rabbitStarve = hasRabbit && s.grass < 42
      ? s.rabbit * (0.11 + (42 - s.grass) * 0.005)
      : (hasRabbit ? s.rabbit * 0.042 : 0);
    // 狐狸捕食（Holling II 型功能反应，形成自然震荡）
    const foxHunt = hasFox && hasRabbit
      ? Math.min(s.rabbit * 0.42, s.fox * 1.12 * (s.rabbit / (s.rabbit + 18)))
      : 0;

    let nextRabbit = s.rabbit + rabbitBirth - rabbitStarve - foxHunt;
    if (nextRabbit < 0.35) nextRabbit = 0;
    nextRabbit = clamp(nextRabbit, LIMITS.rabbit[0], LIMITS.rabbit[1]);

    // 3. 次级消费者（狐）：捕食转化繁殖 - 自然衰减
    const foxBirth = hasFox && hasRabbit
      ? foxHunt * 0.185 * (1 - s.fox / LIMITS.fox[1])
      : 0;
    const foxDecay = hasFox
      ? s.fox * (s.rabbit < 10 ? 0.145 : 0.095)
      : 0;

    let nextFox = s.fox + foxBirth - foxDecay;
    if (nextFox < 0.25) nextFox = 0;
    nextFox = clamp(nextFox, LIMITS.fox[0], LIMITS.fox[1]);

    // 4. 分解者与遗体/养分循环
    const newCarcasses = (rabbitStarve * 0.55) + (foxHunt * 0.18) + (foxDecay * 0.8);
    const decomposeFrac = hasDecomposer
      ? clamp(0.08 + s.decomposer * 0.015, 0.08, 0.32)
      : 0.012;
    const decayed = s.carcasses * decomposeFrac;
    const nextCarcasses = clamp(s.carcasses - decayed + newCarcasses, LIMITS.carcasses[0], LIMITS.carcasses[1]);

    // 养分：分解者回哺 + 土壤微弱自恢复 - 牧草生长吸收
    const nutrientReturn = decayed * (hasDecomposer ? 1.35 : 0.35);
    const nutrientTarget = hasDecomposer ? 96 : 36;
    const nutrientDrift = (nutrientTarget - s.nutrients) * 0.045;
    const nutrientUse = Math.max(0, grassRegrow) * 0.08;
    const nextNutrients = clamp(
      s.nutrients + nutrientReturn + nutrientDrift - nutrientUse,
      LIMITS.nutrients[0],
      LIMITS.nutrients[1],
    );

    // 分解者数量随遗体和湿度缓慢自适应
    let nextDecomposer = s.decomposer;
    if (hasDecomposer) {
      const decTarget = clamp(4 + s.carcasses * 0.22 + s.rainfall * 5, 3, LIMITS.decomposer[1]);
      nextDecomposer = clamp(s.decomposer + (decTarget - s.decomposer) * 0.05, 1, LIMITS.decomposer[1]);
    }

    s.grass = nextGrass;
    s.rabbit = nextRabbit;
    s.fox = nextFox;
    s.decomposer = nextDecomposer;
    s.carcasses = nextCarcasses;
    s.nutrients = nextNutrients;
    s.tick += 1;

    s.history.push(makeHistoryPoint(s));
    if (s.history.length > MAX_HISTORY) {
      s.history.shift();
    }
  }

  return s;
}

/**
 * 用户直接干预：增减物种数量或调节气候参数。
 */
export function applyIntervention(prev, action) {
  const s = cloneState(prev);
  switch (action.type) {
    case 'deltaSpecies': {
      const { species, delta } = action;
      if (!LIMITS[species]) return s;
      const [min, max] = LIMITS[species];
      s[species] = clamp(s[species] + delta, min, max);
      if (s.history.length > 0) {
        s.history[s.history.length - 1] = makeHistoryPoint(s);
      }
      return s;
    }
    case 'setClimate': {
      if (typeof action.sunlight === 'number') {
        s.sunlight = clamp(action.sunlight, LIMITS.sunlight[0], LIMITS.sunlight[1]);
      }
      if (typeof action.rainfall === 'number') {
        s.rainfall = clamp(action.rainfall, LIMITS.rainfall[0], LIMITS.rainfall[1]);
      }
      return s;
    }
    default:
      return s;
  }
}

/**
 * 评估当前小岛生态健康状态，供 HUD、3D 光影与教学提示使用。
 */
export function classifyEcosystem(state) {
  const g = state.grass;
  const r = state.rabbit;
  const f = state.fox;
  const d = state.decomposer;
  const c = state.carcasses;

  if (g < 8 && r < 2 && f < 1) {
    return { id: 'collapsed', score: 12 };
  }
  if (state.rainfall < 0.45 && g < 120) {
    return { id: 'drought', score: Math.round(clamp(20 + (g / 120) * 35, 18, 55)) };
  }
  if (f < 0.5 && r > 44) {
    return { id: 'overgrazed', score: Math.round(clamp(30 + (g / 180) * 30, 22, 62)) };
  }
  if (d < 0.5 && c > 35) {
    return { id: 'locked', score: Math.round(clamp(35 + (state.nutrients / 100) * 30, 28, 65)) };
  }
  if (g < 35 && r > 6) {
    return { id: 'starving', score: 34 };
  }
  if (g >= 95 && r >= 10 && r <= 55 && f >= 2 && d >= 2 && c < 35) {
    const balanceScore = Math.round(clamp(76 + Math.min(22, (state.nutrients / 100) * 16 + (g / 220) * 8), 75, 98));
    return { id: 'thriving', score: balanceScore };
  }
  return { id: 'oscillating', score: 66 };
}

export function formatSnapshotSummary(state, lang = 'zh') {
  const status = classifyEcosystem(state);
  const g = roundMetric(state.grass);
  const r = roundMetric(state.rabbit);
  const f = roundMetric(state.fox);
  const d = roundMetric(state.decomposer);
  const sunPct = Math.round(state.sunlight * 100);
  const rainPct = Math.round(state.rainfall * 100);
  if (lang === 'en') {
    return `M${state.tick} · Grass ${g} / Rabbit ${r} / Fox ${f} / Fungi ${d} · Sun ${sunPct}% Rain ${rainPct}% · Score ${status.score}`;
  }
  return `第${state.tick}月 · 草${g} / 兔${r} / 狐${f} / 菌${d} · 日照${sunPct}% 降水${rainPct}% · 健康${status.score}`;
}
