import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { GPIO_PINS, BOOT_STAGES } from './model.mjs';

const CAM_PRESETS = {
  overview: { pos: [-0.35, 8.0, 11.2], target: [1.35, 0.42, 0.15] },
  soc:      { pos: [-0.85, 3.6, 2.3], target: [-0.35, 0.55, -0.35] },
  gpio:     { pos: [1.15, 3.95, -0.15], target: [0.15, 0.55, -2.35] },
  ports:    { pos: [4.5, 4.2, 5.6], target: [1.35, 0.55, 0.65] },
};

const PORTRAIT_CAMERAS = {
  overview: { pos: [-0.1, 13.8, 16.5], target: [-0.15, 0.35, 0.1] },
  soc:      { pos: [-0.6, 5.6, 4.2], target: [-0.35, 0.52, -0.3] },
  gpio:     { pos: [0.8, 6.4, 2.4], target: [0.1, 0.5, -2.2] },
  ports:    { pos: [4.8, 6.8, 8.2], target: [1.2, 0.5, 0.55] },
};

const PART_CAMERAS = {
  soc:     { pos: [-0.85, 3.55, 2.25], target: [-0.35, 0.58, -0.05] },
  ram:     { pos: [-1.15, 3.55, 1.35], target: [-0.35, 0.52, -1.1] },
  sd:      { pos: [-5.1, 3.2, 2.4], target: [-2.85, 0.35, 0.05] },
  gpio:    { pos: [0.95, 3.9, -0.1], target: [0.1, 0.55, -2.25] },
  hdmi:    { pos: [-2.1, 4.1, 2.7], target: [-3.4, 1.35, -2.3] },
  camera:  { pos: [1.9, 3.4, 5.9], target: [1.15, 0.55, 2.95] },
  network: { pos: [5.4, 3.9, 5.2], target: [3.1, 0.55, 1.35] },
};

const PORTRAIT_PART_CAMERAS = {
  soc:     { pos: [-0.6, 5.4, 4.0], target: [-0.35, 0.55, -0.05] },
  ram:     { pos: [-0.9, 5.4, 3.0], target: [-0.35, 0.52, -1.05] },
  sd:      { pos: [-5.6, 5.2, 4.6], target: [-2.6, 0.35, 0.05] },
  gpio:    { pos: [0.7, 6.2, 2.3], target: [0.1, 0.55, -2.25] },
  hdmi:    { pos: [-1.8, 5.8, 5.2], target: [-3.6, 1.3, -2.3] },
  camera:  { pos: [1.6, 5.2, 7.8], target: [1.15, 0.55, 2.85] },
  network: { pos: [5.8, 6.2, 7.6], target: [2.8, 0.55, 1.35] },
};

function isPortrait() {
  return window.innerWidth / Math.max(1, window.innerHeight) < 0.85;
}

function createFlatRibbonGeometry(curve, width = 0.42, segments = 24) {
  const pts = curve.getPoints(segments);
  const positions = [];
  const uvs = [];
  const indices = [];
  const up = new THREE.Vector3(0, 1, 0);
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const p = pts[i];
    if (i < segments) tangent.subVectors(pts[i + 1], p).normalize();
    else tangent.subVectors(p, pts[i - 1]).normalize();
    side.crossVectors(tangent, up).normalize();
    if (side.lengthSq() < 0.01) side.set(1, 0, 0);
    side.multiplyScalar(width * 0.5);

    positions.push(p.x - side.x, p.y - side.y, p.z - side.z);
    positions.push(p.x + side.x, p.y + side.y, p.z + side.z);
    const v = i / segments;
    uvs.push(0, v, 1, v);
    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function makeBreadboardTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 256);

  // Power rails (red + / blue -)
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(20, 22, 472, 4);
  ctx.fillRect(20, 230, 472, 4);
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(20, 38, 472, 4);
  ctx.fillRect(20, 214, 472, 4);

  // Center trench
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(20, 120, 472, 16);

  // Tie-point pinholes
  ctx.fillStyle = '#334155';
  for (let x = 28; x <= 484; x += 16) {
    for (const y of [62, 78, 94, 110, 146, 162, 178, 194]) {
      ctx.fillRect(x, y, 5, 5);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMatTexture(isDark) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d');
  ctx.fillStyle = isDark ? '#0d1828' : '#183848';
  ctx.fillRect(0, 0, 1024, 1024);

  const grad = ctx.createRadialGradient(512, 512, 90, 512, 512, 680);
  grad.addColorStop(0, isDark ? 'rgba(56,189,248,0.10)' : 'rgba(52,211,153,0.12)');
  grad.addColorStop(1, 'rgba(0,0,0,0.34)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  ctx.strokeStyle = isDark ? 'rgba(148,197,255,0.08)' : 'rgba(203,238,255,0.12)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 1024; i += 32) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 1024); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(1024, i); ctx.stroke();
  }
  ctx.strokeStyle = isDark ? 'rgba(148,197,255,0.18)' : 'rgba(203,238,255,0.22)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i <= 1024; i += 128) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 1024); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(1024, i); ctx.stroke();
  }

  ctx.strokeStyle = isDark ? 'rgba(52,211,153,0.35)' : 'rgba(110,231,183,0.42)';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, 952, 952);

  ctx.fillStyle = isDark ? 'rgba(186,230,253,0.45)' : 'rgba(224,242,254,0.55)';
  ctx.font = 'bold 18px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText('KIDSLAB SBC WORKBENCH · RASPBERRY PI 5 ARCHITECTURE', 56, 72);
  ctx.fillText('85mm × 56mm · 4× ARM CORTEX · 40-PIN 3.3V GPIO', 56, 976);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makePcbTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 680;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f6d3b';
  ctx.fillRect(0, 0, 1024, 680);

  ctx.strokeStyle = 'rgba(34, 197, 94, 0.22)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    ctx.moveTo(140 + i * 26, 200);
    ctx.lineTo(260 + i * 28, 340);
    ctx.lineTo(520 + i * 20, 340);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.18)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.moveTo(420, 110 + i * 18);
    ctx.lineTo(680, 110 + i * 18);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.62)';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, 984, 640);

  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Raspberry Pi 5', 56, 520);
  ctx.font = '600 18px ui-monospace, monospace';
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.fillText('BCM2712 · 8GB LPDDR4X · RP1 I/O', 56, 550);
  ctx.fillText('J8 40-PIN GPIO (3.3V)', 210, 108);
  ctx.fillText('USB-C 5V', 110, 626);
  ctx.fillText('HDMI0   HDMI1', 280, 626);
  ctx.fillText('CAM/CSI', 590, 616);

  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  ctx.beginPath();
  ctx.arc(82, 455, 15, 0, Math.PI * 2);
  ctx.arc(100, 455, 15, 0, Math.PI * 2);
  ctx.arc(91, 472, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4ade80';
  ctx.beginPath();
  ctx.ellipse(83, 434, 10, 5, -0.4, 0, Math.PI * 2);
  ctx.ellipse(99, 434, 10, 5, 0.4, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeChipLabelTexture(bg, fg, line1, line2 = '') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, 232, 232);

  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.arc(34, 34, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.font = 'bold 28px ui-monospace, monospace';
  ctx.fillText(line1, 128, line2 ? 118 : 136);
  if (line2) {
    ctx.font = '600 20px ui-monospace, monospace';
    ctx.fillText(line2, 128, 154);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHdmiScreen() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  function draw(metrics, lang, elapsed) {
    const stage = metrics.bootStage;
    ctx.clearRect(0, 0, 512, 320);

    if (stage === 0) {
      ctx.fillStyle = '#070b14';
      ctx.fillRect(0, 0, 512, 320);
      ctx.fillStyle = '#475569';
      ctx.font = 'bold 22px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('HDMI 0 · NO SIGNAL', 256, 150);
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillStyle = '#64748b';
      ctx.fillText(lang === 'zh' ? '待机中 — 点击「一键开机」启动 Linux' : 'Standby — Click Boot to start Linux', 256, 184);
      ctx.textAlign = 'left';
      texture.needsUpdate = true;
      return;
    }

    if (stage === 1) {
      const grad = ctx.createLinearGradient(0, 0, 512, 320);
      grad.addColorStop(0, '#ef4444');
      grad.addColorStop(0.35, '#facc15');
      grad.addColorStop(0.68, '#22c55e');
      grad.addColorStop(1, '#3b82f6');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 320);
      ctx.fillStyle = 'rgba(10, 15, 28, 0.82)';
      ctx.fillRect(28, 28, 456, 264);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 18px ui-monospace, monospace';
      ctx.fillText('RASPBERRY PI 5 · EEPROM BOOTLOADER', 46, 66);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '15px ui-monospace, monospace';
      const logs = BOOT_STAGES[1].logs;
      logs.forEach((line, i) => ctx.fillText(line, 46, 108 + i * 32));
      ctx.fillStyle = '#4ade80';
      ctx.fillText(elapsed % 1 < 0.5 ? '_' : '', 46, 246);
      texture.needsUpdate = true;
      return;
    }

    if (stage === 2 || stage === 3) {
      ctx.fillStyle = '#090e1a';
      ctx.fillRect(0, 0, 512, 320);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = stage === 3 ? '#f43f5e' : (i === 0 ? '#f43f5e' : '#334155');
        ctx.beginPath();
        ctx.arc(36 + i * 30, 30, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 16px ui-monospace, monospace';
      ctx.fillText(stage === 2 ? 'BOOT: READING MICROSD /boot' : 'LINUX KERNEL 6.12 · 4 CORES ONLINE', 165, 36);

      ctx.fillStyle = '#a7f3d0';
      ctx.font = '14px ui-monospace, monospace';
      const logs = BOOT_STAGES[stage].logs;
      logs.forEach((line, i) => ctx.fillText(line, 24, 82 + i * 34));

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(24, 248, 464, 22);
      const pct = stage === 2 ? 0.52 : 0.84;
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(24, 248, Math.round(464 * pct), 22);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 13px ui-monospace, monospace';
      ctx.fillText(Math.round(pct * 100) + '%', 240, 264);
      texture.needsUpdate = true;
      return;
    }

    // Stage 4: Live Raspberry Pi OS Desktop
    const bg = ctx.createLinearGradient(0, 0, 512, 320);
    bg.addColorStop(0, '#0f2847');
    bg.addColorStop(0.55, '#164e63');
    bg.addColorStop(1, '#065f46');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 320);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(0, 0, 512, 32);
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath(); ctx.arc(18, 16, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('Raspberry Pi OS (64-bit)', 34, 21);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 12px ui-monospace, monospace';
    ctx.fillText('CPU ' + metrics.avgCpu + '%  RAM ' + metrics.ramPct + '%  ' + metrics.tempC + '°C', 278, 20);

    // Left Window: 4-Core CPU & RAM Monitor
    ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
    ctx.fillRect(16, 46, 234, 256);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(16, 46, 234, 24);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 12px ui-monospace, monospace';
    ctx.fillText('htop · 4× ARM Cortex', 26, 62);

    const coreColors = ['#38bdf8', '#34d399', '#fbbf24', '#f472b6'];
    metrics.coreLoads.forEach((load, i) => {
      const y = 86 + i * 32;
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '12px ui-monospace, monospace';
      ctx.fillText('C' + i, 26, y + 12);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(52, y, 146, 16);
      const jitter = Math.sin(elapsed * 3.5 + i * 1.4) * 3;
      const val = Math.max(2, Math.min(99, load + jitter));
      ctx.fillStyle = coreColors[i];
      ctx.fillRect(52, y, Math.round(146 * (val / 100)), 16);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(Math.round(val) + '%', 204, y + 12);
    });

    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px ui-monospace, monospace';
    ctx.fillText('RAM ' + (metrics.ramUsedMb / 1024).toFixed(1) + ' / 8.0 GB', 26, 232);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(26, 240, 210, 14);
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(26, 240, Math.round(210 * (metrics.ramPct / 100)), 14);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('GPU ' + metrics.gpuLoad + '% · ' + metrics.powerWatts.toFixed(1) + ' W', 26, 282);

    // Right Window: Active Apps
    ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
    ctx.fillRect(264, 46, 232, 256);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(264, 46, 232, 24);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 12px ui-monospace, monospace';
    ctx.fillText('pi@kidslab: ~/projects', 274, 62);

    const drawBadge = (y, active, title, sub, color) => {
      ctx.fillStyle = active ? 'rgba(30, 41, 59, 0.95)' : 'rgba(15, 23, 42, 0.6)';
      ctx.fillRect(276, y, 208, 60);
      ctx.strokeStyle = active ? color : '#334155';
      ctx.lineWidth = 2;
      ctx.strokeRect(276, y, 208, 60);
      ctx.fillStyle = active ? color : '#475569';
      ctx.beginPath(); ctx.arc(292, y + 20, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = active ? '#f8fafc' : '#64748b';
      ctx.font = 'bold 13px ui-monospace, monospace';
      ctx.fillText(title, 304, y + 24);
      ctx.fillStyle = active ? '#cbd5e1' : '#475569';
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText(sub, 286, y + 46);
    };

    const lightIdx = Math.floor(elapsed * 1.4) % 3;
    const lightNames = ['RED', 'YELLOW', 'GREEN'];
    drawBadge(82, metrics.gpioActive, 'python3 gpio_led.py', metrics.gpioActive ? ('GPIO17/27/22 -> ' + lightNames[lightIdx]) : 'Stopped', '#22c55e');
    drawBadge(154, metrics.cameraActive, 'csi_vision_ai.py', metrics.cameraActive ? 'CSI 30fps · [Box: Robot 98%]' : 'Camera Idle', '#38bdf8');
    drawBadge(226, metrics.webActive, 'http.server :8080', metrics.webActive ? ('ETH 1Gbps · ' + metrics.netPacketsPerSec + ' req/s') : 'Server Off', '#f59e0b');

    texture.needsUpdate = true;
  }

  return { texture, draw };
}

export function createScene(canvas, { onSelectPart } = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.shadowMap.enabled = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const gl = renderer.getContext();
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const gpuStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
  const isSoftware = /SwiftShader|llvmpipe|Software/i.test(gpuStr);
  renderer.setPixelRatio(isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0b1322');
  scene.fog = new THREE.Fog('#0b1322', 16, 36);

  let pmrem = null;
  if (!isSoftware) {
    pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  }

  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 80);
  const initCam = (isPortrait() ? PORTRAIT_CAMERAS : CAM_PRESETS).overview;
  camera.position.set(...initCam.pos);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.46;
  controls.minDistance = 2.6;
  controls.maxDistance = 26;
  controls.target.set(...initCam.target);

  const hemi = new THREE.HemisphereLight('#e0f2fe', '#1e293b', 1.15);
  scene.add(hemi);
  const keyLight = new THREE.DirectionalLight('#ffffff', 1.55);
  keyLight.position.set(5, 11, 7);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight('#38bdf8', 0.65);
  rimLight.position.set(-7, 6, -6);
  scene.add(rimLight);

  let matTex = makeMatTexture(true);
  const matMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 30),
    new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.86, metalness: 0.04 }),
  );
  matMesh.rotation.x = -Math.PI / 2;
  matMesh.position.y = 0;
  scene.add(matMesh);

  const pickables = [];
  function registerPickable(obj, partId) {
    obj.traverse((child) => {
      if (child.isMesh) {
        child.userData.partId = partId;
        pickables.push(child);
      }
    });
  }

  const boardGroup = new THREE.Group();
  boardGroup.position.set(0, 0.22, 0);
  scene.add(boardGroup);

  const boardShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(6.3, 4.35),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.34, depthWrite: false }),
  );
  boardShadow.rotation.x = -Math.PI / 2;
  boardShadow.position.y = -0.21;
  boardGroup.add(boardShadow);

  const pcbTex = makePcbTexture();
  const pcbSideMat = new THREE.MeshStandardMaterial({ color: '#0c5c32', roughness: 0.58, metalness: 0.12 });
  const pcbTopMat = new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.45, metalness: 0.16 });
  const pcb = new THREE.Mesh(
    new RoundedBoxGeometry(5.8, 0.14, 3.82, 4, 0.07),
    [pcbSideMat, pcbSideMat, pcbTopMat, pcbSideMat, pcbSideMat, pcbSideMat],
  );
  boardGroup.add(pcb);

  const holeGeo = new THREE.RingGeometry(0.08, 0.17, 20);
  const holeMat = new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.85, roughness: 0.25, side: THREE.DoubleSide });
  [[-2.58, -1.6], [2.58, -1.6], [-2.58, 1.6], [2.58, 1.6]].forEach(([x, z]) => {
    const ring = new THREE.Mesh(holeGeo, holeMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.075, z);
    boardGroup.add(ring);
  });

  // === 1. BROADCOM QUAD-CORE ARM SoC (X-Ray liftable IHS lid) ===
  const socGroup = new THREE.Group();
  socGroup.position.set(-0.35, 0.07, 0.05);
  boardGroup.add(socGroup);

  const socBase = new THREE.Mesh(
    new RoundedBoxGeometry(1.18, 0.08, 1.18, 3, 0.02),
    new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.45, metalness: 0.25 }),
  );
  socBase.position.y = 0.04;
  socGroup.add(socBase);

  const dieSubstrate = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.04, 0.92),
    new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.25, metalness: 0.65 }),
  );
  dieSubstrate.position.y = 0.095;
  socGroup.add(dieSubstrate);

  const coreBars = [];
  const coreOffsets = [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.08], [0.22, 0.08]];
  const coreBarColors = ['#38bdf8', '#34d399', '#fbbf24', '#f472b6'];
  coreOffsets.forEach(([ox, oz], idx) => {
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.03, 0.22),
      new THREE.MeshStandardMaterial({ color: '#1e293b', emissive: coreBarColors[idx], emissiveIntensity: 0.35, roughness: 0.3 }),
    );
    pad.position.set(ox, 0.12, oz);
    socGroup.add(pad);

    const barMat = new THREE.MeshStandardMaterial({
      color: coreBarColors[idx],
      emissive: coreBarColors[idx],
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.1,
    });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.55, 0.14), barMat);
    bar.position.set(ox, 0.14, oz);
    bar.scale.y = 0.15;
    socGroup.add(bar);
    coreBars.push(bar);
  });

  const gpuMat = new THREE.MeshStandardMaterial({
    color: '#8b5cf6',
    emissive: '#a855f7',
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.3,
  });
  const gpuDie = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 0.18), gpuMat);
  gpuDie.position.set(0, 0.135, 0.32);
  socGroup.add(gpuDie);

  const socLidTex = makeChipLabelTexture('#cbd5e1', '#1e293b', 'BCM2712', '4× ARM A76');
  const socLidMat = new THREE.MeshStandardMaterial({
    map: socLidTex,
    roughness: 0.28,
    metalness: 0.78,
    transparent: true,
    opacity: 1,
  });
  const socLid = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.12, 1.1, 3, 0.03), socLidMat);
  socLid.position.y = 0.14;
  socGroup.add(socLid);
  registerPickable(socGroup, 'soc');

  // === 2. LPDDR4X 8GB RAM ===
  const ramGroup = new THREE.Group();
  ramGroup.position.set(-0.35, 0.07, -1.04);
  boardGroup.add(ramGroup);
  const ramTex = makeChipLabelTexture('#1e293b', '#e2e8f0', 'LPDDR4X', '8 GB RAM');
  const ramChip = new THREE.Mesh(
    new RoundedBoxGeometry(1.06, 0.12, 0.62, 3, 0.02),
    new THREE.MeshStandardMaterial({ map: ramTex, roughness: 0.42, metalness: 0.25 }),
  );
  ramChip.position.y = 0.06;
  ramGroup.add(ramChip);

  const ramGlowMat = new THREE.MeshStandardMaterial({
    color: '#a855f7',
    emissive: '#a855f7',
    emissiveIntensity: 0.75,
    transparent: true,
    opacity: 0.2,
  });
  const ramGlowBar = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.03, 0.1), ramGlowMat);
  ramGlowBar.position.set(0, 0.135, 0.2);
  ramGroup.add(ramGlowBar);
  registerPickable(ramGroup, 'ram');

  // === 3. RP1 I/O Controller, PMIC & Wi-Fi/BT RF Shield ===
  const rp1Tex = makeChipLabelTexture('#18181b', '#f8fafc', 'RP1', 'I/O Bridge');
  const rp1Chip = new THREE.Mesh(
    new RoundedBoxGeometry(0.76, 0.1, 0.76, 2, 0.02),
    new THREE.MeshStandardMaterial({ map: rp1Tex, roughness: 0.4, metalness: 0.3 }),
  );
  rp1Chip.position.set(1.18, 0.12, 0.42);
  boardGroup.add(rp1Chip);
  registerPickable(rp1Chip, 'network');

  const pmicChip = new THREE.Mesh(
    new RoundedBoxGeometry(0.46, 0.09, 0.46, 2, 0.015),
    new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.42, metalness: 0.32 }),
  );
  pmicChip.position.set(-2.12, 0.11, 0.25);
  boardGroup.add(pmicChip);

  // Iconic Pi 5 physical power button + SMD inductors & crystal oscillator
  const pwrBtn = new THREE.Mesh(
    new RoundedBoxGeometry(0.18, 0.09, 0.26, 2, 0.02),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.35, metalness: 0.65 }),
  );
  pwrBtn.position.set(-2.78, 0.11, 0.86);
  boardGroup.add(pwrBtn);

  const smdCoilMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.4, metalness: 0.55 });
  const smdGoldMat = new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.3, metalness: 0.8 });
  [[-1.58, 0.52], [-1.58, 0.82], [-1.25, 0.68], [0.45, -0.58], [0.45, -0.82]].forEach(([cx, cz]) => {
    const coil = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.22), smdCoilMat);
    coil.position.set(cx, 0.11, cz);
    boardGroup.add(coil);
  });
  const xtal = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.14), smdGoldMat);
  xtal.position.set(0.52, 0.1, 0.72);
  boardGroup.add(xtal);

  const wifiTex = makeChipLabelTexture('#d1d5db', '#334155', 'Wi-Fi 5', 'BT 5.0');
  const wifiCan = new THREE.Mesh(
    new RoundedBoxGeometry(0.86, 0.16, 0.72, 3, 0.025),
    new THREE.MeshStandardMaterial({ map: wifiTex, roughness: 0.26, metalness: 0.85 }),
  );
  wifiCan.position.set(-2.02, 0.15, -0.95);
  boardGroup.add(wifiCan);
  registerPickable(wifiCan, 'network');

  // === 4. 40-PIN COLOR-CODED GPIO HEADER ===
  const gpioGroup = new THREE.Group();
  gpioGroup.position.set(-0.28, 0.07, -1.66);
  boardGroup.add(gpioGroup);

  const gpioBase = new THREE.Mesh(
    new THREE.BoxGeometry(3.52, 0.12, 0.36),
    new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.65, metalness: 0.15 }),
  );
  gpioBase.position.y = 0.06;
  gpioGroup.add(gpioBase);

  const gpioPinMeshes = [];
  const pinGeo = new THREE.BoxGeometry(0.055, 0.34, 0.055);
  const collarGeo = new THREE.BoxGeometry(0.115, 0.07, 0.115);
  const goldMat = new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.9, roughness: 0.22 });

  GPIO_PINS.forEach((p, idx) => {
    const col = Math.floor(idx / 2);
    const row = idx % 2;
    const px = -1.64 + col * 0.172;
    const pz = row === 0 ? 0.085 : -0.085;

    const pin = new THREE.Mesh(pinGeo, goldMat);
    pin.position.set(px, 0.24, pz);
    gpioGroup.add(pin);

    const collarMat = new THREE.MeshStandardMaterial({
      color: p.color,
      emissive: p.color,
      emissiveIntensity: 0.25,
      roughness: 0.35,
    });
    const collar = new THREE.Mesh(collarGeo, collarMat);
    collar.position.set(px, 0.135, pz);
    gpioGroup.add(collar);
    gpioPinMeshes.push({ mesh: collar, mat: collarMat, group: p.group });
  });
  registerPickable(gpioGroup, 'gpio');

  // === 5. MICROSD CARD SLOT ===
  const sdGroup = new THREE.Group();
  sdGroup.position.set(-2.92, 0.04, 0.05);
  boardGroup.add(sdGroup);

  const sdCage = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.08, 0.72),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.3 }),
  );
  sdCage.position.set(0.18, -0.08, 0);
  sdGroup.add(sdCage);

  const sdCard = new THREE.Mesh(
    new RoundedBoxGeometry(0.46, 0.045, 0.56, 2, 0.01),
    new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.42, metalness: 0.12 }),
  );
  sdCard.position.set(-0.16, -0.08, 0);
  sdGroup.add(sdCard);

  const sdStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.048, 0.54),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.4 }),
  );
  sdStripe.position.set(-0.28, -0.08, 0);
  sdGroup.add(sdStripe);

  const pwrLedMat = new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 1.4 });
  const pwrLed = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.08), pwrLedMat);
  pwrLed.position.set(-2.72, 0.1, 1.38);
  boardGroup.add(pwrLed);

  const actLedMat = new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#22c55e', emissiveIntensity: 1.2 });
  const actLed = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.08), actLedMat);
  actLed.position.set(-2.72, 0.1, 1.18);
  boardGroup.add(actLed);
  registerPickable(sdGroup, 'sd');

  // === 6. FRONT PORTS: USB-C 5V, DUAL MICRO-HDMI, CSI ===
  const metalPortMat = new THREE.MeshStandardMaterial({ color: '#d4d4d8', metalness: 0.88, roughness: 0.24 });
  const darkCavityMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.7 });

  const usbc = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.18, 0.34, 2, 0.04), metalPortMat);
  usbc.position.set(-2.12, 0.16, 1.82);
  boardGroup.add(usbc);
  const usbcPlug = new THREE.Mesh(
    new RoundedBoxGeometry(0.32, 0.16, 0.44, 2, 0.04),
    new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.45, metalness: 0.25 }),
  );
  usbcPlug.position.set(-2.12, 0.16, 2.15);
  boardGroup.add(usbcPlug);
  const usbcCable = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.12, 0.36, 2.32),
        new THREE.Vector3(-2.45, 0.12, 3.25),
        new THREE.Vector3(-4.2, 0.06, 4.15),
        new THREE.Vector3(-6.4, 0.06, 4.8),
      ]),
      24, 0.055, 8, false,
    ),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55 }),
  );
  scene.add(usbcCable);

  const hdmiPortsGroup = new THREE.Group();
  [-1.22, -0.46].forEach((hx) => {
    const port = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.16, 0.34, 2, 0.03), metalPortMat);
    port.position.set(hx, 0.15, 1.82);
    hdmiPortsGroup.add(port);
  });
  boardGroup.add(hdmiPortsGroup);
  registerPickable(hdmiPortsGroup, 'hdmi');

  const csiPort = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.16, 0.2),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 }),
  );
  csiPort.position.set(0.78, 0.15, 1.48);
  boardGroup.add(csiPort);
  registerPickable(csiPort, 'camera');

  // === 7. RIGHT-EDGE PORTS: RJ45 + 2× USB 3.0 + 2× USB 2.0 ===
  const rightPorts = new THREE.Group();
  boardGroup.add(rightPorts);

  const rj45 = new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.62, 0.76, 2, 0.03), metalPortMat);
  rj45.position.set(2.68, 0.38, 1.15);
  rightPorts.add(rj45);

  const rj45Hole = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.38, 0.48), darkCavityMat);
  rj45Hole.position.set(3.07, 0.38, 1.15);
  rightPorts.add(rj45Hole);

  const ethLedGreenMat = new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#22c55e', emissiveIntensity: 1.3 });
  const ethLedAmberMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#f59e0b', emissiveIntensity: 1.1 });
  const ethLed1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.09), ethLedGreenMat);
  ethLed1.position.set(3.06, 0.6, 0.92);
  rightPorts.add(ethLed1);
  const ethLed2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.09), ethLedAmberMat);
  ethLed2.position.set(3.06, 0.6, 1.38);
  rightPorts.add(ethLed2);

  const usb3 = new THREE.Mesh(new RoundedBoxGeometry(0.74, 0.66, 0.66, 2, 0.03), metalPortMat);
  usb3.position.set(2.68, 0.4, -0.05);
  rightPorts.add(usb3);
  const blueTongueMat = new THREE.MeshStandardMaterial({ color: '#2563eb', emissive: '#1d4ed8', emissiveIntensity: 0.35 });
  [0.26, 0.54].forEach((uy) => {
    const hole = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.48), darkCavityMat);
    hole.position.set(3.05, uy, -0.05);
    rightPorts.add(hole);
    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.42), blueTongueMat);
    tongue.position.set(3.04, uy + 0.04, -0.05);
    rightPorts.add(tongue);
  });

  const usb2 = new THREE.Mesh(new RoundedBoxGeometry(0.74, 0.66, 0.66, 2, 0.03), metalPortMat);
  usb2.position.set(2.68, 0.4, -1.06);
  rightPorts.add(usb2);
  [0.26, 0.54].forEach((uy) => {
    const hole = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.48), darkCavityMat);
    hole.position.set(3.05, uy, -1.06);
    rightPorts.add(hole);
  });
  registerPickable(rightPorts, 'network');

  // === PERIPHERAL 1: MINI HDMI MONITOR ===
  const monitorGroup = new THREE.Group();
  monitorGroup.position.set(-4.1, 0, -2.55);
  monitorGroup.rotation.y = 0.52;
  scene.add(monitorGroup);

  const monBase = new THREE.Mesh(
    new RoundedBoxGeometry(1.5, 0.1, 1.0, 2, 0.03),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.55 }),
  );
  monBase.position.y = 0.05;
  monitorGroup.add(monBase);

  const monNeck = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.65, 0.18),
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.4, metalness: 0.6 }),
  );
  monNeck.position.set(0, 0.4, -0.15);
  monitorGroup.add(monNeck);

  const monBezel = new THREE.Mesh(
    new RoundedBoxGeometry(3.55, 2.26, 0.16, 3, 0.05),
    new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35, metalness: 0.45 }),
  );
  monBezel.position.set(0, 1.68, 0);
  monitorGroup.add(monBezel);

  const hdmiScreen = createHdmiScreen();
  const monDisplay = new THREE.Mesh(
    new THREE.PlaneGeometry(3.32, 2.04),
    new THREE.MeshBasicMaterial({ map: hdmiScreen.texture }),
  );
  monDisplay.position.set(0, 1.68, 0.088);
  monitorGroup.add(monDisplay);
  registerPickable(monitorGroup, 'hdmi');

  const hdmiCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.22, 0.36, 2.02),
    new THREE.Vector3(-2.3, 0.25, 2.55),
    new THREE.Vector3(-4.1, 0.22, 0.8),
    new THREE.Vector3(-4.2, 0.72, -2.3),
  ]);
  const hdmiCable = new THREE.Mesh(
    new THREE.TubeGeometry(hdmiCurve, 28, 0.055, 8, false),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55 }),
  );
  scene.add(hdmiCable);

  // === PERIPHERAL 2: CSI CAMERA MODULE ===
  const camGroup = new THREE.Group();
  camGroup.position.set(1.15, 0, 3.35);
  camGroup.rotation.y = -0.32;
  scene.add(camGroup);

  const camStand = new THREE.Mesh(
    new RoundedBoxGeometry(1.15, 0.1, 0.85, 2, 0.02),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5, metalness: 0.4 }),
  );
  camStand.position.y = 0.05;
  camGroup.add(camStand);

  const camPcb = new THREE.Mesh(
    new RoundedBoxGeometry(0.95, 0.86, 0.1, 2, 0.02),
    new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.45, metalness: 0.18 }),
  );
  camPcb.position.set(0, 0.54, 0);
  camPcb.rotation.x = -0.18;
  camGroup.add(camPcb);

  const camBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.28, 0.26, 24),
    new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.3, metalness: 0.55 }),
  );
  camBarrel.rotation.x = Math.PI / 2 - 0.18;
  camBarrel.position.set(0, 0.56, 0.16);
  camGroup.add(camBarrel);

  const camGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.04, 24),
    new THREE.MeshStandardMaterial({ color: '#0ea5e9', emissive: '#0284c7', emissiveIntensity: 0.55, roughness: 0.08, metalness: 0.85 }),
  );
  camGlass.rotation.x = Math.PI / 2 - 0.18;
  camGlass.position.set(0, 0.58, 0.29);
  camGroup.add(camGlass);

  const camLedMat = new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 0.2 });
  const camLed = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), camLedMat);
  camLed.position.set(0.32, 0.78, 0.08);
  camGroup.add(camLed);
  registerPickable(camGroup, 'camera');

  const csiCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.78, 0.39, 1.56),
    new THREE.Vector3(0.86, 0.56, 2.05),
    new THREE.Vector3(1.02, 0.42, 2.68),
    new THREE.Vector3(1.15, 0.34, 3.24),
  ]);
  const csiRibbon = new THREE.Mesh(
    createFlatRibbonGeometry(csiCurve, 0.44, 24),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.48, metalness: 0.06, side: THREE.DoubleSide }),
  );
  scene.add(csiRibbon);

  // === PERIPHERAL 3: 40-PIN GPIO TRAFFIC LIGHT BREAKOUT ===
  const breadGroup = new THREE.Group();
  breadGroup.position.set(0.85, 0, -3.45);
  scene.add(breadGroup);

  const bbTex = makeBreadboardTexture();
  const bbSideMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.55 });
  const bbTopMat = new THREE.MeshStandardMaterial({ map: bbTex, roughness: 0.52 });
  const breadboard = new THREE.Mesh(
    new RoundedBoxGeometry(2.55, 0.18, 1.25, 3, 0.03),
    [bbSideMat, bbSideMat, bbTopMat, bbSideMat, bbSideMat, bbSideMat],
  );
  breadboard.position.y = 0.09;
  breadGroup.add(breadboard);
  const resMat = new THREE.MeshStandardMaterial({ color: '#d6a168', roughness: 0.5 });
  [-0.78, -0.3, 0.18].forEach((rx) => {
    const res = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 8), resMat);
    res.rotation.x = Math.PI / 2;
    res.position.set(rx, 0.21, -0.25);
    breadGroup.add(res);
  });

  const trafficColors = ['#ef4444', '#facc15', '#22c55e'];
  const trafficMats = [];
  trafficColors.forEach((col, i) => {
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.18, 12),
      new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.75, roughness: 0.3 }),
    );
    stem.position.set(-0.78 + i * 0.48, 0.25, 0.1);
    breadGroup.add(stem);

    const bulbMat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.2, roughness: 0.18 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 18), bulbMat);
    bulb.position.set(-0.78 + i * 0.48, 0.42, 0.1);
    breadGroup.add(bulb);
    trafficMats.push(bulbMat);
  });

  const dhtSensor = new THREE.Mesh(
    new RoundedBoxGeometry(0.42, 0.48, 0.24, 2, 0.03),
    new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.35, metalness: 0.15 }),
  );
  dhtSensor.position.set(0.75, 0.42, 0.05);
  breadGroup.add(dhtSensor);
  registerPickable(breadGroup, 'gpio');

  const jumperSpecs = [
    { from: [-0.8, 0.56, -1.66], to: [0.05, 0.22, -3.2], color: '#ef4444' },
    { from: [-0.45, 0.56, -1.66], to: [0.55, 0.22, -3.2], color: '#facc15' },
    { from: [-0.1, 0.56, -1.66], to: [1.05, 0.22, -3.2], color: '#22c55e' },
    { from: [0.42, 0.56, -1.66], to: [1.6, 0.22, -3.2], color: '#38bdf8' },
  ];
  jumperSpecs.forEach((j) => {
    const mid = new THREE.Vector3((j.from[0] + j.to[0]) / 2, 0.92, (j.from[2] + j.to[2]) / 2);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(...j.from), mid, new THREE.Vector3(...j.to)]);
    const wire = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 18, 0.03, 6, false),
      new THREE.MeshStandardMaterial({ color: j.color, roughness: 0.45 }),
    );
    scene.add(wire);
  });

  // === PERIPHERAL 4: GIGABIT ETHERNET ROUTER ===
  const routerGroup = new THREE.Group();
  routerGroup.position.set(4.15, 0, 2.55);
  routerGroup.rotation.y = -0.55;
  scene.add(routerGroup);

  const routerBody = new THREE.Mesh(
    new RoundedBoxGeometry(1.65, 0.36, 1.15, 3, 0.05),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.35, metalness: 0.45 }),
  );
  routerBody.position.y = 0.18;
  routerGroup.add(routerBody);

  [-0.58, 0.58].forEach((ax) => {
    const ant = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.05, 1.15, 10),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4 }),
    );
    ant.position.set(ax, 0.72, -0.42);
    ant.rotation.z = ax < 0 ? 0.12 : -0.12;
    routerGroup.add(ant);
  });

  const routerLedMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#38bdf8', emissiveIntensity: 1.1 });
  [-0.4, -0.15, 0.1].forEach((lx) => {
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.05), routerLedMat);
    led.position.set(lx, 0.24, 0.58);
    routerGroup.add(led);
  });
  registerPickable(routerGroup, 'network');

  const ethCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(3.08, 0.55, 1.15),
    new THREE.Vector3(3.68, 0.36, 1.55),
    new THREE.Vector3(3.92, 0.22, 2.15),
  ]);
  const ethCable = new THREE.Mesh(
    new THREE.TubeGeometry(ethCurve, 18, 0.055, 8, false),
    new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.45 }),
  );
  scene.add(ethCable);

  // === DATA PACKET FLOW PATHS ===
  const busSpecs = {
    'cpu-ram': {
      color: '#a855f7',
      curve: new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.35, 0.42, -0.35),
        new THREE.Vector3(-0.35, 0.56, -0.68),
        new THREE.Vector3(-0.35, 0.42, -1.02),
      ]),
    },
    'sd-soc': {
      color: '#fbbf24',
      curve: new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.85, 0.34, 0.05),
        new THREE.Vector3(-1.6, 0.52, 0.05),
        new THREE.Vector3(-0.45, 0.42, 0.05),
      ]),
    },
    'soc-gpio': {
      color: '#22c55e',
      curve: new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.15, 0.42, -0.45),
        new THREE.Vector3(-0.15, 0.72, -1.66),
        new THREE.Vector3(0.4, 0.85, -2.5),
        new THREE.Vector3(0.75, 0.35, -3.25),
      ]),
    },
    'soc-hdmi': {
      color: '#38bdf8',
      curve: new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.55, 0.42, 0.45),
        new THREE.Vector3(-1.22, 0.44, 1.9),
        new THREE.Vector3(-3.3, 0.4, 1.2),
        new THREE.Vector3(-4.15, 1.15, -2.2),
      ]),
    },
    'cam-soc': {
      color: '#06b6d4',
      curve: new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.12, 0.48, 3.1),
        new THREE.Vector3(0.9, 0.62, 1.95),
        new THREE.Vector3(0.35, 0.48, 0.85),
        new THREE.Vector3(-0.2, 0.44, 0.25),
      ]),
    },
    'soc-net': {
      color: '#f59e0b',
      curve: new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.25, 0.42, 0.15),
        new THREE.Vector3(1.25, 0.48, 0.55),
        new THREE.Vector3(2.85, 0.62, 1.15),
        new THREE.Vector3(3.95, 0.32, 2.25),
      ]),
    },
  };

  const packetOrbs = [];
  const orbGeo = new THREE.SphereGeometry(0.085, 12, 12);
  Object.entries(busSpecs).forEach(([busId, spec]) => {
    for (let i = 0; i < 3; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: spec.color });
      const orb = new THREE.Mesh(orbGeo, mat);
      orb.visible = false;
      scene.add(orb);
      packetOrbs.push({ busId, curve: spec.curve, mesh: orb, phase: i / 3 });
    }
  });

  const selRing = new THREE.Mesh(
    new THREE.RingGeometry(0.65, 0.78, 36),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.78, side: THREE.DoubleSide }),
  );
  selRing.rotation.x = -Math.PI / 2;
  selRing.position.set(-0.35, 0.34, 0.05);
  scene.add(selRing);

  const PART_RING_POS = {
    soc:     { pos: [-0.35, 0.34, 0.05], scale: 1.15 },
    ram:     { pos: [-0.35, 0.34, -1.04], scale: 0.85 },
    sd:      { pos: [-2.85, 0.2, 0.05], scale: 0.75 },
    gpio:    { pos: [-0.28, 0.34, -1.66], scale: 1.25 },
    hdmi:    { pos: [-4.1, 0.14, -2.55], scale: 1.65 },
    camera:  { pos: [1.15, 0.14, 3.35], scale: 1.0 },
    network: { pos: [2.68, 0.34, 0.25], scale: 1.35 },
  };

  const camGoalPos = new THREE.Vector3(...initCam.pos);
  const camGoalTarget = new THREE.Vector3(...initCam.target);
  let activePresetName = 'overview';
  let camLerping = false;

  controls.addEventListener('start', () => { camLerping = false; });

  function setCameraPreset(presetName) {
    activePresetName = presetName || 'overview';
    const map = isPortrait() ? PORTRAIT_CAMERAS : CAM_PRESETS;
    const p = map[activePresetName] || map.overview;
    camGoalPos.set(...p.pos);
    camGoalTarget.set(...p.target);
    camLerping = true;
  }

  function focusPart(partId) {
    const map = isPortrait() ? PORTRAIT_PART_CAMERAS : PART_CAMERAS;
    const p = map[partId];
    if (!p) return;
    camGoalPos.set(...p.pos);
    camGoalTarget.set(...p.target);
    camLerping = true;
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downX = 0;
  let downY = 0;

  canvas.addEventListener('pointerdown', (e) => { downX = e.clientX; downY = e.clientY; });
  canvas.addEventListener('pointerup', (e) => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickables, false);
    if (hits.length > 0 && hits[0].object.userData.partId) {
      if (onSelectPart) onSelectPart(hits[0].object.userData.partId);
    }
  });

  let currentState = { xray: false, selectedPart: 'soc', pinFilter: 'all', lang: 'zh' };
  let currentMetrics = {
    bootStage: 4, isBooted: true, coreLoads: [20, 18, 12, 10], avgCpu: 15,
    ramUsedMb: 1340, ramPct: 16, gpuLoad: 30, powerWatts: 3.6, tempC: 48,
    activeBuses: ['cpu-ram', 'soc-hdmi'], gpioActive: true, cameraActive: false, webActive: false, netPacketsPerSec: 0,
  };

  function setTheme(theme) {
    const isDark = theme === 'dark';
    const bgHex = isDark ? '#0b1322' : '#d9edf7';
    scene.background = new THREE.Color(bgHex);
    if (scene.fog) scene.fog.color.set(bgHex);
    const nextTex = makeMatTexture(isDark);
    matMesh.material.map = nextTex;
    matMesh.material.needsUpdate = true;
    matTex.dispose();
    matTex = nextTex;
    hemi.intensity = isDark ? 1.05 : 1.35;
    keyLight.intensity = isDark ? 1.45 : 1.65;
  }

  function updateState(state, metrics, lang) {
    currentState = { ...state, lang };
    currentMetrics = metrics;
    const ring = PART_RING_POS[state.selectedPart] || PART_RING_POS.soc;
    selRing.position.set(...ring.pos);
    selRing.scale.setScalar(ring.scale);

    gpioPinMeshes.forEach(({ mat, group }) => {
      const match = state.pinFilter === 'all' || group === state.pinFilter;
      mat.emissiveIntensity = match ? (state.pinFilter === 'all' ? 0.3 : 1.3) : 0.04;
      mat.opacity = match ? 1 : 0.35;
      mat.transparent = !match;
    });
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  resize();
  window.addEventListener('resize', resize);

  let rafId = 0;
  let lastTime = performance.now();
  let elapsed = 0;
  let screenAccum = 0;
  let renders = 0;

  function tick(now) {
    rafId = requestAnimationFrame(tick);
    if (document.hidden) { lastTime = now; return; }
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += dt;

    if (camLerping) {
      const alpha = 1 - Math.exp(-5.5 * dt);
      camera.position.lerp(camGoalPos, alpha);
      controls.target.lerp(camGoalTarget, alpha);
      if (camera.position.distanceTo(camGoalPos) < 0.04) camLerping = false;
    }
    controls.update();
    if (scene.fog) {
      const d = camera.position.distanceTo(controls.target);
      scene.fog.near = Math.max(12, d * 1.15);
      scene.fog.far = Math.max(28, d * 2.45);
    }

    const targetLidY = currentState.xray ? 1.18 : 0.14;
    const targetLidOp = currentState.xray ? 0.24 : 1.0;
    socLid.position.y += (targetLidY - socLid.position.y) * Math.min(1, dt * 8);
    socLidMat.opacity += (targetLidOp - socLidMat.opacity) * Math.min(1, dt * 8);

    coreBars.forEach((bar, i) => {
      const load = currentMetrics.coreLoads[i] || 0;
      const pulse = load > 0 ? Math.sin(elapsed * 4.5 + i * 1.3) * 0.06 : 0;
      const targetScale = currentState.xray ? Math.max(0.08, (load / 100) * 1.05 + pulse) : 0.08;
      bar.scale.y += (targetScale - bar.scale.y) * Math.min(1, dt * 7);
      bar.position.y = 0.13 + bar.scale.y * 0.275;
    });

    gpuMat.emissiveIntensity = currentMetrics.bootStage > 0 ? 0.35 + (currentMetrics.gpuLoad / 100) * 1.1 : 0.05;
    ramGlowMat.opacity = currentState.xray ? 0.85 : 0.15;
    ramGlowBar.scale.x = Math.max(0.08, currentMetrics.ramPct / 100);

    pwrLedMat.emissiveIntensity = currentMetrics.bootStage > 0 ? 1.5 : 0.25;
    actLedMat.emissiveIntensity =
      currentMetrics.bootStage === 2 || currentMetrics.bootStage === 3
        ? (Math.sin(elapsed * 18) > 0 ? 1.8 : 0.15)
        : (currentMetrics.isBooted && Math.sin(elapsed * 3.5) > 0.7 ? 1.2 : 0.1);

    camLedMat.emissiveIntensity = currentMetrics.cameraActive ? (1.1 + Math.sin(elapsed * 7) * 0.5) : 0.08;
    ethLedGreenMat.emissiveIntensity = currentMetrics.bootStage >= 3 ? 1.3 : 0.1;
    ethLedAmberMat.emissiveIntensity = currentMetrics.webActive ? (Math.sin(elapsed * 16) > 0 ? 1.6 : 0.2) : 0.1;
    routerLedMat.emissiveIntensity = currentMetrics.webActive ? (1.0 + Math.sin(elapsed * 10) * 0.5) : 0.3;

    const activeLight = Math.floor(elapsed * 1.4) % 3;
    trafficMats.forEach((m, i) => {
      m.emissiveIntensity = currentMetrics.gpioActive && i === activeLight ? 1.9 : 0.1;
    });

    selRing.material.opacity = 0.55 + Math.sin(elapsed * 3.2) * 0.22;

    const activeSet = new Set(currentMetrics.activeBuses || []);
    packetOrbs.forEach((p) => {
      const on = activeSet.has(p.busId);
      p.mesh.visible = on;
      if (on) {
        const speed = p.busId === 'cam-soc' ? 0.65 : (p.busId === 'soc-net' ? 0.72 : 0.45);
        const t = (elapsed * speed + p.phase) % 1;
        p.curve.getPointAt(t, p.mesh.position);
      }
    });

    screenAccum += dt;
    if (screenAccum >= 0.125) {
      screenAccum = 0;
      hdmiScreen.draw(currentMetrics, currentState.lang, elapsed);
    }

    renderer.render(scene, camera);
    renders += 1;
  }

  hdmiScreen.draw(currentMetrics, currentState.lang, 0);
  rafId = requestAnimationFrame(tick);

  const api = {
    get renders() { return renders; },
    setCameraPreset,
    focusPart,
    setTheme,
    updateState,
    dispose() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      controls.dispose();
      if (pmrem) pmrem.dispose();
      renderer.dispose();
    },
  };

  window.__rpiScene = api;
  return api;
}
