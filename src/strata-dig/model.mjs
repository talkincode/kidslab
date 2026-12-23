/**
 * Pure geological model for Strata Dig Team (地层挖掘队).
 * Zero DOM or Three.js dependencies; fully deterministic & unit-testable.
 */

export const MODES = Object.freeze(['dig', 'timeline', 'fault']);

export const CAMERA_VIEWS = Object.freeze(['overview', 'pit', 'section', 'fault']);

export const STRATA = Object.freeze([
  Object.freeze({
    id: 'topsoil',
    index: 0,
    depthStart: 0,
    depthEnd: 2,
    height3d: 0.72,
    colorHex: '#6c5339',
    accentHex: '#8d6e4c',
    artifactId: 'toy',
    icon: '🤖',
    isFossil: false,
    zh: {
      name: '表层现代土',
      era: '现代',
      age: '0 – 100 年前',
      rock: '腐殖表土',
      artifact: '塑料玩具与硬币',
      env: '现代草地与人类城镇',
      note: '最浅的地层最年轻：塑料玩具是近代人类物品，并不是古代化石。',
    },
    en: {
      name: 'Modern Topsoil',
      era: 'Modern',
      age: '0 – 100 yrs ago',
      rock: 'Humus Topsoil',
      artifact: 'Plastic Toy & Coin',
      env: 'Modern meadow & town',
      note: 'The shallowest layer is the youngest: plastic toys are modern human items, not fossils.',
    },
  }),
  Object.freeze({
    id: 'clay',
    index: 1,
    depthStart: 2,
    depthEnd: 6,
    height3d: 0.84,
    colorHex: '#a56847',
    accentHex: '#c6845c',
    artifactId: 'pottery',
    icon: '🏺',
    isFossil: false,
    zh: {
      name: '古代黏土层',
      era: '古代文明',
      age: '约 3,000 年前',
      rock: '冲积红褐黏土',
      artifact: '彩陶罐与陶片',
      env: '古代河谷聚落',
      note: '河流泥沙掩埋了古人烧制的彩陶罐，记录着数千年前的人类生活。',
    },
    en: {
      name: 'Ancient Clay',
      era: 'Antiquity',
      age: '~3,000 yrs ago',
      rock: 'Alluvial Red Clay',
      artifact: 'Painted Pottery Jar',
      env: 'Ancient river-valley village',
      note: 'River silt buried hand-fired painted pottery, preserving clues of ancient human life.',
    },
  }),
  Object.freeze({
    id: 'loess',
    index: 2,
    depthStart: 6,
    depthEnd: 15,
    height3d: 0.96,
    colorHex: '#caa568',
    accentHex: '#e1c186',
    artifactId: 'mammoth',
    icon: '🦣',
    isFossil: true,
    zh: {
      name: '冰河期黄土层',
      era: '更新世冰期',
      age: '约 2 万年前',
      rock: '风成黄土',
      artifact: '弯曲猛犸象牙',
      env: '寒冷干燥草原冻原',
      note: '猛犸象牙说明当时气候严寒，风吹积聚的厚黄土将其迅速掩埋保存。',
    },
    en: {
      name: 'Ice-Age Loess',
      era: 'Ice Age',
      age: '~20,000 yrs ago',
      rock: 'Windblown Loess',
      artifact: 'Curved Mammoth Tusk',
      env: 'Cold dry steppe tundra',
      note: 'Mammoth tusks show a frigid Ice-Age climate where windblown dust buried remains.',
    },
  }),
  Object.freeze({
    id: 'sandstone',
    index: 3,
    depthStart: 15,
    depthEnd: 40,
    height3d: 1.12,
    colorHex: '#9d513b',
    accentHex: '#c26d51',
    artifactId: 'dino',
    icon: '🦖',
    isFossil: true,
    zh: {
      name: '侏罗纪砂岩层',
      era: '侏罗纪',
      age: '约 1.5 亿年前',
      rock: '红褐砂岩',
      artifact: '恐龙骨架化石',
      env: '温暖河岸与蕨类森林',
      note: '恐龙骨骼经漫长矿物质交代变成岩石化石，是中生代陆地的标志证据。',
    },
    en: {
      name: 'Jurassic Sandstone',
      era: 'Jurassic',
      age: '~150M yrs ago',
      rock: 'Red-Brown Sandstone',
      artifact: 'Dinosaur Skeleton',
      env: 'Warm riverbank & fern forest',
      note: 'Mineral replacement turned dinosaur bones into stone—classic evidence of Mesozoic land.',
    },
  }),
  Object.freeze({
    id: 'limestone',
    index: 4,
    depthStart: 40,
    depthEnd: 70,
    height3d: 1.18,
    colorHex: '#596978',
    accentHex: '#7d92a4',
    artifactId: 'trilobite',
    icon: '🐚',
    isFossil: true,
    zh: {
      name: '寒武纪石灰岩层',
      era: '寒武纪',
      age: '约 5 亿年前',
      rock: '深灰海相石灰岩',
      artifact: '三叶虫与菊石化石',
      env: '远古温暖浅海',
      note: '最深层埋藏着远古海洋生物化石，证明这片陆地在 5 亿年前曾是一片海洋！',
    },
    en: {
      name: 'Cambrian Limestone',
      era: 'Cambrian',
      age: '~500M yrs ago',
      rock: 'Marine Gray Limestone',
      artifact: 'Trilobite & Ammonite',
      env: 'Ancient warm shallow sea',
      note: 'Marine fossils in the deepest bed prove this land lay beneath an ancient sea 500M years ago!',
    },
  }),
]);

export const STRATUM_IDS = Object.freeze(STRATA.map((s) => s.id));

export const SCRAMBLED_TIMELINE = Object.freeze([
  'loess',
  'topsoil',
  'limestone',
  'clay',
  'sandstone',
]);

export const FAULT_PRESETS = Object.freeze({
  normal: Object.freeze({
    id: 'normal',
    initialOffset: -1.4,
    zh: { name: '正断层', desc: '右侧岩块沿断层面下滑 1.4 格，向上拖动滑块重新对齐火山灰标志层。' },
    en: { name: 'Normal Fault', desc: 'Right block slipped down by 1.4 units; slide up to realign the volcanic ash marker bed.' },
  }),
  reverse: Object.freeze({
    id: 'reverse',
    initialOffset: 1.2,
    zh: { name: '逆断层', desc: '地壳挤压把右侧岩块向上推升 1.2 格，向下拖动滑块让标志层对齐。' },
    en: { name: 'Reverse Fault', desc: 'Compression thrust the right block up 1.2 units; slide down to realign the marker bed.' },
  }),
  deep: Object.freeze({
    id: 'deep',
    initialOffset: -2.0,
    zh: { name: '深切大断层', desc: '大幅错位使侏罗纪砂岩直接对上了冰河期黄土，请对齐火山灰与化石层！' },
    en: { name: 'Deep Fault', desc: 'A deep 2.0-unit drop puts Jurassic sandstone beside Ice-Age loess—realign the ash band!' },
  }),
});

export const FAULT_SLIDER_MIN = -2.5;
export const FAULT_SLIDER_MAX = 2.5;
export const FAULT_ALIGN_TOLERANCE = 0.12;
export const MAX_LOGS = 12;

export function getStratumById(id) {
  return STRATA.find((s) => s.id === id) || null;
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function round1(value) {
  return Math.round(value * 10) / 10;
}

export function createInitialState() {
  return {
    mode: 'dig',
    dugDepth: 0,
    selectedStratumId: null,
    timelineOrder: [...SCRAMBLED_TIMELINE],
    timelineChecked: false,
    timelineCorrect: false,
    timelineCorrectCount: 0,
    faultPreset: 'normal',
    faultCorrection: 0,
    faultAligned: false,
    view: 'overview',
    logs: [],
  };
}

export function cloneState(state) {
  return {
    mode: state.mode,
    dugDepth: state.dugDepth,
    selectedStratumId: state.selectedStratumId,
    timelineOrder: [...state.timelineOrder],
    timelineChecked: state.timelineChecked,
    timelineCorrect: state.timelineCorrect,
    timelineCorrectCount: state.timelineCorrectCount,
    faultPreset: state.faultPreset,
    faultCorrection: state.faultCorrection,
    faultAligned: state.faultAligned,
    view: state.view,
    logs: state.logs.map((entry) => ({ ...entry })),
  };
}

export function getCurrentDepthMeters(state) {
  if (state.dugDepth <= 0) return 0;
  const idx = clamp(state.dugDepth - 1, 0, STRATA.length - 1);
  return STRATA[idx].depthEnd;
}

export function getDugStrata(state) {
  return STRATA.slice(0, clamp(state.dugDepth, 0, STRATA.length));
}

export function getActiveStratum(state) {
  if (state.selectedStratumId) {
    const found = getStratumById(state.selectedStratumId);
    if (found && found.index < state.dugDepth) return found;
  }
  if (state.dugDepth > 0) {
    return STRATA[clamp(state.dugDepth - 1, 0, STRATA.length - 1)];
  }
  return null;
}

export function setMode(state, mode) {
  if (!MODES.includes(mode)) return cloneState(state);
  const next = cloneState(state);
  next.mode = mode;
  return next;
}

export function digNextLayer(state) {
  const next = cloneState(state);
  if (next.dugDepth >= STRATA.length) return next;
  next.dugDepth += 1;
  next.selectedStratumId = STRATA[next.dugDepth - 1].id;
  return next;
}

export function digToLayer(state, targetDepth) {
  const next = cloneState(state);
  const clamped = clamp(Math.round(targetDepth), 0, STRATA.length);
  next.dugDepth = clamped;
  next.selectedStratumId = clamped > 0 ? STRATA[clamped - 1].id : null;
  return next;
}

export function resetPit(state) {
  const next = cloneState(state);
  next.dugDepth = 0;
  next.selectedStratumId = null;
  return next;
}

export function selectStratum(state, id) {
  const stratum = getStratumById(id);
  if (!stratum) return cloneState(state);
  const next = cloneState(state);
  if (stratum.index >= next.dugDepth) {
    next.dugDepth = stratum.index + 1;
  }
  next.selectedStratumId = stratum.id;
  return next;
}

export function moveTimelineItem(state, id, delta) {
  const next = cloneState(state);
  const idx = next.timelineOrder.indexOf(id);
  if (idx === -1) return next;
  const target = idx + delta;
  if (target < 0 || target >= next.timelineOrder.length) return next;
  const copy = [...next.timelineOrder];
  const [item] = copy.splice(idx, 1);
  copy.splice(target, 0, item);
  next.timelineOrder = copy;
  next.timelineChecked = false;
  next.timelineCorrect = false;
  return next;
}

export function resetTimelineOrder(state) {
  const next = cloneState(state);
  next.timelineOrder = [...SCRAMBLED_TIMELINE];
  next.timelineChecked = false;
  next.timelineCorrect = false;
  next.timelineCorrectCount = 0;
  return next;
}

export function autoSortTimeline(state) {
  const next = cloneState(state);
  next.timelineOrder = [...STRATUM_IDS];
  next.timelineChecked = true;
  next.timelineCorrect = true;
  next.timelineCorrectCount = STRATUM_IDS.length;
  return next;
}

export function verifyTimeline(state) {
  const next = cloneState(state);
  let correctCount = 0;
  for (let i = 0; i < STRATUM_IDS.length; i += 1) {
    if (next.timelineOrder[i] === STRATUM_IDS[i]) correctCount += 1;
  }
  next.timelineChecked = true;
  next.timelineCorrectCount = correctCount;
  next.timelineCorrect = correctCount === STRATUM_IDS.length;
  return next;
}

export function getFaultNetOffset(state) {
  const preset = FAULT_PRESETS[state.faultPreset] || FAULT_PRESETS.normal;
  return round1(preset.initialOffset + state.faultCorrection);
}

export function isFaultAligned(state) {
  return Math.abs(getFaultNetOffset(state)) <= FAULT_ALIGN_TOLERANCE;
}

export function setFaultPreset(state, presetId) {
  if (!FAULT_PRESETS[presetId]) return cloneState(state);
  const next = cloneState(state);
  next.faultPreset = presetId;
  next.faultCorrection = 0;
  next.faultAligned = isFaultAligned(next);
  return next;
}

export function setFaultCorrection(state, value) {
  const next = cloneState(state);
  const num = Number(value);
  if (!Number.isFinite(num)) return next;
  next.faultCorrection = round1(clamp(num, FAULT_SLIDER_MIN, FAULT_SLIDER_MAX));
  next.faultAligned = isFaultAligned(next);
  return next;
}

export function appendLog(state, entry) {
  const next = cloneState(state);
  next.logs = [entry, ...next.logs].slice(0, MAX_LOGS);
  return next;
}

export function clearLogs(state) {
  const next = cloneState(state);
  next.logs = [];
  return next;
}

export function buildSnapshotEntry(state) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    mode: state.mode,
    dugDepth: state.dugDepth,
    depthMeters: getCurrentDepthMeters(state),
    timelineCorrect: state.timelineCorrect,
    faultPreset: state.faultPreset,
    faultOffset: getFaultNetOffset(state),
    faultAligned: isFaultAligned(state),
  };
}
