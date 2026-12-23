/* ============================================================
   eco-island · Three.js 全屏 3D 生态孤岛场景
   本地 vendor Three.js，零外部 CDN，针对 SwiftShader 软渲染优化：
   - dpr <= 2, 关闭实时阴影贴图与双通道 transmission
   - InstancedMesh 驱动 220 牧草、64 蹦跳白兔、16 巡游红狐、28 蘑菇与 20 遗体堆
   - 动态海面波纹、淡水池塘、松柏与阔叶树、漂浮白云、雨丝与繁荣光尘
   ============================================================ */

import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

export const VIEW_PRESETS = {
  overview: { pos: [13.2, 9.4, 14.2], target: [0.0, 1.05, 0.0] },
  meadow:   { pos: [4.6, 3.1, 5.9],   target: [-0.7, 1.35, 0.2] },
  bay:      { pos: [-11.8, 10.6, 9.6], target: [0.9, 0.9, 0.5] },
  section:  { pos: [0.2, 4.3, 15.6],  target: [0.0, 1.25, 0.0] },
};

const ISLAND_RADIUS = 8.4;
const POND_CENTER = { x: 2.35, z: 1.45, r: 1.65 };

/**
 * 确定性伪随机生成器，确保岛屿地形与植物分布稳定美观。
 */
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 岛屿高度函数：所有树木、岩石、草丛、动物都严格贴合此高度。
 */
export function islandHeight(x, z) {
  const r = Math.hypot(x, z);
  const angle = Math.atan2(z, x);
  // 轻微海岸线凹凸，使孤岛轮廓自然有机
  const coastWarp = 1 + 0.07 * Math.sin(angle * 3 + 0.4) + 0.045 * Math.cos(angle * 5 - 0.9);
  const normR = r / (ISLAND_RADIUS * coastWarp);
  if (normR >= 1.18) return -1.2;

  // 平缓沙滩过渡 + 起伏草丘
  const baseDome = Math.max(0, 1 - normR * normR);
  let h = Math.pow(baseDome, 1.15) * 2.15 - 0.28;

  // 两座柔和小丘
  const hill1 = 0.85 * Math.exp(-((x + 2.2) ** 2 + (z + 1.5) ** 2) / 9.5);
  const hill2 = 0.62 * Math.exp(-((x - 1.6) ** 2 + (z + 2.5) ** 2) / 7.2);
  h += hill1 + hill2;

  // 淡水小池塘凹坑
  const pd = Math.hypot(x - POND_CENTER.x, z - POND_CENTER.z);
  if (pd < POND_CENTER.r * 1.45) {
    const t = Math.max(0, 1 - pd / (POND_CENTER.r * 1.45));
    h -= t * t * 0.95;
  }

  return h;
}

function isInPond(x, z, pad = 0.25) {
  return Math.hypot(x - POND_CENTER.x, z - POND_CENTER.z) < POND_CENTER.r + pad;
}

export function createEcoIslandScene(canvas, { onUserInteract } = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9bd7f5);
  scene.fog = new THREE.FogExp2(0x9bd7f5, 0.014);

  // 轻量化环境反射
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 160);
  camera.position.set(...VIEW_PRESETS.overview.pos);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 5.2;
  controls.maxDistance = 30;
  controls.maxPolarAngle = Math.PI * 0.47;
  controls.minPolarAngle = 0.18;
  controls.target.set(...VIEW_PRESETS.overview.target);
  controls.update();

  let camAnim = null;
  controls.addEventListener('start', () => {
    camAnim = null;
    if (onUserInteract) onUserInteract();
  });

  // ---- 光源 ----
  const hemiLight = new THREE.HemisphereLight(0xeef9ff, 0x3b6b3a, 1.05);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff6dc, 1.65);
  sunLight.position.set(16, 20, 11);
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x7fd4ff, 0.45);
  rimLight.position.set(-14, 8, -12);
  scene.add(rimLight);

  // ---- 太阳球体与柔和光晕 ----
  const sunGroup = new THREE.Group();
  const sunCoreMat = new THREE.MeshBasicMaterial({ color: 0xffe484 });
  const sunCore = new THREE.Mesh(new THREE.SphereGeometry(1.5, 20, 16), sunCoreMat);
  const sunHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffd166,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const sunHalo = new THREE.Mesh(new THREE.SphereGeometry(2.55, 20, 16), sunHaloMat);
  sunGroup.add(sunCore, sunHalo);
  sunGroup.position.set(22, 18, -16);
  scene.add(sunGroup);

  // ---- 漂浮白云 ----
  const cloudGroup = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
    transparent: true,
    opacity: 0.92,
  });
  const clouds = [];
  const rand = mulberry32(20261224);
  for (let i = 0; i < 6; i += 1) {
    const cg = new THREE.Group();
    const puffs = 3 + Math.floor(rand() * 3);
    for (let p = 0; p < puffs; p += 1) {
      const r = 0.75 + rand() * 0.65;
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), cloudMat);
      puff.position.set((p - puffs / 2) * 0.85, (rand() - 0.5) * 0.35, (rand() - 0.5) * 0.6);
      puff.scale.set(1.25, 0.72, 0.95);
      cg.add(puff);
    }
    const angle = (i / 6) * Math.PI * 2 + rand() * 0.5;
    const dist = 20 + rand() * 10;
    cg.position.set(Math.cos(angle) * dist, 13.5 + rand() * 3.0, Math.sin(angle) * dist);
    cloudGroup.add(cg);
    clouds.push({ mesh: cg, angle, dist, speed: 0.025 + rand() * 0.02, baseY: cg.position.y });
  }
  scene.add(cloudGroup);

  // ---- 碧蓝波纹海面 ----
  const oceanGeo = new THREE.PlaneGeometry(110, 110, 32, 32);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanBaseY = new Float32Array(oceanGeo.attributes.position.count);
  for (let i = 0; i < oceanBaseY.length; i += 1) {
    oceanBaseY[i] = oceanGeo.attributes.position.getY(i);
  }
  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x1ea7cf,
    roughness: 0.28,
    metalness: 0.12,
    flatShading: true,
    transparent: true,
    opacity: 0.92,
  });
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.position.y = -0.18;
  scene.add(ocean);

  // 深海底板，增强海水层次感
  const seaBed = new THREE.Mesh(
    new THREE.CircleGeometry(56, 32),
    new THREE.MeshBasicMaterial({ color: 0x0d5478 }),
  );
  seaBed.rotation.x = -Math.PI / 2;
  seaBed.position.y = -1.35;
  scene.add(seaBed);

  // 海岸白浪环
  const foamGeo = new THREE.RingGeometry(ISLAND_RADIUS * 0.95, ISLAND_RADIUS * 1.07, 48);
  foamGeo.rotateX(-Math.PI / 2);
  const foamMat = new THREE.MeshBasicMaterial({
    color: 0xe8fbff,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const foamRing = new THREE.Mesh(foamGeo, foamMat);
  foamRing.position.y = -0.12;
  scene.add(foamRing);

  // ---- 雕刻 3D 生态孤岛地形 ----
  const terrainGeo = new THREE.PlaneGeometry(ISLAND_RADIUS * 2.35, ISLAND_RADIUS * 2.35, 56, 56);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  const baseColors = new Float32Array(posAttr.count * 3);
  const colorAttr = new THREE.BufferAttribute(new Float32Array(posAttr.count * 3), 3);
  const lushGrassColor = new THREE.Color(0x4cb950);
  const hillGrassColor = new THREE.Color(0x3a9d44);
  const sandColor = new THREE.Color(0xf2dca4);
  const drySoilColor = new THREE.Color(0xc9a35b);
  const wetMudColor = new THREE.Color(0x6d583e);
  const tmpColor = new THREE.Color();

  const terrainVertexMeta = new Uint8Array(posAttr.count); // 0=sand, 1=grass, 2=pondBed
  for (let i = 0; i < posAttr.count; i += 1) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const h = islandHeight(x, z);
    posAttr.setY(i, h);

    const pd = Math.hypot(x - POND_CENTER.x, z - POND_CENTER.z);
    if (pd < POND_CENTER.r * 1.15 && h < 0.72) {
      terrainVertexMeta[i] = 2;
      tmpColor.copy(wetMudColor);
    } else if (h < 0.36) {
      terrainVertexMeta[i] = 0;
      tmpColor.copy(sandColor);
    } else {
      terrainVertexMeta[i] = 1;
      tmpColor.copy(lushGrassColor).lerp(hillGrassColor, Math.min(1, (h - 0.36) / 2.2));
    }
    baseColors[i * 3] = tmpColor.r;
    baseColors[i * 3 + 1] = tmpColor.g;
    baseColors[i * 3 + 2] = tmpColor.b;
    colorAttr.setXYZ(i, tmpColor.r, tmpColor.g, tmpColor.b);
  }
  terrainGeo.setAttribute('color', colorAttr);
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.02,
    flatShading: true,
  });
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  scene.add(terrain);

  // ---- 淡水小池塘 ----
  const pondMat = new THREE.MeshStandardMaterial({
    color: 0x3ecae8,
    roughness: 0.16,
    metalness: 0.18,
    transparent: true,
    opacity: 0.85,
  });
  const pond = new THREE.Mesh(new THREE.CircleGeometry(POND_CENTER.r * 0.96, 24), pondMat);
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(POND_CENTER.x, 0.56, POND_CENTER.z);
  scene.add(pond);

  // ---- 树木与岩石（静态微风摇曳装饰） ----
  const foliageGroup = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7b5233, roughness: 0.9 });
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x267a44, roughness: 0.82, flatShading: true });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x45a849, roughness: 0.8, flatShading: true });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x8a959e, roughness: 0.92, flatShading: true });

  const treeSpots = [
    { x: -3.2, z: -2.0, type: 'pine', s: 1.15 },
    { x: -2.0, z: -3.1, type: 'pine', s: 0.95 },
    { x: -4.1, z: -0.6, type: 'broad', s: 1.05 },
    { x: 1.8, z: -3.3, type: 'pine', s: 1.1 },
    { x: 3.2, z: -2.2, type: 'broad', s: 0.92 },
    { x: -2.8, z: 2.8, type: 'broad', s: 1.0 },
    { x: 4.3, z: 0.4, type: 'pine', s: 0.85 },
    { x: 0.2, z: -4.2, type: 'broad', s: 0.9 },
  ];
  const trees = [];
  for (const t of treeSpots) {
    const g = new THREE.Group();
    const y = islandHeight(t.x, t.z);
    if (t.type === 'pine') {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.85, 6), trunkMat);
      trunk.position.y = 0.4;
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.82, 1.25, 7), pineMat);
      c1.position.y = 1.2;
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.05, 7), pineMat);
      c2.position.y = 1.85;
      const c3 = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.75, 7), pineMat);
      c3.position.y = 2.38;
      g.add(trunk, c1, c2, c3);
    } else {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.95, 6), trunkMat);
      trunk.position.y = 0.45;
      const crown1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), leafMat);
      crown1.position.set(0, 1.38, 0);
      const crown2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.52, 1), leafMat);
      crown2.position.set(0.38, 1.18, 0.22);
      g.add(trunk, crown1, crown2);
    }
    g.position.set(t.x, y - 0.08, t.z);
    g.scale.setScalar(t.s);
    foliageGroup.add(g);
    trees.push({ mesh: g, phase: rand() * Math.PI * 2 });
  }

  const rockSpots = [
    [-1.4, -2.1, 0.55], [3.6, 2.3, 0.45], [-4.8, 1.8, 0.52],
    [1.1, 3.6, 0.42], [4.5, -1.5, 0.48], [-0.4, 0.9, 0.36],
  ];
  for (const [rx, rz, rs] of rockSpots) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 0), rockMat);
    rock.position.set(rx, islandHeight(rx, rz) + rs * 0.25, rz);
    rock.scale.set(1.25, 0.72, 1.0);
    rock.rotation.set(rand(), rand() * 3, rand());
    foliageGroup.add(rock);
  }
  scene.add(foliageGroup);

  // ---- 1. 生产者：220 株 InstancedMesh 牧草丛 ----
  const MAX_GRASS = 220;
  const grassGeo = new THREE.ConeGeometry(0.16, 0.56, 5);
  grassGeo.translate(0, 0.28, 0);
  const grassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.78,
    flatShading: true,
  });
  const grassMesh = new THREE.InstancedMesh(grassGeo, grassMat, MAX_GRASS);
  grassMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const grassSlots = [];
  for (let i = 0; i < MAX_GRASS; i += 1) {
    let gx = 0;
    let gz = 0;
    let gy = 0;
    for (let tries = 0; tries < 25; tries += 1) {
      const a = rand() * Math.PI * 2;
      const dist = Math.sqrt(rand()) * (ISLAND_RADIUS * 0.78);
      gx = Math.cos(a) * dist;
      gz = Math.sin(a) * dist;
      gy = islandHeight(gx, gz);
      if (gy > 0.44 && !isInPond(gx, gz, 0.35)) break;
    }
    grassSlots.push({
      x: gx,
      y: gy - 0.04,
      z: gz,
      rotY: rand() * Math.PI * 2,
      baseScale: 0.72 + rand() * 0.65,
      phase: rand() * Math.PI * 2,
      threshold: i / MAX_GRASS,
    });
  }
  scene.add(grassMesh);

  // ---- 2. 初级消费者：64 只 InstancedMesh 蹦跳小白兔（4 组部件共享矩阵更新） ----
  const MAX_RABBITS = 64;
  const rabbitWhiteMat = new THREE.MeshStandardMaterial({ color: 0xfbfaf6, roughness: 0.72 });
  const rabbitEarMat = new THREE.MeshStandardMaterial({ color: 0xf6c5cf, roughness: 0.75 });
  const rBodyMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 10, 8), rabbitWhiteMat, MAX_RABBITS);
  const rHeadMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.145, 10, 8), rabbitWhiteMat, MAX_RABBITS);
  const rEarLMesh = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.036, 0.14, 4, 6), rabbitEarMat, MAX_RABBITS);
  const rEarRMesh = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.036, 0.14, 4, 6), rabbitEarMat, MAX_RABBITS);
  for (const m of [rBodyMesh, rHeadMesh, rEarLMesh, rEarRMesh]) {
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(m);
  }

  const rabbits = [];
  for (let i = 0; i < MAX_RABBITS; i += 1) {
    const a = rand() * Math.PI * 2;
    const dist = 0.6 + rand() * (ISLAND_RADIUS * 0.62);
    rabbits.push({
      x: Math.cos(a) * dist,
      z: Math.sin(a) * dist,
      dir: rand() * Math.PI * 2,
      speed: 0.85 + rand() * 0.55,
      hopPhase: rand() * Math.PI * 2,
      turnTimer: 0.8 + rand() * 2.4,
      scale: 0.88 + rand() * 0.28,
    });
  }

  // ---- 3. 次级消费者：16 只 InstancedMesh 巡游红狐（4 组部件） ----
  const MAX_FOXES = 16;
  const foxFurMat = new THREE.MeshStandardMaterial({ color: 0xe66525, roughness: 0.75 });
  const foxTailMat = new THREE.MeshStandardMaterial({ color: 0xfff3e0, roughness: 0.8 });
  const fBodyMesh = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.19, 0.36, 4, 8), foxFurMat, MAX_FOXES);
  const fHeadMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.17, 0.36, 6), foxFurMat, MAX_FOXES);
  const fEarMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.075, 0.17, 5), foxFurMat, MAX_FOXES);
  const fTailMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.12, 0.44, 6), foxTailMat, MAX_FOXES);
  for (const m of [fBodyMesh, fHeadMesh, fEarMesh, fTailMesh]) {
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(m);
  }

  const foxes = [];
  for (let i = 0; i < MAX_FOXES; i += 1) {
    const a = rand() * Math.PI * 2;
    const dist = 1.2 + rand() * (ISLAND_RADIUS * 0.55);
    foxes.push({
      x: Math.cos(a) * dist,
      z: Math.sin(a) * dist,
      dir: rand() * Math.PI * 2,
      speed: 1.35 + rand() * 0.45,
      stride: rand() * Math.PI * 2,
      turnTimer: 1.0 + rand() * 2.2,
      scale: 0.92 + rand() * 0.22,
    });
  }

  // ---- 4. 分解者：28 朵蘑菇 + 20 处遗体残骸堆 ----
  const MAX_MUSHROOMS = 28;
  const stemMat = new THREE.MeshStandardMaterial({ color: 0xf7eedc, roughness: 0.85 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xd94b3d, roughness: 0.72, flatShading: true });
  const mStemMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.055, 0.075, 0.22, 6), stemMat, MAX_MUSHROOMS);
  const mCapMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.19, 0.14, 7), capMat, MAX_MUSHROOMS);
  scene.add(mStemMesh, mCapMesh);

  const mushroomSlots = [];
  for (let i = 0; i < MAX_MUSHROOMS; i += 1) {
    const host = treeSpots[i % treeSpots.length];
    const a = rand() * Math.PI * 2;
    const d = 0.65 + rand() * 1.35;
    const mx = host.x + Math.cos(a) * d;
    const mz = host.z + Math.sin(a) * d;
    mushroomSlots.push({
      x: mx,
      y: islandHeight(mx, mz) - 0.02,
      z: mz,
      scale: 0.8 + rand() * 0.55,
      threshold: i / MAX_MUSHROOMS,
    });
  }

  const MAX_CARCASSES = 20;
  const carcassMat = new THREE.MeshStandardMaterial({ color: 0x5c4738, roughness: 0.95, flatShading: true });
  const carcassMesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.18, 0), carcassMat, MAX_CARCASSES);
  scene.add(carcassMesh);
  const carcassSlots = [];
  for (let i = 0; i < MAX_CARCASSES; i += 1) {
    const a = rand() * Math.PI * 2;
    const d = 1.0 + rand() * (ISLAND_RADIUS * 0.6);
    const cx = Math.cos(a) * d;
    const cz = Math.sin(a) * d;
    carcassSlots.push({
      x: cx,
      y: islandHeight(cx, cz) + 0.05,
      z: cz,
      threshold: i / MAX_CARCASSES,
    });
  }

  // ---- 5. 氛围粒子：雨丝 + 生态繁荣光尘 ----
  const RAIN_COUNT = 180;
  const rainGeo = new THREE.BufferGeometry();
  const rainPos = new Float32Array(RAIN_COUNT * 6);
  const rainSeeds = [];
  for (let i = 0; i < RAIN_COUNT; i += 1) {
    const rx = (rand() - 0.5) * 19;
    const ry = rand() * 12;
    const rz = (rand() - 0.5) * 19;
    rainSeeds.push({ x: rx, y: ry, z: rz, speed: 9 + rand() * 4 });
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: 0xc8ebff,
    transparent: true,
    opacity: 0.0,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  scene.add(rainLines);

  const POLLEN_COUNT = 48;
  const pollenGeo = new THREE.BufferGeometry();
  const pollenPos = new Float32Array(POLLEN_COUNT * 3);
  const pollenSeeds = [];
  for (let i = 0; i < POLLEN_COUNT; i += 1) {
    const a = rand() * Math.PI * 2;
    const d = rand() * 6.4;
    pollenSeeds.push({
      x: Math.cos(a) * d,
      y: 0.8 + rand() * 3.2,
      z: Math.sin(a) * d,
      phase: rand() * Math.PI * 2,
    });
  }
  pollenGeo.setAttribute('position', new THREE.BufferAttribute(pollenPos, 3));
  const pollenMat = new THREE.PointsMaterial({
    color: 0xffe985,
    size: 0.16,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const pollenPoints = new THREE.Points(pollenGeo, pollenMat);
  scene.add(pollenPoints);

  // ---- 状态同步变量 ----
  let simState = {
    grass: 185,
    rabbit: 30,
    fox: 5,
    decomposer: 12,
    carcasses: 6,
    nutrients: 92,
    sunlight: 1.0,
    rainfall: 1.0,
    healthScore: 86,
  };
  let darkTheme = false;
  let lastTerrainDryness = -1;

  const dummy = new THREE.Object3D();
  const cFresh = new THREE.Color(0x45c44f);
  const cDry = new THREE.Color(0xd2a84a);
  const cInst = new THREE.Color();
  const skyTarget = new THREE.Color(0x9bd7f5);

  function updateTerrainDryness(dryness) {
    if (Math.abs(dryness - lastTerrainDryness) < 0.025) return;
    lastTerrainDryness = dryness;
    const arr = terrainGeo.attributes.color;
    for (let i = 0; i < arr.count; i += 1) {
      if (terrainVertexMeta[i] === 1) {
        tmpColor.setRGB(baseColors[i * 3], baseColors[i * 3 + 1], baseColors[i * 3 + 2]);
        tmpColor.lerp(drySoilColor, dryness * 0.78);
        arr.setXYZ(i, tmpColor.r, tmpColor.g, tmpColor.b);
      }
    }
    arr.needsUpdate = true;
  }

  function setEcosystemState(nextState, healthScore = 80) {
    simState = { ...nextState, healthScore };
  }

  function setTheme(theme) {
    darkTheme = theme === 'dark';
  }

  function setView(viewName, immediate = false) {
    const preset = VIEW_PRESETS[viewName] || VIEW_PRESETS.overview;
    if (immediate) {
      camAnim = null;
      camera.position.set(...preset.pos);
      controls.target.set(...preset.target);
      controls.update();
      return;
    }
    camAnim = {
      t: 0,
      dur: 0.72,
      fromPos: camera.position.clone(),
      toPos: new THREE.Vector3(...preset.pos),
      fromTarget: controls.target.clone(),
      toTarget: new THREE.Vector3(...preset.target),
    };
  }

  // ---- 主渲染循环（真实 deltaTime + SwiftShader 慢帧自适应 + hidden 暂停） ----
  let rafId = 0;
  let lastTime = performance.now();
  let elapsed = 0;
  let slowFrameSkip = 0;
  let disposed = false;

  function stepActors(dt) {
    // 草地干旱与茂密程度
    const grassRatio = Math.min(1, Math.max(0, simState.grass / 260));
    const droughtFactor = Math.min(1, Math.max(0, (0.75 - simState.rainfall) / 0.55));
    const bareFactor = Math.min(1, Math.max(0, 1 - grassRatio * 1.15));
    const dryness = Math.min(1, Math.max(droughtFactor * 0.9, bareFactor * 0.75));
    updateTerrainDryness(dryness);

    // 牧草 InstancedMesh
    const activeGrass = Math.round(grassRatio * MAX_GRASS);
    cInst.copy(cFresh).lerp(cDry, dryness * 0.85);
    for (let i = 0; i < MAX_GRASS; i += 1) {
      const slot = grassSlots[i];
      if (i < activeGrass) {
        const sway = Math.sin(elapsed * 2.1 + slot.phase) * 0.08;
        const sc = slot.baseScale * (0.55 + grassRatio * 0.65);
        dummy.position.set(slot.x, slot.y, slot.z);
        dummy.rotation.set(sway, slot.rotY, sway * 0.6);
        dummy.scale.set(sc, sc * (0.65 + grassRatio * 0.55), sc);
      } else {
        dummy.position.set(0, -10, 0);
        dummy.scale.set(0.0001, 0.0001, 0.0001);
      }
      dummy.updateMatrix();
      grassMesh.setMatrixAt(i, dummy.matrix);
      grassMesh.setColorAt(i, cInst);
    }
    grassMesh.instanceMatrix.needsUpdate = true;
    if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;

    // 蘑菇（分解者）与遗体堆
    const activeMushrooms = Math.round(Math.min(1, simState.decomposer / 20) * MAX_MUSHROOMS);
    for (let i = 0; i < MAX_MUSHROOMS; i += 1) {
      const ms = mushroomSlots[i];
      if (i < activeMushrooms) {
        dummy.position.set(ms.x, ms.y + 0.11 * ms.scale, ms.z);
        dummy.rotation.set(0, i * 0.7, 0);
        dummy.scale.setScalar(ms.scale);
        dummy.updateMatrix();
        mStemMesh.setMatrixAt(i, dummy.matrix);
        dummy.position.set(ms.x, ms.y + 0.24 * ms.scale, ms.z);
        dummy.updateMatrix();
        mCapMesh.setMatrixAt(i, dummy.matrix);
      } else {
        dummy.position.set(0, -10, 0);
        dummy.scale.setScalar(0.0001);
        dummy.updateMatrix();
        mStemMesh.setMatrixAt(i, dummy.matrix);
        mCapMesh.setMatrixAt(i, dummy.matrix);
      }
    }
    mStemMesh.instanceMatrix.needsUpdate = true;
    mCapMesh.instanceMatrix.needsUpdate = true;

    const activeCarcasses = Math.round(Math.min(1, Math.max(0, (simState.carcasses - 12) / 70)) * MAX_CARCASSES);
    for (let i = 0; i < MAX_CARCASSES; i += 1) {
      const cs = carcassSlots[i];
      if (i < activeCarcasses) {
        dummy.position.set(cs.x, cs.y, cs.z);
        dummy.rotation.set(0.2, i, 0.1);
        dummy.scale.set(1.2, 0.55, 1.0);
      } else {
        dummy.position.set(0, -10, 0);
        dummy.scale.setScalar(0.0001);
      }
      dummy.updateMatrix();
      carcassMesh.setMatrixAt(i, dummy.matrix);
    }
    carcassMesh.instanceMatrix.needsUpdate = true;

    // 蹦跳白兔
    const activeRabbits = Math.min(MAX_RABBITS, Math.round(simState.rabbit * 0.7));
    for (let i = 0; i < MAX_RABBITS; i += 1) {
      const rb = rabbits[i];
      if (i < activeRabbits) {
        rb.turnTimer -= dt;
        if (rb.turnTimer <= 0) {
          rb.dir += (Math.sin(elapsed * 1.7 + i * 2.3) * 1.2);
          rb.turnTimer = 1.1 + ((i * 17) % 10) * 0.18;
        }
        const nx = rb.x + Math.cos(rb.dir) * rb.speed * dt;
        const nz = rb.z + Math.sin(rb.dir) * rb.speed * dt;
        const nr = Math.hypot(nx, nz);
        if (nr > ISLAND_RADIUS * 0.74 || isInPond(nx, nz, 0.35)) {
          rb.dir = Math.atan2(-rb.z, -rb.x) + (Math.sin(i) * 0.6);
        } else {
          rb.x = nx;
          rb.z = nz;
        }
        rb.hopPhase += dt * 7.2;
        const hopY = Math.abs(Math.sin(rb.hopPhase)) * 0.24;
        const groundY = islandHeight(rb.x, rb.z);
        const yaw = -rb.dir + Math.PI / 2;
        const s = rb.scale;
        const fx = Math.cos(rb.dir);
        const fz = Math.sin(rb.dir);

        // Body
        dummy.position.set(rb.x, groundY + 0.2 * s + hopY, rb.z);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(s * 0.9, s * 0.85, s * 1.15);
        dummy.updateMatrix();
        rBodyMesh.setMatrixAt(i, dummy.matrix);

        // Head
        dummy.position.set(rb.x + fx * 0.2 * s, groundY + 0.33 * s + hopY, rb.z + fz * 0.2 * s);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        rHeadMesh.setMatrixAt(i, dummy.matrix);

        // Ears
        const rx = -fz * 0.065 * s;
        const rz = fx * 0.065 * s;
        dummy.position.set(rb.x + fx * 0.18 * s + rx, groundY + 0.51 * s + hopY, rb.z + fz * 0.18 * s + rz);
        dummy.rotation.set(0.15, yaw, 0.16);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        rEarLMesh.setMatrixAt(i, dummy.matrix);

        dummy.position.set(rb.x + fx * 0.18 * s - rx, groundY + 0.51 * s + hopY, rb.z + fz * 0.18 * s - rz);
        dummy.rotation.set(0.15, yaw, -0.16);
        dummy.updateMatrix();
        rEarRMesh.setMatrixAt(i, dummy.matrix);
      } else {
        dummy.position.set(0, -10, 0);
        dummy.scale.setScalar(0.0001);
        dummy.updateMatrix();
        rBodyMesh.setMatrixAt(i, dummy.matrix);
        rHeadMesh.setMatrixAt(i, dummy.matrix);
        rEarLMesh.setMatrixAt(i, dummy.matrix);
        rEarRMesh.setMatrixAt(i, dummy.matrix);
      }
    }
    rBodyMesh.instanceMatrix.needsUpdate = true;
    rHeadMesh.instanceMatrix.needsUpdate = true;
    rEarLMesh.instanceMatrix.needsUpdate = true;
    rEarRMesh.instanceMatrix.needsUpdate = true;

    // 巡游红狐
    const activeFoxes = Math.min(MAX_FOXES, Math.round(simState.fox));
    for (let i = 0; i < MAX_FOXES; i += 1) {
      const fxObj = foxes[i];
      if (i < activeFoxes) {
        fxObj.turnTimer -= dt;
        if (fxObj.turnTimer <= 0) {
          if (activeRabbits > 0) {
            const targetRabbit = rabbits[i % activeRabbits];
            fxObj.dir = Math.atan2(targetRabbit.z - fxObj.z, targetRabbit.x - fxObj.x);
          } else {
            fxObj.dir += Math.cos(elapsed + i * 1.9) * 1.1;
          }
          fxObj.turnTimer = 1.2 + ((i * 13) % 7) * 0.22;
        }
        const nx = fxObj.x + Math.cos(fxObj.dir) * fxObj.speed * dt;
        const nz = fxObj.z + Math.sin(fxObj.dir) * fxObj.speed * dt;
        const nr = Math.hypot(nx, nz);
        if (nr > ISLAND_RADIUS * 0.72 || isInPond(nx, nz, 0.45)) {
          fxObj.dir = Math.atan2(-fxObj.z, -fxObj.x);
        } else {
          fxObj.x = nx;
          fxObj.z = nz;
        }
        fxObj.stride += dt * 6.5;
        const bob = Math.abs(Math.sin(fxObj.stride)) * 0.1;
        const gy = islandHeight(fxObj.x, fxObj.z);
        const yaw = -fxObj.dir + Math.PI / 2;
        const s = fxObj.scale;
        const dx = Math.cos(fxObj.dir);
        const dz = Math.sin(fxObj.dir);

        // Body (horizontal capsule)
        dummy.position.set(fxObj.x, gy + 0.28 * s + bob, fxObj.z);
        dummy.rotation.set(Math.PI / 2, 0, -yaw);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        fBodyMesh.setMatrixAt(i, dummy.matrix);

        // Snout / Head
        dummy.position.set(fxObj.x + dx * 0.36 * s, gy + 0.37 * s + bob, fxObj.z + dz * 0.36 * s);
        dummy.rotation.set(Math.PI / 2, 0, -yaw);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        fHeadMesh.setMatrixAt(i, dummy.matrix);

        // Ears
        dummy.position.set(fxObj.x + dx * 0.26 * s, gy + 0.52 * s + bob, fxObj.z + dz * 0.26 * s);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(s * 1.4, s, s);
        dummy.updateMatrix();
        fEarMesh.setMatrixAt(i, dummy.matrix);

        // Bushy Tail
        dummy.position.set(fxObj.x - dx * 0.38 * s, gy + 0.32 * s + bob, fxObj.z - dz * 0.38 * s);
        dummy.rotation.set(-Math.PI / 2.6, 0, -yaw);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        fTailMesh.setMatrixAt(i, dummy.matrix);
      } else {
        dummy.position.set(0, -10, 0);
        dummy.scale.setScalar(0.0001);
        dummy.updateMatrix();
        fBodyMesh.setMatrixAt(i, dummy.matrix);
        fHeadMesh.setMatrixAt(i, dummy.matrix);
        fEarMesh.setMatrixAt(i, dummy.matrix);
        fTailMesh.setMatrixAt(i, dummy.matrix);
      }
    }
    fBodyMesh.instanceMatrix.needsUpdate = true;
    fHeadMesh.instanceMatrix.needsUpdate = true;
    fEarMesh.instanceMatrix.needsUpdate = true;
    fTailMesh.instanceMatrix.needsUpdate = true;

    // 树木轻晃与白云漂移
    for (const tr of trees) {
      tr.mesh.rotation.z = Math.sin(elapsed * 1.3 + tr.phase) * 0.03;
    }
    for (const cl of clouds) {
      cl.angle += cl.speed * dt;
      cl.mesh.position.set(
        Math.cos(cl.angle) * cl.dist,
        cl.baseY + Math.sin(elapsed * 0.7 + cl.angle) * 0.22,
        Math.sin(cl.angle) * cl.dist,
      );
    }

    // 海洋柔和波纹
    const oPos = oceanGeo.attributes.position;
    for (let i = 0; i < oPos.count; i += 1) {
      const ox = oPos.getX(i);
      const oz = oPos.getZ(i);
      const wave = Math.sin(ox * 0.22 + elapsed * 1.4) * 0.11 + Math.cos(oz * 0.26 - elapsed * 1.1) * 0.09;
      oPos.setY(i, oceanBaseY[i] + wave);
    }
    oPos.needsUpdate = true;
    foamRing.scale.setScalar(1 + Math.sin(elapsed * 1.8) * 0.015);

    // 气候色调与天空/光照平滑过渡
    if (darkTheme) {
      skyTarget.setHex(simState.rainfall < 0.45 ? 0x262135 : 0x10223d);
      sunLight.intensity = 0.85 + simState.sunlight * 0.25;
      sunCoreMat.color.setHex(0xffd27d);
    } else if (simState.rainfall < 0.45) {
      skyTarget.setHex(0xf3cf8d); // 干旱暖黄热浪
      sunLight.intensity = 1.95;
      sunCoreMat.color.setHex(0xffae3d);
    } else if (simState.rainfall > 1.15) {
      skyTarget.setHex(0x7ca7c7); // 丰沛雨季蓝灰
      sunLight.intensity = 1.2;
      sunCoreMat.color.setHex(0xffe9a3);
    } else {
      skyTarget.setHex(0x9bd7f5); // 晴朗碧海蓝天
      sunLight.intensity = 1.35 + simState.sunlight * 0.35;
      sunCoreMat.color.setHex(0xffe484);
    }
    scene.background.lerp(skyTarget, Math.min(1, dt * 3));
    scene.fog.color.copy(scene.background);
    sunGroup.scale.setScalar(0.8 + simState.sunlight * 0.28);

    // 雨丝粒子
    const rainStrength = simState.rainfall > 1.05 ? Math.min(0.65, (simState.rainfall - 1.05) * 1.35) : 0;
    rainMat.opacity = rainStrength;
    if (rainStrength > 0.01) {
      const rAttr = rainGeo.attributes.position;
      for (let i = 0; i < RAIN_COUNT; i += 1) {
        const rs = rainSeeds[i];
        rs.y -= rs.speed * dt;
        if (rs.y < 0.1) rs.y = 11.5;
        const idx = i * 6;
        rainPos[idx] = rs.x;
        rainPos[idx + 1] = rs.y;
        rainPos[idx + 2] = rs.z;
        rainPos[idx + 3] = rs.x - 0.12;
        rainPos[idx + 4] = rs.y - 0.55;
        rainPos[idx + 5] = rs.z;
      }
      rAttr.needsUpdate = true;
    }

    // 繁荣光尘粒子
    const pollenStrength = simState.healthScore >= 70 ? 0.65 : 0;
    pollenMat.opacity += (pollenStrength - pollenMat.opacity) * Math.min(1, dt * 3);
    if (pollenMat.opacity > 0.02) {
      const pAttr = pollenGeo.attributes.position;
      for (let i = 0; i < POLLEN_COUNT; i += 1) {
        const ps = pollenSeeds[i];
        const idx = i * 3;
        pollenPos[idx] = ps.x + Math.sin(elapsed * 0.9 + ps.phase) * 0.35;
        pollenPos[idx + 1] = ps.y + Math.sin(elapsed * 1.4 + ps.phase) * 0.28;
        pollenPos[idx + 2] = ps.z + Math.cos(elapsed * 0.8 + ps.phase) * 0.35;
      }
      pAttr.needsUpdate = true;
    }
  }

  function animate(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    if (document.hidden) {
      lastTime = now;
      return;
    }

    const frameMs = now - lastTime;
    lastTime = now;
    const dt = Math.min(0.08, Math.max(0.001, frameMs / 1000));
    elapsed += dt;

    // 相机平滑过渡
    if (camAnim) {
      camAnim.t = Math.min(1, camAnim.t + dt / camAnim.dur);
      const ease = 1 - Math.pow(1 - camAnim.t, 3);
      camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, ease);
      controls.target.lerpVectors(camAnim.fromTarget, camAnim.toTarget, ease);
      if (camAnim.t >= 1) camAnim = null;
    }

    controls.update();
    stepActors(dt);

    // SwiftShader 软渲染自适应降频
    if (frameMs > 85) {
      slowFrameSkip = (slowFrameSkip + 1) % 2;
      if (slowFrameSkip === 1) return;
    }

    renderer.render(scene, camera);
  }

  function onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function onVisibility() {
    if (!document.hidden) {
      lastTime = performance.now();
    }
  }

  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onVisibility);
  rafId = requestAnimationFrame(animate);

  return {
    setEcosystemState,
    setTheme,
    setView,
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      controls.dispose();
      renderer.dispose();
    },
  };
}
