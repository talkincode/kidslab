/**
 * Cloud Factory — Pure Meteorology & Water-Cycle Physics Model
 * Zero DOM / Three.js dependencies so it can be deterministically unit-tested.
 */

export const PARAM_BOUNDS = Object.freeze({
  temp: { min: -5, max: 40, step: 1, default: 24 },
  humidity: { min: 20, max: 100, step: 1, default: 68 },
  aloftTemp: { min: -35, max: 5, step: 1, default: -10 },
  wind: { min: 0, max: 100, step: 1, default: 42 },
});

export const PRESETS = Object.freeze({
  sunnyCumulus: Object.freeze({
    id: 'sunnyCumulus',
    temp: 24,
    humidity: 68,
    aloftTemp: -10,
    wind: 42,
    nuclei: true,
  }),
  coastalStratus: Object.freeze({
    id: 'coastalStratus',
    temp: 14,
    humidity: 88,
    aloftTemp: 2,
    wind: 35,
    nuclei: true,
  }),
  highCirrus: Object.freeze({
    id: 'highCirrus',
    temp: 18,
    humidity: 36,
    aloftTemp: -28,
    wind: 68,
    nuclei: true,
  }),
  thunderstorm: Object.freeze({
    id: 'thunderstorm',
    temp: 34,
    humidity: 92,
    aloftTemp: -24,
    wind: 75,
    nuclei: true,
  }),
  snowMountain: Object.freeze({
    id: 'snowMountain',
    temp: -1,
    humidity: 84,
    aloftTemp: -26,
    wind: 65,
    nuclei: true,
  }),
  noNuclei: Object.freeze({
    id: 'noNuclei',
    temp: 26,
    humidity: 88,
    aloftTemp: -12,
    wind: 48,
    nuclei: false,
  }),
});

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function round1(v) {
  return Math.round(v * 10) / 10;
}

export function normalizeParams(raw = {}) {
  const b = PARAM_BOUNDS;
  return {
    temp: clamp(Number.isFinite(Number(raw.temp)) ? Number(raw.temp) : b.temp.default, b.temp.min, b.temp.max),
    humidity: clamp(Number.isFinite(Number(raw.humidity)) ? Number(raw.humidity) : b.humidity.default, b.humidity.min, b.humidity.max),
    aloftTemp: clamp(Number.isFinite(Number(raw.aloftTemp)) ? Number(raw.aloftTemp) : b.aloftTemp.default, b.aloftTemp.min, b.aloftTemp.max),
    wind: clamp(Number.isFinite(Number(raw.wind)) ? Number(raw.wind) : b.wind.default, b.wind.min, b.wind.max),
    nuclei: raw.nuclei !== undefined ? Boolean(raw.nuclei) : true,
  };
}

/**
 * Tetens approximation for saturation vapor pressure (hPa) over liquid water.
 */
export function saturationVaporPressure(tempC) {
  return 6.1078 * Math.exp((17.27 * tempC) / (tempC + 237.3));
}

/**
 * Dew point temperature (°C) from air temperature (°C) and relative humidity (%).
 */
export function computeDewPoint(tempC, humidityPct) {
  const rh = clamp(humidityPct, 1, 100) / 100;
  const gamma = Math.log(rh) + (17.27 * tempC) / (tempC + 237.3);
  const td = (237.3 * gamma) / (17.27 - gamma);
  return Math.min(tempC, td);
}

/**
 * Compute full meteorological state from user-controlled parameters.
 */
export function computeAtmosphere(rawParams = {}) {
  const p = normalizeParams(rawParams);
  const es = saturationVaporPressure(p.temp);
  const ea = es * (p.humidity / 100);
  const dewPoint = computeDewPoint(p.temp, p.humidity);
  const dewSpread = Math.max(0, p.temp - dewPoint);

  // Environmental lapse rate (°C / km) between surface (0 km) and 5 km reference
  const lapseRate = clamp((p.temp - p.aloftTemp) / 5.0, 3.0, 11.5);

  // Espy approximation for Lifting Condensation Level (km), nudged lower by strong orographic wind lift
  const windLiftFactor = 1 - 0.14 * (p.wind / 100);
  const lclKm = clamp(0.125 * dewSpread * windLiftFactor + 0.45, 0.45, 9.8);

  // 0 °C freezing level altitude (km)
  const freezingLevelKm = p.temp <= 0 ? 0 : clamp(p.temp / lapseRate, 0, 12);

  // Evaporation rate (0-100): solar warmth + sea breeze + drying potential
  const warmthFactor = clamp((p.temp + 5) / 45, 0, 1);
  const dryGap = clamp(1.12 - (p.humidity / 100) * 0.42, 0.55, 1.1);
  const evapRate = Math.round(clamp((warmthFactor * 62 + (p.wind / 100) * 28 + 10) * dryGap, 4, 100));

  // Convection / instability index (0-100)
  const lapseScore = clamp((lapseRate - 3.5) / 6.5, 0, 1);
  const moistScore = clamp((p.humidity - 20) / 80, 0, 1);
  const convection = Math.round(clamp(lapseScore * 52 + warmthFactor * 28 + moistScore * 20, 0, 100));

  // Orographic lift index (0-100): sea breeze driving moist air up windward mountain slope
  const orographicLift = Math.round(clamp((p.wind / 100) * 78 + moistScore * 22, 0, 100));

  // Cloud classification
  let cloudType = 'clear';
  let cloudBaseKm = lclKm;
  let cloudTopKm = lclKm;
  let cloudCoverage = 0;
  let cloudDarkness = 0;
  let suppressedByNoNuclei = false;
  const supersaturated = p.humidity >= 68 && lclKm <= 5.0;

  if (!p.nuclei) {
    // Without condensation nuclei (sea salt / dust), vapor stays clear even when supersaturated
    suppressedByNoNuclei = p.humidity >= 52;
    cloudType = 'clear';
    cloudCoverage = supersaturated ? 0.06 : 0.0;
    cloudBaseKm = lclKm;
    cloudTopKm = lclKm + 0.2;
    cloudDarkness = 0;
  } else if (p.humidity < 30 && p.aloftTemp > -18 && p.wind < 55) {
    cloudType = 'clear';
    cloudCoverage = 0.05;
    cloudBaseKm = lclKm;
    cloudTopKm = lclKm + 0.2;
    cloudDarkness = 0;
  } else if (convection >= 66 && p.humidity >= 72 && lclKm <= 3.6) {
    // Towering Cumulonimbus storm cloud with anvil top
    cloudType = 'cumulonimbus';
    cloudBaseKm = clamp(lclKm, 0.7, 2.6);
    cloudTopKm = clamp(8.8 + (convection - 66) * 0.075, 8.8, 11.4);
    cloudCoverage = clamp(0.78 + (p.humidity - 72) * 0.008, 0.78, 1.0);
    cloudDarkness = clamp(0.62 + (convection - 66) * 0.011, 0.62, 0.96);
  } else if (p.humidity <= 46 && p.aloftTemp <= -18) {
    // High-altitude thin ice-crystal Cirrus
    cloudType = 'cirrus';
    cloudBaseKm = clamp(7.8 + (46 - p.humidity) * 0.05, 7.6, 9.4);
    cloudTopKm = clamp(cloudBaseKm + 1.1, 8.8, 10.8);
    cloudCoverage = clamp(0.28 + (p.wind / 100) * 0.28, 0.26, 0.58);
    cloudDarkness = 0.05;
  } else if (convection < 38 && p.humidity >= 66 && lclKm <= 2.4) {
    // Low flat layered Stratus
    cloudType = 'stratus';
    cloudBaseKm = clamp(lclKm, 0.5, 1.9);
    cloudTopKm = clamp(cloudBaseKm + 0.85 + (p.humidity - 66) * 0.015, 1.2, 3.0);
    cloudCoverage = clamp(0.64 + (p.humidity - 66) * 0.01, 0.64, 0.96);
    cloudDarkness = clamp(0.25 + (p.humidity - 66) * 0.012, 0.25, 0.62);
  } else if (p.humidity >= 36 || orographicLift >= 52) {
    // Puffy convective Cumulus
    cloudType = 'cumulus';
    cloudBaseKm = clamp(lclKm, 0.9, 3.8);
    const thickness = 1.1 + (convection / 100) * 2.4 + (orographicLift / 100) * 0.7;
    cloudTopKm = clamp(cloudBaseKm + thickness, cloudBaseKm + 1.0, 6.8);
    cloudCoverage = clamp(0.28 + moistScore * 0.52 + (p.wind / 100) * 0.14, 0.24, 0.88);
    cloudDarkness = clamp(0.06 + Math.max(0, p.humidity - 65) * 0.011, 0.06, 0.45);
  }

  const cloudBaseTemp = p.temp - lapseRate * cloudBaseKm;
  const cloudThicknessKm = Math.max(0, cloudTopKm - cloudBaseKm);

  // Precipitation type & intensity
  let precipType = 'none';
  let precipIntensity = 0;

  if (cloudType !== 'clear' && cloudType !== 'cirrus' && cloudCoverage >= 0.42) {
    if (cloudType === 'cumulonimbus') {
      if (convection >= 74 && freezingLevelKm <= 5.2 && p.humidity >= 80) {
        precipType = 'hail';
        precipIntensity = clamp(0.75 + (convection - 74) * 0.01, 0.75, 1.0);
      } else {
        precipType = 'shower';
        precipIntensity = clamp(0.68 + (p.humidity - 72) * 0.012, 0.68, 0.96);
      }
    } else if (p.temp <= 1.5 && cloudBaseTemp <= 0 && (p.humidity >= 66 || orographicLift >= 56)) {
      precipType = 'snow';
      precipIntensity = clamp(0.45 + (p.humidity - 64) * 0.015, 0.45, 0.95);
    } else if (cloudType === 'stratus' && p.humidity >= 76) {
      precipType = 'drizzle';
      precipIntensity = clamp(0.32 + (p.humidity - 76) * 0.018, 0.32, 0.72);
    } else if (cloudType === 'cumulus' && (p.humidity >= 78 || (p.humidity >= 70 && orographicLift >= 64))) {
      precipType = 'shower';
      precipIntensity = clamp(0.4 + (p.humidity - 70) * 0.018, 0.4, 0.84);
    }
  }

  const lightningActive = cloudType === 'cumulonimbus' && convection >= 68;
  const rainShadow = p.wind >= 45 && cloudCoverage >= 0.45;

  let cycleState = 'evaporating';
  if (precipType !== 'none') {
    cycleState = 'precipitating';
  } else if (cloudType !== 'clear') {
    cycleState = 'condensing';
  } else if (suppressedByNoNuclei) {
    cycleState = 'blocked';
  }

  return {
    params: p,
    saturationVaporPressure: round1(es),
    actualVaporPressure: round1(ea),
    dewPoint: round1(dewPoint),
    lapseRate: round1(lapseRate),
    lclKm: round1(lclKm),
    freezingLevelKm: round1(freezingLevelKm),
    cloudBaseKm: round1(cloudBaseKm),
    cloudTopKm: round1(cloudTopKm),
    cloudThicknessKm: round1(cloudThicknessKm),
    cloudBaseTemp: round1(cloudBaseTemp),
    evapRate,
    convection,
    orographicLift,
    cloudType,
    cloudCoverage: round1(cloudCoverage * 100) / 100,
    cloudDarkness: round1(cloudDarkness * 100) / 100,
    precipType,
    precipIntensity: round1(precipIntensity * 100) / 100,
    lightningActive,
    rainShadow,
    suppressedByNoNuclei,
    supersaturated,
    cycleState,
  };
}

export function createSnapshot(atm, seq = 1) {
  return {
    id: seq,
    temp: atm.params.temp,
    humidity: atm.params.humidity,
    aloftTemp: atm.params.aloftTemp,
    wind: atm.params.wind,
    nuclei: atm.params.nuclei,
    cloudType: atm.cloudType,
    precipType: atm.precipType,
    lclKm: atm.lclKm,
    freezingLevelKm: atm.freezingLevelKm,
  };
}
