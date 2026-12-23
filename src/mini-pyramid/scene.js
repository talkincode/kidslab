// Full-screen 3D Ancient Egyptian Pyramid Worksite & Simple Machines Lab (Three.js, local vendor)
import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import {
  LEVER_LIFT_HEIGHT,
  LEVER_TOTAL_LENGTH,
  TARGET_HEIGHT,
} from './model.mjs';

const SCALE = 0.72; // 1 meter -> 0.72 3D units
const PLATFORM_H = TARGET_HEIGHT * SCALE; // 2.16 units
const PLATFORM_LEFT_X = 2.55;
const PLATFORM_W = 3.2;
const PLATFORM_D = 3.2;

// Camera presets framed so the 3D worksite stays clear of the 336px right control panel
const CAMERA_PRESETS = {
  overview: {
    pos: new THREE.Vector3(-1.4, 4.9, 13.8),
    target: new THREE.Vector3(0.45, 1.35, 0),
  },
  mechanism: {
    pos: new THREE.Vector3(-1.1, 2.75, 8.9),
    target: new THREE.Vector3(-0.2, 1.35, 0),
  },
  side: {
    pos: new THREE.Vector3(-0.3, 2.3, 12.6),
    target: new THREE.Vector3(0.35, 1.45, 0),
  },
  top: {
    pos: new THREE.Vector3(0.1, 12.4, 5.4),
    target: new THREE.Vector3(0.55, 0.8, 0),
  },
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function makeSpriteLabel(initialText, bgColor = '#2563eb', fgColor = '#ffffff') {
  const canvas = document.createElement('canvas');
  canvas.width = 340;
  canvas.height = 76;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;

  function draw(text, bg = bgColor, fg = fgColor) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const x = 8;
    const y = 10;
    const w = canvas.width - 16;
    const h = canvas.height - 20;
    const r = 22;
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#1e160d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.font = '800 26px system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);
    tex.needsUpdate = true;
  }

  draw(initialText, bgColor, fgColor);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.9, 0.43, 1);
  sprite.userData.redraw = draw;
  return sprite;
}

function makeVectorArrow(colorHex) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.35,
    roughness: 0.32,
    metalness: 0.08,
  });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1, 12), mat);
  shaft.position.y = 0.5;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.44, 14), mat);
  cone.position.y = 1.18;
  group.add(shaft, cone);
  group.userData = { shaft, cone };
  return group;
}

function orientArrow(arrow, origin, dir, length) {
  const len = Math.max(0.4, Math.min(3.4, length));
  const unit = dir.clone().normalize();
  arrow.position.copy(origin);
  arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit);
  const { shaft, cone } = arrow.userData;
  shaft.scale.set(1, len, 1);
  shaft.position.y = len * 0.5;
  cone.position.y = len + 0.18;
}

function makeCylinderBetween(mat, radius = 0.045) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 10), mat);
  return mesh;
}

function positionCylinderBetween(mesh, a, b) {
  const delta = new THREE.Vector3().subVectors(b, a);
  const len = delta.length();
  if (len < 0.001) {
    mesh.visible = false;
    return;
  }
  mesh.visible = true;
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.scale.set(1, len, 1);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
}

function makeLimestoneBlock() {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xe6cfa1,
    roughness: 0.85,
    metalness: 0.03,
  });
  const bandMat = new THREE.MeshStandardMaterial({
    color: 0xc9a96e,
    roughness: 0.9,
    metalness: 0.04,
  });
  const strapMat = new THREE.MeshStandardMaterial({
    color: 0x8b5a2b,
    roughness: 0.92,
    metalness: 0.02,
  });

  const body = new THREE.Mesh(new RoundedBoxGeometry(1.12, 0.82, 0.96, 3, 0.06), stoneMat);
  group.add(body);

  // Carved horizontal relief band
  const relief = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.12, 0.98), bandMat);
  relief.position.y = 0.02;
  group.add(relief);

  // Woven hemp lifting straps
  for (const offsetX of [-0.34, 0.34]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.86, 1.0), strapMat);
    strap.position.x = offsetX;
    group.add(strap);
  }

  // Top iron/bronze lifting ring
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.12, 0.03, 10, 18),
    new THREE.MeshStandardMaterial({ color: 0xb87333, roughness: 0.45, metalness: 0.6 }),
  );
  ring.position.y = 0.48;
  group.add(ring);

  return group;
}

function makeEgyptianWorker() {
  const group = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc8824e, roughness: 0.72 });
  const linenMat = new THREE.MeshStandardMaterial({ color: 0xf8f3e6, roughness: 0.88 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.4, metalness: 0.45 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e1916, roughness: 0.85 });

  // Legs
  for (const lx of [-0.11, 0.11]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.56, 10), skinMat);
    leg.position.set(lx, 0.28, 0);
    group.add(leg);
  }
  // White linen kilt (shendyt)
  const kilt = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.22, 0.38, 12), linenMat);
  kilt.position.y = 0.58;
  group.add(kilt);

  // Gold belt
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.07, 12), goldMat);
  belt.position.y = 0.76;
  group.add(belt);

  // Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.42, 12), skinMat);
  torso.position.y = 0.98;
  group.add(torso);

  // Head + nemes/headband
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), skinMat);
  head.position.y = 1.32;
  group.add(head);

  const hair = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.18, 0.14, 12), hairMat);
  hair.position.set(0, 1.36, -0.02);
  group.add(hair);

  const headband = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.024, 8, 18), goldMat);
  headband.rotation.x = Math.PI / 2;
  headband.position.y = 1.38;
  group.add(headband);

  // Arms (pivoting group)
  const arms = new THREE.Group();
  arms.position.set(0, 1.12, 0);
  for (const ax of [-0.22, 0.22]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.48, 10), skinMat);
    arm.rotation.z = Math.PI / 2;
    arm.position.set(ax * 0.65 + 0.18, 0, 0);
    arms.add(arm);
  }
  group.add(arms);
  group.userData.arms = arms;
  return group;
}

function makePalmTree(height = 3.2) {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8f6239, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x3b8c47,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });

  const segments = 6;
  for (let i = 0; i < segments; i += 1) {
    const segH = height / segments;
    const rTop = 0.11 + (1 - i / segments) * 0.07;
    const rBot = rTop + 0.02;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH + 0.05, 8), trunkMat);
    seg.position.set(Math.sin(i * 0.25) * 0.16, segH * (i + 0.5), 0);
    seg.rotation.z = -Math.cos(i * 0.25) * 0.07;
    group.add(seg);
  }

  const crown = new THREE.Group();
  crown.position.set(Math.sin((segments - 1) * 0.25) * 0.16, height, 0);
  for (let i = 0; i < 7; i += 1) {
    const angle = (i / 7) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.55, 5), leafMat);
    frond.scale.set(1, 1, 0.18);
    frond.rotation.z = -1.12;
    frond.rotation.y = angle;
    frond.position.set(Math.cos(angle) * 0.62, 0.08, -Math.sin(angle) * 0.62);
    crown.add(frond);
  }
  group.add(crown);
  return group;
}

function makeGroovedWheel(radius = 0.28) {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x9c6434, roughness: 0.75 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x6b4221, roughness: 0.8 });
  const axleMat = new THREE.MeshStandardMaterial({ color: 0xb87333, roughness: 0.4, metalness: 0.6 });

  const core = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.82, radius * 0.82, 0.14, 18), woodMat);
  core.rotation.x = Math.PI / 2;
  group.add(core);

  for (const z of [-0.07, 0.07]) {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.035, 18), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.z = z;
    group.add(rim);
  }
  // Spoke bar so rotation is visibly clear
  const spoke = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.6, 0.05, 0.18), axleMat);
  group.add(spoke);
  const spoke2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, radius * 1.6, 0.18), axleMat);
  group.add(spoke2);
  return group;
}

export function createPyramidScene(container, { onUserInteract } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

  // Detect software WebGL (SwiftShader / llvmpipe) to optimize frame rate & DPR
  let isSoftware = false;
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg
      ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    isSoftware = /swiftshader|llvmpipe|software|mesa/i.test(rendererStr);
  } catch {
    isSoftware = false;
  }

  const dpr = isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = false;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xd8ecff);
  scene.fog = new THREE.Fog(0xe8d9b8, 22, 64);

  const camera = new THREE.PerspectiveCamera(
    42,
    (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
    0.1,
    120,
  );
  camera.position.copy(CAMERA_PRESETS.overview.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = false;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.minDistance = 5.5;
  controls.maxDistance = 26;
  controls.target.copy(CAMERA_PRESETS.overview.target);
  controls.update();

  let cameraLerp = null;
  controls.addEventListener('start', () => {
    cameraLerp = null;
    if (typeof onUserInteract === 'function') onUserInteract();
  });

  // Lights
  const hemiLight = new THREE.HemisphereLight(0xfff7e0, 0xd4a96a, 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff2cc, 1.35);
  sunLight.position.set(14, 22, 12);
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0x9ec5ff, 0.45);
  fillLight.position.set(-14, 10, -10);
  scene.add(fillLight);

  // Sun / Sunset disc in sky
  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(2.1, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0xffe484 }),
  );
  sunDisc.position.set(-18, 16, -34);
  scene.add(sunDisc);

  // ---- Desert Environment ----
  const envGroup = new THREE.Group();
  scene.add(envGroup);

  // Sculpted golden sand ground
  const sandGeo = new THREE.PlaneGeometry(110, 90, 36, 28);
  sandGeo.rotateX(-Math.PI / 2);
  const posAttr = sandGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i += 1) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const distFromWorksite = Math.hypot(x * 0.75, z * 1.1);
    const duneFactor = Math.max(0, Math.min(1, (distFromWorksite - 7.2) / 10));
    const h = (Math.sin(x * 0.14 + 0.5) * Math.cos(z * 0.12) * 1.55 + Math.sin(x * 0.06 - z * 0.08) * 1.2) * duneFactor;
    posAttr.setY(i, Math.max(-0.15, h) - 0.02);
  }
  sandGeo.computeVertexNormals();
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xe6c17a, roughness: 0.96, metalness: 0.0 });
  const sandGround = new THREE.Mesh(sandGeo, sandMat);
  envGroup.add(sandGround);

  // Paved sandstone worksite floor
  const apronMat = new THREE.MeshStandardMaterial({ color: 0xd9be8a, roughness: 0.9 });
  const apron = new THREE.Mesh(new RoundedBoxGeometry(15.5, 0.14, 7.6, 2, 0.04), apronMat);
  apron.position.set(-0.2, -0.07, 0);
  envGroup.add(apron);

  // Distant Great Pyramid & Stepped Pyramid
  const pyramidMat = new THREE.MeshStandardMaterial({ color: 0xdfb976, roughness: 0.88 });
  const pyramidCapMat = new THREE.MeshStandardMaterial({ color: 0xf6d57a, roughness: 0.45, metalness: 0.35 });

  const greatPyramid = new THREE.Group();
  const gpBody = new THREE.Mesh(new THREE.ConeGeometry(9.5, 11.2, 4), pyramidMat);
  gpBody.rotation.y = Math.PI / 4;
  gpBody.position.y = 5.4;
  greatPyramid.add(gpBody);
  const gpCap = new THREE.Mesh(new THREE.ConeGeometry(1.55, 1.85, 4), pyramidCapMat);
  gpCap.rotation.y = Math.PI / 4;
  gpCap.position.y = 10.12;
  greatPyramid.add(gpCap);
  greatPyramid.position.set(-10.5, 0, -22);
  envGroup.add(greatPyramid);

  // Stepped pyramid in far right background
  const stepPyramid = new THREE.Group();
  for (let tier = 0; tier < 5; tier += 1) {
    const w = 9.2 - tier * 1.65;
    const h = 1.45;
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), pyramidMat);
    box.position.y = h * (tier + 0.5);
    stepPyramid.add(box);
  }
  stepPyramid.position.set(11.5, 0, -25);
  stepPyramid.rotation.y = 0.28;
  envGroup.add(stepPyramid);

  // Sandstone Obelisk with gold tip
  const obelisk = new THREE.Group();
  const obShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 4.4, 4), pyramidMat);
  obShaft.rotation.y = Math.PI / 4;
  obShaft.position.y = 2.2;
  const obTip = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.55, 4), pyramidCapMat);
  obTip.rotation.y = Math.PI / 4;
  obTip.position.y = 4.67;
  obelisk.add(obShaft, obTip);
  obelisk.position.set(-7.6, 0, -5.2);
  envGroup.add(obelisk);

  // Date palms around the worksite perimeter
  const palmPositions = [
    [-8.6, 0, -3.2, 3.6],
    [-6.9, 0, -7.2, 2.9],
    [7.4, 0, -5.6, 3.5],
    [8.8, 0, -3.4, 2.7],
  ];
  for (const [px, py, pz, ph] of palmPositions) {
    const palm = makePalmTree(ph);
    palm.position.set(px, py, pz);
    palm.rotation.y = px * 0.7;
    envGroup.add(palm);
  }

  // Torch braziers (glow warmly in dark/sunset theme)
  const brazierLights = [];
  const brazierFlames = [];
  for (const bx of [-6.4, 5.2]) {
    const bGroup = new THREE.Group();
    const stand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.28, 1.05, 8),
      new THREE.MeshStandardMaterial({ color: 0x5c4028, roughness: 0.75 }),
    );
    stand.position.y = 0.52;
    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.16, 0.24, 10),
      new THREE.MeshStandardMaterial({ color: 0x3b2a1c, roughness: 0.6, metalness: 0.35 }),
    );
    bowl.position.y = 1.1;
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.42, 10),
      new THREE.MeshBasicMaterial({ color: 0xffa733 }),
    );
    flame.position.y = 1.38;
    flame.visible = false;
    const pt = new THREE.PointLight(0xff8c2b, 0, 9);
    pt.position.set(0, 1.6, 0);
    bGroup.add(stand, bowl, flame, pt);
    bGroup.position.set(bx, 0, -3.2);
    envGroup.add(bGroup);
    brazierFlames.push(flame);
    brazierLights.push(pt);
  }

  // ---- Limestone Target Platform (h = 3.0 m) for Ramp & Pulley ----
  const platformGroup = new THREE.Group();
  scene.add(platformGroup);

  const masonryMat = new THREE.MeshStandardMaterial({ color: 0xdcc291, roughness: 0.88 });
  const masonryDarkMat = new THREE.MeshStandardMaterial({ color: 0xc5a874, roughness: 0.9 });
  const courseCount = 3;
  const courseH = PLATFORM_H / courseCount;
  for (let c = 0; c < courseCount; c += 1) {
    const stepW = PLATFORM_W + (courseCount - 1 - c) * 0.22;
    const stepD = PLATFORM_D + (courseCount - 1 - c) * 0.22;
    const mesh = new THREE.Mesh(
      new RoundedBoxGeometry(stepW, courseH - 0.02, stepD, 2, 0.04),
      c % 2 === 0 ? masonryMat : masonryDarkMat,
    );
    mesh.position.set(PLATFORM_LEFT_X + PLATFORM_W / 2, courseH * (c + 0.5), 0);
    platformGroup.add(mesh);
  }

  // Height ruler pole beside platform (h = 3.0 m)
  const rulerPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, PLATFORM_H, 8),
    new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.5 }),
  );
  rulerPole.position.set(PLATFORM_LEFT_X + PLATFORM_W + 0.45, PLATFORM_H / 2, 1.25);
  platformGroup.add(rulerPole);
  const heightLabel = makeSpriteLabel('h = 3.0 m', '#0f766e', '#ffffff');
  heightLabel.scale.set(1.45, 0.34, 1);
  heightLabel.position.set(PLATFORM_LEFT_X + PLATFORM_W + 0.45, PLATFORM_H + 0.32, 1.25);
  platformGroup.add(heightLabel);

  // ---- Shared Materials ----
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x8d572a, roughness: 0.82 });
  const timberLightMat = new THREE.MeshStandardMaterial({ color: 0xb27742, roughness: 0.84 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xc29e65, roughness: 0.92 });
  const graniteMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.78, metalness: 0.12 });
  const distMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 0.32,
    roughness: 0.35,
  });

  // ---- Shared Stone Block & Worker ----
  const stoneBlock = makeLimestoneBlock();
  scene.add(stoneBlock);

  const worker = makeEgyptianWorker();
  scene.add(worker);

  // ---- Station 1: Inclined Ramp ----
  const rampGroup = new THREE.Group();
  scene.add(rampGroup);

  const rampDeck = new THREE.Mesh(new THREE.BoxGeometry(1, 0.18, 1.65), timberLightMat);
  rampGroup.add(rampDeck);

  // Ramp side rails
  const rampRailFront = new THREE.Mesh(new THREE.BoxGeometry(1, 0.24, 0.12), timberMat);
  const rampRailBack = new THREE.Mesh(new THREE.BoxGeometry(1, 0.24, 0.12), timberMat);
  rampGroup.add(rampRailFront, rampRailBack);

  // Ramp underside support wedge (prism)
  const rampSupportMat = new THREE.MeshStandardMaterial({ color: 0xd4b67f, roughness: 0.92 });
  const rampSupport = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1.48), rampSupportMat);
  rampGroup.add(rampSupport);

  // Wooden roller logs along ramp (pool of 14)
  const rampLogs = [];
  for (let i = 0; i < 14; i += 1) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 1.72, 10), timberMat);
    log.rotation.x = Math.PI / 2;
    rampGroup.add(log);
    rampLogs.push(log);
  }

  // Winch at top of platform
  const winchGroup = new THREE.Group();
  for (const wz of [-0.52, 0.52]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.14), timberMat);
    post.position.set(0, 0.36, wz);
    winchGroup.add(post);
  }
  const winchDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.98, 14), timberLightMat);
  winchDrum.rotation.x = Math.PI / 2;
  winchDrum.position.y = 0.56;
  winchGroup.add(winchDrum);
  winchGroup.position.set(PLATFORM_LEFT_X + 0.75, PLATFORM_H, 0);
  rampGroup.add(winchGroup);

  const rampRope = makeCylinderBetween(ropeMat, 0.04);
  rampGroup.add(rampRope);

  // ---- Station 2: Stone Lever ----
  const leverGroup = new THREE.Group();
  scene.add(leverGroup);

  // Ground carved meter track
  const trackMesh = new THREE.Mesh(
    new RoundedBoxGeometry(LEVER_TOTAL_LENGTH * SCALE + 1.2, 0.14, 1.4, 2, 0.03),
    masonryDarkMat,
  );
  trackMesh.position.set(-0.2, 0.07, 0);
  leverGroup.add(trackMesh);

  // Target 1.0 m stone plinth on right end of lever
  const plinthH = LEVER_LIFT_HEIGHT * SCALE;
  const plinth = new THREE.Mesh(new RoundedBoxGeometry(1.45, plinthH, 1.45, 2, 0.04), masonryMat);
  plinth.position.set(3.25, plinthH / 2, 0);
  leverGroup.add(plinth);
  const leverHeightLabel = makeSpriteLabel('h = 1.0 m', '#0f766e', '#ffffff');
  leverHeightLabel.scale.set(1.38, 0.32, 1);
  leverHeightLabel.position.set(4.35, plinthH + 0.25, 0.5);
  leverGroup.add(leverHeightLabel);

  // Triangular granite fulcrum wedge
  const fulcrumShape = new THREE.Shape();
  fulcrumShape.moveTo(-0.46, 0);
  fulcrumShape.lineTo(0.46, 0);
  fulcrumShape.lineTo(0, 0.92);
  fulcrumShape.closePath();
  const fulcrumGeo = new THREE.ExtrudeGeometry(fulcrumShape, { depth: 1.05, bevelEnabled: false });
  fulcrumGeo.translate(0, 0, -0.525);
  const fulcrumMesh = new THREE.Mesh(fulcrumGeo, graniteMat);
  fulcrumMesh.position.y = 0.12;
  leverGroup.add(fulcrumMesh);

  // Pivoting cedar lever beam
  const leverPivot = new THREE.Group();
  leverGroup.add(leverPivot);
  const leverBeamLen = LEVER_TOTAL_LENGTH * SCALE;
  const leverBeam = new THREE.Mesh(new RoundedBoxGeometry(leverBeamLen, 0.22, 0.34, 2, 0.04), timberMat);
  leverPivot.add(leverBeam);

  // Effort-side pull rope
  const leverRope = makeCylinderBetween(ropeMat, 0.04);
  leverGroup.add(leverRope);

  // ---- Station 3: Pulley Block Crane ----
  const pulleyGroup = new THREE.Group();
  scene.add(pulleyGroup);

  const CRANE_X = 0.45;
  const CRANE_TOP_Y = PLATFORM_H + 2.55; // ~4.71 units

  // Tall A-frame timber gantry
  for (const cz of [-1.45, 1.45]) {
    const legL = makeCylinderBetween(timberMat, 0.11);
    positionCylinderBetween(legL, new THREE.Vector3(CRANE_X - 1.55, 0, cz), new THREE.Vector3(CRANE_X - 0.15, CRANE_TOP_Y, cz * 0.65));
    const legR = makeCylinderBetween(timberMat, 0.11);
    positionCylinderBetween(legR, new THREE.Vector3(CRANE_X + 1.55, 0, cz), new THREE.Vector3(CRANE_X + 0.15, CRANE_TOP_Y, cz * 0.65));
    pulleyGroup.add(legL, legR);
  }
  const topBeam = new THREE.Mesh(new RoundedBoxGeometry(3.8, 0.24, 0.34, 2, 0.04), timberMat);
  topBeam.position.set(CRANE_X, CRANE_TOP_Y, 0);
  pulleyGroup.add(topBeam);

  // Upper fixed pulley housing & 2 sheaves
  const upperBlock = new THREE.Group();
  upperBlock.position.set(CRANE_X, CRANE_TOP_Y - 0.46, 0);
  const upperFrame = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.54, 0.46, 2, 0.04), timberLightMat);
  upperBlock.add(upperFrame);
  const upperSheaves = [makeGroovedWheel(0.24), makeGroovedWheel(0.24)];
  upperSheaves[0].position.set(-0.22, -0.02, 0);
  upperSheaves[1].position.set(0.22, -0.02, 0);
  upperBlock.add(upperSheaves[0], upperSheaves[1]);
  pulleyGroup.add(upperBlock);

  // Guide sheave on left side of gantry for pulling rope
  const guideSheave = makeGroovedWheel(0.22);
  guideSheave.position.set(CRANE_X - 1.55, CRANE_TOP_Y - 0.25, 0);
  pulleyGroup.add(guideSheave);

  // Lower movable pulley housing & 2 sheaves
  const lowerBlock = new THREE.Group();
  const lowerFrame = new THREE.Mesh(new RoundedBoxGeometry(0.84, 0.48, 0.44, 2, 0.04), timberLightMat);
  lowerBlock.add(lowerFrame);
  const lowerSheaves = [makeGroovedWheel(0.22), makeGroovedWheel(0.22)];
  lowerSheaves[0].position.set(-0.2, 0, 0);
  lowerSheaves[1].position.set(0.2, 0, 0);
  lowerBlock.add(lowerSheaves[0], lowerSheaves[1]);
  pulleyGroup.add(lowerBlock);

  // Pool of 6 rope segments for pulley configurations (1–4 strands + guide + free pull)
  const pulleyRopes = [];
  for (let i = 0; i < 7; i += 1) {
    const seg = makeCylinderBetween(ropeMat, 0.036);
    pulleyGroup.add(seg);
    pulleyRopes.push(seg);
  }

  // ---- Force & Distance X-Ray Overlay ----
  const xrayGroup = new THREE.Group();
  scene.add(xrayGroup);

  const forceArrow = makeVectorArrow(0x2563eb);
  const weightArrow = makeVectorArrow(0xea580c);
  const distBar = makeCylinderBetween(distMat, 0.06);
  const forceLabel = makeSpriteLabel('F = 800 N', '#2563eb', '#ffffff');
  const weightLabel = makeSpriteLabel('G = 1200 N', '#ea580c', '#ffffff');
  const distLabel = makeSpriteLabel('d = 4.5 m', '#059669', '#ffffff');
  xrayGroup.add(forceArrow, weightArrow, distBar, forceLabel, weightLabel, distLabel);

  // ---- State & Animation ----
  let currentState = null;
  let currentMetrics = null;
  let liftProgress = 0; // 0..1
  let liftAnimating = false;
  let strainTimer = 0; // >0 triggers straining shake
  let onLiftCompleteCb = null;

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    if (isDark) {
      scene.background.setHex(0x1f162b);
      scene.fog.color.setHex(0x2f1d2e);
      hemiLight.color.setHex(0xffb870);
      hemiLight.groundColor.setHex(0x452b1f);
      hemiLight.intensity = 0.72;
      sunLight.color.setHex(0xff8e47);
      sunLight.intensity = 1.05;
      sunLight.position.set(-16, 8, -22);
      sunDisc.material.color.setHex(0xff6b35);
      sunDisc.position.set(-16, 5.2, -34);
      brazierFlames.forEach((f) => { f.visible = true; });
      brazierLights.forEach((l) => { l.intensity = 2.4; });
    } else {
      scene.background.setHex(0xd8ecff);
      scene.fog.color.setHex(0xebdcb8);
      hemiLight.color.setHex(0xfff7e0);
      hemiLight.groundColor.setHex(0xd4a96a);
      hemiLight.intensity = 0.95;
      sunLight.color.setHex(0xfff2cc);
      sunLight.intensity = 1.35;
      sunLight.position.set(14, 22, 12);
      sunDisc.material.color.setHex(0xffe484);
      sunDisc.position.set(-18, 16, -34);
      brazierFlames.forEach((f) => { f.visible = false; });
      brazierLights.forEach((l) => { l.intensity = 0; });
    }
  }

  function updateVisuals(timeSec = 0) {
    if (!currentState || !currentMetrics) return;
    const { machine, stoneWeight, showForces } = currentState;
    const m = currentMetrics;

    // Scale stone slightly by weight (600 / 1200 / 1800 N)
    const stoneScale = stoneWeight === 600 ? 0.86 : stoneWeight === 1800 ? 1.15 : 1.0;
    stoneBlock.scale.setScalar(stoneScale);
    const stoneHalfH = 0.41 * stoneScale;

    const p = easeInOutCubic(liftProgress);
    const shake = strainTimer > 0 ? Math.sin(timeSec * 42) * 0.06 * Math.min(1, strainTimer) : 0;

    // Visibility per station
    rampGroup.visible = machine === 'ramp';
    leverGroup.visible = machine === 'lever';
    pulleyGroup.visible = machine === 'pulley';
    platformGroup.visible = machine !== 'lever';
    xrayGroup.visible = Boolean(showForces);

    if (machine === 'ramp') {
      const L = m.rampLength * SCALE;
      const H = PLATFORM_H;
      const run = Math.sqrt(Math.max(0.5, L * L - H * H));
      const angle = Math.asin(Math.min(0.95, H / L));

      const bottomX = PLATFORM_LEFT_X - run;
      const midX = (bottomX + PLATFORM_LEFT_X) / 2;
      const midY = H / 2;

      rampDeck.scale.set(L, 1, 1);
      rampDeck.position.set(midX, midY - 0.08, 0);
      rampDeck.rotation.z = angle;

      rampRailFront.scale.set(L, 1, 1);
      rampRailFront.position.set(midX, midY + 0.04, 0.82);
      rampRailFront.rotation.z = angle;

      rampRailBack.scale.set(L, 1, 1);
      rampRailBack.position.set(midX, midY + 0.04, -0.82);
      rampRailBack.rotation.z = angle;

      // Support pillar under upper half of ramp
      rampSupport.scale.set(run * 0.46, H * 0.62, 1);
      rampSupport.position.set(PLATFORM_LEFT_X - run * 0.25, H * 0.31, 0);

      // Arrange logs along ramp
      const activeLogs = Math.min(rampLogs.length, Math.max(5, Math.round(m.rampLength * 1.05)));
      for (let i = 0; i < rampLogs.length; i += 1) {
        const log = rampLogs[i];
        if (i < activeLogs) {
          log.visible = true;
          const frac = (i + 0.5) / activeLogs;
          const lx = lerp(bottomX, PLATFORM_LEFT_X, frac);
          const ly = lerp(0, H, frac) + 0.04;
          log.position.set(lx, ly, 0);
          log.rotation.y = p * 12;
        } else {
          log.visible = false;
        }
      }

      // Stone rolls along ramp from bottom to top edge (and onto platform at p=1)
      const sFrac = 0.08 + p * 0.86;
      const sx = lerp(bottomX, PLATFORM_LEFT_X + 0.15, sFrac) + shake;
      const sy = lerp(0, H, Math.min(1, sFrac)) + stoneHalfH + 0.14;
      stoneBlock.position.set(sx, sy, 0);
      stoneBlock.rotation.set(0, 0, p > 0.94 ? lerp(angle, 0, (p - 0.94) / 0.06) : angle);

      // Winch drum spins & rope connects stone to winch
      winchDrum.rotation.y = p * 10;
      const stoneHook = new THREE.Vector3(
        sx + Math.cos(angle) * 0.55 * stoneScale,
        sy + Math.sin(angle) * 0.35 * stoneScale,
        0,
      );
      const winchAnchor = new THREE.Vector3(PLATFORM_LEFT_X + 0.75, PLATFORM_H + 0.56, 0);
      positionCylinderBetween(rampRope, stoneHook, winchAnchor);

      // Worker stands behind winch on platform pulling
      worker.position.set(PLATFORM_LEFT_X + 1.55 + shake * 0.6, PLATFORM_H, 0.05);
      worker.rotation.y = Math.PI;
      worker.rotation.z = strainTimer > 0 ? -0.22 : -0.1 * p;

      // X-Ray arrows
      if (showForces) {
        const slopeDir = new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0);
        const fLen = 0.6 + (m.actualForce / 1400) * 1.9;
        orientArrow(forceArrow, stoneHook, slopeDir, fLen);
        forceLabel.position.copy(stoneHook).addScaledVector(slopeDir, fLen + 0.55).add(new THREE.Vector3(0, 0.42, 0.3));
        forceLabel.userData.redraw(`F = ${m.actualForce} N`, '#2563eb', '#ffffff');

        const wOrigin = new THREE.Vector3(sx, sy - 0.1, 0.58);
        const wLen = 0.7 + (m.stoneWeight / 1800) * 1.5;
        orientArrow(weightArrow, wOrigin, new THREE.Vector3(0, -1, 0), wLen);
        weightLabel.position.set(sx - 0.15, sy - wLen - 0.45, 0.65);
        weightLabel.userData.redraw(`G = ${m.stoneWeight} N`, '#ea580c', '#ffffff');

        // Green distance ribbon parallel to ramp
        const dStart = new THREE.Vector3(bottomX, 0.25, 1.18);
        const dEnd = new THREE.Vector3(PLATFORM_LEFT_X, H + 0.25, 1.18);
        positionCylinderBetween(distBar, dStart, dEnd);
        distLabel.position.set(midX, midY - 0.48, 1.32);
        distLabel.userData.redraw(`d = ${m.distance} m`, '#059669', '#ffffff');
      }
    } else if (machine === 'lever') {
      const effortLen = m.effortArm * SCALE;
      const loadLen = m.loadArm * SCALE;
      // Right end of beam sits over the stone plinth around x = 2.65
      const loadEndX = 2.65;
      const fulcrumX = loadEndX - loadLen;
      const effortEndX = fulcrumX - effortLen;

      fulcrumMesh.position.x = fulcrumX;
      const pivotY = 1.04;
      leverPivot.position.set(fulcrumX, pivotY, 0);

      // Beam local center offset from pivot
      const beamCenterOffset = (loadLen - effortLen) / 2;
      leverBeam.position.set(beamCenterOffset, 0.12, 0);

      // Exact tilt angle so load end rises by LEVER_LIFT_HEIGHT
      const maxLiftAngle = Math.asin(Math.min(0.62, (LEVER_LIFT_HEIGHT * SCALE) / Math.max(0.8, loadLen)));
      const restAngle = -0.18;
      const targetAngle = restAngle + maxLiftAngle;
      const curAngle = lerp(restAngle, targetAngle, p) + shake * 0.35;
      leverPivot.rotation.z = curAngle;

      // Stone rests on right end of beam
      const stoneLocalX = loadLen - 0.22;
      const sx = fulcrumX + Math.cos(curAngle) * stoneLocalX;
      const sy = pivotY + Math.sin(curAngle) * stoneLocalX + stoneHalfH + 0.16;
      stoneBlock.position.set(sx, Math.max(stoneHalfH, sy), 0);
      stoneBlock.rotation.set(0, 0, curAngle * 0.65);

      // Effort end position
      const ex = fulcrumX - Math.cos(curAngle) * effortLen;
      const ey = pivotY - Math.sin(curAngle) * effortLen + 0.12;
      const workerHand = new THREE.Vector3(effortEndX - 0.1, 1.08, 0);
      positionCylinderBetween(leverRope, new THREE.Vector3(ex, ey, 0), workerHand);

      worker.position.set(effortEndX - 0.25 + shake * 0.5, 0, 0.25);
      worker.rotation.y = 0;
      worker.rotation.z = strainTimer > 0 ? 0.18 : 0.08 * p;

      if (showForces) {
        const fLen = 0.55 + Math.min(2.2, (m.actualForce / 1400) * 1.9);
        orientArrow(forceArrow, new THREE.Vector3(ex, ey + 0.1, 0.4), new THREE.Vector3(0, -1, 0), fLen);
        forceLabel.position.set(ex - 0.3, ey + 0.72, 0.5);
        forceLabel.userData.redraw(`F = ${m.actualForce} N`, '#2563eb', '#ffffff');

        const wLen = 0.7 + (m.stoneWeight / 1800) * 1.4;
        orientArrow(weightArrow, new THREE.Vector3(sx, sy + 0.45, 0.55), new THREE.Vector3(0, -1, 0), wLen);
        weightLabel.position.set(sx + 0.2, sy + 0.95, 0.6);
        weightLabel.userData.redraw(`G = ${m.stoneWeight} N`, '#ea580c', '#ffffff');

        // Green vertical stroke bar showing effort distance d
        const strokeTopY = Math.max(1.2, pivotY - Math.sin(restAngle) * effortLen);
        const strokeLen = Math.min(3.2, Math.max(0.45, m.distance * SCALE * 0.75));
        positionCylinderBetween(
          distBar,
          new THREE.Vector3(effortEndX - 0.95, Math.max(0.15, strokeTopY - strokeLen), 0.75),
          new THREE.Vector3(effortEndX - 0.95, strokeTopY, 0.75),
        );
        distLabel.position.set(effortEndX - 0.95, strokeTopY + 0.38, 0.85);
        distLabel.userData.redraw(`d = ${m.distance} m`, '#059669', '#ffffff');
      }
    } else if (machine === 'pulley') {
      const n = m.pulleyStrands;
      const liftY = p * PLATFORM_H;
      const sx = CRANE_X + shake * 0.6;
      const sy = stoneHalfH + liftY;
      stoneBlock.position.set(sx, sy, 0);
      stoneBlock.rotation.set(0, 0, 0);

      // Movable pulley block rides right above stone when n >= 2
      const hasMovable = n >= 2;
      lowerBlock.visible = hasMovable;
      const lowerY = sy + stoneHalfH + 0.38;
      lowerBlock.position.set(sx, lowerY, 0);

      // Show 1 or 2 sheaves per block based on strand count
      upperSheaves[0].visible = true;
      upperSheaves[1].visible = n >= 3;
      lowerSheaves[0].visible = n >= 2;
      lowerSheaves[1].visible = n >= 4;

      // Spin sheaves smoothly during lift
      const spin = p * Math.PI * 3.5 * n;
      upperSheaves[0].rotation.z = spin;
      upperSheaves[1].rotation.z = -spin;
      lowerSheaves[0].rotation.z = -spin;
      lowerSheaves[1].rotation.z = spin;
      guideSheave.rotation.z = spin;

      // Hide all rope segments first, then connect exact supporting strands
      pulleyRopes.forEach((r) => { r.visible = false; });
      const topY = CRANE_TOP_Y - 0.48;
      const hookY = hasMovable ? lowerY + 0.14 : sy + stoneHalfH + 0.08;

      const strandOffsets =
        n === 1 ? [0]
          : n === 2 ? [-0.2, 0.2]
            : n === 3 ? [-0.28, 0, 0.28]
              : [-0.3, -0.1, 0.1, 0.3];

      strandOffsets.forEach((ox, idx) => {
        positionCylinderBetween(
          pulleyRopes[idx],
          new THREE.Vector3(CRANE_X + ox, topY, 0),
          new THREE.Vector3(sx + ox, hookY, 0),
        );
      });

      // Top horizontal lead to guide sheave + pulling rope down to worker
      positionCylinderBetween(
        pulleyRopes[4],
        new THREE.Vector3(CRANE_X - 0.22, CRANE_TOP_Y - 0.26, 0),
        new THREE.Vector3(CRANE_X - 1.55, CRANE_TOP_Y - 0.25, 0),
      );
      const workerX = CRANE_X - 2.35 - p * Math.min(2.2, n * 0.55);
      const handPos = new THREE.Vector3(workerX + 0.32, 1.12, 0);
      positionCylinderBetween(
        pulleyRopes[5],
        new THREE.Vector3(CRANE_X - 1.55, CRANE_TOP_Y - 0.25, 0),
        handPos,
      );

      worker.position.set(workerX + shake * 0.5, 0, 0.12);
      worker.rotation.y = 0;
      worker.rotation.z = strainTimer > 0 ? 0.2 : 0.12 * p;

      if (showForces) {
        const pullDir = new THREE.Vector3(workerX - (CRANE_X - 1.55), -1.8, 0).normalize();
        const fLen = 0.55 + Math.min(2.1, (m.actualForce / 1400) * 1.9);
        orientArrow(forceArrow, new THREE.Vector3(CRANE_X - 1.75, 2.5, 0.4), pullDir, fLen);
        forceLabel.position.set(CRANE_X - 2.55, 2.95, 0.5);
        forceLabel.userData.redraw(`F = ${m.actualForce} N`, '#2563eb', '#ffffff');

        const wLen = 0.7 + (m.stoneWeight / 1800) * 1.4;
        orientArrow(weightArrow, new THREE.Vector3(sx + 0.65, sy + 0.35, 0.55), new THREE.Vector3(0, -1, 0), wLen);
        weightLabel.position.set(sx + 1.15, sy + 0.85, 0.6);
        weightLabel.userData.redraw(`G = ${m.stoneWeight} N`, '#ea580c', '#ffffff');

        // Green rope-pulled distance bar along ground behind worker
        const barLen = Math.min(4.8, 1.1 + (m.distance / 12) * 3.4);
        positionCylinderBetween(
          distBar,
          new THREE.Vector3(CRANE_X - 1.7, 0.28, 1.18),
          new THREE.Vector3(CRANE_X - 1.7 - barLen, 0.28, 1.18),
        );
        distLabel.position.set(CRANE_X - 1.7 - barLen / 2, 0.75, 1.25);
        distLabel.userData.redraw(`d = ${m.distance} m (${n}×)`, '#059669', '#ffffff');
      }
    }
  }

  // ---- Render Loop (visibility-aware + software WebGL throttling) ----
  let rafId = 0;
  let lastTime = performance.now();
  let lastRender = 0;
  const minFrameMs = isSoftware ? 50 : 16;

  function renderFrame(now) {
    rafId = requestAnimationFrame(renderFrame);
    if (document.hidden) return;
    if (now - lastRender < minFrameMs) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    lastRender = now;

    // Smooth camera preset transition
    if (cameraLerp) {
      cameraLerp.t = Math.min(1, cameraLerp.t + dt * 2.4);
      const k = easeInOutCubic(cameraLerp.t);
      camera.position.lerpVectors(cameraLerp.fromPos, cameraLerp.toPos, k);
      controls.target.lerpVectors(cameraLerp.fromTarget, cameraLerp.toTarget, k);
      controls.update();
      if (cameraLerp.t >= 1) cameraLerp = null;
    }

    // Lift animation
    if (liftAnimating) {
      liftProgress = Math.min(1, liftProgress + dt * 0.48);
      if (liftProgress >= 1) {
        liftAnimating = false;
        if (typeof onLiftCompleteCb === 'function') {
          const cb = onLiftCompleteCb;
          onLiftCompleteCb = null;
          cb();
        }
      }
    }

    if (strainTimer > 0) {
      strainTimer = Math.max(0, strainTimer - dt);
    }

    // Subtle flame flicker in sunset theme
    brazierFlames.forEach((f, idx) => {
      if (f.visible) {
        const s = 0.92 + Math.sin(now * 0.012 + idx * 2) * 0.12;
        f.scale.set(1, s, 1);
      }
    });

    updateVisuals(now * 0.001);
    renderer.render(scene, camera);
  }

  rafId = requestAnimationFrame(renderFrame);

  function onResize() {
    const w = container.clientWidth || window.innerWidth;
    const h = Math.max(1, container.clientHeight || window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    renderer.render(scene, camera);
  }
  window.addEventListener('resize', onResize);

  return {
    sync(state, metrics, { resetLift = false } = {}) {
      currentState = state;
      currentMetrics = metrics;
      if (resetLift) {
        liftProgress = 0;
        liftAnimating = false;
        strainTimer = 0;
      }
      updateVisuals(performance.now() * 0.001);
      renderer.render(scene, camera);
    },
    startLift(onComplete) {
      liftProgress = 0;
      liftAnimating = true;
      strainTimer = 0;
      onLiftCompleteCb = onComplete || null;
    },
    triggerStrain() {
      liftProgress = 0;
      liftAnimating = false;
      strainTimer = 0.85;
    },
    resetLift() {
      liftProgress = 0;
      liftAnimating = false;
      strainTimer = 0;
      updateVisuals(performance.now() * 0.001);
      renderer.render(scene, camera);
    },
    setCameraPreset(name, instant = false) {
      const preset = CAMERA_PRESETS[name] || CAMERA_PRESETS.overview;
      if (instant) {
        cameraLerp = null;
        camera.position.copy(preset.pos);
        controls.target.copy(preset.target);
        controls.update();
        renderer.render(scene, camera);
        return;
      }
      cameraLerp = {
        t: 0,
        fromPos: camera.position.clone(),
        toPos: preset.pos.clone(),
        fromTarget: controls.target.clone(),
        toTarget: preset.target.clone(),
      };
    },
    setTheme(theme) {
      applyTheme(theme);
      renderer.render(scene, camera);
    },
    dispose() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      renderer.dispose();
    },
  };
}
