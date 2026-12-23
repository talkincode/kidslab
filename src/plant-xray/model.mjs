// plant-xray — 3D 植物解剖与微循环生理模型（纯 JS，可独立单测）

export const ORGANS = Object.freeze(['overview', 'root', 'stem', 'leaf', 'flower']);
export const MAX_OBSERVATIONS = 24;
export const WILT_WATER_THRESHOLD = 18;
export const DARK_SUNLIGHT_THRESHOLD = 5;
export const LOW_CO2_THRESHOLD = 10;

export const DEFAULT_STATE = Object.freeze({
  sunlight: 75,
  water: 70,
  co2: 65,
  xray: false,
  focus: 'overview',
  observations: [],
});

export const ORGAN_INFO = Object.freeze({
  overview: {
    id: 'overview',
    title: { zh: '整株全景', en: 'Whole Plant' },
    role: {
      zh: '根、茎、叶、花协同运作：地下吸水、茎干双通道运输、叶片光合释氧、花朵传粉生殖。',
      en: 'Roots, stem, leaves, and flower work together: water uptake, dual vascular transport, photosynthesis, and pollination.',
    },
  },
  root: {
    id: 'root',
    title: { zh: '根系与根毛', en: 'Roots & Root Hairs' },
    role: {
      zh: '主根固着土壤，密布的须根与根毛大幅增加表面积，吸收土壤中的水分与无机盐送入木质部。',
      en: 'The taproot anchors the plant while fine lateral roots and root hairs absorb soil water and minerals into the xylem.',
    },
  },
  stem: {
    id: 'stem',
    title: { zh: '茎与维管束', en: 'Stem & Vascular Bundles' },
    role: {
      zh: '茎干内部并行两条高速管道：蓝色木质部导管向上输水，金色韧皮部筛管向下输送光合养分。',
      en: 'Two parallel highways run inside the stem: blue xylem vessels lift water upward, while golden phloem tubes carry sugars downward.',
    },
  },
  leaf: {
    id: 'leaf',
    title: { zh: '叶片与叶绿体', en: 'Leaves & Chloroplasts' },
    role: {
      zh: '叶绿体利用光能把 CO₂ 和 H₂O 合成葡萄糖并释放 O₂，同时通过气孔蒸腾产生向上输水的拉力。',
      en: 'Chloroplasts use light to turn CO₂ and H₂O into glucose and O₂, while stomatal transpiration pulls water upward.',
    },
  },
  flower: {
    id: 'flower',
    title: { zh: '花朵生殖结构', en: 'Flower & Pollination' },
    role: {
      zh: '花瓣吸引传粉者，雄蕊产生花粉，雌蕊承接花粉并在子房内孕育未来的果实与种子。',
      en: 'Petals attract pollinators, stamens produce pollen, and the pistil receives pollen to form future fruit and seeds.',
    },
  },
});

export function clampPercent(value, fallback = 50) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function normalizeFocus(focus) {
  return ORGANS.includes(focus) ? focus : 'overview';
}

function round1(n) {
  return Math.round(n * 10) / 10;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function clamp01(n) {
  return Math.max(0, Math.min(1, n));
}

export function createPlantState(initial = {}) {
  const src = initial && typeof initial === 'object' ? initial : {};
  const rawObs = Array.isArray(src.observations) ? src.observations : [];
  const observations = rawObs
    .filter((item) => item && typeof item === 'object' && Number.isFinite(Number(item.sunlight)))
    .slice(0, MAX_OBSERVATIONS)
    .map((item, idx) => ({
      id: Number.isFinite(Number(item.id)) ? Number(item.id) : idx + 1,
      sunlight: clampPercent(item.sunlight, 75),
      water: clampPercent(item.water, 70),
      co2: clampPercent(item.co2, 65),
      xray: Boolean(item.xray),
      focus: normalizeFocus(item.focus),
      waterUptakePct: Number.isFinite(Number(item.waterUptakePct)) ? round1(Number(item.waterUptakePct)) : 0,
      transpirationPct: Number.isFinite(Number(item.transpirationPct)) ? round1(Number(item.transpirationPct)) : 0,
      photosynthesisPct: Number.isFinite(Number(item.photosynthesisPct)) ? round1(Number(item.photosynthesisPct)) : 0,
      oxygenPct: Number.isFinite(Number(item.oxygenPct)) ? round1(Number(item.oxygenPct)) : 0,
      phloemPct: Number.isFinite(Number(item.phloemPct)) ? round1(Number(item.phloemPct)) : 0,
      statusCode: typeof item.statusCode === 'string' ? item.statusCode : 'moderate',
    }));

  return {
    sunlight: clampPercent(src.sunlight, DEFAULT_STATE.sunlight),
    water: clampPercent(src.water, DEFAULT_STATE.water),
    co2: clampPercent(src.co2, DEFAULT_STATE.co2),
    xray: Boolean(src.xray),
    focus: normalizeFocus(src.focus),
    observations,
  };
}

export function updateEnvironment(state, patch = {}) {
  const base = createPlantState(state);
  return {
    ...base,
    sunlight: patch.sunlight !== undefined ? clampPercent(patch.sunlight, base.sunlight) : base.sunlight,
    water: patch.water !== undefined ? clampPercent(patch.water, base.water) : base.water,
    co2: patch.co2 !== undefined ? clampPercent(patch.co2, base.co2) : base.co2,
  };
}

export function toggleXray(state, value) {
  const base = createPlantState(state);
  return {
    ...base,
    xray: typeof value === 'boolean' ? value : !base.xray,
  };
}

export function setFocus(state, focus) {
  const base = createPlantState(state);
  return {
    ...base,
    focus: normalizeFocus(focus),
  };
}

export function computePhysiology(state) {
  const s = createPlantState(state);
  const { sunlight, water, co2 } = s;

  const waterAvail = water / 100;
  const wiltRisk = water < WILT_WATER_THRESHOLD;
  const darkness = sunlight <= DARK_SUNLIGHT_THRESHOLD;
  const lowCo2 = co2 <= LOW_CO2_THRESHOLD;

  const droughtFactor = wiltRisk ? clamp01(water / WILT_WATER_THRESHOLD) : 1;
  const stomataOpen = clamp01((0.12 + 0.88 * (sunlight / 100)) * (0.14 + 0.86 * droughtFactor));

  // Transpiration pull driven by sunlight warmth, open stomata, and available soil moisture
  const transpirationNorm = water <= 0
    ? 0
    : clamp01((0.18 + 0.82 * (sunlight / 100)) * stomataOpen * Math.pow(waterAvail, 0.72));

  // Root water uptake & xylem upward velocity
  const uptakeNorm = water <= 0
    ? 0
    : clamp01(0.24 * waterAvail + 0.76 * transpirationNorm);

  // Photosynthesis: 6CO2 + 6H2O --light--> C6H12O6 + 6O2 (stops in darkness)
  const lightFactor = darkness ? 0 : Math.pow((sunlight - DARK_SUNLIGHT_THRESHOLD) / (100 - DARK_SUNLIGHT_THRESHOLD), 0.85);
  const co2Factor = co2 <= 0 ? 0 : clamp01((co2 / (co2 + 22)) * 1.22);
  const waterPhotoFactor = clamp01(waterAvail / 0.35) * (0.2 + 0.8 * stomataOpen);
  const photoNorm = darkness ? 0 : clamp01(lightFactor * co2Factor * waterPhotoFactor);

  // Phloem downward sugar transport depends on produced glucose and water turgor pressure
  const phloemNorm = photoNorm <= 0
    ? 0
    : clamp01(photoNorm * (0.25 + 0.75 * waterAvail));

  // Visual turgor for 3D leaf droop / perkiness (0.22..1.0)
  const turgor = clamp01(0.22 + 0.78 * Math.min(1, water / 42));

  const waterUptakePct = round1(uptakeNorm * 100);
  const transpirationPct = round1(transpirationNorm * 100);
  const photosynthesisPct = round1(photoNorm * 100);
  const oxygenPct = photosynthesisPct;
  const phloemPct = round1(phloemNorm * 100);

  const xylemFlowSpeed = round2(uptakeNorm * 8.0);     // mm/s
  const transpirationMlH = round2(transpirationNorm * 12.0); // mL/h
  const glucoseMgH = round2(photoNorm * 18.0);         // mg/h
  const oxygenMlH = round2(photoNorm * 14.4);          // mL/h
  const phloemFlowSpeed = round2(phloemNorm * 5.0);    // mm/s

  let statusCode = 'moderate';
  let statusLabel = { zh: '平稳运行', en: 'Steady' };
  let diagnosis = {
    zh: '水循环与光合作用正在温和运行，试着调高光照或土壤水分观察速率变化。',
    en: 'Water flow and photosynthesis are running gently. Raise sunlight or soil water to boost the cycle.',
  };

  if (wiltRisk) {
    statusCode = 'drought';
    statusLabel = { zh: '缺水萎蔫预警', en: 'Wilting Alert' };
    diagnosis = {
      zh: '土壤水分不足！根毛吸水骤降，叶片气孔关闭以保水，木质部输水与光合产糖大幅受阻，植株开始萎蔫。',
      en: 'Soil is too dry! Root uptake drops sharply, stomata close to conserve water, and the plant begins to wilt.',
    };
  } else if (darkness) {
    statusCode = 'dark';
    statusLabel = { zh: '无光 · 仅剩呼吸', en: 'Dark · Respiration Only' };
    diagnosis = {
      zh: '缺少光能！叶绿体停止光合作用（产糖与释氧归零），韧皮部养分下运暂停，植株此时仅进行呼吸作用。',
      en: 'No light energy! Chloroplasts halt photosynthesis (zero sugar and O₂ output); only cellular respiration continues.',
    };
  } else if (lowCo2) {
    statusCode = 'low-co2';
    statusLabel = { zh: 'CO₂ 原料不足', en: 'Low CO₂' };
    diagnosis = {
      zh: '空气中二氧化碳浓度过低，叶绿体缺少碳原料，光合产糖与氧气释放速率明显受限。',
      en: 'Ambient CO₂ is too low. Chloroplasts lack carbon feedstock, limiting glucose and oxygen production.',
    };
  } else if (photosynthesisPct >= 55 && waterUptakePct >= 45) {
    statusCode = 'thriving';
    statusLabel = { zh: '微循环旺盛', en: 'Thriving' };
    diagnosis = {
      zh: '光水气充足！木质部正高速向上输水，叶绿体旺盛合成葡萄糖并释放氧气，金色养分正沿韧皮部流向根部。',
      en: 'Optimal conditions! Xylem streams water upward, chloroplasts generate glucose and O₂, and golden sugars flow down the phloem.',
    };
  }

  return {
    sunlight,
    water,
    co2,
    wiltRisk,
    darkness,
    lowCo2,
    stomataOpenPct: round1(stomataOpen * 100),
    waterUptakePct,
    transpirationPct,
    photosynthesisPct,
    oxygenPct,
    phloemPct,
    xylemFlowSpeed,
    transpirationMlH,
    glucoseMgH,
    oxygenMlH,
    phloemFlowSpeed,
    turgor,
    statusCode,
    statusLabel,
    diagnosis,
    equation: '6CO₂ + 6H₂O --光能--> C₆H₁₂O₆ + 6O₂',
  };
}

export function recordObservation(state) {
  const base = createPlantState(state);
  const phys = computePhysiology(base);
  const nextId = base.observations.reduce((max, item) => Math.max(max, item.id || 0), 0) + 1;
  const observation = {
    id: nextId,
    sunlight: base.sunlight,
    water: base.water,
    co2: base.co2,
    xray: base.xray,
    focus: base.focus,
    waterUptakePct: phys.waterUptakePct,
    transpirationPct: phys.transpirationPct,
    photosynthesisPct: phys.photosynthesisPct,
    oxygenPct: phys.oxygenPct,
    phloemPct: phys.phloemPct,
    statusCode: phys.statusCode,
  };
  const observations = [observation, ...base.observations].slice(0, MAX_OBSERVATIONS);
  return {
    state: { ...base, observations },
    observation,
  };
}

export function clearObservations(state) {
  const base = createPlantState(state);
  return { ...base, observations: [] };
}

export function serializeState(state) {
  return JSON.stringify(createPlantState(state));
}

export function deserializeState(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return createPlantState();
  try {
    const parsed = JSON.parse(raw);
    return createPlantState(parsed);
  } catch {
    return createPlantState();
  }
}

export function getOrganInfo(focus) {
  return ORGAN_INFO[normalizeFocus(focus)];
}
