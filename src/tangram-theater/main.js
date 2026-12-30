import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import {
  PIECE_DEFS, COLORS, homePose, targetPose, transformedPoints, pointInPolygon,
  snapMatches, pieceScale, normalizeAngle,
} from './model.mjs';

const I18N = {
  zh: {
    doc: '七巧板皮影戏 · KidsLab', back: '返回平台', title: '七巧板皮影戏',
    demoStart: '完整演示', controls: '木片桌', workbench: '后台木片桌',
    eyebrow: '今晚演出：狐狸过河', progress: '归位', act: '幕', pieceHud: '木片',
    turnLeft: '左转', turnRight: '右转', flip: '翻面', hint: '灯笼提示：帮我放一块',
    reset: '重开本幕', camHero: '全景', camStage: '戏台', camPieces: '木片', camTop: '俯瞰',
    camHint: '拖动木片拼进剪影 · 拖空白处转动戏台 · 左转、右转或翻面后再放下',
    demoWhatTag: '这是什么', demoHowTag: '怎么玩', demoPrev: '上一步', demoNext: '下一步', demoFinish: '开始拼',
    intro: '拖住木片送到同形剪影。方向不对，就转一转！',
    selected: (name) => '已拿起' + name + '。拖到发光轮廓里；需要时先旋转或翻面。',
    wrong: '还没对上剪影。木片回到后台了，看看位置和方向再试一次！',
    correct: (name, count) => name + '稳稳归位！还差 ' + (7 - count) + ' 块。',
    lastPiece: '最后一块归位——剪影醒过来了！',
    locked: '先演完前一幕，后面的角色才会登场。',
    hintPlaced: (name) => '灯笼照亮了' + name + '的位置。观察它怎样滑动、转向，再放下一块！',
    resetDone: '这一幕重新布景。七块木片都回到后台啦！',
    completedScene: '这一幕已经演完，可以重玩或继续后面的故事。',
    pieces: ['大三角一', '大三角二', '中三角', '小三角一', '小三角二', '正方形', '平行四边形'],
    scenes: [
      { tab: '第一幕 · 桥', mission: '第一幕缺一座桥。把七块木片都送进发光剪影，故事才能继续！', title: '桥架起来了！', text: '七块木片没有变大或缩小，只是滑动、转向和翻面，就组成了新的轮廓。', art: '🦊🌉' },
      { tab: '第二幕 · 狐狸', mission: '桥有了，主角却没登台。拼出狐狸，让它踩着月光过河！', title: '狐狸抖抖尾巴，活了！', text: '同一组图形换了位置和方向，就从一座桥变成了狐狸。分开看是木片，合起来就是角色。', art: '🌙🦊' },
      { tab: '第三幕 · 大雁', mission: '河对岸传来翅膀声。最后拼出大雁，为狐狸引路回家！', title: '三幕皮影戏圆满收官！', text: '你用完了每一块，而且没有重叠。滑动、旋转、翻面，让七块图形讲完了一整个故事！', art: '🦊🪿✨' },
    ],
    next: '下一幕 →', replay: '再演一遍',
    demoSteps: [
      { title: '第 1 步：这是什么', what: '这是一座皮影戏台。红幕后面，桥、狐狸和大雁的故事缺了角色。七块七巧板就在台前。', how: '拖空白处可以转动戏台。点「完整演示」可以随时重看。' },
      { title: '第 2 步：七块木片', what: '标准七巧板有五个三角形、一个正方形和一个平行四边形。它们大小不变，只能滑动、转动或翻面。', how: '点台前的木片，或点右侧木片桌上的图形，把它拿起来。' },
      { title: '第 3 步：拖进剪影', what: '戏台中间有发光的剪影。把木片拖到同形的位置，靠近而且方向对了，它会吸附归位。', how: '位置不对或方向不对，木片会回到台前，可以再试。' },
      { title: '第 4 步：旋转和翻面', what: '有的木片要转 45°，平行四边形有时还要翻面，才能贴上剪影。', how: '用「左转」「右转」每次转 45°，或点「翻面」。也可以用方向键和 F 键。' },
      { title: '第 5 步：三幕故事', what: '七块都归位，剪影会亮起来。第一幕是桥，第二幕是狐狸，第三幕是大雁。', how: '卡住了就点「灯笼提示」，它会帮你放好一块。现在轮到你来拼！' },
    ],
  },
  en: {
    doc: 'Tangram Shadow Play · KidsLab', back: 'Back to platform', title: 'Tangram Shadow Play',
    demoStart: 'Guided demo', controls: 'Piece table', workbench: 'Backstage piece table',
    eyebrow: 'Tonight: The Fox Crosses the River', progress: 'Placed', act: 'Act', pieceHud: 'Piece',
    turnLeft: 'Turn left', turnRight: 'Turn right', flip: 'Flip', hint: 'Lantern hint: place one piece',
    reset: 'Restart this act', camHero: 'Overview', camStage: 'Stage', camPieces: 'Pieces', camTop: 'Top',
    camHint: 'Drag a piece into its shadow · drag empty stage to orbit · turn or flip before you drop',
    demoWhatTag: 'What is this', demoHowTag: 'How to play', demoPrev: 'Back', demoNext: 'Next', demoFinish: 'Start building',
    intro: 'Drag a piece into its matching shadow. If it points the wrong way, give it a turn!',
    selected: (name) => name + ' selected. Drag it into the glowing outline; turn or flip it if needed.',
    wrong: 'Not quite aligned with the shadow. The piece is back backstage — check its place and direction!',
    correct: (name, count) => name + ' is in place! ' + (7 - count) + ' pieces to go.',
    lastPiece: 'The final piece lands — the shadow wakes up!',
    locked: 'Finish the earlier act before the next character can enter.',
    hintPlaced: (name) => 'The lantern revealed the home of ' + name + '. Watch how it slides and turns, then place the next one!',
    resetDone: 'The stage is reset. All seven pieces are back backstage!',
    completedScene: 'This act is complete. Replay it or continue the story.',
    pieces: ['Large triangle one', 'Large triangle two', 'Medium triangle', 'Small triangle one', 'Small triangle two', 'Square', 'Parallelogram'],
    scenes: [
      { tab: 'Act 1 · Bridge', mission: 'Act one needs a bridge. Move all seven pieces into the glowing shadow so the story can continue!', title: 'The bridge rises!', text: 'None of the seven pieces grew or shrank. They only slid, turned, and flipped to make a brand-new outline.', art: '🦊🌉' },
      { tab: 'Act 2 · Fox', mission: 'The bridge is ready, but the hero is missing. Build the fox so it can cross under the moon!', title: 'The fox shakes its tail — alive!', text: 'The same shapes changed position and direction, turning a bridge into a fox. Each is a piece alone and a character together.', art: '🌙🦊' },
      { tab: 'Act 3 · Goose', mission: 'Wings rustle across the river. Build the goose to guide the fox home!', title: 'All three shadow-play acts are complete!', text: 'You used every piece with no overlaps. Slides, turns, and flips let seven shapes tell a whole story!', art: '🦊🪿✨' },
    ],
    next: 'Next act →', replay: 'Play it again',
    demoSteps: [
      { title: 'Step 1: What is this', what: 'This is a shadow-play stage. The story of the bridge, the fox, and the goose is missing its cast. Seven tangram pieces wait at the front.', how: 'Drag empty stage to orbit. Tap Guided demo any time to watch again.' },
      { title: 'Step 2: Seven pieces', what: 'A tangram has five triangles, one square, and one parallelogram. They never change size. They only slide, turn, or flip.', how: 'Tap a piece on the stage, or tap its shape on the piece table, to pick it up.' },
      { title: 'Step 3: Into the shadow', what: 'A glowing outline sits in the middle of the stage. Drag a piece onto the matching shape. If it is close and facing the right way, it snaps home.', how: 'If the place or direction is wrong, the piece returns to the front and you can try again.' },
      { title: 'Step 4: Turn and flip', what: 'Some pieces need a 45° turn. The parallelogram sometimes needs a flip before it fits the shadow.', how: 'Use Turn left or Turn right for 45°, or tap Flip. Arrow keys and F work too.' },
      { title: 'Step 5: Three acts', what: 'When all seven pieces are home, the shadow lights up. Act one is the bridge, act two the fox, and act three the goose.', how: 'If you are stuck, the lantern hint places one piece for you. Your turn!' },
    ],
  },
};

const SAVE_KEY = 'kidslab.tangram-theater';
const $ = (s) => document.querySelector(s);
let lang = localStorage.getItem('kidslab.lang') === 'en' ? 'en' : (window.cool?.preferences?.lang === 'en' ? 'en' : 'zh');
if (!localStorage.getItem('kidslab.lang') && window.cool?.preferences?.lang) lang = window.cool.preferences.lang === 'en' ? 'en' : 'zh';
let theme = localStorage.getItem('kidslab.theme') === 'dark' ? 'dark' : 'light';
const t = (key, ...args) => {
  const v = I18N[lang][key];
  return typeof v === 'function' ? v(...args) : (v ?? key);
};

const els = {
  canvas: $('#stage'), nogl: $('#nogl'), demoBtn: $('#demoBtn'), panelToggleBtn: $('#panelToggleBtn'), panelCloseBtn: $('#panelCloseBtn'),
  soundBtn: $('#soundBtn'), themeBtn: $('#themeBtn'), langBtn: $('#langBtn'), sidePanel: $('#sidePanel'),
  mission: $('#mission'), missionTitle: $('#missionTitle'), progress: $('#progressCount'), tabs: $('#sceneTabs'), act: $('#actNumber'),
  pieceName: $('#pieceName'), hudPiece: $('#hudPiece'), feedback: $('#feedback'), shelf: $('#pieceShelf'),
  left: $('#leftBtn'), right: $('#rightBtn'), flip: $('#flipBtn'), hint: $('#hintBtn'), reset: $('#resetBtn'),
  modal: $('#modal'), modalKicker: $('#modalKicker'), modalArt: $('#modalArt'), modalTitle: $('#modalTitle'), modalText: $('#modalText'), next: $('#nextBtn'),
  camPresets: $('#camPresets'), demoCard: $('#demoCard'), demoBadge: $('#demoBadge'), demoProgress: $('#demoProgress'),
  demoCloseBtn: $('#demoCloseBtn'), demoTitle: $('#demoTitle'), demoWhat: $('#demoWhat'), demoHow: $('#demoHow'),
  demoPrevBtn: $('#demoPrevBtn'), demoNextBtn: $('#demoNextBtn'),
};

let sceneIndex = 0, unlocked = 0, completed = 0, selected = 0;
let pieces = [];
let dragging = null;
let finaleStarted = 0;
let hintPulse = -1;
let feedbackKey = 'intro', feedbackArgs = [], feedbackKind = '';
let webglReady = false;
let softwareGL = false;

function readSave() {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
    unlocked = Math.min(2, Math.max(0, Number(data.unlocked) || 0));
    completed = Math.min(3, Math.max(0, Number(data.completed) || 0));
    sceneIndex = Math.min(unlocked, Math.max(0, Number(data.scene) || 0));
  } catch { unlocked = 0; completed = 0; sceneIndex = 0; }
}
function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ unlocked, completed, scene: sceneIndex })); } catch {}
}

function setFeedback(key, args = [], kind = '') {
  feedbackKey = key; feedbackArgs = args; feedbackKind = kind;
  renderFeedback();
}
function renderFeedback() {
  els.feedback.textContent = t(feedbackKey, ...feedbackArgs);
  els.feedback.className = 'feedback' + (feedbackKind ? ' is-' + feedbackKind : '');
}

/* ---------- three ---------- */
const canvas = els.canvas;
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
} catch {
  els.nogl.hidden = false;
}
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
const controls = renderer ? new OrbitControls(camera, canvas) : null;
if (controls) {
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.minDistance = 6;
  controls.maxDistance = 22;
  controls.enablePan = false;
  controls.enabled = false;
}

function detectSoftware() {
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const raw = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return /swiftshader|llvmpipe|software|mesa offscreen/i.test(String(raw || ''));
  } catch { return false; }
}

const pieceMeshes = [];
const ghostMeshes = [];
const pieceRoot = new THREE.Group();
scene.add(pieceRoot);

function std(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.04, ...extra });
}

function makePieceGeometry(def) {
  const shape = new THREE.Shape();
  def.points.forEach(([x, y], i) => {
    const s = def.size * 0.56;
    if (i === 0) shape.moveTo(x * s, -y * s);
    else shape.lineTo(x * s, -y * s);
  });
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 1 });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function buildStage() {
  scene.background = new THREE.Color(theme === 'dark' ? 0x1a1014 : 0x3a1c22);
  scene.fog = new THREE.Fog(scene.background, 16, 36);

  const floor = new THREE.Mesh(new THREE.CircleGeometry(16, 40), std(0x2a1814, { roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.08;
  scene.add(floor);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.28, 7.4), std(0x8a4b2a, { roughness: 0.62 }));
  deck.position.set(-0.15, 0.02, 0.15);
  scene.add(deck);
  const deckTop = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.04, 7.0), std(0xc9844a, { roughness: 0.48 }));
  deckTop.position.set(-0.15, 0.18, 0.15);
  scene.add(deckTop);

  const back = new THREE.Mesh(new THREE.BoxGeometry(9.4, 4.6, 0.18), std(0x6e1d28, { roughness: 0.7 }));
  back.position.set(-0.15, 2.4, -3.55);
  scene.add(back);

  function curtain(x, flip) {
    const g = new THREE.Group();
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.7, 4.4, 0.22), std(0xa32032, { roughness: 0.78 }));
    cloth.position.y = 2.3;
    g.add(cloth);
    for (let i = 0; i < 4; i += 1) {
      const fold = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 4.3, 10), std(0x861828, { roughness: 0.8 }));
      fold.position.set(-0.6 + i * 0.4, 2.25, 0.16);
      g.add(fold);
    }
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 8, 16), std(0xd4a24a, { metalness: 0.6, roughness: 0.35 }));
    tie.position.set(flip * 0.45, 1.7, 0.28);
    g.add(tie);
    g.position.set(x, 0.1, -3.15);
    scene.add(g);
  }
  curtain(-4.15, 1);
  curtain(3.85, -1);

  const valance = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.55, 0.35), std(0x8e1c2c, { roughness: 0.7 }));
  valance.position.set(-0.15, 4.55, -3.2);
  scene.add(valance);

  const moon = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 16), new THREE.MeshStandardMaterial({ color: 0xffe6a3, emissive: 0xffd27a, emissiveIntensity: 0.85, roughness: 0.4 }));
  moon.position.set(2.5, 3.5, -3.35);
  scene.add(moon);

  function lantern(x, z) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), new THREE.MeshStandardMaterial({ color: 0xe23b3b, emissive: 0xff6a3a, emissiveIntensity: 0.55, roughness: 0.45 }));
    body.scale.y = 1.15;
    g.add(body);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.08, 10), std(0xd4a24a, { metalness: 0.5 }));
    cap.position.y = 0.32;
    g.add(cap);
    g.position.set(x, 3.15, z);
    scene.add(g);
  }
  lantern(-2.6, -3.2);
  lantern(2.3, -3.15);

  PIECE_DEFS.forEach((def, index) => {
    const geo = makePieceGeometry(def);
    const mesh = new THREE.Mesh(geo, std(COLORS[index], { roughness: 0.42 }));
    mesh.userData.index = index;
    pieceRoot.add(mesh);
    pieceMeshes.push(mesh);

    const ghost = new THREE.Mesh(geo.clone(), new THREE.MeshStandardMaterial({
      color: 0x120c08, transparent: true, opacity: 0.88, roughness: 0.85, depthWrite: false,
      emissive: 0x1a1008, emissiveIntensity: 0.15,
    }));
    ghost.position.y = 0.205;
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo, 18),
      new THREE.LineBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.98 }),
    );
    ghost.add(edges);
    ghost.userData.edges = edges;
    pieceRoot.add(ghost);
    ghostMeshes.push(ghost);
  });

  const hemi = new THREE.HemisphereLight(0xfff1dc, 0x3a2218, 0.85);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffe2c4, 1.15);
  key.position.set(4, 8, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffb08a, 0.35);
  rim.position.set(-5, 4, -3);
  scene.add(rim);
}

function applyPieceTransform(mesh, pose, y) {
  mesh.position.set(pose.x, y, pose.z);
  mesh.rotation.set(0, -pose.rotation * Math.PI / 180, 0);
  mesh.scale.set(pose.flip, 1, 1);
}

function syncMeshes(now) {
  pieces.forEach((piece, index) => {
    const mesh = pieceMeshes[index];
    const ghost = ghostMeshes[index];
    if (!mesh) return;
    const lift = dragging?.index === index ? 0.28 : 0;
    applyPieceTransform(mesh, piece, 0.22 + lift);
    mesh.visible = true;
    const target = targetPose(sceneIndex, index);
    applyPieceTransform(ghost, target, 0.205);
    ghost.visible = !piece.placed;
    const pulse = index === hintPulse ? 0.82 + Math.sin(now / 170) * 0.12 : 0.86;
    ghost.material.opacity = pulse;
    ghost.material.color.set(index === hintPulse ? 0x3a2208 : 0x100a07);
    if (ghost.userData.edges) {
      ghost.userData.edges.material.color.set(index === hintPulse ? 0xfff1b0 : 0xffd36a);
      ghost.userData.edges.material.opacity = index === hintPulse ? 1 : 0.95;
    }
    if (selected === index && !piece.placed) mesh.material.emissive = new THREE.Color(0x553311);
    else mesh.material.emissive = new THREE.Color(piece.placed ? 0x332208 : 0x000000);
    mesh.material.emissiveIntensity = piece.placed ? 0.35 : (selected === index ? 0.28 : 0);
  });
}

function isPortrait() { return camera.aspect < 0.85; }

function setCameraPreset(name, instant = false) {
  const portrait = isPortrait();
  const presets = portrait ? {
    hero: { pos: [0.0, 17.4, 12.0], look: [0.0, 0.0, 0.7] },
    stage: { pos: [0, 8.4, 5.2], look: [-0.1, 0.2, -0.4] },
    pieces: { pos: [0, 8.2, 9.4], look: [0, 0.1, 3.2] },
    top: { pos: [0, 14.5, 0.6], look: [-0.1, 0, 0.4] },
  } : {
    hero: { pos: [-0.4, 8.8, 10.8], look: [1.35, 0.35, 0.15] },
    stage: { pos: [0.4, 6.2, 7.2], look: [-1.0, 0.4, -0.3] },
    pieces: { pos: [0.2, 6.4, 10.6], look: [-0.8, 0.1, 3.0] },
    top: { pos: [-0.8, 13.2, 0.4], look: [-0.9, 0, 0.3] },
  };
  const p = presets[name] || presets.hero;
  camera.position.set(...p.pos);
  if (controls) {
    controls.target.set(...p.look);
    controls.update();
  } else camera.lookAt(...p.look);
  els.camPresets.querySelectorAll('.cam-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.cam === name));
  void instant;
}

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (!renderer) return;
  const dpr = softwareGL ? 1 : Math.min(2, window.devicePixelRatio || 1);
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  setCameraPreset(els.camPresets.querySelector('.cam-btn.is-active')?.dataset.cam || 'hero', true);
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.22);
const hit = new THREE.Vector3();

function eventPoint(event) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  raycaster.ray.intersectPlane(plane, hit);
  return { x: hit.x, z: hit.z };
}

function pickPiece(x, z, event) {
  if (event && pieceMeshes.length) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pieceMeshes, false);
    for (const h of hits) {
      const index = h.object.userData.index;
      if (!pieces[index].placed) return index;
    }
  }
  for (let index = pieces.length - 1; index >= 0; index -= 1) {
    if (pieces[index].placed) continue;
    const pts = transformedPoints(PIECE_DEFS[index].points, pieces[index], pieceScale(index));
    if (pointInPolygon(x, z, pts)) return index;
  }
  return -1;
}

function resetPieces(message = true) {
  pieces = PIECE_DEFS.map((definition, index) => {
    const home = homePose(index, sceneIndex);
    return { ...definition, ...home, placed: false };
  });
  selected = 0;
  finaleStarted = 0;
  hintPulse = -1;
  els.modal.hidden = true;
  if (message) setFeedback('resetDone', [], '');
  renderUI();
}

function trySnap(index) {
  const piece = pieces[index];
  const target = targetPose(sceneIndex, index);
  if (snapMatches(piece, target, pieceScale(index))) {
    piece.x = target.x; piece.z = target.z; piece.rotation = target.rotation; piece.flip = target.flip;
    piece.placed = true;
    hintPulse = -1;
    const count = pieces.filter((c) => c.placed).length;
    window.cool?.track?.('place_tangram_piece', { scene: sceneIndex + 1, piece: piece.id });
    if (count === pieces.length) {
      setFeedback('lastPiece', [], 'good');
      completeScene();
    } else {
      selected = pieces.findIndex((c) => !c.placed);
      setFeedback('correct', [t('pieces')[index], count], 'good');
    }
    renderUI();
    return true;
  }
  const home = homePose(index, sceneIndex);
  piece.x = home.x; piece.z = home.z;
  setFeedback('wrong', [], 'wrong');
  window.cool?.track?.('retry_tangram_piece', { scene: sceneIndex + 1 });
  renderUI();
  return false;
}

function pointerDown(event) {
  if (demo.active || finaleStarted || !els.modal.hidden) return;
  const point = eventPoint(event);
  const index = pickPiece(point.x, point.z, event);
  if (index < 0) {
    orbit.active = true;
    orbit.x = event.clientX;
    orbit.y = event.clientY;
    pointer.moved = false;
    pointer.x0 = event.clientX; pointer.y0 = event.clientY;
    pointer.empty = true;
    pointer.point = point;
    return;
  }
  pointer.empty = false;
  selected = index;
  const piece = pieces[index];
  dragging = { index, dx: point.x - piece.x, dz: point.z - piece.z };
  if (controls) controls.enabled = false;
  canvas.setPointerCapture(event.pointerId);
  setFeedback('selected', [t('pieces')[index]], '');
  renderUI();
}
const orbit = { active: false, x: 0, y: 0 };
function pointerMove(event) {
  if (orbit.active && controls) {
    const dx = event.clientX - orbit.x;
    const dy = event.clientY - orbit.y;
    orbit.x = event.clientX;
    orbit.y = event.clientY;
    const offset = camera.position.clone().sub(controls.target);
    const sph = new THREE.Spherical().setFromVector3(offset);
    sph.theta -= dx * 0.008;
    sph.phi = Math.min(Math.PI * 0.48, Math.max(0.18, sph.phi - dy * 0.008));
    offset.setFromSpherical(sph);
    camera.position.copy(controls.target).add(offset);
    camera.lookAt(controls.target);
    return;
  }
  if (!dragging) return;
  const point = eventPoint(event);
  const piece = pieces[dragging.index];
  piece.x = point.x - dragging.dx;
  piece.z = point.z - dragging.dz;
}
function pointerUp(event) {
  if (dragging) {
    const index = dragging.index;
    dragging = null;
    if (controls) controls.enabled = true;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    trySnap(index);
    return;
  }
  orbit.active = false;
  if (pointer.empty) {
    pointer.empty = false;
    const dist = Math.hypot(event.clientX - pointer.x0, event.clientY - pointer.y0);
    if (dist < 7 && !demo.active && !finaleStarted && els.modal.hidden) {
      const piece = pieces[selected];
      if (piece && !piece.placed) {
        piece.x = pointer.point.x;
        piece.z = pointer.point.z;
        trySnap(selected);
      }
    }
  }
}

function transformSelected(deltaRotation = 0, shouldFlip = false) {
  const piece = pieces[selected];
  if (!piece || piece.placed || finaleStarted || demo.active) return;
  piece.rotation = normalizeAngle(piece.rotation + deltaRotation);
  if (shouldFlip) piece.flip *= -1;
  setFeedback('selected', [t('pieces')[selected]], '');
  window.cool?.track?.(shouldFlip ? 'flip_tangram_piece' : 'turn_tangram_piece');
  renderUI();
}

function placeHint() {
  if (finaleStarted || demo.active) return;
  let index = selected;
  if (pieces[index]?.placed) index = pieces.findIndex((piece) => !piece.placed);
  if (index < 0) return;
  const piece = pieces[index];
  const target = targetPose(sceneIndex, index);
  piece.x = target.x; piece.z = target.z; piece.rotation = target.rotation; piece.flip = target.flip;
  piece.placed = true;
  hintPulse = index;
  const count = pieces.filter((piece) => piece.placed).length;
  setFeedback(count === 7 ? 'lastPiece' : 'hintPlaced', count === 7 ? [] : [t('pieces')[index]], 'good');
  window.cool?.track?.('use_tangram_hint', { scene: sceneIndex + 1 });
  if (count === 7) completeScene();
  else selected = pieces.findIndex((candidate) => !candidate.placed);
  renderUI();
}

function completeScene() {
  if (finaleStarted) return;
  finaleStarted = performance.now();
  completed = Math.max(completed, sceneIndex + 1);
  if (sceneIndex < 2) unlocked = Math.max(unlocked, sceneIndex + 1);
  if (!demo.active) save();
  window.cool?.stage?.('act-' + (sceneIndex + 1) + '-complete');
  if (sceneIndex === 2) window.cool?.complete?.();
}

function showModal() {
  const sceneInfo = t('scenes')[sceneIndex];
  els.modalKicker.textContent = sceneInfo.tab;
  els.modalArt.textContent = sceneInfo.art;
  els.modalTitle.textContent = sceneInfo.title;
  els.modalText.textContent = sceneInfo.text;
  els.next.textContent = sceneIndex === 2 ? t('replay') : t('next');
  els.modal.hidden = false;
}

function switchScene(index) {
  if (index > unlocked) { setFeedback('locked', [], 'wrong'); return; }
  sceneIndex = index;
  els.modal.hidden = true;
  if (!demo.active) save();
  resetPieces(false);
  setFeedback(index < completed ? 'completedScene' : 'intro', [], '');
  window.cool?.stage?.('act-' + (sceneIndex + 1));
  renderUI();
}
function nextScene() {
  if (sceneIndex === 2) { completed = 0; unlocked = 0; switchScene(0); return; }
  switchScene(sceneIndex + 1);
}

function renderTabs() {
  els.tabs.innerHTML = t('scenes').map((sceneInfo, index) =>
    '<button class="scene-tab chapter-btn ' + (index === sceneIndex ? 'is-active' : '') + (index < completed ? ' is-done' : '') + '" type="button" data-scene="' + index + '" ' + (index > unlocked ? 'disabled' : '') + '>' + sceneInfo.tab + '</button>'
  ).join('');
  els.tabs.querySelectorAll('[data-scene]').forEach((button) => {
    button.addEventListener('click', () => switchScene(Number(button.dataset.scene)));
  });
}
function renderShelf() {
  els.shelf.innerHTML = pieces.map((piece, index) =>
    '<button class="piece-button ' + (selected === index ? 'is-active' : '') + (piece.placed ? ' is-placed' : '') + '" type="button" role="option" aria-selected="' + (selected === index) + '" data-piece="' + index + '" data-shape="' + piece.shape + '" aria-label="' + t('pieces')[index] + '" style="--piece-color:#' + COLORS[index].toString(16).padStart(6, '0') + '"><span class="piece-button__shape" aria-hidden="true"></span></button>'
  ).join('');
  els.shelf.querySelectorAll('[data-piece]').forEach((button) => {
    button.addEventListener('click', () => {
      selected = Number(button.dataset.piece);
      const piece = pieces[selected];
      setFeedback(piece.placed ? 'completedScene' : 'selected', piece.placed ? [] : [t('pieces')[selected]], '');
      renderUI();
    });
  });
}
function renderUI() {
  if (!pieces.length) return;
  const count = pieces.filter((piece) => piece.placed).length;
  const sceneInfo = t('scenes')[sceneIndex];
  els.mission.textContent = sceneInfo.mission;
  els.missionTitle.textContent = sceneInfo.tab;
  els.progress.textContent = count + '/7';
  els.act.textContent = String(sceneIndex + 1);
  els.pieceName.textContent = t('pieces')[selected];
  els.hudPiece.textContent = t('pieces')[selected];
  els.left.disabled = pieces[selected].placed || Boolean(finaleStarted);
  els.right.disabled = pieces[selected].placed || Boolean(finaleStarted);
  els.flip.disabled = pieces[selected].placed || Boolean(finaleStarted);
  els.hint.disabled = Boolean(finaleStarted);
  els.hint.setAttribute('aria-label', t('hint'));
  els.reset.setAttribute('aria-label', t('reset'));
  document.querySelectorAll('[data-t]').forEach((node) => {
    const val = t(node.getAttribute('data-t'));
    if (typeof val === 'string') node.textContent = val;
  });
  els.langBtn.textContent = lang === 'zh' ? 'EN' : '中';
  els.themeBtn.textContent = theme === 'light' ? '🌙' : '☀️';
  document.title = t('doc');
  renderFeedback();
  renderTabs();
  renderShelf();
}

/* demo */
const demo = { active: false, step: 0, saved: null };
function snapshot() {
  return {
    sceneIndex, unlocked, completed, selected, finaleStarted, hintPulse,
    pieces: pieces.map((p) => ({ x: p.x, z: p.z, rotation: p.rotation, flip: p.flip, placed: p.placed })),
    feedbackKey, feedbackArgs: [...feedbackArgs], feedbackKind,
    modalHidden: els.modal.hidden,
  };
}
function restore(saved) {
  if (!saved) return;
  sceneIndex = saved.sceneIndex; unlocked = saved.unlocked; completed = saved.completed; selected = saved.selected;
  finaleStarted = saved.finaleStarted; hintPulse = saved.hintPulse;
  pieces = PIECE_DEFS.map((def, i) => ({ ...def, ...saved.pieces[i] }));
  feedbackKey = saved.feedbackKey; feedbackArgs = saved.feedbackArgs; feedbackKind = saved.feedbackKind;
  els.modal.hidden = saved.modalHidden;
  renderUI();
}
function applyDemoStep(i) {
  demo.step = i;
  sceneIndex = 0;
  resetPieces(false);
  if (i >= 2) {
    const target = targetPose(0, 0);
    if (i === 2) {
      pieces[0].rotation = target.rotation;
      pieces[0].flip = target.flip;
      pieces[0].x = target.x + 1.3;
      pieces[0].z = target.z + 0.8;
    } else {
      pieces[0].x = target.x; pieces[0].z = target.z; pieces[0].rotation = target.rotation; pieces[0].flip = target.flip; pieces[0].placed = true;
    }
  }
  if (i >= 3) {
    [1, 2].forEach((index) => {
      const target = targetPose(0, index);
      pieces[index].x = target.x; pieces[index].z = target.z; pieces[index].rotation = target.rotation; pieces[index].flip = target.flip; pieces[index].placed = true;
    });
    pieces[6].rotation = normalizeAngle(targetPose(0, 6).rotation + 45);
  }
  if (i >= 4) {
    pieces.forEach((piece, index) => {
      const target = targetPose(0, index);
      piece.x = target.x; piece.z = target.z; piece.rotation = target.rotation; piece.flip = target.flip; piece.placed = true;
    });
  }
  selected = pieces.findIndex((p) => !p.placed);
  if (selected < 0) selected = 0;
  const steps = t('demoSteps');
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
  renderUI();
}
function startDemo() {
  if (!demo.active) demo.saved = snapshot();
  demo.active = true;
  els.sidePanel.classList.remove('is-open');
  els.panelToggleBtn.setAttribute('aria-expanded', 'false');
  els.demoCard.hidden = false;
  els.modal.hidden = true;
  applyDemoStep(0);
  setCameraPreset('hero', true);
}
function stopDemo() {
  demo.active = false;
  els.demoCard.hidden = true;
  restore(demo.saved);
  setCameraPreset('hero', true);
}

function screenOf(pose) {
  const v = new THREE.Vector3(pose.x, 0.3, pose.z).project(camera);
  const rect = canvas.getBoundingClientRect();
  return { x: rect.left + (v.x * 0.5 + 0.5) * rect.width, y: rect.top + (-v.y * 0.5 + 0.5) * rect.height };
}

if (renderer) {
  softwareGL = detectSoftware();
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  if (!softwareGL) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  }
  buildStage();
  webglReady = true;
}

readSave();
resetPieces(false);
resize();
window.addEventListener('resize', resize);

canvas.addEventListener('pointerdown', pointerDown);
canvas.addEventListener('pointermove', pointerMove);
canvas.addEventListener('pointerup', pointerUp);
canvas.addEventListener('pointercancel', pointerUp);
els.left.addEventListener('click', () => transformSelected(-45));
els.right.addEventListener('click', () => transformSelected(45));
els.flip.addEventListener('click', () => transformSelected(0, true));
els.hint.addEventListener('click', placeHint);
els.reset.addEventListener('click', () => { resetPieces(false); setFeedback('resetDone', [], ''); });
els.next.addEventListener('click', nextScene);
els.langBtn.addEventListener('click', () => {
  lang = lang === 'zh' ? 'en' : 'zh';
  try { localStorage.setItem('kidslab.lang', lang); } catch {}
  window.cool?.preferences?.setLang?.(lang);
  renderUI();
});
els.themeBtn.addEventListener('click', () => {
  theme = theme === 'light' ? 'dark' : 'light';
  try { localStorage.setItem('kidslab.theme', theme); } catch {}
  window.cool?.preferences?.setTheme?.(theme);
  document.documentElement.dataset.theme = theme;
  if (scene.background) scene.background.set(theme === 'dark' ? 0x1a1014 : 0x3a1c22);
  renderUI();
});
els.demoBtn.addEventListener('click', () => { if (demo.active) stopDemo(); else startDemo(); });
els.demoCloseBtn.addEventListener('click', stopDemo);
els.demoPrevBtn.addEventListener('click', () => { if (demo.step > 0) applyDemoStep(demo.step - 1); });
els.demoNextBtn.addEventListener('click', () => {
  if (demo.step >= t('demoSteps').length - 1) stopDemo();
  else applyDemoStep(demo.step + 1);
});
els.panelToggleBtn.addEventListener('click', () => {
  const open = !els.sidePanel.classList.contains('is-open');
  els.sidePanel.classList.toggle('is-open', open);
  els.panelToggleBtn.setAttribute('aria-expanded', String(open));
});
els.panelCloseBtn.addEventListener('click', () => {
  els.sidePanel.classList.remove('is-open');
  els.panelToggleBtn.setAttribute('aria-expanded', 'false');
});
els.camPresets.addEventListener('click', (e) => {
  const b = e.target.closest('.cam-btn');
  if (b) setCameraPreset(b.dataset.cam);
});
window.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') transformSelected(-45);
  if (event.key === 'ArrowRight') transformSelected(45);
  if (event.key.toLowerCase() === 'f') transformSelected(0, true);
});
window.cool?.preferences?.subscribe?.((change) => {
  if (change?.kind === 'lang') lang = change.value === 'en' ? 'en' : 'zh';
  if (change?.kind === 'theme') {
    theme = change.value === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
  }
  renderUI();
});

window.__TANGRAM__ = {
  getState: () => ({
    sceneIndex, selected, unlocked, completed, demo: demo.active,
    placed: pieces.map((p) => p.placed),
    pieces: pieces.map((p) => ({ x: p.x, z: p.z, rotation: p.rotation, flip: p.flip, placed: p.placed })),
  }),
  pieceScreen: (index) => screenOf(pieces[index]),
  targetScreen: (index) => screenOf(targetPose(sceneIndex, index)),
  webgl: () => webglReady,
};

const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  if (document.hidden || !renderer) return;
  const now = performance.now();
  if (finaleStarted && now - finaleStarted > 900 && els.modal.hidden && !demo.active) showModal();
  syncMeshes(now);
  controls?.update();
  renderer.render(scene, camera);
  clock.getDelta();
}
frame();
renderUI();
