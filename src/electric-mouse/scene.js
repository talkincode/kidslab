// Full-screen 3D Warm-Oak Maker Desk Electric Mouse Circuit Lab (Three.js, local vendor)
import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

// Camera presets framed so the 3D circuit desk stays clear of the 336px right panel
const CAMERA_PRESETS = {
  overview: {
    pos: new THREE.Vector3(-1.35, 5.2, 7.6),
    target: new THREE.Vector3(0.15, 0.45, 0.15),
  },
  bulbs: {
    pos: new THREE.Vector3(1.15, 2.85, 4.35),
    target: new THREE.Vector3(0.95, 0.65, 0.35),
  },
  top: {
    pos: new THREE.Vector3(0.1, 8.6, 1.85),
    target: new THREE.Vector3(0.15, 0.2, 0.15),
  },
  mouse: {
    pos: new THREE.Vector3(-1.25, 2.35, 3.65),
    target: new THREE.Vector3(-2.55, 1.05, -0.15),
  },
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function makeWoodTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#c8925a';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i += 1) {
    const y = (i / 90) * 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(138, 86, 40, 0.14)' : 'rgba(235, 194, 140, 0.12)';
    ctx.fillRect(0, y, 512, 3 + (i % 4));
  }
  ctx.strokeStyle = 'rgba(110, 65, 28, 0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 24; i += 1) {
    const y = i * 22 + 8;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + ((i % 3) - 1) * 8, 340, y - ((i % 2) * 7), 512, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function makeCuttingMatTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1f5c4d';
  ctx.fillRect(0, 0, 1024, 640);

  ctx.strokeStyle = 'rgba(186, 240, 222, 0.16)';
  ctx.lineWidth = 1.5;
  for (let x = 32; x < 1024; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 24);
    ctx.lineTo(x, 616);
    ctx.stroke();
  }
  for (let y = 32; y < 640; y += 32) {
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(1000, y);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(218, 250, 238, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, 976, 592);

  ctx.fillStyle = 'rgba(218, 250, 238, 0.65)';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('ELECTRIC MOUSE · DC CIRCUIT BENCH', 44, 596);
  ctx.fillText('1.5V – 4.5V · SAFE LAB', 790, 596);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGlowSpriteTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255, 247, 194, 1)');
  grad.addColorStop(0.32, 'rgba(255, 206, 92, 0.65)');
  grad.addColorStop(0.7, 'rgba(255, 160, 40, 0.18)');
  grad.addColorStop(1, 'rgba(255, 140, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBadgeSprite(text, bg = '#1e293b', fg = '#ffffff') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 72;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  function draw(label, nextBg = bg, nextFg = fg) {
    ctx.clearRect(0, 0, 256, 72);
    const x = 10;
    const y = 10;
    const w = 236;
    const h = 52;
    const r = 18;
    ctx.fillStyle = nextBg;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = nextFg;
    ctx.font = '800 26px system-ui, -apple-system, "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 37);
    tex.needsUpdate = true;
  }

  draw(text, bg, fg);
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }),
  );
  sprite.scale.set(1.22, 0.35, 1);
  sprite.userData.redraw = draw;
  return sprite;
}

function makeContactShadow(rx, rz, opacity = 0.22) {
  const geo = new THREE.CircleGeometry(1, 24);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x0b1613,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.scale.set(rx, rz, 1);
  mesh.position.y = 0.015;
  return mesh;
}

function buildWireMesh(points, colorHex = 0xd97706, radius = 0.042) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const geo = new THREE.TubeGeometry(curve, 28, radius, 10, false);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.35,
    metalness: 0.45,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.curve = curve;
  return { mesh, curve };
}

export function createCircuitScene(container, { onInteractComponent } = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf3ece1);

  const width = container.clientWidth || window.innerWidth || 1280;
  const height = container.clientHeight || window.innerHeight || 800;

  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
  camera.position.copy(CAMERA_PRESETS.overview.pos);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });

  // Detect software WebGL (SwiftShader / llvmpipe) to keep rendering fast & responsive
  let isSoftwareWebGL = false;
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const info = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
    isSoftwareWebGL = /swiftshader|llvmpipe|software|mesa/i.test(info);
  } catch {
    isSoftwareWebGL = false;
  }

  renderer.setPixelRatio(isSoftwareWebGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = false;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 3.2;
  controls.maxDistance = 15.5;
  controls.maxPolarAngle = Math.PI * 0.47;
  controls.minPolarAngle = 0.15;
  controls.target.copy(CAMERA_PRESETS.overview.target);
  controls.update();

  // ---- Lighting ----
  const hemiLight = new THREE.HemisphereLight(0xfff8ec, 0x8d6e4c, 1.15);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.35);
  keyLight.position.set(5, 9, 6);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xc7e2ff, 0.55);
  fillLight.position.set(-6, 5, -4);
  scene.add(fillLight);

  const deskLampLight = new THREE.PointLight(0xffd28a, 0.35, 11, 1.5);
  deskLampLight.position.set(-3.4, 2.7, -2.2);
  scene.add(deskLampLight);

  // ---- Warm Oak Workbench & Cutting Mat ----
  const woodTex = makeWoodTexture();
  const deskMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.62,
    metalness: 0.04,
  });
  const deskTop = new THREE.Mesh(new RoundedBoxGeometry(10.8, 0.46, 6.8, 4, 0.08), deskMat);
  deskTop.position.set(0, -0.24, 0);
  scene.add(deskTop);

  const legGeo = new THREE.BoxGeometry(0.42, 3.2, 0.42);
  const legMat = new THREE.MeshStandardMaterial({ color: 0x8f5d32, roughness: 0.7 });
  [
    [-4.8, -2.0, -2.8],
    [4.8, -2.0, -2.8],
    [-4.8, -2.0, 2.8],
    [4.8, -2.0, 2.8],
  ].forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(lx, ly, lz);
    scene.add(leg);
  });

  // Calibrated green cutting mat
  const matTex = makeCuttingMatTexture();
  const cuttingMat = new THREE.Mesh(
    new RoundedBoxGeometry(7.6, 0.036, 4.7, 2, 0.015),
    new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.85, metalness: 0.02 }),
  );
  cuttingMat.position.set(0, 0.004, 0.05);
  scene.add(cuttingMat);

  // Wooden parts tray (top-right corner of desk)
  const trayGroup = new THREE.Group();
  trayGroup.position.set(3.25, 0.02, -1.85);
  const trayBase = new THREE.Mesh(
    new RoundedBoxGeometry(1.35, 0.16, 0.92, 3, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xb9804b, roughness: 0.65 }),
  );
  trayBase.position.y = 0.08;
  trayGroup.add(trayBase);
  const trayInner = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.08, 0.72),
    new THREE.MeshStandardMaterial({ color: 0x8e5d31, roughness: 0.75 }),
  );
  trayInner.position.y = 0.14;
  trayGroup.add(trayInner);
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe3b341, roughness: 0.28, metalness: 0.82 });
  for (let i = 0; i < 4; i += 1) {
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 10), brassMat);
    screw.rotation.z = Math.PI / 2;
    screw.rotation.y = 0.3 * i;
    screw.position.set(-0.3 + i * 0.2, 0.21, (i % 2) * 0.14 - 0.07);
    trayGroup.add(screw);
  }
  scene.add(trayGroup);

  // Articulated maker desk lamp (back-left)
  const lampProp = new THREE.Group();
  lampProp.position.set(-4.15, 0.01, -2.35);
  const lampMetal = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.5 });
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.12, 20), lampMetal);
  lampBase.position.y = 0.06;
  const lampArm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.85, 10), lampMetal);
  lampArm1.position.set(0.18, 0.96, 0.1);
  lampArm1.rotation.z = -0.22;
  const lampArm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.4, 10), lampMetal);
  lampArm2.position.set(0.68, 2.25, 0.22);
  lampArm2.rotation.z = -0.92;
  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.46, 0.55, 20, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35, metalness: 0.25, side: THREE.DoubleSide }),
  );
  lampShade.position.set(1.18, 2.52, 0.35);
  lampShade.rotation.z = -0.58;
  const lampGlowOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 14, 12),
    new THREE.MeshStandardMaterial({
      color: 0xfff5cc,
      emissive: 0xffc864,
      emissiveIntensity: 0.5,
      roughness: 0.2,
    }),
  );
  lampGlowOrb.position.set(1.1, 2.38, 0.33);
  lampProp.add(lampBase, lampArm1, lampArm2, lampShade, lampGlowOrb);
  scene.add(lampProp);

  // ---- Adorable 3D Electric Mouse Mascot ----
  const mouseRoot = new THREE.Group();
  mouseRoot.position.set(-2.95, 0.02, -0.05);
  mouseRoot.rotation.y = 0.85;
  scene.add(mouseRoot);
  mouseRoot.add(makeContactShadow(0.62, 0.56, 0.24));

  const mouseBodyGroup = new THREE.Group();
  mouseRoot.add(mouseBodyGroup);

  const furMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.72, metalness: 0.04 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.8 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.65 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 });
  const darkEyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.2 });

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 16), furMat);
  torso.scale.set(1, 1.15, 0.92);
  torso.position.y = 0.56;
  mouseBodyGroup.add(torso);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 14), bellyMat);
  belly.scale.set(0.95, 1.08, 0.65);
  belly.position.set(0, 0.54, 0.22);
  mouseBodyGroup.add(belly);

  const vestBand = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.055, 10, 24), vestMat);
  vestBand.rotation.x = Math.PI / 2;
  vestBand.position.y = 0.54;
  mouseBodyGroup.add(vestBand);

  [-0.18, 0.18].forEach((fx) => {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), pinkMat);
    foot.scale.set(0.9, 0.55, 1.45);
    foot.position.set(fx, 0.08, 0.12);
    mouseBodyGroup.add(foot);
  });

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.25, -0.35),
    new THREE.Vector3(-0.18, 0.22, -0.68),
    new THREE.Vector3(-0.42, 0.36, -0.78),
    new THREE.Vector3(-0.55, 0.55, -0.62),
  ]);
  const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 16, 0.04, 8, false), pinkMat);
  mouseBodyGroup.add(tailMesh);

  const mouseHead = new THREE.Group();
  mouseHead.position.set(0, 1.18, 0.06);
  mouseBodyGroup.add(mouseHead);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 16), furMat);
  headMesh.scale.set(1.04, 0.96, 1.06);
  mouseHead.add(headMesh);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 14), furMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.04, 0.34);
  mouseHead.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), darkEyeMat);
  nose.position.set(0, -0.03, 0.48);
  mouseHead.add(nose);

  const leftEar = new THREE.Group();
  leftEar.position.set(-0.28, 0.28, -0.04);
  const rightEar = new THREE.Group();
  rightEar.position.set(0.28, 0.28, -0.04);
  [leftEar, rightEar].forEach((earG, idx) => {
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.06, 20), furMat);
    outer.rotation.x = Math.PI / 2;
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.068, 18), pinkMat);
    inner.rotation.x = Math.PI / 2;
    inner.position.z = 0.008;
    earG.add(outer, inner);
    earG.rotation.z = idx === 0 ? 0.28 : -0.28;
    mouseHead.add(earG);
  });

  const goggleLensMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.2,
    roughness: 0.12,
    metalness: 0.1,
    transparent: true,
    opacity: 0.55,
  });
  [-0.13, 0.13].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), darkEyeMat);
    eye.position.set(ex, 0.06, 0.31);
    mouseHead.add(eye);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.024, 10, 20), brassMat);
    rim.position.set(ex, 0.08, 0.34);
    mouseHead.add(rim);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.095, 16), goggleLensMat);
    lens.position.set(ex, 0.08, 0.35);
    mouseHead.add(lens);
  });
  const goggleBridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.028, 0.03), brassMat);
  goggleBridge.position.set(0, 0.08, 0.34);
  mouseHead.add(goggleBridge);
  const goggleStrap = new THREE.Mesh(
    new THREE.TorusGeometry(0.365, 0.026, 8, 28),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 }),
  );
  goggleStrap.rotation.x = Math.PI / 2;
  goggleStrap.position.set(0, 0.08, -0.01);
  mouseHead.add(goggleStrap);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.38, 0.82, 0.1);
  const leftArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.24, 6, 10), furMat);
  leftArmMesh.rotation.z = 0.55;
  leftArmMesh.position.set(-0.1, -0.1, 0.08);
  leftArm.add(leftArmMesh);
  mouseBodyGroup.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.38, 0.82, 0.1);
  const rightArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.24, 6, 10), furMat);
  rightArmMesh.rotation.z = -0.55;
  rightArmMesh.position.set(0.1, -0.08, 0.12);
  rightArm.add(rightArmMesh);
  const probeHandle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.42, 10),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 }),
  );
  probeHandle.rotation.x = Math.PI / 2.3;
  probeHandle.position.set(0.18, -0.05, 0.35);
  const probeTip = new THREE.Mesh(
    new THREE.ConeGeometry(0.018, 0.18, 8),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 }),
  );
  probeTip.rotation.x = Math.PI / 2.3;
  probeTip.position.set(0.18, -0.11, 0.62);
  rightArm.add(probeHandle, probeTip);
  mouseBodyGroup.add(rightArm);

  // ---- Interactive Raycast Targets ----
  const interactiveMeshes = [];

  // ---- 1. Battery Holder (1 / 2 / 3 AA Cells) ----
  const batteryGroup = new THREE.Group();
  batteryGroup.position.set(-1.75, 0.02, -1.45);
  scene.add(batteryGroup);
  batteryGroup.add(makeContactShadow(0.95, 0.62, 0.24));

  const holderBase = new THREE.Mesh(
    new RoundedBoxGeometry(1.75, 0.24, 1.05, 3, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.12 }),
  );
  holderBase.position.y = 0.12;
  batteryGroup.add(holderBase);

  const redTermMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
  const blueTermMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35 });
  const batPosPost = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.24, 14), redTermMat);
  batPosPost.position.set(0.92, 0.22, 0);
  const batNegPost = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.24, 14), blueTermMat);
  batNegPost.position.set(-0.92, 0.22, 0);
  batteryGroup.add(batPosPost, batNegPost);

  const batteryCells = [];
  for (let i = 0; i < 3; i += 1) {
    const cell = new THREE.Group();
    const zOffset = (i - 1) * 0.28;
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.115, 1.12, 18),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.32, metalness: 0.3 }),
    );
    body.rotation.z = Math.PI / 2;
    const copperCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.117, 0.117, 0.34, 18),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.28, metalness: 0.78 }),
    );
    copperCap.rotation.z = Math.PI / 2;
    copperCap.position.x = 0.4;
    const nub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.048, 0.08, 12),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 }),
    );
    nub.rotation.z = Math.PI / 2;
    nub.position.x = 0.6;
    cell.add(body, copperCap, nub);
    cell.position.set(0, 0.33, zOffset);
    batteryGroup.add(cell);
    batteryCells.push(cell);
  }

  const batteryLabel = makeBadgeSprite('3.0 V (+ / -)', '#1e293b', '#fde68a');
  batteryLabel.position.set(0, 0.92, 0);
  batteryGroup.add(batteryLabel);

  // ---- 2. 3D Glass Tube Fuse Holder ----
  const fuseGroup = new THREE.Group();
  fuseGroup.position.set(0.55, 0.02, -1.45);
  scene.add(fuseGroup);
  fuseGroup.add(makeContactShadow(0.75, 0.44, 0.22));

  const fuseBase = new THREE.Mesh(
    new RoundedBoxGeometry(1.32, 0.2, 0.68, 3, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 }),
  );
  fuseBase.position.y = 0.1;
  fuseGroup.add(fuseBase);

  [-0.45, 0.45].forEach((cx) => {
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.22), brassMat);
    clip.position.set(cx, 0.3, 0);
    fuseGroup.add(clip);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.135, 0.135, 0.18, 16),
      new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.85, roughness: 0.22 }),
    );
    cap.rotation.z = Math.PI / 2;
    cap.position.set(cx * 0.85, 0.42, 0);
    fuseGroup.add(cap);
  });

  const fuseGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.125, 0.125, 0.66, 18),
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.36,
      roughness: 0.1,
      metalness: 0.05,
    }),
  );
  fuseGlass.rotation.z = Math.PI / 2;
  fuseGlass.position.y = 0.42;
  fuseGlass.userData.interact = 'fuse';
  fuseGroup.add(fuseGlass);
  interactiveMeshes.push(fuseGlass);

  const fuseWireIntact = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.68, 8),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x38bdf8, emissiveIntensity: 0.15, metalness: 0.9, roughness: 0.2 }),
  );
  fuseWireIntact.rotation.z = Math.PI / 2;
  fuseWireIntact.position.y = 0.42;
  fuseGroup.add(fuseWireIntact);

  const fuseWireBroken = new THREE.Group();
  [-0.22, 0.22].forEach((bx) => {
    const stub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.22, 8),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.8 }),
    );
    stub.rotation.z = Math.PI / 2 + (bx < 0 ? 0.28 : -0.28);
    stub.position.set(bx, 0.42, 0);
    fuseWireBroken.add(stub);
  });
  fuseWireBroken.visible = false;
  fuseGroup.add(fuseWireBroken);

  const fuseSparkRing = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 14, 12),
    new THREE.MeshBasicMaterial({ color: 0xff9800, transparent: true, opacity: 0, blending: THREE.AdditiveBlending }),
  );
  fuseSparkRing.position.set(0, 0.42, 0);
  fuseGroup.add(fuseSparkRing);

  const fuseLabel = makeBadgeSprite('FUSE 2.5A', '#0f766e', '#ffffff');
  fuseLabel.position.set(0, 0.86, 0);
  fuseGroup.add(fuseLabel);

  // ---- 3. 3D Knife Switch ----
  const switchGroup = new THREE.Group();
  switchGroup.position.set(-1.75, 0.02, 1.35);
  scene.add(switchGroup);
  switchGroup.add(makeContactShadow(0.75, 0.45, 0.22));

  const switchBase = new THREE.Mesh(
    new RoundedBoxGeometry(1.3, 0.2, 0.72, 3, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 }),
  );
  switchBase.position.y = 0.1;
  switchBase.userData.interact = 'switch';
  switchGroup.add(switchBase);
  interactiveMeshes.push(switchBase);

  const hingePost = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.22), brassMat);
  hingePost.position.set(-0.42, 0.28, 0);
  const jawPost = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.22), brassMat);
  jawPost.position.set(0.42, 0.28, 0);
  switchGroup.add(hingePost, jawPost);

  const switchPivot = new THREE.Group();
  switchPivot.position.set(-0.42, 0.34, 0);
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.055, 0.09),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.82, roughness: 0.22 }),
  );
  blade.position.set(0.45, 0, 0);
  blade.userData.interact = 'switch';
  const handleKnob = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 0.24, 14),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 }),
  );
  handleKnob.rotation.z = Math.PI / 2;
  handleKnob.position.set(0.96, 0.04, 0);
  handleKnob.userData.interact = 'switch';
  switchPivot.add(blade, handleKnob);
  switchGroup.add(switchPivot);
  interactiveMeshes.push(blade, handleKnob);

  // ---- 4. Two 3D Mini Incandescent Bulbs (Bulb A & Bulb B) ----
  const glowTex = makeGlowSpriteTexture();

  function createBulbAssembly(id, labelText) {
    const root = new THREE.Group();
    root.add(makeContactShadow(0.56, 0.56, 0.24));

    const socket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.44, 0.5, 0.24, 24),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 }),
    );
    socket.position.y = 0.12;
    root.add(socket);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.22, 20), brassMat);
    collar.position.y = 0.32;
    root.add(collar);

    [-0.46, 0.46].forEach((tx) => {
      const term = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.18, 12), brassMat);
      term.position.set(tx, 0.24, 0);
      root.add(term);
    });

    const bulbBody = new THREE.Group();
    bulbBody.position.y = 0.4;
    root.add(bulbBody);

    const screwBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.16, 0.24, 18),
      new THREE.MeshStandardMaterial({ color: 0xd4a348, metalness: 0.85, roughness: 0.26 }),
    );
    screwBase.position.y = 0.04;
    screwBase.userData.interact = id;
    bulbBody.add(screwBase);

    const filamentMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      emissive: 0xffb703,
      emissiveIntensity: 0,
      roughness: 0.3,
    });
    const filament = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.022, 8, 18, Math.PI * 1.35), filamentMat);
    filament.position.y = 0.44;
    filament.rotation.z = -0.5;
    bulbBody.add(filament);

    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xffd166,
      emissiveIntensity: 0,
      transparent: true,
      opacity: 0.42,
      roughness: 0.12,
      metalness: 0.05,
    });
    const glassDome = new THREE.Mesh(new THREE.SphereGeometry(0.38, 22, 18), glassMat);
    glassDome.scale.set(1, 1.12, 1);
    glassDome.position.y = 0.48;
    glassDome.userData.interact = id;
    bulbBody.add(glassDome);
    interactiveMeshes.push(screwBase, glassDome);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    halo.position.y = 0.5;
    halo.scale.set(1.85, 1.85, 1);
    bulbBody.add(halo);

    const pointLight = new THREE.PointLight(0xffcf6b, 0, 6.2, 1.8);
    pointLight.position.set(0, 0.55, 0);
    bulbBody.add(pointLight);

    const badge = makeBadgeSprite(labelText, '#1e293b', '#ffffff');
    badge.position.set(0, 1.48, 0);
    root.add(badge);

    return {
      root,
      bulbBody,
      filamentMat,
      glassMat,
      halo,
      pointLight,
      badge,
      installedLerp: 1,
      brightnessLerp: 0,
    };
  }

  const bulbA = createBulbAssembly('bulbA', 'A');
  const bulbB = createBulbAssembly('bulbB', 'B');
  scene.add(bulbA.root, bulbB.root);

  // ---- 5. Material Test Alligator-Clip Slot ----
  const slotGroup = new THREE.Group();
  slotGroup.position.set(0.35, 0.02, 1.35);
  scene.add(slotGroup);
  slotGroup.add(makeContactShadow(0.95, 0.52, 0.22));

  const slotBase = new THREE.Mesh(
    new RoundedBoxGeometry(1.75, 0.14, 0.85, 3, 0.03),
    new THREE.MeshStandardMaterial({ color: 0xa67341, roughness: 0.65 }),
  );
  slotBase.position.y = 0.07;
  slotGroup.add(slotBase);

  [-0.72, 0.72].forEach((cx, idx) => {
    const boot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.105, 0.34, 12),
      idx === 0 ? redTermMat : new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 }),
    );
    boot.rotation.z = Math.PI / 2;
    boot.position.set(cx, 0.36, 0);
    const jaw = new THREE.Mesh(
      new THREE.ConeGeometry(0.07, 0.24, 6),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.88, roughness: 0.2 }),
    );
    jaw.rotation.z = idx === 0 ? -Math.PI / 2 : Math.PI / 2;
    jaw.position.set(cx + (idx === 0 ? 0.24 : -0.24), 0.36, 0);
    slotGroup.add(boot, jaw);
  });

  const materialProps = {};

  // Copper key
  {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.22 });
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 10, 18), mat);
    bow.rotation.x = Math.PI / 2;
    bow.position.set(-0.26, 0.36, 0);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.055, 0.08), mat);
    shaft.position.set(0.12, 0.36, 0);
    const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.055, 0.14), mat);
    tooth1.position.set(0.22, 0.36, 0.09);
    const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.055, 0.11), mat);
    tooth2.position.set(0.34, 0.36, 0.075);
    g.add(bow, shaft, tooth1, tooth2);
    slotGroup.add(g);
    materialProps.copper = g;
  }

  // Aluminum strip
  {
    const g = new THREE.Group();
    const strip = new THREE.Mesh(
      new RoundedBoxGeometry(0.92, 0.05, 0.22, 2, 0.015),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.18 }),
    );
    strip.position.y = 0.36;
    g.add(strip);
    slotGroup.add(g);
    materialProps.aluminum = g;
  }

  // Graphite pencil
  {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.62, 6),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 }),
    );
    body.rotation.z = Math.PI / 2;
    body.position.y = 0.36;
    const tipMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.3 });
    [-0.4, 0.4].forEach((tx) => {
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.082, 0.22, 6), tipMat);
      tip.rotation.z = tx < 0 ? Math.PI / 2 : -Math.PI / 2;
      tip.position.set(tx, 0.36, 0);
      g.add(tip);
    });
    g.add(body);
    slotGroup.add(g);
    materialProps.graphite = g;
  }

  // Saltwater beaker
  {
    const g = new THREE.Group();
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.23, 0.48, 20),
      new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.38, roughness: 0.1 }),
    );
    cup.position.y = 0.38;
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(0.23, 0.21, 0.32, 20),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.58, roughness: 0.2 }),
    );
    water.position.y = 0.31;
    const rodMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 });
    [-0.14, 0.14].forEach((rx) => {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.38, 10), rodMat);
      rod.position.set(rx, 0.42, 0);
      g.add(rod);
    });
    g.add(cup, water);
    slotGroup.add(g);
    materialProps.saltwater = g;
  }

  // Dry wood block
  {
    const g = new THREE.Group();
    const block = new THREE.Mesh(
      new RoundedBoxGeometry(0.88, 0.22, 0.3, 2, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.85 }),
    );
    block.position.y = 0.36;
    g.add(block);
    slotGroup.add(g);
    materialProps.wood = g;
  }

  // Rubber eraser
  {
    const g = new THREE.Group();
    const pinkHalf = new THREE.Mesh(
      new RoundedBoxGeometry(0.56, 0.18, 0.28, 2, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.82 }),
    );
    pinkHalf.position.set(-0.14, 0.36, 0);
    const blueHalf = new THREE.Mesh(
      new RoundedBoxGeometry(0.32, 0.18, 0.28, 2, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.82 }),
    );
    blueHalf.position.set(0.28, 0.36, 0);
    g.add(pinkHalf, blueHalf);
    slotGroup.add(g);
    materialProps.rubber = g;
  }

  // Glass rod
  {
    const g = new THREE.Group();
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.068, 0.92, 16),
      new THREE.MeshStandardMaterial({ color: 0xcffafe, transparent: true, opacity: 0.48, roughness: 0.08 }),
    );
    rod.rotation.z = Math.PI / 2;
    rod.position.y = 0.36;
    g.add(rod);
    slotGroup.add(g);
    materialProps.glass = g;
  }

  // Direct copper wire jumper
  {
    const g = new THREE.Group();
    const { mesh } = buildWireMesh(
      [
        [-0.48, 0.36, 0],
        [-0.18, 0.46, 0.06],
        [0.18, 0.46, -0.06],
        [0.48, 0.36, 0],
      ],
      0xf59e0b,
      0.038,
    );
    g.add(mesh);
    slotGroup.add(g);
    materialProps.wire = g;
  }

  // Short-circuit bypass wire
  const shortWireGroup = new THREE.Group();
  const { mesh: shortBypassMesh } = buildWireMesh(
    [
      [-0.85, 0.26, -1.45],
      [0.05, 0.32, -1.45],
      [0.95, 0.32, -1.45],
      [1.25, 0.36, -0.65],
      [-0.2, 0.34, -0.32],
      [-2.15, 0.28, -0.32],
      [-2.65, 0.24, -1.45],
    ],
    0xef4444,
    0.052,
  );
  shortWireGroup.add(shortBypassMesh);
  shortWireGroup.visible = false;
  scene.add(shortWireGroup);

  // ---- 6. Mode-Specific Wire Harnesses ----
  const wireHarnesses = {
    material: { group: new THREE.Group(), segments: [] },
    series: { group: new THREE.Group(), segments: [] },
    parallel: { group: new THREE.Group(), segments: [] },
  };
  Object.values(wireHarnesses).forEach((h) => scene.add(h.group));

  function addHarnessWire(modeKey, points, colorHex, branch = 'trunk') {
    const { mesh, curve } = buildWireMesh(points, colorHex, 0.04);
    wireHarnesses[modeKey].group.add(mesh);
    wireHarnesses[modeKey].segments.push({ curve, branch });
  }

  // Material mode harness
  addHarnessWire('material', [[-0.83, 0.24, -1.45], [-0.4, 0.24, -1.45], [0.08, 0.26, -1.45]], 0xdc2626, 'trunk');
  addHarnessWire('material', [[1.02, 0.26, -1.45], [1.85, 0.24, -1.35], [1.85, 0.24, -0.46]], 0xd97706, 'trunk');
  addHarnessWire('material', [[1.85, 0.24, 0.46], [1.85, 0.24, 1.35], [1.18, 0.28, 1.35]], 0xd97706, 'trunk');
  addHarnessWire('material', [[-0.48, 0.28, 1.35], [-0.92, 0.24, 1.35], [-1.33, 0.26, 1.35]], 0x2563eb, 'trunk');
  addHarnessWire('material', [[-2.17, 0.26, 1.35], [-2.72, 0.22, 1.15], [-2.72, 0.22, -1.15], [-2.65, 0.24, -1.45]], 0x2563eb, 'trunk');

  // Series mode harness
  addHarnessWire('series', [[-0.83, 0.24, -1.45], [-0.4, 0.24, -1.45], [0.08, 0.26, -1.45]], 0xdc2626, 'trunk');
  addHarnessWire('series', [[1.02, 0.26, -1.45], [1.85, 0.24, -1.35], [1.85, 0.24, -0.51]], 0xd97706, 'trunk');
  addHarnessWire('series', [[1.85, 0.24, 0.41], [1.75, 0.24, 1.35], [0.81, 0.24, 1.35]], 0xd97706, 'trunk');
  addHarnessWire('series', [[-0.11, 0.24, 1.35], [-0.85, 0.24, 1.35], [-1.33, 0.26, 1.35]], 0x2563eb, 'trunk');
  addHarnessWire('series', [[-2.17, 0.26, 1.35], [-2.72, 0.22, 1.15], [-2.72, 0.22, -1.15], [-2.65, 0.24, -1.45]], 0x2563eb, 'trunk');

  // Parallel mode harness
  addHarnessWire('parallel', [[-0.83, 0.24, -1.45], [-0.4, 0.24, -1.45], [0.08, 0.26, -1.45]], 0xdc2626, 'trunk');
  addHarnessWire('parallel', [[1.02, 0.26, -1.45], [1.15, 0.24, -1.25], [1.15, 0.22, -0.95]], 0xdc2626, 'trunk');
  addHarnessWire('parallel', [[1.15, 0.22, -0.95], [0.35, 0.22, -0.82], [0.35, 0.24, -0.31]], 0xf59e0b, 'branchA');
  addHarnessWire('parallel', [[0.35, 0.24, 0.61], [0.35, 0.22, 1.2], [1.15, 0.22, 1.35]], 0x3b82f6, 'branchA');
  addHarnessWire('parallel', [[1.15, 0.22, -0.95], [1.95, 0.22, -0.82], [1.95, 0.24, -0.31]], 0xf59e0b, 'branchB');
  addHarnessWire('parallel', [[1.95, 0.24, 0.61], [1.95, 0.22, 1.2], [1.15, 0.22, 1.35]], 0x3b82f6, 'branchB');
  addHarnessWire('parallel', [[1.15, 0.22, 1.35], [-0.35, 0.24, 1.35], [-1.33, 0.26, 1.35]], 0x2563eb, 'trunk');
  addHarnessWire('parallel', [[-2.17, 0.26, 1.35], [-2.72, 0.22, 1.15], [-2.72, 0.22, -1.15], [-2.65, 0.24, -1.45]], 0x2563eb, 'trunk');

  [
    [1.15, 0.14, -0.95],
    [1.15, 0.14, 1.35],
  ].forEach(([jx, jy, jz]) => {
    const jNode = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.24, 16), brassMat);
    jNode.position.set(jx, jy, jz);
    wireHarnesses.parallel.group.add(jNode);
  });

  // ---- 7. InstancedMesh Glowing Current Flow Particles ----
  const PARTICLE_COUNT = 96;
  const particleGeo = new THREE.SphereGeometry(0.068, 10, 8);
  const particleMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const particleMesh = new THREE.InstancedMesh(particleGeo, particleMat, PARTICLE_COUNT);
  particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(particleMesh);

  const dummy = new THREE.Object3D();
  const particleOffsets = new Float32Array(PARTICLE_COUNT);
  for (let i = 0; i < PARTICLE_COUNT; i += 1) {
    particleOffsets[i] = i / PARTICLE_COUNT;
  }

  // ---- Raycasting for direct 3D clicks ----
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let pointerDownPos = { x: 0, y: 0 };

  renderer.domElement.addEventListener('pointerdown', (e) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
  });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 7) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(interactiveMeshes, false);
    if (hits.length > 0 && hits[0].object.userData.interact) {
      onInteractComponent?.(hits[0].object.userData.interact);
    }
  });

  // ---- Camera Transition State ----
  let camAnim = null;
  function setView(presetName, instant = false) {
    const preset = CAMERA_PRESETS[presetName] || CAMERA_PRESETS.overview;
    if (instant) {
      camAnim = null;
      camera.position.copy(preset.pos);
      controls.target.copy(preset.target);
      controls.update();
      return;
    }
    camAnim = {
      startPos: camera.position.clone(),
      endPos: preset.pos.clone(),
      startTarget: controls.target.clone(),
      endTarget: preset.target.clone(),
      elapsed: 0,
      duration: 0.72,
    };
  }

  let currentTheme = 'light';
  let currentEval = null;
  let showFlow = true;
  let switchAngle = 0;
  let sparkTimer = 0;
  let elapsed = 0;
  let userDragging = false;
  controls.addEventListener('start', () => {
    userDragging = true;
    camAnim = null;
  });
  controls.addEventListener('end', () => {
    userDragging = false;
  });

  function setTheme(nextTheme) {
    currentTheme = nextTheme === 'dark' ? 'dark' : 'light';
    if (currentTheme === 'dark') {
      scene.background.setHex(0x0d1526);
      hemiLight.intensity = 0.42;
      keyLight.intensity = 0.55;
      fillLight.intensity = 0.35;
      deskLampLight.intensity = 1.45;
      lampGlowOrb.material.emissiveIntensity = 1.8;
      particleMat.color.setHex(0x7dd3fc);
      renderer.toneMappingExposure = 1.15;
    } else {
      scene.background.setHex(0xf3ece1);
      hemiLight.intensity = 1.15;
      keyLight.intensity = 1.35;
      fillLight.intensity = 0.55;
      deskLampLight.intensity = 0.35;
      lampGlowOrb.material.emissiveIntensity = 0.45;
      particleMat.color.setHex(0x0284c7);
      renderer.toneMappingExposure = 1.08;
    }
  }

  function applyState(state, evaluation, lang = 'zh') {
    currentEval = evaluation;
    showFlow = state.showFlow !== false;

    batteryCells.forEach((cell, idx) => {
      cell.visible = idx < evaluation.batteryCount;
    });
    batteryLabel.userData.redraw(
      evaluation.batteryVoltage.toFixed(1) + ' V (+ / -)',
      '#1e293b',
      '#fde68a',
    );

    fuseWireIntact.visible = evaluation.fuseIntact;
    fuseWireBroken.visible = !evaluation.fuseIntact;
    fuseLabel.userData.redraw(
      evaluation.fuseIntact
        ? (lang === 'en' ? 'FUSE 2.5A OK' : '保险丝 2.5A')
        : (lang === 'en' ? 'FUSE BLOWN!' : '保险丝已熔断!'),
      evaluation.fuseIntact ? '#0f766e' : '#dc2626',
      '#ffffff',
    );

    const mode = evaluation.mode;
    Object.entries(wireHarnesses).forEach(([k, h]) => {
      h.group.visible = k === mode;
    });
    slotGroup.visible = mode === 'material';
    shortWireGroup.visible = Boolean(evaluation.isShortRequested);

    if (mode === 'material') {
      bulbA.root.visible = true;
      bulbA.root.position.set(1.85, 0.02, 0.0);
      bulbA.root.rotation.y = Math.PI / 2;
      bulbB.root.visible = false;
      Object.entries(materialProps).forEach(([id, grp]) => {
        grp.visible = id === evaluation.materialId;
      });
    } else if (mode === 'series') {
      bulbA.root.visible = true;
      bulbA.root.position.set(1.85, 0.02, -0.05);
      bulbA.root.rotation.y = Math.PI / 2;
      bulbB.root.visible = true;
      bulbB.root.position.set(0.35, 0.02, 1.35);
      bulbB.root.rotation.y = 0;
    } else {
      bulbA.root.visible = true;
      bulbA.root.position.set(0.35, 0.02, 0.15);
      bulbA.root.rotation.y = Math.PI / 2;
      bulbB.root.visible = true;
      bulbB.root.position.set(1.95, 0.02, 0.15);
      bulbB.root.rotation.y = Math.PI / 2;
    }

    const aText = evaluation.bulbAInstalled
      ? ('A · ' + evaluation.bulbAVoltage.toFixed(1) + 'V')
      : (lang === 'en' ? 'A (Unscrewed)' : 'A (已拧松)');
    const bText = evaluation.bulbBInstalled
      ? ('B · ' + evaluation.bulbBVoltage.toFixed(1) + 'V')
      : (lang === 'en' ? 'B (Unscrewed)' : 'B (已拧松)');
    bulbA.badge.userData.redraw(aText, evaluation.bulbABrightness > 0.05 ? '#b45309' : '#1e293b', '#ffffff');
    bulbB.badge.userData.redraw(bText, evaluation.bulbBBrightness > 0.05 ? '#b45309' : '#1e293b', '#ffffff');
  }

  function triggerFuseSpark() {
    sparkTimer = 0.85;
  }

  function updateBulbVisual(bulb, installed, targetBrightness, dt) {
    bulb.installedLerp = lerp(bulb.installedLerp, installed ? 1 : 0, Math.min(1, dt * 9));
    bulb.brightnessLerp = lerp(bulb.brightnessLerp, targetBrightness, Math.min(1, dt * 8));

    const lift = (1 - bulb.installedLerp) * 0.52;
    bulb.bulbBody.position.y = 0.4 + lift;
    bulb.bulbBody.rotation.z = (1 - bulb.installedLerp) * -0.24;

    const b = bulb.brightnessLerp;
    bulb.filamentMat.emissiveIntensity = b * 4.2;
    bulb.glassMat.emissiveIntensity = b * (currentTheme === 'dark' ? 1.8 : 1.05);
    bulb.halo.material.opacity = b * (currentTheme === 'dark' ? 0.92 : 0.62);
    const haloScale = 1.2 + b * (currentTheme === 'dark' ? 1.55 : 0.95);
    bulb.halo.scale.set(haloScale, haloScale, 1);
    bulb.pointLight.intensity = b * (currentTheme === 'dark' ? 3.8 : 1.5);
  }

  let rafId = 0;
  let lastTime = performance.now();
  const minFrameMs = isSoftwareWebGL ? 90 : 0;

  function animate(now) {
    rafId = requestAnimationFrame(animate);
    if (document.hidden) {
      lastTime = now;
      return;
    }
    const rawMs = now - lastTime;
    if (minFrameMs > 0 && rawMs < minFrameMs) return;
    lastTime = now;
    const dt = Math.min(rawMs / 1000, 0.05);
    elapsed += dt;

    if (camAnim) {
      camAnim.elapsed += dt;
      const t = easeInOutCubic(Math.min(1, camAnim.elapsed / camAnim.duration));
      camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, t);
      controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, t);
      if (t >= 1) camAnim = null;
    }
    if (userDragging || camAnim) {
      controls.update();
    }

    if (currentEval) {
      const targetAngle = currentEval.switchClosed ? 0 : 0.92;
      switchAngle = lerp(switchAngle, targetAngle, Math.min(1, dt * 11));
      switchPivot.rotation.z = switchAngle;

      updateBulbVisual(bulbA, currentEval.bulbAInstalled, currentEval.bulbABrightness, dt);
      updateBulbVisual(bulbB, currentEval.bulbBInstalled, currentEval.bulbBBrightness, dt);

      if (sparkTimer > 0) {
        sparkTimer = Math.max(0, sparkTimer - dt);
        const s = 1 + (0.85 - sparkTimer) * 3.2;
        fuseSparkRing.scale.set(s, s, s);
        fuseSparkRing.material.opacity = (sparkTimer / 0.85) * 0.95;
      } else {
        fuseSparkRing.material.opacity = 0;
      }

      const isActive = currentEval.status === 'active' && currentEval.totalCurrent > 0.01;
      const isBlown = !currentEval.fuseIntact;
      if (isBlown) {
        mouseBodyGroup.position.y = Math.abs(Math.sin(elapsed * 12)) * 0.04;
        mouseHead.rotation.z = Math.sin(elapsed * 18) * 0.08;
        leftEar.rotation.z = lerp(leftEar.rotation.z, 0.05, dt * 10);
        rightEar.rotation.z = lerp(rightEar.rotation.z, -0.05, dt * 10);
        leftArm.rotation.z = lerp(leftArm.rotation.z, -1.65, dt * 10);
        rightArm.rotation.z = lerp(rightArm.rotation.z, 1.45, dt * 10);
      } else if (isActive) {
        const bounce = Math.abs(Math.sin(elapsed * 4.4)) * 0.11;
        mouseBodyGroup.position.y = bounce;
        mouseHead.rotation.z = Math.sin(elapsed * 2.2) * 0.07;
        leftEar.rotation.z = lerp(leftEar.rotation.z, 0.25 + Math.sin(elapsed * 4.4) * 0.06, dt * 8);
        rightEar.rotation.z = lerp(rightEar.rotation.z, -0.25 - Math.sin(elapsed * 4.4) * 0.06, dt * 8);
        leftArm.rotation.z = lerp(leftArm.rotation.z, -0.35 + Math.sin(elapsed * 4.4) * 0.22, dt * 8);
        rightArm.rotation.z = lerp(rightArm.rotation.z, 0.45 + Math.sin(elapsed * 5.2) * 0.28, dt * 8);
      } else {
        mouseBodyGroup.position.y = Math.sin(elapsed * 2.1) * 0.025;
        mouseHead.rotation.z = 0.06 + Math.sin(elapsed * 1.4) * 0.04;
        leftEar.rotation.z = lerp(leftEar.rotation.z, 0.34, dt * 6);
        rightEar.rotation.z = lerp(rightEar.rotation.z, -0.34, dt * 6);
        leftArm.rotation.z = lerp(leftArm.rotation.z, 0.05, dt * 6);
        rightArm.rotation.z = lerp(rightArm.rotation.z, -0.05, dt * 6);
      }

      const harness = wireHarnesses[currentEval.mode];
      const segments = harness ? harness.segments : [];
      const hasFlow = showFlow && segments.length > 0;
      particleMesh.visible = hasFlow;

      if (hasFlow) {
        const segCount = segments.length;
        for (let i = 0; i < PARTICLE_COUNT; i += 1) {
          const segIdx = i % segCount;
          const seg = segments[segIdx];
          let branchCurrent = currentEval.totalCurrent;
          if (seg.branch === 'branchA') branchCurrent = currentEval.bulbACurrent;
          if (seg.branch === 'branchB') branchCurrent = currentEval.bulbBCurrent;

          if (branchCurrent > 0.005) {
            const speed = Math.min(1.65, 0.24 + branchCurrent * 1.55);
            particleOffsets[i] = (particleOffsets[i] + dt * speed) % 1;
            const pt = seg.curve.getPointAt(particleOffsets[i]);
            dummy.position.copy(pt);
            const scale = 0.78 + Math.min(0.55, branchCurrent * 0.9);
            dummy.scale.set(scale, scale, scale);
          } else {
            dummy.position.set(0, -10, 0);
            dummy.scale.set(0.001, 0.001, 0.001);
          }
          dummy.updateMatrix();
          particleMesh.setMatrixAt(i, dummy.matrix);
        }
        particleMesh.instanceMatrix.needsUpdate = true;
      }
    }

    renderer.render(scene, camera);
  }

  rafId = requestAnimationFrame(animate);

  function onResize() {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener('resize', onResize);

  return {
    applyState,
    setTheme,
    setView,
    triggerFuseSpark,
    dispose() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      renderer.dispose();
    },
  };
}
