import * as THREE from 'three';
import { totals } from './model.mjs';

const I18N = {
  zh: {
    doc: '外星农场 · KidsLab', back: '返回平台', title: '外星农场',
    guidedDemo: '完整演示', demoWhatTag: '这是什么', demoHowTag: '怎么玩',
    demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始玩',
    triBeast: '三脚兽', quadBeast: '四脚兽', mixLabel: '向右换成四脚兽',
    scanManifest: '核对清单', assumptionLabel: '假设法', assumeAllTri: '先假设全是三脚兽',
    exchangeDiff: '按腿数差替换', scanSensors: '核对双传感器',
    hint: '轻提示', next: '进入下一夜', playAgain: '再值一次夜班',
    creatures: '总只数', eyes: '眼睛', legs: '腿',
    soundOff: '关闭声音', soundOn: '打开声音', navLabel: '农场任务',
    farmer: '夜班员', guide: '农场向导',
    finalKicker: '三份清单全部破译', finalTitle: '天亮了，农场全貌出现！',
    kickers: ['夜班一 · 试调围栏', '夜班二 · 假设扫描', '夜班三 · 双传感器'],
    titles: ['保持 12 只，调到 43 条腿', '不用挨个试，一步找出 48 条腿', '只看 20 只眼、48 条腿'],
    prompts: ['拖动分群拨杆，让三脚兽与四脚兽此消彼长。', '先把 14 只都当成三脚兽，再看腿数差了多少。', '总只数被云挡住了，分别调整两种生物，让两台传感器同时对准。'],
    lessons: [
      '总只数不变时，一只三脚兽换成四脚兽，总腿数刚好多 1。',
      '全按三脚兽算，再用每替换一只多 1 条腿，把差补齐。',
      '三脚兽贡献 1 只眼、3 条腿，四脚兽贡献 2 只眼、4 条腿。两条线索必须同时满足。',
    ],
    act1Ready: '夜视仪已开启。下一步拖动拨杆，观察每换一只会怎样，再点「核对清单」。',
    act1Adjusted: (tri, quad, legs) => '现在是 ' + tri + ' 只三脚兽、' + quad + ' 只四脚兽，共 ' + legs + ' 条腿。下一步点「核对清单」。',
    act1Wrong: (legs, direction) => '传感器读到 ' + legs + ' 条腿，还没对上 43。下一步把拨杆向' + direction + '调，再核对。',
    act1Done: '清单吻合！5 只三脚兽 + 7 只四脚兽 = 12 只、43 条腿。下一步进入下一夜。',
    act1Hint: '目标是 43 条腿。总只数保持 12。每向右换一只，腿数增加 1。',
    act2Ready: '这次有 14 只、48 条腿。下一步点「先假设全是三脚兽」。',
    act2Assumed: '全是三脚兽时，腿数是 14 × 3 = 42，比清单 48 少一些。每替换一只会多 1 条腿。下一步按这个腿数差替换。',
    act2Done: '按腿数差替换后，正好 48 条腿。下一步进入下一夜。',
    act2Hint: '先算 14 × 3，再比较它和 48 相差多少。相差几条，就替换几只。',
    act3Ready: '云层遮住了总只数。下一步用加减按钮调整两种生物，再点「核对双传感器」。',
    act3Progress: (tri, quad, eyes, legs) => tri + ' 只三脚兽 + ' + quad + ' 只四脚兽：' + eyes + ' 只眼、' + legs + ' 条腿。下一步继续调整，或点「核对双传感器」。',
    act3Wrong: (eyes, legs) => '还没同时吻合：现在是 ' + eyes + ' 只眼、' + legs + ' 条腿。题目没有换。下一步继续调整两种生物。',
    act3Done: '双传感器同时吻合！8 只三脚兽和 6 只四脚兽藏在夜色里。',
    act3Hint: '四脚兽比三脚兽多 1 只眼、1 条腿。先盯住眼睛，再用腿数修正。',
    demo: [
      { title: '第 1 步：走进外星农场', what: '这里是夜里的外星农场。围栏里有三脚独眼兽和四脚双眼兽，夜班员要按清单清点它们。', how: '看中间的牧场和角色，再看右侧面板。每做完一步，顶部状态条会告诉你下一步。' },
      { title: '第 2 步：试调围栏', what: '第一夜保持 12 只，目标是 43 条腿。三脚兽有 3 条腿，四脚兽有 4 条腿。', how: '拖动拨杆，把一只三脚兽换成四脚兽，观察腿数变化，再核对清单。' },
      { title: '第 3 步：假设法', what: '第二夜有 14 只、48 条腿。可以先假设全部是三脚兽，再看腿数差。', how: '点「先假设全是三脚兽」，再按腿数差替换。替换前后，牧场里的生物会跟着变。' },
      { title: '第 4 步：眼睛和腿', what: '第三夜只给出 20 只眼和 48 条腿，总只数被云挡住。', how: '分别加减三脚兽和四脚兽，让眼睛和腿同时对上目标，再核对双传感器。' },
      { title: '第 5 步：先清点再下结论', what: '答对之前，两种生物各有几只不会直接写出来。提示只讲比较方法。', how: '跟着状态条的下一步操作。看完后点「开始玩」。' },
    ],
  },
  en: {
    doc: 'Alien Farm · KidsLab', back: 'Back to platform', title: 'Alien Farm',
    guidedDemo: 'Guided demo', demoWhatTag: 'What is this', demoHowTag: 'How to play',
    demoPrev: 'Previous', demoNext: 'Next', demoFinish: 'Start playing',
    triBeast: 'Tripods', quadBeast: 'Quadpods', mixLabel: 'Slide right to swap in quadpods',
    scanManifest: 'Check manifest', assumptionLabel: 'Assumption', assumeAllTri: 'Assume every creature is a tripod',
    exchangeDiff: 'Replace by the leg difference', scanSensors: 'Check both sensors',
    hint: 'Small hint', next: 'Enter next night', playAgain: 'Take another night shift',
    creatures: 'Creatures', eyes: 'Eyes', legs: 'Legs',
    soundOff: 'Turn sound off', soundOn: 'Turn sound on', navLabel: 'Farm missions',
    farmer: 'Night keeper', guide: 'Farm guide',
    finalKicker: 'ALL THREE MANIFESTS DECODED', finalTitle: 'Sunrise Reveals the Whole Farm!',
    kickers: ['Night one · Adjust', 'Night two · Assume', 'Night three · Two sensors'],
    titles: ['Keep 12 Creatures and Reach 43 Legs', 'Reach 48 Legs without Guessing', 'Use Only 20 Eyes and 48 Legs'],
    prompts: ['Move the herd slider so tripods and quadpods trade places.', 'Treat all 14 as tripods first, then see how many legs are missing.', 'Clouds hide the total. Adjust both species until both sensors match.'],
    lessons: [
      'With the total fixed, replacing one tripod with one quadpod adds exactly one leg.',
      'Count an all-tripod herd, then fill the gap because each replacement adds one leg.',
      'A tripod has 1 eye and 3 legs; a quadpod has 2 eyes and 4 legs. Both clues must match.',
    ],
    act1Ready: 'Night vision is on. Next, move the slider and watch one swap, then check the manifest.',
    act1Adjusted: (tri, quad, legs) => tri + ' tripods + ' + quad + ' quadpods now make ' + legs + ' legs. Next, check the manifest.',
    act1Wrong: (legs, direction) => 'The sensor sees ' + legs + ' legs, not 43 yet. Next, move the slider ' + direction + ' and check again.',
    act1Done: 'Manifest matched! 5 tripods + 7 quadpods = 12 creatures and 43 legs. Next, enter the next night.',
    act1Hint: 'You need 43 legs, and the total stays 12. Every step right adds one leg.',
    act2Ready: 'This manifest says 14 creatures and 48 legs. Next, assume every creature is a tripod.',
    act2Assumed: 'Fourteen tripods have 14 × 3 = 42 legs, fewer than 48. Each replacement adds one leg. Next, replace by that leg difference.',
    act2Done: 'After replacing by the leg difference, the herd has exactly 48 legs. Next, enter the next night.',
    act2Hint: 'Calculate 14 × 3, then compare it with 48. Replace as many creatures as the difference.',
    act3Ready: 'Clouds hide the creature total. Next, adjust both species, then check both sensors.',
    act3Progress: (tri, quad, eyes, legs) => tri + ' tripods + ' + quad + ' quadpods make ' + eyes + ' eyes and ' + legs + ' legs. Next, keep adjusting or check both sensors.',
    act3Wrong: (eyes, legs) => 'Not both yet: ' + eyes + ' eyes and ' + legs + ' legs. The puzzle stays. Next, keep adjusting both species.',
    act3Done: 'Both sensors match! Eight tripods and six quadpods were hiding in the dark.',
    act3Hint: 'A quadpod has one more eye and one more leg than a tripod. Match the eyes, then correct with the legs.',
    demo: [
      { title: 'Step 1: Enter the alien farm', what: 'This is the alien farm at night. The pen holds three-legged one-eyed creatures and four-legged two-eyed creatures.', how: 'Look at the pasture and the characters, then the side panel. After each step, the status bar says what to do next.' },
      { title: 'Step 2: Adjust the pen', what: 'Night one keeps 12 creatures and aims for 43 legs. A tripod has 3 legs; a quadpod has 4.', how: 'Move the slider to swap one tripod for one quadpod, watch the legs, then check the manifest.' },
      { title: 'Step 3: Assumption', what: 'Night two has 14 creatures and 48 legs. Assume all are tripods, then read the leg gap.', how: 'Assume all tripods, then replace by the leg difference. The pasture updates with the herd.' },
      { title: 'Step 4: Eyes and legs', what: 'Night three gives only 20 eyes and 48 legs. Clouds hide the total.', how: 'Add or remove each species until eyes and legs both match, then check both sensors.' },
      { title: 'Step 5: Count before concluding', what: 'Before a correct answer, the page does not write how many of each creature there are.', how: 'Follow the next step in the status bar. Then tap “Start playing”.' },
    ],
  },
};

const STORAGE_KEY = 'kidslab.alien-farm';
const SOUND_KEY = 'kidslab.sound.muted';
const $ = (s) => document.querySelector(s);
let lang = 'zh';
let t = (key) => I18N[lang][key] ?? key;

function freshState() {
  return {
    missionIndex: 0, unlocked: 0, completed: [],
    trialQuad: 0, assumed: false, assumptionQuad: 0,
    sensorTri: 4, sensorQuad: 4, feedback: 'act1Ready', feedbackArgs: [],
  };
}
function loadState() {
  const state = freshState();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    state.unlocked = Math.min(2, Math.max(0, Number(saved.unlocked) || 0));
    state.missionIndex = Math.min(state.unlocked, Math.max(0, Number(saved.missionIndex) || 0));
    state.completed = Array.isArray(saved.completed) ? saved.completed.filter((n) => n >= 0 && n <= 2) : [];
    state.trialQuad = Math.min(12, Math.max(0, Number(saved.trialQuad) || 0));
    state.assumed = Boolean(saved.assumed);
    state.assumptionQuad = Math.min(14, Math.max(0, Number(saved.assumptionQuad) || 0));
    state.sensorTri = Number.isFinite(saved.sensorTri) ? Math.min(20, Math.max(0, saved.sensorTri)) : 4;
    state.sensorQuad = Number.isFinite(saved.sensorQuad) ? Math.min(20, Math.max(0, saved.sensorQuad)) : 4;
    if (typeof saved.feedback === 'string') state.feedback = saved.feedback;
    if (Array.isArray(saved.feedbackArgs)) state.feedbackArgs = saved.feedbackArgs;
  } catch {}
  return state;
}
let state = loadState();
let demo = { active: false, step: 0, snapshot: null };
function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
}
function done(index) { return state.completed.includes(index); }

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
    gain.gain.exponentialRampToValueAtTime(0.035, now + 0.01);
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
const canvas = $('#farmScene');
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
scene.background = new THREE.Color(0x15243c);
scene.fog = new THREE.Fog(0x15243c, 22, 55);
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
const world = new THREE.Group();
scene.add(world);
function mat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.04, ...extra });
}
function box(parent, w, h, d, color, x, y, z, extra) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
function cylinder(parent, rt, rb, h, color, x, y, z, segments = 14, extra = {}) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segments), mat(color, extra));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
function sphere(parent, r, color, x, y, z, extra = {}) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat(color, extra));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
scene.add(new THREE.HemisphereLight(0xb9d4ff, 0x1a2438, 1.15));
const key = new THREE.DirectionalLight(0xdde8ff, 1.35);
key.position.set(-3, 8, 6);
scene.add(key);
const fill = new THREE.DirectionalLight(0x8fd0c8, 0.45);
fill.position.set(4, 3, 3);
scene.add(fill);
const lamp = new THREE.PointLight(0xffe0a8, 1.1, 14);
lamp.position.set(0, 3.2, 1.5);
scene.add(lamp);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 24), mat(0x1e3a32, { roughness: 0.9 }));
ground.rotation.x = -Math.PI / 2;
world.add(ground);
box(world, 24, 6.5, 0.3, 0x1b2c48, 0, 3.2, -6.4);
sphere(world, 0.7, 0xf4e7b0, 4.6, 5.1, -6.0, { emissive: 0xf4e7b0, emissiveIntensity: 0.35 });
for (let i = 0; i < 28; i++) {
  const star = sphere(world, 0.035, 0xf7f3d8, -9 + (i * 1.7) % 18, 3.4 + (i * 0.37) % 2.4, -6.15, { emissive: 0xfff6cc, emissiveIntensity: 0.6 });
  star.scale.setScalar(0.8 + (i % 3) * 0.3);
}
// barn
box(world, 2.6, 1.8, 1.6, 0x8d3d3a, -5.2, 1.1, -4.6);
const roof = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.1, 4), mat(0x5c2a32));
roof.position.set(-5.2, 2.5, -4.6);
roof.rotation.y = Math.PI / 4;
world.add(roof);
box(world, 0.7, 1.0, 0.08, 0xf0d7a2, -5.2, 0.7, -3.78);
// fence
for (let i = -5; i <= 5; i++) cylinder(world, 0.06, 0.07, 0.9, 0xc9a36a, i * 0.85, 0.45, -2.3, 8);
box(world, 9.2, 0.07, 0.07, 0xd7b27a, 0, 0.7, -2.3);
box(world, 9.2, 0.07, 0.07, 0xd7b27a, 0, 0.38, -2.3);
// foreground plants and crates
cylinder(world, 0.22, 0.28, 0.4, 0x6b4a32, -3.6, 0.2, 2.8, 10);
sphere(world, 0.28, 0x3f8f62, -3.6, 0.55, 2.8);
box(world, 0.7, 0.4, 0.5, 0x8a5a38, 3.5, 0.2, 2.7);
sphere(world, 0.16, 0x7d6ad6, 3.2, 0.42, 2.45);
const nearProps = new THREE.Group();
world.add(nearProps);
function bush(x, z, s = 1) {
  cylinder(nearProps, 0.2 * s, 0.26 * s, 0.36 * s, 0x6b4a32, x, 0.18 * s, z, 10);
  sphere(nearProps, 0.32 * s, 0x2f7a55, x, 0.52 * s, z);
  sphere(nearProps, 0.2 * s, 0x3f9a68, x + 0.22 * s, 0.42 * s, z + 0.08);
}
bush(-1.7, 4.15, 1.15);
bush(1.55, 4.25, 1.05);
bush(-0.15, 4.55, 0.85);
box(nearProps, 0.62, 0.38, 0.48, 0x8a5a38, 0.85, 0.19, 4.05);
box(nearProps, 0.5, 0.32, 0.4, 0xa56b42, -0.95, 0.16, 4.0);
sphere(nearProps, 0.14, 0x7d6ad6, 0.85, 0.46, 4.05);
cylinder(nearProps, 0.07, 0.09, 0.55, 0xc9a36a, -2.15, 0.28, 3.7, 8);
sphere(nearProps, 0.12, 0xffe0a8, -2.15, 0.62, 3.7, { emissive: 0xffd27a, emissiveIntensity: 0.7 });

function person(options) {
  const g = new THREE.Group();
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.26, 3, 8), mat(options.pants || 0x2c3344));
    leg.position.set(side * 0.13, 0.3, 0);
    g.add(leg);
    sphere(g, 0.1, 0x2a211c, side * 0.13, 0.08, 0.05).scale.set(0.9, 0.55, 1.4);
  }
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.42, 4, 12), mat(options.coat));
  body.position.y = 0.86;
  g.add(body);
  if (options.overalls) box(g, 0.4, 0.5, 0.06, options.overalls, 0, 0.7, 0.24);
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
  }
  const smile = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.09, -0.09, 0.25), new THREE.Vector3(0, -0.14, 0.265), new THREE.Vector3(0.09, -0.09, 0.25),
  ]);
  head.add(new THREE.Mesh(new THREE.TubeGeometry(smile, 10, 0.014, 6, false), mat(0x7a3c40)));
  if (options.hair) sphere(head, 0.31, options.hair, 0, 0.1, -0.04).scale.set(1.02, 0.7, 1);
  if (options.hat) {
    cylinder(head, 0.34, 0.36, 0.12, options.hat, 0, 0.24, 0, 16);
    cylinder(head, 0.22, 0.24, 0.22, options.hat, 0, 0.38, 0, 14);
  }
  g.userData.arms = [armL, armR];
  world.add(g);
  return g;
}
const farmer = person({ coat: 0x3d6b4f, overalls: 0xc4a15a, hair: 0x3a2a24, hat: 0xc9a24a, pants: 0x3a4a3a });
const guide = person({ coat: 0x5b4d8a, hair: 0x2c2440, pants: 0x2a3148, skin: 0xb7e0c8 });

function alien(kind) {
  const g = new THREE.Group();
  const color = kind === 'tri' ? 0x7d6ad6 : 0x3cb8a0;
  sphere(g, 0.28, color, 0, 0.48, 0).scale.set(1, 1.05, 0.9);
  const eyes = kind === 'tri' ? [0] : [-0.09, 0.09];
  for (const x of eyes) {
    sphere(g, 0.07, 0xffffff, x, 0.54, 0.22);
    sphere(g, 0.035, 0x1a1424, x, 0.54, 0.27);
  }
  const smile = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.07, 0.4, 0.22), new THREE.Vector3(0, 0.36, 0.24), new THREE.Vector3(0.07, 0.4, 0.22),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(smile, 8, 0.012, 5, false), mat(0x2a2030)));
  cylinder(g, 0.015, 0.015, 0.22, 0xf2d36b, 0, 0.82, 0, 6);
  sphere(g, 0.045, 0xffe08a, 0, 0.94, 0, { emissive: 0xffe08a, emissiveIntensity: 0.4 });
  const legs = kind === 'tri' ? [-0.14, 0, 0.14] : [-0.16, -0.05, 0.05, 0.16];
  for (const x of legs) cylinder(g, 0.035, 0.04, 0.28, color, x, 0.16, 0.02, 8);
  g.userData.kind = kind;
  return g;
}

const herd = new THREE.Group();
world.add(herd);
const herdLabels = [];
function currentHerd() {
  if (state.missionIndex === 0) return { tri: 12 - state.trialQuad, quad: state.trialQuad };
  if (state.missionIndex === 1) return { tri: 14 - state.assumptionQuad, quad: state.assumptionQuad };
  return { tri: state.sensorTri, quad: state.sensorQuad };
}
function rebuildHerd() {
  while (herd.children.length) herd.remove(herd.children[0]);
  herdLabels.length = 0;
  const { tri, quad } = currentHerd();
  const list = [];
  for (let i = 0; i < tri; i++) list.push('tri');
  for (let i = 0; i < quad; i++) list.push('quad');
  const cols = innerWidth <= 960 ? 4 : 7;
  list.forEach((kind, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const creature = alien(kind);
    const gap = innerWidth <= 960 ? 0.95 : 0.8;
    const origin = innerWidth <= 960 ? -1.4 : -2.4;
    creature.position.set(origin + col * gap, 0, 1.15 - row * (innerWidth <= 960 ? 1.05 : 0.85));
    creature.scale.setScalar(innerWidth <= 960 ? 1.45 : 0.85);
    herd.add(creature);
  });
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
const triLabel = addLabel('lead');
const quadLabel = addLabel('lead');
const farmerLabel = addLabel();
const guideLabel = addLabel();
triLabel.prefer = [[0, -1], [-1, -1]];
quadLabel.prefer = [[0, -1], [1, -1]];
farmerLabel.prefer = [[0, -1], [1, -1], [-1, -1]];
guideLabel.prefer = [[0, -1], [-1, -1], [1, -1]];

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
    best.x = Math.min(Math.max(best.x, area.left + w / 2), area.right - w / 2);
    best.y = Math.min(Math.max(best.y, area.top + h / 2), area.bottom - h / 2);
    label.node.style.left = best.x + 'px';
    label.node.style.top = best.y + 'px';
    label.node.style.visibility = 'visible';
    placed.push(best);
  }
}
function subjectPoints() {
  const pts = [];
  const push = (x, y, z) => pts.push(new THREE.Vector3(x, y, z));
  const span = innerWidth <= 960 ? 2.15 : 3.2;
  for (const x of [-span, span]) for (const y of [0, 1.6]) for (const z of [-1.6, 1.8]) push(x, y, z);
  for (const p of [farmer, guide]) for (const y of [0, 2.1]) push(p.position.x, y, p.position.z);
  if (innerWidth > 960) {
    push(-5.2, 3.1, -4.6);
    push(4.6, 5.2, -6);
  }
  return pts;
}
function applyCamera() {
  const portrait = innerWidth <= 960;
  const area = availableArea();
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  farmer.position.set(portrait ? -1.55 : -3.6, 0, portrait ? 2.8 : 1.9);
  guide.position.set(portrait ? 1.55 : 3.6, 0, portrait ? 2.7 : 1.8);
  farmer.rotation.y = 0.4;
  guide.rotation.y = -0.4;
  const dir = new THREE.Vector3(0, 0.48, 1).normalize();
  const pts = subjectPoints();
  const target = new THREE.Vector3(0, 1.1, -0.2);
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
      top: Math.min(...s.map((p) => p.y)) - 16, bottom: Math.max(...s.map((p) => p.y)) + 14,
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

function statusText() {
  const pack = I18N[lang];
  const value = pack[state.feedback];
  if (typeof value === 'function') return value(...(state.feedbackArgs || []));
  return typeof value === 'string' ? value : pack.act1Ready;
}
function setFeedback(key, args = []) {
  state.feedback = key;
  state.feedbackArgs = args;
}

function renderNav() {
  const nav = $('#missionNav');
  nav.replaceChildren();
  [0, 1, 2].forEach((index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'mission-btn' + (index === state.missionIndex ? ' current' : '') + (done(index) ? ' done' : '');
    button.textContent = done(index) ? '✓' : String(index + 1);
    button.disabled = index > state.unlocked || demo.active;
    button.addEventListener('click', () => {
      if (index > state.unlocked || demo.active || index === state.missionIndex) return;
      state.missionIndex = index;
      if (done(index)) setFeedback('act' + (index + 1) + 'Done');
      else if (index === 1 && state.assumed) setFeedback('act2Assumed');
      else setFeedback('act' + (index + 1) + 'Ready');
      saveState();
      render();
    });
    nav.append(button);
  });
  nav.setAttribute('aria-label', t('navLabel'));
}

function render() {
  const i = state.missionIndex;
  const herdNow = currentHerd();
  const counts = totals(herdNow.tri, herdNow.quad);
  const targets = [
    { creatures: 12, eyes: null, legs: 43 },
    { creatures: 14, eyes: null, legs: 48 },
    { creatures: null, eyes: 20, legs: 48 },
  ][i];
  $('#missionKicker').textContent = t('kickers')[i];
  $('#missionTitle').textContent = t('titles')[i];
  $('#missionPrompt').textContent = t('prompts')[i];
  $('#creatureCount').textContent = i === 2 && !done(2) ? '?' : String(counts.creatures);
  $('#creatureTarget').textContent = targets.creatures ?? '?';
  $('#eyeCount').textContent = String(counts.eyes);
  $('#eyeTarget').textContent = targets.eyes ?? '?';
  $('#legCount').textContent = String(counts.legs);
  $('#legTarget').textContent = String(targets.legs);
  const status = $('#status');
  status.textContent = statusText();
  const bad = state.feedback === 'act1Wrong' || state.feedback === 'act3Wrong';
  const good = state.feedback === 'act1Done' || state.feedback === 'act2Done' || state.feedback === 'act3Done';
  status.className = 'status' + (good ? ' is-correct' : bad ? ' is-wrong' : '');

  $('#trialControls').hidden = i !== 0;
  $('#assumptionControls').hidden = i !== 1;
  $('#sensorControls').hidden = i !== 2;
  $('#mixRange').value = String(state.trialQuad);
  $('#mixRange').disabled = done(0) || demo.active;
  $('#checkTrialBtn').disabled = done(0) || demo.active;
  $('#trialTriCount').textContent = String(12 - state.trialQuad);
  $('#trialQuadCount').textContent = String(state.trialQuad);
  $('#assumeBtn').hidden = state.assumed || done(1);
  $('#assumeBtn').disabled = demo.active;
  $('#exchangeBtn').hidden = !state.assumed || done(1);
  $('#exchangeBtn').disabled = demo.active;
  $('#assumptionFormula').textContent = done(1) ? '14 × 3 = 42，48 − 42 = 6' : state.assumed ? '14 × 3 = 42' : '14 × 3 = ?';
  $('#sensorTriCount').textContent = String(state.sensorTri);
  $('#sensorQuadCount').textContent = String(state.sensorQuad);
  document.querySelectorAll('[data-species]').forEach((button) => { button.disabled = done(2) || demo.active; });
  $('#checkSensorsBtn').disabled = done(2) || demo.active;
  $('#nextBtn').hidden = !done(i) || i === 2 || demo.active;
  $('#hintBtn').disabled = demo.active;
  const showLesson = done(i) || String(state.feedback).endsWith('Hint');
  $('#lessonCard').hidden = !showLesson;
  $('#lessonText').textContent = t('lessons')[i];

  $('#soundBtn').textContent = sound.muted ? '🔇' : '🔊';
  $('#soundBtn').setAttribute('aria-pressed', String(sound.muted));
  $('#soundBtn').setAttribute('aria-label', sound.muted ? t('soundOn') : t('soundOff'));
  renderNav();
  const allDone = done(0) && done(1) && done(2);
  $('#course').inert = allDone;
  $('#topbar').inert = allDone;
  $('#finale').hidden = !allDone;
  document.body.classList.toggle('course-complete', allDone);
  if (allDone) requestAnimationFrame(() => $('#playAgainBtn').focus());

  rebuildHerd();
  const zh = lang === 'zh';
  triLabel.node.textContent = (zh ? '三脚兽 ' : 'Tripods ') + herdNow.tri;
  quadLabel.node.textContent = (zh ? '四脚兽 ' : 'Quadpods ') + herdNow.quad;
  triLabel.visible = herdNow.tri > 0;
  quadLabel.visible = herdNow.quad > 0;
  const portraitLabels = innerWidth <= 960;
  triLabel.getPos = () => new THREE.Vector3(portraitLabels ? -1.35 : -1.6, portraitLabels ? 2.35 : 1.15, portraitLabels ? 1.15 : 0.2);
  quadLabel.getPos = () => new THREE.Vector3(portraitLabels ? 1.35 : 1.6, portraitLabels ? 2.35 : 1.15, portraitLabels ? 1.15 : 0.2);
  farmerLabel.node.textContent = t('farmer');
  guideLabel.node.textContent = t('guide');
  farmerLabel.getPos = () => farmer.position.clone().add(new THREE.Vector3(innerWidth <= 960 ? 0.15 : 0, innerWidth <= 960 ? 2.7 : 2.25, 0));
  guideLabel.getPos = () => guide.position.clone().add(new THREE.Vector3(innerWidth <= 960 ? -0.15 : 0, innerWidth <= 960 ? 2.7 : 2.25, 0));
  applyCamera();
}

function completeMission() {
  if (!done(state.missionIndex)) state.completed.push(state.missionIndex);
  state.unlocked = Math.max(state.unlocked, Math.min(2, state.missionIndex + 1));
  saveState();
  if (state.missionIndex === 2) window.cool?.complete?.();
  render();
}
function checkTrial() {
  if (demo.active || state.missionIndex !== 0 || done(0)) return;
  const herdNow = currentHerd();
  const counts = totals(herdNow.tri, herdNow.quad);
  if (counts.legs !== 43) {
    sound.error();
    const direction = lang === 'zh' ? (counts.legs < 43 ? '右' : '左') : (counts.legs < 43 ? 'right' : 'left');
    setFeedback('act1Wrong', [counts.legs, direction]);
    saveState();
    render();
    return;
  }
  sound.success();
  setFeedback('act1Done');
  completeMission();
}
function assumeAll() {
  if (demo.active || state.missionIndex !== 1 || done(1)) return;
  state.assumed = true;
  state.assumptionQuad = 0;
  setFeedback('act2Assumed');
  sound.select();
  saveState();
  render();
}
function exchange() {
  if (demo.active || state.missionIndex !== 1 || !state.assumed || done(1)) return;
  state.assumptionQuad = 6;
  setFeedback('act2Done');
  sound.success();
  completeMission();
}
function adjustSensor(species, delta) {
  if (demo.active || state.missionIndex !== 2 || done(2)) return;
  if (species === 'tri') state.sensorTri = Math.min(20, Math.max(0, state.sensorTri + delta));
  else state.sensorQuad = Math.min(20, Math.max(0, state.sensorQuad + delta));
  const counts = totals(state.sensorTri, state.sensorQuad);
  setFeedback('act3Progress', [state.sensorTri, state.sensorQuad, counts.eyes, counts.legs]);
  sound.select();
  saveState();
  render();
}
function checkSensors() {
  if (demo.active || state.missionIndex !== 2 || done(2)) return;
  const counts = totals(state.sensorTri, state.sensorQuad);
  if (counts.eyes !== 20 || counts.legs !== 48) {
    sound.error();
    setFeedback('act3Wrong', [counts.eyes, counts.legs]);
    saveState();
    render();
    return;
  }
  sound.success();
  setFeedback('act3Done');
  completeMission();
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

$('#mixRange').addEventListener('input', () => {
  if (demo.active || done(0)) return;
  state.trialQuad = Number($('#mixRange').value);
  const herdNow = currentHerd();
  const counts = totals(herdNow.tri, herdNow.quad);
  setFeedback('act1Adjusted', [herdNow.tri, herdNow.quad, counts.legs]);
  render();
});
$('#mixRange').addEventListener('change', () => { sound.select(); saveState(); });
$('#checkTrialBtn').addEventListener('click', checkTrial);
$('#assumeBtn').addEventListener('click', assumeAll);
$('#exchangeBtn').addEventListener('click', exchange);
document.querySelectorAll('[data-species]').forEach((button) => {
  button.addEventListener('click', () => adjustSensor(button.dataset.species, Number(button.dataset.delta)));
});
$('#checkSensorsBtn').addEventListener('click', checkSensors);
$('#hintBtn').addEventListener('click', () => {
  if (demo.active) return;
  setFeedback('act' + (state.missionIndex + 1) + 'Hint');
  sound.select();
  saveState();
  render();
});
$('#nextBtn').addEventListener('click', () => {
  if (!done(state.missionIndex) || state.missionIndex === 2) return;
  state.missionIndex += 1;
  if (done(state.missionIndex)) setFeedback('act' + (state.missionIndex + 1) + 'Done');
  else setFeedback('act' + (state.missionIndex + 1) + 'Ready');
  saveState();
  render();
});
$('#playAgainBtn').addEventListener('click', () => {
  try { localStorage.removeItem('kidslab.progress.alien-farm'); } catch {}
  state = freshState();
  saveState();
  render();
});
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
  farmer.position.y = Math.sin(now / 740) * 0.018;
  guide.position.y = Math.sin(now / 820 + 1) * 0.016;
  farmer.userData.arms[1].rotation.z = -0.2 + Math.sin(now / 520) * 0.1;
  guide.userData.arms[0].rotation.z = 0.2 + Math.sin(now / 600) * 0.1;
  herd.children.forEach((creature, i) => { creature.position.y = Math.sin(now / 480 + i) * 0.03; });
  renderer.render(scene, camera);
  placeLabels();
}
window.addEventListener('resize', resize);
requestAnimationFrame(frame);
