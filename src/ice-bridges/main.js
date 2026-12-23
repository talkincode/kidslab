import {
  BRIDGE_MAP,
  BRIDGE_SLOTS,
  DEFAULT_STATE,
  EIGHTH_BRIDGES,
  LEVELS,
  NODES,
  NODE_MAP,
  computeGameStatus,
  createSnapshot,
  crossBridge,
  findEulerianPath,
  normalizeState,
  resetRun,
  selectLevel,
  toggleEngineerBridge,
  undoMove,
} from './model.mjs';
import { createIceBridgesScene } from './scene3d.js';

const STORAGE_KEY = 'kidslab.ice-bridges.v2';
const DEMO_STEP_MS = 7500;

const I18N = {
  zh: {
    back: '返回平台',
    title: '七桥滑冰',
    nogl: '当前环境不支持 WebGL 3D 渲染，仍可使用右侧控制面板体验欧拉图论与七桥一笔画验算。',
    demoStart: '完整演示',
    demoStop: '退出演示',
    controls: '图论面板',
    hudVerdict: '欧拉判定',
    hudBridges: '已过桥梁',
    hudOdd: '奇度顶点',
    hudPos: '当前陆地',
    tagWhat: '这是什么',
    tagPlay: '怎么玩',
    demoPrev: '← 上一步',
    demoNext: '下一步 →',
    demoFinish: '开始探索 ✓',
    demoAutoHint: '自动演示中 · 拖拽或点击即接管',
    demoPausedHint: '已暂停自动推进 · 点下一步继续',
    viewOverview: '小镇全景',
    viewTopdown: '图论俯视',
    viewSkater: '桥面跟拍',
    viewIsland: '中心岛低角',
    secLevel: '❄️ 图论关卡与改造',
    lvClassic: '经典七桥',
    lvClassicSub: '4 奇点 · 无解',
    lvEighth: '新建第 8 桥',
    lvEighthSub: '2 奇点 · 通路',
    lvCircuit: '完美欧拉回路',
    lvCircuitSub: '0 奇点 · 闭环',
    lvEngineer: '桥梁工程师',
    lvEngineerSub: '自由增删桥梁',
    secSkate: '⛸️ 滑行与下一步桥梁',
    click3dHint: '可直接点击 3D 场景中的金色发光拱桥，或点下方按钮滑过：',
    btnUndo: '↩ 撤销一步',
    btnReset: '🔄 重新开始',
    btnAutoSolve: '✨ 自动演示欧拉路径',
    btnAutoPlaying: '⏹ 停止自动滑行',
    startLabel: '更换出发陆地：',
    nodeN: '北岸',
    nodeC: '中心岛',
    nodeS: '南岸',
    nodeE: '东岛',
    secEngineer: '🛠️ 桥梁工程师 · 建造 / 拆除',
    engineerHint: '点击任意桥位建造或拆除 3D 拱桥，观察奇点数如何跳变：',
    toggleXray: '🔎 欧拉图论透视（顶点与边）',
    toggleXrayDesc: '在 3D 小镇上空叠加发光顶点圆盘、度数徽章与边弧线',
    secDiag: '🔬 欧拉定理诊断',
    secLogs: '📒 图论探索记录',
    btnSaveLog: '+ 记录快照',
    logEmpty: '还没有记录，滑行或改桥后点击右上角“+ 记录快照”。',
  },
  en: {
    back: 'Platform',
    title: 'Seven Bridges on Ice',
    nogl: 'WebGL 3D is unavailable here; you can still explore Euler graph theory using the panel.',
    demoStart: 'Guided Demo',
    demoStop: 'Exit Demo',
    controls: 'Graph Panel',
    hudVerdict: 'Euler Verdict',
    hudBridges: 'Bridges',
    hudOdd: 'Odd Vertices',
    hudPos: 'Skater At',
    tagWhat: 'What is this',
    tagPlay: 'How to play',
    demoPrev: '← Prev',
    demoNext: 'Next →',
    demoFinish: 'Explore ✓',
    demoAutoHint: 'Auto-playing · Interact to take over',
    demoPausedHint: 'Paused · Click Next to continue',
    viewOverview: 'Town View',
    viewTopdown: 'Graph Top',
    viewSkater: 'Skater Cam',
    viewIsland: 'Island Low',
    secLevel: '❄️ Graph Levels & Builder',
    lvClassic: 'Classic 7 Bridges',
    lvClassicSub: '4 odd · impossible',
    lvEighth: 'Build 8th Bridge',
    lvEighthSub: '2 odd · Euler trail',
    lvCircuit: 'Euler Circuit',
    lvCircuitSub: '0 odd · closed loop',
    lvEngineer: 'Bridge Engineer',
    lvEngineerSub: 'Add/remove bridges',
    secSkate: '⛸️ Skate & Next Bridges',
    click3dHint: 'Click any glowing golden 3D arch bridge, or pick a button below:',
    btnUndo: '↩ Undo',
    btnReset: '🔄 Restart',
    btnAutoSolve: '✨ Auto-Play Euler Path',
    btnAutoPlaying: '⏹ Stop Auto-Skate',
    startLabel: 'Change Starting Land:',
    nodeN: 'North',
    nodeC: 'Center',
    nodeS: 'South',
    nodeE: 'East',
    secEngineer: '🛠️ Bridge Engineer · Build / Remove',
    engineerHint: 'Toggle any bridge slot to rebuild or demolish it and watch odd vertices change:',
    toggleXray: '🔎 Euler Graph X-Ray (Vertices & Edges)',
    toggleXrayDesc: 'Overlay glowing vertex discs, odd/even degree badges, and edge arcs above the town',
    secDiag: '🔬 Euler Theorem Diagnosis',
    secLogs: '📒 Graph Lab Notes',
    btnSaveLog: '+ Save Snapshot',
    logEmpty: 'No snapshots yet. Skate or edit bridges and click "+ Save Snapshot".',
  },
};

const DEMO_STEPS = [
  {
    view: 'overview',
    setup: () => ({
      level: 'classic',
      activeBridges: [...LEVELS.classic.bridges],
      startNode: 'C',
      crossedBridges: [],
      graphXray: false,
    }),
    title: { zh: '1. 1736 哥尼斯堡冬日七桥谜题', en: '1. The 1736 Königsberg Seven-Bridge Puzzle' },
    what: {
      zh: '冰封的普列戈利亚河把小镇分成北岸、南岸、中心岛、东岛 4 块陆地，由 7 座石拱桥与木拱桥相连。',
      en: 'The frozen Pregel River divides Königsberg into 4 landmasses connected by 7 arch bridges.',
    },
    play: {
      zh: '规则很简单：每座桥只能滑一次，能否一笔画走完所有 7 座桥？先看看滑冰小人怎么尝试！',
      en: 'Rule: cross each bridge exactly once. Can you skate all 7 bridges in one stroke? Watch what happens!',
    },
  },
  {
    view: 'skater',
    setup: () => ({
      level: 'classic',
      activeBridges: [...LEVELS.classic.bridges],
      startNode: 'C',
      crossedBridges: ['b1', 'b2', 'b3', 'b4', 'b5', 'b6'],
      graphXray: false,
    }),
    title: { zh: '2. 亲自滑滑看：为什么总会卡在 6 / 7？', en: '2. Why Do You Always Get Stuck at 6 / 7?' },
    what: {
      zh: '滑冰小人已经滑过 6 座冰蓝锁定的桥，但停在北岸后四面无桥可走，只剩 7 号孤桥够不着！',
      en: 'After crossing 6 bridges, the skater is trapped on the North Bank with Bridge #7 unreachable!',
    },
    play: {
      zh: '无论换哪块陆地出发，七桥都一定会剩桥卡住——这并非运气不好，而是有严格的数学原因。',
      en: 'No matter where you start, you always get stuck. It is not bad luck—it is pure mathematics.',
    },
  },
  {
    view: 'topdown',
    setup: () => ({
      level: 'classic',
      activeBridges: [...LEVELS.classic.bridges],
      startNode: 'C',
      crossedBridges: [],
      graphXray: true,
    }),
    title: { zh: '3. 欧拉图论透视：揭开“奇度顶点”的秘密', en: '3. Graph X-Ray: The Secret of Odd Vertices' },
    what: {
      zh: '欧拉把陆地抽象为“顶点”、桥抽象为“边”。看空中 4 个橙色奇点（度数 3、3、5、3）！每次“进岛+出岛”消耗 2 座桥，因此中间陆地必须是偶数度。',
      en: 'Euler abstracted lands as vertices and bridges as edges. Entering + leaving uses 2 bridges, so middle vertices must have even degree—yet all 4 here are odd (3, 3, 5, 3)!',
    },
    play: {
      zh: '一条路线最多只有 1 个起点和 1 个终点可以是奇点，所以超过 2 个奇点必然无解！',
      en: 'A path has at most 2 endpoints, so more than 2 odd vertices makes one-stroke skating impossible!',
    },
  },
  {
    view: 'overview',
    setup: () => {
      const sol = findEulerianPath(EIGHTH_BRIDGES, 'S');
      return {
        level: 'eighth-bridge',
        activeBridges: [...EIGHTH_BRIDGES],
        startNode: sol.startNode || 'S',
        crossedBridges: sol.bridgeOrder,
        graphXray: true,
      };
    },
    title: { zh: '4. 新建第 8 座桥：奇点减到 2 个，一笔画通关！', en: '4. Build Bridge #8: Down to 2 Odd Vertices!' },
    what: {
      zh: '在北岸与中心岛间新建 8 号桥后，两者度数变成 4 和 6（翡翠绿偶点），全场只剩南岸和东岛 2 个奇点！',
      en: 'Adding Bridge #8 makes North (4) and Center (6) even (green), leaving only 2 odd vertices (South & East)!',
    },
    play: {
      zh: '只要从其中一个奇点出发，就能在另一个奇点结束，一笔画优雅滑完全部 8 座桥（欧拉通路）！',
      en: 'Start at one odd vertex and finish at the other to skate all 8 bridges in one stroke (Euler trail)!',
    },
  },
  {
    view: 'overview',
    setup: () => ({
      level: 'euler-circuit',
      activeBridges: [...LEVELS['euler-circuit'].bridges],
      startNode: 'C',
      crossedBridges: [],
      graphXray: true,
    }),
    title: { zh: '5. 完美欧拉回路与桥梁工程师交给你！', en: '5. Perfect Euler Circuit & Bridge Engineer!' },
    what: {
      zh: '当 4 块陆地全是偶数度（0 个奇点）时，从任意陆地出发都能滑完所有桥并回到起点（欧拉回路）。',
      en: 'When all 4 landmasses have even degree (0 odd vertices), you can start anywhere and loop back home!',
    },
    play: {
      zh: '直接点击 3D 金色拱桥开滑，或切到“桥梁工程师”自由修桥拆桥、点“✨ 自动演示欧拉路径”看小人一气呵成！',
      en: 'Click golden 3D bridges to skate, or switch to Bridge Engineer to build/demolish bridges & auto-play!',
    },
  },
];

// Web Audio procedural winter sounds (muted by default)
let audioCtx = null;
let soundEnabled = false;

function playTone(type) {
  if (!soundEnabled) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    if (type === 'skate') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.14);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.22);
    } else if (type === 'win') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.1);
      osc.frequency.setValueAtTime(783.99, now + 0.2);
      osc.frequency.setValueAtTime(1046.5, now + 0.3);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.start(now);
      osc.stop(now + 0.58);
    } else if (type === 'stuck') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.22);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.26);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.12);
    }
  } catch { /* ignore */ }
}

const els = {
  scene: document.getElementById('iceScene'),
  nogl: document.getElementById('nogl'),
  demoBtn: document.getElementById('demoBtn'),
  soundBtn: document.getElementById('soundBtn'),
  themeBtn: document.getElementById('themeBtn'),
  langBtn: document.getElementById('langBtn'),
  panelToggleBtn: document.getElementById('panelToggleBtn'),
  controlPanel: document.getElementById('controlPanel'),
  hudVerdictChip: document.getElementById('hudVerdictChip'),
  hudVerdict: document.getElementById('hudVerdict'),
  hudBridges: document.getElementById('hudBridges'),
  hudOdd: document.getElementById('hudOdd'),
  hudPos: document.getElementById('hudPos'),
  demoCard: document.getElementById('demoCard'),
  demoBadge: document.getElementById('demoBadge'),
  demoBar: document.getElementById('demoBar'),
  demoTitle: document.getElementById('demoTitle'),
  demoWhat: document.getElementById('demoWhat'),
  demoPlay: document.getElementById('demoPlay'),
  demoHint: document.getElementById('demoHint'),
  demoPrevBtn: document.getElementById('demoPrevBtn'),
  demoNextBtn: document.getElementById('demoNextBtn'),
  demoCloseBtn: document.getElementById('demoCloseBtn'),
  levelSub: document.getElementById('levelSub'),
  phaseTag: document.getElementById('phaseTag'),
  nextMovesList: document.getElementById('nextMovesList'),
  undoBtn: document.getElementById('undoBtn'),
  resetBtn: document.getElementById('resetBtn'),
  autoSolveBtn: document.getElementById('autoSolveBtn'),
  engineerCard: document.getElementById('engineerCard'),
  engineerCount: document.getElementById('engineerCount'),
  engineerGrid: document.getElementById('engineerGrid'),
  toggleXray: document.getElementById('toggleXray'),
  degreeGrid: document.getElementById('degreeGrid'),
  diagCard: document.getElementById('diagCard'),
  diagTag: document.getElementById('diagTag'),
  diagText: document.getElementById('diagText'),
  logCount: document.getElementById('logCount'),
  saveLogBtn: document.getElementById('saveLogBtn'),
  logList: document.getElementById('logList'),
};

let state = normalizeState(DEFAULT_STATE);
let logs = [];
let lang = (() => { try { return localStorage.getItem('kidslab.lang') === 'en' ? 'en' : 'zh'; } catch { return 'zh'; } })();
let theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
let currentView = 'overview';
let panelOpen = false;
let scene3d = null;

// Auto-play Euler path timer
let autoTimer = 0;
let autoQueue = [];

// Guided demo state
let demoActive = false;
let demoStep = 0;
let demoPaused = false;
let demoTimer = 0;
let demoRaf1 = 0;
let demoRaf2 = 0;
let preDemoSnapshot = null;

function t(key) {
  return (I18N[lang] && I18N[lang][key]) || I18N.zh[key] || key;
}

function nodeLabel(id) {
  const n = NODE_MAP[id];
  return n ? (lang === 'en' ? n.en : n.zh) : id;
}

function nodeShort(id) {
  const n = NODE_MAP[id];
  return n ? (lang === 'en' ? n.shortEn : n.shortZh) : id;
}

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.state) state = normalizeState(parsed.state);
      if (Array.isArray(parsed.logs)) logs = parsed.logs.slice(0, 12);
    }
  } catch { /* ignore */ }
}

function persist() {
  if (demoActive) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ state, logs }));
  } catch { /* ignore */ }
}

function stopAutoPlay() {
  if (autoTimer) {
    clearTimeout(autoTimer);
    autoTimer = 0;
  }
  autoQueue = [];
}

function clearDemoTimers() {
  if (demoTimer) { clearTimeout(demoTimer); demoTimer = 0; }
  if (demoRaf1) { cancelAnimationFrame(demoRaf1); demoRaf1 = 0; }
  if (demoRaf2) { cancelAnimationFrame(demoRaf2); demoRaf2 = 0; }
}

function handoverDemo() {
  if (!demoActive) return;
  clearDemoTimers();
  demoActive = false;
  demoPaused = false;
  preDemoSnapshot = null;
  renderDemoCard();
}

function renderI18nStatic() {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.querySelectorAll('[data-t]').forEach((el) => {
    const key = el.getAttribute('data-t');
    if (key) el.textContent = t(key);
  });
  els.langBtn.textContent = lang === 'zh' ? 'EN' : '中文';
  els.themeBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
  els.soundBtn.textContent = soundEnabled ? '🔊' : '🔇';
  els.soundBtn.setAttribute('aria-pressed', String(soundEnabled));
}

function renderPanelDrawer() {
  els.controlPanel.classList.toggle('is-open', panelOpen);
  els.panelToggleBtn.setAttribute('aria-expanded', String(panelOpen));
}

function renderAll(animateBridgeId = null, prevNodeId = null) {
  const status = computeGameStatus(state);
  const a = status.analysis;

  // HUD
  let verdictText = '';
  let verdictClass = 'is-bad';
  if (a.solvability === 'circuit') {
    verdictText = lang === 'en' ? 'Euler Circuit (0 Odd)' : '0 奇点 · 欧拉回路';
    verdictClass = 'is-ok';
  } else if (a.solvability === 'trail') {
    verdictText = lang === 'en' ? 'Euler Trail (2 Odd)' : '2 奇点 · 欧拉通路';
    verdictClass = 'is-warn';
  } else if (a.solvability === 'disconnected') {
    verdictText = lang === 'en' ? 'Disconnected Graph' : '图不连通 · 无解';
    verdictClass = 'is-bad';
  } else if (a.solvability === 'empty') {
    verdictText = lang === 'en' ? 'No Bridges Yet' : '暂无桥梁';
    verdictClass = 'is-warn';
  } else {
    verdictText = lang === 'en' ? (a.oddCount + ' Odd · Impossible') : (a.oddCount + ' 奇点 · 无解');
    verdictClass = 'is-bad';
  }

  els.hudVerdict.textContent = verdictText;
  els.hudVerdictChip.classList.remove('is-ok', 'is-warn', 'is-bad');
  els.hudVerdictChip.classList.add(verdictClass);
  els.hudBridges.textContent = status.crossed + ' / ' + status.total;
  els.hudOdd.textContent = lang === 'en' ? String(a.oddCount) : (a.oddCount + ' 个');
  els.hudPos.textContent = nodeLabel(state.currentNode);

  // Level buttons
  const lv = LEVELS[state.level];
  els.levelSub.textContent = lang === 'en' ? lv.subEn : lv.subZh;
  document.querySelectorAll('[data-level]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.getAttribute('data-level') === state.level);
  });

  // Phase tag
  const phaseLabels = {
    ready: lang === 'en' ? 'Ready to skate' : '等待出发',
    skating: lang === 'en' ? 'Skating...' : '滑行中',
    stuck: lang === 'en' ? 'Dead end!' : '卡住无路！',
    complete: status.returnedToStart
      ? (lang === 'en' ? 'Circuit Complete!' : '欧拉回路通关！')
      : (lang === 'en' ? 'Trail Complete!' : '欧拉通路通关！'),
    empty: lang === 'en' ? 'Build bridges first' : '请先建桥',
  };
  els.phaseTag.textContent = phaseLabels[status.phase] || '';

  // Next available bridge moves
  els.nextMovesList.innerHTML = '';
  if (status.phase === 'complete') {
    const div = document.createElement('div');
    div.className = 'moves-empty is-complete';
    div.textContent = status.returnedToStart
      ? (lang === 'en' ? '🎉 All bridges crossed & back at start!' : '🎉 完美！走完所有桥并优雅回到起点！')
      : (lang === 'en' ? '🎉 All bridges crossed in one stroke!' : '🎉 太棒了！一笔画走完所有桥梁！');
    els.nextMovesList.appendChild(div);
  } else if (status.availableMoves.length === 0) {
    const div = document.createElement('div');
    div.className = 'moves-empty';
    div.textContent = status.total === 0
      ? (lang === 'en' ? 'No bridges built yet.' : '当前还没有建造桥梁。')
      : (lang === 'en'
          ? ('❄️ Dead end at ' + nodeLabel(state.currentNode) + '! ' + status.remaining + ' bridge(s) left.')
          : ('❄️ 在' + nodeLabel(state.currentNode) + '陷入死路！还剩 ' + status.remaining + ' 座桥未走。'));
    els.nextMovesList.appendChild(div);
  } else {
    for (const move of status.availableMoves) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'move-btn';
      btn.setAttribute('data-move-bridge', move.bridgeId);
      btn.textContent = (lang === 'en' ? ('#' + move.num + ' → ' + nodeLabel(move.to)) : (move.num + '号桥 → ' + nodeLabel(move.to)));
      btn.addEventListener('click', () => handleCrossBridge(move.bridgeId));
      els.nextMovesList.appendChild(btn);
    }
  }

  els.undoBtn.disabled = state.crossedBridges.length === 0;
  els.resetBtn.disabled = state.crossedBridges.length === 0 && !autoTimer;

  const canAuto = a.solvability === 'circuit' || a.solvability === 'trail';
  els.autoSolveBtn.disabled = !canAuto && !autoTimer;
  els.autoSolveBtn.textContent = autoTimer ? t('btnAutoPlaying') : t('btnAutoSolve');

  // Start node buttons
  document.querySelectorAll('[data-start]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.getAttribute('data-start') === state.startNode);
  });

  // Bridge Engineer Card
  const isEngineer = state.level === 'engineer';
  els.engineerCard.hidden = !isEngineer;
  if (isEngineer) {
    els.engineerCount.textContent = lang === 'en' ? (a.bridgeCount + ' / 10 built') : (a.bridgeCount + ' / 10 座');
    const activeSet = new Set(state.activeBridges);
    els.engineerGrid.innerHTML = '';
    for (const slot of BRIDGE_SLOTS) {
      const built = activeSet.has(slot.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'eng-btn' + (built ? ' is-built' : '');
      btn.setAttribute('data-toggle-bridge', slot.id);
      btn.innerHTML = '<span>' + (built ? '✅ ' : '➕ ') + '#' + slot.num + '</span><span class="eng-btn__pair">' + nodeShort(slot.a) + '-' + nodeShort(slot.b) + '</span>';
      btn.addEventListener('click', () => handleToggleBridge(slot.id));
      els.engineerGrid.appendChild(btn);
    }
  }

  // Graph X-Ray toggle & Degree pills
  els.toggleXray.checked = Boolean(state.graphXray);
  els.degreeGrid.innerHTML = '';
  for (const node of NODES) {
    const deg = a.degrees[node.id];
    const isOdd = deg % 2 === 1;
    const pill = document.createElement('div');
    pill.className = 'deg-pill ' + (deg === 0 ? 'is-zero' : isOdd ? 'is-odd' : 'is-even');
    const tag = deg === 0 ? (lang === 'en' ? '0' : '度 0') : isOdd ? (lang === 'en' ? ('D' + deg + ' Odd') : ('度 ' + deg + ' · 奇')) : (lang === 'en' ? ('D' + deg + ' Even') : ('度 ' + deg + ' · 偶'));
    pill.innerHTML = '<span>' + nodeLabel(node.id) + '</span><span>' + tag + '</span>';
    els.degreeGrid.appendChild(pill);
  }

  // Euler Theorem Diagnosis
  els.diagCard.classList.remove('is-ok', 'is-warn', 'is-bad');
  els.diagCard.classList.add(verdictClass);
  els.diagTag.textContent = verdictText;
  if (a.solvability === 'circuit') {
    els.diagText.textContent = lang === 'en'
      ? 'Every active landmass has EVEN degree (0 odd vertices). Every visit enters and exits in pairs, so you can start on ANY land, cross all ' + a.bridgeCount + ' bridges once, and return to the start!'
      : '所有含桥陆地都是偶数度（0 个奇点）！每次进岛与出岛恰好成对消耗 2 座桥，从任意陆地出发都能不重复走完 ' + a.bridgeCount + ' 座桥并回到起点。';
  } else if (a.solvability === 'trail') {
    const oddNames = a.oddNodes.map(nodeLabel).join(lang === 'en' ? ' & ' : '、');
    const warnWrong = status.wrongTrailStart
      ? (lang === 'en' ? ' Tip: You started on an EVEN vertex—switch start to ' + oddNames + '!' : ' 提示：当前起点是偶点，请换到奇点（' + oddNames + '）出发才能通关！')
      : '';
    els.diagText.textContent = (lang === 'en'
      ? 'Exactly 2 odd vertices (' + oddNames + '). An Euler trail exists if and only if you start at one odd vertex and finish at the other!'
      : '恰有 2 个奇点（' + oddNames + '）。欧拉定理保证存在“欧拉通路”：必须从其中一个奇点出发，最终在另一个奇点收尾！') + warnWrong;
  } else if (a.solvability === 'disconnected') {
    els.diagText.textContent = lang === 'en'
      ? 'Active bridges form disconnected islands. Connect all landmasses with bridges first before checking Euler paths.'
      : '当前桥梁分成了互不相连的几块区域，滑冰小人无法跨越空河面到达另一片桥区。';
  } else if (a.solvability === 'empty') {
    els.diagText.textContent = lang === 'en'
      ? 'Build bridges in Bridge Engineer mode to see how vertex degrees determine Euler solvability.'
      : '在桥梁工程师模式中建造桥梁，观察顶点奇偶度数如何决定能否一笔画！';
  } else {
    els.diagText.textContent = lang === 'en'
      ? 'There are ' + a.oddCount + ' odd-degree vertices! Since every middle visit uses 2 bridges (in + out), a path can have at most 2 odd endpoints. Mathematically IMPOSSIBLE without adding or removing a bridge.'
      : '共有 ' + a.oddCount + ' 个奇数度顶点！除起点和终点外，每次“进岛+出岛”都会消耗 2 座桥，一条路线最多只能容纳 2 个奇点，因此数学上严格无解！试试新建第 8 座桥。';
  }

  // Logs
  els.logCount.textContent = String(logs.length);
  els.logList.innerHTML = '';
  if (logs.length === 0) {
    const li = document.createElement('li');
    li.className = 'log-empty';
    li.textContent = t('logEmpty');
    els.logList.appendChild(li);
  } else {
    for (const item of logs) {
      const li = document.createElement('li');
      li.className = 'log-item';
      const lvObj = LEVELS[item.level] || LEVELS.classic;
      const lvName = lang === 'en' ? lvObj.en : lvObj.zh;
      const d = item.degrees;
      li.textContent = lang === 'en'
        ? (lvName + ' · ' + item.crossed + '/' + item.bridgeCount + ' · Odd ' + item.oddCount + ' (' + d.N + ',' + d.C + ',' + d.S + ',' + d.E + ')')
        : (lvName + ' · 已过 ' + item.crossed + '/' + item.bridgeCount + ' · ' + item.oddCount + ' 奇点 (度数 ' + d.N + '/' + d.C + '/' + d.S + '/' + d.E + ')');
      els.logList.appendChild(li);
    }
  }

  // Sync 3D Scene
  scene3d?.syncState(state, status, lang, animateBridgeId, prevNodeId);
}

function setCameraView(viewName) {
  currentView = viewName;
  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.getAttribute('data-view') === viewName);
  });
  scene3d?.setView(viewName, false);
}

function handleCrossBridge(bridgeId) {
  handoverDemo();
  stopAutoPlay();
  const prevNode = state.currentNode;
  const next = crossBridge(state, bridgeId);
  if (next === state) return;
  state = next;
  const st = computeGameStatus(state);
  if (st.phase === 'complete') playTone('win');
  else if (st.phase === 'stuck') playTone('stuck');
  else playTone('skate');
  persist();
  renderAll(bridgeId, prevNode);
}

function handleToggleBridge(bridgeId) {
  handoverDemo();
  stopAutoPlay();
  state = toggleEngineerBridge(state, bridgeId);
  playTone('click');
  persist();
  renderAll();
}

function runAutoStep() {
  if (autoQueue.length === 0) {
    stopAutoPlay();
    renderAll();
    return;
  }
  const bid = autoQueue.shift();
  const prevNode = state.currentNode;
  state = crossBridge(state, bid);
  const st = computeGameStatus(state);
  playTone(st.phase === 'complete' ? 'win' : 'skate');
  persist();
  renderAll(bid, prevNode);
  if (autoQueue.length > 0) {
    autoTimer = setTimeout(runAutoStep, 620);
  } else {
    autoTimer = 0;
    renderAll();
  }
}

function startAutoSolve() {
  handoverDemo();
  if (autoTimer) {
    stopAutoPlay();
    renderAll();
    return;
  }
  const sol = findEulerianPath(state.activeBridges, state.startNode);
  if (!sol.solvable) return;
  state = resetRun(state, sol.startNode);
  autoQueue = [...sol.bridgeOrder];
  renderAll();
  autoTimer = setTimeout(runAutoStep, 220);
}

// Guided 5-Step Demo
function renderDemoCard() {
  els.demoCard.hidden = !demoActive;
  els.demoBtn.classList.toggle('is-active', demoActive);
  els.demoBtn.innerHTML = demoActive
    ? ('⏹ <span data-t="demoStop">' + t('demoStop') + '</span>')
    : ('▶ <span data-t="demoStart">' + t('demoStart') + '</span>');
  if (!demoActive) return;

  const step = DEMO_STEPS[demoStep];
  els.demoBadge.textContent = lang === 'en'
    ? ('Step ' + (demoStep + 1) + ' / ' + DEMO_STEPS.length)
    : ('步骤 ' + (demoStep + 1) + ' / ' + DEMO_STEPS.length);
  els.demoTitle.textContent = step.title[lang] || step.title.zh;
  els.demoWhat.textContent = step.what[lang] || step.what.zh;
  els.demoPlay.textContent = step.play[lang] || step.play.zh;
  els.demoHint.textContent = demoPaused ? t('demoPausedHint') : t('demoAutoHint');
  els.demoPrevBtn.disabled = demoStep === 0;
  els.demoNextBtn.textContent = demoStep === DEMO_STEPS.length - 1 ? t('demoFinish') : t('demoNext');

  const segs = els.demoBar.querySelectorAll('span');
  segs.forEach((seg, idx) => {
    seg.classList.toggle('is-done', idx < demoStep);
    seg.classList.toggle('is-current', idx === demoStep);
  });
}

function applyDemoStep(index, { manual = false } = {}) {
  clearDemoTimers();
  stopAutoPlay();
  demoStep = Math.max(0, Math.min(DEMO_STEPS.length - 1, index));
  if (manual) demoPaused = true;

  const step = DEMO_STEPS[demoStep];
  state = normalizeState(step.setup());
  setCameraView(step.view);
  renderAll();
  renderDemoCard();

  if (!demoPaused && demoStep < DEMO_STEPS.length - 1) {
    demoRaf1 = requestAnimationFrame(() => {
      demoRaf2 = requestAnimationFrame(() => {
        if (!demoActive || demoPaused) return;
        demoTimer = setTimeout(() => {
          if (demoActive && !demoPaused) applyDemoStep(demoStep + 1, { manual: false });
        }, DEMO_STEP_MS);
      });
    });
  }
}

function startDemo() {
  stopAutoPlay();
  preDemoSnapshot = { state: structuredClone(state), view: currentView };
  demoActive = true;
  demoPaused = false;
  if (window.innerWidth <= 960 && panelOpen) {
    panelOpen = false;
    renderPanelDrawer();
  }
  applyDemoStep(0, { manual: false });
}

function exitDemo({ restore = true } = {}) {
  clearDemoTimers();
  stopAutoPlay();
  demoActive = false;
  demoPaused = false;
  if (restore && preDemoSnapshot) {
    state = normalizeState(preDemoSnapshot.state);
    setCameraView(preDemoSnapshot.view);
  }
  preDemoSnapshot = null;
  renderAll();
  renderDemoCard();
}

function bindEvents() {
  document.querySelectorAll('[data-level]').forEach((btn) => {
    btn.addEventListener('click', () => {
      handoverDemo();
      stopAutoPlay();
      state = selectLevel(state, btn.getAttribute('data-level'));
      playTone('click');
      persist();
      renderAll();
    });
  });

  document.querySelectorAll('[data-start]').forEach((btn) => {
    btn.addEventListener('click', () => {
      handoverDemo();
      stopAutoPlay();
      state = resetRun(state, btn.getAttribute('data-start'));
      playTone('click');
      persist();
      renderAll();
    });
  });

  els.undoBtn.addEventListener('click', () => {
    handoverDemo();
    stopAutoPlay();
    state = undoMove(state);
    playTone('click');
    persist();
    renderAll();
  });

  els.resetBtn.addEventListener('click', () => {
    handoverDemo();
    stopAutoPlay();
    state = resetRun(state, state.startNode);
    playTone('click');
    persist();
    renderAll();
  });

  els.autoSolveBtn.addEventListener('click', startAutoSolve);

  els.toggleXray.addEventListener('change', () => {
    handoverDemo();
    state = { ...state, graphXray: els.toggleXray.checked };
    persist();
    renderAll();
  });

  els.saveLogBtn.addEventListener('click', () => {
    handoverDemo();
    logs = [createSnapshot(state), ...logs].slice(0, 12);
    playTone('click');
    persist();
    renderAll();
  });

  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (demoActive && !demoPaused) {
        demoPaused = true;
        clearDemoTimers();
        renderDemoCard();
      }
      setCameraView(btn.getAttribute('data-view'));
    });
  });

  els.soundBtn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    renderI18nStatic();
    if (soundEnabled) playTone('click');
  });

  els.themeBtn.addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('kidslab.theme', theme); } catch { /* ignore */ }
    scene3d?.setTheme(theme);
    renderI18nStatic();
  });

  els.langBtn.addEventListener('click', () => {
    lang = lang === 'zh' ? 'en' : 'zh';
    try { localStorage.setItem('kidslab.lang', lang); } catch { /* ignore */ }
    renderI18nStatic();
    renderAll();
    renderDemoCard();
  });

  els.panelToggleBtn.addEventListener('click', () => {
    panelOpen = !panelOpen;
    renderPanelDrawer();
  });

  els.demoBtn.addEventListener('click', () => {
    if (demoActive) exitDemo({ restore: true });
    else startDemo();
  });
  els.demoCloseBtn.addEventListener('click', () => exitDemo({ restore: true }));
  els.demoPrevBtn.addEventListener('click', () => {
    if (demoStep > 0) applyDemoStep(demoStep - 1, { manual: true });
  });
  els.demoNextBtn.addEventListener('click', () => {
    if (demoStep < DEMO_STEPS.length - 1) applyDemoStep(demoStep + 1, { manual: true });
    else exitDemo({ restore: false });
  });
}

// Boot
loadSaved();
scene3d = createIceBridgesScene(els.scene, {
  onUserInteract() {
    if (demoActive && !demoPaused) {
      demoPaused = true;
      clearDemoTimers();
      renderDemoCard();
    }
  },
  onBridgeClick(bridgeId) {
    const activeSet = new Set(state.activeBridges);
    if (state.level === 'engineer' && !activeSet.has(bridgeId)) {
      handleToggleBridge(bridgeId);
    } else {
      handleCrossBridge(bridgeId);
    }
  },
  onLandClick(nodeId) {
    if (state.crossedBridges.length === 0 && nodeId !== state.startNode) {
      handoverDemo();
      state = resetRun(state, nodeId);
      playTone('click');
      persist();
      renderAll();
    }
  },
});
if (!scene3d) {
  els.nogl.hidden = false;
} else {
  scene3d.setTheme(theme);
}
bindEvents();
renderI18nStatic();
renderPanelDrawer();
renderAll();
renderDemoCard();
