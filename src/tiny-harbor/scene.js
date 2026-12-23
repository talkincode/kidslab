// Full-screen 3D Sunlit Harbor & Glass Buoyancy Dock (Three.js, local vendor)
import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { CARGO_TYPES, HULL_SPECS } from './model.mjs';

const SCALE_M = 0.66; // 1 meter of draft/height -> 0.66 3D units
const WATER_Y = 0;
const FLOOR_Y = -2.35;

// Camera presets shifted so the harbor tank sits cleanly left of the 336px panel
const CAMERA_PRESETS = {
  overview: {
    pos: new THREE.Vector3(2.8, 3.8, 12.6),
    target: new THREE.Vector3(1.5, -0.15, 0),
  },
  underwater: {
    pos: new THREE.Vector3(1.4, -0.35, 10.6),
    target: new THREE.Vector3(1.35, -0.55, 0),
  },
  deck: {
    pos: new THREE.Vector3(1.5, 9.6, 5.2),
    target: new THREE.Vector3(1.45, 0.2, 0),
  },
  bow: {
    pos: new THREE.Vector3(10.8, 1.9, 2.2),
    target: new THREE.Vector3(0.2, 0.1, 1.15),
  },
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function makeSpriteLabel(initialText, bgColor = '#0ea5e9', fgColor = '#ffffff') {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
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
    ctx.strokeStyle = '#0f172a';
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

    ctx.font = '800 28px system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);
    tex.needsUpdate = true;
  }

  draw(initialText, bgColor, fgColor);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.75, 0.42, 1);
  sprite.userData.redraw = draw;
  return sprite;
}

function makeForceArrow(colorHex, directionY) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.32,
    roughness: 0.3,
    metalness: 0.1,
  });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1, 14), mat);
  shaft.position.y = directionY * 0.5;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.5, 16), mat);
  cone.position.y = directionY * 1.15;
  if (directionY < 0) cone.rotation.z = Math.PI;
  group.add(shaft, cone);
  group.userData = { shaft, cone, directionY };
  return group;
}

function setArrowLength(arrow, length) {
  const len = Math.max(0.35, Math.min(2.6, length));
  const { shaft, cone, directionY } = arrow.userData;
  shaft.scale.set(1, len, 1);
  shaft.position.y = directionY * (len * 0.5);
  cone.position.y = directionY * (len + 0.22);
}

export function createHarborScene(container, { onUserInteract } = {}) {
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

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
  renderer.shadowMap.enabled = false; // Software WebGL fast path
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#bce6ff');
  scene.fog = new THREE.Fog('#bce6ff', 28, 72);

  const camera = new THREE.PerspectiveCamera(
    42,
    (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
    0.1,
    120,
  );
  camera.position.copy(CAMERA_PRESETS.overview.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = false; // Avoid idle wakeups in software WebGL
  controls.minDistance = 5.5;
  controls.maxDistance = 24;
  controls.maxPolarAngle = Math.PI * 0.54;
  controls.target.copy(CAMERA_PRESETS.overview.target);
  controls.update();

  let userDragging = false;
  controls.addEventListener('start', () => {
    userDragging = true;
    cameraGoal = null;
    if (onUserInteract) onUserInteract();
  });
  controls.addEventListener('end', () => {
    userDragging = false;
  });

  // Lighting
  const hemiLight = new THREE.HemisphereLight('#ffffff', '#3b82a6', 1.15);
  scene.add(hemiLight);
  const sunLight = new THREE.DirectionalLight('#fff5db', 1.45);
  sunLight.position.set(10, 16, 12);
  scene.add(sunLight);
  const fillLight = new THREE.DirectionalLight('#7dd3fc', 0.55);
  fillLight.position.set(-10, 6, -8);
  scene.add(fillLight);

  // =========================================================================
  // 1. Background Ocean, Wooden Pier, Lighthouse, Crane & Clouds
  // =========================================================================
  const farOceanMat = new THREE.MeshStandardMaterial({
    color: '#2299d4',
    roughness: 0.35,
    metalness: 0.08,
  });
  const farOcean = new THREE.Mesh(new THREE.PlaneGeometry(140, 120), farOceanMat);
  farOcean.rotation.x = -Math.PI / 2;
  farOcean.position.set(0, -2.55, -24);
  scene.add(farOcean);

  // Wooden Harbor Pier behind the glass tank
  const harborBg = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#b07b4f', roughness: 0.85 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#7c5334', roughness: 0.9 });
  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(18, 0.38, 4.6), woodMat);
  pierDeck.position.set(0, 0.35, -5.8);
  harborBg.add(pierDeck);

  for (let x = -7.5; x <= 7.5; x += 3.0) {
    const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 3.4, 10), darkWoodMat);
    piling.position.set(x, -1.0, -3.9);
    harborBg.add(piling);
  }

  // Red-and-White Lighthouse on left pier
  const lighthouse = new THREE.Group();
  lighthouse.position.set(-6.4, 0.54, -6.2);
  const lhBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.85, 1.05, 1.1, 14),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.6 }),
  );
  lhBase.position.y = 0.55;
  const lhStripe1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.7, 0.85, 1.25, 14),
    new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.5 }),
  );
  lhStripe1.position.y = 1.72;
  const lhStripe2 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.7, 1.25, 14),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 }),
  );
  lhStripe2.position.y = 2.97;
  const lhLampMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#facc15',
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });
  const lhLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.65, 12), lhLampMat);
  lhLamp.position.y = 3.92;
  const lhRoof = new THREE.Mesh(
    new THREE.ConeGeometry(0.62, 0.75, 14),
    new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.45 }),
  );
  lhRoof.position.y = 4.62;
  lighthouse.add(lhBase, lhStripe1, lhStripe2, lhLamp, lhRoof);
  harborBg.add(lighthouse);

  // Yellow Harbor Gantry Crane behind right pier
  const crane = new THREE.Group();
  crane.position.set(4.6, 0.54, -5.6);
  const craneMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.42, metalness: 0.25 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5, metalness: 0.45 });
  [-1.0, 1.0].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.4, 0.28), craneMat);
    leg.position.set(lx, 2.2, 0);
    crane.add(leg);
  });
  const boom = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.32, 4.6), craneMat);
  boom.position.set(0, 4.35, 1.2);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 6), steelMat);
  cable.position.set(0, 3.55, 2.6);
  const hook = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.35), steelMat);
  hook.position.set(0, 2.8, 2.6);
  crane.add(boom, cable, hook);
  harborBg.add(crane);

  // Fluffy Clouds
  const clouds = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 });
  [
    [-8.5, 6.2, -16],
    [1.8, 7.1, -19],
    [9.4, 5.8, -15],
  ].forEach(([cx, cy, cz]) => {
    const c = new THREE.Group();
    c.position.set(cx, cy, cz);
    const p1 = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 10), cloudMat);
    const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 10), cloudMat);
    p2.position.set(1.0, -0.15, 0);
    const p3 = new THREE.Mesh(new THREE.SphereGeometry(0.78, 12, 10), cloudMat);
    p3.position.set(-0.95, -0.2, 0);
    c.add(p1, p2, p3);
    clouds.add(c);
  });
  scene.add(harborBg, clouds);

  // =========================================================================
  // 2. Transparent Glass Buoyancy Tank & Water
  // =========================================================================
  const tankW = 10.6;
  const tankD = 5.8;
  const tankH = 4.0;
  const tankGroup = new THREE.Group();

  // Sandy seabed floor
  const floorMat = new THREE.MeshStandardMaterial({ color: '#e9d2a2', roughness: 0.92 });
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(tankW, 0.28, tankD), floorMat);
  floorMesh.position.y = FLOOR_Y - 0.14;
  tankGroup.add(floorMesh);

  // Decorative pebbles on seabed
  const pebbleMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.85 });
  for (let i = 0; i < 12; i += 1) {
    const p = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16 + (i % 3) * 0.06, 0), pebbleMat);
    p.scale.y = 0.55;
    p.position.set(-4.1 + i * 0.74, FLOOR_Y + 0.04, ((i * 1.7) % 3.6) - 1.8);
    tankGroup.add(p);
  }

  // Tank metal frame pillars & rims
  const frameMat = new THREE.MeshStandardMaterial({ color: '#1e3a5f', roughness: 0.4, metalness: 0.45 });
  const postPositions = [
    [-tankW / 2, -tankD / 2],
    [tankW / 2, -tankD / 2],
    [-tankW / 2, tankD / 2],
    [tankW / 2, tankD / 2],
  ];
  postPositions.forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, tankH, 0.18), frameMat);
    post.position.set(px, FLOOR_Y + tankH / 2, pz);
    tankGroup.add(post);
  });

  // Top & bottom rims
  [FLOOR_Y, FLOOR_Y + tankH].forEach((ry) => {
    const barFront = new THREE.Mesh(new THREE.BoxGeometry(tankW + 0.2, 0.14, 0.16), frameMat);
    barFront.position.set(0, ry, tankD / 2);
    const barBack = barFront.clone();
    barBack.position.z = -tankD / 2;
    const barLeft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, tankD), frameMat);
    barLeft.position.set(-tankW / 2, ry, 0);
    const barRight = barLeft.clone();
    barRight.position.x = tankW / 2;
    tankGroup.add(barFront, barBack, barLeft, barRight);
  });

  // Glass walls (lightweight transparent standard material, no double-pass transmission)
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#e0f2fe',
    transparent: true,
    opacity: 0.16,
    roughness: 0.1,
    metalness: 0.1,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(tankW, tankH), glassMat);
  frontGlass.position.set(0, FLOOR_Y + tankH / 2, tankD / 2 - 0.01);
  const backGlass = frontGlass.clone();
  backGlass.position.z = -tankD / 2 + 0.01;
  const leftGlass = new THREE.Mesh(new THREE.PlaneGeometry(tankD, tankH), glassMat);
  leftGlass.rotation.y = Math.PI / 2;
  leftGlass.position.set(-tankW / 2 + 0.01, FLOOR_Y + tankH / 2, 0);
  const rightGlass = leftGlass.clone();
  rightGlass.position.x = tankW / 2 - 0.01;
  tankGroup.add(frontGlass, backGlass, leftGlass, rightGlass);

  // Water volume inside tank (from FLOOR_Y to WATER_Y = 0)
  const waterDepth = WATER_Y - FLOOR_Y;
  const waterVolMat = new THREE.MeshStandardMaterial({
    color: '#22b8cf',
    transparent: true,
    opacity: 0.34,
    roughness: 0.18,
    metalness: 0.05,
    depthWrite: false,
  });
  const waterVolume = new THREE.Mesh(
    new THREE.BoxGeometry(tankW - 0.18, waterDepth, tankD - 0.18),
    waterVolMat,
  );
  waterVolume.position.y = FLOOR_Y + waterDepth / 2;
  tankGroup.add(waterVolume);

  // Animated water surface plane
  const surfaceGeo = new THREE.PlaneGeometry(tankW - 0.18, tankD - 0.18, 22, 12);
  surfaceGeo.rotateX(-Math.PI / 2);
  const surfaceBaseY = new Float32Array(surfaceGeo.attributes.position.count);
  for (let i = 0; i < surfaceBaseY.length; i += 1) {
    surfaceBaseY[i] = surfaceGeo.attributes.position.getY(i);
  }
  const waterSurfaceMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.56,
    roughness: 0.16,
    metalness: 0.12,
    side: THREE.DoubleSide,
  });
  const waterSurface = new THREE.Mesh(surfaceGeo, waterSurfaceMat);
  waterSurface.position.y = WATER_Y;
  tankGroup.add(waterSurface);

  // Expanding splash ripple ring on cargo drop / hull swap
  const rippleMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const rippleRing = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.12, 32), rippleMat);
  rippleRing.rotation.x = -Math.PI / 2;
  rippleRing.position.y = WATER_Y + 0.03;
  tankGroup.add(rippleRing);

  // Left-side 3D Draft Ruler (0 m to 2.5 m below waterline)
  const rulerGroup = new THREE.Group();
  rulerGroup.position.set(-tankW / 2 + 0.35, 0, tankD / 2 - 0.25);
  const rulerPole = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 2.3, 0.08),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 }),
  );
  rulerPole.position.y = -1.0;
  rulerGroup.add(rulerPole);
  for (let m = 0; m <= 2.5; m += 0.5) {
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.045, 0.06),
      new THREE.MeshStandardMaterial({ color: m === 0 ? '#0ea5e9' : '#0f172a' }),
    );
    tick.position.set(0.16, -m * SCALE_M, 0);
    rulerGroup.add(tick);
  }
  const draftMarkerMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#ef4444',
    emissiveIntensity: 0.45,
  });
  const draftMarker = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.32, 10), draftMarkerMat);
  draftMarker.rotation.z = -Math.PI / 2;
  draftMarker.position.set(0.42, -0.5, 0);
  rulerGroup.add(draftMarker);
  tankGroup.add(rulerGroup);

  // Bubbles rising when steel block sinks
  const bubbleGroup = new THREE.Group();
  const bubbleMat = new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.72 });
  const bubbles = [];
  for (let i = 0; i < 10; i += 1) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.06 + (i % 3) * 0.02, 8, 8), bubbleMat);
    b.userData = {
      x: ((i * 0.67) % 1.4) - 0.7,
      z: ((i * 0.93) % 1.2) - 0.6,
      phase: i * 0.63,
    };
    bubbleGroup.add(b);
    bubbles.push(b);
  }
  bubbleGroup.visible = false;
  tankGroup.add(bubbleGroup);

  scene.add(tankGroup);

  // =========================================================================
  // 3. Vessel Root (3 Hull Types + Dynamic 3D Containers)
  // =========================================================================
  const vesselRoot = new THREE.Group();
  scene.add(vesselRoot);

  // (A) Solid Steel Block (18 t)
  const steelBlockMesh = new THREE.Group();
  const steelBodyMat = new THREE.MeshStandardMaterial({
    color: '#475569',
    roughness: 0.34,
    metalness: 0.76,
  });
  const steelCube = new THREE.Mesh(new RoundedBoxGeometry(1.55, 1.05, 1.25, 3, 0.1), steelBodyMat);
  steelCube.position.y = 0.525;
  const ringMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.35, metalness: 0.6 });
  [-0.4, 0.4].forEach((rx) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 8, 16), ringMat);
    ring.position.set(rx, 1.12, 0);
    steelBlockMesh.add(ring);
  });
  const steelTag = makeSpriteLabel('18 t STEEL', '#334155', '#f8fafc');
  steelTag.scale.set(1.3, 0.32, 1);
  steelTag.position.set(0, 1.5, 0);
  steelBlockMesh.add(steelCube, steelTag);
  vesselRoot.add(steelBlockMesh);

  // (B) Narrow Boat (10 t)
  const narrowBoatMesh = new THREE.Group();
  const nbH = HULL_SPECS['narrow-boat'].hullHeightM * SCALE_M;
  const nbRedMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.42 });
  const nbWhiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.45 });
  const nbDeckMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.65 });

  const nbLower = new THREE.Mesh(new RoundedBoxGeometry(3.8, nbH * 0.48, 1.55, 2, 0.14), nbRedMat);
  nbLower.position.y = nbH * 0.24;
  const nbUpper = new THREE.Mesh(new RoundedBoxGeometry(4.0, nbH * 0.54, 1.72, 2, 0.12), nbWhiteMat);
  nbUpper.position.y = nbH * 0.72;
  const nbBow = new THREE.Mesh(new THREE.ConeGeometry(0.86, 1.25, 4), nbWhiteMat);
  nbBow.rotation.z = -Math.PI / 2;
  nbBow.rotation.x = Math.PI / 4;
  nbBow.position.set(2.52, nbH * 0.58, 0);
  const nbDeck = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.08, 1.52), nbDeckMat);
  nbDeck.position.y = nbH + 0.02;
  const nbCabin = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.72, 1.1, 2, 0.08), nbWhiteMat);
  nbCabin.position.set(-1.35, nbH + 0.4, 0);
  const nbWindow = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.3, 0.92),
    new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.15, metalness: 0.3 }),
  );
  nbWindow.position.set(-0.92, nbH + 0.48, 0);
  narrowBoatMesh.add(nbLower, nbUpper, nbBow, nbDeck, nbCabin, nbWindow);
  vesselRoot.add(narrowBoatMesh);

  // (C) Wide Cargo Ship (18 t steel hollow hull!)
  const wideCargoMesh = new THREE.Group();
  const wcH = HULL_SPECS['wide-cargo'].hullHeightM * SCALE_M;
  const wcRedMat = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.46 });
  const wcBlueMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.42 });
  const wcStripeMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 });
  const wcDeckMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.72 });

  const wcLower = new THREE.Mesh(new RoundedBoxGeometry(5.6, wcH * 0.46, 3.15, 2, 0.16), wcRedMat);
  wcLower.position.y = wcH * 0.23;
  const wcPlimsoll = new THREE.Mesh(new THREE.BoxGeometry(5.68, 0.11, 3.22), wcStripeMat);
  wcPlimsoll.position.y = wcH * 0.48;
  const wcUpper = new THREE.Mesh(new RoundedBoxGeometry(5.75, wcH * 0.5, 3.25, 2, 0.14), wcBlueMat);
  wcUpper.position.y = wcH * 0.75;
  const wcBow = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 1.48, 1.35, 4), wcBlueMat);
  wcBow.rotation.z = -Math.PI / 2;
  wcBow.rotation.x = Math.PI / 4;
  wcBow.position.set(3.45, wcH * 0.62, 0);
  const wcDeck = new THREE.Mesh(new THREE.BoxGeometry(5.35, 0.09, 2.95), wcDeckMat);
  wcDeck.position.y = wcH + 0.03;

  // Deck Zone Guides (Port = -Z, Center = 0, Starboard = +Z)
  const zoneColors = ['#38bdf8', '#fbbf24', '#f472b6'];
  [-0.95, 0, 0.95].forEach((zz, i) => {
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 0.03, 0.76),
      new THREE.MeshBasicMaterial({ color: zoneColors[i], transparent: true, opacity: 0.42 }),
    );
    pad.position.set(0.45, wcH + 0.09, zz);
    wideCargoMesh.add(pad);
  });

  // Superstructure Bridge at stern (-X)
  const bridge1 = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.95, 2.35, 2, 0.08), nbWhiteMat);
  bridge1.position.set(-2.05, wcH + 0.52, 0);
  const bridge2 = new THREE.Mesh(new RoundedBoxGeometry(0.85, 0.65, 2.6, 2, 0.07), nbWhiteMat);
  bridge2.position.set(-2.0, wcH + 1.28, 0);
  const bridgeGlassMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0284c7',
    emissiveIntensity: 0.25,
    roughness: 0.15,
  });
  const bridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 2.25), bridgeGlassMat);
  bridgeGlass.position.set(-1.58, wcH + 1.32, 0);
  const funnel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.3, 0.75, 12),
    new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.45 }),
  );
  funnel.position.set(-2.22, wcH + 1.9, 0);
  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.06, 0.9, 8),
    new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.4 }),
  );
  mast.position.set(-1.82, wcH + 2.02, 0);

  wideCargoMesh.add(
    wcLower,
    wcPlimsoll,
    wcUpper,
    wcBow,
    wcDeck,
    bridge1,
    bridge2,
    bridgeGlass,
    funnel,
    mast,
  );
  vesselRoot.add(wideCargoMesh);

  // Dynamic Containers Group attached to vesselRoot so they tilt & sink with the ship
  const cargoGroup = new THREE.Group();
  vesselRoot.add(cargoGroup);

  const containerMaterials = {
    light: new THREE.MeshStandardMaterial({ color: CARGO_TYPES.light.color, roughness: 0.44 }),
    medium: new THREE.MeshStandardMaterial({ color: CARGO_TYPES.medium.color, roughness: 0.44 }),
    heavy: new THREE.MeshStandardMaterial({ color: CARGO_TYPES.heavy.color, roughness: 0.44 }),
  };
  const stripeDarkMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.7 });

  function rebuildCargoMeshes(state) {
    while (cargoGroup.children.length > 0) {
      cargoGroup.remove(cargoGroup.children[0]);
    }
    const spec = HULL_SPECS[state.hull];
    if (!spec.canCarryCargo) return;

    const deckY = spec.hullHeightM * SCALE_M + 0.09;
    const isWide = state.hull === 'wide-cargo';
    const zoneZ = isWide
      ? { port: -0.95, center: 0, starboard: 0.95 }
      : { port: -0.48, center: 0, starboard: 0.48 };
    const boxW = isWide ? 1.85 : 1.15;
    const boxH = isWide ? 0.56 : 0.42;
    const boxD = isWide ? 0.68 : 0.4;
    const baseX = isWide ? 0.45 : 0.45;

    for (const zone of ['port', 'center', 'starboard']) {
      const list = state.cargo[zone] || [];
      list.forEach((type, idx) => {
        const c = new THREE.Group();
        const body = new THREE.Mesh(
          new RoundedBoxGeometry(boxW, boxH, boxD, 2, 0.04),
          containerMaterials[type] || containerMaterials.medium,
        );
        const rib1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, boxH * 0.86, boxD + 0.02), stripeDarkMat);
        rib1.position.x = -boxW * 0.28;
        const rib2 = rib1.clone();
        rib2.position.x = boxW * 0.28;
        c.add(body, rib1, rib2);
        c.position.set(baseX, deckY + boxH * 0.5 + idx * (boxH + 0.04), zoneZ[zone]);
        cargoGroup.add(c);
      });
    }
  }

  // =========================================================================
  // 4. Force X-Ray Overlay (Buoyancy F_b, Gravity G, Displaced Water Box)
  // =========================================================================
  const forceGroup = new THREE.Group();
  const buoyArrow = makeForceArrow('#0ea5e9', 1);
  const gravArrow = makeForceArrow('#f97316', -1);
  const buoyLabel = makeSpriteLabel('Fb 265 kN', '#0284c7', '#ffffff');
  const gravLabel = makeSpriteLabel('G 265 kN', '#ea580c', '#ffffff');

  // Displaced water glowing volume box below waterline
  const dispBoxMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const dispBox = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), dispBoxMat);
  const dispWire = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
    new THREE.LineBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.85 }),
  );
  dispBox.add(dispWire);

  // Alert waterline glow ring (red when overloaded/capsized)
  const alertRingMat = new THREE.MeshBasicMaterial({
    color: '#ef4444',
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const alertRing = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.05, 36), alertRingMat);
  alertRing.rotation.x = -Math.PI / 2;
  alertRing.position.y = WATER_Y + 0.04;

  forceGroup.add(buoyArrow, gravArrow, buoyLabel, gravLabel, dispBox, alertRing);
  scene.add(forceGroup);

  // =========================================================================
  // 5. Simulation State & Smooth Animation
  // =========================================================================
  let currentHull = 'wide-cargo';
  let currentWater = 'fresh';
  let currentStatus = 'safe';
  let showForces = true;

  let targetVesselY = -0.5;
  let currentVesselY = -0.5;
  let targetRollRad = 0;
  let currentRollRad = 0;
  let targetDraftM = 0.8;
  let currentDraftM = 0.8;
  let targetBuoyKN = 265;
  let targetGravKN = 265;

  let rippleProgress = 1;
  let cameraGoal = null;
  let timeSec = 0;
  let slowFrames = 0;
  let frameSkip = 0;
  let lastFrameMs = performance.now();
  let rafId = null;

  const targetWaterVolColor = new THREE.Color('#22b8cf');
  const targetWaterSurfColor = new THREE.Color('#38bdf8');

  function triggerRipple() {
    rippleProgress = 0;
  }

  function updateFromModel(state, physics) {
    const hullChanged = currentHull !== state.hull;
    currentHull = state.hull;
    currentWater = state.water;
    currentStatus = physics.status;
    showForces = state.showForces;

    steelBlockMesh.visible = currentHull === 'steel-block';
    narrowBoatMesh.visible = currentHull === 'narrow-boat';
    wideCargoMesh.visible = currentHull === 'wide-cargo';
    bubbleGroup.visible = physics.sunk;

    rebuildCargoMeshes(state);

    targetDraftM = physics.draftM;
    targetBuoyKN = physics.buoyancyKN;
    targetGravKN = physics.gravityKN;

    if (physics.sunk) {
      targetVesselY = FLOOR_Y + 0.05;
    } else {
      targetVesselY = WATER_Y - physics.draftM * SCALE_M;
    }

    // Positive rollDeg means starboard (+Z) goes down -> positive rotation around X axis
    targetRollRad = THREE.MathUtils.degToRad(physics.rollDeg);

    // Water color tint: freshwater aqua vs deeper ocean sapphire
    if (currentWater === 'sea') {
      targetWaterVolColor.set('#0284c7');
      targetWaterSurfColor.set('#0ea5e9');
    } else {
      targetWaterVolColor.set('#22b8cf');
      targetWaterSurfColor.set('#38bdf8');
    }

    buoyLabel.userData.redraw(`Fb ${Math.round(physics.buoyancyKN)} kN`, '#0284c7', '#ffffff');
    gravLabel.userData.redraw(`G ${Math.round(physics.gravityKN)} kN`, '#ea580c', '#ffffff');

    if (hullChanged) {
      triggerRipple();
    }
  }

  function setView(presetName) {
    const preset = CAMERA_PRESETS[presetName];
    if (!preset) return;
    cameraGoal = {
      pos: preset.pos.clone(),
      target: preset.target.clone(),
    };
  }

  function setTheme(theme) {
    const dark = theme === 'dark';
    const sky = dark ? '#0b1d35' : '#bce6ff';
    scene.background.set(sky);
    scene.fog.color.set(sky);
    hemiLight.intensity = dark ? 0.62 : 1.15;
    sunLight.intensity = dark ? 0.72 : 1.45;
    lhLampMat.emissiveIntensity = dark ? 1.8 : 0.95;
    bridgeGlassMat.emissiveIntensity = dark ? 1.1 : 0.25;
    farOceanMat.color.set(dark ? '#0d3b66' : '#2299d4');
  }

  function onResize() {
    const w = container.clientWidth || window.innerWidth;
    const h = Math.max(1, container.clientHeight || window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener('resize', onResize);

  function animate(nowMs) {
    rafId = requestAnimationFrame(animate);
    if (document.hidden) {
      lastFrameMs = nowMs;
      return;
    }

    const rawDtMs = nowMs - lastFrameMs;
    lastFrameMs = nowMs;
    // Software WebGL throttle guard
    if (rawDtMs > 55) {
      slowFrames = Math.min(slowFrames + 1, 10);
    } else if (slowFrames > 0) {
      slowFrames -= 1;
    }
    if (slowFrames >= 4) {
      frameSkip = (frameSkip + 1) % 2;
      if (frameSkip === 1) return;
    }

    const dt = Math.min(rawDtMs / 1000, 0.05);
    timeSec += dt;

    // Smooth camera preset transition
    if (cameraGoal && !userDragging) {
      const k = 1 - Math.exp(-5.5 * dt);
      camera.position.lerp(cameraGoal.pos, k);
      controls.target.lerp(cameraGoal.target, k);
      controls.update();
      if (camera.position.distanceTo(cameraGoal.pos) < 0.03) {
        cameraGoal = null;
      }
    }

    // Smooth vessel physics interpolation + gentle ocean bobbing
    const smooth = 1 - Math.exp(-6.0 * dt);
    currentVesselY = lerp(currentVesselY, targetVesselY, smooth);
    currentRollRad = lerp(currentRollRad, targetRollRad, smooth);
    currentDraftM = lerp(currentDraftM, targetDraftM, smooth);

    const bobY = currentStatus === 'sunk' ? 0 : Math.sin(timeSec * 2.1) * 0.032;
    const bobRoll = currentStatus === 'sunk' ? 0 : Math.cos(timeSec * 1.6) * 0.012;
    vesselRoot.position.y = currentVesselY + bobY;
    vesselRoot.rotation.x = currentRollRad + bobRoll;

    // Draft ruler marker tracks current draft
    draftMarker.position.y = -Math.min(2.5, currentDraftM) * SCALE_M;

    // Smooth water color transition
    waterVolMat.color.lerp(targetWaterVolColor, smooth);
    waterSurfaceMat.color.lerp(targetWaterSurfColor, smooth);

    // Subtle animated wave vertices on water surface
    const posAttr = surfaceGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i += 1) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      const wave = Math.sin(x * 0.85 + timeSec * 2.3) * 0.03 + Math.cos(z * 1.1 + timeSec * 1.8) * 0.022;
      posAttr.setY(i, surfaceBaseY[i] + wave);
    }
    posAttr.needsUpdate = true;

    // Splash ripple ring
    if (rippleProgress < 1) {
      rippleProgress = Math.min(1, rippleProgress + dt * 1.45);
      const s = 0.8 + rippleProgress * 2.6;
      rippleRing.scale.set(s, s, 1);
      rippleMat.opacity = (1 - rippleProgress) * 0.65;
    } else {
      rippleMat.opacity = 0;
    }

    // Sunk bubbles
    if (bubbleGroup.visible) {
      bubbles.forEach((b) => {
        const t = (timeSec * 0.75 + b.userData.phase) % 1;
        b.position.set(
          b.userData.x + Math.sin(timeSec * 3 + b.userData.phase) * 0.08,
          FLOOR_Y + 0.5 + t * (WATER_Y - FLOOR_Y - 0.55),
          b.userData.z,
        );
      });
    }

    // Force X-Ray arrows & displaced water volume box
    forceGroup.visible = showForces;
    if (showForces) {
      const buoyLen = 0.45 + Math.min(2.1, targetBuoyKN / 340);
      const gravLen = 0.45 + Math.min(2.1, targetGravKN / 340);
      setArrowLength(buoyArrow, buoyLen);
      setArrowLength(gravArrow, gravLen);

      buoyArrow.position.set(-1.15, currentVesselY + 0.05, 0);
      buoyLabel.position.set(-1.15, currentVesselY + buoyLen + 0.68, 0);

      const topY = currentVesselY + HULL_SPECS[currentHull].hullHeightM * SCALE_M + 0.65;
      gravArrow.position.set(1.15, topY, 0);
      gravLabel.position.set(1.15, topY - gravLen - 0.52, 0);

      // Displaced water box dimensions
      const dims =
        currentHull === 'steel-block'
          ? { w: 1.68, d: 1.38 }
          : currentHull === 'narrow-boat'
            ? { w: 4.1, d: 1.78 }
            : { w: 5.85, d: 3.35 };
      const dispH = Math.max(0.18, currentDraftM * SCALE_M);
      dispBox.scale.set(dims.w, dispH, dims.d);
      dispBox.position.set(0, currentStatus === 'sunk' ? FLOOR_Y + dispH * 0.55 : WATER_Y - dispH * 0.5, 0);

      // Alert pulse ring on capsize or sunk
      if (currentStatus === 'capsize' || currentStatus === 'sunk') {
        alertRingMat.opacity = 0.35 + Math.abs(Math.sin(timeSec * 5.2)) * 0.45;
      } else {
        alertRingMat.opacity = 0;
      }
    }

    // Gentle cloud drift
    clouds.children.forEach((c, idx) => {
      c.position.x += dt * (0.14 + idx * 0.03);
      if (c.position.x > 16) c.position.x = -16;
    });

    renderer.render(scene, camera);
  }

  rafId = requestAnimationFrame(animate);

  return {
    updateFromModel,
    setView,
    setTheme,
    triggerRipple,
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      renderer.dispose();
    },
  };
}
