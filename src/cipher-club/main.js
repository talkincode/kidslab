import * as THREE from 'three';
import { ALPHABET, PLAIN, CIPHER_NOTE, DECODE_ANSWERS, DECODE_KEY, FREQUENCIES, LETTER_CHOICES, MAPPING_CHOICES, CRACKED, caesar, checkSeal, checkDecode, checkFrequent, checkMapping } from './model.mjs';

const $ = (s) => document.querySelector(s);
const STORAGE_KEY = 'kidslab.cipher-club';
const SOUND_KEY = 'kidslab.sound.muted';
let lang = 'zh';
const zh = () => lang === 'zh';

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
    gain.gain.exponentialRampToValueAtTime(0.05, now + 0.01);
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
scene.background = new THREE.Color(0x2a2438);
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 160);
const world = new THREE.Group();
scene.add(world);
function mat(color, extra = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.06, ...extra }); }
function box(parent, w, h, d, color, x, y, z, extra) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra));
  m.position.set(x, y, z); parent.add(m); return m;
}
function cylinder(parent, rt, rb, h, color, x, y, z, seg = 24, extra) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color, extra));
  m.position.set(x, y, z); parent.add(m); return m;
}
function sphere(parent, r, color, x, y, z, extra) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat(color, extra));
  m.position.set(x, y, z); parent.add(m); return m;
}
scene.add(new THREE.HemisphereLight(0xfff1d6, 0x3a3048, 1.15));
const keyLight = new THREE.DirectionalLight(0xffe2b0, 1.15);
keyLight.position.set(-2, 8, 6);
scene.add(keyLight);

const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 18), mat(0x6b4a32));
floor.rotation.x = -Math.PI / 2;
world.add(floor);
box(world, 14, 3.4, 0.25, 0x3d3148, -0.2, 1.7, -3.2);
box(world, 6.2, 0.9, 2.4, 0x8a5a36, -0.3, 0.48, 0.8);
box(world, 6.4, 0.1, 2.6, 0xc49258, -0.3, 0.98, 0.8);

function person(parent, x, z, coat, hat, pants) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  for (const lx of [-0.12, 0.12]) {
    cylinder(g, 0.075, 0.08, 0.42, pants || 0x2c3144, lx, 0.28, 0, 10);
    box(g, 0.16, 0.1, 0.26, 0x2a211c, lx, 0.05, 0.05);
  }
  cylinder(g, 0.24, 0.28, 0.58, coat, 0, 0.78, 0, 14);
  box(g, 0.4, 0.14, 0.26, coat, 0, 0.52, 0);
  sphere(g, 0.24, 0xf0c7a0, 0, 1.28, 0);
  sphere(g, 0.035, 0x1d1a22, -0.08, 1.32, 0.2);
  sphere(g, 0.035, 0x1d1a22, 0.08, 1.32, 0.2);
  cylinder(g, 0.28, 0.28, 0.08, hat, 0, 1.5, 0, 14);
  cylinder(g, 0.16, 0.17, 0.14, hat, 0, 1.6, 0, 12);
  const armL = cylinder(g, 0.06, 0.065, 0.46, coat, -0.32, 0.82, 0.02, 10);
  armL.rotation.z = 0.35;
  const armR = cylinder(g, 0.06, 0.065, 0.46, coat, 0.32, 0.82, 0.02, 10);
  armR.rotation.z = -0.35;
  sphere(g, 0.07, 0xf0c7a0, -0.4, 0.6, 0.04);
  sphere(g, 0.07, 0xf0c7a0, 0.4, 0.6, 0.04);
  parent.add(g);
  return g;
}
const member = person(world, -3.5, 2.3, 0x3d5a80, 0x1d2c44, 0x243044);
box(member, 0.18, 0.42, 0.05, 0xf4efe6, 0, 0.82, 0.2);
box(member, 0.1, 0.22, 0.04, 0x8a3d4a, 0, 0.78, 0.24);
box(member, 0.42, 0.28, 0.06, 0xf4efe6, 0.62, 0.48, 0.16);
const friend = person(world, 3.4, 2.35, 0x8a3d4a, 0x4a2030, 0x3a2a32);
box(friend, 0.36, 0.28, 0.08, 0xf4e2b8, 0.48, 0.58, 0.12);

const wheel = new THREE.Group();
wheel.position.set(-0.2, 3.05, -0.55);
world.add(wheel);
const outer = cylinder(wheel, 1.85, 1.85, 0.12, 0xd9c7a2, 0, 0, 0, 48);
outer.rotation.x = Math.PI / 2;
const innerRing = new THREE.Group();
wheel.add(innerRing);
const inner = cylinder(innerRing, 1.22, 1.22, 0.14, 0xf3e6c8, 0, 0, 0.04, 48);
inner.rotation.x = Math.PI / 2;
cylinder(wheel, 0.28, 0.28, 0.2, 0xb5523a, 0, 0, 0.12, 20).rotation.x = Math.PI / 2;

const letterTex = {};
function letterTexture(letter, bg, fg) {
  const k = letter + bg;
  if (letterTex[k]) return letterTex[k];
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = fg;
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 32, 36);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  letterTex[k] = tex;
  return tex;
}
for (let i = 0; i < 26; i++) {
  const a = (i / 26) * Math.PI * 2 - Math.PI / 2;
  const outerTile = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.32), new THREE.MeshBasicMaterial({ map: letterTexture(ALPHABET[i], '#efe2c4', '#3a2a1c') }));
  outerTile.position.set(Math.cos(a) * 1.55, -Math.sin(a) * 1.55, 0.08);
  wheel.add(outerTile);
  const innerTile = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.28), new THREE.MeshBasicMaterial({ map: letterTexture(ALPHABET[i], '#fff8ea', '#8a3d2a') }));
  innerTile.position.set(Math.cos(a) * 0.86, -Math.sin(a) * 0.86, 0.13);
  innerRing.add(innerTile);
  innerTile.userData.inner = true;
}
box(world, 1.6, 0.7, 0.08, 0xf7f1e4, -2.3, 1.35, 1.5);
box(world, 1.4, 0.55, 0.08, 0xf4e2b8, 3.05, 1.32, 1.7);
cylinder(world, 0.18, 0.22, 0.42, 0x3f6f9a, 3.8, 0.24, 0.6, 12);
box(world, 0.28, 1.3, 0.22, 0x6b4226, -0.2, 1.6, -0.7);
// club room
box(world, 2.2, 2.4, 0.35, 0x6b4226, -4.6, 1.5, -2.7);
for (const y of [0.7, 1.4, 2.1]) box(world, 2.0, 0.06, 0.32, 0x8d5a36, -4.6, y, -2.55);
for (const [x,y,c] of [[-5.3,0.95,0xb5523a],[-5.0,0.95,0x3d5a80],[-4.7,0.95,0xc9a36a],[-4.4,0.95,0x2f6f8f],[-5.2,1.65,0x8a3d4a],[-4.85,1.65,0xd9c7a2],[-4.5,1.65,0x3f6f9a],[-5.15,2.35,0xc46a3a],[-4.75,2.35,0x6b8f4a]]) box(world, 0.22, 0.42, 0.22, c, x, y, -2.5);
box(world, 2.4, 1.5, 0.08, 0x24382c, 3.6, 2.3, -2.9);
box(world, 2.55, 1.65, 0.05, 0x6b4226, 3.6, 2.3, -2.96);
const freqCanvas = document.createElement('canvas');
freqCanvas.width = 256; freqCanvas.height = 160;
const fctx = freqCanvas.getContext('2d');
fctx.fillStyle = '#24382c'; fctx.fillRect(0,0,256,160);
fctx.fillStyle = '#f4efe6'; fctx.font = '20px sans-serif';
[['H',90],['V',36],['W',36],['P',26],['K',18]].forEach((item, i) => {
  fctx.fillRect(28 + i*42, 130 - item[1], 24, item[1]);
  fctx.fillText(item[0], 32 + i*42, 150);
});
const freqTex = new THREE.CanvasTexture(freqCanvas);
freqTex.colorSpace = THREE.SRGBColorSpace;
const chart = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.35), new THREE.MeshBasicMaterial({ map: freqTex }));
chart.position.set(3.6, 2.3, -2.84);
world.add(chart);
cylinder(world, 0.08, 0.1, 0.7, 0xc9a36a, 2.3, 1.4, 1.15, 10);
sphere(world, 0.22, 0xffe2a0, 2.3, 1.85, 1.15, { emissive: 0xffc56a, emissiveIntensity: 0.6 });


const labels = [];
function addLabel() {
  const node = document.createElement('div');
  node.className = 'scene-label';
  $('#labels').append(node);
  const label = { node, getPos: () => new THREE.Vector3(), visible: true };
  labels.push(label);
  return label;
}
const wheelLabel = addLabel();
const keyLabel = addLabel();
const memberLabel = addLabel();
const noteLabel = addLabel();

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
    let best = { x: a.x, y: a.y - h / 2 - 6, w, h };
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
  const dir = new THREE.Vector3(0.04, 0.22, 1).normalize();
  const pts = [];
  const push = (x, y, z) => pts.push(new THREE.Vector3(x, y, z));
  push(-4.4, 0.1, 2.6); push(4.3, 0.1, 2.6); push(-2.3, 4.6, -0.4); push(1.9, 4.6, -0.4); push(-0.2, 1.1, 1.6);
  const target = new THREE.Vector3(-0.2, portrait ? 1.9 : 2.0, 0.2);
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
  setDist(high);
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

function freshState() {
  return { level: 0, unlocked: 0, completed: [], key: 0, solved: false, freqPicked: false, mapped: false, feedback: '' };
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
    try { localStorage.setItem('kidslab.progress.cipher-club', JSON.stringify({ status: 'completed' })); } catch {}
    window.cool?.complete?.();
  }
}
function setFeedback(text) { state.feedback = text; $('#status').textContent = text; }
let demo = { active: false, step: 0, snapshot: null };
function button(text, attrs, cls = 'secondary') {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = cls;
  b.textContent = text;
  Object.entries(attrs || {}).forEach(([k, v]) => b.setAttribute(k, v));
  return b;
}

const MISSIONS = {
  zh: [
    { kicker: '第 1 关', title: '把转盘调到钥匙 3，封好第一张纸条', prompt: '外圈是明文，内圈是密文。钥匙 3 表示每个字母向后移动 3 位，Z 之后绕回 A。' },
    { kicker: '第 2 关', title: '倒转钥匙 5，找回集合地点', prompt: '密文 HQZG WTTR 是用钥匙 5 加密的。解密要向相反方向移动 5 位，再选出还原后的纸条。' },
    { kicker: '第 3 关', title: '没有钥匙时，用字母频率找线索', prompt: '这段密文里 H 出现最多。若它对应英文里常见的 E，就能倒推出钥匙。短文本的频率会有波动。' },
  ],
  en: [
    { kicker: 'Level 1', title: 'Set the wheel to key 3 and seal the first note', prompt: 'The outer ring is plaintext and the inner ring is ciphertext. Key 3 shifts each letter forward by 3, wrapping after Z.' },
    { kicker: 'Level 2', title: 'Reverse key 5 and find the meeting place', prompt: 'HQZG WTTR was encrypted with key 5. Decrypt by moving backward 5, then choose the restored note.' },
    { kicker: 'Level 3', title: 'Use letter frequency when the key is missing', prompt: 'H appears most in this ciphertext. If it stands for the common English letter E, the key can be inferred. Short texts vary.' },
  ],
};
const DEMO = {
  zh: [
    { title: '这是课桌后的密码社', what: '社员用一个可以转动的密码轮，把纸条上的字母换成别的字母。', how: '先看密码轮、社员和桌上的纸条。下一步看内外两圈字母。' },
    { title: '密码轮有内外两圈', what: '外圈是原来的字母，内圈是替换后的字母。转动内圈，对齐关系就会改变。', how: '点“钥匙加一”或“钥匙减一”，内圈会跟着转。' },
    { title: '钥匙就是移动的位数', what: '钥匙 3 把 A 换成 D，把 M 换成 P。走到 Z 以后会绕回 A。', how: '第一关把钥匙调到 3，再封好纸条。不对可以继续转。' },
    { title: '解密要倒着转', what: '加密向前移，解密就用同一个钥匙向后移。', how: '第二关密文用的是钥匙 5。倒转以后选出还原的地点。' },
    { title: '没有钥匙也能找线索', what: '替换密码会留下字母出现次数的痕迹。出现最多的字母可以先猜成常见字母，但短文本不一定如此。', how: '第三关先找出现最多的字母，再判断它对应谁。看完就可以开始玩。' },
  ],
  en: [
    { title: 'This is the cipher club', what: 'Members use a turning cipher wheel to replace letters on a note.', how: 'Look at the wheel, the members, and the notes. Next, see the two rings.' },
    { title: 'The wheel has two rings', what: 'The outer ring is the original letter. The inner ring is the replacement.', how: 'Use key up or key down and the inner ring turns.' },
    { title: 'The key is the shift', what: 'Key 3 turns A into D and M into P. After Z it wraps back to A.', how: 'Level 1 sets the key to 3, then seals the note.' },
    { title: 'Decryption turns backward', what: 'Encryption moves forward. Decryption moves back by the same key.', how: 'Level 2 uses key 5. Reverse it and choose the restored place.' },
    { title: 'A missing key can still leave clues', what: 'A substitution keeps letter counts. The most frequent letter can be guessed, but short texts vary.', how: 'Level 3 finds the most frequent letter, then maps it. Then you can start.' },
  ],
};

function shownKey() {
  if (state.level === 1) return DECODE_KEY;
  if (state.level === 2) return state.mapped ? 3 : 0;
  return state.key;
}
function paintWheel() {
  wheel.scale.setScalar(innerWidth <= 960 ? 1.42 : 1);
  innerRing.children.forEach((child) => { if (child.userData.inner) child.scale.setScalar(innerWidth <= 960 ? 1.45 : 1); });
  const key = shownKey();
  innerRing.rotation.z = -(key / 26) * Math.PI * 2;
}

function renderPanel() {
  const actions = $('#actions');
  const choices = $('#choiceList');
  actions.innerHTML = '';
  choices.innerHTML = '';
  $('#orderList').innerHTML = '';
  if (state.level === 0) {
    const down = button(zh() ? '钥匙减一' : 'Key −1', { id: 'keyDownBtn' });
    down.addEventListener('click', () => rotateKey(-1));
    const up = button(zh() ? '钥匙加一' : 'Key +1', { id: 'keyUpBtn' });
    up.addEventListener('click', () => rotateKey(1));
    const seal = button(zh() ? '封好纸条' : 'Seal note', { id: 'sealBtn' }, 'action');
    seal.addEventListener('click', sealNote);
    actions.append(down, up, seal);
    const keyChip = button((zh() ? '钥匙 ' : 'Key ') + state.key, { id: 'keyValue' });
    keyChip.disabled = true;
    choices.append(keyChip);
  } else if (state.level === 1) {
    DECODE_ANSWERS.forEach((answer) => {
      const b = button(answer, { 'data-answer': answer });
      b.addEventListener('click', () => choosePlaintext(answer));
      choices.append(b);
    });
  } else if (!state.freqPicked) {
    LETTER_CHOICES.forEach((letter) => {
      const b = button(letter, { 'data-letter': letter });
      b.addEventListener('click', () => chooseFrequent(letter));
      choices.append(b);
    });
  } else if (!state.mapped) {
    MAPPING_CHOICES.forEach((choice) => {
      const b = button(choice, { 'data-map': choice });
      b.addEventListener('click', () => chooseMapping(choice));
      choices.append(b);
    });
  } else {
    const crack = button(zh() ? '用推断的钥匙 3 破译' : 'Crack with key 3', { id: 'crackBtn' }, 'action');
    crack.addEventListener('click', crackMessage);
    actions.append(crack);
  }
  const reset = button(zh() ? '重新开始' : 'Restart', { id: 'resetBtn' });
  reset.addEventListener('click', () => resetLevel());
  const next = button(zh() ? '下一张' : 'Next note', { id: 'nextBtn' }, 'action');
  next.hidden = !(state.solved && state.level < 2);
  next.addEventListener('click', goNext);
  actions.append(reset, next);
}

function renderNav() {
  const nav = $('#missionNav');
  nav.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const b = button(String(i + 1), { 'data-level': String(i) }, 'mission-btn');
    if (i === state.level) b.classList.add('is-current');
    if (state.completed.includes(i)) b.classList.add('is-done');
    b.disabled = i > state.unlocked;
    b.addEventListener('click', () => {
      if (demo.active || i > state.unlocked) return;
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
  $('#status').textContent = state.feedback || (zh() ? '转动密码轮，把钥匙调到 3。' : 'Turn the cipher wheel to key 3.');
  const key = shownKey();
  $('#readA').textContent = String(key);
  if (state.level === 0) {
    $('#readB').textContent = PLAIN;
    $('#readC').textContent = caesar(PLAIN, key);
  } else if (state.level === 1) {
    $('#readB').textContent = state.solved ? 'CLUB ROOM' : CIPHER_NOTE;
    $('#readC').textContent = CIPHER_NOTE;
  } else {
    $('#readB').textContent = state.solved ? CRACKED : 'H 11';
    $('#readC').textContent = state.mapped ? '3' : '—';
  }
  $('#readALabel').textContent = zh() ? '钥匙' : 'Key';
  $('#readBLabel').textContent = state.level === 0 ? (zh() ? '明文' : 'Plain') : (zh() ? '纸条' : 'Note');
  $('#readCLabel').textContent = zh() ? '密文' : 'Cipher';
  $('#soundBtn').textContent = sound.muted ? '🔇' : '🔊';
  $('#finale').hidden = !(state.completed.includes(2) && state.level === 2 && state.solved && !demo.active);
  $('#finalTitle').textContent = zh() ? '秘密纸条全部读懂了！' : 'Every secret note is readable!';
  $('#finalText').textContent = zh() ? '凯撒密码按固定位移替换字母，并在末尾绕回开头。知道钥匙就能倒转解密。没有钥匙时，字母频率可以提供线索。' : 'A Caesar cipher shifts letters by a fixed key and wraps around. The same key reversed decrypts it. Letter frequency can help when the key is missing.';
  renderPanel();
  renderNav();
  paintWheel();
  wheelLabel.visible = true;
  wheelLabel.node.textContent = zh() ? '密码轮' : 'Cipher wheel';
  wheelLabel.getPos = () => new THREE.Vector3(-0.2, 5.05, -0.55);
  keyLabel.visible = true;
  keyLabel.node.textContent = (zh() ? '钥匙 ' : 'Key ') + key;
  keyLabel.getPos = () => new THREE.Vector3(-0.2, 3.05, -0.2);
  memberLabel.visible = true;
  memberLabel.node.textContent = zh() ? '社员' : 'Member';
  memberLabel.getPos = () => member.position.clone().add(new THREE.Vector3(0, 1.7, 0));
  noteLabel.visible = true;
  noteLabel.node.textContent = state.level === 0 ? PLAIN : state.level === 1 ? CIPHER_NOTE : (zh() ? '频率 H 11' : 'H × 11');
  noteLabel.getPos = () => new THREE.Vector3(3.2, 1.15, 1.9);
  placeLabels();
}

function rotateKey(delta) {
  if (demo.active || state.level !== 0 || state.solved) return;
  state.key = (state.key + delta + 26) % 26;
  setFeedback(zh() ? '钥匙现在是 ' + state.key + '，明文 ' + PLAIN + ' 变成 ' + caesar(PLAIN, state.key) + '。下一步继续转，或封好纸条。' : 'The key is ' + state.key + '. ' + PLAIN + ' becomes ' + caesar(PLAIN, state.key) + '.');
  sound.tone(360, 0.05);
  render();
}
function sealNote() {
  if (demo.active || state.level !== 0 || state.solved) return;
  const result = checkSeal(state.key);
  if (!result.ok) {
    setFeedback(zh() ? '钥匙还没对上。社团徽章写着 3，再转一次。' : 'The key is not aligned yet. The club badge says 3. Turn it again.');
    sound.tone(180, 0.12);
    render();
    return;
  }
  finishLevel(zh() ? '纸条封好了：PHHW DW WUHH。每个字母都向后移动了 3 位。下一步进入下一张。' : 'The note is sealed: PHHW DW WUHH. Next note.');
}
function choosePlaintext(answer) {
  if (demo.active || state.level !== 1 || state.solved) return;
  const result = checkDecode(answer);
  if (!result.ok) {
    setFeedback(zh() ? answer + ' 没有还原这张密文。把每个字母向前倒回 5 位，再选一次。' : answer + ' does not restore this cipher. Shift each letter back by 5 and choose again.');
    sound.tone(180, 0.12);
    render();
    return;
  }
  finishLevel(zh() ? '倒转钥匙 5，得到 CLUB ROOM。下一步进入下一张。' : 'Reversing key 5 gives CLUB ROOM. Next note.');
}
function chooseFrequent(letter) {
  if (demo.active || state.level !== 2 || state.solved) return;
  if (!checkFrequent(letter).ok) {
    setFeedback(zh() ? letter + ' 不是这段密文里出现最多的字母。看看频率，再选一次。' : letter + ' is not the most frequent letter here. Check the counts and choose again.');
    sound.tone(180, 0.12);
    render();
    return;
  }
  state.freqPicked = true;
  setFeedback(zh() ? 'H 出现了 11 次，是这段里最多的。下一步猜它对应哪个明文。' : 'H appears 11 times, the most here. Next, guess its plaintext letter.');
  render();
}
function chooseMapping(choice) {
  if (demo.active || state.level !== 2 || !state.freqPicked || state.mapped) return;
  if (!checkMapping(choice).ok) {
    setFeedback(zh() ? choice + ' 对不上这段样本。若 H 对应常见字母，再想一想移动了几位。' : choice + ' does not fit this sample. If H stands for a common letter, count the shift again.');
    sound.tone(180, 0.12);
    render();
    return;
  }
  state.mapped = true;
  setFeedback(zh() ? '若 H 对应 E，字母向回移动 3 位，钥匙是 3。下一步用这把钥匙破译。' : 'If H maps to E, letters move back 3, so the key is 3. Next, crack the message.');
  render();
}
function crackMessage() {
  if (demo.active || state.level !== 2 || !state.mapped || state.solved) return;
  finishLevel(zh() ? '破译结果：' + CRACKED : 'Cracked: ' + CRACKED);
}
function finishLevel(message) {
  state.solved = true;
  if (!state.completed.includes(state.level)) state.completed.push(state.level);
  state.unlocked = Math.max(state.unlocked, Math.min(2, state.level + 1));
  setFeedback(message);
  saveState();
  sound.tone(640, 0.12);
  render();
}
function resetLevel(keep) {
  state.key = 0;
  state.solved = state.completed.includes(state.level);
  state.freqPicked = false;
  state.mapped = false;
  setFeedback(keep === true ? (zh() ? '进入这一张。下一步按任务说明操作。' : 'Note ready. Next, follow the task.') : (zh() ? '这一张重新开始。下一步转动密码轮。' : 'Note reset. Next, turn the wheel.'));
  render();
}
function goNext() {
  if (!state.solved || state.level >= 2) return;
  state.level += 1;
  state.unlocked = Math.max(state.unlocked, state.level);
  resetLevel(true);
  saveState();
}
function startDemo() {
  demo.active = true;
  demo.snapshot = JSON.parse(JSON.stringify(state));
  $('#demoCard').hidden = false;
  applyDemoStep(0);
}
function stopDemo() {
  demo.active = false;
  $('#demoCard').hidden = true;
  if (demo.snapshot) state = demo.snapshot;
  demo.snapshot = null;
  render();
}
function applyDemoStep(i) {
  demo.step = i;
  const step = DEMO[lang][i];
  $('#demoBadge').textContent = (i + 1) + ' / 5';
  $('#demoTitle').textContent = step.title;
  $('#demoWhat').textContent = step.what;
  $('#demoHow').textContent = step.how;
  $('#demoPrevBtn').disabled = i === 0;
  $('#demoNextBtn').textContent = i >= 4 ? (zh() ? '开始玩' : 'Start') : (zh() ? '下一步 →' : 'Next →');
  document.querySelectorAll('#demoProgress .demo-seg').forEach((seg, n) => seg.classList.toggle('is-on', n <= i));
  state.level = i >= 4 ? 2 : i >= 3 ? 1 : 0;
  state.key = i >= 2 ? 3 : 0;
  state.solved = false;
  state.freqPicked = false;
  state.mapped = false;
  render();
}
$('#playAgainBtn').addEventListener('click', () => { state = freshState(); saveState(); render(); });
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
  zh: { doc: '密码社 · KidsLab', back: '返回平台', title: '密码社', guidedDemo: '完整演示' },
  en: { doc: 'Cipher Club · KidsLab', back: 'Back to platform', title: 'Cipher Club', guidedDemo: 'Full demo' },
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
state.feedback = zh() ? '转动密码轮，把钥匙调到 3。' : 'Turn the cipher wheel to key 3.';
resize();
render();
function frame() {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  renderer.render(scene, camera);
  placeLabels();
}
window.addEventListener('resize', resize);
requestAnimationFrame(frame);
