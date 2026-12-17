import assert from 'node:assert/strict';
import test from 'node:test';

import {
  CANDIDATES,
  DEFAULTS,
  GOAL_RECORDS,
  K_MAX,
  MAX_RECORDS,
  SCENARIOS,
  SCENARIO_IDS,
  STEPS,
  T_MAX,
  T_MIN,
  addRecord,
  advance,
  applyTopK,
  back,
  chosenWords,
  compareSnapshot,
  createStory,
  currentTable,
  distribution,
  entropy,
  fmtPct,
  goalReached,
  greedyIndex,
  isComplete,
  logitsOf,
  makeRecord,
  restoreRecords,
  restoreStory,
  sampleIndex,
  seededRandom,
  sentence,
  snapK,
  snapTemperature,
  softmax,
  takeSnapshot,
  topKIndices,
} from '../../src/llm-next-word-lab/model.mjs';

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, a + ' ≉ ' + b);
const sum = (xs) => xs.reduce((s, x) => s + x, 0);
const LOGITS = [3.0, 2.4, 1.7, 1.0, 0.5, -0.8];

function walk(scenario, picks, opts = { T: 1, K: 6 }) {
  let s = createStory(scenario);
  for (const i of picks) {
    const d = distribution(logitsOf(currentTable(s)), opts);
    const res = advance(s, i, d);
    assert.equal(res.ok, true);
    s = res.story;
  }
  return s;
}

test('three bilingual scenarios, each step a 6-word table reachable through valid branches', () => {
  assert.deepEqual(SCENARIO_IDS, ['space', 'forest', 'detective']);
  for (const id of SCENARIO_IDS) {
    const sc = SCENARIOS[id];
    assert.ok(sc.name.zh && sc.name.en && sc.prompt.zh && sc.prompt.en && sc.icon);
    const seen = new Set();
    const visit = (tableId, depth) => {
      const table = sc.tables[tableId];
      assert.ok(table, id + ' missing table ' + tableId);
      assert.equal(table.step, depth, id + '.' + tableId + ' step');
      assert.equal(table.words.length, CANDIDATES);
      seen.add(tableId);
      for (const w of table.words) {
        assert.ok(w.zh && w.en && Number.isFinite(w.logit));
        if (depth < STEPS - 1) visit(w.next, depth + 1);
        else assert.equal(w.next, undefined);
      }
      // a sure-fire favourite and a wild long shot in every table
      const ls = logitsOf(table);
      assert.ok(Math.max(...ls) >= 2.5 && Math.min(...ls) <= 0);
    };
    visit(sc.root, 0);
    assert.equal(seen.size, Object.keys(sc.tables).length, id + ': every table is reachable');
  }
});

test('softmax sums to 1, keeps the order, and is shift-invariant (numerically stable)', () => {
  for (const T of [0.1, 0.5, 1, 1.7, 2]) {
    const p = softmax(LOGITS, T);
    close(sum(p), 1);
    for (let i = 1; i < p.length; i += 1) assert.ok(p[i - 1] > p[i]);
    const shifted = softmax(LOGITS.map((z) => z + 1000), T);
    shifted.forEach((v, i) => close(v, p[i], 1e-12));
  }
  // huge logits do not overflow to NaN
  const big = softmax([1000, 999, 0], 0.1);
  assert.ok(big.every(Number.isFinite));
  close(sum(big), 1);
  // T = 1 matches the textbook formula exactly
  const e = LOGITS.map(Math.exp);
  softmax(LOGITS, 1).forEach((v, i) => close(v, e[i] / sum(e), 1e-12));
  assert.throws(() => softmax(LOGITS, 0), RangeError);
  assert.throws(() => softmax(LOGITS, -1), RangeError);
  assert.throws(() => softmax([1, NaN], 1), RangeError);
  assert.throws(() => softmax([], 1), RangeError);
});

test('raising the temperature shaves the peak, fills the valley and raises entropy monotonically', () => {
  let prev = null;
  for (let k = 1; k <= 20; k += 1) {
    const T = k / 10;
    const d = distribution(LOGITS, { T, K: 6 });
    if (prev) {
      assert.ok(d.probs[0] < prev.probs[0], 'leader shrinks at T=' + T);
      assert.ok(d.probs[5] > prev.probs[5], 'long shot grows at T=' + T);
      assert.ok(d.entropy > prev.entropy, 'entropy rises at T=' + T);
    }
    prev = d;
  }
  // near-greedy at the bottom of the slider, near-uniform direction at the top
  assert.ok(distribution(LOGITS, { T: T_MIN, K: 6 }).topProb > 0.99);
  assert.ok(distribution(LOGITS, { T: T_MAX, K: 6 }).topProb < 0.4);
  // equal logits stay uniform at any temperature
  for (const T of [0.1, 2]) softmax([1, 1, 1], T).forEach((v) => close(v, 1 / 3));
});

test('Top-K keeps only the K best words and renormalises them', () => {
  assert.deepEqual(topKIndices(LOGITS, 3), [0, 1, 2]);
  assert.deepEqual(topKIndices([0, 5, 1, 5], 2), [1, 3]);
  assert.deepEqual(topKIndices([1, 1, 1], 2), [0, 1], 'ties keep the earlier word');
  const raw = softmax(LOGITS, 1);
  const cut = applyTopK(raw, LOGITS, 3);
  close(sum(cut), 1);
  assert.deepEqual(cut.slice(3), [0, 0, 0]);
  const keptMass = raw[0] + raw[1] + raw[2];
  for (let i = 0; i < 3; i += 1) close(cut[i], raw[i] / keptMass);
  // ratios between survivors are unchanged
  close(cut[0] / cut[1], raw[0] / raw[1]);
  const d1 = distribution(LOGITS, { T: 2, K: 1 });
  assert.deepEqual(d1.probs, [1, 0, 0, 0, 0, 0]);
  assert.equal(d1.entropy, 0);
  assert.equal(d1.keptCount, 1);
  // K outside the range is clamped rather than breaking
  assert.equal(distribution(LOGITS, { T: 1, K: 99 }).keptCount, 6);
  assert.equal(distribution(LOGITS, { T: 1, K: 0 }).keptCount, 1);
});

test('entropy in bits: 0 for certainty, log2 n for n equal words, 2^H as effective choices', () => {
  assert.equal(entropy([1, 0, 0]), 0);
  close(entropy([0.5, 0.5]), 1);
  close(entropy(Array(6).fill(1 / 6)), Math.log2(6), 1e-12);
  close(entropy([0.25, 0.25, 0.25, 0.25, 0, 0]), 2);
  const d = distribution(LOGITS, { T: 1, K: 4 });
  close(d.effective, 2 ** d.entropy);
  assert.ok(d.entropy <= Math.log2(4) + 1e-12, 'never more spread than the kept words allow');
});

test('sampling follows the real distribution; truncated words can never win; greedy picks the leader', () => {
  const d = distribution(LOGITS, { T: 1, K: 3 });
  // the cumulative walk: u just below / above the first boundary
  assert.equal(sampleIndex(d.probs, () => 0), 0);
  assert.equal(sampleIndex(d.probs, () => d.probs[0] - 1e-9), 0);
  assert.equal(sampleIndex(d.probs, () => d.probs[0] + 1e-9), 1);
  assert.equal(sampleIndex(d.probs, () => 0.999999999), 2);
  assert.equal(sampleIndex(d.probs, () => 1), 2, 'rng() = 1 still lands on a kept word');
  assert.equal(sampleIndex(d.probs, () => NaN), 0);
  const rng = seededRandom(7);
  const counts = Array(6).fill(0);
  const n = 20000;
  for (let k = 0; k < n; k += 1) counts[sampleIndex(d.probs, rng)] += 1;
  assert.deepEqual(counts.slice(3), [0, 0, 0]);
  for (let i = 0; i < 3; i += 1) assert.ok(Math.abs(counts[i] / n - d.probs[i]) < 0.015, 'freq ' + i);
  assert.equal(greedyIndex(d.probs), 0);
  // low temperature behaves (almost) greedily
  const cold = distribution(LOGITS, { T: 0.1, K: 6 });
  const r2 = seededRandom(3);
  let hits = 0;
  for (let k = 0; k < 500; k += 1) if (sampleIndex(cold.probs, r2) === 0) hits += 1;
  assert.ok(hits >= 495);
  // the same seed replays the same choices
  const a = seededRandom(42); const b = seededRandom(42);
  for (let k = 0; k < 10; k += 1) assert.equal(a(), b());
});

test('the context path picks the next table: different first words change every later probability', () => {
  const moon = walk('space', [0]);
  const sky = walk('space', [2]);
  assert.equal(currentTable(moon).id, 'rock');
  assert.equal(currentTable(sky).id, 'sky');
  assert.notDeepEqual(logitsOf(currentTable(moon)), logitsOf(currentTable(sky)));
  // same word, different context → different probability
  const calm = walk('forest', [0, 0]);
  const spell = walk('forest', [0, 3]);
  const foxCalm = distribution(logitsOf(currentTable(calm)), { T: 1, K: 6 }).probs[0];
  const foxSpell = distribution(logitsOf(currentTable(spell)), { T: 1, K: 6 }).probs[0];
  assert.equal(currentTable(calm).words[0].zh, currentTable(spell).words[0].zh);
  assert.notEqual(foxCalm, foxSpell);
});

test('four steps complete a bilingual sentence; back and reset recover; illegal moves are refused', () => {
  const full = walk('detective', [1, 0, 0, 2]);
  assert.equal(isComplete(full), true);
  assert.equal(currentTable(full), null);
  assert.equal(sentence(full, 'zh'), '侦探小猫推开门，看见地上有一根羽毛，一直通向窗台。侦探小猫写下了线索。');
  assert.equal(sentence(full, 'en'), 'Detective Cat opened the door and saw a feather, leading to the window. Detective Cat wrote down the clue.');
  assert.equal(full.trace.length, 4);
  for (const st of full.trace) assert.ok(st.prob > 0 && st.entropy > 0);
  assert.equal(advance(full, 0).reason, 'complete');
  const start = createStory('space');
  assert.equal(advance(start, 6).reason, 'index');
  assert.equal(advance(start, -1).reason, 'index');
  assert.equal(advance(start, 1.5).reason, 'index');
  const cutDist = distribution(logitsOf(currentTable(start)), { T: 1, K: 2 });
  assert.equal(advance(start, 5, cutDist).reason, 'truncated');
  assert.equal(start.path.length, 0, 'refused moves leave the story untouched');
  const b = back(full);
  assert.equal(b.ok, true);
  assert.equal(b.story.path.length, 3);
  assert.equal(full.path.length, 4, 'back returns a new story');
  assert.equal(back(start).ok, false);
  assert.equal(sentence(walk('space', [0]), 'en'), 'The little rocket flew to the Moon');
  assert.deepEqual(chosenWords(walk('space', [5])).map((w) => w.zh), ['冰淇淋星球']);
  assert.throws(() => createStory('ocean'), RangeError);
});

test('restoreStory validates saved paths and recovers from garbage', () => {
  assert.deepEqual(restoreStory({ scenario: 'forest', path: [0, 1] }).path, [0, 1]);
  assert.deepEqual(restoreStory({ scenario: 'forest', path: [0, 9] }).path, []);
  assert.equal(restoreStory({ scenario: 'mars', path: [] }), null);
  assert.equal(restoreStory('junk'), null);
  assert.equal(restoreStory(null), null);
  assert.equal(restoreStory({ scenario: 'space', path: [0, 0, 0, 0, 0, 0] }).path.length, STEPS);
});

test('ghost snapshot reports per-word change, entropy change and the trend direction', () => {
  const s = createStory('space');
  const ghost = takeSnapshot(s, { T: 0.3, K: 6 });
  const same = compareSnapshot(ghost, s, { T: 0.3, K: 6 });
  assert.equal(same.ok, true);
  assert.equal(same.same, true);
  const hot = compareSnapshot(ghost, s, { T: 1.8, K: 6 });
  assert.equal(hot.trend, 'flatter');
  assert.ok(hot.dEntropy > 0);
  assert.ok(hot.leaderTo < hot.leaderFrom);
  assert.ok(hot.deltas[5].delta > 0 && hot.deltas[0].delta < 0);
  close(sum(hot.deltas.map((d) => d.delta)), 0, 1e-12);
  const hotGhost = takeSnapshot(s, { T: 1.8, K: 6 });
  const cold = compareSnapshot(hotGhost, s, { T: 0.3, K: 6 });
  assert.equal(cold.trend, 'sharper');
  const narrower = compareSnapshot(takeSnapshot(s, { T: 1, K: 6 }), s, { T: 1, K: 2 });
  assert.equal(narrower.trend, 'sharper');
  assert.equal(narrower.deltas[4].to, 0);
  // a ghost from another context is not compared
  assert.equal(compareSnapshot(ghost, walk('space', [0]), { T: 1, K: 6 }).reason, 'context');
  assert.equal(compareSnapshot(ghost, createStory('forest'), { T: 1, K: 6 }).reason, 'context');
  assert.equal(compareSnapshot(null, s, { T: 1, K: 6 }).reason, 'none');
  assert.equal(takeSnapshot(walk('space', [0, 0, 0, 0]), { T: 1, K: 6 }), null);
});

test('notebook dedupes, caps, closes the loop at 3 and survives dirty localStorage', () => {
  let recs = [];
  const opts = { T: 0.3, K: 6 };
  const full = walk('space', [0, 0, 0, 0], opts);
  const r1 = makeRecord(full, opts);
  assert.equal(r1.kind, 'sentence');
  assert.equal(r1.sentence.zh, '小火箭飞向月球，轻轻降落。宇航员记下了数据。');
  assert.ok(r1.entropy >= 0 && r1.entropy <= Math.log2(6));
  let res = addRecord(recs, r1);
  assert.equal(res.ok, true);
  recs = res.records;
  res = addRecord(recs, makeRecord(full, opts));
  assert.equal(res.reason, 'duplicate');
  assert.equal(res.records.length, 1);
  // same sentence at another temperature is a different experiment
  recs = addRecord(recs, makeRecord(full, { T: 1.8, K: 6 })).records;
  assert.equal(goalReached(recs), false);
  const half = makeRecord(createStory('forest'), { T: 1.2, K: 3 });
  assert.equal(half.kind, 'dist');
  close(half.entropy, Math.round(distribution(logitsOf(currentTable(createStory('forest'))), { T: 1.2, K: 3 }).entropy * 100) / 100);
  recs = addRecord(recs, half).records;
  assert.equal(recs.length, GOAL_RECORDS);
  assert.equal(goalReached(recs), true);
  // cap keeps the newest
  let many = [];
  for (let k = 1; k <= 12; k += 1) many = addRecord(many, makeRecord(createStory('space'), { T: k / 10, K: 6 })).records;
  assert.equal(many.length, MAX_RECORDS);
  assert.equal(many.at(-1).T, 1.2);
  assert.equal(addRecord(many, { scenario: 'nope' }).reason, 'invalid');
  // dirty storage: junk dropped, values snapped, sentences re-derived, duplicates merged
  const restored = restoreRecords([
    null, 7, 'x', { scenario: 'ocean', path: [] },
    { scenario: 'space', path: [0, 0, 0, 0], T: 0.3, K: 6, entropy: 0.5, sentence: { zh: '被篡改的句子' } },
    { scenario: 'space', path: [0, 0, 0, 0], T: 0.31, K: 6.2, entropy: 0.5 },
    { scenario: 'space', path: [0, 9], T: 1, K: 6 },
    { scenario: 'forest', path: [1], T: 'hot', K: 6 },
    { scenario: 'forest', path: [1], T: 9, K: -4, entropy: 99 },
  ]);
  assert.equal(restored.length, 2);
  assert.equal(restored[0].sentence.zh, '小火箭飞向月球，轻轻降落。宇航员记下了数据。');
  assert.equal(restored[1].T, T_MAX);
  assert.equal(restored[1].K, 1);
  assert.ok(restored[1].entropy >= 0 && restored[1].entropy <= Math.log2(6));
  assert.deepEqual(restoreRecords('{"bad json'), []);
  assert.deepEqual(restoreRecords(undefined), []);
});

test('slider snapping and formatting stay inside the documented ranges', () => {
  assert.equal(snapTemperature(0), T_MIN);
  assert.equal(snapTemperature(5), T_MAX);
  assert.equal(snapTemperature('0.84'), 0.8);
  assert.equal(snapTemperature('abc'), null);
  assert.equal(snapK(0), 1);
  assert.equal(snapK(9), K_MAX);
  assert.equal(snapK(2.6), 3);
  assert.equal(snapK(undefined), null);
  assert.deepEqual(Object.keys(DEFAULTS), ['scenario', 'T', 'K']);
  assert.equal(fmtPct(0), '0%');
  assert.equal(fmtPct(0.5531), '55%');
  assert.equal(fmtPct(0.046), '4.6%');
  assert.equal(fmtPct(0.004), '<1%');
  assert.equal(fmtPct(0.99999), '100%');
});
