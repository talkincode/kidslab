import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LEVELS,
  createGame,
  blueprintFor,
  zonesFor,
  currentQuestion,
  selectZone,
  answer,
  demolishFloor,
  nextHint,
  xrayLines,
  distributiveText,
  normalizeSandbox,
  updateSandbox,
  demolitionLog,
} from '../../src/grid-tower/model.mjs';

test('original blueprints keep their zones and answer choices', () => {
  assert.deepEqual(zonesFor(LEVELS[0]).map((z) => z.value), [60, 18]);
  assert.deepEqual(zonesFor(LEVELS[1]).map((z) => z.value), [200, 30, 80, 12]);
  assert.equal(zonesFor(LEVELS[1]).reduce((s, z) => s + z.value, 0), 322);
  assert.deepEqual(LEVELS[1].answers.total, [312, 322, 332, 342]);
  assert.equal(LEVELS[2].total / LEVELS[2].per, LEVELS[2].floors);
  assert.deepEqual(zonesFor(LEVELS[2]), []);
});

test('warm-up: wrong answers report direction, zones build, then total completes', () => {
  let g = createGame(0);
  assert.equal(currentQuestion(g).kind, 'none');
  g = selectZone(g, '0-0');
  const q = currentQuestion(g);
  assert.equal(q.kind, 'zone');
  assert.equal(q.expected, 60);
  assert.deepEqual([...q.choices].sort((a, b) => a - b), [16, 50, 60, 70]);
  let w = answer(g, 50);
  assert.equal(w.feedback.dir, 'low');
  assert.equal(w.built.length, 0);
  assert.equal(answer(g, 70).feedback.dir, 'high');
  g = answer(g, 60);
  assert.deepEqual(g.built, ['0-0']);
  assert.equal(selectZone(g, '0-0'), g, 'built zone cannot be reselected');
  g = selectZone(g, '0-1');
  g = answer(g, 18);
  assert.equal(g.askingTotal, true);
  const tq = currentQuestion(g);
  assert.equal(tq.kind, 'total');
  assert.equal(tq.expected, 78);
  g = answer(g, 78);
  assert.equal(g.completed, true);
  assert.equal(currentQuestion(g).kind, 'none');
});

test('skyscraper completes four zones and total 322', () => {
  let g = createGame(1);
  for (const [id, v] of [['0-0', 200], ['0-1', 30], ['1-0', 80], ['1-1', 12]]) {
    g = selectZone(g, id);
    g = answer(g, v);
  }
  assert.equal(g.askingTotal, true);
  g = answer(g, 322);
  assert.equal(g.completed, true);
  const x = xrayLines(g);
  assert.deepEqual(x.lines.map((l) => l.value), [12, 80, 30, 200]);
  assert.deepEqual(x.lines.map((l) => l.shift), [0, 0, 1, 1]);
  assert.equal(distributiveText(g), '23 × 14 = 20 × 10 + 3 × 10 + 20 × 4 + 3 × 4 = 200 + 30 + 80 + 12 = 322');
});

test('demolition: repeated subtraction and buzzing in the floor count', () => {
  let g = createGame(2);
  assert.equal(currentQuestion(g).kind, 'floors');
  g = demolishFloor(g);
  assert.equal(g.feedback.left, 288);
  g = demolishFloor(g);
  assert.equal(g.feedback.left, 264);
  assert.equal(answer(g, 24).feedback.dir, 'high');
  const log = demolitionLog(g);
  assert.equal(log.length, 14);
  assert.equal(log[13].left, 0);
  for (let i = 0; i < 11; i += 1) g = demolishFloor(g);
  assert.equal(g.demolished, 13);
  assert.equal(g.feedback.type, 'demolishDone');
  assert.equal(demolishFloor(g), g);
  g = answer(g, 13);
  assert.equal(g.completed, true);
  assert.equal(xrayLines(g).division, true);
});

test('progressive hints get more specific and select a zone when none is selected', () => {
  let g = createGame(0);
  let r = nextHint(g);
  assert.equal(r.game.selected, '0-0');
  assert.equal(r.hint.level, 1);
  r = nextHint(r.game);
  assert.equal(r.hint.level, 2);
  r = nextHint(r.game);
  assert.equal(r.hint.level, 3);
  assert.equal(r.hint.value, 60);
  assert.equal(nextHint(r.game).hint.level, 3);
  let d = nextHint(createGame(2));
  assert.equal(d.hint.key, 'hintDiv1');
});

test('sandbox normalizes dimensions and splits, supports four zones', () => {
  assert.deepEqual(normalizeSandbox({ a: 99, b: 0 }), { a: 30, b: 2, splitA: 10, splitB: 0 });
  assert.deepEqual(normalizeSandbox({ a: 8, b: 5, splitA: 8, splitB: 3 }), { a: 8, b: 5, splitA: 0, splitB: 3 });
  let g = createGame('sandbox', { a: 18, b: 12, splitA: 10, splitB: 5 });
  const zones = zonesFor(blueprintFor(g));
  assert.deepEqual(zones.map((z) => [z.a, z.b, z.value]), [[10, 7, 70], [8, 7, 56], [10, 5, 50], [8, 5, 40]]);
  g = selectZone(g, '0-0');
  const q = currentQuestion(g);
  assert.equal(q.expected, 70);
  assert.equal(q.choices.length, 4);
  assert.ok(q.choices.includes(70));
  assert.equal(new Set(q.choices).size, 4);
  g = updateSandbox(g, { a: 20 });
  assert.equal(g.built.length, 0);
  assert.equal(g.sandbox.a, 20);
});

test('state updates are immutable', () => {
  const g = createGame(0);
  const snapshot = structuredClone(g);
  selectZone(g, '0-0');
  answer(selectZone(g, '0-0'), 60);
  assert.deepEqual(g, snapshot);
});
