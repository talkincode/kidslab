import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { computeMetrics, TEMP_MIN, TEMP_MAX } from './model.mjs';

const CHAMBER_RADIUS = 1.92;
const INNER_RADIUS = 1.70;
const FLOOR_Y = 0.34;
const CHAMBER_TOP_Y = 3.64;
const PISTON_MIN_Y = FLOOR_Y + 1.28; // 40% volume
const PISTON_MAX_Y = FLOOR_Y + 3.06; // 100% volume

const GRID_X = 6;
const GRID_Y = 3;
const GRID_Z = 6;
const MOLECULE_COUNT = GRID_X * GRID_Y * GRID_Z; // 108 molecules
const MAX_BOND_SEGMENTS = 360;

// Camera views offset slightly right so the 3D chamber sits cleanly left-of-center,
// clear of the 328px right control panel on 1280x800 viewports.
const CAMERA_VIEWS = {
  overview: { pos: [3.2, 3.65, 8.6], target: [0.85, 1.72, 0] },
  lattice: { pos: [1.45, 1.55, 3.75], target: [0.18, 0.96, 0] },
  piston: { pos: [2.75, 3.35, 7.35], target: [1.15, 1.88, 0] },
  top: { pos: [0.55, 8.4, 2.6], target: [0.55, 1.45, 0] },
};

const THEMES = {
  light: {
    bg: 0xdcebf7,
    fog: 0xdcebf7,
    bench: 0xcbd8e6,
    benchTrim: 0x8ea3ba,
    pillar: 0x94a3b8,
    ambient: 0.85,
    key: 1.35,
    rim: 0.72,
    glassOpacity: 0.14,
  },
  dark: {
    bg: 0x0b1322,
    fog: 0x0b1322,
    bench: 0x1a2639,
    benchTrim: 0x3b4f69,
    pillar: 0x64748b,
    ambient: 0.58,
    key: 1.25,
    rim: 0.92,
    glassOpacity: 0.17,
  },
};

const SUBSTANCE_STYLES = {
  water: {
    coreColor: 0xef4444, // Oxygen red
    satColor: 0xf8fafc,  // Hydrogen white
    bondColor: 0x38bdf8,
    satAngle: (104.5 * Math.PI) / 180,
    satDist: 0.145,
    coreScale: 1.0,
    satScale: 0.64,
  },
  ethanol: {
    coreColor: 0x10b981, // Emerald organic cluster
    satColor: 0xfbbf24,  // Amber hydroxyl/methyl accent
    bondColor: 0x34d399,
    satAngle: (116 * Math.PI) / 180,
    satDist: 0.165,
    coreScale: 1.12,
    satScale: 0.72,
  },
  co2: {
    coreColor: 0x334155, // Graphite carbon center
    satColor: 0x38bdf8,  // Icy cyan linear oxygens
    bondColor: 0x93c5fd,
    satAngle: Math.PI,   // 180° linear O=C=O
    satDist: 0.155,
    coreScale: 0.96,
    satScale: 0.78,
  },
};

function createGaugeFaceTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(cx, cy, 122, 0, Math.PI * 2);
  ctx.fill();

  // Outer warning arc (high pressure > 2.5 atm)
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, 98, -0.35, 0.78);
  ctx.stroke();

  // Safe arc
  ctx.strokeStyle = '#0ea5e9';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, 98, Math.PI * 0.75, Math.PI * 2 - 0.35);
  ctx.stroke();

  // Tick marks (0..4.5 atm across 270 deg)
  for (let i = 0; i <= 18; i++) {
    const frac = i / 18;
    const angle = Math.PI * 0.75 + frac * Math.PI * 1.5;
    const major = i % 2 === 0;
    const r0 = major ? 76 : 85;
    const r1 = 104;
    ctx.strokeStyle = i >= 11 ? '#dc2626' : '#1e293b';
    ctx.lineWidth = major ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0);
    ctx.lineTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
    ctx.stroke();
  }

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ATM', cx, cy + 56);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMoleculeDiscoScene(canvas, { onUserInteract } = {}) {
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

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = false; // Software WebGL friendly

  const scene = new THREE.Scene();
  const initialTheme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  scene.background = new THREE.Color(THEMES[initialTheme].bg);
  scene.fog = new THREE.FogExp2(THEMES[initialTheme].fog, 0.024);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 80);
  camera.position.set(...CAMERA_VIEWS.overview.pos);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.target.set(...CAMERA_VIEWS.overview.target);
  controls.minDistance = 2.8;
  controls.maxDistance = 15.0;
  controls.maxPolarAngle = Math.PI * 0.49;

  controls.addEventListener('start', () => {
    camTransition = null;
    if (typeof onUserInteract === 'function') onUserInteract();
  });

  // =========================================================
  // Lighting
  // =========================================================
  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x334155, THEMES[initialTheme].ambient);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff7ed, THEMES[initialTheme].key);
  keyLight.position.set(5.5, 9.5, 6.5);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x7dd3fc, THEMES[initialTheme].rim);
  rimLight.position.set(-6.0, 5.0, -5.5);
  scene.add(rimLight);

  // Dynamic point light inside chamber synced to thermal plate color
  const thermalLight = new THREE.PointLight(0x38bdf8, 1.4, 7.5, 1.5);
  thermalLight.position.set(0, FLOOR_Y + 0.35, 0);
  scene.add(thermalLight);

  // =========================================================
  // Shared Materials
  // =========================================================
  const benchMat = new THREE.MeshStandardMaterial({
    color: THEMES[initialTheme].bench,
    roughness: 0.55,
    metalness: 0.12,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: THEMES[initialTheme].benchTrim,
    roughness: 0.38,
    metalness: 0.55,
  });
  const brushedMetalMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.28,
    metalness: 0.82,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.36,
    metalness: 0.72,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.14,
    metalness: 0.94,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd99b38,
    roughness: 0.28,
    metalness: 0.86,
  });
  const pillarMat = new THREE.MeshStandardMaterial({
    color: THEMES[initialTheme].pillar,
    roughness: 0.34,
    metalness: 0.74,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: THEMES[initialTheme].glassOpacity,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // =========================================================
  // 1. Lab Bench & Pedestal Base
  // =========================================================
  const bench = new THREE.Mesh(new RoundedBoxGeometry(9.2, 0.36, 5.8, 4, 0.08), benchMat);
  bench.position.set(0, -0.18, 0);
  scene.add(bench);

  const benchTrim = new THREE.Mesh(new RoundedBoxGeometry(9.32, 0.09, 5.92, 3, 0.03), trimMat);
  benchTrim.position.set(0, -0.34, 0);
  scene.add(benchTrim);

  // Circular chamber pedestal
  const baseHousing = new THREE.Mesh(new THREE.CylinderGeometry(2.36, 2.52, 0.34, 48), darkMetalMat);
  baseHousing.position.set(0, 0.17, 0);
  scene.add(baseHousing);

  const bottomCollar = new THREE.Mesh(new THREE.TorusGeometry(CHAMBER_RADIUS + 0.06, 0.085, 16, 48), brushedMetalMat);
  bottomCollar.rotation.x = Math.PI / 2;
  bottomCollar.position.set(0, FLOOR_Y, 0);
  scene.add(bottomCollar);

  // =========================================================
  // 2. Bottom Thermoelectric Heating / Cooling Plate
  // =========================================================
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.65,
    roughness: 0.32,
    metalness: 0.55,
  });
  const thermalPlate = new THREE.Mesh(new THREE.CylinderGeometry(CHAMBER_RADIUS - 0.06, CHAMBER_RADIUS - 0.06, 0.08, 40), plateMat);
  thermalPlate.position.set(0, FLOOR_Y - 0.02, 0);
  scene.add(thermalPlate);

  const coilMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.15,
    roughness: 0.25,
    metalness: 0.4,
  });
  const coilRadii = [0.55, 1.05, 1.52];
  for (const r of coilRadii) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(r, 0.036, 12, 40), coilMat);
    coil.rotation.x = Math.PI / 2;
    coil.position.set(0, FLOOR_Y + 0.025, 0);
    scene.add(coil);
  }

  // =========================================================
  // 3. Glass Thermal Chamber + 4 Corner Structural Pillars
  // =========================================================
  const chamberHeight = CHAMBER_TOP_Y - FLOOR_Y;
  const glassCylinder = new THREE.Mesh(
    new THREE.CylinderGeometry(CHAMBER_RADIUS, CHAMBER_RADIUS, chamberHeight, 44, 1, true),
    glassMat,
  );
  glassCylinder.position.set(0, FLOOR_Y + chamberHeight / 2, 0);
  scene.add(glassCylinder);

  // Subtle horizontal volume graduation rings on glass
  const gradMat = new THREE.MeshBasicMaterial({
    color: 0x94a3b8,
    transparent: true,
    opacity: 0.28,
  });
  for (const frac of [0.4, 0.6, 0.8, 1.0]) {
    const y = FLOOR_Y + 1.28 + ((frac - 0.4) / 0.6) * (PISTON_MAX_Y - PISTON_MIN_Y);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(CHAMBER_RADIUS + 0.015, 0.009, 8, 44), gradMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    scene.add(ring);
  }

  // Top collar + 4 structural support struts
  const topCollar = new THREE.Mesh(new THREE.TorusGeometry(CHAMBER_RADIUS + 0.07, 0.09, 16, 48), brushedMetalMat);
  topCollar.rotation.x = Math.PI / 2;
  topCollar.position.set(0, CHAMBER_TOP_Y, 0);
  scene.add(topCollar);

  for (let i = 0; i < 4; i++) {
    const angle = Math.PI / 4 + (i * Math.PI) / 2;
    const px = Math.cos(angle) * (CHAMBER_RADIUS + 0.14);
    const pz = Math.sin(angle) * (CHAMBER_RADIUS + 0.14);
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, chamberHeight + 0.52, 16), pillarMat);
    strut.position.set(px, FLOOR_Y + chamberHeight / 2 + 0.18, pz);
    scene.add(strut);

    const nutTop = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 6), brassMat);
    nutTop.position.set(px, CHAMBER_TOP_Y + 0.42, pz);
    scene.add(nutTop);
  }

  // Top hydraulic gantry bridge
  const gantryBridge = new THREE.Mesh(new RoundedBoxGeometry(4.5, 0.22, 0.56, 3, 0.05), darkMetalMat);
  gantryBridge.position.set(0, CHAMBER_TOP_Y + 0.52, 0);
  scene.add(gantryBridge);

  const actuatorHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.58, 28), brushedMetalMat);
  actuatorHousing.position.set(0, CHAMBER_TOP_Y + 0.86, 0);
  scene.add(actuatorHousing);

  // =========================================================
  // 4. Movable Hydraulic Pressure Piston
  // =========================================================
  const pistonGroup = new THREE.Group();
  pistonGroup.position.set(0, PISTON_MAX_Y, 0);
  scene.add(pistonGroup);

  const pistonHead = new THREE.Mesh(new THREE.CylinderGeometry(CHAMBER_RADIUS - 0.06, CHAMBER_RADIUS - 0.06, 0.22, 40), brushedMetalMat);
  pistonHead.position.y = 0.11;
  pistonGroup.add(pistonHead);

  // Black rubber sealing O-ring
  const sealRing = new THREE.Mesh(new THREE.TorusGeometry(CHAMBER_RADIUS - 0.05, 0.042, 12, 44), darkMetalMat);
  sealRing.rotation.x = Math.PI / 2;
  sealRing.position.y = 0.08;
  pistonGroup.add(sealRing);

  // Glowing pressure-impact pulse ring under piston
  const impactRingMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.0,
  });
  const impactRing = new THREE.Mesh(new THREE.TorusGeometry(CHAMBER_RADIUS - 0.14, 0.032, 10, 40), impactRingMat);
  impactRing.rotation.x = Math.PI / 2;
  impactRing.position.y = -0.01;
  pistonGroup.add(impactRing);

  // Vertical chrome hydraulic rod extending up into actuator
  const pistonRod = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 3.6, 20), chromeMat);
  pistonRod.position.y = 1.98;
  pistonGroup.add(pistonRod);

  // =========================================================
  // 5. Left 3D Liquid-Column Thermometer
  // =========================================================
  const thermoGroup = new THREE.Group();
  thermoGroup.position.set(-2.92, 0, 0.15);
  scene.add(thermoGroup);

  const thermoStand = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.14, 24), darkMetalMat);
  thermoStand.position.y = 0.07;
  thermoGroup.add(thermoStand);

  const thermoBack = new THREE.Mesh(new RoundedBoxGeometry(0.46, 3.15, 0.08, 3, 0.03), brushedMetalMat);
  thermoBack.position.set(0, 1.82, -0.1);
  thermoGroup.add(thermoBack);

  // Scale ticks on thermometer backing
  const tickMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
  for (let i = 0; i <= 10; i++) {
    const major = i % 2 === 0;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(major ? 0.18 : 0.11, 0.022, 0.02), tickMat);
    tick.position.set(0.11, 0.56 + i * 0.25, -0.05);
    thermoGroup.add(tick);
  }

  const thermoTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 2.86, 18),
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.34,
      roughness: 0.08,
      depthWrite: false,
    }),
  );
  thermoTube.position.set(-0.04, 1.88, 0);
  thermoGroup.add(thermoTube);

  const thermoLiquidMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
    roughness: 0.22,
  });
  const thermoBulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 22, 18), thermoLiquidMat);
  thermoBulb.position.set(-0.04, 0.42, 0);
  thermoGroup.add(thermoBulb);

  const thermoColumn = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 1.0, 14), thermoLiquidMat);
  thermoColumn.position.set(-0.04, 0.96, 0);
  thermoGroup.add(thermoColumn);

  // =========================================================
  // 6. Right 3D Analog Pressure Gauge
  // =========================================================
  const gaugeGroup = new THREE.Group();
  gaugeGroup.position.set(2.88, 2.22, 0.18);
  scene.add(gaugeGroup);

  // Pipe connecting chamber collar to gauge
  const manifoldPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.15, 16), brassMat);
  manifoldPipe.rotation.z = Math.PI / 2;
  manifoldPipe.position.set(-0.56, 0, -0.06);
  gaugeGroup.add(manifoldPipe);

  const gaugeStand = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 2.22, 16), darkMetalMat);
  gaugeStand.position.set(0, -1.11, -0.06);
  gaugeGroup.add(gaugeStand);

  const gaugeFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.14, 24), darkMetalMat);
  gaugeFoot.position.set(0, -2.15, -0.06);
  gaugeGroup.add(gaugeFoot);

  const gaugeBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.22, 32), brassMat);
  gaugeBezel.rotation.x = Math.PI / 2;
  gaugeGroup.add(gaugeBezel);

  const gaugeFaceTex = createGaugeFaceTexture();
  const gaugeFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.55, 32),
    new THREE.MeshBasicMaterial({ map: gaugeFaceTex }),
  );
  gaugeFace.position.z = 0.115;
  gaugeGroup.add(gaugeFace);

  const needlePivot = new THREE.Group();
  needlePivot.position.set(0, 0, 0.13);
  gaugeGroup.add(needlePivot);

  const needleMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.036, 0.44, 0.02),
    new THREE.MeshBasicMaterial({ color: 0xdc2626 }),
  );
  needleMesh.position.y = 0.16;
  needlePivot.add(needleMesh);

  const needleCap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 16), darkMetalMat);
  needleCap.rotation.x = Math.PI / 2;
  needlePivot.add(needleCap);

  // =========================================================
  // 7. 108 3D Multi-Atom Molecules (InstancedMesh) + Lattice Bonds
  // =========================================================
  const coreGeo = new THREE.SphereGeometry(0.11, 16, 14);
  const coreMat = new THREE.MeshStandardMaterial({
    color: SUBSTANCE_STYLES.water.coreColor,
    roughness: 0.26,
    metalness: 0.18,
  });
  const coreMesh = new THREE.InstancedMesh(coreGeo, coreMat, MOLECULE_COUNT);
  scene.add(coreMesh);

  const satGeo = new THREE.SphereGeometry(0.072, 12, 10);
  const satMat = new THREE.MeshStandardMaterial({
    color: SUBSTANCE_STYLES.water.satColor,
    roughness: 0.3,
    metalness: 0.1,
  });
  const satMesh = new THREE.InstancedMesh(satGeo, satMat, MOLECULE_COUNT * 2);
  scene.add(satMesh);

  // Pre-allocated bond/lattice line segments
  const bondPositions = new Float32Array(MAX_BOND_SEGMENTS * 6);
  const bondGeo = new THREE.BufferGeometry();
  bondGeo.setAttribute('position', new THREE.BufferAttribute(bondPositions, 3));
  bondGeo.setDrawRange(0, 0);
  const bondMat = new THREE.LineBasicMaterial({
    color: SUBSTANCE_STYLES.water.bondColor,
    transparent: true,
    opacity: 0.55,
  });
  const bondLines = new THREE.LineSegments(bondGeo, bondMat);
  scene.add(bondLines);

  // Initialize 108 molecules on a 6x3x6 crystal lattice inside lower chamber
  const molecules = [];
  const latticeNeighbors = [];
  const spacingX = 0.44;
  const spacingY = 0.42;
  const spacingZ = 0.44;

  let idx = 0;
  for (let iy = 0; iy < GRID_Y; iy++) {
    for (let iz = 0; iz < GRID_Z; iz++) {
      for (let ix = 0; ix < GRID_X; ix++) {
        const lx = (ix - (GRID_X - 1) / 2) * spacingX;
        const ly = FLOOR_Y + 0.26 + iy * spacingY;
        const lz = (iz - (GRID_Z - 1) / 2) * spacingZ;
        // Deterministic pseudo-random initial velocity & phase
        const seed = (idx + 1) * 1.6180339;
        const theta = (seed * 7.3) % (Math.PI * 2);
        const phi = ((seed * 3.7) % 1) * Math.PI;
        molecules.push({
          idx,
          lx,
          ly,
          lz,
          x: lx,
          y: ly,
          z: lz,
          vx: Math.sin(phi) * Math.cos(theta),
          vy: Math.cos(phi) * 0.8 + 0.35,
          vz: Math.sin(phi) * Math.sin(theta),
          rx: (seed * 2.1) % (Math.PI * 2),
          ry: (seed * 3.3) % (Math.PI * 2),
          rz: (seed * 1.7) % (Math.PI * 2),
          phaseOffset: (seed * 5.9) % (Math.PI * 2),
          detachThreshold: ((idx * 37) % MOLECULE_COUNT) / MOLECULE_COUNT,
        });
        // Connect +x, +y, +z nearest lattice neighbors
        if (ix + 1 < GRID_X) latticeNeighbors.push([idx, idx + 1]);
        if (iz + 1 < GRID_Z) latticeNeighbors.push([idx, idx + GRID_X]);
        if (iy + 1 < GRID_Y) latticeNeighbors.push([idx, idx + GRID_X * GRID_Z]);
        idx++;
      }
    }
  }

  // =========================================================
  // State & Animation Loop (with adaptive software WebGL throttling)
  // =========================================================
  let currentState = {
    substance: 'water',
    temperatureC: -30,
    volumePct: 100,
    slowMotion: false,
  };
  let currentMetrics = computeMetrics(currentState);
  let pistonY = PISTON_MAX_Y;
  let simTime = 0;
  let impactPulse = 0;
  let camTransition = null;

  // Reusable scratch objects (zero per-frame allocations)
  const dummy = new THREE.Object3D();
  const satVecA = new THREE.Vector3();
  const satVecB = new THREE.Vector3();
  const euler = new THREE.Euler();
  const quat = new THREE.Quaternion();
  const colorCold = new THREE.Color(0x38bdf8);
  const colorMid = new THREE.Color(0x64748b);
  const colorHot = new THREE.Color(0xff4d1a);
  const scratchColor = new THREE.Color();

  function applySubstanceStyle(substanceId) {
    const st = SUBSTANCE_STYLES[substanceId] || SUBSTANCE_STYLES.water;
    coreMat.color.setHex(st.coreColor);
    satMat.color.setHex(st.satColor);
    bondMat.color.setHex(st.bondColor);
  }

  function setState(nextState) {
    const prevSub = currentState.substance;
    currentState = { ...nextState };
    currentMetrics = computeMetrics(currentState);
    if (prevSub !== currentState.substance) {
      applySubstanceStyle(currentState.substance);
    }
  }

  function setTheme(theme) {
    const t = THEMES[theme === 'dark' ? 'dark' : 'light'];
    scene.background.setHex(t.bg);
    scene.fog.color.setHex(t.fog);
    benchMat.color.setHex(t.bench);
    trimMat.color.setHex(t.benchTrim);
    pillarMat.color.setHex(t.pillar);
    glassMat.opacity = t.glassOpacity;
    hemiLight.intensity = t.ambient;
    keyLight.intensity = t.key;
    rimLight.intensity = t.rim;
  }

  function setView(viewName) {
    const v = CAMERA_VIEWS[viewName] || CAMERA_VIEWS.overview;
    camTransition = {
      startPos: camera.position.clone(),
      endPos: new THREE.Vector3(...v.pos),
      startTarget: controls.target.clone(),
      endTarget: new THREE.Vector3(...v.target),
      progress: 0,
    };
  }

  function updateVisuals(dt) {
    const slowFactor = currentState.slowMotion ? 0.28 : 1.0;
    const stepDt = dt * slowFactor;
    simTime += stepDt;

    const m = currentMetrics;
    const st = SUBSTANCE_STYLES[currentState.substance] || SUBSTANCE_STYLES.water;

    // 1. Smoothly move piston to target height
    const volFrac = (currentState.volumePct - 40) / 60; // 0..1
    const targetPistonY = PISTON_MIN_Y + volFrac * (PISTON_MAX_Y - PISTON_MIN_Y);
    pistonY += (targetPistonY - pistonY) * Math.min(1, dt * 6.5);
    pistonGroup.position.y = pistonY;

    // 2. Thermal plate & thermometer color + height
    const tempFrac = (currentState.temperatureC - TEMP_MIN) / (TEMP_MAX - TEMP_MIN);
    if (tempFrac < 0.5) {
      scratchColor.copy(colorCold).lerp(colorMid, tempFrac * 2);
    } else {
      scratchColor.copy(colorMid).lerp(colorHot, (tempFrac - 0.5) * 2);
    }
    plateMat.emissive.copy(scratchColor);
    coilMat.emissive.copy(scratchColor);
    thermalLight.color.copy(scratchColor);

    const glowStrength = Math.abs(tempFrac - 0.52) * 2.1 + 0.25;
    plateMat.emissiveIntensity = 0.35 + glowStrength * 0.45;
    coilMat.emissiveIntensity = 0.55 + glowStrength * 0.95;
    thermalLight.intensity = 0.7 + glowStrength * 1.1;

    // Thermometer liquid column
    const colH = 0.22 + tempFrac * 2.48;
    thermoColumn.scale.set(1, colH, 1);
    thermoColumn.position.y = 0.48 + colH / 2;
    thermoLiquidMat.color.copy(scratchColor);
    thermoLiquidMat.emissive.copy(scratchColor);

    // 3. Pressure gauge needle (0..4.5 atm maps across 270 deg)
    const pFrac = Math.min(1, m.pressureAtm / 4.5);
    // Needle starts pointing bottom-left (+2.35 rad) and sweeps clockwise to bottom-right (-2.35 rad)
    const targetNeedleZ = Math.PI * 0.75 - pFrac * Math.PI * 1.5;
    needlePivot.rotation.z += (targetNeedleZ - needlePivot.rotation.z) * Math.min(1, dt * 6.0);

    // 4. Update 108 molecules according to phase & kinetic energy
    const speedNorm = m.speedIndex / 100; // 0.08..1.0
    const vibAmp = 0.015 + (m.kineticIndex / 100) * 0.085;
    const vibFreq = 6.0 + speedNorm * 16.0;
    const gasSpeed = 0.9 + speedNorm * 4.4;
    const liquidSpeed = 0.32 + speedNorm * 1.35;
    const ceilingY = pistonY - 0.16;
    const floorLimitY = FLOOR_Y + 0.2;
    const liquidPoolTop = Math.min(ceilingY - 0.06, FLOOR_Y + 1.38);

    const isSolid = m.phase === 'solid';
    const isMelting = m.phase === 'melting';
    const isLiquid = m.phase === 'liquid';
    const isBoiling = m.phase === 'boiling';
    const isSublimating = m.phase === 'sublimating';
    const isGas = m.phase === 'gas';

    let wallHits = 0;

    for (let i = 0; i < MOLECULE_COUNT; i++) {
      const mol = molecules[i];

      // Decide per-molecule regime for smooth coexistence states
      let mode = 'solid';
      if (isGas) {
        mode = 'gas';
      } else if (isLiquid) {
        mode = 'liquid';
      } else if (isMelting) {
        mode = mol.detachThreshold < m.phaseProgress * 2 ? 'liquid' : 'solid';
      } else if (isBoiling) {
        const gasFrac = (m.phaseProgress - 0.5) * 2;
        mode = mol.detachThreshold < gasFrac ? 'gas' : 'liquid';
      } else if (isSublimating) {
        mode = mol.detachThreshold < m.phaseProgress ? 'gas' : 'solid';
      }

      if (mode === 'solid') {
        const t = simTime * vibFreq + mol.phaseOffset;
        const tx = mol.lx + Math.sin(t * 1.13) * vibAmp;
        const ty = Math.min(ceilingY, mol.ly + Math.cos(t * 1.37) * vibAmp);
        const tz = mol.lz + Math.sin(t * 0.91 + 1.2) * vibAmp;
        mol.x += (tx - mol.x) * Math.min(1, dt * 8.5);
        mol.y += (ty - mol.y) * Math.min(1, dt * 8.5);
        mol.z += (tz - mol.z) * Math.min(1, dt * 8.5);
        mol.rx += stepDt * 0.25 * speedNorm;
        mol.ry += stepDt * 0.18 * speedNorm;
      } else if (mode === 'liquid') {
        // Gentle swirling & gliding inside lower pool
        const swirl = simTime * (0.9 + speedNorm * 1.8) + mol.phaseOffset;
        mol.vx += (Math.sin(swirl * 1.3) * 0.9 - mol.vx * 0.45) * stepDt;
        mol.vz += (Math.cos(swirl * 1.1) * 0.9 - mol.vz * 0.45) * stepDt;
        // Soft gravity keeping liquid near bottom
        mol.vy += (-1.2 + Math.sin(swirl * 1.7) * 1.4 - mol.vy * 0.6) * stepDt;

        mol.x += mol.vx * liquidSpeed * stepDt;
        mol.y += mol.vy * liquidSpeed * stepDt;
        mol.z += mol.vz * liquidSpeed * stepDt;

        // Keep inside cylindrical pool
        const r = Math.hypot(mol.x, mol.z);
        const poolR = INNER_RADIUS - 0.14;
        if (r > poolR) {
          const nx = mol.x / r;
          const nz = mol.z / r;
          mol.x = nx * poolR;
          mol.z = nz * poolR;
          const dot = mol.vx * nx + mol.vz * nz;
          mol.vx -= 1.8 * dot * nx;
          mol.vz -= 1.8 * dot * nz;
        }
        if (mol.y < floorLimitY) {
          mol.y = floorLimitY;
          mol.vy = Math.abs(mol.vy) * 0.75 + 0.15;
        } else if (mol.y > liquidPoolTop) {
          mol.y = liquidPoolTop;
          mol.vy = -Math.abs(mol.vy) * 0.75 - 0.1;
        }

        mol.rx += stepDt * (1.1 + speedNorm * 2.4);
        mol.ry += stepDt * (0.9 + speedNorm * 1.9);
        mol.rz += stepDt * (0.7 + speedNorm * 1.5);
      } else {
        // Gas: ballistic 3D motion filling the entire volume below piston
        const vLen = Math.hypot(mol.vx, mol.vy, mol.vz) || 1;
        const ux = mol.vx / vLen;
        const uy = mol.vy / vLen;
        const uz = mol.vz / vLen;

        mol.x += ux * gasSpeed * stepDt;
        mol.y += uy * gasSpeed * stepDt;
        mol.z += uz * gasSpeed * stepDt;

        // Cylindrical wall reflection
        const r = Math.hypot(mol.x, mol.z);
        if (r > INNER_RADIUS) {
          const nx = mol.x / r;
          const nz = mol.z / r;
          mol.x = nx * INNER_RADIUS;
          mol.z = nz * INNER_RADIUS;
          const dot = mol.vx * nx + mol.vz * nz;
          mol.vx -= 2 * dot * nx;
          mol.vz -= 2 * dot * nz;
          wallHits++;
        }

        // Floor & moving piston ceiling elastic reflection
        if (mol.y < floorLimitY) {
          mol.y = floorLimitY;
          mol.vy = Math.abs(mol.vy);
          wallHits++;
        } else if (mol.y > ceilingY) {
          mol.y = ceilingY;
          mol.vy = -Math.abs(mol.vy);
          wallHits += 2;
        }

        mol.rx += stepDt * (2.6 + speedNorm * 5.2);
        mol.ry += stepDt * (2.2 + speedNorm * 4.5);
        mol.rz += stepDt * (1.8 + speedNorm * 3.8);
      }

      // Write core instance matrix
      euler.set(mol.rx, mol.ry, mol.rz);
      quat.setFromEuler(euler);
      dummy.position.set(mol.x, mol.y, mol.z);
      dummy.quaternion.copy(quat);
      dummy.scale.setScalar(st.coreScale);
      dummy.updateMatrix();
      coreMesh.setMatrixAt(i, dummy.matrix);

      // Write 2 satellite atom instance matrices (H2O bent, CO2 linear, Ethanol cluster)
      const halfA = st.satAngle * 0.5;
      satVecA.set(Math.sin(halfA) * st.satDist, Math.cos(halfA) * st.satDist, 0).applyQuaternion(quat);
      satVecB.set(-Math.sin(halfA) * st.satDist, Math.cos(halfA) * st.satDist, 0).applyQuaternion(quat);

      dummy.position.set(mol.x + satVecA.x, mol.y + satVecA.y, mol.z + satVecA.z);
      dummy.scale.setScalar(st.satScale);
      dummy.updateMatrix();
      satMesh.setMatrixAt(i * 2, dummy.matrix);

      dummy.position.set(mol.x + satVecB.x, mol.y + satVecB.y, mol.z + satVecB.z);
      dummy.updateMatrix();
      satMesh.setMatrixAt(i * 2 + 1, dummy.matrix);
    }

    coreMesh.instanceMatrix.needsUpdate = true;
    satMesh.instanceMatrix.needsUpdate = true;

    // 5. Update intermolecular lattice/bond lines
    let segCount = 0;
    if (isSolid || isMelting || isSublimating || isLiquid) {
      const maxDistSq = isSolid ? 0.36 : isLiquid ? 0.28 : 0.34;
      bondMat.opacity = isSolid ? 0.58 : isMelting || isSublimating ? 0.38 : 0.22;
      for (let k = 0; k < latticeNeighbors.length && segCount < MAX_BOND_SEGMENTS; k++) {
        const [aIdx, bIdx] = latticeNeighbors[k];
        const a = molecules[aIdx];
        const b = molecules[bIdx];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dz = a.z - b.z;
        if (dx * dx + dy * dy + dz * dz <= maxDistSq) {
          const base = segCount * 6;
          bondPositions[base] = a.x;
          bondPositions[base + 1] = a.y;
          bondPositions[base + 2] = a.z;
          bondPositions[base + 3] = b.x;
          bondPositions[base + 4] = b.y;
          bondPositions[base + 5] = b.z;
          segCount++;
        }
      }
      bondGeo.attributes.position.needsUpdate = true;
    }
    bondGeo.setDrawRange(0, segCount * 2);

    // 6. Piston pressure-impact glow ring
    if (wallHits > 0 && (isGas || isBoiling || isSublimating)) {
      impactPulse = Math.min(1, impactPulse + wallHits * 0.06);
    }
    impactPulse = Math.max(0, impactPulse - dt * 2.2);
    const pressureGlow = isGas ? Math.min(0.85, (m.pressureAtm / 3.2) * 0.55 + impactPulse * 0.35) : impactPulse * 0.3;
    impactRingMat.opacity = pressureGlow;
    impactRingMat.color.setHex(m.pressureAtm > 2.2 ? 0xef4444 : 0xf59e0b);

    // 7. Smooth camera preset transition
    if (camTransition) {
      camTransition.progress = Math.min(1, camTransition.progress + dt * 2.1);
      const t = 1 - Math.pow(1 - camTransition.progress, 3);
      camera.position.lerpVectors(camTransition.startPos, camTransition.endPos, t);
      controls.target.lerpVectors(camTransition.startTarget, camTransition.endTarget, t);
      if (camTransition.progress >= 1) camTransition = null;
    }

    controls.update();
  }

  // Adaptive frame loop (throttles cleanly on software WebGL)
  let rafId = 0;
  let lastTs = 0;
  let slowFrameAvg = 16;
  let disposed = false;

  function renderFrame(ts) {
    if (disposed) return;
    rafId = requestAnimationFrame(renderFrame);
    if (document.hidden) return;

    const minInterval = slowFrameAvg > 42 ? 52 : 0; // ~19 fps under heavy SwiftShader
    if (lastTs && ts - lastTs < minInterval) return;

    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;

    const t0 = performance.now();
    updateVisuals(dt);
    renderer.render(scene, camera);
    const frameCost = performance.now() - t0;
    slowFrameAvg = slowFrameAvg * 0.85 + frameCost * 0.15;
  }

  function handleResize() {
    if (disposed) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  }

  window.addEventListener('resize', handleResize);
  applySubstanceStyle(currentState.substance);
  updateVisuals(0.016);
  renderer.render(scene, camera);
  rafId = requestAnimationFrame(renderFrame);

  return {
    setState,
    setTheme,
    setView,
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      pmrem.dispose();
      envTex.dispose();
      gaugeFaceTex.dispose();
      renderer.dispose();
    },
  };
}
