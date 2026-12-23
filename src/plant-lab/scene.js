/**
 * Plant Growth Lab — Fullscreen Three.js 3D Greenhouse & Crop Lifecycle Scene
 * Features:
 * - Warm wooden greenhouse bench, overhead LED grow-light arch, dual-material
 *   terracotta pot with clear front soil & root observation window.
 * - 3 distinct 3D crops (Pea, Sunflower, Tomato) with continuous growth from
 *   seed -> sprout -> vegetative -> flowering -> fruiting.
 * - Real-time physiological stress visuals: drought wilting (leaf droop),
 *   low-light etiolation (thin stretched yellow-green stem), nutrient chlorosis,
 *   frost / heat atmospheric tints.
 * - One-click watering droplet shower & fertilizing golden granule animations.
 * - Software WebGL friendly: DPR <= 2, no shadow maps, no double-pass transmission,
 *   adaptive frame pacing & visibility pause.
 */

import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

const CAMERA_VIEWS = {
  overview: { pos: new THREE.Vector3(0.4, 3.3, 8.6), target: new THREE.Vector3(0, 2.05, 0) },
  closeup: { pos: new THREE.Vector3(1.5, 3.7, 4.9), target: new THREE.Vector3(0, 2.95, 0) },
  top: { pos: new THREE.Vector3(0.1, 8.8, 2.4), target: new THREE.Vector3(0, 2.2, 0) },
  roots: { pos: new THREE.Vector3(0.0, 0.95, 4.85), target: new THREE.Vector3(0, 0.45, 0.2) },
};

function makeCanvasTexture(drawFn, width = 256, height = 256) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createWoodTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#a47549';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      const shade = Math.sin(y * 0.08) * 10 + Math.cos(y * 0.23) * 6;
      ctx.fillStyle = `rgba(62, 36, 16, ${0.06 + Math.abs(shade) * 0.008})`;
      ctx.fillRect(0, y, w, 2);
    }
    ctx.strokeStyle = 'rgba(48, 26, 10, 0.14)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 14; i += 1) {
      const y = (i / 14) * h;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.3, y + 6, w * 0.7, y - 6, w, y + 2);
      ctx.stroke();
    }
  }, 512, 256);
}

function createSoilTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#8b6e52';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i += 1) {
      const x = (i * 97) % w;
      const y = (i * 53 + (i % 7) * 13) % h;
      const r = 1 + (i % 4);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(42,26,14,0.34)' : 'rgba(205,178,142,0.22)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 256, 256);
}

function createLeafTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, '#3e9248');
    grad.addColorStop(0.55, '#56b95c');
    grad.addColorStop(1, '#77cf6b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(225, 255, 210, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w * 0.94, h * 0.5);
    ctx.stroke();

    ctx.lineWidth = 2;
    for (let i = 1; i <= 6; i += 1) {
      const x = (i / 7) * w * 0.88;
      const span = h * (0.42 - Math.abs(i - 3) * 0.05);
      ctx.beginPath();
      ctx.moveTo(x, h * 0.5);
      ctx.quadraticCurveTo(x + w * 0.06, h * 0.5 - span * 0.5, x + w * 0.14, h * 0.5 - span);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, h * 0.5);
      ctx.quadraticCurveTo(x + w * 0.06, h * 0.5 + span * 0.5, x + w * 0.14, h * 0.5 + span);
      ctx.stroke();
    }
  }, 256, 128);
}

function createSunflowerDiscTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, w * 0.5);
    grad.addColorStop(0, '#4a2c12');
    grad.addColorStop(0.65, '#3b210d');
    grad.addColorStop(1, '#5e3914');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Fibonacci spiral seeds
    const goldenAngle = 2.3999632;
    for (let i = 0; i < 220; i += 1) {
      const r = Math.sqrt(i / 220) * (w * 0.44);
      const a = i * goldenAngle;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      ctx.fillStyle = i % 3 === 0 ? '#85582b' : '#2a1608';
      ctx.beginPath();
      ctx.arc(x, y, 2.4 + (i / 220) * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 256, 256);
}

function createGlowTexture(inner = 'rgba(255,248,200,0.95)', mid = 'rgba(255,214,102,0.35)') {
  return makeCanvasTexture((ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, inner);
    g.addColorStop(0.42, mid);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, 128, 128);
}

function createCurvedLeafGeometry(length = 1.25, width = 0.68, heartShape = false) {
  const geo = new THREE.PlaneGeometry(length, width, 12, 6);
  geo.rotateX(-Math.PI / 2);
  geo.translate(length / 2, 0, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const u = THREE.MathUtils.clamp(x / length, 0, 1);
    const v = z / (width / 2);
    let profile = Math.sin(Math.pow(u, 0.72) * Math.PI);
    if (heartShape) {
      profile = Math.pow(Math.sin(u * Math.PI), 0.65) * (1.28 - 0.38 * u);
    }
    const newZ = z * Math.max(0.03, profile);
    const archY = Math.sin(u * Math.PI) * 0.16 - u * u * 0.12;
    const cupY = Math.abs(v) * 0.055 * profile;
    pos.setXYZ(i, x, archY + cupY, newZ);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createPlantLabScene(canvas, callbacks = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'default',
    });
  } catch {
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#dcefe8');

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;

  const camera = new THREE.PerspectiveCamera(
    40,
    (canvas.clientWidth || window.innerWidth) / Math.max(1, canvas.clientHeight || window.innerHeight),
    0.1,
    100,
  );
  camera.position.copy(CAMERA_VIEWS.overview.pos);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 3.8;
  controls.maxDistance = 15;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.target.copy(CAMERA_VIEWS.overview.target);
  controls.update();

  let targetCamPos = null;
  let targetCamLook = null;
  controls.addEventListener('start', () => {
    targetCamPos = null;
    targetCamLook = null;
    if (callbacks.onUserInteract) callbacks.onUserInteract();
  });

  // ==================== 1. Lights ====================
  const hemiLight = new THREE.HemisphereLight('#f2fbff', '#6a7a62', 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#fff6dc', 1.65);
  sunLight.position.set(4.5, 9.5, 5.2);
  scene.add(sunLight);

  const growPointLight = new THREE.PointLight('#ffe7a8', 1.3, 14, 1.5);
  growPointLight.position.set(0, 5.4, 0.3);
  scene.add(growPointLight);

  const fillLight = new THREE.DirectionalLight('#b9e4ff', 0.45);
  fillLight.position.set(-5.5, 4.0, -3.5);
  scene.add(fillLight);

  // ==================== 2. Greenhouse Workbench & Grow-Light Arch ====================
  const woodTex = createWoodTexture();
  const benchMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.65, metalness: 0.05 });
  const benchTop = new THREE.Mesh(new RoundedBoxGeometry(9.6, 0.36, 5.4, 4, 0.08), benchMat);
  benchTop.position.set(0, -0.58, 0);
  scene.add(benchTop);

  // Subtle floor & greenhouse back mullions
  const floorMat = new THREE.MeshStandardMaterial({ color: '#d4e6df', roughness: 0.92, metalness: 0.0 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(50, 50), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2.2;
  scene.add(floor);

  const legMat = new THREE.MeshStandardMaterial({ color: '#5c4028', roughness: 0.72, metalness: 0.08 });
  for (const lx of [-4.2, 4.2]) {
    for (const lz of [-2.2, 2.2]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 1.6, 10), legMat);
      leg.position.set(lx, -1.4, lz);
      scene.add(leg);
    }
  }

  // Greenhouse glass arch frame behind table (purely aesthetic depth)
  const frameMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.32, metalness: 0.65 });
  const archLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 6.2, 12), frameMat);
  archLeft.position.set(-2.55, 2.7, -0.65);
  scene.add(archLeft);

  const archRight = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 6.2, 12), frameMat);
  archRight.position.set(2.55, 2.7, -0.65);
  scene.add(archRight);

  const archBar = new THREE.Mesh(new RoundedBoxGeometry(5.35, 0.14, 0.24, 3, 0.04), frameMat);
  archBar.position.set(0, 5.75, -0.65);
  scene.add(archBar);

  // Overhead LED Grow-Light Housing & Emissive Strip
  const lampArm = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.12, 0.9, 2, 0.03), frameMat);
  lampArm.position.set(0, 5.75, -0.22);
  scene.add(lampArm);

  const lampHousing = new THREE.Mesh(new RoundedBoxGeometry(2.7, 0.18, 0.56, 3, 0.05), frameMat);
  lampHousing.position.set(0, 5.62, 0.12);
  scene.add(lampHousing);

  const lampEmitMat = new THREE.MeshStandardMaterial({
    color: '#fff9e6',
    emissive: new THREE.Color('#ffd970'),
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const lampStrip = new THREE.Mesh(new THREE.PlaneGeometry(2.38, 0.34), lampEmitMat);
  lampStrip.rotation.x = Math.PI / 2;
  lampStrip.position.set(0, 5.52, 0.12);
  scene.add(lampStrip);

  const glowSpriteMat = new THREE.SpriteMaterial({
    map: createGlowTexture(),
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const lampGlow = new THREE.Sprite(glowSpriteMat);
  lampGlow.position.set(0, 5.25, 0.12);
  lampGlow.scale.set(4.6, 2.2, 1);
  scene.add(lampGlow);

  // Small decorative watering can & thermometer prop on the bench sides
  const canMat = new THREE.MeshStandardMaterial({ color: '#3b82f6', roughness: 0.38, metalness: 0.2 });
  const canGroup = new THREE.Group();
  const canBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.62, 16), canMat);
  canBody.position.y = 0.31;
  canGroup.add(canBody);
  const canSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.075, 0.68, 10), canMat);
  canSpout.position.set(-0.38, 0.44, 0);
  canSpout.rotation.z = Math.PI * 0.32;
  canGroup.add(canSpout);
  canGroup.position.set(3.2, -0.4, 0.8);
  canGroup.rotation.y = 0.35;
  scene.add(canGroup);

  // ==================== 3. Dual-Material Terracotta + Clear Window Pot ====================
  const potGroup = new THREE.Group();
  scene.add(potGroup);

  const terracottaMat = new THREE.MeshStandardMaterial({
    color: '#c26a46',
    roughness: 0.78,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const saucerMat = new THREE.MeshStandardMaterial({ color: '#a85738', roughness: 0.8, metalness: 0.05 });

  // Saucer
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.36, 0.16, 32), saucerMat);
  saucer.position.y = -0.32;
  potGroup.add(saucer);

  // Terracotta back & side shell (leaves a 96-degree front observation window open!)
  const windowArc = Math.PI * 0.54;
  const shellGeo = new THREE.CylinderGeometry(1.38, 1.06, 1.56, 36, 1, true, windowArc / 2, Math.PI * 2 - windowArc);
  const potShell = new THREE.Mesh(shellGeo, terracottaMat);
  potShell.position.y = 0.52;
  potGroup.add(potShell);

  // Pot bottom disc
  const potBottom = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, 0.08, 32), terracottaMat);
  potBottom.position.y = -0.22;
  potGroup.add(potBottom);

  // Pot thick top rim
  const rimGeo = new THREE.TorusGeometry(1.38, 0.1, 14, 42);
  rimGeo.rotateX(Math.PI / 2);
  const potRim = new THREE.Mesh(rimGeo, terracottaMat);
  potRim.position.y = 1.29;
  potGroup.add(potRim);

  // Clear acrylic front observation window (no double-pass transmission)
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#e0f2fe',
    transparent: true,
    opacity: 0.22,
    roughness: 0.12,
    metalness: 0.1,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const windowGeo = new THREE.CylinderGeometry(1.37, 1.05, 1.46, 20, 1, true, -windowArc / 2, windowArc);
  const potWindow = new THREE.Mesh(windowGeo, glassMat);
  potWindow.position.y = 0.52;
  potGroup.add(potWindow);

  // Soil volume inside pot
  const soilTex = createSoilTexture();
  const soilMat = new THREE.MeshStandardMaterial({ map: soilTex, color: '#7a5c42', roughness: 0.94, metalness: 0.0 });
  const soilCyl = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 0.98, 1.26, 28), soilMat);
  soilCyl.position.y = 0.54;
  potGroup.add(soilCyl);

  // Drainage pebble layer at bottom visible in window
  const pebbleMat = new THREE.MeshStandardMaterial({ color: '#9ca3af', roughness: 0.85 });
  const pebbleLayer = new THREE.Mesh(new THREE.CylinderGeometry(1.01, 0.96, 0.18, 24), pebbleMat);
  pebbleLayer.position.y = -0.1;
  potGroup.add(pebbleLayer);

  // ==================== 4. Underground Seed & Dynamic Root System ====================
  const rootGroup = new THREE.Group();
  rootGroup.position.set(0, 1.12, 0.28); // biased slightly toward front window for clear visibility
  potGroup.add(rootGroup);

  const rootMat = new THREE.MeshStandardMaterial({ color: '#e9d8b4', roughness: 0.72 });
  const tapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.05, -0.32, 0.18),
    new THREE.Vector3(-0.04, -0.66, 0.34),
    new THREE.Vector3(0.02, -0.96, 0.44),
  ]);
  const tapRoot = new THREE.Mesh(new THREE.TubeGeometry(tapCurve, 18, 0.042, 8, false), rootMat);
  rootGroup.add(tapRoot);

  const lateralDefs = [
    [new THREE.Vector3(0.02, -0.18, 0.12), new THREE.Vector3(-0.34, -0.34, 0.42), new THREE.Vector3(-0.62, -0.56, 0.52)],
    [new THREE.Vector3(0.04, -0.24, 0.16), new THREE.Vector3(0.36, -0.4, 0.45), new THREE.Vector3(0.64, -0.62, 0.54)],
    [new THREE.Vector3(-0.02, -0.46, 0.26), new THREE.Vector3(-0.38, -0.66, 0.48), new THREE.Vector3(-0.56, -0.88, 0.56)],
    [new THREE.Vector3(0.02, -0.52, 0.3), new THREE.Vector3(0.34, -0.74, 0.5), new THREE.Vector3(0.54, -0.94, 0.58)],
    [new THREE.Vector3(0, -0.34, 0.22), new THREE.Vector3(0.12, -0.58, 0.62), new THREE.Vector3(-0.08, -0.84, 0.72)],
  ];
  for (const pts of lateralDefs) {
    const c = new THREE.CatmullRomCurve3(pts);
    const m = new THREE.Mesh(new THREE.TubeGeometry(c, 12, 0.022, 6, false), rootMat);
    rootGroup.add(m);
  }

  // Buried seed hull (shrinks/fades once past seedling stage)
  const seedMat = new THREE.MeshStandardMaterial({ color: '#d99b43', roughness: 0.55 });
  const seedMesh = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), seedMat);
  seedMesh.scale.set(1.25, 0.78, 0.9);
  seedMesh.position.set(0, 1.08, 0.36);
  potGroup.add(seedMesh);

  // ==================== 5. Shared Leaf/Stem Materials & 3 Crop Builders ====================
  const leafTex = createLeafTexture();
  const stemMat = new THREE.MeshStandardMaterial({ color: '#4d9c46', roughness: 0.62 });
  const leafMat = new THREE.MeshStandardMaterial({
    map: leafTex,
    color: '#5ec260',
    roughness: 0.52,
    side: THREE.DoubleSide,
  });
  const stakeMat = new THREE.MeshStandardMaterial({ color: '#b58b57', roughness: 0.8 });

  const plantOriginY = 1.16;
  const leafGeoStd = createCurvedLeafGeometry(1.05, 0.56, false);
  const leafGeoHeart = createCurvedLeafGeometry(1.38, 0.95, true);
  const leafGeoSmall = createCurvedLeafGeometry(0.68, 0.36, false);

  // Track leaves across crops for droop (turgor) animation
  const allLeafPivots = { pea: [], sunflower: [], tomato: [] };

  // ---------- 5A. PEA CROP ----------
  const peaGroup = new THREE.Group();
  peaGroup.position.y = plantOriginY;
  scene.add(peaGroup);

  const peaStake = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 3.25, 8), stakeMat);
  peaStake.position.set(-0.22, 1.6, -0.14);
  peaGroup.add(peaStake);

  const peaStemPts = [];
  for (let i = 0; i <= 18; i += 1) {
    const t = i / 18;
    const angle = t * Math.PI * 2.4;
    const r = 0.08 + t * 0.14;
    peaStemPts.push(new THREE.Vector3(Math.cos(angle) * r - 0.06, t * 2.95, Math.sin(angle) * r));
  }
  const peaStemCurve = new THREE.CatmullRomCurve3(peaStemPts);
  const peaStem = new THREE.Mesh(new THREE.TubeGeometry(peaStemCurve, 32, 0.048, 8, false), stemMat);
  peaGroup.add(peaStem);

  const peaLeavesGroup = new THREE.Group();
  peaGroup.add(peaLeavesGroup);
  for (let i = 0; i < 10; i += 1) {
    const t = 0.16 + (i / 10) * 0.78;
    const pt = peaStemCurve.getPoint(t);
    const pivot = new THREE.Group();
    pivot.position.copy(pt);
    const yaw = i * 1.85;
    pivot.rotation.y = yaw;

    const leaflet1 = new THREE.Mesh(leafGeoSmall, leafMat);
    leaflet1.scale.setScalar(0.75 + (1 - Math.abs(t - 0.55)) * 0.35);
    pivot.add(leaflet1);

    const leaflet2 = new THREE.Mesh(leafGeoSmall, leafMat);
    leaflet2.scale.setScalar(0.62);
    leaflet2.rotation.y = 0.65;
    leaflet2.position.set(0.28, 0.04, 0.1);
    pivot.add(leaflet2);

    // Delicate spiral tendril on upper nodes
    if (i >= 3) {
      const tendrilPts = [];
      for (let k = 0; k <= 10; k += 1) {
        const kt = k / 10;
        tendrilPts.push(new THREE.Vector3(0.55 + kt * 0.38, Math.sin(kt * Math.PI * 3) * 0.08, Math.cos(kt * Math.PI * 3) * 0.08));
      }
      const tendril = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tendrilPts), 14, 0.01, 5, false),
        stemMat,
      );
      pivot.add(tendril);
    }

    pivot.userData.basePitch = -0.18;
    pivot.userData.minProgress = 0.14 + (i / 10) * 0.48;
    allLeafPivots.pea.push(pivot);
    peaLeavesGroup.add(pivot);
  }

  // Pea white butterfly flowers
  const peaFlowerGroup = new THREE.Group();
  peaGroup.add(peaFlowerGroup);
  const peaPetalMat = new THREE.MeshStandardMaterial({ color: '#fffbeb', roughness: 0.45, side: THREE.DoubleSide });
  for (let i = 0; i < 6; i += 1) {
    const t = 0.48 + (i / 6) * 0.44;
    const pt = peaStemCurve.getPoint(t);
    const fl = new THREE.Group();
    fl.position.copy(pt).add(new THREE.Vector3(Math.cos(i * 2.1) * 0.32, 0.08, Math.sin(i * 2.1) * 0.32));
    const banner = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), peaPetalMat);
    banner.scale.set(1.1, 1.35, 0.32);
    fl.add(banner);
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), peaPetalMat);
    wing.position.set(0, -0.05, 0.06);
    wing.scale.set(0.8, 0.65, 1.1);
    fl.add(wing);
    fl.rotation.y = i * 1.4;
    peaFlowerGroup.add(fl);
  }

  // Pea crisp green pods
  const peaPodGroup = new THREE.Group();
  peaGroup.add(peaPodGroup);
  const peaPodMat = new THREE.MeshStandardMaterial({ color: '#4ade80', roughness: 0.36, metalness: 0.05 });
  for (let i = 0; i < 7; i += 1) {
    const t = 0.38 + (i / 7) * 0.52;
    const pt = peaStemCurve.getPoint(t);
    const podCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.12, -0.18, 0.05),
      new THREE.Vector3(0.04, -0.44, 0.09),
    ]);
    const pod = new THREE.Mesh(new THREE.TubeGeometry(podCurve, 12, 0.068, 10, false), peaPodMat);
    pod.position.copy(pt).add(new THREE.Vector3(Math.cos(i * 2.3 + 0.5) * 0.28, -0.04, Math.sin(i * 2.3 + 0.5) * 0.28));
    pod.rotation.y = i * 1.9;
    peaPodGroup.add(pod);
  }

  // ---------- 5B. SUNFLOWER CROP ----------
  const sunflowerGroup = new THREE.Group();
  sunflowerGroup.position.y = plantOriginY;
  scene.add(sunflowerGroup);

  const sfStemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.04, 1.1, 0.02),
    new THREE.Vector3(-0.03, 2.25, 0.05),
    new THREE.Vector3(0.02, 3.25, 0.12),
  ]);
  const sfStem = new THREE.Mesh(new THREE.TubeGeometry(sfStemCurve, 26, 0.105, 12, false), stemMat);
  sunflowerGroup.add(sfStem);

  const sfLeavesGroup = new THREE.Group();
  sunflowerGroup.add(sfLeavesGroup);
  for (let i = 0; i < 8; i += 1) {
    const t = 0.16 + (i / 8) * 0.68;
    const pt = sfStemCurve.getPoint(t);
    const pivot = new THREE.Group();
    pivot.position.copy(pt);
    pivot.rotation.y = i * 2.3999; // golden angle spiral phyllotaxis

    const petiole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.34, 6), stemMat);
    petiole.rotation.z = -Math.PI / 2;
    petiole.position.x = 0.16;
    pivot.add(petiole);

    const leaf = new THREE.Mesh(leafGeoHeart, leafMat);
    leaf.position.x = 0.26;
    const sz = 0.68 + Math.sin(t * Math.PI) * 0.45;
    leaf.scale.setScalar(sz);
    pivot.add(leaf);

    pivot.userData.basePitch = -0.14;
    pivot.userData.minProgress = 0.14 + (i / 8) * 0.46;
    allLeafPivots.sunflower.push(pivot);
    sfLeavesGroup.add(pivot);
  }

  // Sunflower Iconic Golden Head
  const sfHeadGroup = new THREE.Group();
  sfHeadGroup.position.set(0.02, 3.28, 0.16);
  sfHeadGroup.rotation.x = 0.26; // faces gently toward viewer & sun
  sunflowerGroup.add(sfHeadGroup);

  const sfCalyx = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.18, 0.24, 18), stemMat);
  sfCalyx.rotation.x = Math.PI / 2;
  sfCalyx.position.z = -0.14;
  sfHeadGroup.add(sfCalyx);

  const sfDiscTex = createSunflowerDiscTexture();
  const sfDiscMat = new THREE.MeshStandardMaterial({ map: sfDiscTex, roughness: 0.82 });
  const sfDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.48, 0.14, 28), sfDiscMat);
  sfDisc.rotation.x = Math.PI / 2;
  sfHeadGroup.add(sfDisc);

  const sfPetalMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    emissive: '#b45309',
    emissiveIntensity: 0.12,
    roughness: 0.42,
    side: THREE.DoubleSide,
  });
  const sfPetalGeo = createCurvedLeafGeometry(0.62, 0.22, false);
  const sfPetalsGroup = new THREE.Group();
  sfHeadGroup.add(sfPetalsGroup);

  for (let ring = 0; ring < 2; ring += 1) {
    const count = 16;
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + ring * (Math.PI / count);
      const pWrap = new THREE.Group();
      pWrap.rotation.z = angle;
      const petal = new THREE.Mesh(sfPetalGeo, sfPetalMat);
      petal.rotation.x = Math.PI / 2;
      petal.position.set(0.44, 0, ring === 0 ? 0.02 : -0.04);
      petal.scale.set(ring === 0 ? 1.0 : 1.12, 1, 1);
      pWrap.add(petal);
      sfPetalsGroup.add(pWrap);
    }
  }

  // ---------- 5C. TOMATO CROP ----------
  const tomatoGroup = new THREE.Group();
  tomatoGroup.position.y = plantOriginY;
  scene.add(tomatoGroup);

  const tomatoStake = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 3.0, 8), stakeMat);
  tomatoStake.position.set(0.24, 1.48, -0.18);
  tomatoGroup.add(tomatoStake);

  const tomMainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.04, 0.95, 0.04),
    new THREE.Vector3(0.05, 1.9, -0.02),
    new THREE.Vector3(0, 2.75, 0.05),
  ]);
  const tomMainStem = new THREE.Mesh(new THREE.TubeGeometry(tomMainCurve, 22, 0.075, 10, false), stemMat);
  tomatoGroup.add(tomMainStem);

  const tomBranches = [
    { t: 0.34, dir: new THREE.Vector3(-0.78, 0.32, 0.48) },
    { t: 0.46, dir: new THREE.Vector3(0.76, 0.36, 0.42) },
    { t: 0.62, dir: new THREE.Vector3(-0.68, 0.42, -0.52) },
    { t: 0.74, dir: new THREE.Vector3(0.62, 0.4, -0.35) },
  ];

  const tomFlowerGroup = new THREE.Group();
  tomatoGroup.add(tomFlowerGroup);
  const tomFruitGroup = new THREE.Group();
  tomatoGroup.add(tomFruitGroup);

  const tomFlowerMat = new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.4, side: THREE.DoubleSide });
  const tomFruitMat = new THREE.MeshStandardMaterial({ color: '#65a30d', roughness: 0.24, metalness: 0.06 });

  tomBranches.forEach((b, idx) => {
    const start = tomMainCurve.getPoint(b.t);
    const mid = start.clone().addScaledVector(b.dir, 0.55);
    const end = start.clone().add(b.dir);
    const bCurve = new THREE.CatmullRomCurve3([start, mid, end]);
    const bMesh = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 12, 0.036, 7, false), stemMat);
    tomatoGroup.add(bMesh);

    // Compound leaflets along branch
    for (let k = 0; k < 3; k += 1) {
      const lp = new THREE.Group();
      lp.position.copy(bCurve.getPoint(0.35 + k * 0.3));
      lp.rotation.y = Math.atan2(b.dir.x, b.dir.z) + (k - 1) * 0.85;
      const lf = new THREE.Mesh(leafGeoStd, leafMat);
      lf.scale.setScalar(0.66);
      lp.add(lf);
      lp.userData.basePitch = -0.15;
      lp.userData.minProgress = 0.2 + idx * 0.09 + k * 0.04;
      allLeafPivots.tomato.push(lp);
      tomatoGroup.add(lp);
    }

    // Small yellow star flower
    const fl = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), tomFlowerMat);
    fl.scale.set(1.2, 0.45, 1.2);
    fl.position.copy(mid).add(new THREE.Vector3(0, 0.14, 0.14));
    tomFlowerGroup.add(fl);

    // Plump tomato fruits hanging in pairs
    for (let f = 0; f < 2; f += 1) {
      const fruitWrap = new THREE.Group();
      const offset = f === 0 ? new THREE.Vector3(0, -0.22, 0.12) : new THREE.Vector3(0.18 * (idx % 2 ? -1 : 1), -0.32, -0.06);
      fruitWrap.position.copy(f === 0 ? mid : end).add(offset);

      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), tomFruitMat);
      berry.scale.set(1.06, 0.9, 1.06);
      fruitWrap.add(berry);

      const calyx = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.08, 5), stemMat);
      calyx.position.y = 0.2;
      fruitWrap.add(calyx);

      tomFruitGroup.add(fruitWrap);
    }
  });

  // Top canopy leaves for tomato
  for (let i = 0; i < 3; i += 1) {
    const lp = new THREE.Group();
    lp.position.copy(tomMainCurve.getPoint(0.88 + i * 0.04));
    lp.rotation.y = i * 2.1;
    const lf = new THREE.Mesh(leafGeoStd, leafMat);
    lf.scale.setScalar(0.62);
    lp.add(lf);
    lp.userData.basePitch = -0.1;
    lp.userData.minProgress = 0.48 + i * 0.06;
    allLeafPivots.tomato.push(lp);
    tomatoGroup.add(lp);
  }

  // ==================== 6. Interactive Particles (Watering, Fertilizing, Sun Motes) ====================
  const dummy = new THREE.Object3D();

  // Water droplets burst
  const WATER_COUNT = 48;
  const waterDropMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.15, metalness: 0.1 });
  const waterInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.052, 8, 6), waterDropMat, WATER_COUNT);
  waterInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  waterInst.visible = false;
  scene.add(waterInst);
  const waterDrops = Array.from({ length: WATER_COUNT }, (_, i) => ({
    x: (Math.cos(i * 2.4) * 0.95) * (0.3 + (i % 5) * 0.16),
    z: (Math.sin(i * 2.4) * 0.95) * (0.3 + (i % 5) * 0.16),
    y0: 4.5 + (i % 7) * 0.32,
    speed: 3.4 + (i % 4) * 0.65,
    delay: (i % 8) * 0.06,
  }));
  let waterBurstTimer = 0;

  // Golden fertilizer granules burst
  const FERT_COUNT = 40;
  const fertMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    emissive: '#f59e0b',
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });
  const fertInst = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.055, 0), fertMat, FERT_COUNT);
  fertInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  fertInst.visible = false;
  scene.add(fertInst);
  const fertParticles = Array.from({ length: FERT_COUNT }, (_, i) => ({
    x: Math.cos(i * 1.9) * (0.2 + (i % 6) * 0.15),
    z: Math.sin(i * 1.9) * (0.2 + (i % 6) * 0.15),
    y0: 2.8 + (i % 5) * 0.25,
    speed: 1.8 + (i % 4) * 0.35,
    delay: (i % 6) * 0.08,
  }));
  let fertBurstTimer = 0;

  // Ambient greenhouse sun motes
  const MOTE_COUNT = 26;
  const moteMat = new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.55 });
  const moteInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.036, 6, 6), moteMat, MOTE_COUNT);
  moteInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(moteInst);
  const motes = Array.from({ length: MOTE_COUNT }, (_, i) => ({
    x: Math.cos(i * 2.1) * (1.2 + (i % 4) * 0.55),
    y: 1.6 + (i % 6) * 0.62,
    z: Math.sin(i * 2.1) * (1.0 + (i % 4) * 0.45),
    phase: i * 0.7,
  }));

  // ==================== 7. Reactive State & Smooth Visual Updates ====================
  const sim = {
    crop: 'sunflower',
    progress: 0,
    light: 88,
    moisture: 62,
    temperature: 24,
    nutrients: 65,
    etiolation: 0,
    turgor: 1,
    chlorophyll: 1,
    theme: 'light',
  };

  let smoothProgress = 0;
  let smoothTurgor = 1;
  let smoothChlorophyll = 1;
  let smoothMoisture = 62;
  let smoothLight = 88;

  const drySoilCol = new THREE.Color('#b69772');
  const wetSoilCol = new THREE.Color('#3c2716');
  const lushLeafCol = new THREE.Color('#4db853');
  const yellowLeafCol = new THREE.Color('#c9be4d');
  const wiltLeafCol = new THREE.Color('#7f8a4b');
  const greenTomCol = new THREE.Color('#65a30d');
  const amberTomCol = new THREE.Color('#f59e0b');
  const redTomCol = new THREE.Color('#dc2626');
  const tmpCol = new THREE.Color();

  function applyTheme(theme) {
    sim.theme = theme === 'dark' ? 'dark' : 'light';
    if (sim.theme === 'dark') {
      scene.background.set('#0f1c24');
      floorMat.color.set('#16242e');
      benchMat.color.set('#7a593a');
      hemiLight.color.set('#b8d9f0');
      hemiLight.groundColor.set('#1b2a34');
    } else {
      scene.background.set('#dcefe8');
      floorMat.color.set('#d4e6df');
      benchMat.color.set('#ffffff');
      hemiLight.color.set('#f2fbff');
      hemiLight.groundColor.set('#6a7a62');
    }
  }

  function setView(viewName) {
    const v = CAMERA_VIEWS[viewName] || CAMERA_VIEWS.overview;
    targetCamPos = v.pos.clone();
    targetCamLook = v.target.clone();
  }

  function updateState(state, evalRes) {
    sim.crop = state.crop || 'sunflower';
    sim.progress = THREE.MathUtils.clamp(Number(state.progress) || 0, 0, 1);
    sim.light = THREE.MathUtils.clamp(Number(state.light) || 0, 0, 100);
    sim.moisture = THREE.MathUtils.clamp(Number(state.moisture) || 0, 0, 100);
    sim.temperature = THREE.MathUtils.clamp(Number(state.temperature) || 20, 0, 42);
    sim.nutrients = THREE.MathUtils.clamp(Number(state.nutrients) || 0, 0, 100);
    sim.etiolation = THREE.MathUtils.clamp(Number(state.etiolation) || 0, 0, 1);
    sim.turgor = evalRes ? evalRes.turgor : 1;
    sim.chlorophyll = evalRes ? evalRes.chlorophyll : 1;
  }

  function triggerWaterEffect() {
    waterBurstTimer = 1.45;
    waterInst.visible = true;
  }

  function triggerFertilizeEffect() {
    fertBurstTimer = 1.5;
    fertInst.visible = true;
  }

  // ==================== 8. Animation Loop with Adaptive Software WebGL Pacing ====================
  let animId = 0;
  let paceTimer = 0;
  let lastTime = performance.now();
  let elapsed = 0;
  let disposed = false;

  function scheduleNext(renderMs) {
    if (disposed) return;
    if (renderMs > 32) {
      paceTimer = setTimeout(() => {
        if (!disposed) animId = requestAnimationFrame(animate);
      }, Math.min(90, Math.round(renderMs)));
    } else {
      animId = requestAnimationFrame(animate);
    }
  }

  function updateCropVisuals() {
    peaGroup.visible = sim.crop === 'pea';
    sunflowerGroup.visible = sim.crop === 'sunflower';
    tomatoGroup.visible = sim.crop === 'tomato';

    const p = smoothProgress;
    // Underground seed hull & root extension
    seedMesh.visible = p < 0.3;
    const seedScale = THREE.MathUtils.clamp(1 - (p - 0.14) / 0.16, 0.01, 1);
    seedMesh.scale.set(1.25 * seedScale, 0.78 * seedScale, 0.9 * seedScale);

    const rootGrowth = THREE.MathUtils.clamp((p - 0.02) / 0.72, 0.05, 1);
    rootGroup.scale.set(0.35 + rootGrowth * 0.65, 0.12 + rootGrowth * 0.88, 0.35 + rootGrowth * 0.65);

    // Stem height & etiolation (thin + stretched when low-light etiolated)
    const shootGrowth = THREE.MathUtils.clamp((p - 0.08) / 0.78, 0.001, 1);
    const heightScale = 0.08 + shootGrowth * 0.92;
    const etiolationStretch = 1 + sim.etiolation * 0.24;
    const etiolationThin = 1 - sim.etiolation * 0.34;
    const sway = Math.sin(elapsed * 1.45) * 0.018 * (0.4 + shootGrowth * 0.6);

    // Leaf & stem color based on chlorophyll + turgor
    tmpCol.copy(lushLeafCol).lerp(yellowLeafCol, 1 - smoothChlorophyll);
    tmpCol.lerp(wiltLeafCol, (1 - smoothTurgor) * 0.55);
    leafMat.color.copy(tmpCol);
    stemMat.color.copy(tmpCol).multiplyScalar(0.86);

    // Apply droop to active crop's leaves
    const droopAngle = (1 - smoothTurgor) * 0.88;
    const activeLeaves = allLeafPivots[sim.crop] || [];
    for (const lp of activeLeaves) {
      const appear = THREE.MathUtils.clamp((p - lp.userData.minProgress) / 0.18, 0, 1);
      lp.visible = appear > 0.02;
      lp.scale.setScalar(Math.max(0.01, appear));
      lp.rotation.z = lp.userData.basePitch - droopAngle;
    }

    // Crop-specific stage morphs
    if (sim.crop === 'pea') {
      peaGroup.scale.set(etiolationThin, heightScale * etiolationStretch, etiolationThin);
      peaGroup.rotation.z = sway;
      const flAppear = THREE.MathUtils.clamp((p - 0.64) / 0.14, 0, 1);
      peaFlowerGroup.visible = flAppear > 0.02;
      peaFlowerGroup.scale.setScalar(Math.max(0.01, flAppear));
      const podAppear = THREE.MathUtils.clamp((p - 0.84) / 0.12, 0, 1);
      peaPodGroup.visible = podAppear > 0.02;
      peaPodGroup.scale.setScalar(Math.max(0.01, podAppear));
    } else if (sim.crop === 'sunflower') {
      sunflowerGroup.scale.set(etiolationThin, heightScale * etiolationStretch, etiolationThin);
      sunflowerGroup.rotation.z = sway * 0.7;
      const headAppear = THREE.MathUtils.clamp((p - 0.64) / 0.2, 0, 1);
      sfHeadGroup.visible = headAppear > 0.02;
      sfHeadGroup.scale.setScalar(Math.max(0.01, headAppear));
      // Slight head nod when wilted or heavy with mature seeds
      const fruitWeight = THREE.MathUtils.clamp((p - 0.86) / 0.14, 0, 1) * 0.22;
      sfHeadGroup.rotation.x = 0.22 + droopAngle * 0.55 + fruitWeight;
    } else if (sim.crop === 'tomato') {
      tomatoGroup.scale.set(etiolationThin, heightScale * etiolationStretch, etiolationThin);
      tomatoGroup.rotation.z = sway * 0.8;
      const flAppear = THREE.MathUtils.clamp((p - 0.64) / 0.14, 0, 1);
      const flFade = 1 - THREE.MathUtils.clamp((p - 0.86) / 0.12, 0, 0.75);
      tomFlowerGroup.visible = flAppear > 0.02;
      tomFlowerGroup.scale.setScalar(Math.max(0.01, flAppear * flFade));

      const fruitAppear = THREE.MathUtils.clamp((p - 0.82) / 0.14, 0, 1);
      tomFruitGroup.visible = fruitAppear > 0.02;
      tomFruitGroup.scale.setScalar(Math.max(0.01, fruitAppear));

      // Tomato ripening: green -> amber -> glossy red
      const ripen = THREE.MathUtils.clamp((p - 0.86) / 0.14, 0, 1);
      if (ripen < 0.5) {
        tomFruitMat.color.copy(greenTomCol).lerp(amberTomCol, ripen * 2);
      } else {
        tomFruitMat.color.copy(amberTomCol).lerp(redTomCol, (ripen - 0.5) * 2);
      }
    }
  }

  function updateEnvironmentVisuals(dt) {
    // Soil moisture color
    soilMat.color.copy(drySoilCol).lerp(wetSoilCol, smoothMoisture / 100);

    // Grow-light intensity & warmth
    const lightFrac = smoothLight / 100;
    sunLight.intensity = 0.35 + lightFrac * 1.55;
    growPointLight.intensity = 0.15 + lightFrac * 1.55;
    lampEmitMat.emissiveIntensity = 0.1 + lightFrac * 1.85;
    glowSpriteMat.opacity = 0.08 + lightFrac * 0.62;

    // Temperature tint on grow light & motes
    if (sim.temperature <= 6) {
      growPointLight.color.set('#93c5fd');
      moteMat.color.set('#bae6fd');
    } else if (sim.temperature >= 35) {
      growPointLight.color.set('#fb923c');
      moteMat.color.set('#fdba74');
    } else {
      growPointLight.color.set('#ffe7a8');
      moteMat.color.set('#fef08a');
    }

    // Ambient sun motes
    const showMotes = lightFrac > 0.25 || sim.temperature <= 6 || sim.temperature >= 35;
    moteInst.visible = showMotes;
    if (showMotes) {
      for (let i = 0; i < MOTE_COUNT; i += 1) {
        const m = motes[i];
        const yOff = Math.sin(elapsed * 0.9 + m.phase) * 0.28;
        dummy.position.set(m.x + Math.cos(elapsed * 0.5 + m.phase) * 0.15, m.y + yOff, m.z);
        dummy.scale.setScalar(0.65 + 0.4 * Math.sin(elapsed * 1.8 + m.phase));
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        moteInst.setMatrixAt(i, dummy.matrix);
      }
      moteInst.instanceMatrix.needsUpdate = true;
    }

    // Watering shower animation
    if (waterBurstTimer > 0) {
      waterBurstTimer = Math.max(0, waterBurstTimer - dt);
      const tElapsed = 1.45 - waterBurstTimer;
      for (let i = 0; i < WATER_COUNT; i += 1) {
        const d = waterDrops[i];
        const localT = Math.max(0, tElapsed - d.delay);
        const y = d.y0 - localT * d.speed;
        const active = localT > 0 && y > 1.1;
        dummy.position.set(d.x, Math.max(1.12, y), d.z);
        dummy.scale.set(active ? 0.8 : 0.001, active ? 1.65 : 0.001, active ? 0.8 : 0.001);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        waterInst.setMatrixAt(i, dummy.matrix);
      }
      waterInst.instanceMatrix.needsUpdate = true;
      if (waterBurstTimer <= 0) waterInst.visible = false;
    }

    // Fertilizing golden granules animation
    if (fertBurstTimer > 0) {
      fertBurstTimer = Math.max(0, fertBurstTimer - dt);
      const tElapsed = 1.5 - fertBurstTimer;
      for (let i = 0; i < FERT_COUNT; i += 1) {
        const f = fertParticles[i];
        const localT = Math.max(0, tElapsed - f.delay);
        const y = f.y0 - localT * f.speed;
        const active = localT > 0 && y > 0.85;
        dummy.position.set(f.x, Math.max(0.85, y), f.z);
        const s = active ? 0.95 * (1 - Math.max(0, 1.15 - y) * 2) : 0.001;
        dummy.scale.setScalar(Math.max(0.001, s));
        dummy.rotation.set(elapsed * 3 + i, elapsed * 2, 0);
        dummy.updateMatrix();
        fertInst.setMatrixAt(i, dummy.matrix);
      }
      fertInst.instanceMatrix.needsUpdate = true;
      if (fertBurstTimer <= 0) fertInst.visible = false;
    }
  }

  function animate(now) {
    if (disposed) return;
    if (document.hidden) {
      lastTime = now;
      paceTimer = setTimeout(() => {
        if (!disposed) animId = requestAnimationFrame(animate);
      }, 250);
      return;
    }
    const frameStart = performance.now();
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsed += dt;

    // Smooth interpolations
    const lerpK = Math.min(1, dt * 7);
    smoothProgress += (sim.progress - smoothProgress) * lerpK;
    smoothTurgor += (sim.turgor - smoothTurgor) * lerpK;
    smoothChlorophyll += (sim.chlorophyll - smoothChlorophyll) * lerpK;
    smoothMoisture += (sim.moisture - smoothMoisture) * lerpK;
    smoothLight += (sim.light - smoothLight) * lerpK;

    if (targetCamPos && targetCamLook) {
      camera.position.lerp(targetCamPos, Math.min(1, dt * 5.2));
      controls.target.lerp(targetCamLook, Math.min(1, dt * 5.2));
      if (camera.position.distanceTo(targetCamPos) < 0.04 && controls.target.distanceTo(targetCamLook) < 0.04) {
        targetCamPos = null;
        targetCamLook = null;
      }
    }
    controls.update();

    updateCropVisuals();
    updateEnvironmentVisuals(dt);
    renderer.render(scene, camera);

    const renderMs = performance.now() - frameStart;
    scheduleNext(renderMs);
  }

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = Math.max(1, canvas.clientHeight || window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  window.addEventListener('resize', resize);
  animId = requestAnimationFrame(animate);

  return {
    updateState,
    applyTheme,
    setView,
    triggerWaterEffect,
    triggerFertilizeEffect,
    resize,
    dispose() {
      disposed = true;
      cancelAnimationFrame(animId);
      clearTimeout(paceTimer);
      window.removeEventListener('resize', resize);
      controls.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
