import {
  createInitialState,
  cloneState,
  setMode,
  setRgb,
  applyRgbPreset,
  setCmy,
  applyCmyPreset,
  setPrism,
  computeRgbMix,
  computeCmyMix,
  computePrismSpectrum,
  buildSnapshotEntry,
  appendLog,
  clearLogs,
} from './model.mjs';
import { createRainbowScene } from './scene.js';
import { createAudioEngine } from './audio.js';

const STORAGE_KEY = 'kidslab.rainbow-stage.v3';

const I18N = {
  zh: {
    back: '返回平台',
    title: '彩虹舞台',
    controls: '控制台',
    nogl: '浏览器暂时跑不了 3D 彩虹舞台，请换一个支持 WebGL 的浏览器再试。',
    demoStart: '完整演示',
    demoExit: '退出演示',
    demoWhatTag: '这是什么',
    demoHowTag: '怎么玩',
    demoPrev: '← 上一步',
    demoNext: '下一步 →',
    demoFinish: '完成演示 ✓',
    stepLabel: (i, n) => `步骤 ${i} / ${n}`,
    viewStage: '全景舞台',
    viewBackdrop: '幕布正面',
    viewPrism: '棱镜特写',
    viewTop: '俯视光路',
    panelTitle: '光学舞台控制台',
    modeRgb: '💡 色光 RGB',
    modeCmy: '🎨 颜料 CMY',
    modePrism: '🔺 三棱镜',
    hudModeRgb: '色光加色',
    hudModeCmy: '颜料减色',
    hudModePrism: '棱镜色散',
    rgbWhite: '纯白聚光',
    rgbYellow: '暖黄舞台',
    rgbCyan: '梦幻青光',
    rgbMagenta: '品红派对',
    rgbVenn: '三色光斑',
    chRed: '红光 R',
    chGreen: '绿光 G',
    chBlue: '蓝光 B',
    rgbSpread: '光斑交叠距离',
    cmyGreen: '青+黄=绿',
    cmyRed: '品红+黄=红',
    cmyBlue: '青+品红=蓝',
    cmyDark: '三色趋黑',
    cmyPaper: '空白画布',
    chCyan: '青色颜料 C（吸收红光）',
    chMagenta: '品红颜料 M（吸收绿光）',
    chYellow: '黄色颜料 Y（吸收蓝光）',
    prismMatLabel: '棱镜玻璃材质',
    matCrown: '冕牌玻璃',
    matCrystal: '水晶',
    matFlint: '燧石玻璃',
    prismAngleLabel: '白光入射角',
    prismFilterLabel: '前置滤光片',
    fltWhite: '白光全谱',
    fltRg: '仅红绿',
    fltBv: '仅蓝紫',
    statSpread: '色散展开角',
    statBands: '可见光带',
    statRed: '红光偏折',
    statViolet: '紫光偏折',
    logTitle: '配色与光谱快照',
    logSave: '记录',
    logClear: '清空',
    rgbColors: {
      dark: '熄灯暗场',
      white: '纯白光',
      yellow: '明亮黄光',
      cyan: '清透青光',
      magenta: '炫彩品红',
      red: '纯红聚光',
      green: '纯绿聚光',
      blue: '纯蓝聚光',
      warm: '暖色混合光',
      cool: '冷色混合光',
      custom: '自定义舞台光',
    },
    cmyColors: {
      paper: '纯白画布',
      charcoal: '深灰黑（吸收大部分光）',
      green: '鲜明绿色',
      red: '鲜明红色',
      blue: '深邃蓝色',
      cyan: '纯青颜料',
      magenta: '纯品红颜料',
      yellow: '纯黄颜料',
      custom: '混合颜料',
    },
    rgbFormula: (mix) => `${mix.hex.toUpperCase()} · 相对亮度 ${mix.luminance}%`,
    cmyExplain: (mix) => {
      const chMap = { R: '红光', G: '绿光', B: '蓝光' };
      const abs = mix.absorbed.length ? mix.absorbed.map((c) => chMap[c]).join('/') : '几乎不吸收';
      const ref = mix.reflected.length ? mix.reflected.map((c) => chMap[c]).join('/') : '微弱反射';
      return `吸收 ${abs} → 反射 ${ref}`;
    },
    coachRgb: '色光是「加色混合」：红、绿、蓝叠加得越多，舞台和小青蛙就越明亮。',
    coachCmy: '颜料是「减色混合」：每种颜料都会吸收一部分色光，叠加越多反而越暗。',
    coachPrism: '短波紫光折射率高于长波红光，经过三棱镜两次折射后展开成七色彩虹。',
    prismSummary: (spec) => `${spec.visibleCount} 色彩带 · Δθ=${spec.angularSpreadDeg.toFixed(2)}°`,
    prismMeta: (spec) => `入射 ${spec.incidentDeg}° · ${I18N.zh['mat' + spec.material[0].toUpperCase() + spec.material.slice(1)]}`,
    logFormat: (entry) => {
      if (entry.mode === 'rgb') {
        return `💡 RGB(${entry.r}/${entry.g}/${entry.b}) → ${I18N.zh.rgbColors[entry.colorKey] || entry.hex}`;
      }
      if (entry.mode === 'cmy') {
        return `🎨 CMY(${entry.c}/${entry.m}/${entry.y}) → ${I18N.zh.cmyColors[entry.colorKey] || entry.hex}`;
      }
      return `🔺 三棱镜 ${entry.incidentDeg}° · 展开 ${entry.spreadDeg.toFixed(2)}° (${entry.visibleCount}/7 带)`;
    },
    demoSteps: [
      {
        title: '1. 认识 3D 彩虹舞台与 RGB 聚光灯',
        what: '桁架上挂着红、绿、蓝三盏色光聚光灯，同时照向小青蛙与后方弧形幕布；三束色光等量交叠处会合成纯白光。',
        how: '观察幕布中央发光的白色交叠区与小青蛙身上的真实受光，也可以拖拽 3D 画面旋转舞台角度。',
      },
      {
        title: '2. 色光加色混合的魔法',
        what: '色光遵循「加色混合」原理：红光 + 绿光 = 黄光，绿光 + 蓝光 = 青光，红光 + 蓝光 = 品红，越加越亮。',
        how: '现在红灯与绿灯全开、蓝灯关闭，舞台立刻变成温暖的明黄色；稍后你也可以拖动光斑距离看三色交叠。',
      },
      {
        title: '3. 切换到 CMY 颜料减色调色台',
        what: '颜料正好相反，遵循「减色混合」：青色吸收红光、黄色吸收蓝光，两者混在白纸上只剩绿光被反射出来！',
        how: '对比画布上的青+黄=绿与三色叠加趋近深灰黑，感受「色光越加越亮、颜料越混越暗」的根本区别。',
      },
      {
        title: '4. 玻璃三棱镜展开白光彩虹',
        what: '白光其实藏着红橙黄绿青蓝紫多种波长；进入燧石玻璃三棱镜时，短波紫光偏折大于长波红光，展开 400–700 nm 彩虹光谱。',
        how: '观察右侧光谱屏上的七色彩带与展开角，切换冕牌玻璃/燧石玻璃或转动入射角都能改变彩虹宽度。',
      },
      {
        title: '5. 音乐节首席灯光师交给你',
        what: '你已掌握 RGB 加色、CMY 减色与三棱镜色散三大光学法则，现在可以自由组合滤光片与舞台灯光！',
        how: '点击任意滑块、预设、滤光片或拖动 3D 场景即可立即接管，别忘了把满意的配色或光谱「记录」进快照本。',
      },
    ],
  },
  en: {
    back: 'Platform',
    title: 'Rainbow Stage',
    controls: 'Controls',
    nogl: 'Your browser cannot run WebGL for the 3D Rainbow Stage. Please try a WebGL-enabled browser.',
    demoStart: 'Guided Demo',
    demoExit: 'Exit Demo',
    demoWhatTag: 'What this is',
    demoHowTag: 'How to play',
    demoPrev: '← Prev',
    demoNext: 'Next →',
    demoFinish: 'Finish ✓',
    stepLabel: (i, n) => `Step ${i} / ${n}`,
    viewStage: 'Stage',
    viewBackdrop: 'Backdrop',
    viewPrism: 'Prism',
    viewTop: 'Top-Down',
    panelTitle: 'Optical Stage Console',
    modeRgb: '💡 RGB Light',
    modeCmy: '🎨 CMY Paint',
    modePrism: '🔺 Prism',
    hudModeRgb: 'RGB Additive',
    hudModeCmy: 'CMY Subtractive',
    hudModePrism: 'Prism Dispersion',
    rgbWhite: 'Pure White',
    rgbYellow: 'Warm Yellow',
    rgbCyan: 'Dreamy Cyan',
    rgbMagenta: 'Magenta Party',
    rgbVenn: 'Venn Spots',
    chRed: 'Red R',
    chGreen: 'Green G',
    chBlue: 'Blue B',
    rgbSpread: 'Spot Overlap Spread',
    cmyGreen: 'C + Y = Green',
    cmyRed: 'M + Y = Red',
    cmyBlue: 'C + M = Blue',
    cmyDark: 'All 3 ≈ Dark',
    cmyPaper: 'Blank Canvas',
    chCyan: 'Cyan C (absorbs Red)',
    chMagenta: 'Magenta M (absorbs Green)',
    chYellow: 'Yellow Y (absorbs Blue)',
    prismMatLabel: 'Prism Glass Material',
    matCrown: 'Crown Glass',
    matCrystal: 'Crystal',
    matFlint: 'Flint Glass',
    prismAngleLabel: 'Incident Angle',
    prismFilterLabel: 'Optical Filter',
    fltWhite: 'White Full',
    fltRg: 'Red + Green',
    fltBv: 'Blue + Violet',
    statSpread: 'Dispersion Spread',
    statBands: 'Visible Bands',
    statRed: 'Red Bend',
    statViolet: 'Violet Bend',
    logTitle: 'Optical Snapshots',
    logSave: 'Save',
    logClear: 'Clear',
    rgbColors: {
      dark: 'Lights Off',
      white: 'Pure White Light',
      yellow: 'Bright Yellow',
      cyan: 'Vivid Cyan',
      magenta: 'Vibrant Magenta',
      red: 'Pure Red',
      green: 'Pure Green',
      blue: 'Pure Blue',
      warm: 'Warm Mix',
      cool: 'Cool Mix',
      custom: 'Custom Stage Light',
    },
    cmyColors: {
      paper: 'White Canvas',
      charcoal: 'Deep Charcoal',
      green: 'Vivid Green',
      red: 'Vivid Red',
      blue: 'Deep Blue',
      cyan: 'Pure Cyan',
      magenta: 'Pure Magenta',
      yellow: 'Pure Yellow',
      custom: 'Mixed Pigment',
    },
    rgbFormula: (mix) => `${mix.hex.toUpperCase()} · Brightness ${mix.luminance}%`,
    cmyExplain: (mix) => {
      const abs = mix.absorbed.length ? mix.absorbed.join('/') : 'almost none';
      const ref = mix.reflected.length ? mix.reflected.join('/') : 'very little';
      return `Absorbs ${abs} → Reflects ${ref}`;
    },
    coachRgb: 'Light uses additive mixing: combining R, G, and B makes the stage brighter toward pure white.',
    coachCmy: 'Pigments use subtractive mixing: each paint absorbs wavelengths, getting darker as you mix.',
    coachPrism: 'Short-wave violet bends more than red inside glass, fanning white light into a 400–700 nm rainbow.',
    prismSummary: (spec) => `${spec.visibleCount} bands · Δθ=${spec.angularSpreadDeg.toFixed(2)}°`,
    prismMeta: (spec) => `Angle ${spec.incidentDeg}° · ${I18N.en['mat' + spec.material[0].toUpperCase() + spec.material.slice(1)]}`,
    logFormat: (entry) => {
      if (entry.mode === 'rgb') {
        return `💡 RGB(${entry.r}/${entry.g}/${entry.b}) → ${I18N.en.rgbColors[entry.colorKey] || entry.hex}`;
      }
      if (entry.mode === 'cmy') {
        return `🎨 CMY(${entry.c}/${entry.m}/${entry.y}) → ${I18N.en.cmyColors[entry.colorKey] || entry.hex}`;
      }
      return `🔺 Prism ${entry.incidentDeg}° · Δθ ${entry.spreadDeg.toFixed(2)}° (${entry.visibleCount}/7)`;
    },
    demoSteps: [
      {
        title: '1. Meet the 3D Rainbow Stage & RGB Spots',
        what: 'Three truss spotlights (Red, Green, Blue) illuminate the festival frog and backdrop; equal overlap creates pure white light.',
        how: 'Watch the glowing white overlap on the backdrop and the real lighting on the frog. Drag anywhere to orbit.',
      },
      {
        title: '2. Additive Color Mixing Magic',
        what: 'Colored light mixes additively: Red + Green = Yellow, Green + Blue = Cyan, Red + Blue = Magenta—brighter with every beam.',
        how: 'Right now Red and Green are at 100% with Blue off, bathing the frog in warm yellow light.',
      },
      {
        title: '3. Switch to CMY Subtractive Pigments',
        what: 'Pigments work the opposite way: Cyan absorbs Red and Yellow absorbs Blue, leaving mostly Green reflected off the white canvas.',
        how: 'Compare Cyan + Yellow = Green with additive light to see why mixing more paints makes colors darker.',
      },
      {
        title: '4. Unfold White Light with a Glass Prism',
        what: 'White light hides all rainbow wavelengths. Flint glass refracts short-wave violet more strongly than red, fanning 400–700 nm light.',
        how: 'Check the spectrum screen and dispersion angle Δθ; try changing glass material or incident angle.',
      },
      {
        title: '5. Your Turn as Festival Lighting Director',
        what: 'You have seen RGB additive light, CMY subtractive paint, and prism dispersion in action!',
        how: 'Touch any slider, preset, filter, or drag the 3D view to take over and save snapshots to your logbook.',
      },
    ],
  },
};

const DEMO_CONFIGS = [
  { mode: 'rgb', view: 'stage', rgb: { r: 100, g: 100, b: 100, spread: 34 } },
  { mode: 'rgb', view: 'backdrop', rgb: { r: 100, g: 100, b: 0, spread: 28 } },
  { mode: 'cmy', view: 'backdrop', cmy: { c: 100, m: 0, y: 100 } },
  { mode: 'prism', view: 'prism', prism: { incidentDeg: 48, material: 'flint', filter: 'white' } },
  { mode: 'prism', view: 'top', prism: { incidentDeg: 52, material: 'flint', filter: 'white' } },
];

const $ = (id) => document.getElementById(id);

let lang = (() => {
  try {
    return localStorage.getItem('kidslab.lang')
      || (navigator.language && navigator.language.startsWith('zh') ? 'zh' : 'en');
  } catch {
    return 'zh';
  }
})();
if (lang !== 'zh' && lang !== 'en') lang = 'zh';

let theme = document.documentElement.dataset.theme || 'light';

let state = loadState();
let sceneCtrl = null;
const audio = createAudioEngine();

// Guided Demo Engine State
let demoActive = false;
let demoStep = 0;
let demoSnapshot = null;
let demoTimer = 0;
let demoRaf1 = 0;
let demoRaf2 = 0;

function t() {
  return I18N[lang];
}

function loadState() {
  const base = createInitialState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw);
    return {
      ...base,
      mode: ['rgb', 'cmy', 'prism'].includes(saved.mode) ? saved.mode : base.mode,
      view: ['stage', 'backdrop', 'prism', 'top'].includes(saved.view) ? saved.view : base.view,
      rgb: { ...base.rgb, ...(saved.rgb || {}) },
      cmy: { ...base.cmy, ...(saved.cmy || {}) },
      prism: { ...base.prism, ...(saved.prism || {}) },
      logs: Array.isArray(saved.logs) ? saved.logs.slice(0, 12) : [],
    };
  } catch {
    return base;
  }
}

function saveState() {
  if (demoActive) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch { /* ignore */ }
}

function closeMobileDrawer() {
  $('panel').classList.remove('is-open');
  $('panelToggleBtn').setAttribute('aria-expanded', 'false');
}

function clearDemoTimers() {
  if (demoTimer) {
    clearTimeout(demoTimer);
    demoTimer = 0;
  }
  if (demoRaf1) {
    cancelAnimationFrame(demoRaf1);
    demoRaf1 = 0;
  }
  if (demoRaf2) {
    cancelAnimationFrame(demoRaf2);
    demoRaf2 = 0;
  }
}

function applyStaticI18n() {
  const dict = t();
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.querySelectorAll('[data-t]').forEach((el) => {
    const key = el.dataset.t;
    if (typeof dict[key] === 'string') el.textContent = dict[key];
  });
  $('langBtn').textContent = lang === 'zh' ? 'EN' : '中';
  $('themeBtn').textContent = theme === 'dark' ? '☀️' : '🌙';
  $('soundBtn').textContent = audio.isEnabled() ? '🔊' : '🔇';
  $('soundBtn').setAttribute('aria-pressed', String(audio.isEnabled()));
  $('demoBtn').setAttribute('aria-pressed', String(demoActive));
  $('demoBtnIcon').textContent = demoActive ? '⏹' : '▶';
  $('demoBtnLabel').textContent = demoActive ? dict.demoExit : dict.demoStart;
}

function renderHud() {
  const dict = t();
  if (state.mode === 'rgb') {
    const mix = computeRgbMix(state.rgb);
    $('hudMode').textContent = dict.hudModeRgb;
    $('hudSwatch').style.background = mix.hex;
    $('hudResult').textContent = dict.rgbColors[mix.colorKey] || mix.hex;
    $('hudMeta').textContent = `RGB ${state.rgb.r}/${state.rgb.g}/${state.rgb.b}`;
    $('hudCoach').textContent = dict.coachRgb;
  } else if (state.mode === 'cmy') {
    const mix = computeCmyMix(state.cmy);
    $('hudMode').textContent = dict.hudModeCmy;
    $('hudSwatch').style.background = mix.hex;
    $('hudResult').textContent = dict.cmyColors[mix.colorKey] || mix.hex;
    $('hudMeta').textContent = `CMY ${state.cmy.c}/${state.cmy.m}/${state.cmy.y}`;
    $('hudCoach').textContent = dict.coachCmy;
  } else {
    const spec = computePrismSpectrum(state.prism);
    $('hudMode').textContent = dict.hudModePrism;
    $('hudSwatch').style.background =
      'linear-gradient(135deg, #ff3b30, #ffd60a, #30d158, #3b82f6, #9b51e0)';
    $('hudResult').textContent = dict.prismSummary(spec);
    $('hudMeta').textContent = dict.prismMeta(spec);
    $('hudCoach').textContent = dict.coachPrism;
  }
}

function renderPanel() {
  const dict = t();
  document.querySelectorAll('.mode-tab').forEach((btn) => {
    const active = btn.dataset.mode === state.mode;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  $('paneRgb').hidden = state.mode !== 'rgb';
  $('paneCmy').hidden = state.mode !== 'cmy';
  $('panePrism').hidden = state.mode !== 'prism';

  // RGB controls
  $('rgbR').value = String(state.rgb.r);
  $('rgbG').value = String(state.rgb.g);
  $('rgbB').value = String(state.rgb.b);
  $('rgbSpread').value = String(state.rgb.spread);
  $('rgbRVal').textContent = `${state.rgb.r}%`;
  $('rgbGVal').textContent = `${state.rgb.g}%`;
  $('rgbBVal').textContent = `${state.rgb.b}%`;
  $('rgbSpreadVal').textContent = `${state.rgb.spread}%`;
  const rgbMix = computeRgbMix(state.rgb);
  $('rgbMixSwatch').style.background = rgbMix.hex;
  $('rgbMixName').textContent = dict.rgbColors[rgbMix.colorKey] || rgbMix.hex;
  $('rgbMixFormula').textContent = dict.rgbFormula(rgbMix);

  // CMY controls
  $('cmyC').value = String(state.cmy.c);
  $('cmyM').value = String(state.cmy.m);
  $('cmyY').value = String(state.cmy.y);
  $('cmyCVal').textContent = `${state.cmy.c}%`;
  $('cmyMVal').textContent = `${state.cmy.m}%`;
  $('cmyYVal').textContent = `${state.cmy.y}%`;
  const cmyMix = computeCmyMix(state.cmy);
  $('cmyMixSwatch').style.background = cmyMix.hex;
  $('cmyMixName').textContent = dict.cmyColors[cmyMix.colorKey] || cmyMix.hex;
  $('cmyMixExplain').textContent = dict.cmyExplain(cmyMix);

  // Prism controls
  $('prismAngle').value = String(state.prism.incidentDeg);
  $('prismAngleVal').textContent = `${state.prism.incidentDeg}°`;
  document.querySelectorAll('[data-prism-mat]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.prismMat === state.prism.material);
  });
  document.querySelectorAll('[data-prism-filter]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.prismFilter === state.prism.filter);
  });
  const spec = computePrismSpectrum(state.prism);
  $('prismSpreadVal').textContent = `${spec.angularSpreadDeg.toFixed(2)}°`;
  $('prismBandsVal').textContent = `${spec.visibleCount} / 7`;
  $('prismRedVal').textContent = spec.redDeviationDeg != null ? `${spec.redDeviationDeg.toFixed(1)}°` : 'TIR';
  $('prismVioletVal').textContent = spec.violetDeviationDeg != null ? `${spec.violetDeviationDeg.toFixed(1)}°` : 'TIR';
}

function renderViews() {
  document.querySelectorAll('.view-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.view === state.view);
  });
}

function renderLogbook() {
  const dict = t();
  $('logCount').textContent = String(state.logs.length);
  const ul = $('logList');
  ul.innerHTML = '';
  state.logs.forEach((entry) => {
    const li = document.createElement('li');
    li.textContent = dict.logFormat(entry);
    ul.appendChild(li);
  });
}

function renderDemoCard() {
  const card = $('demoCard');
  if (!demoActive) {
    card.hidden = true;
    return;
  }
  const dict = t();
  const info = dict.demoSteps[demoStep];
  card.hidden = false;
  $('demoStepBadge').textContent = dict.stepLabel(demoStep + 1, DEMO_CONFIGS.length);
  $('demoTitle').textContent = info.title;
  $('demoWhat').textContent = info.what;
  $('demoHow').textContent = info.how;

  const segs = $('demoProgress').querySelectorAll('span');
  segs.forEach((s, idx) => s.classList.toggle('is-done', idx <= demoStep));

  $('demoPrevBtn').disabled = demoStep === 0;
  $('demoNextBtn').textContent =
    demoStep === DEMO_CONFIGS.length - 1 ? dict.demoFinish : dict.demoNext;
}

function renderAll() {
  applyStaticI18n();
  renderHud();
  renderPanel();
  renderViews();
  renderLogbook();
  renderDemoCard();
  if (sceneCtrl) sceneCtrl.applyState(state);
}

// Guided Demo Lifecycle
function applyDemoStep(index, autoAdvance) {
  clearDemoTimers();
  demoStep = Math.max(0, Math.min(DEMO_CONFIGS.length - 1, index));
  const cfg = DEMO_CONFIGS[demoStep];

  state = setMode(state, cfg.mode);
  state.view = cfg.view;
  if (cfg.rgb) state = setRgb(state, cfg.rgb);
  if (cfg.cmy) state = setCmy(state, cfg.cmy);
  if (cfg.prism) state = setPrism(state, cfg.prism);

  closeMobileDrawer();
  if (sceneCtrl) sceneCtrl.setCameraView(cfg.view);
  renderAll();

  if (autoAdvance && demoStep < DEMO_CONFIGS.length - 1) {
    // Double RAF ensures software WebGL finishes painting before 7.5s timer starts
    demoRaf1 = requestAnimationFrame(() => {
      demoRaf2 = requestAnimationFrame(() => {
        if (!demoActive) return;
        demoTimer = setTimeout(() => {
          if (!demoActive) return;
          applyDemoStep(demoStep + 1, true);
        }, 7500);
      });
    });
  }
}

function startDemo() {
  if (demoActive) return;
  demoSnapshot = cloneState(state);
  demoActive = true;
  applyDemoStep(0, true);
}

function stopDemo(restoreSnapshot) {
  if (!demoActive) return;
  clearDemoTimers();
  demoActive = false;
  if (restoreSnapshot && demoSnapshot) {
    state = cloneState(demoSnapshot);
    if (sceneCtrl) sceneCtrl.setCameraView(state.view);
  }
  demoSnapshot = null;
  renderAll();
  if (!restoreSnapshot) saveState();
}

function handoverDemo() {
  if (!demoActive) return;
  stopDemo(false);
}

// Event Wiring
$('demoBtn').addEventListener('click', () => {
  if (demoActive) stopDemo(true);
  else startDemo();
});
$('demoCloseBtn').addEventListener('click', () => stopDemo(true));
$('demoPrevBtn').addEventListener('click', () => {
  if (!demoActive || demoStep <= 0) return;
  applyDemoStep(demoStep - 1, false);
});
$('demoNextBtn').addEventListener('click', () => {
  if (!demoActive) return;
  if (demoStep >= DEMO_CONFIGS.length - 1) {
    stopDemo(true);
    return;
  }
  applyDemoStep(demoStep + 1, false);
});

$('soundBtn').addEventListener('click', () => {
  audio.setEnabled(!audio.isEnabled());
  applyStaticI18n();
});

$('themeBtn').addEventListener('click', () => {
  theme = theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('kidslab.theme', theme); } catch { /* ignore */ }
  if (sceneCtrl) sceneCtrl.applyTheme(theme);
  applyStaticI18n();
});

$('langBtn').addEventListener('click', () => {
  lang = lang === 'zh' ? 'en' : 'zh';
  try { localStorage.setItem('kidslab.lang', lang); } catch { /* ignore */ }
  renderAll();
});

$('panelToggleBtn').addEventListener('click', () => {
  const open = !$('panel').classList.contains('is-open');
  $('panel').classList.toggle('is-open', open);
  $('panelToggleBtn').setAttribute('aria-expanded', String(open));
});
$('panelCloseBtn').addEventListener('click', closeMobileDrawer);

document.querySelectorAll('.mode-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (demoActive) handoverDemo();
    const nextMode = btn.dataset.mode;
    state = setMode(state, nextMode);
    if (nextMode === 'prism') {
      state.view = 'prism';
      if (sceneCtrl) sceneCtrl.setCameraView('prism');
      audio.playPrismShimmer();
    } else if (nextMode === 'cmy') {
      state.view = 'backdrop';
      if (sceneCtrl) sceneCtrl.setCameraView('backdrop');
      audio.playPresetChord('cmy');
    } else {
      state.view = 'stage';
      if (sceneCtrl) sceneCtrl.setCameraView('stage');
      audio.playPresetChord('rgb');
    }
    saveState();
    renderAll();
  });
});

// RGB controls
document.querySelectorAll('[data-rgb-preset]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (demoActive) handoverDemo();
    state = applyRgbPreset(state, btn.dataset.rgbPreset);
    audio.playPresetChord('rgb');
    saveState();
    renderAll();
  });
});

['rgbR', 'rgbG', 'rgbB', 'rgbSpread'].forEach((id) => {
  $(id).addEventListener('input', (e) => {
    if (demoActive) handoverDemo();
    const key = id === 'rgbR' ? 'r' : id === 'rgbG' ? 'g' : id === 'rgbB' ? 'b' : 'spread';
    state = setRgb(state, { [key]: Number(e.target.value) });
    if (key !== 'spread') audio.playLightSwitch(key);
    saveState();
    renderAll();
  });
});

// CMY controls
document.querySelectorAll('[data-cmy-preset]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (demoActive) handoverDemo();
    state = applyCmyPreset(state, btn.dataset.cmyPreset);
    audio.playPigmentDrop();
    saveState();
    renderAll();
  });
});

['cmyC', 'cmyM', 'cmyY'].forEach((id) => {
  $(id).addEventListener('input', (e) => {
    if (demoActive) handoverDemo();
    const key = id === 'cmyC' ? 'c' : id === 'cmyM' ? 'm' : 'y';
    state = setCmy(state, { [key]: Number(e.target.value) });
    audio.playPigmentDrop();
    saveState();
    renderAll();
  });
});

// Prism controls
document.querySelectorAll('[data-prism-mat]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (demoActive) handoverDemo();
    state = setPrism(state, { material: btn.dataset.prismMat });
    audio.playPrismShimmer();
    saveState();
    renderAll();
  });
});

document.querySelectorAll('[data-prism-filter]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (demoActive) handoverDemo();
    state = setPrism(state, { filter: btn.dataset.prismFilter });
    audio.playLightSwitch('b');
    saveState();
    renderAll();
  });
});

$('prismAngle').addEventListener('input', (e) => {
  if (demoActive) handoverDemo();
  state = setPrism(state, { incidentDeg: Number(e.target.value) });
  saveState();
  renderAll();
});

// Camera views
document.querySelectorAll('.view-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (demoActive) handoverDemo();
    state.view = btn.dataset.view;
    if (sceneCtrl) sceneCtrl.setCameraView(state.view);
    saveState();
    renderViews();
  });
});

// Logbook
$('snapshotBtn').addEventListener('click', () => {
  if (demoActive) handoverDemo();
  state = appendLog(state, buildSnapshotEntry(state));
  audio.playPresetChord(state.mode);
  saveState();
  renderLogbook();
});

$('clearLogBtn').addEventListener('click', () => {
  if (demoActive) handoverDemo();
  state = clearLogs(state);
  saveState();
  renderLogbook();
});

// Initialize 3D WebGL Stage
try {
  sceneCtrl = createRainbowScene($('rainbowScene'), {
    onUserCamera() {
      if (demoActive) handoverDemo();
    },
  });
  sceneCtrl.setCameraView(state.view, true);
} catch {
  $('nogl').hidden = false;
}

renderAll();
