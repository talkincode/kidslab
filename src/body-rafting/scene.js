// Full-screen Three.js 3D Translucent Human Digestive System & Food Raft Laboratory
import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { FOODS, clamp01 } from './model.mjs';

function detectSoftwareWebGL(renderer) {
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const info = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return /SwiftShader|llvmpipe|Software|Mesa|Microsoft Basic/i.test(String(info || ''));
  } catch {
    return false;
  }
}

export function createDigestiveScene(container, hooks = {}) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  const isSoftware = detectSoftwareWebGL(renderer);
  renderer.setPixelRatio(isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(container.clientWidth || 1280, container.clientHeight || 800);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = false;

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#eef6f4');
  scene.fog = new THREE.Fog('#eef6f4', 15, 34);

  if (!isSoftware) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch {
      // Fallback safely without PMREM
    }
  }

  const camera = new THREE.PerspectiveCamera(
    40,
    (container.clientWidth || 1280) / (container.clientHeight || 800),
    0.1,
    80,
  );
  // Slightly shifted target right so the 3D body sits nicely centered-left of the right control panel
  camera.position.set(0.95, 0.35, 11.4);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 2.8;
  controls.maxDistance = 18;
  controls.maxPolarAngle = Math.PI * 0.86;
  controls.minPolarAngle = Math.PI * 0.14;
  controls.target.set(0.65, -0.05, 0);
  controls.update();

  controls.addEventListener('start', () => {
    cameraTween = null;
    if (typeof hooks.onUserInteract === 'function') hooks.onUserInteract();
  });

  // Lighting
  const hemiLight = new THREE.HemisphereLight('#fffaf2', '#9cc8c5', 1.15);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#fff8ed', 1.35);
  keyLight.position.set(6, 9, 8);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight('#b4e7e2', 0.65);
  fillLight.position.set(-7, 3, 5);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight('#ffd5b8', 0.55);
  rimLight.position.set(0, 4, -8);
  scene.add(rimLight);

  // Root anatomical model group
  const modelRoot = new THREE.Group();
  scene.add(modelRoot);

  // ---------- 1. Museum Glass Pedestal ----------
  const pedestalGroup = new THREE.Group();
  pedestalGroup.position.set(0, -4.15, 0);
  modelRoot.add(pedestalGroup);

  const baseMat = new THREE.MeshStandardMaterial({
    color: '#d8eae7',
    roughness: 0.35,
    metalness: 0.15,
  });
  const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.8, 0.28, 40), baseMat);
  pedestalGroup.add(baseDisc);

  const ringMat = new THREE.MeshStandardMaterial({
    color: '#0d9488',
    emissive: '#0d9488',
    emissiveIntensity: 0.35,
    roughness: 0.3,
    metalness: 0.4,
  });
  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.045, 12, 48), ringMat);
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = 0.14;
  pedestalGroup.add(baseRing);

  // ---------- 2. Translucent Human Upper Torso & Head Shell ----------
  const torsoGroup = new THREE.Group();
  modelRoot.add(torsoGroup);

  const torsoMat = new THREE.MeshPhysicalMaterial({
    color: '#cbe8e4',
    emissive: '#2dd4bf',
    emissiveIntensity: 0.05,
    roughness: 0.22,
    metalness: 0.05,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Sculpted upper-body silhouette via LatheGeometry (scaled in Z for natural torso depth)
  const torsoProfile = [
    new THREE.Vector2(0.01, -3.95),
    new THREE.Vector2(1.45, -3.9),
    new THREE.Vector2(1.72, -3.2),
    new THREE.Vector2(1.62, -2.0),
    new THREE.Vector2(1.58, -0.7),
    new THREE.Vector2(1.88, 0.65),
    new THREE.Vector2(2.15, 1.85),
    new THREE.Vector2(2.05, 2.35),
    new THREE.Vector2(1.05, 2.55),
    new THREE.Vector2(0.62, 2.75),
    new THREE.Vector2(0.62, 3.15),
    new THREE.Vector2(0.95, 3.45),
    new THREE.Vector2(1.04, 3.95),
    new THREE.Vector2(0.86, 4.48),
    new THREE.Vector2(0.01, 4.7),
  ];
  const torsoMesh = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, isSoftware ? 24 : 36), torsoMat);
  torsoMesh.scale.set(1.0, 1.0, 0.66);
  torsoGroup.add(torsoMesh);

  // Subtle translucent anatomical contour rings (ribcage / waist glow lines)
  const ribMat = new THREE.MeshBasicMaterial({
    color: '#5eead4',
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  for (const [ry, rx, rz] of [
    [2.1, 1.92, 1.16],
    [1.35, 1.78, 1.08],
    [-2.85, 1.56, 0.98],
  ]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.014, 8, 40), ribMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    ring.scale.set(rx, rz, 1);
    torsoGroup.add(ring);
  }

  // ---------- 3. Digestive Organs & Continuous 3D Raft Path ----------
  const organsGroup = new THREE.Group();
  modelRoot.add(organsGroup);

  const organMats = {
    mouth: new THREE.MeshStandardMaterial({
      color: '#ff9685',
      roughness: 0.36,
      metalness: 0.05,
      emissive: '#ff6b57',
      emissiveIntensity: 0.08,
    }),
    esophagus: new THREE.MeshStandardMaterial({
      color: '#f59c87',
      roughness: 0.38,
      metalness: 0.04,
      transparent: true,
      opacity: 0.88,
      emissive: '#e06c53',
      emissiveIntensity: 0.06,
    }),
    stomach: new THREE.MeshStandardMaterial({
      color: '#f08260',
      roughness: 0.34,
      metalness: 0.05,
      transparent: true,
      opacity: 0.8,
      emissive: '#dc5d3a',
      emissiveIntensity: 0.08,
    }),
    liver: new THREE.MeshStandardMaterial({
      color: '#a84b3c',
      roughness: 0.38,
      metalness: 0.06,
      emissive: '#7f2f24',
      emissiveIntensity: 0.08,
    }),
    gallbladder: new THREE.MeshStandardMaterial({
      color: '#10b981',
      roughness: 0.28,
      metalness: 0.08,
      emissive: '#059669',
      emissiveIntensity: 0.22,
    }),
    pancreas: new THREE.MeshStandardMaterial({
      color: '#eab308',
      roughness: 0.42,
      metalness: 0.06,
      emissive: '#ca8a04',
      emissiveIntensity: 0.16,
    }),
    smallIntestine: new THREE.MeshStandardMaterial({
      color: '#e89b6d',
      roughness: 0.36,
      metalness: 0.04,
      transparent: true,
      opacity: 0.9,
      emissive: '#d97742',
      emissiveIntensity: 0.08,
    }),
    largeIntestine: new THREE.MeshStandardMaterial({
      color: '#4ea398',
      roughness: 0.4,
      metalness: 0.05,
      transparent: true,
      opacity: 0.86,
      emissive: '#0f766e',
      emissiveIntensity: 0.08,
    }),
  };

  // --- 3A. Mouth & Salivary Glands ---
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, 3.55, 0.38);
  organsGroup.add(mouthGroup);

  const mouthCavity = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 20, 16),
    organMats.mouth,
  );
  mouthCavity.scale.set(1.25, 0.72, 0.85);
  mouthGroup.add(mouthCavity);

  // Cute stylized teeth arch
  const toothMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2 });
  for (let i = -2; i <= 2; i += 1) {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.075, 0.06), toothMat);
    tooth.position.set(i * 0.1, 0.08, 0.34 - Math.abs(i) * 0.03);
    mouthGroup.add(tooth);
  }

  // Salivary glands (left & right glowing sky-blue pods)
  const salivaMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0ea5e9',
    emissiveIntensity: 0.35,
    roughness: 0.25,
  });
  const salivaGlands = [];
  for (const sx of [-0.55, 0.55]) {
    const gland = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), salivaMat);
    gland.scale.set(0.9, 1.25, 0.8);
    gland.position.set(sx, -0.02, -0.05);
    mouthGroup.add(gland);
    salivaGlands.push(gland);
  }

  // --- 3B. Esophagus + Peristalsis Wave Rings ---
  const esophCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 3.45, 0.12),
    new THREE.Vector3(0.02, 2.75, 0.02),
    new THREE.Vector3(0.05, 2.05, 0.0),
    new THREE.Vector3(0.18, 1.48, 0.06),
  ]);
  const esophMesh = new THREE.Mesh(
    new THREE.TubeGeometry(esophCurve, 24, 0.15, 14, false),
    organMats.esophagus,
  );
  organsGroup.add(esophMesh);

  const peristalsisRings = [];
  const ringBandMat = new THREE.MeshStandardMaterial({
    color: '#ffb4a2',
    emissive: '#fb7185',
    emissiveIntensity: 0.2,
    roughness: 0.3,
  });
  for (let i = 0; i < 6; i += 1) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.032, 10, 20), ringBandMat);
    band.rotation.x = Math.PI / 2;
    organsGroup.add(band);
    peristalsisRings.push({ mesh: band, phase: i / 6 });
  }

  // --- 3C. J-Shaped Elastic Stomach + Acid Pool + Bubbles ---
  const stomachGroup = new THREE.Group();
  organsGroup.add(stomachGroup);

  const stomachCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.18, 1.48, 0.06),
    new THREE.Vector3(0.68, 1.32, 0.14),
    new THREE.Vector3(0.95, 0.85, 0.18),
    new THREE.Vector3(0.62, 0.38, 0.15),
    new THREE.Vector3(0.08, 0.42, 0.08),
  ]);
  // Sculpted J-sac body using tapered spheres along curve for organic plumpness
  const stomachTube = new THREE.Mesh(
    new THREE.TubeGeometry(stomachCurve, 28, 0.34, 16, false),
    organMats.stomach,
  );
  stomachGroup.add(stomachTube);

  const stomachBulb = new THREE.Mesh(new THREE.SphereGeometry(0.47, 22, 18), organMats.stomach);
  stomachBulb.scale.set(1.18, 0.98, 0.85);
  stomachBulb.position.set(0.68, 0.86, 0.14);
  stomachGroup.add(stomachBulb);

  // Bubbling acidic gastric pool inside stomach
  const acidMat = new THREE.MeshStandardMaterial({
    color: '#84cc16',
    emissive: '#65a30d',
    emissiveIntensity: 0.42,
    transparent: true,
    opacity: 0.68,
    roughness: 0.2,
  });
  const acidPool = new THREE.Mesh(new THREE.SphereGeometry(0.35, 18, 14), acidMat);
  acidPool.scale.set(1.12, 0.65, 0.72);
  acidPool.position.set(0.66, 0.66, 0.16);
  stomachGroup.add(acidPool);

  const acidBubbles = [];
  const bubbleGeo = new THREE.SphereGeometry(0.042, 10, 8);
  const bubbleMat = new THREE.MeshStandardMaterial({
    color: '#bef264',
    emissive: '#a3e635',
    emissiveIntensity: 0.55,
    roughness: 0.15,
  });
  for (let i = 0; i < 10; i += 1) {
    const bMesh = new THREE.Mesh(bubbleGeo, bubbleMat);
    const seed = i * 1.37;
    stomachGroup.add(bMesh);
    acidBubbles.push({ mesh: bMesh, seed });
  }

  // --- 3D. Liver, Gallbladder & Pancreas (Accessory Helpers) ---
  const liverGroup = new THREE.Group();
  liverGroup.position.set(-0.76, 1.12, 0.16);
  organsGroup.add(liverGroup);

  const liverMain = new THREE.Mesh(new THREE.SphereGeometry(0.64, 22, 18), organMats.liver);
  liverMain.scale.set(1.22, 0.72, 0.76);
  liverMain.rotation.z = 0.26;
  liverGroup.add(liverMain);

  const liverLobe = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), organMats.liver);
  liverLobe.scale.set(1.1, 0.68, 0.68);
  liverLobe.position.set(0.55, 0.14, 0.06);
  liverLobe.rotation.z = -0.18;
  liverGroup.add(liverLobe);

  // Emerald Gallbladder beneath liver
  const gallbladder = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), organMats.gallbladder);
  gallbladder.scale.set(0.85, 1.3, 0.85);
  gallbladder.position.set(-0.62, 0.64, 0.26);
  gallbladder.rotation.z = -0.35;
  organsGroup.add(gallbladder);

  // Bile duct connecting gallbladder to duodenum
  const bileDuctCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.58, 0.56, 0.24),
    new THREE.Vector3(-0.34, 0.38, 0.18),
    new THREE.Vector3(-0.14, 0.22, 0.12),
  ]);
  const bileDuct = new THREE.Mesh(
    new THREE.TubeGeometry(bileDuctCurve, 12, 0.032, 8, false),
    organMats.gallbladder,
  );
  organsGroup.add(bileDuct);

  // Golden Pancreas tucked below stomach
  const pancreasGroup = new THREE.Group();
  pancreasGroup.position.set(0.32, 0.18, -0.14);
  organsGroup.add(pancreasGroup);
  for (let i = 0; i < 6; i += 1) {
    const r = 0.15 - i * 0.014;
    const seg = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), organMats.pancreas);
    seg.position.set(-0.32 + i * 0.19, Math.sin(i * 0.8) * 0.04, 0);
    seg.scale.set(1.25, 0.85, 0.78);
    pancreasGroup.add(seg);
  }

  // --- 3E. Coiled 6m Small Intestine ---
  const smallPoints = [
    new THREE.Vector3(0.08, 0.42, 0.08),   // pylorus -> duodenum
    new THREE.Vector3(-0.22, 0.22, 0.12),  // duodenum (bile + pancreas entry!)
    new THREE.Vector3(-0.08, -0.18, 0.18),
    new THREE.Vector3(0.56, -0.34, 0.22),
    new THREE.Vector3(-0.54, -0.62, 0.26),
    new THREE.Vector3(0.62, -0.92, 0.22),
    new THREE.Vector3(-0.56, -1.22, 0.26),
    new THREE.Vector3(0.58, -1.52, 0.20),
    new THREE.Vector3(-0.48, -1.82, 0.22),
    new THREE.Vector3(0.36, -2.06, 0.16),
    new THREE.Vector3(-0.78, -2.18, 0.08), // ileocecal junction -> large intestine
  ];
  const smallCurve = new THREE.CatmullRomCurve3(smallPoints);
  const smallMesh = new THREE.Mesh(
    new THREE.TubeGeometry(smallCurve, isSoftware ? 72 : 112, 0.155, isSoftware ? 10 : 14, false),
    organMats.smallIntestine,
  );
  organsGroup.add(smallMesh);

  // --- 3F. Large Intestine Frame (Ascending, Transverse, Descending, Sigmoid & Rectum) ---
  const largePoints = [
    new THREE.Vector3(-0.88, -2.18, 0.04),  // cecum (lower right of body / viewer left)
    new THREE.Vector3(-1.08, -1.32, 0.02),  // ascending colon
    new THREE.Vector3(-1.02, -0.36, 0.08),  // hepatic flexure
    new THREE.Vector3(-0.32, -0.18, 0.12),  // transverse colon
    new THREE.Vector3(0.52, -0.22, 0.10),
    new THREE.Vector3(1.06, -0.44, 0.04),   // splenic flexure
    new THREE.Vector3(1.08, -1.42, 0.02),   // descending colon
    new THREE.Vector3(0.92, -2.28, 0.02),   // sigmoid bend
    new THREE.Vector3(0.36, -2.62, 0.0),
    new THREE.Vector3(0.0, -2.88, -0.02),   // rectum
    new THREE.Vector3(0.0, -3.48, -0.04),   // exit
  ];
  const largeCurve = new THREE.CatmullRomCurve3(largePoints);
  const largeMesh = new THREE.Mesh(
    new THREE.TubeGeometry(largeCurve, isSoftware ? 56 : 84, 0.225, isSoftware ? 10 : 14, false),
    organMats.largeIntestine,
  );
  organsGroup.add(largeMesh);

  // Subtle haustra rings along large intestine for unmistakable colon silhouette
  for (let i = 1; i <= 15; i += 1) {
    const t = i / 17;
    const pt = largeCurve.getPointAt(t);
    const tan = largeCurve.getTangentAt(t);
    const bulge = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.038, 8, 16), organMats.largeIntestine);
    bulge.position.copy(pt);
    bulge.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan.normalize());
    organsGroup.add(bulge);
  }

  // --- 3G. Unified Continuous 3D Raft Path (progress 0..1 matches the 6 stations!) ---
  // Piecewise sampling so each station's progress range maps onto its exact 3D organ!
  const mouthCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 3.62, 0.56),
    new THREE.Vector3(0.0, 3.55, 0.32),
    new THREE.Vector3(0.0, 3.45, 0.12),
  ]);
  const rectumCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.36, -2.62, 0.0),
    new THREE.Vector3(0.0, -2.88, -0.02),
    new THREE.Vector3(0.0, -3.48, -0.04),
  ]);
  const colonOnlyCurve = new THREE.CatmullRomCurve3(largePoints.slice(0, 9));

  function sampleRaftPose(progress) {
    const p = clamp01(progress);
    let curve = mouthCurve;
    let localT = 0;
    if (p < 0.1) {
      curve = mouthCurve;
      localT = p / 0.1;
    } else if (p < 0.22) {
      curve = esophCurve;
      localT = (p - 0.1) / 0.12;
    } else if (p < 0.42) {
      curve = stomachCurve;
      localT = (p - 0.22) / 0.2;
    } else if (p < 0.74) {
      curve = smallCurve;
      localT = (p - 0.42) / 0.32;
    } else if (p < 0.92) {
      curve = colonOnlyCurve;
      localT = (p - 0.74) / 0.18;
    } else {
      curve = rectumCurve;
      localT = (p - 0.92) / 0.08;
    }
    localT = clamp01(localT);
    const pos = curve.getPointAt(localT);
    const tangent = curve.getTangentAt(localT);
    return { pos, tangent };
  }

  // ---------- 4. Glowing 3D Food Raft + 4 Miniature 3D Food Models ----------
  const raftGroup = new THREE.Group();
  modelRoot.add(raftGroup);

  const hullMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#f59e0b',
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.2,
  });
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.12, 18), hullMat);
  raftGroup.add(hull);

  const haloRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.29, 0.025, 10, 24),
    new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.85 }),
  );
  haloRing.rotation.x = Math.PI / 2;
  raftGroup.add(haloRing);

  const raftLight = new THREE.PointLight('#fde047', 1.5, 3.2);
  raftLight.position.set(0, 0.2, 0.25);
  raftGroup.add(raftLight);

  // Build 4 cute 3D miniature food cargo meshes
  const cargoHolder = new THREE.Group();
  cargoHolder.position.y = 0.15;
  raftGroup.add(cargoHolder);

  const foodMeshes = {};

  // Apple
  {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.145, 16, 14),
      new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.28 }),
    );
    body.scale.set(1.05, 0.94, 1.05);
    g.add(body);
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.09, 6),
      new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.8 }),
    );
    stem.position.y = 0.15;
    g.add(stem);
    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.4 }),
    );
    leaf.scale.set(1.5, 0.35, 0.8);
    leaf.position.set(0.06, 0.16, 0);
    leaf.rotation.z = 0.35;
    g.add(leaf);
    foodMeshes.apple = g;
    cargoHolder.add(g);
  }

  // Rice
  {
    const g = new THREE.Group();
    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.1, 0.09, 14),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.3 }),
    );
    bowl.position.y = -0.02;
    g.add(bowl);
    const mound = new THREE.Mesh(
      new THREE.SphereGeometry(0.135, 14, 12),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55 }),
    );
    mound.scale.set(1.0, 0.78, 1.0);
    mound.position.y = 0.06;
    g.add(mound);
    foodMeshes.rice = g;
    cargoHolder.add(g);
  }

  // Cheeseburger
  {
    const g = new THREE.Group();
    const bunBot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.135, 0.05, 16),
      new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.55 }),
    );
    bunBot.position.y = -0.04;
    g.add(bunBot);
    const patty = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.15, 0.045, 16),
      new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.7 }),
    );
    patty.position.y = 0.01;
    g.add(patty);
    const cheese = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.022, 0.24),
      new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.35 }),
    );
    cheese.position.y = 0.045;
    cheese.rotation.y = Math.PI / 4;
    g.add(cheese);
    const lettuce = new THREE.Mesh(
      new THREE.CylinderGeometry(0.155, 0.155, 0.02, 12),
      new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.5 }),
    );
    lettuce.position.y = 0.068;
    g.add(lettuce);
    const bunTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.145, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.45 }),
    );
    bunTop.position.y = 0.075;
    g.add(bunTop);
    foodMeshes.burger = g;
    cargoHolder.add(g);
  }

  // Broccoli
  {
    const g = new THREE.Group();
    const stalk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.07, 0.14, 10),
      new THREE.MeshStandardMaterial({ color: '#86efac', roughness: 0.55 }),
    );
    stalk.position.y = -0.01;
    g.add(stalk);
    const crownMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.6 });
    const offsets = [
      [0, 0.12, 0, 0.09],
      [-0.08, 0.09, 0.04, 0.072],
      [0.08, 0.09, 0.03, 0.072],
      [0, 0.09, -0.07, 0.07],
      [-0.05, 0.11, -0.05, 0.065],
      [0.05, 0.11, -0.05, 0.065],
    ];
    for (const [ox, oy, oz, r] of offsets) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), crownMat);
      fl.position.set(ox, oy, oz);
      g.add(fl);
    }
    foodMeshes.broccoli = g;
    cargoHolder.add(g);
  }

  // Orbiting glowing nutrient micro-particles around the raft
  const raftOrbiters = [];
  const orbColors = ['#fbbf24', '#f472b6', '#38bdf8', '#4ade80'];
  for (let i = 0; i < 8; i += 1) {
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.034, 8, 8),
      new THREE.MeshBasicMaterial({ color: orbColors[i % orbColors.length] }),
    );
    raftGroup.add(orb);
    raftOrbiters.push({ mesh: orb, angle: (i / 8) * Math.PI * 2, radius: 0.34 + (i % 2) * 0.08 });
  }

  // ---------- 5. X-Ray Digestive Juices & Nutrient Absorption Particles ----------
  const fxGroup = new THREE.Group();
  modelRoot.add(fxGroup);

  function createParticleStream(count, color, size = 0.045) {
    const geo = new THREE.SphereGeometry(size, 8, 8);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92 });
    const list = [];
    for (let i = 0; i < count; i += 1) {
      const m = new THREE.Mesh(geo, mat);
      fxGroup.add(m);
      list.push({ mesh: m, t: i / count, seed: i * 1.91 });
    }
    return list;
  }

  const salivaDrops = createParticleStream(8, '#38bdf8', 0.038);
  const bileDrops = createParticleStream(12, '#10b981', 0.044);
  const pancreasDrops = createParticleStream(12, '#facc15', 0.042);
  const absorbGold = createParticleStream(14, '#fbbf24', 0.042);   // glucose/starch
  const absorbPink = createParticleStream(12, '#f472b6', 0.04);    // amino acids/protein
  const waterDrops = createParticleStream(14, '#38bdf8', 0.044);   // water reclaimed in colon

  // ---------- 6. Camera Views & Smooth Transitions ----------
  const VIEWS = {
    overview: {
      pos: new THREE.Vector3(0.95, 0.35, 11.4),
      target: new THREE.Vector3(0.65, -0.05, 0),
    },
    raft: null, // dynamic follow!
    stomach_helpers: {
      pos: new THREE.Vector3(0.45, 1.05, 4.9),
      target: new THREE.Vector3(0.18, 0.72, 0.1),
    },
    intestine: {
      pos: new THREE.Vector3(0.55, -0.45, 5.8),
      target: new THREE.Vector3(0.18, -1.25, 0.12),
    },
  };

  let currentView = 'overview';
  let cameraTween = null;

  function setView(viewId, immediate = false) {
    currentView = viewId in VIEWS ? viewId : 'overview';
    if (currentView === 'raft') {
      cameraTween = null;
      return;
    }
    const preset = VIEWS[currentView];
    if (immediate) {
      camera.position.copy(preset.pos);
      controls.target.copy(preset.target);
      controls.update();
      cameraTween = null;
    } else {
      cameraTween = {
        fromPos: camera.position.clone(),
        toPos: preset.pos.clone(),
        fromTarget: controls.target.clone(),
        toTarget: preset.target.clone(),
        t: 0,
        duration: 0.65,
      };
    }
  }

  // ---------- 7. State & Theme Sync ----------
  let currentState = null;
  let xrayEnabled = true;
  let torsoVisible = true;
  let darkTheme = false;

  function applyTheme(isDark) {
    darkTheme = Boolean(isDark);
    const bgHex = darkTheme ? '#091426' : '#eef6f4';
    scene.background.set(bgHex);
    scene.fog.color.set(bgHex);
    hemiLight.intensity = darkTheme ? 0.85 : 1.15;
    keyLight.intensity = darkTheme ? 1.15 : 1.35;
    baseMat.color.set(darkTheme ? '#132640' : '#d8eae7');
    torsoMat.color.set(darkTheme ? '#38bdf8' : '#cbe8e4');
    torsoMat.emissive.set(darkTheme ? '#0ea5e9' : '#2dd4bf');
    torsoMat.emissiveIntensity = darkTheme ? 0.22 : 0.05;
    torsoMat.opacity = darkTheme ? 0.24 : 0.22;
    ribMat.color.set(darkTheme ? '#38bdf8' : '#5eead4');
    ribMat.opacity = darkTheme ? 0.36 : 0.22;
  }

  function updateFromState(state) {
    currentState = state;
    for (const [id, mesh] of Object.entries(foodMeshes)) {
      mesh.visible = id === state.foodId;
    }
    const s = Math.max(0.45, state.bolusIntegrity);
    cargoHolder.scale.setScalar(s);

    // Subtle emissive highlight on active organ
    const sid = state.station.id;
    organMats.mouth.emissiveIntensity = sid === 'mouth' ? 0.32 : 0.08;
    organMats.esophagus.emissiveIntensity = sid === 'esophagus' ? 0.32 : 0.06;
    organMats.stomach.emissiveIntensity = sid === 'stomach' ? 0.34 : 0.08;
    organMats.smallIntestine.emissiveIntensity = sid === 'small_intestine' ? 0.32 : 0.08;
    organMats.largeIntestine.emissiveIntensity = sid === 'large_intestine' || sid === 'rectum' ? 0.3 : 0.08;
    organMats.gallbladder.emissiveIntensity = sid === 'small_intestine' ? 0.55 : 0.2;
    organMats.pancreas.emissiveIntensity = sid === 'small_intestine' ? 0.45 : 0.14;
  }

  // ---------- 8. Animation Loop (deltaTime + document.hidden pause + software throttle) ----------
  let rafId = 0;
  let lastNow = performance.now();
  let elapsed = 0;
  let swAccumulator = 0;
  const swFrameInterval = 1 / 24;

  function animate(now) {
    rafId = requestAnimationFrame(animate);
    if (document.hidden) {
      lastNow = now;
      return;
    }
    const rawDt = (now - lastNow) / 1000;
    lastNow = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    if (isSoftware) {
      swAccumulator += dt;
      if (swAccumulator < swFrameInterval) return;
      swAccumulator = 0;
    }

    elapsed += dt;

    // Gentle living breathing motion
    const breathe = 1 + Math.sin(elapsed * 1.4) * 0.012;
    liverGroup.scale.setScalar(breathe);
    stomachBulb.scale.set(
      1.18 + Math.sin(elapsed * 2.4) * 0.03,
      0.98 + Math.cos(elapsed * 2.4) * 0.025,
      0.85,
    );

    // Peristalsis rings sliding down esophagus
    const esophBoost = currentState && currentState.activeHelpers.peristalsis ? 1.85 : 0.7;
    for (const r of peristalsisRings) {
      const t = (r.phase + elapsed * 0.28 * esophBoost) % 1;
      const pt = esophCurve.getPointAt(t);
      r.mesh.position.copy(pt);
      const pulse = 1 + Math.sin(t * Math.PI) * 0.22;
      r.mesh.scale.set(pulse, pulse, 1);
    }

    // Bubbling stomach acid
    const acidBoost = currentState && currentState.activeHelpers.gastricAcid ? 1.7 : 0.85;
    for (const b of acidBubbles) {
      const cyc = (elapsed * 0.55 * acidBoost + b.seed) % 1;
      b.mesh.position.set(
        0.66 + Math.sin(b.seed * 3.1 + elapsed) * 0.24,
        0.52 + cyc * 0.42,
        0.16 + Math.cos(b.seed * 2.3) * 0.14,
      );
      const sc = Math.sin(cyc * Math.PI);
      b.mesh.scale.setScalar(Math.max(0.01, sc));
    }

    // Food Raft position along 3D digestive path
    if (currentState) {
      const { pos } = sampleRaftPose(currentState.progress);
      raftGroup.position.copy(pos);
      raftGroup.position.z += 0.22; // bring slightly forward so raft is always clearly visible
      raftGroup.position.y += Math.sin(elapsed * 3.2) * 0.03;
      cargoHolder.rotation.y = elapsed * 1.1;

      const orbVisible = currentState.progress > 0.08;
      for (const orb of raftOrbiters) {
        orb.mesh.visible = orbVisible;
        if (orbVisible) {
          const a = orb.angle + elapsed * 2.1;
          orb.mesh.position.set(
            Math.cos(a) * orb.radius,
            0.08 + Math.sin(a * 2) * 0.07,
            Math.sin(a) * orb.radius,
          );
        }
      }

      // Dynamic raft follow camera
      if (currentView === 'raft') {
        const desiredTarget = raftGroup.position.clone();
        const desiredPos = desiredTarget.clone().add(new THREE.Vector3(0.45, 0.35, 3.65));
        camera.position.lerp(desiredPos, 1 - Math.exp(-5 * dt));
        controls.target.lerp(desiredTarget, 1 - Math.exp(-6 * dt));
      }
    }

    // X-ray particle effects (digestive juices & nutrient absorption)
    fxGroup.visible = xrayEnabled;
    if (xrayEnabled && currentState) {
      const h = currentState.activeHelpers;

      // Saliva droplets in mouth
      for (const p of salivaDrops) {
        p.mesh.visible = h.saliva;
        if (h.saliva) {
          const u = (p.t + elapsed * 0.9) % 1;
          const side = p.seed % 2 > 1 ? 1 : -1;
          p.mesh.position.set(side * (0.52 * (1 - u)), 3.55 - u * 0.16, 0.35 + u * 0.1);
        }
      }

      // Bile droplets streaming from gallbladder into duodenum
      const showHelpers = h.bile || currentState.station.id === 'small_intestine';
      for (const p of bileDrops) {
        p.mesh.visible = showHelpers;
        if (showHelpers) {
          const u = (p.t + elapsed * 0.65) % 1;
          const pt = bileDuctCurve.getPointAt(u);
          p.mesh.position.copy(pt);
          p.mesh.position.z += 0.06;
        }
      }

      // Pancreatic enzyme sparks streaming from pancreas into duodenum
      for (const p of pancreasDrops) {
        p.mesh.visible = showHelpers;
        if (showHelpers) {
          const u = (p.t + elapsed * 0.72) % 1;
          p.mesh.position.set(
            THREE.MathUtils.lerp(0.42, -0.14, u),
            THREE.MathUtils.lerp(0.18, 0.22, u) + Math.sin(u * Math.PI) * 0.08,
            THREE.MathUtils.lerp(-0.08, 0.16, u),
          );
        }
      }

      // Nutrient micro-particles radiating out of small intestine into bloodstream
      const showAbsorb = h.villiAbsorption || currentState.station.id === 'small_intestine';
      for (const p of absorbGold) {
        p.mesh.visible = showAbsorb;
        if (showAbsorb) {
          const u = (p.t + elapsed * 0.52) % 1;
          const base = smallCurve.getPointAt((p.seed * 0.17) % 1);
          const ang = p.seed * 2.4;
          p.mesh.position.set(
            base.x + Math.cos(ang) * u * 0.55,
            base.y + Math.sin(ang) * u * 0.25,
            base.z + 0.15 + u * 0.38,
          );
          p.mesh.scale.setScalar(Math.max(0.05, 1 - u * 0.6));
        }
      }
      for (const p of absorbPink) {
        p.mesh.visible = showAbsorb;
        if (showAbsorb) {
          const u = (p.t + elapsed * 0.48) % 1;
          const base = smallCurve.getPointAt(((p.seed + 0.4) * 0.21) % 1);
          const ang = p.seed * 3.1 + 1.2;
          p.mesh.position.set(
            base.x + Math.cos(ang) * u * 0.52,
            base.y + Math.sin(ang) * u * 0.28,
            base.z + 0.16 + u * 0.35,
          );
          p.mesh.scale.setScalar(Math.max(0.05, 1 - u * 0.6));
        }
      }

      // Water reabsorption droplets lifting off large intestine walls
      const showWater = h.waterReclaim || currentState.station.id === 'large_intestine';
      for (const p of waterDrops) {
        p.mesh.visible = showWater;
        if (showWater) {
          const u = (p.t + elapsed * 0.55) % 1;
          const base = colonOnlyCurve.getPointAt((p.seed * 0.19) % 1);
          const outX = base.x >= 0 ? 1 : -1;
          p.mesh.position.set(
            base.x + outX * u * 0.48,
            base.y + u * 0.28,
            base.z + 0.15 + u * 0.22,
          );
          p.mesh.scale.setScalar(Math.max(0.05, 1 - u * 0.55));
        }
      }
    }

    // Smooth camera preset tween
    if (cameraTween) {
      cameraTween.t = Math.min(1, cameraTween.t + dt / cameraTween.duration);
      const ease = 1 - Math.pow(1 - cameraTween.t, 3);
      camera.position.lerpVectors(cameraTween.fromPos, cameraTween.toPos, ease);
      controls.target.lerpVectors(cameraTween.fromTarget, cameraTween.toTarget, ease);
      if (cameraTween.t >= 1) cameraTween = null;
    }

    controls.update();
    renderer.render(scene, camera);
  }

  rafId = requestAnimationFrame(animate);

  function onResize() {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener('resize', onResize);

  return {
    updateFromState,
    setView,
    setXray(on) {
      xrayEnabled = Boolean(on);
    },
    setTorsoVisible(on) {
      torsoVisible = Boolean(on);
      torsoGroup.visible = torsoVisible;
    },
    setTheme(isDark) {
      applyTheme(isDark);
    },
    dispose() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      renderer.dispose();
    },
  };
}
