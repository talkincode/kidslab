import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { LEVELS, expectedKeys, judgePrediction, cellPose, keyOf } from './model.mjs';

const I18N = {
  zh: {
    doc: '折纸打孔妙妙屋 · KidsLab', back: '返回平台', title: '折纸打孔妙妙屋',
    demoStart: '完整演示', controls: '预测台', workbench: '预测台',
    room: '房间', picked: '已选', foldsHud: '折痕',
    soundOff: '关闭声音', soundOn: '打开声音', themeLabel: '切换主题',
    roomsLabel: '纸艺房间', gridLabel: '展开纸张孔位预测',
    foldStepsLabel: '折叠步骤', clear: '清空', hint: '提示', check: '检查预测', next: '下一间',
    unfold: '拖住纸带，展开到底',
    finalKicker: '一孔，四次镜像', finalTitle: '纸上开出了十六朵花！',
    finalText: '你没有靠猜，而是在脑中把每一道折痕倒着展开。', playAgain: '再折一次',
    left: '向左', up: '向上', emptyFold: '待解锁',
    camHero: '全景', camPaper: '纸包', camBoard: '预测', camTop: '俯瞰',
    camHint: '点预测格标出孔位 · 拖空白处转动纸艺桌 · 预测正确后拖动纸带展开',
    demoWhatTag: '这是什么', demoHowTag: '怎么玩', demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始预测',
    levelLabel: (n, title) => '第 ' + n + ' 间：' + title,
    lockedLevel: '先完成前一间',
    cellLabel: (column, row, selected) => column + row + (selected ? '，已选' : ''),
    room1Kicker: '第一间 · 半折门廊', room1Title: '一折以后，孔会去哪？', room1Text: '纸的右半边向左合上，黑点是打孔位置。',
    room2Kicker: '第二间 · 四格窗', room2Title: '两道折痕，谁是谁的镜子？', room2Text: '先向左，再向上。展开时要把顺序倒过来。',
    room3Kicker: '第三间 · 八角阁楼', room3Title: '再折一次，会多出哪一排？', room3Text: '小纸包又向左折半，三次镜像会留下八个孔。',
    room4Kicker: '终极间 · 纸花穹顶', room4Title: '四折一孔，能开十六朵吗？', room4Text: '把四道折痕倒着展开，让孔位沿横竖方向连续绽放。',
    summary1: '向左折 1 次', summary2: '向左、向上，各折 1 次', summary3: '向左、向上、再向左', summary4: '左、上、左、上，共折 4 次',
    ready: '在展开图上点出你预测的孔。',
    needPick: '还没有预测。先点一个可能有孔的格子。',
    tooMany: (count) => '这一关展开后只有 ' + count + ' 个孔。先收回一些预测。',
    wrong: '有些孔没有成镜像对。红色位置要再想一想。',
    correct: '预测全对！现在拖动纸带，亲手把纸展开。',
    unfolding: '折痕正在打开，盯住每个孔的镜像位置。',
    unfolded: '展开完成！每一道折痕都复制了一组镜像孔。',
    replayReady: '这间已经解开了，还可以重新预测一次。',
    hint1: '折痕像一面镜子：找一个左右等距的位置。',
    hint2: '先把最后的横折展开，再处理竖折。',
    hint3: '三折会把一孔翻倍三次：1 → 2 → 4 → 8。',
    hint4: '看四个角落：横向四列、纵向四行会组成 16 个交点。',
    rule: '展开一折，就把已有的孔沿折痕镜像一次。',
    lessonTitle1: '第一面镜子', lesson1: '两个孔到竖折痕的距离一样远。',
    lessonTitle2: '倒着展开', lesson2: '最后折的纸要最先打开，孔位依次镜像。',
    lessonTitle3: '每折翻倍', lesson3: '孔不在折痕上时，三折一孔会展开成 8 孔。',
    lessonTitle4: '十六孔纸花', lesson4: '四次不重合的镜像让 1 个孔变成 2⁴ = 16。',
    demoSteps: [
      { title: '第 1 步：这是什么', what: '这是一间纸艺屋。桌上有一张折好的纸包，上面打了一个孔。旁边是展开后的 4×4 预测格。', how: '拖空白处可以转动桌子。点「完整演示」可以随时重看。' },
      { title: '第 2 步：折痕是镜子', what: '每折一次，纸就沿折痕合上。展开时，折痕另一侧会出现一个到折痕距离相同的镜像孔。', how: '先看纸包上的黑点，再想它关于折痕的对称位置。' },
      { title: '第 3 步：在格子上预测', what: '预测格就是完全展开的纸。列是 A 到 D，行是 1 到 4。点格子标出你认为会有孔的位置。', how: '点右侧预测台，或直接点桌上的预测格。再点一次可以取消。' },
      { title: '第 4 步：检查并展开', what: '预测对了，纸带才会打开。拖动纸带，纸会按折叠的相反顺序，一折一折地立起来再铺平。', how: '最后折上的那一折最先打开。看着孔怎样从 1 个变成 2 个、4 个。' },
      { title: '第 5 步：孔数翻倍', what: '孔不在折痕上时，每展开一折，孔数翻倍。四折之后，1 个孔会变成 16 个，像一朵纸花。', how: '四间屋子依次是 2、4、8、16 个孔。退出演示后，从第一间开始预测。' },
    ],
  },
  en: {
    doc: 'Punch & Fold House · KidsLab', back: 'Back to platform', title: 'Punch & Fold House',
    demoStart: 'Guided demo', controls: 'Predict', workbench: 'Prediction desk',
    room: 'Room', picked: 'Picked', foldsHud: 'Folds',
    soundOff: 'Turn sound off', soundOn: 'Turn sound on', themeLabel: 'Switch theme',
    roomsLabel: 'Paper rooms', gridLabel: 'Open-sheet hole prediction',
    foldStepsLabel: 'Fold steps', clear: 'Clear', hint: 'Hint', check: 'Check prediction', next: 'Next room',
    unfold: 'Drag the paper strip fully open',
    finalKicker: 'ONE PUNCH, FOUR REFLECTIONS', finalTitle: 'Sixteen Paper Blooms!',
    finalText: 'You did not guess. You unfolded every crease backward in your mind.', playAgain: 'Fold again',
    left: 'Left', up: 'Up', emptyFold: 'Locked',
    camHero: 'Overview', camPaper: 'Packet', camBoard: 'Grid', camTop: 'Top',
    camHint: 'Tap the grid to mark holes · Drag empty space to orbit · Unfold with the strip after a correct prediction',
    demoWhatTag: 'What is this', demoHowTag: 'How to play', demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Start predicting',
    levelLabel: (n, title) => 'Room ' + n + ': ' + title,
    lockedLevel: 'Finish the previous room first',
    cellLabel: (column, row, selected) => column + row + (selected ? ', selected' : ''),
    room1Kicker: 'ROOM ONE · HALF-FOLD HALL', room1Title: 'Where Does One Fold Send the Hole?', room1Text: 'The right half folds left. The black dot is the punch.',
    room2Kicker: 'ROOM TWO · FOUR-PANE WINDOW', room2Title: 'Which Holes Mirror Each Other?', room2Text: 'Fold left, then up. Reverse that order when you open it.',
    room3Kicker: 'ROOM THREE · EIGHT-SIDED LOFT', room3Title: 'One More Fold, Which Row Appears?', room3Text: 'The small packet folds left again, making eight holes after three reflections.',
    room4Kicker: 'FINAL ROOM · PAPER-BLOOM DOME', room4Title: 'Can Four Folds Bloom into Sixteen?', room4Text: 'Reverse four creases and let holes bloom across rows and columns.',
    summary1: 'Fold left once', summary2: 'Fold left, then up', summary3: 'Fold left, up, then left', summary4: 'Left, up, left, up: four folds',
    ready: 'Tap every square where you predict a hole.',
    needPick: 'No prediction yet. Tap one square that may hold a hole.',
    tooMany: (count) => 'This sheet opens to only ' + count + ' holes. Take back a few picks.',
    wrong: 'Some holes do not form mirror pairs. Rethink the red picks.',
    correct: 'Perfect prediction! Now drag the strip to unfold the paper.',
    unfolding: 'Creases are opening. Watch where every mirrored hole appears.',
    unfolded: 'Fully open! Every crease copied a reflected set of holes.',
    replayReady: 'You solved this room. You can still predict it again.',
    hint1: 'A crease acts like a mirror. Find a spot equally far across it.',
    hint2: 'Open the last horizontal fold first, then the vertical fold.',
    hint3: 'Three folds double one hole three times: 1 → 2 → 4 → 8.',
    hint4: 'Check the corners: four columns crossed with four rows make 16 spots.',
    rule: 'Opening one fold mirrors every existing hole across that crease.',
    lessonTitle1: 'The First Mirror', lesson1: 'Both holes sit the same distance from the vertical crease.',
    lessonTitle2: 'Unfold Backward', lesson2: 'The last fold opens first, reflecting the holes one step at a time.',
    lessonTitle3: 'Each Fold Doubles', lesson3: 'When no hole lies on a crease, three folds open one hole into eight.',
    lessonTitle4: 'Sixteen-Hole Bloom', lesson4: 'Four non-overlapping reflections turn 1 hole into 2^4 = 16.',
    demoSteps: [
      { title: 'Step 1: What is this', what: 'This is a paper craft room. A folded packet with one punch sits on the table, beside a 4 by 4 prediction grid.', how: 'Drag empty space to orbit. Tap Guided demo any time to watch again.' },
      { title: 'Step 2: A crease is a mirror', what: 'Each fold closes the paper along a crease. When it opens, a mirrored hole appears the same distance on the other side.', how: 'Look at the black punch, then find the spot equally far across the crease.' },
      { title: 'Step 3: Predict on the grid', what: 'The prediction grid is the fully opened sheet. Columns run A to D and rows run 1 to 4.', how: 'Tap the desk grid or the panel grid. Tap again to remove a mark.' },
      { title: 'Step 4: Check, then unfold', what: 'The strip opens only after a correct prediction. The paper lifts and lays flat, opening the last fold first.', how: 'Watch one hole become two, then four, as each crease opens.' },
      { title: 'Step 5: Every fold doubles', what: 'When no hole sits on a crease, each opening doubles the holes. Four folds turn one hole into sixteen.', how: 'The four rooms open to 2, 4, 8, and 16 holes. Leave the demo and start predicting.' },
    ],
  },
};

const SAVE_KEY = 'kidslab.punch-origami';
const SOUND_KEY = 'kidslab.sound.muted';
const COLUMNS = 'ABCD';
const $ = (s) => document.querySelector(s);
let lang = localStorage.getItem('kidslab.lang') === 'en' ? 'en' : 'zh';
if (!localStorage.getItem('kidslab.lang') && window.cool?.preferences?.lang === 'en') lang = 'en';
let theme = localStorage.getItem('kidslab.theme') === 'dark' ? 'dark' : 'light';
const t = (key, ...args) => {
  const v = I18N[lang][key];
  return typeof v === 'function' ? v(...args) : (v ?? key);
};

const els = {
  canvas: $('#stage'), nogl: $('#nogl'), demoBtn: $('#demoBtn'), panelToggleBtn: $('#panelToggleBtn'), panelCloseBtn: $('#panelCloseBtn'),
  soundBtn: $('#soundBtn'), themeBtn: $('#themeBtn'), langBtn: $('#langBtn'), sidePanel: $('#sidePanel'),
  levelNumber: $('#levelNumber'), levelKicker: $('#levelKicker'), levelTitle: $('#levelTitle'), levelText: $('#levelText'),
  levelNav: $('#levelNav'), status: $('#status'), pickedCount: $('#pickedCount'), targetCount: $('#targetCount'),
  grid: $('#predictionGrid'), unfoldPanel: $('#unfoldPanel'), slider: $('#unfoldSlider'), unfoldPercent: $('#unfoldPercent'),
  foldSummary: $('#foldSummary'), roomCode: $('#roomCode'), foldStrip: $('#foldStrip'), ruleNote: $('#ruleNote'),
  lesson: $('#lesson'), lessonTitle: $('#lessonTitle'), lessonText: $('#lessonText'), foldCount: $('#foldCount'),
  clear: $('#clearBtn'), hint: $('#hintBtn'), check: $('#checkBtn'), next: $('#nextBtn'),
  modal: $('#completeModal'), playAgain: $('#playAgainBtn'), camPresets: $('#camPresets'),
  demoCard: $('#demoCard'), demoBadge: $('#demoBadge'), demoProgress: $('#demoProgress'),
  demoCloseBtn: $('#demoCloseBtn'), demoTitle: $('#demoTitle'), demoWhat: $('#demoWhat'), demoHow: $('#demoHow'),
  demoPrevBtn: $('#demoPrevBtn'), demoNextBtn: $('#demoNextBtn'),
};

let levelIndex = 0;
let unlocked = 0;
let completed = new Set();
let selected = new Set();
let wrong = new Set();
let phase = 'predict';
let unfoldProgress = 0;
let statusMessage = { key: 'ready', tone: '', args: [] };
let webglReady = false;
let softwareGL = false;
let introFold = 1;
const demo = { active: false, step: 0, saved: null };

try {
  const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
  unlocked = Math.min(3, Math.max(0, Number(saved.unlocked) || 0));
  completed = new Set(Array.isArray(saved.completed) ? saved.completed.filter((v) => Number.isInteger(v) && v >= 0 && v <= 3) : []);
  levelIndex = unlocked;
} catch { unlocked = 0; completed = new Set(); }

const sound = {
  muted: false, context: null,
  load() { try { this.muted = ['true', '1'].includes(localStorage.getItem(SOUND_KEY)); } catch { this.muted = false; } },
  ensure() {
    if (this.muted) return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      this.context ||= new AC();
      if (this.context.state === 'suspended') this.context.resume().catch(() => {});
      return this.context;
    } catch { return null; }
  },
  setMuted(value) {
    this.muted = value;
    try { localStorage.setItem(SOUND_KEY, String(value)); } catch {}
    if (value && this.context) this.context.suspend().catch(() => {});
  },
  tone(frequency, duration, volume, type = 'triangle', delay = 0) {
    const context = this.ensure();
    if (!context || volume <= 0) return;
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  },
  pick(on) { this.tone(on ? 430 : 280, 0.08, 0.022, on ? 'triangle' : 'sine'); },
  error() { this.tone(180, 0.16, 0.034, 'sawtooth'); this.tone(130, 0.18, 0.026, 'sawtooth', 0.08); },
  success(final = false) { [440, 554, 659, final ? 988 : 784].forEach((f, i) => this.tone(f, final ? 0.32 : 0.2, 0.032, 'sine', i * 0.075)); },
  paper() { this.tone(260, 0.07, 0.016, 'triangle'); this.tone(340, 0.08, 0.014, 'triangle', 0.05); },
};
sound.load();

function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ unlocked, completed: [...completed] })); } catch {}
}
function setStatus(key, tone = '', ...args) {
  statusMessage = { key, tone, args };
  els.status.textContent = t(key, ...args);
  els.status.className = 'status' + (tone ? ' ' + tone : '');
}

const canvas = els.canvas;
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false }); }
catch { els.nogl.hidden = false; }
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
const controls = renderer ? new OrbitControls(camera, canvas) : null;
if (controls) {
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.minDistance = 5;
  controls.maxDistance = 24;
  controls.enablePan = false;
}

function detectSoftware() {
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const raw = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return /swiftshader|llvmpipe|software|mesa offscreen/i.test(String(raw || ''));
  } catch { return false; }
}
function std(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.02, ...extra });
}

const paperRoot = new THREE.Group();
const boardRoot = new THREE.Group();
scene.add(paperRoot, boardRoot);
const cells = [];
const boardCells = [];
const holeMeshes = [];
const markMeshes = [];

function labelSprite(text, color = '#3b2a1c') {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.font = '700 78px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 64, 70);
  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(0.42, 0.42, 1);
  return sp;
}

function buildRoom() {
  scene.background = new THREE.Color(theme === 'dark' ? 0x1c2430 : 0xf0e2cf);
  scene.add(new THREE.HemisphereLight(0xfff6e8, 0x8a6a48, 1.05));
  const key = new THREE.DirectionalLight(0xfff1d6, 1.2);
  key.position.set(4, 9, 6);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xdde8ff, 0.38);
  fill.position.set(-6, 4, -2);
  scene.add(fill);

  const floor = new THREE.Mesh(new THREE.CircleGeometry(18, 48), std(theme === 'dark' ? 0x2a211c : 0xd7b48a));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.46;
  scene.add(floor);

  const table = new THREE.Mesh(new THREE.CylinderGeometry(6.6, 6.9, 0.38, 56), std(0xb07a45));
  table.position.y = -0.22;
  scene.add(table);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(6.55, 0.08, 10, 56), std(0x8a5a30, { metalness: 0.15, roughness: 0.4 }));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = -0.02;
  scene.add(rim);

  const mat = new THREE.Mesh(new THREE.CylinderGeometry(5.7, 5.7, 0.04, 48), std(0xf6efe2));
  mat.position.y = 0.0;
  scene.add(mat);

  const punchTool = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.7, 16), std(0xc45c4a, { metalness: 0.25, roughness: 0.35 }));
  body.position.y = 0.45;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), std(0xe7c27a, { metalness: 0.4, roughness: 0.3 }));
  head.position.y = 0.86;
  punchTool.add(body, head);
  punchTool.position.set(-4.3, 0.02, 2.6);
  scene.add(punchTool);

  const cellGeo = new THREE.BoxGeometry(0.96, 0.03, 0.96);
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      const mesh = new THREE.Mesh(cellGeo, std(0xfff8ea, { side: THREE.DoubleSide }));
      const edge = new THREE.LineSegments(new THREE.EdgesGeometry(cellGeo), new THREE.LineBasicMaterial({ color: 0xc4a882 }));
      mesh.add(edge);
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 18), std(0x2a211c));
      hole.position.y = 0.03;
      hole.visible = false;
      mesh.add(hole);
      paperRoot.add(mesh);
      cells.push({ c, r, mesh, hole });
    }
  }

  const boardGeo = new THREE.BoxGeometry(0.9, 0.05, 0.9);
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      const mesh = new THREE.Mesh(boardGeo, std(0xfffdf6));
      mesh.position.set(c - 1.5, 0.05, r - 1.5);
      mesh.userData.cell = c + ',' + r;
      const mark = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 18), std(0xd4533e));
      mark.position.y = 0.06;
      mark.visible = false;
      mesh.add(mark);
      boardRoot.add(mesh);
      boardCells.push({ c, r, mesh, mark, key: c + ',' + r });
    }
  }
  const boardBase = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.08, 4.3), std(0xe7d3b0));
  boardBase.position.y = -0.01;
  boardRoot.add(boardBase);
  for (let i = 0; i < 4; i += 1) {
    const col = labelSprite(COLUMNS[i]);
    col.position.set(i - 1.5, 0.28, -2.35);
    boardRoot.add(col);
    const row = labelSprite(String(i + 1));
    row.position.set(-2.35, 0.28, i - 1.5);
    boardRoot.add(row);
  }
  layoutRoots();
}

function portraitBoost() { return camera.aspect < 0.85; }
function applyPacketScale() {
  const level = LEVELS[levelIndex];
  const folded = 1 - visualUnfold();
  const boost = level.folds.length >= 4 ? (portraitBoost() ? 1.25 : 1.85) : level.folds.length >= 3 ? 1.3 : 1;
  const extra = 1 + (boost - 1) * Math.max(0, Math.min(1, folded));
  const portrait = camera.aspect < 0.85;
  const base = portrait ? 0.92 : 1.22;
  paperRoot.scale.setScalar(base * extra);
}

function layoutRoots() {
  const portrait = camera.aspect < 0.85;
  if (portrait) {
    const tight = LEVELS[levelIndex].folds.length >= 4;
    paperRoot.position.set(tight ? 0.55 : 0.45, 0.16, tight ? 0.15 : -0.85);
    paperRoot.scale.setScalar(0.92);
    boardRoot.position.set(0.02, 0.08, 3.15);
    boardRoot.scale.setScalar(0.86);
  } else {
    paperRoot.position.set(-3.05, 0.16, 0.55);
    paperRoot.scale.setScalar(1.22);
    boardRoot.position.set(-0.55, 0.08, 0.45);
    boardRoot.scale.setScalar(0.82);
  }
  applyPacketScale();
}

let demoUnfold = 0;
const demoMarks = new Set();
let introStart = performance.now();

function visualUnfold() {
  if (demo.active) return demoUnfold;
  if (phase === 'predict') return introFold;
  return unfoldProgress / 100;
}

function syncPaper() {
  applyPacketScale();
  const level = LEVELS[levelIndex];
  const unfold = visualUnfold();
  const expected = expectedKeys(level);
  const basis = new THREE.Matrix4();
  cells.forEach((cell) => {
    const pose = cellPose(level.folds, cell.c, cell.r, unfold);
    const x = new THREE.Vector3(...pose.ax);
    const y = new THREE.Vector3(...pose.up);
    const z = new THREE.Vector3(...pose.az);
    basis.makeBasis(x, y, z);
    cell.mesh.quaternion.setFromRotationMatrix(basis);
    cell.mesh.position.set(pose.x, pose.y + 0.16, pose.z);
    const key = cell.c + ',' + cell.r;
    const punched = key === keyOf(level.punch);
    const opened = expected.has(key) && unfold > 0.02;
    cell.hole.visible = punched || opened;
    cell.mesh.material.color.set(pose.flipped ? 0xf3e2c4 : 0xfff8ea);
  });

  boardCells.forEach((cell) => {
    const on = selected.has(cell.key) && phase === 'predict' && !demo.active;
    const bad = wrong.has(cell.key) && phase === 'predict';
    const revealed = phase !== 'predict' && expected.has(cell.key) && unfoldProgress > 0;
    const demoMark = demo.active && demoMarks.has(cell.key);
    cell.mark.visible = on || bad || revealed || demoMark;
    cell.mark.material.color.set(bad ? 0xc43c3c : (revealed ? 0x1f8a5b : 0xd4533e));
    cell.mesh.material.color.set(cell.mark.visible ? 0xffe7c8 : 0xfffdf6);
  });
}

function isPortrait() { return camera.aspect < 0.85; }
function setCameraPreset(name) {
  const portrait = isPortrait();
  const presets = portrait ? {
    hero: { pos: [0.0, 10.4, 9.4], look: [0, 0.0, 0.7] },
    paper: { pos: [0, 8.2, 4.2], look: [0, 0.2, -2.2] },
    board: { pos: [0, 8.4, 8.6], look: [0, 0.1, 2.4] },
    top: { pos: [0, 16, 0.4], look: [0, 0, 0.2] },
  } : {
    hero: { pos: [-1.15, 7.4, 8.8], look: [-1.15, 0.1, 0.3] },
    paper: { pos: [-2.4, 6.2, 6.4], look: [-2.5, 0.3, 0.2] },
    board: { pos: [2.4, 6.4, 6.6], look: [2.3, 0.2, 0.3] },
    top: { pos: [0, 14, 0.3], look: [0, 0, 0] },
  };
  const p = presets[name] || presets.hero;
  camera.position.set(...p.pos);
  if (controls) { controls.target.set(...p.look); controls.update(); }
  else camera.lookAt(...p.look);
  els.camPresets.querySelectorAll('.cam-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.cam === name));
}

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  layoutRoots();
  if (!renderer) return;
  const dpr = softwareGL ? 1 : Math.min(2, window.devicePixelRatio || 1);
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  setCameraPreset(els.camPresets.querySelector('.cam-btn.is-active')?.dataset.cam || 'hero');
}

function buildGrid() {
  els.grid.replaceChildren();
  for (let row = 0; row < 4; row += 1) {
    for (let column = 0; column < 4; column += 1) {
      const key = column + ',' + row;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'cell';
      button.dataset.cell = key;
      button.setAttribute('role', 'gridcell');
      button.addEventListener('click', () => toggleCell(key));
      els.grid.append(button);
    }
  }
}

function renderGrid() {
  const expected = expectedKeys(LEVELS[levelIndex]);
  const revealCount = Math.round(expected.size * (unfoldProgress / 100));
  const revealed = [...expected].sort().slice(0, revealCount);
  [...els.grid.children].forEach((button, index) => {
    const key = button.dataset.cell;
    const column = index % 4;
    const row = Math.floor(index / 4);
    button.classList.toggle('selected', selected.has(key) && phase === 'predict');
    button.classList.toggle('wrong', wrong.has(key) && phase === 'predict');
    button.classList.toggle('revealed', revealed.includes(key) && phase !== 'predict');
    button.disabled = phase !== 'predict';
    button.setAttribute('aria-pressed', String(selected.has(key)));
    button.setAttribute('aria-label', t('cellLabel', COLUMNS[column], row + 1, selected.has(key)));
  });
}

function renderNav() {
  els.levelNav.replaceChildren();
  LEVELS.forEach((level, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'level-btn' + (index === levelIndex ? ' current' : '') + (completed.has(index) ? ' done' : '');
    button.textContent = String(index + 1).padStart(2, '0');
    button.disabled = index > unlocked;
    button.setAttribute('aria-label', index > unlocked ? t('lockedLevel') : t('levelLabel', index + 1, t('room' + (index + 1) + 'Title')));
    button.addEventListener('click', () => switchLevel(index));
    els.levelNav.append(button);
  });
}

function renderFolds() {
  const level = LEVELS[levelIndex];
  els.foldStrip.replaceChildren();
  for (let index = 0; index < 4; index += 1) {
    const fold = level.folds[index];
    const item = document.createElement('div');
    item.className = 'fold-step' + (fold ? '' : ' empty');
    if (fold) {
      const vertical = fold.startsWith('v');
      item.innerHTML = '<span aria-hidden="true">' + (vertical ? '←' : '↑') + '</span><b>' + t(vertical ? 'left' : 'up') + '</b>';
    } else {
      item.innerHTML = '<span aria-hidden="true">·</span><b>' + t('emptyFold') + '</b>';
    }
    els.foldStrip.append(item);
  }
}

function render() {
  const level = LEVELS[levelIndex];
  document.body.dataset.state = phase;
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = t('doc');
  document.querySelectorAll('[data-t]').forEach((node) => {
    const value = t(node.dataset.t);
    if (typeof value === 'string') node.textContent = value;
  });
  els.langBtn.textContent = lang === 'zh' ? 'EN' : '中';
  els.themeBtn.textContent = theme === 'light' ? '🌙' : '☀️';
  els.themeBtn.setAttribute('aria-label', t('themeLabel'));
  els.soundBtn.textContent = sound.muted ? '🔇' : '🔊';
  els.soundBtn.setAttribute('aria-pressed', String(sound.muted));
  els.soundBtn.setAttribute('aria-label', sound.muted ? t('soundOn') : t('soundOff'));
  els.levelNav.setAttribute('aria-label', t('roomsLabel'));
  els.grid.setAttribute('aria-label', t('gridLabel'));
  els.foldStrip.setAttribute('aria-label', t('foldStepsLabel'));
  els.levelNumber.textContent = String(levelIndex + 1).padStart(2, '0');
  els.levelKicker.textContent = t('room' + (levelIndex + 1) + 'Kicker');
  els.levelTitle.textContent = t('room' + (levelIndex + 1) + 'Title');
  els.levelText.textContent = t('room' + (levelIndex + 1) + 'Text');
  els.foldSummary.textContent = t('summary' + (levelIndex + 1));
  els.roomCode.textContent = level.code;
  els.foldCount.textContent = String(level.folds.length);
  els.ruleNote.textContent = t('rule');
  els.lessonTitle.textContent = t('lessonTitle' + (levelIndex + 1));
  els.lessonText.textContent = t('lesson' + (levelIndex + 1));
  els.slider.value = String(unfoldProgress);
  els.unfoldPercent.textContent = unfoldProgress + '%';
  els.clear.disabled = phase !== 'predict' || demo.active;
  els.hint.disabled = phase !== 'predict' || demo.active;
  els.check.hidden = phase !== 'predict';
  els.next.hidden = phase !== 'done' || levelIndex === LEVELS.length - 1;
  els.unfoldPanel.hidden = phase === 'predict' || phase === 'done';
  els.lesson.hidden = phase !== 'done';
  els.targetCount.textContent = String(expectedKeys(level).size);
  els.pickedCount.textContent = String(selected.size);
  setStatus(statusMessage.key, statusMessage.tone, ...statusMessage.args);
  renderGrid();
  renderNav();
  renderFolds();
  syncPaper();
}

function toggleCell(key) {
  if (phase !== 'predict' || demo.active) return;
  wrong.clear();
  if (selected.has(key)) selected.delete(key);
  else selected.add(key);
  setStatus(completed.has(levelIndex) ? 'replayReady' : 'ready');
  sound.pick(selected.has(key));
  window.cool?.track?.('predict_hole', { room: levelIndex + 1, selected: selected.has(key) });
  render();
}
function clearPrediction() {
  if (phase !== 'predict' || demo.active) return;
  selected.clear();
  wrong.clear();
  setStatus('ready');
  sound.paper();
  render();
}
function checkPrediction() {
  if (phase !== 'predict' || demo.active) return;
  const result = judgePrediction(selected, LEVELS[levelIndex]);
  if (!result.ok) {
    wrong = new Set(result.wrong);
    setStatus(result.reason, 'bad', ...(result.count ? [result.count] : []));
    sound.error();
    if (result.reason === 'wrong') window.cool?.track?.('check_prediction', { room: levelIndex + 1, correct: false });
    render();
    return;
  }
  phase = 'unfold';
  wrong.clear();
  unfoldProgress = 0;
  introFold = 0;
  setStatus('correct', 'good');
  sound.success();
  window.cool?.track?.('check_prediction', { room: levelIndex + 1, correct: true });
  render();
  els.slider.focus();
}
function finishLevel() {
  if (phase === 'done') return;
  phase = 'done';
  unfoldProgress = 100;
  completed.add(levelIndex);
  unlocked = Math.max(unlocked, Math.min(LEVELS.length - 1, levelIndex + 1));
  save();
  setStatus('unfolded', 'good');
  sound.success(levelIndex === LEVELS.length - 1);
  window.cool?.stage?.('fold-room-' + (levelIndex + 1));
  window.cool?.track?.('unfold_paper', { room: levelIndex + 1, holes: expectedKeys(LEVELS[levelIndex]).size });
  if (levelIndex === LEVELS.length - 1) {
    window.cool?.complete?.();
    setTimeout(() => {
      if (demo.active) return;
      els.modal.hidden = false;
      els.playAgain.focus();
    }, 260);
  }
  render();
}
function switchLevel(index) {
  if (index > unlocked || demo.active) return;
  levelIndex = index;
  selected = new Set();
  wrong = new Set();
  phase = 'predict';
  unfoldProgress = 0;
  introFold = 1;
  introStart = performance.now();
  statusMessage = { key: completed.has(index) ? 'replayReady' : 'ready', tone: '', args: [] };
  sound.paper();
  window.cool?.stage?.('fold-room-' + (index + 1));
  render();
}

function snapshot() {
  return {
    levelIndex, unlocked, completed: [...completed], selected: [...selected], wrong: [...wrong],
    phase, unfoldProgress, introFold, statusMessage: { ...statusMessage, args: [...statusMessage.args] },
    modalHidden: els.modal.hidden,
  };
}
function restore(saved) {
  if (!saved) return;
  levelIndex = saved.levelIndex;
  unlocked = saved.unlocked;
  completed = new Set(saved.completed);
  selected = new Set(saved.selected);
  wrong = new Set(saved.wrong);
  phase = saved.phase;
  unfoldProgress = saved.unfoldProgress;
  introFold = saved.introFold;
  statusMessage = saved.statusMessage;
  els.modal.hidden = saved.modalHidden;
  demoMarks.clear();
  render();
}
function applyDemoStep(i) {
  demo.step = i;
  levelIndex = i >= 4 ? 3 : 0;
  phase = 'predict';
  unfoldProgress = 0;
  selected = new Set();
  wrong = new Set();
  demoMarks.clear();
  els.modal.hidden = true;
  if (i === 0) demoUnfold = 0;
  if (i === 1) demoUnfold = 0.45;
  if (i === 2) {
    demoUnfold = 0;
    ['0,1', '3,1'].forEach((k) => demoMarks.add(k));
  }
  if (i === 3) { demoUnfold = 0.55; phase = 'unfold'; unfoldProgress = 55; }
  if (i === 4) { demoUnfold = 1; phase = 'done'; unfoldProgress = 100; }
  const steps = t('demoSteps');
  const s = steps[demo.step];
  els.demoBadge.textContent = (demo.step + 1) + ' / ' + steps.length;
  els.demoTitle.textContent = s.title;
  els.demoWhat.textContent = s.what;
  els.demoHow.textContent = s.how;
  els.demoProgress.querySelectorAll('.demo-seg').forEach((seg, idx) => {
    seg.classList.toggle('is-done', idx < demo.step);
    seg.classList.toggle('is-active', idx === demo.step);
  });
  els.demoPrevBtn.disabled = demo.step === 0;
  els.demoNextBtn.innerHTML = demo.step === steps.length - 1 ? '<span>' + t('demoFinish') + '</span> ✓' : '<span>' + t('demoNext') + '</span> →';
  render();
}
function startDemo() {
  if (!demo.active) demo.saved = snapshot();
  demo.active = true;
  els.sidePanel.classList.remove('is-open');
  els.panelToggleBtn.setAttribute('aria-expanded', 'false');
  els.demoCard.hidden = false;
  els.modal.hidden = true;
  applyDemoStep(0);
  setCameraPreset('hero');
}
function stopDemo() {
  demo.active = false;
  els.demoCard.hidden = true;
  restore(demo.saved);
  setCameraPreset('hero');
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
function onCanvasClick(event) {
  if (demo.active || phase !== 'predict' || !renderer) return;
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(boardCells.map((c) => c.mesh), false);
  if (hits[0]) toggleCell(hits[0].object.userData.cell);
}

if (renderer) {
  softwareGL = detectSoftware();
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  if (!softwareGL) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  }
  buildRoom();
  webglReady = true;
}

buildGrid();
resize();
window.addEventListener('resize', resize);
canvas.addEventListener('click', onCanvasClick);

els.clear.addEventListener('click', clearPrediction);
els.hint.addEventListener('click', () => {
  if (phase !== 'predict' || demo.active) return;
  sound.paper();
  setStatus('hint' + (levelIndex + 1));
});
els.check.addEventListener('click', checkPrediction);
els.next.addEventListener('click', () => switchLevel(Math.min(LEVELS.length - 1, levelIndex + 1)));
els.slider.addEventListener('pointerdown', () => sound.paper());
els.slider.addEventListener('input', () => {
  if (demo.active) return;
  unfoldProgress = Number(els.slider.value);
  setStatus(unfoldProgress === 100 ? 'unfolded' : 'unfolding', unfoldProgress === 100 ? 'good' : '');
  if (unfoldProgress === 100) finishLevel();
  else render();
});
els.soundBtn.addEventListener('click', () => {
  sound.setMuted(!sound.muted);
  render();
  if (!sound.muted) sound.pick(true);
});
els.langBtn.addEventListener('click', () => {
  lang = lang === 'zh' ? 'en' : 'zh';
  try { localStorage.setItem('kidslab.lang', lang); } catch {}
  window.cool?.preferences?.setLang?.(lang);
  render();
});
els.themeBtn.addEventListener('click', () => {
  theme = theme === 'light' ? 'dark' : 'light';
  try { localStorage.setItem('kidslab.theme', theme); } catch {}
  window.cool?.preferences?.setTheme?.(theme);
  document.documentElement.dataset.theme = theme;
  if (scene.background) scene.background.set(theme === 'dark' ? 0x1c2430 : 0xf0e2cf);
  render();
});
els.playAgain.addEventListener('click', () => {
  els.modal.hidden = true;
  switchLevel(0);
});
els.demoBtn.addEventListener('click', () => { if (demo.active) stopDemo(); else startDemo(); });
els.demoCloseBtn.addEventListener('click', stopDemo);
els.demoPrevBtn.addEventListener('click', () => { if (demo.step > 0) applyDemoStep(demo.step - 1); });
els.demoNextBtn.addEventListener('click', () => {
  if (demo.step >= t('demoSteps').length - 1) stopDemo();
  else applyDemoStep(demo.step + 1);
});
els.panelToggleBtn.addEventListener('click', () => {
  const open = !els.sidePanel.classList.contains('is-open');
  els.sidePanel.classList.toggle('is-open', open);
  els.panelToggleBtn.setAttribute('aria-expanded', String(open));
});
els.panelCloseBtn.addEventListener('click', () => {
  els.sidePanel.classList.remove('is-open');
  els.panelToggleBtn.setAttribute('aria-expanded', 'false');
});
els.camPresets.addEventListener('click', (e) => {
  const b = e.target.closest('.cam-btn');
  if (b) setCameraPreset(b.dataset.cam);
});
window.cool?.preferences?.subscribe?.((change) => {
  if (change?.kind === 'lang') lang = change.value === 'en' ? 'en' : 'zh';
  if (change?.kind === 'theme') {
    theme = change.value === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
  }
  render();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && sound.context?.state === 'running') sound.context.suspend().catch(() => {});
});

window.__PUNCH__ = {
  getState: () => ({ levelIndex, phase, unfoldProgress, selected: [...selected], demo: demo.active, introFold }),
  webgl: () => webglReady,
  cellScreen: (key) => {
    const cell = boardCells.find((c) => c.key === key);
    if (!cell) return null;
    const v = cell.mesh.getWorldPosition(new THREE.Vector3()).project(camera);
    const rect = canvas.getBoundingClientRect();
    return { x: rect.left + (v.x * 0.5 + 0.5) * rect.width, y: rect.top + (-v.y * 0.5 + 0.5) * rect.height };
  },
};

function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  if (!demo.active && phase === 'predict' && introStart) {
    const u = Math.min(1, (now - introStart) / 1600);
    introFold = 1 - u;
    if (u >= 1) introStart = 0;
  }
  syncPaper();
  controls?.update();
  renderer.render(scene, camera);
}
render();
requestAnimationFrame(frame);
