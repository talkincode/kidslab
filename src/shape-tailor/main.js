import * as THREE from 'three';
import { MISSIONS, answerFor, formatLength, formatArea, quoteResult } from './model.mjs';

const I18N = {
  zh: {
    doc: '图形裁缝铺 · KidsLab', back: '返回平台', title: '图形裁缝铺',
    guidedDemo: '完整演示', demoWhatTag: '这是什么', demoHowTag: '怎么玩',
    demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始玩',
    cut: '剪刀开剪', slide: '平移拼合', quote: '确认报价', next: '下一位客人', finish: '挂上公式墙',
    hint: '给我一点提示', reset: '收回这块布重裁', playAgain: '再开一铺',
    shapeLabel: '布料', baseLabel: '底', heightLabel: '高', areaLabel: '面积',
    unit: '平方厘米（cm²）', soundOff: '关闭声音', soundOn: '打开声音', navLabel: '订单进度',
    tailor: '裁缝', customer: '客人',
    finalKicker: '三种布料，一张转化族谱', finalTitle: '你剪出了面积公式墙！',
    shapeNames: ['平行四边形', '三角形', '梯形'],
    kickers: ['客人来了 · 平行四边形布', '第二位 · 三角形头巾', '压轴单 · 梯形桌布'],
    titles: ['只会给长方形报价', '两块一样的才能拼', '上下底一加就好算'],
    prompts: [
      '裁一刀，把斜角挪到另一头，变成好算的长方形。',
      '复制一块同样的三角形，拼成平行四边形，再把面积折半。',
      '裁开梯形再拼合，用上下底的平均长度乘高。',
    ],
    stepperLabels: ['这块布的面积是？', '三角形面积是？', '梯形面积是？'],
    starts: [
      '先看清平行四边形的底和高，再点「剪刀开剪」。',
      '先看清三角形的底和高，再点「剪刀开剪」复制一块同样的三角形。',
      '先看清梯形的上底、下底和高，再点「剪刀开剪」。',
    ],
    afterCut: [
      '剪好了！下一步点「平移拼合」，把斜角挪到另一头。',
      '复制好了！下一步点「平移拼合」，让两块三角形拼成平行四边形。',
      '裁好了！下一步点「平移拼合」，把剪下的一块挪过去补齐。',
    ],
    afterSnap: [
      '拼成长方形了，底 8 cm、高 5 cm。下一步用加减按钮报出面积，单位是 cm²，再点「确认报价」。',
      '拼成平行四边形了。它的面积是底 8 cm × 高 6 cm，三角形是这个平行四边形的一半。下一步报出三角形面积，再点「确认报价」。',
      '拼好了。下一步用上下底的平均长度乘高，报出梯形面积，单位是 cm²，再点「确认报价」。',
    ],
    adjusted: (n) => '现在报价 ' + n + ' cm²。下一步点「确认报价」。',
    wrongLow: (n) => '报价 ' + n + ' cm² 偏低。下一步按拼好的图形重新算面积，改完再确认报价。',
    wrongHigh: (n) => '报价 ' + n + ' cm² 偏高。下一步按拼好的图形重新算面积，改完再确认报价。',
    correct: [
      '成交！平行四边形面积 = 底 × 高 = 8 cm × 5 cm = 40 cm²。下一步接待下一位客人。',
      '成交！三角形面积 = ½ × 底 × 高 = ½ × 8 cm × 6 cm = 24 cm²。下一步接待下一位客人。',
      '成交！梯形面积 = (上底 + 下底) ÷ 2 × 高 = (6 cm + 10 cm) ÷ 2 × 4 cm = 32 cm²。下一步挂上公式墙。',
    ],
    formulasLocked: ['先变成会算的图形', '先拼成平行四边形', '先割补成规则图形'],
    formulasOpen: [
      'S = a × h = 8 cm × 5 cm',
      'S = ½ × a × h = ½ × 8 cm × 6 cm',
      'S = (a + b) ÷ 2 × h = (6 cm + 10 cm) ÷ 2 × 4 cm',
    ],
    hints: [
      '沿着高剪下一个直角三角形，再平移到对面，就变成长方形。长方形面积 = 底 × 高。',
      '两块一样的三角形能拼成平行四边形。三角形面积 = 平行四边形面积 ÷ 2。',
      '梯形上下底相加再除以 2，得到平均底，再乘高。',
    ],
    lessons: [
      '割下来的角平移到另一头，面积一点不少。',
      '两块全等三角形拼成平行四边形，所以三角形是它的一半。',
      '上下底相加再除以 2，就是平均底，乘高得到面积。',
    ],
    demo: [
      { title: '第 1 步：走进裁缝铺', what: '这里是图形裁缝铺。客人拿来的布料不是长方形，铺子要先把它们剪拼成会算的图形，再报价。', how: '看中间的裁剪台和布料，再看右侧面板。每一步之后，顶部状态条会告诉你下一步做什么。' },
      { title: '第 2 步：平行四边形', what: '平行四边形可以沿高剪下一个角，再平移到另一头，拼成等底等高的长方形。面积不变。', how: '点「剪刀开剪」，再点「平移拼合」。拼好后用加减按钮报出面积，单位是平方厘米，再确认报价。' },
      { title: '第 3 步：三角形', what: '两块完全一样的三角形可以拼成一个平行四边形。三角形的面积是这个平行四边形的一半。', how: '先复制一块同样的三角形，再平移拼合。算出平行四边形的面积后折半，报出三角形面积。' },
      { title: '第 4 步：梯形', what: '梯形有上底、下底和高。割补之后，可以变成以平均底为底、高不变的图形。', how: '剪开并平移拼合，再用上底加下底除以 2，乘高，报出面积。' },
      { title: '第 5 步：报价要写单位', what: '长度用 cm，面积用 cm²。答对之前，面积一栏保持问号。', how: '报价偏高或偏低时，状态条只告诉你方向，不会直接给出答案。看完后点「开始玩」。' },
    ],
  },
  en: {
    doc: 'Shape Tailor Shop · KidsLab', back: 'Back to platform', title: 'Shape Tailor Shop',
    guidedDemo: 'Guided demo', demoWhatTag: 'What is this', demoHowTag: 'How to play',
    demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Start',
    cut: 'Snip with scissors', slide: 'Slide to join', quote: 'Confirm price', next: 'Next customer', finish: 'Hang the formula wall',
    hint: 'Give me a hint', reset: 'Reset this cloth', playAgain: 'Open shop again',
    shapeLabel: 'Cloth', baseLabel: 'Base', heightLabel: 'Height', areaLabel: 'Area',
    unit: 'square centimetres (cm²)', soundOff: 'Turn sound off', soundOn: 'Turn sound on', navLabel: 'Order progress',
    tailor: 'Tailor', customer: 'Customer',
    finalKicker: 'THREE CLOTHS, ONE FAMILY TREE', finalTitle: 'You cut out the area formula wall!',
    shapeNames: ['Parallelogram', 'Triangle', 'Trapezoid'],
    kickers: ['Customer · parallelogram cloth', 'Second · triangle scarf', 'Finale · trapezoid cloth'],
    titles: ['We only price rectangles', 'Need a matching twin', 'Add the bases first'],
    prompts: [
      'Cut once, slide the slanted corner across, and make a rectangle.',
      'Duplicate the triangle, join a parallelogram, then halve the area.',
      'Cut and reassemble the trapezoid, then multiply the average base by the height.',
    ],
    stepperLabels: ['Area of this cloth?', 'Triangle area?', 'Trapezoid area?'],
    starts: [
      'Look at the parallelogram base and height, then tap “Snip with scissors”.',
      'Look at the triangle base and height, then tap “Snip with scissors” to copy a matching triangle.',
      'Look at the trapezoid top, bottom, and height, then tap “Snip with scissors”.',
    ],
    afterCut: [
      'Cut done. Next, tap “Slide to join” and move the slanted corner to the other side.',
      'Twin ready. Next, tap “Slide to join” so the triangles make a parallelogram.',
      'Cut done. Next, tap “Slide to join” and move the cut piece into place.',
    ],
    afterSnap: [
      'It is a rectangle, base 8 cm and height 5 cm. Next, set the area in cm², then confirm the price.',
      'A parallelogram is joined. Its area is base 8 cm × height 6 cm, and the triangle is half of it. Next, quote the triangle area, then confirm.',
      'Joined. Next, multiply the average of the top and bottom bases by the height, quote the area in cm², then confirm.',
    ],
    adjusted: (n) => 'The quote is now ' + n + ' cm². Next, tap “Confirm price”.',
    wrongLow: (n) => n + ' cm² is too low. Next, recompute from the joined shape, then confirm again.',
    wrongHigh: (n) => n + ' cm² is too high. Next, recompute from the joined shape, then confirm again.',
    correct: [
      'Sold! Parallelogram area = base × height = 8 cm × 5 cm = 40 cm². Next, see the next customer.',
      'Sold! Triangle area = ½ × base × height = ½ × 8 cm × 6 cm = 24 cm². Next, see the next customer.',
      'Sold! Trapezoid area = (top + bottom) ÷ 2 × height = (6 cm + 10 cm) ÷ 2 × 4 cm = 32 cm². Next, hang the formula wall.',
    ],
    formulasLocked: ['Turn it into a known shape first', 'Build a parallelogram first', 'Rebuild a regular shape first'],
    formulasOpen: [
      'S = a × h = 8 cm × 5 cm',
      'S = ½ × a × h = ½ × 8 cm × 6 cm',
      'S = (a + b) ÷ 2 × h = (6 cm + 10 cm) ÷ 2 × 4 cm',
    ],
    hints: [
      'Cut a right triangle along the height and slide it across to make a rectangle. Rectangle area = base × height.',
      'Two matching triangles make a parallelogram. Triangle area = parallelogram area ÷ 2.',
      'Add the top and bottom bases, divide by 2, then multiply by the height.',
    ],
    lessons: [
      'Sliding the cut corner keeps the area exactly the same.',
      'Two congruent triangles make a parallelogram, so a triangle is half.',
      'The average of the two bases, times the height, is the area.',
    ],
    demo: [
      { title: 'Step 1: Enter the tailor shop', what: 'This is a shape tailor shop. Customers bring cloth that is not a rectangle, so the shop cuts and joins it into a shape it can price.', how: 'Look at the cutting table, then the side panel. After each step, the status bar says what to do next.' },
      { title: 'Step 2: Parallelogram', what: 'Cut a corner along the height and slide it across. The parallelogram becomes a rectangle with the same base and height, and the area stays the same.', how: 'Tap “Snip with scissors”, then “Slide to join”. Set the area in square centimetres and confirm.' },
      { title: 'Step 3: Triangle', what: 'Two identical triangles join into a parallelogram. The triangle is half of that parallelogram.', how: 'Copy a matching triangle, slide them together, then halve the parallelogram area.' },
      { title: 'Step 4: Trapezoid', what: 'A trapezoid has a top base, a bottom base, and a height. After cutting and sliding, the average base times the height gives the area.', how: 'Cut, slide to join, then use the average base times the height.' },
      { title: 'Step 5: Keep the units', what: 'Lengths use cm and areas use cm². Before a correct quote, the area readout stays a question mark.', how: 'If a quote is too high or too low, the status bar only says the direction. Then tap “Start”.' },
    ],
  },
};

const STORAGE_KEY = 'kidslab.shape-tailor';
const SOUND_KEY = 'kidslab.sound.muted';
const $ = (s) => document.querySelector(s);
let lang = 'zh';
let t = (key) => I18N[lang][key] ?? key;

function freshState() {
  return { mission: 0, phase: 'ready', guess: MISSIONS[0].defaultGuess, solved: false, completed: false, feedback: 'start', pieceT: 0 };
}
function loadState() {
  const fallback = freshState();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!saved || !Number.isInteger(saved.mission)) return fallback;
    const mission = Math.max(0, Math.min(2, saved.mission));
    const phases = ['ready', 'cut', 'snapped', 'quote', 'solved'];
    const phase = phases.includes(saved.phase) ? saved.phase : 'ready';
    const m = MISSIONS[mission];
    return {
      mission,
      phase,
      guess: Number.isInteger(saved.guess) ? Math.max(m.min, Math.min(m.max, saved.guess)) : m.defaultGuess,
      solved: Boolean(saved.solved) || phase === 'solved',
      completed: Boolean(saved.completed),
      feedback: typeof saved.feedback === 'string' ? saved.feedback : 'start',
      pieceT: phase === 'ready' ? 0 : phase === 'cut' ? 0.45 : 1,
    };
  } catch { return fallback; }
}
let state = loadState();
let demo = { active: false, step: 0, snapshot: null };
function saveState() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {} }
function mission() { return MISSIONS[state.mission]; }

const sound = {
  muted: false, ctx: null,
  tone(freq, dur, type = 'triangle', delay = 0) {
    if (this.muted) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx ||= new AC();
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.04, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now); osc.stop(now + dur + 0.02);
  },
  select() { this.tone(520, 0.08); },
  error() { this.tone(170, 0.16, 'sawtooth'); },
  success() { this.tone(640, 0.12); this.tone(860, 0.16, 'triangle', 0.1); },
  snip() { this.tone(900, 0.05, 'square'); this.tone(500, 0.08, 'square', 0.06); },
};
try { sound.muted = ['1', 'true'].includes(localStorage.getItem(SOUND_KEY)); } catch {}

function detectSoftware() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl') || c.getContext('experimental-webgl');
    if (!gl) return true;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    return /swiftshader|llvmpipe|software/i.test(name);
  } catch { return true; }
}

const canvas = $('#tailorScene');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); }
catch { $('#nogl').hidden = false; }
const softwareGL = renderer ? detectSoftware() : false;
if (renderer) {
  renderer.shadowMap.enabled = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
}
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xd7c4a3);
scene.fog = new THREE.Fog(0xd7c4a3, 28, 64);
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
const world = new THREE.Group();
scene.add(world);

function mat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.04, ...extra });
}
function box(parent, w, h, d, color, x, y, z, extra) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
function cylinder(parent, rt, rb, h, color, x, y, z, segments = 16, extra = {}) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segments), mat(color, extra));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
function sphere(parent, r, color, x, y, z, extra = {}) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat(color, extra));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

scene.add(new THREE.HemisphereLight(0xfff6e8, 0x8a6a4a, 1.35));
const key = new THREE.DirectionalLight(0xffe2bd, 1.8);
key.position.set(-4, 8, 6);
scene.add(key);
const fill = new THREE.DirectionalLight(0xdde7ff, 0.55);
fill.position.set(5, 3, 4);
scene.add(fill);
const lamp = new THREE.PointLight(0xffd7a0, 1.1, 12);
lamp.position.set(0, 3.2, 1.6);
scene.add(lamp);

// floor and walls
const floor = new THREE.Mesh(new THREE.PlaneGeometry(28, 22), mat(0xb98555, { roughness: 0.8 }));
floor.rotation.x = -Math.PI / 2;
world.add(floor);
for (let i = -6; i <= 6; i++) box(world, 0.04, 0.01, 16, 0xa56d42, i * 1.15, 0.01, 1);
const wall = box(world, 22, 7, 0.3, 0xe7d3b0, 0, 3.4, -6.2);
box(world, 22, 0.18, 0.36, 0x8d5a38, 0, 1.15, -6.0);

function shelf(x) {
  box(world, 2.4, 0.12, 0.7, 0x8a5734, x, 2.2, -5.7);
  box(world, 2.4, 0.12, 0.7, 0x8a5734, x, 3.3, -5.7);
  const colors = [0xc45c6a, 0x3f7f9a, 0xd9a441, 0x6a8f5a, 0x7a5ea8];
  colors.forEach((c, i) => {
    const roll = cylinder(world, 0.22, 0.22, 0.7, c, x - 0.9 + i * 0.45, 2.48, -5.55, 14);
    roll.rotation.z = Math.PI / 2;
    const roll2 = cylinder(world, 0.2, 0.2, 0.66, colors[(i + 2) % colors.length], x - 0.85 + i * 0.42, 3.56, -5.55, 14);
    roll2.rotation.z = Math.PI / 2;
  });
}
shelf(-4.4);
shelf(4.2);
box(world, 1.6, 2.2, 0.12, 0xf6efe2, 0, 3.5, -5.95);
{
  // 量尺
  box(world, 1.15, 0.16, 0.03, 0xf2d36b, -0.05, 4.15, -5.87, { roughness: 0.45 });
  for (let i = 0; i < 9; i++) box(world, 0.015, i % 2 ? 0.08 : 0.05, 0.012, 0x5a3a28, -0.52 + i * 0.12, 4.18, -5.85);
  // 图纸：平行四边形与高
  box(world, 0.62, 0.7, 0.02, 0xfffaf0, -0.38, 3.35, -5.87);
  const paperShape = new THREE.Shape();
  paperShape.moveTo(-0.18, -0.16); paperShape.lineTo(0.16, -0.16); paperShape.lineTo(0.24, 0.16); paperShape.lineTo(-0.10, 0.16); paperShape.closePath();
  const paper = new THREE.Mesh(new THREE.ShapeGeometry(paperShape), mat(0xe7a0ad, { roughness: 0.7 }));
  paper.position.set(-0.38, 3.35, -5.85);
  world.add(paper);
  box(world, 0.015, 0.32, 0.012, 0x3a2a24, -0.46, 3.35, -5.84);
  // 价目牌
  box(world, 0.58, 0.78, 0.025, 0x3f6f62, 0.4, 3.32, -5.87);
  box(world, 0.46, 0.08, 0.012, 0xf6efe2, 0.4, 3.55, -5.85);
  box(world, 0.4, 0.06, 0.012, 0xf2d36b, 0.4, 3.38, -5.85);
  box(world, 0.34, 0.06, 0.012, 0xf6efe2, 0.4, 3.22, -5.85);
  box(world, 0.28, 0.06, 0.012, 0xe7a0ad, 0.4, 3.06, -5.85);
}
box(world, 1.7, 0.08, 0.16, 0x8a5734, 0, 4.55, -5.9);

// table
box(world, 5.6, 0.16, 3.2, 0xc99562, 0, 0.92, 0.1, { roughness: 0.55 });
box(world, 5.8, 0.08, 3.4, 0x8d5a36, 0, 0.8, 0.1);
for (const [x, z] of [[-2.4, -1.2], [2.4, -1.2], [-2.4, 1.3], [2.4, 1.3]]) cylinder(world, 0.1, 0.12, 0.8, 0x6e452c, x, 0.4, z, 8);
// cutting mat
box(world, 4.4, 0.03, 2.4, 0x3f6f62, 0, 1.02, 0.05, { roughness: 0.7 });
for (let i = -4; i <= 4; i++) box(world, 0.015, 0.005, 2.2, 0x6f9b8c, i * 0.45, 1.04, 0.05);

// foreground props
cylinder(world, 0.28, 0.32, 0.7, 0xc45c6a, -3.6, 0.35, 2.6, 14);
cylinder(world, 0.26, 0.3, 0.55, 0x3f7f9a, -3.1, 0.28, 3.0, 14);
box(world, 0.7, 0.18, 0.45, 0xf2e2c4, 3.3, 0.12, 2.7);
sphere(world, 0.16, 0xd9a441, 3.55, 0.28, 2.55);
cylinder(world, 0.08, 0.08, 0.7, 0xeee6d6, 3.1, 0.4, 2.9, 10);

function person(options) {
  const g = new THREE.Group();
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.26, 3, 8), mat(options.pants || 0x3a3148));
    leg.position.set(side * 0.13, 0.3, 0);
    g.add(leg);
    const shoe = sphere(g, 0.11, 0x3a2a2a, side * 0.13, 0.1, 0.06);
    shoe.scale.set(0.9, 0.55, 1.4);
  }
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.42, 4, 12), mat(options.coat));
  body.position.y = 0.86;
  g.add(body);
  if (options.apron) {
    box(g, 0.42, 0.62, 0.06, options.apron, 0, 0.68, 0.25);
    box(g, 0.34, 0.05, 0.07, options.apronTrim || 0xffffff, 0, 0.94, 0.26);
  }
  const armL = new THREE.Group();
  const armR = new THREE.Group();
  armL.position.set(-0.32, 1.12, 0);
  armR.position.set(0.32, 1.12, 0);
  for (const [arm, side] of [[armL, -1], [armR, 1]]) {
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.34, 3, 8), mat(options.coat));
    upper.position.y = -0.22;
    arm.add(upper);
    sphere(arm, 0.08, options.skin || 0xf0c2a0, 0, -0.46, 0);
    g.add(arm);
  }
  const head = new THREE.Group();
  head.position.y = 1.58;
  g.add(head);
  sphere(head, 0.3, options.skin || 0xf0c2a0, 0, 0, 0).scale.set(1, 1.02, 0.92);
  for (const side of [-1, 1]) {
    sphere(head, 0.06, 0xffffff, side * 0.105, 0.03, 0.25).scale.set(0.85, 1.15, 0.45);
    sphere(head, 0.035, 0x241a28, side * 0.105, 0.03, 0.275);
    sphere(head, 0.05, 0xef9b88, side * 0.18, -0.07, 0.235).scale.set(1, 0.6, 0.35);
  }
  sphere(head, 0.045, 0xe9ae89, 0, -0.02, 0.285);
  const smile = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.09, -0.09, 0.25), new THREE.Vector3(0, -0.14, 0.265), new THREE.Vector3(0.09, -0.09, 0.25),
  ]);
  head.add(new THREE.Mesh(new THREE.TubeGeometry(smile, 10, 0.014, 6, false), mat(0x7a3c40)));
  if (options.hair) {
    const hair = sphere(head, 0.31, options.hair, 0, 0.08, -0.04);
    hair.scale.set(1.02, 0.72, 1);
  }
  if (options.bun) sphere(head, 0.14, options.hair || 0x3b2a24, 0, 0.28, -0.12);
  if (options.cap) {
    cylinder(head, 0.32, 0.34, 0.16, options.cap, 0, 0.26, 0, 16);
    box(head, 0.42, 0.04, 0.28, options.cap, 0, 0.2, 0.22);
  }
  g.userData.arms = [armL, armR];
  world.add(g);
  return g;
}

const tailor = person({ coat: 0x3e5c4a, apron: 0xf4ead6, apronTrim: 0xc45c6a, hair: 0x3a2a24, bun: true, pants: 0x2c3344 });
const customer = person({ coat: 0xb85c48, hair: 0x5a3a28, cap: 0x6b4a32, pants: 0x3d4658, skin: 0xe8b892 });
// measuring tape around tailor neck
const tape = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 8, 20), mat(0xf2d36b, { roughness: 0.4 }));
tape.position.set(0, 1.22, 0.05);
tape.rotation.x = Math.PI / 2.4;
tailor.add(tape);

// scissors
const scissors = new THREE.Group();
world.add(scissors);
box(scissors, 0.06, 0.02, 0.55, 0xd0d5dc, -0.04, 0, 0, { metalness: 0.7, roughness: 0.25 });
box(scissors, 0.06, 0.02, 0.55, 0xc5ccd4, 0.04, 0.02, 0, { metalness: 0.7, roughness: 0.25 });
const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 8, 16), mat(0xc45c6a));
ringA.position.set(-0.08, 0, 0.36);
ringA.rotation.x = Math.PI / 2;
scissors.add(ringA);
const ringB = ringA.clone();
ringB.position.x = 0.08;
scissors.add(ringB);
scissors.position.set(1.7, 1.08, 1.15);
scissors.rotation.y = -0.6;

const SCALE = 0.32;
const cloth = new THREE.Group();
world.add(cloth);
cloth.position.set(-0.15, 1.06, 0.05);

function clothMesh(points, color) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0] * SCALE, points[0][1] * SCALE);
  for (let i = 1; i < points.length; i++) shape.lineTo(points[i][0] * SCALE, points[i][1] * SCALE);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: false });
  const mesh = new THREE.Mesh(geo, mat(color, { roughness: 0.72 }));
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

const pieces = [];
function clearPieces() {
  while (cloth.children.length) {
    const child = cloth.children.pop();
    child.geometry?.dispose?.();
  }
  pieces.length = 0;
}

function addPiece(points, color, from, to, spin = 0) {
  const mesh = clothMesh(points, color);
  cloth.add(mesh);
  pieces.push({ mesh, from, to, spin, points });
  return mesh;
}

function buildCloth() {
  clearPieces();
  const kind = mission().kind;
  if (kind === 'parallelogram') {
    // whole until cut; after cut, body + corner
    if (state.phase === 'ready') {
      addPiece([[0, 0], [8, 0], [10, 5], [2, 5]], 0xd96b7c, [0, 0], [0, 0]);
    } else {
      addPiece([[2, 0], [8, 0], [10, 5], [2, 5]], 0xd96b7c, [0, 0], [0, 0]);
      addPiece([[0, 0], [2, 0], [2, 5]], 0xf0b35a, [0, 0], [8, 0]);
    }
  } else if (kind === 'triangle') {
    addPiece([[0, 0], [8, 0], [3, 6]], 0x4f8fbf, [0, 0], [0, 0]);
    if (state.phase !== 'ready') {
      // twin, rotated 180°, starts beside and slides to complete parallelogram
      addPiece([[11, 6], [3, 6], [8, 0]], 0x7eb6d9, [2.2, 0.15], [0, 0]);
    }
  } else {
    if (state.phase === 'ready') {
      addPiece([[0, 0], [10, 0], [8, 4], [2, 4]], 0x6aa36a, [0, 0], [0, 0]);
    } else {
      addPiece([[0, 0], [8, 0], [8, 4], [2, 4]], 0x6aa36a, [0, 0], [0, 0]);
      addPiece([[8, 0], [10, 0], [8, 4]], 0xe0b15a, [0, 0], [-6, 0], Math.PI);
    }
  }
  cloth.position.x = kind === 'trapezoid' ? -1.5 : -1.35;
  cloth.position.z = 0.85;
}

const heightMarks = new THREE.Group();
cloth.add(heightMarks);
function dashLine(x, y0, y1) {
  const len = Math.abs(y1 - y0);
  const dash = 0.55, gap = 0.38;
  let y = Math.min(y0, y1);
  const end = Math.max(y0, y1);
  while (y < end - 0.02) {
    const seg = Math.min(dash, end - y);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.025, seg * SCALE), mat(0xfff8e8, { roughness: 0.35, emissive: 0x6a5a40, emissiveIntensity: 0.15 }));
    mesh.position.set(x * SCALE, 0.09, -(y + seg / 2) * SCALE);
    heightMarks.add(mesh);
    y += dash + gap;
  }
}
function rightAngle(x, y, dir) {
  const s = 0.42;
  const a = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.018, s * SCALE), mat(0x2b2118));
  a.position.set((x + dir * s / 2) * SCALE, 0.095, -(y + s) * SCALE);
  // horizontal arm along base is along x
  const baseArm = new THREE.Mesh(new THREE.BoxGeometry(s * SCALE, 0.018, 0.03), mat(0x2b2118));
  baseArm.position.set((x + dir * s / 2) * SCALE, 0.095, -y * SCALE);
  const upArm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.018, s * SCALE), mat(0x2b2118));
  upArm.position.set((x + dir * s) * SCALE, 0.095, -(y + s / 2) * SCALE);
  heightMarks.add(baseArm, upArm);
}
function buildHeightMarks() {
  while (heightMarks.children.length) heightMarks.remove(heightMarks.children[0]);
  const kind = mission().kind;
  if (kind === 'parallelogram') {
    dashLine(2, 0, 5);
    rightAngle(2, 0, 1);
  } else if (kind === 'triangle') {
    dashLine(3, 0, 6);
    rightAngle(3, 0, 1);
  } else {
    dashLine(2, 0, 4);
    rightAngle(2, 0, 1);
  }
}

function applyPieces() {
  const tMove = state.pieceT;
  for (const piece of pieces) {
    const x = piece.from[0] + (piece.to[0] - piece.from[0]) * (state.phase === 'cut' ? 0 : tMove);
    const z = piece.from[1] + (piece.to[1] - piece.from[1]) * (state.phase === 'cut' ? 0 : tMove);
    const spin = (piece.spin || 0) * (state.phase === 'cut' ? 0 : tMove);
    piece.mesh.rotation.y = spin;
    if (spin) {
      const cx = piece.points.reduce((s, p) => s + p[0], 0) / piece.points.length * SCALE;
      const cy = piece.points.reduce((s, p) => s + p[1], 0) / piece.points.length * SCALE;
      piece.mesh.geometry.computeBoundingBox();
      piece.mesh.position.x = x * SCALE;
      piece.mesh.position.z = -z * SCALE;
    } else {
      piece.mesh.position.x = x * SCALE;
      piece.mesh.position.z = -z * SCALE;
    }
    if (state.phase === 'cut') piece.mesh.position.y = 0.03;
    else piece.mesh.position.y = 0;
  }
}

// labels
const labels = [];
function addLabel(className = '') {
  const node = document.createElement('div');
  node.className = 'scene-label ' + className;
  $('#labels').append(node);
  const label = { node, getPos: () => new THREE.Vector3(), visible: true, prefer: null };
  labels.push(label);
  return label;
}
const shapeLabel = addLabel('lead');
const baseLabel = addLabel();
const heightLabel = addLabel();
const topLabel = addLabel();
const tailorLabel = addLabel();
const customerLabel = addLabel();
shapeLabel.prefer = [[0, -1], [-1, -1], [1, -1]];
baseLabel.prefer = [[0, 1], [0, -1], [1, 1]];
heightLabel.prefer = [[-1, 0], [-1, -1], [-1, 1], [1, 0]];
topLabel.prefer = [[0, -1], [1, -1]];
tailorLabel.prefer = [[0, 1], [-1, 1]];
customerLabel.prefer = [[0, 1], [1, 1]];

function screenPoint(v) {
  const p = v.clone().project(camera);
  return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight };
}
function overlaps(a, b, pad = 4) {
  return Math.abs(a.x - b.x) < (a.w + b.w) / 2 + pad && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + pad;
}
function availableArea() {
  const portrait = innerWidth <= 960;
  const panel = $('#sidePanel').getBoundingClientRect();
  return {
    left: 6,
    right: portrait ? innerWidth - 6 : panel.left - 8,
    top: Math.max($('#status').getBoundingClientRect().bottom, $('#topbar').getBoundingClientRect().bottom) + 6,
    bottom: portrait ? panel.top - 6 : innerHeight - 8,
  };
}
function placeLabels() {
  const area = availableArea();
  const placed = [];
  for (const label of [shapeLabel, baseLabel, heightLabel, topLabel, tailorLabel, customerLabel]) {
    if (!label.visible) { label.node.style.visibility = 'hidden'; continue; }
    const w = label.node.offsetWidth || 40;
    const h = label.node.offsetHeight || 22;
    const a = screenPoint(label.getPos());
    const dirs = label.prefer || [[0, -1], [0, 1], [1, 0], [-1, 0]];
    let best = null, bestScore = Infinity, i = 0;
    for (let ring = 0; ring < 6; ring++) {
      for (const [dx, dy] of dirs) {
        const gap = ring * (h * 0.6 + 4);
        const c = {
          x: a.x + dx * ((dx ? w / 2 + 10 : 0) + (dx ? gap : 0)),
          y: a.y + dy * ((dy ? h / 2 + 8 : 0) + (dy ? gap : 0)),
        };
        const rect = { x: c.x, y: c.y, w, h };
        let score = i++;
        for (const o of placed) if (overlaps(rect, o)) score += 1000;
        if (rect.x - w / 2 < area.left || rect.x + w / 2 > area.right || rect.y - h / 2 < area.top || rect.y + h / 2 > area.bottom) score += 2000;
        if (score < bestScore) { bestScore = score; best = rect; }
      }
    }
    label.node.style.left = best.x + 'px';
    label.node.style.top = best.y + 'px';
    label.node.style.visibility = 'visible';
    placed.push(best);
  }
}

let portraitFit = false;
function subjectPoints() {
  const pts = [];
  const push = (x, y, z) => pts.push(new THREE.Vector3(x, y, z));
  for (const x of [-2.9, 2.9]) for (const y of [0.7, 1.3]) for (const z of [-1.5, 1.7]) push(x, y, z);
  for (const p of [tailor, customer]) {
    for (const dx of [-0.45, 0.45]) for (const y of [0, 2.15]) push(p.position.x + dx, y, p.position.z);
  }
  if (!portraitFit) for (const x of [-4.6, 4.6]) push(x, 0, 3.4);
  else for (const x of [-3.2, 3.2]) push(x, 0, 1.8);
  push(0, 4.6, -5.8);
  return pts;
}

function applyCamera() {
  const portrait = innerWidth <= 960;
  portraitFit = portrait;
  const area = availableArea();
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  tailor.position.set(portrait ? -2.35 : -3.15, 0, portrait ? 1.55 : 1.7);
  customer.position.set(portrait ? 2.35 : 3.15, 0, portrait ? 1.45 : 1.55);
  tailor.rotation.y = 0.35;
  customer.rotation.y = -0.4;

  const dir = new THREE.Vector3(0, 0.38, 1).normalize();
  const pts = subjectPoints();
  const target = new THREE.Vector3(0, 1.15, 0.1);
  function setDist(d) {
    camera.clearViewOffset();
    camera.position.copy(target).addScaledVector(dir, d);
    camera.lookAt(target);
    camera.updateMatrixWorld(true);
  }
  function bounds() {
    const s = pts.map(screenPoint);
    return {
      left: Math.min(...s.map(p => p.x)) - 8, right: Math.max(...s.map(p => p.x)) + 8,
      top: Math.min(...s.map(p => p.y)) - 18, bottom: Math.max(...s.map(p => p.y)) + 16,
    };
  }
  const width = area.right - area.left;
  const height = area.bottom - area.top;
  let low = 2, high = 70;
  for (let i = 0; i < 26; i++) {
    const mid = (low + high) / 2;
    setDist(mid);
    const b = bounds();
    if (b.right - b.left <= width && b.bottom - b.top <= height) high = mid; else low = mid;
  }
  setDist(high * 1.02);
  const b = bounds();
  camera.setViewOffset(innerWidth, innerHeight, (b.left + b.right) / 2 - (area.left + area.right) / 2, (b.top + b.bottom) / 2 - (area.top + area.bottom) / 2, innerWidth, innerHeight);
  camera.updateMatrixWorld(true);
}
function resize() {
  if (!renderer) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, softwareGL ? 1 : 2));
  renderer.setSize(innerWidth, innerHeight, false);
  applyCamera();
}

function syncLabels() {
  const m = mission();
  const zh = lang === 'zh';
  shapeLabel.node.textContent = t('shapeNames')[state.mission];
  shapeLabel.getPos = () => cloth.localToWorld(new THREE.Vector3(1.2, 0.2, -1.1));
  if (m.kind === 'trapezoid') {
    baseLabel.node.textContent = (zh ? '下底 ' : 'Bottom ') + formatLength(m.bottom);
    topLabel.visible = true;
    topLabel.node.textContent = (zh ? '上底 ' : 'Top ') + formatLength(m.top);
  } else {
    baseLabel.node.textContent = (zh ? '底 ' : 'Base ') + formatLength(m.base);
    topLabel.visible = false;
  }
  heightLabel.node.textContent = (zh ? '高 ' : 'Height ') + formatLength(m.height);
  baseLabel.getPos = () => cloth.localToWorld(new THREE.Vector3(1.3, 0.08, 0.25));
  const hx = mission().kind === 'triangle' ? 3 : 2;
  const hy = mission().kind === 'triangle' ? 3 : mission().kind === 'trapezoid' ? 2 : 2.5;
  heightLabel.getPos = () => cloth.localToWorld(new THREE.Vector3(hx * SCALE + 0.02, 0.12, -hy * SCALE));
  topLabel.getPos = () => cloth.localToWorld(new THREE.Vector3(1.5, 0.1, -1.35));
  tailorLabel.node.textContent = t('tailor');
  tailorLabel.getPos = () => tailor.position.clone().add(new THREE.Vector3(0, 0.05, 0.4));
  customerLabel.node.textContent = t('customer');
  customerLabel.getPos = () => customer.position.clone().add(new THREE.Vector3(0, 0.05, 0.4));
}

function feedbackText() {
  const i = state.mission;
  const f = state.feedback;
  if (f === 'hint') return t('hints')[i];
  if (f === 'cut') return t('afterCut')[i];
  if (f === 'snapped') return t('afterSnap')[i];
  if (f === 'adjusted') return lang === 'zh' ? '现在报价 ' + state.guess + ' cm²。下一步点「确认报价」。' : 'The quote is now ' + state.guess + ' cm². Next, tap “Confirm price”.';
  if (f === 'wrong-low') return lang === 'zh' ? '报价 ' + state.guess + ' cm² 偏低。下一步按拼好的图形重新算面积，改完再确认报价。' : state.guess + ' cm² is too low. Next, recompute from the joined shape, then confirm again.';
  if (f === 'wrong-high') return lang === 'zh' ? '报价 ' + state.guess + ' cm² 偏高。下一步按拼好的图形重新算面积，改完再确认报价。' : state.guess + ' cm² is too high. Next, recompute from the joined shape, then confirm again.';
  if (f === 'correct') return t('correct')[i];
  return t('starts')[i];
}

function renderNav() {
  const nav = $('#missionNav');
  nav.replaceChildren();
  [0, 1, 2].forEach((index) => {
    const marker = document.createElement('span');
    const done = index < state.mission || (index === state.mission && state.solved);
    marker.textContent = done ? '✓' : String(index + 1);
    if (done) marker.className = 'is-done';
    else if (index === state.mission) marker.className = 'is-current';
    nav.append(marker);
  });
  nav.setAttribute('aria-label', t('navLabel'));
}

function render() {
  const i = state.mission;
  const m = mission();
  const panel = $('#sidePanel');
  panel.dataset.phase = state.phase;
  panel.dataset.result = state.solved ? 'correct' : (state.feedback === 'wrong-low' || state.feedback === 'wrong-high') ? 'wrong' : 'idle';
  $('#missionKicker').textContent = t('kickers')[i];
  $('#missionTitle').textContent = t('titles')[i];
  $('#missionPrompt').textContent = t('prompts')[i];
  $('#shapeReadout').textContent = t('shapeNames')[i];
  $('#baseReadout').textContent = m.kind === 'trapezoid' ? formatLength(m.top) + ' / ' + formatLength(m.bottom) : formatLength(m.base);
  $('#heightReadout').textContent = formatLength(m.height);
  $('#areaReadout').textContent = state.solved ? formatArea(answerFor(i)) : '?';
  const status = $('#status');
  status.textContent = feedbackText();
  const bad = state.feedback === 'wrong-low' || state.feedback === 'wrong-high';
  status.className = 'status' + (state.solved ? ' is-correct' : bad ? ' is-wrong' : '');

  const open = state.phase === 'snapped' || state.phase === 'quote' || state.solved;
  $('#formulaCard').hidden = !(open || state.feedback === 'hint');
  $('#formulaText').textContent = open ? t('formulasOpen')[i] : t('formulasLocked')[i];
  $('#lessonCard').hidden = !(state.solved || state.feedback === 'hint');
  $('#lessonText').textContent = state.feedback === 'hint' && !state.solved ? t('hints')[i] : t('lessons')[i];

  const quoting = state.phase === 'snapped' || state.phase === 'quote' || state.solved;
  $('#quoteCard').hidden = !quoting;
  $('#stepperLabel').textContent = t('stepperLabels')[i];
  $('#guessValue').textContent = String(state.guess);
  $('#minusBtn').disabled = state.solved || demo.active || state.guess <= m.min;
  $('#plusBtn').disabled = state.solved || demo.active || state.guess >= m.max;
  $('#cutBtn').hidden = state.phase !== 'ready';
  $('#slideBtn').hidden = state.phase !== 'cut';
  $('#quoteBtn').hidden = !(state.phase === 'snapped' || state.phase === 'quote');
  $('#nextBtn').hidden = !state.solved || demo.active;
  $('#nextLabel').textContent = state.mission === 2 ? t('finish') : t('next');
  $('#cutBtn').disabled = demo.active;
  $('#slideBtn').disabled = demo.active;
  $('#quoteBtn').disabled = demo.active;
  $('#hintBtn').disabled = state.solved || demo.active;
  $('#resetBtn').disabled = state.solved || demo.active;
  $('#soundBtn').textContent = sound.muted ? '🔇' : '🔊';
  $('#soundBtn').setAttribute('aria-pressed', String(sound.muted));
  $('#soundBtn').setAttribute('aria-label', sound.muted ? t('soundOn') : t('soundOff'));
  renderNav();
  $('#course').inert = state.completed;
  $('#topbar').inert = state.completed;
  $('#finale').hidden = !state.completed;
  document.body.classList.toggle('course-complete', state.completed);
  const starMapBack = document.querySelector('.kidslab-starmap-back');
  if (starMapBack) { starMapBack.hidden = state.completed; starMapBack.inert = state.completed; }
  if (state.completed) requestAnimationFrame(() => $('#playAgainBtn').focus());
  buildCloth();
  cloth.add(heightMarks);
  buildHeightMarks();
  applyPieces();
  syncLabels();
  applyCamera();
}

let anim = null;
function animatePiece(to, done) {
  const start = performance.now();
  const from = state.pieceT;
  const step = (now) => {
    const p = Math.min(1, (now - start) / 420);
    state.pieceT = from + (to - from) * p;
    applyPieces();
    if (p < 1) { anim = requestAnimationFrame(step); return; }
    anim = null;
    done();
  };
  anim = requestAnimationFrame(step);
}

function cutCloth() {
  if (demo.active || state.phase !== 'ready' || anim) return;
  state.phase = 'cut';
  state.feedback = 'cut';
  state.pieceT = 0;
  sound.snip();
  saveState();
  render();
}
function slideCloth() {
  if (demo.active || state.phase !== 'cut' || anim) return;
  sound.select();
  animatePiece(1, () => {
    state.phase = 'snapped';
    state.feedback = 'snapped';
    state.pieceT = 1;
    saveState();
    window.cool?.stage?.('joined-' + (state.mission + 1));
    render();
  });
}
function adjustGuess(delta) {
  if (demo.active || state.solved) return;
  if (!(state.phase === 'snapped' || state.phase === 'quote')) return;
  const m = mission();
  const next = Math.max(m.min, Math.min(m.max, state.guess + delta));
  if (next === state.guess) return;
  state.guess = next;
  state.phase = 'quote';
  state.feedback = 'adjusted';
  sound.select();
  saveState();
  render();
}
function confirmQuote() {
  if (demo.active || state.solved) return;
  if (!(state.phase === 'snapped' || state.phase === 'quote')) return;
  const result = quoteResult(state.guess, answerFor(state.mission));
  if (result !== 'correct') {
    state.feedback = result;
    state.phase = 'quote';
    sound.error();
    saveState();
    render();
    return;
  }
  state.solved = true;
  state.phase = 'solved';
  state.feedback = 'correct';
  sound.success();
  saveState();
  window.cool?.stage?.('order-' + (state.mission + 1));
  render();
}
function nextMission() {
  if (!state.solved || demo.active) return;
  if (state.mission === 2) {
    state.completed = true;
    saveState();
    window.cool?.complete?.();
    render();
    return;
  }
  const next = state.mission + 1;
  state = { ...freshState(), mission: next, guess: MISSIONS[next].defaultGuess };
  saveState();
  render();
}
function resetCloth() {
  if (demo.active || state.solved) return;
  if (anim) { cancelAnimationFrame(anim); anim = null; }
  const missionIndex = state.mission;
  state = { ...freshState(), mission: missionIndex, guess: MISSIONS[missionIndex].defaultGuess };
  saveState();
  render();
}
function playAgain() {
  try { localStorage.removeItem('kidslab.progress.shape-tailor'); } catch {}
  state = freshState();
  saveState();
  render();
}

function applyDemoStep(i) {
  demo.step = i;
  const step = I18N[lang].demo[i];
  $('#demoBadge').textContent = (i + 1) + ' / 5';
  $('#demoTitle').textContent = step.title;
  $('#demoWhat').textContent = step.what;
  $('#demoHow').textContent = step.how;
  $('#demoPrevBtn').disabled = i === 0;
  $('#demoNextBtn').innerHTML = i === 4 ? '<span>' + t('demoFinish') + '</span> ✓' : '<span>' + t('demoNext') + '</span> →';
  document.querySelectorAll('#demoProgress .demo-seg').forEach((seg, idx) => seg.classList.toggle('is-on', idx <= i));
}
function startDemo() {
  demo.active = true;
  demo.snapshot = JSON.parse(JSON.stringify(state));
  $('#demoCard').hidden = false;
  applyDemoStep(0);
  render();
}
function stopDemo() {
  demo.active = false;
  $('#demoCard').hidden = true;
  if (demo.snapshot) state = demo.snapshot;
  demo.snapshot = null;
  render();
}

$('#cutBtn').addEventListener('click', cutCloth);
$('#slideBtn').addEventListener('click', slideCloth);
$('#quoteBtn').addEventListener('click', confirmQuote);
$('#nextBtn').addEventListener('click', nextMission);
$('#minusBtn').addEventListener('click', () => adjustGuess(-1));
$('#plusBtn').addEventListener('click', () => adjustGuess(1));
$('#hintBtn').addEventListener('click', () => { if (!demo.active && !state.solved) { state.feedback = 'hint'; saveState(); render(); } });
$('#resetBtn').addEventListener('click', resetCloth);
$('#playAgainBtn').addEventListener('click', playAgain);
$('#demoBtn').addEventListener('click', () => demo.active ? stopDemo() : startDemo());
$('#demoCloseBtn').addEventListener('click', stopDemo);
$('#demoPrevBtn').addEventListener('click', () => { if (demo.step > 0) applyDemoStep(demo.step - 1); });
$('#demoNextBtn').addEventListener('click', () => { if (demo.step >= 4) stopDemo(); else applyDemoStep(demo.step + 1); });
$('#soundBtn').addEventListener('click', () => {
  sound.muted = !sound.muted;
  try { localStorage.setItem(SOUND_KEY, String(sound.muted)); } catch {}
  render();
});
$('#langBtn').addEventListener('click', () => window.cool.preferences.toggleLang());
$('#themeBtn').addEventListener('click', () => window.cool.preferences.toggleTheme());

window.cool.bindI18n(I18N, {
  onChange({ t: translate, lang: nextLang, theme }) {
    t = translate;
    lang = nextLang;
    document.title = t('doc');
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    $('#langBtn').textContent = lang === 'zh' ? 'EN' : '中';
    $('#themeBtn').textContent = theme === 'light' ? '🌙' : '☀️';
    document.querySelectorAll('[data-t]').forEach((node) => { node.textContent = t(node.dataset.t); });
    if (demo.active) applyDemoStep(demo.step);
    render();
  },
});

resize();
render();
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  tailor.position.y = Math.sin(now / 720) * 0.018;
  customer.position.y = Math.sin(now / 800 + 1) * 0.016;
  tailor.userData.arms[1].rotation.z = -0.25 + Math.sin(now / 500) * 0.12;
  customer.userData.arms[0].rotation.z = 0.2 + Math.sin(now / 640) * 0.08;
  scissors.rotation.z = Math.sin(now / 700) * 0.08;
  renderer.render(scene, camera);
  placeLabels();
}
window.addEventListener('resize', resize);
requestAnimationFrame(frame);
document.addEventListener('keydown', (event) => {
  if (!state.completed || event.key !== 'Tab') return;
  event.preventDefault();
  $('#playAgainBtn').focus();
});
