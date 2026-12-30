import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { totalUnits, canAdd, fillsMeasure, equalsQuarterByTwoEighths, matchesDanceOrder } from './model.mjs';

const I18N = {
    zh: {
      doc: '分数节拍屋 · KidsLab',
      back: '返回平台',
      title: '分数节拍屋',
      soundOff: '关闭声音',
      soundOn: '打开声音',
      themeLabel: '切换主题',
      missionsLabel: '关卡',
      wheelLabel: '八格节拍唱片',
      trackLabel: '你的节拍小节',
      paletteLabel: '节拍块',
      addHalf: '加入二分之一拍',
      addQuarter: '加入四分之一拍',
      addEighth: '加入八分之一拍',
      total: '这一小节',
      oneMeasure: '一小节',
      target: '目标',
      yours: '你的',
      sampleDesk: '节拍采样台',
      chooseBeat: '选一个音色块',
      half: '大鼓 · 4 格',
      quarter: '拍手 · 2 格',
      eighth: '沙锤 · 1 格',
      dropHint: '点击节拍块，或拖到唱片上',
      play: '试听',
      check: '检查节奏',
      next: '下一关',
      undo: '撤回',
      clear: '清空',
      hint: '提示',
      finalKicker: '三间节拍房全部点亮',
      finalTitle: '全场节拍制作人！',
      finalText: '你把分数拼成了完整的一小节，还听出了 1/4 和 2/8 一样长。',
      playAgain: '再编一首',
      mission1Kicker: '热身排练',
      mission1Title: '把一小节拼满',
      mission1Text: '一圈是 1。用节拍块刚好铺满 8 格。',
      mission2Kicker: '等值对拍',
      mission2Title: '让两条节奏一样长',
      mission2Text: '上面是 1/4。用两个 1/8 拼出同样长度。',
      mission3Kicker: '主舞台演出',
      mission3Title: '点亮蹦迪房',
      mission3Text: '按 1/4、1/8、1/8、1/2 排序，再试听。',
      missionLabel: (n, title) => `第 ${n} 关：${title}`,
      lockedMission: '先完成前一关',
      ready1: '点一个节拍块，把它送进唱片！',
      ready2: '目标是 1/4。试着用更小的 1/8 拍拼出来。',
      ready3: '按指定顺序编曲，再按试听让动物乐队开演。',
      added: (fraction) => `加入 ${fraction} 拍，还可以继续拼。`,
      full: '刚好填到 1！现在检查这一小节。',
      overflow: '这个节拍放不下，一小节不能超过 1。',
      empty: '唱片还是空的，先加入一个节拍。',
      cleared: '唱片清空了，重新编一段吧。',
      undone: '撤回最后一个节拍。',
      cannotUndo: '还没有可以撤回的节拍。',
      playedEmpty: '先放进节拍，乐队才有东西可演。',
      playing: '节奏开演！看每一格依次亮起来。',
      mission1Wrong: (left) => `还差 ${left}/8 才是一整小节。`,
      mission1Done: '太准了！这些分数合起来正好是一整小节。',
      mission2Wrong: '还不一样长。1/4 要占两格，再补一个 1/8。',
      mission2Done: '听起来一样长：1/4 = 2/8！',
      mission3Wrong: '总长可能对了，但顺序还要是 1/4、1/8、1/8、1/2。',
      mission3NeedPlay: '节奏拼对了！先按试听，让乐队真正演一次。',
      mission3Done: '完美编曲！四段分数合起来就是 1。',
      hint1: '把每个节拍都换成八分之一：1/2 是 4 格，1/4 是 2 格。',
      hint2: '一个 1/4 占 2 格；两个 1/8 也占 2 格。',
      hint3: '先拍手，再摇两下沙锤，最后放进占半圈的大鼓。',
      equationOpen: (sum) => `${sum}/8 / 1`,
      fractionWhole: '1',
      fractionUnits: (units) => `${units}/8`,
      blockLabel: (fraction, name) => `${fraction} ${name}`,
      kick: '大鼓',
      clap: '拍手',
      shaker: '沙锤',
      guidedDemo: '完整演示', demoWhatTag: '这是什么', demoHowTag: '怎么玩', demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始玩',
      demo: [
        { title: '第 1 步：一小节唱片', what: '舞台中央的唱片是一整小节，约定为 1，一圈分成 8 格。', how: '看右边的节拍块：1/2 占 4 格，1/4 占 2 格，1/8 占 1 格。' },
        { title: '第 2 步：拼满一小节', what: '把分数块接在一起，总长刚好等于 1 才算拼满。', how: '例如 1/2 加两个 1/4。放不下时会提示超出一小节。' },
        { title: '第 3 步：一样长的分数', what: '第二关的目标是 1/4，它和两个 1/8 一样长。', how: '放入八分之一拍，比较你的节奏和目标是否一样长。' },
        { title: '第 4 步：听出等值', what: '1/4 = 2/8，因为它们都占两格。', how: '补上第二个 1/8，再按检查节奏。' },
        { title: '第 5 步：按顺序演出', what: '第三关要按 1/4、1/8、1/8、1/2 的顺序编好，并先试听。', how: '顺序对了还要按试听，乐队才会把这一小节演完。然后开始玩。' },
      ],

    },
    en: {
      doc: 'Fraction Beat House · KidsLab',
      back: 'Back to platform',
      title: 'Fraction Beat House',
      soundOff: 'Turn sound off',
      soundOn: 'Turn sound on',
      themeLabel: 'Switch theme',
      missionsLabel: 'Missions',
      wheelLabel: 'Eight-step beat record',
      trackLabel: 'Your rhythm measure',
      paletteLabel: 'Beat blocks',
      addHalf: 'Add a one-half beat',
      addQuarter: 'Add a one-quarter beat',
      addEighth: 'Add a one-eighth beat',
      total: 'This measure',
      oneMeasure: 'one measure',
      target: 'Target',
      yours: 'Yours',
      sampleDesk: 'BEAT SAMPLE DESK',
      chooseBeat: 'Choose a sound block',
      half: 'Kick · 4 steps',
      quarter: 'Clap · 2 steps',
      eighth: 'Shaker · 1 step',
      dropHint: 'Click a beat, or drag it onto the record',
      play: 'Play',
      check: 'Check groove',
      next: 'Next mission',
      undo: 'Undo',
      clear: 'Clear',
      hint: 'Hint',
      finalKicker: 'ALL THREE BEAT ROOMS ARE LIT',
      finalTitle: 'Head Beat Producer!',
      finalText: 'You built a complete measure from fractions and heard that 1/4 lasts exactly as long as 2/8.',
      playAgain: 'Make another',
      mission1Kicker: 'WARM-UP ROOM',
      mission1Title: 'Fill One Measure',
      mission1Text: 'The ring is 1. Fill all 8 steps with beat blocks.',
      mission2Kicker: 'EQUAL-BEAT ROOM',
      mission2Title: 'Make Both Grooves Equal',
      mission2Text: 'Top is 1/4. Match it with two 1/8 beats.',
      mission3Kicker: 'MAIN STAGE',
      mission3Title: 'Light the Dance House',
      mission3Text: 'Build 1/4, 1/8, 1/8, 1/2 in order. Then Play.',
      missionLabel: (n, title) => `Mission ${n}: ${title}`,
      lockedMission: 'Finish the previous mission first',
      ready1: 'Tap a beat block and send it into the record!',
      ready2: 'The target is 1/4. Try building it from smaller 1/8 beats.',
      ready3: 'Build the requested order, then press Play for the animal band.',
      added: (fraction) => `${fraction} beat added. Keep building.`,
      full: 'Exactly 1! Check your completed measure.',
      overflow: 'That beat will not fit. One measure cannot be more than 1.',
      empty: 'The record is empty. Add a beat first.',
      cleared: 'Record cleared. Build a fresh groove.',
      undone: 'Last beat removed.',
      cannotUndo: 'There is no beat to undo yet.',
      playedEmpty: 'Add a beat before asking the band to play.',
      playing: 'The groove is live! Watch every step light up.',
      mission1Wrong: (left) => `${left}/8 of the measure is still empty.`,
      mission1Done: 'Right on the beat! These fractions make exactly one measure.',
      mission2Wrong: 'Not equal yet. A 1/4 takes two steps, so add one more 1/8.',
      mission2Done: 'They last the same: 1/4 = 2/8!',
      mission3Wrong: 'The total may be right, but the order must be 1/4, 1/8, 1/8, 1/2.',
      mission3NeedPlay: 'The groove is correct! Press Play so the band performs it once.',
      mission3Done: 'Perfect mix! All four fractions add up to 1.',
      hint1: 'Think in eighths: 1/2 is 4 steps, and 1/4 is 2 steps.',
      hint2: 'One 1/4 takes 2 steps. Two 1/8 beats also take 2 steps.',
      hint3: 'Clap first, shake twice, then finish with the half-ring kick.',
      equationOpen: (sum) => `${sum}/8 / 1`,
      fractionWhole: '1',
      fractionUnits: (units) => `${units}/8`,
      blockLabel: (fraction, name) => `${fraction} ${name}`,
      kick: 'kick',
      clap: 'clap',
      shaker: 'shaker',
      guidedDemo: 'Guided demo', demoWhatTag: 'What is this', demoHowTag: 'How to play', demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Start',
      demo: [
        { title: 'Step 1: One measure', what: 'The record on stage is one whole measure, called 1, split into 8 steps.', how: 'Look at the blocks: 1/2 takes 4 steps, 1/4 takes 2, and 1/8 takes 1.' },
        { title: 'Step 2: Fill the measure', what: 'Join fraction blocks until their total length is exactly 1.', how: 'For example, 1/2 plus two 1/4 beats. A block that does not fit is rejected.' },
        { title: 'Step 3: Equal lengths', what: 'Mission 2 targets 1/4, which lasts as long as two 1/8 beats.', how: 'Add eighth-note beats and compare your groove with the target.' },
        { title: 'Step 4: Hear the equivalence', what: '1/4 = 2/8 because both take two steps.', how: 'Add the second 1/8, then check the groove.' },
        { title: 'Step 5: Play in order', what: 'Mission 3 needs 1/4, 1/8, 1/8, 1/2 in that order, and a listen first.', how: 'After the order is right, press Play so the band performs it. Then start playing.' },
      ],

    },
  };

  

const MISSIONS = [
  { kicker: 'mission1Kicker', title: 'mission1Title', text: 'mission1Text', ready: 'ready1' },
  { kicker: 'mission2Kicker', title: 'mission2Title', text: 'mission2Text', ready: 'ready2' },
  { kicker: 'mission3Kicker', title: 'mission3Title', text: 'mission3Text', ready: 'ready3' },
];
const BEATS = {
  4: { fraction: '1/2', kind: 'kick', color: 0xe07a3d },
  2: { fraction: '1/4', kind: 'clap', color: 0x3d8fd6 },
  1: { fraction: '1/8', kind: 'shaker', color: 0x8b5cf6 },
};
const SAVE_KEY = 'kidslab.fraction-beats';
const SOUND_KEY = 'kidslab.sound.muted';
const $ = (s) => document.querySelector(s);
const el = {
  course: $('.course'),
  missionNumber: $('#missionNumber'),
  missionKicker: $('#missionKicker'),
  missionTitle: $('#missionTitle'),
  missionText: $('#missionText'),
  nav: $('#missionNav'),
  status: $('#status'),
  fractionTotal: $('#fractionTotal'),
  palette: $('#beatPalette'),
  track: $('#measureTrack'),
  targetRow: $('#targetRow'),
  targetTrack: $('#targetTrack'),
  equation: $('#equation'),
  play: $('#playBtn'),
  check: $('#checkBtn'),
  next: $('#nextBtn'),
  undo: $('#undoBtn'),
  clear: $('#clearBtn'),
  hint: $('#hintBtn'),
  soundBtn: $('#soundBtn'),
  theme: $('#themeBtn'),
  langBtn: $('#langBtn'),
  modal: $('#completeModal'),
  playAgain: $('#playAgainBtn'),
};

let t = (key) => key;
let lang = 'zh';
let missionIndex = 0;
let unlocked = 0;
let completed = new Set();
let beatsByMission = [[], [], []];
let playedFinal = false;
let statusMessage = { key: 'ready1', args: [], tone: '' };
let playTimer = 0;
let playStep = -1;
let demo = { active: false, step: 0 };

try {
  const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
  unlocked = Math.min(2, Math.max(0, Number(saved.unlocked) || 0));
  completed = new Set(Array.isArray(saved.completed) ? saved.completed.filter((n) => Number.isInteger(n) && n >= 0 && n < 3) : []);
} catch {}

const sound = {
  muted: false,
  context: null,
  ensure() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    this.context ||= new AudioContextClass();
    if (this.context.state === 'suspended') this.context.resume().catch(() => {});
    return this.context;
  },
  play(kind) {
    if (this.muted) return;
    const context = this.ensure();
    if (!context) return;
    const freq = { kick: 90, clap: 420, shaker: 1800, error: 140, success: 620, complete: 740, tap: 360 }[kind] || 360;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = kind === 'shaker' ? 'square' : 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, context.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.16);
    osc.connect(gain).connect(context.destination);
    osc.start();
    osc.stop(context.currentTime + 0.18);
  },
};
try { sound.muted = localStorage.getItem(SOUND_KEY) === 'true'; } catch {}

function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ unlocked, completed: [...completed] })); } catch {}
}
function currentBeats() { return beatsByMission[missionIndex]; }
function setStatus(key, args = [], tone = '') { statusMessage = { key, args, tone }; }
function statusText() { return t(statusMessage.key, ...statusMessage.args); }

function fractionForTotal(units) {
  if (units === 0) return '0';
  if (units === 8) return t('fractionWhole');
  if (units === 4) return '1/2';
  if (units === 2) return '1/4';
  if (units === 1) return '1/8';
  if (units === 6) return '3/4';
  return units + '/8';
}

function addBeat(units) {
  if (demo.active) return;
  const beats = currentBeats();
  if (!canAdd(beats, units)) {
    sound.play('error');
    setStatus('overflow', [], 'bad');
    render();
    return;
  }
  beats.push(units);
  playedFinal = false;
  sound.play(BEATS[units].kind);
  setStatus(totalUnits(beats) === 8 ? 'full' : 'added', totalUnits(beats) === 8 ? [] : [BEATS[units].fraction], totalUnits(beats) === 8 ? 'good' : '');
  render();
}
function clearPlayback() {
  clearTimeout(playTimer);
  playTimer = 0;
  playStep = -1;
}
function playSequence() {
  clearPlayback();
  if (!currentBeats().length) {
    sound.play('error');
    setStatus('playedEmpty', [], 'bad');
    render();
    return;
  }
  setStatus('playing', [], 'good');
  playedFinal = missionIndex === 2;
  const events = [];
  let cursor = 0;
  currentBeats().forEach((units) => { events.push({ step: cursor, kind: BEATS[units].kind }); cursor += units; });
  let step = 0;
  const tick = () => {
    playStep = step;
    const event = events.find((item) => item.step === step);
    if (event) sound.play(event.kind);
    rebuildScene();
    step += 1;
    if (step < 8) playTimer = setTimeout(tick, 145);
    else playTimer = setTimeout(() => { playStep = -1; rebuildScene(); }, 220);
  };
  tick();
  renderStatusOnly();
}
function renderStatusOnly() {
  el.status.textContent = statusText();
}
function markMissionDone(messageKey) {
  completed.add(missionIndex);
  unlocked = Math.max(unlocked, Math.min(2, missionIndex + 1));
  save();
  sound.play(missionIndex === 2 ? 'complete' : 'success');
  setStatus(messageKey, [], 'good');
  render();
  if (missionIndex < 2) {
    el.next.hidden = false;
    el.next.focus();
  } else {
    window.cool?.complete?.();
    showComplete();
  }
}
function checkMission() {
  const beats = currentBeats();
  const total = totalUnits(beats);
  if (missionIndex === 0) {
    if (!fillsMeasure(beats)) {
      sound.play('error');
      setStatus(total === 0 ? 'empty' : 'mission1Wrong', total === 0 ? [] : [8 - total], 'bad');
      render();
      return;
    }
    markMissionDone('mission1Done');
    return;
  }
  if (missionIndex === 1) {
    if (!equalsQuarterByTwoEighths(beats)) {
      sound.play('error');
      setStatus('mission2Wrong', [], 'bad');
      render();
      return;
    }
    markMissionDone('mission2Done');
    return;
  }
  if (!matchesDanceOrder(beats)) {
    sound.play('error');
    setStatus('mission3Wrong', [], 'bad');
    render();
    return;
  }
  if (!playedFinal) {
    sound.play('error');
    setStatus('mission3NeedPlay', [], 'bad');
    render();
    return;
  }
  markMissionDone('mission3Done');
}
function switchMission(index) {
  if (index > unlocked) return;
  clearPlayback();
  missionIndex = index;
  playedFinal = false;
  statusMessage = { key: MISSIONS[index].ready, args: [], tone: '' };
  el.next.hidden = true;
  render();
}
function showComplete() {
  clearPlayback();
  el.modal.hidden = false;
  el.course.inert = true;
  el.playAgain.focus();
}
function restartAll() {
  missionIndex = 0;
  unlocked = 0;
  completed = new Set();
  beatsByMission = [[], [], []];
  playedFinal = false;
  statusMessage = { key: 'ready1', args: [], tone: '' };
  save();
  el.modal.hidden = true;
  el.course.inert = false;
  el.next.hidden = true;
  render();
}

const canvas = $('#stage');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('#nogl').hidden = false; }
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x2a1838);
const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80);
function detectSoftware() {
  try {
    const gl = renderer.getContext();
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
    return /swiftshader|llvmpipe|software/i.test(name);
  } catch { return false; }
}
const softwareGL = renderer ? detectSoftware() : false;
if (renderer) {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = false;
  if (!softwareGL) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  }
}
scene.add(new THREE.HemisphereLight(0xffe6c8, 0x3a2048, 1.1));
const key = new THREE.DirectionalLight(0xfff2d2, 1.4);
key.position.set(-3, 7, 5);
scene.add(key);
const rim = new THREE.PointLight(0xff7ad9, 1.2, 16);
rim.position.set(3, 3, 2);
scene.add(rim);

function mat(color, extra = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.08, ...extra }); }
function box(parent, w, h, d, color, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
const room = new THREE.Group();
scene.add(room);
const floor = box(room, 18, 0.3, 14, 0x3a2234, 0, -0.2, 0);
floor.material = mat(0x4a2c40, { roughness: 0.22, metalness: 0.35 });
box(room, 18, 7, 0.3, 0x3b2148, 0, 3.2, -5.4);
// speakers
[-3.6, 3.6].forEach((x) => {
  box(room, 1.35, 2.3, 1.05, 0x2a2030, x, 1.25, -3.6);
  box(room, 1.15, 2.05, 0.06, 0x1a1420, x, 1.25, -3.05);
  [[1.75, 0.28], [0.85, 0.42]].forEach(([y, r]) => {
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, 0.1, 22), mat(0x111018, { roughness: 0.35 }));
    cone.rotation.x = Math.PI / 2;
    cone.position.set(x, y, -2.98);
    room.add(cone);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.72, 0.035, 8, 22), mat(0xc9a36a, { metalness: 0.5, roughness: 0.3 }));
    ring.position.set(x, y, -2.92);
    room.add(ring);
  });
  for (let i = 0; i < 5; i++) {
    box(room, 0.9, 0.025, 0.03, 0x6d5a48, x, 0.42 + i * 0.08, -2.96);
  }
});
const disco = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 1), mat(0xe7f0ff, { metalness: 0.75, roughness: 0.12 }));
disco.position.set(0, 2.15, -1.9);
room.add(disco);
const discoCord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 6), mat(0xd8c7a2));
discoCord.position.set(0, 2.85, -1.9);
room.add(discoCord);
[[-2.2, 0xff6fa8], [2.2, 0x6fd0ff], [0, 0xffe08a]].forEach(([x, color]) => {
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.28, 12), mat(0x2a2030));
  lamp.position.set(x, 3.35, -3.3);
  room.add(lamp);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(0.7, 2.4, 16, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.set(x * 0.6, 2.0, -1.6);
  beam.rotation.x = 0.35;
  room.add(beam);
  const light = new THREE.PointLight(color, 0.8, 8);
  light.position.set(x, 3.1, -2.6);
  scene.add(light);
});

const stage = new THREE.Group();
scene.add(stage);
const platter = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.7, 0.28, 48), mat(0x1a1a22, { roughness: 0.35, metalness: 0.2 }));
platter.position.y = 0.35;
stage.add(platter);
const vinyl = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.35, 0.08, 64), mat(0x14141c, { roughness: 0.28 }));
vinyl.position.y = 0.52;
stage.add(vinyl);
const labelDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.04, 32), mat(0xf2c14e, { roughness: 0.4 }));
labelDisc.position.y = 0.58;
stage.add(labelDisc);

const beatGroup = new THREE.Group();
stage.add(beatGroup);
const animals = new THREE.Group();
scene.add(animals);

function animal(color, x, z, kind) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.48, 18, 14), mat(color, { roughness: 0.55 }));
  body.scale.set(1, 1.15, 0.9);
  body.position.y = 0.7;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 14), mat(color, { roughness: 0.5 }));
  head.position.y = 1.35;
  g.add(head);
  [-0.14, 0.14].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), mat(0xfffdf8));
    eye.position.set(ex, 1.4, 0.3);
    g.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), mat(0x1a1a22));
    pupil.position.set(ex, 1.4, 0.36);
    g.add(pupil);
  });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), mat(0x3a2030));
  nose.position.set(0, 1.28, 0.34);
  g.add(nose);
  if (kind === 'bear') {
    [-0.24, 0.24].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), mat(color));
      ear.position.set(ex, 1.66, 0);
      g.add(ear);
    });
  } else {
    [-0.16, 0.16].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.32, 8), mat(color));
      ear.position.set(ex, 1.72, 0);
      g.add(ear);
    });
  }
  g.position.set(x, 0, z);
  animals.add(g);
  return g;
}
const band = [];
band.push(animal(0xc9844a, -3.15, 1.55, 'bear'));
band.push(animal(0xe08a3c, 0.05, 3.15, 'fox'));
band.push(animal(0xf2f0ea, 3.15, 1.55, 'rabbit'));
function drum(parent) {
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.32, 18), mat(0xc44536));
  body.position.set(0, 0.42, 0.62);
  parent.add(body);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.04, 18), mat(0xf6e7c8));
  head.position.set(0, 0.6, 0.62);
  parent.add(head);
}
function claps(parent) {
  [-0.22, 0.22].forEach((x) => {
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), mat(0xf0c2a0));
    hand.scale.set(1, 0.6, 1.2);
    hand.position.set(x, 0.85, 0.55);
    parent.add(hand);
  });
}
function shaker(parent) {
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.42, 10), mat(0xd8b15a));
  body.position.set(0.42, 0.95, 0.35);
  body.rotation.z = 0.4;
  parent.add(body);
}
drum(band[0]);
claps(band[1]);
shaker(band[2]);

const labelRoot = $('#labels');
let labels = [];
function clearLabels() { labels.splice(0).forEach((item) => item.node.remove()); }
function addLabel(text, x, y, z) {
  const node = document.createElement('div');
  node.className = 'scene-label';
  node.textContent = text;
  labelRoot.appendChild(node);
  const object = new THREE.Object3D();
  object.position.set(x, y, z);
  stage.add(object);
  labels.push({ node, object });
}

function rebuildScene() {
  beatGroup.clear();
  clearLabels();
  const beats = currentBeats();
  let cursor = 0;
  beats.forEach((units) => {
    const start = cursor;
    cursor += units;
    const mid = (start + units / 2) / 8;
    const angle = mid * Math.PI * 2 - Math.PI / 2;
    const radius = 1.45;
    const shape = new THREE.Shape();
    const a0 = (start / 8) * Math.PI * 2 - Math.PI / 2;
    const a1 = ((start + units) / 8) * Math.PI * 2 - Math.PI / 2;
    shape.moveTo(0, 0);
    shape.absarc(0, 0, 2.15, a0, a1, false);
    shape.lineTo(0, 0);
    const gap = 0.045;
    const shapeGap = new THREE.Shape();
    shapeGap.moveTo(0, 0);
    shapeGap.absarc(0, 0, 2.12, a0 + gap, a1 - gap, false);
    shapeGap.lineTo(0, 0);
    const wedge = new THREE.Mesh(new THREE.ExtrudeGeometry(shapeGap, { depth: 0.14, bevelEnabled: false, curveSegments: 18 }), mat(BEATS[units].color, { roughness: 0.32 }));
    wedge.rotation.x = -Math.PI / 2;
    wedge.position.y = 0.58;
    beatGroup.add(wedge);
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 2.08), mat(0x120c10));
    seam.position.set(Math.cos(a0) * 1.02, 0.76, Math.sin(a0) * 1.02);
    seam.rotation.y = -a0 + Math.PI / 2;
    beatGroup.add(seam);
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.06, 0.38), mat(i === playStep ? 0xfff4b0 : 0x2a1c22));
    tick.position.set(Math.cos(a) * 1.92, 0.80, Math.sin(a) * 1.92);
    tick.rotation.y = -a + Math.PI / 2;
    beatGroup.add(tick);
  }
  addLabel(lang === 'zh' ? '一小节 = 1' : 'One measure = 1', 0, 1.15, 0);
  if (missionIndex === 1) addLabel(lang === 'zh' ? '目标 1/4' : 'Target 1/4', 0, 1.55, -1.6);
}

function applyCamera() {
  const portrait = innerWidth / innerHeight < 0.85;
  const w = innerWidth;
  const usable = (w > 960 ? $('#sidePanel').getBoundingClientRect().left : w) / w;
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const span = portrait ? 4.7 : 4.6;
  const byWidth = span / (tanV * camera.aspect * usable);
  const byHeight = (portrait ? 5.6 : 4.2) / tanV;
  const dist = Math.max(byWidth, byHeight);
  const elevation = portrait ? 0.92 : 0.72;
  const dir = new THREE.Vector3(0, Math.sin(elevation), Math.cos(elevation));
  const up = new THREE.Vector3(0, Math.cos(elevation), -Math.sin(elevation));
  const screenX = usable / 2;
  const screenY = portrait ? 0.34 : 0.52;
  const look = new THREE.Vector3(0, 0.5, 0.4);
  look.x += (0.5 - screenX) * 2 * dist * tanV * camera.aspect;
  look.addScaledVector(up, (screenY - 0.5) * 2 * dist * tanV);
  camera.position.copy(look).addScaledVector(dir, dist);
  camera.lookAt(look);
}
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  if (renderer) {
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, softwareGL ? 0.75 : 2));
    renderer.setSize(innerWidth, innerHeight, false);
  }
  applyCamera();
  updateLabels();
}
function updateLabels() {
  const panelLeft = innerWidth > 960 ? $('#sidePanel').getBoundingClientRect().left : innerWidth;
  const panelTop = innerWidth > 960 ? innerHeight : $('#sidePanel').getBoundingClientRect().top;
  labels.forEach((item) => {
    const pos = new THREE.Vector3();
    item.object.getWorldPosition(pos);
    pos.project(camera);
    const x = (pos.x * 0.5 + 0.5) * innerWidth;
    const y = (-pos.y * 0.5 + 0.5) * innerHeight;
    item.node.hidden = pos.z > 1 || x < 8 || x > panelLeft - 8 || y < 68 || y > panelTop - 6;
    item.node.style.left = x + 'px';
    item.node.style.top = y + 'px';
  });
}

function makeBlock(units, target = false) {
  const beat = BEATS[units];
  const block = document.createElement('div');
  block.className = 'beat-block';
  block.style.flex = '0 0 ' + (units * 12.5) + '%';
  block.style.background = '#' + beat.color.toString(16).padStart(6, '0');
  block.textContent = target ? t('target') : beat.fraction;
  return block;
}
function renderNav() {
  el.nav.innerHTML = '';
  MISSIONS.forEach((mission, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'mission-btn' + (index === missionIndex ? ' current' : '') + (completed.has(index) ? ' done' : '');
    button.textContent = String(index + 1).padStart(2, '0');
    button.disabled = index > unlocked;
    button.setAttribute('aria-label', button.disabled ? t('lockedMission') : t('missionLabel', index + 1, t(mission.title)));
    button.addEventListener('click', () => switchMission(index));
    el.nav.appendChild(button);
  });
}
function render() {
  const mission = MISSIONS[missionIndex];
  el.missionNumber.textContent = String(missionIndex + 1).padStart(2, '0');
  el.missionKicker.textContent = t(mission.kicker);
  el.missionTitle.textContent = t(mission.title);
  el.missionText.textContent = t(mission.text);
  el.status.textContent = statusText();
  el.nav.setAttribute('aria-label', t('missionsLabel'));
  el.palette.querySelector('[data-units="4"]').setAttribute('aria-label', t('addHalf'));
  el.palette.querySelector('[data-units="2"]').setAttribute('aria-label', t('addQuarter'));
  el.palette.querySelector('[data-units="1"]').setAttribute('aria-label', t('addEighth'));
  el.track.replaceChildren(...currentBeats().map((units) => makeBlock(units)));
  el.targetTrack.replaceChildren();
  el.targetRow.hidden = missionIndex !== 1;
  if (missionIndex === 1) el.targetTrack.append(makeBlock(2, true));
  const total = totalUnits(currentBeats());
  el.fractionTotal.textContent = fractionForTotal(total);
  if (missionIndex === 1 && equalsQuarterByTwoEighths(currentBeats()) && statusMessage.key === 'mission2Done') el.equation.textContent = '1/4 = 2/8';
  else el.equation.textContent = total === 8 ? '1' : (total + '/8');
  el.soundBtn.textContent = sound.muted ? '🔇' : '🔊';
  el.soundBtn.setAttribute('aria-pressed', String(sound.muted));
  el.soundBtn.setAttribute('aria-label', t(sound.muted ? 'soundOn' : 'soundOff'));
  renderNav();
  rebuildScene();
  applyCamera();
  updateLabels();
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
  if (i === 0) { missionIndex = 0; beatsByMission = [[], [], []]; }
  if (i === 1) { missionIndex = 0; beatsByMission = [[4, 2, 2], [], []]; }
  if (i === 2) { missionIndex = 1; beatsByMission = [[4, 2, 2], [1], []]; }
  if (i === 3) { missionIndex = 1; beatsByMission = [[4, 2, 2], [1, 1], []]; setStatus('mission2Done'); }
  if (i === 4) { missionIndex = 2; beatsByMission = [[4, 2, 2], [1, 1], [2, 1, 1, 4]]; }
  el.next.hidden = true;
  render();
}
function startDemo() { demo.active = true; $('#demoCard').hidden = false; applyDemoStep(0); }
function stopDemo() { demo.active = false; $('#demoCard').hidden = true; restartAll(); }

el.palette.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-units]');
  if (button) addBeat(Number(button.dataset.units));
});
el.play.addEventListener('click', playSequence);
el.check.addEventListener('click', checkMission);
el.next.addEventListener('click', () => switchMission(Math.min(2, missionIndex + 1)));
el.undo.addEventListener('click', () => {
  const beats = currentBeats();
  if (!beats.length) { setStatus('cannotUndo'); render(); return; }
  beats.pop();
  playedFinal = false;
  setStatus('undone');
  render();
});
el.clear.addEventListener('click', () => {
  beatsByMission[missionIndex] = [];
  playedFinal = false;
  setStatus('cleared');
  render();
});
el.hint.addEventListener('click', () => {
  setStatus(['hint1', 'hint2', 'hint3'][missionIndex]);
  sound.play('tap');
  render();
});
el.soundBtn.addEventListener('click', () => {
  sound.muted = !sound.muted;
  try { localStorage.setItem(SOUND_KEY, String(sound.muted)); } catch {}
  render();
});
el.langBtn.addEventListener('click', () => window.cool.preferences.toggleLang());
el.theme.addEventListener('click', () => window.cool.preferences.toggleTheme());
el.playAgain.addEventListener('click', restartAll);
$('#demoBtn').addEventListener('click', () => demo.active ? stopDemo() : startDemo());
$('#demoCloseBtn').addEventListener('click', stopDemo);
$('#demoPrevBtn').addEventListener('click', () => { if (demo.step > 0) applyDemoStep(demo.step - 1); });
$('#demoNextBtn').addEventListener('click', () => { if (demo.step >= 4) stopDemo(); else applyDemoStep(demo.step + 1); });
addEventListener('resize', resize);

window.cool.bindI18n(I18N, {
  onChange({ t: translate, lang: next, theme }) {
    t = translate;
    lang = next;
    document.title = t('doc');
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    el.langBtn.textContent = lang === 'zh' ? 'EN' : '中';
    el.theme.textContent = theme === 'light' ? '🌙' : '☀️';
    document.querySelectorAll('[data-t]').forEach((node) => {
      const value = I18N[lang][node.dataset.t];
      if (typeof value === 'string') node.textContent = value;
    });
    render();
  },
});

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  last = now;
  if (!softwareGL) {
    disco.rotation.y = now / 1400;
    stage.rotation.y = playStep >= 0 ? playStep * 0.02 : Math.sin(now / 2400) * 0.03;
  }
  band.forEach((member, index) => {
    member.position.y = playStep >= 0 ? Math.abs(Math.sin(now / 145 + index)) * 0.12 : 0;
    member.rotation.z = playStep >= 0 ? Math.sin(now / 180 + index) * 0.06 : 0;
  });
  renderer.render(scene, camera);
  updateLabels();
}
resize();
render();
requestAnimationFrame(frame);
