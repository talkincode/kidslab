import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { AXIS_X, mirrorX, isLeftHalf, canFold } from './model.mjs';

const I18N = {
    zh: {
      doc: '墨迹怪物 · KidsLab',
      back: '返回平台',
      title: '墨迹怪物',
      chapter: '实验',
      navLabel: '实验关卡',
      canvasLabel: '墨迹实验纸',
      soundOff: '关闭声音',
      soundOn: '打开声音',
      themeLabel: '切换主题',
      colorLabel: '墨水颜色',
      toolsLabel: '墨迹形状',
      choicesLabel: '镜像候选点',
      suspectsLabel: '怪物候选',
      inkDesk: '墨水工作台',
      chooseSplash: '选颜色与墨迹',
      toolBlob: '圆墨团',
      toolSplat: '爆墨花',
      toolDrip: '长墨滴',
      splash: '甩一团墨',
      fold: '沿虚线对折',
      nextMission: '下一关',
      mirrorDesk: '镜像修复台',
      mirrorRound: (n) => `第 ${n} 个斑点`,
      mirrorPrompt: '哪一个候选点和左边墨点离虚线一样远？',
      sameDistance: '对应点到对称轴的距离相等',
      detectiveDesk: '图鉴审查台',
      findFake: '找出冒牌怪',
      detectivePrompt: '轮廓看起来都很像，仔细检查眼睛、牙齿和斑点。',
      monsterOne: '1 号怪',
      monsterTwo: '2 号怪',
      monsterThree: '3 号怪',
      hint: '轻提示',
      restart: '重来本关',
      guideOne: '先看虚线两边',
      guideTwo: '比较对应位置',
      guideThree: '每个细节都要对称',
      finalKicker: '怪物图鉴认证完成',
      finalTitle: '轴对称驯兽师！',
      finalText: '你会用“折起来能重合”和“离对称轴一样远”检查每一个细节了。',
      playAgain: '再孵一只',
      sixfoldButton: '三折彩蛋',
      sixfoldStatus: '三折展开！同一团墨绕中心重复 6 次，变成旋转对称巨兽。',
      sixfoldBurst: '六重旋转对称',
      mission1Kicker: '怪物孵化室',
      mission1Title: '甩墨再对折',
      mission1Text: '在纸的左半边留下至少 3 团墨，再沿虚线对折。',
      mission2Kicker: '镜像急诊室',
      mission2Title: '补回另一半',
      mission2Text: '连续修好 3 个斑点：对应点要在另一侧，而且离虚线一样远。',
      mission3Kicker: '图鉴审查局',
      mission3Title: '揪出冒牌怪',
      mission3Text: '找出唯一不关于中线轴对称的怪物，别被相似轮廓骗了。',
      missionLabel: (n, title) => `第 ${n} 关：${title}`,
      lockedMission: '先完成前一关',
      createReady: '先选工具，再往左半张纸甩墨！',
      createCount: (n) => `墨团 ${n}/3`,
      leftOnly: '墨要甩在左半张纸上，右半边交给镜子！',
      needMore: (n) => `还差 ${n} 团墨，怪物才有完整身体。`,
      created: '啪！两边完全重合，一只轴对称怪物醒来了。',
      mirrorReady: '看左边的彩色斑点，选出它在右边的镜像位置。',
      mirrorCorrect: (n) => `位置正确！两边到虚线一样远。还剩 ${n} 个。`,
      mirrorDone: '三个斑点全部归位，镜像修复完成！',
      mirrorWrong: '这个点离虚线的距离不同，再比较一次。',
      detectiveReady: '检查每只怪的眼睛、牙齿和斑点，找出不对称的那只。',
      detectiveWrong: '这只怪的每个细节都能在另一边找到对应，继续查！',
      detectiveCorrect: '抓到了！2 号怪只有右边多了一颗斑点。',
      hintCreate: '虚线是对称轴。只画左边，对折会自动得到右边。',
      hintMirror: '像量尺一样比较：左点离虚线几格，右点也要离几格。',
      hintDetective: '先比眼睛，再比牙齿，最后数两边的小斑点。',
      progressInk: '墨团',
      progressSpots: '斑点',
      progressCase: '审查',
      caseOpen: '待抓捕',
      caseClosed: '已抓捕',
      candidate: (letter, steps) => `候选点 ${letter}，离对称轴 ${steps} 格`,
      mirrorA11y: (steps) => `左边墨点离对称轴 ${steps} 格。请选择右边距离相同的候选点，也可以直接在画布右半边点出位置。`,
      mirrorCanvas: (steps) => `镜像点绘制区。左边墨点离对称轴 ${steps} 格，可在右半边点出对应位置。`,
      suspectA11y: '1 号两边细节成对；2 号右边多一个斑点；3 号两边细节成对。',
      suspect: (n, detail) => `${n} 号怪物，${detail}`,
      symmetricDetail: '眼睛、牙齿和斑点都左右成对',
      asymmetricDetail: '眼睛和牙齿成对，但右边多一个斑点',
      berry: '莓果红',
      ocean: '海洋蓝',
      lime: '青柠绿',
      axis: '对称轴',
      foldMatch: '折叠后重合',
      equalDistance: '距离相等',
      fakeMark: '多出的斑点',
      guidedDemo: '完整演示', demoWhatTag: '这是什么', demoHowTag: '怎么玩', demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始玩',
      demo: [
        { title: '第 1 步：对折实验纸', what: '桌上这张纸中间有一条虚线，它就是对称轴。', how: '先看左右两边。右边要等对折以后才会出现墨迹。' },
        { title: '第 2 步：在左边甩墨', what: '墨团、爆墨花和长墨滴都可以留在左半张纸上。', how: '点左边的纸，或按“甩一团墨”。至少留下 3 团。' },
        { title: '第 3 步：沿轴对折', what: '对折后，左边的每一团墨都会印到右边同样远的位置。', how: '按“沿虚线对折”，看两边能不能完全重合。' },
        { title: '第 4 步：补回镜像', what: '对应点在对称轴两侧，到轴的垂直距离相等。', how: '比较 A、B、C，选出和左边墨点离虚线一样远的那一个。' },
        { title: '第 5 步：揪出冒牌怪', what: '轮廓相似还不够，眼睛、牙齿和斑点都要成对。', how: '找出只有一边多了一颗斑点的怪物，然后开始玩。' },
      ],

    },
    en: {
      doc: 'Inkblot Monsters · KidsLab',
      back: 'Back to platform',
      title: 'Inkblot Monsters',
      chapter: 'LAB',
      navLabel: 'Lab missions',
      canvasLabel: 'Inkblot experiment paper',
      soundOff: 'Turn sound off',
      soundOn: 'Turn sound on',
      themeLabel: 'Switch theme',
      colorLabel: 'Ink colors',
      toolsLabel: 'Ink shapes',
      choicesLabel: 'Mirror point choices',
      suspectsLabel: 'Monster suspects',
      inkDesk: 'INK WORKBENCH',
      chooseSplash: 'Pick a color and splat',
      toolBlob: 'Round blob',
      toolSplat: 'Star splat',
      toolDrip: 'Long drip',
      splash: 'Throw a splat',
      fold: 'Fold on the line',
      nextMission: 'Next mission',
      mirrorDesk: 'MIRROR REPAIR',
      mirrorRound: (n) => `Spot ${n} of 3`,
      mirrorPrompt: 'Which point is the same distance from the fold as the spot on the left?',
      sameDistance: 'Mirror points are equally far from the axis',
      detectiveDesk: 'GALLERY INSPECTION',
      findFake: 'Catch the impostor',
      detectivePrompt: 'Their outlines look alike. Check every eye, tooth, and spot.',
      monsterOne: 'Monster 1',
      monsterTwo: 'Monster 2',
      monsterThree: 'Monster 3',
      hint: 'Small hint',
      restart: 'Restart mission',
      guideOne: 'Look across the fold',
      guideTwo: 'Compare matching places',
      guideThree: 'Every detail must mirror',
      finalKicker: 'MONSTER GALLERY CERTIFIED',
      finalTitle: 'Line-Symmetry Tamer!',
      finalText: 'You can test every detail by folding to match and checking equal distance from the symmetry axis.',
      playAgain: 'Hatch another',
      sixfoldButton: 'Three-fold surprise',
      sixfoldStatus: 'Three folds open! One splat repeats 6 times around the center as a rotationally symmetric beast.',
      sixfoldBurst: 'six-fold rotational symmetry',
      mission1Kicker: 'HATCHERY',
      mission1Title: 'Splash, Then Fold',
      mission1Text: 'Leave at least 3 splats on the left half, then fold along the dashed line.',
      mission2Kicker: 'MIRROR CLINIC',
      mission2Title: 'Repair the Other Half',
      mission2Text: 'Repair 3 spots: each match belongs on the other side at the same distance from the fold.',
      mission3Kicker: 'GALLERY PATROL',
      mission3Title: 'Catch the Impostor',
      mission3Text: 'Find the only monster that is not line-symmetric. Similar outlines can still hide a mismatch.',
      missionLabel: (n, title) => `Mission ${n}: ${title}`,
      lockedMission: 'Finish the previous mission first',
      createReady: 'Pick a tool, then splash the left half of the page!',
      createCount: (n) => `Splats ${n}/3`,
      leftOnly: 'Splash the left half. Let the mirror make the right!',
      needMore: (n) => `${n} more splat${n === 1 ? '' : 's'} will give the monster a full body.`,
      created: 'SPLAT! Both halves match, and a line-symmetric monster wakes up.',
      mirrorReady: 'Look at the colored spot on the left and choose its mirror place on the right.',
      mirrorCorrect: (n) => `Correct place! Both points are equally far from the fold. ${n} left.`,
      mirrorDone: 'All three spots are home. Mirror repair complete!',
      mirrorWrong: 'That point is a different distance from the fold. Compare again.',
      detectiveReady: 'Check every eye, tooth, and spot. Find the monster that is not symmetric.',
      detectiveWrong: 'Every detail on this monster has a matching partner. Keep looking!',
      detectiveCorrect: 'Caught it! Monster 2 has one extra spot on the right.',
      hintCreate: 'The dashed line is the symmetry axis. Draw left; folding makes the right.',
      hintMirror: 'Count like a ruler: the left and right points must be equally far from the line.',
      hintDetective: 'Compare the eyes, then teeth, then count the tiny spots on both sides.',
      progressInk: 'Splats',
      progressSpots: 'Spots',
      progressCase: 'Case',
      caseOpen: 'Open',
      caseClosed: 'Closed',
      candidate: (letter, steps) => `Candidate ${letter}, ${steps} grid step${steps === 1 ? '' : 's'} from the symmetry axis`,
      mirrorA11y: (steps) => `The left spot is ${steps} grid step${steps === 1 ? '' : 's'} from the symmetry axis. Choose a point at the same distance on the right, or place it directly on the canvas.`,
      mirrorCanvas: (steps) => `Mirror-point drawing area. The left spot is ${steps} grid step${steps === 1 ? '' : 's'} from the axis; place its match on the right.`,
      suspectA11y: 'Monster 1 has paired details; Monster 2 has one extra spot on the right; Monster 3 has paired details.',
      suspect: (n, detail) => `Monster ${n}: ${detail}`,
      symmetricDetail: 'eyes, teeth, and spots are paired left to right',
      asymmetricDetail: 'eyes and teeth are paired, but there is one extra spot on the right',
      berry: 'Berry red',
      ocean: 'Ocean blue',
      lime: 'Lime green',
      axis: 'symmetry axis',
      foldMatch: 'matches when folded',
      equalDistance: 'equal distance',
      fakeMark: 'extra spot',
      guidedDemo: 'Guided demo', demoWhatTag: 'What is this', demoHowTag: 'How to play', demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Start',
      demo: [
        { title: 'Step 1: The folding sheet', what: 'The dashed line down the middle of the paper is the symmetry axis.', how: 'Look at both sides. The right side stays blank until you fold.' },
        { title: 'Step 2: Splash the left half', what: 'Blobs, bursts and drips can land on the left half of the sheet.', how: 'Tap the left paper, or press Splash. Leave at least 3 blots.' },
        { title: 'Step 3: Fold along the axis', what: 'After the fold, every blot on the left prints at the same distance on the right.', how: 'Press Fold and see whether the two sides match.' },
        { title: 'Step 4: Restore the mirror', what: 'Matching points sit on opposite sides of the axis, equally far from it.', how: 'Compare A, B and C, and choose the point as far from the dashed line as the left spot.' },
        { title: 'Step 5: Catch the impostor', what: 'A similar outline is not enough. Eyes, teeth and spots must all pair up.', how: 'Find the monster with an extra spot on only one side, then start playing.' },
      ],

    },
  };

  

const MISSIONS = [
  { kicker: 'mission1Kicker', title: 'mission1Title', text: 'mission1Text' },
  { kicker: 'mission2Kicker', title: 'mission2Title', text: 'mission2Text' },
  { kicker: 'mission3Kicker', title: 'mission3Title', text: 'mission3Text' },
];
const SPLASH_POSITIONS = [
  { x: 295, y: 190 }, { x: 345, y: 300 }, { x: 235, y: 325 },
  { x: 340, y: 125 }, { x: 190, y: 240 }, { x: 275, y: 365 },
];
const MIRROR_ROUNDS = [
  { y: 150, distance: 155, correct: 1, color: 'berry' },
  { y: 245, distance: 80, correct: 0, color: 'ocean' },
  { y: 335, distance: 230, correct: 2, color: 'lime' },
];
const OPTION_DISTANCES = [80, 155, 230];
const SAVE_KEY = 'kidslab.inkblot-monsters';
const SOUND_KEY = 'kidslab.sound.muted';
const $ = (selector) => document.querySelector(selector);
const COLORS = { berry: 0xd64570, ocean: 0x2f78c4, lime: 0x5aa33a };

const el = {
  chapterNumber: $('#chapterNumber'),
  missionKicker: $('#missionKicker'),
  missionTitle: $('#missionTitle'),
  missionText: $('#missionText'),
  nav: $('#missionNav'),
  status: $('#status'),
  progressLabel: $('#progressLabel'),
  progressValue: $('#progressValue'),
  canvas: $('#inkCanvas'),
  createPanel: $('#createPanel'),
  mirrorPanel: $('#mirrorPanel'),
  detectivePanel: $('#detectivePanel'),
  palette: $('#palette'),
  tools: $('#tools'),
  splash: $('#splashBtn'),
  fold: $('#foldBtn'),
  foldLabel: $('#foldLabel'),
  mirrorRound: $('#mirrorRound'),
  mirrorChoices: $('#mirrorChoices'),
  mirrorA11y: $('#mirrorA11y'),
  suspects: $('#suspectChoices'),
  hint: $('#hintBtn'),
  restart: $('#restartBtn'),
  sound: $('#soundBtn'),
  theme: $('#themeBtn'),
  lang: $('#langBtn'),
  modal: $('#completeModal'),
  sixfold: $('#sixfoldBtn'),
  playAgain: $('#playAgainBtn'),
};

let t = (key) => key;
let lang = 'zh';
let missionIndex = 0;
let unlocked = 0;
let completed = new Set();
let splats = [];
let selectedColor = 'berry';
let selectedTool = 'blob';
let folded = false;
let foldAnim = 0;
let mirrorIndex = 0;
let solvedMirrors = [];
let detectiveSolved = false;
let statusMessage = { key: 'createReady', args: [] };
let hintTimer = 0;
let transitionTimer = 0;
let bonusMode = false;
let demo = { active: false, step: 0 };

try {
  const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
  unlocked = Math.min(2, Math.max(0, Number(saved.unlocked) || 0));
  completed = new Set(Array.isArray(saved.completed) ? saved.completed.filter((n) => Number.isInteger(n) && n >= 0 && n < 3) : []);
} catch {}

const sound = {
  muted: false,
  context: null,
  toggle() {
    this.muted = !this.muted;
    try { localStorage.setItem(SOUND_KEY, String(this.muted)); } catch {}
    this.updateButton();
    if (!this.muted) this.play('tap');
  },
  updateButton() {
    el.sound.textContent = this.muted ? '🔇' : '🔊';
    el.sound.setAttribute('aria-pressed', String(this.muted));
    el.sound.setAttribute('aria-label', t(this.muted ? 'soundOn' : 'soundOff'));
  },
  play(kind) {
    if (this.muted) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    try {
      this.context ||= new AudioContextClass();
      if (this.context.state === 'suspended') this.context.resume().catch(() => {});
      const patterns = {
        tap: [[360, 0, 0.06]],
        splat: [[120, 0, 0.07], [92, 0.04, 0.12]],
        fold: [[210, 0, 0.08], [330, 0.08, 0.13]],
        wrong: [[175, 0, 0.12], [125, 0.1, 0.18]],
        correct: [[480, 0, 0.1], [640, 0.09, 0.15]],
        complete: [[392, 0, 0.1], [523, 0.1, 0.11], [659, 0.2, 0.13], [784, 0.31, 0.25]],
      };
      (patterns[kind] || patterns.tap).forEach(([frequency, delay, duration]) => {
        const oscillator = this.context.createOscillator();
        const gain = this.context.createGain();
        const start = this.context.currentTime + delay;
        oscillator.type = kind === 'splat' || kind === 'wrong' ? 'triangle' : 'sine';
        oscillator.frequency.setValueAtTime(frequency, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.09, start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
        oscillator.connect(gain).connect(this.context.destination);
        oscillator.start(start);
        oscillator.stop(start + duration + 0.02);
      });
    } catch {}
  },
};
try { sound.muted = localStorage.getItem(SOUND_KEY) === 'true'; } catch {}

function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ unlocked, completed: [...completed] })); } catch {}
}
function setStatus(key, ...args) { statusMessage = { key, args }; }
function statusText() {
  const value = t(statusMessage.key, ...statusMessage.args);
  return typeof value === 'function' ? value(...statusMessage.args) : value;
}
function setModalOpen(open) {
  el.modal.hidden = !open;
  [document.querySelector('.bar'), document.querySelector('.course')].forEach((region) => {
    if (region) region.inert = open;
  });
  if (open) requestAnimationFrame(() => el.playAgain.focus());
}
function completeMission(index) {
  completed.add(index);
  unlocked = Math.max(unlocked, Math.min(2, index + 1));
  persist();
  window.cool?.stage?.('inkblot-mission-' + (index + 1));
}
function resetMission(index, message) {
  clearTimeout(transitionTimer);
  transitionTimer = 0;
  bonusMode = false;
  missionIndex = index;
  if (index === 0) {
    splats = [];
    folded = false;
    foldAnim = 0;
    setStatus(message || 'createReady');
  } else if (index === 1) {
    mirrorIndex = 0;
    solvedMirrors = [];
    setStatus(message || 'mirrorReady');
  } else {
    detectiveSolved = false;
    setStatus(message || 'detectiveReady');
  }
  setModalOpen(false);
  resetHintTimer();
  render();
}
function resetHintTimer() {
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => {
    setStatus(['hintCreate', 'hintMirror', 'hintDetective'][missionIndex]);
    render();
  }, 30000);
}
function goToMission(index) {
  if (index > unlocked) return;
  resetMission(index);
}
function addSplat(x, y) {
  if (demo.active || missionIndex !== 0 || folded) return;
  if (!isLeftHalf(x, y)) {
    setStatus('leftOnly');
    sound.play('wrong');
    render();
    return;
  }
  splats.push({ x, y, color: selectedColor, tool: selectedTool, size: 34 + (splats.length % 3) * 8, seed: splats.length + 1 });
  setStatus('createCount', Math.min(3, splats.length));
  sound.play('splat');
  window.cool?.track?.('throw-ink-splat', { count: splats.length, shape: selectedTool });
  resetHintTimer();
  render();
}
function addPresetSplat() {
  const position = SPLASH_POSITIONS[splats.length % SPLASH_POSITIONS.length];
  addSplat(position.x, position.y);
}
function foldPaper() {
  if (folded) {
    resetMission(1);
    el.mirrorChoices.querySelector('button')?.focus();
    return;
  }
  if (!canFold(splats.length)) {
    setStatus('needMore', 3 - splats.length);
    sound.play('wrong');
    render();
    return;
  }
  folded = true;
  foldAnim = 0;
  completeMission(0);
  setStatus('created');
  sound.play('fold');
  window.cool?.track?.('fold-ink-monster', { splats: splats.length });
  render();
}
function chooseMirror(choice) {
  if (missionIndex !== 1 || mirrorIndex >= MIRROR_ROUNDS.length) return;
  const button = el.mirrorChoices.querySelector('[data-choice="' + choice + '"]');
  const round = MIRROR_ROUNDS[mirrorIndex];
  if (choice !== round.correct) {
    button?.classList.remove('wrong');
    void button?.offsetWidth;
    button?.classList.add('wrong');
    setStatus('mirrorWrong');
    sound.play('wrong');
    render();
    return;
  }
  button?.classList.add('correct');
  solvedMirrors.push(round);
  mirrorIndex += 1;
  sound.play('correct');
  if (mirrorIndex === MIRROR_ROUNDS.length) {
    completeMission(1);
    setStatus('mirrorDone');
    transitionTimer = setTimeout(() => { transitionTimer = 0; resetMission(2); }, 850);
  } else {
    setStatus('mirrorCorrect', MIRROR_ROUNDS.length - mirrorIndex);
    transitionTimer = setTimeout(() => {
      transitionTimer = 0;
      el.mirrorChoices.querySelectorAll('button').forEach((candidate) => candidate.classList.remove('correct', 'wrong'));
      render();
    }, 380);
  }
  resetHintTimer();
  render();
}
function chooseSuspect(index) {
  if (missionIndex !== 2 || detectiveSolved) return;
  const button = el.suspects.querySelector('[data-suspect="' + index + '"]');
  if (index !== 1) {
    button?.classList.add('wrong');
    setStatus('detectiveWrong');
    sound.play('wrong');
    render();
    return;
  }
  detectiveSolved = true;
  button?.classList.add('correct');
  completeMission(2);
  setStatus('detectiveCorrect');
  sound.play('complete');
  window.cool?.complete?.();
  render();
  transitionTimer = setTimeout(() => { transitionTimer = 0; setModalOpen(true); }, 500);
}
function showHint() {
  setStatus(['hintCreate', 'hintMirror', 'hintDetective'][missionIndex]);
  sound.play('tap');
  resetHintTimer();
  render();
}

const canvas = el.canvas;
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false }); } catch { $('#nogl').hidden = false; }
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe7d3b8);
scene.fog = new THREE.Fog(0xe7d3b8, 28, 60);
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
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = false;
  if (!softwareGL) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  }
}

const hemi = new THREE.HemisphereLight(0xfff6e8, 0x8a6244, 1.15);
scene.add(hemi);
const key = new THREE.DirectionalLight(0xfff1d6, 1.35);
key.position.set(-4, 8, 6);
scene.add(key);
const fill = new THREE.DirectionalLight(0xd7ecff, 0.45);
fill.position.set(5, 3, -2);
scene.add(fill);

function mat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.48, metalness: 0.04, ...extra });
}
function addBox(parent, w, h, d, color, x, y, z, extra) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

const room = new THREE.Group();
scene.add(room);
addBox(room, 22, 0.3, 16, 0xc4a07a, 0, -0.2, 0);
const backWall = addBox(room, 22, 8, 0.3, 0xf3e2cc, 0, 3.8, -6.2);
addBox(room, 0.3, 8, 16, 0xead3b6, -8.6, 3.8, 0);
// shelves and bottles
addBox(room, 4.2, 0.12, 0.7, 0x8d5a38, -5.2, 2.4, -5.8);
addBox(room, 4.2, 0.12, 0.7, 0x8d5a38, -5.2, 3.6, -5.8);
[[-6.4, 2.75, 0xb5446e], [-5.4, 2.75, 0x2f78c4], [-4.4, 2.75, 0x5aa33a], [-6.0, 3.95, 0xd4a017], [-4.8, 3.95, 0x6b3fa0]].forEach(([x, y, color]) => {
  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.62, 16), mat(color, { roughness: 0.22, metalness: 0.08 }));
  bottle.position.set(x, y, -5.75);
  room.add(bottle);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.18, 12), mat(0xf6efe4));
  neck.position.set(x, y + 0.38, -5.75);
  room.add(neck);
});
// brushes
for (let i = 0; i < 3; i++) {
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 1.3, 8), mat(0x6b4226));
  handle.position.set(3.6 + i * 0.28, 1.15, -2.4);
  handle.rotation.z = 0.18;
  room.add(handle);
}

const table = new THREE.Group();
scene.add(table);
addBox(table, 9.4, 0.28, 6.2, 0x8a5736, 0, 0.42, 0.2);
addBox(table, 8.8, 0.08, 5.6, 0xa56b42, 0, 0.58, 0.2);
[[-4.1, -2.3], [4.1, -2.3], [-4.1, 2.5], [4.1, 2.5]].forEach(([x, z]) => addBox(table, 0.28, 0.84, 0.28, 0x6d4328, x, 0.0, z));

const PAPER_W = 7.2;
const PAPER_D = 4.15;
const paperRoot = new THREE.Group();
paperRoot.position.set(0, 0.66, 0.15);
scene.add(paperRoot);

function paperHalf(side) {
  const group = new THREE.Group();
  const geo = new THREE.BoxGeometry(PAPER_W / 2, 0.045, PAPER_D);
  const mesh = new THREE.Mesh(geo, mat(0xfff8ee, { roughness: 0.86 }));
  mesh.position.x = side * PAPER_W / 4;
  group.add(mesh);
  group.userData.sheet = mesh;
  return group;
}
const leftPaper = paperHalf(-1);
const rightPaper = paperHalf(1);
paperRoot.add(leftPaper);
const hinge = new THREE.Group();
paperRoot.add(hinge);
hinge.add(rightPaper);

const axis = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.02, PAPER_D * 0.96), new THREE.MeshStandardMaterial({ color: 0x3d6d8c, roughness: 0.4 }));
axis.position.y = 0.04;
paperRoot.add(axis);


function canvasTexture(draw, w = 512, h = 256) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const wallTex = canvasTexture((ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#f6e2c4');
  g.addColorStop(1, '#e2c09a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(140, 90, 50, 0.18)';
  for (let x = 0; x < w; x += 28) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 8, h); ctx.stroke();
  }
  [[40, 36, 110, 80, '#d64570'], [180, 28, 120, 96, '#2f78c4'], [340, 42, 130, 78, '#5aa33a']].forEach(([x, y, fw, fh, color]) => {
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(x - 6, y - 6, fw + 12, fh + 12);
    ctx.fillStyle = '#fff8ee';
    ctx.fillRect(x, y, fw, fh);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x + fw / 2, y + fh / 2, fw * 0.28, fh * 0.28, 0.3, 0, Math.PI * 2);
    ctx.fill();
  });
});
backWall.material = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.9 });

const paperTex = canvasTexture((ctx, w, h) => {
  ctx.fillStyle = '#fbf6ec';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = 'rgba(150, 120, 80,' + (0.03 + (i % 5) * 0.012) + ')';
    ctx.fillRect((i * 47) % w, (i * 91) % h, 2, 1);
  }
  ctx.strokeStyle = 'rgba(120, 90, 60, 0.08)';
  for (let y = 8; y < h; y += 14) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y + 2); ctx.stroke();
  }
}, 512, 512);
[leftPaper, rightPaper].forEach((half) => {
  half.userData.sheet.material = new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.88 });
});
const edgeShade = new THREE.Mesh(
  new THREE.PlaneGeometry(PAPER_W + 0.28, PAPER_D + 0.28),
  new THREE.MeshBasicMaterial({ color: 0x5a3a22, transparent: true, opacity: 0.22, depthWrite: false }),
);
edgeShade.rotation.x = -Math.PI / 2;
edgeShade.position.set(0.04, -0.01, 0.05);
paperRoot.add(edgeShade);

// brush rack
const rack = new THREE.Group();
rack.position.set(3.5, 0.7, -2.15);
room.add(rack);
addBox(rack, 1.3, 0.08, 0.28, 0x6b4226, 0.2, 0.55, 0);
addBox(rack, 0.08, 0.7, 0.08, 0x6b4226, -0.35, 0.28, 0);
addBox(rack, 0.08, 0.7, 0.08, 0x6b4226, 0.75, 0.28, 0);
for (let i = 0; i < 4; i++) {
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.15, 8), mat(0x8a5a32));
  handle.position.set(-0.15 + i * 0.24, 0.85, 0);
  handle.rotation.z = -0.08 + i * 0.04;
  rack.add(handle);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 8), mat([0x2b2030, 0xb5446e, 0x2f78c4, 0x5aa33a][i]));
  tip.position.set(handle.position.x, 0.22, 0);
  tip.rotation.z = Math.PI;
  rack.add(tip);
}
// desk ink bottles
[[-3.3, 1.55, 0xb5446e], [-2.7, 1.7, 0x2f78c4], [-3.05, 2.05, 0x1d1a22]].forEach(([x, z, color]) => {
  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.48, 16), inkMaterial(color));
  bottle.position.set(x, 0.86, z);
  room.add(bottle);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.14, 12), mat(0xf4ead8));
  neck.position.set(x, 1.16, z);
  room.add(neck);
});
// scattered ink dots on the table
[[-3.6, -1.6], [3.2, 1.8], [-2.8, 2.1], [3.6, -1.2], [2.4, 2.2]].forEach(([x, z], i) => {
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.08 + (i % 3) * 0.03, 10, 8), inkMaterial([0xb5446e, 0x2f78c4, 0x5aa33a][i % 3]));
  dot.scale.y = 0.25;
  dot.position.set(x, 0.64, z);
  room.add(dot);
});
// warm desk lamp
const lamp = new THREE.Group();
lamp.position.set(-3.7, 0.62, -1.7);
room.add(lamp);
const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.08, 16), mat(0x3d2a22, { metalness: 0.3 }));
base.position.y = 0.04;
lamp.add(base);
const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.15, 8), mat(0xc4a06a, { metalness: 0.4 }));
stem.position.y = 0.62;
lamp.add(stem);
const shade = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.36, 18, 1, true), mat(0xf0c27a, { roughness: 0.4, side: THREE.DoubleSide, emissive: 0x8a4a12, emissiveIntensity: 0.35 }));
shade.position.set(0.18, 1.22, 0.1);
shade.rotation.z = -0.5;
lamp.add(shade);
const lampLight = new THREE.PointLight(0xffc27a, 1.6, 9, 1.6);
lampLight.position.set(-3.2, 1.9, -1.3);
scene.add(lampLight);


// wall studio details so the background is not a flat wash
const wallShelf = new THREE.Group();
room.add(wallShelf);
addBox(wallShelf, 3.4, 0.1, 0.42, 0x7a4b2c, -4.6, 2.05, -5.85);
[[-5.6, 0xb5446e], [-4.7, 0x2f78c4], [-3.8, 0x1d1a22]].forEach(([x, color]) => {
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.42, 14), inkMaterial(color));
  jar.position.set(x, 2.32, -5.78);
  wallShelf.add(jar);
});
[[-1.6, 2.15, 0xd64570], [0.3, 2.25, 0x2f78c4], [2.1, 2.15, 0x5aa33a]].forEach(([x, y, color]) => {
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.9, 0.06), mat(0x6b4226));
  frame.position.set(x, y, -6.02);
  room.add(frame);
  const matte = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.7, 0.04), mat(0xfff8ee));
  matte.position.set(x, y, -5.97);
  room.add(matte);
  const blot = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), inkMaterial(color));
  blot.scale.set(1.3, 0.9, 0.2);
  blot.position.set(x, y, -5.93);
  room.add(blot);
});

const inkGroup = new THREE.Group();
paperRoot.add(inkGroup);
const faceGroup = new THREE.Group();
paperRoot.add(faceGroup);
const mirrorGroup = new THREE.Group();
paperRoot.add(mirrorGroup);
const gallery = new THREE.Group();
scene.add(gallery);

function logicalToWorld(x, y) {
  return { x: ((x - AXIS_X) / 900) * PAPER_W, z: ((y - 230) / 460) * PAPER_D };
}
function worldToLogical(x, z) {
  return { x: (x / PAPER_W) * 900 + AXIS_X, y: (z / PAPER_D) * 460 + 230 };
}

function inkMaterial(color) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: 0.18, metalness: 0.05, clearcoat: 0.8, clearcoatRoughness: 0.2 });
}
function blotShape(seed, radius, stretchZ = 1) {
  const shape = new THREE.Shape();
  const n = 28;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const wobble = 1 + 0.16 * Math.sin(a * 3 + seed) + 0.11 * Math.sin(a * 5 + seed * 1.7) + 0.06 * Math.cos(a * 7 + seed);
    const x = Math.cos(a) * radius * wobble;
    const y = Math.sin(a) * radius * wobble * stretchZ;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  return shape;
}
function makeBlot(splat, mirrored = false) {
  const group = new THREE.Group();
  const color = COLORS[splat.color] || COLORS.berry;
  const radius = (splat.size / 900) * PAPER_W * 0.78;
  const stretch = splat.tool === 'drip' ? 1.55 : 1.05;
  const seep = new THREE.Mesh(new THREE.ShapeGeometry(blotShape(splat.seed, radius * 1.38, stretch)), new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.28, roughness: 0.9 }));
  seep.rotation.x = -Math.PI / 2;
  seep.position.y = 0.012;
  group.add(seep);
  const body = new THREE.Mesh(
    new THREE.ExtrudeGeometry(blotShape(splat.seed + 0.4, radius, stretch), { depth: 0.045, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.012, bevelSegments: 2, curveSegments: 8 }),
    inkMaterial(color),
  );
  body.rotation.x = -Math.PI / 2;
  body.position.y = 0.02;
  group.add(body);
  const drops = splat.tool === 'splat' ? 7 : 4;
  for (let i = 0; i < drops; i++) {
    const a = splat.seed * 1.3 + i * 1.7;
    const dist = radius * (1.45 + (i % 3) * 0.28);
    const drop = new THREE.Mesh(new THREE.SphereGeometry(radius * (0.08 + (i % 3) * 0.035), 8, 6), inkMaterial(color));
    drop.scale.y = 0.35;
    drop.position.set(Math.cos(a) * dist, 0.03, Math.sin(a) * dist * stretch);
    group.add(drop);
  }
  const lx = mirrored ? mirrorX(splat.x) : splat.x;
  const p = logicalToWorld(lx, splat.y);
  group.position.set(p.x, 0.03, p.z);
  return group;
}

function eye(parent, x, y, z, scale = 1) {
  const white = new THREE.Mesh(new THREE.SphereGeometry(0.16 * scale, 16, 12), mat(0xfffdf8, { roughness: 0.3 }));
  white.position.set(x, y, z);
  parent.add(white);
  const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.075 * scale, 12, 10), mat(0x1b1b22, { roughness: 0.25 }));
  pupil.position.set(x, y + 0.02 * scale, z + 0.12 * scale);
  parent.add(pupil);
  const shine = new THREE.Mesh(new THREE.SphereGeometry(0.028 * scale, 8, 8), mat(0xffffff));
  shine.position.set(x - 0.03 * scale, y + 0.06 * scale, z + 0.16 * scale);
  parent.add(shine);
}
function addFace(parent, scale = 1, mood = 0) {
  eye(parent, -0.28 * scale, 0.22 * scale, 0.42 * scale, scale);
  eye(parent, 0.28 * scale, 0.22 * scale, 0.42 * scale, scale);
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.22 * scale, 0.035 * scale, 8, 18, Math.PI), mat(0x3a2030));
  mouth.rotation.x = Math.PI / 2;
  mouth.rotation.z = Math.PI;
  mouth.position.set(0, 0.08 * scale, 0.48 * scale);
  parent.add(mouth);
  [-0.1, 0, 0.1].forEach((x) => {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.06 * scale, 0.08 * scale, 0.04 * scale), mat(0xfff6e4));
    tooth.position.set(x * scale, 0.05 * scale, 0.52 * scale);
    parent.add(tooth);
  });
  const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.08 * scale, 0.28 * scale, 10), mat(0xf2c14e));
  hornL.position.set(-0.32 * scale, 0.48 * scale, 0.05 * scale);
  parent.add(hornL);
  const hornR = hornL.clone();
  hornR.position.x = 0.32 * scale;
  parent.add(hornR);
}

function makeMonster(color, fake = false, scale = 1) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.72 * scale, 22, 16), inkMaterial(color));
  body.scale.set(1.15, 0.95, 0.85);
  body.position.y = 0.62 * scale;
  group.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.38 * scale, 16, 12), mat(0xffe7c2, { roughness: 0.6 }));
  belly.position.set(0, 0.48 * scale, 0.42 * scale);
  belly.scale.set(1, 1.1, 0.45);
  group.add(belly);
  addFace(group, scale);
  const spots = [[-0.42, 0.7, 0.28], [0.42, 0.7, 0.28], [-0.34, 0.38, 0.5], [0.34, 0.38, 0.5]];
  spots.forEach(([x, y, z]) => {
    const spot = new THREE.Mesh(new THREE.SphereGeometry(0.08 * scale, 10, 8), mat(0x2b2030));
    spot.position.set(x * scale, y * scale, z * scale);
    group.add(spot);
  });
  [-1, 1].forEach((side) => {
    const arm = new THREE.Mesh(new THREE.SphereGeometry(0.2 * scale, 12, 10), inkMaterial(color));
    arm.scale.set(0.7, 1.15, 0.7);
    arm.position.set(side * 0.78 * scale, 0.48 * scale, 0.12 * scale);
    group.add(arm);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.18 * scale, 12, 8), inkMaterial(color));
    foot.scale.set(1.1, 0.45, 1.3);
    foot.position.set(side * 0.32 * scale, 0.08 * scale, 0.28 * scale);
    group.add(foot);
  });
  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.12 * scale, 0.34 * scale, 8), mat(0xf6d36b));
  crest.position.set(0, 1.28 * scale, -0.02 * scale);
  group.add(crest);
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.22 * scale, 12, 10), inkMaterial(color));
    ear.scale.set(0.55, 1.35, 0.4);
    ear.position.set(side * 0.62 * scale, 1.15 * scale, -0.05 * scale);
    ear.rotation.z = side * -0.45;
    group.add(ear);
  });
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16 * scale, 0.55 * scale, 8), inkMaterial(color));
  tail.rotation.x = Math.PI / 2;
  tail.position.set(0.15 * scale, 0.42 * scale, -0.72 * scale);
  group.add(tail);
  const brow = new THREE.Mesh(new THREE.TorusGeometry(0.34 * scale, 0.035 * scale, 6, 12, Math.PI), mat(0x2a1824));
  brow.rotation.x = Math.PI / 2;
  brow.position.set(0, 0.42 * scale, 0.55 * scale);
  group.add(brow);
  if (fake) {
    const extra = new THREE.Mesh(new THREE.SphereGeometry(0.13 * scale, 12, 10), mat(0xffe066));
    extra.position.set(0.46 * scale, 0.78 * scale, 0.58 * scale);
    group.add(extra);
  }
  return group;
}

function pedestal(x, color) {
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.82, 0.28, 20), mat(0xd9c2a3, { roughness: 0.7 }));
  base.position.set(x, 0.8, 0.2);
  gallery.add(base);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.06, 20), mat(color, { roughness: 0.35 }));
  rim.position.set(x, 0.96, 0.2);
  gallery.add(rim);
}

const labelRoot = $('#labels');
const labels = [];
function label(text, object, dy = 0.4) {
  const node = document.createElement('div');
  node.className = 'scene-label';
  node.textContent = text;
  labelRoot.appendChild(node);
  labels.push({ node, object, dy });
}
function clearLabels() {
  labels.splice(0).forEach((item) => item.node.remove());
}

function rebuildScene() {
  inkGroup.clear();
  faceGroup.clear();
  mirrorGroup.clear();
  gallery.clear();
  clearLabels();
  const showPaper = !bonusMode && missionIndex !== 2;
  paperRoot.visible = showPaper || bonusMode;
  gallery.visible = missionIndex === 2 && !bonusMode;
  leftPaper.visible = true;
  hinge.visible = true;

  if (bonusMode) {
    paperRoot.visible = true;
    hinge.rotation.z = 0;
    for (let i = 0; i < 6; i++) {
      const blot = makeBlot({ x: 300, y: 180, color: ['berry', 'ocean', 'lime'][i % 3], tool: 'splat', size: 42, seed: i + 1 });
      blot.position.set(0, 0.04, 0);
      const arm = new THREE.Group();
      arm.rotation.y = (i * Math.PI) / 3;
      blot.position.x = 1.15;
      arm.add(blot);
      inkGroup.add(arm);
    }
    const marker = new THREE.Object3D();
    marker.position.set(0, 0.8, 0);
    inkGroup.add(marker);
    label(lang === 'zh' ? '六重旋转对称' : '6-fold symmetry', marker, 0.2);
    return;
  }

  if (missionIndex === 0) {
    splats.forEach((splat) => {
      inkGroup.add(makeBlot(splat, false));
      if (folded) inkGroup.add(makeBlot(splat, true));
    });
    hinge.rotation.z = 0;
    if (folded) {
      rightPaper.visible = true;
      const faceAnchor = new THREE.Group();
      faceAnchor.position.set(0, 0.08, 0.15);
      const silhouette = new THREE.Mesh(
        new THREE.ExtrudeGeometry(blotShape(2.2, 1.15, 0.82), { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }),
        inkMaterial(0x8d3158),
      );
      silhouette.rotation.x = -Math.PI / 2;
      silhouette.position.set(0, 0.01, 0.05);
      faceAnchor.add(silhouette);
      addFace(faceAnchor, 1.7);
      faceGroup.add(faceAnchor);
      faceGroup.visible = foldAnim > 0.7;
    } else {
      rightPaper.visible = true;
      faceGroup.visible = false;
    }
    const axisLabel = new THREE.Object3D();
    axisLabel.position.set(-1.6, 0.25, -PAPER_D / 2 + 0.15);
    paperRoot.add(axisLabel);
    label(lang === 'zh' ? '对称轴' : 'Axis', axisLabel);
    if (folded) {
      const faceLabel = new THREE.Object3D();
      faceLabel.position.set(1.5, 0.3, -PAPER_D / 2 + 0.15);
      faceGroup.add(faceLabel);
      label(lang === 'zh' ? '折起来重合' : 'Folds together', faceLabel);
    }
    return;
  }

  hinge.rotation.z = 0;
  rightPaper.visible = true;
  if (missionIndex === 1) {
    solvedMirrors.forEach((round) => {
      const left = makeBlot({ x: AXIS_X - round.distance, y: round.y, color: round.color, tool: 'blob', size: 36, seed: 1 });
      const right = makeBlot({ x: AXIS_X + round.distance, y: round.y, color: round.color, tool: 'blob', size: 36, seed: 1 });
      mirrorGroup.add(left, right);
    });
    if (mirrorIndex < MIRROR_ROUNDS.length) {
      const round = MIRROR_ROUNDS[mirrorIndex];
      mirrorGroup.add(makeBlot({ x: AXIS_X - round.distance, y: round.y, color: round.color, tool: 'blob', size: 40, seed: 2 }));
      OPTION_DISTANCES.forEach((distance, index) => {
        const candidate = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 8, 20), mat(index === round.correct ? 0x1d7a74 : 0xc47a3a, { roughness: 0.35 }));
        candidate.rotation.x = Math.PI / 2;
        const p = logicalToWorld(AXIS_X + distance, round.y);
        candidate.position.set(p.x, 0.06, p.z);
        mirrorGroup.add(candidate);
        const anchor = new THREE.Object3D();
        anchor.position.set(p.x, 0.28, p.z);
        mirrorGroup.add(anchor);
        label(['A', 'B', 'C'][index], anchor, 0.1);
      });
      const leftAnchor = new THREE.Object3D();
      const lp = logicalToWorld(AXIS_X - round.distance, round.y);
      leftAnchor.position.set(lp.x, 0.35, lp.z);
      mirrorGroup.add(leftAnchor);
      label(lang === 'zh' ? '左边墨点' : 'Left spot', leftAnchor);
    }
    const axisLabel = new THREE.Object3D();
    axisLabel.position.set(0, 0.25, -PAPER_D / 2 - 0.1);
    mirrorGroup.add(axisLabel);
    label(lang === 'zh' ? '对称轴' : 'Axis', axisLabel);
    return;
  }

  paperRoot.visible = false;
  [-2.3, 0, 2.3].forEach((x, index) => {
    pedestal(x, [0xd64570, 0x2f78c4, 0x5aa33a][index]);
    const monster = makeMonster([0xc44569, 0x3d6fb5, 0x4e9440][index], index === 1, 1);
    monster.position.set(x, 0.95, 0.2);
    gallery.add(monster);
    const anchor = new THREE.Object3D();
    anchor.position.set(x, 2.35, 0.2);
    gallery.add(anchor);
    label((lang === 'zh' ? '' : '#') + (index + 1) + (lang === 'zh' ? ' 号' : ''), anchor);
  });
}

function applyCamera() {
  const portrait = innerWidth / innerHeight < 0.85;
  const w = innerWidth;
  const usable = (w > 960 ? $('#sidePanel').getBoundingClientRect().left : w) / w;
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const span = portrait ? (missionIndex === 2 && !bonusMode ? 3.9 : 4.15) : (missionIndex === 2 && !bonusMode ? 4.2 : 4.35);
  const byWidth = span / (tanV * camera.aspect * usable);
  const byHeight = (portrait ? 3.6 : 4.6) / tanV;
  const dist = Math.max(byWidth, byHeight);
  const elevation = portrait ? 1.28 : 0.78;
  const dir = new THREE.Vector3(0, Math.sin(elevation), Math.cos(elevation));
  const up = new THREE.Vector3(0, Math.cos(elevation), -Math.sin(elevation));
  const screenX = usable / 2;
  const screenY = portrait ? 0.35 : 0.52;
  const look = new THREE.Vector3(0, 0.6, 0.1);
  look.x += (0.5 - screenX) * 2 * dist * tanV * camera.aspect;
  look.addScaledVector(up, (screenY - 0.5) * 2 * dist * tanV);
  camera.position.copy(look).addScaledVector(dir, dist);
  camera.lookAt(look);
}
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  if (renderer) {
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, softwareGL ? 1 : 2));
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
    pos.y += item.dy;
    pos.project(camera);
    const x = (pos.x * 0.5 + 0.5) * innerWidth;
    const y = (-pos.y * 0.5 + 0.5) * innerHeight;
    const hidden = pos.z > 1 || x < 8 || x > panelLeft - 8 || y < 70 || y > panelTop - 8;
    item.node.hidden = hidden;
    item.node.style.left = x + 'px';
    item.node.style.top = y + 'px';
  });
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const paperPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.68);
function eventToLogical(event) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = new THREE.Vector3();
  if (!raycaster.ray.intersectPlane(paperPlane, hit)) return null;
  const local = paperRoot.worldToLocal(hit.clone());
  return worldToLogical(local.x, local.z);
}
window.__kidslabProject = (lx, ly) => {
  const p = logicalToWorld(lx, ly);
  const world = paperRoot.localToWorld(new THREE.Vector3(p.x, 0.04, p.z));
  world.project(camera);
  return { x: (world.x * 0.5 + 0.5) * innerWidth, y: (-world.y * 0.5 + 0.5) * innerHeight };
};

function renderNav() {
  el.nav.innerHTML = '';
  MISSIONS.forEach((mission, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'mission-btn' + (index === missionIndex ? ' current' : '') + (completed.has(index) ? ' done' : '');
    button.textContent = String(index + 1).padStart(2, '0');
    button.disabled = index > unlocked;
    button.title = button.disabled ? t('lockedMission') : t('missionLabel', index + 1, t(mission.title));
    button.setAttribute('aria-label', button.title);
    button.addEventListener('click', () => goToMission(index));
    el.nav.appendChild(button);
  });
}
function render() {
  const mission = MISSIONS[missionIndex];
  el.chapterNumber.textContent = String(missionIndex + 1).padStart(2, '0');
  el.missionKicker.textContent = t(mission.kicker);
  el.missionTitle.textContent = t(mission.title);
  el.missionText.textContent = t(mission.text);
  el.status.textContent = statusText();
  el.createPanel.hidden = bonusMode || missionIndex !== 0;
  el.mirrorPanel.hidden = bonusMode || missionIndex !== 1;
  el.detectivePanel.hidden = bonusMode || missionIndex !== 2;
  el.foldLabel.textContent = t(folded ? 'nextMission' : 'fold');
  el.fold.disabled = missionIndex !== 0;
  el.splash.disabled = folded;
  el.palette.querySelectorAll('button').forEach((button) => button.classList.toggle('selected', button.dataset.color === selectedColor));
  el.tools.querySelectorAll('button').forEach((button) => button.classList.toggle('selected', button.dataset.tool === selectedTool));
  if (missionIndex === 0) {
    el.progressLabel.textContent = t('progressInk');
    el.progressValue.textContent = Math.min(3, splats.length) + '/3';
  } else if (missionIndex === 1) {
    el.progressLabel.textContent = t('progressSpots');
    el.progressValue.textContent = Math.min(3, mirrorIndex) + '/3';
    el.mirrorRound.textContent = t('mirrorRound', Math.min(3, mirrorIndex + 1));
  } else {
    el.progressLabel.textContent = t('progressCase');
    el.progressValue.textContent = bonusMode ? '×6' : t(detectiveSolved ? 'caseClosed' : 'caseOpen');
  }
  el.nav.setAttribute('aria-label', t('navLabel'));
  el.suspects.querySelectorAll('button').forEach((button, index) => {
    button.setAttribute('aria-label', t('suspect', index + 1, t(index === 1 ? 'asymmetricDetail' : 'symmetricDetail')));
  });
  el.mirrorChoices.querySelectorAll('button').forEach((button, index) => {
    button.setAttribute('aria-label', t('candidate', ['A', 'B', 'C'][index], index + 1));
  });
  sound.updateButton();
  renderNav();
  rebuildScene();
  applyCamera();
  updateLabels();
}

const demoSteps = () => (I18N[lang].demo || I18N.zh.demo);
function applyDemoStep(i) {
  demo.step = i;
  const step = demoSteps()[i];
  $('#demoBadge').textContent = (i + 1) + ' / 5';
  $('#demoTitle').textContent = step.title;
  $('#demoWhat').textContent = step.what;
  $('#demoHow').textContent = step.how;
  $('#demoPrevBtn').disabled = i === 0;
  $('#demoNextBtn').innerHTML = i === 4 ? '<span>' + t('demoFinish') + '</span> ✓' : '<span>' + t('demoNext') + '</span> →';
  document.querySelectorAll('#demoProgress .demo-seg').forEach((seg, idx) => seg.classList.toggle('is-on', idx <= i));
  bonusMode = false;
  if (i === 0) { missionIndex = 0; splats = []; folded = false; foldAnim = 0; }
  if (i === 1) { missionIndex = 0; splats = SPLASH_POSITIONS.slice(0, 3).map((p, n) => ({ ...p, color: ['berry', 'ocean', 'lime'][n], tool: ['blob', 'splat', 'drip'][n], size: 36, seed: n + 1 })); folded = false; }
  if (i === 2) { missionIndex = 0; splats = SPLASH_POSITIONS.slice(0, 3).map((p, n) => ({ ...p, color: ['berry', 'ocean', 'lime'][n], tool: 'blob', size: 38, seed: n + 1 })); folded = true; foldAnim = 2; }
  if (i === 3) { missionIndex = 1; mirrorIndex = 1; solvedMirrors = [MIRROR_ROUNDS[0]]; }
  if (i === 4) { missionIndex = 2; detectiveSolved = false; }
  render();
}
function startDemo() {
  demo.active = true;
  $('#demoCard').hidden = false;
  applyDemoStep(0);
}
function stopDemo() {
  demo.active = false;
  $('#demoCard').hidden = true;
  resetMission(0);
}

el.palette.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-color]');
  if (!button || folded) return;
  selectedColor = button.dataset.color;
  sound.play('tap');
  render();
});
el.tools.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-tool]');
  if (!button || folded) return;
  selectedTool = button.dataset.tool;
  sound.play('tap');
  render();
});
el.splash.addEventListener('click', addPresetSplat);
el.fold.addEventListener('click', foldPaper);
el.mirrorChoices.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-choice]');
  if (button) chooseMirror(Number(button.dataset.choice));
});
el.suspects.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-suspect]');
  if (button) chooseSuspect(Number(button.dataset.suspect));
});
canvas.addEventListener('pointerdown', (event) => {
  if (demo.active) return;
  const point = eventToLogical(event);
  if (!point) return;
  if (missionIndex === 0 && !folded) addSplat(point.x, point.y);
  else if (missionIndex === 1 && mirrorIndex < MIRROR_ROUNDS.length) {
    const round = MIRROR_ROUNDS[mirrorIndex];
    if (point.x <= AXIS_X || Math.abs(point.y - round.y) > 48) {
      setStatus('mirrorWrong');
      sound.play('wrong');
      render();
      return;
    }
    const distance = point.x - AXIS_X;
    const nearest = OPTION_DISTANCES.map((option, index) => ({ index, delta: Math.abs(option - distance) })).sort((a, b) => a.delta - b.delta)[0];
    chooseMirror(nearest.index);
  }
});
canvas.addEventListener('keydown', (event) => {
  if ((event.key === 'Enter' || event.key === ' ') && missionIndex === 0 && !folded) {
    event.preventDefault();
    addPresetSplat();
  }
});
el.hint.addEventListener('click', showHint);
el.restart.addEventListener('click', () => resetMission(bonusMode ? 0 : missionIndex));
el.sixfold.addEventListener('click', () => {
  clearTimeout(transitionTimer);
  setModalOpen(false);
  bonusMode = true;
  setStatus('sixfoldStatus');
  sound.play('fold');
  render();
});
el.playAgain.addEventListener('click', () => {
  completed = new Set();
  unlocked = 0;
  persist();
  resetMission(0);
  el.splash.focus();
});
el.sound.addEventListener('click', () => sound.toggle());
el.lang.addEventListener('click', () => window.cool.preferences.toggleLang());
el.theme.addEventListener('click', () => window.cool.preferences.toggleTheme());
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
    el.lang.textContent = lang === 'zh' ? 'EN' : '中';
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
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (folded && foldAnim < 3.2) {
    foldAnim = Math.min(3.2, foldAnim + dt * 0.9);
    let phase = 0;
    if (foldAnim < 1) phase = foldAnim;
    else if (foldAnim < 2.1) phase = 1;
    else phase = Math.max(0, 1 - (foldAnim - 2.1) / 1.1);
    hinge.rotation.z = Math.PI * 0.92 * phase;
    faceGroup.visible = foldAnim > 1.15;
  } else if (folded) {
    hinge.rotation.z = 0;
  }
  if (!softwareGL) gallery.rotation.y = Math.sin(now / 1800) * 0.04;
  faceGroup.rotation.z = Math.sin(now / 700) * 0.035;
  faceGroup.position.y = Math.sin(now / 520) * 0.015;
  const blink = (now % 2800) > 2600 ? 0.12 : 1;
  faceGroup.traverse((node) => {
    if (node.isMesh && node.geometry && node.geometry.type === 'SphereGeometry' && node.geometry.parameters.radius < 0.2) node.scale.y = blink;
  });
  gallery.children.forEach((child, index) => {
    if (child.isGroup) child.position.y = 0.95 + Math.sin(now / 480 + index) * 0.03;
  });
  renderer.render(scene, camera);
  updateLabels();
}
resize();
render();
requestAnimationFrame(frame);
