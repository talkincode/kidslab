// Sensor Principles Lab — UI Controller, Bilingual i18n, 5-Step Guided Demo & 3D Sync
import {
  SENSORS,
  CHAIN_STAGES,
  V_REF,
  createInitialState,
  evaluateSignalChain,
  generateWaveformSamples,
} from './model.mjs';
import { createAudio } from './audio.js';
import { createScene } from './scene.js';

const I18N = {
  zh: {
    title: '传感器原理实验室',
    noWebgl: '需要开启 WebGL 才能加载 3D 传感器原理实验台。',
    demoBtn: '完整演示',
    demoBtnShort: '演示',
    demoStopShort: '退出',
    demoStop: '退出演示',
    xrayBtn: '微距透视',
    xrayBtnShort: '透视',
    xrayCloseShort: '合上',
    tagWhat: '这是什么',
    tagHow: '怎么玩',
    prev: '上一步',
    next: '下一步',
    finish: '完成演示',
    panelTitle: '传感实验台控制',
    camOverview: '全景信号链',
    camSensor: '传感器微距',
    camAdc: 'ADC 转换台',
    camActuator: '执行器联动',
    tabSensors: '五大传感器',
    tabAdc: 'ADC 实验室',
    tabTrigger: '阈值联动',
    sLdr: '光敏电阻',
    sNtc: 'NTC 温度',
    sUltra: '超声波测距',
    sVoc: 'VOC 气体',
    sMems: 'MEMS 倾角',
    toggleXray: '开启微距透视 (X-Ray)',
    closeXray: '合上外壳 (关闭透视)',
    analogVolt: '模拟输出电压',
    click3dHint: '点击 3D 环节可切换',
    adcResolution: 'ADC 量化位宽',
    legAnalog: '连续模拟波',
    legQuant: 'ADC 阶梯波',
    lsbLabel: '最小步长 (1 LSB)',
    codeLabel: '数字编码 / 量化电压',
    binaryLabel: '二进制比特流',
    thresholdLabel: '触发阈值 (Threshold)',
    testTrigger: '⚡ 模拟触发执行器',
    testNormal: '🌿 恢复正常状态',
    filterOn: '平滑滤波：已开启（降噪）',
    filterOff: '平滑滤波：已关闭（原始噪声）',
    metricResistance: '敏感元件电阻',
    metricEcho: '声波往返飞行时间',
    metricCap: '差分电容 / 重力分量',
    actIdle: '执行器待机',
    actLampOn: '智能照明灯已点亮',
    actBuzzerOn: '蜂鸣警示灯报警中',
    actFanOn: '排风散热扇全速运转',
    levelsUnit: '级',
    stepFmt: (i, n) => `步骤 ${i} / ${n}`,
    trigIdleHead: '🟢 MCU 判定：未达阈值（执行器待机）',
    trigActiveHead: '🚨 MCU 判定：已达到触发阈值（执行器启动）',
    trigDesc: (qty, val, unit, th, actName, on) =>
      `当前${qty}为 ${val} ${unit}，设定阈值 ${th} ${unit}。MCU 将 ADC 数字读数与阈值比对后，${on ? `立即驱动「${actName}」动作。` : `保持「${actName}」待机。`}`,
  },
  en: {
    title: 'Sensor Principles Lab',
    noWebgl: 'WebGL is required to run the 3D Sensor Principles Lab.',
    demoBtn: 'Guided Demo',
    demoBtnShort: 'Demo',
    demoStopShort: 'Exit',
    demoStop: 'Exit Demo',
    xrayBtn: 'X-Ray',
    xrayBtnShort: 'X-Ray',
    xrayCloseShort: 'Close',
    tagWhat: 'What is it',
    tagHow: 'How to play',
    prev: 'Prev',
    next: 'Next',
    finish: 'Finish',
    panelTitle: 'Workbench Controls',
    camOverview: 'Full Chain',
    camSensor: 'Sensor Macro',
    camAdc: 'ADC Console',
    camActuator: 'Actuator',
    tabSensors: '5 Sensors',
    tabAdc: 'ADC Lab',
    tabTrigger: 'Thresholds',
    sLdr: 'LDR Light',
    sNtc: 'NTC Temp',
    sUltra: 'Ultrasonic',
    sVoc: 'VOC Gas',
    sMems: 'MEMS Tilt',
    toggleXray: 'Open Micro X-Ray',
    closeXray: 'Close Casing',
    analogVolt: 'Analog Voltage',
    click3dHint: 'Click 3D stages',
    adcResolution: 'ADC Bit Depth',
    legAnalog: 'Analog Signal',
    legQuant: 'ADC Quantized',
    lsbLabel: 'Step Size (1 LSB)',
    codeLabel: 'Digital Code / Voltage',
    binaryLabel: 'Binary Bitstream',
    thresholdLabel: 'Trigger Threshold',
    testTrigger: '⚡ Simulate Trigger',
    testNormal: '🌿 Reset Normal',
    filterOn: 'Smoothing Filter: ON',
    filterOff: 'Smoothing Filter: OFF (Noisy)',
    metricResistance: 'Sensing Resistance',
    metricEcho: 'Echo Time-of-Flight',
    metricCap: 'Diff. Cap / Gravity',
    actIdle: 'Actuator Idle',
    actLampOn: 'Smart Lamp ON',
    actBuzzerOn: 'Warning Beacon ON',
    actFanOn: 'Cooling/Exhaust Fan ON',
    levelsUnit: 'levels',
    stepFmt: (i, n) => `Step ${i} / ${n}`,
    trigIdleHead: '🟢 MCU Decision: Safe / Idle',
    trigActiveHead: '🚨 MCU Decision: Threshold Triggered!',
    trigDesc: (qty, val, unit, th, actName, on) =>
      `Current ${qty}: ${val} ${unit} vs threshold ${th} ${unit}. After comparing the ADC code, MCU ${on ? `activates ${actName}.` : `keeps ${actName} idle.`}`,
  },
};

const DEMO_STEPS = [
  {
    cam: 'overview',
    tab: 'sensors',
    title: { zh: '四级传感信号链全景 · 光敏电阻', en: '4-Stage Signal Chain · LDR Light' },
    what: {
      zh: '实验台从左到右呈现完整物联网信号链：物理激励 → 传感器敏感元件 → ADC 模数转换 → MCU 决策执行器。此刻光子正照射光敏电阻（LDR）。',
      en: 'From left to right: Physical Stimulus → Sensor → ADC Converter → MCU & Actuator. Right now, photons strike the LDR photoresistor.',
    },
    how: {
      zh: '可拖拽旋转 3D 视角，或切换 5 种经典物联网传感器、拖动环境滑块观察整条信号链的实时联动。',
      en: 'Orbit the 3D bench, switch among 5 classic IoT sensors, and drag the input slider to see the whole chain react.',
    },
    apply: (s) => ({
      ...s,
      sensorId: 'ldr',
      xray: false,
      selectedStage: 'stimulus',
      values: { ...s.values, ldr: 680 },
    }),
  },
  {
    cam: 'sensor',
    tab: 'sensors',
    title: { zh: '微距透视 · 超声波飞行时间测距', en: 'Micro X-Ray · Ultrasonic Time-of-Flight' },
    what: {
      zh: '拆开 HC-SR04 金属网罩，可以看到压电陶瓷晶片高频振动发射 40 kHz 声波环，撞击障碍物后反弹回来，按 d = v × t / 2 算出距离。',
      en: 'With the mesh cans opened, the piezo crystal emits 40 kHz wave rings that echo off the obstacle to compute d = v × t / 2.',
    },
    how: {
      zh: '拖动“障碍物距离”滑块让 3D 蓝色挡板前后移动，留意往返飞行时间（µs）与声波环间距的同步变化。',
      en: 'Drag the obstacle distance slider to move the 3D target plate and watch the echo time (µs) update live.',
    },
    apply: (s) => ({
      ...s,
      sensorId: 'ultrasonic',
      xray: true,
      selectedStage: 'sensor',
      values: { ...s.values, ultrasonic: 64 },
    }),
  },
  {
    cam: 'sensor',
    tab: 'sensors',
    title: { zh: '微距透视 · MEMS 硅微机械倾角', en: 'Micro X-Ray · MEMS Accelerometer' },
    what: {
      zh: '揭开芯片黑胶封装，内部是微米级硅弹簧悬吊的金色质量块与梳齿电极；底座倾斜时，重力拉动质量块偏移并改变差分电容。',
      en: 'Inside the opened IMU lid, gravity shifts the spring-suspended golden silicon proof mass between comb electrodes to vary capacitance.',
    },
    how: {
      zh: '左右拖动倾斜角度滑块（-60° ~ +60°），直击微机械质量块的实时横向位移与电压变化。',
      en: 'Slide the tilt angle from -60° to +60° to watch the silicon proof mass shift laterally inside the combs.',
    },
    apply: (s) => ({
      ...s,
      sensorId: 'mems',
      xray: true,
      selectedStage: 'sensor',
      values: { ...s.values, mems: 36 },
    }),
  },
  {
    cam: 'adc',
    tab: 'adc',
    title: { zh: 'ADC 实验室 · 4-bit vs 12-bit 量化', en: 'ADC Lab · 4-bit vs 12-bit Quantization' },
    what: {
      zh: 'MCU 只能处理 0 和 1！此刻切换到粗粒度的 4-bit（仅 16 级，每级 220 mV），示波器上连续模拟波被切成了明显的绿色阶梯波。',
      en: 'MCUs only read 0s and 1s! At coarse 4-bit (16 levels, 220 mV/step), the smooth analog wave turns into chunky green stair-steps.',
    },
    how: {
      zh: '在右侧点击 4-bit / 8-bit / 12-bit 对比阶梯精度，并开关“平滑滤波”观察噪声如何被滤除。',
      en: 'Compare 4-bit, 8-bit, and 12-bit resolution and toggle the smoothing filter to suppress signal noise.',
    },
    apply: (s) => ({
      ...s,
      sensorId: 'ntc',
      xray: false,
      adcBits: 4,
      filterEnabled: false,
      selectedStage: 'adc',
      values: { ...s.values, ntc: 42 },
    }),
  },
  {
    cam: 'actuator',
    tab: 'trigger',
    title: { zh: '智能阈值闭环 · VOC 超标自动排风', en: 'Smart Threshold Loop · VOC Exhaust Fan' },
    what: {
      zh: '当 VOC 气体浓度（340 ppm）超过设定阈值（220 ppm），MCU 比较数字编码后立即点亮橙色状态灯并驱动 3D 排风净化扇高速旋转！',
      en: 'When VOC concentration (340 ppm) exceeds the 220 ppm threshold, the MCU immediately spins up the 3D exhaust purifier fan!',
    },
    how: {
      zh: '在“阈值联动”面板拖动阈值滑块或点击“恢复正常状态”，亲手测试 5 种传感器的智能自动控制闭环。',
      en: 'Adjust the threshold slider or click Reset Normal to test automated closed-loop control across all 5 sensors.',
    },
    apply: (s) => ({
      ...s,
      sensorId: 'voc',
      xray: false,
      adcBits: 12,
      filterEnabled: true,
      selectedStage: 'actuator',
      values: { ...s.values, voc: 340 },
      thresholds: { ...s.thresholds, voc: 220 },
    }),
  },
];

const $ = (id) => document.getElementById(id);
const audio = createAudio();
let state = createInitialState();
let sceneApi = null;
let demoActive = false;
let demoSnapshot = null;
let demoIndex = 0;
let demoManualPaused = false;
let demoTimer = null;
let lastTriggered = false;
let miniScopePhase = 0;

function getLang() {
  return document.documentElement.lang === 'en' ? 'en' : 'zh';
}
function getTheme() {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}
function t(key) {
  const dict = I18N[getLang()] || I18N.zh;
  return dict[key] ?? key;
}

function setPanelExpanded(expanded) {
  $('rail').classList.toggle('is-collapsed', !expanded);
  $('panelHandle').setAttribute('aria-expanded', String(expanded));
}

function drawMiniScope(chain) {
  const canvas = $('miniScope');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = '#07131f';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.lineWidth = 1;
  for (let x = 24; x < w; x += 36) {
    ctx.beginPath(); ctx.moveTo(x, 6); ctx.lineTo(x, h - 6); ctx.stroke();
  }
  for (let y = 20; y < h; y += 26) {
    ctx.beginPath(); ctx.moveTo(6, y); ctx.lineTo(w - 6, y); ctx.stroke();
  }

  const { analog, quantized } = generateWaveformSamples(
    chain.conditionedVoltage,
    chain.adc.bits,
    chain.filterEnabled,
    miniScopePhase,
    44,
  );
  const pad = 10;
  const toY = (v) => (h - pad) - (v / V_REF) * (h - pad * 2);

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  analog.forEach((v, i) => {
    const x = pad + (i / (analog.length - 1)) * (w - pad * 2);
    const y = toY(v);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  quantized.forEach((v, i) => {
    const x = pad + (i / (quantized.length - 1)) * (w - pad * 2);
    const y = toY(v);
    if (i === 0) ctx.moveTo(x, y);
    else {
      ctx.lineTo(x, toY(quantized[i - 1]));
      ctx.lineTo(x, y);
    }
  });
  ctx.stroke();
}

function getActuatorName(actuator, lang) {
  const map = {
    lamp: { zh: '智能照明灯', en: 'Smart Lamp' },
    buzzer: { zh: '蜂鸣警示灯', en: 'Warning Beacon' },
    fan: { zh: '排风散热扇', en: 'Exhaust/Cooling Fan' },
  };
  return (map[actuator] || map.lamp)[lang];
}

function renderAll() {
  const lang = getLang();
  const theme = getTheme();
  const dict = I18N[lang];
  const chain = evaluateSignalChain(state);
  const spec = chain.spec;

  // Static data-t strings
  document.querySelectorAll('[data-t]').forEach((el) => {
    const k = el.getAttribute('data-t');
    if (dict[k] && typeof dict[k] === 'string') el.textContent = dict[k];
  });

  // Top bar states
  $('demoBtn').setAttribute('aria-pressed', String(demoActive));
  $('demoBtn').querySelector('span').textContent = demoActive ? dict.demoStop : dict.demoBtn;
  $('demoBtn').querySelector('span').dataset.short = demoActive ? dict.demoStopShort : dict.demoBtnShort;
  $('xrayQuickBtn').querySelector('span').dataset.short = state.xray ? dict.xrayCloseShort : dict.xrayBtnShort;
  const titleSpan = document.querySelector('.bar__title span');
  if (titleSpan) titleSpan.dataset.short = lang === 'zh' ? '传感器实验室' : 'Sensor Lab';
  $('xrayQuickBtn').setAttribute('aria-pressed', String(state.xray));
  $('themeBtn').textContent = theme === 'dark' ? '☀️' : '🌙';
  $('langBtn').textContent = lang === 'zh' ? 'EN' : '中文';

  // HUD
  $('physText').textContent = `${spec.icon} ${chain.value} ${spec.unit}`;
  $('adcText').textContent = `⚡ ${chain.conditionedVoltage.toFixed(2)} V → #${chain.adc.code} (${chain.adc.bits}-bit)`;
  const trig = chain.trigger.triggered;
  $('actChip').dataset.triggered = String(trig);
  if (!trig) {
    $('actText').textContent = dict.actIdle;
  } else if (chain.trigger.actuator === 'lamp') {
    $('actText').textContent = dict.actLampOn;
  } else if (chain.trigger.actuator === 'buzzer') {
    $('actText').textContent = dict.actBuzzerOn;
  } else {
    $('actText').textContent = dict.actFanOn;
  }

  // Camera buttons
  document.querySelectorAll('#camButtons button').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.cam === state.cam));
  });

  // Tabs & Panes
  document.querySelectorAll('.tab').forEach((btn) => {
    btn.setAttribute('aria-selected', String(btn.dataset.tab === state.tab));
  });
  $('pane-sensors').hidden = state.tab !== 'sensors';
  $('pane-adc').hidden = state.tab !== 'adc';
  $('pane-trigger').hidden = state.tab !== 'trigger';

  // Tab 1: Sensors
  document.querySelectorAll('#sensorButtons button').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.sensor === state.sensorId));
  });
  $('physSliderLabel').textContent = spec.quantity[lang];
  $('physSliderVal').textContent = `${chain.value} ${spec.unit}`;
  const pSlider = $('physSlider');
  pSlider.min = String(spec.min);
  pSlider.max = String(spec.max);
  pSlider.step = String(spec.step);
  pSlider.value = String(chain.value);

  $('xrayPanelBtn').setAttribute('aria-pressed', String(state.xray));
  $('xrayPanelBtn').querySelector('span').textContent = state.xray ? dict.closeXray : dict.toggleXray;

  const mk = chain.electrical.metricKey;
  $('elecMetricLabel').textContent =
    mk === 'echoTime' ? dict.metricEcho : mk === 'capacitance' ? dict.metricCap : dict.metricResistance;
  $('elecMetricVal').textContent = chain.electrical.metricDisplay;
  $('analogVoltVal').textContent = `${chain.conditionedVoltage.toFixed(2)} V`;

  // Stage Info Card
  const stage = CHAIN_STAGES[state.selectedStage] || CHAIN_STAGES.sensor;
  $('stageTitle').textContent = state.selectedStage === 'sensor'
    ? `② ${spec.title[lang]}`
    : stage.title[lang];
  $('stageWhat').textContent = state.selectedStage === 'sensor'
    ? spec.principle[lang]
    : stage.what[lang];
  $('stageHow').textContent = state.selectedStage === 'sensor'
    ? (state.xray ? spec.xrayNote[lang] : stage.how[lang])
    : stage.how[lang];

  // Tab 2: ADC
  $('adcLevelsText').textContent = `${chain.adc.levels} ${dict.levelsUnit}`;
  document.querySelectorAll('#adcBitButtons button').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.bits) === state.adcBits));
  });
  $('filterToggleBtn').setAttribute('aria-pressed', String(state.filterEnabled));
  $('filterToggleText').textContent = state.filterEnabled ? dict.filterOn : dict.filterOff;
  $('lsbVal').textContent = `${chain.adc.lsbMv.toFixed(2)} mV`;
  $('codeVal').textContent = `#${chain.adc.code} · ${chain.adc.quantizedVoltage.toFixed(2)} V`;
  $('binaryVal').textContent = chain.adc.binary;
  drawMiniScope(chain);

  // Tab 3: Smart Threshold
  $('ruleBanner').textContent = spec.ruleLabel[lang];
  $('triggerPhysLabel').textContent = spec.quantity[lang];
  $('triggerPhysVal').textContent = `${chain.value} ${spec.unit}`;
  const tpSlider = $('triggerPhysSlider');
  tpSlider.min = String(spec.min);
  tpSlider.max = String(spec.max);
  tpSlider.step = String(spec.step);
  tpSlider.value = String(chain.value);

  const thMin = spec.thresholdCondition === 'absAbove' ? 5 : spec.min;
  const thMax = spec.thresholdCondition === 'absAbove' ? spec.max : spec.max;
  const thVal = state.thresholds[state.sensorId];
  $('thresholdVal').textContent = spec.thresholdCondition === 'absAbove'
    ? `±${thVal} ${spec.unit}`
    : `${thVal} ${spec.unit}`;
  const thSlider = $('thresholdSlider');
  thSlider.min = String(thMin);
  thSlider.max = String(thMax);
  thSlider.step = String(spec.step);
  thSlider.value = String(thVal);

  $('triggerStatusBox').dataset.triggered = String(trig);
  $('triggerStatusHead').textContent = trig ? dict.trigActiveHead : dict.trigIdleHead;
  $('triggerStatusDesc').textContent = dict.trigDesc(
    spec.quantity[lang],
    chain.value,
    spec.unit,
    thVal,
    getActuatorName(spec.actuator, lang),
    trig,
  );

  // Guided Demo Card
  $('demoCard').hidden = !demoActive;
  if (demoActive) {
    const step = DEMO_STEPS[demoIndex];
    $('demoBadge').textContent = dict.stepFmt(demoIndex + 1, DEMO_STEPS.length);
    $('demoTitle').textContent = step.title[lang];
    $('demoWhat').textContent = step.what[lang];
    $('demoHow').textContent = step.how[lang];
    $('demoPrevBtn').disabled = demoIndex === 0;
    $('demoNextBtn').textContent = demoIndex === DEMO_STEPS.length - 1 ? dict.finish : dict.next;
    $('demoDots').innerHTML = DEMO_STEPS.map((_, idx) =>
      `<span class="demo-dot ${idx === demoIndex ? 'is-active' : ''}"></span>`,
    ).join('');
  }

  if (sceneApi) sceneApi.updateState(state);
}

// === Guided Demo Logic (double-rAF 14000 ms auto-advance, manual click pauses) ===
function clearDemoTimer() {
  if (demoTimer) {
    clearTimeout(demoTimer);
    demoTimer = null;
  }
}

function scheduleDemoAdvance() {
  clearDemoTimer();
  if (!demoActive || demoManualPaused || demoIndex >= DEMO_STEPS.length - 1) return;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (!demoActive || demoManualPaused) return;
      demoTimer = setTimeout(() => {
        if (demoActive && !demoManualPaused && demoIndex < DEMO_STEPS.length - 1) {
          applyDemoStep(demoIndex + 1, false);
        }
      }, 14000);
    });
  });
}

function applyDemoStep(index, manual) {
  demoIndex = Math.max(0, Math.min(DEMO_STEPS.length - 1, index));
  if (manual) {
    demoManualPaused = true;
    clearDemoTimer();
  }
  const step = DEMO_STEPS[demoIndex];
  state = step.apply({ ...state, tab: step.tab, cam: step.cam });
  if (sceneApi) sceneApi.setCameraPreset(step.cam);
  renderAll();
  if (!manual) scheduleDemoAdvance();
}

function startDemo() {
  demoSnapshot = {
    state: structuredClone(state),
    panelExpanded: $('panelHandle').getAttribute('aria-expanded') === 'true',
  };
  demoActive = true;
  demoManualPaused = false;
  if (window.innerWidth <= 760) setPanelExpanded(false);
  audio.click();
  applyDemoStep(0, false);
}

function stopDemo() {
  demoActive = false;
  clearDemoTimer();
  if (demoSnapshot) {
    state = demoSnapshot.state;
    setPanelExpanded(demoSnapshot.panelExpanded);
    if (sceneApi) sceneApi.setCameraPreset(state.cam || 'overview');
    demoSnapshot = null;
  }
  renderAll();
}

function setPhysicalValue(val) {
  const num = Number(val);
  state = {
    ...state,
    values: { ...state.values, [state.sensorId]: num },
  };
  const nextTriggered = evaluateSignalChain(state).trigger.triggered;
  if (nextTriggered !== lastTriggered) {
    lastTriggered = nextTriggered;
    if (nextTriggered) audio.triggerOn();
    else audio.triggerOff();
  }
  renderAll();
}

function wireEvents() {
  $('panelHandle').addEventListener('click', () => {
    const next = $('panelHandle').getAttribute('aria-expanded') !== 'true';
    setPanelExpanded(next);
  });

  $('demoBtn').addEventListener('click', () => {
    if (demoActive) stopDemo();
    else startDemo();
  });
  $('demoCloseBtn').addEventListener('click', stopDemo);
  $('demoPrevBtn').addEventListener('click', () => {
    audio.click();
    if (demoIndex > 0) applyDemoStep(demoIndex - 1, true);
  });
  $('demoNextBtn').addEventListener('click', () => {
    audio.click();
    if (demoIndex < DEMO_STEPS.length - 1) applyDemoStep(demoIndex + 1, true);
    else stopDemo();
  });

  const toggleXray = () => {
    state = { ...state, xray: !state.xray, selectedStage: 'sensor' };
    audio.xray(state.xray);
    if (state.xray && state.cam === 'overview') {
      state = { ...state, cam: 'sensor' };
      if (sceneApi) sceneApi.setCameraPreset('sensor');
    }
    renderAll();
  };
  $('xrayQuickBtn').addEventListener('click', toggleXray);
  $('xrayPanelBtn').addEventListener('click', toggleXray);

  $('sfxBtn').addEventListener('click', () => {
    const next = !audio.isEnabled();
    audio.setEnabled(next);
    $('sfxBtn').setAttribute('aria-pressed', String(next));
    $('sfxBtn').textContent = next ? '🔊' : '🔇';
    if (next) audio.click();
  });

  $('themeBtn').addEventListener('click', () => {
    const next = getTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('kidslab.theme', next); } catch { /* ignore */ }
    if (window.cool?.preferences?.setTheme) window.cool.preferences.setTheme(next);
    if (sceneApi) sceneApi.setTheme(next);
    renderAll();
  });

  $('langBtn').addEventListener('click', () => {
    const next = getLang() === 'zh' ? 'en' : 'zh';
    document.documentElement.lang = next === 'zh' ? 'zh-CN' : 'en';
    try { localStorage.setItem('kidslab.lang', next); } catch { /* ignore */ }
    if (window.cool?.preferences?.setLang) window.cool.preferences.setLang(next);
    renderAll();
  });

  // Camera presets
  $('camButtons').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-cam]');
    if (!btn) return;
    audio.click();
    const cam = btn.dataset.cam;
    const stageMap = { overview: state.selectedStage, sensor: 'sensor', adc: 'adc', actuator: 'actuator' };
    state = { ...state, cam, selectedStage: stageMap[cam] || state.selectedStage };
    if (sceneApi) sceneApi.setCameraPreset(cam);
    renderAll();
  });

  // Tabs
  document.querySelector('.tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-tab]');
    if (!btn) return;
    audio.click();
    const tab = btn.dataset.tab;
    const camMap = { sensors: 'overview', adc: 'adc', trigger: 'actuator' };
    const nextCam = camMap[tab] || state.cam;
    state = { ...state, tab, cam: nextCam };
    if (sceneApi) sceneApi.setCameraPreset(nextCam);
    renderAll();
  });

  // Sensor selector
  $('sensorButtons').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-sensor]');
    if (!btn) return;
    audio.sensorSwitch();
    state = { ...state, sensorId: btn.dataset.sensor, selectedStage: 'sensor' };
    lastTriggered = evaluateSignalChain(state).trigger.triggered;
    renderAll();
  });

  // Sliders
  $('physSlider').addEventListener('input', (e) => setPhysicalValue(e.target.value));
  $('triggerPhysSlider').addEventListener('input', (e) => setPhysicalValue(e.target.value));
  $('thresholdSlider').addEventListener('input', (e) => {
    const val = Number(e.target.value);
    state = { ...state, thresholds: { ...state.thresholds, [state.sensorId]: val } };
    const nextTriggered = evaluateSignalChain(state).trigger.triggered;
    if (nextTriggered !== lastTriggered) {
      lastTriggered = nextTriggered;
      if (nextTriggered) audio.triggerOn();
      else audio.triggerOff();
    }
    renderAll();
  });

  // ADC bits & filter
  $('adcBitButtons').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-bits]');
    if (!btn) return;
    audio.adcStep();
    state = { ...state, adcBits: Number(btn.dataset.bits), selectedStage: 'adc' };
    renderAll();
  });
  $('filterToggleBtn').addEventListener('click', () => {
    audio.click();
    state = { ...state, filterEnabled: !state.filterEnabled };
    renderAll();
  });

  // Quick trigger simulation buttons
  $('testTriggerBtn').addEventListener('click', () => {
    const spec = SENSORS[state.sensorId];
    const th = state.thresholds[state.sensorId];
    let targetVal = th;
    if (spec.thresholdCondition === 'below') {
      targetVal = Math.max(spec.min, Math.round(th * 0.45));
    } else if (spec.thresholdCondition === 'above') {
      targetVal = Math.min(spec.max, Math.round(th + (spec.max - th) * 0.55));
    } else {
      targetVal = Math.min(spec.max, Math.max(th + 12, 42));
    }
    setPhysicalValue(targetVal);
  });

  $('testNormalBtn').addEventListener('click', () => {
    const spec = SENSORS[state.sensorId];
    const th = state.thresholds[state.sensorId];
    let targetVal = spec.defaultValue;
    if (spec.thresholdCondition === 'below') {
      targetVal = Math.min(spec.max, Math.max(th + 120, Math.round((th + spec.max) / 2)));
    } else if (spec.thresholdCondition === 'above') {
      targetVal = Math.max(spec.min, Math.round(th * 0.45));
    } else {
      targetVal = 6;
    }
    setPhysicalValue(targetVal);
  });

  // Subscribe to KidsLab shell preferences
  if (window.cool?.preferences?.subscribe) {
    window.cool.preferences.subscribe((prefs) => {
      if (!prefs) return;
      if (prefs.theme) {
        document.documentElement.dataset.theme = prefs.theme;
        if (sceneApi) sceneApi.setTheme(prefs.theme);
      }
      if (prefs.lang) {
        document.documentElement.lang = prefs.lang === 'zh' ? 'zh-CN' : 'en';
      }
      renderAll();
    });
  }
}

// === Bootstrap ===
function init() {
  if (window.innerWidth <= 760) setPanelExpanded(false);
  wireEvents();

  try {
    sceneApi = createScene($('scene'), {
      onSelectStage: (stageId) => {
        audio.click();
        const camMap = { stimulus: 'overview', sensor: 'sensor', adc: 'adc', actuator: 'actuator' };
        const nextCam = camMap[stageId] || 'overview';
        state = { ...state, selectedStage: stageId, cam: nextCam };
        if (sceneApi) sceneApi.setCameraPreset(nextCam);
        renderAll();
      },
    });
  } catch {
    $('nogl').hidden = false;
  }

  lastTriggered = evaluateSignalChain(state).trigger.triggered;
  renderAll();

  // Gentle live wave animation on 2D mini-scope when ADC tab is visible
  setInterval(() => {
    if (!document.hidden && state.tab === 'adc') {
      miniScopePhase += 0.22;
      drawMiniScope(evaluateSignalChain(state));
    }
  }, 120);
}

init();
