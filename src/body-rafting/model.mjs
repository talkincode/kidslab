// Pure physiological digestion & nutrient absorption model (no DOM dependencies)

export const NUTRIENT_KEYS = Object.freeze(['starch', 'protein', 'fat', 'water', 'fiber']);

export const STATIONS = Object.freeze([
  {
    id: 'mouth',
    index: 0,
    start: 0.0,
    end: 0.1,
    center: 0.04,
    lengthCm: 10,
    durationHours: 0.02,
    ph: 7.0,
    color: '#f98f7b',
    name: { zh: '口腔', en: 'Mouth' },
    shortName: { zh: '① 口腔', en: '1. Mouth' },
    enzymes: { zh: '唾液淀粉酶', en: 'Salivary Amylase' },
    action: {
      zh: '牙齿咀嚼磨碎 + 唾液初步分解淀粉',
      en: 'Teeth chew food + salivary amylase starts breaking down starch',
    },
    why: {
      zh: '牙齿把食物嚼碎成小块，大大增加接触面积；米饭越嚼越甜，就是唾液淀粉酶正在把淀粉变成麦芽糖！',
      en: 'Chewing breaks food into tiny pieces so enzymes can work faster. Rice tastes sweeter as you chew because salivary amylase turns starch into maltose!',
    },
  },
  {
    id: 'esophagus',
    index: 1,
    start: 0.1,
    end: 0.22,
    center: 0.16,
    lengthCm: 25,
    durationHours: 0.05,
    ph: 6.8,
    color: '#f29a85',
    name: { zh: '食道', en: 'Esophagus' },
    shortName: { zh: '② 食道', en: '2. Esophagus' },
    enzymes: { zh: '肌肉波浪蠕动（无消化酶）', en: 'Peristalsis (No enzymes)' },
    action: {
      zh: '约 25 cm 肌肉管波浪式蠕动推进食团',
      en: '~25 cm muscular tube squeezes bolus down via peristalsis',
    },
    why: {
      zh: '食道靠环状肌肉像波浪一样接力收缩（蠕动）把食物推向胃——并不依赖重力，所以宇航员在太空甚至人倒立也能把食物吞进胃里！',
      en: 'Ring-like muscles squeeze food forward in waves (peristalsis) without needing gravity—so even astronauts in zero-G or someone upside down can swallow!',
    },
  },
  {
    id: 'stomach',
    index: 2,
    start: 0.22,
    end: 0.42,
    center: 0.32,
    lengthCm: 25,
    durationHours: 3.5,
    ph: 1.8,
    color: '#ee8363',
    name: { zh: '胃', en: 'Stomach' },
    shortName: { zh: '③ 胃', en: '3. Stomach' },
    enzymes: { zh: '强酸胃液 + 胃蛋白酶', en: 'Gastric Acid + Pepsin' },
    action: {
      zh: 'J 形肌肉袋搅拌 + pH≈1.8 强酸杀菌与分解蛋白质',
      en: 'J-shaped muscular sac churns food; pH ~1.8 acid kills germs & digests protein',
    },
    why: {
      zh: '胃像一台强酸搅拌机（pH 约 1.5–2.0），停留 2–4 小时：胃酸能消灭食物中的病菌并激活胃蛋白酶拆解蛋白质，黏液屏障则保护胃壁不受伤害。',
      en: 'Acting like an acidic blender (pH 1.5–2.0) for 2–4 hours, stomach acid kills germs and activates pepsin to break down protein, while thick mucus shields the stomach wall.',
    },
  },
  {
    id: 'small_intestine',
    index: 3,
    start: 0.42,
    end: 0.74,
    center: 0.58,
    lengthCm: 600,
    durationHours: 5.5,
    ph: 7.8,
    color: '#e59962',
    name: { zh: '小肠与肝胆胰', en: 'Small Intestine & Helpers' },
    shortName: { zh: '④ 小肠', en: '4. Small Intestine' },
    enzymes: { zh: '胆汁乳化 + 胰液/肠液多种酶', en: 'Bile + Pancreatic & Intestinal Enzymes' },
    action: {
      zh: '约 6 米盘曲小肠配百万绒毛，彻底分解并吸收营养入血',
      en: '~6 m coiled intestine with millions of villi completes digestion & absorption',
    },
    why: {
      zh: '全场真正的主角！盘曲约 6 米的小肠内壁布满绒毛，肝脏分泌胆汁把大油滴乳化成小油滴，胰腺派出全套消化酶，把淀粉、蛋白质和脂肪彻底拆成小分子吸收进血液与淋巴！',
      en: 'The true star! About 6 meters long and lined with villi, aided by liver bile (emulsifying fats) and pancreatic enzymes, it digests and absorbs nearly all nutrients into blood and lymph!',
    },
  },
  {
    id: 'large_intestine',
    index: 4,
    start: 0.74,
    end: 0.92,
    center: 0.83,
    lengthCm: 150,
    durationHours: 17.0,
    ph: 6.5,
    color: '#4ea398',
    name: { zh: '大肠', en: 'Large Intestine' },
    shortName: { zh: '⑤ 大肠', en: '5. Large Intestine' },
    enzymes: { zh: '肠道有益菌群（合成维生素 K）', en: 'Gut Bacteria (Vitamin K)' },
    action: {
      zh: '约 1.5 米回收水分与矿物质，膳食纤维促进蠕动成形',
      en: '~1.5 m reclaims water & minerals; dietary fiber sweeps residue into stool',
    },
    why: {
      zh: '大肠是身体的“节水回收站”，把残渣里剩下的水分和矿物质吸回体内；有益菌群帮忙合成维生素 K，无法消化的膳食纤维则像温和的小扫帚帮助残渣顺畅成形。',
      en: 'The body’s water-recycling station (~1.5 m): it reabsorbs water and minerals while friendly bacteria craft vitamin K and indigestible fiber sweeps waste smoothly along.',
    },
  },
  {
    id: 'rectum',
    index: 5,
    start: 0.92,
    end: 1.0,
    center: 0.97,
    lengthCm: 15,
    durationHours: 3.93,
    ph: 6.7,
    color: '#3f8a81',
    name: { zh: '直肠与排出', en: 'Rectum & Exit' },
    shortName: { zh: '⑥ 直肠', en: '6. Rectum' },
    enzymes: { zh: '暂存与排出', en: 'Storage & Elimination' },
    action: {
      zh: '暂存未吸收残渣与纤维，完成约 24–36 小时消化漂流',
      en: 'Stores unabsorbed residue & fiber, completing the 24–36h voyage',
    },
    why: {
      zh: '经过总长约 8–9 米的消化道与 24–36 小时奇妙漂流，绝大部分营养与水分都被吸收了，剩余的膳食纤维与废物在直肠暂存后排出体外，完成生命循环！',
      en: 'After 8–9 meters and 24–36 hours, nearly all nutrients and water are absorbed—leaving fiber and waste stored in the rectum until exit!',
    },
  },
]);

export const FOODS = Object.freeze({
  apple: {
    id: 'apple',
    emoji: '🍎',
    color: '#e5484d',
    accent: '#7cb518',
    name: { zh: '脆苹果', en: 'Crisp Apple' },
    summary: {
      zh: '富含水分、果糖与膳食纤维',
      en: 'Rich in water, fruit sugars & fiber',
    },
    nutrients: Object.freeze({
      starch: 20,
      protein: 2,
      fat: 2,
      water: 58,
      fiber: 18,
    }),
  },
  rice: {
    id: 'rice',
    emoji: '🍚',
    color: '#f8fafc',
    accent: '#e2e8f0',
    name: { zh: '香米饭', en: 'Steamed Rice' },
    summary: {
      zh: '大量淀粉，从口腔就开始变甜',
      en: 'Packed with starch, sweetens right in the mouth',
    },
    nutrients: Object.freeze({
      starch: 68,
      protein: 8,
      fat: 2,
      water: 19,
      fiber: 3,
    }),
  },
  burger: {
    id: 'burger',
    emoji: '🍔',
    color: '#d97706',
    accent: '#dc2626',
    name: { zh: '芝士汉堡', en: 'Cheeseburger' },
    summary: {
      zh: '淀粉 + 蛋白质 + 脂肪全套，胃和肝胆胰火力全开',
      en: 'Full starch + protein + fat combo; stomach & bile at full power',
    },
    nutrients: Object.freeze({
      starch: 34,
      protein: 28,
      fat: 24,
      water: 10,
      fiber: 4,
    }),
  },
  broccoli: {
    id: 'broccoli',
    emoji: '🥦',
    color: '#16a34a',
    accent: '#4ade80',
    name: { zh: '绿西兰花', en: 'Green Broccoli' },
    summary: {
      zh: '高膳食纤维 + 水分 + 维生素，大肠清道夫',
      en: 'High fiber + water + vitamins; large intestine sweeper',
    },
    nutrients: Object.freeze({
      starch: 10,
      protein: 12,
      fat: 2,
      water: 48,
      fiber: 28,
    }),
  },
});

export const FOOD_IDS = Object.freeze(Object.keys(FOODS));
export const TOTAL_TRACT_METERS = 8.25; // ~8-9m total digestive tract
export const TOTAL_DURATION_HOURS = 30.0; // within 24-36h typical transit

export function clamp01(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function getFood(foodId) {
  return FOODS[foodId] || FOODS.burger;
}

export function getStationByProgress(progress) {
  const p = clamp01(progress);
  for (let i = 0; i < STATIONS.length; i += 1) {
    const s = STATIONS[i];
    if (p < s.end || i === STATIONS.length - 1) return s;
  }
  return STATIONS[0];
}

export function getStationById(stationId) {
  return STATIONS.find((s) => s.id === stationId) || STATIONS[0];
}

/**
 * Compute continuous cumulative elapsed hours (0 -> 30.0 h) across the 6 stations.
 */
export function computeElapsedHours(progress) {
  const p = clamp01(progress);
  let acc = 0;
  for (let i = 0; i < STATIONS.length; i += 1) {
    const s = STATIONS[i];
    if (p >= s.end) {
      acc += s.durationHours;
    } else {
      const localT = clamp01((p - s.start) / (s.end - s.start));
      acc += s.durationHours * localT;
      break;
    }
  }
  return Number(acc.toFixed(2));
}

/**
 * Smoothly interpolate physiological pH along the digestive tract.
 */
export function computePh(progress) {
  const p = clamp01(progress);
  const knots = [
    [0.0, 7.0],
    [0.1, 6.9],
    [0.2, 6.8],
    [0.25, 2.2],
    [0.32, 1.8],
    [0.41, 2.0],
    [0.46, 7.4],
    [0.58, 7.8],
    [0.73, 7.5],
    [0.82, 6.5],
    [0.95, 6.7],
    [1.0, 6.7],
  ];
  for (let i = 0; i < knots.length - 1; i += 1) {
    const [x0, y0] = knots[i];
    const [x1, y1] = knots[i + 1];
    if (p <= x1) {
      const t = (p - x0) / Math.max(1e-6, x1 - x0);
      return Number(lerp(y0, y1, t).toFixed(1));
    }
  }
  return 6.7;
}

/**
 * Return breakdown & absorption fractions (0..1) for each nutrient at progress p.
 * - brokenDownFrac: fraction chemically/mechanically broken down (includes absorbed)
 * - absorbedFrac: fraction absorbed into blood / lymph / body
 */
export function computeNutrientFractions(progress) {
  const p = clamp01(progress);

  // Starch: salivary amylase starts in mouth (~22%), pauses in acidic stomach,
  // pancreatic amylase completes & villi absorb up to 96% in small intestine.
  const starchMouth = 0.22 * smoothstep(0.0, 0.1, p);
  const starchSmall = 0.96 * smoothstep(0.42, 0.72, p);
  const starchBroken = Math.min(0.98, Math.max(starchMouth, starchSmall));
  const starchAbsorbed = starchSmall;

  // Protein: stomach pepsin + HCl initiates (~35%), small intestine enzymes finish & absorb up to 95%.
  const proteinStomach = 0.35 * smoothstep(0.24, 0.41, p);
  const proteinSmall = 0.95 * smoothstep(0.44, 0.73, p);
  const proteinBroken = Math.min(0.98, Math.max(proteinStomach, proteinSmall));
  const proteinAbsorbed = proteinSmall;

  // Fat: minimal churning in stomach (~6%), bile emulsification + pancreatic lipase in small intestine -> 95% absorbed.
  const fatStomach = 0.06 * smoothstep(0.26, 0.42, p);
  const fatSmall = 0.95 * smoothstep(0.45, 0.74, p);
  const fatBroken = Math.min(0.98, Math.max(fatStomach, fatSmall));
  const fatAbsorbed = fatSmall;

  // Water: small amount in stomach (5%), major absorption in small intestine (+75% -> 80%),
  // large intestine reclaims another +14% -> 94%.
  const waterAbsorbed =
    0.05 * smoothstep(0.24, 0.42, p) +
    0.75 * smoothstep(0.43, 0.74, p) +
    0.14 * smoothstep(0.74, 0.92, p);

  // Dietary fiber: not digested or absorbed by human enzymes; stays intact to sweep large intestine!
  const fiberAbsorbed = 0;
  const fiberBroken = 0;

  return {
    starch: { brokenFrac: starchBroken, absorbedFrac: starchAbsorbed },
    protein: { brokenFrac: proteinBroken, absorbedFrac: proteinAbsorbed },
    fat: { brokenFrac: fatBroken, absorbedFrac: fatAbsorbed },
    water: { brokenFrac: waterAbsorbed, absorbedFrac: waterAbsorbed },
    fiber: { brokenFrac: fiberBroken, absorbedFrac: fiberAbsorbed },
  };
}

/**
 * Main state calculation for any foodId and progress (0..1).
 */
export function computeDigestionState(foodId, progress) {
  const food = getFood(foodId);
  const p = clamp01(progress);
  const station = getStationByProgress(p);
  const elapsedHours = computeElapsedHours(p);
  const ph = computePh(p);
  const fracs = computeNutrientFractions(p);

  const nutrients = {};
  let totalInitial = 0;
  let totalAbsorbed = 0;
  let totalRemaining = 0;

  for (const key of NUTRIENT_KEYS) {
    const initial = food.nutrients[key];
    const f = fracs[key];
    const absorbed = Number((initial * f.absorbedFrac).toFixed(1));
    const remaining = Number(Math.max(0, initial - absorbed).toFixed(1));
    const brokenPct = Math.round(f.brokenFrac * 100);
    const absorbedPct = Math.round(f.absorbedFrac * 100);
    const remainingPct = Math.max(0, 100 - absorbedPct);

    nutrients[key] = {
      initial,
      absorbed,
      remaining,
      brokenPct,
      absorbedPct,
      remainingPct,
    };
    totalInitial += initial;
    totalAbsorbed += absorbed;
    totalRemaining += remaining;
  }

  const totalAbsorbedPct = totalInitial > 0 ? Math.round((totalAbsorbed / totalInitial) * 100) : 0;
  const bolusIntegrity = Math.max(0.18, 1 - totalAbsorbedPct / 115);

  const activeHelpers = {
    saliva: p < 0.12,
    peristalsis: p >= 0.09 && p <= 0.24,
    gastricAcid: p >= 0.21 && p <= 0.43,
    bile: p >= 0.41 && p <= 0.72,
    pancreas: p >= 0.41 && p <= 0.74,
    villiAbsorption: p >= 0.45 && p <= 0.75,
    waterReclaim: p >= 0.73 && p <= 0.93,
  };

  return {
    foodId: food.id,
    food,
    progress: p,
    progressPct: Math.round(p * 100),
    station,
    elapsedHours,
    ph,
    phCategory: ph < 4.5 ? 'acidic' : ph > 7.2 ? 'alkaline' : 'neutral',
    nutrients,
    totalInitial,
    totalAbsorbed: Number(totalAbsorbed.toFixed(1)),
    totalRemaining: Number(totalRemaining.toFixed(1)),
    totalAbsorbedPct,
    bolusIntegrity: Number(bolusIntegrity.toFixed(2)),
    activeHelpers,
  };
}

export function createLogEntry(state) {
  return {
    foodId: state.foodId,
    stationId: state.station.id,
    progressPct: state.progressPct,
    ph: state.ph,
    elapsedHours: state.elapsedHours,
    totalAbsorbedPct: state.totalAbsorbedPct,
  };
}

export function serializeLogs(logs) {
  if (!Array.isArray(logs)) return '[]';
  return JSON.stringify(logs.slice(0, 12));
}

export function deserializeLogs(raw) {
  if (!raw || typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.foodId === 'string' && typeof item.stationId === 'string')
      .slice(0, 12);
  } catch {
    return [];
  }
}
