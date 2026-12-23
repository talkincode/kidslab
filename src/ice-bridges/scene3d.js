import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { BRIDGE_MAP, BRIDGE_SLOTS, NODES, NODE_MAP } from './model.mjs';

function detectSoftwareWebGL(renderer) {
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const str = dbg
      ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) + ' ' + String(gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL))
      : String(gl.getParameter(gl.RENDERER)) + ' ' + String(gl.getParameter(gl.VENDOR));
    return /SwiftShader|llvmpipe|Mesa|Software|Paravirtual|Microsoft Basic/i.test(str);
  } catch {
    return false;
  }
}

function makeBadgeTexture(text, bg, border, ink = '#ffffff', width = 360, height = 84) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, width, height);

  const r = height / 2 - 4;
  ctx.beginPath();
  ctx.roundRect(4, 4, width - 8, height - 8, r);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = border;
  ctx.stroke();

  ctx.fillStyle = ink;
  ctx.font = '800 30px system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, height / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeNumberTexture(num, bg = '#122238', ink = '#ffffff') {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.beginPath();
  ctx.arc(48, 48, 40, 0, Math.PI * 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();

  ctx.fillStyle = ink;
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(num), 48, 50);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBridgeCurve(slot, lift = 0) {
  const a = NODE_MAP[slot.a].pos;
  const b = NODE_MAP[slot.b].pos;
  const va = new THREE.Vector3(a[0], 0.36 + lift, a[2]);
  const vb = new THREE.Vector3(b[0], 0.36 + lift, b[2]);
  const dir = new THREE.Vector3().subVectors(vb, va);
  const len = dir.length();
  const unit = dir.clone().normalize();
  const trimA = slot.a === 'C' || slot.a === 'E' ? 1.15 : 1.05;
  const trimB = slot.b === 'C' || slot.b === 'E' ? 1.15 : 1.05;
  const p0 = va.clone().addScaledVector(unit, Math.min(trimA, len * 0.25));
  const p2 = vb.clone().addScaledVector(unit, -Math.min(trimB, len * 0.25));

  const mid = new THREE.Vector3().addVectors(p0, p2).multiplyScalar(0.5);
  mid.x += slot.archOffset[0];
  mid.z += slot.archOffset[1];
  mid.y = 0.36 + slot.height + lift;
  return new THREE.QuadraticBezierCurve3(p0, mid, p2);
}

function createCottage(wallColor, roofColor, scale = 1) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new RoundedBoxGeometry(0.92, 0.72, 0.78, 2, 0.05),
    new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.75 }),
  );
  body.position.y = 0.36;
  g.add(body);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(0.76, 0.56, 4),
    new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.8 }),
  );
  roof.position.y = 0.96;
  roof.rotation.y = Math.PI / 4;
  g.add(roof);

  const snowRoof = new THREE.Mesh(
    new THREE.ConeGeometry(0.72, 0.36, 4),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 }),
  );
  snowRoof.position.y = 1.07;
  snowRoof.rotation.y = Math.PI / 4;
  g.add(snowRoof);

  const winMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.65,
    roughness: 0.25,
  });
  for (const sx of [-0.22, 0.22]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.05), winMat);
    win.position.set(sx, 0.42, 0.39);
    g.add(win);
  }

  g.scale.setScalar(scale);
  g.userData.windowMat = winMat;
  return g;
}

function createPineTree(scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.09, 0.32, 6),
    new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 }),
  );
  trunk.position.y = 0.16;
  g.add(trunk);

  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x1e5c45, roughness: 0.85 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.9 });
  const tiers = [
    { y: 0.52, r: 0.38, h: 0.52 },
    { y: 0.86, r: 0.30, h: 0.44 },
    { y: 1.15, r: 0.20, h: 0.34 },
  ];
  for (const t of tiers) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 7), foliageMat);
    cone.position.y = t.y;
    g.add(cone);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(t.r * 0.72, t.h * 0.42, 7), snowMat);
    cap.position.y = t.y + t.h * 0.26;
    g.add(cap);
  }
  g.scale.setScalar(scale);
  return g;
}

function createLampPost() {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.045, 0.95, 6),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.4 }),
  );
  pole.position.y = 0.47;
  g.add(pole);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), bulbMat);
  bulb.position.y = 0.98;
  g.add(bulb);
  g.userData.bulbMat = bulbMat;
  return g;
}

function createSkater() {
  const g = new THREE.Group();
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
  for (const sx of [-0.11, 0.11]) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.34), bladeMat);
    blade.position.set(sx, 0.025, 0.02);
    g.add(blade);
    const boot = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.18, 0.22, 2, 0.03), bootMat);
    boot.position.set(sx, 0.14, 0);
    g.add(boot);
  }

  const coat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.26, 0.52, 12),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6 }),
  );
  coat.position.y = 0.48;
  g.add(coat);

  const scarf = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.055, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 }),
  );
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.73;
  g.add(scarf);

  const scarfTail = new THREE.Mesh(
    new RoundedBoxGeometry(0.1, 0.26, 0.05, 2, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 }),
  );
  scarfTail.position.set(0.14, 0.62, -0.14);
  scarfTail.rotation.x = 0.4;
  g.add(scarfTail);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0xfde2c8, roughness: 0.7 }),
  );
  head.position.y = 0.94;
  g.add(head);

  const hat = new THREE.Mesh(
    new THREE.SphereGeometry(0.215, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.8 }),
  );
  hat.position.y = 0.97;
  g.add(hat);

  const pom = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }),
  );
  pom.position.y = 1.21;
  g.add(pom);

  const aura = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.46, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75, side: THREE.DoubleSide }),
  );
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = 0.02;
  g.add(aura);

  g.userData.aura = aura;
  return g;
}

export function createIceBridgesScene(container, callbacks = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }

  const isSoftware = detectSoftwareWebGL(renderer);
  const dpr = isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = false;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xcde8fb);
  scene.fog = new THREE.FogExp2(0xcde8fb, 0.017);

  if (!isSoftware) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch { /* ignore */ }
  }

  const camera = new THREE.PerspectiveCamera(
    42,
    (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
    0.1,
    140,
  );
  camera.position.set(-1.4, 12.0, 15.2);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.46;
  controls.minDistance = 6.5;
  controls.maxDistance = 30;
  controls.target.set(1.35, 0.35, -0.2);
  controls.update();

  let userDragging = false;
  controls.addEventListener('start', () => {
    userDragging = true;
    camLerp.active = false;
    callbacks.onUserInteract?.();
  });
  controls.addEventListener('end', () => {
    userDragging = false;
  });

  const hemiLight = new THREE.HemisphereLight(0xeef8ff, 0x5c7c99, 1.15);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff6e5, 1.45);
  sunLight.position.set(10, 18, 12);
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0x7dd3fc, 0.55);
  fillLight.position.set(-12, 9, -10);
  scene.add(fillLight);

  // Frozen Pregel River
  const riverMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    roughness: 0.16,
    metalness: 0.18,
  });
  const river = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), riverMat);
  river.rotation.x = -Math.PI / 2;
  river.position.y = -0.18;
  scene.add(river);

  const iceBandMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.28 });
  for (const [x, z, w, l, rot] of [
    [-2.2, -2.5, 5.5, 0.35, 0.18],
    [-2.0, 2.5, 5.2, 0.32, -0.14],
    [1.1, 0.0, 0.42, 6.4, 0.08],
    [6.5, -3.0, 4.0, 0.3, -0.35],
    [6.5, 3.2, 4.0, 0.3, 0.35],
  ]) {
    const band = new THREE.Mesh(new THREE.PlaneGeometry(w, l), iceBandMat);
    band.rotation.x = -Math.PI / 2;
    band.rotation.z = rot;
    band.position.set(x, -0.165, z);
    scene.add(band);
  }

  // Aurora Night Ribbons
  const auroraGroup = new THREE.Group();
  auroraGroup.visible = false;
  [0x34d399, 0x22d3ee, 0x818cf8].forEach((hex, idx) => {
    const pts = [
      new THREE.Vector3(-18 + idx * 2, 7.5 + idx * 1.1, -18 - idx * 1.5),
      new THREE.Vector3(-6 + idx, 10.2 + idx * 0.9, -20 - idx * 1.5),
      new THREE.Vector3(6 + idx, 8.6 + idx * 1.0, -19 - idx * 1.5),
      new THREE.Vector3(18 + idx, 11.0 + idx * 0.8, -17 - idx * 1.5),
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 36, 0.55 - idx * 0.08, 6, false),
      new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.32 }),
    );
    auroraGroup.add(tube);
  });
  scene.add(auroraGroup);

  const landConfigs = {
    N: {
      rx: 6.4, rz: 2.35,
      cottages: [
        { x: -4.1, z: -0.5, wall: 0xd95b43, roof: 0x7c2d12, rot: 0.2, s: 1.05 },
        { x: -1.4, z: -0.8, wall: 0xeab308, roof: 0x713f12, rot: -0.15, s: 0.95 },
        { x: 2.2, z: -0.55, wall: 0x3b82f6, roof: 0x1e3a8a, rot: -0.25, s: 1.0 },
      ],
      trees: [[-5.2, 0.2, 1.0], [-2.9, -0.9, 0.85], [0.4, -0.9, 1.1], [3.9, -0.3, 0.95], [4.9, 0.3, 0.8]],
      lamps: [[-2.4, 0.7], [1.2, 0.7]],
    },
    S: {
      rx: 6.4, rz: 2.35,
      cottages: [
        { x: -3.9, z: 0.65, wall: 0x10b981, roof: 0x065f46, rot: Math.PI - 0.2, s: 1.0 },
        { x: 0.2, z: 0.8, wall: 0xd95b43, roof: 0x7c2d12, rot: Math.PI + 0.1, s: 1.05 },
        { x: 3.1, z: 0.55, wall: 0xf59e0b, roof: 0x78350f, rot: Math.PI + 0.25, s: 0.92 },
      ],
      trees: [[-5.1, -0.1, 0.95], [-1.9, 0.9, 1.05], [1.8, 0.95, 0.85], [4.6, 0.1, 1.0]],
      lamps: [[-2.2, -0.75], [1.4, -0.75]],
    },
    C: {
      rx: 2.65, rz: 1.95,
      cottages: [
        { x: -0.95, z: -0.35, wall: 0x3b82f6, roof: 0x1e3a8a, rot: 0.45, s: 0.95 },
        { x: 0.85, z: 0.45, wall: 0xeab308, roof: 0x713f12, rot: -2.4, s: 0.85 },
      ],
      trees: [[-1.65, 0.65, 0.85], [1.35, -0.75, 0.8]],
      lamps: [[0.15, -0.2]],
    },
    E: {
      rx: 3.25, rz: 2.35,
      cottages: [
        { x: 0.95, z: -0.55, wall: 0xd95b43, roof: 0x7c2d12, rot: -0.8, s: 1.05 },
        { x: 1.15, z: 0.72, wall: 0x10b981, roof: 0x065f46, rot: -2.2, s: 0.92 },
      ],
      trees: [[2.15, 0.05, 1.05], [-0.25, -1.25, 0.85], [-0.15, 1.25, 0.82]],
      lamps: [[-0.6, 0.1]],
    },
  };

  const landHitMeshes = [];
  const windowMats = [];
  const lampMats = [];
  const landSnowMats = [];

  for (const node of NODES) {
    const cfg = landConfigs[node.id];
    const g = new THREE.Group();
    g.position.set(node.pos[0], 0, node.pos[2]);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 1.08, 0.44, 24),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88 }),
    );
    base.scale.set(cfg.rx, 1, cfg.rz);
    g.add(base);

    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
    landSnowMats.push(snowMat);
    const snow = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 1.01, 0.2, 24), snowMat);
    snow.scale.set(cfg.rx, 1, cfg.rz);
    snow.position.y = 0.28;
    snow.userData = { kind: 'land', nodeId: node.id };
    landHitMeshes.push(snow);
    g.add(snow);

    for (const c of cfg.cottages) {
      const house = createCottage(c.wall, c.roof, c.s);
      house.position.set(c.x, 0.36, c.z);
      house.rotation.y = c.rot;
      windowMats.push(house.userData.windowMat);
      g.add(house);
    }
    for (const [tx, tz, ts] of cfg.trees) {
      const tree = createPineTree(ts);
      tree.position.set(tx, 0.36, tz);
      g.add(tree);
    }
    for (const [lx, lz] of cfg.lamps) {
      const lamp = createLampPost();
      lamp.position.set(lx, 0.36, lz);
      lampMats.push(lamp.userData.bulbMat);
      g.add(lamp);
    }
    scene.add(g);
  }

  // 10 Interactive 3D Arch Bridges
  const bridgeObjects = {};
  const bridgeHitMeshes = [];

  for (const slot of BRIDGE_SLOTS) {
    const curve = createBridgeCurve(slot, 0);
    const group = new THREE.Group();

    const baseColor = slot.style === 'timber' ? 0xb47b47 : slot.style === 'aurora' ? 0x6366f1 : 0x94a3b8;
    const deckMat = new THREE.MeshStandardMaterial({
      color: baseColor,
      roughness: 0.65,
      metalness: 0.08,
      transparent: true,
      opacity: 1,
    });
    const deck = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.26, 8, false), deckMat);
    deck.scale.y = 0.45;
    deck.position.y = 0.22;
    group.add(deck);

    const trail = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 24, 0.09, 6, false),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92 }),
    );
    trail.position.y = 0.14;
    trail.visible = false;
    group.add(trail);

    const apex = curve.getPoint(0.5);
    const beacon = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.46, 20),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
    );
    beacon.position.set(apex.x, apex.y + 0.06, apex.z);
    beacon.rotation.x = -Math.PI / 2;
    beacon.visible = false;
    group.add(beacon);

    const numTex = makeNumberTexture(slot.num, '#122238', '#ffffff');
    const numSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: numTex, transparent: true, depthTest: false }));
    numSprite.position.set(apex.x, apex.y + 0.62, apex.z);
    numSprite.scale.set(0.62, 0.62, 1);
    numSprite.renderOrder = 6;
    group.add(numSprite);

    const hitMesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 16, 0.52, 6, false),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitMesh.userData = { kind: 'bridge', bridgeId: slot.id };
    group.add(hitMesh);
    bridgeHitMeshes.push(hitMesh);

    scene.add(group);
    bridgeObjects[slot.id] = {
      slot, curve, group, deck, deckMat, baseColor, trail, beacon, numSprite, hitMesh, visualState: 'idle',
    };
  }

  // Euler Graph X-Ray Overlay
  const xrayGroup = new THREE.Group();
  scene.add(xrayGroup);

  const vertexNodes = {};
  for (const node of NODES) {
    const vg = new THREE.Group();
    vg.position.set(node.pos[0], 2.15, node.pos[2]);

    const stemMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.55 });
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.75, 8), stemMat);
    stem.position.y = -0.9;
    vg.add(stem);

    const discMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.9 });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.12, 24), discMat);
    vg.add(disc);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.58, 0.72, 24),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.07;
    vg.add(ring);

    const badgeMat = new THREE.SpriteMaterial({ transparent: true, depthTest: false });
    const badge = new THREE.Sprite(badgeMat);
    badge.position.y = 0.85;
    badge.scale.set(2.9, 0.74, 1);
    badge.renderOrder = 10;
    vg.add(badge);

    xrayGroup.add(vg);
    vertexNodes[node.id] = { vg, stemMat, discMat, badge, badgeMat, lastKey: '' };
  }

  const xrayEdges = {};
  for (const slot of BRIDGE_SLOTS) {
    const edgeCurve = createBridgeCurve(slot, 1.75);
    const mat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78 });
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(edgeCurve, 24, 0.075, 6, false), mat);
    xrayGroup.add(mesh);
    xrayEdges[slot.id] = { mesh, mat };
  }

  // 3D Skater Character
  const skater = createSkater();
  const initPos = NODE_MAP.C.pos;
  skater.position.set(initPos[0], 0.38, initPos[2]);
  scene.add(skater);

  const glide = {
    active: false, curve: null, reverse: false, t: 0, duration: 0.55,
    endPos: new THREE.Vector3(initPos[0], 0.38, initPos[2]),
  };

  // Snow Particles
  const SNOW_COUNT = isSoftware ? 120 : 260;
  const snowPositions = new Float32Array(SNOW_COUNT * 3);
  for (let i = 0; i < SNOW_COUNT; i++) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 32;
    snowPositions[i * 3 + 1] = Math.random() * 14 + 0.5;
    snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 26;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowParticles = new THREE.Points(
    snowGeo,
    new THREE.PointsMaterial({ color: 0xffffff, size: 0.16, transparent: true, opacity: 0.8 }),
  );
  scene.add(snowParticles);

  const camLerp = {
    active: false,
    fromPos: new THREE.Vector3(), toPos: new THREE.Vector3(),
    fromTarget: new THREE.Vector3(), toTarget: new THREE.Vector3(),
    t: 0, duration: 0.65,
  };

  function getDesktopOffset() {
    return (container.clientWidth || window.innerWidth) > 960 ? 1.35 : 0;
  }

  let currentView = 'overview';
  let currentNodeId = 'C';

  function setView(viewName, immediate = false) {
    currentView = viewName;
    const dx = getDesktopOffset();
    let pos;
    let target;
    if (viewName === 'topdown') {
      pos = new THREE.Vector3(dx, 20.0, 2.2);
      target = new THREE.Vector3(dx, 0.3, 0.0);
    } else if (viewName === 'skater') {
      const p = NODE_MAP[currentNodeId]?.pos || [0, 0, 0];
      pos = new THREE.Vector3(p[0] + 1.5, 5.2, p[2] + 6.8);
      target = new THREE.Vector3(p[0] + dx * 0.4, 0.85, p[2]);
    } else if (viewName === 'island') {
      pos = new THREE.Vector3(-8.2, 4.9, 8.0);
      target = new THREE.Vector3(dx * 0.5, 0.9, -0.2);
    } else {
      pos = new THREE.Vector3(-1.4 + dx * 0.3, 12.0, 15.2);
      target = new THREE.Vector3(dx, 0.35, -0.2);
    }

    if (immediate) {
      camera.position.copy(pos);
      controls.target.copy(target);
      controls.update();
      camLerp.active = false;
      return;
    }
    camLerp.active = true;
    camLerp.t = 0;
    camLerp.fromPos.copy(camera.position);
    camLerp.toPos.copy(pos);
    camLerp.fromTarget.copy(controls.target);
    camLerp.toTarget.copy(target);
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let hoveredBridgeId = null;
  let pointerDownPos = null;

  function pickBridge(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const activeHits = bridgeHitMeshes.filter((m) => m.parent.visible);
    const hits = raycaster.intersectObjects(activeHits, false);
    if (hits.length > 0) return { kind: 'bridge', id: hits[0].object.userData.bridgeId };

    const landHits = raycaster.intersectObjects(landHitMeshes, false);
    if (landHits.length > 0) return { kind: 'land', id: landHits[0].object.userData.nodeId };
    return null;
  }

  renderer.domElement.addEventListener('pointerdown', (e) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
  });

  renderer.domElement.addEventListener('pointermove', (e) => {
    if (userDragging) return;
    const hit = pickBridge(e.clientX, e.clientY);
    const nextHover = hit && hit.kind === 'bridge' ? hit.id : null;
    if (nextHover !== hoveredBridgeId) {
      hoveredBridgeId = nextHover;
      refreshBridgeColors();
      const clickable =
        nextHover &&
        (bridgeObjects[nextHover].visualState === 'available' ||
          bridgeObjects[nextHover].visualState === 'ghost');
      renderer.domElement.style.cursor = clickable ? 'pointer' : 'grab';
    }
  });

  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!pointerDownPos) return;
    const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    pointerDownPos = null;
    if (dist > 7) return;
    const hit = pickBridge(e.clientX, e.clientY);
    if (!hit) return;
    if (hit.kind === 'bridge') callbacks.onBridgeClick?.(hit.id);
    else if (hit.kind === 'land') callbacks.onLandClick?.(hit.id);
  });

  function refreshBridgeColors() {
    for (const id of Object.keys(bridgeObjects)) {
      const obj = bridgeObjects[id];
      const isHover = hoveredBridgeId === id;
      const st = obj.visualState;
      if (st === 'crossed') {
        obj.deckMat.color.setHex(0x64748b);
        obj.deckMat.emissive.setHex(0x0c4a6e);
        obj.deckMat.emissiveIntensity = 0.25;
        obj.deckMat.opacity = 0.85;
        obj.trail.visible = true;
        obj.beacon.visible = false;
      } else if (st === 'available') {
        obj.deckMat.color.setHex(isHover ? 0xfde047 : 0xfbbf24);
        obj.deckMat.emissive.setHex(isHover ? 0xf59e0b : 0xd97706);
        obj.deckMat.emissiveIntensity = isHover ? 0.72 : 0.4;
        obj.deckMat.opacity = 1;
        obj.trail.visible = false;
        obj.beacon.visible = true;
      } else if (st === 'ghost') {
        obj.deckMat.color.setHex(isHover ? 0x38bdf8 : 0x94a3b8);
        obj.deckMat.emissive.setHex(isHover ? 0x0284c7 : 0x000000);
        obj.deckMat.emissiveIntensity = isHover ? 0.5 : 0;
        obj.deckMat.opacity = isHover ? 0.65 : 0.28;
        obj.trail.visible = false;
        obj.beacon.visible = false;
      } else {
        obj.deckMat.color.setHex(obj.baseColor);
        obj.deckMat.emissive.setHex(0x000000);
        obj.deckMat.emissiveIntensity = 0;
        obj.deckMat.opacity = 1;
        obj.trail.visible = false;
        obj.beacon.visible = false;
      }
    }
  }

  function syncState(state, status, lang = 'zh', animateBridgeId = null, prevNodeId = null) {
    currentNodeId = state.currentNode;
    const activeSet = new Set(state.activeBridges);
    const crossedSet = new Set(state.crossedBridges);
    const availSet = new Set(status.availableMoves.map((m) => m.bridgeId));
    const isEngineer = state.level === 'engineer';

    for (const slot of BRIDGE_SLOTS) {
      const obj = bridgeObjects[slot.id];
      const isActive = activeSet.has(slot.id);
      obj.group.visible = isActive || isEngineer;

      if (!isActive) obj.visualState = 'ghost';
      else if (crossedSet.has(slot.id)) obj.visualState = 'crossed';
      else if (availSet.has(slot.id)) obj.visualState = 'available';
      else obj.visualState = 'idle';

      const xe = xrayEdges[slot.id];
      xe.mesh.visible = isActive;
      if (crossedSet.has(slot.id)) {
        xe.mat.color.setHex(0x38bdf8);
        xe.mat.opacity = 0.95;
      } else if (availSet.has(slot.id)) {
        xe.mat.color.setHex(0xfbbf24);
        xe.mat.opacity = 0.95;
      } else {
        xe.mat.color.setHex(0xe2e8f0);
        xe.mat.opacity = 0.55;
      }
    }
    refreshBridgeColors();

    xrayGroup.visible = Boolean(state.graphXray);
    for (const node of NODES) {
      const deg = status.analysis.degrees[node.id];
      const isOdd = deg % 2 === 1;
      const vn = vertexNodes[node.id];
      const colorHex = deg === 0 ? 0x94a3b8 : isOdd ? 0xf97316 : 0x10b981;
      vn.discMat.color.setHex(colorHex);
      vn.stemMat.color.setHex(colorHex);

      const name = lang === 'en' ? node.en : node.zh;
      const parity = deg === 0 ? (lang === 'en' ? 'Iso' : '孤立') : isOdd ? (lang === 'en' ? 'Odd' : '奇') : (lang === 'en' ? 'Even' : '偶');
      const label = lang === 'en' ? (name + ' · D' + deg + ' (' + parity + ')') : (name + ' · 度 ' + deg + ' (' + parity + ')');
      const key = label + '|' + colorHex;
      if (vn.lastKey !== key) {
        vn.lastKey = key;
        if (vn.badgeMat.map) vn.badgeMat.map.dispose();
        const bg = deg === 0 ? '#475569' : isOdd ? '#ea580c' : '#059669';
        vn.badgeMat.map = makeBadgeTexture(label, bg, '#ffffff', '#ffffff', 360, 84);
        vn.badgeMat.needsUpdate = true;
      }
    }

    const targetNodePos = NODE_MAP[state.currentNode].pos;
    if (animateBridgeId && bridgeObjects[animateBridgeId] && prevNodeId) {
      const slot = BRIDGE_MAP[animateBridgeId];
      glide.active = true;
      glide.curve = bridgeObjects[animateBridgeId].curve;
      glide.reverse = slot.b === prevNodeId;
      glide.t = 0;
      glide.endPos.set(targetNodePos[0], 0.38, targetNodePos[2]);
    } else {
      glide.active = false;
      skater.position.set(targetNodePos[0], 0.38, targetNodePos[2]);
      skater.rotation.z = 0;
    }

    if (currentView === 'skater') setView('skater', false);
  }

  function setTheme(theme) {
    const dark = theme === 'dark';
    const sky = dark ? 0x071428 : 0xcde8fb;
    scene.background.setHex(sky);
    scene.fog.color.setHex(sky);
    auroraGroup.visible = dark;
    riverMat.color.setHex(dark ? 0x12355b : 0x7dd3fc);
    hemiLight.intensity = dark ? 0.65 : 1.15;
    sunLight.intensity = dark ? 0.72 : 1.45;
    sunLight.color.setHex(dark ? 0xa5f3fc : 0xfff6e5);
    for (const m of windowMats) m.emissiveIntensity = dark ? 1.55 : 0.45;
    for (const m of lampMats) m.emissiveIntensity = dark ? 1.8 : 0.7;
    for (const m of landSnowMats) m.color.setHex(dark ? 0xdbeafe : 0xf8fafc);
  }

  const ro = new ResizeObserver(() => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  ro.observe(container);

  let rafId = 0;
  let lastTime = performance.now();
  let lastRenderTime = 0;
  let elapsed = 0;
  const minFrameMs = isSoftware ? 40 : 0;

  function tick(now) {
    rafId = requestAnimationFrame(tick);
    if (document.hidden) {
      lastTime = now;
      return;
    }
    if (minFrameMs > 0 && now - lastRenderTime < minFrameMs) return;

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    lastRenderTime = now;
    elapsed += dt;

    if (camLerp.active) {
      camLerp.t = Math.min(1, camLerp.t + dt / camLerp.duration);
      const ease = 1 - Math.pow(1 - camLerp.t, 3);
      camera.position.lerpVectors(camLerp.fromPos, camLerp.toPos, ease);
      controls.target.lerpVectors(camLerp.fromTarget, camLerp.toTarget, ease);
      controls.update();
      if (camLerp.t >= 1) camLerp.active = false;
    } else if (userDragging) {
      controls.update();
    }

    if (glide.active && glide.curve) {
      glide.t = Math.min(1, glide.t + dt / glide.duration);
      const ease = glide.t < 0.5 ? 2 * glide.t * glide.t : 1 - Math.pow(-2 * glide.t + 2, 2) / 2;
      const u = glide.reverse ? 1 - ease : ease;
      const pt = glide.curve.getPoint(u);
      const tan = glide.curve.getTangent(u);
      skater.position.set(pt.x, pt.y + 0.14, pt.z);
      const dir = glide.reverse ? -1 : 1;
      skater.rotation.y = Math.atan2(tan.x * dir, tan.z * dir);
      skater.rotation.z = Math.sin(glide.t * Math.PI * 3) * 0.12;
      if (glide.t >= 1) {
        glide.active = false;
        skater.position.copy(glide.endPos);
        skater.rotation.z = 0;
      }
    } else {
      skater.position.y = 0.38 + Math.sin(elapsed * 2.4) * 0.03;
    }

    const pulse = 1 + Math.sin(elapsed * 4.2) * 0.14;
    for (const id of Object.keys(bridgeObjects)) {
      const b = bridgeObjects[id];
      if (b.beacon.visible) b.beacon.scale.setScalar(pulse);
    }

    const arr = snowGeo.attributes.position.array;
    for (let i = 0; i < SNOW_COUNT; i++) {
      arr[i * 3 + 1] -= dt * 0.95;
      arr[i * 3] += Math.sin(elapsed + i) * dt * 0.18;
      if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] = 14;
    }
    snowGeo.attributes.position.needsUpdate = true;

    renderer.render(scene, camera);
  }

  setView('overview', true);
  rafId = requestAnimationFrame(tick);

  return {
    syncState,
    setView,
    setTheme,
    dispose() {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
