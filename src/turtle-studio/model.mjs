/**
 * Pure domain logic for 3D Turtle Studio (海龟画室).
 * Bilingual Logo tokenizer, parser, interpreter, bounds & preset library.
 */

export const MAX_STEPS = 20000;

export const COLOR_MAP = {
  红: '#f43f5e', red: '#f43f5e',
  橙: '#fb923c', orange: '#fb923c',
  黄: '#facc15', yellow: '#facc15',
  绿: '#22c55e', green: '#22c55e',
  青: '#06b6d4', cyan: '#06b6d4',
  蓝: '#3b82f6', blue: '#3b82f6',
  紫: '#a855f7', purple: '#a855f7',
  粉: '#ec4899', pink: '#ec4899',
  白: '#f8fafc', white: '#f8fafc',
  黑: '#334155', black: '#334155',
  金: '#f59e0b', gold: '#f59e0b',
  彩虹: 'rainbow', rainbow: 'rainbow',
};

export const PRESETS = {
  square: {
    zh: { label: '正方形', code: '颜色 青\n粗细 4\n重复 4 [ 前进 120 右转 90 ]' },
    en: { label: 'Square', code: 'color cyan\nwidth 4\nrepeat 4 [ fd 120 rt 90 ]' },
    desc: {
      zh: '4 × 90° = 360°：恰好绕一整圈封闭！',
      en: '4 × 90° = 360°: one exact full turn!',
    },
  },
  star: {
    zh: { label: '五角星', code: '颜色 黄\n粗细 4\n重复 5 [ 前进 190 右转 144 ]' },
    en: { label: 'Star', code: 'color yellow\nwidth 4\nrepeat 5 [ fd 190 rt 144 ]' },
    desc: {
      zh: '5 × 144° = 720°：绕了两整圈回到起点！',
      en: '5 × 144° = 720°: two exact full turns!',
    },
  },
  spiral: {
    zh: { label: '彩虹螺旋', code: '颜色 彩虹\n粗细 3\n重复 48 [ 前进 155 右转 97 ]' },
    en: { label: 'Spiral', code: 'color rainbow\nwidth 3\nrepeat 48 [ fd 155 rt 97 ]' },
    desc: {
      zh: '略微偏离 90° 的转角，叠加成迷人螺旋！',
      en: 'Turning just past 90° weaves a glowing spiral!',
    },
  },
  flower: {
    zh: { label: '旋转花', code: '颜色 彩虹\n粗细 2\n重复 24 [ 重复 4 [ 前进 85 右转 90 ] 右转 15 ]' },
    en: { label: 'Mandala', code: 'color rainbow\nwidth 2\nrepeat 24 [ repeat 4 [ fd 85 rt 90 ] rt 15 ]' },
    desc: {
      zh: '双层嵌套循环：24 × 15° = 360° 的几何花瓣！',
      en: 'Nested loops: 24 rotated squares around 360°!',
    },
  },
  sun: {
    zh: { label: '小太阳', code: '颜色 橙\n粗细 4\n重复 12 [ 前进 130 后退 130 右转 30 ]' },
    en: { label: 'Sun', code: 'color orange\nwidth 4\nrepeat 12 [ fd 130 bk 130 rt 30 ]' },
    desc: {
      zh: '12 道光芒，每次旋转 360° ÷ 12 = 30°！',
      en: '12 rays spaced at 360° ÷ 12 = 30°!',
    },
  },
  snowflake: {
    zh: { label: '六角晶花', code: '颜色 蓝\n粗细 3\n重复 6 [ 前进 120 重复 6 [ 前进 38 右转 60 ] 后退 120 右转 60 ]' },
    en: { label: 'Snowflake', code: 'color blue\nwidth 3\nrepeat 6 [ fd 120 repeat 6 [ fd 38 rt 60 ] bk 120 rt 60 ]' },
    desc: {
      zh: '每条臂末梢再挂一朵小六边形，对称感满分！',
      en: 'Each arm blooms into a mini hexagon!',
    },
  },
  helix: {
    zh: { label: '3D 旋梯', code: '颜色 彩虹\n粗细 4\n重复 36 [ 前进 42 右转 25 ]' },
    en: { label: '3D Helix', code: 'color rainbow\nwidth 4\nrepeat 36 [ fd 42 rt 25 ]' },
    desc: {
      zh: '打开「3D 立体螺旋」看它腾空盘旋而上！',
      en: 'Toggle 3D Spiral Lift to watch it climb!',
    },
  },
};

export const QUICK_CHIPS = {
  zh: [
    { label: '前进 80', insert: '前进 80' },
    { label: '右转 90°', insert: '右转 90' },
    { label: '左转 60°', insert: '左转 60' },
    { label: '重复 4 […]', insert: '重复 4 [ 前进 90 右转 90 ]' },
    { label: '🌈 彩虹', insert: '颜色 彩虹' },
    { label: '抬笔', insert: '抬笔' },
    { label: '落笔', insert: '落笔' },
  ],
  en: [
    { label: 'fd 80', insert: 'fd 80' },
    { label: 'rt 90°', insert: 'rt 90' },
    { label: 'lt 60°', insert: 'lt 60' },
    { label: 'repeat 4 […]', insert: 'repeat 4 [ fd 90 rt 90 ]' },
    { label: '🌈 rainbow', insert: 'color rainbow' },
    { label: 'pu', insert: 'pu' },
    { label: 'pd', insert: 'pd' },
  ],
};

/** Tokenize Logo source, keeping brackets separate and stripping # or // comments */
export function tokenize(src) {
  const cleaned = String(src || '')
    .replace(/#[^\n]*/g, '')
    .replace(/\/\/[^\n]*/g, '');
  const spaced = cleaned
    .replace(/\[/g, ' [ ')
    .replace(/\]/g, ' ] ')
    .replace(/【/g, ' [ ')
    .replace(/】/g, ' ] ');
  return spaced.trim().split(/\s+/).filter(Boolean);
}

/** Convert HSL hue (0..360) to hex color string for deterministic rainbow lines */
export function hslToHex(h, s = 88, l = 56) {
  const hue = ((h % 360) + 360) % 360;
  const sat = s / 100;
  const lig = l / 100;
  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lig - c / 2;
  let r = 0, g = 0, b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const hex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

/**
 * Compile bilingual Logo code into a sequence of turtle actions & stats.
 * Returns { ok: true, actions, stats } or { ok: false, errorType, token }.
 * Each action: { type: 'move'|'turn', x1, z1, x2, z2, angleFrom, angleTo, penDown, color, width, hue, stepIndex }
 */
export function compileTurtle(src) {
  const tokens = tokenize(src);
  const actions = [];
  let x = 0;
  let z = 0;
  // Angle in degrees; 0 points toward -Z (north / up on drafting board), +90 toward +X (east / right)
  let angle = 0;
  let penDown = true;
  let color = '#06b6d4';
  let rainbow = false;
  let width = 3;
  let hue = 0;
  let steps = 0;
  let totalDist = 0;
  let totalTurnDeg = 0;
  let absTurnDeg = 0;
  let turnsCount = 0;
  let maxDepth = 0;
  let drawCount = 0;

  let minX = 0, maxX = 0, minZ = 0, maxZ = 0;

  function fail(errorType, token = '') {
    return { ok: false, errorType, token };
  }

  function readNum(idx) {
    if (idx >= tokens.length) return null;
    const raw = tokens[idx];
    const v = Number(raw);
    if (!Number.isFinite(v)) return null;
    return v;
  }

  function runBlock(startIdx, endIdx, depth) {
    if (depth > maxDepth) maxDepth = depth;
    let i = startIdx;
    while (i < endIdx) {
      if (++steps > MAX_STEPS) return fail('too_many');
      const raw = tokens[i];
      const w = raw.toLowerCase();

      if (w === '前进' || w === 'fd' || w === 'forward') {
        const d = readNum(i + 1);
        if (d === null) return fail('need_num', raw);
        const rad = (angle * Math.PI) / 180;
        const nx = x + Math.sin(rad) * d;
        const nz = z - Math.cos(rad) * d;
        const segColor = rainbow ? hslToHex(hue) : color;
        actions.push({
          type: 'move',
          x1: x,
          z1: z,
          x2: nx,
          z2: nz,
          angle,
          penDown,
          color: segColor,
          width,
          stepIndex: drawCount,
        });
        if (penDown) {
          drawCount += 1;
          if (rainbow) hue = (hue + 24) % 360;
        }
        totalDist += Math.abs(d);
        x = nx; z = nz;
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
        minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
        i += 2;
      } else if (w === '后退' || w === 'bk' || w === 'back' || w === 'backward') {
        const d = readNum(i + 1);
        if (d === null) return fail('need_num', raw);
        const rad = (angle * Math.PI) / 180;
        const nx = x - Math.sin(rad) * d;
        const nz = z + Math.cos(rad) * d;
        const segColor = rainbow ? hslToHex(hue) : color;
        actions.push({
          type: 'move',
          x1: x,
          z1: z,
          x2: nx,
          z2: nz,
          angle,
          penDown,
          color: segColor,
          width,
          stepIndex: drawCount,
        });
        if (penDown) {
          drawCount += 1;
          if (rainbow) hue = (hue + 24) % 360;
        }
        totalDist += Math.abs(d);
        x = nx; z = nz;
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
        minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
        i += 2;
      } else if (w === '右转' || w === 'rt' || w === 'right') {
        const deg = readNum(i + 1);
        if (deg === null) return fail('need_num', raw);
        const prev = angle;
        angle += deg;
        totalTurnDeg += deg;
        absTurnDeg += Math.abs(deg);
        turnsCount += 1;
        actions.push({ type: 'turn', x, z, angleFrom: prev, angleTo: angle, color: rainbow ? hslToHex(hue) : color });
        i += 2;
      } else if (w === '左转' || w === 'lt' || w === 'left') {
        const deg = readNum(i + 1);
        if (deg === null) return fail('need_num', raw);
        const prev = angle;
        angle -= deg;
        totalTurnDeg -= deg;
        absTurnDeg += Math.abs(deg);
        turnsCount += 1;
        actions.push({ type: 'turn', x, z, angleFrom: prev, angleTo: angle, color: rainbow ? hslToHex(hue) : color });
        i += 2;
      } else if (w === '颜色' || w === 'color' || w === 'colour') {
        if (i + 1 >= endIdx) return fail('unknown', raw);
        const cRaw = tokens[i + 1];
        const key = cRaw.toLowerCase();
        const mapped = COLOR_MAP[cRaw] || COLOR_MAP[key];
        if (mapped === 'rainbow') {
          rainbow = true;
        } else if (mapped) {
          rainbow = false;
          color = mapped;
        } else if (/^#[0-9a-f]{3,6}$/i.test(cRaw)) {
          rainbow = false;
          color = cRaw;
        } else {
          return fail('unknown', cRaw);
        }
        i += 2;
      } else if (w === '粗细' || w === 'width' || w === 'pensize') {
        const sz = readNum(i + 1);
        if (sz === null) return fail('need_num', raw);
        width = Math.max(1, Math.min(20, sz));
        i += 2;
      } else if (w === '抬笔' || w === 'pu' || w === 'penup') {
        penDown = false;
        i += 1;
      } else if (w === '落笔' || w === 'pd' || w === 'pendown') {
        penDown = true;
        i += 1;
      } else if (w === '回家' || w === 'home') {
        const prevAngle = angle;
        actions.push({ type: 'move', x1: x, z1: z, x2: 0, z2: 0, angle: prevAngle, penDown: false, color, width, stepIndex: drawCount });
        x = 0; z = 0; angle = 0;
        actions.push({ type: 'turn', x: 0, z: 0, angleFrom: prevAngle, angleTo: 0, color });
        i += 1;
      } else if (w === '重复' || w === 'repeat') {
        const countRaw = readNum(i + 1);
        if (countRaw === null) return fail('need_num', raw);
        const count = Math.max(0, Math.min(500, Math.floor(countRaw)));
        if (tokens[i + 2] !== '[') return fail('need_bracket', raw);
        let match = -1;
        let bal = 0;
        for (let j = i + 2; j < endIdx; j++) {
          if (tokens[j] === '[') bal += 1;
          else if (tokens[j] === ']') {
            bal -= 1;
            if (bal === 0) { match = j; break; }
          }
        }
        if (match === -1) return fail('need_bracket', raw);
        for (let k = 0; k < count; k++) {
          const res = runBlock(i + 3, match, depth + 1);
          if (res && !res.ok) return res;
        }
        i = match + 1;
      } else if (w === '[' || w === ']') {
        return fail('need_bracket', raw);
      } else {
        return fail('unknown', raw);
      }
    }
    return { ok: true };
  }

  const result = runBlock(0, tokens.length, 0);
  if (!result.ok) return result;

  // Compute bounding center & scale so every drawing fits elegantly on the 3D board (radius ~4.4)
  const spanX = Math.max(1, maxX - minX);
  const spanZ = Math.max(1, maxZ - minZ);
  const maxSpan = Math.max(spanX, spanZ, 120);
  const scale = Math.min(0.036, 7.6 / maxSpan);
  const centerX = (minX + maxX) / 2;
  const centerZ = (minZ + maxZ) / 2;

  return {
    ok: true,
    actions,
    stats: {
      segments: drawCount,
      moves: actions.filter((a) => a.type === 'move').length,
      turns: turnsCount,
      totalDist: Math.round(totalDist),
      totalTurnDeg: Math.round(totalTurnDeg),
      absTurnDeg: Math.round(absTurnDeg),
      maxDepth,
      endX: Math.round(x * 10) / 10,
      endZ: Math.round(z * 10) / 10,
      endAngle: Math.round(((angle % 360) + 360) % 360),
    },
    fit: { scale, centerX, centerZ },
  };
}
