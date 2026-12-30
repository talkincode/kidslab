import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { COLORS, MAPS, I18N, parsePath, conflictsOf, usedColors } from './model.mjs';

const EXTRA = {
  zh: { demoStart: '完整演示', controls: '颜料台', workbench: '颜料台', room: '地图', picked: '已上色', foldsHud: '颜料', camHero: '全景', camMap: '地图', camPaint: '颜料', camTop: '俯瞰', camHint: '点地图上的领地涂色 · 拖空白处转动王国 · 相邻同色会立刻标出', demoWhatTag: '这是什么', demoHowTag: '怎么玩', demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始涂色', clear: '清空重画', hint: '轻提示', check: '呈上地图', next: '下一张地图' },
  en: { demoStart: 'Guided demo', controls: 'Paint', workbench: 'Paint desk', room: 'Map', picked: 'Painted', foldsHud: 'Colors', camHero: 'Overview', camMap: 'Map', camPaint: 'Paint', camTop: 'Top', camHint: 'Tap a territory to paint · Drag empty space to orbit · Neighbor conflicts show immediately', demoWhatTag: 'What is this', demoHowTag: 'How to play', demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Start painting', clear: 'Clear map', hint: 'Hint', check: 'Present map', next: 'Next map' },
};
const MISSIONS = [
  { map: 0, kicker: 'm1Kicker', title: 'm1Title', text: 'm1Text', lesson: 'm1Lesson', hint: 'm1Hint', rule: 'm1Rule', ready: 'm1Ready' },
  { map: 1, kicker: 'm2Kicker', title: 'm2Title', text: 'm2Text', lesson: 'm2Lesson', hint: 'm2Hint', rule: 'm2Rule', ready: 'm2Ready' },
  { map: 2, kicker: 'm3Kicker', title: 'm3Title', text: 'm3Text', lesson: 'm3Lesson', hint: 'm3Hint', rule: 'm3Rule', ready: 'm3Ready' },
  { map: 3, kicker: 'm4Kicker', title: 'm4Title', text: 'm4Text', lesson: 'm4Lesson', hint: 'm4Hint', rule: 'm4Rule', ready: 'm4Ready' },
];

const SAVE_KEY = 'kidslab.four-color-kingdom';
const SOUND_KEY = 'kidslab.sound.muted';
const $ = (s) => document.querySelector(s);
let lang = localStorage.getItem('kidslab.lang') === 'en' ? 'en' : 'zh';
let theme = localStorage.getItem('kidslab.theme') === 'dark' ? 'dark' : 'light';
const t = (key, ...args) => {
  const extra = EXTRA[lang][key];
  if (extra !== undefined) return extra;
  const v = I18N[lang][key];
  return typeof v === 'function' ? v(...args) : (v ?? key);
};

const els = {
  canvas: $('#stage'), nogl: $('#nogl'), demoBtn: $('#demoBtn'), panelToggleBtn: $('#panelToggleBtn'), panelCloseBtn: $('#panelCloseBtn'),
  soundBtn: $('#soundBtn'), themeBtn: $('#themeBtn'), langBtn: $('#langBtn'), sidePanel: $('#sidePanel'),
  missionNumber: $('#missionNumber'), missionKicker: $('#missionKicker'), missionTitle: $('#missionTitle'), missionText: $('#missionText'),
  missionNav: $('#missionNav'), status: $('#status'), regionList: $('#regionList'), palette: $('#palette'),
  conflictStrip: $('#conflictStrip'), ruleCard: $('#ruleCard'), ruleText: $('#ruleText'), insightCard: $('#insightCard'), lessonText: $('#lessonText'),
  clear: $('#clearBtn'), hint: $('#hintBtn'), check: $('#checkBtn'), next: $('#nextBtn'),
  modal: $('#completeModal'), playAgain: $('#playAgainBtn'), camPresets: $('#camPresets'), course: $('#course'),
  demoCard: $('#demoCard'), demoBadge: $('#demoBadge'), demoProgress: $('#demoProgress'),
  demoCloseBtn: $('#demoCloseBtn'), demoTitle: $('#demoTitle'), demoWhat: $('#demoWhat'), demoHow: $('#demoHow'),
  demoPrevBtn: $('#demoPrevBtn'), demoNextBtn: $('#demoNextBtn'),
  pickedCount: $('#pickedCount'), targetCount: $('#targetCount'), foldCount: $('#foldCount'),
};

let missionIndex = 0;
let unlocked = 0;
let completed = new Set();
let colors = {};
let selectedRegion = null;
let selectedColor = 'rose';
let statusMessage = { key: 'm1Ready', tone: '', args: [] };
let flashConflicts = new Set();
let showRule = false;
let showLesson = false;
let webglReady = false;
let softwareGL = false;
const demo = { active: false, step: 0, saved: null };

try {
  const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
  unlocked = Math.min(3, Math.max(0, Number(saved.unlocked) || 0));
  completed = new Set(Array.isArray(saved.completed) ? saved.completed.filter((v) => Number.isInteger(v) && v >= 0 && v <= 3) : []);
} catch { unlocked = 0; completed = new Set(); }
if (completed.has(3)) missionIndex = 3;

const sound = {
  muted: false, context: null,
  load() { try { this.muted = ['true', '1'].includes(localStorage.getItem(SOUND_KEY)); } catch { this.muted = false; } },
  ensure() {
    if (this.muted) return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { this.context ||= new AC(); if (this.context.state === 'suspended') this.context.resume().catch(() => {}); return this.context; } catch { return null; }
  },
  setMuted(v) { this.muted = v; try { localStorage.setItem(SOUND_KEY, v ? '1' : '0'); } catch {} },
  tone(f, d, vol, type = 'triangle', delay = 0) {
    const c = this.ensure(); if (!c) return;
    const start = c.currentTime + delay;
    const o = c.createOscillator(); const g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, start + d);
    o.connect(g).connect(c.destination); o.start(start); o.stop(start + d + 0.02);
  },
  pick() { this.tone(420, 0.08, 0.02); },
  paint() { this.tone(520, 0.1, 0.025, 'sine'); },
  error() { this.tone(170, 0.16, 0.03, 'sawtooth'); },
  correct() { [440, 554, 659].forEach((f, i) => this.tone(f, 0.2, 0.03, 'sine', i * 0.07)); },
  finale() { [440, 554, 659, 880].forEach((f, i) => this.tone(f, 0.28, 0.03, 'sine', i * 0.08)); },
};
sound.load();

function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ unlocked, completed: [...completed] })); } catch {} }
function currentMission() { return MISSIONS[missionIndex]; }
function currentMap() { return MAPS[currentMission().map]; }
function regionName(id) { return I18N[lang].regionNames?.[id] || id; }
function colorName(id) { return I18N[lang].colorNames?.[id] || id; }
function setStatus(key, tone = '', ...args) { statusMessage = { key, tone, args }; }
function availableColors() { return COLORS.filter((c) => currentMap().showExtra || c.id !== 'grape'); }

function applyFixedColors() { colors = { ...currentMap().fixed }; }
function resetMissionState(keepStatus = false) {
  applyFixedColors();
  selectedRegion = null;
  selectedColor = availableColors()[0]?.id || 'rose';
  flashConflicts = new Set();
  showRule = false;
  showLesson = false;
  if (!keepStatus) setStatus(currentMission().ready);
}

const canvas = els.canvas;
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { els.nogl.hidden = false; }
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
const controls = renderer ? new OrbitControls(camera, canvas) : null;
if (controls) {
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.minDistance = 6;
  controls.maxDistance = 26;
  controls.enablePan = false;
}
function detectSoftware() {
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const raw = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return /swiftshader|llvmpipe|software|mesa offscreen/i.test(String(raw || ''));
  } catch { return false; }
}
function std(color, extra = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.04, ...extra }); }

const mapRoot = new THREE.Group();
const warnRoot = new THREE.Group();
scene.add(mapRoot);
mapRoot.add(warnRoot);
let regionMeshes = [];
const buckets = [];

function buildWorld() {
  scene.background = new THREE.Color(theme === 'dark' ? 0x142033 : 0xd7ecf2);
  scene.add(new THREE.HemisphereLight(0xfff8ee, 0x6d8a72, 1.05));
  const key = new THREE.DirectionalLight(0xfff4dc, 1.15);
  key.position.set(5, 10, 6);
  scene.add(key);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(16, 48), std(theme === 'dark' ? 0x1d3340 : 0x8fbf7a));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.35;
  scene.add(ground);
  const island = new THREE.Mesh(new THREE.CylinderGeometry(6.6, 7.1, 0.55, 48), std(0xc2a06a));
  island.position.y = -0.12;
  scene.add(island);
  const water = new THREE.Mesh(new THREE.CircleGeometry(15, 48), std(0x4aa3c7, { transparent: true, opacity: 0.55 }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.28;
  scene.add(water);

  COLORS.forEach((color, i) => {
    const g = new THREE.Group();
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.32, 0.55, 18), std(color.hex));
    cup.position.y = 0.3;
    const paint = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 18), std(color.hex, { roughness: 0.3 }));
    paint.position.y = 0.58;
    g.add(cup, paint);
    g.userData.color = color.id;
    g.position.set(-3.3 + i * 1.05, 0.2, 5.3);
    g.userData.baseX = -3.3 + i * 1.05;
    scene.add(g);
    buckets.push(g);
  });
  const backing = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.16, 9.4), std(0xe7d7b8));
  backing.position.y = -0.02;
  mapRoot.add(backing);
  rebuildMap();
}

function rebuildMap() {
  regionMeshes.forEach((m) => mapRoot.remove(m));
  regionMeshes = [];
  const map = currentMap();
  map.regions.forEach((region) => {
    const pts = parsePath(region.d);
    const shape = new THREE.Shape();
    pts.forEach(([x, y], i) => {
      const px = (x - 50) / 9;
      const py = (50 - y) / 9;
      if (i === 0) shape.moveTo(px, py); else shape.lineTo(px, py);
    });
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.38, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 1 });
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, std(0xf4efe4));
    mesh.userData.region = region.id;
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), new THREE.LineBasicMaterial({ color: 0x5c4632 }));
    mesh.add(edges);
    mapRoot.add(mesh);
    regionMeshes.push(mesh);
  });
  if (map.id === 'lord') {
    for (const tri of [[[28, 48], [28, 60], [36, 60]], [[72, 48], [72, 60], [64, 60]], [[36, 36], [28, 48], [36, 48]], [[64, 36], [72, 48], [64, 48]]]) {
      const shape = new THREE.Shape();
      tri.forEach(([x, y], i) => {
        const px = (x - 50) / 9;
        const py = (50 - y) / 9;
        if (i === 0) shape.moveTo(px, py); else shape.lineTo(px, py);
      });
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.34, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, std(0xe7d3b4));
      mesh.position.y = -0.01;
      mapRoot.add(mesh);
      regionMeshes.push(mesh);
    }
  }
  mapRoot.position.set(camera.aspect < 0.85 ? 0 : -1.1, 0.18, -0.4);
  mapRoot.scale.setScalar(camera.aspect < 0.85 ? 0.52 : 0.82);
}


function warnSprite() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#d3122a';
  g.beginPath();
  g.moveTo(64, 8);
  g.lineTo(122, 116);
  g.lineTo(6, 116);
  g.closePath();
  g.fill();
  g.strokeStyle = '#fff4c8';
  g.lineWidth = 8;
  g.stroke();
  g.fillStyle = '#fff8e0';
  g.font = '900 72px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('!', 64, 78);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
  sp.scale.set(0.72, 0.72, 1);
  sp.renderOrder = 5;
  return sp;
}

function syncWarnings() {
  while (warnRoot.children.length) {
    const child = warnRoot.children[0];
    warnRoot.remove(child);
  }
  const map = currentMap();
  const pairs = conflictsOf(map, colors);
  const bad = new Set(pairs.flat());
  map.regions.forEach((region) => {
    if (!bad.has(region.id) || !region.label) return;
    const mark = warnSprite();
    const px = (region.label[0] - 50) / 9;
    const pz = (region.label[1] - 50) / 9;
    mark.position.set(px, 0.9, pz);
    warnRoot.add(mark);
  });
  pairs.forEach(([a, b]) => {
    const ra = map.regions.find((r) => r.id === a);
    const rb = map.regions.find((r) => r.id === b);
    if (!ra?.label || !rb?.label) return;
    const ax = (ra.label[0] - 50) / 9;
    const az = (ra.label[1] - 50) / 9;
    const bx = (rb.label[0] - 50) / 9;
    const bz = (rb.label[1] - 50) / 9;
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(ax, 0.62, az),
      new THREE.Vector3(bx, 0.62, bz),
    ]);
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xff2040, depthTest: false }));
    line.renderOrder = 4;
    warnRoot.add(line);
  });
}

function syncMap() {
  const pairs = conflictsOf(currentMap(), colors);
  const bad = new Set(pairs.flat());
  regionMeshes.forEach((mesh) => {
    const id = mesh.userData.region;
    const color = colors[id];
    const hex = COLORS.find((c) => c.id === color)?.hex || '#f4efe4';
    mesh.material.color.set(hex);
    mesh.material.emissive = mesh.material.emissive || new THREE.Color(0x000000);
    const conflict = bad.has(id) || flashConflicts.has(id);
    mesh.material.emissive.set(conflict ? 0xff2200 : (selectedRegion === id ? 0x443311 : 0x000000));
    mesh.material.emissiveIntensity = conflict ? 0.85 : 0.25;
    const edge = mesh.children[0];
    if (edge?.material) {
      edge.material.color.set(conflict ? 0xff1d1d : 0x5c4632);
      edge.material.linewidth = conflict ? 3 : 1;
    }
    mesh.userData.conflict = conflict;
    mesh.position.y = selectedRegion === id ? 0.12 : 0;
  });
  buckets.forEach((g) => {
    g.scale.setScalar(g.userData.color === selectedColor ? 1.18 : 1);
    g.visible = availableColors().some((c) => c.id === g.userData.color);
  });
  syncWarnings();
}

function setCameraPreset(name) {
  const portrait = camera.aspect < 0.85;
  const presets = portrait ? {
    hero: { pos: [0, 12.5, 11.2], look: [0, 0, 0.4] },
    map: { pos: [0, 9.5, 7.5], look: [0, 0, -0.2] },
    paint: { pos: [0, 7, 10], look: [0, 0, 3.5] },
    top: { pos: [0, 16, 0.2], look: [0, 0, 0] },
  } : {
    hero: { pos: [-0.6, 9.2, 10.4], look: [-0.8, 0.1, 0.2] },
    map: { pos: [-0.7, 7.4, 7.2], look: [-0.7, 0.2, -0.2] },
    paint: { pos: [0, 5.5, 9.5], look: [0, 0.2, 4.2] },
    top: { pos: [-0.4, 14, 0.2], look: [-0.4, 0, 0] },
  };
  const p = presets[name] || presets.hero;
  camera.position.set(...p.pos);
  if (controls) { controls.target.set(...p.look); controls.update(); }
  else camera.lookAt(...p.look);
  els.camPresets.querySelectorAll('.cam-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.cam === name));
}
function resize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  if (renderer) {
    renderer.setPixelRatio(softwareGL ? 1 : Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  }
  if (regionMeshes.length) mapRoot.position.set(camera.aspect < 0.85 ? 0 : -1.1, 0.18, -0.4);
  buckets.forEach((g, i) => {
    const portrait = camera.aspect < 0.85;
    g.position.x = portrait ? -2.0 + i * 0.95 : -3.3 + i * 1.05;
    g.scale.setScalar(portrait ? 0.85 : 1);
  });
  mapRoot.scale.setScalar(camera.aspect < 0.85 ? 0.52 : 0.82);
  setCameraPreset(els.camPresets.querySelector('.cam-btn.is-active')?.dataset.cam || 'hero');
}

function selectRegion(regionId) {
  if (demo.active || completed.has(missionIndex)) return;
  if (currentMap().fixed[regionId]) { sound.error(); setStatus('fixedBlock', 'bad'); render(); return; }
  selectedRegion = regionId;
  sound.pick();
  if (selectedColor) paintSelected();
  else render();
}
function selectColor(colorId) {
  if (demo.active || completed.has(missionIndex)) return;
  if (!availableColors().some((c) => c.id === colorId)) return;
  selectedColor = colorId;
  sound.pick();
  if (selectedRegion) paintSelected();
  else render();
}
function paintSelected() {
  if (!selectedRegion || !selectedColor || completed.has(missionIndex)) return;
  if (currentMap().fixed[selectedRegion]) { sound.error(); setStatus('fixedBlock', 'bad'); render(); return; }
  const map = currentMap();
  const previous = colors[selectedRegion];
  const nextColors = { ...colors, [selectedRegion]: selectedColor };
  const nextUsed = usedColors(nextColors);
  if (nextUsed.size > map.budget && !usedColors(colors).has(selectedColor)) {
    sound.error();
    setStatus('budgetBlock', 'bad', map.budget);
    render();
    return;
  }
  colors = nextColors;
  sound.paint();
  const conflictPairs = conflictsOf(map, colors).filter((pair) => pair.includes(selectedRegion));
  flashConflicts = new Set(conflictPairs.flat());
  if (conflictPairs.length) {
    const [a, b] = conflictPairs[0];
    setStatus('conflictLive', 'bad', regionName(a), regionName(b));
  } else setStatus('paintedRegion', '', regionName(selectedRegion), colorName(selectedColor));
  void previous;
  render();
}
function clearMap() {
  if (completed.has(missionIndex) || demo.active) return;
  resetMissionState(true);
  setStatus('cleared');
  render();
}
function validateMap() {
  const map = currentMap();
  if (map.regions.some((r) => !colors[r.id])) { sound.error(); setStatus('incomplete', 'bad'); render(); return false; }
  for (const [id, color] of Object.entries(map.fixed)) {
    if (colors[id] !== color) { sound.error(); setStatus('fixedFail', 'bad'); render(); return false; }
  }
  const used = usedColors(colors).size;
  if (used > map.budget) { sound.error(); setStatus('overBudgetSubmit', 'bad', used, map.budget); render(); return false; }
  const pairs = conflictsOf(map, colors);
  if (pairs.length) { flashConflicts = new Set(pairs.flat()); sound.error(); showRule = true; setStatus('conflictSubmit', 'bad'); render(); return false; }
  return true;
}
function completeMission() {
  completed.add(missionIndex);
  unlocked = Math.max(unlocked, Math.min(3, missionIndex + 1));
  save();
  const map = currentMap();
  const used = usedColors(colors).size;
  const coins = Math.max(0, map.startCoins - used);
  showLesson = true;
  setStatus('success', 'good', used, map.budget, coins);
  selectedRegion = null;
  flashConflicts = new Set();
  if (missionIndex === 3) {
    sound.finale();
    window.cool?.complete?.();
    setTimeout(() => { if (!demo.active) { els.modal.hidden = false; els.course.inert = true; els.playAgain.focus(); } }, 280);
  } else {
    sound.correct();
    window.cool?.stage?.('four-color-' + (missionIndex + 1));
  }
  render();
}
function checkMap() {
  if (completed.has(missionIndex) || demo.active) return;
  if (!validateMap()) return;
  completeMission();
}
function switchMission(index) {
  if (demo.active) return;
  if (index > unlocked && !completed.has(index)) return;
  missionIndex = index;
  resetMissionState();
  rebuildMap();
  window.cool?.stage?.('four-color-' + (index + 1));
  render();
}

function renderNav() {
  els.missionNav.replaceChildren();
  MISSIONS.forEach((_, index) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'level-btn' + (index === missionIndex ? ' current' : '');
    b.textContent = String(index + 1).padStart(2, '0');
    b.disabled = index > unlocked && !completed.has(index);
    b.addEventListener('click', () => switchMission(index));
    els.missionNav.append(b);
  });
}
function renderRegions() {
  els.regionList.replaceChildren();
  currentMap().regions.forEach((region) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'region-btn';
    b.dataset.region = region.id;
    b.textContent = regionName(region.id);
    b.addEventListener('click', () => selectRegion(region.id));
    els.regionList.append(b);
  });
}
function renderPalette() {
  els.palette.replaceChildren();
  availableColors().forEach((color) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'paint-btn' + (selectedColor === color.id ? ' is-active' : '');
    b.dataset.color = color.id;
    b.style.background = color.hex;
    b.textContent = colorName(color.id);
    b.setAttribute('aria-label', colorName(color.id));
    b.addEventListener('click', () => selectColor(color.id));
    els.palette.append(b);
  });
}

function render() {
  const mission = currentMission();
  const map = currentMap();
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = t('doc');
  document.querySelectorAll('[data-t]').forEach((node) => {
    const value = t(node.dataset.t);
    if (typeof value === 'string') node.textContent = value;
  });
  els.langBtn.textContent = lang === 'zh' ? 'EN' : '中';
  els.themeBtn.textContent = theme === 'light' ? '🌙' : '☀️';
  els.soundBtn.textContent = sound.muted ? '🔇' : '🔊';
  els.soundBtn.setAttribute('aria-pressed', String(sound.muted));
  els.soundBtn.setAttribute('aria-label', sound.muted ? t('soundOn') : t('soundOff'));
  els.missionNav.setAttribute('aria-label', t('missionsLabel'));
  els.missionNumber.textContent = String(missionIndex + 1).padStart(2, '0');
  els.missionKicker.textContent = t(mission.kicker);
  els.missionTitle.textContent = t(mission.title);
  els.missionText.textContent = t(mission.text);
  const args = statusMessage.args || [];
  els.status.textContent = t(statusMessage.key, ...args);
  els.status.className = 'status' + (statusMessage.tone === 'bad' ? ' bad' : statusMessage.tone === 'good' ? ' good' : '');
  const painted = map.regions.filter((r) => colors[r.id]).length;
  els.pickedCount.textContent = String(painted);
  els.targetCount.textContent = String(map.regions.length);
  els.foldCount.textContent = usedColors(colors).size + '/' + map.budget;
  els.ruleText.textContent = t(mission.rule);
  els.ruleCard.hidden = !showRule;
  els.lessonText.textContent = t(mission.lesson);
  els.insightCard.hidden = !showLesson;
  els.next.hidden = !completed.has(missionIndex) || missionIndex === 3;
  els.check.hidden = completed.has(missionIndex);
  const pairs = conflictsOf(map, colors);
  els.conflictStrip.hidden = pairs.length === 0;
  els.conflictStrip.textContent = pairs.map(([a, b]) => regionName(a) + ' ↔ ' + regionName(b)).join('  ');
  renderNav();
  renderRegions();
  renderPalette();
  syncMap();
}

const demoText = {
  zh: [
    { title: '第 1 步：这是什么', what: '这是一座立体王国地图。每块凸起的领地都可以涂色，旁边是颜料桶。', how: '拖空白处转动王国。点「完整演示」可以随时重看。' },
    { title: '第 2 步：相邻不能同色', what: '共享一段边界的领地是邻居。只在角上碰到的，不算相邻。', how: '先点一块领地，它会涂上当前颜料。' },
    { title: '第 3 步：点地图涂色', what: '直接点 3D 地图上的领地，或点右侧领地名单，再用颜料桶换颜色。', how: '如果邻居颜色相同，两块领地会立刻发红，并提示相邻同色。' },
    { title: '第 4 步：预算和锁定', what: '有的地图只许用三桶颜料。领主城堡可能已经涂好，不能改。', how: '超出预算的新颜色会被拦住。涂完后点「呈上地图」。' },
    { title: '第 5 步：四色总够用', what: '平面地图无论多挤，四种颜色都够让相邻领地不同色。第五桶只是诱饵。', how: '退出演示后，从第一张地图开始涂。' },
  ],
  en: [
    { title: 'Step 1: What is this', what: 'This is a raised kingdom map. Each territory can be painted, and paint buckets wait beside it.', how: 'Drag empty space to orbit. Tap Guided demo to watch again.' },
    { title: 'Step 2: Neighbors differ', what: 'Regions that share a border are neighbors. Touching only at a corner does not count.', how: 'Tap a region to paint it with the current bucket.' },
    { title: 'Step 3: Paint the map', what: 'Tap a territory on the 3D map, or use the list, then choose a bucket.', how: 'If neighbors share a color, both glow red immediately.' },
    { title: 'Step 4: Budget and locks', what: 'Some maps allow only three buckets. The lord keep may already be painted and locked.', how: 'A new color beyond the budget is blocked. Then present the map.' },
    { title: 'Step 5: Four colors suffice', what: 'Every planar map can be colored with four colors so neighbors differ. The fifth bucket is bait.', how: 'Leave the demo and start with the first map.' },
  ],
};
function snapshot() {
  return { missionIndex, unlocked, completed: [...completed], colors: { ...colors }, selectedRegion, selectedColor, statusMessage: { ...statusMessage, args: [...statusMessage.args] }, flashConflicts: [...flashConflicts], showRule, showLesson, modalHidden: els.modal.hidden };
}
function restore(saved) {
  if (!saved) return;
  missionIndex = saved.missionIndex; unlocked = saved.unlocked; completed = new Set(saved.completed);
  colors = { ...saved.colors }; selectedRegion = saved.selectedRegion; selectedColor = saved.selectedColor;
  statusMessage = saved.statusMessage; flashConflicts = new Set(saved.flashConflicts);
  showRule = saved.showRule; showLesson = saved.showLesson; els.modal.hidden = saved.modalHidden;
  rebuildMap(); render();
}
function applyDemoStep(i) {
  demo.step = i;
  missionIndex = i >= 4 ? 3 : 0;
  resetMissionState();
  if (i >= 2) { colors = { ...colors, crown: 'rose', east: 'rose' }; flashConflicts = new Set(['crown', 'east']); setStatus('conflictLive', 'bad', regionName('crown'), regionName('east')); }
  if (i >= 3) { colors = { crown: 'rose', east: 'sun', west: 'mint', south: 'sky' }; flashConflicts = new Set(); setStatus('success', 'good', 4, 4, 0); }
  if (i >= 4) { colors = { a: 'rose', b: 'sun', c: 'rose', d: 'mint', e: 'sky', f: 'mint', g: 'sun' }; }
  rebuildMap();
  const steps = demoText[lang];
  const s = steps[demo.step];
  els.demoBadge.textContent = (demo.step + 1) + ' / ' + steps.length;
  els.demoTitle.textContent = s.title;
  els.demoWhat.textContent = s.what;
  els.demoHow.textContent = s.how;
  els.demoProgress.querySelectorAll('.demo-seg').forEach((seg, idx) => {
    seg.classList.toggle('is-done', idx < demo.step);
    seg.classList.toggle('is-active', idx === demo.step);
  });
  els.demoPrevBtn.disabled = demo.step === 0;
  els.demoNextBtn.innerHTML = demo.step === steps.length - 1 ? '<span>' + t('demoFinish') + '</span> ✓' : '<span>' + t('demoNext') + '</span> →';
  render();
}
function startDemo() {
  if (!demo.active) demo.saved = snapshot();
  demo.active = true;
  els.sidePanel.classList.remove('is-open');
  els.panelToggleBtn.setAttribute('aria-expanded', 'false');
  els.demoCard.hidden = false;
  els.modal.hidden = true;
  applyDemoStep(0);
  setCameraPreset('hero');
}
function stopDemo() {
  demo.active = false;
  els.demoCard.hidden = true;
  restore(demo.saved);
  setCameraPreset('hero');
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let down = null;
canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6 || demo.active || !renderer) return;
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const bucketHits = raycaster.intersectObjects(buckets, true);
  if (bucketHits[0]) {
    let obj = bucketHits[0].object;
    while (obj && !obj.userData.color) obj = obj.parent;
    if (obj) selectColor(obj.userData.color);
    return;
  }
  const hits = raycaster.intersectObjects(regionMeshes, false);
  if (hits[0]) selectRegion(hits[0].object.userData.region);
});

if (renderer) {
  softwareGL = detectSoftware();
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  if (!softwareGL) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  }
  buildWorld();
  webglReady = true;
}
resetMissionState();
resize();
window.addEventListener('resize', resize);
els.clear.addEventListener('click', clearMap);
els.hint.addEventListener('click', () => { if (!demo.active) { setStatus(currentMission().hint); render(); } });
els.check.addEventListener('click', checkMap);
els.next.addEventListener('click', () => switchMission(Math.min(3, missionIndex + 1)));
els.soundBtn.addEventListener('click', () => { sound.setMuted(!sound.muted); render(); });
els.langBtn.addEventListener('click', () => {
  lang = lang === 'zh' ? 'en' : 'zh';
  try { localStorage.setItem('kidslab.lang', lang); } catch {}
  window.cool?.preferences?.setLang?.(lang);
  render();
});
els.themeBtn.addEventListener('click', () => {
  theme = theme === 'light' ? 'dark' : 'light';
  try { localStorage.setItem('kidslab.theme', theme); } catch {}
  window.cool?.preferences?.setTheme?.(theme);
  document.documentElement.dataset.theme = theme;
  if (scene.background) scene.background.set(theme === 'dark' ? 0x142033 : 0xd7ecf2);
  render();
});
els.playAgain.addEventListener('click', () => {
  els.modal.hidden = true;
  els.course.inert = false;
  completed = new Set();
  unlocked = 0;
  missionIndex = 0;
  save();
  resetMissionState();
  rebuildMap();
  render();
});
els.demoBtn.addEventListener('click', () => { if (demo.active) stopDemo(); else startDemo(); });
els.demoCloseBtn.addEventListener('click', stopDemo);
els.demoPrevBtn.addEventListener('click', () => { if (demo.step > 0) applyDemoStep(demo.step - 1); });
els.demoNextBtn.addEventListener('click', () => { if (demo.step >= 4) stopDemo(); else applyDemoStep(demo.step + 1); });
els.panelToggleBtn.addEventListener('click', () => {
  const open = !els.sidePanel.classList.contains('is-open');
  els.sidePanel.classList.toggle('is-open', open);
  els.panelToggleBtn.setAttribute('aria-expanded', String(open));
});
els.panelCloseBtn.addEventListener('click', () => {
  els.sidePanel.classList.remove('is-open');
  els.panelToggleBtn.setAttribute('aria-expanded', 'false');
});
els.camPresets.addEventListener('click', (e) => { const b = e.target.closest('.cam-btn'); if (b) setCameraPreset(b.dataset.cam); });
window.cool?.preferences?.subscribe?.((change) => {
  if (change?.kind === 'lang') lang = change.value === 'en' ? 'en' : 'zh';
  if (change?.kind === 'theme') { theme = change.value === 'dark' ? 'dark' : 'light'; document.documentElement.dataset.theme = theme; }
  render();
});
window.__FOUR_COLOR__ = { getState: () => ({ missionIndex, colors, demo: demo.active }), webgl: () => webglReady };
function frame() {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  const pulse = 0.55 + 0.45 * Math.sin(performance.now() / 140);
  regionMeshes.forEach((mesh) => {
    if (!mesh.userData.conflict) return;
    mesh.material.emissiveIntensity = 0.55 + pulse * 0.9;
    const edge = mesh.children[0];
    if (edge?.material) edge.material.color.setRGB(1, 0.12 + pulse * 0.25, 0.08);
  });
  warnRoot.children.forEach((mark) => {
    if (!mark.isSprite) {
      mark.material.color.setRGB(1, 0.08 + pulse * 0.35, 0.12);
      return;
    }
    mark.scale.setScalar(0.62 + pulse * 0.28);
    mark.position.y = 0.82 + pulse * 0.16;
  });
  controls?.update();
  renderer.render(scene, camera);
}
render();
requestAnimationFrame(frame);
if (completed.has(3)) {
  els.modal.hidden = false;
  els.course.inert = true;
}
