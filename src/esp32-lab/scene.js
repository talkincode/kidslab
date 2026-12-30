import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { GPIO_PINS, computeTelemetry } from './model.mjs';

const PIN_COLORS = {
  power: 0xef4444,
  adc: 0x10b981,
  pwm: 0x06b6d4,
  i2c: 0x8b5cf6,
  spi: 0xf59e0b,
  uart: 0xec4899,
};

const CAMERAS = {
  overview: { pos: [2.2, 8.8, 11.6], target: [1.5, 0.35, -0.2] },
  xray:     { pos: [1.75, 4.5, 2.1], target: [0.8, 0.6, -1.25] },
  gpio:     { pos: [2.3, 8.4, 10.0], target: [2.1, 0.3, 0.0] },
  wifi:     { pos: [0.9, 6.6, 3.4], target: [-0.9, 0.6, -2.0] },
};

// Portrait phones: pull back and centre so the whole bench fits the narrow width
const PORTRAIT_CAMERAS = {
  overview: { pos: [0.0, 19.5, 24.5], target: [0.0, 0.2, -0.3] },
  xray:     { pos: [0.4, 8.4, 4.4], target: [0.0, 0.55, -1.2] },
  gpio:     { pos: [0.2, 10.4, 12.6], target: [0.0, 0.3, 0.1] },
  wifi:     { pos: [-1.0, 14.5, 8.6], target: [-1.0, 0.5, -1.6] },
};

const PART_CAMERAS = {
  cpu:     { pos: [0.85, 3.6, 1.8], target: [-0.08, 0.62, -1.08] },
  rf:      { pos: [-0.9, 3.6, 1.1], target: [-0.2, 0.62, -1.55] },
  antenna: { pos: [-1.2, 3.5, 0.8], target: [-0.25, 0.62, -2.18] },
  memory:  { pos: [1.4, 3.6, 1.3], target: [0.45, 0.62, -1.15] },
  gpio:    { pos: [2.8, 4.0, 4.8], target: [0.6, 0.4, 0.35] },
  usb:     { pos: [1.4, 3.8, 5.6], target: [0.0, 0.4, 2.2] },
  sensor:  { pos: [-2.4, 4.2, 5.4], target: [-4.15, 0.45, 1.1] },
  led:     { pos: [2.8, 3.9, 5.3], target: [4.15, 0.45, 1.2] },
  fan:     { pos: [3.1, 4.2, 2.6], target: [4.25, 0.65, -1.7] },
  cloud:   { pos: [-2.2, 4.9, 2.9], target: [-4.25, 1.25, -2.15] },
};

function makeMatTexture(isDark) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d');
  ctx.fillStyle = isDark ? '#0f1c2e' : '#1b3b4b';
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle radial vignette
  const grad = ctx.createRadialGradient(512, 512, 120, 512, 512, 680);
  grad.addColorStop(0, isDark ? 'rgba(56,189,248,0.08)' : 'rgba(56,189,248,0.12)');
  grad.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Fine grid
  ctx.strokeStyle = isDark ? 'rgba(148,197,255,0.08)' : 'rgba(203,238,255,0.11)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 1024; i += 32) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 1024); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(1024, i); ctx.stroke();
  }
  // Major grid
  ctx.strokeStyle = isDark ? 'rgba(148,197,255,0.18)' : 'rgba(203,238,255,0.22)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i <= 1024; i += 128) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 1024); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(1024, i); ctx.stroke();
  }

  // Border frame & ruler markings
  ctx.strokeStyle = isDark ? 'rgba(56,189,248,0.35)' : 'rgba(125,211,252,0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(26, 26, 972, 972);

  ctx.fillStyle = isDark ? 'rgba(148,197,255,0.45)' : 'rgba(224,242,254,0.58)';
  ctx.font = 'bold 18px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('ESP32-DEVKIT WORKBENCH · 3.3V LOGIC · 2.4 GHz IoT', 46, 56);
  ctx.fillText('ESD SAFE MAT · 10mm GRID', 715, 982);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makePcbTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 2048;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 1024, 2048);
  g.addColorStop(0, '#10243a');
  g.addColorStop(0.5, '#0d1d30');
  g.addColorStop(1, '#0b1929');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 2048);

  for (let i = 0; i < 1400; i++) {
    const x = (i * 97.13) % 1024;
    const y = (i * 53.71) % 2048;
    ctx.fillStyle = i % 3 ? 'rgba(120,170,220,0.025)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(x, y, 3, 3);
  }

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const trace = (pts, color = '#1f4668', w = 6) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
  };
  for (let i = 0; i < 15; i++) {
    const y = 280 + i * 100;
    trace([[116, y], [280, y], [370, y - 32], [470, y - 32]], '#1d4263', 6);
    trace([[908, y], [744, y], [654, y - 32], [560, y - 32]], '#1d4263', 6);
    for (const x of [116, 908]) {
      ctx.fillStyle = '#c9a227';
      ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0b1929';
      ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
    }
  }
  trace([[470, 1760], [470, 1560], [430, 1520], [430, 1300]], '#23507a', 7);
  trace([[556, 1760], [556, 1560], [596, 1520], [596, 1300]], '#23507a', 7);
  trace([[300, 1700], [300, 1500], [340, 1460]], '#23507a', 6);
  trace([[724, 1700], [724, 1500], [684, 1460]], '#23507a', 6);
  ctx.fillStyle = '#b08d1e';
  for (let i = 0; i < 26; i++) {
    const x = 400 + ((i * 61) % 230);
    const y = 1330 + ((i * 37) % 420);
    ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
  }
  const passive = (x, y, horiz, body) => {
    ctx.save();
    ctx.translate(x, y);
    if (!horiz) ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#c8cdd6'; ctx.fillRect(-22, -9, 12, 18); ctx.fillRect(10, -9, 12, 18);
    ctx.fillStyle = body; ctx.fillRect(-11, -10, 22, 20);
    ctx.restore();
  };
  [[250, 1660, true, '#3b2f2f'], [300, 1600, false, '#7c5a2a'], [770, 1650, true, '#3b2f2f'],
   [724, 1590, false, '#7c5a2a'], [512, 1700, true, '#2b3a55'], [200, 1300, false, '#3b2f2f'],
   [830, 1300, false, '#3b2f2f']].forEach((p) => passive(...p));

  ctx.fillStyle = '#e6f0ff';
  ctx.font = 'bold 34px ui-monospace, monospace';
  ctx.textAlign = 'left';
  GPIO_PINS.filter((p) => p.side === 'left').forEach((p, i) => ctx.fillText(p.label, 152, 290 + i * 100));
  ctx.textAlign = 'right';
  GPIO_PINS.filter((p) => p.side === 'right').forEach((p, i) => ctx.fillText(p.label, 872, 290 + i * 100));

  ctx.fillStyle = '#f8fafc';
  ctx.beginPath(); ctx.moveTo(116, 246); ctx.lineTo(104, 226); ctx.lineTo(128, 226); ctx.closePath(); ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#a9cdf5';
  ctx.font = 'bold 46px ui-monospace, monospace';
  ctx.fillText('ESP32-DevKitC', 512, 1400);
  ctx.font = '26px ui-monospace, monospace';
  ctx.fillStyle = '#7fa6cf';
  ctx.fillText('ESP-WROOM-32 · 3V3 LOGIC', 512, 1442);
  ctx.fillStyle = '#dbeafe';
  ctx.font = 'bold 30px ui-monospace, monospace';
  ctx.fillText('EN', 284, 1852);
  ctx.fillText('BOOT', 740, 1852);
  ctx.font = '26px ui-monospace, monospace';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('USB-C  5V → 3.3V', 512, 1950);
  ctx.fillStyle = '#fca5a5';
  ctx.fillText('PWR', 320, 1930);
  ctx.fillStyle = '#93c5fd';
  ctx.fillText('IO2', 704, 1930);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeShieldTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0, '#cfd8e3');
  g.addColorStop(0.5, '#e2e8f0');
  g.addColorStop(1, '#b8c4d4');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle brushed lines
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  for (let y = 8; y < 512; y += 10) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
  }

  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, 464, 464);

  ctx.fillStyle = '#334155';
  ctx.textAlign = 'center';
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.fillText('ESP-WROOM-32', 256, 178);
  ctx.font = 'bold 28px ui-monospace, monospace';
  ctx.fillStyle = '#475569';
  ctx.fillText('Wi-Fi + BLE · 2.4 GHz', 256, 244);
  ctx.font = '24px ui-monospace, monospace';
  ctx.fillText('Dual-Core 240 MHz', 256, 304);
  ctx.fillText('4 MB Flash · 520 KB SRAM', 256, 356);

  // Wi-Fi wave emblem
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 6;
  for (let r = 20; r <= 52; r += 16) {
    ctx.beginPath();
    ctx.arc(256, 442, r, Math.PI * 1.2, Math.PI * 1.8);
    ctx.stroke();
  }
  ctx.fillStyle = '#0284c7';
  ctx.beginPath();
  ctx.arc(256, 446, 6, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeOledTexture(temp, light, sleeping) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#06121d';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = sleeping ? '#1e293b' : '#0ea5e9';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 120);
  if (sleeping) {
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 28px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SLEEP', 128, 74);
  } else {
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 34px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${temp.toFixed(0)}°C`, 18, 56);
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 26px ui-monospace, monospace';
    ctx.fillText(`LUX ${Math.round(light)}%`, 18, 102);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeShadowPlane(w, h, opacity = 0.28) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  g.addColorStop(0, `rgba(0,0,0,${opacity})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

export function createEsp32Scene(canvas, { onSelectPart } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const gl = renderer.getContext();
  const glRenderer = String(gl.getParameter(gl.RENDERER) || '');
  const isSoftware = /swiftshader|llvmpipe|software|mesa/i.test(glRenderer);
  if (isSoftware) document.documentElement.dataset.swgl = '1';

  renderer.setPixelRatio(isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();

  if (!isSoftware) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
  }

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
  camera.position.set(...CAMERAS.overview.pos);
  const startPortrait = (canvas.clientWidth || window.innerWidth) / (canvas.clientHeight || window.innerHeight) < 0.8;
  if (startPortrait) camera.position.set(...PORTRAIT_CAMERAS.overview.pos);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 2.6;
  controls.maxDistance = 34;
  controls.maxPolarAngle = Math.PI * 0.47;
  controls.target.set(...CAMERAS.overview.target);
  if (startPortrait) {
    controls.target.set(...PORTRAIT_CAMERAS.overview.target);
  }
  controls.update();

  // Lighting
  const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.95);
  scene.add(hemi);
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
  keyLight.position.set(6, 11, 7);
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0x7dd3fc, 0.65);
  fillLight.position.set(-8, 6, -5);
  scene.add(fillLight);
  const rimLight = new THREE.DirectionalLight(0xfde68a, 0.42);
  rimLight.position.set(3, 5, -9);
  scene.add(rimLight);

  // Workbench mat
  let matTex = makeMatTexture(document.documentElement.dataset.theme === 'dark');
  const matMaterial = new THREE.MeshStandardMaterial({
    map: matTex,
    roughness: 0.78,
    metalness: 0.05,
  });
  const workbench = new THREE.Mesh(new RoundedBoxGeometry(13.8, 0.16, 9.2, 4, 0.05), matMaterial);
  workbench.position.set(0, -0.08, -0.2);
  scene.add(workbench);

  // Subtle floor plane below mat
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x0b1220, roughness: 0.95, metalness: 0 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(50, 50), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.17;
  scene.add(floor);

  // Clickable parts registry
  const pickables = [];
  const partAnchors = new Map();
  function tagPart(obj, partId) {
    obj.traverse((child) => {
      if (child.isMesh) {
        child.userData.partId = partId;
        pickables.push(child);
      }
    });
    if (!partAnchors.has(partId)) partAnchors.set(partId, obj);
  }

  // ==================== ESP32-DevKit BOARD ====================
  const boardGroup = new THREE.Group();
  boardGroup.position.set(0, 0.18, 0.05);
  scene.add(boardGroup);

  const boardShadow = makeShadowPlane(4.2, 7.2, 0.36);
  boardShadow.position.set(0, -0.165, 0);
  boardGroup.add(boardShadow);

  // Main PCB
  const pcbTex = makePcbTexture();
  const pcbSideMat = new THREE.MeshStandardMaterial({ color: 0x0f2033, roughness: 0.6, metalness: 0.15 });
  const pcbTopMat = new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.52, metalness: 0.18 });
  const pcb = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 0.14, 5.7),
    [pcbSideMat, pcbSideMat, pcbTopMat, pcbSideMat, pcbSideMat, pcbSideMat],
  );
  boardGroup.add(pcb);

  // 4 brass mounting holes
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.28, metalness: 0.85 });
  [[-1.25, -2.62], [1.25, -2.62], [-1.25, 2.62], [1.25, 2.62]].forEach(([x, z]) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 10, 20), brassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, 0.075, z);
    boardGroup.add(ring);
  });

  // 30-Pin Gold GPIO Headers
  const gpioGroup = new THREE.Group();
  boardGroup.add(gpioGroup);
  const headerBlackMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55, metalness: 0.1 });
  [-1.24, 1.24].forEach((x) => {
    const strip = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.22, 4.3, 2, 0.03), headerBlackMat);
    strip.position.set(x, 0.18, 0.1);
    gpioGroup.add(strip);
  });

  const pinMeshes = [];
  const goldPinMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.22, metalness: 0.92 });
  GPIO_PINS.forEach((pin) => {
    const x = pin.side === 'left' ? -1.24 : 1.24;
    const z = -1.9 + pin.index * (3.95 / 14);
    const pinMesh = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 0.055), goldPinMat);
    pinMesh.position.set(x, 0.32, z);
    gpioGroup.add(pinMesh);

    const glowMat = new THREE.MeshStandardMaterial({
      color: PIN_COLORS[pin.groups[0]] || 0x38bdf8,
      emissive: PIN_COLORS[pin.groups[0]] || 0x38bdf8,
      emissiveIntensity: 0.15,
      transparent: true,
      opacity: 0.25,
      roughness: 0.3,
    });
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.09, 10), glowMat);
    collar.position.set(x, 0.31, z);
    gpioGroup.add(collar);
    pinMeshes.push({ pin, collar, glowMat, pos: new THREE.Vector3(x, 0.44, z) });
  });
  tagPart(gpioGroup, 'gpio');

  // ==================== ESP-WROOM-32 MODULE ====================
  const wroomGroup = new THREE.Group();
  wroomGroup.position.set(0, 0.11, -1.18);
  boardGroup.add(wroomGroup);

  const wroomPcbMat = new THREE.MeshStandardMaterial({ color: 0x162235, roughness: 0.55, metalness: 0.2 });
  const wroomPcb = new THREE.Mesh(new RoundedBoxGeometry(1.92, 0.1, 2.56, 2, 0.02), wroomPcbMat);
  wroomGroup.add(wroomPcb);

  // Golden PCB Meander Antenna (north end of WROOM)
  const antennaGroup = new THREE.Group();
  antennaGroup.position.set(0, 0.06, -1.0);
  wroomGroup.add(antennaGroup);
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.22,
    roughness: 0.25,
    metalness: 0.88,
  });
  // Keep-out substrate tint
  const keepout = new THREE.Mesh(
    new THREE.BoxGeometry(1.86, 0.02, 0.62),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 }),
  );
  antennaGroup.add(keepout);
  // Serpentine segments
  const meanderSegs = [
    [-0.72, 0, 0.08, 0.46],
    [-0.56, -0.2, 0.40, 0.08],
    [-0.40, 0, 0.08, 0.46],
    [-0.24, 0.2, 0.40, 0.08],
    [-0.08, 0, 0.08, 0.46],
    [0.08, -0.2, 0.40, 0.08],
    [0.24, 0, 0.08, 0.46],
    [0.40, 0.2, 0.40, 0.08],
    [0.56, 0, 0.08, 0.46],
    [0.68, -0.2, 0.30, 0.08],
  ];
  meanderSegs.forEach(([x, z, w, d]) => {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(w, 0.035, d), copperMat);
    seg.position.set(x, 0.025, z);
    antennaGroup.add(seg);
  });
  tagPart(antennaGroup, 'antenna');

  // ---- INTERNAL CHIPS UNDER SHIELD ----
  // 1. Dual-Core Xtensa LX6 CPU
  const cpuGroup = new THREE.Group();
  cpuGroup.position.set(-0.18, 0.11, 0.22);
  wroomGroup.add(cpuGroup);
  const cpuPkg = new THREE.Mesh(
    new RoundedBoxGeometry(0.76, 0.12, 0.76, 2, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.38, metalness: 0.35 }),
  );
  cpuGroup.add(cpuPkg);

  const core0Mat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4, emissive: 0x06b6d4, emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.2,
  });
  const core1Mat = new THREE.MeshStandardMaterial({
    color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.2,
  });
  const core0Mesh = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.06, 0.48, 2, 0.015), core0Mat);
  core0Mesh.position.set(-0.17, 0.08, 0);
  cpuGroup.add(core0Mesh);
  const core1Mesh = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.06, 0.48, 2, 0.015), core1Mat);
  core1Mesh.position.set(0.17, 0.08, 0);
  cpuGroup.add(core1Mesh);
  tagPart(cpuGroup, 'cpu');

  // 2. 2.4 GHz Wi-Fi / BLE RF Transceiver
  const rfGroup = new THREE.Group();
  rfGroup.position.set(-0.22, 0.11, -0.44);
  wroomGroup.add(rfGroup);
  const rfMat = new THREE.MeshStandardMaterial({
    color: 0x6366f1, emissive: 0x4f46e5, emissiveIntensity: 0.65, roughness: 0.3, metalness: 0.4,
  });
  const rfChip = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.11, 0.36, 2, 0.02), rfMat);
  rfGroup.add(rfChip);
  // 40 MHz Crystal Oscillator beside RF
  const xtal = new THREE.Mesh(
    new RoundedBoxGeometry(0.24, 0.09, 0.18, 2, 0.015),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.85 }),
  );
  xtal.position.set(0.5, 0, -0.02);
  rfGroup.add(xtal);
  // Microstrip feedline to antenna
  const feedline = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.025, 0.42), copperMat);
  feedline.position.set(-0.08, -0.04, -0.34);
  rfGroup.add(feedline);
  tagPart(rfGroup, 'rf');

  // 3. SRAM + 4 MB QSPI Flash
  const memGroup = new THREE.Group();
  memGroup.position.set(0.56, 0.11, 0.24);
  wroomGroup.add(memGroup);
  const flashMat = new THREE.MeshStandardMaterial({
    color: 0x0d9488, emissive: 0x0f766e, emissiveIntensity: 0.45, roughness: 0.35, metalness: 0.35,
  });
  const flashChip = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.12, 0.54, 2, 0.02), flashMat);
  memGroup.add(flashChip);
  const sramChip = new THREE.Mesh(
    new RoundedBoxGeometry(0.38, 0.10, 0.24, 2, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x14b8a6, emissive: 0x14b8a6, emissiveIntensity: 0.5, roughness: 0.3 }),
  );
  sramChip.position.set(0, 0, -0.44);
  memGroup.add(sramChip);
  tagPart(memGroup, 'memory');

  // 4. Peripheral MUX Matrix Bar (south side inside shield)
  const muxBar = new THREE.Mesh(
    new RoundedBoxGeometry(1.32, 0.06, 0.22, 2, 0.015),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.45, roughness: 0.3, metalness: 0.5 }),
  );
  muxBar.position.set(0.05, 0.09, 0.86);
  wroomGroup.add(muxBar);

  // Floating bilingual-neutral chip labels, shown only while the shield is lifted
  const chipLabels = [];
  function makeChipLabel(text, color) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 72;
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(8,16,28,0.82)';
    ctx.beginPath(); ctx.roundRect(4, 4, 248, 64, 18); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(4, 4, 248, 64, 18); ctx.stroke();
    ctx.fillStyle = '#f1f5f9';
    ctx.font = 'bold 34px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 38);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, depthTest: false }));
    sp.scale.set(0.46, 0.13, 1);
    sp.renderOrder = 5;
    sp.visible = false;
    chipLabels.push(sp);
    return sp;
  }
  const lblCore0 = makeChipLabel('Core 0', '#22d3ee'); lblCore0.position.set(-0.62, 0.66, 0.66); wroomGroup.add(lblCore0);
  const lblCore1 = makeChipLabel('Core 1', '#34d399'); lblCore1.position.set(0.0, 0.98, 0.8); wroomGroup.add(lblCore1);
  const lblRf = makeChipLabel('Wi-Fi/BLE', '#a5b4fc'); lblRf.position.set(-0.86, 0.66, -0.5); wroomGroup.add(lblRf);
  const lblFlash = makeChipLabel('Flash 4MB', '#2dd4bf'); lblFlash.position.set(1.08, 0.6, 0.46); wroomGroup.add(lblFlash);
  const lblSram = makeChipLabel('SRAM', '#5eead4'); lblSram.position.set(1.02, 0.8, -0.26); wroomGroup.add(lblSram);
  const lblMux = makeChipLabel('GPIO MUX', '#fbbf24'); lblMux.position.set(0.12, 0.44, 1.24); wroomGroup.add(lblMux);

  // ---- METAL RF SHIELD CAN (Hinged for X-Ray Lift) ----
  const shieldPivot = new THREE.Group();
  shieldPivot.position.set(0, 0.05, 0.18);
  const shieldHome = shieldPivot.position.clone();
  wroomGroup.add(shieldPivot);
  const shieldTex = makeShieldTexture();
  const shieldSideMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1, roughness: 0.28, metalness: 0.82, transparent: true, opacity: 1,
  });
  const shieldTopMat = new THREE.MeshStandardMaterial({
    map: shieldTex, roughness: 0.32, metalness: 0.72, transparent: true, opacity: 1,
  });
  const shieldCan = new THREE.Mesh(
    new THREE.BoxGeometry(1.72, 0.34, 1.78),
    [shieldSideMat, shieldSideMat, shieldTopMat, shieldSideMat, shieldSideMat, shieldSideMat],
  );
  shieldCan.position.set(0, 0.18, 0);
  // shield rim / seam detail
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3, metalness: 0.9, transparent: true, opacity: 1 });
  [[0, 0.885, 1.7, 0.03], [0, -0.885, 1.7, 0.03]].forEach(([x, z, w, d]) => {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), rimMat);
    rim.position.set(x, -0.12, z);
    shieldCan.add(rim);
  });
  [-0.855, 0.855].forEach((x) => {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 1.78), rimMat);
    rim.position.set(x, -0.12, 0);
    shieldCan.add(rim);
  });
  shieldPivot.add(shieldCan);
  // Clicking closed shield inspects CPU / opens view
  shieldCan.userData.partId = 'cpu';
  pickables.push(shieldCan);

  // ---- USB-C, CP2102, AMS1117, EN/BOOT, LEDs ----
  const usbGroup = new THREE.Group();
  boardGroup.add(usbGroup);

  const metalMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.24, metalness: 0.88 });
  const usbPort = new THREE.Mesh(new RoundedBoxGeometry(0.82, 0.28, 0.62, 3, 0.08), metalMat);
  usbPort.position.set(0, 0.19, 2.66);
  usbGroup.add(usbPort);

  // CP2102 USB-UART chip
  const cp2102 = new THREE.Mesh(
    new RoundedBoxGeometry(0.46, 0.10, 0.46, 2, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.3 }),
  );
  cp2102.position.set(-0.34, 0.12, 1.48);
  usbGroup.add(cp2102);

  // AMS1117 3.3V Voltage Regulator
  const ams1117 = new THREE.Mesh(
    new RoundedBoxGeometry(0.50, 0.14, 0.36, 2, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.42, metalness: 0.35 }),
  );
  ams1117.position.set(0.42, 0.14, 1.54);
  usbGroup.add(ams1117);
  const regTab = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.18), metalMat);
  regTab.position.set(0.42, 0.10, 1.32);
  usbGroup.add(regTab);

  // EN & BOOT Tactile Buttons
  [-0.72, 0.72].forEach((x) => {
    const base = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.10, 0.32, 2, 0.02), metalMat);
    base.position.set(x, 0.12, 2.24);
    usbGroup.add(base);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.10, 14),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }),
    );
    cap.position.set(x, 0.19, 2.24);
    usbGroup.add(cap);
  });

  // Power Red LED & Onboard Blue LED
  const pwrLedMat = new THREE.MeshStandardMaterial({
    color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.6, roughness: 0.2,
  });
  const pwrLed = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.09), pwrLedMat);
  pwrLed.position.set(-0.54, 0.11, 2.66);
  usbGroup.add(pwrLed);

  const blueLedMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 1.4, roughness: 0.2,
  });
  const blueLed = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.09), blueLedMat);
  blueLed.position.set(0.54, 0.11, 2.66);
  usbGroup.add(blueLed);

  tagPart(usbGroup, 'usb');

  // ==================== PERIPHERAL 1: ENV SENSOR MODULE ====================
  const sensorGroup = new THREE.Group();
  sensorGroup.position.set(-4.2, 0.16, 1.15);
  scene.add(sensorGroup);
  const sensorShadow = makeShadowPlane(2.4, 2.2, 0.3);
  sensorShadow.position.set(0, -0.15, 0);
  sensorGroup.add(sensorShadow);

  const sensorPcb = new THREE.Mesh(
    new RoundedBoxGeometry(1.75, 0.12, 1.55, 2, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x0f3b5c, roughness: 0.5, metalness: 0.2 }),
  );
  sensorGroup.add(sensorPcb);

  // Blue DHT sensor housing
  const dhtBox = new THREE.Mesh(
    new RoundedBoxGeometry(0.68, 0.56, 0.44, 2, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.42, metalness: 0.15 }),
  );
  dhtBox.position.set(-0.42, 0.34, -0.32);
  sensorGroup.add(dhtBox);
  for (let i = 0; i < 4; i++) {
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.035, 0.012), new THREE.MeshStandardMaterial({ color: 0x082f49, roughness: 0.7 }));
    slit.position.set(-0.42, 0.2 + i * 0.1, -0.095);
    sensorGroup.add(slit);
  }
  [-0.62, -0.42, -0.22].forEach((x) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 0.03), metalMat);
    leg.position.set(x, 0.08, -0.32);
    sensorGroup.add(leg);
  });

  // Light sensor dome
  const ldrMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.45, roughness: 0.3,
  });
  const ldrDome = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), ldrMat);
  ldrDome.position.set(0.46, 0.08, -0.32);
  sensorGroup.add(ldrDome);

  // Mini OLED readout screen
  let oledTex = makeOledTexture(25, 62, false);
  const oledMat = new THREE.MeshBasicMaterial({ map: oledTex });
  const oledScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.62), oledMat);
  oledScreen.rotation.x = -Math.PI * 0.32;
  oledScreen.position.set(0, 0.31, 0.39);
  sensorGroup.add(oledScreen);
  const oledBack = new THREE.Mesh(
    new RoundedBoxGeometry(1.42, 0.7, 0.08, 2, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 }),
  );
  oledBack.rotation.x = -Math.PI * 0.32;
  oledBack.position.set(0, 0.24, 0.35);
  sensorGroup.add(oledBack);
  tagPart(sensorGroup, 'sensor');

  // ==================== PERIPHERAL 2: RGB LED / PWM MODULE ====================
  const ledGroup = new THREE.Group();
  ledGroup.position.set(4.15, 0.16, 1.25);
  scene.add(ledGroup);
  const ledShadow = makeShadowPlane(2.2, 2.0, 0.3);
  ledShadow.position.set(0, -0.15, 0);
  ledGroup.add(ledShadow);

  const ledPcb = new THREE.Mesh(
    new RoundedBoxGeometry(1.6, 0.12, 1.45, 2, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.52, metalness: 0.22 }),
  );
  ledGroup.add(ledPcb);

  const ledBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.52, 0.16, 24),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.45 }),
  );
  ledBase.position.set(0, 0.14, -0.05);
  ledGroup.add(ledBase);

  const pwmLedMat = new THREE.MeshStandardMaterial({
    color: 0x0c4a6e,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.5,
    roughness: 0.12,
    metalness: 0.0,
    transparent: true,
    opacity: 0.92,
  });
  const pwmLedDome = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 18), pwmLedMat);
  const ledBody = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.34, 24), pwmLedMat);
  ledBody.position.set(0, 0.3, -0.05);
  ledGroup.add(ledBody);
  const ledFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 24), pwmLedMat);
  ledFlange.position.set(0, 0.15, -0.05);
  ledGroup.add(ledFlange);
  [-0.08, 0.08].forEach((dx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.12, 0.025), metalMat);
    leg.position.set(dx, 0.08, 0.3);
    ledGroup.add(leg);
  });
  const ledResistor = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.26, 12), new THREE.MeshStandardMaterial({ color: 0xd6c39a, roughness: 0.6 }));
  ledResistor.rotation.z = Math.PI / 2;
  ledResistor.position.set(-0.5, 0.11, 0.42);
  ledGroup.add(ledResistor);
  pwmLedDome.position.set(0, 0.47, -0.05);
  ledGroup.add(pwmLedDome);

  const ledHaloMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8, transparent: true, opacity: 0.35, depthWrite: false,
  });
  const ledHalo = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 14), ledHaloMat);
  ledHalo.position.copy(pwmLedDome.position);
  ledGroup.add(ledHalo);
  tagPart(ledGroup, 'led');

  // ==================== PERIPHERAL 3: SMART FAN ACTUATOR ====================
  const fanGroup = new THREE.Group();
  fanGroup.position.set(4.25, 0.16, -1.75);
  scene.add(fanGroup);
  const fanShadow = makeShadowPlane(2.3, 2.3, 0.32);
  fanShadow.position.set(0, -0.15, 0);
  fanGroup.add(fanShadow);

  const fanStand = new THREE.Mesh(
    new RoundedBoxGeometry(1.65, 0.14, 1.55, 2, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.25 }),
  );
  fanGroup.add(fanStand);

  const fanRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.11, 14, 32),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.5 }),
  );
  fanRing.position.set(0, 0.84, 0);
  fanRing.rotation.y = -0.35;
  fanGroup.add(fanRing);

  const fanPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.15, 0.55, 14),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.5 }),
  );
  fanPost.position.set(0, 0.32, 0);
  fanGroup.add(fanPost);

  const fanRotor = new THREE.Group();
  fanRotor.position.set(0, 0.84, 0);
  fanRotor.rotation.y = -0.35;
  fanGroup.add(fanRotor);
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.17, 0.16, 18),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.5 }),
  );
  hub.rotation.x = Math.PI / 2;
  fanRotor.add(hub);

  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3, metalness: 0.25 });
  for (let i = 0; i < 5; i++) {
    const pivot = new THREE.Group();
    pivot.rotation.z = (i * Math.PI * 2) / 5;
    const blade = new THREE.Mesh(new RoundedBoxGeometry(0.19, 0.46, 0.04, 2, 0.015), bladeMat);
    blade.position.set(0, 0.31, 0);
    blade.rotation.y = 0.35;
    pivot.add(blade);
    fanRotor.add(pivot);
  }

  const grilleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.7 });
  for (let i = 0; i < 6; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.025, 1.18, 0.02), grilleMat);
    spoke.position.set(0, 0.84, 0);
    spoke.rotation.y = -0.35;
    spoke.rotateZ((i * Math.PI) / 6);
    spoke.translateZ(0.14);
    fanGroup.add(spoke);
  }
  const grilleHub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 14), grilleMat);
  grilleHub.rotation.x = Math.PI / 2;
  grilleHub.rotation.y = -0.35;
  grilleHub.position.set(Math.sin(-0.35) * 0.14, 0.84, Math.cos(-0.35) * 0.14);
  fanGroup.add(grilleHub);

  const fanStatusMat = new THREE.MeshStandardMaterial({
    color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.2,
  });
  const fanStatusLed = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), fanStatusMat);
  fanStatusLed.position.set(-0.56, 0.14, 0.54);
  fanGroup.add(fanStatusLed);
  tagPart(fanGroup, 'fan');

  // ==================== PERIPHERAL 4: WI-FI ROUTER & CLOUD NODE ====================
  const routerLeds = [];
  const cloudGroup = new THREE.Group();
  cloudGroup.position.set(-4.25, 0.16, -2.15);
  scene.add(cloudGroup);
  const cloudShadow = makeShadowPlane(2.5, 2.2, 0.3);
  cloudShadow.position.set(0, -0.15, 0);
  cloudGroup.add(cloudShadow);

  const routerBody = new THREE.Mesh(
    new RoundedBoxGeometry(1.75, 0.28, 1.15, 3, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.18 }),
  );
  routerBody.position.set(0, 0.15, 0.15);
  cloudGroup.add(routerBody);

  [0x22c55e, 0x22c55e, 0x38bdf8, 0xf59e0b].forEach((col, i) => {
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.04, 0.03), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.2 }));
    led.position.set(-0.45 + i * 0.2, 0.2, 0.73);
    cloudGroup.add(led);
    routerLeds.push(led);
  });
  for (let i = 0; i < 7; i++) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.01, 0.5), new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.6 }));
    vent.position.set(-0.45 + i * 0.15, 0.295, 0.05);
    cloudGroup.add(vent);
  }

  // Dual router antennas
  [-0.64, 0.64].forEach((x) => {
    const ant = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.055, 0.95, 10),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.4 }),
    );
    ant.position.set(x, 0.62, -0.32);
    ant.rotation.x = -0.15;
    cloudGroup.add(ant);
  });

  // Floating Cloud IoT Node
  const cloudOrbGroup = new THREE.Group();
  cloudOrbGroup.position.set(0, 1.55, 0);
  cloudGroup.add(cloudOrbGroup);
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.1,
    transparent: true,
    opacity: 0.88,
  });
  [
    [0, 0.08, 0, 0.42],
    [-0.36, -0.02, 0.05, 0.31],
    [0.38, -0.02, -0.04, 0.33],
    [0.14, 0.24, -0.08, 0.28],
  ].forEach(([x, y, z, r]) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), cloudMat);
    puff.position.set(x, y, z);
    cloudOrbGroup.add(puff);
  });
  const cloudRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.72, 0.028, 10, 36),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 }),
  );
  cloudRing.rotation.x = Math.PI * 0.42;
  cloudOrbGroup.add(cloudRing);
  tagPart(cloudGroup, 'cloud');

  // ==================== CURVED 3D JUMPER WIRES & DATA PULSES ====================
  const wirePulses = [];
  function addJumperWire(points, colorHex, pulseColor, direction = 1, kind = 'sensor') {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 26, 0.036, 8, false),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.48, metalness: 0.12 }),
    );
    scene.add(tube);

    const plugMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.55, metalness: 0.1 });
    [0, 1].forEach((u) => {
      const p = curve.getPointAt(u);
      const tan = curve.getTangentAt(u);
      const plug = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.2, 0.11, 2, 0.02), plugMat);
      plug.position.copy(p);
      plug.position.y -= 0.06;
      plug.rotation.y = Math.atan2(tan.x, tan.z);
      scene.add(plug);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.116, 0.035, 0.116), new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.5 }));
      band.position.copy(plug.position);
      band.position.y += 0.06;
      scene.add(band);
    });

    const beadMat = new THREE.MeshBasicMaterial({ color: pulseColor });
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), beadMat);
    scene.add(bead);
    wirePulses.push({ curve, bead, direction, kind, t: Math.random() });
  }

  // Sensor -> Left GPIO (ADC / I2C)
  addJumperWire([[-3.35, 0.25, 0.95], [-2.55, 0.85, 0.65], [-1.75, 0.92, -0.35], [-1.24, 0.58, -0.78]], 0x10b981, 0x34d399, 1, 'sensor');
  addJumperWire([[-3.35, 0.25, 1.32], [-2.45, 0.65, 1.15], [-1.65, 0.72, 0.45], [-1.24, 0.58, -0.22]], 0xf59e0b, 0xfbbf24, 1, 'sensor');

  // Right GPIO -> PWM LED
  addJumperWire([[1.24, 0.58, -0.58], [1.95, 0.95, 0.15], [2.85, 0.88, 0.85], [3.42, 0.28, 1.12]], 0x06b6d4, 0x67e8f9, 1, 'pwm');
  addJumperWire([[1.24, 0.58, 1.82], [2.15, 0.62, 1.75], [2.95, 0.55, 1.52], [3.42, 0.28, 1.42]], 0x334155, 0x94a3b8, 1, 'pwm');

  // Right GPIO -> Smart Fan
  addJumperWire([[1.24, 0.58, -0.05], [2.15, 0.95, -0.65], [2.95, 0.92, -1.25], [3.55, 0.28, -1.62]], 0xf97316, 0xfdba74, 1, 'fan');

  // ==================== RF RADIO WAVES & WI-FI PACKETS ====================
  const antennaOrigin = new THREE.Vector3(0, 0.42, -2.12);
  const cloudTarget = new THREE.Vector3(-4.25, 1.65, -2.15);
  const rfWaves = [];
  const wifiPackets = [];

  function spawnWifiBurst() {
    if (telemetry?.sleeping) return;
    // 2 expanding RF wave rings from PCB meander antenna
    for (let i = 0; i < 2; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false,
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.26, 32), mat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.copy(antennaOrigin).add(new THREE.Vector3(0, 0.08 + i * 0.06, 0));
      scene.add(ring);
      rfWaves.push({ mesh: ring, mat, age: -i * 0.18, duration: 1.15 });
    }
    // 1 glowing Wi-Fi packet orb arcing from antenna to cloud node
    const mat = new THREE.MeshBasicMaterial({ color: 0xd9fbff });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), mat);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.38, depthWrite: false }));
    orb.add(glow);
    orb.position.copy(antennaOrigin);
    scene.add(orb);
    wifiPackets.push({ mesh: orb, age: 0, duration: 1.6 });
  }

  // ==================== SELECTION HIGHLIGHT RING ====================
  const selectRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false,
  });
  const selectRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.68, 36), selectRingMat);
  selectRing.rotation.x = -Math.PI / 2;
  selectRing.visible = false;
  scene.add(selectRing);

  // ==================== CAMERA SMOOTH TRANSITION ====================
  let camAnim = null;
  let currentView = 'overview';
  const portrait = () => camera.aspect < 0.8;
  function viewPreset(view) {
    const table = portrait() ? PORTRAIT_CAMERAS : CAMERAS;
    return table[view] || table.overview;
  }
  function partPreset(partId) {
    const base = PART_CAMERAS[partId] || CAMERAS.overview;
    if (!portrait()) return base;
    // pull portrait close-ups back so the focused part stays fully in frame
    const t = base.target;
    return { pos: base.pos.map((v, i) => t[i] + (v - t[i]) * 1.55), target: t };
  }

  function animateCamera(preset, duration = 0.65) {
    if (!preset) return;
    camAnim = {
      startPos: camera.position.clone(),
      endPos: new THREE.Vector3(...preset.pos),
      startTarget: controls.target.clone(),
      endTarget: new THREE.Vector3(...preset.target),
      elapsed: 0,
      duration,
    };
  }

  // Pointer click-to-inspect (distinguish drag from click)
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downPos = null;
  canvas.addEventListener('pointerdown', (e) => {
    downPos = { x: e.clientX, y: e.clientY };
    camAnim = null;
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!downPos) return;
    const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    downPos = null;
    if (dist > 6) return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickables, false);
    if (hits.length > 0 && hits[0].object.userData.partId) {
      const partId = hits[0].object.userData.partId;
      onSelectPart?.(partId);
    }
  });

  // ==================== STATE SYNC & RENDER LOOP ====================
  let currentState = null;
  let telemetry = null;
  let shieldOpenProgress = 0;
  let cloudFlash = 0;
  let lastOledKey = '';
  let renders = 0;
  let rafId = 0;
  let lastTime = performance.now();
  let lastSoftwareRender = 0;

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    scene.background = new THREE.Color(isDark ? 0x08101c : 0xdcebf7);
    scene.fog = new THREE.Fog(isDark ? 0x08101c : 0xdcebf7, 17, 34);
    floorMat.color.setHex(isDark ? 0x060c16 : 0xc7dff0);
    hemi.intensity = isDark ? 0.85 : 1.15;
    keyLight.intensity = isDark ? 1.45 : 1.55;
    const nextTex = makeMatTexture(isDark);
    matMaterial.map = nextTex;
    matMaterial.needsUpdate = true;
    matTex.dispose();
    matTex = nextTex;
  }
  applyTheme(document.documentElement.dataset.theme || 'light');

  function syncState(state) {
    currentState = state;
    telemetry = computeTelemetry(state);
    if (telemetry.sleeping) {
      while (rfWaves.length) { const w = rfWaves.pop(); scene.remove(w.mesh); w.mesh.geometry.dispose(); w.mat.dispose(); }
      while (wifiPackets.length) { const p = wifiPackets.pop(); scene.remove(p.mesh); p.mesh.geometry.dispose(); p.mesh.material.dispose(); p.mesh.children.forEach((ch) => { ch.geometry.dispose(); ch.material.dispose(); }); }
    }

    // Update pin group highlights
    pinMeshes.forEach(({ pin, glowMat }) => {
      const active = state.pinFilter === 'all' ? false : pin.groups.includes(state.pinFilter);
      const colorHex = state.pinFilter !== 'all' && active
        ? (PIN_COLORS[state.pinFilter] || 0x38bdf8)
        : (PIN_COLORS[pin.groups[0]] || 0x38bdf8);
      glowMat.color.setHex(colorHex);
      glowMat.emissive.setHex(colorHex);
      glowMat.emissiveIntensity = telemetry.sleeping ? 0.05 : (active ? 1.8 : 0.14);
      glowMat.opacity = telemetry.sleeping ? 0.1 : (active ? 0.92 : 0.22);
    });

    // Update OLED screen texture only when values change
    const oledKey = `${telemetry.temp.toFixed(0)}-${Math.round(telemetry.light)}-${telemetry.sleeping}`;
    if (oledKey !== lastOledKey) {
      lastOledKey = oledKey;
      const next = makeOledTexture(telemetry.temp, telemetry.light, telemetry.sleeping);
      oledMat.map = next;
      oledMat.needsUpdate = true;
      oledTex.dispose();
      oledTex = next;
    }

    // Update selection highlight ring position
    const anchor = partAnchors.get(state.selectedPart);
    if (anchor) {
      const wp = new THREE.Vector3();
      anchor.getWorldPosition(wp);
      selectRing.position.set(wp.x, Math.max(0.06, wp.y - 0.04), wp.z);
      const rScale = ['cpu', 'rf', 'memory', 'antenna'].includes(state.selectedPart) ? 0.72 : 1.35;
      selectRing.scale.setScalar(rScale);
      selectRing.visible = true;
    } else {
      selectRing.visible = false;
    }
  }

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    if (w === 0 || h === 0) return;
    const wasPortrait = camera.aspect < 0.8;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    if (wasPortrait !== portrait() && !camAnim && renders < 3) {
      const p = viewPreset(currentView);
      camera.position.set(...p.pos);
      controls.target.set(...p.target);
    }
  }
  window.addEventListener('resize', resize);
  resize();

  function tick(now) {
    rafId = requestAnimationFrame(tick);
    if (document.hidden) {
      lastTime = now;
      return;
    }
    if (isSoftware && renders > 2 && now - lastSoftwareRender < 75) return;
    lastSoftwareRender = now;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    const tSec = now * 0.001;

    // Keep fog relative to camera distance so pulled-back portrait views stay clear
    if (scene.fog) {
      const camDist = camera.position.distanceTo(controls.target);
      scene.fog.near = Math.max(17, camDist + 1);
      scene.fog.far = scene.fog.near + 17;
    }

    // Camera animation
    if (camAnim) {
      camAnim.elapsed += dt;
      const p = Math.min(1, camAnim.elapsed / camAnim.duration);
      const ease = 1 - Math.pow(1 - p, 3);
      camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, ease);
      controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, ease);
      if (p >= 1) camAnim = null;
    }
    controls.update();

    if (currentState && telemetry) {
      // Smooth shield lift/open for X-Ray
      const targetOpen = currentState.xray ? 1 : 0;
      shieldOpenProgress += (targetOpen - shieldOpenProgress) * Math.min(1, dt * 7);
      shieldPivot.position.set(
        shieldHome.x - shieldOpenProgress * 1.55,
        shieldHome.y + shieldOpenProgress * 1.25,
        shieldHome.z - shieldOpenProgress * 0.15,
      );
      shieldPivot.rotation.z = shieldOpenProgress * 0.42;
      shieldPivot.rotation.x = -shieldOpenProgress * 0.28;
      const shieldOpacity = Math.max(0, 1 - shieldOpenProgress * 1.15);
      shieldSideMat.opacity = shieldOpacity;
      shieldTopMat.opacity = shieldOpacity;
      rimMat.opacity = shieldOpacity;
      shieldCan.visible = shieldOpacity > 0.02;
      chipLabels.forEach((sp) => {
        sp.material.opacity = Math.max(0, (shieldOpenProgress - 0.35) / 0.65) * (telemetry.sleeping ? 0.55 : 1);
        sp.visible = sp.material.opacity > 0.02;
      });

      // Core 0 & Core 1 pulse
      const sleeping = telemetry.sleeping;
      core0Mat.emissiveIntensity = sleeping ? 0.06 : (telemetry.core0Active ? 0.75 + Math.sin(tSec * 7.5) * 0.45 : 0.25);
      core1Mat.emissiveIntensity = sleeping ? 0.06 : 0.75 + Math.sin(tSec * 5.2 + 1.4) * 0.4;
      rfMat.emissiveIntensity = sleeping ? 0.05 : (telemetry.wifiActive ? 0.55 + Math.sin(tSec * 9) * 0.35 : 0.18);
      flashMat.emissiveIntensity = sleeping ? 0.04 : 0.4 + Math.sin(tSec * 4) * 0.18;
      pwrLedMat.emissiveIntensity = sleeping ? 0.45 : 1.7;
      blueLedMat.emissiveIntensity = sleeping ? 0.02 : (0.5 + 0.9 * (Math.sin(tSec * 4.5) > 0 ? 1 : 0.15));

      // PWM LED brightness
      const bright = telemetry.ledBrightness;
      pwmLedMat.emissiveIntensity = sleeping ? 0.02 : 0.12 + bright * 2.4;
      ledHaloMat.opacity = sleeping ? 0 : bright * 0.42;
      ledHalo.scale.setScalar(0.85 + bright * 0.42);

      // Sensor LDR glow
      ldrMat.emissiveIntensity = sleeping ? 0.03 : 0.15 + (telemetry.light / 100) * 1.1;

      // Smart Fan rotation
      if (telemetry.fanActive) {
        fanRotor.rotation.z -= dt * (9 + telemetry.fanSpeed * 14);
        fanStatusMat.emissiveIntensity = 1.6;
        fanStatusMat.color.setHex(0x10b981);
      } else {
        fanStatusMat.emissiveIntensity = sleeping ? 0.04 : 0.2;
        fanStatusMat.color.setHex(0x475569);
      }

      // Jumper wire data pulses
      wirePulses.forEach((wp) => {
        let active = !sleeping;
        let speed = 0.55;
        if (wp.kind === 'pwm') {
          active = !sleeping && telemetry.pwmDuty > 2;
          speed = 0.35 + (telemetry.pwmDuty / 100) * 1.1;
        } else if (wp.kind === 'fan') {
          active = telemetry.fanActive;
          speed = 1.15;
        }
        wp.bead.visible = active;
        if (active) {
          wp.t = (wp.t + dt * speed * wp.direction + 1) % 1;
          wp.curve.getPointAt(wp.t, wp.bead.position);
        }
      });

      routerLeds.forEach((led, i) => { led.material.emissiveIntensity = sleeping ? 0.05 : (i === 2 ? 0.5 + 0.9 * (Math.sin(tSec * 6) > 0 ? 1 : 0.2) : 1.2); });

      // Cloud float & flash
      cloudOrbGroup.position.y = 1.55 + Math.sin(tSec * 2.2) * 0.08;
      cloudRing.rotation.z = tSec * 0.65;
      cloudFlash = Math.max(0, cloudFlash - dt * 1.8);
      cloudMat.emissiveIntensity = sleeping ? 0.12 : 0.45 + cloudFlash * 1.4;

      // Selection ring pulse
      if (selectRing.visible) {
        selectRingMat.opacity = 0.45 + Math.sin(tSec * 5) * 0.25;
      }
    }

    // Update RF waves
    for (let i = rfWaves.length - 1; i >= 0; i--) {
      const w = rfWaves[i];
      w.age += dt;
      if (w.age < 0) continue;
      const p = w.age / w.duration;
      if (p >= 1) {
        scene.remove(w.mesh);
        w.mesh.geometry.dispose();
        w.mat.dispose();
        rfWaves.splice(i, 1);
      } else {
        w.mesh.scale.setScalar(1 + p * 6.5);
        w.mesh.position.y = antennaOrigin.y + 0.08 + p * 0.7;
        w.mat.opacity = (1 - p) * 0.78;
      }
    }

    // Update arcing Wi-Fi packets
    for (let i = wifiPackets.length - 1; i >= 0; i--) {
      const pkt = wifiPackets[i];
      pkt.age += dt;
      const p = pkt.age / pkt.duration;
      if (p >= 1) {
        scene.remove(pkt.mesh);
        pkt.mesh.geometry.dispose();
        pkt.mesh.material.dispose();
        pkt.mesh.children.forEach((ch) => { ch.geometry.dispose(); ch.material.dispose(); });
        wifiPackets.splice(i, 1);
        cloudFlash = 1;
      } else {
        pkt.mesh.position.lerpVectors(antennaOrigin, cloudTarget, p);
        pkt.mesh.position.y += Math.sin(p * Math.PI) * 1.85;
      }
    }

    renderer.render(scene, camera);
    renders += 1;
  }
  rafId = requestAnimationFrame(tick);

  function partScreen(partId) {
    const obj = partAnchors.get(partId);
    if (!obj) return null;
    const v = new THREE.Vector3();
    obj.getWorldPosition(v);
    v.project(camera);
    const rect = canvas.getBoundingClientRect();
    return {
      x: rect.left + (v.x * 0.5 + 0.5) * rect.width,
      y: rect.top + (-v.y * 0.5 + 0.5) * rect.height,
    };
  }

  const api = {
    syncState,
    applyTheme,
    spawnWifiBurst,
    setCamera(view) { currentView = view; animateCamera(viewPreset(view)); },
    focusPart(partId) { animateCamera(partPreset(partId)); },
    partScreen,
    get renders() { return renders; },
    debug() {
      return {
        shieldOpen: shieldOpenProgress,
        rfWaves: rfWaves.length,
        packets: wifiPackets.length,
        ledEmissive: pwmLedMat.emissiveIntensity,
        fanAngle: fanRotor.rotation.z,
        sleeping: Boolean(telemetry?.sleeping),
        portrait: portrait(),
      };
    },
    dispose() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      controls.dispose();
      renderer.dispose();
    },
  };

  window.__esp32Scene = api;
  return api;
}
