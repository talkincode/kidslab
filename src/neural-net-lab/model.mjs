/**
 * Neural Network Lab — pure JS multilayer perceptron (no DOM, no three.js).
 *
 * Inputs are the two floor coordinates (x, y) in [-1, 1]. The output neuron
 * uses a sigmoid and reads as P(team B). Training is mini-batch gradient
 * descent on binary cross-entropy, with gradients from back-propagation.
 */

export const DATASETS = ['linear', 'ring', 'xor', 'spiral'];
export const ACTIVATIONS = ['tanh', 'relu'];
export const MIN_NEURONS = 2;
export const MAX_NEURONS = 8;
export const MAX_HIDDEN_LAYERS = 2;
export const LEARNING_RATES = [0.003, 0.01, 0.03, 0.1, 0.3, 1];
export const MAX_POINTS = 400;
export const MAX_RECORDS = 8;

const EPS = 1e-7;

/** Deterministic PRNG (mulberry32) so a seed always rebuilds the same brain. */
export function createRng(seed = 1) {
  let a = (Number(seed) >>> 0) || 1;
  const rng = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return rng;
}

function gauss(rng) {
  const u = Math.max(rng(), 1e-12);
  const v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const sigmoid = (z) => (z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z)));

function act(kind, z) {
  return kind === 'relu' ? (z > 0 ? z : 0) : Math.tanh(z);
}
function actGrad(kind, a, z) {
  return kind === 'relu' ? (z > 0 ? 1 : 0) : 1 - a * a;
}

// ---------------------------------------------------------------- datasets

/** Build one of the preset datasets. Labels: 0 = team A (coral), 1 = team B (cyan). */
export function makeDataset(name, { seed = 7, n } = {}) {
  if (!DATASETS.includes(name)) return { ok: false, reason: 'unknown-dataset' };
  const rng = createRng(seed * 131 + DATASETS.indexOf(name) * 977 + 3);
  const pts = [];
  const push = (x, y, label) => pts.push({ x: clamp(x, -1, 1), y: clamp(y, -1, 1), label, custom: false });
  if (name === 'linear') {
    const count = n ?? 80;
    while (pts.length < count) {
      const x = rng() * 1.9 - 0.95;
      const y = rng() * 1.9 - 0.95;
      const d = 0.3 * x + y; // a gently tilted north/south border
      if (Math.abs(d) < 0.16) continue;
      push(x, y, d > 0 ? 1 : 0);
    }
  } else if (name === 'ring') {
    const count = n ?? 100;
    for (let i = 0; i < count; i += 1) {
      const inner = i % 2 === 0;
      const r = inner ? Math.sqrt(rng()) * 0.38 : 0.66 + rng() * 0.28;
      const th = rng() * Math.PI * 2;
      push(Math.cos(th) * r, Math.sin(th) * r, inner ? 1 : 0);
    }
  } else if (name === 'xor') {
    const count = n ?? 100;
    for (let i = 0; i < count; i += 1) {
      const sx = i % 2 === 0 ? 1 : -1;
      const sy = (i >> 1) % 2 === 0 ? 1 : -1;
      const x = sx * (0.12 + rng() * 0.8);
      const y = sy * (0.12 + rng() * 0.8);
      push(x, y, x * y > 0 ? 1 : 0);
    }
  } else {
    const count = n ?? 120;
    const half = Math.floor(count / 2);
    for (let arm = 0; arm < 2; arm += 1) {
      for (let i = 0; i < half; i += 1) {
        const s = i / half;
        const r = 0.1 + s * 0.85;
        const th = s * Math.PI * 3 + arm * Math.PI; // 1.5 turns per arm
        push(Math.cos(th) * r + gauss(rng) * 0.025, Math.sin(th) * r + gauss(rng) * 0.025, arm);
      }
    }
  }
  return { ok: true, points: pts };
}

/** Validate and append a hand-placed point. Never mutates the input array. */
export function addPoint(points, point) {
  if (!Array.isArray(points)) return { ok: false, reason: 'bad-points', points };
  const { x, y, label } = point ?? {};
  if (!Number.isFinite(x) || !Number.isFinite(y)) return { ok: false, reason: 'not-finite', points };
  if (Math.abs(x) > 1 || Math.abs(y) > 1) return { ok: false, reason: 'off-floor', points };
  if (label !== 0 && label !== 1) return { ok: false, reason: 'bad-label', points };
  if (points.length >= MAX_POINTS) return { ok: false, reason: 'too-many', points };
  return { ok: true, points: [...points, { x, y, label, custom: true }] };
}

// ---------------------------------------------------------------- network

export function validateConfig(config = {}) {
  const hidden = config.hidden ?? [];
  if (!Array.isArray(hidden) || hidden.length > MAX_HIDDEN_LAYERS) return { ok: false, reason: 'bad-layers' };
  for (const size of hidden) {
    if (!Number.isInteger(size) || size < MIN_NEURONS || size > MAX_NEURONS) return { ok: false, reason: 'bad-width' };
  }
  const activation = config.activation ?? 'tanh';
  if (!ACTIVATIONS.includes(activation)) return { ok: false, reason: 'bad-activation' };
  const seed = config.seed ?? 1;
  if (!Number.isFinite(seed)) return { ok: false, reason: 'bad-seed' };
  return { ok: true, config: { hidden: [...hidden], activation, seed: Math.floor(seed) } };
}

/** Create a fresh MLP. Weights use Xavier (tanh) or He (relu) scaled random draws. */
export function createNetwork(config = {}) {
  const checked = validateConfig(config);
  if (!checked.ok) return checked;
  const { hidden, activation, seed } = checked.config;
  const rng = createRng(seed);
  const sizes = [2, ...hidden, 1];
  const layers = [];
  for (let l = 1; l < sizes.length; l += 1) {
    const nIn = sizes[l - 1];
    const nOut = sizes[l];
    const isOutput = l === sizes.length - 1;
    const scale = activation === 'relu' && !isOutput ? Math.sqrt(2 / nIn) : Math.sqrt(1 / nIn);
    const W = new Float64Array(nOut * nIn);
    for (let i = 0; i < W.length; i += 1) W[i] = gauss(rng) * scale;
    const b = new Float64Array(nOut);
    if (activation === 'relu' && !isOutput) b.fill(0.1);
    layers.push({ nIn, nOut, W, b });
  }
  return { ok: true, net: { sizes, activation, seed, layers } };
}

/**
 * Full forward pass. Returns every layer's activations; the last entry is [P(B)].
 * zs holds pre-activations (needed for ReLU gradients).
 */
export function forward(net, x, y) {
  const acts = [[x, y]];
  const zs = [];
  let input = acts[0];
  const last = net.layers.length - 1;
  for (let l = 0; l <= last; l += 1) {
    const { nIn, nOut, W, b } = net.layers[l];
    const z = new Array(nOut);
    const a = new Array(nOut);
    for (let j = 0; j < nOut; j += 1) {
      let s = b[j];
      const row = j * nIn;
      for (let i = 0; i < nIn; i += 1) s += W[row + i] * input[i];
      z[j] = s;
      a[j] = l === last ? sigmoid(s) : act(net.activation, s);
    }
    zs.push(z);
    acts.push(a);
    input = a;
  }
  return { acts, zs };
}

/** P(team B) for a floor position — always inside [0, 1]. */
export function predict(net, x, y) {
  const { acts } = forward(net, x, y);
  return acts[acts.length - 1][0];
}

function bce(p, label) {
  const q = clamp(p, EPS, 1 - EPS);
  return -(label * Math.log(q) + (1 - label) * Math.log(1 - q));
}

export function evaluate(net, points) {
  if (!points.length) return { accuracy: 0, loss: 0, wrong: [] };
  let correct = 0;
  let loss = 0;
  const wrong = [];
  points.forEach((pt, index) => {
    const p = predict(net, pt.x, pt.y);
    loss += bce(p, pt.label);
    if ((p >= 0.5 ? 1 : 0) === pt.label) correct += 1;
    else wrong.push(index);
  });
  return { accuracy: correct / points.length, loss: loss / points.length, wrong };
}

/**
 * Back-propagation for one sample: adds dLoss/dW into grads.
 * With a sigmoid output and cross-entropy loss, the output delta is simply (p - label).
 */
function backprop(net, pt, grads) {
  const { acts, zs } = forward(net, pt.x, pt.y);
  const L = net.layers.length;
  let delta = [acts[L][0] - pt.label];
  for (let l = L - 1; l >= 0; l -= 1) {
    const { nIn, nOut, W } = net.layers[l];
    const input = acts[l];
    const g = grads[l];
    for (let j = 0; j < nOut; j += 1) {
      g.b[j] += delta[j];
      const row = j * nIn;
      for (let i = 0; i < nIn; i += 1) g.W[row + i] += delta[j] * input[i];
    }
    if (l === 0) break;
    const prev = new Array(nIn).fill(0);
    for (let i = 0; i < nIn; i += 1) {
      let s = 0;
      for (let j = 0; j < nOut; j += 1) s += W[j * nIn + i] * delta[j];
      prev[i] = s * actGrad(net.activation, acts[l][i], zs[l - 1][i]);
    }
    delta = prev;
  }
}

/** One epoch of shuffled mini-batch gradient descent. Mutates net in place. */
export function trainEpoch(net, points, { lr = 0.1, batchSize = 10, rng = Math.random } = {}) {
  if (!Number.isFinite(lr) || lr <= 0 || lr > 10) return { ok: false, reason: 'bad-lr' };
  if (!points.length) return { ok: false, reason: 'no-data' };
  const order = points.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i -= 1) {
    const k = Math.floor(rng() * (i + 1));
    [order[i], order[k]] = [order[k], order[i]];
  }
  const size = Math.max(1, Math.floor(batchSize));
  for (let start = 0; start < order.length; start += size) {
    const batch = order.slice(start, start + size);
    const grads = net.layers.map((Lr) => ({ W: new Float64Array(Lr.W.length), b: new Float64Array(Lr.b.length) }));
    for (const idx of batch) backprop(net, points[idx], grads);
    const step = lr / batch.length;
    net.layers.forEach((Lr, l) => {
      for (let i = 0; i < Lr.W.length; i += 1) Lr.W[i] -= step * grads[l].W[i];
      for (let j = 0; j < Lr.b.length; j += 1) Lr.b[j] -= step * grads[l].b[j];
    });
  }
  return { ok: true };
}

// ---------------------------------------------------------------- lab state

/** A whole experiment: dataset + network + training clock. */
export function createLab(options = {}) {
  const dataset = options.dataset ?? 'linear';
  const data = makeDataset(dataset, { seed: options.dataSeed ?? 7 });
  if (!data.ok) return data;
  const built = createNetwork({
    hidden: options.hidden ?? [],
    activation: options.activation ?? 'tanh',
    seed: options.seed ?? 1,
  });
  if (!built.ok) return built;
  const lr = options.lr ?? 0.1;
  if (!Number.isFinite(lr) || lr <= 0 || lr > 10) return { ok: false, reason: 'bad-lr' };
  const lab = {
    dataset,
    points: options.points ? options.points.map((p) => ({ ...p })) : data.points,
    net: built.net,
    lr,
    epoch: 0,
    rng: createRng((options.seed ?? 1) * 7919 + 17),
  };
  return { ok: true, lab, ...evaluate(lab.net, lab.points) };
}

/** Train N epochs. Rejects nonsense without touching the lab. */
export function trainLab(lab, epochs = 1) {
  if (!Number.isInteger(epochs) || epochs < 0 || epochs > 5000) return { ok: false, reason: 'bad-epochs', lab };
  if (!lab.points.length) return { ok: false, reason: 'no-data', lab };
  for (let e = 0; e < epochs; e += 1) {
    trainEpoch(lab.net, lab.points, { lr: lab.lr, rng: lab.rng });
    lab.epoch += 1;
  }
  const stats = evaluate(lab.net, lab.points);
  if (!Number.isFinite(stats.loss)) return { ok: false, reason: 'diverged', lab, ...stats };
  return { ok: true, lab, ...stats };
}

export function setLearningRate(lab, lr) {
  if (!Number.isFinite(lr) || lr <= 0 || lr > 10) return { ok: false, reason: 'bad-lr', lab };
  lab.lr = lr;
  return { ok: true, lab };
}

/** Describe the layer sizes for the lab notebook, e.g. "2-4-4-1". */
export function shapeLabel(net) {
  return net.sizes.join('-');
}

export function recordRun(records, lab) {
  if (!lab || !lab.net) return { ok: false, reason: 'no-lab', records };
  const stats = evaluate(lab.net, lab.points);
  const entry = {
    dataset: lab.dataset,
    hidden: lab.net.sizes.slice(1, -1),
    activation: lab.net.activation,
    shape: shapeLabel(lab.net),
    epoch: lab.epoch,
    accuracy: stats.accuracy,
    loss: stats.loss,
    points: lab.points.length,
  };
  const next = [...records, entry].slice(-MAX_RECORDS);
  return { ok: true, records: next, entry };
}

/**
 * Sample the network on a res x res grid over [-1,1]^2. Returns prob (P(B)) and,
 * when neuronMaps is requested, every neuron's activation (for the tiles).
 */
export function sampleGrid(net, res, { neuronMaps = false } = {}) {
  const prob = new Float32Array(res * res);
  const maps = neuronMaps ? net.sizes.slice(1).map((n) => Array.from({ length: n }, () => new Float32Array(res * res))) : null;
  for (let r = 0; r < res; r += 1) {
    const y = -1 + (2 * r) / (res - 1);
    for (let c = 0; c < res; c += 1) {
      const x = -1 + (2 * c) / (res - 1);
      const k = r * res + c;
      if (maps) {
        const { acts } = forward(net, x, y);
        for (let l = 1; l < acts.length; l += 1) {
          for (let j = 0; j < acts[l].length; j += 1) maps[l - 1][j][k] = acts[l][j];
        }
        prob[k] = acts[acts.length - 1][0];
      } else {
        prob[k] = predict(net, x, y);
      }
    }
  }
  return { prob, maps };
}
