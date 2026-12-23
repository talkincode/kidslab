// ohms-law-lab — Three.js 3D 物理电学实验台（无阴影贴图、无 transmission、软件 WebGL 丝滑）
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import {
  RHEOSTAT_MAX_OHM,
  RHEOSTAT_MIN_OHM,
  VOLTAGE_MAX_V,
  needleRatio,
  resistorColorBands,
} from './model.mjs';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

const VIEWS = {
  perspective: { pos: V(1.9, 8.4, 11.4), target: V(1.65, 0.35, 0.1) },
  top: { pos: V(1.5, 13.8, 1.0), target: V(1.5, 0.2, 0.1) },
};

const DEMO_HIGHLIGHT_POS = [
  V(0.0, 0.04, 0.1),    // Step 1: full bench overview
  V(-4.1, 0.04, -1.95), // Step 2: power supply & ammeter
  V(1.55, 0.04, 1.85),  // Step 3: fixed resistor
  V(1.55, 0.04, 1.85),  // Step 4: rheostat / light bulb
  V(4.1, 0.04, -1.95),  // Step 5: voltmeter & measurement
];

function canvasTexture(draw, w = 512, h = 512) {
  const cv = Object.assign(document.createElement('canvas'), { width: w, height: h });
  draw(cv.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { tex, cv };
}

function woodTexture() {
  return canvasTexture((ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#9c6b3f');
    grad.addColorStop(0.5, '#8a5a32');
    grad.addColorStop(1, '#794c28');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 84; i += 1) {
      const y = (i / 84) * h + Math.sin(i * 1.3) * 3;
      ctx.strokeStyle = 'rgba(46, 24, 10,' + (0.07 + (i % 4) * 0.04) + ')';
      ctx.lineWidth = 1 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= w; x += 48) {
        ctx.lineTo(x, y + Math.sin(x * 0.01 + i) * 3.5);
      }
      ctx.stroke();
    }
  }, 512, 512).tex;
}

function matTexture() {
  return canvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#25323d';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(148, 184, 212, 0.11)';
    ctx.lineWidth = 1;
    const step = 32;
    for (let x = 0; x <= w; x += step) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y <= h; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(220, 186, 118, 0.28)';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, w - 20, h - 20);
  }, 512, 512).tex;
}

function coilWireTexture() {
  return canvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#737c86';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 6) {
      const g = ctx.createLinearGradient(x, 0, x + 6, 0);
      g.addColorStop(0, '#3e454d');
      g.addColorStop(0.45, '#b8c3ce');
      g.addColorStop(1, '#343b42');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 6, h);
    }
  }, 256, 128).tex;
}

function glowHaloTexture() {
  return canvasTexture((ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255, 248, 210, 0.96)');
    g.addColorStop(0.28, 'rgba(255, 206, 96, 0.65)');
    g.addColorStop(0.62, 'rgba(255, 146, 42, 0.22)');
    g.addColorStop(1, 'rgba(255, 120, 20, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, 256, 256).tex;
}

function drawMeterDial(ctx, w, h, { symbol, maxVal, accent, unit }) {
  ctx.fillStyle = '#faf6ec';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#d8cbb4';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  const cx = w / 2;
  const cy = h * 0.86;
  const radius = w * 0.42;
  const startA = Math.PI * 1.18;
  const endA = Math.PI * 1.82;

  ctx.strokeStyle = '#252a30';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, startA, endA);
  ctx.stroke();

  ctx.strokeStyle = '#d64040';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 8, startA + (endA - startA) * 0.85, endA);
  ctx.stroke();

  const majorCount = 6;
  const totalTicks = majorCount * 5;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= totalTicks; i += 1) {
    const frac = i / totalTicks;
    const a = startA + frac * (endA - startA);
    const isMajor = i % 5 === 0;
    const r0 = radius - (isMajor ? 22 : 12);
    const r1 = radius + 2;
    ctx.strokeStyle = frac > 0.85 ? '#c63636' : '#252a30';
    ctx.lineWidth = isMajor ? 3.5 : 1.8;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();

    if (isMajor) {
      const val = frac * maxVal;
      const label = maxVal < 1 ? val.toFixed(1) : Number(val.toFixed(1)).toString();
      ctx.fillStyle = '#1f262d';
      ctx.font = '800 22px system-ui, sans-serif';
      ctx.fillText(label, cx + Math.cos(a) * (radius - 44), cy + Math.sin(a) * (radius - 44));
    }
  }

  ctx.fillStyle = accent;
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.fillText(symbol, cx, h * 0.56);

  ctx.fillStyle = '#55606c';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('0-' + maxVal + ' ' + unit, cx, h * 0.72);
}

function drawPsuScreen(ctx, w, h, voltageV, status) {
  ctx.fillStyle = '#0e171f';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#33485b';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  const badgeColor = status === 'live' ? '#36d399' : status === 'protected' ? '#f87171' : '#94a3b8';
  const badgeText = status === 'live' ? 'DC ON' : status === 'protected' ? 'PROTECT' : 'OPEN';

  ctx.fillStyle = badgeColor;
  ctx.font = '800 22px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('REGULATED DC', 22, 34);
  ctx.textAlign = 'right';
  ctx.fillText(badgeText, w - 22, 34);

  ctx.fillStyle = status === 'protected' ? '#ff7b7b' : '#ffb84d';
  ctx.font = '900 72px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(voltageV.toFixed(1) + ' V', w / 2, 110);
}

function drawResistorLabel(ctx, w, h, ohm) {
  ctx.fillStyle = '#f3ebd8';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#8b6f47';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, w - 8, h - 8);
  ctx.fillStyle = '#261e16';
  ctx.font = '900 46px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(ohm + ' Ω', w / 2, h / 2 + 2);
}

export function createScene(canvas, callbacks = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  const gl = renderer.getContext();
  const dbg = gl?.getExtension?.('WEBGL_debug_renderer_info');
  const unmasked = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
  const isSoftwareGL = /SwiftShader|llvmpipe|Software|Mesa/i.test(unmasked);
  renderer.setPixelRatio(isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const scene = new THREE.Scene();
  let pmrem = null;
  if (!isSoftwareGL) {
    pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.65;
  }

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 80);
  camera.position.copy(VIEWS.perspective.pos);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.46;
  controls.minPolarAngle = 0.14;
  controls.minDistance = 5.5;
  controls.maxDistance = 19.5;
  controls.target.copy(VIEWS.perspective.target);

  const hemi = new THREE.HemisphereLight('#fff8eb', '#3b332b', 0.9);
  scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff5e4', 1.45);
  key.position.set(6, 11, 7);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#9cc8ff', 0.55);
  rim.position.set(-8, 6, -6);
  scene.add(rim);

  const woodMat = new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.55, metalness: 0.06 });
  const matSurface = new THREE.MeshStandardMaterial({ map: matTexture(), roughness: 0.85, metalness: 0.04 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d4a64a', roughness: 0.28, metalness: 0.85 });
  const copperMat = new THREE.MeshStandardMaterial({ color: '#c8733a', roughness: 0.3, metalness: 0.82 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#b7c2cc', roughness: 0.28, metalness: 0.85 });
  const darkHousingMat = new THREE.MeshStandardMaterial({ color: '#27313c', roughness: 0.42, metalness: 0.35 });
  const bakeliteMat = new THREE.MeshStandardMaterial({ color: '#221d1a', roughness: 0.48, metalness: 0.12 });
  const redInsulMat = new THREE.MeshStandardMaterial({ color: '#c93838', roughness: 0.38, metalness: 0.1 });
  const blackInsulMat = new THREE.MeshStandardMaterial({ color: '#1c2228', roughness: 0.42, metalness: 0.1 });
  const blueInsulMat = new THREE.MeshStandardMaterial({ color: '#2d6ea8', roughness: 0.38, metalness: 0.12 });
  const slateProbeMat = new THREE.MeshStandardMaterial({ color: '#3b4a5c', roughness: 0.42, metalness: 0.12 });
  const ceramicMat = new THREE.MeshStandardMaterial({ color: '#e6d7bd', roughness: 0.62, metalness: 0.04 });
  const glassPaneMat = new THREE.MeshStandardMaterial({
    color: '#eef6ff',
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.16,
  });

  // 1. Wooden Workbench & Lab Mat
  const bench = new THREE.Mesh(new RoundedBoxGeometry(14.6, 0.56, 9.2, 4, 0.09), woodMat);
  bench.position.set(0, -0.28, 0);
  scene.add(bench);

  const labMat = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.03, 7.8), matSurface);
  labMat.position.set(0, 0.015, 0);
  scene.add(labMat);

  function createBindingPost(x, y, z, isPositive) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.18, 16), brassMat);
    collar.position.y = 0.09;
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 0.16, 16),
      isPositive ? redInsulMat : blackInsulMat,
    );
    cap.position.y = 0.24;
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.08, 12), brassMat);
    tip.position.y = 0.34;
    g.add(collar, cap, tip);
    scene.add(g);
    return V(x, y + 0.24, z);
  }

  // 2. Adjustable DC Power Supply (Back-Left)
  const psuGroup = new THREE.Group();
  psuGroup.position.set(-4.1, 0, -2.0);
  scene.add(psuGroup);

  const psuBody = new THREE.Mesh(new RoundedBoxGeometry(2.9, 1.65, 1.9, 4, 0.1), darkHousingMat);
  psuBody.position.y = 0.86;
  psuGroup.add(psuBody);

  const psuTrim = new THREE.Mesh(new RoundedBoxGeometry(2.68, 1.44, 0.08, 3, 0.04), bakeliteMat);
  psuTrim.position.set(0, 0.88, 0.94);
  psuGroup.add(psuTrim);

  const psuCanvas = Object.assign(document.createElement('canvas'), { width: 320, height: 150 });
  const psuCtx = psuCanvas.getContext('2d');
  drawPsuScreen(psuCtx, 320, 150, 3.0, 'live');
  const psuScreenTex = new THREE.CanvasTexture(psuCanvas);
  psuScreenTex.colorSpace = THREE.SRGBColorSpace;
  const psuScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.55, 0.72),
    new THREE.MeshBasicMaterial({ map: psuScreenTex }),
  );
  psuScreen.position.set(-0.42, 1.12, 0.99);
  psuGroup.add(psuScreen);

  const knobPivot = new THREE.Group();
  knobPivot.position.set(0.84, 1.08, 0.99);
  const knobBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 0.12, 24), brassMat);
  knobBase.rotation.x = Math.PI / 2;
  const knobCap = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.24, 24), bakeliteMat);
  knobCap.rotation.x = Math.PI / 2;
  knobCap.position.z = 0.1;
  const knobTick = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.04), ceramicMat);
  knobTick.position.set(0, 0.11, 0.22);
  knobPivot.add(knobBase, knobCap, knobTick);
  psuGroup.add(knobPivot);

  const psuPosPost = createBindingPost(-3.28, 0.03, -0.92, true);
  const psuNegPost = createBindingPost(-4.72, 0.03, -0.92, false);

  // 3. Analog Meter Factory (Ammeter & Voltmeter)
  function createAnalogMeter({ x, z, symbol, accent, unit, maxVal }) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    scene.add(group);

    const base = new THREE.Mesh(new RoundedBoxGeometry(2.35, 0.32, 1.75, 3, 0.06), bakeliteMat);
    base.position.y = 0.16;
    group.add(base);

    const faceHolder = new THREE.Group();
    faceHolder.position.set(0, 0.92, -0.06);
    faceHolder.rotation.x = -0.36;
    group.add(faceHolder);

    const shell = new THREE.Mesh(new RoundedBoxGeometry(2.26, 1.56, 0.85, 4, 0.08), darkHousingMat);
    shell.position.z = -0.32;
    faceHolder.add(shell);

    const bezel = new THREE.Mesh(new RoundedBoxGeometry(2.08, 1.38, 0.1, 3, 0.05), brassMat);
    bezel.position.z = 0.08;
    faceHolder.add(bezel);

    const dialCanvas = Object.assign(document.createElement('canvas'), { width: 384, height: 256 });
    const dialCtx = dialCanvas.getContext('2d');
    drawMeterDial(dialCtx, 384, 256, { symbol, maxVal, accent, unit });
    const dialTex = new THREE.CanvasTexture(dialCanvas);
    dialTex.colorSpace = THREE.SRGBColorSpace;
    const dialMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.92, 1.24),
      new THREE.MeshBasicMaterial({ map: dialTex }),
    );
    dialMesh.position.z = 0.135;
    faceHolder.add(dialMesh);

    const needlePivot = new THREE.Group();
    needlePivot.position.set(0, -0.45, 0.155);
    const needleMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.88, 0.015),
      new THREE.MeshStandardMaterial({ color: accent, roughness: 0.35 }),
    );
    needleMesh.position.y = 0.44;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 16), brassMat);
    hub.rotation.x = Math.PI / 2;
    needlePivot.add(needleMesh, hub);
    faceHolder.add(needlePivot);

    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 1.28), glassPaneMat);
    glass.position.z = 0.18;
    faceHolder.add(glass);

    const posPost = createBindingPost(x - 0.68, 0.03, z + 0.96, true);
    const negPost = createBindingPost(x + 0.68, 0.03, z + 0.96, false);

    return {
      group,
      needlePivot,
      posPost,
      negPost,
      currentRatio: 0,
      lastMaxVal: maxVal,
      redrawScale(newMax) {
        if (this.lastMaxVal === newMax) return;
        this.lastMaxVal = newMax;
        drawMeterDial(dialCtx, 384, 256, { symbol, maxVal: newMax, accent, unit });
        dialTex.needsUpdate = true;
      },
      setRatio(targetRatio, dt) {
        const clamped = Math.max(0, Math.min(1.06, targetRatio));
        this.currentRatio += (clamped - this.currentRatio) * Math.min(1, dt * 11);
        const angle = (0.32 - this.currentRatio * 0.64) * Math.PI;
        this.needlePivot.rotation.z = angle;
      },
    };
  }

  const ammeter = createAnalogMeter({
    x: 0.0, z: -2.15, symbol: 'A', accent: '#c93838', unit: 'A', maxVal: 3,
  });
  const voltmeter = createAnalogMeter({
    x: 4.1, z: -2.0, symbol: 'V', accent: '#1e60a8', unit: 'V', maxVal: 15,
  });

  // 4. 3D Knife Switch (Front-Left, interactive)
  const switchGroup = new THREE.Group();
  switchGroup.position.set(-3.8, 0, 1.85);
  scene.add(switchGroup);

  const swBase = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.24, 1.15, 3, 0.05), bakeliteMat);
  swBase.position.y = 0.12;
  switchGroup.add(swBase);

  const swHinge = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.34, 0.28), brassMat);
  swHinge.position.set(-0.72, 0.34, 0);
  const swJawL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.06), brassMat);
  swJawL.position.set(0.72, 0.35, -0.09);
  const swJawR = swJawL.clone();
  swJawR.position.z = 0.09;
  switchGroup.add(swHinge, swJawL, swJawR);

  const bladePivot = new THREE.Group();
  bladePivot.position.set(-0.72, 0.36, 0);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 0.08), copperMat);
  blade.position.set(0.78, 0, 0);
  const swHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.56, 16), redInsulMat);
  swHandle.rotation.z = Math.PI / 2;
  swHandle.position.set(1.74, 0.05, 0);
  bladePivot.add(blade, swHandle);
  switchGroup.add(bladePivot);

  const swHitBox = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 1.2, 1.3),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  swHitBox.position.set(0, 0.55, 0);
  swHitBox.userData = { interactive: 'switch' };
  switchGroup.add(swHitBox);

  const swLeftPost = createBindingPost(-4.65, 0.03, 1.85, false);
  const swRightPost = createBindingPost(-2.95, 0.03, 1.85, false);

  // 5. Switchable Load Station (Front-Right-Center)
  const loadGroup = new THREE.Group();
  loadGroup.position.set(1.55, 0, 1.85);
  scene.add(loadGroup);

  const loadBase = new THREE.Mesh(new RoundedBoxGeometry(4.5, 0.24, 1.75, 3, 0.05), bakeliteMat);
  loadBase.position.y = 0.12;
  loadGroup.add(loadBase);

  const loadLeftPost = createBindingPost(-0.48, 0.03, 1.85, false);
  const loadRightPost = createBindingPost(3.58, 0.03, 1.85, true);

  // 5a. Fixed Ceramic Resistor Assembly
  const resistorGroup = new THREE.Group();
  loadGroup.add(resistorGroup);

  const resLead = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 3.6, 12), steelMat);
  resLead.rotation.z = Math.PI / 2;
  resLead.position.y = 0.68;
  resistorGroup.add(resLead);

  const resBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.72, 24), ceramicMat);
  resBody.rotation.z = Math.PI / 2;
  resBody.position.y = 0.68;
  resistorGroup.add(resBody);

  const resCapL = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.28, 24), ceramicMat);
  resCapL.rotation.z = Math.PI / 2;
  resCapL.position.set(-0.84, 0.68, 0);
  const resCapR = resCapL.clone();
  resCapR.position.x = 0.84;
  resistorGroup.add(resCapL, resCapR);

  const bandMeshes = [-0.52, -0.22, 0.08, 0.48].map((bx) => {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.332, 0.332, 0.14, 24),
      new THREE.MeshStandardMaterial({ color: '#8b4513', roughness: 0.4 }),
    );
    band.rotation.z = Math.PI / 2;
    band.position.set(bx, 0.68, 0);
    resistorGroup.add(band);
    return band;
  });

  const resLabelCanvas = Object.assign(document.createElement('canvas'), { width: 192, height: 96 });
  const resLabelCtx = resLabelCanvas.getContext('2d');
  drawResistorLabel(resLabelCtx, 192, 96, 10);
  const resLabelTex = new THREE.CanvasTexture(resLabelCanvas);
  resLabelTex.colorSpace = THREE.SRGBColorSpace;
  const resPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.46),
    new THREE.MeshBasicMaterial({ map: resLabelTex }),
  );
  resPlaque.position.set(0, 0.27, 0.72);
  resPlaque.rotation.x = -0.55;
  resistorGroup.add(resPlaque);

  [-1.65, 1.65].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.56, 12), brassMat);
    post.position.set(px, 0.44, 0);
    resistorGroup.add(post);
  });

  // 5b. Sliding Rheostat Assembly
  const rheostatGroup = new THREE.Group();
  rheostatGroup.visible = false;
  loadGroup.add(rheostatGroup);

  const rheoDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 3.05, 24),
    new THREE.MeshStandardMaterial({ map: coilWireTexture(), roughness: 0.42, metalness: 0.68 }),
  );
  rheoDrum.rotation.z = Math.PI / 2;
  rheoDrum.position.y = 0.66;
  rheostatGroup.add(rheoDrum);

  const rheoRod = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 3.35, 12), steelMat);
  rheoRod.rotation.z = Math.PI / 2;
  rheoRod.position.y = 1.24;
  rheostatGroup.add(rheoRod);

  [-1.62, 1.62].forEach((sx) => {
    const stand = new THREE.Mesh(new RoundedBoxGeometry(0.18, 1.18, 0.74, 2, 0.03), darkHousingMat);
    stand.position.set(sx, 0.74, 0);
    rheostatGroup.add(stand);
  });

  const wiperGroup = new THREE.Group();
  wiperGroup.position.set(0, 1.24, 0);
  const wiperGrip = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.38, 0.58, 3, 0.06), bakeliteMat);
  const wiperBrush = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 0.24), brassMat);
  wiperBrush.position.y = -0.32;
  const wiperStripe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.4, 0.6), redInsulMat);
  const wiperHit = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.9, 0.9),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  wiperHit.userData = { interactive: 'rheostat' };
  wiperGroup.add(wiperGrip, wiperBrush, wiperStripe, wiperHit);
  rheostatGroup.add(wiperGroup);

  // 5c. Incandescent Light Bulb Assembly
  const bulbGroup = new THREE.Group();
  bulbGroup.visible = false;
  loadGroup.add(bulbGroup);

  const socketPorcelain = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.66, 0.34, 24), ceramicMat);
  socketPorcelain.position.y = 0.38;
  const socketCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.34, 20), brassMat);
  socketCollar.position.y = 0.66;
  bulbGroup.add(socketPorcelain, socketCollar);

  const strap = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.06, 0.14), brassMat);
  strap.position.y = 0.28;
  bulbGroup.add(strap);

  const filamentMat = new THREE.MeshStandardMaterial({
    color: '#6b5a4a',
    emissive: '#ffaa33',
    emissiveIntensity: 0,
    roughness: 0.35,
    metalness: 0.7,
  });
  const filamentCurve = new THREE.CatmullRomCurve3([
    V(-0.14, 0.82, 0),
    V(-0.12, 1.32, 0),
    V(-0.05, 1.46, 0.05),
    V(0.0, 1.38, -0.05),
    V(0.06, 1.46, 0.05),
    V(0.12, 1.32, 0),
    V(0.14, 0.82, 0),
  ]);
  const filamentMesh = new THREE.Mesh(new THREE.TubeGeometry(filamentCurve, 28, 0.028, 8, false), filamentMat);
  bulbGroup.add(filamentMesh);

  const bulbGlassMat = new THREE.MeshStandardMaterial({
    color: '#fffef8',
    emissive: '#ffbb44',
    emissiveIntensity: 0,
    roughness: 0.12,
    metalness: 0.06,
    transparent: true,
    opacity: 0.32,
  });
  const bulbGlass = new THREE.Mesh(new THREE.SphereGeometry(0.58, 24, 18), bulbGlassMat);
  bulbGlass.position.y = 1.32;
  bulbGroup.add(bulbGlass);

  const bulbHaloMat = new THREE.SpriteMaterial({
    map: glowHaloTexture(),
    color: '#ffd27a',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const bulbHalo = new THREE.Sprite(bulbHaloMat);
  bulbHalo.position.set(0, 1.32, 0);
  bulbHalo.scale.set(2.8, 2.8, 1);
  bulbGroup.add(bulbHalo);

  const bulbLight = new THREE.PointLight('#ffbe55', 0, 7.5, 1.7);
  bulbLight.position.set(0, 1.42, 0);
  bulbGroup.add(bulbLight);

  // 6. 3D Insulated Wires & Series Current Beads
  function addWire(points, material, radius = 0.055) {
    const curve = new THREE.CatmullRomCurve3(points);
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, radius, 10, false), material);
    scene.add(mesh);
    return curve;
  }

  const wirePsuToAmp = addWire([
    psuPosPost,
    V(-2.8, 0.2, -0.45),
    V(-1.4, 0.14, -0.55),
    ammeter.posPost,
  ], redInsulMat);

  const wireAmpToLoadR = addWire([
    ammeter.negPost,
    V(1.35, 0.14, -0.55),
    V(2.6, 0.14, 0.35),
    V(3.65, 0.16, 1.15),
    loadRightPost,
  ], redInsulMat);

  const wireLoadLToSwR = addWire([
    loadLeftPost,
    V(-1.15, 0.14, 2.35),
    V(-2.35, 0.14, 2.35),
    swRightPost,
  ], blackInsulMat);

  const wireSwLToPsuNeg = addWire([
    swLeftPost,
    V(-5.35, 0.14, 1.45),
    V(-5.45, 0.14, -0.2),
    psuNegPost,
  ], blackInsulMat);

  // Parallel Voltmeter probe leads
  addWire([
    voltmeter.posPost,
    V(3.3, 0.14, -0.1),
    V(3.92, 0.16, 0.85),
    loadRightPost,
  ], blueInsulMat, 0.044);

  addWire([
    voltmeter.negPost,
    V(5.35, 0.14, 0.2),
    V(5.15, 0.14, 2.95),
    V(1.6, 0.14, 3.05),
    V(-0.65, 0.14, 2.65),
    loadLeftPost,
  ], slateProbeMat, 0.044);

  const beadPath = new THREE.CurvePath();
  beadPath.add(wirePsuToAmp);
  beadPath.add(new THREE.LineCurve3(ammeter.posPost, ammeter.negPost));
  beadPath.add(wireAmpToLoadR);
  beadPath.add(new THREE.LineCurve3(loadRightPost, loadLeftPost));
  beadPath.add(wireLoadLToSwR);
  beadPath.add(new THREE.LineCurve3(swRightPost, swLeftPost));
  beadPath.add(wireSwLToPsuNeg);

  const BEAD_COUNT = 44;
  const beadMat = new THREE.MeshStandardMaterial({
    color: '#ffe074',
    emissive: '#ffaa22',
    emissiveIntensity: 1.15,
    roughness: 0.2,
    metalness: 0.1,
  });
  const beadMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.088, 12, 10), beadMat, BEAD_COUNT);
  scene.add(beadMesh);

  // 7. Guided Demo Spotlight Ring
  const highlightMat = new THREE.MeshBasicMaterial({
    color: '#f59e0b',
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const highlightRing = new THREE.Mesh(new THREE.RingGeometry(1.55, 1.78, 48), highlightMat);
  highlightRing.rotation.x = -Math.PI / 2;
  highlightRing.position.set(0, 0.05, 0);
  highlightRing.visible = false;
  scene.add(highlightRing);

  let targetCamPos = null;
  let targetLook = null;
  let zoomLevel = 1.0;
  let switchAngle = 0;
  let beadOffset = 0;
  let lastFixedOhm = 10;
  let lastPsuKey = '';
  let latestState = {
    setup: { loadType: 'resistor', switchClosed: true, voltageV: 3.0, fixedOhm: 10, rheostatOhm: 15, ammeterRangeA: 3, voltmeterRangeV: 15 },
    reading: { ok: true, status: 'live', voltageV: 3.0, currentA: 0.3, resistanceOhm: 10, powerW: 0.9, bulbBrightness: 0 },
  };
  let pulsePhase = 0;
  let idleSince = 0;
  let lastRenderAt = 0;
  let minFrameGapMs = isSoftwareGL ? 160 : 0;
  let rafId = 0;
  let lastFrameAt = performance.now();

  const dummy = new THREE.Object3D();
  const tmpPt = new THREE.Vector3();

  function wake() { idleSince = 0; }
  function updateZoomAttr() { canvas.dataset.zoom = zoomLevel.toFixed(2); }
  updateZoomAttr();

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.24);
  let draggingRheostat = false;

  function setPointer(ev) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  }

  function pickInteractive(ev) {
    setPointer(ev);
    raycaster.setFromCamera(pointer, camera);
    const targets = [swHitBox];
    if (rheostatGroup.visible) targets.push(wiperHit);
    const hits = raycaster.intersectObjects(targets, false);
    return hits[0]?.object?.userData?.interactive || null;
  }

  canvas.addEventListener('pointerdown', (ev) => {
    wake();
    const hit = pickInteractive(ev);
    if (hit === 'switch') {
      callbacks.onToggleSwitch?.();
      return;
    }
    if (hit === 'rheostat') {
      draggingRheostat = true;
      controls.enabled = false;
      canvas.setPointerCapture?.(ev.pointerId);
    }
  });

  canvas.addEventListener('pointermove', (ev) => {
    wake();
    if (draggingRheostat) {
      setPointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hitPt = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(dragPlane, hitPt)) {
        const localX = hitPt.x - loadGroup.position.x;
        const t = Math.max(0, Math.min(1, (localX + 1.38) / 2.76));
        const ohm = Math.round(RHEOSTAT_MIN_OHM + t * (RHEOSTAT_MAX_OHM - RHEOSTAT_MIN_OHM));
        callbacks.onRheostatDrag?.(ohm);
      }
      return;
    }
    const hover = pickInteractive(ev);
    canvas.style.cursor = hover ? 'pointer' : 'grab';
  });

  const endDrag = () => {
    if (draggingRheostat) {
      draggingRheostat = false;
      controls.enabled = true;
    }
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  controls.addEventListener('change', wake);

  function setTheme(theme) {
    const dark = theme === 'dark';
    scene.background = new THREE.Color(dark ? '#111824' : '#e6eef7');
    hemi.intensity = dark ? 0.65 : 0.96;
    key.intensity = dark ? 1.2 : 1.48;
    rim.intensity = dark ? 0.72 : 0.5;
    wake();
  }

  function setView(name) {
    const preset = VIEWS[name] || VIEWS.perspective;
    targetCamPos = preset.pos.clone();
    targetLook = preset.target.clone();
    zoomLevel = 1.0;
    updateZoomAttr();
    wake();
  }

  function zoom(factor) {
    zoomLevel = Math.max(0.65, Math.min(1.6, zoomLevel * factor));
    const dir = camera.position.clone().sub(controls.target);
    const baseDist = VIEWS.perspective.pos.distanceTo(VIEWS.perspective.target);
    dir.setLength(Math.max(controls.minDistance, Math.min(controls.maxDistance, baseDist / zoomLevel)));
    targetCamPos = controls.target.clone().add(dir);
    targetLook = controls.target.clone();
    updateZoomAttr();
    wake();
  }

  function setDemoHighlight(stepIdx) {
    highlightRing.visible = stepIdx >= 1 && stepIdx < DEMO_HIGHLIGHT_POS.length;
    if (highlightRing.visible) {
      highlightRing.position.copy(DEMO_HIGHLIGHT_POS[stepIdx]);
    }
    wake();
  }

  function syncState(setup, reading) {
    latestState = { setup, reading };
    resistorGroup.visible = setup.loadType === 'resistor';
    rheostatGroup.visible = setup.loadType === 'rheostat';
    bulbGroup.visible = setup.loadType === 'bulb';

    if (setup.fixedOhm !== lastFixedOhm) {
      lastFixedOhm = setup.fixedOhm;
      const bands = resistorColorBands(setup.fixedOhm);
      bands.forEach((hex, idx) => bandMeshes[idx].material.color.set(hex));
      drawResistorLabel(resLabelCtx, 192, 96, setup.fixedOhm);
      resLabelTex.needsUpdate = true;
    }

    const psuKey = setup.voltageV.toFixed(1) + ':' + reading.status;
    if (psuKey !== lastPsuKey) {
      lastPsuKey = psuKey;
      drawPsuScreen(psuCtx, 320, 150, setup.voltageV, reading.status);
      psuScreenTex.needsUpdate = true;
    }

    const knobFrac = setup.voltageV / VOLTAGE_MAX_V;
    knobPivot.rotation.z = (0.75 - knobFrac * 1.5) * Math.PI;

    const rheoT = (setup.rheostatOhm - RHEOSTAT_MIN_OHM) / (RHEOSTAT_MAX_OHM - RHEOSTAT_MIN_OHM);
    wiperGroup.position.x = -1.38 + rheoT * 2.76;

    ammeter.redrawScale(setup.ammeterRangeA);
    voltmeter.redrawScale(setup.voltmeterRangeV);

    wake();
  }

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    wake();
  }
  resize();
  window.addEventListener('resize', resize);

  function frame(now) {
    rafId = requestAnimationFrame(frame);
    if (document.hidden) {
      lastFrameAt = now;
      return;
    }
    if (minFrameGapMs > 0 && now - lastRenderAt < minFrameGapMs) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameAt) / 1000));
    lastFrameAt = now;

    const { setup, reading } = latestState;
    const liveI = reading.ok ? reading.currentA : 0;
    const liveU = reading.ok ? reading.voltageV : 0;

    let camMoving = false;
    if (targetCamPos && targetLook) {
      const alpha = Math.min(1, dt * 8);
      camera.position.lerp(targetCamPos, alpha);
      controls.target.lerp(targetLook, alpha);
      if (camera.position.distanceTo(targetCamPos) < 0.03) {
        targetCamPos = null;
        targetLook = null;
      } else {
        camMoving = true;
      }
    }
    controls.update();

    const targetSwitch = setup.switchClosed ? 0 : 0.92;
    const swDiff = targetSwitch - switchAngle;
    switchAngle += swDiff * Math.min(1, dt * 14);
    bladePivot.rotation.z = switchAngle;

    const ampTarget = needleRatio(liveI, setup.ammeterRangeA);
    const voltTarget = needleRatio(liveU, setup.voltmeterRangeV);
    ammeter.setRatio(ampTarget, dt);
    voltmeter.setRatio(voltTarget, dt);

    pulsePhase += dt * 4.5;
    if (setup.loadType === 'bulb') {
      if (reading.reason === 'bulb-overload') {
        const flash = 0.55 + 0.45 * Math.sin(pulsePhase * 2.4);
        filamentMat.emissive.set('#ff3b30');
        filamentMat.emissiveIntensity = 1.6 * flash;
        bulbGlassMat.emissive.set('#ff3b30');
        bulbGlassMat.emissiveIntensity = 0.5 * flash;
        bulbHaloMat.color.set('#ff5544');
        bulbHaloMat.opacity = 0.5 * flash;
        bulbLight.color.set('#ff4433');
        bulbLight.intensity = 2.2 * flash;
      } else {
        const b = reading.ok ? reading.bulbBrightness : 0;
        filamentMat.emissive.set('#ffad3b');
        filamentMat.emissiveIntensity = b * 3.8;
        bulbGlassMat.emissive.set('#ffbf4d');
        bulbGlassMat.emissiveIntensity = b * 0.72;
        bulbHaloMat.color.set('#ffd27a');
        bulbHaloMat.opacity = b * 0.9;
        const haloScale = 1.6 + b * 2.3;
        bulbHalo.scale.set(haloScale, haloScale, 1);
        bulbLight.color.set('#ffbe55');
        bulbLight.intensity = b * 5.8;
      }
    } else {
      bulbLight.intensity = 0;
    }

    beadOffset = (beadOffset + dt * liveI * 0.24) % 1;
    beadMat.emissiveIntensity = liveI > 0.001 ? 0.65 + Math.min(1.6, liveI * 1.1) : 0.08;
    beadMat.color.set(liveI > 0.001 ? '#ffe27a' : '#6a7480');
    const beadScale = liveI > 0.001 ? 1.0 : 0.68;

    for (let i = 0; i < BEAD_COUNT; i += 1) {
      const u = (i / BEAD_COUNT + beadOffset) % 1;
      beadPath.getPointAt(u, tmpPt);
      dummy.position.copy(tmpPt);
      dummy.scale.setScalar(beadScale);
      dummy.updateMatrix();
      beadMesh.setMatrixAt(i, dummy.matrix);
    }
    beadMesh.instanceMatrix.needsUpdate = true;

    if (highlightRing.visible) {
      const s = 0.96 + 0.06 * Math.sin(pulsePhase);
      highlightRing.scale.set(s, s, 1);
      highlightMat.opacity = 0.55 + 0.25 * Math.sin(pulsePhase);
    }

    const isIdle = liveI < 0.001 && !camMoving && Math.abs(swDiff) < 0.01 && !highlightRing.visible && reading.reason !== 'bulb-overload';
    if (isIdle) {
      if (idleSince === 0) idleSince = now;
      if (now - idleSince > 1200 && now - lastRenderAt < 250) return;
    } else {
      idleSince = 0;
    }

    const t0 = performance.now();
    renderer.render(scene, camera);
    const renderMs = performance.now() - t0;
    if (renderMs > 45) minFrameGapMs = Math.max(minFrameGapMs, Math.min(260, renderMs * 2.4));
    lastRenderAt = now;
  }

  rafId = requestAnimationFrame(frame);

  return {
    setTheme,
    setView,
    zoom,
    setDemoHighlight,
    syncState,
    dispose() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      controls.dispose();
      pmrem?.dispose();
      renderer.dispose();
    },
  };
}
