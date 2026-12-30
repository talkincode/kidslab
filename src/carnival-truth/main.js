import * as THREE from 'three';
import {
  CASES, TRIALS, simplify, formatFraction, theoretical, percentText, simulate, seedFor, designMatches,
} from './model.mjs';

const I18N = {
  zh: {
    doc: '游园会真相 · KidsLab', back: '返回平台', title: '游园会真相',
    guidedDemo: '完整演示', demoWhatTag: '这是什么', demoHowTag: '怎么玩',
    demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始玩',
    claim: '摊主声称', theory: '理论概率', experiment: '试验频率',
    goldZones: '大奖区数量', designGoal: '目标：12 格中放 2 格，诱人但不容易中',
    honest: '承诺可信', dishonest: '夸大中奖率',
    hint: '调查提示', trial: '启动 1000 次试验', rerun: '再试 1000 次',
    check: '提交调查结论', launch: '发布我的转盘', next: '下一处摊位', finish: '归档全部证据',
    reset: '重置本次调查', playAgain: '重新巡查游园会',
    soundOff: '关闭声音', soundOn: '打开声音', navLabel: '调查进度', verdictLabel: '公平性判断',
    decrease: '减少大奖区', increase: '增加大奖区',
    inspector: '调查员', keeper: '摊主', designerKeeper: '转盘师傅',
    win: '中奖', miss: '未中', prizeSector: '大奖区', goldBall: '金球',
    wheelName: '幸运转盘', ballName: '金球摸奖机', designName: '我的转盘',
    finalKicker: '三份概率证据全部归档', finalTitle: '你成为了“游园会真相官”！',
    finalText: '你会先数等可能结果，再用大量试验核对承诺，还设计出了中奖率为 1/6 的诚实转盘。',
    cases: [
      {
        kicker: '旋转木马旁 · 幸运转盘', title: '“一半的人都能中大奖！”是真的吗？',
        prompt: '先数大奖区，再启动千次试验仪，用证据判断摊主有没有夸大。',
        claim: '1/2',
        start: '先数清转盘上的大奖区和总格数，再点「启动 1000 次试验」。',
        trialDone: (w) => '1000 次中有 ' + w + ' 次中奖，试验频率是 ' + (w / 10).toFixed(1) + '%。下一步选择“承诺可信”或“夸大中奖率”，再提交调查结论。',
        picked: '结论已选好。下一步点「提交调查结论」。',
        missingTrial: '只有猜测还不能下结论。下一步先启动 1000 次试验，让数据说话。',
        missingVerdict: '证据已经有了。下一步选择“承诺可信”或“夸大中奖率”，再提交。',
        wrong: '再看一眼：摊主承诺 1/2，可转盘上 12 个等大格里的大奖区很少。下一步改选结论再提交。',
        correct: '查封成功！理论概率是 1/12 ≈ 8.3%，千次试验也稳定在 8% 左右，远低于承诺的 1/2。下一步去下一处摊位。',
        hintText: '把大奖区个数除以 12 个等大格，再和摊主承诺的 1/2 比一比。',
        lesson: '格子一样大时，中奖概率 = 大奖格数 ÷ 总格数。',
      },
      {
        kicker: '棉花糖屋 · 金球摸奖机', title: '“每 5 次大约中 1 次”可信吗？',
        prompt: '机器每次摸球后都会放回。数清金球和总球数，再核对长期频率。',
        claim: '1/5',
        start: '先数清机器里的金球和总球数，再点「启动 1000 次试验」。',
        trialDone: (w) => '1000 次中有 ' + w + ' 次摸到金球，试验频率是 ' + (w / 10).toFixed(1) + '%。下一步选择“承诺可信”或“夸大中奖率”，再提交调查结论。',
        picked: '结论已选好。下一步点「提交调查结论」。',
        missingTrial: '先跑 1000 次有放回摸球。下一步启动试验，看看金球频率落在哪里。',
        missingVerdict: '数据准备好了。下一步判断这句承诺是否可信，再提交。',
        wrong: '别因为是游园会就先怀疑。把金球数除以总球数，再和承诺比一比。下一步改选结论再提交。',
        correct: '承诺可信！2/10 = 1/5，千次试验的金球频率也在 20% 附近。下一步去设计你自己的转盘。',
        hintText: '用金球个数除以 10 个球，把结果约分后和承诺的 1/5 比较。',
        lesson: '公平调查不是“全都查封”。公开承诺和理论概率一致，就应该给摊位盖可信章。',
      },
      {
        kicker: '中央广场 · 你的转盘工坊', title: '设计一个“诱人但不容易中”的转盘',
        prompt: '转盘固定 12 个等大格。按目标留下大奖区，让模拟顾客替你压力测试。',
        claim: '公开概率',
        start: '用加减按钮调整大奖区数量，然后点「启动 1000 次试验」。',
        trialDone: (w) => '1000 位模拟顾客中有 ' + w + ' 位中奖，试验频率是 ' + (w / 10).toFixed(1) + '%。如果大奖区数量符合目标，下一步点「发布我的转盘」。',
        picked: '',
        missingTrial: '还没有这个设计的试验数据。下一步先启动 1000 次试验。',
        wrongDesign: '还没达到设计任务：对照目标调整大奖区数量，再重新试验。',
        staleTrial: '大奖区数量变了，旧数据不能证明新转盘。下一步重新启动 1000 次试验。',
        designing: (n) => '现在有 ' + n + ' 个大奖区。下一步启动 1000 次试验，检验新设计。',
        correct: '发布成功！2/12 = 1/6 ≈ 16.7%，模拟频率靠近 16.7%，而且真实概率已经公开。下一步归档全部证据。',
        hintText: '目标是 12 格中放 2 格。把 2/12 约分，看看它大约是百分之几。',
        lesson: '设计低概率游戏也要诚实：大奖格可以少，但必须让顾客看清真实概率。',
      },
    ],
    demo: [
      { title: '第 1 步：走进游园会', what: '这里是热闹的游园会。调查员要检查每个摊位的中奖承诺是不是真的。', how: '看左边的摊位和装置，再看右侧面板的按钮。每一步之后，顶部状态条会告诉你下一步做什么。' },
      { title: '第 2 步：数一数等可能结果', what: '幸运转盘有 12 个一样大的格子，金色的是大奖区。格子一样大时，中奖概率 = 大奖格数 ÷ 总格数。', how: '先自己数一数大奖区和总格数，算出理论概率，再和摊主的承诺比较。' },
      { title: '第 3 步：启动千次试验仪', what: '点「启动 1000 次试验」，模拟 1000 位游客。试验次数越多，中奖频率通常越接近理论概率。', how: '看旁边的柱状图和“试验频率”。有了数据，再选择“承诺可信”或“夸大中奖率”，点「提交调查结论」。' },
      { title: '第 4 步：摸奖机也可能诚实', what: '金球摸奖机每次摸球后都会放回，所以每次摸到金球的机会不变。', how: '数清金球和总球数，跑完试验后判断承诺。承诺和理论概率一致，就选“承诺可信”。' },
      { title: '第 5 步：设计自己的转盘', what: '最后一关，你来当摊主，设计一个大奖区较少、看起来诱人但不容易中的转盘。', how: '用加减按钮调整大奖区数量，每次改动后重新试验，符合目标后点「发布我的转盘」。看完后点「开始玩」。' },
    ],
  },
  en: {
    doc: 'Carnival Truth · KidsLab', back: 'Back to platform', title: 'Carnival Truth',
    guidedDemo: 'Guided demo', demoWhatTag: 'What is this', demoHowTag: 'How to play',
    demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Start',
    claim: 'BOOTH CLAIM', theory: 'THEORETICAL', experiment: 'EXPERIMENTAL',
    goldZones: 'Prize sectors', designGoal: 'Goal: 2 of 12 sectors—tempting, but hard to win',
    honest: 'Claim checks out', dishonest: 'Odds are inflated',
    hint: 'Investigator hint', trial: 'Run 1,000 trials', rerun: 'Run 1,000 again',
    check: 'Submit verdict', launch: 'Publish my wheel', next: 'Next booth', finish: 'File all evidence',
    reset: 'Reset this case', playAgain: 'Audit the carnival again',
    soundOff: 'Turn sound off', soundOn: 'Turn sound on', navLabel: 'Case progress', verdictLabel: 'Fairness verdict',
    decrease: 'Remove a prize sector', increase: 'Add a prize sector',
    inspector: 'Inspector', keeper: 'Booth keeper', designerKeeper: 'Wheel maker',
    win: 'Win', miss: 'Miss', prizeSector: 'Prize sector', goldBall: 'Gold ball',
    wheelName: 'Lucky wheel', ballName: 'Gold-ball draw', designName: 'My wheel',
    finalKicker: 'ALL THREE PROBABILITY FILES COMPLETE', finalTitle: 'You are a Carnival Truth Officer!',
    finalText: 'You counted equally likely outcomes, checked claims with large trials, and built an honest wheel with a 1-in-6 chance.',
    cases: [
      {
        kicker: 'BY THE CAROUSEL · LUCKY WHEEL', title: 'Can “half of all players win big” be true?',
        prompt: 'Count prize sectors, run the thousand-trial machine, and audit the booth with evidence.',
        claim: '1/2',
        start: 'Count the prize sectors and all sectors, then tap “Run 1,000 trials”.',
        trialDone: (w) => w + ' wins in 1,000 trials: an experimental frequency of ' + (w / 10).toFixed(1) + '%. Next, choose “Claim checks out” or “Odds are inflated”, then submit.',
        picked: 'Verdict chosen. Next, tap “Submit verdict”.',
        missingTrial: 'A hunch cannot settle a case. Next, run 1,000 trials and let the data speak.',
        missingVerdict: 'The evidence is ready. Next, choose a verdict, then submit.',
        wrong: 'Look again: the booth claims 1/2, but very few of the 12 equal sectors pay the prize. Next, change the verdict and submit again.',
        correct: 'Booth closed! The theoretical probability is 1/12 ≈ 8.3%, and the large trial settles near 8%, far below the claimed 1/2. Next, visit the next booth.',
        hintText: 'Divide the number of prize sectors by the 12 equal sectors, then compare with the claimed 1/2.',
        lesson: 'For equal sectors, probability = prize sectors ÷ all sectors.',
      },
      {
        kicker: 'COTTON-CANDY HOUSE · GOLD-BALL DRAW', title: 'Does “about 1 win in every 5 tries” check out?',
        prompt: 'Every ball is replaced after a draw. Count gold balls, then compare the long-run frequency.',
        claim: '1/5',
        start: 'Count the gold balls and all the balls, then tap “Run 1,000 trials”.',
        trialDone: (w) => w + ' gold draws in 1,000 trials: an experimental frequency of ' + (w / 10).toFixed(1) + '%. Next, choose a verdict, then submit.',
        picked: 'Verdict chosen. Next, tap “Submit verdict”.',
        missingTrial: 'Run 1,000 draws with replacement first. Next, start the trials.',
        missingVerdict: 'The data is ready. Next, decide whether the claim checks out, then submit.',
        wrong: 'Do not reject every carnival claim. Divide the gold balls by all the balls and compare with the claim. Next, change the verdict and submit again.',
        correct: 'Claim approved! 2/10 = 1/5, and the thousand-trial gold frequency sits near 20%. Next, design your own wheel.',
        hintText: 'Divide the gold balls by the 10 balls, simplify, and compare with the claimed 1/5.',
        lesson: 'A fair audit does not close every booth. When the public claim matches the theoretical probability, approve it.',
      },
      {
        kicker: 'CENTRAL PLAZA · YOUR WHEEL WORKSHOP', title: 'Design a wheel that looks tempting but is hard to win',
        prompt: 'The wheel has 12 equal sectors. Keep the target number of prize sectors, then let simulated customers stress-test it.',
        claim: 'Publish odds',
        start: 'Use the buttons to adjust the prize sectors, then tap “Run 1,000 trials”.',
        trialDone: (w) => w + ' of 1,000 simulated customers won: an experimental frequency of ' + (w / 10).toFixed(1) + '%. If the prize sectors match the goal, next tap “Publish my wheel”.',
        picked: '',
        missingTrial: 'There is no trial data for this design yet. Next, run 1,000 trials.',
        wrongDesign: 'The brief is not met yet. Adjust the prize sectors to match the goal, then test again.',
        staleTrial: 'The sector count changed, so old data cannot prove this wheel. Next, run 1,000 trials again.',
        designing: (n) => 'The wheel now has ' + n + ' prize sectors. Next, run 1,000 trials to test the new design.',
        correct: 'Published! 2/12 = 1/6 ≈ 16.7%, the simulated frequency sits near 16.7%, and the true odds are visible. Next, file all evidence.',
        hintText: 'The goal is 2 of 12 sectors. Simplify 2/12 and see about what percent it is.',
        lesson: 'A low-odds game can still be honest: use fewer prize sectors, but publish the real probability.',
      },
    ],
    demo: [
      { title: 'Step 1: Enter the carnival', what: 'This is a lively carnival. The inspector checks whether each booth tells the truth about its chances.', how: 'Look at the booth on the left and the buttons on the right. After each step, the status bar says what to do next.' },
      { title: 'Step 2: Count equally likely outcomes', what: 'The lucky wheel has 12 equal sectors; gold ones are prize sectors. Probability = prize sectors ÷ all sectors.', how: 'Count the prize sectors and all sectors, work out the theoretical probability, and compare it with the booth claim.' },
      { title: 'Step 3: Run the thousand-trial machine', what: 'Tap “Run 1,000 trials” to simulate 1,000 visitors. With more trials, the win frequency usually gets closer to the theoretical probability.', how: 'Watch the bar chart and the experimental frequency. Then choose a verdict and tap “Submit verdict”.' },
      { title: 'Step 4: A draw can be honest', what: 'The gold-ball machine puts every ball back, so the chance of drawing gold stays the same each time.', how: 'Count gold balls and all balls, run the trials, and judge the claim. If it matches the theoretical probability, choose “Claim checks out”.' },
      { title: 'Step 5: Design your own wheel', what: 'In the last case you become the booth keeper and design a wheel with few prize sectors: tempting, but hard to win.', how: 'Adjust the prize sectors, test again after every change, and publish when the design meets the goal. Tap Start when you are ready.' },
    ],
  },
};

const STORAGE_KEY = 'kidslab.carnival-truth';
const SOUND_KEY = 'kidslab.sound.muted';
const $ = (s) => document.querySelector(s);
let t = (key) => I18N[lang][key] ?? key;
let lang = 'zh';

function freshState() {
  return { caseIndex: 0, selectedVerdict: null, prizeSlots: 4, trialWins: null, trialSlots: null, solved: false, completed: false, feedback: 'start' };
}
function loadState() {
  const fallback = freshState();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!saved || !Number.isInteger(saved.caseIndex)) return fallback;
    return {
      caseIndex: Math.max(0, Math.min(2, saved.caseIndex)),
      selectedVerdict: ['honest', 'dishonest'].includes(saved.selectedVerdict) ? saved.selectedVerdict : null,
      prizeSlots: Number.isInteger(saved.prizeSlots) ? Math.max(1, Math.min(6, saved.prizeSlots)) : 4,
      trialWins: Number.isInteger(saved.trialWins) ? Math.max(0, Math.min(TRIALS, saved.trialWins)) : null,
      trialSlots: Number.isInteger(saved.trialSlots) ? saved.trialSlots : null,
      solved: Boolean(saved.solved),
      completed: Boolean(saved.completed),
      feedback: typeof saved.feedback === 'string' ? saved.feedback : 'start',
    };
  } catch { return fallback; }
}
let state = loadState();
let demo = { active: false, step: 0, snapshot: null };
function saveState() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {} }
function currentCase() { return t('cases')[state.caseIndex]; }
function activeWins() { return state.caseIndex === 2 ? state.prizeSlots : CASES[state.caseIndex].wins; }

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
  select() { this.tone(540, 0.08); },
  error() { this.tone(160, 0.16, 'sawtooth'); },
  success() { this.tone(660, 0.14); this.tone(880, 0.18, 'triangle', 0.1); },
  machine() { for (let i = 0; i < 6; i++) this.tone(420 + i * 60, 0.05, 'square', i * 0.08); },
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

const canvas = $('#fairScene');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); }
catch { $('#nogl').hidden = false; }
const softwareGL = renderer ? detectSoftware() : false;
if (renderer) {
  renderer.shadowMap.enabled = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
}
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x6f5aa8);
scene.fog = new THREE.Fog(0x6f5aa8, 30, 70);
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
const world = new THREE.Group();
scene.add(world);

function mat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...extra });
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

scene.add(new THREE.HemisphereLight(0xfff1dc, 0x6a5a8a, 1.5));
const key = new THREE.DirectionalLight(0xffe6c2, 2.0);
key.position.set(-3, 8, 7);
scene.add(key);
const fill = new THREE.DirectionalLight(0xc9d8ff, 0.7);
fill.position.set(5, 3, 6);
scene.add(fill);
const warm = new THREE.PointLight(0xffc978, 1.2, 14);
warm.position.set(0, 3.4, 2.5);
scene.add(warm);

// ---------- 背景：暮色天空、远处帐篷、旋转木马、摩天轮 ----------
const decor = new THREE.Group();
world.add(decor);
box(decor, 80, 0.3, 80, 0x8d6a55, 0, -0.16, 0, { roughness: 0.9 });
for (let i = -10; i <= 10; i++) {
  box(decor, 0.04, 0.01, 16, 0x75543f, i * 0.9, 0.0, 2);
}
// 棋盘地砖
for (let ix = -9; ix <= 9; ix++) {
  for (let iz = -4; iz <= 6; iz++) {
    if ((ix + iz) % 2 === 0) box(decor, 0.88, 0.012, 0.88, 0xa27d63, ix * 0.9, 0.004, iz * 0.9 + 0.4);
  }
}

function tent(x, z, r, h, colorA, colorB, scale = 1) {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.04, h * 0.55, 18, 1, true), mat(colorA, { side: THREE.DoubleSide }));
  wall.position.y = h * 0.275;
  g.add(wall);
  const stripes = 10;
  for (let i = 0; i < stripes; i++) {
    const a = (i / stripes) * Math.PI * 2;
    const s = box(g, 0.02, h * 0.55, 0.02, colorB, Math.sin(a) * (r + 0.01), h * 0.275, Math.cos(a) * (r + 0.01));
    s.rotation.y = a;
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(r * 1.12, h * 0.6, 18), mat(colorB));
  roof.position.y = h * 0.55 + h * 0.3;
  g.add(roof);
  for (let i = 0; i < stripes; i += 2) {
    const a = ((i + 0.5) / stripes) * Math.PI * 2;
    const stripe = new THREE.Mesh(new THREE.ConeGeometry(r * 1.13, h * 0.6, 3, 1, true, a, Math.PI * 2 / stripes), mat(colorA, { side: THREE.DoubleSide }));
    stripe.position.y = h * 0.55 + h * 0.3;
    g.add(stripe);
  }
  cylinder(g, 0.03, 0.03, 0.5, 0xf4e3b2, 0, h * 1.15 + 0.2, 0, 6);
  const flag = box(g, 0.34, 0.18, 0.02, 0xffd45a, 0.18, h * 1.15 + 0.36, 0);
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  decor.add(g);
  return g;
}
tent(-7.2, -6.5, 2.2, 4.2, 0xf4e6cf, 0xd9485f);
tent(6.8, -7.0, 2.4, 4.6, 0xf7ecd8, 0x3f8fbf);
tent(-1.0, -9.5, 3.0, 5.4, 0xf6e7cf, 0xe0a23a);
tent(11.5, -4.5, 1.8, 3.4, 0xf4e6cf, 0x7b5cc7);

// 摩天轮
const ferris = new THREE.Group();
{
  const R = 2.3;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.07, 8, 40), mat(0xfff1cf, { metalness: 0.3, roughness: 0.35 }));
  ferris.add(rim);
  const rim2 = new THREE.Mesh(new THREE.TorusGeometry(R * 0.72, 0.045, 8, 36), mat(0xffd98a, { metalness: 0.3 }));
  ferris.add(rim2);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const spoke = box(ferris, 0.045, R, 0.045, 0xfff1cf, Math.sin(a) * R / 2, Math.cos(a) * R / 2, 0);
    spoke.rotation.z = -a;
    const cabin = box(ferris, 0.42, 0.36, 0.36, [0xe8556d, 0x3f8fbf, 0xf2b53c, 0x6bbf8a][i % 4], Math.sin(a) * R, Math.cos(a) * R - 0.2, 0.05);
    cabin.userData.cabin = true;
  }
  sphere(ferris, 0.22, 0xffd45a, 0, 0, 0.08, { emissive: 0xffb83a, emissiveIntensity: 0.5 });
  ferris.position.set(3.6, 3.6, -7.6);
  decor.add(ferris);
  for (const s of [-1, 1]) {
    const leg = box(decor, 0.12, 3.8, 0.12, 0xf1e2c4, 3.6 + s * 0.9, 1.8, -7.9);
    leg.rotation.z = s * 0.24;
  }
}

// 旋转木马
const carousel = new THREE.Group();
{
  cylinder(carousel, 1.7, 1.8, 0.22, 0xd9a24a, 0, 0.11, 0, 24);
  cylinder(carousel, 0.16, 0.16, 2.6, 0xffe7b0, 0, 1.4, 0, 12);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.0, 0.9, 18), mat(0xd9485f));
  roof.position.y = 3.05;
  carousel.add(roof);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    cylinder(carousel, 0.025, 0.025, 1.6, 0xfff1cf, Math.sin(a) * 1.25, 1.5, Math.cos(a) * 1.25, 6);
    const horse = new THREE.Group();
    const bodyH = sphere(horse, 0.24, i % 2 ? 0xfff6ea : 0xf7c6d4, 0, 0, 0);
    bodyH.scale.set(1.4, 0.8, 0.7);
    sphere(horse, 0.12, i % 2 ? 0xfff6ea : 0xf7c6d4, 0.3, 0.2, 0);
    horse.position.set(Math.sin(a) * 1.25, 1.05 + (i % 2) * 0.18, Math.cos(a) * 1.25);
    horse.rotation.y = a + Math.PI / 2;
    carousel.add(horse);
  }
  carousel.position.set(-4.6, 0, -6.6);
  decor.add(carousel);
}

// 彩旗串
const bulbs = [];
function bunting(x0, y0, z0, x1, y1, z1, count) {
  const colors = [0xffd45a, 0xe8556d, 0x4fb3d9, 0x7ed08a, 0xfff1cf];
  for (let i = 0; i <= count; i++) {
    const u = i / count;
    const x = x0 + (x1 - x0) * u;
    const z = z0 + (z1 - z0) * u;
    const sag = Math.sin(u * Math.PI) * 0.45;
    const y = y0 + (y1 - y0) * u - sag;
    const flag = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.32, 3), mat(colors[i % colors.length]));
    flag.rotation.x = Math.PI;
    flag.position.set(x, y - 0.16, z);
    decor.add(flag);
    if (i % 2 === 0) {
      const bulb = sphere(decor, 0.07, 0xfff0b0, x, y + 0.05, z + 0.04, { emissive: 0xffc85a, emissiveIntensity: 1.1 });
      bulbs.push(bulb);
    }
  }
}
bunting(-9, 5.2, -5.5, 0, 5.6, -6.5, 16);
bunting(0, 5.6, -6.5, 9, 5.2, -5.5, 16);
bunting(-9, 4.6, -2.5, -6.5, 4.8, -5.5, 6);
bunting(9, 4.6, -2.5, 6.5, 4.8, -5.5, 6);

// 前景：气球、糖果摊、礼品盒
function balloon(x, y, z, color) {
  const b = sphere(world, 0.28, color, x, y, z, { roughness: 0.25 });
  b.scale.set(1, 1.2, 1);
  const knot = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.08, 8), mat(color));
  knot.position.set(x, y - 0.34, z);
  knot.rotation.x = Math.PI;
  world.add(knot);
  cylinder(world, 0.008, 0.008, y - 0.4, 0xf6efe0, x, (y - 0.4) / 2, z, 4);
  b.userData.baseY = y;
  return b;
}
const balloons = [
  balloon(-4.6, 2.6, 3.2, 0xe8556d), balloon(-4.2, 3.1, 3.0, 0xffd45a), balloon(-4.9, 3.0, 3.4, 0x4fb3d9),
  balloon(4.7, 2.8, 3.3, 0x7ed08a), balloon(4.3, 3.3, 3.1, 0xe8556d),
];
cylinder(world, 0.22, 0.26, 0.3, 0x8a5a3a, -4.55, 0.15, 3.2, 12);
cylinder(world, 0.22, 0.26, 0.3, 0x8a5a3a, 4.5, 0.15, 3.2, 12);

function gift(x, z, color, ribbon, s = 1) {
  box(world, 0.5 * s, 0.42 * s, 0.5 * s, color, x, 0.21 * s, z, { roughness: 0.4 });
  box(world, 0.08 * s, 0.44 * s, 0.52 * s, ribbon, x, 0.21 * s, z);
  box(world, 0.52 * s, 0.44 * s, 0.08 * s, ribbon, x, 0.21 * s, z);
  sphere(world, 0.08 * s, ribbon, x, 0.46 * s, z);
}
gift(-3.6, 3.6, 0x4fb3d9, 0xfff1cf, 0.9);
gift(3.7, 3.7, 0xe8556d, 0xffd45a, 1.0);
gift(4.25, 3.55, 0xffd45a, 0xe8556d, 0.7);

// 两侧小吃摊
function snackStall(x, z, awning, sign) {
  const g = new THREE.Group();
  box(g, 1.6, 0.9, 0.9, 0xb5794a, 0, 0.45, 0, { roughness: 0.6 });
  box(g, 1.7, 0.08, 1.0, 0xf3dfb8, 0, 0.94, 0);
  for (const s of [-1, 1]) cylinder(g, 0.04, 0.04, 2.2, 0xf1e2c4, s * 0.75, 1.1, -0.35, 8);
  for (let i = 0; i < 6; i++) box(g, 0.28, 0.08, 1.1, i % 2 ? 0xfff4e4 : awning, -0.7 + i * 0.28, 2.2, 0.05);
  box(g, 1.0, 0.36, 0.06, sign, 0, 1.75, -0.3);
  g.position.set(x, 0, z);
  world.add(g);
  return g;
}
snackStall(-5.6, -1.2, 0xe8556d, 0xffd45a);
snackStall(5.6, -1.2, 0x4fb3d9, 0xfff1cf);
for (let i = 0; i < 3; i++) sphere(world, 0.16, 0xf7b6d2, -6.0 + i * 0.36, 1.12, -1.1);
for (let i = 0; i < 3; i++) cylinder(world, 0.1, 0.12, 0.22, 0xf2c14e, 5.25 + i * 0.34, 1.08, -1.1, 12);

// ---------- 人物 ----------
function person(options) {
  const g = new THREE.Group();
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.26, 3, 8), mat(options.pants || 0x2f3350));
    leg.position.set(side * 0.13, 0.3, 0);
    g.add(leg);
    const shoe = sphere(g, 0.11, options.shoes || 0x3a2a2a, side * 0.13, 0.1, 0.06);
    shoe.scale.set(0.9, 0.55, 1.4);
  }
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.42, 4, 12), mat(options.coat));
  body.position.y = 0.86;
  g.add(body);
  if (options.vest) box(g, 0.34, 0.42, 0.08, options.vest, 0, 0.86, 0.24);
  if (options.apron) {
    box(g, 0.4, 0.56, 0.06, options.apron, 0, 0.7, 0.25);
    box(g, 0.3, 0.05, 0.07, options.apronTrim || 0xffffff, 0, 0.92, 0.26);
  }
  if (options.tie) {
    const tie = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.3, 4), mat(options.tie));
    tie.position.set(0, 0.98, 0.27);
    tie.rotation.x = Math.PI;
    g.add(tie);
  }
  if (options.badge) cylinder(g, 0.06, 0.06, 0.02, 0xffd45a, -0.14, 1.08, 0.27, 12, { metalness: 0.6, roughness: 0.3 }).rotation.x = Math.PI / 2;

  const head = new THREE.Group();
  head.position.y = 1.58;
  g.add(head);
  const face = sphere(head, 0.3, options.skin || 0xf3c9a4, 0, 0, 0);
  face.scale.set(1, 1.02, 0.92);
  for (const side of [-1, 1]) {
    sphere(head, 0.07, options.skin || 0xf3c9a4, side * 0.29, -0.02, 0);
    const white = sphere(head, 0.06, 0xffffff, side * 0.105, 0.03, 0.25);
    white.scale.set(0.85, 1.15, 0.45);
    const pupil = sphere(head, 0.035, 0x241a28, side * 0.105, 0.03, 0.275);
    pupil.scale.set(0.85, 1.15, 0.5);
    const cheek = sphere(head, 0.05, 0xef9b88, side * 0.18, -0.07, 0.235);
    cheek.scale.set(1, 0.6, 0.35);
  }
  sphere(head, 0.045, 0xe9ae89, 0, -0.02, 0.285);
  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.09, -0.09, 0.25), new THREE.Vector3(-0.045, -0.13, 0.26),
    new THREE.Vector3(0, -0.14, 0.265), new THREE.Vector3(0.045, -0.13, 0.26), new THREE.Vector3(0.09, -0.09, 0.25),
  ]);
  head.add(new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 12, 0.014, 6, false), mat(0x7a3c40)));
  if (options.mustache) {
    for (const side of [-1, 1]) {
      const m = sphere(head, 0.06, 0x4a3024, side * 0.06, -0.06, 0.27);
      m.scale.set(1.3, 0.45, 0.4);
      m.rotation.z = side * 0.3;
    }
  }
  if (options.hat === 'inspector') {
    cylinder(head, 0.4, 0.4, 0.04, 0x2f3a5c, 0, 0.2, 0.02, 20);
    cylinder(head, 0.27, 0.3, 0.26, 0x35426a, 0, 0.34, -0.01, 20);
    cylinder(head, 0.305, 0.305, 0.06, 0xd9a93a, 0, 0.25, -0.01, 20);
    sphere(head, 0.045, 0xffd45a, 0, 0.33, 0.29, { metalness: 0.5 });
  } else if (options.hat === 'tophat') {
    cylinder(head, 0.42, 0.42, 0.04, options.hatColor, 0, 0.22, 0, 20);
    cylinder(head, 0.27, 0.28, 0.46, options.hatColor, 0, 0.46, 0, 20);
    cylinder(head, 0.285, 0.285, 0.08, options.band || 0xffd45a, 0, 0.28, 0, 20);
  } else if (options.hat === 'bowler') {
    cylinder(head, 0.4, 0.4, 0.035, options.hatColor, 0, 0.21, 0, 20);
    const dome = sphere(head, 0.27, options.hatColor, 0, 0.24, 0);
    dome.scale.set(1, 0.8, 1);
    cylinder(head, 0.275, 0.275, 0.05, options.band || 0xe8556d, 0, 0.25, 0, 20);
  }
  const armL = new THREE.Group();
  armL.position.set(-0.31, 1.08, 0);
  const sleeveL = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.3, 3, 8), mat(options.coat));
  sleeveL.position.y = -0.18;
  armL.add(sleeveL);
  sphere(armL, 0.075, options.skin || 0xf3c9a4, 0, -0.38, 0);
  armL.rotation.z = -0.25;
  g.add(armL);
  const armR = new THREE.Group();
  armR.position.set(0.31, 1.08, 0);
  const sleeveR = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.3, 3, 8), mat(options.coat));
  sleeveR.position.y = -0.18;
  armR.add(sleeveR);
  sphere(armR, 0.075, options.skin || 0xf3c9a4, 0, -0.38, 0);
  armR.rotation.z = 0.25;
  g.add(armR);
  g.userData.arms = [armL, armR];
  g.userData.head = head;
  world.add(g);
  return g;
}

const inspector = person({ coat: 0x3b4a78, vest: 0x2b365c, tie: 0xd9a93a, hat: 'inspector', badge: true, pants: 0x252c48 });
const glass = new THREE.Group();
const rim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 8, 20), mat(0xd8b15a, { metalness: 0.6, roughness: 0.28 }));
glass.add(rim);
const lens = new THREE.Mesh(new THREE.CircleGeometry(0.135, 20), mat(0xbfe7f2, { transparent: true, opacity: 0.45, roughness: 0.1 }));
glass.add(lens);
const handle = cylinder(glass, 0.025, 0.025, 0.26, 0x5a3a28, 0, -0.27, 0, 8);
glass.position.set(0, -0.5, 0.12);
glass.rotation.z = -0.3;
inspector.userData.arms[1].add(glass);
inspector.userData.arms[1].rotation.x = -0.9;
inspector.userData.arms[1].rotation.z = -0.35;

const keeper = person({ coat: 0xb83a4b, apron: 0xfff1dc, apronTrim: 0xe8556d, hat: 'tophat', hatColor: 0x2c2440, band: 0xffd45a, mustache: true, pants: 0x3a2a3a });
const maker = person({ coat: 0x2f7f86, apron: 0xf6e7c8, apronTrim: 0x2f7f86, hat: 'bowler', hatColor: 0x5a3d7a, band: 0xffd45a, skin: 0xe8b892, pants: 0x2d3a44 });

// ---------- 摊位装置 ----------
const booth = new THREE.Group();
world.add(booth);
box(booth, 3.4, 1.0, 1.0, 0xb5794a, 0, 0.5, -0.55, { roughness: 0.6 });
box(booth, 3.6, 0.1, 1.15, 0xf3dfb8, 0, 1.04, -0.5);
for (let i = 0; i < 8; i++) box(booth, 0.42, 0.7, 0.04, i % 2 ? 0xfff4e4 : 0xd9485f, -1.5 + i * 0.43, 0.5, -0.03);
for (const s of [-1, 1]) cylinder(booth, 0.05, 0.05, 3.6, 0xf1e2c4, s * 1.65, 1.8, -0.95, 8);
for (let i = 0; i < 9; i++) box(booth, 0.38, 0.1, 1.3, i % 2 ? 0xfff4e4 : 0xe8556d, -1.52 + i * 0.38, 3.55, -0.45);
box(booth, 3.5, 0.12, 1.35, 0xc9485d, 0, 3.64, -0.45);

const wheelGroup = new THREE.Group();
world.add(wheelGroup);
const wheelSpin = new THREE.Group();
wheelGroup.add(wheelSpin);
const wheelRadius = 1.25;
function sectorMesh(index, total, color) {
  const a0 = (index / total) * Math.PI * 2;
  const a1 = ((index + 1) / total) * Math.PI * 2;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.absarc(0, 0, wheelRadius, a0, a1, false);
  shape.lineTo(0, 0);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: false, curveSegments: 6 });
  return new THREE.Mesh(geo, mat(color, { roughness: 0.4 }));
}
let wheelKey = '';
function buildWheel(total, wins) {
  const k = total + ':' + wins;
  if (k === wheelKey) return;
  wheelKey = k;
  wheelSpin.clear();
  for (let i = 0; i < total; i++) {
    const prize = i < wins;
    const color = prize ? 0xffc83d : (i % 2 ? 0xf7efe0 : 0x4aa3c7);
    wheelSpin.add(sectorMesh(i, total, color));
  }
  const rim = new THREE.Mesh(new THREE.TorusGeometry(wheelRadius + 0.05, 0.07, 10, 48), mat(0xd9a93a, { metalness: 0.55, roughness: 0.3 }));
  rim.position.z = 0.07;
  wheelSpin.add(rim);
  for (let i = 0; i < total; i++) {
    const a = (i / total) * Math.PI * 2;
    sphere(wheelSpin, 0.045, 0xfff4d0, Math.cos(a) * (wheelRadius + 0.05), Math.sin(a) * (wheelRadius + 0.05), 0.16, { emissive: 0xffd27a, emissiveIntensity: 0.6 });
  }
  // 大奖区上的星星
  for (let i = 0; i < wins; i++) {
    const a = ((i + 0.5) / total) * Math.PI * 2;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), mat(0xfff6d8, { emissive: 0xffe08a, emissiveIntensity: 0.5 }));
    star.position.set(Math.cos(a) * wheelRadius * 0.66, Math.sin(a) * wheelRadius * 0.66, 0.2);
    wheelSpin.add(star);
  }
  const hub = cylinder(wheelSpin, 0.2, 0.2, 0.2, 0xd9485f, 0, 0, 0.1, 20);
  hub.rotation.x = Math.PI / 2;
}
cylinder(wheelGroup, 0.09, 0.12, 1.2, 0x6b4a32, 0, 0.6, -0.12, 10);
wheelGroup.position.set(-0.55, 2.45, -0.35);
const pointer = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.32, 4), mat(0xd9283f));
pointer.rotation.x = Math.PI;
pointer.position.set(-0.55, 2.45 + wheelRadius + 0.2, -0.1);
world.add(pointer);

// 金球摸奖机
const ballMachine = new THREE.Group();
world.add(ballMachine);
{
  cylinder(ballMachine, 0.62, 0.7, 0.3, 0xd9a93a, 0, 0.15, 0, 24, { metalness: 0.4, roughness: 0.35 });
  const glassDome = new THREE.Mesh(new THREE.SphereGeometry(0.78, 24, 18), mat(0xcfefff, { transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.1 }));
  glassDome.position.y = 0.95;
  ballMachine.add(glassDome);
  cylinder(ballMachine, 0.8, 0.8, 0.06, 0xd9a93a, 0, 0.32, 0, 24, { metalness: 0.4 });
  const positions = [];
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 5; i++) {
      positions.push([(i - 2) * 0.28, 0.52 + row * 0.3, 0.28 - row * 0.12]);
    }
  }
  positions.forEach((p, i) => {
    const gold = i === 1 || i === 7;
    sphere(ballMachine, 0.17, gold ? 0xffb000 : 0xf7f4ff, p[0], p[1], p[2], gold ? { metalness: 0.6, roughness: 0.25, emissive: 0x8a6410, emissiveIntensity: 0.25 } : { roughness: 0.35 });
  });
  cylinder(ballMachine, 0.12, 0.16, 0.3, 0xd9485f, 0.62, 0.42, 0.45, 12).rotation.z = Math.PI / 2;
  ballMachine.position.set(-0.55, 1.08, -0.15);
  ballMachine.scale.setScalar(1.7);
}

// 试验结果柱状图
const chart = new THREE.Group();
world.add(chart);
box(chart, 1.55, 2.05, 0.1, 0x6a5296, 0, 1.1, -0.22, { roughness: 0.45 });
box(chart, 1.82, 0.1, 0.28, 0xd9a93a, 0, 2.24, -0.22, { metalness: 0.4, roughness: 0.3 });
const chartBase = box(chart, 1.55, 0.08, 0.42, 0x6b4f8a, 0, 0.08, 0.02);
const barWin = box(chart, 0.46, 1, 0.32, 0xffc83d, -0.38, 0.12, 0.08, { emissive: 0x8a6410, emissiveIntensity: 0.25 });
const barMiss = box(chart, 0.46, 1, 0.32, 0x5aa9d6, 0.38, 0.12, 0.08);
chart.scale.setScalar(0.72);
chart.position.set(1.55, 1.08, 0.55);
const CHART_MAX = 1.85;

// ---------- 标签 ----------
const labels = [];
function addLabel(className = '') {
  const node = document.createElement('div');
  node.className = 'scene-label ' + className;
  $('#labels').append(node);
  const label = { node, getPos: () => new THREE.Vector3(), visible: true, anchor: null };
  labels.push(label);
  return label;
}
const deviceLabel = addLabel('lead');
const prizeLabel = addLabel();
const inspectorLabel = addLabel();
const keeperLabel = addLabel();
const winLabel = addLabel('chart');
const missLabel = addLabel('chart');

function screenPoint(v) {
  const p = v.clone().project(camera);
  return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, z: p.z };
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
  const order = [deviceLabel, prizeLabel, winLabel, missLabel, inspectorLabel, keeperLabel];
  for (const label of order) {
    if (!label.visible) { label.node.style.visibility = 'hidden'; continue; }
    const w = label.node.offsetWidth || 40;
    const h = label.node.offsetHeight || 22;
    const a = screenPoint(label.getPos());
    const candidates = [];
    const dirs = label.prefer || [[0, -1], [0, 1], [1, 0], [-1, 0], [1, -1], [-1, -1], [1, 1], [-1, 1]];
    for (let ring = 0; ring < 6; ring++) {
      for (const [dx, dy] of dirs) {
        const gap = ring * (h * 0.6 + 4);
        candidates.push({
          x: a.x + dx * ((dx ? w / 2 + 8 : 0) + gap * (dx ? 1 : 0)) ,
          y: a.y + dy * ((dy ? h / 2 + 6 : 0) + gap * (dy ? 1 : 0)),
        });
      }
    }
    let best = null, bestScore = Infinity;
    candidates.forEach((c, i) => {
      const rect = { x: c.x, y: c.y, w, h };
      let score = i;
      for (const o of placed) if (overlaps(rect, o)) score += 1000;
      if (rect.x - w / 2 < area.left || rect.x + w / 2 > area.right || rect.y - h / 2 < area.top || rect.y + h / 2 > area.bottom) score += 2000;
      if (score < bestScore) { bestScore = score; best = rect; }
    });
    label.node.style.left = best.x + 'px';
    label.node.style.top = best.y + 'px';
    label.node.style.visibility = 'visible';
    placed.push(best);
  }
}
prizeLabel.prefer = [[-1, 0], [-1, -1], [0, -1], [-1, 1]];
deviceLabel.prefer = [[0, -1], [-1, -1], [1, -1]];
inspectorLabel.prefer = [[0, 1], [-1, 1], [1, 1], [0, -1]];
keeperLabel.prefer = [[0, 1], [1, 1], [-1, 1], [1, 0]];
winLabel.prefer = [[0, -1]];
missLabel.prefer = [[0, -1]];

// ---------- 镜头：把主体完整放在面板左侧 / 上方 ----------
const subject = new THREE.Box3();
let portraitFit = false;
function subjectPoints() {
  const pts = [];
  const push = (x, y, z) => pts.push(new THREE.Vector3(x, y, z));
  // 摊位与装置
  for (const x of [-2.3, 2.3]) for (const y of [0, 3.75]) for (const z of [-1.1, 0.2]) push(x, y, z);
  // 人物
  for (const p of [inspector, keeper.visible ? keeper : maker]) {
    for (const dx of [-0.5, 0.5]) for (const y of [0, 2.1]) for (const dz of [-0.4, 0.4]) push(p.position.x + dx, p.position.y + y, p.position.z + dz);
  }
  if (!portraitFit) { for (const x of [-5.2, 5.0]) push(x, 0, 3.8); }
  else { for (const x of [-3.4, 3.6]) push(x, 0, 1.7); }
  return pts;
}

function applyCamera() {
  const portrait = innerWidth <= 960;
  portraitFit = portrait;
  const area = availableArea();
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  inspector.position.set(portrait ? -2.55 : -2.75, 0, portrait ? 1.35 : 1.25);
  const keeperPos = portrait ? [2.55, 0, 1.2] : [3.05, 0, 0.9];
  keeper.position.set(...keeperPos);
  maker.position.set(...keeperPos);
  inspector.rotation.y = 0.25;
  keeper.rotation.y = -0.3;
  maker.rotation.y = -0.3;

  const dir = new THREE.Vector3(0, portrait ? 0.2 : 0.22, 1).normalize();
  const pts = subjectPoints();
  const target = new THREE.Vector3(0, 1.7, 0);
  function setDist(d) {
    camera.clearViewOffset();
    camera.position.copy(target).addScaledVector(dir, d);
    camera.lookAt(target);
    camera.updateMatrixWorld(true);
  }
  function bounds() {
    const s = pts.map(screenPoint);
    return {
      left: Math.min(...s.map(p => p.x)) - 10, right: Math.max(...s.map(p => p.x)) + 10,
      top: Math.min(...s.map(p => p.y)) - 34, bottom: Math.max(...s.map(p => p.y)) + 30,
    };
  }
  const width = area.right - area.left;
  const height = area.bottom - area.top;
  let low = 2, high = 80;
  for (let i = 0; i < 26; i++) {
    const mid = (low + high) / 2;
    setDist(mid);
    const b = bounds();
    if (b.right - b.left <= width && b.bottom - b.top <= height) high = mid; else low = mid;
  }
  setDist(high * 1.02);
  const b = bounds();
  const dx = (b.left + b.right) / 2 - (area.left + area.right) / 2;
  const dy = (b.top + b.bottom) / 2 - (area.top + area.bottom) / 2;
  camera.setViewOffset(innerWidth, innerHeight, dx, dy, innerWidth, innerHeight);
  camera.updateMatrixWorld(true);
}
function resize() {
  if (!renderer) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, softwareGL ? 1 : 2));
  renderer.setSize(innerWidth, innerHeight, false);
  applyCamera();
}

// ---------- 场景同步 ----------
let chartProgress = 1;
function setBar(bar, value) {
  const h = Math.max(0.04, (value / TRIALS) * CHART_MAX);
  bar.scale.y = h;
  bar.position.y = 0.12 + h / 2;
}
function syncScene() {
  const idx = state.caseIndex;
  const wins = activeWins();
  const balls = idx === 1;
  ballMachine.visible = balls;
  wheelGroup.visible = !balls;
  pointer.visible = !balls;
  if (!balls) buildWheel(12, wins);
  keeper.visible = idx !== 2;
  maker.visible = idx === 2;

  const zh = lang === 'zh';
  deviceLabel.node.textContent = idx === 0 ? t('wheelName') : idx === 1 ? t('ballName') : t('designName');
  deviceLabel.getPos = () => balls
    ? ballMachine.position.clone().add(new THREE.Vector3(0, 1.95, 0))
    : new THREE.Vector3(-0.55, 2.45 + wheelRadius + 0.55, -0.2);
  if (balls) {
    prizeLabel.node.textContent = zh ? '金球 2 个 · 共 10 个球' : '2 gold · 10 balls';
    prizeLabel.getPos = () => ballMachine.position.clone().add(new THREE.Vector3(-1.25, 0.9, 0.4));
  } else {
    prizeLabel.node.textContent = (zh ? '大奖区 ' : 'Prize ') + wins + (zh ? ' 个 · 共 12 格' : ' · 12 sectors');
    prizeLabel.getPos = () => new THREE.Vector3(-0.55 - wheelRadius - 0.1, 2.45 + 0.55, -0.1);
  }
  inspectorLabel.node.textContent = t('inspector');
  inspectorLabel.getPos = () => inspector.position.clone().add(new THREE.Vector3(0, 0.02, 0.45));
  keeperLabel.node.textContent = idx === 2 ? t('designerKeeper') : t('keeper');
  keeperLabel.getPos = () => keeper.position.clone().add(new THREE.Vector3(0, 0.02, 0.45));

  const shown = state.trialWins === null ? 0 : state.trialWins * chartProgress;
  setBar(barWin, shown);
  setBar(barMiss, state.trialWins === null ? 0 : (TRIALS - state.trialWins) * chartProgress);
  winLabel.node.textContent = t('win') + ' ' + (state.trialWins === null ? '—' : Math.round(shown));
  missLabel.node.textContent = t('miss') + ' ' + (state.trialWins === null ? '—' : Math.round((TRIALS - state.trialWins) * chartProgress));
  winLabel.getPos = () => new THREE.Vector3(chart.position.x - 0.42, barWin.position.y + barWin.scale.y / 2 + 0.05, 0.3);
  missLabel.getPos = () => new THREE.Vector3(chart.position.x + 0.42, barMiss.position.y + barMiss.scale.y / 2 + 0.05, 0.3);
}

// ---------- 状态与渲染 ----------
let trialAnimation = null;
function feedbackText() {
  const c = currentCase();
  const f = state.feedback;
  if (f === 'hint') return c.hintText;
  if (f === 'trialReady') return c.trialDone(state.trialWins);
  if (f === 'picked') return state.trialWins === null ? c.start : c.picked;
  if (f === 'missingTrial') return c.missingTrial;
  if (f === 'missingVerdict') return c.missingVerdict;
  if (f === 'wrong') return c.wrong;
  if (f === 'wrongDesign') return c.wrongDesign;
  if (f === 'staleTrial') return c.staleTrial;
  if (f === 'designing') return c.designing(state.prizeSlots);
  if (f === 'correct') return c.correct;
  if (f === 'running') return lang === 'zh' ? '千次试验仪正在转动，结果一根根升起……' : 'The trial machine is spinning and the bars are rising…';
  return c.start;
}

function theoryText() {
  if (!state.solved) return '?';
  const total = CASES[state.caseIndex].total;
  const wins = activeWins();
  const [n, d] = simplify(wins, total);
  const raw = formatFraction(wins, total);
  return n === wins ? raw : raw + ' = ' + formatFraction(n, d);
}

function renderNav() {
  const nav = $('#caseNav');
  nav.replaceChildren();
  [0, 1, 2].forEach((index) => {
    const marker = document.createElement('span');
    const done = index < state.caseIndex || (index === state.caseIndex && state.solved);
    marker.textContent = done ? '✓' : String(index + 1);
    if (done) marker.className = 'is-done';
    else if (index === state.caseIndex) marker.className = 'is-current';
    nav.append(marker);
  });
  nav.setAttribute('aria-label', t('navLabel'));
}

function render() {
  const c = currentCase();
  const designer = state.caseIndex === 2;
  $('#caseKicker').textContent = c.kicker;
  $('#caseTitle').textContent = c.title;
  $('#casePrompt').textContent = c.prompt;
  $('#claimReadout').textContent = c.claim;
  $('#theoryReadout').textContent = theoryText();
  $('#experimentReadout').textContent = state.trialWins === null || state.feedback === 'running'
    ? '—'
    : state.trialWins + '/1000 · ' + (state.trialWins / 10).toFixed(1) + '%';
  const status = $('#status');
  status.textContent = feedbackText();
  const bad = ['wrong', 'wrongDesign', 'staleTrial', 'missingTrial', 'missingVerdict'].includes(state.feedback);
  status.className = 'status' + (state.solved ? ' is-correct' : bad ? ' is-wrong' : '');
  $('#caseDesk').dataset.result = state.solved ? 'correct' : bad ? 'wrong' : 'idle';
  const lesson = $('#lessonCard');
  lesson.hidden = !(state.solved || state.feedback === 'hint');
  $('#lessonText').textContent = state.feedback === 'hint' && !state.solved ? c.hintText : c.lesson + (state.solved ? ' ' + theoryText() : '');

  $('#designer').hidden = !designer;
  $('#verdicts').hidden = designer;
  $('#verdicts').setAttribute('aria-label', t('verdictLabel'));
  $('#prizeSlots').textContent = String(state.prizeSlots);
  $('#minusBtn').disabled = state.solved || demo.active || state.prizeSlots <= 1;
  $('#plusBtn').disabled = state.solved || demo.active || state.prizeSlots >= 6;
  $('#minusBtn').setAttribute('aria-label', t('decrease'));
  $('#plusBtn').setAttribute('aria-label', t('increase'));
  document.querySelectorAll('[data-verdict]').forEach((button) => {
    const selected = button.dataset.verdict === state.selectedVerdict;
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-pressed', String(selected));
    button.classList.toggle('is-right', state.solved && button.dataset.verdict === CASES[state.caseIndex].expected);
    button.classList.toggle('is-wrong', !state.solved && state.feedback === 'wrong' && selected);
    button.disabled = state.solved || demo.active;
  });
  $('#trialBtn span').textContent = state.trialWins === null ? t('trial') : t('rerun');
  $('#trialBtn').disabled = state.solved || demo.active || Boolean(trialAnimation);
  $('#checkBtn span').textContent = designer ? t('launch') : t('check');
  $('#checkBtn').hidden = state.solved;
  $('#checkBtn').disabled = demo.active || Boolean(trialAnimation);
  $('#nextBtn').hidden = !state.solved || demo.active;
  $('#nextBtn span').textContent = state.caseIndex === 2 ? t('finish') : t('next');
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
  syncScene();
  applyCamera();
}

function runTrial() {
  if (state.solved || demo.active || trialAnimation) return;
  const wins = activeWins();
  const result = simulate(CASES[state.caseIndex].total, wins, seedFor(state.caseIndex, wins));
  state.trialWins = result;
  state.trialSlots = wins;
  state.feedback = 'running';
  saveState();
  sound.machine();
  render();
  const started = performance.now();
  const animate = (now) => {
    const progress = Math.min(1, (now - started) / 700);
    chartProgress = progress;
    syncScene();
    if (progress < 1) { trialAnimation = requestAnimationFrame(animate); return; }
    trialAnimation = null;
    chartProgress = 1;
    state.feedback = 'trialReady';
    saveState();
    sound.success();
    render();
  };
  trialAnimation = requestAnimationFrame(animate);
}
function selectVerdict(verdict) {
  if (state.solved || demo.active || state.caseIndex === 2) return;
  state.selectedVerdict = verdict;
  state.feedback = 'picked';
  sound.select();
  saveState();
  render();
}
function adjustPrize(delta) {
  if (state.solved || demo.active || state.caseIndex !== 2) return;
  const next = Math.max(1, Math.min(6, state.prizeSlots + delta));
  if (next === state.prizeSlots) { sound.error(); return; }
  state.prizeSlots = next;
  state.feedback = 'designing';
  sound.select();
  saveState();
  render();
}
function checkAnswer() {
  if (state.solved || demo.active || trialAnimation) return;
  const designer = state.caseIndex === 2;
  if (state.trialWins === null) {
    state.feedback = 'missingTrial';
    sound.error(); render(); return;
  }
  if (designer) {
    if (state.trialSlots !== state.prizeSlots) {
      state.feedback = 'staleTrial';
      sound.error(); render(); return;
    }
    if (!designMatches(state.prizeSlots)) {
      state.feedback = 'wrongDesign';
      sound.error(); render(); return;
    }
  } else {
    if (!state.selectedVerdict) {
      state.feedback = 'missingVerdict';
      sound.error(); render(); return;
    }
    if (state.selectedVerdict !== CASES[state.caseIndex].expected) {
      state.feedback = 'wrong';
      sound.error(); render(); return;
    }
  }
  state.solved = true;
  state.feedback = 'correct';
  saveState();
  sound.success();
  window.cool?.stage?.('case-' + (state.caseIndex + 1));
  render();
}
function nextCase() {
  if (!state.solved || demo.active) return;
  if (state.caseIndex === 2) {
    state.completed = true;
    saveState();
    window.cool?.complete?.();
    render();
    return;
  }
  state = { ...freshState(), caseIndex: state.caseIndex + 1 };
  saveState();
  window.cool?.stage?.('case-' + (state.caseIndex + 1));
  render();
}
function resetCase() {
  if (demo.active || state.solved) return;
  if (trialAnimation) { cancelAnimationFrame(trialAnimation); trialAnimation = null; }
  chartProgress = 1;
  const index = state.caseIndex;
  state = { ...freshState(), caseIndex: index };
  saveState();
  render();
}
function playAgain() {
  state = freshState();
  saveState();
  $('#finale').hidden = true;
  $('#course').inert = false;
  $('#topbar').inert = false;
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

$('#verdicts').addEventListener('click', (event) => {
  const button = event.target.closest('[data-verdict]');
  if (button) selectVerdict(button.dataset.verdict);
});
$('#minusBtn').addEventListener('click', () => adjustPrize(-1));
$('#plusBtn').addEventListener('click', () => adjustPrize(1));
$('#trialBtn').addEventListener('click', runTrial);
$('#checkBtn').addEventListener('click', checkAnswer);
$('#nextBtn').addEventListener('click', nextCase);
$('#hintBtn').addEventListener('click', () => { if (!demo.active && !state.solved) { state.feedback = 'hint'; saveState(); render(); } });
$('#resetBtn').addEventListener('click', resetCase);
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
let spinBoost = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  const spinning = state.feedback === 'running';
  wheelSpin.rotation.z -= spinning ? 0.22 : 0.0035;
  ferris.rotation.z = now / 9000;
  carousel.rotation.y = now / 5000;
  bulbs.forEach((b, i) => { b.material.emissiveIntensity = 0.8 + Math.sin(now / 380 + i) * 0.35; });
  balloons.forEach((b, i) => { b.position.y = b.userData.baseY + Math.sin(now / 900 + i) * 0.08; });
  inspector.position.y = Math.sin(now / 700) * 0.02;
  inspector.userData.arms[1].rotation.z = -0.35 + Math.sin(now / 520) * 0.08;
  keeper.userData.arms[0].rotation.z = -0.25 - Math.sin(now / 600) * 0.15;
  maker.userData.arms[0].rotation.z = -0.25 - Math.sin(now / 640) * 0.15;
  keeper.position.y = Math.sin(now / 760 + 1) * 0.018;
  maker.position.y = Math.sin(now / 760 + 1) * 0.018;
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
