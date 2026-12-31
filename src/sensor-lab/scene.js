// Full-screen Three.js 3D IoT Sensor Signal-Chain Workbench
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { V_REF, evaluateSignalChain, generateWaveformSamples } from './model.mjs';

const CAMERA_PRESETS = {
  overview: { pos: [1.95, 5.7, 12.15], target: [1.72, 0.58, 0.05] },
  sensor:   { pos: [-0.35, 2.85, 3.85], target: [-1.55, 0.95, 0.0] },
  adc:      { pos: [2.35, 2.75, 3.85], target: [1.65, 0.95, 0.0] },
  actuator: { pos: [5.35, 2.95, 4.05], target: [4.65, 0.95, 0.0] },
};

// Portrait phones: pull back and lift so the four-stage chain stays inside the narrow frame.
const PORTRAIT_CAMERAS = {
  overview: { pos: [0.0, 7.4, 16.8], target: [0.0, 0.35, 0.15] },
  sensor:   { pos: [-1.15, 4.6, 6.4], target: [-1.55, 0.9, 0.0] },
  adc:      { pos: [1.65, 4.5, 6.6], target: [1.65, 0.9, 0.0] },
  actuator: { pos: [4.65, 4.8, 6.8], target: [4.65, 0.9, 0.0] },
};

function isPortrait() {
  return window.innerWidth / Math.max(1, window.innerHeight) < 0.85;
}

function cameraMap() {
  return isPortrait() ? PORTRAIT_CAMERAS : CAMERA_PRESETS;
}

const STAGE_X = {
  stimulus: -4.65,
  sensor: -1.55,
  adc: 1.65,
  actuator: 4.65,
};

function createStageBadgeTexture(title, accent) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e7eef2';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, 252, 60);
  ctx.fillStyle = '#334155';
  ctx.fillRect(10, 12, 6, 40);
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 24px ui-sans-serif, system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 28, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createScene(canvas, { onSelectStage }) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });

  const gl = renderer.getContext();
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const rendererName = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : String(gl.getParameter(gl.RENDERER) || '');
  const isSoftware = /swiftshader|llvmpipe|software|mesa/i.test(rendererName);

  const dpr = isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.28;
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();

  let pmremGen = null;
  if (!isSoftware) {
    pmremGen = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGen.fromScene(new RoomEnvironment(), 0.04).texture;
  }

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 120);
  const initCam = cameraMap().overview;
  camera.position.set(...initCam.pos);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 2.6;
  controls.maxDistance = 46;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.target.set(...initCam.target);

  // Camera transition state
  const camGoal = {
    active: false,
    pos: new THREE.Vector3(...initCam.pos),
    target: new THREE.Vector3(...initCam.target),
  };
  controls.addEventListener('start', () => {
    camGoal.active = false;
  });

  // Lights
  const hemiLight = new THREE.HemisphereLight(0xfff4e4, 0x6b5340, 1.45);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
  keyLight.position.set(6, 11, 8);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
  rimLight.position.set(-8, 6, -7);
  scene.add(rimLight);

  const warmFill = new THREE.PointLight(0xfbbf24, 0.5, 14);
  warmFill.position.set(-4.6, 3.2, 2.0);
  scene.add(warmFill);

  // Materials
  const deskMat = new THREE.MeshStandardMaterial({ color: 0x3d5a4c, roughness: 0.78, metalness: 0.02 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.32, metalness: 0.82 });
  const pcbBlueMat = new THREE.MeshStandardMaterial({ color: 0x0f3b6e, roughness: 0.42, metalness: 0.16 });
  const pcbGreenMat = new THREE.MeshStandardMaterial({ color: 0x0f4c3a, roughness: 0.45, metalness: 0.15 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf5c542, roughness: 0.25, metalness: 0.88 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.85 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x263449, roughness: 0.34, metalness: 0.68 });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.88 });
  const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.05 });

  // Workbench base
  const deskGroup = new THREE.Group();
  scene.add(deskGroup);

  const deskMesh = new THREE.Mesh(new RoundedBoxGeometry(13.8, 0.48, 5.8, 4, 0.08), deskMat);
  deskMesh.position.set(0, -0.24, 0);
  deskGroup.add(deskMesh);
  const toolSteel = new THREE.MeshStandardMaterial({ color: 0xc5ccd3, metalness: 0.88, roughness: 0.28 });
  const tw = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.025, 1.4), toolSteel);
  tw.position.set(5.6, 0.04, 2.1);
  tw.rotation.y = -0.4;
  scene.add(tw);
  const prb = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.15, 10), new THREE.MeshStandardMaterial({ color: 0x1d4f91, roughness: 0.45 }));
  prb.rotation.z = Math.PI / 2;
  prb.position.set(-5.8, 0.07, 2.15);
  scene.add(prb);

  const woodFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(70, 70),
    new THREE.MeshStandardMaterial({ color: 0x6a4e34, roughness: 0.9, metalness: 0.02 }),
  );
  woodFloor.rotation.x = -Math.PI / 2;
  woodFloor.position.y = -0.52;
  scene.add(woodFloor);

  // Front & back aluminum trim rails
  for (const zSign of [-1, 1]) {
    const rail = new THREE.Mesh(new RoundedBoxGeometry(13.9, 0.14, 0.16, 2, 0.03), railMat);
    rail.position.set(0, 0.01, zSign * 2.86);
    deskGroup.add(rail);
  }

  // Subtle bench grid
  const grid = new THREE.GridHelper(13.2, 24, 0x334155, 0x1e293b);
  grid.position.y = 0.008;
  grid.visible = false;
  grid.scale.set(1, 1, 0.42);
  deskGroup.add(grid);

  // Clickable stage hitboxes & pedestals + selection rings
  const pickables = [];
  const stageRings = {};
  const stageMeta = [
    { id: 'stimulus', x: STAGE_X.stimulus, label: '01 STIMULUS', color: '#f59e0b' },
    { id: 'sensor',   x: STAGE_X.sensor,   label: '02 SENSOR',   color: '#06b6d4' },
    { id: 'adc',      x: STAGE_X.adc,      label: '03 ADC 0/1',  color: '#10b981' },
    { id: 'actuator', x: STAGE_X.actuator, label: '04 ACTUATOR', color: '#8b5cf6' },
  ];

  for (const st of stageMeta) {
    const ped = new THREE.Mesh(new RoundedBoxGeometry(2.45, 0.16, 3.2, 3, 0.04), new THREE.MeshPhysicalMaterial({ color: 0xd7e4ea, roughness: 0.18, metalness: 0.02, transparent: true, opacity: 0.72, transmission: 0.25 }));
    ped.position.set(st.x, 0.08, 0);
    ped.userData.stageId = st.id;
    deskGroup.add(ped);
    pickables.push(ped);

    // Selection glow ring
    const ringMat = new THREE.MeshBasicMaterial({ color: st.color, transparent: true, opacity: 0.25 });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.18, 1.28, 40), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(st.x, 0.17, 0);
    deskGroup.add(ring);
    stageRings[st.id] = ring;

    // Front plaque
    const plaqueTex = createStageBadgeTexture(st.label, st.color);
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.45, 0.36),
      new THREE.MeshBasicMaterial({ map: plaqueTex }),
    );
    plaque.position.set(st.x, 0.09, 1.62);
    plaque.rotation.x = -0.22;
    plaque.userData.stageId = st.id;
    deskGroup.add(plaque);
    pickables.push(plaque);

    // Invisible click volume for easy selection
    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 2.2, 3.2),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hit.position.set(st.x, 1.15, 0);
    hit.userData.stageId = st.id;
    deskGroup.add(hit);
    pickables.push(hit);
  }

  // Signal bus traces between stages
  function addBusTrace(x1, x2, z, color) {
    const len = Math.abs(x2 - x1);
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(len, 0.035, 0.07),
      new THREE.MeshStandardMaterial({ color, roughness: 0.48, metalness: 0.05 }),
    );
    mesh.position.set((x1 + x2) / 2, 0.12, z);
    deskGroup.add(mesh);
    return mesh;
  }
  addBusTrace(STAGE_X.stimulus + 1.2, STAGE_X.sensor - 1.2, 0, 0xf59e0b);
  addBusTrace(STAGE_X.sensor + 1.2, STAGE_X.adc - 1.2, -0.18, 0x06b6d4);
  addBusTrace(STAGE_X.sensor + 1.2, STAGE_X.adc - 1.2, 0.18, 0x38bdf8);
  addBusTrace(STAGE_X.adc + 1.2, STAGE_X.actuator - 1.2, -0.22, 0x10b981);
  addBusTrace(STAGE_X.adc + 1.2, STAGE_X.actuator - 1.2, 0.0, 0x34d399);
  addBusTrace(STAGE_X.adc + 1.2, STAGE_X.actuator - 1.2, 0.22, 0x8b5cf6);
  const dupontMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5 });
  for (const [x, z] of [
    [STAGE_X.stimulus + 1.2, 0], [STAGE_X.sensor - 1.2, 0],
    [STAGE_X.sensor + 1.2, -0.18], [STAGE_X.adc - 1.2, -0.18],
    [STAGE_X.sensor + 1.2, 0.18], [STAGE_X.adc - 1.2, 0.18],
    [STAGE_X.adc + 1.2, -0.22], [STAGE_X.actuator - 1.2, -0.22],
    [STAGE_X.adc + 1.2, 0], [STAGE_X.actuator - 1.2, 0],
    [STAGE_X.adc + 1.2, 0.22], [STAGE_X.actuator - 1.2, 0.22],
  ]) {
    const plug = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.12), dupontMat);
    plug.position.set(x, 0.14, z);
    deskGroup.add(plug);
  }

  // Animated signal pulses (Analog: sensor->adc, Digital: adc->actuator)
  const analogPulses = [];
  const digitalPulses = [];
  const analogPulseMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const digitalPulseMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });

  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), analogPulseMat);
    p.position.y = 0.08;
    p.userData.phase = i / 6;
    deskGroup.add(p);
    analogPulses.push(p);

    const d = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.09), digitalPulseMat);
    d.position.y = 0.08;
    d.userData.phase = i / 6;
    d.userData.lane = (i % 3 - 1) * 0.22;
    deskGroup.add(d);
    digitalPulses.push(d);
  }

  // =========================================================
  // STAGE 1: PHYSICAL STIMULUS RIGS (5 dynamic rigs)
  // =========================================================
  const stimRoot = new THREE.Group();
  stimRoot.position.set(STAGE_X.stimulus, 0.16, 0);
  scene.add(stimRoot);

  // 1A. LDR Lamp Rig
  const stimLdr = new THREE.Group();
  stimRoot.add(stimLdr);
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.18, 24), darkMetalMat);
  lampBase.position.set(-0.35, 0.09, 0);
  stimLdr.add(lampBase);
  const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.55, 14), silverMat);
  lampArm.position.set(-0.35, 0.9, 0);
  lampArm.rotation.z = -0.22;
  stimLdr.add(lampArm);
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.55, 24, 1, true), darkMetalMat);
  lampShade.position.set(0.12, 1.48, 0);
  lampShade.rotation.z = Math.PI * 0.36;
  stimLdr.add(lampShade);
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.2, roughness: 0.2,
  });
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 16), lampBulbMat);
  lampBulb.position.set(0.24, 1.42, 0);
  stimLdr.add(lampBulb);
  const lightConeMat = new THREE.MeshBasicMaterial({
    color: 0xfde047, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false,
  });
  const lightCone = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.7, 24, 1, true), lightConeMat);
  lightCone.position.set(1.45, 1.05, 0);
  lightCone.rotation.z = Math.PI * 0.43;
  stimLdr.add(lightCone);
  const photonDots = [];
  const photonMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  for (let i = 0; i < 8; i++) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), photonMat);
    dot.userData.phase = i / 8;
    dot.userData.offsetZ = ((i % 3) - 1) * 0.16;
    stimLdr.add(dot);
    photonDots.push(dot);
  }

  // 1B. NTC Thermal Heater/Cooler Rig
  const stimNtc = new THREE.Group();
  stimRoot.add(stimNtc);
  const thermalBlock = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.72, 1.2, 3, 0.06), darkMetalMat);
  thermalBlock.position.set(-0.15, 0.36, 0);
  stimNtc.add(thermalBlock);
  const heatCoilMat = new THREE.MeshStandardMaterial({
    color: 0xf97316, emissive: 0xef4444, emissiveIntensity: 0.9, roughness: 0.3, metalness: 0.4,
  });
  for (let i = 0; i < 4; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 10, 24), heatCoilMat);
    coil.position.set(0.42, 0.25 + i * 0.16, (i % 2 === 0 ? -0.18 : 0.18));
    coil.rotation.y = Math.PI / 2;
    stimNtc.add(coil);
  }
  const heatWaves = [];
  const heatWaveMat = new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.65 });
  for (let i = 0; i < 7; i++) {
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), heatWaveMat);
    w.userData.phase = i / 7;
    w.userData.z = ((i % 3) - 1) * 0.24;
    stimNtc.add(w);
    heatWaves.push(w);
  }

  // 1C. Ultrasonic Sliding Obstacle Rail Rig
  const stimUltra = new THREE.Group();
  stimRoot.add(stimUltra);
  const railBar1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 12), silverMat);
  railBar1.rotation.z = Math.PI / 2;
  railBar1.position.set(0.0, 0.2, -0.35);
  stimUltra.add(railBar1);
  const railBar2 = railBar1.clone();
  railBar2.position.z = 0.35;
  stimUltra.add(railBar2);
  const obstacleGroup = new THREE.Group();
  stimUltra.add(obstacleGroup);
  const obstaclePlate = new THREE.Mesh(
    new RoundedBoxGeometry(0.18, 1.3, 1.15, 3, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35, metalness: 0.25 }),
  );
  obstaclePlate.position.set(0, 0.78, 0);
  obstacleGroup.add(obstaclePlate);
  const targetBullseye = new THREE.Mesh(
    new THREE.RingGeometry(0.16, 0.28, 24),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide }),
  );
  targetBullseye.rotation.y = Math.PI / 2;
  targetBullseye.position.set(0.10, 0.85, 0);
  obstacleGroup.add(targetBullseye);
  // 40 kHz sonar wave rings (outgoing cyan, returning amber)
  const sonarOutRings = [];
  const sonarInRings = [];
  const sonarOutMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.75, side: THREE.DoubleSide });
  const sonarInMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.75, side: THREE.DoubleSide });
  for (let i = 0; i < 4; i++) {
    const rOut = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.17, 24), sonarOutMat.clone());
    rOut.rotation.y = Math.PI / 2;
    rOut.userData.phase = i / 4;
    stimUltra.add(rOut);
    sonarOutRings.push(rOut);

    const rIn = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.17, 24), sonarInMat.clone());
    rIn.rotation.y = Math.PI / 2;
    rIn.userData.phase = (i + 0.5) / 4;
    stimUltra.add(rIn);
    sonarInRings.push(rIn);
  }

  // 1D. VOC Gas Nozzle & Molecular Cloud Rig
  const stimVoc = new THREE.Group();
  stimRoot.add(stimVoc);
  const gasCanister = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.34, 1.15, 22),
    new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.35, metalness: 0.5 }),
  );
  gasCanister.position.set(-0.45, 0.58, 0);
  stimVoc.add(gasCanister);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.55, 16), silverMat);
  nozzle.rotation.z = Math.PI / 2;
  nozzle.position.set(0.05, 0.95, 0);
  stimVoc.add(nozzle);
  const vocMolecules = [];
  const vocMolMat = new THREE.MeshStandardMaterial({
    color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 0.65, roughness: 0.25,
  });
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), vocMolMat);
    m.userData.phase = i / 16;
    m.userData.seed = i * 1.73;
    stimVoc.add(m);
    vocMolecules.push(m);
  }

  // 1E. MEMS Tilt Gimbal Rig
  const stimMems = new THREE.Group();
  stimRoot.add(stimMems);
  const gimbalStandL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.18), darkMetalMat);
  gimbalStandL.position.set(0, 0.48, -0.55);
  stimMems.add(gimbalStandL);
  const gimbalStandR = gimbalStandL.clone();
  gimbalStandR.position.z = 0.55;
  stimMems.add(gimbalStandR);
  const tiltDeck = new THREE.Group();
  tiltDeck.position.set(0, 0.88, 0);
  stimMems.add(tiltDeck);
  const deckPlate = new THREE.Mesh(
    new RoundedBoxGeometry(1.45, 0.12, 0.92, 3, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x6d28d9, roughness: 0.35, metalness: 0.35 }),
  );
  tiltDeck.add(deckPlate);
  const bubbleMat = new THREE.MeshStandardMaterial({ color: 0xc4b5fd, emissive: 0x8b5cf6, emissiveIntensity: 0.8 });
  const levelBubble = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 14), bubbleMat);
  levelBubble.position.set(0, 0.12, 0);
  tiltDeck.add(levelBubble);

  const stimRigs = { ldr: stimLdr, ntc: stimNtc, ultrasonic: stimUltra, voc: stimVoc, mems: stimMems };

  // =========================================================
  // STAGE 2: CENTER SENSOR PEDESTAL + 5 X-RAY MODULES
  // =========================================================
  const sensorRoot = new THREE.Group();
  sensorRoot.position.set(STAGE_X.sensor, 0.16, 0);
  scene.add(sensorRoot);

  // Common PCB breakout socket
  const sensorSocket = new THREE.Mesh(new RoundedBoxGeometry(1.8, 0.16, 1.8, 3, 0.04), pcbBlueMat);
  sensorSocket.position.y = 0.08;
  sensorRoot.add(sensorSocket);
  // Gold header pins
  for (let i = 0; i < 4; i++) {
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.06), goldMat);
    pin.position.set(0.84, 0.16, -0.36 + i * 0.24);
    sensorRoot.add(pin);
  }


  function addBreakout(group, color, w, d) {
    const board = new THREE.Mesh(
      new RoundedBoxGeometry(w, 0.06, d, 2, 0.015),
      new THREE.MeshStandardMaterial({ color, roughness: 0.48, metalness: 0.12 }),
    );
    board.position.y = 0.2;
    group.add(board);
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.12, Math.min(0.9, d * 0.7)),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55 }),
    );
    base.position.set(w * 0.42, 0.28, 0);
    group.add(base);
    for (let i = 0; i < 4; i++) {
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.05), goldMat);
      pin.position.set(w * 0.48, 0.34, -0.27 + i * 0.18);
      group.add(pin);
    }
  }

  // 2A. LDR Sensor Module
  const modLdr = new THREE.Group();
  sensorRoot.add(modLdr);
  addBreakout(modLdr, 0x14508a, 1.55, 1.35);
  const ldrDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.1, 28), new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.35, metalness: 0.05 }));
  ldrDisc.position.set(-0.15, 0.32, -0.15);
  modLdr.add(ldrDisc);
  // Serpentine CdS gold/amber track
  const ldrTrackMat = new THREE.MeshStandardMaterial({
    color: 0xd97706, emissive: 0xf59e0b, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.5,
  });
  for (let i = -3; i <= 3; i++) {
    const len = 0.74 - Math.abs(i) * 0.08;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.035, 0.055), ldrTrackMat);
    bar.position.set(-0.15, 0.385, -0.15 + i * 0.055);
    bar.scale.set(0.48, 1, 0.7);
    modLdr.add(bar);
    if (i < 3) {
      const side = ((i + 3) % 2 === 0) ? 1 : -1;
      const nextLen = 0.74 - Math.abs(i + 1) * 0.08;
      const join = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.035, 0.12), ldrTrackMat);
      join.position.set(-0.15 + side * (Math.min(len, nextLen) / 2 - 0.02) * 0.48, 0.385, -0.15 + i * 0.055 + 0.028);
      join.scale.set(0.6, 1, 0.5);
      modLdr.add(join);
    }
  }
  // Two radial electrodes / lead pins
  for (const z of [-0.42, 0.42]) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.12), silverMat);
    pad.position.set(-0.15, 0.38, -0.15 + z * 0.45);
    modLdr.add(pad);
  }
  const ldrCarriers = [];
  for (let i = 0; i < 6; i++) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    e.userData.lane = (i - 2.5) * 0.13;
    e.userData.phase = i / 6;
    modLdr.add(e);
    ldrCarriers.push(e);
  }
  const ldrCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.08, roughness: 0.12, metalness: 0.1 }),
  );
  ldrCap.position.y = 0.64;
  const lm393 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.18), new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.4 }));
  lm393.position.set(-0.42, 0.28, 0.38);
  modLdr.add(lm393);
  const pot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.26), new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 }));
  pot.position.set(0.42, 0.32, 0.38);
  modLdr.add(pot);
  const potScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 12), new THREE.MeshStandardMaterial({ color: 0xd6dbe2, metalness: 0.8, roughness: 0.25 }));
  potScrew.position.set(0.42, 0.42, 0.38);
  modLdr.add(potScrew);
  const ldrLed = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.8 }));
  ldrLed.position.set(0.15, 0.28, 0.48);
  modLdr.add(ldrLed);

  modLdr.add(ldrCap);

  // 2B. NTC Thermistor Module
  const modNtc = new THREE.Group();
  sensorRoot.add(modNtc);
  addBreakout(modNtc, 0x123a78, 1.45, 1.25);
  for (const z of [-0.14, 0.14]) {
    const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.62, 10), silverMat);
    lead.position.set(0, 0.38, z);
    lead.scale.y = 0.55;
    modNtc.add(lead);
  }
  const ntcCoreMat = new THREE.MeshStandardMaterial({
    color: 0xf97316, emissive: 0xef4444, emissiveIntensity: 0.55, roughness: 0.35,
  });
  const ntcCore = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 22), ntcCoreMat);
  ntcCore.rotation.x = Math.PI / 2;
  ntcCore.position.y = 0.62;
  ntcCore.scale.setScalar(0.45);
  modNtc.add(ntcCore);
  const ntcShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 24, 18),
    new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.28, metalness: 0.15, transparent: true, opacity: 0.94 }),
  );
  ntcShell.scale.set(0.42, 0.55, 0.42);
  ntcShell.position.y = 0.62;
  modNtc.add(ntcShell);
  const ntcNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.18, 16), ntcShell.material);
  ntcNeck.position.y = 0.42;
  ntcNeck.scale.set(0.45, 0.7, 0.45);
  modNtc.add(ntcNeck);

  // 2C. Ultrasonic HC-SR04 Module
  const modUltra = new THREE.Group();
  // Three-quarter turn so both transducer cans face the camera while still aiming toward the obstacle.
  modUltra.rotation.y = 0.95;
  sensorRoot.add(modUltra);
  const hcsrBoard = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.92, 1.52, 2, 0.03), pcbBlueMat);
  hcsrBoard.position.set(0.15, 0.68, 0);
  modUltra.add(hcsrBoard);
  const piezoMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x06b6d4, emissiveIntensity: 0.5, metalness: 0.6, roughness: 0.25 });
  const piezoT = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 20), piezoMat);
  piezoT.rotation.z = Math.PI / 2;
  piezoT.position.set(-0.08, 0.72, -0.38);
  modUltra.add(piezoT);
  const piezoR = piezoT.clone();
  piezoR.position.z = 0.38;
  modUltra.add(piezoR);
  const ultraCans = new THREE.Group();
  for (const z of [-0.38, 0.38]) {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.42, 22), new THREE.MeshStandardMaterial({ color: 0xe5e7eb, metalness: 0.92, roughness: 0.22 }));
    can.rotation.z = Math.PI / 2;
    can.position.set(-0.14, 0.72, z);
    ultraCans.add(can);
    const grille = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.018, 8, 22), silverMat);
    grille.rotation.y = Math.PI / 2;
    grille.position.set(-0.36, 0.72, z);
    ultraCans.add(grille);
    const grille2 = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.014, 8, 18), silverMat);
    grille2.rotation.y = Math.PI / 2;
    grille2.position.set(-0.36, 0.72, z);
    ultraCans.add(grille2);
  }
  modUltra.add(ultraCans);
  // Crystal and a few passives on the board face
  const xtal = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.16, 0.28, 1, 0.01), silverMat);
  xtal.position.set(0.24, 0.7, 0);
  modUltra.add(xtal);

  // 2D. VOC MOX Gas Sensor Module
  const modVoc = new THREE.Group();
  sensorRoot.add(modVoc);
  addBreakout(modVoc, 0x14508a, 1.6, 1.4);
  const vocBase = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.58, 0.2, 24), darkMetalMat);
  vocBase.position.y = 0.26;
  modVoc.add(vocBase);
  const sno2Tube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.52, 20),
    new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.45, roughness: 0.4 }),
  );
  sno2Tube.position.y = 0.66;
  modVoc.add(sno2Tube);
  const heaterCoil = new THREE.Mesh(
    new THREE.TorusGeometry(0.25, 0.038, 10, 24),
    new THREE.MeshStandardMaterial({ color: 0xfb923c, emissive: 0xf97316, emissiveIntensity: 1.3 }),
  );
  heaterCoil.rotation.x = Math.PI / 2;
  heaterCoil.position.y = 0.66;
  modVoc.add(heaterCoil);
  const vocMeshCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.5, 0.64, 24),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.32, metalness: 0.85, wireframe: false, transparent: true, opacity: 0.18 }),
  );
  vocMeshCap.position.y = 0.68;
  modVoc.add(vocMeshCap);
  const meshWireMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.85 });
  for (const y of [-0.28, 0, 0.28]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.016, 8, 28), meshWireMat);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = y;
    vocMeshCap.add(hoop);
  }
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.62, 6), meshWireMat);
    bar.position.set(Math.cos(a) * 0.48, 0, Math.sin(a) * 0.48);
    vocMeshCap.add(bar);
  }
  const vocMeshTop = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.016, 8, 28), meshWireMat);
  vocMeshTop.rotation.x = Math.PI / 2;
  vocMeshTop.position.y = 0.31;
  vocMeshCap.add(vocMeshTop);
  for (let i = 0; i < 6; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.012, 0.016), meshWireMat);
    spoke.position.y = 0.31;
    spoke.rotation.y = (i / 6) * Math.PI;
    vocMeshCap.add(spoke);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 8), silverMat);
    pin.position.set(Math.cos(a) * 0.32, 0.12, Math.sin(a) * 0.32);
    modVoc.add(pin);
  }

  // 2E. MEMS Tilt / Accelerometer Module
  const modMems = new THREE.Group();
  sensorRoot.add(modMems);
  addBreakout(modMems, 0x1d4f91, 1.55, 1.4);
  const memsDie = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.14, 1.1, 2, 0.02), darkMetalMat);
  memsDie.position.y = 0.32;
  memsDie.scale.set(0.55, 0.7, 0.55);
  modMems.add(memsDie);
  // Fixed comb electrodes
  for (let i = -2; i <= 2; i++) {
    const fL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.05), copperMat);
    fL.position.set(-0.34, 0.44, i * 0.16);
    modMems.add(fL);
    const fR = fL.clone();
    fR.position.x = 0.34;
    modMems.add(fR);
  }
  // Suspended silicon proof mass (moves laterally with tilt!)
  const memsProofMass = new THREE.Group();
  memsProofMass.position.set(0, 0.45, 0);
  modMems.add(memsProofMass);
  const massCore = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.11, 0.62, 2, 0.02), goldMat);
  memsProofMass.add(massCore);
  for (let i = -2; i <= 2; i++) {
    const finger = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.04), goldMat);
    finger.position.set(0, 0, i * 0.16 + 0.06);
    memsProofMass.add(finger);
  }
  const memsLid = new THREE.Mesh(
    new RoundedBoxGeometry(1.14, 0.18, 1.14, 2, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.25, transparent: true, opacity: 0.94 }),
  );
  memsLid.position.y = 0.48;
  memsLid.scale.set(0.48, 0.7, 0.48);
  modMems.add(memsLid);
  const pin1 = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 12), silverMat);
  pin1.position.set(-0.42, 0.66, -0.42);
  memsLid.add(pin1);
  pin1.position.y = 0.1;
  for (let i = 0; i < 6; i++) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.08), goldMat);
    pad.position.set(-0.62, 0.28, -0.4 + i * 0.16);
    modMems.add(pad);
    const padR = pad.clone();
    padR.position.x = 0.62;
    modMems.add(padR);
  }

  const sensorModules = { ldr: modLdr, ntc: modNtc, ultrasonic: modUltra, voc: modVoc, mems: modMems };

  // =========================================================
  // STAGE 3: ADC CONSOLE + LIVE OSCILLOSCOPE + 12 BINARY LEDs
  // =========================================================
  const adcRoot = new THREE.Group();
  adcRoot.position.set(STAGE_X.adc, 0.16, 0);
  scene.add(adcRoot);

  const adcBody = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.08, 1.15, 2, 0.02), pcbBlueMat);
  adcBody.position.set(-0.15, 0.12, -0.35);
  const adsChip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.32), new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.4 }));
  adsChip.position.set(-0.15, 0.2, -0.35);
  adcRoot.add(adsChip);
  const oledBoard = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.9, 0.06, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0x0b3a6e, roughness: 0.45 }));
  oledBoard.position.set(0.15, 0.62, 0.42);
  oledBoard.rotation.x = -0.18;
  adcRoot.add(oledBoard);
  adcRoot.add(adcBody);

  // Live Oscilloscope CanvasTexture
  const scopeCanvas = document.createElement('canvas');
  scopeCanvas.width = 512;
  scopeCanvas.height = 300;
  const scopeCtx = scopeCanvas.getContext('2d');
  const scopeTex = new THREE.CanvasTexture(scopeCanvas);
  scopeTex.colorSpace = THREE.SRGBColorSpace;

  const scopeScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.86, 1.02),
    new THREE.MeshBasicMaterial({ map: scopeTex }),
  );
  scopeScreen.position.set(0.15, 0.64, 0.47);
  scopeScreen.rotation.x = -0.18;
  scopeScreen.scale.set(0.52, 0.62, 1);
  adcRoot.add(scopeScreen);

  // 12 physical binary bit LEDs along lower front bezel
  const bitLeds = [];
  for (let i = 0; i < 12; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x1e293b, emissive: 0x10b981, emissiveIntensity: 0.0, roughness: 0.25,
    });
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.08), mat);
    led.position.set(-0.825 + i * 0.15, 0.22, 0.58);
    adcRoot.add(led);
    bitLeds.push(led);
  }

  // =========================================================
  // STAGE 4: MCU DECISION BOARD + 3 SMART ACTUATORS
  // =========================================================
  const actRoot = new THREE.Group();
  actRoot.position.set(STAGE_X.actuator, 0.16, 0);
  scene.add(actRoot);

  const mcuBoard = new THREE.Mesh(new RoundedBoxGeometry(1.95, 0.18, 2.3, 3, 0.04), pcbGreenMat);
  mcuBoard.position.set(0, 0.09, 0);
  actRoot.add(mcuBoard);

  // MCU IC chip + comparator status LED
  const mcuChip = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.14, 0.56, 2, 0.02), darkMetalMat);
  mcuChip.position.set(-0.55, 0.24, 0.65);
  actRoot.add(mcuChip);

  const statusLedMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.7,
  });
  const statusLed = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), statusLedMat);
  statusLed.position.set(-0.55, 0.36, 0.65);
  actRoot.add(statusLed);

  // Actuator 1: Smart Street Lamp (left-back)
  const actLampGroup = new THREE.Group();
  actLampGroup.position.set(-0.52, 0.18, -0.55);
  actRoot.add(actLampGroup);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 1.38, 14), silverMat);
  pole.position.y = 0.69;
  actLampGroup.add(pole);
  const smartBulbMat = new THREE.MeshStandardMaterial({
    color: 0x64748b, emissive: 0xfacc15, emissiveIntensity: 0.05, roughness: 0.2,
  });
  const smartBulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), smartBulbMat);
  smartBulb.position.y = 1.46;
  actLampGroup.add(smartBulb);
  const lampHaloMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.0, depthWrite: false });
  const lampHalo = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), lampHaloMat);
  lampHalo.position.y = 1.46;
  actLampGroup.add(lampHalo);
  const actLampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.4, 0.32, 22, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.32, metalness: 0.7, side: THREE.DoubleSide }),
  );
  actLampShade.position.y = 1.72;
  actLampGroup.add(actLampShade);
  const lampCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 12), silverMat);
  lampCollar.position.y = 1.58;
  actLampGroup.add(lampCollar);

  // Actuator 2: Buzzer & Rotating Warning Beacon (front-right)
  const actBuzzerGroup = new THREE.Group();
  actBuzzerGroup.position.set(0.48, 0.18, 0.58);
  actRoot.add(actBuzzerGroup);
  const tactBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.42), new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.45 }));
  tactBase.position.y = 0.08;
  actBuzzerGroup.add(tactBase);
  const tactCap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.1, 16), new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.4 }));
  tactCap.position.y = 0.2;
  actBuzzerGroup.add(tactCap);
  const beaconBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.24, 20), darkMetalMat);
  beaconBase.position.y = 0.12;
  actBuzzerGroup.add(beaconBase);
  const beaconDomeMat = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d, emissive: 0xef4444, emissiveIntensity: 0.08, roughness: 0.22,
  });
  const beaconDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    beaconDomeMat,
  );
  beaconDome.position.y = 0.28;
  actBuzzerGroup.add(beaconDome);
  const beaconGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.27, 0.28, 0.16, 22),
    beaconDomeMat,
  );
  beaconGlass.position.y = 0.3;
  actBuzzerGroup.add(beaconGlass);
  const alarmRingMat = new THREE.MeshBasicMaterial({ color: 0xf87171, transparent: true, opacity: 0.0, side: THREE.DoubleSide });
  const alarmRing = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.46, 28), alarmRingMat);
  alarmRing.rotation.x = -Math.PI / 2;
  alarmRing.position.y = 0.52;
  actBuzzerGroup.add(alarmRing);

  // Actuator 3: Smart Cooling / Exhaust Fan (back-right)
  const actFanGroup = new THREE.Group();
  actFanGroup.position.set(0.46, 0.18, -0.45);
  actRoot.add(actFanGroup);
  const fanHousing = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.95, 0.26, 3, 0.06), new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.55 }));
  fanHousing.position.y = 0.54;
  actFanGroup.add(fanHousing);
  const fanRotor = new THREE.Group();
  fanRotor.position.set(0, 0.54, 0.14);
  actFanGroup.add(fanRotor);
  const rotorHub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 16), silverMat);
  rotorHub.rotation.x = Math.PI / 2;
  fanRotor.add(rotorHub);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xdbe4ee, roughness: 0.25, metalness: 0.05, transparent: true, opacity: 0.55 });
  for (let i = 0; i < 5; i++) {
    const blade = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.2, 0.035, 2, 0.03), bladeMat);
    const angle = (i * Math.PI * 2) / 5;
    blade.position.set(Math.cos(angle) * 0.24, Math.sin(angle) * 0.24, 0);
    blade.rotation.z = angle + 0.55;
    fanRotor.add(blade);
  }
  const fanGuard = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.022, 8, 32), silverMat);
  fanGuard.position.set(0, 0.54, 0.2);
  actFanGroup.add(fanGuard);
  const fanGuard2 = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.014, 8, 28), silverMat);
  fanGuard2.position.set(0, 0.54, 0.2);
  actFanGroup.add(fanGuard2);

  // =========================================================
  // RAYCASTER CLICK SELECTION
  // =========================================================
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downPos = null;

  canvas.addEventListener('pointerdown', (e) => {
    downPos = { x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!downPos) return;
    const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    downPos = null;
    if (dist > 7) return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickables, false);
    if (hits.length > 0) {
      const stageId = hits[0].object.userData.stageId;
      if (stageId && onSelectStage) onSelectStage(stageId);
    }
  });

  // =========================================================
  // STATE & RENDER HELPERS
  // =========================================================
  let currentState = null;
  let currentChain = null;
  let xrayProgress = 0;
  let scopeTimer = 0;
  let elapsed = 0;
  let isDark = true;

  function applyTheme(theme) {
    isDark = theme === 'dark';
    const bgHex = isDark ? 0x1a1410 : 0x6b5340;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 16, 40);
    deskMat.color.setHex(isDark ? 0x2a3d34 : 0x3d5a4c);
    railMat.color.setHex(isDark ? 0x475569 : 0x94a3b8);
    hemiLight.intensity = isDark ? 1.18 : 1.3;
    keyLight.intensity = isDark ? 1.55 : 1.5;
  }

  function drawScope(chain, phase) {
    const w = scopeCanvas.width;
    const h = scopeCanvas.height;
    scopeCtx.fillStyle = '#07131f';
    scopeCtx.fillRect(0, 0, w, h);

    // Grid
    scopeCtx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    scopeCtx.lineWidth = 1;
    for (let x = 32; x < w; x += 48) {
      scopeCtx.beginPath(); scopeCtx.moveTo(x, 38); scopeCtx.lineTo(x, h - 56); scopeCtx.stroke();
    }
    for (let y = 44; y <= h - 56; y += 38) {
      scopeCtx.beginPath(); scopeCtx.moveTo(18, y); scopeCtx.lineTo(w - 18, y); scopeCtx.stroke();
    }

    // Header
    scopeCtx.fillStyle = '#e2e8f0';
    scopeCtx.font = 'bold 20px ui-monospace, SFMono-Regular, monospace';
    scopeCtx.fillText(`ADC ${chain.adc.bits}-BIT (${chain.adc.levels} LVL)`, 18, 26);
    scopeCtx.fillStyle = '#38bdf8';
    scopeCtx.fillText(`${chain.conditionedVoltage.toFixed(2)}V`, w - 110, 26);

    const { analog, quantized } = generateWaveformSamples(
      chain.conditionedVoltage,
      chain.adc.bits,
      chain.filterEnabled,
      phase,
      46,
    );
    const padL = 20, padR = 20, topY = 44, botY = h - 62;
    const spanX = w - padL - padR;
    const spanY = botY - topY;
    const toY = (v) => botY - (v / V_REF) * spanY;

    // Analog curve (cyan)
    scopeCtx.strokeStyle = '#38bdf8';
    scopeCtx.lineWidth = 2.5;
    scopeCtx.beginPath();
    analog.forEach((v, idx) => {
      const x = padL + (idx / (analog.length - 1)) * spanX;
      const y = toY(v);
      if (idx === 0) scopeCtx.moveTo(x, y);
      else scopeCtx.lineTo(x, y);
    });
    scopeCtx.stroke();

    // Quantized stepped wave (emerald)
    scopeCtx.strokeStyle = '#34d399';
    scopeCtx.lineWidth = 3;
    scopeCtx.beginPath();
    quantized.forEach((v, idx) => {
      const x = padL + (idx / (quantized.length - 1)) * spanX;
      const y = toY(v);
      if (idx === 0) {
        scopeCtx.moveTo(x, y);
      } else {
        const prevY = toY(quantized[idx - 1]);
        scopeCtx.lineTo(x, prevY);
        scopeCtx.lineTo(x, y);
      }
    });
    scopeCtx.stroke();

    // Footer binary readout
    scopeCtx.fillStyle = '#0f172a';
    scopeCtx.fillRect(14, h - 50, w - 28, 38);
    scopeCtx.fillStyle = '#34d399';
    scopeCtx.font = 'bold 21px ui-monospace, SFMono-Regular, monospace';
    scopeCtx.fillText(`BIN ${chain.adc.binary}`, 24, h - 24);
    scopeCtx.fillStyle = '#fbbf24';
    scopeCtx.fillText(`#${chain.adc.code}`, w - 115, h - 24);

    scopeTex.needsUpdate = true;
  }

  function updateState(state) {
    currentState = state;
    currentChain = evaluateSignalChain(state);
    for (const id of Object.keys(stimRigs)) {
      stimRigs[id].visible = id === state.sensorId;
      sensorModules[id].visible = id === state.sensorId;
    }
    for (const id of Object.keys(stageRings)) {
      stageRings[id].material.opacity = id === state.selectedStage ? 0.85 : 0.22;
    }

    // Update 12 binary LEDs
    const binPadded = currentChain.adc.binary.padStart(12, '0');
    const activeStart = 12 - currentChain.adc.bits;
    for (let i = 0; i < 12; i++) {
      const mat = bitLeds[i].material;
      if (i < activeStart) {
        mat.color.setHex(0x0f172a);
        mat.emissiveIntensity = 0.0;
      } else if (binPadded[i] === '1') {
        mat.color.setHex(0x34d399);
        mat.emissive.setHex(0x10b981);
        mat.emissiveIntensity = 1.4;
      } else {
        mat.color.setHex(0x1e293b);
        mat.emissiveIntensity = 0.08;
      }
    }
    drawScope(currentChain, elapsed * 1.4);
  }

  let activePresetName = 'overview';
  let portraitMode = isPortrait();

  function setCameraPreset(presetName) {
    activePresetName = presetName || 'overview';
    const map = cameraMap();
    const p = map[activePresetName] || map.overview;
    camGoal.pos.set(...p.pos);
    camGoal.target.set(...p.target);
    camGoal.active = true;
    applyPortraitRoll();
  }

  function applyPortraitRoll() {
    const rolled = isPortrait() && activePresetName === 'overview';
    camera.up.set(rolled ? 1 : 0, rolled ? 0 : 1, 0);
  }

  // Animation loop with real deltaTime & document.hidden pause
  let lastTime = performance.now();
  let rafId = 0;

  function animate(now) {
    rafId = requestAnimationFrame(animate);
    if (document.hidden) {
      lastTime = now;
      return;
    }
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsed += dt;

    if (camGoal.active) {
      const k = 1 - Math.exp(-dt * 5.2);
      camera.position.lerp(camGoal.pos, k);
      controls.target.lerp(camGoal.target, k);
      if (camera.position.distanceTo(camGoal.pos) < 0.03 && controls.target.distanceTo(camGoal.target) < 0.03) {
        camGoal.active = false;
      }
    }
    controls.update();
    if (scene.fog && scene.fog.isFog) {
      const d = camera.position.distanceTo(controls.target);
      scene.fog.near = Math.max(12, d * 1.15);
      scene.fog.far = Math.max(28, d * 2.45);
    }

    if (currentState && currentChain) {
      // Smooth X-Ray open/close
      const targetXray = currentState.xray ? 1 : 0;
      xrayProgress += (targetXray - xrayProgress) * Math.min(1, dt * 7);

      // X-Ray animations per sensor
      ldrCap.position.y = 0.64 + xrayProgress * 0.95;
      ldrCap.material.opacity = 0.06 * (1 - xrayProgress * 0.6);

      ntcShell.position.y = 0.92 + xrayProgress * 0.95;
      ntcShell.material.opacity = 0.92 * (1 - xrayProgress * 0.72);

      // Slide the cans forward off the transducers instead of lifting them into the air.
      ultraCans.position.x = -xrayProgress * 0.22;
      ultraCans.position.y = xrayProgress * 0.42;
      ultraCans.traverse((obj) => {
        if (obj.isMesh && obj.material) {
          obj.material.transparent = true;
          obj.material.opacity = 1 - xrayProgress * 0.72;
        }
      });

      vocMeshCap.position.y = 0.68 + xrayProgress * 0.95;
      vocMeshCap.material.opacity = 0.86 * (1 - xrayProgress * 0.65);

      memsLid.position.y = 0.56 + xrayProgress * 0.85;
      memsLid.material.opacity = 0.94 * (1 - xrayProgress * 0.65);

      // Sensor-specific live physics animations
      const sid = currentState.sensorId;
      const val = currentChain.value;
      const spec = currentChain.spec;
      const norm = (val - spec.min) / (spec.max - spec.min);

      if (sid === 'ldr') {
        lampBulbMat.emissiveIntensity = 0.15 + norm * 2.4;
        lightConeMat.opacity = 0.04 + norm * 0.28;
        ldrTrackMat.emissiveIntensity = 0.18 + norm * 1.1;
        const speed = 0.4 + norm * 2.4;
        for (const dot of photonDots) {
          const p = (dot.userData.phase + elapsed * speed * 0.45) % 1;
          dot.position.set(0.28 + p * 2.75, 1.4 - p * 0.68, dot.userData.offsetZ);
          dot.visible = norm > 0.03;
        }
        for (const c of ldrCarriers) {
          const p = (c.userData.phase + elapsed * speed * 0.65) % 1;
          c.position.set(-0.32 + p * 0.64, 0.73, c.userData.lane);
        }
      } else if (sid === 'ntc') {
        const hotColor = new THREE.Color().setHSL(0.62 - norm * 0.60, 0.88, 0.52);
        heatCoilMat.color.copy(hotColor);
        heatCoilMat.emissive.copy(hotColor);
        heatCoilMat.emissiveIntensity = 0.35 + norm * 1.3;
        ntcCoreMat.emissiveIntensity = 0.25 + norm * 1.2;
        ntcCoreMat.emissiveIntensity = 0.3 + norm * 1.1;
        ntcCore.rotation.y += dt * (0.5 + norm * 3.5);
        heatWaveMat.color.copy(hotColor);
        for (const w of heatWaves) {
          const p = (w.userData.phase + elapsed * (0.35 + norm * 0.8)) % 1;
          w.position.set(0.45 + p * 2.45, 0.55 + Math.sin(p * Math.PI * 3 + elapsed * 3) * 0.16, w.userData.z);
        }
      } else if (sid === 'ultrasonic') {
        // Closer distance = plate closer to sensor (+x)
        const plateX = 0.85 - norm * 1.75;
        obstacleGroup.position.x = plateX;
        const sensorFaceX = 2.95; // relative to stimRoot
        for (const r of sonarOutRings) {
          const p = (r.userData.phase + elapsed * 0.9) % 1;
          r.position.set(sensorFaceX - p * (sensorFaceX - plateX), 0.76, -0.32);
          const sc = 0.6 + p * 1.6;
          r.scale.set(sc, sc, 1);
          r.material.opacity = (1 - p) * 0.75;
        }
        for (const r of sonarInRings) {
          const p = (r.userData.phase + elapsed * 0.9) % 1;
          r.position.set(plateX + p * (sensorFaceX - plateX), 0.76, 0.32);
          const sc = 0.7 + p * 1.4;
          r.scale.set(sc, sc, 1);
          r.material.opacity = (1 - p) * 0.7;
        }
      } else if (sid === 'voc') {
        const visibleCount = Math.max(2, Math.round(norm * vocMolecules.length));
        vocMolecules.forEach((m, idx) => {
          m.visible = idx < visibleCount;
          const p = (m.userData.phase + elapsed * (0.28 + norm * 0.38)) % 1;
          m.position.set(
            0.2 + p * 2.85,
            0.92 + Math.sin(p * Math.PI * 2 + m.userData.seed) * 0.28,
            Math.cos(p * Math.PI * 2 + m.userData.seed) * 0.36,
          );
        });
        heaterCoil.material.emissiveIntensity = 1.0 + Math.sin(elapsed * 5) * 0.25;
      } else if (sid === 'mems') {
        const rad = (val * Math.PI) / 180;
        tiltDeck.rotation.z = -rad * 0.75;
        levelBubble.position.x = Math.sin(rad) * 0.45;
        // Proof mass shifts laterally inside MEMS comb capacitors
        memsProofMass.position.x = Math.sin(rad) * 0.16;
      }

      // Signal flow pulses along bus
      const sigSpeed = 0.45 + (currentChain.conditionedVoltage / V_REF) * 1.1;
      for (const p of analogPulses) {
        const prog = (p.userData.phase + elapsed * sigSpeed) % 1;
        p.position.x = (STAGE_X.sensor + 1.2) + prog * ((STAGE_X.adc - 1.2) - (STAGE_X.sensor + 1.2));
        p.position.z = Math.sin(prog * Math.PI * 4 + elapsed * 4) * 0.14;
      }
      for (const d of digitalPulses) {
        const prog = (d.userData.phase + elapsed * 0.85) % 1;
        d.position.x = (STAGE_X.adc + 1.2) + prog * ((STAGE_X.actuator - 1.2) - (STAGE_X.adc + 1.2));
        d.position.z = d.userData.lane;
      }

      // Actuators reaction
      const triggered = currentChain.trigger.triggered;
      const actType = currentChain.trigger.actuator;
      statusLedMat.color.setHex(triggered ? 0xf59e0b : 0x22c55e);
      statusLedMat.emissive.setHex(triggered ? 0xf59e0b : 0x22c55e);

      // Lamp
      const lampOn = triggered && actType === 'lamp';
      smartBulbMat.color.setHex(lampOn ? 0xfef08a : 0x64748b);
      smartBulbMat.emissiveIntensity = lampOn ? 2.2 : 0.05;
      lampHaloMat.opacity = lampOn ? 0.12 + Math.sin(elapsed * 5) * 0.03 : 0.0;

      // Buzzer / Beacon
      const buzzerOn = triggered && actType === 'buzzer';
      const blink = buzzerOn ? (0.6 + 0.4 * Math.sin(elapsed * 12)) : 0;
      beaconDomeMat.emissiveIntensity = buzzerOn ? 0.8 + blink * 1.6 : 0.08;
      alarmRingMat.opacity = buzzerOn ? (1 - ((elapsed * 2.2) % 1)) * 0.75 : 0.0;
      const rScale = 0.8 + ((elapsed * 2.2) % 1) * 1.5;
      alarmRing.scale.set(rScale, rScale, 1);

      // Fan
      const fanOn = triggered && actType === 'fan';
      fanRotor.rotation.z -= dt * (fanOn ? 14.0 : 0.6);

      // Throttled live oscilloscope redraw (~15 fps)
      scopeTimer += dt;
      if (scopeTimer >= 0.066) {
        scopeTimer = 0;
        drawScope(currentChain, elapsed * 1.6);
      }
    }

    renderer.render(scene, camera);
  }

  applyPortraitRoll();
  applyTheme(document.documentElement.dataset.theme || 'dark');
  rafId = requestAnimationFrame(animate);

  function handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    const nowPortrait = isPortrait();
    if (nowPortrait !== portraitMode) {
      portraitMode = nowPortrait;
      setCameraPreset(activePresetName);
    }
  }
  window.addEventListener('resize', handleResize);

  return {
    updateState,
    setCameraPreset,
    setTheme: applyTheme,
    dispose() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      if (pmremGen) pmremGen.dispose();
      renderer.dispose();
    },
  };
}
