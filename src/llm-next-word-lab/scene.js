import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

// Layout (world units): a round glass stage at the origin, six crystal probability pillars on a
// shallow arc in front, and a floating story rail of glass word blocks arcing behind them.
const N = 6;
const ARC_R = 4.4;
const ARC_SPAN = 0.7;
const ARC_CZ = 3.2;
const STAGE_Y = 0.14;
const H_MIN = 0.16;
const H_RANGE = 2.7;
const H_CUT = 0.1;
const RAIL_Y = 4.25;
const RAIL_R = 9.5;
const RAIL_CZ = 6.4;
const BLOCK_H = 0.78;
const BLOCK_D = 0.26;
const FONT = 'ui-rounded, -apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif';

const VIEWS = {
  front: { yaw: 0, pitch: 0.14, zoom: 1 },
  oblique: { yaw: 0.42, pitch: 0.32, zoom: 1.28 },
  top: { yaw: 0.0, pitch: 1.0, zoom: 1.08 },
};

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

function pillarBase(i) {
  const a = -ARC_SPAN + (2 * ARC_SPAN * i) / (N - 1);
  return new THREE.Vector3(ARC_R * Math.sin(a), STAGE_Y, ARC_CZ - ARC_R * Math.cos(a));
}

function canvasTexture(width, height) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return { canvas, ctx, texture };
}

// Wrap text into at most maxLines lines that fit maxW, shrinking the font if needed.
function fitText(ctx, text, maxW, maxLines, size, minSize, weight = 800) {
  const cjk = /[\u3400-\u9fff]/.test(text);
  for (let s = size; s >= minSize; s -= 2) {
    ctx.font = weight + ' ' + s + 'px ' + FONT;
    const units = cjk ? [...text] : text.split(' ');
    const sep = cjk ? '' : ' ';
    const lines = [];
    let cur = '';
    for (const u of units) {
      const probe = cur ? cur + sep + u : u;
      if (ctx.measureText(probe).width <= maxW || !cur) cur = probe;
      else { lines.push(cur); cur = u; }
    }
    if (cur) lines.push(cur);
    if (lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= maxW)) return { lines, size: s };
  }
  ctx.font = weight + ' ' + minSize + 'px ' + FONT;
  return { lines: [text], size: minSize };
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

export function createLLMScene({ canvas, cssVar, onFirstInteract, onPick, onInteract }) {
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
  const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.1, 140);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.fog = new THREE.Fog(0xffffff, 22, 56);

  const col = (name, fallback = '#888888') => new THREE.Color(cssVar(name) || fallback);
  const palette = { bars: [] };
  function readPalette() {
    palette.bars = [1, 2, 3, 4, 5, 6].map((i) => col('--bar-' + i, '#ff7a59'));
    palette.ghost = col('--ghost', '#8f7bff');
    palette.stageA = col('--stage-a', '#f4efe7');
    palette.stageB = col('--stage-b', '#cfc4b3');
    palette.rim = col('--rim', '#c9ced8');
    palette.accent = col('--accent', '#ff7a59');
    palette.cut = col('--cut', '#9d97ab');
    palette.prompt = col('--prompt-block', '#ffe2a8');
    palette.block = col('--word-block', '#bfe9ff');
    palette.orb = col('--orb', '#ffe680');
    palette.ink = cssVar('--ink') || '#2b2440';
    palette.inkSoft = cssVar('--ink-soft') || '#6f6885';
    palette.card = cssVar('--card') || '#fffdf7';
    palette.labelBg = cssVar('--label-bg') || 'rgba(255,253,247,0.92)';
  }
  readPalette();
  const isDark = () => document.documentElement.dataset.theme === 'dark';

  // ------------------------------------------------------------ lights
  const hemi = new THREE.HemisphereLight(0xfff4e5, 0x2a2438, 0.8);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff7ea, 2.0);
  key.position.set(5, 11, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -5, near: 1, far: 34 });
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x9db7ff, 0.55);
  fill.position.set(-8, 5, 4);
  scene.add(fill);
  const rimLight = new THREE.DirectionalLight(0xffd6f0, 0.7);
  rimLight.position.set(0, 7, -9);
  scene.add(rimLight);

  // ------------------------------------------------------------ floor & stage
  const shadowMat = new THREE.ShadowMaterial({ opacity: 0.25 });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(40, 64), shadowMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.42;
  ground.receiveShadow = true;
  scene.add(ground);

  const baseMat = new THREE.MeshPhysicalMaterial({ color: palette.stageB, roughness: 0.5, metalness: 0.15, clearcoat: 0.5 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(5.0, 5.25, 0.3, 96), baseMat);
  base.position.set(0, -0.27, 0.2);
  base.castShadow = true;
  base.receiveShadow = true;
  scene.add(base);
  const metalMat = new THREE.MeshStandardMaterial({ color: palette.rim, metalness: 0.92, roughness: 0.26 });
  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(4.82, 0.07, 14, 160), metalMat);
  rimRing.rotation.x = Math.PI / 2;
  rimRing.position.set(0, -0.06, 0.2);
  rimRing.castShadow = true;
  scene.add(rimRing);
  const topMat = new THREE.MeshPhysicalMaterial({ color: palette.stageA, roughness: 0.22, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12 });
  const top = new THREE.Mesh(new THREE.CylinderGeometry(4.75, 4.75, 0.16, 96), topMat);
  top.position.set(0, 0.0, 0.2);
  top.receiveShadow = true;
  scene.add(top);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.05, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04,
    transparent: true, opacity: 0.22, depthWrite: false,
  });
  const glassDisc = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.05, 96), glassMat);
  glassDisc.position.set(0, 0.11, 0.2);
  glassDisc.renderOrder = 1;
  scene.add(glassDisc);
  const dialTex = canvasTexture(1024, 1024);
  const dialMat = new THREE.MeshBasicMaterial({ map: dialTex.texture, transparent: true, depthWrite: false, opacity: 0.9 });
  const dial = new THREE.Mesh(new THREE.CircleGeometry(4.6, 96), dialMat);
  dial.rotation.x = -Math.PI / 2;
  dial.position.set(0, 0.138, 0.2);
  dial.renderOrder = 1;
  scene.add(dial);
  function drawDial() {
    const { ctx, texture } = dialTex;
    const c = 512;
    ctx.clearRect(0, 0, 1024, 1024);
    const ink = isDark() ? 'rgba(190,200,255,' : 'rgba(120,96,70,';
    for (const [r, a, lw] of [[500, 0.35, 3], [440, 0.18, 2], [300, 0.14, 2], [160, 0.12, 2], [60, 0.2, 3]]) {
      ctx.strokeStyle = ink + a + ')';
      ctx.lineWidth = lw;
      ctx.beginPath(); ctx.arc(c, c, r, 0, Math.PI * 2); ctx.stroke();
    }
    for (let k = 0; k < 120; k += 1) {
      const a = (k / 120) * Math.PI * 2;
      const long = k % 10 === 0;
      const r0 = long ? 456 : 472;
      ctx.strokeStyle = ink + (long ? 0.4 : 0.2) + ')';
      ctx.lineWidth = long ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0);
      ctx.lineTo(c + Math.cos(a) * 492, c + Math.sin(a) * 492);
      ctx.stroke();
    }
    ctx.setLineDash([6, 14]);
    ctx.strokeStyle = ink + '0.16)';
    ctx.lineWidth = 2;
    for (let k = 0; k < 12; k += 1) {
      const a = (k / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * 70, c + Math.sin(a) * 70);
      ctx.lineTo(c + Math.cos(a) * 430, c + Math.sin(a) * 430);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    texture.needsUpdate = true;
  }
  // neon seam around the stage, and a faint engraved arc where the pillars stand
  const seamMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: palette.accent, emissiveIntensity: 1.2, roughness: 0.4 });
  const seam = new THREE.Mesh(new THREE.TorusGeometry(4.66, 0.022, 8, 180), seamMat);
  seam.rotation.x = Math.PI / 2;
  seam.position.set(0, 0.1, 0.2);
  scene.add(seam);
  const arcPts = [];
  for (let s = 0; s <= 60; s += 1) {
    const a = -ARC_SPAN - 0.12 + ((2 * ARC_SPAN + 0.24) * s) / 60;
    arcPts.push(new THREE.Vector3(ARC_R * Math.sin(a), STAGE_Y + 0.005, ARC_CZ - ARC_R * Math.cos(a)));
  }
  const arcMat = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: palette.accent, emissiveIntensity: 0.6, roughness: 0.5, transparent: true, opacity: 0.7 });
  const arcLine = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcPts), 80, 0.018, 6, false), arcMat);
  scene.add(arcLine);

  // ------------------------------------------------------------ shared glow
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

  // ------------------------------------------------------------ probability pillars
  const crystalGeo = new THREE.CylinderGeometry(0.27, 0.27, 1, 6, 1);
  crystalGeo.translate(0, 0.5, 0);
  const coreGeo = new THREE.CylinderGeometry(0.085, 0.085, 1, 12, 1);
  coreGeo.translate(0, 0.5, 0);
  const tipGeo = new THREE.ConeGeometry(0.27, 0.26, 6, 1);
  tipGeo.translate(0, 0.13, 0);
  const socketGeo = new THREE.CylinderGeometry(0.4, 0.44, 0.12, 32);
  const socketRingGeo = new THREE.TorusGeometry(0.4, 0.022, 8, 48);
  const ghostRingGeo = new THREE.TorusGeometry(0.42, 0.03, 10, 48);
  const selectRingGeo = new THREE.TorusGeometry(0.52, 0.035, 10, 56);
  const plateGeo = new RoundedBoxGeometry(1.12, 0.5, 0.05, 2, 0.04);
  const plateFaceGeo = new THREE.PlaneGeometry(1.04, 0.44);

  const pillars = [];
  const pickables = [];
  let plateStretch = 1;
  const ghostMat = new THREE.MeshStandardMaterial({ color: palette.ghost, emissive: palette.ghost, emissiveIntensity: 0.9, roughness: 0.3, transparent: true, opacity: 0.85 });
  const selectMat = new THREE.MeshStandardMaterial({ color: palette.orb, emissive: palette.orb, emissiveIntensity: 1.2, roughness: 0.3 });
  const plateMat = new THREE.MeshPhysicalMaterial({ color: palette.stageA, metalness: 0.4, roughness: 0.3, clearcoat: 0.8 });
  for (let i = 0; i < N; i += 1) {
    const g = new THREE.Group();
    const p = pillarBase(i);
    g.position.copy(p);
    // face the camera side (the arc centre)
    g.rotation.y = Math.atan2(-p.x, ARC_CZ - p.z) * 1;
    scene.add(g);
    const socket = new THREE.Mesh(socketGeo, metalMat);
    socket.position.y = 0.06;
    socket.castShadow = true;
    socket.receiveShadow = true;
    g.add(socket);
    const ringMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: palette.bars[i], emissiveIntensity: 1.1, roughness: 0.4 });
    const ring = new THREE.Mesh(socketRingGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.125;
    g.add(ring);
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: palette.bars[i], emissive: palette.bars[i], emissiveIntensity: 0.4,
      roughness: 0.1, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.06,
      transparent: true, opacity: 0.68,
    });
    const crystal = new THREE.Mesh(crystalGeo, crystalMat);
    crystal.position.y = 0.12;
    crystal.castShadow = true;
    crystal.userData.index = i;
    crystal.renderOrder = 3;
    g.add(crystal);
    const coreMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: palette.bars[i], emissiveIntensity: 1.6, roughness: 0.3, transparent: true, opacity: 0.9 });
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.y = 0.12;
    core.renderOrder = 2;
    g.add(core);
    const tip = new THREE.Mesh(tipGeo, crystalMat);
    tip.castShadow = true;
    tip.userData.index = i;
    tip.renderOrder = 3;
    g.add(tip);
    const halo = glow(palette.bars[i], 1.2, 0.7);
    g.add(halo);
    const ghostRing = new THREE.Mesh(ghostRingGeo, ghostMat);
    ghostRing.rotation.x = Math.PI / 2;
    ghostRing.visible = false;
    ghostRing.renderOrder = 4;
    g.add(ghostRing);
    const selectRing = new THREE.Mesh(selectRingGeo, selectMat);
    selectRing.rotation.x = Math.PI / 2;
    selectRing.position.y = 0.16;
    selectRing.visible = false;
    g.add(selectRing);

    // name plate on a little easel in front of the socket
    const plate = new THREE.Group();
    plate.position.set(0, 0.36, 0.62);
    plate.rotation.x = -0.32;
    const plateBack = new THREE.Mesh(plateGeo, plateMat);
    plateBack.castShadow = true;
    plateBack.userData.index = i;
    plate.add(plateBack);
    const plateTex = canvasTexture(416, 176);
    const faceMat = new THREE.MeshBasicMaterial({ map: plateTex.texture, transparent: true, toneMapped: false });
    const face = new THREE.Mesh(plateFaceGeo, faceMat);
    face.position.z = 0.03;
    face.userData.index = i;
    plate.add(face);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 8), metalMat);
    leg.position.set(0, -0.22, -0.04);
    plate.add(leg);
    g.add(plate);

    // live percentage tag floating above the tip
    const tag = canvasTexture(256, 104);
    const tagMat = new THREE.SpriteMaterial({ map: tag.texture, transparent: true, depthWrite: false, depthTest: false });
    const tagSprite = new THREE.Sprite(tagMat);
    tagSprite.scale.set(0.98, 0.4, 1);
    tagSprite.renderOrder = 9;
    g.add(tagSprite);

    pickables.push(crystal, tip, plateBack, face, socket);
    socket.userData.index = i;
    pillars.push({
      g, crystal, crystalMat, core, coreMat, tip, halo, ring, ringMat, ghostRing, selectRing, plate,
      plateTex, tag, tagSprite, word: '', tagText: '', cutText: '',
      shown: 0, target: 0, kept: true, shownCut: 0, ghost: null, ghostShown: 0, flash: 0, rise: 1,
    });
  }

  // On portrait phones the plates grow taller so each word can use a much bigger font in two short lines.
  function layoutPlates() {
    plateStretch = innerWidth / Math.max(1, innerHeight) < 0.9 ? 1.75 : 1;
    pillars.forEach((pl, i) => {
      pl.plate.scale.y = plateStretch;
      pl.plate.position.y = 0.11 + 0.25 * plateStretch;
      drawPlate(pl, i);
    });
  }
  function drawPlate(pl, i) {
    const { ctx, canvas: real, texture } = pl.plateTex;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, real.width, real.height);
    // draw in a virtual canvas that is plateStretch times taller, squeezed back by the mesh scale
    ctx.setTransform(1, 0, 0, 1 / plateStretch, 0, 0);
    const cv = { width: real.width, height: real.height * plateStretch };
    const cut = !pl.kept;
    roundRect(ctx, 6, 6, cv.width - 12, cv.height - 12, 26);
    ctx.fillStyle = palette.card;
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = cut ? palette.inkSoft : '#' + palette.bars[i].getHexString();
    ctx.stroke();
    ctx.fillStyle = cut ? palette.inkSoft : palette.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fit = plateStretch > 1 ? fitText(ctx, pl.word, cv.width - 34, 2, 124, 56) : fitText(ctx, pl.word, cv.width - 44, 2, 64, 30);
    const lh = fit.size * 1.1;
    const y0 = cv.height / 2 - ((fit.lines.length - 1) * lh) / 2 + 3;
    fit.lines.forEach((line, k) => ctx.fillText(line, cv.width / 2, y0 + k * lh));
    if (cut) {
      ctx.strokeStyle = palette.inkSoft;
      ctx.lineWidth = 5;
      ctx.setLineDash([12, 10]);
      roundRect(ctx, 18, 18, cv.width - 36, cv.height - 36, 18);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    texture.needsUpdate = true;
  }

  function drawTag(pl, text) {
    if (pl.tagText === text) return;
    pl.tagText = text;
    const { ctx, canvas: cv, texture } = pl.tag;
    ctx.clearRect(0, 0, cv.width, cv.height);
    roundRect(ctx, 8, 8, cv.width - 16, cv.height - 16, 40);
    ctx.fillStyle = palette.labelBg;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = palette.ink;
    ctx.stroke();
    ctx.fillStyle = palette.ink;
    ctx.font = '800 58px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cv.width / 2, cv.height / 2 + 3);
    texture.needsUpdate = true;
  }

  const pctText = (p, kept) => {
    if (!kept) return '✕';
    const v = p * 100;
    if (v >= 99.5) return '100%';
    if (v >= 9.5) return Math.round(v) + '%';
    if (v >= 1) return v.toFixed(1) + '%';
    return '<1%';
  };

  // portrait: pillars stand on a hidden riser as tall as the name plates, so the visible part above the plate still ∝ p
  const hMin = () => (plateStretch > 1 ? 0.95 : H_MIN);
  const hCut = () => (plateStretch > 1 ? 0.62 : H_CUT);
  const heightOf = (p, kept) => (kept ? hMin() + H_RANGE * p : hCut());

  // ------------------------------------------------------------ story rail
  const railGroup = new THREE.Group();
  scene.add(railGroup);
  const railMat = new THREE.MeshStandardMaterial({ color: palette.rim, metalness: 0.9, roughness: 0.25 });
  const railGlowMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: palette.accent, emissiveIntensity: 1.1, roughness: 0.4 });
  const blockGlassMat = new THREE.MeshPhysicalMaterial({
    color: palette.block, emissive: palette.block, emissiveIntensity: 0.18, roughness: 0.08, metalness: 0.05,
    clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.8,
  });
  const promptMat = new THREE.MeshPhysicalMaterial({ color: palette.prompt, emissive: palette.prompt, emissiveIntensity: 0.12, roughness: 0.25, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.92 });
  const slotMat = new THREE.MeshStandardMaterial({ color: palette.accent, emissive: palette.accent, emissiveIntensity: 0.5, transparent: true, opacity: 0.25, depthWrite: false });
  let railScale = 1;
  let railTokens = [];
  let railComplete = false;
  let railLen = 1;
  const blocks = [];
  let slot = null;

  function blockWidth(token) {
    const cjk = /[\u3400-\u9fff]/.test(token.text);
    const chars = [...token.text].length;
    const wide = token.kind === 'prompt' ? 0.4 : 0;
    const w = cjk ? 0.7 + chars * 0.38 : 0.7 + chars * 0.125;
    return Math.min(token.kind === 'prompt' ? 3.9 : 3.0, Math.max(1.4, w + wide));
  }
  // keep the whole story inside about one stage width: long sentences shrink their blocks a little
  const railMax = () => (railScale < 1 ? 6.8 : 8.8);
  function railLayout(tokens) {
    const gap = 0.14;
    const raw = tokens.reduce((a, t) => a + blockWidth(t), 0) + gap * Math.max(0, tokens.length - 1);
    const s = Math.min(railScale, railMax() / Math.max(1, raw));
    const widths = tokens.map((t) => blockWidth(t) * s);
    const total = raw * s;
    let start = -total / 2;
    const r = RAIL_R;
    return widths.map((wd) => {
      const mid = start + wd / 2;
      start += wd + gap * s;
      const a = mid / r;
      return { w: wd, h: BLOCK_H * s, scale: s, angle: a, pos: new THREE.Vector3(r * Math.sin(a), RAIL_Y, RAIL_CZ - r * Math.cos(a)), rotY: -a };
    });
  }
  function makeBlockMesh(token, w, h, extraGlow = 0) {
    const g = new THREE.Group();
    const mat = token.kind === 'prompt' ? promptMat : blockGlassMat;
    const body = new THREE.Mesh(new RoundedBoxGeometry(w, h, BLOCK_D, 3, 0.11 * h), mat);
    g.add(body);
    const px = Math.round(Math.min(1024, (w / h) * 140));
    const tex = canvasTexture(px, 140);
    const { ctx, canvas: cv } = tex;
    roundRect(ctx, 8, 10, cv.width - 16, cv.height - 20, 30);
    ctx.fillStyle = palette.labelBg;
    ctx.fill();
    ctx.fillStyle = palette.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fit = fitText(ctx, token.text, cv.width - 44, 2, 56, 26);
    const lh = fit.size * 1.1;
    const y0 = cv.height / 2 - ((fit.lines.length - 1) * lh) / 2 + 3;
    fit.lines.forEach((line, k) => ctx.fillText(line, cv.width / 2, y0 + k * lh));
    tex.texture.needsUpdate = true;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.96, h * 0.92), new THREE.MeshBasicMaterial({ map: tex.texture, transparent: true, toneMapped: false, depthWrite: false }));
    face.position.z = BLOCK_D / 2 + 0.006;
    face.renderOrder = 6;
    g.add(face);
    if (extraGlow) {
      const gl = glow(palette.accent, w * 0.9, 0.4);
      gl.position.z = -0.1;
      g.add(gl);
    }
    g.userData.dispose = () => {
      body.geometry.dispose();
      face.geometry.dispose();
      face.material.map.dispose();
      face.material.dispose();
    };
    return g;
  }
  function clearRail() {
    for (const b of blocks) { b.mesh.userData.dispose?.(); railGroup.remove(b.mesh); }
    blocks.length = 0;
    if (slot) { slot.geometry.dispose(); railGroup.remove(slot); slot = null; }
    for (const o of [...railGroup.children]) {
      if (o.userData.railPart) {
        if (o.isSprite) { const at = glowMats.indexOf(o.material); if (at >= 0) glowMats.splice(at, 1); o.material.dispose(); } else o.geometry?.dispose();
        railGroup.remove(o);
      }
    }
  }
  function buildRail() {
    clearRail();
    const tokens = railComplete ? railTokens : [...railTokens, { kind: 'slot', text: '???' }];
    const lay = railLayout(tokens);
    // the rail: a brushed metal arc with a neon strip, held up by two posts
    const first = lay[0];
    const last = lay[lay.length - 1];
    const a0 = first.angle - first.w / 2 / RAIL_R - 0.05;
    const a1 = last.angle + last.w / 2 / RAIL_R + 0.05;
    railLen = (a1 - a0) * RAIL_R;
    const pts = [];
    for (let s = 0; s <= 48; s += 1) {
      const a = a0 + ((a1 - a0) * s) / 48;
      pts.push(new THREE.Vector3(RAIL_R * Math.sin(a), RAIL_Y - first.h / 2 - 0.1, RAIL_CZ - RAIL_R * Math.cos(a)));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const rail = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.06, 10, false), railMat);
    rail.userData.railPart = true;
    railGroup.add(rail);
    const strip = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.022, 6, false), railGlowMat);
    strip.position.y = 0.07;
    strip.userData.railPart = true;
    railGroup.add(strip);
    // floating rail: glowing end caps instead of posts so nothing stands in front of the pillars
    for (const p of [pts[0], pts[pts.length - 1]]) {
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), railMat);
      knob.position.copy(p);
      knob.userData.railPart = true;
      railGroup.add(knob);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), railGlowMat);
      cap.position.copy(p);
      cap.position.y += 0.1;
      cap.userData.railPart = true;
      railGroup.add(cap);
    }
    const under = glow(palette.accent, railLen * 0.55, 0.22);
    under.scale.set(railLen * 0.9, 0.9, 1);
    under.position.set(0, RAIL_Y - first.h / 2 - 0.25, RAIL_CZ - RAIL_R + 0.1);
    under.userData.railPart = true;
    under.userData.dispose = () => under.material.dispose();
    railGroup.add(under);
    lay.forEach((l, k) => {
      const tok = tokens[k];
      if (tok.kind === 'slot') {
        slot = new THREE.Mesh(new RoundedBoxGeometry(l.w, l.h, BLOCK_D, 2, 0.11 * l.h), slotMat);
        slot.position.copy(l.pos);
        slot.rotation.y = l.rotY;
        slot.renderOrder = 5;
        railGroup.add(slot);
        return;
      }
      const mesh = makeBlockMesh(tok, l.w, l.h);
      mesh.position.copy(l.pos);
      mesh.rotation.y = l.rotY;
      railGroup.add(mesh);
      blocks.push({ mesh, base: l.pos.clone(), wave: 0 });
    });
  }
  function setStory(tokens, complete) {
    wake();
    railTokens = tokens.map((t) => ({ kind: t.kind, text: t.text }));
    railComplete = Boolean(complete);
    buildRail();
    refit();
  }

  // ------------------------------------------------------------ candidates & probabilities
  let candidateKey = '';
  function setCandidates(words, keyId) {
    wake();
    const fresh = keyId !== candidateKey;
    candidateKey = keyId;
    pillars.forEach((pl, i) => {
      pl.word = words[i] ?? '';
      pl.g.visible = Boolean(words.length);
      if (fresh) { pl.shown = 0; pl.rise = 0; pl.tagText = ''; }
      drawPlate(pl, i);
    });
  }
  function setProbs(probs) {
    wake();
    pillars.forEach((pl, i) => {
      const p = probs[i] ?? 0;
      const kept = p > 0;
      pl.target = p;
      if (kept !== pl.kept) { pl.kept = kept; drawPlate(pl, i); }
    });
  }
  function setGhost(probs) {
    wake();
    pillars.forEach((pl, i) => {
      if (!probs) { pl.ghost = null; pl.ghostRing.visible = false; return; }
      if (pl.ghost === null) pl.ghostShown = probs[i];
      pl.ghost = probs[i];
    });
  }
  let inspected = null;
  function setInspect(index) {
    wake();
    inspected = Number.isInteger(index) ? index : null;
    pillars.forEach((pl, i) => { pl.selectRing.visible = i === inspected; });
  }

  // ------------------------------------------------------------ sampling orb, sparks, flying block
  const orbMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: palette.orb, emissiveIntensity: 2.2, roughness: 0.2 });
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), orbMat);
  orb.visible = false;
  orb.renderOrder = 8;
  const orbGlow = glow(palette.orb, 1.4, 0.85);
  orb.add(orbGlow);
  scene.add(orb);
  const scanRing = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.03, 8, 48), new THREE.MeshBasicMaterial({ color: palette.orb, transparent: true, opacity: 0.8, depthWrite: false }));
  scanRing.rotation.x = Math.PI / 2;
  scanRing.visible = false;
  scene.add(scanRing);

  const SPARKS = 90;
  const sparkPos = new Float32Array(SPARKS * 3);
  const sparkVel = new Float32Array(SPARKS * 3);
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = new THREE.PointsMaterial({ size: 0.16, map: glowTex, color: palette.orb, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  sparks.frustumCulled = false;
  scene.add(sparks);
  let sparkLife = 0;
  function burst(at, color) {
    for (let k = 0; k < SPARKS; k += 1) {
      sparkPos[k * 3] = at.x; sparkPos[k * 3 + 1] = at.y; sparkPos[k * 3 + 2] = at.z;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      const sp = 1.4 + Math.random() * 2.2;
      sparkVel[k * 3] = Math.sin(ph) * Math.cos(th) * sp;
      sparkVel[k * 3 + 1] = Math.abs(Math.cos(ph)) * sp + 0.8;
      sparkVel[k * 3 + 2] = Math.sin(ph) * Math.sin(th) * sp;
    }
    sparkGeo.attributes.position.needsUpdate = true;
    sparkMat.color.copy(color || palette.orb);
    sparkLife = 1;
  }

  const topOf = (i) => {
    const pl = pillars[i];
    const v = new THREE.Vector3(0, 0.12 + heightOf(pl.shown, pl.kept) + 0.3, 0);
    return pl.g.localToWorld(v);
  };

  let anim = null;
  let reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', (e) => { reduced = e.matches; });

  // Sweep the orb across the surviving pillars, slowing down, and stop on the sampled one.
  function sample(index, { word, onHop, onLand, direct = false } = {}) {
    wake();
    return new Promise((resolve) => {
      const kept = pillars.map((p, i) => (p.target > 0 ? i : -1)).filter((i) => i >= 0);
      const seq = [];
      if (kept.length > 1 && !reduced && !direct) {
        const loops = 1;
        for (let l = 0; l < loops; l += 1) seq.push(...kept);
        const pos = kept.indexOf(index);
        for (let k = 0; k <= pos; k += 1) seq.push(kept[k]);
      } else {
        seq.push(index);
      }
      if (seq[seq.length - 1] !== index) seq.push(index);
      const hopTimes = seq.map((_, k) => 0.08 + 0.24 * Math.pow(k / Math.max(1, seq.length - 1), 2.2));
      orb.visible = true;
      scanRing.visible = true;
      orb.position.copy(topOf(seq[0]));
      anim = { phase: 'hop', seq, hopTimes, k: 0, t: 0, from: orb.position.clone(), index, word, onHop, onLand, resolve };
      onHop?.(seq[0], 0);
    });
  }
  let flyer = null;
  function startFly(index, word) {
    const tokens = [...railTokens, { kind: 'word', text: word }];
    const lay = railLayout(tokens);
    const dest = lay[lay.length - 1];
    const mesh = makeBlockMesh({ kind: 'word', text: word }, dest.w, dest.h, 1);
    const from = topOf(index);
    mesh.position.copy(from);
    mesh.scale.setScalar(0.4);
    scene.add(mesh);
    const ctrl = from.clone().lerp(dest.pos, 0.5);
    ctrl.y += 2.2;
    ctrl.z += 1.2;
    flyer = { mesh, from, ctrl, to: dest.pos.clone(), rotY: dest.rotY, t: 0 };
  }
  function stepAnim(dt) {
    if (!anim) return;
    const a = anim;
    if (a.phase === 'hop') {
      const dur = a.hopTimes[a.k];
      a.t += dt;
      const target = topOf(a.seq[Math.min(a.k + 1, a.seq.length - 1)]);
      if (a.k >= a.seq.length - 1) {
        // landed
        orb.position.copy(topOf(a.index));
        pillars[a.index].flash = 1;
        burst(orb.position, palette.bars[a.index]);
        a.onLand?.(a.index);
        a.phase = 'land';
        a.t = 0;
        return;
      }
      const u = Math.min(1, a.t / dur);
      const e = easeInOut(u);
      orb.position.lerpVectors(a.from, target, e);
      orb.position.y += Math.sin(u * Math.PI) * 0.35;
      if (u >= 1) {
        a.k += 1;
        a.t = 0;
        a.from = target.clone();
        pillars[a.seq[a.k]].flash = 0.6;
        a.onHop?.(a.seq[a.k], a.k);
      }
    } else if (a.phase === 'land') {
      a.t += dt;
      if (a.t > (reduced ? 0.15 : 0.35)) {
        orb.visible = false;
        scanRing.visible = false;
        startFly(a.index, a.word);
        a.phase = 'fly';
        a.t = 0;
      }
    } else if (a.phase === 'fly') {
      const f = flyer;
      f.t = Math.min(1, f.t + dt / (reduced ? 0.25 : 0.75));
      const e = easeOut(f.t);
      const p0 = f.from; const p1 = f.ctrl; const p2 = f.to;
      const om = 1 - e;
      f.mesh.position.set(
        om * om * p0.x + 2 * om * e * p1.x + e * e * p2.x,
        om * om * p0.y + 2 * om * e * p1.y + e * e * p2.y,
        om * om * p0.z + 2 * om * e * p1.z + e * e * p2.z,
      );
      f.mesh.scale.setScalar(0.4 + 0.6 * e);
      f.mesh.rotation.y = f.rotY * e + (1 - e) * Math.sin(e * Math.PI) * 1.2;
      if (f.t >= 1) {
        f.mesh.userData.dispose?.();
        scene.remove(f.mesh);
        flyer = null;
        const done = a.resolve;
        anim = null;
        done();
      }
    }
    if (orb.visible) {
      scanRing.position.copy(orb.position);
      scanRing.position.y -= 0.32;
      scanRing.scale.setScalar(1 + Math.sin(performance.now() * 0.02) * 0.08);
    }
  }
  const busy = () => Boolean(anim);

  let waveT = -1;
  function celebrate() {
    wake();
    waveT = 0;
    if (blocks.length) {
      const mid = blocks[Math.floor(blocks.length / 2)].mesh.position.clone();
      burst(mid, palette.accent);
    }
  }

  // ------------------------------------------------------------ stardust
  const moteCount = 240;
  const motePos = new Float32Array(moteCount * 3);
  for (let k = 0; k < moteCount; k += 1) {
    motePos[k * 3] = (Math.random() - 0.5) * 26;
    motePos[k * 3 + 1] = Math.random() * 10 - 0.5;
    motePos[k * 3 + 2] = (Math.random() - 0.5) * 18 - 3;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({ size: 0.06, map: glowTex, transparent: true, opacity: 0.7, depthWrite: false });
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
    baseMat.color.copy(palette.stageB);
    topMat.color.copy(palette.stageA);
    metalMat.color.copy(palette.rim);
    railMat.color.copy(palette.rim);
    plateMat.color.copy(palette.stageA);
    drawDial();
    glassMat.color.set(dark ? 0x9fb4ff : 0xffffff);
    glassMat.opacity = dark ? 0.16 : 0.26;
    seamMat.emissive.copy(palette.accent);
    seamMat.emissiveIntensity = dark ? 1.6 : 0.9;
    arcMat.emissive.copy(palette.accent);
    railGlowMat.emissive.copy(palette.accent);
    railGlowMat.emissiveIntensity = dark ? 1.5 : 0.8;
    ghostMat.color.copy(palette.ghost); ghostMat.emissive.copy(palette.ghost);
    selectMat.color.copy(palette.orb); selectMat.emissive.copy(palette.orb);
    orbMat.emissive.copy(palette.orb);
    scanRing.material.color.copy(palette.orb);
    blockGlassMat.color.copy(palette.block); blockGlassMat.emissive.copy(palette.block);
    blockGlassMat.emissiveIntensity = dark ? 0.35 : 0.12;
    promptMat.color.copy(palette.prompt); promptMat.emissive.copy(palette.prompt);
    promptMat.emissiveIntensity = dark ? 0.3 : 0.08;
    slotMat.color.copy(palette.accent); slotMat.emissive.copy(palette.accent);
    for (const m of glowMats) {
      m.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
      m.opacity = (m.userData.base ?? 0.6) * (dark ? 1 : 0.55);
      m.needsUpdate = true;
    }
    pillars.forEach((pl, i) => {
      pl.ringMat.emissive.copy(palette.bars[i]);
      pl.coreMat.emissive.copy(palette.bars[i]);
      pl.halo.material.color.copy(palette.bars[i]);
      pl.tagText = '';
      drawPlate(pl, i);
    });
    moteMat.color.set(dark ? 0xcfe8ff : 0xb59a72);
    moteMat.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
    moteMat.opacity = dark ? 0.8 : 0.5;
    moteMat.needsUpdate = true;
    hemi.intensity = dark ? 0.55 : 0.9;
    key.intensity = dark ? 1.6 : 2.0;
    renderer.toneMappingExposure = dark ? 1.0 : 1.03;
    if (railTokens.length) buildRail();
  }

  // ------------------------------------------------------------ camera, OrbitControls, picking
  const look = new THREE.Vector3(0, 2.2, -1.0);
  const controls = new OrbitControls(camera, canvas);
  controls.addEventListener('start', () => { onInteract?.(); });
  controls.enableDamping = true;
  controls.dampingFactor = 0.09;
  controls.enablePan = false;
  controls.rotateSpeed = 0.7;
  controls.zoomSpeed = 0.8;
  controls.minPolarAngle = 0.35;
  controls.maxPolarAngle = Math.PI / 2 + 0.05;
  controls.minAzimuthAngle = -1.25;
  controls.maxAzimuthAngle = 1.25;
  controls.target.copy(look);
  let inset = 0;
  let insetY = 0;
  let reserveTop = 0;
  let reserveBottom = 0;
  let fit = 14;
  let goal = null;
  const portrait = () => innerWidth / Math.max(1, innerHeight) < 0.9;

  // Fit the camera so that the pillars, their name plates and the whole story rail stay inside the
  // free part of the screen (minus the side panel and the reserved HUD/coach strip on top).
  const probeCam = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  function framePoints() {
    const pts = [];
    for (let i = 0; i < N; i += 1) {
      const p = pillarBase(i);
      for (const dx of [-0.62, 0.62]) {
        pts.push(new THREE.Vector3(p.x + dx, 0.05, p.z + 0.7));
        pts.push(new THREE.Vector3(p.x + dx, 0.11 + 0.5 * plateStretch, p.z + 0.6));
        pts.push(new THREE.Vector3(p.x + dx, STAGE_Y + hMin() + H_RANGE * 0.62 + 0.9, p.z));
      }
    }
    const tokens = railComplete ? railTokens : [...railTokens, { kind: 'slot', text: '???' }];
    for (const l of railLayout(tokens.length ? tokens : [{ kind: 'prompt', text: '小火箭飞向' }])) {
      const half = l.w / 2;
      for (const s of [-1, 1]) {
        const x = l.pos.x + Math.cos(l.angle) * half * s;
        const z = l.pos.z + Math.sin(l.angle) * half * s;
        const ex = x + Math.cos(l.angle) * 0.25 * s;
        pts.push(new THREE.Vector3(ex, RAIL_Y + l.h / 2 + 0.05, z));
        pts.push(new THREE.Vector3(ex, RAIL_Y - l.h / 2 - 0.2, z));
      }
    }
    return pts;
  }
  function fitRadius() {
    const freeW = Math.max(1, innerWidth - inset * 2);
    const freeH = Math.max(1, innerHeight - reserveTop - reserveBottom);
    const tFull = Math.tan(THREE.MathUtils.degToRad(19));
    probeCam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(tFull * (freeH / Math.max(1, innerHeight))));
    probeCam.aspect = freeW / freeH;
    probeCam.updateProjectionMatrix();
    const pts = framePoints();
    let ymin = Infinity; let ymax = -Infinity;
    for (const p of pts) { ymin = Math.min(ymin, p.y); ymax = Math.max(ymax, p.y); }
    look.set(0, (ymin + ymax) / 2 - 0.15, -1.0);
    const v = VIEWS.front;
    const fits = (r) => {
      const cp = Math.cos(v.pitch);
      probeCam.position.set(look.x, look.y + Math.sin(v.pitch) * r, look.z + cp * r);
      probeCam.lookAt(look);
      probeCam.updateMatrixWorld();
      const q = new THREE.Vector3();
      for (const p of pts) {
        q.copy(p).project(probeCam);
        if (Math.abs(q.x) > 0.94 || Math.abs(q.y) > 0.92 || q.z > 1) return false;
      }
      return true;
    };
    let lo = 4;
    let hi = 80;
    for (let k = 0; k < 22; k += 1) {
      const mid = (lo + hi) / 2;
      if (fits(mid)) hi = mid; else lo = mid;
    }
    return hi;
  }
  function refit() {
    railScale = portrait() ? 0.98 : 1;
    const before = fit;
    fit = fitRadius();
    controls.minDistance = fit * 0.5;
    controls.maxDistance = fit * 1.7;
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
  function resize() {
    wake();
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / Math.max(1, innerHeight);
    const wasPortrait = railScale !== 1;
    layoutPlates();
    refit();
    if (wasPortrait !== (railScale !== 1) && railTokens.length) { buildRail(); refit(); }
    applyViewOffset();
    camera.updateProjectionMatrix();
  }
  // px: horizontal shift (half the side-panel width); top/bottom: screen strips covered by HUD or drawer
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
    wake();
    const yaw = name === 'oblique' && portrait() ? v.yaw * 0.55 : v.yaw;
    goal = { from: currentSpherical(), yaw, pitch: v.pitch, radius: fit * v.zoom, t: 0 };
  }
  controls.addEventListener('start', () => { goal = null; wake(); onFirstInteract?.(); });
  controls.addEventListener('change', () => wake());

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pickAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(pickables, false);
    for (const h of hits) if (h.object.parent?.visible !== false && Number.isInteger(h.object.userData.index)) return h.object.userData.index;
    return null;
  }
  let down = null;
  canvas.addEventListener('pointerdown', (e) => {
    wake();
    onFirstInteract?.();
    onInteract?.();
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
    canvas.style.cursor = pickAt(e.clientX, e.clientY) !== null ? 'pointer' : '';
  });

  // ------------------------------------------------------------ loop
  let lastActive = performance.now();
  function wake() { lastActive = performance.now(); }

  addEventListener('resize', resize);
  applyTheme();
  railScale = portrait() ? 0.98 : 1;
  fit = fitRadius();
  resize();
  placeFromSpherical(VIEWS.front.yaw, VIEWS.front.pitch, fit);
  controls.update();

  let raf = 0;
  let last = performance.now();
  let frames = 0;
  let renders = 0;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const rawDt = (now - last) / 1000;
    const dt = Math.min(0.05, Math.max(0, rawDt));
    last = now;
    frames += 1;
    let moving = Boolean(anim) || sparkLife > 0 || waveT >= 0;

    const k = Math.min(1, dt * 7);
    pillars.forEach((pl, i) => {
      const d = pl.target - pl.shown;
      if (Math.abs(d) > 1e-4) { pl.shown += d * k; moving = true; } else pl.shown = pl.target;
      if (pl.rise < 1) { pl.rise = Math.min(1, pl.rise + dt * 2.2); moving = true; }
      const cutGoal = pl.kept ? 0 : 1;
      if (Math.abs(cutGoal - pl.shownCut) > 1e-3) { pl.shownCut += (cutGoal - pl.shownCut) * k; moving = true; } else pl.shownCut = cutGoal;
      const keptH = hMin() + H_RANGE * pl.shown;
      const h = (keptH * (1 - pl.shownCut) + hCut() * pl.shownCut) * easeOut(pl.rise);
      pl.crystal.scale.y = Math.max(0.02, h);
      pl.core.scale.y = Math.max(0.02, h * 0.98);
      pl.tip.position.y = 0.12 + Math.max(0.02, h);
      const p = pl.shown;
      const cut = pl.shownCut;
      const bar = palette.bars[i];
      pl.crystalMat.color.copy(bar).lerp(palette.cut, cut);
      pl.crystalMat.emissive.copy(bar).lerp(palette.cut, cut);
      pl.crystalMat.emissiveIntensity = (0.18 + 1.1 * Math.sqrt(p)) * (1 - cut) * (isDark() ? 1.25 : 0.8) + pl.flash * 1.4;
      pl.crystalMat.opacity = 0.5 + 0.28 * (1 - cut);
      pl.crystalMat.roughness = 0.1 + 0.5 * cut;
      pl.coreMat.opacity = 0.9 * (1 - cut) + 0.08;
      pl.coreMat.emissiveIntensity = (0.6 + 2.2 * p) * (1 - cut) + pl.flash * 2;
      pl.ringMat.emissiveIntensity = (0.5 + 1.4 * p) * (1 - cut) + 0.15;
      const topY = 0.12 + Math.max(0.02, h) + 0.26;
      pl.halo.position.y = topY;
      const hs = (0.55 + 1.6 * Math.sqrt(p)) * (1 - cut) * (1 + pl.flash * 0.8);
      pl.halo.scale.set(hs, hs, 1);
      pl.halo.visible = hs > 0.05;
      pl.tagSprite.position.y = topY + 0.42;
      pl.tagSprite.visible = pl.kept && pl.rise > 0.3;
      pl.tagSprite.scale.set(0.98 * (plateStretch > 1 ? 1.12 : 1), 0.4 * (plateStretch > 1 ? 1.12 : 1), 1);
      drawTag(pl, pctText(pl.target, pl.kept));
      if (pl.ghost !== null) {
        const gd = pl.ghost - pl.ghostShown;
        if (Math.abs(gd) > 1e-4) { pl.ghostShown += gd * k; moving = true; } else pl.ghostShown = pl.ghost;
        pl.ghostRing.visible = pl.ghost > 0;
        pl.ghostRing.position.y = 0.12 + (hMin() + H_RANGE * pl.ghostShown) * easeOut(pl.rise);
      }
      if (pl.flash > 0) { pl.flash = Math.max(0, pl.flash - dt * 1.8); moving = true; }
      if (pl.selectRing.visible && !reduced) pl.selectRing.rotation.z = now * 0.002;
    });

    // animations run on wall-clock time so slow software rendering never stretches a sample
    stepAnim(Math.min(0.25, Math.max(0, rawDt)));
    if (sparkLife > 0) {
      sparkLife = Math.max(0, sparkLife - dt * 0.9);
      for (let s = 0; s < SPARKS; s += 1) {
        sparkVel[s * 3 + 1] -= dt * 3.2;
        sparkPos[s * 3] += sparkVel[s * 3] * dt;
        sparkPos[s * 3 + 1] += sparkVel[s * 3 + 1] * dt;
        sparkPos[s * 3 + 2] += sparkVel[s * 3 + 2] * dt;
      }
      sparkGeo.attributes.position.needsUpdate = true;
      sparkMat.opacity = sparkLife;
    }
    if (waveT >= 0) {
      waveT += dt;
      blocks.forEach((b, j) => {
        const u = waveT * 3 - j * 0.35;
        b.mesh.position.y = b.base.y + (u > 0 && u < Math.PI ? Math.sin(u) * 0.3 : 0);
      });
      if (waveT > 2.4) { waveT = -1; blocks.forEach((b) => b.mesh.position.copy(b.base)); }
    }
    if (slot && !reduced) slot.material.opacity = 0.18 + Math.sin(now * 0.004) * 0.1;
    if (!reduced) motes.rotation.y = now * 0.00003;

    if (goal) {
      goal.t = Math.min(1, goal.t + dt * 1.6);
      const e = easeInOut(goal.t);
      const f = goal.from;
      placeFromSpherical(f.yaw + (goal.yaw - f.yaw) * e, f.pitch + (goal.pitch - f.pitch) * e, f.radius + (goal.radius - f.radius) * e);
      if (goal.t >= 1) goal = null;
      moving = true;
    }
    controls.update();
    if (moving) wake();
    // idle: only stardust and the slot pulse move — draw at a third of the rate to spare the battery
    if (now - lastActive > 2500 && frames % 3) return;
    renderer.render(scene, camera);
    renders += 1;
  }
  raf = requestAnimationFrame(loop);

  return {
    setCandidates,
    setProbs,
    setGhost,
    setInspect,
    setStory,
    sample,
    celebrate,
    setView,
    setInset,
    applyTheme,
    resize,
    busy,
    get frames() { return frames; },
    debug() { const sp = currentSpherical(); return { sp, fit, dist: camera.position.distanceTo(controls.target), look: look.toArray(), inset, insetY, reserveTop, reserveBottom, railScale, aspect: camera.aspect, p0: this.pillarScreen(0), p5: this.pillarScreen(5) }; },
    get renders() { return renders; },
    // screen position of a pillar's crystal (for tests / pointer hints)
    pillarScreen(i) {
      const v = pillars[i].g.localToWorld(new THREE.Vector3(0, 0.12 + Math.max(0.3, heightOf(pillars[i].shown, pillars[i].kept) * 0.5), 0)).project(camera);
      const rect = canvas.getBoundingClientRect();
      return { x: rect.left + ((v.x + 1) / 2) * rect.width, y: rect.top + ((1 - v.y) / 2) * rect.height };
    },
    dispose() {
      cancelAnimationFrame(raf);
      controls.dispose();
      renderer.dispose();
    },
  };
}
