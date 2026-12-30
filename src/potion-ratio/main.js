import * as THREE from 'three';
import { LEVELS, ratioText, totalOf, optionIsCorrect, displayValues } from './model.mjs';

const STORAGE_KEY = 'kidslab.potion-ratio';
const SOUND_KEY = 'kidslab.sound.muted';
const $ = (s) => document.querySelector(s);

const I18N = {
  zh: {
    doc: '魔药比例坊 · KidsLab', back: '返回平台', title: '魔药比例坊',
    guidedDemo: '完整演示', demoWhatTag: '这是什么', demoHowTag: '怎么玩',
    demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始玩',
    choose: '选择称量单', recipe: '古老配方', rule: '炼金铁律', hint: '问账房猫头鹰',
    brew: '开炉熬制', next: '下一张配方', finish: '领取黄金量杯', reset: '重配这一锅',
    playAgain: '再开一间比例坊', soundOff: '关闭声音', soundOn: '打开声音', theme: '切换主题',
    navLabel: '配方进度', alchemist: '炼金师', customer: '客人',
    moon: '月光露', mushroom: '蘑菇粉',
    chooseFirst: '先选一张称量单，坩埚才知道该倒多少。下一步点一张称量单。',
    selected: (formula) => '称量单写着 ' + formula + '。检查总量和每一份的大小，下一步点「开炉熬制」。',
    wrong: [
      '比例跑掉了！客人长出一只蛙蹼，但配方还在。下一步换一张称量单。',
      '比例没变，可这锅还不到 500 勺。下一步把 3:2 一起放大到 100 倍。',
      '金币总数对了，但没有按出资份数分。猫股东把金币退回来了。下一步按 2:3:5 重分。',
    ],
    correct: [
      '药水亮得刚刚好！15 ÷ 5 = 3，每份 3 勺，所以是 9 勺和 6 勺。下一步进入下一张配方。',
      '星光池灌满了！3 和 2 同时乘 100，颜色与小锅分毫不差。下一步进入分红。',
      '分红公平到账！每份是 10 枚，三只猫分别得到 20、30、50 枚。下一步领取黄金量杯。',
    ],
    hints: [
      '3:2 一共有 5 份。15 勺平均分成 5 份，每份是多少？',
      '目标是 500 勺，而基础配方一共 5 勺。500 是 5 的多少倍？',
      '先算 2+3+5=10 份。100 枚金币平均每份有多少枚？',
    ],
    rules: [
      '总量分成 5 份，月光露拿 3 份，蘑菇粉拿 2 份。',
      '等比放大时，两个量必须同时乘同一个数。',
      '按比分配先求总份数，再求一份，最后乘各自的份数。',
    ],
    choiceTitles: ['哪一锅保持 3:2？', '哪一档正好灌满 500 勺？', '哪一袋按 2:3:5 分红？'],
    lessons: [
      { kicker: '学徒试炼 · 一锅不差', title: '熬出 15 勺月光药', prompt: '月光露 : 蘑菇粉 = 3 : 2。哪张称量单不会让客人长出蛙蹼？', start: '总共要 15 勺。先把 3:2 看成 5 份。下一步选一张称量单。' },
      { kicker: '大师试炼 · 星光泳池', title: '把小配方放大 100 倍', prompt: '两种材料一起乘同一个数，比例的“味道”才不会改变。', start: '星光池要 500 勺。选出能保持 3:2、又正好灌满的放大档。下一步选一档。' },
      { kicker: '店长试炼 · 猫股东大会', title: '按 2:3:5 分 100 枚金币', prompt: '出资份数不同，先算一份值多少，再给每只猫装袋。', start: '三只猫一共出资 10 份。哪三袋金币既公平又正好是 100 枚？下一步选一袋。' },
    ],
    optionSub: [
      ['8 + 7 = 15', '9 + 6 = 15', '10 + 5 = 15'],
      ['总量 50', '总量 250', '总量 500'],
      ['总数 100', '总数 100', '总数 100'],
    ],
    labels: [['8 : 7', '9 : 6', '10 : 5'], ['× 10', '× 50', '× 100'], ['25 · 25 · 50', '20 · 30 · 50', '20 · 40 · 40']],
    shares: '份',
    finalKicker: '三张配方全部通过', finalTitle: '黄金量杯授予你！',
    finalText: '比就像配方的指纹：整锅一起放大或缩小，味道不变；分金币时，先数清一共有多少份。',
    demo: [
      { title: '第 1 步：走进比例坊', what: '这里是魔药比例坊。比表示两种同类量之间的倍数关系，比如月光露 : 蘑菇粉 = 3 : 2。', how: '先看坩埚上的配方，再看右侧的称量单。' },
      { title: '第 2 步：按份数配 15 勺', what: '3:2 一共 5 份。15 勺分成 5 份，每份 3 勺，所以是 9 勺和 6 勺。', how: '选一张称量单，再点「开炉熬制」。比例不对时，配方还在，可以换一张。' },
      { title: '第 3 步：一起放大', what: '比的前项和后项同时乘同一个正数，所得的比不变。', how: '第二张配方要把 3:2 放大到总量 500 勺，两边必须乘同一个数。' },
      { title: '第 4 步：按比分配', what: '按 2:3:5 分配时，先把总量看成 2+3+5=10 份，再分别取 2 份、3 份和 5 份。', how: '第三张配方给三只猫分 100 枚金币。总数对了但份数不对，也不算分好。' },
      { title: '第 5 步：三处要对上', what: '画面上的勺数或金币、面板上的式子和称量单，必须说的是同一组数。', how: '选好再开炉。演示不会改掉你的进度。看完后点「开始玩」。' },
    ],
  },
  en: {
    doc: 'Potion Ratio Workshop · KidsLab', back: 'Back to platform', title: 'Potion Ratio Workshop',
    guidedDemo: 'Guided demo', demoWhatTag: 'What is this', demoHowTag: 'How to play',
    demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Start',
    choose: 'CHOOSE A SLIP', recipe: 'OLD RECIPE', rule: 'ALCHEMY RULE', hint: 'Ask the ledger owl',
    brew: 'Brew', next: 'Next recipe', finish: 'Claim the golden cup', reset: 'Remix this pot',
    playAgain: 'Open the workshop again', soundOff: 'Turn sound off', soundOn: 'Turn sound on', theme: 'Switch theme',
    navLabel: 'Recipe progress', alchemist: 'Alchemist', customer: 'Guest',
    moon: 'Moon dew', mushroom: 'Mushroom',
    chooseFirst: 'Choose a measuring slip first. Next, tap one slip.',
    selected: (formula) => 'The slip says ' + formula + '. Check the total and each share. Next, tap Brew.',
    wrong: [
      'The ratio slipped! The guest grew one frog foot, but the recipe is safe. Next, choose another slip.',
      'The ratio is right, but this batch is not 500 spoons yet. Next, scale both parts of 3:2 by 100.',
      'The coin total is right, but the shares are not. Next, share again in the ratio 2:3:5.',
    ],
    correct: [
      'The potion glows just right! 15 ÷ 5 = 3, so each share is 3 spoons: 9 and 6. Next, open the next recipe.',
      'The starlight pool is full! 3 and 2 were both multiplied by 100. Next, share the coins.',
      'The dividend is fair! Each share is 10 coins, so the cats get 20, 30, and 50. Next, claim the golden cup.',
    ],
    hints: [
      '3:2 has 5 shares altogether. How large is one share when 15 spoons are split into 5?',
      'The target is 500 spoons, and the base recipe is 5 spoons. How many times is 500 of 5?',
      'First add 2+3+5=10 shares. How many coins are in one share of 100?',
    ],
    rules: [
      'Split the total into 5 shares: moon dew takes 3 and mushroom takes 2.',
      'To keep an equivalent ratio, multiply both parts by the same number.',
      'For ratio sharing, find all shares, then one share, then each cat’s amount.',
    ],
    choiceTitles: ['Which pot keeps 3:2?', 'Which batch fills 500 spoons?', 'Which bags share 2:3:5?'],
    lessons: [
      { kicker: 'APPRENTICE · ONE TRUE POT', title: 'Brew 15 spoons of moon potion', prompt: 'Moon dew : mushroom = 3 : 2. Which slip will not give the guest a frog foot?', start: 'The batch needs 15 spoons. First see 3:2 as 5 shares. Next, choose a slip.' },
      { kicker: 'MASTER · STARLIGHT POOL', title: 'Scale the small recipe by 100', prompt: 'Multiply both ingredients by the same number so the taste stays true.', start: 'The pool needs 500 spoons. Choose the scale that keeps 3:2 and fills it. Next, choose a batch.' },
      { kicker: 'SHOPKEEPER · CAT MEETING', title: 'Share 100 coins in a 2:3:5 ratio', prompt: 'The shares differ. Find one share, then fill each bag.', start: 'The three cats invested 10 shares. Which bags are fair and total 100? Next, choose a set of bags.' },
    ],
    optionSub: [
      ['8 + 7 = 15', '9 + 6 = 15', '10 + 5 = 15'],
      ['total 50', 'total 250', 'total 500'],
      ['total 100', 'total 100', 'total 100'],
    ],
    labels: [['8 : 7', '9 : 6', '10 : 5'], ['× 10', '× 50', '× 100'], ['25 · 25 · 50', '20 · 30 · 50', '20 · 40 · 40']],
    shares: 'shares',
    finalKicker: 'ALL THREE RECIPES PASSED', finalTitle: 'The golden cup is yours!',
    finalText: 'A ratio is a recipe’s fingerprint: scale the whole batch together and its taste stays true. To share, count the total number of shares first.',
    demo: [
      { title: 'Step 1: Enter the workshop', what: 'This is Potion Ratio Workshop. A ratio compares two quantities of the same kind, such as moon dew : mushroom = 3 : 2.', how: 'Look at the recipe on the cauldron, then at the slips on the right.' },
      { title: 'Step 2: Make 15 spoons by shares', what: '3:2 has 5 shares. 15 spoons split into 5 shares gives 3 spoons each, so 9 and 6.', how: 'Choose a slip, then tap Brew. A wrong ratio leaves the recipe in place.' },
      { title: 'Step 3: Scale both parts', what: 'Multiplying both parts of a ratio by the same positive number keeps the ratio equal.', how: 'The second recipe scales 3:2 to 500 spoons. Both parts must use the same multiplier.' },
      { title: 'Step 4: Share by a ratio', what: 'To share in 2:3:5, treat the total as 2+3+5=10 shares, then take 2, 3, and 5 shares.', how: 'The third recipe shares 100 coins. A correct total with the wrong shares is not fair.' },
      { title: 'Step 5: Keep three places in step', what: 'The spoons or coins in the scene, the formula on the panel, and the chosen slip must show the same numbers.', how: 'Choose, then brew. The demo does not change your progress. Tap Start when you are ready.' },
    ],
  },
};

let lang = 'zh';
let t = (key, ...args) => {
  const value = I18N[lang][key];
  return typeof value === 'function' ? value(...args) : value;
};

function freshState() {
  return { level: 0, selected: null, solved: false, completed: false, feedback: 'start' };
}
function loadState() {
  const fallback = freshState();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!saved || !Number.isInteger(saved.level) || saved.level < 0 || saved.level >= LEVELS.length) return fallback;
    const selected = Number.isInteger(saved.selected) && saved.selected >= 0 && saved.selected < 3 ? saved.selected : null;
    const solved = Boolean(saved.solved) && selected === LEVELS[saved.level].correct;
    const feedback = ['start', 'selected', 'wrong', 'correct', 'hint'].includes(saved.feedback) ? saved.feedback : 'start';
    return { level: saved.level, selected, solved, completed: Boolean(saved.completed), feedback: solved ? 'correct' : feedback };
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

const canvas = $('#brewScene');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); }
catch { $('#nogl').hidden = false; }
const softwareGL = renderer ? detectSoftware() : false;
if (renderer) renderer.shadowMap.enabled = false;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x2a2140);
scene.fog = new THREE.Fog(0x2a2140, 16, 32);
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
const room = new THREE.Group();
scene.add(room);

function mat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...extra });
}
function box(parent, w, h, d, color, x, y, z, extra) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

scene.add(new THREE.HemisphereLight(0xfff1dc, 0x3a2a48, 1.05));
const key = new THREE.DirectionalLight(0xffe2b8, 1.35);
key.position.set(-3, 7, 6);
scene.add(key);
const rim = new THREE.PointLight(0x8ad7ff, 1.1, 14);
rim.position.set(3.2, 3.4, 2.4);
scene.add(rim);
const fire = new THREE.PointLight(0xff9a4a, 1.4, 8);
fire.position.set(0, 0.6, 1.2);
scene.add(fire);

box(room, 16, 0.3, 12, 0x6b4632, 0, -0.15, 0, { roughness: 0.8 });
box(room, 16, 6.2, 0.3, 0x3d2c4e, 0, 3, -5.6, { roughness: 0.85 });
for (let i = 0; i < 18; i++) {
  box(room, 1.5, 0.04, 1.1, i % 2 ? 0x7a5238 : 0x5e3d2c, -6.5 + (i % 9) * 1.55, 0.02, -2.2 + Math.floor(i / 9) * 2.4, { roughness: 0.75 });
}
box(room, 5.2, 0.12, 0.7, 0x8a5a38, -3.4, 2.5, -5.2);
box(room, 5.2, 0.12, 0.7, 0x8a5a38, 3.2, 2.5, -5.2);
box(room, 5.2, 0.12, 0.7, 0x8a5a38, -3.4, 3.7, -5.2);
for (let i = 0; i < 8; i++) {
  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.55, 12), mat(i % 2 ? 0x6ec8e0 : 0xc984d8, { roughness: 0.2, metalness: 0.15, transparent: true, opacity: 0.88 }));
  bottle.position.set(-5.4 + (i % 4) * 1.15, (i < 4 ? 2.86 : 4.06), -5.05);
  room.add(bottle);
  const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 8), mat(0xc4a06a));
  cork.position.set(bottle.position.x, bottle.position.y + 0.32, -5.05);
  room.add(cork);
}
const windowFrame = box(room, 2.2, 2.4, 0.12, 0x8a6238, 3.3, 3.5, -5.35);
const glass = box(room, 1.8, 2.0, 0.06, 0x7eb7d8, 3.3, 3.5, -5.25, { emissive: 0x3d6f96, emissiveIntensity: 0.45, roughness: 0.15 });
box(room, 0.08, 2.0, 0.08, 0x8a6238, 3.3, 3.5, -5.18);
box(room, 1.8, 0.08, 0.08, 0x8a6238, 3.3, 3.5, -5.18);

for (let i = 0; i < 6; i++) {
  const herb = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.55, 6), mat(i % 2 ? 0x3f8f4a : 0x6aaa4e));
  herb.position.set(-1.6 + i * 0.55, 4.55, -4.6);
  herb.rotation.x = Math.PI;
  room.add(herb);
}

const brewRoot = new THREE.Group();
const coinRoot = new THREE.Group();
room.add(brewRoot, coinRoot);

const cauldron = new THREE.Mesh(new THREE.SphereGeometry(1.15, 24, 16), mat(0x2c3340, { metalness: 0.55, roughness: 0.32 }));
cauldron.scale.set(1.15, 0.72, 1.05);
cauldron.position.set(0, 1.05, 0.2);
brewRoot.add(cauldron);
const rimRing = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.1, 10, 28), mat(0xc9a15a, { metalness: 0.6, roughness: 0.28 }));
rimRing.rotation.x = Math.PI / 2;
rimRing.position.set(0, 1.72, 0.2);
brewRoot.add(rimRing);
const liquidMoon = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.12, 28), mat(0x7ec8ff, { emissive: 0x3d8ad4, emissiveIntensity: 0.7, roughness: 0.2 }));
liquidMoon.position.set(-0.32, 1.86, 0.35);
brewRoot.add(liquidMoon);
const liquidMush = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.13, 28), mat(0xe0a05a, { emissive: 0xa85a22, emissiveIntensity: 0.45, roughness: 0.3 }));
liquidMush.position.set(0.38, 1.87, 0.35);
brewRoot.add(liquidMush);
[-0.7, 0.7].forEach((x) => {
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.45, 8), mat(0x1d222c, { metalness: 0.4 }));
  leg.position.set(x, 0.22, 0.35);
  brewRoot.add(leg);
});
const flame = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.55, 8), mat(0xff8a3a, { emissive: 0xff6a1a, emissiveIntensity: 0.9 }));
flame.position.set(0, 0.28, 0.2);
brewRoot.add(flame);

function person(options) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), mat(options.coat));
  body.scale.set(1, 1.25, 0.9);
  body.position.y = 0.64;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), mat(options.skin || 0xf0c7a0));
  head.position.y = 1.34;
  g.add(head);
  [-0.11, 0.11].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mat(0x1b1420));
    eye.position.set(ex, 1.38, 0.28);
    g.add(eye);
  });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.016, 6, 12, Math.PI), mat(0x6a3040));
  smile.rotation.x = Math.PI;
  smile.position.set(0, 1.22, 0.28);
  g.add(smile);
  if (options.hat === 'wizard') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 16), mat(0x3b2a68));
    brim.position.y = 1.62;
    g.add(brim);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.7, 12), mat(0x4c3488));
    cone.position.y = 1.98;
    g.add(cone);
  }
  if (options.hat === 'guest') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 8), mat(0xc45b4a));
    cap.scale.set(1.05, 0.55, 1);
    cap.position.y = 1.6;
    g.add(cap);
  }
  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.34, 4, 8), mat(options.coat));
  armL.position.set(-0.42, 0.74, 0);
  armL.rotation.z = 0.55;
  g.add(armL);
  const armR = armL.clone();
  armR.position.x = 0.42;
  armR.rotation.z = -0.55;
  g.add(armR);
  g.userData.arms = [armL, armR];
  return g;
}

const alchemist = person({ coat: 0x4c3488, hat: 'wizard' });
alchemist.position.set(-2.7, 0, 1.35);
room.add(alchemist);
const guest = person({ coat: 0xc47a48, hat: 'guest', skin: 0xf3d0b0 });
guest.position.set(2.85, 0, 1.45);
room.add(guest);
const frog = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mat(0x5aaa45));
frog.position.set(3.15, 0.18, 1.9);
frog.visible = false;
room.add(frog);

const spoonL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 8), mat(0xd8c39a, { metalness: 0.3 }));
spoonL.position.set(-1.7, 1.3, 1.3);
spoonL.rotation.z = 0.6;
brewRoot.add(spoonL);
const spoonR = spoonL.clone();
spoonR.position.x = 1.7;
spoonR.rotation.z = -0.6;
brewRoot.add(spoonR);

[[-3.6, 2.6, 0xd8b56a], [-2.9, 2.9, 0xc9844a], [3.4, 2.7, 0x8ec8e0]].forEach(([x, z, color]) => {
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.42, 12), mat(color, { roughness: 0.35 }));
  jar.position.set(x, 0.22, z);
  room.add(jar);
});

function cat(color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), mat(color));
  body.scale.set(1.05, 0.9, 0.9);
  body.position.y = 0.5;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), mat(color));
  head.position.y = 1.15;
  g.add(head);
  [-0.18, 0.18].forEach((x) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 6), mat(color));
    ear.position.set(x, 1.46, 0);
    g.add(ear);
  });
  [-0.1, 0.1].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mat(0x1b1420));
    eye.position.set(ex, 1.18, 0.3);
    g.add(eye);
  });
  return g;
}
const cats = [cat(0xe0a15a), cat(0xd9846a), cat(0xc9844a)];
cats.forEach((who, i) => {
  who.position.set(-2.2 + i * 2.2, 0, 0.6);
  coinRoot.add(who);
});
const bags = [0, 1, 2].map((i) => {
  const bag = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), mat(0xc9a15a, { roughness: 0.45 }));
  bag.scale.set(1, 0.8, 0.8);
  bag.position.set(-2.2 + i * 2.2, 0.28, 1.7);
  coinRoot.add(bag);
  return bag;
});
box(coinRoot, 8.5, 0.18, 2.4, 0x8a5a38, 0, 0.08, 1.1, { roughness: 0.6 });
const chest = box(room, 1.1, 0.7, 0.8, 0x8a4a28, 4.3, 0.4, -1.6, { roughness: 0.5 });
[[-1.4, 3.3, 0x6b8f4e], [0.3, 3.5, 0xc9844a], [1.6, 3.2, 0x7aa0c8], [-4.6, 3.1, 0xd8b56a]].forEach(([x, z, color]) => {
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.18, 12), mat(color, { roughness: 0.4 }));
  bowl.position.set(x, 0.12, z);
  room.add(bowl);
});

box(room, 1.15, 0.12, 0.85, 0xd4a24a, 4.3, 0.8, -1.6, { metalness: 0.45 });

const labels = [];
function addLabel(className = '') {
  const node = document.createElement('div');
  node.className = 'scene-label ' + className;
  $('#labels').append(node);
  const item = { node, getPos: () => new THREE.Vector3(), visible: true };
  labels.push(item);
  return item;
}
const leftLabel = addLabel('lead');
const rightLabel = addLabel('lead');
const hostLabel = addLabel('');
const guestLabel = addLabel('');
const catLabels = [addLabel('lead'), addLabel('lead'), addLabel('lead')];
leftLabel.getPos = () => new THREE.Vector3(-0.7, 2.35, 0.6);
rightLabel.getPos = () => new THREE.Vector3(0.85, 2.35, 0.6);
hostLabel.getPos = () => new THREE.Vector3(-2.7, 2.7, 1.4);
guestLabel.getPos = () => new THREE.Vector3(2.85, 2.45, 1.5);
catLabels.forEach((label, i) => { label.getPos = () => new THREE.Vector3(-2.2 + i * 2.2, 2.15, 1.1); });

function shownValues() {
  return displayValues(state.level, state.selected);
}

function syncScene() {
  const coin = state.level === 2;
  brewRoot.visible = !coin;
  coinRoot.visible = coin;
  leftLabel.visible = !coin;
  rightLabel.visible = !coin;
  catLabels.forEach((label) => { label.visible = coin; });
  const values = shownValues();
  if (!coin) {
    const sum = Math.max(1, values[0] + values[1]);
    liquidMoon.scale.x = 0.7 + 0.6 * (values[0] / sum);
    liquidMush.scale.x = 0.7 + 0.6 * (values[1] / sum);
    leftLabel.node.textContent = t('moon') + ' ' + values[0];
    rightLabel.node.textContent = t('mushroom') + ' ' + values[1];
  } else {
    values.forEach((value, i) => {
      catLabels[i].node.textContent = value + ' ' + (lang === 'zh' ? '枚' : 'coins');
      bags[i].scale.setScalar(0.75 + Math.min(value, 50) / 80);
    });
  }
  frog.visible = state.feedback === 'wrong' && state.level === 0;
  hostLabel.node.textContent = t('alchemist');
  guestLabel.node.textContent = t('customer');
}

function updateLabels() {
  const rect = canvas.getBoundingClientRect();
  const panelLeft = innerWidth > 960 ? $('#sidePanel').getBoundingClientRect().left : innerWidth;
  const panelTop = innerWidth <= 960 ? $('#sidePanel').getBoundingClientRect().top : innerHeight;
  const placed = [];
  labels.forEach((label) => {
    if (!label.visible) { label.node.style.visibility = 'hidden'; return; }
    const p = label.getPos().clone().project(camera);
    let x = (p.x * 0.5 + 0.5) * rect.width;
    let y = (-p.y * 0.5 + 0.5) * rect.height;
    const w = label.node.offsetWidth || 40;
    const h = label.node.offsetHeight || 24;
    for (const other of placed) {
      if (Math.abs(other.x - x) < (other.w + w) / 2 + 4 && Math.abs(other.y - y) < (other.h + h) / 2 + 2) y -= h + 6;
    }
    label.node.style.left = x + 'px';
    label.node.style.top = y + 'px';
    const hidden = p.z > 1 || x - w / 2 < 6 || x + w / 2 > panelLeft - 8 || y - h < 64 || y > panelTop - 6;
    label.node.style.visibility = hidden ? 'hidden' : 'visible';
    if (!hidden) placed.push({ x, y, w, h });
  });
}

function applyCamera() {
  const portrait = innerWidth <= 960;
  const usable = (innerWidth > 960 ? $('#sidePanel').getBoundingClientRect().left : innerWidth) / innerWidth;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  const span = portrait ? 4.3 : 5.6;
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const byWidth = span / (tanV * camera.aspect * usable);
  const byHeight = (portrait ? 3.4 : 3.3) / tanV;
  const dist = Math.max(byWidth, byHeight);
  const elevation = portrait ? 0.36 : 0.3;
  camera.position.set(0, Math.sin(elevation) * dist + 0.7, Math.cos(elevation) * dist);
  const look = new THREE.Vector3(0, portrait ? 1.2 : 1.45, 0.2);
  look.x += (0.5 - usable / 2) * 2 * dist * tanV * camera.aspect;
  if (portrait) {
    const panelTop = $('#sidePanel').getBoundingClientRect().top;
    const visible = Math.max(0.28, panelTop / innerHeight);
    look.y -= (0.5 - visible / 2) * 2 * dist * tanV;
    look.y += 0.7;
  }
  camera.lookAt(look);
}
function resize() {
  if (!renderer) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, softwareGL ? 1 : 2));
  renderer.setSize(innerWidth, innerHeight, false);
  applyCamera();
}

function setStatus(text, tone = '') {
  const status = $('#status');
  status.textContent = text;
  status.className = 'status' + (tone ? ' ' + tone : '');
}

function feedbackText() {
  if (state.feedback === 'wrong') return t('wrong')[state.level];
  if (state.feedback === 'correct') return t('correct')[state.level];
  if (state.feedback === 'hint') return t('hints')[state.level];
  if (state.feedback === 'selected' && state.selected !== null) {
    return t('selected', ratioText(LEVELS[state.level].options[state.selected]));
  }
  return t('lessons')[state.level].start;
}

function renderChoices() {
  const boxEl = $('#choices');
  boxEl.replaceChildren();
  LEVELS[state.level].options.forEach((values, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice';
    button.dataset.option = String(index);
    button.disabled = state.solved || demo.active;
    if (state.selected === index) button.classList.add('is-selected');
    if (state.feedback === 'wrong' && state.selected === index) button.classList.add('is-wrong');
    if (state.solved && index === LEVELS[state.level].correct) button.classList.add('is-right');
    const strong = document.createElement('strong');
    strong.textContent = t('labels')[state.level][index];
    const small = document.createElement('small');
    small.textContent = t('optionSub')[state.level][index];
    button.append(strong, small);
    button.addEventListener('click', () => selectOption(index));
    boxEl.append(button);
  });
}

function renderNav() {
  const nav = $('#lessonNav');
  nav.replaceChildren();
  for (let index = 0; index < LEVELS.length; index += 1) {
    const dot = document.createElement('span');
    dot.textContent = index < state.level || (index === state.level && state.solved) ? '✓' : String(index + 1);
    if (index < state.level || (index === state.level && state.solved)) dot.className = 'is-done';
    if (index === state.level && !state.solved) dot.className = 'is-current';
    if (index === state.level && state.solved) dot.classList.add('is-current');
    nav.append(dot);
  }
  nav.setAttribute('aria-label', t('navLabel'));
}

function render() {
  const lesson = t('lessons')[state.level];
  const values = shownValues();
  $('#lessonNumber').textContent = String(state.level + 1);
  $('#lessonKicker').textContent = lesson.kicker;
  $('#lessonTitle').textContent = lesson.title;
  $('#lessonPrompt').textContent = lesson.prompt;
  $('#choiceTitle').textContent = t('choiceTitles')[state.level];
  $('#ruleText').textContent = t('rules')[state.level];
  const tone = state.feedback === 'wrong' ? 'bad' : (state.feedback === 'correct' ? 'good' : '');
  setStatus(feedbackText(), tone);
  $('#brewery').dataset.result = state.solved ? 'right' : state.feedback === 'wrong' ? 'wrong' : 'idle';
  const recipe = ratioText(LEVELS[state.level].ratio);
  $('#ratioEquation').textContent = state.selected === null ? recipe : recipe + ' = ' + ratioText(values);
  const unit = LEVELS[state.level].kind === 'share' ? (lang === 'zh' ? '枚' : 'coins') : (lang === 'zh' ? '勺' : 'spoons');
  $('#totalBadge').textContent = (state.selected === null ? LEVELS[state.level].targetTotal : totalOf(values)) + ' ' + unit;
  $('#checkBtn').disabled = state.selected === null || demo.active;
  $('#checkBtn').hidden = state.solved;
  $('#nextBtn').hidden = !state.solved || demo.active;
  $('#nextBtn').querySelector('span').textContent = state.level === LEVELS.length - 1 ? t('finish') : t('next');
  renderChoices();
  renderNav();
  $('#course').inert = state.completed;
  $('#finale').hidden = !state.completed;
  if (state.completed) requestAnimationFrame(() => $('#playAgainBtn').focus());
  $('#soundBtn').textContent = sound.muted ? '🔇' : '🔊';
  $('#soundBtn').setAttribute('aria-pressed', String(sound.muted));
  $('#soundBtn').setAttribute('aria-label', sound.muted ? t('soundOn') : t('soundOff'));
  syncScene();
}

function selectOption(index) {
  if (state.solved || demo.active) return;
  state.selected = index;
  state.feedback = 'selected';
  sound.select();
  saveState();
  render();
}
function checkRecipe() {
  if (demo.active || state.solved) return;
  if (state.selected === null) {
    setStatus(t('chooseFirst'));
    sound.error();
    return;
  }
  if (!optionIsCorrect(state.level, state.selected)) {
    state.feedback = 'wrong';
    sound.error();
    saveState();
    render();
    return;
  }
  state.solved = true;
  state.feedback = 'correct';
  sound.success();
  window.cool?.stage?.('recipe' + (state.level + 1));
  saveState();
  render();
}
function nextRecipe() {
  if (!state.solved || demo.active) return;
  if (state.level < LEVELS.length - 1) {
    state = { level: state.level + 1, selected: null, solved: false, completed: false, feedback: 'start' };
    saveState();
    render();
    return;
  }
  state.completed = true;
  saveState();
  window.cool?.complete?.();
  render();
}
function resetRecipe() {
  if (demo.active) return;
  state.selected = null;
  state.solved = false;
  state.feedback = 'start';
  saveState();
  render();
}
function playAgain() {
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
  render();
}

$('#checkBtn').addEventListener('click', checkRecipe);
$('#nextBtn').addEventListener('click', nextRecipe);
$('#resetBtn').addEventListener('click', resetRecipe);
$('#hintBtn').addEventListener('click', () => { if (!demo.active) { state.feedback = 'hint'; saveState(); render(); sound.select(); } });
$('#playAgainBtn').addEventListener('click', playAgain);
$('#soundBtn').addEventListener('click', () => {
  sound.muted = !sound.muted;
  try { localStorage.setItem(SOUND_KEY, sound.muted ? '1' : '0'); } catch {}
  render();
});
$('#langBtn').addEventListener('click', () => window.cool.preferences.toggleLang());
$('#themeBtn').addEventListener('click', () => window.cool.preferences.toggleTheme());
$('#demoBtn').addEventListener('click', () => demo.active ? stopDemo() : startDemo());
$('#demoCloseBtn').addEventListener('click', stopDemo);
$('#demoPrevBtn').addEventListener('click', () => { if (demo.step > 0) applyDemoStep(demo.step - 1); });
$('#demoNextBtn').addEventListener('click', () => { if (demo.step >= 4) stopDemo(); else applyDemoStep(demo.step + 1); });

window.cool.bindI18n(I18N, {
  onChange({ t: translate, lang: next }) {
    lang = next;
    t = translate;
    document.title = t('doc');
    $('#langBtn').textContent = lang === 'zh' ? 'EN' : '中';
    render();
    if (demo.active) applyDemoStep(demo.step);
  },
});

resize();
render();
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  last = now;
  alchemist.position.y = Math.sin(now / 520) * 0.03;
  alchemist.userData.arms[1].rotation.z = -0.55 + Math.sin(now / 380) * 0.25;
  guest.position.y = Math.sin(now / 640 + 1) * 0.025;
  flame.scale.y = 1 + Math.sin(now / 140) * 0.12;
  cats.forEach((who, i) => { who.rotation.y = Math.sin(now / 900 + i) * 0.15; });
  renderer.render(scene, camera);
  updateLabels();
}
window.addEventListener('resize', resize);
requestAnimationFrame(frame);
