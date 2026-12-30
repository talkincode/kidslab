import {
  COMPONENTS,
  DEMO_STEPS,
  PIN_GROUPS,
  SPECS,
  computeTelemetry,
  createEsp32State,
  formatBatteryLife,
  sampleWaveform,
  stepIoTCycle,
} from './model.mjs';
import { createAudio } from './audio.js';
import { createEsp32Scene } from './scene.js';

const $ = (id) => document.getElementById(id);
const isMobile = () => window.innerWidth <= 760;

const I18N = {
  zh: {
    title: 'ESP32 原理实验室',
    demoBtn: '完整演示',
    demoStop: '退出演示',
    xrayBtn: '掀盖透视',
    xrayClose: '合上屏蔽罩',
    pktsUnit: '包',
    tagWhat: '这是什么',
    tagHow: '怎么玩',
    tagDoing: '它在做什么',
    prev: '上一步',
    next: '下一步',
    finish: '完成演示',
    panelTitle: '实验控制台',
    tabInspect: '结构透视',
    tabSignal: 'GPIO 信号',
    tabIot: '联网休眠',
    shieldTitle: 'ESP-WROOM-32 屏蔽罩',
    openShield: '掀开透视',
    closeShield: '合上屏蔽罩',
    shieldHint: '掀开金属罩即可看清双核 CPU、射频芯片与 Flash/SRAM 存储。',
    quickParts: '点击部件聚焦查看',
    pinFilterTitle: 'GPIO 排针功能高亮',
    signalType: '信号波形观测（实时示波器）',
    sigDigital: '数字输出',
    adcRaw: '12-bit ADC',
    adcVolt: '采样电压',
    pwmAvg: 'PWM 等效',
    ledBright: 'LED 亮度',
    pwmLabel: 'PWM 占空比（控灯）',
    tempLabel: '环境温度（传感器）',
    lightLabel: '环境光照（光敏 ADC）',
    iotLoopTitle: '双核物联网闭环',
    iotRunning: '⏸ 运行中',
    iotPaused: '▶ 启动循环',
    sendPkt: '📡 立即发包',
    fanThreshLabel: '风扇自动启动阈值',
    fanStateLabel: '智能风扇状态',
    fanOn: '高速运转中',
    fanOff: '待机（低于阈值）',
    fanSleep: '已休眠关闭',
    sleepTitle: 'Deep Sleep 深度休眠',
    enterSleep: '🌙 进入休眠',
    wakeUp: '⚡ 立即唤醒',
    sleepHint: '关闭双核与 Wi-Fi 射频，只留 RTC 值守，电流从约 160 mA 骤降至 10 µA。',
    activeBarLabel: '活跃 Wi-Fi 联网',
    sleepBarLabel: 'Deep Sleep 深度休眠',
    nowCurrent: '当前实时电流 / 1000 mAh 续航',
    viewOverview: '全景工作台',
    viewXray: '掀盖特写',
    viewGpio: 'GPIO 外设',
    viewWifi: '天线射频',
    titleShort: 'ESP32 原理实验室',
    demoBtnShort: '演示', demoStopShort: '退出', xrayBtnShort: '掀盖', xrayCloseShort: '合上',
    viewOverviewShort: '全景', viewXrayShort: '掀盖', viewGpioShort: 'GPIO', viewWifiShort: '射频',
    footTip: '拖动旋转 · 滚轮缩放 · 点击 3D 芯片或模块查看原理',
    noWebgl: '需要开启 WebGL 才能加载 3D ESP32 实验台。',
    hudActive: '活跃联网',
    hudIdle: '活跃待机',
    hudSleep: '深度休眠',
    coresActive: 'Core 0 Wi-Fi · Core 1 传感',
    coresIdle: 'Core 0 休眠 · Core 1 传感',
    coresSleep: 'Core 0/1 休眠 · RTC 值守',
    pinAll: '全部',
    pinPower: '电源',
    pinAdc: 'ADC',
    pinPwm: 'PWM',
    pinI2c: 'I2C',
    pinSpi: 'SPI',
    pinUart: 'UART',
    partShort: {
      cpu: '双核 CPU', rf: 'Wi-Fi 射频', antenna: 'PCB 天线', memory: 'Flash/SRAM',
      gpio: 'GPIO 排针', usb: 'USB/稳压', sensor: '温光传感器', led: 'PWM 调光灯',
      fan: '智能风扇', cloud: '云端节点',
    },
  },
  en: {
    title: 'ESP32 Principles Lab',
    demoBtn: 'Guided Demo',
    demoStop: 'Exit Demo',
    xrayBtn: 'X-Ray Shield',
    xrayClose: 'Close Shield',
    pktsUnit: 'pkts',
    tagWhat: 'What it is',
    tagHow: 'How to play',
    tagDoing: 'What it does',
    prev: 'Prev',
    next: 'Next',
    finish: 'Finish',
    panelTitle: 'Lab Console',
    tabInspect: 'Inspect',
    tabSignal: 'GPIO & Signals',
    tabIot: 'IoT & Sleep',
    shieldTitle: 'ESP-WROOM-32 Shield',
    openShield: 'Lift Shield',
    closeShield: 'Close Shield',
    shieldHint: 'Lift the metal RF can to reveal Dual-Core CPU, Wi-Fi radio, and Flash/SRAM.',
    quickParts: 'Focus on a Component',
    pinFilterTitle: 'Highlight GPIO Pin Groups',
    signalType: 'Live Signal Oscilloscope',
    sigDigital: 'Digital',
    adcRaw: '12-bit ADC',
    adcVolt: 'ADC Voltage',
    pwmAvg: 'PWM Avg',
    ledBright: 'LED Glow',
    pwmLabel: 'PWM Duty Cycle (LED)',
    tempLabel: 'Ambient Temp (Sensor)',
    lightLabel: 'Ambient Light (ADC)',
    iotLoopTitle: 'Dual-Core IoT Loop',
    iotRunning: '⏸ Running',
    iotPaused: '▶ Start Loop',
    sendPkt: '📡 Send Packet',
    fanThreshLabel: 'Fan Auto-Trigger Temp',
    fanStateLabel: 'Smart Fan Status',
    fanOn: 'Spinning',
    fanOff: 'Idle (below threshold)',
    fanSleep: 'Off (Deep Sleep)',
    sleepTitle: 'Deep Sleep Mode',
    enterSleep: '🌙 Deep Sleep',
    wakeUp: '⚡ Wake Up',
    sleepHint: 'Powers down CPU & Wi-Fi radio, leaving only RTC awake (~160 mA → ~10 µA).',
    activeBarLabel: 'Active Wi-Fi TX',
    sleepBarLabel: 'Deep Sleep (RTC only)',
    nowCurrent: 'Live Current / 1000 mAh Life',
    viewOverview: 'Workbench',
    viewXray: 'X-Ray Chip',
    viewGpio: 'GPIO & Wires',
    viewWifi: 'Antenna RF',
    titleShort: 'ESP32 Lab',
    demoBtnShort: 'Demo', demoStopShort: 'Exit', xrayBtnShort: 'X-Ray', xrayCloseShort: 'Close',
    viewOverviewShort: 'Bench', viewXrayShort: 'X-Ray', viewGpioShort: 'GPIO', viewWifiShort: 'RF',
    footTip: 'Drag to orbit · Scroll to zoom · Click any 3D chip or module',
    noWebgl: 'WebGL is required to view the 3D ESP32 workbench.',
    hudActive: 'Active Wi-Fi',
    hudIdle: 'Active Idle',
    hudSleep: 'Deep Sleep',
    coresActive: 'Core 0 Wi-Fi · Core 1 App',
    coresIdle: 'Core 0 Idle · Core 1 App',
    coresSleep: 'Core 0/1 Sleep · RTC Only',
    pinAll: 'All',
    pinPower: 'Power',
    pinAdc: 'ADC',
    pinPwm: 'PWM',
    pinI2c: 'I2C',
    pinSpi: 'SPI',
    pinUart: 'UART',
    partShort: {
      cpu: 'Dual-Core', rf: 'Wi-Fi RF', antenna: 'Antenna', memory: 'Flash/SRAM',
      gpio: 'GPIO Pins', usb: 'USB / 3.3V', sensor: 'Sensor', led: 'PWM LED',
      fan: 'Smart Fan', cloud: 'Cloud Node',
    },
  },
};

function getLang() {
  return document.documentElement.lang.startsWith('en') ? 'en' : 'zh';
}
function t(key) {
  return I18N[getLang()]?.[key] ?? I18N.zh[key] ?? key;
}

const audio = createAudio();
let state = createEsp32State();
let activeView = 'overview';
let sceneApi = null;

// Guided Demo state
let demoActive = false;
let demoIndex = 0;
let demoAutoTimer = 0;
let demoAutoEnabled = true;

function setPanelOpen(open) {
  $('railPanel').dataset.open = String(open);
  $('panelHandle').setAttribute('aria-expanded', String(open));
}

function setMode(mode) {
  state = { ...state, mode };
  document.querySelectorAll('.tab').forEach((btn) => {
    btn.setAttribute('aria-selected', String(btn.dataset.mode === mode));
  });
  document.querySelectorAll('.pane').forEach((pane) => {
    pane.hidden = pane.dataset.pane !== mode;
  });
}

function setActiveView(view) {
  activeView = view;
  if (view === 'xray' && !state.xray) state = { ...state, xray: true };
  document.querySelectorAll('.pill--view').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.view === view));
  });
  sceneApi?.setCamera(view);
}

function selectPart(partId, focusCamera = true) {
  const part = COMPONENTS[partId];
  if (!part) return;
  const needXray = part.needsXray && !state.xray;
  state = { ...state, selectedPart: partId, xray: needXray ? true : state.xray };
  if (focusCamera) sceneApi?.focusPart(partId);
  renderAll();
}

function triggerPacket(playSfx = true) {
  const res = stepIoTCycle(state);
  if (!res.transmitted) return;
  state = res.state;
  sceneApi?.spawnWifiBurst();
  if (playSfx) audio.packet();
  renderAll();
}

function buildStaticChips() {
  const lang = getLang();
  const partWrap = $('partButtons');
  partWrap.innerHTML = '';
  Object.keys(COMPONENTS).forEach((id) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip-btn';
    btn.dataset.part = id;
    btn.textContent = I18N[lang].partShort[id];
    btn.setAttribute('aria-pressed', String(state.selectedPart === id));
    btn.addEventListener('click', () => {
      audio.click();
      selectPart(id, true);
    });
    partWrap.appendChild(btn);
  });

  const pinWrap = $('pinFilterButtons');
  pinWrap.innerHTML = '';
  const pinLabelMap = {
    all: 'pinAll', power: 'pinPower', adc: 'pinAdc', pwm: 'pinPwm', i2c: 'pinI2c', spi: 'pinSpi', uart: 'pinUart',
  };
  PIN_GROUPS.forEach((g) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip-btn';
    btn.dataset.pin = g;
    btn.textContent = t(pinLabelMap[g]);
    btn.setAttribute('aria-pressed', String(state.pinFilter === g));
    btn.addEventListener('click', () => {
      audio.click();
      state = { ...state, pinFilter: g };
      renderAll();
    });
    pinWrap.appendChild(btn);
  });
}

function renderAll() {
  const lang = getLang();
  const tel = computeTelemetry(state);

  // Sync static i18n nodes
  document.querySelectorAll('[data-t]').forEach((el) => {
    const key = el.dataset.t;
    if (key) el.textContent = t(key);
  });
  document.querySelectorAll('.pill--view > span[data-t], .bar .pill > span[data-t], .bar__title > span[data-t]').forEach((el) => {
    el.dataset.short = t(el.dataset.t + 'Short');
  });

  // Top bar buttons
  $('langBtn').textContent = lang === 'zh' ? 'EN' : '中';
  const isDark = document.documentElement.dataset.theme === 'dark';
  $('themeBtn').textContent = isDark ? '☀️' : '🌙';
  $('sfxBtn').textContent = audio.isEnabled() ? '🔊' : '🔇';
  $('sfxBtn').setAttribute('aria-pressed', String(audio.isEnabled()));

  $('demoBtn').setAttribute('aria-pressed', String(demoActive));
  $('demoBtn').querySelector('span').textContent = t(demoActive ? 'demoStop' : 'demoBtn');
  $('demoBtn').querySelector('span').dataset.short = t(demoActive ? 'demoStopShort' : 'demoBtnShort');

  $('xrayQuickBtn').setAttribute('aria-pressed', String(state.xray));
  $('xrayQuickBtn').querySelector('span').textContent = t(state.xray ? 'xrayClose' : 'xrayBtn');
  $('xrayQuickBtn').querySelector('span').dataset.short = t(state.xray ? 'xrayCloseShort' : 'xrayBtnShort');
  $('xrayPanelBtn').setAttribute('aria-pressed', String(state.xray));
  $('xrayPanelBtn').textContent = t(state.xray ? 'closeShield' : 'openShield');

  // HUD
  const powerChip = $('powerChip');
  powerChip.dataset.state = tel.sleeping ? 'sleep' : 'active';
  const currentStr = tel.sleeping ? '10 µA' : `${tel.currentMa} mA`;
  const statusLbl = tel.sleeping ? t('hudSleep') : (state.iotRunning ? t('hudActive') : t('hudIdle'));
  $('powerText').textContent = `${statusLbl} · ${currentStr}`;
  $('coreText').textContent = tel.sleeping ? t('coresSleep') : (state.iotRunning ? t('coresActive') : t('coresIdle'));
  $('pktCount').textContent = String(state.packetsSent);

  // Selected component card
  const part = COMPONENTS[state.selectedPart] || COMPONENTS.cpu;
  $('partTag').textContent = part.tag[lang];
  $('partName').textContent = part.name[lang];
  $('partWhat').textContent = part.what[lang];
  $('partDoing').textContent = part.doing[lang];
  $('partSpec').textContent = part.spec[lang];

  document.querySelectorAll('#partButtons .chip-btn').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.part === state.selectedPart));
  });
  document.querySelectorAll('#pinFilterButtons .chip-btn').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.pin === state.pinFilter));
  });

  // Signal tab
  document.querySelectorAll('#signalModeButtons .seg').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.sig === state.signalMode));
  });
  $('pwmRange').value = String(state.pwmDuty);
  $('pwmVal').textContent = `${state.pwmDuty}%`;
  $('tempRange').value = String(state.temp);
  $('tempVal').textContent = `${state.temp} °C`;
  $('lightRange').value = String(state.light);
  $('lightVal').textContent = `${state.light}%`;

  $('adcRawOut').textContent = String(tel.adcRaw);
  $('adcVoltOut').textContent = `${tel.adcVoltage.toFixed(2)} V`;
  $('pwmVoltOut').textContent = `${tel.pwmAvgVoltage.toFixed(2)} V`;
  $('ledBrightOut').textContent = `${Math.round(tel.ledBrightness * 100)}%`;

  // IoT & Deep Sleep tab
  $('iotRunBtn').setAttribute('aria-pressed', String(state.iotRunning && !tel.sleeping));
  $('iotRunBtn').textContent = t(state.iotRunning && !tel.sleeping ? 'iotRunning' : 'iotPaused');
  $('sendPacketBtn').disabled = tel.sleeping;
  $('fanThreshRange').value = String(state.fanThreshold);
  $('fanThreshVal').textContent = `${state.fanThreshold} °C`;
  $('fanStateOut').textContent = tel.sleeping ? t('fanSleep') : (tel.fanActive ? t('fanOn') : t('fanOff'));
  $('payloadOut').textContent = tel.payload;

  $('sleepBtn').setAttribute('aria-pressed', String(tel.sleeping));
  $('sleepBtn').textContent = t(tel.sleeping ? 'wakeUp' : 'enterSleep');
  $('activeBatOut').textContent = formatBatteryLife(SPECS.batteryMah / SPECS.activeWifiMa, lang);
  $('sleepBatOut').textContent = formatBatteryLife(SPECS.batteryMah / SPECS.deepSleepMa, lang);
  $('liveCurrentOut').textContent = `${currentStr} · ${formatBatteryLife(tel.batteryHours, lang)}`;

  // Guided demo card content
  if (demoActive) {
    const step = DEMO_STEPS[demoIndex];
    $('demoBadge').textContent = step.badge[lang];
    $('demoTitle').textContent = step.title[lang];
    $('demoWhat').textContent = step.what[lang];
    $('demoHow').textContent = step.how[lang];
    $('demoPrevBtn').disabled = demoIndex === 0;
    $('demoNextBtn').querySelector('span').textContent =
      demoIndex === DEMO_STEPS.length - 1 ? t('finish') : t('next');
  }

  sceneApi?.syncState(state);
}

// ==================== GUIDED 5-STEP DEMO ====================
function clearDemoTimer() {
  if (demoAutoTimer) {
    clearTimeout(demoAutoTimer);
    demoAutoTimer = 0;
  }
}

function scheduleAutoAdvance() {
  clearDemoTimer();
  if (!demoActive || !demoAutoEnabled) return;
  if (demoIndex >= DEMO_STEPS.length - 1) return;
  // Wait two animation frames before scheduling timer (per KidsLab E2E hygiene)
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (!demoActive || !demoAutoEnabled) return;
      demoAutoTimer = window.setTimeout(() => {
        if (!demoActive || !demoAutoEnabled) return;
        applyDemoStep(demoIndex + 1, false);
      }, 18000);
    });
  });
}

function applyDemoStep(index, isManual = false) {
  demoIndex = Math.max(0, Math.min(DEMO_STEPS.length - 1, index));
  if (isManual) {
    demoAutoEnabled = false;
    clearDemoTimer();
  }
  const step = DEMO_STEPS[demoIndex];
  state = {
    ...state,
    xray: Boolean(step.xray),
    deepSleep: Boolean(step.deepSleep),
    selectedPart: step.highlightPart || state.selectedPart,
    pinFilter: step.pinFilter || 'all',
    signalMode: step.signalMode || state.signalMode,
    pwmDuty: step.pwmDuty ?? state.pwmDuty,
    temp: step.temp ?? state.temp,
  };
  setMode(step.mode || 'inspect');
  setActiveView(step.camera || 'overview');
  if (step.sendPacket) triggerPacket(false);
  renderAll();
  if (demoAutoEnabled) scheduleAutoAdvance();
}

let demoSnapshot = null;

function startDemo() {
  demoSnapshot = {
    state: { ...state },
    view: activeView,
    panelOpen: $('panelHandle').getAttribute('aria-expanded') === 'true',
  };
  demoActive = true;
  demoAutoEnabled = true;
  if (isMobile()) setPanelOpen(false);
  $('demoCard').hidden = false;
  applyDemoStep(0, false);
  window.cool?.track?.('demo-start');
}

function stopDemo() {
  demoActive = false;
  clearDemoTimer();
  $('demoCard').hidden = true;
  if (demoSnapshot) {
    state = { ...demoSnapshot.state };
    setMode(state.mode);
    setActiveView(demoSnapshot.view);
    if (!isMobile()) setPanelOpen(demoSnapshot.panelOpen);
    demoSnapshot = null;
  }
  renderAll();
}

// ==================== LIVE OSCILLOSCOPE RENDERER ====================
const scopeCanvas = $('scopeCanvas');
const scopeCtx = scopeCanvas.getContext('2d');
let scopePhase = 0;

function drawScope() {
  requestAnimationFrame(drawScope);
  if (document.hidden || $('paneSignal').hidden) return;
  scopePhase = (scopePhase + 0.012) % 1;
  const w = scopeCanvas.width;
  const h = scopeCanvas.height;
  scopeCtx.fillStyle = '#07131f';
  scopeCtx.fillRect(0, 0, w, h);

  // Grid
  scopeCtx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  scopeCtx.lineWidth = 1;
  for (let x = 0; x <= w; x += 30) {
    scopeCtx.beginPath(); scopeCtx.moveTo(x, 0); scopeCtx.lineTo(x, h); scopeCtx.stroke();
  }
  for (let y = 0; y <= h; y += 24) {
    scopeCtx.beginPath(); scopeCtx.moveTo(0, y); scopeCtx.lineTo(w, y); scopeCtx.stroke();
  }

  const pts = sampleWaveform(state.signalMode, state, 60, scopePhase);
  scopeCtx.strokeStyle = state.deepSleep ? '#64748b' : (state.signalMode === 'adc' ? '#34d399' : '#38bdf8');
  scopeCtx.lineWidth = 2.4;
  scopeCtx.beginPath();
  pts.forEach((v, i) => {
    const x = (i / (pts.length - 1)) * w;
    const y = h - v * (h - 14) - 7;
    if (i === 0) scopeCtx.moveTo(x, y);
    else scopeCtx.lineTo(x, y);
  });
  scopeCtx.stroke();
}

// ==================== EVENT WIRING ====================
$('panelHandle').addEventListener('click', () => {
  audio.click();
  setPanelOpen($('panelHandle').getAttribute('aria-expanded') !== 'true');
});

document.querySelectorAll('.tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    audio.click();
    setMode(btn.dataset.mode);
    renderAll();
  });
});

function toggleXray() {
  state = { ...state, xray: !state.xray };
  audio.shield(state.xray);
  if (state.xray) setActiveView('xray');
  renderAll();
}
$('xrayQuickBtn').addEventListener('click', toggleXray);
$('xrayPanelBtn').addEventListener('click', toggleXray);

$('demoBtn').addEventListener('click', () => {
  audio.click();
  if (demoActive) stopDemo(); else startDemo();
});
$('demoCloseBtn').addEventListener('click', () => { audio.click(); stopDemo(); });
$('demoPrevBtn').addEventListener('click', () => {
  audio.click();
  if (demoIndex > 0) applyDemoStep(demoIndex - 1, true);
});
$('demoNextBtn').addEventListener('click', () => {
  audio.click();
  if (demoIndex >= DEMO_STEPS.length - 1) stopDemo();
  else applyDemoStep(demoIndex + 1, true);
});

document.querySelectorAll('#signalModeButtons .seg').forEach((btn) => {
  btn.addEventListener('click', () => {
    audio.click();
    state = { ...state, signalMode: btn.dataset.sig };
    renderAll();
  });
});

$('pwmRange').addEventListener('input', (e) => {
  state = { ...state, pwmDuty: Number(e.target.value), deepSleep: false };
  renderAll();
});
$('tempRange').addEventListener('input', (e) => {
  state = { ...state, temp: Number(e.target.value) };
  renderAll();
});
$('lightRange').addEventListener('input', (e) => {
  state = { ...state, light: Number(e.target.value) };
  renderAll();
});
$('fanThreshRange').addEventListener('input', (e) => {
  state = { ...state, fanThreshold: Number(e.target.value) };
  renderAll();
});

$('iotRunBtn').addEventListener('click', () => {
  audio.click();
  state = { ...state, iotRunning: !state.iotRunning, deepSleep: false };
  renderAll();
});
$('sendPacketBtn').addEventListener('click', () => triggerPacket(true));

$('sleepBtn').addEventListener('click', () => {
  const nextSleep = !state.deepSleep;
  state = { ...state, deepSleep: nextSleep };
  audio.sleep(nextSleep);
  renderAll();
});

document.querySelectorAll('.pill--view').forEach((btn) => {
  btn.addEventListener('click', () => {
    audio.click();
    setActiveView(btn.dataset.view);
    renderAll();
  });
});

$('sfxBtn').addEventListener('click', () => {
  audio.setEnabled(!audio.isEnabled());
  if (audio.isEnabled()) audio.click();
  renderAll();
});

$('langBtn').addEventListener('click', () => {
  audio.click();
  const next = getLang() === 'zh' ? 'en' : 'zh';
  if (window.cool?.preferences?.setLang) window.cool.preferences.setLang(next);
  else {
    document.documentElement.lang = next === 'zh' ? 'zh-CN' : 'en';
    try { localStorage.setItem('kidslab.lang', next); } catch { /* ignore */ }
    buildStaticChips();
    renderAll();
  }
});

$('themeBtn').addEventListener('click', () => {
  audio.click();
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  if (window.cool?.preferences?.setTheme) window.cool.preferences.setTheme(next);
  else {
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('kidslab.theme', next); } catch { /* ignore */ }
    sceneApi?.applyTheme(next);
    renderAll();
  }
});

if (window.cool?.preferences?.subscribe) {
  window.cool.preferences.subscribe(({ kind }) => {
    if (kind === 'theme') sceneApi?.applyTheme(document.documentElement.dataset.theme || 'light');
    if (kind === 'lang') buildStaticChips();
    renderAll();
  });
}

// Auto IoT telemetry heartbeat every 2.8s when active
window.setInterval(() => {
  if (document.hidden || state.deepSleep || !state.iotRunning) return;
  triggerPacket(false);
}, 2800);

// ==================== BOOT ====================
try {
  sceneApi = createEsp32Scene($('scene'), {
    onSelectPart(partId) {
      audio.click();
      setMode('inspect');
      selectPart(partId, true);
    },
  });
} catch {
  $('nogl').hidden = false;
}

setPanelOpen(!isMobile());
buildStaticChips();
setMode('inspect');
renderAll();
requestAnimationFrame(drawScope);
