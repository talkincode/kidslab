import { createAudio } from './audio.js';
import {
  NOTEBOOK_GOAL,
  PLANETS,
  SPEEDS,
  SUN,
  daysPerSecond,
  daysSinceJ2000,
  dateFromDays,
  distanceKm,
  keplerPeriodDays,
  notebookDone,
  notebookProgress,
  observationPrompts,
  periodLabel,
  planetById,
  restoreNotebook,
  restoreSettings,
  rotationLabel,
  sizeVsEarth,
  snapSpeed,
  sunVsEarth,
  visitPlanet,
} from './model.mjs';
import { createSolarScene } from './scene.js';

const ID = 'solar-explorer';

const NAMES = {
  zh: { sun: '太阳', mercury: '水星', venus: '金星', earth: '地球', mars: '火星', jupiter: '木星', saturn: '土星', uranus: '天王星', neptune: '海王星' },
  en: { sun: 'Sun', mercury: 'Mercury', venus: 'Venus', earth: 'Earth', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn', uranus: 'Uranus', neptune: 'Neptune' },
};
const ORDER_ZH = ['一', '二', '三', '四', '五', '六', '七', '八'];
const ORDINAL_EN = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
const KIND = {
  zh: { mercury: '岩石行星', venus: '岩石行星', earth: '岩石行星', mars: '岩石行星', jupiter: '气态巨行星', saturn: '气态巨行星', uranus: '冰巨星', neptune: '冰巨星' },
  en: { mercury: 'rocky planet', venus: 'rocky planet', earth: 'rocky planet', mars: 'rocky planet', jupiter: 'gas giant', saturn: 'gas giant', uranus: 'ice giant', neptune: 'ice giant' },
};
const FACTS = {
  zh: {
    sun: '太阳是一颗恒星，直径约是地球的 109 倍，独自占了太阳系总质量的约 99.8%。八大行星都靠它的光照亮。',
    mercury: '离太阳最近，却不是最热的：没有空气保温，白天约 430°C，夜里会降到约 −180°C。',
    venus: '最热的行星（平均约 464°C），厚厚的二氧化碳大气像盖了一床棉被。它还倒着自转，自转一圈比绕太阳一圈还久！',
    earth: '我们的家！目前唯一已知有生命的星球，广阔的海洋是生命最早出现的地方。旁边那颗灰色小球就是月球。',
    mars: '红色来自土壤里生了锈的铁矿物。两极有白色的冰盖，还有太阳系最大的火山——奥林匹斯山。',
    jupiter: '最大的行星，体积是地球的 1300 多倍。那块红色椭圆是大红斑，一场比地球还宽、刮了几百年的风暴。',
    saturn: '光环由数不清的冰块和岩石组成，小的像灰尘，大的像房子。土星的平均密度比水还小。',
    uranus: '它是“躺着”转的：自转轴倾斜约 98°，像一个沿着轨道滚动的球。',
    neptune: '离太阳最远的行星，风速可以超过 2000 km/h，是太阳系里风最猛的地方。',
  },
  en: {
    sun: 'The Sun is a star about 109 times wider than Earth, holding about 99.8% of all the mass in the Solar System. Every planet shines with its light.',
    mercury: 'Closest to the Sun but not the hottest: with no air to hold heat, days reach about 430°C and nights drop to about −180°C.',
    venus: 'The hottest planet (about 464°C on average) — its thick carbon-dioxide air works like a heavy blanket. It also spins backwards, and one spin takes longer than one trip around the Sun!',
    earth: 'Our home! The only world known to have life — its vast oceans are where life first began. The little grey ball nearby is the Moon.',
    mars: 'Its red colour comes from iron minerals in the soil that have rusted. It has white ice caps at the poles and the largest volcano in the Solar System, Olympus Mons.',
    jupiter: 'The biggest planet — its volume is more than 1,300 times Earth’s. The red oval is the Great Red Spot, a storm wider than Earth that has raged for hundreds of years.',
    saturn: 'Its rings are countless chunks of ice and rock, from dust-sized to house-sized. Saturn is less dense than water on average.',
    uranus: 'It spins on its side: the axis is tilted about 98°, so it rolls around its orbit like a ball.',
    neptune: 'The farthest planet, with winds faster than 2,000 km/h — the windiest place in the Solar System.',
  },
};

const I18N = {
  zh: {
    doc: '🪐 太阳系漫游 · KidsLab',
    back: '返回平台',
    title: '太阳系漫游',
    demoStart: '完整演示',
    demoStop: '退出演示',
    demoWhatTag: '这是什么',
    demoHowTag: '怎么玩',
    demoPrev: '上一步',
    demoNext: '下一步',
    demoFinish: '开始探索 ✓',
    demoAutoHint: '自动演示中 · 拖动或点击任意控件即接管',
    demoPausedHint: '已暂停自动推进 · 点“下一步”继续',
    nogl: '这台设备暂时显示不了 3D 星空，换一个支持 WebGL 的新浏览器再来吧。',
    loading: '正在点亮太阳…',
    hudDate: '日期',
    hudSpeed: '时间流速',
    hudFocus: '正在看',
    tip0: '点一颗行星飞过去，或拖动转一转太阳系',
    labSpeed: '时间流速',
    spPause: '⏸ 暂停', spSlow: '🐢 慢', spNormal: '▶ 正常', spFast: '⚡ 飞快',
    panelTitle: '观测台',
    sizeVsEarth: '和地球比大小',
    labScale: '大小比例',
    scaleView: '观赏比例',
    scaleTrue: '真实大小',
    noteView: '小行星放大了一点，方便你点到。距离都被压缩过，不然海王星会在很远很远的地方。',
    noteTrue: '八大行星按真实直径比例显示：木星约是地球的 11 倍宽！太阳太大放不下，没按比例（真实约是地球的 109 倍）。',
    labShow: '显示',
    showOrbits: '轨道线',
    showLabels: '名字标签',
    today: '回到今天',
    nbTitle: '探索记录本',
    btnClear: '清空',
    nbEmpty: '飞到 3 颗不同的行星，记录本就会解锁观测小问题。',
    nbMore: (n) => '再去 ' + n + ' 颗不同的行星，就能解锁观测小问题。',
    nbDone: '记录本集满啦！打开下面的观测小问题，用眼睛找答案。',
    lessonTitle: '🔍 观测小问题',
    openArchive: '看档案',
    viewOverview: '全景斜视',
    viewTop: '俯瞰轨道',
    viewSide: '黄道侧视',
    footTip: '拖动转视角 · 滚轮缩放 · 点行星飞过去',
    music: (on) => (on ? '关闭背景音乐' : '打开背景音乐'),
    sound: (on) => (on ? '关闭音效' : '打开音效'),
    theme: (dark) => (dark ? '切换到星图米白主题' : '切换到深空主题'),
    speedOut: (d) => (d ? '每秒 ' + d + ' 天' : '时间暂停'),
    speedHud: (d) => (d ? d + ' 天/秒' : '暂停'),
    overview: '全景',
    order: (i) => '离太阳第' + ORDER_ZH[i] + '颗',
    sunSub: '太阳系的中心 · 恒星',
    st: { dist: '离太阳', diam: '直径', year: '绕太阳一圈', day: '自转一圈', moons: '卫星', temp: '平均温度', tilt: '自转轴倾斜', surface: '表面温度', mass: '质量占比', speed: '绕日速度' },
    unit: { day: '天', year: '年', hour: '小时' },
    retro: '（倒转）',
    au: (a, km) => a + ' AU · ' + km + ' 亿 km',
    moons: (n) => n + ' 颗',
    times: (x) => x + ' 倍',
    sunSize: (x) => '约 ' + x + ' 倍',
    kepler: (d) => '开普勒算出 ' + d,
    coachFocus: (n) => '正在跟随' + n + '，亮的一面朝着太阳',
    coachSun: '太阳是唯一自己发光的天体，行星的白天和黑夜都由它决定',
    coachPaused: '时间停住了，拖动看看行星的白天和黑夜',
    coachTrue: '真实大小：木星的直径约是地球的 11 倍！',
    coachView: '观赏比例：小个子的行星被放大了，方便看清',
    coachView0: (v) => ({ overview: '全景斜视：整个太阳系尽收眼底', top: '俯瞰轨道：离太阳越远，圈越大、走得越慢', side: '黄道侧视：八大行星几乎排在同一个平面上' }[v]),
    coachNb: (n) => '探索记录本 +1（' + n + '/3）',
    coachDone: '🎉 已经探索 3 颗行星！打开「观测小问题」想一想',
    coachCleared: '记录本清空了，再出发吧',
    coachToday: '回到今天：行星排在今天大致的位置上',
    coachNudge: '试试把时间调到「飞快」，看谁跑得最快',
    prompt: {
      speed: (a, b, r) => '看看' + a + '和' + b + '：' + b + '绕太阳一圈的时间是' + a + '的 ' + r + ' 倍。把时间调到「飞快」比一比，离太阳越远的行星走得怎么样？',
      size: (a, r) => '切到「真实大小」，再飞到' + a + '：它的直径约是地球的 ' + r + ' 倍。如果它们并排站着，地球像什么？',
      tilt: (a) => '飞到' + a + '，转一转视角：它的自转轴歪了多少？和地球的 23.4° 比一比，会有什么样的季节？',
    },
    lessonNote: '行星离太阳越远，绕一圈越久：周期² ∝ 距离³，这就是开普勒第三定律。',
  },
  en: {
    doc: '🪐 Solar System Tour · KidsLab',
    back: 'Back',
    title: 'Solar System Tour',
    demoStart: 'Guided Demo',
    demoStop: 'Exit Demo',
    demoWhatTag: 'What is this?',
    demoHowTag: 'How to play',
    demoPrev: 'Prev',
    demoNext: 'Next',
    demoFinish: 'Explore ✓',
    demoAutoHint: 'Auto-playing · drag or tap any control to take over',
    demoPausedHint: 'Paused · tap “Next” to continue',
    nogl: 'This device cannot show the 3D sky right now. Try a newer browser with WebGL.',
    loading: 'Lighting up the Sun…',
    hudDate: 'Date',
    hudSpeed: 'Time speed',
    hudFocus: 'Looking at',
    tip0: 'Tap a planet to fly there, or drag to spin the Solar System',
    labSpeed: 'Time speed',
    spPause: '⏸ Pause', spSlow: '🐢 Slow', spNormal: '▶ Normal', spFast: '⚡ Fast',
    panelTitle: 'Observatory',
    sizeVsEarth: 'Size vs Earth',
    labScale: 'Size scale',
    scaleView: 'Easy view',
    scaleTrue: 'True sizes',
    noteView: 'Small planets are enlarged a little so you can tap them. Distances are squeezed too, or Neptune would be very, very far away.',
    noteTrue: 'All eight planets use their real diameter ratios: Jupiter is about 11 times wider than Earth! The Sun is too big to fit, so it is not to scale (really about 109 Earths wide).',
    labShow: 'Show',
    showOrbits: 'Orbits',
    showLabels: 'Labels',
    today: 'Back to today',
    nbTitle: 'Explorer notebook',
    btnClear: 'Clear',
    nbEmpty: 'Fly to 3 different planets to unlock observation questions.',
    nbMore: (n) => 'Visit ' + n + ' more different planet' + (n > 1 ? 's' : '') + ' to unlock observation questions.',
    nbDone: 'Notebook complete! Open the observation questions and find the answers with your eyes.',
    lessonTitle: '🔍 Things to observe',
    openArchive: 'Details',
    viewOverview: 'Overview',
    viewTop: 'From above',
    viewSide: 'Edge-on',
    footTip: 'Drag to turn · Scroll to zoom · Tap a planet to fly there',
    music: (on) => (on ? 'Turn music off' : 'Turn music on'),
    sound: (on) => (on ? 'Turn sound effects off' : 'Turn sound effects on'),
    theme: (dark) => (dark ? 'Switch to star-chart light theme' : 'Switch to deep-space theme'),
    speedOut: (d) => (d ? d + ' days per second' : 'Time paused'),
    speedHud: (d) => (d ? d + ' d/s' : 'Paused'),
    overview: 'Overview',
    order: (i) => ORDINAL_EN[i] + ' from the Sun',
    sunSub: 'Centre of the Solar System · a star',
    st: { dist: 'From the Sun', diam: 'Diameter', year: 'One orbit', day: 'One spin', moons: 'Moons', temp: 'Mean temp.', tilt: 'Axis tilt', surface: 'Surface temp.', mass: 'Share of mass', speed: 'Orbit speed' },
    unit: { day: 'days', year: 'years', hour: 'hours' },
    retro: ' (backwards)',
    au: (a, km) => a + ' AU · ' + km + ' million km',
    moons: (n) => String(n),
    times: (x) => x + '×',
    sunSize: (x) => 'about ' + x + '×',
    kepler: (d) => 'Kepler gives ' + d,
    coachFocus: (n) => 'Following ' + n + ' — the bright side faces the Sun',
    coachSun: 'The Sun is the only body here that makes its own light; it gives every planet its day and night',
    coachPaused: 'Time is frozen — drag around to see day and night on each planet',
    coachTrue: 'True sizes: Jupiter is about 11 times wider than Earth!',
    coachView: 'Easy view: small planets are enlarged so you can see them',
    coachView0: (v) => ({ overview: 'Overview: the whole Solar System at a glance', top: 'From above: the farther out, the bigger the loop and the slower the planet', side: 'Edge-on: the planets travel in almost the same flat plane' }[v]),
    coachNb: (n) => 'Notebook +1 (' + n + '/3)',
    coachDone: '🎉 You explored 3 planets! Open “Things to observe” and think it over',
    coachCleared: 'Notebook cleared — off you go again',
    coachToday: 'Back to today: the planets sit near where they are today',
    coachNudge: 'Try setting time to “Fast” and see who runs quickest',
    prompt: {
      speed: (a, b, r) => 'Look at ' + a + ' and ' + b + ': one orbit of ' + b + ' takes ' + r + ' times as long as ' + a + '. Set time to “Fast” and compare — how do planets farther from the Sun move?',
      size: (a, r) => 'Switch to “True sizes” and fly to ' + a + ': it is about ' + r + ' times as wide as Earth. Side by side, what would Earth look like?',
      tilt: (a) => 'Fly to ' + a + ' and turn the view: how much is its axis tipped? Compare with Earth’s 23.4° — what would its seasons be like?',
    },
    lessonNote: 'The farther from the Sun, the longer one orbit takes: period² ∝ distance³ — Kepler’s third law.',
  },
};

let t = (key, ...args) => {
  const v = I18N.zh[key];
  return typeof v === 'function' ? v(...args) : v ?? key;
};
const $ = (id) => document.getElementById(id);
const lang = () => (document.documentElement.lang.startsWith('zh') ? 'zh' : 'en');
const T = () => I18N[lang()];
const name = (id) => NAMES[lang()][id] ?? id;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (n, d = 0) => Number(n).toLocaleString(lang() === 'zh' ? 'zh-CN' : 'en-US', { maximumFractionDigits: d, minimumFractionDigits: 0 });

const audio = createAudio('kidslab.' + ID);
const store = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem('kidslab.' + ID + '.' + key)) ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem('kidslab.' + ID + '.' + key, JSON.stringify(value)); } catch { /* private mode */ }
  },
};

const settings = restoreSettings(store.get('settings', null));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const state = {
  speed: reduced && !store.get('settings', null) ? 1 : settings.speed,
  scale: settings.scale,
  orbits: settings.orbits,
  labels: settings.labels,
  focus: null, // planet id | 'sun' | null
  view: 'overview',
  notebook: restoreNotebook(store.get('notebook', [])),
};
let completed = notebookDone(state.notebook);
let coach = { key: 'tip0', args: [] };
let lessonOpen = false;
let touched = false;
let nudged = false;
let scene3d = null;
// while the guided demo runs, its temporary settings never reach localStorage
const saveSettings = () => { if (demo.active) return; store.set('settings', { speed: state.speed, scale: state.scale, orbits: state.orbits, labels: state.labels }); };

const panel = $('panel');
const panelBody = $('panelBody');
const desktop = matchMedia('(min-width: 761px)');
let panelOpen = desktop.matches;

let unlocked = false;
async function unlockAll() {
  if (unlocked) return;
  unlocked = true;
  await audio.unlock();
}
function touch() {
  touched = true;
  if (!unlocked) unlockAll();
}

function setCoach(key, ...args) {
  coach = { key, args };
  $('coach').textContent = t(key, ...args);
}

// ------------------------------------------------------------ chips
const chipWrap = $('planetChips');
for (const p of PLANETS) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'pchip';
  b.dataset.planet = p.id;
  b.setAttribute('aria-pressed', 'false');
  b.innerHTML = '<i class="pchip__orb" style="--c:' + p.color + '"></i><span></span>';
  chipWrap.appendChild(b);
  b.addEventListener('click', () => { touch(); selectBody(p.id); });
}

// ------------------------------------------------------------ actions
function selectBody(id) {
  if (id !== 'sun' && !planetById(id)) return;
  state.focus = id;
  scene3d?.focus(id);
  audio.whoosh();
  window.cool?.track?.('focus', { body: id });
  if (id === 'sun') setCoach('coachSun');
  else {
    setCoach('coachFocus', name(id));
    const { list, added } = visitPlanet(state.notebook, id);
    if (added) {
      state.notebook = list;
      if (!demo.active) store.set('notebook', list);
      audio.record();
      if (!completed && notebookDone(list)) {
        completed = true;
        setCoach('coachDone');
        audio.cheer();
        lessonOpen = true;
        window.cool?.track?.('notebook-complete');
        if (!demo.active) window.cool?.complete?.();
      } else setCoach('coachNb', notebookProgress(list));
    }
  }
  render();
}
function setView(v) {
  state.view = v;
  state.focus = null;
  scene3d?.setView(v);
  setCoach('coachView0', v);
  window.cool?.track?.('view', { view: v });
  render();
}
function setSpeed(v) {
  const s = snapSpeed(v);
  if (s === state.speed) return;
  state.speed = s;
  scene3d?.setSpeed(s);
  saveSettings();
  audio.tune(s / 3);
  if (s === 0) setCoach('coachPaused');
  window.cool?.track?.('speed', { speed: SPEEDS[s].id });
  render();
}
function setScale(mode) {
  if (mode === state.scale) return;
  state.scale = mode;
  scene3d?.setScale(mode);
  saveSettings();
  audio.click();
  setCoach(mode === 'true' ? 'coachTrue' : 'coachView');
  window.cool?.track?.('scale', { mode });
  render();
}

// ------------------------------------------------------------ panel & layout
function applyPanel() {
  panel.classList.toggle('is-collapsed', !panelOpen);
  panelBody.hidden = !panelOpen;
  $('panelArrow').textContent = panelOpen ? '▾' : '▸';
  $('panelHandle').setAttribute('aria-expanded', String(panelOpen));
  renderMini();
  updateInset();
}
function updateInset() {
  if (!scene3d) return;
  const coachBottom = $('coach').getBoundingClientRect().bottom + 6;
  if (desktop.matches) {
    scene3d.setInset(panelOpen ? (panel.offsetWidth + 24) / 2 : 0, coachBottom - 40, 70);
    return;
  }
  scene3d.setInset(0, coachBottom, innerHeight - panel.getBoundingClientRect().top + 6);
}
$('panelHandle').addEventListener('click', () => { panelOpen = !panelOpen; audio.click(); applyPanel(); });
desktop.addEventListener?.('change', () => { panelOpen = desktop.matches; applyPanel(); });

// ------------------------------------------------------------ render
function renderHud(days = scene3d?.getDays() ?? state.days0) {
  const d = dateFromDays(days);
  $('dateVal').textContent = Number.isFinite(d.getTime())
    ? d.toLocaleDateString(lang() === 'zh' ? 'zh-CN' : 'en-US', { year: 'numeric', month: lang() === 'zh' ? 'long' : 'short', day: 'numeric' })
    : '—';
}
function stat(label, value, extra = '') {
  return '<div class="stat"><dt>' + esc(label) + '</dt><dd>' + esc(value) + (extra ? '<small>' + esc(extra) + '</small>' : '') + '</dd></div>';
}
function periodText(days) {
  const L = periodLabel(days);
  return fmt(L.value, 1) + ' ' + T().unit[L.unit];
}
function renderArchive() {
  const L = T();
  const id = state.focus && state.focus !== 'sun' ? state.focus : state.focus === 'sun' ? 'sun' : 'earth';
  const showSun = id === 'sun';
  $('archName').textContent = name(id);
  $('archOrb').style.setProperty('--c', showSun ? '#ffb347' : planetById(id).color);
  $('archOrb').dataset.body = id;
  if (showSun) {
    $('archSub').textContent = L.sunSub;
    $('archStats').innerHTML = stat(L.st.diam, fmt(SUN.diameterKm) + ' km')
      + stat(L.st.day, fmt(SUN.rotationHours / 24, 1) + ' ' + L.unit.day)
      + stat(L.st.surface, '≈ ' + fmt(SUN.surfaceC) + ' °C')
      + stat(L.st.mass, '≈ 99.8%');
    const x = Math.round(sunVsEarth());
    $('sizeText').textContent = L.sunSize(x);
    $('sizeFill').style.setProperty('--w', '100%');
    $('archFact').textContent = FACTS[lang()].sun;
    return;
  }
  const p = planetById(id);
  const i = PLANETS.indexOf(p);
  $('archSub').textContent = L.order(i) + ' · ' + KIND[lang()][id];
  const rot = rotationLabel(p.rotationHours);
  $('archStats').innerHTML = stat(L.st.dist, fmt(p.a, 2) + ' AU', fmt(distanceKm(id) / (lang() === 'zh' ? 1e8 : 1e6), lang() === 'zh' ? 2 : 0) + (lang() === 'zh' ? ' 亿 km' : ' million km'))
    + stat(L.st.diam, fmt(p.diameterKm) + ' km')
    + stat(L.st.year, periodText(p.periodDays), L.kepler(periodText(keplerPeriodDays(p.a))))
    + stat(L.st.day, fmt(rot.value, 1) + ' ' + L.unit[rot.unit] + (rot.retro ? L.retro : ''))
    + stat(L.st.speed, fmt(p.speedKms, 1) + ' km/s')
    + stat(L.st.moons, L.moons(p.moons))
    + stat(L.st.temp, fmt(p.tempC) + ' °C')
    + stat(L.st.tilt, fmt(p.tiltDeg, 1) + '°');
  const ratio = sizeVsEarth(id);
  $('sizeText').textContent = L.times(fmt(ratio, ratio < 2 ? 2 : 1));
  $('sizeFill').style.setProperty('--w', Math.max(2, Math.min(100, (ratio / 11.3) * 100)) + '%');
  $('archFact').textContent = FACTS[lang()][id];
}
function renderNotebook() {
  const L = T();
  const list = state.notebook;
  $('nbProgress').textContent = notebookProgress(list) + '/' + NOTEBOOK_GOAL;
  $('nbList').innerHTML = PLANETS.map((p) => '<li class="nb__item' + (list.includes(p.id) ? ' is-seen' : '') + '" data-planet="' + p.id + '"><i class="pchip__orb" style="--c:' + p.color + '"></i>' + esc(name(p.id)) + '</li>').join('');
  $('nbClear').hidden = list.length === 0;
  const left = NOTEBOOK_GOAL - notebookProgress(list);
  $('nbHint').textContent = list.length === 0 ? L.nbEmpty : left > 0 ? L.nbMore(left) : L.nbDone;
  const prompts = observationPrompts(list);
  $('lessonWrap').hidden = prompts.length === 0;
  $('lessonBtn').setAttribute('aria-expanded', String(lessonOpen));
  $('lessonArrow').textContent = lessonOpen ? '▾' : '▸';
  $('lessonBody').hidden = !lessonOpen;
  $('lessonBody').innerHTML = prompts.map((pr) => {
    let text = '';
    if (pr.key === 'speed') text = L.prompt.speed(name(pr.near), name(pr.far), fmt(pr.ratio, 1));
    else if (pr.key === 'size') text = L.prompt.size(name(pr.big), fmt(pr.ratio, 1));
    else text = L.prompt.tilt(name(pr.id));
    return '<p class="lesson__intro" data-prompt="' + pr.key + '">' + esc(text) + '</p>';
  }).join('') + (prompts.length ? '<p class="lesson__note">' + esc(L.lessonNote) + '</p>' : '');
}
function renderMini() {
  const mini = $('mini');
  document.documentElement.style.setProperty('--panel-h', Math.round(panel.getBoundingClientRect().height) + 'px');
  const show = !desktop.matches && !panelOpen && state.focus;
  mini.hidden = !show;
  if (!show) return;
  const id = state.focus;
  $('miniName').textContent = name(id);
  $('miniOrb').style.setProperty('--c', id === 'sun' ? '#ffb347' : planetById(id).color);
  if (id === 'sun') $('miniFacts').textContent = T().sunSize(Math.round(sunVsEarth())) + ' 🌍';
  else {
    const p = planetById(id);
    $('miniFacts').textContent = fmt(p.a, 2) + ' AU · ' + periodText(p.periodDays);
  }
}
function render() {
  const L = T();
  const d = daysPerSecond(state.speed);
  $('speedRange').value = String(state.speed);
  $('speedOut').textContent = L.speedOut(d);
  $('speedHud').textContent = L.speedHud(d);
  $('focusVal').textContent = state.focus ? name(state.focus) : L.overview;
  for (const b of document.querySelectorAll('[data-planet].pchip')) b.setAttribute('aria-pressed', String(b.dataset.planet === state.focus));
  for (const b of document.querySelectorAll('.pchip span')) b.textContent = name(b.parentElement.dataset.planet);
  for (const b of document.querySelectorAll('[data-scale]')) b.setAttribute('aria-pressed', String(b.dataset.scale === state.scale));
  for (const b of document.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed', String(!state.focus && b.dataset.view === state.view));
  $('scaleNote').textContent = state.scale === 'true' ? L.noteTrue : L.noteView;
  $('orbitsBtn').setAttribute('aria-pressed', String(state.orbits));
  $('labelsBtn').setAttribute('aria-pressed', String(state.labels));
  document.body.dataset.scaleMode = state.scale;
  document.body.dataset.focus = state.focus ?? '';
  renderArchive();
  renderNotebook();
  renderMini();
  renderChrome();
  renderHud();
}
function renderChrome() {
  const L = T();
  document.title = L.doc;
  const dark = document.documentElement.dataset.theme !== 'light';
  $('themeBtn').textContent = dark ? '☀️' : '🌙';
  $('themeBtn').setAttribute('aria-label', L.theme(dark));
  $('musicBtn').setAttribute('aria-pressed', String(audio.musicOn));
  $('musicBtn').setAttribute('aria-label', L.music(audio.musicOn));
  $('soundBtn').setAttribute('aria-pressed', String(audio.sfxOn));
  $('soundBtn').textContent = audio.sfxOn ? '🔊' : '🔇';
  $('soundBtn').setAttribute('aria-label', L.sound(audio.sfxOn));
  $('langBtn').textContent = lang() === 'zh' ? 'EN' : '中文';
  $('coach').textContent = t(coach.key, ...coach.args);
  scene3d?.setLabelText(NAMES[lang()]);
}

// ------------------------------------------------------------ events
$('speedRange').addEventListener('input', (e) => { touch(); setSpeed(e.target.value); });
for (const b of document.querySelectorAll('[data-scale]')) b.addEventListener('click', () => { touch(); setScale(b.dataset.scale); });
for (const b of document.querySelectorAll('[data-view]')) b.addEventListener('click', () => { touch(); audio.click(); setView(b.dataset.view); });
$('orbitsBtn').addEventListener('click', () => {
  touch(); audio.click();
  state.orbits = !state.orbits; scene3d?.setOrbits(state.orbits); saveSettings(); render();
});
$('labelsBtn').addEventListener('click', () => {
  touch(); audio.click();
  state.labels = !state.labels; scene3d?.setLabels(state.labels); saveSettings(); render();
});
$('todayBtn').addEventListener('click', () => {
  touch(); audio.click();
  scene3d?.setDays(daysSinceJ2000(Date.now()));
  setCoach('coachToday');
  render();
});
$('nbClear').addEventListener('click', () => {
  touch(); audio.click();
  state.notebook = [];
  if (!demo.active) store.set('notebook', []);
  completed = false;
  lessonOpen = false;
  setCoach('coachCleared');
  render();
});
$('lessonBtn').addEventListener('click', () => { audio.click(); lessonOpen = !lessonOpen; renderNotebook(); });
$('miniOpen').addEventListener('click', () => { touch(); audio.click(); panelOpen = true; applyPanel(); $('archive').scrollIntoView({ block: 'start' }); });
$('musicBtn').addEventListener('click', async () => { await unlockAll(); audio.setMusic(!audio.musicOn); renderChrome(); });
$('soundBtn').addEventListener('click', async () => { await unlockAll(); audio.setSfx(!audio.sfxOn); renderChrome(); });
$('langBtn').addEventListener('click', () => { window.cool.preferences.setLang(lang() === 'zh' ? 'en' : 'zh'); });
$('themeBtn').addEventListener('click', () => {
  window.cool.preferences.setTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
});
document.addEventListener('pointerdown', () => { if (!unlocked) unlockAll(); }, { once: true, capture: true });


// ------------------------------------------------------------ 5-step guided demo
const DEMO_STEP_MS = 7500;
const DEMO_STEPS = [
  {
    title: { zh: '1. 认识 3D 太阳系与八大行星', en: '1. Meet the 3D Solar System & Eight Planets' },
    what: {
      zh: '这是一座会动的 3D 太阳系仪：太阳在中央发光，水星到海王星沿着各自的轨道绕太阳公转，同时也在自转。',
      en: 'A living 3D orrery: the Sun glows at the centre while Mercury to Neptune orbit it, each also spinning on its axis.',
    },
    how: {
      zh: '拖动可以转动太阳系，滚轮或双指缩放；左下角可切换“全景 / 俯瞰 / 侧视”，右侧“时间流速”能让时间变快、变慢或暂停。',
      en: 'Drag to turn the system, scroll or pinch to zoom; switch Overview / Top / Side at the bottom-left, and change time speed on the right.',
    },
    apply() { demoOverview('overview'); demoSet({ speed: 2, scale: 'view', orbits: true, labels: true }); },
  },
  {
    title: { zh: '2. 近距离探访地球与内行星', en: '2. Fly Close to Earth & the Inner Planets' },
    what: {
      zh: '镜头飞到地球：蓝色海洋、白色云层和旁边的灰色月球。地球自转轴倾斜 23.4°，这正是四季变化的原因。',
      en: 'The camera flies to Earth: blue oceans, white clouds and the grey Moon beside it. Earth’s 23.4° axial tilt is why we have seasons.',
    },
    how: {
      zh: '点右侧行星按钮或直接点 3D 行星就能飞过去；右侧档案列出日距、公转周期和自转周期，内行星离太阳近、跑得快。',
      en: 'Tap a planet button or a 3D planet to fly there; the archive lists distance, year length and day length — inner planets are closer and faster.',
    },
    apply() { demoSet({ speed: 1, scale: 'view', orbits: true, labels: true }); demoFocus('earth'); },
  },
  {
    title: { zh: '3. 飞往气态巨行星土星与光环', en: '3. Visit Saturn, the Ringed Gas Giant' },
    what: {
      zh: '土星是巨大的气态行星，周围环绕着由冰块和岩石组成的光环。它离太阳很远，绕太阳一圈要约 29.4 年。',
      en: 'Saturn is a huge gas giant circled by rings of ice and rock. Far from the Sun, one orbit takes about 29.4 Earth years.',
    },
    how: {
      zh: '对比档案里的公转周期：水星约 88 天，地球约 365 天，土星约 29 年——离太阳越远，一圈越久（开普勒第三定律）。',
      en: 'Compare orbital periods in the archive: Mercury ≈ 88 days, Earth ≈ 365 days, Saturn ≈ 29 years — farther planets take longer (Kepler’s third law).',
    },
    apply() { demoSet({ speed: 2, scale: 'view', orbits: true, labels: true }); demoFocus('saturn'); },
  },
  {
    title: { zh: '4. 比例尺与轨道透视', en: '4. Scale & Orbit Perspective' },
    what: {
      zh: '切到“真实大小”后，行星一下子变得像小点：观赏比例把小行星放大了，真实宇宙里行星比它们的轨道间距小得多。',
      en: 'In “True sizes” the planets shrink to specks: the easy view enlarges them, but in reality planets are tiny compared with the gaps between orbits.',
    },
    how: {
      zh: '在右侧“大小比例”里切换“观赏比例 / 真实大小”，再用“俯瞰轨道”看看八条轨道一层套一层的样子。',
      en: 'Toggle “Easy view / True sizes” under Size scale, then use “Top view” to see the eight nested orbits.',
    },
    apply() { demoOverview('top'); demoSet({ speed: 2, scale: 'true', orbits: true, labels: true }); },
  },
  {
    title: { zh: '5. 宇宙飞船交给你驾驶！', en: '5. The Spaceship Is Yours to Fly!' },
    what: {
      zh: '回到全景与观赏比例。现在你可以自由探索：飞往任何一颗行星，读它的科学档案，收集探索记录本。',
      en: 'Back to the overview in easy view. Now explore freely: fly to any planet, read its archive and fill your explorer notebook.',
    },
    how: {
      zh: '点行星飞过去、拖动“时间流速”、切换比例或视角；飞到 3 颗不同的行星就能解锁“观测小问题”。',
      en: 'Tap planets to fly there, drag Time speed, switch scale or views; visit 3 different planets to unlock “Things to observe”.',
    },
    apply() { demoOverview('overview'); demoSet({ speed: 2, scale: 'view', orbits: true, labels: true }); },
  },
];

const demo = { active: false, paused: false, step: 0, timer: 0, raf1: 0, raf2: 0, snapshot: null };

function demoSet({ speed, scale, orbits, labels }) {
  if (speed !== undefined) { state.speed = speed; scene3d?.setSpeed(speed); }
  if (scale !== undefined && scale !== state.scale) { state.scale = scale; scene3d?.setScale(scale); }
  if (orbits !== undefined) { state.orbits = orbits; scene3d?.setOrbits(orbits); }
  if (labels !== undefined) { state.labels = labels; scene3d?.setLabels(labels); }
}
// demo focus: moves the camera and archive, but never writes the explorer notebook
function demoFocus(id) {
  state.focus = id;
  scene3d?.focus(id);
}
function demoOverview(view) {
  state.focus = null;
  state.view = view;
  scene3d?.setView(view);
}

function clearDemoTimers() {
  if (demo.timer) { clearTimeout(demo.timer); demo.timer = 0; }
  if (demo.raf1) { cancelAnimationFrame(demo.raf1); demo.raf1 = 0; }
  if (demo.raf2) { cancelAnimationFrame(demo.raf2); demo.raf2 = 0; }
}

function renderDemo() {
  const L = T();
  const btn = $('demoBtn');
  btn.setAttribute('aria-pressed', String(demo.active));
  btn.innerHTML = demo.active
    ? '⏹ <span data-t="demoStop">' + L.demoStop + '</span>'
    : '▶ <span data-t="demoStart">' + L.demoStart + '</span>';
  document.body.classList.toggle('demo-on', demo.active);
  $('demoCard').hidden = !demo.active;
  if (!demo.active) return;
  const step = DEMO_STEPS[demo.step];
  const lg = lang();
  $('demoBadge').textContent = (lg === 'en' ? 'Step ' : '步骤 ') + (demo.step + 1) + ' / ' + DEMO_STEPS.length;
  $('demoTitle').textContent = step.title[lg];
  $('demoWhat').textContent = step.what[lg];
  $('demoHow').textContent = step.how[lg];
  $('demoHint').textContent = demo.paused ? L.demoPausedHint : L.demoAutoHint;
  $('demoCloseBtn').setAttribute('aria-label', lg === 'en' ? 'Close demo' : '关闭演示');
  $('demoPrevBtn').disabled = demo.step === 0;
  const last = demo.step === DEMO_STEPS.length - 1;
  $('demoNextBtn').innerHTML = last
    ? '<span data-t="demoFinish">' + L.demoFinish + '</span>'
    : '<span data-t="demoNext">' + L.demoNext + '</span> →';
  $('demoProgress').querySelectorAll('span').forEach((seg, i) => {
    seg.classList.toggle('is-done', i <= demo.step);
    seg.classList.toggle('is-current', i === demo.step);
  });
}

function applyDemoStep(index, { manual = false } = {}) {
  clearDemoTimers();
  demo.step = Math.max(0, Math.min(DEMO_STEPS.length - 1, index));
  if (manual) demo.paused = true;
  DEMO_STEPS[demo.step].apply();
  render();
  renderDemo();
  // only schedule auto-advance after two frames have been painted (no race with rendering)
  if (!demo.paused && demo.step < DEMO_STEPS.length - 1) {
    demo.raf1 = requestAnimationFrame(() => {
      demo.raf2 = requestAnimationFrame(() => {
        if (!demo.active || demo.paused) return;
        demo.timer = setTimeout(() => {
          if (demo.active && !demo.paused) applyDemoStep(demo.step + 1);
        }, DEMO_STEP_MS);
      });
    });
  }
}

function startDemo() {
  demo.snapshot = {
    speed: state.speed, scale: state.scale, orbits: state.orbits, labels: state.labels,
    focus: state.focus, view: state.view,
    notebook: state.notebook.slice(), completed, lessonOpen,
    coach: { key: coach.key, args: coach.args.slice() },
    panelOpen,
    camera: scene3d?.getCamera?.() ?? null,
  };
  demo.active = true;
  demo.paused = false;
  if (!desktop.matches && panelOpen) { panelOpen = false; applyPanel(); }
  applyDemoStep(0);
}

function exitDemo() {
  clearDemoTimers();
  const snap = demo.snapshot;
  demo.active = false;
  demo.paused = false;
  demo.snapshot = null;
  if (snap) {
    state.speed = snap.speed; scene3d?.setSpeed(snap.speed);
    if (state.scale !== snap.scale) { state.scale = snap.scale; scene3d?.setScale(snap.scale); }
    state.orbits = snap.orbits; scene3d?.setOrbits(snap.orbits);
    state.labels = snap.labels; scene3d?.setLabels(snap.labels);
    state.focus = snap.focus;
    state.view = snap.view;
    state.notebook = snap.notebook;
    completed = snap.completed;
    lessonOpen = snap.lessonOpen;
    coach = snap.coach;
    if (snap.camera && scene3d?.setCamera) scene3d.setCamera(snap.camera);
    else if (snap.focus) scene3d?.focus(snap.focus);
    else scene3d?.setView(snap.view);
    if (panelOpen !== snap.panelOpen) { panelOpen = snap.panelOpen; applyPanel(); }
  }
  render();
  renderDemo();
}

// user touched an original control: pause auto-advance, keep the card and the user's action
function takeoverDemo() {
  if (!demo.active || demo.paused) return;
  demo.paused = true;
  clearDemoTimers();
  renderDemo();
}

$('demoBtn').addEventListener('click', () => { if (demo.active) exitDemo(); else startDemo(); });
$('demoCloseBtn').addEventListener('click', () => exitDemo());
$('demoCard').addEventListener('click', (e) => { if (!(e.target instanceof Element) || !e.target.closest('button')) takeoverDemo(); });
$('demoPrevBtn').addEventListener('click', () => { if (demo.step > 0) applyDemoStep(demo.step - 1, { manual: true }); });
$('demoNextBtn').addEventListener('click', () => {
  if (demo.step < DEMO_STEPS.length - 1) applyDemoStep(demo.step + 1, { manual: true });
  else exitDemo();
});
for (const type of ['pointerdown', 'wheel', 'input', 'keydown']) {
  document.addEventListener(type, (e) => {
    if (!demo.active || demo.paused) return;
    const el = e.target instanceof Element ? e.target : null;
    if (!el || el.closest('#demoCard, #demoBtn, #langBtn, #themeBtn, #musicBtn, #soundBtn, .bar > a')) return;
    takeoverDemo();
  }, { capture: true, passive: true });
}

// ------------------------------------------------------------ boot
state.days0 = daysSinceJ2000(Date.now());
try {
  scene3d = createSolarScene({
    canvas: $('scene'),
    labelsEl: $('labels'),
    onFirstInteract: () => { touch(); takeoverDemo(); },
    onPick: (id) => { touch(); selectBody(id); },
    onTick: (days) => renderHud(days),
  });
} catch {
  scene3d = null;
}
// exposed for automated checks (clicking a 3D planet, reading frame stats in E2E)
window.__solar = scene3d;
$('loading').hidden = true;
if (!scene3d) {
  $('nogl').hidden = false;
  $('scene').hidden = true;
} else {
  scene3d.setDays(state.days0);
  scene3d.setSpeed(state.speed);
  if (state.scale !== 'view') scene3d.setScale(state.scale);
  scene3d.setOrbits(state.orbits);
  scene3d.setLabels(state.labels);
}
addEventListener('resize', updateInset);

window.cool.bindI18n(I18N, {
  onChange({ kind, t: translate }) {
    t = translate;
    if (kind === 'theme') scene3d?.applyTheme();
    render();
    renderDemo();
  },
});
window.cool?.stage?.('level2');
render();
applyPanel();
renderDemo();

setInterval(() => {
  if (!nudged && !touched && document.visibilityState === 'visible') {
    nudged = true;
    setCoach('coachNudge');
  }
}, 25000);
