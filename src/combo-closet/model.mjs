// 搭配衣橱 · 纯逻辑核心（无 DOM / Three.js 依赖，便于单元测试）
export const HAT_IDS = ['straw', 'beret', 'party', 'top', 'cloud'];
export const TOP_IDS = ['star', 'rainbow', 'flower', 'dot'];

export const LEVELS = [
  { mode: 'collect', hats: ['straw', 'beret'], tops: ['star', 'rainbow'] },
  { mode: 'collect', hats: ['party', 'top', 'cloud'], tops: ['flower', 'dot'] },
  { mode: 'stock', target: 12, ordersNeeded: 2, min: 2, max: 6 },
];
export const FREE_INDEX = LEVELS.length; // 3：自由衣橱
export const FREE_LIMITS = { hats: [1, 5], tops: [1, 4] };

export const outfitKey = (hat, top) => hat + ':' + top;

export function combinations(hats, tops) {
  const out = [];
  for (const hat of hats) for (const top of tops) out.push({ hat, top, key: outfitKey(hat, top) });
  return out;
}

/** 大订单中所有合法的 (帽子数, 上衣数) 组合 */
export function factorPairs(target = 12, min = 2, max = 6) {
  const out = [];
  for (let h = min; h <= max; h += 1) for (let t = min; t <= max; t += 1) if (h * t === target) out.push({ hats: h, tops: t });
  return out;
}

const clampInt = (v, lo, hi, fallback) => {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(hi, Math.max(lo, n));
};

export function isFree(state) { return state.levelIndex === FREE_INDEX; }
export function levelOf(state) { return isFree(state) ? null : LEVELS[state.levelIndex]; }

/** 当前衣橱里的帽子与上衣列表（收集关 / 自由衣橱） */
export function wardrobe(state) {
  if (isFree(state)) return { hats: HAT_IDS.slice(0, state.free.hats), tops: TOP_IDS.slice(0, state.free.tops) };
  const lv = LEVELS[state.levelIndex];
  if (lv.mode === 'collect') return { hats: lv.hats, tops: lv.tops };
  return { hats: HAT_IDS.slice(0, state.stock.hats), tops: TOP_IDS.slice(0, state.stock.tops) };
}

export function totalLooks(state) {
  if (isFree(state)) return state.free.hats * state.free.tops;
  const lv = LEVELS[state.levelIndex];
  return lv.mode === 'collect' ? lv.hats.length * lv.tops.length : lv.target;
}

function freshRound(state) {
  return {
    ...state,
    wornHat: null, wornTop: null, lastKey: null,
    discovered: [],
    stock: { hats: 2, tops: 2, orders: [] },
    completed: false,
    message: { code: isFree(state) ? 'freeStart' : LEVELS[state.levelIndex].mode === 'stock' ? 'stockStart' : 'start', face: '🦙' },
  };
}

export function createState(saved = {}) {
  const level = clampInt(saved.level, 0, LEVELS.length - 1, 0);
  const unlocked = clampInt(Math.max(level, Number(saved.unlocked) || 0), 0, LEVELS.length - 1, 0);
  const base = {
    levelIndex: level, unlocked,
    wornHat: null, wornTop: null, lastKey: null, discovered: [],
    stock: { hats: 2, tops: 2, orders: [] },
    free: { hats: 3, tops: 2 },
    completed: false, message: { code: 'start', face: '🦙' },
  };
  return freshRound(base);
}

export function resetLevel(state) { return freshRound(state); }

export function setLevel(state, index) {
  const i = Number(index);
  if (!Number.isInteger(i) || i < 0 || i > FREE_INDEX) return state;
  if (i !== FREE_INDEX && i > state.unlocked) return { ...state, message: { code: 'locked', face: '🔒' } };
  return freshRound({ ...state, levelIndex: i });
}

export function nextLevel(state) {
  return setLevel(state, state.levelIndex >= LEVELS.length - 1 ? 0 : state.levelIndex + 1);
}

/** 穿戴一件帽子或上衣；帽子和上衣都穿好时自动“拍照”判定 */
export function equip(state, type, id) {
  const mode = isFree(state) ? 'free' : LEVELS[state.levelIndex].mode;
  if (mode === 'stock') return state;
  if (state.completed && mode === 'collect') return state;
  const w = wardrobe(state);
  if (type === 'hat' ? !w.hats.includes(id) : !w.tops.includes(id)) return state;
  if (type === 'hat' ? state.wornHat === id : state.wornTop === id) return state;
  const next = { ...state, wornHat: type === 'hat' ? id : state.wornHat, wornTop: type === 'top' ? id : state.wornTop };
  if (!next.wornHat || !next.wornTop) {
    return { ...next, message: { code: next.wornHat ? 'needTop' : 'needHat', face: '✨' } };
  }
  const key = outfitKey(next.wornHat, next.wornTop);
  if (key === state.lastKey) return { ...next, message: state.message };
  next.lastKey = key;
  const total = totalLooks(state);
  if (state.discovered.includes(key)) {
    return { ...next, message: { code: 'duplicate', hat: next.wornHat, top: next.wornTop, face: '🙈' } };
  }
  const discovered = [...state.discovered, key];
  const done = discovered.length === total;
  return {
    ...next, discovered,
    completed: mode === 'collect' ? done : false,
    message: done
      ? { code: mode === 'free' ? 'freeDone' : 'foundAll', count: discovered.length, total, face: '🎉' }
      : { code: 'found', count: discovered.length, total, face: '📸' },
  };
}

export function chooseStock(state, type, value) {
  if (isFree(state) || LEVELS[state.levelIndex].mode !== 'stock' || state.completed) return state;
  const lv = LEVELS[state.levelIndex];
  const v = clampInt(value, lv.min, lv.max, 2);
  return { ...state, stock: { ...state.stock, [type === 'hat' ? 'hats' : 'tops']: v } };
}

export function orderFound(state, hats, tops) {
  return state.stock.orders.some((o) => o.hats === hats && o.tops === tops);
}

export function submitOrder(state) {
  if (isFree(state) || LEVELS[state.levelIndex].mode !== 'stock' || state.completed) return state;
  const lv = LEVELS[state.levelIndex];
  const { hats, tops } = state.stock;
  const product = hats * tops;
  if (product !== lv.target) {
    return { ...state, message: { code: product < lv.target ? 'stockLow' : 'stockHigh', hats, tops, product, target: lv.target, face: '🧮' } };
  }
  if (orderFound(state, hats, tops)) return { ...state, message: { code: 'stockDup', face: '🙈' } };
  const orders = [...state.stock.orders, { hats, tops }];
  const done = orders.length >= lv.ordersNeeded;
  return {
    ...state,
    stock: { ...state.stock, orders },
    completed: done,
    message: { code: done ? 'stockDone' : 'stockFirst', hats, tops, face: '🎉' },
  };
}

/** 自由衣橱：调整帽子/上衣件数（1–5 / 1–4），重置模特与收集 */
export function setFreeCount(state, type, value) {
  const free = { ...state.free };
  if (type === 'hat') free.hats = clampInt(value, FREE_LIMITS.hats[0], FREE_LIMITS.hats[1], free.hats);
  else free.tops = clampInt(value, FREE_LIMITS.tops[0], FREE_LIMITS.tops[1], free.tops);
  const next = { ...state, levelIndex: FREE_INDEX, free };
  return { ...freshRound(next), message: { code: 'freeStart', face: '🦙' } };
}

/** 关卡完成后解锁下一关；返回 [state, unlockedChanged] */
export function unlockNext(state) {
  if (!state.completed || isFree(state) || state.levelIndex >= LEVELS.length - 1) return state;
  return { ...state, unlocked: Math.max(state.unlocked, state.levelIndex + 1) };
}

export function progressText(state) {
  if (!isFree(state) && LEVELS[state.levelIndex].mode === 'stock') {
    return Math.min(state.stock.orders.length, LEVELS[state.levelIndex].ordersNeeded) + ' / ' + LEVELS[state.levelIndex].ordersNeeded;
  }
  return state.discovered.length + ' / ' + totalLooks(state);
}

/** 3D 场景需要的可视化快照 */
export function visualState(state) {
  const mode = isFree(state) ? 'free' : LEVELS[state.levelIndex].mode;
  const w = wardrobe(state);
  return {
    mode,
    hats: w.hats, tops: w.tops,
    wornHat: state.wornHat, wornTop: state.wornTop,
    discovered: [...state.discovered],
    stockHats: state.stock.hats, stockTops: state.stock.tops,
    orders: state.stock.orders.map((o) => ({ ...o })),
    target: 12,
    completed: state.completed,
  };
}
