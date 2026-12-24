import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import {
  TRIBE,
  CASES,
  SANDBOX_TEMPLATES,
  cycleTribe,
  createInitialAssignment,
  evaluateBadgePuzzle,
  buildTruthTable,
  evaluateMoonGateChoice,
  evaluateGuardQuestion,
  evaluateGuardFinalRoad,
  buildSandboxIslanders,
} from './model.mjs';

const STORAGE_KEY = 'kidslab.truth-island.v2';
const MUTE_KEY = 'kidslab.truth-island.muted';

const I18N = {
  zh: {
    doc: '🏝️ 真话岛 · KidsLab',
    back: '返回平台',
    title: '真话岛',
    controls: '推理手账',
    eyebrow: '侦探航海日志',
    nogl: '当前环境不支持 WebGL 3D 渲染，仍可通过右侧推理手账完成全部逻辑案件与真值表推演。',
    hudCase: '当前案件',
    hudLogic: '逻辑检验',
    hudProgress: '通关进度',
    demoStart: '完整演示',
    demoStop: '退出演示',
    demoWhat: '这是什么',
    demoHow: '怎么玩',
    demoPrev: '上一步',
    demoNext: '下一步',
    demoFinish: '开始探险',
    hint: '提示',
    reset: '重置',
    nextCase: '下一案',
    sandboxTab: '自由工坊',
    sandboxChapter: '自由逻辑工坊',
    sandboxMission: '自创岛民证词，检验悖论与唯一解',
    sandboxRule: '自由选择 2–3 位岛民与他们的证词，系统会实时计算全部 2ⁿ 种世界并画出 3D 冲突弧线！',
    sandboxFormula: '逻辑检验：0 解 = 悖论（Paradox），1 解 = 唯一解，≥2 解 = 多解。',
    sandboxCount: '岛民人数',
    truth: '真话族',
    liar: '反话族',
    unknown: '待定 ?',
    consistent: '✓ 自洽',
    contradiction: '✕ 矛盾',
    incomplete: '… 待检验',
    ruleViolation: '⚠ 违反岛规：两人中必须恰好 1 位真话族、1 位反话族！',
    hudWaiting: '待贴徽章',
    hudSolved: '✓ 完全自洽',
    hudClash: (n) => `✕ ${n} 处矛盾`,
    hudRuleErr: '⚠ 违反岛规',
    hudPickRoad: '待选岔路',
    hudAskGuard: '待问守卫',
    hudWalkRoad: '选相反的路',
    ttToggleShow: '展开真值表透视',
    ttToggleHide: '收起真值表透视',
    ttColResult: '结论',
    ttValid: '✓ 成立',
    ttClash: '✕ 矛盾',
    ttRule: '✕ 违例',
    verdictUnique: '唯一解 (1)',
    verdictParadox: '逻辑悖论 (0)',
    verdictMultiple: (n) => `多解 (${n})`,
    leftRoad: '← 左边小路',
    rightRoad: '右边小路 →',
    moonPrompt: '月门紧紧关着！根据真话族米娅的“或 (OR)”证词，宝藏在哪边？',
    moonWrong: '红弧警告！如果宝藏在右边，且月门关着，米娅的“左边 或 月门开着”就会变成假话！',
    moonRight: '推理成功！月门关着排除了另一边，宝藏就在左路——古老宝箱升起来了！',
    guardPrompt: '两位守卫中一位永远说真话、一位永远说假话。你只有 1 次提问机会：',
    guardAfterMagic: '两位守卫都齐刷刷指向右边错路！现在，你应该走哪条路？',
    guardWrongRoad: '那是两位守卫一起指的错路！记得把答案反过来走！',
    guardRightRoad: '神问题大获全胜！走向相反的左路，黄金宝箱从沙滩中升起！',
    badgeSolved: '太棒了！每位岛民的证词都与身份完美自洽，所有 3D 绿色光环已点亮！',
    badgeClash: '发现红色矛盾弧线！至少有一句话与假设身份打架了，换个徽章试试。',
    badgeNeedAll: '请点击 3D 岛民或右侧按钮，为每位岛民贴上「真话族 / 反话族」假设徽章。',
    sandboxHint: '试试把米娅的证词改成“我自己是反话族”，看看为什么所有假设都会亮起红弧（说谎者悖论）！',
    demoSteps: [
      {
        title: '认识真话岛与双族规则',
        what: '欢迎来到 3D 真话岛议事广场！岛上只有两种居民：戴金冠的「真话族」永远说真话，戴紫面具的「反话族」永远说假话。',
        how: '拖拽画面可以 360° 环顾海岛、灯塔与月门；点击任意 3D 岛民或气泡卡片，就能为他们贴上假设身份。',
      },
      {
        title: '贴上错误假设，看红色矛盾弧线',
        what: '现在我们假设米娅是反话族、诺亚是真话族。注意 3D 广场上立刻亮起红色矛盾弧线！',
        how: '因为若米娅是反话族，她说“诺亚是反话族”就该是假的（即诺亚是真话族）——看似没事，但诺亚说“两人同族”却成了假话，与真话族身份冲突！',
      },
      {
        title: '找到唯一自洽解与真值表透视',
        what: '把徽章翻转为「米娅=真话族、诺亚=反话族」：底座亮起翡翠绿自洽光环，右侧真值表也标出 4 种世界里只有这一行成立！',
        how: '平时做题时，点开右侧「真值表透视」并点击任意一行，就能一键把那组假设投射到 3D 广场上检验。',
      },
      {
        title: '拆解「或 (OR)」与「非 (NOT)」月门线索',
        what: '第三案中，广场北侧的 3D 石砌月门紧紧关着！真话族米娅说“宝藏在左边，或者月门开着”。',
        how: '“A 或 B”只要一边为真即可；既然现场证据排除了“月门开着”，点击左边 3D 路牌或按钮就能找到宝藏！',
      },
      {
        title: '最终案：双守卫神问题',
        what: '面对身份未知的真假双守卫，问“如果我问另一位，他会指哪条路？”，无论问谁，两道金色光束都会指向同一条错路！',
        how: '先问出这句双重反转的神问题，再走向相反的左边小路，就能唤醒沙滩里的黄金宝箱！',
      },
    ],
  },
  en: {
    doc: '🏝️ Truth Island · KidsLab',
    back: 'Back',
    title: 'Truth Island',
    controls: 'Notebook',
    eyebrow: 'Detective Logbook',
    nogl: 'WebGL 3D is unavailable here, but you can still solve every logic case and truth table in the right notebook.',
    hudCase: 'Active Case',
    hudLogic: 'Logic Check',
    hudProgress: 'Solved',
    demoStart: 'Guided Demo',
    demoStop: 'Exit Demo',
    demoWhat: 'What it is',
    demoHow: 'How to play',
    demoPrev: 'Prev',
    demoNext: 'Next',
    demoFinish: 'Start Exploring',
    hint: 'Hint',
    reset: 'Reset',
    nextCase: 'Next Case',
    sandboxTab: 'Sandbox',
    sandboxChapter: 'Free Logic Sandbox',
    sandboxMission: 'Build custom clues & test paradoxes',
    sandboxRule: 'Pick 2–3 islanders and their statements. The engine checks all 2ⁿ worlds and draws 3D clash arcs live!',
    sandboxFormula: 'Verdict: 0 solutions = Paradox, 1 = Unique, ≥2 = Multiple.',
    sandboxCount: 'Islanders',
    truth: 'Truth',
    liar: 'Liar',
    unknown: 'Unknown ?',
    consistent: '✓ Consistent',
    contradiction: '✕ Clash',
    incomplete: '… Pending',
    ruleViolation: '⚠ Rule broken: Exactly 1 Truth-teller and 1 Liar required!',
    hudWaiting: 'Assign Badges',
    hudSolved: '✓ All Consistent',
    hudClash: (n) => `✕ ${n} Clash${n > 1 ? 'es' : ''}`,
    hudRuleErr: '⚠ Rule Broken',
    hudPickRoad: 'Choose Road',
    hudAskGuard: 'Ask 1 Question',
    hudWalkRoad: 'Go Opposite',
    ttToggleShow: 'Show Truth Table',
    ttToggleHide: 'Hide Truth Table',
    ttColResult: 'Result',
    ttValid: '✓ Valid',
    ttClash: '✕ Clash',
    ttRule: '✕ Rule',
    verdictUnique: 'Unique (1)',
    verdictParadox: 'Paradox (0)',
    verdictMultiple: (n) => `Multiple (${n})`,
    leftRoad: '← Left Path',
    rightRoad: 'Right Path →',
    moonPrompt: 'The Moon Gate is closed! Using Truth-teller Mia’s OR clue, where is the treasure?',
    moonWrong: 'Red clash! If treasure were Right and the gate is closed, Mia’s “Left OR Gate Open” would be false!',
    moonRight: 'Deduced! The closed gate eliminates one branch of OR, so the treasure is Left — chest rising!',
    guardPrompt: 'One guard always tells the truth, one always lies. You have ONE question:',
    guardAfterMagic: 'Both guards point to the Right (wrong) path! Which road do you walk?',
    guardWrongRoad: 'That is the wrong road both guards pointed to! Walk the opposite way!',
    guardRightRoad: 'Legendary deduction! Walking the opposite Left path raises the golden treasure chest!',
    badgeSolved: 'Brilliant! Every quote matches its speaker’s tribe — all 3D green harmony rings are lit!',
    badgeClash: 'Red contradiction arc detected! At least one quote clashes with the assumed tribe.',
    badgeNeedAll: 'Click a 3D islander or panel button to assign Truth / Liar badges.',
    sandboxHint: 'Try setting Mia to "I myself am a Liar" to trigger the famous Liar Paradox with 0 valid worlds!',
    demoSteps: [
      {
        title: 'Meet Truth Island & the Two Tribes',
        what: 'Welcome to the 3D Truth Island council plaza! Truth-tellers wear golden crowns and never lie; Liars wear violet masks and always lie.',
        how: 'Drag to orbit the lighthouse, palms, and Moon Gate. Click any 3D islander or speech bubble to assign a tribe hypothesis.',
      },
      {
        title: 'Spot Red Contradiction Arcs',
        what: 'Here we assume Mia is a Liar and Noah is Truth. Instantly, red 3D contradiction arcs spark across the plaza!',
        how: 'Noah claims they share a tribe — false under this guess, clashing with Noah being Truth. Contradictions eliminate impossible worlds.',
      },
      {
        title: 'Unique Solution & Truth Table Inspector',
        what: 'Flipping to Mia=Truth, Noah=Liar lights up emerald green harmony rings, and the Truth Table confirms only 1 of 4 worlds works!',
        how: 'Open the Truth Table in the right notebook and click any row to project that world directly onto the 3D island.',
      },
      {
        title: 'Unpack OR & NOT at the Moon Gate',
        what: 'In Case 3, the 3D stone Moon Gate stands tightly closed! Truth-teller Mia says “Treasure is Left, OR the Moon Gate is open.”',
        how: 'Since “gate open” is visibly false, the other side of OR must hold — click the Left signpost or button to raise the treasure!',
      },
      {
        title: 'Final Case: The Legendary Two-Guard Question',
        what: 'Asking “Which road would the OTHER guard point to?” forces BOTH guards’ golden beams to point at the wrong Right road!',
        how: 'Double inversion cancels out who you asked — simply walk the opposite Left path to win the treasure!',
      },
    ],
  },
};

const $ = (sel) => document.querySelector(sel);

const dom = {
  scene: $('#scene'),
  bubbleLayer: $('#bubbleLayer'),
  nogl: $('#nogl'),
  demoBtn: $('#demoBtn'),
  soundBtn: $('#soundBtn'),
  themeBtn: $('#themeBtn'),
  langBtn: $('#langBtn'),
  panelToggleBtn: $('#panelToggleBtn'),
  panelCloseBtn: $('#panelCloseBtn'),
  panel: $('#panel'),
  hudCase: $('#hudCase'),
  hudLogic: $('#hudLogic'),
  hudProgress: $('#hudProgress'),
  statusToast: $('#statusToast'),
  statusText: $('#statusText'),
  demoCard: $('#demoCard'),
  demoBadge: $('#demoBadge'),
  demoProgress: $('#demoProgress'),
  demoTitle: $('#demoTitle'),
  demoWhatText: $('#demoWhatText'),
  demoHowText: $('#demoHowText'),
  demoPrevBtn: $('#demoPrevBtn'),
  demoNextBtn: $('#demoNextBtn'),
  demoCloseBtn: $('#demoCloseBtn'),
  missionTitle: $('#missionTitle'),
  caseTabs: $('#caseTabs'),
  ruleBanner: $('#ruleBanner'),
  workspace: $('#workspace'),
  formulaBox: $('#formulaBox'),
  hintBtn: $('#hintBtn'),
  resetBtn: $('#resetBtn'),
  nextCaseBtn: $('#nextCaseBtn'),
};

// ======================== App State ========================
const state = {
  lang: document.documentElement.lang === 'en' ? 'en' : 'zh',
  theme: document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
  muted: false,
  mode: 'case', // 'case' | 'sandbox'
  caseIndex: 0,
  solvedCases: new Set(),
  assignment: {},
  showTruthTable: false,
  roadChoice: null,
  askedQuestion: null,
  magicAsked: false,
  caseSolved: false,
  statusMsg: '',
  statusTone: '', // '' | 'good' | 'warn'
  sandboxCount: 2,
  sandboxTemplates: ['other_liar', 'same_next', 'other_truth'],
  demoActive: false,
  demoStep: 0,
  demoManualPaused: false,
  demoSnapshot: null,
};

function t(key) {
  return I18N[state.lang][key];
}

function loadSavedState() {
  try {
    state.muted = localStorage.getItem(MUTE_KEY) === 'true';
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (Array.isArray(saved.solved)) {
      saved.solved.forEach((id) => state.solvedCases.add(id));
    }
    if (typeof saved.caseIndex === 'number' && saved.caseIndex >= 0 && saved.caseIndex < CASES.length) {
      state.caseIndex = saved.caseIndex;
    }
  } catch { /* ignore */ }
}

function persistState() {
  if (state.demoActive) return;
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        caseIndex: state.caseIndex,
        solved: Array.from(state.solvedCases),
      }),
    );
  } catch { /* ignore */ }
}

// ======================== Web Audio SFX ========================
let audioCtx = null;

function playTone(type) {
  if (state.muted) return;
  try {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    if (!audioCtx) audioCtx = new AudioCtor();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    const now = audioCtx.currentTime;

    const seq = {
      pick: [{ f: 520, d: 0.09, t: 0, w: 'triangle' }],
      truth: [
        { f: 587, d: 0.1, t: 0, w: 'triangle' },
        { f: 784, d: 0.14, t: 0.07, w: 'triangle' },
      ],
      liar: [
        { f: 440, d: 0.1, t: 0, w: 'sine' },
        { f: 349, d: 0.14, t: 0.07, w: 'sine' },
      ],
      clash: [
        { f: 240, d: 0.12, t: 0, w: 'sawtooth' },
        { f: 196, d: 0.18, t: 0.1, w: 'sawtooth' },
      ],
      win: [
        { f: 523.25, d: 0.12, t: 0, w: 'triangle' },
        { f: 659.25, d: 0.12, t: 0.09, w: 'triangle' },
        { f: 783.99, d: 0.14, t: 0.18, w: 'triangle' },
        { f: 1046.5, d: 0.28, t: 0.28, w: 'triangle' },
      ],
    }[type] || [{ f: 480, d: 0.08, t: 0, w: 'sine' }];

    for (const note of seq) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = note.w;
      osc.frequency.setValueAtTime(note.f, now + note.t);
      gain.gain.setValueAtTime(0.001, now + note.t);
      gain.gain.exponentialRampToValueAtTime(0.09, now + note.t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + note.t + note.d);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + note.t);
      osc.stop(now + note.t + note.d + 0.02);
    }
  } catch { /* ignore */ }
}

// ======================== Active Puzzle Helpers ========================
function getActiveIslanders() {
  if (state.mode === 'sandbox') {
    return buildSandboxIslanders(state.sandboxCount, state.sandboxTemplates, state.lang);
  }
  return CASES[state.caseIndex].islanders;
}

function getActiveRule() {
  if (state.mode === 'sandbox') return {};
  return CASES[state.caseIndex].rule || {};
}

function getActiveEvaluation() {
  const islanders = getActiveIslanders();
  if (state.mode === 'sandbox' || CASES[state.caseIndex].type === 'badge') {
    return evaluateBadgePuzzle(islanders, state.assignment, getActiveRule());
  }
  return null;
}

// ======================== 3D Scene Setup ========================
let renderer = null;
let scene = null;
let camera = null;
let controls = null;
let isSoftwareWebGL = false;
let webglReady = false;
let lastFrameMs = 0;
let rafId = 0;
let elapsed = 0;

// Themeable lights & objects
const sceneRefs = {
  hemiLight: null,
  sunLight: null,
  fillLight: null,
  lighthouseLight: null,
  lighthouseBeam: null,
  stars: null,
  moonDisc: null,
  sunDisc: null,
  oceanMesh: null,
  foamRing: null,
  palms: [],
  sailboat: null,
  lanternGlows: [],
  moonGateGroup: null,
  forkGroup: null,
  leftSignGroup: null,
  rightSignGroup: null,
  chestGroup: null,
  chestLid: null,
  chestParticles: null,
  chestRiseProgress: 0,
  islanderGroups: new Map(), // id -> { root, headAnchor, crown, mask, unknownOrb, ringMat, bodyGroup, bounce }
  arcGroup: null,
  arcPulses: [],
  clickableMeshes: [],
  camTargetPos: new THREE.Vector3(0, 6.2, 11.4),
  camLookAt: new THREE.Vector3(0, 1.1, -0.3),
  camLerping: false,
};

function makeShadowDisc(radius, opacity = 0.28) {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, `rgba(10, 24, 38, ${opacity})`);
  grad.addColorStop(1, 'rgba(10, 24, 38, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.02;
  return mesh;
}

function buildPalmTree(x, z, scale = 1, lean = 0.16, rotY = 0) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotY;
  group.scale.setScalar(scale);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8b5a34, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x229954, roughness: 0.72, side: THREE.DoubleSide });
  const cocoMat = new THREE.MeshStandardMaterial({ color: 0x5c361a, roughness: 0.85 });

  let curY = 0;
  let curX = 0;
  const segs = 6;
  for (let i = 0; i < segs; i++) {
    const rBot = 0.22 - i * 0.02;
    const rTop = 0.19 - i * 0.02;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, 0.72, 7), trunkMat);
    seg.position.set(curX, curY + 0.34, 0);
    seg.rotation.z = -lean * (i + 0.6) * 0.45;
    group.add(seg);
    curY += 0.66;
    curX += Math.sin(lean * (i + 0.6) * 0.45) * 0.56;
  }

  const crown = new THREE.Group();
  crown.position.set(curX, curY + 0.05, 0);
  group.add(crown);

  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2;
    const frondPivot = new THREE.Group();
    frondPivot.rotation.y = angle;
    const leaf1 = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.05, 0.34), leafMat);
    leaf1.position.set(0.55, 0.12, 0);
    leaf1.rotation.z = 0.24;
    const leaf2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.045, 0.26), leafMat);
    leaf2.position.set(1.42, -0.02, 0);
    leaf2.rotation.z = -0.35;
    frondPivot.add(leaf1, leaf2);
    crown.add(frondPivot);
  }

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const coco = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), cocoMat);
    coco.position.set(Math.cos(a) * 0.18, -0.1, Math.sin(a) * 0.18);
    crown.add(coco);
  }

  group.add(makeShadowDisc(1.1, 0.22));
  sceneRefs.palms.push({ crown, phase: Math.random() * Math.PI * 2 });
  return group;
}

function buildLighthouse() {
  const g = new THREE.Group();
  g.position.set(-5.6, -0.1, -4.4);

  const rockMat = new THREE.MeshStandardMaterial({ color: 0x7a838e, roughness: 0.92 });
  const baseRock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55, 1), rockMat);
  baseRock.scale.set(1.25, 0.65, 1.15);
  baseRock.position.y = 0.35;
  g.add(baseRock);

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8f5ee, roughness: 0.72 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xd93838, roughness: 0.72 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x2a3441, roughness: 0.45, metalness: 0.55 });

  const bands = [
    { y: 1.05, r1: 0.76, r2: 0.68, h: 0.85, mat: whiteMat },
    { y: 1.9, r1: 0.68, r2: 0.6, h: 0.85, mat: redMat },
    { y: 2.75, r1: 0.6, r2: 0.52, h: 0.85, mat: whiteMat },
    { y: 3.6, r1: 0.52, r2: 0.45, h: 0.85, mat: redMat },
  ];
  for (const b of bands) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(b.r2, b.r1, b.h, 16), b.mat);
    m.position.y = b.y;
    g.add(m);
  }

  const balcony = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.58, 0.16, 16), metalMat);
  balcony.position.y = 4.08;
  g.add(balcony);

  const lanternCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 0.62, 12),
    new THREE.MeshStandardMaterial({
      color: 0xffe484,
      emissive: 0xffb703,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    }),
  );
  lanternCore.position.y = 4.46;
  g.add(lanternCore);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.55, 16), redMat);
  roof.position.y = 5.02;
  g.add(roof);

  // Rotating subtle light cone
  const beamGroup = new THREE.Group();
  beamGroup.position.y = 4.46;
  const coneGeo = new THREE.ConeGeometry(1.15, 6.2, 16, 1, true);
  coneGeo.translate(0, -3.1, 0);
  coneGeo.rotateZ(Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffe896,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beam = new THREE.Mesh(coneGeo, beamMat);
  beamGroup.add(beam);
  g.add(beamGroup);
  sceneRefs.lighthouseBeam = beamGroup;

  return g;
}

function buildMoonGateAndPaths() {
  const gate = new THREE.Group();
  gate.position.set(0, 0.28, -4.15);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xc9c2b2, roughness: 0.88 });
  const darkStone = new THREE.MeshStandardMaterial({ color: 0x8f8779, roughness: 0.92 });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.82 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf5b942,
    metalness: 0.65,
    roughness: 0.28,
    emissive: 0x6b4506,
    emissiveIntensity: 0.25,
  });

  // Left & right carved stone pillars
  const pillarGeo = new RoundedBoxGeometry(0.58, 2.75, 0.58, 3, 0.06);
  const pLeft = new THREE.Mesh(pillarGeo, stoneMat);
  pLeft.position.set(-1.15, 1.38, 0);
  const pRight = new THREE.Mesh(pillarGeo, stoneMat);
  pRight.position.set(1.15, 1.38, 0);
  gate.add(pLeft, pRight);

  // Arch lintel
  const lintel = new THREE.Mesh(new RoundedBoxGeometry(3.25, 0.56, 0.72, 3, 0.08), darkStone);
  lintel.position.set(0, 2.95, 0);
  gate.add(lintel);

  // Crescent moon relief on top
  const moonEmblem = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 10, 24, Math.PI * 1.4), goldMat);
  moonEmblem.position.set(0, 3.02, 0.36);
  moonEmblem.rotation.z = 0.5;
  gate.add(moonEmblem);

  // Closed double wooden doors
  const doorGeo = new RoundedBoxGeometry(0.84, 2.45, 0.16, 2, 0.03);
  const dLeft = new THREE.Mesh(doorGeo, doorMat);
  dLeft.position.set(-0.44, 1.24, 0);
  const dRight = new THREE.Mesh(doorGeo, doorMat);
  dRight.position.set(0.44, 1.24, 0);
  gate.add(dLeft, dRight);

  // Door lock bar & iron rings to make "CLOSED" unmistakable
  const lockBar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 0.22), goldMat);
  lockBar.position.set(0, 1.18, 0.06);
  gate.add(lockBar);

  gate.add(makeShadowDisc(1.9, 0.24));
  sceneRefs.moonGateGroup = gate;

  // Twin Forking Paths & Clickable Signposts + Treasure Chest
  const fork = new THREE.Group();
  fork.position.set(0, 0.28, 0);

  const paverMat = new THREE.MeshStandardMaterial({ color: 0xded3be, roughness: 0.9 });
  for (let i = 0; i < 4; i++) {
    const lx = -1.6 - i * 0.75;
    const lz = -1.5 - i * 0.55;
    const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.08, 8), paverMat);
    lp.position.set(lx, 0.02, lz);
    fork.add(lp);

    const rx = 1.6 + i * 0.75;
    const rz = -1.5 - i * 0.55;
    const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.08, 8), paverMat);
    rp.position.set(rx, 0.02, rz);
    fork.add(rp);
  }

  function makeSignpost(side, x, z) {
    const sg = new THREE.Group();
    sg.position.set(x, 0, z);
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c4d2b, roughness: 0.85 });
    const boardMat = new THREE.MeshStandardMaterial({
      color: side === 'left' ? 0xf59e0b : 0x64748b,
      roughness: 0.6,
    });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.55, 8), woodMat);
    post.position.y = 0.78;
    const board = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.42, 0.1, 2, 0.04), boardMat);
    board.position.set(side === 'left' ? -0.18 : 0.18, 1.38, 0);
    board.userData = { clickType: 'road', road: side };
    post.userData = { clickType: 'road', road: side };
    sg.add(post, board, makeShadowDisc(0.55, 0.2));
    sceneRefs.clickableMeshes.push(board, post);
    return sg;
  }

  sceneRefs.leftSignGroup = makeSignpost('left', -3.85, -2.95);
  sceneRefs.rightSignGroup = makeSignpost('right', 3.85, -2.95);
  fork.add(sceneRefs.leftSignGroup, sceneRefs.rightSignGroup);

  // 3D Golden Treasure Chest on Left Path (hidden low until solved)
  const chest = new THREE.Group();
  chest.position.set(-4.35, -0.75, -3.55);
  chest.rotation.y = 0.45;
  const chestWood = new THREE.MeshStandardMaterial({ color: 0x6e3b1e, roughness: 0.72 });
  const chestGold = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.75,
    roughness: 0.25,
    emissive: 0x92400e,
    emissiveIntensity: 0.3,
  });
  const baseBox = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.62, 0.72, 3, 0.05), chestWood);
  baseBox.position.y = 0.31;
  const goldBand = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.12, 0.76), chestGold);
  goldBand.position.y = 0.56;
  const coins = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 12, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffe066,
      metalness: 0.85,
      roughness: 0.2,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.55,
    }),
  );
  coins.scale.set(1.1, 0.45, 0.72);
  coins.position.y = 0.58;

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.62, -0.35);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(1.12, 0.3, 0.74, 3, 0.08), chestWood);
  lid.position.set(0, 0.14, 0.35);
  const lidBand = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.08, 0.78), chestGold);
  lidBand.position.set(0, 0.04, 0.35);
  lidPivot.add(lid, lidBand);

  chest.add(baseBox, goldBand, coins, lidPivot);
  chest.visible = false;
  fork.add(chest);
  sceneRefs.chestGroup = chest;
  sceneRefs.chestLid = lidPivot;
  sceneRefs.forkGroup = fork;

  return { gate, fork };
}

function buildSailboat() {
  const g = new THREE.Group();
  g.position.set(-9.2, -0.32, -6.4);
  g.rotation.y = 0.65;
  const hull = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.4, 1.5, 8),
    new THREE.MeshStandardMaterial({ color: 0x9a5b32, roughness: 0.8 }),
  );
  hull.rotation.z = Math.PI / 2;
  hull.scale.set(0.55, 1, 0.7);
  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.05, 1.8, 6),
    new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85 }),
  );
  mast.position.y = 0.9;
  const sail = new THREE.Mesh(
    new THREE.ConeGeometry(0.65, 1.45, 3),
    new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.7, side: THREE.DoubleSide }),
  );
  sail.position.set(0.18, 1.05, 0);
  sail.scale.set(0.25, 1, 1);
  g.add(hull, mast, sail);
  sceneRefs.sailboat = g;
  return g;
}

function createIslanderMesh(person) {
  const root = new THREE.Group();
  root.position.set(person.pos[0], 0.28, person.pos[2]);

  // Carved Stone Pedestal
  const pedMat = new THREE.MeshStandardMaterial({ color: 0xd8d0be, roughness: 0.82 });
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.88, 0.36, 8), pedMat);
  ped.position.y = 0.18;
  root.add(ped);
  root.add(makeShadowDisc(1.05, 0.28));

  // Consistency Glowing Halo Ring around Pedestal
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    emissive: 0x475569,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.065, 10, 32), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.07;
  root.add(ring);

  // Character Body Group (animates idle breathing & click bounce)
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.36;
  root.add(bodyGroup);

  const tunicColor = new THREE.Color(person.color);
  const hatColor = new THREE.Color(person.hatColor);
  const tunicMat = new THREE.MeshStandardMaterial({ color: tunicColor, roughness: 0.62 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf7cfa9, roughness: 0.68 });
  const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.65 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3 });

  // Torso / tunic
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.46, 0.96, 12), tunicMat);
  torso.position.y = 0.5;
  torso.userData = { clickType: 'islander', id: person.id };
  bodyGroup.add(torso);

  // Scarf / collar accent
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.075, 8, 16),
    new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.55 }),
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.96;
  bodyGroup.add(collar);

  // Arms
  const armGeo = new THREE.CapsuleGeometry(0.085, 0.38, 4, 8);
  const armL = new THREE.Mesh(armGeo, tunicMat);
  armL.position.set(-0.4, 0.62, 0.04);
  armL.rotation.z = 0.32;
  const armR = new THREE.Mesh(armGeo, tunicMat);
  armR.position.set(0.4, 0.62, 0.04);
  armR.rotation.z = -0.32;
  bodyGroup.add(armL, armR);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 14), skinMat);
  head.position.y = 1.3;
  head.userData = { clickType: 'islander', id: person.id };
  bodyGroup.add(head);

  // Eyes
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeMat);
  eyeL.position.set(-0.11, 1.34, 0.29);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeMat);
  eyeR.position.set(0.11, 1.34, 0.29);
  bodyGroup.add(eyeL, eyeR);

  // Distinct Hat per character
  if (person.id === 'mia') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.56, 0.06, 16), hatMat);
    brim.position.y = 1.56;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.24, 14), hatMat);
    top.position.y = 1.7;
    bodyGroup.add(brim, top);
  } else if (person.id === 'noah') {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.32, 0.22, 14), hatMat);
    cap.position.y = 1.62;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.05, 0.28), tunicMat);
    visor.position.set(0, 1.53, 0.24);
    bodyGroup.add(cap, visor);
  } else if (person.id === 'leo') {
    const beret = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 10), hatMat);
    beret.scale.set(1.1, 0.45, 1.1);
    beret.position.set(0.04, 1.62, 0);
    bodyGroup.add(beret);
  } else {
    // Guard helmet + round bronze shield
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.37, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
      new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.65, roughness: 0.32 }),
    );
    helm.position.y = 1.34;
    const shield = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.08, 16),
      new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.6, roughness: 0.35 }),
    );
    shield.rotation.x = Math.PI / 2;
    shield.position.set(-0.46, 0.56, 0.22);
    bodyGroup.add(helm, shield);
  }

  // ---- Dynamic Floating Identity Crests above head ----
  const crestY = 2.22;

  // 1) Unknown crystal orb
  const unknownOrb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.22, 0),
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0x64748b,
      emissiveIntensity: 0.4,
      roughness: 0.25,
      metalness: 0.2,
    }),
  );
  unknownOrb.position.y = crestY;
  bodyGroup.add(unknownOrb);

  // 2) Truth Golden Sun Crown
  const crown = new THREE.Group();
  crown.position.y = crestY;
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.55,
    metalness: 0.78,
    roughness: 0.22,
  });
  const crownBand = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.055, 8, 20), goldMat);
  crownBand.rotation.x = Math.PI / 2;
  crown.add(crownBand);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 6), goldMat);
    spike.position.set(Math.cos(a) * 0.25, 0.12, Math.sin(a) * 0.25);
    crown.add(spike);
  }
  crown.visible = false;
  bodyGroup.add(crown);

  // 3) Liar Violet Trickster Crest
  const mask = new THREE.Group();
  mask.position.y = crestY;
  const violetMat = new THREE.MeshStandardMaterial({
    color: 0xa855f7,
    emissive: 0x7c3aed,
    emissiveIntensity: 0.6,
    metalness: 0.55,
    roughness: 0.28,
  });
  const maskBody = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.24, 0.12, 2, 0.05), violetMat);
  const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 6), violetMat);
  hornL.position.set(-0.2, 0.18, 0);
  hornL.rotation.z = 0.35;
  const hornR = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 6), violetMat);
  hornR.position.set(0.2, 0.18, 0);
  hornR.rotation.z = -0.35;
  mask.add(maskBody, hornL, hornR);
  mask.visible = false;
  bodyGroup.add(mask);

  // Head anchor for 2D projected speech bubble
  const headAnchor = new THREE.Object3D();
  headAnchor.position.set(0, 2.95, 0);
  root.add(headAnchor);

  sceneRefs.clickableMeshes.push(torso, head);

  return {
    id: person.id,
    root,
    bodyGroup,
    headAnchor,
    unknownOrb,
    crown,
    mask,
    ringMat,
    bounce: 0,
    phase: Math.random() * Math.PI * 2,
  };
}

function clearArcs() {
  if (!sceneRefs.arcGroup) return;
  while (sceneRefs.arcGroup.children.length > 0) {
    const child = sceneRefs.arcGroup.children[0];
    sceneRefs.arcGroup.remove(child);
    if (child.geometry) child.geometry.dispose();
    if (child.material) child.material.dispose();
  }
  sceneRefs.arcPulses = [];
}

function addArc(fromVec, toVec, colorHex, height = 2.6, thickness = 0.055) {
  if (!sceneRefs.arcGroup) return;
  const mid = new THREE.Vector3().addVectors(fromVec, toVec).multiplyScalar(0.5);
  mid.y = Math.max(fromVec.y, toVec.y) + height;
  // Self-loop if from == to (Paradox!)
  let curve;
  if (fromVec.distanceTo(toVec) < 0.25) {
    curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(fromVec.x - 0.55, fromVec.y + 0.2, fromVec.z),
      new THREE.Vector3(fromVec.x - 0.75, fromVec.y + 1.45, fromVec.z + 0.3),
      new THREE.Vector3(fromVec.x + 0.75, fromVec.y + 1.45, fromVec.z - 0.3),
      new THREE.Vector3(fromVec.x + 0.55, fromVec.y + 0.2, fromVec.z),
    ]);
  } else {
    curve = new THREE.QuadraticBezierCurve3(fromVec, mid, toVec);
  }
  const tubeGeo = new THREE.TubeGeometry(curve, 28, thickness, 8, false);
  const tubeMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.75,
    roughness: 0.25,
    transparent: true,
    opacity: 0.88,
  });
  const tube = new THREE.Mesh(tubeGeo, tubeMat);
  sceneRefs.arcGroup.add(tube);

  const pulse = new THREE.Mesh(
    new THREE.SphereGeometry(thickness * 2.2, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  sceneRefs.arcGroup.add(pulse);
  sceneRefs.arcPulses.push({ curve, mesh: pulse, offset: Math.random() });
}

function rebuildIslanders3D() {
  if (!webglReady) return;
  // Dispose old islander groups
  for (const item of sceneRefs.islanderGroups.values()) {
    scene.remove(item.root);
  }
  sceneRefs.islanderGroups.clear();
  // Remove old islander clickables, keep road sign clickables
  sceneRefs.clickableMeshes = sceneRefs.clickableMeshes.filter(
    (m) => m.userData?.clickType === 'road',
  );

  const islanders = getActiveIslanders();
  for (const person of islanders) {
    const built = createIslanderMesh(person);
    scene.add(built.root);
    sceneRefs.islanderGroups.set(person.id, built);
  }

  // Show/hide Moon Gate & fork signposts emphasis
  const isRoadOrGuard =
    state.mode === 'case' &&
    (CASES[state.caseIndex].type === 'road' || CASES[state.caseIndex].type === 'guards');
  if (sceneRefs.forkGroup) {
    sceneRefs.forkGroup.visible = isRoadOrGuard;
  }

  updateVisualInference3D();
}

function updateVisualInference3D() {
  if (!webglReady) return;
  clearArcs();

  const islanders = getActiveIslanders();
  const isBadgeMode = state.mode === 'sandbox' || CASES[state.caseIndex].type === 'badge';

  if (isBadgeMode) {
    const evalRes = getActiveEvaluation();
    const checkMap = new Map(evalRes.checks.map((c) => [c.id, c]));

    for (const person of islanders) {
      const item = sceneRefs.islanderGroups.get(person.id);
      if (!item) continue;
      const tribe = state.assignment[person.id] || TRIBE.UNKNOWN;
      item.unknownOrb.visible = tribe === TRIBE.UNKNOWN;
      item.crown.visible = tribe === TRIBE.TRUTH;
      item.mask.visible = tribe === TRIBE.LIAR;

      const chk = checkMap.get(person.id);
      if (evalRes.ruleViolation && evalRes.allAssigned) {
        item.ringMat.color.setHex(0xf59e0b);
        item.ringMat.emissive.setHex(0xd97706);
        item.ringMat.emissiveIntensity = 0.85;
      } else if (chk?.status === 'consistent') {
        item.ringMat.color.setHex(0x10b981);
        item.ringMat.emissive.setHex(0x059669);
        item.ringMat.emissiveIntensity = 0.9;
      } else if (chk?.status === 'contradiction') {
        item.ringMat.color.setHex(0xef4444);
        item.ringMat.emissive.setHex(0xdc2626);
        item.ringMat.emissiveIntensity = 1.1;
      } else {
        item.ringMat.color.setHex(0x94a3b8);
        item.ringMat.emissive.setHex(0x475569);
        item.ringMat.emissiveIntensity = 0.4;
      }

      // Draw 3D arc to referenced target
      if (chk && (chk.status === 'consistent' || chk.status === 'contradiction') && chk.arcTarget) {
        const targetItem = sceneRefs.islanderGroups.get(chk.arcTarget);
        if (targetItem) {
          const from = new THREE.Vector3(item.root.position.x, 1.95, item.root.position.z);
          const to = new THREE.Vector3(targetItem.root.position.x, 1.95, targetItem.root.position.z);
          const color = chk.status === 'consistent' ? 0x10b981 : 0xef4444;
          const arcH = chk.status === 'contradiction' ? 1.85 : 1.45;
          addArc(from, to, color, arcH, chk.status === 'contradiction' ? 0.068 : 0.048);
        }
      }
    }
    if (sceneRefs.chestGroup) sceneRefs.chestGroup.visible = false;
    return;
  }

  // Case 2: Moon Gate (OR + NOT)
  const activeCase = CASES[state.caseIndex];
  if (activeCase.type === 'road') {
    for (const person of islanders) {
      const item = sceneRefs.islanderGroups.get(person.id);
      if (!item) continue;
      item.unknownOrb.visible = false;
      item.crown.visible = person.fixedTribe === TRIBE.TRUTH;
      item.mask.visible = person.fixedTribe === TRIBE.LIAR;
      item.ringMat.color.setHex(0x10b981);
      item.ringMat.emissive.setHex(0x059669);
      item.ringMat.emissiveIntensity = 0.75;
    }

    const miaItem = sceneRefs.islanderGroups.get('mia');
    const noahItem = sceneRefs.islanderGroups.get('noah');
    const gatePos = new THREE.Vector3(0, 2.2, -4.0);
    if (noahItem) {
      addArc(new THREE.Vector3(noahItem.root.position.x, 1.9, noahItem.root.position.z), gatePos, 0xa855f7, 1.2, 0.045);
    }

    if (state.roadChoice === 'left') {
      const leftPos = new THREE.Vector3(-3.85, 1.65, -2.95);
      if (miaItem) {
        addArc(new THREE.Vector3(miaItem.root.position.x, 1.9, miaItem.root.position.z), leftPos, 0x10b981, 1.4, 0.065);
      }
      if (sceneRefs.chestGroup) sceneRefs.chestGroup.visible = true;
    } else if (state.roadChoice === 'right') {
      const rightPos = new THREE.Vector3(3.85, 1.65, -2.95);
      if (miaItem) {
        addArc(new THREE.Vector3(miaItem.root.position.x, 1.9, miaItem.root.position.z), rightPos, 0xef4444, 1.6, 0.07);
        miaItem.ringMat.color.setHex(0xef4444);
        miaItem.ringMat.emissive.setHex(0xdc2626);
      }
      if (sceneRefs.chestGroup) sceneRefs.chestGroup.visible = false;
    } else {
      if (sceneRefs.chestGroup) sceneRefs.chestGroup.visible = false;
    }
    return;
  }

  // Case 3: Two Guards
  if (activeCase.type === 'guards') {
    const gA = sceneRefs.islanderGroups.get('guardA');
    const gB = sceneRefs.islanderGroups.get('guardB');
    for (const item of [gA, gB]) {
      if (!item) continue;
      item.unknownOrb.visible = !state.caseSolved;
      item.crown.visible = state.caseSolved && item.id === 'guardA';
      item.mask.visible = state.caseSolved && item.id === 'guardB';
      item.ringMat.color.setHex(state.caseSolved ? 0x10b981 : 0xf59e0b);
      item.ringMat.emissive.setHex(state.caseSolved ? 0x059669 : 0xb45309);
      item.ringMat.emissiveIntensity = 0.7;
    }

    const leftTarget = new THREE.Vector3(-3.85, 1.65, -2.95);
    const rightTarget = new THREE.Vector3(3.85, 1.65, -2.95);

    if (state.askedQuestion === 0 && gA && gB) {
      // Conflicting pointers
      addArc(new THREE.Vector3(gA.root.position.x, 1.9, gA.root.position.z), leftTarget, 0xef4444, 1.4, 0.055);
      addArc(new THREE.Vector3(gB.root.position.x, 1.9, gB.root.position.z), rightTarget, 0xef4444, 1.4, 0.055);
    } else if (state.magicAsked && gA && gB) {
      // Both guards point to RIGHT (wrong road)!
      addArc(new THREE.Vector3(gA.root.position.x, 1.9, gA.root.position.z), rightTarget, 0xfbbf24, 1.8, 0.065);
      addArc(new THREE.Vector3(gB.root.position.x, 1.9, gB.root.position.z), rightTarget, 0xfbbf24, 1.4, 0.065);
      if (state.caseSolved) {
        addArc(new THREE.Vector3(0, 1.2, 1.2), leftTarget, 0x10b981, 1.5, 0.075);
      }
    }

    if (sceneRefs.chestGroup) {
      sceneRefs.chestGroup.visible = state.caseSolved;
    }
  }
}

function applyTheme3D() {
  if (!webglReady || !scene) return;
  const dark = state.theme === 'dark';
  const skyHex = dark ? 0x081326 : 0x7bcce8;
  scene.background = new THREE.Color(skyHex);
  scene.fog = new THREE.FogExp2(skyHex, dark ? 0.022 : 0.015);

  if (sceneRefs.hemiLight) {
    sceneRefs.hemiLight.color.setHex(dark ? 0x5c85c6 : 0xdff6ff);
    sceneRefs.hemiLight.groundColor.setHex(dark ? 0x1a2638 : 0xdec48e);
    sceneRefs.hemiLight.intensity = dark ? 0.72 : 1.12;
  }
  if (sceneRefs.sunLight) {
    sceneRefs.sunLight.color.setHex(dark ? 0xa5c8ff : 0xfff3d6);
    sceneRefs.sunLight.intensity = dark ? 0.95 : 1.75;
  }
  if (sceneRefs.stars) sceneRefs.stars.visible = dark;
  if (sceneRefs.moonDisc) sceneRefs.moonDisc.visible = dark;
  if (sceneRefs.sunDisc) sceneRefs.sunDisc.visible = !dark;
  if (sceneRefs.oceanMesh) {
    sceneRefs.oceanMesh.material.color.setHex(dark ? 0x0d3859 : 0x1398c2);
  }
  if (sceneRefs.lighthouseBeam) {
    sceneRefs.lighthouseBeam.children[0].material.opacity = dark ? 0.24 : 0.09;
  }
  for (const glow of sceneRefs.lanternGlows) {
    glow.material.emissiveIntensity = dark ? 1.45 : 0.35;
  }
}

function setCameraPreset(pos, look) {
  const isMobile = window.innerWidth <= 860;
  const xShift = isMobile ? 0 : 1.15;
  const zScale = isMobile ? 1.42 : 1.0;
  sceneRefs.camTargetPos.set(pos[0] + xShift, pos[1] * (isMobile ? 1.12 : 1), pos[2] * zScale);
  sceneRefs.camLookAt.set(look[0] + xShift, look[1], look[2]);
  sceneRefs.camLerping = true;
}

function initThree() {
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch {
    dom.nogl.hidden = false;
    return;
  }

  const gl = renderer.getContext();
  let rendererStr = '';
  try {
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    rendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : String(gl.getParameter(gl.RENDERER) || '');
  } catch { /* ignore */ }

  isSoftwareWebGL = /swiftshader|llvmpipe|software|mesa offscreen/i.test(rendererStr);
  const dpr = isSoftwareWebGL ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  dom.scene.appendChild(renderer.domElement);

  scene = new THREE.Scene();

  if (!isSoftwareWebGL) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch { /* ignore */ }
  }

  camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.2, 160);
  camera.position.set(0.4, 6.2, 11.4);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.maxPolarAngle = Math.PI * 0.46;
  controls.minPolarAngle = 0.22;
  controls.minDistance = 6.2;
  controls.maxDistance = 22;
  controls.target.set(0, 1.1, -0.3);
  controls.addEventListener('start', () => {
    sceneRefs.camLerping = false;
  });

  // Lights (zero realtime shadow maps!)
  sceneRefs.hemiLight = new THREE.HemisphereLight(0xdff6ff, 0xdec48e, 1.1);
  scene.add(sceneRefs.hemiLight);

  sceneRefs.sunLight = new THREE.DirectionalLight(0xfff3d6, 1.7);
  sceneRefs.sunLight.position.set(11, 16, 9);
  scene.add(sceneRefs.sunLight);

  sceneRefs.fillLight = new THREE.DirectionalLight(0x7dd3fc, 0.45);
  sceneRefs.fillLight.position.set(-10, 6, -8);
  scene.add(sceneRefs.fillLight);

  // Sun & Moon Discs + Starfield
  sceneRefs.sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xfff0a8 }),
  );
  sceneRefs.sunDisc.position.set(18, 17, -28);
  scene.add(sceneRefs.sunDisc);

  sceneRefs.moonDisc = new THREE.Mesh(
    new THREE.SphereGeometry(1.3, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xe6f0ff }),
  );
  sceneRefs.moonDisc.position.set(-16, 16, -26);
  scene.add(sceneRefs.moonDisc);

  const starPositions = [];
  for (let i = 0; i < 240; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42;
    const r = 48 + Math.random() * 14;
    starPositions.push(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi) + 4, r * Math.sin(phi) * Math.sin(theta));
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
  sceneRefs.stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xeef6ff, size: 0.28, transparent: true, opacity: 0.85 }),
  );
  scene.add(sceneRefs.stars);

  // Ocean & Lagoon
  const oceanGeo = new THREE.CircleGeometry(64, 48);
  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x1398c2,
    roughness: 0.24,
    metalness: 0.12,
  });
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -0.45;
  scene.add(ocean);
  sceneRefs.oceanMesh = ocean;

  const lagoon = new THREE.Mesh(
    new THREE.RingGeometry(7.2, 11.4, 48),
    new THREE.MeshBasicMaterial({ color: 0x38d9d9, transparent: true, opacity: 0.34, depthWrite: false }),
  );
  lagoon.rotation.x = -Math.PI / 2;
  lagoon.position.y = -0.42;
  scene.add(lagoon);

  const foam = new THREE.Mesh(
    new THREE.RingGeometry(7.45, 7.95, 48),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42, depthWrite: false }),
  );
  foam.rotation.x = -Math.PI / 2;
  foam.position.y = -0.4;
  scene.add(foam);
  sceneRefs.foamRing = foam;

  // Sculpted Tropical Island: Sand Beach + Lush Grass Plateau + Carved Stone Plaza
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xf2d49b, roughness: 0.92 });
  const beach = new THREE.Mesh(new THREE.CylinderGeometry(7.35, 8.2, 0.72, 36), sandMat);
  beach.position.y = -0.22;
  scene.add(beach);

  const grassMat = new THREE.MeshStandardMaterial({ color: 0x43a858, roughness: 0.88 });
  const plateau = new THREE.Mesh(new THREE.CylinderGeometry(5.9, 6.45, 0.42, 32), grassMat);
  plateau.position.y = 0.08;
  scene.add(plateau);

  // Decorative Grass Hills & Coastal Rocks
  const hillPositions = [
    [-4.9, 0.3, 1.9, 1.6, 0.55],
    [4.8, 0.3, 2.2, 1.5, 0.5],
    [-4.6, 0.3, -4.4, 1.7, 0.6],
  ];
  for (const [hx, hy, hz, hr, hh] of hillPositions) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(hr, 14, 10), grassMat);
    hill.scale.set(1, hh, 1);
    hill.position.set(hx, hy, hz);
    scene.add(hill);
  }

  // Carved Stone Council Plaza
  const plazaStone = new THREE.MeshStandardMaterial({ color: 0xe6decb, roughness: 0.82 });
  const plazaTrim = new THREE.MeshStandardMaterial({ color: 0xd4a24c, roughness: 0.45, metalness: 0.42 });
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(4.25, 4.55, 0.24, 24), plazaStone);
  plaza.position.y = 0.18;
  scene.add(plaza);

  const compassRing = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.74, 36), plazaTrim);
  compassRing.rotation.x = -Math.PI / 2;
  compassRing.position.y = 0.31;
  scene.add(compassRing);

  const compassCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.04, 8), plazaTrim);
  compassCenter.position.y = 0.31;
  scene.add(compassCenter);

  // 4 Stone Plaza Lanterns
  const lanternCoords = [
    [-3.65, 2.15],
    [3.65, 2.15],
    [-3.55, -2.05],
    [3.55, -2.05],
  ];
  for (const [lx, lz] of lanternCoords) {
    const lg = new THREE.Group();
    lg.position.set(lx, 0.28, lz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.82, 8), plazaStone);
    post.position.y = 0.41;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 10),
      new THREE.MeshStandardMaterial({
        color: 0xffe49e,
        emissive: 0xffa629,
        emissiveIntensity: 0.4,
        roughness: 0.25,
      }),
    );
    bulb.position.y = 0.92;
    sceneRefs.lanternGlows.push(bulb);
    lg.add(post, bulb);
    scene.add(lg);
  }

  // Palm Trees
  const palmSpecs = [
    [-5.8, -1.6, 1.05, 0.18, 0.4],
    [-5.2, 2.8, 0.92, 0.22, 1.6],
    [5.6, 2.4, 1.0, 0.19, 3.8],
    [5.7, -1.2, 0.95, 0.16, 2.5],
    [-2.8, -5.6, 0.88, 0.2, 5.1],
    [3.1, -5.5, 0.9, 0.18, 4.2],
  ];
  for (const [px, pz, ps, pl, pr] of palmSpecs) {
    scene.add(buildPalmTree(px, pz, ps, pl, pr));
  }

  // Lighthouse, Moon Gate, Paths, Sailboat, Arc Container
  scene.add(buildLighthouse());
  const { gate, fork } = buildMoonGateAndPaths();
  scene.add(gate);
  scene.add(fork);
  scene.add(buildSailboat());

  sceneRefs.arcGroup = new THREE.Group();
  scene.add(sceneRefs.arcGroup);

  // Raycasting for 3D Islander & Signpost clicks
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downPos = { x: 0, y: 0 };

  renderer.domElement.addEventListener('pointerdown', (e) => {
    downPos = { x: e.clientX, y: e.clientY };
  });

  renderer.domElement.addEventListener('pointerup', (e) => {
    const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    if (dist > 7) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(sceneRefs.clickableMeshes, false);
    if (!hits.length) return;
    const data = hits[0].object.userData;
    if (data?.clickType === 'islander') {
      handleIslanderClick(data.id);
    } else if (data?.clickType === 'road') {
      handleRoadClick(data.road);
    }
  });

  window.addEventListener('resize', () => {
    if (!renderer || !camera) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  webglReady = true;
  applyTheme3D();
  rebuildIslanders3D();
  startLoop();
}

function projectBubbles() {
  if (!webglReady || !camera) return;
  const viewW = window.innerWidth;
  const viewH = window.innerHeight;
  const isMobile = viewW <= 860;
  const rightSafe = isMobile ? 12 : 374;
  const topSafe = isMobile ? 116 : 124;
  const bottomSafe = isMobile ? 120 : 88;
  const tmp = new THREE.Vector3();

  for (const [id, item] of sceneRefs.islanderGroups.entries()) {
    const el = dom.bubbleLayer.querySelector(`[data-bubble="${id}"]`);
    if (!el) continue;
    item.headAnchor.getWorldPosition(tmp);
    tmp.project(camera);
    if (tmp.z > 1) {
      el.style.opacity = '0';
      continue;
    }
    const rawX = (tmp.x * 0.5 + 0.5) * viewW;
    const rawY = (-tmp.y * 0.5 + 0.5) * viewH;
    const halfW = (el.offsetWidth || 160) * 0.5;
    const clampedX = Math.max(halfW + 10, Math.min(viewW - rightSafe - halfW, rawX));
    const clampedY = Math.max(topSafe + (el.offsetHeight || 70), Math.min(viewH - bottomSafe, rawY));
    el.style.opacity = '1';
    el.style.transform = `translate(${Math.round(clampedX)}px, ${Math.round(clampedY)}px) translate(-50%, -100%)`;
  }
}

function animate(now) {
  rafId = requestAnimationFrame(animate);
  if (document.hidden) return;
  if (isSoftwareWebGL && now - lastFrameMs < 50) return;

  const dt = Math.min((now - (lastFrameMs || now)) / 1000, 0.05);
  lastFrameMs = now;
  elapsed += dt;

  // Smooth camera preset transition
  if (sceneRefs.camLerping && camera && controls) {
    const alpha = Math.min(1, dt * 4.5);
    camera.position.lerp(sceneRefs.camTargetPos, alpha);
    controls.target.lerp(sceneRefs.camLookAt, alpha);
    if (
      camera.position.distanceTo(sceneRefs.camTargetPos) < 0.05 &&
      controls.target.distanceTo(sceneRefs.camLookAt) < 0.05
    ) {
      sceneRefs.camLerping = false;
    }
  }

  if (controls) controls.update();

  // Gentle ocean foam & sailboat & palms & lighthouse
  if (sceneRefs.foamRing) {
    const s = 1 + Math.sin(elapsed * 1.4) * 0.018;
    sceneRefs.foamRing.scale.set(s, s, 1);
  }
  if (sceneRefs.sailboat) {
    sceneRefs.sailboat.position.y = -0.32 + Math.sin(elapsed * 1.6) * 0.06;
    sceneRefs.sailboat.rotation.z = Math.sin(elapsed * 1.2) * 0.06;
  }
  if (sceneRefs.lighthouseBeam) {
    sceneRefs.lighthouseBeam.rotation.y += dt * 0.55;
  }
  for (const p of sceneRefs.palms) {
    p.crown.rotation.z = Math.sin(elapsed * 1.3 + p.phase) * 0.05;
    p.crown.rotation.x = Math.cos(elapsed * 1.0 + p.phase) * 0.03;
  }

  // Islander idle breathing, bounce, and crest spin
  for (const item of sceneRefs.islanderGroups.values()) {
    item.bounce = Math.max(0, item.bounce - dt * 3.2);
    const hop = Math.sin(item.bounce * Math.PI) * 0.28;
    item.bodyGroup.position.y = 0.36 + hop + Math.sin(elapsed * 2.1 + item.phase) * 0.025;
    item.unknownOrb.rotation.y += dt * 1.5;
    item.crown.rotation.y += dt * 0.9;
    item.mask.rotation.y = Math.sin(elapsed * 1.8 + item.phase) * 0.22;
  }

  // Traveling energy pulses along 3D inference arcs
  for (const p of sceneRefs.arcPulses) {
    const u = (elapsed * 0.42 + p.offset) % 1;
    p.curve.getPoint(u, p.mesh.position);
  }

  // Treasure chest rise & lid open animation when solved
  if (sceneRefs.chestGroup) {
    const targetRise = sceneRefs.chestGroup.visible ? 1 : 0;
    sceneRefs.chestRiseProgress += (targetRise - sceneRefs.chestRiseProgress) * Math.min(1, dt * 4);
    sceneRefs.chestGroup.position.y = -0.75 + sceneRefs.chestRiseProgress * 0.78;
    if (sceneRefs.chestLid) {
      sceneRefs.chestLid.rotation.x = -sceneRefs.chestRiseProgress * 1.05;
    }
  }

  renderer.render(scene, camera);
  projectBubbles();
}

function startLoop() {
  if (rafId) cancelAnimationFrame(rafId);
  lastFrameMs = performance.now();
  rafId = requestAnimationFrame(animate);
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && webglReady) {
    lastFrameMs = performance.now();
  }
});

// ======================== Logic & Interaction Handlers ========================
function setStatus(msg, tone = '') {
  state.statusMsg = msg;
  state.statusTone = tone;
  dom.statusText.textContent = msg;
  dom.statusToast.classList.remove('is-good', 'is-warn');
  if (tone === 'good') dom.statusToast.classList.add('is-good');
  if (tone === 'warn') dom.statusToast.classList.add('is-warn');
}

function openCase(index, opts = {}) {
  state.mode = 'case';
  state.caseIndex = index;
  const c = CASES[index];
  state.assignment = createInitialAssignment(c.islanders);
  state.roadChoice = null;
  state.askedQuestion = null;
  state.magicAsked = false;
  state.caseSolved = false;
  state.showTruthTable = false;

  if (!opts.silent) {
    setStatus(c.tip[state.lang], '');
  }
  if (!opts.skipPersist) persistState();

  if (c.type === 'badge' && c.islanders.length === 3) {
    setCameraPreset([0.3, 6.8, 12.2], [0, 1.1, -0.3]);
  } else if (c.type === 'road' || c.type === 'guards') {
    setCameraPreset([0.0, 6.6, 12.4], [0, 1.3, -1.6]);
  } else {
    setCameraPreset([0.4, 6.1, 11.2], [0, 1.1, -0.2]);
  }

  window.cool?.stage?.(`case-${index + 1}`);
  rebuildIslanders3D();
  renderUI();
}

function openSandbox(opts = {}) {
  state.mode = 'sandbox';
  const islanders = getActiveIslanders();
  state.assignment = createInitialAssignment(islanders);
  state.caseSolved = false;
  state.showTruthTable = true;
  if (!opts.silent) setStatus(t('sandboxRule'), '');
  setCameraPreset([0.3, 6.6, 11.8], [0, 1.1, -0.3]);
  rebuildIslanders3D();
  renderUI();
}

function applyBadgeTribe(id, tribe, opts = {}) {
  const isBadgeMode = state.mode === 'sandbox' || CASES[state.caseIndex].type === 'badge';
  if (!isBadgeMode) return;
  state.assignment[id] = tribe;

  const item = sceneRefs.islanderGroups.get(id);
  if (item) item.bounce = 1;

  if (!opts.silent) {
    if (tribe === TRIBE.TRUTH) playTone('truth');
    else if (tribe === TRIBE.LIAR) playTone('liar');
    else playTone('pick');
  }

  const evalRes = getActiveEvaluation();
  if (evalRes.solved) {
    state.caseSolved = true;
    if (state.mode === 'case') {
      state.solvedCases.add(CASES[state.caseIndex].id);
      persistState();
    }
    setStatus(t('badgeSolved'), 'good');
    if (!opts.silent) playTone('win');
  } else {
    state.caseSolved = false;
    if (evalRes.ruleViolation) {
      setStatus(t('ruleViolation'), 'warn');
      if (!opts.silent) playTone('clash');
    } else if (evalRes.contradictionCount > 0) {
      setStatus(t('badgeClash'), 'warn');
      if (!opts.silent) playTone('clash');
    } else {
      setStatus(t('badgeNeedAll'), '');
    }
  }

  updateVisualInference3D();
  renderUI();
}

function handleIslanderClick(id) {
  const isBadgeMode = state.mode === 'sandbox' || CASES[state.caseIndex].type === 'badge';
  if (!isBadgeMode) return;
  const next = cycleTribe(state.assignment[id] || TRIBE.UNKNOWN);
  applyBadgeTribe(id, next);
}

function handleRoadClick(road) {
  if (state.mode !== 'case') return;
  const c = CASES[state.caseIndex];
  if (c.type === 'road') {
    state.roadChoice = road;
    const res = evaluateMoonGateChoice(road, c.moonOpen);
    state.caseSolved = res.solved;
    if (res.solved) {
      state.solvedCases.add(c.id);
      persistState();
      setStatus(t('moonRight'), 'good');
      playTone('win');
    } else {
      setStatus(t('moonWrong'), 'warn');
      playTone('clash');
    }
    updateVisualInference3D();
    renderUI();
  } else if (c.type === 'guards' && state.magicAsked) {
    state.roadChoice = road;
    const res = evaluateGuardFinalRoad(road, state.magicAsked);
    state.caseSolved = res.solved;
    if (res.solved) {
      state.solvedCases.add(c.id);
      persistState();
      setStatus(t('guardRightRoad'), 'good');
      playTone('win');
    } else {
      setStatus(t('guardWrongRoad'), 'warn');
      playTone('clash');
    }
    updateVisualInference3D();
    renderUI();
  }
}

function handleGuardQuestion(qIndex, opts = {}) {
  const c = CASES[3];
  const res = evaluateGuardQuestion(qIndex);
  if (!res) return;
  state.askedQuestion = qIndex;
  state.roadChoice = null;
  if (res.isMagic) {
    state.magicAsked = true;
    setStatus(c.questions[qIndex].result[state.lang], 'good');
    if (!opts.silent) playTone('truth');
  } else {
    state.magicAsked = false;
    setStatus(c.questions[qIndex].result[state.lang], 'warn');
    if (!opts.silent) playTone('clash');
  }
  updateVisualInference3D();
  renderUI();
}

// ======================== UI Rendering ========================
function tribeLabel(tribe) {
  if (tribe === TRIBE.TRUTH) return `👑 ${t('truth')}`;
  if (tribe === TRIBE.LIAR) return `🎭 ${t('liar')}`;
  return t('unknown');
}

function renderBubbles() {
  const islanders = getActiveIslanders();
  const isBadgeMode = state.mode === 'sandbox' || CASES[state.caseIndex].type === 'badge';
  const evalRes = isBadgeMode ? getActiveEvaluation() : null;
  const checkMap = evalRes ? new Map(evalRes.checks.map((c) => [c.id, c])) : null;

  dom.bubbleLayer.innerHTML = islanders
    .map((p) => {
      const tribe = isBadgeMode
        ? state.assignment[p.id] || TRIBE.UNKNOWN
        : p.fixedTribe || (state.caseSolved ? (p.id === 'guardA' ? TRIBE.TRUTH : TRIBE.LIAR) : TRIBE.UNKNOWN);
      const chk = checkMap?.get(p.id);
      const bubbleCls =
        chk?.status === 'consistent'
          ? 'speech-bubble speech-bubble--consistent'
          : chk?.status === 'contradiction'
            ? 'speech-bubble speech-bubble--contradiction'
            : 'speech-bubble';
      const badgeCls =
        tribe === TRIBE.TRUTH
          ? 'speech-bubble__badge speech-bubble__badge--truth'
          : tribe === TRIBE.LIAR
            ? 'speech-bubble__badge speech-bubble__badge--liar'
            : 'speech-bubble__badge';

      let verdictHtml = '';
      if (chk?.status === 'consistent') {
        verdictHtml = `<div class="speech-bubble__verdict speech-bubble__verdict--good">${t('consistent')}</div>`;
      } else if (chk?.status === 'contradiction') {
        verdictHtml = `<div class="speech-bubble__verdict speech-bubble__verdict--warn">${t('contradiction')}</div>`;
      }

      return `<div class="${bubbleCls}" data-bubble="${p.id}" role="button" tabindex="0">
        <div class="speech-bubble__head">
          <span class="speech-bubble__name"><i class="islander-dot" style="background:${p.color}"></i>${p.name[state.lang]}</span>
          <span class="${badgeCls}">${tribeLabel(tribe)}</span>
        </div>
        <p class="speech-bubble__quote">${p.quote[state.lang]}</p>
        ${verdictHtml}
      </div>`;
    })
    .join('');

  dom.bubbleLayer.querySelectorAll('[data-bubble]').forEach((el) => {
    el.addEventListener('click', () => handleIslanderClick(el.dataset.bubble));
  });

  projectBubbles();
}

function renderTruthTableHtml(islanders, rule) {
  const tt = buildTruthTable(islanders, rule);
  const toggleLabel = state.showTruthTable ? t('ttToggleHide') : t('ttToggleShow');
  let tableHtml = '';

  if (state.showTruthTable) {
    const heads = islanders.map((p) => `<th>${p.name[state.lang]}</th>`).join('');
    const rows = tt.rows
      .map((row, idx) => {
        const isCurrent = islanders.every((p) => state.assignment[p.id] === row.assignment[p.id]);
        const rowCls = `tt-row ${row.valid ? 'tt-row--valid' : 'tt-row--invalid'} ${isCurrent ? 'is-current' : ''}`;
        const cells = islanders
          .map((p) => `<td>${row.assignment[p.id] === TRIBE.TRUTH ? '👑' : '🎭'}</td>`)
          .join('');
        const resTxt = row.valid
          ? t('ttValid')
          : row.ruleViolation
            ? t('ttRule')
            : t('ttClash');
        return `<tr class="${rowCls}" data-tt-row="${idx}">${cells}<td>${resTxt}</td></tr>`;
      })
      .join('');
    tableHtml = `<table class="tt-table"><thead><tr>${heads}<th>${t('ttColResult')}</th></tr></thead><tbody>${rows}</tbody></table>`;
  }

  return `<div class="tt-box">
    <button class="tt-toggle" id="ttToggleBtn" type="button">
      <span>📊 ${toggleLabel} (${tt.rows.length})</span>
      <span>${state.showTruthTable ? '▴' : '▾'}</span>
    </button>
    ${tableHtml}
  </div>`;
}

function renderWorkspace() {
  const islanders = getActiveIslanders();
  const isSandbox = state.mode === 'sandbox';
  const activeCase = isSandbox ? null : CASES[state.caseIndex];

  if (isSandbox || activeCase.type === 'badge') {
    const rule = getActiveRule();
    const evalRes = getActiveEvaluation();
    const checkMap = new Map(evalRes.checks.map((c) => [c.id, c]));
    let topHtml = '';

    if (isSandbox) {
      const tt = buildTruthTable(islanders, {});
      const vCls =
        tt.verdict === 'unique'
          ? 'verdict-pill verdict-pill--unique'
          : tt.verdict === 'paradox'
            ? 'verdict-pill verdict-pill--paradox'
            : 'verdict-pill verdict-pill--multiple';
      const vTxt =
        tt.verdict === 'unique'
          ? t('verdictUnique')
          : tt.verdict === 'paradox'
            ? t('verdictParadox')
            : t('verdictMultiple')(tt.solutions.length);

      topHtml = `<div class="sandbox-bar">
        <div class="sandbox-count">
          <span>${t('sandboxCount')}:</span>
          <button class="tribe-btn ${state.sandboxCount === 2 ? 'is-truth' : ''}" data-sb-count="2" type="button">2</button>
          <button class="tribe-btn ${state.sandboxCount === 3 ? 'is-truth' : ''}" data-sb-count="3" type="button">3</button>
        </div>
        <span class="${vCls}" id="sandboxVerdict">${vTxt}</span>
      </div>`;
    }

    const cardsHtml = islanders
      .map((p, idx) => {
        const tribe = state.assignment[p.id] || TRIBE.UNKNOWN;
        const chk = checkMap.get(p.id);
        const cardCls =
          chk?.status === 'consistent'
            ? 'islander-card islander-card--consistent'
            : chk?.status === 'contradiction'
              ? 'islander-card islander-card--contradiction'
              : 'islander-card';
        const statusCls =
          chk?.status === 'consistent'
            ? 'islander-card__status islander-card__status--good'
            : chk?.status === 'contradiction'
              ? 'islander-card__status islander-card__status--warn'
              : 'islander-card__status';
        const statusTxt =
          chk?.status === 'consistent'
            ? t('consistent')
            : chk?.status === 'contradiction'
              ? t('contradiction')
              : t('incomplete');

        const selectHtml = isSandbox
          ? `<select class="template-select" data-sb-tpl="${idx}" aria-label="${p.name[state.lang]}">
              ${SANDBOX_TEMPLATES.map(
                (tpl) => `<option value="${tpl.id}" ${state.sandboxTemplates[idx] === tpl.id ? 'selected' : ''}>${tpl.label[state.lang]}</option>`,
              ).join('')}
            </select>`
          : '';

        return `<div class="${cardCls}">
          <div class="islander-card__top">
            <span class="islander-card__who"><i class="islander-dot" style="background:${p.color}"></i>${p.name[state.lang]}</span>
            <span class="${statusCls}">${statusTxt}</span>
          </div>
          <p class="islander-card__quote">${p.quote[state.lang]}</p>
          ${selectHtml}
          <div class="tribe-group">
            <button class="tribe-btn ${tribe === TRIBE.TRUTH ? 'is-truth' : ''}" type="button" data-assign-id="${p.id}" data-assign-tribe="truth">👑 ${t('truth')}</button>
            <button class="tribe-btn ${tribe === TRIBE.LIAR ? 'is-liar' : ''}" type="button" data-assign-id="${p.id}" data-assign-tribe="liar">🎭 ${t('liar')}</button>
          </div>
        </div>`;
      })
      .join('');

    dom.workspace.innerHTML = topHtml + cardsHtml + renderTruthTableHtml(islanders, rule);

    dom.workspace.querySelectorAll('[data-assign-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyBadgeTribe(btn.dataset.assignId, btn.dataset.assignTribe);
      });
    });

    dom.workspace.querySelectorAll('[data-sb-count]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.sandboxCount = Number(btn.dataset.sbCount);
        state.assignment = createInitialAssignment(getActiveIslanders());
        rebuildIslanders3D();
        renderUI();
      });
    });

    dom.workspace.querySelectorAll('[data-sb-tpl]').forEach((sel) => {
      sel.addEventListener('change', () => {
        state.sandboxTemplates[Number(sel.dataset.sbTpl)] = sel.value;
        updateVisualInference3D();
        renderUI();
      });
    });

    const ttBtn = $('#ttToggleBtn');
    if (ttBtn) {
      ttBtn.addEventListener('click', () => {
        state.showTruthTable = !state.showTruthTable;
        renderWorkspace();
      });
    }

    const tt = buildTruthTable(islanders, rule);
    dom.workspace.querySelectorAll('[data-tt-row]').forEach((tr) => {
      tr.addEventListener('click', () => {
        const row = tt.rows[Number(tr.dataset.ttRow)];
        if (!row) return;
        for (const [k, v] of Object.entries(row.assignment)) {
          state.assignment[k] = v;
        }
        applyBadgeTribe(islanders[0].id, state.assignment[islanders[0].id]);
      });
    });
    return;
  }

  // Case 2: Moon Gate
  if (activeCase.type === 'road') {
    const leftCls = state.roadChoice === 'left' ? 'choice-btn choice-btn--center is-good' : 'choice-btn choice-btn--center';
    const rightCls = state.roadChoice === 'right' ? 'choice-btn choice-btn--center is-warn' : 'choice-btn choice-btn--center';
    dom.workspace.innerHTML = `
      <div class="islander-card islander-card--consistent">
        <div class="islander-card__top">
          <span class="islander-card__who"><i class="islander-dot" style="background:#ef5b4c"></i>${islanders[0].name[state.lang]}</span>
          <span class="islander-card__status islander-card__status--good">👑 ${t('truth')}</span>
        </div>
        <p class="islander-card__quote">${islanders[0].quote[state.lang]}</p>
      </div>
      <div class="islander-card">
        <div class="islander-card__top">
          <span class="islander-card__who"><i class="islander-dot" style="background:#2563eb"></i>${islanders[1].name[state.lang]}</span>
          <span class="islander-card__status">🎭 ${t('liar')}</span>
        </div>
        <p class="islander-card__quote">${islanders[1].quote[state.lang]}</p>
      </div>
      <p class="islander-card__quote"><strong>${t('moonPrompt')}</strong></p>
      <div class="choice-grid">
        <button class="${leftCls}" type="button" data-road="left">${t('leftRoad')}</button>
        <button class="${rightCls}" type="button" data-road="right">${t('rightRoad')}</button>
      </div>`;
    dom.workspace.querySelectorAll('[data-road]').forEach((btn) => {
      btn.addEventListener('click', () => handleRoadClick(btn.dataset.road));
    });
    return;
  }

  // Case 3: Two Guards
  if (activeCase.type === 'guards') {
    const qHtml = activeCase.questions
      .map((q, idx) => {
        const cls =
          state.askedQuestion === idx
            ? q.isMagic
              ? 'choice-btn is-good'
              : 'choice-btn is-warn'
            : 'choice-btn';
        return `<button class="${cls}" type="button" data-guard-q="${idx}">${q.text[state.lang]}</button>`;
      })
      .join('');

    const roadHtml = state.magicAsked
      ? `<p class="islander-card__quote"><strong>${t('guardAfterMagic')}</strong></p>
        <div class="choice-grid">
          <button class="choice-btn choice-btn--center ${state.roadChoice === 'left' ? 'is-good' : ''}" type="button" data-guard-road="left">${t('leftRoad')}</button>
          <button class="choice-btn choice-btn--center ${state.roadChoice === 'right' ? 'is-warn' : ''}" type="button" data-guard-road="right">${t('rightRoad')}</button>
        </div>`
      : '';

    dom.workspace.innerHTML = `
      <p class="islander-card__quote"><strong>${t('guardPrompt')}</strong></p>
      <div class="choice-stack">${qHtml}</div>
      ${roadHtml}`;

    dom.workspace.querySelectorAll('[data-guard-q]').forEach((btn) => {
      btn.addEventListener('click', () => handleGuardQuestion(Number(btn.dataset.guardQ)));
    });
    dom.workspace.querySelectorAll('[data-guard-road]').forEach((btn) => {
      btn.addEventListener('click', () => handleRoadClick(btn.dataset.guardRoad));
    });
  }
}

function renderUI() {
  // Static data-t text
  document.title = t('doc');
  document.querySelectorAll('[data-t]').forEach((el) => {
    const key = el.dataset.t;
    if (key === 'demoStart') {
      el.textContent = state.demoActive ? t('demoStop') : t('demoStart');
    } else if (typeof I18N[state.lang][key] === 'string') {
      el.textContent = I18N[state.lang][key];
    }
  });

  dom.langBtn.textContent = state.lang === 'zh' ? 'EN' : '中';
  dom.themeBtn.textContent = state.theme === 'light' ? '🌙' : '☀️';
  dom.soundBtn.textContent = state.muted ? '🔇' : '🔊';
  dom.soundBtn.setAttribute('aria-pressed', String(!state.muted));
  dom.demoBtn.classList.toggle('is-active', state.demoActive);

  // Tabs
  const caseTabHtml = CASES.map((c, idx) => {
    const active = state.mode === 'case' && state.caseIndex === idx;
    const solved = state.solvedCases.has(c.id);
    return `<button class="case-tab ${active ? 'is-active' : ''} ${solved ? 'is-solved' : ''}" type="button" data-case-tab="${idx}">
      <span class="case-tab__num">${solved ? '✓' : `0${idx + 1}`}</span>
      <span>${c.label[state.lang]}</span>
    </button>`;
  }).join('');
  const sbActive = state.mode === 'sandbox';
  dom.caseTabs.innerHTML =
    caseTabHtml +
    `<button class="case-tab ${sbActive ? 'is-active' : ''}" type="button" data-case-tab="sandbox">
      <span class="case-tab__num">✦</span>
      <span>${t('sandboxTab')}</span>
    </button>`;

  dom.caseTabs.querySelectorAll('[data-case-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.caseTab;
      if (val === 'sandbox') openSandbox();
      else openCase(Number(val));
    });
  });

  // Headers, rules, HUD
  if (state.mode === 'sandbox') {
    dom.missionTitle.textContent = t('sandboxMission');
    dom.ruleBanner.textContent = t('sandboxRule');
    dom.formulaBox.textContent = t('sandboxFormula');
    dom.hudCase.textContent = t('sandboxChapter');
    dom.nextCaseBtn.hidden = true;
  } else {
    const c = CASES[state.caseIndex];
    dom.missionTitle.textContent = c.mission[state.lang];
    dom.ruleBanner.textContent = c.ruleText[state.lang];
    dom.formulaBox.textContent = c.keyFormula[state.lang];
    dom.hudCase.textContent = c.chapter[state.lang];
    dom.nextCaseBtn.hidden = !state.caseSolved;
  }

  dom.hudProgress.textContent = `${state.solvedCases.size} / ${CASES.length}`;

  // HUD Logic status
  dom.hudLogic.classList.remove('hud__val--good', 'hud__val--warn');
  if (state.mode === 'sandbox' || CASES[state.caseIndex].type === 'badge') {
    const ev = getActiveEvaluation();
    if (ev.solved) {
      dom.hudLogic.textContent = t('hudSolved');
      dom.hudLogic.classList.add('hud__val--good');
    } else if (ev.ruleViolation) {
      dom.hudLogic.textContent = t('hudRuleErr');
      dom.hudLogic.classList.add('hud__val--warn');
    } else if (ev.contradictionCount > 0) {
      dom.hudLogic.textContent = t('hudClash')(ev.contradictionCount);
      dom.hudLogic.classList.add('hud__val--warn');
    } else {
      dom.hudLogic.textContent = t('hudWaiting');
    }
  } else if (CASES[state.caseIndex].type === 'road') {
    dom.hudLogic.textContent = state.caseSolved ? t('hudSolved') : t('hudPickRoad');
    if (state.caseSolved) dom.hudLogic.classList.add('hud__val--good');
  } else {
    dom.hudLogic.textContent = state.caseSolved
      ? t('hudSolved')
      : state.magicAsked
        ? t('hudWalkRoad')
        : t('hudAskGuard');
    if (state.caseSolved) dom.hudLogic.classList.add('hud__val--good');
  }

  renderWorkspace();
  renderBubbles();
}

// ======================== 5-Step Guided Demo ========================
let demoTimer = 0;

function clearDemoTimer() {
  if (demoTimer) {
    clearTimeout(demoTimer);
    demoTimer = 0;
  }
}

function scheduleDemoAutoAdvance() {
  clearDemoTimer();
  if (!state.demoActive || state.demoManualPaused) return;
  // Schedule only after two rAF paints for reliable visual/E2E readiness
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (!state.demoActive || state.demoManualPaused) return;
      demoTimer = window.setTimeout(() => {
        if (!state.demoActive || state.demoManualPaused) return;
        if (state.demoStep < 4) {
          applyDemoStep(state.demoStep + 1, false);
        } else {
          stopDemo();
        }
      }, 7500);
    });
  });
}

function applyDemoStep(stepIdx, isManual) {
  state.demoStep = stepIdx;
  if (isManual) state.demoManualPaused = true;

  if (stepIdx === 0) {
    openCase(0, { silent: true, skipPersist: true });
    setCameraPreset([0.8, 6.4, 11.8], [0, 1.1, -0.3]);
  } else if (stepIdx === 1) {
    openCase(0, { silent: true, skipPersist: true });
    state.assignment = { mia: TRIBE.LIAR, noah: TRIBE.TRUTH };
    setStatus(t('badgeClash'), 'warn');
    updateVisualInference3D();
    renderUI();
    setCameraPreset([-1.2, 5.6, 10.4], [0, 1.3, 0.2]);
  } else if (stepIdx === 2) {
    openCase(0, { silent: true, skipPersist: true });
    state.assignment = { mia: TRIBE.TRUTH, noah: TRIBE.LIAR };
    state.showTruthTable = true;
    state.caseSolved = true;
    setStatus(t('badgeSolved'), 'good');
    updateVisualInference3D();
    renderUI();
    setCameraPreset([1.0, 5.8, 10.6], [0, 1.3, 0.2]);
  } else if (stepIdx === 3) {
    openCase(2, { silent: true, skipPersist: true });
    setCameraPreset([0.0, 6.8, 12.6], [0, 1.4, -2.0]);
  } else if (stepIdx === 4) {
    openCase(3, { silent: true, skipPersist: true });
    handleGuardQuestion(2, { silent: true });
    setCameraPreset([0.4, 6.9, 12.8], [0, 1.4, -1.8]);
  }

  renderDemoCard();
  scheduleDemoAutoAdvance();
}

function renderDemoCard() {
  if (!state.demoActive) {
    dom.demoCard.hidden = true;
    return;
  }
  const steps = t('demoSteps');
  const s = steps[state.demoStep];
  dom.demoCard.hidden = false;
  dom.demoBadge.textContent = `${state.demoStep + 1} / ${steps.length}`;
  dom.demoTitle.textContent = s.title;
  dom.demoWhatText.textContent = s.what;
  dom.demoHowText.textContent = s.how;
  dom.demoPrevBtn.disabled = state.demoStep === 0;
  dom.demoNextBtn.querySelector('span').textContent =
    state.demoStep === steps.length - 1 ? t('demoFinish') : t('demoNext');

  const bars = dom.demoProgress.querySelectorAll('i');
  bars.forEach((bar, i) => {
    bar.classList.toggle('is-done', i < state.demoStep);
    bar.classList.toggle('is-active', i === state.demoStep);
  });
}

function startDemo() {
  if (state.demoActive) {
    stopDemo();
    return;
  }
  // Auto-close mobile drawer
  dom.panel.classList.remove('is-open');
  dom.panelToggleBtn.setAttribute('aria-expanded', 'false');

  // Snapshot state so demo never pollutes progress or localStorage
  state.demoSnapshot = {
    mode: state.mode,
    caseIndex: state.caseIndex,
    assignment: { ...state.assignment },
    showTruthTable: state.showTruthTable,
    roadChoice: state.roadChoice,
    askedQuestion: state.askedQuestion,
    magicAsked: state.magicAsked,
    caseSolved: state.caseSolved,
    solvedCases: new Set(state.solvedCases),
    statusMsg: state.statusMsg,
    statusTone: state.statusTone,
  };

  state.demoActive = true;
  state.demoManualPaused = false;
  applyDemoStep(0, false);
}

function stopDemo() {
  if (!state.demoActive) return;
  clearDemoTimer();
  state.demoActive = false;
  state.demoManualPaused = false;
  dom.demoCard.hidden = true;

  const snap = state.demoSnapshot;
  state.demoSnapshot = null;
  if (snap) {
    state.mode = snap.mode;
    state.caseIndex = snap.caseIndex;
    state.assignment = { ...snap.assignment };
    state.showTruthTable = snap.showTruthTable;
    state.roadChoice = snap.roadChoice;
    state.askedQuestion = snap.askedQuestion;
    state.magicAsked = snap.magicAsked;
    state.caseSolved = snap.caseSolved;
    state.solvedCases = new Set(snap.solvedCases);
    setStatus(snap.statusMsg, snap.statusTone);
    rebuildIslanders3D();
    renderUI();
  }
}

// ======================== Event Bindings ========================
dom.demoBtn.addEventListener('click', startDemo);
dom.demoCloseBtn.addEventListener('click', stopDemo);
dom.demoPrevBtn.addEventListener('click', () => {
  if (state.demoStep > 0) applyDemoStep(state.demoStep - 1, true);
});
dom.demoNextBtn.addEventListener('click', () => {
  if (state.demoStep < 4) applyDemoStep(state.demoStep + 1, true);
  else stopDemo();
});

dom.soundBtn.addEventListener('click', () => {
  state.muted = !state.muted;
  try {
    localStorage.setItem(MUTE_KEY, String(state.muted));
  } catch { /* ignore */ }
  renderUI();
  if (!state.muted) playTone('pick');
});

dom.themeBtn.addEventListener('click', () => {
  const next = state.theme === 'light' ? 'dark' : 'light';
  if (window.cool?.preferences?.setTheme) {
    window.cool.preferences.setTheme(next);
  } else {
    state.theme = next;
    document.documentElement.dataset.theme = next;
    applyTheme3D();
    renderUI();
  }
});

dom.langBtn.addEventListener('click', () => {
  const next = state.lang === 'zh' ? 'en' : 'zh';
  if (window.cool?.preferences?.setLang) {
    window.cool.preferences.setLang(next);
  } else {
    state.lang = next;
    document.documentElement.lang = next === 'zh' ? 'zh-CN' : 'en';
    renderUI();
    renderDemoCard();
  }
});

dom.panelToggleBtn.addEventListener('click', () => {
  const open = !dom.panel.classList.contains('is-open');
  dom.panel.classList.toggle('is-open', open);
  dom.panelToggleBtn.setAttribute('aria-expanded', String(open));
});

dom.panelCloseBtn.addEventListener('click', () => {
  dom.panel.classList.remove('is-open');
  dom.panelToggleBtn.setAttribute('aria-expanded', 'false');
});

dom.hintBtn.addEventListener('click', () => {
  playTone('pick');
  if (state.mode === 'sandbox') {
    setStatus(t('sandboxHint'), '');
  } else {
    setStatus(CASES[state.caseIndex].hint[state.lang], '');
  }
});

dom.resetBtn.addEventListener('click', () => {
  playTone('pick');
  if (state.mode === 'sandbox') openSandbox();
  else openCase(state.caseIndex);
});

dom.nextCaseBtn.addEventListener('click', () => {
  playTone('pick');
  const nextIdx = (state.caseIndex + 1) % CASES.length;
  openCase(nextIdx);
});

// ======================== Boot ========================
loadSavedState();

if (window.cool?.bindI18n) {
  window.cool.bindI18n(I18N, {
    onChange(ctx) {
      state.lang = ctx.lang === 'en' ? 'en' : 'zh';
      state.theme = ctx.theme === 'dark' ? 'dark' : 'light';
      document.documentElement.dataset.theme = state.theme;
      document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
      applyTheme3D();
      renderUI();
      if (state.demoActive) renderDemoCard();
    },
  });
}

initThree();
openCase(state.caseIndex, { skipPersist: true });
