import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { STRATA, getFaultNetOffset, isFaultAligned } from './model.mjs';

const BLOCK_WIDTH = 6.4;
const HALF_WIDTH = BLOCK_WIDTH / 2;
const BLOCK_DEPTH = 4.2;
const PIT_HALF_X = 1.52;
const PIT_FRONT_Z = 0.22;

const TOTAL_HEIGHT = STRATA.reduce((acc, s) => acc + s.height3d, 0);
const TOP_Y = TOTAL_HEIGHT / 2;

const LAYER_BOUNDS = (() => {
  const map = {};
  let cursor = TOP_Y;
  for (const s of STRATA) {
    const yTop = cursor;
    const yBottom = cursor - s.height3d;
    map[s.id] = { yTop, yBottom, yCenter: (yTop + yBottom) / 2, height: s.height3d };
    cursor = yBottom;
  }
  return map;
})();

const ASH_Y = LAYER_BOUNDS.loess.yBottom;

const CAMERA_PRESETS = {
  overview: { pos: new THREE.Vector3(6.8, 4.4, 8.6), target: new THREE.Vector3(0, -0.1, 0.2) },
  pit: { pos: new THREE.Vector3(0.4, 6.4, 6.2), target: new THREE.Vector3(0, 0.2, 0.7) },
  section: { pos: new THREE.Vector3(-0.3, 0.15, 9.6), target: new THREE.Vector3(0, -0.15, 0.4) },
  fault: { pos: new THREE.Vector3(1.1, 0.35, 9.4), target: new THREE.Vector3(0.15, -0.25, 0.3) },
};

function createRockTexture(baseHex, accentHex, seed = 1, style = 'strata') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  let s = seed * 9301 + 49297;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };

  // Horizontal sedimentary striations
  const bands = style === 'ash' ? 10 : 18;
  for (let i = 0; i < bands; i += 1) {
    const y = rand() * canvas.height;
    const h = 2 + rand() * (style === 'ash' ? 5 : 9);
    ctx.fillStyle = rand() > 0.45 ? accentHex : 'rgba(20,16,12,0.16)';
    ctx.globalAlpha = style === 'ash' ? 0.35 : 0.22 + rand() * 0.22;
    ctx.fillRect(0, y, canvas.width, h);
  }

  // Fine mineral grain / pebbles / bedding cracks
  const grains = style === 'ash' ? 280 : 420;
  for (let i = 0; i < grains; i += 1) {
    const x = rand() * canvas.width;
    const y = rand() * canvas.height;
    const r = 0.7 + rand() * (style === 'limestone' ? 2.6 : 1.9);
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,250,240,0.22)' : 'rgba(18,14,10,0.25)';
    ctx.globalAlpha = 0.25 + rand() * 0.35;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createGrassTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#5f9448';
  ctx.fillRect(0, 0, 256, 256);

  let s = 1337;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  for (let i = 0; i < 650; i += 1) {
    ctx.fillStyle = rand() > 0.5 ? '#75ad58' : '#4a7a36';
    ctx.globalAlpha = 0.32;
    ctx.fillRect(rand() * 256, rand() * 256, 3 + rand() * 6, 3 + rand() * 6);
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildArtifactMesh(stratumId) {
  const group = new THREE.Group();
  group.userData.stratumId = stratumId;

  const markClickable = (obj) => {
    obj.traverse((child) => {
      if (child.isMesh) child.userData.stratumId = stratumId;
    });
  };

  if (stratumId === 'topsoil') {
    // Colorful plastic toy robot block + shiny modern coin
    const blueMat = new THREE.MeshStandardMaterial({ color: '#3b82f6', roughness: 0.32, metalness: 0.05 });
    const redMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.3, metalness: 0.05 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.25, metalness: 0.45 });

    const body = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.34, 0.28, 3, 0.05), blueMat);
    body.position.set(-0.22, 0.02, 0);
    body.rotation.set(0.12, 0.35, -0.18);
    group.add(body);

    const head = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.22, 0.24, 3, 0.04), redMat);
    head.position.set(-0.26, 0.27, 0.02);
    head.rotation.set(0.08, 0.22, -0.12);
    group.add(head);

    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 24), yellowMat);
    coin.position.set(0.32, -0.06, 0.1);
    coin.rotation.set(Math.PI / 2 - 0.35, 0.2, 0.1);
    group.add(coin);
  } else if (stratumId === 'clay') {
    // Lathe-turned painted terracotta amphora jar + sherds
    const pts = [
      new THREE.Vector2(0.0, -0.26),
      new THREE.Vector2(0.14, -0.25),
      new THREE.Vector2(0.24, -0.08),
      new THREE.Vector2(0.23, 0.1),
      new THREE.Vector2(0.12, 0.22),
      new THREE.Vector2(0.16, 0.29),
      new THREE.Vector2(0.12, 0.3),
    ];
    const clayMat = new THREE.MeshStandardMaterial({ color: '#d07448', roughness: 0.68, metalness: 0.04 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: '#3b2419', roughness: 0.6 });

    const jar = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), clayMat);
    jar.position.set(-0.15, 0.02, 0.02);
    jar.rotation.set(0.18, 0.3, -0.45);
    group.add(jar);

    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.024, 10, 24), stripeMat);
    stripe.rotation.x = Math.PI / 2;
    stripe.position.set(0, 0.01, 0);
    jar.add(stripe);

    const sherd = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.14, 12, 1, true, 0, 1.3), clayMat);
    sherd.position.set(0.36, -0.1, 0.12);
    sherd.rotation.set(0.9, 0.4, 0.2);
    group.add(sherd);
  } else if (stratumId === 'loess') {
    // Sweeping curved ivory mammoth tusk
    const ivoryMat = new THREE.MeshStandardMaterial({ color: '#f3ebd4', roughness: 0.42, metalness: 0.04 });
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.78, -0.14, -0.1),
      new THREE.Vector3(-0.22, -0.16, 0.12),
      new THREE.Vector3(0.35, -0.02, 0.22),
      new THREE.Vector3(0.72, 0.28, 0.1),
    ]);
    const tuskGeo = new THREE.TubeGeometry(curve, 28, 0.11, 12, false);
    // Taper tip
    const pos = tuskGeo.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      const t = Math.floor(i / 13) / 28;
      const center = curve.getPointAt(Math.min(1, Math.max(0, t)));
      const scale = 1 - t * 0.78;
      pos.setXYZ(
        i,
        center.x + (pos.getX(i) - center.x) * scale,
        center.y + (pos.getY(i) - center.y) * scale,
        center.z + (pos.getZ(i) - center.z) * scale,
      );
    }
    tuskGeo.computeVertexNormals();
    const tusk = new THREE.Mesh(tuskGeo, ivoryMat);
    group.add(tusk);
  } else if (stratumId === 'sandstone') {
    // Articulated 3D dinosaur skeleton (skull + spine + curved ribs)
    const boneMat = new THREE.MeshStandardMaterial({ color: '#ede3cb', roughness: 0.52, metalness: 0.03 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#472a1d', roughness: 0.8 });

    // Skull
    const skull = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.26, 0.24, 3, 0.06), boneMat);
    skull.position.set(-0.68, 0.14, 0.06);
    skull.rotation.set(0.05, 0.15, 0.14);
    group.add(skull);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 12), darkMat);
    eye.position.set(-0.62, 0.18, 0.16);
    group.add(eye);

    const jaw = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.09, 0.18, 2, 0.03), boneMat);
    jaw.position.set(-0.66, -0.02, 0.06);
    jaw.rotation.z = -0.14;
    group.add(jaw);

    // Spine vertebrae + ribs
    for (let i = 0; i < 6; i += 1) {
      const vx = -0.34 + i * 0.22;
      const vy = 0.08 - Math.abs(i - 2.5) * 0.04;
      const vert = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.14, 10), boneMat);
      vert.rotation.z = Math.PI / 2;
      vert.position.set(vx, vy, 0.02);
      group.add(vert);

      if (i < 5) {
        const ribCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(vx, vy, 0.02),
          new THREE.Vector3(vx + 0.03, vy - 0.16, 0.16),
          new THREE.Vector3(vx + 0.05, vy - 0.34, 0.08),
        ]);
        const rib = new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 10, 0.028, 8, false), boneMat);
        group.add(rib);
      }
    }
  } else if (stratumId === 'limestone') {
    // Segmented trilobite + spiral ammonite shell
    const fossilMat = new THREE.MeshStandardMaterial({ color: '#c7d1d9', roughness: 0.48, metalness: 0.12 });
    const ammoniteMat = new THREE.MeshStandardMaterial({ color: '#d7c9a8', roughness: 0.42, metalness: 0.15 });

    // Trilobite
    const tri = new THREE.Group();
    tri.position.set(-0.34, -0.02, 0.08);
    tri.rotation.set(0.32, 0.18, -0.15);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), fossilMat);
    head.scale.set(1.15, 0.55, 0.85);
    head.position.set(0, 0.04, -0.16);
    tri.add(head);

    for (let i = 0; i < 6; i += 1) {
      const w = 0.42 - i * 0.045;
      const seg = new THREE.Mesh(new RoundedBoxGeometry(w, 0.09, 0.075, 2, 0.025), fossilMat);
      seg.position.set(0, 0.01, -0.04 + i * 0.078);
      tri.add(seg);
    }
    const ridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.38, 6, 10), fossilMat);
    ridge.rotation.x = Math.PI / 2;
    ridge.position.set(0, 0.06, 0.12);
    tri.add(ridge);
    group.add(tri);

    // Logarithmic spiral ammonite
    const spiralPts = [];
    for (let i = 0; i <= 36; i += 1) {
      const t = (i / 36) * Math.PI * 4.2;
      const r = 0.04 + 0.022 * t;
      spiralPts.push(new THREE.Vector3(Math.cos(t) * r, Math.sin(t) * r, 0));
    }
    const spiralCurve = new THREE.CatmullRomCurve3(spiralPts);
    const ammo = new THREE.Mesh(new THREE.TubeGeometry(spiralCurve, 44, 0.055, 10, false), ammoniteMat);
    ammo.position.set(0.45, 0.0, 0.12);
    ammo.rotation.set(0.25, -0.22, 0.2);
    group.add(ammo);
  }

  // Selection halo ring
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.66, 32),
    new THREE.MeshBasicMaterial({
      color: '#f59e0b',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, -0.22, 0.05);
  ring.name = 'selectionRing';
  group.add(ring);

  markClickable(group);
  return group;
}

export function createStrataScene(canvas, { onSelectStratum, onUserCamera } = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.copy(CAMERA_PRESETS.overview.pos);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 4.2;
  controls.maxDistance = 18;
  controls.maxPolarAngle = Math.PI * 0.56;
  controls.target.copy(CAMERA_PRESETS.overview.target);
  controls.update();

  // Lighting
  const hemi = new THREE.HemisphereLight('#fff8eb', '#5d534a', 1.15);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight('#fff5e4', 1.65);
  keyLight.position.set(8, 12, 9);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#9ec5ff', 0.65);
  rimLight.position.set(-9, 6, -7);
  scene.add(rimLight);

  // Subtle ground pedestal shadow disc (no shadowMap cost)
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(5.6, 6.0, 0.22, 48),
    new THREE.MeshStandardMaterial({ color: '#d8d2c6', roughness: 0.9, metalness: 0.02 }),
  );
  pedestal.position.set(0, -TOP_Y - 0.18, 0);
  scene.add(pedestal);

  // Root groups for left (footwall) and right (hanging wall) geological blocks
  const worldRoot = new THREE.Group();
  scene.add(worldRoot);

  const leftBlock = new THREE.Group();
  const rightBlock = new THREE.Group();
  worldRoot.add(leftBlock, rightBlock);

  // Textures
  const grassTex = createGrassTexture();
  const ashTex = createRockTexture('#efe4c9', '#d2c29d', 77, 'ash');
  const stratumMaterials = {};
  STRATA.forEach((s, idx) => {
    const tex = createRockTexture(s.colorHex, s.accentHex, idx + 3, s.id);
    stratumMaterials[s.id] = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.84,
      metalness: 0.04,
    });
  });

  const ashMaterial = new THREE.MeshStandardMaterial({
    map: ashTex,
    roughness: 0.72,
    metalness: 0.05,
    emissive: new THREE.Color('#f59e0b'),
    emissiveIntensity: 0.0,
  });

  // Build geological layers for left and right blocks
  // Each half has:
  // 1) Solid back portion (z: -2.1 to +0.22)
  // 2) Outer side wing (|x| from PIT_HALF_X to HALF_WIDTH, z: +0.22 to +2.1)
  // 3) Removable front pit plug (|x| from 0 to PIT_HALF_X, z: +0.22 to +2.1)
  const plugsByLayer = {};

  function buildHalfBlock(targetGroup, sign) {
    const sideCenterX = sign * (HALF_WIDTH / 2);
    const backDepth = PIT_FRONT_Z - (-BLOCK_DEPTH / 2);
    const backCenterZ = (-BLOCK_DEPTH / 2) + backDepth / 2;
    const frontDepth = (BLOCK_DEPTH / 2) - PIT_FRONT_Z;
    const frontCenterZ = PIT_FRONT_Z + frontDepth / 2;
    const wingWidth = HALF_WIDTH - PIT_HALF_X;
    const wingCenterX = sign * (PIT_HALF_X + wingWidth / 2);
    const plugWidth = PIT_HALF_X - 0.01;
    const plugCenterX = sign * (plugWidth / 2 + 0.005);

    for (const s of STRATA) {
      const b = LAYER_BOUNDS[s.id];
      const mat = stratumMaterials[s.id];

      // Solid back block
      const backMesh = new THREE.Mesh(
        new THREE.BoxGeometry(HALF_WIDTH - 0.01, b.height - 0.006, backDepth),
        mat,
      );
      backMesh.position.set(sideCenterX, b.yCenter, backCenterZ);
      backMesh.userData.stratumId = s.id;
      targetGroup.add(backMesh);

      // Outer front wing
      const wingMesh = new THREE.Mesh(
        new THREE.BoxGeometry(wingWidth - 0.01, b.height - 0.006, frontDepth),
        mat,
      );
      wingMesh.position.set(wingCenterX, b.yCenter, frontCenterZ);
      wingMesh.userData.stratumId = s.id;
      targetGroup.add(wingMesh);

      // Removable front pit plug
      const plugMesh = new THREE.Mesh(
        new THREE.BoxGeometry(plugWidth, b.height - 0.006, frontDepth),
        mat,
      );
      plugMesh.position.set(plugCenterX, b.yCenter, frontCenterZ);
      plugMesh.userData.stratumId = s.id;
      plugMesh.userData.baseY = b.yCenter;
      targetGroup.add(plugMesh);

      if (!plugsByLayer[s.id]) plugsByLayer[s.id] = [];
      plugsByLayer[s.id].push(plugMesh);
    }

    // Grass turf cap on top of back + wing (pit top has its own removable turf plug)
    const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.88 });
    const grassBack = new THREE.Mesh(
      new THREE.BoxGeometry(HALF_WIDTH - 0.01, 0.12, backDepth),
      grassMat,
    );
    grassBack.position.set(sideCenterX, TOP_Y + 0.06, backCenterZ);
    targetGroup.add(grassBack);

    const grassWing = new THREE.Mesh(
      new THREE.BoxGeometry(wingWidth - 0.01, 0.12, frontDepth),
      grassMat,
    );
    grassWing.position.set(wingCenterX, TOP_Y + 0.06, frontCenterZ);
    targetGroup.add(grassWing);

    const grassPlug = new THREE.Mesh(
      new THREE.BoxGeometry(plugWidth, 0.12, frontDepth),
      grassMat,
    );
    grassPlug.position.set(plugCenterX, TOP_Y + 0.06, frontCenterZ);
    grassPlug.userData.stratumId = 'topsoil';
    grassPlug.userData.baseY = TOP_Y + 0.06;
    targetGroup.add(grassPlug);
    plugsByLayer.topsoil.push(grassPlug);

    // Bright volcanic ash marker bed between loess and sandstone
    const ashBack = new THREE.Mesh(
      new THREE.BoxGeometry(HALF_WIDTH + 0.02, 0.15, BLOCK_DEPTH + 0.04),
      ashMaterial,
    );
    ashBack.position.set(sideCenterX, ASH_Y, 0);
    // Keep front pit opening clear by only showing full-width ash band on wings + back,
    // and a front strip on the plugs or when in fault mode
    ashBack.scale.set(1, 1, 0.56);
    ashBack.position.z = backCenterZ;
    targetGroup.add(ashBack);

    const ashWing = new THREE.Mesh(
      new THREE.BoxGeometry(wingWidth + 0.03, 0.15, frontDepth + 0.04),
      ashMaterial,
    );
    ashWing.position.set(wingCenterX, ASH_Y, frontCenterZ);
    targetGroup.add(ashWing);

    const ashPlug = new THREE.Mesh(
      new THREE.BoxGeometry(plugWidth, 0.15, frontDepth + 0.03),
      ashMaterial,
    );
    ashPlug.position.set(plugCenterX, ASH_Y, frontCenterZ);
    ashPlug.userData.baseY = ASH_Y;
    targetGroup.add(ashPlug);
    plugsByLayer.loess.push(ashPlug);
  }

  buildHalfBlock(leftBlock, -1);
  buildHalfBlock(rightBlock, 1);

  // Surface archaeological props
  const woodMat = new THREE.MeshStandardMaterial({ color: '#8f623c', roughness: 0.8 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#e6c57c', roughness: 0.7 });
  const postPositionsLeft = [
    [-1.78, TOP_Y + 0.34, 1.9],
    [-1.78, TOP_Y + 0.34, 0.1],
    [-2.85, TOP_Y + 0.34, -1.6],
  ];
  for (const [px, py, pz] of postPositionsLeft) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.58, 8), woodMat);
    post.position.set(px, py, pz);
    leftBlock.add(post);
  }
  const leftRope = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.82, 6), ropeMat);
  leftRope.rotation.x = Math.PI / 2;
  leftRope.position.set(-1.78, TOP_Y + 0.48, 1.0);
  leftBlock.add(leftRope);

  // Field crate on left wing
  const crate = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.46, 0.56, 2, 0.04), woodMat);
  crate.position.set(-2.45, TOP_Y + 0.34, 1.15);
  crate.rotation.y = 0.22;
  leftBlock.add(crate);

  // Right wing posts + small conifer tree
  for (const [px, py, pz] of [[1.78, TOP_Y + 0.34, 1.9], [1.78, TOP_Y + 0.34, 0.1]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.58, 8), woodMat);
    post.position.set(px, py, pz);
    rightBlock.add(post);
  }
  const rightRope = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.82, 6), ropeMat);
  rightRope.rotation.x = Math.PI / 2;
  rightRope.position.set(1.78, TOP_Y + 0.48, 1.0);
  rightBlock.add(rightRope);

  // Stylized pine tree on back-right corner
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.65, 8), woodMat);
  trunk.position.set(2.35, TOP_Y + 0.42, -1.25);
  rightBlock.add(trunk);
  const foliageMat = new THREE.MeshStandardMaterial({ color: '#3f7d44', roughness: 0.85 });
  const cone1 = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.95, 10), foliageMat);
  cone1.position.set(2.35, TOP_Y + 0.98, -1.25);
  rightBlock.add(cone1);
  const cone2 = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.78, 10), foliageMat);
  cone2.position.set(2.35, TOP_Y + 1.48, -1.25);
  rightBlock.add(cone2);

  // Artifacts & Fossils nestled in the excavated terraced pit
  const artifactGroup = new THREE.Group();
  worldRoot.add(artifactGroup);
  const artifacts = {};
  STRATA.forEach((s, idx) => {
    const mesh = buildArtifactMesh(s.id);
    const b = LAYER_BOUNDS[s.id];
    // Stepped slightly forward for deeper layers so every fossil is visible in pit/overview
    const stepZ = 0.78 + idx * 0.16;
    mesh.position.set(0, b.yCenter, stepZ);
    mesh.visible = false;
    artifactGroup.add(mesh);
    artifacts[s.id] = mesh;
  });

  // Translucent fault plane indicator (visible only in fault mode)
  const faultPlaneMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const faultPlane = new THREE.Mesh(new THREE.PlaneGeometry(BLOCK_DEPTH + 0.9, TOTAL_HEIGHT + 2.4), faultPlaneMat);
  faultPlane.rotation.y = Math.PI / 2;
  faultPlane.visible = false;
  worldRoot.add(faultPlane);

  // 3D Depth Ruler along front-left edge
  const rulerGroup = new THREE.Group();
  rulerGroup.position.set(-HALF_WIDTH - 0.34, 0, BLOCK_DEPTH / 2 - 0.1);
  worldRoot.add(rulerGroup);

  const rulerRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, TOTAL_HEIGHT + 0.3, 10),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.4, metalness: 0.3 }),
  );
  rulerGroup.add(rulerRod);

  const tickMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.4 });
  STRATA.forEach((s) => {
    const b = LAYER_BOUNDS[s.id];
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.06), tickMat);
    tick.position.set(0.1, b.yBottom, 0);
    rulerGroup.add(tick);
  });

  const depthPointer = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.28, 4),
    new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#f59e0b', emissiveIntensity: 0.35 }),
  );
  depthPointer.rotation.z = -Math.PI / 2;
  depthPointer.position.set(-0.2, TOP_Y, 0);
  rulerGroup.add(depthPointer);

  // Instanced rock dust particles (64 particles)
  const DUST_COUNT = 64;
  const dustGeo = new THREE.DodecahedronGeometry(0.08, 0);
  const dustMat = new THREE.MeshStandardMaterial({
    color: '#d4b483',
    roughness: 0.9,
    transparent: true,
    opacity: 0.85,
  });
  const dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, DUST_COUNT);
  dustMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  dustMesh.visible = false;
  worldRoot.add(dustMesh);

  const dustParticles = Array.from({ length: DUST_COUNT }, () => ({
    active: false,
    life: 0,
    maxLife: 1,
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    scale: 1,
  }));
  const dummy = new THREE.Object3D();

  function spawnDustBurst(stratumId) {
    const b = LAYER_BOUNDS[stratumId];
    const s = STRATA.find((item) => item.id === stratumId);
    if (!b || !s) return;
    dustMat.color.set(s.accentHex);
    dustMesh.visible = true;
    for (let i = 0; i < DUST_COUNT; i += 1) {
      const p = dustParticles[i];
      p.active = true;
      p.life = 0;
      p.maxLife = 0.55 + Math.random() * 0.45;
      p.pos.set(
        (Math.random() - 0.5) * 2.4,
        b.yCenter + (Math.random() - 0.5) * 0.3,
        1.1 + (Math.random() - 0.5) * 0.9,
      );
      p.vel.set(
        (Math.random() - 0.5) * 2.2,
        1.4 + Math.random() * 2.2,
        0.5 + Math.random() * 1.4,
      );
      p.scale = 0.5 + Math.random() * 1.1;
    }
    requestRender();
  }

  // Scene state & smooth animation targets
  let currentState = null;
  let lastDugDepth = 0;
  let rightOffsetY = 0;
  let targetRightOffsetY = 0;
  let splitGap = 0;
  let targetSplitGap = 0;
  let pointerTargetY = TOP_Y;
  let alignedFlash = 0;
  let theme = 'light';

  // Camera transition state
  let camTransition = null;
  let controlsActive = false;
  let controlsSettleFrames = 0;
  let updatingControls = false;

  // Render scheduling (demand-driven + active animations; never spins idle)
  let rafId = null;
  let throttleTimer = null;
  let lastTime = performance.now();
  let isSlowRenderer = false;

  function safeControlsUpdate() {
    updatingControls = true;
    controls.update();
    updatingControls = false;
  }

  function applyTheme(nextTheme) {
    theme = nextTheme === 'dark' ? 'dark' : 'light';
    if (theme === 'dark') {
      scene.background = new THREE.Color('#0f172a');
      hemi.intensity = 0.85;
      keyLight.intensity = 1.45;
      pedestal.material.color.set('#1e293b');
    } else {
      scene.background = new THREE.Color('#edf4f7');
      hemi.intensity = 1.18;
      keyLight.intensity = 1.65;
      pedestal.material.color.set('#d8d2c6');
    }
    requestRender();
  }

  function setCameraView(viewId, instant = false) {
    const preset = CAMERA_PRESETS[viewId] || CAMERA_PRESETS.overview;
    if (instant) {
      camera.position.copy(preset.pos);
      controls.target.copy(preset.target);
      safeControlsUpdate();
      camTransition = null;
      requestRender();
      return;
    }
    camTransition = {
      fromPos: camera.position.clone(),
      toPos: preset.pos.clone(),
      fromTarget: controls.target.clone(),
      toTarget: preset.target.clone(),
      elapsed: 0,
      duration: isSlowRenderer ? 0.16 : 0.45,
    };
    requestRender();
  }

  function syncState(state) {
    const prevDug = lastDugDepth;
    currentState = state;
    lastDugDepth = state.dugDepth;

    const isFault = state.mode === 'fault';
    targetSplitGap = isFault ? 0.16 : 0;
    targetRightOffsetY = isFault ? getFaultNetOffset(state) * 0.72 : 0;
    faultPlane.visible = isFault;

    // Update depth pointer
    if (state.dugDepth <= 0) {
      pointerTargetY = TOP_Y;
    } else {
      const s = STRATA[Math.min(state.dugDepth - 1, STRATA.length - 1)];
      pointerTargetY = LAYER_BOUNDS[s.id].yBottom;
    }

    // Plugs & artifacts visibility
    STRATA.forEach((s, idx) => {
      const dug = idx < state.dugDepth;
      const showPlug = isFault || !dug;
      for (const plug of plugsByLayer[s.id]) {
        plug.visible = showPlug;
      }
      const art = artifacts[s.id];
      art.visible = !isFault && dug;

      const ring = art.getObjectByName('selectionRing');
      if (ring) {
        const selected = state.selectedStratumId === s.id;
        ring.material.opacity = selected ? 0.92 : 0;
      }
    });

    // Spawn dust burst when digging deeper
    if (!isFault && state.dugDepth > prevDug && state.dugDepth > 0) {
      const newlyDug = STRATA[state.dugDepth - 1];
      if (newlyDug) spawnDustBurst(newlyDug.id);
    }

    // Alignment flash when fault aligns
    if (isFault && isFaultAligned(state)) {
      alignedFlash = 1.0;
    } else {
      alignedFlash = 0;
    }

    requestRender();
  }

  // Raycasting for clicking 3D strata or fossils
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let pointerDownPos = null;

  canvas.addEventListener('pointerdown', (e) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
  });

  canvas.addEventListener('pointerup', (e) => {
    if (!pointerDownPos) return;
    const dx = e.clientX - pointerDownPos.x;
    const dy = e.clientY - pointerDownPos.y;
    pointerDownPos = null;
    if (Math.hypot(dx, dy) > 6) return; // was a camera orbit drag

    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const targets = [];
    artifactGroup.traverse((c) => {
      if (c.isMesh && c.visible && c.userData.stratumId) targets.push(c);
    });
    leftBlock.traverse((c) => {
      if (c.isMesh && c.visible && c.userData.stratumId) targets.push(c);
    });
    rightBlock.traverse((c) => {
      if (c.isMesh && c.visible && c.userData.stratumId) targets.push(c);
    });

    const hits = raycaster.intersectObjects(targets, false);
    if (hits.length > 0 && hits[0].object.userData.stratumId) {
      if (typeof onSelectStratum === 'function') {
        onSelectStratum(hits[0].object.userData.stratumId);
      }
    }
  });

  controls.addEventListener('start', () => {
    controlsActive = true;
    camTransition = null;
    if (typeof onUserCamera === 'function') onUserCamera();
    requestRender();
  });

  controls.addEventListener('change', () => {
    if (updatingControls) return;
    controlsSettleFrames = isSlowRenderer ? 3 : 10;
    requestRender();
  });

  controls.addEventListener('end', () => {
    controlsActive = false;
    controlsSettleFrames = isSlowRenderer ? 3 : 12;
    requestRender();
  });

  function requestRender(delayMs = 0) {
    if (document.hidden || rafId !== null || throttleTimer !== null) return;
    if (delayMs > 0) {
      throttleTimer = setTimeout(() => {
        throttleTimer = null;
        if (!document.hidden && rafId === null) {
          rafId = requestAnimationFrame(tick);
        }
      }, delayMs);
      return;
    }
    rafId = requestAnimationFrame(tick);
  }

  function tick(now) {
    rafId = null;
    if (document.hidden) return;

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    const renderStart = performance.now();

    let needsMore = false;

    // Smooth camera preset transition
    if (camTransition) {
      camTransition.elapsed += dt;
      const t = Math.min(1, camTransition.elapsed / camTransition.duration);
      const ease = 1 - (1 - t) ** 3;
      camera.position.lerpVectors(camTransition.fromPos, camTransition.toPos, ease);
      controls.target.lerpVectors(camTransition.fromTarget, camTransition.toTarget, ease);
      safeControlsUpdate();
      if (t < 1) needsMore = true;
      else camTransition = null;
    } else if (controlsActive || controlsSettleFrames > 0) {
      safeControlsUpdate();
      if (!controlsActive) controlsSettleFrames -= 1;
      if (controlsActive || controlsSettleFrames > 0) needsMore = true;
    }

    // Smooth fault split & offset interpolation
    const gapDiff = targetSplitGap - splitGap;
    if (Math.abs(gapDiff) > 0.002) {
      splitGap += gapDiff * Math.min(1, dt * 10);
      leftBlock.position.x = -splitGap;
      rightBlock.position.x = splitGap;
      needsMore = true;
    } else if (splitGap !== targetSplitGap) {
      splitGap = targetSplitGap;
      leftBlock.position.x = -splitGap;
      rightBlock.position.x = splitGap;
    }

    const offDiff = targetRightOffsetY - rightOffsetY;
    if (Math.abs(offDiff) > 0.002) {
      rightOffsetY += offDiff * Math.min(1, dt * 11);
      rightBlock.position.y = rightOffsetY;
      needsMore = true;
    } else if (rightOffsetY !== targetRightOffsetY) {
      rightOffsetY = targetRightOffsetY;
      rightBlock.position.y = rightOffsetY;
    }

    // Smooth depth ruler pointer
    const ptrDiff = pointerTargetY - depthPointer.position.y;
    if (Math.abs(ptrDiff) > 0.003) {
      depthPointer.position.y += ptrDiff * Math.min(1, dt * 10);
      needsMore = true;
    }

    // Alignment emissive glow on volcanic ash marker bed
    if (alignedFlash > 0.01) {
      alignedFlash = Math.max(0, alignedFlash - dt * 0.65);
      ashMaterial.emissiveIntensity = 0.25 + Math.sin(alignedFlash * Math.PI) * 0.65;
      needsMore = true;
    } else if (currentState && currentState.mode === 'fault' && isFaultAligned(currentState)) {
      ashMaterial.emissiveIntensity = 0.28;
    } else {
      ashMaterial.emissiveIntensity = 0;
    }

    // Update dust particles
    let anyDust = false;
    if (dustMesh.visible) {
      for (let i = 0; i < DUST_COUNT; i += 1) {
        const p = dustParticles[i];
        if (!p.active) {
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          dustMesh.setMatrixAt(i, dummy.matrix);
          continue;
        }
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          dustMesh.setMatrixAt(i, dummy.matrix);
          continue;
        }
        anyDust = true;
        p.vel.y -= 4.8 * dt;
        p.pos.addScaledVector(p.vel, dt);
        const fade = 1 - p.life / p.maxLife;
        dummy.position.copy(p.pos);
        dummy.rotation.set(p.life * 4, p.life * 3, 0);
        dummy.scale.setScalar(p.scale * fade);
        dummy.updateMatrix();
        dustMesh.setMatrixAt(i, dummy.matrix);
      }
      dustMesh.instanceMatrix.needsUpdate = true;
      if (!anyDust) dustMesh.visible = false;
      else needsMore = true;
    }

    renderer.render(scene, camera);

    const frameMs = performance.now() - renderStart;
    if (frameMs > 35 && !isSlowRenderer) {
      isSlowRenderer = true;
      renderer.setPixelRatio(1);
    }

    if (needsMore) {
      requestRender(isSlowRenderer ? Math.min(120, Math.max(40, frameMs)) : 0);
    }
  }

  function handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    requestRender();
  }

  function handleVisibility() {
    if (!document.hidden) {
      lastTime = performance.now();
      requestRender();
    }
  }

  window.addEventListener('resize', handleResize);
  document.addEventListener('visibilitychange', handleVisibility);

  applyTheme(document.documentElement.dataset.theme || 'light');

  return {
    syncState,
    setCameraView,
    applyTheme,
    requestRender,
    dispose() {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (throttleTimer !== null) clearTimeout(throttleTimer);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      controls.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
