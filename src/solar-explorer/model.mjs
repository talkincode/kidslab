// Solar System orrery model — zero DOM dependencies, unit-tested in tests/unit/solar-explorer.test.mjs.
//
// Planet data: NASA NSSDCA Planetary Fact Sheet (diameter, period, rotation, moons, temperature,
// obliquity, eccentricity) and JPL "Approximate Positions of the Planets" Table 1 (semi-major axis a,
// mean longitude L at J2000). Orbits are drawn as circles at a; the angle advances with the mean motion
// that Kepler's third law gives: T(years) = a(au)^1.5 for bodies orbiting the Sun.

export const AU_KM = 149597870.7;
export const J2000_MS = Date.UTC(2000, 0, 1, 12, 0, 0);
export const DAY_MS = 86400000;
export const YEAR_DAYS = 365.25;
export const EARTH_DIAMETER_KM = 12756;
export const SUN = Object.freeze({ id: 'sun', diameterKm: 1391400, rotationHours: 609.12, surfaceC: 5500 });

export const PLANETS = Object.freeze([
  { id: 'mercury', speedKms: 47.4, emoji: '☿️', a: 0.38710, L0: 252.25032, diameterKm: 4879, periodDays: 88.0, rotationHours: 1407.6, moons: 0, tempC: 167, tiltDeg: 0.034, e: 0.206, rings: false, color: '#b9b2a8' },
  { id: 'venus', speedKms: 35.0, emoji: '🟡', a: 0.72333, L0: 181.97910, diameterKm: 12104, periodDays: 224.7, rotationHours: -5832.5, moons: 0, tempC: 464, tiltDeg: 177.4, e: 0.007, rings: false, color: '#e8c27a' },
  { id: 'earth', speedKms: 29.8, emoji: '🌍', a: 1.00000, L0: 100.46457, diameterKm: 12756, periodDays: 365.2, rotationHours: 23.9, moons: 1, tempC: 15, tiltDeg: 23.4, e: 0.017, rings: false, color: '#4f9dff' },
  { id: 'mars', speedKms: 24.1, emoji: '🔴', a: 1.52371, L0: 355.44657, diameterKm: 6792, periodDays: 687.0, rotationHours: 24.6, moons: 2, tempC: -65, tiltDeg: 25.2, e: 0.094, rings: false, color: '#e2683c' },
  { id: 'jupiter', speedKms: 13.1, emoji: '🟠', a: 5.20289, L0: 34.39644, diameterKm: 142984, periodDays: 4331, rotationHours: 9.9, moons: 95, tempC: -110, tiltDeg: 3.1, e: 0.049, rings: true, color: '#d9a066' },
  { id: 'saturn', speedKms: 9.7, emoji: '🪐', a: 9.53668, L0: 49.95424, diameterKm: 120536, periodDays: 10747, rotationHours: 10.7, moons: 274, tempC: -140, tiltDeg: 26.7, e: 0.052, rings: true, color: '#e9cf8f' },
  { id: 'uranus', speedKms: 6.8, emoji: '🩵', a: 19.18916, L0: 313.23810, diameterKm: 51118, periodDays: 30589, rotationHours: -17.2, moons: 28, tempC: -195, tiltDeg: 97.8, e: 0.047, rings: true, color: '#9fe3e8' },
  { id: 'neptune', speedKms: 5.4, emoji: '🔵', a: 30.06992, L0: -55.12003, diameterKm: 49528, periodDays: 59800, rotationHours: 16.1, moons: 16, tempC: -200, tiltDeg: 28.3, e: 0.010, rings: true, color: '#4f6fff' },
].map((p) => Object.freeze(p)));

export const PLANET_IDS = PLANETS.map((p) => p.id);
export const isPlanet = (id) => PLANET_IDS.includes(id);
export const planetById = (id) => PLANETS.find((p) => p.id === id) ?? null;

// The asteroid main belt sits roughly between 2.1 and 3.3 au (between Mars and Jupiter).
export const BELT = Object.freeze({ inner: 2.1, outer: 3.3 });

// --------------------------------------------------------------- Kepler's third law
/** Sidereal period in years for a body orbiting the Sun at semi-major axis a (au): T = a^1.5. */
export function keplerPeriodYears(a) {
  if (!Number.isFinite(a) || a <= 0) throw new RangeError('semi-major axis must be a positive number');
  return a ** 1.5;
}
export const keplerPeriodDays = (a) => keplerPeriodYears(a) * YEAR_DAYS;
/** Mean angular speed in degrees per day (n = 360° / T). */
export const meanMotionDegPerDay = (a) => 360 / keplerPeriodDays(a);

export const wrapDeg = (deg) => ((deg % 360) + 360) % 360;
export const daysSinceJ2000 = (ms) => (ms - J2000_MS) / DAY_MS;
export const dateFromDays = (days) => new Date(J2000_MS + days * DAY_MS);

/** Mean ecliptic longitude (deg, 0–360) of a planet "days" after J2000, circular-orbit approximation. */
export function meanLongitude(id, days) {
  const p = planetById(id);
  if (!p) throw new RangeError('unknown planet: ' + id);
  if (!Number.isFinite(days)) throw new RangeError('days must be finite');
  return wrapDeg(p.L0 + meanMotionDegPerDay(p.a) * days);
}

// --------------------------------------------------------------- time speed
// Slider stops: pause / slow / normal / fast — simulated days per real second.
export const SPEEDS = Object.freeze([
  { id: 'pause', daysPerSec: 0 },
  { id: 'slow', daysPerSec: 4 },
  { id: 'normal', daysPerSec: 20 },
  { id: 'fast', daysPerSec: 100 },
]);
export const DEFAULT_SPEED = 2;
export function snapSpeed(v) {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return DEFAULT_SPEED;
  return Math.min(SPEEDS.length - 1, Math.max(0, n));
}
export const daysPerSecond = (index) => SPEEDS[snapSpeed(index)].daysPerSec;

/** Advance the simulated clock by real seconds dt (clamped so a stalled tab never teleports planets). */
export function advanceDays(days, dtSeconds, speedIndex, maxDt = 0.25) {
  const dt = Math.min(maxDt, Math.max(0, Number(dtSeconds) || 0));
  return days + dt * daysPerSecond(speedIndex);
}

// --------------------------------------------------------------- display mappings
// Distances: monotonic power-law compression so Mercury → Neptune fit on one stage.
export const SCALE_MODES = Object.freeze(['view', 'true']);
export const isScaleMode = (m) => SCALE_MODES.includes(m);
export const SUN_VIEW_RADIUS = 8;
export function orbitRadius(a) {
  if (!Number.isFinite(a) || a <= 0) throw new RangeError('a must be positive');
  return 12 + 24 * Math.sqrt(a);
}
export const EARTH_VIEW_RADIUS = 1.5;
export const EARTH_TRUE_RADIUS = 0.45;
/**
 * Planet sphere radius in scene units.
 * view: Earth = 1.5, others ∝ (D/D⊕)^0.55 — keeps order, small worlds stay clickable.
 * true: every planet ∝ D/D⊕ exactly (Earth = 0.45), so Jupiter really is ~11× Earth across.
 */
export function displayRadius(id, mode = 'view') {
  const p = planetById(id);
  if (!p) throw new RangeError('unknown planet: ' + id);
  const ratio = p.diameterKm / EARTH_DIAMETER_KM;
  return mode === 'true' ? EARTH_TRUE_RADIUS * ratio : EARTH_VIEW_RADIUS * ratio ** 0.55;
}
export const sizeVsEarth = (id) => planetById(id).diameterKm / EARTH_DIAMETER_KM;
export const sunVsEarth = () => SUN.diameterKm / EARTH_DIAMETER_KM;

/** Gentle self-spin for the screen (rev / real second); sign keeps Venus & Uranus retrograde. */
export function visualSpinRate(id, speedIndex) {
  const p = planetById(id);
  if (!p) return 0;
  const gain = [0, 0.5, 1, 1.6][snapSpeed(speedIndex)];
  if (gain === 0) return 0;
  const rotDays = Math.abs(p.rotationHours) / 24;
  return Math.sign(p.rotationHours) * 0.35 * Math.sqrt(1 / rotDays) * gain;
}

/** Position (x, z) on the ecliptic plane for a longitude, using the display orbit radius. */
export function orbitPosition(id, days) {
  const p = planetById(id);
  const r = orbitRadius(p.a);
  const lon = (meanLongitude(id, days) * Math.PI) / 180;
  return { x: r * Math.cos(lon), z: -r * Math.sin(lon), r, lonDeg: meanLongitude(id, days) };
}

// --------------------------------------------------------------- facts formatting helpers
export const distanceKm = (id) => planetById(id).a * AU_KM;
export function periodLabel(days) {
  if (!Number.isFinite(days) || days <= 0) return null;
  return days < 1000 ? { value: Math.round(days * 10) / 10, unit: 'day' } : { value: Math.round((days / YEAR_DAYS) * 10) / 10, unit: 'year' };
}
export function rotationLabel(hours) {
  const h = Math.abs(hours);
  const retro = hours < 0;
  return h < 48 ? { value: Math.round(h * 10) / 10, unit: 'hour', retro } : { value: Math.round((h / 24) * 10) / 10, unit: 'day', retro };
}

// --------------------------------------------------------------- explorer notebook
export const NOTEBOOK_GOAL = 3;
/** Notebook = ordered list of distinct planet ids the child has visited (focused). */
export function restoreNotebook(raw) {
  let list = raw;
  if (typeof raw === 'string') {
    try { list = JSON.parse(raw); } catch { return []; }
  }
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const id of list) if (isPlanet(id) && !out.includes(id)) out.push(id);
  return out;
}
/** Returns { list, added } — never mutates; unknown ids and repeats are ignored. */
export function visitPlanet(list, id) {
  const clean = restoreNotebook(list);
  if (!isPlanet(id) || clean.includes(id)) return { list: clean, added: false };
  return { list: [...clean, id], added: true };
}
export const notebookDone = (list) => restoreNotebook(list).length >= NOTEBOOK_GOAL;
export const notebookProgress = (list) => Math.min(NOTEBOOK_GOAL, restoreNotebook(list).length);

/** Observation prompts unlocked by the notebook — open questions answered by looking, not a quiz. */
export function observationPrompts(list) {
  const seen = restoreNotebook(list);
  if (seen.length < NOTEBOOK_GOAL) return [];
  const byA = seen.map(planetById).sort((x, y) => x.a - y.a);
  const near = byA[0];
  const far = byA[byA.length - 1];
  const big = seen.map(planetById).sort((x, y) => y.diameterKm - x.diameterKm)[0];
  return [
    { key: 'speed', near: near.id, far: far.id, ratio: Math.round((keplerPeriodYears(far.a) / keplerPeriodYears(near.a)) * 10) / 10 },
    { key: 'size', big: big.id, ratio: Math.round(sizeVsEarth(big.id) * 10) / 10 },
    { key: 'tilt', id: seen.map(planetById).sort((x, y) => Math.abs(90 - x.tiltDeg) - Math.abs(90 - y.tiltDeg))[0].id },
  ];
}

export function restoreSettings(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  return {
    speed: snapSpeed(s.speed ?? DEFAULT_SPEED),
    scale: isScaleMode(s.scale) ? s.scale : 'view',
    orbits: s.orbits !== false,
    labels: s.labels !== false,
    frame: isFrame(s.frame) ? s.frame : 'helio',
    tilt: isTiltScale(s.tilt) ? Number(s.tilt) : 1,
    ecliptic: s.ecliptic === true,
    bary: s.bary === true,
  };
}

// --------------------------------------------------------------- orbital elements (JPL Table 1, 1800–2050)
// Inclination to the ecliptic I, longitude of the ascending node Ω and longitude of perihelion ϖ (deg),
// plus the planet/Sun mass ratio (Sun = 1) used for the Solar-System barycenter.
export const ORBIT_ELEMENTS = Object.freeze({
  mercury: Object.freeze({ inc: 7.00497902, node: 48.33076593, peri: 77.45779628, ecc: 0.20563593, mass: 1.66012e-7 }),
  venus: Object.freeze({ inc: 3.39467605, node: 76.67984255, peri: 131.60246718, ecc: 0.00677672, mass: 2.44783e-6 }),
  earth: Object.freeze({ inc: 0.0, node: 0.0, peri: 102.93768193, ecc: 0.01671123, mass: 3.04043e-6 }),
  mars: Object.freeze({ inc: 1.84969142, node: 49.55953891, peri: 336.05637041, ecc: 0.09339410, mass: 3.22715e-7 }),
  jupiter: Object.freeze({ inc: 1.30439695, node: 100.47390909, peri: 14.72847983, ecc: 0.04838624, mass: 9.54792e-4 }),
  saturn: Object.freeze({ inc: 2.48599187, node: 113.66242448, peri: 92.59887831, ecc: 0.05386179, mass: 2.85886e-4 }),
  uranus: Object.freeze({ inc: 0.77263783, node: 74.01692503, peri: 170.95427630, ecc: 0.04725744, mass: 4.36624e-5 }),
  neptune: Object.freeze({ inc: 1.77004347, node: 131.78422574, peri: 44.96476227, ecc: 0.00859048, mass: 5.15139e-5 }),
});
export const elementsOf = (id) => ORBIT_ELEMENTS[id] ?? null;

export const TILT_SCALES = Object.freeze([1, 3]);
export const isTiltScale = (k) => TILT_SCALES.includes(Number(k));
export const FRAMES = Object.freeze(['helio', 'galaxy']);
export const isFrame = (f) => FRAMES.includes(f);

const RAD = Math.PI / 180;

/** Solve Kepler's equation M = E − e·sin E (radians) by Newton iteration. */
export function solveKepler(M, e) {
  let E = M + e * Math.sin(M);
  for (let i = 0; i < 12; i += 1) {
    const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= d;
    if (Math.abs(d) < 1e-13) break;
  }
  return E;
}

function ellipsePointAU(p, el, E, tiltScale) {
  const xo = p.a * (Math.cos(E) - el.ecc);
  const yo = p.a * Math.sqrt(1 - el.ecc * el.ecc) * Math.sin(E);
  const w = (el.peri - el.node) * RAD;
  const O = el.node * RAD;
  const I = el.inc * tiltScale * RAD;
  const cw = Math.cos(w); const sw = Math.sin(w);
  const cO = Math.cos(O); const sO = Math.sin(O);
  const cI = Math.cos(I); const sI = Math.sin(I);
  return {
    x: (cw * cO - sw * sO * cI) * xo + (-sw * cO - cw * sO * cI) * yo,
    y: (cw * sO + sw * cO * cI) * xo + (-sw * sO + cw * cO * cI) * yo,
    z: sw * sI * xo + cw * sI * yo,
  };
}

/**
 * Heliocentric ecliptic position in au: { x, y, z, r } with z toward the north ecliptic pole.
 * Mean longitude L = L0 + n·days; mean anomaly M = L − ϖ; the ellipse is oriented by ϖ, Ω and I.
 * tiltScale multiplies the inclination (1 = real, 3 = teaching exaggeration) without changing the
 * in-plane shape. Elements are held at their J2000 values (no secular drift), so positions remain a
 * teaching approximation, not an ephemeris.
 */
export function helioEclipticAU(id, days, tiltScale = 1) {
  const p = planetById(id);
  if (!p) throw new RangeError('unknown planet: ' + id);
  if (!Number.isFinite(days)) throw new RangeError('days must be finite');
  const el = ORBIT_ELEMENTS[id];
  const L = p.L0 + meanMotionDegPerDay(p.a) * days;
  let M = ((L - el.peri) % 360) * RAD;
  if (M > Math.PI) M -= 2 * Math.PI;
  if (M < -Math.PI) M += 2 * Math.PI;
  const v = ellipsePointAU(p, el, solveKepler(M, el.ecc), tiltScale);
  return { ...v, r: Math.hypot(v.x, v.y, v.z) };
}

/** Display scale (scene units per au) — uniform per planet, so the orbit keeps its shape and the mean radius is orbitRadius(a). */
export const displayScale = (a) => orbitRadius(a) / a;

/** Map ecliptic au coordinates to scene coordinates (ecliptic = xz plane, +y = north ecliptic pole). */
export const eclipticToScene = (v, k) => ({ x: v.x * k, y: v.z * k, z: -v.y * k });

/** 3D heliocentric scene position of a planet relative to the Sun's centre. */
export function planetHelio(id, days, tiltScale = 1) {
  const p = planetById(id);
  if (!p) throw new RangeError('unknown planet: ' + id);
  const v = helioEclipticAU(id, days, tiltScale);
  return { ...eclipticToScene(v, displayScale(p.a)), rAU: v.r, heightAU: v.z };
}

/** Points of a planet's orbit ellipse in scene units (heliocentric). */
export function orbitEllipsePoints(id, tiltScale = 1, n = 240) {
  const p = planetById(id);
  if (!p) throw new RangeError('unknown planet: ' + id);
  const el = ORBIT_ELEMENTS[id];
  const k = displayScale(p.a);
  const out = [];
  for (let i = 0; i < n; i += 1) out.push(eclipticToScene(ellipsePointAU(p, el, (i / n) * Math.PI * 2, tiltScale), k));
  return out;
}

/** Largest distance above or below the ecliptic reached on the orbit, in au. */
export function maxEclipticHeightAU(id, tiltScale = 1) {
  const p = planetById(id);
  if (!p) throw new RangeError('unknown planet: ' + id);
  const pts = orbitEllipsePoints(id, tiltScale, 720);
  const k = displayScale(p.a);
  return Math.max(...pts.map((q) => Math.abs(q.y))) / k;
}

// --------------------------------------------------------------- Solar-System barycenter
export const SUN_RADIUS_KM = 695700;
export const SUN_RADIUS_AU = SUN_RADIUS_KM / AU_KM;
/** Scene units per au near the Sun, fixed by the displayed Sun radius (SUN_VIEW_RADIUS ≈ 1 R☉). */
export const SUN_UNITS_PER_AU = SUN_VIEW_RADIUS / SUN_RADIUS_AU;

/**
 * Position of the Solar-System barycenter relative to the Sun, in au (ecliptic frame):
 * B = Σ mᵢ·rᵢ / (M☉ + Σ mᵢ). The Sun's centre relative to the barycenter is −B.
 */
export function barycenterFromSunAU(days, tiltScale = 1) {
  let x = 0; let y = 0; let z = 0; let m = 1;
  for (const p of PLANETS) {
    const v = helioEclipticAU(p.id, days, tiltScale);
    const mp = ORBIT_ELEMENTS[p.id].mass;
    x += mp * v.x; y += mp * v.y; z += mp * v.z;
    m += mp;
  }
  x /= m; y /= m; z /= m;
  const r = Math.hypot(x, y, z);
  return { x, y, z, r, rSun: r / SUN_RADIUS_AU };
}

/** Sun centre relative to the barycenter, in scene units (ecliptic frame, Sun-size scale). */
export function sunWobbleScene(days, tiltScale = 1) {
  const b = barycenterFromSunAU(days, tiltScale);
  return { ...eclipticToScene({ x: -b.x, y: -b.y, z: -b.z }, SUN_UNITS_PER_AU), distSunRadii: b.rSun };
}

// --------------------------------------------------------------- galactic motion (teaching scale)
// The Sun travels around the Milky Way centre at about 220–230 km/s; the ecliptic is tilted about 60°
// to the galactic plane. In the scene the travel direction is +x and the ecliptic is tilted about the
// z axis by GALACTIC_TILT_DEG, so the angle between the flight path and the ecliptic is ~60°.
export const GALACTIC_TILT_DEG = 60;
export const GALACTIC_SPEED_KMS = Object.freeze({ min: 220, max: 230 });
/** Teaching compression: scene units travelled per simulated day (chosen so the helices read clearly). */
export const GALAXY_UNITS_PER_DAY = 0.3;
export const galaxyTravel = (days, days0 = 0) => (days - days0) * GALAXY_UNITS_PER_DAY;

/** Rotate an ecliptic-frame scene vector into the galactic frame (tilt about z). */
export function tiltToGalactic(v, tiltDeg = GALACTIC_TILT_DEG) {
  const t = tiltDeg * RAD;
  const c = Math.cos(t); const s = Math.sin(t);
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c, z: v.z };
}

/**
 * World position of a planet in the galactic-travel frame: the Sun (with its barycentric wobble)
 * advances along +x while the planet orbits it on its own inclined orbit.
 */
export function planetGalaxyPosition(id, days, days0, tiltScale = 1, wobble = true) {
  const h = planetHelio(id, days, tiltScale);
  const sw = wobble ? sunWobbleScene(days, tiltScale) : { x: 0, y: 0, z: 0 };
  const rel = tiltToGalactic({ x: h.x + sw.x, y: h.y + sw.y, z: h.z + sw.z });
  return { x: rel.x + galaxyTravel(days, days0), y: rel.y, z: rel.z };
}
/** World position of the Sun centre in the galactic-travel frame. */
export function sunGalaxyPosition(days, days0, tiltScale = 1, wobble = true) {
  const sw = wobble ? sunWobbleScene(days, tiltScale) : { x: 0, y: 0, z: 0 };
  const rel = tiltToGalactic(sw);
  return { x: rel.x + galaxyTravel(days, days0), y: rel.y, z: rel.z };
}
