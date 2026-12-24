import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import {
  ANIMALS,
  LEVELS,
  getLevelById,
  getAnimal,
  boxDims,
  getPeers,
  findConflicts,
  getCandidates,
  findDeductionHint,
  computeProgress,
  createGameState,
  placeValue,
  toggleNote,
  eraseCell,
  undoMove,
  resetBoard,
  computeStars,
} from './model.mjs';

/* ================= Storage & Preferences ================= */
const STORAGE_KEY = 'kidslab.sudoku-zoo.v3';

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        stars: parsed.stars || {},
        sound: parsed.sound !== false,
      };
    }
  } catch { /* ignore */ }
  return { stars: {}, sound: true };
}

function saveProgress(data) {
  if (demo.active) return; // Never pollute localStorage during Guided Demo
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch { /* ignore */ }
}

const persisted = loadProgress();
let lang = localStorage.getItem('kidslab.lang') === 'en' ? 'en' : 'zh';
let theme = localStorage.getItem('kidslab.theme') === 'dark' ? 'dark' : 'light';
let soundOn = persisted.sound;

/* ================= I18N ================= */
const I18N = {
  zh: {
    docTitle: '🧩 数独动物园 · KidsLab',
    back: '返回平台',
    title: '数独动物园',
    demoStart: '完整演示',
    demoStop: '退出演示',
    controls: '控制台',
    langBtn: 'EN',
    nogl: '当前环境不支持 WebGL 3D 渲染，仍可通过右侧控制台完成全部数独推理与闯关。',
    hudPark: '当前园区',
    hudProgress: '入住进度',
    hudStatus: '园区状态',
    statusOk: '一切和谐',
    statusConflict: (n) => `${n} 处重复冲突`,
    statusSolved: '开园大吉！',
    levelsTitle: '🗺️ 阶梯园区',
    trayTitle: '🐾 安排动物入住',
    noteMode: '✏️ 笔记',
    numMode: '🔢 数字',
    hint: '推理提示',
    applyHint: '填入提示',
    undo: '撤销',
    erase: '擦除',
    newGame: '换一题',
    reset: '重置',
    miniMapTitle: '📐 棋盘速览',
    miniMapHint: '点击与 3D 联动',
    nextPark: '下一座园区 →',
    replay: '再来一局',
    coachName: '园长胖达',
    coachWelcome: '点击 3D 草坪上的空笼舍，观察蓝光标记的同行、同列、同宫，再安排小动物入住吧！',
    coachLocked: '这座石雕木座上的小动物是初始线索，不能移动哦～',
    coachSelectEmpty: (r, c, cands) => `已选中第 ${r} 行第 ${c} 列空笼舍。当前无冲突候选：${cands}。`,
    coachSelectFilled: (r, c, name) => `第 ${r} 行第 ${c} 列住着 ${name}。可以替换或点「擦除」。`,
    coachPlaced: (name) => `${name} 开心地住进了笼舍！继续观察下一格吧～`,
    coachConflict: (name) => `哎呀！${name} 在同行、同列或同园区里遇到重复同伴了，红弧线已经标出冲突位置！`,
    coachNote: '已更新该笼舍的候选笔记小圆点，帮你缩小推理范围。',
    coachHintNaked: (r, c, name) => `推理提示：第 ${r} 行第 ${c} 列的同伴已经排除了其他所有动物，这里唯一只能住 ${name}！`,
    coachHintHidden: (r, c, name) => `排除法提示：在这个区域里，${name} 只能住进第 ${r} 行第 ${c} 列的闪烁笼舍！`,
    coachHintMrv: (r, c, count) => `推理提示：第 ${r} 行第 ${c} 列最容易突破，只剩 ${count} 种可能！`,
    coachHintFixConflict: '先处理当前红弧线标出的重复冲突动物，再使用推理提示哦！',
    coachSolved: '太棒了！每行、每列、每个园区都集齐了所有动物且零重复，动物园正式开园！',
    winTitle: '动物园开园啦！',
    winDesc: (m, h) => `重复冲突 ${m} 次 · 推理提示 ${h} 次`,
    demoWhatTag: '这是什么',
    demoHowTag: '怎么玩',
    demoPrev: '← 上一步',
    demoNext: '下一步 →',
    demoDone: '完成体验 ✓',
    demoAuto: '自动演示中',
    demoPaused: '已暂停自动切换',
    demoSteps: [
      {
        title: '1. 欢迎来到 3D 数独动物园',
        what: '这是一座由阳光草坪与原木围栏搭起的 3D 动物园棋盘。站在石雕底座上的是初始固定动物，空草坪正等着你安排新伙伴入住。',
        how: '拖动画面可 360° 环视园区，滚轮缩放视角；也可以随时切换 4×4、6×6 和 9×9 五大阶梯园区。',
      },
      {
        title: '2. 三大规则：行、列、宫不重复',
        what: '点击任意笼舍时，棋盘会用柔和蓝光同时照亮它所在的「同一行、同一列、同一个原木围栏园区」。',
        how: '数独的铁律很简单：在亮起的三条约束范围内，每种小动物都只能出现一次！',
      },
      {
        title: '3. 重复冲突与 3D 红弧预警',
        what: '如果把同一只动物放进已有同伴的行、列或园区，两只冲突动物底座会亮起红环，空中还会拉出醒目的红色预警弧线。',
        how: '看到红弧线别慌，点「撤销」或「擦除」，或者直接换成另一种动物即可化解冲突。',
      },
      {
        title: '4. 排除法：锁定唯一候选',
        what: '开启「推理提示」后，金色菱形会锁定最关键的空笼舍，并拉出青色光束指向同行、同列、同宫里已经占位的同伴动物。',
        how: '把光束指出的已出现动物全部排除，剩下的那一只就是唯一答案，无需瞎猜！',
      },
      {
        title: '5. 候选笔记与高阶园区挑战',
        what: '点击右侧「✏️ 笔记」可在空草坪角落放上候选圆点；点「🔢 数字」还能切换数字标牌，从 4×4 一路闯关到 9×9 传奇冰雪峰！',
        how: '现在演示结束，点击「完成体验」即可回到你的棋盘，亲手安排小动物入住吧！',
      },
    ],
  },
  en: {
    docTitle: '🧩 Sudoku Zoo · KidsLab',
    back: 'Platform',
    title: 'Sudoku Zoo',
    demoStart: 'Guided Demo',
    demoStop: 'Exit Demo',
    controls: 'Controls',
    langBtn: '中文',
    nogl: 'WebGL 3D is unavailable in this environment. You can still play the full Sudoku logic puzzle via the control panel.',
    hudPark: 'Current Park',
    hudProgress: 'Progress',
    hudStatus: 'Park Status',
    statusOk: 'All Harmonious',
    statusConflict: (n) => `${n} Conflict${n > 1 ? 's' : ''}`,
    statusSolved: 'Park Open!',
    levelsTitle: '🗺️ Zoo Tiers',
    trayTitle: '🐾 Place Animals',
    noteMode: '✏️ Notes',
    numMode: '🔢 Numbers',
    hint: 'Deduction',
    applyHint: 'Fill Hint',
    undo: 'Undo',
    erase: 'Erase',
    newGame: 'New',
    reset: 'Reset',
    miniMapTitle: '📐 Board Map',
    miniMapHint: 'Synced with 3D',
    nextPark: 'Next Park →',
    replay: 'Play Again',
    coachName: 'Keeper Panda',
    coachWelcome: 'Tap any empty grass pen in 3D to highlight its row, column, and fenced box, then pick an animal!',
    coachLocked: 'Animals on stone-carved pedestals are fixed clues and cannot be moved.',
    coachSelectEmpty: (r, c, cands) => `Selected Row ${r}, Col ${c}. Valid candidates: ${cands}.`,
    coachSelectFilled: (r, c, name) => `Row ${r}, Col ${c} houses ${name}. Replace it or tap Erase.`,
    coachPlaced: (name) => `${name} happily moved into the pen! Keep deducing!`,
    coachConflict: (name) => `Oops! ${name} duplicates a peer in its row, column, or pen — follow the red warning arc!`,
    coachNote: 'Updated candidate note pips on the grass tile to narrow down your deduction.',
    coachHintNaked: (r, c, name) => `Deduction: Peers of Row ${r}, Col ${c} rule out every other animal — only ${name} fits!`,
    coachHintHidden: (r, c, name) => `Hidden Single: In this unit, ${name} has only one legal spot at Row ${r}, Col ${c}!`,
    coachHintMrv: (r, c, count) => `Deduction: Row ${r}, Col ${c} is easiest to crack with only ${count} choices left!`,
    coachHintFixConflict: 'Resolve the red conflict arc first before requesting a deduction hint!',
    coachSolved: 'Bravo! Every row, column, and fenced pen has each animal exactly once. The Zoo is open!',
    winTitle: 'Zoo Grand Opening!',
    winDesc: (m, h) => `Conflicts: ${m} · Hints: ${h}`,
    demoWhatTag: 'What it is',
    demoHowTag: 'How to play',
    demoPrev: '← Prev',
    demoNext: 'Next →',
    demoDone: 'Finish ✓',
    demoAuto: 'Auto-advancing',
    demoPaused: 'Auto-advance paused',
    demoSteps: [
      {
        title: '1. Welcome to 3D Sudoku Zoo',
        what: 'A sunlit 3D miniature zoo board with wooden fences dividing each pen. Animals on carved stone pedestals are fixed clues; empty grass tiles await your placements.',
        how: 'Drag to orbit 360°, scroll to zoom, and switch freely among 5 tiers from 4×4 Pet Village up to 9×9 Legendary Peak.',
      },
      {
        title: '2. Row, Column & Box Constraints',
        what: 'Selecting any tile illuminates its entire Row, Column, and Wooden-Fenced Pen with a soft cyan glow band.',
        how: 'The golden rule: no animal may repeat anywhere along those three highlighted zones!',
      },
      {
        title: '3. Conflict Detection & 3D Red Arcs',
        what: 'Placing a duplicate animal lights up pulsing red rings on both pedestals and launches a bright red warning arc between them.',
        how: 'Tap Undo or Erase, or pick a different animal to clear the conflict immediately.',
      },
      {
        title: '4. Elimination & Unique Candidates',
        what: 'Deduction Hint spotlights a key empty pen with a golden beacon and draws teal guide beams from the peer animals that rule out all other choices.',
        how: 'Eliminate the beamed animals to prove the single remaining animal — pure logic, zero guessing!',
      },
      {
        title: '5. Candidate Notes & Larger Parks',
        what: 'Toggle ✏️ Notes to place colored candidate pips on empty tiles, or 🔢 Numbers for classic numeral badges as you climb to 6×6 and 9×9.',
        how: 'Tap Finish to return to your own board and start housing every animal!',
      },
    ],
  },
};

const T = () => I18N[lang];

/* ================= Procedural WebAudio SFX ================= */
let audioCtx = null;
function playTone(freq, dur = 0.11, type = 'sine', vol = 0.08, delay = 0) {
  if (!soundOn) return;
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const t0 = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch { /* ignore */ }
}

const sfx = {
  select: () => playTone(520, 0.07, 'triangle', 0.05),
  place: () => { playTone(587, 0.09, 'triangle', 0.08); playTone(784, 0.11, 'sine', 0.07, 0.06); },
  conflict: () => { playTone(210, 0.14, 'sawtooth', 0.06); playTone(165, 0.18, 'sawtooth', 0.05, 0.09); },
  hint: () => { playTone(659, 0.1, 'sine', 0.07); playTone(880, 0.14, 'sine', 0.07, 0.07); },
  erase: () => playTone(340, 0.08, 'sine', 0.05),
  win: () => { [523, 659, 784, 1046].forEach((f, i) => playTone(f, 0.22, 'triangle', 0.08, i * 0.09)); },
};

/* ================= Game State ================= */
let game = createGameState('l1');
let seedCounter = 1;
let coachMood = 'normal'; // normal | warn | hint
let coachMsg = '';

const demo = {
  active: false,
  step: 0,
  paused: false,
  timer: null,
  savedGame: null,
  savedCam: null,
};

/* ================= DOM Elements ================= */
const $ = (id) => document.getElementById(id);
const sceneEl = $('scene');
const noglEl = $('nogl');
const sidePanel = $('sidePanel');
const panelToggleBtn = $('panelToggleBtn');
const demoBtn = $('demoBtn');
const soundBtn = $('soundBtn');
const themeBtn = $('themeBtn');
const langBtn = $('langBtn');
const hudLevel = $('hudLevel');
const hudProgress = $('hudProgress');
const hudStatus = $('hudStatus');
const hudStatusChip = $('hudStatusChip');
const levelPillsEl = $('levelPills');
const levelSubEl = $('levelSub');
const coachBoxEl = $('coachBox');
const coachTitleEl = $('coachTitle');
const coachTextEl = $('coachText');
const animalTrayEl = $('animalTray');
const noteModeBtn = $('noteModeBtn');
const numModeBtn = $('numModeBtn');
const hintBtn = $('hintBtn');
const applyHintBtn = $('applyHintBtn');
const undoBtn = $('undoBtn');
const eraseBtn = $('eraseBtn');
const newBtn = $('newBtn');
const resetBtn = $('resetBtn');
const miniGridEl = $('miniGrid');
const winBannerEl = $('winBanner');
const winStarsEl = $('winStars');
const winTitleEl = $('winTitle');
const winDescEl = $('winDesc');
const winNextBtn = $('winNextBtn');
const winReplayBtn = $('winReplayBtn');
const demoCardEl = $('demoCard');
const demoBadgeEl = $('demoBadge');
const demoDotsEl = $('demoDots');
const demoTitleEl = $('demoTitle');
const demoWhatEl = $('demoWhat');
const demoHowEl = $('demoHow');
const demoPrevBtn = $('demoPrevBtn');
const demoNextBtn = $('demoNextBtn');
const demoCloseBtn = $('demoCloseBtn');
const demoAutoStatusEl = $('demoAutoStatus');

/* ================= Three.js 3D Zoo Park Scene ================= */
let hasWebGL = false;
let isSoftwareGL = false;
let renderer, scene, camera, controls;
let hemiLight, dirLight, fillLight;
let parkGroup, boardGroup, animalsGroup, overlaysGroup, nightLightsGroup, starsPoints, cloudsGroup;
let tileMeshes = [];
let animalSlots = []; // { index, value, given, mesh, pedestal, dropT, baseScale }
let conflictArcs = [];
let conflictRings = [];
let hintObjects = [];
let badgeTextureCache = new Map();
let raycaster = new THREE.Raycaster();
let pointerNdc = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };
let hoveredIndex = -1;
let animClock = { last: performance.now(), elapsed: 0, paused: false };
let camTargetGoal = null;
let camPosGoal = null;
let camLerpT = 1;
let needsControlsUpdate = false;

const BOARD_SPAN = 8.2; // World units for entire board width/depth

function detectSoftwareRenderer(gl) {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext
      ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
      : gl.getParameter(gl.RENDERER);
    return /(swiftshader|llvmpipe|software|mesa|basic render)/i.test(String(name || ''));
  } catch {
    return false;
  }
}

function initThree() {
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false });
  } catch {
    noglEl.hidden = false;
    return false;
  }

  const gl = renderer.getContext();
  if (!gl) {
    noglEl.hidden = false;
    return false;
  }

  isSoftwareGL = detectSoftwareRenderer(gl);
  const dpr = isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = false; // Crisp baked contact discs instead of heavy shadow maps
  sceneEl.appendChild(renderer.domElement);

  scene = new THREE.Scene();

  if (!isSoftwareGL) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch { /* ignore */ }
  }

  camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 140);
  camera.position.set(0.6, 11.4, 11.8);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.44;
  controls.minPolarAngle = 0.22;
  controls.minDistance = 7.5;
  controls.maxDistance = 24;
  controls.target.set(0.6, 0.1, 0.2);
  controls.addEventListener('start', () => {
    camLerpT = 1;
    needsControlsUpdate = true;
  });
  controls.addEventListener('change', () => {
    needsControlsUpdate = true;
  });
  controls.update();

  // Lights
  hemiLight = new THREE.HemisphereLight(0xf0fdf4, 0x6b8e78, 1.05);
  scene.add(hemiLight);

  dirLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
  dirLight.position.set(9, 16, 10);
  scene.add(dirLight);

  fillLight = new THREE.DirectionalLight(0xbae6fd, 0.42);
  fillLight.position.set(-10, 8, -8);
  scene.add(fillLight);

  // Scene hierarchy
  parkGroup = new THREE.Group();
  boardGroup = new THREE.Group();
  animalsGroup = new THREE.Group();
  overlaysGroup = new THREE.Group();
  nightLightsGroup = new THREE.Group();
  cloudsGroup = new THREE.Group();

  scene.add(parkGroup, boardGroup, animalsGroup, overlaysGroup, nightLightsGroup, cloudsGroup);

  buildParkEnvironment();
  applySceneTheme();
  bindSceneEvents();

  hasWebGL = true;
  return true;
}

/* ================= Park Perimeter Environment ================= */
function buildParkEnvironment() {
  // Sculpted raised meadow island base
  const islandGeo = new RoundedBoxGeometry(11.8, 0.85, 11.8, 4, 0.28);
  const islandMat = new THREE.MeshStandardMaterial({ color: 0x6bbf59, roughness: 0.86, metalness: 0.02 });
  const island = new THREE.Mesh(islandGeo, islandMat);
  island.position.y = -0.52;
  island.name = 'islandGrass';
  parkGroup.add(island);

  // Warm stone & earth lower rim
  const rimGeo = new RoundedBoxGeometry(12.2, 0.55, 12.2, 4, 0.26);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xb08968, roughness: 0.9, metalness: 0.04 });
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.position.y = -0.95;
  parkGroup.add(rim);

  // Soft outer park apron
  const groundGeo = new THREE.CylinderGeometry(16, 17, 0.5, 48);
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.95, metalness: 0.0 });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.y = -1.45;
  ground.name = 'outerGround';
  parkGroup.add(ground);

  // Wooden board frame around the 8.2x8.2 sudoku area
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xa47148, roughness: 0.72, metalness: 0.05 });
  const frameLen = BOARD_SPAN + 0.55;
  const barThickness = 0.26;
  const barHeight = 0.22;
  const half = BOARD_SPAN / 2 + 0.14;
  [
    [0, -half, frameLen, barThickness],
    [0, half, frameLen, barThickness],
    [-half, 0, barThickness, frameLen],
    [half, 0, barThickness, frameLen],
  ].forEach(([x, z, w, d]) => {
    const bar = new THREE.Mesh(new RoundedBoxGeometry(w, barHeight, d, 2, 0.05), frameMat);
    bar.position.set(x, 0.03, z);
    parkGroup.add(bar);
  });

  // Charming wooden entrance arch at front-left
  const archGroup = new THREE.Group();
  archGroup.position.set(0, -0.05, 5.25);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x8d5524, roughness: 0.78 });
  const leftPost = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.55, 10), postMat);
  leftPost.position.set(-1.15, 0.72, 0);
  const rightPost = leftPost.clone();
  rightPost.position.x = 1.15;
  const beam = new THREE.Mesh(new RoundedBoxGeometry(2.85, 0.24, 0.22, 2, 0.05), postMat);
  beam.position.set(0, 1.5, 0);
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 256;
  signCanvas.height = 80;
  const sctx = signCanvas.getContext('2d');
  sctx.fillStyle = '#fef3c7';
  sctx.fillRect(0, 0, 256, 80);
  sctx.strokeStyle = '#b45309';
  sctx.lineWidth = 8;
  sctx.strokeRect(6, 6, 244, 68);
  sctx.fillStyle = '#78350f';
  sctx.font = 'bold 40px sans-serif';
  sctx.textAlign = 'center';
  sctx.textBaseline = 'middle';
  sctx.fillText('ZOO PARK', 128, 42);
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.42, 0.08),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6 })
  );
  signBoard.position.set(0, 1.56, 0.12);
  archGroup.add(leftPost, rightPost, beam, signBoard);
  parkGroup.add(archGroup);

  // Stylized low-poly trees around the island perimeter
  const treePositions = [
    [-5.1, -4.9, 1.05], [-5.3, -1.8, 0.85], [-5.2, 2.2, 0.95], [-4.8, 4.8, 0.8],
    [5.1, -4.8, 1.0], [5.3, -1.2, 0.9], [5.1, 2.6, 1.05], [4.9, 4.9, 0.85],
    [-2.4, -5.2, 0.9], [2.4, -5.2, 0.95],
  ];
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7f5539, roughness: 0.9 });
  const foliageMats = [
    new THREE.MeshStandardMaterial({ color: 0x2d936c, roughness: 0.82 }),
    new THREE.MeshStandardMaterial({ color: 0x40916c, roughness: 0.82 }),
    new THREE.MeshStandardMaterial({ color: 0x52b788, roughness: 0.82 }),
  ];
  const shadowDiscGeo = new THREE.CircleGeometry(0.65, 16);
  const shadowDiscMat = new THREE.MeshBasicMaterial({ color: 0x1b4332, transparent: true, opacity: 0.22 });

  treePositions.forEach(([x, z, s], idx) => {
    const t = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.7, 8), trunkMat);
    trunk.position.y = 0.35;
    t.add(trunk);
    const mat = foliageMats[idx % foliageMats.length];
    if (idx % 2 === 0) {
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.15, 7), mat);
      c1.position.y = 1.05;
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.85, 7), mat);
      c2.position.y = 1.65;
      t.add(c1, c2);
    } else {
      const b1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 0), mat);
      b1.position.y = 1.02;
      const b2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 0), mat);
      b2.position.set(0.28, 1.32, 0.12);
      t.add(b1, b2);
    }
    const disc = new THREE.Mesh(shadowDiscGeo, shadowDiscMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = -0.07;
    t.add(disc);
    t.position.set(x, -0.02, z);
    t.scale.setScalar(s);
    parkGroup.add(t);
  });

  // Flower clusters
  const flowerColors = [0xf43f5e, 0xfbbf24, 0xa855f7, 0x38bdf8, 0xfb7185];
  const flowerCoords = [
    [-4.6, 0.4], [-4.5, 3.6], [4.6, -3.1], [4.5, 0.9], [-3.2, 5.1], [3.2, 5.1], [-0.4, -5.2], [0.8, -5.1],
  ];
  flowerCoords.forEach(([x, z], idx) => {
    const bush = new THREE.Group();
    const leaf = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.26, 0),
      new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.85 })
    );
    leaf.scale.y = 0.65;
    bush.add(leaf);
    for (let k = 0; k < 3; k++) {
      const petal = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 8, 8),
        new THREE.MeshStandardMaterial({ color: flowerColors[(idx + k) % flowerColors.length], roughness: 0.5 })
      );
      petal.position.set((k - 1) * 0.14, 0.14 + (k === 1 ? 0.05 : 0), (k % 2 ? 0.09 : -0.08));
      bush.add(petal);
    }
    bush.position.set(x, -0.02, z);
    parkGroup.add(bush);
  });

  // Four corner park lantern posts (glow brightly in dark theme!)
  const lanternCoords = [[-4.7, -4.7], [4.7, -4.7], [-4.7, 4.7], [4.7, 4.7]];
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.4 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.4,
    roughness: 0.25,
  });
  lanternCoords.forEach(([x, z]) => {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.35, 8), poleMat);
    pole.position.y = 0.65;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.16, 6), poleMat);
    cap.position.y = 1.48;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), bulbMat);
    bulb.position.y = 1.33;
    bulb.name = 'lanternBulb';
    g.add(pole, cap, bulb);
    g.position.set(x, -0.05, z);
    nightLightsGroup.add(g);
  });

  // Soft floating day clouds
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, transparent: true, opacity: 0.85 });
  [[-11, 7.5, -12, 1.1], [10, 8.2, -13, 1.3], [0, 9.0, -16, 1.0]].forEach(([x, y, z, s]) => {
    const cg = new THREE.Group();
    const p1 = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 10), cloudMat);
    const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 10), cloudMat);
    p2.position.set(0.85, -0.1, 0.1);
    const p3 = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 10), cloudMat);
    p3.position.set(-0.8, -0.15, -0.05);
    cg.add(p1, p2, p3);
    cg.position.set(x, y, z);
    cg.scale.setScalar(s);
    cloudsGroup.add(cg);
  });

  // Starfield for dark theme
  const starCount = 240;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 24 + Math.random() * 26;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = 4 + r * Math.cos(phi) * 0.65;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starsPoints = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.22, transparent: true, opacity: 0.85 })
  );
  scene.add(starsPoints);
}

function applySceneTheme() {
  if (!scene) return;
  const dark = theme === 'dark';
  scene.background = new THREE.Color(dark ? 0x0b1628 : 0xdbf4ec);
  scene.fog = new THREE.Fog(dark ? 0x0b1628 : 0xdbf4ec, 22, 54);

  hemiLight.color.setHex(dark ? 0x60a5fa : 0xf0fdf4);
  hemiLight.groundColor.setHex(dark ? 0x1e293b : 0x6b8e78);
  hemiLight.intensity = dark ? 0.72 : 1.08;

  dirLight.color.setHex(dark ? 0xbfdbfe : 0xfffbeb);
  dirLight.intensity = dark ? 0.95 : 1.38;

  fillLight.color.setHex(dark ? 0xf59e0b : 0xbae6fd);
  fillLight.intensity = dark ? 0.45 : 0.42;

  starsPoints.visible = dark;
  cloudsGroup.visible = !dark;

  const island = parkGroup.getObjectByName('islandGrass');
  if (island) island.material.color.setHex(dark ? 0x1f5c47 : 0x6bbf59);
  const outer = parkGroup.getObjectByName('outerGround');
  if (outer) outer.material.color.setHex(dark ? 0x112a36 : 0x86efac);

  nightLightsGroup.traverse((obj) => {
    if (obj.name === 'lanternBulb' && obj.material) {
      obj.material.emissiveIntensity = dark ? 2.4 : 0.25;
    }
  });
}

/* ================= Procedural 3D Cartoon Animals (1..9) ================= */
function makeEyePair(head, y, z, sep = 0.11, r = 0.042, eyeColor = 0x111827) {
  const mat = new THREE.MeshStandardMaterial({ color: eyeColor, roughness: 0.2 });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  [-sep, sep].forEach((x) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 8), mat);
    eye.position.set(x, y, z);
    head.add(eye);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(r * 0.35, 6, 6), shineMat);
    shine.position.set(x + r * 0.3, y + r * 0.3, z + r * 0.8);
    head.add(shine);
  });
}

function buildAnimalMesh(animalId) {
  const g = new THREE.Group();
  const M = (color, roughness = 0.62, metalness = 0.04) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  if (animalId === 1) {
    // 1. Panda 🐼
    const white = M(0xf8fafc, 0.7);
    const black = M(0x1e293b, 0.65);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), white);
    body.scale.set(1, 0.95, 0.92);
    body.position.y = 0.3;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.31, 0.16, 14), black);
    belt.position.y = 0.34;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 12), white);
    head.position.set(0, 0.68, 0.04);
    [-0.2, 0.2].forEach((x) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), black);
      ear.position.set(x, 0.21, -0.02);
      head.add(ear);
      const patch = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), black);
      patch.scale.set(1.1, 0.85, 0.5);
      patch.position.set(x * 0.55, 0.02, 0.22);
      head.add(patch);
    });
    makeEyePair(head, 0.03, 0.24, 0.11, 0.036, 0x0f172a);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), black);
    nose.position.set(0, -0.04, 0.26);
    head.add(nose);
    [-0.18, 0.18].forEach((x) => {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), black);
      foot.position.set(x, 0.09, 0.12);
      g.add(foot);
    });
    // Tiny bamboo sprig
    const bamboo = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 6), M(0x16a34a));
    bamboo.position.set(0.27, 0.34, 0.14);
    bamboo.rotation.z = -0.35;
    g.add(body, belt, head, bamboo);
  } else if (animalId === 2) {
    // 2. Fox 🦊
    const orange = M(0xf97316, 0.65);
    const cream = M(0xffedd5, 0.72);
    const dark = M(0x292524, 0.6);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.2, 8, 12), orange);
    body.position.y = 0.28;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), cream);
    belly.position.set(0, 0.26, 0.12);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.38, 6), orange);
    head.rotation.x = Math.PI * 0.42;
    head.position.set(0, 0.66, 0.06);
    const headCore = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 12), orange);
    headCore.position.set(0, 0.66, 0.02);
    [-0.15, 0.15].forEach((x) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), orange);
      ear.position.set(x, 0.24, -0.02);
      ear.rotation.z = x > 0 ? -0.22 : 0.22;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.09, 6), dark);
      tip.position.y = 0.08;
      ear.add(tip);
      headCore.add(ear);
    });
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.18, 8), cream);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.03, 0.24);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), dark);
    nose.position.set(0, -0.03, 0.33);
    headCore.add(snout, nose);
    makeEyePair(headCore, 0.04, 0.2, 0.1, 0.036);
    // Bushy tail
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.26, 6, 10), orange);
    tail.position.set(0.18, 0.22, -0.24);
    tail.rotation.set(-0.7, 0.4, -0.4);
    const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), cream);
    tailTip.position.set(0, 0.16, 0);
    tail.add(tailTip);
    g.add(body, belly, headCore, tail);
  } else if (animalId === 3) {
    // 3. Penguin 🐧
    const navy = M(0x1e3a8a, 0.48);
    const snow = M(0xf8fafc, 0.65);
    const beakMat = M(0xf59e0b, 0.45);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.32, 8, 14), navy);
    body.position.y = 0.42;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 12), snow);
    belly.scale.set(0.95, 1.25, 0.65);
    belly.position.set(0, 0.38, 0.11);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), navy);
    head.position.set(0, 0.72, 0.01);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.16, 6), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, -0.02, 0.25);
    head.add(beak);
    makeEyePair(head, 0.04, 0.19, 0.09, 0.036, 0x0f172a);
    [-0.26, 0.26].forEach((x) => {
      const wing = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.2, 6, 8), navy);
      wing.position.set(x, 0.42, 0);
      wing.rotation.z = x > 0 ? -0.35 : 0.35;
      g.add(wing);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.16), beakMat);
      foot.position.set(x * 0.48, 0.04, 0.08);
      g.add(foot);
    });
    g.add(body, belly, head);
  } else if (animalId === 4) {
    // 4. Elephant 🐘
    const grey = M(0x94a3b8, 0.68);
    const innerEar = M(0xfbcfe8, 0.75);
    const ivory = M(0xfefce8, 0.4);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), grey);
    body.scale.set(1.05, 0.92, 1.05);
    body.position.y = 0.32;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 12), grey);
    head.position.set(0, 0.64, 0.08);
    [-0.27, 0.27].forEach((x) => {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.05, 12), grey);
      ear.rotation.z = Math.PI / 2;
      ear.rotation.y = x > 0 ? -0.35 : 0.35;
      ear.position.set(x, 0.02, -0.02);
      const pink = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.055, 10), innerEar);
      ear.add(pink);
      head.add(ear);
    });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.34, 10), grey);
    trunk.position.set(0, -0.1, 0.26);
    trunk.rotation.x = 0.45;
    [-0.09, 0.09].forEach((x) => {
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.13, 6), ivory);
      tusk.position.set(x, -0.09, 0.24);
      tusk.rotation.x = 1.1;
      head.add(tusk);
    });
    head.add(trunk);
    makeEyePair(head, 0.05, 0.22, 0.11, 0.034);
    g.add(body, head);
  } else if (animalId === 5) {
    // 5. Giraffe 🦒
    const gold = M(0xfacc15, 0.68);
    const spot = M(0x92400e, 0.72);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 12), gold);
    body.scale.set(0.95, 0.85, 1.15);
    body.position.y = 0.28;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.56, 10), gold);
    neck.position.set(0, 0.62, 0.06);
    neck.rotation.x = 0.12;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 12), gold);
    head.scale.set(0.95, 0.9, 1.2);
    head.position.set(0, 0.92, 0.12);
    [-0.07, 0.07].forEach((x) => {
      const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.14, 6), spot);
      horn.position.set(x, 0.16, -0.02);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), spot);
      knob.position.y = 0.07;
      horn.add(knob);
      head.add(horn);
    });
    makeEyePair(head, 0.03, 0.16, 0.08, 0.03);
    // Spots on body & neck
    [[0.16, 0.34, 0.1], [-0.14, 0.28, -0.06], [0.06, 0.58, 0.14], [-0.07, 0.7, 0.1]].forEach(([x, y, z]) => {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), spot);
      sp.position.set(x, y, z);
      g.add(sp);
    });
    g.add(body, neck, head);
  } else if (animalId === 6) {
    // 6. Lion 🦁
    const honey = M(0xf59e0b, 0.65);
    const maneMat = M(0x9a3412, 0.78);
    const cream = M(0xfef3c7, 0.7);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), honey);
    body.position.y = 0.28;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 12), honey);
    head.position.set(0, 0.66, 0.06);
    // Sculpted mane ring
    const mane = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.095, 8, 12), maneMat);
    mane.position.set(0, 0, -0.03);
    head.add(mane);
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), cream);
    muzzle.scale.set(1.2, 0.85, 0.7);
    muzzle.position.set(0, -0.05, 0.2);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), M(0x451a03));
    nose.position.set(0, -0.02, 0.25);
    head.add(muzzle, nose);
    makeEyePair(head, 0.05, 0.2, 0.09, 0.035);
    g.add(body, head);
  } else if (animalId === 7) {
    // 7. Bunny 🐰
    const snow = M(0xfff1f2, 0.7);
    const pink = M(0xf472b6, 0.68);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 12), snow);
    body.scale.set(0.95, 1.05, 0.95);
    body.position.y = 0.28;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 12), snow);
    head.position.set(0, 0.64, 0.03);
    [-0.1, 0.1].forEach((x) => {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.24, 6, 8), snow);
      ear.position.set(x, 0.3, -0.02);
      ear.rotation.z = x > 0 ? -0.14 : 0.14;
      const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.18, 6, 6), pink);
      inner.position.set(0, 0, 0.03);
      ear.add(inner);
      head.add(ear);
    });
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), pink);
    nose.position.set(0, -0.02, 0.23);
    head.add(nose);
    makeEyePair(head, 0.04, 0.2, 0.09, 0.035);
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), snow);
    tail.position.set(0, 0.18, -0.26);
    g.add(body, head, tail);
  } else if (animalId === 8) {
    // 8. Frog 🐸
    const green = M(0x22c55e, 0.55);
    const bellyMat = M(0xdcfce7, 0.68);
    const eyeWhite = M(0xffffff, 0.3);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 12), green);
    body.scale.set(1.12, 0.85, 1.02);
    body.position.y = 0.3;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), bellyMat);
    belly.position.set(0, 0.26, 0.15);
    [-0.14, 0.14].forEach((x) => {
      const mound = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), green);
      mound.position.set(x, 0.58, 0.12);
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), eyeWhite);
      sclera.position.set(0, 0.02, 0.06);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), M(0x0f172a, 0.2));
      pupil.position.set(0, 0.02, 0.11);
      mound.add(sclera, pupil);
      g.add(mound);
    });
    g.add(body, belly);
  } else {
    // 9. Owl 🦉
    const cocoa = M(0x7c3aed, 0.65);
    const cream = M(0xede9fe, 0.72);
    const gold = M(0xfacc15, 0.35);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.26, 8, 14), cocoa);
    body.position.y = 0.44;
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), cream);
    chest.scale.set(1, 1.15, 0.6);
    chest.position.set(0, 0.38, 0.15);
    [-0.17, 0.17].forEach((x) => {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.15, 5), cocoa);
      tuft.position.set(x, 0.76, 0.02);
      tuft.rotation.z = x > 0 ? -0.35 : 0.35;
      g.add(tuft);
      const ring = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), gold);
      ring.position.set(x * 0.6, 0.6, 0.2);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), M(0x0f172a, 0.2));
      pupil.position.set(0, 0, 0.065);
      ring.add(pupil);
      g.add(ring);
    });
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.12, 5), M(0xf97316, 0.5));
    beak.rotation.x = Math.PI * 0.65;
    beak.position.set(0, 0.52, 0.28);
    g.add(body, chest, beak);
  }

  return g;
}

/* ================= Board & Tile Coordinate Helpers ================= */
function tileMetrics(n) {
  const step = BOARD_SPAN / n;
  const start = -BOARD_SPAN / 2 + step / 2;
  return { step, start };
}

function cellWorldPos(index, n) {
  const { step, start } = tileMetrics(n);
  const r = Math.floor(index / n);
  const c = index % n;
  return new THREE.Vector3(start + c * step, 0.12, start + r * step);
}

function disposeGroup(group) {
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    child.traverse((obj) => {
      if (obj.geometry && !obj.userData?.sharedGeo) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (!m.userData?.sharedMat) {
            if (m.map && !m.userData?.cachedTex) m.map.dispose();
            m.dispose();
          }
        });
      }
    });
  }
}

function getBadgeTexture(value, numberMode) {
  const key = `${value}-${numberMode ? 'num' : 'ico'}`;
  if (badgeTextureCache.has(key)) return badgeTextureCache.get(key);
  const animal = getAnimal(value);
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(48, 48, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = animal ? animal.color : '#10b981';
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = numberMode ? '900 54px sans-serif' : '48px sans-serif';
  ctx.fillText(numberMode ? String(value) : (animal?.emoji || String(value)), 48, 51);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  badgeTextureCache.set(key, tex);
  return tex;
}

/* ================= Build 3D Board Geometry (Tiles & Wooden Box Fences) ================= */
function rebuildBoard3D() {
  if (!hasWebGL) return;
  disposeGroup(boardGroup);
  tileMeshes = [];

  const n = game.n;
  const [br, bc] = boxDims(n);
  const { step, start } = tileMetrics(n);
  const padSize = step * 0.9;

  for (let i = 0; i < n * n; i++) {
    const r = Math.floor(i / n);
    const c = i % n;
    const boxAlt = (Math.floor(r / br) + Math.floor(c / bc)) % 2 === 0;
    const baseHex = boxAlt ? 0x86efac : 0x6ee7b7;

    const tileGeo = new RoundedBoxGeometry(padSize, 0.16, padSize, 2, 0.04);
    const tileMat = new THREE.MeshStandardMaterial({
      color: baseHex,
      roughness: 0.78,
      metalness: 0.02,
      emissive: 0x000000,
      emissiveIntensity: 0,
    });
    const tile = new THREE.Mesh(tileGeo, tileMat);
    tile.position.set(start + c * step, 0.02, start + r * step);
    tile.userData = { cellIndex: i, baseHex };
    boardGroup.add(tile);
    tileMeshes.push(tile);
  }

  // Wooden Box Fences dividing animal enclosures clearly
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0x9c6644, roughness: 0.74, metalness: 0.04 });
  const postMat = new THREE.MeshStandardMaterial({ color: 0x7f4f24, roughness: 0.78 });
  const halfBoard = BOARD_SPAN / 2;

  // Vertical interior box fences (along Z)
  for (let c = bc; c < n; c += bc) {
    const x = -halfBoard + c * step;
    const railTop = new THREE.Mesh(new RoundedBoxGeometry(0.085, 0.075, BOARD_SPAN, 2, 0.02), fenceMat);
    railTop.position.set(x, 0.25, 0);
    const railLow = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.06, BOARD_SPAN, 2, 0.02), fenceMat);
    railLow.position.set(x, 0.14, 0);
    boardGroup.add(railTop, railLow);
    for (let p = 0; p <= n; p++) {
      const z = -halfBoard + p * step;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.34, 7), postMat);
      post.position.set(x, 0.18, z);
      boardGroup.add(post);
    }
  }

  // Horizontal interior box fences (along X)
  for (let r = br; r < n; r += br) {
    const z = -halfBoard + r * step;
    const railTop = new THREE.Mesh(new RoundedBoxGeometry(BOARD_SPAN, 0.075, 0.085, 2, 0.02), fenceMat);
    railTop.position.set(0, 0.25, z);
    const railLow = new THREE.Mesh(new RoundedBoxGeometry(BOARD_SPAN, 0.06, 0.07, 2, 0.02), fenceMat);
    railLow.position.set(0, 0.14, z);
    boardGroup.add(railTop, railLow);
    for (let p = 0; p <= n; p++) {
      const x = -halfBoard + p * step;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.34, 7), postMat);
      post.position.set(x, 0.18, z);
      boardGroup.add(post);
    }
  }
}

/* ================= Sync 3D Animals, Notes & Overlays ================= */
function syncAnimals3D(justPlacedIndex = -1) {
  if (!hasWebGL) return;
  disposeGroup(animalsGroup);
  animalSlots = [];

  const n = game.n;
  const { step } = tileMetrics(n);
  const scaleFactor = n === 4 ? 1.12 : n === 6 ? 0.78 : 0.54;

  for (let i = 0; i < n * n; i++) {
    const v = game.grid[i];
    const pos = cellWorldPos(i, n);

    if (v !== 0) {
      const animal = getAnimal(v);
      const isGiven = game.given[i];
      const slotGroup = new THREE.Group();
      slotGroup.position.set(pos.x, pos.y, pos.z);

      // Soft contact shadow disc
      const sh = new THREE.Mesh(
        new THREE.CircleGeometry(step * 0.35, 16),
        new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.2 })
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.y = 0.005;
      slotGroup.add(sh);

      // Pedestal: carved stone-and-brass for given clues; painted timber disc for player placements
      let pedestal;
      if (isGiven) {
        pedestal = new THREE.Mesh(
          new THREE.CylinderGeometry(step * 0.31, step * 0.36, 0.13, 8),
          new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85, metalness: 0.08 })
        );
        pedestal.position.y = 0.065;
        const rim = new THREE.Mesh(
          new THREE.TorusGeometry(step * 0.315, 0.022, 6, 16),
          new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35, metalness: 0.65 })
        );
        rim.rotation.x = Math.PI / 2;
        rim.position.y = 0.125;
        slotGroup.add(rim);
      } else {
        pedestal = new THREE.Mesh(
          new THREE.CylinderGeometry(step * 0.31, step * 0.33, 0.1, 16),
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(animal?.accent || '#a7f3d0'),
            roughness: 0.52,
            metalness: 0.05,
          })
        );
        pedestal.position.y = 0.05;
      }
      slotGroup.add(pedestal);

      // Crisp badge plaque on front edge of pedestal
      const badgeTex = getBadgeTexture(v, game.numberMode);
      const badgeMat = new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true });
      badgeMat.userData = { cachedTex: true };
      const badge = new THREE.Mesh(new THREE.PlaneGeometry(step * 0.28, step * 0.28), badgeMat);
      badge.position.set(0, 0.14, step * 0.33);
      badge.rotation.x = -0.58;
      slotGroup.add(badge);

      // 3D Procedural Animal Figurine
      const figurine = buildAnimalMesh(v);
      figurine.scale.setScalar(scaleFactor);
      figurine.position.y = isGiven ? 0.12 : 0.095;
      slotGroup.add(figurine);

      animalsGroup.add(slotGroup);
      animalSlots.push({
        index: i,
        value: v,
        given: isGiven,
        group: slotGroup,
        figurine,
        baseScale: scaleFactor,
        dropT: i === justPlacedIndex ? 0 : 1,
      });
    } else if (game.notes[i].length > 0) {
      // 3D candidate note pips neatly arranged on empty grass tile
      const notes = game.notes[i];
      const cols = n <= 4 ? 2 : 3;
      const pipR = step * 0.085;
      const spread = step * 0.26;
      const noteGroup = new THREE.Group();
      noteGroup.position.set(pos.x, pos.y + 0.03, pos.z);
      notes.forEach((nv) => {
        const a = getAnimal(nv);
        const idx0 = nv - 1;
        const nr = Math.floor(idx0 / cols);
        const nc = idx0 % cols;
        const pip = new THREE.Mesh(
          new THREE.SphereGeometry(pipR, 8, 8),
          new THREE.MeshStandardMaterial({ color: a ? a.color : 0x10b981, roughness: 0.4 })
        );
        pip.position.set(
          (nc - (cols - 1) / 2) * spread,
          0,
          (nr - (Math.ceil(n / cols) - 1) / 2) * spread
        );
        noteGroup.add(pip);
      });
      animalsGroup.add(noteGroup);
    }
  }
}

function syncOverlays3D() {
  if (!hasWebGL) return;
  disposeGroup(overlaysGroup);
  conflictArcs = [];
  conflictRings = [];
  hintObjects = [];

  const n = game.n;
  const { step } = tileMetrics(n);
  const conflicts = findConflicts(game.grid, n);
  const sel = game.selected;
  const peerSet = sel >= 0 ? getPeers(sel, n).all : new Set();
  const focusVal = game.brush || (sel >= 0 ? game.grid[sel] : 0);

  // Update tile colors & glows
  tileMeshes.forEach((tile) => {
    const idx = tile.userData.cellIndex;
    const isSel = idx === sel;
    const isPeer = peerSet.has(idx);
    const isConflict = conflicts.conflictCells.has(idx);
    const isHintTarget = game.activeHint && game.activeHint.index === idx;
    const isHintBlocker = game.activeHint && game.activeHint.blockers?.includes(idx);
    const isSameVal = focusVal !== 0 && game.grid[idx] === focusVal && idx !== sel;
    const isHover = idx === hoveredIndex;

    let colorHex = tile.userData.baseHex;
    let emissiveHex = 0x000000;
    let emissiveInt = 0;

    if (theme === 'dark') {
      colorHex = tile.userData.baseHex === 0x86efac ? 0x266b52 : 0x1f5946;
    }

    if (isPeer) {
      colorHex = theme === 'dark' ? 0x1d4ed8 : 0x7dd3fc;
      emissiveHex = 0x38bdf8;
      emissiveInt = 0.24;
    }
    if (isSameVal) {
      emissiveHex = 0xfbbf24;
      emissiveInt = 0.26;
    }
    if (isHintBlocker) {
      colorHex = theme === 'dark' ? 0x0f766e : 0x5eead4;
      emissiveHex = 0x14b8a6;
      emissiveInt = 0.35;
    }
    if (isHintTarget) {
      colorHex = 0xfef08a;
      emissiveHex = 0xf59e0b;
      emissiveInt = 0.45;
    }
    if (isSel) {
      colorHex = theme === 'dark' ? 0x10b981 : 0xbef264;
      emissiveHex = 0x10b981;
      emissiveInt = 0.38;
    }
    if (isConflict) {
      colorHex = 0xfca5a5;
      emissiveHex = 0xef4444;
      emissiveInt = 0.48;
    }
    if (isHover && !isSel) {
      emissiveInt += 0.14;
    }

    tile.material.color.setHex(colorHex);
    tile.material.emissive.setHex(emissiveHex);
    tile.material.emissiveIntensity = emissiveInt;
    tile.position.y = isSel ? 0.06 : isHover ? 0.04 : 0.02;
  });

  // Golden selection frame on active cell
  if (sel >= 0) {
    const p = cellWorldPos(sel, n);
    const frame = new THREE.Mesh(
      new THREE.RingGeometry(step * 0.37, step * 0.44, 4),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide })
    );
    frame.rotation.x = -Math.PI / 2;
    frame.rotation.z = Math.PI / 4;
    frame.position.set(p.x, 0.135, p.z);
    overlaysGroup.add(frame);
  }

  // Red pulsing conflict rings + 3D parabolic conflict arcs!
  if (conflicts.conflictCells.size > 0) {
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.92, side: THREE.DoubleSide });
    conflicts.conflictCells.forEach((idx) => {
      const p = cellWorldPos(idx, n);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(step * 0.36, 0.036, 8, 24), ringMat.clone());
      ring.rotation.x = Math.PI / 2;
      ring.position.set(p.x, 0.17, p.z);
      overlaysGroup.add(ring);
      conflictRings.push(ring);
    });

    conflicts.pairs.forEach(([a, b]) => {
      const pa = cellWorldPos(a, n);
      const pb = cellWorldPos(b, n);
      const dist = pa.distanceTo(pb);
      const mid = pa.clone().add(pb).multiplyScalar(0.5);
      mid.y += Math.min(2.6, 0.95 + dist * 0.28);
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(pa.x, 0.55, pa.z),
        mid,
        new THREE.Vector3(pb.x, 0.55, pb.z)
      );
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 24, 0.055, 8, false),
        new THREE.MeshStandardMaterial({
          color: 0xef4444,
          emissive: 0xdc2626,
          emissiveIntensity: 0.9,
          roughness: 0.25,
        })
      );
      overlaysGroup.add(tube);
      conflictArcs.push(tube);
    });
  }

  // Deduction Hint: floating golden diamond beacon + teal guide beams from blocker peers
  if (game.activeHint) {
    const targetPos = cellWorldPos(game.activeHint.index, n);
    const beacon = new THREE.Mesh(
      new THREE.OctahedronGeometry(step * 0.18, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.85,
        roughness: 0.2,
      })
    );
    beacon.position.set(targetPos.x, 0.82, targetPos.z);
    overlaysGroup.add(beacon);
    hintObjects.push(beacon);

    (game.activeHint.blockers || []).forEach((bIdx) => {
      const bp = cellWorldPos(bIdx, n);
      const mid = bp.clone().add(targetPos).multiplyScalar(0.5);
      mid.y += 1.05;
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(bp.x, 0.45, bp.z),
        mid,
        new THREE.Vector3(targetPos.x, 0.35, targetPos.z)
      );
      const beam = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 18, 0.032, 6, false),
        new THREE.MeshStandardMaterial({
          color: 0x14b8a6,
          emissive: 0x0d9488,
          emissiveIntensity: 0.75,
          transparent: true,
          opacity: 0.85,
        })
      );
      overlaysGroup.add(beam);
      hintObjects.push(beam);
    });
  }
}

/* ================= Camera Smooth Focus ================= */
function focusCamera(pos, target) {
  if (!camera || !controls) return;
  camPosGoal = new THREE.Vector3(...pos);
  camTargetGoal = new THREE.Vector3(...target);
  camLerpT = 0;
  needsControlsUpdate = true;
}

/* ================= 3D Pointer Interaction ================= */
function bindSceneEvents() {
  const dom = renderer.domElement;

  dom.addEventListener('pointerdown', (e) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
  });

  dom.addEventListener('pointermove', (e) => {
    const rect = dom.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(tileMeshes, false);
    const nextHover = hits.length > 0 ? hits[0].object.userData.cellIndex : -1;
    if (nextHover !== hoveredIndex) {
      hoveredIndex = nextHover;
      dom.style.cursor = nextHover >= 0 ? 'pointer' : 'grab';
      syncOverlays3D();
    }
  });

  dom.addEventListener('pointerup', (e) => {
    const dx = e.clientX - pointerDownPos.x;
    const dy = e.clientY - pointerDownPos.y;
    if (Math.hypot(dx, dy) > 8) return; // Was an orbit drag, not a click
    const rect = dom.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(tileMeshes, false);
    if (hits.length > 0) {
      handleCellSelect(hits[0].object.userData.cellIndex);
    }
  });

  window.addEventListener('resize', () => {
    if (!hasWebGL) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      animClock.paused = true;
    } else {
      animClock.paused = false;
      animClock.last = performance.now();
    }
  });
}

/* ================= Animation Loop ================= */
function animate(now) {
  requestAnimationFrame(animate);
  if (!hasWebGL || animClock.paused || document.hidden) return;

  const dt = Math.min(0.05, Math.max(0.001, (now - animClock.last) / 1000));
  animClock.last = now;
  animClock.elapsed += dt;
  const t = animClock.elapsed;

  // Smooth camera transition
  if (camLerpT < 1 && camPosGoal && camTargetGoal) {
    camLerpT = Math.min(1, camLerpT + dt * 2.2);
    const ease = 1 - Math.pow(1 - camLerpT, 3);
    camera.position.lerp(camPosGoal, Math.min(1, dt * 5.2 + ease * 0.08));
    controls.target.lerp(camTargetGoal, Math.min(1, dt * 5.2 + ease * 0.08));
    needsControlsUpdate = true;
  }

  if (needsControlsUpdate) {
    const moved = controls.update();
    if (!moved && camLerpT >= 1) needsControlsUpdate = false;
  }

  // Gentle animal idle breathing & bouncy landing
  for (let i = 0; i < animalSlots.length; i++) {
    const slot = animalSlots[i];
    if (slot.dropT < 1) {
      slot.dropT = Math.min(1, slot.dropT + dt * 3.8);
      const u = slot.dropT;
      const bounce = Math.sin(u * Math.PI) * (1 - u) * 0.9;
      slot.group.position.y = 0.12 + (1 - u) * 1.1 + bounce;
      const squash = 1 + Math.sin(u * Math.PI * 2) * (1 - u) * 0.18;
      slot.figurine.scale.set(slot.baseScale * squash, slot.baseScale / squash, slot.baseScale * squash);
    } else {
      const phase = t * 2.2 + slot.index * 0.7;
      const breath = 1 + Math.sin(phase) * 0.025;
      slot.figurine.scale.set(slot.baseScale, slot.baseScale * breath, slot.baseScale);
      slot.figurine.rotation.y = Math.sin(t * 0.9 + slot.index) * 0.12;
    }
  }

  // Pulse conflict rings
  if (conflictRings.length > 0) {
    const pulse = 1 + Math.sin(t * 7.5) * 0.12;
    conflictRings.forEach((r) => r.scale.setScalar(pulse));
  }

  // Bob & spin deduction hint beacon
  if (hintObjects.length > 0) {
    const beacon = hintObjects[0];
    beacon.rotation.y = t * 2.4;
    beacon.position.y = 0.82 + Math.sin(t * 4.2) * 0.12;
  }

  // Gentle cloud drift
  if (cloudsGroup && cloudsGroup.visible) {
    cloudsGroup.children.forEach((c, i) => {
      c.position.x += Math.sin(t * 0.15 + i) * 0.002;
    });
  }

  renderer.render(scene, camera);
}

/* ================= Gameplay Actions ================= */
function setCoach(text, mood = 'normal') {
  coachMsg = text;
  coachMood = mood;
  coachTextEl.textContent = text;
  coachBoxEl.classList.toggle('is-warn', mood === 'warn');
  coachBoxEl.classList.toggle('is-hint', mood === 'hint');
}

function handleCellSelect(index) {
  if (game.solved) return;
  const r = Math.floor(index / game.n) + 1;
  const c = (index % game.n) + 1;

  if (game.given[index]) {
    game = { ...game, selected: index };
    sfx.select();
    setCoach(T().coachLocked, 'normal');
    renderUI();
    syncOverlays3D();
    return;
  }

  // If a brush animal is selected and cell is empty, place or toggle note immediately
  if (game.brush !== 0 && game.grid[index] === 0) {
    applyAnimalToCell(index, game.brush);
    return;
  }

  game = { ...game, selected: index };
  sfx.select();

  if (game.grid[index] === 0) {
    const cands = getCandidates(game.grid, game.n, index);
    const label = cands.length > 0
      ? cands.map((v) => game.numberMode ? String(v) : (getAnimal(v)?.emoji || v)).join(' ')
      : '—';
    setCoach(T().coachSelectEmpty(r, c, label), 'normal');
  } else {
    const a = getAnimal(game.grid[index]);
    const name = a ? (game.numberMode ? `#${a.id}` : `${a.emoji} ${a.name[lang]}`) : '';
    setCoach(T().coachSelectFilled(r, c, name), 'normal');
  }

  renderUI();
  syncOverlays3D();
}

function applyAnimalToCell(index, value) {
  if (index < 0 || game.given[index]) return;
  if (game.noteMode && game.grid[index] === 0) {
    const res = toggleNote(game, index, value);
    game = res.state;
    sfx.select();
    setCoach(T().coachNote, 'normal');
    renderUI();
    syncAnimals3D();
    syncOverlays3D();
    return;
  }

  const res = placeValue(game, index, value);
  game = res.state;
  const a = getAnimal(value);
  const name = a ? `${a.emoji} ${a.name[lang]}` : String(value);

  if (res.event === 'conflict') {
    sfx.conflict();
    setCoach(T().coachConflict(name), 'warn');
  } else if (res.event === 'solved') {
    sfx.win();
    setCoach(T().coachSolved, 'normal');
    const stars = computeStars(game.mistakes, game.hintsUsed);
    if (!demo.active) {
      const prev = persisted.stars[game.levelId] || 0;
      if (stars > prev) {
        persisted.stars[game.levelId] = stars;
        saveProgress(persisted);
      }
      showVictory(stars);
    }
  } else if (res.event === 'placed') {
    sfx.place();
    setCoach(T().coachPlaced(name), 'normal');
  }

  renderUI();
  syncAnimals3D(index);
  syncOverlays3D();
}

function handleTrayClick(value) {
  if (game.solved) return;
  if (game.selected >= 0 && !game.given[game.selected]) {
    applyAnimalToCell(game.selected, value);
    return;
  }
  game = { ...game, brush: game.brush === value ? 0 : value };
  sfx.select();
  renderUI();
  syncOverlays3D();
}

function handleHint() {
  if (game.solved) return;
  const conflicts = findConflicts(game.grid, game.n);
  if (conflicts.pairs.length > 0) {
    sfx.conflict();
    setCoach(T().coachHintFixConflict, 'warn');
    renderUI();
    syncOverlays3D();
    return;
  }
  const hint = findDeductionHint(game.grid, game.n);
  if (!hint) return;

  game = {
    ...game,
    selected: hint.index,
    activeHint: hint,
    hintsUsed: game.hintsUsed + 1,
  };
  sfx.hint();

  const r = Math.floor(hint.index / game.n) + 1;
  const c = (hint.index % game.n) + 1;
  const a = getAnimal(hint.value);
  const name = a ? `${a.emoji} ${a.name[lang]}` : String(hint.value);

  if (hint.type === 'naked-single') {
    setCoach(T().coachHintNaked(r, c, name), 'hint');
  } else if (hint.type === 'hidden-single') {
    setCoach(T().coachHintHidden(r, c, name), 'hint');
  } else {
    setCoach(T().coachHintMrv(r, c, hint.candidates.length), 'hint');
  }

  renderUI();
  syncOverlays3D();
}

function handleApplyHint() {
  if (!game.activeHint) return;
  const { index, value } = game.activeHint;
  applyAnimalToCell(index, value);
}

function handleUndo() {
  const res = undoMove(game);
  if (res.event !== 'undone') return;
  game = res.state;
  sfx.erase();
  winBannerEl.hidden = true;
  setCoach(T().coachWelcome, 'normal');
  renderUI();
  syncAnimals3D();
  syncOverlays3D();
}

function handleErase() {
  if (game.selected < 0) return;
  const res = eraseCell(game, game.selected);
  if (res.event !== 'erased') return;
  game = res.state;
  sfx.erase();
  winBannerEl.hidden = true;
  renderUI();
  syncAnimals3D();
  syncOverlays3D();
}

function loadLevel(levelId, customSeed) {
  const lv = getLevelById(levelId);
  const preserveNum = game.numberMode;
  game = createGameState(lv.id, customSeed);
  game.numberMode = preserveNum;
  winBannerEl.hidden = true;
  setCoach(T().coachWelcome, 'normal');
  rebuildBoard3D();
  syncAnimals3D();
  syncOverlays3D();
  renderUI();
  if (!demo.active) {
    const dist = lv.size === 9 ? 13.0 : 11.8;
    focusCamera([0.6, dist * 0.96, dist], [0.6, 0.1, 0.2]);
  }
}

function showVictory(stars) {
  winStarsEl.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
  winTitleEl.textContent = T().winTitle;
  winDescEl.textContent = T().winDesc(game.mistakes, game.hintsUsed);
  const idx = LEVELS.findIndex((lv) => lv.id === game.levelId);
  winNextBtn.hidden = idx >= LEVELS.length - 1;
  winBannerEl.hidden = false;
}

/* ================= Render UI ================= */
function renderUI() {
  const lv = getLevelById(game.levelId);
  const prog = computeProgress(game.grid, game.given, game.n);
  const conflicts = findConflicts(game.grid, game.n);

  hudLevel.textContent = `${lv.size}×${lv.size} ${lv.name[lang]}`;
  hudProgress.textContent = `${prog.filledEditable} / ${prog.totalEditable}`;

  if (game.solved) {
    hudStatus.textContent = T().statusSolved;
    hudStatusChip.classList.remove('is-warn');
  } else if (conflicts.pairs.length > 0) {
    hudStatus.textContent = T().statusConflict(conflicts.pairs.length);
    hudStatusChip.classList.add('is-warn');
  } else {
    hudStatus.textContent = T().statusOk;
    hudStatusChip.classList.remove('is-warn');
  }

  levelSubEl.textContent = lv.sub[lang];
  coachTitleEl.textContent = T().coachName;

  // Level pills
  levelPillsEl.innerHTML = '';
  LEVELS.forEach((item) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lv-pill' + (item.id === game.levelId ? ' is-active' : '');
    btn.dataset.level = item.id;
    const st = persisted.stars[item.id] || 0;
    btn.innerHTML = `
      <span class="lv-pill__icon">${item.icon}</span>
      <span class="lv-pill__size">${item.size}×${item.size}</span>
      <span class="lv-pill__stars">${st > 0 ? '★'.repeat(st) : '·'}</span>
    `;
    btn.addEventListener('click', () => {
      if (demo.active) stopDemo();
      loadLevel(item.id);
    });
    levelPillsEl.appendChild(btn);
  });

  // Mode buttons
  noteModeBtn.classList.toggle('is-active', game.noteMode);
  noteModeBtn.setAttribute('aria-pressed', String(game.noteMode));
  numModeBtn.classList.toggle('is-active', game.numberMode);
  numModeBtn.setAttribute('aria-pressed', String(game.numberMode));

  // Animal tray
  animalTrayEl.innerHTML = '';
  for (let v = 1; v <= game.n; v++) {
    const a = getAnimal(v);
    const rem = prog.remaining[v];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pet-btn' + (game.brush === v ? ' is-active' : '') + (rem === 0 ? ' is-done' : '');
    btn.dataset.animal = String(v);
    btn.innerHTML = `
      <span class="pet-btn__rem">${rem === 0 ? '✓' : rem}</span>
      <span class="pet-btn__face">${game.numberMode ? v : a.emoji}</span>
      <span class="pet-btn__name">${a.name[lang]}</span>
    `;
    btn.addEventListener('click', () => handleTrayClick(v));
    animalTrayEl.appendChild(btn);
  }

  // Tool states
  applyHintBtn.hidden = !game.activeHint;
  undoBtn.disabled = game.undoStack.length === 0;
  eraseBtn.disabled = game.selected < 0 || game.given[game.selected];

  // Compact Mini-Grid Sync
  const [br, bc] = boxDims(game.n);
  const peerSet = game.selected >= 0 ? getPeers(game.selected, game.n).all : new Set();
  miniGridEl.style.gridTemplateColumns = `repeat(${game.n}, 1fr)`;
  miniGridEl.innerHTML = '';
  for (let i = 0; i < game.n * game.n; i++) {
    const r = Math.floor(i / game.n);
    const c = i % game.n;
    const v = game.grid[i];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.cell = String(i);
    let cls = 'mini-cell';
    if ((Math.floor(r / br) + Math.floor(c / bc)) % 2 === 0) cls += ' is-alt';
    if (game.given[i]) cls += ' is-given';
    if (peerSet.has(i)) cls += ' is-peer';
    if (i === game.selected) cls += ' is-sel';
    if (conflicts.conflictCells.has(i)) cls += ' is-conflict';
    if (game.activeHint && game.activeHint.index === i) cls += ' is-hint';
    if ((c + 1) % bc === 0 && c !== game.n - 1) cls += ' is-box-r';
    if ((r + 1) % br === 0 && r !== game.n - 1) cls += ' is-box-b';
    btn.className = cls;

    if (v !== 0) {
      btn.textContent = game.numberMode ? String(v) : (getAnimal(v)?.emoji || String(v));
    } else if (game.notes[i].length > 0) {
      btn.innerHTML = `<span class="mini-cell__notes">${game.notes[i].join('')}</span>`;
    }
    btn.addEventListener('click', () => handleCellSelect(i));
    miniGridEl.appendChild(btn);
  }
}

/* ================= 5-Step Bilingual Guided Demo ================= */
function clearDemoTimer() {
  if (demo.timer) {
    clearTimeout(demo.timer);
    demo.timer = null;
  }
}

function scheduleDemoAdvance() {
  clearDemoTimer();
  if (!demo.active || demo.paused) return;
  // Schedule only after two rAF paints for crisp transitions & deterministic E2E
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (!demo.active || demo.paused) return;
      demo.timer = setTimeout(() => {
        if (!demo.active || demo.paused) return;
        if (demo.step < 4) {
          applyDemoStep(demo.step + 1, false);
        } else {
          stopDemo();
        }
      }, 7500);
    });
  });
}

function renderDemoCard() {
  const steps = T().demoSteps;
  const s = steps[demo.step];
  demoBadgeEl.textContent = `${demo.step + 1} / 5`;
  demoTitleEl.textContent = s.title;
  demoWhatEl.textContent = s.what;
  demoHowEl.textContent = s.how;
  demoPrevBtn.disabled = demo.step === 0;
  demoNextBtn.textContent = demo.step === 4 ? T().demoDone : T().demoNext;
  demoAutoStatusEl.textContent = demo.paused ? T().demoPaused : T().demoAuto;

  const dots = demoDotsEl.querySelectorAll('.demo-dot');
  dots.forEach((dot, idx) => {
    dot.classList.toggle('is-active', idx === demo.step);
    dot.classList.toggle('is-done', idx < demo.step);
  });
}

function applyDemoStep(stepIdx, manual = false) {
  demo.step = stepIdx;
  if (manual) {
    demo.paused = true;
    clearDemoTimer();
  }

  // Deterministic 4x4 demo board (seed 4041)
  const base = createGameState('l1', 4041);
  const hint = findDeductionHint(base.grid, base.n);
  const targetIdx = hint ? hint.index : base.grid.findIndex((v) => v === 0);
  const targetVal = hint ? hint.value : base.solution[targetIdx];

  // Pick a conflicting value that already exists in targetIdx's row/col/box
  const peers = getPeers(targetIdx, base.n);
  let conflictVal = 1;
  for (const p of peers.all) {
    if (base.grid[p] !== 0) {
      conflictVal = base.grid[p];
      break;
    }
  }

  if (stepIdx === 0) {
    game = base;
    rebuildBoard3D();
    syncAnimals3D();
    syncOverlays3D();
    focusCamera([0.6, 11.4, 11.8], [0.6, 0.1, 0.2]);
  } else if (stepIdx === 1) {
    game = { ...base, selected: targetIdx };
    rebuildBoard3D();
    syncAnimals3D();
    syncOverlays3D();
    focusCamera([-3.8, 10.6, 10.2], [0.2, 0.1, 0.2]);
  } else if (stepIdx === 2) {
    const res = placeValue(base, targetIdx, conflictVal);
    game = res.state;
    rebuildBoard3D();
    syncAnimals3D(targetIdx);
    syncOverlays3D();
    focusCamera([4.2, 9.6, 9.6], [0.2, 0.2, 0.1]);
  } else if (stepIdx === 3) {
    game = { ...base, selected: targetIdx, activeHint: hint };
    rebuildBoard3D();
    syncAnimals3D();
    syncOverlays3D();
    focusCamera([-1.5, 9.8, 9.4], [0.1, 0.2, 0.1]);
  } else if (stepIdx === 4) {
    const placed = placeValue(base, targetIdx, targetVal).state;
    const anotherEmpty = placed.grid.findIndex((v) => v === 0);
    let nextState = placed;
    if (anotherEmpty >= 0) {
      const cands = getCandidates(placed.grid, placed.n, anotherEmpty);
      cands.slice(0, 2).forEach((cv) => {
        nextState = toggleNote(nextState, anotherEmpty, cv).state;
      });
      nextState = { ...nextState, selected: anotherEmpty };
    }
    game = nextState;
    rebuildBoard3D();
    syncAnimals3D(targetIdx);
    syncOverlays3D();
    focusCamera([0.8, 11.0, 11.2], [0.5, 0.1, 0.2]);
  }

  renderUI();
  renderDemoCard();
  if (!manual && !demo.paused) {
    scheduleDemoAdvance();
  }
}

function startDemo() {
  if (demo.active) {
    stopDemo();
    return;
  }
  // Auto-close mobile drawer so 3D stage & demo card are unobstructed
  sidePanel.classList.remove('is-open');
  panelToggleBtn.setAttribute('aria-expanded', 'false');
  winBannerEl.hidden = true;

  demo.active = true;
  demo.paused = false;
  demo.savedGame = {
    ...game,
    grid: game.grid.slice(),
    puzzle: game.puzzle.slice(),
    solution: game.solution.slice(),
    given: game.given.slice(),
    notes: game.notes.map((a) => a.slice()),
    undoStack: game.undoStack.slice(),
  };
  if (camera && controls) {
    demo.savedCam = {
      pos: camera.position.toArray(),
      target: controls.target.toArray(),
    };
  }

  demoCardEl.hidden = false;
  demoBtn.classList.add('is-active');
  demoBtn.querySelector('[data-t="demoStart"]').textContent = T().demoStop;
  applyDemoStep(0, false);
}

function stopDemo() {
  if (!demo.active) return;
  clearDemoTimer();
  demo.active = false;
  demo.paused = false;
  demoCardEl.hidden = true;
  demoBtn.classList.remove('is-active');
  demoBtn.querySelector('[data-t="demoStart"]').textContent = T().demoStart;

  if (demo.savedGame) {
    game = demo.savedGame;
    demo.savedGame = null;
    rebuildBoard3D();
    syncAnimals3D();
    syncOverlays3D();
    renderUI();
  }
  if (demo.savedCam) {
    focusCamera(demo.savedCam.pos, demo.savedCam.target);
    demo.savedCam = null;
  }
}

/* ================= Language & Theme Sync ================= */
function applyLangUI() {
  const t = T();
  document.title = t.docTitle;
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  langBtn.textContent = t.langBtn;
  document.querySelectorAll('[data-t]').forEach((el) => {
    const key = el.dataset.t;
    if (key === 'demoStart' && demo.active) {
      el.textContent = t.demoStop;
    } else if (typeof t[key] === 'string') {
      el.textContent = t[key];
    }
  });
  if (!coachMsg) setCoach(t.coachWelcome, 'normal');
  renderUI();
  if (demo.active) renderDemoCard();
}

function applyThemeUI() {
  document.documentElement.dataset.theme = theme;
  themeBtn.textContent = theme === 'light' ? '🌙' : '☀️';
  applySceneTheme();
  syncOverlays3D();
}

/* ================= Wire Controls ================= */
demoBtn.addEventListener('click', startDemo);
demoCloseBtn.addEventListener('click', stopDemo);
demoPrevBtn.addEventListener('click', () => {
  if (demo.step > 0) applyDemoStep(demo.step - 1, true);
});
demoNextBtn.addEventListener('click', () => {
  if (demo.step < 4) {
    applyDemoStep(demo.step + 1, true);
  } else {
    stopDemo();
  }
});

soundBtn.addEventListener('click', () => {
  soundOn = !soundOn;
  soundBtn.textContent = soundOn ? '🔊' : '🔇';
  soundBtn.setAttribute('aria-pressed', String(soundOn));
  persisted.sound = soundOn;
  saveProgress(persisted);
  if (soundOn) sfx.select();
});

themeBtn.addEventListener('click', () => {
  theme = theme === 'light' ? 'dark' : 'light';
  if (window.cool?.preferences?.setTheme) {
    window.cool.preferences.setTheme(theme);
  } else {
    try { localStorage.setItem('kidslab.theme', theme); } catch { /* ignore */ }
  }
  applyThemeUI();
});

langBtn.addEventListener('click', () => {
  lang = lang === 'zh' ? 'en' : 'zh';
  if (window.cool?.preferences?.setLang) {
    window.cool.preferences.setLang(lang);
  } else {
    try { localStorage.setItem('kidslab.lang', lang); } catch { /* ignore */ }
  }
  setCoach(T().coachWelcome, 'normal');
  applyLangUI();
});

panelToggleBtn.addEventListener('click', () => {
  const open = sidePanel.classList.toggle('is-open');
  panelToggleBtn.setAttribute('aria-expanded', String(open));
});

noteModeBtn.addEventListener('click', () => {
  game = { ...game, noteMode: !game.noteMode };
  sfx.select();
  renderUI();
});

numModeBtn.addEventListener('click', () => {
  game = { ...game, numberMode: !game.numberMode };
  sfx.select();
  renderUI();
  syncAnimals3D();
});

hintBtn.addEventListener('click', handleHint);
applyHintBtn.addEventListener('click', handleApplyHint);
undoBtn.addEventListener('click', handleUndo);
eraseBtn.addEventListener('click', handleErase);

newBtn.addEventListener('click', () => {
  if (demo.active) stopDemo();
  seedCounter++;
  const nextSeed = (Date.now() & 0xffffff) + seedCounter * 97;
  loadLevel(game.levelId, nextSeed);
});

resetBtn.addEventListener('click', () => {
  if (demo.active) stopDemo();
  game = resetBoard(game);
  winBannerEl.hidden = true;
  setCoach(T().coachWelcome, 'normal');
  syncAnimals3D();
  syncOverlays3D();
  renderUI();
});

winNextBtn.addEventListener('click', () => {
  const idx = LEVELS.findIndex((lv) => lv.id === game.levelId);
  if (idx >= 0 && idx < LEVELS.length - 1) {
    loadLevel(LEVELS[idx + 1].id);
  }
});

winReplayBtn.addEventListener('click', () => {
  seedCounter++;
  loadLevel(game.levelId, (Date.now() & 0xffffff) + seedCounter * 53);
});

// Keyboard shortcuts (1-9, Backspace/Delete, Z for undo)
window.addEventListener('keydown', (e) => {
  if (demo.active || game.solved) return;
  const num = Number(e.key);
  if (num >= 1 && num <= game.n) {
    handleTrayClick(num);
  } else if (e.key === 'Backspace' || e.key === 'Delete') {
    handleErase();
  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    handleUndo();
  }
});

/* ================= Boot ================= */
soundBtn.textContent = soundOn ? '🔊' : '🔇';
soundBtn.setAttribute('aria-pressed', String(soundOn));
themeBtn.textContent = theme === 'light' ? '🌙' : '☀️';

initThree();
// Support deep link #l1..#l5
const hashId = location.hash.replace('#', '');
const initialLevel = LEVELS.some((lv) => lv.id === hashId) ? hashId : 'l1';
loadLevel(initialLevel);
applyLangUI();
applyThemeUI();

if (hasWebGL) {
  requestAnimationFrame(animate);
}
