import * as THREE from 'three';
import { CASES, checkoutPair, formatYuan, judgeReport } from './model.mjs';

const I18N = {
  zh: {
    doc: '折扣侦探 · KidsLab', back: '返回平台', title: '折扣侦探',
    guidedDemo: '完整演示', demoWhatTag: '这是什么', demoHowTag: '怎么玩',
    demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始玩',
    startingPrice: '原始标价', pending: '待查',
    evidenceLegend: '哪张算式能当证据？', verdictLegend: '你的调查结论是？',
    hint: '线索提示', fileReport: '提交调查报告', nextCase: '下一宗案件', finish: '领取神探徽章',
    resetCase: '清空本案选择', playAgain: '重新巡街办案',
    soundOff: '关闭声音', soundOn: '打开声音', theme: '切换主题', navLabel: '案件进度',
    chooseBoth: '报告还缺一页：算式证据和调查结论都要选。下一步把两项都选上。',
    partialEvidence: '算式证据已夹进案卷。下一步选择调查结论。',
    partialVerdict: '调查结论已记下。下一步选择一张算式证据。',
    ready: '证据和结论都已选好。下一步提交调查报告。',
    detective: '侦探',
    finalKicker: '三宗促销疑案全部侦破',
    finalTitle: '你成为了“百分数神探”！',
    finalText: '促销口号会变装，实际付款不会说谎。把百分数变成小数，算出每条路线的到手价，再比较大小。',
    cases: [
      {
        kicker: '购物街 7 号 · 价格变装',
        title: '提价 25% 再打八折，真的便宜了吗？',
        prompt: '两家店原价都是 100 元。算出实际付款，再判断谁更便宜。',
        shops: ['闪闪商店', '老实商店'],
        offers: ['先涨 25%，再打八折', '原价 100 元'],
        starting: '¥100',
        results: ['¥100', '¥100'],
        evidence: [
          ['100 × 1.25 × 0.8 = 100', '每一步都乘对应倍率'],
          ['100 × (25% − 20%) = 5', '把涨价和折扣直接相减'],
          ['100 × (1 − 25% + 20%) = 95', '把两个百分数都加减在原价上'],
        ],
        verdicts: ['两家一样贵', 'A 店便宜', 'B 店便宜'],
        start: '先选一张算式证据，再选择你的结论。',
        hintText: '“打八折”是付现价的 80%。先把 100 元乘 1.25，再把新价格乘 0.8。',
        wrongEvidence: '这张算式把连续两次变价混在了一起。每次百分数都作用在当时的价格上。',
        wrongVerdict: '算式证据已经算出两条路线的到手价。再比较一次 ¥100 和 ¥100。',
        correctText: '识破价格变装！100 × 1.25 × 0.8 = 100，两家实际都付 100 元。下一步去下一宗案件。',
      },
      {
        kicker: '双份甜品屋 · 半价迷雾',
        title: '第二件半价，平均相当于几折？',
        prompt: '同款点心每件 80 元，一次买两件。请算总价和平均折扣。',
        shops: ['甜甜屋', '原价柜台'],
        offers: ['第二件半价', '两件都按原价'],
        starting: '2 × ¥80',
        results: ['¥120', '¥160'],
        evidence: [
          ['(80 + 40) ÷ 160 = 75%', '实际总价除以原总价'],
          ['40 ÷ 80 = 50%', '只看第二件的折扣'],
          ['(80 − 40) ÷ 160 = 25%', '只看省下的钱占多少'],
        ],
        verdicts: ['平均五折', '平均七五折', '平均二五折'],
        start: '第二件确实是半价，但要算两件合起来平均付了原价的百分之几。先选算式证据。',
        hintText: '两件原价一共 160 元，活动后付 120 元。用 120 ÷ 160。',
        wrongEvidence: '你只盯住了第二件或省下的钱。要用“两件实际总价 ÷ 两件原总价”。',
        wrongVerdict: '总价证据显示付了原总价的 75%，这正是平均七五折。',
        correctText: '迷雾散开！两件共付 120 元，120 ÷ 160 = 75%，平均是七五折。下一步去下一宗案件。',
      },
      {
        kicker: '大采购中心 · 方案对决',
        title: '满 300 减 80 和七五折，哪个更省？',
        prompt: '购物车原价 360 元，两种活动只能选一种。分别算到手价。',
        shops: ['满减中心', '折扣百货'],
        offers: ['满 300 减 80', '全单七五折'],
        starting: '¥360',
        results: ['¥280', '¥270'],
        evidence: [
          ['360 − 80 = 280；360 × 0.75 = 270', '分别算两种到手价'],
          ['300 − 80 = 220；360 × 0.75 = 270', '把门槛当成购物车原价'],
          ['360 × (0.75 − 0.8) = −18', '把金额优惠误当成折扣率'],
        ],
        verdicts: ['满减更省', '两种一样', '七五折省 10 元'],
        start: '“满 300”只是使用门槛，不是新的标价。两种活动都从 360 元开始算。先选算式证据。',
        hintText: '满减价是 360 − 80；折扣价是 360 × 0.75。到手价更小的方案更省。',
        wrongEvidence: '门槛不是标价，80 元也不是 80%。两种方案都要从购物车的 360 元出发。',
        wrongVerdict: '两张收据分别是 280 元和 270 元。少付的那张还要比较相差多少。',
        correctText: '终极结案！满减付 280 元，七五折付 270 元，七五折刚好多省 10 元。下一步领取徽章。',
      },
    ],
    demo: [
      { title: '第 1 步：走进购物街', what: '这里是折扣侦探的购物街。两家店挂着促销牌，侦探站在街心核对标价。', how: '先看店招上的促销说法，再看面板上的原始标价。到手价在结案前显示“待查”。' },
      { title: '第 2 步：连续变价', what: '提价 25% 是乘 1.25，打八折是再乘 0.8。两次变化作用在当时的价格上。', how: '第一宗案件先选能逐步相乘的算式，再选结论，最后提交调查报告。' },
      { title: '第 3 步：平均折扣', what: '第二件半价，不等于两件平均都是五折。要用两件实际总价除以两件原总价。', how: '第二宗案件比较甜品屋和原价柜台。选对证据和“平均七五折”。' },
      { title: '第 4 步：满减和折扣', what: '“满 300 减 80”里的 300 只是门槛。购物车是 360 元，两种方案都从 360 元算起。', how: '第三宗案件分别算出 280 元和 270 元，再判断谁少付 10 元。' },
      { title: '第 5 步：三处要对上', what: '街上的店招、面板上的标价和你选的算式，必须说的是同一组数。结案前不要把答案写在街上。', how: '每选一步，状态条会告诉你下一步。演示不会改掉你的进度。看完后点「开始玩」。' },
    ],
  },
  en: {
    doc: 'Discount Detective · KidsLab', back: 'Back to platform', title: 'Discount Detective',
    guidedDemo: 'Guided demo', demoWhatTag: 'What is this', demoHowTag: 'How to play',
    demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Start',
    startingPrice: 'LIST PRICE', pending: 'CHECK',
    evidenceLegend: 'Which equation proves the case?', verdictLegend: 'What is your verdict?',
    hint: 'Clue', fileReport: 'File report', nextCase: 'Next case', finish: 'Claim detective badge',
    resetCase: 'Clear this case', playAgain: 'Patrol again',
    soundOff: 'Turn sound off', soundOn: 'Turn sound on', theme: 'Switch theme', navLabel: 'Case progress',
    chooseBoth: 'One report page is missing: choose both an equation and a verdict.',
    partialEvidence: 'The equation is in the file. Next, choose your verdict.',
    partialVerdict: 'The verdict is noted. Next, choose an equation.',
    ready: 'Evidence and verdict selected. Next, file the report.',
    detective: 'Detective',
    finalKicker: 'ALL THREE SALE CASES SOLVED',
    finalTitle: 'You are now a Percent Detective!',
    finalText: 'Sale slogans can wear disguises, but checkout prices do not lie. Turn percents into decimals, calculate each route, then compare.',
    cases: [
      {
        kicker: 'SHOPPING STREET 7 · PRICE DISGUISE',
        title: 'Raise 25%, then take 20% off—is it cheaper?',
        prompt: 'Both shops start at 100 coins. Find each checkout price and compare.',
        shops: ['Sparkle Shop', 'Honest Shop'],
        offers: ['Up 25%, then 20% off', 'List price 100'],
        starting: '100',
        results: ['100', '100'],
        evidence: [
          ['100 × 1.25 × 0.8 = 100', 'Multiply by each rate in order'],
          ['100 × (25% − 20%) = 5', 'Subtract the two rates directly'],
          ['100 × (1 − 25% + 20%) = 95', 'Add both changes to the first price'],
        ],
        verdicts: ['Same price', 'Shop A is cheaper', 'Shop B is cheaper'],
        start: 'Choose one equation as evidence, then choose your verdict.',
        hintText: '“20% off” means paying 80% of the current price. Multiply 100 by 1.25, then by 0.8.',
        wrongEvidence: 'That equation mixes two consecutive price changes. Each percent acts on the current price.',
        wrongVerdict: 'Your equation found both checkout prices. Compare 100 with 100 once more.',
        correctText: 'Disguise exposed! 100 × 1.25 × 0.8 = 100, so both shops charge 100. Next, open the next case.',
      },
      {
        kicker: 'DESSERT DUO · HALF-PRICE HAZE',
        title: 'Second item half price—what is the average discount?',
        prompt: 'Each treat costs 80 coins and you buy two. Find the total and average rate.',
        shops: ['Sweet Pair', 'Regular Counter'],
        offers: ['2nd item half price', 'Regular price'],
        starting: '2 × 80',
        results: ['120', '160'],
        evidence: [
          ['(80 + 40) ÷ 160 = 75%', 'Sale total divided by regular total'],
          ['40 ÷ 80 = 50%', 'Look only at the second item'],
          ['(80 − 40) ÷ 160 = 25%', 'Look only at the savings'],
        ],
        verdicts: ['50% average', '75% average', '25% average'],
        start: 'The second item is half price, but what percent of the two-item total do you pay? Choose an equation first.',
        hintText: 'The regular total is 160 and the sale total is 120. Calculate 120 ÷ 160.',
        wrongEvidence: 'You only measured the second item or the savings. Use “sale total ÷ regular total.”',
        wrongVerdict: 'The receipt says you pay 75% of the regular total. That is the average rate.',
        correctText: 'Haze cleared! The pair costs 120, and 120 ÷ 160 = 75%, so the average is 25% off. Next, open the next case.',
      },
      {
        kicker: 'MEGA CART · OFFER SHOWDOWN',
        title: 'Save 80 over 300, or take 25% off?',
        prompt: 'The cart total is 360 coins, and only one offer may be used. Find both prices.',
        shops: ['Threshold Center', 'Discount Store'],
        offers: ['Save 80 over 300', 'Pay 75% of the total'],
        starting: '360',
        results: ['280', '270'],
        evidence: [
          ['360 − 80 = 280; 360 × 0.75 = 270', 'Calculate both checkout prices'],
          ['300 − 80 = 220; 360 × 0.75 = 270', 'Treat the threshold as the cart total'],
          ['360 × (0.75 − 0.8) = −18', 'Treat an 80-coin saving as an 80% rate'],
        ],
        verdicts: ['Save-80 wins', 'They are equal', '75% saves 10 more'],
        start: 'The 300 is only a threshold, not a new price. Start both calculations from 360. Choose an equation first.',
        hintText: 'The threshold offer is 360 − 80. The percent offer is 360 × 0.75. The lower checkout price wins.',
        wrongEvidence: 'The threshold is not the price, and 80 coins is not 80%. Start both routes from 360.',
        wrongVerdict: 'The two receipts are 280 and 270. Pick the lower one and find the difference.',
        correctText: 'Final case closed! The prices are 280 and 270, so paying 75% saves 10 more coins. Next, claim the badge.',
      },
    ],
    demo: [
      { title: 'Step 1: Enter the shopping street', what: 'This is the Discount Detective street. Two shops hang sale signs, and the detective checks the list price.', how: 'Read the sale signs, then the list price on the panel. Checkout prices stay hidden until the case is solved.' },
      { title: 'Step 2: Two changes in a row', what: 'A 25% increase multiplies by 1.25. Paying 80% multiplies the new price by 0.8.', how: 'In case 1, choose the equation that multiplies step by step, then choose the verdict and file the report.' },
      { title: 'Step 3: Average discount', what: 'Half price on the second item does not make the average half price. Divide the sale total by the regular total.', how: 'In case 2, compare the dessert shop with the regular counter and choose the 75% average.' },
      { title: 'Step 4: Threshold or percent', what: 'The 300 in “save 80 over 300” is only a threshold. The cart is 360, so both offers start from 360.', how: 'In case 3, find 280 and 270, then decide which offer saves 10 more.' },
      { title: 'Step 5: Keep three places in step', what: 'The shop signs, the list price on the panel, and the equation you choose must describe the same numbers.', how: 'After each choice, the status bar says what to do next. The demo does not change your progress. Tap Start when you are ready.' },
    ],
  },
};

const STORAGE_KEY = 'kidslab.sale-detective';
const SOUND_KEY = 'kidslab.sound.muted';
const $ = (selector) => document.querySelector(selector);
let t = (key) => I18N[lang][key] ?? key;
let lang = 'zh';

function freshState() {
  return { caseIndex: 0, selectedEvidence: null, selectedVerdict: null, solved: false, completed: false, feedback: 'start' };
}
function loadState() {
  const fallback = freshState();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!saved || !Number.isInteger(saved.caseIndex) || saved.caseIndex < 0 || saved.caseIndex >= CASES.length) return fallback;
    const selectedEvidence = Number.isInteger(saved.selectedEvidence) ? saved.selectedEvidence : null;
    const selectedVerdict = Number.isInteger(saved.selectedVerdict) ? saved.selectedVerdict : null;
    const solved = Boolean(saved.solved);
    return {
      caseIndex: saved.caseIndex,
      selectedEvidence,
      selectedVerdict,
      solved,
      completed: Boolean(saved.completed),
      feedback: typeof saved.feedback === 'string' ? saved.feedback : 'start',
    };
  } catch { return fallback; }
}
let state = loadState();
let demo = { active: false, step: 0, snapshot: null };
function saveState() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {} }

const sound = {
  muted: false, ctx: null,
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
  select() { this.tone(520, 0.08); },
  error() { this.tone(160, 0.16, 'sawtooth'); },
  success() { this.tone(680, 0.16); },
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

const canvas = $('#streetScene');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); }
catch { $('#nogl').hidden = false; }
const softwareGL = renderer ? detectSoftware() : false;
if (renderer) renderer.shadowMap.enabled = false;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf0c9a0);
scene.fog = new THREE.Fog(0xf0c9a0, 42, 90);
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 80);
const street = new THREE.Group();
scene.add(street);

function mat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.06, ...extra });
}
function box(parent, w, h, d, color, x, y, z, extra) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

scene.add(new THREE.HemisphereLight(0xfff4e4, 0x6a4a38, 1.15));
const key = new THREE.DirectionalLight(0xffe0b0, 1.45);
key.position.set(-4, 8, 6);
scene.add(key);
const fill = new THREE.PointLight(0xffd27a, 1.1, 16);
fill.position.set(2.4, 3.2, 3.2);
scene.add(fill);
const shopGlow = new THREE.PointLight(0xffb36b, 0.9, 10);
shopGlow.position.set(-2.2, 2.2, 1.2);
scene.add(shopGlow);

box(street, 60, 0.28, 60, 0xc9a27a, 0, -0.14, 8, { roughness: 0.86 });
box(street, 22, 0.08, 7.2, 0xb08968, 0, 0.02, 2.4, { roughness: 0.9 });
for (let i = -8; i <= 8; i++) {
  box(street, 0.06, 0.02, 7, 0x8d6a4e, i * 1.15, 0.07, 2.4);
}
box(street, 60, 16, 0.35, 0xc98478, 0, 7.2, -6.4, { roughness: 0.8 });

const skyline = [
  [-7.4, 2.4, 1.6, 0xd9846a], [-5.4, 3.1, 1.5, 0xc46b62], [-3.5, 2.2, 1.4, 0xe0a36a],
  [3.6, 2.6, 1.5, 0xc97858], [5.6, 3.3, 1.6, 0xb85d62], [7.5, 2.3, 1.5, 0xd49262],
];
skyline.forEach(([x, h, w, color]) => {
  box(street, w, h, 1.1, color, x, h / 2, -5.4);
  for (let row = 0; row < 2; row++) {
    box(street, 0.28, 0.32, 0.06, 0xffe2a0, x - 0.28, 0.7 + row * 0.7, -4.82, { emissive: 0xffc56a, emissiveIntensity: 0.45 });
    box(street, 0.28, 0.32, 0.06, 0xffe2a0, x + 0.28, 0.7 + row * 0.7, -4.82, { emissive: 0xffc56a, emissiveIntensity: 0.35 });
  }
});

function shop(x, wall, awning) {
  const g = new THREE.Group();
  box(g, 2.7, 2.5, 1.8, wall, 0, 1.25, 0, { roughness: 0.62 });
  box(g, 2.9, 0.16, 2.05, 0x6b3e32, 0, 2.58, 0.05);
  const cloth = box(g, 2.85, 0.12, 0.85, awning, 0, 2.15, 1.05);
  cloth.rotation.x = 0.18;
  for (let i = -2; i <= 2; i++) box(g, 0.28, 0.16, 0.86, i % 2 ? 0xfff4e4 : awning, i * 0.52, 2.08, 1.08);
  box(g, 1.15, 1.35, 0.08, 0x7ec8e0, -0.55, 1.15, 0.92, { roughness: 0.18, metalness: 0.15, transparent: true, opacity: 0.72 });
  box(g, 0.7, 1.45, 0.08, 0x5a3428, 0.72, 0.78, 0.92);
  box(g, 2.2, 0.16, 0.7, 0x8a5538, 0, 0.72, 1.25, { roughness: 0.45 });
  g.position.set(x, 0, -2.3);
  street.add(g);
  return g;
}
shop(-2.55, 0xf2d2b0, 0xd4534a);
shop(2.55, 0xe7c7a4, 0x3d7ea6);

function lamp(x, z) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.4, 8), mat(0x3c3a42, { metalness: 0.45, roughness: 0.35 }));
  pole.position.y = 1.2;
  g.add(pole);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), mat(0xffe3a0, { emissive: 0xffc45a, emissiveIntensity: 0.8 }));
  bulb.position.y = 2.45;
  g.add(bulb);
  g.position.set(x, 0, z);
  street.add(g);
  return bulb;
}
const bulbs = [lamp(-4.6, 0.4), lamp(4.7, 0.2)];

function crate(x, z, color) {
  box(street, 0.7, 0.55, 0.7, color, x, 0.28, z, { roughness: 0.7 });
  box(street, 0.74, 0.06, 0.74, 0x6a432c, x, 0.56, z);
}
crate(-4.5, 2.6, 0xb56a3c);
crate(-3.7, 3.1, 0xc9844a);
crate(4.4, 2.8, 0xa85a38);

function plant(x, z) {
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.32, 10), mat(0xb85a3a));
  pot.position.set(x, 0.16, z);
  street.add(pot);
  const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), mat(0x3f8a4a));
  leaf.position.set(x, 0.52, z);
  leaf.scale.set(1, 0.8, 1);
  street.add(leaf);
}
plant(-5.2, 1.5);
plant(5.3, 1.7);
box(street, 1.6, 0.12, 0.46, 0x8a5a3a, 0.1, 0.42, 3.5);
box(street, 0.1, 0.36, 0.4, 0x6a432c, -0.55, 0.18, 3.5);
box(street, 0.1, 0.36, 0.4, 0x6a432c, 0.75, 0.18, 3.5);

function person(options) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.55, 4, 10), mat(options.coat));
  body.position.y = 0.78;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), mat(options.skin || 0xf0c7a0));
  head.position.y = 1.52;
  g.add(head);
  [-0.1, 0.1].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), mat(0x1b1420));
    eye.position.set(ex, 1.56, 0.26);
    g.add(eye);
  });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.015, 6, 12, Math.PI), mat(0x6a3040));
  smile.rotation.x = Math.PI;
  smile.position.set(0, 1.4, 0.26);
  g.add(smile);
  if (options.hat === 'detective') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 16), mat(0x6b4a32));
    brim.position.y = 1.78;
    g.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.28, 14), mat(0x7a5538));
    crown.position.y = 1.94;
    g.add(crown);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.305, 0.06, 14), mat(0x3d2a22));
    band.position.y = 1.84;
    g.add(band);
  }
  if (options.hat === 'cap') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), mat(options.cap || 0xc45b4a));
    cap.scale.set(1.05, 0.5, 1);
    cap.position.y = 1.74;
    g.add(cap);
  }
  if (options.apron) {
    box(g, 0.42, 0.55, 0.08, options.apron, 0, 0.72, 0.28);
  }
  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.36, 4, 8), mat(options.coat));
  armL.position.set(-0.4, 0.9, 0.02);
  armL.rotation.z = 0.45;
  g.add(armL);
  const armR = armL.clone();
  armR.position.x = 0.4;
  armR.rotation.z = -0.45;
  g.add(armR);
  g.userData.arms = [armL, armR];
  [-0.14, 0.14].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.28, 3, 8), mat(0x2c3344));
    leg.position.set(lx, 0.28, 0);
    g.add(leg);
  });
  return g;
}

const detective = person({ coat: 0xc4a06a, hat: 'detective', skin: 0xf2c9a4 });
detective.scale.setScalar(1.18);
detective.position.set(0.05, 0, 1.15);
street.add(detective);
const glass = new THREE.Group();
const rim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 18), mat(0xd8b15a, { metalness: 0.6, roughness: 0.28 }));
glass.add(rim);
const lens = new THREE.Mesh(new THREE.CircleGeometry(0.14, 18), mat(0xbfe7f2, { transparent: true, opacity: 0.45, roughness: 0.1 }));
glass.add(lens);
const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 8), mat(0x5a3a28));
handle.position.y = -0.28;
glass.add(handle);
glass.position.set(0.62, 1.15, 0.28);
glass.rotation.z = -0.4;
detective.add(glass);

const keeperA = person({ coat: 0xd4534a, hat: 'cap', cap: 0x8d2f3a, apron: 0xfff1dc });
keeperA.position.set(-2.55, 0, -1.15);
keeperA.scale.setScalar(1.05);
street.add(keeperA);
const keeperB = person({ coat: 0x3d7ea6, hat: 'cap', cap: 0x24587a, apron: 0xf7efe4, skin: 0xe8b892 });
keeperB.position.set(2.55, 0, -1.15);
keeperB.scale.setScalar(1.05);
street.add(keeperB);

const props = new THREE.Group();
street.add(props);
function stall(x, z, color) {
  box(street, 1.1, 0.7, 0.7, color, x, 0.35, z, { roughness: 0.6 });
  box(street, 1.2, 0.08, 0.8, 0xfff1dc, x, 0.74, z);
}
stall(-3.4, 4.2, 0xc46a42);
stall(3.5, 4.4, 0x3f7f78);
plant(-1.6, 4.6);
plant(1.8, 4.8);

function rebuildProps() {
  props.clear();
  const idx = state.caseIndex;
  if (idx === 1) {
    [-2.55, 2.55].forEach((x, i) => {
      const cake = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.18, 14), mat(i ? 0xf2c14e : 0xf08ab0));
      cake.position.set(x, 0.9, -0.85);
      props.add(cake);
      const cream = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), mat(0xfff6ea));
      cream.position.set(x, 1.04, -0.85);
      props.add(cream);
    });
  } else if (idx === 2) {
    const cart = new THREE.Group();
    box(cart, 0.7, 0.38, 0.48, 0xd0d5dc, 0, 0.42, 0, { metalness: 0.35, roughness: 0.35 });
    box(cart, 0.08, 0.42, 0.08, 0x6a7380, 0.28, 0.7, -0.16, { metalness: 0.4 });
    cart.position.set(0.15, 0, 2.35);
    props.add(cart);
  } else {
    [-2.2, 2.9].forEach((x) => {
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.18), mat(0xe7b15a));
      bag.position.set(x, 0.28, 1.7);
      props.add(bag);
    });
  }
}

const labels = [];
function addLabel(className = '') {
  const node = document.createElement('div');
  node.className = 'scene-label ' + className;
  $('#labels').append(node);
  const label = { node, getPos: () => new THREE.Vector3(), visible: true };
  labels.push(label);
  return label;
}
const shopALabel = addLabel('lead');
shopALabel.getPos = () => new THREE.Vector3(-2.55, 3.35, -1.0);
const shopBLabel = addLabel('lead');
shopBLabel.getPos = () => new THREE.Vector3(2.55, 3.35, -1.0);
const offerALabel = addLabel();
offerALabel.getPos = () => new THREE.Vector3(-2.55, 2.72, -0.6);
const offerBLabel = addLabel();
offerBLabel.getPos = () => new THREE.Vector3(2.55, 2.72, -0.6);
const detectiveLabel = addLabel();
detectiveLabel.getPos = () => new THREE.Vector3(0.05, 2.15, 1.35);
const priceALabel = addLabel('price');
priceALabel.getPos = () => new THREE.Vector3(-3.35, 0.55, 0.6);
const priceBLabel = addLabel('price');
priceBLabel.getPos = () => new THREE.Vector3(3.35, 0.55, 0.6);

function copy() { return t('cases')[state.caseIndex]; }

function syncScene() {
  const current = copy();
  shopALabel.node.textContent = 'A · ' + current.shops[0];
  shopBLabel.node.textContent = 'B · ' + current.shops[1];
  offerALabel.node.textContent = current.offers[0];
  offerBLabel.node.textContent = current.offers[1];
  detectiveLabel.node.textContent = t('detective');
  const pair = checkoutPair(state.caseIndex);
  priceALabel.node.textContent = state.solved ? formatYuan(pair[0]).replace('¥', lang === 'en' ? '' : '¥') : t('pending');
  priceBLabel.node.textContent = state.solved ? formatYuan(pair[1]).replace('¥', lang === 'en' ? '' : '¥') : t('pending');
  if (lang === 'en' && state.solved) {
    priceALabel.node.textContent = String(pair[0]);
    priceBLabel.node.textContent = String(pair[1]);
  }
  rebuildProps();
}

function updateLabels() {
  const panel = $('#sidePanel').getBoundingClientRect();
  const portrait = innerWidth <= 960;
  const panelLeft = portrait ? innerWidth : panel.left;
  const panelTop = portrait ? panel.top : innerHeight;
  const statusBottom = $('#status').getBoundingClientRect().bottom;
  const placed = [];
  labels.forEach((label) => {
    if (!label.visible) { label.node.style.visibility = 'hidden'; return; }
    const p = label.getPos().clone().project(camera);
    let x = (p.x * 0.5 + 0.5) * innerWidth;
    let y = (-p.y * 0.5 + 0.5) * innerHeight;
    const w = label.node.offsetWidth || 40;
    const h = label.node.offsetHeight || 24;
    for (const other of placed) {
      if (Math.abs(other.x - x) < (other.w + w) / 2 + 6 && Math.abs(other.y - y) < (other.h + h) / 2 + 4) {
        const up = other.y - (other.h + h) / 2 - 6;
        const down = other.y + (other.h + h) / 2 + 6;
        y = up - h / 2 < statusBottom + 4 ? down : up;
      }
    }
    label.node.style.left = x + 'px';
    label.node.style.top = y + 'px';
    const hidden = p.z > 1 || x - w / 2 < 6 || x + w / 2 > panelLeft - 8 || y - h / 2 < statusBottom + 4 || y + h / 2 > panelTop - 6;
    label.node.style.visibility = hidden ? 'hidden' : 'visible';
    if (!hidden) placed.push({ x, y, w, h });
  });
}

function applyCamera() {
  const portrait = innerWidth <= 960;
  const usable = (innerWidth > 960 ? $('#sidePanel').getBoundingClientRect().left : innerWidth) / innerWidth;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  const span = portrait ? 5.5 : 7.0;
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const byWidth = span / (tanV * camera.aspect * usable);
  const byHeight = (portrait ? 3.6 : 3.5) / tanV;
  const dist = Math.max(byWidth, byHeight);
  const elevation = portrait ? 0.28 : 0.26;
  camera.position.set(0, Math.sin(elevation) * dist + 1.1, Math.cos(elevation) * dist);
  const look = new THREE.Vector3(0, portrait ? 1.15 : 1.25, -0.2);
  look.x += (0.5 - usable / 2) * 2 * dist * tanV * camera.aspect;
  if (portrait) {
    const panelTop = $('#sidePanel').getBoundingClientRect().top;
    const statusBottom = $('#status').getBoundingClientRect().bottom;
    const bandMid = (statusBottom + panelTop) / 2;
    look.y -= (0.5 - bandMid / innerHeight) * 2 * dist * tanV;
    look.y += portrait ? 0.15 : 0;
  }
  camera.lookAt(look);
}
function resize() {
  if (!renderer) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, softwareGL ? 1 : 2));
  renderer.setSize(innerWidth, innerHeight, false);
  applyCamera();
}

function feedbackText() {
  const current = copy();
  if (state.feedback === 'missing') return t('chooseBoth');
  if (state.feedback === 'partial') {
    if (state.selectedEvidence !== null && state.selectedVerdict === null) return t('partialEvidence');
    if (state.selectedVerdict !== null && state.selectedEvidence === null) return t('partialVerdict');
    return t('ready');
  }
  if (state.feedback === 'ready') return t('ready');
  if (state.feedback === 'hint') return current.hintText;
  if (state.feedback === 'wrongEvidence') return current.wrongEvidence;
  if (state.feedback === 'wrongVerdict') return current.wrongVerdict;
  if (state.feedback === 'correct') return current.correctText;
  return current.start;
}

function renderChoices() {
  const current = copy();
  const answer = CASES[state.caseIndex];
  const evidenceGrid = $('#evidenceGrid');
  evidenceGrid.replaceChildren();
  current.evidence.forEach(([label, detail], index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice-btn';
    button.dataset.evidence = String(index);
    const span = document.createElement('span');
    span.textContent = label;
    const small = document.createElement('small');
    small.textContent = detail;
    button.append(span, small);
    button.setAttribute('aria-pressed', String(state.selectedEvidence === index));
    if (state.selectedEvidence === index) button.classList.add('is-selected');
    if (state.solved && index === answer.evidence) button.classList.add('is-right');
    if (!state.solved && state.feedback === 'wrongEvidence' && state.selectedEvidence === index) button.classList.add('is-wrong');
    button.disabled = state.solved || demo.active;
    evidenceGrid.append(button);
  });
  const verdictGrid = $('#verdictGrid');
  verdictGrid.replaceChildren();
  current.verdicts.forEach((label, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice-btn';
    button.dataset.verdict = String(index);
    button.textContent = label;
    button.setAttribute('aria-pressed', String(state.selectedVerdict === index));
    if (state.selectedVerdict === index) button.classList.add('is-selected');
    if (state.solved && index === answer.verdict) button.classList.add('is-right');
    if (!state.solved && state.feedback === 'wrongVerdict' && state.selectedVerdict === index) button.classList.add('is-wrong');
    button.disabled = state.solved || demo.active;
    verdictGrid.append(button);
  });
}

function renderNav() {
  const nav = $('#caseNav');
  nav.replaceChildren();
  CASES.forEach((_, index) => {
    const marker = document.createElement('span');
    marker.textContent = index < state.caseIndex || (index === state.caseIndex && state.solved) ? '✓' : String(index + 1);
    if (index < state.caseIndex || (index === state.caseIndex && state.solved)) marker.className = 'is-done';
    else if (index === state.caseIndex) marker.className = 'is-current';
    nav.append(marker);
  });
  nav.setAttribute('aria-label', t('navLabel'));
}

function render() {
  const current = copy();
  $('#caseNumber').textContent = String(state.caseIndex + 1).padStart(2, '0');
  $('#caseKicker').textContent = current.kicker;
  $('#caseTitle').textContent = current.title;
  $('#casePrompt').textContent = current.prompt;
  $('#startingPrice').textContent = current.starting;
  $('#resultA').textContent = state.solved ? current.results[0] : t('pending');
  $('#resultB').textContent = state.solved ? current.results[1] : t('pending');
  canvas.dataset.result = state.solved ? 'correct' : (String(state.feedback).startsWith('wrong') || state.feedback === 'missing' ? 'wrong' : 'idle');
  $('#caseDesk').dataset.result = canvas.dataset.result;
  const status = $('#status');
  status.textContent = feedbackText();
  status.className = 'status' + (state.solved ? ' is-correct' : (String(state.feedback).startsWith('wrong') || state.feedback === 'missing' ? ' is-wrong' : ''));
  renderChoices();
  renderNav();
  $('#checkBtn').hidden = state.solved;
  $('#nextBtn').hidden = !state.solved || demo.active;
  $('#nextBtn span').textContent = state.caseIndex === CASES.length - 1 ? t('finish') : t('nextCase');
  $('#hintBtn').disabled = state.solved || demo.active;
  $('#resetBtn').disabled = state.solved || demo.active;
  $('#checkBtn').disabled = demo.active;
  $('#soundBtn').textContent = sound.muted ? '🔇' : '🔊';
  $('#soundBtn').setAttribute('aria-label', sound.muted ? t('soundOn') : t('soundOff'));
  $('#soundBtn').setAttribute('aria-pressed', String(sound.muted));
  $('#course').inert = state.completed;
  $('#finale').hidden = !state.completed;
  if (state.completed) requestAnimationFrame(() => $('#playAgainBtn').focus());
  syncScene();
  applyCamera();
}

function select(kind, index) {
  if (state.solved || demo.active) return;
  if (kind === 'evidence') state.selectedEvidence = index;
  else state.selectedVerdict = index;
  state.feedback = state.selectedEvidence === null || state.selectedVerdict === null ? 'partial' : 'ready';
  sound.select();
  saveState();
  render();
}
function checkReport() {
  if (state.solved || demo.active) return;
  const verdict = judgeReport(state.caseIndex, state.selectedEvidence, state.selectedVerdict);
  if (verdict !== 'correct') {
    state.feedback = verdict;
    sound.error();
    saveState();
    render();
    return;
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
  if (state.caseIndex === CASES.length - 1) {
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
  state.selectedEvidence = null;
  state.selectedVerdict = null;
  state.solved = false;
  state.feedback = 'start';
  saveState();
  render();
}
function playAgain() {
  state = freshState();
  saveState();
  $('#finale').hidden = true;
  $('#course').inert = false;
  window.cool?.stage?.('case-1');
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

$('#evidenceGrid').addEventListener('click', (event) => {
  const button = event.target.closest('[data-evidence]');
  if (button) select('evidence', Number(button.dataset.evidence));
});
$('#verdictGrid').addEventListener('click', (event) => {
  const button = event.target.closest('[data-verdict]');
  if (button) select('verdict', Number(button.dataset.verdict));
});
$('#checkBtn').addEventListener('click', checkReport);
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
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  detective.position.y = Math.sin(now / 540) * 0.035;
  detective.userData.arms[1].rotation.z = -0.7 + Math.sin(now / 420) * 0.22;
  glass.rotation.z = -0.35 + Math.sin(now / 420) * 0.18;
  keeperA.userData.arms[0].rotation.z = 0.45 + Math.sin(now / 500) * 0.18;
  keeperB.userData.arms[1].rotation.z = -0.45 + Math.sin(now / 560 + 1) * 0.16;
  keeperA.position.y = Math.sin(now / 700) * 0.02;
  keeperB.position.y = Math.sin(now / 760 + 1) * 0.02;
  bulbs.forEach((bulb, i) => { bulb.scale.setScalar(1 + Math.sin(now / 480 + i) * 0.06); });
  renderer.render(scene, camera);
  updateLabels();
}
window.addEventListener('resize', resize);
requestAnimationFrame(frame);
