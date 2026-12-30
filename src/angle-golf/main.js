import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { parseAngle, angleKind, missPath } from './model.mjs';

const $ = (s) => document.querySelector(s);
const canvas = $('#stage');
const nogl = $('#nogl');

const HOLES = [
  { kicker: 'hole1Kicker', title: 'hole1Title', mission: 'hole1Mission', answer: 0, tee: { x: 92, y: 324 }, cup: { x: 700, y: 324 }, success: 'directSuccess', hint: 'hint1', path: [{ x: 92, y: 324 }, { x: 700, y: 324 }] },
  { kicker: 'hole2Kicker', title: 'hole2Title', mission: 'hole2Mission', answer: 27, tee: { x: 90, y: 350 }, cup: { x: 620, y: 80 }, success: 'gateSuccess', hint: 'hint2', path: [{ x: 90, y: 350 }, { x: 620, y: 80 }] },
  { kicker: 'hole3Kicker', title: 'hole3Title', mission: 'hole3Mission', answer: 60, tee: { x: 80, y: 320 }, cup: { x: 690, y: 216.55 }, success: 'bankSuccess', hint: 'hint3', path: [{ x: 80, y: 320 }, { x: 230.11, y: 60 }, { x: 414.86, y: 380 }, { x: 599.62, y: 60 }, { x: 690, y: 216.55 }] },
];

const I18N = {
  zh: {
    doc: '角度高尔夫 · KidsLab', back: '返回平台', title: '角度高尔夫', guidedDemo: '完整演示', controls: '球童台', workbench: '球童台',
    hole: '球洞', angleLabel: '角度', strokes: '杆数', hint: '轻提示', restart: '重打本洞',
    camHero: '全景', camTee: '发球台', camCup: '球洞', camTop: '俯瞰', camHint: '报出角度，挥杆看球沿这个角度飞出',
    demoWhatTag: '这是什么', demoHowTag: '怎么玩', demoPrev: '上一步', demoNext: '下一步', demoFinish: '完成演示',
    hole1Kicker: '热身果岭', hole1Title: '0° 直推', hole1Mission: '水平向右就是 0°。报出角度，让球沿基准线进洞。',
    hole2Kicker: '风车斜坡', hole2Title: '锐角穿门', hole2Mission: '球洞在基准线上方。估出锐角，让球从黄色门框正中穿过。',
    hole3Kicker: '镜面决赛', hole3Title: '三墙反弹', hole3Mission: '上下墙像镜子。用同一个锐角连续反弹三次，一杆进洞。',
    ready: '输入角度，再挥杆！', readyNext: '这一洞准备好了。报出角度吧！',
    shooting: (a) => '第 ' + a + '° 杆出发——看轨迹！',
    tooHigh: (n) => '角度大了约 ' + n + '°。把瞄准线往下压一点。',
    tooLow: (n) => '角度小了约 ' + n + '°。把瞄准线往上抬一点。',
    directSuccess: '漂亮的 0° 直推！基准线就是最可靠的起点。',
    gateSuccess: '穿门进洞！你报出的 27° 是一个锐角。',
    bankSuccess: '三次反弹全部命中！每次都是 30° 入射、30° 反射。',
    nextHole: '下一洞', shoot: '挥杆',
    hint1: '看水平虚线：它就是 0°，不用把杆抬起来。',
    hint2: '先找 30° 刻度，再稍微往 0° 方向退一点。',
    hint3: '试试量角器上最常见的 60°；碰墙时要从法线量角。',
    restarted: '球回到发球点。本洞可以重新判断。',
    invalidAngle: '请输入 0° 到 180° 之间的整数。',
    lockedHole: '先完成前一洞',
    zeroAngle: '0° 基准线', acuteAngle: '锐角', rightAngle: '直角', obtuseAngle: '钝角', straightAngle: '平角',
    angleType: (a, k) => a + '° · ' + k,
    finalTitle: '三墙神仙球！', finalText: '你用数字瞄准，还看见了每次反弹里相等的入射角与反射角。', playAgain: '再打一轮',
  },
  en: {
    doc: 'Angle Golf · KidsLab', back: 'Back to platform', title: 'Angle Golf', guidedDemo: 'Guided demo', controls: 'Caddie desk', workbench: 'Caddie desk',
    hole: 'Hole', angleLabel: 'Angle', strokes: 'Strokes', hint: 'Small hint', restart: 'Replay hole',
    camHero: 'Overview', camTee: 'Tee', camCup: 'Cup', camTop: 'Top', camHint: 'Call an angle, then swing and watch the ball follow it',
    demoWhatTag: 'What is this', demoHowTag: 'How to play', demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Finish demo',
    hole1Kicker: 'Warm-up green', hole1Title: 'The 0° Putt', hole1Mission: 'Straight right is 0°. Call the angle and roll along the baseline.',
    hole2Kicker: 'Windmill slope', hole2Title: 'Acute Gate', hole2Mission: 'The cup sits above the baseline. Estimate the acute angle and thread the yellow gate.',
    hole3Kicker: 'Mirror final', hole3Title: 'Three Banks', hole3Mission: 'The top and bottom walls act like mirrors. Use one acute angle to bank three times and sink it.',
    ready: 'Type an angle, then swing!', readyNext: 'This hole is ready. Call your angle!',
    shooting: (a) => 'The ' + a + '° shot is away — watch the trail!',
    tooHigh: (n) => 'About ' + n + '° too high. Lower the aim a little.',
    tooLow: (n) => 'About ' + n + '° too low. Raise the aim a little.',
    directSuccess: 'Perfect 0° putt! The baseline is a dependable starting point.',
    gateSuccess: 'Through the gate! Your 27° shot is an acute angle.',
    bankSuccess: 'All three banks landed! Each one shows 30° in and 30° out.',
    nextHole: 'Next hole', shoot: 'Swing',
    hint1: 'Look at the horizontal dashed line: it is 0°, so do not lift the club.',
    hint2: 'Find 30° first, then move slightly back toward 0°.',
    hint3: 'Try the familiar 60° mark; at a wall, measure from the normal.',
    restarted: 'The ball is back on the tee. Judge this hole again.',
    invalidAngle: 'Enter a whole number from 0° to 180°.',
    lockedHole: 'Finish the previous hole first',
    zeroAngle: '0° baseline', acuteAngle: 'Acute angle', rightAngle: 'Right angle', obtuseAngle: 'Obtuse angle', straightAngle: 'Straight angle',
    angleType: (a, k) => a + '° · ' + k,
    finalTitle: 'Three-bank wonder shot!', finalText: 'You aimed with numbers and saw equal incidence and reflection angles at every bank.', playAgain: 'Play all holes again',
  },
};

const demoText = {
  zh: [
    { title: '第 1 步：角度球场', what: '这是一座迷你高尔夫球场。发球点旁有量角器，水平向右是 0° 基准线。', how: '先看量角器，再报出你判断的角度。' },
    { title: '第 2 步：读出角度', what: '量角器上的弧线和度数会跟着输入实时变化。', how: '第 1 洞沿基准线，角度是 0°。' },
    { title: '第 3 步：挥杆看轨迹', what: '球杆会挥动，球沿着报出的角度飞出，并留下轨迹。', how: '角度对了，球就进洞。' },
    { title: '第 4 步：偏了就修正', what: '角度偏大或偏小，球会偏离球洞，提示会告诉你差了多少。', how: '根据轨迹把角度改回来。' },
    { title: '第 5 步：锐角与反弹', what: '后面的球洞要用锐角穿门，或让球在墙上反弹。入射角等于反射角。', how: '离开演示，从第 1 洞开始。' },
  ],
  en: [
    { title: 'Step 1: Angle course', what: 'This is a mini golf course. A protractor sits by the tee, and straight right is the 0° baseline.', how: 'Read the protractor, then call the angle.' },
    { title: 'Step 2: Read the angle', what: 'The arc and the degree label follow the angle you enter.', how: 'Hole 1 follows the baseline, so the angle is 0°.' },
    { title: 'Step 3: Swing and watch', what: 'The club swings, and the ball flies along the called angle, leaving a trail.', how: 'If the angle is right, the ball drops in.' },
    { title: 'Step 4: Correct a miss', what: 'If the angle is too high or too low, the ball misses and the hint says by how much.', how: 'Use the trail to adjust the angle.' },
    { title: 'Step 5: Acute angles and banks', what: 'Later holes use an acute angle through a gate, or banks off the walls. The angle in equals the angle out.', how: 'Leave the demo and start from hole 1.' },
  ],
};

let lang = 'zh';
try { lang = localStorage.getItem('kidslab.lang') || (navigator.language?.startsWith('zh') ? 'zh' : 'en'); } catch {}
if (lang !== 'en') lang = 'zh';
let theme = 'light';
try { theme = localStorage.getItem('kidslab.theme') || 'light'; } catch {}
document.documentElement.dataset.theme = theme;
const t = (key, ...args) => {
  const value = I18N[lang][key];
  return typeof value === 'function' ? value(...args) : value;
};

const SAVE_KEY = 'kidslab.angle-golf';
const saved = (() => { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') || {}; } catch { return {}; } })();
let holeIndex = 0;
let unlocked = Math.min(HOLES.length - 1, Math.max(0, Number(saved.unlocked) || 0));
let completed = new Set(Array.isArray(saved.completed) ? saved.completed : []);
let strokes = 0;
let busy = false;
let holeWon = false;
let angle = 0;
let statusKey = 'ready';
let statusArg = null;
let trailPts = null;
let ballPos = null;
let resultKey = null;
let swing = null;
let shotWatch = 0;
let shot = null;
const demo = { active: false, step: 0, saved: null };
const currentHole = () => HOLES[holeIndex];

function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ unlocked, completed: [...completed] })); } catch {}
}

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { if (nogl) nogl.hidden = false; }
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 160);
const controls = renderer ? new OrbitControls(camera, canvas) : null;
if (controls) { controls.enableDamping = true; controls.enableRotate = false; controls.enablePan = false; controls.enableZoom = false; }
function detectSoftware() {
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const raw = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return /swiftshader|llvmpipe|software|mesa offscreen/i.test(String(raw || ''));
  } catch { return false; }
}
const softwareGL = renderer ? detectSoftware() : false;
if (renderer) {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  if (!softwareGL) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  }
}

const SCALE = 0.013;
function toWorld(p) { return new THREE.Vector3((p.x - 400) * SCALE, 0, (p.y - 220) * SCALE); }

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
function labelSprite(text, opt = {}) {
  const c = document.createElement('canvas');
  c.width = opt.w || 256; c.height = opt.h || 112;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
  sp.material.map.colorSpace = THREE.SRGBColorSpace;
  sp.userData = { canvas: c, bg: opt.bg || 'rgba(255,248,230,0.95)', fg: opt.fg || '#3d2a12', font: opt.font || 48 };
  sp.scale.set(opt.sx || 1.2, opt.sy || 0.5, 1);
  paintLabel(sp, text);
  return sp;
}
function paintLabel(sp, text) {
  const c = sp.userData.canvas;
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = sp.userData.bg;
  g.strokeStyle = '#8a5a22';
  g.lineWidth = 7;
  g.beginPath(); g.roundRect(8, 8, c.width - 16, c.height - 16, 20); g.fill(); g.stroke();
  g.fillStyle = sp.userData.fg;
  g.font = '800 ' + sp.userData.font + 'px sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, c.height / 2 + 2);
  sp.material.map.needsUpdate = true;
}

const course = new THREE.Group();
const aim = new THREE.Group();
const ball = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 16), new THREE.MeshStandardMaterial({ color: 0xf7f7f2, roughness: 0.28 }));
const club = new THREE.Group();
const trailLine = new THREE.Group();
scene.add(course, aim, ball, club, trailLine);
let degreeLabel, baseLabel, cupFlag;
let golfer;

function buildWorld() {
  scene.background = new THREE.Color(0x8fd0f2);
  scene.fog = new THREE.Fog(0xb7e0f6, 22, 55);
  scene.add(new THREE.HemisphereLight(0xfff6e0, 0x5d8a48, 0.9));
  const sun = new THREE.DirectionalLight(0xfff2cc, 1.3);
  sun.position.set(-6, 12, 5);
  scene.add(sun);

  const ground = new THREE.Mesh(new THREE.CircleGeometry(48, 48), new THREE.MeshStandardMaterial({ color: 0x6faf55, roughness: 0.92 }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const fairway = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.08, 6.2), new THREE.MeshStandardMaterial({ color: 0x8fd15a, roughness: 0.8 }));
  fairway.position.y = 0.04;
  scene.add(fairway);
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0x7cc24c, roughness: 0.82 });
  for (let i = -4; i <= 4; i++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.02, 6.0), stripeMat);
    stripe.position.set(i * 1.15, 0.09, 0);
    scene.add(stripe);
  }

  const hillMat = new THREE.MeshStandardMaterial({ color: 0x5e9a4c, roughness: 0.9 });
  [[-12, -14, 5.5], [1, -16, 7], [13, -13, 5]].forEach(([x, z, r]) => {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 10), hillMat);
    hill.scale.y = 0.36;
    hill.position.set(x, -0.4, z);
    scene.add(hill);
  });
  for (let i = 0; i < 12; i++) {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 1.2, 7), new THREE.MeshStandardMaterial({ color: 0x6b4226 }));
    trunk.position.y = 0.6;
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 10), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x2f7a3a : 0x246b34 }));
    crown.position.y = 1.5;
    tree.add(trunk, crown);
    const x = -11 + i * 2.0;
    tree.position.set(x, 0, -5.6 - (i % 3) * 0.4);
    scene.add(tree);
  }
  [[-6.2, 4.6], [6.4, 4.8], [-4.4, 5.4], [3.8, 5.6], [0.4, 5.8], [-7.2, 3.6], [7.4, 3.4]].forEach(([x, z], i) => {
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshStandardMaterial({ color: 0x3d8a3c }));
    bush.scale.y = 0.65;
    bush.position.set(x, 0.22, z);
    scene.add(bush);
    if (i % 2 === 0) {
      const flower = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshStandardMaterial({ color: [0xff7aa2, 0xffd15a, 0xffffff][i % 3] }));
      flower.position.set(x + 0.3, 0.28, z + 0.2);
      scene.add(flower);
    }
  });
  const pond = new THREE.Mesh(new THREE.CircleGeometry(1.3, 24), new THREE.MeshStandardMaterial({ color: 0x4aa3d8, roughness: 0.2, metalness: 0.2 }));
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(7.2, 0.03, 2.6);
  scene.add(pond);
  const clubhouse = new THREE.Group();
  const house = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.5, 1.6), new THREE.MeshStandardMaterial({ color: 0xf2e2c4 }));
  house.position.y = 0.75;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.7, 0.8, 4), new THREE.MeshStandardMaterial({ color: 0xb5523a }));
  roof.position.y = 1.85;
  roof.rotation.y = Math.PI / 4;
  clubhouse.add(house, roof);
  clubhouse.position.set(-7.4, 0, -3.6);
  scene.add(clubhouse);

  const bag = new THREE.Group();
  const bagBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.9, 10), new THREE.MeshStandardMaterial({ color: 0xc44536, roughness: 0.5 }));
  bagBody.position.y = 0.45;
  bag.add(bagBody);
  [0xd9dde3, 0xf0c43a, 0x8fd0f2].forEach((c, i) => {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 6), new THREE.MeshStandardMaterial({ color: c, metalness: 0.4 }));
    shaft.position.set(-0.08 + i * 0.08, 1.05, 0);
    shaft.rotation.z = (i - 1) * 0.12;
    bag.add(shaft);
  });
  bag.position.set(-5.6, 0, 3.3);
  scene.add(bag);
  const bench = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.42), new THREE.MeshStandardMaterial({ color: 0xa86a38 }));
  seat.position.y = 0.4;
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.42, 0.08), new THREE.MeshStandardMaterial({ color: 0x8d5428 }));
  back.position.set(0, 0.66, -0.18);
  bench.add(seat, back);
  bench.position.set(5.4, 0, 3.5);
  scene.add(bench);
  [[-2.2, 4.2, 0xff7aa2], [0.6, 4.5, 0xffd15a], [2.8, 4.1, 0xffffff], [-4.6, 4.0, 0xff9f68], [4.2, 4.4, 0xff7aa2], [-6.4, 2.4, 0xffd15a]].forEach(([x, z, c]) => {
    const flower = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.15 }));
    flower.position.set(x, 0.16, z);
    scene.add(flower);
  });

  [[-3.6, 2.15], [-1.8, 2.35], [0.2, 2.2], [2.1, 2.4], [3.8, 2.15], [-3.2, -2.25], [-1.2, -2.4], [0.8, -2.2], [2.6, -2.35], [4.2, -2.15]].forEach(([x, z], i) => {
    const c = [0xff7aa2, 0xffd15a, 0xffffff, 0xff9f68][i % 4];
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.22, 6), new THREE.MeshStandardMaterial({ color: 0x2f7a3a }));
    stem.position.set(x, 0.16, z);
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.22 }));
    bloom.position.set(x, 0.3, z);
    scene.add(stem, bloom);
  });
  [[-2.6, 2.7], [1.4, 2.85], [3.3, -2.7], [-0.4, -2.75]].forEach(([x, z], i) => {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22 + (i % 2) * 0.06, 0), new THREE.MeshStandardMaterial({ color: 0x8d8a82, roughness: 0.9 }));
    rock.position.set(x, 0.14, z);
    rock.rotation.set(0.3, i, 0.2);
    scene.add(rock);
  });

  golfer = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.42, 4, 8), new THREE.MeshStandardMaterial({ color: 0x3d6fd6 }));
  body.position.y = 0.55;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), new THREE.MeshStandardMaterial({ color: 0xf1c7a0 }));
  head.position.y = 1.12;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe24b4b }));
  cap.position.y = 1.2;
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1c1c1c });
  [-0.07, 0.07].forEach((x) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), eyeMat);
    eye.position.set(x, 1.14, 0.17);
    golfer.add(eye);
  });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 12, Math.PI), new THREE.MeshStandardMaterial({ color: 0x8a3b32 }));
  smile.position.set(0, 1.05, 0.17);
  smile.rotation.z = Math.PI;
  golfer.add(smile);
  const armMat = new THREE.MeshStandardMaterial({ color: 0x3d6fd6 });
  [-0.24, 0.24].forEach((x, i) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.32, 3, 6), armMat);
    arm.position.set(x, 0.62, 0.08);
    arm.rotation.z = i ? -0.5 : 0.7;
    golfer.add(arm);
  });
  [-0.1, 0.1].forEach((x) => {
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.2), new THREE.MeshStandardMaterial({ color: 0xf4f1ea }));
    shoe.position.set(x, 0.04, 0.04);
    golfer.add(shoe);
  });
  golfer.add(body, head, cap);
  scene.add(golfer);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.15, 8), new THREE.MeshStandardMaterial({ color: 0xd9dde3, metalness: 0.6, roughness: 0.3 }));
  shaft.position.y = 0.55;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.28, 8), new THREE.MeshStandardMaterial({ color: 0x222222 }));
  grip.position.y = 1.05;
  const headClub = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.12), new THREE.MeshStandardMaterial({ color: 0xcfd5dc, metalness: 0.7, roughness: 0.25 }));
  headClub.position.set(0.1, 0.04, 0);
  club.add(shaft, grip, headClub);

  cupFlag = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 8), new THREE.MeshStandardMaterial({ color: 0xf4f4f4 }));
  pole.position.y = 0.75;
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.46), new THREE.MeshStandardMaterial({ color: 0xe23b3b, side: THREE.DoubleSide }));
  flag.position.set(0.28, 1.28, 0);
  const holeMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 20), new THREE.MeshStandardMaterial({ color: 0x1a1a1a }));
  holeMesh.position.y = 0.08;
  cupFlag.add(pole, flag, holeMesh);
  course.add(cupFlag);

  degreeLabel = labelSprite('0°', { sx: 0.9, sy: 0.4, font: 52 });
  baseLabel = labelSprite('0°', { sx: 1.1, sy: 0.36, font: 40 });
  aim.add(degreeLabel, baseLabel);
}

function clearGroup(g) {
  while (g.children.length) {
    const c = g.children.pop();
    if (c.geometry) c.geometry.dispose();
  }
}

function rebuildHole() {
  [...course.children].forEach((c) => { if (c !== cupFlag) course.remove(c); });
  const hole = currentHole();
  const cup = toWorld(hole.cup);
  cupFlag.position.copy(cup);
  if (holeIndex === 2) {
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xd9c39a, roughness: 0.55 });
    const top = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.42, 0.22), wallMat);
    top.position.set(0, 0.28, (60 - 220) * SCALE);
    const bot = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.42, 0.22), wallMat);
    bot.position.set(0, 0.28, (380 - 220) * SCALE);
    course.add(top, bot);
  }
  if (holeIndex === 1) {
    const mid = { x: (hole.tee.x + hole.cup.x) / 2, y: (hole.tee.y + hole.cup.y) / 2 };
    const gate = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: 0xf0c43a, roughness: 0.4 });
    [-0.38, 0.38].forEach((dx) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.1), postMat);
      post.position.set(dx, 0.45, 0);
      gate.add(post);
    });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.1), postMat);
    bar.position.y = 0.9;
    gate.add(bar);
    const p = toWorld(mid);
    gate.position.copy(p);
    gate.rotation.y = -Math.atan2(hole.cup.y - hole.tee.y, hole.cup.x - hole.tee.x) + Math.PI / 2;
    course.add(gate);
  }
  const tee = toWorld(hole.tee);
  const teePad = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.06, 16), new THREE.MeshStandardMaterial({ color: 0xf2e2b0 }));
  teePad.position.set(tee.x, 0.1, tee.z);
  course.add(teePad);
  golfer.position.set(tee.x - 0.7, 0, tee.z + 0.55);
  club.position.set(tee.x - 0.15, 0, tee.z + 0.15);
  updateAim();
  placeBall();
}

function updateAim() {
  [...aim.children].forEach((c) => { if (c !== degreeLabel && c !== baseLabel) aim.remove(c); });
  const tee = toWorld(currentHole().tee);
  aim.position.set(tee.x, 0.12, tee.z);
  const radius = 1.35;
  const ring = new THREE.Mesh(new THREE.RingGeometry(radius - 0.04, radius, 48, 1, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0xfff4d0, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
  ring.rotation.x = -Math.PI / 2;
  aim.add(ring);
  for (let d = 0; d <= 180; d += 15) {
    const a = THREE.MathUtils.degToRad(d);
    const tick = new THREE.Mesh(new THREE.BoxGeometry(d % 45 === 0 ? 0.16 : 0.09, 0.02, 0.025), new THREE.MeshBasicMaterial({ color: 0x5a3a16 }));
    tick.position.set(Math.cos(a) * radius, 0.02, -Math.sin(a) * radius);
    tick.rotation.y = a;
    aim.add(tick);
  }
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.015, 0.03), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  base.position.set(1.1, 0.015, 0);
  aim.add(base);
  const rad = THREE.MathUtils.degToRad(angle);
  const aimLen = 2.3;
  const aimBar = new THREE.Mesh(new THREE.BoxGeometry(aimLen, 0.02, 0.035), new THREE.MeshBasicMaterial({ color: 0xffb703 }));
  aimBar.position.set(Math.cos(rad) * aimLen / 2, 0.03, -Math.sin(rad) * aimLen / 2);
  aimBar.rotation.y = rad;
  aim.add(aimBar);
  if (angle > 0) {
    const arc = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.84, 40, 1, 0, rad), new THREE.MeshBasicMaterial({ color: 0xff8a3d, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }));
    arc.rotation.x = -Math.PI / 2;
    aim.add(arc);
  }
  degreeLabel.position.set(Math.cos(rad / 2) * 1.05, 0.55, -Math.sin(rad / 2) * 1.05);
  paintLabel(degreeLabel, angle + '°');
  baseLabel.position.set(1.7, 0.35, 0.28);
  paintLabel(baseLabel, lang === 'zh' ? '0° 基准线' : '0° baseline');
}

function placeBall() {
  const p = ballPos ? toWorld(ballPos) : toWorld(currentHole().tee);
  ball.position.set(p.x, 0.2, p.z);
}

function drawTrail() {
  clearGroup(trailLine);
  if (!trailPts || trailPts.length < 2) return;
  const pts = trailPts.map((p) => { const w = toWorld(p); return new THREE.Vector3(w.x, 0.16, w.z); });
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0);
  const geo = new THREE.TubeGeometry(curve, Math.max(8, pts.length * 6), 0.035, 6, false);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: holeWon ? 0xffe08a : 0xff6b4a }));
  trailLine.add(mesh);
}

function pathLength(points) {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  return total;
}
function pointAlong(points, distance) {
  let remaining = distance;
  for (let i = 1; i < points.length; i++) {
    const start = points[i - 1];
    const end = points[i];
    const length = Math.hypot(end.x - start.x, end.y - start.y);
    if (remaining <= length) {
      const ratio = length ? remaining / length : 0;
      return { x: start.x + (end.x - start.x) * ratio, y: start.y + (end.y - start.y) * ratio };
    }
    remaining -= length;
  }
  return { ...points[points.length - 1] };
}

function setStatus(key, arg) { statusKey = key; statusArg = arg; }
function statusText() {
  const value = I18N[lang][statusKey];
  return typeof value === 'function' ? value(statusArg) : (value || '');
}

function renderNav() {
  const nav = $('#holeNav');
  nav.innerHTML = HOLES.map((_, i) => '<button class="chapter-btn ' + (i === holeIndex ? 'is-active' : '') + '" type="button" data-hole="' + i + '" ' + (i > unlocked ? 'disabled' : '') + '>' + String(i + 1).padStart(2, '0') + '</button>').join('');
  nav.querySelectorAll('[data-hole]').forEach((b) => b.addEventListener('click', () => {
    const i = Number(b.dataset.hole);
    if (i > unlocked) { setStatus('lockedHole'); render(); return; }
    startHole(i);
  }));
}

function render() {
  document.title = t('doc');
  document.querySelectorAll('[data-t]').forEach((node) => {
    const key = node.getAttribute('data-t');
    if (typeof I18N[lang][key] === 'string') node.textContent = I18N[lang][key];
  });
  $('#langBtn').textContent = lang === 'zh' ? 'EN' : '中';
  $('#holeNav').setAttribute('aria-label', lang === 'zh' ? '球洞' : 'Holes');
  document.querySelector('.quick-angles')?.setAttribute('aria-label', lang === 'zh' ? '快捷角度' : 'Quick angles');
  $('#themeBtn').textContent = theme === 'light' ? '🌙' : '☀️';
  $('#themeBtn').setAttribute('aria-label', lang === 'zh' ? (theme === 'light' ? '切换深色主题' : '切换浅色主题') : (theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'));
  const hole = currentHole();
  $('#levelText').textContent = (holeIndex + 1) + '/3';
  $('#angleHud').textContent = angle + '°';
  $('#strokeCount').textContent = String(strokes);
  $('#holeKicker').textContent = t(hole.kicker);
  $('#holeNumber').textContent = String(holeIndex + 1).padStart(2, '0');
  $('#holeTitle').textContent = t(hole.title);
  $('#holeMission').textContent = t(hole.mission);
  $('#status').textContent = statusText();
  const kind = t(angleKind(angle));
  $('#angleType').textContent = angle === 0 ? t('zeroAngle') : t('angleType', angle, kind);
  $('#shootLabel').textContent = t(holeWon && holeIndex < HOLES.length - 1 ? 'nextHole' : 'shoot');
  $('#shootBtn').disabled = busy || (holeWon && holeIndex === HOLES.length - 1);
  $('#resultBurst').textContent = resultKey ? t(resultKey) : '';
  renderNav();
  updateAim();
  drawTrail();
  placeBall();
}

function startHole(index, message = 'readyNext') {
  holeIndex = index;
  strokes = 0;
  busy = false;
  holeWon = false;
  angle = currentHole().answer === 0 ? 0 : 30;
  $('#angleInput').value = String(angle);
  trailPts = null;
  ballPos = null;
  resultKey = null;
  shot = null;
  swing = null;
  setModal(false);
  setStatus(message);
  rebuildHole();
  render();
}

function setModal(open) {
  $('#completeModal').hidden = !open;
  document.querySelector('.course') && (document.querySelector('.course').inert = open);
  document.querySelector('.bar').inert = open;
  if (open) requestAnimationFrame(() => $('#playAgainBtn').focus());
}

function updateAngle(value) {
  if (demo.active || busy) return;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return;
  angle = Math.max(0, Math.min(180, Math.round(parsed)));
  $('#angleInput').value = String(angle);
  render();
}

function shoot() {
  if (demo.active || busy) return;
  if (holeWon) {
    if (holeIndex < HOLES.length - 1) startHole(holeIndex + 1);
    return;
  }
  const submitted = parseAngle($('#angleInput').value);
  if (submitted === null) {
    setStatus('invalidAngle');
    render();
    return;
  }
  angle = submitted;
  $('#angleInput').value = String(angle);
  const hole = currentHole();
  const success = angle === hole.answer;
  const points = success ? hole.path : missPath(holeIndex, hole, angle);
  strokes += 1;
  busy = true;
  trailPts = points;
  ballPos = { ...points[0] };
  resultKey = null;
  setStatus('shooting', angle);
  swing = { t0: performance.now() };
  shot = { points, total: pathLength(points), success, start: 0, started: false };
  const watch = ++shotWatch;
  setTimeout(() => {
    if (watch !== shotWatch || !shot) return;
    if (!shot.started) { shot.started = true; shot.start = performance.now(); }
    ballPos = { ...shot.points[shot.points.length - 1] };
    finishShot();
  }, 2200);
  render();
}

function finishShot() {
  const success = shot.success;
  shot = null;
  if (success) {
    busy = false;
    holeWon = true;
    completed.add(holeIndex);
    unlocked = Math.max(unlocked, Math.min(HOLES.length - 1, holeIndex + 1));
    persist();
    resultKey = currentHole().success;
    setStatus(currentHole().success);
    if (holeIndex === HOLES.length - 1) {
      window.cool?.complete?.();
      setTimeout(() => setModal(true), 430);
    }
    render();
  } else {
    const delta = Math.max(1, Math.round(Math.abs(angle - currentHole().answer)));
    setStatus(angle > currentHole().answer ? 'tooHigh' : 'tooLow', delta);
    render();
    setTimeout(() => {
      if (holeWon) return;
      busy = false;
      ballPos = null;
      trailPts = null;
      render();
    }, 160);
  }
}

const cam = { name: 'hero' };
function applyCamera() {
  const portrait = camera.aspect < 0.85;
  const presets = portrait ? {
    hero: { pos: [-15.5, 13.5, 1.2], look: [0.4, 0.1, 0.6] },
    tee: { pos: [-2.2, 5.2, 6.4], look: [-3.2, 0.2, 1.2] },
    cup: { pos: [2.4, 5.4, 6.2], look: [3.2, 0.2, 0.4] },
    top: { pos: [0, 14, 0.4], look: [0, 0, 0] },
  } : {
    hero: { pos: [0.2, 8.2, 10.6], look: [0.85, 0.15, 0.1] },
    tee: { pos: [-2.6, 4.4, 5.6], look: [-2.4, 0.2, 1.0] },
    cup: { pos: [2.2, 4.6, 5.8], look: [3.0, 0.2, 0.2] },
    top: { pos: [0.6, 13, 0.6], look: [0.6, 0, 0] },
  };
  const p = presets[cam.name] || presets.hero;
  camera.position.set(...p.pos);
  controls.target.set(...p.look);
  camera.lookAt(controls.target);
}
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  if (renderer) {
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, softwareGL ? 1 : 2));
    renderer.setSize(innerWidth, innerHeight, false);
  }
  applyCamera();
}

function snapshot() {
  return { holeIndex, unlocked, completed: [...completed], strokes, holeWon, angle, statusKey, statusArg, modal: $('#completeModal').hidden };
}
function restore(s) {
  if (!s) return;
  holeIndex = s.holeIndex;
  unlocked = s.unlocked;
  completed = new Set(s.completed);
  strokes = s.strokes;
  holeWon = s.holeWon;
  angle = s.angle;
  statusKey = s.statusKey;
  statusArg = s.statusArg;
  $('#angleInput').value = String(angle);
  trailPts = null; ballPos = null; busy = false; shot = null;
  setModal(!s.modal ? false : true);
  $('#completeModal').hidden = s.modal;
  rebuildHole();
  render();
}
function applyDemoStep(i) {
  demo.step = i;
  holeIndex = i >= 4 ? 1 : 0;
  strokes = 0;
  busy = false;
  holeWon = false;
  trailPts = null;
  ballPos = null;
  resultKey = null;
  shot = null;
  angle = 0;
  if (i === 1) angle = 0;
  if (i === 2) { angle = 0; holeWon = true; trailPts = HOLES[0].path; ballPos = HOLES[0].cup; resultKey = 'directSuccess'; setStatus('directSuccess'); }
  if (i === 3) { angle = 18; trailPts = missPath(0, HOLES[0], 18); ballPos = trailPts[trailPts.length - 1]; setStatus('tooHigh', 18); }
  if (i === 4) { angle = 27; trailPts = HOLES[1].path; ballPos = HOLES[1].cup; holeWon = true; setStatus('gateSuccess'); resultKey = 'gateSuccess'; }
  if (i < 2) setStatus('ready');
  $('#angleInput').value = String(angle);
  setModal(false);
  rebuildHole();
  const steps = demoText[lang];
  const s = steps[demo.step];
  $('#demoBadge').textContent = (demo.step + 1) + ' / ' + steps.length;
  $('#demoTitle').textContent = s.title;
  $('#demoWhat').textContent = s.what;
  $('#demoHow').textContent = s.how;
  $('#demoProgress').querySelectorAll('.demo-seg').forEach((seg, idx) => {
    seg.classList.toggle('is-done', idx < demo.step);
    seg.classList.toggle('is-active', idx === demo.step);
  });
  $('#demoPrevBtn').disabled = demo.step === 0;
  $('#demoNextBtn').innerHTML = demo.step === steps.length - 1 ? '<span>' + t('demoFinish') + '</span> ✓' : '<span>' + t('demoNext') + '</span> →';
  render();
}
function startDemo() {
  if (!demo.active) demo.saved = snapshot();
  demo.active = true;
  $('#sidePanel').classList.remove('is-open');
  $('#demoCard').hidden = false;
  applyDemoStep(0);
}
function stopDemo() {
  demo.active = false;
  $('#demoCard').hidden = true;
  restore(demo.saved);
}

$('#minusBtn').addEventListener('click', () => updateAngle(angle - 1));
$('#plusBtn').addEventListener('click', () => updateAngle(angle + 1));
$('#angleInput').addEventListener('change', () => {
  const parsed = parseAngle($('#angleInput').value);
  if (parsed === null) { setStatus('invalidAngle'); render(); return; }
  updateAngle(parsed);
});
$('#angleInput').addEventListener('input', () => {
  const parsed = parseAngle($('#angleInput').value);
  if (parsed !== null) updateAngle(parsed);
});
document.querySelectorAll('.quick-angles [data-angle]').forEach((b) => b.addEventListener('click', () => updateAngle(b.dataset.angle)));
$('#shootBtn').addEventListener('click', shoot);
$('#hintBtn').addEventListener('click', () => { if (!demo.active) { setStatus(currentHole().hint); render(); } });
$('#restartBtn').addEventListener('click', () => { if (!demo.active) { startHole(holeIndex, 'restarted'); } });
$('#playAgainBtn').addEventListener('click', () => { unlocked = 0; completed = new Set(); persist(); startHole(0, 'ready'); $('#shootBtn').focus(); });
$('#demoBtn').addEventListener('click', () => demo.active ? stopDemo() : startDemo());
$('#demoCloseBtn').addEventListener('click', stopDemo);
$('#demoPrevBtn').addEventListener('click', () => { if (demo.step > 0) applyDemoStep(demo.step - 1); });
$('#demoNextBtn').addEventListener('click', () => { if (demo.step >= 4) stopDemo(); else applyDemoStep(demo.step + 1); });
$('#panelToggleBtn').addEventListener('click', () => { const open = $('#sidePanel').classList.toggle('is-open'); $('#panelToggleBtn').setAttribute('aria-expanded', String(open)); });
$('#panelCloseBtn')?.addEventListener('click', () => $('#sidePanel').classList.remove('is-open'));
document.querySelectorAll('.cam-btn').forEach((b) => b.addEventListener('click', () => {
  cam.name = b.dataset.cam;
  document.querySelectorAll('.cam-btn').forEach((x) => x.classList.toggle('is-active', x === b));
  applyCamera();
}));
let muted = false;
try { muted = localStorage.getItem('kidslab.sound.muted') === '1'; } catch {}
function syncSound() {
  $('#soundBtn').setAttribute('aria-pressed', muted ? 'true' : 'false');
  $('#soundBtn').textContent = muted ? '🔇' : '🔊';
  $('#soundBtn').setAttribute('aria-label', muted ? (lang === 'zh' ? '打开声音' : 'Turn sound on') : (lang === 'zh' ? '关闭声音' : 'Turn sound off'));
}
$('#soundBtn').addEventListener('click', () => { muted = !muted; try { localStorage.setItem('kidslab.sound.muted', muted ? '1' : '0'); } catch {} syncSound(); });
$('#langBtn').addEventListener('click', () => {
  lang = lang === 'zh' ? 'en' : 'zh';
  try { localStorage.setItem('kidslab.lang', lang); } catch {}
  if (demo.active) applyDemoStep(demo.step); else render();
  syncSound();
});
$('#themeBtn').addEventListener('click', () => {
  theme = theme === 'light' ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('kidslab.theme', theme); } catch {}
  render();
});
window.addEventListener('resize', resize);

if (renderer) buildWorld();
syncSound();
startHole(0, 'ready');
resize();

function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  if (swing) {
    const p = Math.min(1, (now - swing.t0) / 180);
    club.rotation.z = Math.sin(p * Math.PI) * -1.1;
    if (p >= 1) { club.rotation.z = 0; swing = null; if (shot) { shot.started = true; shot.start = now; } }
  }
  if (shot && shot.started) {
    const duration = Math.min(680, Math.max(380, shot.total * 0.8));
    const progress = Math.min(1, (now - shot.start) / duration);
    ballPos = pointAlong(shot.points, shot.total * (1 - Math.pow(1 - progress, 2)));
    placeBall();
    if (progress >= 1) finishShot();
  }
  if (cupFlag) cupFlag.children[1].rotation.y = Math.sin(now / 500) * 0.25;
  controls?.update();
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);

window.__GOLF__ = { getState: () => ({ hole: holeIndex, angle, strokes, holeWon, demo: demo.active, status: statusText() }) };
