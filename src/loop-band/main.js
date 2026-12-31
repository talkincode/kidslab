import * as THREE from 'three';
import { LEVELS, expand, checkScore } from './model.mjs';

const I18N = {
  zh: {
    doc: '循环乐队 · KidsLab', back: '返回平台', title: '循环乐队',
    guidedDemo: '完整演示', demoWhatTag: '这是什么', demoHowTag: '怎么玩',
    demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始玩',
    play: '播放乐谱', target: '听样带', check: '检查', clear: '清空', next: '下一关', playAgain: '再组一次乐队',
    blocks: '积木', scoreTitle: '乐谱', beatNow: '当前拍', loopNow: '循环', playedNow: '展开',
    soundOff: '关闭声音', soundOn: '打开声音',
    notes: { boom: '咚', clap: '哒', shake: '沙', bass: '嗡', bell: '叮', rest: '休', loop: '循环' },
    animals: { boom: '鼓手熊', clap: '拍手猫', shake: '沙锤鸟', bass: '贝斯蛙', bell: '铃铛兔', rest: '休止' },
    titles: ['重复的鼓点', '咚和哒交替', '沙锤加入', '贝斯脚步', '叮和咚', '长一点的重复', '循环套循环', '整首小歌'],
    prompts: [
      '先听样带，再用循环积木写出同样的鼓点。',
      '样带里有两种声音交替。试着用循环把重复收起来。',
      '样带里多了一种声音。听清楚重复的是哪一段。',
      '贝斯也在重复。把重复的一段放进循环。',
      '两种声音轮流出现。用循环写出同样的节奏。',
      '这一段更长，里面还有重复。可以让循环里再放循环。',
      '听听哪一段在重复，再决定循环怎么套。',
      '整首小歌有重复，也有只出现一次的拍子。',
    ],
    ready: '舞台灯亮了。下一步先听样带，再把积木放进乐谱。',
    added: (name, where) => '「' + name + '」加到' + where + '。下一步继续加积木，或点「播放乐谱」。',
    inside: '循环里面', root: '主乐谱',
    selectedLoop: '接下来的积木会放进这个循环。下一步点音符或再加一个循环。',
    removed: '拿掉了一块积木。下一步可以继续改乐谱。',
    changedN: (n) => '这个循环现在重复 ' + n + ' 次。下一步播放，看展开后的拍子。',
    cleared: '乐谱清空了。下一步重新放积木。',
    empty: '乐谱还是空的。下一步先放积木。',
    listening: '正在播放样带。下一步听重复的规律，再写乐谱。',
    heard: '样带播完了。下一步把积木放进乐谱，再点「播放乐谱」。',
    beat: (k, n, name, loop) => '正在演奏第 ' + k + ' / ' + n + ' 拍：「' + name + '」。' + loop,
    loopPass: (pass, total) => '循环第 ' + pass + ' / ' + total + ' 次。',
    noLoop: '这一拍不在循环里。',
    played: (n) => '乐谱播完了，展开后一共 ' + n + ' 拍。下一步点「检查」。',
    win: (n) => '和样带一样，展开后 ' + n + ' 拍。下一步进入下一关。',
    winLast: (n) => '和样带一样，展开后 ' + n + ' 拍。全部关卡完成。',
    wrong: (k) => '和样带不一样，从第 ' + k + ' 拍开始对不上。下一步改乐谱或循环次数，再播放。',
    locked: '这一关还没打开。下一步先完成前面的关卡。',
    switched: (name) => '现在是「' + name + '」。下一步先听样带。',
    demo: [
      { title: '第 1 步：走进循环乐队', what: '这里是循环乐队的舞台。动物乐手会按照乐谱演奏，循环积木会让里面的节奏重复。', how: '看舞台上的乐手，再看右侧的积木和乐谱。' },
      { title: '第 2 步：积木和循环', what: '音符积木是一拍。循环积木会把放在它里面的积木重复若干次。', how: '点积木，它会加到主乐谱。点一个循环，后面的积木就放进这个循环。' },
      { title: '第 3 步：播放时看当前拍', what: '播放乐谱时，当前这一拍会高亮。乐手的动作对应当前声音，计数器显示第几拍和循环第几次。', how: '对照高亮积木、乐手动作和计数器，确认它们是同一拍。' },
      { title: '第 4 步：展开后的拍数', what: '循环会把里面的节奏展开。展开后的拍数，就是乐队实际演奏的拍数。', how: '改循环次数后播放，看展开拍数怎样变化。次数由你来定。' },
      { title: '第 5 步：开始写乐谱', what: '每一关有一段样带。你要写出播放起来一样的乐谱。', how: '点「开始玩」，先听样带，再放积木。' },
    ],
  },
  en: {
    doc: 'Loop Band · KidsLab', back: 'Back to platform', title: 'Loop Band',
    guidedDemo: 'Full demo', demoWhatTag: 'What is this', demoHowTag: 'How to play',
    demoPrev: 'Previous', demoNext: 'Next', demoFinish: 'Start playing',
    play: 'Play score', target: 'Hear sample', check: 'Check', clear: 'Clear', next: 'Next level', playAgain: 'Form the band again',
    blocks: 'Blocks', scoreTitle: 'Score', beatNow: 'Beat', loopNow: 'Loop', playedNow: 'Expanded',
    soundOff: 'Turn sound off', soundOn: 'Turn sound on',
    notes: { boom: 'Boom', clap: 'Clap', shake: 'Shake', bass: 'Bass', bell: 'Bell', rest: 'Rest', loop: 'Loop' },
    animals: { boom: 'Bear drummer', clap: 'Cat clapper', shake: 'Bird shaker', bass: 'Frog bass', bell: 'Rabbit bells', rest: 'Rest' },
    titles: ['Repeated drums', 'Boom and clap', 'Shaker joins', 'Bass steps', 'Bell and boom', 'Longer repeat', 'Loop inside loop', 'Whole song'],
    prompts: [
      'Hear the sample, then write the same drums with a loop.',
      'Two sounds alternate. Try folding the repeat into a loop.',
      'A new sound joins. Listen for the repeated part.',
      'The bass repeats too. Put the repeated part in a loop.',
      'Two sounds take turns. Write the same rhythm with a loop.',
      'This phrase is longer and repeats. A loop may hold another loop.',
      'Listen for the repeated part, then decide how loops nest.',
      'The song has repeats and some beats that happen once.',
    ],
    ready: 'The stage lights are on. Next, hear the sample, then put blocks on the score.',
    added: (name, where) => '“' + name + '” added to ' + where + '. Next, add more blocks, or play the score.',
    inside: 'the loop', root: 'the main score',
    selectedLoop: 'New blocks will go inside this loop. Next, tap a note or another loop.',
    removed: 'Removed a block. Next, keep editing the score.',
    changedN: (n) => 'This loop now repeats ' + n + ' times. Next, play and watch the expanded beats.',
    cleared: 'The score is empty. Next, place blocks again.',
    empty: 'The score is empty. Next, place some blocks.',
    listening: 'Playing the sample. Next, listen for the repeat, then write the score.',
    heard: 'The sample finished. Next, place blocks, then play the score.',
    beat: (k, n, name, loop) => 'Playing beat ' + k + ' / ' + n + ': “' + name + '”. ' + loop,
    loopPass: (pass, total) => 'Loop pass ' + pass + ' / ' + total + '.',
    noLoop: 'This beat is not inside a loop.',
    played: (n) => 'The score finished. It expanded to ' + n + ' beats. Next, tap Check.',
    win: (n) => 'It matches the sample, ' + n + ' expanded beats. Next, go to the next level.',
    winLast: (n) => 'It matches the sample, ' + n + ' expanded beats. All levels are done.',
    wrong: (k) => 'It does not match the sample, starting at beat ' + k + '. Next, change the score or loop count, then play again.',
    locked: 'This level is still locked. Next, finish the earlier levels.',
    switched: (name) => 'Now on “' + name + '”. Next, hear the sample.',
    demo: [
      { title: 'Step 1: Enter the loop band', what: 'This is the loop band stage. Animal players follow the score, and a loop repeats the blocks inside it.', how: 'Look at the players, then at the blocks and score on the right.' },
      { title: 'Step 2: Blocks and loops', what: 'A note block is one beat. A loop repeats the blocks inside it.', how: 'Tap a block to add it to the main score. Tap a loop to put later blocks inside it.' },
      { title: 'Step 3: Watch the current beat', what: 'During playback the current beat is highlighted. The player motion and the counter match that beat.', how: 'Compare the highlighted block, the player, and the counter.' },
      { title: 'Step 4: Expanded beats', what: 'A loop unfolds the rhythm inside it. The expanded count is how many beats the band plays.', how: 'Change a loop count, then play and watch the expanded beats. You choose the count.' },
      { title: 'Step 5: Start writing', what: 'Each level has a sample. Write a score that plays the same way.', how: 'Tap Start playing, hear the sample, then place blocks.' },
    ],
  },
};

const STORAGE_KEY = 'kidslab.loop-band';
const SOUND_KEY = 'kidslab.sound.muted';
const $ = (s) => document.querySelector(s);
let lang = 'zh';
let t = (key) => I18N[lang][key] ?? key;
let blockId = 1;
const noteBlock = (sound) => ({ type: 'note', sound, id: 'b' + (blockId++) });
const loopBlock = () => ({ type: 'loop', n: 2, children: [], id: 'b' + (blockId++) });

function freshState() {
  return { level: 0, unlocked: 0, completed: [], score: [], selectedLoop: null, feedback: 'ready', feedbackArgs: [], solved: false };
}
function loadState() {
  const state = freshState();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    state.unlocked = Math.min(LEVELS.length - 1, Math.max(0, Number(saved.unlocked) || 0));
    state.level = Math.min(state.unlocked, Math.max(0, Number(saved.level) || 0));
    state.completed = Array.isArray(saved.completed) ? saved.completed.filter((n) => n >= 0 && n < LEVELS.length) : [];
    if (Array.isArray(saved.score)) state.score = saved.score;
    state.solved = state.completed.includes(state.level);
    if (typeof saved.feedback === 'string') state.feedback = saved.feedback;
  } catch {}
  return state;
}
let state = loadState();
let demo = { active: false, step: 0, snapshot: null };
let playing = false;
let currentBeat = -1;
let activeIds = new Set();
let loopReadout = '—';
let playToken = 0;
function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ level: state.level, unlocked: state.unlocked, completed: state.completed, score: state.score, feedback: state.feedback })); } catch {}
}
function done(i) { return state.completed.includes(i); }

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
  note(name) {
    const freq = { boom: 140, clap: 420, shake: 680, bass: 110, bell: 880, rest: 0 }[name] || 300;
    if (freq) this.tone(freq, 0.16, name === 'boom' || name === 'bass' ? 'sine' : 'triangle');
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
const canvas = $('#bandScene');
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
scene.background = new THREE.Color(0x2a1848);
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
const world = new THREE.Group();
scene.add(world);
function mat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.06, ...extra });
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
scene.add(new THREE.HemisphereLight(0xffe6c8, 0x3a2458, 1.05));
const key = new THREE.DirectionalLight(0xfff0d0, 1.2);
key.position.set(-2, 8, 6);
scene.add(key);
const spot = new THREE.PointLight(0xffd27a, 1.2, 16);
spot.position.set(0, 4.2, 2);
scene.add(spot);

const floor = new THREE.Mesh(new THREE.PlaneGeometry(28, 22), mat(0x6b3a32, { roughness: 0.8 }));
floor.rotation.x = -Math.PI / 2;
world.add(floor);
box(world, 22, 8, 0.3, 0x3b2260, 0, 3.8, -6.2);
box(world, 8.5, 0.35, 4.2, 0x8a4a32, 0, 0.18, -0.4);
box(world, 8.8, 0.08, 4.4, 0xc9844a, 0, 0.38, -0.4);
// curtains
box(world, 1.4, 5.2, 0.3, 0x8e2448, -6.2, 3.2, -5.6);
box(world, 1.4, 5.2, 0.3, 0x8e2448, 6.2, 3.2, -5.6);
box(world, 12, 0.7, 0.35, 0xa83258, 0, 5.6, -5.6);
for (let i = 0; i < 8; i++) sphere(world, 0.08, 0xffe08a, -3.5 + i, 5.15, -5.3, { emissive: 0xffc857, emissiveIntensity: 0.6 });
function beam(x, color) {
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.85, 4.2, 18, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
  cone.position.set(x, 3.3, -0.2);
  world.add(cone);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.22, 12), mat(0x2a2430));
  lamp.position.set(x, 5.35, -0.2);
  world.add(lamp);
}
beam(-2.2, 0xffe2a8);
beam(0, 0xffd0e8);
beam(2.2, 0xc8e7ff);
// music stand and audience silhouettes
function musicStand(x, z) {
  cylinder(world, 0.03, 0.04, 0.9, 0x2a2430, x, 0.45, z);
  const desk = box(world, 0.55, 0.38, 0.04, 0x3a3148, x, 0.95, z);
  desk.rotation.x = -0.4;
  box(world, 0.42, 0.28, 0.01, 0xf7f1e4, x, 0.96, z + 0.03);
}
musicStand(-1.3, 3.15);
musicStand(1.4, 3.2);
for (let i = 0; i < 7; i++) {
  const x = -3.2 + i * 1.05;
  sphere(world, 0.22, 0x1a1224, x, 0.55, 4.15);
  cylinder(world, 0.2, 0.28, 0.42, 0x16101f, x, 0.22, 4.15);
}
// speakers and foreground
box(world, 0.8, 1.3, 0.6, 0x2a2430, -4.2, 0.9, 1.6);
box(world, 0.8, 1.3, 0.6, 0x2a2430, 4.2, 0.9, 1.6);
cylinder(world, 0.22, 0.22, 0.04, 0x555, -4.2, 1.15, 1.92).rotation.x = Math.PI / 2;
box(world, 1.1, 0.35, 0.7, 0x5a3428, -2.2, 0.18, 3.3);
box(world, 1.1, 0.35, 0.7, 0x5a3428, 2.1, 0.18, 3.4);
sphere(world, 0.18, 0xf0c14a, 0, 0.2, 3.6);

function eyes(g, y, z, spread = 0.12) {
  sphere(g, 0.055, 0x1d1a22, -spread, y, z);
  sphere(g, 0.055, 0x1d1a22, spread, y, z);
  sphere(g, 0.018, 0xffffff, -spread + 0.02, y + 0.02, z + 0.04);
  sphere(g, 0.018, 0xffffff, spread + 0.02, y + 0.02, z + 0.04);
}
function limb(parent, color, x, y) {
  const arm = new THREE.Group();
  arm.position.set(x, y, 0);
  cylinder(arm, 0.065, 0.075, 0.42, color, 0, -0.2, 0);
  sphere(arm, 0.08, color, 0, -0.44, 0);
  parent.add(arm);
  return arm;
}
function legs(g, color) {
  cylinder(g, 0.08, 0.09, 0.34, color, -0.12, 0.2, 0);
  cylinder(g, 0.08, 0.09, 0.34, color, 0.12, 0.2, 0);
}
function bear() {
  const g = new THREE.Group();
  const c = 0x8d5a3a;
  cylinder(g, 0.3, 0.36, 0.62, c, 0, 0.76, 0);
  sphere(g, 0.34, c, 0, 1.46, 0);
  sphere(g, 0.13, c, -0.26, 1.74, 0);
  sphere(g, 0.13, c, 0.26, 1.74, 0);
  sphere(g, 0.07, 0xc48a62, -0.26, 1.74, 0.06);
  sphere(g, 0.07, 0xc48a62, 0.26, 1.74, 0.06);
  sphere(g, 0.1, 0xd7b08a, 0, 1.36, 0.28);
  sphere(g, 0.045, 0x2a1c16, 0, 1.4, 0.36);
  eyes(g, 1.5, 0.28);
  box(g, 0.42, 0.22, 0.1, 0x2c2438, 0, 0.98, 0.24);
  const armL = limb(g, c, -0.38, 1.0);
  const armR = limb(g, c, 0.38, 1.0);
  legs(g, c);
  cylinder(g, 0.3, 0.3, 0.24, 0xc4493a, 0, 0.52, 0.48);
  cylinder(g, 0.31, 0.31, 0.04, 0xf3e2c4, 0, 0.65, 0.48);
  const stickL = cylinder(armL, 0.018, 0.018, 0.42, 0xe6c48a, 0, -0.55, 0.12);
  const stickR = cylinder(armR, 0.018, 0.018, 0.42, 0xe6c48a, 0, -0.55, 0.12);
  stickL.rotation.x = 0.8; stickR.rotation.x = 0.8;
  sphere(armL, 0.035, 0xf4e2b8, 0, -0.74, 0.26);
  sphere(armR, 0.035, 0xf4e2b8, 0, -0.74, 0.26);
  g.userData = { armL, armR, kind: 'bear' };
  return g;
}
function cat() {
  const g = new THREE.Group();
  const c = 0xe0a15a;
  cylinder(g, 0.26, 0.32, 0.58, c, 0, 0.74, 0);
  sphere(g, 0.32, c, 0, 1.42, 0);
  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 3), mat(c));
  const earR = earL.clone();
  earL.position.set(-0.18, 1.74, 0); earR.position.set(0.18, 1.74, 0);
  earL.rotation.z = 0.25; earR.rotation.z = -0.25;
  g.add(earL, earR);
  eyes(g, 1.46, 0.26, 0.11);
  sphere(g, 0.045, 0xe58b8b, 0, 1.36, 0.3);
  for (const side of [-1, 1]) {
    for (const k of [-1, 0, 1]) {
      const w = box(g, 0.22, 0.012, 0.012, 0xf7efe4, side * 0.22, 1.34 + k * 0.04, 0.26);
      w.rotation.z = side * k * 0.25;
    }
  }
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 8, 16, Math.PI * 1.2), mat(c));
  tail.position.set(0.42, 0.62, -0.05);
  tail.rotation.z = -0.6;
  tail.rotation.y = 1.2;
  g.add(tail);
  box(g, 0.36, 0.2, 0.08, 0x3d6ea8, 0, 0.96, 0.22);
  const armL = limb(g, c, -0.34, 1.0);
  const armR = limb(g, c, 0.34, 1.0);
  legs(g, c);
  g.userData = { armL, armR, kind: 'cat' };
  return g;
}
function bird() {
  const g = new THREE.Group();
  const c = 0x5b9bd6;
  sphere(g, 0.36, c, 0, 0.78, 0);
  sphere(g, 0.28, c, 0, 1.28, 0.02);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 8), mat(0xf0b43c));
  beak.position.set(0, 1.2, 0.48);
  beak.rotation.x = Math.PI / 2;
  g.add(beak);
  eyes(g, 1.34, 0.22, 0.1);
  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 6), mat(0xe25b4a));
  crest.position.set(0, 1.68, 0);
  crest.scale.set(1.3, 1.4, 1.3);
  g.add(crest);
  const wingL = new THREE.Group();
  const wingR = new THREE.Group();
  wingL.position.set(-0.42, 0.95, 0.12);
  wingR.position.set(0.42, 0.95, 0.12);
  const wl = sphere(wingL, 0.16, 0x3e78b0, -0.08, -0.08, 0);
  wl.scale.set(1.8, 0.7, 0.55);
  const wr = sphere(wingR, 0.16, 0x3e78b0, 0.08, -0.08, 0);
  wr.scale.set(1.8, 0.7, 0.55);
  g.add(wingL, wingR);
  cylinder(g, 0.035, 0.04, 0.22, 0xe0a040, -0.1, 0.16, 0.06);
  cylinder(g, 0.035, 0.04, 0.22, 0xe0a040, 0.1, 0.16, 0.06);
  function shaker(wing, side) {
    cylinder(wing, 0.03, 0.03, 0.28, 0xc9a36a, side * 0.16, -0.22, 0.28);
    sphere(wing, 0.15, 0xe08a32, side * 0.16, -0.42, 0.3);
    sphere(wing, 0.1, 0xf0c14a, side * 0.16, -0.56, 0.3);
  }
  shaker(wingL, -1);
  shaker(wingR, 1);
  g.userData = { armL: wingL, armR: wingR, kind: 'bird' };
  return g;
}
function frog() {
  const g = new THREE.Group();
  const c = 0x4caf62;
  sphere(g, 0.4, c, 0, 0.62, 0);
  sphere(g, 0.32, c, 0, 1.12, 0.02);
  sphere(g, 0.13, 0x6dcc7c, -0.16, 1.4, 0.04);
  sphere(g, 0.13, 0x6dcc7c, 0.16, 1.4, 0.04);
  sphere(g, 0.07, 0x1d1a22, -0.16, 1.44, 0.14);
  sphere(g, 0.07, 0x1d1a22, 0.16, 1.44, 0.14);
  sphere(g, 0.025, 0xffffff, -0.14, 1.47, 0.19);
  sphere(g, 0.025, 0xffffff, 0.18, 1.47, 0.19);
  const mouth = box(g, 0.58, 0.07, 0.08, 0x245c34, 0, 0.96, 0.3);
  mouth.rotation.x = 0.1;
  const armL = limb(g, c, -0.36, 0.78);
  const armR = limb(g, c, 0.36, 0.78);
  cylinder(g, 0.1, 0.12, 0.22, c, -0.2, 0.16, 0.12);
  cylinder(g, 0.1, 0.12, 0.22, c, 0.2, 0.16, 0.12);
  const bass = new THREE.Group();
  bass.position.set(0.22, 0.7, 0.38);
  bass.rotation.z = -0.35;
  sphere(bass, 0.3, 0xa35a2c, 0, 0, 0).scale.set(1.05, 1.3, 0.42);
  sphere(bass, 0.16, 0x8a4b28, 0, 0.28, 0).scale.set(1, 1.1, 0.45);
  cylinder(bass, 0.035, 0.04, 0.7, 0x5a341c, 0, 0.7, 0);
  box(bass, 0.12, 0.16, 0.08, 0x3a2416, 0, 1.08, 0);
  g.add(bass);
  g.userData = { armL, armR, kind: 'frog', bass };
  return g;
}
function rabbit() {
  const g = new THREE.Group();
  const c = 0xf2e6d8;
  sphere(g, 0.28, c, 0, 0.55, 0);
  sphere(g, 0.24, c, 0, 0.98, 0);
  const earL = cylinder(g, 0.06, 0.07, 0.42, c, -0.1, 1.32, 0);
  const earR = cylinder(g, 0.06, 0.07, 0.42, c, 0.1, 1.32, 0);
  earL.rotation.z = 0.15; earR.rotation.z = -0.15;
  eyes(g, 1.02, 0.2, 0.08);
  sphere(g, 0.035, 0xe58b8b, 0, 0.94, 0.22);
  const armL = limb(g, c, -0.26, 0.7);
  const armR = limb(g, c, 0.26, 0.7);
  cylinder(armL, 0.03, 0.03, 0.16, 0xd4af37, 0, -0.42, 0.08);
  cylinder(armR, 0.03, 0.03, 0.16, 0xd4af37, 0, -0.42, 0.08);
  sphere(armL, 0.07, 0xf0c14a, 0, -0.52, 0.08, { metalness: 0.4, roughness: 0.3 });
  sphere(armR, 0.07, 0xf0c14a, 0, -0.52, 0.08, { metalness: 0.4, roughness: 0.3 });
  g.userData = { armL, armR, kind: 'rabbit' };
  return g;
}
const players = {
  boom: bear(),
  clap: cat(),
  shake: bird(),
  bass: frog(),
  bell: rabbit(),
};
world.add(players.boom, players.clap, players.shake, players.bass, players.bell);
let activeSound = null;

const labels = [];
function addLabel() {
  const node = document.createElement('div');
  node.className = 'scene-label';
  $('#labels').append(node);
  const label = { node, getPos: () => new THREE.Vector3(), visible: true, prefer: [[0, -1], [-1, -1], [1, -1]] };
  labels.push(label);
  return label;
}
const playerLabels = {
  boom: addLabel(), clap: addLabel(), shake: addLabel(), bass: addLabel(), bell: addLabel(),
};
const beatLabel = addLabel();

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
    let best = null, bestScore = Infinity, i = 0;
    for (let ring = 0; ring < 6; ring++) {
      for (const [dx, dy] of label.prefer) {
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
function placePlayers() {
  const portrait = innerWidth <= 960;
  if (portrait) {
    players.boom.position.set(-1.85, 0.4, 1.55);
    players.clap.position.set(-0.95, 0.4, 1.7);
    players.bell.position.set(0, 0.4, 1.35);
    players.shake.position.set(0.95, 0.4, 1.7);
    players.bass.position.set(1.85, 0.4, 1.55);
    Object.values(players).forEach((p) => p.scale.setScalar(0.78));
  } else {
    players.boom.position.set(-3.0, 0.4, 0.15);
    players.clap.position.set(-1.5, 0.4, 0.35);
    players.bell.position.set(0, 0.4, 0.15);
    players.shake.position.set(1.5, 0.4, 0.35);
    players.bass.position.set(3.0, 0.4, 0.15);
    Object.values(players).forEach((p) => p.scale.setScalar(0.92));
  }
}
function subjectPoints() {
  const pts = [];
  const push = (x, y, z) => pts.push(new THREE.Vector3(x, y, z));
  for (const p of Object.values(players)) {
    push(p.position.x, 0.3, p.position.z);
    push(p.position.x, 2.3, p.position.z);
  }
  push(-2.4, 0.1, 3.5); push(2.3, 0.1, 3.6);
  if (innerWidth > 960) { push(-5.5, 5.4, -5.5); push(5.5, 5.4, -5.5); }
  return pts;
}
function applyCamera() {
  const area = availableArea();
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  placePlayers();
  const dir = new THREE.Vector3(0, 0.38, 1).normalize();
  const pts = subjectPoints();
  const target = new THREE.Vector3(0, 1.2, 0.6);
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
      top: Math.min(...s.map((p) => p.y)) - 16, bottom: Math.max(...s.map((p) => p.y)) + 12,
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

function setFeedback(key, args = []) { state.feedback = key; state.feedbackArgs = args; }
function statusText() {
  const pack = I18N[lang];
  const value = pack[state.feedback];
  if (typeof value === 'function') return value(...(state.feedbackArgs || []));
  return typeof value === 'string' ? value : pack.ready;
}
function findLoop(id, blocks = state.score) {
  for (const b of blocks) {
    if (b.id === id && b.type === 'loop') return b;
    if (b.children) {
      const found = findLoop(id, b.children);
      if (found) return found;
    }
  }
  return null;
}
function removeBlock(id, blocks = state.score) {
  const idx = blocks.findIndex((b) => b.id === id);
  if (idx >= 0) { blocks.splice(idx, 1); return true; }
  return blocks.some((b) => b.children && removeBlock(id, b.children));
}
function insertionList() {
  if (!state.selectedLoop) return state.score;
  const loop = findLoop(state.selectedLoop);
  return loop ? loop.children : state.score;
}

function renderScore(blocks, parent) {
  blocks.forEach((b) => {
    if (b.type === 'note') {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'note-block' + (activeIds.has(b.id) ? ' is-current' : '');
      el.dataset.id = b.id;
      el.textContent = t('notes')[b.sound];
      el.disabled = playing || demo.active;
      el.addEventListener('click', () => {
        if (playing || demo.active) return;
        removeBlock(b.id);
        setFeedback('removed');
        saveState();
        render();
      });
      parent.append(el);
    } else {
      const wrap = document.createElement('div');
      wrap.className = 'loop-block' + (activeIds.has(b.id) ? ' is-current' : '') + (state.selectedLoop === b.id ? ' is-selected' : '');
      wrap.dataset.id = b.id;
      const top = document.createElement('div');
      top.className = 'loop-top';
      const pick = document.createElement('button');
      pick.type = 'button';
      pick.className = 'loop-pick';
      pick.textContent = (lang === 'zh' ? '循环 ' : 'repeat ') + b.n + (lang === 'zh' ? ' 次' : '×');
      pick.addEventListener('click', () => {
        if (playing || demo.active) return;
        state.selectedLoop = state.selectedLoop === b.id ? null : b.id;
        setFeedback(state.selectedLoop ? 'selectedLoop' : 'ready');
        render();
      });
      const minus = document.createElement('button');
      minus.type = 'button';
      minus.textContent = '−';
      minus.addEventListener('click', () => changeN(b, -1));
      const plus = document.createElement('button');
      plus.type = 'button';
      plus.textContent = '+';
      plus.addEventListener('click', () => changeN(b, 1));
      const del = document.createElement('button');
      del.type = 'button';
      del.textContent = '×';
      del.addEventListener('click', () => {
        if (playing || demo.active) return;
        removeBlock(b.id);
        if (state.selectedLoop === b.id) state.selectedLoop = null;
        setFeedback('removed');
        saveState();
        render();
      });
      top.append(pick, minus, plus, del);
      const kids = document.createElement('div');
      kids.className = 'loop-children';
      renderScore(b.children, kids);
      wrap.append(top, kids);
      parent.append(wrap);
    }
  });
}
function changeN(block, delta) {
  if (playing || demo.active) return;
  block.n = Math.min(8, Math.max(1, block.n + delta));
  setFeedback('changedN', [block.n]);
  sound.select();
  saveState();
  render();
}

function renderNav() {
  const nav = $('#missionNav');
  nav.innerHTML = '';
  LEVELS.forEach((_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = String(i + 1);
    b.className = (i === state.level ? 'is-current' : '') + (done(i) ? ' is-done' : '');
    b.disabled = i > state.unlocked || playing;
    b.addEventListener('click', () => {
      if (playing || demo.active) return;
      if (i > state.unlocked) { setFeedback('locked'); render(); return; }
      state.level = i;
      state.score = [];
      state.selectedLoop = null;
      state.solved = done(i);
      currentBeat = -1;
      setFeedback('switched', [t('titles')[i]]);
      saveState();
      render();
    });
    nav.append(b);
  });
}

function render() {
  const zh = lang === 'zh';
  $('#status').textContent = statusText();
  $('#missionKicker').textContent = (zh ? '第 ' : 'Level ') + (state.level + 1) + (zh ? ' 关' : '');
  $('#missionTitle').textContent = t('titles')[state.level];
  $('#missionPrompt').textContent = t('prompts')[state.level];
  const palette = $('#palette');
  palette.innerHTML = '';
  ['boom', 'clap', 'shake', 'bass', 'bell', 'rest', 'loop'].forEach((kind) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cmd-card';
    b.dataset.kind = kind;
    b.textContent = t('notes')[kind];
    b.disabled = playing || demo.active;
    b.addEventListener('click', () => {
      if (playing || demo.active) return;
      const list = insertionList();
      list.push(kind === 'loop' ? loopBlock() : noteBlock(kind));
      setFeedback('added', [t('notes')[kind], state.selectedLoop ? t('inside') : t('root')]);
      sound.select();
      saveState();
      render();
    });
    palette.append(b);
  });
  const score = $('#score');
  score.innerHTML = '';
  renderScore(state.score, score);
  $('#insertHint').textContent = (zh ? '添加到：' : 'Adding to: ') + (state.selectedLoop ? (zh ? '循环里面' : 'loop') : (zh ? '主乐谱' : 'main score'));
  const events = expand(state.score);
  $('#beatNow').textContent = playing && currentBeat >= 0 ? (currentBeat + 1) + ' / ' + events.length : '—';
  $('#loopNow').textContent = loopReadout;
  $('#playedNow').textContent = String(events.length);
  $('#nextBtn').hidden = !(state.solved && state.level < LEVELS.length - 1);
  $('#finale').hidden = !(done(LEVELS.length - 1) && state.level === LEVELS.length - 1 && state.solved && !demo.active);
  renderNav();
  for (const [kind, label] of Object.entries(playerLabels)) {
    label.node.textContent = t('animals')[kind];
    label.getPos = () => players[kind].position.clone().add(new THREE.Vector3(0, kind === 'bell' ? 2.7 : 2.5, 0));
  }
  beatLabel.node.textContent = playing && currentBeat >= 0 ? ((zh ? '第 ' : '') + (currentBeat + 1) + (zh ? ' 拍' : '')) : (zh ? '舞台' : 'Stage');
  beatLabel.getPos = () => new THREE.Vector3(0, 0.7, 3.5);
  $('#soundBtn').textContent = sound.muted ? '🔇' : '🔊';
  placeLabels();
}

function wait(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

async function playEvents(events, asTarget) {
  const token = ++playToken;
  playing = true;
  currentBeat = -1;
  render();
  for (let i = 0; i < events.length; i++) {
    if (token !== playToken) return false;
    currentBeat = i;
    const ev = events[i];
    activeIds = new Set((ev.refs || []).map((r) => r.id));
    activeSound = ev.sound;
    const loopRef = [...(ev.refs || [])].reverse().find((r) => r.n > 1);
    loopReadout = loopRef ? (loopRef.pass + ' / ' + loopRef.n) : '—';
    const loopText = loopRef ? I18N[lang].loopPass(loopRef.pass, loopRef.n) : t('noLoop');
    if (!asTarget) setFeedback('beat', [i + 1, events.length, t('notes')[ev.sound], loopText]);
    sound.note(ev.sound);
    render();
    await wait(620);
  }
  if (token !== playToken) return false;
  playing = false;
  activeIds = new Set();
  activeSound = null;
  return true;
}

$('#playBtn').addEventListener('click', async () => {
  if (playing || demo.active) return;
  const events = expand(state.score);
  if (!events.length) { setFeedback('empty'); sound.error(); render(); return; }
  const finished = await playEvents(events, false);
  if (!finished) return;
  setFeedback('played', [events.length]);
  render();
});
$('#targetBtn').addEventListener('click', async () => {
  if (playing || demo.active) return;
  setFeedback('listening');
  const events = LEVELS[state.level].target.map((soundName) => ({ sound: soundName, refs: [] }));
  const finished = await playEvents(events, true);
  if (!finished) return;
  setFeedback('heard');
  render();
});
$('#checkBtn').addEventListener('click', () => {
  if (playing || demo.active) return;
  if (!expand(state.score).length) { setFeedback('empty'); sound.error(); render(); return; }
  const result = checkScore(state.score, state.level);
  if (result.ok) {
    state.solved = true;
    if (!state.completed.includes(state.level)) state.completed.push(state.level);
    state.unlocked = Math.max(state.unlocked, Math.min(LEVELS.length - 1, state.level + 1));
    sound.success();
    setFeedback(state.level === LEVELS.length - 1 ? 'winLast' : 'win', [result.steps]);
  } else {
    sound.error();
    setFeedback('wrong', [result.mismatch + 1]);
  }
  saveState();
  render();
});
$('#clearBtn').addEventListener('click', () => {
  if (playing || demo.active) return;
  state.score = [];
  state.selectedLoop = null;
  state.solved = false;
  currentBeat = -1;
  loopReadout = '—';
  setFeedback('cleared');
  saveState();
  render();
});
$('#nextBtn').addEventListener('click', () => {
  if (!state.solved || state.level >= LEVELS.length - 1) return;
  state.level += 1;
  state.score = [];
  state.selectedLoop = null;
  state.solved = done(state.level);
  setFeedback('switched', [t('titles')[state.level]]);
  saveState();
  render();
});
$('#playAgainBtn').addEventListener('click', () => {
  state = freshState();
  saveState();
  render();
});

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
  if (playing) return;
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
  Object.entries(players).forEach(([kind, p], i) => {
    p.position.y = 0.4 + Math.sin(now / 640 + i) * 0.02;
    const hit = activeSound === kind;
    const swing = hit ? Math.sin(now / 90) : Math.sin(now / 520 + i) * 0.08;
    if (p.userData.kind === 'cat') {
      p.userData.armL.rotation.z = hit ? 0.9 + swing * 0.35 : 0.25;
      p.userData.armR.rotation.z = hit ? -0.9 - swing * 0.35 : -0.25;
      p.userData.armL.rotation.x = hit ? -0.8 : -0.15;
      p.userData.armR.rotation.x = hit ? -0.8 : -0.15;
    } else if (p.userData.kind === 'bird') {
      p.userData.armL.rotation.z = hit ? 0.7 + swing * 0.55 : 0.35;
      p.userData.armR.rotation.z = hit ? -0.7 - swing * 0.55 : -0.35;
    } else if (p.userData.kind === 'frog') {
      p.userData.armR.rotation.x = hit ? -0.6 + swing * 0.35 : -0.2;
      p.userData.armL.rotation.z = 0.35;
      if (p.userData.bass) p.userData.bass.rotation.z = -0.35 + (hit ? swing * 0.08 : 0);
    } else if (p.userData.kind === 'rabbit') {
      p.userData.armL.rotation.z = hit ? 0.6 + swing * 0.5 : 0.2;
      p.userData.armR.rotation.z = hit ? -0.6 - swing * 0.5 : -0.2;
    } else {
      p.userData.armL.rotation.x = hit ? -0.9 + swing * 0.45 : -0.15;
      p.userData.armR.rotation.x = hit ? -0.9 - swing * 0.45 : -0.15;
    }
  });
  renderer.render(scene, camera);
  placeLabels();
}
window.addEventListener('resize', resize);
requestAnimationFrame(frame);
