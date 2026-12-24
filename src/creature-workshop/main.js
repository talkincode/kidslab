import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import {
  HABITATS, SLOTS, PARTS, PROTOTYPES, MODES, IDEAL,
  createWorkshop, habitatOf, isDesignComplete, choosePart, release, selectCamp,
  resetWorkshop, restoreWorkshop, evaluate, compareDesign, bestHabitats, freeTest,
  starsFor, campStars,
} from './model.mjs';

/* ================= Preferences & Storage ================= */
const SAVE_KEY = 'kidslab.creature-workshop';
const MUTE_KEY = 'kidslab.sound.muted';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function readJSON(key) {
  try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v && typeof v === 'object' ? v : null; } catch { return null; }
}
let soundOn = true;
try { const m = localStorage.getItem(MUTE_KEY); soundOn = !(m === 'true' || m === '1'); } catch { /* ignore */ }
let lang = window.cool?.preferences?.lang || (localStorage.getItem('kidslab.lang') === 'en' ? 'en' : 'zh');
if (lang !== 'en') lang = 'zh';
let theme = window.cool?.preferences?.theme || (localStorage.getItem('kidslab.theme') === 'dark' ? 'dark' : 'light');
if (theme !== 'dark') theme = 'light';

const PART_META = {
  ears: { big: '👂', small: '🔹', hidden: '🫧' },
  coat: { thin: '☀️', thick: '🧥', oily: '💧' },
  feet: { pads: '🐾', snow: '❄️', web: '🦆' },
  extra: { hump: '🐪', blubber: '🧈', tongue: '👅' },
};
const HABITAT_ICON = { desert: '🏜️', arctic: '🌨️', wetland: '🪷' };

/* ================= I18N ================= */
const I18N = {
  zh: {
    doc: '🦎 造兽工坊 · KidsLab',
    back: '返回平台', title: '造兽工坊', controls: '零件库', panelTitle: '零件库',
    soundOff: '关闭音效', soundOn: '打开音效', themeLabel: '切换主题',
    demoStart: '完整演示', demoExit: '退出演示',
    demoWhatTag: '这是什么', demoHowTag: '怎么玩', demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始造兽',
    hudHabitat: '生境', hudParts: '零件', hudHour: '试炼时长', hudState: '状态', hourUnit: '小时',
    camHero: '全景', camClose: '特写', camTank: '生态箱', camTop: '俯瞰',
    camHint: '拖拽旋转 3D 生态箱 · 滚轮缩放 · 在右侧零件库给小家伙换装，再点「放生 48 小时」',
    modeCamp: '🧭 生境闯关', modeFree: '🧬 自由造兽', modeCompare: '⚖️ 生境对比',
    hint: '轻提示', restart: '重新开坊', release: '放生 48 小时', releaseFree: '放生试炼 48 小时',
    campNav: '栖息地', pickHabitat: '选择要放生的生境', lockedCamp: '先让上一站活下来',
    liveIdle: '待放生', liveRun: '熬过去', liveWin: '活下来', liveFail: '没撑住',
    finalKicker: '三站放生完成', finalTitle: '没有最好的身体，只有最合适的身体！',
    finalText: '大耳朵在沙漠是空调，到了暴风雪里就成了漏风窗。同一零件，换个地方命运就反转。',
    playAgain: '再造一窝', keepLooking: '看看名人堂',
    lesson: '没有最好的身体，只有最合适的身体。',
    fameKicker: '生存名人堂', hallEmpty: '还没有入住',
    partsTitle: '给它换装', compareTitle: '同一身行头 · 三个生境',
    compareNote: '换一个零件，看看哪一个生境的分数会翻转。',
    compareBest: (names) => '最适合：' + names,
    compareIncomplete: '四个部位都选好，才能比较三个生境。',
    compareRow: (score) => '合适 ' + score + '/4',
    survives: '能活下来', fails: '撑不住',
    habitats: { desert: '沙漠', arctic: '暴风雪', wetland: '湿地' },
    freeLabel: '自由造兽', freeTitle: '随便拼一只，放进任意生境试试',
    freeReady: '自由造兽：选好四个部位，再挑一个生境放生，不影响闯关进度。',
    compareLabel: '生境对比', compareModeTitle: '同一只动物，放进三个生境会怎样？',
    compareReady: '给它换装，右边会同时算出它在沙漠、暴风雪和湿地的得分。',
    camps: [
      { kicker: '第一站 · 沙漠', short: '沙漠', title: '拼一只能在热沙子上活两天的动物', ready: '先给它选耳朵、皮毛、脚和一件装备。', hint: '热地方要想办法把热气送走，还得走得动沙子。', done: '它熬过了沙漠！同一身行头，去暴风雪里试试？' },
      { kicker: '第二站 · 暴风雪', short: '暴风雪', title: '换一身能扛住寒风的装备', ready: '沙漠神器到这儿可能变成累赘。改零件再放生。', hint: '冷的地方要把热气留住，脚也别陷进雪里。', done: '暴风雪过关！湿地还在等它。' },
      { kicker: '第三站 · 湿地', short: '湿地', title: '让它在水边也能吃饭走路', ready: '水多、虫子多。想想谁能划水、谁能够着吃的。', hint: '潜水少进水，脚要会划，舌头要够得着虫子。', done: '三站都活下来了！名人堂收下这只四不像。' },
    ],
    slots: { ears: '耳朵', coat: '皮毛', feet: '脚', extra: '装备' },
    parts: {
      ears: { big: { name: '大耳朵', hint: '热气容易溜走' }, small: { name: '小耳朵', hint: '风不太吹走热气' }, hidden: { name: '藏起来', hint: '潜水少进水' } },
      coat: { thin: { name: '薄皮毛', hint: '散热快' }, thick: { name: '厚羽绒服', hint: '把热气锁住' }, oily: { name: '防水油毛', hint: '水珠会滚走' } },
      feet: { pads: { name: '沙垫脚', hint: '走沙不陷' }, snow: { name: '宽雪掌', hint: '踩雪像穿鞋' }, web: { name: '蹼足', hint: '划水很方便' } },
      extra: { hump: { name: '小驼峰', hint: '备用粮在背上' }, blubber: { name: '厚脂肪', hint: '像一件内胆' }, tongue: { name: '长舌头', hint: '够得着水边虫子' } },
    },
    prototypes: {
      fennec: { name: '耳廓狐', text: '原来大耳朵是沙漠里的空调。' },
      arcticFox: { name: '北极狐', text: '小耳朵加厚毛，寒风就偷不走热气。' },
      platypus: { name: '鸭嘴兽', text: '蹼足和油毛，正是水边的活法。' },
    },
    say: {
      picked: (part) => '换上了' + part + '。',
      incomplete: '四个部位都选好，才能放生。',
      running: '放生了！看它能不能熬过 48 小时。',
      survived: '它活下来了！旁边站着真实世界的亲戚。',
      perfect: '四件都对上了，名人堂闪了一下。',
      failEars: '耳朵先扛不住。热气要么跑太快，要么跑不掉。',
      failCoat: '这身皮毛跟天气对着干，它先不舒服了。',
      failFeet: '脚在这儿使不上劲：沙子里扑腾，或者雪里、水里打滑。',
      failExtra: '背上的装备帮不上忙，两天后它没劲了。',
      locked: '先让这一站活下来，再去下一站。',
      freeSurvived: (h, s) => '它在' + h + '活下来了！合适 ' + s + '/4。',
      freeFailed: (h, s) => '它在' + h + '没撑住，合适 ' + s + '/4。看看哪几件不合适。',
    },
    demoSteps: [
      { title: '欢迎来到造兽工坊', what: '这是一座自然博物馆里的生态进化造兽工坊。中央的环形微缩生态箱会变成沙漠、暴风雪或湿地，里面站着一只等待换装的小兽。', how: '拖动画面可以 360° 环视，滚轮缩放；左下角有「全景、特写、生态箱、俯瞰」四个镜头。' },
      { title: '第 1 步：给它挑零件', what: '右侧零件库有耳朵、皮毛、脚和装备四类，每类三件。点一件，3D 小兽身上对应的部位会弹跳着换上。', how: '沙漠又热又是松软的沙子：大耳朵散热、薄皮毛散热快、沙垫脚不陷、小驼峰存着备用能量。' },
      { title: '第 2 步：放生 48 小时', what: '点「放生 48 小时」，生态箱里会刮起热浪。四件里至少三件合适，它就能活下来，旁边还会出现真实世界的亲戚——耳廓狐。', how: '看每件零件旁边的 ✓ 或 ✗，就知道是哪一件帮了忙、哪一件拖了后腿。' },
      { title: '第 3 步：换个地方，命运反转', what: '同一身沙漠行头被送进暴风雪：大耳朵成了漏风窗，薄皮毛挡不住寒风，生态箱飘起大雪，它没撑住。', how: '冷地方要小耳朵、厚羽绒服、宽雪掌和厚脂肪。闯过一站才会解锁下一站。' },
      { title: '自由造兽与生境对比', what: '「自由造兽」可以随便拼、放进任意生境；「生境对比」把同一只动物同时放进三个生境，用得分和星星比较它在哪里最合适。', how: '试试只改一件零件，看三个生境的星星怎样变化。记住：没有最好的身体，只有最合适的身体。' },
    ],
  },
  en: {
    doc: '🦎 Creature Workshop · KidsLab',
    back: 'Back to platform', title: 'Creature Workshop', controls: 'Parts', panelTitle: 'Parts bin',
    soundOff: 'Turn sound off', soundOn: 'Turn sound on', themeLabel: 'Switch theme',
    demoStart: 'Guided Demo', demoExit: 'Exit demo',
    demoWhatTag: 'What it is', demoHowTag: 'How to play', demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Start building',
    hudHabitat: 'Habitat', hudParts: 'Parts', hudHour: 'Trial time', hudState: 'Status', hourUnit: 'h',
    camHero: 'Overview', camClose: 'Close-up', camTank: 'Terrarium', camTop: 'Top',
    camHint: 'Drag to orbit the 3D terrarium · scroll to zoom · dress the creature on the right, then press "Release for 48 hours"',
    modeCamp: '🧭 Habitat quest', modeFree: '🧬 Free lab', modeCompare: '⚖️ Compare',
    hint: 'Hint', restart: 'New workshop', release: 'Release for 48 hours', releaseFree: 'Trial: 48 hours',
    campNav: 'Habitats', pickHabitat: 'Choose a habitat to release into', lockedCamp: 'Survive the last habitat first',
    liveIdle: 'Not out yet', liveRun: 'Hanging on', liveWin: 'It lived', liveFail: 'Didn’t last',
    finalKicker: 'All three habitats done', finalTitle: 'No best body. Only the right body!',
    finalText: 'Big ears are desert air-con. In a blizzard they leak heat. Same part, new place, new fate.',
    playAgain: 'Build another crew', keepLooking: 'See the hall',
    lesson: 'There is no best body. Only the body that fits.',
    fameKicker: 'Hall of Survivors', hallEmpty: 'Empty for now',
    partsTitle: 'Dress it up', compareTitle: 'Same outfit · three habitats',
    compareNote: 'Swap one part and watch which habitat’s score flips.',
    compareBest: (names) => 'Best fit: ' + names,
    compareIncomplete: 'Pick all four parts to compare the three habitats.',
    compareRow: (score) => score + '/4 fit',
    survives: 'survives', fails: 'struggles',
    habitats: { desert: 'Desert', arctic: 'Blizzard', wetland: 'Wetland' },
    freeLabel: 'Free lab', freeTitle: 'Build any creature and try it in any habitat',
    freeReady: 'Free lab: pick all four parts, choose a habitat and release. Quest progress stays safe.',
    compareLabel: 'Compare habitats', compareModeTitle: 'One creature, three habitats — what happens?',
    compareReady: 'Dress it up and the panel scores it in the desert, the blizzard and the wetland at once.',
    camps: [
      { kicker: 'Stop 1 · Desert', short: 'Desert', title: 'Build a creature that can last two days on hot sand', ready: 'Pick ears, coat, feet, and one extra first.', hint: 'Hot places need a way to dump heat, and feet that can walk on sand.', done: 'It made it through the desert! Try the same look in a blizzard?' },
      { kicker: 'Stop 2 · Blizzard', short: 'Blizzard', title: 'Swap in gear that can hold onto warmth', ready: 'A desert gift may become trouble here. Change parts, then release.', hint: 'Cold places need to keep heat in. Feet should not sink in snow.', done: 'Blizzard cleared! The wetland is waiting.' },
      { kicker: 'Stop 3 · Wetland', short: 'Wetland', title: 'Help it walk and eat by the water', ready: 'Lots of water. Lots of bugs. Who can paddle and reach lunch?', hint: 'Keep water out of the ears, paddle with the feet, reach bugs with a long tongue.', done: 'It lived all three stops! The hall keeps this mash-up.' },
    ],
    slots: { ears: 'Ears', coat: 'Coat', feet: 'Feet', extra: 'Extra' },
    parts: {
      ears: { big: { name: 'Big ears', hint: 'Heat slips away' }, small: { name: 'Small ears', hint: 'Wind steals less heat' }, hidden: { name: 'Tucked away', hint: 'Less water gets in' } },
      coat: { thin: { name: 'Thin coat', hint: 'Cools down fast' }, thick: { name: 'Thick parka', hint: 'Locks warmth in' }, oily: { name: 'Oily fur', hint: 'Water rolls off' } },
      feet: { pads: { name: 'Sand pads', hint: 'Won’t sink in dunes' }, snow: { name: 'Snow paws', hint: 'Like snowshoes' }, web: { name: 'Webbed feet', hint: 'Great for paddling' } },
      extra: { hump: { name: 'Little hump', hint: 'Snack pack on the back' }, blubber: { name: 'Blubber', hint: 'A built-in vest' }, tongue: { name: 'Long tongue', hint: 'Reaches shoreline bugs' } },
    },
    prototypes: {
      fennec: { name: 'Fennec fox', text: 'Those giant ears are desert air-con.' },
      arcticFox: { name: 'Arctic fox', text: 'Small ears and thick fur keep the heat.' },
      platypus: { name: 'Platypus', text: 'Webbed feet and oily fur belong by water.' },
    },
    say: {
      picked: (part) => 'On goes the ' + part.toLowerCase() + '.',
      incomplete: 'Pick all four parts before you release it.',
      running: 'It’s out! Can it last 48 hours?',
      survived: 'It lived! A real-world cousin just showed up.',
      perfect: 'All four parts fit. The hall sparkled.',
      failEars: 'The ears failed first. Heat left too fast, or not at all.',
      failCoat: 'This coat fights the weather. The creature feels it first.',
      failFeet: 'These feet don’t work here: flailing in sand, snow, or water.',
      failExtra: 'The extra gear didn’t help. After two days, it ran out of steam.',
      locked: 'Let it survive this stop before the next one.',
      freeSurvived: (h, s) => 'It lived in the ' + h.toLowerCase() + '! ' + s + '/4 parts fit.',
      freeFailed: (h, s) => 'It didn’t last in the ' + h.toLowerCase() + ': ' + s + '/4 fit. See which parts missed.',
    },
    demoSteps: [
      { title: 'Welcome to the Creature Workshop', what: 'This is an evolution workshop inside a natural history museum. The round miniature terrarium in the middle turns into desert, blizzard or wetland, and a little creature waits inside to be dressed.', how: 'Drag to orbit 360° and scroll to zoom. The bottom-left buttons give you Overview, Close-up, Terrarium and Top views.' },
      { title: 'Step 1: pick its parts', what: 'The parts bin on the right has four slots — ears, coat, feet and extra — with three choices each. Tap one and that part pops onto the 3D creature.', how: 'The desert is hot with soft sand: big ears and a thin coat shed heat, sand pads don’t sink, and a small hump stores spare energy.' },
      { title: 'Step 2: release for 48 hours', what: 'Press "Release for 48 hours" and heat waves shimmer in the terrarium. If at least three of the four parts fit, it survives, and a real-world cousin — the fennec fox — appears beside it.', how: 'Look at the ✓ or ✗ beside each part to see which ones helped and which held it back.' },
      { title: 'Step 3: new place, new fate', what: 'The same desert outfit goes into a blizzard: big ears leak heat, the thin coat can’t stop the wind, snow swirls in the terrarium, and it doesn’t last.', how: 'Cold places need small ears, a thick parka, snow paws and blubber. Clear one stop to unlock the next.' },
      { title: 'Free lab & habitat compare', what: 'In the Free lab you can build anything and try any habitat. Compare puts the same creature into all three habitats and compares scores and stars.', how: 'Change just one part and watch the stars shift across the three habitats. Remember: no best body, only the body that fits.' },
    ],
  },
};
const T = () => I18N[lang] || I18N.zh;
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const els = {
  scene: $('#scene'), nogl: $('#nogl'),
  demoBtn: $('#demoBtn'), panelToggleBtn: $('#panelToggleBtn'), panelCloseBtn: $('#panelCloseBtn'), sidePanel: $('#sidePanel'),
  soundBtn: $('#soundBtn'), themeBtn: $('#themeBtn'), langBtn: $('#langBtn'),
  hudHabitat: $('#hudHabitat'), hudParts: $('#hudParts'), hourValue: $('#hourValue'), liveLamp: $('#liveLamp'), liveText: $('#liveText'),
  camPresets: $('#camPresets'), modeStrip: $('#modeStrip'),
  missionLabel: $('#missionLabel'), missionTitle: $('#missionTitle'), status: $('#status'), lessonText: $('#lessonText'), resetBtn: $('#resetBtn'),
  campCard: $('#campCard'), campNav: $('#campNav'), campProgress: $('#campProgress'),
  habitatCard: $('#habitatCard'), habitatNav: $('#habitatNav'),
  slotNav: $('#slotNav'), partGrid: $('#partGrid'), partsCount: $('#partsCount'), releaseBtn: $('#releaseBtn'),
  compareCard: $('#compareCard'), compareList: $('#compareList'), compareBest: $('#compareBest'),
  hallCard: $('#hallCard'), hallList: $('#hallList'), hallCount: $('#hallCount'),
  hintBtn: $('#hintBtn'), restartBtn: $('#restartBtn'),
  fameCard: $('#fameCard'), fameKicker: $('#fameKicker'), fameTitle: $('#fameTitle'), fameText: $('#fameText'), fameStars: $('#fameStars'),
  completeModal: $('#completeModal'), winStars: $('#winStars'), playAgainBtn: $('#playAgainBtn'), modalCloseBtn: $('#modalCloseBtn'),
  demoCard: $('#demoCard'), demoBadge: $('#demoBadge'), demoProgress: $('#demoProgress'), demoTitle: $('#demoTitle'),
  demoWhat: $('#demoWhat'), demoHow: $('#demoHow'), demoPrevBtn: $('#demoPrevBtn'), demoNextBtn: $('#demoNextBtn'), demoCloseBtn: $('#demoCloseBtn'),
  camHint: $('#camHint'),
};

/* ================= State ================= */
const savedRaw = readJSON(SAVE_KEY) || {};
const state = {
  shop: restoreWorkshop(savedRaw),
  slot: SLOTS.includes(savedRaw.slot) ? savedRaw.slot : 'ears',
  mode: MODES.includes(savedRaw.mode) ? savedRaw.mode : 'camp',
  freeHabitat: HABITATS.includes(savedRaw.freeHabitat) ? savedRaw.freeHabitat : 'desert',
  freeRun: null,
  hour: 0,
  running: false,
  showLesson: Boolean(savedRaw.showLesson),
  modalDismissed: false,
  status: null, // { key, args } or plain string set via setStatus
};
let statusText = '';
const demo = { active: false, step: 0, autoAdvance: true, timerId: null, saved: null };
let runTimer = 0;
let hourTimer = 0;

function persist() {
  if (demo.active) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...state.shop, slot: state.slot, showLesson: state.showLesson, mode: state.mode, freeHabitat: state.freeHabitat }));
  } catch { /* ignore */ }
}

function currentHabitat() {
  return state.mode === 'camp' ? habitatOf(state.shop.camp) : state.freeHabitat;
}
function currentResult() {
  if (state.mode === 'camp') return state.shop.lastRun;
  return state.freeRun;
}

/* ================= Audio ================= */
let audioContext = null;
function ac() {
  if (!soundOn) return null;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioContext ||= new AC();
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    return audioContext;
  } catch { return null; }
}
function tone(frequency, duration = 0.12, delay = 0, type = 'sine', gainValue = 0.06, endFrequency = null) {
  const context = ac();
  if (!context) return;
  const o = context.createOscillator();
  const g = context.createGain();
  const start = context.currentTime + delay;
  o.type = type;
  o.frequency.setValueAtTime(frequency, start);
  if (endFrequency) o.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
  g.gain.setValueAtTime(gainValue, start);
  g.gain.exponentialRampToValueAtTime(0.001, start + duration);
  o.connect(g).connect(context.destination);
  o.start(start);
  o.stop(start + duration + 0.03);
}
function playSound(kind) {
  if (!soundOn) return;
  if (kind === 'tap') tone(520, 0.08, 0, 'triangle', 0.03);
  else if (kind === 'pop') { tone(440, 0.07, 0, 'sine', 0.035, 660); tone(880, 0.08, 0.05, 'triangle', 0.02); }
  else if (kind === 'good') { tone(523, 0.11, 0, 'sine', 0.05); tone(659, 0.13, 0.08, 'sine', 0.045); tone(784, 0.16, 0.15, 'triangle', 0.04); }
  else if (kind === 'bad') { tone(210, 0.14, 0, 'sawtooth', 0.03); tone(160, 0.16, 0.05, 'triangle', 0.025); }
  else if (kind === 'run') { tone(392, 0.1, 0, 'sine', 0.03); tone(494, 0.12, 0.08, 'triangle', 0.026); }
  else if (kind === 'win') [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, i * 0.09, 'sine', 0.045));
}

/* ================= Three.js core ================= */
let renderer = null, scene = null, camera = null, controls = null;
let webglReady = false, isSoftwareGL = false, rafId = null, lastFrameTime = 0;
let hemi = null, keyLight = null, rimLight = null, habitatLight = null;
const groups = { env: new THREE.Group(), tank: new THREE.Group(), habitat: new THREE.Group(), creature: new THREE.Group(), proto: new THREE.Group(), fx: new THREE.Group(), weather: new THREE.Group(), labels: new THREE.Group() };
const anims = [];
let sceneClock = 0;

function detectSoftwareRenderer(gl) {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const raw = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : String(gl.getParameter(gl.RENDERER) || '');
    return /swiftshader|llvmpipe|software|mesa offscreen/i.test(raw);
  } catch { return false; }
}
function disposeObject(c) {
  c.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => { if (m.map && !m.userData.keepMap) m.map.dispose(); m.dispose(); });
    }
  });
}
function disposeGroup(g) {
  const kids = [...g.children];
  for (const c of kids) { g.remove(c); disposeObject(c); }
}
function makeCanvasTexture(draw, w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function std(color, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: o.roughness ?? 0.6, metalness: o.metalness ?? 0.04, ...o });
}
const brass = (o = {}) => std(0xc9a24d, { roughness: 0.32, metalness: 0.85, ...o });
const rbox = (w, h, d, r = 0.06, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, r);
function mesh(geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; }
function lathe(points, mat, seg = 48) { return new THREE.Mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), seg), mat); }

function labelSprite(text, opt = {}) {
  const dark = theme === 'dark';
  const bg = opt.bg || (dark ? 'rgba(16,26,34,0.9)' : 'rgba(255,253,246,0.94)');
  const fg = opt.fg || (dark ? '#f1d48a' : '#6b4a1c');
  const border = opt.border || (dark ? '#c9a24d' : '#b08a3e');
  const W = opt.w || 440;
  const H = opt.h || 120;
  const tex = makeCanvasTexture((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = bg; ctx.strokeStyle = border; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(8, 8, w - 16, h - 16, 26); ctx.fill(); ctx.stroke();
    ctx.fillStyle = fg;
    let fs = opt.fs || 54;
    ctx.font = '700 ' + fs + 'px -apple-system, "PingFang SC", sans-serif';
    while (ctx.measureText(text).width > w - 50 && fs > 18) { fs -= 2; ctx.font = '700 ' + fs + 'px -apple-system, "PingFang SC", sans-serif'; }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 2);
  }, W, H);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  const k = opt.scale || 1;
  s.scale.set(2.3 * (W / 440) * k, 0.63 * (H / 120) * k, 1);
  s.renderOrder = 30;
  return s;
}

function initThree() {
  try {
    renderer = new THREE.WebGLRenderer({ canvas: els.scene, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch {
    els.nogl.hidden = false;
    return;
  }
  isSoftwareGL = detectSoftwareRenderer(renderer.getContext());
  renderer.setPixelRatio(isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  scene = new THREE.Scene();
  if (!isSoftwareGL) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch { /* ignore */ }
  }
  const narrow = window.innerWidth < 960;
  camera = new THREE.PerspectiveCamera(narrow ? 58 : 40, window.innerWidth / window.innerHeight, 0.1, 300);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 3;
  controls.maxDistance = 34;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.addEventListener('change', wakeScene);
  controls.addEventListener('start', () => { camAnim.active = false; });

  hemi = new THREE.HemisphereLight(0xf4fbff, 0x8a7d66, 1.0);
  scene.add(hemi);
  keyLight = new THREE.DirectionalLight(0xfff3df, 1.9);
  keyLight.position.set(5, 12, 8);
  scene.add(keyLight);
  rimLight = new THREE.DirectionalLight(0xd6ecff, 0.6);
  rimLight.position.set(-8, 6, -6);
  scene.add(rimLight);
  habitatLight = new THREE.PointLight(0xffe2b0, 8, 16, 1.6);
  habitatLight.position.set(0, 5.2, 0.5);
  scene.add(habitatLight);
  Object.values(groups).forEach((g) => scene.add(g));
  webglReady = true;

  applyTheme3D();
  window.addEventListener('resize', handleResize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) { cancelAnimationFrame(rafId); rafId = null; }
    else if (!document.hidden) wakeScene();
    if (document.hidden && audioContext && audioContext.state === 'running') audioContext.suspend().catch(() => {});
  });
}

const PALETTE = {
  light: { bg: 0xe6efe4, wall: 0xe9e2d2, wallTrim: 0xb79a66, floor: 0xc9b08a, floorLine: 0xa88c64, wood: 0x8a5a34, woodDark: 0x5e3b1f, stone: 0xd8d0c0 },
  dark: { bg: 0x121a24, wall: 0x1f2a36, wallTrim: 0x6e5a36, floor: 0x3a3540, floorLine: 0x2c2832, wood: 0x5a3c24, woodDark: 0x3a2616, stone: 0x4a4a52 },
};
const P = () => PALETTE[theme === 'dark' ? 'dark' : 'light'];

function applyTheme3D() {
  if (!webglReady) return;
  const dark = theme === 'dark';
  scene.background = new THREE.Color(P().bg);
  scene.fog = new THREE.Fog(P().bg, 30, 70);
  hemi.intensity = dark ? 0.75 : 1.0;
  keyLight.intensity = dark ? 1.3 : 1.9;
  buildEnvironment();
  buildTank();
}

/* ---------- textures ---------- */
function floorTexture() {
  const p = P();
  const base = '#' + p.floor.toString(16).padStart(6, '0');
  const line = '#' + p.floorLine.toString(16).padStart(6, '0');
  const tex = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    // parquet planks
    const s = 64;
    for (let y = 0; y < h; y += s) {
      for (let x = 0; x < w; x += s) {
        const horiz = ((x / s) + (y / s)) % 2 === 0;
        ctx.save();
        ctx.translate(x, y);
        ctx.strokeStyle = line; ctx.lineWidth = 2;
        ctx.strokeRect(0, 0, s, s);
        ctx.globalAlpha = 0.18;
        for (let i = 1; i < 4; i += 1) {
          ctx.beginPath();
          if (horiz) { ctx.moveTo(0, i * s / 4); ctx.lineTo(s, i * s / 4); } else { ctx.moveTo(i * s / 4, 0); ctx.lineTo(i * s / 4, s); }
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    for (let i = 0; i < 900; i += 1) {
      ctx.fillStyle = 'rgba(60,40,20,' + (Math.random() * 0.06) + ')';
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 1);
    }
  }, 512, 512);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}
function woodTexture(base, dark) {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i += 1) {
      ctx.strokeStyle = dark; ctx.globalAlpha = 0.08 + Math.random() * 0.12; ctx.lineWidth = 1 + Math.random() * 2;
      const y = Math.random() * h;
      ctx.beginPath(); ctx.moveTo(0, y);
      for (let x = 0; x <= w; x += 16) ctx.lineTo(x, y + Math.sin(x * 0.03 + i) * 3);
      ctx.stroke();
    }
  }, 256, 256);
}
function grainTexture(base, speck, n = 1400) {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i += 1) {
      ctx.fillStyle = speck; ctx.globalAlpha = 0.08 + Math.random() * 0.25;
      ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, 0.6 + Math.random() * 1.6, 0, Math.PI * 2); ctx.fill();
    }
  }, 256, 256);
}

/* ---------- museum hall ---------- */
function buildEnvironment() {
  disposeGroup(groups.env);
  const p = P();
  const floor = new THREE.Mesh(new THREE.CircleGeometry(34, 72), std(0xffffff, { map: floorTexture(), roughness: 0.55 }));
  floor.rotation.x = -Math.PI / 2;
  groups.env.add(floor);
  // back wall with museum panels
  const wall = mesh(new THREE.CylinderGeometry(30, 30, 16, 64, 1, true, Math.PI * 0.55, Math.PI * 0.9), std(p.wall, { roughness: 0.9, side: THREE.BackSide }), 0, 8, 0);
  groups.env.add(wall);
  const trim = mesh(new THREE.TorusGeometry(29.9, 0.12, 8, 80, Math.PI * 0.9), brass(), 0, 6.2, 0);
  trim.rotation.x = Math.PI / 2; trim.rotation.z = Math.PI * 0.55;
  groups.env.add(trim);
  const base = mesh(new THREE.TorusGeometry(29.9, 0.22, 8, 80, Math.PI * 0.9), std(p.woodDark, { roughness: 0.6 }), 0, 0.25, 0);
  base.rotation.x = Math.PI / 2; base.rotation.z = Math.PI * 0.55;
  groups.env.add(base);
  // framed specimen pictures on the wall
  const frames = [
    { a: -0.62, hue: '#e6b15e', kind: 'fox' },
    { a: -0.2, hue: '#bcd8ee', kind: 'arctic' },
    { a: 0.22, hue: '#8fc7b0', kind: 'platypus' },
    { a: 0.64, hue: '#d9c39a', kind: 'leaf' },
  ];
  frames.forEach((f) => {
    const ang = Math.PI * 1.0 + f.a;
    const x = Math.sin(ang) * 29.4, z = Math.cos(ang) * 29.4;
    const tex = makeCanvasTexture((ctx, w, h) => {
      ctx.fillStyle = '#f6f0e2'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = f.hue; ctx.globalAlpha = 0.55; ctx.fillRect(14, 14, w - 28, h - 28); ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(60,45,25,0.75)';
      ctx.font = '64px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(f.kind === 'fox' ? '🦊' : f.kind === 'arctic' ? '❄️' : f.kind === 'platypus' ? '🦫' : '🌿', w / 2, h / 2 - 10);
      ctx.fillStyle = '#5a4630'; ctx.font = '600 20px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText(f.kind === 'leaf' ? 'HERBARIUM' : 'SPECIMEN', w / 2, h - 40);
    }, 256, 320);
    const frame = mesh(rbox(3.2, 4.0, 0.18, 0.05), brass({ roughness: 0.4 }), x, 8.6, z);
    frame.lookAt(0, 8.6, 0);
    const pic = mesh(new THREE.PlaneGeometry(2.8, 3.6), new THREE.MeshBasicMaterial({ map: tex }), 0, 0, 0.1);
    frame.add(pic);
    groups.env.add(frame);
  });
  // side display cabinets
  [-1, 1].forEach((side) => {
    const cab = new THREE.Group();
    const woodMat = std(p.wood, { map: woodTexture('#' + p.wood.toString(16).padStart(6, '0'), '#2a1a0c'), roughness: 0.55 });
    cab.add(mesh(rbox(3.4, 1.6, 1.8, 0.06), woodMat, 0, 0.8, 0));
    cab.add(mesh(rbox(3.6, 0.12, 2.0, 0.04), brass({ roughness: 0.45 }), 0, 1.64, 0));
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xdff3ff, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0, depthWrite: false, side: THREE.DoubleSide });
    cab.add(mesh(new THREE.BoxGeometry(3.2, 1.7, 1.6), glassMat, 0, 2.55, 0));
    [[-1.6, -0.8], [1.6, -0.8], [-1.6, 0.8], [1.6, 0.8]].forEach(([cx, cz]) => cab.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.7, 8), brass(), cx, 2.55, cz)));
    cab.add(mesh(rbox(3.4, 0.1, 1.8, 0.03), woodMat, 0, 3.44, 0));
    // specimen inside: a little skeleton-ish skull & egg cluster / shell
    if (side < 0) {
      const skull = mesh(new THREE.SphereGeometry(0.42, 20, 16), std(0xefe6d2, { roughness: 0.7 }), -0.6, 2.1, 0);
      skull.scale.set(1, 0.85, 1.2); cab.add(skull);
      { const sn = mesh(new THREE.ConeGeometry(0.2, 0.5, 12), std(0xefe6d2), -0.6, 2.0, 0.55); sn.rotation.x = Math.PI / 2; cab.add(sn); }
      [-0.16, 0.16].forEach((dx) => cab.add(mesh(new THREE.SphereGeometry(0.08, 10, 8), std(0x2a2320), -0.6 + dx, 2.18, 0.36)));
      for (let i = 0; i < 3; i += 1) { const egg = mesh(new THREE.SphereGeometry(0.2, 16, 12), std([0xd9e6c8, 0xead9b8, 0xcfe0ea][i], { roughness: 0.5 }), 0.5 + i * 0.32 - 0.3, 1.9, 0.2 - i * 0.15); egg.scale.y = 1.3; cab.add(egg); }
    } else {
      const shell = mesh(new THREE.SphereGeometry(0.5, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), std(0xf1c9a0, { roughness: 0.45 }), -0.5, 1.72, 0);
      shell.rotation.x = Math.PI; cab.add(shell);
      for (let i = 0; i < 5; i += 1) { const st = mesh(new THREE.ConeGeometry(0.06, 0.5, 6), std(0xf3e7c9), 0.5 + (i - 2) * 0.22, 1.95, 0); cab.add(st); }
      cab.add(mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.08, 16), std(0x8a6a44), 0.5, 1.72, 0));
    }
    cab.position.set(side * 8.6, 0, -6.4);
    cab.rotation.y = -side * 0.5;
    groups.env.add(cab);
  });
  // potted plants flanking the hall
  [-1, 1].forEach((side) => {
    const pot = new THREE.Group();
    pot.add(lathe([[0, 0], [0.55, 0], [0.62, 0.9], [0.7, 1.0], [0.62, 1.02], [0.5, 0.1]], std(0xb5653c, { roughness: 0.7 }), 24));
    pot.add(mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.06, 24), std(0x3b2a1c), 0, 0.92, 0));
    for (let i = 0; i < 9; i += 1) {
      const leaf = mesh(new THREE.SphereGeometry(0.32, 12, 8), std(i % 2 ? 0x3f8a4a : 0x4f9d57, { roughness: 0.6 }), 0, 1.6, 0);
      leaf.scale.set(0.35, 1.9, 0.12);
      const a = (i / 9) * Math.PI * 2;
      leaf.position.set(Math.cos(a) * 0.45, 1.9 + (i % 3) * 0.15, Math.sin(a) * 0.45);
      leaf.rotation.z = -Math.cos(a) * 0.55; leaf.rotation.x = Math.sin(a) * 0.55; leaf.rotation.y = -a;
      pot.add(leaf);
    }
    pot.position.set(side * 7.2, 0, 3.6);
    groups.env.add(pot);
  });
  // brass stanchions with rope in front
  const posts = [];
  for (let i = 0; i < 5; i += 1) {
    const a = Math.PI * 0.5 + (i - 2) * 0.42;
    const x = Math.cos(a) * 6.6, z = Math.sin(a) * 6.6;
    posts.push([x, z]);
    const post = new THREE.Group();
    post.add(mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.08, 20), brass(), 0, 0.04, 0));
    post.add(mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.25, 12), brass(), 0, 0.66, 0));
    post.add(mesh(new THREE.SphereGeometry(0.11, 14, 10), brass(), 0, 1.34, 0));
    post.position.set(x, 0, z);
    groups.env.add(post);
  }
  for (let i = 0; i < posts.length - 1; i += 1) {
    const [x1, z1] = posts[i], [x2, z2] = posts[i + 1];
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x1, 1.2, z1), new THREE.Vector3((x1 + x2) / 2, 0.95, (z1 + z2) / 2), new THREE.Vector3(x2, 1.2, z2));
    groups.env.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.035, 6), std(0x8e2f3a, { roughness: 0.85 })));
  }
}

/* ---------- terrarium ---------- */
const TANK_R = 3.7;
const GROUND_Y = 0.92;
const tankParts = { ring: null, plaque: null };
function buildTank() {
  disposeGroup(groups.tank);
  const p = P();
  const woodMat = std(p.wood, { map: woodTexture('#' + p.wood.toString(16).padStart(6, '0'), '#2a1a0c'), roughness: 0.5 });
  // stepped pedestal
  groups.tank.add(lathe([[0, 0], [4.7, 0], [4.75, 0.12], [4.55, 0.2], [4.5, 0.26], [4.3, 0.3]], std(p.stone, { roughness: 0.8 }), 64));
  groups.tank.add(lathe([[0, 0.3], [4.3, 0.3], [4.25, 0.62], [4.05, 0.7], [0, 0.7]], woodMat, 64));
  { const t = mesh(new THREE.TorusGeometry(4.18, 0.05, 8, 96), brass(), 0, 0.66, 0); t.rotation.x = Math.PI / 2; groups.tank.add(t); }
  { const t = mesh(new THREE.TorusGeometry(4.3, 0.045, 8, 96), brass(), 0, 0.34, 0); t.rotation.x = Math.PI / 2; groups.tank.add(t); }
  // brass lower rim holding the glass
  groups.tank.add(lathe([[3.55, 0.7], [4.02, 0.7], [4.06, 0.84], [3.98, 0.96], [3.62, 0.96], [3.55, 0.7]], brass({ roughness: 0.28 }), 80));
  // rivets on rim
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    groups.tank.add(mesh(new THREE.SphereGeometry(0.045, 8, 6), brass({ roughness: 0.2 }), Math.cos(a) * 4.0, 0.84, Math.sin(a) * 4.0));
  }
  // glass cylinder (single-pass transparent, no transmission)
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xe6f6ff, transparent: true, opacity: 0.13, roughness: 0.04, metalness: 0, depthWrite: false, side: THREE.DoubleSide, clearcoat: 0.6 });
  const cyl = mesh(new THREE.CylinderGeometry(TANK_R, TANK_R, 4.6, 80, 1, true), glass, 0, 0.96 + 2.3, 0);
  cyl.renderOrder = 5;
  groups.tank.add(cyl);
  // glass highlight streaks
  const streakMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  [0.35, 0.52].forEach((a, i) => {
    const s = mesh(new THREE.CylinderGeometry(TANK_R + 0.005, TANK_R + 0.005, 4.2, 6, 1, true, a + Math.PI, i ? 0.025 : 0.06), streakMat, 0, 3.2, 0);
    s.renderOrder = 6;
    groups.tank.add(s);
  });
  // top brass rim
  groups.tank.add(lathe([[3.55, 5.5], [4.0, 5.5], [4.04, 5.66], [3.9, 5.78], [3.58, 5.78], [3.55, 5.5]], brass({ roughness: 0.28 }), 80));
  // hanging lamp arm above the tank (grow-light)
  const lamp = new THREE.Group();
  lamp.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 10), brass(), 0, 7.6, -3.9));
  const arm = mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.9, 10), brass(), 0, 8.66, -1.95);
  arm.rotation.x = Math.PI / 2;
  lamp.add(arm);
  lamp.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.2, 16), brass(), 0, 8.6, 0));
  const shade = mesh(new THREE.CylinderGeometry(0.34, 0.95, 0.55, 32, 1, true), brass({ roughness: 0.35, side: THREE.DoubleSide }), 0, 8.25, 0);
  lamp.add(shade);
  lamp.add(mesh(new THREE.SphereGeometry(0.2, 16, 12), new THREE.MeshStandardMaterial({ color: 0xfff1c4, emissive: 0xffd98a, emissiveIntensity: 1.6 }), 0, 8.1, 0));
  groups.tank.add(lamp);
  // front plaque
  updatePlaque();
}

function updatePlaque() {
  if (!webglReady) return;
  if (tankParts.plaque) { groups.tank.remove(tankParts.plaque); disposeObject(tankParts.plaque); }
  const h = currentHabitat();
  const d = T();
  const plaque = new THREE.Group();
  const tex = makeCanvasTexture((ctx, w, hh) => {
    const g = ctx.createLinearGradient(0, 0, 0, hh);
    g.addColorStop(0, '#e8c878'); g.addColorStop(0.5, '#c9a24d'); g.addColorStop(1, '#a9843a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, hh);
    ctx.strokeStyle = '#7a5a22'; ctx.lineWidth = 8; ctx.strokeRect(10, 10, w - 20, hh - 20);
    ctx.fillStyle = '#3e2a0c'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 62px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(HABITAT_ICON[h] + ' ' + d.habitats[h], w / 2, hh * 0.4);
    ctx.font = '600 34px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(lang === 'zh' ? '微缩生态箱' : 'MINIATURE TERRARIUM', w / 2, hh * 0.74);
  }, 512, 200);
  plaque.add(mesh(rbox(1.9, 0.74, 0.08, 0.04), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.6 }), 0, 0, 0));
  plaque.position.set(0, 0.47, 4.33);
  plaque.rotation.x = -0.12;
  groups.tank.add(plaque);
  tankParts.plaque = plaque;
}

/* ---------- habitats inside the terrarium ---------- */
let habitatKey = '';
const habitatAnim = { water: null, fireflies: [], sun: null };
function groundTexture(kind) {
  if (kind === 'desert') {
    return makeCanvasTexture((ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w / 2);
      g.addColorStop(0, '#f0cf8e'); g.addColorStop(1, '#d9a85e');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(160,110,50,0.35)'; ctx.lineWidth = 3;
      for (let i = 0; i < 9; i += 1) {
        ctx.beginPath();
        const r = 40 + i * 26;
        for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.08) {
          const rr = r + Math.sin(a * 5 + i) * 6;
          const x = w / 2 + Math.cos(a) * rr, y = h / 2 + Math.sin(a) * rr;
          if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      for (let i = 0; i < 1800; i += 1) { ctx.fillStyle = 'rgba(120,80,30,' + Math.random() * 0.18 + ')'; ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    }, 512, 512);
  }
  if (kind === 'arctic') {
    return makeCanvasTexture((ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w / 2);
      g.addColorStop(0, '#fbfdff'); g.addColorStop(1, '#cfe2f2');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(120,170,210,0.45)'; ctx.lineWidth = 2;
      for (let i = 0; i < 14; i += 1) {
        let x = Math.random() * w, y = Math.random() * h;
        ctx.beginPath(); ctx.moveTo(x, y);
        for (let k = 0; k < 5; k += 1) { x += (Math.random() - 0.5) * 60; y += (Math.random() - 0.5) * 60; ctx.lineTo(x, y); }
        ctx.stroke();
      }
      for (let i = 0; i < 700; i += 1) { ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + Math.random() * 0.6) + ')'; ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 0, 7); ctx.fill(); }
    }, 512, 512);
  }
  return makeCanvasTexture((ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w / 2);
    g.addColorStop(0, '#7fae5a'); g.addColorStop(1, '#4f7d3c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2200; i += 1) {
      ctx.strokeStyle = Math.random() > 0.5 ? 'rgba(40,80,30,0.35)' : 'rgba(170,210,110,0.35)';
      const x = Math.random() * w, y = Math.random() * h;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (Math.random() - 0.5) * 4, y - 3 - Math.random() * 5); ctx.stroke();
    }
  }, 512, 512);
}

function cactus(x, z, s = 1) {
  const g = new THREE.Group();
  const m = std(0x4f8f4a, { roughness: 0.7 });
  const trunk = mesh(new THREE.CapsuleGeometry(0.17, 0.9, 6, 14), m, 0, 0.62, 0);
  g.add(trunk);
  [[-1, 0.55], [1, 0.75]].forEach(([side, y]) => {
    const armH = mesh(new THREE.CapsuleGeometry(0.1, 0.25, 4, 10), m, side * 0.26, y, 0);
    armH.rotation.z = Math.PI / 2; g.add(armH);
    g.add(mesh(new THREE.CapsuleGeometry(0.1, 0.36, 4, 10), m, side * 0.42, y + 0.2, 0));
  });
  // spines
  const spineMat = std(0xf3ecd0, { roughness: 0.5 });
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * Math.PI * 2 * 3;
    const sp = mesh(new THREE.ConeGeometry(0.012, 0.09, 4), spineMat, Math.cos(a) * 0.18, 0.3 + (i % 7) * 0.12, Math.sin(a) * 0.18);
    sp.lookAt(Math.cos(a) * 2, sp.position.y, Math.sin(a) * 2); sp.rotateX(Math.PI / 2);
    g.add(sp);
  }
  if (s > 1.1) g.add(mesh(new THREE.SphereGeometry(0.07, 10, 8), std(0xe2557a, { roughness: 0.5 }), 0, 1.22, 0));
  g.position.set(x, GROUND_Y, z);
  g.scale.setScalar(s);
  return g;
}

function buildHabitat(kind, force = false) {
  if (!webglReady) return;
  if (!force && habitatKey === kind) return;
  habitatKey = kind;
  disposeGroup(groups.habitat);
  habitatAnim.water = null; habitatAnim.fireflies = []; habitatAnim.sun = null;
  const R = TANK_R - 0.08;
  const ground = mesh(new THREE.CylinderGeometry(R, R, 0.22, 72), std(0xffffff, { map: groundTexture(kind), roughness: 0.95 }), 0, GROUND_Y - 0.11, 0);
  groups.habitat.add(ground);
  // soil layer under the ground, visible at the rim
  groups.habitat.add(mesh(new THREE.CylinderGeometry(R, R - 0.02, 0.14, 72), std(kind === 'desert' ? 0xb98648 : kind === 'arctic' ? 0x9fb6c8 : 0x5a4028, { roughness: 0.95 }), 0, GROUND_Y - 0.28, 0));

  if (kind === 'desert') {
    habitatLight.color.set(0xffd9a0); habitatLight.intensity = theme === 'dark' ? 9 : 11;
    // dunes
    [[-2.3, -1.6, 1.3], [2.4, -1.9, 1.5], [-2.6, 1.4, 1.0]].forEach(([x, z, s]) => {
      const d = mesh(new THREE.SphereGeometry(s, 24, 14), std(0xe3b56e, { roughness: 0.95 }), x, GROUND_Y - 0.05, z);
      d.scale.set(1.3, 0.28, 0.9); d.rotation.y = x * 0.3;
      groups.habitat.add(d);
    });
    groups.habitat.add(cactus(-2.35, -1.25, 1.25));
    groups.habitat.add(cactus(2.55, 0.6, 0.8));
    // rocks & pebbles
    [[2.2, -1.2, 0.42, 0xb07a55], [1.5, -2.4, 0.3, 0xc28a62], [-1.6, 2.3, 0.32, 0xa06c4c], [-2.8, 0.2, 0.24, 0xb5835c], [2.9, -0.4, 0.2, 0x9c6a48]].forEach(([x, z, s, c]) => {
      const r = mesh(new THREE.DodecahedronGeometry(s, 0), std(c, { roughness: 0.9, flatShading: true }), x, GROUND_Y + s * 0.45, z);
      r.scale.y = 0.7; r.rotation.set(x, z, 0.3);
      groups.habitat.add(r);
    });
    // dry shrubs
    [[-2.9, -0.3], [1.1, 2.7], [2.9, 1.8]].forEach(([x, z]) => {
      const b = new THREE.Group();
      for (let i = 0; i < 6; i += 1) {
        const tw = mesh(new THREE.CylinderGeometry(0.012, 0.025, 0.5, 5), std(0x9a7a48), 0, 0.25, 0);
        tw.rotation.z = (i - 2.5) * 0.22; tw.rotation.x = ((i % 3) - 1) * 0.25;
        b.add(tw);
      }
      b.position.set(x, GROUND_Y, z);
      groups.habitat.add(b);
    });
    // sun disc at the back of the tank
    const sun = mesh(new THREE.SphereGeometry(0.55, 24, 18), new THREE.MeshStandardMaterial({ color: 0xffe39a, emissive: 0xffb347, emissiveIntensity: 1.4 }), 2.1, 4.3, -2.3);
    groups.habitat.add(sun);
    const halo = mesh(new THREE.RingGeometry(0.62, 0.95, 40), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }), 2.1, 4.3, -2.32);
    groups.habitat.add(halo);
    habitatAnim.sun = sun;
    // skull of a desert critter half-buried, subtle
    const bone = mesh(new THREE.TorusGeometry(0.22, 0.035, 6, 16, Math.PI), std(0xf2ead6, { roughness: 0.7 }), -1.2, GROUND_Y + 0.02, 2.5);
    groups.habitat.add(bone);
  } else if (kind === 'arctic') {
    habitatLight.color.set(0xcfe6ff); habitatLight.intensity = theme === 'dark' ? 7 : 9;
    // snow peaks at the back
    [[-2.2, -2.2, 1.1, 1.9], [-0.9, -2.8, 1.3, 2.5], [0.8, -2.7, 1.2, 2.2], [2.3, -2.0, 1.0, 1.6]].forEach(([x, z, r, h]) => {
      const rock = mesh(new THREE.ConeGeometry(r, h, 7), std(0x7f93a8, { roughness: 0.85, flatShading: true }), x, GROUND_Y + h / 2 - 0.05, z);
      groups.habitat.add(rock);
      const snow = mesh(new THREE.ConeGeometry(r * 0.5, h * 0.5, 7), std(0xf8fcff, { roughness: 0.7, flatShading: true }), x, GROUND_Y + h * 0.74 - 0.05, z);
      groups.habitat.add(snow);
    });
    // ice floes / chunks in front sides
    const iceMat = new THREE.MeshPhysicalMaterial({ color: 0xbfe6f7, transparent: true, opacity: 0.72, roughness: 0.12, metalness: 0.0, clearcoat: 0.8 });
    [[-2.6, 1.2, 0.55], [2.7, 1.0, 0.45], [-1.9, 2.5, 0.35], [2.0, 2.4, 0.4], [3.0, -0.3, 0.3]].forEach(([x, z, s], i) => {
      const ice = mesh(new THREE.DodecahedronGeometry(s, 0), iceMat, x, GROUND_Y + s * 0.5, z);
      ice.scale.y = 0.75; ice.rotation.set(i * 0.4, i * 0.9, 0.2);
      groups.habitat.add(ice);
      const cap = mesh(new THREE.SphereGeometry(s * 0.8, 12, 8), std(0xffffff, { roughness: 0.8 }), x, GROUND_Y + s * 0.78, z);
      cap.scale.y = 0.25;
      groups.habitat.add(cap);
    });
    // frozen pond
    const pond = mesh(new THREE.CircleGeometry(0.95, 32), new THREE.MeshPhysicalMaterial({ color: 0x9fd3ee, roughness: 0.08, metalness: 0.1, clearcoat: 1 }), 2.2, GROUND_Y + 0.012, -0.6);
    pond.rotation.x = -Math.PI / 2; pond.scale.set(1.1, 0.75, 1);
    groups.habitat.add(pond);
    // snow drifts
    [[-2.9, -0.4], [0.2, 3.0], [-0.4, -1.2]].forEach(([x, z]) => {
      const d = mesh(new THREE.SphereGeometry(0.7, 18, 10), std(0xffffff, { roughness: 0.85 }), x, GROUND_Y - 0.02, z);
      d.scale.set(1.4, 0.22, 0.8);
      groups.habitat.add(d);
    });
    // small pine
    const pine = new THREE.Group();
    pine.add(mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.4, 8), std(0x5a3b24), 0, 0.2, 0));
    [0.55, 0.95, 1.3].forEach((y, i) => {
      pine.add(mesh(new THREE.ConeGeometry(0.5 - i * 0.12, 0.55, 9), std(0x2f5f45, { roughness: 0.8 }), 0, y, 0));
      const sn = mesh(new THREE.ConeGeometry(0.3 - i * 0.07, 0.2, 9), std(0xffffff), 0, y + 0.2, 0); pine.add(sn);
    });
    pine.position.set(-3.0, GROUND_Y, -0.9);
    groups.habitat.add(pine);
  } else {
    habitatLight.color.set(0xd8ffd8); habitatLight.intensity = theme === 'dark' ? 7 : 9;
    // pond water in the front-right half
    const water = mesh(new THREE.CircleGeometry(2.0, 48), new THREE.MeshPhysicalMaterial({ color: 0x3f9fb5, transparent: true, opacity: 0.78, roughness: 0.06, metalness: 0.05, clearcoat: 1 }), 1.35, GROUND_Y + 0.03, 1.25);
    water.rotation.x = -Math.PI / 2; water.scale.set(1.05, 0.8, 1);
    groups.habitat.add(water);
    habitatAnim.water = water;
    const mud = mesh(new THREE.CircleGeometry(2.15, 48), std(0x6b5234, { roughness: 0.95 }), 1.35, GROUND_Y + 0.015, 1.25);
    mud.rotation.x = -Math.PI / 2; mud.scale.set(1.05, 0.8, 1);
    groups.habitat.add(mud);
    // lily pads + lotus
    [[1.9, 1.9, 0.42], [0.6, 2.2, 0.34], [2.5, 0.6, 0.3]].forEach(([x, z, s], i) => {
      const pad = mesh(new THREE.CylinderGeometry(s, s, 0.03, 24, 1, false, 0.3, Math.PI * 1.85), std(0x4f9a45, { roughness: 0.5 }), x, GROUND_Y + 0.06, z);
      pad.rotation.y = i;
      groups.habitat.add(pad);
    });
    const lotus = new THREE.Group();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const pet = mesh(new THREE.SphereGeometry(0.16, 10, 8), std(0xf7b6cf, { roughness: 0.5 }), Math.cos(a) * 0.12, 0.08, Math.sin(a) * 0.12);
      pet.scale.set(0.55, 1.2, 0.3); pet.rotation.y = -a; pet.rotation.z = Math.cos(a) * 0.5; pet.rotation.x = -Math.sin(a) * 0.5;
      lotus.add(pet);
    }
    lotus.add(mesh(new THREE.SphereGeometry(0.07, 10, 8), std(0xf6d365), 0, 0.1, 0));
    lotus.position.set(1.9, GROUND_Y + 0.07, 1.9);
    groups.habitat.add(lotus);
    // reeds
    const reedMat = std(0x6f9a45, { roughness: 0.7 });
    [[-2.6, 1.6], [-2.2, 2.3], [-3.0, 0.9], [3.0, 1.9], [2.9, -0.2]].forEach(([x, z], k) => {
      for (let i = 0; i < 4; i += 1) {
        const h = 1.1 + ((i + k) % 3) * 0.3;
        const rx = x + (i - 1.5) * 0.12, rz = z + ((i % 2) - 0.5) * 0.14;
        const stem = mesh(new THREE.CylinderGeometry(0.018, 0.026, h, 6), reedMat, rx, GROUND_Y + h / 2, rz);
        stem.rotation.z = (i - 1.5) * 0.06;
        groups.habitat.add(stem);
        if (i % 2 === 0) groups.habitat.add(mesh(new THREE.CapsuleGeometry(0.045, 0.22, 4, 8), std(0x6b4426, { roughness: 0.8 }), rx, GROUND_Y + h + 0.1, rz));
      }
    });
    // big tropical leaves & a tree trunk at the back
    const trunk = mesh(new THREE.CylinderGeometry(0.22, 0.32, 3.4, 12), std(0x6d4a2c, { roughness: 0.85 }), -2.4, GROUND_Y + 1.7, -2.2);
    trunk.rotation.z = 0.08;
    groups.habitat.add(trunk);
    const leafMat = std(0x2f7d3e, { roughness: 0.55, side: THREE.DoubleSide });
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      const leaf = mesh(new THREE.SphereGeometry(0.55, 14, 8), leafMat, -2.4 + Math.cos(a) * 0.8, GROUND_Y + 3.35, -2.2 + Math.sin(a) * 0.8);
      leaf.scale.set(1.6, 0.08, 0.55);
      leaf.rotation.y = -a; leaf.rotation.z = -0.35;
      groups.habitat.add(leaf);
    }
    // vines hanging
    [[-1.2, -3.0], [1.6, -3.0]].forEach(([x, z], k) => {
      const pts = [];
      for (let i = 0; i <= 8; i += 1) pts.push(new THREE.Vector3(x + Math.sin(i * 0.9 + k) * 0.12, 5.3 - i * 0.32, z));
      groups.habitat.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.025, 6), std(0x3e7a3a)));
      for (let i = 1; i < 8; i += 2) {
        const lf = mesh(new THREE.SphereGeometry(0.12, 8, 6), leafMat, pts[i].x + 0.1, pts[i].y, pts[i].z);
        lf.scale.set(1.3, 0.2, 0.7); groups.habitat.add(lf);
      }
    });
    // mossy rocks
    [[-1.4, -2.6, 0.45], [2.4, -2.3, 0.5], [0.4, -3.0, 0.35]].forEach(([x, z, s]) => {
      const r = mesh(new THREE.DodecahedronGeometry(s, 0), std(0x6d7a62, { roughness: 0.95, flatShading: true }), x, GROUND_Y + s * 0.4, z);
      r.scale.y = 0.7; groups.habitat.add(r);
      const moss = mesh(new THREE.SphereGeometry(s * 0.8, 12, 8), std(0x5d9a45, { roughness: 0.9 }), x, GROUND_Y + s * 0.7, z);
      moss.scale.y = 0.3; groups.habitat.add(moss);
    });
    // fireflies
    for (let i = 0; i < 14; i += 1) {
      const f = mesh(new THREE.SphereGeometry(0.035, 6, 5), new THREE.MeshBasicMaterial({ color: 0xfff2a0, transparent: true, opacity: 0.9 }), (Math.random() - 0.5) * 5.5, GROUND_Y + 0.6 + Math.random() * 2.4, (Math.random() - 0.5) * 5.5);
      f.userData.seed = Math.random() * 10;
      groups.habitat.add(f);
      habitatAnim.fireflies.push(f);
    }
    // bug snack: a small cluster near the water edge for the tongue
    [[-0.3, 1.1], [-0.55, 1.35], [-0.2, 1.5]].forEach(([x, z]) => {
      const bug = mesh(new THREE.SphereGeometry(0.05, 8, 6), std(0x2b2b30, { roughness: 0.4 }), x, GROUND_Y + 0.06, z);
      bug.scale.set(1.4, 0.7, 1); groups.habitat.add(bug);
    });
  }
  updatePlaque();
  wakeScene();
}

/* ---------- creature ---------- */
const COAT_STYLE = {
  none: { color: 0xd8c3a5, belly: 0xefe3cf, rough: 0.85, fluff: 0, gloss: 0 },
  thin: { color: 0xe2b277, belly: 0xf6e6c8, rough: 0.88, fluff: 0, gloss: 0 },
  thick: { color: 0xf3f1ea, belly: 0xffffff, rough: 0.98, fluff: 1, gloss: 0 },
  oily: { color: 0x6d4c36, belly: 0xa9835f, rough: 0.26, fluff: 0, gloss: 0.9 },
};
const creature = {
  root: null, body: null, head: null, tail: null, eyes: [], lids: [],
  parts: { ears: null, feet: null, extra: null },
  legs: [], design: { ears: null, coat: null, feet: null, extra: null },
  mood: 'idle', moodT: 0, blinkAt: 2.5, blink: 0, mats: null,
};
const CREATURE_POS = new THREE.Vector3(-0.35, GROUND_Y - 0.04, 0.15);

function furMaterial(style) {
  const m = std(style.color, { roughness: style.rough, metalness: 0.0 });
  if (style.gloss) { m.clearcoat = 0; }
  return m;
}

function buildLeg(x, z, front) {
  const leg = new THREE.Group();
  leg.add(mesh(new THREE.CapsuleGeometry(0.13, 0.34, 6, 12), creature.mats.fur, 0, -0.22, 0));
  const foot = new THREE.Group();
  foot.position.set(0, -0.46, 0.04);
  leg.add(foot);
  leg.position.set(x, 0.62, z);
  leg.userData = { foot, front };
  return leg;
}

function buildFeetVariant(kind, style) {
  const g = new THREE.Group();
  const fur = furMaterial(style);
  if (kind === 'pads') {
    const pad = mesh(new THREE.SphereGeometry(0.2, 16, 12), fur, 0, 0.02, 0.04);
    pad.scale.set(1.15, 0.55, 1.35); g.add(pad);
    for (let i = 0; i < 3; i += 1) g.add(mesh(new THREE.SphereGeometry(0.06, 8, 6), furMaterial({ ...style, color: style.belly }), (i - 1) * 0.09, -0.02, 0.24));
    // fringe hairs
    for (let i = 0; i < 7; i += 1) {
      const a = -0.9 + i * 0.3;
      const hr = mesh(new THREE.ConeGeometry(0.018, 0.12, 4), fur, Math.sin(a) * 0.24, 0.0, 0.04 + Math.cos(a) * 0.26);
      hr.rotation.x = Math.PI / 2 + 0.4; hr.rotation.y = a; g.add(hr);
    }
  } else if (kind === 'snow') {
    const paw = mesh(new THREE.SphereGeometry(0.24, 16, 12), fur, 0, 0.02, 0.06);
    paw.scale.set(1.35, 0.5, 1.55); g.add(paw);
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * Math.PI * 2;
      const tuft = mesh(new THREE.SphereGeometry(0.07, 8, 6), fur, Math.cos(a) * 0.3, 0.02, 0.06 + Math.sin(a) * 0.34);
      tuft.scale.y = 0.6; g.add(tuft);
    }
    for (let i = 0; i < 4; i += 1) g.add(mesh(new THREE.SphereGeometry(0.045, 8, 6), std(0x5a4638, { roughness: 0.5 }), (i - 1.5) * 0.08, -0.06, 0.3));
  } else if (kind === 'web') {
    const webMat = std(0xe08a3c, { roughness: 0.45 });
    const web = mesh(new THREE.SphereGeometry(0.24, 18, 10), webMat, 0, 0.0, 0.1);
    web.scale.set(1.25, 0.22, 1.6); g.add(web);
    for (let i = 0; i < 3; i += 1) {
      const toe = mesh(new THREE.CapsuleGeometry(0.03, 0.22, 4, 6), std(0xc9742c, { roughness: 0.5 }), (i - 1) * 0.12, 0.03, 0.2);
      toe.rotation.x = Math.PI / 2; toe.rotation.y = (i - 1) * 0.35; g.add(toe);
    }
  } else {
    const f = mesh(new THREE.SphereGeometry(0.17, 14, 10), fur, 0, 0.0, 0.04);
    f.scale.set(1, 0.6, 1.25); g.add(f);
  }
  return g;
}

function buildEarsVariant(kind, style) {
  const g = new THREE.Group();
  const fur = furMaterial(style);
  const inner = std(kind === 'big' ? 0xf2a7a0 : 0xe9b0a8, { roughness: 0.7 });
  [-1, 1].forEach((side) => {
    const ear = new THREE.Group();
    if (kind === 'big') {
      const outer = mesh(new THREE.SphereGeometry(0.3, 20, 14), fur, 0, 0.5, 0);
      outer.scale.set(0.78, 1.85, 0.26); ear.add(outer);
      const inn = mesh(new THREE.SphereGeometry(0.24, 18, 12), inner, 0, 0.5, 0.05);
      inn.scale.set(0.66, 1.7, 0.18); ear.add(inn);
      // inner ridges
      for (let i = 0; i < 3; i += 1) {
        const ridge = mesh(new THREE.TorusGeometry(0.07 + i * 0.03, 0.008, 4, 12, Math.PI), std(0xd98b86), 0, 0.38 + i * 0.16, 0.09);
        ridge.rotation.z = Math.PI; ear.add(ridge);
      }
      ear.rotation.z = -side * 0.38;
      ear.position.set(side * 0.36, 0.3, -0.02);
    } else if (kind === 'small') {
      const outer = mesh(new THREE.ConeGeometry(0.19, 0.4, 18), fur, 0, 0.18, 0);
      outer.scale.set(1.0, 1.0, 0.5); ear.add(outer);
      const base = mesh(new THREE.SphereGeometry(0.17, 14, 10), fur, 0, 0.02, 0);
      base.scale.set(1.05, 0.6, 0.55); ear.add(base);
      const inn = mesh(new THREE.ConeGeometry(0.11, 0.27, 16), inner, 0, 0.17, 0.05);
      inn.scale.set(1.0, 1.0, 0.3); ear.add(inn);
      ear.rotation.z = -side * 0.25;
      ear.position.set(side * 0.3, 0.34, -0.02);
    } else if (kind === 'hidden') {
      // tucked ear flaps sealed flat, with a tiny valve
      const flap = mesh(new THREE.SphereGeometry(0.13, 14, 10), fur, 0, 0.02, 0);
      flap.scale.set(1.0, 0.55, 0.8); ear.add(flap);
      { const v = mesh(new THREE.TorusGeometry(0.06, 0.018, 6, 14), std(0x4a352a, { roughness: 0.5 }), 0, 0.06, 0.02); v.rotation.x = Math.PI / 2; ear.add(v); }
      ear.position.set(side * 0.36, 0.3, -0.04);
      ear.rotation.z = -side * 0.9;
    } else {
      const nub = mesh(new THREE.SphereGeometry(0.14, 12, 10), std(0xcdb79a, { roughness: 0.8 }), 0, 0.08, 0);
      nub.scale.set(0.9, 0.8, 0.5); ear.add(nub);
      ear.position.set(side * 0.32, 0.32, -0.02);
    }
    g.add(ear);
  });
  return g;
}

function buildExtraVariant(kind, style) {
  const g = new THREE.Group();
  if (kind === 'hump') {
    const hump = mesh(new THREE.SphereGeometry(0.42, 22, 16), furMaterial({ ...style, color: style.color }), 0, 0.2, 0);
    hump.scale.set(0.85, 0.95, 1.05); g.add(hump);
    const top = mesh(new THREE.SphereGeometry(0.2, 14, 10), furMaterial(style), 0, 0.5, 0);
    top.scale.set(0.9, 0.7, 1); g.add(top);
    g.position.set(0, 0.42, -0.12);
  } else if (kind === 'blubber') {
    // a soft fat roll / vest around the belly
    // plump insulated body: a round belly with a lighter front patch
    const bellyFat = mesh(new THREE.SphereGeometry(0.64, 28, 20), furMaterial(style), 0, 0.66, 0.02);
    bellyFat.scale.set(1.04, 0.86, 1.08);
    g.add(bellyFat);
    const patch = mesh(new THREE.SphereGeometry(0.42, 22, 16), furMaterial({ ...style, color: style.belly }), 0, 0.6, 0.36);
    patch.scale.set(0.95, 0.95, 0.62);
    g.add(patch);
  } else if (kind === 'tongue') {
    const tongue = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.01, -0.05, 0.28), new THREE.Vector3(0.03, -0.13, 0.55), new THREE.Vector3(0.06, -0.22, 0.78)]);
    tongue.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.04, 8), std(0xe86a86, { roughness: 0.35 })));
    const tip = mesh(new THREE.SphereGeometry(0.05, 10, 8), std(0xd9567a, { roughness: 0.35 }), 0.06, -0.22, 0.8);
    tip.scale.set(1.3, 0.8, 1.4);
    tongue.add(tip);
    tongue.position.set(0, 1.12, 1.12);
    tongue.rotation.x = -0.55;
    tongue.name = 'tongue';
    g.add(tongue);
  }
  return g;
}

function buildCreature() {
  disposeGroup(groups.creature);
  const root = new THREE.Group();
  creature.root = root;
  const style = COAT_STYLE[creature.design.coat || 'none'];
  creature.mats = { fur: furMaterial(style), belly: furMaterial({ ...style, color: style.belly }) };

  const bodyRig = new THREE.Group();
  root.add(bodyRig);
  creature.bodyRig = bodyRig;

  const blubber = creature.design.extra === 'blubber';
  const body = mesh(new THREE.SphereGeometry(0.62, 32, 24), creature.mats.fur, 0, 0.86, -0.05);
  body.scale.set(blubber ? 1.12 : 0.95, blubber ? 0.98 : 0.86, 1.3);
  bodyRig.add(body);
  creature.body = body;
  const belly = mesh(new THREE.SphereGeometry(0.5, 24, 18), creature.mats.belly, 0, 0.72, 0.2);
  belly.scale.set(0.78, 0.62, 1.0);
  bodyRig.add(belly);
  // chest fluff
  const chest = mesh(new THREE.SphereGeometry(0.36, 18, 14), creature.mats.belly, 0, 1.02, 0.52);
  chest.scale.set(0.9, 0.8, 0.6);
  bodyRig.add(chest);

  // thick coat fluff tufts
  if (style.fluff) {
    for (let i = 0; i < 26; i += 1) {
      const a = (i / 26) * Math.PI * 2;
      const yy = 0.86 + Math.sin(i * 1.7) * 0.32;
      const rr = Math.sqrt(Math.max(0.05, 1 - ((yy - 0.86) / 0.55) ** 2));
      const t = mesh(new THREE.SphereGeometry(0.11, 8, 6), creature.mats.fur, Math.cos(a) * 0.58 * rr, yy, -0.05 + Math.sin(a) * 0.78 * rr);
      bodyRig.add(t);
    }
  }
  // oily coat sheen drops
  if (style.gloss) {
    [[0.3, 1.2, 0.3], [-0.35, 1.1, -0.2], [0.1, 1.32, -0.3]].forEach(([x, y, z]) => {
      bodyRig.add(mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshStandardMaterial({ color: 0xdff4ff, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.75 }), x, y, z));
    });
  }

  // neck + head
  const head = new THREE.Group();
  head.position.set(0, 1.36, 0.62);
  bodyRig.add(head);
  creature.head = head;
  const skull = mesh(new THREE.SphereGeometry(0.46, 32, 24), creature.mats.fur, 0, 0, 0);
  skull.scale.set(1.0, 0.92, 0.96);
  head.add(skull);
  if (style.fluff) {
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      head.add(mesh(new THREE.SphereGeometry(0.1, 8, 6), creature.mats.fur, Math.cos(a) * 0.42, Math.sin(a) * 0.36 - 0.04, -0.12));
    }
    const ruff = mesh(new THREE.TorusGeometry(0.4, 0.12, 10, 28), creature.mats.fur, 0, -0.3, -0.1);
    ruff.rotation.x = Math.PI / 2 + 0.3; head.add(ruff);
  }
  // muzzle
  const muzzle = mesh(new THREE.SphereGeometry(0.22, 18, 14), creature.mats.belly, 0, -0.12, 0.36);
  muzzle.scale.set(0.95, 0.72, 1.05);
  head.add(muzzle);
  const nose = mesh(new THREE.SphereGeometry(0.065, 12, 10), std(0x2d2326, { roughness: 0.3 }), 0, -0.06, 0.58);
  nose.scale.set(1.2, 0.85, 0.9);
  head.add(nose);
  // smile
  const smile = mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 14, Math.PI), std(0x4a3330), 0, -0.17, 0.55);
  smile.rotation.z = Math.PI;
  head.add(smile);
  creature.mouth = smile;
  // cheeks
  [-1, 1].forEach((s) => {
    const ch = mesh(new THREE.SphereGeometry(0.08, 10, 8), std(0xf2a3a0, { roughness: 0.8, transparent: true, opacity: 0.55 }), s * 0.27, -0.12, 0.34);
    ch.scale.set(1, 0.7, 0.4); head.add(ch);
  });
  // eyes with lids
  creature.eyes = []; creature.lids = [];
  [-1, 1].forEach((s) => {
    const eyeG = new THREE.Group();
    eyeG.position.set(s * 0.19, 0.08, 0.37);
    const white = mesh(new THREE.SphereGeometry(0.105, 18, 14), std(0xffffff, { roughness: 0.2 }), 0, 0, 0);
    eyeG.add(white);
    const iris = mesh(new THREE.SphereGeometry(0.07, 16, 12), std(0x6b4423, { roughness: 0.25 }), 0, 0, 0.078);
    iris.scale.z = 0.45; eyeG.add(iris);
    const pupil = mesh(new THREE.SphereGeometry(0.04, 12, 10), std(0x0d0b0c, { roughness: 0.15 }), 0, 0, 0.1);
    pupil.scale.z = 0.5; eyeG.add(pupil);
    eyeG.add(mesh(new THREE.SphereGeometry(0.02, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0.025, 0.03, 0.118));
    const lid = mesh(new THREE.SphereGeometry(0.112, 18, 14, 0, Math.PI * 2, 0, Math.PI / 2), creature.mats.fur, 0, 0, 0);
    lid.rotation.x = -Math.PI / 2 - 0.2;
    eyeG.add(lid);
    head.add(eyeG);
    creature.eyes.push(eyeG); creature.lids.push(lid);
  });
  // whiskers
  [-1, 1].forEach((s) => {
    for (let i = 0; i < 3; i += 1) {
      const w = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.34, 4), std(0xf6f1e6), s * 0.3, -0.12 + (i - 1) * 0.04, 0.44);
      w.rotation.z = Math.PI / 2 + s * (i - 1) * 0.18;
      w.rotation.y = s * 0.3;
      head.add(w);
    }
  });

  // ears
  const ears = buildEarsVariant(creature.design.ears, style);
  head.add(ears);
  creature.parts.ears = ears;

  // legs & feet
  creature.legs = [];
  [[-0.34, 0.42, true], [0.34, 0.42, true], [-0.36, -0.55, false], [0.36, -0.55, false]].forEach(([x, z, front]) => {
    const leg = buildLeg(x, z, front);
    leg.userData.foot.add(buildFeetVariant(creature.design.feet, style));
    bodyRig.add(leg);
    creature.legs.push(leg);
  });

  // tail
  const tail = new THREE.Group();
  tail.position.set(0, 0.92, -0.8);
  const tailCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.05, 0.1, -0.35), new THREE.Vector3(0.18, 0.32, -0.62), new THREE.Vector3(0.3, 0.62, -0.7)]);
  const thick = style.fluff ? 0.2 : 0.13;
  tail.add(new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 20, thick, 12), creature.mats.fur));
  const tipPos = tailCurve.getPoint(1);
  tail.add(mesh(new THREE.SphereGeometry(thick * 1.05, 12, 10), style.fluff ? creature.mats.fur : creature.mats.belly, tipPos.x, tipPos.y, tipPos.z));
  bodyRig.add(tail);
  creature.tail = tail;

  // extra
  const extra = buildExtraVariant(creature.design.extra, style);
  bodyRig.add(extra);
  creature.parts.extra = extra;

  root.position.copy(CREATURE_POS);
  root.rotation.y = 0.35;
  groups.creature.add(root);
  creature.scaleTarget = 1;
}

function popIn(obj) {
  if (!obj || reducedMotion) return;
  obj.scale.setScalar(0.01);
  tween(0.55, (k) => {
    const s = k < 1 ? 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2 : 1; // easeOutBack
    obj.scale.setScalar(Math.max(0.01, s));
  }, () => obj.scale.setScalar(1));
}

function syncCreature(design, changedSlot = null) {
  const prev = creature.design;
  const coatChanged = prev.coat !== design.coat || !creature.root;
  creature.design = { ears: design.ears, coat: design.coat, feet: design.feet, extra: design.extra };
  if (!webglReady) return;
  if (coatChanged || prev.extra !== design.extra && (prev.extra === 'blubber' || design.extra === 'blubber')) {
    buildCreature();
    if (changedSlot && !coatChanged) popIn(creature.parts[changedSlot]);
    else if (changedSlot) popIn(creature.bodyRig);
  } else if (changedSlot) {
    const style = COAT_STYLE[creature.design.coat || 'none'];
    if (changedSlot === 'ears') {
      creature.head.remove(creature.parts.ears); disposeObject(creature.parts.ears);
      creature.parts.ears = buildEarsVariant(design.ears, style);
      creature.head.add(creature.parts.ears); popIn(creature.parts.ears);
    } else if (changedSlot === 'feet') {
      creature.legs.forEach((leg) => {
        const foot = leg.userData.foot;
        [...foot.children].forEach((c) => { foot.remove(c); disposeObject(c); });
        const v = buildFeetVariant(design.feet, style);
        foot.add(v); popIn(v);
      });
    } else if (changedSlot === 'extra') {
      creature.bodyRig.remove(creature.parts.extra); disposeObject(creature.parts.extra);
      creature.parts.extra = buildExtraVariant(design.extra, style);
      creature.bodyRig.add(creature.parts.extra); popIn(creature.parts.extra);
    }
  } else {
    // design changed without known slot (mode switch / restore)
    buildCreature();
  }
  wakeScene();
}

/* ---------- prototype cousin ---------- */
function buildPrototype(kind) {
  disposeGroup(groups.proto);
  if (!kind) return;
  const g = new THREE.Group();
  if (kind === 'platypus') {
    const fur = std(0x6b4a32, { roughness: 0.35 });
    const body = mesh(new THREE.SphereGeometry(0.5, 24, 18), fur, 0, 0.36, 0); body.scale.set(0.9, 0.62, 1.45); g.add(body);
    const bill = mesh(new THREE.SphereGeometry(0.24, 18, 12), std(0x4a4a52, { roughness: 0.4 }), 0, 0.32, 0.78); bill.scale.set(1.2, 0.35, 1.3); g.add(bill);
    [-1, 1].forEach((s) => {
      g.add(mesh(new THREE.SphereGeometry(0.045, 8, 6), std(0x111111), s * 0.18, 0.5, 0.42));
      [[0.45], [-0.4]].forEach(([z]) => { const f = mesh(new THREE.SphereGeometry(0.16, 12, 8), std(0xe08a3c), s * 0.42, 0.08, z); f.scale.set(1.2, 0.25, 1.4); g.add(f); });
    });
    const tail = mesh(new THREE.SphereGeometry(0.3, 16, 10), fur, 0, 0.26, -0.85); tail.scale.set(1.1, 0.3, 1.4); g.add(tail);
  } else {
    const arctic = kind === 'arcticFox';
    const fur = std(arctic ? 0xf6f5f0 : 0xe6c08a, { roughness: arctic ? 0.98 : 0.85 });
    const body = mesh(new THREE.SphereGeometry(0.46, 24, 18), fur, 0, 0.62, -0.05); body.scale.set(0.85, 0.8, 1.3); g.add(body);
    if (arctic) for (let i = 0; i < 16; i += 1) { const a = (i / 16) * Math.PI * 2; g.add(mesh(new THREE.SphereGeometry(0.09, 8, 6), fur, Math.cos(a) * 0.4, 0.62 + Math.sin(i * 1.3) * 0.22, -0.05 + Math.sin(a) * 0.58)); }
    const head = mesh(new THREE.SphereGeometry(0.34, 22, 16), fur, 0, 1.0, 0.5); g.add(head);
    const snout = mesh(new THREE.ConeGeometry(0.13, 0.36, 12), std(arctic ? 0xf6f5f0 : 0xf1d8ae), 0, 0.92, 0.86); snout.rotation.x = Math.PI / 2; g.add(snout);
    g.add(mesh(new THREE.SphereGeometry(0.045, 8, 6), std(0x1a1416), 0, 0.93, 1.04));
    [-1, 1].forEach((s) => {
      const ear = mesh(new THREE.ConeGeometry(arctic ? 0.1 : 0.2, arctic ? 0.26 : 0.72, 12), fur, s * (arctic ? 0.18 : 0.24), arctic ? 1.36 : 1.56, 0.46);
      ear.scale.z = 0.4; ear.rotation.z = -s * 0.3; g.add(ear);
      const inn = mesh(new THREE.ConeGeometry(arctic ? 0.06 : 0.13, arctic ? 0.18 : 0.56, 12), std(0xefb0a8), s * (arctic ? 0.18 : 0.24), arctic ? 1.36 : 1.55, 0.5);
      inn.scale.z = 0.3; inn.rotation.z = -s * 0.3; g.add(inn);
      g.add(mesh(new THREE.SphereGeometry(0.05, 10, 8), std(0x1a1416, { roughness: 0.2 }), s * 0.14, 1.05, 0.78));
      [[0.36], [-0.42]].forEach(([z]) => g.add(mesh(new THREE.CapsuleGeometry(0.08, 0.3, 4, 8), fur, s * 0.22, 0.24, z)));
    });
    const tailCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.6, -0.6), new THREE.Vector3(0.1, 0.5, -1.0), new THREE.Vector3(0.35, 0.7, -1.2)]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 16, arctic ? 0.17 : 0.14, 10), fur));
    g.add(mesh(new THREE.SphereGeometry(arctic ? 0.17 : 0.13, 10, 8), std(0xffffff), 0.35, 0.7, -1.2));
  }
  g.scale.setScalar(0.78);
  g.position.set(1.75, GROUND_Y, 0.9);
  g.rotation.y = -0.9;
  groups.proto.add(g);
  popIn(g);
  const d = T();
  const label = labelSprite(d.prototypes[kind].name, { scale: 0.55 });
  label.position.set(1.75, GROUND_Y + 1.75, 0.9);
  groups.proto.add(label);
}

/* ---------- trial weather & fit markers ---------- */
let weather = null; // { kind, t, dur, parts: [] }
function startWeather(kind, dur = 3.2) {
  disposeGroup(groups.weather);
  weather = { kind, t: 0, dur, parts: [], extras: [] };
  if (kind === 'arctic') {
    const n = isSoftwareGL ? 160 : 320;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 1) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * (TANK_R - 0.3);
      pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = GROUND_Y + Math.random() * 4.4; pos[i * 3 + 2] = Math.sin(a) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.11, transparent: true, opacity: 0.95, depthWrite: false }));
    groups.weather.add(pts);
    weather.snow = pts;
  } else if (kind === 'desert') {
    for (let i = 0; i < 7; i += 1) {
      const ring = mesh(new THREE.TorusGeometry(0.6 + i * 0.38, 0.018, 6, 48), new THREE.MeshBasicMaterial({ color: 0xffb24a, transparent: true, opacity: 0.0, depthWrite: false }), 0, GROUND_Y + 0.05 + i * 0.02, 0);
      ring.rotation.x = Math.PI / 2;
      groups.weather.add(ring);
      weather.parts.push(ring);
    }
    const glow = mesh(new THREE.SphereGeometry(TANK_R - 0.1, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffa23a, transparent: true, opacity: 0.0, side: THREE.BackSide, depthWrite: false }), 0, GROUND_Y, 0);
    groups.weather.add(glow);
    weather.glow = glow;
    // rising heat streaks
    for (let i = 0; i < 10; i += 1) {
      const s = mesh(new THREE.PlaneGeometry(0.06, 0.7), new THREE.MeshBasicMaterial({ color: 0xffd08a, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false }), (Math.random() - 0.5) * 5.5, GROUND_Y + Math.random() * 2, (Math.random() - 0.5) * 5);
      s.userData.seed = Math.random() * 5;
      groups.weather.add(s);
      weather.extras.push(s);
    }
  } else {
    // wetland: ripple rings on the pond + droplets
    for (let i = 0; i < 5; i += 1) {
      const ring = mesh(new THREE.RingGeometry(0.3, 0.36, 40), new THREE.MeshBasicMaterial({ color: 0xd6f6ff, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false }), 1.35, GROUND_Y + 0.07, 1.25);
      ring.rotation.x = -Math.PI / 2;
      groups.weather.add(ring);
      weather.parts.push(ring);
    }
    for (let i = 0; i < 18; i += 1) {
      const d = mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshStandardMaterial({ color: 0xbfeaff, roughness: 0.05, transparent: true, opacity: 0.8 }), (Math.random() - 0.5) * 5, GROUND_Y + 3 + Math.random() * 2, (Math.random() - 0.5) * 5);
      groups.weather.add(d);
      weather.extras.push(d);
    }
  }
  wakeScene();
}
function updateWeather(dt) {
  if (!weather) return false;
  weather.t += dt;
  const k = weather.t / weather.dur;
  const fade = Math.min(1, k * 4) * Math.min(1, (1 - k) * 4 + 0.0);
  if (weather.snow) {
    const arr = weather.snow.geometry.attributes.position.array;
    for (let i = 0; i < arr.length; i += 3) {
      arr[i + 1] -= dt * (1.1 + (i % 5) * 0.12);
      arr[i] += Math.sin(weather.t * 2 + i) * dt * 0.5;
      if (arr[i + 1] < GROUND_Y) arr[i + 1] = GROUND_Y + 4.4;
    }
    weather.snow.geometry.attributes.position.needsUpdate = true;
    weather.snow.material.opacity = 0.95 * fade;
  }
  if (weather.kind === 'desert') {
    weather.parts.forEach((ring, i) => {
      const p = (weather.t * 0.8 + i * 0.14) % 1;
      ring.scale.setScalar(0.6 + p * 0.9);
      ring.material.opacity = 0.55 * (1 - p) * fade;
    });
    if (weather.glow) weather.glow.material.opacity = (0.08 + Math.sin(weather.t * 6) * 0.03) * fade;
    weather.extras.forEach((s) => {
      s.position.y += dt * 0.7;
      s.position.x += Math.sin(weather.t * 5 + s.userData.seed) * dt * 0.15;
      if (s.position.y > GROUND_Y + 3) s.position.y = GROUND_Y + 0.1;
      s.material.opacity = 0.45 * fade;
      s.lookAt(camera.position);
    });
  }
  if (weather.kind === 'wetland') {
    weather.parts.forEach((ring, i) => {
      const p = (weather.t * 0.6 + i * 0.2) % 1;
      ring.scale.setScalar(0.5 + p * 4.2);
      ring.material.opacity = 0.7 * (1 - p) * fade;
    });
    weather.extras.forEach((d) => {
      d.position.y -= dt * 2.2;
      if (d.position.y < GROUND_Y + 0.05) d.position.y = GROUND_Y + 4.2;
      d.material.opacity = 0.8 * fade;
    });
  }
  if (k >= 1) { disposeGroup(groups.weather); weather = null; return false; }
  return true;
}

let markers = [];
function clearMarkers() {
  markers.forEach((m) => { groups.labels.remove(m); disposeObject(m); });
  markers = [];
}
function markSprite(ok) {
  const tex = makeCanvasTexture((ctx, w, h) => {
    ctx.beginPath(); ctx.arc(w / 2, h / 2, w / 2 - 6, 0, Math.PI * 2);
    ctx.fillStyle = ok ? '#2e9d62' : '#d24a4a'; ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '800 78px -apple-system, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(ok ? '✓' : '✗', w / 2, h / 2 + 4);
  }, 128, 128);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  s.scale.set(0.34, 0.34, 1);
  s.renderOrder = 31;
  return s;
}
const MARK_OFFSET = {
  ears: new THREE.Vector3(1.15, 1.25, 0.35),
  coat: new THREE.Vector3(-1.2, 0.25, 0.45),
  feet: new THREE.Vector3(1.15, -0.75, 0.7),
  extra: new THREE.Vector3(-1.05, 1.05, -0.45),
};
function showMarkers(result) {
  clearMarkers();
  if (!result || result.error || !creature.root) return;
  SLOTS.forEach((slot) => {
    const ok = result.fits.includes(slot);
    const s = markSprite(ok);
    s.userData.slot = slot;
    groups.labels.add(s);
    markers.push(s);
  });
  updateMarkerPositions();
}
function updateMarkerPositions() {
  if (!markers.length || !creature.root) return;
  const base = creature.root.position;
  markers.forEach((m) => {
    const o = MARK_OFFSET[m.userData.slot];
    const local = o.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), creature.root.rotation.y);
    m.position.set(base.x + local.x, base.y + 0.86 + local.y, base.z + local.z);
  });
}

function burst(pos, colors, count = 46) {
  if (reducedMotion || !webglReady) return;
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const geo = i % 3 === 0 ? new THREE.BoxGeometry(0.08, 0.12, 0.02) : new THREE.SphereGeometry(0.05, 6, 5);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: colors[i % colors.length] }));
    m.position.copy(pos);
    groups.fx.add(m);
    parts.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 3, 2 + Math.random() * 2.5, (Math.random() - 0.5) * 3), r: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6) });
  }
  let life = 0;
  anims.push({ update(dt) {
    life += dt;
    parts.forEach((p) => { p.v.y -= 5 * dt; p.m.position.addScaledVector(p.v, dt); p.m.rotation.x += p.r.x * dt; p.m.rotation.y += p.r.y * dt; });
    if (life > 1.8) { parts.forEach((p) => { groups.fx.remove(p.m); p.m.geometry.dispose(); p.m.material.dispose(); }); return false; }
    return true;
  } });
  wakeScene();
}

/* ---------- animation helpers ---------- */
function tween(duration, fn, done) {
  let t = 0;
  anims.push({ update(dt) { t += dt; const k = Math.min(1, t / duration); fn(k); if (k >= 1) { done?.(); return false; } return true; } });
  wakeScene();
}

/* ---------- camera ---------- */
const camAnim = { active: false, pos: new THREE.Vector3(), look: new THREE.Vector3() };
let camPreset = 'hero';
function presetPose(name) {
  const narrow = window.innerWidth < 960;
  const portrait = window.innerHeight > window.innerWidth * 1.2;
  if (narrow) {
    if (name === 'close') return { pos: [1.3, 2.9, 6.4], look: [0, 2.0, 0.1] };
    if (name === 'tank') return { pos: [0.3, 4.6, 11.5], look: [0, 2.2, 0] };
    if (name === 'top') return { pos: [0.1, 13.5, 3.6], look: [0, 0.8, 0] };
    if (portrait) return { pos: [0.6, 5.4, 14.6], look: [0, 2.3, 0] };
    return { pos: [0.6, 4.8, 12.8], look: [0, 2.1, 0] };
  }
  const shift = 1.0; // leave room for side panel
  if (name === 'close') return { pos: [1.5 - shift * 0.5, 2.7, 6.0], look: [-0.35 - shift, 1.95, 0.15] };
  if (name === 'tank') return { pos: [0.7 - shift, 4.9, 12.6], look: [-shift, 2.3, 0] };
  if (name === 'top') return { pos: [-shift, 12.5, 3.4], look: [-shift, 0.8, 0] };
  return { pos: [1.4 - shift, 5.9, 15.2], look: [-shift, 2.25, 0] };
}
function setCameraPreset(name, instant = false) {
  camPreset = name;
  els.camPresets.querySelectorAll('.cam-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.cam === name));
  if (!webglReady) return;
  const { pos, look } = presetPose(name);
  if (instant || isSoftwareGL || reducedMotion) {
    camera.position.set(...pos); controls.target.set(...look); controls.update(); camAnim.active = false;
  } else {
    camAnim.pos.set(...pos); camAnim.look.set(...look); camAnim.active = true;
  }
  wakeScene();
}
function handleResize() {
  if (!webglReady) return;
  const narrow = window.innerWidth < 960;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.fov = narrow ? 58 : 40;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  setCameraPreset(camPreset, true);
  wakeScene();
}
function wakeScene() {
  if (!webglReady || document.hidden || rafId !== null) return;
  lastFrameTime = performance.now();
  rafId = requestAnimationFrame(renderLoop);
}

function updateCreatureIdle(dt) {
  if (!creature.root) return;
  const t = sceneClock;
  const rig = creature.bodyRig;
  const breathe = reducedMotion ? 0 : Math.sin(t * 2.1) * 0.018;
  rig.scale.set(1 + breathe * 0.6, 1 + breathe, 1 + breathe * 0.6);
  let bob = 0;
  if (creature.mood === 'happy') {
    creature.moodT += dt;
    bob = Math.abs(Math.sin(creature.moodT * 7)) * 0.22 * Math.max(0, 1 - creature.moodT / 2.2);
    if (creature.moodT > 2.2) creature.mood = 'idle';
  } else if (creature.mood === 'sad') {
    creature.moodT += dt;
    if (creature.moodT > 3) creature.mood = 'idle';
  }
  rig.position.y = bob;
  const sad = creature.mood === 'sad';
  creature.head.rotation.x += ((sad ? 0.35 : 0) + (reducedMotion ? 0 : Math.sin(t * 0.9) * 0.04) - creature.head.rotation.x) * Math.min(1, dt * 5);
  creature.head.rotation.y = reducedMotion ? 0 : Math.sin(t * 0.6) * 0.12;
  // blink
  creature.blinkAt -= dt;
  if (creature.blinkAt <= 0) { creature.blink = 0.18; creature.blinkAt = 2.4 + Math.random() * 3; }
  let lidOpen = 1;
  if (creature.blink > 0) { creature.blink -= dt; lidOpen = Math.abs(creature.blink / 0.09 - 1); }
  if (sad) lidOpen = Math.min(lidOpen, 0.45);
  creature.lids.forEach((lid) => { lid.rotation.x = -Math.PI / 2 - 0.2 + (1 - lidOpen) * 1.9; });
  // tail wag / legs
  if (creature.tail) creature.tail.rotation.y = reducedMotion ? 0 : Math.sin(t * (creature.mood === 'happy' ? 9 : 2.4)) * (creature.mood === 'happy' ? 0.45 : 0.22);
  const wet = habitatKey === 'wetland';
  creature.legs.forEach((leg, i) => {
    if (state.running && !reducedMotion) leg.rotation.x = Math.sin(t * 8 + i * 1.6) * 0.25;
    else if (wet && !reducedMotion && leg.userData.front === false) leg.rotation.x = Math.sin(t * 3 + i) * 0.08;
    else leg.rotation.x += (0 - leg.rotation.x) * Math.min(1, dt * 6);
  });
  if (creature.parts.ears && !reducedMotion) creature.parts.ears.rotation.z = Math.sin(t * 1.7) * 0.03;
}

function renderLoop(now) {
  rafId = null;
  if (!webglReady || document.hidden) return;
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
  lastFrameTime = now;
  sceneClock += dt;
  let moving = false;
  for (let i = anims.length - 1; i >= 0; i -= 1) {
    if (!anims[i].update(dt)) anims.splice(i, 1); else moving = true;
  }
  updateCreatureIdle(dt);
  if (!reducedMotion) moving = true; // gentle idle life while visible
  if (updateWeather(dt)) moving = true;
  if (habitatAnim.fireflies.length && !reducedMotion) {
    habitatAnim.fireflies.forEach((f) => {
      const s = f.userData.seed;
      f.position.y += Math.sin(sceneClock * 1.3 + s) * dt * 0.15;
      f.position.x += Math.cos(sceneClock * 0.7 + s) * dt * 0.12;
      f.material.opacity = 0.5 + Math.sin(sceneClock * 3 + s) * 0.45;
    });
  }
  if (habitatAnim.sun && !reducedMotion) habitatAnim.sun.material.emissiveIntensity = 1.3 + Math.sin(sceneClock * 1.5) * 0.2;
  if (camAnim.active) {
    const k = Math.min(1, dt * 4.5);
    camera.position.lerp(camAnim.pos, k);
    controls.target.lerp(camAnim.look, k);
    if (camera.position.distanceTo(camAnim.pos) < 0.02 && controls.target.distanceTo(camAnim.look) < 0.02) {
      camera.position.copy(camAnim.pos); controls.target.copy(camAnim.look); camAnim.active = false;
    } else moving = true;
  }
  const px = camera.position.x, py = camera.position.y, pz = camera.position.z;
  const tx = controls.target.x, ty = controls.target.y;
  controls.update();
  if ((camera.position.x - px) ** 2 + (camera.position.y - py) ** 2 + (camera.position.z - pz) ** 2 > 1e-8 || Math.abs(controls.target.x - tx) + Math.abs(controls.target.y - ty) > 1e-4) moving = true;
  updateMarkerPositions();
  renderer.render(scene, camera);
  if (moving) rafId = requestAnimationFrame(renderLoop);
}

/* ================= UI ================= */
const starsText = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
function setStatus(text, kind = '') {
  statusText = text;
  els.status.textContent = text;
  els.status.classList.toggle('is-good', kind === 'good');
  els.status.classList.toggle('is-warn', kind === 'warn');
}
function campCopy() { return T().camps[state.shop.camp]; }
function runState() {
  if (state.running) return 'run';
  const result = currentResult();
  if (!result || result.error) return 'idle';
  return result.survived ? 'win' : 'fail';
}
function lampText() {
  const d = T();
  const kind = runState();
  if (kind === 'run') return d.liveRun;
  if (kind === 'win') return d.liveWin;
  if (kind === 'fail') return d.liveFail;
  return d.liveIdle;
}
function failSay(result) {
  const say = T().say;
  if (result.failSlot === 'ears') return say.failEars;
  if (result.failSlot === 'coat') return say.failCoat;
  if (result.failSlot === 'feet') return say.failFeet;
  return say.failExtra;
}
function filledCount() { return SLOTS.filter((s) => state.shop.design[s]).length; }

function applyStaticText() {
  const d = T();
  document.title = d.doc;
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  $$('[data-t]').forEach((el) => { const v = d[el.dataset.t]; if (typeof v === 'string') el.textContent = v; });
  els.langBtn.textContent = lang === 'zh' ? 'EN' : '中';
  els.langBtn.setAttribute('aria-label', lang === 'zh' ? 'Switch to English' : '切换到中文');
  els.themeBtn.textContent = theme === 'light' ? '🌙' : '☀️';
  els.themeBtn.setAttribute('aria-label', d.themeLabel);
  els.soundBtn.textContent = soundOn ? '🔊' : '🔇';
  els.soundBtn.setAttribute('aria-pressed', String(!soundOn));
  els.soundBtn.setAttribute('aria-label', soundOn ? d.soundOff : d.soundOn);
  els.demoBtn.querySelector('span').textContent = demo.active ? d.demoExit : d.demoStart;
  els.demoBtn.classList.toggle('is-active', demo.active);
  els.campNav.setAttribute('aria-label', d.campNav);
}

function renderNav() {
  const d = T();
  els.campNav.innerHTML = '';
  d.camps.forEach((camp, index) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'shift-btn';
    btn.dataset.camp = String(index);
    const stars = campStars(state.shop, index);
    const locked = index > state.shop.unlocked;
    btn.innerHTML = '<span>' + HABITAT_ICON[HABITATS[index]] + ' ' + camp.short + (locked ? ' 🔒' : '') + '</span><small>' + (stars ? starsText(stars) : '') + '</small>';
    btn.disabled = locked;
    if (index === state.shop.camp) { btn.classList.add('is-active'); btn.setAttribute('aria-current', 'true'); }
    if (locked) btn.title = d.lockedCamp;
    btn.addEventListener('click', () => goCamp(index));
    els.campNav.append(btn);
  });
  els.campProgress.textContent = state.shop.completed.length + '/3';
}

function renderHabitatNav() {
  const d = T();
  els.habitatNav.innerHTML = '';
  HABITATS.forEach((h) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'shift-btn' + (h === state.freeHabitat ? ' is-active' : '');
    btn.dataset.habitat = h;
    btn.innerHTML = '<span>' + HABITAT_ICON[h] + ' ' + d.habitats[h] + '</span><small></small>';
    btn.addEventListener('click', () => pickHabitat(h));
    els.habitatNav.append(btn);
  });
}

function renderSlots() {
  const d = T();
  els.slotNav.innerHTML = '';
  SLOTS.forEach((slot) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'slot';
    btn.dataset.slot = slot;
    btn.textContent = d.slots[slot];
    if (slot === state.slot) btn.setAttribute('aria-current', 'true');
    if (state.shop.design[slot]) btn.dataset.filled = 'true';
    btn.addEventListener('click', () => {
      state.slot = slot;
      playSound('tap');
      renderUI();
      persist();
    });
    els.slotNav.append(btn);
  });
}

function renderParts() {
  const d = T();
  const result = currentResult();
  const showMarks = Boolean(result && !result.error && !state.running);
  els.partGrid.innerHTML = '';
  Object.keys(PART_META[state.slot]).forEach((part) => {
    const copy = d.parts[state.slot][part];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'part';
    btn.dataset.part = part;
    const selected = state.shop.design[state.slot] === part;
    btn.setAttribute('aria-pressed', String(selected));
    let mark = '';
    if (selected && showMarks) {
      const ok = result.fits.includes(state.slot);
      mark = '<span class="part__mark' + (ok ? '' : ' is-miss') + '">' + (ok ? '✓' : '✗') + '</span>';
    }
    btn.innerHTML = '<span class="part__icon" aria-hidden="true">' + PART_META[state.slot][part] + '</span><span class="part__copy"><strong>' + copy.name + '</strong><small>' + copy.hint + '</small></span>' + mark;
    btn.addEventListener('click', () => pickPart(part));
    els.partGrid.append(btn);
  });
  els.partsCount.textContent = filledCount() + '/4';
}

function renderCompare() {
  const d = T();
  const rows = compareDesign(state.shop.design);
  els.compareList.innerHTML = '';
  rows.forEach((row) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'compare-row' + (row.habitat === state.freeHabitat ? ' is-active' : '') + (row.complete ? (row.survived ? ' is-live' : ' is-dead') : '');
    btn.dataset.habitat = row.habitat;
    const detail = row.complete ? d.compareRow(row.score) + ' · ' + (row.survived ? d.survives : d.fails) : d.compareIncomplete;
    btn.innerHTML = '<span>' + HABITAT_ICON[row.habitat] + '</span><span><b>' + d.habitats[row.habitat] + '</b><small>' + detail + '</small></span><span class="stars">' + (row.complete ? starsText(row.stars) : '☆☆☆') + '</span>';
    btn.addEventListener('click', () => pickHabitat(row.habitat));
    els.compareList.append(btn);
  });
  const best = bestHabitats(state.shop.design);
  els.compareBest.textContent = best.length ? d.compareBest(best.map((h) => d.habitats[h]).join(lang === 'zh' ? '、' : ', ')) : '';
}

function renderHall() {
  const d = T();
  els.hallList.innerHTML = '';
  HABITATS.forEach((h, i) => {
    const entry = state.shop.hall.find((e) => e.habitat === h);
    const row = document.createElement('div');
    row.className = 'hall-item' + (entry ? '' : ' is-empty');
    const name = entry ? d.prototypes[entry.prototype].name : d.hallEmpty;
    row.innerHTML = '<span>' + HABITAT_ICON[h] + '</span><span>' + d.habitats[h] + ' · ' + name + '</span><span class="stars">' + (entry ? starsText(entry.perfect ? 3 : 2) : '☆☆☆') + '</span>';
    els.hallList.append(row);
    void i;
  });
  els.hallCount.textContent = state.shop.hall.length + '/3';
}

function renderFame() {
  const d = T();
  const result = state.mode === 'camp' ? state.shop.lastRun : state.freeRun;
  const show = Boolean(result?.survived && !state.running && state.mode !== 'compare' && result.prototype !== null || (state.mode === 'free' && result?.survived && !state.running));
  els.fameCard.hidden = !show;
  if (!show) return;
  const proto = result.prototype || PROTOTYPES[result.habitat];
  const copy = d.prototypes[proto];
  els.fameKicker.textContent = d.fameKicker;
  els.fameTitle.textContent = copy.name;
  els.fameText.textContent = copy.text;
  els.fameStars.textContent = starsText(starsFor(result.score));
}

function renderUI() {
  const d = T();
  applyStaticText();
  const habitat = currentHabitat();
  const copy = campCopy();
  if (state.mode === 'camp') {
    els.missionLabel.textContent = copy.kicker;
    els.missionTitle.textContent = copy.title;
  } else if (state.mode === 'free') {
    els.missionLabel.textContent = d.freeLabel;
    els.missionTitle.textContent = d.freeTitle;
  } else {
    els.missionLabel.textContent = d.compareLabel;
    els.missionTitle.textContent = d.compareModeTitle;
  }
  els.hudHabitat.textContent = HABITAT_ICON[habitat] + ' ' + d.habitats[habitat];
  els.hudParts.textContent = filledCount() + ' / 4';
  els.hourValue.textContent = String(state.hour);
  els.liveLamp.dataset.state = runState();
  els.liveText.textContent = lampText();
  els.lessonText.hidden = !state.showLesson;
  els.lessonText.textContent = state.mode === 'camp' ? copy.hint : d.lesson;
  els.campCard.hidden = state.mode !== 'camp';
  els.habitatCard.hidden = state.mode === 'camp';
  els.compareCard.hidden = state.mode !== 'compare';
  els.releaseBtn.disabled = state.running;
  els.releaseBtn.textContent = state.mode === 'camp' ? d.release : d.releaseFree;
  els.modeStrip.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('is-active', b.dataset.mode === state.mode));
  els.completeModal.hidden = !(state.mode === 'camp' && state.shop.finished && !state.modalDismissed && !demo.active);
  const totalStars = HABITATS.reduce((s, h, i) => s + campStars(state.shop, i), 0);
  els.winStars.textContent = starsText(Math.min(3, Math.round(totalStars / 3)));
  renderNav();
  renderHabitatNav();
  renderSlots();
  renderParts();
  renderCompare();
  renderHall();
  renderFame();
}

function refreshScene(changedSlot = null) {
  if (!webglReady) return;
  buildHabitat(currentHabitat());
  syncCreature(state.shop.design, changedSlot);
  const result = currentResult();
  if (result && !result.error && !state.running) {
    showMarkers(result);
    const proto = result.survived ? (result.prototype || PROTOTYPES[result.habitat]) : null;
    buildPrototype(state.mode === 'compare' ? null : proto);
  } else {
    clearMarkers();
    buildPrototype(null);
  }
  updatePlaque();
  wakeScene();
}

/* ================= Actions ================= */
function clearRunTimers() {
  window.clearInterval(hourTimer);
  window.clearTimeout(runTimer);
}
function stopRun() {
  clearRunTimers();
  state.running = false;
}

function pickPart(part) {
  if (state.running || demo.active) return;
  const next = choosePart(state.shop, state.slot, part);
  if (next.error) return;
  state.shop = next;
  state.freeRun = null;
  state.hour = 0;
  playSound('pop');
  window.cool?.track?.('fit-part');
  setStatus(T().say.picked(T().parts[state.slot][part].name));
  // advance to next empty slot for a smooth flow
  const idx = SLOTS.indexOf(state.slot);
  for (let k = 1; k <= SLOTS.length; k += 1) {
    const s = SLOTS[(idx + k) % SLOTS.length];
    if (!state.shop.design[s]) { state.slot = s; break; }
  }
  persist();
  renderUI();
  refreshScene(state.shop.design && arguments[1] ? null : part);
}

function goCamp(index) {
  if (state.running || demo.active) return;
  const next = selectCamp(state.shop, index);
  if (next.error === 'locked') {
    playSound('bad');
    setStatus(T().say.locked, 'warn');
    return;
  }
  state.shop = next;
  state.hour = 0;
  state.modalDismissed = true;
  playSound('tap');
  setStatus(campCopy().ready);
  persist();
  renderUI();
  refreshScene();
}

function pickHabitat(h) {
  if (state.running || demo.active) return;
  if (!HABITATS.includes(h)) return;
  state.freeHabitat = h;
  state.hour = 0;
  if (state.mode === 'free') state.freeRun = null;
  playSound('tap');
  persist();
  renderUI();
  refreshScene();
  if (state.mode === 'compare' && state.freeRun) { /* keep */ }
}

function setMode(mode) {
  if (state.running || demo.active) return;
  if (!MODES.includes(mode)) return;
  state.mode = mode;
  state.hour = 0;
  state.showLesson = false;
  if (mode === 'camp') setStatus(campCopy().ready);
  else if (mode === 'free') setStatus(T().freeReady);
  else setStatus(T().compareReady);
  if (mode === 'compare') {
    // show markers for the habitat currently viewed
    state.freeRun = isDesignComplete(state.shop.design) ? evaluate(state.freeHabitat, state.shop.design) : null;
  } else if (mode === 'free') {
    state.freeRun = null;
  }
  playSound('tap');
  persist();
  renderUI();
  refreshScene();
  setCameraPreset('hero');
}

function finishIfNeeded() {
  if (!state.shop.finished) return;
  playSound('win');
  try { window.cool?.complete?.(); } catch { /* ignore */ }
  window.cool?.track?.('hall-complete');
}

function settleRun() {
  state.running = false;
  state.hour = 48;
  const d = T();
  const result = state.mode === 'camp' ? state.shop.lastRun : state.freeRun;
  if (!result || result.error) {
    setStatus(d.say.incomplete, 'warn');
    playSound('bad');
    renderUI();
    return;
  }
  creature.mood = result.survived ? 'happy' : 'sad';
  creature.moodT = 0;
  if (result.survived) {
    playSound(result.perfect ? 'win' : 'good');
    if (webglReady && creature.root) burst(creature.root.position.clone().add(new THREE.Vector3(0, 2.2, 0)), [0xffd36a, 0x7fe0a8, 0xffffff, 0xf7a6c9]);
    if (state.mode === 'camp') {
      window.cool?.stage?.(habitatOf(state.shop.camp));
      if (state.shop.finished) {
        state.modalDismissed = false;
        setStatus(d.say.perfect, 'good');
        finishIfNeeded();
      } else {
        setStatus((result.perfect ? d.say.perfect : d.say.survived) + ' ' + campCopy().done, 'good');
      }
    } else {
      setStatus(d.say.freeSurvived(d.habitats[result.habitat], result.score), 'good');
    }
  } else {
    playSound('bad');
    if (state.mode === 'camp') setStatus(failSay(result), 'warn');
    else setStatus(d.say.freeFailed(d.habitats[result.habitat], result.score), 'warn');
  }
  persist();
  renderUI();
  refreshScene();
}

function startRelease() {
  if (state.running || demo.active) return;
  const habitat = currentHabitat();
  if (!isDesignComplete(state.shop.design)) {
    playSound('bad');
    setStatus(T().say.incomplete, 'warn');
    return;
  }
  if (state.mode === 'camp') {
    state.shop = release(state.shop);
  } else {
    state.freeRun = evaluate(habitat, state.shop.design);
  }
  state.running = true;
  state.hour = 0;
  state.modalDismissed = true;
  playSound('run');
  window.cool?.track?.('release');
  setStatus(T().say.running);
  renderUI();
  refreshScene();
  startWeather(habitat, 3.0);
  clearRunTimers();
  hourTimer = window.setInterval(() => {
    state.hour = Math.min(48, state.hour + 4);
    els.hourValue.textContent = String(state.hour);
    if (state.hour >= 48) window.clearInterval(hourTimer);
  }, 200);
  runTimer = window.setTimeout(settleRun, 2500);
}

function restart() {
  if (demo.active) { stopDemo(); return; }
  stopRun();
  state.shop = resetWorkshop();
  state.slot = 'ears';
  state.freeRun = null;
  state.hour = 0;
  state.showLesson = false;
  state.modalDismissed = false;
  creature.mood = 'idle';
  playSound('tap');
  setStatus(state.mode === 'camp' ? campCopy().ready : state.mode === 'free' ? T().freeReady : T().compareReady);
  persist();
  renderUI();
  refreshScene();
}

/* ================= Guided demo ================= */
function clearDemoTimers() {
  if (demo.timerId) { clearTimeout(demo.timerId); demo.timerId = null; }
}
function renderDemoCard() {
  const d = T();
  const s = d.demoSteps[demo.step];
  els.demoBadge.textContent = (demo.step + 1) + ' / ' + d.demoSteps.length;
  els.demoTitle.textContent = s.title;
  els.demoWhat.textContent = s.what;
  els.demoHow.textContent = s.how;
  els.demoProgress.querySelectorAll('.demo-seg').forEach((seg, i) => {
    seg.classList.toggle('is-done', i < demo.step);
    seg.classList.toggle('is-active', i === demo.step);
  });
  els.demoPrevBtn.disabled = demo.step === 0;
  els.demoNextBtn.innerHTML = demo.step === d.demoSteps.length - 1 ? '<span>' + d.demoFinish + '</span> ✓' : '<span>' + d.demoNext + '</span> →';
}
const demoCam = ['hero', 'close', 'tank', 'tank', 'hero'];
const DESERT_KIT = { ears: 'big', coat: 'thin', feet: 'pads', extra: 'hump' };
function dressed(parts) {
  let shop = createWorkshop();
  for (const [slot, part] of Object.entries(parts)) shop = choosePart(shop, slot, part);
  return shop;
}
function applyDemoStep(i) {
  clearDemoTimers();
  stopRun();
  demo.step = i;
  state.hour = 0;
  state.showLesson = false;
  state.modalDismissed = true;
  state.freeRun = null;
  creature.mood = 'idle';
  let weatherKind = null;
  if (i === 0) {
    state.mode = 'camp';
    state.shop = createWorkshop();
    state.slot = 'ears';
    setStatus(campCopy().ready);
  } else if (i === 1) {
    state.mode = 'camp';
    state.shop = dressed({ ears: 'big', coat: 'thin', feet: 'pads' });
    state.slot = 'extra';
    setStatus(T().say.picked(T().parts.coat.thin.name));
  } else if (i === 2) {
    state.mode = 'camp';
    let shop = dressed(DESERT_KIT);
    shop = release(shop);
    state.shop = shop;
    state.hour = 48;
    creature.mood = 'happy'; creature.moodT = 0;
    setStatus(T().say.perfect + ' ' + campCopy().done, 'good');
    weatherKind = 'desert';
  } else if (i === 3) {
    state.mode = 'camp';
    let shop = dressed(DESERT_KIT);
    shop = release(shop);
    shop = selectCamp(shop, 1);
    shop.design = { ...DESERT_KIT };
    shop = release(shop);
    state.shop = shop;
    state.hour = 48;
    creature.mood = 'sad'; creature.moodT = 0;
    setStatus(failSay(shop.lastRun), 'warn');
    weatherKind = 'arctic';
  } else {
    state.mode = 'compare';
    state.freeHabitat = 'wetland';
    state.shop = dressed({ ears: 'hidden', coat: 'oily', feet: 'web', extra: 'hump' });
    state.shop.unlocked = 2;
    state.freeRun = evaluate('wetland', state.shop.design);
    setStatus(T().compareReady);
  }
  renderUI();
  refreshScene();
  if (weatherKind) startWeather(weatherKind, 6);
  else { disposeGroup(groups.weather); weather = null; }
  setCameraPreset(demoCam[i]);
  renderDemoCard();
  if (demo.autoAdvance) {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (!demo.active || !demo.autoAdvance || demo.step !== i) return;
        demo.timerId = setTimeout(() => {
          if (!demo.active || !demo.autoAdvance) return;
          if (demo.step < 4) applyDemoStep(demo.step + 1); else stopDemo();
        }, 9000);
      });
    });
  }
}
function startDemo() {
  if (demo.active) { stopDemo(); return; }
  stopRun();
  demo.saved = {
    shop: structuredClone(state.shop), slot: state.slot, mode: state.mode, freeHabitat: state.freeHabitat,
    freeRun: state.freeRun ? structuredClone(state.freeRun) : null, hour: state.hour, showLesson: state.showLesson,
    status: statusText, statusGood: els.status.classList.contains('is-good'), statusWarn: els.status.classList.contains('is-warn'),
    modalDismissed: state.modalDismissed,
    camPos: webglReady ? camera.position.toArray() : null, camLook: webglReady ? controls.target.toArray() : null, camPreset,
  };
  demo.active = true;
  demo.autoAdvance = true;
  document.body.classList.add('demo-on');
  els.sidePanel.classList.remove('is-open');
  els.panelToggleBtn.setAttribute('aria-expanded', 'false');
  els.demoCard.hidden = false;
  els.camHint.hidden = true;
  els.camPresets.style.visibility = 'hidden';
  applyDemoStep(0);
}
function stopDemo() {
  clearDemoTimers();
  demo.active = false;
  document.body.classList.remove('demo-on');
  els.demoCard.hidden = true;
  els.camHint.hidden = false;
  els.camPresets.style.visibility = '';
  disposeGroup(groups.weather); weather = null;
  creature.mood = 'idle';
  if (demo.saved) {
    const s = demo.saved;
    state.shop = s.shop; state.slot = s.slot; state.mode = s.mode; state.freeHabitat = s.freeHabitat;
    state.freeRun = s.freeRun; state.hour = s.hour; state.showLesson = s.showLesson; state.modalDismissed = s.modalDismissed;
    setStatus(s.status, s.statusGood ? 'good' : s.statusWarn ? 'warn' : '');
    if (webglReady && s.camPos) {
      camera.position.set(...s.camPos);
      controls.target.set(...s.camLook);
      controls.update();
      camPreset = s.camPreset;
      els.camPresets.querySelectorAll('.cam-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.cam === camPreset));
    }
    demo.saved = null;
  }
  renderUI();
  refreshScene();
  wakeScene();
}

/* ================= Events ================= */
function bindEvents() {
  els.demoBtn.addEventListener('click', startDemo);
  els.demoCloseBtn.addEventListener('click', stopDemo);
  els.demoPrevBtn.addEventListener('click', () => { demo.autoAdvance = false; if (demo.step > 0) applyDemoStep(demo.step - 1); });
  els.demoNextBtn.addEventListener('click', () => { demo.autoAdvance = false; if (demo.step < 4) applyDemoStep(demo.step + 1); else stopDemo(); });
  els.panelToggleBtn.addEventListener('click', () => {
    const open = els.sidePanel.classList.toggle('is-open');
    els.panelToggleBtn.setAttribute('aria-expanded', String(open));
  });
  els.panelCloseBtn.addEventListener('click', () => { els.sidePanel.classList.remove('is-open'); els.panelToggleBtn.setAttribute('aria-expanded', 'false'); });
  els.soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    try { localStorage.setItem(MUTE_KEY, soundOn ? '0' : '1'); } catch { /* ignore */ }
    renderUI();
    if (soundOn) tone(523, 0.1);
  });
  els.themeBtn.addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    window.cool?.preferences?.setTheme?.(theme);
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('kidslab.theme', theme); } catch { /* ignore */ }
    applyTheme3D();
    habitatKey = '';
    renderUI();
    refreshScene();
  });
  els.langBtn.addEventListener('click', () => {
    lang = lang === 'zh' ? 'en' : 'zh';
    window.cool?.preferences?.setLang?.(lang);
    try { localStorage.setItem('kidslab.lang', lang); } catch { /* ignore */ }
    setStatus(state.mode === 'camp' ? campCopy().ready : state.mode === 'free' ? T().freeReady : T().compareReady);
    renderUI();
    refreshScene();
    if (demo.active) renderDemoCard();
  });
  els.modeStrip.addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); });
  els.releaseBtn.addEventListener('click', startRelease);
  els.hintBtn.addEventListener('click', () => {
    if (demo.active) return;
    state.showLesson = true;
    playSound('tap');
    if (state.mode === 'camp') setStatus(campCopy().hint);
    persist();
    renderUI();
  });
  els.restartBtn.addEventListener('click', restart);
  els.resetBtn.addEventListener('click', restart);
  els.playAgainBtn.addEventListener('click', restart);
  els.modalCloseBtn.addEventListener('click', () => { state.modalDismissed = true; renderUI(); });
  els.camPresets.addEventListener('click', (e) => { const b = e.target.closest('[data-cam]'); if (b) setCameraPreset(b.dataset.cam); });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (demo.active) stopDemo(); else if (!els.completeModal.hidden) { state.modalDismissed = true; renderUI(); } return; }
    if (demo.active) return;
    if (e.key === 'Enter' && document.activeElement === document.body) startRelease();
  });
}

/* ================= Boot ================= */
document.documentElement.dataset.theme = theme;
initThree();
if (state.mode === 'compare' && isDesignComplete(state.shop.design)) state.freeRun = evaluate(state.freeHabitat, state.shop.design);
if (state.shop.lastRun && state.shop.lastRun.survived === false && state.mode === 'camp') { /* keep */ }
setStatus(state.mode === 'camp' ? campCopy().ready : state.mode === 'free' ? T().freeReady : T().compareReady);
if (state.shop.lastRun && !state.shop.lastRun.error && state.mode === 'camp') {
  state.hour = 48;
  state.modalDismissed = true;
}
bindEvents();
renderUI();
refreshScene();
setCameraPreset('hero', true);
wakeScene();
window.cool?.stage?.(state.mode === 'camp' ? 'camp' + (state.shop.camp + 1) : state.mode);
window.__creatureWorkshop = {
  getState: () => structuredClone({ shop: state.shop, slot: state.slot, mode: state.mode, freeHabitat: state.freeHabitat, freeRun: state.freeRun, running: state.running }),
  isDemo: () => demo.active,
  demoStep: () => demo.step,
  webgl: () => webglReady,
  softwareGL: () => isSoftwareGL,
  habitat: () => habitatKey,
  design: () => ({ ...creature.design }),
};
