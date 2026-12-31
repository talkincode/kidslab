// Full-screen Three.js 3D IoT Sensor Signal-Chain Workbench
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { V_REF, evaluateSignalChain, generateWaveformSamples } from './model.mjs';

const CAMERA_PRESETS = {
  overview: { pos: [1.95, 5.7, 12.15], target: [1.72, 0.58, 0.05] },
  sensor:   { pos: [-0.35, 2.85, 3.85], target: [-1.55, 0.95, 0.0] },
  adc:      { pos: [2.35, 2.75, 3.85], target: [1.65, 0.95, 0.0] },
  actuator: { pos: [5.35, 2.95, 4.05], target: [4.65, 0.95, 0.0] },
};

// Portrait phones: pull back and lift so the four-stage chain stays inside the narrow frame.
const PORTRAIT_CAMERAS = {
  overview: { pos: [0.0, 7.4, 16.8], target: [0.0, 0.35, 0.15] },
  sensor:   { pos: [-1.15, 4.6, 6.4], target: [-1.55, 0.9, 0.0] },
  adc:      { pos: [1.65, 4.5, 6.6], target: [1.65, 0.9, 0.0] },
  actuator: { pos: [4.65, 4.8, 6.8], target: [4.65, 0.9, 0.0] },
};

function isPortrait() {
  return window.innerWidth / Math.max(1, window.innerHeight) < 0.85;
}

function cameraMap() {
  return isPortrait() ? PORTRAIT_CAMERAS : CAMERA_PRESETS;
}

const STAGE_X = {
  stimulus: -4.65,
  sensor: -1.55,
  adc: 1.65,
  actuator: 4.65,
};

function createStageBadgeTexture(title, accent) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e7eef2';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, 252, 60);
  ctx.fillStyle = '#334155';
  ctx.fillRect(10, 12, 6, 40);
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 24px ui-sans-serif, system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 28, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


// ---------------------------------------------------------------------------
// 写实程序化贴图：木桌、防静电垫、模块 PCB、金属网、LDR 光敏面
// ---------------------------------------------------------------------------
function canvas2d(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function toTexture(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function makeWoodTexture() {
  const [c, ctx] = canvas2d(1024, 1024);
  ctx.fillStyle = '#7a5436';
  ctx.fillRect(0, 0, 1024, 1024);
  // 木板分缝
  const plank = 128;
  for (let p = 0; p < 1024 / plank; p++) {
    const tone = 0.9 + ((p * 37) % 5) * 0.045;
    ctx.fillStyle = `rgb(${Math.round(128 * tone)}, ${Math.round(86 * tone)}, ${Math.round(52 * tone)})`;
    ctx.fillRect(0, p * plank, 1024, plank);
    // 木纹
    for (let k = 0; k < 46; k++) {
      const y0 = p * plank + ((k * 29 + p * 13) % plank);
      ctx.strokeStyle = k % 3 === 0 ? 'rgba(60,34,16,0.28)' : 'rgba(190,140,90,0.16)';
      ctx.lineWidth = 1 + (k % 3) * 0.6;
      ctx.beginPath();
      for (let x = 0; x <= 1024; x += 16) {
        const y = y0 + Math.sin(x * 0.012 + k * 1.7 + p) * 3.2 + Math.sin(x * 0.041 + k) * 1.1;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // 少量木节
    if (p % 3 === 1) {
      const kx = 180 + p * 110;
      const ky = p * plank + 60;
      for (let r = 16; r > 2; r -= 3) {
        ctx.strokeStyle = 'rgba(62,34,16,0.35)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(kx, ky, r * 1.8, r * 0.8, 0.1, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(28,16,8,0.75)';
    ctx.fillRect(0, p * plank, 1024, 3);
    ctx.fillStyle = 'rgba(255,220,170,0.12)';
    ctx.fillRect(0, p * plank + 3, 1024, 2);
  }
  for (let i = 0; i < 9000; i++) {
    const x = (i * 97.3) % 1024;
    const y = (i * 57.1) % 1024;
    ctx.fillStyle = i % 2 ? 'rgba(255,230,190,0.035)' : 'rgba(40,20,8,0.05)';
    ctx.fillRect(x, y, 2, 1);
  }
  const tex = toTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.2, 2.2);
  return tex;
}

function makeEsdMatTexture() {
  const [c, ctx] = canvas2d(1024, 512);
  ctx.fillStyle = '#232826';
  ctx.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 26000; i++) {
    const x = (i * 73.31) % 1024;
    const y = (i * 41.77) % 512;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.07)';
    ctx.fillRect(x, y, 2, 2);
  }
  const grad = ctx.createRadialGradient(512, 240, 60, 512, 256, 620);
  grad.addColorStop(0, 'rgba(255,255,255,0.07)');
  grad.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);
  ctx.strokeStyle = 'rgba(220,232,240,0.22)';
  ctx.lineWidth = 3;
  ctx.strokeRect(16, 16, 992, 480);
  ctx.fillStyle = 'rgba(214,226,236,0.42)';
  ctx.font = '600 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('ESD SAFE', 36, 46);
  ctx.textAlign = 'right';
  ctx.fillText('ANTI-STATIC MAT', 990, 492);
  return toTexture(c);
}

const SOLDER_MASKS = {
  blue: ['#1d5aa8', '#174a8c', '#123c74'],
  purple: ['#4b2a86', '#3f2274', '#341b62'],
  green: ['#0f5a3c', '#0c4c33', '#0a3f2b'],
  black: ['#171b21', '#12161b', '#0e1116'],
};

/**
 * 程序化模块 PCB 贴图。坐标用 0..1 归一化（u 沿板长 x，v 沿板宽 z）。
 * spec: { mask, w, h, traces:[[u,v]...][], labels:[{t,u,v,s,rot}], pads:[{u,v,r}], vias, resistors, caps, holes }
 */
function makeModulePcbMaps(spec, software) {
  const W = spec.w || 512;
  const H = spec.h || 256;
  const [color, ctx] = canvas2d(W, H);
  const [height, hx] = canvas2d(W, H);
  const pal = SOLDER_MASKS[spec.mask] || SOLDER_MASKS.blue;
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, pal[0]);
  g.addColorStop(0.55, pal[1]);
  g.addColorStop(1, pal[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  hx.fillStyle = '#808080';
  hx.fillRect(0, 0, W, H);

  // 玻纤纹理
  for (let i = 0; i < W; i += 6) {
    ctx.fillStyle = 'rgba(255,255,255,0.022)';
    ctx.fillRect(i, 0, 2, H);
  }
  for (let i = 0; i < H; i += 6) {
    ctx.fillStyle = 'rgba(255,255,255,0.018)';
    ctx.fillRect(0, i, W, 2);
  }
  for (let i = 0; i < 1400; i++) {
    const x = (i * 97.13) % W;
    const y = (i * 53.71) % H;
    ctx.fillStyle = i % 3 ? 'rgba(200,220,255,0.03)' : 'rgba(0,0,0,0.07)';
    ctx.fillRect(x, y, 2, 2);
  }

  const traces = spec.traces || [];
  const stroke = (c, style, widthAdd) => {
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = style;
    traces.forEach((pts) => {
      c.lineWidth = Math.max(1.5, W * 0.011) + widthAdd;
      c.beginPath();
      pts.forEach(([u, v], i) => (i ? c.lineTo(u * W, v * H) : c.moveTo(u * W, v * H)));
      c.stroke();
    });
  };
  // 走线在阻焊下呈略亮的铜色
  stroke(ctx, 'rgba(255,255,255,0.10)', 2.5);
  stroke(ctx, 'rgba(120,200,255,0.10)', 0);
  stroke(hx, '#a4a4a4', 1.5);

  // 过孔
  (spec.vias || []).forEach(([u, v]) => {
    const x = u * W, y = v * H, r = W * 0.012;
    ctx.fillStyle = '#c9a24e';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#07090c';
    ctx.beginPath(); ctx.arc(x, y, r * 0.45, 0, Math.PI * 2); ctx.fill();
  });

  const goldPad = (x, y, r, square = false) => {
    const pg = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r);
    pg.addColorStop(0, '#f8e2a0');
    pg.addColorStop(0.55, '#d8b252');
    pg.addColorStop(1, '#9a7726');
    ctx.fillStyle = pg;
    if (square) ctx.fillRect(x - r, y - r * 0.8, r * 2, r * 1.6);
    else { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
    hx.fillStyle = '#b4b4b4';
    hx.beginPath(); hx.arc(x, y, r, 0, Math.PI * 2); hx.fill();
  };

  (spec.pads || []).forEach((p) => {
    const x = p.u * W, y = p.v * H, r = (p.r || 0.035) * W;
    goldPad(x, y, r, p.square);
    if (!p.square) {
      ctx.fillStyle = '#0a0c10';
      ctx.beginPath(); ctx.arc(x, y, r * 0.42, 0, Math.PI * 2); ctx.fill();
      hx.fillStyle = '#404040';
      hx.beginPath(); hx.arc(x, y, r * 0.42, 0, Math.PI * 2); hx.fill();
    }
  });

  // 安装孔
  (spec.holes || []).forEach(([u, v]) => {
    const x = u * W, y = v * H, r = W * 0.04;
    goldPad(x, y, r);
    ctx.fillStyle = '#06080b';
    ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, Math.PI * 2); ctx.fill();
  });

  // 贴片电阻 / 电容（直接画在贴图上，省几何）
  const smd = (u, v, horiz, kind, code) => {
    const x = u * W, y = v * H;
    const L = W * 0.05, T = W * 0.026;
    ctx.save();
    ctx.translate(x, y);
    if (!horiz) ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#c9ced6';
    ctx.fillRect(-L / 2, -T / 2, L * 0.22, T);
    ctx.fillRect(L / 2 - L * 0.22, -T / 2, L * 0.22, T);
    if (kind === 'r') {
      ctx.fillStyle = '#141414';
      ctx.fillRect(-L * 0.28, -T * 0.52, L * 0.56, T * 1.04);
      if (code) {
        ctx.fillStyle = '#e8e8e8';
        ctx.font = `bold ${Math.round(T * 0.7)}px ui-monospace, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(code, 0, 1);
      }
    } else {
      const cg = ctx.createLinearGradient(0, -T / 2, 0, T / 2);
      cg.addColorStop(0, '#c9a066');
      cg.addColorStop(0.5, '#b98a4e');
      cg.addColorStop(1, '#8d6536');
      ctx.fillStyle = cg;
      ctx.fillRect(-L * 0.28, -T * 0.52, L * 0.56, T * 1.04);
    }
    ctx.restore();
    hx.save();
    hx.translate(x, y);
    if (!horiz) hx.rotate(Math.PI / 2);
    hx.fillStyle = '#d0d0d0';
    hx.fillRect(-L / 2, -T * 0.55, L, T * 1.1);
    hx.restore();
  };
  (spec.resistors || []).forEach(([u, v, horiz, code]) => smd(u, v, horiz, 'r', code));
  (spec.caps || []).forEach(([u, v, horiz]) => smd(u, v, horiz, 'c'));

  // 丝印（画布先左右镜像，配合贴图 180° 旋转后顶面文字方向正确）
  ctx.save();
  ctx.translate(W, H);
  ctx.rotate(Math.PI);
  (spec.labels || []).forEach((l) => {
    ctx.save();
    ctx.translate(l.u * W, l.v * H);
    if (l.rot) ctx.rotate(l.rot);
    ctx.fillStyle = l.color || 'rgba(240,242,236,0.9)';
    ctx.font = `${l.bold ? 'bold ' : '600 '}${Math.round((l.s || 0.07) * H)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.textAlign = l.align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(l.t, 0, 0);
    ctx.restore();
  });
  ctx.restore();
  (spec.outlines || []).forEach(([u, v, w, h]) => {
    ctx.strokeStyle = 'rgba(240,242,236,0.72)';
    ctx.lineWidth = Math.max(1.5, W * 0.004);
    ctx.strokeRect(u * W, v * H, w * W, h * H);
  });
  // 板边露铜/基材细线
  ctx.strokeStyle = 'rgba(214,180,110,0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, W - 2, H - 2);

  let normalMap = null;
  if (!software) {
    const [nc, nctx] = canvas2d(W, H);
    const src = hx.getImageData(0, 0, W, H).data;
    const out = nctx.createImageData(W, H);
    const hAt = (x, y) => src[(Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))) * 4] / 255;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const dx = (hAt(x + 1, y) - hAt(x - 1, y)) * 2.2;
        const dy = (hAt(x, y + 1) - hAt(x, y - 1)) * 2.2;
        const len = Math.hypot(dx, dy, 1);
        const i = (y * W + x) * 4;
        out.data[i] = ((-dx / len) * 0.5 + 0.5) * 255;
        out.data[i + 1] = ((dy / len) * 0.5 + 0.5) * 255;
        out.data[i + 2] = (1 / len) * 0.5 * 255 + 127;
        out.data[i + 3] = 255;
      }
    }
    nctx.putImageData(out, 0, 0);
    normalMap = toTexture(nc, false);
  }
  const map = toTexture(color, true);
  // BoxGeometry 顶面 / -x 面的 UV 会让文字左右镜像，这里预先翻转贴图
  for (const t of [map, normalMap]) {
    if (!t) continue;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(-1, -1);
    t.offset.set(1, 1);
  }
  return { map, normalMap };
}

function makeLdrFaceTexture() {
  const [c, ctx] = canvas2d(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  const g = ctx.createRadialGradient(110, 100, 10, 128, 128, 126);
  g.addColorStop(0, '#f3d7a4');
  g.addColorStop(0.7, '#e2b978');
  g.addColorStop(1, '#b98a4c');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(128, 128, 124, 0, Math.PI * 2); ctx.fill();
  // 蛇形电极：两组梳齿交错
  ctx.lineWidth = 9;
  ctx.lineCap = 'butt';
  const top = 52, bot = 204, left = 50, right = 206;
  ctx.strokeStyle = '#c4621a';
  // 左电极主干
  ctx.beginPath(); ctx.moveTo(left, top - 8); ctx.lineTo(left, bot + 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(right, top - 8); ctx.lineTo(right, bot + 8); ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const y = top + i * ((bot - top) / 6);
    ctx.beginPath();
    if (i % 2 === 0) { ctx.moveTo(left, y); ctx.lineTo(right - 16, y); }
    else { ctx.moveTo(right, y); ctx.lineTo(left + 16, y); }
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,190,110,0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const y = top + i * ((bot - top) / 6) - 2;
    ctx.beginPath();
    if (i % 2 === 0) { ctx.moveTo(left, y); ctx.lineTo(right - 16, y); }
    else { ctx.moveTo(right, y); ctx.lineTo(left + 16, y); }
    ctx.stroke();
  }
  // 环氧涂层高光
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.ellipse(96, 84, 46, 22, -0.5, 0, Math.PI * 2); ctx.fill();
  return toTexture(c);
}

function makeMeshTexture(repeatX = 10, repeatY = 4, wire = 'rgba(226,232,238,0.95)') {
  const [c, ctx] = canvas2d(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = wire;
  ctx.lineWidth = 3.2;
  for (let i = 0; i <= 128; i += 16) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 128); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(128, i); ctx.stroke();
  }
  const tex = toTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

function makeContactShadow(w, d, opacity = 0.38) {
  const [c, ctx] = canvas2d(128, 128);
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  g.addColorStop(0, `rgba(0,0,0,${opacity})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: toTexture(c, false), transparent: true, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

function makeBeamTexture() {
  const [c, ctx] = canvas2d(64, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255,236,170,0.95)');
  g.addColorStop(0.45, 'rgba(255,214,120,0.45)');
  g.addColorStop(1, 'rgba(255,200,90,0.05)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 256);
  // 横向柔边
  const side = ctx.createLinearGradient(0, 0, 64, 0);
  side.addColorStop(0, 'rgba(0,0,0,1)');
  side.addColorStop(0.25, 'rgba(0,0,0,0)');
  side.addColorStop(0.75, 'rgba(0,0,0,0)');
  side.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = side;
  ctx.fillRect(0, 0, 64, 256);
  return toTexture(c);
}
export function createScene(canvas, { onSelectStage }) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });

  const gl = renderer.getContext();
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const rendererName = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : String(gl.getParameter(gl.RENDERER) || '');
  const isSoftware = /swiftshader|llvmpipe|software|mesa/i.test(rendererName);

  const dpr = isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.28;
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();

  let pmremGen = null;
  if (!isSoftware) {
    pmremGen = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGen.fromScene(new RoomEnvironment(), 0.04).texture;
  }

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 120);
  const initCam = cameraMap().overview;
  camera.position.set(...initCam.pos);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 2.6;
  controls.maxDistance = 46;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.target.set(...initCam.target);

  // Camera transition state
  const camGoal = {
    active: false,
    pos: new THREE.Vector3(...initCam.pos),
    target: new THREE.Vector3(...initCam.target),
  };
  controls.addEventListener('start', () => {
    camGoal.active = false;
  });

  // Lights
  const hemiLight = new THREE.HemisphereLight(0xfff4e4, 0x6b5340, 1.45);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
  keyLight.position.set(6, 11, 8);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
  rimLight.position.set(-8, 6, -7);
  scene.add(rimLight);

  const warmFill = new THREE.PointLight(0xfbbf24, 0.5, 14);
  warmFill.position.set(-4.6, 3.2, 2.0);
  scene.add(warmFill);

  // Materials
  const deskMat = new THREE.MeshStandardMaterial({ map: makeEsdMatTexture(), color: 0xffffff, roughness: 0.82, metalness: 0.02 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x1b1f1e, roughness: 0.6, metalness: 0.1 });
  const pcbBlueMat = new THREE.MeshStandardMaterial({ color: 0x0f3b6e, roughness: 0.42, metalness: 0.16 });
  const pcbGreenMat = new THREE.MeshStandardMaterial({ color: 0x0f4c3a, roughness: 0.45, metalness: 0.15 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf5c542, roughness: 0.25, metalness: 0.88 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.85 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x263449, roughness: 0.34, metalness: 0.68 });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.88 });
  const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.05 });

  // Workbench base：木桌 + 深色防静电垫
  const deskGroup = new THREE.Group();
  scene.add(deskGroup);

  const deskMesh = new THREE.Mesh(new RoundedBoxGeometry(13.8, 0.12, 5.8, 3, 0.03), deskMat);
  deskMesh.position.set(0, -0.06, 0);
  deskGroup.add(deskMesh);
  const matEdge = new THREE.Mesh(new RoundedBoxGeometry(14.0, 0.1, 6.0, 3, 0.03), railMat);
  matEdge.position.set(0, -0.1, 0);
  deskGroup.add(matEdge);

  const woodFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(70, 70),
    new THREE.MeshStandardMaterial({ map: makeWoodTexture(), color: 0xffffff, roughness: 0.62, metalness: 0.02 }),
  );
  woodFloor.rotation.x = -Math.PI / 2;
  woodFloor.position.y = -0.16;
  scene.add(woodFloor);

  // 防静电垫边缘压条
  for (const zSign of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(13.9, 0.02, 0.08), railMat);
    rail.position.set(0, 0.005, zSign * 2.86);
    deskGroup.add(rail);
  }

  // 工具道具：镊子、烙铁架、表笔
  const toolSteel = new THREE.MeshStandardMaterial({ color: 0xc5ccd3, metalness: 0.9, roughness: 0.26 });
  const tweezers = new THREE.Group();
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.018, 0.07), toolSteel);
    arm.position.set(0, 0, s * 0.045);
    arm.rotation.y = s * 0.045;
    tweezers.add(arm);
  }
  const twTip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.16), toolSteel);
  twTip.position.x = -0.62;
  tweezers.add(twTip);
  tweezers.position.set(-2.9, 0.02, 2.3);
  tweezers.rotation.y = -0.35;
  scene.add(tweezers);

  const probeRed = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.25, 14), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42 }));
  probeRed.rotation.z = Math.PI / 2;
  probeRed.rotation.y = 0.25;
  probeRed.position.set(-4.9, 0.05, 2.25);
  scene.add(probeRed);
  const probeTip = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.3, 8), toolSteel);
  probeTip.rotation.z = Math.PI / 2;
  probeTip.rotation.y = 0.25;
  probeTip.position.set(-4.15, 0.05, 2.07);
  scene.add(probeTip);
  const probeBlack = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.25, 14), new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.45 }));
  probeBlack.rotation.z = Math.PI / 2;
  probeBlack.rotation.y = 0.12;
  probeBlack.position.set(-4.75, 0.05, 2.55);
  scene.add(probeBlack);

  // 烙铁架：金属底座 + 螺旋弹簧座 + 海绵
  const ironStand = new THREE.Group();
  const standBase = new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.06, 0.7, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0x2f3438, roughness: 0.5, metalness: 0.6 }));
  standBase.position.y = 0.03;
  ironStand.add(standBase);
  const sponge = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.5), new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.95 }));
  sponge.position.set(-0.38, 0.085, 0);
  ironStand.add(sponge);
  const coilPts = [];
  for (let i = 0; i <= 120; i++) {
    const t = i / 120;
    const a = t * Math.PI * 2 * 9;
    coilPts.push(new THREE.Vector3(0.15 + t * 0.75, 0.2 + Math.cos(a) * 0.13, Math.sin(a) * 0.13));
  }
  const coil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 160, 0.012, 6), toolSteel);
  ironStand.add(coil);
  const ironHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.7, 14), new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.5 }));
  ironHandle.rotation.z = Math.PI / 2;
  ironHandle.position.set(0.55, 0.2, 0);
  ironStand.add(ironHandle);
  const ironShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.45, 10), toolSteel);
  ironShaft.rotation.z = Math.PI / 2;
  ironShaft.position.set(0.0, 0.2, 0);
  ironStand.add(ironShaft);
  const ironTip = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.1, 10), new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.8, roughness: 0.4 }));
  ironTip.rotation.z = Math.PI / 2;
  ironTip.position.set(-0.27, 0.2, 0);
  ironStand.add(ironTip);
  ironStand.position.set(3.0, 0, -2.3);
  ironStand.rotation.y = 0.15;
  scene.add(ironStand);

  // 焊锡丝卷
  const solderSpool = new THREE.Group();
  const spoolBody = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 28), new THREE.MeshStandardMaterial({ color: 0xb8bec6, metalness: 0.85, roughness: 0.35 }));
  spoolBody.position.y = 0.11;
  solderSpool.add(spoolBody);
  for (const y of [0.0, 0.22]) {
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.025, 28), new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5 }));
    flange.position.y = y + 0.012;
    solderSpool.add(flange);
  }
  solderSpool.position.set(-6.1, 0, -2.2);
  scene.add(solderSpool);

  // Subtle bench grid
  const grid = new THREE.GridHelper(13.2, 24, 0x334155, 0x1e293b);
  grid.position.y = 0.008;
  grid.visible = false;
  grid.scale.set(1, 1, 0.42);
  deskGroup.add(grid);

  // Clickable stage hitboxes & acrylic pedestals + selection outlines
  const pickables = [];
  const stageRings = {};
  const stageMeta = [
    { id: 'stimulus', x: STAGE_X.stimulus, label: '01 STIMULUS', color: '#f59e0b' },
    { id: 'sensor',   x: STAGE_X.sensor,   label: '02 SENSOR',   color: '#06b6d4' },
    { id: 'adc',      x: STAGE_X.adc,      label: '03 ADC 0/1',  color: '#10b981' },
    { id: 'actuator', x: STAGE_X.actuator, label: '04 ACTUATOR', color: '#8b5cf6' },
  ];

  const acrylicMat = isSoftware
    ? new THREE.MeshStandardMaterial({ color: 0xdfeaf0, roughness: 0.12, metalness: 0.02, transparent: true, opacity: 0.62 })
    : new THREE.MeshPhysicalMaterial({ color: 0xe6f1f6, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.5, clearcoat: 1, clearcoatRoughness: 0.05, transmission: 0.35, thickness: 0.3 });
  const acrylicEdgeMat = new THREE.MeshStandardMaterial({ color: 0xbcd3de, roughness: 0.1, metalness: 0.05, transparent: true, opacity: 0.55 });

  for (const st of stageMeta) {
    const ped = new THREE.Mesh(new RoundedBoxGeometry(2.45, 0.16, 3.2, 3, 0.025), acrylicMat);
    ped.position.set(st.x, 0.08, 0);
    ped.userData.stageId = st.id;
    deskGroup.add(ped);
    pickables.push(ped);
    // 亚克力边缘的淡淡反光边
    const edge = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(2.45, 0.16, 3.2)),
      new THREE.LineBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.45 }),
    );
    edge.position.copy(ped.position);
    deskGroup.add(edge);

    // 选中：细描边矩形
    const hw = 1.27, hd = 1.65;
    const outlinePts = [
      new THREE.Vector3(-hw, 0, -hd), new THREE.Vector3(hw, 0, -hd),
      new THREE.Vector3(hw, 0, hd), new THREE.Vector3(-hw, 0, hd),
    ];
    const ring = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(outlinePts),
      new THREE.LineBasicMaterial({ color: st.color, transparent: true, opacity: 0.25 }),
    );
    ring.position.set(st.x, 0.168, 0);
    deskGroup.add(ring);
    stageRings[st.id] = ring;

    // Front plaque：亚克力立牌，丝印编号
    const plaqueTex = createStageBadgeTexture(st.label, st.color);
    const plaqueHolder = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.34, 0.035),
      acrylicEdgeMat,
    );
    plaqueHolder.position.set(st.x, 0.2, 1.66);
    plaqueHolder.rotation.x = -0.18;
    deskGroup.add(plaqueHolder);
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.42, 0.28),
      new THREE.MeshBasicMaterial({ map: plaqueTex, transparent: true }),
    );
    plaque.position.set(st.x, 0.2, 1.681);
    plaque.rotation.x = -0.18;
    plaque.userData.stageId = st.id;
    deskGroup.add(plaque);
    pickables.push(plaque);

    // 亚克力脚下的小橡胶垫
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 12), new THREE.MeshStandardMaterial({ color: 0x111315, roughness: 0.9 }));
      foot.position.set(st.x + sx * 1.05, 0.005, sz * 1.42);
      deskGroup.add(foot);
    }

    // Invisible click volume for easy selection
    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 2.2, 3.2),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hit.position.set(st.x, 1.15, 0);
    hit.userData.stageId = st.id;
    deskGroup.add(hit);
    pickables.push(hit);
  }

  // 杜邦线：传感器 → ADC，ADC → 执行器
  const dupontColors = { red: 0xb91c1c, black: 0x15171b, yellow: 0xd6a512, green: 0x15803d, blue: 0x1d4ed8, white: 0xe5e7eb, orange: 0xea580c };
  const dupontPlugMat = new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.55 });
  const analogCurves = [];
  const digitalCurves = [];
  function addDupont(x1, x2, z1, z2, colorHex, sag, bucket) {
    const y0 = 0.2;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x1, y0, z1),
      new THREE.Vector3(x1 + (x2 - x1) * 0.3, y0 + sag, z1 + (z2 - z1) * 0.3 + sag * 0.6),
      new THREE.Vector3(x1 + (x2 - x1) * 0.7, y0 + sag * 0.8, z1 + (z2 - z1) * 0.7 - sag * 0.4),
      new THREE.Vector3(x2, y0, z2),
    ]);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 32, 0.022, 8),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.48, metalness: 0.02 }),
    );
    deskGroup.add(tube);
    for (const [x, z] of [[x1, z1], [x2, z2]]) {
      const plug = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.075), dupontPlugMat);
      plug.position.set(x, y0 - 0.02, z);
      deskGroup.add(plug);
    }
    if (bucket) bucket.push(curve);
    return curve;
  }
  addDupont(STAGE_X.sensor + 0.72, STAGE_X.adc - 0.98, -0.12, -0.62, dupontColors.yellow, 0.22, analogCurves);
  addDupont(STAGE_X.sensor + 0.72, STAGE_X.adc - 0.98, 0.0, -0.5, dupontColors.red, 0.3, null);
  addDupont(STAGE_X.sensor + 0.72, STAGE_X.adc - 0.98, 0.12, -0.38, dupontColors.black, 0.26, null);
  addDupont(STAGE_X.adc + 0.55, STAGE_X.actuator - 0.9, 0.1, -0.1, dupontColors.green, 0.24, digitalCurves);
  addDupont(STAGE_X.adc + 0.55, STAGE_X.actuator - 0.9, 0.2, 0.02, dupontColors.blue, 0.32, null);
  addDupont(STAGE_X.adc + 0.55, STAGE_X.actuator - 0.9, 0.3, 0.14, dupontColors.white, 0.2, null);
  // 兼容旧函数名（不再画扁平总线）
  function addBusTrace() { return null; }

  // 信号光点：沿杜邦线流动的细小光点
  const analogPulses = [];
  const digitalPulses = [];
  const analogPulseMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
  const digitalPulseMat = new THREE.MeshBasicMaterial({ color: 0x6ee7b7 });

  for (let i = 0; i < 5; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 10), analogPulseMat);
    p.userData.phase = i / 5;
    deskGroup.add(p);
    analogPulses.push(p);

    const d = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 10), digitalPulseMat);
    d.userData.phase = i / 5;
    d.userData.lane = 0;
    deskGroup.add(d);
    digitalPulses.push(d);
  }
  // =========================================================
  // STAGE 1: PHYSICAL STIMULUS RIGS (5 dynamic rigs)
  // =========================================================
  const stimRoot = new THREE.Group();
  stimRoot.position.set(STAGE_X.stimulus, 0.16, 0);
  scene.add(stimRoot);

  const stimLdr = new THREE.Group();
  stimRoot.add(stimLdr);
  const stimLampPaint = new THREE.MeshStandardMaterial({ color: 0x26313d, roughness: 0.36, metalness: 0.6 });
  const stimLampMetal = new THREE.MeshStandardMaterial({ color: 0xbcc3cb, roughness: 0.26, metalness: 0.92 });
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.46, 0.09, 40), stimLampPaint);
  lampBase.position.set(-0.45, 0.045, 0);
  stimLdr.add(lampBase);
  const lampBaseRing = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.012, 8, 40), stimLampMetal);
  lampBaseRing.rotation.x = Math.PI / 2;
  lampBaseRing.position.set(-0.45, 0.09, 0);
  stimLdr.add(lampBaseRing);
  const lampSwitch = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 16), stimLampMetal);
  lampSwitch.position.set(-0.45, 0.1, 0.22);
  stimLdr.add(lampSwitch);
  const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 1.5, 16), stimLampMetal);
  lampArm.position.set(-0.45, 0.84, 0);
  stimLdr.add(lampArm);
  const stimJoint = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), stimLampMetal);
  stimJoint.position.set(-0.45, 1.58, 0);
  stimLdr.add(stimJoint);
  const stimArm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 12), stimLampMetal);
  stimArm2.position.set(-0.2, 1.66, 0);
  stimArm2.rotation.z = -1.25;
  stimLdr.add(stimArm2);
  // 灯罩：金属锥台，开口朝向传感器
  const shadeGroup = new THREE.Group();
  shadeGroup.position.set(0.12, 1.72, 0);
  shadeGroup.rotation.z = -Math.PI * 0.36;
  stimLdr.add(shadeGroup);
  const lampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.36, 0.42, 36, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x2d3b4a, roughness: 0.3, metalness: 0.72, side: THREE.DoubleSide }),
  );
  shadeGroup.add(lampShade);
  const shadeInside = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.345, 0.41, 36, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xf3e7c9, roughness: 0.55, side: THREE.BackSide }),
  );
  shadeGroup.add(shadeInside);
  const shadeRim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.012, 8, 36), stimLampMetal);
  shadeRim.rotation.x = Math.PI / 2;
  shadeRim.position.y = -0.21;
  shadeGroup.add(shadeRim);
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff7d6, emissive: 0xf59e0b, emissiveIntensity: 1.2, roughness: 0.2,
  });
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 16), lampBulbMat);
  lampBulb.position.set(0, -0.1, 0);
  shadeGroup.add(lampBulb);
  // 光束：开口锥体，沿长度渐隐，加法混合
  const beamTex = makeBeamTexture();
  const lightConeMat = new THREE.MeshBasicMaterial({
    color: 0xffe6a3, map: beamTex, transparent: true, opacity: 0.32, side: THREE.DoubleSide,
    depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const beamDir = new THREE.Vector3(0.62, -0.78, 0).normalize();
  const beamLen = 2.55;
  const lightCone = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 1.05, beamLen, 36, 1, true), lightConeMat);
  // CylinderGeometry 顶部半径在 +y；让 +y 指向灯罩，底部扩散到传感器
  lightCone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), beamDir.clone().negate());
  const shadeMouth = new THREE.Vector3(0.12, 1.72, 0).add(beamDir.clone().multiplyScalar(0.22));
  lightCone.position.copy(shadeMouth).add(beamDir.clone().multiplyScalar(beamLen / 2));
  stimLdr.add(lightCone);
  const beamCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.62, beamLen * 0.96, 28, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xfff1c2, map: beamTex, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  beamCore.quaternion.copy(lightCone.quaternion);
  beamCore.position.copy(lightCone.position);
  stimLdr.add(beamCore);
  // 传感器处的光斑
  const lightPoolMat = new THREE.MeshBasicMaterial({ color: 0xffe7a8, transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending });
  const lightPool = new THREE.Mesh(new THREE.CircleGeometry(0.85, 32), lightPoolMat);
  lightPool.rotation.x = -Math.PI / 2;
  lightPool.position.set(shadeMouth.x + beamDir.x * beamLen - STAGE_X.sensor + STAGE_X.stimulus, 0.012, 0);
  stimLdr.add(lightPool);
  const photonDots = [];
  const photonMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  for (let i = 0; i < 8; i++) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.001, 4, 4), photonMat);
    dot.visible = false;
    dot.userData.phase = i / 8;
    dot.userData.offsetZ = ((i % 3) - 1) * 0.16;
    stimLdr.add(dot);
    photonDots.push(dot);
  }

  // 1B. NTC Thermal Heater/Cooler Rig
  const stimNtc = new THREE.Group();
  stimRoot.add(stimNtc);
  // 写实加热台：铝底座 + 陶瓷加热板，板面有螺旋发热丝，颜色随温度变化
  const thermalBlock = new THREE.Mesh(
    new RoundedBoxGeometry(1.15, 0.34, 1.2, 3, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.38, metalness: 0.75 }),
  );
  thermalBlock.position.set(-0.15, 0.17, 0);
  stimNtc.add(thermalBlock);
  const hotPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 0.05, 40),
    new THREE.MeshStandardMaterial({ color: 0xe7e2d6, roughness: 0.62, metalness: 0.05 }),
  );
  hotPlate.position.set(-0.15, 0.365, 0);
  stimNtc.add(hotPlate);
  const plateRim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.018, 8, 40), new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.35, metalness: 0.8 }));
  plateRim.rotation.x = Math.PI / 2;
  plateRim.position.set(-0.15, 0.37, 0);
  stimNtc.add(plateRim);
  const heatCoilMat = new THREE.MeshStandardMaterial({
    color: 0xf97316, emissive: 0xef4444, emissiveIntensity: 0.9, roughness: 0.35, metalness: 0.3,
  });
  for (let i = 0; i < 3; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.1 + i * 0.11, 0.014, 8, 40), heatCoilMat);
    coil.rotation.x = Math.PI / 2;
    coil.position.set(-0.15, 0.394, 0);
    stimNtc.add(coil);
  }
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.06, 18), new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5 }));
  knob.position.set(0.36, 0.37, 0.42);
  stimNtc.add(knob);
  const pilot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf87171, emissive: 0xef4444, emissiveIntensity: 1.2 }));
  pilot.position.set(0.36, 0.35, -0.42);
  stimNtc.add(pilot);
  const heatWaves = [];
  const heatWaveMat = new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.28, depthWrite: false });
  for (let i = 0; i < 7; i++) {
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), heatWaveMat);
    w.userData.phase = i / 7;
    w.userData.z = ((i % 3) - 1) * 0.24;
    stimNtc.add(w);
    heatWaves.push(w);
  }

  // 1C. Ultrasonic Sliding Obstacle Rail Rig
  const stimUltra = new THREE.Group();
  stimRoot.add(stimUltra);
  const railBar1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 12), silverMat);
  railBar1.rotation.z = Math.PI / 2;
  railBar1.position.set(0.0, 0.2, -0.35);
  stimUltra.add(railBar1);
  const railBar2 = railBar1.clone();
  railBar2.position.z = 0.35;
  stimUltra.add(railBar2);
  const obstacleGroup = new THREE.Group();
  stimUltra.add(obstacleGroup);
  const obstaclePlate = new THREE.Mesh(
    new RoundedBoxGeometry(0.18, 1.3, 1.15, 3, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xd9c7a3, roughness: 0.7, metalness: 0.02 }),
  );
  obstaclePlate.position.set(0, 0.78, 0);
  obstacleGroup.add(obstaclePlate);
  const targetBullseye = new THREE.Mesh(
    new THREE.RingGeometry(0.16, 0.28, 24),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide }),
  );
  targetBullseye.rotation.y = Math.PI / 2;
  targetBullseye.position.set(0.10, 0.85, 0);
  obstacleGroup.add(targetBullseye);
  // 40 kHz sonar wave rings (outgoing cyan, returning amber)
  const sonarOutRings = [];
  const sonarInRings = [];
  const sonarOutMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.75, side: THREE.DoubleSide });
  const sonarInMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.75, side: THREE.DoubleSide });
  for (let i = 0; i < 4; i++) {
    const rOut = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.165, 32), sonarOutMat.clone());
    rOut.rotation.y = Math.PI / 2;
    rOut.userData.phase = i / 4;
    stimUltra.add(rOut);
    sonarOutRings.push(rOut);

    const rIn = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.165, 32), sonarInMat.clone());
    rIn.rotation.y = Math.PI / 2;
    rIn.userData.phase = (i + 0.5) / 4;
    stimUltra.add(rIn);
    sonarInRings.push(rIn);
  }

  // 1D. VOC Gas Nozzle & Molecular Cloud Rig
  const stimVoc = new THREE.Group();
  stimRoot.add(stimVoc);
  const gasCanister = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.34, 1.15, 22),
    new THREE.MeshStandardMaterial({ color: 0xb8c0c8, roughness: 0.3, metalness: 0.8 }),
  );
  gasCanister.position.set(-0.45, 0.58, 0);
  stimVoc.add(gasCanister);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.55, 16), silverMat);
  nozzle.rotation.z = Math.PI / 2;
  nozzle.position.set(0.05, 0.95, 0);
  stimVoc.add(nozzle);
  const vocMolecules = [];
  const vocMolMat = new THREE.MeshStandardMaterial({
    color: 0x6ee7b7, emissive: 0x10b981, emissiveIntensity: 0.35, roughness: 0.25, transparent: true, opacity: 0.55, depthWrite: false,
  });
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 10), vocMolMat);
    m.userData.phase = i / 16;
    m.userData.seed = i * 1.73;
    stimVoc.add(m);
    vocMolecules.push(m);
  }

  // 1E. MEMS Tilt Gimbal Rig
  const stimMems = new THREE.Group();
  stimRoot.add(stimMems);
  const gimbalStandL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.18), darkMetalMat);
  gimbalStandL.position.set(0, 0.48, -0.55);
  stimMems.add(gimbalStandL);
  const gimbalStandR = gimbalStandL.clone();
  gimbalStandR.position.z = 0.55;
  stimMems.add(gimbalStandR);
  const tiltDeck = new THREE.Group();
  tiltDeck.position.set(0, 0.88, 0);
  stimMems.add(tiltDeck);
  const deckPlate = new THREE.Mesh(
    new RoundedBoxGeometry(1.45, 0.12, 0.92, 3, 0.03),
    new THREE.MeshStandardMaterial({ color: 0xaeb6bf, roughness: 0.34, metalness: 0.78 }),
  );
  tiltDeck.add(deckPlate);
  const bubbleMat = new THREE.MeshStandardMaterial({ color: 0xc4b5fd, emissive: 0x8b5cf6, emissiveIntensity: 0.8 });
  const levelBubble = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 14), bubbleMat);
  levelBubble.position.set(0, 0.12, 0);
  tiltDeck.add(levelBubble);

  const stimRigs = { ldr: stimLdr, ntc: stimNtc, ultrasonic: stimUltra, voc: stimVoc, mems: stimMems };

  // =========================================================
  // STAGE 2: CENTER SENSOR PEDESTAL + 5 X-RAY MODULES（写实模块）
  // =========================================================
  const sensorRoot = new THREE.Group();
  sensorRoot.position.set(STAGE_X.sensor, 0.16, 0);
  sensorRoot.scale.setScalar(1.35);
  scene.add(sensorRoot);

  // 旧的公共蓝色底座：模块自带 PCB，这里隐藏，仅保留引用
  const sensorSocket = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), pcbBlueMat);
  sensorSocket.visible = false;
  sensorRoot.add(sensorSocket);

  const fr4EdgeMat = new THREE.MeshStandardMaterial({ color: 0xc2a36b, roughness: 0.72, metalness: 0.02 });
  const pcbPurpleEdgeMat = new THREE.MeshStandardMaterial({ color: 0xb59a68, roughness: 0.72, metalness: 0.02 });
  const headerPlasticMat = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.55, metalness: 0.05 });
  const pinGoldMat = new THREE.MeshStandardMaterial({ color: 0xe6c15a, roughness: 0.24, metalness: 0.92 });
  const icBlackMat = new THREE.MeshStandardMaterial({ color: 0x17191d, roughness: 0.48, metalness: 0.08 });
  const icPinMat = new THREE.MeshStandardMaterial({ color: 0xc8ced6, roughness: 0.3, metalness: 0.9 });
  const tinMat = new THREE.MeshStandardMaterial({ color: 0xd5dbe2, roughness: 0.26, metalness: 0.9 });
  const nickelMat = new THREE.MeshStandardMaterial({ color: 0xdfe4ea, roughness: 0.2, metalness: 0.95 });

  function pcbTopMaterial(maps, clearcoat = 0.38) {
    if (isSoftware || !maps.normalMap) {
      return new THREE.MeshStandardMaterial({ map: maps.map, roughness: 0.46, metalness: 0.06 });
    }
    return new THREE.MeshPhysicalMaterial({
      map: maps.map,
      normalMap: maps.normalMap,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 0.4,
      metalness: 0.06,
      clearcoat,
      clearcoatRoughness: 0.26,
    });
  }

  // 平放 PCB：w 沿 x，d 沿 z，thickness 厚；topY 为板顶高度
  function makeFlatPcb(group, w, d, maps, { thickness = 0.045, bottom = 0.0, edge = fr4EdgeMat } = {}) {
    const top = pcbTopMaterial(maps);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, thickness, d), [edge, edge, top, edge, edge, edge]);
    mesh.position.y = bottom + thickness / 2;
    group.add(mesh);
    return { mesh, topY: bottom + thickness };
  }

  // 直插镀金排针：沿 z 排列，针脚向下穿过板
  function addPinHeader(group, x, zCenter, count, boardTop, { pitch = 0.1, along = 'z' } = {}) {
    const len = count * pitch;
    const plastic = new THREE.Mesh(
      along === 'z' ? new THREE.BoxGeometry(0.1, 0.085, len) : new THREE.BoxGeometry(len, 0.085, 0.1),
      headerPlasticMat,
    );
    plastic.position.set(x, boardTop + 0.0425, zCenter);
    group.add(plastic);
    for (let i = 0; i < count; i++) {
      const off = (i - (count - 1) / 2) * pitch;
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.24, 0.024), pinGoldMat);
      pin.position.set(along === 'z' ? x : x + off, boardTop + 0.06, along === 'z' ? zCenter + off : zCenter);
      group.add(pin);
    }
  }

  // SOIC / MSOP 贴片芯片，pins 为每侧引脚数
  function addSoic(group, x, z, boardTop, { w = 0.2, d = 0.16, h = 0.05, pins = 4, label = '' } = {}) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), icBlackMat);
    body.position.set(x, boardTop + h / 2, z);
    group.add(body);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(w * 0.07, 10), new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.6 }));
    dot.rotation.x = -Math.PI / 2;
    dot.position.set(x - w * 0.32, boardTop + h + 0.002, z + d * 0.3);
    group.add(dot);
    for (let i = 0; i < pins; i++) {
      const pz = z + (i - (pins - 1) / 2) * (d / pins) * 0.92;
      for (const s of [-1, 1]) {
        const lead = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.012, 0.018), icPinMat);
        lead.position.set(x + s * (w / 2 + 0.02), boardTop + 0.008, pz);
        group.add(lead);
        const knee = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.018), icPinMat);
        knee.position.set(x + s * (w / 2 + 0.004), boardTop + 0.02, pz);
        group.add(knee);
      }
    }
    if (label) {
      const [c, ctx] = canvas2d(128, 96);
      ctx.clearRect(0, 0, 128, 96);
      ctx.fillStyle = 'rgba(210,214,220,0.85)';
      ctx.font = 'bold 22px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, 64, 40);
      ctx.font = '16px ui-monospace, monospace';
      ctx.fillText('TI 4AI', 64, 68);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.8, d * 0.7), new THREE.MeshBasicMaterial({ map: toTexture(c), transparent: true, depthWrite: false }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, boardTop + h + 0.003, z);
      group.add(m);
    }
    return body;
  }

  function addSmdLed(group, x, z, boardTop, color, { w = 0.07, d = 0.045 } = {}) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.012, d), new THREE.MeshStandardMaterial({ color: 0xe8e4d8, roughness: 0.5 }));
    base.position.set(x, boardTop + 0.006, z);
    group.add(base);
    const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9, roughness: 0.25, transparent: true, opacity: 0.92 });
    const dome = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 0.022, d * 0.8), mat);
    dome.position.set(x, boardTop + 0.02, z);
    group.add(dome);
    return mat;
  }

  // 蓝色方形可调电位器（3296 侧调 / 3386 顶调），这里做顶调带十字槽黄铜螺丝
  function addTrimPot(group, x, z, boardTop, s = 0.26) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.62, s), new THREE.MeshStandardMaterial({ color: 0x2f6fe0, roughness: 0.42, metalness: 0.02 }));
    body.position.set(x, boardTop + s * 0.31, z);
    group.add(body);
    const brass = new THREE.MeshStandardMaterial({ color: 0xe2c27a, roughness: 0.32, metalness: 0.55, emissive: 0x6b5420, emissiveIntensity: 0.25 });
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(s * 0.2, s * 0.2, 0.014, 20), brass);
    screw.position.set(x, boardTop + s * 0.62 + 0.008, z);
    group.add(screw);
    const slotMat = new THREE.MeshStandardMaterial({ color: 0x4a3510, roughness: 0.6 });
    const s1 = new THREE.Mesh(new THREE.BoxGeometry(s * 0.46, 0.006, s * 0.07), slotMat);
    s1.position.set(x, boardTop + s * 0.62 + 0.018, z);
    s1.rotation.y = 0.5;
    group.add(s1);
    const s2 = s1.clone();
    s2.rotation.y = 0.5 + Math.PI / 2;
    group.add(s2);
    for (let i = -1; i <= 1; i++) {
      const lead = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, 0.05), tinMat);
      lead.position.set(x + i * s * 0.3, boardTop + 0.006, z + s * 0.5 + 0.02);
      group.add(lead);
    }
  }

  const shadowFor = (group, w, d) => {
    const sh = makeContactShadow(w * 1.25, d * 1.35, 0.42);
    sh.position.y = 0.003;
    group.add(sh);
  };

  // ---------- 2A. LDR 光敏模块（蓝色 PCB，约 32×14mm） ----------
  const modLdr = new THREE.Group();
  sensorRoot.add(modLdr);
  shadowFor(modLdr, 1.7, 0.76);
  const ldrMaps = makeModulePcbMaps({
    mask: 'blue', w: 1024, h: 448,
    traces: [
      [[0.12, 0.3], [0.3, 0.3], [0.36, 0.42], [0.46, 0.42]],
      [[0.12, 0.7], [0.28, 0.7], [0.34, 0.58], [0.46, 0.58]],
      [[0.5, 0.3], [0.62, 0.3], [0.66, 0.2], [0.9, 0.2]],
      [[0.52, 0.7], [0.64, 0.7], [0.7, 0.8], [0.9, 0.8]],
      [[0.56, 0.5], [0.74, 0.5], [0.78, 0.4], [0.9, 0.4]],
      [[0.4, 0.5], [0.46, 0.5]],
      [[0.2, 0.12], [0.84, 0.12]],
      [[0.2, 0.88], [0.6, 0.88], [0.64, 0.8]],
    ],
    vias: [[0.3, 0.3], [0.62, 0.3], [0.7, 0.8], [0.4, 0.12]],
    pads: [
      { u: 0.905, v: 0.2, r: 0.022 }, { u: 0.905, v: 0.4, r: 0.022 }, { u: 0.905, v: 0.6, r: 0.022 }, { u: 0.905, v: 0.8, r: 0.022 },
      { u: 0.12, v: 0.3, r: 0.02 }, { u: 0.12, v: 0.7, r: 0.02 },
    ],
    holes: [[0.035, 0.12], [0.035, 0.88]],
    resistors: [[0.4, 0.2, true, '103'], [0.66, 0.62, false, '102'], [0.3, 0.86, true, '472'], [0.76, 0.3, true, '331']],
    caps: [[0.42, 0.8, true], [0.6, 0.14, false]],
    outlines: [[0.44, 0.3, 0.14, 0.4], [0.7, 0.62, 0.12, 0.26]],
    labels: [
      { t: 'LM393', u: 0.51, v: 0.24, s: 0.075 },
      { t: 'LDR', u: 0.12, v: 0.5, s: 0.08 },
      { t: 'AO', u: 0.86, v: 0.2, s: 0.07, align: 'right' },
      { t: 'DO', u: 0.86, v: 0.4, s: 0.07, align: 'right' },
      { t: 'GND', u: 0.86, v: 0.6, s: 0.07, align: 'right' },
      { t: 'VCC', u: 0.86, v: 0.8, s: 0.07, align: 'right' },
      { t: 'PHOTOSENSITIVE', u: 0.5, v: 0.9, s: 0.065 },
    ],
  }, isSoftware);
  const LDR_W = 1.7, LDR_D = 0.745;
  const ldrPcb = makeFlatPcb(modLdr, LDR_W, LDR_D, ldrMaps);
  const ldrTop = ldrPcb.topY;
  addPinHeader(modLdr, LDR_W * 0.405, 0, 4, ldrTop, { pitch: 0.149 });

  // 5mm LDR：陶瓷圆片 + 橙色蛇形 CdS，竖直安装面向光源（-x 略朝上）
  const ldrFaceTex = makeLdrFaceTexture();
  const ldrCeramicMat = new THREE.MeshStandardMaterial({ color: 0xd9b27a, roughness: 0.55 });
  const ldrFaceMat = isSoftware
    ? new THREE.MeshStandardMaterial({ map: ldrFaceTex, roughness: 0.3 })
    : new THREE.MeshPhysicalMaterial({ map: ldrFaceTex, roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.12 });
  const ldrDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.035, 36), [ldrCeramicMat, ldrFaceMat, ldrCeramicMat]);
  const ldrHolder = new THREE.Group();
  ldrHolder.position.set(-0.52, ldrTop + 0.2, -0.02);
  ldrHolder.rotation.z = 0; // 平放，光敏面朝上
  ldrHolder.position.y = ldrTop + 0.075;
  modLdr.add(ldrHolder);
  ldrDisc.position.y = 0;
  ldrDisc.scale.set(1.15, 1, 1.15);
  ldrHolder.add(ldrDisc);
  // 兼容旧变量名：ldrTrackMat 指光敏面材质
  const ldrTrackMat = ldrFaceMat;
  for (const dz of [-0.05, 0.05]) {
    const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 6), tinMat);
    lead.rotation.x = Math.PI / 2;
    lead.position.set(-0.52 + 0.16, ldrTop + 0.045, -0.02 + dz * 0.6);
    const drop = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 6), tinMat);
    drop.position.set(-0.52 + 0.25, ldrTop + 0.02, -0.02 + dz * 0.6);
    modLdr.add(drop);
    modLdr.add(lead);
  }
  const ldrCarriers = [];
  for (let i = 0; i < 6; i++) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
    e.userData.lane = (i - 2.5) * 0.035;
    e.userData.phase = i / 6;
    modLdr.add(e);
    ldrCarriers.push(e);
  }
  // 透视用的小玻璃罩（平时几乎不可见，开启透视时抬起）
  const ldrCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.0, roughness: 0.08, metalness: 0.05, depthWrite: false }),
  );
  ldrCap.position.set(-0.55, ldrTop + 0.2, -0.02);
  ldrCap.rotation.z = 0;
  ldrCap.position.y = ldrTop + 0.1;
  modLdr.add(ldrCap);

  const lm393 = addSoic(modLdr, 0.02, 0.0, ldrTop, { w: 0.24, d: 0.18, h: 0.045, pins: 4, label: 'LM393' });
  addTrimPot(modLdr, 0.3, 0.17, ldrTop, 0.22);
  const ldrLedPwr = addSmdLed(modLdr, 0.3, -0.2, ldrTop, 0xef4444);
  const ldrLed = new THREE.Mesh(new THREE.BoxGeometry(0.001, 0.001, 0.001), ldrLedPwr);
  modLdr.add(ldrLed);
  const ldrLedDo = addSmdLed(modLdr, 0.44, -0.2, ldrTop, 0x22c55e);

  // ---------- 2B. NTC 热敏模块 ----------
  const modNtc = new THREE.Group();
  sensorRoot.add(modNtc);
  shadowFor(modNtc, 1.55, 0.72);
  const ntcMaps = makeModulePcbMaps({
    mask: 'blue', w: 1024, h: 448,
    traces: [
      [[0.2, 0.36], [0.36, 0.36], [0.42, 0.46], [0.5, 0.46]],
      [[0.2, 0.64], [0.34, 0.64], [0.4, 0.56], [0.5, 0.56]],
      [[0.56, 0.3], [0.7, 0.3], [0.74, 0.22], [0.9, 0.22]],
      [[0.56, 0.7], [0.7, 0.7], [0.76, 0.8], [0.9, 0.8]],
      [[0.58, 0.5], [0.9, 0.5]],
      [[0.22, 0.14], [0.8, 0.14]],
    ],
    vias: [[0.36, 0.36], [0.7, 0.3], [0.44, 0.14]],
    pads: [
      { u: 0.905, v: 0.22, r: 0.022 }, { u: 0.905, v: 0.5, r: 0.022 }, { u: 0.905, v: 0.8, r: 0.022 },
      { u: 0.2, v: 0.36, r: 0.02 }, { u: 0.2, v: 0.64, r: 0.02 },
    ],
    holes: [[0.035, 0.12], [0.035, 0.88]],
    resistors: [[0.62, 0.56, true, '103'], [0.4, 0.82, true, '103'], [0.76, 0.4, false, '102']],
    caps: [[0.5, 0.2, false]],
    outlines: [[0.46, 0.3, 0.13, 0.4]],
    labels: [
      { t: 'LM393', u: 0.525, v: 0.24, s: 0.075 },
      { t: 'NTC', u: 0.2, v: 0.5, s: 0.08 },
      { t: 'AO', u: 0.865, v: 0.22, s: 0.07, align: 'right' },
      { t: 'GND', u: 0.865, v: 0.5, s: 0.07, align: 'right' },
      { t: 'VCC', u: 0.865, v: 0.8, s: 0.07, align: 'right' },
      { t: 'THERMISTOR', u: 0.5, v: 0.9, s: 0.065 },
    ],
  }, isSoftware);
  const ntcPcb = makeFlatPcb(modNtc, 1.55, 0.72, ntcMaps);
  const ntcTop = ntcPcb.topY;
  addPinHeader(modNtc, 1.55 * 0.405, 0, 3, ntcTop, { pitch: 0.15 });
  for (const z of [-0.1, 0.1]) {
    const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.26, 8), tinMat);
    lead.position.set(-0.46, ntcTop + 0.13, z);
    modNtc.add(lead);
  }
  // 内部芯片（透视时露出）
  const ntcCoreMat = new THREE.MeshStandardMaterial({ color: 0x3f3a36, emissive: 0xef4444, emissiveIntensity: 0.25, roughness: 0.5 });
  const ntcCore = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), ntcCoreMat);
  ntcCore.position.set(-0.46, ntcTop + 0.3, 0);
  modNtc.add(ntcCore);
  // 黑色环氧水滴头
  const dropPts = [];
  const dropProfile = [[0.0, 0.0], [0.07, 0.0], [0.105, 0.03], [0.118, 0.09], [0.112, 0.15], [0.085, 0.21], [0.05, 0.25], [0.0, 0.265]];
  dropProfile.forEach(([r, y]) => dropPts.push(new THREE.Vector2(r, y)));
  const epoxyMat = isSoftware
    ? new THREE.MeshStandardMaterial({ color: 0x15130f, roughness: 0.22, metalness: 0.05 })
    : new THREE.MeshPhysicalMaterial({ color: 0x12100d, roughness: 0.18, metalness: 0.02, clearcoat: 1.0, clearcoatRoughness: 0.08 });
  const ntcShell = new THREE.Mesh(new THREE.LatheGeometry(dropPts, 28), epoxyMat);
  ntcShell.position.set(-0.46, ntcTop + 0.2, 0);
  modNtc.add(ntcShell);
  const ntcNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.001, 0.001, 0.001, 6), epoxyMat);
  ntcNeck.visible = false;
  modNtc.add(ntcNeck);
  addSoic(modNtc, 0.04, 0.0, ntcTop, { w: 0.22, d: 0.17, h: 0.045, pins: 4, label: 'LM393' });
  addTrimPot(modNtc, 0.3, 0.16, ntcTop, 0.21);
  addSmdLed(modNtc, 0.3, -0.2, ntcTop, 0xef4444);
  addSmdLed(modNtc, 0.44, -0.2, ntcTop, 0x22c55e);

  // ---------- 2C. HC-SR04 超声波模块（立式，45×20mm） ----------
  const modUltra = new THREE.Group();
  modUltra.rotation.y = 0.95; // 探头朝向左侧障碍物，同时让正面朝向相机
  sensorRoot.add(modUltra);
  const ultraShadow = makeContactShadow(1.2, 2.1, 0.4);
  ultraShadow.position.y = 0.003;
  modUltra.add(ultraShadow);
  const ultraMaps = makeModulePcbMaps({
    mask: 'blue', w: 512, h: 1152,
    traces: [
      [[0.25, 0.3], [0.25, 0.42], [0.4, 0.42], [0.4, 0.5]],
      [[0.75, 0.7], [0.75, 0.6], [0.6, 0.6], [0.6, 0.52]],
      [[0.2, 0.5], [0.2, 0.9], [0.35, 0.9]],
      [[0.8, 0.5], [0.8, 0.88], [0.65, 0.9]],
      [[0.5, 0.56], [0.5, 0.86]],
      [[0.3, 0.62], [0.45, 0.62]],
      [[0.55, 0.4], [0.7, 0.4]],
      [[0.35, 0.94], [0.35, 0.97]], [[0.45, 0.94], [0.45, 0.97]], [[0.55, 0.94], [0.55, 0.97]], [[0.65, 0.94], [0.65, 0.97]],
    ],
    vias: [[0.4, 0.42], [0.6, 0.6], [0.2, 0.9], [0.8, 0.88]],
    pads: [
      { u: 0.25, v: 0.3, r: 0.05 }, { u: 0.75, v: 0.3, r: 0.05 },
      { u: 0.25, v: 0.7, r: 0.05 }, { u: 0.75, v: 0.7, r: 0.05 },
      { u: 0.35, v: 0.955, r: 0.03, square: true }, { u: 0.45, v: 0.955, r: 0.03, square: true },
      { u: 0.55, v: 0.955, r: 0.03, square: true }, { u: 0.65, v: 0.955, r: 0.03, square: true },
    ],
    holes: [[0.1, 0.05], [0.9, 0.05]],
    resistors: [[0.3, 0.56, true, '102'], [0.7, 0.47, false, '201'], [0.36, 0.8, true, '103'], [0.66, 0.8, true, '472']],
    caps: [[0.5, 0.72, true], [0.42, 0.86, false]],
    outlines: [[0.36, 0.42, 0.28, 0.14], [0.2, 0.6, 0.1, 0.16]],
    labels: [
      { t: 'HC-SR04', u: 0.5, v: 0.12, s: 0.035, bold: true },
      { t: 'T', u: 0.25, v: 0.2, s: 0.03 },
      { t: 'R', u: 0.75, v: 0.8, s: 0.03 },
      { t: 'VCC TRIG ECHO GND', u: 0.5, v: 0.925, s: 0.022 },
    ],
  }, isSoftware);
  // 立板：宽 1.95（z），高 0.87（y），厚 0.05（x）
  const ultraTopMat = pcbTopMaterial(ultraMaps);
  const ultraBackMat = pcbTopMaterial(makeModulePcbMaps({
    mask: 'blue', w: 512, h: 1152,
    traces: [[[0.3, 0.1], [0.3, 0.9]], [[0.7, 0.1], [0.7, 0.9]], [[0.3, 0.5], [0.7, 0.5]], [[0.2, 0.3], [0.8, 0.3]]],
    vias: [[0.3, 0.5], [0.7, 0.5], [0.5, 0.3]],
    labels: [{ t: 'Ultrasonic Sensor', u: 0.5, v: 0.2, s: 0.026 }, { t: 'HC-SR04', u: 0.5, v: 0.26, s: 0.03, bold: true }],
    holes: [[0.1, 0.05], [0.9, 0.05]],
  }, isSoftware));
  const hcsrBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.87, 1.95),
    [fr4EdgeMat, fr4EdgeMat, fr4EdgeMat, fr4EdgeMat, ultraTopMat, ultraBackMat],
  );
  // BoxGeometry faces: +x is index 0? order: +x,-x,+y,-y,+z,-z. Front of HC-SR04 faces -x (toward obstacle).
  hcsrBoard.material = [fr4EdgeMat, ultraTopMat, fr4EdgeMat, fr4EdgeMat, fr4EdgeMat, fr4EdgeMat];
  hcsrBoard.position.set(0.12, 0.87 / 2 + 0.0, 0);
  modUltra.add(hcsrBoard);

  const piezoMat = new THREE.MeshStandardMaterial({ color: 0xb08d57, metalness: 0.7, roughness: 0.35 });
  const piezoT = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 24), piezoMat);
  piezoT.rotation.z = Math.PI / 2;
  piezoT.position.set(0.085, 0.47, -0.49);
  modUltra.add(piezoT);
  const piezoR = piezoT.clone();
  piezoR.position.z = 0.49;
  modUltra.add(piezoR);

  const canMeshTex = makeMeshTexture(14, 2, 'rgba(70,76,84,0.9)');
  const ultraCans = new THREE.Group();
  for (const z of [-0.49, 0.49]) {
    const canSide = new THREE.MeshStandardMaterial({ color: 0xdfe4ea, metalness: 0.55, roughness: 0.28, emissive: 0x3a4048, emissiveIntensity: 0.35 });
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.315, 0.315, 0.46, 40, 1, true), canSide);
    can.rotation.z = Math.PI / 2;
    can.position.set(-0.14, 0.47, z);
    ultraCans.add(can);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.022, 10, 40), nickelMat);
    rim.rotation.y = Math.PI / 2;
    rim.position.set(-0.37, 0.47, z);
    ultraCans.add(rim);
    const grille = new THREE.Mesh(
      new THREE.CircleGeometry(0.292, 36),
      new THREE.MeshStandardMaterial({ map: canMeshTex, color: 0xffffff, emissive: 0x9aa3ad, emissiveIntensity: 0.55, metalness: 0.4, roughness: 0.4, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide }),
    );
    grille.rotation.y = -Math.PI / 2;
    grille.position.set(-0.365, 0.47, z);
    ultraCans.add(grille);
    const back = new THREE.Mesh(new THREE.CircleGeometry(0.315, 36), canSide);
    back.rotation.y = Math.PI / 2;
    back.position.set(0.088, 0.47, z);
    ultraCans.add(back);
    // 网罩下的深色腔体
    const cavity = new THREE.Mesh(new THREE.CircleGeometry(0.29, 32), new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.8 }));
    cavity.rotation.y = -Math.PI / 2;
    cavity.position.set(-0.33, 0.47, z);
    ultraCans.add(cavity);
  }
  modUltra.add(ultraCans);
  // 晶振：银色扁圆金属壳
  const xtal = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 24), nickelMat);
  xtal.rotation.z = Math.PI / 2;
  xtal.scale.set(1, 1, 0.55);
  xtal.position.set(0.07, 0.2, 0.0);
  modUltra.add(xtal);
  const max232 = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.2, 0.3), icBlackMat);
  max232.position.set(0.075, 0.66, 0.0);
  modUltra.add(max232);
  // 背面 4 针弯脚排针
  for (let i = 0; i < 4; i++) {
    const z = -0.3 + i * 0.2;
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.024, 0.024), pinGoldMat);
    p1.position.set(0.22, 0.06, z);
    modUltra.add(p1);
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.12, 0.024), pinGoldMat);
    p2.position.set(0.29, 0.11, z);
    modUltra.add(p2);
  }
  const ultraHeaderBase = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.8), headerPlasticMat);
  ultraHeaderBase.position.set(0.18, 0.07, 0);
  modUltra.add(ultraHeaderBase);

  // ---------- 2D. MQ-135 VOC 气体模块 ----------
  const modVoc = new THREE.Group();
  sensorRoot.add(modVoc);
  shadowFor(modVoc, 1.5, 0.95);
  const vocMaps = makeModulePcbMaps({
    mask: 'blue', w: 1024, h: 640,
    traces: [
      [[0.3, 0.3], [0.5, 0.3], [0.56, 0.38], [0.7, 0.38]],
      [[0.3, 0.7], [0.5, 0.7], [0.56, 0.62], [0.7, 0.62]],
      [[0.72, 0.3], [0.92, 0.3]], [[0.72, 0.5], [0.92, 0.5]], [[0.72, 0.7], [0.92, 0.7]],
      [[0.2, 0.15], [0.8, 0.15]],
    ],
    vias: [[0.5, 0.3], [0.56, 0.62]],
    pads: [
      { u: 0.93, v: 0.3, r: 0.024 }, { u: 0.93, v: 0.5, r: 0.024 }, { u: 0.93, v: 0.7, r: 0.024 },
      { u: 0.3, v: 0.3, r: 0.018 }, { u: 0.3, v: 0.7, r: 0.018 }, { u: 0.22, v: 0.5, r: 0.018 }, { u: 0.38, v: 0.5, r: 0.018 },
    ],
    holes: [[0.04, 0.1], [0.04, 0.9]],
    resistors: [[0.62, 0.5, false, '102'], [0.5, 0.84, true, '103']],
    caps: [[0.66, 0.2, true]],
    outlines: [[0.68, 0.36, 0.1, 0.28]],
    labels: [
      { t: 'MQ-135', u: 0.3, v: 0.88, s: 0.08, bold: true },
      { t: 'AO', u: 0.88, v: 0.3, s: 0.06, align: 'right' },
      { t: 'GND', u: 0.88, v: 0.5, s: 0.06, align: 'right' },
      { t: 'VCC', u: 0.88, v: 0.7, s: 0.06, align: 'right' },
      { t: 'LM393', u: 0.73, v: 0.3, s: 0.05 },
    ],
  }, isSoftware);
  const vocPcb = makeFlatPcb(modVoc, 1.5, 0.95, vocMaps);
  const vocTop = vocPcb.topY;
  addPinHeader(modVoc, 1.5 * 0.43, 0, 3, vocTop, { pitch: 0.19 });
  // MQ-135 传感器：橙色电木底座 + 不锈钢网罩
  const mqX = -0.28;
  const bakeliteMat = new THREE.MeshStandardMaterial({ color: 0xd2701f, roughness: 0.42, metalness: 0.02 });
  const vocBase = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.37, 0.16, 40), bakeliteMat);
  vocBase.position.set(mqX, vocTop + 0.08, 0);
  modVoc.add(vocBase);
  const bakeliteLip = new THREE.Mesh(new THREE.CylinderGeometry(0.375, 0.375, 0.03, 40), bakeliteMat);
  bakeliteLip.position.set(mqX, vocTop + 0.015, 0);
  modVoc.add(bakeliteLip);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 6), tinMat);
    pin.position.set(mqX + Math.cos(a) * 0.22, vocTop - 0.04, Math.sin(a) * 0.22);
    modVoc.add(pin);
  }
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xdde2e8, roughness: 0.3, metalness: 0.55, emissive: 0x3f4650, emissiveIntensity: 0.3 });
  const vocMeshTex = makeMeshTexture(18, 5, 'rgba(236,240,244,0.96)');
  const meshMat = new THREE.MeshStandardMaterial({ map: vocMeshTex, color: 0xffffff, emissive: 0xb8c0c8, emissiveIntensity: 0.55, metalness: 0.4, roughness: 0.35, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
  const vocMeshCap = new THREE.Group();
  vocMeshCap.position.set(mqX, vocTop + 0.16, 0);
  modVoc.add(vocMeshCap);
  const meshWall = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.42, 48, 1, true), meshMat);
  meshWall.position.y = 0.21;
  vocMeshCap.add(meshWall);
  const meshInner = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.4, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.8, side: THREE.BackSide }));
  meshInner.position.y = 0.2;
  vocMeshCap.add(meshInner);
  const steelRingBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.345, 0.345, 0.05, 48, 1, true), steelMat);
  steelRingBottom.position.y = 0.025;
  vocMeshCap.add(steelRingBottom);
  const steelRingTop = new THREE.Mesh(new THREE.CylinderGeometry(0.345, 0.335, 0.06, 48, 1, true), steelMat);
  steelRingTop.position.y = 0.4;
  vocMeshCap.add(steelRingTop);
  const topMeshTex = makeMeshTexture(7, 7, 'rgba(236,240,244,0.96)');
  const topMeshMat = new THREE.MeshStandardMaterial({ map: topMeshTex, color: 0xffffff, emissive: 0xb8c0c8, emissiveIntensity: 0.55, metalness: 0.4, roughness: 0.35, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
  for (const y of [0.425, 0.4]) {
    const topMesh = new THREE.Mesh(new THREE.CircleGeometry(0.325, 40), topMeshMat);
    topMesh.rotation.x = -Math.PI / 2;
    topMesh.position.y = y;
    vocMeshCap.add(topMesh);
  }
  const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.014, 8, 48), steelMat);
  topRim.rotation.x = Math.PI / 2;
  topRim.position.y = 0.43;
  vocMeshCap.add(topRim);
  // 内部：陶瓷管 + 加热丝（透视时可见）
  const sno2Tube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.1, 0.26, 20),
    new THREE.MeshStandardMaterial({ color: 0xe8dcc0, emissive: 0xf97316, emissiveIntensity: 0.25, roughness: 0.6 }),
  );
  sno2Tube.position.set(mqX, vocTop + 0.34, 0);
  modVoc.add(sno2Tube);
  const heaterCoil = new THREE.Mesh(
    new THREE.TorusGeometry(0.115, 0.012, 8, 28),
    new THREE.MeshStandardMaterial({ color: 0xfb923c, emissive: 0xf97316, emissiveIntensity: 1.3 }),
  );
  heaterCoil.rotation.x = Math.PI / 2;
  heaterCoil.position.set(mqX, vocTop + 0.34, 0);
  modVoc.add(heaterCoil);
  addSoic(modVoc, 0.36, -0.22, vocTop, { w: 0.2, d: 0.15, h: 0.04, pins: 4, label: 'LM393' });
  addTrimPot(modVoc, 0.36, 0.2, vocTop, 0.2);
  addSmdLed(modVoc, 0.12, 0.34, vocTop, 0xef4444);
  addSmdLed(modVoc, 0.12, -0.34, vocTop, 0x22c55e);

  // ---------- 2E. MPU6050 GY-521 模块 ----------
  const modMems = new THREE.Group();
  sensorRoot.add(modMems);
  shadowFor(modMems, 1.15, 0.86);
  const memsMaps = makeModulePcbMaps({
    mask: 'purple', w: 768, h: 576,
    traces: [
      [[0.5, 0.5], [0.5, 0.2], [0.2, 0.2], [0.12, 0.12]],
      [[0.56, 0.5], [0.56, 0.26], [0.3, 0.26], [0.12, 0.25]],
      [[0.44, 0.5], [0.44, 0.3], [0.26, 0.36], [0.12, 0.38]],
      [[0.5, 0.58], [0.5, 0.8], [0.3, 0.8], [0.12, 0.62]],
      [[0.6, 0.56], [0.8, 0.56], [0.86, 0.5]],
      [[0.4, 0.44], [0.2, 0.44], [0.12, 0.5]],
      [[0.12, 0.75], [0.4, 0.75]], [[0.12, 0.88], [0.4, 0.88]],
    ],
    vias: [[0.5, 0.2], [0.3, 0.8], [0.8, 0.56]],
    pads: Array.from({ length: 8 }, (_, i) => ({ u: 0.08, v: 0.12 + i * 0.1086, r: 0.03 })),
    holes: [[0.92, 0.12], [0.92, 0.88]],
    resistors: [[0.7, 0.3, true, '102'], [0.7, 0.72, true, '222'], [0.3, 0.62, false, '472']],
    caps: [[0.66, 0.44, false], [0.34, 0.3, true]],
    outlines: [[0.4, 0.38, 0.2, 0.24], [0.76, 0.2, 0.12, 0.16]],
    labels: [
      { t: 'GY-521', u: 0.62, v: 0.88, s: 0.075, bold: true },
      { t: 'MPU6050', u: 0.5, v: 0.68, s: 0.055 },
      { t: 'VCC GND SCL SDA XDA XCL AD0 INT', u: 0.2, v: 0.5, s: 0.04, rot: -Math.PI / 2 },
    ],
  }, isSoftware);
  const memsPcb = makeFlatPcb(modMems, 1.15, 0.86, memsMaps, { edge: pcbPurpleEdgeMat });
  const memsTop = memsPcb.topY;
  addPinHeader(modMems, -1.15 * 0.42, 0, 8, memsTop, { pitch: 0.0934 });
  // 内部 MEMS 结构（透视时打开封装可见）
  const memsDie = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.01, 0.26), new THREE.MeshStandardMaterial({ color: 0x2b3140, roughness: 0.4 }));
  memsDie.position.set(0.06, memsTop + 0.006, 0);
  modMems.add(memsDie);
  for (let i = -2; i <= 2; i++) {
    const fL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 0.012), copperMat);
    fL.position.set(-0.02, memsTop + 0.014, i * 0.04);
    modMems.add(fL);
    const fR = fL.clone();
    fR.position.x = 0.14;
    modMems.add(fR);
  }
  const memsProofMass = new THREE.Group();
  memsProofMass.position.set(0.06, memsTop + 0.016, 0);
  modMems.add(memsProofMass);
  const massCore = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.012, 0.16), goldMat);
  memsProofMass.add(massCore);
  for (let i = -2; i <= 2; i++) {
    const finger = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.008, 0.01), goldMat);
    finger.position.set(0, 0, i * 0.04 + 0.018);
    memsProofMass.add(finger);
  }
  // QFN 封装：平时盖住内部结构
  const qfnMat = new THREE.MeshStandardMaterial({ color: 0x1b1d21, roughness: 0.42, metalness: 0.1 });
  const memsLid = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.045, 0.3), qfnMat);
  memsLid.position.set(0.06, memsTop + 0.0225, 0);
  modMems.add(memsLid);
  const pin1 = new THREE.Mesh(new THREE.CircleGeometry(0.018, 12), new THREE.MeshStandardMaterial({ color: 0x4b4f57, roughness: 0.6 }));
  pin1.rotation.x = -Math.PI / 2;
  pin1.position.set(-0.11, 0.0235, 0.11);
  memsLid.add(pin1);
  const qfnLabelTex = (() => {
    const [c, ctx] = canvas2d(128, 128);
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = 'rgba(200,204,210,0.8)';
    ctx.font = 'bold 20px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('MPU', 64, 50);
    ctx.fillText('6050', 64, 76);
    ctx.font = '14px ui-monospace, monospace';
    ctx.fillText('E47K', 64, 100);
    return toTexture(c);
  })();
  const qfnLabel = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), new THREE.MeshBasicMaterial({ map: qfnLabelTex, transparent: true, depthWrite: false }));
  qfnLabel.rotation.x = -Math.PI / 2;
  qfnLabel.position.y = 0.0235;
  memsLid.add(qfnLabel);
  // QFN 四周焊盘
  for (let i = 0; i < 6; i++) {
    const off = (i - 2.5) * 0.042;
    for (const s of [-1, 1]) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.008, 0.022), tinMat);
      pad.position.set(0.06 + s * 0.165, memsTop + 0.004, off);
      modMems.add(pad);
      const pad2 = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.008, 0.03), tinMat);
      pad2.position.set(0.06 + off, memsTop + 0.004, s * 0.165);
      modMems.add(pad2);
    }
  }
  // 3.3V 稳压器 SOT-23 与小晶振位
  const reg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.035, 0.07), icBlackMat);
  reg.position.set(0.36, memsTop + 0.0175, -0.22);
  modMems.add(reg);

  const sensorModules = { ldr: modLdr, ntc: modNtc, ultrasonic: modUltra, voc: modVoc, mems: modMems };

  // =========================================================
  // STAGE 3: ADS1115 紫色模块 + 0.96 寸 OLED + 12 位指示灯
  // =========================================================
  const adcRoot = new THREE.Group();
  adcRoot.position.set(STAGE_X.adc, 0.16, 0);
  scene.add(adcRoot);
  const adcShadow = makeContactShadow(2.3, 1.9, 0.4);
  adcShadow.position.set(0, 0.003, 0.05);
  adcRoot.add(adcShadow);

  const adsMaps = makeModulePcbMaps({
    mask: 'purple', w: 768, h: 640,
    traces: [
      [[0.5, 0.5], [0.5, 0.2], [0.1, 0.2]],
      [[0.56, 0.5], [0.56, 0.3], [0.9, 0.3]],
      [[0.44, 0.5], [0.44, 0.32], [0.1, 0.32]],
      [[0.5, 0.58], [0.5, 0.8], [0.1, 0.8]],
      [[0.56, 0.58], [0.56, 0.7], [0.9, 0.7]],
      [[0.44, 0.58], [0.44, 0.68], [0.1, 0.56]],
      [[0.1, 0.44], [0.4, 0.44]], [[0.9, 0.44], [0.62, 0.44]],
      [[0.1, 0.9], [0.9, 0.9]],
    ],
    vias: [[0.5, 0.2], [0.56, 0.7], [0.3, 0.9]],
    pads: [
      ...Array.from({ length: 6 }, (_, i) => ({ u: 0.07, v: 0.2 + i * 0.12, r: 0.03 })),
      ...Array.from({ length: 4 }, (_, i) => ({ u: 0.93, v: 0.3 + i * 0.13, r: 0.03 })),
    ],
    resistors: [[0.3, 0.7, true, '103'], [0.72, 0.56, false, '472'], [0.3, 0.44, true, '103']],
    caps: [[0.7, 0.2, true], [0.32, 0.84, false]],
    outlines: [[0.4, 0.4, 0.2, 0.2]],
    labels: [
      { t: 'ADS1115', u: 0.5, v: 0.1, s: 0.07, bold: true },
      { t: '16 BIT ADC', u: 0.5, v: 0.8, s: 0.055 },
      { t: 'VDD GND SCL SDA ADDR ALRT', u: 0.16, v: 0.5, s: 0.035, rot: -Math.PI / 2 },
      { t: 'A0 A1 A2 A3', u: 0.84, v: 0.5, s: 0.035, rot: Math.PI / 2 },
    ],
  }, isSoftware);
  const adcBody = makeFlatPcb(adcRoot, 1.05, 0.88, adsMaps, { bottom: 0, edge: pcbPurpleEdgeMat }).mesh;
  adcBody.position.x = -0.42;
  adcBody.position.z = -0.42;
  const adsTop = 0.045;
  const adsChip = addSoic(adcRoot, -0.42, -0.42, adsTop, { w: 0.2, d: 0.2, h: 0.035, pins: 5, label: '' });
  const msopLabel = (() => {
    const [c, ctx] = canvas2d(128, 128);
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = 'rgba(205,208,214,0.85)';
    ctx.font = 'bold 20px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ADS', 64, 52);
    ctx.fillText('1115', 64, 78);
    return toTexture(c);
  })();
  const msopPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshBasicMaterial({ map: msopLabel, transparent: true, depthWrite: false }));
  msopPlane.rotation.x = -Math.PI / 2;
  msopPlane.position.set(-0.42, adsTop + 0.037, -0.42);
  adcRoot.add(msopPlane);
  addPinHeader(adcRoot, -0.42 - 0.46, -0.42, 6, adsTop, { pitch: 0.105 });
  addPinHeader(adcRoot, -0.42 + 0.46, -0.42, 4, adsTop, { pitch: 0.115 });

  // 0.96 寸 OLED：蓝色小板 + 黑色玻璃面板
  const oledGroup = new THREE.Group();
  oledGroup.position.set(0.22, 0, 0.28);
  oledGroup.rotation.x = -0.32;
  adcRoot.add(oledGroup);
  const oledMaps = makeModulePcbMaps({
    mask: 'blue', w: 768, h: 704,
    traces: [[[0.1, 0.92], [0.9, 0.92]], [[0.2, 0.92], [0.2, 0.8]], [[0.4, 0.92], [0.4, 0.8]], [[0.6, 0.92], [0.6, 0.8]], [[0.8, 0.92], [0.8, 0.8]]],
    pads: Array.from({ length: 4 }, (_, i) => ({ u: 0.2 + i * 0.2, v: 0.94, r: 0.028 })),
    holes: [[0.07, 0.07], [0.93, 0.07]],
    labels: [{ t: 'GND VCC SCL SDA', u: 0.5, v: 0.86, s: 0.045 }, { t: '0.96 OLED', u: 0.5, v: 0.05, s: 0.05 }],
  }, isSoftware);
  const oledBoard = makeFlatPcb(oledGroup, 1.2, 1.1, oledMaps, { thickness: 0.04 }).mesh;
  // 竖起来：板面朝 +z
  oledGroup.remove(oledBoard);
  const oledStand = new THREE.Group();
  oledStand.rotation.x = 0; // group already tilted
  oledGroup.add(oledStand);
  const oledTopMat = pcbTopMaterial(oledMaps);
  const oledPlate = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.1, 0.04), [fr4EdgeMat, fr4EdgeMat, fr4EdgeMat, fr4EdgeMat, oledTopMat, oledTopMat]);
  oledPlate.position.set(0, 0.57, 0);
  oledStand.add(oledPlate);
  // 玻璃面板
  const glassMat = isSoftware
    ? new THREE.MeshStandardMaterial({ color: 0x05070a, roughness: 0.12, metalness: 0.2 })
    : new THREE.MeshPhysicalMaterial({ color: 0x040608, roughness: 0.06, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04 });
  const oledGlass = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.78, 0.025), glassMat);
  oledGlass.position.set(0, 0.62, 0.032);
  oledStand.add(oledGlass);
  const glassGlare = new THREE.Mesh(
    new THREE.PlaneGeometry(1.04, 0.74),
    new THREE.MeshBasicMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.07, depthWrite: false }),
  );
  glassGlare.position.set(0, 0.62, 0.046);
  oledStand.add(glassGlare);
  // 排线（玻璃下方的柔性排线）
  const fpc = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.012), new THREE.MeshStandardMaterial({ color: 0x8a5a22, roughness: 0.5 }));
  fpc.position.set(0, 0.14, 0.026);
  oledStand.add(fpc);
  for (let i = 0; i < 4; i++) {
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.2, 0.024), pinGoldMat);
    pin.position.set(-0.18 + i * 0.12, -0.06, 0);
    oledStand.add(pin);
  }
  const oledHeader = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.09), headerPlasticMat);
  oledHeader.position.set(0, 0.0, 0);
  oledStand.add(oledHeader);

  // Live Oscilloscope CanvasTexture（OLED 黑底蓝白字）
  const scopeCanvas = document.createElement('canvas');
  scopeCanvas.width = 512;
  scopeCanvas.height = 300;
  const scopeCtx = scopeCanvas.getContext('2d');
  const scopeTex = new THREE.CanvasTexture(scopeCanvas);
  scopeTex.colorSpace = THREE.SRGBColorSpace;

  const scopeScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.0, 0.6),
    new THREE.MeshBasicMaterial({ map: scopeTex }),
  );
  scopeScreen.position.set(0, 0.62, 0.047);
  oledStand.add(scopeScreen);

  // 12 个贴片位指示灯：放在 ADC 工位前沿的小板上
  const ledStripMaps = makeModulePcbMaps({
    mask: 'black', w: 1024, h: 128,
    traces: [[[0.02, 0.5], [0.98, 0.5]]],
    labels: [{ t: 'D11', u: 0.04, v: 0.2, s: 0.16 }, { t: 'D0', u: 0.96, v: 0.2, s: 0.16 }],
  }, isSoftware);
  const ledStrip = makeFlatPcb(adcRoot, 1.95, 0.2, ledStripMaps, { thickness: 0.035 }).mesh;
  ledStrip.position.z = 0.98;
  const bitLeds = [];
  for (let i = 0; i < 12; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x1e293b, emissive: 0x10b981, emissiveIntensity: 0.0, roughness: 0.25,
    });
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.06), mat);
    led.position.set(-0.825 + i * 0.15, 0.05, 0.98);
    adcRoot.add(led);
    bitLeds.push(led);
  }

  // =========================================================
  // STAGE 4: MCU 主板 + 3 个执行器（小台灯 / 警示灯+轻触开关 / 4010 风扇）
  // =========================================================
  const actRoot = new THREE.Group();
  actRoot.position.set(STAGE_X.actuator, 0.16, 0);
  scene.add(actRoot);
  const actShadow = makeContactShadow(2.4, 2.7, 0.42);
  actShadow.position.y = 0.003;
  actRoot.add(actShadow);

  const mcuMaps = makeModulePcbMaps({
    mask: 'green', w: 768, h: 896,
    traces: [
      [[0.2, 0.75], [0.2, 0.6], [0.3, 0.55]],
      [[0.3, 0.8], [0.45, 0.8], [0.5, 0.7], [0.5, 0.6]],
      [[0.7, 0.75], [0.7, 0.62], [0.6, 0.58]],
      [[0.25, 0.3], [0.4, 0.3], [0.44, 0.4]],
      [[0.75, 0.3], [0.62, 0.3], [0.58, 0.42]],
      [[0.1, 0.5], [0.9, 0.5]],
      [[0.15, 0.1], [0.85, 0.1]],
      [[0.5, 0.1], [0.5, 0.3]],
    ],
    vias: [[0.2, 0.6], [0.7, 0.62], [0.4, 0.3], [0.5, 0.1]],
    pads: Array.from({ length: 8 }, (_, i) => ({ u: 0.15 + i * 0.1, v: 0.05, r: 0.022 })),
    holes: [[0.06, 0.06], [0.94, 0.06], [0.06, 0.94], [0.94, 0.94]],
    resistors: [[0.36, 0.66, true, '103'], [0.66, 0.7, false, '331'], [0.3, 0.2, true, '472']],
    caps: [[0.62, 0.2, true], [0.44, 0.72, false]],
    outlines: [[0.38, 0.4, 0.24, 0.2], [0.2, 0.72, 0.14, 0.12]],
    labels: [
      { t: 'KIDSLAB MCU', u: 0.5, v: 0.9, s: 0.045, bold: true },
      { t: 'U1', u: 0.36, v: 0.38, s: 0.035 },
      { t: 'THRESHOLD CTRL', u: 0.5, v: 0.15, s: 0.035 },
    ],
  }, isSoftware);
  const mcuBoard = makeFlatPcb(actRoot, 1.95, 2.3, mcuMaps, { thickness: 0.05 }).mesh;
  const mcuTop = 0.05;

  // MCU IC chip + comparator status LED
  const mcuChip = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.06, 0.42, 1, 0.008), icBlackMat);
  mcuChip.position.set(-0.0, mcuTop + 0.03, 0.1);
  actRoot.add(mcuChip);
  for (let i = 0; i < 8; i++) {
    const off = (i - 3.5) * 0.045;
    for (const s of [-1, 1]) {
      const lead = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.022), icPinMat);
      lead.position.set(s * 0.23, mcuTop + 0.008, 0.1 + off);
      actRoot.add(lead);
      const lead2 = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.012, 0.05), icPinMat);
      lead2.position.set(off, mcuTop + 0.008, 0.1 + s * 0.23);
      actRoot.add(lead2);
    }
  }
  const mcuLabel = (() => {
    const [c, ctx] = canvas2d(128, 128);
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = 'rgba(205,208,214,0.8)';
    ctx.font = 'bold 22px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('MCU', 64, 60);
    ctx.font = '14px ui-monospace, monospace';
    ctx.fillText('KL-8', 64, 84);
    return toTexture(c);
  })();
  const mcuLabelPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ map: mcuLabel, transparent: true, depthWrite: false }));
  mcuLabelPlane.rotation.x = -Math.PI / 2;
  mcuLabelPlane.position.set(0, mcuTop + 0.061, 0.1);
  actRoot.add(mcuLabelPlane);

  const statusLedMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.7, roughness: 0.25,
  });
  const statusLed = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.03, 0.05), statusLedMat);
  statusLed.position.set(-0.55, mcuTop + 0.015, 0.78);
  actRoot.add(statusLed);

  // Actuator 1: 写实金属小台灯（左后）
  const actLampGroup = new THREE.Group();
  actLampGroup.position.set(-0.55, mcuTop, -0.62);
  actRoot.add(actLampGroup);
  const lampMetalMat = new THREE.MeshStandardMaterial({ color: 0xb8bec6, roughness: 0.28, metalness: 0.9 });
  const lampPaintMat = new THREE.MeshStandardMaterial({ color: 0x2b3a4a, roughness: 0.38, metalness: 0.55 });
  const actLampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.05, 32), lampPaintMat);
  actLampBase.position.y = 0.025;
  actLampGroup.add(actLampBase);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.95, 14), lampMetalMat);
  pole.position.y = 0.5;
  actLampGroup.add(pole);
  const lampJoint = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10), lampMetalMat);
  lampJoint.position.set(0, 0.97, 0);
  actLampGroup.add(lampJoint);
  const lampArm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 12), lampMetalMat);
  lampArm2.position.set(0.12, 1.05, 0);
  lampArm2.rotation.z = -1.05;
  actLampGroup.add(lampArm2);
  const smartBulbMat = new THREE.MeshStandardMaterial({
    color: 0xdfe6ee, emissive: 0xfacc15, emissiveIntensity: 0.05, roughness: 0.2,
  });
  const smartBulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 18, 14), smartBulbMat);
  smartBulb.position.set(0.27, 1.0, 0);
  actLampGroup.add(smartBulb);
  const lampHaloMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.0, depthWrite: false });
  const lampHalo = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), lampHaloMat);
  lampHalo.position.copy(smartBulb.position);
  actLampGroup.add(lampHalo);
  const actLampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.2, 0.2, 32, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x31445a, roughness: 0.32, metalness: 0.7, side: THREE.DoubleSide }),
  );
  actLampShade.position.set(0.27, 1.1, 0);
  actLampGroup.add(actLampShade);
  const shadeInner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.19, 0.19, 32, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xf1e6c8, roughness: 0.6, side: THREE.BackSide }),
  );
  shadeInner.position.copy(actLampShade.position);
  actLampGroup.add(shadeInner);
  const lampCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 12), lampMetalMat);
  lampCollar.position.set(0.27, 1.21, 0);
  actLampGroup.add(lampCollar);

  // Actuator 2: 轻触开关 + 红色警示灯（前右）
  const actBuzzerGroup = new THREE.Group();
  actBuzzerGroup.position.set(0.55, mcuTop, 0.62);
  actRoot.add(actBuzzerGroup);
  const tactShellMat = new THREE.MeshStandardMaterial({ color: 0xc9ced6, roughness: 0.32, metalness: 0.85 });
  const tactBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.24), new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.5 }));
  tactBase.position.set(-0.32, 0.05, 0.22);
  actBuzzerGroup.add(tactBase);
  const tactLid = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.025, 0.25), tactShellMat);
  tactLid.position.set(-0.32, 0.11, 0.22);
  actBuzzerGroup.add(tactLid);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.03), tinMat);
    leg.position.set(-0.32 + sx * 0.14, 0.006, 0.22 + sz * 0.08);
    actBuzzerGroup.add(leg);
  }
  const tactCap = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.07, 0.06, 20), new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.45 }));
  tactCap.position.set(-0.32, 0.15, 0.22);
  actBuzzerGroup.add(tactCap);
  const beaconBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.1, 28), new THREE.MeshStandardMaterial({ color: 0x1c1f24, roughness: 0.5 }));
  beaconBase.position.y = 0.05;
  actBuzzerGroup.add(beaconBase);
  const beaconDomeMat = new THREE.MeshPhysicalMaterial({
    color: 0x9f1d1d, emissive: 0xef4444, emissiveIntensity: 0.08, roughness: 0.18, transparent: true, opacity: 0.82, clearcoat: 0.8,
  });
  const beaconDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    beaconDomeMat,
  );
  beaconDome.position.y = 0.26;
  actBuzzerGroup.add(beaconDome);
  const beaconGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.17, 0.17, 28, 1, true),
    beaconDomeMat,
  );
  beaconGlass.position.y = 0.18;
  actBuzzerGroup.add(beaconGlass);
  const beaconBulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), new THREE.MeshStandardMaterial({ color: 0xfecaca, emissive: 0xf87171, emissiveIntensity: 0.3 }));
  beaconBulb.position.y = 0.2;
  actBuzzerGroup.add(beaconBulb);
  const alarmRingMat = new THREE.MeshBasicMaterial({ color: 0xf87171, transparent: true, opacity: 0.0, side: THREE.DoubleSide });
  const alarmRing = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.27, 32), alarmRingMat);
  alarmRing.rotation.x = -Math.PI / 2;
  alarmRing.position.y = 0.02;
  actBuzzerGroup.add(alarmRing);

  // Actuator 3: 4010 散热风扇（右后）
  const actFanGroup = new THREE.Group();
  actFanGroup.position.set(0.5, mcuTop, -0.55);
  actRoot.add(actFanGroup);
  const fanPlasticMat = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.62, metalness: 0.04 });
  const FAN = 0.86;
  const fanHousing = new THREE.Mesh(new RoundedBoxGeometry(FAN, FAN, 0.2, 2, 0.05), fanPlasticMat);
  fanHousing.position.y = FAN / 2;
  actFanGroup.add(fanHousing);
  // 圆形风道开孔的视觉：前面板深色圆环
  const fanOpening = new THREE.Mesh(new THREE.CircleGeometry(0.39, 40), new THREE.MeshStandardMaterial({ color: 0x07080a, roughness: 0.9 }));
  fanOpening.position.set(0, FAN / 2, 0.101);
  actFanGroup.add(fanOpening);
  const fanRingFront = new THREE.Mesh(new THREE.TorusGeometry(0.395, 0.012, 8, 48), new THREE.MeshStandardMaterial({ color: 0x2a2d31, roughness: 0.5 }));
  fanRingFront.position.set(0, FAN / 2, 0.102);
  actFanGroup.add(fanRingFront);
  // 四角螺丝孔
  const screwMat = new THREE.MeshStandardMaterial({ color: 0x8d949c, roughness: 0.35, metalness: 0.8 });
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.21, 16), new THREE.MeshStandardMaterial({ color: 0x050607, roughness: 0.8 }));
    hole.rotation.x = Math.PI / 2;
    hole.position.set(sx * (FAN / 2 - 0.075), FAN / 2 + sy * (FAN / 2 - 0.075), 0);
    actFanGroup.add(hole);
    const recess = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.008, 6, 18), screwMat);
    recess.position.set(sx * (FAN / 2 - 0.075), FAN / 2 + sy * (FAN / 2 - 0.075), 0.101);
    actFanGroup.add(recess);
  }
  // 标签贴纸
  const fanSticker = (() => {
    const [c, ctx] = canvas2d(128, 128);
    ctx.fillStyle = '#d9dde2';
    ctx.beginPath(); ctx.arc(64, 64, 62, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 22px ui-sans-serif, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DC 5V', 64, 52);
    ctx.font = '16px ui-sans-serif, sans-serif';
    ctx.fillText('4010', 64, 76);
    ctx.fillText('BRUSHLESS', 64, 96);
    return toTexture(c);
  })();
  const fanRotor = new THREE.Group();
  fanRotor.position.set(0, FAN / 2, 0.06);
  actFanGroup.add(fanRotor);
  const rotorHub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 28), fanPlasticMat);
  rotorHub.rotation.x = Math.PI / 2;
  fanRotor.add(rotorHub);
  const hubLabel = new THREE.Mesh(new THREE.CircleGeometry(0.125, 28), new THREE.MeshStandardMaterial({ map: fanSticker, roughness: 0.5 }));
  hubLabel.position.z = 0.052;
  fanRotor.add(hubLabel);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x3a4048, roughness: 0.3, metalness: 0.05, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0.1, -0.05);
  bladeShape.quadraticCurveTo(0.26, -0.12, 0.37, -0.04);
  bladeShape.quadraticCurveTo(0.4, 0.06, 0.33, 0.13);
  bladeShape.quadraticCurveTo(0.2, 0.12, 0.1, 0.06);
  bladeShape.closePath();
  const bladeGeo = new THREE.ShapeGeometry(bladeShape, 8);
  for (let i = 0; i < 7; i++) {
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    const angle = (i * Math.PI * 2) / 7;
    blade.rotation.z = angle;
    blade.rotation.y = 0.45;
    blade.position.z = -0.01;
    fanRotor.add(blade);
  }
  // 支架筋
  for (let i = 0; i < 4; i++) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.018, 0.012), fanPlasticMat);
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    strut.position.set(Math.cos(a) * 0.2, FAN / 2 + Math.sin(a) * 0.2, -0.09);
    strut.rotation.z = a;
    actFanGroup.add(strut);
  }
  const fanGuard = new THREE.Mesh(new THREE.TorusGeometry(0.001, 0.0005, 4, 6), silverMat);
  fanGuard.visible = false;
  actFanGroup.add(fanGuard);
  const fanGuard2 = fanGuard.clone();
  actFanGroup.add(fanGuard2);
  // 风扇电源线
  const fanWireMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.5 });
  const fanWire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.2, 0.05, -0.1),
    new THREE.Vector3(0.42, 0.03, -0.3),
    new THREE.Vector3(0.3, 0.02, -0.62),
    new THREE.Vector3(0.05, 0.02, -0.7),
  ]), 20, 0.012, 6), fanWireMat);
  actFanGroup.add(fanWire);
  // =========================================================
  // RAYCASTER CLICK SELECTION
  // =========================================================
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downPos = null;

  canvas.addEventListener('pointerdown', (e) => {
    downPos = { x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!downPos) return;
    const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    downPos = null;
    if (dist > 7) return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickables, false);
    if (hits.length > 0) {
      const stageId = hits[0].object.userData.stageId;
      if (stageId && onSelectStage) onSelectStage(stageId);
    }
  });

  // =========================================================
  // STATE & RENDER HELPERS
  // =========================================================
  let currentState = null;
  let currentChain = null;
  let xrayProgress = 0;
  let scopeTimer = 0;
  let elapsed = 0;
  let isDark = true;

  function applyTheme(theme) {
    isDark = theme === 'dark';
    const bgHex = isDark ? 0x1a1410 : 0x6b5340;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 16, 40);
    deskMat.color.setHex(isDark ? 0xd8dee2 : 0xffffff);
    railMat.color.setHex(isDark ? 0x1b1f1e : 0x2a302e);
    hemiLight.intensity = isDark ? 1.18 : 1.3;
    keyLight.intensity = isDark ? 1.55 : 1.5;
  }

  function drawScope(chain, phase) {
    const w = scopeCanvas.width;
    const h = scopeCanvas.height;
    scopeCtx.fillStyle = '#020305';
    scopeCtx.fillRect(0, 0, w, h);

    // Grid
    scopeCtx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    scopeCtx.lineWidth = 1;
    for (let x = 32; x < w; x += 48) {
      scopeCtx.beginPath(); scopeCtx.moveTo(x, 38); scopeCtx.lineTo(x, h - 56); scopeCtx.stroke();
    }
    for (let y = 44; y <= h - 56; y += 38) {
      scopeCtx.beginPath(); scopeCtx.moveTo(18, y); scopeCtx.lineTo(w - 18, y); scopeCtx.stroke();
    }

    // Header
    scopeCtx.fillStyle = '#e2e8f0';
    scopeCtx.font = 'bold 20px ui-monospace, SFMono-Regular, monospace';
    scopeCtx.fillText(`ADC ${chain.adc.bits}-BIT (${chain.adc.levels} LVL)`, 18, 26);
    scopeCtx.fillStyle = '#38bdf8';
    scopeCtx.fillText(`${chain.conditionedVoltage.toFixed(2)}V`, w - 110, 26);

    const { analog, quantized } = generateWaveformSamples(
      chain.conditionedVoltage,
      chain.adc.bits,
      chain.filterEnabled,
      phase,
      46,
    );
    const padL = 20, padR = 20, topY = 44, botY = h - 62;
    const spanX = w - padL - padR;
    const spanY = botY - topY;
    const toY = (v) => botY - (v / V_REF) * spanY;

    // Analog curve (cyan)
    scopeCtx.strokeStyle = '#38bdf8';
    scopeCtx.lineWidth = 2.5;
    scopeCtx.beginPath();
    analog.forEach((v, idx) => {
      const x = padL + (idx / (analog.length - 1)) * spanX;
      const y = toY(v);
      if (idx === 0) scopeCtx.moveTo(x, y);
      else scopeCtx.lineTo(x, y);
    });
    scopeCtx.stroke();

    // Quantized stepped wave (emerald)
    scopeCtx.strokeStyle = '#34d399';
    scopeCtx.lineWidth = 3;
    scopeCtx.beginPath();
    quantized.forEach((v, idx) => {
      const x = padL + (idx / (quantized.length - 1)) * spanX;
      const y = toY(v);
      if (idx === 0) {
        scopeCtx.moveTo(x, y);
      } else {
        const prevY = toY(quantized[idx - 1]);
        scopeCtx.lineTo(x, prevY);
        scopeCtx.lineTo(x, y);
      }
    });
    scopeCtx.stroke();

    // Footer binary readout
    scopeCtx.fillStyle = '#05080c';
    scopeCtx.fillRect(14, h - 50, w - 28, 38);
    scopeCtx.fillStyle = '#34d399';
    scopeCtx.font = 'bold 21px ui-monospace, SFMono-Regular, monospace';
    scopeCtx.fillText(`BIN ${chain.adc.binary}`, 24, h - 24);
    scopeCtx.fillStyle = '#fbbf24';
    scopeCtx.fillText(`#${chain.adc.code}`, w - 115, h - 24);

    scopeTex.needsUpdate = true;
  }

  function updateState(state) {
    currentState = state;
    currentChain = evaluateSignalChain(state);
    for (const id of Object.keys(stimRigs)) {
      stimRigs[id].visible = id === state.sensorId;
      sensorModules[id].visible = id === state.sensorId;
    }
    for (const id of Object.keys(stageRings)) {
      stageRings[id].material.opacity = id === state.selectedStage ? 0.85 : 0.22;
    }

    // Update 12 binary LEDs
    const binPadded = currentChain.adc.binary.padStart(12, '0');
    const activeStart = 12 - currentChain.adc.bits;
    for (let i = 0; i < 12; i++) {
      const mat = bitLeds[i].material;
      if (i < activeStart) {
        mat.color.setHex(0x0f172a);
        mat.emissiveIntensity = 0.0;
      } else if (binPadded[i] === '1') {
        mat.color.setHex(0x34d399);
        mat.emissive.setHex(0x10b981);
        mat.emissiveIntensity = 1.4;
      } else {
        mat.color.setHex(0x1e293b);
        mat.emissiveIntensity = 0.08;
      }
    }
    drawScope(currentChain, elapsed * 1.4);
  }

  let activePresetName = 'overview';
  let portraitMode = isPortrait();

  function setCameraPreset(presetName) {
    activePresetName = presetName || 'overview';
    const map = cameraMap();
    const p = map[activePresetName] || map.overview;
    camGoal.pos.set(...p.pos);
    camGoal.target.set(...p.target);
    camGoal.active = true;
    applyPortraitRoll();
  }

  function applyPortraitRoll() {
    const rolled = isPortrait() && activePresetName === 'overview';
    camera.up.set(rolled ? 1 : 0, rolled ? 0 : 1, 0);
  }

  // Animation loop with real deltaTime & document.hidden pause
  let lastTime = performance.now();
  let rafId = 0;

  function animate(now) {
    rafId = requestAnimationFrame(animate);
    if (document.hidden) {
      lastTime = now;
      return;
    }
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsed += dt;

    if (camGoal.active) {
      const k = 1 - Math.exp(-dt * 5.2);
      camera.position.lerp(camGoal.pos, k);
      controls.target.lerp(camGoal.target, k);
      if (camera.position.distanceTo(camGoal.pos) < 0.03 && controls.target.distanceTo(camGoal.target) < 0.03) {
        camGoal.active = false;
      }
    }
    controls.update();
    if (scene.fog && scene.fog.isFog) {
      const d = camera.position.distanceTo(controls.target);
      scene.fog.near = Math.max(12, d * 1.15);
      scene.fog.far = Math.max(28, d * 2.45);
    }

    if (currentState && currentChain) {
      // Smooth X-Ray open/close
      const targetXray = currentState.xray ? 1 : 0;
      xrayProgress += (targetXray - xrayProgress) * Math.min(1, dt * 7);

      // X-Ray animations per sensor
      ldrCap.position.y = ldrTop + 0.1 + xrayProgress * 0.55;
      ldrCap.material.opacity = 0.28 * xrayProgress;

      ntcShell.position.y = ntcTop + 0.2 + xrayProgress * 0.6;
      ntcShell.material.opacity = 1 - xrayProgress * 0.7;
      ntcShell.material.transparent = xrayProgress > 0.01;

      // Slide the cans forward off the transducers instead of lifting them into the air.
      ultraCans.position.x = -xrayProgress * 0.22;
      ultraCans.position.y = xrayProgress * 0.42;
      ultraCans.traverse((obj) => {
        if (obj.isMesh && obj.material) {
          obj.material.transparent = true;
          obj.material.opacity = 1 - xrayProgress * 0.72;
        }
      });

      vocMeshCap.position.y = vocTop + 0.16 + xrayProgress * 0.85;

      memsLid.position.y = memsTop + 0.0225 + xrayProgress * 0.6;
      memsLid.material.transparent = xrayProgress > 0.01;
      memsLid.material.opacity = 1 - xrayProgress * 0.7;

      // Sensor-specific live physics animations
      const sid = currentState.sensorId;
      const val = currentChain.value;
      const spec = currentChain.spec;
      const norm = (val - spec.min) / (spec.max - spec.min);

      if (sid === 'ldr') {
        lampBulbMat.emissiveIntensity = 0.15 + norm * 2.4;
        lightConeMat.opacity = 0.04 + norm * 0.28;
        ldrTrackMat.emissiveIntensity = 0.18 + norm * 1.1;
        const speed = 0.4 + norm * 2.4;
        beamCore.material.opacity = 0.05 + norm * 0.3;
        lightPoolMat.opacity = 0.04 + norm * 0.32;
        for (const dot of photonDots) dot.visible = false;
        for (const c of ldrCarriers) {
          const p = (c.userData.phase + elapsed * speed * 0.65) % 1;
          c.position.set(-0.62 + p * 0.2, ldrTop + 0.1, -0.02 + c.userData.lane);
        }
      } else if (sid === 'ntc') {
        const hotColor = new THREE.Color().setHSL(0.62 - norm * 0.60, 0.88, 0.52);
        heatCoilMat.color.copy(hotColor);
        heatCoilMat.emissive.copy(hotColor);
        heatCoilMat.emissiveIntensity = 0.35 + norm * 1.3;
        ntcCoreMat.emissiveIntensity = 0.25 + norm * 1.2;
        ntcCoreMat.emissiveIntensity = 0.3 + norm * 1.1;
        ntcCore.rotation.y += dt * (0.5 + norm * 3.5);
        heatWaveMat.color.copy(hotColor);
        for (const w of heatWaves) {
          const p = (w.userData.phase + elapsed * (0.35 + norm * 0.8)) % 1;
          w.position.set(0.45 + p * 2.45, 0.55 + Math.sin(p * Math.PI * 3 + elapsed * 3) * 0.16, w.userData.z);
        }
      } else if (sid === 'ultrasonic') {
        // Closer distance = plate closer to sensor (+x)
        const plateX = 0.85 - norm * 1.75;
        obstacleGroup.position.x = plateX;
        const sensorFaceX = 2.95; // relative to stimRoot
        for (const r of sonarOutRings) {
          const p = (r.userData.phase + elapsed * 0.9) % 1;
          r.position.set(sensorFaceX - p * (sensorFaceX - plateX), 0.76, -0.32);
          const sc = 0.6 + p * 1.6;
          r.scale.set(sc, sc, 1);
          r.material.opacity = (1 - p) * 0.75;
        }
        for (const r of sonarInRings) {
          const p = (r.userData.phase + elapsed * 0.9) % 1;
          r.position.set(plateX + p * (sensorFaceX - plateX), 0.76, 0.32);
          const sc = 0.7 + p * 1.4;
          r.scale.set(sc, sc, 1);
          r.material.opacity = (1 - p) * 0.7;
        }
      } else if (sid === 'voc') {
        const visibleCount = Math.max(2, Math.round(norm * vocMolecules.length));
        vocMolecules.forEach((m, idx) => {
          m.visible = idx < visibleCount;
          const p = (m.userData.phase + elapsed * (0.28 + norm * 0.38)) % 1;
          m.position.set(
            0.2 + p * 2.85,
            0.92 + Math.sin(p * Math.PI * 2 + m.userData.seed) * 0.28,
            Math.cos(p * Math.PI * 2 + m.userData.seed) * 0.36,
          );
        });
        heaterCoil.material.emissiveIntensity = 1.0 + Math.sin(elapsed * 5) * 0.25;
      } else if (sid === 'mems') {
        const rad = (val * Math.PI) / 180;
        tiltDeck.rotation.z = -rad * 0.75;
        levelBubble.position.x = Math.sin(rad) * 0.45;
        // Proof mass shifts laterally inside MEMS comb capacitors
        memsProofMass.position.x = Math.sin(rad) * 0.16;
      }

      // Signal flow pulses along bus
      const sigSpeed = 0.45 + (currentChain.conditionedVoltage / V_REF) * 1.1;
      for (const p of analogPulses) {
        const prog = (p.userData.phase + elapsed * sigSpeed) % 1;
        if (analogCurves[0]) analogCurves[0].getPoint(((prog % 1) + 1) % 1, p.position);
        p.position.y += 0.03;
      }
      for (const d of digitalPulses) {
        const prog = (d.userData.phase + elapsed * 0.85) % 1;
        if (digitalCurves[0]) digitalCurves[0].getPoint(((prog % 1) + 1) % 1, d.position);
        d.position.y += 0.03;
      }

      // Actuators reaction
      const triggered = currentChain.trigger.triggered;
      const actType = currentChain.trigger.actuator;
      statusLedMat.color.setHex(triggered ? 0xf59e0b : 0x22c55e);
      statusLedMat.emissive.setHex(triggered ? 0xf59e0b : 0x22c55e);

      // Lamp
      const lampOn = triggered && actType === 'lamp';
      smartBulbMat.color.setHex(lampOn ? 0xfef08a : 0x64748b);
      smartBulbMat.emissiveIntensity = lampOn ? 2.2 : 0.05;
      lampHaloMat.opacity = lampOn ? 0.12 + Math.sin(elapsed * 5) * 0.03 : 0.0;

      // Buzzer / Beacon
      const buzzerOn = triggered && actType === 'buzzer';
      const blink = buzzerOn ? (0.6 + 0.4 * Math.sin(elapsed * 12)) : 0;
      beaconDomeMat.emissiveIntensity = buzzerOn ? 0.8 + blink * 1.6 : 0.08;
      alarmRingMat.opacity = buzzerOn ? (1 - ((elapsed * 2.2) % 1)) * 0.75 : 0.0;
      const rScale = 0.8 + ((elapsed * 2.2) % 1) * 1.5;
      alarmRing.scale.set(rScale, rScale, 1);

      // Fan
      const fanOn = triggered && actType === 'fan';
      fanRotor.rotation.z -= dt * (fanOn ? 14.0 : 0.6);

      // Throttled live oscilloscope redraw (~15 fps)
      scopeTimer += dt;
      if (scopeTimer >= 0.066) {
        scopeTimer = 0;
        drawScope(currentChain, elapsed * 1.6);
      }
    }

    renderer.render(scene, camera);
  }

  applyPortraitRoll();
  applyTheme(document.documentElement.dataset.theme || 'dark');
  rafId = requestAnimationFrame(animate);

  function handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    const nowPortrait = isPortrait();
    if (nowPortrait !== portraitMode) {
      portraitMode = nowPortrait;
      setCameraPreset(activePresetName);
    }
  }
  window.addEventListener('resize', handleResize);

  return {
    updateState,
    setCameraPreset,
    setTheme: applyTheme,
    dispose() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      if (pmremGen) pmremGen.dispose();
      renderer.dispose();
    },
  };
}
