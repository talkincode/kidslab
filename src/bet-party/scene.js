import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const canvas = document.querySelector('#stage');
const nogl = document.querySelector('#nogl');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); }
catch { if (nogl) nogl.hidden = false; }
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 90);
const controls = renderer ? new OrbitControls(camera, canvas) : null;
if (controls) {
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.enablePan = false;
  controls.minDistance = 6;
  controls.maxDistance = 28;
}
function detectSoftware() {
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const raw = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return /swiftshader|llvmpipe|software|mesa offscreen/i.test(String(raw || ''));
  } catch { return false; }
}
const softwareGL = renderer ? detectSoftware() : false;
if (renderer) {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  if (!softwareGL) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  }
}
scene.background = new THREE.Color(0x2a1840);
scene.add(new THREE.HemisphereLight(0xffe6f2, 0x3a2458, 1.05));
const key = new THREE.DirectionalLight(0xfff1d0, 1.15);
key.position.set(4, 9, 6);
scene.add(key);

const floor = new THREE.Mesh(new THREE.CircleGeometry(16, 40), new THREE.MeshStandardMaterial({ color: 0x5a3a78, roughness: 0.8 }));
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.4;
scene.add(floor);
const table = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.5, 0.4, 40), new THREE.MeshStandardMaterial({ color: 0x8d5a3a, roughness: 0.6 }));
table.position.y = -0.15;
scene.add(table);

const wizard = new THREE.Group();
const robe = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.8, 16), new THREE.MeshStandardMaterial({ color: 0x5b3d9a, roughness: 0.5 }));
robe.position.y = 0.9;
const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 12), new THREE.MeshStandardMaterial({ color: 0xf1c7a1 }));
head.position.y = 1.9;
const hat = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.9, 12), new THREE.MeshStandardMaterial({ color: 0x2c1b4a }));
hat.position.y = 2.45;
wizard.add(robe, head, hat);
wizard.position.set(-2.6, 0.05, 4.0);
scene.add(wizard);

const drawerRoot = new THREE.Group();
scene.add(drawerRoot);
let drawerMeshes = [];
let built = '';

function labelSprite(text) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#fff8e8';
  g.font = '700 36px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 64, 34);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
  sp.scale.set(0.7, 0.35, 1);
  return sp;
}

function rebuild(count) {
  drawerMeshes.forEach((m) => drawerRoot.remove(m));
  drawerMeshes = [];
  const cols = count > 16 ? 7 : count > 12 ? 6 : 4;
  for (let i = 0; i < count; i += 1) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const g = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.7, 0.9), new THREE.MeshStandardMaterial({ color: 0xc48a4a, roughness: 0.55 }));
    box.position.y = 0.35;
    const front = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.52, 0.08), new THREE.MeshStandardMaterial({ color: 0xe2b56a }));
    front.position.set(0, 0.36, 0.46);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf2d27a, metalness: 0.4 }));
    knob.position.set(0, 0.36, 0.54);
    g.add(box, front, knob);
    const label = labelSprite(String(i + 1));
    label.position.set(0, 0.95, 0.2);
    g.add(label);
    g.position.set((col - (cols - 1) / 2) * 1.35, 0.05, (row - 1) * 1.15);
    g.userData.drawer = i;
    drawerRoot.add(g);
    drawerMeshes.push(g);
  }
  built = String(count);
}

const guestGeo = new THREE.SphereGeometry(0.16, 10, 8);
function sync() {
  const api = window.__BET_PARTY__;
  if (!api) return;
  const st = api.getState();
  if (built !== String(st.drawers)) rebuild(st.drawers);
  drawerMeshes.forEach((g, i) => {
    const count = st.counts[i] || 0;
    [...g.children].filter((c) => c.userData.guest).forEach((c) => g.remove(c));
    for (let k = 0; k < Math.min(count, 6); k += 1) {
      const guest = new THREE.Mesh(guestGeo, new THREE.MeshStandardMaterial({ color: [0xef6f6c, 0xf2c14e, 0x5ec2b7, 0x6c8cff, 0xd98cff][k % 5] }));
      guest.position.set(-0.3 + (k % 3) * 0.28, 0.82 + Math.floor(k / 3) * 0.28, 0.05);
      guest.userData.guest = true;
      g.add(guest);
    }
    g.children[0].material.emissive = new THREE.Color(st.collideIndex === i ? 0x882200 : 0x000000);
  });
  const portrait = camera.aspect < 0.85;
  drawerRoot.scale.setScalar(st.drawers > 16 ? (portrait ? 0.62 : 0.78) : (portrait ? 0.78 : 1));
  drawerRoot.position.set(portrait ? 0 : -0.4, 0, portrait ? 0.2 : 0);
}

function setCam(name) {
  const portrait = camera.aspect < 0.85;
  const presets = portrait ? {
    hero: { pos: [-0.4, 13.2, 13.4], look: [-0.6, 0.2, 0.4] },
    map: { pos: [0, 8, 8], look: [0, 0.4, 0] },
    paint: { pos: [-3, 5, 7], look: [-4, 1, 1] },
    top: { pos: [0, 16, 0.2], look: [0, 0, 0] },
  } : {
    hero: { pos: [0.2, 8.4, 10.2], look: [-0.6, 0.4, 0] },
    map: { pos: [0, 6.5, 7.4], look: [-0.3, 0.4, 0] },
    paint: { pos: [-4, 4.5, 6], look: [-5, 1.2, 1.4] },
    top: { pos: [0, 14, 0.3], look: [0, 0, 0] },
  };
  const p = presets[name] || presets.hero;
  camera.position.set(...p.pos);
  if (controls) { controls.target.set(...p.look); controls.update(); }
  else camera.lookAt(...p.look);
}
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  if (!renderer) return;
  renderer.setPixelRatio(softwareGL ? 1 : Math.min(2, devicePixelRatio || 1));
  renderer.setSize(innerWidth, innerHeight, false);
  setCam(document.querySelector('.cam-btn.is-active')?.dataset.cam || 'hero');
}
resize();
addEventListener('resize', resize);
document.querySelector('#camPresets')?.addEventListener('click', (e) => {
  const b = e.target.closest('.cam-btn');
  if (!b) return;
  document.querySelectorAll('.cam-btn').forEach((x) => x.classList.toggle('is-active', x === b));
  setCam(b.dataset.cam);
});

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let down = null;
canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6 || !renderer) return;
  if (!document.querySelector('#demoCard')?.hidden) return;
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(drawerMeshes, true);
  if (!hits[0]) return;
  let obj = hits[0].object;
  while (obj && obj.userData.drawer === undefined) obj = obj.parent;
  if (obj) window.__BET_PARTY__?.place(obj.userData.drawer);
});

const demo = { active: false, step: 0, saved: null };
const demoCard = document.querySelector('#demoCard');
const steps = {
  zh: [
    ['第 1 步：这是什么', '这是一场派对赌局。桌上的抽屉代表月份、袜子颜色或字母。', '拖空白处转动桌子。点「完整演示」可以重看。'],
    ['第 2 步：先请客人', '点「请来下一位」，下一位客人或袜子才会等你安排。', '没请来就点抽屉，会提醒你先邀请。'],
    ['第 3 步：放进抽屉', '点一个抽屉，把这一位放进去。尽量让每个抽屉先只有一位。', '12 个月份都放满且各不相同，就是最坏情况。'],
    ['第 4 步：第 13 位', '抽屉只有 12 个。第 13 位无论放哪，都会和已有的一位撞上同月。', '这就是抽屉原理：n 个抽屉放 n+1 只，至少一格有两只。'],
    ['第 5 步：稳赢数', '后面的赌局要你说出稳赢数：抽屉数 × (要保证的相同数 − 1) + 1。', '说对了，派对会自动演示最坏情况。退出演示后从第一局开始。'],
  ],
  en: [
    ['Step 1: What is this', 'This is a party bet. Drawers stand for months, sock colors, or letters.', 'Drag empty space to orbit. Tap Guided demo to watch again.'],
    ['Step 2: Invite a guest', 'Tap Invite next before placing someone in a drawer.', 'If nobody is waiting, the drawer asks you to invite first.'],
    ['Step 3: Fill the drawers', 'Tap a drawer to seat the guest. Try to keep one guest in each drawer.', 'Twelve different months is the worst case before a repeat.'],
    ['Step 4: The 13th guest', 'There are only 12 months. The 13th guest must share a month.', 'That is the pigeonhole principle.'],
    ['Step 5: The sure number', 'Later bets ask for the sure number: drawers × (needed matches − 1) + 1.', 'A correct bet plays the worst case automatically.'],
  ],
};
function lang() { return document.documentElement.lang.startsWith('en') ? 'en' : 'zh'; }
function paintDemo() {
  const list = steps[lang()];
  const s = list[demo.step];
  document.querySelector('#demoBadge').textContent = (demo.step + 1) + ' / ' + list.length;
  document.querySelector('#demoTitle').textContent = s[0];
  document.querySelector('#demoWhat').textContent = s[1];
  document.querySelector('#demoHow').textContent = s[2];
  document.querySelector('#demoPrevBtn').disabled = demo.step === 0;
}
function snapshot() {
  const st = window.__BET_PARTY__?.getState();
  return st ? JSON.parse(JSON.stringify(st)) : null;
}
document.querySelector('#demoBtn')?.addEventListener('click', () => {
  if (demo.active) { stopDemo(); return; }
  demo.saved = snapshot();
  demo.active = true;
  demo.step = 0;
  demoCard.hidden = false;
  document.querySelector('#sidePanel')?.classList.remove('is-open');
  paintDemo();
});
function stopDemo() {
  demo.active = false;
  demoCard.hidden = true;
}
document.querySelector('#demoCloseBtn')?.addEventListener('click', stopDemo);
document.querySelector('#demoPrevBtn')?.addEventListener('click', () => { if (demo.step > 0) { demo.step -= 1; paintDemo(); } });
document.querySelector('#demoNextBtn')?.addEventListener('click', () => { if (demo.step >= 4) stopDemo(); else { demo.step += 1; paintDemo(); } });
document.querySelector('#panelToggleBtn')?.addEventListener('click', () => {
  const panel = document.querySelector('#sidePanel');
  const open = !panel.classList.contains('is-open');
  panel.classList.toggle('is-open', open);
  document.querySelector('#panelToggleBtn').setAttribute('aria-expanded', String(open));
});
document.querySelector('#panelCloseBtn')?.addEventListener('click', () => {
  document.querySelector('#sidePanel').classList.remove('is-open');
  document.querySelector('#panelToggleBtn').setAttribute('aria-expanded', 'false');
});

function frame() {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  sync();
  controls?.update();
  renderer.render(scene, camera);
}
frame();
const LABELS = {
  zh: { guidedDemo: '完整演示', controls: '赌台', room: '赌局', picked: '已放', foldsHud: '抽屉', camHero: '全景', camMap: '抽屉', camPaint: '魔法师', camTop: '俯瞰', camHint: '先请来一位 · 再点抽屉放下 · 拖空白处转动派对桌', demoWhatTag: '这是什么', demoHowTag: '怎么玩', demoPrev: '上一步', demoNext: '下一步', invite: '请来下一位' },
  en: { guidedDemo: 'Guided demo', controls: 'Desk', room: 'Bet', picked: 'Placed', foldsHud: 'Drawers', camHero: 'Overview', camMap: 'Drawers', camPaint: 'Wizard', camTop: 'Top', camHint: 'Invite next, then tap a drawer · Drag empty space to orbit', demoWhatTag: 'What is this', demoHowTag: 'How to play', demoPrev: 'Back', demoNext: 'Next', invite: 'Invite next' },
};
function paintLabels() {
  const dict = LABELS[lang()];
  document.querySelectorAll('[data-t]').forEach((node) => {
    if (dict[node.dataset.t]) node.textContent = dict[node.dataset.t];
  });
}
paintLabels();
setInterval(paintLabels, 400);
