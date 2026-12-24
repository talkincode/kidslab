/**
 * 垃圾变形记 · 纯逻辑核心（无 DOM / 无 Three.js）
 *
 * 保留原课件三班分拣：按材料把废品送进对应变形舱，分对才会变身。
 * 新增「自由再生工坊」（任选废品、自由投放）与「碳足迹对比」（再生 vs 新料制造的示意能耗）。
 */

export const MATERIALS = ['plastic', 'metal', 'paper', 'glass', 'organic'];

export const MATERIAL_INFO = {
  plastic: { icon: '🧴', product: 'jacket', unlockShift: 0 },
  metal: { icon: '🥫', product: 'bike', unlockShift: 0 },
  paper: { icon: '📰', product: 'book', unlockShift: 0 },
  glass: { icon: '🫙', product: 'bottle', unlockShift: 1 },
  organic: { icon: '🍌', product: 'soil', unlockShift: 2 },
};

export const ITEMS = {
  bottle: { material: 'plastic', icon: '🧴', tag: 'recyclable' },
  cap: { material: 'plastic', icon: '🔵', tag: 'recyclable' },
  can: { material: 'metal', icon: '🥫', tag: 'recyclable' },
  foil: { material: 'metal', icon: '🥡', tag: 'recyclable' },
  newspaper: { material: 'paper', icon: '📰', tag: 'recyclable' },
  carton: { material: 'paper', icon: '📦', tag: 'recyclable' },
  jar: { material: 'glass', icon: '🫙', tag: 'recyclable' },
  glassBottle: { material: 'glass', icon: '🍾', tag: 'recyclable' },
  banana: { material: 'organic', icon: '🍌', tag: 'compost' },
  leaves: { material: 'organic', icon: '🥬', tag: 'compost' },
};
export const ITEM_IDS = Object.keys(ITEMS);

export const SHIFTS = [
  { pods: ['plastic', 'metal', 'paper'], queue: ['bottle', 'can', 'newspaper', 'cap'] },
  { pods: ['plastic', 'metal', 'paper', 'glass'], queue: ['jar', 'foil', 'carton', 'glassBottle', 'bottle'] },
  { pods: ['plastic', 'metal', 'paper', 'glass', 'organic'], queue: ['banana', 'can', 'leaves', 'newspaper', 'jar', 'cap'] },
];

export const MODES = ['shift', 'free', 'carbon'];

/**
 * 碳足迹对比：生产 1 kg 材料的「示意」能耗指数（新料制造 = 100）。
 * 数值来自公开资料中常见的节能比例的教学化取整，用于比较趋势，不是精确测量。
 */
export const CARBON = {
  metal: { recycled: 5, basis: 'aluminum' },
  plastic: { recycled: 65, basis: 'pet' },
  paper: { recycled: 60, basis: 'paper' },
  glass: { recycled: 70, basis: 'glass' },
  organic: { recycled: 30, basis: 'compost' },
};

export function carbonSaving(material) {
  const c = CARBON[material];
  return c ? 100 - c.recycled : 0;
}

const clampShift = (n) => (Number.isInteger(n) ? Math.max(0, Math.min(SHIFTS.length - 1, n)) : 0);
const emptyCounts = () => Object.fromEntries(MATERIALS.map((m) => [m, 0]));

export function createState(saved = {}) {
  const s = saved && typeof saved === 'object' ? saved : {};
  const shift = clampShift(s.shift);
  const completed = Array.isArray(s.completedShifts)
    ? [...new Set(s.completedShifts.filter((n) => Number.isInteger(n) && n >= 0 && n < SHIFTS.length))]
    : [];
  const plan = SHIFTS[shift];
  let queue;
  if (Array.isArray(s.queue)) {
    queue = s.queue.filter((id) => ITEMS[id]);
    if (!queue.length && !completed.includes(shift)) queue = plan.queue.slice();
  } else {
    queue = completed.includes(shift) ? [] : plan.queue.slice();
  }
  const counts = emptyCounts();
  if (s.counts && typeof s.counts === 'object') {
    MATERIALS.forEach((m) => { if (Number.isFinite(s.counts[m])) counts[m] = Math.max(0, s.counts[m] | 0); });
  }
  const codex = Array.isArray(s.codex) ? [...new Set(s.codex.filter((id) => MATERIALS.includes(id)))] : [];
  const stars = {};
  if (s.stars && typeof s.stars === 'object') {
    SHIFTS.forEach((_, i) => { if (Number.isInteger(s.stars[i])) stars[i] = Math.max(1, Math.min(3, s.stars[i])); });
  }
  const mistakes = {};
  if (s.mistakes && typeof s.mistakes === 'object') {
    SHIFTS.forEach((_, i) => { if (Number.isInteger(s.mistakes[i])) mistakes[i] = Math.max(0, s.mistakes[i]); });
  }
  return {
    mode: MODES.includes(s.mode) ? s.mode : 'shift',
    shift,
    unlocked: Math.max(clampShift(s.unlocked), shift),
    completedShifts: completed,
    queue,
    sorted: plan.queue.length - queue.length,
    total: plan.queue.length,
    mistakes,
    stars,
    counts,
    codex,
    finished: completed.length >= SHIFTS.length,
    free: { item: 'bottle', last: null },
    carbon: { material: 'metal', count: 10 },
    message: { code: 'ready' },
    lastTransform: null,
  };
}

export function serialize(state) {
  return {
    mode: state.mode === 'carbon' ? 'shift' : state.mode,
    shift: state.shift,
    unlocked: state.unlocked,
    completedShifts: state.completedShifts,
    queue: state.queue,
    counts: state.counts,
    codex: state.codex,
    stars: state.stars,
    mistakes: state.mistakes,
  };
}

export function openPods(state) {
  if (state.mode !== 'shift') return [...MATERIALS];
  return [...SHIFTS[state.shift].pods];
}

export function currentItem(state) {
  if (state.mode === 'free') return state.free.item;
  if (state.mode === 'carbon') return null;
  return state.queue[0] || null;
}

export function shiftStars(mistakes) {
  if (mistakes <= 0) return 3;
  if (mistakes <= 2) return 2;
  return 1;
}

export function setMode(state, mode) {
  if (!MODES.includes(mode) || mode === state.mode) return state;
  return { ...state, mode, message: { code: mode === 'free' ? 'freeStart' : mode === 'carbon' ? 'carbonStart' : 'ready' } };
}

export function enterShift(state, index) {
  if (!Number.isInteger(index) || index < 0 || index >= SHIFTS.length) return state;
  if (index > state.unlocked && !state.completedShifts.includes(index)) return { ...state, message: { code: 'lockedShift' } };
  const plan = SHIFTS[index];
  const done = state.completedShifts.includes(index);
  const queue = done ? [] : plan.queue.slice();
  return {
    ...state, mode: 'shift', shift: index, unlocked: Math.max(state.unlocked, index),
    queue, total: plan.queue.length, sorted: plan.queue.length - queue.length,
    lastTransform: null, message: { code: done ? 'shiftAlreadyDone' : 'ready' },
  };
}

export function selectFreeItem(state, itemId) {
  if (!ITEMS[itemId]) return state;
  return { ...state, free: { ...state.free, item: itemId }, message: { code: 'freePicked', item: itemId } };
}

function unlockCodex(codex, material) {
  return codex.includes(material) ? codex : [...codex, material];
}

/**
 * 把当前废品投进某个变形舱。
 * 返回新状态；message.code ∈ wrong | lockedPod | noItem | transform | shiftDone | allDone | freeTransform
 */
export function sortInto(state, material) {
  if (!MATERIALS.includes(material)) return state;
  if (state.mode === 'carbon') return state;
  const itemId = currentItem(state);
  if (!itemId) return { ...state, message: { code: 'noItem' } };
  if (!openPods(state).includes(material)) return { ...state, message: { code: 'lockedPod', pod: material } };
  const itemMaterial = ITEMS[itemId].material;
  if (itemMaterial !== material) {
    const mistakes = { ...state.mistakes };
    if (state.mode === 'shift') mistakes[state.shift] = (mistakes[state.shift] || 0) + 1;
    return { ...state, mistakes, message: { code: 'wrong', pod: material, item: itemId, correct: itemMaterial } };
  }
  const counts = { ...state.counts, [material]: state.counts[material] + 1 };
  const codex = unlockCodex(state.codex, material);
  const lastTransform = { item: itemId, material };
  if (state.mode === 'free') {
    return {
      ...state, counts, codex, lastTransform,
      free: { ...state.free, last: lastTransform },
      message: { code: 'freeTransform', item: itemId, material },
    };
  }
  const queue = state.queue.slice(1);
  const sorted = state.sorted + 1;
  let next = { ...state, queue, sorted, counts, codex, lastTransform, message: { code: 'transform', item: itemId, material } };
  if (!queue.length) {
    const completedShifts = state.completedShifts.includes(state.shift)
      ? state.completedShifts : [...state.completedShifts, state.shift];
    const stars = { ...state.stars, [state.shift]: shiftStars(state.mistakes[state.shift] || 0) };
    const unlocked = Math.max(state.unlocked, Math.min(SHIFTS.length - 1, state.shift + 1));
    const finished = completedShifts.length >= SHIFTS.length;
    next = { ...next, completedShifts, stars, unlocked, finished, message: { code: finished ? 'allDone' : 'shiftDone', shift: state.shift } };
  }
  return next;
}

export function nextShift(state) {
  if (state.shift >= SHIFTS.length - 1) return state;
  return enterShift({ ...state, unlocked: Math.max(state.unlocked, state.shift + 1) }, state.shift + 1);
}

export function playAgain(state) {
  const fresh = createState({});
  return { ...fresh, mode: 'shift' };
}

export function setCarbon(state, material, count) {
  const carbon = { ...state.carbon };
  if (MATERIALS.includes(material)) carbon.material = material;
  if (Number.isFinite(count)) carbon.count = Math.max(1, Math.min(50, Math.round(count)));
  return { ...state, carbon, message: { code: 'carbonShow', material: carbon.material } };
}

export function carbonCompare(material, count) {
  const c = CARBON[material] || CARBON.metal;
  const n = Math.max(1, Math.min(50, Math.round(count) || 1));
  return { fresh: 100 * n, recycled: c.recycled * n, saved: (100 - c.recycled) * n, savingPct: 100 - c.recycled, count: n };
}

/** 3D 场景需要的快照 */
export function visualState(state) {
  return {
    mode: state.mode,
    shift: state.shift,
    pods: openPods(state),
    item: currentItem(state),
    queue: state.mode === 'shift' ? [...state.queue] : [],
    counts: { ...state.counts },
    codex: [...state.codex],
    lastTransform: state.lastTransform,
    carbon: { ...state.carbon },
  };
}
