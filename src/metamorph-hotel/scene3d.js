import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

const CAMERA_PRESETS = {
  overview: { pos: [5.6, 4.1, 6.8], target: [0.85, 1.35, 0.0] },
  closeup:  { pos: [2.8, 2.35, 3.6], target: [0.35, 1.45, 0.1] },
  topdown:  { pos: [0.9, 7.6, 2.8], target: [0.75, 0.9, 0.0] },
  xray:     { pos: [2.2, 2.05, 3.1], target: [0.25, 1.45, 0.15] },
};

function makeMonarchWingTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  // Wing silhouette gradient fill
  const grad = ctx.createLinearGradient(0, 20, 240, 230);
  grad.addColorStop(0, '#ff7b00');
  grad.addColorStop(0.55, '#ff9f1c');
  grad.addColorStop(1, '#f59e0b');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(16, 130);
  ctx.bezierCurveTo(30, 20, 175, 12, 236, 74);
  ctx.bezierCurveTo(246, 130, 205, 224, 118, 232);
  ctx.bezierCurveTo(56, 236, 20, 190, 16, 130);
  ctx.closePath();
  ctx.fill();

  // Thick black border
  ctx.lineWidth = 22;
  ctx.strokeStyle = '#18181b';
  ctx.stroke();

  // Monarch black veins
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#18181b';
  const veins = [
    [22, 130, 212, 68],
    [22, 130, 224, 116],
    [22, 130, 200, 168],
    [22, 130, 148, 216],
    [82, 92, 162, 46],
    [110, 148, 178, 195],
  ];
  for (const [x1, y1, x2, y2] of veins) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // White marginal dots along black border
  ctx.fillStyle = '#fffbeb';
  const dots = [
    [195, 42], [218, 60], [230, 86], [230, 114], [218, 144],
    [200, 174], [176, 198], [148, 216], [116, 226], [84, 220],
  ];
  for (const [dx, dy] of dots) {
    ctx.beginPath();
    ctx.arc(dx, dy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGrasshopperWingTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 128);

  const grad = ctx.createLinearGradient(0, 0, 256, 128);
  grad.addColorStop(0, 'rgba(132, 204, 22, 0.85)');
  grad.addColorStop(0.6, 'rgba(190, 242, 100, 0.7)');
  grad.addColorStop(1, 'rgba(236, 252, 203, 0.45)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(128, 64, 120, 42, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(63, 98, 18, 0.55)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.lineWidth = 1.8;
  for (let i = 1; i <= 5; i++) {
    ctx.beginPath();
    ctx.moveTo(14, 64);
    ctx.quadraticCurveTo(128, 20 + i * 16, 242, 64);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLeafGeometry(length = 1.0, width = 0.46) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(length * 0.25, width * 0.7, length * 0.75, width * 0.65, length, 0);
  shape.bezierCurveTo(length * 0.75, -width * 0.65, length * 0.25, -width * 0.7, 0, 0);
  const geo = new THREE.ShapeGeometry(shape, 10);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

export function createMetamorphScene(container, callbacks = {}) {
  const width = container.clientWidth || 960;
  const height = container.clientHeight || 640;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  const gl = renderer.getContext();
  const dbg = gl && gl.getExtension('WEBGL_debug_renderer_info');
  const rendererName = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
  const isSoftwareWebGL = /swiftshader|llvmpipe|software|mesa offscreen/i.test(rendererName);

  renderer.setPixelRatio(isSoftwareWebGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = false;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#e8f4ec');
  scene.fog = new THREE.Fog('#e8f4ec', 16, 36);

  if (!isSoftwareWebGL) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmrem.dispose();
    } catch {
      // Fallback safely to lights
    }
  }

  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
  camera.position.set(...CAMERA_PRESETS.overview.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 2.1;
  controls.maxDistance = 13.5;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.target.set(...CAMERA_PRESETS.overview.target);

  controls.addEventListener('start', () => {
    cameraAnim = null;
    if (typeof callbacks.onUserInteract === 'function') {
      callbacks.onUserInteract();
    }
  });

  // Lighting: bright warm conservatory sun + sky bounce
  const hemiLight = new THREE.HemisphereLight('#fffdf5', '#7da889', 1.25);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#fff4d6', 1.65);
  sunLight.position.set(6, 10, 5);
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight('#c7e8ff', 0.65);
  fillLight.position.set(-6, 4, -4);
  scene.add(fillLight);

  // Subtle floor backdrop plane
  const floorMat = new THREE.MeshStandardMaterial({ color: '#dcebe0', roughness: 0.92, metalness: 0.0 });
  const floorMesh = new THREE.Mesh(new THREE.CircleGeometry(22, 48), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = -0.35;
  scene.add(floorMesh);

  // ==========================================================
  // TERRARIUM ARCHITECTURAL FRAME (Warm Oak + Brass Greenhouse)
  // ==========================================================
  const terrarium = new THREE.Group();
  scene.add(terrarium);

  const oakMat = new THREE.MeshStandardMaterial({ color: '#9a683e', roughness: 0.62, metalness: 0.05 });
  const darkOakMat = new THREE.MeshStandardMaterial({ color: '#6b4423', roughness: 0.7, metalness: 0.05 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d4a34a', roughness: 0.32, metalness: 0.78 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#e0f7ff',
    roughness: 0.12,
    metalness: 0.1,
    transparent: true,
    opacity: 0.13,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const W = 4.6;
  const D = 3.2;
  const wallH = 2.45;
  const roofH = 0.85;

  // Oak base plinth
  const basePlinth = new THREE.Mesh(new RoundedBoxGeometry(W + 0.36, 0.44, D + 0.36, 4, 0.07), oakMat);
  basePlinth.position.y = -0.12;
  terrarium.add(basePlinth);

  const innerTray = new THREE.Mesh(new RoundedBoxGeometry(W + 0.08, 0.14, D + 0.08, 2, 0.03), darkOakMat);
  innerTray.position.y = 0.12;
  terrarium.add(innerTray);

  // Brass corner feet
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.14, 12), brassMat);
      foot.position.set(sx * (W * 0.46), -0.34, sz * (D * 0.44));
      terrarium.add(foot);
    }
  }

  // Front brass hotel nameplate
  const plaque = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.2, 0.06, 2, 0.02), brassMat);
  plaque.position.set(0, -0.12, D * 0.5 + 0.18);
  terrarium.add(plaque);

  // Brass frame pillars & rails
  const strutR = 0.035;
  const halfW = W / 2;
  const halfD = D / 2;
  const baseY = 0.16;
  const topY = baseY + wallH;
  const ridgeY = topY + roofH;

  function addStrut(p1, p2, radius = strutR) {
    const v1 = new THREE.Vector3(...p1);
    const v2 = new THREE.Vector3(...p2);
    const len = v1.distanceTo(v2);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 8), brassMat);
    mesh.position.copy(v1).add(v2).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v2.clone().sub(v1).normalize());
    terrarium.add(mesh);
  }

  // 4 vertical corner posts
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addStrut([sx * halfW, baseY, sz * halfD], [sx * halfW, topY, sz * halfD], 0.042);
    }
  }
  // Top perimeter rails
  addStrut([-halfW, topY, halfD], [halfW, topY, halfD]);
  addStrut([-halfW, topY, -halfD], [halfW, topY, -halfD]);
  addStrut([-halfW, topY, -halfD], [-halfW, topY, halfD]);
  addStrut([halfW, topY, -halfD], [halfW, topY, halfD]);

  // Pitched greenhouse gable roof
  addStrut([-halfW, ridgeY, 0], [halfW, ridgeY, 0], 0.04);
  for (const sx of [-1, 1]) {
    addStrut([sx * halfW, topY, halfD], [sx * halfW, ridgeY, 0]);
    addStrut([sx * halfW, topY, -halfD], [sx * halfW, ridgeY, 0]);
  }
  // Mid roof rafters
  addStrut([0, topY, halfD], [0, ridgeY, 0], 0.026);
  addStrut([0, topY, -halfD], [0, ridgeY, 0], 0.026);

  // Subtle back & side glass panes (leave front open-feel for crystal clarity)
  const backGlass = new THREE.Mesh(new THREE.PlaneGeometry(W, wallH), glassMat);
  backGlass.position.set(0, baseY + wallH / 2, -halfD);
  terrarium.add(backGlass);

  const sideGlassL = new THREE.Mesh(new THREE.PlaneGeometry(D, wallH), glassMat);
  sideGlassL.rotation.y = Math.PI / 2;
  sideGlassL.position.set(-halfW, baseY + wallH / 2, 0);
  terrarium.add(sideGlassL);

  const sideGlassR = new THREE.Mesh(new THREE.PlaneGeometry(D, wallH), glassMat);
  sideGlassR.rotation.y = -Math.PI / 2;
  sideGlassR.position.set(halfW, baseY + wallH / 2, 0);
  terrarium.add(sideGlassR);

  // Floating sunlit pollen motes
  const moteCount = isSoftwareWebGL ? 18 : 36;
  const moteGeo = new THREE.SphereGeometry(0.024, 6, 6);
  const moteMat = new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.7 });
  const motes = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
  const moteSeeds = [];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < moteCount; i++) {
    moteSeeds.push({
      x: (Math.random() - 0.5) * (W - 0.6),
      y: 0.5 + Math.random() * 2.2,
      z: (Math.random() - 0.5) * (D - 0.6),
      phase: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 0.5,
    });
  }
  terrarium.add(motes);

  // ==========================================================
  // ROOM 1: MONARCH BUTTERFLY (Complete Metamorphosis)
  // ==========================================================
  const butterflyRoom = new THREE.Group();
  terrarium.add(butterflyRoom);

  const soilMat = new THREE.MeshStandardMaterial({ color: '#6d4c35', roughness: 0.92 });
  const mossMat = new THREE.MeshStandardMaterial({ color: '#5fa343', roughness: 0.86 });
  const stemMat = new THREE.MeshStandardMaterial({ color: '#3f7d20', roughness: 0.72 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#4ea832', roughness: 0.58, side: THREE.DoubleSide });
  const brightLeafMat = new THREE.MeshStandardMaterial({ color: '#65c443', roughness: 0.52, side: THREE.DoubleSide });
  const barkMat = new THREE.MeshStandardMaterial({ color: '#785032', roughness: 0.85 });

  // Ground bed
  const bSoil = new THREE.Mesh(new RoundedBoxGeometry(W - 0.14, 0.24, D - 0.14, 3, 0.05), soilMat);
  bSoil.position.y = 0.24;
  butterflyRoom.add(bSoil);

  // Mossy mounds & stones
  for (const [mx, mz, mr] of [[-1.3, 0.6, 0.65], [1.2, -0.5, 0.72], [0.1, 0.7, 0.55], [-0.8, -0.7, 0.6]]) {
    const mound = new THREE.Mesh(new THREE.SphereGeometry(mr, 14, 10), mossMat);
    mound.scale.set(1.2, 0.35, 1.0);
    mound.position.set(mx, 0.34, mz);
    butterflyRoom.add(mound);
  }

  // Main milkweed branch + hanging twig for chrysalis
  const mainStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.085, 1.95, 10), stemMat);
  mainStem.position.set(-0.65, 1.25, -0.15);
  mainStem.rotation.z = -0.18;
  butterflyRoom.add(mainStem);

  const upperTwig = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.048, 1.45, 8), barkMat);
  upperTwig.position.set(0.15, 2.08, -0.1);
  upperTwig.rotation.z = Math.PI / 2 - 0.16;
  butterflyRoom.add(upperTwig);

  // Lush milkweed leaves
  const leafGeo = makeLeafGeometry(1.15, 0.52);
  const heroLeaf = new THREE.Mesh(leafGeo, brightLeafMat);
  heroLeaf.position.set(-0.55, 1.18, -0.05);
  heroLeaf.rotation.set(0.12, -0.25, 0.08);
  butterflyRoom.add(heroLeaf);

  const extraLeaves = [
    { pos: [-0.72, 0.92, -0.2], rot: [0.18, 2.35, 0.1], scale: 0.92 },
    { pos: [-0.52, 1.56, -0.22], rot: [-0.1, -1.2, 0.12], scale: 0.85 },
    { pos: [-0.62, 1.48, -0.08], rot: [0.15, 0.75, 0.05], scale: 0.88 },
  ];
  for (const lf of extraLeaves) {
    const m = new THREE.Mesh(leafGeo, leafMat);
    m.position.set(...lf.pos);
    m.rotation.set(...lf.rot);
    m.scale.setScalar(lf.scale);
    butterflyRoom.add(m);
  }

  // Sunny milkweed flower clusters on the right side
  const flowerStem = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.055, 1.45, 8), stemMat);
  flowerStem.position.set(1.22, 1.0, 0.15);
  flowerStem.rotation.z = 0.12;
  butterflyRoom.add(flowerStem);

  const petalOrangeMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.42 });
  const petalYellowMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.38 });
  const flowerGroup = new THREE.Group();
  flowerGroup.position.set(1.12, 1.72, 0.15);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), i % 2 === 0 ? petalOrangeMat : petalYellowMat);
    bloom.position.set(Math.cos(ang) * 0.17, Math.sin(i * 1.4) * 0.06, Math.sin(ang) * 0.17);
    flowerGroup.add(bloom);
  }
  const centerBloom = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), petalYellowMat);
  centerBloom.position.y = 0.06;
  flowerGroup.add(centerBloom);
  butterflyRoom.add(flowerGroup);

  // --- Butterfly Stage 0: Pearl Eggs ---
  const bEggGroup = new THREE.Group();
  bEggGroup.position.set(0.02, 1.25, 0.12);
  const eggMat = new THREE.MeshStandardMaterial({ color: '#fefce8', roughness: 0.28, metalness: 0.05 });
  const eggGlowMat = new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.45 });
  const bEggGlows = [];
  for (const [ex, ez] of [[0, 0], [0.13, 0.06], [-0.11, 0.07], [0.04, -0.11], [-0.07, -0.06]]) {
    const egg = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), eggMat);
    egg.scale.set(0.85, 1.25, 0.85);
    egg.position.set(ex, 0.05, ez);
    bEggGroup.add(egg);

    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), eggGlowMat);
    glow.position.copy(egg.position);
    bEggGroup.add(glow);
    bEggGlows.push(glow);
  }
  butterflyRoom.add(bEggGroup);

  // --- Butterfly Stage 1: Striped Caterpillar ---
  const bLarvaGroup = new THREE.Group();
  bLarvaGroup.position.set(-0.08, 1.29, 0.08);
  const catColors = ['#facc15', '#18181b', '#f8fafc'];
  const catMats = catColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 }));
  const catSegments = [];
  for (let i = 0; i < 10; i++) {
    const r = i === 0 ? 0.105 : 0.092 + Math.sin((i / 9) * Math.PI) * 0.026;
    const seg = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), catMats[i % 3]);
    seg.position.set(0.38 - i * 0.115, 0, 0);
    bLarvaGroup.add(seg);
    catSegments.push(seg);
  }
  // Cute antennae tentacles on caterpillar head & tail
  const tentMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.5 });
  for (const sz of [-1, 1]) {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.015, 0.22, 6), tentMat);
    ant.position.set(0.45, 0.1, sz * 0.06);
    ant.rotation.set(sz * 0.35, 0, -0.5);
    bLarvaGroup.add(ant);
  }
  // X-Ray chewing mouthpart highlight
  const larvaXrayRing = new THREE.Mesh(
    new THREE.RingGeometry(0.11, 0.155, 20),
    new THREE.MeshBasicMaterial({ color: '#f97316', side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  );
  larvaXrayRing.position.set(0.48, 0.0, 0.12);
  bLarvaGroup.add(larvaXrayRing);
  butterflyRoom.add(bLarvaGroup);

  // --- Butterfly Stage 2: Emerald & Gold Chrysalis (Pupa) ---
  const bPupaGroup = new THREE.Group();
  bPupaGroup.position.set(0.32, 2.02, -0.06);

  const silkStem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.18, 6), tentMat);
  silkStem.position.y = -0.08;
  bPupaGroup.add(silkStem);

  const pupaShellMat = new THREE.MeshStandardMaterial({
    color: '#22c55e',
    roughness: 0.22,
    metalness: 0.1,
    transparent: true,
    opacity: 0.92,
  });
  const pupaShell = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 16), pupaShellMat);
  pupaShell.scale.set(0.82, 1.55, 0.82);
  pupaShell.position.y = -0.46;
  bPupaGroup.add(pupaShell);

  // Metallic 24k gold rim dots on chrysalis
  const goldDotMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.18, metalness: 0.92, emissive: '#b45309', emissiveIntensity: 0.35 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), goldDotMat);
    dot.position.set(Math.cos(a) * 0.19, -0.34, Math.sin(a) * 0.19);
    bPupaGroup.add(dot);
  }

  // Internal X-Ray folded orange wing buds inside chrysalis!
  const pupaInnerGroup = new THREE.Group();
  pupaInnerGroup.position.y = -0.48;
  const innerWingMat = new THREE.MeshBasicMaterial({ color: '#ff7b00', transparent: true, opacity: 0.9, side: THREE.DoubleSide });
  const innerWingL = new THREE.Mesh(new THREE.CircleGeometry(0.16, 14), innerWingMat);
  innerWingL.scale.set(0.7, 1.35, 1);
  innerWingL.position.set(-0.07, 0, 0.03);
  innerWingL.rotation.y = -0.35;
  pupaInnerGroup.add(innerWingL);
  const innerWingR = innerWingL.clone();
  innerWingR.position.x = 0.07;
  innerWingR.rotation.y = 0.35;
  pupaInnerGroup.add(innerWingR);
  const innerCore = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.045, 0.24, 6, 10),
    new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.95 })
  );
  pupaInnerGroup.add(innerCore);
  bPupaGroup.add(pupaInnerGroup);
  butterflyRoom.add(bPupaGroup);

  // --- Butterfly Stage 3: Adult Monarch Butterfly ---
  const bAdultGroup = new THREE.Group();
  bAdultGroup.position.set(0.75, 1.95, 0.18);

  const bBodyMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.4 });
  const bThorax = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.34, 6, 10), bBodyMat);
  bThorax.rotation.z = Math.PI / 2;
  bAdultGroup.add(bThorax);

  const bHead = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), bBodyMat);
  bHead.position.set(0.24, 0.02, 0);
  bAdultGroup.add(bHead);

  // Antennae
  for (const sz of [-1, 1]) {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.26, 6), bBodyMat);
    ant.position.set(0.32, 0.11, sz * 0.06);
    ant.rotation.set(sz * 0.3, 0, -0.55);
    bAdultGroup.add(ant);
  }

  // Coiled proboscis (siphoning mouthpart) highlighted in X-Ray
  const proboscis = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.012, 8, 16, Math.PI * 1.45),
    new THREE.MeshStandardMaterial({ color: '#fbbf24', emissive: '#d97706', emissiveIntensity: 0.5, roughness: 0.3 })
  );
  proboscis.position.set(0.3, -0.05, 0);
  bAdultGroup.add(proboscis);

  // Textured articulated wings
  const monarchWingTex = makeMonarchWingTexture();
  const monarchWingMat = new THREE.MeshStandardMaterial({
    map: monarchWingTex,
    transparent: true,
    alphaTest: 0.15,
    side: THREE.DoubleSide,
    roughness: 0.42,
  });

  const wingPivotL = new THREE.Group();
  const wingMeshL = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.76), monarchWingMat);
  wingMeshL.rotation.x = -Math.PI / 2;
  wingMeshL.position.set(0.04, 0, -0.44);
  wingPivotL.add(wingMeshL);
  bAdultGroup.add(wingPivotL);

  const wingPivotR = new THREE.Group();
  const wingMeshR = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.76), monarchWingMat);
  wingMeshR.rotation.x = -Math.PI / 2;
  wingMeshR.scale.y = -1;
  wingMeshR.position.set(0.04, 0, 0.44);
  wingPivotR.add(wingMeshR);
  bAdultGroup.add(wingPivotR);

  butterflyRoom.add(bAdultGroup);

  // ==========================================================
  // ROOM 2: GREEN TREE FROG (Amphibian Metamorphosis)
  // ==========================================================
  const frogRoom = new THREE.Group();
  frogRoom.visible = false;
  terrarium.add(frogRoom);

  // Left half: clear pond basin
  const pondFloor = new THREE.Mesh(
    new RoundedBoxGeometry(2.3, 0.16, D - 0.18, 2, 0.03),
    new THREE.MeshStandardMaterial({ color: '#8d7b64', roughness: 0.9 })
  );
  pondFloor.position.set(-1.05, 0.2, 0);
  frogRoom.add(pondFloor);

  // Pond water volume
  const waterMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    roughness: 0.15,
    metalness: 0.05,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  });
  const pondWater = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.74, D - 0.22), waterMat);
  pondWater.position.set(-1.05, 0.65, 0);
  frogRoom.add(pondWater);

  // Underwater pebbles & swaying waterweeds
  const pebbleMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.8 });
  for (const [px, pz, pr] of [[-1.6, 0.5, 0.18], [-0.7, -0.6, 0.22], [-1.3, -0.3, 0.15], [-0.4, 0.65, 0.16]]) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(pr, 10, 8), pebbleMat);
    p.scale.set(1.2, 0.55, 1.0);
    p.position.set(px, 0.3, pz);
    frogRoom.add(p);
  }
  const weedMeshes = [];
  for (const [wx, wz, wh] of [[-1.85, -0.75, 0.68], [-1.68, -0.58, 0.56], [-0.55, -0.85, 0.62]]) {
    const w = new THREE.Mesh(new THREE.ConeGeometry(0.06, wh, 6), stemMat);
    w.position.set(wx, 0.28 + wh / 2, wz);
    frogRoom.add(w);
    weedMeshes.push(w);
  }

  // Right half: mossy shore + floating lily pads
  const shoreBank = new THREE.Mesh(new RoundedBoxGeometry(2.15, 0.88, D - 0.16, 4, 0.18), mossMat);
  shoreBank.position.set(1.12, 0.58, 0);
  frogRoom.add(shoreBank);

  // Main lily pad (for adult frog)
  const lilyPadMat = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.45 });
  const lilyPadGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.045, 24, 1, false, 0.22, Math.PI * 1.88);
  const heroLilyPad = new THREE.Mesh(lilyPadGeo, lilyPadMat);
  heroLilyPad.position.set(0.35, 1.05, 0.28);
  frogRoom.add(heroLilyPad);

  // Pink water lily blossom
  const lotusGroup = new THREE.Group();
  lotusGroup.position.set(1.25, 1.08, -0.62);
  const lotusMat = new THREE.MeshStandardMaterial({ color: '#f472b6', roughness: 0.35 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), lotusMat);
    petal.scale.set(0.6, 1.3, 0.4);
    petal.position.set(Math.cos(a) * 0.12, 0.08, Math.sin(a) * 0.12);
    petal.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
    lotusGroup.add(petal);
  }
  const lotusCore = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), petalYellowMat);
  lotusCore.position.y = 0.09;
  lotusGroup.add(lotusCore);
  frogRoom.add(lotusGroup);

  // --- Frog Stage 0: Jelly Frogspawn ---
  const fEggGroup = new THREE.Group();
  fEggGroup.position.set(-1.15, 0.96, 0.15);
  const jellyMat = new THREE.MeshStandardMaterial({ color: '#e0f2fe', roughness: 0.12, transparent: true, opacity: 0.52 });
  const yolkMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rad = i < 4 ? 0.08 : 0.22;
    const jelly = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), jellyMat);
    jelly.position.set(Math.cos(a) * rad, (i % 3) * 0.03 - 0.03, Math.sin(a) * rad);
    fEggGroup.add(jelly);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), yolkMat);
    core.position.copy(jelly.position);
    fEggGroup.add(core);
  }
  frogRoom.add(fEggGroup);

  // --- Frog Stage 1: Swimming Tadpole ---
  const fTadpoleGroup = new THREE.Group();
  fTadpoleGroup.position.set(-1.05, 0.68, 0.15);
  const tadMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.32 });
  const tadHead = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), tadMat);
  tadHead.scale.set(1.25, 0.92, 0.95);
  fTadpoleGroup.add(tadHead);

  const tadTailPivot = new THREE.Group();
  tadTailPivot.position.set(-0.14, 0, 0);
  const tadTail = new THREE.Mesh(
    new THREE.ConeGeometry(0.075, 0.52, 8),
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.35, transparent: true, opacity: 0.85 })
  );
  tadTail.rotation.z = Math.PI / 2;
  tadTail.position.x = -0.24;
  tadTailPivot.add(tadTail);
  fTadpoleGroup.add(tadTailPivot);

  // Glowing cyan external gills for X-Ray
  const tadGillMat = new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.92 });
  const tadGills = new THREE.Group();
  for (const sz of [-1, 1]) {
    const g = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.03, 0.16, 6), tadGillMat);
    g.position.set(-0.04, 0.02, sz * 0.15);
    g.rotation.x = sz * 1.1;
    tadGills.add(g);
  }
  fTadpoleGroup.add(tadGills);
  frogRoom.add(fTadpoleGroup);

  // --- Frog Stage 2: Legged Froglet (Shrinking Tail) ---
  const fFrogletGroup = new THREE.Group();
  fFrogletGroup.position.set(-0.12, 1.03, 0.25);
  const frogletMat = new THREE.MeshStandardMaterial({ color: '#4ade80', roughness: 0.38 });
  const flBody = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), frogletMat);
  flBody.scale.set(1.25, 0.82, 0.95);
  fFrogletGroup.add(flBody);

  const flTailPivot = new THREE.Group();
  flTailPivot.position.set(-0.2, -0.02, 0);
  const flTail = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.42, 8), frogletMat);
  flTail.rotation.z = Math.PI / 2;
  flTail.position.x = -0.2;
  flTailPivot.add(flTail);
  fFrogletGroup.add(flTailPivot);

  const flHindLegs = new THREE.Group();
  const flFrontLegs = new THREE.Group();
  for (const sz of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.18, 6, 8), frogletMat);
    hl.position.set(-0.1, -0.08, sz * 0.17);
    hl.rotation.set(sz * 0.4, 0, 0.6);
    flHindLegs.add(hl);

    const fl = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.13, 6, 8), frogletMat);
    fl.position.set(0.12, -0.09, sz * 0.14);
    fl.rotation.set(sz * 0.3, 0, -0.4);
    flFrontLegs.add(fl);
  }
  fFrogletGroup.add(flHindLegs);
  fFrogletGroup.add(flFrontLegs);
  frogRoom.add(fFrogletGroup);

  // --- Frog Stage 3: Adult Green Tree Frog ---
  const fAdultGroup = new THREE.Group();
  fAdultGroup.position.set(0.35, 1.24, 0.28);
  const frogGreenMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.28 });
  const frogBellyMat = new THREE.MeshStandardMaterial({ color: '#dcfce7', roughness: 0.45 });
  const eyeGoldMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.2 });

  const fBody = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), frogGreenMat);
  fBody.scale.set(1.22, 0.85, 1.02);
  fAdultGroup.add(fBody);

  const fBelly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), frogBellyMat);
  fBelly.scale.set(1.12, 0.65, 0.92);
  fBelly.position.set(0.04, -0.08, 0);
  fAdultGroup.add(fBelly);

  // Pulsing vocal sac
  const fVocalSac = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), frogBellyMat);
  fVocalSac.position.set(0.26, -0.06, 0);
  fAdultGroup.add(fVocalSac);

  // Big golden eyes
  for (const sz of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), eyeGoldMat);
    eye.position.set(0.2, 0.19, sz * 0.15);
    fAdultGroup.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), bBodyMat);
    pupil.position.set(0.26, 0.2, sz * 0.16);
    fAdultGroup.add(pupil);

    // Muscular folded hind legs
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.24, 6, 8), frogGreenMat);
    thigh.position.set(-0.15, -0.1, sz * 0.24);
    thigh.rotation.set(sz * 0.2, 0, 0.95);
    fAdultGroup.add(thigh);

    // Front legs
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.2, 6, 8), frogGreenMat);
    arm.position.set(0.18, -0.14, sz * 0.2);
    arm.rotation.set(sz * 0.25, 0, -0.35);
    fAdultGroup.add(arm);
  }

  // X-Ray glowing lung sacs on adult frog
  const frogLungsXray = new THREE.Group();
  const lungMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.72 });
  for (const sz of [-1, 1]) {
    const lung = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), lungMat);
    lung.scale.set(1.25, 0.85, 0.85);
    lung.position.set(0.02, 0.14, sz * 0.16);
    frogLungsXray.add(lung);
  }
  fAdultGroup.add(frogLungsXray);
  frogRoom.add(fAdultGroup);

  // ==========================================================
  // ROOM 3: GREEN GRASSHOPPER (Incomplete Metamorphosis · NO Pupa!)
  // ==========================================================
  const hopperRoom = new THREE.Group();
  hopperRoom.visible = false;
  terrarium.add(hopperRoom);

  const warmSoilMat = new THREE.MeshStandardMaterial({ color: '#9c6b3b', roughness: 0.92 });
  const meadowMat = new THREE.MeshStandardMaterial({ color: '#65a30d', roughness: 0.84 });

  // Left soil slope (with egg pod chamber) + right grassy meadow
  const soilSlope = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.62, D - 0.18, 3, 0.12), warmSoilMat);
  soilSlope.position.set(-1.12, 0.44, 0);
  hopperRoom.add(soilSlope);

  const meadowFloor = new THREE.Mesh(new RoundedBoxGeometry(2.5, 0.36, D - 0.18, 3, 0.08), meadowMat);
  meadowFloor.position.set(0.95, 0.32, 0);
  hopperRoom.add(meadowFloor);

  // Tall swaying grass blades
  const grassBladeMat = new THREE.MeshStandardMaterial({ color: '#4d7c0f', roughness: 0.62, side: THREE.DoubleSide });
  const brightGrassMat = new THREE.MeshStandardMaterial({ color: '#84cc16', roughness: 0.55, side: THREE.DoubleSide });
  const grassBlades = [];
  const bladeCoords = [
    [0.2, -0.7, 1.35], [0.55, -0.5, 1.55], [1.1, -0.65, 1.65], [1.55, -0.25, 1.45],
    [1.4, 0.55, 1.25], [0.75, 0.75, 1.15], [-0.15, -0.85, 1.1], [1.75, 0.2, 1.5],
  ];
  for (let i = 0; i < bladeCoords.length; i++) {
    const [gx, gz, gh] = bladeCoords[i];
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.065, gh, 5), i % 2 === 0 ? grassBladeMat : brightGrassMat);
    blade.position.set(gx, 0.45 + gh / 2, gz);
    blade.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.14;
    hopperRoom.add(blade);
    grassBlades.push(blade);
  }

  // Helper to build a grasshopper (nymph or adult)
  const hopperWingTex = makeGrasshopperWingTexture();
  function buildGrasshopper({ scale = 1, hasFullWings = true }) {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: hasFullWings ? '#65a30d' : '#84cc16', roughness: 0.38 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: '#d9f99d', roughness: 0.5 });

    // Abdomen + thorax + head
    const abdomen = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.52, 6, 10), bodyMat);
    abdomen.rotation.z = Math.PI / 2 + 0.08;
    abdomen.position.set(-0.22, 0.06, 0);
    g.add(abdomen);

    const thorax = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.22), bodyMat);
    thorax.position.set(0.16, 0.1, 0);
    g.add(thorax);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10), bodyMat);
    head.scale.set(0.95, 1.22, 0.92);
    head.position.set(0.36, 0.11, 0);
    g.add(head);

    // Eyes & antennae
    for (const sz of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), new THREE.MeshStandardMaterial({ color: '#1c1917', roughness: 0.2 }));
      eye.position.set(0.41, 0.16, sz * 0.09);
      g.add(eye);

      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.012, 0.42, 6), bodyMat);
      ant.position.set(0.48, 0.27, sz * 0.07);
      ant.rotation.set(sz * 0.25, 0, -0.65);
      g.add(ant);

      // Powerful bent hind leg
      const femur = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.36, 6, 8), bodyMat);
      femur.position.set(-0.08, 0.18, sz * 0.17);
      femur.rotation.z = -0.65;
      g.add(femur);

      const tibia = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.46, 6), bellyMat);
      tibia.position.set(-0.26, 0.04, sz * 0.18);
      tibia.rotation.z = 0.55;
      g.add(tibia);

      // Front & mid legs
      const fLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.24, 6), bodyMat);
      fLeg.position.set(0.24, -0.06, sz * 0.14);
      fLeg.rotation.set(sz * 0.3, 0, -0.35);
      g.add(fLeg);

      const mLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.25, 6), bodyMat);
      mLeg.position.set(0.08, -0.06, sz * 0.15);
      mLeg.rotation.set(sz * 0.3, 0, 0.15);
      g.add(mLeg);
    }

    // Wings vs Short Wing Pads!
    const wingsGroup = new THREE.Group();
    if (hasFullWings) {
      const wMat = new THREE.MeshStandardMaterial({
        map: hopperWingTex,
        transparent: true,
        side: THREE.DoubleSide,
        roughness: 0.35,
      });
      for (const sz of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.34), wMat);
        wing.position.set(-0.24, 0.2, sz * 0.12);
        wing.rotation.set(sz * 0.25, sz * 0.12, 0.12);
        wingsGroup.add(wing);
      }
    } else {
      // Short wing pads on nymph (clearly visible in X-Ray!)
      const padMat = new THREE.MeshStandardMaterial({ color: '#bef264', emissive: '#65a30d', emissiveIntensity: 0.35, roughness: 0.4 });
      for (const sz of [-1, 1]) {
        const pad = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), padMat);
        pad.scale.set(1.5, 0.45, 0.55);
        pad.position.set(-0.02, 0.2, sz * 0.1);
        wingsGroup.add(pad);
      }
    }
    g.add(wingsGroup);
    g.scale.setScalar(scale);
    return { group: g, wingsGroup };
  }

  // --- Grasshopper Stage 0: Soil Egg Pod ---
  const hEggGroup = new THREE.Group();
  hEggGroup.position.set(-0.95, 0.72, 0.55);
  const podOuter = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.18, 0.28, 8, 12),
    new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.7, transparent: true, opacity: 0.62 })
  );
  podOuter.rotation.z = 0.25;
  hEggGroup.add(podOuter);
  const hEggMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.38 });
  for (let i = 0; i < 6; i++) {
    const eg = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.1, 6, 8), hEggMat);
    eg.position.set((i % 2 === 0 ? -0.05 : 0.05), -0.1 + Math.floor(i / 2) * 0.09, 0.03);
    eg.rotation.z = 0.25;
    hEggGroup.add(eg);
  }
  hopperRoom.add(hEggGroup);

  // --- Grasshopper Stage 1: Green Nymph (NO pupa, short wing pads + molted shell) ---
  const hNymphBuilt = buildGrasshopper({ scale: 0.78, hasFullWings: false });
  const hNymphGroup = hNymphBuilt.group;
  hNymphGroup.position.set(0.55, 0.78, 0.22);
  hopperRoom.add(hNymphGroup);

  // Pale translucent molted exoskeleton next to nymph
  const moltShell = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.08, 0.28, 6, 8),
    new THREE.MeshStandardMaterial({ color: '#ecfccb', transparent: true, opacity: 0.48, roughness: 0.6 })
  );
  moltShell.rotation.z = Math.PI / 2 - 0.15;
  moltShell.position.set(-0.22, 0.62, 0.42);
  hopperRoom.add(moltShell);

  // --- Grasshopper Stage 2: Adult Green Grasshopper (Full Wings) ---
  const hAdultBuilt = buildGrasshopper({ scale: 1.18, hasFullWings: true });
  const hAdultGroup = hAdultBuilt.group;
  hAdultGroup.position.set(0.72, 0.96, 0.16);
  hopperRoom.add(hAdultGroup);

  // ==========================================================
  // STATE SYNC & CAMERA TRANSITIONS
  // ==========================================================
  let activeGuestId = 'butterfly';
  let activeStageId = 'larva';
  let activeStageProgress = 0.5;
  let xrayEnabled = true;
  let isDarkTheme = false;
  let cameraAnim = null;

  function getActiveFocusPoint() {
    if (activeGuestId === 'butterfly') {
      if (activeStageId === 'egg') return new THREE.Vector3(0.02, 1.32, 0.12);
      if (activeStageId === 'larva') return new THREE.Vector3(0.02, 1.35, 0.08);
      if (activeStageId === 'pupa') return new THREE.Vector3(0.32, 1.56, -0.06);
      return bAdultGroup.position.clone();
    }
    if (activeGuestId === 'frog') {
      if (activeStageId === 'egg') return fEggGroup.position.clone();
      if (activeStageId === 'tadpole') return fTadpoleGroup.position.clone();
      if (activeStageId === 'froglet') return fFrogletGroup.position.clone();
      return fAdultGroup.position.clone();
    }
    if (activeStageId === 'egg') return hEggGroup.position.clone();
    if (activeStageId === 'nymph') return hNymphGroup.position.clone();
    return hAdultGroup.position.clone();
  }

  function applyStageState({ guestId, stageId, stageProgress, xray }) {
    activeGuestId = guestId;
    activeStageId = stageId;
    activeStageProgress = stageProgress;
    xrayEnabled = Boolean(xray);

    butterflyRoom.visible = guestId === 'butterfly';
    frogRoom.visible = guestId === 'frog';
    hopperRoom.visible = guestId === 'grasshopper';

    if (guestId === 'butterfly') {
      bEggGroup.visible = stageId === 'egg';
      bLarvaGroup.visible = stageId === 'larva';
      bPupaGroup.visible = stageId === 'pupa';
      bAdultGroup.visible = stageId === 'adult';

      for (const g of bEggGlows) g.visible = xrayEnabled;
      const larvaScale = 0.72 + stageProgress * 0.42;
      bLarvaGroup.scale.setScalar(larvaScale);
      larvaXrayRing.visible = xrayEnabled;

      pupaShellMat.opacity = xrayEnabled ? 0.42 : 0.92;
      pupaInnerGroup.visible = xrayEnabled;
      pupaInnerGroup.scale.setScalar(0.65 + stageProgress * 0.45);
      proboscis.material.emissiveIntensity = xrayEnabled ? 1.1 : 0.2;
    } else if (guestId === 'frog') {
      fEggGroup.visible = stageId === 'egg';
      fTadpoleGroup.visible = stageId === 'tadpole';
      fFrogletGroup.visible = stageId === 'froglet';
      fAdultGroup.visible = stageId === 'adult';

      tadGills.visible = xrayEnabled;
      const tadScale = 0.78 + stageProgress * 0.35;
      fTadpoleGroup.scale.setScalar(tadScale);

      // Froglet: hind legs grow first, then front legs, while tail shrinks!
      flHindLegs.scale.setScalar(0.55 + stageProgress * 0.55);
      flFrontLegs.scale.setScalar(Math.max(0.25, (stageProgress - 0.15) * 1.15));
      flTailPivot.scale.set(Math.max(0.22, 1.0 - stageProgress * 0.78), 1, 1);

      frogLungsXray.visible = xrayEnabled;
    } else {
      hEggGroup.visible = stageId === 'egg';
      hNymphGroup.visible = stageId === 'nymph';
      moltShell.visible = stageId === 'nymph';
      hAdultGroup.visible = stageId === 'adult';

      const nymphScale = 0.62 + stageProgress * 0.32;
      hNymphGroup.scale.setScalar(nymphScale);
      hNymphBuilt.wingsGroup.scale.setScalar(0.75 + stageProgress * 0.55);
    }
  }

  function setTheme(theme) {
    isDarkTheme = theme === 'dark';
    const bgHex = isDarkTheme ? '#0f1d18' : '#e8f4ec';
    scene.background.set(bgHex);
    scene.fog.color.set(bgHex);
    floorMat.color.set(isDarkTheme ? '#13261f' : '#dcebe0');
    hemiLight.intensity = isDarkTheme ? 0.95 : 1.25;
    sunLight.intensity = isDarkTheme ? 1.4 : 1.65;
  }

  function setCameraPreset(presetName, instant = false) {
    const preset = CAMERA_PRESETS[presetName] || CAMERA_PRESETS.overview;
    const isDesktop = (container.clientWidth || window.innerWidth) > 900;
    const focus = (presetName === 'closeup' || presetName === 'xray')
      ? getActiveFocusPoint()
      : new THREE.Vector3(...preset.target);

    const desktopShiftX = isDesktop ? 0.65 : 0.0;
    const targetEnd = focus.clone();
    if (presetName === 'overview' || presetName === 'topdown') {
      targetEnd.x = isDesktop ? preset.target[0] : 0.0;
    } else {
      targetEnd.x += desktopShiftX * 0.45;
    }

    let posEnd;
    if (presetName === 'closeup') {
      posEnd = focus.clone().add(new THREE.Vector3(1.25, 0.42, 1.85));
    } else if (presetName === 'xray') {
      posEnd = focus.clone().add(new THREE.Vector3(0.95, 0.25, 1.48));
    } else {
      posEnd = new THREE.Vector3(...preset.pos);
      if (!isDesktop) posEnd.x -= 0.65;
    }

    if (instant) {
      camera.position.copy(posEnd);
      controls.target.copy(targetEnd);
      controls.update();
      cameraAnim = null;
      return;
    }

    cameraAnim = {
      startPos: camera.position.clone(),
      endPos: posEnd,
      startTarget: controls.target.clone(),
      endTarget: targetEnd,
      elapsed: 0,
      duration: 0.65,
    };
  }

  function resize() {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 0) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  const ro = new ResizeObserver(resize);
  ro.observe(container);

  // ==========================================================
  // ANIMATION LOOP (with document.hidden pause & software throttle)
  // ==========================================================
  let rafId = 0;
  let lastTime = performance.now();
  let elapsedTotal = 0;
  let lastSoftRender = 0;
  const projVec = new THREE.Vector3();

  function tick(now) {
    rafId = requestAnimationFrame(tick);
    if (document.hidden) {
      lastTime = now;
      return;
    }
    if (isSoftwareWebGL && now - lastSoftRender < 38) {
      return;
    }
    lastSoftRender = now;

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    elapsedTotal += dt;

    if (typeof callbacks.onFrame === 'function') {
      callbacks.onFrame(dt);
    }

    // Smooth camera preset transition
    if (cameraAnim) {
      cameraAnim.elapsed += dt;
      const t = Math.min(1, cameraAnim.elapsed / cameraAnim.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      camera.position.lerpVectors(cameraAnim.startPos, cameraAnim.endPos, ease);
      controls.target.lerpVectors(cameraAnim.startTarget, cameraAnim.endTarget, ease);
      if (t >= 1) cameraAnim = null;
    }

    // Floating sunlit pollen motes
    for (let i = 0; i < moteCount; i++) {
      const s = moteSeeds[i];
      dummy.position.set(
        s.x + Math.sin(elapsedTotal * s.speed + s.phase) * 0.14,
        s.y + Math.cos(elapsedTotal * s.speed * 0.8 + s.phase) * 0.12,
        s.z + Math.sin(elapsedTotal * s.speed * 0.6 + s.phase) * 0.1
      );
      dummy.scale.setScalar(0.8 + 0.3 * Math.sin(elapsedTotal * 2 + s.phase));
      dummy.updateMatrix();
      motes.setMatrixAt(i, dummy.matrix);
    }
    motes.instanceMatrix.needsUpdate = true;

    // Species-specific animations
    if (activeGuestId === 'butterfly') {
      if (activeStageId === 'egg') {
        const pulse = 0.85 + 0.25 * Math.sin(elapsedTotal * 3.5);
        for (const g of bEggGlows) g.scale.setScalar(pulse);
      } else if (activeStageId === 'larva') {
        for (let i = 0; i < catSegments.length; i++) {
          catSegments[i].position.y = Math.sin(elapsedTotal * 4.5 - i * 0.65) * 0.032;
        }
        larvaXrayRing.rotation.z = elapsedTotal * 1.4;
      } else if (activeStageId === 'pupa') {
        bPupaGroup.rotation.z = Math.sin(elapsedTotal * 1.4) * 0.055;
        pupaInnerGroup.rotation.y = Math.sin(elapsedTotal * 1.8) * 0.25;
      } else if (activeStageId === 'adult') {
        const flap = Math.sin(elapsedTotal * 8.5) * 0.72;
        wingPivotL.rotation.x = flap;
        wingPivotR.rotation.x = -flap;
        bAdultGroup.position.x = 0.65 + Math.sin(elapsedTotal * 1.1) * 0.52;
        bAdultGroup.position.y = 1.92 + Math.sin(elapsedTotal * 2.2) * 0.18;
        bAdultGroup.position.z = 0.14 + Math.cos(elapsedTotal * 1.1) * 0.32;
        bAdultGroup.rotation.y = -Math.atan2(
          -Math.sin(elapsedTotal * 1.1) * 0.32,
          Math.cos(elapsedTotal * 1.1) * 0.52
        );
      }
    } else if (activeGuestId === 'frog') {
      pondWater.position.y = 0.65 + Math.sin(elapsedTotal * 2.0) * 0.012;
      for (let i = 0; i < weedMeshes.length; i++) {
        weedMeshes[i].rotation.z = Math.sin(elapsedTotal * 1.8 + i) * 0.12;
      }
      if (activeStageId === 'tadpole') {
        const a = elapsedTotal * 1.25;
        fTadpoleGroup.position.x = -1.05 + Math.cos(a) * 0.45;
        fTadpoleGroup.position.z = 0.05 + Math.sin(a) * 0.45;
        fTadpoleGroup.position.y = 0.66 + Math.sin(elapsedTotal * 2.4) * 0.06;
        fTadpoleGroup.rotation.y = -a + Math.PI / 2;
        tadTailPivot.rotation.y = Math.sin(elapsedTotal * 12) * 0.48;
      } else if (activeStageId === 'froglet') {
        fFrogletGroup.position.y = 1.03 + Math.sin(elapsedTotal * 2.6) * 0.025;
        flTailPivot.rotation.y = Math.sin(elapsedTotal * 5) * 0.22;
      } else if (activeStageId === 'adult') {
        const hopCycle = Math.max(0, Math.sin(elapsedTotal * 2.2) - 0.65) * 2.8;
        fAdultGroup.position.y = 1.24 + hopCycle * 0.18;
        const croak = 1.0 + Math.max(0, Math.sin(elapsedTotal * 3.8)) * 0.38;
        fVocalSac.scale.setScalar(croak);
        frogLungsXray.scale.setScalar(0.92 + Math.sin(elapsedTotal * 3.8) * 0.12);
      }
    } else {
      for (let i = 0; i < grassBlades.length; i++) {
        grassBlades[i].rotation.z = (i % 2 === 0 ? 0.14 : -0.14) + Math.sin(elapsedTotal * 1.5 + i) * 0.05;
      }
      if (activeStageId === 'nymph') {
        const hop = Math.max(0, Math.sin(elapsedTotal * 3.1) - 0.6) * 2.5;
        hNymphGroup.position.y = 0.78 + hop * 0.14;
      } else if (activeStageId === 'adult') {
        const hop = Math.max(0, Math.sin(elapsedTotal * 2.4) - 0.65) * 2.8;
        hAdultGroup.position.y = 0.96 + hop * 0.24;
        hAdultBuilt.wingsGroup.rotation.x = Math.sin(elapsedTotal * 9) * (hop > 0.05 ? 0.35 : 0.04);
      }
    }

    controls.update();
    renderer.render(scene, camera);

    // Project 3D X-Ray callout anchor to screen coords
    if (typeof callbacks.onCalloutProject === 'function') {
      const anchor = getActiveFocusPoint();
      anchor.y += 0.36;
      projVec.copy(anchor).project(camera);
      const cw = container.clientWidth || width;
      const ch = container.clientHeight || height;
      const x = (projVec.x * 0.5 + 0.5) * cw;
      const y = (-projVec.y * 0.5 + 0.5) * ch;
      callbacks.onCalloutProject({ x, y, visible: projVec.z < 1 && xrayEnabled });
    }
  }

  rafId = requestAnimationFrame(tick);

  return {
    applyStageState,
    setTheme,
    setCameraPreset,
    resize,
    dispose() {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
    },
  };
}
