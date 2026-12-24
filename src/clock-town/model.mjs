/**
 * Pure-function time physics, watchmaking gear kinematics, 24h sky lighting,
 * and bilingual teaching engine for Clock Town (时钟小镇).
 */

export const MINUTES_PER_DAY = 1440;
export const MINUTES_PER_12H = 720;
export const SECONDS_PER_DAY = 86400;
export const SECONDS_PER_12H = 43200;
export const TWO_PI = Math.PI * 2;

export const ARABIC_NUMERALS = ['12', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'];
export const ROMAN_NUMERALS = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

export const SPEED_OPTIONS = [0, 1, 60, 360];

export const TOWN_ORDERS = [
  {
    id: 'bakery',
    target: 420, // 07:00
    start: 380,  // 06:20
    level: 'hour',
    face: '👩‍🍳',
    emoji: '🥐',
    building: 'bakery',
    zh: { action: '叫醒面包房', activity: '热腾腾面包出炉', win: '面包房准时开门！', hint: '整点时，长长的分针指向 12，短时针指向 7。' },
    en: { action: 'Wake the bakery', activity: 'Fresh croissants ready', win: 'The bakery opens on time!', hint: 'For an exact hour, point the long minute hand to 12 and the short hour hand to 7.' },
  },
  {
    id: 'school',
    target: 480, // 08:00
    start: 445,  // 07:25
    level: 'hour',
    face: '🧒',
    emoji: '🚌',
    building: 'school',
    zh: { action: '让校车出发', activity: '早晨校车发车', win: '校车准时出发！', hint: '把分针转到 12，让短时针稳稳指着 8（早上 8:00）。' },
    en: { action: 'Send the school bus', activity: 'Morning bus departs', win: 'The school bus departs on time!', hint: 'Point the minute hand to 12 and the hour hand to 8 (8:00 AM).' },
  },
  {
    id: 'nap',
    target: 750, // 12:30
    start: 700,  // 11:40
    level: 'half',
    face: '🐈',
    emoji: '💤',
    building: 'home',
    zh: { action: '让猫咪午睡', activity: '正午猫咪打盹', win: '午睡时间到啦！', hint: '半点是 30 分：分针指向 6，短时针刚好走到 12 和 1 的正中间。' },
    en: { action: 'Start the cat nap', activity: 'Noon cat nap', win: 'Nap time right on cue!', hint: 'Half past means 30 minutes: minute hand on 6, hour hand halfway between 12 and 1.' },
  },
  {
    id: 'fishing',
    target: 915, // 15:15 (3:15 PM)
    start: 875,  // 14:35
    level: 'quarter',
    face: '🎣',
    emoji: '🐟',
    building: 'harbor',
    zh: { action: '提醒小米去钓鱼', activity: '下午池塘开钓', win: '鱼竿准时甩起来！', hint: '下午 3:15（15:15）：分针指向 3 是 15 分，短时针刚过 3 一点点。' },
    en: { action: 'Remind Milo to fish', activity: 'Afternoon pond fishing', win: 'Fishing lines cast on time!', hint: '3:15 PM (15:15): minute hand on 3 for 15 minutes, hour hand just past 3.' },
  },
  {
    id: 'dinner',
    target: 1125, // 18:45 (6:45 PM)
    start: 1090,  // 18:10
    level: 'quarter',
    face: '👨‍👩‍👧',
    emoji: '🍲',
    building: 'home',
    zh: { action: '点亮晚餐小屋', activity: '黄昏全家晚餐', win: '热腾腾开饭啦！', hint: '傍晚 6:45（18:45）：分针指向 9 是 45 分，短时针快走到 7 但还没到 7！' },
    en: { action: 'Light the dinner cottage', activity: 'Evening family dinner', win: 'Warm dinner is served!', hint: '6:45 PM (18:45): minute hand on 9 for 45 minutes; hour hand is close to 7, not past it.' },
  },
  {
    id: 'bedtime',
    target: 1260, // 21:00 (9:00 PM)
    start: 1215,  // 20:15
    level: 'hour',
    face: '👵',
    emoji: '🌙',
    building: 'home',
    zh: { action: '关灯说晚安', activity: '夜晚小镇入睡', win: '晚安，滴答小镇！', hint: '晚上 9:00（21:00）：天空已挂上弯月，分针指 12，短时针指 9。' },
    en: { action: 'Turn off lights for bed', activity: 'Town bedtime', win: 'Goodnight, Tick-Tock Town!', hint: '9:00 PM (21:00): moon is high, minute hand on 12 and hour hand on 9.' },
  },
  {
    id: 'postman',
    target: 605, // 10:05
    start: 570,  // 09:30
    level: 'minute',
    face: '📮',
    emoji: '✉️',
    building: 'bakery',
    zh: { action: '迎接邮递员送信', activity: '上午十点零五分', win: '准时收到远方来信！', hint: '10:05：每个大格 5 分钟，分针指向 1 就是 5 分，短时针指在 10。' },
    en: { action: 'Greet the town postman', activity: '10:05 AM mail delivery', win: 'Letters delivered right on time!', hint: '10:05 AM: each number is 5 minutes, so minute hand on 1 and hour hand at 10.' },
  },
  {
    id: 'musicbox',
    target: 997, // 16:37 (4:37 PM)
    start: 960,  // 16:00
    level: 'exact',
    face: '🎼',
    emoji: '🔔',
    building: 'school',
    zh: { action: '奏响精确钟琴曲', activity: '精确分钟挑战 16:37', win: '分毫不差，钟琴响彻全镇！', hint: '16:37（下午 4:37）：分针先到 7（35 分），再往前多拨 2 小格！' },
    en: { action: 'Play the precision carillon', activity: 'Exact minute challenge 4:37 PM', win: 'Spot-on! The carillon chimes across town!', hint: '4:37 PM (16:37): 7 on the dial is 35 minutes, then move 2 tiny ticks forward.' },
  },
];

export const ELAPSED_CHALLENGES = [
  {
    id: 'recess',
    start: 480,      // 08:00
    deltaMinutes: 30, // -> 08:30
    target: 510,
    emoji: '🛎️',
    zh: { title: '课间操倒计时', prompt: '上午 8:00 开始上课，经过 30 分钟后响起下课铃，是几点？' },
    en: { title: 'Recess Bell', prompt: 'Class starts at 8:00 AM. After 30 minutes the bell rings. What time is it?' },
  },
  {
    id: 'art',
    start: 555,      // 09:15
    deltaMinutes: 45, // -> 10:00
    target: 600,
    emoji: '🎨',
    zh: { title: '绘画课作品展', prompt: '上午 9:15 开始画画，经过 45 分钟刚好完成，钟面应该指向几点？' },
    en: { title: 'Art Showcase', prompt: 'Painting starts at 9:15 AM and takes 45 minutes. Set the finish time.' },
  },
  {
    id: 'reading',
    start: 750,      // 12:30
    deltaMinutes: 75, // -> 13:45
    target: 825,
    emoji: '📖',
    zh: { title: '午后故事会', prompt: '中午 12:30 午休，经过 1 小时 15 分钟（75 分钟）后开始故事会。' },
    en: { title: 'Afternoon Story Hour', prompt: 'Rest starts at 12:30 PM. Story hour begins 1 h 15 min (75 min) later.' },
  },
  {
    id: 'train',
    start: 920,      // 15:20
    deltaMinutes: 50, // -> 16:10
    target: 970,
    emoji: '🚂',
    zh: { title: '蒸汽小火车进站', prompt: '下午 15:20 发车，行驶 50 分钟抵达时钟小镇站，请拨出到站时间！' },
    en: { title: 'Steam Train Arrival', prompt: 'The train leaves at 3:20 PM and rides for 50 minutes. Set its arrival time!' },
  },
  {
    id: 'stargaze',
    start: 1120,     // 18:40
    deltaMinutes: 95, // -> 20:15
    target: 1215,
    emoji: '🔭',
    zh: { title: '天文台观星夜', prompt: '傍晚 18:40 支起望远镜，等待 1 小时 35 分钟（95 分钟）后星空最亮。' },
    en: { title: 'Observatory Stargazing', prompt: 'Telescope setup is at 6:40 PM. Peak stargazing starts 1 h 35 min (95 min) later.' },
  },
];

export function wrapDayMinutes(minutes) {
  const m = Number(minutes) || 0;
  return ((m % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
}

export function wrapDaySeconds(seconds) {
  const s = Number(seconds) || 0;
  return ((s % SECONDS_PER_DAY) + SECONDS_PER_DAY) % SECONDS_PER_DAY;
}

export function addMinutesToSeconds(totalSeconds, deltaMinutes) {
  return wrapDaySeconds(totalSeconds + deltaMinutes * 60);
}

export function getTimeOfDayPhase(totalMinutes) {
  const m = wrapDayMinutes(totalMinutes);
  if (m >= 330 && m < 450) return 'dawn';       // 05:30 - 07:30
  if (m >= 450 && m < 690) return 'morning';    // 07:30 - 11:30
  if (m >= 690 && m < 840) return 'noon';       // 11:30 - 14:00
  if (m >= 840 && m < 1050) return 'afternoon'; // 14:00 - 17:30
  if (m >= 1050 && m < 1170) return 'evening';  // 17:30 - 19:30
  return 'night';                               // 19:30 - 05:30
}

export function decomposeTime(totalSeconds) {
  const wrapped = wrapDaySeconds(totalSeconds);
  const wholeSeconds = Math.floor(wrapped);
  const totalMinutesFloat = wrapped / 60;
  const totalMinutes = Math.floor(wholeSeconds / 60);
  const hour24 = Math.floor(totalMinutes / 60) % 24;
  const minute = totalMinutes % 60;
  const second = wholeSeconds % 60;
  const hour12 = hour24 % 12 || 12;
  const period = hour24 < 12 ? 'AM' : 'PM';
  const phase = getTimeOfDayPhase(totalMinutesFloat);

  return {
    totalSeconds: wrapped,
    totalMinutesFloat,
    totalMinutes,
    hour24,
    hour12,
    minute,
    second,
    period,
    phase,
  };
}

export function formatDigital(totalSeconds, { is24h = true, showSeconds = false, lang = 'zh' } = {}) {
  const t = decomposeTime(totalSeconds);
  const hh = is24h ? String(t.hour24).padStart(2, '0') : String(t.hour12);
  const mm = String(t.minute).padStart(2, '0');
  const ss = String(t.second).padStart(2, '0');
  const core = showSeconds ? `${hh}:${mm}:${ss}` : `${hh}:${mm}`;
  if (is24h) return core;
  if (lang === 'zh') {
    const label = t.period === 'AM' ? '上午' : '下午';
    return `${label} ${core}`;
  }
  return `${core} ${t.period}`;
}

export function formatSpokenTime(totalSeconds, lang = 'zh') {
  const t = decomposeTime(totalSeconds);
  const periodZh = t.hour24 < 6 ? '凌晨' : t.hour24 < 11 ? '早上' : t.hour24 < 13 ? '中午' : t.hour24 < 18 ? '下午' : '晚上';
  if (lang === 'zh') {
    if (t.minute === 0) return `${periodZh} ${t.hour12} 点整`;
    if (t.minute === 30) return `${periodZh} ${t.hour12} 点半`;
    const mStr = t.minute < 10 ? `零 ${t.minute}` : String(t.minute);
    return `${periodZh} ${t.hour12} 点 ${mStr} 分`;
  }
  if (t.minute === 0) return `${t.hour12} o'clock ${t.period}`;
  if (t.minute === 30) return `Half past ${t.hour12} ${t.period}`;
  if (t.minute === 15) return `Quarter past ${t.hour12} ${t.period}`;
  if (t.minute === 45) return `Quarter to ${(t.hour12 % 12) + 1} ${t.period}`;
  return `${t.hour12}:${String(t.minute).padStart(2, '0')} ${t.period}`;
}

/**
 * Clockwise hand angles from 12 o'clock (0 rad = 12, +PI/2 = 3, +PI = 6).
 */
export function computeHandAngles(totalSeconds) {
  const s = wrapDaySeconds(totalSeconds);
  const secondFrac = (s % 60) / 60;
  const minuteFrac = (s % 3600) / 3600;
  const hourFrac = (s % SECONDS_PER_12H) / SECONDS_PER_12H;

  return {
    secondAngle: secondFrac * TWO_PI,
    minuteAngle: minuteFrac * TWO_PI,
    hourAngle: hourFrac * TWO_PI,
    secondDeg: secondFrac * 360,
    minuteDeg: minuteFrac * 360,
    hourDeg: hourFrac * 360,
  };
}

/**
 * Watchmaking motion-works kinematics:
 * - Center/minute arbor: 1 rev/hour (minuteAngle)
 * - Minute pinion (12T) -> Motion wheel (36T): -1/3 ratio
 * - Motion pinion (10T, coaxial) -> Hour wheel (40T): +1/4 ratio
 * - Total hour-to-minute reduction: (1/3) * (1/4) = 1:12 exact!
 * - Escape wheel: 1 rev/minute (secondAngle), driven at 60:1 vs minute arbor
 * - Balance wheel & pendulum: smooth isochronous oscillation
 */
export function computeGearAngles(totalSeconds) {
  const s = Number(totalSeconds) || 0;
  const minuteRevs = s / 3600;
  const minuteAngle = minuteRevs * TWO_PI;
  const secondAngle = (s / 60) * TWO_PI;

  const centerWheelAngle = minuteAngle;
  const motionWheelAngle = -minuteAngle / 3;
  const hourWheelAngle = minuteAngle / 12;
  const escapeWheelAngle = secondAngle;
  const fourthWheelAngle = -secondAngle / 2;
  const balanceWheelAngle = Math.sin(s * TWO_PI * 2) * 0.48;
  const pendulumAngle = Math.sin(s * Math.PI) * 0.14;

  return {
    centerWheelAngle,
    motionWheelAngle,
    hourWheelAngle,
    escapeWheelAngle,
    fourthWheelAngle,
    balanceWheelAngle,
    pendulumAngle,
    minuteToHourRatio: 12,
    secondToMinuteRatio: 60,
  };
}

/**
 * Compute forward elapsed minutes and dial sector geometry between startMinutes and currentMinutes.
 */
export function computeElapsed(startMinutes, currentMinutes) {
  const start = wrapDayMinutes(startMinutes);
  const current = wrapDayMinutes(currentMinutes);
  const elapsedMinutes = Math.round(((current - start) % MINUTES_PER_DAY + MINUTES_PER_DAY) % MINUTES_PER_DAY);
  const hours = Math.floor(elapsedMinutes / 60);
  const minutes = elapsedMinutes % 60;

  // For the 60-minute dial arc: show exact minute sweep (or full circle + remainder if >= 60)
  const startMinuteAngle = ((start % 60) / 60) * TWO_PI;
  const sweepTurns = elapsedMinutes / 60;
  const sweepAngle = Math.min(elapsedMinutes, 60) / 60 * TWO_PI;

  return {
    startMinutes: start,
    currentMinutes: current,
    elapsedMinutes,
    hours,
    minutes,
    fullHours: hours,
    startMinuteAngle,
    sweepAngle,
    sweepTurns,
  };
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpColorHex(hexA, hexB, t) {
  const k = clamp01(t);
  const ar = (hexA >> 16) & 255;
  const ag = (hexA >> 8) & 255;
  const ab = hexA & 255;
  const br = (hexB >> 16) & 255;
  const bg = (hexB >> 8) & 255;
  const bb = hexB & 255;
  const r = Math.round(lerp(ar, br, k));
  const g = Math.round(lerp(ag, bg, k));
  const b = Math.round(lerp(ab, bb, k));
  return (r << 16) | (g << 8) | b;
}

/**
 * Compute smooth 24-hour celestial arc & lighting parameters for the miniature town.
 */
export function computeSkyState(totalMinutes) {
  const m = wrapDayMinutes(totalMinutes);
  const dayFrac = m / MINUTES_PER_DAY;
  // 06:00 -> 0 rad (sunrise east), 12:00 -> PI/2 (noon zenith), 18:00 -> PI (sunset west)
  const sunOrbitAngle = (dayFrac - 0.25) * TWO_PI;
  const sunElevation = Math.sin(sunOrbitAngle); // -1 at midnight, +1 at noon
  const moonElevation = -sunElevation;

  const daylight = smoothstep(-0.18, 0.28, sunElevation);
  const goldenHour = Math.exp(-Math.pow((sunElevation - 0.04) / 0.22, 2));
  const windowGlow = 1 - smoothstep(-0.12, 0.16, sunElevation);
  const starOpacity = 1 - smoothstep(-0.22, 0.05, sunElevation);

  // Sky arc coordinates behind the clock tower (x: -13..+13, y: 1.5..12.5, z: -12)
  const arcRadiusX = 13.5;
  const arcRadiusY = 10.5;
  const horizonY = 1.6;
  const skyZ = -12.5;

  const sunPos = {
    x: -Math.cos(sunOrbitAngle) * arcRadiusX,
    y: horizonY + Math.sin(sunOrbitAngle) * arcRadiusY,
    z: skyZ,
  };
  const moonPos = {
    x: Math.cos(sunOrbitAngle) * arcRadiusX,
    y: horizonY - Math.sin(sunOrbitAngle) * arcRadiusY,
    z: skyZ,
  };

  // Palette blending: Night -> Golden Dawn/Dusk -> Clear Day
  const nightTop = 0x091124;
  const duskTop = 0x2c325e;
  const dayTop = 0x2f7bd6;

  const nightHorizon = 0x16223d;
  const duskHorizon = 0xe8804c;
  const dayHorizon = 0x9fd3ff;

  let skyTopHex = lerpColorHex(nightTop, dayTop, daylight);
  skyTopHex = lerpColorHex(skyTopHex, duskTop, goldenHour * 0.55);

  let skyHorizonHex = lerpColorHex(nightHorizon, dayHorizon, daylight);
  skyHorizonHex = lerpColorHex(skyHorizonHex, duskHorizon, goldenHour * 0.78);

  const sunColorHex = lerpColorHex(0xff7b3d, 0xfff6dc, smoothstep(-0.05, 0.45, sunElevation));
  const ambientIntensity = lerp(0.32, 0.92, daylight);
  const sunIntensity = lerp(0.12, 1.55, daylight) + goldenHour * 0.25;
  const moonIntensity = lerp(0.45, 0.04, daylight);

  return {
    phase: getTimeOfDayPhase(m),
    dayFrac,
    sunOrbitAngle,
    sunElevation,
    moonElevation,
    daylight,
    goldenHour,
    windowGlow,
    starOpacity,
    sunPos,
    moonPos,
    skyTopHex,
    skyHorizonHex,
    sunColorHex,
    ambientIntensity,
    sunIntensity,
    moonIntensity,
  };
}

/**
 * Evaluate how close currentMinutes is to targetMinutes.
 */
export function evaluateTimeMatch(currentMinutes, targetMinutes, { matchPeriod = false, toleranceMin = 0 } = {}) {
  const curDay = Math.round(wrapDayMinutes(currentMinutes));
  const tgtDay = Math.round(wrapDayMinutes(targetMinutes));

  // Signed shortest difference on 24h circle (-720..+720)
  let diff24 = ((tgtDay - curDay + 720) % 1440 + 1440) % 1440 - 720;
  // Signed shortest difference on 12h circle (-360..+360)
  const cur12 = curDay % 720;
  const tgt12 = tgtDay % 720;
  let diff12 = ((tgt12 - cur12 + 360) % 720 + 720) % 720 - 360;

  const abs24 = Math.abs(diff24);
  const abs12 = Math.abs(diff12);

  if (matchPeriod) {
    if (abs24 <= toleranceMin) {
      return { status: 'exact', diffMinutes: 0, direction: 'forward', hourDiff: 0 };
    }
    if (abs12 <= toleranceMin) {
      return { status: 'wrongPeriod', diffMinutes: diff24, direction: diff24 >= 0 ? 'forward' : 'backward', hourDiff: 12 };
    }
  } else if (abs12 <= toleranceMin) {
    return { status: 'exact', diffMinutes: 0, direction: 'forward', hourDiff: 0 };
  }

  const effectiveDiff = matchPeriod ? diff24 : diff12;
  const absDiff = Math.abs(effectiveDiff);
  const direction = effectiveDiff >= 0 ? 'forward' : 'backward';

  if (absDiff <= 5) {
    return { status: 'close', diffMinutes: effectiveDiff, direction, hourDiff: 0 };
  }

  const curMin = curDay % 60;
  const tgtMin = tgtDay % 60;
  if (curMin === tgtMin) {
    return { status: 'wrongHour', diffMinutes: effectiveDiff, direction, hourDiff: Math.round(absDiff / 60) };
  }

  return { status: 'far', diffMinutes: effectiveDiff, direction, hourDiff: Math.round(absDiff / 60) };
}
