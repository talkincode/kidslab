import {
  NOTE_PRESETS,
  SOURCES,
  STORAGE_KEY,
  addObservation,
  clearObservations,
  computeMetrics,
  createInitialState,
  deserializeState,
  sampleWaveform,
  serializeState,
  setAmplitude,
  setFrequency,
  setMuted,
  setSource,
  setTemp,
  setVacuum,
  setWaveform,
} from './model.mjs';
import { createWaveAudio } from './audio.js';
import { createWaveBandScene } from './scene.js';

const $ = (id) => document.getElementById(id);

const DEMO_STEP_MS = 7000;

const TEXT = {
  zh: {
    title: '声波乐团',
    back: '返回平台',
    demoBtn: '完整演示',
    demoRunning: '演示中',
    fallback: '当前设备暂不支持 WebGL 3D 视图，仍可使用右侧面板调节频率、振幅、波形与真空罩并试听声波。',
    hudFreq: '频率 f',
    hudLambda: '波长 λ',
    hudLoud: '响度',
    hudMed: '传播介质',
    medAir: (v) => `空气 · ${v} m/s`,
    medVac: '真空 · 0 传声',
    viewOverview: '立体',
    viewWave: '纵波特写',
    viewScope: '示波正视',
    viewSource: '声源特写',
    panelBtn: '声学控制台',
    secSource: '3D 声源乐器',
    secWave: '波形（音色）',
    secNotes: '快捷音阶（音调）',
    srcFork: '🔔 音叉',
    srcString: '🎸 吉他弦',
    srcDrum: '🔊 扬声器',
    waveSine: '正弦',
    waveTri: '三角',
    waveSq: '方波',
    waveSaw: '锯齿',
    lblFreq: '频率 f（音调）',
    lblAmp: '振幅 A（响度）',
    lblTemp: '气温 T（声速 v）',
    vacOff: '罩上真空罩',
    vacOn: '撤去真空罩（恢复空气）',
    btnPulse: '试听一拍',
    btnPlay: '持续发声',
    btnStop: '停止发声',
    secLog: '声波实验记录',
    btnRecord: '📌 记录',
    btnClear: '清空',
    emptyLog: '调节频率、振幅或真空罩后，点击「记录」保存对比数据',
    demoTagWhat: '这是什么',
    demoTagPlay: '怎么玩',
    demoPrev: '← 上一步',
    demoNext: '下一步 →',
    demoDone: '完成演示',
    stepBadge: (i, n) => `步骤 ${i} / ${n}`,
    demoSteps: [
      {
        title: '认识 3D 声学舞台：振动产生声波',
        what: '左侧音叉正在振动，把能量传给中间通道里的 288 颗空气分子，形成一疏一密的纵波传向右侧麦克风；上方发光带同步画出横波示波图。',
        play: '拖动画面可以 360° 旋转观察，也可以点击底部视角按钮拉近看声源、纵波或示波带。',
        view: 'overview',
        patch: { source: 'fork', waveform: 'sine', frequencyHz: 440, amplitude: 65, tempC: 20, vacuum: false },
      },
      {
        title: '改变频率看音调与波长（v = λ · f）',
        what: '频率升到 523 Hz（高音 C5）后，空气声速仍为 343 m/s，因此波长 λ 从 0.78 m 缩短到 0.66 m，上方金色 λ 标尺明显变窄、波峰更密。',
        play: '演示结束后，点右侧 C4–C5 音阶按钮或拖动频率滑块，听音调高低变化并对比 λ 长度。',
        view: 'scope',
        patch: { source: 'fork', waveform: 'sine', frequencyHz: 523, amplitude: 72, tempC: 20, vacuum: false },
      },
      {
        title: '改变振幅看响度与疏密对比',
        what: '把振幅拉高到 95%（约 88 dB），空气分子来回摆动幅度更大，金色压缩区与蓝色稀疏区对比更强烈，右侧麦克风 LED 电平柱直冲高位。',
        play: '拖动右侧「振幅 A」滑块从 0% 到 100%，观察响度变大时波长与音调其实保持不变。',
        view: 'wave',
        patch: { source: 'fork', waveform: 'sine', frequencyHz: 330, amplitude: 95, tempC: 20, vacuum: false },
      },
      {
        title: '切换乐器与波形认识音色差异',
        what: '同样发出 262 Hz（C4），扬声器的方波比音叉正弦波含有更多奇次泛音，所以上方波形变成平顶方波，听起来音色更明亮厚实。',
        play: '在右侧切换「音叉 / 吉他弦 / 扬声器」或 4 种波形，点击「试听一拍」对比不同音色。',
        view: 'source',
        patch: { source: 'drum', waveform: 'square', frequencyHz: 262, amplitude: 80, tempC: 20, vacuum: false },
      },
      {
        title: '罩上真空罩：真空不能传声',
        what: '真空罩抽走空气后，左侧音叉仍在振动，但通道里没有了空气分子传递振动，纵波与示波带瞬间归零、麦克风电平全灭。',
        play: '点击「撤去真空罩」恢复空气，随时点击「记录」把不同频率和介质的实验数据存下来对比！',
        view: 'overview',
        patch: { source: 'fork', waveform: 'sine', frequencyHz: 440, amplitude: 75, tempC: 20, vacuum: true },
      },
    ],
  },
  en: {
    title: 'Wave Band',
    back: 'Home',
    demoBtn: 'Guided Demo',
    demoRunning: 'Running',
    fallback: 'WebGL 3D view is unavailable on this device. You can still control frequency, amplitude, waveform, vacuum jar, and audio on the right panel.',
    hudFreq: 'Freq f',
    hudLambda: 'Wavelength λ',
    hudLoud: 'Loudness',
    hudMed: 'Medium',
    medAir: (v) => `Air · ${v} m/s`,
    medVac: 'Vacuum · 0 dB',
    viewOverview: '3D Stage',
    viewWave: 'Longitudinal',
    viewScope: 'Scope View',
    viewSource: 'Source Close-up',
    panelBtn: 'Acoustic Console',
    secSource: '3D Sound Source',
    secWave: 'Waveform (Timbre)',
    secNotes: 'Note Presets (Pitch)',
    srcFork: '🔔 Fork',
    srcString: '🎸 String',
    srcDrum: '🔊 Speaker',
    waveSine: 'Sine',
    waveTri: 'Tri',
    waveSq: 'Square',
    waveSaw: 'Saw',
    lblFreq: 'Frequency f (Pitch)',
    lblAmp: 'Amplitude A (Loudness)',
    lblTemp: 'Air Temp T (Speed v)',
    vacOff: 'Seal Vacuum Bell Jar',
    vacOn: 'Release Vacuum (Restore Air)',
    btnPulse: 'Play Beat',
    btnPlay: 'Continuous',
    btnStop: 'Stop Tone',
    secLog: 'Lab Observations',
    btnRecord: '📌 Log',
    btnClear: 'Clear',
    emptyLog: 'Adjust frequency, amplitude, or vacuum, then click Log to compare.',
    demoTagWhat: 'What it is',
    demoTagPlay: 'How to play',
    demoPrev: '← Prev',
    demoNext: 'Next →',
    demoDone: 'Finish',
    stepBadge: (i, n) => `Step ${i} / ${n}`,
    demoSteps: [
      {
        title: 'Explore the 3D Stage: Vibrations Make Sound',
        what: 'The tuning fork on the left vibrates 288 air molecules in longitudinal compressions and rarefactions toward the mic, while the glowing ribbon displays the wave.',
        play: 'Drag to orbit the 3D stage or click the view presets below to inspect the source, air tunnel, or oscilloscope.',
        view: 'overview',
        patch: { source: 'fork', waveform: 'sine', frequencyHz: 440, amplitude: 65, tempC: 20, vacuum: false },
      },
      {
        title: 'Frequency Controls Pitch & Wavelength (v = λf)',
        what: 'Raising frequency to 523 Hz (C5) while air speed stays 343 m/s shrinks wavelength λ from 0.78 m to 0.66 m—watch the gold λ caliper tighten.',
        play: 'After the demo, tap C4–C5 presets or slide Frequency to hear pitch rise as λ shortens.',
        view: 'scope',
        patch: { source: 'fork', waveform: 'sine', frequencyHz: 523, amplitude: 72, tempC: 20, vacuum: false },
      },
      {
        title: 'Amplitude Controls Loudness & Compression',
        what: 'At 95% amplitude (~88 dB), air molecules swing farther, gold compressions glow brighter, and the mic LED bar climbs high.',
        play: 'Drag Amplitude from 0% to 100% and notice that loudness changes while pitch and wavelength stay fixed.',
        view: 'wave',
        patch: { source: 'fork', waveform: 'sine', frequencyHz: 330, amplitude: 95, tempC: 20, vacuum: false },
      },
      {
        title: 'Instruments & Waveforms Shape Timbre',
        what: 'Even at the same 262 Hz (C4), a speaker square wave packs rich odd harmonics, transforming both the 3D ribbon shape and its tone color.',
        play: 'Switch between Fork, String, and Speaker or the 4 waveforms and click Play Beat to compare timbre.',
        view: 'source',
        patch: { source: 'drum', waveform: 'square', frequencyHz: 262, amplitude: 80, tempC: 20, vacuum: false },
      },
      {
        title: 'Vacuum Bell Jar: No Medium, No Sound',
        what: 'Pumping out the air leaves the fork vibrating inside, yet without air molecules the longitudinal wave vanishes and the mic meter drops to zero.',
        play: 'Toggle the vacuum jar back to air and click Log to save side-by-side acoustic measurements!',
        view: 'overview',
        patch: { source: 'fork', waveform: 'sine', frequencyHz: 440, amplitude: 75, tempC: 20, vacuum: true },
      },
    ],
  },
};

let lang = document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';
let theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
let currentView = 'overview';

// Load persisted state safely
let state = createInitialState();
try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) state = deserializeState(saved);
} catch { /* ignore private mode */ }

const audio = createWaveAudio();

// Guided demo state
let demoActive = false;
let demoStep = 0;
let demoTimer = null;
let demoAutoPaused = false;
let preDemoState = null;
let preDemoView = 'overview';

function persist() {
  if (demoActive) return; // Never pollute storage during guided demo
  try {
    localStorage.setItem(STORAGE_KEY, serializeState(state));
  } catch { /* ignore quota */ }
}

const sceneCtrl = createWaveBandScene($('waveBandScene'), {
  onUserInteract() {
    if (demoActive) stopDemo(true);
  },
});

if (!sceneCtrl) {
  $('nogl').hidden = false;
}

// Build C4–C5 preset note buttons
const notesGroup = $('notesGroup');
for (const preset of NOTE_PRESETS) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'note-btn';
  btn.dataset.hz = String(preset.hz);
  btn.innerHTML = `${preset.id}<span>${preset.solfege}</span>`;
  btn.addEventListener('click', () => {
    handoffIfDemo();
    state = setFrequency(state, preset.hz);
    syncUI();
    persist();
    audio.playPulse(state, 420);
  });
  notesGroup.appendChild(btn);
}

function handoffIfDemo() {
  if (demoActive) stopDemo(false);
}

function setView(viewName) {
  currentView = viewName;
  document.querySelectorAll('.views__btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.view === viewName);
  });
  if (sceneCtrl) sceneCtrl.setView(viewName);
}

function updateMiniOscilloscope() {
  const pts = sampleWaveform(state, 64, 0);
  const polyline = pts
    .map(({ x, y }) => `${(x * 110).toFixed(1)},${(17 - y * 13).toFixed(1)}`)
    .join(' ');
  $('hudWaveLine').setAttribute('points', polyline);
}

function renderObservations() {
  const list = $('obsList');
  list.innerHTML = '';
  const t = TEXT[lang];
  if (!state.observations.length) {
    const empty = document.createElement('li');
    empty.className = 'obs-item obs-item--empty';
    empty.textContent = t.emptyLog;
    list.appendChild(empty);
    return;
  }
  for (const obs of state.observations) {
    const li = document.createElement('li');
    li.className = 'obs-item';
    const srcName = SOURCES[obs.source]?.name[lang] || obs.source;
    const medText = obs.vacuum ? (lang === 'zh' ? '真空 0dB' : 'Vac 0dB') : `${obs.loudnessDb}dB`;
    li.innerHTML = `<span><b>${srcName}</b> · ${obs.frequencyHz}Hz (${obs.note})</span><span>λ=${obs.wavelengthM.toFixed(2)}m · ${medText}</span>`;
    list.appendChild(li);
  }
}

function syncUI() {
  const t = TEXT[lang];
  const m = computeMetrics(state);

  // HUD
  $('hudFreq').textContent = `${state.frequencyHz} Hz · ${m.note.label}`;
  $('hudLambda').textContent = `${m.wavelengthM.toFixed(2)} m`;
  $('hudLoud').textContent = `${m.loudnessDb} dB`;
  $('hudMedium').textContent = state.vacuum ? t.medVac : t.medAir(m.speedMs);
  $('hudMediumChip').classList.toggle('is-vacuum', state.vacuum);
  updateMiniOscilloscope();

  // Source & waveform buttons
  document.querySelectorAll('#sourceGroup .seg__btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.source === state.source);
  });
  document.querySelectorAll('#waveGroup .seg__btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.wave === state.waveform);
  });
  $('timbreHint').textContent = SOURCES[state.source].timbre[lang];
  $('periodReadout').textContent = `T = ${m.periodMs.toFixed(2)} ms`;
  $('noteReadout').textContent = `${m.note.label} · ${state.frequencyHz} Hz`;

  // Note buttons active highlight (within 4 Hz)
  document.querySelectorAll('#notesGroup .note-btn').forEach((btn) => {
    const hz = Number(btn.dataset.hz);
    btn.classList.toggle('is-active', Math.abs(hz - state.frequencyHz) <= 4);
  });

  // Sliders
  $('freqRange').value = String(state.frequencyHz);
  $('freqVal').textContent = `${state.frequencyHz} Hz`;
  $('ampRange').value = String(state.amplitude);
  $('ampVal').textContent = `${state.amplitude}%`;
  $('tempRange').value = String(state.tempC);
  $('tempVal').textContent = `${state.tempC} °C · ${m.speedMs} m/s`;

  // Vacuum button
  const vacBtn = $('vacuumBtn');
  vacBtn.setAttribute('aria-pressed', String(state.vacuum));
  vacBtn.innerHTML = state.vacuum
    ? `💨 <span>${t.vacOn}</span>`
    : `🧪 <span>${t.vacOff}</span>`;

  // Mute button
  const muteBtn = $('muteBtn');
  muteBtn.setAttribute('aria-pressed', String(state.muted));
  muteBtn.textContent = state.muted ? '🔇' : '🔊';

  // Continuous play button
  const playBtn = $('playToggleBtn');
  const playing = audio.isContinuous();
  playBtn.setAttribute('aria-pressed', String(playing));
  playBtn.innerHTML = playing ? `⏹ <span>${t.btnStop}</span>` : `▶ <span>${t.btnPlay}</span>`;

  renderObservations();

  // Push to 3D scene & continuous audio
  if (sceneCtrl) sceneCtrl.setState(state);
  audio.updateContinuous(state);
}

function applyI18n() {
  const t = TEXT[lang];
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = `🎸 ${t.title} · KidsLab`;
  $('langBtn').textContent = lang === 'zh' ? 'EN' : '中文';
  document.querySelectorAll('[data-t]').forEach((el) => {
    const key = el.dataset.t;
    if (typeof t[key] === 'string') el.textContent = t[key];
  });
  if (demoActive) {
    $('demoBtn').innerHTML = `⏹ <span>${t.demoRunning}</span>`;
    renderDemoCard();
  } else {
    $('demoBtn').innerHTML = `▶ <span>${t.demoBtn}</span>`;
  }
  syncUI();
}

function applyTheme(nextTheme) {
  theme = nextTheme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  $('themeBtn').textContent = theme === 'dark' ? '☀️' : '🌙';
  if (sceneCtrl) sceneCtrl.setTheme(theme);
  try { localStorage.setItem('kidslab.theme', theme); } catch { /* ignore */ }
}

// =========================================================
// 5-Step Guided Demo (kidslab-3d compliant)
// =========================================================
function renderDemoCard() {
  const t = TEXT[lang];
  const steps = t.demoSteps;
  const step = steps[demoStep];
  $('demoStepBadge').textContent = t.stepBadge(demoStep + 1, steps.length);
  $('demoTitle').textContent = step.title;
  $('demoWhat').textContent = step.what;
  $('demoPlay').textContent = step.play;
  $('demoPrevBtn').disabled = demoStep === 0;
  $('demoNextBtn').textContent = demoStep === steps.length - 1 ? t.demoDone : t.demoNext;
  const bars = $('demoProgress').querySelectorAll('li');
  bars.forEach((li, idx) => {
    li.classList.toggle('is-active', idx === demoStep);
    li.classList.toggle('is-done', idx < demoStep);
  });
}

function applyDemoStep(index) {
  const steps = TEXT[lang].demoSteps;
  demoStep = Math.max(0, Math.min(steps.length - 1, index));
  const step = steps[demoStep];
  state = {
    ...state,
    ...step.patch,
    observations: preDemoState ? preDemoState.observations : state.observations,
  };
  setView(step.view);
  renderDemoCard();
  syncUI();
}

function scheduleDemoAdvance() {
  clearTimeout(demoTimer);
  if (!demoActive || demoAutoPaused) return;
  demoTimer = setTimeout(() => {
    if (!demoActive || demoAutoPaused) return;
    if (demoStep < TEXT[lang].demoSteps.length - 1) {
      applyDemoStep(demoStep + 1);
      scheduleDemoAdvance();
    } else {
      stopDemo(true);
    }
  }, DEMO_STEP_MS);
}

function startDemo() {
  if (demoActive) {
    stopDemo(true);
    return;
  }
  audio.stopContinuous();
  preDemoState = structuredClone(state);
  preDemoView = currentView;
  demoActive = true;
  demoAutoPaused = false;
  $('demoBtn').setAttribute('aria-pressed', 'true');
  $('demoBtn').innerHTML = `⏹ <span>${TEXT[lang].demoRunning}</span>`;
  $('demoCard').hidden = false;
  // Close mobile drawer so demo card stays clean and visible
  $('panel').classList.remove('is-open');
  $('panelToggle').setAttribute('aria-expanded', 'false');
  applyDemoStep(0);
  scheduleDemoAdvance();
}

function stopDemo(restoreState = true) {
  if (!demoActive) return;
  demoActive = false;
  demoAutoPaused = false;
  clearTimeout(demoTimer);
  $('demoCard').hidden = true;
  $('demoBtn').setAttribute('aria-pressed', 'false');
  $('demoBtn').innerHTML = `▶ <span>${TEXT[lang].demoBtn}</span>`;
  if (restoreState && preDemoState) {
    state = preDemoState;
    setView(preDemoView);
    syncUI();
  }
  preDemoState = null;
}

// =========================================================
// Event Wiring
// =========================================================
$('demoBtn').addEventListener('click', startDemo);
$('demoCloseBtn').addEventListener('click', () => stopDemo(true));
$('demoPrevBtn').addEventListener('click', () => {
  if (!demoActive || demoStep <= 0) return;
  demoAutoPaused = true;
  clearTimeout(demoTimer);
  applyDemoStep(demoStep - 1);
});
$('demoNextBtn').addEventListener('click', () => {
  if (!demoActive) return;
  demoAutoPaused = true;
  clearTimeout(demoTimer);
  if (demoStep < TEXT[lang].demoSteps.length - 1) {
    applyDemoStep(demoStep + 1);
  } else {
    stopDemo(true);
  }
});

$('themeBtn').addEventListener('click', () => {
  applyTheme(theme === 'dark' ? 'light' : 'dark');
});

$('langBtn').addEventListener('click', () => {
  lang = lang === 'zh' ? 'en' : 'zh';
  try { localStorage.setItem('kidslab.lang', lang); } catch { /* ignore */ }
  applyI18n();
});

$('muteBtn').addEventListener('click', () => {
  state = setMuted(state, !state.muted);
  syncUI();
  persist();
});

document.querySelectorAll('.views__btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    handoffIfDemo();
    setView(btn.dataset.view);
  });
});

$('panelToggle').addEventListener('click', () => {
  const open = $('panel').classList.toggle('is-open');
  $('panelToggle').setAttribute('aria-expanded', String(open));
});

document.querySelectorAll('#sourceGroup .seg__btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    handoffIfDemo();
    state = setSource(state, btn.dataset.source, true);
    syncUI();
    persist();
    audio.playPulse(state, 420);
  });
});

document.querySelectorAll('#waveGroup .seg__btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    handoffIfDemo();
    state = setWaveform(state, btn.dataset.wave);
    syncUI();
    persist();
    audio.playPulse(state, 360);
  });
});

$('freqRange').addEventListener('input', (e) => {
  handoffIfDemo();
  state = setFrequency(state, Number(e.target.value));
  syncUI();
  persist();
});

$('ampRange').addEventListener('input', (e) => {
  handoffIfDemo();
  state = setAmplitude(state, Number(e.target.value));
  syncUI();
  persist();
});

$('tempRange').addEventListener('input', (e) => {
  handoffIfDemo();
  state = setTemp(state, Number(e.target.value));
  syncUI();
  persist();
});

$('vacuumBtn').addEventListener('click', () => {
  handoffIfDemo();
  state = setVacuum(state, !state.vacuum);
  syncUI();
  persist();
});

$('pulseBtn').addEventListener('click', () => {
  handoffIfDemo();
  audio.playPulse(state, 520);
});

$('playToggleBtn').addEventListener('click', () => {
  handoffIfDemo();
  if (audio.isContinuous()) {
    audio.stopContinuous();
  } else {
    audio.startContinuous(state);
  }
  syncUI();
});

$('recordBtn').addEventListener('click', () => {
  handoffIfDemo();
  state = addObservation(state);
  syncUI();
  persist();
});

$('clearLogBtn').addEventListener('click', () => {
  handoffIfDemo();
  state = clearObservations(state);
  syncUI();
  persist();
});

window.addEventListener('pagehide', () => {
  audio.stopContinuous();
});

// Initialize theme, i18n, and UI
applyTheme(theme);
applyI18n();
