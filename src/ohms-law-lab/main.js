// ohms-law-lab — 主控逻辑、U-I 图线绘制与 5 步流程化引导演示
import { createAudio } from './audio.js';
import {
  clearObservations,
  createExperiment,
  fmtNum,
  measureCircuit,
  patchSetup,
  plotPoint,
  recordObservation,
  restoreExperiment,
  theoryCurvePoints,
} from './model.mjs';
import { createScene } from './scene.js';

const SAVE_KEY = 'kidslab.ohms-law-lab';
const SVG_NS = 'http://www.w3.org/2000/svg';
const $ = (id) => document.getElementById(id);

const I18N = {
  zh: {
    doc: '⚡ 欧姆定律实验室 · KidsLab',
    back: '返回平台',
    title: '欧姆定律实验室',
    fallback: '这台设备暂时不能显示 3D 实验台，仍可以用右侧面板调节电压与电阻并查看 U-I 曲线。',
    demoBtn: '完整演示',
    demoStop: '退出演示',
    demoWhat: '这是什么',
    demoPlay: '怎么玩',
    demoPrev: '上一步',
    demoNext: '下一步',
    demoDone: '完成演示',
    demoClose: '结束演示',
    demoStepOf: (i, n) => '步骤 ' + i + ' / ' + n,
    hudU: '电压 U',
    hudI: '电流 I',
    hudR: '电阻 R',
    hudP: '功率 P',
    observeTitle: '调节电压或点击 3D 刀闸，观察电流珠与指针表盘变化',
    perspective: '立体',
    topView: '俯视',
    zoomIn: '放大',
    zoomOut: '缩小',
    record: '记下这一组读数',
    switchClosed: '刀闸：闭合',
    switchOpen: '刀闸：断开',
    panelTitle: '实验控制台',
    loadLabel: '切换负载',
    loadResistor: '定值电阻',
    loadRheostat: '滑动变阻器',
    loadBulb: '小灯泡',
    loadShort: { resistor: '定阻', rheostat: '变阻', bulb: '灯泡' },
    voltageLabel: '稳压电源 U',
    fixedResLabel: '定值电阻 R',
    rheostatLabel: '滑片阻值 R',
    bulbResLabel: '灯丝动态阻值',
    bulbHint: '额定安全电压 ≤ 9.0 V，温度升高阻值增大，U-I 曲线向下弯曲',
    ammeterRange: '电流表量程',
    voltmeterRange: '电压表量程',
    notebookTitle: 'U-I 特性曲线与记录本',
    reset: '清空',
    trial: '#',
    colLoad: '负载',
    noteLive: '电流表串联测干路电流，电压表并联在负载两端。',
    noteOpen: '刀闸开关已断开，电路无电流（I = 0），闭合开关后再测量。',
    noteBulbOverload: '小灯泡过载保护已触发（U > 9.0 V），请调低电压至 9.0 V 以下恢复！',
    noteAmpOverload: '电流表超量程保护已断开，请将电流表量程切大或调低电压。',
    noteVoltOverload: '电压表超量程保护已断开，请将电压表量程切大或调低电压。',
    demoSteps: [
      {
        title: '① 认识欧姆定律实验台',
        what: '左上角是可调直流稳压电源，中间红色表盘是串联电流表，右上角蓝色表盘是并联电压表，前排左侧是刀闸开关、右侧是可切换负载。',
        play: '拖空白处可旋转 3D 视角，点击 3D 刀闸可直接开合电路，右上角按钮可随时切换负载。',
      },
      {
        title: '② 闭合开关，调高电压 U',
        what: '保持 10 Ω 定值电阻不变，把电源电压从 2.0 V 调到 6.0 V，电流珠跑快 3 倍，电流表指针从 0.20 A 摆到 0.60 A（I 与 U 成正比）。',
        play: '拖「稳压电源 U」滑块，对照顶部 HUD 和 3D 电流珠流速，感受电压越大推力越强。',
      },
      {
        title: '③ 换大电阻 R，看电流减半',
        what: '保持电压 6.0 V 不变，把定值电阻从 10 Ω 换到 20 Ω，色环由棕黑黑变为红黑黑，电流从 0.60 A 减半为 0.30 A，验证 I = U / R。',
        play: '切换 5 Ω / 10 Ω / 20 Ω 按钮，看 U-I 图上过原点的虚线斜率 1/R 如何改变。',
      },
      {
        title: '④ 滑动变阻器与点亮小灯泡',
        what: '切换到小灯泡后，电压升高使电功率 P = U·I 增大、灯丝发亮；灯丝升温导致阻值变大，U-I 曲线不再是直线而是向下弯曲！',
        play: '也可切到「滑动变阻器」拖动 3D 滑片连续调阻，或把小灯泡调超 9 V 体验过载保护。',
      },
      {
        title: '⑤ 轮到你动手做 U-I 测量',
        what: '改变不同电压并点「记下这一组读数」，所有 (U, I) 数据点会自动落在 U-I 坐标图上，连出欧姆定律的直线与灯泡曲线。',
        play: '演示完毕！现在请自己多测几组 10 Ω、20 Ω 和小灯泡的数据点对比斜率吧。',
      },
    ],
  },
  en: {
    doc: "⚡ Ohm's Law Lab · KidsLab",
    back: 'Back',
    title: "Ohm's Law Lab",
    fallback: 'WebGL is unavailable on this device. You can still use the control panel to tune U, R and inspect the U-I curve.',
    demoBtn: 'Guided Demo',
    demoStop: 'Stop Demo',
    demoWhat: 'What it is',
    demoPlay: 'How to play',
    demoPrev: 'Prev',
    demoNext: 'Next',
    demoDone: 'Finish',
    demoClose: 'Close demo',
    demoStepOf: (i, n) => 'Step ' + i + ' / ' + n,
    hudU: 'Voltage U',
    hudI: 'Current I',
    hudR: 'Resistance R',
    hudP: 'Power P',
    observeTitle: 'Tune voltage or click the 3D knife switch to watch current beads and meters',
    perspective: '3D',
    topView: 'Top',
    zoomIn: 'Zoom +',
    zoomOut: 'Zoom −',
    record: 'Record Reading',
    switchClosed: 'Switch: Closed',
    switchOpen: 'Switch: Open',
    panelTitle: 'Lab Controls',
    loadLabel: 'Load Component',
    loadResistor: 'Fixed R',
    loadRheostat: 'Rheostat',
    loadBulb: 'Light Bulb',
    loadShort: { resistor: 'Fix', rheostat: 'Rheo', bulb: 'Bulb' },
    voltageLabel: 'DC Supply U',
    fixedResLabel: 'Fixed Resistor R',
    rheostatLabel: 'Rheostat Wiper R',
    bulbResLabel: 'Dynamic Filament R',
    bulbHint: 'Rated ≤ 9.0 V. Heating raises resistance so the U-I curve bends downward.',
    ammeterRange: 'Ammeter Range',
    voltmeterRange: 'Voltmeter Range',
    notebookTitle: 'U-I Plot & Notebook',
    reset: 'Clear',
    trial: '#',
    colLoad: 'Load',
    noteLive: 'Ammeter is wired in series; voltmeter is wired in parallel across the load.',
    noteOpen: 'Knife switch is open (I = 0). Close the switch to measure.',
    noteBulbOverload: 'Bulb overload protection tripped (U > 9.0 V). Lower voltage to ≤ 9.0 V to resume.',
    noteAmpOverload: 'Ammeter over-range protection tripped. Choose a larger range or lower voltage.',
    noteVoltOverload: 'Voltmeter over-range protection tripped. Choose a larger range or lower voltage.',
    demoSteps: [
      {
        title: "① Meet the Ohm's Law Bench",
        what: 'Top-left is the DC supply, center is the series ammeter (red), top-right is the parallel voltmeter (blue), and front row holds the knife switch and swappable load.',
        play: 'Drag empty space to orbit the 3D bench, click the 3D knife switch to open/close, and switch loads anytime.',
      },
      {
        title: '② Close Switch & Raise Voltage U',
        what: 'With R = 10 Ω fixed, raising U from 2.0 V to 6.0 V triples bead speed and swings the ammeter from 0.20 A to 0.60 A (I ∝ U).',
        play: 'Drag the DC Supply U slider and watch current bead speed scale linearly with voltage.',
      },
      {
        title: '③ Double Resistance R, Halve Current',
        what: 'Holding U = 6.0 V and swapping 10 Ω to 20 Ω updates the color bands and halves current from 0.60 A to 0.30 A (I = U / R).',
        play: 'Switch between 5 Ω, 10 Ω, and 20 Ω to see the slope 1/R change on the U-I plot.',
      },
      {
        title: '④ Rheostat & Glowing Light Bulb',
        what: 'Switching to the light bulb shows P = U·I brightness; as the filament heats up, its resistance rises and the U-I plot bends into a curve!',
        play: 'Try dragging the 3D rheostat wiper or pushing the bulb above 9 V to test overload protection.',
      },
      {
        title: '⑤ Your Turn: Plot the U-I Curve',
        what: 'Tap "Record Reading" across several voltages to plot (U, I) points and compare straight ohmic lines against the curved bulb plot.',
        play: 'Demo complete! Measure a few points for 10 Ω, 20 Ω, and the bulb to verify Ohm’s Law yourself.',
      },
    ],
  },
};

function currentLang() {
  return document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';
}
function t(key) {
  return I18N[currentLang()][key];
}

// Persistence
function loadSaved() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createExperiment();
    return restoreExperiment(JSON.parse(raw));
  } catch {
    return createExperiment();
  }
}

function saveExperiment(exp) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(exp));
  } catch { /* private mode */ }
}

let experiment = loadSaved();
const audio = createAudio(SAVE_KEY);

// 3D Scene
let sceneApi = null;
try {
  sceneApi = createScene($('circuitScene'), {
    onToggleSwitch() {
      exitDemoForUserAction();
      audio.click();
      experiment = patchSetup(experiment, { switchClosed: !experiment.setup.switchClosed });
      saveExperiment(experiment);
      render();
    },
    onRheostatDrag(ohm) {
      exitDemoForUserAction();
      if (experiment.setup.rheostatOhm !== ohm) {
        experiment = patchSetup(experiment, { rheostatOhm: ohm });
        saveExperiment(experiment);
        render();
      }
    },
  });
} catch {
  $('nogl').hidden = false;
}

// SVG helpers
function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
  return node;
}

function renderGraphInto(container, setup, reading, observations, bounds, compact) {
  container.innerHTML = '';

  if (!compact) {
    // Grid ticks
    for (let u = 3; u <= 12; u += 3) {
      const pt = plotPoint(u, 0, bounds);
      container.appendChild(svgEl('line', { x1: pt.x, y1: bounds.y0, x2: pt.x, y2: bounds.y0 - bounds.h, class: 'grid-line' }));
      const lbl = svgEl('text', { x: pt.x, y: bounds.y0 + 13, 'text-anchor': 'middle', class: 'axis-label' });
      lbl.textContent = u + 'V';
      container.appendChild(lbl);
    }
    for (let curr = 0.5; curr <= 2.5; curr += 0.5) {
      const pt = plotPoint(0, curr, bounds);
      container.appendChild(svgEl('line', { x1: bounds.x0, y1: pt.y, x2: bounds.x0 + bounds.w, y2: pt.y, class: 'grid-line' }));
      const lbl = svgEl('text', { x: bounds.x0 - 5, y: pt.y + 3, 'text-anchor': 'end', class: 'axis-label' });
      lbl.textContent = curr.toFixed(1);
      container.appendChild(lbl);
    }
    const uAxis = svgEl('text', { x: bounds.x0 + bounds.w, y: bounds.y0 + 25, 'text-anchor': 'end', class: 'axis-label' });
    uAxis.textContent = 'U (V)';
    const iAxis = svgEl('text', { x: bounds.x0 + 4, y: 12, class: 'axis-label' });
    iAxis.textContent = 'I (A)';
    container.appendChild(uAxis);
    container.appendChild(iAxis);
  }

  // Theoretical curve for current load
  const curvePts = theoryCurvePoints(setup, 24);
  const d = curvePts
    .map((p, idx) => {
      const pt = plotPoint(p.voltageV, p.currentA, bounds);
      return (idx === 0 ? 'M' : 'L') + pt.x + ' ' + pt.y;
    })
    .join(' ');
  container.appendChild(svgEl('path', {
    d,
    class: 'theory-path' + (setup.loadType === 'bulb' ? ' theory-path--bulb' : ''),
    'data-theory-curve': setup.loadType,
  }));

  // Recorded observation dots
  observations.forEach((obs) => {
    const pt = plotPoint(obs.voltageV, obs.currentA, bounds);
    container.appendChild(svgEl('circle', {
      cx: pt.x,
      cy: pt.y,
      r: compact ? 2.6 : 4,
      class: 'obs-dot' + (obs.loadType === 'bulb' ? ' obs-dot--bulb' : ''),
      'data-history-point': '1',
    }));
  });

  // Live point
  if (reading.ok) {
    const livePt = plotPoint(reading.voltageV, reading.currentA, bounds);
    container.appendChild(svgEl('circle', {
      cx: livePt.x,
      cy: livePt.y,
      r: compact ? 3.5 : 5.2,
      class: 'live-dot',
      'data-live-point': '1',
    }));
  }
}

// Guided Demo Engine (5 steps, decoupled timing, zero notebook pollution)
const DEMO_STEP_DURATION_MS = 9000;
let demoActive = false;
let demoStep = 0;
let demoStepStartedAt = 0;
let demoSubDone = false;
let preDemoExperiment = null;

function renderDemoCard() {
  const card = $('demoCard');
  const btn = $('demoBtn');
  btn.setAttribute('aria-pressed', String(demoActive));
  btn.innerHTML = (demoActive ? '⏹ ' : '▶ ') + '<span>' + t(demoActive ? 'demoStop' : 'demoBtn') + '</span>';
  card.hidden = !demoActive;
  $('missionTitle').hidden = demoActive;

  if (!demoActive) {
    sceneApi?.setDemoHighlight(-1);
    return;
  }

  const dict = I18N[currentLang()];
  const steps = dict.demoSteps;
  const cur = steps[demoStep];
  $('demoBadge').textContent = dict.demoStepOf(demoStep + 1, steps.length);
  $('demoTitle').textContent = cur.title;
  $('demoWhatText').textContent = cur.what;
  $('demoPlayText').textContent = cur.play;
  $('demoCloseBtn').setAttribute('aria-label', dict.demoClose);
  $('demoPrevBtn').disabled = demoStep === 0;
  $('demoNextBtn').textContent = demoStep === steps.length - 1 ? dict.demoDone : dict.demoNext;
  $('demoSteps').innerHTML = steps
    .map((_, idx) => '<li class="' + (idx < demoStep ? 'is-done' : idx === demoStep ? 'is-now' : '') + '"></li>')
    .join('');
}

function applyDemoStep(idx) {
  demoStep = Math.max(0, Math.min(4, idx));
  demoStepStartedAt = performance.now();
  demoSubDone = false;

  const baseObs = preDemoExperiment ? preDemoExperiment.observations : experiment.observations;
  if (demoStep === 0) {
    experiment = createExperiment({ loadType: 'resistor', switchClosed: true, voltageV: 3.0, fixedOhm: 10, ammeterRangeA: 3, voltmeterRangeV: 15 }, baseObs);
    sceneApi?.setView('perspective');
  } else if (demoStep === 1) {
    experiment = createExperiment({ loadType: 'resistor', switchClosed: true, voltageV: 2.0, fixedOhm: 10, ammeterRangeA: 3, voltmeterRangeV: 15 }, baseObs);
  } else if (demoStep === 2) {
    experiment = createExperiment({ loadType: 'resistor', switchClosed: true, voltageV: 6.0, fixedOhm: 20, ammeterRangeA: 3, voltmeterRangeV: 15 }, baseObs);
  } else if (demoStep === 3) {
    experiment = createExperiment({ loadType: 'bulb', switchClosed: true, voltageV: 6.0, fixedOhm: 10, ammeterRangeA: 3, voltmeterRangeV: 15 }, baseObs);
  } else if (demoStep === 4) {
    experiment = createExperiment({ loadType: 'resistor', switchClosed: true, voltageV: 4.0, fixedOhm: 10, ammeterRangeA: 3, voltmeterRangeV: 15 }, baseObs);
  }
  sceneApi?.setDemoHighlight(demoStep);
  render();
  renderDemoCard();
}

function startDemo() {
  audio.unlock?.();
  audio.click?.();
  preDemoExperiment = structuredClone(experiment);
  demoActive = true;
  applyDemoStep(0);
}

function stopDemo(restoreSnapshot = true) {
  if (!demoActive) return;
  demoActive = false;
  if (restoreSnapshot && preDemoExperiment) {
    experiment = preDemoExperiment;
  }
  preDemoExperiment = null;
  sceneApi?.setDemoHighlight(-1);
  render();
  renderDemoCard();
}

function exitDemoForUserAction() {
  if (!demoActive) return;
  // User actively took over: keep current live bench setup & original unpolluted observations
  const savedObs = preDemoExperiment ? preDemoExperiment.observations : experiment.observations;
  experiment = { ...experiment, observations: savedObs };
  demoActive = false;
  preDemoExperiment = null;
  sceneApi?.setDemoHighlight(-1);
  renderDemoCard();
}

setInterval(() => {
  if (!demoActive || document.hidden) return;
  const elapsed = performance.now() - demoStepStartedAt;
  // Mid-step choreography
  if (demoStep === 1 && !demoSubDone && elapsed >= 1800) {
    demoSubDone = true;
    experiment = patchSetup(experiment, { voltageV: 6.0 });
    render();
  } else if (demoStep === 3 && !demoSubDone && elapsed >= 2200) {
    demoSubDone = true;
    experiment = patchSetup(experiment, { voltageV: 8.4 });
    render();
  }
  if (elapsed >= DEMO_STEP_DURATION_MS) {
    if (demoStep < 4) {
      applyDemoStep(demoStep + 1);
    } else {
      stopDemo(true);
    }
  }
}, 250);

// Render UI & Scene
function render() {
  const { setup, observations } = experiment;
  const reading = measureCircuit(setup);

  $('app').dataset.status = reading.status;

  // HUD readouts
  $('voltReadout').textContent = reading.ok ? reading.voltageV.toFixed(1) + ' V' : '0.0 V';
  $('ampReadout').textContent = reading.ok ? fmtNum(reading.currentA, 2) + ' A' : '0 A';
  $('resistorReadout').textContent = fmtNum(reading.resistanceOhm, 1) + ' Ω';
  $('powerReadout').textContent = reading.ok ? reading.powerW.toFixed(2) + ' W' : '0.00 W';

  // Panel controls sync
  $('voltageSelect').value = String(setup.voltageV);
  $('voltageValue').textContent = setup.voltageV.toFixed(1) + ' V';

  $('fixedResWrap').hidden = setup.loadType !== 'resistor';
  $('rheostatWrap').hidden = setup.loadType !== 'rheostat';
  $('bulbInfoWrap').hidden = setup.loadType !== 'bulb';

  $('fixedResValue').textContent = setup.fixedOhm + ' Ω';
  $('rheostatSelect').value = String(setup.rheostatOhm);
  $('rheostatValue').textContent = setup.rheostatOhm + ' Ω';
  $('bulbResValue').textContent = fmtNum(reading.resistanceOhm, 2) + ' Ω';

  $('ammeterRange').value = String(setup.ammeterRangeA);
  $('voltmeterRange').value = String(setup.voltmeterRangeV);

  const loadNames = { resistor: t('loadResistor'), rheostat: t('loadRheostat'), bulb: t('loadBulb') };
  $('loadTag').textContent = loadNames[setup.loadType];

  document.querySelectorAll('[data-load]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.load === setup.loadType));
  });
  document.querySelectorAll('[data-ohm]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.ohm) === setup.fixedOhm));
  });

  // Switch button
  const swBtn = $('switchBtn');
  swBtn.setAttribute('aria-pressed', String(setup.switchClosed));
  swBtn.textContent = setup.switchClosed ? t('switchClosed') : t('switchOpen');

  // Record button
  $('recordBtn').disabled = !reading.ok;

  // Formula readout
  $('calculation').textContent = reading.ok
    ? 'I = U / R = ' + reading.voltageV.toFixed(1) + ' V / ' + fmtNum(reading.resistanceOhm, 1) + ' Ω = ' + fmtNum(reading.currentA, 3) + ' A · P = ' + reading.powerW.toFixed(2) + ' W'
    : 'U = ' + setup.voltageV.toFixed(1) + ' V · R = ' + fmtNum(reading.resistanceOhm, 1) + ' Ω · I = 0 A';

  // Status / Protection note
  const noteEl = $('instrumentNote');
  let noteKey = 'noteLive';
  let isWarn = false;
  if (reading.reason === 'switch-open') { noteKey = 'noteOpen'; isWarn = true; }
  else if (reading.reason === 'bulb-overload') { noteKey = 'noteBulbOverload'; isWarn = true; }
  else if (reading.reason === 'ammeter-overload') { noteKey = 'noteAmpOverload'; isWarn = true; }
  else if (reading.reason === 'voltmeter-overload') { noteKey = 'noteVoltOverload'; isWarn = true; }
  noteEl.textContent = t(noteKey);
  noteEl.classList.toggle('is-warn', isWarn);

  // Graphs (mini HUD + full panel)
  renderGraphInto($('miniGraphLines'), setup, reading, observations, { x0: 20, y0: 58, w: 148, h: 48, maxU: 12, maxI: 2.5 }, true);
  renderGraphInto($('graphLines'), setup, reading, observations, { x0: 36, y0: 146, w: 256, h: 124, maxU: 12, maxI: 2.5 }, false);

  // Observation table
  $('trialCount').textContent = String(observations.length);
  const tbody = $('trialRows');
  tbody.innerHTML = '';
  const shortLabels = t('loadShort');
  observations.forEach((obs, idx) => {
    const tr = document.createElement('tr');
    [idx + 1, shortLabels[obs.loadType] || obs.loadType, obs.voltageV.toFixed(1), fmtNum(obs.currentA, 3), fmtNum(obs.resistanceOhm, 1)].forEach((val) => {
      const td = document.createElement('td');
      td.textContent = String(val);
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });

  // 3D Scene sync
  sceneApi?.syncState(setup, reading);
}

function applyTranslations() {
  document.title = t('doc');
  document.querySelectorAll('[data-t]').forEach((el) => {
    const key = el.dataset.t;
    if (I18N[currentLang()][key] && typeof I18N[currentLang()][key] === 'string') {
      el.textContent = I18N[currentLang()][key];
    }
  });
  $('langBtn').textContent = currentLang() === 'zh' ? 'EN' : '中文';
  render();
  renderDemoCard();
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  $('themeBtn').textContent = theme === 'dark' ? '☀️' : '🌙';
  try { localStorage.setItem('kidslab.theme', theme); } catch { /* ignore */ }
  sceneApi?.setTheme(theme);
}

// Event bindings
$('demoBtn').addEventListener('click', () => {
  if (demoActive) stopDemo(true);
  else startDemo();
});
$('demoCloseBtn').addEventListener('click', () => stopDemo(true));
$('demoPrevBtn').addEventListener('click', () => {
  if (demoActive && demoStep > 0) applyDemoStep(demoStep - 1);
});
$('demoNextBtn').addEventListener('click', () => {
  if (!demoActive) return;
  if (demoStep < 4) applyDemoStep(demoStep + 1);
  else stopDemo(true);
});

$('switchBtn').addEventListener('click', () => {
  exitDemoForUserAction();
  audio.click?.();
  experiment = patchSetup(experiment, { switchClosed: !experiment.setup.switchClosed });
  saveExperiment(experiment);
  render();
});

$('voltageSelect').addEventListener('input', (ev) => {
  exitDemoForUserAction();
  experiment = patchSetup(experiment, { voltageV: Number(ev.target.value) });
  saveExperiment(experiment);
  render();
});

$('rheostatSelect').addEventListener('input', (ev) => {
  exitDemoForUserAction();
  experiment = patchSetup(experiment, { rheostatOhm: Number(ev.target.value) });
  saveExperiment(experiment);
  render();
});

document.querySelectorAll('[data-load]').forEach((btn) => {
  btn.addEventListener('click', () => {
    exitDemoForUserAction();
    audio.click?.();
    experiment = patchSetup(experiment, { loadType: btn.dataset.load });
    saveExperiment(experiment);
    render();
  });
});

document.querySelectorAll('[data-ohm]').forEach((btn) => {
  btn.addEventListener('click', () => {
    exitDemoForUserAction();
    audio.click?.();
    experiment = patchSetup(experiment, { fixedOhm: Number(btn.dataset.ohm) });
    saveExperiment(experiment);
    render();
  });
});

$('ammeterRange').addEventListener('change', (ev) => {
  exitDemoForUserAction();
  experiment = patchSetup(experiment, { ammeterRangeA: Number(ev.target.value) });
  saveExperiment(experiment);
  render();
});

$('voltmeterRange').addEventListener('change', (ev) => {
  exitDemoForUserAction();
  experiment = patchSetup(experiment, { voltmeterRangeV: Number(ev.target.value) });
  saveExperiment(experiment);
  render();
});

$('recordBtn').addEventListener('click', () => {
  exitDemoForUserAction();
  const res = recordObservation(experiment);
  if (res.ok) {
    audio.success?.();
    experiment = res.experiment;
    saveExperiment(experiment);
    render();
    try {
      window.KidsLab?.reportProgress?.({
        courseId: 'ohms-law-lab',
        completed: experiment.observations.length >= 3,
        score: Math.min(100, experiment.observations.length * 25),
      });
    } catch { /* ignore */ }
  }
});

$('resetBtn').addEventListener('click', () => {
  exitDemoForUserAction();
  audio.click?.();
  experiment = clearObservations(experiment);
  saveExperiment(experiment);
  render();
});

$('perspectiveBtn').addEventListener('click', () => { audio.click?.(); sceneApi?.setView('perspective'); });
$('topViewBtn').addEventListener('click', () => { audio.click?.(); sceneApi?.setView('top'); });
$('zoomInBtn').addEventListener('click', () => { audio.click?.(); sceneApi?.zoom(1.25); });
$('zoomOutBtn').addEventListener('click', () => { audio.click?.(); sceneApi?.zoom(0.8); });

$('panelHandle').addEventListener('click', () => {
  const panel = $('panel');
  const collapsed = panel.classList.toggle('is-collapsed');
  $('panelHandle').setAttribute('aria-expanded', String(!collapsed));
  $('panelArrow').textContent = collapsed ? '▸' : '▾';
});

$('themeBtn').addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
});

$('langBtn').addEventListener('click', () => {
  const next = currentLang() === 'zh' ? 'en' : 'zh';
  document.documentElement.lang = next === 'zh' ? 'zh-CN' : 'en';
  try { localStorage.setItem('kidslab.lang', next); } catch { /* ignore */ }
  applyTranslations();
});

function syncAudioButtons() {
  $('musicBtn').setAttribute('aria-pressed', String(audio.musicOn));
  $('soundBtn').setAttribute('aria-pressed', String(audio.sfxOn));
  $('soundBtn').textContent = audio.sfxOn ? '🔊' : '🔇';
}
$('musicBtn').addEventListener('click', () => { audio.unlock(); audio.setMusic(!audio.musicOn); syncAudioButtons(); });
$('soundBtn').addEventListener('click', () => { audio.unlock(); audio.setSfx(!audio.sfxOn); syncAudioButtons(); });
syncAudioButtons();

if (window.innerWidth <= 760) {
  $('panel').classList.add('is-collapsed');
  $('panelHandle').setAttribute('aria-expanded', 'false');
  $('panelArrow').textContent = '▸';
}

applyTheme(document.documentElement.dataset.theme || 'light');
applyTranslations();
