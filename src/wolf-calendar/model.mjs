// Pure astronomical geometry model for Werewolf Moon Calendar (no DOM dependency)

export const SYNODIC_MONTH = 29.530588; // days (New Moon to New Moon)
export const SIDEREAL_MONTH = 27.321661; // days (360° orbit relative to stars)
export const ORBIT_TILT_DEG = 5.145; // real inclination between lunar orbit & ecliptic
export const VISUAL_TILT_DEG = 13.5; // exaggerated visual tilt for clear 3D shadow clearance
export const MAX_LOGS = 12;

export const PHASES = Object.freeze([
  {
    id: 'new',
    index: 0,
    icon: '🌑',
    centerDay: 0,
    zh: '新月（朔）',
    en: 'New Moon',
    shortZh: '新月',
    shortEn: 'New',
    wolfZh: '黑漆漆的新月夜，正好隐身溜进城买薯片！💤',
    wolfEn: 'Pitch-dark New Moon — perfect for a stealth chip run! 💤',
  },
  {
    id: 'waxing-crescent',
    index: 1,
    icon: '🌒',
    centerDay: (SYNODIC_MONTH * 1) / 8,
    zh: '峨眉月',
    en: 'Waxing Crescent',
    shortZh: '峨眉月',
    shortEn: 'Waxing Cres.',
    wolfZh: '天边弯弯一缕金丝，小狼提笔写越来越亮的月亮诗。✨',
    wolfEn: 'A slim silver smile — time to write a growing-moon poem! ✨',
  },
  {
    id: 'first-quarter',
    index: 2,
    icon: '🌓',
    centerDay: (SYNODIC_MONTH * 2) / 8,
    zh: '上弦月',
    en: 'First Quarter',
    shortZh: '上弦月',
    shortEn: 'First Qtr.',
    wolfZh: '右半边亮、左半边暗，拍半张脸的酷照刚刚好！📸',
    wolfEn: 'Right half lit, left half dark — half-face photo night! 📸',
  },
  {
    id: 'waxing-gibbous',
    index: 3,
    icon: '🌔',
    centerDay: (SYNODIC_MONTH * 3) / 8,
    zh: '盈凸月',
    en: 'Waxing Gibbous',
    shortZh: '盈凸月',
    shortEn: 'Waxing Gib.',
    wolfZh: '月亮鼓起来啦，森林露营明亮又不刺眼！⛺',
    wolfEn: 'Plump and bright — awesome for forest camping! ⛺',
  },
  {
    id: 'full',
    index: 4,
    icon: '🌕',
    centerDay: (SYNODIC_MONTH * 4) / 8,
    zh: '满月（望）',
    en: 'Full Moon',
    shortZh: '满月',
    shortEn: 'Full',
    wolfZh: '嗷呜——！100% 满月之夜，森林嚎叫音乐会开场！🎵',
    wolfEn: 'Awooo! 100% Full Moon — forest howling concert begins! 🎵',
  },
  {
    id: 'waning-gibbous',
    index: 5,
    icon: '🌖',
    centerDay: (SYNODIC_MONTH * 5) / 8,
    zh: '亏凸月',
    en: 'Waning Gibbous',
    shortZh: '亏凸月',
    shortEn: 'Waning Gib.',
    wolfZh: '满月刚过，晚一点升起，正适合星空晚风舞会。💃',
    wolfEn: 'Just past full — great for a late-rising starlight dance. 💃',
  },
  {
    id: 'last-quarter',
    index: 6,
    icon: '🌗',
    centerDay: (SYNODIC_MONTH * 6) / 8,
    zh: '下弦月',
    en: 'Last Quarter',
    shortZh: '下弦月',
    shortEn: 'Last Qtr.',
    wolfZh: '左半边亮、半夜才升起，狼牙医生今天开门！🦷',
    wolfEn: 'Left half lit, rising at midnight — fang doctor is open! 🦷',
  },
  {
    id: 'waning-crescent',
    index: 7,
    icon: '🌘',
    centerDay: (SYNODIC_MONTH * 7) / 8,
    zh: '残月',
    en: 'Waning Crescent',
    shortZh: '残月',
    shortEn: 'Waning Cres.',
    wolfZh: '黎明前的细钩残月，树林里捉迷藏最刺激！🌲',
    wolfEn: 'A pre-dawn sliver — hide-and-seek in the pines! 🌲',
  },
]);

const LUNAR_DAYS_ZH = [
  '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十',
];

export function normalizeDay(day) {
  const n = Number(day);
  if (!Number.isFinite(n)) return 0;
  const mod = n % SYNODIC_MONTH;
  return mod < 0 ? mod + SYNODIC_MONTH : mod;
}

export function dayToPhaseAngle(day) {
  return (normalizeDay(day) / SYNODIC_MONTH) * Math.PI * 2;
}

export function illuminationFraction(day) {
  const phi = dayToPhaseAngle(day);
  return Math.max(0, Math.min(1, (1 - Math.cos(phi)) / 2));
}

export function illuminationPercent(day) {
  return Math.round(illuminationFraction(day) * 100);
}

export function classifyPhase(day) {
  const d = normalizeDay(day);
  const sector = Math.floor(((d / SYNODIC_MONTH) * 8 + 0.5) % 8);
  return PHASES[sector];
}

export function lunarDateInfo(day) {
  const d = normalizeDay(day);
  const dayNum = Math.min(30, Math.max(1, Math.floor(d) + 1));
  return {
    dayNum,
    zh: `农历${LUNAR_DAYS_ZH[dayNum - 1]}`,
    en: `Lunar Day ${dayNum}`,
  };
}

export function tideState(day) {
  const phi = dayToPhaseAngle(day);
  const strength = Math.abs(Math.cos(phi));
  if (strength >= 0.72) {
    return {
      id: 'spring',
      strength,
      bulgeScale: 1.12 + 0.14 * strength,
      zh: '朔望大潮',
      en: 'Spring Tide',
      detailZh: '日地月近似一线，引潮力叠加最强',
      detailEn: 'Sun-Earth-Moon aligned: tidal pulls reinforce',
    };
  }
  if (strength <= 0.32) {
    return {
      id: 'neap',
      strength,
      bulgeScale: 1.03 + 0.05 * strength,
      zh: '上下弦小潮',
      en: 'Neap Tide',
      detailZh: '日地月呈直角，引潮力相互抵消',
      detailEn: 'Right angle: solar & lunar pulls partly cancel',
    };
  }
  return {
    id: 'moderate',
    strength,
    bulgeScale: 1.07 + 0.07 * strength,
    zh: '过渡平潮',
    en: 'Moderate Tide',
    detailZh: '引潮力处于大潮与小潮之间',
    detailEn: 'Tidal pull between spring and neap',
  };
}

export function eclipseState(day, aligned) {
  if (!aligned) {
    return {
      type: 'none',
      intensity: 0,
      zh: '无食（5.14° 倾角避开地影）',
      en: 'No eclipse (5.14° tilt clears shadow)',
    };
  }
  const phi = dayToPhaseAngle(day);
  const distFull = Math.abs(phi - Math.PI);
  if (distFull <= 0.16) {
    const intensity = Math.max(0.25, 1 - distFull / 0.16);
    return {
      type: 'lunar-total',
      intensity,
      zh: '月全食 · 铜红血月！',
      en: 'Total Lunar Eclipse · Blood Moon!',
    };
  }
  if (distFull <= 0.32) {
    const intensity = Math.max(0.15, (0.32 - distFull) / 0.16) * 0.55;
    return {
      type: 'lunar-partial',
      intensity,
      zh: '月偏食（擦入地影）',
      en: 'Partial Lunar Eclipse',
    };
  }
  const distNew = Math.min(phi, Math.PI * 2 - phi);
  if (distNew <= 0.14) {
    const intensity = Math.max(0.25, 1 - distNew / 0.14);
    return {
      type: 'solar',
      intensity,
      zh: '日食（月球挡住太阳）',
      en: 'Solar Eclipse (Moon blocks Sun)',
    };
  }
  return {
    type: 'none',
    intensity: 0,
    zh: '黄白道已对齐（满月/新月时触发食象）',
    en: 'Aligned (eclipse at Full or New Moon)',
  };
}

function formatHour(h) {
  const norm = ((h % 24) + 24) % 24;
  const hh = Math.floor(norm);
  const mm = Math.round((norm - hh) * 60) % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function moonTransitTimes(day) {
  const frac = normalizeDay(day) / SYNODIC_MONTH;
  const riseHour = (6 + frac * 24) % 24;
  const transitHour = (riseHour + 6) % 24;
  const setHour = (riseHour + 12) % 24;
  return {
    rise: formatHour(riseHour),
    transit: formatHour(transitHour),
    set: formatHour(setHour),
  };
}

/**
 * 3D Moon orbit position in scene coordinates.
 * Sun is along -X (parallel rays travel toward +X), Earth at origin (0,0,0).
 * Counter-clockwise from North Pole (+Y): -X (New) -> +Z (First Q) -> +X (Full) -> -Z (Last Q).
 */
export function moonOrbitPosition(day, aligned = false, orbitRadius = 11.5) {
  const phi = dayToPhaseAngle(day);
  const tiltRad = aligned ? 0 : (VISUAL_TILT_DEG * Math.PI) / 180;
  const x = -orbitRadius * Math.cos(phi);
  const z = orbitRadius * Math.sin(phi);
  // Put orbital nodes near quarters so Full/New clearly clear the shadow when tilted
  const y = orbitRadius * Math.sin(tiltRad) * Math.cos(phi);
  return { x, y, z };
}

export const CHALLENGE_POOL = Object.freeze([
  { id: 'full', promptZh: '小狼今晚要开森林嚎叫音乐会，需要 100% 满月！', promptEn: 'Howling concert tonight — find the 100% Full Moon!' },
  { id: 'new', promptZh: '小狼想隐身溜进城买薯片，请把月球调到新月（朔）！', promptEn: 'Stealth chip run — move the Moon to New Moon!' },
  { id: 'first-quarter', promptZh: '拍半张脸酷照：请调出右半边亮的上弦月！', promptEn: 'Half-face photo night — dial in the First Quarter!' },
  { id: 'last-quarter', promptZh: '狼牙医生只在左半边亮的下弦月开门，快帮小狼找找！', promptEn: 'Fang doctor opens at Last Quarter (left half lit)!' },
  { id: 'waxing-crescent', promptZh: '写一首越来越亮的月亮诗：请调出农历初四左右的峨眉月！', promptEn: 'Growing moon poem — find the Waxing Crescent!' },
  { id: 'waxing-gibbous', promptZh: '森林露营要明亮但不满圆：请调出盈凸月！', promptEn: 'Bright camping night — find the Waxing Gibbous!' },
  { id: 'waning-gibbous', promptZh: '刚过满月的晚风舞会：请调出亏凸月！', promptEn: 'Just past full — find the Waning Gibbous!' },
  { id: 'waning-crescent', promptZh: '黎明前捉迷藏需要暗一点的细钩残月！', promptEn: 'Pre-dawn hide-and-seek — find the Waning Crescent!' },
]);

export function evaluateChallenge(targetPhaseId, currentDay) {
  const current = classifyPhase(currentDay);
  const matched = current.id === targetPhaseId;
  return {
    matched,
    currentPhase: current,
    targetPhase: PHASES.find((p) => p.id === targetPhaseId) || PHASES[0],
  };
}

export function computeSnapshot(state = {}) {
  const day = normalizeDay(state.day ?? 0);
  const aligned = Boolean(state.aligned);
  const phi = dayToPhaseAngle(day);
  const frac = illuminationFraction(day);
  const percent = Math.round(frac * 100);
  const phase = classifyPhase(day);
  const lunar = lunarDateInfo(day);
  const tide = tideState(day);
  const eclipse = eclipseState(day, aligned);
  const times = moonTransitTimes(day);
  const position = moonOrbitPosition(day, aligned, state.orbitRadius ?? 11.5);
  return {
    day,
    aligned,
    phaseAngle: phi,
    illumination: frac,
    illuminationPercent: percent,
    phase,
    lunar,
    tide,
    eclipse,
    times,
    position,
  };
}

export function formatLogEntry(snapshot) {
  return {
    day: Number(snapshot.day.toFixed(2)),
    phaseId: snapshot.phase.id,
    icon: snapshot.phase.icon,
    zh: snapshot.phase.shortZh,
    en: snapshot.phase.shortEn,
    lunarZh: snapshot.lunar.zh,
    lunarEn: snapshot.lunar.en,
    percent: snapshot.illuminationPercent,
    tideId: snapshot.tide.id,
    tideZh: snapshot.tide.zh,
    tideEn: snapshot.tide.en,
    eclipseType: snapshot.eclipse.type,
  };
}

export function serializeLogs(logs) {
  if (!Array.isArray(logs)) return '[]';
  return JSON.stringify(logs.slice(0, MAX_LOGS));
}

export function deserializeLogs(raw) {
  if (!raw || typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item === 'object' && typeof item.phaseId === 'string' && Number.isFinite(item.day))
      .slice(0, MAX_LOGS);
  } catch {
    return [];
  }
}
