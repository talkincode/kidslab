import * as THREE from 'three';
import {
  SONGS, VOTES, CHART_QUESTIONS, REPORT_QUESTIONS, TREND,
  emptyCounts, voteMatches, tallyMarks, tallyStrokes, screenTallyCounts,
} from './model.mjs';

const VIEWERS = ['🐰', '🦊', '🐼', '🐸', '🐨', '🐯', '🐧', '🐵'];
const SAVE_KEY = 'kidslab.data-studio';
const SOUND_KEY = 'kidslab.sound.muted';
const $ = (s) => document.querySelector(s);
const COLORS = { rocket: 0xd64570, bubble: 0x2aa7b8, moon: 0xe0b13a, paws: 0x3d6fd6 };

const I18N = {
  zh: {
    doc: '数据演播室 · KidsLab', back: '返回平台', title: '数据演播室',
    soundOff: '关闭声音', soundOn: '打开声音', themeLabel: '切换主题', missionsLabel: '直播任务',
    lockedMission: '先完成前一场', missionLabel: (n, title) => '第 ' + n + ' 场：' + title,
    hint: '轻提示', next: '进入下一场', barChart: '条形图', lineChart: '折线图', pieChart: '扇形图',
    guidedDemo: '完整演示',
    finalKicker: '数据直播圆满收官', finalTitle: '你把数据讲明白了！', finalText: '你准确计票、为问题选对图表，还算出了每首台歌平均得到 5 票。', playAgain: '再做一期节目', demoWhatTag: '这是什么', demoHowTag: '怎么玩', demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始玩',
    demo: [
      { title: '第 1 步：走进演播室', what: '这里是数据演播室。观众会一张张投票，舞台上的图表把票数变成看得见的高度。', how: '先看左上角的观众卡片，记住他说的台歌。' },
      { title: '第 2 步：用“正”字计票', what: '每记下五票，就凑成一个“正”字，不容易漏票。', how: '点击右侧同名台歌。点错了会提示，不会记错票。' },
      { title: '第 3 步：给问题选图表', what: '条形图比多少，折线图看变化，扇形图看各部分占整体的比例。', how: '第二场按导播的问题，选出最会说话的那张图。' },
      { title: '第 4 步：读出结论', what: '最高的柱是得票最多的歌。四首歌一共 20 票，平均每首 5 票。', how: '第三场依次回答最多、总数和平均数。' },
      { title: '第 5 步：开始直播', what: '三场都完成后，你会把这期数据节目讲明白。', how: '演示不会改掉你的进度。点“开始玩”回到自己的计票台。' },
    ],
    act1Kicker: '第一场 · 收票', act1Title: '用“正”字接住 20 张选票', act1Text: '看清每位小观众的选择，再把一笔记到对应台歌。',
    act1Console: '点击观众选择的台歌', act1Lesson: '每五票凑成一个“正”字，计票又快又不容易漏。',
    act1Ready: '第一位观众来了。点击卡片上写的台歌。',
    act1Progress: (done, total) => '记下第 ' + done + ' 票！还有 ' + (total - done) + ' 位观众等着入场。',
    act1Wrong: '这位观众选的不是这首。看看直播卡片上的歌名，再试一次。',
    act1Done: '20 张票一张不少！火箭舞 8 票，泡泡歌 6 票，月亮谣 4 票，爪爪拍 2 票。',
    act1Hint: '看左上角观众卡片，再点击同名台歌。每点一次就是一笔。',
    act2Kicker: '第二场 · 选图', act2Title: '让问题找到最会说话的图表', act2Text: '比较多少、追踪变化、查看占比，需要三种不同的图表。',
    act2Console: '替导播挑选图表', act2Lesson: '条形比多少，折线看变化，扇形看各部分占比。',
    act2Ready: '导播要比较四首歌的票数。哪种图表最直观？',
    act2Wrong: '这张图不够贴合导播的问题。先想他要比较、看变化，还是看整体占比。',
    act2Correct: '选得准！下一道导播题已经送到。',
    act2Done: '三种图表都找到了擅长的问题。现在准备直播播报。',
    act2Hint: '条形比长短，折线看时间走势，扇形看一整个圆怎样分开。',
    act3Kicker: '第三场 · 播报', act3Title: '读懂图表，完成三句直播', act3Text: '从图表中找最大值、总数和平均数，把结论讲给观众听。',
    act3Console: '选择正确的播报数据', act3Lesson: '平均数就是平均分总数：20 ÷ 4 = 5。',
    act3Ready: '第一句直播：哪首台歌得票最多？',
    act3Wrong: '这句数据播错了。回到图表找最高、合计，或用总数除以组数。',
    act3Correct: '播报准确！下一句数据已经提词。',
    act3Done: '三句播报全部准确，收视灯亮了！',
    act3Hint: '最高看最长柱；总数把四组相加；平均数用总票数除以 4 首歌。',
    audience: (n, total) => '观众 ' + n + ' / ' + total,
    directorCount: (n) => '导播题 ' + n + ' / 3',
    reportCount: (n) => '播报题 ' + n + ' / 3',
    rocket: '火箭舞', bubble: '泡泡歌', moon: '月亮谣', paws: '爪爪拍',
    compareQuestion: '哪种图最适合比较四首台歌谁多谁少？',
    trendQuestion: '哪种图最适合看收视人数随直播时间怎样变化？',
    shareQuestion: '哪种图最适合看每首歌占 20 张选票的比例？',
    reportHighest: '哪首台歌得票最多？', reportTotal: '四首台歌一共得到多少票？', reportMean: '平均每首台歌得到多少票？',
    votes: (n) => n + ' 票', averageChoice: (n) => n + ' 票',
  },
  en: {
    doc: 'Data Studio · KidsLab', back: 'Back to platform', title: 'Data Studio',
    soundOff: 'Turn sound off', soundOn: 'Turn sound on', themeLabel: 'Switch theme', missionsLabel: 'Live missions',
    lockedMission: 'Finish the previous show first', missionLabel: (n, title) => 'Show ' + n + ': ' + title,
    hint: 'Hint', next: 'Next show', barChart: 'Bar chart', lineChart: 'Line chart', pieChart: 'Pie chart',
    guidedDemo: 'Guided demo',
    finalKicker: 'The data show is complete', finalTitle: 'You explained the data!', finalText: 'You tallied the votes, chose the right charts, and found a mean of 5.', playAgain: 'Host another show', demoWhatTag: 'What is this', demoHowTag: 'How to play', demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Start',
    demo: [
      { title: 'Step 1: Enter the studio', what: 'This is a data studio. Viewers vote one by one, and the stage chart turns votes into visible heights.', how: 'Read the viewer card at the top left and remember the song.' },
      { title: 'Step 2: Tally with 正 marks', what: 'Every five votes make one 正 mark, so votes are easier to count.', how: 'Tap the matching song on the right. A wrong tap is rejected.' },
      { title: 'Step 3: Match the chart', what: 'Bars compare amounts, lines show change, and pies show shares of a whole.', how: 'In show 2, pick the chart that fits the director’s question.' },
      { title: 'Step 4: Read the result', what: 'The tallest bar is the leading song. Four songs share 20 votes, so the mean is 5.', how: 'In show 3, answer the leader, the total, and the mean.' },
      { title: 'Step 5: Start the show', what: 'Finish all three shows to explain the data clearly.', how: 'The demo does not change your progress. Press Start to return to the tally desk.' },
    ],
    act1Kicker: 'Show 1 · Collect votes', act1Title: 'Catch 20 Votes with Tally Marks', act1Text: 'Read each viewer’s choice, then add one mark to that song.',
    act1Console: 'Tap the song this viewer chose', act1Lesson: 'Five votes make one 正 mark, so counting stays quick and complete.',
    act1Ready: 'The first viewer is here. Tap the song on the card.',
    act1Progress: (done, total) => 'Vote ' + done + ' recorded. ' + (total - done) + ' viewers are still waiting.',
    act1Wrong: 'This viewer did not choose that song. Check the card and try again.',
    act1Done: 'All 20 votes are in. Rocket Dance 8, Bubble Song 6, Moon Ballad 4, Paw Clap 2.',
    act1Hint: 'Look at the viewer card, then tap the song with the same name.',
    act2Kicker: 'Show 2 · Choose a chart', act2Title: 'Match Each Question to the Best Chart', act2Text: 'Comparing amounts, tracking change, and showing shares need different charts.',
    act2Console: 'Choose a chart for the director', act2Lesson: 'Bars compare, lines show change, pies show shares.',
    act2Ready: 'The director wants to compare four songs. Which chart is clearest?',
    act2Wrong: 'That chart does not fit the question. Decide whether it compares, tracks change, or shows shares.',
    act2Correct: 'Good choice. The next director question is ready.',
    act2Done: 'Each chart found the question it explains best.',
    act2Hint: 'Bars compare lengths, lines follow time, pies split one circle.',
    act3Kicker: 'Show 3 · Report', act3Title: 'Read the Chart and Finish Three Lines', act3Text: 'Find the maximum, the total, and the mean, then report them.',
    act3Console: 'Choose the correct report', act3Lesson: 'The mean shares the total equally: 20 ÷ 4 = 5.',
    act3Ready: 'First line: which song received the most votes?',
    act3Wrong: 'That report is wrong. Find the tallest bar, add the groups, or divide by 4.',
    act3Correct: 'Accurate. The next line is ready.',
    act3Done: 'All three reports are accurate.',
    act3Hint: 'The tallest bar is the most. Add four groups for the total. Divide 20 by 4 for the mean.',
    audience: (n, total) => 'Viewer ' + n + ' / ' + total,
    directorCount: (n) => 'Director ' + n + ' / 3',
    reportCount: (n) => 'Report ' + n + ' / 3',
    rocket: 'Rocket Dance', bubble: 'Bubble Song', moon: 'Moon Ballad', paws: 'Paw Clap',
    compareQuestion: 'Which chart best compares the four songs?',
    trendQuestion: 'Which chart best shows viewers changing over the show?',
    shareQuestion: 'Which chart best shows each song’s share of all 20 votes?',
    reportHighest: 'Which theme song received the most votes?',
    reportTotal: 'How many votes did all four songs receive in total?',
    reportMean: 'What was the mean number of votes per song?',
    votes: (n) => n + ' votes', averageChoice: (n) => n + ' votes',
  },
};

const MISSIONS = [
  { kicker: 'act1Kicker', title: 'act1Title', text: 'act1Text', console: 'act1Console', lesson: 'act1Lesson', hint: 'act1Hint', icon: '正' },
  { kicker: 'act2Kicker', title: 'act2Title', text: 'act2Text', console: 'act2Console', lesson: 'act2Lesson', hint: 'act2Hint', icon: '▥' },
  { kicker: 'act3Kicker', title: 'act3Title', text: 'act3Text', console: 'act3Console', lesson: 'act3Lesson', hint: 'act3Hint', icon: '÷' },
];

let lang = 'zh';
let t = (key, ...args) => {
  const value = I18N[lang][key];
  return typeof value === 'function' ? value(...args) : value;
};
let missionIndex = 0;
let unlocked = 0;
let completed = new Set();
let voteIndex = 0;
let counts = emptyCounts();
let chartQuestion = 0;
let reportQuestion = 0;
let statusMessage = { key: 'act1Ready', tone: '', args: [] };
let demo = { active: false, step: 0, snapshot: null };
let pulse = 0;
let shake = 0;

try {
  const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
  unlocked = Math.min(2, Math.max(0, Number(saved.unlocked) || 0));
  completed = new Set(Array.isArray(saved.completed) ? saved.completed.filter((v) => Number.isInteger(v) && v >= 0 && v <= 2) : []);
} catch {}

if (completed.has(0)) {
  voteIndex = VOTES.length;
  counts = screenTallyCounts({ missionIndex: 0, completed: true, counts });
}

function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ unlocked, completed: [...completed] })); } catch {}
}

const sound = {
  muted: false,
  ctx: null,
  setMuted(value) { this.muted = value; try { localStorage.setItem(SOUND_KEY, String(value)); } catch {} },
  tone(freq, dur, type = 'triangle') {
    if (this.muted) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx ||= new AC();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.04, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  },
  tap() { this.tone(520, 0.08); },
  correct() { this.tone(660, 0.12); },
  error() { this.tone(160, 0.16, 'sawtooth'); },
  finale() { this.tone(523, 0.18); },
};
try { sound.muted = ['true', '1'].includes(localStorage.getItem(SOUND_KEY)); } catch {}

function detectSoftware() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl) return true;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    return /swiftshader|llvmpipe|software/i.test(name);
  } catch { return true; }
}

const canvas = $('#stage');
let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
} catch {
  $('#nogl').hidden = false;
}
const softwareGL = renderer ? detectSoftware() : false;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x4a3048);
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
const labelsRoot = $('#labels');

function mat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.08, ...extra });
}
function box(parent, w, h, d, color, x, y, z, extra) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

scene.add(new THREE.HemisphereLight(0xfff1dc, 0x6a4550, 1.55));
const key = new THREE.DirectionalLight(0xffe2bc, 2.1);
key.position.set(-3, 7, 5);
scene.add(key);
const rim = new THREE.PointLight(0xff8ab0, 1.1, 16);
rim.position.set(3.2, 3.4, 1.5);
scene.add(rim);
const warm = new THREE.PointLight(0xffc27a, 1.2, 14);
warm.position.set(-3.4, 3.2, 2);
scene.add(warm);

const room = new THREE.Group();
scene.add(room);
const floor = box(room, 18, 0.3, 14, 0x6b3e32, 0, -0.15, 0, { roughness: 0.35, metalness: 0.15 });
floor.material = mat(0xb06a4a, { roughness: 0.12, metalness: 0.38 });
box(room, 18, 7.2, 0.3, 0x6a3d58, 0, 3.4, -5.6);
box(room, 6.4, 2.4, 0.12, 0x1b2438, 0.2, 3.5, -5.35);
for (let i = 0; i < 8; i++) {
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), mat(i % 2 ? 0xffd27a : 0xff8fb0, { emissive: i % 2 ? 0xaa6a20 : 0xaa4060, emissiveIntensity: 0.7 }));
  lamp.position.set(-3.2 + i * 0.9, 5.5, -5.2);
  room.add(lamp);
}
box(room, 3.2, 0.16, 1.3, 0x8a5438, -3.5, 0.85, 1.6);
box(room, 0.18, 0.85, 0.18, 0x5a3428, -4.6, 0.42, 1.2);
box(room, 0.18, 0.85, 0.18, 0x5a3428, -2.4, 0.42, 1.2);
const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.28, 12), mat(0xf2e2c8));
mug.position.set(-3.2, 1.08, 1.6);
room.add(mug);

function person(color, x, z, scale = 1) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), mat(color));
  body.scale.set(1, 1.15, 0.9);
  body.position.y = 0.72;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), mat(color));
  head.position.y = 1.38;
  g.add(head);
  [-0.12, 0.12].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), mat(0x1b1420));
    eye.position.set(ex, 1.42, 0.3);
    g.add(eye);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 4), mat(0xffffff));
    shine.position.set(ex + 0.015, 1.44, 0.34);
    g.add(shine);
  });
  [-0.22, 0.22].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), mat(color));
    ear.scale.set(0.7, 1.3, 0.5);
    ear.position.set(ex, 1.68, 0);
    g.add(ear);
  });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 6, 12, Math.PI), mat(0x5a2430));
  smile.rotation.x = Math.PI;
  smile.position.set(0, 1.28, 0.3);
  g.add(smile);
  room.add(g);
  return g;
}

// studio curtains, camera and glowing monitors
box(room, 0.55, 5.2, 0.35, 0x8e2f4a, -6.4, 3.1, -5.1);
box(room, 0.55, 5.2, 0.35, 0x8e2f4a, 5.6, 3.1, -5.1);
box(room, 12.4, 0.28, 0.4, 0x6e243c, -0.4, 5.7, -5.05);
const camBody = box(room, 0.7, 0.42, 0.9, 0x24202a, 4.3, 1.55, 2.3, { metalness: 0.4, roughness: 0.3 });
const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.36, 14), mat(0x1a1a22, { metalness: 0.6 }));
lens.rotation.x = Math.PI / 2;
lens.position.set(4.3, 1.55, 1.75);
room.add(lens);
box(room, 0.08, 1.2, 0.08, 0x3a3038, 4.3, 0.7, 2.3);
box(room, 6.6, 2.7, 0.12, 0x2a1c28, 0.15, 2.55, -5.32);
const screenCanvas = document.createElement('canvas');
screenCanvas.width = 768;
screenCanvas.height = 320;
const screenTex = new THREE.CanvasTexture(screenCanvas);
screenTex.colorSpace = THREE.SRGBColorSpace;
const bigScreen = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 2.35), new THREE.MeshBasicMaterial({ map: screenTex }));
bigScreen.position.set(0.15, 2.55, -5.22);
room.add(bigScreen);

// overhead spotlights and beams
[[-2.2, 0xffe0b0], [0.4, 0xfff4dc], [2.6, 0xffd0a8]].forEach(([x, color]) => {
  const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 0.32, 12), mat(0x2a2430, { metalness: 0.45 }));
  housing.position.set(x, 5.85, -1.2);
  room.add(housing);
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(1.15, 4.6, 18, 1, true),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.10, depthWrite: false, side: THREE.DoubleSide }),
  );
  beam.position.set(x * 0.55, 3.4, -0.2);
  beam.rotation.x = 0.18;
  room.add(beam);
  const spot = new THREE.SpotLight(color, 2.4, 16, 0.55, 0.45, 1);
  spot.position.set(x, 5.7, -0.6);
  spot.target.position.set(x * 0.4, 0.4, 0.2);
  scene.add(spot);
  scene.add(spot.target);
});
const host = person(0xe08a4a, -3.3, 0.4, 1.25);
const mic = new THREE.Group();
const micHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.42, 8), mat(0x2a2430, { metalness: 0.5 }));
micHandle.position.set(0.42, 1.05, 0.28);
micHandle.rotation.z = -0.5;
mic.add(micHandle);
const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mat(0xd8dde6, { metalness: 0.6, roughness: 0.25 }));
micHead.position.set(0.58, 1.28, 0.32);
mic.add(micHead);
host.add(mic);
const viewer = person(0xf0d2b0, -1.7, 2.3, 1.05);
const audience = [viewer, person(0xc9844a, 2.8, 2.6, 0.95), person(0xd7c4a4, 3.7, 2.2, 0.9)];
const signs = [];
audience.forEach((who, i) => {
  const arm = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), mat(who === viewer ? 0xf0d2b0 : 0xc9844a));
  arm.scale.set(0.7, 1.6, 0.7);
  arm.position.set(0.38, 1.15, 0.15);
  who.add(arm);
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 128; signCanvas.height = 88;
  const sctx = signCanvas.getContext('2d');
  sctx.fillStyle = ['#fff4df', '#ffe08a', '#ffd0e0'][i];
  sctx.fillRect(0, 0, 128, 88);
  sctx.fillStyle = '#7a3048';
  sctx.font = 'bold 48px sans-serif';
  sctx.fillText(['投', '票', '正'][i], 38, 62);
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.38, 0.05), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5 }));
  sign.position.set(0.48, 1.62, 0.22);
  who.add(sign);
  signs.push(sign);
});

const chartRoot = new THREE.Group();
chartRoot.position.set(0.35, 0, -0.4);
scene.add(chartRoot);
box(chartRoot, 5.6, 0.18, 2.4, 0x4a3040, 0, 0.12, 0);
const bars = [];
SONGS.forEach((song, index) => {
  const group = new THREE.Group();
  group.position.set(-2.05 + index * 1.35, 0.22, 0.15);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1, 0.78), mat(COLORS[song.id], { roughness: 0.22, metalness: 0.18, emissive: COLORS[song.id], emissiveIntensity: 0.28 }));
  bar.position.y = 0.5;
  group.add(bar);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.08, 0.78), mat(0xfff4df, { roughness: 0.4 }));
  cap.position.y = 1;
  group.add(cap);
  chartRoot.add(group);
  bars.push({ group, bar, cap, song, targetHeight: 0.2 });
});

const lineRoot = new THREE.Group();
lineRoot.visible = false;
chartRoot.add(lineRoot);
const linePoints = [];
TREND.forEach((value, index) => {
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), mat(0xffe08a, { emissive: 0x8a5a10, emissiveIntensity: 0.25 }));
  dot.position.set(-2.3 + index * 0.9, 0.4 + value * 0.16, 0.2);
  lineRoot.add(dot);
  linePoints.push(dot.position.clone());
  if (index > 0) {
    const a = linePoints[index - 1];
    const b = linePoints[index];
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, len, 8), mat(0x5ad0d8));
    seg.position.copy(a).add(b).multiplyScalar(0.5);
    seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    lineRoot.add(seg);
  }
});

const pieRoot = new THREE.Group();
pieRoot.visible = false;
pieRoot.position.set(0, 0.3, 0.2);
chartRoot.add(pieRoot);
let pieAngle = 0;
SONGS.forEach((song) => {
  const slice = song.target / 20 * Math.PI * 2;
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1.45, 1.45, 0.28, 28, 1, false, pieAngle, slice - 0.04),
    mat(COLORS[song.id], { roughness: 0.35 }),
  );
  mesh.position.y = 0.2;
  pieRoot.add(mesh);
  pieAngle += slice;
});

const labels = [];
function addLabel(text, getPos) {
  const node = document.createElement('div');
  node.className = 'scene-label';
  node.textContent = text;
  labelsRoot.append(node);
  labels.push({ node, getPos, text });
  return labels[labels.length - 1];
}
const barLabels = SONGS.map((song, index) => addLabel('', () => {
  const b = bars[index];
  const portrait = innerWidth <= 960;
  return new THREE.Vector3(b.group.position.x + chartRoot.position.x, 0.55 + Math.min(b.bar.scale.y, 1.35) + 0.28 + (index % 2) * (portrait ? 0.35 : 0.15), b.group.position.z + chartRoot.position.z + 1.15);
}));
const hostLabel = addLabel('', () => new THREE.Vector3(-3.3, 2.15, 0.4));

function chartMode() {
  if (demo.active) {
    if (demo.step === 2) return 'line';
    if (demo.step === 3) return 'pie';
    return 'bar';
  }
  if (missionIndex === 1) return CHART_QUESTIONS[Math.min(chartQuestion, 2)].preview;
  return 'bar';
}

function shownCounts() {
  return screenTallyCounts({ missionIndex, completed: completed.has(0), counts });
}

let demoPieRoot = null;
function demoPieActive() {
  return demo.active && missionIndex === 0 && !completed.has(0);
}

function syncChart() {
  const mode = chartMode();
  const values = shownCounts();
  bars.forEach((item) => {
    const value = values[item.song.id];
    item.targetHeight = Math.max(0.45, value * 0.72);
    item.group.visible = mode === 'bar';
  });
  lineRoot.visible = mode === 'line';
  const examplePie = mode === 'pie' && demoPieActive();
  if (examplePie && !demoPieRoot) {
    demoPieRoot = new THREE.Group();
    demoPieRoot.position.copy(pieRoot.position);
    SONGS.forEach((song, index) => {
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(1.45, 1.45, 0.28, 28, 1, false, index * Math.PI / 2, Math.PI / 2 - 0.04),
        mat(COLORS[song.id], { roughness: 0.35 }),
      );
      mesh.position.y = 0.2;
      demoPieRoot.add(mesh);
    });
    chartRoot.add(demoPieRoot);
  }
  pieRoot.visible = mode === 'pie' && !examplePie;
  if (demoPieRoot) demoPieRoot.visible = examplePie;
  barLabels.forEach((label, index) => {
    const song = SONGS[index];
    const value = values[song.id];
    label.node.hidden = mode !== 'bar';
    label.node.textContent = innerWidth <= 960 ? String(value) : (t(song.id) + ' ' + value);
  });
  hostLabel.node.textContent = lang === 'zh' ? '主持人' : 'Host';
  paintScreen(mode, values);
  const tallest = bars.reduce((best, item) => (item.targetHeight > best.targetHeight ? item : best), bars[0]);
  bars.forEach((item) => {
    const lead = item === tallest && item.targetHeight > 0.4;
    item.bar.material.emissiveIntensity = lead ? 1.35 : 0.32;
    item.cap.material.emissive = new THREE.Color(lead ? 0xfff1a8 : 0x000000);
    item.cap.material.emissiveIntensity = lead ? 0.6 : 0;
  });
}

function strokeSegment(name) {
  if (name === 'top') return [2, 3, 36, 3];
  if (name === 'middle') return [18, 3, 18, 33];
  if (name === 'midbar') return [18, 17, 36, 17];
  if (name === 'left') return [4, 17, 4, 33];
  return [0, 33, 38, 33];
}

function drawTally(ctx, x, y, value) {
  const strokes = tallyStrokes(value);
  ctx.strokeStyle = '#ffd27a';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  strokes.forEach((name, index) => {
    const group = Math.floor(index / 5);
    const [x1, y1, x2, y2] = strokeSegment(name);
    const ox = x + group * 48;
    ctx.beginPath();
    ctx.moveTo(ox + x1, y + y1);
    ctx.lineTo(ox + x2, y + y2);
    ctx.stroke();
  });
}

function tallySvg(value) {
  const strokes = tallyStrokes(value);
  if (!strokes.length) return '<span class="tally-empty">·</span>';
  const groups = Math.ceil(strokes.length / 5);
  const width = groups * 48;
  let paths = '';
  strokes.forEach((name, index) => {
    const group = Math.floor(index / 5);
    const [x1, y1, x2, y2] = strokeSegment(name);
    const ox = group * 48;
    paths += '<line x1="' + (ox + x1) + '" y1="' + y1 + '" x2="' + (ox + x2) + '" y2="' + y2 + '" />';
  });
  return '<svg class="tally-svg" viewBox="0 0 ' + width + ' 36" width="' + width + '" height="28" aria-hidden="true">' + paths + '</svg>';
}

let screenKey = '';
function paintScreen(mode, values) {
  const key = JSON.stringify([mode, lang, demoPieActive(), SONGS.map((song) => values[song.id])]);
  if (key === screenKey) return;
  screenKey = key;
  const ctx = screenCanvas.getContext('2d');
  ctx.fillStyle = '#1b2438';
  ctx.fillRect(0, 0, 768, 320);
  ctx.fillStyle = '#ffe7c2';
  ctx.font = 'bold 28px sans-serif';
  const title = mode === 'line' ? (lang === 'zh' ? '收视走势' : 'Viewer trend') : mode === 'pie' ? (demoPieActive() ? (lang === 'zh' ? '扇形图示例（示例数据）' : 'Pie chart example (sample data)') : (lang === 'zh' ? '选票占比' : 'Vote share')) : (lang === 'zh' ? '正字计票' : 'Tally marks');
  ctx.fillText(title, 28, 42);
  if (mode === 'line') {
    ctx.strokeStyle = '#5ad0d8';
    ctx.lineWidth = 8;
    ctx.beginPath();
    TREND.forEach((value, index) => {
      const x = 70 + index * 120;
      const y = 270 - value * 9;
      if (index === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
    TREND.forEach((value, index) => {
      const x = 70 + index * 120;
      const y = 270 - value * 9;
      ctx.fillStyle = '#ffe08a';
      ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff6e8';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(String(value), x - 10, y - 16);
    });
  } else if (mode === 'pie') {
    let angle = -Math.PI / 2;
    const colors = ['#d64570', '#2aa7b8', '#e0b13a', '#3d6fd6'];
    SONGS.forEach((song, index) => {
      const share = demoPieActive() ? 0.25 : values[song.id] / 20;
      const slice = share * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(230, 180);
      ctx.fillStyle = colors[index];
      ctx.arc(230, 180, 100, angle, angle + slice);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff6e8';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText(t(song.id) + ' ' + Math.round(share * 100) + '%', 400, 110 + index * 46);
      angle += slice;
    });
  } else {
    SONGS.forEach((song, index) => {
      const value = values[song.id];
      const y = 88 + index * 54;
      ctx.fillStyle = ['#d64570', '#2aa7b8', '#e0b13a', '#3d6fd6'][index];
      ctx.fillRect(28, y - 24, 16, 36);
      ctx.fillStyle = '#fff6e8';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText(t(song.id), 58, y);
      drawTally(ctx, 250, y - 18, value);
      ctx.fillStyle = '#fff6e8';
      ctx.fillText(String(value), 520, y);
    });
  }
  screenTex.needsUpdate = true;
}

function updateLabels() {
  const rect = canvas.getBoundingClientRect();
  const panelLeft = innerWidth > 960 ? $('#sidePanel').getBoundingClientRect().left : innerWidth;
  const panelTop = innerWidth <= 960 ? $('#sidePanel').getBoundingClientRect().top : innerHeight;
  labels.forEach((label) => {
    if (label.node.hidden) return;
    const p = label.getPos().clone().project(camera);
    const x = (p.x * 0.5 + 0.5) * rect.width;
    const y = (-p.y * 0.5 + 0.5) * rect.height;
    label.node.style.left = x + 'px';
    label.node.style.top = y + 'px';
    const half = label.node.offsetWidth / 2;
    if (x + half > panelLeft - 8 || x - half < 6 || y < 70 || y > panelTop - 4 || p.z > 1) label.node.style.visibility = 'hidden';
    else label.node.style.visibility = 'visible';
  });
}

function applyCamera() {
  const portrait = innerWidth <= 960;
  const usable = (innerWidth > 960 ? $('#sidePanel').getBoundingClientRect().left : innerWidth) / innerWidth;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  const span = portrait ? 4.2 : 4.6;
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const byWidth = span / (tanV * camera.aspect * usable);
  const byHeight = (portrait ? 3.6 : 3.3) / tanV;
  const dist = Math.max(byWidth, byHeight);
  const elevation = portrait ? 0.58 : 0.42;
  camera.position.set(0, Math.sin(elevation) * dist + 0.4, Math.cos(elevation) * dist);
  const look = new THREE.Vector3(-0.2, portrait ? 1.45 : 2.15, 0);
  look.x += (0.5 - usable / 2) * 2 * dist * tanV * camera.aspect;
  if (portrait) look.y -= 0.55;
  camera.lookAt(look);
}

function resize() {
  if (!renderer) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, softwareGL ? 0.75 : 2));
  renderer.setSize(innerWidth, innerHeight, false);
  applyCamera();
}

function setStatus(key, tone = '', ...args) {
  statusMessage = { key, tone, args };
  const status = $('#status');
  status.textContent = t(key, ...args);
  status.className = 'status' + (tone ? ' ' + tone : '');
}

function renderNav() {
  const nav = $('#missionNav');
  nav.replaceChildren();
  MISSIONS.forEach((mission, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'mission-btn' + (index === missionIndex ? ' current' : '') + (completed.has(index) ? ' done' : '');
    button.textContent = String(index + 1).padStart(2, '0');
    button.disabled = index > unlocked;
    button.setAttribute('aria-label', index > unlocked ? t('lockedMission') : t('missionLabel', index + 1, t(mission.title)));
    button.addEventListener('click', () => switchMission(index));
    nav.append(button);
  });
}

function renderTally() {
  const grid = $('#tallyGrid');
  grid.replaceChildren();
  SONGS.forEach((song, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tally-btn';
    button.dataset.song = song.id;
    button.innerHTML = '<span class="song-icon" aria-hidden="true">' + ['🚀', '🫧', '🌙', '🐾'][index] + '</span><span><b>' + t(song.id) + '</b><em>' + tallySvg(counts[song.id]) + '</em></span>';
    button.addEventListener('click', () => recordVote(song.id, index));
    grid.append(button);
  });
  const active = voteIndex < VOTES.length && missionIndex === 0 && !completed.has(0);
  const card = $('#voterCard');
  card.hidden = !active;
  if (active) {
    const vote = VOTES[voteIndex];
    card.dataset.vote = vote;
    $('#voterEmoji').textContent = VIEWERS[voteIndex % VIEWERS.length];
    $('#voterLabel').textContent = t('audience', voteIndex + 1, VOTES.length);
    $('#voterChoice').textContent = t(vote);
  } else if (missionIndex === 0) {
    card.hidden = false;
    card.dataset.vote = VOTES[VOTES.length - 1];
    $('#voterLabel').textContent = t('audience', 20, 20);
    $('#voterChoice').textContent = t(VOTES[VOTES.length - 1]);
  }
}

function renderQuestions() {
  if (missionIndex === 1) {
    const question = CHART_QUESTIONS[Math.min(chartQuestion, 2)];
    $('#questionCount').textContent = t('directorCount', Math.min(chartQuestion + 1, 3));
    $('#directorQuestion').textContent = t(question.text);
  }
  if (missionIndex === 2) {
    const question = REPORT_QUESTIONS[Math.min(reportQuestion, 2)];
    $('#reportCount').textContent = t('reportCount', Math.min(reportQuestion + 1, 3));
    $('#reportQuestion').textContent = t(question.text);
    const grid = $('#answerGrid');
    grid.replaceChildren();
    question.options.forEach((option) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'answer-btn';
      button.dataset.answer = option;
      button.textContent = reportQuestion === 0 ? t(option) : t('votes', Number(option));
      button.addEventListener('click', () => answerReport(option));
      grid.append(button);
    });
  }
}

function render() {
  const mission = MISSIONS[missionIndex];
  $('#missionNumber').textContent = String(missionIndex + 1).padStart(2, '0');
  $('#missionKicker').textContent = t(mission.kicker);
  $('#missionTitle').textContent = t(mission.title);
  $('#missionText').textContent = t(mission.text);
  $('#consoleTitle').textContent = t(mission.console);
  $('#lessonIcon').textContent = mission.icon;
  $('#lessonText').textContent = t(mission.lesson);
  $('#tallyPanel').hidden = missionIndex !== 0;
  $('#chartPanel').hidden = missionIndex !== 1;
  $('#reportPanel').hidden = missionIndex !== 2;
  $('#nextBtn').hidden = !completed.has(missionIndex) || missionIndex === 2;
  $('#status').textContent = t(statusMessage.key, ...statusMessage.args);
  $('#status').className = 'status' + (statusMessage.tone ? ' ' + statusMessage.tone : '');
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = t('doc');
  $('#langBtn').textContent = lang === 'zh' ? 'EN' : '中';
  $('#themeBtn').textContent = document.documentElement.dataset.theme === 'light' ? '🌙' : '☀️';
  $('#soundBtn').textContent = sound.muted ? '🔇' : '🔊';
  $('#soundBtn').setAttribute('aria-pressed', String(sound.muted));
  $('#soundBtn').setAttribute('aria-label', sound.muted ? t('soundOn') : t('soundOff'));
  $('#missionNav').setAttribute('aria-label', t('missionsLabel'));
  document.querySelectorAll('[data-chart]').forEach((button) => {
    const keyName = button.dataset.chart === 'bar' ? 'barChart' : button.dataset.chart === 'line' ? 'lineChart' : 'pieChart';
    button.querySelector('b').textContent = t(keyName);
  });
  renderNav();
  renderTally();
  renderQuestions();
  syncChart();
}

function resetMissionState() {
  const finishedTally = missionIndex === 0 && completed.has(0);
  voteIndex = finishedTally ? VOTES.length : 0;
  counts = finishedTally ? screenTallyCounts({ missionIndex, completed: true, counts }) : emptyCounts();
  chartQuestion = 0;
  reportQuestion = 0;
}
function switchMission(index) {
  if (index > unlocked || demo.active) return;
  missionIndex = index;
  resetMissionState();
  statusMessage = { key: 'act' + (index + 1) + 'Ready', tone: '', args: [] };
  window.cool?.stage?.('show-' + (index + 1));
  sound.tap();
  render();
}
function completeMission() {
  completed.add(missionIndex);
  unlocked = Math.max(unlocked, Math.min(2, missionIndex + 1));
  save();
  if (missionIndex === 2) {
    sound.finale();
    window.cool?.complete?.();
    setTimeout(() => {
      $('.course').inert = true;
      $('#completeModal').hidden = false;
      $('#playAgainBtn').focus();
    }, 280);
  } else sound.correct();
  render();
}
function recordVote(songId, songIndex) {
  if (demo.active || missionIndex !== 0 || voteIndex >= VOTES.length || completed.has(0)) return;
  if (!voteMatches(voteIndex, songId)) {
    sound.error();
    shake = 1;
    setStatus('act1Wrong', 'bad');
    return;
  }
  counts[songId] += 1;
  voteIndex += 1;
  pulse = 1;
  sound.tap(songIndex);
  window.cool?.track?.('record-theme-vote', { song: songId, vote: voteIndex });
  if (voteIndex === VOTES.length) {
    setStatus('act1Done', 'good');
    completeMission();
  } else {
    setStatus('act1Progress', '', voteIndex, VOTES.length);
    renderTally();
    syncChart();
  }
}
function chooseChart(type) {
  if (demo.active || missionIndex !== 1 || completed.has(1)) return;
  const question = CHART_QUESTIONS[chartQuestion];
  if (type !== question.answer) {
    sound.error();
    shake = 1;
    setStatus('act2Wrong', 'bad');
    return;
  }
  sound.correct();
  pulse = 1;
  chartQuestion += 1;
  if (chartQuestion === CHART_QUESTIONS.length) {
    setStatus('act2Done', 'good');
    completeMission();
  } else {
    setStatus('act2Correct', 'good');
    renderQuestions();
    syncChart();
  }
}
function answerReport(answer) {
  if (demo.active || missionIndex !== 2 || completed.has(2)) return;
  const question = REPORT_QUESTIONS[reportQuestion];
  if (answer !== question.answer) {
    sound.error();
    shake = 1;
    setStatus('act3Wrong', 'bad');
    return;
  }
  sound.correct();
  pulse = 1;
  reportQuestion += 1;
  if (reportQuestion === REPORT_QUESTIONS.length) {
    setStatus('act3Done', 'good');
    completeMission();
  } else {
    setStatus('act3Correct', 'good');
    renderQuestions();
  }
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
  syncChart();
}
function startDemo() {
  demo.active = true;
  demo.snapshot = { missionIndex, voteIndex, counts: { ...counts }, chartQuestion, reportQuestion, statusMessage };
  $('#demoCard').hidden = false;
  applyDemoStep(0);
}
function stopDemo() {
  demo.active = false;
  $('#demoCard').hidden = true;
  if (demo.snapshot) {
    ({ missionIndex, voteIndex, chartQuestion, reportQuestion, statusMessage } = demo.snapshot);
    counts = demo.snapshot.counts;
  }
  render();
}

document.querySelectorAll('[data-chart]').forEach((button) => button.addEventListener('click', () => chooseChart(button.dataset.chart)));
$('#hintBtn').addEventListener('click', () => { sound.tap(); setStatus(MISSIONS[missionIndex].hint); });
$('#nextBtn').addEventListener('click', () => switchMission(Math.min(2, missionIndex + 1)));
$('#soundBtn').addEventListener('click', () => { sound.setMuted(!sound.muted); render(); });
$('#langBtn').addEventListener('click', () => window.cool.preferences.toggleLang());
$('#themeBtn').addEventListener('click', () => window.cool.preferences.toggleTheme());
$('#demoBtn').addEventListener('click', () => demo.active ? stopDemo() : startDemo());
$('#demoCloseBtn').addEventListener('click', stopDemo);
$('#demoPrevBtn').addEventListener('click', () => { if (demo.step > 0) applyDemoStep(demo.step - 1); });
$('#demoNextBtn').addEventListener('click', () => { if (demo.step >= 4) stopDemo(); else applyDemoStep(demo.step + 1); });
$('#playAgainBtn').addEventListener('click', () => {
  $('#completeModal').hidden = true;
  $('.course').inert = false;
  missionIndex = 0;
  unlocked = 0;
  completed.clear();
  resetMissionState();
  save();
  statusMessage = { key: 'act1Ready', tone: '', args: [] };
  render();
});

window.cool.bindI18n(I18N, {
  onChange({ t: translate, lang: next }) {
    lang = next;
    t = translate;
    render();
    if (demo.active) applyDemoStep(demo.step);
  },
});

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  bars.forEach((item) => {
    const current = item.bar.scale.y;
    const next = current + (item.targetHeight - current) * Math.min(1, dt * 8);
    item.bar.scale.y = next;
    item.bar.position.y = next / 2;
    item.cap.position.y = next + 0.04;
  });
  const bob = Math.sin(now / 420) * 0.03;
  host.position.y = bob + (pulse > 0 ? Math.sin(pulse * 12) * 0.08 : 0);
  mic.rotation.z = Math.sin(now / 380) * 0.08;
  audience.forEach((who, index) => {
    who.position.y = Math.sin(now / 500 + index) * 0.03;
    who.rotation.y = Math.sin(now / 900 + index) * 0.12;
  });
  signs.forEach((sign, index) => {
    sign.rotation.z = Math.sin(now / 320 + index) * 0.12;
    sign.position.y = 1.62 + Math.sin(now / 280 + index) * 0.06;
  });
  const blink = (now % 3200) > 3000 ? 0.15 : 1;
  [host, ...audience].forEach((who) => {
    who.traverse((node) => {
      if (node.isMesh && node.geometry?.type === 'SphereGeometry' && node.geometry.parameters.radius < 0.08 && node.geometry.parameters.radius > 0.04) node.scale.y = blink;
    });
  });
  if (pulse > 0) pulse = Math.max(0, pulse - dt * 1.6);
  if (shake > 0) {
    shake = Math.max(0, shake - dt * 2);
    chartRoot.rotation.z = Math.sin(now / 40) * 0.04 * shake;
  } else chartRoot.rotation.z = 0;
  renderer.render(scene, camera);
  updateLabels();
}

window.addEventListener('resize', resize);
resize();
render();
requestAnimationFrame(frame);
