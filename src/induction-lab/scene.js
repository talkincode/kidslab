// induction-lab — Three.js 3D 电磁感应实验台
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import {
  COIL_LENGTH,
  GEN_X,
  MAGNET_HALF_W,
  MAGNET_LENGTH,
  METER_FULL_SCALE,
  X_MAX,
  X_MIN,
  areaById,
  bulbBrightness,
  currentDirection,
  meterDeflection,
  poles,
} from './model.mjs';

const S = 10; // 1 m = 10 场景单位
const AXIS_Y = 1.25;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

function canvasTexture(draw, w = 512, h = 512) {
  const cv = Object.assign(document.createElement('canvas'), { width: w, height: h });
  draw(cv.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { tex, cv };
}

function woodTexture() {
  return canvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i += 1) {
      const y = (i / 90) * h + Math.sin(i) * 3;
      ctx.strokeStyle = 'rgba(50, 26, 12,' + (0.08 + (i % 4) * 0.05) + ')';
      ctx.lineWidth = 1 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) ctx.lineTo(x, y + Math.sin(x * 0.012 + i) * 4);
      ctx.stroke();
    }
  }, 1024, 512).tex;
}

function brushedTexture(base, dark) {
  return canvasTexture((ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i += 1) {
      const y = Math.random() * h;
      ctx.strokeStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.07)' : dark;
      ctx.lineWidth = 0.6 + Math.random();
      const x = Math.random() * w;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 20 + Math.random() * 120, y); ctx.stroke();
    }
  }, 512, 512).tex;
}

function enamelTexture() {
  return canvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#c26a2e';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      const g = ctx.createLinearGradient(0, y, 0, y + 16);
      g.addColorStop(0, '#6e3413');
      g.addColorStop(0.35, '#e8914d');
      g.addColorStop(0.6, '#f6b97a');
      g.addColorStop(1, '#7a3a14');
      ctx.fillStyle = g;
      ctx.fillRect(0, y, w, 16);
    }
  }, 256, 256).tex;
}

function glowSprite() {
  return canvasTexture((ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255, 236, 170, 1)');
    g.addColorStop(0.25, 'rgba(255, 190, 80, 0.55)');
    g.addColorStop(1, 'rgba(255, 150, 40, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, 128, 128).tex;
}

function makeHelix(radius, length, turns, phase = 0) {
  const pts = [];
  const n = Math.max(48, Math.round(turns * 14));
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    const a = phase + t * turns * Math.PI * 2;
    pts.push(V(-length / 2 + t * length, Math.cos(a) * radius, Math.sin(a) * radius));
  }
  return new THREE.CatmullRomCurve3(pts);
}

export function createInductionScene({ canvas, cssVar, onMagnetDrag, onDragEnd, onFirstInteract }) {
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
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 120);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.85;

  scene.add(new THREE.HemisphereLight(0xffffff, 0x5a4a3a, 0.55));
  const key = new THREE.DirectionalLight(0xfff4e0, 2.4);
  key.position.set(4, 8, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -6; key.shadow.camera.right = 6;
  key.shadow.camera.top = 6; key.shadow.camera.bottom = -6;
  key.shadow.camera.near = 1; key.shadow.camera.far = 24;
  key.shadow.bias = -0.0004;
  key.shadow.radius = 5;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xbcd4ff, 0.7);
  rim.position.set(-5, 4, -4);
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

  // ------------------------------------------------------------- bench
  const wood = woodTexture();
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
  const bench = new THREE.Mesh(
    new RoundedBoxGeometry(11, 0.32, 6.2, 3, 0.06),
    new THREE.MeshStandardMaterial({ map: wood, roughness: 0.62, metalness: 0.02 }),
  );
  bench.position.y = -0.16;
  bench.receiveShadow = true;
  bench.castShadow = true;
  scene.add(bench);

  const brass = new THREE.MeshStandardMaterial({ color: 0xd4a540, metalness: 1, roughness: 0.26 });
  const brassDark = new THREE.MeshStandardMaterial({ color: 0x9c7426, metalness: 1, roughness: 0.38 });
  const bakelite = new THREE.MeshPhysicalMaterial({ color: 0x1d1a1c, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  const bobbinMat = new THREE.MeshPhysicalMaterial({ color: 0xf1e6cf, roughness: 0.45, clearcoat: 0.3, side: THREE.DoubleSide });

  // ------------------------------------------------------------- solenoid
  const coil = new THREE.Group();
  coil.position.set(0, AXIS_Y, 0);
  scene.add(coil);

  const coilBase = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.22, 1.35, 3, 0.05), bakelite);
  coilBase.position.set(0, -AXIS_Y + 0.11, 0.05);
  coilBase.castShadow = true; coilBase.receiveShadow = true;
  coil.add(coilBase);
  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, AXIS_Y - 0.55, 0.5), bakelite);
    post.position.set(sx * 0.42, -AXIS_Y / 2 - 0.1, 0);
    post.castShadow = true;
    coil.add(post);
  }

  const enamel = enamelTexture();
  const windingGroup = new THREE.Group();
  coil.add(windingGroup);
  const bobbinGroup = new THREE.Group();
  coil.add(bobbinGroup);

  let builtKey = '';
  let coilRadius = 0.32;
  function buildCoil(state) {
    const r = areaById(state.area).radius * S;
    const k = state.turns + '/' + state.area;
    if (k === builtKey) return;
    builtKey = k;
    coilRadius = r;
    for (const g of [windingGroup, bobbinGroup]) {
      while (g.children.length) {
        const c = g.children.pop();
        c.geometry?.dispose();
      }
    }
    const len = COIL_LENGTH * S;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r * 0.8, len + 0.16, 48, 1, true), bobbinMat);
    tube.rotation.z = Math.PI / 2;
    bobbinGroup.add(tube);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.76, r * 0.76, len + 0.16, 48, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xd9c9a8, roughness: 0.7, side: THREE.BackSide }));
    inner.rotation.z = Math.PI / 2;
    bobbinGroup.add(inner);
    for (const sx of [-1, 1]) {
      const flange = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.22, r * 1.22, 0.07, 64), bobbinMat);
      flange.rotation.z = Math.PI / 2;
      flange.position.x = sx * (len / 2 + 0.06);
      flange.castShadow = true;
      bobbinGroup.add(flange);
    }
    // 可见匝数随 N 变化（100 → 16，200 → 26，400 → 38 圈 + 双层），疏密肉眼可辨且软件 WebGL 流畅
    const visualTurns = state.turns >= 400 ? 38 : state.turns >= 200 ? 26 : 16;
    const wireR = Math.min(0.044, (len / visualTurns) * 0.44);
    const layers = state.turns >= 400 ? 2 : 1;
    for (let L = 0; L < layers; L += 1) {
      const rr = r * 0.84 + wireR + L * wireR * 1.65;
      const curve = makeHelix(rr, len - wireR * 2, visualTurns, L * Math.PI);
      const geo = new THREE.TubeGeometry(curve, visualTurns * 14, wireR, 7, false);
      const mat = new THREE.MeshStandardMaterial({
        map: enamel, color: L % 2 ? 0xe8a066 : 0xffffff, metalness: 0.85, roughness: 0.25,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = L === layers - 1;
      windingGroup.add(mesh);
    }
    for (const sx of [-1, 1]) {
      const lead = new THREE.CatmullRomCurve3([
        V(sx * (len / 2 - 0.02), -(r + 0.04), r * 0.2),
        V(sx * (len / 2 + 0.18), -r - 0.25, 0.4),
        V(sx * 0.8, -AXIS_Y + 0.3, 0.55),
      ]);
      const m = new THREE.Mesh(new THREE.TubeGeometry(lead, 30, 0.022, 8), new THREE.MeshStandardMaterial({ color: 0xc86a30, metalness: 0.85, roughness: 0.3 }));
      m.castShadow = true;
      windingGroup.add(m);
      // 黄铜接线柱
      const g = new THREE.Group();
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.26, 20), brass);
      stem.position.y = 0.13;
      const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 6), brassDark);
      nut.position.y = 0.2;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.065, 20, 14), brass);
      cap.position.y = 0.3;
      g.add(stem, nut, cap);
      g.position.set(sx * 0.8, -AXIS_Y + 0.22, 0.55);
      g.traverse((o) => { o.castShadow = true; });
      bobbinGroup.add(g);
    }
    buildCircuit();
  }

  // ------------------------------------------------------------- bar magnet
  const magnet = new THREE.Group();
  scene.add(magnet);
  const magLen = MAGNET_LENGTH * S;
  const magW = MAGNET_HALF_W * 2 * S;
  const redTex = brushedTexture('#c8282e', 'rgba(80,0,0,0.08)');
  const blueTex = brushedTexture('#1f4fb8', 'rgba(0,0,60,0.1)');
  const halves = {};
  function poleLabel(text) {
    return canvasTexture((ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 190px ui-rounded, "PingFang SC", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 10;
      ctx.fillText(text, w / 2, h / 2 + 8);
    }, 256, 256).tex;
  }
  const labelN = poleLabel('N');
  const labelS = poleLabel('S');
  for (const side of [-1, 1]) {
    const geo = new RoundedBoxGeometry(magLen / 2 + 0.005, magW, magW, 4, 0.025);
    const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ roughness: 0.34, metalness: 0.55, clearcoat: 0.45, clearcoatRoughness: 0.2 }));
    m.position.x = side * magLen / 4;
    m.castShadow = true;
    m.userData.labels = [];
    magnet.add(m);
    halves[side] = m;
    const front = new THREE.Mesh(new THREE.PlaneGeometry(magW * 0.8, magW * 0.8), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
    front.position.set(side * magLen / 4, 0, magW / 2 + 0.004);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(magW * 0.8, magW * 0.8), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
    top.position.set(side * magLen / 4, magW / 2 + 0.004, 0);
    top.rotation.x = -Math.PI / 2;
    magnet.add(front, top);
    m.userData.labels.push(front, top);
  }
  const magHit = new THREE.Mesh(new THREE.BoxGeometry(magLen + 0.3, magW + 0.5, magW + 0.5), new THREE.MeshBasicMaterial({ visible: false }));
  magnet.add(magHit);
  const magRing = new THREE.Mesh(new THREE.TorusGeometry(magW * 0.95, 0.018, 8, 48), new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0 }));
  magRing.rotation.y = Math.PI / 2;
  magnet.add(magRing);

  // 滑轨与支架
  const rail = new THREE.Mesh(new RoundedBoxGeometry(7.2, 0.08, 0.5, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0xb8bec8, metalness: 0.9, roughness: 0.35 }));
  rail.position.set(0.2, 0.04, 0);
  rail.receiveShadow = true;
  scene.add(rail);
  const carriageH = AXIS_Y - magW / 2 - 0.08;
  const carriage = new THREE.Mesh(new RoundedBoxGeometry(0.42, carriageH, 0.3, 2, 0.03), bakelite);
  carriage.castShadow = true;
  scene.add(carriage);
  const carriageTop = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.36), brass);
  scene.add(carriageTop);
  // 发电机转轴支架（仅发电机模式显示）
  const genStand = new THREE.Group();
  const genPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, AXIS_Y, 16), new THREE.MeshStandardMaterial({ color: 0xb8bec8, metalness: 0.9, roughness: 0.3 }));
  genPost.position.set(GEN_X * S, AXIS_Y / 2 - 0.1, -0.42);
  const genAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 16), brass);
  genAxle.rotation.x = Math.PI / 2;
  genAxle.position.set(GEN_X * S, AXIS_Y, -0.2);
  genStand.add(genPost, genAxle);
  genStand.visible = false;
  scene.add(genStand);

  let lastPol = 0;
  function paintMagnet(state) {
    if (state.polarity === lastPol) return;
    lastPol = state.polarity;
    const leftIsN = state.polarity === 1;
    for (const side of [-1, 1]) {
      const isN = side === -1 ? leftIsN : !leftIsN;
      halves[side].material.map = isN ? redTex : blueTex;
      halves[side].material.color.set(isN ? 0xd8353a : 0x2456c4);
      halves[side].material.needsUpdate = true;
      for (const lab of halves[side].userData.labels) { lab.material.map = isN ? labelN : labelS; lab.material.needsUpdate = true; }
    }
  }

  // ------------------------------------------------------------- field lines
  const fieldGroup = new THREE.Group();
  scene.add(fieldGroup);
  const fieldMat = new THREE.LineBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.8 });
  let fieldLines = [];
  const dipoleGroup = new THREE.Group();
  fieldGroup.add(dipoleGroup);
  const arrows = new THREE.InstancedMesh(new THREE.ConeGeometry(0.035, 0.11, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a }), 80);
  arrows.frustumCulled = false;
  dipoleGroup.add(arrows);
  const fluxTubeMat = new THREE.MeshBasicMaterial({ color: 0x6fd6ff, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  const fluxTube = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40, 1, true), fluxTubeMat);
  fluxTube.rotation.z = Math.PI / 2;
  fieldGroup.add(fluxTube);

  function fieldAt(ps, p, out) {
    out.set(0, 0, 0);
    for (const q of ps) {
      const dx = p.x - q.x; const dy = p.y - q.y; const dz = p.z - q.z;
      const r2 = dx * dx + dy * dy + dz * dz;
      const r = Math.sqrt(r2);
      if (r < 1e-4) continue;
      const kk = q.q / (r2 * r);
      out.x += kk * dx; out.y += kk * dy; out.z += kk * dz;
    }
    return out;
  }

  let fieldBuilt = false;
  function buildFieldLinesOnce() {
    if (fieldBuilt) return;
    fieldBuilt = true;
    const baseState = { mode: 'manual', x: 0, angle: 0, polarity: 1 };
    const ps = poles(baseState).map((p) => ({ x: p.x, y: p.y, z: 0, q: p.q }));
    const N = ps[0];
    const ax = ps[0].x - ps[1].x; const ay = ps[0].y - ps[1].y;
    const al = Math.hypot(ax, ay) || 1;
    const ux = ax / al; const uy = ay / al;
    const seeds = [];
    for (let i = 0; i < 6; i += 1) {
      const theta = 0.3 + (i / 5) * 1.7;
      for (let j = 0; j < 4; j += 1) {
        const phi = (j / 4) * Math.PI * 2 + 0.3;
        const lx = Math.cos(theta); const pr = Math.sin(theta);
        const ly = pr * Math.cos(phi); const lz = pr * Math.sin(phi);
        const wx = ux * lx - uy * ly; const wy = uy * lx + ux * ly;
        seeds.push(V(N.x + wx * 0.011, N.y + wy * 0.011, lz * 0.011));
      }
    }
    const tmp = V();
    const dummy = new THREE.Object3D();
    let arrowCount = 0;
    for (const seed of seeds) {
      const pts = [seed.clone()];
      const p = seed.clone();
      const stepLen = 0.005;
      for (let s = 0; s < 360; s += 1) {
        fieldAt(ps, p, tmp);
        const L = tmp.length();
        if (L < 1e-9) break;
        p.addScaledVector(tmp, stepLen / L);
        pts.push(p.clone());
        if (Math.hypot(p.x - ps[1].x, p.y - ps[1].y, p.z) < 0.011) break;
        if (Math.abs(p.x) > 0.36 || Math.abs(p.y) > 0.2 || Math.abs(p.z) > 0.2) break;
      }
      if (pts.length < 6) continue;
      const vpts = pts.map((q) => V(q.x * S, q.y * S, q.z * S));
      const curve = new THREE.CatmullRomCurve3(vpts);
      const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(Math.min(120, vpts.length)));
      const line = new THREE.Line(geo, fieldMat);
      dipoleGroup.add(line);
      fieldLines.push(line);
      if (arrowCount < 80 && vpts.length > 10) {
        const pos = curve.getPoint(0.5);
        const tan = curve.getTangent(0.5);
        dummy.position.copy(pos);
        dummy.quaternion.setFromUnitVectors(V(0, 1, 0), tan);
        dummy.updateMatrix();
        arrows.setMatrixAt(arrowCount, dummy.matrix);
        arrowCount += 1;
      }
    }
    arrows.count = arrowCount;
    arrows.instanceMatrix.needsUpdate = true;
  }
  function buildFieldLines(state) {
    buildFieldLinesOnce();
    const gen = state.mode === 'generator';
    dipoleGroup.position.set((gen ? GEN_X : state.x) * S, AXIS_Y, 0);
    dipoleGroup.rotation.set(0, 0, (gen ? state.angle : 0) + (state.polarity === -1 ? Math.PI : 0));
    const flux = Math.abs(state.fluxLinkage / state.turns);
    const rr = coilRadius * 0.72 * Math.min(1, 0.25 + Math.sqrt(flux / 2.3e-4) * 0.75);
    fluxTube.scale.set(rr, COIL_LENGTH * S * 1.35, rr);
    fluxTube.position.set(0, AXIS_Y, 0);
    fluxTubeMat.color.set(state.fluxLinkage >= 0 ? 0x6fd6ff : 0xff8fc7);
    fluxTubeMat.opacity = 0.05 + 0.2 * Math.min(1, flux / 2.2e-4);
  }

  // ------------------------------------------------------------- circuit, galvanometer, bulb
  const circuitGroup = new THREE.Group();
  scene.add(circuitGroup);
  const wireMat = new THREE.MeshStandardMaterial({ color: 0xb3262c, roughness: 0.45, metalness: 0.1 });
  let circuitCurve = null;
  const PARTICLE_COUNT = 80;
  const particles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.04, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff1a6 }), PARTICLE_COUNT);
  particles.frustumCulled = false;
  scene.add(particles);
  const glowTex = glowSprite();

  // galvanometer
  const galvo = new THREE.Group();
  galvo.position.set(-1.6, 0, 1.9);
  scene.add(galvo);
  const galvoBody = new THREE.Mesh(new RoundedBoxGeometry(1.7, 1.55, 0.5, 4, 0.1), bakelite);
  galvoBody.position.y = 0.8;
  galvoBody.castShadow = true; galvoBody.receiveShadow = true;
  galvo.add(galvoBody);
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 16, 64), brass);
  bezel.position.set(0, 0.86, 0.26);
  galvo.add(bezel);
  const dialTex = canvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#f7f1df';
    ctx.fillRect(0, 0, w, h);
    const cx = w / 2; const cy = h * 0.92;
    ctx.strokeStyle = '#2a2420';
    ctx.fillStyle = '#2a2420';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, h * 0.72, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke();
    for (let i = -10; i <= 10; i += 1) {
      const a = -Math.PI / 2 + (i / 10) * (Math.PI / 3.3);
      const long = i % 5 === 0;
      const r1 = h * 0.72; const r2 = h * (long ? 0.62 : 0.66);
      ctx.lineWidth = long ? 5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
      ctx.stroke();
      if (long) {
        ctx.font = 'bold 40px ui-rounded, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(Math.abs(i) * 1.2), cx + Math.cos(a) * h * 0.54, cy + Math.sin(a) * h * 0.54);
      }
    }
    ctx.font = 'bold 44px ui-rounded, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('mA', cx, h * 0.62);
    ctx.fillStyle = '#b3262c';
    ctx.fillText('−', w * 0.2, h * 0.3);
    ctx.fillStyle = '#1d1d22';
    ctx.fillText('+', w * 0.8, h * 0.3);
    ctx.fillStyle = '#5a5046';
    ctx.font = 'bold 34px ui-rounded, sans-serif';
    ctx.fillText('G', cx, h * 0.12);
  }, 512, 512).tex;
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.61, 64), new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.8 }));
  dial.position.set(0, 0.86, 0.255);
  galvo.add(dial);
  const needlePivot = new THREE.Group();
  needlePivot.position.set(0, 0.86 - 0.61 * 0.78, 0.27);
  galvo.add(needlePivot);
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.62, 0.01), new THREE.MeshStandardMaterial({ color: 0xc21d24, roughness: 0.4 }));
  needle.position.y = 0.29;
  needlePivot.add(needle);
  const pivotCap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 20), brassDark);
  pivotCap.rotation.x = Math.PI / 2;
  needlePivot.add(pivotCap);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.61, 64), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.14, roughness: 0.02, clearcoat: 1 }));
  glass.position.set(0, 0.86, 0.3);
  galvo.add(glass);
  const glassShine = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.58, 32, 1, Math.PI * 0.55, Math.PI * 0.35), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.14, depthWrite: false }));
  glassShine.position.set(0, 0.86, 0.305);
  galvo.add(glassShine);
  for (const sx of [-1, 1]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 16), sx < 0 ? new THREE.MeshStandardMaterial({ color: 0x222226, metalness: 0.6, roughness: 0.3 }) : brass);
    t.position.set(sx * 0.55, 1.62, 0);
    galvo.add(t);
  }
  let needleAngle = 0;
  let needleVel = 0;

  // bulb
  const bulb = new THREE.Group();
  bulb.position.set(1.6, 0, 1.9);
  scene.add(bulb);
  const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.42, 32), new THREE.MeshStandardMaterial({ color: 0x2b2724, roughness: 0.5 }));
  socket.position.y = 0.21;
  socket.castShadow = true;
  bulb.add(socket);
  const socketRing = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.3, 32), brassDark);
  socketRing.position.y = 0.52;
  bulb.add(socketRing);
  const glassBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 40, 28),
    new THREE.MeshPhysicalMaterial({ color: 0xfff6e0, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.26, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.04 }),
  );
  glassBulb.scale.y = 1.2;
  glassBulb.position.y = 1.05;
  bulb.add(glassBulb);
  const filamentMat = new THREE.MeshStandardMaterial({ color: 0x554433, emissive: 0xffb347, emissiveIntensity: 0 });
  const filPts = [];
  for (let i = 0; i <= 60; i += 1) {
    const t = i / 60;
    filPts.push(V(-0.12 + t * 0.24, 1.0 + Math.sin(t * Math.PI * 10) * 0.035, Math.cos(t * Math.PI * 10) * 0.02));
  }
  bulb.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(filPts), 120, 0.008, 6), filamentMat));
  for (const sx of [-1, 1]) {
    const sup = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 6), new THREE.MeshStandardMaterial({ color: 0x888888, metalness: 1, roughness: 0.3 }));
    sup.position.set(sx * 0.12, 0.82, 0);
    bulb.add(sup);
  }
  const bulbLight = new THREE.PointLight(0xffb454, 0, 6, 1.6);
  bulbLight.position.set(0, 1.05, 0);
  bulb.add(bulbLight);
  const bulbGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  bulbGlow.scale.setScalar(1.8);
  bulbGlow.position.y = 1.05;
  bulb.add(bulbGlow);

  function buildCircuit() {
    while (circuitGroup.children.length) {
      const c = circuitGroup.children.pop();
      c.geometry?.dispose();
    }
    const y0 = 0.05;
    const pts = [
      V(-0.8, 0.3, 0.55),
      V(-1.3, y0, 0.95),
      V(-2.15, y0, 1.4),
      V(-2.15, 1.62, 1.9),
      V(-1.05, 1.62, 1.9),
      V(-0.4, y0, 2.5),
      V(0.9, y0, 2.55),
      V(2.2, y0, 2.15),
      V(1.85, 0.2, 1.9),
      V(2.3, y0, 1.15),
      V(1.6, y0, 0.75),
      V(0.8, 0.3, 0.55),
    ];
    circuitCurve = new THREE.CatmullRomCurve3(pts, true, 'centripetal', 0.4);
    const wire = new THREE.Mesh(new THREE.TubeGeometry(circuitCurve, 300, 0.028, 8, true), wireMat);
    wire.castShadow = true;
    circuitGroup.add(wire);
  }

  // ------------------------------------------------------------- controls & interaction
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 3.2;
  controls.maxDistance = 14;
  controls.maxPolarAngle = Math.PI * 0.49;

  let viewW = 0; let viewH = 0;
  function frameCamera() {
    const portrait = viewH > viewW * 1.05;
    if (portrait) camera.position.set(1.0, 4.6, 10.2);
    else camera.position.set(2.8, 3.4, 7.8);
    controls.target.set(portrait ? 0.0 : 0.9, 1.0, 0.5);
    camera.fov = portrait ? 50 : 38;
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
  const pointer = new THREE.Vector2();
  const dragPlane = new THREE.Plane(V(0, 0, 1), 0);
  let dragging = false;
  let dragOffset = 0;
  function setPointer(e) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
  }
  let currentMode = 'manual';
  canvas.addEventListener('pointerdown', (e) => {
    onFirstInteract?.();
    if (currentMode !== 'manual') return;
    setPointer(e);
    if (!raycaster.intersectObject(magHit, false).length) return;
    const p = V();
    dragPlane.constant = -magnet.position.z;
    if (!raycaster.ray.intersectPlane(dragPlane, p)) return;
    dragging = true;
    dragOffset = magnet.position.x - p.x;
    controls.enabled = false;
    canvas.setPointerCapture?.(e.pointerId);
    canvas.style.cursor = 'grabbing';
    magRing.material.opacity = 0.9;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    setPointer(e);
    const p = V();
    if (raycaster.ray.intersectPlane(dragPlane, p)) {
      const x = THREE.MathUtils.clamp((p.x + dragOffset) / S, X_MIN, X_MAX);
      onMagnetDrag?.(x);
    }
  });
  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    controls.enabled = true;
    canvas.style.cursor = 'grab';
    magRing.material.opacity = 0;
    try { canvas.releasePointerCapture?.(e.pointerId); } catch { /* ignore */ }
    onDragEnd?.();
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  // ------------------------------------------------------------- frame update
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let flow = 0;
  let latest = null;
  let frames = 0;
  const dummy = new THREE.Object3D();

  function update(state, dt) {
    latest = state;
    currentMode = state.mode;
    buildCoil(state);
    paintMagnet(state);
    const gen = state.mode === 'generator';
    const mx = (gen ? GEN_X : state.x) * S;
    magnet.position.set(mx, AXIS_Y, 0);
    magnet.rotation.set(0, 0, gen ? state.angle : 0);
    carriage.position.set(mx, 0.08 + carriageH / 2, 0);
    carriageTop.position.set(mx, AXIS_Y - magW / 2 - 0.025, 0);
    carriage.visible = carriageTop.visible = !gen;
    genStand.visible = gen;
    buildFieldLines(state);

    const target = meterDeflection(state.current) * (Math.PI / 3.3);
    const acc = (target - needleAngle) * 90 - needleVel * 14;
    needleVel += acc * dt;
    needleAngle += needleVel * dt;
    needlePivot.rotation.z = -needleAngle;

    const bright = bulbBrightness(state.emf);
    filamentMat.emissiveIntensity = bright * 6;
    filamentMat.color.setRGB(0.33 + bright * 0.67, 0.27 + bright * 0.6, 0.2 + bright * 0.35);
    bulbLight.intensity = bright * 9;
    bulbGlow.material.opacity = bright * 0.85;

    const dir = currentDirection(state.current);
    const mag = Math.min(1, Math.abs(state.current) / (METER_FULL_SCALE * 1.5));
    if (circuitCurve) {
      flow += dir * dt * (0.05 + mag * 0.55) * (reduced.matches ? 0.4 : 1);
      for (let i = 0; i < PARTICLE_COUNT; i += 1) {
        const u = ((i / PARTICLE_COUNT + flow) % 1 + 1) % 1;
        dummy.position.copy(circuitCurve.getPointAt(u));
        dummy.scale.setScalar(dir === 0 ? 0.0001 : 0.55 + mag * 0.9);
        dummy.updateMatrix();
        particles.setMatrixAt(i, dummy.matrix);
      }
      particles.instanceMatrix.needsUpdate = true;
      particles.material.color.set(dir >= 0 ? 0xfff1a6 : 0x9fe8ff);
    }
    frames += 1;
  }

  function render() {
    controls.update();
    renderer.render(scene, camera);
  }
  function project(vec) {
    const p = vec.clone().project(camera);
    return { x: (p.x + 1) / 2 * viewW, y: (1 - p.y) / 2 * viewH };
  }

  return {
    update,
    render,
    applyTheme,
    resize,
    stats() {
      return {
        frames,
        mode: latest?.mode,
        x: latest?.x,
        needle: needleAngle,
        bulb: latest ? bulbBrightness(latest.emf) : 0,
        dragging,
        fieldLines: fieldLines.length,
        size: [renderer.domElement.width, renderer.domElement.height],
      };
    },
    magnetScreen() {
      return project(magnet.position.clone());
    },
  };
}
