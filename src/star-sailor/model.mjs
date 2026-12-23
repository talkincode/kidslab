// Pure astronomical navigation & celestial geometry model for Star Sailor (no DOM dependencies)

export const DEG2RAD = Math.PI / 180;
export const RAD2DEG = 180 / Math.PI;

export const MIN_LAT = -60;
export const MAX_LAT = 90;
export const MIN_HOUR = 20;
export const MAX_HOUR = 29; // 20:00 to next-day 05:00
export const QUIZ_TOLERANCE_DEG = 3;

export const WAYPOINTS = [
  { id: 'arctic', lat: 85, icon: '🧊', zh: '北极冰海', en: 'Arctic Sea' },
  { id: 'beijing', lat: 40, icon: '🏮', zh: '北京同纬', en: 'Beijing Lat' },
  { id: 'changsha', lat: 30, icon: '⛵', zh: '长沙与上海海域', en: 'Changsha & Shanghai' },
  { id: 'equator', lat: 0, icon: '🌴', zh: '赤道无风带', en: 'Equator' },
  { id: 'sydney', lat: -34, icon: '🦘', zh: '悉尼南洋', en: 'Sydney Sea' },
];

// Local Sidereal Time (hours) at 21:00 local time for each season
// Produces the classic Big Dipper handle orientation: Spring->East, Summer->South, Autumn->West, Winter->North
export const SEASONS = {
  spring: {
    id: 'spring',
    lstAt21: 11.0,
    handleDir: 'east',
    zh: '春',
    en: 'Spring',
    dirZh: '东',
    dirEn: 'East',
    sayingZh: '斗柄东指，天下皆春',
    sayingEn: 'Handle points East — Spring arrives',
  },
  summer: {
    id: 'summer',
    lstAt21: 17.0,
    handleDir: 'south',
    zh: '夏',
    en: 'Summer',
    dirZh: '南',
    dirEn: 'South',
    sayingZh: '斗柄南指，天下皆夏',
    sayingEn: 'Handle points South — Summer arrives',
  },
  autumn: {
    id: 'autumn',
    lstAt21: 23.0,
    handleDir: 'west',
    zh: '秋',
    en: 'Autumn',
    dirZh: '西',
    dirEn: 'West',
    sayingZh: '斗柄西指，天下皆秋',
    sayingEn: 'Handle points West — Autumn arrives',
  },
  winter: {
    id: 'winter',
    lstAt21: 5.0,
    handleDir: 'north',
    zh: '冬',
    en: 'Winter',
    dirZh: '北',
    dirEn: 'North',
    sayingZh: '斗柄北指，天下皆冬',
    sayingEn: 'Handle points North — Winter arrives',
  },
};

export const SEASON_ORDER = ['spring', 'summer', 'autumn', 'winter'];

// Real J2000 equatorial coordinates (RA in hours, Dec in degrees)
export const POLARIS = {
  id: 'polaris',
  nameZh: '北极星',
  nameEn: 'Polaris',
  ra: 2.53,
  dec: 89.26,
  mag: 1.98,
  color: 0xfff0b8,
};

export const SOUTH_POLE = {
  id: 'south_pole',
  nameZh: '南天极',
  nameEn: 'South Celestial Pole',
  ra: 0,
  dec: -90,
};

export const CONSTELLATIONS = {
  bigDipper: {
    id: 'bigDipper',
    nameZh: '北斗七星（大熊座）',
    nameEn: 'Big Dipper (Ursa Major)',
    color: 0x7dd3fc,
    stars: [
      { id: 'dubhe', nameZh: '天枢', nameEn: 'Dubhe', ra: 11.06, dec: 61.75, mag: 1.79 },
      { id: 'merak', nameZh: '天璇', nameEn: 'Merak', ra: 11.03, dec: 56.38, mag: 2.37 },
      { id: 'phecda', nameZh: '天玑', nameEn: 'Phecda', ra: 11.90, dec: 53.69, mag: 2.44 },
      { id: 'megrez', nameZh: '天权', nameEn: 'Megrez', ra: 12.26, dec: 57.03, mag: 3.31 },
      { id: 'alioth', nameZh: '玉衡', nameEn: 'Alioth', ra: 12.90, dec: 55.96, mag: 1.77 },
      { id: 'mizar', nameZh: '开阳', nameEn: 'Mizar', ra: 13.40, dec: 54.93, mag: 2.27 },
      { id: 'alkaid', nameZh: '瑶光', nameEn: 'Alkaid', ra: 13.79, dec: 49.31, mag: 1.86 },
    ],
    edges: [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [3, 4], [4, 5], [5, 6],
    ],
  },
  cassiopeia: {
    id: 'cassiopeia',
    nameZh: '仙后座 (W形)',
    nameEn: 'Cassiopeia (W)',
    color: 0xc4b5fd,
    stars: [
      { id: 'caph', nameZh: '王良一', nameEn: 'Caph', ra: 0.15, dec: 59.15, mag: 2.27 },
      { id: 'schedar', nameZh: '王良四', nameEn: 'Schedar', ra: 0.68, dec: 56.54, mag: 2.23 },
      { id: 'gammaCas', nameZh: '策星', nameEn: 'Gamma Cas', ra: 0.95, dec: 60.72, mag: 2.47 },
      { id: 'ruchbah', nameZh: '阁道三', nameEn: 'Ruchbah', ra: 1.43, dec: 60.24, mag: 2.68 },
      { id: 'segin', nameZh: '阁道二', nameEn: 'Segin', ra: 1.91, dec: 63.67, mag: 3.37 },
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4]],
  },
  orion: {
    id: 'orion',
    nameZh: '猎户座',
    nameEn: 'Orion',
    color: 0xfdba74,
    stars: [
      { id: 'betelgeuse', nameZh: '参宿四', nameEn: 'Betelgeuse', ra: 5.92, dec: 7.41, mag: 0.5, color: 0xff9f68 },
      { id: 'bellatrix', nameZh: '参宿五', nameEn: 'Bellatrix', ra: 5.42, dec: 6.35, mag: 1.64 },
      { id: 'mintaka', nameZh: '参宿三', nameEn: 'Mintaka', ra: 5.53, dec: -0.30, mag: 2.23 },
      { id: 'alnilam', nameZh: '参宿二', nameEn: 'Alnilam', ra: 5.60, dec: -1.20, mag: 1.69 },
      { id: 'alnitak', nameZh: '参宿一', nameEn: 'Alnitak', ra: 5.68, dec: -1.94, mag: 1.77 },
      { id: 'saiph', nameZh: '参宿六', nameEn: 'Saiph', ra: 5.80, dec: -9.67, mag: 2.09 },
      { id: 'rigel', nameZh: '参宿七', nameEn: 'Rigel', ra: 5.24, dec: -8.20, mag: 0.13, color: 0xbae6fd },
    ],
    edges: [
      [0, 1], [1, 2], [2, 3], [3, 4], [4, 0],
      [2, 6], [4, 5], [5, 6],
    ],
  },
  crux: {
    id: 'crux',
    nameZh: '南十字座',
    nameEn: 'Southern Cross (Crux)',
    color: 0xfde047,
    stars: [
      { id: 'acrux', nameZh: '十字架二', nameEn: 'Acrux', ra: 12.44, dec: -63.10, mag: 0.77 },
      { id: 'mimosa', nameZh: '十字架三', nameEn: 'Mimosa', ra: 12.80, dec: -59.69, mag: 1.25 },
      { id: 'gacrux', nameZh: '十字架一', nameEn: 'Gacrux', ra: 12.52, dec: -57.11, mag: 1.63, color: 0xfdba74 },
      { id: 'imai', nameZh: '十字架四', nameEn: 'Imai', ra: 12.25, dec: -58.75, mag: 2.80 },
    ],
    edges: [[0, 2], [1, 3]],
  },
};

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function clampLatitude(latDeg) {
  const n = Number(latDeg);
  if (!Number.isFinite(n)) return 40;
  return clamp(Math.round(n * 10) / 10, MIN_LAT, MAX_LAT);
}

export function clampHour(hour) {
  const n = Number(hour);
  if (!Number.isFinite(n)) return 21;
  return clamp(n, MIN_HOUR, MAX_HOUR);
}

export function normalizeSeason(season) {
  return Object.prototype.hasOwnProperty.call(SEASONS, season) ? season : 'spring';
}

export function computeLstHours(season, hour = 21) {
  const s = SEASONS[normalizeSeason(season)];
  const h = clampHour(hour);
  const raw = s.lstAt21 + (h - 21) * 1.0027379;
  return ((raw % 24) + 24) % 24;
}

/**
 * Convert equatorial coordinates (RA in hours, Dec in degrees) to local horizontal coordinates
 * (altDeg: -90..+90, azDeg: 0=North, 90=East, 180=South, 270=West).
 */
export function equatorialToHorizontal(raHours, decDeg, latDeg, lstHours) {
  const lat = latDeg * DEG2RAD;
  const dec = decDeg * DEG2RAD;
  const ha = (lstHours - raHours) * 15 * DEG2RAD;

  const sinAlt = Math.sin(dec) * Math.sin(lat) + Math.cos(dec) * Math.cos(lat) * Math.cos(ha);
  const alt = Math.asin(clamp(sinAlt, -1, 1));

  // East component and North component
  const east = -Math.cos(dec) * Math.sin(ha);
  const north = Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.sin(lat) * Math.cos(ha);
  let azDeg = Math.atan2(east, north) * RAD2DEG;
  azDeg = ((azDeg % 360) + 360) % 360;

  return {
    altDeg: alt * RAD2DEG,
    azDeg,
    visible: alt * RAD2DEG >= 0,
  };
}

/**
 * Convert equatorial coordinates to local Cartesian unit vector in celestialSpinGroup frame:
 * +Y = North Celestial Pole, rotation.y = -lstRad, parent rotation.x = (lat - 90) deg.
 */
export function equatorialToUnitVec(raHours, decDeg) {
  const ra = raHours * 15 * DEG2RAD;
  const dec = decDeg * DEG2RAD;
  return {
    x: Math.cos(dec) * Math.sin(ra),
    y: Math.sin(dec),
    z: Math.cos(dec) * Math.cos(ra),
  };
}

/**
 * Convert horizontal coordinates (altDeg, azDeg) to world Cartesian coordinates
 * where -Z = North, +Z = South, +X = East, -X = West, +Y = Zenith.
 */
export function horizontalToCartesian(altDeg, azDeg, radius = 1) {
  const alt = altDeg * DEG2RAD;
  const az = azDeg * DEG2RAD;
  return {
    x: radius * Math.cos(alt) * Math.sin(az),
    y: radius * Math.sin(alt),
    z: -radius * Math.cos(alt) * Math.cos(az),
  };
}

/**
 * Angular separation (in degrees) between two equatorial points.
 */
export function angularSeparationDeg(ra1Hours, dec1Deg, ra2Hours, dec2Deg) {
  const d1 = dec1Deg * DEG2RAD;
  const d2 = dec2Deg * DEG2RAD;
  const dRa = (ra2Hours - ra1Hours) * 15 * DEG2RAD;
  const cosSep = Math.sin(d1) * Math.sin(d2) + Math.cos(d1) * Math.cos(d2) * Math.cos(dRa);
  return Math.acos(clamp(cosSep, -1, 1)) * RAD2DEG;
}

/**
 * Compute full navigation snapshot for the given latitude, season, and night hour.
 */
export function computeNavigationState(latDeg, season = 'spring', hour = 21) {
  const lat = clampLatitude(latDeg);
  const s = normalizeSeason(season);
  const h = clampHour(hour);
  const lstHours = computeLstHours(s, h);

  const polarisHoriz = equatorialToHorizontal(POLARIS.ra, POLARIS.dec, lat, lstHours);
  const ncpAltDeg = lat;
  const scpAltDeg = -lat;

  // Check Southern Cross average altitude
  const cruxAltitudes = CONSTELLATIONS.crux.stars.map(
    (st) => equatorialToHorizontal(st.ra, st.dec, lat, lstHours).altDeg,
  );
  const cruxAvgAltDeg = cruxAltitudes.reduce((a, b) => a + b, 0) / cruxAltitudes.length;

  const hemisphere = lat > 0.5 ? 'north' : lat < -0.5 ? 'south' : 'equator';
  const polarisVisible = lat >= 0;
  const guideMode = lat >= 0 ? 'polaris' : 'crux';
  const sextantAltDeg = Math.abs(lat);
  const sextantBearing = lat >= 0 ? 'N' : 'S';

  return {
    latDeg: lat,
    season: s,
    hour: h,
    lstHours,
    hemisphere,
    guideMode,
    polarisVisible,
    polarisAltDeg: polarisHoriz.altDeg,
    polarisAzDeg: polarisHoriz.azDeg,
    ncpAltDeg,
    scpAltDeg,
    sextantAltDeg,
    sextantBearing,
    cruxAvgAltDeg,
    dipperHandle: SEASONS[s],
  };
}

export function formatClockHour(hour) {
  const h = clampHour(hour);
  const totalMinutes = Math.round(h * 60);
  const hh = Math.floor(totalMinutes / 60) % 24;
  const mm = totalMinutes % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function formatLatitude(latDeg, lang = 'zh') {
  const lat = clampLatitude(latDeg);
  const absStr = Math.abs(lat).toFixed(1);
  if (Math.abs(lat) < 0.05) {
    return lang === 'en' ? '0.0° Equator' : '0.0° 赤道';
  }
  if (lat > 0) {
    return lang === 'en' ? `${absStr}°N` : `北纬 ${absStr}°N`;
  }
  return lang === 'en' ? `${absStr}°S` : `南纬 ${absStr}°S`;
}

export function pickQuizTarget(excludeLat = null, rng = Math.random) {
  const candidates = [-48, -34, -22, 0, 18, 30, 40, 55, 72];
  const pool = excludeLat === null
    ? candidates
    : candidates.filter((v) => Math.abs(v - excludeLat) >= 8);
  const idx = Math.floor(clamp(rng(), 0, 0.999999) * pool.length);
  return pool[idx];
}

export function evaluateLatitudeGuess(guessLatDeg, actualLatDeg, toleranceDeg = QUIZ_TOLERANCE_DEG) {
  const guess = clampLatitude(guessLatDeg);
  const actual = clampLatitude(actualLatDeg);
  const errorDeg = Math.round(Math.abs(guess - actual) * 10) / 10;
  const passed = errorDeg <= toleranceDeg;
  let hint = 'exact';
  if (!passed) {
    hint = guess > actual ? 'too-north' : 'too-south';
  }
  return { guess, actual, errorDeg, passed, hint };
}

export function serializeLog(entries) {
  try {
    return JSON.stringify(Array.isArray(entries) ? entries.slice(0, 12) : []);
  } catch {
    return '[]';
  }
}

export function deserializeLog(raw) {
  if (!raw || typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.latDeg === 'number' && typeof item.season === 'string')
      .slice(0, 12);
  } catch {
    return [];
  }
}
