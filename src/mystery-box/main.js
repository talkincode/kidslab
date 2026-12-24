import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import {
  SENSES, OBJECTS, createState, setMode, probe, guess, newCase, resetCase,
  makerSetObject, makerToggleClue, makerRemaining, minimalClues, confuseSet, sharers, visualState,
} from './model.mjs';

/* ================= Preferences & Storage ================= */
const SAVE_KEY = 'kidslab.mystery-box';
const MUTE_KEY = 'kidslab.sound.muted';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function readJSON(key) {
  try { const v = JSON.parse(localStorage.getItem(key) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
}
let soundOn = true;
try { soundOn = localStorage.getItem(MUTE_KEY) !== 'true'; } catch { /* ignore */ }
let lang = window.cool?.preferences?.lang || (localStorage.getItem('kidslab.lang') === 'en' ? 'en' : 'zh');
if (lang !== 'en') lang = 'zh';
let theme = window.cool?.preferences?.theme || (localStorage.getItem('kidslab.theme') === 'dark' ? 'dark' : 'light');
if (theme !== 'dark') theme = 'light';

/* ================= I18N ================= */
const I18N = {
  zh: {
    doc: '📦 神秘盒子 · KidsLab', back: '返回平台', title: '神秘盒子', demoStart: '完整演示', demoStop: '退出演示',
    controls: '侦探台', panelTitle: '侦探台',
    hudMode: '模式', hudClues: '线索 / 回合', hudLeft: '还在的嫌疑物',
    modeDetective: '🔎 侦探档案', modeMaker: '🎁 反向造箱', modeConfuse: '👯 混淆项对照',
    modeNames: { detective: '侦探档案', maker: '反向造箱', confuse: '混淆项对照' },
    caseFile: '五感侦探档案', makerFile: '反向造箱工坊', confuseFile: '混淆项对照台',
    mission: '盒子里是什么？找线索，再选择！',
    makerMission: '你来藏东西，挑线索考考机器人侦探！',
    confuseMission: '同一种特征可能属于两个物品，组合证据才可靠。',
    senseLabel: '感官探测器（每种只能用一次）', makerSenseLabel: '给机器人侦探留下哪些线索？',
    listen: '听一听', touch: '摸一摸', smell: '闻一闻', shadow: '照剪影',
    suspectFile: '嫌疑物图鉴 · 证据指向谁？', remaining: '还在',
    makerPick: '挑一件东西藏进盒子', confusePick: '选一个物品', confuseSense: '选一种感官，看看谁和它一样',
    xray: 'X 光透视', newCase: '换一个盒子', hint: '💡 给我一点提示',
    solved: '破案', nextCase: '下一只神秘盒子 →',
    camHero: '全景', camBox: '盒子', camBoard: '嫌疑台', camTop: '俯瞰',
    camHint: '拖拽旋转 3D 侦探工坊 · 滚轮缩放 · 点嫌疑台上的物品提交答案',
    demoWhatTag: '这是什么', demoHowTag: '怎么玩', demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始探案',
    emptyEvidence: '待取证',
    start: '点一种感官，看谁被证据排除。',
    boxHint: '先不能开盒！小侦探要用证据说话。',
    ready: '只剩一个嫌疑物了！点它提交你的答案。',
    magic: '沙沙声 + 刺刺的触感——两条证据一起指向刺猬！',
    eliminated: (count) => '这条证据排除了 ' + count + ' 个嫌疑物。继续取证，或点一个猜猜看！',
    noElimination: '这条证据暂时没排除谁。换一种感官，证据会更清楚。',
    wrong: (name) => '不是' + name + '！它“咚”地跳出嫌疑名单。证据还在，继续找。',
    winTitle: (name) => '是' + name + '！',
    winText: (count) => count <= 2 ? '只用 ' + count + ' 条证据就锁定目标，超级观察员！' : '你把 ' + count + ' 条证据拼在一起，找到了最可靠的答案。',
    idle: '小提示：同一种特征可能属于两个物品，试着组合两条不同证据。',
    hintDetective: '先听一听或摸一摸，再换另一种感官。两条不同的证据常常就能锁定答案。',
    makerStart: '挑一件东西藏进盒子，再决定留下哪几条线索。',
    makerPicked: (name) => '盒子里藏好了' + name + '。现在挑线索：机器人侦探只能用你留下的线索。',
    makerUnique: '只剩 1 个可能——这些线索足够让机器人侦探确定答案！',
    makerAmbiguous: (count) => '还有 ' + count + ' 个可能。再加一条不同的线索试试。',
    makerNoClue: '还没留线索：8 个嫌疑物都有可能。',
    makerBest: (list) => '最少线索参考：' + list,
    confuseStart: '选一个物品和一种感官，看看有谁和它特征相同。',
    confuseShow: (name, sense, trait, others) => others.length
      ? name + '的' + sense + '是“' + trait + '”，' + others.join('、') + '也一样。只凭这一条还分不开，需要再找别的证据。'
      : name + '的' + sense + '是“' + trait + '”，别的物品都不是这样——这一条就能认出它！',
    sensorNames: { sound: '声音', touch: '触感', smell: '气味', shadow: '剪影' },
    traits: {
      rustle: '沙沙', quiet: '静静的', ring: '叮当', jingle: '哗啦', squeak: '吱吱',
      spiky: '刺刺', bumpy: '凹凸', cool: '冰凉', smooth: '光滑', soft: '软软',
      earth: '泥土味', sweet: '甜香', none: '没气味', metal: '金属味', rubber: '橡胶味', fabric: '布料味', citrus: '橘子香', forest: '松林味',
      round: '圆滚滚', crown: '尖叶冠', dome: '小圆顶', teeth: '锯齿边', duck: '鸭嘴形', ears: '长耳朵', ball: '圆球形', cone: '小锥形',
    },
    objects: ['刺猬', '菠萝', '铃铛', '钥匙', '橡皮鸭', '布老鼠', '橙子', '松果'],
    boardTitle: '线索记录牌', suspectStage: '嫌疑物展台', peek: '禁止偷看',
    demoSteps: [
      { title: '神秘盒子侦探工坊', what: '工坊中央是一只上锁的黄铜胡桃木盒子，里面藏着一件宝物。左边是感官仪器台，右边是线索记录牌，后面的嫌疑台上站着 8 个候选物品。', how: '不能打开盒子偷看，只能用“听、摸、闻、照剪影”四种感官找证据。拖动画面可以 360° 环视，右上角能切换语言和明暗主题。' },
      { title: '第一条线索：听一听', what: '按下“听一听”，盒子会轻轻震动，里面传出沙沙声。线索记录牌记下“声音：沙沙”。', how: '每用一种感官，和这条证据不符的嫌疑物就会退场变暗。沙沙声排除了大部分候选，但松果也会沙沙响，所以还不能确定。' },
      { title: '组合证据：摸一摸', what: '再按下“摸一摸”，触感是“刺刺的”。沙沙声 + 刺刺的触感，两条证据一起指向刺猬！', how: '同一种特征可能属于两个物品（菠萝也刺刺的），所以要把不同感官的证据组合起来。用的线索越少，侦探星级越高。' },
      { title: '锁定答案，开盒验证', what: '只剩刺猬一个嫌疑物。点它提交答案，盒盖打开，宝物出现，并播放破案庆祝。', how: '猜错也没关系：猜错的嫌疑物会退出名单，已有的证据都还在。破案后可以打开“X 光透视”，看看盒子里的齿轮和机关。' },
      { title: '反向造箱与混淆项', what: '“反向造箱”里你来挑一件东西藏进盒子，再决定给机器人侦探留下哪几条线索；“混淆项对照”展示同一种特征会被哪些物品共享。', how: '试试只留下“触感：刺刺”，看看菠萝和刺猬是不是都还可能；再加一条线索，直到只剩一个。然后就可以开始自己的探案啦！' },
    ],
  },
  en: {
    doc: '📦 Mystery Box · KidsLab', back: 'Back', title: 'Mystery Box', demoStart: 'Guided Demo', demoStop: 'Exit demo',
    controls: 'Detective desk', panelTitle: 'Detective desk',
    hudMode: 'Mode', hudClues: 'Clues / round', hudLeft: 'Suspects left',
    modeDetective: '🔎 Detective', modeMaker: '🎁 Make a box', modeConfuse: '👯 Look-alikes',
    modeNames: { detective: 'Detective file', maker: 'Make a box', confuse: 'Look-alikes' },
    caseFile: 'Senses detective file', makerFile: 'Box maker workshop', confuseFile: 'Look-alike comparison',
    mission: 'What is inside? Gather clues, then choose!',
    makerMission: 'You hide the object and pick clues to test the robot detective!',
    confuseMission: 'Two objects can share one trait. Combine evidence to be sure.',
    senseLabel: 'Sense detectors (each works once)', makerSenseLabel: 'Which clues do you leave for the robot?',
    listen: 'Listen', touch: 'Touch', smell: 'Smell', shadow: 'Shadow',
    suspectFile: 'Suspects · who fits the clues?', remaining: 'left',
    makerPick: 'Pick an object to hide', confusePick: 'Pick an object', confuseSense: 'Pick a sense to see who matches',
    xray: 'X-ray view', newCase: 'Switch the box', hint: '💡 Give me a hint',
    solved: 'SOLVED', nextCase: 'Next mystery box →',
    camHero: 'Overview', camBox: 'Box', camBoard: 'Suspects', camTop: 'Top',
    camHint: 'Drag to orbit the 3D workshop · scroll to zoom · tap a suspect on the stage to answer',
    demoWhatTag: 'What it is', demoHowTag: 'How to play', demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Start investigating',
    emptyEvidence: 'waiting',
    start: 'Pick a sense. Watch suspects drop out.',
    boxHint: 'No peeking yet! A detective needs evidence.',
    ready: 'Only one suspect remains. Tap it to submit your answer!',
    magic: 'Rustling + spiky — those two clues point straight to the hedgehog!',
    eliminated: (count) => 'That clue eliminated ' + count + ' suspect' + (count === 1 ? '' : 's') + '. Gather more evidence or make a guess!',
    noElimination: 'This clue did not eliminate anyone yet. Try another sense.',
    wrong: (name) => 'Not the ' + name + '! It tumbles off the suspect board. Keep investigating.',
    winTitle: (name) => 'It is the ' + name + '!',
    winText: (count) => count <= 2 ? 'Only ' + count + ' clue' + (count === 1 ? '' : 's') + ' needed — super observation!' : 'You combined ' + count + ' clues to reach the most reliable answer.',
    idle: 'Hint: two objects can share one trait. Combine clues from different senses.',
    hintDetective: 'Start by listening or touching, then switch to another sense. Two different clues often pin down the answer.',
    makerStart: 'Pick an object to hide, then decide which clues to leave.',
    makerPicked: (name) => 'The ' + name + ' is hidden. Now pick clues: the robot detective can only use what you leave.',
    makerUnique: 'Only 1 possibility left — these clues are enough for the robot detective!',
    makerAmbiguous: (count) => count + ' possibilities remain. Try adding a different clue.',
    makerNoClue: 'No clues yet: all 8 suspects are possible.',
    makerBest: (list) => 'Fewest clues that work: ' + list,
    confuseStart: 'Pick an object and a sense to see who shares its trait.',
    confuseShow: (name, sense, trait, others) => others.length
      ? 'The ' + name + "'s " + sense.toLowerCase() + ' is "' + trait + '", and so is the ' + others.join(' and the ') + '. One clue is not enough — look for more evidence.'
      : 'The ' + name + "'s " + sense.toLowerCase() + ' is "' + trait + '". No other object matches, so this one clue identifies it!',
    sensorNames: { sound: 'Sound', touch: 'Touch', smell: 'Smell', shadow: 'Shape' },
    traits: {
      rustle: 'rustle', quiet: 'quiet', ring: 'ring', jingle: 'jingle', squeak: 'squeak',
      spiky: 'spiky', bumpy: 'bumpy', cool: 'cool', smooth: 'smooth', soft: 'soft',
      earth: 'earthy', sweet: 'sweet', none: 'no smell', metal: 'metallic', rubber: 'rubbery', fabric: 'fabric', citrus: 'citrus', forest: 'piney',
      round: 'round', crown: 'leafy crown', dome: 'small dome', teeth: 'jagged edge', duck: 'duck shape', ears: 'long ears', ball: 'ball shape', cone: 'cone shape',
    },
    objects: ['hedgehog', 'pineapple', 'bell', 'keys', 'rubber duck', 'toy mouse', 'orange', 'pine cone'],
    boardTitle: 'Clue record board', suspectStage: 'Suspect stage', peek: 'NO PEEKING',
    demoSteps: [
      { title: 'The Mystery Box workshop', what: 'In the middle of the workshop sits a locked brass-and-walnut box with a hidden treasure. On the left is the sense-instrument bench, on the right the clue record board, and behind it the suspect stage with 8 candidate objects.', how: 'You cannot open the box to peek. You can only gather evidence with four senses: listen, touch, smell and shadow. Drag to orbit 360°, and use the top-right buttons for language and light/dark theme.' },
      { title: 'First clue: listen', what: 'Press "Listen". The box rattles and a rustling sound comes from inside. The record board notes "Sound: rustle".', how: 'Each sense makes every suspect that does not match the clue step back and fade. Rustling removes most candidates, but the pine cone rustles too, so it is not certain yet.' },
      { title: 'Combine evidence: touch', what: 'Now press "Touch": it feels spiky. Rustling + spiky — those two clues point straight to the hedgehog!', how: 'One trait can belong to two objects (the pineapple is spiky too), so combine evidence from different senses. Fewer clues means more detective stars.' },
      { title: 'Lock the answer and open the box', what: 'Only the hedgehog remains. Tap it to submit, the lid opens, the treasure appears and the case is celebrated.', how: 'A wrong guess is fine: that suspect leaves the list and your evidence stays. After solving, turn on the "X-ray view" to see the gears and machinery inside.' },
      { title: 'Make a box & look-alikes', what: 'In "Make a box" you choose what to hide and which clues to leave for the robot detective. "Look-alikes" shows which objects share the same trait.', how: 'Try leaving only "Touch: spiky" and see whether both the pineapple and the hedgehog are still possible. Add another clue until only one remains. Then start your own investigation!' },
    ],
  },
};
const T = () => I18N[lang] || I18N.zh;
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const objectName = (i) => T().objects[i];
const traitLabel = (t) => T().traits[t] || t;

const els = {
  scene: $('#scene'), nogl: $('#nogl'),
  demoBtn: $('#demoBtn'), panelToggleBtn: $('#panelToggleBtn'), panelCloseBtn: $('#panelCloseBtn'), sidePanel: $('#sidePanel'),
  soundBtn: $('#soundBtn'), themeBtn: $('#themeBtn'), langBtn: $('#langBtn'),
  hudMode: $('#hudMode'), hudClues: $('#hudClues'), hudLeft: $('#hudLeft'),
  camPresets: $('#camPresets'), modeStrip: $('#modeStrip'),
  missionLabel: $('#missionLabel'), missionTitle: $('#missionTitle'), feedback: $('#feedback'), resetBtn: $('#resetBtn'),
  senseCard: $('#senseCard'), senseLabel: $('#senseLabel'), sensorDock: $('#sensorDock'),
  suspectCard: $('#suspectCard'), suspectGrid: $('#suspectGrid'), remainingText: $('#remainingText'),
  makerCard: $('#makerCard'), makerGrid: $('#makerGrid'), makerInsight: $('#makerInsight'), makerBest: $('#makerBest'),
  confuseCard: $('#confuseCard'), confuseGrid: $('#confuseGrid'), confuseSenses: $('#confuseSenses'), confuseInsight: $('#confuseInsight'),
  actionRow: $('#actionRow'), xrayBtn: $('#xrayBtn'), newCaseBtn: $('#newCaseBtn'), hintBtn: $('#hintBtn'),
  modal: $('#modal'), winEmoji: $('#winEmoji'), modalTitle: $('#modalTitle'), modalText: $('#modalText'), winStars: $('#winStars'), nextBtn: $('#nextBtn'),
  demoCard: $('#demoCard'), demoBadge: $('#demoBadge'), demoProgress: $('#demoProgress'), demoTitle: $('#demoTitle'),
  demoWhat: $('#demoWhat'), demoHow: $('#demoHow'), demoPrevBtn: $('#demoPrevBtn'), demoNextBtn: $('#demoNextBtn'), demoCloseBtn: $('#demoCloseBtn'),
  camHint: $('#camHint'),
};

/* ================= State ================= */
let state = createState(readJSON(SAVE_KEY));
let xray = false;
let modalOpen = false;
let modalTimer = 0;
let idleTimer = 0;
let hintShown = false;
const demo = { active: false, step: 0, autoAdvance: true, timerId: null, saved: null };

function persist() {
  if (demo.active) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ mode: state.mode })); } catch { /* ignore */ }
}

/* ================= Audio ================= */
let audioContext = null;
function ac() {
  if (!soundOn) return null;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioContext ||= new AC();
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    return audioContext;
  } catch { return null; }
}
function tone(frequency, duration = 0.12, delay = 0, type = 'sine', gainValue = 0.08, endFrequency = null) {
  const context = ac();
  if (!context) return;
  const o = context.createOscillator();
  const g = context.createGain();
  const start = context.currentTime + delay;
  o.type = type;
  o.frequency.setValueAtTime(frequency, start);
  if (endFrequency) o.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
  g.gain.setValueAtTime(gainValue, start);
  g.gain.exponentialRampToValueAtTime(0.001, start + duration);
  o.connect(g).connect(context.destination);
  o.start(start);
  o.stop(start + duration + 0.03);
}
function noise(duration = 0.32) {
  const context = ac();
  if (!context) return;
  const frames = Math.floor(context.sampleRate * duration);
  const buffer = context.createBuffer(1, frames, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / frames);
  const src = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const g = context.createGain();
  src.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.value = 1500;
  g.gain.value = 0.07;
  src.connect(filter).connect(g).connect(context.destination);
  src.start();
}
function playSoundTrait(trait) {
  if (trait === 'rustle') noise();
  if (trait === 'quiet') tone(180, 0.05, 0, 'sine', 0.025);
  if (trait === 'ring') [784, 1175].forEach((f, i) => tone(f, 0.32, i * 0.09, 'sine', 0.1));
  if (trait === 'jingle') [660, 880, 740].forEach((f, i) => tone(f, 0.14, i * 0.07, 'triangle', 0.085));
  if (trait === 'squeak') tone(420, 0.28, 0, 'square', 0.055, 980);
}
function playProbe(sense, objIndex) {
  const obj = OBJECTS[objIndex];
  if (sense === 'sound') playSoundTrait(obj.sound);
  if (sense === 'touch') {
    const patterns = { spiky: [35, 30, 35, 30, 35], bumpy: [80, 45, 80], cool: [180], smooth: [45], soft: [25, 70, 25] };
    try { if (!navigator.userActivation || navigator.userActivation.isActive) navigator.vibrate?.(patterns[obj.touch] || 50); } catch { /* ignore */ }
    tone(320, 0.08, 0, 'triangle', 0.05);
  }
  if (sense === 'smell') { tone(260, 0.18, 0, 'sine', 0.04, 390); tone(390, 0.18, 0.13, 'sine', 0.035, 520); }
  if (sense === 'shadow') tone(520, 0.07, 0, 'square', 0.045);
}

/* ================= Three.js core ================= */
let renderer = null, scene = null, camera = null, controls = null;
let webglReady = false, isSoftwareGL = false, rafId = null, lastFrameTime = 0;
let hemi = null, keyLight = null, rimLight = null, lampLight = null;
const groups = { env: new THREE.Group(), box: new THREE.Group(), bench: new THREE.Group(), board: new THREE.Group(), stage: new THREE.Group(), fx: new THREE.Group() };
const anims = [];
let sceneClock = 0;

function detectSoftwareRenderer(gl) {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const raw = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : String(gl.getParameter(gl.RENDERER) || '');
    return /swiftshader|llvmpipe|software|mesa offscreen/i.test(raw);
  } catch { return false; }
}
function disposeGroup(g) {
  const kids = [...g.children];
  for (const c of kids) {
    g.remove(c);
    c.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => { if (m.map && !m.userData.keepMap) m.map.dispose(); m.dispose(); });
      }
    });
  }
}
function makeCanvasTexture(draw, w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function std(color, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: o.roughness ?? 0.6, metalness: o.metalness ?? 0.04, ...o });
}
const brass = (o = {}) => std(0xc9973f, { roughness: 0.32, metalness: 0.85, ...o });
function labelSprite(text, opt = {}) {
  const dark = theme === 'dark';
  const bg = opt.bg || (dark ? 'rgba(30,24,16,0.92)' : 'rgba(255,250,238,0.94)');
  const fg = opt.fg || (dark ? '#f0bb70' : '#8a4f16');
  const border = opt.border || (dark ? '#e2a552' : '#b8702a');
  const W = opt.w || 440;
  const tex = makeCanvasTexture((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = bg; ctx.strokeStyle = border; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(8, 8, w - 16, h - 16, 26); ctx.fill(); ctx.stroke();
    ctx.fillStyle = fg;
    let fs = 54;
    ctx.font = '700 ' + fs + 'px -apple-system, "PingFang SC", sans-serif';
    while (ctx.measureText(text).width > w - 50 && fs > 20) { fs -= 2; ctx.font = '700 ' + fs + 'px -apple-system, "PingFang SC", sans-serif'; }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 2);
  }, W, 120);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  const k = opt.scale || 1;
  s.scale.set(2.3 * (W / 440) * k, 0.63 * k, 1);
  s.renderOrder = 30;
  return s;
}
function emojiSprite(emoji, size = 256) {
  const tex = makeCanvasTexture((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.font = Math.floor(size * 0.78) + 'px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(emoji, w / 2, h / 2 + size * 0.04);
  }, size, size);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  return s;
}

function initThree() {
  try {
    renderer = new THREE.WebGLRenderer({ canvas: els.scene, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch {
    els.nogl.hidden = false;
    return;
  }
  isSoftwareGL = detectSoftwareRenderer(renderer.getContext());
  renderer.setPixelRatio(isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  scene = new THREE.Scene();
  if (!isSoftwareGL) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch { /* ignore */ }
  }
  const narrow = window.innerWidth < 960;
  camera = new THREE.PerspectiveCamera(narrow ? 58 : 42, window.innerWidth / window.innerHeight, 0.1, 300);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 4;
  controls.maxDistance = 36;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.addEventListener('change', wakeScene);
  controls.addEventListener('start', () => { camAnim.active = false; });

  hemi = new THREE.HemisphereLight(0xfff3dc, 0x6a5038, 1.05);
  scene.add(hemi);
  keyLight = new THREE.DirectionalLight(0xfff0d6, 1.9);
  keyLight.position.set(5, 12, 9);
  scene.add(keyLight);
  rimLight = new THREE.DirectionalLight(0xbcd8ff, 0.45);
  rimLight.position.set(-8, 7, -6);
  scene.add(rimLight);
  lampLight = new THREE.PointLight(0xffd58a, 18, 16, 1.4);
  lampLight.position.set(0, 8.4, 1.2);
  scene.add(lampLight);
  Object.values(groups).forEach((g) => scene.add(g));
  webglReady = true;

  applyTheme3D();
  bindPointer();
  window.addEventListener('resize', handleResize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) { cancelAnimationFrame(rafId); rafId = null; }
    else if (!document.hidden) wakeScene();
  });
}

const PALETTE = {
  light: { wall: 0xead9b8, wallTrim: 0x9c6a3c, floor: 0xa9713f, floorAlt: 0x996334, wood: 0x6e4526, woodDark: 0x4a2d18, walnut: 0x6b3f22, curtain: 0x6d3a4a },
  dark: { wall: 0x2a2f3c, wallTrim: 0x4a3a2a, floor: 0x4a3424, floorAlt: 0x3e2b1e, wood: 0x4e321e, woodDark: 0x2e1d12, walnut: 0x52301a, curtain: 0x4a2a38 },
};
const P = () => PALETTE[theme === 'dark' ? 'dark' : 'light'];

function applyTheme3D() {
  if (!webglReady) return;
  const dark = theme === 'dark';
  scene.background = new THREE.Color(dark ? 0x141a24 : 0xefe3c8);
  scene.fog = new THREE.Fog(dark ? 0x141a24 : 0xefe3c8, 32, 75);
  hemi.intensity = dark ? 0.55 : 1.05;
  keyLight.intensity = dark ? 0.9 : 1.9;
  lampLight.intensity = dark ? 34 : 18;
  buildEnvironment();
  builtKey = '';
}

/* ---------- environment: walnut detective workshop ---------- */
function woodTexture(base, alt) {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#' + base.toString(16).padStart(6, '0');
    ctx.fillRect(0, 0, w, h);
    const rows = 8;
    for (let r = 0; r < rows; r += 1) {
      const y = (r * h) / rows;
      ctx.fillStyle = r % 2 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(0, y, w, h / rows);
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      const off = (r % 2) * w * 0.25;
      for (let k = 0; k < 3; k += 1) {
        const x = off + k * w * 0.5;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + h / rows); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(60,30,10,0.12)';
      for (let g = 0; g < 4; g += 1) {
        ctx.beginPath();
        const gy = y + 6 + g * 8;
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(w * 0.3, gy + 3, w * 0.6, gy - 3, w, gy + 1);
        ctx.stroke();
      }
    }
  }, 512, 512);
}
function buildEnvironment() {
  disposeGroup(groups.env);
  const p = P();
  const floorTex = woodTexture(p.floor, p.floorAlt);
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(4, 4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), std(0xffffff, { map: floorTex, roughness: 0.75 }));
  floor.rotation.x = -Math.PI / 2;
  groups.env.add(floor);
  // back wall + side walls
  const wallMat = std(p.wall, { roughness: 0.9 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(60, 18), wallMat);
  back.position.set(0, 9, -12);
  groups.env.add(back);
  const left = new THREE.Mesh(new THREE.PlaneGeometry(40, 18), wallMat);
  left.rotation.y = Math.PI / 2; left.position.set(-16, 9, 0);
  groups.env.add(left);
  const right = new THREE.Mesh(new THREE.PlaneGeometry(40, 18), wallMat);
  right.rotation.y = -Math.PI / 2; right.position.set(16, 9, 0);
  groups.env.add(right);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(60, 0.5, 0.3), std(p.wallTrim, { roughness: 0.6 }));
  trim.position.set(0, 3.2, -11.85);
  groups.env.add(trim);
  // shelves with little mystery boxes & jars
  for (const sx of [-10.5, 10.5]) {
    for (const sy of [4.4, 6.4]) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(7, 0.22, 1.3), std(p.wood, { roughness: 0.55 }));
      shelf.position.set(sx, sy, -11.3);
      groups.env.add(shelf);
      for (let i = 0; i < 4; i += 1) {
        const x = sx - 2.6 + i * 1.7;
        if ((i + Math.round(sy)) % 2 === 0) {
          const b = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.7, 0.8, 2, 0.06), std(i % 3 ? 0x7b4a2a : 0x3f5a6b, { roughness: 0.5 }));
          b.position.set(x, sy + 0.46, -11.3);
          groups.env.add(b);
          const band = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.1, 0.84), brass());
          band.position.set(x, sy + 0.5, -11.3);
          groups.env.add(band);
        } else {
          const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.9, 18), std([0x6fb3a0, 0xd9a24a, 0x9a7bc8][i % 3], { roughness: 0.25, transparent: true, opacity: 0.85 }));
          jar.position.set(x, sy + 0.56, -11.3);
          groups.env.add(jar);
          const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 18), brass());
          lid.position.set(x, sy + 1.06, -11.3);
          groups.env.add(lid);
        }
      }
    }
  }
  // framed magnifier emblem on the back wall
  const frame = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.12, 10, 40), brass());
  frame.position.set(0, 6.6, -11.85);
  groups.env.add(frame);
  const emblem = new THREE.Mesh(new THREE.CircleGeometry(1.42, 40), std(theme === 'dark' ? 0x1d2433 : 0xf7ecd2, { roughness: 0.8 }));
  emblem.position.set(0, 6.6, -11.88);
  groups.env.add(emblem);
  const qTex = makeCanvasTexture((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = theme === 'dark' ? '#e2a552' : '#8a4f16';
    ctx.font = '900 200px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', w / 2, h / 2 + 10);
  }, 256, 256);
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({ map: qTex, transparent: true }));
  q.position.set(0, 6.6, -11.84);
  groups.env.add(q);
  // rug under the table
  const rug = new THREE.Mesh(new THREE.CircleGeometry(6.2, 48), std(p.curtain, { roughness: 0.95 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(0.2, 0.01, -0.4);
  groups.env.add(rug);
  const rugRing = new THREE.Mesh(new THREE.RingGeometry(5.6, 5.9, 48), brass({ roughness: 0.5 }));
  rugRing.rotation.x = -Math.PI / 2; rugRing.position.set(0.2, 0.015, -0.4);
  groups.env.add(rugRing);
  // hanging lamp
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 4, 6), std(0x222222));
  cord.position.set(0, 10, 0.6);
  groups.env.add(cord);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.8, 24, 1, true), brass({ side: THREE.DoubleSide }));
  shade.position.set(0, 11.5, 0.6); shade.scale.setScalar(0.8);
  groups.env.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffe3a0 }));
  bulb.position.set(0, 11.25, 0.6);
  groups.env.add(bulb);
  // work table
  const top = new THREE.Mesh(new RoundedBoxGeometry(7.2, 0.3, 4.4, 3, 0.08), std(p.walnut, { roughness: 0.45 }));
  top.position.set(0, 1.25, 0.4);
  groups.env.add(top);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.4, 4.0), std(p.woodDark, { roughness: 0.6 }));
  apron.position.set(0, 0.92, 0.4);
  groups.env.add(apron);
  for (const [lx, lz] of [[-3.2, -1.4], [3.2, -1.4], [-3.2, 2.2], [3.2, 2.2]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.1, 10), std(p.woodDark, { roughness: 0.55 }));
    leg.position.set(lx, 0.55, lz);
    groups.env.add(leg);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 10), brass());
    foot.position.set(lx, 0.06, lz);
    groups.env.add(foot);
  }
}

/* ---------- procedural treasure models ---------- */
function makeObjectModel(index) {
  const g = new THREE.Group();
  const add = (mesh) => { g.add(mesh); return mesh; };
  const eye = (x, y, z, r = 0.05) => { const e = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), std(0x111111, { roughness: 0.2 })); e.position.set(x, y, z); g.add(e); };
  if (index === 0) { // hedgehog
    const body = add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 14), std(0x6b4a2e, { roughness: 0.9 })));
    body.scale.set(1.15, 0.85, 0.95); body.position.y = 0.45;
    const face = add(new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.5, 14), std(0xd9b48a, { roughness: 0.8 })));
    face.rotation.x = Math.PI / 2; face.position.set(0, 0.36, 0.62);
    const nose = add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), std(0x1a1a1a)));
    nose.position.set(0, 0.36, 0.88);
    eye(-0.13, 0.5, 0.62); eye(0.13, 0.5, 0.62);
    const spikeMat = std(0x4a3220, { roughness: 0.85 });
    for (let i = 0; i < 46; i += 1) {
      const a = (i / 46) * Math.PI * 2 * 3.1;
      const t = 0.25 + (i / 46) * 1.25;
      const dir = new THREE.Vector3(Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a));
      if (dir.z > 0.45 && dir.y < 0.4) continue;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.34, 5), spikeMat);
      sp.position.copy(dir).multiply(new THREE.Vector3(0.56, 0.42, 0.47)).add(new THREE.Vector3(0, 0.45, 0));
      sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      g.add(sp);
    }
  } else if (index === 1) { // pineapple
    const body = add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 16), std(0xe0a52a, { roughness: 0.6 })));
    body.scale.set(0.85, 1.2, 0.85); body.position.y = 0.62;
    const ridge = std(0xb87a18, { roughness: 0.6 });
    for (let r = 0; r < 4; r += 1) for (let k = 0; k < 8; k += 1) {
      const a = (k / 8) * Math.PI * 2 + r * 0.39;
      const y = 0.25 + r * 0.25;
      const rr = 0.43 * Math.sqrt(Math.max(0.05, 1 - ((y - 0.62) / 0.62) ** 2));
      const d = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), ridge);
      d.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr);
      g.add(d);
    }
    for (let k = 0; k < 9; k += 1) {
      const a = (k / 9) * Math.PI * 2;
      const leaf = add(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.7, 5), std(0x3f8a3a, { roughness: 0.7 })));
      leaf.position.set(Math.cos(a) * 0.16, 1.45, Math.sin(a) * 0.16);
      leaf.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
    }
    const mid = add(new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.85, 5), std(0x4c9c42)));
    mid.position.set(0, 1.55, 0);
  } else if (index === 2) { // bell
    const dome = add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), brass({ side: THREE.DoubleSide })));
    dome.scale.set(1, 1.25, 1); dome.position.y = 0.32;
    const skirt = add(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.62, 0.3, 22, 1, true), brass({ side: THREE.DoubleSide })));
    skirt.position.y = 0.3;
    const lip = add(new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 8, 26), brass()));
    lip.rotation.x = Math.PI / 2; lip.position.y = 0.16;
    const handle = add(new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 8, 18), brass()));
    handle.position.y = 1.02;
    const clap = add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), std(0x8a6420, { metalness: 0.8, roughness: 0.3 })));
    clap.position.y = 0.1;
  } else if (index === 3) { // keys on a ring
    const ring = add(new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 8, 24), std(0xb8bcc4, { metalness: 0.9, roughness: 0.25 })));
    ring.position.set(0, 0.75, 0);
    [[-0.2, 0.15, 0xc9a13a], [0.12, -0.1, 0xd6d9de], [0.28, 0.25, 0xc9a13a]].forEach(([dx, rz, col], i) => {
      const key = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.8, 8), std(col, { metalness: 0.85, roughness: 0.3 }));
      key.add(shaft);
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.04, 8, 18), std(col, { metalness: 0.85, roughness: 0.3 }));
      bow.position.y = 0.46; key.add(bow);
      for (let t = 0; t < 2 + (i % 2); t += 1) {
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.05), std(col, { metalness: 0.85, roughness: 0.3 }));
        tooth.position.set(0.07, -0.36 + t * 0.1, 0); key.add(tooth);
      }
      key.position.set(dx, 0.42, (i - 1) * 0.08);
      key.rotation.z = rz;
      g.add(key);
    });
  } else if (index === 4) { // rubber duck
    const yellow = std(0xf6cf3a, { roughness: 0.35 });
    const body = add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 14), yellow));
    body.scale.set(1.15, 0.8, 0.9); body.position.y = 0.42;
    const tail = add(new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.4, 8), yellow));
    tail.rotation.z = 1.0; tail.position.set(-0.62, 0.62, 0);
    const head = add(new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 12), yellow));
    head.position.set(0.36, 0.95, 0);
    const beak = add(new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.32, 10), std(0xee7b2a, { roughness: 0.4 })));
    beak.rotation.z = -Math.PI / 2; beak.position.set(0.78, 0.9, 0);
    eye(0.5, 1.04, 0.2, 0.045); eye(0.5, 1.04, -0.2, 0.045);
  } else if (index === 5) { // toy mouse
    const fur = std(0xa7a2a8, { roughness: 0.95 });
    const body = add(new THREE.Mesh(new THREE.SphereGeometry(0.45, 18, 14), fur));
    body.scale.set(1.25, 0.85, 0.9); body.position.y = 0.4;
    const head = add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), fur));
    head.scale.set(1.1, 0.95, 0.95); head.position.set(0.5, 0.5, 0);
    const snout = add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), std(0xe58aa0)));
    snout.position.set(0.83, 0.47, 0);
    for (const s of [-1, 1]) {
      const ear = add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 18), fur));
      ear.rotation.x = Math.PI / 2; ear.position.set(0.42, 0.82, s * 0.2);
      const inner = add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.055, 18), std(0xe9a8b8)));
      inner.rotation.x = Math.PI / 2; inner.position.set(0.42, 0.82, s * 0.2);
      eye(0.66, 0.58, s * 0.16, 0.04);
    }
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.5, 0.3, 0), new THREE.Vector3(-0.9, 0.2, 0.1), new THREE.Vector3(-1.1, 0.35, 0.35), new THREE.Vector3(-0.9, 0.5, 0.5)]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.03, 6), std(0xd8a0a8)));
  } else if (index === 6) { // orange
    const body = add(new THREE.Mesh(new THREE.SphereGeometry(0.55, 22, 16), std(0xf08a24, { roughness: 0.7 })));
    body.scale.set(1, 0.9, 1); body.position.y = 0.5;
    const stem = add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.14, 8), std(0x5a3a1a)));
    stem.position.y = 1.02;
    const leaf = add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), std(0x3f8a3a)));
    leaf.scale.set(1.6, 0.2, 0.8); leaf.position.set(0.2, 1.04, 0); leaf.rotation.z = 0.3;
  } else { // pine cone
    const core = add(new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), std(0x6a4324, { roughness: 0.9 })));
    core.scale.set(0.9, 1.5, 0.9); core.position.y = 0.62;
    const scaleMat = std(0x8a5a30, { roughness: 0.85 });
    for (let r = 0; r < 7; r += 1) {
      const y = 0.16 + r * 0.17;
      const rr = 0.36 * Math.sin(Math.PI * Math.min(0.95, 0.2 + r / 8));
      const n = 7;
      for (let k = 0; k < n; k += 1) {
        const a = (k / n) * Math.PI * 2 + r * 0.45;
        const sc = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 5), scaleMat);
        sc.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr);
        sc.rotation.set(Math.sin(a) * 0.9 + 0.3 * Math.sin(a), 0, -Math.cos(a) * 0.9);
        sc.rotation.x = Math.PI - 0.6;
        g.add(sc);
      }
    }
  }
  return g;
}

/* ---------- the mystery box machine ---------- */
const boxParts = { root: null, lidPivot: null, frontPanel: null, gears: [], lamps: [], inside: null, innerLight: null, qPlate: null, treasure: null, treasureIndex: -1, glow: null };
function buildBox() {
  disposeGroup(groups.box);
  const p = P();
  const root = new THREE.Group();
  root.position.set(0, 1.4, 0.3);
  groups.box.add(root);
  boxParts.root = root;
  const walnut = std(p.walnut, { roughness: 0.42 });
  const W = 2.6, H = 2.0, D = 2.2, t = 0.14;
  // bottom + sides + back
  const bottom = new THREE.Mesh(new RoundedBoxGeometry(W, t, D, 2, 0.04), walnut);
  bottom.position.y = t / 2; root.add(bottom);
  for (const sx of [-1, 1]) {
    const side = new THREE.Mesh(new RoundedBoxGeometry(t, H, D, 2, 0.04), walnut);
    side.position.set(sx * (W / 2 - t / 2), H / 2, 0); root.add(side);
  }
  const back = new THREE.Mesh(new RoundedBoxGeometry(W, H, t, 2, 0.04), walnut);
  back.position.set(0, H / 2, -(D / 2 - t / 2)); root.add(back);
  // front panel (turns glassy in X-ray)
  const frontMat = std(p.walnut, { roughness: 0.42 });
  const front = new THREE.Mesh(new RoundedBoxGeometry(W - 2 * t + 0.02, H - t, t, 2, 0.04), frontMat);
  front.position.set(0, H / 2, D / 2 - t / 2); root.add(front);
  boxParts.frontPanel = front;
  // brass corner brackets & rivets
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, H + 0.04, 0.2), brass());
    post.position.set(sx * (W / 2 - 0.02), H / 2, sz * (D / 2 - 0.02)); root.add(post);
  }
  for (const sy of [0.22, H - 0.22]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(W + 0.06, 0.1, D + 0.06), brass());
    band.position.y = sy; root.add(band);
  }
  // question plate on the front
  const plateTex = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#c9973f'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#7a5a1e'; ctx.lineWidth = 10; ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#4a3410'; ctx.font = '900 190px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', w / 2, h / 2 + 12);
  }, 256, 256);
  const plate = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.9, 0.06, 2, 0.03), [brass(), brass(), brass(), brass(), new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.35, metalness: 0.7 }), brass()]);
  plate.position.set(0, H / 2 - 0.05, D / 2 + 0.03); root.add(plate);
  boxParts.qPlate = plate;
  // keyhole & lock
  const lock = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.5, 0.08, 2, 0.03), brass());
  lock.position.set(0, 0.42, D / 2 + 0.04); root.add(lock);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12), std(0x1a120a));
  hole.position.set(0, 0.46, D / 2 + 0.085); root.add(hole);
  // indicator lamps on top front edge
  boxParts.lamps = [];
  SENSES.forEach((s, i) => {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshStandardMaterial({ color: 0x554433, emissive: 0x000000, roughness: 0.3 }));
    lamp.position.set(-0.75 + i * 0.5, H + 0.02, D / 2 - 0.2);
    root.add(lamp);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.06, 12), brass());
    base.position.set(lamp.position.x, H - 0.02, lamp.position.z);
    root.add(base);
    boxParts.lamps.push(lamp);
  });
  // lid with hinge at back
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, H, -D / 2);
  root.add(lidPivot);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(W + 0.12, 0.26, D + 0.12, 2, 0.06), std(p.walnut, { roughness: 0.4 }));
  lid.position.set(0, 0.13, D / 2); lidPivot.add(lid);
  const lidTrim = new THREE.Mesh(new RoundedBoxGeometry(W - 0.5, 0.06, D - 0.5, 2, 0.03), brass());
  lidTrim.position.set(0, 0.28, D / 2); lidPivot.add(lidTrim);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), brass());
  knob.position.set(0, 0.4, D / 2); lidPivot.add(knob);
  for (const hx of [-0.8, 0.8]) {
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.4, 10), brass());
    hinge.rotation.z = Math.PI / 2; hinge.position.set(hx, 0.02, 0); lidPivot.add(hinge);
  }
  boxParts.lidPivot = lidPivot;
  // interior: gears, pipes, inner light
  const inside = new THREE.Group();
  root.add(inside);
  boxParts.inside = inside;
  boxParts.gears = [];
  const gearSpecs = [[-0.55, 0.95, 0.42, 12], [0.25, 1.25, 0.3, 9], [0.7, 0.7, 0.24, 8], [-0.1, 0.6, 0.26, 9]];
  gearSpecs.forEach(([gx, gy, gr, teeth], i) => {
    const gear = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(gr, gr, 0.1, 24), brass({ metalness: 0.8 }));
    disc.rotation.x = Math.PI / 2; gear.add(disc);
    for (let k = 0; k < teeth; k += 1) {
      const a = (k / teeth) * Math.PI * 2;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.1), brass({ metalness: 0.8 }));
      tooth.position.set(Math.cos(a) * (gr + 0.04), Math.sin(a) * (gr + 0.04), 0);
      tooth.rotation.z = a; gear.add(tooth);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 10), std(0x5a3a1a));
    hub.rotation.x = Math.PI / 2; gear.add(hub);
    for (let k = 0; k < 4; k += 1) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(gr * 1.7, 0.05, 0.06), brass());
      spoke.rotation.z = (k / 4) * Math.PI; gear.add(spoke);
    }
    gear.position.set(gx, gy, -D / 2 + t + 0.12 + (i % 2) * 0.08);
    gear.userData.dir = i % 2 ? -1 : 1;
    inside.add(gear);
    boxParts.gears.push(gear);
  });
  // copper pipes
  const pipeMat = std(0xb56a3a, { metalness: 0.7, roughness: 0.35 });
  const pipe1 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.4, 10), pipeMat);
  pipe1.position.set(-W / 2 + 0.35, 0.9, 0.2); inside.add(pipe1);
  const pipe2 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.2, 10), pipeMat);
  pipe2.rotation.z = Math.PI / 2; pipe2.position.set(-0.4, 1.6, 0.2); inside.add(pipe2);
  const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), pipeMat);
  elbow.position.set(-W / 2 + 0.35, 1.6, 0.2); inside.add(elbow);
  const innerLight = new THREE.PointLight(0x66e0ff, 0, 4, 1.5);
  innerLight.position.set(0, 1.2, 0.2);
  inside.add(innerLight);
  boxParts.innerLight = innerLight;
  // treasure inside (hidden until solved)
  boxParts.treasure = null; boxParts.treasureIndex = -1;
  // glow ring on the table when solved
  const glow = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.2, 40), new THREE.MeshBasicMaterial({ color: 0xffd36a, transparent: true, opacity: 0, side: THREE.DoubleSide }));
  glow.rotation.x = -Math.PI / 2; glow.position.set(0, 1.41, 0.3);
  groups.box.add(glow);
  boxParts.glow = glow;
}

function setTreasure(index, visible) {
  if (boxParts.treasureIndex !== index) {
    if (boxParts.treasure) { boxParts.root.remove(boxParts.treasure); }
    const m = makeObjectModel(index);
    m.scale.setScalar(0.95);
    m.position.set(0, 0.16, 0.35);
    boxParts.root.add(m);
    boxParts.treasure = m;
    boxParts.treasureIndex = index;
  }
  boxParts.treasure.visible = visible;
}

/* ---------- sense instrument bench (left) ---------- */
const SENSE_COLORS = { sound: 0x5b8def, touch: 0xe08a3c, smell: 0x9a6bd0, shadow: 0xf2c14e };
const benchParts = { tools: {} };
function buildBench() {
  disposeGroup(groups.bench);
  const p = P();
  const g = groups.bench;
  const bx = -5.6, bz = 0.6;
  const top = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.22, 4.6, 2, 0.06), std(p.walnut, { roughness: 0.5 }));
  top.position.set(bx, 1.15, bz); g.add(top);
  for (const [lx, lz] of [[-1.0, -1.9], [1.0, -1.9], [-1.0, 1.9], [1.0, 1.9]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 0.16), std(p.woodDark));
    leg.position.set(bx + lx, 0.52, bz + lz); g.add(leg);
  }
  benchParts.tools = {};
  SENSES.forEach((s, i) => {
    const z = bz - 1.65 + i * 1.1;
    const tool = new THREE.Group();
    tool.position.set(bx, 1.26, z);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.08, 20), std(SENSE_COLORS[s], { roughness: 0.5 }));
    pad.position.y = 0.04; tool.add(pad);
    if (s === 'sound') { // ear trumpet
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 18, 1, true), brass({ side: THREE.DoubleSide }));
      horn.rotation.z = -Math.PI / 2.4; horn.position.set(0.05, 0.42, 0); tool.add(horn);
      const tube = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 8, 18, Math.PI * 1.2), brass());
      tube.position.set(-0.2, 0.25, 0); tool.add(tube);
    } else if (s === 'touch') { // glove
      const palm = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.12, 0.34, 2, 0.05), std(0xf1e3c8, { roughness: 0.8 }));
      palm.position.y = 0.14; tool.add(palm);
      for (let k = 0; k < 4; k += 1) {
        const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.18, 3, 8), std(0xf1e3c8, { roughness: 0.8 }));
        f.rotation.z = Math.PI / 2; f.position.set(0.26, 0.14, -0.12 + k * 0.08); tool.add(f);
      }
    } else if (s === 'smell') { // scent bottle
      const bottle = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), std(0x9a6bd0, { roughness: 0.15, transparent: true, opacity: 0.8 }));
      bottle.position.y = 0.3; tool.add(bottle);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.16, 10), brass());
      neck.position.y = 0.56; tool.add(neck);
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), std(0xd83a5a, { roughness: 0.9 }));
      puff.position.y = 0.68; tool.add(puff);
    } else { // flashlight
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.6, 14), std(0x3a4250, { metalness: 0.6, roughness: 0.35 }));
      body.rotation.z = Math.PI / 2; body.position.set(-0.05, 0.2, 0); tool.add(body);
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.12, 0.18, 14), brass());
      head.rotation.z = -Math.PI / 2; head.position.set(0.32, 0.2, 0); tool.add(head);
    }
    tool.userData.sense = s;
    g.add(tool);
    benchParts.tools[s] = tool;
  });
  const label = labelSprite(lang === 'zh' ? '感官仪器台' : 'Sense bench', { scale: 0.8 });
  label.position.set(bx, 2.75, bz - 2.2);
  g.add(label);
}

/* ---------- clue record board (right) ---------- */
const boardParts = { cards: [] };
function cardTexture(sense, trait, used) {
  const dark = theme === 'dark';
  const icons = { sound: '👂', touch: '✋', smell: '👃', shadow: '🔦' };
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = used ? (dark ? '#3a2f1e' : '#fff6df') : (dark ? '#232a38' : '#efe4cc');
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = used ? '#c9973f' : (dark ? '#4a5468' : '#c9b48c');
    ctx.lineWidth = 10; ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '64px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.fillText(icons[sense], w / 2, 58);
    ctx.fillStyle = dark ? '#cbbd9f' : '#7a6448';
    ctx.font = '600 34px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(T().sensorNames[sense], w / 2, 118);
    ctx.fillStyle = used ? (dark ? '#ffd98a' : '#8a4f16') : (dark ? '#6a7386' : '#a89878');
    let fs = 52;
    const text = used ? traitLabel(trait) : '❔';
    ctx.font = '800 ' + fs + 'px -apple-system, "PingFang SC", sans-serif';
    while (ctx.measureText(text).width > w - 30 && fs > 22) { fs -= 2; ctx.font = '800 ' + fs + 'px -apple-system, "PingFang SC", sans-serif'; }
    ctx.fillText(text, w / 2, 178);
  }, 256, 230);
}
function buildBoard(v) {
  disposeGroup(groups.board);
  const p = P();
  const g = groups.board;
  const bx = 4.4, bz = 2.6;
  const board = new THREE.Group();
  board.position.set(bx, 0, bz);
  board.rotation.y = -0.5;
  board.scale.setScalar(0.92);
  g.add(board);
  const panel = new THREE.Mesh(new RoundedBoxGeometry(4.4, 3.0, 0.16, 2, 0.05), std(theme === 'dark' ? 0x2b3140 : 0x3f5d4a, { roughness: 0.85 }));
  panel.position.y = 3.0; board.add(panel);
  const frame = new THREE.Mesh(new RoundedBoxGeometry(4.7, 3.3, 0.12, 2, 0.05), std(p.wood, { roughness: 0.5 }));
  frame.position.set(0, 3.0, -0.04); board.add(frame);
  for (const lx of [-1.8, 1.8]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.2, 0.16), std(p.woodDark));
    leg.position.set(lx, 1.6, -0.1); leg.rotation.x = -0.06; board.add(leg);
  }
  const title = labelSprite(T().boardTitle, { scale: 0.8 });
  title.position.set(0, 4.95, 0.1); board.add(title);
  boardParts.cards = [];
  SENSES.forEach((s, i) => {
    const used = v.used.includes(s);
    const trait = OBJECTS[v.secret][s];
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.88), new THREE.MeshStandardMaterial({ map: cardTexture(s, trait, used), roughness: 0.8 }));
    card.position.set(-1.56 + i * 1.04, 3.35, 0.1);
    card.rotation.z = (i % 2 ? -1 : 1) * 0.03;
    board.add(card);
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), std(used ? 0xd83a3a : 0xbbbbbb, { metalness: 0.4 }));
    pin.position.set(card.position.x, 3.76, 0.14); board.add(pin);
    boardParts.cards.push(card);
  });
  // summary strip: remaining count
  const summary = labelSprite((lang === 'zh' ? '还在的嫌疑物：' : 'Suspects left: ') + v.alive.length + ' / 8', { scale: 0.72, fg: theme === 'dark' ? '#8fe0d4' : '#1f6a64', border: theme === 'dark' ? '#5fd0c4' : '#1f7a74' });
  summary.position.set(0, 2.05, 0.12); board.add(summary);
}

/* ---------- suspect stage (behind) ---------- */
const stageParts = { items: [], pickables: [] };
const STAGE_H = 2.3;
function stageSlot(i) {
  const a = -1.2 + (i / 7) * 2.12; // arc angle
  return { x: -0.6 + Math.sin(a) * 6.9, z: -7.3 + Math.cos(a) * 1.7 };
}
function buildStage(v) {
  disposeGroup(groups.stage);
  const p = P();
  const g = groups.stage;
  stageParts.items = []; stageParts.pickables = [];
  // curved platform
  const plat = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 8.8, 0.3, 48, 1, false, Math.PI - 1.15, 2.3), std(p.wood, { roughness: 0.6 }));
  plat.position.set(0, 0.15, -8.6 + 0.0);
  // simpler: use boxes under each pedestal instead
  OBJECTS.forEach((obj, i) => {
    const { x, z } = stageSlot(i);
    const alive = v.alive.includes(i);
    const wrong = v.wrong.includes(i);
    const isAnswer = v.solved && i === v.secret;
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.62, STAGE_H, 16), std(p.wood, { roughness: 0.6 }));
    column.position.set(x, STAGE_H / 2, z); g.add(column);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.88, 0.7, 20), std(isAnswer ? 0xc9973f : p.woodDark, { roughness: 0.5, metalness: isAnswer ? 0.5 : 0.05 }));
    ped.position.set(x, STAGE_H + 0.35, z); g.add(ped);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.045, 8, 24), brass());
    rim.rotation.x = Math.PI / 2; rim.position.set(x, STAGE_H + 0.7, z); g.add(rim);
    const model = makeObjectModel(i);
    model.position.set(x, STAGE_H + (alive ? 0.7 : 0.25), z);
    model.scale.setScalar(alive ? 1.35 : 1.05);
    model.rotation.y = -Math.sin(-0.95 + (i / 7) * 1.9) * 0.6;
    model.traverse((o) => {
      if (o.isMesh) {
        o.userData.suspect = i;
        if (!alive) {
          o.material = o.material.clone();
          o.material.color.lerp(new THREE.Color(0x777777), 0.75);
          o.material.transparent = true; o.material.opacity = 0.45;
        }
      }
    });
    g.add(model);
    if (alive && !v.solved && v.mode !== 'confuse') stageParts.pickables.push(model);
    const tag = labelSprite((alive ? '' : '✖ ') + objectName(i), { scale: 0.55, fg: alive ? undefined : '#8a8070', border: isAnswer ? '#2c9d6a' : undefined });
    tag.position.set(x, STAGE_H + 2.75, z + 0.9);
    g.add(tag);
    if (wrong) {
      const mark = emojiSprite('💥'); mark.scale.setScalar(0.5); mark.position.set(x + 0.45, STAGE_H + 1.9, z + 0.3); g.add(mark);
    }
    if (isAnswer) {
      const crown = emojiSprite('⭐'); crown.scale.setScalar(0.6); crown.position.set(x, STAGE_H + 3.75, z); g.add(crown);
    }
    if (v.mode === 'confuse' && alive && i !== v.secret) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.05, 8, 28), new THREE.MeshBasicMaterial({ color: 0x3fd0c0 }));
      ring.rotation.x = Math.PI / 2; ring.position.set(x, STAGE_H + 0.72, z); g.add(ring);
    }
    if (v.mode === 'confuse' && i === v.secret) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.06, 8, 28), new THREE.MeshBasicMaterial({ color: 0xffc24a }));
      ring.rotation.x = Math.PI / 2; ring.position.set(x, STAGE_H + 0.72, z); g.add(ring);
    }
    if (v.mode === 'maker' && i === v.secret) {
      const gift = emojiSprite('🎁'); gift.scale.setScalar(0.55); gift.position.set(x, STAGE_H + 3.75, z); g.add(gift);
    }
    stageParts.items.push({ model, index: i });
  });
  const label = labelSprite(T().suspectStage, { scale: 0.8 });
  label.position.set(0, STAGE_H + 4.9, -7.6);
  g.add(label);
}

/* ---------- silhouette screen (shadow sense) ---------- */
const shadowParts = { screen: null, group: null };
function silhouetteTexture(index) {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#2a2218';
    ctx.font = '190px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(OBJECTS[index].icon, w / 2, h / 2 + 8);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = '#2a2218'; ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = '#f7ecc8'; ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  }, 256, 256);
}
function buildShadowScreen() {
  const g = new THREE.Group();
  g.position.set(-2.9, 0, 2.2);
  g.rotation.y = 0.45;
  const p = P();
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshStandardMaterial({ color: 0xf7ecc8, roughness: 0.9, side: THREE.DoubleSide }));
  screen.position.set(0, 2.6, 0.06); g.add(screen);
  const frame = new THREE.Mesh(new RoundedBoxGeometry(2.1, 2.1, 0.1, 2, 0.04), std(p.wood, { roughness: 0.5 }));
  frame.position.set(0, 2.6, -0.06); g.add(frame);
  for (const lx of [-0.85, 0.85]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.7, 0.1), std(p.woodDark));
    leg.position.set(lx, 0.85, -0.1); g.add(leg);
  }
  const lamp = new THREE.Group();
  lamp.position.set(-2.9, 0, 2.9 - 2.6 + 0.0);
  g.add(lamp);
  g.visible = false;
  groups.env.add(g);
  shadowParts.group = g; shadowParts.screen = screen;
}
function showSilhouette(index, on) {
  if (!shadowParts.group) return;
  shadowParts.group.visible = on;
  if (on) {
    shadowParts.screen.material.map = silhouetteTexture(index);
    shadowParts.screen.material.needsUpdate = true;
  }
}

/* ---------- animations ---------- */
let shakeTime = 0, gearSpin = 0, lidTarget = 0, frontTarget = 1;
function tween(duration, fn, done) {
  let t = 0;
  anims.push({ update(dt) { t += dt; const k = Math.min(1, t / duration); fn(k); if (k >= 1) { done?.(); return false; } return true; } });
  wakeScene();
}
function rattleBox() {
  if (reducedMotion) return;
  shakeTime = 0.7;
  gearSpin = 2.2;
  wakeScene();
}
function burst(pos, colors, count = 40) {
  if (reducedMotion || !webglReady) return;
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), new THREE.MeshBasicMaterial({ color: colors[i % colors.length] }));
    m.position.copy(pos);
    groups.fx.add(m);
    parts.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 5, 2.5 + Math.random() * 4, (Math.random() - 0.5) * 5) });
  }
  let life = 0;
  anims.push({ update(dt) {
    life += dt;
    parts.forEach((p) => { p.v.y -= 7 * dt; p.m.position.addScaledVector(p.v, dt); });
    if (life > 1.6) { parts.forEach((p) => { groups.fx.remove(p.m); p.m.geometry.dispose(); p.m.material.dispose(); }); return false; }
    return true;
  } });
  wakeScene();
}

/* ---------- camera ---------- */
const camAnim = { active: false, pos: new THREE.Vector3(), look: new THREE.Vector3() };
let camPreset = 'hero';
function presetPose(name) {
  const narrow = window.innerWidth < 960;
  const sx = narrow ? 0.3 : 1.4;
  const lift = narrow ? (demo.active ? 1.6 : 0.6) : 0;
  if (name === 'box') return { pos: [sx * 0.6 + 1.2, 3.9 + lift * 0.3, narrow ? 8.2 : 6.4], look: [sx * 0.3, 2.4 - lift * 0.2, 0.2] };
  if (name === 'board') return { pos: [sx - 1.0, 5.2 + lift * 0.3, narrow ? 8.5 : 6.0], look: [sx - 0.4, 2.0 - lift * 0.3, -6.5] };
  if (name === 'top') return { pos: [sx - 0.3, narrow ? 21 : 17, 5.5], look: [sx - 0.3, 0.2, -2.4] };
  return { pos: [sx + (narrow ? 3.6 : 5.4), 7.0 + lift * 0.2, narrow ? 16.5 : 12.8], look: [sx - 0.6, 2.2 - lift * 0.5, -2.4] };
}
function setCameraPreset(name, instant = false) {
  camPreset = name;
  els.camPresets.querySelectorAll('.cam-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.cam === name));
  if (!webglReady) return;
  const { pos, look } = presetPose(name);
  if (instant || isSoftwareGL || reducedMotion) {
    camera.position.set(...pos); controls.target.set(...look); controls.update(); camAnim.active = false;
  } else {
    camAnim.pos.set(...pos); camAnim.look.set(...look); camAnim.active = true;
  }
  wakeScene();
}
function handleResize() {
  if (!webglReady) return;
  const narrow = window.innerWidth < 960;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.fov = narrow ? 58 : 42;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  setCameraPreset(camPreset, true);
  wakeScene();
}
function wakeScene() {
  if (!webglReady || document.hidden || rafId !== null) return;
  lastFrameTime = performance.now();
  rafId = requestAnimationFrame(renderLoop);
}
function renderLoop(now) {
  rafId = null;
  if (!webglReady || document.hidden) return;
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
  lastFrameTime = now;
  sceneClock += dt;
  let moving = false;
  for (let i = anims.length - 1; i >= 0; i -= 1) {
    if (!anims[i].update(dt)) anims.splice(i, 1); else moving = true;
  }
  if (boxParts.root) {
    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
      const k = shakeTime / 0.7;
      boxParts.root.rotation.z = Math.sin(sceneClock * 48) * 0.035 * k;
      boxParts.root.position.y = 1.4 + Math.abs(Math.sin(sceneClock * 30)) * 0.05 * k;
      if (shakeTime === 0) { boxParts.root.rotation.z = 0; boxParts.root.position.y = 1.4; }
      moving = true;
    }
    if (gearSpin > 0) {
      gearSpin = Math.max(0, gearSpin - dt);
      boxParts.gears.forEach((gear) => { gear.rotation.z += dt * 3.2 * gear.userData.dir * Math.min(1, gearSpin); });
      moving = true;
    }
    const lid = boxParts.lidPivot;
    const dl = lidTarget - lid.rotation.x;
    if (Math.abs(dl) > 0.002) { lid.rotation.x += dl * Math.min(1, dt * 5); moving = true; } else lid.rotation.x = lidTarget;
    const fm = boxParts.frontPanel.material;
    const df = frontTarget - fm.opacity;
    if (Math.abs(df) > 0.005) { fm.opacity += df * Math.min(1, dt * 6); moving = true; } else fm.opacity = frontTarget;
  }
  if (camAnim.active) {
    const k = Math.min(1, dt * 4.5);
    camera.position.lerp(camAnim.pos, k);
    controls.target.lerp(camAnim.look, k);
    if (camera.position.distanceTo(camAnim.pos) < 0.02 && controls.target.distanceTo(camAnim.look) < 0.02) {
      camera.position.copy(camAnim.pos); controls.target.copy(camAnim.look); camAnim.active = false;
    } else moving = true;
  }
  const px = camera.position.x, py = camera.position.y, pz = camera.position.z;
  const tx = controls.target.x, ty = controls.target.y;
  controls.update();
  if ((camera.position.x - px) ** 2 + (camera.position.y - py) ** 2 + (camera.position.z - pz) ** 2 > 1e-8 || Math.abs(controls.target.x - tx) + Math.abs(controls.target.y - ty) > 1e-4) moving = true;
  renderer.render(scene, camera);
  if (moving) rafId = requestAnimationFrame(renderLoop);
}

/* ---------- picking ---------- */
function rayFromEvent(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
  const ray = new THREE.Raycaster();
  ray.setFromCamera(ndc, camera);
  return ray;
}
function bindPointer() {
  const cv = renderer.domElement;
  let down = null;
  cv.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
  cv.addEventListener('pointerup', (e) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    if (moved > 6 || demo.active) return;
    const ray = rayFromEvent(e);
    const hit = ray.intersectObjects(stageParts.pickables, true)[0];
    if (hit && hit.object.userData.suspect !== undefined) {
      if (state.mode === 'detective') onGuess(hit.object.userData.suspect);
      return;
    }
    const toolHit = ray.intersectObjects(Object.values(benchParts.tools), true)[0];
    if (toolHit) {
      let o = toolHit.object;
      while (o && !o.userData.sense) o = o.parent;
      if (o) onSense(o.userData.sense);
      return;
    }
    if (boxParts.root && ray.intersectObject(boxParts.root, true).length && state.mode === 'detective' && !state.solved) {
      rattleBox();
      setFeedback(T().boxHint, '');
      tone(140, 0.12, 0, 'triangle', 0.05);
    }
  });
}

/* ================= UI ================= */
const CLUE_ICONS = {
  sound: { rustle: '🍂', quiet: '🤫', ring: '🎵', jingle: '🎶', squeak: '〰️' },
  touch: { spiky: '✳️', bumpy: '🔘', cool: '❄️', smooth: '💧', soft: '☁️' },
  smell: { earth: '🌱', sweet: '🍯', none: '➖', metal: '⚙️', rubber: '⭕', fabric: '🧶', citrus: '🍊', forest: '🌲' },
  shadow: { round: '●', crown: '♛', dome: '◠', teeth: '〽️', duck: '🦆', ears: '⌁', ball: '⚫', cone: '▲' },
};
const starsText = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

function messageFor(m) {
  const d = T();
  if (!m) return d.start;
  switch (m.code) {
    case 'eliminated': return d.eliminated(m.count);
    case 'wrong': return d.wrong(objectName(m.index));
    case 'solved': return d.winTitle(objectName(state.secret));
    case 'makerPicked': return d.makerPicked(objectName(m.index));
    case 'makerUnique': return d.makerUnique;
    case 'makerAmbiguous': return state.maker.clues.length === 0 ? d.makerNoClue : d.makerAmbiguous(m.count);
    case 'confuseShow': {
      const { object, sense } = state.confuse;
      return d.confuseShow(objectName(object), d.sensorNames[sense], traitLabel(OBJECTS[object][sense]), sharers(object, sense).map(objectName));
    }
    default: return d[m.code] ?? d.start;
  }
}
function setFeedback(text, kind) {
  els.feedback.textContent = text;
  els.feedback.className = 'feedback' + (kind ? ' is-' + kind : '');
}

function suspectButton(i, cls, attr) {
  return '<button class="suspect ' + cls + '" type="button" ' + attr + '="' + i + '"><span class="suspect__icon">' + OBJECTS[i].icon + '</span><b>' + objectName(i) + '</b></button>';
}

function renderUI() {
  const d = T();
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.documentElement.dataset.theme = theme;
  document.title = d.doc;
  $$('[data-t]').forEach((node) => {
    const value = d[node.dataset.t];
    if (typeof value === 'string') node.textContent = value;
  });
  els.demoBtn.querySelector('span').textContent = demo.active ? d.demoStop : d.demoStart;
  els.demoBtn.classList.toggle('is-active', demo.active);
  els.langBtn.textContent = lang === 'zh' ? 'EN' : '中';
  els.themeBtn.textContent = theme === 'light' ? '🌙' : '☀️';
  els.soundBtn.textContent = soundOn ? '🔊' : '🔇';
  els.soundBtn.setAttribute('aria-pressed', String(!soundOn));
  els.modeStrip.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('is-active', b.dataset.mode === state.mode));

  const v = visualState(state);
  const detective = state.mode === 'detective';
  const maker = state.mode === 'maker';
  const confuse = state.mode === 'confuse';
  els.hudMode.textContent = d.modeNames[state.mode];
  if (detective) {
    els.hudClues.textContent = lang === 'zh' ? state.used.length + ' 条 · 第 ' + state.round + ' 回合' : state.used.length + ' clues · round ' + state.round;
    els.hudLeft.textContent = state.alive.length + ' · ' + starsText(state.stars);
  } else if (maker) {
    const rem = makerRemaining(state);
    els.hudClues.textContent = lang === 'zh' ? '留下 ' + state.maker.clues.length + ' 条线索' : state.maker.clues.length + ' clues left';
    els.hudLeft.textContent = lang === 'zh' ? rem.length + ' 个可能' : rem.length + ' possible';
  } else {
    els.hudClues.textContent = d.sensorNames[state.confuse.sense] + '：' + traitLabel(OBJECTS[state.confuse.object][state.confuse.sense]);
    els.hudLeft.textContent = lang === 'zh' ? (1 + sharers(state.confuse.object, state.confuse.sense).length) + ' 个相同' : (1 + sharers(state.confuse.object, state.confuse.sense).length) + ' alike';
  }

  els.missionLabel.textContent = detective ? d.caseFile : maker ? d.makerFile : d.confuseFile;
  els.missionTitle.textContent = detective ? d.mission : maker ? d.makerMission : d.confuseMission;
  if (hintShown && detective) setFeedback(d.hintDetective, '');
  else {
    const kind = ['magic', 'ready', 'solved', 'makerUnique'].includes(state.message?.code) ? 'good' : state.message?.code === 'wrong' ? 'warn' : '';
    setFeedback(messageFor(state.message), kind);
  }

  els.senseCard.hidden = confuse;
  els.senseLabel.textContent = maker ? d.makerSenseLabel : d.senseLabel;
  els.sensorDock.querySelectorAll('[data-sensor]').forEach((b) => {
    const s = b.dataset.sensor;
    const used = v.used.includes(s);
    b.classList.toggle('is-used', used);
    b.disabled = detective ? (used || state.solved) : false;
    b.querySelector('i').textContent = used ? CLUE_ICONS[s][OBJECTS[v.secret][s]] + ' ' + traitLabel(OBJECTS[v.secret][s]) : '❔';
  });

  els.suspectCard.hidden = !detective;
  els.remainingText.textContent = String(state.alive.length);
  const oneLeft = state.alive.length === 1;
  els.suspectGrid.innerHTML = OBJECTS.map((_, i) => {
    const alive = state.alive.includes(i);
    const cls = [alive ? '' : 'is-eliminated', state.wrong.includes(i) ? 'is-wrong' : '', alive && oneLeft && !state.solved ? 'is-last' : ''].filter(Boolean).join(' ');
    const btn = suspectButton(i, cls, 'data-guess');
    return alive && !state.solved ? btn : btn.replace('<button ', '<button disabled ');
  }).join('');

  els.makerCard.hidden = !maker;
  if (maker) {
    els.makerGrid.innerHTML = OBJECTS.map((_, i) => suspectButton(i, i === state.maker.object ? 'is-selected' : '', 'data-maker')).join('');
    const rem = makerRemaining(state);
    els.makerInsight.textContent = (lang === 'zh' ? '机器人侦探认为可能是：' : 'Robot detective thinks it could be: ') + rem.map((i) => OBJECTS[i].icon + objectName(i)).join(lang === 'zh' ? '、' : ', ');
    const best = minimalClues(state.maker.object).map((s) => d.sensorNames[s] + '·' + traitLabel(OBJECTS[state.maker.object][s]));
    els.makerBest.textContent = d.makerBest(best.join(' + '));
  }

  els.confuseCard.hidden = !confuse;
  if (confuse) {
    els.confuseGrid.innerHTML = OBJECTS.map((_, i) => suspectButton(i, i === state.confuse.object ? 'is-selected' : '', 'data-confuse')).join('');
    els.confuseSenses.innerHTML = SENSES.map((s) => '<button class="sense-chip' + (s === state.confuse.sense ? ' is-active' : '') + '" type="button" data-confuse-sense="' + s + '">' + d.sensorNames[s] + '</button>').join('');
    const { object, sense } = state.confuse;
    els.confuseInsight.textContent = d.confuseShow(objectName(object), d.sensorNames[sense], traitLabel(OBJECTS[object][sense]), sharers(object, sense).map(objectName));
  }

  els.newCaseBtn.hidden = !detective;
  els.xrayBtn.classList.toggle('is-active', xray);
  els.xrayBtn.setAttribute('aria-pressed', String(xray));
  if (demo.active) renderDemoCard();
}

let builtKey = '';
function refreshScene(animate = true) {
  if (!webglReady) return;
  const v = visualState(state);
  const key = JSON.stringify([v, theme, lang, xray]);
  if (key !== builtKey) {
    buildBoard(v);
    buildStage(v);
    buildBench();
    builtKey = key;
  }
  const detective = state.mode === 'detective';
  // lid opens when solved
  lidTarget = v.solved && (detective || state.mode === 'maker') ? -1.85 : 0;
  const seeInside = xray || lidTarget !== 0;
  frontTarget = xray ? 0.16 : 1;
  boxParts.frontPanel.material.transparent = true;
  boxParts.frontPanel.material.depthWrite = !xray;
  boxParts.qPlate.visible = !xray;
  boxParts.innerLight.intensity = xray ? 6 : 0;
  setTreasure(v.secret, detective ? v.solved : state.mode === 'maker' ? lidTarget !== 0 : false);
  boxParts.glow.material.opacity = v.solved && detective ? 0.8 : 0;
  // lamps light up for used senses
  boxParts.lamps.forEach((lamp, i) => {
    const on = v.used.includes(SENSES[i]);
    lamp.material.color.set(on ? SENSE_COLORS[SENSES[i]] : 0x554433);
    lamp.material.emissive.set(on ? SENSE_COLORS[SENSES[i]] : 0x000000);
    lamp.material.emissiveIntensity = on ? 1.2 : 0;
  });
  Object.entries(benchParts.tools).forEach(([s, tool]) => { tool.scale.setScalar(v.used.includes(s) ? 1.12 : 1); });
  showSilhouette(v.secret, v.used.includes('shadow') && !v.solved);
  void seeInside; void animate;
  wakeScene();
}

function scheduleIdleHint() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    if (state.mode === 'detective' && !state.solved && !demo.active) { hintShown = true; renderUI(); }
  }, 20000);
}

function showModal() {
  modalOpen = true;
  els.winEmoji.textContent = OBJECTS[state.secret].icon;
  els.modalTitle.textContent = T().winTitle(objectName(state.secret));
  els.modalText.textContent = T().winText(state.used.length);
  els.winStars.textContent = starsText(state.stars);
  els.modal.hidden = false;
}
function hideModal() { modalOpen = false; els.modal.hidden = true; clearTimeout(modalTimer); }

/* ================= Actions ================= */
function onSense(sense) {
  if (demo.active) return;
  hintShown = false;
  if (state.mode === 'detective') {
    if (state.solved || state.used.includes(sense)) return;
    state = probe(state, sense);
    playProbe(sense, state.secret);
    rattleBox();
    window.cool?.track?.('probe', { sensor: sense, remaining: state.alive.length });
  } else if (state.mode === 'maker') {
    state = makerToggleClue(state, sense);
    playProbe(sense, state.maker.object);
    rattleBox();
    window.cool?.track?.('maker_toggle_clue', { sensor: sense });
  }
  renderUI();
  refreshScene();
  scheduleIdleHint();
}
function onGuess(index) {
  if (demo.active || state.mode !== 'detective' || state.solved || !state.alive.includes(index)) return;
  hintShown = false;
  const before = state.solved;
  state = guess(state, index);
  if (state.solved && !before) {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, i * 0.09, 'triangle', 0.08));
    renderUI();
    refreshScene();
    burst(new THREE.Vector3(0, 3.6, 0.3), [0xffd36a, 0xff7b5a, 0x6fd0c0, 0xffffff]);
    setCameraPreset('box');
    clearTimeout(modalTimer);
    modalTimer = setTimeout(() => { if (state.solved && !demo.active) showModal(); }, 1100);
    window.cool?.stage?.('solved_round_' + state.round);
    window.cool?.complete?.();
    window.cool?.track?.('solve', { clues: state.used.length, stars: state.stars });
    return;
  }
  [190, 145].forEach((f, i) => tone(f, 0.13, i * 0.08, 'sawtooth', 0.06));
  rattleBox();
  window.cool?.track?.('wrong_guess', { clues: state.used.length });
  renderUI();
  refreshScene();
  scheduleIdleHint();
}
function onNewCase() {
  if (demo.active) return;
  hideModal();
  hintShown = false;
  state = newCase(state);
  renderUI();
  refreshScene();
  setCameraPreset('hero');
  scheduleIdleHint();
}
function onReset() {
  if (demo.active) stopDemo();
  hideModal();
  hintShown = false;
  if (state.mode === 'detective') state = resetCase(state);
  else if (state.mode === 'maker') state = { ...state, maker: { ...state.maker, clues: [] }, message: { code: 'makerStart' } };
  else state = { ...state, confuse: { object: 0, sense: 'touch' }, message: { code: 'confuseStart' } };
  renderUI();
  refreshScene();
  scheduleIdleHint();
}
function onSetMode(mode) {
  if (demo.active) return;
  hideModal();
  hintShown = false;
  state = setMode(state, mode);
  persist();
  renderUI();
  refreshScene();
  setCameraPreset(mode === 'confuse' ? 'board' : 'hero');
  window.cool?.track?.('switch_mode', { mode });
}

/* ================= Guided demo ================= */
function clearDemoTimers() {
  if (demo.timerId) { clearTimeout(demo.timerId); demo.timerId = null; }
}
function renderDemoCard() {
  const d = T();
  const s = d.demoSteps[demo.step];
  els.demoBadge.textContent = (demo.step + 1) + ' / ' + d.demoSteps.length;
  els.demoTitle.textContent = s.title;
  els.demoWhat.textContent = s.what;
  els.demoHow.textContent = s.how;
  els.demoProgress.querySelectorAll('.demo-seg').forEach((seg, i) => {
    seg.classList.toggle('is-done', i < demo.step);
    seg.classList.toggle('is-active', i === demo.step);
  });
  els.demoPrevBtn.disabled = demo.step === 0;
  els.demoNextBtn.innerHTML = demo.step === d.demoSteps.length - 1 ? '<span>' + d.demoFinish + '</span> ✓' : '<span>' + d.demoNext + '</span> →';
}
const demoCam = ['hero', 'hero', 'hero', 'box', 'board'];
function applyDemoStep(i) {
  clearDemoTimers();
  demo.step = i;
  hideModal();
  hintShown = false;
  let s = { ...createState({}), mode: 'detective', round: 1 };
  xray = false;
  if (i >= 1) s = probe(s, 'sound');
  if (i >= 2) s = probe(s, 'touch');
  if (i === 3) { s = guess(s, 0); xray = true; }
  if (i === 4) {
    s = { ...s, mode: 'maker', maker: { object: 1, clues: ['touch'] } , message: { code: 'makerAmbiguous', count: 2 } };
  }
  state = s;
  renderUI();
  refreshScene(false);
  setCameraPreset(demoCam[i]);
  if (i === 1 || i === 2) { rattleBox(); }
  if (i === 3) burst(new THREE.Vector3(0, 3.6, 0.3), [0xffd36a, 0xff7b5a, 0x6fd0c0, 0xffffff]);
  renderDemoCard();
  if (demo.autoAdvance) {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (!demo.active || !demo.autoAdvance || demo.step !== i) return;
        demo.timerId = setTimeout(() => {
          if (!demo.active || !demo.autoAdvance) return;
          if (demo.step < 4) applyDemoStep(demo.step + 1); else stopDemo();
        }, 8500);
      });
    });
  }
}
function startDemo() {
  if (demo.active) { stopDemo(); return; }
  demo.saved = {
    state: structuredClone(state), modalOpen, xray,
    camPos: webglReady ? camera.position.toArray() : null, camLook: webglReady ? controls.target.toArray() : null, camPreset,
  };
  demo.active = true;
  demo.autoAdvance = true;
  hideModal();
  els.sidePanel.classList.remove('is-open');
  els.panelToggleBtn.setAttribute('aria-expanded', 'false');
  els.demoCard.hidden = false;
  els.camHint.hidden = true;
  applyDemoStep(0);
}
function stopDemo() {
  clearDemoTimers();
  demo.active = false;
  els.demoCard.hidden = true;
  els.camHint.hidden = false;
  if (demo.saved) {
    state = demo.saved.state;
    xray = demo.saved.xray;
    if (demo.saved.modalOpen && state.solved) showModal();
    if (webglReady && demo.saved.camPos) {
      camera.position.set(...demo.saved.camPos);
      controls.target.set(...demo.saved.camLook);
      controls.update();
      camPreset = demo.saved.camPreset;
      els.camPresets.querySelectorAll('.cam-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.cam === camPreset));
    }
    demo.saved = null;
  }
  renderUI();
  refreshScene(false);
  wakeScene();
}

/* ================= Events ================= */
function bindEvents() {
  els.demoBtn.addEventListener('click', startDemo);
  els.demoCloseBtn.addEventListener('click', stopDemo);
  els.demoPrevBtn.addEventListener('click', () => { demo.autoAdvance = false; if (demo.step > 0) applyDemoStep(demo.step - 1); });
  els.demoNextBtn.addEventListener('click', () => { demo.autoAdvance = false; if (demo.step < 4) applyDemoStep(demo.step + 1); else stopDemo(); });
  els.panelToggleBtn.addEventListener('click', () => {
    const open = els.sidePanel.classList.toggle('is-open');
    els.panelToggleBtn.setAttribute('aria-expanded', String(open));
  });
  els.panelCloseBtn.addEventListener('click', () => { els.sidePanel.classList.remove('is-open'); els.panelToggleBtn.setAttribute('aria-expanded', 'false'); });
  els.soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    try { localStorage.setItem(MUTE_KEY, String(!soundOn)); } catch { /* ignore */ }
    renderUI();
    if (soundOn) tone(523, 0.1);
  });
  els.themeBtn.addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    window.cool?.preferences?.setTheme?.(theme);
    try { localStorage.setItem('kidslab.theme', theme); } catch { /* ignore */ }
    applyTheme3D();
    if (webglReady) { buildBox(); buildShadowScreen(); }
    renderUI();
    refreshScene(false);
  });
  els.langBtn.addEventListener('click', () => {
    lang = lang === 'zh' ? 'en' : 'zh';
    window.cool?.preferences?.setLang?.(lang);
    try { localStorage.setItem('kidslab.lang', lang); } catch { /* ignore */ }
    if (webglReady) { buildEnvironment(); buildShadowScreen(); }
    builtKey = '';
    renderUI();
    refreshScene(false);
  });
  els.modeStrip.addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b) onSetMode(b.dataset.mode); });
  els.sensorDock.addEventListener('click', (e) => { const b = e.target.closest('[data-sensor]'); if (b) onSense(b.dataset.sensor); });
  els.suspectGrid.addEventListener('click', (e) => { const b = e.target.closest('[data-guess]'); if (b) onGuess(Number(b.dataset.guess)); });
  els.makerGrid.addEventListener('click', (e) => {
    const b = e.target.closest('[data-maker]');
    if (!b || demo.active) return;
    state = makerSetObject(state, Number(b.dataset.maker));
    tone(392, 0.1);
    renderUI(); refreshScene();
  });
  els.confuseGrid.addEventListener('click', (e) => {
    const b = e.target.closest('[data-confuse]');
    if (!b || demo.active) return;
    state = confuseSet(state, Number(b.dataset.confuse), null);
    renderUI(); refreshScene();
  });
  els.confuseSenses.addEventListener('click', (e) => {
    const b = e.target.closest('[data-confuse-sense]');
    if (!b || demo.active) return;
    state = confuseSet(state, null, b.dataset.confuseSense);
    playProbe(b.dataset.confuseSense, state.confuse.object);
    renderUI(); refreshScene();
  });
  els.xrayBtn.addEventListener('click', () => {
    xray = !xray;
    if (xray) gearSpin = 2.5;
    tone(xray ? 880 : 440, 0.08, 0, 'sine', 0.05);
    renderUI(); refreshScene();
    window.cool?.track?.('toggle_xray', { on: xray });
  });
  els.newCaseBtn.addEventListener('click', onNewCase);
  els.nextBtn.addEventListener('click', onNewCase);
  els.resetBtn.addEventListener('click', onReset);
  els.hintBtn.addEventListener('click', () => {
    if (demo.active) return;
    const d = T();
    if (state.mode === 'detective') { hintShown = true; renderUI(); }
    else setFeedback(state.mode === 'maker' ? d.makerStart : d.confuseStart, '');
    window.cool?.track?.('open_hint');
  });
  els.camPresets.addEventListener('click', (e) => { const b = e.target.closest('.cam-btn'); if (b) setCameraPreset(b.dataset.cam); });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (demo.active) stopDemo(); else if (modalOpen) hideModal(); return; }
    if (e.key >= '1' && e.key <= '4' && !demo.active) onSense(SENSES[Number(e.key) - 1]);
  });
}

/* ================= Boot ================= */
document.documentElement.dataset.theme = theme;
initThree();
if (webglReady) { buildBox(); buildShadowScreen(); }
bindEvents();
renderUI();
refreshScene(false);
setCameraPreset('hero', true);
wakeScene();
scheduleIdleHint();
window.cool?.stage?.('case-round-1');
window.__mysteryBox = {
  getState: () => structuredClone(state),
  isDemo: () => demo.active,
  webgl: () => webglReady,
  xray: () => xray,
};
