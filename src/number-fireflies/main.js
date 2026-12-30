import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { neededSum, judgeCatch, pointInPoly } from './model.mjs';

const $ = (s) => document.querySelector(s);
const canvas = $('#stage');
const nogl = $('#nogl');

const I18N = {
  zh: {
    doc: '数字萤火虫 · KidsLab', back: '返回平台', title: '数字萤火虫', guidedDemo: '完整演示', controls: '灯笼台', workbench: '灯笼台',
    lantern: '灯笼目标', modeAdd: '圈住相加正好等于它', modeSub: '圈住要放走的多余光点', modeRain: '萤火虫雨：连抓目标数',
    level: '关卡', forest: '森林亮度', timer: '时间', start: '开始发光', retry: '重来本关', next: '下一关', again: '再玩一次',
    camHero: '全景', camFlies: '萤火虫', camLantern: '灯笼', camTop: '俯瞰',
    camHint: '按住拖动画圈 · 圈住的数字相加等于灯笼就成功',
    demoWhatTag: '这是什么', demoHowTag: '怎么玩', demoPrev: '上一步', demoNext: '下一步', demoFinish: '完成演示',
    infinite: '∞', seconds: (n) => n + '秒',
    tip0: '用手指画圈套住萤火虫，数字加起来等于灯笼就会点亮森林！',
    startTip: '萤火虫醒啦！从最亮、最慢的开始圈。',
    miss: (sum, target) => '圈到 ' + sum + '，灯笼想要 ' + target + '。萤火虫摇头了：再试试！',
    subMiss: (sum, target) => '放走 ' + sum + ' 还不对，漏光需要放走 ' + target + '。',
    rainMiss: (sum, target) => '雨里抓到 ' + sum + '，目标是 ' + target + '，马上再圈！',
    success: (sum) => '正好 ' + sum + '！光飞进灯笼，森林亮了一段。',
    makeTen: '7+3 变成小太阳！凑十法触发超级光爆 ✨',
    makeTenAny: '凑成 10！两只萤火虫跳了上扬光舞 ✨',
    rainNeed: (left) => '萤火虫雨还差 ' + left + ' 次，稳稳圈住目标！',
    ariaStage: '夜晚森林里的数字萤火虫', ariaSoundOff: '关闭声音', ariaSoundOn: '开启声音', ariaTheme: '切换主题', ariaHud: '森林读数', ariaCam: '镜头预设', ariaPanel: '灯笼台', ariaPanelClose: '收起灯笼台', ariaLevels: '关卡', ariaDemo: '引导演示', ariaDemoClose: '关闭演示',
    winTitle: '森林亮起来啦！', winDesc: (name, stars) => name + ' 完成！获得 ' + stars + ' 颗星。',
    allTitle: '整片森林发光啦！', allDesc: '你掌握了凑十、分解和放走多余数的魔法。',
    lesson: '凑十：7+3、6+4、5+5、9+1、8+2 都等于 10。',
    levels: ['暖黄小路', '十的灯谜', '小太阳传说', '十二星洞', '漏光灯笼', '二十瀑布', '快手凑十', '萤火虫雨'],
    soundOn: '打开声音', soundOff: '关闭声音',
  },
  en: {
    doc: 'Number Fireflies · KidsLab', back: 'Back to platform', title: 'Number Fireflies', guidedDemo: 'Guided demo', controls: 'Lantern', workbench: 'Lantern desk',
    lantern: 'Lantern target', modeAdd: 'Lasso numbers that add to it', modeSub: 'Lasso the extra light to let go', modeRain: 'Firefly rain: catch target sets',
    level: 'Level', forest: 'Forest glow', timer: 'Time', start: 'Start glowing', retry: 'Retry level', next: 'Next level', again: 'Play again',
    camHero: 'Overview', camFlies: 'Fireflies', camLantern: 'Lantern', camTop: 'Top',
    camHint: 'Drag to draw a loop · caught numbers that add to the lantern succeed',
    demoWhatTag: 'What is this', demoHowTag: 'How to play', demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Finish demo',
    infinite: '∞', seconds: (n) => n + 's',
    tip0: 'Draw a loop around fireflies. If their numbers match the lantern, the forest lights up!',
    startTip: 'The fireflies woke up! Start with the bright slow ones.',
    miss: (sum, target) => 'You caught ' + sum + '; the lantern wants ' + target + '. They shook their heads — try again!',
    subMiss: (sum, target) => 'Letting go ' + sum + ' is not right; the leak needs ' + target + '.',
    rainMiss: (sum, target) => 'Rain catch was ' + sum + '; target is ' + target + '. Loop again!',
    success: (sum) => 'Exactly ' + sum + '! Light flies into the lantern and brightens the forest.',
    makeTen: '7+3 became a tiny sun! Make-ten super burst ✨',
    makeTenAny: 'Made 10! The pair danced an upward sparkle ✨',
    rainNeed: (left) => left + ' rain catches to go. Keep circling!',
    ariaStage: 'Night forest of number fireflies', ariaSoundOff: 'Mute sound', ariaSoundOn: 'Unmute sound', ariaTheme: 'Toggle theme', ariaHud: 'Forest readings', ariaCam: 'Camera presets', ariaPanel: 'Lantern desk', ariaPanelClose: 'Close lantern desk', ariaLevels: 'Levels', ariaDemo: 'Guided demo', ariaDemoClose: 'Close demo',
    winTitle: 'The forest is glowing!', winDesc: (name, stars) => name + ' complete! You earned ' + stars + ' stars.',
    allTitle: 'The whole forest shines!', allDesc: 'You mastered make-ten, number bonds, and letting extra numbers go.',
    lesson: 'Make ten: 7+3, 6+4, 5+5, 9+1 and 8+2 all equal 10.',
    levels: ['Warm path', 'Ten riddle', 'Little sun', 'Twelve cave', 'Leaky lantern', 'Twenty falls', 'Quick tens', 'Firefly rain'],
    soundOn: 'Turn sound on', soundOff: 'Turn sound off',
  },
};

const demoText = {
  zh: [
    { title: '第 1 步：夜晚的森林', what: '这是一片夜晚的森林。空中飞着带数字的萤火虫，远处的灯笼写着目标数。', how: '用镜头按钮看全景、萤火虫或灯笼。点「完整演示」可以随时重看。' },
    { title: '第 2 步：画圈套萤火虫', what: '按住并拖动，画出一个圈。圈里面的萤火虫会被选中，身上的数字会加在一起。', how: '圈要围住萤火虫的身体，不要只擦过翅膀。' },
    { title: '第 3 步：加起来等于灯笼', what: '如果圈住的数字之和正好等于灯笼上的目标，光会飞进灯笼，森林亮一段。', how: '例如目标是 5，可以圈 2 和 3，或者圈一只 5。' },
    { title: '第 4 步：圈错了会标红', what: '和太大或太小，被圈住的萤火虫会闪红圈并摇头，提示这次的和与目标。', how: '看清提示后重新画圈。减法关要圈出应该放走的数。' },
    { title: '第 5 步：凑十更亮', what: '两只萤火虫正好凑成 10，比如 7 和 3，会变成更亮的小太阳。', how: '退出演示后，从第一关开始圈。后面还有萤火虫雨。' },
  ],
  en: [
    { title: 'Step 1: Night forest', what: 'This is a night forest. Numbered fireflies fly above the grass, and a lantern shows the target.', how: 'Use the camera buttons for overview, fireflies, or the lantern. Tap Guided demo to watch again.' },
    { title: 'Step 2: Draw a loop', what: 'Press and drag to draw a loop. Fireflies inside the loop are selected, and their numbers are added.', how: 'Surround the body, not just a wing.' },
    { title: 'Step 3: Match the lantern', what: 'If the caught numbers add up to the lantern target, light flies into the lantern and the forest brightens.', how: 'If the target is 5, loop 2 and 3, or loop a single 5.' },
    { title: 'Step 4: A wrong loop turns red', what: 'If the sum is too big or too small, caught fireflies flash a red ring and shake, and the sum is shown.', how: 'Read the hint and draw again. In the subtraction level, loop the number that should be let go.' },
    { title: 'Step 5: Make ten shines', what: 'Two fireflies that make 10, such as 7 and 3, become a brighter little sun.', how: 'Leave the demo and start from level 1. Firefly rain comes later.' },
  ],
};

const LEVELS = [
  { type: 'add', target: 5, lights: 2, nums: [1, 2, 3, 4, 1, 2, 5] },
  { type: 'add', target: 10, lights: 2, nums: [6, 4, 8, 2, 5, 5, 1, 9] },
  { type: 'add', target: 10, lights: 3, nums: [7, 3, 6, 2, 4, 8, 1, 5], magic: true },
  { type: 'add', target: 12, lights: 3, nums: [9, 3, 7, 5, 8, 4, 6, 6, 2] },
  { type: 'sub', start: 12, result: 8, lights: 3, nums: [4, 3, 5, 2, 7, 1, 6, 8] },
  { type: 'add', target: 20, lights: 3, nums: [9, 8, 7, 6, 5, 4, 3, 2, 1, 9] },
  { type: 'add', target: 10, lights: 4, nums: [7, 3, 6, 4, 8, 2, 9, 1, 5, 5] },
  { type: 'rain', target: 10, need: 4, seconds: 32, lights: 4, nums: [7, 3, 6, 4, 8, 2, 9, 1, 5, 5, 1, 2] },
];

let lang = 'zh';
try { lang = localStorage.getItem('kidslab.lang') || (navigator.language?.startsWith('zh') ? 'zh' : 'en'); } catch {}
if (!I18N[lang]) lang = 'zh';
let theme = 'light';
try { theme = localStorage.getItem('kidslab.theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); } catch {}
const t = (key) => I18N[lang][key] ?? I18N.zh[key] ?? key;

const SOUND_KEY = 'kidslab.sound.muted';
const sound = {
  muted: false, ctx: null,
  load() { try { this.muted = ['true', '1'].includes(localStorage.getItem(SOUND_KEY)); } catch {} },
  setMuted(v) { this.muted = v; try { localStorage.setItem(SOUND_KEY, v ? '1' : '0'); } catch {} },
  tone(freq, dur = 0.12, type = 'sine', gain = 0.1, delay = 0) {
    if (this.muted) return;
    try {
      this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (this.ctx.state === 'suspended') this.ctx.resume();
      const t0 = this.ctx.currentTime + delay;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(gain, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      o.connect(g).connect(this.ctx.destination);
      o.start(t0); o.stop(t0 + dur + 0.03);
    } catch {}
  },
};
sound.load();

const state = {
  level: 0, running: false, progress: 0, stars: 3, startedAt: 0, message: '', magicSeen: false,
  flies: [], lasso: [], drawing: false, missUntil: 0, demoLasso: [],
};
const demo = { active: false, step: 0, saved: null };

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false }); }
catch { if (nogl) nogl.hidden = false; }
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
const controls = renderer ? new OrbitControls(camera, canvas) : null;
if (controls) {
  controls.enableDamping = true;
  controls.enableRotate = false;
  controls.enablePan = false;
  controls.enableZoom = true;
  controls.maxPolarAngle = Math.PI * 0.46;
  controls.minDistance = 6;
  controls.maxDistance = 26;
}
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

const flyRoot = new THREE.Group();
const lassoRoot = new THREE.Group();
const forestRoot = new THREE.Group();
scene.add(flyRoot, lassoRoot, forestRoot);
let lanternLabel;
let lanternGlow;
const treeLights = [];

function labelSprite(text, opts = {}) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 256, 128);
  if (opts.bg) {
    g.fillStyle = opts.bg;
    g.beginPath();
    g.roundRect(18, 16, 220, 96, 28);
    g.fill();
  }
  g.font = '800 ' + (opts.size || 78) + 'px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (!opts.bg) {
    g.lineWidth = 10;
    g.strokeStyle = 'rgba(6, 18, 12, 0.85)';
    g.strokeText(String(text), 128, 68);
  }
  g.fillStyle = opts.color || '#fff6c8';
  g.fillText(String(text), 128, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(opts.w || 0.9, opts.h || 0.45, 1);
  sp.renderOrder = 5;
  return sp;
}

function buildWorld() {
  scene.background = new THREE.Color(theme === 'dark' ? 0x07101c : 0x102038);
  scene.fog = new THREE.Fog(scene.background, 18, 42);
  scene.add(new THREE.HemisphereLight(0x9eb6ff, 0x1a2a18, 0.85));
  const moon = new THREE.DirectionalLight(0xdde7ff, 0.7);
  moon.position.set(-4, 10, 6);
  scene.add(moon);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(14, 48), new THREE.MeshStandardMaterial({ color: 0x1d3a28, roughness: 0.9 }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  const meadow = new THREE.Mesh(new THREE.CircleGeometry(6.4, 40), new THREE.MeshStandardMaterial({ color: 0x2f5a38, roughness: 0.85 }));
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.y = 0.02;
  scene.add(meadow);

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = 8.2 + (i % 3) * 0.6;
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.3, 8), new THREE.MeshStandardMaterial({ color: 0x4a3424, roughness: 0.8 }));
    trunk.position.y = 0.65;
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.2, 8), new THREE.MeshStandardMaterial({ color: 0x163824, roughness: 0.7 }));
    crown.position.y = 2.1;
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffc44d, emissiveIntensity: 0.05 }));
    glow.position.set(0.35, 1.5, 0.2);
    tree.add(trunk, crown, glow);
    tree.position.set(Math.cos(a) * r, 0, Math.sin(a) * r - 0.4);
    forestRoot.add(tree);
    treeLights.push(glow);
  }

  const lantern = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.4, 8), new THREE.MeshStandardMaterial({ color: 0x6b4630 }));
  post.position.y = 1.2;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.9, 16), new THREE.MeshStandardMaterial({ color: 0xffb347, emissive: 0xff8a1a, emissiveIntensity: 0.55, roughness: 0.4 }));
  body.position.y = 2.55;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.38, 16), new THREE.MeshStandardMaterial({ color: 0x8a3b1e, roughness: 0.5 }));
  cap.position.y = 3.15;
  lanternGlow = new THREE.PointLight(0xffc56a, 2.2, 10);
  lanternGlow.position.y = 2.6;
  lantern.add(post, body, cap, lanternGlow);
  lantern.position.set(0, 0, -4.3);
  scene.add(lantern);
  lanternLabel = labelSprite('5', { bg: 'rgba(80,32,8,0.15)', color: '#3a1c04', size: 72, w: 1.15, h: 0.58 });
  lanternLabel.position.set(0, 2.58, -3.55);
  scene.add(lanternLabel);

  const stars = new THREE.BufferGeometry();
  const pts = [];
  for (let i = 0; i < 80; i++) pts.push((Math.random() - 0.5) * 40, 6 + Math.random() * 10, -8 - Math.random() * 16);
  stars.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  scene.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: 0xfff4cc, size: 0.08 })));
}

function makeFirefly(n, i, total) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), new THREE.MeshStandardMaterial({ color: 0x6b4a22, roughness: 0.4, emissive: 0x3a2408, emissiveIntensity: 0.35 }));
  body.scale.set(1, 0.85, 1.25);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), new THREE.MeshStandardMaterial({ color: 0xfff1a0, emissive: 0xffd24a, emissiveIntensity: 1.1, roughness: 0.3 }));
  belly.position.set(0, -0.02, -0.22);
  belly.scale.set(1, 0.8, 1.1);
  const wingMat = new THREE.MeshStandardMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.45, roughness: 0.2, side: THREE.DoubleSide });
  const wingL = new THREE.Mesh(new THREE.CircleGeometry(0.22, 10), wingMat);
  const wingR = wingL.clone();
  wingL.position.set(-0.28, 0.12, 0.02);
  wingR.position.set(0.28, 0.12, 0.02);
  wingL.rotation.y = 0.6;
  wingR.rotation.y = -0.6;
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xfffdf6 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), eyeMat);
  const eyeR = eyeL.clone();
  eyeL.position.set(-0.08, 0.08, 0.26);
  eyeR.position.set(0.08, 0.08, 0.26);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.035, 8, 24), new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.15;
  const num = labelSprite(n, { color: '#fff8d0', size: 84, w: 0.72, h: 0.4 });
  num.position.y = 0.46; num.position.z = 0.18;
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x1a1208 });
  const pupilL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), pupilMat);
  const pupilR = pupilL.clone();
  pupilL.position.set(-0.08, 0.08, 0.32);
  pupilR.position.set(0.08, 0.08, 0.32);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.014, 6, 12, Math.PI), new THREE.MeshStandardMaterial({ color: 0x3a2208 }));
  smile.position.set(0, -0.02, 0.3);
  smile.rotation.z = Math.PI;
  g.add(body, belly, wingL, wingR, eyeL, eyeR, pupilL, pupilR, smile, ring, num);
  const portrait = camera.aspect < 0.85;
  const cols = portrait ? 3 : Math.ceil(Math.sqrt(total));
  const rows = Math.ceil(total / cols);
  const col = i % cols;
  const row = Math.floor(i / cols);
  const x = (col - (cols - 1) / 2) * (portrait ? 1.55 : 2.15);
  const z = (row - (rows - 1) / 2) * (portrait ? 1.7 : 2.15) + (portrait ? 1.1 : 1.1);
  g.position.set(x, 1.15, z);
  g.userData = { n, i, base: g.position.clone(), phase: i * 0.7, ring, belly, wingL, wingR, num, miss: 0, gone: false, home: { x, z } };
  return g;
}

function currentLevel() { return LEVELS[state.level]; }
function levelName() { return t('levels')[state.level]; }

function layoutFlies() {
  const total = state.flies.length;
  const portrait = camera.aspect < 0.85;
  const cols = portrait ? 3 : Math.ceil(Math.sqrt(total || 1));
  state.flies.forEach((fly, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const rows = Math.ceil(total / cols);
    const x = (col - (cols - 1) / 2) * (portrait ? 1.55 : 2.2) + (portrait ? 0.18 : 0);
    const zStep = portrait ? (rows > 3 ? 2.15 : 2.15) : 2.35;
    const z = (row - (rows - 1) / 2) * zStep + (portrait ? (demo.active ? -0.7 : 1.15) : -1.15);
    fly.position.set(x, 1.15, z);
    fly.userData.base.set(x, 1.15, z);
    fly.scale.setScalar(portrait ? 1.38 : 1.4);
  });
}

function spawnFlies() {
  flyRoot.clear();
  const nums = currentLevel().nums;
  state.flies = nums.map((n, i) => {
    const fly = makeFirefly(n, i, nums.length);
    fly.scale.setScalar(camera.aspect < 0.85 ? 1.15 : 1.35);
    flyRoot.add(fly);
    return fly;
  });
  layoutFlies();
}

function resetLevel() {
  state.running = false;
  state.progress = 0;
  state.stars = 3;
  state.startedAt = performance.now();
  state.message = t('tip0');
  state.lasso = [];
  state.demoLasso = [];
  state.missUntil = 0;
  $('#completeModal').hidden = true;
  $('#nextBtn').hidden = true;
  spawnFlies();
  render();
}

function startGame() {
  state.running = true;
  state.startedAt = performance.now();
  state.message = t('startTip');
  render();
}

function setLanternText() {
  const lv = currentLevel();
  let text = String(lv.target);
  if (lv.type === 'sub') text = lv.start + '−?=' + lv.result;
  if (lv.type === 'rain') text = lv.target + ' × ' + state.progress + '/' + lv.need;
  const parent = lanternLabel.parent;
  scene.remove(lanternLabel);
  lanternLabel.material.map.dispose();
  lanternLabel = labelSprite(text, { color: '#3a1c04', size: text.length > 3 ? 52 : 72, w: text.length > 3 ? 1.7 : 1.15, h: 0.58 });
  lanternLabel.position.set(0, 2.58, -3.55);
  scene.add(lanternLabel);
  void parent;
}

function renderNav() {
  const nav = $('#missionNav');
  nav.innerHTML = '';
  LEVELS.forEach((_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chapter-btn' + (i === state.level ? ' is-active' : '');
    b.textContent = String(i + 1).padStart(2, '0');
    b.addEventListener('click', () => {
      if (demo.active) return;
      state.level = i;
      resetLevel();
    });
    nav.appendChild(b);
  });
}

function render() {
  const lv = currentLevel();
  $('#levelText').textContent = (state.level + 1) + '/8';
  const max = lv.type === 'rain' ? lv.need : lv.lights;
  $('#lightText').textContent = Math.round(Math.min(1, state.progress / max) * 100) + '%';
  if (lv.type === 'rain' && state.running) $('#timeText').textContent = t('seconds')(Math.max(0, lv.seconds - Math.floor((performance.now() - state.startedAt) / 1000)));
  else $('#timeText').textContent = t('infinite');
  if (lv.type === 'sub') { $('#targetText').textContent = lv.start + '−?=' + lv.result; $('#modeText').textContent = t('modeSub'); }
  else if (lv.type === 'rain') { $('#targetText').textContent = lv.target + ' × ' + state.progress + '/' + lv.need; $('#modeText').textContent = t('modeRain'); }
  else { $('#targetText').textContent = String(lv.target); $('#modeText').textContent = t('modeAdd'); }
  $('#missionKicker').textContent = levelName();
  $('#missionNumber').textContent = 'F-' + String(state.level + 1).padStart(2, '0');
  $('#status').textContent = state.message || t('tip0');
  $('#lessonText').textContent = t('lesson');
  document.querySelectorAll('[data-t]').forEach((n) => {
    const v = I18N[lang][n.dataset.t];
    if (typeof v === 'string') n.textContent = v;
  });
  $('#soundBtn').textContent = sound.muted ? '🔇' : '🔊';
  $('#themeBtn').textContent = theme === 'light' ? '🌙' : '☀️';
  $('#stage')?.setAttribute('aria-label', t('ariaStage'));
  $('#soundBtn')?.setAttribute('aria-label', sound.muted ? t('ariaSoundOn') : t('ariaSoundOff'));
  $('#themeBtn')?.setAttribute('aria-label', t('ariaTheme'));
  document.querySelector('.hud-strip')?.setAttribute('aria-label', t('ariaHud'));
  $('#camPresets')?.setAttribute('aria-label', t('ariaCam'));
  $('#sidePanel')?.setAttribute('aria-label', t('ariaPanel'));
  $('#panelCloseBtn')?.setAttribute('aria-label', t('ariaPanelClose'));
  $('#missionNav')?.setAttribute('aria-label', t('ariaLevels'));
  $('#demoCard')?.setAttribute('aria-label', t('ariaDemo'));
  $('#demoCloseBtn')?.setAttribute('aria-label', t('ariaDemoClose'));
  if ($('#completeModal')?.hidden) {
    $('#completeTitle').textContent = t('winTitle');
    $('#winDesc').textContent = t('winDesc')(levelName(), state.stars);
  }
  $('#langBtn').textContent = lang === 'zh' ? 'EN' : '中';
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = t('doc');
  setLanternText();
  renderNav();
  const lit = Math.min(1, state.progress / max);
  treeLights.forEach((g, i) => { g.material.emissiveIntensity = 0.05 + lit * (0.6 + (i % 3) * 0.2); });
  if (lanternGlow) lanternGlow.intensity = 1.6 + lit * 2.4;
}

function drawLasso(points, color) {
  lassoRoot.clear();
  if (points.length < 2) return;
  const closed = points.slice();
  const a = closed[0], b = closed[closed.length - 1];
  if (Math.hypot(a.x - b.x, a.z - b.z) > 0.05) closed.push({ x: a.x, z: a.z });
  const pts = closed.map((p) => new THREE.Vector3(p.x, 0.95, p.z));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, Math.max(24, pts.length * 2), 0.055, 6, false),
    new THREE.MeshBasicMaterial({ color })
  );
  lassoRoot.add(tube);
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
function groundPoint(e) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = new THREE.Vector3();
  raycaster.ray.intersectPlane(groundPlane, hit);
  return hit ? { x: hit.x, z: hit.z } : null;
}

canvas.addEventListener('pointerdown', (e) => {
  if (demo.active || !renderer) return;
  if (!state.running) startGame();
  const p = groundPoint(e);
  if (!p) return;
  canvas.setPointerCapture(e.pointerId);
  state.drawing = true;
  state.lasso = [p];
});
canvas.addEventListener('pointermove', (e) => {
  if (!state.drawing) return;
  const p = groundPoint(e);
  if (!p) return;
  const last = state.lasso[state.lasso.length - 1];
  if (!last || Math.hypot(p.x - last.x, p.z - last.z) > 0.08) state.lasso.push(p);
  drawLasso(state.lasso, 0xffe08a);
});
['pointerup', 'pointercancel'].forEach((ev) => canvas.addEventListener(ev, () => {
  if (!state.drawing) return;
  state.drawing = false;
  judgeLasso(state.lasso);
  state.lasso = [];
  drawLasso([], 0xffe08a);
}));

function judgeLasso(poly) {
  if (!poly || poly.length < 8) return;
  const chosen = state.flies.filter((f) => !f.userData.gone && pointInPoly({ x: f.position.x, z: f.position.z }, poly));
  const nums = chosen.map((f) => f.userData.n);
  const target = neededSum(currentLevel());
  const result = judgeCatch(nums, target);
  const lv = currentLevel();
  if (result.ok) {
    chosen.forEach((f) => { f.userData.gone = true; f.visible = false; });
    state.progress += 1;
    state.message = result.makeTen ? (nums.slice().sort((a, b) => b - a).join('+') === '7+3' && !state.magicSeen ? (state.magicSeen = true, t('makeTen')) : t('makeTenAny')) : t('success')(result.sum);
    if (result.makeTen) [392, 494, 587, 784].forEach((f, i) => sound.tone(f, 0.16, 'sine', 0.12, i * 0.045));
    else [523, 659, 784].forEach((f, i) => sound.tone(f, 0.14, 'sine', 0.1, i * 0.05));
    if (lv.type === 'rain') {
      chosen.forEach((f) => {
        f.userData.gone = false;
        f.visible = true;
        f.userData.n = lv.nums[(Math.random() * lv.nums.length) | 0];
        const num = labelSprite(f.userData.n, { color: '#fff8d0', size: 84, w: 0.72, h: 0.4 });
        num.position.y = 0.46; num.position.z = 0.18;
        num.position.y = 0.46; num.position.z = 0.18;
        f.remove(f.userData.num);
        f.userData.num = num;
        f.add(num);
      });
    } else {
      setTimeout(() => {
        state.flies = state.flies.filter((f) => f.visible);
      }, 200);
    }
    const need = lv.type === 'rain' ? lv.need : lv.lights;
    if (state.progress >= need) setTimeout(completeLevel, 700);
    else if (lv.type === 'rain') state.message = t('rainNeed')(need - state.progress);
  } else {
    chosen.forEach((f) => { f.userData.miss = 1; });
    state.missUntil = performance.now() + 1400;
    state.stars = Math.max(1, state.stars - 1);
    state.message = lv.type === 'sub' ? t('subMiss')(result.sum, target) : lv.type === 'rain' ? t('rainMiss')(result.sum, target) : t('miss')(result.sum, target);
    sound.tone(220, 0.12, 'triangle', 0.08);
    sound.tone(196, 0.12, 'triangle', 0.08, 0.08);
  }
  render();
}

function completeLevel() {
  state.running = false;
  const last = state.level === LEVELS.length - 1;
  $('#completeModal').hidden = false;
  $('#winEmoji').textContent = last ? '🌌' : '🌟';
  $('#completeTitle').textContent = last ? t('allTitle') : t('winTitle');
  $('#winDesc').textContent = last ? t('allDesc') : t('winDesc')(levelName(), state.stars);
  $('#nextBtn').hidden = last;
  render();
}

function snapshot() {
  return { level: state.level, running: state.running, progress: state.progress, stars: state.stars, message: state.message, modal: $('#completeModal').hidden };
}
function restore(saved) {
  if (!saved) return;
  state.level = saved.level;
  state.progress = saved.progress;
  state.stars = saved.stars;
  state.message = saved.message;
  state.running = saved.running;
  $('#completeModal').hidden = saved.modal;
  spawnFlies();
  render();
}

function loopAround(flies) {
  if (!flies.length) return [];
  const xs = flies.map((f) => f.position.x);
  const zs = flies.map((f) => f.position.z);
  const minX = Math.min(...xs) - 0.82, maxX = Math.max(...xs) + 0.82;
  const minZ = Math.min(...zs) - 0.55, maxZ = Math.max(...zs) + 0.42;
  const pts = [];
  for (let i = 0; i <= 10; i++) pts.push({ x: minX + (maxX - minX) * i / 10, z: minZ });
  for (let i = 1; i <= 8; i++) pts.push({ x: maxX, z: minZ + (maxZ - minZ) * i / 8 });
  for (let i = 1; i <= 10; i++) pts.push({ x: maxX - (maxX - minX) * i / 10, z: maxZ });
  for (let i = 1; i <= 8; i++) pts.push({ x: minX, z: maxZ - (maxZ - minZ) * i / 8 });
  return pts;
}

function applyDemoStep(i) {
  demo.step = i;
  state.level = i >= 4 ? 2 : 0;
  resetLevel();
  state.running = true;
  const alive = state.flies.filter((f) => !f.userData.gone);
  if (i === 1) {
    state.demoLasso = loopAround(alive.slice(0, 2));
    drawLasso(state.demoLasso, 0xffe08a);
  } else if (i === 2) {
    const pair = alive.filter((f) => [2, 3].includes(f.userData.n)).slice(0, 2);
    state.demoLasso = loopAround(pair.length ? pair : alive.slice(0, 2));
    drawLasso(state.demoLasso, 0x8dffb0);
    state.message = t('success')(5);
  } else if (i === 3) {
    const bad = alive.slice(0, 3);
    bad.forEach((f) => { f.userData.miss = 1; });
    state.missUntil = performance.now() + 60000;
    state.demoLasso = loopAround(bad);
    drawLasso(state.demoLasso, 0xff3b30);
    const sum = bad.reduce((s, f) => s + f.userData.n, 0);
    state.message = t('miss')(sum, 5);
  } else if (i === 4) {
    state.level = 2;
    spawnFlies();
    const pair = state.flies.filter((f) => f.userData.n === 7 || f.userData.n === 3);
    state.demoLasso = loopAround(pair);
    drawLasso(state.demoLasso, 0xffe08a);
    state.message = t('makeTen');
  } else {
    drawLasso([], 0);
  }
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
  $('#completeModal').hidden = true;
  applyDemoStep(0);
}
function stopDemo() {
  demo.active = false;
  $('#demoCard').hidden = true;
  state.missUntil = 0;
  drawLasso([], 0);
  restore(demo.saved);
}

function isPortrait() { return camera.aspect < 0.85; }
function setCameraPreset(name) {
  const portrait = isPortrait();
  const presets = portrait ? {
    hero: { pos: [0, 12.2, 12.4], look: [0, 1.2, -1.0] },
    flies: { pos: [0, 8.2, 7.4], look: [0, 0.8, 0.3] },
    lantern: { pos: [0, 5.2, 1.2], look: [0, 2.2, -4.2] },
    top: { pos: [0, 16, 0.4], look: [0, 0, 0] },
  } : {
    hero: { pos: [-0.3, 7.6, 10.6], look: [1.55, 0.4, 0.2] },
    flies: { pos: [-0.2, 6.4, 7.6], look: [1.4, 0.9, 0.2] },
    lantern: { pos: [0.2, 4.6, 1.6], look: [1.2, 2.2, -4.2] },
    top: { pos: [1.2, 15, 0.6], look: [1.2, 0, -0.2] },
  };
  const p = presets[name] || presets.hero;
  camera.position.set(...p.pos);
  if (controls) { controls.target.set(...p.look); controls.update(); }
  else camera.lookAt(...p.look);
  document.querySelectorAll('.cam-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.cam === name));
}

function resize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  if (renderer) {
    renderer.setPixelRatio(softwareGL ? 1 : Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  }
  layoutFlies();
  setCameraPreset(document.querySelector('.cam-btn.is-active')?.dataset.cam || 'hero');
}

function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  const time = now / 1000;
  const pulse = 0.45 + 0.55 * Math.sin(now / 120);
  state.flies.forEach((f) => {
    const u = f.userData;
    if (u.gone) return;
    f.position.y = 1.15 + Math.sin(time * 1.6 + u.phase) * 0.12;
    f.position.x = u.base.x + Math.sin(time * 0.7 + u.phase) * 0.12;
    f.position.z = u.base.z + Math.cos(time * 0.6 + u.phase) * 0.1;
    u.wingL.rotation.z = Math.sin(time * 14 + u.phase) * 0.5;
    u.wingR.rotation.z = -Math.sin(time * 14 + u.phase) * 0.5;
    const missing = u.miss && now < state.missUntil;
    u.ring.material.opacity = missing ? 0.75 + pulse * 0.25 : 0;
    u.ring.scale.setScalar(missing ? 1 + pulse * 0.25 : 1);
    u.belly.material.emissiveIntensity = missing ? 0.2 : 1.05;
    if (missing) f.rotation.z = Math.sin(now / 40) * 0.25;
    else { f.rotation.z = 0; if (u.miss && now >= state.missUntil) u.miss = 0; }
  });
  controls?.update();
  renderer.render(scene, camera);
}

$('#startBtn').addEventListener('click', startGame);
$('#retryBtn').addEventListener('click', resetLevel);
$('#nextBtn').addEventListener('click', () => { state.level = Math.min(LEVELS.length - 1, state.level + 1); resetLevel(); startGame(); });
$('#againBtn').addEventListener('click', () => { state.level = 0; resetLevel(); });
$('#demoBtn').addEventListener('click', () => { if (demo.active) stopDemo(); else startDemo(); });
$('#demoCloseBtn').addEventListener('click', stopDemo);
$('#demoPrevBtn').addEventListener('click', () => { if (demo.step > 0) applyDemoStep(demo.step - 1); });
$('#demoNextBtn').addEventListener('click', () => { if (demo.step >= 4) stopDemo(); else applyDemoStep(demo.step + 1); });
$('#soundBtn').addEventListener('click', () => { sound.setMuted(!sound.muted); render(); });
function translateMessage(message, from, to) {
  if (!message || from === to) return message;
  const src = I18N[from];
  const dst = I18N[to];
  for (const key of Object.keys(src)) {
    if (typeof src[key] === 'string' && src[key] === message && typeof dst[key] === 'string') return dst[key];
  }
  for (let a = 0; a <= 40; a++) {
    for (let b = 0; b <= 40; b++) {
      for (const key of ['miss', 'subMiss', 'rainMiss']) {
        if (src[key](a, b) === message) return dst[key](a, b);
      }
    }
    if (src.success(a) === message) return dst.success(a);
    if (src.rainNeed(a) === message) return dst.rainNeed(a);
  }
  return message;
}

$('#langBtn').addEventListener('click', () => {
  const prev = lang;
  lang = lang === 'zh' ? 'en' : 'zh';
  try { localStorage.setItem('kidslab.lang', lang); } catch {}
  state.message = translateMessage(state.message, prev, lang);
  if (demo.active) applyDemoStep(demo.step); else render();
});
$('#themeBtn').addEventListener('click', () => {
  theme = theme === 'light' ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('kidslab.theme', theme); } catch {}
  scene.background = new THREE.Color(theme === 'dark' ? 0x07101c : 0x102038);
  render();
});
$('#panelToggleBtn').addEventListener('click', () => {
  const open = $('#sidePanel').classList.toggle('is-open');
  $('#panelToggleBtn').setAttribute('aria-expanded', String(open));
});
$('#panelCloseBtn')?.addEventListener('click', () => {
  $('#sidePanel').classList.remove('is-open');
  $('#panelToggleBtn').setAttribute('aria-expanded', 'false');
});
document.querySelectorAll('.cam-btn').forEach((b) => b.addEventListener('click', () => setCameraPreset(b.dataset.cam)));
window.addEventListener('resize', resize);

if (renderer) buildWorld();
resetLevel();
resize();
requestAnimationFrame(frame);

window.__FIREFLIES__ = {
  getState: () => ({
    level: state.level, progress: state.progress, running: state.running, demo: demo.active, message: state.message,
    flies: state.flies.filter((f) => !f.userData.gone).map((f) => ({ n: f.userData.n, x: f.position.x, z: f.position.z, miss: !!f.userData.miss && performance.now() < state.missUntil })),
  }),
  catchNumbers(nums) {
    const poly = loopAround(state.flies.filter((f) => nums.includes(f.userData.n) && !f.userData.gone).slice(0, nums.length));
    // Build a loop around the specific flies matching requested numbers in order of appearance.
    const picked = [];
    nums.forEach((n) => {
      const f = state.flies.find((fly) => !fly.userData.gone && fly.userData.n === n && !picked.includes(fly));
      if (f) picked.push(f);
    });
    judgeLasso(loopAround(picked));
    return window.__FIREFLIES__.getState();
  },
  project(x, z) {
    const v = new THREE.Vector3(x, 1.15, z).project(camera);
    return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight };
  },
};
