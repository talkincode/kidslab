import * as THREE from 'three';
import { STICK_SETS, TRIANGLES, interiorAngles, formatDegree, formatLength, canFormTriangle, sideRelation, sortedSides } from './model.mjs';

const I18N = {
  zh: {
    doc: '三角形实验室 · KidsLab', back: '返回平台', title: '三角形实验室',
    guidedDemo: '完整演示', demoWhatTag: '这是什么', demoHowTag: '怎么玩',
    demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始玩',
    loadElephant: '放上大象', testAgain: '再次放上大象', addBrace: '加一根斜撑', braceAdded: '斜撑已安装',
    tearAngles: '撕下三个角', anglesTorn: '三个角已拼好', newTriangle: '换个三角形',
    stickQuestion: '这三根木条能围成三角形吗？', canBuild: '能围成', cannotBuild: '围不成',
    hint: '轻提示', nextLab: '去下一个实验', finishLab: '完成三项实验', records: '记录',
    playAgain: '重新做实验', soundOff: '关闭声音', soundOn: '打开声音', navLabel: '实验项目',
    teacher: '实验员', student: '学员', elephant: '大象',
    finalKicker: '三项实验记录完成', finalTitle: '三角形专家认证！',
    finalText: '你用斜撑造出稳定结构，把三个内角拼成平角，还找到了木条能围成三角形的严格条件。',
    kickers: ['实验一 · 结构抗震', '实验二 · 角的拼图', '实验三 · 木条围栏'],
    titles: ['斜撑让货架不再变形', '三个内角拼成一条直线', '两根短边必须够得着'],
    prompts: ['先放上大象测试方框，再加斜撑重试。', '拖动圆点改变三角形，再把三个角撕下来。', '判断三组木条能否首尾相接围成三角形。'],
    phase1Ready: '方框看着结实，真的扛得住吗？下一步先点「放上大象」。',
    phase1Collapsed: '哐当！边长没变，四个角却能活动，货架歪了。下一步点「加一根斜撑」。',
    phase1Braced: '斜撑把方框分成两个三角形。下一步点「再次放上大象」。',
    phase1Success: '稳稳托住！固定边长的三角形不能随便改变角度。下一步去下一个实验。',
    phase1Hint: '方框缺少限制角度的边。试着从一个角连到对角。',
    phase2Ready: '拖动三个圆点改变形状。下一步看清三个角，再点「撕下三个角」。',
    phase2Changed: '新形状完成。三个角变了。下一步点「撕下三个角」，看它们能不能拼成平角。',
    phase2Success: (a, b, c) => formatDegree(a) + ' + ' + formatDegree(b) + ' + ' + formatDegree(c) + ' = 180°，正好拼成平角！下一步去下一个实验。',
    phase2Hint: '盯住三个角度：一个变大时，另外的角会一起补偿。先撕下三个角再看它们拼成什么。',
    phase3Ready: (n, a, b, c) => '第 ' + n + ' 组：' + formatLength(a) + '、' + formatLength(b) + '、' + formatLength(c) + '。下一步先比较两边之和与最长边，再选择「能围成」或「围不成」。',
    phase3Wrong: '这次判断不对，题目没有换。下一步重新比较两根较短木条的长度之和与最长边，再选一次。',
    phase3CorrectBuild: (a, b, c) => '正确！' + formatLength(a) + ' + ' + formatLength(b) + ' > ' + formatLength(c) + '，三根木条围起来了。下一步看下一组。',
    phase3CorrectNo: (a, b, c, symbol) => '正确！' + formatLength(a) + ' + ' + formatLength(b) + ' ' + symbol + ' ' + formatLength(c) + '，两根短边够不着，或者只能排成直线。下一步看下一组。',
    phase3Done: '三组都判断正确。下一步完成三项实验。',
    phase3Hint: '先找最长的一根，再把另外两根相加。条件是严格大于，等于只能排成一条直线。',
    lessons: [
      '方框能在边长不变时改变角度；一根斜撑会把它分成两个稳定的三角形。',
      '三角形形状可以改变，但三个内角放在一起总是一个平角。',
      '另两边之和必须严格大于最长边，三个端点才围得起来。',
    ],
    demo: [
      { title: '第 1 步：走进三角形实验室', what: '这里是三角形实验室。桌上有会变形的方框货架、可以拖动的三角形，还有三组木条。', how: '看中间的实验台和两位角色，再看右侧面板。每做完一步，顶部状态条会告诉你下一步。' },
      { title: '第 2 步：斜撑与稳定', what: '方框的四条边长度不变时，四个角仍能活动。加上对角斜撑后，方框被分成三角形。', how: '先点「放上大象」看方框会不会歪，再加斜撑，然后再次放上大象。' },
      { title: '第 3 步：三个内角', what: '三角形的三个内角可以分别变化。把它们撕下来，拼在一起看形状。', how: '拖动圆点改变三角形，再点「撕下三个角」。角度旁边会标出度数。' },
      { title: '第 4 步：木条能不能围成', what: '三根木条要首尾相接，较短的两边必须够得着最长边。', how: '看清每根木条的长度和单位 cm，比较之后选择「能围成」或「围不成」。判断错了，这一组不会换掉。' },
      { title: '第 5 步：先观察再下结论', what: '答对之前，结论不会直接写在页面上。提示只讲比较的方法。', how: '按状态条的下一步操作。看完后点「开始玩」。' },
    ],
  },
  en: {
    doc: 'Triangle Lab · KidsLab', back: 'Back to platform', title: 'Triangle Lab',
    guidedDemo: 'Guided demo', demoWhatTag: 'What is this', demoHowTag: 'How to play',
    demoPrev: 'Previous', demoNext: 'Next', demoFinish: 'Start playing',
    loadElephant: 'Place the elephant', testAgain: 'Place the elephant again', addBrace: 'Add a diagonal brace', braceAdded: 'Brace installed',
    tearAngles: 'Tear off three angles', anglesTorn: 'Three angles joined', newTriangle: 'New triangle',
    stickQuestion: 'Can these three sticks form a triangle?', canBuild: 'Can form', cannotBuild: 'Cannot form',
    hint: 'Small hint', nextLab: 'Next lab', finishLab: 'Finish the three labs', records: 'Records',
    playAgain: 'Start the labs again', soundOff: 'Turn sound off', soundOn: 'Turn sound on', navLabel: 'Lab stations',
    teacher: 'Lab teacher', student: 'Student', elephant: 'Elephant',
    finalKicker: 'THREE LAB RECORDS COMPLETE', finalTitle: 'Triangle Expert!',
    finalText: 'You braced a frame into a stable structure, joined three interior angles into a straight angle, and found the strict condition for three sticks to form a triangle.',
    kickers: ['Lab 1 · Stability', 'Lab 2 · Angle puzzle', 'Lab 3 · Stick fence'],
    titles: ['A Diagonal Brace Stops the Wobble', 'Three Angles Make a Straight Line', 'The Two Short Sides Must Reach'],
    prompts: ['Place the elephant on the square frame, then add a brace and try again.', 'Drag the dots to change the triangle, then tear off the three angles.', 'Decide whether each set of sticks can join end to end. Equality does not count as a triangle.'],
    phase1Ready: 'The square frame looks solid. Next, tap “Place the elephant”.',
    phase1Collapsed: 'Crash! The side lengths stayed the same, but the corners moved and the shelf leaned. Next, tap “Add a diagonal brace”.',
    phase1Braced: 'The brace splits the square into two triangles. Next, place the elephant again.',
    phase1Success: 'It holds! A triangle with fixed side lengths cannot freely change its angles. Next, go to the next lab.',
    phase1Hint: 'The square is missing a side that locks the angles. Try joining one corner to the opposite corner.',
    phase2Ready: 'Drag the three dots to change the shape. Next, read the three angles, then tap “Tear off three angles”.',
    phase2Changed: 'New shape ready. The three angles changed. Next, tear them off and see what they join into.',
    phase2Success: (a, b, c) => formatDegree(a) + ' + ' + formatDegree(b) + ' + ' + formatDegree(c) + ' = 180°, a straight angle! Next, go to the next lab.',
    phase2Hint: 'Watch the three angles: when one grows, the others compensate. Tear them off before deciding what they form.',
    phase3Ready: (n, a, b, c) => 'Set ' + n + ': ' + formatLength(a) + ', ' + formatLength(b) + ', ' + formatLength(c) + '. Next, compare the two shorter sticks with the longest, then choose “Can form” or “Cannot form”.',
    phase3Wrong: 'That choice is not right, and the set did not change. Next, compare the two shorter lengths with the longest side again.',
    phase3CorrectBuild: (a, b, c) => 'Correct! ' + formatLength(a) + ' + ' + formatLength(b) + ' > ' + formatLength(c) + ', so the sticks close into a triangle. Next, look at the next set.',
    phase3CorrectNo: (a, b, c, symbol) => 'Correct! ' + formatLength(a) + ' + ' + formatLength(b) + ' ' + symbol + ' ' + formatLength(c) + '. The short sides cannot meet, or they only lie on a line. Next, look at the next set.',
    phase3Done: 'All three sets are correct. Next, finish the three labs.',
    phase3Hint: 'Find the longest stick, then add the other two. The condition is strictly greater; equality only makes a straight line.',
    lessons: [
      'A square can change its angles while side lengths stay fixed. A diagonal brace splits it into two stable triangles.',
      'A triangle can change shape, but its three interior angles always join into a straight angle.',
      'The two shorter sides must be strictly longer than the longest side before the ends can close.',
    ],
    demo: [
      { title: 'Step 1: Enter the triangle lab', what: 'This is the triangle lab. The table holds a square shelf that can lean, a triangle you can drag, and three sets of sticks.', how: 'Look at the bench and the two characters, then the side panel. After each step, the status bar says what to do next.' },
      { title: 'Step 2: Brace and stability', what: 'A square can keep its side lengths while its corners move. A diagonal brace splits it into triangles.', how: 'Place the elephant to test the square, add the brace, then place the elephant again.' },
      { title: 'Step 3: Three interior angles', what: 'The three interior angles of a triangle can change one by one. Tear them off and join them.', how: 'Drag the dots, then tap “Tear off three angles”. Each angle is labeled in degrees.' },
      { title: 'Step 4: Can the sticks close?', what: 'Three sticks close only when the two shorter sides can reach across the longest side.', how: 'Read each length in cm, compare, then choose “Can form” or “Cannot form”. A wrong choice keeps the same set.' },
      { title: 'Step 5: Observe before concluding', what: 'Before a correct answer, the conclusion is not written on the page. A hint only explains the comparison.', how: 'Follow the next step in the status bar. Then tap “Start playing”.' },
    ],
  },
};

const STORAGE_KEY = 'kidslab.triangle-lab';
const SOUND_KEY = 'kidslab.sound.muted';
const $ = (s) => document.querySelector(s);
let lang = 'zh';
let t = (key) => I18N[lang][key] ?? key;

function freshState() {
  return {
    phase: 0, unlocked: 0, shelfCollapsed: false, braceAdded: false, stabilityDone: false,
    triangleIndex: 0, vertices: TRIANGLES[0].map((p) => ({ ...p })), angleDone: false,
    stickIndex: 0, stickFeedback: null, completed: false, feedback: 'phase1Ready',
  };
}
function loadState() {
  const state = freshState();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    state.unlocked = Math.min(2, Math.max(0, Number(saved.unlocked) || 0));
    state.phase = Math.min(state.unlocked, Math.max(0, Number(saved.phase) || 0));
    state.stabilityDone = Boolean(saved.stabilityDone);
    state.braceAdded = state.stabilityDone || Boolean(saved.braceAdded);
    state.shelfCollapsed = Boolean(saved.shelfCollapsed) && !state.braceAdded;
    state.angleDone = Boolean(saved.angleDone);
    state.triangleIndex = Math.min(TRIANGLES.length - 1, Math.max(0, Number(saved.triangleIndex) || 0));
    state.vertices = TRIANGLES[state.triangleIndex].map((p) => ({ ...p }));
    state.stickIndex = Math.min(STICK_SETS.length, Math.max(0, Number(saved.stickIndex) || 0));
    state.completed = Boolean(saved.completed);
    if (typeof saved.feedback === 'string') state.feedback = saved.feedback;
    else if (state.phase === 0) state.feedback = state.stabilityDone ? 'phase1Success' : state.braceAdded ? 'phase1Braced' : state.shelfCollapsed ? 'phase1Collapsed' : 'phase1Ready';
    else if (state.phase === 1) state.feedback = state.angleDone ? 'phase2Success' : 'phase2Ready';
    else state.feedback = state.stickIndex >= STICK_SETS.length ? 'phase3Done' : 'phase3Ready';
  } catch {}
  return state;
}
let state = loadState();
let demo = { active: false, step: 0, snapshot: null };
function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      phase: state.phase, unlocked: state.unlocked, braceAdded: state.braceAdded, stabilityDone: state.stabilityDone,
      shelfCollapsed: state.shelfCollapsed, triangleIndex: state.triangleIndex, angleDone: state.angleDone,
      stickIndex: state.stickIndex, completed: state.completed, feedback: state.feedback,
    }));
  } catch {}
}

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

const canvas = $('#labScene');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); }
catch { $('#nogl').hidden = false; }
const softwareGL = renderer ? detectSoftware() : false;
if (renderer) {
  renderer.shadowMap.enabled = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
}
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xc9d7e4);
scene.fog = new THREE.Fog(0xc9d7e4, 26, 60);
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
const world = new THREE.Group();
scene.add(world);

function mat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.58, metalness: 0.05, ...extra });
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

scene.add(new THREE.HemisphereLight(0xf4fbff, 0x6d7c88, 1.25));
const key = new THREE.DirectionalLight(0xfff1d6, 1.7);
key.position.set(-4, 8, 6);
scene.add(key);
const fill = new THREE.DirectionalLight(0xd7e7ff, 0.6);
fill.position.set(5, 3, 4);
scene.add(fill);
const lamp = new THREE.PointLight(0xffe2b0, 0.9, 12);
lamp.position.set(0, 3.4, 1.4);
scene.add(lamp);

const floor = new THREE.Mesh(new THREE.PlaneGeometry(28, 22), mat(0xc4a574, { roughness: 0.82 }));
floor.rotation.x = -Math.PI / 2;
world.add(floor);
for (let i = -6; i <= 6; i++) box(world, 0.035, 0.01, 16, 0xb08958, i * 1.15, 0.01, 1);
box(world, 22, 7, 0.3, 0xe7eef4, 0, 3.4, -6.2);
box(world, 22, 0.16, 0.34, 0x8aa0b4, 0, 1.2, -6.0);

// back wall boards
box(world, 2.2, 1.5, 0.08, 0xf7f1e4, -3.6, 3.5, -5.95);
box(world, 1.5, 0.08, 0.03, 0x3d6f8f, -3.6, 3.95, -5.89);
box(world, 1.1, 0.06, 0.03, 0xd9784a, -3.6, 3.55, -5.89);
box(world, 0.7, 0.06, 0.03, 0x6aa36a, -3.6, 3.2, -5.89);
box(world, 2.4, 1.6, 0.08, 0x2f4d45, 3.5, 3.45, -5.95);
const chalkTri = new THREE.Shape();
chalkTri.moveTo(-0.7, -0.4); chalkTri.lineTo(0.75, -0.4); chalkTri.lineTo(0.05, 0.55); chalkTri.closePath();
const chalk = new THREE.Mesh(new THREE.ShapeGeometry(chalkTri), mat(0xf4f7f2, { roughness: 0.8 }));
chalk.position.set(3.5, 3.4, -5.89);
world.add(chalk);

function shelf(x) {
  box(world, 2.2, 0.1, 0.55, 0x8a5a38, x, 2.15, -5.7);
  const colors = [0xd9784a, 0x3d7ea6, 0xe0b14a, 0x5f8f62];
  colors.forEach((c, i) => {
    const roll = cylinder(world, 0.16, 0.16, 0.7, c, x - 0.75 + i * 0.48, 2.38, -5.55, 12);
    roll.rotation.z = Math.PI / 2;
  });
}
shelf(-0.2);

// bench
box(world, 5.8, 0.16, 3.3, 0xd7b07a, 0, 0.92, 0.15, { roughness: 0.5 });
box(world, 6.0, 0.08, 3.5, 0x8d5a36, 0, 0.8, 0.15);
for (const [x, z] of [[-2.5, -1.2], [2.5, -1.2], [-2.5, 1.35], [2.5, 1.35]]) cylinder(world, 0.1, 0.12, 0.8, 0x6e452c, x, 0.4, z, 8);
box(world, 4.6, 0.03, 2.5, 0x3e6d78, 0, 1.02, 0.1, { roughness: 0.65 });

// foreground
cylinder(world, 0.28, 0.32, 0.62, 0xc46a4a, -3.7, 0.31, 2.7, 14);
box(world, 0.7, 0.22, 0.5, 0xf0e2c4, 3.4, 0.12, 2.8);
cylinder(world, 0.07, 0.07, 0.85, 0xe8d7b0, 3.15, 0.48, 2.55, 8);
sphere(world, 0.14, 0x3d7ea6, 3.65, 0.28, 2.5);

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
  if (options.apron) box(g, 0.42, 0.62, 0.06, options.apron, 0, 0.68, 0.25);
  const armL = new THREE.Group();
  const armR = new THREE.Group();
  armL.position.set(-0.32, 1.12, 0);
  armR.position.set(0.32, 1.12, 0);
  for (const arm of [armL, armR]) {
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
  if (options.glasses) {
    for (const side of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 14), mat(0x2c3344));
      ring.position.set(side * 0.105, 0.03, 0.28);
      head.add(ring);
    }
  }
  g.userData.arms = [armL, armR];
  world.add(g);
  return g;
}
const teacher = person({ coat: 0xf4f1ea, apron: 0xd7e6ef, hair: 0x3a2a24, bun: true, pants: 0x31445c, glasses: true });
const student = person({ coat: 0x3d6f9a, hair: 0x4a3428, pants: 0x3a3148, skin: 0xe8b892 });

const station = new THREE.Group();
station.position.set(0, 1.03, 0.1);
world.add(station);

function clearStation() {
  while (station.children.length) {
    const child = station.children[0];
    station.remove(child);
  }
}

function beamBetween(parent, a, b, color, radius = 0.055) {
  const start = new THREE.Vector3(a.x, a.y, a.z);
  const end = new THREE.Vector3(b.x, b.y, b.z);
  const dir = end.clone().sub(start);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 10), mat(color, { roughness: 0.45 }));
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  parent.add(mesh);
  return mesh;
}

const elephant = new THREE.Group();
function buildElephant() {
  while (elephant.children.length) elephant.remove(elephant.children[0]);
  const body = sphere(elephant, 0.38, 0x8d97a3, 0, 0.42, 0);
  body.scale.set(1.15, 0.9, 0.85);
  sphere(elephant, 0.24, 0x9aa4ae, 0.38, 0.5, 0.05);
  const trunk = cylinder(elephant, 0.06, 0.08, 0.38, 0x8d97a3, 0.55, 0.28, 0.08, 10);
  trunk.rotation.z = 0.5;
  for (const side of [-1, 1]) {
    const ear = sphere(elephant, 0.16, 0xb7c0c8, 0.32, 0.55, side * 0.22);
    ear.scale.set(0.35, 1, 0.8);
  }
  for (const [x, z] of [[-0.18, 0.16], [0.16, 0.16], [-0.18, -0.16], [0.16, -0.16]]) {
    cylinder(elephant, 0.07, 0.08, 0.28, 0x7d8792, x, 0.14, z, 8);
  }
  sphere(elephant, 0.03, 0x1d2430, 0.5, 0.56, 0.12);
}
buildElephant();

function buildShelf() {
  const frame = new THREE.Group();
  station.add(frame);
  const lean = state.shelfCollapsed && !state.braceAdded ? 0.38 : 0;
  const w = 1.7, h = 1.35;
  const shift = Math.sin(lean) * h;
  const bl = { x: -w / 2, y: 0.02, z: 0.15 };
  const br = { x: w / 2, y: 0.02, z: 0.15 };
  const tl = { x: -w / 2 + shift, y: 0.08 + Math.cos(lean) * h, z: 0.15 };
  const tr = { x: w / 2 + shift, y: 0.08 + Math.cos(lean) * h, z: 0.15 };
  beamBetween(frame, bl, br, 0xc9854a, 0.06);
  beamBetween(frame, tl, tr, 0xc9854a, 0.06);
  beamBetween(frame, bl, tl, 0xb56d38, 0.055);
  beamBetween(frame, br, tr, 0xb56d38, 0.055);
  if (state.braceAdded) beamBetween(frame, bl, tr, 0x3d7ea6, 0.05);
  for (const p of [bl, br, tl, tr]) sphere(frame, 0.08, 0xf2d36b, p.x, p.y, p.z);
  elephant.position.set(shift * 0.45, tl.y - 0.02, 0.15);
  elephant.visible = state.shelfCollapsed || state.stabilityDone;
  frame.add(elephant);
  frame.userData.top = { x: shift * 0.4, y: tl.y + 0.15, z: 0.2 };
}

const handles = [];
function buildTriangle() {
  const verts = state.vertices;
  const shape = new THREE.Shape();
  shape.moveTo(verts[0].x, -verts[0].z);
  shape.lineTo(verts[1].x, -verts[1].z);
  shape.lineTo(verts[2].x, -verts[2].z);
  shape.closePath();
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat(0x7eb6d6, { roughness: 0.55, side: THREE.DoubleSide }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.03;
  station.add(mesh);
  handles.length = 0;
  verts.forEach((v, i) => {
    const knob = sphere(station, 0.13, [0xe07a4a, 0xf2d36b, 0x6aaa6a][i], v.x, 0.12, v.z);
    knob.userData.vertex = i;
    handles.push(knob);
  });
  if (state.angleDone) {
    const angles = interiorAngles(verts);
    const colors = [0xe07a4a, 0xf2d36b, 0x6aaa6a];
    let cursor = Math.PI;
    angles.forEach((angle, i) => {
      const sweep = Math.PI * angle / 180;
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      const steps = 16;
      for (let s = 0; s <= steps; s++) {
        const a = cursor - sweep * (s / steps);
        shape.lineTo(Math.cos(a) * 0.78, Math.sin(a) * 0.78);
      }
      shape.closePath();
      const wedge = new THREE.Mesh(new THREE.ShapeGeometry(shape, 24), mat(colors[i], { side: THREE.DoubleSide }));
      wedge.rotation.x = -Math.PI / 2;
      wedge.position.set(0, 0.1, 1.35);
      station.add(wedge);
      cursor -= sweep;
    });
    box(station, 2.4, 0.02, 0.03, 0x2b2118, 0, 0.09, 1.35);
  }
}

function buildSticks() {
  const index = Math.min(state.stickIndex, STICK_SETS.length - 1);
  const set = STICK_SETS[index];
  const colors = [0xd9784a, 0x3d7ea6, 0xe0b14a];
  const solved = state.stickIndex >= STICK_SETS.length || (state.stickFeedback && state.stickFeedback.correct && state.stickFeedback.index === state.stickIndex);
  set.lengths.forEach((len, i) => {
    const stick = cylinder(station, 0.07, 0.07, len * 0.32, colors[i], 0, 0.12, -0.55 + i * 0.55, 10);
    stick.rotation.z = Math.PI / 2;
  });
  if (state.stickIndex >= STICK_SETS.length) {
    // show last set joined or flat depending on answer already advanced
  }
}

function buildStation() {
  clearStation();
  elephant.visible = false;
  if (state.phase === 0) buildShelf();
  else if (state.phase === 1) buildTriangle();
  else buildSticks();
}

const labels = [];
function addLabel(className = '') {
  const node = document.createElement('div');
  node.className = 'scene-label ' + className;
  $('#labels').append(node);
  const label = { node, getPos: () => new THREE.Vector3(), visible: true, prefer: null };
  labels.push(label);
  return label;
}
const leadLabel = addLabel('lead');
const detailA = addLabel();
const detailB = addLabel();
const detailC = addLabel();
const teacherLabel = addLabel();
const studentLabel = addLabel();
leadLabel.prefer = [[0, -1], [-1, -1], [1, -1]];
detailA.prefer = [[-1, 0], [-1, -1], [0, 1]];
detailB.prefer = [[1, 0], [1, -1], [0, -1]];
detailC.prefer = [[0, 1], [1, 1], [-1, 1]];
teacherLabel.prefer = [[-1, 0], [0, -1], [-1, -1]];
studentLabel.prefer = [[1, 0], [0, -1], [1, -1]];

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
  for (const label of labels) {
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

function subjectPoints() {
  const pts = [];
  const push = (x, y, z) => pts.push(new THREE.Vector3(x, y, z));
  for (const x of [-2.9, 2.9]) for (const y of [0.7, 2.6]) for (const z of [-1.4, 1.8]) push(x, y, z);
  for (const p of [teacher, student]) {
    for (const dx of [-0.45, 0.45]) for (const y of [0, 2.15]) push(p.position.x + dx, y, p.position.z);
  }
  push(0, 4.4, -5.8);
  return pts;
}
function applyCamera() {
  const portrait = innerWidth <= 960;
  const area = availableArea();
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  teacher.position.set(portrait ? -2.35 : -3.2, 0, portrait ? 1.55 : 1.75);
  student.position.set(portrait ? 2.35 : 3.2, 0, portrait ? 1.45 : 1.6);
  teacher.rotation.y = 0.35;
  student.rotation.y = -0.4;
  const dir = new THREE.Vector3(0, 0.42, 1).normalize();
  const pts = subjectPoints();
  const target = new THREE.Vector3(0, 1.2, 0.1);
  function setDist(d) {
    camera.clearViewOffset();
    camera.position.copy(target).addScaledVector(dir, d);
    camera.lookAt(target);
    camera.updateMatrixWorld(true);
  }
  function bounds() {
    const s = pts.map(screenPoint);
    return {
      left: Math.min(...s.map((p) => p.x)) - 8, right: Math.max(...s.map((p) => p.x)) + 8,
      top: Math.min(...s.map((p) => p.y)) - 18, bottom: Math.max(...s.map((p) => p.y)) + 16,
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

function setLen(k) {
  const i = Math.min(state.stickIndex, STICK_SETS.length - 1);
  return STICK_SETS[i].lengths[k];
}
function anglesNow() { return interiorAngles(state.vertices); }

function statusText() {
  const f = state.feedback;
  const zh = lang === 'zh';
  if (f === 'phase2Success') {
    const [a, b, c] = anglesNow();
    return I18N[lang].phase2Success(a, b, c);
  }
  if (f === 'phase3Ready') {
    const i = Math.min(state.stickIndex, STICK_SETS.length - 1);
    const [a, b, c] = sortedSides(STICK_SETS[i].lengths);
    return I18N[lang].phase3Ready(i + 1, a, b, c);
  }
  if (f === 'phase3CorrectBuild' || f === 'phase3CorrectNo') {
    const info = state.stickFeedback;
    if (!info) return t('phase3Done');
    const [a, b, c] = sortedSides(info.lengths);
    if (f === 'phase3CorrectBuild') return I18N[lang].phase3CorrectBuild(a, b, c);
    return I18N[lang].phase3CorrectNo(a, b, c, sideRelation(info.lengths));
  }
  const value = I18N[lang][f];
  return typeof value === 'string' ? value : t('phase1Ready');
}

function syncLabels() {
  const zh = lang === 'zh';
  teacherLabel.node.textContent = t('teacher');
  studentLabel.node.textContent = t('student');
  teacherLabel.getPos = () => teacher.position.clone().add(new THREE.Vector3(0, 1.95, 0.1));
  studentLabel.getPos = () => student.position.clone().add(new THREE.Vector3(0, 1.95, 0.1));
  detailA.visible = detailB.visible = detailC.visible = false;
  if (state.phase === 0) {
    leadLabel.visible = true;
    leadLabel.node.textContent = state.braceAdded ? (zh ? '三角形框架' : 'Braced frame') : (zh ? '方框货架' : 'Square frame');
    leadLabel.getPos = () => station.localToWorld(new THREE.Vector3(0, 1.55, 0.35));
    if (elephant.visible) {
      detailA.visible = true;
      detailA.node.textContent = t('elephant');
      detailA.getPos = () => elephant.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0.85, 0.55, 0.2));
    }
  } else if (state.phase === 1) {
    leadLabel.visible = true;
    leadLabel.node.textContent = zh ? '三角形' : 'Triangle';
    leadLabel.getPos = () => station.localToWorld(new THREE.Vector3(0, 0.2, -1.45));
    const angles = anglesNow();
    [detailA, detailB, detailC].forEach((label, i) => {
      label.visible = true;
      label.node.textContent = formatDegree(angles[i]);
      const v = state.vertices[i];
      label.getPos = () => station.localToWorld(new THREE.Vector3(v.x, 0.18, v.z));
    });
  } else {
    const i = Math.min(state.stickIndex, STICK_SETS.length - 1);
    const lengths = STICK_SETS[i].lengths;
    leadLabel.visible = state.stickIndex < STICK_SETS.length;
    leadLabel.node.textContent = zh ? '第 ' + (i + 1) + ' 组木条' : 'Stick set ' + (i + 1);
    leadLabel.getPos = () => station.localToWorld(new THREE.Vector3(-1.6, 0.2, -0.55));
    [detailA, detailB, detailC].forEach((label, k) => {
      label.visible = state.stickIndex < STICK_SETS.length;
      label.node.textContent = formatLength(lengths[k]);
      label.getPos = () => station.localToWorld(new THREE.Vector3(setLen(k) * 0.16 + 0.15, 0.2, -0.55 + k * 0.55));
    });
  }
}

function completedLabs() {
  return Number(state.stabilityDone) + Number(state.angleDone) + Number(state.stickIndex >= STICK_SETS.length);
}

function renderNav() {
  const nav = $('#missionNav');
  nav.replaceChildren();
  [0, 1, 2].forEach((index) => {
    const button = document.createElement('button');
    button.type = 'button';
    const done = (index === 0 && state.stabilityDone) || (index === 1 && state.angleDone) || (index === 2 && state.stickIndex >= STICK_SETS.length);
    button.className = 'mission-btn' + (index === state.phase ? ' current' : '') + (done ? ' done' : '');
    button.textContent = done ? '✓' : String(index + 1);
    button.disabled = index > state.unlocked || demo.active;
    button.addEventListener('click', () => {
      if (index > state.unlocked || demo.active) return;
      state.phase = index;
      if (index === 0) state.feedback = state.stabilityDone ? 'phase1Success' : state.braceAdded ? 'phase1Braced' : state.shelfCollapsed ? 'phase1Collapsed' : 'phase1Ready';
      else if (index === 1) state.feedback = state.angleDone ? 'phase2Success' : 'phase2Ready';
      else state.feedback = state.stickIndex >= STICK_SETS.length ? 'phase3Done' : 'phase3Ready';
      saveState();
      render();
    });
    nav.append(button);
  });
  nav.setAttribute('aria-label', t('navLabel'));
}

function renderReadout() {
  const zh = lang === 'zh';
  if (state.phase === 0) {
    $('#readALabel').textContent = zh ? '框架' : 'Frame';
    $('#readBLabel').textContent = zh ? '斜撑' : 'Brace';
    $('#readCLabel').textContent = zh ? '结果' : 'Result';
    $('#readA').textContent = state.braceAdded ? (zh ? '两个三角形' : 'Two triangles') : (zh ? '方框' : 'Square');
    $('#readB').textContent = state.braceAdded ? (zh ? '已装' : 'On') : (zh ? '未装' : 'Off');
    $('#readC').textContent = state.stabilityDone ? (zh ? '稳住' : 'Stable') : state.shelfCollapsed ? (zh ? '歪了' : 'Leaned') : '?';
  } else if (state.phase === 1) {
    const angles = anglesNow();
    $('#readALabel').textContent = zh ? '角 A' : 'Angle A';
    $('#readBLabel').textContent = zh ? '角 B' : 'Angle B';
    $('#readCLabel').textContent = zh ? '角 C' : 'Angle C';
    $('#readA').textContent = formatDegree(angles[0]);
    $('#readB').textContent = formatDegree(angles[1]);
    $('#readC').textContent = formatDegree(angles[2]);
  } else {
    const i = Math.min(state.stickIndex, STICK_SETS.length - 1);
    const lengths = STICK_SETS[Math.min(i, STICK_SETS.length - 1)].lengths;
    $('#readALabel').textContent = zh ? '木条 1' : 'Stick 1';
    $('#readBLabel').textContent = zh ? '木条 2' : 'Stick 2';
    $('#readCLabel').textContent = zh ? '木条 3' : 'Stick 3';
    if (state.stickIndex >= STICK_SETS.length) {
      $('#readA').textContent = '✓';
      $('#readB').textContent = '✓';
      $('#readC').textContent = '✓';
    } else {
      $('#readA').textContent = formatLength(lengths[0]);
      $('#readB').textContent = formatLength(lengths[1]);
      $('#readC').textContent = formatLength(lengths[2]);
    }
  }
}

function render() {
  const i = state.phase;
  $('#sidePanel').dataset.phase = String(i);
  $('#missionKicker').textContent = t('kickers')[i];
  $('#missionTitle').textContent = t('titles')[i];
  $('#missionPrompt').textContent = t('prompts')[i];
  $('#recordCount').textContent = completedLabs() + '/3';
  const status = $('#status');
  status.textContent = statusText();
  const bad = state.feedback === 'phase3Wrong' || state.feedback === 'phase1Collapsed';
  const good = ['phase1Success', 'phase2Success', 'phase3CorrectBuild', 'phase3CorrectNo', 'phase3Done'].includes(state.feedback);
  status.className = 'status' + (good ? ' is-correct' : bad ? ' is-wrong' : '');

  $('#stabilityControls').hidden = i !== 0;
  $('#angleControls').hidden = i !== 1;
  $('#sticksControls').hidden = i !== 2 || state.stickIndex >= STICK_SETS.length;
  $('#loadBtn').disabled = state.stabilityDone || demo.active;
  $('#loadBtn span').textContent = t(state.shelfCollapsed || state.braceAdded ? 'testAgain' : 'loadElephant');
  $('#braceBtn').disabled = state.braceAdded || demo.active;
  $('#braceBtn span').textContent = t(state.braceAdded ? 'braceAdded' : 'addBrace');
  $('#tearBtn').disabled = state.angleDone || demo.active;
  $('#tearBtn span').textContent = t(state.angleDone ? 'anglesTorn' : 'tearAngles');
  $('#newTriangleBtn').disabled = state.angleDone || demo.active;
  const canNext = (i === 0 && state.stabilityDone) || (i === 1 && state.angleDone) || (i === 2 && state.stickIndex >= STICK_SETS.length);
  $('#nextLabBtn').hidden = !canNext || demo.active;
  $('#nextLabel').textContent = i === 2 ? t('finishLab') : t('nextLab');
  $('#hintBtn').disabled = demo.active;
  $('#canBuildBtn').disabled = demo.active;
  $('#cannotBuildBtn').disabled = demo.active;

  const solvedHere = (i === 0 && state.stabilityDone) || (i === 1 && state.angleDone) || (i === 2 && state.stickIndex >= STICK_SETS.length);
  const showLesson = solvedHere || state.feedback === 'phase1Hint' || state.feedback === 'phase2Hint' || state.feedback === 'phase3Hint';
  $('#lessonCard').hidden = !showLesson;
  $('#lessonText').textContent = t('lessons')[i];
  const showFormula = (i === 1 && state.angleDone) || (i === 2 && state.stickFeedback && state.stickFeedback.correct);
  $('#formulaCard').hidden = !showFormula;
  if (i === 1 && state.angleDone) {
    const [a, b, c] = anglesNow();
    $('#formula').textContent = formatDegree(a) + ' + ' + formatDegree(b) + ' + ' + formatDegree(c) + ' = 180°';
  } else if (i === 2 && state.stickFeedback && state.stickFeedback.correct) {
    const [a, b, c] = sortedSides(state.stickFeedback.lengths);
    $('#formula').textContent = formatLength(a) + ' + ' + formatLength(b) + ' ' + sideRelation(state.stickFeedback.lengths) + ' ' + formatLength(c);
  }

  $('#soundBtn').textContent = sound.muted ? '🔇' : '🔊';
  $('#soundBtn').setAttribute('aria-pressed', String(sound.muted));
  $('#soundBtn').setAttribute('aria-label', sound.muted ? t('soundOn') : t('soundOff'));
  renderNav();
  renderReadout();
  $('#course').inert = state.completed;
  $('#topbar').inert = state.completed;
  $('#finale').hidden = !state.completed;
  document.body.classList.toggle('course-complete', state.completed);
  const starMapBack = document.querySelector('.kidslab-starmap-back');
  if (starMapBack) { starMapBack.hidden = state.completed; starMapBack.inert = state.completed; }
  if (state.completed) requestAnimationFrame(() => $('#playAgainBtn').focus());
  buildStation();
  syncLabels();
  applyCamera();
}

function loadShelf() {
  if (demo.active || state.stabilityDone || state.phase !== 0) return;
  if (!state.braceAdded) {
    state.shelfCollapsed = true;
    state.feedback = 'phase1Collapsed';
    sound.error();
  } else {
    state.shelfCollapsed = false;
    state.stabilityDone = true;
    state.unlocked = Math.max(state.unlocked, 1);
    state.feedback = 'phase1Success';
    sound.success();
  }
  saveState();
  render();
}
function addBrace() {
  if (demo.active || state.braceAdded || state.phase !== 0) return;
  state.braceAdded = true;
  state.shelfCollapsed = false;
  state.feedback = 'phase1Braced';
  sound.select();
  saveState();
  render();
}
function tearAngles() {
  if (demo.active || state.angleDone || state.phase !== 1) return;
  state.angleDone = true;
  state.unlocked = Math.max(state.unlocked, 2);
  state.feedback = 'phase2Success';
  sound.success();
  saveState();
  render();
}
function newTriangle() {
  if (demo.active || state.angleDone || state.phase !== 1) return;
  state.triangleIndex = (state.triangleIndex + 1) % TRIANGLES.length;
  state.vertices = TRIANGLES[state.triangleIndex].map((p) => ({ ...p }));
  state.feedback = 'phase2Ready';
  sound.select();
  saveState();
  render();
}
function answerSticks(answer) {
  if (demo.active || state.phase !== 2 || state.stickIndex >= STICK_SETS.length) return;
  const set = STICK_SETS[state.stickIndex];
  const correct = answer === canFormTriangle(set.lengths);
  if (!correct) {
    state.feedback = 'phase3Wrong';
    state.stickFeedback = { correct: false, index: state.stickIndex, lengths: set.lengths };
    sound.error();
    saveState();
    render();
    return;
  }
  state.stickFeedback = { correct: true, index: state.stickIndex, lengths: set.lengths };
  state.feedback = canFormTriangle(set.lengths) ? 'phase3CorrectBuild' : 'phase3CorrectNo';
  sound.success();
  state.stickIndex += 1;
  if (state.stickIndex >= STICK_SETS.length) {
    state.completed = true;
    window.cool?.complete?.();
  }
  saveState();
  render();
  if (state.stickIndex < STICK_SETS.length) {
    const kept = state.stickFeedback;
    setTimeout(() => {
      if (state.phase !== 2 || state.stickIndex >= STICK_SETS.length) return;
      state.stickFeedback = kept;
      state.feedback = 'phase3Ready';
      render();
    }, 1400);
  }
}
function goNext() {
  if (demo.active) return;
  if (state.phase === 2 && state.stickIndex >= STICK_SETS.length) {
    state.completed = true;
    saveState();
    window.cool?.complete?.();
    render();
    return;
  }
  if (state.phase === 0 && !state.stabilityDone) return;
  if (state.phase === 1 && !state.angleDone) return;
  state.phase = Math.min(2, state.phase + 1);
  state.feedback = state.phase === 1 ? (state.angleDone ? 'phase2Success' : 'phase2Ready') : (state.stickIndex >= STICK_SETS.length ? 'phase3Done' : 'phase3Ready');
  saveState();
  render();
}
function playAgain() {
  try { localStorage.removeItem('kidslab.progress.triangle-lab'); } catch {}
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

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const tablePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.12);
let dragging = -1;
function setPointer(event) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
}
canvas.addEventListener('pointerdown', (event) => {
  if (demo.active || state.phase !== 1 || state.angleDone) return;
  setPointer(event);
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(handles, false)[0];
  if (!hit) return;
  dragging = hit.object.userData.vertex;
  canvas.setPointerCapture(event.pointerId);
  sound.select();
});
canvas.addEventListener('pointermove', (event) => {
  if (dragging < 0) return;
  setPointer(event);
  raycaster.setFromCamera(pointer, camera);
  const point = new THREE.Vector3();
  if (!raycaster.ray.intersectPlane(tablePlane, point)) return;
  const local = station.worldToLocal(point.clone());
  const next = { x: Math.max(-2.1, Math.min(2.1, local.x)), z: Math.max(-1.4, Math.min(1.2, local.z)) };
  const trial = state.vertices.map((v, i) => (i === dragging ? next : v));
  const area = Math.abs((trial[1].x - trial[0].x) * (trial[2].z - trial[0].z) - (trial[2].x - trial[0].x) * (trial[1].z - trial[0].z));
  if (area < 0.6) return;
  state.vertices[dragging] = next;
  buildStation();
  syncLabels();
  renderReadout();
});
function finishDrag(event) {
  if (dragging < 0) return;
  dragging = -1;
  if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  state.feedback = 'phase2Changed';
  saveState();
  render();
}
canvas.addEventListener('pointerup', finishDrag);
canvas.addEventListener('pointercancel', finishDrag);

$('#loadBtn').addEventListener('click', loadShelf);
$('#braceBtn').addEventListener('click', addBrace);
$('#tearBtn').addEventListener('click', tearAngles);
$('#newTriangleBtn').addEventListener('click', newTriangle);
$('#canBuildBtn').addEventListener('click', () => answerSticks(true));
$('#cannotBuildBtn').addEventListener('click', () => answerSticks(false));
$('#nextLabBtn').addEventListener('click', goNext);
$('#hintBtn').addEventListener('click', () => {
  if (demo.active) return;
  state.feedback = ['phase1Hint', 'phase2Hint', 'phase3Hint'][state.phase];
  sound.select();
  saveState();
  render();
});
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
  teacher.position.y = Math.sin(now / 720) * 0.018;
  student.position.y = Math.sin(now / 800 + 1) * 0.016;
  teacher.userData.arms[1].rotation.z = -0.25 + Math.sin(now / 500) * 0.12;
  student.userData.arms[0].rotation.z = 0.2 + Math.sin(now / 640) * 0.08;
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
