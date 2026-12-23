/**
 * Pure astronomical model for Earth Dispatcher (地球调度员) 3D Lab.
 * Zero DOM dependencies. Computes solar longitude, subsolar latitude (declination),
 * Earth-Sun distance (perihelion in early Jan, aphelion in early Jul),
 * solar noon altitude, daylight duration (including polar day 24h / polar night 0h),
 * unit-area insolation intensity, hemisphere seasons, and observation log serialization.
 */

export const DAYS_IN_YEAR = 365;
export const DEFAULT_TILT_DEG = 23.5;
export const MIN_TILT_DEG = 0;
export const MAX_TILT_DEG = 45;
export const MEAN_DISTANCE_MKM = 149.59787;
export const ORBIT_ECCENTRICITY = 0.0167;
export const PERIHELION_DAY = 3;   // Jan 3 (~147.1M km, 0.9833 AU)
export const APHELION_DAY = 185;   // Jul 4 (~152.1M km, 1.0167 AU)

export const SOLAR_TERMS = Object.freeze([
  { id: 'vernal', day: 79, longitudeDeg: 0, month: 3, date: 20, zh: '春分', en: 'Vernal Equinox' },
  { id: 'summer', day: 172, longitudeDeg: 90, month: 6, date: 21, zh: '夏至', en: 'Summer Solstice' },
  { id: 'autumn', day: 265, longitudeDeg: 180, month: 9, date: 22, zh: '秋分', en: 'Autumnal Equinox' },
  { id: 'winter', day: 355, longitudeDeg: 270, month: 12, date: 21, zh: '冬至', en: 'Winter Solstice' },
]);

export const CITIES = Object.freeze([
  {
    id: 'longyearbyen',
    latDeg: 85,
    lonDeg: 15.6,
    icon: '🧊',
    zh: '朗伊尔城',
    en: 'Longyearbyen',
    regionZh: '北极圈内',
    regionEn: 'High Arctic',
  },
  {
    id: 'beijing',
    latDeg: 39.9,
    lonDeg: 116.4,
    icon: '🏮',
    zh: '北京',
    en: 'Beijing',
    regionZh: '北温带',
    regionEn: 'N. Temperate',
  },
  {
    id: 'quito',
    latDeg: 0,
    lonDeg: -78.5,
    icon: '🌴',
    zh: '基多',
    en: 'Quito',
    regionZh: '赤道',
    regionEn: 'Equator',
  },
  {
    id: 'sydney',
    latDeg: -33.9,
    lonDeg: 151.2,
    icon: '🦘',
    zh: '悉尼',
    en: 'Sydney',
    regionZh: '南温带',
    regionEn: 'S. Temperate',
  },
  {
    id: 'antarctica',
    latDeg: -75,
    lonDeg: 76.4,
    icon: '🐧',
    zh: '南极站',
    en: 'Antarctica',
    regionZh: '南极圈内',
    regionEn: 'Antarctic Circle',
  },
]);

const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MONTH_NAMES_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export function normalizeDay(day) {
  const n = Number(day);
  if (!Number.isFinite(n)) return 172;
  let wrapped = ((n - 1) % DAYS_IN_YEAR + DAYS_IN_YEAR) % DAYS_IN_YEAR + 1;
  if (wrapped > DAYS_IN_YEAR) wrapped -= DAYS_IN_YEAR;
  return wrapped;
}

export function clampTilt(tiltDeg) {
  const n = Number(tiltDeg);
  if (!Number.isFinite(n)) return DEFAULT_TILT_DEG;
  return Math.max(MIN_TILT_DEG, Math.min(MAX_TILT_DEG, n));
}

export function getCityById(cityId) {
  return CITIES.find((c) => c.id === cityId) || CITIES[1]; // default Beijing
}

export function dayOfYearToDate(dayOfYear) {
  const d = Math.floor(normalizeDay(dayOfYear));
  let rem = d;
  for (let m = 0; m < 12; m += 1) {
    if (rem <= MONTH_DAYS[m]) {
      const month = m + 1;
      return {
        month,
        day: rem,
        zh: `${month}月${rem}日`,
        en: `${MONTH_NAMES_EN[m]} ${rem}`,
      };
    }
    rem -= MONTH_DAYS[m];
  }
  return { month: 12, day: 31, zh: '12月31日', en: 'Dec 31' };
}

/**
 * Piecewise-anchored solar ecliptic longitude (degrees, 0..360) so the four
 * cardinal solar terms hit exact 0° / 90° / 180° / 270° on Day 79 / 172 / 265 / 355.
 */
export function computeSolarLongitudeDeg(dayOfYear) {
  const d = normalizeDay(dayOfYear);
  const anchors = [
    { day: 79, lon: 0 },
    { day: 172, lon: 90 },
    { day: 265, lon: 180 },
    { day: 355, lon: 270 },
    { day: 79 + DAYS_IN_YEAR, lon: 360 },
  ];
  const shifted = d < 79 ? d + DAYS_IN_YEAR : d;
  for (let i = 0; i < anchors.length - 1; i += 1) {
    const a = anchors[i];
    const b = anchors[i + 1];
    if (shifted >= a.day && shifted <= b.day) {
      const t = (shifted - a.day) / (b.day - a.day);
      return (a.lon + t * (b.lon - a.lon)) % 360;
    }
  }
  return 0;
}

/**
 * Solar declination (subsolar latitude in degrees, -tilt .. +tilt).
 * sin(delta) = sin(obliquity) * sin(solarLongitude)
 */
export function computeSubsolarLatDeg(dayOfYear, axialTiltDeg = DEFAULT_TILT_DEG) {
  const tilt = clampTilt(axialTiltDeg);
  if (tilt === 0) return 0;
  const lonRad = computeSolarLongitudeDeg(dayOfYear) * DEG2RAD;
  const sinDec = Math.sin(tilt * DEG2RAD) * Math.sin(lonRad);
  const clamped = Math.max(-1, Math.min(1, sinDec));
  return Math.asin(clamped) * RAD2DEG;
}

/**
 * Earth-Sun distance using first-order Kepler orbit anchored at perihelion (Jan 3, Day 3).
 * Returns AU and million km. Northern winter (Dec-Jan) is closer than Northern summer (Jun-Jul).
 */
export function computeSunDistance(dayOfYear) {
  const d = normalizeDay(dayOfYear);
  const meanAnomaly = (2 * Math.PI * (d - PERIHELION_DAY)) / DAYS_IN_YEAR;
  const au = 1 - ORBIT_ECCENTRICITY * Math.cos(meanAnomaly);
  const millionKm = au * MEAN_DISTANCE_MKM;
  const yiKm = millionKm / 100; // 亿公里
  let zone = 'mid';
  if (au <= 0.992) zone = 'perihelion';
  else if (au >= 1.008) zone = 'aphelion';
  return {
    au,
    millionKm,
    yiKm,
    zone,
  };
}

/**
 * Maximum solar elevation angle at local solar noon for a given latitude and subsolar latitude.
 */
export function computeNoonAltitudeDeg(latDeg, subsolarLatDeg) {
  const raw = 90 - Math.abs(latDeg - subsolarLatDeg);
  return {
    rawDeg: raw,
    clampedDeg: Math.max(0, Math.min(90, raw)),
  };
}

/**
 * Daylight duration in hours (0..24) using geometric sunrise/sunset hour angle.
 * Handles polar day (24h) and polar night (0h).
 */
export function computeDaylight(latDeg, subsolarLatDeg) {
  const lat = Math.max(-89.999, Math.min(89.999, latDeg));
  const dec = Math.max(-89.999, Math.min(89.999, subsolarLatDeg));
  if (Math.abs(dec) < 1e-6) {
    return { hours: 12, nightHours: 12, polarState: 'normal' };
  }
  const cosH = -Math.tan(lat * DEG2RAD) * Math.tan(dec * DEG2RAD);
  if (cosH <= -1) {
    return { hours: 24, nightHours: 0, polarState: 'polar_day' };
  }
  if (cosH >= 1) {
    return { hours: 0, nightHours: 24, polarState: 'polar_night' };
  }
  const hourAngle = Math.acos(cosH);
  const hours = (2 * hourAngle / Math.PI) * 12;
  return {
    hours,
    nightHours: 24 - hours,
    polarState: 'normal',
  };
}

/**
 * Unit-area solar irradiance factor at solar noon: sin(noonAltitude).
 * Also computes how much ground area a unit cross-section sunbeam spreads over (1 / sin).
 */
export function computeInsolation(noonAltitudeDeg) {
  if (noonAltitudeDeg <= 0) {
    return { ratio: 0, pct: 0, spreadFactor: null };
  }
  const ratio = Math.sin(noonAltitudeDeg * DEG2RAD);
  const pct = Math.round(ratio * 100);
  const spreadFactor = ratio > 0.05 ? 1 / ratio : null;
  return { ratio, pct, spreadFactor };
}

export function getHemisphereSeasons(solarLongitudeDeg, axialTiltDeg = DEFAULT_TILT_DEG) {
  if (clampTilt(axialTiltDeg) < 1) {
    return { north: 'none', south: 'none' };
  }
  const lon = ((solarLongitudeDeg % 360) + 360) % 360;
  // Centered around cardinal points for intuitive teaching:
  // Vernal (0°): Mar 20 -> spring; Summer (90°): Jun 21 -> summer;
  // Autumn (180°): Sep 22 -> autumn; Winter (270°): Dec 21 -> winter.
  // Standard astronomical season boundaries at 0°, 90°, 180°, 270°:
  if (lon >= 0 && lon < 90) return { north: 'spring', south: 'autumn' };
  if (lon >= 90 && lon < 180) return { north: 'summer', south: 'winter' };
  if (lon >= 180 && lon < 270) return { north: 'autumn', south: 'spring' };
  return { north: 'winter', south: 'summer' };
}

export function getNearestSolarTerm(dayOfYear, toleranceDays = 3.5) {
  const d = normalizeDay(dayOfYear);
  for (const term of SOLAR_TERMS) {
    let diff = Math.abs(d - term.day);
    if (diff > DAYS_IN_YEAR / 2) diff = DAYS_IN_YEAR - diff;
    if (diff <= toleranceDays) return term;
  }
  return null;
}

export function computeSnapshot(dayOfYear, axialTiltDeg = DEFAULT_TILT_DEG, cityId = 'beijing') {
  const day = normalizeDay(dayOfYear);
  const tiltDeg = clampTilt(axialTiltDeg);
  const city = getCityById(cityId);
  const dateInfo = dayOfYearToDate(day);
  const solarLongitudeDeg = computeSolarLongitudeDeg(day);
  const subsolarLatDeg = computeSubsolarLatDeg(day, tiltDeg);
  const distance = computeSunDistance(day);
  const noon = computeNoonAltitudeDeg(city.latDeg, subsolarLatDeg);
  const daylight = computeDaylight(city.latDeg, subsolarLatDeg);
  const insolation = computeInsolation(noon.clampedDeg);
  const seasons = getHemisphereSeasons(solarLongitudeDeg, tiltDeg);
  const nearestTerm = getNearestSolarTerm(day);

  let citySeason = seasons.north;
  if (tiltDeg < 1) {
    citySeason = 'none';
  } else if (Math.abs(city.latDeg) < 10) {
    citySeason = 'equatorial';
  } else if (city.latDeg < 0) {
    citySeason = seasons.south;
  }

  return {
    dayOfYear: day,
    dateInfo,
    axialTiltDeg: tiltDeg,
    city,
    solarLongitudeDeg,
    subsolarLatDeg,
    tropicLatDeg: tiltDeg,
    polarCircleLatDeg: Math.max(0, 90 - tiltDeg),
    distance,
    noonAltitudeDeg: noon.clampedDeg,
    rawNoonAltitudeDeg: noon.rawDeg,
    daylightHours: daylight.hours,
    nightHours: daylight.nightHours,
    polarState: daylight.polarState,
    insolationRatio: insolation.ratio,
    insolationPct: insolation.pct,
    beamSpreadFactor: insolation.spreadFactor,
    northSeason: seasons.north,
    southSeason: seasons.south,
    citySeason,
    nearestTerm,
  };
}

export function formatSubsolarLat(latDeg, lang = 'zh') {
  const abs = Math.abs(latDeg).toFixed(1);
  if (Math.abs(latDeg) < 0.05) {
    return lang === 'en' ? '0.0° (Equator)' : '0.0°（赤道）';
  }
  if (lang === 'en') {
    return latDeg > 0 ? `${abs}° N` : `${abs}° S`;
  }
  return latDeg > 0 ? `北纬 ${abs}°` : `南纬 ${abs}°`;
}

export function formatLogEntry(snapshot) {
  return {
    id: `${Math.round(snapshot.dayOfYear)}-${snapshot.axialTiltDeg.toFixed(1)}-${snapshot.city.id}-${Date.now()}`,
    dayOfYear: Math.round(snapshot.dayOfYear),
    dateZh: snapshot.dateInfo.zh,
    dateEn: snapshot.dateInfo.en,
    tiltDeg: Number(snapshot.axialTiltDeg.toFixed(1)),
    cityId: snapshot.city.id,
    cityLatDeg: snapshot.city.latDeg,
    subsolarLatDeg: Number(snapshot.subsolarLatDeg.toFixed(1)),
    noonAltitudeDeg: Number(snapshot.noonAltitudeDeg.toFixed(1)),
    daylightHours: Number(snapshot.daylightHours.toFixed(1)),
    insolationPct: snapshot.insolationPct,
    polarState: snapshot.polarState,
    northSeason: snapshot.northSeason,
    southSeason: snapshot.southSeason,
    citySeason: snapshot.citySeason,
    distanceYiKm: Number(snapshot.distance.yiKm.toFixed(3)),
  };
}

export function serializeLogs(logs) {
  if (!Array.isArray(logs)) return '[]';
  return JSON.stringify(logs.slice(0, 16));
}

export function deserializeLogs(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item === 'object' && Number.isFinite(item.dayOfYear) && typeof item.cityId === 'string')
      .slice(0, 16);
  } catch {
    return [];
  }
}
