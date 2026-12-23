import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

// Math (x, y) → world: X = x·S, Y = BASE_Y + y·S, the glass board stands in the z = 0 plane.
const S = 0.5;
const BASE_Y = 2.62;
const XM = 6;
const YM = 4.5;
const BOARD_W = 13.4 * S;
const BOARD_H = 9.8 * S;
const CURVE_Z = 0.14;
const GHOST_Z = 0.1;
const MAX_MARKS = 10;

const VIEWS = {
  front: { yaw: 0, pitch: 0.03, zoom: 0.98 },
  oblique: { yaw: 0.42, pitch: 0.18, zoom: 1.04 },
  top: { yaw: -0.32, pitch: 0.9, zoom: 1.06 },
};

const wx = (x) => x * S;
const wy = (y) => BASE_Y + y * S;

function canvasTexture(width, height, draw) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const ctx = canvas.getContext('2d');
  draw?.(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { canvas, ctx, texture };
}

export function createGrapherScene({ canvas, cssVar, onFirstInteract, onProbe }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  if (!renderer.getContext()) return null;

  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 0.1, 120);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.fog = new THREE.Fog(0xffffff, 18, 46);

  const col = (name, fallback = '#888888') => new THREE.Color(cssVar(name) || fallback);
  const palette = {};
  function readPalette() {
    palette.curve = col('--curve', '#ff5d8f');
    palette.core = col('--curve-core', '#fff2a8');
    palette.ghost = col('--ghost', '#8f7bff');
    palette.axisX = col('--axis-x', '#ff8a3d');
    palette.axisY = col('--axis-y', '#22b8cf');
    palette.grid = col('--grid-line', '#3b3356');
    palette.vertex = col('--mark-vertex', '#ffc23d');
    palette.zero = col('--mark-zero', '#1fb8cc');
    palette.yint = col('--mark-yint', '#ff5d8f');
    palette.probe = col('--probe', '#ffe066');
    palette.stageA = col('--stage-a', '#f4efe7');
    palette.stageB = col('--stage-b', '#cfc4b3');
    palette.label = cssVar('--ink') || '#2b2440';
  }
  readPalette();
  const isDark = () => document.documentElement.dataset.theme === 'dark';

  // ------------------------------------------------------------ lights
  const hemi = new THREE.HemisphereLight(0xfff4e5, 0x2a2438, 0.75);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff7ea, 2.1);
  key.position.set(4.5, 9, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 7, bottom: -3, near: 1, far: 30 });
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x9db7ff, 0.55);
  fill.position.set(-7, 4, 3);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffd6f0, 0.6);
  rim.position.set(0, 6, -8);
  scene.add(rim);

  // ------------------------------------------------------------ floor & pedestal
  const shadowMat = new THREE.ShadowMaterial({ opacity: 0.25 });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 64), shadowMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.2;
  ground.receiveShadow = true;
  scene.add(ground);

  const floorMat = new THREE.MeshPhysicalMaterial({ color: palette.stageA, roughness: 0.22, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12, transparent: true, opacity: 0.55 });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(7.4, 96), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.195;
  floor.receiveShadow = true;
  scene.add(floor);

  const plinthMat = new THREE.MeshPhysicalMaterial({ color: palette.stageB, roughness: 0.55, metalness: 0.1, clearcoat: 0.4 });
  const plinth = new THREE.Mesh(new RoundedBoxGeometry(BOARD_W + 1.1, 0.22, 2.3, 4, 0.08), plinthMat);
  plinth.position.set(0, -0.09, 0.2);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  scene.add(plinth);
  const seamMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: palette.curve, emissiveIntensity: 1.2, roughness: 0.4 });
  const seam = new THREE.Mesh(new RoundedBoxGeometry(BOARD_W + 0.8, 0.03, 2.0, 2, 0.012), seamMat);
  seam.position.set(0, 0.03, 0.2);
  scene.add(seam);
  const topMat = new THREE.MeshPhysicalMaterial({ color: palette.stageA, roughness: 0.3, metalness: 0.04, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  const top = new THREE.Mesh(new RoundedBoxGeometry(BOARD_W + 0.7, 0.08, 1.9, 4, 0.035), topMat);
  top.position.set(0, 0.08, 0.2);
  top.castShadow = true;
  top.receiveShadow = true;
  scene.add(top);

  // ------------------------------------------------------------ glass board + metal frame
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05,
    transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false,
  });
  const glass = new THREE.Mesh(new RoundedBoxGeometry(BOARD_W, BOARD_H, 0.05, 3, 0.02), glassMat);
  glass.position.set(0, BASE_Y, 0);
  glass.renderOrder = 1;
  scene.add(glass);

  const metalMat = new THREE.MeshStandardMaterial({ color: 0xc9ced8, metalness: 0.92, roughness: 0.28 });
  const frame = new THREE.Group();
  const barGeoH = new THREE.CylinderGeometry(0.045, 0.045, BOARD_W, 20);
  const barGeoV = new THREE.CylinderGeometry(0.045, 0.045, BOARD_H, 20);
  for (const sy of [-1, 1]) {
    const bar = new THREE.Mesh(barGeoH, metalMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, BASE_Y + (sy * BOARD_H) / 2, 0);
    bar.castShadow = true;
    frame.add(bar);
  }
  for (const sx of [-1, 1]) {
    const bar = new THREE.Mesh(barGeoV, metalMat);
    bar.position.set((sx * BOARD_W) / 2, BASE_Y, 0);
    bar.castShadow = true;
    frame.add(bar);
    for (const sy of [-1, 1]) {
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), metalMat);
      knob.position.set((sx * BOARD_W) / 2, BASE_Y + (sy * BOARD_H) / 2, 0);
      knob.castShadow = true;
      frame.add(knob);
    }
    const foot = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.22, 0.5, 3, 0.05), metalMat);
    foot.position.set((sx * BOARD_W) / 2, 0.2, 0);
    foot.castShadow = true;
    frame.add(foot);
  }
  scene.add(frame);

  // grid printed on the glass: minor every 0.5, major every 1, frame of the window
  const PX = 100;
  const gridTex = canvasTexture(1340, 980, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.clearRect(0, 0, w, h);
    for (let i = -XM * 2; i <= XM * 2; i += 1) {
      const major = i % 2 === 0;
      ctx.strokeStyle = major ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.28)';
      ctx.lineWidth = major ? 2.4 : 1.2;
      const x = cx + (i / 2) * PX;
      ctx.beginPath(); ctx.moveTo(x, cy - YM * PX); ctx.lineTo(x, cy + YM * PX); ctx.stroke();
    }
    for (let j = -YM * 2; j <= YM * 2; j += 1) {
      const major = j % 2 === 0;
      ctx.strokeStyle = major ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.28)';
      ctx.lineWidth = major ? 2.4 : 1.2;
      const y = cy + (j / 2) * PX;
      ctx.beginPath(); ctx.moveTo(cx - XM * PX, y); ctx.lineTo(cx + XM * PX, y); ctx.stroke();
    }
  }).texture;
  gridTex.anisotropy = 8;
  const gridMat = new THREE.MeshBasicMaterial({ map: gridTex, transparent: true, opacity: 0.5, color: palette.grid, depthWrite: false });
  const grid = new THREE.Mesh(new THREE.PlaneGeometry(13.4 * S, 9.8 * S), gridMat);
  grid.position.set(0, BASE_Y, 0.03);
  grid.renderOrder = 2;
  scene.add(grid);

  // ------------------------------------------------------------ axes, ticks, labels
  const axisXMat = new THREE.MeshStandardMaterial({ color: palette.axisX, emissive: palette.axisX, emissiveIntensity: 0.7, roughness: 0.3, metalness: 0.2 });
  const axisYMat = new THREE.MeshStandardMaterial({ color: palette.axisY, emissive: palette.axisY, emissiveIntensity: 0.7, roughness: 0.3, metalness: 0.2 });
  const axes = new THREE.Group();
  const xShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, (XM + 0.5) * 2 * S, 16), axisXMat);
  xShaft.rotation.z = Math.PI / 2;
  xShaft.position.set(0, wy(0), 0.06);
  xShaft.castShadow = true;
  axes.add(xShaft);
  const xHead = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 20), axisXMat);
  xHead.rotation.z = -Math.PI / 2;
  xHead.position.set(wx(XM + 0.5) + 0.1, wy(0), 0.06);
  axes.add(xHead);
  const yShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, (YM + 0.3) * 2 * S, 16), axisYMat);
  yShaft.position.set(0, wy(0), 0.06);
  yShaft.castShadow = true;
  axes.add(yShaft);
  const yHead = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 20), axisYMat);
  yHead.position.set(0, wy(YM + 0.3) + 0.1, 0.06);
  axes.add(yHead);
  const tickGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.16, 8);
  for (let i = -XM; i <= XM; i += 1) {
    if (!i) continue;
    const t = new THREE.Mesh(tickGeo, axisXMat);
    t.position.set(wx(i), wy(0), 0.06);
    axes.add(t);
  }
  for (let j = -4; j <= 4; j += 1) {
    if (!j) continue;
    const t = new THREE.Mesh(tickGeo, axisYMat);
    t.rotation.z = Math.PI / 2;
    t.position.set(0, wy(j), 0.06);
    axes.add(t);
  }
  scene.add(axes);

  const labels = [];
  function makeLabel(text, size = 0.24, bold = false) {
    const { canvas: cv, ctx, texture } = canvasTexture(128, 64);
    const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(size * 2, size, 1);
    sprite.renderOrder = 6;
    const label = { sprite, cv, ctx, texture, text, bold };
    labels.push(label);
    drawLabel(label);
    return sprite;
  }
  function drawLabel(label) {
    const { ctx, cv } = label;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.font = (label.bold ? '800 ' : '700 ') + (label.bold ? 46 : 38) + 'px ui-rounded, -apple-system, "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = palette.label;
    ctx.fillText(label.text, cv.width / 2, cv.height / 2 + 2);
    label.texture.needsUpdate = true;
  }
  for (let i = -XM; i <= XM; i += 1) {
    if (!i || i % 2) continue;
    const s = makeLabel(String(i).replace('-', '−'));
    s.position.set(wx(i), wy(0) - 0.2, 0.08);
    scene.add(s);
  }
  for (let j = -4; j <= 4; j += 1) {
    if (!j || j % 2) continue;
    const s = makeLabel(String(j).replace('-', '−'));
    s.position.set(-0.26, wy(j), 0.08);
    scene.add(s);
  }
  const xLabel = makeLabel('x', 0.34, true);
  xLabel.position.set(wx(XM + 0.5) + 0.2, wy(0) - 0.24, 0.08);
  scene.add(xLabel);
  const yLabel = makeLabel('y', 0.34, true);
  yLabel.position.set(0.28, wy(YM + 0.3) + 0.1, 0.08);
  scene.add(yLabel);
  const oLabel = makeLabel('O', 0.26, true);
  oLabel.position.set(-0.2, wy(0) - 0.2, 0.08);
  scene.add(oLabel);

  // ------------------------------------------------------------ glow sprites & flow texture
  const glowTex = canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }).texture;
  const glowMats = [];
  function glow(color, size) {
    const mat = new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 });
    glowMats.push(mat);
    const s = new THREE.Sprite(mat);
    s.scale.set(size, size, 1);
    s.renderOrder = 5;
    return s;
  }

  const flowImage = canvasTexture(512, 8, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    for (let i = 0; i <= 4; i += 1) {
      g.addColorStop(i / 4, 'rgb(150,150,150)');
      if (i < 4) g.addColorStop(i / 4 + 0.08, 'rgb(255,255,255)');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }).texture;
  flowImage.wrapS = THREE.RepeatWrapping;
  flowImage.colorSpace = THREE.NoColorSpace;

  // ------------------------------------------------------------ curve tubes
  const curveGroup = new THREE.Group();
  scene.add(curveGroup);
  const ghostGroup = new THREE.Group();
  scene.add(ghostGroup);
  const haloMat = new THREE.MeshPhysicalMaterial({
    color: palette.curve, emissive: palette.curve, emissiveIntensity: 0.35, roughness: 0.12, metalness: 0.1,
    clearcoat: 1, clearcoatRoughness: 0.08, transparent: true, opacity: 0.42, depthWrite: false,
  });
  const coreMat = new THREE.MeshStandardMaterial({ color: palette.core, emissive: palette.core, emissiveIntensity: 1.4, emissiveMap: flowImage, roughness: 0.3 });
  const ghostHaloMat = new THREE.MeshPhysicalMaterial({
    color: palette.ghost, emissive: palette.ghost, emissiveIntensity: 0.5, roughness: 0.2,
    transparent: true, opacity: 0.26, depthWrite: false,
  });
  const ghostCoreMat = new THREE.MeshStandardMaterial({ color: palette.ghost, emissive: palette.ghost, emissiveIntensity: 0.9, transparent: true, opacity: 0.55, depthWrite: false });

  function clearGroup(group) {
    for (const child of [...group.children]) {
      child.geometry?.dispose();
      group.remove(child);
    }
  }
  function buildTubes(group, segments, z, rCore, rHalo, matCore, matHalo, castShadow) {
    clearGroup(group);
    for (const seg of segments) {
      if (seg.length < 2) continue;
      const pts = seg.map((p) => new THREE.Vector3(wx(p.x), wy(p.y), z));
      const path = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
      const n = Math.max(8, Math.min(320, Math.round(pts.length * 1.4)));
      const halo = new THREE.Mesh(new THREE.TubeGeometry(path, n, rHalo, 14, false), matHalo);
      halo.renderOrder = 4;
      halo.castShadow = castShadow;
      group.add(halo);
      const core = new THREE.Mesh(new THREE.TubeGeometry(path, n, rCore, 10, false), matCore);
      core.renderOrder = 3;
      group.add(core);
    }
  }
  let curveLength = 1;
  let lastActive = performance.now();
  const wake = () => { lastActive = performance.now(); };
  function setCurve(segments) {
    wake();
    buildTubes(curveGroup, segments, CURVE_Z, 0.032, 0.075, coreMat, haloMat, true);
    let len = 0;
    for (const seg of segments) for (let i = 1; i < seg.length; i += 1) len += Math.hypot(seg[i].x - seg[i - 1].x, seg[i].y - seg[i - 1].y);
    curveLength = Math.max(1, len);
    flowImage.repeat.x = Math.max(1, Math.round(curveLength * S * 0.6 / Math.max(1, segments.length)));
  }
  function setGhost(segments) {
    if (!segments) { clearGroup(ghostGroup); return; }
    buildTubes(ghostGroup, segments, GHOST_Z, 0.022, 0.06, ghostCoreMat, ghostHaloMat, false);
  }

  // ------------------------------------------------------------ key-point markers
  const markMats = {
    vertex: new THREE.MeshPhysicalMaterial({ color: palette.vertex, emissive: palette.vertex, emissiveIntensity: 0.6, metalness: 0.3, roughness: 0.18, clearcoat: 1 }),
    zero: new THREE.MeshPhysicalMaterial({ color: palette.zero, emissive: palette.zero, emissiveIntensity: 0.55, metalness: 0.1, roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.92 }),
    yint: new THREE.MeshPhysicalMaterial({ color: palette.yint, emissive: palette.yint, emissiveIntensity: 0.6, metalness: 0.2, roughness: 0.2, clearcoat: 1 }),
  };
  const diamondGeo = new THREE.OctahedronGeometry(0.13, 0);
  const dropBulbGeo = new THREE.SphereGeometry(0.095, 24, 16);
  const dropTipGeo = new THREE.ConeGeometry(0.093, 0.2, 24, 1, true);
  const ringGeo = new THREE.TorusGeometry(0.13, 0.028, 12, 36);
  const dotGeo = new THREE.SphereGeometry(0.055, 16, 12);

  function makeMarker(kind) {
    const g = new THREE.Group();
    const body = new THREE.Group();
    g.add(body);
    if (kind === 'vertex') {
      const d = new THREE.Mesh(diamondGeo, markMats.vertex);
      d.scale.set(1, 1.4, 1);
      d.castShadow = true;
      body.add(d);
      g.add(glow(palette.vertex, 0.75));
    } else if (kind === 'zero') {
      const bulb = new THREE.Mesh(dropBulbGeo, markMats.zero);
      bulb.position.y = 0.3;
      const tip = new THREE.Mesh(dropTipGeo, markMats.zero);
      tip.rotation.x = Math.PI;
      tip.position.y = 0.17;
      body.add(bulb, tip);
      bulb.castShadow = true;
      const glowS = glow(palette.zero, 0.6);
      glowS.position.y = 0.26;
      g.add(glowS);
      const dot = new THREE.Mesh(dotGeo, markMats.zero);
      g.add(dot);
    } else {
      const ring = new THREE.Mesh(ringGeo, markMats.yint);
      const dot = new THREE.Mesh(dotGeo, markMats.yint);
      ring.castShadow = true;
      body.add(ring, dot);
      g.add(glow(palette.yint, 0.7));
    }
    g.userData = { kind, body, pulse: 0 };
    g.visible = false;
    scene.add(g);
    return g;
  }
  const pools = { vertex: [], zero: [], yint: [] };
  function placeMarks(kind, points) {
    const pool = pools[kind];
    for (let i = 0; i < Math.min(points.length, MAX_MARKS); i += 1) {
      if (!pool[i]) pool[i] = makeMarker(kind);
      const m = pool[i];
      const p = points[i];
      m.visible = p.y >= -YM - 1e-6 && p.y <= YM + 1e-6;
      m.position.set(wx(p.x), wy(p.y), CURVE_Z + 0.02);
      m.userData.x = p.x;
    }
    for (let i = points.length; i < pool.length; i += 1) pool[i].visible = false;
  }
  function setMarkers({ vertex = [], zeros = [], yint = [] }) {
    placeMarks('vertex', vertex);
    placeMarks('zero', zeros);
    placeMarks('yint', yint);
  }
  function pulseMarker(kind, x) {
    for (const m of pools[kind] || []) if (m.visible && Math.abs(m.userData.x - x) < 1e-3) m.userData.pulse = 1;
  }

  // ------------------------------------------------------------ probe bead, drop lines, tangent arrow
  const probeMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, emissive: palette.probe, emissiveIntensity: 1.6, roughness: 0.1, clearcoat: 1 });
  const probe = new THREE.Mesh(new THREE.SphereGeometry(0.12, 32, 20), probeMat);
  probe.castShadow = true;
  const probeGlow = glow(palette.probe, 1.0);
  probe.add(probeGlow);
  const probeLight = new THREE.PointLight(palette.probe, 1.4, 2.6, 1.8);
  probe.add(probeLight);
  scene.add(probe);

  const dashMat = new THREE.LineDashedMaterial({ color: palette.probe, dashSize: 0.1, gapSize: 0.07, transparent: true, opacity: 0.9 });
  const dropX = new THREE.Line(new THREE.BufferGeometry(), dashMat);
  const dropY = new THREE.Line(new THREE.BufferGeometry(), dashMat);
  scene.add(dropX, dropY);
  const footMat = new THREE.MeshStandardMaterial({ color: palette.probe, emissive: palette.probe, emissiveIntensity: 1 });
  const footX = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), footMat);
  const footY = footX.clone();
  scene.add(footX, footY);

  const arrowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: palette.probe, emissiveIntensity: 0.9, roughness: 0.3 });
  const arrow = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.1, 10), arrowMat);
  shaft.rotation.z = Math.PI / 2;
  arrow.add(shaft);
  for (const sx of [-1, 1]) {
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 16), arrowMat);
    head.rotation.z = -sx * Math.PI / 2;
    head.position.x = sx * 0.6;
    arrow.add(head);
  }
  scene.add(arrow);

  let probeState = { x: 0, y: 0, slope: 0, visible: false };
  const probeShown = new THREE.Vector3();
  let probeInit = false;
  function setProbe({ x, y, slope, visible }) {
    wake();
    probeState = { x, y, slope, visible: Boolean(visible) };
    if (!probeInit) { probeShown.set(wx(x), wy(y), CURVE_Z); probeInit = true; }
  }
  function drawProbe(dt) {
    const vis = probeState.visible;
    for (const o of [probe, dropX, dropY, footX, footY, arrow]) o.visible = vis;
    if (!vis) return;
    const goal = new THREE.Vector3(wx(probeState.x), wy(probeState.y), CURVE_Z);
    probeShown.lerp(goal, Math.min(1, dt * 18));
    probe.position.copy(probeShown);
    const px = probeShown.x;
    const py = probeShown.y;
    dropX.geometry.setFromPoints([new THREE.Vector3(px, py, CURVE_Z), new THREE.Vector3(px, wy(0), 0.07)]);
    dropX.computeLineDistances();
    dropY.geometry.setFromPoints([new THREE.Vector3(px, py, CURVE_Z), new THREE.Vector3(0, py, 0.07)]);
    dropY.computeLineDistances();
    footX.position.set(px, wy(0), 0.07);
    footY.position.set(0, py, 0.07);
    arrow.position.copy(probeShown);
    arrow.rotation.z = Math.atan(probeState.slope);
  }

  // ------------------------------------------------------------ stardust
  const moteCount = 260;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i += 1) {
    motePos[i * 3] = (Math.random() - 0.5) * 22;
    motePos[i * 3 + 1] = Math.random() * 9 - 0.5;
    motePos[i * 3 + 2] = (Math.random() - 0.5) * 16 - 2;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({ size: 0.05, map: glowTex, transparent: true, opacity: 0.7, depthWrite: false });
  const motes = new THREE.Points(moteGeo, moteMat);
  scene.add(motes);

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
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 16, 512);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    if (scene.background?.isTexture) scene.background.dispose();
    scene.background = tex;
    scene.fog.color.set(cssVar('--scene-c'));
    const dark = isDark();
    shadowMat.opacity = parseFloat(cssVar('--scene-shadow')) || 0.26;
    floorMat.color.copy(palette.stageA);
    floorMat.opacity = dark ? 0.35 : 0.55;
    plinthMat.color.copy(palette.stageB);
    topMat.color.copy(palette.stageA);
    seamMat.emissive.copy(palette.curve);
    glassMat.color.set(dark ? 0x9fb4ff : 0xffffff);
    glassMat.opacity = dark ? 0.1 : 0.2;
    gridMat.color.copy(palette.grid);
    gridMat.opacity = dark ? 0.42 : 0.5;
    axisXMat.color.copy(palette.axisX); axisXMat.emissive.copy(palette.axisX);
    axisYMat.color.copy(palette.axisY); axisYMat.emissive.copy(palette.axisY);
    axisXMat.emissiveIntensity = axisYMat.emissiveIntensity = dark ? 0.9 : 0.45;
    haloMat.color.copy(palette.curve); haloMat.emissive.copy(palette.curve);
    haloMat.emissiveIntensity = dark ? 0.55 : 0.15;
    coreMat.color.copy(dark ? palette.core : palette.curve);
    coreMat.emissive.copy(dark ? palette.core : palette.curve);
    coreMat.emissiveIntensity = dark ? 1.6 : 1.1;
    haloMat.opacity = dark ? 0.42 : 0.5;
    ghostHaloMat.color.copy(palette.ghost); ghostHaloMat.emissive.copy(palette.ghost);
    ghostCoreMat.color.copy(palette.ghost); ghostCoreMat.emissive.copy(palette.ghost);
    for (const k of ['vertex', 'zero', 'yint']) {
      markMats[k].color.copy(palette[k]);
      markMats[k].emissive.copy(palette[k]);
    }
    probeMat.emissive.copy(palette.probe);
    probeLight.color.copy(palette.probe);
    dashMat.color.copy(palette.probe);
    footMat.color.copy(palette.probe); footMat.emissive.copy(palette.probe);
    arrowMat.emissive.copy(palette.probe);
    for (const m of glowMats) {
      m.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
      m.opacity = dark ? 0.6 : 0.32;
      m.needsUpdate = true;
    }
    moteMat.color.set(dark ? 0xcfe8ff : 0x9a8fc0);
    moteMat.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
    moteMat.opacity = dark ? 0.8 : 0.45;
    moteMat.needsUpdate = true;
    for (const l of labels) drawLabel(l);
    hemi.intensity = dark ? 0.55 : 0.85;
    key.intensity = dark ? 1.7 : 2.1;
    renderer.toneMappingExposure = dark ? 1.0 : 1.04;
  }

  // ------------------------------------------------------------ camera & input
  const look = new THREE.Vector3(0, BASE_Y - 0.05, 0);
  let yaw = VIEWS.oblique.yaw;
  let pitch = VIEWS.oblique.pitch;
  let zoom = VIEWS.oblique.zoom;
  let goal = null;
  let inset = 0;
  let insetY = 0;
  const portrait = () => innerWidth / Math.max(1, innerHeight) < 0.9;
  if (portrait()) yaw *= 0.5;

  function baseRadius() {
    const w = Math.max(1, innerWidth - inset * 2);
    const a = w / Math.max(1, innerHeight);
    const t = Math.tan(THREE.MathUtils.degToRad(18));
    const pad = a < 0.9 ? 0.5 : 1.2;
    const needH = (BOARD_H + pad) / (2 * t);
    const needW = (BOARD_W + pad) / (2 * t * a);
    return Math.max(needH, needW);
  }
  function placeCamera() {
    const radius = baseRadius() * zoom;
    const cp = Math.cos(pitch);
    camera.position.set(
      look.x + Math.sin(yaw) * cp * radius,
      look.y + Math.sin(pitch) * radius,
      look.z + Math.cos(yaw) * cp * radius,
    );
    camera.lookAt(look);
  }
  function applyViewOffset() {
    const w = innerWidth;
    const h = innerHeight;
    if (inset > 0 || insetY !== 0) camera.setViewOffset(w, h, inset, insetY, w, h);
    else camera.clearViewOffset();
  }
  function resize() {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / Math.max(1, innerHeight);
    applyViewOffset();
    camera.updateProjectionMatrix();
  }
  function setInset(px, py = 0) {
    wake();
    inset = Math.max(0, px || 0);
    insetY = py || 0;
    applyViewOffset();
    camera.updateProjectionMatrix();
  }
  function setView(name) {
    const v = VIEWS[name] ?? VIEWS.oblique;
    wake();
    goal = { yaw: name === 'oblique' && portrait() ? v.yaw * 0.5 : v.yaw, pitch: v.pitch, zoom: v.zoom };
  }

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const boardPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -CURVE_Z);
  const hit = new THREE.Vector3();
  function pickX(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (!ray.ray.intersectPlane(boardPlane, hit)) return null;
    const x = hit.x / S;
    const y = (hit.y - BASE_Y) / S;
    if (Math.abs(x) > XM + 0.6 || Math.abs(y) > YM + 0.6) return null;
    return Math.min(XM, Math.max(-XM, x));
  }
  function probeScreenDistance(clientX, clientY) {
    if (!probe.visible) return Infinity;
    const rect = canvas.getBoundingClientRect();
    const v = probe.position.clone().project(camera);
    const sx = rect.left + ((v.x + 1) / 2) * rect.width;
    const sy = rect.top + ((1 - v.y) / 2) * rect.height;
    return Math.hypot(sx - clientX, sy - clientY);
  }

  const pointers = new Map();
  let probeHeld = false;
  let drag = null;
  let pinch = 0;
  canvas.addEventListener('pointerdown', (event) => {
    wake();
    onFirstInteract?.();
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    canvas.setPointerCapture?.(event.pointerId);
    if (pointers.size === 1) {
      const onProbeBead = probeScreenDistance(event.clientX, event.clientY) < 40;
      drag = { id: event.pointerId, x0: event.clientX, y0: event.clientY, px: event.clientX, py: event.clientY, moved: false, probe: onProbeBead };
      if (onProbeBead) {
        probeHeld = true;
        onProbe?.({ phase: 'grab' });
      }
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = Math.hypot(a.x - b.x, a.y - b.y);
      if (drag) drag.moved = true;
    }
  });
  canvas.addEventListener('pointermove', (event) => {
    if (pointers.has(event.pointerId)) pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch > 0) zoom = Math.min(1.6, Math.max(0.5, zoom * (pinch / d)));
      pinch = d;
      goal = null;
      return;
    }
    if (drag && drag.id === event.pointerId) {
      if (drag.probe) {
        const x = pickX(event.clientX, event.clientY);
        if (x !== null) onProbe?.({ phase: 'move', x });
        return;
      }
      const dx = event.clientX - drag.px;
      const dy = event.clientY - drag.py;
      if (Math.hypot(event.clientX - drag.x0, event.clientY - drag.y0) > 7) drag.moved = true;
      if (drag.moved) {
        yaw = Math.min(1.35, Math.max(-1.35, yaw - dx * 0.005));
        pitch = Math.min(1.2, Math.max(-0.12, pitch + dy * 0.004));
        goal = null;
      }
      drag.px = event.clientX;
      drag.py = event.clientY;
      return;
    }
    if (event.pointerType === 'mouse') canvas.style.cursor = probeScreenDistance(event.clientX, event.clientY) < 40 ? 'grab' : '';
  });
  const endPointer = (event) => {
    pointers.delete(event.pointerId);
    if (pointers.size < 2) pinch = 0;
    if (drag && drag.id === event.pointerId) {
      if (drag.probe) {
        probeHeld = false;
        onProbe?.({ phase: 'drop' });
      } else if (!drag.moved && event.type === 'pointerup') {
        const x = pickX(event.clientX, event.clientY);
        if (x !== null) onProbe?.({ phase: 'tap', x });
      }
      drag = null;
    }
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    zoom = Math.min(1.6, Math.max(0.5, zoom * (1 + event.deltaY * 0.0012)));
    goal = null;
  }, { passive: false });

  let reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', (event) => { reduced = event.matches; });

  let flash = 0;
  function celebrate() { flash = 1; wake(); }

  addEventListener('resize', resize);
  applyTheme();
  resize();
  placeCamera();

  let raf = 0;
  let last = performance.now();
  let frames = 0;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    frames += 1;
    if (!reduced) {
      flowImage.offset.x -= dt * 0.45;
      motes.rotation.y = now * 0.00003;
    }
    if (flash > 0) {
      flash = Math.max(0, flash - dt * 0.8);
      haloMat.emissiveIntensity = (isDark() ? 0.55 : 0.3) + Math.sin(flash * Math.PI) * 1.2;
    }
    for (const kind of Object.keys(pools)) {
      for (const m of pools[kind]) {
        if (!m.visible) continue;
        const u = m.userData;
        if (!reduced) {
          u.body.rotation.y = kind === 'yint' ? Math.sin(now * 0.0015) * 0.5 : now * 0.0012;
          if (kind === 'zero') u.body.position.y = Math.sin(now * 0.003 + u.x) * 0.03;
        }
        if (u.pulse > 0) u.pulse = Math.max(0, u.pulse - dt * 2.2);
        const s = 1 + Math.sin(u.pulse * Math.PI) * 0.7;
        m.scale.setScalar(s);
      }
    }
    probeGlow.scale.setScalar((probeHeld ? 1.35 : 1) * (1 + (reduced ? 0 : Math.sin(now * 0.005) * 0.08)));
    drawProbe(dt || 0.016);
    if (goal) {
      const e = Math.min(1, dt * 4);
      yaw += (goal.yaw - yaw) * e;
      pitch += (goal.pitch - pitch) * e;
      zoom += (goal.zoom - zoom) * e;
      if (Math.abs(goal.yaw - yaw) + Math.abs(goal.pitch - pitch) + Math.abs(goal.zoom - zoom) < 0.002) goal = null;
    }
    if (goal || drag || pointers.size) wake();
    // when nothing is moving, only the slow energy flow animates: draw it at half rate to save battery
    if (now - lastActive > 2500 && frames % 2) return;
    placeCamera();
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(loop);

  return {
    setCurve,
    setGhost,
    setMarkers,
    pulseMarker,
    setProbe,
    setView,
    // camera snapshot for the guided demo (restore the exact pre-demo framing)
    getCamera() { return { yaw, pitch, zoom }; },
    setCamera(snap) {
      if (!snap) return;
      goal = null;
      yaw = snap.yaw;
      pitch = snap.pitch;
      zoom = snap.zoom;
      wake();
    },
    setInset,
    celebrate,
    applyTheme,
    resize,
    get frames() { return frames; },
    dispose() {
      cancelAnimationFrame(raf);
      renderer.dispose();
    },
  };
}
