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
  };
}
