import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

// Data floor: model coordinates (x, y) in [-1, 1] map to world X = x*HALF, Z = -y*HALF (north is far).
const HALF = 1.5;
const SIZE = HALF * 2;
const RES = 48;
const FLOOR_TOP = 0.12;
const SURF_Y0 = 0.64;
const AMP = 0.92;
const BALL_R = 0.056;
const MAX_BALLS = 420;
const NET_POS = new THREE.Vector3(0, 2.02, -2.75);

const VIEWS = {
  reset: { yaw: 0.42, pitch: 0.46, radius: 1 },
  top: { yaw: 0.0001, pitch: 1.5, radius: 0.92 },
  side: { yaw: 0.98, pitch: 0.26, radius: 0.96 },
};

function canvasTexture(width, height, draw) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const ctx = canvas.getContext('2d');
  draw?.(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { canvas, ctx, texture };
}

export function createNeuralScene({ canvas, cssVar, onFirstInteract, onPlace, onInteract }) {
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
  const camera = new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 0.1, 80);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.fog = new THREE.Fog(0xffffff, 12, 30);

  const col = (name, fallback = '#888888') => new THREE.Color(cssVar(name) || fallback);
  const palette = {};
  function readPalette() {
    palette.a = col('--team-a', '#ff7a6b');
    palette.b = col('--team-b', '#22c3d6');
    palette.mid = col('--surface-mid', '#f4efe6');
    palette.band = col('--band', '#ffd166');
    palette.warn = col('--warn', '#ff4d3d');
    palette.grid = col('--grid-line', '#2b2440');
    palette.stageA = col('--stage-a', '#f7f2ea');
    palette.stageB = col('--stage-b', '#d9cfc0');
  }
  readPalette();

  // ------------------------------------------------------------ lights
  const hemi = new THREE.HemisphereLight(0xfff4e5, 0x2a2438, 0.75);
  scene.add(hemi);
  scene.add(new THREE.AmbientLight(0xffffff, 0.12));
  const key = new THREE.DirectionalLight(0xfff7ea, 2.1);
  key.position.set(3.6, 7.8, 4.6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 4;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 1, far: 20 });
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x9db7ff, 0.5);
  fill.position.set(-6, 3, -3);
  scene.add(fill);
  const netGlow = new THREE.PointLight(0x7fe7ff, 1.2, 5, 1.6);
  netGlow.position.copy(NET_POS).add(new THREE.Vector3(0, 0, 0.8));
  scene.add(netGlow);

  // ------------------------------------------------------------ pedestal
  const shadowMat = new THREE.ShadowMaterial({ opacity: 0.25 });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(10, 64), shadowMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.17;
  ground.receiveShadow = true;
  scene.add(ground);

  const plinthMat = new THREE.MeshPhysicalMaterial({ color: palette.stageB, roughness: 0.62, metalness: 0.08, clearcoat: 0.25 });
  const plinth = new THREE.Mesh(new RoundedBoxGeometry(SIZE + 1.1, 0.16, SIZE + 1.1, 4, 0.07), plinthMat);
  plinth.position.y = -0.08;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  scene.add(plinth);

  const seamMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: palette.b, emissiveIntensity: 1.3, roughness: 0.4 });
  const seam = new THREE.Mesh(new RoundedBoxGeometry(SIZE + 0.78, 0.03, SIZE + 0.78, 2, 0.012), seamMat);
  seam.position.y = 0.014;
  scene.add(seam);

  const slabMat = new THREE.MeshPhysicalMaterial({ color: palette.stageA, roughness: 0.5, metalness: 0.04, clearcoat: 0.45, clearcoatRoughness: 0.35 });
  const slab = new THREE.Mesh(new RoundedBoxGeometry(SIZE + 0.7, 0.1, SIZE + 0.7, 4, 0.045), slabMat);
  slab.position.y = FLOOR_TOP - 0.05;
  slab.castShadow = true;
  slab.receiveShadow = true;
  scene.add(slab);

  const gridTex = canvasTexture(1024, 1024, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i <= 20; i += 1) {
      const p = 8 + (i / 20) * (w - 16);
      ctx.strokeStyle = i % 5 === 0 ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.32)';
      ctx.lineWidth = i % 5 === 0 ? 3 : 1.5;
      ctx.beginPath(); ctx.moveTo(p, 8); ctx.lineTo(p, h - 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(8, p); ctx.lineTo(w - 8, p); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, w - 12, h - 12);
  }).texture;
  gridTex.anisotropy = 8;
  const gridMat = new THREE.MeshStandardMaterial({ map: gridTex, transparent: true, opacity: 0.32, color: palette.grid, roughness: 0.8, depthWrite: false });
  const floorGrid = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE), gridMat);
  floorGrid.rotation.x = -Math.PI / 2;
  floorGrid.position.y = FLOOR_TOP + 0.002;
  floorGrid.receiveShadow = true;
  scene.add(floorGrid);

  const lampMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: palette.band, emissiveIntensity: 1.6 });
  const lampBaseMat = new THREE.MeshStandardMaterial({ color: 0x2a2f3a, roughness: 0.35, metalness: 0.8 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.05, 24), lampBaseMat);
      base.position.set(sx * (HALF + 0.2), FLOOR_TOP + 0.025, sz * (HALF + 0.2));
      base.castShadow = true;
      scene.add(base);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 20, 14), lampMat);
      bulb.position.set(sx * (HALF + 0.2), FLOOR_TOP + 0.08, sz * (HALF + 0.2));
      scene.add(bulb);
    }
  }

  // ------------------------------------------------------------ decision terrain
  const surfGeo = new THREE.PlaneGeometry(SIZE, SIZE, RES - 1, RES - 1);
  surfGeo.rotateX(-Math.PI / 2);
  const vCount = RES * RES;
  const surfPos = surfGeo.attributes.position;
  for (let i = 0; i < vCount; i += 1) surfPos.setY(i, SURF_Y0);
  const surfCol = new THREE.BufferAttribute(new Float32Array(vCount * 3), 3);
  const surfProb = new THREE.BufferAttribute(new Float32Array(vCount).fill(0.5), 1);
  surfGeo.setAttribute('color', surfCol);
  surfGeo.setAttribute('aProb', surfProb);
  const shown = new Float32Array(vCount).fill(0.5);
  const target = new Float32Array(vCount).fill(0.5);

  const bandUniforms = { uBand: { value: palette.band.clone() }, uBandGlow: { value: 1.4 }, uFlash: { value: 0 } };
  const surfMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.36,
    metalness: 0.02,
    clearcoat: 0.55,
    clearcoatRoughness: 0.25,
    sheen: 0.4,
    sheenRoughness: 0.6,
    transparent: true,
    opacity: 0.8,
    side: THREE.DoubleSide,
  });
  surfMat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, bandUniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aProb;\nvarying float vProb;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvProb = aProb;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vProb;\nuniform vec3 uBand;\nuniform float uBandGlow;\nuniform float uFlash;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat bandK = 1.0 - smoothstep(0.0, 0.05, abs(vProb - 0.5));\ntotalEmissiveRadiance += uBand * bandK * uBandGlow + diffuseColor.rgb * uFlash * 0.6;');
  };
  const surface = new THREE.Mesh(surfGeo, surfMat);
  surface.castShadow = true;
  surface.receiveShadow = true;
  surface.renderOrder = 2;
  scene.add(surface);

  // glowing mesh lines that ride on the terrain
  const LINE_STEP = 3;
  const lineIdx = [];
  for (let r = 0; r < RES; r += 1) {
    if (r % LINE_STEP !== 0 && r !== RES - 1) continue;
    for (let c = 0; c < RES - 1; c += 1) lineIdx.push(r * RES + c, r * RES + c + 1);
  }
  for (let c = 0; c < RES; c += 1) {
    if (c % LINE_STEP !== 0 && c !== RES - 1) continue;
    for (let r = 0; r < RES - 1; r += 1) lineIdx.push(r * RES + c, (r + 1) * RES + c);
  }
  const meshLineGeo = new THREE.BufferGeometry();
  const meshLinePos = new THREE.BufferAttribute(new Float32Array(lineIdx.length * 3), 3);
  meshLineGeo.setAttribute('position', meshLinePos);
  const meshLineMat = new THREE.LineBasicMaterial({ color: palette.grid, transparent: true, opacity: 0.22, depthWrite: false });
  const meshLines = new THREE.LineSegments(meshLineGeo, meshLineMat);
  meshLines.renderOrder = 3;
  scene.add(meshLines);

  // P = 0.5 decision boundary as a glowing ribbon (plus its shadow on the floor)
  const MAX_SEG = (RES - 1) * (RES - 1) * 2;
  const ribbonGeo = new THREE.BufferGeometry();
  const ribbonPos = new THREE.BufferAttribute(new Float32Array(MAX_SEG * 6 * 3), 3);
  ribbonGeo.setAttribute('position', ribbonPos);
  ribbonGeo.setDrawRange(0, 0);
  const ribbonMat = new THREE.MeshBasicMaterial({ color: palette.band, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  const ribbon = new THREE.Mesh(ribbonGeo, ribbonMat);
  ribbon.renderOrder = 4;
  ribbon.frustumCulled = false;
  scene.add(ribbon);
  const floorRibbonMat = new THREE.MeshBasicMaterial({ color: palette.band, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false });
  const floorRibbon = new THREE.Mesh(ribbonGeo, floorRibbonMat);
  floorRibbon.position.y = FLOOR_TOP + 0.006 - (SURF_Y0 + 0.012);
  floorRibbon.frustumCulled = false;
  scene.add(floorRibbon);

  const tmpA = new THREE.Color();
  function probColor(p, out) {
    if (p < 0.5) out.lerpColors(palette.a, palette.mid, p / 0.5);
    else out.lerpColors(palette.mid, palette.b, (p - 0.5) / 0.5);
    return out;
  }

  function rebuildRibbon() {
    const arr = ribbonPos.array;
    let n = 0;
    const W = 0.022;
    const y = SURF_Y0 + 0.012;
    const pts = [];
    const vx = (k) => surfPos.getX(k);
    const vz = (k) => surfPos.getZ(k);
    const cross = (ka, kb) => {
      const pa = shown[ka] - 0.5;
      const pb = shown[kb] - 0.5;
      if ((pa < 0) === (pb < 0)) return null;
      const t = pa / (pa - pb);
      return [vx(ka) + (vx(kb) - vx(ka)) * t, vz(ka) + (vz(kb) - vz(ka)) * t];
    };
    const quad = (p, q) => {
      const dx = q[0] - p[0];
      const dz = q[1] - p[1];
      const len = Math.hypot(dx, dz) || 1;
      const nx = (-dz / len) * W;
      const nz = (dx / len) * W;
      const v = [
        p[0] + nx, p[1] + nz, p[0] - nx, p[1] - nz, q[0] + nx, q[1] + nz,
        q[0] + nx, q[1] + nz, p[0] - nx, p[1] - nz, q[0] - nx, q[1] - nz,
      ];
      for (let i = 0; i < 12; i += 2) {
        arr[n++] = v[i];
        arr[n++] = y;
        arr[n++] = v[i + 1];
      }
    };
    for (let r = 0; r < RES - 1; r += 1) {
      for (let c = 0; c < RES - 1; c += 1) {
        const k0 = r * RES + c;
        const k1 = k0 + 1;
        const k2 = k0 + RES + 1;
        const k3 = k0 + RES;
        pts.length = 0;
        for (const [a, b] of [[k0, k1], [k1, k2], [k2, k3], [k3, k0]]) {
          const hit = cross(a, b);
          if (hit) pts.push(hit);
        }
        if (pts.length >= 2) quad(pts[0], pts[1]);
        if (pts.length === 4) quad(pts[2], pts[3]);
      }
    }
    ribbonGeo.setDrawRange(0, n / 3);
    ribbonPos.needsUpdate = true;
  }

  function writeSurface() {
    for (let k = 0; k < vCount; k += 1) {
      const p = shown[k];
      surfPos.setY(k, SURF_Y0 + (p - 0.5) * AMP);
      surfProb.array[k] = p;
      probColor(p, tmpA);
      surfCol.setXYZ(k, tmpA.r, tmpA.g, tmpA.b);
    }
    surfPos.needsUpdate = true;
    surfCol.needsUpdate = true;
    surfProb.needsUpdate = true;
    surfGeo.computeVertexNormals();
    surfGeo.computeBoundingSphere();
    for (let i = 0; i < lineIdx.length; i += 1) {
      const k = lineIdx[i];
      meshLinePos.setXYZ(i, surfPos.getX(k), surfPos.getY(k) + 0.004, surfPos.getZ(k));
    }
    meshLinePos.needsUpdate = true;
    rebuildRibbon();
  }

  /** prob is the model grid (row r = y from -1 to +1); surface row 0 is north (y = +1). */
  function setSurface(prob, res) {
    if (!prob || res !== RES) return;
    for (let row = 0; row < RES; row += 1) {
      const r = RES - 1 - row;
      for (let c = 0; c < RES; c += 1) {
        const p = prob[r * RES + c];
        target[row * RES + c] = Number.isFinite(p) ? p : 0.5;
      }
    }
  }

  // ------------------------------------------------------------ data balls
  const pearlGeo = new THREE.SphereGeometry(BALL_R, 28, 18);
  const gemGeo = new THREE.IcosahedronGeometry(BALL_R * 1.12, 0);
  const ballMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.16, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08, emissive: 0x222222, emissiveIntensity: 0.4 });
  const gemMat = ballMat.clone();
  gemMat.flatShading = true;
  const pearls = new THREE.InstancedMesh(pearlGeo, ballMat, MAX_BALLS); // team B: smooth pearls
  const gems = new THREE.InstancedMesh(gemGeo, gemMat, MAX_BALLS); // team A: faceted gems
  const stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, transparent: true, opacity: 0.55 }), MAX_BALLS * 2);
  const feet = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }), MAX_BALLS * 2);
  const warnRings = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.1, 8, 40), new THREE.MeshBasicMaterial({ color: palette.warn, transparent: true, opacity: 0.85, depthTest: false, depthWrite: false }), MAX_BALLS * 2);
  const halos = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 18, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false }), MAX_BALLS * 2);
  warnRings.renderOrder = 20;
  for (const m of [pearls, gems, stems]) { m.castShadow = true; }
  for (const m of [pearls, gems, stems, feet, warnRings, halos]) {
    m.count = 0;
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(m);
  }
  let balls = [];
  const dummy = new THREE.Object3D();
  const tmpC = new THREE.Color();

  function setPoints(points, wrongSet) {
    const now = performance.now();
    const keep = points.length >= balls.length && balls.every((b, i) => b.x === points[i].x && b.y === points[i].y && b.label === points[i].label);
    if (!keep) {
      balls = points.map((p, i) => ({ x: p.x, y: p.y, label: p.label, born: now + i * 9, wrong: 1, w: 1 }));
    } else {
      for (let i = balls.length; i < points.length; i += 1) {
        const p = points[i];
        balls.push({ x: p.x, y: p.y, label: p.label, born: now, wrong: 1, w: 1, custom: true });
      }
    }
    setWrong(wrongSet);
  }
  function setWrong(wrongSet) {
    balls.forEach((b, i) => { b.wrong = wrongSet?.has(i) ? 1 : 0; });
  }

  function drawBalls(now, dt) {
    let nb = 0;
    let na = 0;
    let ns = 0;
    let nw = 0;
    let nh = 0;
    const pulse = 1 + 0.22 * Math.sin(now * 0.008);
    for (const b of balls) {
      b.w += (b.wrong - b.w) * Math.min(1, dt * 6);
      const age = Math.max(0, (now - b.born) / 1000);
      const restY = b.label === 1 ? SURF_Y0 + AMP * 0.5 + BALL_R * 0.9 : SURF_Y0 - AMP * 0.5 + BALL_R * 0.9;
      let y = restY;
      if (age < 0.7) {
        const t = age / 0.7;
        y = restY + (1 - t) * (1 - t) * 1.1 + Math.abs(Math.sin(t * Math.PI * 2.2)) * (1 - t) * 0.12;
      }
      if (now < b.born) y = restY + 1.1;
      const X = b.x * HALF;
      const Z = -b.y * HALF;
      const team = b.label === 1 ? palette.b : palette.a;
      dummy.position.set(X, y, Z);
      dummy.rotation.set(0, b.label === 1 ? 0 : now * 0.0006 + b.x * 3, 0);
      dummy.scale.setScalar(now < b.born ? 0.001 : 1);
      dummy.updateMatrix();
      const mesh = b.label === 1 ? pearls : gems;
      const idx = b.label === 1 ? nb++ : na++;
      mesh.setMatrixAt(idx, dummy.matrix);
      tmpC.copy(team).lerp(palette.warn, b.w * 0.12);
      mesh.setColorAt(idx, tmpC);

      const stemH = Math.max(0.001, y - BALL_R - FLOOR_TOP);
      dummy.rotation.set(0, 0, 0);
      dummy.position.set(X, FLOOR_TOP + stemH / 2, Z);
      dummy.scale.set(0.0055, stemH, 0.0055);
      dummy.updateMatrix();
      stems.setMatrixAt(ns, dummy.matrix);
      stems.setColorAt(ns, team);
      dummy.position.set(X, FLOOR_TOP + 0.004, Z);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.setScalar(0.034);
      dummy.updateMatrix();
      feet.setMatrixAt(ns, dummy.matrix);
      feet.setColorAt(ns, team);
      ns += 1;

      if (b.w > 0.04) {
        dummy.position.set(X, y, Z);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.setScalar(BALL_R * 1.9 * pulse * b.w);
        dummy.updateMatrix();
        warnRings.setMatrixAt(nw++, dummy.matrix);
      }
      if (b.w < 0.96) {
        dummy.position.set(X, y, Z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(BALL_R * (1.9 + 0.15 * Math.sin(now * 0.003 + b.x * 9)) * (1 - b.w));
        dummy.updateMatrix();
        halos.setMatrixAt(nh, dummy.matrix);
        halos.setColorAt(nh, team);
        nh += 1;
      }
    }
    pearls.count = nb;
    gems.count = na;
    stems.count = ns;
    feet.count = ns;
    warnRings.count = nw;
    halos.count = nh;
    for (const m of [pearls, gems, stems, feet, warnRings, halos]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }

  // ghost ball that follows the pointer to show where a click will drop
  const ghost = new THREE.Mesh(new THREE.SphereGeometry(BALL_R * 1.1, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }));
  const ghostRing = new THREE.Mesh(new THREE.RingGeometry(0.07, 0.095, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
  ghostRing.rotation.x = -Math.PI / 2;
  ghost.visible = false;
  ghostRing.visible = false;
  scene.add(ghost, ghostRing);
  let brush = 0;
  function setBrush(label) {
    brush = label === 1 ? 1 : 0;
    const c = brush === 1 ? palette.b : palette.a;
    ghost.material.color.copy(c);
    ghostRing.material.color.copy(c);
  }
  setBrush(0);

  // ------------------------------------------------------------ neuron sculpture
  const net3d = new THREE.Group();
  net3d.position.copy(NET_POS);
  net3d.rotation.x = -0.08;
  scene.add(net3d);
  const frameMat = new THREE.MeshPhysicalMaterial({ color: 0x1d2333, roughness: 0.3, metalness: 0.6, clearcoat: 0.8 });
  const boardMat = new THREE.MeshPhysicalMaterial({ color: 0xdff6ff, roughness: 0.12, transmission: 0.6, thickness: 0.05, transparent: true, opacity: 0.18, depthWrite: false });
  const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true);
  unitCyl.translate(0, 0.5, 0);
  let tiles = [];
  let syns = [];
  let labels = [];
  let board = null;
  let archKey = '';
  let netBaseY = NET_POS.y;
  let labelText = { input: 'input', hidden: (n) => 'hidden ' + n, output: 'output' };
  const UP = new THREE.Vector3(0, 1, 0);

  function disposeGroup() {
    for (const child of [...net3d.children]) {
      net3d.remove(child);
      child.traverse?.((o) => {
        if (o.geometry && o.geometry !== unitCyl) o.geometry.dispose?.();
        if (o.material && o.material !== frameMat && o.material !== boardMat) {
          o.material.map?.dispose?.();
          o.material.dispose?.();
        }
      });
    }
    tiles = [];
    syns = [];
    labels = [];
  }

  function makeLabel(text) {
    const { canvas: cv, ctx, texture } = canvasTexture(512, 112);
    ctx.font = '800 54px ui-rounded, "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(20, 18, 40, 0.85)';
    ctx.strokeText(text, cv.width / 2, cv.height / 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, cv.width / 2, cv.height / 2);
    const textW = Math.min(cv.width, ctx.measureText(text).width + 36);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
    texture.repeat.set(textW / cv.width, 1);
    texture.offset.set((1 - textW / cv.width) / 2, 0);
    sprite.scale.set(0.34 * (textW / cv.height), 0.34, 1);
    return sprite;
  }

  function buildNetwork(sizes) {
    const key = sizes.join('-');
    if (key === archKey) return;
    archKey = key;
    disposeGroup();
    const L = sizes.length;
    const colGap = Math.min(1.25, 3.4 / (L - 1));
    const rowGap = 0.36;
    const maxN = Math.max(...sizes);
    const boardW = colGap * (L - 1) + 1.1;
    const boardH = rowGap * (maxN - 1) + 1.0;
    const tall = innerWidth / Math.max(1, innerHeight) < 0.9;
    net3d.scale.setScalar(Math.min(1, 2.5 / boardH, 4.2 / boardW) * (tall ? 0.82 : 1));
    netBaseY = NET_POS.y - (tall ? 0.3 : 0);
    net3d.position.y = netBaseY;
    board = new THREE.Mesh(new RoundedBoxGeometry(boardW, boardH, 0.035, 3, 0.03), boardMat);
    board.position.z = -0.12;
    net3d.add(board);
    sizes.forEach((n, l) => {
      const isOut = l === L - 1;
      const ts = isOut ? 0.4 : 0.27;
      const x = (l - (L - 1) / 2) * colGap;
      const column = [];
      for (let j = 0; j < n; j += 1) {
        const y = (j - (n - 1) / 2) * rowGap * -1;
        const group = new THREE.Group();
        group.position.set(x, y, 0);
        const frame = new THREE.Mesh(new RoundedBoxGeometry(ts + 0.05, ts + 0.05, 0.06, 3, 0.02), frameMat);
        group.add(frame);
        const res = 20;
        const tex = canvasTexture(res, res);
        tex.texture.magFilter = THREE.LinearFilter;
        tex.texture.minFilter = THREE.LinearFilter;
        const face = new THREE.Mesh(new THREE.PlaneGeometry(ts, ts), new THREE.MeshBasicMaterial({ map: tex.texture, toneMapped: false }));
        face.position.z = 0.032;
        group.add(face);
        const halo = new THREE.Mesh(new THREE.PlaneGeometry(ts + 0.16, ts + 0.16), new THREE.MeshBasicMaterial({ color: palette.band, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
        halo.position.z = -0.04;
        group.add(halo);
        net3d.add(group);
        column.push({ group, ts, tex, halo, x, y, pulse: 0 });
      }
      tiles.push(column);
      const label = makeLabel(l === 0 ? labelText.input : isOut ? labelText.output : labelText.hidden(l));
      label.position.set(x, -boardH / 2 + 0.12, 0.06);
      label.userData.kind = l === 0 ? 'input' : isOut ? 'output' : 'hidden';
      label.userData.index = l;
      net3d.add(label);
      labels.push(label);
    });
    for (let l = 1; l < L; l += 1) {
      for (let j = 0; j < sizes[l]; j += 1) {
        for (let i = 0; i < sizes[l - 1]; i += 1) {
          const a = tiles[l - 1][i];
          const b = tiles[l][j];
          const from = new THREE.Vector3(a.x + a.ts / 2 + 0.03, a.y, 0);
          const to = new THREE.Vector3(b.x - b.ts / 2 - 0.03, b.y, 0);
          const dir = to.clone().sub(from);
          const len = dir.length();
          const mesh = new THREE.Mesh(unitCyl, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }));
          mesh.position.copy(from);
          mesh.quaternion.setFromUnitVectors(UP, dir.clone().normalize());
          mesh.scale.set(0.006, len, 0.006);
          net3d.add(mesh);
          syns.push({ mesh, l, j, i, from, to, w: 0 });
        }
      }
    }
    // input tiles show the raw x / y gradients — drawn once
    queueMicrotask(() => { if (lastMaps && lastMaps.maps.length === L - 1) setNeuronMaps(lastMaps.maps, lastMaps.res, lastMaps.activation); });
    drawMap(tiles[0][0].tex, (r, c, res) => -1 + (2 * c) / (res - 1), 'signed');
    drawMap(tiles[0][1].tex, (r, c, res) => -1 + (2 * r) / (res - 1), 'signed');
  }

  function drawMap(tex, valueAt, mode, scaleMax = 1) {
    const { canvas: cv, ctx, texture } = tex;
    const res = cv.width;
    const img = ctx.createImageData(res, res);
    for (let row = 0; row < res; row += 1) {
      const r = res - 1 - row;
      for (let c = 0; c < res; c += 1) {
        const v = valueAt(r, c, res);
        let t;
        if (mode === 'prob') t = v;
        else if (mode === 'relu') t = 0.5 + 0.5 * Math.min(1, v / scaleMax);
        else t = (Math.max(-1, Math.min(1, v)) + 1) / 2;
        probColor(t, tmpA);
        const k = (row * res + c) * 4;
        const srgb = tmpA.clone().convertLinearToSRGB();
        img.data[k] = srgb.r * 255;
        img.data[k + 1] = srgb.g * 255;
        img.data[k + 2] = srgb.b * 255;
        img.data[k + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    texture.needsUpdate = true;
  }

  let netRef = null;
  function setNetwork(net) {
    if (!net) return;
    netRef = net;
    buildNetwork(net.sizes);
    for (const s of syns) {
      const Lr = net.layers[s.l - 1];
      const w = Lr.W[s.j * Lr.nIn + s.i];
      s.w = w;
      const k = Math.min(1, Math.abs(w) / 2.5);
      s.mesh.scale.x = s.mesh.scale.z = 0.004 + 0.02 * k;
      s.mesh.material.color.copy(w >= 0 ? palette.b : palette.a);
      s.mesh.material.opacity = 0.22 + 0.68 * k;
    }
  }

  let lastMaps = null;
  function setNeuronMaps(maps, res, activation) {
    if (maps) lastMaps = { maps, res, activation };
    if (!maps || !tiles.length) return;
    maps.forEach((layerMaps, li) => {
      const column = tiles[li + 1];
      if (!column) return;
      const isOut = li === maps.length - 1;
      layerMaps.forEach((map, j) => {
        const tile = column[j];
        if (!tile) return;
        let maxV = 1;
        if (!isOut && activation === 'relu') {
          maxV = 0.0001;
          for (let k = 0; k < map.length; k += 1) maxV = Math.max(maxV, map[k]);
        }
        const tr = tile.tex.canvas.width;
        drawMap(tile.tex, (r, c) => {
          const rr = Math.round((r / (tr - 1)) * (res - 1));
          const cc = Math.round((c / (tr - 1)) * (res - 1));
          return map[rr * res + cc];
        }, isOut ? 'prob' : activation === 'relu' ? 'relu' : 'signed', maxV);
      });
    });
  }

  // signal pulses that run along synapses while training
  const pulseGeo = new THREE.SphereGeometry(0.026, 12, 8);
  const pulses = [];
  for (let i = 0; i < 40; i += 1) {
    const m = new THREE.Mesh(pulseGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.visible = false;
    net3d.add(m);
    pulses.push({ mesh: m, syn: null, t: 0, speed: 1 });
  }
  let training = false;
  let spawnAcc = 0;
  function setTraining(on) { training = Boolean(on); }

  function spawnPulse() {
    if (!syns.length) return;
    const slot = pulses.find((p) => !p.syn);
    if (!slot) return;
    // favour strong synapses, but let every layer fire
    let pick = syns[(Math.random() * syns.length) | 0];
    for (let k = 0; k < 3; k += 1) {
      const cand = syns[(Math.random() * syns.length) | 0];
      if (Math.abs(cand.w) > Math.abs(pick.w)) pick = cand;
    }
    slot.syn = pick;
    slot.t = 0;
    slot.speed = 1.6 + Math.random() * 0.8;
    slot.mesh.material.color.copy(pick.w >= 0 ? palette.b : palette.a).lerp(new THREE.Color(0xffffff), 0.35);
    slot.mesh.visible = true;
  }
  function stepPulses(dt) {
    if (training && !reduced) {
      spawnAcc += dt * 26;
      while (spawnAcc > 1) { spawnPulse(); spawnAcc -= 1; }
    }
    for (const p of pulses) {
      if (!p.syn) continue;
      if (!syns.includes(p.syn)) { p.syn = null; p.mesh.visible = false; continue; }
      p.t += dt * p.speed;
      if (p.t >= 1) {
        const tile = tiles[p.syn.l]?.[p.syn.j];
        if (tile) tile.pulse = 1;
        p.syn = null;
        p.mesh.visible = false;
        continue;
      }
      p.mesh.position.lerpVectors(p.syn.from, p.syn.to, p.t);
      p.mesh.position.z += 0.02;
    }
    for (const column of tiles) {
      for (const tile of column) {
        tile.pulse *= Math.exp(-dt * 4);
        tile.halo.material.opacity = tile.pulse * 0.55;
      }
    }
  }

  function setLabels(text) {
    labelText = text;
    const old = archKey;
    archKey = '';
    if (netRef) {
      buildNetwork(netRef.sizes);
      setNetwork(netRef);
    } else {
      archKey = old;
    }
  }

  // ------------------------------------------------------------ ambient motes
  const moteCount = 140;
  const moteGeo = new THREE.BufferGeometry();
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i += 1) {
    motePos[i * 3] = (Math.random() - 0.5) * 9;
    motePos[i * 3 + 1] = Math.random() * 4.2;
    motePos[i * 3 + 2] = (Math.random() - 0.5) * 9;
  }
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({ color: 0xbfefff, size: 0.028, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending });
  const motes = new THREE.Points(moteGeo, moteMat);
  scene.add(motes);

  // ------------------------------------------------------------ theme
  function applyTheme() {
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
    const dark = document.documentElement.dataset.theme === 'dark';
    shadowMat.opacity = parseFloat(cssVar('--scene-shadow')) || 0.26;
    plinthMat.color.copy(palette.stageB);
    slabMat.color.copy(palette.stageA);
    seamMat.emissive.copy(palette.b);
    gridMat.color.copy(palette.grid);
    gridMat.opacity = dark ? 0.4 : 0.3;
    meshLineMat.color.copy(palette.grid);
    meshLineMat.opacity = dark ? 0.26 : 0.2;
    ribbonMat.color.copy(palette.band);
    floorRibbonMat.color.copy(palette.band);
    bandUniforms.uBand.value.copy(palette.band);
    bandUniforms.uBandGlow.value = dark ? 1.1 : 0.7;
    lampMat.emissive.copy(palette.band);
    warnRings.material.color.copy(palette.warn);
    halos.material.opacity = dark ? 0.16 : 0.4;
    halos.material.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
    halos.material.needsUpdate = true;
    moteMat.color.set(dark ? 0xbfefff : 0x8fb8c8);
    moteMat.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
    moteMat.needsUpdate = true;
    boardMat.opacity = dark ? 0.16 : 0.22;
    boardMat.color.set(dark ? 0xdff6ff : 0xffffff);
    hemi.intensity = dark ? 0.6 : 0.8;
    key.intensity = dark ? 1.8 : 2.15;
    renderer.toneMappingExposure = dark ? 1.0 : 1.04;
    setBrush(brush);
    // recolour everything that depends on the palette
    for (const s of syns) s.mesh.material.color.copy(s.w >= 0 ? palette.b : palette.a);
    if (tiles[0]) {
      drawMap(tiles[0][0].tex, (r, c, res) => -1 + (2 * c) / (res - 1), 'signed');
      drawMap(tiles[0][1].tex, (r, c, res) => -1 + (2 * r) / (res - 1), 'signed');
    }
    writeSurface();
  }

  // ------------------------------------------------------------ camera & input
  const look = new THREE.Vector3(0, 0.95, -0.7);
  let yaw = innerWidth / Math.max(1, innerHeight) < 0.9 ? VIEWS.reset.yaw * 0.45 : VIEWS.reset.yaw;
  let pitch = VIEWS.reset.pitch;
  let zoom = 1;
  let goal = null;
  let inset = 0;
  let insetY = 0;

  function baseRadius() {
    const aspect = innerWidth / Math.max(1, innerHeight - 0);
    const wide = Math.max(1, innerWidth - inset * 2) / Math.max(1, innerHeight);
    const a = inset ? wide : aspect;
    return a >= 1.25 ? 10.6 : 10.6 * Math.min(1.45, Math.max(1, (1.25 / a) * 0.62));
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

  /** Shift the rendered stage left by px and up by py (CSS pixels) to clear the panels. */
  function setInset(px, py = 0) {
    inset = Math.max(0, px || 0);
    insetY = py || 0;
    applyViewOffset();
    camera.updateProjectionMatrix();
  }

  const portrait = () => innerWidth / Math.max(1, innerHeight) < 0.9;
  function setView(name) {
    const v = VIEWS[name] ?? VIEWS.reset;
    const yawGoal = name !== 'top' && portrait() ? v.yaw * 0.45 : v.yaw;
    goal = { yaw: yawGoal, pitch: v.pitch, zoom: v.radius };
  }

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -SURF_Y0);
  const hitPoint = new THREE.Vector3();
  function pick(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObject(surface, false);
    let p = hits[0]?.point;
    if (!p && ray.ray.intersectPlane(floorPlane, hitPoint)) p = hitPoint;
    if (!p) return null;
    const x = p.x / HALF;
    const y = -p.z / HALF;
    if (Math.abs(x) > 1 || Math.abs(y) > 1) return null;
    return { x, y, point: p.clone() };
  }

  const pointers = new Map();
  let drag = null;
  let pinch = 0;
  canvas.addEventListener('pointerdown', (event) => {
    onFirstInteract?.();
    onInteract?.();
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    canvas.setPointerCapture?.(event.pointerId);
    if (pointers.size === 1) {
      drag = { id: event.pointerId, x0: event.clientX, y0: event.clientY, px: event.clientX, py: event.clientY, moved: false, t0: event.timeStamp };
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
      if (pinch > 0) zoom = Math.min(1.6, Math.max(0.55, zoom * (pinch / d)));
      pinch = d;
      goal = null;
      return;
    }
    if (drag && drag.id === event.pointerId) {
      const dx = event.clientX - drag.px;
      const dy = event.clientY - drag.py;
      if (Math.hypot(event.clientX - drag.x0, event.clientY - drag.y0) > 7) drag.moved = true;
      if (drag.moved) {
        yaw -= dx * 0.005;
        pitch = Math.min(1.5, Math.max(0.08, pitch + dy * 0.004));
        goal = null;
      }
      drag.px = event.clientX;
      drag.py = event.clientY;
      ghost.visible = false;
      ghostRing.visible = false;
      return;
    }
    if (event.pointerType === 'mouse') {
      const hit = pick(event.clientX, event.clientY);
      ghost.visible = Boolean(hit);
      ghostRing.visible = Boolean(hit);
      if (hit) {
        ghost.position.set(hit.point.x, hit.point.y + 0.2, hit.point.z);
        ghostRing.position.set(hit.point.x, FLOOR_TOP + 0.01, hit.point.z);
      }
    }
  });
  const endPointer = (event) => {
    pointers.delete(event.pointerId);
    if (pointers.size < 2) pinch = 0;
    if (drag && drag.id === event.pointerId) {
      if (!drag.moved && event.type === 'pointerup') {
        const hit = pick(event.clientX, event.clientY);
        onPlace?.(hit ? { x: hit.x, y: hit.y } : null);
      }
      drag = null;
    }
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('pointerleave', () => { ghost.visible = false; ghostRing.visible = false; });
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    onInteract?.();
    zoom = Math.min(1.6, Math.max(0.55, zoom * (1 + event.deltaY * 0.0012)));
    goal = null;
  }, { passive: false });

  let reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', (event) => { reduced = event.matches; });

  let flash = 0;
  function celebrate() { flash = 1; }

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
    const ease = Math.min(0.5, Math.max(0, (now - last) / 1000));
    last = now;
    frames += 1;
    // the terrain eases toward the network's latest answer, like settling cloth
    let moving = false;
    const k = reduced ? 1 : Math.min(1, ease * 9);
    for (let i = 0; i < vCount; i += 1) {
      const d = target[i] - shown[i];
      if (Math.abs(d) > 0.0005) { shown[i] += d * k; moving = true; }
    }
    if (moving || flash > 0) writeSurface();
    if (flash > 0) {
      flash = Math.max(0, flash - dt * 0.9);
      bandUniforms.uFlash.value = reduced ? 0 : Math.sin(flash * Math.PI) * 0.8;
    }
    if (goal) {
      const e = Math.min(1, dt * 4);
      yaw += (goal.yaw - yaw) * e;
      pitch += (goal.pitch - pitch) * e;
      zoom += (goal.zoom - zoom) * e;
      if (Math.abs(goal.yaw - yaw) + Math.abs(goal.pitch - pitch) + Math.abs(goal.zoom - zoom) < 0.002) goal = null;
    }
    drawBalls(now, ease);
    stepPulses(dt);
    if (!reduced) {
      motes.rotation.y = now * 0.00004;
      net3d.position.y = netBaseY + Math.sin(now * 0.0009) * 0.035;
      ghost.position.y += Math.sin(now * 0.006) * 0.002;
    }
    placeCamera();
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(loop);

  return {
    setSurface,
    setPoints,
    setWrong,
    setNetwork,
    setNeuronMaps,
    setTraining,
    setBrush,
    setLabels,
    setView,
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
