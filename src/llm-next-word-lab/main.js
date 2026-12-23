import { createAudio } from './audio.js';
import {
  DEFAULTS,
  K_MAX,
  SCENARIOS,
  STEPS,
  addRecord,
  advance,
  back,
  chosenWords,
  compareSnapshot,
  createStory,
  currentTable,
  distribution,
  fmtBits,
  fmtNum,
  fmtPct,
  goalReached,
  isComplete,
  isScenario,
  logitsOf,
  makeRecord,
  restoreRecords,
  restoreStory,
  sampleIndex,
  snapK,
  snapTemperature,
  tableIdAt,
  takeSnapshot,
} from './model.mjs';
import { createLLMScene } from './scene.js';

const ID = 'llm-next-word-lab';

const I18N = {
  zh: {
    doc: '🔮 大模型接龙实验室 · KidsLab',
    back: '返回平台',
    title: '大模型接龙实验室',
    nogl: '浏览器暂时跑不了 3D 舞台，换一个新一点的浏览器再来玩吧。',
    hudT: '温度 T',
    hudH: '发散度',
    hudTop: '冠军占比',
    tip0: '点「采样接龙」，看小光球挑中哪个词',
    scSpace: '太空探险',
    scForest: '魔法森林',
    scDetective: '侦探小猫',
    btnSample: '采样接龙',
    btnSampling: '挑选中…',
    btnAgain: '再来一轮',
    btnGhost: '锁定对照',
    btnGhostOff: '收起对照',
    btnRecord: '记下这次',
    btnBack: '退一步',
    btnReset: '重新开始',
    btnChoose: '用这个词接龙',
    btnClear: '清空',
    panelTitle: '实验台',
    labT: '温度 T',
    labK: 'Top-K 候选数',
    tLow: '❄️ 稳妥',
    tHigh: '脑洞 🔥',
    labCands: '下一个词的候选',
    eff: (n) => '像在 ' + n + ' 个词里挑',
    effDone: '这句话接完啦',
    step: (n) => '第 ' + n + ' / ' + STEPS + ' 步',
    stepDone: '✅ 4 步接完',
    logTitle: '实验记录本',
    logEmpty: '还没有记录。接完一句或调好温度，按「记下这次」；换个温度再记一条比一比。',
    lessonTitle: '观测小问题',
    lessonNote: '提醒：概率高只说明「这样接很常见」，不保证是真的。大模型说得很顺，也可能说错。',
    demoStart: '完整演示',
    demoExit: '退出演示',
    demoCloseAria: '关闭演示',
    demoStepBadge: (n, total) => '步骤 ' + n + ' / ' + total,
    tagWhat: '这是什么',
    tagPlay: '怎么玩',
    demoPrev: '上一步',
    demoNext: '下一步',
    demoFinish: '完成演示',
    demoAuto: '自动推进中',
    demoPaused: '已手动暂停自动推进',
    demoSteps: [
      {
        title: '1. 认识 3D 大模型“文字接龙”流水线',
        what: '后方玻璃轨道把提示句切成词块（Token）送入模型，前方 6 根发光水晶光柱就是大模型为「下一个词」排出的候选舞台。',
        play: '拖动旋转 3D 舞台，看看上文词块怎么接成故事；右侧顶部可随时切换 3 个主题提示句。',
      },
      {
        title: '2. 上文语境与注意力关联',
        what: '模型通过注意力（Attention）把当前空位与上文关键词相连：前面选的词不同，后面 6 个候选词和原始得分会立刻改写。',
        play: '点任意一根 3D 光柱或右侧候选词，查看它的原始得分与概率，也可点「退一步」观察上文变化的影响。',
      },
      {
        title: '3. 下一个词的概率分布柱状图',
        what: '大模型不是死记硬背唯一答案，而是算每个候选词的概率分布；Top-K 会把排名靠后的冷门柱子降到门外（0%）。',
        play: '拖动「Top-K 候选数」滑块从 6 降到 2，看被截断的柱子变灰、其余柱子的概率重新分配。',
      },
      {
        title: '4. 温度（Temperature）：稳妥还是脑洞',
        what: '紫色幽灵圈是低温（T=0.2）时的稳妥分布，冠军一枝独秀；把温度升到 1.8 后柱子变平，冷门词也有机会登场、更有创意。',
        play: '点「锁定对照」再左右拖动「温度 T」，对比顶部「发散度」和「冠军占比」的实时变化。',
      },
      {
        title: '5. 动手切换提示句，逐词采样接龙',
        what: '每次点「采样接龙」，小光球会按当前概率掷骰子落到一根光柱上，把词接进故事轨道，一步步生成完整句子。',
        play: '现在交给你！切换故事、调节温度和 Top-K，点「采样接龙」或亲手选词，再点「记下这次」留存对比。',
      },
    ],
    viewFront: '正面',
    viewOblique: '斜视',
    viewTop: '俯瞰',
    footTip: '拖动转视角 · 滚轮缩放 · 点一根光柱看它的得分',
    musicOn: '关闭背景音乐',
    musicOff: '打开背景音乐',
    sfxOn: '关闭音效',
    sfxOff: '打开音效',
    theme: '切换主题',
    tLabel: '温度 T',
    kLabel: 'Top-K 候选数',
    bits: ' bit',
    intro: (name) => name + '：点「采样接龙」，一次接一个词',
    tunedT: '盯住最高的那根柱子，把温度从左拖到右',
    tunedK: 'Top-K 只放前几名进场，其余柱子会降下去',
    hop: '小光球在挑……',
    landed: (w, p) => '选中「' + w + '」！它的概率是 ' + p,
    landedLow: (w, p) => '哇，冷门词「' + w + '」只有 ' + p + '，也被抽中了！',
    picked: (w) => '你亲手选了「' + w + '」',
    complete: '一句话接完了！按「记下这次」，或换个温度再来一轮',
    reset: '新的一轮开始了，先想想：这次温度要高还是低？',
    backDone: '退回一步，换个温度再采一次试试',
    backNone: '已经在第一步了',
    ghostOn: '幽灵对照锁好了！现在拖温度或 Top-K，看紫色圈和光柱差多少',
    ghostOff: '幽灵对照收起来了',
    ghostCleared: '前文变了，候选词也变了，旧的幽灵对照先收起来',
    inspectOn: (w) => '看看「' + w + '」的得分和概率',
    cutPick: '这个词在 Top-K 门外，概率是 0，选不了',
    recorded: '记下来了！换个温度或场景再记一条，比一比',
    duplicate: '这一条已经记过啦，换个温度或接法再记',
    cleared: '记录本清空了',
    done: '🎉 记录本里有 3 条不同实验了！打开「观测小问题」想一想',
    nudge: '试试把温度拉到最左，连续接两轮比一比',
    busy: '小光球还在挑，稍等一下',
    inspect: (w, z, p) => '🔍「' + w + '」原始得分 ' + z + ' → 概率 ' + p,
    inspectCut: (w, z) => '🔍「' + w + '」原始得分 ' + z + ' → 不在前 K 名，被 Top-K 关在门外（概率 0）',
    ghostSame: '👻 和幽灵对照一模一样——拖一拖温度或 Top-K',
    ghostHead: (a, b) => '👻 对照 ' + a + ' → 现在 ' + b + '：',
    ghostFlatter: (w, a, b) => '分布变平了：冠军「' + w + '」从 ' + a + ' 降到 ' + b + '，矮柱子被抬高——这叫「削峰填谷」，接龙会更有脑洞。',
    ghostSharper: (w, a, b) => '分布变尖了：冠军「' + w + '」从 ' + a + ' 升到 ' + b + '，冷门词变矮——接龙更稳妥，也更爱走老路。',
    ghostShuffle: '形状差不多，只是有的词进出了 Top-K 的门。',
    ghostH: (a, b) => '发散度 ' + a + ' → ' + b + ' bit。',
    kindSentence: '整句',
    kindDist: '半句',
    recMeta: (T, K, H) => ['T ' + T, 'K ' + K, 'H ' + H + ' bit'],
    q: [
      '把温度拉到最左（0.1）连接两轮，再拉到最右（2.0）接两轮：哪种温度下，每次接出来的句子更像？',
      '把 Top-K 拉到 1，不管点多少次「采样接龙」，结果还会变吗？光柱发生了什么？',
      '同一个场景，第一步选不同的词，第二步的 6 个候选词和柱高还一样吗？前文在悄悄改变什么？',
    ],
  },
  en: {
    doc: '🔮 LLM Next-Word Lab · KidsLab',
    back: 'Back',
    title: 'LLM Next-Word Lab',
    nogl: 'This browser cannot run the 3D stage yet — try a newer browser.',
    hudT: 'Temp T',
    hudH: 'Spread',
    hudTop: 'Leader',
    tip0: 'Tap “Next word” and watch the orb pick a word',
    scSpace: 'Space',
    scForest: 'Forest',
    scDetective: 'Detective',
    btnSample: 'Next word',
    btnSampling: 'Picking…',
    btnAgain: 'New round',
    btnGhost: 'Lock ghost',
    btnGhostOff: 'Hide ghost',
    btnRecord: 'Jot it down',
    btnBack: 'Undo',
    btnReset: 'Restart',
    btnChoose: 'Use this word',
    btnClear: 'Clear',
    panelTitle: 'Lab bench',
    labT: 'Temperature T',
    labK: 'Top-K words',
    tLow: '❄️ Safe',
    tHigh: 'Wild 🔥',
    labCands: 'Next-word candidates',
    eff: (n) => '≈ ' + n + ' real choices',
    effDone: 'Sentence finished',
    step: (n) => 'Step ' + n + ' / ' + STEPS,
    stepDone: '✅ All 4 steps done',
    logTitle: 'Lab notebook',
    logEmpty: 'Nothing yet. Finish a sentence or set a temperature, then tap “Jot it down”. Change the temperature and jot another to compare.',
    lessonTitle: 'Things to look for',
    lessonNote: 'Remember: a high probability only means “this is a common way to continue” — not that it is true. A model can sound smooth and still be wrong.',
    demoStart: 'Guided Demo',
    demoExit: 'Exit Demo',
    demoCloseAria: 'Close guided demo',
    demoStepBadge: (n, total) => 'Step ' + n + ' / ' + total,
    tagWhat: 'What it is',
    tagPlay: 'How to play',
    demoPrev: 'Previous',
    demoNext: 'Next',
    demoFinish: 'Finish',
    demoAuto: 'Auto-advancing',
    demoPaused: 'Manual step mode',
    demoSteps: [
      {
        title: '1. Meet the 3D Next-Word Pipeline',
        what: 'The floating glass rail splits the sentence into Token blocks fed into the model, while the 6 crystal pillars show the candidate next words.',
        play: 'Drag to orbit the 3D stage and inspect the token rail, or switch among the 3 story prompts at the top right.',
      },
      {
        title: '2. Context & Attention Links',
        what: 'Attention links the current blank back to earlier keywords: choosing a different previous word immediately rewrites the next 6 candidates and scores.',
        play: 'Click any 3D crystal pillar or candidate row to inspect its raw logit score and probability, or click Step Back to see context shift.',
      },
      {
        title: '3. Next-Word Probability Distribution',
        what: 'An LLM does not memorize one fixed answer — it scores every candidate into a probability distribution. Top-K cuts off lower-ranked words to 0%.',
        play: 'Drag the Top-K slider down from 6 to 2 and watch cut-off pillars dim while probability redistributes across the survivors.',
      },
      {
        title: '4. Temperature: Safe vs. Creative',
        what: 'The violet ghost rings show low-temperature (T=0.2) safety where #1 dominates; raising T to 1.8 flattens the pillars so surprising words can win.',
        play: 'Click Lock Ghost and slide Temperature T left and right to compare Spread and Top Word % in the top HUD.',
      },
      {
        title: '5. Sample Word by Word Yourself',
        what: 'Each click of Sample Next rolls the glowing orb according to the live probabilities, appending the winning token to continue the story.',
        play: 'Your turn! Switch prompts, tune Temperature and Top-K, sample or pick words, and click Record to compare runs.',
      },
    ],
    viewFront: 'Front',
    viewOblique: 'Angle',
    viewTop: 'Top',
    footTip: 'Drag to orbit · scroll to zoom · tap a pillar to see its score',
    musicOn: 'Turn music off',
    musicOff: 'Turn music on',
    sfxOn: 'Turn sound effects off',
    sfxOff: 'Turn sound effects on',
    theme: 'Switch theme',
    tLabel: 'Temperature T',
    kLabel: 'Top-K words',
    bits: ' bit',
    intro: (name) => name + ': tap “Next word”, one word at a time',
    tunedT: 'Watch the tallest pillar while you drag the temperature left to right',
    tunedK: 'Top-K lets only the top few words in — the rest sink down',
    hop: 'The orb is choosing…',
    landed: (w, p) => 'Picked “' + w + '”! Its probability was ' + p,
    landedLow: (w, p) => 'Wow — the long shot “' + w + '” had only ' + p + ' and still won!',
    picked: (w) => 'You chose “' + w + '” yourself',
    complete: 'Sentence finished! Jot it down, or change the temperature and go again',
    reset: 'New round! Think first: high or low temperature this time?',
    backDone: 'One step back — try sampling again at another temperature',
    backNone: 'Already at the first step',
    ghostOn: 'Ghost locked! Now drag temperature or Top-K and compare pillars with the violet rings',
    ghostOff: 'Ghost hidden',
    ghostCleared: 'The words before changed, so the candidates changed too — old ghost put away',
    inspectOn: (w) => 'Here is the score and probability of “' + w + '”',
    cutPick: 'That word is outside the Top-K gate — probability 0, it cannot be picked',
    recorded: 'Saved! Change the temperature or story and jot another to compare',
    duplicate: 'That one is already in the notebook — change something first',
    cleared: 'Notebook cleared',
    done: '🎉 Three different experiments saved! Open “Things to look for”',
    nudge: 'Try the lowest temperature and make two sentences in a row',
    busy: 'The orb is still choosing — one moment',
    inspect: (w, z, p) => '🔍 “' + w + '” raw score ' + z + ' → probability ' + p,
    inspectCut: (w, z) => '🔍 “' + w + '” raw score ' + z + ' → not in the top K, so Top-K shuts it out (probability 0)',
    ghostSame: '👻 Exactly like the ghost — drag temperature or Top-K',
    ghostHead: (a, b) => '👻 Ghost ' + a + ' → now ' + b + ': ',
    ghostFlatter: (w, a, b) => 'flatter: the leader “' + w + '” fell from ' + a + ' to ' + b + ' and short pillars grew — “shaving peaks, filling valleys”, so the story gets wilder.',
    ghostSharper: (w, a, b) => 'sharper: the leader “' + w + '” rose from ' + a + ' to ' + b + ' and long shots shrank — safer, more predictable stories.',
    ghostShuffle: 'about the same shape; some words just went in or out of the Top-K gate.',
    ghostH: (a, b) => ' Spread ' + a + ' → ' + b + ' bit.',
    kindSentence: 'Sentence',
    kindDist: 'Half-way',
    recMeta: (T, K, H) => ['T ' + T, 'K ' + K, 'H ' + H + ' bit'],
    q: [
      'Make two sentences at the lowest temperature (0.1), then two at the highest (2.0). Which temperature gives sentences that look more alike?',
      'Set Top-K to 1. Does sampling ever change the result? What happened to the pillars?',
      'In the same story, pick different first words. Are the 6 candidates and pillar heights the same at step 2? What is the context quietly changing?',
    ],
  },
};

let t = (key, ...args) => {
  const v = I18N.zh[key];
  return typeof v === 'function' ? v(...args) : v ?? key;
};
const $ = (id) => document.getElementById(id);
const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const lang = () => (document.documentElement.lang.startsWith('zh') ? 'zh' : 'en');

const audio = createAudio('kidslab.' + ID);
const store = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem('kidslab.' + ID + '.' + key)) ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem('kidslab.' + ID + '.' + key, JSON.stringify(value)); } catch { /* private mode */ }
  },
};

const saved = store.get('settings', {}) || {};
const state = {
  T: snapTemperature(saved.T) ?? DEFAULTS.T,
  K: snapK(saved.K) ?? DEFAULTS.K,
  story: null,
  ghost: null,
  inspect: null,
  busy: false,
};
{
  const sc = isScenario(saved.scenario) ? saved.scenario : DEFAULTS.scenario;
  const restored = restoreStory(store.get('story', null));
  state.story = restored && restored.scenario === sc ? restored : createStory(sc);
}
let records = restoreRecords(store.get('records', []));
let coachKey = 'tip0';
let coachArgs = [];
let scene3d = null;
let unlocked = false;
let completed = goalReached(records);
let lessonOpen = false;
let tunedT = false;
let tunedK = false;
let sampledOnce = false;
let lastInteract = performance.now();
let nudged = false;

const panel = $('panel');
const panelBody = $('panelBody');
const panelHandle = $('panelHandle');
const desktop = matchMedia('(min-width: 761px)');
let panelOpen = desktop.matches;

function setCoach(key, ...args) {
  coachKey = key;
  coachArgs = args;
  $('coach').textContent = t(key, ...args);
}

// ------------------------------------------------------------ derived state
// While the sentence is unfinished we show the live table; once finished, the last table stays on stage.
function shownTable() {
  const s = state.story;
  if (!isComplete(s)) return currentTable(s);
  const id = tableIdAt(s, STEPS - 1);
  return { id, ...SCENARIOS[s.scenario].tables[id] };
}
const dist = () => distribution(logitsOf(shownTable()), { T: state.T, K: state.K });
const word = (w) => w[lang()];

// ------------------------------------------------------------ panel & layout
function applyPanel() {
  panel.classList.toggle('is-collapsed', !panelOpen);
  panelBody.hidden = !panelOpen;
  $('panelArrow').textContent = panelOpen ? '▾' : '▸';
  panelHandle.setAttribute('aria-expanded', String(panelOpen));
  updateInset();
}
let mobileReserve = null;
function updateInset() {
  if (!scene3d) return;
  const coachBottom = $('coach').getBoundingClientRect().bottom + 6;
  if (desktop.matches) {
    const viewsTop = document.querySelector('.views').getBoundingClientRect().top;
    scene3d.setInset(panelOpen ? (panel.offsetWidth + 24) / 2 : 0, coachBottom, Math.max(0, innerHeight - viewsTop + 4));
    return;
  }
  // the drawer may be opened over the stage; keep framing from the collapsed state so the camera does not jump
  if (!panelOpen || !mobileReserve) mobileReserve = { top: coachBottom, bottom: innerHeight - panel.getBoundingClientRect().top + 6 };
  scene3d.setInset(0, mobileReserve.top, mobileReserve.bottom);
}
panelHandle.addEventListener('click', () => {
  panelOpen = !panelOpen;
  audio.click();
  applyPanel();
});
desktop.addEventListener?.('change', () => updateInset());

// ------------------------------------------------------------ render
function renderHud() {
  const d = dist();
  $('tVal').textContent = state.T.toFixed(1);
  $('hVal').textContent = fmtBits(d.entropy) + t('bits');
  $('topVal').textContent = fmtPct(d.topProb);
  $('tOut').textContent = state.T.toFixed(1);
  $('kOut').textContent = String(state.K);
  $('tRange').value = String(Math.round(state.T * 10));
  $('kRange').value = String(state.K);
}

function renderStory() {
  const s = state.story;
  const L = lang();
  const sc = SCENARIOS[s.scenario];
  const joins = L === 'zh' ? ['', '，', '。', ''] : [' ', ', ', '. ', ' '];
  let html = '<span class="story__prompt">' + esc(sc.prompt[L]) + '</span>';
  chosenWords(s).forEach((w, d) => { html += esc(joins[d]) + '<span class="story__word">' + esc(w[L]) + '</span>'; });
  if (isComplete(s)) html += L === 'zh' ? '。' : '.';
  else html += esc(joins[s.path.length]) + '<span class="story__caret" aria-hidden="true">?</span>';
  $('storyText').innerHTML = html;
  $('stepText').textContent = isComplete(s) ? t('stepDone') : t('step', s.path.length + 1);
  $('backBtn').disabled = !s.path.length || state.busy;
  $('resetBtn').disabled = !s.path.length || state.busy;
}

function renderCands() {
  const d = dist();
  const table = shownTable();
  const done = isComplete(state.story);
  const chosen = done ? state.story.path[STEPS - 1] : null;
  const cmp = state.ghost ? compareSnapshot(state.ghost, state.story, { T: state.T, K: state.K }) : null;
  $('effText').textContent = done ? t('effDone') : t('eff', fmtNum(d.effective, 1).replace('.0', ''));
  $('candList').innerHTML = table.words.map((w, i) => {
    const p = d.probs[i];
    const cut = !(p > 0);
    const ghostTag = cmp && cmp.ok ? '<span class="cand__ghost">👻 ' + fmtPct(cmp.deltas[i].from) + '</span>' : '';
    return '<li><button class="cand' + (cut ? ' is-cut' : '') + (i === chosen ? ' is-chosen' : '') + '" type="button" data-index="' + i + '"'
      + ' aria-pressed="' + String(state.inspect === i) + '" style="--bar-c: var(--bar-' + (i + 1) + ')">'
      + '<span class="cand__fill" style="width:' + (p * 100).toFixed(1) + '%"></span>'
      + '<span class="cand__dot" aria-hidden="true"></span>'
      + '<span class="cand__word">' + esc(word(w)) + '</span>'
      + '<span class="cand__pct">' + (cut ? '🚫 0%' : esc(fmtPct(p))) + ghostTag + '</span>'
      + '</button></li>';
  }).join('');
  renderInspect();
}

function renderInspect() {
  const box = $('inspect');
  const i = state.inspect;
  if (i === null) { box.hidden = true; return; }
  const table = shownTable();
  const w = table.words[i];
  const d = dist();
  const p = d.probs[i];
  box.hidden = false;
  $('inspectText').textContent = p > 0
    ? t('inspect', word(w), fmtNum(w.logit, 1), fmtPct(p))
    : t('inspectCut', word(w), fmtNum(w.logit, 1));
  $('chooseBtn').hidden = isComplete(state.story);
  $('chooseBtn').disabled = !(p > 0) || state.busy;
}

function renderGhostInfo() {
  const box = $('ghostInfo');
  if (!state.ghost) { box.hidden = true; return; }
  const cmp = compareSnapshot(state.ghost, state.story, { T: state.T, K: state.K });
  if (!cmp.ok) { box.hidden = true; return; }
  box.hidden = false;
  if (cmp.same) { box.textContent = t('ghostSame'); return; }
  const tag = (o) => 'T ' + o.T.toFixed(1) + ' · K ' + o.K;
  const leader = word(shownTable().words[cmp.leader]);
  let text = t('ghostHead', tag(cmp.from), tag(cmp.to));
  if (cmp.trend === 'flatter') text += t('ghostFlatter', leader, fmtPct(cmp.leaderFrom), fmtPct(cmp.leaderTo));
  else if (cmp.trend === 'sharper') text += t('ghostSharper', leader, fmtPct(cmp.leaderFrom), fmtPct(cmp.leaderTo));
  else text += t('ghostShuffle');
  text += t('ghostH', fmtBits(cmp.entropyFrom), fmtBits(cmp.entropyTo));
  box.textContent = text;
}

function renderControls() {
  for (const b of document.querySelectorAll('button[data-scenario]')) b.setAttribute('aria-pressed', String(b.dataset.scenario === state.story.scenario));
  const done = isComplete(state.story);
  $('sampleText').textContent = t(state.busy ? 'btnSampling' : done ? 'btnAgain' : 'btnSample');
  $('sampleBtn').setAttribute('aria-busy', String(state.busy));
  $('sampleBtn').firstChild.textContent = done && !state.busy ? '🔁 ' : '🎲 ';
  const ghostOn = Boolean(state.ghost);
  $('ghostBtn').setAttribute('aria-pressed', String(ghostOn));
  $('ghostText').textContent = t(ghostOn ? 'btnGhostOff' : 'btnGhost');
  $('ghostBtn').disabled = done || state.busy;
}

function renderLog() {
  $('logEmpty').hidden = records.length > 0;
  $('logList').hidden = records.length === 0;
  $('clearBtn').hidden = records.length === 0;
  const L = lang();
  $('logList').innerHTML = records.slice().reverse().map((r) => {
    const meta = t('recMeta', r.T.toFixed(1), r.K, r.entropy.toFixed(2));
    return '<li data-kind="' + r.kind + '"><p class="log__sentence">' + SCENARIOS[r.scenario].icon + ' ' + esc(r.sentence[L]) + '</p>'
      + '<p class="log__meta"><span>' + esc(t(r.kind === 'sentence' ? 'kindSentence' : 'kindDist')) + '</span>'
      + meta.map((m) => '<span>' + esc(m) + '</span>').join('') + '</p></li>';
  }).join('');
}

function renderLesson() {
  const qs = t('q');
  ['lesson1', 'lesson2', 'lesson3'].forEach((id, i) => { $(id).textContent = '🔎 ' + qs[i]; });
  $('lessonWrap').hidden = !goalReached(records);
  $('lessonBody').hidden = !lessonOpen;
  $('lessonArrow').textContent = lessonOpen ? '▾' : '▸';
  $('lessonBtn').setAttribute('aria-expanded', String(lessonOpen));
}

function renderAll() {
  renderHud();
  renderStory();
  renderCands();
  renderGhostInfo();
  renderControls();
  renderLog();
  renderLesson();
}

// ------------------------------------------------------------ guided demo
const DEMO_AUTO_MS = 7500;
const DEMO_CONFIGS = [
  { scenario: 'space', path: [0], T: 0.8, K: 6, inspect: null, ghostT: null, view: 'front' },
  { scenario: 'space', path: [0, 1], T: 0.8, K: 6, inspect: 0, ghostT: null, view: 'oblique' },
  { scenario: 'forest', path: [], T: 0.8, K: 4, inspect: 0, ghostT: null, view: 'front' },
  { scenario: 'space', path: [], T: 1.8, K: 6, inspect: null, ghostT: 0.2, view: 'oblique' },
  { scenario: 'detective', path: [0, 0], T: 0.9, K: 5, inspect: null, ghostT: null, view: 'front' },
];

let demoActive = false;
let demoIndex = 0;
let demoAutoPaused = false;
let demoTimer = null;
let demoRaf = 0;
let preDemoSnapshot = null;

function clearDemoTimer() {
  if (demoRaf) {
    cancelAnimationFrame(demoRaf);
    demoRaf = 0;
  }
  if (demoTimer) {
    clearTimeout(demoTimer);
    demoTimer = null;
  }
}

function scheduleDemoAdvance() {
  clearDemoTimer();
  if (!demoActive || demoAutoPaused) return;
  demoRaf = requestAnimationFrame(() => {
    demoRaf = requestAnimationFrame(() => {
      demoRaf = 0;
      if (!demoActive || demoAutoPaused) return;
      demoTimer = setTimeout(() => {
        if (!demoActive || demoAutoPaused) return;
        if (demoIndex < DEMO_CONFIGS.length - 1) {
          applyDemoStep(demoIndex + 1);
        } else {
          demoAutoPaused = true;
          renderDemoCard();
        }
      }, DEMO_AUTO_MS);
    });
  });
}

function renderDemoCard() {
  const btn = $('demoBtn');
  const card = $('demoCard');
  if (!btn || !card) return;
  btn.setAttribute('aria-pressed', String(demoActive));
  $('demoBtnIcon').textContent = demoActive ? '⏹' : '▶';
  $('demoBtnLabel').textContent = t(demoActive ? 'demoExit' : 'demoStart');
  $('demoCloseBtn').setAttribute('aria-label', t('demoCloseAria'));
  document.body.classList.toggle('is-demo', demoActive);
  card.hidden = !demoActive;
  if (!demoActive) return;

  const steps = t('demoSteps');
  const step = steps[demoIndex] || steps[0];
  $('demoStepBadge').textContent = t('demoStepBadge', demoIndex + 1, DEMO_CONFIGS.length);
  $('demoStepTitle').textContent = step.title;
  $('demoStepWhat').textContent = step.what;
  $('demoStepPlay').textContent = step.play;
  $('demoPrevBtn').disabled = demoIndex === 0;
  $('demoNextBtn').textContent = demoIndex === DEMO_CONFIGS.length - 1 ? t('demoFinish') : t('demoNext');
  $('demoAutoHint').textContent = t(demoAutoPaused ? 'demoPaused' : 'demoAuto');
  const dots = $('demoDots').querySelectorAll('span');
  dots.forEach((dot, i) => {
    dot.classList.toggle('is-active', i === demoIndex);
    dot.classList.toggle('is-done', i < demoIndex);
  });
}

function applyDemoStep(index) {
  demoIndex = Math.max(0, Math.min(DEMO_CONFIGS.length - 1, index));
  const cfg = DEMO_CONFIGS[demoIndex];
  state.story = restoreStory({ scenario: cfg.scenario, path: cfg.path });
  state.T = cfg.T;
  state.K = cfg.K;
  state.inspect = cfg.inspect;
  state.ghost = cfg.ghostT !== null ? takeSnapshot(state.story, { T: cfg.ghostT, K: cfg.K }) : null;
  renderAll();
  pushScene();
  scene3d?.setView(cfg.view);
  renderDemoCard();
  scheduleDemoAdvance();
}

function startDemo() {
  if (demoActive || state.busy) return;
  preDemoSnapshot = {
    story: structuredClone(state.story),
    T: state.T,
    K: state.K,
    inspect: state.inspect,
    ghost: state.ghost ? structuredClone(state.ghost) : null,
    coachKey,
    coachArgs: [...coachArgs],
    panelOpen,
  };
  demoActive = true;
  demoAutoPaused = false;
  if (!desktop.matches && panelOpen) {
    panelOpen = false;
    applyPanel();
  }
  applyDemoStep(0);
}

function exitDemo({ restore = true } = {}) {
  if (!demoActive) return;
  clearDemoTimer();
  demoActive = false;
  demoAutoPaused = false;
  const snap = preDemoSnapshot;
  preDemoSnapshot = null;

  if (restore && snap) {
    state.story = snap.story;
    state.T = snap.T;
    state.K = snap.K;
    state.inspect = snap.inspect;
    state.ghost = snap.ghost;
    coachKey = snap.coachKey;
    coachArgs = snap.coachArgs;
    panelOpen = snap.panelOpen;
    $('coach').textContent = t(coachKey, ...coachArgs);
    applyPanel();
    renderAll();
    pushScene();
    scene3d?.setView('front');
  }
  renderDemoCard();
}

function handoverDemo() {
  if (demoActive) exitDemo({ restore: false });
}

function renderChrome() {
  document.title = t('doc');
  $('langBtn').textContent = lang() === 'zh' ? 'EN' : '中';
  $('themeBtn').textContent = document.documentElement.dataset.theme === 'light' ? '🌙' : '☀️';
  $('themeBtn').setAttribute('aria-label', t('theme'));
  $('musicBtn').textContent = audio.musicOn ? '♫' : '♪';
  $('musicBtn').setAttribute('aria-pressed', String(audio.musicOn));
  $('musicBtn').setAttribute('aria-label', t(audio.musicOn ? 'musicOn' : 'musicOff'));
  $('soundBtn').textContent = audio.sfxOn ? '🔊' : '🔇';
  $('soundBtn').setAttribute('aria-pressed', String(audio.sfxOn));
  $('soundBtn').setAttribute('aria-label', t(audio.sfxOn ? 'sfxOn' : 'sfxOff'));
  $('tRange').setAttribute('aria-label', t('tLabel'));
  $('kRange').setAttribute('aria-label', t('kLabel'));
  for (const b of document.querySelectorAll('[data-view]')) b.setAttribute('aria-label', b.textContent.trim());
  $('coach').textContent = t(coachKey, ...coachArgs);
  renderAll();
  renderDemoCard();
  pushScene();
  requestAnimationFrame(updateInset);
}

// ------------------------------------------------------------ 3D sync
function storyTokens() {
  const s = state.story;
  const L = lang();
  return [
    { kind: 'prompt', text: SCENARIOS[s.scenario].prompt[L] },
    ...chosenWords(s).map((w) => ({ kind: 'word', text: w[L] })),
  ];
}
function pushScene() {
  if (!scene3d) return;
  const table = shownTable();
  const s = state.story;
  scene3d.setCandidates(table.words.map(word), s.scenario + ':' + table.id + ':' + s.path.slice(0, Math.min(s.path.length, STEPS - 1)).join('.'));
  pushProbs();
  scene3d.setStory(storyTokens(), isComplete(s));
  scene3d.setInspect(isComplete(s) ? s.path[STEPS - 1] : state.inspect);
}
function pushProbs() {
  if (!scene3d) return;
  scene3d.setProbs(dist().probs);
  const cmp = state.ghost ? compareSnapshot(state.ghost, state.story, { T: state.T, K: state.K }) : null;
  scene3d.setGhost(cmp && cmp.ok ? state.ghost.probs : null);
}

// ------------------------------------------------------------ actions
async function unlockAll() {
  if (unlocked) return;
  unlocked = true;
  window.cool?.stage?.('observe');
  await audio.unlock();
}
const touch = () => { handoverDemo(); lastInteract = performance.now(); unlockAll(); };

function persist() {
  if (demoActive) return;
  store.set('settings', { scenario: state.story.scenario, T: state.T, K: state.K });
  store.set('story', { scenario: state.story.scenario, path: state.story.path });
}

function clearGhost(silentKey) {
  if (!state.ghost) return;
  state.ghost = null;
  if (silentKey) setCoach(silentKey);
}

function setScenario(id) {
  if (!isScenario(id) || state.busy) return;
  if (id === state.story.scenario && !state.story.path.length) return;
  state.story = createStory(id);
  state.inspect = null;
  clearGhost();
  persist();
  audio.scenario();
  setCoach('intro', SCENARIOS[id].icon + ' ' + SCENARIOS[id].name[lang()]);
  renderAll();
  pushScene();
  window.cool?.track?.('switch-story', { scenario: id });
}

function setT(raw) {
  const v = snapTemperature(raw);
  if (v === null) return;
  if (v === state.T) return;
  state.T = v;
  audio.tune((v - 0.1) / 1.9);
  if (!tunedT) { tunedT = true; if (!state.ghost) setCoach('tunedT'); }
  renderHud(); renderCands(); renderGhostInfo();
  pushProbs();
}
function setK(raw) {
  const v = snapK(raw);
  if (v === null || v === state.K) return;
  state.K = v;
  audio.tune((v - 1) / (K_MAX - 1));
  if (!tunedK) { tunedK = true; if (!state.ghost) setCoach('tunedK'); }
  renderHud(); renderCands(); renderGhostInfo();
  pushProbs();
}

function commit(index, d, manual) {
  const w = shownTable().words[index];
  const res = advance(state.story, index, d);
  if (!res.ok) { audio.nope(); return; }
  state.story = res.story;
  state.inspect = null;
  const hadGhost = Boolean(state.ghost);
  clearGhost();
  persist();
  audio.place();
  if (isComplete(state.story)) {
    setCoach('complete');
    scene3d?.celebrate();
    window.cool?.track?.('finish-sentence', { scenario: state.story.scenario, T: state.T, K: state.K });
  } else if (hadGhost) {
    setCoach('ghostCleared');
  } else if (manual) {
    setCoach('picked', word(w));
  }
  renderAll();
  pushScene();
}

async function runPick(index, manual) {
  const d = dist();
  const w = shownTable().words[index];
  state.busy = true;
  renderControls(); renderStory(); renderInspect();
  if (!manual) setCoach('hop');
  const pct = fmtPct(d.probs[index]);
  const isLeader = index === d.top;
  try {
    if (scene3d) {
      await scene3d.sample(index, {
        word: word(w),
        direct: manual,
        onHop: (i) => audio.hop(i),
        onLand: () => {
          audio.land(index);
          if (!manual) setCoach(isLeader || d.probs[index] >= 0.2 ? 'landed' : 'landedLow', word(w), pct);
        },
      });
    } else if (!manual) {
      audio.land(index);
      setCoach('landed', word(w), pct);
    }
  } finally {
    state.busy = false;
  }
  commit(index, d, manual);
}

function sampleNext() {
  if (state.busy) { setCoach('busy'); return; }
  if (isComplete(state.story)) { resetStory(); return; }
  const d = dist();
  const index = sampleIndex(d.probs);
  sampledOnce = true;
  window.cool?.track?.('sample', { scenario: state.story.scenario, step: state.story.path.length + 1, T: state.T, K: state.K });
  runPick(index, false);
}

function chooseInspected() {
  if (state.busy || state.inspect === null || isComplete(state.story)) return;
  const d = dist();
  if (!(d.probs[state.inspect] > 0)) { audio.nope(); setCoach('cutPick'); return; }
  window.cool?.track?.('choose-word', { scenario: state.story.scenario, step: state.story.path.length + 1 });
  runPick(state.inspect, true);
}

function inspect(index) {
  if (state.busy) return;
  if (index === null || index === state.inspect) {
    state.inspect = null;
  } else {
    state.inspect = index;
    audio.pick();
    const d = dist();
    const w = shownTable().words[index];
    setCoach(d.probs[index] > 0 ? 'inspectOn' : 'cutPick', word(w));
    if (isComplete(state.story)) setCoach('inspectOn', word(w));
  }
  renderCands();
  scene3d?.setInspect(isComplete(state.story) ? state.story.path[STEPS - 1] : state.inspect);
}

function resetStory() {
  if (state.busy) return;
  state.story = createStory(state.story.scenario);
  state.inspect = null;
  clearGhost();
  persist();
  audio.scenario();
  setCoach('reset');
  renderAll();
  pushScene();
}

function stepBack() {
  if (state.busy) return;
  const res = back(state.story);
  if (!res.ok) { audio.nope(); setCoach('backNone'); return; }
  state.story = res.story;
  state.inspect = null;
  clearGhost();
  persist();
  audio.back();
  setCoach('backDone');
  renderAll();
  pushScene();
}

function toggleGhost() {
  if (state.busy || isComplete(state.story)) return;
  if (state.ghost) {
    state.ghost = null;
    audio.ghost(false);
    setCoach('ghostOff');
  } else {
    state.ghost = takeSnapshot(state.story, { T: state.T, K: state.K });
    audio.ghost(true);
    setCoach('ghostOn');
    window.cool?.track?.('lock-ghost', { T: state.T, K: state.K });
  }
  renderCands();
  renderGhostInfo();
  renderControls();
  pushProbs();
}

function record() {
  if (state.busy) return;
  const rec = makeRecord(state.story, { T: state.T, K: state.K });
  const res = addRecord(records, rec);
  if (!res.ok) {
    audio.nope();
    setCoach(res.reason === 'duplicate' ? 'duplicate' : 'tip0');
    return;
  }
  records = res.records;
  store.set('records', records);
  audio.record();
  window.cool?.track?.('record', { scenario: rec.scenario, kind: rec.kind });
  if (!completed && goalReached(records)) {
    completed = true;
    audio.cheer();
    scene3d?.celebrate();
    setCoach('done');
    window.cool?.complete?.();
    lessonOpen = true;
  } else {
    setCoach('recorded');
  }
  renderLog();
  renderLesson();
}

$('demoBtn').addEventListener('click', async () => {
  await unlockAll();
  audio.click();
  if (demoActive) exitDemo({ restore: true });
  else startDemo();
});
$('demoCloseBtn').addEventListener('click', () => {
  audio.click();
  exitDemo({ restore: true });
});
$('demoPrevBtn').addEventListener('click', () => {
  if (!demoActive || demoIndex <= 0) return;
  audio.click();
  demoAutoPaused = true;
  clearDemoTimer();
  applyDemoStep(demoIndex - 1);
});
$('demoNextBtn').addEventListener('click', () => {
  if (!demoActive) return;
  audio.click();
  if (demoIndex >= DEMO_CONFIGS.length - 1) {
    exitDemo({ restore: true });
    return;
  }
  demoAutoPaused = true;
  clearDemoTimer();
  applyDemoStep(demoIndex + 1);
});

for (const b of document.querySelectorAll('button[data-scenario]')) {
  b.addEventListener('click', () => { touch(); setScenario(b.dataset.scenario); });
}
$('tRange').addEventListener('input', (e) => { touch(); setT(Number(e.target.value) / 10); });
$('kRange').addEventListener('input', (e) => { touch(); setK(Number(e.target.value)); });
for (const id of ['tRange', 'kRange']) {
  $(id).addEventListener('change', () => {
    persist();
    window.cool?.track?.('tune', { knob: id === 'tRange' ? 'T' : 'K', T: state.T, K: state.K });
  });
}
$('sampleBtn').addEventListener('click', () => { touch(); sampleNext(); });
$('ghostBtn').addEventListener('click', () => { touch(); toggleGhost(); });
$('recordBtn').addEventListener('click', () => { touch(); record(); });
$('backBtn').addEventListener('click', () => { touch(); stepBack(); });
$('resetBtn').addEventListener('click', () => { touch(); resetStory(); });
$('chooseBtn').addEventListener('click', () => { touch(); chooseInspected(); });
$('candList').addEventListener('click', (e) => {
  const btn = e.target instanceof Element ? e.target.closest('button[data-index]') : null;
  if (!btn) return;
  touch();
  inspect(Number(btn.dataset.index));
});
$('clearBtn').addEventListener('click', () => {
  touch();
  records = [];
  store.set('records', []);
  audio.click();
  setCoach('cleared');
  renderLog();
  renderLesson();
});
$('lessonBtn').addEventListener('click', () => {
  lessonOpen = !lessonOpen;
  audio.click();
  renderLesson();
});
for (const b of document.querySelectorAll('[data-view]')) {
  b.addEventListener('click', () => {
    touch();
    audio.click();
    scene3d?.setView(b.dataset.view);
    window.cool?.track?.('view', { view: b.dataset.view });
  });
}
$('musicBtn').addEventListener('click', async () => {
  await unlockAll();
  audio.setMusic(!audio.musicOn);
  renderChrome();
});
$('soundBtn').addEventListener('click', async () => {
  await unlockAll();
  audio.setSfx(!audio.sfxOn);
  renderChrome();
});
$('langBtn').addEventListener('click', () => {
  window.cool.preferences.setLang(lang() === 'zh' ? 'en' : 'zh');
});
$('themeBtn').addEventListener('click', () => {
  window.cool.preferences.setTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
});

function onPick(index) {
  touch();
  if (index === null) return;
  inspect(index);
  if (!panelOpen && desktop.matches) { panelOpen = true; applyPanel(); }
}

// ------------------------------------------------------------ boot
try {
  scene3d = createLLMScene({ canvas: $('scene'), cssVar, onFirstInteract: unlockAll, onPick, onInteract: handoverDemo });
} catch {
  scene3d = null;
}
// exposed for automated visual checks (clicking a 3D pillar in E2E)
window.__llmScene = scene3d;
if (!scene3d) {
  $('nogl').hidden = false;
  $('scene').hidden = true;
}
addEventListener('resize', updateInset);

window.cool.bindI18n(I18N, {
  onChange({ kind, t: translate }) {
    t = translate;
    if (kind === 'theme') scene3d?.applyTheme();
    renderChrome();
  },
});
renderChrome();
applyPanel();

setInterval(() => {
  if (!nudged && !sampledOnce && performance.now() - lastInteract > 30000) {
    nudged = true;
    setCoach('nudge');
  }
}, 5000);
