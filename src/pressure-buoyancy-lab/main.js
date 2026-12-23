import { createAudio } from './audio.js';
import {
  G,
  blockSize,
  createState,
  lift,
  liquidById,
  materialById,
  maxImmersion,
  patchState,
  readings,
  release,
  stepFree,
} from './model.mjs';
import { createBuoyancyScene } from './scene.js';

const ID = 'pressure-buoyancy-lab';
const MAT_NAMES = {
  zh: { wood: '木块', ice: '冰块', aluminum: '铝块', iron: '铁块', gold: '金块' },
  en: { wood: 'Wood', ice: 'Ice', aluminum: 'Aluminium', iron: 'Iron', gold: 'Gold' },
};
const LIQ_NAMES = {
  zh: { water: '清水', oil: '食用油', brine: '浓盐水', mercury: '水银' },
  en: { water: 'Water', oil: 'Cooking oil', brine: 'Brine', mercury: 'Mercury' },
};
const I18N = {
  zh: {
    doc: '🫧 压强与浮力实验室 · KidsLab',
    back: '返回平台', title: '压强与浮力实验室',
    nogl: '浏览器暂时跑不了 3D 实验室，换一个新一点的浏览器再来观测吧。',
    hudSpring: '测力计 F_拉', hudBuoy: '浮力 = G_排', hudWeight: '物重 G', hudPressure: '液体压强 P',
    tip0: '拖「浸入深度」滑块，把物块慢慢放进溢水杯',
    tipHang: '看弹簧测力计：浸得越深，示数越小，烧杯里的水越多',
    tipFull: '物块已完全浸没：再往下放，排开的液体不再增多，浮力也不再变大',
    tipSlack: '浮力已经托住物块，细线松了，测力计示数为 0',
    tipFree: '按「松手」，看物块上浮、悬浮还是沉底',
    tipFloat: '它浮起来了！漂浮时 F_浮 = G，排开液体的重力等于物重',
    tipSink: '它沉到底了。沉底时浮力小于重力',
    tipProbe: '探头越深，液体压强越大：P = ρgh',
    modeHang: '悬挂升降', modeFree: '自由浮沉',
    btnRelease: '松手', btnLift: '提起重来',
    panelTitle: '实验面板',
    labImm: '浸入深度', labMat: '物块', labVol: '物块体积', labLiquid: '液体', labProbe: '压强探头深度 h',
    matWood: '木块', matIce: '冰块', matAl: '铝块', matIron: '铁块', matGold: '金块',
    liqWater: '清水', liqOil: '食用油', liqBrine: '浓盐水', liqMercury: '水银',
    readTitle: '现场读数',
    lessonTitle: '💡 小课堂：浮力从哪来',
    lessonText: '物块浸入液体时，排开的液体会从溢水口流进烧杯。电子秤显示的 G_排 总是等于弹簧测力计减少的示数 G − F_拉，这就是阿基米德原理：F_浮 = G_排 = ρ_液 g V_排。液体压强随深度和液体密度增大：P = ρ_液 g h。',
    footTip: '拖空白转视角 · 滚轮缩放 · 拖橙色探头改变深度',
    rowV: '排开体积 V_排', rowLoss: 'G − F_拉', rowDensity: '密度 物 / 液', rowOutcome: '松手后',
    outFloat: '漂浮', outSink: '沉底', outSuspend: '悬浮', outPending: '还没松手',
    musicOn: '关闭背景音乐', musicOff: '打开背景音乐', sfxOn: '关闭音效', sfxOff: '打开音效',
    themeDark: '切换到深色主题', themeLight: '切换到浅色主题',
    demoBtn: '完整演示', demoStop: '退出演示',
    demoWhat: '这是什么', demoPlay: '怎么玩',
    demoPrev: '上一步', demoNext: '下一步', demoDone: '开始实验',
    demoStepOf: (i, n) => '步骤 ' + i + ' / ' + n, demoClose: '结束演示',
    demoSteps: [
      {
        title: '① 认识压强与浮力实验台',
        what: '支架上挂着弹簧测力计与物块，下方是盛满液体的溢水杯与电子秤烧杯，左侧是橙色压强探头。',
        play: '拖动右侧滑块或直接拖 3D 橙色探头，顶部仪表会实时显示 F_拉、浮力 G_排 和液体压强 P。',
      },
      {
        title: '② 浸入排液：验证 F_浮 = G_排',
        what: '铝块慢慢浸入清水，排开的水流进电子秤烧杯；测力计减少的拉力 G − F_拉 恰好等于 G_排。',
        play: '完全浸没后再往下放，排开体积不再增大，浮力也就保持不变。',
      },
      {
        title: '③ 铁块竟在水银上漂起来了',
        what: '铁的密度（7.87）小于水银（13.6），切到「自由浮沉」并松手后，铁块会稳稳漂浮，F_浮 = G。',
        play: '自由组合 5 种物块和 4 种液体，先猜浮沉结果，再点「松手」验证！',
      },
      {
        title: '④ 冰块放进食用油反而沉底',
        what: '冰的密度（0.92）大于食用油（0.80），浮力托不住重力，松手后会一直沉到杯底。',
        play: '把液体换回清水或浓盐水，观察同一个冰块在不同液体里的浮沉反转。',
      },
      {
        title: '⑤ 越深压强越大：P = ρgh',
        what: '橙色压强探头越往下潜，液体压强 P 线性增大；换密度更大的液体，同深度压强也更大。',
        play: '演示完毕！现在你可以直接拖 3D 探头、改物块体积与液体，自由探索。',
      },
    ],
  },
  en: {
    doc: '🫧 Pressure & Buoyancy Lab · KidsLab',
    back: 'Back to platform', title: 'Pressure & Buoyancy Lab',
    nogl: 'WebGL is unavailable, so the 3D lab cannot start. Try a newer browser.',
    hudSpring: 'Spring F_pull', hudBuoy: 'Buoyancy = G_disp', hudWeight: 'Weight G', hudPressure: 'Pressure P',
    tip0: 'Drag the “immersion depth” slider to lower the block into the overflow can',
    tipHang: 'Watch the spring scale: deeper means a smaller reading and more water in the beaker',
    tipFull: 'Fully submerged: lowering further displaces no more liquid, so buoyancy stays the same',
    tipSlack: 'Buoyancy already holds the block up; the string is slack and the spring reads 0',
    tipFree: 'Tap “Let go” and see whether the block floats, hovers or sinks',
    tipFloat: 'It floats! When floating, buoyancy equals the weight, so G_displaced = G',
    tipSink: 'It sank to the bottom. On the bottom, buoyancy is less than the weight',
    tipProbe: 'Deeper probe, higher liquid pressure: P = ρgh',
    modeHang: 'Hanging', modeFree: 'Free float',
    btnRelease: 'Let go', btnLift: 'Lift again',
    panelTitle: 'Lab panel',
    labImm: 'Immersion depth', labMat: 'Block', labVol: 'Block volume', labLiquid: 'Liquid', labProbe: 'Probe depth h',
    matWood: 'Wood', matIce: 'Ice', matAl: 'Aluminium', matIron: 'Iron', matGold: 'Gold',
    liqWater: 'Water', liqOil: 'Cooking oil', liqBrine: 'Brine', liqMercury: 'Mercury',
    readTitle: 'Live readings',
    lessonTitle: '💡 Where buoyancy comes from',
    lessonText: 'When the block goes into the liquid, the displaced liquid spills into the beaker. The balance reading G_displaced always equals how much the spring reading drops, G − F_pull. This is Archimedes’ principle: F_b = G_displaced = ρ_liquid g V_displaced. Liquid pressure grows with depth and density: P = ρgh.',
    footTip: 'Drag empty space to orbit · scroll to zoom · drag the orange probe',
    rowV: 'Displaced V', rowLoss: 'G − F_pull', rowDensity: 'Density block / liquid', rowOutcome: 'After release',
    outFloat: 'floats', outSink: 'sinks', outSuspend: 'hovers', outPending: 'not released yet',
    musicOn: 'Mute music', musicOff: 'Unmute music', sfxOn: 'Mute sound effects', sfxOff: 'Unmute sound effects',
    themeDark: 'Switch to dark theme', themeLight: 'Switch to light theme',
    demoBtn: 'Guided Demo', demoStop: 'Exit Demo',
    demoWhat: 'What it is', demoPlay: 'How to play',
    demoPrev: 'Prev', demoNext: 'Next', demoDone: 'Explore now',
    demoStepOf: (i, n) => 'Step ' + i + ' / ' + n, demoClose: 'Close demo',
    demoSteps: [
      {
        title: '① Meet the Pressure & Buoyancy Bench',
        what: 'A spring scale holds a block over an overflow can, with an electronic balance beaker on the right and an orange pressure probe on the left.',
        play: 'Use the panel sliders or drag the 3D orange probe while watching F_pull, G_displaced and P live.',
      },
      {
        title: '② Submerge to Test F_b = G_displaced',
        what: 'As aluminium lowers into water, displaced water spills onto the balance; the drop G − F_pull always equals G_displaced.',
        play: 'Once fully submerged, going deeper displaces no extra water so buoyancy stays constant.',
      },
      {
        title: '③ Iron Floats on Mercury!',
        what: 'Iron (7.87 g/cm³) is less dense than mercury (13.6 g/cm³), so releasing it in Free Float makes it float with F_b = G.',
        play: 'Mix any of the 5 blocks and 4 liquids, predict float or sink, then tap “Let go”.',
      },
      {
        title: '④ Ice Sinks in Cooking Oil',
        what: 'Ice (0.92 g/cm³) is denser than oil (0.80 g/cm³), so buoyancy cannot hold its weight and it sinks to the bottom.',
        play: 'Switch the liquid back to water or brine to see the exact same ice block float again.',
      },
      {
        title: '⑤ Deeper Means Higher Pressure: P = ρgh',
        what: 'Lowering the orange probe increases liquid pressure linearly with depth and liquid density.',
        play: 'Demo complete! Drag the 3D probe, resize the block, and experiment freely.',
      },
    ],
  },
};

const $ = (id) => document.getElementById(id);
const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const lang = () => (document.documentElement.lang.startsWith('zh') ? 'zh' : 'en');
const t = (key) => I18N[lang()][key] ?? key;
const fmtN = (v) => v.toFixed(2) + ' N';
function fmtP(p) { return p >= 1000 ? (p / 1000).toFixed(2) + ' kPa' : p.toFixed(0) + ' Pa'; }

const audio = createAudio('kidslab.' + ID);
let state = createState();
let lab = null;
let coachKey = 'tip0';
let last = performance.now();
let settledTracked = false;

async function unlockAll() { await audio.unlock(); }

let panelOpen = matchMedia('(min-width: 761px)').matches;
function applyPanel() {
  $('panel').classList.toggle('is-collapsed', !panelOpen);
  $('panelBody').hidden = !panelOpen;
  $('panelArrow').textContent = panelOpen ? '▾' : '▸';
  $('panelHandle').setAttribute('aria-expanded', String(panelOpen));
}
$('panelHandle').addEventListener('click', () => { panelOpen = !panelOpen; applyPanel(); audio.click(); });
applyPanel();
$('lessonBtn').addEventListener('click', () => {
  const body = $('lessonBody');
  body.hidden = !body.hidden;
  $('lessonArrow').textContent = body.hidden ? '▸' : '▾';
  $('lessonBtn').setAttribute('aria-expanded', String(!body.hidden));
});
function setCoach(key) { coachKey = key; $('coach').textContent = t(key); }
function patch(p) { const r = patchState(state, p); if (r.ok) state = r.state; return r.ok; }


// ------------------------------------------------------------ guided demo
const DEMO_DURATIONS = [4.5, 5.5, 5.8, 5.2, 5.5];
let demoActive = false;
let demoStep = 0;
let demoElapsed = 0;
let lastActiveAt = performance.now();

function markActive() { lastActiveAt = performance.now(); }

function renderDemoCard() {
  const card = $('demoCard');
  const btn = $('demoBtn');
  btn.setAttribute('aria-pressed', String(demoActive));
  btn.innerHTML = (demoActive ? '⏹ ' : '▶ ') + '<span>' + t(demoActive ? 'demoStop' : 'demoBtn') + '</span>';
  card.hidden = !demoActive;
  $('coach').hidden = demoActive;
  if (!demoActive) return;
  const steps = I18N[lang()].demoSteps;
  const cur = steps[demoStep];
  $('demoBadge').textContent = I18N[lang()].demoStepOf(demoStep + 1, steps.length);
  $('demoTitle').textContent = cur.title;
  $('demoWhatText').textContent = cur.what;
  $('demoPlayText').textContent = cur.play;
  $('demoCloseBtn').setAttribute('aria-label', t('demoClose'));
  $('demoPrevBtn').disabled = demoStep === 0;
  $('demoNextBtn').textContent = t(demoStep === steps.length - 1 ? 'demoDone' : 'demoNext');
  $('demoSteps').innerHTML = steps.map((_, i) =>
    '<li class="' + (i < demoStep ? 'is-done' : i === demoStep ? 'is-now' : '') + '"></li>'
  ).join('');
}

function applyDemoStep(idx) {
  demoStep = Math.max(0, Math.min(DEMO_DURATIONS.length - 1, idx));
  demoElapsed = 0;
  settledTracked = false;
  markActive();
  if (demoStep === 0) {
    state = createState();
    setCoach('tip0');
  } else if (demoStep === 1) {
    state = createState();
    patch({ mode: 'hang', material: 'aluminum', liquid: 'water', volume: 100, immersion: 0 });
    setCoach('tipHang');
  } else if (demoStep === 2) {
    state = createState();
    patch({ mode: 'free', material: 'iron', liquid: 'mercury', volume: 100 });
    const r = release(state);
    if (r.ok) state = r.state;
    setCoach('tipFree');
  } else if (demoStep === 3) {
    state = createState();
    patch({ mode: 'free', material: 'ice', liquid: 'oil', volume: 100 });
    const r = release(state);
    if (r.ok) state = r.state;
    setCoach('tipFree');
  } else if (demoStep === 4) {
    state = createState();
    patch({ mode: 'hang', material: 'aluminum', liquid: 'water', volume: 100, immersion: 5, probe: 2 });
    setCoach('tipProbe');
  }
  render();
  renderDemoCard();
}

function startDemo() {
  unlockAll();
  audio.click();
  demoActive = true;
  applyDemoStep(0);
  window.cool?.track?.('demo-start');
}

function stopDemo() {
  if (!demoActive) return;
  demoActive = false;
  markActive();
  renderDemoCard();
}

$('demoBtn').addEventListener('click', () => {
  if (demoActive) { audio.click(); stopDemo(); } else startDemo();
});
$('demoCloseBtn').addEventListener('click', () => { audio.click(); stopDemo(); });
$('demoPrevBtn').addEventListener('click', () => {
  if (!demoActive || demoStep === 0) return;
  audio.click();
  applyDemoStep(demoStep - 1);
});
$('demoNextBtn').addEventListener('click', () => {
  if (!demoActive) return;
  audio.click();
  if (demoStep >= DEMO_DURATIONS.length - 1) stopDemo();
  else applyDemoStep(demoStep + 1);
});

for (const b of document.querySelectorAll('[data-mode]')) {
  b.addEventListener('click', () => {
    stopDemo(); markActive(); unlockAll(); audio.click();
    patch({ mode: b.dataset.mode });
    settledTracked = false;
    setCoach(state.mode === 'hang' ? 'tip0' : 'tipFree');
    window.cool?.track?.('mode-' + state.mode);
    render();
  });
}
for (const b of document.querySelectorAll('[data-mat]')) {
  b.addEventListener('click', () => { stopDemo(); markActive(); unlockAll(); audio.click(); patch({ material: b.dataset.mat }); window.cool?.track?.('change-block'); render(); });
}
for (const b of document.querySelectorAll('[data-liq]')) {
  b.addEventListener('click', () => { stopDemo(); markActive(); unlockAll(); audio.click(); patch({ liquid: b.dataset.liq }); window.cool?.track?.('change-liquid'); render(); });
}
$('immRange').addEventListener('input', () => {
  stopDemo(); markActive(); unlockAll();
  patch({ immersion: Number($('immRange').value) });
  const { height } = blockSize(state.volume);
  setCoach(state.immersion >= height ? 'tipFull' : 'tipHang');
  render();
});
$('volRange').addEventListener('input', () => { stopDemo(); markActive(); patch({ volume: Number($('volRange').value) }); render(); });
$('probeRange').addEventListener('input', () => { stopDemo(); markActive(); patch({ probe: Number($('probeRange').value) }); setCoach('tipProbe'); render(); });
$('releaseBtn').addEventListener('click', () => {
  stopDemo(); markActive(); unlockAll(); audio.drop?.();
  const r = release(state);
  if (r.ok) state = r.state;
  settledTracked = false;
  window.cool?.track?.('release');
  render();
});
$('liftBtn').addEventListener('click', () => {
  stopDemo(); markActive(); unlockAll(); audio.click();
  state = lift(state).state;
  settledTracked = false;
  setCoach('tipFree');
  render();
});

$('musicBtn').addEventListener('click', async () => { await unlockAll(); audio.setMusic(!audio.musicOn); renderChrome(); });
$('soundBtn').addEventListener('click', async () => { await unlockAll(); audio.setSfx(!audio.sfxOn); renderChrome(); });
$('langBtn').addEventListener('click', () => { window.cool.preferences.setLang(lang() === 'zh' ? 'en' : 'zh'); });
$('themeBtn').addEventListener('click', () => {
  window.cool.preferences.setTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
});
document.addEventListener('pointerdown', () => { unlockAll(); }, { once: true, capture: true });

function renderChrome() {
  $('musicBtn').setAttribute('aria-pressed', String(audio.musicOn));
  $('soundBtn').setAttribute('aria-pressed', String(audio.sfxOn));
  $('soundBtn').textContent = audio.sfxOn ? '🔊' : '🔇';
  $('musicBtn').setAttribute('aria-label', t(audio.musicOn ? 'musicOn' : 'musicOff'));
  $('soundBtn').setAttribute('aria-label', t(audio.sfxOn ? 'sfxOn' : 'sfxOff'));
  const dark = document.documentElement.dataset.theme === 'dark';
  $('themeBtn').textContent = dark ? '🌙' : '☀️';
  $('themeBtn').setAttribute('aria-label', t(dark ? 'themeLight' : 'themeDark'));
  $('langBtn').textContent = lang() === 'zh' ? 'EN' : '中';
}

function render() {
  const L = lang();
  for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === state.mode));
  for (const b of document.querySelectorAll('[data-mat]')) b.setAttribute('aria-pressed', String(b.dataset.mat === state.material));
  for (const b of document.querySelectorAll('[data-liq]')) b.setAttribute('aria-pressed', String(b.dataset.liq === state.liquid));
  const hang = state.mode === 'hang';
  $('freeRow').hidden = hang;
  $('immGroup').hidden = !hang;
  const maxImm = maxImmersion(state.volume);
  $('immRange').max = maxImm.toFixed(1);
  $('immRange').value = String(state.immersion);
  $('immVal').textContent = state.immersion.toFixed(1) + ' cm';
  $('volRange').value = String(state.volume);
  $('volVal').textContent = state.volume.toFixed(0) + ' cm³';
  $('probeRange').value = String(state.probe);
  $('probeVal').textContent = state.probe.toFixed(1) + ' cm';
  const rhoO = materialById(state.material).density;
  const rhoL = liquidById(state.liquid).density;
  $('matVal').textContent = MAT_NAMES[L][state.material] + ' · ' + rhoO.toFixed(2) + ' g/cm³';
  $('liqVal').textContent = LIQ_NAMES[L][state.liquid] + ' · ' + rhoL.toFixed(1) + ' g/cm³';
  $('coach').textContent = t(coachKey);
  renderReadings();
  renderChrome();
  renderDemoCard();
}

function renderReadings() {
  const r = readings(state);
  $('springChip').style.visibility = state.mode === 'hang' ? '' : 'hidden';
  $('springVal').textContent = r.spring === null ? '—' : fmtN(r.spring);
  $('buoyVal').textContent = fmtN(r.buoyancy);
  $('weightVal').textContent = fmtN(r.weight);
  $('pressureVal').textContent = fmtP(r.pressure);
  const rhoO = materialById(state.material).density;
  const rhoL = liquidById(state.liquid).density;
  const rows = [
    [t('rowV'), r.displacedVolume.toFixed(1) + ' cm³'],
    [t('rowDensity'), rhoO.toFixed(2) + ' / ' + rhoL.toFixed(1)],
  ];
  if (state.mode === 'hang') rows.splice(1, 0, [t('rowLoss'), fmtN(r.apparentLoss)]);
  else {
    const out = !state.released ? 'outPending' : r.outcome === 'float' ? 'outFloat' : r.outcome === 'sink' ? 'outSink' : 'outSuspend';
    rows.push([t('rowOutcome'), t(out)]);
  }
  $('readList').innerHTML = rows.map(([a, b]) => '<li><span>' + a + '</span><span>' + b + '</span></li>').join('');
}

try {
  lab = createBuoyancyScene({
    canvas: $('scene'),
    cssVar,
    onFirstInteract: () => { markActive(); unlockAll(); },
    onProbeDrag: (h) => { stopDemo(); markActive(); patch({ probe: Math.round(h * 2) / 2 }); setCoach('tipProbe'); render(); },
  });
} catch (err) {
  console.warn(err);
  lab = null;
}
window.__buoy = {
  state: () => ({ ...state }),
  readings: () => readings(state),
  stats: () => lab?.stats?.() ?? null,
  probeScreen: () => lab?.probeScreen?.() ?? null,
  demo: () => ({ active: demoActive, step: demoStep }),
};
if (!lab) { $('nogl').hidden = false; $('scene').hidden = true; }

let hudTick = 0;
let lastRenderAt = 0;
let pointerDown = false;
$('scene').addEventListener('pointerdown', () => { pointerDown = true; markActive(); });
window.addEventListener('pointerup', () => { pointerDown = false; markActive(); });
$('scene').addEventListener('wheel', () => { markActive(); }, { passive: true });

function tick(now) {
  if (document.hidden) {
    last = now;
    requestAnimationFrame(tick);
    return;
  }
  const rawDt = Math.min(0.25, Math.max(0, (now - last) / 1000));
  const dt = Math.min(0.05, rawDt);
  last = now;
  if (demoActive) {
    demoElapsed += dt;
    if (demoStep === 1) {
      const k = Math.min(1, demoElapsed / 3.2);
      const imm = Math.round(k * 65) / 10;
      if (imm !== state.immersion) {
        patch({ immersion: imm });
        $('immRange').value = String(state.immersion);
        $('immVal').textContent = state.immersion.toFixed(1) + ' cm';
      }
    } else if (demoStep === 4) {
      const k = Math.min(1, demoElapsed / 3.2);
      const p = Math.round((2 + k * 12) * 2) / 2;
      if (p !== state.probe) {
        patch({ probe: p });
        $('probeRange').value = String(state.probe);
        $('probeVal').textContent = state.probe.toFixed(1) + ' cm';
      }
    }
    if (demoStep < DEMO_DURATIONS.length - 1 && demoElapsed >= DEMO_DURATIONS[demoStep]) {
      applyDemoStep(demoStep + 1);
    }
  }
  if (state.mode === 'free' && state.released) {
    let rem = rawDt;
    while (rem > 1e-4) {
      const sub = Math.min(0.04, rem);
      rem -= sub;
      const r = stepFree(state, sub);
      if (!r.ok) break;
      state = r.state;
      for (const ev of r.events) {
        if (ev.type === 'splash') { lab?.splash?.(); audio.bounce?.(1); }
      }
      if (!settledTracked && Math.abs(state.velocity) < 0.05 && (state.bottom || state.depth > 0)) {
        settledTracked = true;
        const out = readings(state).outcome;
        setCoach(out === 'sink' ? 'tipSink' : 'tipFloat');
        window.cool?.complete?.();
      }
    }
  }
  const busy = demoActive || pointerDown || (state.mode === 'free' && state.released && !settledTracked)
    || (now - lastActiveAt) < 1600;
  if (busy || (now - lastRenderAt) >= 110) {
    lastRenderAt = now;
    lab?.update(state, dt, lang());
    lab?.render();
  }
  hudTick += dt;
  if (hudTick > 0.08) { hudTick = 0; renderReadings(); }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

window.cool.bindI18n(I18N, {
  onChange({ kind }) {
    if (kind === 'theme') lab?.applyTheme();
    render();
  },
});
window.cool?.stage?.('observe');
render();
