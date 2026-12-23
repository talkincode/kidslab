/**
 * Plant Growth Lab — Pure ES Scientific Growth & Stress Model
 * Covers 3 crops (Pea, Sunflower, Tomato), 5 lifecycle stages,
 * environmental suitability, physiological stress, watering/fertilizing,
 * and daily height/health history for controlled experiments.
 */

export const CROPS = {
  pea: {
    id: 'pea',
    emoji: '🫛',
    name: { zh: '豌豆', en: 'Pea' },
    trait: { zh: '耐凉攀援 · 结翠绿豆荚', en: 'Cool-season climber · Crisp pods' },
    optTemp: 18,
    tempTolerance: 9,
    optLight: 66,
    optMoisture: 60,
    optNutrients: 58,
    maturityDays: 28,
    maxHeightCm: 48,
    seedHeightCm: 0.5,
  },
  sunflower: {
    id: 'sunflower',
    emoji: '🌻',
    name: { zh: '向日葵', en: 'Sunflower' },
    trait: { zh: '喜强光 · 粗茎金黄花盘', en: 'Sun-loving · Tall golden bloom' },
    optTemp: 24,
    tempTolerance: 10,
    optLight: 88,
    optMoisture: 62,
    optNutrients: 65,
    maturityDays: 36,
    maxHeightCm: 140,
    seedHeightCm: 0.8,
  },
  tomato: {
    id: 'tomato',
    emoji: '🍅',
    name: { zh: '番茄', en: 'Tomato' },
    trait: { zh: '喜温喜肥 · 果实由青转红', en: 'Warm & fertile · Ripening red fruit' },
    optTemp: 25,
    tempTolerance: 9,
    optLight: 78,
    optMoisture: 70,
    optNutrients: 78,
    maturityDays: 42,
    maxHeightCm: 96,
    seedHeightCm: 0.6,
  },
};

export const CROP_IDS = Object.keys(CROPS);

export const STAGES = [
  { id: 'seed', min: 0, max: 0.14, name: { zh: '种子萌发', en: 'Seed Germination' } },
  { id: 'sprout', min: 0.14, max: 0.34, name: { zh: '破土幼苗', en: 'Seedling Sprout' } },
  { id: 'vegetative', min: 0.34, max: 0.68, name: { zh: '抽茎展叶', en: 'Stem & Leaf' } },
  { id: 'flowering', min: 0.68, max: 0.88, name: { zh: '现蕾开花', en: 'Flowering' } },
  { id: 'fruiting', min: 0.88, max: 1.01, name: { zh: '结果结荚', en: 'Fruiting' } },
];

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function round1(value) {
  return Math.round(value * 10) / 10;
}

export function getCrop(cropId) {
  return CROPS[cropId] || CROPS.sunflower;
}

export function getStageForProgress(progress) {
  const p = clamp(Number(progress) || 0, 0, 1);
  for (let i = STAGES.length - 1; i >= 0; i -= 1) {
    if (p >= STAGES[i].min) return STAGES[i];
  }
  return STAGES[0];
}

export function createInitialState(cropId = 'sunflower') {
  const crop = getCrop(cropId);
  const state = {
    crop: crop.id,
    light: crop.optLight,
    moisture: crop.optMoisture,
    temperature: crop.optTemp,
    nutrients: crop.optNutrients,
    day: 0,
    progress: 0,
    heightCm: 0,
    health: 100,
    etiolation: 0,
    waterCount: 0,
    fertilizeCount: 0,
    history: [{ day: 0, heightCm: 0, health: 100, stageId: 'seed' }],
  };
  return state;
}

function gaussianScore(value, opt, spread) {
  const d = (value - opt) / spread;
  return Math.exp(-0.5 * d * d);
}

/**
 * Evaluate current environmental suitability, physiological stress,
 * daily growth rate, turgor (leaf perkiness), and chlorophyll (leaf greenness).
 */
export function evaluateEnvironment(state) {
  const crop = getCrop(state.crop);
  const light = clamp(Number(state.light), 0, 100);
  const moisture = clamp(Number(state.moisture), 0, 100);
  const temperature = clamp(Number(state.temperature), 0, 42);
  const nutrients = clamp(Number(state.nutrients), 0, 100);
  const progress = clamp(Number(state.progress), 0, 1);

  // Seeds rely less on light before sprouting, more on moisture & warmth
  const inSeedStage = progress < 0.14;

  const lightScore = inSeedStage
    ? 0.72 + 0.28 * clamp(light / 60, 0, 1)
    : gaussianScore(light, crop.optLight, 34) * (light < 10 ? light / 10 : 1);

  let moistureScore = gaussianScore(moisture, crop.optMoisture, 28);
  if (moisture < 15) moistureScore *= moisture / 15;
  if (moisture > 92) moistureScore *= clamp((105 - moisture) / 13, 0.25, 1);

  let tempScore = gaussianScore(temperature, crop.optTemp, crop.tempTolerance);
  if (temperature <= 4) tempScore *= 0.08;
  if (temperature >= 38) tempScore *= 0.1;

  let nutrientScore = gaussianScore(nutrients, crop.optNutrients, 36);
  if (nutrients < 15) nutrientScore *= 0.35 + (nutrients / 15) * 0.65;

  // Weighted geometric-ish suitability so any critical deficiency bottlenecks growth
  const minFactor = Math.min(lightScore, moistureScore, tempScore, nutrientScore);
  const avgFactor = (lightScore * 0.3 + moistureScore * 0.28 + tempScore * 0.24 + nutrientScore * 0.18);
  const suitability = clamp(minFactor * 0.55 + avgFactor * 0.45, 0, 1);

  // Stress priority detection
  let stressCode = 'optimal';
  if (temperature <= 5) {
    stressCode = 'freeze';
  } else if (temperature >= 36) {
    stressCode = 'heat';
  } else if (moisture <= 18) {
    stressCode = 'drought';
  } else if (moisture >= 95) {
    stressCode = 'overwater';
  } else if (!inSeedStage && light <= 22) {
    stressCode = 'etiolated';
  } else if (nutrients <= 20) {
    stressCode = 'nutrientLow';
  } else if (suitability < 0.68) {
    stressCode = 'suboptimal';
  }

  // Daily lifecycle progress increment
  const baseDailyProgress = 1 / crop.maturityDays;
  const speedMultiplier = 0.08 + suitability * 1.18;
  const blocked = (temperature <= 3 || temperature >= 40 || moisture <= 6);
  const dailyProgressDelta = blocked ? 0 : baseDailyProgress * speedMultiplier;

  // Daily health change
  let healthDelta = 0;
  if (stressCode === 'freeze' || stressCode === 'heat') {
    healthDelta = -9.5;
  } else if (stressCode === 'drought') {
    healthDelta = -7.5;
  } else if (stressCode === 'overwater') {
    healthDelta = -4.5;
  } else if (stressCode === 'etiolated') {
    healthDelta = -4.0;
  } else if (stressCode === 'nutrientLow') {
    healthDelta = -3.2;
  } else if (suitability >= 0.72) {
    healthDelta = 3.8;
  } else {
    healthDelta = (suitability - 0.55) * 4;
  }

  // Visual physiological indicators for 3D scene
  const droughtWilt = moisture < 30 ? clamp((30 - moisture) / 28, 0, 1) : 0;
  const heatWilt = temperature > 33 ? clamp((temperature - 33) / 8, 0, 1) : 0;
  const freezeWilt = temperature < 7 ? clamp((7 - temperature) / 7, 0, 1) : 0;
  const turgor = clamp(1 - Math.max(droughtWilt * 0.85, heatWilt * 0.65, freezeWilt * 0.5), 0.15, 1);

  const nutrientYellow = nutrients < 35 ? clamp((35 - nutrients) / 35, 0, 1) : 0;
  const etiolationVal = clamp(Number(state.etiolation) || 0, 0, 1);
  const chlorophyll = clamp(1 - nutrientYellow * 0.48 - etiolationVal * 0.34 - freezeWilt * 0.2, 0.28, 1);

  return {
    crop,
    stage: getStageForProgress(progress),
    lightScore: round1(lightScore * 100),
    moistureScore: round1(moistureScore * 100),
    tempScore: round1(tempScore * 100),
    nutrientScore: round1(nutrientScore * 100),
    suitability: round1(suitability * 100),
    stressCode,
    dailyProgressDelta,
    healthDelta,
    turgor,
    chlorophyll,
  };
}

/**
 * Compute height (cm) from crop, progress, and etiolation.
 * Sigmoid S-curve mimics real plant growth: slow in germination, rapid in vegetative, plateaus in fruiting.
 */
export function computeHeightCm(cropId, progress, etiolation = 0) {
  const crop = getCrop(cropId);
  const p = clamp(progress, 0, 1);
  if (p < 0.08) return 0; // still underground
  const normalized = clamp((p - 0.08) / 0.82, 0, 1);
  // Smooth S-curve
  const sCurve = normalized * normalized * (3 - 2 * normalized);
  // Etiolated plants stretch 15-22% taller while thinner
  const stretch = 1 + clamp(etiolation, 0, 1) * 0.22;
  return round1(crop.seedHeightCm + sCurve * (crop.maxHeightCm - crop.seedHeightCm) * stretch);
}

/**
 * Advance simulation by deltaDays (can be fractional like 0.25 or integer like 1, 5).
 * Returns a new state object without mutating the input.
 */
export function advanceDays(state, deltaDays = 1) {
  const steps = Math.max(1, Math.ceil(deltaDays));
  const stepSize = deltaDays / steps;
  let next = {
    ...state,
    history: Array.isArray(state.history) ? [...state.history] : [],
  };

  for (let i = 0; i < steps; i += 1) {
    const evalRes = evaluateEnvironment(next);
    const prevDayFloor = Math.floor(next.day);
    next.day = round1(next.day + stepSize);

    // Grow progress if plant is alive
    const aliveFactor = next.health > 10 ? 1 : 0.15;
    next.progress = clamp(next.progress + evalRes.dailyProgressDelta * stepSize * aliveFactor, 0, 1);

    // Etiolation accumulates when growing in darkness after germination
    if (next.progress > 0.12 && next.light <= 24) {
      next.etiolation = clamp(next.etiolation + 0.085 * stepSize, 0, 1);
    } else if (next.light >= 55) {
      next.etiolation = clamp(next.etiolation - 0.03 * stepSize, 0, 1);
    }

    // Update health
    next.health = clamp(round1(next.health + evalRes.healthDelta * stepSize), 0, 100);

    // Natural daily evaporation & nutrient uptake
    const evapRate = 1.4 + (next.temperature / 42) * 2.2 + (next.light / 100) * 1.1;
    const uptakeRate = 0.7 + (next.progress > 0.2 ? 0.9 : 0.2);
    next.moisture = clamp(round1(next.moisture - evapRate * stepSize), 0, 100);
    next.nutrients = clamp(round1(next.nutrients - uptakeRate * stepSize), 0, 100);

    next.heightCm = computeHeightCm(next.crop, next.progress, next.etiolation);

    const nextDayFloor = Math.floor(next.day);
    if (nextDayFloor > prevDayFloor) {
      const stage = getStageForProgress(next.progress);
      next.history.push({
        day: nextDayFloor,
        heightCm: next.heightCm,
        health: Math.round(next.health),
        stageId: stage.id,
      });
      if (next.history.length > 90) {
        next.history = next.history.slice(-90);
      }
    }
  }

  return next;
}

export function waterPlant(state) {
  const nextMoisture = clamp(round1(state.moisture + 28), 0, 92);
  const healthBoost = state.moisture < 35 ? 6 : 2;
  return {
    ...state,
    moisture: nextMoisture,
    health: clamp(round1(state.health + healthBoost), 0, 100),
    waterCount: (state.waterCount || 0) + 1,
  };
}

export function fertilizePlant(state) {
  const nextNutrients = clamp(round1(state.nutrients + 30), 0, 98);
  const healthBoost = state.nutrients < 35 ? 6 : 2;
  return {
    ...state,
    nutrients: nextNutrients,
    health: clamp(round1(state.health + healthBoost), 0, 100),
    fertilizeCount: (state.fertilizeCount || 0) + 1,
  };
}

export function createExperimentSnapshot(state) {
  const evalRes = evaluateEnvironment(state);
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    crop: state.crop,
    day: round1(state.day),
    stageId: evalRes.stage.id,
    heightCm: round1(state.heightCm),
    health: Math.round(state.health),
    light: Math.round(state.light),
    moisture: Math.round(state.moisture),
    temperature: Math.round(state.temperature),
    nutrients: Math.round(state.nutrients),
    stressCode: evalRes.stressCode,
  };
}
