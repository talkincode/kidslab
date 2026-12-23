// pressure-buoyancy-lab — Three.js 3D 压强与浮力实验台
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import {
  PROBE_MAX,
  TANK_DEPTH,
  blockSize,
  displacedVolume,
  hangState,
  liquidById,
  materialById,
  readings,
  submergedDepth,
} from './model.mjs';

// 1 场景单位 = 4 cm
const U = 0.25;
const cm = (v) => v * U;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

const TANK_R = cm(7.2);
const TANK_H = cm(TANK_DEPTH + 2.2);
const WATER_Y = cm(TANK_DEPTH); // 液面高度（场景 y，台面为 0）
const TANK_X = -0.55;

const LIQUID_LOOK = {
  water: { color: 0x4fb3e8, opacity: 0.55, roughness: 0.05, metalness: 0.0 },
  oil: { color: 0xe8b62c, opacity: 0.72, roughness: 0.08, metalness: 0.0 },
  brine: { color: 0x9fd8ea, opacity: 0.5, roughness: 0.05, metalness: 0.0 },
  mercury: { color: 0xc9ced6, opacity: 1.0, roughness: 0.08, metalness: 1.0 },
};
const MAT_LOOK = {
  wood: { color: 0xc8955a, roughness: 0.75, metalness: 0.0 },
  ice: { color: 0xd8f1ff, roughness: 0.08, metalness: 0.0, transparent: true, opacity: 0.78 },
  aluminum: { color: 0xd5d9de, roughness: 0.32, metalness: 0.95 },
  iron: { color: 0x5d6166, roughness: 0.55, metalness: 0.85 },
  gold: { color: 0xf2c14e, roughness: 0.22, metalness: 1.0 },
};

function canvasTexture(draw, w = 512, h = 512) {
  const cv = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = cv.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { tex, cv, ctx };
}

function steelTexture() {
  return canvasTexture((ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#c9ced4'); g.addColorStop(0.5, '#aeb5bd'); g.addColorStop(1, '#c3c8cf');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2200; i += 1) {
      const y = Math.random() * h;
      ctx.strokeStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(40,50,60,0.06)';
      const x = Math.random() * w;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 30 + Math.random() * 160, y); ctx.stroke();
    }
  }, 1024, 512).tex;
}

function woodTexture(base = '#b9824e') {
  return canvasTexture((ctx, w, h) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i += 1) {
      const y = (i / 60) * h;
      ctx.strokeStyle = 'rgba(80, 45, 18,' + (0.08 + (i % 5) * 0.04) + ')';
      ctx.lineWidth = 1 + (i % 3);
      ctx.beginPath(); ctx.moveTo(0, y);
      for (let x = 0; x <= w; x += 24) ctx.lineTo(x, y + Math.sin(x * 0.02 + i * 1.7) * 3);
      ctx.stroke();
    }
  }, 512, 512).tex;
}

export function createBuoyancyScene({ canvas, cssVar, onFirstInteract, onProbeDrag }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.05, 100);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.9;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6b7280, 0.6));
  const key = new THREE.DirectionalLight(0xfff6e8, 2.2);
  key.position.set(3.5, 8, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 7, bottom: -4, near: 1, far: 24 });
  key.shadow.bias = -0.0004;
  key.shadow.radius = 4;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xcfe4ff, 0.8);
  rim.position.set(-5, 3, -4);
  scene.add(rim);

  function applyTheme() {
    const a = cssVar('--scene-a'); const b = cssVar('--scene-b'); const c = cssVar('--scene-c');
    const cv = Object.assign(document.createElement('canvas'), { width: 16, height: 512 });
    const ctx = cv.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, a); g.addColorStop(0.55, b); g.addColorStop(1, c);
    ctx.fillStyle = g; ctx.fillRect(0, 0, 16, 512);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    if (scene.background?.isTexture) scene.background.dispose();
    scene.background = tex;
  }
  applyTheme();

  // ------------------------------------------------------------ bench
  const steel = steelTexture();
  steel.wrapS = steel.wrapT = THREE.RepeatWrapping;
  const bench = new THREE.Mesh(new RoundedBoxGeometry(11, 0.3, 6, 3, 0.05),
    new THREE.MeshStandardMaterial({ map: steel, metalness: 0.85, roughness: 0.38 }));
  bench.position.y = -0.15;
  bench.receiveShadow = true;
  scene.add(bench);

  const chrome = new THREE.MeshStandardMaterial({ color: 0xe3e7ec, metalness: 1, roughness: 0.18 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x2e3338, metalness: 0.7, roughness: 0.4 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xf2fbff, metalness: 0, roughness: 0.03, transmission: 0.0, transparent: true, opacity: 0.2,
    clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide, depthWrite: false,
  });

  // ------------------------------------------------------------ overflow tank
  const tank = new THREE.Group();
  tank.position.set(TANK_X, 0, 0);
  scene.add(tank);
  const tankWall = new THREE.Mesh(new THREE.CylinderGeometry(TANK_R, TANK_R, TANK_H, 72, 1, true), glassMat);
  tankWall.position.y = TANK_H / 2;
  tank.add(tankWall);
  const tankBottom = new THREE.Mesh(new THREE.CylinderGeometry(TANK_R, TANK_R, 0.06, 72),
    new THREE.MeshPhysicalMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.45, roughness: 0.05, clearcoat: 1 }));
  tankBottom.position.y = 0.03;
  tankBottom.receiveShadow = true;
  tank.add(tankBottom);
  const rimTop = new THREE.Mesh(new THREE.TorusGeometry(TANK_R, 0.025, 10, 72), glassMat.clone());
  rimTop.rotation.x = Math.PI / 2;
  rimTop.position.y = TANK_H;
  tank.add(rimTop);

  // 刻度线
  const gradTex = canvasTexture((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.strokeStyle = 'rgba(20,40,70,0.85)';
    ctx.font = 'bold 26px ui-rounded, sans-serif';
    ctx.textBaseline = 'middle';
    // 纹理 v：0 在底部。总高 TANK_H 对应 (TANK_DEPTH+2.2) cm
    const total = TANK_DEPTH + 2.2;
    for (let c = 0; c <= TANK_DEPTH; c += 1) {
      const y = h - (c / total) * h;
      const long = c % 5 === 0;
      ctx.lineWidth = long ? 4 : 2;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(long ? 70 : 40, y); ctx.stroke();
      if (long) {
        ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.strokeText(String(c), 78, y);
        ctx.fillStyle = '#12304f'; ctx.fillText(String(c), 78, y);
        ctx.strokeStyle = 'rgba(20,40,70,0.85)';
      }
    }
  }, 160, 1024).tex;
  const grad = new THREE.Mesh(new THREE.CylinderGeometry(TANK_R + 0.004, TANK_R + 0.004, TANK_H, 72, 1, true, -0.55, 0.5),
    new THREE.MeshBasicMaterial({ map: gradTex, transparent: true, depthWrite: false }));
  grad.position.y = TANK_H / 2;
  tank.add(grad);

  // 溢水嘴
  const spoutLen = 0.55;
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, spoutLen, 20, 1, true), glassMat);
  spout.rotation.z = Math.PI / 2 - 0.45;
  spout.position.set(TANK_R + 0.2, WATER_Y - 0.1, 0.55);
  tank.add(spout);

  // 液体
  const liquidMat = new THREE.MeshPhysicalMaterial({ color: 0x4fb3e8, transparent: true, opacity: 0.55, roughness: 0.05, clearcoat: 1, depthWrite: false });
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(TANK_R - 0.015, TANK_R - 0.015, WATER_Y, 72, 1, false), liquidMat);
  liquid.position.y = WATER_Y / 2;
  tank.add(liquid);
  const surfaceMat = new THREE.MeshPhysicalMaterial({ color: 0x7cc8f0, transparent: true, opacity: 0.7, roughness: 0.04, clearcoat: 1, depthWrite: false });
  const surfaceGeo = new THREE.CircleGeometry(TANK_R - 0.015, 72);
  const surface = new THREE.Mesh(surfaceGeo, surfaceMat);
  surface.rotation.x = -Math.PI / 2;
  surface.position.y = WATER_Y + 0.002;
  tank.add(surface);
  const surfaceBase = Float32Array.from(surfaceGeo.attributes.position.array);

  // 涟漪
  const ripples = [];
  for (let i = 0; i < 3; i += 1) {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    r.rotation.x = -Math.PI / 2;
    r.visible = false;
    tank.add(r);
    ripples.push({ mesh: r, t: 99 });
  }
  function splash(x = 0, z = 0) {
    const r = ripples.find((q) => q.t > 2) || ripples[0];
    r.t = 0;
    r.mesh.visible = true;
    r.mesh.position.set(x, WATER_Y + 0.006, z);
  }

  // ------------------------------------------------------------ beaker + scale
  const beakerX = TANK_X + TANK_R + 1.25;
  const scale = new THREE.Group();
  scale.position.set(beakerX, 0, 0.75);
  scene.add(scale);
  const scaleBody = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.34, 1.6, 3, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xe9edf1, metalness: 0.4, roughness: 0.35 }));
  scaleBody.position.y = 0.17;
  scaleBody.castShadow = true; scaleBody.receiveShadow = true;
  scale.add(scaleBody);
  const pan = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.05, 1.4, 2, 0.02), chrome);
  pan.position.y = 0.365;
  pan.receiveShadow = true;
  scale.add(pan);
  const lcd = canvasTexture(() => {}, 512, 200);
  const lcdMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.24), new THREE.MeshStandardMaterial({ map: lcd.tex, emissive: 0xffffff, emissiveMap: lcd.tex, emissiveIntensity: 0.35, roughness: 0.3 }));
  lcdMesh.position.set(0, 0.17, 0.806);
  scale.add(lcdMesh);
  let lastLcd = '';
  function writeLcd(text) {
    if (text === lastLcd) return;
    lastLcd = text;
    const ctx = lcd.ctx;
    ctx.fillStyle = '#0c2418'; ctx.fillRect(0, 0, 512, 200);
    ctx.fillStyle = '#7dffb0';
    ctx.font = 'bold 118px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText(text, 380, 104);
    ctx.font = 'bold 64px ui-rounded, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('N', 396, 118);
    lcd.tex.needsUpdate = true;
  }

  const beaker = new THREE.Group();
  beaker.position.set(beakerX, 0.39, 0.75);
  scene.add(beaker);
  const BEAKER_R = 0.55;
  const BEAKER_H = 1.25;
  const beakerWall = new THREE.Mesh(new THREE.CylinderGeometry(BEAKER_R, BEAKER_R * 0.94, BEAKER_H, 48, 1, true), glassMat);
  beakerWall.position.y = BEAKER_H / 2;
  beaker.add(beakerWall);
  const beakerBottom = new THREE.Mesh(new THREE.CylinderGeometry(BEAKER_R * 0.94, BEAKER_R * 0.94, 0.04, 48), glassMat);
  beakerBottom.position.y = 0.02;
  beaker.add(beakerBottom);
  const beakerLiquidMat = liquidMat.clone();
  const beakerLiquid = new THREE.Mesh(new THREE.CylinderGeometry(BEAKER_R - 0.02, BEAKER_R * 0.94 - 0.01, 1, 48), beakerLiquidMat);
  beaker.add(beakerLiquid);
  // 溢流下落的水柱
  const streamMat = new THREE.MeshPhysicalMaterial({ color: 0x7cc8f0, transparent: true, opacity: 0.0, roughness: 0.05 });
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 1, 12), streamMat);
  scene.add(stream);

  // ------------------------------------------------------------ stand + spring dynamometer
  const standX = TANK_X - TANK_R - 0.9;
  const stand = new THREE.Group();
  scene.add(stand);
  const standBase = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.16, 1.2, 2, 0.03), darkMetal);
  standBase.position.set(standX, 0.08, -0.6);
  standBase.castShadow = true;
  stand.add(standBase);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 7.2, 20), chrome);
  rod.position.set(standX, 3.7, -0.6);
  rod.castShadow = true;
  stand.add(rod);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, TANK_X - standX + 0.1, 16), chrome);
  arm.rotation.z = Math.PI / 2;
  arm.position.set((standX + TANK_X) / 2, 6.75, -0.6);
  stand.add(arm);
  const armBend = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.65, 16), chrome);
  armBend.rotation.x = Math.PI / 2;
  armBend.position.set(TANK_X, 6.75, -0.3);
  stand.add(armBend);
  const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), darkMetal);
  clamp.position.set(standX, 6.75, -0.6);
  stand.add(clamp);

  // 弹簧测力计：外壳随支架升降
  const dyn = new THREE.Group();
  dyn.scale.setScalar(1.55);
  scene.add(dyn);
  const DYN_H = 1.9;
  const dynBody = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, DYN_H, 32, 1, true),
    new THREE.MeshPhysicalMaterial({ color: 0xf4f8fc, transparent: true, opacity: 0.5, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }));
  dynBody.position.y = -DYN_H / 2;
  dyn.add(dynBody);
  const dynTop = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.1, 32), chrome);
  dynTop.position.y = -0.02;
  dyn.add(dynTop);
  const dynBot = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.08, 32), chrome);
  dynBot.position.y = -DYN_H;
  dyn.add(dynBot);
  const dynRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 10, 28), chrome);
  dynRing.position.y = 0.12;
  dyn.add(dynRing);
  const dynScaleTex = canvasTexture((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1b2633'; ctx.fillStyle = '#1b2633';
    ctx.font = 'bold 30px ui-rounded, sans-serif';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= 20; i += 1) {
      const y = 40 + (i / 20) * (h - 80);
      const long = i % 5 === 0;
      ctx.lineWidth = long ? 4 : 2;
      ctx.beginPath(); ctx.moveTo(w * 0.55, y); ctx.lineTo(long ? w * 0.92 : w * 0.78, y); ctx.stroke();
      if (long) ctx.fillText(String(i / 5), 6, y);
    }
    ctx.font = 'bold 26px ui-rounded, sans-serif';
    ctx.fillText('N', 6, 18);
  }, 128, 512).tex;
  const dynScale = new THREE.Mesh(new THREE.PlaneGeometry(0.2, DYN_H - 0.2), new THREE.MeshBasicMaterial({ map: dynScaleTex, transparent: true }));
  dynScale.position.set(0.0, -DYN_H / 2, 0.205);
  dyn.add(dynScale);

  // 弹簧（可伸缩）
  const springMat = new THREE.MeshStandardMaterial({ color: 0xb9c0c8, metalness: 1, roughness: 0.25 });
  let springMesh = null;
  function buildSpring(length) {
    if (springMesh) { dyn.remove(springMesh); springMesh.geometry.dispose(); }
    const pts = [];
    const turns = 16;
    const n = turns * 16;
    for (let i = 0; i <= n; i += 1) {
      const t = i / n;
      const a = t * turns * Math.PI * 2;
      pts.push(V(Math.cos(a) * 0.09, -0.12 - t * length, Math.sin(a) * 0.09 - 0.02));
    }
    springMesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, 0.016, 6), springMat);
    dyn.add(springMesh);
  }
  buildSpring(0.8);
  const rodInner = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 8), chrome);
  dyn.add(rodInner);
  const pointer = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.025, 0.02), new THREE.MeshStandardMaterial({ color: 0xd62828 }));
  dyn.add(pointer);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 8, 24, Math.PI * 1.4), chrome);
  dyn.add(hook);
  // 正面读数牌
  const readTex = canvasTexture(() => {}, 384, 160);
  const readPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.36), new THREE.MeshBasicMaterial({ map: readTex.tex, transparent: true }));
  dyn.add(readPlate);
  let lastRead = '';
  function writeReading(text) {
    if (text === lastRead) return;
    lastRead = text;
    const ctx = readTex.ctx;
    ctx.clearRect(0, 0, 384, 160);
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.roundRect(4, 4, 376, 152, 26); ctx.fill();
    ctx.lineWidth = 8; ctx.strokeStyle = '#1d2a3a'; ctx.stroke();
    ctx.fillStyle = '#12203a';
    ctx.font = 'bold 92px ui-rounded, "PingFang SC", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, 192, 84);
    readTex.tex.needsUpdate = true;
  }
  const string = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 6), new THREE.MeshStandardMaterial({ color: 0xf5f0dc, roughness: 0.9 }));
  scene.add(string);

  // ------------------------------------------------------------ block
  let block = null;
  let blockKey = '';
  const blockMats = {};
  function blockMaterial(id) {
    if (!blockMats[id]) {
      const look = MAT_LOOK[id];
      const map = id === 'wood' ? woodTexture() : null;
      blockMats[id] = new THREE.MeshPhysicalMaterial({
        color: look.color, roughness: look.roughness, metalness: look.metalness, map,
        transparent: Boolean(look.transparent), opacity: look.opacity ?? 1, clearcoat: id === 'wood' ? 0.1 : id === 'ice' ? 1.0 : 0.6,
      });
    }
    return blockMats[id];
  }
  function buildBlock(state) {
    const k = state.material + '/' + state.volume.toFixed(1);
    if (k === blockKey) return;
    blockKey = k;
    if (block) { scene.remove(block); block.geometry.dispose(); }
    const { side, height } = blockSize(state.volume);
    block = new THREE.Mesh(new RoundedBoxGeometry(cm(side), cm(height), cm(side), 3, Math.min(0.03, cm(side) * 0.08)), blockMaterial(state.material));
    block.castShadow = true;
    scene.add(block);
  }

  // ------------------------------------------------------------ pressure probe
  const probe = new THREE.Group();
  tank.add(probe);
  const probeRod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 12), chrome);
  probe.add(probeRod);
  const probeHead = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), new THREE.MeshStandardMaterial({ color: 0xff7043, metalness: 0.3, roughness: 0.35, emissive: 0xff7043, emissiveIntensity: 0.25 }));
  probe.add(probeHead);
  const probeRing = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.012, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
  probeRing.rotation.x = Math.PI / 2;
  probe.add(probeRing);
  const probeHit = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ visible: false }));
  probe.add(probeHit);
  const PROBE_X = TANK_R * 0.62;
  const PROBE_Z = -TANK_R * 0.35;
  const probeLabel = canvasTexture(() => {}, 256, 128);
  const probeSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: probeLabel.tex, depthTest: false, transparent: true }));
  probeSprite.scale.set(0.9, 0.45, 1);
  tank.add(probeSprite);
  let lastProbeText = '';
  function writeProbe(text) {
    if (text === lastProbeText) return;
    lastProbeText = text;
    const ctx = probeLabel.ctx;
    ctx.clearRect(0, 0, 256, 128);
    ctx.fillStyle = 'rgba(20, 30, 48, 0.82)';
    ctx.beginPath(); ctx.roundRect(2, 2, 252, 124, 24); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 64px ui-rounded, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 68);
    probeLabel.tex.needsUpdate = true;
  }

  // ------------------------------------------------------------ controls
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 4;
  controls.maxDistance = 28;
  controls.maxPolarAngle = Math.PI * 0.49;

  let viewW = 0; let viewH = 0;
  function frameCamera() {
    const portrait = viewH > viewW * 1.05;
    if (portrait) camera.position.set(1.6, 7.2, 19.5);
    else camera.position.set(3.2, 6.2, 14.6);
    controls.target.set(portrait ? -0.1 : -0.1, 3.3, 0.2);
    camera.fov = portrait ? 50 : 36;
    camera.updateProjectionMatrix();
    controls.update();
  }
  function resize() {
    const w = innerWidth; const h = innerHeight;
    if (w === viewW && h === viewH) return;
    viewW = w; viewH = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    frameCamera();
  }
  resize();
  addEventListener('resize', resize);

  const raycaster = new THREE.Raycaster();
  const ptr = new THREE.Vector2();
  let probeDrag = false;
  function setPointer(e) {
    const rect = canvas.getBoundingClientRect();
    ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ptr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ptr, camera);
  }
  canvas.addEventListener('pointerdown', (e) => {
    onFirstInteract?.();
    setPointer(e);
    if (!raycaster.intersectObject(probeHit, false).length) return;
    probeDrag = true;
    controls.enabled = false;
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!probeDrag) return;
    setPointer(e);
    // 与探头所在的竖直平面求交
    const plane = new THREE.Plane(V(0, 0, 1), -(TANK_X * 0 + probe.getWorldPosition(V()).z));
    const p = V();
    if (!raycaster.ray.intersectPlane(plane, p)) return;
    const depth = (WATER_Y - p.y) / U;
    onProbeDrag?.(Math.max(0, Math.min(PROBE_MAX, depth)));
  });
  function endProbe(e) {
    if (!probeDrag) return;
    probeDrag = false;
    controls.enabled = true;
    try { canvas.releasePointerCapture?.(e.pointerId); } catch { /* ignore */ }
  }
  canvas.addEventListener('pointerup', endProbe);
  canvas.addEventListener('pointercancel', endProbe);

  // ------------------------------------------------------------ update
  const clock = new THREE.Clock();
  let frames = 0;
  let latest = null;
  let lastLiquid = '';
  let overflowShown = 0;
  let prevDisplaced = 0;
  let prevBottomY = null;
  let stringSlack = false;

  function setLiquidLook(id) {
    if (id === lastLiquid) return;
    lastLiquid = id;
    const look = LIQUID_LOOK[id];
    for (const m of [liquidMat, surfaceMat, beakerLiquidMat, streamMat]) {
      m.color.set(look.color);
      m.metalness = look.metalness;
      m.roughness = look.roughness;
    }
    liquidMat.opacity = look.opacity;
    surfaceMat.opacity = Math.min(1, look.opacity + 0.15);
    beakerLiquidMat.opacity = look.opacity;
  }

  function update(state, dt, lang = 'zh') {
    latest = state;
    const time = clock.getElapsedTime();
    buildBlock(state);
    setLiquidLook(state.liquid);
    const { side, height } = blockSize(state.volume);
    const hs = cm(height);

    // 物块位置：bottomY = 底面高度
    let bottomY;
    let hanging = state.mode === 'hang';
    if (hanging) {
      const eff = hangState(state).immersion;
      bottomY = WATER_Y - cm(eff);
    } else {
      bottomY = WATER_Y - cm(state.depth);
    }
    block.position.set(TANK_X, bottomY + hs / 2, 0);

    // 液面微波
    const pos = surfaceGeo.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      const x = surfaceBase[i * 3]; const y = surfaceBase[i * 3 + 1];
      const w = Math.sin(x * 9 + time * 2.2) * 0.006 + Math.cos(y * 7 - time * 1.7) * 0.005;
      pos.setZ(i, w);
    }
    pos.needsUpdate = true;

    // 弹簧测力计与支架
    const r = readings(state);
    const stretchMax = 0.75;
    const fullScale = 4; // N，刻度 0–4 N 显示映射（超过时按比例压缩显示，读数牌显示真实值）
    const springN = hanging ? r.spring : 0;
    const stretch = hanging ? 0.55 + Math.min(1.3, springN / fullScale) * stretchMax : 0.55;
    const topY = 6.55;
    dyn.visible = hanging;
    string.visible = hanging;
    if (hanging) {
      dyn.position.set(TANK_X, topY, 0);
      buildSpringIfNeeded(stretch);
      const springEnd = -0.12 - stretch;
      rodInner.scale.y = Math.max(0.05, -DYN_H + 0.08 - springEnd + 0.0);
      rodInner.position.y = springEnd - rodInner.scale.y / 2;
      pointer.position.set(0, springEnd, 0.19);
      hook.position.set(0, -DYN_H - 0.1, 0);
      // 挂钩到物块顶部的细线
      const hookY = topY - DYN_H - 0.17;
      const blockTop = bottomY + hs;
      const len = Math.max(0.001, hookY - blockTop);
      string.scale.y = len;
      string.position.set(TANK_X, blockTop + len / 2, 0);
      stringSlack = r.spring <= 1e-9 && materialById(state.material).density < liquidById(state.liquid).density && state.immersion > hangState(state).immersion + 1e-6;
      string.material.color.set(stringSlack ? 0xd8d0b0 : 0xf5f0dc);
      readPlate.position.set(0.72, -DYN_H / 2, 0.1);
      writeReading(r.spring.toFixed(2) + ' N');
    }
    // 自由模式：物块上方不挂线

    // 排开液体 → 烧杯
    const target = displacedVolume(state.mode === 'hang' ? hangState(state) : state);
    overflowShown += (target - overflowShown) * Math.min(1, dt * 6);
    const flowing = Math.abs(target - overflowShown) > 0.3;
    // 烧杯容量映射：最多 200 cm³ → 高度
    const fill = Math.min(1, overflowShown / 220);
    const lh = Math.max(0.0001, fill * (BEAKER_H - 0.15));
    beakerLiquid.scale.y = lh;
    beakerLiquid.position.y = 0.04 + lh / 2;
    beakerLiquid.visible = overflowShown > 0.5;
    writeLcd(r.overflow.toFixed(2));
    // 水柱
    const spoutEnd = V(tank.position.x + TANK_R + 0.42, WATER_Y - 0.22, 0.55);
    const beakerTopY = beaker.position.y + BEAKER_H;
    stream.visible = flowing && target > prevDisplaced - 1e9;
    streamMat.opacity = flowing ? 0.7 : 0;
    stream.scale.y = Math.max(0.01, spoutEnd.y - beakerTopY + 0.2);
    stream.position.set(beakerX, (spoutEnd.y + beakerTopY - 0.2) / 2, 0.75);
    prevDisplaced = target;

    // 探头
    const py = WATER_Y - cm(state.probe);
    probe.position.set(PROBE_X, py, PROBE_Z);
    probeRod.scale.y = Math.max(0.01, TANK_H + 0.9 - py);
    probeRod.position.y = probeRod.scale.y / 2;
    probeSprite.position.set(PROBE_X + 0.62, py + 0.02, PROBE_Z + 0.1);
    writeProbe(r.pressure >= 1000 ? (r.pressure / 1000).toFixed(2) + ' kPa' : r.pressure.toFixed(0) + ' Pa');

    // 入水涟漪
    if (prevBottomY !== null && prevBottomY > WATER_Y && bottomY <= WATER_Y) splash(0, 0);
    prevBottomY = bottomY;
    for (const rp of ripples) {
      if (!rp.mesh.visible) continue;
      rp.t += dt;
      const k = rp.t / 1.6;
      if (k >= 1) { rp.mesh.visible = false; continue; }
      const s = 0.15 + k * TANK_R * 0.9;
      rp.mesh.scale.set(s, s, 1);
      rp.mesh.material.opacity = 0.6 * (1 - k);
    }
    frames += 1;
  }

  let springLen = -1;
  function buildSpringIfNeeded(len) {
    if (Math.abs(len - springLen) < 0.004) return;
    springLen = len;
    buildSpring(len);
  }

  function render() {
    controls.update();
    renderer.render(scene, camera);
  }

  return {
    update,
    render,
    applyTheme,
    splash,
    stats() {
      return { frames, mode: latest?.mode, size: [renderer.domElement.width, renderer.domElement.height], probeDrag };
    },
    probeScreen() {
      const p = probe.getWorldPosition(V()).project(camera);
      return { x: (p.x + 1) / 2 * viewW, y: (1 - p.y) / 2 * viewH };
    },
  };
}
