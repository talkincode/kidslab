/**
 * Cloud Factory — Fullscreen Three.js 3D Meteorology & Water-Cycle Diorama
 * Software-WebGL friendly: DPR <= 2, no shadow maps, no transmission,
 * adaptive frame pacing, and clean visibility pause.
 */

import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

const ALT_MIN_Y = 0.25;
const ALT_MAX_Y = 6.25;
const ALT_MAX_KM = 12;

function altToY(km) {
  return ALT_MIN_Y + (Math.max(0, Math.min(ALT_MAX_KM, km)) / ALT_MAX_KM) * (ALT_MAX_Y - ALT_MIN_Y);
}

const CAMERA_VIEWS = {
  overview: { pos: new THREE.Vector3(-0.3, 5.5, 16.4), target: new THREE.Vector3(-0.1, 2.45, 0.0) },
  coast: { pos: new THREE.Vector3(-4.2, 2.35, 7.6), target: new THREE.Vector3(-2.6, 1.3, 0.0) },
  cloud: { pos: new THREE.Vector3(-0.4, 3.8, 7.8), target: new THREE.Vector3(0.5, 2.7, -0.2) },
  mountain: { pos: new THREE.Vector3(4.9, 3.2, 8.2), target: new THREE.Vector3(2.5, 1.85, 0.0) },
};

function makeSpriteTexture(drawFn, width = 256, height = 96) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeRadialGlowTexture(innerColor, outerColor) {
  return makeSpriteTexture((ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, innerColor);
    g.addColorStop(0.45, outerColor);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, 128, 128);
}

function makeBadgeSprite(text, bg, fg = '#ffffff', width = 256, height = 64) {
  const tex = makeSpriteTexture((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = bg;
    const r = 16;
    ctx.beginPath();
    ctx.roundRect(4, 6, w - 8, h - 12, r);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = fg;
    ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 1);
  }, width, height);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.65, 0.42, 1);
  sprite.renderOrder = 20;
  return { sprite, tex, mat };
}

function updateBadgeTexture(badge, text, bg, fg = '#ffffff') {
  const canvas = badge.tex.image;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(4, 6, w - 8, h - 12, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.font = 'bold 25px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 1);
  badge.tex.needsUpdate = true;
}

function createSkyTexture(topHex, midHex, botHex) {
  return makeSpriteTexture((ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, topHex);
    g.addColorStop(0.58, midHex);
    g.addColorStop(1, botHex);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, 64, 256);
}

/**
 * Compute mountain elevation for a given (x, z) so trees, snowline & airflow align cleanly.
 */
function terrainHeight(x, z) {
  if (x < -0.7) return 0.0; // ocean basin
  if (x < 0.0) {
    // coastal beach ramp
    const t = (x + 0.7) / 0.7;
    return t * 0.24;
  }
  if (x < 1.55) {
    // rolling coastal meadow
    const t = x / 1.55;
    return 0.24 + Math.sin(t * Math.PI * 0.85) * 0.16 + Math.cos(z * 0.9) * 0.05;
  }
  // Windward mountain slope & twin peaks + leeward rain-shadow valley
  const p1 = Math.exp(-((x - 3.35) ** 2) / 1.35 - ((z + 0.45) ** 2) / 3.4) * 2.35;
  const p2 = Math.exp(-((x - 2.65) ** 2) / 1.05 - ((z - 1.15) ** 2) / 2.2) * 1.55;
  const p3 = Math.exp(-((x - 4.1) ** 2) / 1.1 - ((z - 1.0) ** 2) / 2.8) * 1.25;
  const base = 0.28 + Math.max(0, 1 - Math.abs(x - 3.2) / 2.5) * 0.22;
  return base + p1 + p2 + p3;
}

export function createCloudScene(canvas, { onLightning, onUserInteract } = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;

  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.2, 120);
  camera.position.copy(CAMERA_VIEWS.overview.pos);

  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(CAMERA_VIEWS.overview.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.minDistance = 4.6;
  controls.maxDistance = 22;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minPolarAngle = 0.22;
  controls.update();

  // Notify parent when user manually interacts with canvas (for demo handover)
  const notifyInteract = () => onUserInteract?.();
  canvas.addEventListener('pointerdown', notifyInteract, { passive: true });
  canvas.addEventListener('wheel', notifyInteract, { passive: true });

  // Sky background dome
  let themeMode = 'light';
  let skyTexLight = createSkyTexture('#2b74c7', '#89c4f4', '#e8f5ff');
  let skyTexDark = createSkyTexture('#091326', '#152a4a', '#264366');
  const skyGeo = new THREE.SphereGeometry(52, 24, 16);
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTexLight, side: THREE.BackSide, fog: false });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // Lights
  const hemiLight = new THREE.HemisphereLight('#d9efff', '#5b6c5a', 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#fff2d6', 1.75);
  sunLight.position.set(-7, 9, 5);
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight('#9ec7ff', 0.45);
  fillLight.position.set(8, 4, -5);
  scene.add(fillLight);

  const stormFlashLight = new THREE.PointLight('#d6ecff', 0, 14, 1.5);
  stormFlashLight.position.set(0.6, 3.6, 0.2);
  scene.add(stormFlashLight);

  // =========================================================================
  // 1. Cutaway Diorama Plinth & Terrain
  // =========================================================================
  const world = new THREE.Group();
  scene.add(world);

  // Architectural walnut/slate plinth base
  const plinthMat = new THREE.MeshStandardMaterial({
    color: '#344154',
    roughness: 0.72,
    metalness: 0.08,
  });
  const plinth = new THREE.Mesh(new RoundedBoxGeometry(11.1, 0.72, 6.5, 4, 0.14), plinthMat);
  plinth.position.set(0, -0.58, 0);
  world.add(plinth);

  // Geological strata cutaway side skirt (right land side)
  const soilMat = new THREE.MeshStandardMaterial({ color: '#785a42', roughness: 0.92 });
  const landBlock = new THREE.Mesh(new THREE.BoxGeometry(6.15, 0.48, 5.95), soilMat);
  landBlock.position.set(2.22, -0.02, 0);
  world.add(landBlock);

  // Ocean basin cutaway water volume (left side)
  const oceanSideMat = new THREE.MeshStandardMaterial({
    color: '#0e6d92',
    roughness: 0.25,
    metalness: 0.05,
    transparent: true,
    opacity: 0.86,
  });
  const oceanVolume = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.42, 5.95), oceanSideMat);
  oceanVolume.position.set(-3.0, -0.06, 0);
  world.add(oceanVolume);

  // Animated Ocean Surface with gentle waves
  const oceanGeo = new THREE.PlaneGeometry(4.68, 5.95, 16, 12);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanBaseY = new Float32Array(oceanGeo.attributes.position.count);
  for (let i = 0; i < oceanBaseY.length; i++) {
    oceanBaseY[i] = oceanGeo.attributes.position.getY(i);
  }
  const oceanMat = new THREE.MeshStandardMaterial({
    color: '#1b9ad1',
    emissive: '#083a59',
    emissiveIntensity: 0.28,
    roughness: 0.18,
    metalness: 0.12,
    flatShading: true,
  });
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.set(-3.0, 0.17, 0);
  world.add(oceanMesh);

  // Sculpted Land Terrain (beach + coastal meadow + windward green mountain + leeward rain-shadow valley)
  const landGeo = new THREE.PlaneGeometry(6.2, 5.95, 26, 18);
  landGeo.rotateX(-Math.PI / 2);
  const lPos = landGeo.attributes.position;
  const lColors = new Float32Array(lPos.count * 3);
  const colSand = new THREE.Color('#e6cfa3');
  const colMeadow = new THREE.Color('#5da956');
  const colWindward = new THREE.Color('#3f8f4f');
  const colRock = new THREE.Color('#777c84');
  const colSnow = new THREE.Color('#f4f9ff');
  const colLeeward = new THREE.Color('#c2a56b');
  const tmpCol = new THREE.Color();

  // Store world-x and height for dynamic snowline updates
  const landVertMeta = new Float32Array(lPos.count * 2);
  for (let i = 0; i < lPos.count; i++) {
    const lx = lPos.getX(i);
    const lz = lPos.getZ(i);
    const wx = lx + 2.2;
    const h = terrainHeight(wx, lz);
    lPos.setY(i, h);
    landVertMeta[i * 2] = wx;
    landVertMeta[i * 2 + 1] = h;
  }
  landGeo.setAttribute('color', new THREE.BufferAttribute(lColors, 3));
  landGeo.computeVertexNormals();

  const landMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.02,
    flatShading: true,
  });
  const landMesh = new THREE.Mesh(landGeo, landMat);
  landMesh.position.set(2.2, 0.02, 0);
  world.add(landMesh);

  let lastSnowlineY = -1;
  function updateTerrainColors(freezingKm, rainShadowActive) {
    // Visual snowline scales with freezingLevelKm (mountain peak is ~2.85 world units)
    const snowY = Math.max(0.55, Math.min(2.75, 0.55 + (freezingKm / 6.0) * 2.1));
    if (Math.abs(snowY - lastSnowlineY) < 0.04) return;
    lastSnowlineY = snowY;

    const attr = landGeo.attributes.color;
    for (let i = 0; i < lPos.count; i++) {
      const wx = landVertMeta[i * 2];
      const h = landVertMeta[i * 2 + 1];
      if (wx < -0.15) {
        tmpCol.copy(colSand);
      } else if (wx > 4.05 && h < 1.35) {
        // Leeward rain-shadow side: drier golden-ochre
        tmpCol.copy(colMeadow).lerp(colLeeward, rainShadowActive ? 0.85 : 0.55);
      } else if (h >= snowY) {
        const blend = Math.min(1, (h - snowY) / 0.35);
        tmpCol.copy(colRock).lerp(colSnow, blend);
      } else if (h > 1.25) {
        const blend = Math.min(1, (h - 1.25) / 0.75);
        tmpCol.copy(colWindward).lerp(colRock, blend);
      } else if (wx > 1.4) {
        tmpCol.copy(colWindward);
      } else {
        tmpCol.copy(colMeadow);
      }
      attr.setXYZ(i, tmpCol.r, tmpCol.g, tmpCol.b);
    }
    attr.needsUpdate = true;
  }
  updateTerrainColors(3.5, false);

  // Surface Runoff River winding from mountain foothills back into ocean
  const riverCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.05, terrainHeight(2.05, 0.55) + 0.03, 0.55),
    new THREE.Vector3(1.25, terrainHeight(1.25, 0.85) + 0.03, 0.85),
    new THREE.Vector3(0.45, terrainHeight(0.45, 0.35) + 0.03, 0.35),
    new THREE.Vector3(-0.3, 0.21, 0.15),
    new THREE.Vector3(-0.85, 0.18, 0.1),
  ]);
  const riverGeo = new THREE.TubeGeometry(riverCurve, 28, 0.11, 7, false);
  riverGeo.scale(1, 0.28, 1);
  const riverMat = new THREE.MeshStandardMaterial({
    color: '#34b8eb',
    emissive: '#1782c4',
    emissiveIntensity: 0.35,
    roughness: 0.18,
    metalness: 0.1,
  });
  const riverMesh = new THREE.Mesh(riverGeo, riverMat);
  riverMesh.position.y = 0.06;
  world.add(riverMesh);

  // Stylized Trees on coastal meadow & windward foothills
  const treePositions = [
    [0.15, -1.5], [0.55, -0.7], [0.95, -1.9], [1.3, -0.4],
    [0.45, 1.55], [1.05, 1.9], [1.65, 1.35], [1.85, -1.2],
    [0.2, -2.2], [1.5, -2.1], [0.85, 1.25], [2.05, -0.15],
  ];
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4a33', roughness: 0.9 });
  const leafMatA = new THREE.MeshStandardMaterial({ color: '#2f8a4c', roughness: 0.78, flatShading: true });
  const leafMatB = new THREE.MeshStandardMaterial({ color: '#46a355', roughness: 0.78, flatShading: true });
  const trunkGeo = new THREE.CylinderGeometry(0.035, 0.05, 0.24, 6);
  const pineGeo = new THREE.ConeGeometry(0.18, 0.46, 6);
  const crownGeo = new THREE.IcosahedronGeometry(0.18, 0);

  treePositions.forEach(([tx, tz], idx) => {
    const ty = terrainHeight(tx, tz) + 0.02;
    const g = new THREE.Group();
    g.position.set(tx, ty, tz);
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 0.12;
    g.add(trunk);
    if (idx % 2 === 0) {
      const cone = new THREE.Mesh(pineGeo, leafMatA);
      cone.position.y = 0.42;
      g.add(cone);
    } else {
      const crown = new THREE.Mesh(crownGeo, leafMatB);
      crown.position.y = 0.34;
      g.add(crown);
    }
    const sc = 0.85 + (idx % 3) * 0.18;
    g.scale.setScalar(sc);
    world.add(g);
  });

  // =========================================================================
  // 2. Glowing Sun
  // =========================================================================
  const sunGroup = new THREE.Group();
  sunGroup.position.set(-4.5, 5.2, -1.7);
  const sunCoreMat = new THREE.MeshBasicMaterial({ color: '#fff4b8' });
  const sunCore = new THREE.Mesh(new THREE.SphereGeometry(0.52, 20, 16), sunCoreMat);
  sunGroup.add(sunCore);

  const haloTex = makeRadialGlowTexture('rgba(255,244,175,0.95)', 'rgba(255,190,85,0.42)');
  const sunHaloMat = new THREE.SpriteMaterial({
    map: haloTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sunHalo = new THREE.Sprite(sunHaloMat);
  sunHalo.scale.set(2.8, 2.8, 1);
  sunGroup.add(sunHalo);
  world.add(sunGroup);

  // =========================================================================
  // 3. 3D Altitude Ruler (0–12 km) + Dynamic LCL & 0 °C Freezing Markers
  // =========================================================================
  const rulerGroup = new THREE.Group();
  rulerGroup.position.set(-5.25, 0, -2.75);
  world.add(rulerGroup);

  const mastMat = new THREE.MeshStandardMaterial({ color: '#9ab0c9', roughness: 0.4, metalness: 0.45 });
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, ALT_MAX_Y - ALT_MIN_Y + 0.2, 8), mastMat);
  mast.position.y = (ALT_MIN_Y + ALT_MAX_Y) / 2;
  rulerGroup.add(mast);

  const rulerLabels = [];
  const tickGeo = new THREE.BoxGeometry(0.24, 0.03, 0.03);
  [0, 2, 6, 10].forEach((km) => {
    const y = altToY(km);
    const tick = new THREE.Mesh(tickGeo, mastMat);
    tick.position.set(0.12, y, 0);
    rulerGroup.add(tick);
    const badge = makeBadgeSprite(km + ' km', 'rgba(22, 42, 68, 0.78)', '#eaf4ff', 220, 56);
    badge.sprite.position.set(-0.78, y, 0);
    badge.sprite.scale.set(1.38, 0.35, 1);
    rulerGroup.add(badge.sprite);
    rulerLabels.push({ km, badge });
  });

  // Dynamic LCL Horizontal Line & Badge
  const lclLineMat = new THREE.LineDashedMaterial({
    color: '#38bdf8',
    dashSize: 0.28,
    gapSize: 0.16,
    transparent: true,
    opacity: 0.85,
  });
  const lclLineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-5.3, 0, -2.7),
    new THREE.Vector3(4.8, 0, -2.7),
  ]);
  const lclLine = new THREE.Line(lclLineGeo, lclLineMat);
  lclLine.computeLineDistances();
  lclLine.position.y = altToY(1.6);
  world.add(lclLine);

  const lclBadge = makeBadgeSprite('LCL 1.6 km', 'rgba(14, 116, 184, 0.92)', '#ffffff', 240, 58);
  lclBadge.sprite.position.set(5.45, altToY(1.6), -2.55);
  lclBadge.sprite.scale.set(1.52, 0.38, 1);
  world.add(lclBadge.sprite);

  // Dynamic 0 °C Freezing Level Line & Badge
  const freezeLineMat = new THREE.LineDashedMaterial({
    color: '#a5f3fc',
    dashSize: 0.2,
    gapSize: 0.18,
    transparent: true,
    opacity: 0.78,
  });
  const freezeLineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-5.3, 0, -2.55),
    new THREE.Vector3(4.8, 0, -2.55),
  ]);
  const freezeLine = new THREE.Line(freezeLineGeo, freezeLineMat);
  freezeLine.computeLineDistances();
  freezeLine.position.y = altToY(3.5);
  world.add(freezeLine);

  const freezeBadge = makeBadgeSprite('0°C 3.5 km', 'rgba(8, 145, 178, 0.9)', '#ecfeff', 240, 58);
  freezeBadge.sprite.position.set(5.45, altToY(3.5), -2.55);
  freezeBadge.sprite.scale.set(1.52, 0.38, 1);
  world.add(freezeBadge.sprite);

  // =========================================================================
  // 4. Multi-Layered 3D Volumetric Clouds
  // =========================================================================
  const cloudGroup = new THREE.Group();
  world.add(cloudGroup);

  const puffGeo = new THREE.IcosahedronGeometry(0.65, 1);
  const cloudTopMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#dbeafe',
    emissiveIntensity: 0.12,
    roughness: 0.9,
    metalness: 0.0,
    transparent: true,
    opacity: 0.94,
  });
  const cloudBaseMat = new THREE.MeshStandardMaterial({
    color: '#dbe6f2',
    emissive: '#1e293b',
    emissiveIntensity: 0.05,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.95,
  });

  // 34 sculpted cloud puffs with deterministic home coordinates for each cloud type
  const PUFF_COUNT = 24;
  const puffs = [];
  for (let i = 0; i < PUFF_COUNT; i++) {
    const isBase = i < 10;
    const isAnvil = i >= 18;
    const mesh = new THREE.Mesh(puffGeo, isBase ? cloudBaseMat : cloudTopMat);
    const seed = (i * 1.6180339) % 1;
    const angle = (i / PUFF_COUNT) * Math.PI * 2;
    puffs.push({
      mesh,
      isBase,
      isAnvil,
      seed,
      angle,
      curPos: new THREE.Vector3(0, 2.5, 0),
      curScale: new THREE.Vector3(0.01, 0.01, 0.01),
      targetPos: new THREE.Vector3(0, 2.5, 0),
      targetScale: new THREE.Vector3(0.01, 0.01, 0.01),
    });
    cloudGroup.add(mesh);
  }

  function computeCloudTargets(atm) {
    const baseY = altToY(atm.cloudBaseKm);
    const topY = altToY(atm.cloudTopKm);
    const thickY = Math.max(0.35, topY - baseY);
    const cov = atm.cloudCoverage;

    for (let i = 0; i < PUFF_COUNT; i++) {
      const pf = puffs[i];
      const u = i / PUFF_COUNT;
      if (atm.cloudType === 'clear' || cov < 0.08) {
        pf.targetPos.set(-1.0 + (u - 0.5) * 4, baseY + 0.4, (pf.seed - 0.5) * 2.5);
        const wisp = atm.suppressedByNoNuclei ? 0.16 : 0.001;
        pf.targetScale.set(wisp * 1.4, wisp * 0.45, wisp);
      } else if (atm.cloudType === 'cirrus') {
        // High delicate stretched ice-crystal wisps
        const lane = i % 4;
        const x = -3.8 + ((i * 0.93) % 8.2);
        const z = -1.6 + lane * 1.05 + Math.sin(i * 2.1) * 0.25;
        const y = baseY + (pf.seed - 0.5) * 0.55;
        pf.targetPos.set(x, y, z);
        const s = 0.42 + pf.seed * 0.42;
        pf.targetScale.set(s * 2.6, s * 0.14, s * 0.42);
      } else if (atm.cloudType === 'stratus') {
        // Wide, low, flat coastal blanket
        const col = i % 7;
        const row = Math.floor(i / 7);
        const x = -4.2 + col * 1.25 + (row % 2) * 0.35;
        const z = -1.85 + (row / 4) * 3.7 + (pf.seed - 0.5) * 0.35;
        const y = baseY + (pf.isBase ? 0.12 : 0.42) + (pf.seed - 0.5) * 0.18;
        pf.targetPos.set(x, y, z);
        const s = 0.95 + pf.seed * 0.45;
        pf.targetScale.set(s * 1.45, s * 0.34, s * 1.15);
      } else if (atm.cloudType === 'cumulonimbus') {
        // Massive towering storm cloud with dark base, rising turret & wide anvil top
        if (pf.isBase) {
          const frac = i / 10;
          const x = -1.9 + frac * 4.9 + Math.sin(i * 3) * 0.25;
          const z = Math.cos(i * 2.3) * 1.45;
          pf.targetPos.set(x, baseY + 0.18, z);
          const s = 0.78 + pf.seed * 0.32;
          pf.targetScale.set(s * 1.35, s * 0.52, s * 1.15);
        } else if (pf.isAnvil) {
          // Flat spreading anvil top pushed downwind
          const k = i - 18;
          const frac = k / (PUFF_COUNT - 18);
          const x = -1.4 + frac * 5.4;
          const z = Math.sin(k * 2.4) * 1.15;
          pf.targetPos.set(x, topY - 0.15 + (pf.seed - 0.5) * 0.18, z);
          const s = 0.85 + pf.seed * 0.32;
          pf.targetScale.set(s * 1.65, s * 0.36, s * 1.25);
        } else {
          // Billowing convective column
          const k = i - 10;
          const frac = k / 8;
          const x = -0.4 + Math.sin(k * 2.1) * 0.95 + frac * 0.65;
          const z = Math.cos(k * 1.7) * 0.85;
          const y = baseY + 0.4 + frac * (thickY - 0.6);
          pf.targetPos.set(x, y, z);
          const s = 0.72 + (1 - Math.abs(frac - 0.5)) * 0.36;
          pf.targetScale.set(s * 1.08, s * 0.85, s * 1.02);
        }
      } else {
        // Cumulus: 3 puffy cauliflower clusters over coast & windward slope
        const cluster = i % 3;
        const centers = [
          { x: -1.8, z: -0.5, scale: 0.95 },
          { x: 0.5, z: 0.45, scale: 1.15 },
          { x: 2.35, z: -0.25, scale: 1.05 },
        ];
        const c = centers[cluster];
        const localIdx = Math.floor(i / 3);
        const ang = (localIdx / 8) * Math.PI * 2;
        const rad = pf.isBase ? 0.85 : 0.55;
        const yOff = pf.isBase ? 0.15 : 0.45 + (pf.seed * Math.min(1.2, thickY * 0.55));
        pf.targetPos.set(
          c.x + Math.cos(ang) * rad * (0.7 + pf.seed * 0.5),
          baseY + yOff,
          c.z + Math.sin(ang) * rad * 0.85,
        );
        const s = (0.55 + cov * 0.55) * c.scale * (0.75 + pf.seed * 0.4);
        pf.targetScale.set(s * 1.12, s * (pf.isBase ? 0.58 : 0.88), s);
      }
    }
  }

  // =========================================================================
  // 5. InstancedMesh Particles: Water Vapor, Nuclei/Airflow, Precipitation
  // =========================================================================
  const dummy = new THREE.Object3D();

  // 5a. Rising Water Vapor (from ocean)
  const VAPOR_COUNT = 85;
  const vaporGeo = new THREE.SphereGeometry(0.085, 8, 6);
  const vaporMat = new THREE.MeshBasicMaterial({
    color: '#bae6fd',
    transparent: true,
    opacity: 0.58,
  });
  const vaporInst = new THREE.InstancedMesh(vaporGeo, vaporMat, VAPOR_COUNT);
  world.add(vaporInst);

  const vaporParticles = Array.from({ length: VAPOR_COUNT }, (_, i) => ({
    x: -4.8 + ((i * 0.618) % 1) * 3.9,
    y: 0.25 + ((i * 0.37) % 1) * 2.5,
    z: -2.4 + ((i * 0.73) % 1) * 4.8,
    phase: i * 0.7,
    speed: 0.65 + (i % 5) * 0.14,
  }));

  // 5b. Condensation Nuclei & Orographic Airflow Motes
  const NUCLEI_COUNT = 60;
  const nucleiGeo = new THREE.OctahedronGeometry(0.055, 0);
  const nucleiMat = new THREE.MeshBasicMaterial({
    color: '#fbbf24',
    transparent: true,
    opacity: 0.88,
  });
  const nucleiInst = new THREE.InstancedMesh(nucleiGeo, nucleiMat, NUCLEI_COUNT);
  world.add(nucleiInst);

  const nucleiParticles = Array.from({ length: NUCLEI_COUNT }, (_, i) => ({
    t: (i / NUCLEI_COUNT),
    z: -2.1 + ((i * 0.43) % 1) * 4.2,
    yOff: 0.3 + ((i * 0.29) % 1) * 1.4,
    speed: 0.12 + (i % 4) * 0.03,
  }));

  // 5c. Precipitation Particles (Rain / Snow / Hail)
  const PRECIP_COUNT = 120;
  const precipGeo = new THREE.SphereGeometry(0.055, 6, 5);
  const precipMat = new THREE.MeshBasicMaterial({
    color: '#60a5fa',
    transparent: true,
    opacity: 0.88,
  });
  const precipInst = new THREE.InstancedMesh(precipGeo, precipMat, PRECIP_COUNT);
  world.add(precipInst);

  const precipParticles = Array.from({ length: PRECIP_COUNT }, (_, i) => ({
    x: -2.4 + ((i * 0.53) % 1) * 5.6,
    y: 0.5 + ((i * 0.79) % 1) * 2.5,
    z: -1.9 + ((i * 0.31) % 1) * 3.8,
    speed: 1.0 + (i % 5) * 0.2,
    sway: i * 1.1,
  }));

  // =========================================================================
  // 6. 3D Lightning Bolt (Cumulonimbus)
  // =========================================================================
  const boltPoints = Array.from({ length: 8 }, () => new THREE.Vector3());
  const boltGeo = new THREE.BufferGeometry().setFromPoints(boltPoints);
  const boltMat = new THREE.LineBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0 });
  const boltLine = new THREE.Line(boltGeo, boltMat);
  boltLine.visible = false;
  world.add(boltLine);

  let lightningTimer = 2.0;
  let lightningFlash = 0;

  function triggerLightning(baseY) {
    const startX = -0.6 + Math.random() * 2.8;
    const startZ = -0.8 + Math.random() * 1.6;
    const groundY = terrainHeight(startX, startZ) + 0.1;
    const pos = boltGeo.attributes.position;
    for (let i = 0; i < 8; i++) {
      const f = i / 7;
      const jitter = i === 0 || i === 7 ? 0 : (Math.random() - 0.5) * 0.55;
      const jitterZ = i === 0 || i === 7 ? 0 : (Math.random() - 0.5) * 0.35;
      pos.setXYZ(
        i,
        startX + jitter,
        baseY + 0.15 - f * Math.max(0.6, baseY + 0.15 - groundY),
        startZ + jitterZ,
      );
    }
    pos.needsUpdate = true;
    boltLine.visible = true;
    lightningFlash = 1.0;
    stormFlashLight.position.set(startX, baseY + 0.5, startZ);
    onLightning?.();
  }

  // =========================================================================
  // 7. Camera Transition & Viewport Inset
  // =========================================================================
  let rightInsetPx = 0;
  let camAnim = null;
  let currentAtm = null;
  let labelsI18n = {
    low: '低云',
    mid: '中云',
    high: '高云',
    lcl: 'LCL',
    freeze: '0°C',
  };

  function resize() {
    const w = Math.max(1, canvas.clientWidth || window.innerWidth);
    const h = Math.max(1, canvas.clientHeight || window.innerHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (rightInsetPx > 0 && w > 820) {
      camera.setViewOffset(w, h, rightInsetPx * 0.42, 0, w, h);
    } else {
      camera.clearViewOffset();
    }
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  function setRightInset(px) {
    rightInsetPx = Math.max(0, px || 0);
    resize();
  }

  function setView(name) {
    const preset = CAMERA_VIEWS[name] || CAMERA_VIEWS.overview;
    camAnim = {
      fromPos: camera.position.clone(),
      toPos: preset.pos.clone(),
      fromTarget: controls.target.clone(),
      toTarget: preset.target.clone(),
      t: 0,
      dur: 0.65,
    };
  }

  function refreshRulerTexts() {
    const bandText = {
      0: '0 km',
      2: '2 km ' + labelsI18n.low,
      6: '6 km ' + labelsI18n.mid,
      10: '10 km ' + labelsI18n.high,
    };
    const bg = themeMode === 'dark' ? 'rgba(15, 29, 48, 0.86)' : 'rgba(22, 42, 68, 0.8)';
    for (const item of rulerLabels) {
      updateBadgeTexture(item.badge, bandText[item.km], bg, '#eef6ff');
    }
    if (currentAtm) {
      updateBadgeTexture(
        lclBadge,
        labelsI18n.lcl + ' ' + currentAtm.lclKm.toFixed(1) + ' km',
        'rgba(14, 116, 184, 0.92)',
      );
      updateBadgeTexture(
        freezeBadge,
        labelsI18n.freeze + ' ' + currentAtm.freezingLevelKm.toFixed(1) + ' km',
        'rgba(8, 145, 178, 0.9)',
        '#ecfeff',
      );
    }
  }

  function setLabels(next) {
    labelsI18n = { ...labelsI18n, ...next };
    refreshRulerTexts();
  }

  function setTheme(mode) {
    themeMode = mode === 'dark' ? 'dark' : 'light';
    skyMat.map = themeMode === 'dark' ? skyTexDark : skyTexLight;
    skyMat.needsUpdate = true;
    hemiLight.intensity = themeMode === 'dark' ? 0.68 : 0.98;
    refreshRulerTexts();
  }

  function update(atm) {
    currentAtm = atm;
    computeCloudTargets(atm);

    // Sun height & warmth from surface temperature (-5..40 °C)
    const warmth = Math.max(0, Math.min(1, (atm.params.temp + 5) / 45));
    sunGroup.position.y = 4.0 + warmth * 2.15;
    const sunCol = new THREE.Color('#dbeafe').lerp(new THREE.Color('#ffdf7e'), warmth);
    sunCoreMat.color.copy(sunCol);
    const stormDim = 1 - atm.cloudDarkness * 0.42;
    sunLight.intensity = (1.1 + warmth * 0.95) * stormDim;
    sunHaloMat.opacity = (0.45 + warmth * 0.5) * stormDim;

    // Cloud color / darkness
    const topCol = new THREE.Color('#ffffff').lerp(new THREE.Color('#9fb0c4'), atm.cloudDarkness * 0.72);
    const baseCol = new THREE.Color('#e2edf7').lerp(new THREE.Color('#39485c'), atm.cloudDarkness * 0.95);
    cloudTopMat.color.copy(topCol);
    cloudBaseMat.color.copy(baseCol);
    cloudTopMat.opacity = atm.cloudType === 'cirrus' ? 0.72 : (atm.cloudType === 'clear' ? 0.35 : 0.94);
    cloudBaseMat.opacity = atm.cloudType === 'cirrus' ? 0.65 : (atm.cloudType === 'clear' ? 0.28 : 0.96);

    // LCL & 0 °C marker altitudes
    const lclY = altToY(atm.lclKm);
    lclLine.position.y = lclY;
    lclBadge.sprite.position.y = lclY;

    const freezeY = altToY(atm.freezingLevelKm);
    freezeLine.position.y = freezeY;
    // Prevent LCL & 0°C badges from overlapping visually
    const badgeY = Math.abs(freezeY - lclY) < 0.45 ? freezeY + (freezeY >= lclY ? 0.42 : -0.42) : freezeY;
    freezeBadge.sprite.position.y = Math.max(ALT_MIN_Y + 0.1, Math.min(ALT_MAX_Y, badgeY));

    refreshRulerTexts();
    updateTerrainColors(atm.freezingLevelKm, atm.rainShadow);

    // River runoff glow brightens when precipitating
    riverMat.emissiveIntensity = 0.25 + atm.precipIntensity * 0.85;

    // Precip color
    if (atm.precipType === 'snow') {
      precipMat.color.set('#f8fafc');
    } else if (atm.precipType === 'hail') {
      precipMat.color.set('#e0f2fe');
    } else {
      precipMat.color.set('#38bdf8');
    }
  }

  // =========================================================================
  // 8. Animation Loop (Software-WebGL Adaptive & Visibility-Safe)
  // =========================================================================
  let rafId = 0;
  let slowTimer = 0;
  let lastTime = performance.now();
  let elapsed = 0;
  let slowMode = false;
  let disposed = false;

  function scheduleNext() {
    if (disposed) return;
    if (slowMode) {
      slowTimer = setTimeout(() => {
        slowTimer = 0;
        if (!disposed) rafId = requestAnimationFrame(tick);
      }, 90);
    } else {
      rafId = requestAnimationFrame(tick);
    }
  }

  function tick(now) {
    if (disposed) return;
    if (document.hidden) {
      lastTime = now;
      rafId = requestAnimationFrame(tick);
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += dt;

    // Smooth camera view transition
    if (camAnim) {
      camAnim.t += dt / camAnim.dur;
      const e = 1 - Math.pow(1 - Math.min(1, camAnim.t), 3);
      camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, e);
      controls.target.lerpVectors(camAnim.fromTarget, camAnim.toTarget, e);
      if (camAnim.t >= 1) camAnim = null;
    }
    controls.update();

    const atm = currentAtm;
    const windNorm = atm ? atm.params.wind / 100 : 0.4;

    // Animate ocean waves
    const oPos = oceanGeo.attributes.position;
    const waveAmp = 0.03 + windNorm * 0.055;
    for (let i = 0; i < oPos.count; i++) {
      const ox = oPos.getX(i);
      const oz = oPos.getZ(i);
      const wy = Math.sin(ox * 2.4 + elapsed * (2.2 + windNorm * 2.0)) * waveAmp
        + Math.cos(oz * 1.9 - elapsed * 1.6) * waveAmp * 0.6;
      oPos.setY(i, oceanBaseY[i] + wy);
    }
    oPos.needsUpdate = true;

    // Sun gentle pulse
    const sunPulse = 1 + Math.sin(elapsed * 2.1) * 0.05;
    sunHalo.scale.set(2.75 * sunPulse, 2.75 * sunPulse, 1);

    if (atm) {
      // Smoothly morph cloud puffs
      const driftAmp = 0.14 + windNorm * 0.35;
      const lerpRate = Math.min(1, dt * 3.8);
      for (let i = 0; i < PUFF_COUNT; i++) {
        const pf = puffs[i];
        pf.curPos.lerp(pf.targetPos, lerpRate);
        pf.curScale.lerp(pf.targetScale, lerpRate);
        const bobY = Math.sin(elapsed * (0.9 + pf.seed * 0.6) + pf.angle) * 0.07;
        const bobX = Math.sin(elapsed * (0.5 + windNorm * 0.8) + pf.seed * 6.2) * driftAmp;
        pf.mesh.position.set(pf.curPos.x + bobX, pf.curPos.y + bobY, pf.curPos.z);
        pf.mesh.scale.copy(pf.curScale);
        pf.mesh.visible = pf.curScale.x > 0.02;
      }

      // Animate rising water vapor particles
      const activeVapor = Math.round((atm.evapRate / 100) * VAPOR_COUNT);
      const lclY = altToY(atm.lclKm);
      const vaporCeiling = Math.max(1.3, lclY + 0.25);
      for (let i = 0; i < VAPOR_COUNT; i++) {
        if (i >= activeVapor) {
          dummy.scale.setScalar(0.0001);
          dummy.position.set(0, -10, 0);
          dummy.updateMatrix();
          vaporInst.setMatrixAt(i, dummy.matrix);
          continue;
        }
        const vp = vaporParticles[i];
        vp.y += dt * vp.speed * (0.45 + (atm.evapRate / 100) * 1.15);
        vp.x += dt * (0.15 + windNorm * 0.95);
        if (vp.y > vaporCeiling || vp.x > 2.2) {
          vp.x = -4.9 + Math.random() * 4.0;
          vp.y = 0.24 + Math.random() * 0.25;
        }
        const life = (vp.y - 0.24) / Math.max(0.5, vaporCeiling - 0.24);
        const sc = Math.sin(Math.min(1, life) * Math.PI) * 1.15;
        dummy.position.set(vp.x, vp.y, vp.z + Math.sin(elapsed * 1.8 + vp.phase) * 0.14);
        dummy.scale.setScalar(Math.max(0.01, sc));
        dummy.updateMatrix();
        vaporInst.setMatrixAt(i, dummy.matrix);
      }
      vaporInst.instanceMatrix.needsUpdate = true;

      // Animate condensation nuclei / sea-breeze airflow climbing mountain slope
      const showNuclei = atm.params.nuclei;
      const activeNuclei = showNuclei ? Math.round(28 + windNorm * (NUCLEI_COUNT - 28)) : 0;
      for (let i = 0; i < NUCLEI_COUNT; i++) {
        if (i >= activeNuclei) {
          dummy.scale.setScalar(0.0001);
          dummy.position.set(0, -10, 0);
          dummy.updateMatrix();
          nucleiInst.setMatrixAt(i, dummy.matrix);
          continue;
        }
        const np = nucleiParticles[i];
        np.t = (np.t + dt * np.speed * (0.45 + windNorm * 2.1)) % 1;
        const wx = -4.8 + np.t * 8.6;
        const ground = terrainHeight(wx, np.z);
        const lift = np.t > 0.48 ? Math.sin((np.t - 0.48) * Math.PI) * (0.9 + windNorm * 1.2) : 0;
        const wy = Math.min(ALT_MAX_Y - 0.3, ground + np.yOff + lift);
        dummy.position.set(wx, wy, np.z);
        dummy.rotation.set(elapsed * 2, elapsed * 1.5, 0);
        dummy.scale.setScalar(0.85 + Math.sin(elapsed * 4 + i) * 0.25);
        dummy.updateMatrix();
        nucleiInst.setMatrixAt(i, dummy.matrix);
      }
      nucleiInst.instanceMatrix.needsUpdate = true;

      // Animate precipitation (rain / snow / hail)
      const activePrecip = atm.precipType === 'none'
        ? 0
        : Math.round(atm.precipIntensity * PRECIP_COUNT);
      const cloudBaseY = altToY(atm.cloudBaseKm);
      for (let i = 0; i < PRECIP_COUNT; i++) {
        if (i >= activePrecip) {
          dummy.scale.setScalar(0.0001);
          dummy.position.set(0, -10, 0);
          dummy.updateMatrix();
          precipInst.setMatrixAt(i, dummy.matrix);
          continue;
        }
        const pp = precipParticles[i];
        const fallSpeed = atm.precipType === 'snow'
          ? 0.95
          : atm.precipType === 'hail'
            ? 4.6
            : atm.precipType === 'drizzle'
              ? 2.4
              : 3.6;
        pp.y -= dt * fallSpeed * pp.speed;
        pp.x += dt * (atm.precipType === 'snow'
          ? Math.sin(elapsed * 2.2 + pp.sway) * 0.45 + windNorm * 0.4
          : windNorm * 0.65);

        const groundY = terrainHeight(pp.x, pp.z) + 0.08;
        if (pp.y < groundY || pp.x > 3.7) {
          // Spawn mostly over coast & windward slope (leeward x > 3.6 stays drier -> rain shadow!)
          pp.x = -2.8 + Math.random() * 6.0;
          pp.y = cloudBaseY + 0.1 + Math.random() * 0.35;
          pp.z = -1.7 + Math.random() * 3.4;
        }
        dummy.position.set(pp.x, pp.y, pp.z);
        dummy.rotation.set(0, 0, atm.precipType === 'snow' ? 0 : -windNorm * 0.18);
        if (atm.precipType === 'snow') {
          dummy.scale.set(1.15, 1.15, 1.15);
        } else if (atm.precipType === 'hail') {
          dummy.scale.set(1.35, 1.35, 1.35);
        } else {
          dummy.scale.set(0.45, 2.5, 0.45);
        }
        dummy.updateMatrix();
        precipInst.setMatrixAt(i, dummy.matrix);
      }
      precipInst.instanceMatrix.needsUpdate = true;

      // Lightning bolt & internal flash during Cumulonimbus
      if (atm.lightningActive) {
        lightningTimer -= dt;
        if (lightningTimer <= 0) {
          triggerLightning(cloudBaseY);
          lightningTimer = 1.9 + Math.random() * 2.2;
        }
      }
      if (lightningFlash > 0) {
        lightningFlash = Math.max(0, lightningFlash - dt * 4.5);
        boltMat.opacity = lightningFlash;
        stormFlashLight.intensity = lightningFlash * 10;
        if (lightningFlash <= 0.02) {
          boltLine.visible = false;
          stormFlashLight.intensity = 0;
        }
      }
    }

    const t0 = performance.now();
    renderer.render(scene, camera);
    const renderMs = performance.now() - t0;
    // Adaptive frame pacing under software WebGL (SwiftShader)
    if (renderMs > 36 && !slowMode) {
      slowMode = true;
      renderer.setPixelRatio(1);
    }
    scheduleNext();
  }

  rafId = requestAnimationFrame(tick);

  function dispose() {
    disposed = true;
    cancelAnimationFrame(rafId);
    if (slowTimer) clearTimeout(slowTimer);
    window.removeEventListener('resize', resize);
    canvas.removeEventListener('pointerdown', notifyInteract);
    canvas.removeEventListener('wheel', notifyInteract);
    controls.dispose();
    pmrem.dispose();
    envTex.dispose();
    renderer.dispose();
  }

  return {
    update,
    setView,
    setTheme,
    setLabels,
    setRightInset,
    dispose,
  };
}
