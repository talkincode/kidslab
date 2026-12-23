import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

const CAMERA_PRESETS = {
  overview: { pos: new THREE.Vector3(1.15, 3.75, 9.65), target: new THREE.Vector3(1.35, 1.35, 0) },
  filter:   { pos: new THREE.Vector3(-1.25, 2.75, 5.45), target: new THREE.Vector3(-1.05, 1.45, 0) },
  micro:    { pos: new THREE.Vector3(0.35, 2.15, 3.75), target: new THREE.Vector3(0.25, 1.5, 0) },
  distill:  { pos: new THREE.Vector3(3.85, 2.7, 5.55), target: new THREE.Vector3(4.0, 1.42, 0) },
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function makeLabelSprite(text, theme = 'light') {
  const canvas = document.createElement('canvas');
  canvas.width = 360;
  canvas.height = 76;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;

  function draw(nextText, nextTheme) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const dark = nextTheme === 'dark';
    ctx.fillStyle = dark ? 'rgba(15, 27, 45, 0.88)' : 'rgba(255, 252, 245, 0.92)';
    ctx.strokeStyle = dark ? 'rgba(148, 210, 255, 0.72)' : 'rgba(23, 39, 64, 0.85)';
    ctx.lineWidth = 4;
    const r = 22;
    const x = 10;
    const y = 10;
    const w = canvas.width - 20;
    const h = canvas.height - 20;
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
    ctx.fillStyle = dark ? '#e8f5ff' : '#132238';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(nextText, canvas.width / 2, canvas.height / 2 + 1);
    tex.needsUpdate = true;
  }

  draw(text, theme);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.22, 0.26, 1);
  sprite.userData.redraw = draw;
  return sprite;
}

function waterColorForTurbidity(turbidityNtu, targetColor) {
  // 0 NTU -> crystal tropical aqua (#48d6f0), 96 NTU -> muddy brown (#805b34)
  const t = Math.max(0, Math.min(1, turbidityNtu / 95));
  const clearCol = new THREE.Color(0x46d4f0);
  const hazyCol = new THREE.Color(0x7fb59d);
  const mudCol = new THREE.Color(0x7d5935);
  if (t < 0.3) {
    targetColor.copy(clearCol).lerp(hazyCol, t / 0.3);
  } else {
    targetColor.copy(hazyCol).lerp(mudCol, (t - 0.3) / 0.7);
  }
  return targetColor;
}

export function createIslandWaterScene(canvas, { onInteract } = {}) {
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

  // Detect software WebGL (SwiftShader / llvmpipe) to optimize DPR & frame pacing
  let isSoftwareGL = false;
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const ren = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    if (/swiftshader|llvmpipe|software|mesa/i.test(ren)) isSoftwareGL = true;
  } catch { /* ignore */ }

  const dpr = isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xbce8f8);
  scene.fog = new THREE.Fog(0xbce8f8, 18, 46);

  // Subtle environment reflections for glass (skip expensive PMREM on software WebGL)
  if (!isSoftwareGL) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
  }

  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.copy(CAMERA_PRESETS.overview.pos);

  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(CAMERA_PRESETS.overview.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 2.6;
  controls.maxDistance = 15.5;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minPolarAngle = 0.22;
  controls.update();

  let userDragging = false;
  let needsControlsUpdate = false;
  let cameraAnim = null;

  controls.addEventListener('start', () => {
    userDragging = true;
    needsControlsUpdate = true;
    cameraAnim = null;
    if (onInteract) onInteract();
  });
  controls.addEventListener('end', () => {
    userDragging = false;
  });

  // =========================================================================
  // Lighting (warm tropical sun + sky hemisphere + soft campfire point light)
  // =========================================================================
  const hemiLight = new THREE.HemisphereLight(0xeef9ff, 0xd8b888, 1.05);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff4dd, 1.75);
  sunLight.position.set(8, 14, 9);
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x7be0ff, 0.65);
  rimLight.position.set(-9, 6, -6);
  scene.add(rimLight);

  const fireLight = new THREE.PointLight(0xff8a2b, 0, 5.5, 1.6);
  fireLight.position.set(2.55, 0.85, 0.1);
  scene.add(fireLight);

  // =========================================================================
  // Tropical Island Environment (ocean, sandbar, sun, palm trees, workbench)
  // =========================================================================
  const envGroup = new THREE.Group();
  scene.add(envGroup);

  // Sun / Moon disc
  const sunDiscMat = new THREE.MeshBasicMaterial({ color: 0xfff0a8 });
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(1.4, 24, 16), sunDiscMat);
  sunDisc.position.set(-11, 10.5, -22);
  envGroup.add(sunDisc);

  // Ocean plane with animated vertex waves
  const oceanGeo = new THREE.PlaneGeometry(76, 48, 18, 10);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanBaseY = new Float32Array(oceanGeo.attributes.position.count);
  for (let i = 0; i < oceanBaseY.length; i++) oceanBaseY[i] = 0;
  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x1ca7c9,
    roughness: 0.24,
    metalness: 0.12,
  });
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.set(0, -1.65, -14);
  envGroup.add(oceanMesh);

  // Warm sandy beach mound
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xebd3a2, roughness: 0.92, metalness: 0.02 });
  const sandBeach = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 13.5, 1.3, 36), sandMat);
  sandBeach.position.set(0, -1.75, 0.6);
  envGroup.add(sandBeach);

  // Decorative distant island silhouette
  const islandHill = new THREE.Mesh(
    new THREE.ConeGeometry(5.5, 2.8, 12),
    new THREE.MeshStandardMaterial({ color: 0x4ca66b, roughness: 0.9 })
  );
  islandHill.position.set(14, -0.6, -21);
  envGroup.add(islandHill);

  // Stylized tropical palm trees flanking the backdrop
  const palmLeaves = [];
  function createPalmTree(x, z, scale = 1, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, -1.15, z);
    g.scale.setScalar(scale);
    g.rotation.y = rotY;
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8b6240, roughness: 0.88 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f9b53, roughness: 0.65, side: THREE.DoubleSide });
    const cocoMat = new THREE.MeshStandardMaterial({ color: 0x5c3a1e, roughness: 0.78 });

    // Curved segmented trunk
    let curY = 0;
    let curX = 0;
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18 - i * 0.015, 0.22 - i * 0.015, 0.82, 8),
        trunkMat
      );
      seg.position.set(curX, curY + 0.38, 0);
      seg.rotation.z = -0.07 * (i + 1);
      g.add(seg);
      curX += Math.sin(0.07 * (i + 1)) * 0.75;
      curY += 0.75;
    }

    const crown = new THREE.Group();
    crown.position.set(curX, curY, 0);
    g.add(crown);

    for (let c = 0; c < 3; c++) {
      const ang = (c / 3) * Math.PI * 2;
      const coco = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), cocoMat);
      coco.position.set(Math.cos(ang) * 0.18, -0.1, Math.sin(ang) * 0.18);
      crown.add(coco);
    }

    for (let f = 0; f < 6; f++) {
      const ang = (f / 6) * Math.PI * 2;
      const frondGroup = new THREE.Group();
      frondGroup.rotation.y = ang;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.5, 4), leafMat);
      blade.scale.set(1, 1, 0.18);
      blade.rotation.z = -Math.PI * 0.62;
      blade.position.set(1.05, 0.18, 0);
      frondGroup.add(blade);
      crown.add(frondGroup);
      palmLeaves.push({ node: frondGroup, phase: f * 1.1 + x });
    }
    envGroup.add(g);
  }
  createPalmTree(-7.6, -5.2, 1.08, 0.4);
  createPalmTree(8.2, -5.8, 1.18, -0.8);

  // Wooden / bamboo workshop bench
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xb78452, roughness: 0.76, metalness: 0.04 });
  const bambooMat = new THREE.MeshStandardMaterial({ color: 0x9cb36b, roughness: 0.58, metalness: 0.05 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x6f4b2a, roughness: 0.82 });

  const benchGroup = new THREE.Group();
  scene.add(benchGroup);

  const tabletop = new THREE.Mesh(new RoundedBoxGeometry(10.8, 0.28, 3.2, 3, 0.06), woodMat);
  tabletop.position.set(0.35, 0.14, 0);
  benchGroup.add(tabletop);

  // Decorative bamboo trim rail
  const frontRail = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 10.9, 12), bambooMat);
  frontRail.rotation.z = Math.PI / 2;
  frontRail.position.set(0.35, 0.02, 1.56);
  benchGroup.add(frontRail);

  const legPositions = [[-4.5, -1.2], [5.2, -1.2], [-4.5, 1.2], [5.2, 1.2]];
  for (const [lx, lz] of legPositions) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.5, 10), bambooMat);
    leg.position.set(lx, -0.62, lz);
    benchGroup.add(leg);
  }

  // Shared glass materials (fast single-pass transparent physical/standard glass)
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xe6f8ff,
    transparent: true,
    opacity: 0.26,
    roughness: 0.08,
    metalness: 0.05,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const pipeGlassMat = new THREE.MeshStandardMaterial({
    color: 0xdff6ff,
    transparent: true,
    opacity: 0.34,
    roughness: 0.1,
    metalness: 0.05,
    depthWrite: false,
  });

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc89a4b, roughness: 0.38, metalness: 0.65 });

  // =========================================================================
  // STATION 1: Sedimentation Tank (x = -3.3)
  // =========================================================================
  const s1Group = new THREE.Group();
  s1Group.position.set(-3.3, 0.28, 0);
  scene.add(s1Group);

  const s1Base = new THREE.Mesh(new RoundedBoxGeometry(2.15, 0.14, 1.65, 2, 0.03), darkWoodMat);
  s1Base.position.y = 0.07;
  s1Group.add(s1Base);

  const s1RingMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
  const s1Ring = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.02, 32), s1RingMat);
  s1Ring.rotation.x = -Math.PI / 2;
  s1Ring.position.y = 0.145;
  s1Group.add(s1Ring);

  // Tank glass walls
  const tankW = 1.9, tankH = 1.95, tankD = 1.4;
  const tankGlass = new THREE.Mesh(new RoundedBoxGeometry(tankW, tankH, tankD, 2, 0.05), glassMat);
  tankGlass.position.y = 0.14 + tankH / 2;
  s1Group.add(tankGlass);

  // Top wooden/brass rim
  const rimBar1 = new THREE.Mesh(new THREE.BoxGeometry(tankW + 0.08, 0.07, tankD + 0.08), brassMat);
  rimBar1.position.y = 0.14 + tankH;
  // Make hollow rim feel by using 4 thin bars
  rimBar1.visible = false;
  const rimTopGroup = new THREE.Group();
  rimTopGroup.position.y = 0.14 + tankH;
  const rimF = new THREE.Mesh(new THREE.BoxGeometry(tankW + 0.06, 0.07, 0.07), brassMat);
  rimF.position.z = tankD / 2;
  const rimB = rimF.clone(); rimB.position.z = -tankD / 2;
  const rimL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, tankD + 0.06), brassMat);
  rimL.position.x = -tankW / 2;
  const rimR = rimL.clone(); rimR.position.x = tankW / 2;
  rimTopGroup.add(rimF, rimB, rimL, rimR);
  s1Group.add(rimTopGroup);

  // Bamboo inlet spout pouring raw water into tank 1
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.72, 10), bambooMat);
  spout.rotation.z = Math.PI * 0.42;
  spout.position.set(-1.12, 2.25, 0);
  s1Group.add(spout);

  // Water body inside tank 1
  const s1WaterMat = new THREE.MeshStandardMaterial({
    color: 0x7d5935,
    transparent: true,
    opacity: 0.74,
    roughness: 0.18,
    metalness: 0.05,
    depthWrite: false,
  });
  const s1Water = new THREE.Mesh(new THREE.BoxGeometry(tankW - 0.1, 1.48, tankD - 0.1), s1WaterMat);
  s1Water.position.y = 0.18 + 0.74;
  s1Group.add(s1Water);

  // Settled mud bed at bottom of tank 1 (scales in Y when sediment is active)
  const mudBedMat = new THREE.MeshStandardMaterial({ color: 0x5c3e20, roughness: 0.95 });
  const mudBed = new THREE.Mesh(new THREE.BoxGeometry(tankW - 0.12, 0.34, tankD - 0.12), mudBedMat);
  mudBed.position.y = 0.18;
  mudBed.scale.y = 0.05;
  s1Group.add(mudBed);

  // Instanced mud & sand particles in tank 1
  const MUD_COUNT = 120;
  const mudGeo = new THREE.DodecahedronGeometry(0.036, 0);
  const mudMat = new THREE.MeshStandardMaterial({ color: 0x6b4724, roughness: 0.9 });
  const mudInst = new THREE.InstancedMesh(mudGeo, mudMat, MUD_COUNT);
  s1Group.add(mudInst);
  const mudData = Array.from({ length: MUD_COUNT }, () => ({
    x: (Math.random() - 0.5) * (tankW - 0.28),
    y: 0.28 + Math.random() * 1.32,
    z: (Math.random() - 0.5) * (tankD - 0.26),
    vy: 0.16 + Math.random() * 0.22,
    phase: Math.random() * Math.PI * 2,
    scale: 0.65 + Math.random() * 0.95,
  }));

  // Floating leaves in tank 1
  const LEAF_COUNT = 14;
  const leafGeo = new THREE.BoxGeometry(0.16, 0.018, 0.08);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b8a3e, roughness: 0.7 });
  const leafInst = new THREE.InstancedMesh(leafGeo, leafMat, LEAF_COUNT);
  s1Group.add(leafInst);
  const leafData = Array.from({ length: LEAF_COUNT }, (_, i) => ({
    x: (Math.random() - 0.5) * (tankW - 0.4),
    z: (Math.random() - 0.5) * (tankD - 0.35),
    rot: Math.random() * Math.PI,
    phase: i * 0.7,
  }));

  // Alum floc shimmer particles
  const FLOC_COUNT = 36;
  const flocMat = new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0.85 });
  const flocInst = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.028, 0), flocMat, FLOC_COUNT);
  s1Group.add(flocInst);

  // =========================================================================
  // STATION 2: Multi-Layer Filter Tower (x = -0.1)
  // =========================================================================
  const s2Group = new THREE.Group();
  s2Group.position.set(-0.1, 0.28, 0);
  scene.add(s2Group);

  const s2RingMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
  const s2Ring = new THREE.Mesh(new THREE.RingGeometry(0.76, 0.86, 32), s2RingMat);
  s2Ring.rotation.x = -Math.PI / 2;
  s2Ring.position.y = 0.02;
  s2Group.add(s2Ring);

  // Bamboo tripod legs holding the filter column up above the filtrate beaker
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.55, 8), bambooMat);
    leg.position.set(Math.cos(ang) * 0.72, 1.27, Math.sin(ang) * 0.72);
    leg.rotation.z = Math.cos(ang) * 0.08;
    leg.rotation.x = -Math.sin(ang) * 0.08;
    s2Group.add(leg);
  }

  // Brass support collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.04, 10, 28), brassMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.05;
  s2Group.add(collar);

  // Filter cylinder glass shell
  const filterGlassMat = glassMat.clone();
  const filterGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 1.72, 28, 1, true), filterGlassMat);
  filterGlass.position.y = 1.92;
  s2Group.add(filterGlass);

  // Top glass funnel
  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.56, 0.34, 28, 1, true), filterGlassMat);
  funnel.position.y = 2.95;
  s2Group.add(funnel);

  // 4 Internal Filter Layers (bottom -> top: cotton, carbon, quartz sand, coarse pebbles)
  const cottonMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.92, transparent: true, opacity: 0.95 });
  const cottonLayer = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.24, 24), cottonMat);
  cottonLayer.position.y = 1.2;
  s2Group.add(cottonLayer);

  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x20252b, roughness: 0.88, transparent: true, opacity: 0.96 });
  const carbonLayer = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.36, 24), carbonMat);
  carbonLayer.position.y = 1.52;
  s2Group.add(carbonLayer);

  const sandLayerMat = new THREE.MeshStandardMaterial({ color: 0xd9be82, roughness: 0.9, transparent: true, opacity: 0.94 });
  const sandLayer = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.42, 24), sandLayerMat);
  sandLayer.position.y = 1.92;
  s2Group.add(sandLayer);

  // Coarse pebbles (instanced rounded stones on top of quartz sand)
  const PEBBLE_COUNT = 42;
  const pebbleGeo = new THREE.DodecahedronGeometry(0.085, 1);
  const pebbleMat = new THREE.MeshStandardMaterial({ color: 0x8e9296, roughness: 0.78, transparent: true, opacity: 0.96 });
  const pebbleInst = new THREE.InstancedMesh(pebbleGeo, pebbleMat, PEBBLE_COUNT);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < PEBBLE_COUNT; i++) {
    const r = Math.sqrt(Math.random()) * 0.41;
    const th = Math.random() * Math.PI * 2;
    dummy.position.set(Math.cos(th) * r, 2.18 + Math.random() * 0.3, Math.sin(th) * r);
    dummy.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    dummy.scale.set(0.9 + Math.random() * 0.5, 0.65 + Math.random() * 0.4, 0.9 + Math.random() * 0.5);
    dummy.updateMatrix();
    pebbleInst.setMatrixAt(i, dummy.matrix);
  }
  pebbleInst.instanceMatrix.needsUpdate = true;
  s2Group.add(pebbleInst);

  // Lower Filtrate Collector Beaker
  const beakerGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.48, 0.88, 24, 1, true), glassMat);
  beakerGlass.position.y = 0.44;
  s2Group.add(beakerGlass);

  const s2WaterMat = new THREE.MeshStandardMaterial({
    color: 0x46d4f0,
    transparent: true,
    opacity: 0.65,
    roughness: 0.12,
    depthWrite: false,
  });
  const s2Water = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.44, 0.62, 24), s2WaterMat);
  s2Water.position.y = 0.33;
  s2Group.add(s2Water);

  // Glowing Cyan-White Dissolved Salt Ions (Micro-Particle X-Ray View!)
  const ION_COUNT = 88;
  const ionGeo = new THREE.SphereGeometry(0.036, 10, 8);
  const ionMat = new THREE.MeshBasicMaterial({ color: 0x7ef9ff, transparent: true, opacity: 0.95 });
  const ionInst = new THREE.InstancedMesh(ionGeo, ionMat, ION_COUNT);
  s2Group.add(ionInst);
  const ionData = Array.from({ length: ION_COUNT }, () => ({
    r: 0.08 + Math.random() * 0.36,
    ang: Math.random() * Math.PI * 2,
    y: 0.12 + Math.random() * 2.75,
    speed: 0.55 + Math.random() * 0.55,
    spin: (Math.random() - 0.5) * 1.4,
  }));

  // Trapped mud specks resting on top of the pebbles when filter is active
  const TRAP_COUNT = 28;
  const trapInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.034, 0), mudMat, TRAP_COUNT);
  for (let i = 0; i < TRAP_COUNT; i++) {
    const r = Math.sqrt(Math.random()) * 0.4;
    const th = Math.random() * Math.PI * 2;
    dummy.position.set(Math.cos(th) * r, 2.48 + Math.random() * 0.12, Math.sin(th) * r);
    dummy.scale.setScalar(0.8 + Math.random() * 0.7);
    dummy.updateMatrix();
    trapInst.setMatrixAt(i, dummy.matrix);
  }
  trapInst.instanceMatrix.needsUpdate = true;
  s2Group.add(trapInst);

  // =========================================================================
  // STATION 3: Campfire / Thermal Distillation Rig (x = +3.3)
  // =========================================================================
  const s3Group = new THREE.Group();
  s3Group.position.set(3.3, 0.28, 0);
  scene.add(s3Group);

  // Left side: Burner / Campfire + Boiling Flask (local x = -0.75)
  const flaskX = -0.75;
  const cupX = 0.85;

  // Stone firepit ring
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x5c636b, roughness: 0.92 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13, 0), stoneMat);
    st.position.set(flaskX + Math.cos(a) * 0.44, 0.08, Math.sin(a) * 0.44);
    st.scale.set(1.1, 0.7, 1.0);
    s3Group.add(st);
  }

  // Glowing ember bed + animated flame cones
  const emberMat = new THREE.MeshBasicMaterial({ color: 0xff5a1f });
  const emberBed = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.09, 16), emberMat);
  emberBed.position.set(flaskX, 0.06, 0);
  s3Group.add(emberBed);

  const flameGroup = new THREE.Group();
  flameGroup.position.set(flaskX, 0.12, 0);
  const outerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.56, 10),
    new THREE.MeshBasicMaterial({ color: 0xff7b1c, transparent: true, opacity: 0.88 })
  );
  outerFlame.position.y = 0.26;
  const innerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.13, 0.36, 10),
    new THREE.MeshBasicMaterial({ color: 0xffe46b, transparent: true, opacity: 0.95 })
  );
  innerFlame.position.y = 0.2;
  flameGroup.add(outerFlame, innerFlame);
  s3Group.add(flameGroup);

  // Metal tripod stand holding boiling flask
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x353c45, roughness: 0.55, metalness: 0.65 });
  const tripodRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.028, 8, 24), ironMat);
  tripodRing.rotation.x = Math.PI / 2;
  tripodRing.position.set(flaskX, 0.68, 0);
  s3Group.add(tripodRing);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.72, 8), ironMat);
    leg.position.set(flaskX + Math.cos(a) * 0.44, 0.34, Math.sin(a) * 0.44);
    s3Group.add(leg);
  }

  // Boiling round-bottom glass flask
  const flaskBody = new THREE.Mesh(new THREE.SphereGeometry(0.58, 24, 20), glassMat);
  flaskBody.position.set(flaskX, 1.18, 0);
  s3Group.add(flaskBody);

  const flaskNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.68, 16, 1, true), glassMat);
  flaskNeck.position.set(flaskX, 1.98, 0);
  s3Group.add(flaskNeck);

  // Liquid inside boiling flask (lower hemisphere)
  const flaskWaterMat = new THREE.MeshStandardMaterial({
    color: 0x38c2e2,
    transparent: true,
    opacity: 0.68,
    roughness: 0.14,
    depthWrite: false,
  });
  const flaskWater = new THREE.Mesh(
    new THREE.SphereGeometry(0.52, 20, 14, 0, Math.PI * 2, Math.PI * 0.46, Math.PI * 0.54),
    flaskWaterMat
  );
  flaskWater.position.set(flaskX, 1.18, 0);
  s3Group.add(flaskWater);

  // Crystallized salt crust at bottom of boiling flask
  const saltCrustMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.55, metalness: 0.08 });
  const saltCrust = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.18, 0.14, 16), saltCrustMat);
  saltCrust.position.set(flaskX, 0.72, 0);
  saltCrust.visible = false;
  s3Group.add(saltCrust);

  // Swan-neck vapor tube & angled glass condenser
  const vaporCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(flaskX, 2.28, 0),
    new THREE.Vector3(flaskX + 0.18, 2.66, 0),
    new THREE.Vector3(flaskX + 0.68, 2.52, 0),
    new THREE.Vector3(cupX - 0.06, 1.54, 0),
    new THREE.Vector3(cupX, 1.24, 0),
  ]);
  const vaporTube = new THREE.Mesh(new THREE.TubeGeometry(vaporCurve, 28, 0.065, 10, false), pipeGlassMat);
  s3Group.add(vaporTube);

  // Cooling jacket sleeve around angled condenser section
  const condenserJacket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.135, 0.135, 1.08, 16, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0x70d8ff,
      transparent: true,
      opacity: 0.32,
      roughness: 0.1,
      depthWrite: false,
    })
  );
  condenserJacket.position.set(flaskX + 1.08, 2.04, 0);
  condenserJacket.rotation.z = 0.78;
  s3Group.add(condenserJacket);

  // Rising steam / vapor particles along vaporCurve
  const STEAM_COUNT = 52;
  const steamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.56, depthWrite: false });
  const steamInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 8, 6), steamMat, STEAM_COUNT);
  s3Group.add(steamInst);
  const steamData = Array.from({ length: STEAM_COUNT }, (_, i) => ({
    t: i / STEAM_COUNT,
    speed: 0.28 + Math.random() * 0.22,
    jitter: (Math.random() - 0.5) * 0.09,
    scale: 0.6 + Math.random() * 0.85,
  }));

  // Pure water droplets dripping from condenser tip into collection cup
  const DROP_COUNT = 14;
  const dropMat = new THREE.MeshStandardMaterial({ color: 0x74ecff, roughness: 0.06, metalness: 0.1 });
  const dropInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.038, 10, 8), dropMat, DROP_COUNT);
  s3Group.add(dropInst);
  const dropData = Array.from({ length: DROP_COUNT }, (_, i) => ({
    t: i / DROP_COUNT,
    speed: 1.05 + Math.random() * 0.25,
  }));

  // Right side: Final Pure Water Collection Cup (local x = +0.85)
  const cupGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.35, 0.96, 24, 1, true), glassMat);
  cupGlass.position.set(cupX, 0.48, 0);
  s3Group.add(cupGlass);

  const cupWaterMat = new THREE.MeshStandardMaterial({
    color: 0x46e0f5,
    transparent: true,
    opacity: 0.68,
    roughness: 0.08,
    depthWrite: false,
  });
  const cupWater = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.32, 0.72, 24), cupWaterMat);
  cupWater.position.set(cupX, 0.38, 0);
  s3Group.add(cupWater);

  // Final status halo ring beneath collection cup (emerald = drinkable, amber = clear-but-salty, red = turbid)
  const cupHaloMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
  const cupHalo = new THREE.Mesh(new THREE.RingGeometry(0.44, 0.56, 32), cupHaloMat);
  cupHalo.rotation.x = -Math.PI / 2;
  cupHalo.position.set(cupX, 0.015, 0);
  s3Group.add(cupHalo);

  // Salt ions inside final cup (only visible when microView is ON AND final water is still salty!)
  const CUP_ION_COUNT = 26;
  const cupIonInst = new THREE.InstancedMesh(ionGeo, ionMat, CUP_ION_COUNT);
  s3Group.add(cupIonInst);
  const cupIonData = Array.from({ length: CUP_ION_COUNT }, () => ({
    r: 0.05 + Math.random() * 0.24,
    ang: Math.random() * Math.PI * 2,
    y: 0.12 + Math.random() * 0.56,
    spin: (Math.random() - 0.5) * 1.8,
  }));

  // =========================================================================
  // Connecting Glass Pipes (1 -> 2 and 2 -> 3) + Flow Pulse Beads
  // =========================================================================
  const pipe12Curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.35, 1.56, 0),
    new THREE.Vector3(-1.55, 2.35, 0),
    new THREE.Vector3(-0.55, 3.22, 0),
    new THREE.Vector3(-0.1, 3.12, 0),
  ]);
  const pipe12 = new THREE.Mesh(new THREE.TubeGeometry(pipe12Curve, 24, 0.068, 10, false), pipeGlassMat);
  scene.add(pipe12);

  const pipe23Curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.4, 0.72, 0),
    new THREE.Vector3(1.25, 0.92, 0),
    new THREE.Vector3(1.82, 1.98, 0),
    new THREE.Vector3(2.55, 1.92, 0),
  ]);
  const pipe23 = new THREE.Mesh(new THREE.TubeGeometry(pipe23Curve, 24, 0.068, 10, false), pipeGlassMat);
  scene.add(pipe23);

  const FLOW_COUNT = 32;
  const flowMat = new THREE.MeshBasicMaterial({ color: 0x4fd8f5, transparent: true, opacity: 0.85 });
  const flowInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.048, 8, 6), flowMat, FLOW_COUNT);
  scene.add(flowInst);
  const flowOffsets = Array.from({ length: FLOW_COUNT }, (_, i) => i / (FLOW_COUNT / 2));

  // =========================================================================
  // Floating 3D Station Labels
  // =========================================================================
  const lbl1 = makeLabelSprite('1 · 沉淀池', 'light');
  lbl1.position.set(-3.3, 3.15, 0);
  const lbl2 = makeLabelSprite('2 · 多层过滤塔', 'light');
  lbl2.position.set(-0.1, 3.92, 0);
  const lbl3 = makeLabelSprite('3 · 加热蒸馏器', 'light');
  lbl3.position.set(2.55, 3.45, 0);
  const lbl4 = makeLabelSprite('成品收集杯', 'light');
  lbl4.position.set(4.15, 1.62, 0);
  scene.add(lbl1, lbl2, lbl3, lbl4);

  // =========================================================================
  // State & Animation Loop
  // =========================================================================
  let simResult = null;
  let themeMode = 'light';
  let labels = {
    s1: '1 · 沉淀池',
    s2: '2 · 多层过滤塔',
    s3: '3 · 加热蒸馏器',
    cup: '成品收集杯',
  };
  let flowBoost = 0; // boosted temporarily when user clicks "Run Pipeline"

  const tmpColor = new THREE.Color();
  const tmpVec = new THREE.Vector3();

  function applyResult(result) {
    simResult = result;
    if (!result) return;
    const { state, raw, afterSediment, afterFilter, afterDistill, final } = result;

    // Station status rings
    s1RingMat.color.setHex(state.sediment ? 0x10b981 : 0x64748b);
    s2RingMat.color.setHex(state.filter ? 0x10b981 : 0x64748b);

    // Tank 1 water color
    const s1Turb = state.sediment ? afterSediment.turbidityNtu : raw.turbidityNtu;
    waterColorForTurbidity(s1Turb, tmpColor);
    s1WaterMat.color.copy(tmpColor);
    s1WaterMat.opacity = 0.56 + Math.min(0.32, s1Turb / 240);

    // Tank 2 filtrate water color
    const s2Turb = state.filter ? afterFilter.turbidityNtu : s1Turb;
    waterColorForTurbidity(s2Turb, tmpColor);
    s2WaterMat.color.copy(tmpColor);
    s2WaterMat.opacity = 0.52 + Math.min(0.34, s2Turb / 240);

    // Filter tower layers visibility & microView X-ray translucency
    const xray = state.microView;
    filterGlassMat.opacity = xray ? 0.16 : 0.28;
    cottonLayer.visible = state.filter;
    sandLayer.visible = state.filter;
    pebbleInst.visible = state.filter;
    carbonLayer.visible = state.filter;

    cottonMat.opacity = xray ? 0.42 : 0.94;
    sandLayerMat.opacity = xray ? 0.36 : 0.92;
    pebbleMat.opacity = xray ? 0.45 : 0.95;

    if (state.filter && state.carbon) {
      carbonMat.color.setHex(0x1f242a);
      carbonMat.opacity = xray ? 0.42 : 0.96;
      carbonLayer.scale.set(1, 1, 1);
    } else if (state.filter && !state.carbon) {
      carbonMat.color.setHex(0x94a3b8);
      carbonMat.opacity = 0.18;
      carbonLayer.scale.set(0.82, 0.45, 0.82);
    }

    trapInst.visible = state.filter && s1Turb > 10;

    // Distillation flask water & salt crust
    waterColorForTurbidity(s2Turb, tmpColor);
    flaskWaterMat.color.copy(tmpColor);
    flameGroup.visible = state.distill;
    emberMat.color.setHex(state.distill ? 0xff5a1f : 0x3b3f45);
    fireLight.intensity = state.distill ? 2.2 : 0;

    const hasSaltCrust = state.distill && afterDistill.saltCrystallizedG > 1;
    saltCrust.visible = hasSaltCrust;
    if (hasSaltCrust) {
      const crustScale = Math.min(1.25, 0.45 + afterDistill.saltCrystallizedG / 35);
      saltCrust.scale.set(crustScale, crustScale, crustScale);
      saltCrustMat.color.setHex(afterDistill.scalingRisk ? 0xb5956b : 0xf7fbff);
    } else if (state.distill && afterDistill.scalingRisk) {
      saltCrust.visible = true;
      saltCrust.scale.set(0.95, 0.85, 0.95);
      saltCrustMat.color.setHex(0x8d673e);
    }

    // Final collection cup water & halo
    waterColorForTurbidity(final.turbidityNtu, tmpColor);
    cupWaterMat.color.copy(tmpColor);
    cupWaterMat.opacity = 0.56 + Math.min(0.32, final.turbidityNtu / 240);

    if (final.drinkable) {
      cupHaloMat.color.setHex(0x10b981);
    } else if (final.verdictKey === 'clear_but_salty' || final.verdictKey === 'clear_but_odor') {
      cupHaloMat.color.setHex(0xf59e0b);
    } else {
      cupHaloMat.color.setHex(0xef4444);
    }

    // Flow beads tint
    flowMat.color.setHex(s1Turb > 35 ? 0xb58d5e : 0x56dcf5);
  }

  function setTheme(nextTheme) {
    themeMode = nextTheme === 'dark' ? 'dark' : 'light';
    const dark = themeMode === 'dark';
    const bgHex = dark ? 0x0d1c30 : 0xbce8f8;
    scene.background.setHex(bgHex);
    scene.fog.color.setHex(bgHex);
    hemiLight.intensity = dark ? 0.55 : 1.05;
    sunLight.intensity = dark ? 0.75 : 1.75;
    sunLight.color.setHex(dark ? 0x9ecaff : 0xfff4dd);
    sunDiscMat.color.setHex(dark ? 0xdbeeff : 0xfff0a8);
    oceanMat.color.setHex(dark ? 0x0e4766 : 0x1ca7c9);
    sandMat.color.setHex(dark ? 0x7c6e58 : 0xebd3a2);
    setLabels(labels);
  }

  function setLabels(nextLabels) {
    labels = { ...labels, ...nextLabels };
    lbl1.userData.redraw(labels.s1, themeMode);
    lbl2.userData.redraw(labels.s2, themeMode);
    lbl3.userData.redraw(labels.s3, themeMode);
    lbl4.userData.redraw(labels.cup, themeMode);
  }

  function setView(viewName, { instant = false } = {}) {
    const preset = CAMERA_PRESETS[viewName] || CAMERA_PRESETS.overview;
    if (instant) {
      camera.position.copy(preset.pos);
      controls.target.copy(preset.target);
      controls.update();
      cameraAnim = null;
      return;
    }
    cameraAnim = {
      startPos: camera.position.clone(),
      endPos: preset.pos.clone(),
      startTarget: controls.target.clone(),
      endTarget: preset.target.clone(),
      t: 0,
      dur: 0.72,
    };
  }

  function triggerFlow() {
    flowBoost = 3.2;
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  window.addEventListener('resize', resize);

  // Main animation loop with software-WebGL throttling & tab visibility pause
  let rafId = 0;
  let lastNow = performance.now();
  let elapsed = 0;
  let accFrameMs = 0;
  let slowFrameDetected = isSoftwareGL;

  function stepAnimation(dt) {
    elapsed += dt;
    if (flowBoost > 0) flowBoost = Math.max(0, flowBoost - dt);
    const speedMul = 1 + flowBoost * 0.65;

    // Gentle ocean wave undulation
    const posAttr = oceanGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const ox = posAttr.getX(i);
      const oz = posAttr.getZ(i);
      posAttr.setY(i, Math.sin(ox * 0.25 + elapsed * 1.3) * 0.14 + Math.cos(oz * 0.3 + elapsed * 0.9) * 0.1);
    }
    posAttr.needsUpdate = true;

    // Palm fronds gentle tropical breeze
    for (const p of palmLeaves) {
      p.node.rotation.z = Math.sin(elapsed * 1.35 + p.phase) * 0.045;
    }

    if (simResult) {
      const { state, raw, afterFilter, final } = simResult;

      // 1. Sedimentation tank mud particles & mud bed
      const targetBedScale = state.sediment
        ? (raw.turbidityNtu > 30 ? (state.alum ? 1.1 : 0.85) : 0.12)
        : 0.06;
      mudBed.scale.y = lerp(mudBed.scale.y, targetBedScale, Math.min(1, dt * 3));
      mudBed.position.y = 0.18 + mudBed.scale.y * 0.16;

      const showMud = raw.turbidityNtu > 15;
      mudInst.visible = showMud;
      if (showMud) {
        const settleFloor = 0.24 + mudBed.scale.y * 0.28;
        for (let i = 0; i < MUD_COUNT; i++) {
          const p = mudData[i];
          if (state.sediment) {
            // Settle downward towards floor (faster with alum)
            const rate = state.alum ? 1.9 : 0.95;
            p.y = Math.max(settleFloor + (i % 5) * 0.025, p.y - p.vy * rate * dt * speedMul);
            // Small fraction slowly re-enters from inlet stream
            if (flowBoost > 0.8 && i % 9 === 0 && p.y <= settleFloor + 0.08) {
              p.y = 1.48;
            }
          } else {
            // Turbulent swirling in suspension
            p.y += Math.sin(elapsed * 1.6 + p.phase) * 0.18 * dt;
            if (p.y < 0.3) p.y = 0.35 + Math.random() * 1.1;
            if (p.y > 1.56) p.y = 1.52;
          }
          dummy.position.set(
            p.x + Math.sin(elapsed * 0.9 + p.phase) * (state.sediment ? 0.015 : 0.06),
            p.y,
            p.z + Math.cos(elapsed * 0.8 + p.phase) * (state.sediment ? 0.015 : 0.06)
          );
          dummy.rotation.set(elapsed * 0.4 + p.phase, p.phase, 0);
          dummy.scale.setScalar(p.scale);
          dummy.updateMatrix();
          mudInst.setMatrixAt(i, dummy.matrix);
        }
        mudInst.instanceMatrix.needsUpdate = true;
      }

      // Floating leaves in tank 1
      const showLeaves = raw.hasLeaves && !state.sediment;
      leafInst.visible = showLeaves;
      if (showLeaves) {
        for (let i = 0; i < LEAF_COUNT; i++) {
          const l = leafData[i];
          dummy.position.set(
            l.x + Math.sin(elapsed * 0.8 + l.phase) * 0.05,
            1.64 + Math.sin(elapsed * 2.1 + l.phase) * 0.015,
            l.z + Math.cos(elapsed * 0.7 + l.phase) * 0.04
          );
          dummy.rotation.set(0, l.rot + elapsed * 0.2, Math.sin(elapsed + l.phase) * 0.08);
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          leafInst.setMatrixAt(i, dummy.matrix);
        }
        leafInst.instanceMatrix.needsUpdate = true;
      }

      // Alum floc particles
      const showAlum = state.sediment && state.alum;
      flocInst.visible = showAlum;
      if (showAlum) {
        for (let i = 0; i < FLOC_COUNT; i++) {
          const p = mudData[i];
          const fy = 1.55 - ((elapsed * 0.55 + i * 0.13) % 1.25);
          dummy.position.set(p.x * 0.85, fy, p.z * 0.85);
          dummy.rotation.set(elapsed, i, 0);
          dummy.scale.setScalar(0.85 + Math.sin(elapsed * 4 + i) * 0.2);
          dummy.updateMatrix();
          flocInst.setMatrixAt(i, dummy.matrix);
        }
        flocInst.instanceMatrix.needsUpdate = true;
      }

      // 2. Micro-Particle X-Ray View: Glowing salt ions passing unimpeded through Filter Tower!
      const hasSaltInFilter = afterFilter.saltPpm > 500;
      const showFilterIons = hasSaltInFilter && (state.microView || flowBoost > 0.2);
      ionInst.visible = showFilterIons;
      if (showFilterIons) {
        ionMat.opacity = state.microView ? 0.96 : 0.42;
        for (let i = 0; i < ION_COUNT; i++) {
          const p = ionData[i];
          p.y -= p.speed * dt * speedMul;
          if (p.y < 0.12) p.y = 2.86;
          p.ang += p.spin * dt;
          const rad = p.y < 0.9 ? p.r * 0.85 : p.r;
          dummy.position.set(Math.cos(p.ang) * rad, p.y, Math.sin(p.ang) * rad);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(state.microView ? 1.15 : 0.78);
          dummy.updateMatrix();
          ionInst.setMatrixAt(i, dummy.matrix);
        }
        ionInst.instanceMatrix.needsUpdate = true;
      }

      // 3. Distillation campfire flicker, steam vapor & pure water droplets
      if (state.distill) {
        const flick = 0.88 + Math.sin(elapsed * 18) * 0.12 + Math.cos(elapsed * 29) * 0.08;
        outerFlame.scale.set(1, flick, 1);
        innerFlame.scale.set(1, 0.9 + Math.cos(elapsed * 23) * 0.15, 1);
        fireLight.intensity = 1.9 + flick * 0.6;
      }

      steamInst.visible = state.distill;
      if (state.distill) {
        for (let i = 0; i < STEAM_COUNT; i++) {
          const p = steamData[i];
          p.t = (p.t + p.speed * dt * speedMul) % 1;
          vaporCurve.getPoint(p.t, tmpVec);
          dummy.position.set(
            tmpVec.x + Math.sin(elapsed * 3 + i) * 0.03,
            tmpVec.y + p.jitter * 0.4,
            tmpVec.z + Math.cos(elapsed * 2.5 + i) * 0.03
          );
          const puffScale = p.scale * (0.65 + Math.sin(p.t * Math.PI) * 0.75);
          dummy.scale.setScalar(puffScale);
          dummy.updateMatrix();
          steamInst.setMatrixAt(i, dummy.matrix);
        }
        steamInst.instanceMatrix.needsUpdate = true;
      }

      dropInst.visible = state.distill;
      if (state.distill) {
        for (let i = 0; i < DROP_COUNT; i++) {
          const d = dropData[i];
          d.t = (d.t + d.speed * dt * speedMul) % 1;
          const dy = 1.24 - d.t * d.t * 0.62;
          dummy.position.set(cupX, dy, 0);
          dummy.scale.set(0.85, 1.35, 0.85);
          dummy.updateMatrix();
          dropInst.setMatrixAt(i, dummy.matrix);
        }
        dropInst.instanceMatrix.needsUpdate = true;
      }

      // Salt ions inside final cup when microView ON and water is still salty
      const showCupIons = state.microView && !final.freshEnough;
      cupIonInst.visible = showCupIons;
      if (showCupIons) {
        for (let i = 0; i < CUP_ION_COUNT; i++) {
          const p = cupIonData[i];
          p.ang += p.spin * dt;
          dummy.position.set(
            cupX + Math.cos(p.ang) * p.r,
            p.y + Math.sin(elapsed * 2 + i) * 0.03,
            Math.sin(p.ang) * p.r
          );
          dummy.scale.setScalar(1.05);
          dummy.updateMatrix();
          cupIonInst.setMatrixAt(i, dummy.matrix);
        }
        cupIonInst.instanceMatrix.needsUpdate = true;
      }

      // Pipe flow beads
      for (let i = 0; i < FLOW_COUNT; i++) {
        const isFirst = i < FLOW_COUNT / 2;
        const curve = isFirst ? pipe12Curve : pipe23Curve;
        const t = (flowOffsets[i] + elapsed * 0.42 * speedMul) % 1;
        curve.getPoint(t, tmpVec);
        dummy.position.copy(tmpVec);
        dummy.scale.setScalar(flowBoost > 0.2 ? 1.18 : 0.82);
        dummy.updateMatrix();
        flowInst.setMatrixAt(i, dummy.matrix);
      }
      flowInst.instanceMatrix.needsUpdate = true;
    }

    // Smooth camera preset lerp
    if (cameraAnim) {
      cameraAnim.t = Math.min(1, cameraAnim.t + dt / cameraAnim.dur);
      const ease = 1 - Math.pow(1 - cameraAnim.t, 3);
      camera.position.lerpVectors(cameraAnim.startPos, cameraAnim.endPos, ease);
      controls.target.lerpVectors(cameraAnim.startTarget, cameraAnim.endTarget, ease);
      controls.update();
      if (cameraAnim.t >= 1) cameraAnim = null;
    } else if (userDragging || needsControlsUpdate) {
      const before = camera.position.clone();
      controls.update();
      if (!userDragging && camera.position.distanceToSquared(before) < 1e-8) {
        needsControlsUpdate = false;
      }
    }
  }

  function animate(now) {
    rafId = requestAnimationFrame(animate);
    if (document.hidden) {
      lastNow = now;
      return;
    }
    const rawMs = now - lastNow;
    if (rawMs > 48) slowFrameDetected = true;
    if (slowFrameDetected) {
      accFrameMs += rawMs;
      if (accFrameMs < 65) {
        lastNow = now;
        return;
      }
      const dt = Math.min(0.05, accFrameMs / 1000);
      accFrameMs = 0;
      lastNow = now;
      stepAnimation(dt);
      renderer.render(scene, camera);
      return;
    }
    lastNow = now;
    const dt = Math.min(0.05, rawMs / 1000);
    stepAnimation(dt);
    renderer.render(scene, camera);
  }

  function onVisibilityChange() {
    if (!document.hidden) {
      lastNow = performance.now();
    }
  }
  document.addEventListener('visibilitychange', onVisibilityChange);

  // Initial render
  renderer.render(scene, camera);
  rafId = requestAnimationFrame(animate);

  return {
    applyResult,
    setTheme,
    setLabels,
    setView,
    triggerFlow,
    dispose() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      controls.dispose();
      renderer.dispose();
    },
  };
}
