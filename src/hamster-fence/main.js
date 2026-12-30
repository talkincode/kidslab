import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { metrics, isSuccess } from './model.mjs';

const $ = (s) => document.querySelector(s);
const canvas = $('#stage');
const nogl = $('#nogl');

const I18N = {
  zh: {
    doc: '仓鼠围栏 · KidsLab', back: '返回平台', title: '仓鼠围栏', guidedDemo: '完整演示', controls: '围栏台', workbench: '围栏台',
    level: '关卡', used: '已用', area: '面积', open: '开园！', retry: '重来本关', next: '下一关', again: '再玩一次',
    widthMinus: '宽 −', widthPlus: '宽 +', heightMinus: '高 −', heightPlus: '高 +',
    camHero: '全景', camFence: '围栏', camHamsters: '仓鼠', camTop: '俯瞰',
    camHint: '拖动金色手柄改变长和宽 · 周长用完且面积达标才能开园',
    demoWhatTag: '这是什么', demoHowTag: '怎么玩', demoPrev: '上一步', demoNext: '下一步', demoFinish: '完成演示',
    names: ['新手菜园', '同周长大不同', '正方形秘密', '瘦长挤挤巷', '靠墙派对', '大草坪设计', 'L 形转角乐园', '省栅栏大师'],
    goals: { normal: (b, g) => '用 ' + b + 'm 栅栏，面积至少 ' + g + ' 格', wall: (b, g) => '上边有现成墙，只围三边：' + b + 'm 至少 ' + g + ' 格', l: (b, g) => '两个长方形拼 L 形：' + b + 'm 至少 ' + g + ' 格', reverse: (a, p) => '面积固定 ' + a + ' 格，栅栏不超过 ' + p + 'm' },
    formulaNormal: (w, h) => '周长 = 2×(' + w + '+' + h + ') = ' + (2 * (w + h)) + 'm；面积 = ' + w + '×' + h + ' = ' + (w * h) + '㎡',
    formulaWall: (w, h, p) => '靠墙只围三边：' + w + '+2×' + h + ' = ' + p + 'm；面积 = ' + w + '×' + h + ' = ' + (w * h) + '㎡',
    formulaL: (a, p) => 'L 形组合：数外边栅栏 = ' + p + 'm；高亮草地 = ' + a + '㎡',
    formulaReverse: (w, h, p, a) => '面积 = ' + w + '×' + h + ' = ' + a + '㎡；要用更少栅栏：' + p + 'm',
    tooShort: (u, b) => '才用了 ' + u + 'm，还剩栅栏没装呢！',
    tooLong: (u, b) => '用了 ' + u + 'm，超过 ' + b + 'm 啦。',
    notHappy: (a, g) => '面积 ' + a + ' 格，幸福目标是 ' + g + ' 格。试试更接近正方形？',
    reverseBad: (a, need, p, goal) => '现在面积 ' + a + '/' + need + ' 格、栅栏 ' + p + 'm。目标：面积刚好且不超过 ' + goal + 'm。',
    wallMagic: '靠墙魔法！同样 16m，围出更大的草地。',
    success: (name, a, p) => name + ' 开园！' + p + 'm 栅栏围出 ' + a + ' 格草地。',
    allTitle: '仓鼠建筑师毕业！', allDesc: '你分清了周长和面积，还发现接近正方形、靠墙、L 形都能改变结果。',
    ariaStage: '仓鼠草地围栏', ariaSoundOff: '关闭声音', ariaSoundOn: '开启声音', ariaTheme: '切换主题', ariaHud: '围栏读数', ariaCam: '镜头预设', ariaPanel: '围栏台', ariaPanelClose: '收起围栏台', ariaLevels: '关卡', ariaDemo: '引导演示', ariaDemoClose: '关闭演示',
    winTitle: '仓鼠开园啦！', winDesc: (stars) => '幸福度 ' + stars + ' 星，仓鼠开始打滚撒花。',
    soundOn: '打开声音', soundOff: '关闭声音',
  },
  en: {
    doc: 'Hamster Fence · KidsLab', back: 'Back to platform', title: 'Hamster Fence', guidedDemo: 'Guided demo', controls: 'Fence desk', workbench: 'Fence desk',
    level: 'Level', used: 'Used', area: 'Area', open: 'Open park!', retry: 'Retry level', next: 'Next level', again: 'Play again',
    widthMinus: 'Width −', widthPlus: 'Width +', heightMinus: 'Height −', heightPlus: 'Height +',
    camHero: 'Overview', camFence: 'Fence', camHamsters: 'Hamsters', camTop: 'Top',
    camHint: 'Drag the gold handle to change length and width · use the fence and reach the area goal',
    demoWhatTag: 'What is this', demoHowTag: 'How to play', demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Finish demo',
    names: ['Starter Patch', 'Same Perimeter?', 'Square Secret', 'Skinny Squeeze', 'Wall Party', 'Big Lawn Design', 'L-Corner Park', 'Fence Saver'],
    goals: { normal: (b, g) => 'Use ' + b + 'm fence and make at least ' + g + ' squares', wall: (b, g) => 'A wall covers the top: ' + b + 'm fence, at least ' + g + ' squares', l: (b, g) => 'Join two rectangles into an L: ' + b + 'm fence, at least ' + g + ' squares', reverse: (a, p) => 'Fixed area ' + a + ' squares, use no more than ' + p + 'm fence' },
    formulaNormal: (w, h) => 'Perimeter = 2×(' + w + '+' + h + ') = ' + (2 * (w + h)) + 'm; area = ' + w + '×' + h + ' = ' + (w * h) + '㎡',
    formulaWall: (w, h, p) => 'Against a wall: ' + w + '+2×' + h + ' = ' + p + 'm; area = ' + w + '×' + h + ' = ' + (w * h) + '㎡',
    formulaL: (a, p) => 'L shape: count outside fence = ' + p + 'm; highlighted lawn = ' + a + '㎡',
    formulaReverse: (w, h, p, a) => 'Area = ' + w + '×' + h + ' = ' + a + '㎡; try less fence: ' + p + 'm',
    tooShort: (u, b) => 'Only ' + u + 'm used. More fence is left!',
    tooLong: (u, b) => u + 'm used, over ' + b + 'm.',
    notHappy: (a, g) => 'Area is ' + a + '; happiness goal is ' + g + '. Try closer to a square?',
    reverseBad: (a, need, p, goal) => 'Area ' + a + '/' + need + ', fence ' + p + 'm. Need exact area and at most ' + goal + 'm.',
    wallMagic: 'Wall magic! The same 16m fences a bigger lawn.',
    success: (name, a, p) => name + ' is open! ' + p + 'm of fence holds ' + a + ' squares.',
    allTitle: 'Hamster architect!', allDesc: 'You separated perimeter from area, and saw squares, walls, and L shapes change the result.',
    ariaStage: 'Hamster lawn fence', ariaSoundOff: 'Mute sound', ariaSoundOn: 'Unmute sound', ariaTheme: 'Toggle theme', ariaHud: 'Fence readings', ariaCam: 'Camera presets', ariaPanel: 'Fence desk', ariaPanelClose: 'Close fence desk', ariaLevels: 'Levels', ariaDemo: 'Guided demo', ariaDemoClose: 'Close demo',
    winTitle: 'The park is open!', winDesc: (stars) => 'Happiness ' + stars + ' stars. The hamsters start rolling.',
    soundOn: 'Turn sound on', soundOff: 'Turn sound off',
  },
};

const demoText = {
  zh: [
    { title: '第 1 步：仓鼠的草地', what: '这是一块格子草地。木栅栏围出仓鼠活动的范围，金色手柄可以改变长和宽。', how: '拖动手柄，或用右侧的宽、高按钮。' },
    { title: '第 2 步：周长是栅栏长度', what: '周长就是围一圈用掉的栅栏。长方形周长 = 2×(长+宽)。', how: '看右侧公式，已用米数会跟着变。' },
    { title: '第 3 步：面积是格子数', what: '面积是围起来的格子数。周长相同，越接近正方形，面积越大。', how: '把又细又长的围栏改得更方一些。' },
    { title: '第 4 步：开园失败会标红', what: '栅栏没用完、用超了，或面积不够，栅栏会闪红，仓鼠也不会开心。', how: '按提示调整后再点「开园」。' },
    { title: '第 5 步：靠墙和 L 形', what: '靠墙时墙那一边不用栅栏。L 形要数外轮廓，公共边不算周长。', how: '退出演示后从第一关开始围。' },
  ],
  en: [
    { title: 'Step 1: Hamster lawn', what: 'This is a grid lawn. Wooden fences mark the hamsters’ space, and a gold handle changes length and width.', how: 'Drag the handle, or use the width and height buttons.' },
    { title: 'Step 2: Perimeter is fence', what: 'Perimeter is the fence around the lawn. For a rectangle it is 2×(length+width).', how: 'Watch the formula and the used meters.' },
    { title: 'Step 3: Area is squares', what: 'Area counts the squares inside. With the same perimeter, a shape closer to a square has more area.', how: 'Make a skinny fence more square.' },
    { title: 'Step 4: A failed opening turns red', what: 'If fence is unused, over budget, or the area is too small, the fence flashes red.', how: 'Adjust, then tap Open park.' },
    { title: 'Step 5: Walls and L shapes', what: 'Against a wall, that side needs no fence. An L counts only the outer edges.', how: 'Leave the demo and start from level 1.' },
  ],
};

const LEVELS = [
  { kind: 'normal', budget: 14, goal: 12, start: { w: 3, h: 4 } },
  { kind: 'normal', budget: 16, goal: 15, start: { w: 1, h: 7 } },
  { kind: 'normal', budget: 16, goal: 16, start: { w: 2, h: 6 } },
  { kind: 'normal', budget: 20, goal: 24, start: { w: 1, h: 9 } },
  { kind: 'wall', budget: 16, goal: 32, start: { w: 6, h: 5 }, magic: true },
  { kind: 'normal', budget: 24, goal: 35, start: { w: 2, h: 10 } },
  { kind: 'l', budget: 22, goal: 25, start: { w: 3, h: 3, ew: 2, eh: 2 } },
  { kind: 'reverse', area: 24, goalPerimeter: 20, start: { w: 3, h: 8 } },
];

let lang = 'zh';
try { lang = localStorage.getItem('kidslab.lang') || (navigator.language?.startsWith('zh') ? 'zh' : 'en'); } catch {}
if (!I18N[lang]) lang = 'zh';
let theme = 'light';
try { theme = localStorage.getItem('kidslab.theme') || 'light'; } catch {}
const t = (k) => I18N[lang][k] ?? I18N.zh[k] ?? k;

const sound = {
  muted: false, ctx: null,
  load() { try { this.muted = ['true', '1'].includes(localStorage.getItem('kidslab.sound.muted')); } catch {} },
  setMuted(v) { this.muted = v; try { localStorage.setItem('kidslab.sound.muted', v ? '1' : '0'); } catch {} },
  tone(freq, dur = 0.1, delay = 0) {
    if (this.muted) return;
    try {
      this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)();
      const t0 = this.ctx.currentTime + delay;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.08, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      o.connect(g).connect(this.ctx.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    } catch {}
  },
};
sound.load();

const state = { level: 0, shape: { w: 3, h: 4, ew: 2, eh: 2 }, message: '', opened: false, stars: 1, badUntil: 0, drag: null };
const demo = { active: false, step: 0, saved: null };

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); }
catch { if (nogl) nogl.hidden = false; }
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
const controls = renderer ? new OrbitControls(camera, canvas) : null;
if (controls) {
  controls.enableDamping = true;
  controls.enableRotate = false;
  controls.enablePan = false;
  controls.maxPolarAngle = Math.PI * 0.46;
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

const yard = new THREE.Group();
scene.add(yard);
const hamsters = [];
let handleMain;
let handleElbow;
const fenceMats = [];
const CELL = 0.72;

function currentLevel() { return LEVELS[state.level]; }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function labelSprite(text, color = '#3b2a12') {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(255,248,230,0.92)';
  g.beginPath(); g.roundRect(8, 10, 240, 76, 18); g.fill();
  g.fillStyle = color;
  g.font = '800 42px sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 128, 50);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(1.3, 0.48, 1);
  sp.renderOrder = 4;
  return sp;
}

function makeHamster() {
  const g = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ color: 0xe0a15a, roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), fur);
  body.scale.set(1, 0.85, 1.15);
  body.position.y = 0.24;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), fur);
  head.position.set(0, 0.42, 0.2);
  const earMat = new THREE.MeshStandardMaterial({ color: 0xf0b7a0 });
  const earL = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), earMat);
  const earR = earL.clone();
  earL.position.set(-0.12, 0.58, 0.16);
  earR.position.set(0.12, 0.58, 0.16);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x24180e });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), eyeMat);
  const eyeR = eyeL.clone();
  eyeL.position.set(-0.07, 0.45, 0.37);
  eyeR.position.set(0.07, 0.45, 0.37);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshStandardMaterial({ color: 0xc45c6a }));
  nose.position.set(0, 0.38, 0.4);
  g.add(body, head, earL, earR, eyeL, eyeR, nose);
  return g;
}

function buildWorld() {
  scene.background = new THREE.Color(0x8ec8e8);
  scene.add(new THREE.HemisphereLight(0xfff4dc, 0x4d7a3a, 1.05));
  const sun = new THREE.DirectionalLight(0xfff1cc, 1.15);
  sun.position.set(5, 10, 6);
  scene.add(sun);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(16, 40), new THREE.MeshStandardMaterial({ color: 0x6aa84f, roughness: 0.9 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.04;
  scene.add(ground);
  for (let i = 0; i < 5; i++) {
    const h = makeHamster();
    scene.add(h);
    hamsters.push(h);
  }
  handleMain = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), new THREE.MeshStandardMaterial({ color: 0xf2c14e, emissive: 0x8a5a00, emissiveIntensity: 0.35, roughness: 0.35 }));
  handleElbow = handleMain.clone();
  scene.add(handleMain, handleElbow);
}

function clearYard() {
  while (yard.children.length) {
    const c = yard.children.pop();
    c.traverse?.((o) => { o.geometry?.dispose?.(); });
  }
  fenceMats.length = 0;
}

function addFence(x1, z1, x2, z2, wall) {
  const dx = x2 - x1, dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const mat = wall
    ? new THREE.MeshStandardMaterial({ color: 0x8d6a4a, roughness: 0.7 })
    : new THREE.MeshStandardMaterial({ color: 0xc9843a, roughness: 0.55 });
  if (!wall) fenceMats.push(mat);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(len, wall ? 0.7 : 0.12, wall ? 0.16 : 0.08), mat);
  rail.position.set((x1 + x2) / 2, wall ? 0.45 : 0.42, (z1 + z2) / 2);
  rail.rotation.y = Math.atan2(dx, dz) + Math.PI / 2;
  yard.add(rail);
  if (!wall) {
    const rail2 = rail.clone();
    rail2.position.y = 0.22;
    yard.add(rail2);
  }
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, wall ? 0.9 : 0.62, 8), mat);
  post.position.set(x1, wall ? 0.45 : 0.31, z1);
  yard.add(post);
}

function rebuild() {
  clearYard();
  const lv = currentLevel();
  const m = metrics(lv, state.shape);
  const cells = m.cells;
  const grass = new THREE.MeshStandardMaterial({ color: 0x8fd15a, roughness: 0.75 });
  const grass2 = new THREE.MeshStandardMaterial({ color: 0x79c24a, roughness: 0.75 });
  cells.forEach((key) => {
    const [x, y] = key.split(',').map(Number);
    const tile = new THREE.Mesh(new THREE.BoxGeometry(CELL * 0.96, 0.08, CELL * 0.96), (x + y) % 2 ? grass : grass2);
    tile.position.set((x + 0.5) * CELL, 0.04, (y + 0.5) * CELL);
    yard.add(tile);
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
      if (cells.has((x + dx) + ',' + (y + dy))) return;
      const wall = lv.kind === 'wall' && dy === -1 && y === 0;
      const x1 = (x + (dx === 1 ? 1 : 0)) * CELL;
      const z1 = (y + (dy === 1 ? 1 : 0)) * CELL;
      const x2 = (x + (dx === -1 ? 0 : dx === 1 ? 1 : 1)) * CELL;
      const z2 = (y + (dy === -1 ? 0 : dy === 1 ? 1 : 1)) * CELL;
      if (dx !== 0) addFence(x1, y * CELL, x1, (y + 1) * CELL, wall);
      else addFence(x * CELL, z1, (x + 1) * CELL, z1, wall);
      void x2; void z2;
    });
  });
  const s = state.shape;
  handleMain.position.set(s.w * CELL, 0.45, s.h * CELL);
  const showElbow = lv.kind === 'l';
  handleElbow.visible = showElbow;
  if (showElbow) handleElbow.position.set((s.w + s.ew) * CELL, 0.42, (s.h - s.eh) * CELL);
  const spots = [...cells].map((k) => k.split(',').map(Number));
  hamsters.forEach((h, i) => {
    const cell = spots[i % spots.length] || [0, 0];
    h.position.set((cell[0] + 0.5) * CELL, 0.08, (cell[1] + 0.5) * CELL);
    h.userData.phase = i;
  });
  placeYard();
}

let yardScale = 1;
let yardTurned = false;
function placeYard() {
  const portrait = camera.aspect < 0.85;
  const lvNow = currentLevel();
  const spanX = state.shape.w + (lvNow.kind === 'l' ? state.shape.ew : 0);
  const spanZ = state.shape.h;
  const turned = !portrait && lvNow.kind !== 'l' && spanZ >= spanX + 3;
  yardTurned = turned;
  const alongX = turned ? spanZ : spanX;
  const alongZ = turned ? spanX : spanZ;
  const fit = Math.min(1, (portrait ? 3.4 : 6.4) / Math.max(alongX, 1), (portrait ? 6.4 : 4.6) / Math.max(alongZ, 1));
  const sc = (portrait ? 1.45 : 1.55) * fit;
  yardScale = sc;
  const demoLift = demo.active;
  const wantX = portrait ? -0.05 : -1.55;
  const wantZ = portrait ? (demoLift ? -0.35 : 1.85) : (demoLift ? -1.15 : 0.15);
  yard.scale.setScalar(sc);
  yard.rotation.y = turned ? Math.PI / 2 : 0;
  if (turned) yard.position.set(wantX - spanZ * CELL * sc / 2, 0, wantZ + spanX * CELL * sc / 2);
  else yard.position.set(wantX - spanX * CELL * sc / 2, 0, wantZ - spanZ * CELL * sc / 2);
  handleMain.scale.setScalar(sc);
  handleElbow.scale.setScalar(sc);
  const map = (obj) => {
    const lx = obj.position.x * sc;
    const lz = obj.position.z * sc;
    if (turned) {
      obj.position.x = lz + yard.position.x;
      obj.position.z = -lx + yard.position.z;
    } else {
      obj.position.x = lx + yard.position.x;
      obj.position.z = lz + yard.position.z;
    }
  };
  map(handleMain); map(handleElbow);
  hamsters.forEach((h) => { map(h); h.scale.setScalar((portrait ? 1.25 : 1.45) * fit);
    h.rotation.y = turned ? Math.PI / 2 : 0; });
}

function goalText(lv) {
  if (lv.kind === 'wall') return t('goals').wall(lv.budget, lv.goal);
  if (lv.kind === 'l') return t('goals').l(lv.budget, lv.goal);
  if (lv.kind === 'reverse') return t('goals').reverse(lv.area, lv.goalPerimeter);
  return t('goals').normal(lv.budget, lv.goal);
}

function happiness() {
  const lv = currentLevel();
  const m = metrics(lv, state.shape);
  let ratio;
  if (lv.kind === 'reverse') ratio = m.area === lv.area ? clamp(lv.goalPerimeter / Math.max(1, m.perimeter), 0, 1.35) : clamp(m.area / lv.area, 0, 0.8);
  else ratio = (m.perimeter === lv.budget ? 0.45 : 0) + clamp(m.area / lv.goal, 0, 1) * 0.55;
  return ratio >= 1 ? 5 : ratio > 0.82 ? 4 : ratio > 0.62 ? 3 : ratio > 0.38 ? 2 : 1;
}

function renderNav() {
  const nav = $('#missionNav');
  nav.innerHTML = '';
  LEVELS.forEach((_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chapter-btn' + (i === state.level ? ' is-active' : '');
    b.textContent = String(i + 1).padStart(2, '0');
    b.addEventListener('click', () => { if (demo.active) return; state.level = i; resetLevel(); });
    nav.appendChild(b);
  });
}

function render() {
  const lv = currentLevel();
  const m = metrics(lv, state.shape);
  $('#levelText').textContent = (state.level + 1) + '/8';
  $('#usedText').textContent = m.perimeter + 'm';
  $('#areaText').textContent = m.area + '㎡';
  $('#budgetText').textContent = lv.kind === 'reverse' ? lv.area + '㎡' : lv.budget + 'm';
  $('#goalText').textContent = goalText(lv);
  $('#missionKicker').textContent = t('names')[state.level];
  $('#missionNumber').textContent = 'H-' + String(state.level + 1).padStart(2, '0');
  $('#status').textContent = state.message || goalText(lv);
  $('#happyText').textContent = '⭐'.repeat(happiness());
  if (lv.kind === 'wall') $('#formulaText').textContent = t('formulaWall')(state.shape.w, state.shape.h, m.perimeter);
  else if (lv.kind === 'l') $('#formulaText').textContent = t('formulaL')(m.area, m.perimeter);
  else if (lv.kind === 'reverse') $('#formulaText').textContent = t('formulaReverse')(state.shape.w, state.shape.h, m.perimeter, m.area);
  else $('#formulaText').textContent = t('formulaNormal')(state.shape.w, state.shape.h);
  $('#lessonText').innerHTML = (lang === 'zh' ? '幸福度 ' : 'Happiness ') + '<b id="happyText">' + '⭐'.repeat(happiness()) + '</b>';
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
    $('#winDesc').textContent = t('winDesc')(state.stars);
  }
  $('#langBtn').textContent = lang === 'zh' ? 'EN' : '中';
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = t('doc');
  renderNav();
}

function resetLevel() {
  const lv = currentLevel();
  state.shape = { w: lv.start.w, h: lv.start.h, ew: lv.start.ew || 2, eh: lv.start.eh || 2 };
  state.message = goalText(lv);
  state.opened = false;
  state.badUntil = 0;
  $('#completeModal').hidden = true;
  $('#nextBtn').hidden = true;
  rebuild();
  render();
}

function openPark() {
  if (demo.active) return;
  const lv = currentLevel();
  const m = metrics(lv, state.shape);
  if (!isSuccess(lv, state.shape)) {
    state.badUntil = performance.now() + 1800;
    if (lv.kind === 'reverse') state.message = t('reverseBad')(m.area, lv.area, m.perimeter, lv.goalPerimeter);
    else if (m.perimeter < lv.budget) state.message = t('tooShort')(m.perimeter, lv.budget);
    else if (m.perimeter > lv.budget) state.message = t('tooLong')(m.perimeter, lv.budget);
    else state.message = t('notHappy')(m.area, lv.goal);
    sound.tone(180, 0.12);
    render();
    return;
  }
  state.opened = true;
  state.stars = happiness();
  state.message = lv.kind === 'wall' && lv.magic ? t('wallMagic') : t('success')(t('names')[state.level], m.area, m.perimeter);
  [392, 523, 659, 784].forEach((f, i) => sound.tone(f, 0.14, i * 0.05));
  const last = state.level === LEVELS.length - 1;
  $('#completeModal').hidden = false;
  $('#completeTitle').textContent = last ? t('allTitle') : t('winTitle');
  $('#winDesc').textContent = last ? t('allDesc') : t('winDesc')(state.stars);
  $('#nextBtn').hidden = last;
  render();
}

function change(act) {
  if (demo.active) return;
  if (act === 'w-') state.shape.w -= 1;
  if (act === 'w+') state.shape.w += 1;
  if (act === 'h-') state.shape.h -= 1;
  if (act === 'h+') state.shape.h += 1;
  state.shape.w = clamp(state.shape.w, 1, currentLevel().kind === 'l' ? 9 : 12);
  state.shape.h = clamp(state.shape.h, 1, 8);
  state.shape.eh = clamp(state.shape.eh, 1, state.shape.h);
  state.message = goalText(currentLevel());
  state.badUntil = 0;
  rebuild();
  render();
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
function groundPoint(e) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = new THREE.Vector3();
  raycaster.ray.intersectPlane(plane, hit);
  return hit;
}
canvas.addEventListener('pointerdown', (e) => {
  if (demo.active || !renderer) return;
  raycaster.setFromCamera(pointer, camera);
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects([handleMain, handleElbow].filter((h) => h.visible), false);
  if (!hits.length) return;
  state.drag = hits[0].object === handleElbow ? 'elbow' : 'main';
  const grab = groundPoint(e);
  const local = localFromGround(grab);
  state.dragOrigin = { lx: local.lx, lz: local.lz, shape: { ...state.shape }, x: yard.position.x, z: yard.position.z, scale: yardScale, turned: yardTurned };
  canvas.setPointerCapture(e.pointerId);
});
function localFromGround(p, basis = null) {
  const ox = basis ? basis.x : yard.position.x;
  const oz = basis ? basis.z : yard.position.z;
  const sc = basis ? basis.scale : yardScale;
  const turned = basis ? basis.turned : yardTurned;
  const dx = (p.x - ox) / sc;
  const dz = (p.z - oz) / sc;
  return { lx: turned ? -dz : dx, lz: turned ? dx : dz };
}
canvas.addEventListener('pointermove', (e) => {
  if (!state.drag) return;
  const p = groundPoint(e);
  if (!p) return;
  const local = localFromGround(p, state.dragOrigin);
  const origin = state.dragOrigin || { lx: local.lx, lz: local.lz, shape: { ...state.shape } };
  const lx = origin.shape.w * CELL + (local.lx - origin.lx);
  const lz = origin.shape.h * CELL + (local.lz - origin.lz);
  const lv = currentLevel();
  if (state.drag === 'main') {
    state.shape.w = clamp(Math.round(lx / CELL), 1, lv.kind === 'l' ? 9 : 12);
    state.shape.h = clamp(Math.round(lz / CELL), 1, 12);
    if (lv.kind === 'l') state.shape.eh = clamp(state.shape.eh, 1, state.shape.h);
  } else {
    const ex = (origin.shape.w + origin.shape.ew) * CELL + (local.lx - origin.lx);
    const ez = (origin.shape.h - origin.shape.eh) * CELL + (local.lz - origin.lz);
    state.shape.ew = clamp(Math.round(ex / CELL) - state.shape.w, 1, 5);
    state.shape.eh = clamp(state.shape.h - Math.round(ez / CELL), 1, state.shape.h);
  }
  rebuild();
  render();
});
['pointerup', 'pointercancel'].forEach((ev) => canvas.addEventListener(ev, () => { state.drag = null; }));

function snapshot() {
  return { level: state.level, shape: { ...state.shape }, message: state.message, opened: state.opened, modal: $('#completeModal').hidden };
}
function restore(saved) {
  if (!saved) return;
  state.level = saved.level;
  state.shape = { ...saved.shape };
  state.message = saved.message;
  state.opened = saved.opened;
  $('#completeModal').hidden = saved.modal;
  state.badUntil = 0;
  rebuild();
  render();
}
function applyDemoStep(i) {
  demo.step = i;
  state.level = i >= 4 ? 4 : 0;
  resetLevel();
  if (i === 2) { state.shape = { w: 3, h: 4, ew: 2, eh: 2 }; state.message = t('formulaNormal')(3, 4); }
  if (i === 3) { state.shape = { w: 1, h: 4, ew: 2, eh: 2 }; state.badUntil = performance.now() + 60000; state.message = t('tooShort')(10, 14); }
  if (i === 4) { state.level = 4; state.shape = { w: 8, h: 4, ew: 2, eh: 2 }; state.message = t('wallMagic'); }
  rebuild();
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

function setCameraPreset(name) {
  const portrait = camera.aspect < 0.85;
  const presets = portrait ? {
    hero: { pos: [0.1, 10.2, 10.8], look: [0, 0.2, 1.2] },
    fence: { pos: [0, 6.5, 7.2], look: [0, 0.3, 0.2] },
    hamsters: { pos: [0.4, 4.2, 6.2], look: [0, 0.4, 0.6] },
    top: { pos: [0, 14, 0.2], look: [0, 0, 0] },
  } : {
    hero: { pos: [-0.2, 8.2, 10.2], look: [1.6, 0.3, 0.2] },
    fence: { pos: [0.4, 5.6, 7.4], look: [1.5, 0.4, 0] },
    hamsters: { pos: [0.6, 3.8, 6.4], look: [1.4, 0.5, 0.4] },
    top: { pos: [1.4, 13, 0.3], look: [1.4, 0, 0] },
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
  rebuild();
  setCameraPreset(document.querySelector('.cam-btn.is-active')?.dataset.cam || 'hero');
}
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  const pulse = 0.5 + 0.5 * Math.sin(now / 120);
  const bad = now < state.badUntil;
  fenceMats.forEach((mat) => {
    mat.color.set(bad ? 0xff2a22 : 0xc9843a);
    mat.emissive = mat.emissive || new THREE.Color();
    mat.emissive.set(bad ? 0xaa1008 : 0x000000);
    mat.emissiveIntensity = bad ? 0.45 + pulse * 0.55 : 0;
  });
  hamsters.forEach((h) => {
    h.position.y = 0.08 + Math.abs(Math.sin(now / 400 + h.userData.phase)) * (state.opened ? 0.18 : 0.04);
    h.rotation.y = Math.sin(now / 900 + h.userData.phase) * 0.25;
  });
  controls?.update();
  renderer.render(scene, camera);
}

document.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => change(b.dataset.act)));
$('#openBtn').addEventListener('click', openPark);
$('#retryBtn').addEventListener('click', resetLevel);
$('#nextBtn').addEventListener('click', () => { state.level = Math.min(7, state.level + 1); resetLevel(); });
$('#againBtn').addEventListener('click', () => { state.level = 0; resetLevel(); });
$('#demoBtn').addEventListener('click', () => demo.active ? stopDemo() : startDemo());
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
  for (let a = 0; a <= 60; a++) {
    for (let b = 0; b <= 60; b++) {
      if (src.goals.normal(a, b) === message) return dst.goals.normal(a, b);
      if (src.goals.wall(a, b) === message) return dst.goals.wall(a, b);
      if (src.goals.l(a, b) === message) return dst.goals.l(a, b);
      if (src.goals.reverse(a, b) === message) return dst.goals.reverse(a, b);
      if (src.formulaNormal(a, b) === message) return dst.formulaNormal(a, b);
      if (src.tooShort(a, b) === message) return dst.tooShort(a, b);
      if (src.tooLong(a, b) === message) return dst.tooLong(a, b);
      if (src.notHappy(a, b) === message) return dst.notHappy(a, b);
      if (src.formulaL(a, b) === message) return dst.formulaL(a, b);
      for (let c = 0; c <= 60; c++) {
        if (src.formulaWall(a, b, c) === message) return dst.formulaWall(a, b, c);
        if (src.formulaReverse(a, b, c, a * b) === message) return dst.formulaReverse(a, b, c, a * b);
        for (let d = 0; d <= 40; d++) {
          if (src.reverseBad(a, b, c, d) === message) return dst.reverseBad(a, b, c, d);
        }
      }
      for (let i = 0; i < src.names.length; i++) {
        if (src.success(src.names[i], a, b) === message) return dst.success(dst.names[i], a, b);
      }
    }
  }
  return message;
}

$('#langBtn').addEventListener('click', () => { const prev = lang; lang = lang === 'zh' ? 'en' : 'zh'; try { localStorage.setItem('kidslab.lang', lang); } catch {} state.message = translateMessage(state.message, prev, lang); if (demo.active) applyDemoStep(demo.step); else render(); });
$('#themeBtn').addEventListener('click', () => { theme = theme === 'light' ? 'dark' : 'light'; document.documentElement.dataset.theme = theme; try { localStorage.setItem('kidslab.theme', theme); } catch {} render(); });
$('#panelToggleBtn').addEventListener('click', () => { const open = $('#sidePanel').classList.toggle('is-open'); $('#panelToggleBtn').setAttribute('aria-expanded', String(open)); });
$('#panelCloseBtn')?.addEventListener('click', () => { $('#sidePanel').classList.remove('is-open'); });
document.querySelectorAll('.cam-btn').forEach((b) => b.addEventListener('click', () => setCameraPreset(b.dataset.cam)));
window.addEventListener('resize', resize);

if (renderer) buildWorld();
resetLevel();
resize();
requestAnimationFrame(frame);

window.__HAMSTER__ = {
  getState: () => ({ level: state.level, shape: { ...state.shape }, demo: demo.active, message: state.message, opened: state.opened, bad: performance.now() < state.badUntil, metrics: metrics(currentLevel(), state.shape) }),
  setShape(shape) { state.shape = { ...state.shape, ...shape }; rebuild(); render(); },
  open: openPark,
};
