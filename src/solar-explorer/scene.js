// Solar System orrery — Three.js stage (textures are painted procedurally on canvas; no image files).
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import {
  BELT,
  PLANETS,
  SUN_VIEW_RADIUS,
  advanceDays,
  displayRadius,
  meanMotionDegPerDay,
  orbitRadius,
  visualSpinRate,
  GALACTIC_TILT_DEG,
  barycenterFromSunAU,
  galaxyTravel,
  GALAXY_UNITS_PER_DAY,
  orbitEllipsePoints,
  planetHelio,
  sunWobbleScene,
} from './model.mjs';

const DEG = Math.PI / 180;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ------------------------------------------------------------------ procedural noise
function createNoise(seed = 1) {
  let s = seed >>> 0 || 1;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const perm = new Uint8Array(512);
  const vals = new Float32Array(256);
  const p = [...Array(256).keys()];
  for (let i = 255; i > 0; i -= 1) { const j = Math.floor(rnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i += 1) perm[i] = p[i & 255];
  for (let i = 0; i < 256; i += 1) vals[i] = rnd();
  const h = (x, y, z) => vals[perm[perm[perm[x & 255] + (y & 255)] + (z & 255)]];
  const fade = (t) => t * t * (3 - 2 * t);
  function noise(x, y, z) {
    const xi = Math.floor(x); const yi = Math.floor(y); const zi = Math.floor(z);
    const xf = fade(x - xi); const yf = fade(y - yi); const zf = fade(z - zi);
    const a = h(xi, yi, zi) + (h(xi + 1, yi, zi) - h(xi, yi, zi)) * xf;
    const b = h(xi, yi + 1, zi) + (h(xi + 1, yi + 1, zi) - h(xi, yi + 1, zi)) * xf;
    const c = h(xi, yi, zi + 1) + (h(xi + 1, yi, zi + 1) - h(xi, yi, zi + 1)) * xf;
    const d = h(xi, yi + 1, zi + 1) + (h(xi + 1, yi + 1, zi + 1) - h(xi, yi + 1, zi + 1)) * xf;
    const e = a + (b - a) * yf;
    const f = c + (d - c) * yf;
    return e + (f - e) * zf;
  }
  function fbm(x, y, z, oct = 5) {
    let sum = 0; let amp = 0.5; let freq = 1; let norm = 0;
    for (let i = 0; i < oct; i += 1) { sum += amp * noise(x * freq, y * freq, z * freq); norm += amp; amp *= 0.5; freq *= 2.03; }
    return sum / norm;
  }
  return { noise, fbm, rnd };
}

const clamp01 = (t) => Math.min(1, Math.max(0, t));
const smooth = (a, b, t) => { const x = clamp01((t - a) / (b - a)); return x * x * (3 - 2 * x); };
const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const mix = (c1, c2, t) => [c1[0] + (c2[0] - c1[0]) * t, c1[1] + (c2[1] - c1[1]) * t, c1[2] + (c2[2] - c1[2]) * t];
function ramp(stops, t) {
  const x = clamp01(t) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  return mix(stops[i], stops[i + 1], x - i);
}
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

/** Paint an equirectangular canvas; fn(x,y,z,lat,lon) on the unit sphere returns [r,g,b] or [r,g,b,a]. */
function paintSphere(w, h, fn) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let j = 0; j < h; j += 1) {
    const lat = (0.5 - (j + 0.5) / h) * Math.PI;
    const cl = Math.cos(lat); const y = Math.sin(lat);
    for (let i = 0; i < w; i += 1) {
      const lon = ((i + 0.5) / w) * Math.PI * 2;
      const c = fn(cl * Math.cos(lon), y, cl * Math.sin(lon), lat, lon);
      const k = (j * w + i) * 4;
      d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = c.length > 3 ? c[3] : 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}
function texture(cv, srgb = true) {
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
function craters(cv, rnd, count, maxR, dark = 'rgba(40,36,32,', light = 'rgba(255,250,240,') {
  const ctx = cv.getContext('2d');
  for (let i = 0; i < count; i += 1) {
    const r = 1.5 + rnd() ** 2.6 * maxR;
    const x = rnd() * cv.width;
    const y = cv.height * (0.12 + rnd() * 0.76);
    const g = ctx.createRadialGradient(x - r * 0.15, y - r * 0.15, r * 0.1, x, y, r);
    g.addColorStop(0, dark + '0.42)');
    g.addColorStop(0.72, dark + '0.18)');
    g.addColorStop(0.86, light + '0.32)');
    g.addColorStop(1, light + '0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.25, r, 0, 0, Math.PI * 2); ctx.fill();
  }
}

// ------------------------------------------------------------------ planet painters
const PAINT = {
  sun(N) {
    const st = [hex('#c43c00'), hex('#ff7a12'), hex('#ffb83d'), hex('#fff0b0')];
    return paintSphere(512, 256, (x, y, z) => {
      const g = N.fbm(x * 9, y * 9, z * 9, 4);
      const big = N.fbm(x * 2 + 4, y * 2, z * 2, 3);
      let t = 0.25 + g * 0.55 + (big - 0.5) * 0.5;
      const spot = N.fbm(x * 3.2 + 9, y * 3.2, z * 3.2, 3);
      if (spot > 0.74 && Math.abs(y) < 0.5) t -= smooth(0.74, 0.8, spot) * 0.32;
      return ramp(st, t);
    });
  },
  mercury(N) {
    const st = [hex('#4f4a45'), hex('#857d74'), hex('#b3aba0'), hex('#d8d1c6')];
    const cv = paintSphere(512, 256, (x, y, z) => ramp(st, 0.15 + N.fbm(x * 3, y * 3, z * 3) * 0.95));
    craters(cv, N.rnd, 260, 16);
    return cv;
  },
  venus(N) {
    const st = [hex('#a8692c'), hex('#d49a4e'), hex('#ebc47e'), hex('#f8e6b8')];
    return paintSphere(512, 256, (x, y, z, lat) => {
      const q = N.fbm(x * 2, y * 2, z * 2, 4);
      const n = N.fbm(x * 1.6 + q * 2.4, y * 4 + q * 1.5, z * 1.6, 5);
      return ramp(st, 0.12 + n * 0.85 + Math.sin(lat * 7 + q * 5) * 0.08);
    });
  },
  earth(N) {
    const deep = hex('#06285a'); const shallow = hex('#1f6fb8');
    const green = hex('#3c7d36'); const forest = hex('#24552a'); const desert = hex('#c8a565'); const rock = hex('#7a6148'); const ice = hex('#f3f7fb');
    const rough = document.createElement('canvas');
    rough.width = 768; rough.height = 384;
    const rctx = rough.getContext('2d');
    const rimg = rctx.createImageData(768, 384);
    let k = 0;
    const cv = paintSphere(768, 384, (x, y, z, lat) => {
      const n = N.fbm(x * 1.7 + 11, y * 1.7, z * 1.7, 6) + N.fbm(x * 6, y * 6, z * 6, 3) * 0.12;
      const alat = Math.abs(lat);
      let c;
      let land = n > 0.555;
      if (alat > 1.3 - (n - 0.5) * 0.3) { c = ice; land = true; }
      else if (land) {
        const h2 = smooth(0.555, 0.72, n);
        const dryBand = smooth(0.25, 0.42, alat) * (1 - smooth(0.55, 0.72, alat));
        const dry = clamp01(dryBand * 1.3 + (N.fbm(x * 3 + 2, y * 3, z * 3, 3) - 0.5) * 0.8);
        c = mix(mix(green, forest, smooth(0.3, 0.0, alat) * 0.7), desert, dry);
        c = mix(c, rock, smooth(0.6, 0.9, h2) * 0.8);
        if (alat > 1.0) c = mix(c, ice, smooth(1.0, 1.15, alat));
      } else c = mix(deep, shallow, smooth(0.38, 0.555, n));
      const v = land ? 235 : 90;
      rimg.data[k] = v; rimg.data[k + 1] = v; rimg.data[k + 2] = v; rimg.data[k + 3] = 255;
      k += 4;
      return c;
    });
    rctx.putImageData(rimg, 0, 0);
    return { color: cv, rough };
  },
  clouds(N) {
    return paintSphere(512, 256, (x, y, z, lat) => {
      const w = N.fbm(x * 2, y * 2, z * 2, 3);
      const n = N.fbm(x * 3 + w * 1.8, y * 6 + w, z * 3, 5);
      const band = 0.06 * Math.cos(lat * 6);
      const a = smooth(0.5, 0.74, n + band) * 235;
      return [255, 255, 255, a];
    });
  },
  moon(N) {
    const st = [hex('#5d5a56'), hex('#8e8a84'), hex('#c4c0b8')];
    const cv = paintSphere(256, 128, (x, y, z) => ramp(st, 0.1 + N.fbm(x * 2.5, y * 2.5, z * 2.5) * 1.0));
    craters(cv, N.rnd, 90, 7);
    return cv;
  },
  mars(N) {
    const st = [hex('#5e2412'), hex('#9c3f1d'), hex('#c8622f'), hex('#e09461')];
    const cv = paintSphere(512, 256, (x, y, z, lat) => {
      const n = N.fbm(x * 2.6, y * 2.6, z * 2.6, 6);
      let c = ramp(st, 0.1 + n * 0.95);
      const m = N.fbm(x * 1.3 + 5, y * 1.3, z * 1.3, 4);
      c = mix(c, hex('#4a2216'), smooth(0.52, 0.66, m) * 0.55);
      const cap = smooth(1.2 - n * 0.25, 1.32 - n * 0.25, Math.abs(lat));
      return mix(c, hex('#f6efe8'), cap);
    });
    craters(cv, N.rnd, 60, 8, 'rgba(60,24,14,', 'rgba(240,180,140,');
    return cv;
  },
  jupiter(N) {
    const st = [hex('#f3e5c8'), hex('#d8ae7c'), hex('#a8714b'), hex('#e9d2ad'), hex('#c98f5f'), hex('#fff4de')];
    return paintSphere(768, 384, (x, y, z, lat, lon) => {
      const turb = N.fbm(x * 2.2, y * 7, z * 2.2, 5);
      const t = lat * 11 + (turb - 0.5) * 1.15;
      const band = 0.5 + 0.5 * Math.sin(t) * Math.cos(t * 0.37 + 1.3);
      let c = ramp(st, band * 0.92 + (N.fbm(x * 8, y * 24, z * 8, 3) - 0.5) * 0.12);
      const dl = angDiff(lon, 2.2) * Math.cos(lat) / 0.2;
      const dt = (lat + 0.39) / 0.085;
      const d = Math.hypot(dl, dt);
      if (d < 1.35) {
        const red = mix(hex('#b84a2c'), hex('#e07a4e'), 0.5 + 0.5 * Math.sin(d * 11 + turb * 4));
        c = mix(c, red, smooth(1.35, 0.55, d));
      }
      return c;
    });
  },
  saturn(N) {
    const st = [hex('#f2e3bd'), hex('#dcc08a'), hex('#c7a56c'), hex('#ead4a4'), hex('#b99260')];
    return paintSphere(512, 256, (x, y, z, lat) => {
      const turb = N.fbm(x * 2, y * 6, z * 2, 4);
      const t = lat * 8 + (turb - 0.5) * 1.1;
      const band = 0.5 + 0.5 * Math.sin(t);
      let c = ramp(st, band * 0.85 + (N.fbm(x * 9, y * 16, z * 9, 3) - 0.5) * 0.12);
      if (lat > 1.25) c = mix(c, hex('#8c9aa0'), smooth(1.25, 1.45, lat) * 0.5);
      return c;
    });
  },
  uranus(N) {
    return paintSphere(512, 256, (x, y, z, lat) => {
      const n = N.fbm(x * 2, y * 9, z * 2, 4);
      const band = Math.sin(lat * 9 + (n - 0.5) * 0.8) * 0.04;
      let c = mix(hex('#86cdd8'), hex('#c3f0f2'), clamp01(0.45 + band + (n - 0.5) * 0.25));
      c = mix(c, hex('#dff8f6'), smooth(0.9, 1.4, lat) * 0.5);
      return c;
    });
  },
  neptune(N) {
    return paintSphere(512, 256, (x, y, z, lat, lon) => {
      const n = N.fbm(x * 2.4, y * 8, z * 2.4, 5);
      const band = Math.sin(lat * 8 + (n - 0.5) * 1.8) * 0.12;
      let c = mix(hex('#1c3596'), hex('#3d6fe6'), clamp01(0.5 + band + (n - 0.5) * 0.5));
      const dl = angDiff(lon, 4.0) * Math.cos(lat) / 0.16;
      const dt = (lat + 0.35) / 0.075;
      const d = Math.hypot(dl, dt);
      c = mix(c, hex('#0c1a55'), smooth(1.2, 0.4, d));
      const streak = N.fbm(x * 4 + 3, y * 22, z * 4, 4);
      const lane = Math.exp(-(((lat + 0.55) / 0.06) ** 2)) + Math.exp(-(((lat - 0.45) / 0.05) ** 2)) * 0.7;
      c = mix(c, hex('#e9f1ff'), smooth(0.58, 0.75, streak) * lane);
      return c;
    });
  },
};

function ringTexture(kind) {
  const W = 1024;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = 4;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(W, 4);
  for (let i = 0; i < W; i += 1) {
    const f = i / (W - 1);
    let a; let c;
    if (kind === 'saturn') {
      const fine = 0.75 + 0.25 * Math.sin(f * 230) * Math.sin(f * 71 + 1);
      if (f < 0.17) a = 0.18 + f * 0.6; // C ring
      else if (f < 0.5) a = 0.82 + 0.12 * Math.sin(f * 40); // B ring
      else if (f < 0.545) a = 0.05; // Cassini division
      else if (f < 0.86) a = 0.6 + 0.1 * Math.sin(f * 60); // A ring
      else if (f < 0.875) a = 0.08; // Encke gap
      else if (f < 0.93) a = 0.5;
      else if (f > 0.965 && f < 0.975) a = 0.55; // F ring
      else a = 0.02;
      a *= fine;
      c = mix(hex('#8f7a5c'), hex('#f1dfb6'), clamp01(0.3 + f * 0.8 - (f > 0.55 ? 0.15 : 0)));
    } else {
      const bands = [0.12, 0.3, 0.45, 0.62, 0.95];
      a = 0;
      for (const b of bands) a += Math.exp(-(((f - b) / 0.012) ** 2)) * (b === 0.95 ? 0.85 : 0.35);
      c = hex('#d6eef0');
    }
    for (let r = 0; r < 4; r += 1) {
      const k = (r * W + i) * 4;
      img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = clamp01(a) * 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return texture(cv);
}
function ringGeometry(inner, outer) {
  const g = new THREE.RingGeometry(inner, outer, 160, 1);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i += 1) {
    const r = Math.hypot(pos.getX(i), pos.getY(i));
    uv.setXY(i, (r - inner) / (outer - inner), 0.5);
  }
  g.rotateX(-Math.PI / 2);
  return g;
}
function glowTexture(stops) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [o, c] of stops) g.addColorStop(o, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return texture(cv);
}
function raysTexture(rnd) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 512;
  const ctx = cv.getContext('2d');
  ctx.translate(256, 256);
  for (let i = 0; i < 90; i += 1) {
    const a = rnd() * Math.PI * 2;
    const len = 120 + rnd() * 130;
    const wdt = 0.012 + rnd() * 0.035;
    const g = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
    g.addColorStop(0, 'rgba(255,214,140,0.5)');
    g.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, len, a - wdt, a + wdt);
    ctx.closePath();
    ctx.fill();
  }
  const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, 256);
  fade.addColorStop(0, 'rgba(0,0,0,1)');
  fade.addColorStop(0.25, 'rgba(0,0,0,1)');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = fade;
  ctx.fillRect(-256, -256, 512, 512);
  return texture(cv);
}
function dotTexture() {
  return glowTexture([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,0.85)'], [1, 'rgba(255,255,255,0)']]);
}

function atmosphere(radius, color, power = 2.6, strength = 1.1) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { glowColor: { value: new THREE.Color(color) }, power: { value: power }, strength: { value: strength } },
    vertexShader: 'varying vec3 vN; varying vec3 vP; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vP = mv.xyz; vN = normalize(normalMatrix*normal); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 glowColor; uniform float power; uniform float strength; varying vec3 vN; varying vec3 vP; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(-vP))), power) * strength; gl_FragColor = vec4(glowColor, clamp(f,0.0,1.0)); }',
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
}

const VIEWS = {
  overview: { yaw: -0.55, pitch: 30 * DEG, fit: 9.54 },
  top: { yaw: 0, pitch: 88 * DEG, fit: 30.07 },
  side: { yaw: -0.3, pitch: 11 * DEG, fit: 30.07 },
  sun: { yaw: -0.5, pitch: 16 * DEG, fit: 1 },
  helix: { yaw: 0.42, pitch: 15 * DEG, fit: 1 },
};
// galactic-travel framings (camera offset direction relative to the travelling Sun)
const GALAXY_VIEWS = {
  overview: { yaw: 0.5, pitch: 20 * DEG, k: 1.0 },
  helix: { yaw: 0.28, pitch: 11 * DEG, k: 1.0 },
  side: { yaw: 0.05, pitch: 3 * DEG, k: 0.92 },
  top: { yaw: 0.2, pitch: 80 * DEG, k: 1.05 },
  sun: { yaw: 0.4, pitch: 14 * DEG, k: 1.0 },
};

// ------------------------------------------------------------------ scene factory
export function createSolarScene({ canvas, labelsEl, onPick, onFirstInteract, onTick }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  if (!renderer.getContext()) throw new Error('no webgl');
  let softwareGL = false;
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const info = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    softwareGL = /swiftshader|llvmpipe|software|mesa offscreen/i.test(String(info || ''));
  } catch { softwareGL = false; }
  // DPR cap 2; software WebGL (SwiftShader / llvmpipe) is forced to 1. No PMREM environment maps are used.
  renderer.setPixelRatio(softwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 6000);
  const N = createNoise(20261217);
  const isDark = () => document.documentElement.dataset.theme !== 'light';

  // lights: the Sun is the only real light; a faint ambient keeps night sides readable
  const sunLight = new THREE.PointLight(0xfff1dc, 3.1, 0, 0);
  scene.add(sunLight);
  const ambient = new THREE.AmbientLight(0x8899cc, 0.09);
  scene.add(ambient);

  // ---------------------------------------------------------------- stars & milky way
  const starGroup = new THREE.Group();
  scene.add(starGroup);
  const dot = dotTexture();
  const starMats = [];
  function starLayer(count, size, radius, band = false) {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const tints = [[1, 1, 1], [0.78, 0.86, 1], [1, 0.92, 0.78], [1, 0.82, 0.74], [0.86, 0.92, 1]];
    for (let i = 0; i < count; i += 1) {
      let x; let y; let z;
      if (band) {
        const a = N.rnd() * Math.PI * 2;
        const off = (N.rnd() + N.rnd() + N.rnd() - 1.5) * 0.16;
        x = Math.cos(a); y = off; z = Math.sin(a);
        const tilt = 62 * DEG;
        const y2 = y * Math.cos(tilt) - z * Math.sin(tilt);
        const z2 = y * Math.sin(tilt) + z * Math.cos(tilt);
        y = y2; z = z2;
      } else {
        const u = N.rnd() * 2 - 1; const a = N.rnd() * Math.PI * 2;
        const r = Math.sqrt(1 - u * u);
        x = r * Math.cos(a); y = u; z = r * Math.sin(a);
      }
      const d = radius * (0.85 + N.rnd() * 0.3);
      pos.set([x * d, y * d, z * d], i * 3);
      const t = tints[Math.floor(N.rnd() * tints.length)];
      const b = band ? 0.35 + N.rnd() * 0.4 : 0.55 + N.rnd() * 0.45;
      col.set([t[0] * b, t[1] * b, t[2] * b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.PointsMaterial({ size, map: dot, vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: false, blending: THREE.AdditiveBlending });
    starMats.push(m);
    const pts = new THREE.Points(g, m);
    starGroup.add(pts);
    return pts;
  }
  starLayer(2600, 1.5, 2200);
  starLayer(900, 2.4, 2000);
  starLayer(160, 3.6, 1800);
  starLayer(3200, 1.3, 2400, true);

  // ---------------------------------------------------------------- reference frames
  // helioRoot: heliocentric view (Sun near the origin, ecliptic = xz plane).
  //   baryFrame (origin = Solar-System barycenter) > sunFrame (origin = Sun centre, offset by the wobble)
  // galaxyRoot: galactic-travel view; its children are tilted by ~60° so the ecliptic leans against the flight path (+x).
  const helioRoot = new THREE.Group();
  const galaxyRoot = new THREE.Group();
  const baryFrame = new THREE.Group();
  const sunFrame = new THREE.Group();
  scene.add(helioRoot, galaxyRoot);
  helioRoot.add(baryFrame);
  baryFrame.add(sunFrame);
  galaxyRoot.visible = false;
  const sunLightAnchor = new THREE.Object3D();
  sunFrame.add(sunLightAnchor);

  // ---------------------------------------------------------------- the Sun
  const sunGroup = new THREE.Group();
  sunFrame.add(sunGroup);
  // the Sun's equator is tilted ~7.25° to the ecliptic
  const sunSpin = new THREE.Group();
  sunSpin.rotation.z = 7.25 * DEG;
  sunGroup.add(sunSpin);
  const sunTex = texture(PAINT.sun(N));
  const sunMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: sunTex, emissiveIntensity: 1.35, roughness: 1, metalness: 0 });
  const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(SUN_VIEW_RADIUS, 64, 48), sunMat);
  sunMesh.userData.body = 'sun';
  sunSpin.add(sunMesh);
  const sunRim = atmosphere(SUN_VIEW_RADIUS * 1.015, 0xffb347, 1.6, 1.4);
  sunGroup.add(sunRim);
  // dynamic granulation shimmer: a second faint shell whose texture drifts against the surface rotation
  const sunShellMat = new THREE.MeshBasicMaterial({ map: sunTex, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false });
  const sunShell = new THREE.Mesh(new THREE.SphereGeometry(SUN_VIEW_RADIUS * 1.004, 48, 32), sunShellMat);
  sunSpin.add(sunShell);
  // faint latitude lines make the Sun's rotation readable
  const sunGridMat = new THREE.LineBasicMaterial({ color: 0xfff1c0, transparent: true, opacity: 0.16, depthWrite: false });
  const sunGridPts = [];
  for (const latDeg of [-60, -30, 0, 30, 60]) {
    const la = latDeg * DEG; const rr = Math.cos(la) * SUN_VIEW_RADIUS * 1.006; const yy = Math.sin(la) * SUN_VIEW_RADIUS * 1.006;
    for (let i = 0; i < 96; i += 1) {
      const a0 = (i / 96) * Math.PI * 2; const a1 = ((i + 1) / 96) * Math.PI * 2;
      sunGridPts.push(V(rr * Math.cos(a0), yy, rr * Math.sin(a0)), V(rr * Math.cos(a1), yy, rr * Math.sin(a1)));
    }
  }
  for (let m = 0; m < 12; m += 1) {
    const lo = (m / 12) * Math.PI * 2;
    for (let i = 0; i < 48; i += 1) {
      const a0 = (i / 48) * Math.PI - Math.PI / 2; const a1 = ((i + 1) / 48) * Math.PI - Math.PI / 2;
      const R0 = SUN_VIEW_RADIUS * 1.006;
      sunGridPts.push(V(R0 * Math.cos(a0) * Math.cos(lo), R0 * Math.sin(a0), R0 * Math.cos(a0) * Math.sin(lo)), V(R0 * Math.cos(a1) * Math.cos(lo), R0 * Math.sin(a1), R0 * Math.cos(a1) * Math.sin(lo)));
    }
  }
  const sunGrid = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(sunGridPts), sunGridMat);
  sunSpin.add(sunGrid);
  const glowMats = [];
  function sprite(tex, size, opacity) {
    const m = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity });
    glowMats.push({ m, base: opacity });
    const s = new THREE.Sprite(m);
    s.scale.setScalar(size);
    sunGroup.add(s);
    return s;
  }
  const coreGlow = sprite(glowTexture([[0, 'rgba(255,246,214,1)'], [0.22, 'rgba(255,210,120,0.85)'], [0.5, 'rgba(255,150,40,0.25)'], [1, 'rgba(255,120,20,0)']]), SUN_VIEW_RADIUS * 4.4, 0.9);
  const rays = sprite(raysTexture(N.rnd), SUN_VIEW_RADIUS * 8, 0.55);
  const halo = sprite(glowTexture([[0, 'rgba(255,190,110,0.5)'], [0.3, 'rgba(255,140,60,0.16)'], [1, 'rgba(255,110,40,0)']]), SUN_VIEW_RADIUS * 16, 0.6);

  // ---------------------------------------------------------------- planets
  const bodies = new Map();
  const pickables = [sunMesh];
  const scaleMode = { mode: 'view', anim: 0 };
  for (const p of PLANETS) {
    const holder = new THREE.Group();
    const tilt = new THREE.Group();
    tilt.rotation.z = -p.tiltDeg * DEG;
    holder.add(tilt);
    let map; let roughnessMap = null;
    if (p.id === 'earth') {
      const e = PAINT.earth(N);
      map = texture(e.color);
      roughnessMap = texture(e.rough, false);
    } else map = texture(PAINT[p.id](N));
    const rocky = ['mercury', 'mars'].includes(p.id);
    const mat = new THREE.MeshStandardMaterial({
      map,
      roughness: p.id === 'earth' ? 1 : rocky ? 0.95 : 0.82,
      roughnessMap,
      metalness: 0,
      bumpMap: rocky ? map : null,
      bumpScale: rocky ? 2.2 : 0,
    });
    const spin = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), mat);
    spin.userData.body = p.id;
    tilt.add(spin);
    pickables.push(spin);
    const extra = {};
    if (p.id === 'earth') {
      const clouds = new THREE.Mesh(new THREE.SphereGeometry(1.015, 64, 40), new THREE.MeshStandardMaterial({ map: texture(PAINT.clouds(N)), transparent: true, depthWrite: false, roughness: 1 }));
      tilt.add(clouds);
      extra.clouds = clouds;
      tilt.add(atmosphere(1.035, 0x6fb6ff, 2.4, 1.25));
      const moonPivot = new THREE.Group();
      moonPivot.rotation.x = 5.1 * DEG;
      const moon = new THREE.Mesh(new THREE.SphereGeometry(0.273, 32, 20), new THREE.MeshStandardMaterial({ map: texture(PAINT.moon(N)), roughness: 1, metalness: 0 }));
      moon.position.set(2.3, 0, 0);
      moonPivot.add(moon);
      holder.add(moonPivot);
      extra.moonPivot = moonPivot;
    }
    if (p.id === 'venus') tilt.add(atmosphere(1.03, 0xffd89a, 2.2, 0.8));
    if (p.id === 'uranus') tilt.add(atmosphere(1.03, 0xc6fbff, 2.0, 0.7));
    if (p.id === 'neptune') tilt.add(atmosphere(1.03, 0x7da2ff, 2.0, 0.8));
    if (p.id === 'mars') tilt.add(atmosphere(1.02, 0xff9a6a, 3.0, 0.45));
    if (p.id === 'saturn' || p.id === 'uranus') {
      const inner = p.id === 'saturn' ? 1.24 : 1.55;
      const outer = p.id === 'saturn' ? 2.3 : 2.05;
      const ringTex = ringTexture(p.id);
      const ringMat = new THREE.MeshStandardMaterial({ map: ringTex, emissive: 0xffffff, emissiveMap: ringTex, emissiveIntensity: p.id === 'saturn' ? 0.45 : 0.5, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 1, metalness: 0 });
      const ring = new THREE.Mesh(ringGeometry(inner, outer), ringMat);
      ring.renderOrder = 2;
      tilt.add(ring);
      extra.ring = ring;
    }
    const r = displayRadius(p.id, 'view');
    holder.scale.setScalar(r);
    sunFrame.add(holder);

    // orbit line: true ellipse with inclination, node and eccentricity (rebuilt when the tilt scale changes)
    const orbitMat = new THREE.LineBasicMaterial({ color: p.color, transparent: true, opacity: 0.32, depthWrite: false });
    const orbit = new THREE.LineLoop(new THREE.BufferGeometry(), orbitMat);
    sunFrame.add(orbit);
    // drop line from the planet straight down/up to the ecliptic plane (shows the height caused by inclination)
    const dropMat = new THREE.LineBasicMaterial({ color: p.color, transparent: true, opacity: 0.85, depthWrite: false });
    const drop = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(), V(0, 1, 0)]), dropMat);
    drop.visible = false;
    sunFrame.add(drop);

    const label = document.createElement('button');
    label.type = 'button';
    label.className = 'plabel';
    label.dataset.body = p.id;
    label.style.setProperty('--dot', p.color);
    labelsEl?.appendChild(label);
    label.addEventListener('click', () => { wake(); onFirstInteract?.(); onPick?.(p.id); });

    bodies.set(p.id, { p, holder, tilt, spin, extra, orbit, orbitMat, drop, dropMat, label, radius: r, from: r, to: r, spinAngle: Math.random() * Math.PI * 2 });
  }
  const sunLabel = document.createElement('button');
  sunLabel.type = 'button';
  sunLabel.className = 'plabel plabel--sun';
  sunLabel.dataset.body = 'sun';
  labelsEl?.appendChild(sunLabel);
  sunLabel.addEventListener('click', () => { wake(); onPick?.('sun'); });

  // ---------------------------------------------------------------- asteroid belt
  const BELT_N = 1400;
  const rockGeo = new THREE.IcosahedronGeometry(0.16, 0);
  const rockMat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, flatShading: true });
  const belt = new THREE.InstancedMesh(rockGeo, rockMat, BELT_N);
  const m4 = new THREE.Matrix4(); const q = new THREE.Quaternion(); const e = new THREE.Euler(); const sc = V();
  const rockCol = new THREE.Color();
  for (let i = 0; i < BELT_N; i += 1) {
    const u = (N.rnd() + N.rnd()) / 2;
    const a = BELT.inner + (BELT.outer - BELT.inner) * u;
    const R = orbitRadius(a);
    const ang = N.rnd() * Math.PI * 2;
    const y = (N.rnd() + N.rnd() + N.rnd() - 1.5) * 0.9;
    e.set(N.rnd() * 6, N.rnd() * 6, N.rnd() * 6);
    q.setFromEuler(e);
    const s = 0.35 + N.rnd() ** 3 * 1.8;
    sc.set(s * (0.8 + N.rnd() * 0.5), s * (0.7 + N.rnd() * 0.4), s);
    m4.compose(V(R * Math.cos(ang), y, R * Math.sin(ang)), q, sc);
    belt.setMatrixAt(i, m4);
    rockCol.setHSL(0.07 + N.rnd() * 0.05, 0.12 + N.rnd() * 0.15, 0.32 + N.rnd() * 0.25);
    belt.setColorAt(i, rockCol);
  }
  belt.instanceMatrix.needsUpdate = true;
  sunFrame.add(belt);

  // ---------------------------------------------------------------- orrery chart grid (stronger in light mode)
  const gridPts = [];
  const gridR = orbitRadius(32) + 6;
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    gridPts.push(V(Math.cos(a) * SUN_VIEW_RADIUS * 2.2, 0, Math.sin(a) * SUN_VIEW_RADIUS * 2.2), V(Math.cos(a) * gridR, 0, Math.sin(a) * gridR));
  }
  for (let i = 0; i < 360; i += 5) {
    const a = (i / 360) * Math.PI * 2;
    const len = i % 30 === 0 ? 4 : 1.6;
    gridPts.push(V(Math.cos(a) * gridR, 0, Math.sin(a) * gridR), V(Math.cos(a) * (gridR + len), 0, Math.sin(a) * (gridR + len)));
  }
  const gridMat = new THREE.LineBasicMaterial({ color: 0x9aa6d8, transparent: true, opacity: 0.08, depthWrite: false });
  const grid = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(gridPts), gridMat);
  sunFrame.add(grid);
  const rimPts = [];
  for (let i = 0; i <= 360; i += 1) rimPts.push(V(Math.cos(i * DEG) * gridR, 0, Math.sin(i * DEG) * gridR));
  const rim = new THREE.Line(new THREE.BufferGeometry().setFromPoints(rimPts), gridMat);
  sunFrame.add(rim);

  // ---------------------------------------------------------------- ecliptic reference plane (toggle)
  const eclipticGroup = new THREE.Group();
  sunFrame.add(eclipticGroup);
  const planeMat = new THREE.MeshBasicMaterial({ color: 0x6fb6ff, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false });
  const planeDisc = new THREE.Mesh(new THREE.CircleGeometry(gridR, 128), planeMat);
  planeDisc.rotation.x = -Math.PI / 2;
  planeDisc.renderOrder = -1;
  eclipticGroup.add(planeDisc);
  const planeGridPts = [];
  for (let rr = 24; rr < gridR; rr += 24) {
    for (let i = 0; i < 180; i += 1) {
      const a0 = (i / 180) * Math.PI * 2; const a1 = ((i + 1) / 180) * Math.PI * 2;
      planeGridPts.push(V(rr * Math.cos(a0), 0.02, rr * Math.sin(a0)), V(rr * Math.cos(a1), 0.02, rr * Math.sin(a1)));
    }
  }
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    planeGridPts.push(V(Math.cos(a) * 10, 0.02, Math.sin(a) * 10), V(Math.cos(a) * gridR, 0.02, Math.sin(a) * gridR));
  }
  const planeGridMat = new THREE.LineBasicMaterial({ color: 0x8fd0ff, transparent: true, opacity: 0.32, depthWrite: false });
  eclipticGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(planeGridPts), planeGridMat));
  const eclipticRimPts = [];
  for (let i = 0; i <= 240; i += 1) eclipticRimPts.push(V(Math.cos(i / 240 * Math.PI * 2) * gridR, 0.02, Math.sin(i / 240 * Math.PI * 2) * gridR));
  const eclipticRimMat = new THREE.LineBasicMaterial({ color: 0x9fe0ff, transparent: true, opacity: 0.7, depthWrite: false });
  eclipticGroup.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(eclipticRimPts), eclipticRimMat));
  eclipticGroup.visible = false;

  // ---------------------------------------------------------------- barycenter marker (teaching view)
  const baryGroup = new THREE.Group();
  baryFrame.add(baryGroup);
  const baryMat = new THREE.MeshBasicMaterial({ color: 0x66f0ff });
  const baryCore = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 14), baryMat);
  baryGroup.add(baryCore);
  const baryRingMat = new THREE.MeshBasicMaterial({ color: 0x66f0ff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false });
  for (const rot of [[Math.PI / 2, 0, 0], [0, 0, 0], [0, Math.PI / 2, 0]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.09, 8, 48), baryRingMat);
    ring.rotation.set(rot[0], rot[1], rot[2]);
    baryGroup.add(ring);
  }
  const baryGlowMat = new THREE.SpriteMaterial({ map: glowTexture([[0, 'rgba(140,245,255,0.9)'], [0.4, 'rgba(80,210,255,0.3)'], [1, 'rgba(60,180,255,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const baryGlow = new THREE.Sprite(baryGlowMat);
  baryGlow.scale.setScalar(7);
  baryGroup.add(baryGlow);
  // Sun's path around the barycenter (recent history), plus a line joining Sun centre and barycenter
  const SUNPATH_N = 260;
  const sunPathGeo = new THREE.BufferGeometry();
  sunPathGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SUNPATH_N * 3), 3));
  sunPathGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(SUNPATH_N * 3), 3));
  const sunPathMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false });
  const sunPath = new THREE.Line(sunPathGeo, sunPathMat);
  sunPath.frustumCulled = false;
  baryFrame.add(sunPath);
  const joinGeo = new THREE.BufferGeometry().setFromPoints([V(), V(1, 0, 0)]);
  const joinMat = new THREE.LineDashedMaterial({ color: 0x66f0ff, transparent: true, opacity: 0.8, dashSize: 0.5, gapSize: 0.35, depthWrite: false });
  const joinLine = new THREE.Line(joinGeo, joinMat);
  baryFrame.add(joinLine);
  baryGroup.visible = false; sunPath.visible = false; joinLine.visible = false;
  const baryLabel = document.createElement('span');
  baryLabel.className = 'notelabel notelabel--bary';
  baryLabel.dataset.body = 'bary';
  labelsEl?.appendChild(baryLabel);
  const baryDistLabel = document.createElement('span');
  baryDistLabel.className = 'notelabel';
  baryDistLabel.dataset.body = 'barydist';
  labelsEl?.appendChild(baryDistLabel);


  // ---------------------------------------------------------------- galactic travel: trails, flight path, dust, arrows
  const TRAIL_N = 300;
  const TRAIL_DAYS = 365.25 * 2.3;
  const trailGroup = new THREE.Group();
  scene.add(trailGroup);
  const trails = new Map();
  function makeTrail(color, opacity) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL_N * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TRAIL_N * 3), 3));
    const m = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity, depthWrite: false });
    const line = new THREE.Line(g, m);
    line.frustumCulled = false;
    trailGroup.add(line);
    return { line, g, m, color: new THREE.Color(color) };
  }
  for (const p of PLANETS) trails.set(p.id, makeTrail(p.color, 0.95));
  const sunTrail = makeTrail('#ffb347', 1);
  sunTrail.line.renderOrder = 3;

  // the Sun's straight flight path ahead (direction of travel) with arrow heads
  const pathGroup = new THREE.Group();
  scene.add(pathGroup);
  const flightMat = new THREE.LineDashedMaterial({ color: 0xffd27a, transparent: true, opacity: 0.55, dashSize: 4, gapSize: 3, depthWrite: false });
  const flightLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(-420, 0, 0), V(260, 0, 0)]), flightMat);
  flightLine.computeLineDistances();
  pathGroup.add(flightLine);
  const arrowMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.9 });
  const arrows = [];
  for (let i = 0; i < 3; i += 1) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.6, 5, 16), arrowMat);
    cone.rotation.z = -Math.PI / 2;
    pathGroup.add(cone);
    arrows.push(cone);
  }
  // galactic plane reference: a faint wide grid lying flat (xz), through the flight path
  const galPlanePts = [];
  for (let z = -120; z <= 120; z += 24) { galPlanePts.push(V(-420, -0.05, z), V(300, -0.05, z)); }
  for (let x = -420; x <= 300; x += 24) { galPlanePts.push(V(x, -0.05, -120), V(x, -0.05, 120)); }
  const galPlaneMat = new THREE.LineBasicMaterial({ color: 0x9aa6d8, transparent: true, opacity: 0.07, depthWrite: false });
  const galPlane = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(galPlanePts), galPlaneMat);
  pathGroup.add(galPlane);

  // flowing galactic dust / reference stars: fixed in the galaxy, so they stream backwards past the Sun
  const DUST_N = 1500;
  const dustSpan = 760;
  const dustBase = new Float32Array(DUST_N * 3);
  const dustPos = new Float32Array(DUST_N * 3);
  for (let i = 0; i < DUST_N; i += 1) {
    dustBase[i * 3] = N.rnd() * dustSpan;
    dustBase[i * 3 + 1] = (N.rnd() + N.rnd() + N.rnd() - 1.5) * 150;
    dustBase[i * 3 + 2] = (N.rnd() + N.rnd() + N.rnd() - 1.5) * 190;
    // keep dust out of the very middle so it frames the helices
    if (Math.abs(dustBase[i * 3 + 1]) < 30 && Math.abs(dustBase[i * 3 + 2]) < 40) dustBase[i * 3 + 1] += dustBase[i * 3 + 1] < 0 ? -34 : 34;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({ size: 2.2, map: dot, color: 0xbcd2ff, transparent: true, opacity: 0.75, depthWrite: false, sizeAttenuation: false, blending: THREE.AdditiveBlending });
  const dust = new THREE.Points(dustGeo, dustMat);
  dust.frustumCulled = false;
  scene.add(dust);

  // 3D labels: travel direction, galactic plane, angle
  function noteLabel(cls, body) {
    const el = document.createElement('span');
    el.className = 'notelabel ' + cls;
    el.dataset.body = body;
    labelsEl?.appendChild(el);
    return el;
  }
  const travelAnchor = new THREE.Object3D();
  const galPlaneAnchor = new THREE.Object3D();
  const angleAnchor = new THREE.Object3D();
  scene.add(travelAnchor, galPlaneAnchor, angleAnchor);
  const travelLabel = noteLabel('notelabel--travel', 'travel');
  const galPlaneLabel = noteLabel('', 'galplane');

  // angle arc between the flight path and the ecliptic (drawn in the plane spanned by x and the tilted ecliptic normal)
  const angleGroup = new THREE.Group();
  scene.add(angleGroup);
  const arcMat = new THREE.LineBasicMaterial({ color: 0x9fe0ff, transparent: true, opacity: 0.95, depthWrite: false });
  const arcPts = [];
  const ARC_R = 24;
  for (let i = 0; i <= 40; i += 1) {
    const a = (i / 40) * GALACTIC_TILT_DEG * DEG;
    arcPts.push(V(ARC_R * Math.cos(a), ARC_R * Math.sin(a), 0));
  }
  angleGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(arcPts), arcMat));
  const normalLen = 40;
  const eclNormal = V(-Math.sin(GALACTIC_TILT_DEG * DEG), Math.cos(GALACTIC_TILT_DEG * DEG), 0);
  const normalLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(), eclNormal.clone().multiplyScalar(normalLen)]), arcMat);
  angleGroup.add(normalLine);
  // ecliptic plane patch around the Sun in the galactic view (a disc in the tilted ecliptic)
  const patchMat = new THREE.MeshBasicMaterial({ color: 0x6fb6ff, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false });
  angleAnchor.position.copy(eclNormal).multiplyScalar(normalLen * 0.72).add(V(ARC_R * 0.5, ARC_R * 0.55, 0));

  const galaxyExtras = [trailGroup, pathGroup, dust];
  for (const o of galaxyExtras) o.visible = false;
  angleGroup.visible = false;

  function applyGalaxyTheme(dark) {
    dustMat.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
    dustMat.color.set(dark ? 0xbcd2ff : 0x3a3250);
    dustMat.opacity = dark ? 0.75 : 0.5;
    dustMat.needsUpdate = true;
    flightMat.color.set(dark ? 0xffd27a : 0xb86a10);
    arrowMat.color.set(dark ? 0xffd27a : 0xc8781a);
    galPlaneMat.color.set(dark ? 0x9aa6d8 : 0x7a5a30);
    galPlaneMat.opacity = dark ? 0.07 : 0.2;
    arcMat.color.set(dark ? 0x9fe0ff : 0x2f6fb8);
    for (const t of [...trails.values(), sunTrail]) {
      t.m.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
      t.needsUpdate = true;
    }
  }

  const GAL_TILT = GALACTIC_TILT_DEG * DEG;
  const tmpV = V();
  function updateGalaxy(wob) {
    const g = galaxyAmount();
    const on = g > 0.001;
    for (const o of galaxyExtras) o.visible = on;
    angleGroup.visible = on && showEcliptic;
    if (!on) return;
    const travel = galaxyTravel(days, days0);
    const sx = travel + (wob.x * Math.cos(GAL_TILT) - wob.y * Math.sin(GAL_TILT));
    // trails
    const lightMix = isDark() ? 0 : 0.5;
    const writeTrail = (t, fn, boost) => {
      const pos = t.g.attributes.position;
      const col = t.g.attributes.color;
      const c = t.color.clone().lerp(new THREE.Color(0x3a2a14), lightMix);
      for (let i = 0; i < TRAIL_N; i += 1) {
        const f = i / (TRAIL_N - 1);
        const d = days - TRAIL_DAYS * (1 - f);
        const q = fn(d);
        pos.setXYZ(i, q.x, q.y, q.z);
        const fade = Math.min(1, (0.06 + 0.94 * f ** 1.3) * boost * 1.25);
        col.setXYZ(i, c.r * fade, c.g * fade, c.b * fade);
      }
      pos.needsUpdate = true; col.needsUpdate = true;
    };
    const rel = (v, d, w) => {
      const x = v.x + w.x; const y = v.y + w.y;
      return { x: x * Math.cos(GAL_TILT) - y * Math.sin(GAL_TILT) + galaxyTravel(d, days0), y: x * Math.sin(GAL_TILT) + y * Math.cos(GAL_TILT), z: v.z + w.z };
    };
    for (const b of bodies.values()) {
      writeTrail(trails.get(b.p.id), (d) => rel(planetHelio(b.p.id, d, tiltScale), d, sunWobbleScene(d, tiltScale)), b.p.id === focusId ? 1 : focusId ? 0.55 : 0.9);
    }
    writeTrail(sunTrail, (d) => { const w = sunWobbleScene(d, tiltScale); const q = rel({ x: 0, y: 0, z: 0 }, d, w); return q; }, 1.0);
    void sx;
    // flight path & arrows
    pathGroup.position.set(travel, 0, 0);
    arrows.forEach((c, i) => { c.position.set(120 + i * 34, 0, 0); });
    const narrow = innerWidth < 761;
    travelAnchor.position.set(travel + (narrow ? 105 : 150), narrow ? 16 : 7, 0);
    galPlaneAnchor.position.set(travel - (narrow ? 70 : 150), 0, narrow ? 70 : 110);
    angleGroup.position.set(travel + wob.x * Math.cos(GAL_TILT) - wob.y * Math.sin(GAL_TILT), wob.x * Math.sin(GAL_TILT) + wob.y * Math.cos(GAL_TILT), wob.z);
    angleAnchor.position.add(angleGroup.position);
    // dust streaming backwards relative to the travelling Sun
    const off = ((travel % dustSpan) + dustSpan) % dustSpan;
    for (let i = 0; i < DUST_N; i += 1) {
      let x = dustBase[i * 3] - off;
      x = ((x + dustSpan * 0.62) % dustSpan + dustSpan) % dustSpan - dustSpan * 0.62;
      dustPos[i * 3] = x + travel;
      dustPos[i * 3 + 1] = dustBase[i * 3 + 1];
      dustPos[i * 3 + 2] = dustBase[i * 3 + 2];
    }
    dustGeo.attributes.position.needsUpdate = true;
  }
  function galaxyAmount() { return frameBlend; }

  // ---------------------------------------------------------------- state
  let days = 0;
  let speed = 2;
  let focusId = null;
  let showOrbits = true;
  let showLabels = true;
  let themeFlash = 0;
  let tiltScale = 1;
  let frameMode = 'helio';
  let showEcliptic = false;
  let showBary = false;
  let days0 = 0;
  let days0Set = false;
  let frameBlend = 0; // 0 = heliocentric layout, 1 = galactic layout
  let frameTween = null;
  let labelTexts = { bary: '', tilt: (id, deg) => '' };

  rebuildOrbits();

  function placeBodies() {
    const wob = sunWobbleScene(days, tiltScale);
    sunFrame.position.set(wob.x, wob.y, wob.z);
    for (const b of bodies.values()) {
      const o = planetHelio(b.p.id, days, tiltScale);
      b.holder.position.set(o.x, o.y, o.z);
      b.drop.geometry.setFromPoints([V(o.x, o.y, o.z), V(o.x, 0, o.z)]);
    }
    belt.rotation.y = (meanMotionDegPerDay(2.7) * days * DEG) % (Math.PI * 2);
    const earth = bodies.get('earth');
    earth.extra.moonPivot.rotation.y = ((days / 27.32) % 1) * Math.PI * 2;
    sunLight.position.copy(sunFrame.getWorldPosition(V()));
    updateSunPath();
    updateGalaxy(wob);
  }

  function rebuildOrbits() {
    for (const b of bodies.values()) {
      const pts = orbitEllipsePoints(b.p.id, tiltScale, 256).map((q) => V(q.x, q.y, q.z));
      b.orbit.geometry.dispose();
      b.orbit.geometry = new THREE.BufferGeometry().setFromPoints(pts);
    }
  }

  // Sun's recent path around the barycenter, in baryFrame coordinates (barycenter = origin)
  function updateSunPath() {
    const pos = sunPathGeo.attributes.position;
    const col = sunPathGeo.attributes.color;
    const span = 365.25 * 24; // ~24 years: a little more than two Jupiter–Saturn beats
    for (let i = 0; i < SUNPATH_N; i += 1) {
      const d = days - span * (1 - i / (SUNPATH_N - 1));
      const w = sunWobbleScene(d, tiltScale);
      pos.setXYZ(i, w.x, w.y, w.z);
      const f = 0.08 + 0.92 * (i / (SUNPATH_N - 1)) ** 1.5;
      col.setXYZ(i, 1.0 * f, 0.72 * f, 0.3 * f);
    }
    pos.needsUpdate = true; col.needsUpdate = true;
    const w = sunWobbleScene(days, tiltScale);
    joinGeo.setFromPoints([V(0, 0, 0), V(w.x, w.y, w.z)]);
    joinLine.computeLineDistances();
  }

  function applyTheme() {
    const dark = isDark();
    for (const m of starMats) {
      m.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
      m.color.set(dark ? 0xffffff : 0x3a3250);
      m.opacity = dark ? 1 : 0.55;
      m.needsUpdate = true;
    }
    for (const { m, base } of glowMats) {
      m.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
      m.opacity = dark ? base : base * 0.75;
      m.needsUpdate = true;
    }
    ambient.intensity = dark ? 0.09 : 0.62;
    ambient.color.set(dark ? 0x8899cc : 0xfff4e0);
    sunLight.intensity = dark ? 3.1 : 2.4;
    gridMat.color.set(dark ? 0x9aa6d8 : 0x7a5a30);
    gridMat.opacity = dark ? 0.08 : 0.3;
    planeMat.color.set(dark ? 0x6fb6ff : 0x3d7fc4);
    planeMat.opacity = dark ? 0.07 : 0.12;
    planeGridMat.color.set(dark ? 0x8fd0ff : 0x2f6fb8);
    planeGridMat.opacity = dark ? 0.32 : 0.5;
    eclipticRimMat.color.set(dark ? 0x9fe0ff : 0x2f6fb8);
    sunShellMat.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
    sunShellMat.opacity = dark ? 0.22 : 0.12;
    applyGalaxyTheme(dark);
    for (const b of bodies.values()) {
      b.orbitMat.color.set(dark ? b.p.color : new THREE.Color(b.p.color).lerp(new THREE.Color(0x5a3f1e), 0.55));
    }
    renderer.toneMappingExposure = dark ? 1.05 : 0.98;
    refreshOrbits();
    themeFlash = 2;
    wake();
  }
  function refreshOrbits() {
    const dark = isDark();
    for (const b of bodies.values()) {
      b.orbit.visible = showOrbits && frameBlend < 0.5;
      const on = b.p.id === focusId;
      b.orbitMat.opacity = on ? 1 : showEcliptic ? (dark ? 0.85 : 0.9) : dark ? 0.3 : 0.5;
    }
    grid.visible = showOrbits && !showEcliptic;
    rim.visible = showOrbits && !showEcliptic;
    eclipticGroup.visible = showEcliptic;
    for (const b of bodies.values()) {
      b.drop.visible = showEcliptic && showOrbits && b.p.id !== 'earth';
      b.dropMat.opacity = b.p.id === focusId ? 1 : 0.6;
    }
    const baryOn = showBary;
    baryGroup.visible = baryOn; sunPath.visible = baryOn; joinLine.visible = baryOn;
  }

  // ---------------------------------------------------------------- camera & controls
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.rotateSpeed = 0.6;
  controls.zoomSpeed = 0.9;
  controls.minDistance = 3;
  controls.maxDistance = 1100;
  controls.minPolarAngle = 0.02;
  controls.maxPolarAngle = Math.PI - 0.02;
  let inset = { px: 0, top: 0, bottom: 0 };
  let goal = null;
  let viewName = 'overview';
  const probe = new THREE.PerspectiveCamera(40, 1, 0.1, 6000);

  function applyViewOffset(cam) {
    const w = innerWidth; const h = innerHeight;
    const yc = inset.top + (h - inset.top - inset.bottom) / 2;
    const offY = Math.round(h / 2 - yc);
    if (inset.px || offY) cam.setViewOffset(w, h, inset.px, offY, w, h);
    else cam.clearViewOffset();
  }
  // world position of the Sun centre (current frame layout)
  function sunWorld() { return sunFrame.getWorldPosition(V()); }
  function inGalaxy() { return frameMode === 'galaxy'; }

  function fitDistance(view, R) {
    probe.fov = camera.fov; probe.aspect = camera.aspect; probe.near = 0.1; probe.far = 6000;
    applyViewOffset(probe);
    probe.updateProjectionMatrix();
    const dir = V(Math.cos(view.pitch) * Math.sin(view.yaw), Math.sin(view.pitch), Math.cos(view.pitch) * Math.cos(view.yaw));
    const pts = fitPoints(view, R);
    const W = innerWidth; const H = innerHeight;
    const lim = { l: 12 - inset.px * 0, r: W - 12, t: inset.top + 8, b: H - inset.bottom - 8 };
    const ok = (d) => {
      probe.position.copy(dir).multiplyScalar(d);
      probe.lookAt(fitCenter);
      probe.updateMatrixWorld();
      for (const p of pts) {
        const s = p.clone().project(probe);
        if (s.z > 1) return false;
        const x = (s.x + 1) / 2 * W; const y = (1 - s.y) / 2 * H;
        if (x < lim.l || x > lim.r - inset.px * 2 || y < lim.t || y > lim.b) return false;
      }
      return true;
    };
    let lo = 20; let hi = 2400;
    for (let i = 0; i < 26; i += 1) { const mid = (lo + hi) / 2; if (ok(mid)) hi = mid; else lo = mid; }
    return hi;
  }
  const fitR = (v = VIEWS.overview) => orbitRadius(v.fit) + (v.fit > 20 ? 4 : 10);
  const fitCenter = V();
  // points that must stay on screen for a preset view
  function fitPoints(view, R) {
    const pts = [];
    if (inGalaxy()) {
      const c = sunWorld();
      fitCenter.copy(c);
      const back = TRAIL_DAYS * GALAXY_UNITS_PER_DAY * (view.k ?? 1) * 0.92;
      const e = GAL_TILT;
      // helix envelope: the trail box behind the Sun, plus the tilted orbit disc of Neptune
      for (const dx of [30, -back * 0.5, -back]) {
        for (const sy of [-1, 1]) for (const sz of [-1, 1]) pts.push(V(c.x + dx, c.y + sy * 62, c.z + sz * 95));
      }
      pts.push(V(c.x + 120, c.y + 10, c.z), V(c.x + 120, c.y - 10, c.z));
      void e;
      return pts;
    }
    fitCenter.set(0, 0, 0);
    if (view === VIEWS.sun) {
      for (let i = 0; i < 16; i += 1) pts.push(V(17 * Math.cos(i / 16 * Math.PI * 2), 0, 17 * Math.sin(i / 16 * Math.PI * 2)));
      pts.push(V(0, 17, 0), V(0, -17, 0));
      return pts;
    }
    for (let i = 0; i < 24; i += 1) pts.push(V(R * Math.cos((i / 24) * Math.PI * 2), 0, R * Math.sin((i / 24) * Math.PI * 2)));
    pts.push(V(0, SUN_VIEW_RADIUS * 2, 0), V(0, -SUN_VIEW_RADIUS * 2, 0));
    if (view === VIEWS.side) {
      // include heights of the inclined orbits so the tilt is fully visible
      for (const b of bodies.values()) for (const q of orbitEllipsePoints(b.p.id, tiltScale, 24)) pts.push(V(q.x, q.y, q.z));
    }
    return pts;
  }
  function sphericalOf(target) {
    const off = camera.position.clone().sub(target);
    const r = off.length();
    return { r, yaw: Math.atan2(off.x, off.z), pitch: Math.asin(THREE.MathUtils.clamp(off.y / r, -1, 1)) };
  }
  function setView(name) {
    viewName = VIEWS[name] ? name : 'overview';
    focusId = null;
    refreshOrbits();
    controls.minDistance = 3;
    if (inGalaxy()) {
      const g = GALAXY_VIEWS[viewName] || GALAXY_VIEWS.helix;
      const d = fitDistance(g, 0) ;
      startGoal({ target: () => sunWorld(), yaw: g.yaw, pitch: g.pitch, r: d, followSun: true });
      return;
    }
    const v = VIEWS[viewName];
    const d = fitDistance(v, fitR(v));
    startGoal({ target: () => (viewName === 'sun' ? sunWorld() : V(0, 0, 0)), yaw: v.yaw, pitch: v.pitch, r: d });
  }
  function focusDistance(id) {
    const b = bodies.get(id);
    const ringK = b.extra.ring ? 2.4 : 1.25;
    const R = b.to * ringK + (id === 'earth' ? b.to * 2.4 : 0);
    const half = Math.tan((camera.fov * DEG) / 2) * Math.min(1, camera.aspect);
    return Math.max(2.2, (R / half) * 1.9 + b.to);
  }
  function focus(id) {
    if (id === 'sun') {
      focusId = null;
      refreshOrbits();
      startGoal({ target: () => sunWorld(), yaw: sphericalOf(controls.target).yaw, pitch: 18 * DEG, r: SUN_VIEW_RADIUS * (showBary ? 9.5 : 7.5) });
      return;
    }
    if (!bodies.has(id)) return;
    focusId = id;
    refreshOrbits();
    const b = bodies.get(id);
    const sp = sphericalOf(controls.target);
    // look slightly from the sunward side so the lit face is visible
    const pos = b.holder.position;
    const sunYaw = Math.atan2(-pos.x, -pos.z);
    const yaw = sunYaw + 1.1;
    startGoal({ target: () => b.holder.position.clone(), yaw: Number.isFinite(sp.yaw) ? yaw : yaw, pitch: 22 * DEG, r: focusDistance(id) });
    controls.minDistance = Math.max(1, b.to * 1.6);
  }
  function startGoal({ target, yaw, pitch, r, followSun = false }) {
    const from = sphericalOf(controls.target);
    let dyaw = yaw - from.yaw;
    while (dyaw > Math.PI) dyaw -= Math.PI * 2;
    while (dyaw < -Math.PI) dyaw += Math.PI * 2;
    goal = { fromTarget: controls.target.clone(), target, from, yaw: from.yaw + dyaw, pitch, r, t: 0 };
    wake();
  }
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  function stepGoal(dt) {
    if (!goal) return false;
    goal.t = Math.min(1, goal.t + dt / 1.5);
    const k = ease(goal.t);
    const tgt = goal.fromTarget.clone().lerp(goal.target(), k);
    const yaw = goal.from.yaw + (goal.yaw - goal.from.yaw) * k;
    const pitch = goal.from.pitch + (goal.pitch - goal.from.pitch) * k;
    const r = Math.exp(Math.log(goal.from.r) + (Math.log(goal.r) - Math.log(goal.from.r)) * k);
    controls.target.copy(tgt);
    camera.position.set(tgt.x + r * Math.cos(pitch) * Math.sin(yaw), tgt.y + r * Math.sin(pitch), tgt.z + r * Math.cos(pitch) * Math.cos(yaw));
    if (goal.t >= 1) goal = null;
    return true;
  }

  // ---------------------------------------------------------------- picking
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function screenOf(obj, rad = 0) {
    const p = obj.getWorldPosition(V());
    const s = p.clone().project(camera);
    if (s.z > 1 || s.z < -1) return null;
    const rect = canvas.getBoundingClientRect();
    const x = rect.left + ((s.x + 1) / 2) * rect.width;
    const y = rect.top + ((1 - s.y) / 2) * rect.height;
    let rpx = 0;
    if (rad) {
      const dist = p.distanceTo(camera.position);
      rpx = (rad / dist) / Math.tan((camera.fov * DEG) / 2) * (rect.height / 2);
    }
    return { x, y, r: rpx };
  }
  function pickAt(cx, cy) {
    const rect = canvas.getBoundingClientRect();
    ndc.set(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    if (hit) return hit.object.userData.body;
    let best = null; let bestD = 26;
    for (const b of bodies.values()) {
      const s = screenOf(b.holder, b.radius);
      if (!s) continue;
      const d = Math.hypot(s.x - cx, s.y - cy) - s.r;
      if (d < bestD) { bestD = d; best = b.p.id; }
    }
    return best;
  }
  let down = null;
  let dragging = false;
  canvas.addEventListener('pointerdown', (e) => { wake(); onFirstInteract?.(); down = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || down.id !== e.pointerId) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    if (moved > 7) return;
    const id = pickAt(e.clientX, e.clientY);
    if (id) onPick?.(id);
  });
  canvas.addEventListener('pointercancel', () => { down = null; });
  let lastHover = 0;
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || down) return;
    const now = performance.now();
    if (now - lastHover < 90) return;
    lastHover = now;
    canvas.style.cursor = pickAt(e.clientX, e.clientY) ? 'pointer' : '';
  });
  controls.addEventListener('start', () => { dragging = true; goal = null; wake(); onFirstInteract?.(); });
  controls.addEventListener('end', () => { dragging = false; wake(); });
  canvas.addEventListener('wheel', () => { goal = null; wake(); }, { passive: true });

  // ---------------------------------------------------------------- labels
  function placeLabels() {
    if (!labelsEl) return;
    labelsEl.hidden = !showLabels;
    if (!showLabels) return;
    const W = innerWidth; const H = innerHeight;
    const items = [];
    const project = (el, obj, lift, id, prio) => {
      const p = obj.getWorldPosition(V());
      const c = p.clone().project(camera);
      p.y += lift;
      const s = p.project(camera);
      if (s.z > 1 || s.z < -1) { el.style.visibility = 'hidden'; return; }
      const x = ((s.x + 1) / 2) * W; const y = ((1 - s.y) / 2) * H;
      const cy = ((1 - c.y) / 2) * H;
      if (x < -60 || x > W + 60 || y < -30 || y > H + 30) { el.style.visibility = 'hidden'; return; }
      const w = el.offsetWidth || 70; const h = el.offsetHeight || 30;
      items.push({ el, x, y, below: cy + (cy - y) + h + 4, w, h, id, prio: id === focusId ? -1 : prio });
    };
    for (const b of bodies.values()) project(b.label, b.holder, b.radius * (b.extra.ring ? 1.25 : 1.15) + 0.3, b.p.id, 8 - PLANETS.indexOf(b.p) * 0 + (b.p.diameterKm < 20000 ? 1 : 0));
    project(sunLabel, sunMesh, SUN_VIEW_RADIUS * 1.25, 'sun', 2);
    const camDist = camera.position.distanceTo(sunWorld());
    const nearSun = camDist < 150;
    if (showBary && nearSun) {
      project(baryLabel, baryGroup, 2.2, 'bary', 0.5);
      baryDistLabel.textContent = typeof labelTexts.baryDist === 'function' ? labelTexts.baryDist(barycenterFromSunAU(days, tiltScale).rSun) : '';
      project(baryDistLabel, sunMesh, -SUN_VIEW_RADIUS * 1.35, 'barydist', 0.6);
    } else { baryLabel.style.visibility = 'hidden'; baryDistLabel.style.visibility = 'hidden'; }
    if (frameBlend > 0.6) {
      project(travelLabel, travelAnchor, 0, 'travel', 0.4);
      project(galPlaneLabel, galPlaneAnchor, 0, 'galplane', 3);
    } else { travelLabel.style.visibility = 'hidden'; galPlaneLabel.style.visibility = 'hidden'; }
    items.sort((a, b) => a.prio - b.prio);
    const placed = [];
    if (focusId) {
      const fs = screenOf(bodies.get(focusId).holder, bodies.get(focusId).radius * (bodies.get(focusId).extra.ring ? 2.2 : 1.1));
      if (fs) placed.push({ l: fs.x - fs.r, r: fs.x + fs.r, t: fs.y - fs.r, b: fs.y + fs.r, focus: true });
    }
    const hits = (r, self) => placed.some((q) => !(self && q.focus) && r.l < q.r && r.r > q.l && r.t < q.b && r.b > q.t);
    for (const it of items) {
      let rect = { l: it.x - it.w / 2, r: it.x + it.w / 2, t: it.y - it.h, b: it.y };
      let y = it.y;
      if (hits(rect, it.id === focusId)) {
        const alt = { l: rect.l, r: rect.r, t: it.below - it.h, b: it.below };
        if (!hits(alt, it.id === focusId)) { rect = alt; y = it.below; } else rect = null;
      }
      if (!rect) { it.el.style.visibility = 'hidden'; continue; }
      placed.push(rect);
      it.el.style.visibility = '';
      it.el.style.transform = 'translate(' + Math.round(it.x) + 'px,' + Math.round(y) + 'px) translate(-50%, -100%)';
      it.el.classList.toggle('is-focus', it.id === focusId);
    }
  }

  // ---------------------------------------------------------------- sizing
  let lastW = 0; let lastH = 0;
  function resize() {
    const w = innerWidth; const h = innerHeight;
    if (w === lastW && h === lastH) return;
    lastW = w; lastH = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    applyViewOffset(camera);
    camera.updateProjectionMatrix();
    wake();
  }
  function setInset(px, top, bottom) {
    const n = { px: Math.max(0, Math.round(px || 0)), top: Math.max(0, Math.round(top || 0)), bottom: Math.max(0, Math.round(bottom || 0)) };
    if (n.px === inset.px && n.top === inset.top && n.bottom === inset.bottom) return;
    inset = n;
    applyViewOffset(camera);
    camera.updateProjectionMatrix();
    wake();
  }

  // ---------------------------------------------------------------- frame layout (heliocentric ↔ galactic travel)
  const smoothstep = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
  function applyFrameLayout() {
    const b = smoothstep(frameBlend);
    baryFrame.rotation.z = GAL_TILT * b;
    baryFrame.position.set(galaxyTravel(days, days0) * b, 0, 0);
    starGroup.position.x = galaxyTravel(days, days0) * b;
    helioRoot.visible = true;
  }
  function setFrameMode(mode, { instant = false } = {}) {
    if (mode !== 'helio' && mode !== 'galaxy') return;
    if (mode === frameMode && !frameTween) return;
    frameMode = mode;
    const to = mode === 'galaxy' ? 1 : 0;
    if (instant || reduced || softwareGL) { frameBlend = to; frameTween = null; }
    else frameTween = { from: frameBlend, to, t: 0 };
    applyFrameLayout();
    placeBodies();
    refreshOrbits();
    wake();
  }

  // ---------------------------------------------------------------- loop
  let lastActive = performance.now();
  function wake() { lastActive = performance.now(); }
  const lastT = V(1e9, 1e9, 1e9);
  const lastC = V(1e9, 1e9, 1e9);
  const prevFocusPos = V();
  let last = performance.now();
  let frames = 0;
  let renders = 0;
  let lastRenderAt = 0;
  let tickAcc = 0;

  addEventListener('resize', resize);
  resize();
  placeBodies();
  applyTheme();
  {
    const v = VIEWS.overview;
    const d = fitDistance(v, fitR(v));
    camera.position.set(d * Math.cos(v.pitch) * Math.sin(v.yaw), d * Math.sin(v.pitch), d * Math.cos(v.pitch) * Math.cos(v.yaw));
    controls.target.set(0, 0, 0);
    controls.update();
  }

  function loop(now) {
    requestAnimationFrame(loop);
    if (document.hidden) { last = now; return; } // hidden tab: pause simulation and rendering
    const rawDt = Math.max(0, (now - last) / 1000);
    last = now;
    frames += 1;
    const dt = Math.min(0.1, rawDt);
    let active = false;

    // simulated time (real deltaTime, clamped)
    const before = days;
    days = advanceDays(days, rawDt, speed);
    const running = days !== before;
    if (running) {
      active = true;
      placeBodies();
      for (const b of bodies.values()) {
        b.spinAngle += visualSpinRate(b.p.id, speed) * Math.PI * 2 * dt;
        b.spin.rotation.y = b.spinAngle;
        if (b.extra.clouds) b.extra.clouds.rotation.y = b.spinAngle * 1.08;
      }
      // Sun rotates once in ~25 days (shown a little faster so children can see it); never stops relative to planet spin
      sunMesh.rotation.y += dt * 0.22 * [0, 0.6, 1, 1.6][speed];
      sunShell.rotation.y -= dt * 0.05 * [0, 0.6, 1, 1.6][speed];
      sunShell.rotation.x += dt * 0.013;
      tickAcc += rawDt;
      if (tickAcc > 0.2) { tickAcc = 0; onTick?.(days); }
    }
    // planet size transition (view ↔ true scale)
    if (scaleMode.anim < 1) {
      scaleMode.anim = Math.min(1, scaleMode.anim + dt / 0.9);
      const k = ease(scaleMode.anim);
      for (const b of bodies.values()) {
        b.radius = b.from + (b.to - b.from) * k;
        b.holder.scale.setScalar(b.radius);
      }
      active = true;
    }
    // frame transition (heliocentric ↔ galactic)
    if (frameTween) {
      frameTween.t = Math.min(1, frameTween.t + rawDt / 1.8);
      frameBlend = frameTween.from + (frameTween.to - frameTween.from) * frameTween.t;
      if (frameTween.t >= 1) frameTween = null;
      applyFrameLayout();
      placeBodies();
      active = true;
    } else if (frameBlend > 0 && running) {
      applyFrameLayout();
    }
    // follow the focused planet, or the travelling Sun in the galactic view
    const fb = focusId ? bodies.get(focusId) : null;
    const followObj = fb ? fb.holder : frameBlend > 0 ? sunFrame : null;
    if (followObj && !goal) {
      const delta = followObj.getWorldPosition(V()).sub(prevFocusPos);
      if (delta.lengthSq() > 0) { camera.position.add(delta); controls.target.add(delta); }
    }
    if (stepGoal(rawDt)) active = true;
    if (followObj) prevFocusPos.copy(followObj.getWorldPosition(V()));
    else prevFocusPos.copy(sunFrame.getWorldPosition(V()));
    controls.update();
    const settled = controls.target.distanceTo(lastT) < 1e-4 && camera.position.distanceTo(lastC) < 1e-4;
    lastT.copy(controls.target); lastC.copy(camera.position);
    if (!settled || dragging || down) active = true;
    if (themeFlash > 0) { themeFlash -= 1; active = true; }
    if (now - lastActive < 400) active = true;

    // sun shimmer only while something is animating anyway
    if (active && !reduced) {
      rays.material.rotation += dt * 0.02;
      const pulse = 1 + Math.sin(now * 0.0016) * 0.025;
      coreGlow.scale.setScalar(SUN_VIEW_RADIUS * 4.4 * pulse);
      halo.scale.setScalar(SUN_VIEW_RADIUS * 16 * (2 - pulse));
    }
    if (!active) return; // paused + camera still → no redraw at all
    renderer.render(scene, camera);
    renders += 1;
    lastRenderAt = now;
    placeLabels();
  }
  requestAnimationFrame(loop);

  // ---------------------------------------------------------------- api
  return {
    setSpeed(i) { speed = i; wake(); },
    getDays: () => days,
    setDays(d) { days = d; if (!days0Set) { days0 = d; days0Set = true; } placeBodies(); applyFrameLayout(); onTick?.(days); wake(); },
    setScale(mode) {
      if (mode !== 'view' && mode !== 'true') return;
      scaleMode.mode = mode;
      scaleMode.anim = 0;
      for (const b of bodies.values()) { b.from = b.radius; b.to = displayRadius(b.p.id, mode); }
      if (focusId) {
        const id = focusId;
        controls.minDistance = Math.max(1, bodies.get(id).to * 1.6);
        const sp = sphericalOf(controls.target);
        startGoal({ target: () => bodies.get(id).holder.position.clone(), yaw: sp.yaw, pitch: sp.pitch, r: focusDistance(id) });
      }
      wake();
    },
    setOrbits(v) { showOrbits = Boolean(v); refreshOrbits(); wake(); },
    setTiltScale(k) {
      const n = Number(k) === 3 ? 3 : 1;
      if (n === tiltScale) return;
      tiltScale = n;
      rebuildOrbits();
      placeBodies();
      wake();
    },
    get tiltScale() { return tiltScale; },
    setEcliptic(v) { showEcliptic = Boolean(v); refreshOrbits(); wake(); },
    get ecliptic() { return showEcliptic; },
    setBarycenter(v) { showBary = Boolean(v); refreshOrbits(); placeLabels(); wake(); },
    get barycenter() { return showBary; },
    setFrame: setFrameMode,
    get frame() { return frameMode; },
    get frameBlend() { return frameBlend; },
    setNoteText(map) {
      labelTexts = { ...labelTexts, ...map };
      baryLabel.textContent = labelTexts.bary ?? '';
      travelLabel.textContent = labelTexts.travel ?? '';
      galPlaneLabel.textContent = labelTexts.galplane ?? '';
      wake();
    },
    sunBaryDistance: () => barycenterFromSunAU(days, tiltScale).rSun,
    planetHeightAU: (id) => planetHelio(id, days, tiltScale).heightAU,
    softwareGL: () => softwareGL,
    sunWorldX: () => sunWorld().x,
    setLabels(v) { showLabels = Boolean(v); wake(); placeLabels(); },
    setLabelText(map) {
      for (const b of bodies.values()) b.label.textContent = map[b.p.id] ?? b.p.id;
      sunLabel.textContent = map.sun ?? 'Sun';
      wake();
    },
    setView,
    focus,
    // camera snapshot for the guided demo (restore the exact pre-demo framing)
    getCamera() {
      return { position: camera.position.toArray(), target: controls.target.toArray(), focusId, viewName, minDistance: controls.minDistance, sun: sunWorld().toArray() };
    },
    setCamera(snap) {
      if (!snap) return;
      goal = null;
      focusId = snap.focusId && bodies.has(snap.focusId) ? snap.focusId : null;
      viewName = snap.viewName || 'overview';
      controls.minDistance = snap.minDistance ?? 3;
      camera.position.fromArray(snap.position);
      controls.target.fromArray(snap.target);
      if (snap.sun) {
        // the Sun may have travelled since the snapshot: shift by its displacement
        const d = sunWorld().sub(V().fromArray(snap.sun));
        camera.position.add(d); controls.target.add(d);
      }
      prevFocusPos.copy((focusId ? bodies.get(focusId).holder : sunFrame).getWorldPosition(V()));
      refreshOrbits();
      controls.update();
      wake();
    },
    applyTheme,
    setInset,
    get view() { return viewName; },
    get focusId() { return focusId; },
    planetScreen(id) {
      const obj = id === 'sun' ? sunMesh : bodies.get(id)?.holder;
      if (!obj) return null;
      return screenOf(obj, id === 'sun' ? SUN_VIEW_RADIUS : bodies.get(id).radius);
    },
    radiusOf: (id) => bodies.get(id)?.radius ?? null,
    stats: () => ({ frames, renders, idleFor: performance.now() - lastRenderAt, goal: Boolean(goal), days }),
  };
}
