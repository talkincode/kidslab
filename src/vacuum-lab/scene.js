import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { GRID_COLS, GRID_ROWS, DIRS, castLidarRays } from './model.mjs';

const HALF_W = GRID_COLS / 2;
const HALF_H = GRID_ROWS / 2;

const CAMERA_PRESETS = {
  overview: { pos: new THREE.Vector3(-4.2, 10.6, 11.4), target: new THREE.Vector3(1.15, 0.25, 0.15) },
  follow:   { pos: new THREE.Vector3(0, 4.4, 5.2),      target: new THREE.Vector3(0, 0.28, 0) },
  topdown:  { pos: new THREE.Vector3(1.1, 15.8, 2.2),   target: new THREE.Vector3(1.15, 0.0, 0.05) },
  lidar:    { pos: new THREE.Vector3(-6.8, 3.15, 6.9),  target: new THREE.Vector3(0.65, 0.42, 0.2) },
};

function gridToWorld(gx, gy) {
  return {
    x: gx - HALF_W + 0.5,
    z: gy - HALF_H + 0.5,
  };
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function makeWoodFloorTexture(dark = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = dark ? '#3f352b' : '#dfbe94';
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 32;
  for (let row = 0; row < 16; row++) {
    const y = row * plankH;
    const tone = (row * 17) % 5;
    if (dark) {
      ctx.fillStyle = tone % 2 === 0 ? 'rgba(255, 215, 170, 0.05)' : 'rgba(18, 12, 8, 0.14)';
    } else {
      ctx.fillStyle = tone % 2 === 0 ? 'rgba(255, 245, 228, 0.22)' : 'rgba(166, 114, 62, 0.13)';
    }
    ctx.fillRect(0, y, 512, plankH - 1);

    // Subtle wood grain lines
    ctx.fillStyle = dark ? 'rgba(0,0,0,0.08)' : 'rgba(130, 82, 38, 0.08)';
    for (let g = 0; g < 4; g++) {
      ctx.fillRect(0, y + 5 + g * 6, 512, 1.5);
    }

    // Plank seam
    ctx.fillStyle = dark ? 'rgba(14, 10, 8, 0.45)' : 'rgba(145, 96, 48, 0.24)';
    ctx.fillRect(0, y + plankH - 1, 512, 1.5);

    // Staggered vertical plank joints
    const offset = (row % 2) * 128 + ((row * 53) % 64);
    ctx.fillRect(offset % 512, y, 1.5, plankH);
    ctx.fillRect((offset + 256) % 512, y, 1.5, plankH);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.2, 2.5);
  return tex;
}

function makeRugTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e7dfd2';
  ctx.fillRect(0, 0, 256, 256);

  const cx = 128;
  const cy = 128;
  const rings = [
    { r: 122, color: '#d4c3aa' },
    { r: 108, color: '#ebe4d8' },
    { r: 94, color: '#9ab4a9' },
    { r: 84, color: '#ece5da' },
    { r: 58, color: '#d8b798' },
    { r: 48, color: '#f3ede3' },
  ];
  for (const ring of rings) {
    ctx.beginPath();
    ctx.arc(cx, cy, ring.r, 0, Math.PI * 2);
    ctx.fillStyle = ring.color;
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createVacuumScene(canvas, { onUserInteract } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

  const gl = renderer.getContext();
  const glRenderer = String(gl?.getParameter?.(gl.RENDERER) || '');
  const isSoftwareGL = /swiftshader|llvmpipe|software|mesa/i.test(glRenderer);

  const dpr = isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = false; // Software WebGL friendly

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeef4f9);

  // Subtle PMREM environment on hardware GPUs (skip on software WebGL for snappy frames)
  let pmrem = null;
  if (!isSoftwareGL) {
    pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  }

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 80);
  camera.position.copy(CAMERA_PRESETS.overview.pos);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 4.2;
  controls.maxDistance = 24;
  controls.maxPolarAngle = Math.PI * 0.47;
  controls.target.copy(CAMERA_PRESETS.overview.target);
  controls.update();

  // Warm studio lighting
  const hemiLight = new THREE.HemisphereLight(0xfff9f0, 0xb8cbe0, 1.05);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff4e4, 1.35);
  sunLight.position.set(-8, 15, 9);
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0xc2e2ff, 0.55);
  fillLight.position.set(10, 8, -8);
  scene.add(fillLight);

  // Root groups
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const roomPropsGroup = new THREE.Group();
  worldGroup.add(roomPropsGroup);

  // Architectural base slab + wood floor
  const lightWoodTex = makeWoodFloorTexture(false);
  const darkWoodTex = makeWoodFloorTexture(true);
  const rugTex = makeRugTexture();

  const plinthMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.72, metalness: 0.05 });
  const plinth = new THREE.Mesh(
    new RoundedBoxGeometry(GRID_COLS + 0.72, 0.36, GRID_ROWS + 0.72, 3, 0.06),
    plinthMat,
  );
  plinth.position.set(0, -0.20, 0);
  worldGroup.add(plinth);

  const floorMat = new THREE.MeshStandardMaterial({
    map: lightWoodTex,
    roughness: 0.62,
    metalness: 0.04,
  });
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(GRID_COLS, 0.06, GRID_ROWS), floorMat);
  floorMesh.position.set(0, -0.03, 0);
  worldGroup.add(floorMesh);

  // Subtle floor grid lines
  const gridGroup = new THREE.Group();
  const gridMat = new THREE.LineBasicMaterial({ color: 0x8b6e4e, transparent: true, opacity: 0.18 });
  const gridPts = [];
  for (let gx = 0; gx <= GRID_COLS; gx++) {
    const x = gx - HALF_W;
    gridPts.push(new THREE.Vector3(x, 0.008, -HALF_H), new THREE.Vector3(x, 0.008, HALF_H));
  }
  for (let gy = 0; gy <= GRID_ROWS; gy++) {
    const z = gy - HALF_H;
    gridPts.push(new THREE.Vector3(-HALF_W, 0.008, z), new THREE.Vector3(HALF_W, 0.008, z));
  }
  const gridGeo = new THREE.BufferGeometry().setFromPoints(gridPts);
  gridGroup.add(new THREE.LineSegments(gridGeo, gridMat));
  worldGroup.add(gridGroup);

  // Cutaway outer walls (North & West taller architectural walls, South & East low framing trim)
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.78, metalness: 0.02 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.6, metalness: 0.08 });
  const baseboardMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 });

  const northWall = new THREE.Mesh(new RoundedBoxGeometry(GRID_COLS + 0.36, 1.38, 0.22, 2, 0.03), wallMat);
  northWall.position.set(0, 0.69, -HALF_H - 0.11);
  worldGroup.add(northWall);

  const westWall = new THREE.Mesh(new RoundedBoxGeometry(0.22, 1.38, GRID_ROWS + 0.36, 2, 0.03), wallMat);
  westWall.position.set(-HALF_W - 0.11, 0.69, 0);
  worldGroup.add(westWall);

  // Baseboards
  const northBase = new THREE.Mesh(new THREE.BoxGeometry(GRID_COLS, 0.14, 0.04), baseboardMat);
  northBase.position.set(0, 0.07, -HALF_H + 0.02);
  worldGroup.add(northBase);

  const westBase = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, GRID_ROWS), baseboardMat);
  westBase.position.set(-HALF_W + 0.02, 0.07, 0);
  worldGroup.add(westBase);

  // Low cutaway trim on South & East so room stays open to the camera
  const southTrim = new THREE.Mesh(new RoundedBoxGeometry(GRID_COLS + 0.36, 0.22, 0.18, 2, 0.03), trimMat);
  southTrim.position.set(0, 0.11, HALF_H + 0.09);
  worldGroup.add(southTrim);

  const eastTrim = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.22, GRID_ROWS + 0.36, 2, 0.03), trimMat);
  eastTrim.position.set(HALF_W + 0.09, 0.11, 0);
  worldGroup.add(eastTrim);

  // Decorative window frames on North wall for cozy living room feel
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xb98d62, roughness: 0.55 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    emissive: 0x93c5fd,
    emissiveIntensity: 0.25,
    roughness: 0.15,
    metalness: 0.1,
  });
  for (const wx of [-2.4, 2.8]) {
    const winFrame = new THREE.Mesh(new RoundedBoxGeometry(2.3, 0.72, 0.08, 2, 0.02), frameMat);
    winFrame.position.set(wx, 0.84, -HALF_H + 0.01);
    worldGroup.add(winFrame);
    const winGlass = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.56, 0.04), glassMat);
    winGlass.position.set(wx, 0.84, -HALF_H + 0.035);
    worldGroup.add(winGlass);
  }

  // Coverage Heatmap InstancedMesh (1 per grid cell)
  const CELL_COUNT = GRID_COLS * GRID_ROWS;
  const tileGeo = new THREE.PlaneGeometry(0.92, 0.92);
  tileGeo.rotateX(-Math.PI / 2);
  const tileMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });
  const heatmapMesh = new THREE.InstancedMesh(tileGeo, tileMat, CELL_COUNT);
  heatmapMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  worldGroup.add(heatmapMesh);

  // Dust / Crumb InstancedMesh (4 motes per grid cell = 520 max)
  const DUST_PER_CELL = 4;
  const DUST_TOTAL = CELL_COUNT * DUST_PER_CELL;
  const dustGeo = new THREE.DodecahedronGeometry(0.048, 0);
  const dustMat = new THREE.MeshStandardMaterial({
    color: 0x9ca3af,
    roughness: 0.85,
    metalness: 0.05,
  });
  const dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, DUST_TOTAL);
  dustMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  worldGroup.add(dustMesh);

  // Precompute deterministic dust offsets per cell
  const dustOffsets = [];
  for (let i = 0; i < DUST_TOTAL; i++) {
    const a = ((i * 73) % 360) * (Math.PI / 180);
    const r = 0.14 + ((i * 37) % 100) / 360;
    const scale = 0.72 + ((i * 19) % 10) * 0.055;
    dustOffsets.push({
      ox: Math.cos(a) * r,
      oz: Math.sin(a) * r,
      scale,
      color: i % 3 === 0 ? new THREE.Color(0xc2a37a) : i % 3 === 1 ? new THREE.Color(0x94a3b8) : new THREE.Color(0xd6be9e),
    });
    dustMesh.setColorAt(i, dustOffsets[i].color);
  }
  if (dustMesh.instanceColor) dustMesh.instanceColor.needsUpdate = true;

  // Cleaning trail line
  const MAX_TRAIL_PTS = 360;
  const trailPositions = new Float32Array(MAX_TRAIL_PTS * 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  trailGeo.setDrawRange(0, 0);
  const trailMat = new THREE.LineBasicMaterial({
    color: 0x06b6d4,
    transparent: true,
    opacity: 0.88,
  });
  const trailLine = new THREE.Line(trailGeo, trailMat);
  worldGroup.add(trailLine);

  // Charging Dock Group
  const dockGroup = new THREE.Group();
  const dockBaseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.35 });
  const dockBase = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.06, 0.56, 2, 0.015), dockBaseMat);
  dockBase.position.set(0, 0.03, -0.14);
  dockGroup.add(dockBase);

  const dockTower = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.38, 0.16, 2, 0.03), dockBaseMat);
  dockTower.position.set(0, 0.21, -0.36);
  dockGroup.add(dockTower);

  const dockLedMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const dockLed = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.055, 0.03), dockLedMat);
  dockLed.position.set(0, 0.32, -0.27);
  dockGroup.add(dockLed);

  const dockRing = new THREE.Mesh(
    new THREE.RingGeometry(0.34, 0.40, 28),
    new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.45, side: THREE.DoubleSide }),
  );
  dockRing.rotation.x = -Math.PI / 2;
  dockRing.position.set(0, 0.015, 0);
  dockGroup.add(dockRing);
  worldGroup.add(dockGroup);

  // =========================================================================
  // Hero 3D Robo-Vacuum
  // =========================================================================
  const robotGroup = new THREE.Group();
  const bodyWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.12 });
  const bodyDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.42 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.55 });
  const brushMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.45, metalness: 0.1 });

  // Main circular chassis
  const chassisBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.39, 0.09, 32), bodyDarkMat);
  chassisBottom.position.y = 0.065;
  robotGroup.add(chassisBottom);

  const chassisTop = new THREE.Mesh(new THREE.CylinderGeometry(0.365, 0.38, 0.09, 32), bodyWhiteMat);
  chassisTop.position.y = 0.145;
  robotGroup.add(chassisTop);

  // Front bumper arc (faces +X in local space)
  const bumper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.40, 0.40, 0.08, 24, 1, true, -Math.PI * 0.42, Math.PI * 0.84),
    accentMat,
  );
  bumper.rotation.y = Math.PI / 2;
  bumper.position.y = 0.09;
  robotGroup.add(bumper);

  // Glowing LED status ring on top
  const statusRingMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });
  const statusRing = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.018, 12, 36), statusRingMat);
  statusRing.rotation.x = Math.PI / 2;
  statusRing.position.y = 0.194;
  robotGroup.add(statusRing);

  // Forward direction indicator chevron on top
  const chevron = new THREE.Mesh(
    new THREE.ConeGeometry(0.055, 0.11, 3),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.6 }),
  );
  chevron.rotation.z = -Math.PI / 2;
  chevron.position.set(0.20, 0.20, 0);
  robotGroup.add(chevron);

  // Rotating 3D LIDAR Turret
  const turretBase = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.13, 0.09, 24), bodyDarkMat);
  turretBase.position.set(-0.04, 0.235, 0);
  robotGroup.add(turretBase);

  const lidarRotor = new THREE.Group();
  lidarRotor.position.set(-0.04, 0.255, 0);
  const rotorCap = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.032, 24), bodyWhiteMat);
  rotorCap.position.y = 0.03;
  lidarRotor.add(rotorCap);
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.8,
    roughness: 0.15,
  });
  const lens1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.036, 0.04), lensMat);
  lens1.position.set(0.095, 0, 0);
  lidarRotor.add(lens1);
  const lens2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.036, 0.04), lensMat);
  lens2.position.set(-0.095, 0, 0);
  lidarRotor.add(lens2);
  robotGroup.add(lidarRotor);

  // Twin spinning front side-brushes
  function makeSideBrush() {
    const g = new THREE.Group();
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.025, 12), bodyDarkMat);
    g.add(hub);
    for (let i = 0; i < 3; i++) {
      const bristle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.014, 0.02), brushMat);
      const a = (i / 3) * Math.PI * 2;
      bristle.position.set(Math.cos(a) * 0.09, 0, Math.sin(a) * 0.09);
      bristle.rotation.y = -a;
      g.add(bristle);
    }
    return g;
  }
  const leftBrush = makeSideBrush();
  leftBrush.position.set(0.28, 0.03, -0.25);
  robotGroup.add(leftBrush);

  const rightBrush = makeSideBrush();
  rightBrush.position.set(0.28, 0.03, 0.25);
  robotGroup.add(rightBrush);

  worldGroup.add(robotGroup);

  // =========================================================================
  // 3D LIDAR Laser Scan Fan & Hit Points
  // =========================================================================
  const RAY_COUNT = 32;
  const lidarGroup = new THREE.Group();

  // Fan triangles: RAY_COUNT triangles (3 verts each)
  const fanPositions = new Float32Array(RAY_COUNT * 3 * 3);
  const fanGeo = new THREE.BufferGeometry();
  fanGeo.setAttribute('position', new THREE.BufferAttribute(fanPositions, 3));
  const fanMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const lidarFanMesh = new THREE.Mesh(fanGeo, fanMat);
  lidarGroup.add(lidarFanMesh);

  // Laser ray lines
  const rayLinePositions = new Float32Array(RAY_COUNT * 2 * 3);
  const rayLineGeo = new THREE.BufferGeometry();
  rayLineGeo.setAttribute('position', new THREE.BufferAttribute(rayLinePositions, 3));
  const rayLineMat = new THREE.LineBasicMaterial({
    color: 0x06b6d4,
    transparent: true,
    opacity: 0.55,
  });
  const lidarLines = new THREE.LineSegments(rayLineGeo, rayLineMat);
  lidarGroup.add(lidarLines);

  // Glowing hit dots at obstacle/wall intersections
  const hitDotGeo = new THREE.SphereGeometry(0.055, 8, 8);
  const hitDotMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });
  const hitDotsMesh = new THREE.InstancedMesh(hitDotGeo, hitDotMat, RAY_COUNT);
  lidarGroup.add(hitDotsMesh);

  worldGroup.add(lidarGroup);

  // =========================================================================
  // 3D Furniture Builders
  // =========================================================================
  const materials = {
    sofaFabric: new THREE.MeshStandardMaterial({ color: 0xe6d6c3, roughness: 0.85, metalness: 0.02 }),
    sofaCushion: new THREE.MeshStandardMaterial({ color: 0xd9c2a8, roughness: 0.88 }),
    pillowTeal: new THREE.MeshStandardMaterial({ color: 0x5ea3a3, roughness: 0.82 }),
    oakWood: new THREE.MeshStandardMaterial({ color: 0xb78350, roughness: 0.55, metalness: 0.05 }),
    darkWood: new THREE.MeshStandardMaterial({ color: 0x7b5434, roughness: 0.6 }),
    islandTop: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.06 }),
    islandBody: new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.62 }),
    potTerracotta: new THREE.MeshStandardMaterial({ color: 0xc26d48, roughness: 0.72 }),
    leafGreen: new THREE.MeshStandardMaterial({ color: 0x2f855a, roughness: 0.65 }),
    leafBright: new THREE.MeshStandardMaterial({ color: 0x48bb78, roughness: 0.6 }),
    partitionWall: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.78 }),
    chairSeat: new THREE.MeshStandardMaterial({ color: 0xc99663, roughness: 0.55 }),
    bookColors: [
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.65 }),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.65 }),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.65 }),
      new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.65 }),
    ],
  };

  function buildFurnitureItem(item) {
    const g = new THREE.Group();
    const cx = item.x + item.w / 2 - HALF_W;
    const cz = item.y + item.h / 2 - HALF_H;
    g.position.set(cx, 0, cz);

    const W = item.w - 0.12;
    const D = item.h - 0.12;

    if (item.kind === 'sofa') {
      const base = new THREE.Mesh(new RoundedBoxGeometry(W, 0.34, D, 3, 0.07), materials.sofaFabric);
      base.position.y = 0.24;
      g.add(base);

      // Legs
      for (const sx of [-W * 0.42, W * 0.42]) {
        for (const sz of [-D * 0.4, D * 0.4]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.12, 8), materials.darkWood);
          leg.position.set(sx, 0.06, sz);
          g.add(leg);
        }
      }

      if (item.facing === 'W') {
        // Daybed / sofa facing West
        const back = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.58, D, 3, 0.08), materials.sofaCushion);
        back.position.set(W / 2 - 0.16, 0.54, 0);
        g.add(back);
        const pillow = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.28, 0.45, 2, 0.06), materials.pillowTeal);
        pillow.position.set(W / 2 - 0.42, 0.52, -D * 0.22);
        pillow.rotation.z = 0.25;
        g.add(pillow);
      } else {
        // Standard sofa facing South
        const back = new THREE.Mesh(new RoundedBoxGeometry(W, 0.58, 0.34, 3, 0.08), materials.sofaCushion);
        back.position.set(0, 0.54, -D / 2 + 0.17);
        g.add(back);
        const armL = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.42, D * 0.92, 3, 0.06), materials.sofaCushion);
        armL.position.set(-W / 2 + 0.13, 0.42, 0.03);
        g.add(armL);
        const armR = armL.clone();
        armR.position.x = W / 2 - 0.13;
        g.add(armR);
        const pillow = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.28, 0.18, 2, 0.06), materials.pillowTeal);
        pillow.position.set(-W * 0.26, 0.52, -D / 2 + 0.44);
        pillow.rotation.x = -0.22;
        g.add(pillow);
      }
    } else if (item.kind === 'table') {
      const top = new THREE.Mesh(new RoundedBoxGeometry(W, 0.1, D, 3, 0.03), materials.oakWood);
      top.position.y = 0.54;
      g.add(top);
      for (const sx of [-W * 0.4, W * 0.4]) {
        for (const sz of [-D * 0.38, D * 0.38]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.52, 8), materials.darkWood);
          leg.position.set(sx, 0.26, sz);
          g.add(leg);
        }
      }
      // Cute mug + book on table
      const book = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.05, 0.26, 2, 0.01), materials.bookColors[1]);
      book.position.set(-0.25, 0.615, 0.08);
      book.rotation.y = 0.22;
      g.add(book);
      const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.11, 12), materials.islandTop);
      mug.position.set(0.32, 0.645, -0.12);
      g.add(mug);
    } else if (item.kind === 'island') {
      const body = new THREE.Mesh(new RoundedBoxGeometry(W, 0.72, D, 3, 0.04), materials.islandBody);
      body.position.y = 0.36;
      g.add(body);
      const counter = new THREE.Mesh(new RoundedBoxGeometry(W + 0.08, 0.09, D + 0.08, 3, 0.025), materials.islandTop);
      counter.position.y = 0.75;
      g.add(counter);
    } else if (item.kind === 'chair') {
      const seat = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.07, 0.58, 2, 0.02), materials.chairSeat);
      seat.position.y = 0.44;
      g.add(seat);
      const back = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.40, 0.07, 2, 0.02), materials.chairSeat);
      back.position.set(0, 0.65, -0.25);
      g.add(back);
      for (const sx of [-0.23, 0.23]) {
        for (const sz of [-0.23, 0.23]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.44, 8), materials.darkWood);
          leg.position.set(sx, 0.22, sz);
          g.add(leg);
        }
      }
    } else if (item.kind === 'bookshelf') {
      const frame = new THREE.Mesh(new RoundedBoxGeometry(W, 1.05, D, 2, 0.03), materials.oakWood);
      frame.position.y = 0.525;
      g.add(frame);
      // Colorful mini books along top shelf
      const count = Math.max(3, Math.floor(Math.max(W, D) * 3));
      const alongZ = D > W;
      for (let i = 0; i < count; i++) {
        const b = new THREE.Mesh(
          new THREE.BoxGeometry(alongZ ? W * 0.65 : 0.14, 0.22, alongZ ? 0.14 : D * 0.65),
          materials.bookColors[i % materials.bookColors.length],
        );
        const offset = -0.36 * (alongZ ? D : W) + (i / Math.max(1, count - 1)) * 0.72 * (alongZ ? D : W);
        b.position.set(alongZ ? 0 : offset, 1.15, alongZ ? offset : 0);
        g.add(b);
      }
    } else if (item.kind === 'plant') {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.34, 16), materials.potTerracotta);
      pot.position.y = 0.17;
      g.add(pot);
      const foliage1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 1), materials.leafGreen);
      foliage1.position.set(0, 0.56, 0);
      g.add(foliage1);
      const foliage2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.23, 1), materials.leafBright);
      foliage2.position.set(0.14, 0.76, -0.06);
      g.add(foliage2);
      const foliage3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.21, 1), materials.leafGreen);
      foliage3.position.set(-0.14, 0.70, 0.1);
      g.add(foliage3);
    } else if (item.kind === 'partition') {
      const wall = new THREE.Mesh(
        new RoundedBoxGeometry(item.w - 0.14, 1.15, item.h, 2, 0.03),
        materials.partitionWall,
      );
      wall.position.y = 0.575;
      g.add(wall);
    }

    return g;
  }

  let currentRoomId = null;
  function rebuildRoomProps(room) {
    if (currentRoomId === room.id) return;
    currentRoomId = room.id;

    while (roomPropsGroup.children.length > 0) {
      roomPropsGroup.remove(roomPropsGroup.children[0]);
    }

    // Passable round rug
    if (room.rug) {
      const rugMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(room.rug.radius, room.rug.radius, 0.014, 36),
        new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.92 }),
      );
      const rw = gridToWorld(room.rug.cx - 0.5, room.rug.cy - 0.5);
      rugMesh.position.set(rw.x, 0.008, rw.z);
      roomPropsGroup.add(rugMesh);
    }

    // Furniture
    for (const item of room.furniture) {
      roomPropsGroup.add(buildFurnitureItem(item));
    }

    // Doorway wooden lintel frame for duplex room
    if (room.doorway) {
      const dw = gridToWorld(room.doorway.x, room.doorway.y);
      const frame = new THREE.Group();
      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.16, 0.08), materials.oakWood);
      postL.position.set(dw.x, 0.58, dw.z - 0.48);
      frame.add(postL);
      const postR = postL.clone();
      postR.position.z = dw.z + 0.48;
      frame.add(postR);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 1.06), materials.oakWood);
      lintel.position.set(dw.x, 1.14, dw.z);
      frame.add(lintel);
      roomPropsGroup.add(frame);
    }

    // Position charging dock
    const dPos = gridToWorld(room.dock.x, room.dock.y);
    dockGroup.position.set(dPos.x, 0, dPos.z);
  }

  // =========================================================================
  // Dynamic State Sync & Smooth Interpolation
  // =========================================================================
  const dummy = new THREE.Object3D();
  const colEmpty = new THREE.Color(0x94a3b8);
  const colClean1 = new THREE.Color(0x22c55e);
  const colClean2 = new THREE.Color(0xf59e0b);
  const colClean3 = new THREE.Color(0xef4444);

  let latestSim = null;
  let showLidar = true;
  let showHeatmap = true;
  let isRunning = false;

  let visX = 0;
  let visY = 0;
  let visHeading = 0;
  let bumpFlash = 0;

  // Camera transition state
  let activeView = 'overview';
  let camTransition = null;
  let userDragging = false;
  let needsRender = true;

  controls.addEventListener('start', () => {
    userDragging = true;
    camTransition = null;
    needsRender = true;
    onUserInteract?.();
  });
  controls.addEventListener('end', () => {
    userDragging = false;
    needsRender = true;
  });
  controls.addEventListener('change', () => {
    needsRender = true;
  });

  function updateHeatmapAndDust(sim) {
    const { room, visits } = sim;
    heatmapMesh.visible = showHeatmap;

    let dustIdx = 0;
    for (let gy = 0; gy < room.rows; gy++) {
      for (let gx = 0; gx < room.cols; gx++) {
        const idx = gy * room.cols + gx;
        const w = gridToWorld(gx, gy);
        const isFree = room.cells[idx] === 0;
        const v = visits[idx];

        // Heatmap tile
        if (isFree && showHeatmap) {
          dummy.position.set(w.x, 0.016, w.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          heatmapMesh.setMatrixAt(idx, dummy.matrix);
          if (v === 0) {
            heatmapMesh.setColorAt(idx, colEmpty);
          } else if (v === 1) {
            heatmapMesh.setColorAt(idx, colClean1);
          } else if (v === 2) {
            heatmapMesh.setColorAt(idx, colClean2);
          } else {
            heatmapMesh.setColorAt(idx, colClean3);
          }
        } else {
          dummy.position.set(0, -10, 0);
          dummy.scale.set(0.001, 0.001, 0.001);
          dummy.updateMatrix();
          heatmapMesh.setMatrixAt(idx, dummy.matrix);
        }

        // Dust motes (visible only on uncleaned free cells)
        const showDust = isFree && v === 0;
        for (let d = 0; d < DUST_PER_CELL; d++) {
          const off = dustOffsets[dustIdx];
          if (showDust) {
            dummy.position.set(w.x + off.ox, 0.036, w.z + off.oz);
            dummy.rotation.set(d * 0.8, idx * 0.4, 0);
            dummy.scale.setScalar(off.scale);
          } else {
            dummy.position.set(0, -10, 0);
            dummy.scale.setScalar(0.001);
          }
          dummy.updateMatrix();
          dustMesh.setMatrixAt(dustIdx, dummy.matrix);
          dustIdx++;
        }
      }
    }

    heatmapMesh.instanceMatrix.needsUpdate = true;
    if (heatmapMesh.instanceColor) heatmapMesh.instanceColor.needsUpdate = true;
    dustMesh.instanceMatrix.needsUpdate = true;
  }

  function updateTrail(sim) {
    const pts = sim.trail;
    const count = Math.min(pts.length, MAX_TRAIL_PTS);
    for (let i = 0; i < count; i++) {
      const w = gridToWorld(pts[i].x, pts[i].y);
      trailPositions[i * 3] = w.x;
      trailPositions[i * 3 + 1] = 0.042;
      trailPositions[i * 3 + 2] = w.z;
    }
    trailGeo.attributes.position.needsUpdate = true;
    trailGeo.setDrawRange(0, count);
  }

  function updateLidarVisuals(sim, rx, ry, headingRad) {
    lidarGroup.visible = showLidar;
    if (!showLidar || !sim) return;

    const rays = castLidarRays(sim.room, rx, ry, headingRad, RAY_COUNT, 6.5);
    const originW = gridToWorld(rx, ry);
    const laserY = 0.255;

    for (let i = 0; i < RAY_COUNT; i++) {
      const r1 = rays[i];
      const r2 = rays[(i + 1) % RAY_COUNT];
      const p1x = r1.hitX - HALF_W;
      const p1z = r1.hitY - HALF_H;
      const p2x = r2.hitX - HALF_W;
      const p2z = r2.hitY - HALF_H;

      // Fan triangle
      const fi = i * 9;
      fanPositions[fi] = originW.x;
      fanPositions[fi + 1] = laserY;
      fanPositions[fi + 2] = originW.z;
      fanPositions[fi + 3] = p1x;
      fanPositions[fi + 4] = laserY;
      fanPositions[fi + 5] = p1z;
      fanPositions[fi + 6] = p2x;
      fanPositions[fi + 7] = laserY;
      fanPositions[fi + 8] = p2z;

      // Ray line
      const li = i * 6;
      rayLinePositions[li] = originW.x;
      rayLinePositions[li + 1] = laserY;
      rayLinePositions[li + 2] = originW.z;
      rayLinePositions[li + 3] = p1x;
      rayLinePositions[li + 4] = laserY;
      rayLinePositions[li + 5] = p1z;

      // Hit dot
      if (r1.hitType !== 'none') {
        dummy.position.set(p1x, laserY, p1z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
      } else {
        dummy.position.set(0, -10, 0);
        dummy.scale.setScalar(0.001);
      }
      dummy.updateMatrix();
      hitDotsMesh.setMatrixAt(i, dummy.matrix);
    }

    fanGeo.attributes.position.needsUpdate = true;
    rayLineGeo.attributes.position.needsUpdate = true;
    hitDotsMesh.instanceMatrix.needsUpdate = true;
  }

  function syncState(sim, opts = {}) {
    latestSim = sim;
    if (opts.lidarOn !== undefined) showLidar = Boolean(opts.lidarOn);
    if (opts.heatmapOn !== undefined) showHeatmap = Boolean(opts.heatmapOn);
    if (opts.running !== undefined) isRunning = Boolean(opts.running);

    rebuildRoomProps(sim.room);

    if (opts.snap) {
      visX = sim.x;
      visY = sim.y;
      visHeading = DIRS[sim.dir].angle;
    }
    if (sim.lastBumped) {
      bumpFlash = 1.0;
    }

    // Status LED color
    if (sim.status === 'depleted' || sim.battery < 18) {
      statusRingMat.color.setHex(0xef4444);
      statusRingMat.emissive.setHex(0xef4444);
    } else if (sim.returning) {
      statusRingMat.color.setHex(0xf59e0b);
      statusRingMat.emissive.setHex(0xf59e0b);
    } else if (sim.algorithm === 'smart') {
      statusRingMat.color.setHex(0x06b6d4);
      statusRingMat.emissive.setHex(0x06b6d4);
    } else {
      statusRingMat.color.setHex(0x22c55e);
      statusRingMat.emissive.setHex(0x22c55e);
    }

    updateHeatmapAndDust(sim);
    updateTrail(sim);
    updateLidarVisuals(sim, visX, visY, visHeading);
    needsRender = true;
  }

  function setView(viewName) {
    if (!CAMERA_PRESETS[viewName]) return;
    activeView = viewName;
    if (viewName === 'follow' && latestSim) {
      const rw = gridToWorld(visX, visY);
      camTransition = {
        pos: new THREE.Vector3(rw.x - 2.6, 4.2, rw.z + 4.4),
        target: new THREE.Vector3(rw.x + 0.5, 0.25, rw.z),
        progress: 0,
      };
    } else {
      const preset = CAMERA_PRESETS[viewName];
      camTransition = {
        pos: preset.pos.clone(),
        target: preset.target.clone(),
        progress: 0,
      };
    }
    needsRender = true;
  }

  function setTheme(theme) {
    const isDark = theme === 'dark';
    scene.background = new THREE.Color(isDark ? 0x0f172a : 0xeef4f9);
    floorMat.map = isDark ? darkWoodTex : lightWoodTex;
    floorMat.needsUpdate = true;
    wallMat.color.setHex(isDark ? 0x1e293b : 0xf8fafc);
    baseboardMat.color.setHex(isDark ? 0x334155 : 0xe2e8f0);
    trimMat.color.setHex(isDark ? 0x475569 : 0x94a3b8);
    plinthMat.color.setHex(isDark ? 0x1e293b : 0xcbd5e1);
    materials.partitionWall.color.setHex(isDark ? 0x334155 : 0xf1f5f9);
    hemiLight.intensity = isDark ? 0.8 : 1.05;
    sunLight.intensity = isDark ? 1.15 : 1.35;
    needsRender = true;
  }

  // =========================================================================
  // Render Loop (real deltaTime + SwiftShader throttle + idle pause)
  // =========================================================================
  let rafId = 0;
  let lastTime = performance.now();
  let slowFrameCount = 0;
  let frameBudgetMs = isSoftwareGL ? 75 : 0; // throttle software WebGL so UI stays ultra-snappy
  let accumSinceRender = 0;
  let animClock = 0;

  function tick(now) {
    rafId = requestAnimationFrame(tick);
    if (document.hidden) {
      lastTime = now;
      return;
    }

    const rawDt = now - lastTime;
    lastTime = now;
    const dt = clamp(rawDt / 1000, 0.001, 0.1);

    // Detect software WebGL / slow frames and throttle gracefully
    if (!isSoftwareGL) {
      if (rawDt > 55) {
        slowFrameCount++;
        if (slowFrameCount >= 4) frameBudgetMs = 60;
      } else if (rawDt < 28 && slowFrameCount > 0) {
        slowFrameCount--;
        if (slowFrameCount === 0) frameBudgetMs = 0;
      }
    }

    accumSinceRender += rawDt;
    if (frameBudgetMs > 0 && accumSinceRender < frameBudgetMs) return;
    accumSinceRender = 0;

    animClock += dt;

    // Smooth robot position & heading interpolation
    let robotMoving = false;
    if (latestSim) {
      const dx = latestSim.x - visX;
      const dy = latestSim.y - visY;
      if (Math.abs(dx) > 0.004 || Math.abs(dy) > 0.004) {
        const k = clamp(dt * 12, 0.08, 0.48);
        visX = lerp(visX, latestSim.x, k);
        visY = lerp(visY, latestSim.y, k);
        robotMoving = true;
      } else {
        visX = latestSim.x;
        visY = latestSim.y;
      }

      const targetAngle = DIRS[latestSim.dir].angle;
      const nextAngle = lerpAngle(visHeading, targetAngle, clamp(dt * 14, 0.1, 0.5));
      if (Math.abs(nextAngle - visHeading) > 0.002) {
        visHeading = nextAngle;
        robotMoving = true;
      } else {
        visHeading = targetAngle;
      }

      const rw = gridToWorld(visX, visY);
      robotGroup.position.set(rw.x, 0, rw.z);
      robotGroup.rotation.y = -visHeading;

      if (bumpFlash > 0) {
        bumpFlash = Math.max(0, bumpFlash - dt * 3.5);
        robotGroup.position.y = Math.sin(bumpFlash * Math.PI) * 0.04;
      } else {
        robotGroup.position.y = 0;
      }

      // Spin LIDAR turret & side brushes continuously when running or lidar active
      if (isRunning || showLidar) {
        lidarRotor.rotation.y += dt * (isRunning ? 7.5 : 2.6);
      }
      if (isRunning || robotMoving) {
        leftBrush.rotation.y += dt * 11;
        rightBrush.rotation.y -= dt * 11;
      }

      // Update LIDAR scan when robot moves
      if (showLidar && robotMoving) {
        updateLidarVisuals(latestSim, visX, visY, visHeading);
      }

      // Follow camera tracks robot smoothly
      if (activeView === 'follow' && !userDragging && !camTransition) {
        const desiredTarget = new THREE.Vector3(rw.x + 0.5, 0.25, rw.z);
        const desiredPos = new THREE.Vector3(rw.x - 2.6, 4.2, rw.z + 4.4);
        controls.target.lerp(desiredTarget, clamp(dt * 4.5, 0.05, 0.25));
        camera.position.lerp(desiredPos, clamp(dt * 4.5, 0.05, 0.25));
        needsRender = true;
      }
    }

    // Pulse dock LED gently
    dockLedMat.emissiveIntensity = 1.05 + Math.sin(animClock * 2.8) * 0.35;

    // Smooth camera preset transition
    if (camTransition) {
      camTransition.progress = Math.min(1, camTransition.progress + dt * 2.8);
      const ease = 1 - Math.pow(1 - camTransition.progress, 3);
      camera.position.lerp(camTransition.pos, Math.max(0.12, ease * 0.28));
      controls.target.lerp(camTransition.target, Math.max(0.12, ease * 0.28));
      if (
        camTransition.progress >= 1 ||
        (camera.position.distanceTo(camTransition.pos) < 0.03 &&
          controls.target.distanceTo(camTransition.target) < 0.03)
      ) {
        camera.position.copy(camTransition.pos);
        controls.target.copy(camTransition.target);
        camTransition = null;
      }
      needsRender = true;
    }

    const shouldRender = needsRender || isRunning || robotMoving || userDragging || Boolean(camTransition);
    if (!shouldRender) return;

    // Only call controls.update() when dragging or transitioning so OrbitControls damping doesn't spin idle frames
    if (userDragging || camTransition || activeView === 'follow') {
      controls.update();
    } else {
      camera.lookAt(controls.target);
    }

    renderer.render(scene, camera);
    needsRender = false;
  }

  function handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    needsRender = true;
  }
  window.addEventListener('resize', handleResize);

  rafId = requestAnimationFrame(tick);

  return {
    syncState,
    setView,
    setTheme,
    dispose() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      pmrem?.dispose();
      renderer.dispose();
    },
  };
}
