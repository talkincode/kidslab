// Pure optical physics & state model for 3D Rainbow Stage (no DOM/WebGL dependencies)

export const MODES = ['rgb', 'cmy', 'prism'];

export const VIEWS = ['stage', 'backdrop', 'prism', 'top'];

export const RGB_PRESETS = {
  white: { id: 'white', r: 100, g: 100, b: 100, spread: 24 },
  yellow: { id: 'yellow', r: 100, g: 100, b: 0, spread: 28 },
  cyan: { id: 'cyan', r: 0, g: 100, b: 100, spread: 28 },
  magenta: { id: 'magenta', r: 100, g: 0, b: 100, spread: 28 },
  venn: { id: 'venn', r: 100, g: 100, b: 100, spread: 58 },
};

export const CMY_PRESETS = {
  green: { id: 'green', c: 100, m: 0, y: 100 },
  red: { id: 'red', c: 0, m: 100, y: 100 },
  blue: { id: 'blue', c: 100, m: 100, y: 0 },
  dark: { id: 'dark', c: 100, m: 100, y: 100 },
  paper: { id: 'paper', c: 0, m: 0, y: 0 },
};

export const PRISM_MATERIALS = {
  crown: {
    id: 'crown',
    cauchyA: 1.5046,
    cauchyB: 0.0042, // um^2
    apexDeg: 60,
    tintHex: '#d8f3ff',
  },
  crystal: {
    id: 'crystal',
    cauchyA: 1.535,
    cauchyB: 0.0078,
    apexDeg: 60,
    tintHex: '#e6e8ff',
  },
  flint: {
    id: 'flint',
    cauchyA: 1.612,
    cauchyB: 0.0135,
    apexDeg: 60,
    tintHex: '#eef6ff',
  },
};

export const PRISM_FILTERS = {
  white: { id: 'white', minNm: 380, maxNm: 720, beamHex: '#fffdf5' },
  rg: { id: 'rg', minNm: 515, maxNm: 720, beamHex: '#ffe26a' },
  bv: { id: 'bv', minNm: 380, maxNm: 505, beamHex: '#6eb5ff' },
};

export const SPECTRUM_BANDS = [
  { id: 'red', wavelengthNm: 660, hex: '#ff3b30' },
  { id: 'orange', wavelengthNm: 610, hex: '#ff8c1a' },
  { id: 'yellow', wavelengthNm: 580, hex: '#ffd60a' },
  { id: 'green', wavelengthNm: 535, hex: '#30d158' },
  { id: 'cyan', wavelengthNm: 490, hex: '#32d2f2' },
  { id: 'blue', wavelengthNm: 455, hex: '#3b82f6' },
  { id: 'violet', wavelengthNm: 415, hex: '#9b51e0' },
];

export function clamp(value, min, max) {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  return Math.max(min, Math.min(max, num));
}

function toHexByte(n) {
  return Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0');
}

export function rgbToHex(r, g, b) {
  return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;
}

export function createInitialState() {
  return {
    mode: 'rgb',
    view: 'stage',
    rgb: { r: 100, g: 100, b: 100, spread: 34 },
    cmy: { c: 100, m: 0, y: 100 },
    prism: { incidentDeg: 48, material: 'flint', filter: 'white' },
    logs: [],
  };
}

export function cloneState(state) {
  return {
    mode: state.mode,
    view: state.view,
    rgb: { ...state.rgb },
    cmy: { ...state.cmy },
    prism: { ...state.prism },
    logs: Array.isArray(state.logs) ? state.logs.map((entry) => ({ ...entry })) : [],
  };
}

export function setMode(state, mode) {
  if (!MODES.includes(mode)) return state;
  return { ...state, mode };
}

export function setRgb(state, patch) {
  const next = { ...state.rgb };
  if ('r' in patch) next.r = Math.round(clamp(patch.r, 0, 100));
  if ('g' in patch) next.g = Math.round(clamp(patch.g, 0, 100));
  if ('b' in patch) next.b = Math.round(clamp(patch.b, 0, 100));
  if ('spread' in patch) next.spread = Math.round(clamp(patch.spread, 0, 100));
  return { ...state, rgb: next };
}

export function applyRgbPreset(state, presetId) {
  const preset = RGB_PRESETS[presetId];
  if (!preset) return state;
  return {
    ...state,
    mode: 'rgb',
    rgb: { r: preset.r, g: preset.g, b: preset.b, spread: preset.spread },
  };
}

export function setCmy(state, patch) {
  const next = { ...state.cmy };
  if ('c' in patch) next.c = Math.round(clamp(patch.c, 0, 100));
  if ('m' in patch) next.m = Math.round(clamp(patch.m, 0, 100));
  if ('y' in patch) next.y = Math.round(clamp(patch.y, 0, 100));
  return { ...state, cmy: next };
}

export function applyCmyPreset(state, presetId) {
  const preset = CMY_PRESETS[presetId];
  if (!preset) return state;
  return {
    ...state,
    mode: 'cmy',
    cmy: { c: preset.c, m: preset.m, y: preset.y },
  };
}

export function setPrism(state, patch) {
  const next = { ...state.prism };
  if ('incidentDeg' in patch) next.incidentDeg = Math.round(clamp(patch.incidentDeg, 26, 72));
  if ('material' in patch && PRISM_MATERIALS[patch.material]) next.material = patch.material;
  if ('filter' in patch && PRISM_FILTERS[patch.filter]) next.filter = patch.filter;
  return { ...state, prism: next };
}

export function computeRgbMix(rgb) {
  const r = clamp(rgb.r, 0, 100);
  const g = clamp(rgb.g, 0, 100);
  const b = clamp(rgb.b, 0, 100);
  const r255 = Math.round((r / 100) * 255);
  const g255 = Math.round((g / 100) * 255);
  const b255 = Math.round((b / 100) * 255);
  const hex = rgbToHex(r255, g255, b255);
  const luminance = Math.round((0.2126 * r + 0.7152 * g + 0.0722 * b));
  const hiR = r >= 65;
  const hiG = g >= 65;
  const hiB = b >= 65;
  const loR = r <= 20;
  const loG = g <= 20;
  const loB = b <= 20;

  let colorKey = 'custom';
  if (r <= 10 && g <= 10 && b <= 10) colorKey = 'dark';
  else if (hiR && hiG && hiB && Math.max(r, g, b) - Math.min(r, g, b) <= 22) colorKey = 'white';
  else if (hiR && hiG && loB) colorKey = 'yellow';
  else if (loR && hiG && hiB) colorKey = 'cyan';
  else if (hiR && loG && hiB) colorKey = 'magenta';
  else if (hiR && loG && loB) colorKey = 'red';
  else if (loR && hiG && loB) colorKey = 'green';
  else if (loR && loG && hiB) colorKey = 'blue';
  else if (r > b + 20 && g > 30) colorKey = 'warm';
  else if (b > r + 20) colorKey = 'cool';

  const activeCount = (r > 10 ? 1 : 0) + (g > 10 ? 1 : 0) + (b > 10 ? 1 : 0);
  return { r255, g255, b255, hex, luminance, colorKey, activeCount };
}

export function computeCmyMix(cmy) {
  const c = clamp(cmy.c, 0, 100) / 100;
  const m = clamp(cmy.m, 0, 100) / 100;
  const y = clamp(cmy.y, 0, 100) / 100;

  // Realistic subtractive pigment absorption:
  // Cyan absorbs Red, Magenta absorbs Green, Yellow absorbs Blue.
  const absorbR = clamp(c * 0.92 + m * 0.04 + y * 0.02, 0, 0.94);
  const absorbG = clamp(m * 0.92 + c * 0.08 + y * 0.03, 0, 0.94);
  const absorbB = clamp(y * 0.92 + m * 0.08 + c * 0.04, 0, 0.94);

  const r255 = Math.round((1 - absorbR) * 255);
  const g255 = Math.round((1 - absorbG) * 255);
  const b255 = Math.round((1 - absorbB) * 255);
  const hex = rgbToHex(r255, g255, b255);
  const luminance = Math.round(((0.2126 * r255 + 0.7152 * g255 + 0.0722 * b255) / 255) * 100);

  const hiC = c >= 0.65;
  const hiM = m >= 0.65;
  const hiY = y >= 0.65;
  const loC = c <= 0.2;
  const loM = m <= 0.2;
  const loY = y <= 0.2;

  let colorKey = 'custom';
  if (c <= 0.1 && m <= 0.1 && y <= 0.1) colorKey = 'paper';
  else if (hiC && hiM && hiY) colorKey = 'charcoal';
  else if (hiC && loM && hiY) colorKey = 'green';
  else if (loC && hiM && hiY) colorKey = 'red';
  else if (hiC && hiM && loY) colorKey = 'blue';
  else if (hiC && loM && loY) colorKey = 'cyan';
  else if (loC && hiM && loY) colorKey = 'magenta';
  else if (loC && loM && hiY) colorKey = 'yellow';

  const absorbed = [];
  if (c >= 0.35) absorbed.push('R');
  if (m >= 0.35) absorbed.push('G');
  if (y >= 0.35) absorbed.push('B');

  const reflected = ['R', 'G', 'B'].filter((ch) => !absorbed.includes(ch));

  return { r255, g255, b255, hex, luminance, colorKey, absorbed, reflected };
}

export function cauchyIndex(materialId, wavelengthNm) {
  const mat = PRISM_MATERIALS[materialId] || PRISM_MATERIALS.flint;
  const lamUm = clamp(wavelengthNm, 380, 750) / 1000;
  return mat.cauchyA + mat.cauchyB / (lamUm * lamUm);
}

export function tracePrismRay(incidentDeg, materialId, wavelengthNm) {
  const mat = PRISM_MATERIALS[materialId] || PRISM_MATERIALS.flint;
  const n = cauchyIndex(materialId, wavelengthNm);
  const A = (mat.apexDeg * Math.PI) / 180;
  const i1 = (clamp(incidentDeg, 5, 85) * Math.PI) / 180;
  const sinR1 = Math.sin(i1) / n;
  const r1 = Math.asin(clamp(sinR1, -0.999, 0.999));
  const r2 = A - r1;
  const sinI2 = n * Math.sin(r2);

  if (sinI2 >= 0.999) {
    return {
      wavelengthNm,
      n: Number(n.toFixed(4)),
      tir: true,
      r1Deg: Number(((r1 * 180) / Math.PI).toFixed(2)),
      r2Deg: Number(((r2 * 180) / Math.PI).toFixed(2)),
      exitDeg: null,
      deviationDeg: null,
    };
  }

  const i2 = Math.asin(clamp(sinI2, -0.999, 0.999));
  const deviationRad = i1 + i2 - A;
  return {
    wavelengthNm,
    n: Number(n.toFixed(4)),
    tir: false,
    r1Deg: Number(((r1 * 180) / Math.PI).toFixed(2)),
    r2Deg: Number(((r2 * 180) / Math.PI).toFixed(2)),
    exitDeg: Number(((i2 * 180) / Math.PI).toFixed(2)),
    deviationDeg: Number(((deviationRad * 180) / Math.PI).toFixed(2)),
  };
}

export function computePrismSpectrum(prism) {
  const incidentDeg = clamp(prism.incidentDeg, 26, 72);
  const material = PRISM_MATERIALS[prism.material] ? prism.material : 'flint';
  const filter = PRISM_FILTERS[prism.filter] ? PRISM_FILTERS[prism.filter] : PRISM_FILTERS.white;

  const rays = SPECTRUM_BANDS.map((band) => {
    const trace = tracePrismRay(incidentDeg, material, band.wavelengthNm);
    const transmitted = band.wavelengthNm >= filter.minNm && band.wavelengthNm <= filter.maxNm && !trace.tir;
    return {
      ...band,
      ...trace,
      transmitted,
    };
  });

  const nonTir = rays.filter((r) => !r.tir);
  const redRay = rays[0];
  const violetRay = rays[rays.length - 1];
  const angularSpreadDeg =
    !redRay.tir && !violetRay.tir
      ? Number(Math.abs(violetRay.deviationDeg - redRay.deviationDeg).toFixed(2))
      : nonTir.length >= 2
        ? Number(Math.abs(nonTir[nonTir.length - 1].deviationDeg - nonTir[0].deviationDeg).toFixed(2))
        : 0;

  return {
    incidentDeg,
    material,
    filter: filter.id,
    beamHex: filter.beamHex,
    rays,
    visibleCount: rays.filter((r) => r.transmitted).length,
    hasTir: rays.some((r) => r.tir),
    redDeviationDeg: redRay.deviationDeg,
    violetDeviationDeg: violetRay.deviationDeg,
    angularSpreadDeg,
  };
}

export function buildSnapshotEntry(state) {
  if (state.mode === 'rgb') {
    const mix = computeRgbMix(state.rgb);
    return {
      mode: 'rgb',
      colorKey: mix.colorKey,
      hex: mix.hex,
      r: state.rgb.r,
      g: state.rgb.g,
      b: state.rgb.b,
    };
  }
  if (state.mode === 'cmy') {
    const mix = computeCmyMix(state.cmy);
    return {
      mode: 'cmy',
      colorKey: mix.colorKey,
      hex: mix.hex,
      c: state.cmy.c,
      m: state.cmy.m,
      y: state.cmy.y,
    };
  }
  const spec = computePrismSpectrum(state.prism);
  return {
    mode: 'prism',
    material: spec.material,
    filter: spec.filter,
    incidentDeg: spec.incidentDeg,
    spreadDeg: spec.angularSpreadDeg,
    visibleCount: spec.visibleCount,
  };
}

export function appendLog(state, entry, limit = 12) {
  const next = [entry, ...(state.logs || [])].slice(0, limit);
  return { ...state, logs: next };
}

export function clearLogs(state) {
  return { ...state, logs: [] };
}
