import {
  PARTS,
  PART_ORDER,
  PIN_GROUPS,
  BOOT_STAGES,
  TASKS,
  COMPARE_SCENARIOS,
  DEMO_STEPS,
  createInitialState,
  computeSystemMetrics,
  getScenarioComparison,
} from './model.mjs';
import { createAudio } from './audio.js';
import { createScene } from './scene.js';

const I18N = {
  zh: {
    title: '树莓派原理实验室',
    noWebgl: '需要开启 WebGL 才能加载 3D 树莓派单板机实验台。',
    demoBtn: '完整演示',
    demoStop: '停止演示',
    xrayBtn: '芯片透视',
    xrayClose: '合上散热盖',
    openXray: '透视四核 SoC',
    closeXray: '合上散热盖',
    panelTitle: '树莓派控制台',
    tagWhat: '这是什么',
    tagHow: '怎么玩',
    prev: '上一步',
    next: '下一步',
    finish: '完成演示',
    camOverview: '全景桌面',
    camSoc: 'SoC 透视',
    camGpio: 'GPIO 外设',
    camPorts: '接口特写',
    tabParts: '结构拆解',
    tabLinux: 'Linux 多任务',
    tabCompare: '对比单片机',
    secParts: '点击 3D 部件或按钮拆解',
    lblWhat: '这是什么：',
    lblDoing: '它在做什么：',
    secPins: '40-pin GPIO 排针功能高亮（3.3 V）',
    pin_all: '全部 40 针',
    pin_power: '5V/3.3V/GND',
    pin_i2c: 'I²C 总线',
    pin_spi: 'SPI 总线',
    pin_uart: 'UART 串口',
    pin_gpio: '通用 GPIO',
    secBoot: 'Linux 四阶段启动流程',
    bootReset: '关机重启',
    bootNext: '下一步启动',
    bootFull: '一键进桌面',
    secTasks: '并行进程开关（四核负载均衡）',
    secCores: '实时 4 核 ARM 负载与 8 GB 内存',
    secScenario: '选择真实项目场景对比选型',
    cmpPiName: '树莓派 (SBC)',
    cmpEspName: 'ESP32 (MCU)',
    hudOff: '待机未开机',
    hudBooting: 'Linux 启动中',
    hudDesktop: 'Linux 桌面就绪',
    verdictSbc: '🏆 推荐：树莓派（单板机 SBC）',
    verdictMcu: '🏆 推荐：ESP32（单片机 MCU）',
    running: '运行中',
    stopped: '已关闭',
    stepFmt: (i, n) => '步骤 ' + i + ' / ' + n,
  },
  en: {
    title: 'Raspberry Pi Lab',
    noWebgl: 'WebGL is required to render the 3D Raspberry Pi workbench.',
    demoBtn: 'Guided Demo',
    demoStop: 'Stop Demo',
    xrayBtn: 'Chip X-Ray',
    xrayClose: 'Close IHS',
    openXray: 'X-Ray Quad SoC',
    closeXray: 'Close Heatspreader',
    panelTitle: 'Pi Control Rail',
    tagWhat: 'What is this',
    tagHow: 'How to play',
    prev: 'Prev',
    next: 'Next',
    finish: 'Finish',
    camOverview: 'Overview',
    camSoc: 'SoC X-Ray',
    camGpio: 'GPIO & LEDs',
    camPorts: 'Ports Close-up',
    tabParts: 'Hardware',
    tabLinux: 'Linux & Cores',
    tabCompare: 'Pi vs MCU',
    secParts: 'Click any 3D part or button',
    lblWhat: 'What it is: ',
    lblDoing: 'What it does: ',
    secPins: '40-pin GPIO Pinout Filter (3.3 V)',
    pin_all: 'All 40 Pins',
    pin_power: '5V/3.3V/GND',
    pin_i2c: 'I²C Bus',
    pin_spi: 'SPI Bus',
    pin_uart: 'UART Serial',
    pin_gpio: 'Digital GPIO',
    secBoot: '4-Stage Linux Boot Sequence',
    bootReset: 'Power Off',
    bootNext: 'Next Stage',
    bootFull: 'Boot Desktop',
    secTasks: 'Concurrent Linux Processes',
    secCores: 'Live 4-Core ARM Load & 8 GB RAM',
    secScenario: 'Pick a Real-World Project Scenario',
    cmpPiName: 'Raspberry Pi (SBC)',
    cmpEspName: 'ESP32 (MCU)',
    hudOff: 'Standby / Off',
    hudBooting: 'Linux Booting',
    hudDesktop: 'Linux Desktop Ready',
    verdictSbc: '🏆 Best Fit: Raspberry Pi (SBC)',
    verdictMcu: '🏆 Best Fit: ESP32 (MCU)',
    running: 'ON',
    stopped: 'OFF',
    stepFmt: (i, n) => 'Step ' + i + ' / ' + n,
  },
};

const $ = (id) => document.getElementById(id);
const audio = createAudio();
let state = createInitialState();
let demoActive = false;
let demoIndex = 0;
let demoTimer = 0;
let demoManualPaused = false;
let demoSnapshot = null;
let sceneApi = null;

function getLang() {
  return document.documentElement.lang === 'en' ? 'en' : 'zh';
}

function t(key) {
  const dict = I18N[getLang()] || I18N.zh;
  return dict[key] ?? I18N.zh[key] ?? key;
}

function setPanelExpanded(expanded) {
  const rail = $('railPanel');
  const handle = $('panelHandle');
  rail.classList.toggle('is-collapsed', !expanded);
  handle.setAttribute('aria-expanded', String(expanded));
}

function buildStaticLists() {
  // Part buttons
  const partWrap = $('partButtons');
  partWrap.innerHTML = '';
  PART_ORDER.forEach((id) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip-btn';
    btn.dataset.part = id;
    btn.addEventListener('click', () => {
      audio.click();
      state = { ...state, selectedPart: id };
      if (sceneApi) sceneApi.focusPart(id);
      renderAll();
    });
    partWrap.appendChild(btn);
  });

  // Pin filter buttons
  const pinWrap = $('pinFilterButtons');
  pinWrap.innerHTML = '';
  PIN_GROUPS.forEach((g) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip-btn';
    btn.dataset.pin = g;
    btn.addEventListener('click', () => {
      audio.click();
      state = { ...state, pinFilter: g };
      renderAll();
    });
    pinWrap.appendChild(btn);
  });

  // Task buttons
  const taskWrap = $('taskList');
  taskWrap.innerHTML = '';
  Object.values(TASKS).forEach((task) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'task-item';
    btn.dataset.task = task.id;
    btn.innerHTML = '<div><span class="task-item__name"></span><span class="task-item__desc"></span></div><span class="task-pill"></span>';
    btn.addEventListener('click', () => {
      const nextOn = !state.tasks[task.id];
      audio.toggle(nextOn);
      state = {
        ...state,
        bootStage: 4,
        tasks: { ...state.tasks, [task.id]: nextOn },
      };
      renderAll();
    });
    taskWrap.appendChild(btn);
  });

  // Core meters
  const meterWrap = $('coreMeters');
  meterWrap.innerHTML = '';
  const colors = ['#38bdf8', '#34d399', '#fbbf24', '#f472b6'];
  for (let i = 0; i < 4; i++) {
    const el = document.createElement('div');
    el.className = 'meter';
    el.innerHTML =
      '<div class="meter__head"><span>Core ' + i + '</span><span class="mono" id="corePct' + i + '">0%</span></div>' +
      '<div class="progress"><div class="progress__fill" id="coreBar' + i + '" style="width:0%;background:' + colors[i] + '"></div></div>';
    meterWrap.appendChild(el);
  }

  // Scenario buttons
  const scenWrap = $('scenarioButtons');
  scenWrap.innerHTML = '';
  Object.values(COMPARE_SCENARIOS).forEach((sc) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip-btn';
    btn.dataset.scenario = sc.id;
    btn.addEventListener('click', () => {
      audio.click();
      state = { ...state, compareScenario: sc.id };
      renderAll();
    });
    scenWrap.appendChild(btn);
  });
}

function renderAll() {
  const lang = getLang();
  const metrics = computeSystemMetrics(state);

  document.querySelectorAll('[data-t]').forEach((el) => {
    const key = el.dataset.t;
    if (key) el.textContent = t(key);
  });

  const isDark = document.documentElement.dataset.theme === 'dark';
  $('langBtn').textContent = lang === 'zh' ? 'EN' : '中';
  $('themeBtn').textContent = isDark ? '☀️' : '🌙';
  $('sfxBtn').textContent = audio.isEnabled() ? '🔊' : '🔇';
  $('sfxBtn').setAttribute('aria-pressed', String(audio.isEnabled()));

  $('demoBtn').setAttribute('aria-pressed', String(demoActive));
  $('demoBtn').querySelector('span').textContent = t(demoActive ? 'demoStop' : 'demoBtn');

  $('xrayQuickBtn').setAttribute('aria-pressed', String(state.xray));
  $('xrayQuickBtn').querySelector('span').textContent = t(state.xray ? 'xrayClose' : 'xrayBtn');
  $('xrayPanelBtn').setAttribute('aria-pressed', String(state.xray));
  $('xrayPanelBtn').textContent = t(state.xray ? 'closeXray' : 'openXray');

  // HUD
  const osChip = $('osChip');
  const osState = metrics.bootStage === 0 ? 'off' : (metrics.isBooted ? 'desktop' : 'booting');
  osChip.dataset.state = osState;
  $('osText').textContent = osState === 'off' ? t('hudOff') : (osState === 'desktop' ? t('hudDesktop') : t('hudBooting'));
  $('cpuText').textContent =
    (lang === 'zh' ? '4核 ' : '4-Core ') + metrics.avgCpu + '% · RAM ' + (metrics.ramUsedMb / 1024).toFixed(1) + '/8 GB';
  $('powerText').textContent = '⚡ ' + metrics.powerWatts.toFixed(1) + ' W · ' + metrics.tempC + '°C';

  // Camera buttons
  document.querySelectorAll('.cam-btn').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.cam === state.cam));
  });

  // Tabs & panes
  document.querySelectorAll('.tab').forEach((btn) => {
    const active = btn.dataset.tab === state.tab;
    btn.setAttribute('aria-selected', String(active));
  });
  ['parts', 'linux', 'compare'].forEach((id) => {
    $('pane-' + id).hidden = state.tab !== id;
  });

  // Part buttons & info card
  document.querySelectorAll('#partButtons .chip-btn').forEach((btn) => {
    const part = PARTS[btn.dataset.part];
    btn.textContent = (part.shortName || part.name)[lang];
    btn.setAttribute('aria-pressed', String(btn.dataset.part === state.selectedPart));
  });
  const selPart = PARTS[state.selectedPart] || PARTS.soc;
  $('partTag').textContent = selPart.tag[lang];
  $('partName').textContent = selPart.name[lang];
  $('partWhat').textContent = selPart.what[lang];
  $('partDoing').textContent = selPart.doing[lang];
  $('partSpec').textContent = selPart.spec[lang];

  // Pin filter buttons
  document.querySelectorAll('#pinFilterButtons .chip-btn').forEach((btn) => {
    btn.textContent = t('pin_' + btn.dataset.pin);
    btn.setAttribute('aria-pressed', String(btn.dataset.pin === state.pinFilter));
  });

  // Linux boot & tasks
  const stageInfo = BOOT_STAGES[metrics.bootStage] || BOOT_STAGES[0];
  $('bootStageTitle').textContent = stageInfo.label[lang];
  $('bootStageDesc').textContent = stageInfo.detail[lang];
  $('bootPct').textContent = metrics.bootProgress + '%';
  $('bootBarFill').style.width = metrics.bootProgress + '%';

  document.querySelectorAll('#taskList .task-item').forEach((btn) => {
    const task = TASKS[btn.dataset.task];
    const on = metrics.isBooted && !!state.tasks[task.id];
    btn.setAttribute('aria-pressed', String(on));
    btn.querySelector('.task-item__name').textContent = task.name[lang];
    btn.querySelector('.task-item__desc').textContent = task.desc[lang];
    btn.querySelector('.task-pill').textContent = t(on ? 'running' : 'stopped');
  });

  metrics.coreLoads.forEach((load, i) => {
    $('corePct' + i).textContent = load + '%';
    $('coreBar' + i).style.width = load + '%';
  });
  $('ramLabel').textContent = 'RAM ' + (metrics.ramUsedMb / 1024).toFixed(1) + ' / 8.0 GB';
  $('gpuLabel').textContent = 'GPU ' + metrics.gpuLoad + '%';
  $('ramBarFill').style.width = metrics.ramPct + '%';

  // Compare tab
  document.querySelectorAll('#scenarioButtons .chip-btn').forEach((btn) => {
    const sc = COMPARE_SCENARIOS[btn.dataset.scenario];
    btn.textContent = sc.label[lang];
    btn.setAttribute('aria-pressed', String(btn.dataset.scenario === state.compareScenario));
  });
  const cmp = getScenarioComparison(state.compareScenario);
  $('verdictBadge').textContent = cmp.winner === 'sbc' ? t('verdictSbc') : t('verdictMcu');
  $('verdictSummary').textContent = cmp.summary[lang];
  $('cmpRpi').classList.toggle('is-winner', cmp.winner === 'sbc');
  $('cmpEsp').classList.toggle('is-winner', cmp.winner === 'mcu');
  $('cmpRpiFit').textContent = cmp.rpi.fit[lang];
  $('cmpEspFit').textContent = cmp.esp32.fit[lang];
  $('cmpRpiList').innerHTML = [cmp.rpi.cpu, cmp.rpi.ram, cmp.rpi.os, cmp.rpi.power].map((v) => '<li>' + (typeof v === 'string' ? v : v[lang]) + '</li>').join('');
  $('cmpEspList').innerHTML = [cmp.esp32.cpu, cmp.esp32.ram, cmp.esp32.os, cmp.esp32.power].map((v) => '<li>' + (typeof v === 'string' ? v : v[lang]) + '</li>').join('');

  // Guided demo card
  const demoCard = $('demoCard');
  demoCard.hidden = !demoActive;
  if (demoActive) {
    const step = DEMO_STEPS[demoIndex];
    const fmt = (I18N[lang] || I18N.zh).stepFmt;
    $('demoBadge').textContent = fmt(demoIndex + 1, DEMO_STEPS.length);
    $('demoTitle').textContent = step.title[lang];
    $('demoWhat').textContent = step.what[lang];
    $('demoHow').textContent = step.how[lang];
    $('demoPrevBtn').disabled = demoIndex === 0;
    $('demoNextBtn').querySelector('span').textContent =
      demoIndex === DEMO_STEPS.length - 1 ? t('finish') : t('next');
  }

  if (sceneApi) {
    sceneApi.updateState(state, metrics, lang);
  }
}

// === Guided 5-Step Demo ===
function clearDemoTimer() {
  if (demoTimer) {
    clearTimeout(demoTimer);
    demoTimer = 0;
  }
}

function scheduleDemoAdvance() {
  clearDemoTimer();
  if (!demoActive || demoManualPaused) return;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (!demoActive || demoManualPaused) return;
      demoTimer = setTimeout(() => {
        if (!demoActive || demoManualPaused) return;
        if (demoIndex < DEMO_STEPS.length - 1) {
          applyDemoStep(demoIndex + 1, false);
        } else {
          stopDemo();
        }
      }, 14000);
    });
  });
}

function applyDemoStep(index, manual = false) {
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

// === Event Wiring ===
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

  function toggleXray() {
    const next = !state.xray;
    audio.xray(next);
    const nextCam = next ? 'soc' : state.cam;
    state = { ...state, xray: next, selectedPart: 'soc', cam: nextCam };
    if (next && sceneApi) sceneApi.setCameraPreset('soc');
    renderAll();
  }
  $('xrayQuickBtn').addEventListener('click', toggleXray);
  $('xrayPanelBtn').addEventListener('click', toggleXray);

  $('sfxBtn').addEventListener('click', () => {
    audio.setEnabled(!audio.isEnabled());
    if (audio.isEnabled()) audio.click();
    renderAll();
  });

  $('themeBtn').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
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

  document.querySelectorAll('.cam-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.click();
      state = { ...state, cam: btn.dataset.cam };
      if (sceneApi) sceneApi.setCameraPreset(btn.dataset.cam);
      renderAll();
    });
  });

  document.querySelectorAll('.tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.click();
      state = { ...state, tab: btn.dataset.tab };
      renderAll();
    });
  });

  $('bootPowerBtn').addEventListener('click', () => {
    audio.bootStep(0);
    state = { ...state, bootStage: 0 };
    renderAll();
  });
  $('bootStepBtn').addEventListener('click', () => {
    const nextStage = state.bootStage >= 4 ? 1 : state.bootStage + 1;
    audio.bootStep(nextStage);
    state = { ...state, bootStage: nextStage };
    renderAll();
  });
  $('bootFullBtn').addEventListener('click', () => {
    audio.desktopReady();
    state = { ...state, bootStage: 4, tasks: { ...state.tasks, desktop: true } };
    renderAll();
  });

  // Subscribe to KidsLab shell preferences (theme & lang)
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

function init() {
  buildStaticLists();
  wireEvents();
  setPanelExpanded(window.innerWidth > 760);

  try {
    sceneApi = createScene($('scene'), {
      onSelectPart(partId) {
        audio.click();
        state = { ...state, selectedPart: partId, tab: 'parts' };
        if (sceneApi) sceneApi.focusPart(partId);
        renderAll();
      },
    });
    sceneApi.setTheme(document.documentElement.dataset.theme || 'light');
  } catch (err) {
    console.error('WebGL init failed:', err);
    $('nogl').hidden = false;
  }

  renderAll();
}

init();
