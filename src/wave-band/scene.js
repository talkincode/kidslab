import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { computeMetrics, evaluateWave } from './model.mjs';

const TUNNEL_START_X = -2.15;
const TUNNEL_END_X = 3.35;
const TUNNEL_LEN = TUNNEL_END_X - TUNNEL_START_X;
const TUNNEL_Y = 0.92;
const SCOPE_Y = 2.18;
const SOURCE_X = -3.85;
const MIC_X = 4.25;

const CAMERA_VIEWS = {
  overview: { pos: [1.65, 3.65, 10.65], target: [1.35, 1.05, 0] },
  wave: { pos: [0.55, 1.55, 5.05], target: [0.55, 0.92, 0] },
  scope: { pos: [0.6, 2.28, 5.55], target: [0.6, 2.08, 0] },
  source: { pos: [-2.15, 1.88, 4.35], target: [-3.85, 0.98, 0] },
};

const THEMES = {
  light: {
    bg: 0xd9e8f6,
    fog: 0xd9e8f6,
    bench: 0x6b4a33,
    benchTrim: 0xb9c6d4,
    rail: 0x7c93ab,
    ambient: 0.75,
    key: 1.35,
    rim: 0.65,
    scopeBack: 0x102033,
  },
  dark: {
    bg: 0x0c1524,
    fog: 0x0c1524,
    bench: 0x3b281c,
    benchTrim: 0x5c6f85,
    rail: 0x4b6582,
    ambient: 0.55,
    key: 1.25,
    rim: 0.85,
    scopeBack: 0x091322,
  },
};

export function createWaveBandScene(canvas, { onUserInteract } = {}) {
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
  scene.fog = new THREE.FogExp2(THEMES[initialTheme].fog, 0.022);

  // Studio environment reflections
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 80);
  camera.position.set(...CAMERA_VIEWS.overview.pos);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.target.set(...CAMERA_VIEWS.overview.target);
  controls.minDistance = 3.0;
  controls.maxDistance = 16.0;
  controls.maxPolarAngle = Math.PI * 0.49;

  // Detect user camera interaction to hand off from guided demo
  let userDragging = false;
  controls.addEventListener('start', () => {
    userDragging = true;
    if (onUserInteract) onUserInteract();
  });
  controls.addEventListener('end', () => {
    userDragging = false;
  });

  // Lighting
  const hemiLight = new THREE.HemisphereLight(0xf2f8ff, 0x3b302a, THEMES[initialTheme].ambient);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff5e4, THEMES[initialTheme].key);
  keyLight.position.set(5, 9, 7);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x60a5fa, THEMES[initialTheme].rim);
  rimLight.position.set(-7, 5, -5);
  scene.add(rimLight);

  // =========================================================
  // 1. Acoustic Lab Bench
  // =========================================================
  const benchGroup = new THREE.Group();
  scene.add(benchGroup);

  const benchMat = new THREE.MeshStandardMaterial({
    color: THEMES[initialTheme].bench,
    roughness: 0.52,
    metalness: 0.08,
  });
  const benchTop = new THREE.Mesh(new RoundedBoxGeometry(11.6, 0.42, 4.4, 4, 0.08), benchMat);
  benchTop.position.set(0.15, -0.21, 0);
  benchGroup.add(benchTop);

  const trimMat = new THREE.MeshStandardMaterial({
    color: THEMES[initialTheme].benchTrim,
    roughness: 0.3,
    metalness: 0.72,
  });
  for (const zSign of [-1, 1]) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(11.65, 0.08, 0.07), trimMat);
    trim.position.set(0.15, -0.02, zSign * 2.18);
    benchGroup.add(trim);
  }

  // Engraved distance ruler along tunnel floor
  const rulerMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.35, metalness: 0.75 });
  const rulerBar = new THREE.Mesh(new THREE.BoxGeometry(TUNNEL_LEN, 0.015, 0.08), rulerMat);
  rulerBar.position.set((TUNNEL_START_X + TUNNEL_END_X) / 2, 0.01, 0.92);
  benchGroup.add(rulerBar);
  for (let i = 0; i <= 10; i++) {
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.018, i % 5 === 0 ? 0.22 : 0.13), rulerMat);
    tick.position.set(TUNNEL_START_X + (i / 10) * TUNNEL_LEN, 0.012, 0.92);
    benchGroup.add(tick);
  }

  // =========================================================
  // 2. Left Sound Source Pedestal & 3 Switchable Instruments
  // =========================================================
  const sourceBaseGroup = new THREE.Group();
  sourceBaseGroup.position.set(SOURCE_X, 0, 0);
  scene.add(sourceBaseGroup);

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a44a, roughness: 0.28, metalness: 0.82 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.92 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.65 });
  const oakMat = new THREE.MeshStandardMaterial({ color: 0xb67b43, roughness: 0.56, metalness: 0.05 });

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.28, 0.14, 36), darkMetalMat);
  pedestal.position.y = 0.07;
  sourceBaseGroup.add(pedestal);

  const pedestalRing = new THREE.Mesh(new THREE.TorusGeometry(1.19, 0.032, 12, 48), brassMat);
  pedestalRing.rotation.x = Math.PI / 2;
  pedestalRing.position.y = 0.14;
  sourceBaseGroup.add(pedestalRing);

  const pulseRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.55,
  });
  const pulseRing = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.06, 40), pulseRingMat);
  pulseRing.rotation.x = -Math.PI / 2;
  pulseRing.position.y = 0.15;
  sourceBaseGroup.add(pulseRing);

  // --- Instrument A: Tuning Fork on Helmholtz Resonator Box ---
  const forkGroup = new THREE.Group();
  forkGroup.position.y = 0.14;
  sourceBaseGroup.add(forkGroup);

  const resBox = new THREE.Mesh(new RoundedBoxGeometry(1.22, 0.54, 0.78, 3, 0.04), oakMat);
  resBox.position.y = 0.27;
  forkGroup.add(resBox);

  // Resonator acoustic opening facing the wave tunnel (+X)
  const holeMat = new THREE.MeshStandardMaterial({ color: 0x180f08, roughness: 0.9 });
  const resHole = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 0.54), holeMat);
  resHole.position.set(0.61, 0.27, 0);
  forkGroup.add(resHole);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.1, 20), brassMat);
  collar.position.y = 0.58;
  forkGroup.add(collar);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.36, 16), chromeMat);
  stem.position.y = 0.78;
  forkGroup.add(stem);

  // U-curve base connecting prongs
  const uCurve = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.046, 12, 24, Math.PI), chromeMat);
  uCurve.rotation.z = Math.PI;
  uCurve.position.y = 1.14;
  forkGroup.add(uCurve);

  // Flexing prongs pivoted at y = 1.14
  const forkProngLeftPivot = new THREE.Group();
  forkProngLeftPivot.position.set(-0.22, 1.14, 0);
  const prongGeo = new THREE.CylinderGeometry(0.046, 0.046, 0.98, 16);
  const prongL = new THREE.Mesh(prongGeo, chromeMat);
  prongL.position.y = 0.49;
  const prongTipL = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 12), chromeMat);
  prongTipL.position.y = 0.98;
  forkProngLeftPivot.add(prongL, prongTipL);
  forkGroup.add(forkProngLeftPivot);

  const forkProngRightPivot = new THREE.Group();
  forkProngRightPivot.position.set(0.22, 1.14, 0);
  const prongR = new THREE.Mesh(prongGeo, chromeMat);
  prongR.position.y = 0.49;
  const prongTipR = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 12), chromeMat);
  prongTipR.position.y = 0.98;
  forkProngRightPivot.add(prongR, prongTipR);
  forkGroup.add(forkProngRightPivot);

  // --- Instrument B: Acoustic Guitar String Frame ---
  const stringGroup = new THREE.Group();
  stringGroup.position.y = 0.14;
  stringGroup.visible = false;
  sourceBaseGroup.add(stringGroup);

  const guitarBodyMat = new THREE.MeshStandardMaterial({ color: 0xc27c3e, roughness: 0.44, metalness: 0.06 });
  const fretboardMat = new THREE.MeshStandardMaterial({ color: 0x3a2417, roughness: 0.65 });
  const guitarBase = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.34, 1.38, 3, 0.06), guitarBodyMat);
  guitarBase.position.y = 0.17;
  stringGroup.add(guitarBase);

  const soundHole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 24), holeMat);
  soundHole.position.set(0, 0.345, 0);
  stringGroup.add(soundHole);

  const soundHoleRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 8, 28), brassMat);
  soundHoleRing.rotation.x = Math.PI / 2;
  soundHoleRing.position.set(0, 0.35, 0);
  stringGroup.add(soundHoleRing);

  // Vertical neck & bridge posts
  const postGeo = new THREE.BoxGeometry(0.14, 1.72, 0.44);
  const fretboard = new THREE.Mesh(postGeo, fretboardMat);
  fretboard.position.set(-0.22, 1.15, 0);
  stringGroup.add(fretboard);

  // Frets
  for (let i = 0; i < 6; i++) {
    const fret = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.44), brassMat);
    fret.position.set(-0.14, 0.55 + i * 0.24, 0);
    stringGroup.add(fret);
  }

  // Top & bottom string bridges
  const bridgeTop = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.5), brassMat);
  bridgeTop.position.set(-0.04, 1.94, 0);
  const bridgeBot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.5), brassMat);
  bridgeBot.position.set(-0.04, 0.38, 0);
  stringGroup.add(bridgeTop, bridgeBot);

  // 2 passive side strings + 1 glowing active vibrating standing-wave string
  const sideStringGeo = new THREE.CylinderGeometry(0.01, 0.01, 1.56, 8);
  for (const zOff of [-0.15, 0.15]) {
    const sMesh = new THREE.Mesh(sideStringGeo, chromeMat);
    sMesh.position.set(0.04, 1.16, zOff);
    stringGroup.add(sMesh);
  }

  const STRING_SEGS = 40;
  const activeStringPositions = new Float32Array((STRING_SEGS + 1) * 3);
  const activeStringGeo = new THREE.BufferGeometry();
  activeStringGeo.setAttribute('position', new THREE.BufferAttribute(activeStringPositions, 3));
  const activeStringMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, linewidth: 2 });
  const activeStringLine = new THREE.Line(activeStringGeo, activeStringMat);
  stringGroup.add(activeStringLine);

  // Glowing standing-wave bead highlights along string for bold visibility in WebGL
  const stringBeadGeo = new THREE.SphereGeometry(0.028, 8, 8);
  const stringBeadMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
  const stringBeads = new THREE.InstancedMesh(stringBeadGeo, stringBeadMat, 19);
  stringGroup.add(stringBeads);

  // --- Instrument C: Studio Acoustic Speaker / Drum Driver ---
  const drumGroup = new THREE.Group();
  drumGroup.position.y = 0.14;
  drumGroup.visible = false;
  sourceBaseGroup.add(drumGroup);

  const cabMat = new THREE.MeshStandardMaterial({ color: 0x222c3a, roughness: 0.48, metalness: 0.35 });
  const cabinet = new THREE.Mesh(new RoundedBoxGeometry(0.96, 1.48, 1.16, 4, 0.08), cabMat);
  cabinet.position.y = 0.78;
  drumGroup.add(cabinet);

  const bezelMat = new THREE.MeshStandardMaterial({ color: 0xc26d3a, roughness: 0.3, metalness: 0.78 });
  const speakerBezel = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.055, 14, 36), bezelMat);
  speakerBezel.rotation.y = Math.PI / 2;
  speakerBezel.position.set(0.48, 0.86, 0);
  drumGroup.add(speakerBezel);

  // Pumping diaphragm cone group
  const coneGroup = new THREE.Group();
  coneGroup.position.set(0.46, 0.86, 0);
  drumGroup.add(coneGroup);

  const coneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7, metalness: 0.12, side: THREE.DoubleSide });
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.43, 0.2, 32, 1, true), coneMat);
  cone.rotation.z = -Math.PI / 2;
  coneGroup.add(cone);

  const dustCap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), darkMetalMat);
  dustCap.rotation.z = -Math.PI / 2;
  dustCap.position.x = -0.06;
  coneGroup.add(dustCap);

  const voiceCoilMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.85 });
  const voiceCoilHalo = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.022, 10, 32), voiceCoilMat);
  voiceCoilHalo.rotation.y = Math.PI / 2;
  voiceCoilHalo.position.x = 0.04;
  coneGroup.add(voiceCoilHalo);

  // =========================================================
  // 3. Glass Vacuum Bell Jar (NO transmission double-pass!)
  // =========================================================
  const vacuumGroup = new THREE.Group();
  vacuumGroup.position.set(SOURCE_X, 3.6, 0);
  vacuumGroup.visible = false;
  scene.add(vacuumGroup);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbfe7ff,
    transparent: true,
    opacity: 0.24,
    roughness: 0.08,
    metalness: 0.1,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const jarCyl = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 1.95, 36, 1, true), glassMat);
  jarCyl.position.y = 1.12;
  const jarDome = new THREE.Mesh(new THREE.SphereGeometry(1.12, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), glassMat);
  jarDome.position.y = 2.09;
  const jarGasket = new THREE.Mesh(new THREE.TorusGeometry(1.13, 0.055, 12, 36), darkMetalMat);
  jarGasket.rotation.x = Math.PI / 2;
  jarGasket.position.y = 0.16;
  const jarValve = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.24, 18), chromeMat);
  jarValve.position.y = 3.24;
  const jarHandle = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 10, 20), brassMat);
  jarHandle.position.y = 3.42;

  // Mini vacuum pressure dial on front of base gasket
  const dialBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 20), chromeMat);
  dialBody.rotation.x = Math.PI / 2;
  dialBody.position.set(0, 0.34, 1.15);
  const dialFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.145, 20),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc }),
  );
  dialFace.position.set(0, 0.34, 1.195);
  const dialNeedlePivot = new THREE.Group();
  dialNeedlePivot.position.set(0, 0.34, 1.2);
  const dialNeedle = new THREE.Mesh(
    new THREE.BoxGeometry(0.02, 0.11, 0.01),
    new THREE.MeshBasicMaterial({ color: 0xef4444 }),
  );
  dialNeedle.position.y = 0.04;
  dialNeedlePivot.add(dialNeedle);

  vacuumGroup.add(jarCyl, jarDome, jarGasket, jarValve, jarHandle, dialBody, dialFace, dialNeedlePivot);

  // =========================================================
  // 4. Longitudinal Air Molecule Tunnel (InstancedMesh: 288 particles)
  // =========================================================
  const tunnelGroup = new THREE.Group();
  scene.add(tunnelGroup);

  const railMat = new THREE.MeshStandardMaterial({
    color: THEMES[initialTheme].rail,
    roughness: 0.35,
    metalness: 0.6,
    transparent: true,
    opacity: 0.55,
  });
  const tunnelRingGeo = new THREE.TorusGeometry(0.76, 0.024, 10, 32);
  for (const xPos of [TUNNEL_START_X - 0.06, TUNNEL_END_X + 0.06]) {
    const ring = new THREE.Mesh(tunnelRingGeo, railMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(xPos, TUNNEL_Y, 0);
    tunnelGroup.add(ring);
  }
  const rodGeo = new THREE.CylinderGeometry(0.016, 0.016, TUNNEL_LEN + 0.14, 8);
  for (const [dy, dz] of [[0.54, 0.54], [0.54, -0.54], [-0.54, 0.54], [-0.54, -0.54]]) {
    const rod = new THREE.Mesh(rodGeo, railMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.set((TUNNEL_START_X + TUNNEL_END_X) / 2, TUNNEL_Y + dy, dz);
    tunnelGroup.add(rod);
  }

  // 24 longitudinal slices × 12 particles per slice = 288 air molecules
  const SLICES = 24;
  const PER_SLICE = 12;
  const TOTAL_MOLECULES = SLICES * PER_SLICE;
  const molGeo = new THREE.SphereGeometry(0.058, 10, 8);
  const molMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.25,
    metalness: 0.1,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.35,
  });
  const molecules = new THREE.InstancedMesh(molGeo, molMat, TOTAL_MOLECULES);
  molecules.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  tunnelGroup.add(molecules);

  const molBase = [];
  for (let s = 0; s < SLICES; s++) {
    const u = (s + 0.5) / SLICES;
    const x0 = TUNNEL_START_X + u * TUNNEL_LEN;
    for (let k = 0; k < PER_SLICE; k++) {
      // Deterministic layered ring distribution inside tunnel cylinder
      const ringIdx = k < 4 ? 0 : 1;
      const r = ringIdx === 0 ? 0.24 : 0.54;
      const angle = (ringIdx === 0 ? (k / 4) : ((k - 4) / 8)) * Math.PI * 2 + (s % 2) * 0.38;
      molBase.push({
        u,
        x0,
        y0: TUNNEL_Y + Math.sin(angle) * r,
        z0: Math.cos(angle) * r,
      });
    }
  }

  // =========================================================
  // 5. Floating 3D Glowing Oscilloscope Wave Ribbon + λ & A Markers
  // =========================================================
  const scopeGroup = new THREE.Group();
  scene.add(scopeGroup);

  const scopeBackMat = new THREE.MeshStandardMaterial({
    color: THEMES[initialTheme].scopeBack,
    roughness: 0.4,
    metalness: 0.2,
    transparent: true,
    opacity: 0.72,
  });
  const scopeBack = new THREE.Mesh(new RoundedBoxGeometry(TUNNEL_LEN + 0.35, 1.18, 0.08, 3, 0.03), scopeBackMat);
  scopeBack.position.set((TUNNEL_START_X + TUNNEL_END_X) / 2, SCOPE_Y, -0.26);
  scopeGroup.add(scopeBack);

  // Center equilibrium axis line
  const axisLine = new THREE.Mesh(
    new THREE.BoxGeometry(TUNNEL_LEN + 0.1, 0.012, 0.012),
    new THREE.MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.7 }),
  );
  axisLine.position.set((TUNNEL_START_X + TUNNEL_END_X) / 2, SCOPE_Y, -0.18);
  scopeGroup.add(axisLine);

  // Dynamic glowing transverse wave ribbon (128 segments -> quad strip, zero allocs per frame)
  const WAVE_SEGS = 128;
  const ribbonPositions = new Float32Array((WAVE_SEGS + 1) * 2 * 3);
  const ribbonIndices = [];
  for (let i = 0; i < WAVE_SEGS; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    ribbonIndices.push(a, b, c, b, d, c);
  }
  const ribbonGeo = new THREE.BufferGeometry();
  ribbonGeo.setAttribute('position', new THREE.BufferAttribute(ribbonPositions, 3));
  ribbonGeo.setIndex(ribbonIndices);
  const ribbonMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.94,
  });
  const waveRibbon = new THREE.Mesh(ribbonGeo, ribbonMat);
  scopeGroup.add(waveRibbon);

  // Wavelength (λ) 3D caliper bracket above the scope
  const lambdaGroup = new THREE.Group();
  lambdaGroup.position.set(TUNNEL_START_X, SCOPE_Y + 0.68, -0.12);
  scopeGroup.add(lambdaGroup);

  const lambdaMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  const lambdaBar = new THREE.Mesh(new THREE.BoxGeometry(1, 0.032, 0.032), lambdaMat);
  const lambdaTickL = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.16, 0.032), lambdaMat);
  const lambdaTickR = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.16, 0.032), lambdaMat);
  lambdaGroup.add(lambdaBar, lambdaTickL, lambdaTickR);

  // Amplitude (A) 3D indicator bar on left side of scope
  const ampBarMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
  const ampBar = new THREE.Mesh(new THREE.BoxGeometry(0.036, 1, 0.036), ampBarMat);
  ampBar.position.set(TUNNEL_START_X - 0.12, SCOPE_Y, -0.12);
  scopeGroup.add(ampBar);

  // =========================================================
  // 6. Right 3D Studio Receiver Microphone + 8-LED VU Meter
  // =========================================================
  const micGroup = new THREE.Group();
  micGroup.position.set(MIC_X, 0, 0);
  scene.add(micGroup);

  const micBase = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.1, 28), darkMetalMat);
  micBase.position.y = 0.05;
  const micStem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.92, 16), chromeMat);
  micStem.position.y = 0.52;
  const micBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.13, 0.56, 20), darkMetalMat);
  micBody.rotation.z = Math.PI / 2;
  micBody.position.set(-0.08, 0.96, 0);
  const micGrille = new THREE.Mesh(new THREE.SphereGeometry(0.165, 20, 16), chromeMat);
  micGrille.position.set(-0.38, 0.96, 0);
  const micRing = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.022, 10, 24), brassMat);
  micRing.rotation.y = Math.PI / 2;
  micRing.position.set(-0.32, 0.96, 0);
  micGroup.add(micBase, micStem, micBody, micGrille, micRing);

  // 8-segment glowing vertical LED VU Meter tower
  const vuTower = new THREE.Mesh(new RoundedBoxGeometry(0.24, 1.56, 0.24, 3, 0.04), darkMetalMat);
  vuTower.position.set(0.46, 0.78, -0.35);
  micGroup.add(vuTower);

  const vuBars = [];
  for (let i = 0; i < 8; i++) {
    const color = i < 4 ? 0x22c55e : i < 6 ? 0xf59e0b : 0xef4444;
    const mat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: color,
      emissiveIntensity: 0.05,
      roughness: 0.3,
    });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.06), mat);
    bar.position.set(0.46, 0.2 + i * 0.165, -0.22);
    micGroup.add(bar);
    vuBars.push({ mat, threshold: (i + 0.5) / 8 });
  }

  // =========================================================
  // State & Animation Loop (with software WebGL frame throttling)
  // =========================================================
  let currentState = {
    source: 'fork',
    waveform: 'sine',
    frequencyHz: 440,
    amplitude: 65,
    tempC: 20,
    vacuum: false,
  };
  let currentMetrics = computeMetrics(currentState);
  let simPhase = 0;
  let airFactor = 1; // 1 = full air, 0 = full vacuum
  let jarDrop = 0; // 0 = lifted/hidden, 1 = lowered on pedestal

  // Camera transition target
  let camTransition = null;

  // Reusable scratch objects (zero per-frame allocations)
  const dummy = new THREE.Object3D();
  const colorLow = new THREE.Color(0x2563eb);
  const colorMid = new THREE.Color(0x38bdf8);
  const colorHigh = new THREE.Color(0xfbbf24);
  const scratchColor = new THREE.Color();

  function setState(nextState) {
    currentState = { ...nextState };
    currentMetrics = computeMetrics(currentState);
    forkGroup.visible = currentState.source === 'fork';
    stringGroup.visible = currentState.source === 'string';
    drumGroup.visible = currentState.source === 'drum';

    // Update ribbon color per waveform for visual timbre cue
    const waveHex = currentState.waveform === 'sine' ? 0x38bdf8
      : currentState.waveform === 'triangle' ? 0x34d399
      : currentState.waveform === 'square' ? 0xf59e0b
      : 0xc084fc;
    ribbonMat.color.setHex(waveHex);
  }

  function setTheme(theme) {
    const t = THEMES[theme === 'dark' ? 'dark' : 'light'];
    scene.background.setHex(t.bg);
    scene.fog.color.setHex(t.fog);
    benchMat.color.setHex(t.bench);
    trimMat.color.setHex(t.benchTrim);
    railMat.color.setHex(t.rail);
    scopeBackMat.color.setHex(t.scopeBack);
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
    // Visual angular speed scales smoothly with frequencyHz (readable to human eye)
    const visualOmega = 3.2 + ((currentState.frequencyHz - 110) / (880 - 110)) * 9.5;
    simPhase += dt * visualOmega;

    // Smoothly transition vacuum jar & air density
    const targetAir = currentState.vacuum ? 0 : 1;
    airFactor += (targetAir - airFactor) * Math.min(1, dt * 4.5);
    const targetJar = currentState.vacuum ? 1 : 0;
    jarDrop += (targetJar - jarDrop) * Math.min(1, dt * 4.8);

    vacuumGroup.visible = jarDrop > 0.015;
    vacuumGroup.position.y = 3.4 - jarDrop * 3.39;
    glassMat.opacity = 0.24 * Math.min(1, jarDrop * 1.4);
    // Needle sweeps from +0.85 rad (1 atm) to -0.85 rad (vacuum)
    dialNeedlePivot.rotation.z = 0.85 - jarDrop * 1.7;

    // 1. Source vibration (continues vibrating even in vacuum when amplitude > 0!)
    const sourceAmp = currentState.amplitude / 100;
    const sourceVib = sourceAmp * Math.sin(simPhase * 1.8);

    // Pedestal glow ring
    pulseRingMat.opacity = sourceAmp > 0 ? 0.25 + 0.45 * Math.abs(sourceVib) : 0.08;
    pulseRingMat.color.setHex(currentState.vacuum ? 0xf87171 : 0x38bdf8);

    if (forkGroup.visible) {
      forkProngLeftPivot.rotation.z = sourceVib * 0.14;
      forkProngRightPivot.rotation.z = -sourceVib * 0.14;
    } else if (stringGroup.visible) {
      const posAttr = activeStringGeo.attributes.position;
      for (let i = 0; i <= STRING_SEGS; i++) {
        const u = i / STRING_SEGS;
        const y = 0.38 + u * 1.56;
        const envelope = Math.sin(u * Math.PI);
        const xOff = 0.04 + envelope * sourceVib * 0.19;
        posAttr.setXYZ(i, xOff, y, 0);
      }
      posAttr.needsUpdate = true;

      for (let b = 0; b < 19; b++) {
        const u = (b + 1) / 20;
        const y = 0.38 + u * 1.56;
        const xOff = 0.04 + Math.sin(u * Math.PI) * sourceVib * 0.19;
        dummy.position.set(xOff, y, 0);
        dummy.scale.setScalar(sourceAmp > 0 ? 0.8 + 0.45 * Math.sin(u * Math.PI) : 0.5);
        dummy.updateMatrix();
        stringBeads.setMatrixAt(b, dummy.matrix);
      }
      stringBeads.instanceMatrix.needsUpdate = true;
    } else if (drumGroup.visible) {
      coneGroup.position.x = 0.46 + sourceVib * 0.13;
      voiceCoilMat.opacity = 0.2 + 0.8 * Math.abs(sourceVib);
    }

    // 2. Longitudinal Air Molecules (InstancedMesh)
    const cycles = (currentState.frequencyHz / 440) * 3.0;
    const kWave = cycles * Math.PI * 2;
    const effAmp = sourceAmp * airFactor;
    const maxDisp = 0.26 * effAmp;

    for (let idx = 0; idx < TOTAL_MOLECULES; idx++) {
      const b = molBase[idx];
      const phase = b.u * kWave - simPhase;
      const disp = maxDisp * evaluateWave(currentState.waveform, phase);
      // Local compression estimate via spatial derivative -d(disp)/du
      const compression = effAmp > 0.005
        ? -Math.cos(phase) * effAmp
        : 0;

      dummy.position.set(b.x0 + disp, b.y0, b.z0);
      const scale = airFactor < 0.02
        ? 0.0001
        : airFactor * (0.86 + 0.34 * Math.max(-0.5, compression));
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      molecules.setMatrixAt(idx, dummy.matrix);

      // Color gradient: rarefaction -> deep blue, equilibrium -> cyan, compression -> warm gold
      if (compression >= 0) {
        scratchColor.lerpColors(colorMid, colorHigh, Math.min(1, compression));
      } else {
        scratchColor.lerpColors(colorMid, colorLow, Math.min(1, -compression));
      }
      molecules.setColorAt(idx, scratchColor);
    }
    molecules.instanceMatrix.needsUpdate = true;
    if (molecules.instanceColor) molecules.instanceColor.needsUpdate = true;

    // 3. Floating 3D Transverse Oscilloscope Wave Ribbon
    const rPos = ribbonGeo.attributes.position;
    const ribbonHalfH = 0.042;
    const waveMaxY = 0.46 * effAmp;
    for (let i = 0; i <= WAVE_SEGS; i++) {
      const u = i / WAVE_SEGS;
      const x = TUNNEL_START_X + u * TUNNEL_LEN;
      const phase = u * kWave - simPhase;
      const yCenter = SCOPE_Y + waveMaxY * evaluateWave(currentState.waveform, phase);
      const vIdx = i * 2;
      rPos.setXYZ(vIdx, x, yCenter + ribbonHalfH, -0.14);
      rPos.setXYZ(vIdx + 1, x, yCenter - ribbonHalfH, -0.14);
    }
    rPos.needsUpdate = true;

    // Dynamic Wavelength (λ) Bracket width = 1 spatial cycle
    const oneLambdaWidth = Math.min(TUNNEL_LEN, TUNNEL_LEN / cycles);
    lambdaGroup.visible = effAmp > 0.03;
    lambdaBar.scale.x = oneLambdaWidth;
    lambdaBar.position.x = oneLambdaWidth / 2;
    lambdaTickL.position.x = 0;
    lambdaTickR.position.x = oneLambdaWidth;

    // Dynamic Amplitude (A) indicator
    ampBar.visible = effAmp > 0.03;
    ampBar.scale.y = Math.max(0.05, waveMaxY);
    ampBar.position.y = SCOPE_Y + waveMaxY / 2;

    // 4. Right Receiver Mic 8-bar LED VU Meter
    const liveLevel = effAmp * (0.86 + 0.14 * Math.abs(Math.sin(simPhase * 1.4)));
    for (let i = 0; i < vuBars.length; i++) {
      const lit = liveLevel >= vuBars[i].threshold;
      vuBars[i].mat.emissiveIntensity = lit ? 1.25 : 0.04;
    }

    // 5. Camera smooth transition
    if (camTransition) {
      if (userDragging) {
        camTransition = null;
      } else {
        camTransition.progress = Math.min(1, camTransition.progress + dt * 2.4);
        const ease = 1 - Math.pow(1 - camTransition.progress, 3);
        camera.position.lerpVectors(camTransition.startPos, camTransition.endPos, ease);
        controls.target.lerpVectors(camTransition.startTarget, camTransition.endTarget, ease);
        if (camTransition.progress >= 1) camTransition = null;
      }
    }
  }

  let rafId = 0;
  let lastTime = performance.now();
  let lastRenderTime = 0;
  let avgFrameMs = 10;
  let disposed = false;

  function renderFrame(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(renderFrame);
    if (document.hidden) {
      lastTime = now;
      return;
    }

    // Adaptive throttling for software WebGL (SwiftShader) while keeping 60fps on hardware GPUs
    const minInterval = avgFrameMs > 45 ? 110 : avgFrameMs > 24 ? 55 : 0;
    if (minInterval > 0 && now - lastRenderTime < minInterval) {
      return;
    }

    const dt = Math.min(0.06, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    lastRenderTime = now;

    const t0 = performance.now();
    updateVisuals(dt);
    controls.update();
    renderer.render(scene, camera);
    const frameMs = performance.now() - t0;
    avgFrameMs = avgFrameMs * 0.8 + frameMs * 0.2;
  }

  function onResize() {
    if (disposed) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  window.addEventListener('resize', onResize);

  // Initial sync & kick off loop
  setState(currentState);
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
      window.removeEventListener('resize', onResize);
      controls.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
