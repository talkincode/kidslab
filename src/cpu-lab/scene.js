import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

// World layout (units ≈ cm on a toy motherboard). Board top surface is y = 0.
// Back row: RAM (left) · CU (centre) · registers (right); front row: clock crystal, ALU, OUT screen.
const BOARD = { x0: -6.8, x1: 7.0, z0: -4.1, z1: 4.6 };
const RAM_C = new THREE.Vector3(-4.55, 0, -0.65);
const CU_C = new THREE.Vector3(0, 0, -0.7);
const REG_C = new THREE.Vector3(3.85, 0, -1.45);
const ALU_C = new THREE.Vector3(2.35, 0, 2.75);
const OUT_C = new THREE.Vector3(5.75, 0, 1.55);
const CLOCK_C = new THREE.Vector3(-1.85, 0, 0.55);
const TRACE_Y = 0.05;
const PACKET_Y = 0.2;
const DATA_Z = 1.3;
const ADDR_Z = -1.25;
const FONT = 'ui-rounded, -apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif';
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "Roboto Mono", monospace';

const VIEWS = {
  front: { yaw: 0, pitch: 0.66, zoom: 1 },
  oblique: { yaw: 0.52, pitch: 0.5, zoom: 1.0 },
  top: { yaw: 0, pitch: 1.3, zoom: 1.0 },
};
const PHASE_ORDER = ['fetch', 'decode', 'execute'];
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function canvasTexture(width, height) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { canvas, ctx, texture };
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function fitFont(ctx, text, maxW, size, weight = 800, family = FONT) {
  let s = size;
  ctx.font = weight + ' ' + s + 'px ' + family;
  while (s > 12 && ctx.measureText(text).width > maxW) {
    s -= 2;
    ctx.font = weight + ' ' + s + 'px ' + family;
  }
  return s;
}

// Polyline with rounded corners → CurvePath (arc-length parametrised by getPointAt).
function roundedPath(points, radius = 0.24) {
  const path = new THREE.CurvePath();
  let cur = points[0].clone();
  for (let i = 1; i < points.length; i += 1) {
    const p = points[i];
    const next = points[i + 1];
    if (!next) { if (cur.distanceTo(p) > 1e-4) path.add(new THREE.LineCurve3(cur.clone(), p.clone())); break; }
    const a = cur.clone().sub(p);
    const b = next.clone().sub(p);
    const la = a.length();
    const lb = b.length();
    if (la < 1e-4 || lb < 1e-4) continue;
    const r = Math.min(radius, la / 2, lb / 2);
    const p1 = p.clone().add(a.normalize().multiplyScalar(r));
    const p2 = p.clone().add(b.normalize().multiplyScalar(r));
    if (cur.distanceTo(p1) > 1e-4) path.add(new THREE.LineCurve3(cur.clone(), p1));
    path.add(new THREE.QuadraticBezierCurve3(p1, p.clone(), p2));
    cur = p2;
  }
  if (!path.curves.length) path.add(new THREE.LineCurve3(points[0].clone(), points[points.length - 1].clone().add(V(0, 1e-3, 0))));
  return path;
}

export function createCpuScene({ canvas, cssVar, onFirstInteract, onPick }) {
  let renderer;
  try {
    const bootCanvas = canvas;
    const probe = bootCanvas.getContext('webgl2') || bootCanvas.getContext('webgl');
    const probeDbg = probe && probe.getExtension('WEBGL_debug_renderer_info');
    const probeName = probe ? String((probeDbg && probe.getParameter(probeDbg.UNMASKED_RENDERER_WEBGL)) || probe.getParameter(probe.RENDERER) || '') : '';
    const bootSoftware = /swiftshader|llvmpipe|software|mesa/i.test(probeName);
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !bootSoftware, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  if (!renderer.getContext()) return null;
  const gl = renderer.getContext();
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const gpuName = String((dbg && gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || '');
  const isSoftware = /swiftshader|llvmpipe|software|mesa/i.test(gpuName);

  renderer.setPixelRatio(isSoftware ? 0.75 : Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = !isSoftware;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // the board is static: bake the shadow map once and refresh it only on theme/resize changes
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 0.1, 160);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.fog = new THREE.Fog(0x6b5340, 80, 160);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const col = (name, fallback = '#888888') => new THREE.Color(cssVar(name) || fallback);
  const P = {};
  function readPalette() {
    for (const [k, v, f] of [
      ['pcb', '--pcb', '#dfece2'], ['pcbEdge', '--pcb-edge', '#b9cfbf'], ['copper', '--copper', '#c9a55c'],
      ['addr', '--bus-addr', '#ff9f1c'], ['data', '--bus-data', '#14b8d8'], ['ctrl', '--bus-ctrl', '#9b5cff'],
      ['chip', '--chip', '#2f3347'], ['chipTop', '--chip-top', '#3b4058'], ['metal', '--metal', '#c9ced8'], ['gold', '--gold', '#d9b25f'],
      ['pedestal', '--pedestal', '#d8ccb8'], ['pedestalTop', '--pedestal-top', '#f3ece0'], ['led', '--led-on', '#ff5d73'],
      ['ledOff', '--led-off', '#5a5f75'], ['write', '--bus-write', '#ff5d8f'], ['accent', '--accent', '#ff6f4f'], ['good', '--good', '#0f8a5f'],
    ]) P[k] = col(v, f);
    P.css = {
      screenBg: cssVar('--screen-bg') || '#0f1530', screenBg2: cssVar('--screen-bg-2') || '#18224a',
      screenInk: cssVar('--screen-ink') || '#eaf2ff', screenDim: cssVar('--screen-dim') || '#8d9bc4',
      addr: cssVar('--bus-addr') || '#ff9f1c', data: cssVar('--bus-data') || '#14b8d8', ctrl: cssVar('--bus-ctrl') || '#9b5cff',
      write: cssVar('--bus-write') || '#ff5d8f', good: cssVar('--screen-good') || '#5fe3a8', silk: cssVar('--silk') || 'rgba(40,70,52,0.55)',
      pcb: cssVar('--pcb') || '#dfece2', pcbGrid: cssVar('--pcb-grid') || 'rgba(40,80,60,0.08)', led: cssVar('--led-on') || '#ff5d73',
    };
  }
  readPalette();
  const isDark = () => document.documentElement.dataset.theme === 'dark';

  // ------------------------------------------------------------ lights
  const hemi = new THREE.HemisphereLight(0xfff4e5, 0x2a2438, 0.85);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff7ea, 2.1);
  key.position.set(6, 14, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 4;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 40 });
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x9db7ff, 0.55);
  fill.position.set(-10, 6, 5);
  scene.add(fill);
  const rimLight = new THREE.DirectionalLight(0xffd6f0, 0.6);
  rimLight.position.set(0, 8, -12);
  scene.add(rimLight);

  // ------------------------------------------------------------ pedestal + board
  const shadowMat = new THREE.ShadowMaterial({ opacity: 0.25 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), shadowMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.95;
  ground.receiveShadow = true;
  scene.add(ground);

  const bw = BOARD.x1 - BOARD.x0;
  const bd = BOARD.z1 - BOARD.z0;
  const bcx = (BOARD.x0 + BOARD.x1) / 2;
  const bcz = (BOARD.z0 + BOARD.z1) / 2;
  const pedestalMat = new THREE.MeshStandardMaterial({ color: 0x1e4a3a, roughness: 0.82, metalness: 0.02 });
  const pedestal = new THREE.Mesh(new RoundedBoxGeometry(bw + 3.4, 0.08, bd + 3.2, 3, 0.03), pedestalMat);
  pedestal.position.set(bcx, -0.42, bcz);
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  scene.add(pedestal);
  const pedTopMat = new THREE.MeshStandardMaterial({ color: 0x245744, roughness: 0.78, metalness: 0.02 });
  const pedTop = new THREE.Mesh(new RoundedBoxGeometry(bw + 3.1, 0.03, bd + 2.9, 2, 0.01), pedTopMat);
  pedTop.position.set(bcx, -0.37, bcz);
  pedTop.receiveShadow = true;
  scene.add(pedTop);
  // wood workbench under the ESD mat
  const woodTex = (() => {
    const { ctx, canvas: c, texture } = canvasTexture(1024, 1024);
    ctx.fillStyle = '#6d4c32';
    ctx.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 48; i += 1) {
      const y = i * 22;
      ctx.fillStyle = i % 2 ? 'rgba(90,58,34,0.35)' : 'rgba(140,96,58,0.28)';
      ctx.fillRect(0, y, 1024, 18);
      ctx.strokeStyle = 'rgba(48,30,18,0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y + 16);
      for (let x = 0; x <= 1024; x += 32) ctx.lineTo(x, y + 16 + Math.sin(x * 0.02 + i) * 2.2);
      ctx.stroke();
    }
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(3, 3);
    texture.needsUpdate = true;
    return texture;
  })();
  const wood = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.MeshBasicMaterial({ map: woodTex }));
  wood.rotation.x = -Math.PI / 2;
  wood.position.y = -0.48;
  wood.receiveShadow = true;
  scene.add(wood);
  // ESD mat grid
  const esdTex = (() => {
    const { ctx, canvas: c, texture } = canvasTexture(512, 512);
    ctx.fillStyle = '#1d4a38';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(180, 210, 190, 0.16)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 512; i += 32) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(4, 3);
    texture.needsUpdate = true;
    return texture;
  })();
  pedTopMat.map = esdTex;
  pedestalMat.map = esdTex;

  const metalMat = new THREE.MeshStandardMaterial({ color: P.metal, metalness: 0.92, roughness: 0.26 });
  const goldMat = new THREE.MeshStandardMaterial({ color: P.gold, metalness: 1, roughness: 0.28 });
  // stand-offs (brass spacers) at the corners
  for (const [x, z] of [[BOARD.x0 + 0.45, BOARD.z0 + 0.45], [BOARD.x1 - 0.45, BOARD.z0 + 0.45], [BOARD.x0 + 0.45, BOARD.z1 - 0.45], [BOARD.x1 - 0.45, BOARD.z1 - 0.45]]) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.2, 20), goldMat);
    s.position.set(x, -0.2, z);
    scene.add(s);
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 20), metalMat);
    screw.position.set(x, 0.02, z);
    scene.add(screw);
  }
  const pcbMat = new THREE.MeshPhysicalMaterial({ color: P.pcbEdge, roughness: 0.55, metalness: 0.05, clearcoat: 0.4 });
  const pcb = new THREE.Mesh(new RoundedBoxGeometry(bw, 0.2, bd, 4, 0.08), pcbMat);
  pcb.position.set(bcx, -0.1, bcz);
  pcb.castShadow = true;
  pcb.receiveShadow = true;
  scene.add(pcb);
  const propSteel = new THREE.MeshStandardMaterial({ color: 0xc5ccd3, metalness: 0.9, roughness: 0.25 });
  const tweezers = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 1.6), propSteel);
  tweezers.position.set(BOARD.x0 - 1.3, 0.05, BOARD.z1 - 0.4);
  tweezers.rotation.y = 0.5;
  scene.add(tweezers);
  const probe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.2, 10), new THREE.MeshStandardMaterial({ color: 0xb42318, roughness: 0.45 }));
  probe.rotation.z = Math.PI / 2;
  probe.position.set(BOARD.x1 + 1.1, 0.08, BOARD.z1 - 0.2);
  scene.add(probe);
  const driver = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.7, 12), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.45 }));
  handle.rotation.z = Math.PI / 2;
  driver.add(handle);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 8), propSteel);
  shaft.rotation.z = Math.PI / 2;
  shaft.position.x = 0.85;
  driver.add(shaft);
  driver.position.set(BOARD.x0 - 1.5, 0.02, BOARD.z0 + 1.2);
  driver.rotation.y = -0.4;
  scene.add(driver);

  const vrmBase = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 2.6), new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.5 }));
  vrmBase.position.set(CU_C.x - 2.15, 0.05, CU_C.z);
  scene.add(vrmBase);
  const coilMat = new THREE.MeshStandardMaterial({ color: 0x3a3f46, metalness: 0.7, roughness: 0.35 });
  for (let i = 0; i < 6; i++) {
    const coil = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.32), coilMat);
    coil.position.set(CU_C.x - 2.15, 0.24, CU_C.z - 1.05 + i * 0.42);
    scene.add(coil);
  }
  const vrmHs = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.7, 2.5), new THREE.MeshStandardMaterial({ color: 0xb9c0c8, metalness: 0.8, roughness: 0.3 }));
  vrmHs.position.set(CU_C.x - 2.75, 0.42, CU_C.z);
  scene.add(vrmHs);
  for (let i = 0; i < 8; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.62, 2.4), new THREE.MeshStandardMaterial({ color: 0xd5dbe2, metalness: 0.7, roughness: 0.34 }));
    fin.position.set(CU_C.x - 2.95 + i * 0.055, 0.46, CU_C.z);
    scene.add(fin);
  }

  const gpuCard = new THREE.Group();
  const gpuBoard = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.08, 1.7), new THREE.MeshStandardMaterial({ color: 0x123f28, roughness: 0.48 }));
  gpuCard.add(gpuBoard);
  const shroud = new THREE.Mesh(new RoundedBoxGeometry(4.3, 0.42, 1.55, 2, 0.04), new THREE.MeshStandardMaterial({ color: 0x1c2026, roughness: 0.42, metalness: 0.35 }));
  shroud.position.y = 0.26;
  gpuCard.add(shroud);
  for (const sx of [-1.15, 1.15]) {
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.06, 24), new THREE.MeshStandardMaterial({ color: 0x0c0e12, roughness: 0.55 }));
    fan.position.set(sx, 0.5, 0);
    gpuCard.add(fan);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.07, 16), new THREE.MeshStandardMaterial({ color: 0x2a3038, metalness: 0.4, roughness: 0.4 }));
    hub.position.set(sx, 0.54, 0);
    gpuCard.add(hub);
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0x2c333c, roughness: 0.45, metalness: 0.2 });
    for (let b = 0; b < 9; b += 1) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.015, 0.09), bladeMat);
      const ang = (b / 9) * Math.PI * 2;
      blade.position.set(sx + Math.cos(ang) * 0.26, 0.535, Math.sin(ang) * 0.26);
      blade.rotation.y = -ang;
      gpuCard.add(blade);
    }
  }
  const backplate = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.03, 1.62), new THREE.MeshStandardMaterial({ color: 0x1a1e24, metalness: 0.7, roughness: 0.35 }));
  backplate.position.y = -0.06;
  gpuCard.add(backplate);
  const gpuBracket = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.7, 1.8), new THREE.MeshStandardMaterial({ color: 0xb7bec6, metalness: 0.85, roughness: 0.28 }));
  gpuBracket.position.set(-2.35, 0.2, 0);
  gpuCard.add(gpuBracket);
  const pcie = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.08), goldMat);
  pcie.position.set(-0.3, -0.02, -0.88);
  gpuCard.add(pcie);
  const pcieSlot = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 0.28), new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.5 }));
  pcieSlot.position.set(1.6, 0.1, 3.55);
  scene.add(pcieSlot);
  gpuCard.position.set(1.5, 1.05, 3.45);
  gpuCard.rotation.x = Math.PI / 2;
  scene.add(gpuCard);

  const silkRes = isSoftware ? 1024 : 2048;
  const silk = canvasTexture(silkRes, Math.round((silkRes * bd) / bw));
  const silkMat = new THREE.MeshStandardMaterial({ map: silk.texture, roughness: 0.5, metalness: 0.08 });
  const silkPlane = new THREE.Mesh(new THREE.PlaneGeometry(bw - 0.1, bd - 0.1), silkMat);
  silkPlane.rotation.x = -Math.PI / 2;
  silkPlane.position.set(bcx, 0.003, bcz);
  silkPlane.receiveShadow = true;
  scene.add(silkPlane);
  const toPx = (x, z) => [((x - BOARD.x0) / bw) * silk.canvas.width, ((z - BOARD.z0) / bd) * silk.canvas.height];
  let silkLabels = {};
  function drawSilk() {
    const { ctx, canvas: c, texture } = silk;
    const W = c.width;
    const H = c.height;
    ctx.fillStyle = isDark() ? '#07140f' : '#0b2a1e';
    ctx.fillRect(0, 0, W, H);
    // solder-mask weave
    ctx.strokeStyle = 'rgba(255,255,255,0.025)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 18) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 18) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    const rnd = (() => { let s = 11; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // parallel copper buses with 45-degree jogs, like a real motherboard
    for (let k = 0; k < 70; k += 1) {
      const vertical = rnd() > 0.5;
      const lanes = 3 + Math.floor(rnd() * 6);
      let x = rnd() * W;
      let y = rnd() * H;
      const dir = rnd() > 0.5 ? 1 : -1;
      const run = 180 + rnd() * 520;
      for (let b = 0; b < lanes; b += 1) {
        const off = b * 4.2;
        ctx.strokeStyle = 'rgba(184,146,72,0.38)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        if (!vertical) {
          const yy = y + off;
          ctx.moveTo(x, yy);
          ctx.lineTo(x + dir * run * 0.45, yy);
          ctx.lineTo(x + dir * run * 0.55, yy + dir * 18);
          ctx.lineTo(x + dir * run, yy + dir * 18);
        } else {
          const xx = x + off;
          ctx.moveTo(xx, y);
          ctx.lineTo(xx, y + dir * run * 0.45);
          ctx.lineTo(xx + dir * 18, y + dir * run * 0.55);
          ctx.lineTo(xx + dir * 18, y + dir * run);
        }
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(214,180,104,0.75)';
      ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0b2a1e';
      ctx.beginPath(); ctx.arc(x, y, 1.1, 0, Math.PI * 2); ctx.fill();
    }
    // silkscreen component footprints
    ctx.strokeStyle = 'rgba(226,232,220,0.55)';
    ctx.fillStyle = 'rgba(226,232,220,0.7)';
    ctx.lineWidth = 2;
    ctx.font = '700 16px ' + MONO;
    for (let i = 0; i < 28; i += 1) {
      const x = rnd() * (W - 40);
      const y = rnd() * (H - 24);
      const w = 16 + rnd() * 36;
      const h = 8 + rnd() * 16;
      ctx.strokeRect(x, y, w, h);
      if (i % 3 === 0) ctx.fillText(['R', 'C', 'U', 'L', 'Q'][i % 5] + (10 + i), x, y - 3);
    }
    // module outlines
    ctx.strokeStyle = 'rgba(230,236,228,0.72)';
    ctx.lineWidth = 4;
    ctx.setLineDash([16, 10]);
    const outline = (cx, cz, w, d) => {
      const [x0, y0] = toPx(cx - w / 2, cz - d / 2);
      const [x1, y1] = toPx(cx + w / 2, cz + d / 2);
      roundRect(ctx, x0, y0, x1 - x0, y1 - y0, 18);
      ctx.stroke();
    };
    outline(RAM_C.x, RAM_C.z, 3.9, 3.9);
    outline(CU_C.x, CU_C.z, 3.9, 3.9);
    outline(REG_C.x, REG_C.z, 3.5, 1.5);
    outline(ALU_C.x, ALU_C.z, 3.2, 2.1);
    ctx.setLineDash([]);
    // bus captions
    ctx.fillStyle = 'rgba(232,236,228,0.82)';
    const label = (text, x, z, size = 34, align = 'center') => {
      const [px, py] = toPx(x, z);
      ctx.font = (size < 24 ? '500 ' : '700 ') + size + 'px ' + FONT;
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      ctx.fillText(text, px, py);
    };
    const L = silkLabels;
    ctx.fillStyle = 'rgba(226,232,222,0.62)';
    label(L.addrBus || 'ADDRESS BUS', -2.0, ADDR_Z - 0.4, 17);
    label(L.dataBus || 'DATA BUS', -1.7, DATA_Z + 0.45, 18);
    label(L.ctrlBus || 'CONTROL', -2.3, 2.75, 17);
    label('KIDSLAB · VN-8 MICRO', BOARD.x1 - 0.5, BOARD.z1 - 0.38, 40, 'right');
    label('CLK', CLOCK_C.x, CLOCK_C.z + 0.62, 28);
    texture.needsUpdate = true;
  }

  // ------------------------------------------------------------ shared helpers
  const glowTex = (() => {
    const { ctx, texture } = canvasTexture(128, 128);
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    texture.needsUpdate = true;
    return texture;
  })();
  const glowMats = [];
  function glow(color, size, opacity = 0.6) {
    const mat = new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity });
    mat.userData.base = opacity;
    glowMats.push(mat);
    const s = new THREE.Sprite(mat);
    s.scale.set(size, size, 1);
    s.renderOrder = 7;
    return s;
  }
  const pickables = [];
  function pickable(mesh, part) {
    mesh.userData.part = part;
    pickables.push(mesh);
    return mesh;
  }
  // pins: one instanced mesh for every gold leg on the board
  const pinList = [];
  function addPins(cx, cz, w, d, perSide, sides = 'nsew', y = 0.06) {
    const step = (len, n) => (n > 1 ? len / (n - 1) : 0);
    for (let i = 0; i < perSide; i += 1) {
      const fx = -w / 2 + 0.25 + step(w - 0.5, perSide) * i;
      const fz = -d / 2 + 0.25 + step(d - 0.5, perSide) * i;
      if (sides.includes('n')) pinList.push([cx + fx, y, cz - d / 2 - 0.09, 0]);
      if (sides.includes('s')) pinList.push([cx + fx, y, cz + d / 2 + 0.09, 0]);
      if (sides.includes('w')) pinList.push([cx - w / 2 - 0.09, y, cz + fz, 1]);
      if (sides.includes('e')) pinList.push([cx + w / 2 + 0.09, y, cz + fz, 1]);
    }
  }

  // ------------------------------------------------------------ display plates (live canvas screens)
  const displays = [];
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x0b1016, roughness: 0.4, metalness: 0.55, transparent: false, opacity: 1 });
  function makeDisplay({ w, h, px, pos, tilt = 0.5, rotY = 0, lift = 0.3, part }) {
    const g = new THREE.Group();
    g.position.copy(pos);
    g.rotation.y = rotY;
    const tex = canvasTexture(px, Math.round((px * h) / w));
    const holder = new THREE.Group();
    holder.position.y = lift;
    holder.rotation.x = -tilt;
    g.add(holder);
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, h + 0.02, 0.012), bezelMat);
    bezel.position.set(0, h / 2, -0.07);
    bezel.castShadow = false;
    holder.add(bezel);
    const mat = new THREE.MeshBasicMaterial({ map: tex.texture, toneMapped: false });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    screen.position.set(0, h / 2, 0.0);
    holder.add(screen);
    if (part) { pickable(screen, part); pickable(bezel, part); }
    // two posts down to the board
    for (const sx of [-w * 0.32, w * 0.32]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, lift + 0.12, 6), metalMat);
      post.visible = false;
      post.position.set(sx, (lift + 0.12) / 2 - 0.06, -Math.sin(tilt) * 0.0 - 0.08);
      post.castShadow = true;
      g.add(post);
    }
    const leader = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.006, Math.max(0.2, lift + 0.05), 6),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.55, toneMapped: false }),
    );
    leader.position.set(0, (lift + 0.05) / 2, -0.02);
    g.add(leader);
    scene.add(g);
    const d = { g, holder, screen, tex, w, h, sig: '' };
    displays.push(d);
    return d;
  }

  // ------------------------------------------------------------ RAM
  const ramGroup = new THREE.Group();
  ramGroup.position.copy(RAM_C);
  scene.add(ramGroup);
  const dimmMat = new THREE.MeshStandardMaterial({ color: 0x176b3a, roughness: 0.5, metalness: 0.08 });
  const slotPlastic = new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.55, metalness: 0.15 });
  const latchMat = new THREE.MeshStandardMaterial({ color: 0xd8dde3, roughness: 0.35, metalness: 0.2 });
  const slots = [];
  const slotNumTex = [];
  const chipGeo = new THREE.BoxGeometry(0.58, 0.4, 0.045);
  for (let stick = 0; stick < 4; stick += 1) {
    const z = (stick - 1.5) * 1.02;
    const socket = new THREE.Mesh(new THREE.BoxGeometry(3.75, 0.2, 0.26), slotPlastic);
    socket.position.set(0, 0.1, z);
    ramGroup.add(socket);
    for (const sx of [-1.95, 1.95]) {
      const latch = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 0.22), latchMat);
      latch.position.set(sx, 0.34, z);
      ramGroup.add(latch);
    }
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(3.45, 1.02, 0.06), dimmMat);
    pcb.position.set(0, 0.7, z);
    pcb.castShadow = true;
    ramGroup.add(pickable(pcb, 'ram'));
    const fingers = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.14, 0.068), goldMat);
    fingers.position.set(0, 0.26, z);
    ramGroup.add(fingers);
    const notch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.08), slotPlastic);
    notch.position.set(0.35, 0.28, z);
    ramGroup.add(notch);
    const spd = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.04), new THREE.MeshStandardMaterial({ color: 0x1c1f24, roughness: 0.4 }));
    spd.position.set(1.45, 0.95, z + 0.05);
    ramGroup.add(spd);
    const spreaderL = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.28, 0.09), new THREE.MeshStandardMaterial({ color: 0x2a3038, metalness: 0.72, roughness: 0.32 }));
    spreaderL.position.set(0, 1.12, z);
    ramGroup.add(spreaderL);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.035, 0.095), new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.8, roughness: 0.3 }));
    stripe.position.set(0, 1.02, z);
    ramGroup.add(stripe);
  }
  const dataBarMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.0, depthWrite: false });
  const dataBar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.16), dataBarMat);
  dataBar.visible = false;
  ramGroup.add(dataBar);
  for (let a = 0; a < 16; a += 1) {
    const stick = Math.floor(a / 4);
    const c = a % 4;
    const x = (c - 1.5) * 0.78;
    const z = (stick - 1.5) * 1.02;
    const mat = new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.42, metalness: 0.25, emissive: 0x000000 });
    const chip = new THREE.Mesh(chipGeo, mat);
    chip.position.set(x, 0.78, z + 0.05);
    chip.castShadow = true;
    ramGroup.add(pickable(chip, 'ram'));
    const tex = canvasTexture(128, 128);
    slotNumTex.push(tex);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.32), new THREE.MeshBasicMaterial({ map: tex.texture, transparent: true, toneMapped: false }));
    label.position.set(x, 0.78, z + 0.076);
    ramGroup.add(label);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshStandardMaterial({ color: P.ledOff, emissive: 0x000000, roughness: 0.3 }));
    led.position.set(x + 0.24, 0.94, z + 0.08);
    ramGroup.add(led);
    const halo = glow(P.data, 0.7, 0.8);
    halo.position.set(x, 0.78, z + 0.12);
    halo.visible = false;
    ramGroup.add(halo);
    slots.push({ chip, mat, label, led, halo, x, z: z + 0.05, mode: null, flash: 0 });
  }
  function drawSlotNum(a, kind) {
    const { ctx, texture } = slotNumTex[a];
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = kind === 'code' ? 'rgba(255,214,120,0.95)' : kind === 'empty' ? 'rgba(200,210,230,0.45)' : 'rgba(150,236,255,0.95)';
    ctx.font = '800 58px ' + MONO;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(a).padStart(2, '0'), 64, 66);
    ctx.beginPath(); ctx.arc(22, 22, 8, 0, Math.PI * 2); ctx.fill();
    texture.needsUpdate = true;
  }
  const slotPos = (a) => ramGroup.localToWorld(V(slots[a].x, 0.82, slots[a].z + 0.08));
  const ramDisplay = makeDisplay({ w: 3.9, h: 3.0, px: 1024, pos: V(RAM_C.x, 0, -3.15), tilt: 0.34, lift: 1.15, part: 'ram' });
  // PC pointer: a floating amber arrow over the slot the next fetch will read
  const pcMarker = new THREE.Group();
  const pcConeMat = new THREE.MeshStandardMaterial({ color: P.addr, emissive: P.addr, emissiveIntensity: 1.2, roughness: 0.3 });
  const pcCone = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.32, 18), pcConeMat);
  pcCone.rotation.x = Math.PI;
  pcMarker.add(pcCone);
  const pcRing = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.03, 8, 40), pcConeMat);
  pcRing.rotation.x = Math.PI / 2;
  pcRing.position.y = -0.38;
  pcMarker.add(pcRing);
  const pcGlow = glow(P.addr, 0.9, 0.55);
  pcMarker.add(pcGlow);
  scene.add(pcMarker);
  let pcShown = 0;
  let pcGoal = 0;

  // ------------------------------------------------------------ CU (control unit) + clock
  const cuGroup = new THREE.Group();
  cuGroup.position.copy(CU_C);
  scene.add(cuGroup);
  const cuMat = new THREE.MeshPhysicalMaterial({ color: P.chip, roughness: 0.35, metalness: 0.3, clearcoat: 0.8, emissive: 0x000000 });
  const cuBody = new THREE.Mesh(new RoundedBoxGeometry(2.3, 0.34, 2.3, 4, 0.08), cuMat);
  cuBody.position.y = 0.2;
  cuBody.castShadow = true;
  cuBody.receiveShadow = true;
  cuGroup.add(pickable(cuBody, 'cu'));
  const socketFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.7, 0.12, 2.7),
    new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.55, metalness: 0.25 }),
  );
  socketFrame.position.y = 0.04;
  cuGroup.add(socketFrame);
  const socketWell = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 0.06, 2.15),
    new THREE.MeshStandardMaterial({ color: 0x0c0e12, roughness: 0.6 }),
  );
  socketWell.position.y = 0.1;
  cuGroup.add(socketWell);
  const lever = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 1.5, 8),
    new THREE.MeshStandardMaterial({ color: 0xc5c9d1, metalness: 0.9, roughness: 0.25 }),
  );
  lever.rotation.x = Math.PI / 2;
  lever.position.set(1.42, 0.16, 0.1);
  cuGroup.add(lever);
  const spreaderTex = canvasTexture(512, 512);
  const spreaderInkTex = canvasTexture(512, 512);
  const spreaderMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: spreaderTex.texture, metalness: 0.12, roughness: 0.55 });
  const spreader = new THREE.Mesh(new RoundedBoxGeometry(1.75, 0.08, 1.75, 3, 0.03), spreaderMat);
  spreader.position.y = 0.41;
  spreader.castShadow = true;
  // 顶盖镭雕单独贴一层不受光照冲淡的贴花，保证小字在软件渲染下也清楚
  const spreaderInk = new THREE.Mesh(
    new THREE.PlaneGeometry(1.66, 1.66),
    new THREE.MeshBasicMaterial({ map: spreaderInkTex.texture, transparent: true, depthWrite: false, toneMapped: false })
  );
  spreaderInk.rotation.x = -Math.PI / 2;
  spreaderInk.position.y = 0.452;
  spreaderInk.renderOrder = 2;
  cuGroup.add(spreaderInk);
  cuGroup.add(pickable(spreader, 'cu'));
  addPins(CU_C.x, CU_C.z, 2.3, 2.3, 9);
  const bracketMat = new THREE.MeshStandardMaterial({ color: 0xc5ccd4, metalness: 0.88, roughness: 0.28 });
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.05, 2.55), bracketMat);
  bracket.position.y = 0.5;
  // open frame: four bars
  bracket.visible = false;
  cuGroup.add(bracket);
  for (const [x, z, w, d] of [[0, -1.22, 2.5, 0.1], [0, 1.22, 2.5, 0.1], [-1.22, 0, 0.1, 2.5], [1.22, 0, 0.1, 2.5]]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), bracketMat);
    bar.position.set(x, 0.48, z);
    cuGroup.add(bar);
  }
  const cooler = new THREE.Group();
  cooler.position.set(0.1, 0.15, -2.05);
  const finMat2 = new THREE.MeshStandardMaterial({ color: 0xc8ced6, metalness: 0.75, roughness: 0.32, transparent: true, opacity: 0.92 });
  for (let i = 0; i < 16; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.15, 1.25), finMat2);
    fin.position.set(-0.85 + i * 0.11, 0.55, 0);
    cooler.add(fin);
  }
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0xc47a45, metalness: 0.85, roughness: 0.28 });
  for (const sx of [-0.45, 0, 0.45]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.15, 10), pipeMat);
    pipe.position.set(sx, 0.45, 0.2);
    cooler.add(pipe);
  }
  const coolerFan = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.08, 28), new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.5 }));
  coolerFan.rotation.x = Math.PI / 2;
  coolerFan.position.set(0, 0.62, 0.72);
  cooler.add(coolerFan);
  const coolerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.09, 16), new THREE.MeshStandardMaterial({ color: 0x3a414c, metalness: 0.4, roughness: 0.35 }));
  coolerHub.rotation.x = Math.PI / 2;
  coolerHub.position.set(0, 0.62, 0.76);
  cooler.add(coolerHub);
  const topPlate = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.04, 1.3), new THREE.MeshStandardMaterial({ color: 0xd5dbe2, metalness: 0.8, roughness: 0.28 }));
  topPlate.position.set(0, 1.14, 0);
  cooler.add(topPlate);
  cuGroup.add(cooler);


  function drawSpreader() {
    const { ctx, texture } = spreaderTex;
    const g = ctx.createLinearGradient(0, 0, 512, 512);
    g.addColorStop(0, '#e9edf3'); g.addColorStop(0.5, '#c3c9d4'); g.addColorStop(1, '#e2e6ee');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(60,66,88,0.35)';
    ctx.lineWidth = 6;
    roundRect(ctx, 26, 26, 460, 460, 30);
    ctx.stroke();
    // 激光刻字：细、浅灰，模拟 CPU 顶盖上的镭雕
    ctx.fillStyle = 'rgba(38,42,52,0.92)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '700 64px ' + FONT;
    ctx.fillText('KIDSLAB VN-8', 92, 150);
    ctx.font = '600 46px ' + FONT;
    ctx.fillText('4 CORE  3.2GHz', 92, 205);
    ctx.font = '600 38px ' + FONT;
    ctx.fillText('KL-VN8-2026  B4', 92, 252);
    // 二维码小方块（装饰性点阵，含三个定位角）
    const q = 9, cell = 12, qx = 318, qy = 300;
    let seed = 7;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const finder = (cx, cy) => cx < 3 && cy < 3 || cx >= q - 3 && cy < 3 || cx < 3 && cy >= q - 3;
    for (let y = 0; y < q; y++) for (let x = 0; x < q; x++) {
      let on;
      if (finder(x, y)) {
        const lx = x >= q - 3 ? x - (q - 3) : x, ly = y >= q - 3 ? y - (q - 3) : y;
        on = lx === 0 || lx === 2 || ly === 0 || ly === 2;
      } else on = rnd() > 0.5;
      if (on) ctx.fillRect(qx + x * cell, qy + y * cell, cell - 1.5, cell - 1.5);
    }
    ctx.font = '600 34px ' + FONT;
    ctx.fillText(silkLabels.cuChip || 'CONTROL UNIT', 92, 330);
    ctx.beginPath(); ctx.arc(70, 70, 16, 0, Math.PI * 2); ctx.fill();
    texture.needsUpdate = true;
    // 顶面 UV 左右相反，贴花画布先水平镜像，字才是正的；背景透明，只留下刻字
    const ictx = spreaderInkTex.ctx;
    ictx.setTransform(1, 0, 0, 1, 0, 0);
    ictx.clearRect(0, 0, 512, 512);
    ictx.save();
    ictx.drawImage(spreaderTex.canvas, 0, 0);
    ictx.restore();
    const img = ictx.getImageData(0, 0, 512, 512);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const lum = (d[i] + d[i + 1] + d[i + 2]) / 3;
      const ink = Math.max(0, Math.min(1, (205 - lum) / 120));
      d[i] = 34; d[i + 1] = 38; d[i + 2] = 48;
      d[i + 3] = Math.round(ink * 235);
    }
    ictx.putImageData(img, 0, 0);
    spreaderInkTex.texture.needsUpdate = true;
  }
  // phase ring: three arcs around the CU — fetch / decode / execute
  const phaseArcs = PHASE_ORDER.map((ph, i) => {
    const start = Math.PI / 2 + i * ((Math.PI * 2) / 3) + 0.12;
    const geo = new THREE.TorusGeometry(1.72, 0.07, 10, 60, (Math.PI * 2) / 3 - 0.24);
    const mat = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffffff, emissiveIntensity: 0.3, roughness: 0.4 });
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = start;
    m.position.y = 0.06;
    cuGroup.add(m);
    return { ph, mat, level: 0.2 };
  });
  const cuGlow = glow(P.ctrl, 3.6, 0.0);
  cuGlow.position.y = 0.7;
  cuGroup.add(cuGlow);
  const cuDisplay = makeDisplay({ w: 3.1, h: 2.05, px: 1024, pos: V(CU_C.x, 0, -3.15), tilt: 0.34, lift: 1.55, part: 'cu' });

  // HC-49 style crystal oscillator — ticks every micro-step
  const clockGroup = new THREE.Group();
  clockGroup.position.copy(CLOCK_C);
  scene.add(clockGroup);
  const can = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.6, 6, 18), metalMat);
  can.rotation.z = Math.PI / 2;
  can.scale.set(1, 1, 0.55);
  can.position.y = 0.2;
  can.castShadow = true;
  clockGroup.add(pickable(can, 'clock'));
  const clockLedMat = new THREE.MeshStandardMaterial({ color: P.ledOff, emissive: P.addr, emissiveIntensity: 0.2, roughness: 0.3 });
  const clockLed = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 10), clockLedMat);
  clockLed.position.set(0.62, 0.1, 0);
  clockGroup.add(clockLed);
  const clockGlow = glow(P.addr, 0.9, 0);
  clockGlow.position.set(0.62, 0.2, 0);
  clockGroup.add(clockGlow);
  let clockFlash = 0;

  // ------------------------------------------------------------ registers (ACC + Z flag)
  const regGroup = new THREE.Group();
  regGroup.position.copy(REG_C);
  scene.add(regGroup);
  const regBase = new THREE.Mesh(new RoundedBoxGeometry(3.1, 0.14, 1.1, 3, 0.05), new THREE.MeshPhysicalMaterial({ color: P.chip, roughness: 0.4, metalness: 0.3, clearcoat: 0.6 }));
  regBase.position.y = 0.08;
  regBase.castShadow = true;
  regGroup.add(pickable(regBase, 'reg'));
  addPins(REG_C.x, REG_C.z, 3.1, 1.1, 8, 'ns', 0.08);
  const capsuleMat = new THREE.MeshPhysicalMaterial({
    color: 0x1b1f26, roughness: 0.4, metalness: 0.3, transparent: false, opacity: 1,
    clearcoat: 0.15, emissive: P.data, emissiveIntensity: 0.04,
  });
  const capsule = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 2.3, 8, 28), capsuleMat);
  capsule.rotation.z = Math.PI / 2;
  capsule.position.set(-0.15, 0.55, 0);
  capsule.visible = false;
  regGroup.add(pickable(capsule, 'reg'));
  const regChip = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 0.9), new THREE.MeshStandardMaterial({ color: 0x171a1f, roughness: 0.42, metalness: 0.3 }));
  regChip.position.set(-0.15, 0.28, 0);
  regGroup.add(pickable(regChip, 'reg'));
  for (const sx of [-1.3, 1.0]) {
    const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.6), metalMat);
    cradle.position.set(sx, 0.25, 0);
    regGroup.add(cradle);
  }
  const beadGeo = new THREE.SphereGeometry(0.12, 18, 12);
  const beads = [];
  for (let k = 0; k < 8; k += 1) {
    const mat = new THREE.MeshStandardMaterial({ color: P.ledOff, emissive: P.data, emissiveIntensity: 0, roughness: 0.25 });
    const b = new THREE.Mesh(beadGeo, mat);
    b.position.set(-0.15 - 1.05 + k * 0.3, 0.55, 0);
    regGroup.add(b);
    beads.push({ mesh: b, mat, on: 0, goal: 0 });
  }
  const zMat = new THREE.MeshStandardMaterial({ color: P.ledOff, emissive: P.good, emissiveIntensity: 0, roughness: 0.25 });
  const zBead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 12), zMat);
  zBead.position.set(1.35, 0.32, 0);
  regGroup.add(pickable(zBead, 'reg'));
  let zOn = 0;
  const regGlow = glow(P.data, 3.2, 0);
  regGlow.position.set(-0.15, 0.6, 0);
  regGroup.add(regGlow);
  const regDisplay = makeDisplay({ w: 3.0, h: 1.55, px: 1024, pos: V(REG_C.x, 0, -3.15), tilt: 0.34, lift: 1.75, part: 'reg' });

  // ------------------------------------------------------------ ALU (classic V-shaped symbol, glass prism)
  const aluGroup = new THREE.Group();
  aluGroup.position.copy(ALU_C);
  scene.add(aluGroup);
  const aluShape = new THREE.Shape();
  // in shape space: x → world x, y → world -z (back = +y)
  aluShape.moveTo(-1.3, 0.75);
  aluShape.lineTo(-0.22, 0.75);
  aluShape.lineTo(0, 0.42);
  aluShape.lineTo(0.22, 0.75);
  aluShape.lineTo(1.3, 0.75);
  aluShape.lineTo(0.62, -0.7);
  aluShape.lineTo(-0.62, -0.7);
  aluShape.closePath();
  const aluGeo = new THREE.ExtrudeGeometry(aluShape, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3 });
  aluGeo.rotateX(-Math.PI / 2);
  const aluMat = new THREE.MeshPhysicalMaterial({
    color: 0x1a1e24, roughness: 0.38, metalness: 0.35, transparent: false, opacity: 1,
    clearcoat: 0.2, emissive: P.data, emissiveIntensity: 0.08,
  });
  const alu = new THREE.Mesh(aluGeo, aluMat);
  alu.position.y = 0.1;
  alu.castShadow = true;
  alu.visible = false;
  aluGroup.add(pickable(alu, 'alu'));
  const aluChip = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.22, 1.7), new THREE.MeshStandardMaterial({ color: 0x171a1f, roughness: 0.4, metalness: 0.35 }));
  aluChip.position.y = 0.2;
  aluGroup.add(pickable(aluChip, 'alu'));
  const aluCoreMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: P.data, emissiveIntensity: 0.4, roughness: 0.3 });
  const aluCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), aluCoreMat);
  aluCore.position.set(0, 0.36, -0.05);
  aluGroup.add(aluCore);
  const aluGlow = glow(P.data, 3.0, 0);
  aluGlow.position.set(0, 0.5, 0);
  aluGroup.add(aluGlow);
  const aluBase = new THREE.Mesh(new RoundedBoxGeometry(3.0, 0.08, 1.9, 3, 0.03), new THREE.MeshPhysicalMaterial({ color: P.chip, roughness: 0.4, metalness: 0.3 }));
  aluBase.position.y = 0.04;
  aluBase.receiveShadow = true;
  aluGroup.add(pickable(aluBase, 'alu'));
  // little "A" "B" input sockets
  for (const sx of [-0.75, 0.75]) {
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 18), goldMat);
    sock.position.set(sx, 0.12, -0.78);
    aluGroup.add(sock);
  }
  // a hovering read-out above the prism, angled toward the viewer
  const aluDisplay = makeDisplay({ w: 2.4, h: 0.72, px: 1024, pos: V(ALU_C.x, 0, ALU_C.z + 0.05), tilt: 0.42, lift: 1.05, part: 'alu' });

  // ------------------------------------------------------------ OUT screen
  const outDisplay = makeDisplay({ w: 2.3, h: 1.65, px: 1024, pos: OUT_C.clone(), tilt: 0.22, rotY: -0.42, lift: 0.5, part: 'out' });
  const monitor = new THREE.Group();
  const monBody = new THREE.Mesh(new RoundedBoxGeometry(13.8, 4.5, 0.12, 3, 0.04), new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.38, metalness: 0.35 }));
  monBody.position.set(-0.55, 2.15, -3.72);
  monBody.rotation.x = -0.34;
  monitor.add(monBody);
  const monNeck = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.1, 0.18), new THREE.MeshStandardMaterial({ color: 0x2a3038, metalness: 0.6, roughness: 0.35 }));
  monNeck.position.set(-0.2, 0.45, -4.75);
  monitor.add(monNeck);
  const monFoot = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.08, 1.1, 2, 0.03), new THREE.MeshStandardMaterial({ color: 0x1c2026, metalness: 0.5, roughness: 0.4 }));
  monFoot.position.set(-0.2, 0.02, -4.7);
  monitor.add(monFoot);
  scene.add(monitor);
  const outMon = new THREE.Group();
  const outBody = new THREE.Mesh(new RoundedBoxGeometry(2.7, 2.05, 0.12, 2, 0.03), new THREE.MeshStandardMaterial({ color: 0x12151a, roughness: 0.4, metalness: 0.4 }));
  outBody.position.set(0, 1.25, -0.28);
  outBody.rotation.x = -0.22;
  outMon.add(outBody);
  const outNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.55, 10), new THREE.MeshStandardMaterial({ color: 0x8d959e, metalness: 0.8, roughness: 0.3 }));
  outNeck.position.set(0, 0.28, -0.18);
  outMon.add(outNeck);
  const outStand = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.05, 20), new THREE.MeshStandardMaterial({ color: 0x2a3038, metalness: 0.6, roughness: 0.35 }));
  outStand.position.set(0, 0.03, -0.1);
  outMon.add(outStand);
  outMon.position.copy(OUT_C);
  outMon.rotation.y = -0.42;
  scene.add(outMon);
  const outFoot = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.12, 0.8, 3, 0.04), metalMat);
  outFoot.position.copy(OUT_C).setY(0.06);
  outFoot.rotation.y = -0.42;
  outFoot.castShadow = true;
  scene.add(pickable(outFoot, 'out'));
  const outGlow = glow(P.good, 3.4, 0);
  outGlow.position.copy(OUT_C).add(V(0, 1.3, 0.1));
  scene.add(outGlow);

  // pins instanced (after all modules registered them)
  const pinGeo = new THREE.BoxGeometry(0.06, 0.05, 0.16);
  const pins = new THREE.InstancedMesh(pinGeo, goldMat, pinList.length);
  const tmp = new THREE.Object3D();
  pinList.forEach(([x, y, z, rot], i) => {
    tmp.position.set(x, y, z);
    tmp.rotation.set(0, rot ? Math.PI / 2 : 0, 0);
    tmp.updateMatrix();
    pins.setMatrixAt(i, tmp.matrix);
  });
  pins.castShadow = true;
  scene.add(pins);

  // ------------------------------------------------------------ buses (glowing 3D traces)
  const A = (part) => {
    switch (part) {
      case 'cu': return V(CU_C.x, 0.55, CU_C.z);
      case 'reg': return V(REG_C.x - 0.15, 0.55, REG_C.z);
      case 'out': return outDisplay.screen.localToWorld(V(0, 0, 0.05));
      case 'aluA': return V(ALU_C.x - 0.75, 0.35, ALU_C.z - 0.55);
      case 'aluB': return V(ALU_C.x + 0.75, 0.35, ALU_C.z - 0.55);
      case 'aluOut': return V(ALU_C.x, 0.35, ALU_C.z + 0.6);
      default: return V(0, 0.5, 0);
    }
  };
  // stubs: from the module edge down to the bus trunk (ordered module → trunk), at trace height
  const T = (x, z) => V(x, PACKET_Y, z);
  const STUBS = {
    data: {
      ram: [T(-4.0, 1.05), T(-4.0, DATA_Z)],
      cu: [T(0.55, 0.55), T(0.55, DATA_Z)],
      reg: [T(4.45, -0.8), T(4.45, DATA_Z)],
      aluA: [T(ALU_C.x - 0.75, ALU_C.z - 0.9), T(ALU_C.x - 0.75, DATA_Z)],
      aluB: [T(ALU_C.x + 0.75, ALU_C.z - 0.9), T(ALU_C.x + 0.75, DATA_Z)],
      aluOut: [T(ALU_C.x, ALU_C.z + 1.0), T(ALU_C.x, 4.1), T(4.95, 4.1), T(4.95, DATA_Z)],
      out: [T(5.35, 1.05), T(5.35, DATA_Z)],
    },
    addr: {
      cu: [T(-1.2, ADDR_Z)],
      ram: [T(-2.8, ADDR_Z)],
    },
  };
  const CTRL = {
    ram: [T(-1.2, -0.1), T(-2.8, -0.1)],
    reg: [T(1.2, -1.45), T(2.3, -1.45)],
    alu: [T(-0.45, 0.55), T(-0.45, 2.75), T(ALU_C.x - 1.3, 2.75)],
    out: [T(1.2, 0.05), T(3.0, 0.05), T(3.0, 0.6), T(5.6, 0.6), T(5.6, 0.95)],
  };
  const busMats = {};
  const busLevel = { addr: 0, data: 0, ctrl: 0 };
  const ctrlLevel = { ram: 0, reg: 0, alu: 0, out: 0 };
  function busMaterial(kind) {
    const m = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: P[kind], emissiveIntensity: 0.5, roughness: 0.35, metalness: 0.2 });
    return m;
  }
  const traceGroup = new THREE.Group();
  scene.add(traceGroup);
  function addTrace(points, mat, radius = 0.05) {
    const pts = points.map((p) => V(p.x, TRACE_Y + radius * 0.6, p.z));
    const curve = roundedPath(pts, 0.22);
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(8, Math.ceil(curve.getLength() * 10)), radius, 8, false), mat);
    mesh.receiveShadow = true;
    traceGroup.add(mesh);
    return mesh;
  }
  const copperMat = new THREE.MeshStandardMaterial({ color: P.copper, metalness: 0.9, roughness: 0.35 });
  busMats.addr = busMaterial('addr');
  busMats.data = busMaterial('data');
  const ctrlMats = Object.fromEntries(Object.keys(CTRL).map((k) => [k, busMaterial('ctrl')]));
  {
    // address bus: 1 glowing + 2 copper companions
    const s = STUBS.addr;
    addTrace([s.cu[0], s.ram[0]], busMats.addr, 0.07);
    for (const dz of [-0.17, 0.17]) addTrace([s.cu[0].clone().add(V(0, 0, dz)), s.ram[0].clone().add(V(0, 0, dz))], copperMat, 0.025);
    // data bus trunk + stubs
    const xs = Object.values(STUBS.data).map((st) => st[st.length - 1].x);
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    addTrace([T(x0, DATA_Z), T(x1, DATA_Z)], busMats.data, 0.08);
    for (const dz of [-0.2, 0.2]) addTrace([T(x0, DATA_Z + dz), T(x1, DATA_Z + dz)], copperMat, 0.025);
    for (const st of Object.values(STUBS.data)) addTrace(st, busMats.data, 0.06);
    for (const [k, pts] of Object.entries(CTRL)) addTrace(pts, ctrlMats[k], 0.045);
  }
  // little bus junction pads
  const padGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.03, 20);
  for (const st of [...Object.values(STUBS.data), ...Object.values(STUBS.addr), ...Object.values(CTRL)]) {
    for (const p of [st[0], st[st.length - 1]]) {
      const pad = new THREE.Mesh(padGeo, goldMat);
      pad.position.set(p.x, 0.02, p.z);
      scene.add(pad);
    }
  }

  // ------------------------------------------------------------ packets
  function makeLabelSprite() {
    const t = canvasTexture(320, 120);
    const mat = new THREE.SpriteMaterial({ map: t.texture, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
    const s = new THREE.Sprite(mat);
    s.renderOrder = 20;
    s.scale.set(1.7, 0.64, 1);
    return { sprite: s, t, text: '' };
  }
  function drawLabel(l, text, color) {
    if (l.text === text + color) return;
    l.text = text + color;
    const { ctx, texture } = l.t;
    ctx.clearRect(0, 0, 320, 120);
    const size = fitFont(ctx, text, 270, 56, 800, MONO);
    const w = Math.min(300, ctx.measureText(text).width + 44);
    roundRect(ctx, 160 - w / 2, 18, w, 84, 40);
    ctx.fillStyle = 'rgba(12,16,36,0.86)';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 ' + size + 'px ' + MONO;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 160, 62);
    texture.needsUpdate = true;
  }
  const packetGeo = new THREE.SphereGeometry(0.045, 12, 10);
  const packets = [];
  for (let k = 0; k < 4; k += 1) {
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.6, roughness: 0.2 });
    const core = new THREE.Mesh(packetGeo, mat);
    const halo = glow(0xffffff, 1.3, 0.9);
    const label = makeLabelSprite();
    const trail = [];
    for (let j = 0; j < 6; j += 1) {
      const tr = glow(0xffffff, 0.5 - j * 0.06, 0.5 - j * 0.07);
      trail.push(tr);
      scene.add(tr);
      tr.visible = false;
    }
    const g = new THREE.Group();
    g.add(core, halo, label.sprite);
    label.sprite.position.y = 0.62;
    g.visible = false;
    scene.add(g);
    packets.push({ g, core, mat, halo, label, trail, hist: [], path: null });
  }
  function routeFor(hop) {
    if (hop.bus === 'ctrl') {
      const tgt = hop.to === 'cu' ? hop.from : hop.to;
      const pts = CTRL[tgt] ? CTRL[tgt].map((p) => p.clone()) : [A('cu'), A('cu').add(V(0, 0.6, 0))];
      if (hop.to === 'cu') pts.reverse();
      const start = hop.from === 'cu' ? A('cu') : hop.from === 'reg' ? A('reg') : null;
      const end = hop.to === 'cu' ? A('cu') : hop.to === 'ram' ? V(RAM_C.x + 1.55, 0.4, -0.1) : hop.to === 'reg' ? A('reg') : hop.to === 'alu' ? A('aluA') : A('out');
      return [start ?? pts[0], ...pts, end];
    }
    const stubs = STUBS[hop.bus];
    const fromKey = hop.from === 'alu' ? 'aluOut' : hop.from;
    const toKey = hop.to === 'alu' ? (hop.port === 'a' ? 'aluA' : 'aluB') : hop.to;
    const start = hop.from === 'ram' ? slotPos(hop.addr ?? 0) : A(fromKey);
    const end = hop.to === 'ram' ? slotPos(hop.addr ?? 0) : A(toKey);
    const a = stubs[fromKey] ?? [];
    const b = (stubs[toKey] ?? []).slice().reverse();
    return [start, ...a.map((p) => p.clone()), ...b.map((p) => p.clone()), end];
  }

  // ------------------------------------------------------------ live screens
  let view = null;
  let labels = {};
  const phaseColor = (ph) => (ph === 'fetch' ? P.css.addr : ph === 'decode' ? P.css.ctrl : ph === 'execute' ? P.css.data : P.css.screenDim);
  function screenBase(d, title, color) {
    const { ctx, canvas: c } = d.tex;
    const W = c.width;
    const H = c.height;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, P.css.screenBg2);
    g.addColorStop(1, P.css.screenBg);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // scanlines
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 2);
    if (title) {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, W, 8);
      ctx.font = '800 ' + Math.round(W * 0.05) + 'px ' + FONT;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = color;
      ctx.fillText(title, W * 0.04, W * 0.05);
    }
    return { ctx, W, H };
  }
  function drawRam(v) {
    const d = ramDisplay;
    const { ctx, W, H } = screenBase(d, labels.ram || 'RAM', P.css.data);
    const top = W * 0.1;
    const rowH = (H - top - 18) / 8;
    ctx.textBaseline = 'middle';
    for (let a = 0; a < 16; a += 1) {
      const colX = a < 8 ? 18 : W / 2 + 6;
      const y = top + (a % 8) * rowH;
      const cell = v.mem[a];
      const cw = W / 2 - 24;
      const focus = v.focus && v.focus.addr === a;
      if (focus) {
        ctx.fillStyle = v.focus.mode === 'write' ? 'rgba(255,93,143,0.32)' : v.focus.mode === 'addr' ? 'rgba(255,159,28,0.3)' : 'rgba(20,184,216,0.32)';
        roundRect(ctx, colX, y + 3, cw, rowH - 6, 12);
        ctx.fill();
      }
      if (v.pc === a && !v.halted) {
        ctx.strokeStyle = P.css.addr;
        ctx.lineWidth = 5;
        roundRect(ctx, colX, y + 3, cw, rowH - 6, 12);
        ctx.stroke();
      }
      const kindColor = cell.kind === 'code' ? '#ffd27a' : cell.kind === 'empty' ? P.css.screenDim : '#8ff0ff';
      ctx.font = '800 ' + Math.round(rowH * 0.46) + 'px ' + MONO;
      ctx.textAlign = 'left';
      ctx.fillStyle = v.pc === a && !v.halted ? P.css.addr : P.css.screenDim;
      ctx.fillText(String(a).padStart(2, '0'), colX + 12, y + rowH / 2);
      ctx.font = '700 ' + Math.round(rowH * 0.36) + 'px ' + MONO;
      ctx.fillStyle = cell.kind === 'empty' ? 'rgba(141,155,196,0.6)' : 'rgba(234,242,255,0.72)';
      ctx.fillText(cell.bin, colX + cw * 0.17, y + rowH / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = kindColor;
      const meaning = cell.kind === 'code' ? cell.text : cell.kind === 'empty' ? '·' : String(cell.value);
      fitFont(ctx, meaning, cw * 0.36, Math.round(rowH * 0.5), 800, MONO);
      ctx.fillText(meaning, colX + cw - 10, y + rowH / 2);
    }
    d.tex.texture.needsUpdate = true;
  }
  function drawCu(v, livePhase) {
    const d = cuDisplay;
    const ph = livePhase || v.phase;
    const { ctx, W, H } = screenBase(d, labels.cu || 'CU', P.css.ctrl);
    ctx.textBaseline = 'middle';
    // PC
    ctx.textAlign = 'left';
    ctx.font = '800 46px ' + FONT;
    ctx.fillStyle = P.css.screenDim;
    ctx.fillText('PC', 40, 150);
    ctx.font = '800 120px ' + MONO;
    ctx.fillStyle = P.css.addr;
    ctx.fillText(String(v.pc).padStart(2, '0'), 40, 245);
    ctx.font = '700 34px ' + FONT;
    ctx.fillStyle = P.css.screenDim;
    ctx.fillText(labels.pcHint || 'next address', 40, 330);
    // IR
    ctx.font = '800 46px ' + FONT;
    ctx.fillStyle = P.css.screenDim;
    ctx.fillText('IR', 330, 150);
    ctx.fillStyle = P.css.screenInk;
    fitFont(ctx, v.irText, W - 370, 96, 800, MONO);
    ctx.fillText(v.irText, 330, 240);
    ctx.font = '700 44px ' + MONO;
    ctx.fillStyle = 'rgba(234,242,255,0.7)';
    ctx.fillText(v.irBin, 330, 330);
    // phase pills
    const names = labels.phases || {};
    const pw = (W - 80 - 40) / 3;
    PHASE_ORDER.forEach((p, i) => {
      const x = 40 + i * (pw + 20);
      const y = H - 150;
      const on = p === ph;
      roundRect(ctx, x, y, pw, 104, 52);
      ctx.fillStyle = on ? phaseColor(p) : 'rgba(255,255,255,0.06)';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = phaseColor(p);
      ctx.stroke();
      ctx.fillStyle = on ? '#10142a' : phaseColor(p);
      ctx.textAlign = 'center';
      fitFont(ctx, names[p] || p, pw - 30, 46);
      ctx.fillText(names[p] || p, x + pw / 2, y + 54);
    });
    if (v.halted) {
      ctx.textAlign = 'right';
      ctx.font = '800 44px ' + FONT;
      ctx.fillStyle = v.reason === 'halt' ? P.css.good : P.css.write;
      ctx.fillText(names.halted || 'HALT', W - 36, 52);
    }
    d.tex.texture.needsUpdate = true;
  }
  function drawReg(v) {
    const d = regDisplay;
    const { ctx, W, H } = screenBase(d, labels.reg || 'ACC', P.css.data);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = '800 170px ' + MONO;
    ctx.fillStyle = P.css.screenInk;
    ctx.fillText(String(v.acc), 44, H * 0.56);
    // binary beads row
    const bits = v.accBin.replace(' ', '');
    const bx = W * 0.47;
    const step = (W * 0.5) / 8;
    for (let k = 0; k < 8; k += 1) {
      const on = bits[k] === '1';
      ctx.beginPath();
      ctx.arc(bx + step * (k + 0.5), H * 0.46, step * 0.32, 0, Math.PI * 2);
      ctx.fillStyle = on ? P.css.data : 'rgba(255,255,255,0.08)';
      ctx.fill();
      ctx.font = '800 40px ' + MONO;
      ctx.textAlign = 'center';
      ctx.fillStyle = on ? '#10142a' : P.css.screenDim;
      ctx.fillText(bits[k], bx + step * (k + 0.5), H * 0.46 + 2);
      ctx.fillStyle = P.css.screenDim;
      ctx.font = '700 26px ' + MONO;
      ctx.fillText(String(128 >> k), bx + step * (k + 0.5), H * 0.66);
    }
    ctx.textAlign = 'right';
    ctx.font = '800 46px ' + FONT;
    ctx.fillStyle = v.z ? P.css.good : P.css.screenDim;
    ctx.fillText((labels.zFlag || 'Z') + ' = ' + (v.z ? 1 : 0), W - 40, H * 0.86);
    ctx.textAlign = 'left';
    ctx.fillStyle = P.css.screenDim;
    ctx.font = '700 36px ' + FONT;
    ctx.fillText(labels.zHint || '', 44, H * 0.86);
    d.tex.texture.needsUpdate = true;
  }
  function drawAlu(v) {
    const d = aluDisplay;
    const { ctx, W, H } = screenBase(d, null);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = '800 40px ' + FONT;
    ctx.fillStyle = P.css.data;
    ctx.fillText('ALU', 30, 44);
    ctx.textAlign = 'center';
    const txt = v.alu ? v.alu.x + ' ' + v.alu.op + ' ' + v.alu.y + ' = ' + v.alu.r : (labels.aluIdle || '— —');
    ctx.fillStyle = v.alu ? P.css.screenInk : P.css.screenDim;
    fitFont(ctx, txt, W - 120, v.alu ? 150 : 70, 800, v.alu ? MONO : FONT);
    ctx.fillText(txt, W / 2, H * 0.6);
    d.tex.texture.needsUpdate = true;
  }
  function drawOut(v) {
    const d = outDisplay;
    const { ctx, W, H } = screenBase(d, labels.out || 'OUT', P.css.good);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    const last = v.out.length ? v.out[v.out.length - 1] : null;
    if (last === null) {
      ctx.font = '800 64px ' + FONT;
      ctx.fillStyle = P.css.screenDim;
      ctx.fillText(labels.outEmpty || '…', W / 2, H * 0.5);
    } else {
      // seven-segment-ish glow
      ctx.shadowColor = P.css.good;
      ctx.shadowBlur = 40;
      ctx.font = '800 330px ' + MONO;
      ctx.fillStyle = P.css.good;
      ctx.fillText(String(last), W / 2, H * 0.52);
      ctx.shadowBlur = 0;
      if (v.halted && v.reason === 'halt' && v.program === 'countdown') {
        ctx.font = '800 80px ' + FONT;
        ctx.fillText('🚀', W * 0.86, H * 0.5);
      }
    }
    const hist = v.out.slice(-10).join('  ');
    ctx.font = '700 46px ' + MONO;
    ctx.fillStyle = P.css.screenDim;
    fitFont(ctx, hist, W - 60, 46, 700, MONO);
    ctx.fillText(hist, W / 2, H - 50);
    d.tex.texture.needsUpdate = true;
  }

  let livePhase = null;
  function redraw(force = false) {
    if (!view) return;
    const v = view;
    const sig = (o) => JSON.stringify(o);
    const ramSig = sig([v.mem.map((c) => c.value + c.kind), v.pc, v.halted, v.focus, labels.ram]);
    if (force || ramDisplay.sig !== ramSig) { ramDisplay.sig = ramSig; drawRam(v); }
    const cuSig = sig([v.pc, v.irText, v.phase, livePhase, v.halted, v.reason, labels.cu, labels.phases]);
    if (force || cuDisplay.sig !== cuSig) { cuDisplay.sig = cuSig; drawCu(v, livePhase); }
    const regSig = sig([v.acc, v.z, labels.reg, labels.zHint]);
    if (force || regDisplay.sig !== regSig) { regDisplay.sig = regSig; drawReg(v); }
    const aluSig = sig([v.alu, labels.aluIdle]);
    if (force || aluDisplay.sig !== aluSig) { aluDisplay.sig = aluSig; drawAlu(v); }
    const outSig = sig([v.out, v.halted, labels.out, labels.outEmpty]);
    if (force || outDisplay.sig !== outSig) { outDisplay.sig = outSig; drawOut(v); }
    v.mem.forEach((c, a) => {
      const k = c.kind + (force ? '!' : '');
      if (slots[a].kind !== k) { slots[a].kind = k; drawSlotNum(a, c.kind); }
    });
    // registers: beads + Z
    const bits = v.accBin.replace(' ', '');
    beads.forEach((b, k) => { b.goal = bits[k] === '1' ? 1 : 0; });
    pcGoal = v.halted ? -1 : v.pc;
    for (const s of slots) s.mode = null;
    if (v.focus && slots[v.focus.addr]) slots[v.focus.addr].mode = v.focus.mode;
  }
  function setMachine(v, lab) {
    wake();
    view = v;
    if (lab) labels = lab;
    redraw();
  }
  function setLabels(lab) {
    labels = lab;
    silkLabels = { addrBus: lab.addrBus, dataBus: lab.dataBus, ctrlBus: lab.ctrlBus, cuChip: lab.cuChip };
    drawSilk();
    drawSpreader();
    redraw(true);
  }

  // ------------------------------------------------------------ animation (wall-clock driven)
  const flash = { cu: 0, reg: 0, alu: 0, out: 0, ram: 0 };
  const target = { cu: 0, reg: 0, alu: 0, out: 0, ram: 0 };
  let anim = null;
  let timeScale = 1;
  const HOP = 0.95;
  function groupHops(hops) {
    const groups = [];
    for (const h of hops) {
      if (h.parallel && groups.length) groups[groups.length - 1].push(h);
      else groups.push([h]);
    }
    return groups;
  }
  function play(event, nextView) {
    wake();
    if (anim) finish();
    clockFlash = 1;
    return new Promise((resolve) => {
      if (!event) { setMachine(nextView); resolve(); return; }
      livePhase = event.phase;
      redraw();
      let groups = groupHops(event.hops || []);
      if (event.kind === 'decode') {
        groups = [event.targets.filter((t) => t !== 'cu').map((t) => ({ bus: 'ctrl', from: 'cu', to: t, text: event.text, signal: true }))];
        if (!groups[0].length) groups = [];
        flash.cu = 1;
        for (const t of event.targets) target[t] = 1;
      }
      anim = { groups, gi: -1, t: 0, dur: 0, event, nextView, resolve, tail: 0.18 };
      nextGroup();
    });
  }
  function nextGroup() {
    const a = anim;
    a.gi += 1;
    for (const p of packets) { p.g.visible = false; p.path = null; for (const tr of p.trail) tr.visible = false; }
    if (a.gi >= a.groups.length) { a.done = true; a.t = 0; a.dur = (a.groups.length ? 0.12 : 0.45) * timeScale; return; }
    const group = a.groups[a.gi];
    a.t = 0;
    a.dur = (group[0].bus === 'ctrl' ? 0.7 : HOP) * timeScale;
    group.forEach((h, i) => {
      const p = packets[i];
      if (!p) return;
      const pts = routeFor(h);
      p.path = roundedPath(pts, 0.25);
      p.hop = h;
      const color = h.write ? P.write : P[h.bus];
      p.mat.color.copy(color).lerp(new THREE.Color(0xffffff), 0.45);
      p.mat.emissive.copy(color);
      p.halo.material.color.copy(color);
      for (const tr of p.trail) tr.material.color.copy(color);
      drawLabel(p.label, h.text ?? '', '#' + color.getHexString());
      p.label.sprite.visible = !h.signal;
      p.core.scale.setScalar(h.signal ? 0.6 : 1);
      p.hist.length = 0;
      p.g.visible = true;
      busLevel[h.bus] = 1;
      if (h.bus === 'ctrl') ctrlLevel[h.to === 'cu' ? h.from : h.to] = 1;
      if (h.from === 'ram' && h.addr !== undefined) { slots[h.addr].mode = 'read'; slots[h.addr].flash = 1; }
      if (h.from === 'alu') { flash.alu = 1; aluBurst = 1; }
      if (h.from === 'reg') flash.reg = Math.max(flash.reg, 0.6);
      if (h.from === 'cu') flash.cu = Math.max(flash.cu, 0.6);
    });
  }
  function arrive(group) {
    for (const h of group) {
      if (h.to === 'ram' && h.addr !== undefined) {
        slots[h.addr].mode = h.bus === 'addr' ? 'addr' : h.write ? 'write' : 'read';
        slots[h.addr].flash = 1;
        if (h.write && view) {
          // the stored value shows up on the RAM screen the moment the packet lands
          setMachine(anim.nextView);
        }
      }
      if (h.to === 'alu') flash.alu = 1;
      if (h.to === 'reg') flash.reg = 1;
      if (h.to === 'out') { flash.out = 1; }
      if (h.to === 'cu') flash.cu = 1;
      if (h.bus === 'ctrl' && h.to !== 'cu') flash[h.to] = Math.max(flash[h.to], 0.8);
    }
  }
  let aluBurst = 0;
  function stepAnim(dt) {
    if (!anim) return false;
    let left = dt;
    for (let guard = 0; anim && guard < 12; guard += 1) {
      const a = anim;
      const room = Math.max(0, a.dur - a.t);
      const use = Math.min(left, room);
      stepAnimOnce(use);
      left -= use;
      if (anim !== a || left <= 1e-4) break;
      if (!a.done && a.t < a.dur) break;
    }
    return true;
  }
  function stepAnimOnce(dt) {
    const a = anim;
    if (!a) return false;
    a.t += dt;
    if (a.done) {
      if (a.t >= a.dur - 1e-6) finish();
      return true;
    }
    const group = a.groups[a.gi];
    const u = Math.min(1, a.t / Math.max(0.01, a.dur - 1e-6));
    const e = easeInOut(u);
    group.forEach((h, i) => {
      const p = packets[i];
      if (!p || !p.path) return;
      const pos = p.path.getPointAt(e);
      p.g.position.copy(pos);
      p.hist.unshift(pos.clone());
      if (p.hist.length > 12) p.hist.length = 12;
      p.trail.forEach((tr, j) => {
        const q = p.hist[(j + 1) * 2];
        tr.visible = Boolean(q) && !reduced;
        if (q) tr.position.copy(q);
      });
    });
    if (u >= 1) { arrive(group); nextGroup(); }
    return true;
  }
  function finish() {
    const a = anim;
    if (!a) return;
    anim = null;
    for (const p of packets) { p.g.visible = false; p.path = null; for (const tr of p.trail) tr.visible = false; }
    livePhase = null;
    for (const k of Object.keys(target)) target[k] = 0;
    setMachine(a.nextView);
    a.resolve();
  }
  function skip() { if (anim) finish(); }
  function setSpeed(level) {
    const scales = [1.7, 1.0, 0.62, 0.36, 0.16];
    timeScale = scales[Math.max(0, Math.min(4, (level | 0) - 1))] ?? 1;
  }
  const busy = () => Boolean(anim);

  // ------------------------------------------------------------ selection ring + celebration
  const selMat = new THREE.MeshBasicMaterial({ color: P.accent, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false });
  const selShape = new THREE.Shape();
  selShape.moveTo(-1, -1); selShape.lineTo(1, -1); selShape.lineTo(1, 1); selShape.lineTo(-1, 1); selShape.closePath();
  const selHole = new THREE.Path();
  selHole.moveTo(-0.94, -0.94); selHole.lineTo(-0.94, 0.94); selHole.lineTo(0.94, 0.94); selHole.lineTo(0.94, -0.94); selHole.closePath();
  selShape.holes.push(selHole);
  const selRing = new THREE.Mesh(new THREE.ShapeGeometry(selShape), selMat);
  selRing.rotation.x = -Math.PI / 2;
  selRing.visible = false;
  selRing.renderOrder = 3;
  scene.add(selRing);
  const SEL = {
    ram: [RAM_C, 2.75], cu: [CU_C, 2.1], reg: [REG_C, 1.9], alu: [ALU_C, 1.75], out: [OUT_C, 1.4], clock: [CLOCK_C, 0.7],
  };
  let selected = null;
  function setSelected(part) {
    wake();
    selected = SEL[part] ? part : null;
    selRing.visible = Boolean(selected);
    if (selected) {
      const [c, r] = SEL[selected];
      selRing.position.set(c.x, 0.04, c.z);
      selRing.scale.set(r, r, r);
    }
  }
  const SPARKS = 70;
  const sparkPos = new Float32Array(SPARKS * 3);
  const sparkVel = new Float32Array(SPARKS * 3);
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = new THREE.PointsMaterial({ size: 0.16, map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffffff, opacity: 0 });
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  sparks.frustumCulled = false;
  scene.add(sparks);
  let sparkLife = 0;
  function celebrate() {
    wake();
    const o = OUT_C.clone().add(V(0, 1.4, 0.2));
    for (let s = 0; s < SPARKS; s += 1) {
      sparkPos[s * 3] = o.x; sparkPos[s * 3 + 1] = o.y; sparkPos[s * 3 + 2] = o.z;
      const th = Math.random() * Math.PI * 2;
      const sp = 1.2 + Math.random() * 2.6;
      sparkVel[s * 3] = Math.cos(th) * sp;
      sparkVel[s * 3 + 1] = 1.5 + Math.random() * 3;
      sparkVel[s * 3 + 2] = Math.sin(th) * sp;
    }
    sparkGeo.attributes.position.needsUpdate = true;
    sparkMat.color.copy(P.good);
    sparkLife = 1;
    flash.out = 1;
  }

  // ------------------------------------------------------------ theme
  function applyTheme() {
    wake();
    readPalette();
    const cv = Object.assign(document.createElement('canvas'), { width: 16, height: 512 });
    const ctx = cv.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, cssVar('--scene-a'));
    g.addColorStop(0.55, cssVar('--scene-b'));
    g.addColorStop(1, cssVar('--scene-c'));
    ctx.fillStyle = isDark() ? '#1a1410' : '#6b5340';
    ctx.fillRect(0, 0, 16, 512);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    if (scene.background?.isTexture) scene.background.dispose();
    scene.background = tex;
    scene.fog.color.set(cssVar('--scene-c'));
    const dark = isDark();
    shadowMat.opacity = parseFloat(cssVar('--scene-shadow')) || 0.26;
    pedestalMat.color.set(isDark() ? 0x16382c : 0x1e4a3a);
    pedTopMat.color.set(isDark() ? 0x1a4032 : 0x245744);
    pcbMat.color.set(0x0c241c);
    metalMat.color.copy(P.metal);
    goldMat.color.copy(P.gold);
    copperMat.color.copy(P.copper);
    dimmMat.color.set(dark ? 0x1f5a52 : 0x2f7d5b);
    cuMat.color.copy(P.chip);
    spreaderMat.color.set(dark ? 0x9aa3ba : 0xffffff);
    regBase.material.color.copy(P.chip);
    aluBase.material.color.copy(P.chip);
    for (const s of slots) s.mat.color.set(0x15181d);
    for (const k of ['addr', 'data']) busMats[k].emissive.copy(P[k]);
    for (const m of Object.values(ctrlMats)) m.emissive.copy(P.ctrl);
    pcConeMat.color.copy(P.addr); pcConeMat.emissive.copy(P.addr);
    pcGlow.material.color.copy(P.addr);
    clockGlow.material.color.copy(P.addr);
    clockLedMat.emissive.copy(P.addr);
    aluMat.color.copy(P.data); aluMat.emissive.copy(P.data);
    aluCoreMat.emissive.copy(P.data);
    aluGlow.material.color.copy(P.data);
    regGlow.material.color.copy(P.data);
    capsuleMat.emissive.copy(P.data);
    zMat.emissive.copy(P.good);
    outGlow.material.color.copy(P.good);
    cuGlow.material.color.copy(P.ctrl);
    selMat.color.copy(P.accent);
    for (const b of beads) { b.mat.emissive.copy(P.data); }
    phaseArcs.forEach((a) => { a.mat.emissive.copy(a.ph === 'fetch' ? P.addr : a.ph === 'decode' ? P.ctrl : P.data); });
    for (const m of glowMats) {
      m.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
      m.needsUpdate = true;
    }
    hemi.intensity = dark ? 0.55 : 0.9;
    key.intensity = dark ? 1.5 : 2.1;
    renderer.toneMappingExposure = dark ? 1.0 : 1.02;
    drawSilk();
    drawSpreader();
    renderer.shadowMap.needsUpdate = true;
    for (const s of slots) s.kind = null;
    redraw(true);
  }

  // ------------------------------------------------------------ camera, controls, picking
  const look = new THREE.Vector3(0, 0.6, 0.2);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.09;
  controls.enablePan = false;
  controls.rotateSpeed = 0.7;
  controls.zoomSpeed = 0.8;
  controls.minPolarAngle = 0.12;
  controls.maxPolarAngle = Math.PI / 2 - 0.12;
  controls.minAzimuthAngle = -1.3;
  controls.maxAzimuthAngle = 1.3;
  controls.target.copy(look);
  let inset = 0;
  let insetY = 0;
  let reserveTop = 0;
  let reserveBottom = 0;
  let fit = 20;
  let goal = null;
  let viewName = 'front';
  const portrait = () => innerWidth / Math.max(1, innerHeight) < 0.9;
  const probeCam = new THREE.PerspectiveCamera(36, 1, 0.1, 200);
  function framePoints() {
    const pts = [];
    const m = portrait() ? 0.1 : 0.4;
    for (const x of [BOARD.x0 - m, BOARD.x1 + m]) for (const z of [BOARD.z0 - m, BOARD.z1 + m]) pts.push(V(x, -0.3, z));
    for (const d of [ramDisplay, cuDisplay, regDisplay]) {
      for (const sx of [-1, 1]) pts.push(d.holder.localToWorld(V((sx * d.w) / 2, d.h + 0.1, 0)));
    }
    pts.push(outDisplay.holder.localToWorld(V(outDisplay.w / 2, outDisplay.h + 0.1, 0)));
    return pts;
  }
  function fitRadius(v = VIEWS.front) {
    const freeW = Math.max(1, innerWidth - inset * 2);
    const freeH = Math.max(1, innerHeight - reserveTop - reserveBottom);
    const tFull = Math.tan(THREE.MathUtils.degToRad(18));
    probeCam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(tFull * (freeH / Math.max(1, innerHeight))));
    probeCam.aspect = freeW / freeH;
    probeCam.updateProjectionMatrix();
    scene.updateMatrixWorld();
    const pts = framePoints();
    const box = new THREE.Box3().setFromPoints(pts);
    box.getCenter(look);
    look.y = Math.min(look.y, 1.0);
    const fits = (r) => {
      const cp = Math.cos(v.pitch);
      probeCam.position.set(look.x + Math.sin(v.yaw) * cp * r, look.y + Math.sin(v.pitch) * r, look.z + Math.cos(v.yaw) * cp * r);
      probeCam.lookAt(look);
      probeCam.updateMatrixWorld();
      const q = new THREE.Vector3();
      for (const p of pts) {
        q.copy(p).project(probeCam);
        if (Math.abs(q.x) > 0.97 || Math.abs(q.y) > 0.95 || q.z > 1) return false;
      }
      return true;
    };
    let lo = 4;
    let hi = 120;
    for (let k = 0; k < 24; k += 1) {
      const mid = (lo + hi) / 2;
      if (fits(mid)) hi = mid; else lo = mid;
    }
    return hi;
  }
  function refit() {
    const before = fit;
    fit = fitRadius(VIEWS.front);
    controls.minDistance = fit * 0.35;
    controls.maxDistance = fit * 1.6;
    if (!goal && before > 0) {
      const off = camera.position.clone().sub(controls.target);
      const ratio = fit / before;
      controls.target.copy(look);
      camera.position.copy(look).add(off.multiplyScalar(ratio));
    }
  }
  function placeFromSpherical(yaw, pitch, radius) {
    const cp = Math.cos(pitch);
    camera.position.set(look.x + Math.sin(yaw) * cp * radius, look.y + Math.sin(pitch) * radius, look.z + Math.cos(yaw) * cp * radius);
    camera.lookAt(look);
  }
  function currentSpherical() {
    const off = camera.position.clone().sub(look);
    const radius = off.length();
    return { yaw: Math.atan2(off.x, off.z), pitch: Math.asin(off.y / Math.max(1e-6, radius)), radius };
  }
  function applyViewOffset() {
    const w = innerWidth;
    const h = innerHeight;
    if (inset > 0 || insetY !== 0) camera.setViewOffset(w, h, inset, insetY, w, h);
    else camera.clearViewOffset();
  }
  let lastW = 0;
  let lastH = 0;
  function resize() {
    wake();
    if (innerWidth === lastW && innerHeight === lastH) return;
    lastW = innerWidth;
    lastH = innerHeight;
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / Math.max(1, innerHeight);
    refit();
    applyViewOffset();
    camera.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate = true;
  }
  function setInset(px, top = 0, bottom = 0) {
    wake();
    inset = Math.max(0, px || 0);
    reserveTop = Math.max(0, top || 0);
    reserveBottom = Math.max(0, bottom || 0);
    const yc = reserveTop + (innerHeight - reserveTop - reserveBottom) / 2;
    insetY = Math.round(innerHeight / 2 - yc);
    refit();
    applyViewOffset();
    camera.updateProjectionMatrix();
  }
  function setView(name) {
    const v = VIEWS[name] ?? VIEWS.front;
    viewName = VIEWS[name] ? name : 'front';
    wake();
    const r = name === 'front' ? fit : fitRadius(v) * v.zoom;
    goal = { from: currentSpherical(), yaw: v.yaw, pitch: v.pitch, radius: r, t: 0 };
  }
  controls.addEventListener('start', () => { goal = null; wake(); onFirstInteract?.(); });
  // camera motion is detected in the loop (damping fires 'change' every frame)

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pickAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(pickables, false);
    return hits.length ? hits[0].object.userData.part : null;
  }
  let down = null;
  canvas.addEventListener('pointerdown', (e) => {
    wake();
    onFirstInteract?.();
    down = { x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || down.id !== e.pointerId) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    if (moved > 7) return;
    onPick?.(pickAt(e.clientX, e.clientY));
  });
  let lastHover = 0;
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || down) return;
    const now = performance.now();
    if (now - lastHover < 80) return;
    lastHover = now;
    canvas.style.cursor = pickAt(e.clientX, e.clientY) ? 'pointer' : '';
  });

  // ------------------------------------------------------------ loop
  let lastActive = performance.now();
  const lastTarget = new THREE.Vector3(1e9, 1e9, 1e9);
  const lastCam = new THREE.Vector3(1e9, 1e9, 1e9);
  function wake() { lastActive = performance.now(); }
  addEventListener('resize', resize);
  applyTheme();
  resize();
  fit = fitRadius();
  placeFromSpherical(VIEWS.front.yaw, VIEWS.front.pitch, fit);
  controls.update();

  let raf = 0;
  let last = performance.now();
  let frames = 0;
  let renders = 0;
  const approach = (cur, goalV, k) => cur + (goalV - cur) * k;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const rawDt = (now - last) / 1000;
    const dt = Math.min(0.05, Math.max(0, rawDt));
    last = now;
    frames += 1;
    // animations run on wall-clock time so slow software rendering never stretches a step
    let moving = stepAnim(Math.min(1.5, Math.max(0, rawDt)));
    const k = Math.min(1, dt * 8);
    const dark = isDark();
    // bus glow
    for (const b of ['addr', 'data']) {
      busLevel[b] = Math.max(0, busLevel[b] - dt * 1.4);
      busMats[b].emissiveIntensity = (dark ? 0.75 : 0.45) + busLevel[b] * 2.2;
      if (busLevel[b] > 0) moving = true;
    }
    for (const [t, m] of Object.entries(ctrlMats)) {
      ctrlLevel[t] = Math.max(0, ctrlLevel[t] - dt * 1.2);
      m.emissiveIntensity = (dark ? 0.6 : 0.35) + ctrlLevel[t] * 2.4;
      if (ctrlLevel[t] > 0) moving = true;
    }
    // module flashes
    for (const key2 of Object.keys(flash)) {
      if (flash[key2] > 0) { flash[key2] = Math.max(0, flash[key2] - dt * 1.6); moving = true; }
    }
    const on = (p) => Math.max(flash[p], target[p] * 0.45);
    cuGlow.material.opacity = on('cu') * (dark ? 0.9 : 0.55);
    cuMat.emissive.copy(P.ctrl);
    cuMat.emissiveIntensity = on('cu') * 0.5;
    regGlow.material.opacity = on('reg') * (dark ? 0.85 : 0.5);
    capsuleMat.emissiveIntensity = 0.06 + on('reg') * 0.6;
    aluGlow.material.opacity = on('alu') * (dark ? 0.95 : 0.6);
    aluMat.emissiveIntensity = (dark ? 0.25 : 0.1) + on('alu') * 0.9;
    aluCoreMat.emissiveIntensity = 0.5 + on('alu') * 3;
    if (aluBurst > 0) { aluBurst = Math.max(0, aluBurst - dt * 2); aluCore.scale.setScalar(1 + aluBurst * 0.8); moving = true; }
    if (!reduced) aluCore.rotation.y = now * 0.0012;
    outGlow.material.opacity = on('out') * (dark ? 0.9 : 0.5);
    // phase ring
    const ph = livePhase || (view && !view.halted ? view.phase : null);
    phaseArcs.forEach((a) => {
      const goalL = a.ph === ph ? (livePhase ? 2.6 : 1.4) : 0.18;
      if (Math.abs(goalL - a.level) > 0.01) { a.level = approach(a.level, goalL, k); moving = true; }
      a.mat.emissiveIntensity = a.level * (dark ? 1.2 : 0.9);
    });
    // clock crystal tick
    if (clockFlash > 0) { clockFlash = Math.max(0, clockFlash - dt * 2.5); moving = true; }
    clockLedMat.emissiveIntensity = 0.25 + clockFlash * 3;
    clockGlow.material.opacity = clockFlash * 0.9;
    // RAM slots
    slots.forEach((s) => {
      if (s.flash > 0) { s.flash = Math.max(0, s.flash - dt * 1.2); moving = true; }
      const c = s.mode === 'addr' ? P.addr : s.mode === 'write' ? P.write : P.data;
      const lvl = (s.mode ? 0.55 : 0) + s.flash * 0.9;
      s.mat.emissive.copy(c);
      s.mat.emissiveIntensity = lvl;
      s.led.material.emissive.copy(c);
      s.led.material.emissiveIntensity = lvl > 0 ? 1.5 + s.flash * 2 : 0;
      s.halo.visible = lvl > 0.05;
      s.halo.material.color.copy(c);
      s.halo.material.opacity = Math.min(1, lvl) * (dark ? 0.9 : 0.6);
    });
    const lit = slots.find((s) => s.mode || s.flash > 0.05);
    if (lit) {
      dataBar.visible = true;
      dataBar.position.set(lit.x, 1.42, lit.z);
      dataBarMat.opacity = 0.42;
      dataBarMat.color.copy(lit.mode === 'write' ? P.write : lit.mode === 'addr' ? P.addr : P.data);
    } else {
      dataBar.visible = false;
    }
    // PC pointer glides between slots (and hides when halted)
    if (pcGoal >= 0 && slots[pcGoal]) {
      const tgt = ramGroup.localToWorld(V(slots[pcGoal].x, 1.55, slots[pcGoal].z + 0.1));
      if (pcMarker.position.distanceTo(tgt) > 0.002) { pcMarker.position.lerp(tgt, Math.min(1, dt * 6)); moving = true; }
      pcMarker.visible = true;
      if (!reduced) pcCone.position.y = Math.sin(now * 0.004) * 0.06;
    } else pcMarker.visible = false;
    pcShown = pcGoal;
    // register beads
    beads.forEach((b) => {
      if (Math.abs(b.goal - b.on) > 0.01) { b.on = approach(b.on, b.goal, k); moving = true; }
      b.mat.emissiveIntensity = b.on * (dark ? 2.4 : 1.6);
      b.mat.color.copy(P.ledOff).lerp(P.data, b.on);
    });
    const zGoal = view && view.z ? 1 : 0;
    if (Math.abs(zGoal - zOn) > 0.01) { zOn = approach(zOn, zGoal, k); moving = true; }
    zMat.emissiveIntensity = zOn * 2.2;
    zMat.color.copy(P.ledOff).lerp(P.good, zOn);
    // selection ring pulse
    if (selRing.visible && !reduced) selMat.opacity = 0.65 + Math.sin(now * 0.006) * 0.25;
    if (sparkLife > 0) {
      sparkLife = Math.max(0, sparkLife - dt * 0.8);
      for (let s = 0; s < SPARKS; s += 1) {
        sparkVel[s * 3 + 1] -= dt * 4;
        sparkPos[s * 3] += sparkVel[s * 3] * dt;
        sparkPos[s * 3 + 1] += sparkVel[s * 3 + 1] * dt;
        sparkPos[s * 3 + 2] += sparkVel[s * 3 + 2] * dt;
      }
      sparkGeo.attributes.position.needsUpdate = true;
      sparkMat.opacity = sparkLife;
      moving = true;
    }
    if (goal) {
      goal.t = Math.min(1, goal.t + Math.min(0.25, Math.max(0, rawDt)) * 1.6);
      const e = easeInOut(goal.t);
      const f = goal.from;
      placeFromSpherical(f.yaw + (goal.yaw - f.yaw) * e, f.pitch + (goal.pitch - f.pitch) * e, f.radius + (goal.radius - f.radius) * e);
      if (goal.t >= 1) goal = null;
      moving = true;
    }
    controls.update();
    // damping keeps nudging the camera by ever smaller amounts; ignore those so the idle throttle can kick in
    const settled = controls.target.distanceTo(lastTarget) < 1e-4 && camera.position.distanceTo(lastCam) < 1e-4;
    lastTarget.copy(controls.target);
    lastCam.copy(camera.position);
    if (!settled) wake();
    if (moving) wake();
    // idle: only the PC arrow bobs and the ALU core spins — draw at a third of the rate to spare the battery
    if (now - lastActive > 2500 && frames % 3) return;
    renderer.render(scene, camera);
    renders += 1;
  }
  raf = requestAnimationFrame(loop);

  const PART_POS = { ram: () => slotPos(5), cu: () => V(CU_C.x, 0.45, CU_C.z), reg: () => V(REG_C.x - 0.4, 0.55, REG_C.z), alu: () => V(ALU_C.x, 0.45, ALU_C.z + 0.1), out: () => outDisplay.screen.localToWorld(V(0, 0, 0)), clock: () => V(CLOCK_C.x, 0.25, CLOCK_C.z) };
  return {
    setMachine,
    setLabels,
    play,
    skip,
    busy,
    setSpeed,
    setSelected,
    celebrate,
    setView,
    setInset,
    applyTheme,
    resize,
    get view() { return viewName; },
    get frames() { return frames; },
    get renders() { return renders; },
    // screen position of a module (for tests / hints)
    partScreen(part) {
      const f = PART_POS[part];
      if (!f) return null;
      const v = f().project(camera);
      const rect = canvas.getBoundingClientRect();
      return { x: rect.left + ((v.x + 1) / 2) * rect.width, y: rect.top + ((1 - v.y) / 2) * rect.height };
    },
    pickAt,
    dispose() {
      cancelAnimationFrame(raf);
      controls.dispose();
      renderer.dispose();
    },
  };
}
