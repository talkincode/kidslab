/**
 * 神秘盒子 · 纯逻辑模型（无 DOM）
 * 五感侦探：8 个候选物 × 4 种感官特征；每用一种感官，排除特征不符的候选。
 * 模式：detective 侦探档案 / maker 反向造箱 / confuse 混淆项对照。
 */

export const SENSES = ['sound', 'touch', 'smell', 'shadow'];
export const MODES = ['detective', 'maker', 'confuse'];

export const OBJECTS = [
  { id: 'hedgehog', icon: '🦔', sound: 'rustle', touch: 'spiky', smell: 'earth', shadow: 'round' },
  { id: 'pineapple', icon: '🍍', sound: 'quiet', touch: 'spiky', smell: 'sweet', shadow: 'crown' },
  { id: 'bell', icon: '🔔', sound: 'ring', touch: 'cool', smell: 'none', shadow: 'dome' },
  { id: 'keys', icon: '🔑', sound: 'jingle', touch: 'cool', smell: 'metal', shadow: 'teeth' },
  { id: 'duck', icon: '🦆', sound: 'squeak', touch: 'smooth', smell: 'rubber', shadow: 'duck' },
  { id: 'mouse', icon: '🐭', sound: 'squeak', touch: 'soft', smell: 'fabric', shadow: 'ears' },
  { id: 'orange', icon: '🍊', sound: 'quiet', touch: 'bumpy', smell: 'citrus', shadow: 'ball' },
  { id: 'pinecone', icon: '🌲', sound: 'rustle', touch: 'bumpy', smell: 'forest', shadow: 'cone' },
];

export const ALL = OBJECTS.map((_, i) => i);

const subsets = (arr) => arr.reduce((acc, x) => acc.concat(acc.map((s) => [...s, x])), [[]]);

/** 用给定的几种感官，能和目标区分开的候选（返回仍符合全部线索的候选下标） */
export function candidatesFor(secret, senses) {
  return ALL.filter((i) => senses.every((s) => OBJECTS[i][s] === OBJECTS[secret][s]));
}

/** 最少需要哪几种感官才能唯一确定目标（按感官顺序优先，数量相同取最先） */
export function minimalClues(secret) {
  const all = subsets(SENSES).filter((s) => s.length > 0).sort((a, b) => a.length - b.length);
  for (const set of all) if (candidatesFor(secret, set).length === 1) return set;
  return [...SENSES];
}

/** 与目标在某种感官上相同的其他候选（混淆项） */
export function sharers(secret, sense) {
  return ALL.filter((i) => i !== secret && OBJECTS[i][sense] === OBJECTS[secret][sense]);
}

export function starsFor(clues, wrong) {
  return Math.max(1, 3 - Math.max(0, clues - 2) - wrong);
}

/** 下一个案件的目标：第 1 回合固定是刺猬；之后不与上一只相同 */
export function nextSecret(round, previous, rand = Math.random) {
  if (round === 1) return 0;
  let next = previous;
  let guard = 0;
  while (next === previous && guard < 50) {
    next = Math.floor(rand() * OBJECTS.length) % OBJECTS.length;
    guard += 1;
  }
  if (next === previous) next = (previous + 3) % OBJECTS.length;
  return next;
}

function freshCase(state, secret) {
  return {
    ...state,
    secret,
    used: [],
    alive: [...ALL],
    wrong: [],
    solved: false,
    stars: 3,
    revealed: false,
  };
}

export function createState(saved = {}) {
  const base = {
    mode: 'detective',
    round: 1,
    maker: { object: 1, clues: [] },
    confuse: { object: 0, sense: 'touch' },
    message: { code: 'start' },
  };
  const s = freshCase(base, 0);
  if (saved && MODES.includes(saved.mode)) s.mode = saved.mode;
  return s;
}

export function setMode(state, mode) {
  if (!MODES.includes(mode) || mode === state.mode) return state;
  let s = { ...state, mode };
  if (mode === 'detective') s = { ...freshCase(s, s.round === 1 ? 0 : s.secret), message: { code: 'start' } };
  if (mode === 'maker') s = { ...s, message: { code: 'makerStart' } };
  if (mode === 'confuse') s = { ...s, message: { code: 'confuseStart' } };
  return s;
}

/** 侦探取证：使用一种感官 */
export function probe(state, sense) {
  if (!SENSES.includes(sense) || state.solved || state.used.includes(sense)) return state;
  const used = [...state.used, sense];
  const before = state.alive.length;
  const alive = state.alive.filter((i) => OBJECTS[i][sense] === OBJECTS[state.secret][sense]);
  const removed = before - alive.length;
  const stars = starsFor(used.length, state.wrong.length);
  let message;
  if (state.secret === 0 && used.includes('sound') && used.includes('touch')) message = { code: 'magic' };
  else if (alive.length === 1) message = { code: 'ready' };
  else if (removed) message = { code: 'eliminated', count: removed };
  else message = { code: 'noElimination' };
  return { ...state, used, alive, stars, message, lastProbe: sense, lastRemoved: removed };
}

/** 猜测：猜错则该候选退出，猜对则破案开盒 */
export function guess(state, index) {
  if (state.solved || !Number.isInteger(index) || !state.alive.includes(index)) return state;
  if (index === state.secret) {
    const stars = starsFor(state.used.length, state.wrong.length);
    return { ...state, solved: true, stars, revealed: true, message: { code: 'solved', clues: state.used.length } };
  }
  const wrong = [...state.wrong, index];
  const alive = state.alive.filter((i) => i !== index);
  return {
    ...state, wrong, alive,
    stars: starsFor(state.used.length, wrong.length),
    message: alive.length === 1 ? { code: 'ready' } : { code: 'wrong', index },
  };
}

export function newCase(state, rand = Math.random) {
  const round = state.round + 1;
  const secret = nextSecret(round, state.secret, rand);
  return { ...freshCase(state, secret), round, message: { code: 'start' } };
}

export function resetCase(state) {
  return { ...freshCase(state, state.secret), message: { code: 'start' } };
}

/* ---------- 反向造箱 ---------- */
export function makerSetObject(state, index) {
  if (!Number.isInteger(index) || index < 0 || index >= OBJECTS.length) return state;
  return { ...state, maker: { object: index, clues: [] }, message: { code: 'makerPicked', index } };
}

export function makerToggleClue(state, sense) {
  if (!SENSES.includes(sense)) return state;
  const clues = state.maker.clues.includes(sense)
    ? state.maker.clues.filter((s) => s !== sense)
    : SENSES.filter((s) => s === sense || state.maker.clues.includes(s));
  const remaining = candidatesFor(state.maker.object, clues);
  return {
    ...state,
    maker: { ...state.maker, clues },
    message: { code: remaining.length === 1 ? 'makerUnique' : 'makerAmbiguous', count: remaining.length },
  };
}

export function makerRemaining(state) {
  return candidatesFor(state.maker.object, state.maker.clues);
}

/* ---------- 混淆项对照 ---------- */
export function confuseSet(state, object, sense) {
  const c = { ...state.confuse };
  if (Number.isInteger(object) && object >= 0 && object < OBJECTS.length) c.object = object;
  if (SENSES.includes(sense)) c.sense = sense;
  return { ...state, confuse: c, message: { code: 'confuseShow' } };
}

/** 3D 场景需要的可视化快照 */
export function visualState(state) {
  if (state.mode === 'maker') {
    const remaining = makerRemaining(state);
    return {
      mode: 'maker', secret: state.maker.object, used: [...state.maker.clues], alive: remaining,
      wrong: [], solved: remaining.length === 1 && state.maker.clues.length > 0, revealed: false,
    };
  }
  if (state.mode === 'confuse') {
    const { object, sense } = state.confuse;
    const group = [object, ...sharers(object, sense)];
    return { mode: 'confuse', secret: object, sense, used: [sense], alive: group, wrong: [], solved: false, revealed: false };
  }
  return {
    mode: 'detective', secret: state.secret, used: [...state.used], alive: [...state.alive],
    wrong: [...state.wrong], solved: state.solved, revealed: state.revealed,
  };
}
