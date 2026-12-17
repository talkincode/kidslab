import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

import {
  DATASETS,
  addPoint,
  createLab,
  createNetwork,
  evaluate,
  forward,
  makeDataset,
  predict,
  recordRun,
  sampleGrid,
  setLearningRate,
  shapeLabel,
  sigmoid,
  trainLab,
  validateConfig,
} from '../../src/neural-net-lab/model.mjs';

function trained(options, epochs) {
  const made = createLab(options);
  assert.equal(made.ok, true);
  return trainLab(made.lab, epochs);
}

test('datasets: four presets, balanced labels, every point on the [-1,1] floor', () => {
  assert.deepEqual(DATASETS, ['linear', 'ring', 'xor', 'spiral']);
  for (const name of DATASETS) {
    const { ok, points } = makeDataset(name);
    assert.equal(ok, true);
    assert.ok(points.length >= 60, name);
    for (const p of points) {
      assert.ok(Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1);
      assert.ok(p.label === 0 || p.label === 1);
    }
    const b = points.filter((p) => p.label === 1).length / points.length;
    assert.ok(b > 0.3 && b < 0.7, name + ' is roughly balanced');
  }
  assert.deepEqual(makeDataset('linear').points, makeDataset('linear').points, 'same seed -> same data');
  assert.equal(makeDataset('moon').ok, false);
});

test('forward output is a probability in [0,1] for any brain and any floor spot', () => {
  for (const hidden of [[], [2], [8], [3, 5], [8, 8]]) {
    for (const activation of ['tanh', 'relu']) {
      const { net } = createNetwork({ hidden, activation, seed: 11 });
      assert.deepEqual(net.sizes, [2, ...hidden, 1]);
      for (const [x, y] of [[0, 0], [1, 1], [-1, 1], [0.3, -0.7], [-1, -1]]) {
        const p = predict(net, x, y);
        assert.ok(p >= 0 && p <= 1 && Number.isFinite(p));
      }
      const { acts } = forward(net, 0.2, -0.4);
      assert.equal(acts.length, hidden.length + 2);
    }
  }
  assert.equal(sigmoid(0), 0.5);
  assert.ok(sigmoid(-1000) >= 0 && sigmoid(1000) <= 1);
});

test('0 hidden layers: a straight cut solves the north/south camp', () => {
  const res = trained({ dataset: 'linear', hidden: [], seed: 1 }, 200);
  assert.equal(res.ok, true);
  assert.ok(res.accuracy >= 0.97, 'linear accuracy ' + res.accuracy);
});

test('0 hidden layers can never untangle XOR or the moat ring', () => {
  for (const seed of [1, 2, 3]) {
    const xor = trained({ dataset: 'xor', hidden: [], seed }, 600);
    assert.ok(xor.accuracy <= 0.8, 'xor linear accuracy ' + xor.accuracy);
    const ring = trained({ dataset: 'ring', hidden: [], seed }, 600);
    assert.ok(ring.accuracy <= 0.8, 'ring linear accuracy ' + ring.accuracy);
  }
});

test('1 hidden layer folds the plane: XOR and the ring converge', () => {
  for (const seed of [1, 2, 3]) {
    const xor = trained({ dataset: 'xor', hidden: [4], seed, lr: 0.1 }, 600);
    assert.ok(xor.accuracy >= 0.95, 'xor 1-layer accuracy ' + xor.accuracy);
    const ring = trained({ dataset: 'ring', hidden: [4], seed, lr: 0.1 }, 600);
    assert.ok(ring.accuracy >= 0.95, 'ring 1-layer accuracy ' + ring.accuracy);
    assert.ok(ring.loss < 0.3);
  }
});

test('the double spiral: 2 hidden layers wind around it, 0 layers cannot', () => {
  const deep = trained({ dataset: 'spiral', hidden: [8, 8], seed: 1, lr: 0.1 }, 3000);
  assert.ok(deep.accuracy >= 0.95, 'spiral 2-layer accuracy ' + deep.accuracy);
  const flat = trained({ dataset: 'spiral', hidden: [], seed: 1, lr: 0.1 }, 600);
  assert.ok(flat.accuracy <= 0.75, 'spiral linear accuracy ' + flat.accuracy);
});

test('training lowers the loss (gradient descent goes downhill)', () => {
  const made = createLab({ dataset: 'ring', hidden: [4], seed: 5 });
  const before = evaluate(made.lab.net, made.lab.points).loss;
  const after = trainLab(made.lab, 150);
  assert.ok(after.loss < before, after.loss + ' < ' + before);
  assert.equal(made.lab.epoch, 150);
});

test('hand-placed points join training and change what the brain learns', () => {
  const made = createLab({ dataset: 'linear', hidden: [4], seed: 2 });
  trainLab(made.lab, 200);
  const before = made.lab.points.length;
  const spot = { x: -0.8, y: -0.85, label: 1 };
  const pBefore = predict(made.lab.net, spot.x, spot.y);
  assert.ok(pBefore < 0.2, 'deep in the south camp first reads as team A');
  let points = made.lab.points;
  for (let i = 0; i < 25; i += 1) {
    const added = addPoint(points, { x: spot.x - i * 0.004, y: spot.y + i * 0.004, label: 1 });
    assert.equal(added.ok, true);
    points = added.points;
  }
  assert.equal(made.lab.points.length, before, 'addPoint never mutates the input');
  assert.equal(points.length, before + 25);
  assert.equal(points.at(-1).custom, true);
  made.lab.points = points;
  trainLab(made.lab, 400);
  const pAfter = predict(made.lab.net, spot.x, spot.y);
  assert.ok(pAfter > 0.5, 'custom B points pull P(B) up: ' + pBefore + ' -> ' + pAfter);
});

test('illegal inputs are rejected and leave state untouched', () => {
  const pts = makeDataset('xor').points;
  for (const bad of [{ x: NaN, y: 0, label: 0 }, { x: 2, y: 0, label: 1 }, { x: 0, y: 0, label: 2 }, null]) {
    const res = addPoint(pts, bad);
    assert.equal(res.ok, false);
    assert.equal(res.points, pts);
  }
  assert.equal(validateConfig({ hidden: [1] }).ok, false);
  assert.equal(validateConfig({ hidden: [9] }).ok, false);
  assert.equal(validateConfig({ hidden: [4, 4, 4] }).ok, false);
  assert.equal(validateConfig({ hidden: [2.5] }).ok, false);
  assert.equal(validateConfig({ activation: 'sigmoid-ish' }).ok, false);
  assert.equal(createLab({ dataset: 'nope' }).ok, false);
  assert.equal(createLab({ lr: 0 }).ok, false);

  const made = createLab({ dataset: 'xor', hidden: [4], seed: 3 });
  const snap = Float64Array.from(made.lab.net.layers[0].W);
  assert.equal(trainLab(made.lab, -1).ok, false);
  assert.equal(trainLab(made.lab, 1.5).ok, false);
  assert.equal(setLearningRate(made.lab, NaN).ok, false);
  assert.equal(made.lab.epoch, 0);
  assert.deepEqual(made.lab.net.layers[0].W, snap);
});

test('recovers: a blown-up learning rate can be reset with a fresh seed', () => {
  const made = createLab({ dataset: 'ring', hidden: [4], seed: 4, lr: 10 });
  const wild = trainLab(made.lab, 50);
  assert.ok(Number.isFinite(wild.accuracy));
  const again = trained({ dataset: 'ring', hidden: [4], seed: 4, lr: 0.1 }, 600);
  assert.ok(again.accuracy >= 0.95);
  const empty = createLab({ dataset: 'ring', points: [] });
  assert.equal(trainLab(empty.lab, 5).ok, false);
});

test('same seed -> same brain; different seed -> different brain', () => {
  const a = createNetwork({ hidden: [4], seed: 9 }).net;
  const b = createNetwork({ hidden: [4], seed: 9 }).net;
  const c = createNetwork({ hidden: [4], seed: 10 }).net;
  assert.deepEqual(a.layers[0].W, b.layers[0].W);
  assert.notDeepEqual(a.layers[0].W, c.layers[0].W);
});

test('lab notebook records dataset, structure, epoch, accuracy and loss', () => {
  let records = [];
  const flat = trained({ dataset: 'xor', hidden: [], seed: 1 }, 100);
  records = recordRun(records, flat.lab).records;
  const deep = trained({ dataset: 'xor', hidden: [4], seed: 1 }, 400);
  const res = recordRun(records, deep.lab);
  assert.equal(res.ok, true);
  records = res.records;
  assert.equal(records.length, 2);
  assert.equal(records[0].shape, '2-1');
  assert.equal(records[1].shape, '2-4-1');
  assert.equal(shapeLabel(deep.lab.net), '2-4-1');
  assert.equal(records[1].epoch, 400);
  assert.ok(records[1].accuracy > records[0].accuracy);
  assert.ok(records[1].loss < records[0].loss);
  for (let i = 0; i < 12; i += 1) records = recordRun(records, deep.lab).records;
  assert.equal(records.length, 8, 'notebook keeps the latest 8 rows');
  assert.equal(recordRun(records, null).ok, false);
});

test('grid sampler returns probabilities and neuron maps for the 3D terrain', () => {
  const { net } = createNetwork({ hidden: [3, 2], seed: 2 });
  const { prob, maps } = sampleGrid(net, 12, { neuronMaps: true });
  assert.equal(prob.length, 144);
  assert.ok([...prob].every((p) => p >= 0 && p <= 1));
  assert.equal(maps.length, 3);
  assert.equal(maps[0].length, 3);
  assert.equal(maps[2][0][5], prob[5]);
});

test('courseware stays an experiment bench, not an exam', async () => {
  const html = await readFile(new URL('../../src/neural-net-lab/index.html', import.meta.url), 'utf8');
  const main = await readFile(new URL('../../src/neural-net-lab/main.js', import.meta.url), 'utf8');
  for (const text of [html, main]) {
    assert.doesNotMatch(text, /正确答案|选择题|correct answer|multiple choice/i);
  }
  assert.match(html, /vendor\/three\.module\.min\.js/);
  assert.doesNotMatch(html, /https?:\/\/(?:cdn|unpkg|esm\.sh)/);
});
