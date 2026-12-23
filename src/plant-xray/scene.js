// plant-xray — Three.js 3D 植物解剖与微循环透视场景（无阴影贴图、无 transmission、软件 WebGL 流畅）
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

const CAMERA_VIEWS = {
  overview: { pos: V(6.4, 3.0, 10.8), target: V(0.85, 1.15, 0) },
  root: { pos: V(3.7, -0.7, 5.2), target: V(0.25, -1.25, 0) },
  stem: { pos: V(3.2, 2.0, 4.6), target: V(0.2, 1.85, 0) },
  leaf: { pos: V(4.1, 3.35, 4.8), target: V(0.35, 2.65, 0) },
  flower: { pos: V(2.8, 5.2, 3.9), target: V(0.15, 4.35, 0) },
  xray: { pos: V(6.0, 2.55, 10.6), target: V(0.8, 1.15, 0) },
};

const FOCUS_RINGS = {
  overview: { pos: V(0, 0.04, 0), radius: 2.35 },
  root: { pos: V(0, -1.35, 0), radius: 1.55 },
  stem: { pos: V(0.05, 1.85, 0), radius: 0.95 },
  leaf: { pos: V(0.2, 2.7, 0), radius: 1.75 },
  flower: { pos: V(0.08, 4.35, 0), radius: 1.1 },
};

function makeCanvasTexture(draw, w = 512, h = 512) {
  const cv = Object.assign(document.createElement('canvas'), { width: w, height: h });
  draw(cv.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createSoilTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#5a3f28');
    grad.addColorStop(0.25, '#6b4c31');
    grad.addColorStop(0.68, '#7c5c3e');
    grad.addColorStop(0.84, '#6d5d4e');
    grad.addColorStop(1, '#585049');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle strata bands
    ctx.fillStyle = 'rgba(28, 18, 10, 0.16)';
    for (let i = 0; i < 6; i += 1) {
      const y = (i / 6) * h + 20;
      ctx.fillRect(0, y, w, 10 + (i % 3) * 6);
    }

    // Organic soil granules & lower pebbles
    for (let i = 0; i < 650; i += 1) {
      const x = (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1 * w;
      const y = (Math.sin(i * 78.233) * 19341.123 % 1 + 1) % 1 * h;
      const isPebble = y > h * 0.78;
      const r = isPebble ? 4 + (i % 6) : 1.5 + (i % 3);
      ctx.fillStyle = isPebble
        ? (i % 2 === 0 ? 'rgba(164, 158, 148, 0.55)' : 'rgba(90, 86, 80, 0.65)')
        : (i % 3 === 0 ? 'rgba(40, 24, 12, 0.45)' : 'rgba(155, 118, 78, 0.28)');
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 512, 512);
}

function createLeafTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, '#2e7d32');
    grad.addColorStop(0.5, '#43a047');
    grad.addColorStop(1, '#66bb6a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Midrib
    ctx.strokeStyle = 'rgba(204, 245, 180, 0.65)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w * 0.96, h * 0.5);
    ctx.stroke();

    // Lateral veins
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(195, 240, 170, 0.42)';
    for (let i = 1; i <= 7; i += 1) {
      const x = (i / 8) * w * 0.88;
      const span = h * (0.42 - Math.abs(i - 3.5) * 0.05);
      ctx.beginPath();
      ctx.moveTo(x, h * 0.5);
      ctx.quadraticCurveTo(x + w * 0.07, h * 0.5 - span * 0.55, x + w * 0.14, h * 0.5 - span);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x, h * 0.5);
      ctx.quadraticCurveTo(x + w * 0.07, h * 0.5 + span * 0.55, x + w * 0.14, h * 0.5 + span);
      ctx.stroke();
    }
  }, 512, 256);
}

function createPetalTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, h, 0, 0);
    grad.addColorStop(0, '#f59e0b');
    grad.addColorStop(0.26, '#fb7185');
    grad.addColorStop(0.75, '#fda4af');
    grad.addColorStop(1, '#fff1f2');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 2;
    for (let i = 1; i < 8; i += 1) {
      const x = (i / 8) * w;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, h);
      ctx.quadraticCurveTo(x, h * 0.5, x, 0);
      ctx.stroke();
    }
  }, 256, 256);
}

function createGlowTexture(inner = 'rgba(255,255,255,1)', mid = 'rgba(255,230,150,0.45)') {
  return makeCanvasTexture((ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, inner);
    g.addColorStop(0.4, mid);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, 128, 128);
}

function createCurvedLeafGeometry(length = 1.65, width = 0.84) {
  const segX = 14;
  const segZ = 8;
  const geo = new THREE.PlaneGeometry(length, width, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  geo.translate(length / 2, 0, 0);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const u = THREE.MathUtils.clamp(x / length, 0, 1);
    const v = z / (width / 2); // -1..1

    // Taper width like a natural ovate leaf
    const profile = Math.sin(Math.pow(u, 0.72) * Math.PI);
    const shapedZ = z * (0.16 + 0.84 * profile);

    // Gentle arch along length + V-fold upward toward edges
    const archY = Math.sin(u * Math.PI * 0.88) * 0.24 - u * u * 0.16;
    const cupY = Math.abs(v) * 0.08 * profile;

    pos.setXYZ(i, x, archY + cupY, shapedZ);
  }
  geo.computeVertexNormals();
  return geo;
}

function createPetalGeometry(length = 0.88, width = 0.44) {
  const geo = new THREE.PlaneGeometry(width, length, 8, 12);
  geo.translate(0, length / 2, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = THREE.MathUtils.clamp(y / length, 0, 1);
    const profile = Math.sin(Math.pow(u, 0.65) * Math.PI);
    const shapedX = x * (0.28 + 0.72 * profile);
    const cupZ = (Math.sin(u * Math.PI) * 0.14) - (x * x * 0.55);
    pos.setXYZ(i, shapedX, y, cupZ);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createPlantScene(canvas, callbacks = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#dceef2');

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 80);
  camera.position.copy(CAMERA_VIEWS.overview.pos);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 2.8;
  controls.maxDistance = 16.5;
  controls.maxPolarAngle = Math.PI * 0.72;
  controls.minPolarAngle = 0.15;
  controls.target.copy(CAMERA_VIEWS.overview.target);
  controls.update();

  let targetCamPos = null;
  let targetCamLook = null;
  controls.addEventListener('start', () => {
    targetCamPos = null;
    targetCamLook = null;
    if (callbacks.onUserInteract) callbacks.onUserInteract();
  });

  // Lights
  const hemiLight = new THREE.HemisphereLight('#f0fbff', '#6c7c66', 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#fff6df', 1.65);
  sunLight.position.set(5.5, 9.5, 4.5);
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight('#7dd3fc', 0.45);
  rimLight.position.set(-5.0, 3.0, -4.0);
  scene.add(rimLight);

  const xrayLight = new THREE.PointLight('#38bdf8', 0, 9.5, 1.6);
  xrayLight.position.set(0, -0.6, 1.8);
  scene.add(xrayLight);

  // Subtle botanical lab floor
  const floorMat = new THREE.MeshStandardMaterial({
    color: '#d8e6e2',
    roughness: 0.88,
    metalness: 0.04,
  });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(15, 48), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -3.16;
  scene.add(floor);

  // Sun orb & soft light cone (responds to sunlight level)
  const sunGroup = new THREE.Group();
  sunGroup.position.set(4.2, 6.2, -1.6);
  const sunOrbMat = new THREE.MeshBasicMaterial({ color: '#fde68a' });
  const sunOrb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), sunOrbMat);
  const sunHaloMat = new THREE.SpriteMaterial({
    map: createGlowTexture('rgba(255,248,200,0.95)', 'rgba(253,224,71,0.38)'),
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sunHalo = new THREE.Sprite(sunHaloMat);
  sunHalo.scale.set(2.8, 2.8, 1);
  sunGroup.add(sunOrb, sunHalo);
  scene.add(sunGroup);

  const beamMat = new THREE.MeshBasicMaterial({
    color: '#fef08a',
    transparent: true,
    opacity: 0.08,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sunBeam = new THREE.Mesh(new THREE.ConeGeometry(2.4, 7.6, 24, 1, true), beamMat);
  sunBeam.position.set(2.15, 3.6, -0.75);
  sunBeam.rotation.z = 0.56;
  sunBeam.rotation.x = 0.2;
  scene.add(sunBeam);

  // Interactive hit meshes registry
  const interactiveMeshes = [];

  // ==================== 1. Specimen Pedestal & Acrylic Soil Box ====================
  const standGroup = new THREE.Group();
  scene.add(standGroup);

  const pedestalMat = new THREE.MeshStandardMaterial({
    color: '#8c6239',
    roughness: 0.55,
    metalness: 0.12,
  });
  const pedestal = new THREE.Mesh(new RoundedBoxGeometry(5.9, 0.34, 4.1, 3, 0.08), pedestalMat);
  pedestal.position.y = -2.99;
  standGroup.add(pedestal);

  const brassMat = new THREE.MeshStandardMaterial({
    color: '#d4a853',
    roughness: 0.28,
    metalness: 0.78,
  });
  const rimFrameMat = new THREE.MeshStandardMaterial({
    color: '#94b8c8',
    emissive: '#0ea5e9',
    emissiveIntensity: 0,
    roughness: 0.25,
    metalness: 0.65,
  });

  // Corner brass feet
  [[-2.6, -1.7], [2.6, -1.7], [-2.6, 1.7], [2.6, 1.7]].forEach(([x, z]) => {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.12, 16), brassMat);
    foot.position.set(x, -3.1, z);
    standGroup.add(foot);
  });

  // Soil block (cutaway inside acrylic box)
  const soilTex = createSoilTexture();
  const soilMat = new THREE.MeshStandardMaterial({
    map: soilTex,
    color: new THREE.Color('#8a6b4e'),
    emissive: new THREE.Color('#0284c7'),
    emissiveIntensity: 0,
    roughness: 0.92,
    metalness: 0.02,
    transparent: true,
    opacity: 0.96,
  });
  const soilBox = new THREE.Mesh(new RoundedBoxGeometry(5.15, 2.72, 3.35, 2, 0.05), soilMat);
  soilBox.position.y = -1.42;
  standGroup.add(soilBox);

  // Mossy soil top surface
  const soilTopMat = new THREE.MeshStandardMaterial({
    color: '#4e6b3a',
    emissive: '#0ea5e9',
    emissiveIntensity: 0,
    roughness: 0.88,
    transparent: true,
    opacity: 0.95,
  });
  const soilTop = new THREE.Mesh(new RoundedBoxGeometry(5.18, 0.12, 3.38, 2, 0.03), soilTopMat);
  soilTop.position.y = -0.02;
  standGroup.add(soilTop);

  // Acrylic glass outer container
  const acrylicMat = new THREE.MeshStandardMaterial({
    color: '#dff6ff',
    emissive: '#0ea5e9',
    emissiveIntensity: 0.02,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  const acrylicBox = new THREE.Mesh(new THREE.BoxGeometry(5.42, 2.86, 3.62), acrylicMat);
  acrylicBox.position.y = -1.4;
  standGroup.add(acrylicBox);

  // Acrylic frame edges
  const framePosts = [
    [-2.71, -1.81], [2.71, -1.81], [-2.71, 1.81], [2.71, 1.81],
  ];
  framePosts.forEach(([x, z]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.9, 10), rimFrameMat);
    post.position.set(x, -1.4, z);
    standGroup.add(post);
  });
  [-2.82, 0.03].forEach((y) => {
    const barF = new THREE.Mesh(new THREE.BoxGeometry(5.46, 0.06, 0.06), rimFrameMat);
    barF.position.set(0, y, 1.81);
    const barB = barF.clone();
    barB.position.z = -1.81;
    const barL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 3.66), rimFrameMat);
    barL.position.set(-2.71, y, 0);
    const barR = barL.clone();
    barR.position.x = 2.71;
    standGroup.add(barF, barB, barL, barR);
  });

  // ==================== 2. Underground Root Network ====================
  const rootGroup = new THREE.Group();
  scene.add(rootGroup);

  const rootMat = new THREE.MeshStandardMaterial({
    color: '#d8b98a',
    emissive: '#38bdf8',
    emissiveIntensity: 0.05,
    roughness: 0.72,
    metalness: 0.05,
  });
  const rootHairMat = new THREE.MeshStandardMaterial({
    color: '#ead7b7',
    emissive: '#7dd3fc',
    emissiveIntensity: 0.08,
    roughness: 0.65,
  });

  const taprootCurve = new THREE.CatmullRomCurve3([
    V(0, 0.02, 0),
    V(-0.04, -0.55, 0.03),
    V(0.05, -1.25, -0.04),
    V(-0.03, -1.95, 0.03),
    V(0.02, -2.48, 0),
  ]);
  const taproot = new THREE.Mesh(new THREE.TubeGeometry(taprootCurve, 28, 0.13, 12, false), rootMat);
  rootGroup.add(taproot);

  const lateralRootCurves = [];
  const rootBranches = [
    { startY: -0.32, angle: 0.3, len: 1.55, drop: -0.65 },
    { startY: -0.42, angle: 1.85, len: 1.45, drop: -0.75 },
    { startY: -0.55, angle: 3.3, len: 1.65, drop: -0.8 },
    { startY: -0.7, angle: 4.85, len: 1.4, drop: -0.85 },
    { startY: -0.95, angle: 1.05, len: 1.75, drop: -0.95 },
    { startY: -1.15, angle: 2.55, len: 1.5, drop: -0.9 },
    { startY: -1.35, angle: 4.1, len: 1.65, drop: -0.85 },
    { startY: -1.58, angle: 5.6, len: 1.35, drop: -0.78 },
  ];

  rootBranches.forEach((b, idx) => {
    const dx = Math.cos(b.angle);
    const dz = Math.sin(b.angle) * 0.7;
    const mid = V(dx * b.len * 0.52, b.startY + b.drop * 0.45, dz * b.len * 0.52);
    const end = V(dx * b.len, Math.max(-2.55, b.startY + b.drop), dz * b.len);
    const curve = new THREE.CatmullRomCurve3([
      V(0, b.startY, 0),
      mid,
      end,
    ]);
    lateralRootCurves.push(curve);
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.055 - (idx % 3) * 0.008, 8, false), rootMat);
    rootGroup.add(mesh);

    // Fine root hairs branching from each lateral root
    for (let h = 0; h < 3; h += 1) {
      const t = 0.35 + h * 0.25;
      const p0 = curve.getPoint(t);
      const hairAngle = b.angle + (h % 2 === 0 ? 0.65 : -0.65);
      const p1 = p0.clone().add(V(Math.cos(hairAngle) * 0.36, -0.22 - h * 0.06, Math.sin(hairAngle) * 0.28));
      const hCurve = new THREE.CatmullRomCurve3([p0, p0.clone().lerp(p1, 0.5).add(V(0, -0.05, 0)), p1]);
      const hMesh = new THREE.Mesh(new THREE.TubeGeometry(hCurve, 8, 0.018, 6, false), rootHairMat);
      rootGroup.add(hMesh);
    }
  });

  const rootHit = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 2.4, 2.6),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  rootHit.position.set(0, -1.3, 0);
  rootHit.userData = { interactive: 'root' };
  rootGroup.add(rootHit);
  interactiveMeshes.push(rootHit);

  // ==================== 3. Stem & Dual Vascular Channels (Xylem + Phloem) ====================
  const stemGroup = new THREE.Group();
  scene.add(stemGroup);

  const stemCurve = new THREE.CatmullRomCurve3([
    V(0, 0.0, 0),
    V(-0.08, 1.15, 0.04),
    V(0.06, 2.35, -0.03),
    V(0.02, 3.45, 0.02),
    V(0.08, 4.32, 0),
  ]);

  const stemOuterMat = new THREE.MeshStandardMaterial({
    color: '#3f9142',
    emissive: '#0ea5e9',
    emissiveIntensity: 0,
    roughness: 0.48,
    metalness: 0.05,
    transparent: true,
    opacity: 1,
    depthWrite: true,
  });
  const stemOuter = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 36, 0.19, 16, false), stemOuterMat);
  stemGroup.add(stemOuter);

  // Internal Blue Xylem Channel (upward water highway)
  const xylemPoints = [];
  const phloemPoints = [];
  for (let i = 0; i <= 12; i += 1) {
    const t = i / 12;
    const p = stemCurve.getPoint(t);
    xylemPoints.push(V(p.x - 0.065, p.y, p.z + 0.04));
    phloemPoints.push(V(p.x + 0.065, p.y, p.z + 0.04));
  }
  const xylemCurve = new THREE.CatmullRomCurve3(xylemPoints);
  const phloemCurve = new THREE.CatmullRomCurve3(phloemPoints);

  const xylemTubeMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0284c7',
    emissiveIntensity: 0.75,
    roughness: 0.2,
    metalness: 0.1,
    transparent: true,
    opacity: 0.25,
  });
  const phloemTubeMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    emissive: '#d97706',
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.1,
    transparent: true,
    opacity: 0.25,
  });
  const xylemTube = new THREE.Mesh(new THREE.TubeGeometry(xylemCurve, 32, 0.048, 10, false), xylemTubeMat);
  const phloemTube = new THREE.Mesh(new THREE.TubeGeometry(phloemCurve, 32, 0.044, 10, false), phloemTubeMat);
  stemGroup.add(xylemTube, phloemTube);

  const stemHit = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.48, 3.6, 12),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  stemHit.position.set(0, 1.9, 0);
  stemHit.userData = { interactive: 'stem' };
  stemGroup.add(stemHit);
  interactiveMeshes.push(stemHit);

  // ==================== 4. Multi-Layered Curved Glossy Leaves ====================
  const leavesGroup = new THREE.Group();
  scene.add(leavesGroup);

  const leafTex = createLeafTexture();
  const leafMat = new THREE.MeshStandardMaterial({
    map: leafTex,
    color: new THREE.Color('#66bb6a'),
    emissive: new THREE.Color('#10b981'),
    emissiveIntensity: 0.04,
    roughness: 0.34,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const leafConfigs = [
    { t: 0.34, rotY: 0.25, basePitch: 0.18, scale: 1.08 },
    { t: 0.44, rotY: 2.35, basePitch: 0.16, scale: 1.02 },
    { t: 0.56, rotY: -1.75, basePitch: 0.22, scale: 0.96 },
    { t: 0.66, rotY: 0.95, basePitch: 0.24, scale: 0.92 },
    { t: 0.76, rotY: 3.1, basePitch: 0.28, scale: 0.78 },
    { t: 0.84, rotY: -0.65, basePitch: 0.32, scale: 0.72 },
  ];

  const leafPivotList = [];
  const leafAnchorPositions = [];
  const sharedLeafGeo = createCurvedLeafGeometry(1.7, 0.88);
  const petioleMat = new THREE.MeshStandardMaterial({ color: '#43a047', roughness: 0.45 });

  leafConfigs.forEach((cfg) => {
    const anchor = stemCurve.getPoint(cfg.t);
    const pivot = new THREE.Group();
    pivot.position.copy(anchor);
    pivot.rotation.y = cfg.rotY;

    const bladeHolder = new THREE.Group();
    bladeHolder.rotation.z = cfg.basePitch;
    bladeHolder.scale.setScalar(cfg.scale);

    // Petiole connecting stem to leaf blade
    const petiole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.34, 8), petioleMat);
    petiole.rotation.z = -Math.PI / 2;
    petiole.position.set(0.15, 0.01, 0);
    bladeHolder.add(petiole);

    const blade = new THREE.Mesh(sharedLeafGeo, leafMat);
    blade.position.set(0.28, 0.01, 0);
    bladeHolder.add(blade);

    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.45, 0.95),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hit.position.set(1.05, 0.08, 0);
    hit.userData = { interactive: 'leaf' };
    bladeHolder.add(hit);
    interactiveMeshes.push(hit);

    pivot.add(bladeHolder);
    leavesGroup.add(pivot);
    leafPivotList.push({ holder: bladeHolder, basePitch: cfg.basePitch, phase: cfg.rotY });

    // Record world-approx center of leaf for CO2 / O2 / vapor / phloem particles
    const dir = V(Math.cos(cfg.rotY), 0, -Math.sin(cfg.rotY));
    leafAnchorPositions.push(anchor.clone().add(dir.multiplyScalar(1.1 * cfg.scale)).add(V(0, 0.28, 0)));
  });

  // ==================== 5. Blooming 3D Flower Crown ====================
  const flowerGroup = new THREE.Group();
  const crownPos = stemCurve.getPoint(1);
  flowerGroup.position.copy(crownPos);
  scene.add(flowerGroup);

  const receptacle = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 16, 12),
    new THREE.MeshStandardMaterial({ color: '#4d7c0f', roughness: 0.55 }),
  );
  receptacle.scale.set(1.15, 0.85, 1.15);
  flowerGroup.add(receptacle);

  // Sepals
  const sepalMat = new THREE.MeshStandardMaterial({ color: '#3f6212', roughness: 0.5, side: THREE.DoubleSide });
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    const sepal = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.45, 6), sepalMat);
    sepal.position.set(Math.cos(a) * 0.2, -0.03, Math.sin(a) * 0.2);
    sepal.rotation.z = -Math.cos(a) * 1.1;
    sepal.rotation.x = Math.sin(a) * 1.1;
    flowerGroup.add(sepal);
  }

  // Petals (two whorls that open with sunlight)
  const petalTex = createPetalTexture();
  const petalMat = new THREE.MeshStandardMaterial({
    map: petalTex,
    roughness: 0.32,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const sharedPetalGeo = createPetalGeometry(0.92, 0.48);
  const petalPivots = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const isOuter = i % 2 === 0;
    const pWrap = new THREE.Group();
    pWrap.rotation.y = a;
    pWrap.position.y = isOuter ? 0.04 : 0.09;

    const pTilt = new THREE.Group();
    const petal = new THREE.Mesh(sharedPetalGeo, petalMat);
    petal.scale.setScalar(isOuter ? 1.0 : 0.86);
    pTilt.add(petal);
    pWrap.add(pTilt);
    flowerGroup.add(pWrap);
    petalPivots.push({ tilt: pTilt, baseOpen: isOuter ? 1.08 : 0.78 });
  }

  // Pistil (center)
  const pistilMat = new THREE.MeshStandardMaterial({ color: '#a3e635', roughness: 0.4 });
  const ovary = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), pistilMat);
  ovary.position.y = 0.16;
  const style = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 0.36, 10), pistilMat);
  style.position.y = 0.36;
  const stigma = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 12, 10),
    new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#ca8a04', emissiveIntensity: 0.25, roughness: 0.3 }),
  );
  stigma.position.y = 0.56;
  flowerGroup.add(ovary, style, stigma);

  // Stamens (ring of filaments + pollen anthers)
  const filamentMat = new THREE.MeshStandardMaterial({ color: '#fef08a', roughness: 0.4 });
  const antherMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#b45309', emissiveIntensity: 0.22, roughness: 0.45 });
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const sGroup = new THREE.Group();
    sGroup.rotation.y = a;
    const fil = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.42, 6), filamentMat);
    fil.position.set(0.16, 0.3, 0);
    fil.rotation.z = -0.35;
    const anther = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), antherMat);
    anther.scale.set(1.3, 0.85, 0.85);
    anther.position.set(0.24, 0.49, 0);
    sGroup.add(fil, anther);
    flowerGroup.add(sGroup);
  }

  const flowerHit = new THREE.Mesh(
    new THREE.SphereGeometry(1.05, 12, 10),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  flowerHit.position.y = 0.3;
  flowerHit.userData = { interactive: 'flower' };
  flowerGroup.add(flowerHit);
  interactiveMeshes.push(flowerHit);

  // ==================== 6. Organ Focus Spotlight Ring ====================
  const focusRingMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
  });
  const focusRing = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.0, 48), focusRingMat);
  focusRing.rotation.x = -Math.PI / 2;
  focusRing.position.copy(FOCUS_RINGS.overview.pos);
  focusRing.scale.setScalar(FOCUS_RINGS.overview.radius);
  scene.add(focusRing);

  // ==================== 7. InstancedMesh Micro-Circulation Particle Systems ====================
  const dummy = new THREE.Object3D();

  // 7a. Blue Xylem Water Droplets (soil -> root -> xylem -> leaves)
  const WATER_COUNT = 64;
  const waterMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.92 });
  const waterInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 8, 6), waterMat, WATER_COUNT);
  waterInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(waterInst);
  const waterParticles = Array.from({ length: WATER_COUNT }, (_, i) => ({
    phase: i / WATER_COUNT,
    rootIdx: i % lateralRootCurves.length,
    leafIdx: i % leafAnchorPositions.length,
    jitter: (i % 7 - 3) * 0.015,
  }));

  // 7b. Golden Phloem Nutrient / Glucose Particles (leaves -> phloem -> roots)
  const PHLOEM_COUNT = 48;
  const phloemMat = new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.92 });
  const phloemInst = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.052, 0), phloemMat, PHLOEM_COUNT);
  phloemInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(phloemInst);
  const phloemParticles = Array.from({ length: PHLOEM_COUNT }, (_, i) => ({
    phase: i / PHLOEM_COUNT,
    leafIdx: i % leafAnchorPositions.length,
    rootIdx: i % lateralRootCurves.length,
  }));

  // 7c. CO2 Intake Particles (air -> leaf stomata)
  const CO2_COUNT = 32;
  const co2Mat = new THREE.MeshBasicMaterial({ color: '#a5b4fc', transparent: true, opacity: 0.78 });
  const co2Inst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.044, 7, 6), co2Mat, CO2_COUNT);
  co2Inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(co2Inst);
  const co2Particles = Array.from({ length: CO2_COUNT }, (_, i) => ({
    phase: i / CO2_COUNT,
    leafIdx: i % leafAnchorPositions.length,
    angle: (i / CO2_COUNT) * Math.PI * 2,
    radius: 1.15 + (i % 4) * 0.28,
  }));

  // 7d. O2 Oxygen Bubbles (rising from sunlit leaves)
  const O2_COUNT = 36;
  const o2Mat = new THREE.MeshBasicMaterial({ color: '#6ee7b7', transparent: true, opacity: 0.85 });
  const o2Inst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.048, 8, 6), o2Mat, O2_COUNT);
  o2Inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(o2Inst);
  const o2Particles = Array.from({ length: O2_COUNT }, (_, i) => ({
    phase: i / O2_COUNT,
    leafIdx: i % leafAnchorPositions.length,
    driftX: Math.cos(i * 1.9) * 0.35,
    driftZ: Math.sin(i * 1.9) * 0.35,
  }));

  // 7e. Transpiration Water Vapor Mist (rising gently from leaves)
  const VAPOR_COUNT = 36;
  const vaporMat = new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.52 });
  const vaporInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.062, 6, 6), vaporMat, VAPOR_COUNT);
  vaporInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(vaporInst);
  const vaporParticles = Array.from({ length: VAPOR_COUNT }, (_, i) => ({
    phase: i / VAPOR_COUNT,
    leafIdx: i % leafAnchorPositions.length,
    driftX: Math.sin(i * 2.3) * 0.45,
    driftZ: Math.cos(i * 2.3) * 0.45,
  }));

  // ==================== 8. Raycasting for 3D Organ Clicking ====================
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downPos = null;

  function onPointerDown(e) {
    downPos = { x: e.clientX, y: e.clientY };
  }

  function onPointerUp(e) {
    if (!downPos) return;
    const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    downPos = null;
    if (dist > 8) return; // Dragged camera, not a click

    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(interactiveMeshes, false);
    if (hits.length > 0) {
      const organ = hits[0].object.userData.interactive;
      if (organ && callbacks.onOrganClick) {
        callbacks.onOrganClick(organ);
      }
    }
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerup', onPointerUp);

  // ==================== 9. Reactive State & Smooth Transitions ====================
  const sim = {
    sunlight: 75,
    water: 70,
    co2: 65,
    xray: false,
    focus: 'overview',
    xylemFlowSpeed: 4.5,
    phloemFlowSpeed: 2.8,
    photosynthesisPct: 60,
    oxygenPct: 60,
    transpirationPct: 55,
    turgor: 1,
    theme: 'light',
  };

  let xrayBlend = 0; // 0 = natural, 1 = X-ray cutaway
  let ringTargetPos = FOCUS_RINGS.overview.pos.clone();
  let ringTargetRadius = FOCUS_RINGS.overview.radius;

  const drySoilColor = new THREE.Color('#a88c6a');
  const wetSoilColor = new THREE.Color('#473220');
  const xraySoilColor = new THREE.Color('#0c4a6e');
  const lushLeafColor = new THREE.Color('#57b85c');
  const wiltLeafColor = new THREE.Color('#a69e46');
  const tmpColor = new THREE.Color();

  function applyTheme(theme) {
    sim.theme = theme === 'dark' ? 'dark' : 'light';
    if (sim.theme === 'dark') {
      scene.background.set('#0e1924');
      floorMat.color.set('#162432');
      pedestalMat.color.set('#4c3825');
      hemiLight.color.set('#b8d8ee');
      hemiLight.groundColor.set('#1c2a36');
    } else {
      scene.background.set('#dceef2');
      floorMat.color.set('#d8e6e2');
      pedestalMat.color.set('#8c6239');
      hemiLight.color.set('#f0fbff');
      hemiLight.groundColor.set('#6c7c66');
    }
  }

  function setView(viewName) {
    const v = CAMERA_VIEWS[viewName] || CAMERA_VIEWS.overview;
    targetCamPos = v.pos.clone();
    targetCamLook = v.target.clone();
  }

  function updateState(state, phys) {
    sim.sunlight = state.sunlight;
    sim.water = state.water;
    sim.co2 = state.co2;
    sim.xray = Boolean(state.xray);
    sim.focus = state.focus || 'overview';
    sim.xylemFlowSpeed = phys.xylemFlowSpeed;
    sim.phloemFlowSpeed = phys.phloemFlowSpeed;
    sim.photosynthesisPct = phys.photosynthesisPct;
    sim.oxygenPct = phys.oxygenPct;
    sim.transpirationPct = phys.transpirationPct;
    sim.turgor = phys.turgor;

    const ringInfo = FOCUS_RINGS[sim.focus] || FOCUS_RINGS.overview;
    ringTargetPos = ringInfo.pos.clone();
    ringTargetRadius = ringInfo.radius;
  }

  // ==================== 10. Animation Loop with Visibility Pause ====================
  let animId = 0;
  let paceTimer = 0;
  let lastTime = performance.now();
  let elapsed = 0;
  let disposed = false;

  function stepParticles(dt) {
    const waterSpeed = (sim.xylemFlowSpeed / 8.0) * 0.42;
    const showWater = sim.water > 0 && waterSpeed > 0.005;
    waterInst.visible = showWater;
    if (showWater) {
      const baseScale = sim.xray ? 1.18 : 0.72;
      for (let i = 0; i < WATER_COUNT; i += 1) {
        const p = waterParticles[i];
        p.phase = (p.phase + dt * waterSpeed) % 1;
        const u = p.phase;
        let pos;
        if (u < 0.34) {
          // Move from lateral root tip inward to taproot
          const t = 1 - u / 0.34;
          pos = lateralRootCurves[p.rootIdx].getPoint(t);
        } else if (u < 0.86) {
          // Move up the blue xylem channel
          const t = (u - 0.34) / 0.52;
          pos = xylemCurve.getPoint(t);
          pos.x += p.jitter;
        } else {
          // Move from stem into leaf
          const t = (u - 0.86) / 0.14;
          const leafTarget = leafAnchorPositions[p.leafIdx];
          const stemPt = xylemCurve.getPoint(0.55 + (p.leafIdx % 3) * 0.12);
          pos = stemPt.lerp(leafTarget, t);
        }
        const s = baseScale * (0.75 + 0.35 * Math.sin(u * Math.PI));
        dummy.position.copy(pos);
        dummy.scale.setScalar(s);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        waterInst.setMatrixAt(i, dummy.matrix);
      }
      waterInst.instanceMatrix.needsUpdate = true;
    }

    const phloemSpeed = (sim.phloemFlowSpeed / 5.0) * 0.34;
    const showPhloem = sim.phloemFlowSpeed > 0.05;
    phloemInst.visible = showPhloem;
    if (showPhloem) {
      const baseScale = sim.xray ? 1.15 : 0.68;
      for (let i = 0; i < PHLOEM_COUNT; i += 1) {
        const p = phloemParticles[i];
        p.phase = (p.phase + dt * phloemSpeed) % 1;
        const u = p.phase;
        let pos;
        if (u < 0.18) {
          const t = u / 0.18;
          const leafStart = leafAnchorPositions[p.leafIdx];
          const stemPt = phloemCurve.getPoint(0.58 + (p.leafIdx % 3) * 0.1);
          pos = leafStart.clone().lerp(stemPt, t);
        } else if (u < 0.78) {
          const t = 1 - (u - 0.18) / 0.6;
          pos = phloemCurve.getPoint(THREE.MathUtils.clamp(t * 0.82, 0, 1));
        } else {
          const t = (u - 0.78) / 0.22;
          pos = lateralRootCurves[p.rootIdx].getPoint(t);
        }
        const s = baseScale * (0.75 + 0.3 * Math.sin(u * Math.PI));
        dummy.position.copy(pos);
        dummy.scale.setScalar(s);
        dummy.rotation.set(elapsed * 1.4, elapsed * 1.1, 0);
        dummy.updateMatrix();
        phloemInst.setMatrixAt(i, dummy.matrix);
      }
      phloemInst.instanceMatrix.needsUpdate = true;
    }

    const showCo2 = sim.co2 > 2 && sim.photosynthesisPct > 1;
    co2Inst.visible = showCo2;
    if (showCo2) {
      const co2Speed = 0.16 + (sim.co2 / 100) * 0.28;
      for (let i = 0; i < CO2_COUNT; i += 1) {
        const p = co2Particles[i];
        p.phase = (p.phase + dt * co2Speed) % 1;
        const target = leafAnchorPositions[p.leafIdx];
        const dist = (1 - p.phase) * p.radius;
        dummy.position.set(
          target.x + Math.cos(p.angle + elapsed * 0.2) * dist,
          target.y - 0.18 + Math.sin(p.phase * Math.PI) * 0.25,
          target.z + Math.sin(p.angle + elapsed * 0.2) * dist,
        );
        dummy.scale.setScalar(0.55 + 0.55 * Math.sin(p.phase * Math.PI));
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        co2Inst.setMatrixAt(i, dummy.matrix);
      }
      co2Inst.instanceMatrix.needsUpdate = true;
    }

    const showO2 = sim.oxygenPct > 1;
    o2Inst.visible = showO2;
    if (showO2) {
      const o2Speed = 0.15 + (sim.oxygenPct / 100) * 0.38;
      for (let i = 0; i < O2_COUNT; i += 1) {
        const p = o2Particles[i];
        p.phase = (p.phase + dt * o2Speed) % 1;
        const origin = leafAnchorPositions[p.leafIdx];
        dummy.position.set(
          origin.x + p.driftX * p.phase + Math.sin(elapsed * 2 + i) * 0.05,
          origin.y + 0.12 + p.phase * 1.85,
          origin.z + p.driftZ * p.phase,
        );
        dummy.scale.setScalar((0.5 + 0.5 * (sim.oxygenPct / 100)) * Math.sin(p.phase * Math.PI));
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        o2Inst.setMatrixAt(i, dummy.matrix);
      }
      o2Inst.instanceMatrix.needsUpdate = true;
    }

    const showVapor = sim.transpirationPct > 3;
    vaporInst.visible = showVapor;
    if (showVapor) {
      const vSpeed = 0.12 + (sim.transpirationPct / 100) * 0.3;
      for (let i = 0; i < VAPOR_COUNT; i += 1) {
        const p = vaporParticles[i];
        p.phase = (p.phase + dt * vSpeed) % 1;
        const origin = leafAnchorPositions[p.leafIdx];
        dummy.position.set(
          origin.x + p.driftX * p.phase * 1.2,
          origin.y + 0.06 + p.phase * 1.45,
          origin.z + p.driftZ * p.phase * 1.2,
        );
        const s = (0.4 + 0.9 * p.phase) * (1 - p.phase * 0.65) * (0.45 + 0.55 * (sim.transpirationPct / 100));
        dummy.scale.setScalar(Math.max(0.01, s));
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        vaporInst.setMatrixAt(i, dummy.matrix);
      }
      vaporInst.instanceMatrix.needsUpdate = true;
    }
  }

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

    // Smooth X-ray transition
    const targetXray = sim.xray ? 1 : 0;
    xrayBlend += (targetXray - xrayBlend) * Math.min(1, dt * 6.5);

    // Soil color & transparency
    const moisture = sim.water / 100;
    tmpColor.copy(drySoilColor).lerp(wetSoilColor, moisture);
    soilMat.color.copy(tmpColor).lerp(xraySoilColor, xrayBlend * 0.65);
    soilMat.opacity = THREE.MathUtils.lerp(0.96, 0.2, xrayBlend);
    soilMat.depthWrite = xrayBlend < 0.35;
    soilMat.emissiveIntensity = xrayBlend * 0.35;

    soilTopMat.opacity = THREE.MathUtils.lerp(0.95, 0.26, xrayBlend);
    soilTopMat.depthWrite = xrayBlend < 0.35;
    soilTopMat.emissiveIntensity = xrayBlend * 0.28;

    rimFrameMat.emissiveIntensity = xrayBlend * 0.65;
    acrylicMat.emissiveIntensity = 0.02 + xrayBlend * 0.22;
    xrayLight.intensity = xrayBlend * 2.2;

    // Root glow in X-ray
    rootMat.emissiveIntensity = 0.05 + xrayBlend * 0.42;
    rootHairMat.emissiveIntensity = 0.08 + xrayBlend * 0.55;

    // Stem cutaway & vascular visibility
    stemOuterMat.opacity = THREE.MathUtils.lerp(1.0, 0.22, xrayBlend);
    stemOuterMat.depthWrite = xrayBlend < 0.35;
    stemOuterMat.emissiveIntensity = xrayBlend * 0.3;

    xylemTubeMat.opacity = THREE.MathUtils.lerp(0.18, 0.92, xrayBlend);
    xylemTubeMat.emissiveIntensity = 0.45 + xrayBlend * 0.75 + (sim.xylemFlowSpeed / 8) * 0.35;
    phloemTubeMat.opacity = THREE.MathUtils.lerp(0.18, 0.92, xrayBlend);
    phloemTubeMat.emissiveIntensity = 0.3 + xrayBlend * 0.65 + (sim.phloemFlowSpeed / 5) * 0.45;

    // Sunlight intensity & beam
    const sunNorm = sim.sunlight / 100;
    sunLight.intensity = 0.28 + sunNorm * 1.75;
    sunOrb.visible = sunNorm > 0.04;
    sunHalo.visible = sunNorm > 0.04;
    sunHaloMat.opacity = Math.max(0, sunNorm * 0.92);
    beamMat.opacity = sunNorm * 0.11;
    sunBeam.visible = sunNorm > 0.05;

    // Leaf turgor (droop when dry) & gentle breeze sway
    leafMat.color.copy(wiltLeafColor).lerp(lushLeafColor, sim.turgor);
    leafMat.emissiveIntensity = 0.04 + (sim.photosynthesisPct / 100) * 0.22 + xrayBlend * 0.12;
    const droop = (1 - sim.turgor) * 0.68;
    for (let i = 0; i < leafPivotList.length; i += 1) {
      const lp = leafPivotList[i];
      const sway = Math.sin(elapsed * 1.3 + lp.phase) * 0.028;
      lp.holder.rotation.z = lp.basePitch - droop + sway;
    }

    // Flower petals open with sunlight & water
    const bloomOpen = 0.45 + 0.55 * (sunNorm * 0.7 + sim.turgor * 0.3);
    for (let i = 0; i < petalPivots.length; i += 1) {
      const pp = petalPivots[i];
      pp.tilt.rotation.x = pp.baseOpen * bloomOpen + Math.sin(elapsed * 1.1 + i) * 0.02;
    }

    // Focus ring smooth tracking & pulse
    focusRing.position.lerp(ringTargetPos, Math.min(1, dt * 6));
    const curScale = focusRing.scale.x;
    const nextScale = curScale + (ringTargetRadius - curScale) * Math.min(1, dt * 6);
    focusRing.scale.setScalar(nextScale * (1 + Math.sin(elapsed * 2.8) * 0.025));
    focusRingMat.opacity = 0.45 + 0.25 * Math.sin(elapsed * 2.8);
    focusRingMat.color.set(sim.xray ? '#38bdf8' : '#10b981');

    // Particles
    stepParticles(dt);

    // Smooth camera lerp to preset
    if (targetCamPos && targetCamLook) {
      const k = Math.min(1, dt * 5.2);
      camera.position.lerp(targetCamPos, k);
      controls.target.lerp(targetCamLook, k);
      if (camera.position.distanceTo(targetCamPos) < 0.04 && controls.target.distanceTo(targetCamLook) < 0.04) {
        camera.position.copy(targetCamPos);
        controls.target.copy(targetCamLook);
        targetCamPos = null;
        targetCamLook = null;
      }
    }

    controls.update();
    renderer.render(scene, camera);
    scheduleNext(performance.now() - frameStart);
  }

  function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', onResize);

  animId = requestAnimationFrame(animate);

  return {
    updateState,
    setView,
    applyTheme,
    dispose() {
      disposed = true;
      clearTimeout(paceTimer);
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      envRT.dispose();
      renderer.dispose();
    },
  };
}
