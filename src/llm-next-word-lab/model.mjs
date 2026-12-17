// 大模型接龙实验室 · pure math engine (no DOM).
// A tiny "language model" made of hand-written logit tables: the context path picks the table,
// softmax with temperature turns logits into probabilities, Top-K truncates, and we sample.

export const T_MIN = 0.1;
export const T_MAX = 2.0;
export const T_STEP = 0.1;
export const K_MIN = 1;
export const K_MAX = 6;
export const STEPS = 4;
export const CANDIDATES = 6;
export const MAX_RECORDS = 8;
export const GOAL_RECORDS = 3;
export const DEFAULTS = Object.freeze({ scenario: 'space', T: 0.8, K: 6 });

const w = (zh, en, logit, next) => ({ zh, en, logit, next });

// Every table: 6 candidates, highest logit first is NOT required (we sort by logit when needed).
// join = punctuation inserted before this step's word; the sentence ends with a full stop.
export const SCENARIOS = {
  space: {
    id: 'space',
    icon: '🚀',
    name: { zh: '太空探险', en: 'Space Mission' },
    prompt: { zh: '小火箭飞向', en: 'The little rocket flew to' },
    root: 'root',
    tables: {
      root: { step: 0, words: [
        w('月球', 'the Moon', 3.0, 'rock'),
        w('火星', 'Mars', 2.4, 'rock'),
        w('星星', 'the stars', 1.7, 'sky'),
        w('彗星', 'a comet', 1.0, 'rock'),
        w('银河', 'the Milky Way', 0.5, 'sky'),
        w('冰淇淋星球', 'Ice-Cream Planet', -0.8, 'sweet'),
      ] },
      rock: { step: 1, words: [
        w('轻轻降落', 'and landed softly', 3.1, 'ground'),
        w('插上小旗', 'and planted a flag', 2.2, 'ground'),
        w('绕了三圈', 'and circled three times', 1.6, 'space'),
        w('挖出蓝石头', 'and dug up a blue rock', 1.0, 'ground'),
        w('遇见外星人', 'and met an alien', 0.3, 'ground'),
        w('跳起舞来', 'and began to dance', -0.9, 'space'),
      ] },
      sky: { step: 1, words: [
        w('一路闪闪发光', 'glowing all the way', 2.9, 'space'),
        w('拍下好多照片', 'and took lots of photos', 2.3, 'space'),
        w('追着一颗流星', 'chasing a shooting star', 1.5, 'space'),
        w('迷了路', 'and got lost', 1.0, 'space'),
        w('停在星云上', 'and parked on a nebula', 0.2, 'ground'),
        w('打了个大喷嚏', 'and sneezed loudly', -1.0, 'space'),
      ] },
      sweet: { step: 1, words: [
        w('降落在甜筒上', 'and landed on a cone', 2.8, 'ground'),
        w('冻得直发抖', 'and shivered with cold', 2.1, 'ground'),
        w('咬了一大口', 'and took a big bite', 1.6, 'ground'),
        w('溅起一片奶油', 'splashing cream everywhere', 0.9, 'space'),
        w('绕着樱桃转圈', 'and circled a cherry', 0.4, 'space'),
        w('唱起了歌', 'and started to sing', -0.7, 'space'),
      ] },
      ground: { step: 2, words: [
        w('宇航员', 'The astronaut', 3.0, 'crew'),
        w('探测车', 'The rover', 2.3, 'crew'),
        w('机器人', 'The robot', 1.8, 'crew'),
        w('小外星人', 'A tiny alien', 0.9, 'wow'),
        w('一只太空猫', 'A space cat', 0.2, 'wow'),
        w('会说话的石头', 'A talking rock', -0.9, 'wow'),
      ] },
      space: { step: 2, words: [
        w('宇航员', 'The astronaut', 2.8, 'crew'),
        w('指挥中心', 'Mission control', 2.1, 'crew'),
        w('导航电脑', 'The navigation computer', 1.5, 'crew'),
        w('一头太空鲸', 'A space whale', 0.8, 'wow'),
        w('小外星人', 'A tiny alien', 0.3, 'wow'),
        w('害羞的星星', 'A shy star', -0.8, 'wow'),
      ] },
      crew: { step: 3, words: [
        w('记下了数据', 'wrote down the data', 3.0),
        w('开心地挥手', 'waved happily', 2.5),
        w('准备返航', 'got ready to fly home', 2.0),
        w('拍了张合影', 'took a group photo', 1.2),
        w('哼起了小曲', 'hummed a little tune', 0.4),
        w('变成了彩虹', 'turned into a rainbow', -1.0),
      ] },
      wow: { step: 3, words: [
        w('眨了眨眼睛', 'blinked its eyes', 2.7),
        w('咯咯地笑了', 'giggled', 2.2),
        w('挥手打招呼', 'waved hello', 1.8),
        w('送来一封信', 'sent a letter', 1.0),
        w('变成了彩虹', 'turned into a rainbow', 0.4),
        w('吃掉了月亮', 'ate the moon', -1.0),
      ] },
    },
  },
  forest: {
    id: 'forest',
    icon: '🌲',
    name: { zh: '魔法森林', en: 'Magic Forest' },
    prompt: { zh: '月光下，小狐狸发现了', en: 'In the moonlight, the little fox found' },
    root: 'root',
    tables: {
      root: { step: 0, words: [
        w('一朵蘑菇', 'a mushroom', 3.0, 'plant'),
        w('一条小路', 'a path', 2.4, 'place'),
        w('一棵老树', 'an old tree', 1.9, 'plant'),
        w('一扇小门', 'a tiny door', 1.1, 'place'),
        w('一颗发光的蛋', 'a glowing egg', 0.4, 'magic'),
        w('会唱歌的种子', 'a singing seed', -0.9, 'magic'),
      ] },
      plant: { step: 1, words: [
        w('它在轻轻发光', 'and it was glowing softly', 3.0, 'calm'),
        w('上面挂着露珠', 'with dewdrops on it', 2.3, 'calm'),
        w('旁边睡着刺猬', 'with a hedgehog asleep beside it', 1.6, 'calm'),
        w('它突然长高了', 'and it suddenly grew taller', 1.0, 'spell'),
        w('它开口说话了', 'and it started to talk', 0.4, 'spell'),
        w('它变成了糖果', 'and it turned into candy', -0.8, 'spell'),
      ] },
      place: { step: 1, words: [
        w('通向一条小溪', 'leading to a stream', 2.9, 'calm'),
        w('通向一座木屋', 'leading to a cabin', 2.4, 'calm'),
        w('上面铺满落叶', 'covered in fallen leaves', 1.7, 'calm'),
        w('后面传来铃声', 'with bells ringing behind it', 1.0, 'spell'),
        w('它会自己移动', 'and it could move by itself', 0.3, 'spell'),
        w('旁边站着青蛙王子', 'with a frog prince beside it', -0.6, 'spell'),
      ] },
      magic: { step: 1, words: [
        w('外壳裂开了', 'and its shell cracked open', 2.8, 'spell'),
        w('摸起来暖暖的', 'and it felt warm', 2.2, 'calm'),
        w('闪着蓝光', 'flashing blue light', 1.6, 'spell'),
        w('滚进了草丛', 'and it rolled into the grass', 1.0, 'calm'),
        w('咕咕叫了一声', 'and it gave a tiny coo', 0.4, 'spell'),
        w('飞上了天', 'and it flew into the sky', -0.7, 'spell'),
      ] },
      calm: { step: 2, words: [
        w('小狐狸', 'The little fox', 3.0, 'gentle'),
        w('猫头鹰', 'The owl', 2.2, 'gentle'),
        w('一只小兔子', 'A little rabbit', 1.7, 'gentle'),
        w('萤火虫们', 'The fireflies', 1.0, 'gentle'),
        w('一位树精灵', 'A tree spirit', 0.3, 'wonder'),
        w('一条小龙', 'A baby dragon', -0.8, 'wonder'),
      ] },
      spell: { step: 2, words: [
        w('小狐狸', 'The little fox', 2.7, 'gentle'),
        w('一位树精灵', 'A tree spirit', 2.1, 'wonder'),
        w('一只魔法猫', 'A magic cat', 1.4, 'wonder'),
        w('猫头鹰', 'The owl', 1.0, 'gentle'),
        w('一条小龙', 'A baby dragon', 0.5, 'wonder'),
        w('一朵云', 'A cloud', -0.9, 'wonder'),
      ] },
      gentle: { step: 3, words: [
        w('悄悄地走近', 'tiptoed closer', 3.0),
        w('好奇地闻了闻', 'sniffed curiously', 2.4),
        w('开心地跳起来', 'jumped for joy', 1.8),
        w('轻轻唱起歌', 'sang a soft song', 1.0),
        w('许了个愿望', 'made a wish', 0.4),
        w('跳起了霹雳舞', 'broke into a breakdance', -1.0),
      ] },
      wonder: { step: 3, words: [
        w('挥了挥魔法棒', 'waved a magic wand', 2.7),
        w('撒下一片星光', 'sprinkled starlight', 2.2),
        w('笑着眨眨眼', 'smiled and winked', 1.7),
        w('打了个哈欠', 'gave a big yawn', 1.0),
        w('送来一顶帽子', 'brought a hat', 0.3),
        w('变成了饼干', 'turned into a cookie', -0.9),
      ] },
    },
  },
  detective: {
    id: 'detective',
    icon: '🐱',
    name: { zh: '侦探小猫', en: 'Detective Cat' },
    prompt: { zh: '侦探小猫推开门，看见地上有', en: 'Detective Cat opened the door and saw' },
    root: 'root',
    tables: {
      root: { step: 0, words: [
        w('一串脚印', 'a trail of footprints', 3.0, 'clue'),
        w('一根羽毛', 'a feather', 2.3, 'clue'),
        w('一张纸条', 'a note', 1.8, 'clue'),
        w('打翻的牛奶', 'spilled milk', 1.2, 'mess'),
        w('一地饼干屑', 'cookie crumbs', 0.5, 'mess'),
        w('穿雨靴的老鼠', 'a mouse in rain boots', -0.8, 'odd'),
      ] },
      clue: { step: 1, words: [
        w('一直通向窗台', 'leading to the window', 3.0, 'chase'),
        w('上面沾着泥巴', 'with mud on it', 2.2, 'think'),
        w('旁边还有猫毛', 'with cat hair nearby', 1.6, 'think'),
        w('闻起来像鱼', 'that smelled like fish', 1.0, 'think'),
        w('还在微微发光', 'still faintly glowing', 0.3, 'chase'),
        w('被画成了笑脸', 'drawn like a smiley face', -0.8, 'think'),
      ] },
      mess: { step: 1, words: [
        w('一直流到厨房', 'running all the way to the kitchen', 2.9, 'chase'),
        w('旁边有小爪印', 'with tiny paw prints beside it', 2.3, 'think'),
        w('还是温热的', 'still warm', 1.5, 'think'),
        w('摆成了箭头', 'shaped like an arrow', 0.9, 'think'),
        w('闪着银光', 'shining silver', 0.3, 'chase'),
        w('正在唱歌', 'and it was singing', -0.9, 'chase'),
      ] },
      odd: { step: 1, words: [
        w('它正在搬奶酪', 'carrying a piece of cheese', 2.8, 'chase'),
        w('它吓得发抖', 'shaking with fear', 2.1, 'think'),
        w('它想偷偷溜走', 'trying to sneak away', 1.6, 'chase'),
        w('它在打电话', 'talking on a phone', 0.9, 'think'),
        w('它举着放大镜', 'holding a magnifying glass', 0.3, 'think'),
        w('它在弹钢琴', 'playing the piano', -0.9, 'chase'),
      ] },
      think: { step: 2, words: [
        w('侦探小猫', 'Detective Cat', 3.0, 'solve'),
        w('助手小狗', 'The helper puppy', 2.1, 'solve'),
        w('老奶奶', 'Grandma', 1.5, 'solve'),
        w('一只鹦鹉', 'A parrot', 0.9, 'twist'),
        w('门口的雪人', 'The snowman by the door', 0.2, 'twist'),
        w('窗外的月亮', 'The moon outside', -0.6, 'twist'),
      ] },
      chase: { step: 2, words: [
        w('侦探小猫', 'Detective Cat', 2.9, 'solve'),
        w('助手小狗', 'The helper puppy', 2.2, 'solve'),
        w('一只胖老鼠', 'A chubby mouse', 1.6, 'twist'),
        w('邻居家的鹅', "The neighbor's goose", 0.9, 'twist'),
        w('一阵风', 'A gust of wind', 0.3, 'twist'),
        w('一个机器人', 'A robot', -0.7, 'twist'),
      ] },
      solve: { step: 3, words: [
        w('掏出了放大镜', 'took out a magnifying glass', 3.0),
        w('悄悄跟了上去', 'quietly followed the trail', 2.4),
        w('写下了线索', 'wrote down the clue', 1.9),
        w('找到了真相', 'found the truth', 1.1),
        w('喵地叫了一声', 'let out a meow', 0.4),
        w('请大家吃蛋糕', 'served everyone cake', -0.9),
      ] },
      twist: { step: 3, words: [
        w('突然开口说话', 'suddenly spoke up', 2.6),
        w('飞快地跑走了', 'dashed away', 2.2),
        w('留下一枚纽扣', 'left behind a button', 1.7),
        w('咯咯地笑了', 'giggled', 1.0),
        w('眨了眨眼睛', 'winked', 0.4),
        w('跳进了鱼缸', 'jumped into the fish bowl', -0.9),
      ] },
    },
  },
};

export const SCENARIO_IDS = Object.keys(SCENARIOS);
// punctuation placed before the word of each step; the sentence closes with END
const JOIN = [
  { zh: '', en: ' ' },
  { zh: '，', en: ', ' },
  { zh: '。', en: '. ' },
  { zh: '', en: ' ' },
];
const END = { zh: '。', en: '.' };

export const isScenario = (id) => typeof id === 'string' && Object.prototype.hasOwnProperty.call(SCENARIOS, id);
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

// ------------------------------------------------------------ parameters
export function snapTemperature(raw) {
  const v = Number(raw);
  if (!Number.isFinite(v)) return null;
  const c = Math.min(T_MAX, Math.max(T_MIN, v));
  return Math.round(c * 10) / 10;
}
export function snapK(raw) {
  const v = Number(raw);
  if (!Number.isFinite(v)) return null;
  return Math.min(K_MAX, Math.max(K_MIN, Math.round(v)));
}

// ------------------------------------------------------------ softmax / top-k / entropy
// p_i = exp(z_i / T) / Σ_j exp(z_j / T); subtract max(z)/T first so exp never overflows.
export function softmax(logits, T = 1) {
  if (!Array.isArray(logits) || !logits.length || !logits.every(isNum)) throw new RangeError('logits must be finite numbers');
  if (!isNum(T) || T <= 0) throw new RangeError('temperature must be > 0');
  const scaled = logits.map((z) => z / T);
  const m = Math.max(...scaled);
  const e = scaled.map((s) => Math.exp(s - m));
  const sum = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / sum);
}

// Indices of the K largest logits (ties keep the earlier index).
export function topKIndices(logits, K) {
  const k = Math.min(logits.length, Math.max(1, Math.floor(K)));
  return logits
    .map((z, i) => ({ z, i }))
    .sort((a, b) => (b.z - a.z) || (a.i - b.i))
    .slice(0, k)
    .map((o) => o.i)
    .sort((a, b) => a - b);
}

// Zero out everything outside the top K and renormalise the survivors so they sum to 1.
export function applyTopK(probs, logits, K) {
  const keep = new Set(topKIndices(logits, K));
  const kept = probs.map((p, i) => (keep.has(i) ? p : 0));
  const sum = kept.reduce((a, b) => a + b, 0);
  return kept.map((p) => (sum > 0 ? p / sum : 0));
}

// Shannon entropy in bits over the non-zero entries.
export function entropy(probs) {
  let h = 0;
  for (const p of probs) if (p > 0) h -= p * Math.log2(p);
  return Math.max(0, h);
}

export function distribution(logits, { T = DEFAULTS.T, K = K_MAX } = {}) {
  const raw = softmax(logits, T);
  const probs = applyTopK(raw, logits, K);
  const kept = probs.map((p) => p > 0);
  const H = entropy(probs);
  let top = 0;
  for (let i = 1; i < probs.length; i += 1) if (probs[i] > probs[top]) top = i;
  return {
    T, K,
    raw,
    probs,
    kept,
    entropy: H,
    // 2^H: "how many equally likely words this spread feels like"
    effective: Math.pow(2, H),
    top,
    topProb: probs[top],
    keptCount: kept.filter(Boolean).length,
  };
}

// ------------------------------------------------------------ sampling
// rng() must return [0, 1). Walk the cumulative distribution; zero-probability words can never win.
export function sampleIndex(probs, rng = Math.random) {
  const r = Number(rng());
  const u = Number.isFinite(r) ? Math.min(Math.max(r, 0), 1 - 1e-12) : 0;
  let acc = 0;
  let last = -1;
  for (let i = 0; i < probs.length; i += 1) {
    if (!(probs[i] > 0)) continue;
    last = i;
    acc += probs[i];
    if (u < acc) return i;
  }
  return last;
}
export function greedyIndex(probs) {
  let best = 0;
  for (let i = 1; i < probs.length; i += 1) if (probs[i] > probs[best]) best = i;
  return best;
}

// deterministic PRNG for tests and replays (mulberry32)
export function seededRandom(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------------ story (context path)
export function createStory(scenario = DEFAULTS.scenario) {
  if (!isScenario(scenario)) throw new RangeError('unknown scenario ' + scenario);
  return { scenario, path: [], trace: [] };
}

export function tableIdAt(story, depth = story.path.length) {
  const sc = SCENARIOS[story.scenario];
  let id = sc.root;
  for (let d = 0; d < depth; d += 1) {
    const word = sc.tables[id].words[story.path[d]];
    id = word.next;
  }
  return id;
}

export function currentTable(story) {
  if (isComplete(story)) return null;
  const id = tableIdAt(story);
  return { id, ...SCENARIOS[story.scenario].tables[id] };
}

export const isComplete = (story) => story.path.length >= STEPS;
export const logitsOf = (table) => table.words.map((x) => x.logit);

// Pick candidate index and move one step forward. Returns a NEW story (old one untouched).
export function advance(story, index, dist) {
  const table = currentTable(story);
  if (!table) return { ok: false, reason: 'complete', story };
  if (!Number.isInteger(index) || index < 0 || index >= table.words.length) return { ok: false, reason: 'index', story };
  if (dist && !(dist.probs[index] > 0)) return { ok: false, reason: 'truncated', story };
  const entry = dist
    ? { index, prob: dist.probs[index], entropy: dist.entropy, T: dist.T, K: dist.K }
    : { index, prob: null, entropy: null, T: null, K: null };
  return { ok: true, story: { scenario: story.scenario, path: [...story.path, index], trace: [...story.trace, entry] } };
}

export function back(story) {
  if (!story.path.length) return { ok: false, story };
  return { ok: true, story: { scenario: story.scenario, path: story.path.slice(0, -1), trace: story.trace.slice(0, -1) } };
}

export function chosenWords(story) {
  const sc = SCENARIOS[story.scenario];
  const out = [];
  for (let d = 0; d < story.path.length; d += 1) out.push(sc.tables[tableIdAt(story, d)].words[story.path[d]]);
  return out;
}

export function sentence(story, lang = 'zh') {
  const L = lang === 'en' ? 'en' : 'zh';
  let s = SCENARIOS[story.scenario].prompt[L];
  chosenWords(story).forEach((word, d) => { s += JOIN[d][L] + word[L]; });
  if (isComplete(story)) s += END[L];
  return s;
}

// Validate a stored path; anything broken falls back to an empty story.
export function restoreStory(raw) {
  if (!raw || typeof raw !== 'object' || !isScenario(raw.scenario) || !Array.isArray(raw.path)) return null;
  let story = createStory(raw.scenario);
  for (const idx of raw.path.slice(0, STEPS)) {
    const res = advance(story, idx);
    if (!res.ok) return createStory(raw.scenario);
    story = res.story;
  }
  return story;
}

// ------------------------------------------------------------ ghost snapshot comparison
export function takeSnapshot(story, { T, K }) {
  const table = currentTable(story);
  if (!table) return null;
  const d = distribution(logitsOf(table), { T, K });
  return { scenario: story.scenario, path: [...story.path], table: table.id, T, K, probs: d.probs, entropy: d.entropy, topProb: d.topProb, top: d.top };
}

export function compareSnapshot(snap, story, { T, K }) {
  if (!snap) return { ok: false, reason: 'none' };
  const table = currentTable(story);
  if (!table || snap.scenario !== story.scenario || snap.path.join(',') !== story.path.join(',')) return { ok: false, reason: 'context' };
  const d = distribution(logitsOf(table), { T, K });
  const deltas = d.probs.map((p, i) => ({ index: i, from: snap.probs[i], to: p, delta: p - snap.probs[i] }));
  const dEntropy = d.entropy - snap.entropy;
  const maxShift = Math.max(...deltas.map((x) => Math.abs(x.delta)));
  let trend = 'same';
  if (maxShift > 0.005 || Math.abs(dEntropy) > 0.01) trend = dEntropy > 0.01 ? 'flatter' : dEntropy < -0.01 ? 'sharper' : 'reshuffled';
  // "peak shaving, valley filling": the leader loses share while the weakest kept word gains
  const leader = snap.top;
  return {
    ok: true,
    same: trend === 'same',
    trend,
    deltas,
    entropyFrom: snap.entropy,
    entropyTo: d.entropy,
    dEntropy,
    leader,
    leaderFrom: snap.probs[leader],
    leaderTo: d.probs[leader],
    from: { T: snap.T, K: snap.K },
    to: { T, K },
  };
}

// ------------------------------------------------------------ notebook
const r2 = (v) => Math.round(v * 100) / 100;
export function makeRecord(story, { T, K }) {
  const complete = isComplete(story);
  let H;
  if (complete) {
    const hs = story.trace.map((x) => x.entropy).filter(isNum);
    H = hs.length ? hs.reduce((a, b) => a + b, 0) / hs.length : 0;
  } else {
    H = distribution(logitsOf(currentTable(story)), { T, K }).entropy;
  }
  return {
    scenario: story.scenario,
    path: [...story.path],
    T: snapTemperature(T),
    K: snapK(K),
    entropy: r2(H),
    kind: complete ? 'sentence' : 'dist',
    sentence: { zh: sentence(story, 'zh'), en: sentence(story, 'en') },
  };
}
export const recordKey = (r) => [r.scenario, r.path.join('.'), r.T.toFixed(1), r.K].join('|');

export function addRecord(records, rec) {
  if (!rec || !isScenario(rec.scenario)) return { ok: false, reason: 'invalid', records };
  const key = recordKey(rec);
  if (records.some((r) => recordKey(r) === key)) return { ok: false, reason: 'duplicate', records };
  const next = [...records, rec];
  while (next.length > MAX_RECORDS) next.shift();
  return { ok: true, records: next };
}

// Rebuild from localStorage: drop anything malformed, re-derive sentences from the path, dedupe, cap.
export function restoreRecords(raw) {
  if (!Array.isArray(raw)) return [];
  let out = [];
  for (const r of raw) {
    if (!r || typeof r !== 'object' || !isScenario(r.scenario) || !Array.isArray(r.path)) continue;
    const T = snapTemperature(r.T);
    const K = snapK(r.K);
    if (T === null || K === null || r.path.length > STEPS) continue;
    let story = createStory(r.scenario);
    let bad = false;
    for (const idx of r.path) {
      const res = advance(story, idx);
      if (!res.ok) { bad = true; break; }
      story = res.story;
    }
    if (bad) continue;
    const entropyOk = isNum(r.entropy) && r.entropy >= 0 && r.entropy <= Math.log2(CANDIDATES) + 1e-9;
    const rec = {
      scenario: r.scenario,
      path: [...story.path],
      T,
      K,
      entropy: entropyOk ? r2(r.entropy) : r2(isComplete(story) ? 0 : distribution(logitsOf(currentTable(story)), { T, K }).entropy),
      kind: isComplete(story) ? 'sentence' : 'dist',
      sentence: { zh: sentence(story, 'zh'), en: sentence(story, 'en') },
    };
    const res = addRecord(out, rec);
    if (res.ok) out = res.records;
  }
  return out;
}

export const goalReached = (records) => records.length >= GOAL_RECORDS;

// ------------------------------------------------------------ formatting
export function fmtPct(p) {
  if (!(p > 0)) return '0%';
  const v = p * 100;
  if (v >= 99.95) return '100%';
  if (v >= 10) return Math.round(v) + '%';
  if (v >= 1) return (Math.round(v * 10) / 10) + '%';
  return '<1%';
}
export const fmtBits = (h) => (Math.round(h * 100) / 100).toFixed(2);
export const fmtNum = (v, d = 1) => {
  const s = (Math.round(v * 10 ** d) / 10 ** d).toFixed(d);
  return s.replace('-', '−');
};
