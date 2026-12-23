import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

const CAMERA_PRESETS = {
  overview:  { pos: new THREE.Vector3(0.95, 3.05, 7.65), target: new THREE.Vector3(0.88, 1.52, 0) },
  rig:       { pos: new THREE.Vector3(0.48, 2.38, 5.10), target: new THREE.Vector3(0.55, 1.52, 0) },
  molecules: { pos: new THREE.Vector3(-0.18, 1.88, 3.45), target: new THREE.Vector3(0.22, 1.48, 0) },
  gauge:     { pos: new THREE.Vector3(1.62, 2.18, 3.40), target: new THREE.Vector3(1.30, 1.88, 0.22) },
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function makeWoodTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#c88c52';
  ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 42; i++) {
    const y = (i / 42) * 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(138, 84, 38, 0.14)' : 'rgba(244, 206, 158, 0.10)';
    ctx.fillRect(0, y, 512, 3 + (i % 4));
  }
  ctx.strokeStyle = 'rgba(104, 62, 26, 0.22)';
  ctx.lineWidth = 2;
  for (let p = 64; p < 256; p += 64) {
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

function makePegboardTexture(dark = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = dark ? '#222c3f' : '#dfd5c3';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = dark ? 'rgba(10, 15, 24, 0.55)' : 'rgba(110, 92, 68, 0.26)';
  for (let y = 16; y < 256; y += 24) {
    for (let x = 16; x < 512; x += 24) {
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLabelSprite(text, theme = 'light') {
  const canvas = document.createElement('canvas');
  canvas.width = 420;
  canvas.height = 80;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;

  function draw(nextText, nextTheme) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const dark = nextTheme === 'dark';
    ctx.fillStyle = dark ? 'rgba(17, 25, 40, 0.90)' : 'rgba(255, 251, 242, 0.94)';
    ctx.strokeStyle = dark ? 'rgba(251, 191, 36, 0.72)' : 'rgba(30, 41, 59, 0.82)';
    ctx.lineWidth = 4;
    const r = 24;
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
    ctx.fillStyle = dark ? '#fef3c7' : '#1e293b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(nextText, canvas.width / 2, canvas.height / 2 + 1);
    tex.needsUpdate = true;
  }

  draw(text, theme);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.55, 0.30, 1);
  sprite.userData.redraw = draw;
  return sprite;
}

function createPressureGauge({ maxKpa = 450, redStartKpa = 300, stepKpa = 100 } = {}) {
  const group = new THREE.Group();

  // Brass casing
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a147,
    metalness: 0.78,
    roughness: 0.26,
  });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 32), brassMat);
  body.rotation.x = Math.PI / 2;
  group.add(body);

  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.04, 14, 36), brassMat);
  bezel.position.z = 0.08;
  group.add(bezel);

  // Dial face CanvasTexture
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const cx = 256;
  const cy = 256;

  ctx.fillStyle = '#fdfaf2';
  ctx.beginPath();
  ctx.arc(cx, cy, 246, 0, Math.PI * 2);
  ctx.fill();

  const startAng = Math.PI * 0.75; // 135 deg (bottom-left)
  const sweep = Math.PI * 1.5;     // 270 deg clockwise

  // Safe / Warn / Red arcs
  const redFrac = clamp(redStartKpa / maxKpa, 0.4, 0.9);
  const warnFrac = redFrac * 0.65;

  function drawArc(f0, f1, color) {
    ctx.beginPath();
    ctx.arc(cx, cy, 204, startAng + sweep * f0, startAng + sweep * f1);
    ctx.strokeStyle = color;
    ctx.lineWidth = 22;
    ctx.stroke();
  }
  drawArc(0, warnFrac, '#22c55e');
  drawArc(warnFrac, redFrac, '#f59e0b');
  drawArc(redFrac, 1, '#ef4444');

  // Ticks & labels
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#1e293b';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 32px system-ui, sans-serif';
  const majorCount = Math.floor(maxKpa / stepKpa);
  for (let i = 0; i <= majorCount * 2; i++) {
    const val = (i * stepKpa) / 2;
    if (val > maxKpa) break;
    const f = val / maxKpa;
    const ang = startAng + sweep * f;
    const isMajor = i % 2 === 0;
    const r0 = isMajor ? 168 : 182;
    const r1 = 216;
    ctx.lineWidth = isMajor ? 6 : 3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
    ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
    ctx.stroke();

    if (isMajor) {
      const rl = 132;
      ctx.fillText(String(Math.round(val)), cx + Math.cos(ang) * rl, cy + Math.sin(ang) * rl);
    }
  }

  ctx.font = '800 34px system-ui, sans-serif';
  ctx.fillStyle = '#475569';
  ctx.fillText('kPa', cx, cy + 115);

  const dialTex = new THREE.CanvasTexture(canvas);
  dialTex.colorSpace = THREE.SRGBColorSpace;
  const dial = new THREE.Mesh(
    new THREE.CircleGeometry(0.38, 32),
    new THREE.MeshBasicMaterial({ map: dialTex }),
  );
  dial.position.z = 0.082;
  group.add(dial);

  // Rotating 3D red needle
  const needlePivot = new THREE.Group();
  needlePivot.position.z = 0.095;
  const needleMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    roughness: 0.35,
    metalness: 0.2,
  });
  const needleMesh = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.29, 0.014), needleMat);
  needleMesh.position.y = 0.11;
  needlePivot.add(needleMesh);

  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.03, 18), brassMat);
  pin.rotation.x = Math.PI / 2;
  needlePivot.add(pin);
  group.add(needlePivot);

  // Subtle warning ring glow around bezel
  const warnRingMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0,
  });
  const warnRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.026, 10, 32), warnRingMat);
  warnRing.position.z = 0.07;
  group.add(warnRing);

  // Glass cover
  const glass = new THREE.Mesh(
    new THREE.CircleGeometry(0.385, 32),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.16,
      roughness: 0.08,
      metalness: 0.1,
    }),
  );
  glass.position.z = 0.112;
  group.add(glass);

  let currentKpa = 101.3;
  let targetKpa = 101.3;

  function setPressure(kpa) {
    targetKpa = clamp(kpa, 0, maxKpa);
  }

  function update(dt, elapsed) {
    currentKpa = lerp(currentKpa, targetKpa, Math.min(1, dt * 8));
    const frac = clamp(currentKpa / maxKpa, 0, 1);
    // Needle starts pointing down-left (+135 deg in Z) and sweeps clockwise (-270 deg)
    const angle = THREE.MathUtils.degToRad(135 - frac * 270);
    needlePivot.rotation.z = angle;

    const isRed = currentKpa >= redStartKpa;
    warnRingMat.opacity = isRed ? (0.45 + 0.4 * Math.sin(elapsed * 8)) : 0;
  }

  return { group, setPressure, update };
}

function moleculeColor(tempC, pressureAtm, targetColor) {
  // Thermal coloring when temp departs from room temp; otherwise pressure coloring
  if (tempC <= 12) {
    targetColor.setHex(0x38bdf8); // icy sky blue
  } else if (tempC >= 48) {
    const t = clamp((tempC - 48) / 42, 0, 1);
    targetColor.setHex(0xf59e0b).lerp(new THREE.Color(0xef4444), t);
  } else {
    const p = clamp((pressureAtm - 1) / 2.6, 0, 1);
    const cool = new THREE.Color(0x2dd4bf);
    const warm = new THREE.Color(0xf59e0b);
    const hot = new THREE.Color(0xf43f5e);
    if (p < 0.5) {
      targetColor.copy(cool).lerp(warm, p * 2);
    } else {
      targetColor.copy(warm).lerp(hot, (p - 0.5) * 2);
    }
  }
  return targetColor;
}

export function createAirGarageScene(canvas, { onInteract } = {}) {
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
  renderer.toneMappingExposure = 1.06;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xebe4d6);
  scene.fog = new THREE.Fog(0xebe4d6, 16, 40);

  if (!isSoftwareGL) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
  }

  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 80);
  camera.position.copy(CAMERA_PRESETS.overview.pos);

  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(CAMERA_PRESETS.overview.target);
  controls.enableDamping = false; // prevent damping drift when idle
  controls.minDistance = 2.4;
  controls.maxDistance = 12.5;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minPolarAngle = 0.22;
  controls.update();

  let userDragging = false;
  let activeTransition = null;
  controls.addEventListener('start', () => {
    userDragging = true;
    activeTransition = null;
    if (onInteract) onInteract();
  });
  controls.addEventListener('end', () => {
    userDragging = false;
  });

  // =====================================================================
  // Lighting
  // =====================================================================
  const hemiLight = new THREE.HemisphereLight(0xfff7e6, 0x7c6f60, 1.05);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff4de, 1.35);
  keyLight.position.set(5, 8.5, 6);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.55);
  rimLight.position.set(-6, 4, -4);
  scene.add(rimLight);

  const lampLight = new THREE.PointLight(0xffd28a, 1.1, 14, 1.6);
  lampLight.position.set(0, 4.1, 0.4);
  scene.add(lampLight);

  // =====================================================================
  // Warm Maker Garage Environment
  // =====================================================================
  const garageGroup = new THREE.Group();
  scene.add(garageGroup);

  const woodTex = makeWoodTexture();
  const benchTopMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.58,
    metalness: 0.04,
  });
  const benchTop = new THREE.Mesh(new RoundedBoxGeometry(9.2, 0.24, 3.8, 4, 0.04), benchTopMat);
  benchTop.position.set(0, -0.12, 0);
  garageGroup.add(benchTop);

  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.55, roughness: 0.42 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.18 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a147, metalness: 0.78, roughness: 0.26 });

  // Workbench trim & legs
  const frontTrim = new THREE.Mesh(new THREE.BoxGeometry(9.24, 0.08, 0.06), steelMat);
  frontTrim.position.set(0, -0.12, 1.9);
  garageGroup.add(frontTrim);

  [[-4.1, -1.5], [4.1, -1.5], [-4.1, 1.5], [4.1, 1.5]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 0.18), steelMat);
    leg.position.set(lx, -1.32, lz);
    garageGroup.add(leg);
  });

  // Rubber lab mat under hero rig
  const matMesh = new THREE.Mesh(
    new RoundedBoxGeometry(3.5, 0.03, 2.2, 2, 0.01),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88, metalness: 0.05 }),
  );
  matMesh.position.set(0.15, 0.015, 0.05);
  garageGroup.add(matMesh);

  // Pegboard tool wall
  let pegTexLight = makePegboardTexture(false);
  let pegTexDark = makePegboardTexture(true);
  const pegboardMat = new THREE.MeshStandardMaterial({ map: pegTexLight, roughness: 0.82 });
  const pegboard = new THREE.Mesh(new RoundedBoxGeometry(9.2, 4.4, 0.12, 3, 0.03), pegboardMat);
  pegboard.position.set(0, 2.1, -1.96);
  garageGroup.add(pegboard);

  // Decorative workshop wrenches & air pipe on pegboard
  const wrenchMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.72, roughness: 0.3 });
  [-2.6, -2.1, -1.6].forEach((wx, idx) => {
    const h = 0.72 - idx * 0.12;
    const handle = new THREE.Mesh(new RoundedBoxGeometry(0.08, h, 0.03, 2, 0.01), wrenchMat);
    handle.position.set(wx, 2.55, -1.86);
    garageGroup.add(handle);
    const head = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.025, 8, 16, Math.PI * 1.45), wrenchMat);
    head.position.set(wx, 2.55 + h / 2 + 0.04, -1.86);
    head.rotation.z = 0.6;
    garageGroup.add(head);
  });

  // Wall brass air manifold pipe
  const wallPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 8.6, 12), brassMat);
  wallPipe.rotation.z = Math.PI / 2;
  wallPipe.position.set(0, 3.65, -1.82);
  garageGroup.add(wallPipe);

  // Mini workshop air compressor tank on far-left corner
  const tankGroup = new THREE.Group();
  tankGroup.position.set(-3.35, 0.45, -0.55);
  const tankBody = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.36, 0.85, 10, 20),
    new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.35, metalness: 0.25 }),
  );
  tankBody.rotation.z = Math.PI / 2;
  tankGroup.add(tankBody);
  [-0.36, 0.36].forEach((fx) => {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.46), steelMat);
    foot.position.set(fx, -0.38, 0);
    tankGroup.add(foot);
  });
  const motorTop = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.26, 16), steelMat);
  motorTop.position.set(0, 0.45, 0);
  tankGroup.add(motorTop);
  garageGroup.add(tankGroup);

  // Hanging industrial pendant lamp
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.4, 8), steelMat);
  cord.position.set(0, 5.1, 0.2);
  garageGroup.add(cord);
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.55, 0.34, 24, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.45, side: THREE.DoubleSide }),
  );
  shade.position.set(0, 4.35, 0.2);
  garageGroup.add(shade);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), bulbMat);
  bulb.position.set(0, 4.18, 0.2);
  garageGroup.add(bulb);

  // Floating rig label sprite
  const rigLabelSprite = makeLabelSprite('透明大活塞压缩舱', 'light');
  rigLabelSprite.position.set(0.05, 3.22, 0);
  scene.add(rigLabelSprite);

  // =====================================================================
  // RIG 1: Piston & Syringe Compression Rig
  // =====================================================================
  const pistonGroup = new THREE.Group();
  scene.add(pistonGroup);

  const PISTON_X = -0.15;
  const CYL_BOTTOM_Y = 0.28;
  const CYL_HEIGHT = 2.16;
  const CYL_RADIUS = 0.64;

  // Heavy base plate
  const pBase = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.98, 0.24, 32), steelMat);
  pBase.position.set(PISTON_X, 0.14, 0);
  pistonGroup.add(pBase);

  const pFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.78, 0.08, 32), brassMat);
  pFlange.position.set(PISTON_X, 0.28, 0);
  pistonGroup.add(pFlange);

  const pTopRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.055, 14, 36), brassMat);
  pTopRing.rotation.x = Math.PI / 2;
  pTopRing.position.set(PISTON_X, CYL_BOTTOM_Y + CYL_HEIGHT, 0);
  pistonGroup.add(pTopRing);

  // 4 Brass tie rods
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, CYL_HEIGHT + 0.06, 10), brassMat);
    rod.position.set(PISTON_X + Math.cos(a) * 0.74, CYL_BOTTOM_Y + CYL_HEIGHT / 2, Math.sin(a) * 0.74);
    pistonGroup.add(rod);
  }

  // Transparent glass cylinder (no transmission pass for fast WebGL)
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xdff6ff,
    transparent: true,
    opacity: 0.24,
    roughness: 0.08,
    metalness: 0.12,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const glassCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(CYL_RADIUS, CYL_RADIUS, CYL_HEIGHT, 36, 1, true),
    glassMat,
  );
  glassCyl.position.set(PISTON_X, CYL_BOTTOM_Y + CYL_HEIGHT / 2, 0);
  pistonGroup.add(glassCyl);

  // Graduation rings at 25%, 50%, 75%
  [0.25, 0.5, 0.75].forEach((frac) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(CYL_RADIUS + 0.008, 0.012, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.7 }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(PISTON_X, CYL_BOTTOM_Y + CYL_HEIGHT * frac, 0);
    pistonGroup.add(ring);
  });

  // Inner pressure glow wall
  const pressureGlowMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.06,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const pressureGlowCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(CYL_RADIUS - 0.025, CYL_RADIUS - 0.025, 1, 28, 1, true),
    pressureGlowMat,
  );
  pistonGroup.add(pressureGlowCyl);

  // Movable Piston Head & Handle
  const pistonHeadGroup = new THREE.Group();
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.82, metalness: 0.05 });
  const headCore = new THREE.Mesh(new THREE.CylinderGeometry(CYL_RADIUS - 0.03, CYL_RADIUS - 0.03, 0.16, 32), chromeMat);
  pistonHeadGroup.add(headCore);
  [-0.055, 0.055].forEach((oy) => {
    const oRing = new THREE.Mesh(new THREE.TorusGeometry(CYL_RADIUS - 0.025, 0.028, 10, 32), rubberMat);
    oRing.rotation.x = Math.PI / 2;
    oRing.position.y = oy;
    pistonHeadGroup.add(oRing);
  });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.35, 16), chromeMat);
  shaft.position.y = 0.72;
  pistonHeadGroup.add(shaft);
  const handleMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.35, metalness: 0.15 });
  const handleBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.72, 10, 18), handleMat);
  handleBar.rotation.z = Math.PI / 2;
  handleBar.position.y = 1.42;
  pistonHeadGroup.add(handleBar);
  pistonHeadGroup.position.set(PISTON_X, CYL_BOTTOM_Y + CYL_HEIGHT - 0.12, 0);
  pistonGroup.add(pistonHeadGroup);

  // Bottom brass nozzle & removable stopper
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.38, 16), brassMat);
  nozzle.rotation.z = Math.PI / 2;
  nozzle.position.set(PISTON_X - 0.88, 0.38, 0);
  pistonGroup.add(nozzle);

  const stopperPivot = new THREE.Group();
  stopperPivot.position.set(PISTON_X - 1.08, 0.38, 0);
  const stopperMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.115, 0.22, 18),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 }),
  );
  stopperMesh.rotation.z = Math.PI / 2;
  stopperPivot.add(stopperMesh);
  pistonGroup.add(stopperPivot);

  // Vent air-jet puffs when open
  const ventPuffs = [];
  const puffMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0 });
  for (let i = 0; i < 6; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.06 + i * 0.015, 10, 8), puffMat.clone());
    puff.position.set(PISTON_X - 1.2 - i * 0.18, 0.38, 0);
    pistonGroup.add(puff);
    ventPuffs.push(puff);
  }

  // Copper tube & 3D Pressure Gauge for Rig 1
  const pTubeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(PISTON_X + 0.68, 0.42, 0.15),
    new THREE.Vector3(0.95, 0.50, 0.20),
    new THREE.Vector3(1.28, 1.05, 0.22),
    new THREE.Vector3(1.28, 1.52, 0.22),
  ]);
  const pTube = new THREE.Mesh(new THREE.TubeGeometry(pTubeCurve, 24, 0.036, 10, false), brassMat);
  pistonGroup.add(pTube);

  const pistonGauge = createPressureGauge({ maxKpa: 450, redStartKpa: 300, stepKpa: 100 });
  pistonGauge.group.position.set(1.28, 1.92, 0.22);
  pistonGroup.add(pistonGauge.group);

  // Piston Air Molecules (InstancedMesh)
  const PISTON_MOL_MAX = 64;
  const molGeo = new THREE.SphereGeometry(0.048, 10, 8);
  const pistonMolMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });
  const pistonMolMesh = new THREE.InstancedMesh(molGeo, pistonMolMat, PISTON_MOL_MAX);
  pistonGroup.add(pistonMolMesh);

  const pistonMols = Array.from({ length: PISTON_MOL_MAX }, () => {
    const angle = Math.random() * Math.PI * 2;
    const rad = Math.sqrt(Math.random()) * (CYL_RADIUS - 0.11);
    return {
      x: Math.cos(angle) * rad,
      y: CYL_BOTTOM_Y + 0.12 + Math.random() * (CYL_HEIGHT - 0.35),
      z: Math.sin(angle) * rad,
      vx: (Math.random() - 0.5) * 1.4,
      vy: (Math.random() - 0.5) * 1.4,
      vz: (Math.random() - 0.5) * 1.4,
    };
  });

  // =====================================================================
  // RIG 2: Bicycle Tire Pump Station
  // =====================================================================
  const tireGroup = new THREE.Group();
  tireGroup.visible = false;
  scene.add(tireGroup);

  const WHEEL_X = -0.45;
  const WHEEL_Y = 1.44;
  const WHEEL_R = 0.90;

  // Mechanic wheel stand
  const standBase = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.10, 0.95, 3, 0.02), steelMat);
  standBase.position.set(WHEEL_X, 0.06, 0);
  tireGroup.add(standBase);
  [-0.24, 0.24].forEach((sz) => {
    const fork = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.48, 0.07), steelMat);
    fork.position.set(WHEEL_X, 0.78, sz);
    tireGroup.add(fork);
  });

  // Bicycle wheel assembly
  const wheelAssembly = new THREE.Group();
  wheelAssembly.position.set(WHEEL_X, WHEEL_Y, 0);
  tireGroup.add(wheelAssembly);

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x1f2937,
    roughness: 0.75,
    metalness: 0.08,
    transparent: true,
    opacity: 0.44,
  });
  const tireMesh = new THREE.Mesh(new THREE.TorusGeometry(WHEEL_R, 0.20, 22, 48), tireMat);
  wheelAssembly.add(tireMesh);

  const rimMesh = new THREE.Mesh(new THREE.TorusGeometry(WHEEL_R - 0.18, 0.042, 12, 44), chromeMat);
  wheelAssembly.add(rimMesh);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.44, 18), chromeMat);
  hub.rotation.x = Math.PI / 2;
  wheelAssembly.add(hub);

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, WHEEL_R - 0.2, 6), chromeMat);
    spoke.position.set(Math.cos(a) * ((WHEEL_R - 0.2) / 2), Math.sin(a) * ((WHEEL_R - 0.2) / 2), (i % 2 ? 0.05 : -0.05));
    spoke.rotation.z = a - Math.PI / 2;
    wheelAssembly.add(spoke);
  }

  // Brass valve stem at bottom-right of rim
  const valveStem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 10), brassMat);
  valveStem.position.set(0.50, -0.50, 0);
  valveStem.rotation.z = Math.PI / 4;
  wheelAssembly.add(valveStem);

  // Floor Standing Air Pump
  const PUMP_X = 0.92;
  const PUMP_Z = 0.16;
  const pumpBase = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.09, 0.44, 3, 0.02), steelMat);
  pumpBase.position.set(PUMP_X, 0.055, PUMP_Z);
  tireGroup.add(pumpBase);

  const pumpBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.125, 1.56, 20),
    new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.34, metalness: 0.25 }),
  );
  pumpBarrel.position.set(PUMP_X, 0.86, PUMP_Z);
  tireGroup.add(pumpBarrel);

  const pumpCap = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.08, 20), brassMat);
  pumpCap.position.set(PUMP_X, 1.66, PUMP_Z);
  tireGroup.add(pumpCap);

  const pumpHandleGroup = new THREE.Group();
  const pumpRod = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.95, 12), chromeMat);
  pumpRod.position.y = 0.45;
  pumpHandleGroup.add(pumpRod);
  const pumpGrip = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.068, 0.56, 8, 14),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42 }),
  );
  pumpGrip.rotation.z = Math.PI / 2;
  pumpGrip.position.y = 0.94;
  pumpHandleGroup.add(pumpGrip);
  pumpHandleGroup.position.set(PUMP_X, 1.66, PUMP_Z);
  tireGroup.add(pumpHandleGroup);

  // Flexible hose from pump base to tire valve
  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(PUMP_X - 0.12, 0.18, PUMP_Z),
    new THREE.Vector3(0.45, 0.16, 0.28),
    new THREE.Vector3(0.24, 0.48, 0.16),
    new THREE.Vector3(WHEEL_X + 0.50, WHEEL_Y - 0.50, 0),
  ]);
  const hoseMesh = new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 26, 0.03, 10, false), rubberMat);
  tireGroup.add(hoseMesh);

  // Inline 3D Pressure Gauge for Tire Rig
  const tGaugeRiser = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.48, 10), brassMat);
  tGaugeRiser.position.set(1.32, 0.80, 0.22);
  tireGroup.add(tGaugeRiser);
  const tireGauge = createPressureGauge({ maxKpa: 550, redStartKpa: 430, stepKpa: 100 });
  tireGauge.group.position.set(1.32, 1.88, 0.22);
  tireGroup.add(tireGauge.group);

  // Tire Air Molecules (InstancedMesh orbiting/bouncing inside tube)
  const TIRE_MOL_MAX = 84;
  const tireMolMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x2dd4bf,
    emissiveIntensity: 0.5,
    roughness: 0.25,
  });
  const tireMolMesh = new THREE.InstancedMesh(molGeo, tireMolMat, TIRE_MOL_MAX);
  tireGroup.add(tireMolMesh);

  const tireMols = Array.from({ length: TIRE_MOL_MAX }, () => ({
    theta: Math.random() * Math.PI * 2,
    phi: Math.random() * Math.PI * 2,
    rFrac: 0.25 + Math.random() * 0.65,
    dTheta: (Math.random() > 0.5 ? 1 : -1) * (0.6 + Math.random() * 1.1),
    dPhi: (Math.random() - 0.5) * 3.2,
  }));

  // =====================================================================
  // RIG 3: Thermal Expansion Balloon Rig
  // =====================================================================
  const thermalGroup = new THREE.Group();
  thermalGroup.visible = false;
  scene.add(thermalGroup);

  const FLASK_X = -0.15;

  // Heater / Chiller pedestal
  const thermalBase = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.10, 0.18, 32), steelMat);
  thermalBase.position.set(FLASK_X, 0.10, 0);
  thermalGroup.add(thermalBase);

  // Glowing heating coil ring (visible when hot)
  const heatCoilMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0 });
  const heatCoil = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.045, 10, 32), heatCoilMat);
  heatCoil.rotation.x = Math.PI / 2;
  heatCoil.position.set(FLASK_X, 0.21, 0);
  thermalGroup.add(heatCoil);

  // Transparent water bath trough
  const troughGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.96, 0.96, 0.82, 32, 1, true),
    glassMat,
  );
  troughGlass.position.set(FLASK_X, 0.60, 0);
  thermalGroup.add(troughGlass);

  const bathWaterMat = new THREE.MeshStandardMaterial({
    color: 0x67d6c3,
    transparent: true,
    opacity: 0.44,
    roughness: 0.15,
    metalness: 0.05,
    depthWrite: false,
  });
  const bathWater = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.68, 32), bathWaterMat);
  bathWater.position.set(FLASK_X, 0.54, 0);
  thermalGroup.add(bathWater);

  // Floating 3D Ice Cubes (for cold bath)
  const iceGroup = new THREE.Group();
  const iceMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.82,
    roughness: 0.12,
  });
  const iceCubes = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const cube = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.14, 0.18, 2, 0.025), iceMat);
    cube.position.set(FLASK_X + Math.cos(a) * 0.68, 0.85, Math.sin(a) * 0.68);
    cube.rotation.set(0.2 * i, 0.5 * i, 0.15 * i);
    iceGroup.add(cube);
    iceCubes.push({ mesh: cube, phase: i * 1.1 });
  }
  thermalGroup.add(iceGroup);

  // Rising warm heat/steam rings (for hot bath)
  const steamRings = [];
  for (let i = 0; i < 5; i++) {
    const sMat = new THREE.MeshBasicMaterial({ color: 0xfdba74, transparent: true, opacity: 0, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55 + (i % 2) * 0.16, 0.02, 8, 24), sMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(FLASK_X, 0.9 + i * 0.35, 0);
    thermalGroup.add(ring);
    steamRings.push({ mesh: ring, mat: sMat, offset: i * 0.2 });
  }

  // Glass Round-Bottom Flask
  const flaskBody = new THREE.Mesh(new THREE.SphereGeometry(0.46, 28, 22), glassMat);
  flaskBody.position.set(FLASK_X, 0.72, 0);
  thermalGroup.add(flaskBody);

  const flaskNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.52, 24, 1, true), glassMat);
  flaskNeck.position.set(FLASK_X, 1.32, 0);
  thermalGroup.add(flaskNeck);

  const neckLip = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 10, 24), brassMat);
  neckLip.rotation.x = Math.PI / 2;
  neckLip.position.set(FLASK_X, 1.56, 0);
  thermalGroup.add(neckLip);

  // 3D Colorful Latex Balloon on flask mouth
  const balloonPivot = new THREE.Group();
  balloonPivot.position.set(FLASK_X, 1.56, 0);
  thermalGroup.add(balloonPivot);

  const balloonMat = new THREE.MeshStandardMaterial({
    color: 0xff5a5f,
    roughness: 0.28,
    metalness: 0.05,
    transparent: true,
    opacity: 0.56,
  });
  const balloonNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.18, 20), balloonMat);
  balloonNeck.position.y = 0.09;
  balloonPivot.add(balloonNeck);

  const balloonBulb = new THREE.Mesh(new THREE.SphereGeometry(0.46, 30, 24), balloonMat);
  balloonBulb.scale.set(1, 1.14, 1);
  balloonBulb.position.y = 0.62;
  balloonPivot.add(balloonBulb);

  // Side 3D Glass Thermometer
  const thermGroup = new THREE.Group();
  thermGroup.position.set(-1.38, 0.18, 0.15);
  const thermBack = new THREE.Mesh(new RoundedBoxGeometry(0.18, 1.95, 0.06, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
  thermBack.position.y = 1.05;
  thermGroup.add(thermBack);
  const thermBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.25 }));
  thermBulb.position.set(0, 0.22, 0.05);
  thermGroup.add(thermBulb);
  const thermTube = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.58, 12), glassMat);
  thermTube.position.set(0, 1.08, 0.05);
  thermGroup.add(thermTube);
  const mercuryMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.3 });
  const mercuryMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1, 12), mercuryMat);
  mercuryMesh.position.set(0, 0.72, 0.05);
  thermGroup.add(mercuryMesh);
  thermalGroup.add(thermGroup);

  // Pressure tap tube & 3D Gauge for Thermal Rig
  const thTubeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(FLASK_X + 0.16, 1.38, 0.05),
    new THREE.Vector3(0.62, 1.38, 0.14),
    new THREE.Vector3(1.26, 1.46, 0.22),
  ]);
  const thTube = new THREE.Mesh(new THREE.TubeGeometry(thTubeCurve, 18, 0.026, 8, false), brassMat);
  thermalGroup.add(thTube);

  const thermalGauge = createPressureGauge({ maxKpa: 200, redStartKpa: 150, stepKpa: 50 });
  thermalGauge.group.position.set(1.28, 1.88, 0.22);
  thermalGroup.add(thermalGauge.group);

  // Thermal Air Molecules (InstancedMesh inside flask + balloon)
  const THERMAL_MOL_MAX = 48;
  const thermalMolMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x2dd4bf,
    emissiveIntensity: 0.5,
    roughness: 0.25,
  });
  const thermalMolMesh = new THREE.InstancedMesh(molGeo, thermalMolMat, THERMAL_MOL_MAX);
  thermalGroup.add(thermalMolMesh);

  const thermalMols = Array.from({ length: THERMAL_MOL_MAX }, (_, idx) => {
    const inBalloon = idx >= 20;
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * 0.28;
    return {
      inBalloon,
      x: Math.cos(a) * r,
      y: inBalloon ? 2.1 + (Math.random() - 0.5) * 0.45 : 0.72 + (Math.random() - 0.5) * 0.4,
      z: Math.sin(a) * r,
      vx: (Math.random() - 0.5) * 1.4,
      vy: (Math.random() - 0.5) * 1.4,
      vz: (Math.random() - 0.5) * 1.4,
    };
  });

  // =====================================================================
  // Simulation State & Animations
  // =====================================================================
  let latestResult = null;
  let currentTheme = 'light';
  let labels = {
    piston: '透明大活塞压缩舱',
    tire: '自行车轮胎打气站',
    thermal: '热胀冷缩气球台',
  };

  let curPistonY = CYL_BOTTOM_Y + CYL_HEIGHT - 0.12;
  let pistonBounceVel = 0;
  let ventPuffTimer = 0;
  let pumpAnimPhase = 0; // 0..1 when pumping
  let curBalloonScale = 1;
  let curTireScale = 1;

  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  function setView(viewName) {
    const preset = CAMERA_PRESETS[viewName] || CAMERA_PRESETS.overview;
    activeTransition = {
      startPos: camera.position.clone(),
      endPos: preset.pos.clone(),
      startTarget: controls.target.clone(),
      endTarget: preset.target.clone(),
      t: 0,
    };
  }

  function setTheme(theme) {
    currentTheme = theme === 'dark' ? 'dark' : 'light';
    const dark = currentTheme === 'dark';
    const bgHex = dark ? 0x131b2a : 0xebe4d6;
    scene.background.setHex(bgHex);
    scene.fog.color.setHex(bgHex);
    pegboardMat.map = dark ? pegTexDark : pegTexLight;
    pegboardMat.needsUpdate = true;
    hemiLight.intensity = dark ? 0.62 : 1.05;
    keyLight.intensity = dark ? 0.92 : 1.35;
    lampLight.intensity = dark ? 2.1 : 1.05;
    bulbMat.color.setHex(dark ? 0xffdf8e : 0xfff7d6);
    if (latestResult) {
      rigLabelSprite.userData.redraw(labels[latestResult.state.rig] || '', currentTheme);
    }
  }

  function setLabels(nextLabels) {
    labels = { ...labels, ...nextLabels };
    if (latestResult) {
      rigLabelSprite.userData.redraw(labels[latestResult.state.rig] || '', currentTheme);
    }
  }

  function triggerRebound() {
    pistonBounceVel = 2.6;
  }

  function triggerVentPuff() {
    ventPuffTimer = 0.85;
  }

  function triggerPump() {
    pumpAnimPhase = 1.0;
  }

  function applyResult(result) {
    const prevRig = latestResult?.state?.rig;
    const prevVol = latestResult?.state?.pistonVolumePct;
    latestResult = result;
    const { state, piston, tire, thermal } = result;

    pistonGroup.visible = state.rig === 'piston';
    tireGroup.visible = state.rig === 'tire';
    thermalGroup.visible = state.rig === 'thermal';

    if (prevRig !== state.rig) {
      rigLabelSprite.userData.redraw(labels[state.rig] || '', currentTheme);
    }

    if (state.rig === 'piston' && !state.pistonSealed && prevVol !== undefined && prevVol !== state.pistonVolumePct) {
      ventPuffTimer = 0.65;
    }

    pistonGauge.setPressure(piston.pressureKpa);
    tireGauge.setPressure(tire.pressureKpa);
    thermalGauge.setPressure(thermal.pressureKpa);

    // Particle view visibility & X-ray transparency
    pistonMolMesh.visible = state.particleView;
    tireMolMesh.visible = state.particleView;
    thermalMolMesh.visible = state.particleView;

    tireMat.opacity = state.particleView ? 0.42 : 0.96;
    balloonMat.opacity = state.particleView ? 0.52 : 0.92;
  }

  // =====================================================================
  // Main Render Loop (real deltaTime, software WebGL pacing, visibility pause)
  // =====================================================================
  let rafId = 0;
  let lastTime = performance.now();
  let lastRenderTime = 0;
  let elapsed = 0;
  let disposed = false;

  function stepPiston(dt) {
    const { piston, state } = latestResult;
    const targetY = CYL_BOTTOM_Y + 0.14 + (piston.volumePct / 100) * (CYL_HEIGHT - 0.26);

    // Spring-like follow with optional rebound impulse
    const diff = targetY - curPistonY;
    pistonBounceVel += diff * 34 * dt;
    pistonBounceVel *= Math.exp(-8.5 * dt);
    curPistonY = clamp(curPistonY + pistonBounceVel * dt, CYL_BOTTOM_Y + 0.12, CYL_BOTTOM_Y + CYL_HEIGHT - 0.08);
    pistonHeadGroup.position.y = curPistonY;

    // Pressure glow inside cylinder
    const chamberH = Math.max(0.18, curPistonY - CYL_BOTTOM_Y - 0.06);
    pressureGlowCyl.scale.set(1, chamberH, 1);
    pressureGlowCyl.position.set(PISTON_X, CYL_BOTTOM_Y + chamberH / 2, 0);
    const pNorm = clamp((piston.pressureAtm - 1) / 2.6, 0, 1);
    pressureGlowMat.opacity = 0.04 + pNorm * 0.26;
    pressureGlowMat.color.copy(moleculeColor(22, piston.pressureAtm, tmpColor));

    // Stopper open/closed pose
    const targetStopX = state.pistonSealed ? PISTON_X - 1.08 : PISTON_X - 1.38;
    const targetStopRot = state.pistonSealed ? 0 : 0.72;
    stopperPivot.position.x = lerp(stopperPivot.position.x, targetStopX, Math.min(1, dt * 10));
    stopperPivot.rotation.z = lerp(stopperPivot.rotation.z, targetStopRot, Math.min(1, dt * 10));

    // Vent air-jet puffs
    if (ventPuffTimer > 0) {
      ventPuffTimer = Math.max(0, ventPuffTimer - dt);
    }
    for (let i = 0; i < ventPuffs.length; i++) {
      const puff = ventPuffs[i];
      if (!state.pistonSealed && ventPuffTimer > 0) {
        const progress = ((elapsed * 3.2 + i * 0.17) % 1);
        puff.position.set(
          PISTON_X - 1.12 - progress * 1.15,
          0.38 + Math.sin(elapsed * 12 + i) * 0.06 * progress,
          Math.cos(elapsed * 9 + i) * 0.05 * progress,
        );
        const s = 0.6 + progress * 1.4;
        puff.scale.setScalar(s);
        puff.material.opacity = (1 - progress) * 0.65 * Math.min(1, ventPuffTimer * 2);
      } else {
        puff.material.opacity = 0;
      }
    }

    // Molecules bouncing inside cylinder
    if (state.particleView) {
      const speedMult = 0.85 + pNorm * 1.35;
      const topLimit = curPistonY - 0.12;
      const botLimit = CYL_BOTTOM_Y + 0.08;
      const maxR = CYL_RADIUS - 0.09;
      pistonMolMat.emissive.copy(moleculeColor(22, piston.pressureAtm, tmpColor));

      for (let i = 0; i < PISTON_MOL_MAX; i++) {
        if (i >= piston.moleculeCount) {
          dummy.scale.setScalar(0);
          dummy.updateMatrix();
          pistonMolMesh.setMatrixAt(i, dummy.matrix);
          continue;
        }
        const m = pistonMols[i];
        m.x += m.vx * dt * speedMult;
        m.y += m.vy * dt * speedMult;
        m.z += m.vz * dt * speedMult;

        if (m.y < botLimit) { m.y = botLimit; m.vy = Math.abs(m.vy); }
        if (m.y > topLimit) { m.y = topLimit; m.vy = -Math.abs(m.vy); }
        const r2 = m.x * m.x + m.z * m.z;
        if (r2 > maxR * maxR) {
          const r = Math.sqrt(r2);
          const nx = m.x / r;
          const nz = m.z / r;
          m.x = nx * maxR;
          m.z = nz * maxR;
          const dot = m.vx * nx + m.vz * nz;
          if (dot > 0) {
            m.vx -= 2 * dot * nx;
            m.vz -= 2 * dot * nz;
          }
        }
        dummy.position.set(PISTON_X + m.x, m.y, m.z);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        pistonMolMesh.setMatrixAt(i, dummy.matrix);
      }
      pistonMolMesh.instanceMatrix.needsUpdate = true;
    }

    pistonGauge.update(dt, elapsed);
  }

  function stepTire(dt) {
    const { tire, state } = latestResult;

    // Pump stroke animation
    if (pumpAnimPhase > 0) {
      pumpAnimPhase = Math.max(0, pumpAnimPhase - dt * 2.6);
    }
    const strokeDown = Math.sin(pumpAnimPhase * Math.PI);
    pumpHandleGroup.position.y = 1.66 - strokeDown * 0.68;

    // Tire fullness scale (plumpness & slight elastic pulse on pump)
    const targetFull = tire.fullness + strokeDown * 0.04;
    curTireScale = lerp(curTireScale, targetFull, Math.min(1, dt * 8));
    // Flatten slightly on Z when underinflated, plump out when inflated
    tireMesh.scale.set(
      0.92 + curTireScale * 0.08,
      0.86 + curTireScale * 0.14,
      0.55 + curTireScale * 0.55,
    );

    // Subtle wheel idle sway when pumped
    wheelAssembly.rotation.z = Math.sin(elapsed * 2.2) * 0.015 * (tire.pumps > 0 ? 1 : 0);

    // Air molecules orbiting & bouncing inside tire tube
    if (state.particleView) {
      const speedMult = 0.7 + (tire.pressureAtm - 1) * 0.55;
      const tubeR = 0.09 + curTireScale * 0.06;
      tireMolMat.emissive.copy(moleculeColor(22, tire.pressureAtm, tmpColor));

      for (let i = 0; i < TIRE_MOL_MAX; i++) {
        if (i >= tire.moleculeCount) {
          dummy.scale.setScalar(0);
          dummy.updateMatrix();
          tireMolMesh.setMatrixAt(i, dummy.matrix);
          continue;
        }
        const m = tireMols[i];
        m.theta += m.dTheta * dt * speedMult;
        m.phi += m.dPhi * dt * speedMult;
        const rr = m.rFrac * tubeR;
        const ringR = WHEEL_R + Math.cos(m.phi) * rr;
        const x = WHEEL_X + Math.cos(m.theta) * ringR;
        const y = WHEEL_Y + Math.sin(m.theta) * ringR;
        const z = Math.sin(m.phi) * rr * (0.65 + curTireScale * 0.35);
        dummy.position.set(x, y, z);
        dummy.scale.setScalar(0.9);
        dummy.updateMatrix();
        tireMolMesh.setMatrixAt(i, dummy.matrix);
      }
      tireMolMesh.instanceMatrix.needsUpdate = true;
    }

    tireGauge.update(dt, elapsed);
  }

  function stepThermal(dt) {
    const { thermal, state } = latestResult;

    // Water bath color transition
    const coldCol = new THREE.Color(0x52c4ff);
    const roomCol = new THREE.Color(0x67d6c3);
    const hotCol = new THREE.Color(0xf97316);
    if (thermal.tempC <= 22) {
      const f = clamp(thermal.tempC / 22, 0, 1);
      tmpColor.copy(coldCol).lerp(roomCol, f);
    } else {
      const f = clamp((thermal.tempC - 22) / 63, 0, 1);
      tmpColor.copy(roomCol).lerp(hotCol, f);
    }
    bathWaterMat.color.lerp(tmpColor, Math.min(1, dt * 6));

    // Ice cubes visibility & bobbing
    const showIce = thermal.tempC <= 14;
    iceGroup.visible = showIce;
    if (showIce) {
      for (const ic of iceCubes) {
        ic.mesh.position.y = 0.84 + Math.sin(elapsed * 2.2 + ic.phase) * 0.025;
        ic.mesh.rotation.y += dt * 0.25;
      }
    }

    // Heating coil & rising warm steam rings
    const hotFrac = clamp((thermal.tempC - 42) / 43, 0, 1);
    heatCoilMat.opacity = hotFrac * (0.65 + 0.25 * Math.sin(elapsed * 6));
    for (const sr of steamRings) {
      if (hotFrac > 0.05) {
        const p = (elapsed * 0.55 + sr.offset) % 1;
        sr.mesh.position.y = 0.88 + p * 1.45;
        sr.mesh.scale.setScalar(0.85 + p * 0.55);
        sr.mat.opacity = Math.sin(p * Math.PI) * 0.42 * hotFrac;
      } else {
        sr.mat.opacity = 0;
      }
    }

    // Balloon inflation/shrinking + gentle buoyant sway
    const targetScale = Math.cbrt(thermal.balloonVolumeRatio);
    curBalloonScale = lerp(curBalloonScale, targetScale, Math.min(1, dt * 6));
    balloonBulb.scale.set(curBalloonScale, curBalloonScale * 1.14, curBalloonScale);
    balloonBulb.position.y = 0.16 + 0.46 * curBalloonScale * 1.14;
    // Slight droop when chilled & deflated
    const droop = thermal.tempC < 12 ? (12 - thermal.tempC) / 12 * 0.24 : 0;
    balloonPivot.rotation.z = lerp(balloonPivot.rotation.z, -droop + Math.sin(elapsed * 2.1) * 0.03, Math.min(1, dt * 5));

    // Thermometer mercury height
    const mFrac = clamp((thermal.tempC - 0) / 95, 0.06, 1);
    const mHeight = 0.25 + mFrac * 1.32;
    mercuryMesh.scale.set(1, mHeight, 1);
    mercuryMesh.position.y = 0.28 + mHeight / 2;

    // Molecules bouncing inside flask & balloon
    if (state.particleView) {
      const speedMult = 0.45 + Math.pow(thermal.speedFactor, 3.2) * 1.25;
      thermalMolMat.emissive.copy(moleculeColor(thermal.tempC, thermal.pressureAtm, tmpColor));
      const bCenterY = 1.56 + balloonBulb.position.y;
      const bRadius = Math.max(0.22, 0.40 * curBalloonScale);

      for (let i = 0; i < THERMAL_MOL_MAX; i++) {
        const m = thermalMols[i];
        m.x += m.vx * dt * speedMult;
        m.y += m.vy * dt * speedMult;
        m.z += m.vz * dt * speedMult;

        const cy = m.inBalloon ? bCenterY : 0.72;
        const maxR = m.inBalloon ? bRadius : 0.36;
        const dx = m.x;
        const dy = m.y - cy;
        const dz = m.z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.001;
        if (dist > maxR) {
          const nx = dx / dist;
          const ny = dy / dist;
          const nz = dz / dist;
          m.x = nx * maxR;
          m.y = cy + ny * maxR;
          m.z = nz * maxR;
          const dot = m.vx * nx + m.vy * ny + m.vz * nz;
          if (dot > 0) {
            m.vx -= 2 * dot * nx;
            m.vy -= 2 * dot * ny;
            m.vz -= 2 * dot * nz;
          }
        }
        dummy.position.set(FLASK_X + m.x, m.y, m.z);
        dummy.scale.setScalar(0.92);
        dummy.updateMatrix();
        thermalMolMesh.setMatrixAt(i, dummy.matrix);
      }
      thermalMolMesh.instanceMatrix.needsUpdate = true;
    }

    thermalGauge.update(dt, elapsed);
  }

  function animate(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    if (document.hidden) {
      lastTime = now;
      return;
    }
    // Software WebGL pacing (~25fps) to stay smooth without stalling SwiftShader
    if (isSoftwareGL && now - lastRenderTime < 38) return;
    lastRenderTime = now;

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += dt;

    // Smooth camera preset transition
    if (activeTransition) {
      activeTransition.t = Math.min(1, activeTransition.t + dt * 2.4);
      const ease = 1 - Math.pow(1 - activeTransition.t, 3);
      camera.position.lerpVectors(activeTransition.startPos, activeTransition.endPos, ease);
      controls.target.lerpVectors(activeTransition.startTarget, activeTransition.endTarget, ease);
      controls.update();
      if (activeTransition.t >= 1) activeTransition = null;
    } else if (userDragging) {
      controls.update();
    }

    if (latestResult) {
      const rig = latestResult.state.rig;
      if (rig === 'piston') stepPiston(dt);
      else if (rig === 'tire') stepTire(dt);
      else stepThermal(dt);
    }

    renderer.render(scene, camera);
  }

  function handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function handleVisibility() {
    if (!document.hidden) {
      lastTime = performance.now();
    }
  }

  window.addEventListener('resize', handleResize);
  document.addEventListener('visibilitychange', handleVisibility);
  rafId = requestAnimationFrame(animate);

  return {
    applyResult,
    setView,
    setTheme,
    setLabels,
    triggerRebound,
    triggerVentPuff,
    triggerPump,
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      controls.dispose();
      renderer.dispose();
    },
  };
}
