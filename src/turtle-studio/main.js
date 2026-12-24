import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import {
  PRESETS,
  QUICK_CHIPS,
  compileTurtle,
} from './model.mjs';

const I18N = {
  zh: {
    doc: '海龟画室 · KidsLab',
    back: '返回平台',
    title: '海龟画室',
    langBtn: 'EN',
    demoStart: '完整演示',
    controls: '指令台',
    hudSegs: '已画线段',
    hudTurn: '累计转角',
    hudDepth: '循环嵌套',
    viewStudio: '🎨 画室斜赏',
    viewTop: '🛰 垂直俯视',
    viewRibbon: '🌀 立体侧看',
    viewTurtle: '🐢 近看海龟',
    presetTitle: '✨ 经典图形预设',
    editorTitle: '📜 双语 Logo 指令',
    lift3dLabel: '3D 立体螺旋',
    run: '运行绘制',
    clear: '清空',
    speedLabel: '绘制速度',
    spdSlow: '慢',
    spdMid: '中',
    spdFast: '快',
    spdInstant: '瞬移',
    statsTitle: '📐 海龟几何仪表',
    stDist: '总路程',
    stTurns: '转弯次数',
    stAngle: '当前朝向',
    docsTitle: '📖 指令小抄（中英通用）',
    nogl: '当前环境不支持 WebGL 3D 渲染，仍可在右侧编辑指令并查看海龟的线段与转角统计。',
    demoWhat: '这是什么',
    demoPlay: '怎么玩',
    demoPrev: '← 上一步',
    demoNext: '下一步 →',
    demoFinish: '开始创作 ✓',
    demoAuto: '自动播放中 · 点击画面可接管',
    demoPaused: '已自由接管 · 点按钮继续',
    depthFmt: (d) => `${d} 层`,
    stepsBadge: (i, t) => `步骤 ${i} / ${t}`,
    customInsight: (segs, turn) => `共画出 ${segs} 条立体光带 · 累计转向 ${turn}°`,
    errNeedNum: (w) => `「${w}」后面需要一个数字`,
    errUnknown: (w) => `看不懂的指令：「${w}」`,
    errBracket: '「重复」需要用 [ ] 包住要重复的指令',
    errTooMany: '指令太多啦，小海龟画不动了（上限 20000 步）',
    docs: [
      ['前进 100', '向前爬 100 步（也可写 fd）'],
      ['后退 50', '向后退 50 步（bk）'],
      ['右转 90', '顺时针转 90°（rt）'],
      ['左转 45', '逆时针转 45°（lt）'],
      ['颜色 彩虹', '红/橙/黄/绿/青/蓝/紫/粉/金/白/黑/彩虹'],
      ['粗细 4', '画笔粗细 1~20（width）'],
      ['抬笔 / 落笔', '移动不画 / 继续画（pu / pd）'],
      ['重复 4 [ … ]', '重复执行括号里的指令，支持嵌套'],
    ],
    demoSteps: [
      {
        title: '欢迎来到 3D 海龟画室！',
        what: '这是一间阳光创客绘图室：陶瓷小海龟尾部的发光笔尖会在绘图板上铺出真实的 3D 彩色光带，这就是经典的 Logo 编程启蒙世界！',
        play: '拖拽画面可以 360° 绕着小海龟和盆栽转圈；点右侧「预设」或「快捷积木」就能立刻让海龟动起来。',
      },
      {
        title: '用「重复」画出正方形（360°法则）',
        what: '不需要写 4 遍前进和右转！只需一行「重复 4 [ 前进 120 右转 90 ]」：4 × 90° = 360°，小海龟正好走回起点！',
        play: '把 4 和 90 改成 6 和 60，就能立刻画出正六边形！试试记住「边数 × 外角 = 360°」。',
      },
      {
        title: '为什么五角星要右转 144°？',
        what: '五角星转一圈并不止 360°，而是交错绕了两整圈 720°！所以每次转角是 720° ÷ 5 = 144°。',
        play: '注意看「累计转角」芯片，画完五角星后恰好显示 720°！',
      },
      {
        title: '双层嵌套 + 3D 立体螺旋魔法！',
        what: '现在我们运行「旋转花」并开启「3D 立体螺旋」：24 次旋转正方形会逐层腾空升起，像一座悬浮的彩虹玻璃雕塑！',
        play: '拖拽视角到侧面或正上方，看看同一段代码从不同角度呈现出怎样的几何之美。',
      },
      {
        title: '轮到你当小小编程艺术家！',
        what: '中英文指令完全通用（前进/fd、右转/rt、重复/repeat），还可以点快捷积木快速拼出你的作品。',
        play: '点击「开始创作」回到你的画板，试试自己写一朵独一无二的彩虹螺旋吧！',
      },
    ],
  },
  en: {
    doc: 'Turtle Studio · KidsLab',
    back: 'Back',
    title: 'Turtle Studio',
    langBtn: '中',
    demoStart: 'Guided Demo',
    controls: 'Code',
    hudSegs: 'Segments',
    hudTurn: 'Total Turn',
    hudDepth: 'Loop Depth',
    viewStudio: '🎨 Studio',
    viewTop: '🛰 Top View',
    viewRibbon: '🌀 3D Side',
    viewTurtle: '🐢 Turtle Cam',
    presetTitle: '✨ Classic Presets',
    editorTitle: '📜 Bilingual Logo Code',
    lift3dLabel: '3D Spiral Lift',
    run: 'Run',
    clear: 'Clear',
    speedLabel: 'Speed',
    spdSlow: 'Slow',
    spdMid: 'Mid',
    spdFast: 'Fast',
    spdInstant: 'Instant',
    statsTitle: '📐 Geometry Meter',
    stDist: 'Distance',
    stTurns: 'Turns',
    stAngle: 'Heading',
    docsTitle: '📖 Command Cheat Sheet',
    nogl: 'WebGL 3D is unavailable here; you can still run code and inspect geometry stats on the right.',
    demoWhat: 'What is this',
    demoPlay: 'How to play',
    demoPrev: '← Prev',
    demoNext: 'Next →',
    demoFinish: 'Start Creating ✓',
    demoAuto: 'Auto-playing · Interact to take over',
    demoPaused: 'Free control · Click next to resume',
    depthFmt: (d) => `${d} lv`,
    stepsBadge: (i, t) => `Step ${i} / ${t}`,
    customInsight: (segs, turn) => `${segs} glowing 3D segments · total turn ${turn}°`,
    errNeedNum: (w) => `“${w}” needs a number after it`,
    errUnknown: (w) => `Unknown command: “${w}”`,
    errBracket: '“repeat” needs [ ] brackets around its block',
    errTooMany: 'Too many steps for the turtle (limit 20,000)',
    docs: [
      ['fd 100', 'move forward 100 steps'],
      ['bk 50', 'move backward 50 steps'],
      ['rt 90', 'turn right 90°'],
      ['lt 45', 'turn left 45°'],
      ['color rainbow', 'red/orange/yellow/green/cyan/blue/purple/pink/gold/white/black/rainbow'],
      ['width 4', 'pen width 1–20'],
      ['pu / pd', 'pen up (move) / pen down (draw)'],
      ['repeat 4 [ … ]', 'repeat commands; nesting supported'],
    ],
    demoSteps: [
      {
        title: 'Welcome to 3D Turtle Studio!',
        what: 'This sunlit maker studio features an articulated ceramic sea turtle whose glowing tail nib paints real 3D ribbons across the board — classic Logo programming brought to life!',
        play: 'Drag to orbit 360° around the board and desk props; tap presets or quick command chips to start drawing right away.',
      },
      {
        title: 'Loops & the 360° Square Rule',
        what: 'Instead of repeating four lines, write “repeat 4 [ fd 120 rt 90 ]”. Because 4 × 90° = 360°, the turtle returns neatly to its start!',
        play: 'Try changing 4 and 90 to 6 and 60 for a hexagon — remember: sides × exterior angle = 360°!',
      },
      {
        title: 'Why Does a Star Turn 144°?',
        what: 'A five-pointed star winds around TWO full circles (720°)! Dividing 720° ÷ 5 gives an exact 144° turn at every corner.',
        play: 'Watch the Total Turn badge climb to exactly 720° when the star closes!',
      },
      {
        title: 'Nested Loops + 3D Spiral Lift!',
        what: 'Here comes the Mandala Flower with 3D Spiral Lift turned ON: 24 rotated squares rise upward into a floating rainbow glass sculpture!',
        play: 'Orbit sideways or straight overhead to see how the same code creates symmetry in both 2D and 3D.',
      },
      {
        title: 'Your Turn to Code & Sculpt!',
        what: 'Chinese and English commands work interchangeably, and quick chips let even young learners build loops without typing.',
        play: 'Click Start Creating to restore your studio and invent your own glowing geometry!',
      },
    ],
  },
};

const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));

let lang = window.cool?.preferences?.lang === 'en' ? 'en' : (localStorage.getItem('kidslab.lang') === 'en' ? 'en' : 'zh');
let theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
let soundOn = true;

const t = () => I18N[lang];

const state = {
  preset: 'flower',
  speed: 'mid',
  lift3d: false,
  program: null,
  actionIdx: 0,
  playing: false,
  progress: 0,
  turtleX: 0,
  turtleY: 0,
  turtleZ: 0,
  turtleAngle: 0,
  penColor: '#06b6d4',
  drawnCount: 0,
  totalTurnSoFar: 0,
  demo: { active: false, step: 0, paused: false, timer: 0, snapshot: null },
};

/* ---------- Subtle Web Audio ---------- */
let audioCtx = null;
function ensureAudio() {
  if (!soundOn) return null;
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}
function playDrawBlip(idx) {
  const ctx = ensureAudio();
  if (!ctx || idx % 2 !== 0) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const freq = 340 + ((idx * 37) % 360);
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.025, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.07);
}

/* ---------- Three.js Scene ---------- */
const container = $('#turtleScene');
let renderer = null;
let scene = null;
let camera = null;
let controls = null;
let hasWebGL = true;

let skyMesh = null;
let boardMat = null;
let deskMat = null;
let ambientLights = {};
let ribbonGroup = null;
let turtleGroup = null;
let turtleNibMat = null;
let flippers = [];
let sparkGroup = null;
let sparks = [];

const VIEWS = {
  studio: { pos: new THREE.Vector3(8.2, 8.2, 10.6), target: new THREE.Vector3(1.5, 0.3, 0) },
  top: { pos: new THREE.Vector3(1.5, 15.2, 1.6), target: new THREE.Vector3(1.5, 0, 0) },
  ribbon: { pos: new THREE.Vector3(10.6, 4.1, 6.8), target: new THREE.Vector3(1.4, 1.25, 0) },
  turtle: { pos: new THREE.Vector3(2.8, 2.5, 3.2), target: new THREE.Vector3(0.3, 0.35, 0) },
};
let camGoal = null;

function buildSkyTex(isDark) {
  const c = document.createElement('canvas');
  c.width = 32; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  if (isDark) {
    g.addColorStop(0, '#071112');
    g.addColorStop(0.55, '#102221');
    g.addColorStop(1, '#1a2f2e');
  } else {
    g.addColorStop(0, '#d8ecea');
    g.addColorStop(0.5, '#f0f4ec');
    g.addColorStop(1, '#e1e8dc');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBoardTex(isDark) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 1024;
  const ctx = c.getContext('2d');
  ctx.fillStyle = isDark ? '#132221' : '#fcfbf6';
  ctx.fillRect(0, 0, 1024, 1024);

  // Fine grid
  ctx.strokeStyle = isDark ? 'rgba(94, 234, 212, 0.10)' : 'rgba(13, 148, 136, 0.10)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 1024; i += 64) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 1024); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(1024, i); ctx.stroke();
  }
  // Major center crosshairs
  ctx.strokeStyle = isDark ? 'rgba(94, 234, 212, 0.25)' : 'rgba(13, 148, 136, 0.22)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(512, 0); ctx.lineTo(512, 1024); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 512); ctx.lineTo(1024, 512); ctx.stroke();

  // Subtle compass rings
  for (const r of [160, 320, 440]) {
    ctx.beginPath();
    ctx.arc(512, 512, r, 0, Math.PI * 2);
    ctx.strokeStyle = isDark ? 'rgba(251, 191, 36, 0.10)' : 'rgba(217, 119, 6, 0.12)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Border frame line
  ctx.strokeStyle = isDark ? 'rgba(251, 191, 36, 0.35)' : 'rgba(13, 148, 136, 0.30)';
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 20, 984, 984);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDeskTex(isDark) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = isDark ? '#0b1212' : '#d8dfd3';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 64; i++) {
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.02)' : 'rgba(90,105,85,0.05)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, i * 8);
    ctx.lineTo(512, i * 8 + Math.sin(i) * 4);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildTurtle() {
  const g = new THREE.Group();
  const shellMat = new THREE.MeshPhysicalMaterial({
    color: '#0f766e',
    roughness: 0.22,
    metalness: 0.12,
    clearcoat: 0.92,
    clearcoatRoughness: 0.1,
  });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#e5b857', metalness: 0.85, roughness: 0.25 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#4ade80', roughness: 0.45 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.1 });

  // Domed hexagonal ceramic shell
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), shellMat);
  shell.scale.set(0.95, 0.72, 1.16);
  shell.position.y = 0.08;
  shell.castShadow = true;
  g.add(shell);

  // Brass rim ring around shell skirt
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.028, 10, 24), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(0.96, 1.16, 1);
  rim.position.y = 0.095;
  g.add(rim);

  // Center raised hexagon scute ornament
  const scute = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.05, 6), rimMat);
  scute.position.y = 0.345;
  g.add(scute);

  // Head facing -Z (north)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 14), skinMat);
  head.position.set(0, 0.14, -0.49);
  head.scale.set(1, 0.88, 1.1);
  head.castShadow = true;
  g.add(head);

  // Cute glossy eyes
  for (const sx of [-0.078, 0.078]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), eyeMat);
    eye.position.set(sx, 0.19, -0.6);
    g.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), new THREE.MeshBasicMaterial({ color: '#fff' }));
    glint.position.set(sx + 0.009, 0.205, -0.625);
    g.add(glint);
  }

  // Flippers (animated while crawling!)
  flippers = [];
  const fCoords = [
    [-0.36, -0.18, 0.45],
    [0.36, -0.18, -0.45],
    [-0.32, 0.24, 0.9],
    [0.32, 0.24, -0.9],
  ];
  fCoords.forEach(([fx, fz, baseRot], idx) => {
    const f = new THREE.Mesh(new THREE.SphereGeometry(idx < 2 ? 0.12 : 0.09, 10, 8), skinMat);
    f.scale.set(1.45, 0.32, 0.72);
    f.position.set(fx, 0.07, fz);
    f.rotation.y = baseRot;
    f.userData.baseRot = baseRot;
    f.userData.side = idx % 2 === 0 ? 1 : -1;
    f.castShadow = true;
    g.add(f);
    flippers.push(f);
  });

  // Glowing ink nib crystal trailing right at center-back
  turtleNibMat = new THREE.MeshBasicMaterial({ color: '#06b6d4' });
  const nib = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), turtleNibMat);
  nib.position.set(0, 0.11, 0.44);
  g.add(nib);

  return g;
}

function buildStudioProps() {
  const ceramicMat = new THREE.MeshPhysicalMaterial({ color: '#f3ede0', roughness: 0.25, clearcoat: 0.6 });
  const terracottaMat = new THREE.MeshStandardMaterial({ color: '#c26d4a', roughness: 0.85 });
  const soilMat = new THREE.MeshStandardMaterial({ color: '#453022', roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#3b8c66', roughness: 0.5 });

  // Pencil holder cup at back-left
  const cupGroup = new THREE.Group();
  cupGroup.position.set(-6.1, 0, -3.1);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.46, 1.15, 24), ceramicMat);
  cup.position.y = 0.575;
  cup.castShadow = true;
  cupGroup.add(cup);
  const pencilColors = ['#f43f5e', '#f59e0b', '#06b6d4', '#8b5cf6', '#22c55e'];
  pencilColors.forEach((col, i) => {
    const a = (i / pencilColors.length) * Math.PI * 2;
    const pencil = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 1.55, 6),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 })
    );
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.065, 0.22, 6),
      new THREE.MeshStandardMaterial({ color: '#e5c192', roughness: 0.7 })
    );
    tip.position.y = 0.885;
    pencil.add(shaft, tip);
    pencil.position.set(Math.cos(a) * 0.24, 1.05, Math.sin(a) * 0.24);
    pencil.rotation.set((Math.sin(a)) * 0.22, 0, (-Math.cos(a)) * 0.22);
    cupGroup.add(pencil);
  });
  scene.add(cupGroup);

  // Cute succulent pots at back-right and front-left
  [
    { x: 6.0, z: -3.2, s: 1.0 },
    { x: -6.0, z: 3.1, s: 0.78 },
  ].forEach(({ x, z, s }) => {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);
    pg.scale.setScalar(s);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.42, 0.72, 18), terracottaMat);
    pot.position.y = 0.36;
    pot.castShadow = true;
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 16), soilMat);
    soil.position.y = 0.71;
    pg.add(pot, soil);
    for (let layer = 0; layer < 2; layer++) {
      const count = layer === 0 ? 7 : 5;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + layer * 0.4;
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.16 - layer * 0.03, 0.48 - layer * 0.08, 5), leafMat);
        leaf.position.set(Math.cos(a) * (0.24 - layer * 0.11), 0.86 + layer * 0.16, Math.sin(a) * (0.24 - layer * 0.11));
        leaf.rotation.set(Math.sin(a) * (0.8 - layer * 0.28), -a, -Math.cos(a) * (0.8 - layer * 0.28));
        leaf.castShadow = true;
        pg.add(leaf);
      }
    }
    scene.add(pg);
  });
}

function initThree() {
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch {
    hasWebGL = false;
    $('#nogl').hidden = false;
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = theme === 'dark' ? 1.12 : 1.04;
  container.appendChild(renderer.domElement);

  scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 90);
  camera.position.copy(VIEWS.studio.pos);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.target.copy(VIEWS.studio.target);
  controls.minDistance = 3.2;
  controls.maxDistance = 24;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.addEventListener('start', () => {
    camGoal = null;
    if (state.demo.active && !state.demo.paused) pauseDemoForTakeover();
  });

  skyMesh = new THREE.Mesh(
    new THREE.SphereGeometry(42, 24, 16),
    new THREE.MeshBasicMaterial({ map: buildSkyTex(theme === 'dark'), side: THREE.BackSide })
  );
  scene.add(skyMesh);

  const hemi = new THREE.HemisphereLight('#f8fffd', '#5f7368', theme === 'dark' ? 0.52 : 0.92);
  const key = new THREE.DirectionalLight('#fff8eb', theme === 'dark' ? 1.85 : 1.75);
  key.position.set(7.5, 13, 6.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -9; key.shadow.camera.right = 9;
  key.shadow.camera.top = 9; key.shadow.camera.bottom = -9;
  const rim = new THREE.DirectionalLight('#5eead4', theme === 'dark' ? 0.9 : 0.35);
  rim.position.set(-7, 5, -6);
  scene.add(hemi, key, rim);
  ambientLights = { hemi, key, rim };

  // Desk floor
  deskMat = new THREE.MeshStandardMaterial({ map: makeDeskTex(theme === 'dark'), roughness: 0.85 });
  const desk = new THREE.Mesh(new THREE.CylinderGeometry(18, 18, 0.25, 64), deskMat);
  desk.position.y = -0.14;
  desk.receiveShadow = true;
  scene.add(desk);

  // Oak drafting frame + Brass corner mounts
  const oakMat = new THREE.MeshStandardMaterial({ color: '#b48352', roughness: 0.48 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#e5b857', metalness: 0.88, roughness: 0.24 });
  const frame = new THREE.Mesh(new RoundedBoxGeometry(10.2, 0.26, 10.2, 4, 0.08), oakMat);
  frame.position.y = 0.06;
  frame.castShadow = true;
  frame.receiveShadow = true;
  scene.add(frame);

  for (const sx of [-4.95, 4.95]) {
    for (const sz of [-4.95, 4.95]) {
      const cap = new THREE.Mesh(new RoundedBoxGeometry(0.45, 0.31, 0.45, 2, 0.04), brassMat);
      cap.position.set(sx, 0.075, sz);
      scene.add(cap);
    }
  }

  // Drawing paper surface with engraved coordinate grid
  boardMat = new THREE.MeshStandardMaterial({ map: makeBoardTex(theme === 'dark'), roughness: 0.72, metalness: 0.02 });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 9.4), boardMat);
  board.rotation.x = -Math.PI / 2;
  board.position.y = 0.195;
  board.receiveShadow = true;
  scene.add(board);

  buildStudioProps();

  ribbonGroup = new THREE.Group();
  scene.add(ribbonGroup);

  sparkGroup = new THREE.Group();
  scene.add(sparkGroup);

  turtleGroup = buildTurtle();
  turtleGroup.position.set(0, 0.21, 0);
  scene.add(turtleGroup);

  window.addEventListener('resize', () => {
    if (!renderer || !camera) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  window.__TURTLE_DEBUG__ = {
    getState: () => ({
      preset: state.preset,
      lift3d: state.lift3d,
      segments: state.program?.stats?.segments ?? 0,
      drawnCount: state.drawnCount,
      totalTurn: state.program?.stats?.totalTurnDeg ?? 0,
      demoActive: state.demo.active,
      demoStep: state.demo.step,
    }),
    setView: (v) => setViewPreset(v),
  };

  requestAnimationFrame(animate);
}

/* ---------- 3D Ink Segment Builder ---------- */
function clearRibbons() {
  if (ribbonGroup) {
    while (ribbonGroup.children.length > 0) {
      const child = ribbonGroup.children[0];
      child.geometry?.dispose?.();
      child.material?.dispose?.();
      ribbonGroup.remove(child);
    }
  }
  state.drawnCount = 0;
  state.totalTurnSoFar = 0;
}

function mapPoint(x, z, stepIdx, totalSegs) {
  const fit = state.program?.fit || { scale: 0.03, centerX: 0, centerZ: 0 };
  const wx = (x - fit.centerX) * fit.scale;
  const wz = (z - fit.centerZ) * fit.scale;
  const liftY = state.lift3d
    ? 0.26 + (stepIdx / Math.max(1, totalSegs)) * 3.15
    : 0.245 + Math.min(0.35, stepIdx * 0.0012);
  return new THREE.Vector3(wx, liftY, wz);
}

function addSegmentMesh(a) {
  if (!ribbonGroup || !a.penDown) return;
  const totalSegs = Math.max(1, state.program?.stats?.segments || 1);
  const p1 = mapPoint(a.x1, a.z1, a.stepIndex, totalSegs);
  const p2 = mapPoint(a.x2, a.z2, a.stepIndex + 1, totalSegs);
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = dir.length();
  if (len < 0.001) return;

  const radius = Math.max(0.022, Math.min(0.095, a.width * 0.014));
  const col = new THREE.Color(a.color);
  const mat = new THREE.MeshStandardMaterial({
    color: col,
    emissive: col,
    emissiveIntensity: theme === 'dark' ? 0.58 : 0.26,
    roughness: 0.28,
    metalness: 0.2,
  });

  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 10), mat);
  cyl.position.copy(p1).add(p2).multiplyScalar(0.5);
  cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  cyl.castShadow = true;
  ribbonGroup.add(cyl);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.06, 8, 8), mat);
  cap.position.copy(p2);
  ribbonGroup.add(cap);

  spawnSpark(p2, a.color);
  state.penColor = a.color;
  if (turtleNibMat) turtleNibMat.color.set(a.color);
  playDrawBlip(a.stepIndex);
}

function spawnSpark(pos, hex) {
  if (!sparkGroup || sparks.length > 36) return;
  const m = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.055, 0),
    new THREE.MeshBasicMaterial({ color: hex })
  );
  m.position.copy(pos);
  sparkGroup.add(m);
  sparks.push({ mesh: m, vy: 0.8 + Math.random() * 0.8, life: 0.42 });
}

function syncTurtlePose(x, y, z, angleDeg) {
  if (!turtleGroup) return;
  turtleGroup.position.set(x, y, z);
  // Our turtle head faces -Z when rotation.y === 0; clockwise turn = negative rotation.y
  turtleGroup.rotation.y = -(angleDeg * Math.PI) / 180;
}

/* ---------- Run / Rebuild Program ---------- */
function showError(msg) {
  const box = $('#errBox');
  if (!msg) { box.hidden = true; box.textContent = ''; return; }
  box.hidden = false;
  box.textContent = msg;
}

function compileAndRun({ instant = false, insight = null } = {}) {
  const code = $('#codeInput').value;
  const res = compileTurtle(code);
  if (!res.ok) {
    state.playing = false;
    const msg = res.errorType === 'need_num'
      ? t().errNeedNum(res.token)
      : res.errorType === 'need_bracket'
        ? t().errBracket
        : res.errorType === 'too_many'
          ? t().errTooMany
          : t().errUnknown(res.token);
    showError(msg);
    return false;
  }
  showError('');
  state.program = res;
  state.actionIdx = 0;
  clearRibbons();

  const totalSegs = Math.max(1, res.stats.segments);
  const startPt = mapPoint(0, 0, 0, totalSegs);
  state.turtleX = startPt.x;
  state.turtleY = startPt.y;
  state.turtleZ = startPt.z;
  state.turtleAngle = 0;
  syncTurtlePose(startPt.x, startPt.y, startPt.z, 0);

  if (instant || state.speed === 'instant' || !hasWebGL) {
    let lastPt = startPt;
    let lastAng = 0;
    for (const a of res.actions) {
      if (a.type === 'move') {
        if (a.penDown) {
          addSegmentMesh(a);
          state.drawnCount += 1;
        }
        lastPt = mapPoint(a.x2, a.z2, state.drawnCount, totalSegs);
        lastAng = a.angle;
      } else if (a.type === 'turn') {
        lastAng = a.angleTo;
        state.totalTurnSoFar += (a.angleTo - a.angleFrom);
      }
    }
    state.playing = false;
    state.turtleX = lastPt.x; state.turtleY = lastPt.y; state.turtleZ = lastPt.z;
    state.turtleAngle = lastAng;
    syncTurtlePose(lastPt.x, lastPt.y, lastPt.z, lastAng);
  } else {
    state.playing = true;
    state.progress = 0;
  }

  $('#insightText').textContent = insight || t().customInsight(res.stats.segments, res.stats.totalTurnDeg);
  syncStatsUI();
  return true;
}

function loadPreset(id, { instant = false } = {}) {
  const p = PRESETS[id];
  if (!p) return;
  state.preset = id;
  $('#codeInput').value = p[lang].code;
  $$('.preset-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.preset === id));
  compileAndRun({ instant, insight: p.desc[lang] });
}

function syncStatsUI() {
  const st = state.program?.stats || { segments: 0, totalTurnDeg: 0, maxDepth: 0, totalDist: 0, turns: 0, endAngle: 0 };
  $('#hudSegs').textContent = String(state.playing ? state.drawnCount : st.segments);
  $('#hudTurn').textContent = `${Math.round(state.playing ? state.totalTurnSoFar : st.totalTurnDeg)}°`;
  $('#hudDepth').textContent = t().depthFmt(st.maxDepth);
  $('#stDist').textContent = String(st.totalDist);
  $('#stTurns').textContent = String(st.turns);
  $('#stAngle').textContent = `${Math.round(((state.turtleAngle % 360) + 360) % 360)}°`;
}

/* ---------- Views & Theme ---------- */
function setViewPreset(name) {
  const v = VIEWS[name];
  if (!v) return;
  camGoal = { pos: v.pos.clone(), target: v.target.clone() };
  $$('.view-pill').forEach((b) => b.classList.toggle('is-active', b.dataset.view === name));
}

function applyTheme(next) {
  theme = next === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  if (window.cool?.preferences?.setTheme) window.cool.preferences.setTheme(theme);
  try { localStorage.setItem('kidslab.theme', theme); } catch { /* ignore */ }
  $('#themeBtn').textContent = theme === 'dark' ? '☀️' : '🌙';
  if (skyMesh) {
    skyMesh.material.map?.dispose();
    skyMesh.material.map = buildSkyTex(theme === 'dark');
    skyMesh.material.needsUpdate = true;
  }
  if (boardMat) {
    boardMat.map?.dispose();
    boardMat.map = makeBoardTex(theme === 'dark');
    boardMat.needsUpdate = true;
  }
  if (deskMat) {
    deskMat.map?.dispose();
    deskMat.map = makeDeskTex(theme === 'dark');
    deskMat.needsUpdate = true;
  }
  if (ambientLights.hemi) {
    ambientLights.hemi.intensity = theme === 'dark' ? 0.52 : 0.92;
    ambientLights.key.intensity = theme === 'dark' ? 1.85 : 1.75;
    ambientLights.rim.intensity = theme === 'dark' ? 0.9 : 0.35;
  }
}

/* ---------- 5-Step Bilingual Guided Demo ---------- */
function clearDemoTimer() {
  if (state.demo.timer) { clearTimeout(state.demo.timer); state.demo.timer = 0; }
}

function startGuidedDemo() {
  if (!state.demo.active) {
    state.demo.snapshot = {
      preset: state.preset,
      code: $('#codeInput').value,
      lift3d: state.lift3d,
      speed: state.speed,
      camPos: camera ? camera.position.clone() : null,
      camTarget: controls ? controls.target.clone() : null,
    };
  }
  state.demo.active = true;
  state.demo.paused = false;
  $('#demoCard').hidden = false;
  goDemoStep(0);
}

function pauseDemoForTakeover() {
  clearDemoTimer();
  state.demo.paused = true;
  $('#demoHint').textContent = t().demoPaused;
}

function endGuidedDemo({ restore = true } = {}) {
  clearDemoTimer();
  state.demo.active = false;
  state.demo.paused = false;
  $('#demoCard').hidden = true;
  if (restore && state.demo.snapshot) {
    const snap = state.demo.snapshot;
    state.lift3d = snap.lift3d;
    $('#lift3dToggle').checked = snap.lift3d;
    state.speed = snap.speed;
    $('#codeInput').value = snap.code;
    state.preset = snap.preset;
    $$('.preset-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.preset === snap.preset));
    compileAndRun({ instant: true, insight: PRESETS[snap.preset]?.desc[lang] });
    if (snap.camPos && snap.camTarget) camGoal = { pos: snap.camPos.clone(), target: snap.camTarget.clone() };
    state.demo.snapshot = null;
  }
}

function goDemoStep(stepIdx) {
  clearDemoTimer();
  const clamped = Math.max(0, Math.min(4, stepIdx));
  state.demo.step = clamped;
  state.demo.paused = false;
  renderDemoCard();

  if (clamped === 0) {
    state.lift3d = false;
    $('#lift3dToggle').checked = false;
    setViewPreset('studio');
    loadPreset('square', { instant: true });
  } else if (clamped === 1) {
    state.lift3d = false;
    $('#lift3dToggle').checked = false;
    setViewPreset('top');
    state.speed = 'mid';
    loadPreset('square', { instant: false });
  } else if (clamped === 2) {
    state.lift3d = false;
    $('#lift3dToggle').checked = false;
    setViewPreset('studio');
    state.speed = 'mid';
    loadPreset('star', { instant: false });
  } else if (clamped === 3) {
    state.lift3d = true;
    $('#lift3dToggle').checked = true;
    setViewPreset('ribbon');
    state.speed = 'fast';
    loadPreset('flower', { instant: false });
  } else if (clamped === 4) {
    setViewPreset('studio');
  }

  if (clamped < 4 && !state.demo.paused) {
    const dur = clamped === 3 ? 12000 : 10000;
    state.demo.timer = setTimeout(() => {
      if (state.demo.active && !state.demo.paused && state.demo.step === clamped) {
        goDemoStep(clamped + 1);
      }
    }, dur);
  }
}

function renderDemoCard() {
  const s = t().demoSteps[state.demo.step];
  $('#demoBadge').textContent = t().stepsBadge(state.demo.step + 1, 5);
  $('#demoTitle').textContent = s.title;
  $('#demoWhatText').textContent = s.what;
  $('#demoPlayText').textContent = s.play;
  $('#demoHint').textContent = state.demo.paused ? t().demoPaused : t().demoAuto;
  $('#demoPrevBtn').disabled = state.demo.step === 0;
  $('#demoNextBtn').textContent = state.demo.step === 4 ? t().demoFinish : t().demoNext;
  $$('#demoDots span').forEach((el, idx) => el.classList.toggle('is-active', idx === state.demo.step));
}

/* ---------- Build Dynamic UI ---------- */
function buildPresets() {
  const host = $('#presetGrid');
  host.innerHTML = '';
  Object.entries(PRESETS).forEach(([id, p]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'preset-btn' + (id === state.preset ? ' is-active' : '');
    b.dataset.preset = id;
    b.textContent = p[lang].label;
    b.addEventListener('click', () => {
      if (state.demo.active) pauseDemoForTakeover();
      loadPreset(id);
    });
    host.appendChild(b);
  });
}

function buildQuickChips() {
  const host = $('#quickChips');
  host.innerHTML = '';
  QUICK_CHIPS[lang].forEach((c) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'qchip';
    b.textContent = c.label;
    b.addEventListener('click', () => {
      const ed = $('#codeInput');
      const val = ed.value.trim();
      ed.value = val ? `${val}\n${c.insert}` : c.insert;
      ed.focus();
    });
    host.appendChild(b);
  });
}

function buildDocsTable() {
  const tbl = $('#docsTable');
  tbl.innerHTML = t().docs.map(([cmd, desc]) => `<tr><td>${cmd}</td><td>${desc}</td></tr>`).join('');
}

function applyLang() {
  document.title = t().doc;
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  $('#langBtn').textContent = t().langBtn;
  $$('[data-t]').forEach((el) => {
    const key = el.dataset.t;
    if (typeof t()[key] === 'string') el.textContent = t()[key];
  });
  buildPresets();
  buildQuickChips();
  buildDocsTable();
  if (PRESETS[state.preset]) {
    $('#codeInput').value = PRESETS[state.preset][lang].code;
    $('#insightText').textContent = PRESETS[state.preset].desc[lang];
  }
  if (state.demo.active) renderDemoCard();
  syncStatsUI();
}

/* ---------- Animation Loop ---------- */
let prevTime = performance.now();
let clockSec = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - prevTime) / 1000);
  prevTime = now;
  clockSec += dt;

  if (camGoal && controls && camera) {
    camera.position.lerp(camGoal.pos, Math.min(1, dt * 4.5));
    controls.target.lerp(camGoal.target, Math.min(1, dt * 4.5));
    if (camera.position.distanceTo(camGoal.pos) < 0.04) {
      camera.position.copy(camGoal.pos);
      controls.target.copy(camGoal.target);
      camGoal = null;
    }
  }
  controls?.update();

  // Playback turtle actions smoothly
  if (state.playing && state.program) {
    const budget = state.speed === 'slow' ? 2 : state.speed === 'mid' ? 6 : 18;
    const totalSegs = Math.max(1, state.program.stats.segments);
    let processed = 0;
    while (processed < budget && state.actionIdx < state.program.actions.length) {
      const a = state.program.actions[state.actionIdx++];
      if (a.type === 'move') {
        if (a.penDown) {
          addSegmentMesh(a);
          state.drawnCount += 1;
        }
        const pt = mapPoint(a.x2, a.z2, state.drawnCount, totalSegs);
        state.turtleX = pt.x; state.turtleY = pt.y; state.turtleZ = pt.z;
        state.turtleAngle = a.angle;
        syncTurtlePose(pt.x, pt.y, pt.z, a.angle);
        processed += 1;
      } else if (a.type === 'turn') {
        state.turtleAngle = a.angleTo;
        state.totalTurnSoFar += (a.angleTo - a.angleFrom);
        syncTurtlePose(state.turtleX, state.turtleY, state.turtleZ, a.angleTo);
      }
    }
    if (state.actionIdx >= state.program.actions.length) state.playing = false;
    syncStatsUI();
  }

  // Flipper paddle animation
  const swimAmp = state.playing ? 0.34 : 0.06;
  const swimFreq = state.playing ? 16 : 2.2;
  flippers.forEach((f, idx) => {
    f.rotation.y = f.userData.baseRot + Math.sin(clockSec * swimFreq + idx * 1.1) * swimAmp * f.userData.side;
  });

  // Sparks decay
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.life -= dt;
    s.mesh.position.y += s.vy * dt;
    s.mesh.rotation.y += dt * 6;
    const k = Math.max(0.01, s.life / 0.42);
    s.mesh.scale.setScalar(k);
    if (s.life <= 0) {
      sparkGroup.remove(s.mesh);
      s.mesh.geometry?.dispose?.();
      s.mesh.material?.dispose?.();
      sparks.splice(i, 1);
    }
  }

  renderer?.render(scene, camera);
}

/* ---------- Wire Events ---------- */
function bindEvents() {
  $$('.view-pill').forEach((b) => b.addEventListener('click', () => setViewPreset(b.dataset.view)));

  $('#runBtn').addEventListener('click', () => {
    if (state.demo.active) pauseDemoForTakeover();
    state.preset = '';
    $$('.preset-btn').forEach((b) => b.classList.remove('is-active'));
    compileAndRun({ instant: false });
  });

  $('#clearBtn').addEventListener('click', () => {
    state.playing = false;
    state.program = null;
    clearRibbons();
    syncTurtlePose(0, 0.21, 0, 0);
    state.turtleAngle = 0;
    syncStatsUI();
  });

  $('#lift3dToggle').addEventListener('change', (e) => {
    state.lift3d = Boolean(e.target.checked);
    compileAndRun({ instant: true, insight: PRESETS[state.preset]?.desc[lang] });
    if (state.lift3d) setViewPreset('ribbon');
  });

  $$('#speedChips .chip-btn').forEach((b) => {
    b.addEventListener('click', () => {
      state.speed = b.dataset.speed;
      $$('#speedChips .chip-btn').forEach((x) => x.classList.toggle('is-active', x === b));
    });
  });

  $('#themeBtn').addEventListener('click', () => applyTheme(theme === 'dark' ? 'light' : 'dark'));
  $('#langBtn').addEventListener('click', () => {
    lang = lang === 'zh' ? 'en' : 'zh';
    try { localStorage.setItem('kidslab.lang', lang); } catch { /* ignore */ }
    if (window.cool?.preferences?.setLang) window.cool.preferences.setLang(lang);
    applyLang();
    compileAndRun({ instant: true, insight: PRESETS[state.preset]?.desc[lang] });
  });
  $('#soundBtn').addEventListener('click', () => {
    soundOn = !soundOn;
    $('#soundBtn').textContent = soundOn ? '🔊' : '🔇';
    $('#soundBtn').setAttribute('aria-pressed', String(soundOn));
  });
  $('#panelToggleBtn').addEventListener('click', () => {
    const open = $('#controlPanel').classList.toggle('is-open');
    $('#panelToggleBtn').setAttribute('aria-expanded', String(open));
  });

  $('#demoBtn').addEventListener('click', startGuidedDemo);
  $('#demoCloseBtn').addEventListener('click', () => endGuidedDemo({ restore: true }));
  $('#demoPrevBtn').addEventListener('click', () => { goDemoStep(state.demo.step - 1); pauseDemoForTakeover(); });
  $('#demoNextBtn').addEventListener('click', () => {
    if (state.demo.step >= 4) endGuidedDemo({ restore: true });
    else { goDemoStep(state.demo.step + 1); pauseDemoForTakeover(); }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.demo.active) endGuidedDemo({ restore: true });
  });
}

bindEvents();
applyTheme(theme);
applyLang();
initThree();
loadPreset('flower', { instant: true });
