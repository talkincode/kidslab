import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import {
  computeRgbMix,
  computeCmyMix,
  computePrismSpectrum,
  PRISM_MATERIALS,
  SPECTRUM_BANDS,
} from './model.mjs';

const CAMERA_PRESETS = {
  stage: { pos: new THREE.Vector3(0.4, 3.6, 8.8), target: new THREE.Vector3(0, 1.35, -0.3) },
  backdrop: { pos: new THREE.Vector3(0.0, 2.3, 6.2), target: new THREE.Vector3(0, 1.7, -1.6) },
  prism: { pos: new THREE.Vector3(0.95, 2.85, 7.15), target: new THREE.Vector3(0.95, 1.25, 0.1) },
  top: { pos: new THREE.Vector3(0.15, 7.6, 3.8), target: new THREE.Vector3(0.15, 1.1, -0.1) },
};

function makeBeamBetween(mesh, p1, p2, radius = 0.04) {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = dir.length();
  if (len < 0.001) {
    mesh.visible = false;
    return;
  }
  mesh.visible = true;
  mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
  mesh.scale.set(radius, len, radius);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
}

function drawRgbBackdropCanvas(ctx, w, h, rgb) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#090d1a';
  ctx.fillRect(0, 0, w, h);

  // Subtle stage grid lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.09)';
  ctx.lineWidth = 1;
  for (let x = 32; x < w; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 24; y < h; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  const cx = w * 0.5;
  const cy = h * 0.52;
  const spreadFactor = (rgb.spread / 100) * 86;
  const radius = 84;

  const spots = [
    { x: cx - spreadFactor * 0.86, y: cy + spreadFactor * 0.36, val: rgb.r, color: [255, 36, 36] },
    { x: cx, y: cy - spreadFactor * 0.62, val: rgb.g, color: [32, 255, 64] },
    { x: cx + spreadFactor * 0.86, y: cy + spreadFactor * 0.36, val: rgb.b, color: [38, 118, 255] },
  ];

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const s of spots) {
    const alpha = s.val / 100;
    if (alpha <= 0.01) continue;
    const grad = ctx.createRadialGradient(s.x, s.y, radius * 0.12, s.x, s.y, radius);
    const [r, g, b] = s.color;
    grad.addColorStop(0, `rgba(${r},${g},${b},${(alpha * 0.98).toFixed(3)})`);
    grad.addColorStop(0.68, `rgba(${r},${g},${b},${(alpha * 0.86).toFixed(3)})`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(s.x, s.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Subtle top label
  ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RGB ADDITIVE LIGHT STAGE', cx, 22);
}

function drawCmyCanvas(ctx, w, h, cmy, mix) {
  ctx.clearRect(0, 0, w, h);
  // Bright white artist paper
  ctx.fillStyle = '#faf9f5';
  ctx.fillRect(0, 0, w, h);

  // Paper border
  ctx.strokeStyle = '#d6d3cd';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  const cx = w * 0.5;
  const cy = h * 0.46;
  const r = 74;
  const off = 42;

  ctx.save();
  ctx.globalCompositeOperation = 'multiply';

  // Cyan pigment (absorbs Red)
  if (cmy.c > 1) {
    const a = (cmy.c / 100) * 0.94;
    ctx.fillStyle = `rgba(0, 200, 245, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(cx - off, cy + off * 0.45, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Yellow pigment (absorbs Blue)
  if (cmy.y > 1) {
    const a = (cmy.y / 100) * 0.95;
    ctx.fillStyle = `rgba(255, 228, 0, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(cx + off, cy + off * 0.45, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Magenta pigment (absorbs Green)
  if (cmy.m > 1) {
    const a = (cmy.m / 100) * 0.94;
    ctx.fillStyle = `rgba(242, 24, 152, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(cx, cy - off * 0.65, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Bottom mixed pigment swatch bar
  ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
  ctx.fillRect(36, h - 66, w - 72, 42);
  ctx.fillStyle = mix.hex;
  ctx.fillRect(42, h - 60, 88, 30);
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(42, h - 60, 88, 30);

  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`CMY SUBTRACTIVE  ${mix.hex.toUpperCase()}`, 144, h - 40);
}

function drawSpectrumScreenCanvas(ctx, w, h, spec) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#080c18';
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal ruler frame
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  const leftPad = 48;
  const rightPad = 48;
  const usableW = w - leftPad - rightPad;

  // Draw glowing spectral bands mapped by wavelength (700 nm left -> 400 nm right)
  const spreadScale = Math.max(0.55, Math.min(1.25, spec.angularSpreadDeg / 5.2));
  const centerX = w * 0.5;
  const span = usableW * 0.82 * spreadScale;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  spec.rays.forEach((ray, idx) => {
    if (!ray.transmitted) return;
    const t = idx / (spec.rays.length - 1); // 0 = red, 1 = violet
    const bx = centerX - span / 2 + t * span;
    const bw = (span / spec.rays.length) * 1.45;
    const grad = ctx.createRadialGradient(bx, h * 0.48, 6, bx, h * 0.48, bw * 1.15);
    grad.addColorStop(0, ray.hex);
    grad.addColorStop(0.55, `${ray.hex}cc`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(bx - bw, 32, bw * 2, h - 84);
  });
  ctx.restore();

  // Wavelength ruler ticks (700 nm -> 400 nm)
  ctx.fillStyle = 'rgba(226, 232, 240, 0.82)';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const marks = [700, 650, 600, 550, 500, 450, 400];
  marks.forEach((nm, i) => {
    const x = leftPad + (i / (marks.length - 1)) * usableW;
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
    ctx.beginPath();
    ctx.moveTo(x, h - 42);
    ctx.lineTo(x, h - 32);
    ctx.stroke();
    ctx.fillText(`${nm}nm`, x, h - 16);
  });

  ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`SPECTRUM  Δθ = ${spec.angularSpreadDeg.toFixed(2)}°`, w * 0.5, 26);
}

function buildFrogMascot() {
  const frog = new THREE.Group();

  // Matte light ceramic-white body so RGB stage spotlights visibly tint the frog!
  const bodyMat = new THREE.MeshStandardMaterial({
    color: '#eef5ee',
    roughness: 0.72,
    metalness: 0.04,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.78,
    metalness: 0.02,
  });
  const cheekMat = new THREE.MeshStandardMaterial({
    color: '#fda4af',
    roughness: 0.6,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.25 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.15 });
  const phoneMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    roughness: 0.3,
    metalness: 0.45,
    emissive: '#0284c7',
    emissiveIntensity: 0.25,
  });

  // Body
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 20), bodyMat);
  body.scale.set(1.06, 0.92, 0.96);
  body.position.y = 0.46;
  frog.add(body);

  // Belly patch
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.35, 18, 16), bellyMat);
  belly.scale.set(0.96, 0.85, 0.55);
  belly.position.set(0, 0.42, 0.28);
  frog.add(belly);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 24, 20), bodyMat);
  head.scale.set(1.18, 0.86, 1.0);
  head.position.set(0, 0.94, 0.04);
  frog.add(head);

  // Eyes (two bulging frog eyes on top)
  [-0.22, 0.22].forEach((ex) => {
    const mound = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 14), bodyMat);
    mound.position.set(ex, 1.22, 0.12);
    frog.add(mound);

    const white = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), eyeWhiteMat);
    white.position.set(ex, 1.23, 0.21);
    frog.add(white);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), pupilMat);
    pupil.position.set(ex, 1.23, 0.29);
    frog.add(pupil);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), cheekMat);
    cheek.scale.set(1.2, 0.7, 0.5);
    cheek.position.set(ex * 1.35, 0.9, 0.34);
    frog.add(cheek);
  });

  // Festival DJ headphones
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.036, 10, 28, Math.PI), phoneMat);
  band.position.set(0, 0.98, 0.04);
  frog.add(band);

  [-0.44, 0.44].forEach((hx) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.09, 18), phoneMat);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(hx, 0.96, 0.04);
    frog.add(cup);
  });

  // Little feet
  [-0.24, 0.24].forEach((fx) => {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), bodyMat);
    foot.scale.set(1.15, 0.45, 1.45);
    foot.position.set(fx, 0.08, 0.16);
    frog.add(foot);
  });

  // Little arms
  [-0.44, 0.44].forEach((ax) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.22, 6, 10), bodyMat);
    arm.position.set(ax, 0.55, 0.12);
    arm.rotation.z = ax < 0 ? 0.55 : -0.55;
    frog.add(arm);
  });

  // Mini concert mic stand
  const micStand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.022, 0.85, 8),
    new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.7, roughness: 0.3 }),
  );
  micStand.position.set(0.56, 0.425, 0.38);
  frog.add(micStand);

  const micHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 12, 10),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.85, roughness: 0.25 }),
  );
  micHead.position.set(0.52, 0.86, 0.4);
  frog.add(micHead);

  return frog;
}

export function createRainbowScene(canvas, callbacks = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  const gl = renderer.getContext();
  const dbg = gl && gl.getExtension('WEBGL_debug_renderer_info');
  const gpuStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
  const isSoftwareGl = /swiftshader|llvmpipe|software|mesa/i.test(gpuStr);
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0c1224');

  if (!isSoftwareGl) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();
  }

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 80);
  camera.position.copy(CAMERA_PRESETS.stage.pos);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = false;
  controls.enablePan = false;
  controls.minDistance = 3.2;
  controls.maxDistance = 15.5;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.target.copy(CAMERA_PRESETS.stage.target);
  controls.update();

  let cameraLerpActive = false;
  const targetCamPos = CAMERA_PRESETS.stage.pos.clone();
  const targetLookAt = CAMERA_PRESETS.stage.target.clone();

  controls.addEventListener('start', () => {
    cameraLerpActive = false;
    if (callbacks.onUserCamera) callbacks.onUserCamera();
  });

  // Base lighting
  const hemiLight = new THREE.HemisphereLight('#c7d2fe', '#1e293b', 0.48);
  scene.add(hemiLight);

  const studioKeyLight = new THREE.DirectionalLight('#fffdf8', 0.55);
  studioKeyLight.position.set(4, 8, 6);
  scene.add(studioKeyLight);

  const worldRoot = new THREE.Group();
  scene.add(worldRoot);

  // Stage Floor & Platform
  const stageDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(4.35, 4.75, 0.36, 48),
    new THREE.MeshStandardMaterial({ color: '#1b2438', roughness: 0.55, metalness: 0.3 }),
  );
  stageDeck.position.y = -0.18;
  worldRoot.add(stageDeck);

  const stageTrim = new THREE.Mesh(
    new THREE.TorusGeometry(4.36, 0.045, 10, 64),
    new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#38bdf8',
      emissiveIntensity: 0.55,
      roughness: 0.3,
    }),
  );
  stageTrim.rotation.x = Math.PI / 2;
  stageTrim.position.y = 0.01;
  worldRoot.add(stageTrim);

  // Central Frog Plinth
  const frogPlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.08, 0.16, 32),
    new THREE.MeshStandardMaterial({ color: '#27344d', roughness: 0.45, metalness: 0.35 }),
  );
  frogPlinth.position.set(0, 0.08, 0.35);
  worldRoot.add(frogPlinth);

  const frogMascot = buildFrogMascot();
  frogMascot.position.set(0, 0.16, 0.35);
  worldRoot.add(frogMascot);

  // Overhead Concert Lighting Truss
  const trussMat = new THREE.MeshStandardMaterial({
    color: '#94a3b8',
    metalness: 0.72,
    roughness: 0.28,
  });
  const trussGroup = new THREE.Group();
  [-3.45, 3.45].forEach((tx) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 4.15, 12), trussMat);
    pillar.position.set(tx, 2.05, -1.65);
    trussGroup.add(pillar);
  });
  const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 7.2, 12), trussMat);
  topBar.rotation.z = Math.PI / 2;
  topBar.position.set(0, 4.05, -1.65);
  trussGroup.add(topBar);

  const frontBar = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 6.2, 10), trussMat);
  frontBar.rotation.z = Math.PI / 2;
  frontBar.position.set(0, 3.85, 0.35);
  trussGroup.add(frontBar);

  [-2.8, 2.8].forEach((sx) => {
    const sideStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.1, 8), trussMat);
    sideStrut.rotation.x = Math.PI / 2;
    sideStrut.position.set(sx, 3.92, -0.65);
    trussGroup.add(sideStrut);
  });
  worldRoot.add(trussGroup);

  // =========================================================================
  // MODE 1: RGB ADDITIVE LIGHT STAGE
  // =========================================================================
  const rgbGroup = new THREE.Group();
  worldRoot.add(rgbGroup);

  const backdropCanvas = document.createElement('canvas');
  backdropCanvas.width = 512;
  backdropCanvas.height = 256;
  const backdropCtx = backdropCanvas.getContext('2d');
  const backdropTex = new THREE.CanvasTexture(backdropCanvas);
  backdropTex.colorSpace = THREE.SRGBColorSpace;

  const backdropScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 2.95),
    new THREE.MeshBasicMaterial({ map: backdropTex }),
  );
  backdropScreen.position.set(0, 1.85, -1.85);
  rgbGroup.add(backdropScreen);

  const backdropFrame = new THREE.Mesh(
    new RoundedBoxGeometry(6.05, 3.18, 0.14, 3, 0.05),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.45 }),
  );
  backdropFrame.position.set(0, 1.85, -1.94);
  rgbGroup.add(backdropFrame);

  // 3 RGB Spotlights + Volumetric Cones + PointLights
  const rgbChannels = [
    { key: 'r', x: -1.85, color: '#ff2b2b' },
    { key: 'g', x: 0.0, color: '#22ff44' },
    { key: 'b', x: 1.85, color: '#2b78ff' },
  ];

  const rgbFixtures = {};
  const coneGeo = new THREE.ConeGeometry(1.15, 3.4, 24, 1, true);
  coneGeo.translate(0, -1.7, 0);

  rgbChannels.forEach((ch) => {
    const housing = new THREE.Group();
    housing.position.set(ch.x, 3.72, 0.35);

    const can = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.21, 0.36, 16),
      new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.65, roughness: 0.3 }),
    );
    housing.add(can);

    const lensMat = new THREE.MeshBasicMaterial({ color: ch.color });
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.18, 16), lensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.y = -0.185;
    housing.add(lens);

    const coneMat = new THREE.MeshBasicMaterial({
      color: ch.color,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.y = -0.16;
    housing.add(cone);

    rgbGroup.add(housing);

    const light = new THREE.PointLight(ch.color, 3.2, 12, 1.3);
    light.position.set(ch.x * 0.65, 2.55, 1.55);
    rgbGroup.add(light);

    rgbFixtures[ch.key] = { housing, lensMat, coneMat, light, baseX: ch.x };
  });

  // =========================================================================
  // MODE 2: CMY SUBTRACTIVE PIGMENT STUDIO
  // =========================================================================
  const cmyGroup = new THREE.Group();
  cmyGroup.visible = false;
  worldRoot.add(cmyGroup);

  const cmyCanvas = document.createElement('canvas');
  cmyCanvas.width = 512;
  cmyCanvas.height = 384;
  const cmyCtx = cmyCanvas.getContext('2d');
  const cmyTex = new THREE.CanvasTexture(cmyCanvas);
  cmyTex.colorSpace = THREE.SRGBColorSpace;

  // Wooden Easel
  const woodMat = new THREE.MeshStandardMaterial({ color: '#b47b44', roughness: 0.68, metalness: 0.05 });
  const easelGroup = new THREE.Group();
  easelGroup.position.set(0.35, 0, -0.75);

  [-0.95, 0.95].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 3.1, 0.11), woodMat);
    leg.position.set(lx, 1.5, 0);
    leg.rotation.z = lx < 0 ? -0.1 : 0.1;
    leg.rotation.x = -0.12;
    easelGroup.add(leg);
  });
  const backLeg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 3.0, 0.11), woodMat);
  backLeg.position.set(0, 1.45, -0.82);
  backLeg.rotation.x = 0.28;
  easelGroup.add(backLeg);

  const shelf = new THREE.Mesh(new RoundedBoxGeometry(3.2, 0.12, 0.28, 2, 0.03), woodMat);
  shelf.position.set(0, 0.96, 0.14);
  easelGroup.add(shelf);

  const canvasBoard = new THREE.Mesh(
    new THREE.BoxGeometry(2.95, 2.22, 0.08),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85 }),
  );
  canvasBoard.position.set(0, 2.12, 0.04);
  canvasBoard.rotation.x = -0.1;
  easelGroup.add(canvasBoard);

  const canvasArt = new THREE.Mesh(
    new THREE.PlaneGeometry(2.86, 2.14),
    new THREE.MeshBasicMaterial({ map: cmyTex }),
  );
  canvasArt.position.set(0, 2.12, 0.085);
  canvasArt.rotation.x = -0.1;
  easelGroup.add(canvasArt);

  cmyGroup.add(easelGroup);

  // Studio Pigment Table + 3 Paint Cans + Mixing Dish
  const tableTop = new THREE.Mesh(
    new RoundedBoxGeometry(3.4, 0.14, 1.25, 3, 0.04),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.5, metalness: 0.1 }),
  );
  tableTop.position.set(0.35, 0.62, 1.05);
  cmyGroup.add(tableTop);

  [-1.4, 1.4].forEach((tx) => {
    const tLeg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.62, 10),
      new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.5, roughness: 0.35 }),
    );
    tLeg.position.set(0.35 + tx, 0.31, 1.05);
    cmyGroup.add(tLeg);
  });

  const cmyCans = {};
  const canDefs = [
    { key: 'c', x: -0.75, color: '#00c8f5' },
    { key: 'm', x: -0.15, color: '#f21898' },
    { key: 'y', x: 0.45, color: '#ffe400' },
  ];
  const canRimMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.75, roughness: 0.25 });

  canDefs.forEach((def) => {
    const g = new THREE.Group();
    g.position.set(def.x, 0.69, 1.08);
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.46, 20),
      new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.35, metalness: 0.25 }),
    );
    body.position.y = 0.23;
    g.add(body);

    const label = new THREE.Mesh(
      new THREE.CylinderGeometry(0.226, 0.226, 0.24, 20),
      new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.45 }),
    );
    label.position.y = 0.22;
    g.add(label);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 8, 24), canRimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.46;
    g.add(rim);

    const fill = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 0.06, 18),
      new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.3 }),
    );
    fill.position.y = 0.43;
    g.add(fill);

    cmyGroup.add(g);
    cmyCans[def.key] = { group: g, fill };
  });

  // Ceramic mixing dish showing resulting reflected color
  const dishRim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.38, 0.11, 24),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.25 }),
  );
  dishRim.position.set(1.38, 0.74, 1.08);
  cmyGroup.add(dishRim);

  const mixedPaintMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.28 });
  const mixedPaint = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.04, 24), mixedPaintMat);
  mixedPaint.position.set(1.38, 0.79, 1.08);
  cmyGroup.add(mixedPaint);

  // =========================================================================
  // MODE 3: 3D GLASS PRISM DISPERSION BENCH
  // =========================================================================
  const prismGroup = new THREE.Group();
  prismGroup.visible = false;
  worldRoot.add(prismGroup);

  // Optical Bench Rail
  const benchRail = new THREE.Mesh(
    new RoundedBoxGeometry(6.8, 0.24, 1.5, 3, 0.05),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.48 }),
  );
  benchRail.position.set(0.2, 0.55, 0);
  prismGroup.add(benchRail);

  [-2.6, 3.0].forEach((bx) => {
    const bLeg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.14, 0.55, 12),
      new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.6, roughness: 0.35 }),
    );
    bLeg.position.set(bx, 0.275, 0);
    prismGroup.add(bLeg);
  });

  // Left White-Light Optical Emitter
  const emitterGroup = new THREE.Group();
  emitterGroup.position.set(-2.65, 1.48, 0);

  const emitterPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.085, 0.85, 12),
    new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.7, roughness: 0.3 }),
  );
  emitterPost.position.y = -0.45;
  emitterGroup.add(emitterPost);

  const emitterBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.24, 0.72, 20),
    new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.65, roughness: 0.28 }),
  );
  emitterBody.rotation.z = Math.PI / 2;
  emitterGroup.add(emitterBody);

  const emitterApertureMat = new THREE.MeshBasicMaterial({ color: '#fffdf5' });
  const emitterAperture = new THREE.Mesh(new THREE.CircleGeometry(0.17, 20), emitterApertureMat);
  emitterAperture.rotation.y = Math.PI / 2;
  emitterAperture.position.x = 0.365;
  emitterGroup.add(emitterAperture);

  // Movable Filter Glass Disc in front of emitter
  const filterMat = new THREE.MeshStandardMaterial({
    color: '#ffe26a',
    transparent: true,
    opacity: 0.75,
    roughness: 0.15,
    metalness: 0.1,
  });
  const filterDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 20), filterMat);
  filterDisc.rotation.z = Math.PI / 2;
  filterDisc.position.set(0.58, 0, 0);
  emitterGroup.add(filterDisc);

  prismGroup.add(emitterGroup);

  // Center Rotary Brass Dial + 3D Equilateral Glass Prism (no transmission pass!)
  const prismPedestal = new THREE.Group();
  prismPedestal.position.set(-0.25, 0.67, 0);
  prismGroup.add(prismPedestal);

  const brassDial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.84, 0.18, 32),
    new THREE.MeshStandardMaterial({ color: '#d97706', metalness: 0.72, roughness: 0.3 }),
  );
  brassDial.position.y = 0.09;
  prismPedestal.add(brassDial);

  const prismShape = new THREE.Shape();
  const side = 1.28;
  const triH = (Math.sqrt(3) / 2) * side;
  prismShape.moveTo(0, (2 / 3) * triH);
  prismShape.lineTo(-side / 2, -(1 / 3) * triH);
  prismShape.lineTo(side / 2, -(1 / 3) * triH);
  prismShape.closePath();

  const prismGeo = new THREE.ExtrudeGeometry(prismShape, {
    depth: 1.38,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  prismGeo.rotateX(Math.PI / 2);
  prismGeo.translate(0, 1.56, 0);

  const prismGlassMat = new THREE.MeshStandardMaterial({
    color: '#e0f2fe',
    emissive: '#7dd3fc',
    emissiveIntensity: 0.12,
    transparent: true,
    opacity: 0.34,
    roughness: 0.08,
    metalness: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const prismMesh = new THREE.Mesh(prismGeo, prismGlassMat);
  prismPedestal.add(prismMesh);

  const prismEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(prismGeo, 20),
    new THREE.LineBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.9 }),
  );
  prismMesh.add(prismEdges);

  // Optical Beams (incident + internal + 7 rainbow rays)
  const unitCylGeo = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true);

  const incidentCoreMat = new THREE.MeshBasicMaterial({ color: '#fffdf5' });
  const incidentCore = new THREE.Mesh(unitCylGeo, incidentCoreMat);
  prismGroup.add(incidentCore);

  const incidentHaloMat = new THREE.MeshBasicMaterial({
    color: '#fffdf5',
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const incidentHalo = new THREE.Mesh(unitCylGeo, incidentHaloMat);
  prismGroup.add(incidentHalo);

  const internalBeamMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const internalBeam = new THREE.Mesh(unitCylGeo, internalBeamMat);
  prismGroup.add(internalBeam);

  const rainbowBeams = SPECTRUM_BANDS.map((band) => {
    const core = new THREE.Mesh(
      unitCylGeo,
      new THREE.MeshBasicMaterial({
        color: band.hex,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const halo = new THREE.Mesh(
      unitCylGeo,
      new THREE.MeshBasicMaterial({
        color: band.hex,
        transparent: true,
        opacity: 0.3,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    prismGroup.add(core, halo);
    return { band, core, halo };
  });

  // Right Curved Spectrum Screen (400–700 nm ruler)
  const specCanvas = document.createElement('canvas');
  specCanvas.width = 512;
  specCanvas.height = 256;
  const specCtx = specCanvas.getContext('2d');
  const specTex = new THREE.CanvasTexture(specCanvas);
  specTex.colorSpace = THREE.SRGBColorSpace;

  const specScreenGroup = new THREE.Group();
  specScreenGroup.position.set(2.95, 1.56, 0.55);
  specScreenGroup.rotation.y = -Math.PI * 0.42;

  const specFrame = new THREE.Mesh(
    new RoundedBoxGeometry(2.75, 1.55, 0.1, 2, 0.03),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.4 }),
  );
  specScreenGroup.add(specFrame);

  const specPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.4),
    new THREE.MeshBasicMaterial({ map: specTex }),
  );
  specPlane.position.z = 0.056;
  specScreenGroup.add(specPlane);

  prismGroup.add(specScreenGroup);

  // =========================================================================
  // STATE SYNC
  // =========================================================================
  let currentMode = 'rgb';
  let currentTheme = document.documentElement.dataset.theme || 'light';

  function updateBackgroundForMode() {
    if (currentMode === 'cmy') {
      scene.background.set(currentTheme === 'dark' ? '#1e2436' : '#e8edf5');
      hemiLight.intensity = currentTheme === 'dark' ? 0.95 : 1.3;
      studioKeyLight.intensity = 1.25;
      stageTrim.material.color.set('#f59e0b');
      stageTrim.material.emissive.set('#f59e0b');
    } else if (currentMode === 'prism') {
      scene.background.set(currentTheme === 'dark' ? '#070b18' : '#10192e');
      hemiLight.intensity = 0.45;
      studioKeyLight.intensity = 0.52;
      stageTrim.material.color.set('#a855f7');
      stageTrim.material.emissive.set('#a855f7');
    } else {
      scene.background.set(currentTheme === 'dark' ? '#080d1c' : '#121b33');
      hemiLight.intensity = 0.36;
      studioKeyLight.intensity = 0.32;
      stageTrim.material.color.set('#38bdf8');
      stageTrim.material.emissive.set('#38bdf8');
    }
  }

  function applyState(state) {
    currentMode = state.mode;
    rgbGroup.visible = state.mode === 'rgb';
    cmyGroup.visible = state.mode === 'cmy';
    prismGroup.visible = state.mode === 'prism';

    updateBackgroundForMode();

    // Position frog mascot naturally per mode
    if (state.mode === 'rgb') {
      frogPlinth.visible = true;
      frogMascot.position.set(0, 0.16, 0.35);
      frogMascot.rotation.y = 0;
      frogMascot.scale.setScalar(1);
    } else if (state.mode === 'cmy') {
      frogPlinth.visible = false;
      frogMascot.position.set(-2.15, 0.02, 0.65);
      frogMascot.rotation.y = 0.55;
      frogMascot.scale.setScalar(0.95);
    } else {
      frogPlinth.visible = false;
      frogMascot.position.set(-2.35, 0.02, 1.55);
      frogMascot.rotation.y = 0.72;
      frogMascot.scale.setScalar(0.86);
    }

    // Update Mode 1: RGB
    if (state.mode === 'rgb') {
      drawRgbBackdropCanvas(backdropCtx, backdropCanvas.width, backdropCanvas.height, state.rgb);
      backdropTex.needsUpdate = true;

      const spreadNorm = state.rgb.spread / 100;
      const aimX = spreadNorm * 1.15;
      const intensities = { r: state.rgb.r / 100, g: state.rgb.g / 100, b: state.rgb.b / 100 };

      ['r', 'g', 'b'].forEach((k) => {
        const fx = rgbFixtures[k];
        const v = intensities[k];
        fx.coneMat.opacity = v * 0.28;
        fx.light.intensity = v * 4.4;
        fx.lensMat.color.set(
          k === 'r'
            ? new THREE.Color(v, v * 0.15, v * 0.15)
            : k === 'g'
              ? new THREE.Color(v * 0.15, v, v * 0.22)
              : new THREE.Color(v * 0.18, v * 0.45, v),
        );
        // Tilt spotlight toward backdrop target
        const targetX = k === 'r' ? -aimX : k === 'b' ? aimX : 0;
        const dx = targetX - fx.baseX;
        fx.housing.rotation.z = Math.atan2(dx, 3.2) * 0.85;
        fx.housing.rotation.x = -0.32;
      });
    }

    // Update Mode 2: CMY
    if (state.mode === 'cmy') {
      const mix = computeCmyMix(state.cmy);
      drawCmyCanvas(cmyCtx, cmyCanvas.width, cmyCanvas.height, state.cmy, mix);
      cmyTex.needsUpdate = true;
      mixedPaintMat.color.set(mix.hex);

      ['c', 'm', 'y'].forEach((k) => {
        const level = state.cmy[k] / 100;
        cmyCans[k].fill.position.y = 0.12 + level * 0.31;
      });
    }

    // Update Mode 3: Prism Dispersion
    needsRender = true;
    if (state.mode === 'prism') {
      const spec = computePrismSpectrum(state.prism);
      const matInfo = PRISM_MATERIALS[spec.material] || PRISM_MATERIALS.flint;
      prismGlassMat.color.set(matInfo.tintHex);

      // Rotate prism smoothly based on incident angle (48° = neutral)
      const angleOffsetRad = ((spec.incidentDeg - 48) * Math.PI) / 180;
      prismMesh.rotation.y = angleOffsetRad * 0.85;

      // Filter disc visual
      if (spec.filter === 'white') {
        filterDisc.visible = false;
      } else {
        filterDisc.visible = true;
        filterMat.color.set(spec.beamHex);
      }

      emitterApertureMat.color.set(spec.beamHex);
      incidentCoreMat.color.set(spec.beamHex);
      incidentHaloMat.color.set(spec.beamHex);
      internalBeamMat.color.set(spec.beamHex);

      const yBeam = 1.48;
      const pEmit = new THREE.Vector3(-2.28, yBeam, 0);
      const pEntry = new THREE.Vector3(-0.62, yBeam, 0);
      const pExit = new THREE.Vector3(0.14, yBeam, 0.08 + angleOffsetRad * 0.14);

      makeBeamBetween(incidentCore, pEmit, pEntry, 0.042);
      makeBeamBetween(incidentHalo, pEmit, pEntry, 0.105);
      makeBeamBetween(internalBeam, pEntry, pExit, 0.05);

      // Fan the 7 dispersed rays from pExit toward the curved spectrum screen
      const spreadScale = Math.max(0.55, Math.min(1.3, spec.angularSpreadDeg / 4.8));
      rainbowBeams.forEach((rb, idx) => {
        const ray = spec.rays[idx];
        if (!ray.transmitted) {
          rb.core.visible = false;
          rb.halo.visible = false;
          return;
        }
        const t = idx / (spec.rays.length - 1); // 0=red (less bend), 1=violet (more bend)
        const baseZ = 0.55;
        const zSpread = (t - 0.5) * 1.95 * spreadScale + angleOffsetRad * 0.35;
        const ySpread = (0.5 - t) * 0.12;
        const pHit = new THREE.Vector3(2.88, yBeam + ySpread, baseZ + zSpread);
        makeBeamBetween(rb.core, pExit, pHit, 0.024);
        makeBeamBetween(rb.halo, pExit, pHit, 0.056);
      });

      drawSpectrumScreenCanvas(specCtx, specCanvas.width, specCanvas.height, spec);
      specTex.needsUpdate = true;
    }
  }

  function setCameraView(viewName, instant = false) {
    const preset = CAMERA_PRESETS[viewName] || CAMERA_PRESETS.stage;
    targetCamPos.copy(preset.pos);
    targetLookAt.copy(preset.target);
    if (instant) {
      camera.position.copy(targetCamPos);
      controls.target.copy(targetLookAt);
      controls.update();
      cameraLerpActive = false;
    } else {
      cameraLerpActive = true;
    }
  }

  function applyTheme(theme) {
    currentTheme = theme;
    updateBackgroundForMode();
  }

  // Resize handler
  function onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  window.addEventListener('resize', onResize);

  // Adaptive animation loop (SwiftShader friendly + pause on hidden)
  let rafId = 0;
  let lastTime = performance.now();
  let elapsed = 0;
  let slowFrames = isSoftwareGl ? 4 : 0;
  let lastRenderAt = 0;
  let needsRender = true;

  controls.addEventListener('change', () => {
    needsRender = true;
  });

  function tick(now) {
    rafId = requestAnimationFrame(tick);
    if (document.hidden) {
      lastTime = now;
      return;
    }
    const minInterval = isSoftwareGl ? 140 : slowFrames >= 3 ? 65 : 0;
    if (!needsRender && minInterval && now - lastRenderAt < minInterval) return;

    const dt = Math.min((now - lastTime) / 1000, 0.12);
    lastTime = now;
    elapsed += dt;

    // Gentle musical frog bounce
    const baseFrogY = currentMode === 'rgb' ? 0.16 : 0.02;
    frogMascot.position.y = baseFrogY + Math.abs(Math.sin(elapsed * 3.1)) * 0.055;
    frogMascot.rotation.z = Math.sin(elapsed * 1.55) * 0.035;

    if (cameraLerpActive) {
      const alpha = isSoftwareGl ? 0.45 : 1 - Math.exp(-dt * 6.5);
      camera.position.lerp(targetCamPos, alpha);
      controls.target.lerp(targetLookAt, alpha);
      controls.update();
      if (
        camera.position.distanceTo(targetCamPos) < 0.02 &&
        controls.target.distanceTo(targetLookAt) < 0.02
      ) {
        camera.position.copy(targetCamPos);
        controls.target.copy(targetLookAt);
        controls.update();
        cameraLerpActive = false;
      }
    }

    const t0 = performance.now();
    renderer.render(scene, camera);
    const frameMs = performance.now() - t0;
    lastRenderAt = now;
    needsRender = false;
    if (frameMs > 40) slowFrames = Math.min(slowFrames + 1, 6);
    else if (slowFrames > 0) slowFrames -= 1;
  }

  rafId = requestAnimationFrame(tick);

  return {
    applyState,
    setCameraView,
    applyTheme,
    dispose() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      renderer.dispose();
    },
  };
}
