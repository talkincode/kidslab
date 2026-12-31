import * as THREE from 'three';
import {
  LETTER, ROUTES, splitLetter, assignRoute, dispatchSplit, reassemble,
  chooseShortest, startRescue, rerouteMissing, routeCost,
} from './model.mjs';

const $ = (s) => document.querySelector(s);
const STORAGE_KEY = 'kidslab.packet-knights';
const SOUND_KEY = 'kidslab.sound.muted';
let lang = 'zh';

const sound = {
  muted: false, ctx: null,
  tone(freq, dur) {
    if (this.muted) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx ||= new AC();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.04, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now); osc.stop(now + dur + 0.02);
  },
};
try { sound.muted = ['1', 'true'].includes(localStorage.getItem(SOUND_KEY)); } catch {}

function detectSoftware() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl') || c.getContext('experimental-webgl');
    if (!gl) return true;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    return /swiftshader|llvmpipe|software/i.test(name);
  } catch { return true; }
}
const canvas = $('#scene');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { $('#nogl').hidden = false; }
const softwareGL = renderer ? detectSoftware() : false;
if (renderer) { renderer.shadowMap.enabled = false; renderer.toneMapping = THREE.ACESFilmicToneMapping; }
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fd0ef);
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 140);
const world = new THREE.Group();
scene.add(world);
function mat(color, extra = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.04, ...extra }); }
function box(parent, w, h, d, color, x, y, z, extra) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra));
  m.position.set(x, y, z); parent.add(m); return m;
}
function cylinder(parent, rt, rb, h, color, x, y, z, seg = 14, extra) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color, extra));
  m.position.set(x, y, z); parent.add(m); return m;
}
function sphere(parent, r, color, x, y, z, extra) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat(color, extra));
  m.position.set(x, y, z); parent.add(m); return m;
}
function cone(parent, r, h, color, x, y, z) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), mat(color));
  m.position.set(x, y, z); parent.add(m); return m;
}
scene.add(new THREE.HemisphereLight(0xfff6e4, 0x6d8f55, 1.05));
const key = new THREE.DirectionalLight(0xfff1d0, 1.15);
key.position.set(-2, 9, 4);
scene.add(key);
const lamp = new THREE.PointLight(0xffe2a8, 1.1, 18);
lamp.position.set(0, 5.2, 1.2);
scene.add(lamp);
const sun = sphere(world, 0.42, 0xffe08a, -4.6, 5.4, -4.2, { emissive: 0xffc857, emissiveIntensity: 0.7 });
function bird(x, y, z, s = 1) {
  const g = new THREE.Group();
  const wingL = box(g, 0.42 * s, 0.04 * s, 0.08 * s, 0x3d4a62, -0.18 * s, 0.04 * s, 0);
  const wingR = box(g, 0.42 * s, 0.04 * s, 0.08 * s, 0x3d4a62, 0.18 * s, 0.04 * s, 0);
  wingL.rotation.z = 0.45;
  wingR.rotation.z = -0.45;
  sphere(g, 0.07 * s, 0x2c3544, 0, 0, 0);
  g.position.set(x, y, z);
  world.add(g);
}
bird(-0.4, 4.5, -2.2, 1.1);
bird(0.5, 4.9, -2.6, 0.85);
bird(1.3, 4.35, -2.1, 0.7);
const moon = sphere(world, 0.38, 0xf4f1de, 3.6, 5.1, -4.4, { emissive: 0xe7e2c8, emissiveIntensity: 0.45 });
sphere(world, 0.3, 0x8ec8ea, 3.78, 5.22, -4.2);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(36, 28), mat(0x79b15a, { roughness: 0.92 }));
ground.rotation.x = -Math.PI / 2;
world.add(ground);
box(world, 28, 6, 0.3, 0x8ec8ea, 0, 3, -7.2);

function castle(x, z, wall, roof) {
  const g = new THREE.Group();
  box(g, 1.8, 1.5, 1.4, wall, 0, 0.75, 0);
  for (const dx of [-0.85, 0.85]) {
    cylinder(g, 0.32, 0.36, 2.1, wall, dx, 1.05, 0.35);
    cone(g, 0.42, 0.7, roof, dx, 2.4, 0.35);
  }
  box(g, 0.42, 0.7, 0.08, 0x5a3a22, 0, 0.4, 0.72);
  cone(g, 0.7, 0.8, roof, 0, 1.9, 0);
  g.position.set(x, 0, z);
  world.add(g);
  return g;
}
castle(-4.3, -0.2, 0xd9c7a4, 0xb5523a);
castle(4.4, -0.4, 0xcfd6de, 0x3d6f9a);
for (const [x, z] of [[-5.6, -4.6], [5.4, -4.4], [-2.2, -5.2], [2.4, -5.1]]) {
  cylinder(world, 0.14, 0.18, 1.1, 0x7a4e2a, x, 0.55, z);
  sphere(world, 0.7, 0x3f8a45, x, 1.5, z);
}
for (let i = -6; i <= 6; i++) cylinder(world, 0.045, 0.05, 0.62, 0xb08958, i * 0.75, 0.31, -5.6, 6);
box(world, 9.4, 0.05, 0.05, 0xc9a36a, 0, 0.5, -5.6);
for (let i = -5; i <= 5; i++) cylinder(world, 0.05, 0.06, 0.5, 0xc9a36a, i * 0.72, 0.25, 3.7, 8);
box(world, 7.6, 0.06, 0.06, 0xd7b27a, 0, 0.4, 3.7);
cylinder(world, 0.28, 0.32, 0.42, 0x8d5a34, -2.6, 0.21, 4.3);
cylinder(world, 0.24, 0.28, 0.36, 0xa56b3c, 2.4, 0.18, 4.35);
box(world, 0.7, 0.32, 0.5, 0xc9a36a, 0.2, 0.16, 4.4);
sphere(world, 0.16, 0xe36b8a, -1.3, 0.16, 4.15);
sphere(world, 0.14, 0xf2c14e, 1.4, 0.14, 4.2);

const roadColors = [0xc4533a, 0x2f6f9f, 0xd4a017];
const roads = [];
function makeRoad(points, color) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, 48, 0.22, 8, false);
  const mesh = new THREE.Mesh(geo, mat(color, { roughness: 0.8 }));
  world.add(mesh);
  roads.push({ mesh, curve, color });
  return roads[roads.length - 1];
}
makeRoad([[-3.4, 0.08, 0.2], [-1.6, 0.08, -1.7], [1.5, 0.08, -1.8], [3.5, 0.08, 0.1]], roadColors[0]);
makeRoad([[-3.4, 0.08, 0.4], [-1.2, 0.08, 1.5], [1.6, 0.08, 1.6], [3.5, 0.08, 0.3]], roadColors[1]);
makeRoad([[-3.3, 0.08, 0.3], [-0.4, 0.08, -0.2], [1.2, 0.08, -0.15], [3.5, 0.08, 0.15]], roadColors[2]);
function signpost(x, z, color) {
  const g = new THREE.Group();
  cylinder(g, 0.05, 0.06, 0.9, 0x6b4a32, 0, 0.45, 0);
  box(g, 0.72, 0.32, 0.08, color, 0.28, 0.82, 0);
  g.position.set(x, 0, z);
  world.add(g);
  return g;
}
const roadSigns = [
  signpost(-1.7, -2.15, roadColors[0]),
  signpost(-1.3, 1.95, roadColors[1]),
  signpost(0.9, -0.85, roadColors[2]),
];
const bridge = box(world, 1.1, 0.12, 0.7, 0xb9c2cc, 0.3, 0.16, -0.15);
const river = box(world, 0.7, 0.04, 3.4, 0x4f9dcc, 0.3, 0.03, 0.1);

function knight(color, parcelNo) {
  const g = new THREE.Group();
  for (const x of [-0.11, 0.11]) {
    cylinder(g, 0.07, 0.08, 0.38, 0x3d4a62, x, 0.22, 0);
    box(g, 0.14, 0.08, 0.22, 0x3a2a22, x, 0.04, 0.04);
  }
  cylinder(g, 0.2, 0.24, 0.48, color, 0, 0.62, 0);
  box(g, 0.42, 0.36, 0.08, 0xd9dee8, 0, 0.66, 0.16);
  const cape = box(g, 0.36, 0.5, 0.05, 0xb5523a, 0, 0.62, -0.2);
  cape.rotation.x = 0.15;
  cylinder(g, 0.055, 0.06, 0.36, color, -0.26, 0.66, 0.02).rotation.z = 0.4;
  const armR = new THREE.Group();
  armR.position.set(0.24, 0.82, 0.04);
  cylinder(armR, 0.055, 0.06, 0.34, color, 0, -0.16, 0);
  const parcel = box(armR, 0.28, 0.22, 0.22, 0xc9843a, 0.08, -0.34, 0.12);
  box(armR, 0.3, 0.04, 0.24, 0xf2d38a, 0.08, -0.24, 0.12);
  g.add(armR);
  sphere(g, 0.18, 0xf1c7a4, 0, 1.02, 0);
  sphere(g, 0.03, 0x1d1a22, -0.06, 1.04, 0.15);
  sphere(g, 0.03, 0x1d1a22, 0.06, 1.04, 0.15);
  cylinder(g, 0.2, 0.22, 0.16, 0xb9c2cc, 0, 1.18, 0);
  box(g, 0.08, 0.16, 0.04, 0xd64545, 0, 1.34, 0);
  g.userData.parcel = parcel;
  g.userData.no = parcelNo;
  g.userData.arm = armR;
  return g;
}

const squad = new THREE.Group();
world.add(squad);
const knights = [];
const knightColors = [0x3f6f9a, 0x3f8a62, 0x8a5a9a, 0xc47a32];
for (let i = 0; i < 4; i++) {
  const k = knight(knightColors[i], i + 1);
  squad.add(k);
  knights.push(k);
}
const wholeLetter = box(world, 1.1, 0.16, 0.8, 0xf6e7c1, -3.3, 0.7, 1.5);
box(world, 1.14, 0.04, 0.12, 0xb5523a, -3.3, 0.8, 1.5);

const labels = [];
function addLabel() {
  const node = document.createElement('div');
  node.className = 'scene-label';
  $('#labels').append(node);
  const label = { node, getPos: () => new THREE.Vector3(), visible: true };
  labels.push(label);
  return label;
}
const knightLabels = knights.map(() => addLabel());
const startLabel = addLabel();
const endLabel = addLabel();
const roadLabels = [addLabel(), addLabel(), addLabel()];
const shelfLabels = [addLabel(), addLabel(), addLabel(), addLabel()];

function screenPoint(v) {
  const p = v.clone().project(camera);
  return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight };
}
function availableArea() {
  const portrait = innerWidth <= 960;
  const panel = $('#sidePanel').getBoundingClientRect();
  return {
    left: 6,
    right: portrait ? innerWidth - 6 : panel.left - 8,
    top: Math.max($('#status').getBoundingClientRect().bottom, $('#topbar').getBoundingClientRect().bottom) + 6,
    bottom: portrait ? panel.top - 6 : innerHeight - 8,
  };
}
function placeLabels() {
  const area = availableArea();
  const placed = [];
  for (const label of labels) {
    if (!label.visible) { label.node.style.visibility = 'hidden'; continue; }
    const w = label.node.offsetWidth || 40;
    const h = label.node.offsetHeight || 22;
    const a = screenPoint(label.getPos());
    let best = { x: a.x, y: a.y - h / 2 - 8, w, h };
    best.x = Math.min(Math.max(best.x, area.left + w / 2), area.right - w / 2);
    best.y = Math.min(Math.max(best.y, area.top + h / 2), area.bottom - h / 2);
    for (const o of placed) {
      if (Math.abs(best.x - o.x) < (best.w + o.w) / 2 + 4 && Math.abs(best.y - o.y) < (best.h + o.h) / 2 + 4) best.y = o.y - h - 6;
    }
    label.node.style.left = best.x + 'px';
    label.node.style.top = best.y + 'px';
    label.node.style.visibility = 'visible';
    placed.push(best);
  }
}

function applyCamera() {
  const portrait = innerWidth <= 960;
  const area = availableArea();
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  const dir = new THREE.Vector3(0, 0.48, 1).normalize();
  const pts = [];
  const push = (x, y, z) => pts.push(new THREE.Vector3(x, y, z));
  push(-5.2, 0, 2.2); push(5.4, 2.4, 1.2); push(-4.6, 2.6, -2.2); push(5.2, 2.6, -2.2);
  push(-2, 5.2, -4.4); push(2, 2.8, -5.4); push(-3.4, 0.2, 4.6); push(3.2, 0.2, 4.6);
  if (portrait) { push(-3.6, 0.2, 3.2); push(3.4, 1.8, 2.4); }
  const target = new THREE.Vector3(portrait ? 0 : -0.15, portrait ? 0.7 : 1.0, 0.3);
  function setDist(d) {
    camera.clearViewOffset();
    camera.position.copy(target).addScaledVector(dir, d);
    camera.lookAt(target);
    camera.updateMatrixWorld(true);
  }
  function bounds() {
    const s = pts.map(screenPoint);
    return { left: Math.min(...s.map((p) => p.x)) - 8, right: Math.max(...s.map((p) => p.x)) + 8, top: Math.min(...s.map((p) => p.y)) - 16, bottom: Math.max(...s.map((p) => p.y)) + 12 };
  }
  let low = 2, high = 80;
  for (let i = 0; i < 26; i++) {
    const mid = (low + high) / 2;
    setDist(mid);
    const b = bounds();
    if (b.right - b.left <= area.right - area.left && b.bottom - b.top <= area.bottom - area.top) high = mid; else low = mid;
  }
  setDist(high * (portrait ? 0.70 : 1.02));
  const b = bounds();
  camera.setViewOffset(innerWidth, innerHeight, (b.left + b.right) / 2 - (area.left + area.right) / 2, (b.top + b.bottom) / 2 - (area.top + area.bottom) / 2, innerWidth, innerHeight);
  camera.updateMatrixWorld(true);
}
function resize() {
  if (!renderer) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, softwareGL ? 1 : 2));
  renderer.setSize(innerWidth, innerHeight, false);
  applyCamera();
}

const MISSIONS = {
  zh: [
    { kicker: '第 1 关', title: '把长信拆成 4 个编号包', prompt: '城门太窄，整封信过不去。拆开、编号，再让骑士走不同驿道。' },
    { kicker: '第 2 关', title: '找出总时间最短的驿道', prompt: '把每段路程和等待时间加起来，再选一条路。' },
    { kicker: '第 3 关', title: '主桥塌了，救回未到的数据包', prompt: '先走主桥。桥断后，只改道还没送到的包；丢掉的包要重传。' },
  ],
  en: [
    { kicker: 'Level 1', title: 'Turn One Long Letter into 4 Numbered Packets', prompt: 'The gate is too narrow for the whole letter. Split it, number the packets, and use different routes.' },
    { kicker: 'Level 2', title: 'Find the Shortest Relay Route', prompt: 'Add every segment and any waiting time, then choose a route.' },
    { kicker: 'Level 3', title: 'The Main Bridge Fell. Rescue Missing Packets', prompt: 'Start on the main bridge. After it falls, reroute only packets that have not arrived. A lost packet must be sent again.' },
  ],
};
const ROUTE_NAMES = {
  zh: { north: '北岭驿道', south: '南湾驿道', valley: '河谷驿道', windmill: '风车驿道', ridge: '山脊驿道', silver: '银桥主路', pine: '松林驿道' },
  en: { north: 'North Ridge', south: 'South Bay', valley: 'Valley', windmill: 'Windmill', ridge: 'Ridge', silver: 'Silver Bridge', pine: 'Pinewood' },
};

function freshState() {
  return {
    level: 0, unlocked: 0, completed: [],
    split: false, packets: LETTER.map((glyph, i) => ({ id: i + 1, glyph, route: null })),
    selected: null, route: null,
    delivered: [], arrival: [], assembled: '',
    phase: 'start', solved: false, feedback: '',
  };
}
let state = freshState();
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
  if (saved) {
    state.level = Math.min(2, Math.max(0, saved.level || 0));
    state.unlocked = Math.min(2, Math.max(0, saved.unlocked || 0));
    state.completed = Array.isArray(saved.completed) ? saved.completed.filter((n) => n >= 0 && n < 3) : [];
    state.solved = state.completed.includes(state.level);
  }
} catch {}
function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ level: state.level, unlocked: state.unlocked, completed: state.completed })); } catch {}
  if (state.completed.length === 3) {
    try { localStorage.setItem('kidslab.progress.packet-knights', JSON.stringify({ status: 'completed' })); } catch {}
    window.cool?.complete?.();
  }
}
function setFeedback(text) { state.feedback = text; $('#status').textContent = text; }
function zh() { return lang === 'zh'; }

let running = false;
let demo = { active: false, step: 0, snapshot: null };
let highlight = [];

function homeSpot(i) {
  const portrait = innerWidth <= 960;
  if (portrait) return new THREE.Vector3(-1.55 + i * 0.95, 0, 2.25);
  return new THREE.Vector3(-3.55 + i * 0.78, 0, 2.05);
}
function routeIndexFor(routeId) {
  if (state.level === 0) return routeId === 'south' ? 1 : 0;
  if (state.level === 1) return { valley: 0, windmill: 1, ridge: 2 }[routeId] ?? 0;
  return { silver: 2, valley: 1, pine: 0 }[routeId] ?? 2;
}
function placeKnights() {
  knights.forEach((k, i) => {
    const show = state.level !== 0 || state.split || demo.active;
    k.visible = state.level === 0 ? (state.split || state.phase === 'whole') : true;
    if (state.level === 0 && !state.split) k.visible = false;
    if (!k.userData.busy) {
      const delivered = state.delivered.includes(i + 1);
      if (delivered) {
        if (innerWidth <= 960) k.position.set(-1.7 + i * 1.12, 0, 3.15);
        else k.position.set(2.55 + i * 0.62, 0, 1.85);
      } else if (state.phase === 'lost' && i === 2) {
        k.position.set(-2.6, 0, 1.7);
      } else {
        k.position.copy(homeSpot(i));
      }
    }
    k.scale.setScalar(innerWidth <= 960 ? 1.55 : 1);
  });
  wholeLetter.visible = state.level === 0 && !state.split;
}

function paintRoads() {
  roads.forEach((road, i) => {
    const on = highlight.includes(i);
    road.mesh.material.color.set(on ? 0xff9f1c : road.color);
    road.mesh.material.emissive = road.mesh.material.emissive || new THREE.Color(0x000000);
    road.mesh.material.emissive.set(on ? 0x8a4b00 : 0x000000);
    road.mesh.visible = state.level === 1 ? true : (state.level === 2 ? true : i < 2);
  });
  roadSigns.forEach((sign, i) => { sign.visible = roads[i].mesh.visible; });
  bridge.visible = true;
  bridge.material.color.set(state.phase === 'broken' || state.phase === 'lost' ? 0x6d6258 : 0xb9c2cc);
  if (state.phase === 'broken' || state.phase === 'lost') bridge.rotation.z = 0.45;
  else bridge.rotation.z = 0;
}

function button(text, attrs, cls = 'secondary') {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = cls;
  b.textContent = text;
  Object.entries(attrs || {}).forEach(([k, v]) => b.setAttribute(k, v));
  return b;
}

function renderPanel() {
  const actions = $('#actions');
  actions.innerHTML = '';
  const routesBox = $('#routeList');
  const packetsBox = $('#packetList');
  routesBox.innerHTML = '';
  packetsBox.innerHTML = '';
  if (state.level === 0) {
    const whole = button(zh() ? '整封送出' : 'Send whole letter', { id: 'wholeLetterBtn' });
    const split = button(zh() ? '拆成 4 包' : 'Split into 4', { id: 'splitBtn' }, 'action');
    whole.addEventListener('click', tryWhole);
    split.addEventListener('click', doSplit);
    actions.append(whole, split);
  }
  const dispatch = button(zh() ? '吹号出发' : 'Dispatch', { id: 'dispatchBtn' }, 'action');
  dispatch.addEventListener('click', dispatchNow);
  const next = button(zh() ? '下一项任务' : 'Next mission', { id: 'nextBtn' }, 'action');
  next.hidden = !(state.solved && state.level < 2);
  next.addEventListener('click', goNext);
  const reset = button(zh() ? '重置' : 'Reset', { id: 'resetBtn' });
  reset.addEventListener('click', resetLevel);
  actions.append(dispatch, next, reset);

  const list = state.level === 0 ? ROUTES.split : state.level === 1 ? ROUTES.shortest : ROUTES.rescue;
  list.forEach((route, index) => {
    let extra = '';
    if (state.level === 1) extra = ' · ' + route.segments.join('+') + (route.delay ? '+' + route.delay : '');
    if (state.level === 2) extra = ' · ' + route.hours + (zh() ? ' 时' : 'h');
    const b = button((ROUTE_NAMES[lang][route.id] || route.id) + extra, { 'data-route': String(index) }, 'route-chip');
    if (state.route === index) b.classList.add('is-selected');
    b.addEventListener('click', () => chooseRoute(index));
    routesBox.append(b);
  });
  if (state.level === 0 && state.split) {
    state.packets.forEach((packet, index) => {
      const routeName = packet.route ? ROUTE_NAMES[lang][packet.route] : '—';
      const b = button((index + 1) + ' · ' + packet.glyph + ' · ' + routeName, { 'data-packet': String(index) }, 'packet-chip');
      if (state.selected === index) b.classList.add('is-selected');
      b.addEventListener('click', () => selectPacket(index));
      packetsBox.append(b);
    });
  }
  if (state.level === 2 && (state.phase === 'broken' || state.phase === 'lost')) {
    const again = button(zh() ? '重传 3 号' : 'Resend packet 3', { id: 'retransmitBtn' }, 'action');
    again.addEventListener('click', () => {
      if (running || demo.active) return;
      state.phase = 'lost';
      setFeedback(zh() ? '3 号掉进河里丢了。下一步给还没到的 3、4 号选一条还能走的路，再吹号出发。' : 'Packet 3 fell in the river. Next, choose a route that still works for packets 3 and 4, then dispatch.');
      render();
    });
    actions.append(again);
  }
}

function renderNav() {
  const nav = $('#missionNav');
  nav.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const b = button(String(i + 1), { 'data-level': String(i) }, 'mission-btn');
    if (i === state.level) b.classList.add('current');
    if (state.completed.includes(i)) b.classList.add('done');
    b.disabled = i > state.unlocked;
    b.addEventListener('click', () => {
      if (running || demo.active || i > state.unlocked) return;
      state.level = i;
      resetLevel(true);
    });
    nav.append(b);
  }
}

function render() {
  const m = MISSIONS[lang][state.level];
  $('#missionKicker').textContent = m.kicker;
  $('#missionTitle').textContent = m.title;
  $('#missionPrompt').textContent = m.prompt;
  $('#status').textContent = state.feedback || (zh() ? '先试试整封送出，或把信拆成 4 个编号包。' : 'Try the whole letter, or split it into 4 numbered packets.');
  $('#deliveryCount').textContent = state.delivered.length + ' / 4';
  $('#arrivalNow').textContent = state.arrival.length ? state.arrival.join('、') : '—';
  $('#assembledNow').textContent = state.assembled || '—';
  $('#soundBtn').textContent = sound.muted ? '🔇' : '🔊';
  $('#finale').hidden = !(state.completed.includes(2) && state.level === 2 && state.solved && !demo.active);
  renderPanel();
  renderNav();
  placeKnights();
  paintRoads();
  const names = zh() ? ['晨星堡', '月桂城'] : ['Dawnstar', 'Laurel City'];
  startLabel.node.textContent = names[0];
  endLabel.node.textContent = names[1];
  startLabel.getPos = () => new THREE.Vector3(-4.3, 2.7, -0.2);
  endLabel.getPos = () => new THREE.Vector3(4.4, 2.7, -0.4);
  knightLabels.forEach((label, i) => {
    label.visible = knights[i].visible;
    label.node.textContent = String(i + 1);
    label.getPos = () => knights[i].position.clone().add(new THREE.Vector3(0, 1.55 * knights[i].scale.y, 0.1));
  });
  const list = state.level === 0 ? ROUTES.split : state.level === 1 ? ROUTES.shortest : ROUTES.rescue;
  roadLabels.forEach((label, i) => {
    const route = list[i];
    label.visible = Boolean(route) && roads[i].mesh.visible && !(innerWidth <= 960 && state.assembled);
    if (!route) return;
    let text = ROUTE_NAMES[lang][route.id];
    if (state.level === 1) text += ' ' + route.segments.join('+') + (route.delay ? '+' + route.delay : '');
    label.node.textContent = text;
    const p = roads[i].curve.getPoint(0.5);
    label.getPos = () => p.clone().add(new THREE.Vector3(0, 0.55, 0));
  });
  shelfLabels.forEach((label, i) => {
    const id = i + 1;
    const arrived = state.delivered.includes(id);
    label.visible = arrived && Boolean(state.assembled);
    label.node.textContent = LETTER[i];
    label.getPos = () => innerWidth <= 960 ? new THREE.Vector3(-1.7 + i * 1.12, 2.35, 3.2) : new THREE.Vector3(2.55 + i * 0.62, 2.15, 1.9);
  });
  placeLabels();
}

function tryWhole() {
  if (running || demo.active || state.level !== 0) return;
  state.phase = 'whole';
  state.split = false;
  setFeedback(zh() ? '整封信卡在窄城门，过不去。下一步把信拆成 4 个编号包。' : 'The whole letter is stuck in the narrow gate. Next, split it into 4 numbered packets.');
  sound.tone(180, 0.12);
  render();
}
function doSplit() {
  if (running || demo.active || state.level !== 0) return;
  const result = splitLetter(false);
  state.split = true;
  state.packets = result.packets;
  state.phase = 'split';
  setFeedback(zh() ? '信拆成了 1、2、3、4 号包。下一步先点一个骑士，再选驿道。' : 'The letter is now packets 1, 2, 3, and 4. Next, tap a knight, then a route.');
  sound.tone(620, 0.1);
  render();
}
function selectPacket(index) {
  if (running || demo.active || state.level !== 0 || !state.split) return;
  state.selected = index;
  setFeedback(zh() ? (index + 1) + ' 号骑士待命。下一步选择一条驿道。' : 'Knight ' + (index + 1) + ' is ready. Next, choose a route.');
  render();
}
function chooseRoute(index) {
  if (running || demo.active) return;
  if (state.level === 0) {
    if (!state.split) {
      setFeedback(zh() ? '先把信拆成 4 包。下一步再给骑士选路。' : 'Split the letter first. Next, assign routes.');
      render();
      return;
    }
    if (state.selected === null) {
      setFeedback(zh() ? '先点一个数据包，再为它选择驿道。' : 'Choose a packet knight first, then assign a relay route.');
      render();
      return;
    }
    const routeId = ROUTES.split[index].id;
    state.packets = assignRoute(state.packets, state.selected + 1, routeId);
    setFeedback(zh() ? (state.selected + 1) + ' 号记住了“' + ROUTE_NAMES.zh[routeId] + '”。下一步继续安排其他骑士，或吹号出发。' : 'Knight ' + (state.selected + 1) + ' took that route. Next, assign the others or dispatch.');
    state.selected = null;
    render();
    return;
  }
  state.route = index;
  const list = state.level === 1 ? ROUTES.shortest : ROUTES.rescue;
  setFeedback(zh() ? '已选择“' + ROUTE_NAMES.zh[list[index].id] + '”。下一步吹号出发。' : 'Route selected. Next, dispatch.');
  render();
}

function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }
async function moveAlong(mesh, curve, ms) {
  const steps = Math.max(8, Math.round(ms / 40));
  for (let s = 1; s <= steps; s++) {
    const p = curve.getPoint(s / steps);
    mesh.position.set(p.x, 0, p.z);
    mesh.position.y = Math.sin((s / steps) * Math.PI) * 0.06;
    await wait(ms / steps);
  }
}

async function dispatchNow() {
  if (running || demo.active) return;
  if (state.level === 0) return dispatchSplitLevel();
  if (state.level === 1) return dispatchShortest();
  return dispatchRescue();
}

async function dispatchSplitLevel() {
  if (!state.split) {
    setFeedback(zh() ? '还没拆包。下一步先拆成 4 个编号包。' : 'The letter is not split yet. Next, split it into 4 packets.');
    render();
    return;
  }
  const result = dispatchSplit(state.packets);
  if (!result.ok && result.reason === 'unassigned') {
    setFeedback(zh() ? '还有骑士没选驿道。下一步给每个骑士选路。' : 'Some knights still need routes. Next, assign all four.');
    render();
    return;
  }
  if (!result.ok && result.reason === 'crowded') {
    setFeedback(zh() ? '四个骑士挤在同一条路。下一步把包裹分到两条驿道。' : 'The squad is crowding one road. Next, share the packets across both roads.');
    render();
    return;
  }
  running = true;
  highlight = [...new Set(state.packets.map((p) => routeIndexFor(p.route)))];
  setFeedback(zh() ? '骑士带着编号包裹出发了，走过的驿道亮起来。' : 'The knights set off with numbered parcels. Their routes light up.');
  render();
  await Promise.all(state.packets.map((packet, i) => moveAlong(knights[i], roads[routeIndexFor(packet.route)].curve, 900 + i * 80)));
  state.arrival = result.arrival;
  state.delivered = [1, 2, 3, 4];
  state.assembled = reassemble(state.packets);
  state.solved = true;
  if (!state.completed.includes(0)) state.completed.push(0);
  state.unlocked = Math.max(state.unlocked, 1);
  setFeedback(zh()
    ? result.arrival.join('、') + ' 号先后到达。接收端按 1→4 拼回「' + state.assembled + '」。下一步进入下一项任务。'
    : 'Arrival order ' + result.arrival.join(', ') + '. The receiver rebuilt “' + state.assembled + '” by number 1→4. Next mission.');
  running = false;
  saveState();
  render();
}

async function dispatchShortest() {
  if (state.route === null) {
    setFeedback(zh() ? '先选择一条驿道。下一步再吹号出发。' : 'Choose a relay route before sounding the departure horn.');
    render();
    return;
  }
  const result = chooseShortest(state.route);
  highlight = [state.route];
  render();
  if (!result.ok) {
    setFeedback(zh() ? '这条路不是最快。下一步把每段路程和等待时间加起来，再换一条路。' : 'That is not the fastest path. Next, add every segment and delay, then switch routes.');
    sound.tone(180, 0.12);
    return;
  }
  running = true;
  setFeedback(zh() ? '骑士沿选中的驿道出发，路径已高亮。' : 'The knights ride the highlighted route.');
  await Promise.all(knights.map((k, i) => moveAlong(k, roads[state.route].curve, 860 + i * 60)));
  state.delivered = [1, 2, 3, 4];
  state.arrival = [1, 2, 3, 4];
  state.assembled = LETTER.join('');
  state.solved = true;
  if (!state.completed.includes(1)) state.completed.push(1);
  state.unlocked = Math.max(state.unlocked, 2);
  setFeedback(zh() ? '正确！' + result.formula + '，比另外两条更短。下一步进入下一项任务。' : 'Correct! ' + result.formula + ', shorter than the other routes. Next mission.');
  running = false;
  saveState();
  render();
}

async function dispatchRescue() {
  const list = ROUTES.rescue;
  if (state.phase === 'start') {
    if (state.route === null) {
      setFeedback(zh() ? '先选择一条驿道。下一步再吹号出发。' : 'Choose a route, then dispatch.');
      render();
      return;
    }
    const route = list[state.route];
    const started = startRescue(route.id);
    if (!started.ok) {
      setFeedback(zh() ? '这条路拥塞或绕得太远。下一步先走主桥。' : 'That route is congested or too long. Next, start on the main bridge.');
      render();
      return;
    }
    running = true;
    highlight = [routeIndexFor('silver')];
    setFeedback(zh() ? '1、2 号先过桥。' : 'Packets 1 and 2 cross first.');
    render();
    await Promise.all([moveAlong(knights[0], roads[2].curve, 800), moveAlong(knights[1], roads[2].curve, 900)]);
    state.delivered = [1, 2];
    state.arrival = [1, 2];
    state.phase = 'broken';
    highlight = [];
    setFeedback(zh() ? '1、2 号已过桥。主桥坍塌！3 号掉进河里丢了，4 号还在出发地。下一步重传 3 号，并只给没到的包改道。' : 'Packets 1 and 2 crossed. The bridge fell! Packet 3 was lost, and packet 4 is still at the start. Next, resend 3 and reroute only the missing packets.');
    running = false;
    render();
    return;
  }
  if (state.route === null) {
    setFeedback(zh() ? '先给未送达的包选择驿道。' : 'Choose a route for the missing packets.');
    render();
    return;
  }
  const route = list[state.route];
  const result = rerouteMissing(route.id);
  if (!result.ok && result.reason === 'bridge-down') {
    setFeedback(zh() ? '银桥已经断了，骑士安全返回。下一步换一条还能走的路。' : 'The Silver Bridge is down. Next, choose a route that still works.');
    render();
    return;
  }
  if (!result.ok) {
    setFeedback(zh() ? '河谷正在拥塞。下一步换一条还能走的路，只送没到的包。' : 'The valley is congested. Next, choose another open route for the missing packets.');
    render();
    return;
  }
  running = true;
  highlight = [routeIndexFor('pine')];
  setFeedback(zh() ? '重传的 3 号和 4 号沿高亮驿道出发。' : 'Retransmitted packet 3 and packet 4 ride the highlighted route.');
  render();
  knights[2].position.copy(homeSpot(2));
  await Promise.all([moveAlong(knights[2], roads[0].curve, 900), moveAlong(knights[3], roads[0].curve, 980)]);
  state.delivered = [1, 2, 3, 4];
  state.arrival = [1, 2, 4, 3];
  state.assembled = LETTER.join('');
  state.phase = 'done';
  state.solved = true;
  if (!state.completed.includes(2)) state.completed.push(2);
  setFeedback(zh() ? '改道成功！3、4 号到达，接收端按编号补齐「' + state.assembled + '」。' : 'Reroute complete! Packets 3 and 4 arrived, and the receiver filled the numbered gaps.');
  running = false;
  saveState();
  render();
}

function resetLevel(keepFeedback) {
  if (running) return;
  state.split = false;
  state.packets = LETTER.map((glyph, i) => ({ id: i + 1, glyph, route: null }));
  state.selected = null;
  state.route = null;
  state.delivered = [];
  state.arrival = [];
  state.assembled = '';
  state.phase = 'start';
  state.solved = state.completed.includes(state.level);
  highlight = [];
  knights.forEach((k) => { k.userData.busy = false; });
  if (keepFeedback !== true) setFeedback(zh() ? '本次调度已重置。下一步重新安排。' : 'Dispatch reset. Next, plan again.');
  else setFeedback(zh() ? '进入这一关。下一步按任务说明操作。' : 'Level ready. Next, follow the mission.');
  render();
}
function goNext() {
  if (!state.solved || state.level >= 2) return;
  state.level += 1;
  resetLevel(true);
  saveState();
}

const DEMO = {
  zh: [
    { title: '这是一座送信的王国', what: '左边是晨星堡，右边是月桂城。骑士要把一封信送到对岸。', how: '看城堡、驿道和骑士。下一步了解为什么要拆信。' },
    { title: '拆包和编号', what: '整封信太宽，过不了窄城门。拆成小包后，每包都有编号。', how: '可以先点「整封送出」看看，再点「拆成 4 包」。' },
    { title: '不同的驿道', what: '编号包裹可以分给不同的骑士，走不同的路。走过的路会亮起来。', how: '先点一个骑士，再点一条驿道。两条路都要用上。' },
    { title: '按编号重组', what: '包裹不一定按 1、2、3、4 的顺序到达。编号能告诉收信城原来的顺序。', how: '出发后看到达顺序，再看右边按编号拼回的字。' },
    { title: '丢包要重传', what: '桥断或包裹丢失时，已经送到的不用再送。缺的那一包要重传，并改走还能通行的路。', how: '第三关先走主桥。桥断后，只处理没到的包。看完就可以开始玩。' },
  ],
  en: [
    { title: 'A kingdom that sends letters', what: 'Dawnstar is on the left, Laurel City on the right. Knights carry a letter across.', how: 'Look at the castles, roads, and knights. Next, see why the letter is split.' },
    { title: 'Split and number', what: 'The whole letter is too wide for the narrow gate. Each small packet gets a number.', how: 'Try “Send whole letter”, then “Split into 4”.' },
    { title: 'Different routes', what: 'Numbered parcels can take different roads. The road being used lights up.', how: 'Tap a knight, then a route. Use both roads.' },
    { title: 'Rebuild by number', what: 'Packets may arrive out of order. The numbers tell the city the original order.', how: 'After dispatch, compare the arrival order with the rebuilt letters.' },
    { title: 'Lost packets are sent again', what: 'If a bridge falls or a packet is lost, delivered packets stay delivered. Only the missing packet is sent again, on a road that still works.', how: 'In level 3, start on the main bridge. After it falls, handle only the missing packets.' },
  ],
};
function applyDemoStep(i) {
  demo.step = i;
  const step = DEMO[lang][i];
  $('#demoBadge').textContent = (i + 1) + ' / 5';
  $('#demoTitle').textContent = step.title;
  $('#demoWhat').textContent = step.what;
  $('#demoHow').textContent = step.how;
  $('#demoPrevBtn').disabled = i === 0;
  $('#demoNextBtn').textContent = i === 4 ? (zh() ? '开始玩 ✓' : 'Start playing ✓') : (zh() ? '下一步 →' : 'Next →');
  document.querySelectorAll('#demoProgress .demo-seg').forEach((seg, idx) => seg.classList.toggle('is-on', idx <= i));
}
function startDemo() {
  if (running) return;
  demo.active = true;
  demo.snapshot = JSON.parse(JSON.stringify(state));
  $('#demoCard').hidden = false;
  applyDemoStep(0);
  render();
}
function stopDemo() {
  demo.active = false;
  $('#demoCard').hidden = true;
  if (demo.snapshot) state = demo.snapshot;
  demo.snapshot = null;
  render();
}
$('#playAgainBtn').addEventListener('click', () => { state = freshState(); highlight = []; saveState(); render(); });
$('#demoBtn').addEventListener('click', () => demo.active ? stopDemo() : startDemo());
$('#demoCloseBtn').addEventListener('click', stopDemo);
$('#demoPrevBtn').addEventListener('click', () => { if (demo.step > 0) applyDemoStep(demo.step - 1); });
$('#demoNextBtn').addEventListener('click', () => { if (demo.step >= 4) stopDemo(); else applyDemoStep(demo.step + 1); });
$('#soundBtn').addEventListener('click', () => {
  sound.muted = !sound.muted;
  try { localStorage.setItem(SOUND_KEY, sound.muted ? '1' : '0'); } catch {}
  render();
});
$('#langBtn').addEventListener('click', () => window.cool.preferences.toggleLang());
$('#themeBtn').addEventListener('click', () => window.cool.preferences.toggleTheme());
window.cool.bindI18n({
  zh: { doc: '数据包骑士 · KidsLab', back: '返回平台', title: '数据包骑士', guidedDemo: '完整演示' },
  en: { doc: 'Packet Knights · KidsLab', back: 'Back to platform', title: 'Packet Knights', guidedDemo: 'Full demo' },
}, {
  onChange({ lang: nextLang, theme }) {
    lang = nextLang === 'en' ? 'en' : 'zh';
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    $('#langBtn').textContent = lang === 'zh' ? 'EN' : '中';
    $('#themeBtn').textContent = theme === 'light' ? '🌙' : '☀️';
    if (demo.active) applyDemoStep(demo.step);
    render();
  },
});
state.feedback = zh() ? '先试试整封送出，或把信拆成 4 个编号包。' : 'Try the whole letter, or split it into 4 numbered packets.';
resize();
render();
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  sun.rotation.y = now / 4000;
  renderer.render(scene, camera);
  placeLabels();
}
window.addEventListener('resize', resize);
requestAnimationFrame(frame);
