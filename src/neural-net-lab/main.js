import { createAudio } from './audio.js';
import {
  LEARNING_RATES,
  MAX_NEURONS,
  MIN_NEURONS,
  addPoint,
  createLab,
  evaluate,
  recordRun,
  sampleGrid,
  setLearningRate,
  trainLab,
} from './model.mjs';
import { createNeuralScene } from './scene.js';

const ID = 'neural-net-lab';
const GRID = 48;
const TILE_RES = 20;
const DATA_ICON = { linear: '🧭', ring: '🏰', xor: '♟️', spiral: '🌀' };

const I18N = {
  zh: {
    doc: '🧠 神经网络游乐场 · KidsLab',
    back: '返回平台',
    title: '神经网络游乐场',
    nogl: '浏览器暂时跑不了 3D 游乐场，换一个新一点的浏览器再来玩吧。',
    hudEpoch: '训练轮数',
    hudAcc: '分对了',
    hudLoss: '误差 Loss',
    tip0: '点「开始训练」，看地形怎么学会分开两队',
    btnTrain: '开始训练',
    btnPause: '暂停训练',
    btnStep: '走一轮',
    btnReset: '换个新大脑',
    brushLabel: '点地形放球：',
    teamA: 'A 队',
    teamB: 'B 队',
    panelTitle: '实验台',
    labData: '换一张谜题地图',
    dsLinear: '南北阵营',
    dsRing: '护城河环岛',
    dsXor: '棋盘对角',
    dsSpiral: '双旋星系',
    labLayers: '隐藏层',
    layer1: '第 1 层神经元',
    layer2: '第 2 层神经元',
    labAct: '神经元的“弯法”',
    labLr: '学习步子',
    speedSlow: '慢',
    speedMid: '中',
    speedFast: '快',
    logTitle: '实验记录表',
    btnRecord: '记下这次',
    colData: '地图',
    colShape: '结构',
    colEpoch: '轮数',
    colAcc: '分对',
    logEmpty: '还没有记录。训练一会儿，按「记下这次」，再换个结构比一比。',
    lessonTitle: '小课堂：隐藏层在做什么？',
    lessonText1: '没有隐藏层时，大脑只能把地形摆成一块斜斜的平板，分界线永远是一条直线。',
    lessonText2: '每个隐藏神经元先各自画一条直线（看上方小方块），下一层再把这些结果叠起来、折一折，就能围出圆圈、拼出棋盘、绕出螺旋。',
    lessonText3: '训练就是：看看哪里分错了，把每根连线的粗细往“错得更少”的方向挪一小步。这一步有多大，就是学习步子。',
    footTip: '拖动转视角 · 滚轮缩放 · 点地形放下数据球',
    viewReset: '回正',
    viewTop: '顶视',
    viewSide: '斜视',
    musicOn: '关闭背景音乐',
    musicOff: '打开背景音乐',
    sfxOn: '关闭音效',
    sfxOff: '打开音效',
    theme: '切换主题',
    lrLabel: '学习步子',
    netInput: '输入 x · y',
    netHidden: (n) => '隐藏层 ' + n,
    netOutput: '输出 B 队?',
    dsShort: { linear: '南北', ring: '环岛', xor: '棋盘', spiral: '星系' },
    intro_linear: '南北两队，能一刀切开吗？点「开始训练」',
    intro_ring: '护城河环岛：青色小岛被珊瑚色的河围住了',
    intro_xor: '棋盘对角：同一队站在斜对角上',
    intro_spiral: '双旋星系：两条旋臂缠在一起',
    training: '训练中…看地形在怎么弯',
    paused: '暂停了。转转视角，看看哪里还有红圈',
    placed: (team) => team + ' 新球落地！继续训练，看地形怎么给它让路',
    offFloor: '点到实验台的格子地面上才能放球哦',
    full: '球太多啦，换张地图或换个新大脑再放',
    newBrain: '换了一个新大脑，权重全部重新随机',
    newShape: (shape) => '新结构 ' + shape + '，点训练看看有什么不同',
    solved: '🎉 分对了 95% 以上！记下这次，再换个结构比比看',
    stuck: '地形只会斜着摆…要不要给大脑加一层隐藏层？',
    slow: '还差一点。多加几个神经元、换个学习步子，或换个新大脑试试',
    diverged: '步子太大，大脑晕了！已换新大脑，把学习步子调小一点吧',
    recorded: '记下来了！换个隐藏层数再训练，对比一下',
    demoStart: '完整演示',
    demoExit: '退出演示',
    demoCloseAria: '关闭演示',
    demoStepBadge: (n, total) => '步骤 ' + n + ' / ' + total,
    tagWhat: '这是什么',
    tagPlay: '怎么玩',
    demoPrev: '上一步',
    demoNext: '下一步',
    demoFinish: '完成演示',
    demoAuto: '自动推进中',
    demoPaused: '已手动暂停自动推进',
    demoSteps: [
      {
        title: '1. 认识 3D 多层神经网络',
        what: '上方悬浮的是 3D 多层神经网络：左侧输入层接收坐标 (x, y)，中间隐藏层提取特征，右侧输出层判定阵营，连线就是突触权重。',
        play: '拖动画面旋转视角，在右侧「隐藏层」切换 0 / 1 / 2 层并增减神经元，观察结构与小方块变化。',
      },
      {
        title: '2. 输入信号与前向传播脉冲',
        what: '地形上的红蓝数据球就是输入信号；发光脉冲从输入层穿过隐藏层奔向输出层，这就是「前向传播」。',
        play: '切换 A 队 / B 队画笔，直接点 3D 格子地形投放新数据球，或点「走一轮」逐帧看信号流过。',
      },
      {
        title: '3. 突触权重与神经元的“弯法”',
        what: '连线越粗代表权重越大、不同颜色代表正负影响；激活函数（tanh / ReLU）决定神经元怎么“折弯”地形。',
        play: '切换「tanh / ReLU」或拖动「学习步子」滑块，对比正负权重连线粗细与上方隐藏神经元特征图。',
      },
      {
        title: '4. 训练优化与 3D 决策边界演化',
        what: '训练会计算「误差 Loss」并反向微调权重。看 3D 地形像布一样折叠，慢慢把护城河与青色小岛精准分开。',
        play: '观察顶部「训练轮数 / 分对了 / 误差 Loss」实时跳动，达标后点「记下这次」存入实验记录表。',
      },
      {
        title: '5. 切换学习任务，挑战高准确率',
        what: '面对「棋盘对角」或「双旋星系」等高难地图，需要更深的 2 层隐藏网络才能卷出复杂螺旋决策面。',
        play: '现在交给你！切换 4 张谜题地图，自由组合隐藏层、激活函数与学习步子，挑战 95%+ 准确率。',
      },
    ],
  },
  en: {
    doc: '🧠 Neural Network Lab · KidsLab',
    back: 'Back to platform',
    title: 'Neural Network Lab',
    nogl: 'WebGL is unavailable, so the 3D playground cannot start. Try a newer browser.',
    hudEpoch: 'Epochs',
    hudAcc: 'Correct',
    hudLoss: 'Loss',
    tip0: 'Press Train and watch the terrain learn to split the teams',
    btnTrain: 'Train',
    btnPause: 'Pause',
    btnStep: 'One epoch',
    btnReset: 'New brain',
    brushLabel: 'Tap terrain to drop:',
    teamA: 'Team A',
    teamB: 'Team B',
    panelTitle: 'Lab bench',
    labData: 'Pick a puzzle map',
    dsLinear: 'North vs South',
    dsRing: 'Moat Island',
    dsXor: 'Checker Corners',
    dsSpiral: 'Twin Spiral',
    labLayers: 'Hidden layers',
    layer1: 'Layer 1 neurons',
    layer2: 'Layer 2 neurons',
    labAct: 'How neurons bend',
    labLr: 'Learning step',
    speedSlow: 'Slow',
    speedMid: 'Mid',
    speedFast: 'Fast',
    logTitle: 'Lab notebook',
    btnRecord: 'Record',
    colData: 'Map',
    colShape: 'Shape',
    colEpoch: 'Epochs',
    colAcc: 'Right',
    logEmpty: 'No notes yet. Train a while, press Record, then compare another shape.',
    lessonTitle: 'What do hidden layers do?',
    lessonText1: 'With no hidden layer the brain can only tilt the terrain like a flat board, so the border is always a straight line.',
    lessonText2: 'Each hidden neuron draws its own straight line (see the little tiles above). The next layer stacks and folds those answers, so it can wrap a circle, build a checkerboard or wind a spiral.',
    lessonText3: 'Training means: find the mistakes, then nudge every connection a little in the direction that makes fewer mistakes. How big that nudge is = the learning step.',
    footTip: 'Drag to orbit · scroll to zoom · tap the terrain to drop a data ball',
    viewReset: 'Reset',
    viewTop: 'Top',
    viewSide: 'Tilt',
    musicOn: 'Mute music',
    musicOff: 'Unmute music',
    sfxOn: 'Mute sound effects',
    sfxOff: 'Unmute sound effects',
    theme: 'Toggle theme',
    lrLabel: 'Learning step',
    netInput: 'Input x · y',
    netHidden: (n) => 'Hidden ' + n,
    netOutput: 'Output: team B?',
    dsShort: { linear: 'N/S', ring: 'Ring', xor: 'XOR', spiral: 'Spiral' },
    intro_linear: 'Two camps, north and south. One straight cut? Press Train',
    intro_ring: 'Moat Island: a cyan island inside a coral moat',
    intro_xor: 'Checker Corners: each team sits on opposite corners',
    intro_spiral: 'Twin Spiral: two arms wound around each other',
    training: 'Training… watch how the terrain bends',
    paused: 'Paused. Orbit around and look for red rings',
    placed: (team) => team + ' ball landed! Keep training and watch the terrain make room',
    offFloor: 'Tap on the grid floor of the bench to drop a ball',
    full: 'That is a lot of balls! Switch map or grab a new brain first',
    newBrain: 'New brain: every weight is random again',
    newShape: (shape) => 'New shape ' + shape + ' — train it and see what changes',
    solved: '🎉 Over 95% correct! Record it, then compare another shape',
    stuck: 'The terrain can only tilt… maybe add a hidden layer?',
    slow: 'Almost. Try more neurons, another learning step, or a new brain',
    diverged: 'Step too big, the brain got dizzy! New brain loaded; try a smaller step',
    recorded: 'Saved! Change the hidden layers, train again and compare',
    demoStart: 'Guided Demo',
    demoExit: 'Exit Demo',
    demoCloseAria: 'Close guided demo',
    demoStepBadge: (n, total) => 'Step ' + n + ' / ' + total,
    tagWhat: 'What it is',
    tagPlay: 'How to play',
    demoPrev: 'Previous',
    demoNext: 'Next',
    demoFinish: 'Finish',
    demoAuto: 'Auto-advancing',
    demoPaused: 'Manual step mode',
    demoSteps: [
      {
        title: '1. Meet the 3D Neural Network',
        what: 'Floating above the stage is a 3D multilayer network: input (x, y) on the left, hidden feature neurons in the middle, and output on the right, linked by weighted synapses.',
        play: 'Drag to orbit the 3D view, and switch 0 / 1 / 2 Hidden Layers or adjust neuron counts on the right to see the architecture change.',
      },
      {
        title: '2. Input Signals & Forward Pulses',
        what: 'The coral and cyan balls on the terrain are input data. Glowing pulses travel from input through the hidden layer to output — that is forward propagation.',
        play: 'Pick Team A or Team B brush and tap the grid floor to drop new balls, or click One Epoch to watch signals step forward.',
      },
      {
        title: '3. Weights, Bias & Activation Bending',
        what: 'Thicker synapse lines mean stronger weights, colors mark positive vs negative signs, and tanh / ReLU decides how each neuron bends the terrain.',
        play: 'Toggle tanh / ReLU or slide Learning Step to compare weight thickness and the little feature tiles above the hidden layer.',
      },
      {
        title: '4. Training & 3D Decision Boundary',
        what: 'Training measures Loss and nudges every weight to reduce mistakes. Watch the 3D terrain fold like cloth to separate the island from the moat.',
        play: 'Track Epochs, Correct %, and Loss in the top HUD, then click Record once you pass 95% to compare runs in the notebook.',
      },
      {
        title: '5. Switch Puzzles & Challenge 95%+',
        what: 'Harder maps like Checker Corners or Twin Spiral need a deeper 2-hidden-layer network to wind a curved decision boundary.',
        play: 'Your turn! Switch among the 4 puzzle maps, tune layers, activation, and learning step, and aim for 95%+ accuracy.',
      },
    ],
  },
};

let t = (key, ...args) => {
  const v = I18N.zh[key];
  return typeof v === 'function' ? v(...args) : v ?? key;
};
const $ = (id) => document.getElementById(id);
const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

const audio = createAudio('kidslab.' + ID);
const store = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem('kidslab.' + ID + '.' + key)) ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem('kidslab.' + ID + '.' + key, JSON.stringify(value)); } catch { /* private mode */ }
  },
};

const state = {
  dataset: 'linear',
  layers: 0,
  widths: [4, 4],
  activation: 'tanh',
  lrIndex: 3,
  speed: 4,
  brush: 0,
  seed: 8,
  training: false,
};
let lab = null;
let stats = { accuracy: 0, loss: 0, wrong: [] };
let records = Array.isArray(store.get('records', [])) ? store.get('records', []).slice(-8) : [];
let solvedThisRun = false;
let stuckShown = false;
let slowShown = false;
let completed = false;
let unlocked = false;
let coachKey = 'tip0';
let coachArgs = [];
let scene3d = null;
let frame = 0;
let lastHud = 0;

const panel = $('panel');
const panelBody = $('panelBody');
const panelHandle = $('panelHandle');
const desktop = matchMedia('(min-width: 761px)');
let panelOpen = desktop.matches;

function shapeText() {
  return [2, ...state.widths.slice(0, state.layers), 1].join('→');
}

function setCoach(key, ...args) {
  coachKey = key;
  coachArgs = args;
  $('coach').textContent = t(key, ...args);
}

function applyPanel() {
  panel.classList.toggle('is-collapsed', !panelOpen);
  panelBody.hidden = !panelOpen;
  $('panelArrow').textContent = panelOpen ? '▾' : '▸';
  panelHandle.setAttribute('aria-expanded', String(panelOpen));
  updateInset();
}
let mobileShift = 0;
function updateInset() {
  if (!scene3d) return;
  if (desktop.matches) {
    scene3d.setInset(panelOpen ? (panel.offsetWidth + 24) / 2 : 0, 0);
    return;
  }
  // phone: centre the stage in the gap between the coach line and the collapsed drawer
  if (!panelOpen) {
    const top = $('coach').getBoundingClientRect().bottom;
    const bottom = panel.getBoundingClientRect().top;
    mobileShift = Math.round(innerHeight / 2 - (top + bottom) / 2);
  }
  scene3d.setInset(0, mobileShift);
}
panelHandle.addEventListener('click', () => {
  panelOpen = !panelOpen;
  audio.click();
  applyPanel();
});
desktop.addEventListener?.('change', () => updateInset());

// ------------------------------------------------------------ model <-> scene
function pushSurface(withMaps) {
  if (!scene3d || !lab) return;
  const { prob, maps } = sampleGrid(lab.net, GRID);
  scene3d.setSurface(prob, GRID);
  if (withMaps) {
    const tiles = sampleGrid(lab.net, TILE_RES, { neuronMaps: true });
    scene3d.setNeuronMaps(tiles.maps, TILE_RES, lab.net.activation);
  }
  return maps;
}

function rebuild({ keepPoints = true } = {}) {
  const made = createLab({
    dataset: state.dataset,
    hidden: state.widths.slice(0, state.layers),
    activation: state.activation,
    seed: state.seed,
    lr: LEARNING_RATES[state.lrIndex],
    points: keepPoints && lab ? lab.points : undefined,
  });
  if (!made.ok) return;
  lab = made.lab;
  stats = { accuracy: made.accuracy, loss: made.loss, wrong: made.wrong };
  solvedThisRun = false;
  stuckShown = false;
  slowShown = false;
  scene3d?.setNetwork(lab.net);
  scene3d?.setPoints(lab.points, new Set(stats.wrong));
  pushSurface(true);
  paint(true);
}

function afterTrain(res) {
  if (!res.ok) {
    if (res.reason === 'diverged') {
      state.seed += 1;
      state.training = false;
      scene3d?.setTraining(false);
      rebuild();
      audio.nope();
      setCoach('diverged');
      window.cool?.track?.('diverged', { lr: LEARNING_RATES[state.lrIndex] });
    }
    return;
  }
  stats = { accuracy: res.accuracy, loss: res.loss, wrong: res.wrong };
  scene3d?.setWrong(new Set(stats.wrong));
  scene3d?.setNetwork(lab.net);
  pushSurface(frame % 6 === 0 || !state.training);

  if (stats.accuracy >= 0.95 && !solvedThisRun) {
    solvedThisRun = true;
    audio.cheer();
    scene3d?.celebrate();
    setCoach('solved');
    window.cool?.track?.('solved', { dataset: state.dataset, shape: shapeText(), epoch: lab.epoch });
    if (!demoActive && !completed && state.dataset !== 'linear' && state.layers > 0) {
      completed = true;
      window.cool?.complete?.();
    }
  } else if (!solvedThisRun && state.layers === 0 && state.dataset !== 'linear' && lab.epoch >= 240 && !stuckShown) {
    stuckShown = true;
    setCoach('stuck');
    $('lessonWrap').hidden = false;
  } else if (!solvedThisRun && state.layers > 0 && lab.epoch >= 2500 && !slowShown) {
    slowShown = true;
    setCoach('slow');
  }
}

// ------------------------------------------------------------ painting
function paint(force = false) {
  const now = performance.now();
  if (!force && now - lastHud < 90) return;
  lastHud = now;
  $('epochVal').textContent = String(lab?.epoch ?? 0);
  $('accVal').textContent = Math.round(stats.accuracy * 100) + '%';
  $('lossVal').textContent = stats.loss.toFixed(3);
  document.querySelector('.hud__chip--acc').classList.toggle('is-good', stats.accuracy >= 0.95);
}

function renderControls() {
  const train = $('trainBtn');
  train.setAttribute('aria-pressed', String(state.training));
  $('trainIcon').textContent = state.training ? '⏸️' : '▶️';
  $('trainText').textContent = t(state.training ? 'btnPause' : 'btnTrain');
  $('brushA').setAttribute('aria-pressed', String(state.brush === 0));
  $('brushB').setAttribute('aria-pressed', String(state.brush === 1));
  for (const b of document.querySelectorAll('[data-dataset]')) b.setAttribute('aria-pressed', String(b.dataset.dataset === state.dataset));
  for (const b of document.querySelectorAll('[data-layers]')) b.setAttribute('aria-pressed', String(Number(b.dataset.layers) === state.layers));
  for (const b of document.querySelectorAll('[data-act]')) b.setAttribute('aria-pressed', String(b.dataset.act === state.activation));
  for (const b of document.querySelectorAll('[data-speed]')) b.setAttribute('aria-pressed', String(Number(b.dataset.speed) === state.speed));
  $('layer1Row').hidden = state.layers < 1;
  $('layer2Row').hidden = state.layers < 2;
  $('layer1Val').textContent = String(state.widths[0]);
  $('layer2Val').textContent = String(state.widths[1]);
  for (const b of document.querySelectorAll('.stepper__btn')) {
    const v = state.widths[Number(b.dataset.layer)] + Number(b.dataset.delta);
    b.disabled = v < MIN_NEURONS || v > MAX_NEURONS;
  }
  $('shapeVal').textContent = shapeText();
  $('lrVal').textContent = String(LEARNING_RATES[state.lrIndex]);
  $('lrRange').value = String(state.lrIndex);
}

function renderLog() {
  const body = $('logBody');
  $('logEmpty').hidden = records.length > 0;
  $('logTable').hidden = records.length === 0;
  const short = t('dsShort');
  body.innerHTML = records.slice().reverse().map((r) => {
    const good = r.accuracy >= 0.95;
    const shape = r.shape.replaceAll('-', '→') + (r.activation === 'relu' ? ' ReLU' : '');
    return '<tr' + (good ? ' class="is-good"' : '') + '>'
      + '<td>' + (DATA_ICON[r.dataset] || '') + ' ' + (short?.[r.dataset] ?? r.dataset) + '</td>'
      + '<td>' + shape + '</td>'
      + '<td>' + r.epoch + '</td>'
      + '<td>' + (good ? '✓ ' : '') + Math.round(r.accuracy * 100) + '%</td>'
      + '<td>' + r.loss.toFixed(2) + '</td>'
      + '</tr>';
  }).join('');
}

// ------------------------------------------------------------ guided demo
const DEMO_AUTO_MS = 7500;
const DEMO_CONFIGS = [
  { dataset: 'ring', layers: 1, widths: [4, 4], activation: 'tanh', lrIndex: 3, speed: 4, brush: 0, seed: 8, preTrain: 0, training: false, view: 'reset' },
  { dataset: 'ring', layers: 1, widths: [4, 4], activation: 'tanh', lrIndex: 3, speed: 4, brush: 1, seed: 8, preTrain: 0, training: true, view: 'side' },
  { dataset: 'ring', layers: 1, widths: [6, 4], activation: 'relu', lrIndex: 4, speed: 4, brush: 0, seed: 11, preTrain: 180, training: false, view: 'reset' },
  { dataset: 'ring', layers: 1, widths: [6, 4], activation: 'tanh', lrIndex: 3, speed: 12, brush: 0, seed: 8, preTrain: 20, training: true, view: 'top' },
  { dataset: 'spiral', layers: 2, widths: [6, 6], activation: 'tanh', lrIndex: 3, speed: 12, brush: 0, seed: 14, preTrain: 120, training: true, view: 'reset' },
];

let demoActive = false;
let demoIndex = 0;
let demoAutoPaused = false;
let demoTimer = null;
let demoRaf = 0;
let preDemoSnapshot = null;

function cloneLab(src) {
  if (!src) return null;
  return {
    dataset: src.dataset,
    points: src.points.map((p) => ({ ...p })),
    net: {
      sizes: [...src.net.sizes],
      activation: src.net.activation,
      seed: src.net.seed,
      layers: src.net.layers.map((l) => ({
        nIn: l.nIn,
        nOut: l.nOut,
        W: new Float64Array(l.W),
        b: new Float64Array(l.b),
      })),
    },
    lr: src.lr,
    epoch: src.epoch,
    rng: src.rng,
  };
}

function clearDemoTimer() {
  if (demoRaf) {
    cancelAnimationFrame(demoRaf);
    demoRaf = 0;
  }
  if (demoTimer) {
    clearTimeout(demoTimer);
    demoTimer = null;
  }
}

function scheduleDemoAdvance() {
  clearDemoTimer();
  if (!demoActive || demoAutoPaused) return;
  demoRaf = requestAnimationFrame(() => {
    demoRaf = requestAnimationFrame(() => {
      demoRaf = 0;
      if (!demoActive || demoAutoPaused) return;
      demoTimer = setTimeout(() => {
        if (!demoActive || demoAutoPaused) return;
        if (demoIndex < DEMO_CONFIGS.length - 1) {
          applyDemoStep(demoIndex + 1);
        } else {
          demoAutoPaused = true;
          renderDemoCard();
        }
      }, DEMO_AUTO_MS);
    });
  });
}

function renderDemoCard() {
  const btn = $('demoBtn');
  const card = $('demoCard');
  if (!btn || !card) return;
  btn.setAttribute('aria-pressed', String(demoActive));
  $('demoBtnIcon').textContent = demoActive ? '⏹' : '▶';
  $('demoBtnLabel').textContent = t(demoActive ? 'demoExit' : 'demoStart');
  $('demoCloseBtn').setAttribute('aria-label', t('demoCloseAria'));
  document.body.classList.toggle('is-demo', demoActive);
  card.hidden = !demoActive;
  if (!demoActive) return;

  const steps = t('demoSteps');
  const step = steps[demoIndex] || steps[0];
  $('demoStepBadge').textContent = t('demoStepBadge', demoIndex + 1, DEMO_CONFIGS.length);
  $('demoStepTitle').textContent = step.title;
  $('demoStepWhat').textContent = step.what;
  $('demoStepPlay').textContent = step.play;
  $('demoPrevBtn').disabled = demoIndex === 0;
  $('demoNextBtn').textContent = demoIndex === DEMO_CONFIGS.length - 1 ? t('demoFinish') : t('demoNext');
  $('demoAutoHint').textContent = t(demoAutoPaused ? 'demoPaused' : 'demoAuto');
  const dots = $('demoDots').querySelectorAll('span');
  dots.forEach((dot, i) => {
    dot.classList.toggle('is-active', i === demoIndex);
    dot.classList.toggle('is-done', i < demoIndex);
  });
}

function applyDemoStep(index) {
  demoIndex = Math.max(0, Math.min(DEMO_CONFIGS.length - 1, index));
  const cfg = DEMO_CONFIGS[demoIndex];
  state.dataset = cfg.dataset;
  state.layers = cfg.layers;
  state.widths = [...cfg.widths];
  state.activation = cfg.activation;
  state.lrIndex = cfg.lrIndex;
  state.speed = cfg.speed;
  state.brush = cfg.brush;
  state.seed = cfg.seed;
  state.training = false;
  scene3d?.setTraining(false);
  scene3d?.setBrush(cfg.brush);
  rebuild({ keepPoints: false });
  if (cfg.preTrain > 0 && lab) {
    afterTrain(trainLab(lab, cfg.preTrain));
    paint(true);
  }
  state.training = cfg.training;
  scene3d?.setTraining(cfg.training);
  scene3d?.setView(cfg.view);
  renderControls();
  renderDemoCard();
  scheduleDemoAdvance();
}

function startDemo() {
  if (demoActive) return;
  preDemoSnapshot = {
    dataset: state.dataset,
    layers: state.layers,
    widths: [...state.widths],
    activation: state.activation,
    lrIndex: state.lrIndex,
    speed: state.speed,
    brush: state.brush,
    seed: state.seed,
    training: state.training,
    lab: cloneLab(lab),
    stats: { accuracy: stats.accuracy, loss: stats.loss, wrong: [...stats.wrong] },
    solvedThisRun,
    stuckShown,
    slowShown,
    coachKey,
    coachArgs: [...coachArgs],
    panelOpen,
  };
  demoActive = true;
  demoAutoPaused = false;
  if (!desktop.matches && panelOpen) {
    panelOpen = false;
    applyPanel();
  }
  applyDemoStep(0);
}

function exitDemo({ restore = true } = {}) {
  if (!demoActive) return;
  clearDemoTimer();
  demoActive = false;
  demoAutoPaused = false;
  const snap = preDemoSnapshot;
  preDemoSnapshot = null;

  if (restore && snap) {
    state.dataset = snap.dataset;
    state.layers = snap.layers;
    state.widths = [...snap.widths];
    state.activation = snap.activation;
    state.lrIndex = snap.lrIndex;
    state.speed = snap.speed;
    state.brush = snap.brush;
    state.seed = snap.seed;
    state.training = snap.training;
    lab = snap.lab;
    stats = snap.stats;
    solvedThisRun = snap.solvedThisRun;
    stuckShown = snap.stuckShown;
    slowShown = snap.slowShown;
    coachKey = snap.coachKey;
    coachArgs = snap.coachArgs;
    panelOpen = snap.panelOpen;
    if (lab) {
      scene3d?.setTraining(state.training);
      scene3d?.setBrush(state.brush);
      scene3d?.setNetwork(lab.net);
      scene3d?.setPoints(lab.points, new Set(stats.wrong));
      pushSurface(true);
    }
    scene3d?.setView('reset');
    $('coach').textContent = t(coachKey, ...coachArgs);
    applyPanel();
    renderControls();
    paint(true);
  }
  renderDemoCard();
}

function handoverDemo() {
  if (demoActive) exitDemo({ restore: false });
}

function renderChrome() {
  document.title = t('doc');
  $('langBtn').textContent = document.documentElement.lang.startsWith('zh') ? 'EN' : '中';
  $('themeBtn').textContent = document.documentElement.dataset.theme === 'light' ? '🌙' : '☀️';
  $('themeBtn').setAttribute('aria-label', t('theme'));
  $('musicBtn').textContent = audio.musicOn ? '♫' : '♪';
  $('musicBtn').setAttribute('aria-pressed', String(audio.musicOn));
  $('musicBtn').setAttribute('aria-label', t(audio.musicOn ? 'musicOn' : 'musicOff'));
  $('soundBtn').textContent = audio.sfxOn ? '🔊' : '🔇';
  $('soundBtn').setAttribute('aria-pressed', String(audio.sfxOn));
  $('soundBtn').setAttribute('aria-label', t(audio.sfxOn ? 'sfxOn' : 'sfxOff'));
  $('lrRange').setAttribute('aria-label', t('lrLabel'));
  $('stepBtn').setAttribute('aria-label', t('btnStep'));
  $('resetBtn').setAttribute('aria-label', t('btnReset'));
  for (const b of document.querySelectorAll('[data-view]')) b.setAttribute('aria-label', b.textContent.trim());
  requestAnimationFrame(updateInset);
  $('coach').textContent = t(coachKey, ...coachArgs);
  scene3d?.setLabels({ input: t('netInput'), hidden: (n) => t('netHidden', n), output: t('netOutput') });
  renderControls();
  renderLog();
  renderDemoCard();
  paint(true);
}

// ------------------------------------------------------------ actions
async function unlockAll() {
  if (unlocked) return;
  unlocked = true;
  window.cool?.stage?.('observe');
  await audio.unlock();
}

function setTraining(on) {
  state.training = on;
  scene3d?.setTraining(on);
  if (on) {
    audio.trainStart();
    setCoach('training');
    window.cool?.track?.('train-start', { dataset: state.dataset, shape: shapeText() });
  } else {
    audio.trainStop();
    if (!solvedThisRun) setCoach('paused');
  }
  renderControls();
}

$('demoBtn').addEventListener('click', async () => {
  await unlockAll();
  audio.click();
  if (demoActive) exitDemo({ restore: true });
  else startDemo();
});
$('demoCloseBtn').addEventListener('click', () => {
  audio.click();
  exitDemo({ restore: true });
});
$('demoPrevBtn').addEventListener('click', () => {
  if (!demoActive || demoIndex <= 0) return;
  audio.click();
  demoAutoPaused = true;
  clearDemoTimer();
  applyDemoStep(demoIndex - 1);
});
$('demoNextBtn').addEventListener('click', () => {
  if (!demoActive) return;
  audio.click();
  if (demoIndex >= DEMO_CONFIGS.length - 1) {
    exitDemo({ restore: true });
    return;
  }
  demoAutoPaused = true;
  clearDemoTimer();
  applyDemoStep(demoIndex + 1);
});

$('trainBtn').addEventListener('click', async () => {
  handoverDemo();
  await unlockAll();
  setTraining(!state.training);
});

$('stepBtn').addEventListener('click', async () => {
  handoverDemo();
  await unlockAll();
  audio.click();
  afterTrain(trainLab(lab, 1));
  paint(true);
});

$('resetBtn').addEventListener('click', async () => {
  handoverDemo();
  await unlockAll();
  state.seed += 1;
  rebuild();
  audio.rebuild();
  setCoach('newBrain');
  window.cool?.track?.('new-brain', { seed: state.seed });
});

for (const [id, label] of [['brushA', 0], ['brushB', 1]]) {
  $(id).addEventListener('click', async () => {
    handoverDemo();
    await unlockAll();
    state.brush = label;
    scene3d?.setBrush(label);
    audio.place(label);
    renderControls();
  });
}

for (const b of document.querySelectorAll('[data-dataset]')) {
  b.addEventListener('click', async () => {
    handoverDemo();
    await unlockAll();
    state.dataset = b.dataset.dataset;
    rebuild({ keepPoints: false });
    audio.rebuild();
    setCoach('intro_' + state.dataset);
    renderControls();
    window.cool?.track?.('change-dataset', { dataset: state.dataset });
  });
}

for (const b of document.querySelectorAll('[data-layers]')) {
  b.addEventListener('click', async () => {
    handoverDemo();
    await unlockAll();
    const n = Number(b.dataset.layers);
    if (n === state.layers) return;
    state.layers = n;
    rebuild();
    audio.rebuild();
    setCoach('newShape', shapeText());
    renderControls();
    window.cool?.track?.('change-layers', { shape: shapeText() });
  });
}

for (const b of document.querySelectorAll('.stepper__btn')) {
  b.addEventListener('click', async () => {
    handoverDemo();
    await unlockAll();
    const layer = Number(b.dataset.layer);
    const next = state.widths[layer] + Number(b.dataset.delta);
    if (next < MIN_NEURONS || next > MAX_NEURONS) { audio.nope(); return; }
    state.widths[layer] = next;
    rebuild();
    audio.click();
    setCoach('newShape', shapeText());
    renderControls();
  });
}

for (const b of document.querySelectorAll('[data-act]')) {
  b.addEventListener('click', async () => {
    handoverDemo();
    await unlockAll();
    if (b.dataset.act === state.activation) return;
    state.activation = b.dataset.act;
    rebuild();
    audio.rebuild();
    setCoach('newShape', shapeText());
    renderControls();
    window.cool?.track?.('change-activation', { activation: state.activation });
  });
}

for (const b of document.querySelectorAll('[data-speed]')) {
  b.addEventListener('click', async () => {
    handoverDemo();
    await unlockAll();
    state.speed = Number(b.dataset.speed);
    audio.click();
    renderControls();
  });
}

$('lrRange').addEventListener('input', async () => {
  handoverDemo();
  await unlockAll();
  state.lrIndex = Math.max(0, Math.min(LEARNING_RATES.length - 1, Number($('lrRange').value) | 0));
  setLearningRate(lab, LEARNING_RATES[state.lrIndex]);
  audio.click();
  renderControls();
});

$('recordBtn').addEventListener('click', async () => {
  handoverDemo();
  await unlockAll();
  const res = recordRun(records, lab);
  if (!res.ok) { audio.nope(); return; }
  records = res.records;
  store.set('records', records);
  audio.record();
  setCoach('recorded');
  $('lessonWrap').hidden = false;
  renderLog();
  window.cool?.track?.('record-run', { dataset: res.entry.dataset, shape: res.entry.shape, accuracy: Number(res.entry.accuracy.toFixed(3)) });
});

$('lessonBtn').addEventListener('click', () => {
  const body = $('lessonBody');
  body.hidden = !body.hidden;
  $('lessonArrow').textContent = body.hidden ? '▸' : '▾';
  $('lessonBtn').setAttribute('aria-expanded', String(!body.hidden));
});

for (const b of document.querySelectorAll('[data-view]')) {
  b.addEventListener('click', () => {
    handoverDemo();
    scene3d?.setView(b.dataset.view);
    audio.click();
  });
}

$('musicBtn').addEventListener('click', async () => {
  await unlockAll();
  audio.setMusic(!audio.musicOn);
  renderChrome();
});
$('soundBtn').addEventListener('click', async () => {
  await unlockAll();
  audio.setSfx(!audio.sfxOn);
  renderChrome();
});
$('langBtn').addEventListener('click', () => window.cool.preferences.toggleLang());
$('themeBtn').addEventListener('click', () => window.cool.preferences.toggleTheme());

function placeBall(hit) {
  if (!lab) return;
  if (!hit) { setCoach('offFloor'); audio.nope(); return; }
  const res = addPoint(lab.points, { x: hit.x, y: hit.y, label: state.brush });
  if (!res.ok) {
    audio.nope();
    setCoach(res.reason === 'too-many' ? 'full' : 'offFloor');
    return;
  }
  lab.points = res.points;
  const ev = evaluate(lab.net, lab.points);
  stats = ev;
  solvedThisRun = ev.accuracy >= 0.95 && solvedThisRun;
  scene3d?.setPoints(lab.points, new Set(ev.wrong));
  audio.place(state.brush);
  setCoach('placed', state.brush === 1 ? '💠 ' + t('teamB') : '🪸 ' + t('teamA'));
  paint(true);
  window.cool?.track?.('place-point', { team: state.brush === 1 ? 'B' : 'A' });
}

// ------------------------------------------------------------ boot
try {
  scene3d = createNeuralScene({
    canvas: $('scene'),
    cssVar,
    onFirstInteract: unlockAll,
    onPlace: (hit) => { handoverDemo(); placeBall(hit); },
    onInteract: handoverDemo,
  });
} catch {
  scene3d = null;
}
if (!scene3d) {
  $('nogl').hidden = false;
  $('scene').hidden = true;
}

addEventListener('themechange', () => {
  scene3d?.applyTheme();
  pushSurface(true);
});
addEventListener('resize', updateInset);

rebuild({ keepPoints: false });
applyPanel();
if (records.length) $('lessonWrap').hidden = false;

let lastTick = performance.now();
function tick(now) {
  frame += 1;
  // epochs follow wall-clock time, so slow devices learn at the same pace (60 fps = speed epochs per frame)
  const frames60 = Math.min(6, Math.max(0, (now - lastTick) / (1000 / 60)));
  lastTick = now;
  if (state.training && lab) {
    const n = Math.max(1, Math.min(state.speed * 6, Math.round(state.speed * frames60)));
    afterTrain(trainLab(lab, n));
    paint();
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

window.cool.bindI18n(I18N, {
  onChange({ kind, t: translate }) {
    t = translate;
    if (kind === 'theme') {
      scene3d?.applyTheme();
      pushSurface(true);
    }
    renderChrome();
  },
});
