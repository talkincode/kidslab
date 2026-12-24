/**
 * Pure-function fraction mathematics engine for Fraction Pizzeria 3D Lab.
 */

export const MIN_DEN = 1;
export const MAX_DEN = 12;
export const WALL_DENOMINATORS = [1, 2, 3, 4, 6, 8, 12];

export function clampInt(value, min, max) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

export function gcd(a, b) {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

export function lcm(a, b) {
  const x = Math.abs(Math.trunc(a));
  const y = Math.abs(Math.trunc(b));
  if (x === 0 || y === 0) return 0;
  return (x / gcd(x, y)) * y;
}

export function normalizeFraction(n, d, maxWhole = 2) {
  const den = clampInt(d, MIN_DEN, MAX_DEN);
  const num = clampInt(n, 0, den * maxWhole);
  return { n: num, d: den };
}

export function simplifyFraction(n, d) {
  const den = Math.max(1, Math.trunc(d));
  const num = Math.trunc(n);
  if (num === 0) {
    return { n: 0, d: 1, g: den, isSimplified: den === 1 };
  }
  const g = gcd(num, den);
  return {
    n: num / g,
    d: den / g,
    g,
    isSimplified: g === 1,
  };
}

export function toMixedNumber(n, d) {
  const den = Math.max(1, Math.trunc(d));
  const num = Math.max(0, Math.trunc(n));
  const whole = Math.floor(num / den);
  const remN = num % den;
  const isImproper = num > den;
  const isWhole = remN === 0;
  const simpRem = remN > 0 ? simplifyFraction(remN, den) : { n: 0, d: 1 };

  let text;
  if (isWhole) {
    text = String(whole);
  } else if (whole === 0) {
    text = `${remN}/${den}`;
  } else {
    text = `${whole} ${remN}/${den}`;
  }

  let simplifiedText;
  if (isWhole) {
    simplifiedText = String(whole);
  } else if (whole === 0) {
    simplifiedText = `${simpRem.n}/${simpRem.d}`;
  } else {
    simplifiedText = `${whole} ${simpRem.n}/${simpRem.d}`;
  }

  return {
    whole,
    remN,
    d: den,
    simpRemN: simpRem.n,
    simpRemD: simpRem.d,
    isImproper,
    isWhole,
    text,
    simplifiedText,
  };
}

export function hasTerminatingDecimal(n, d) {
  const den = Math.max(1, Math.trunc(d));
  const num = Math.trunc(n);
  if (num === 0) return true;
  let reduced = den / gcd(num, den);
  while (reduced % 2 === 0) reduced /= 2;
  while (reduced % 5 === 0) reduced /= 5;
  return reduced === 1;
}

export function formatDecimal(n, d) {
  const den = Math.max(1, Math.trunc(d));
  const num = Math.trunc(n);
  const value = num / den;
  const exact = hasTerminatingDecimal(num, den);
  const prefix = exact ? '' : '≈ ';

  let decStr;
  if (Number.isInteger(value)) {
    decStr = String(value);
  } else if (exact) {
    decStr = String(Number(value.toFixed(6)));
  } else {
    decStr = value.toFixed(3);
  }

  const pctVal = value * 100;
  let pctStr;
  if (Number.isInteger(Number(pctVal.toFixed(6)))) {
    pctStr = `${Math.round(pctVal)}%`;
  } else if (exact) {
    pctStr = `${Number(pctVal.toFixed(4))}%`;
  } else {
    pctStr = `${pctVal.toFixed(1)}%`;
  }

  return {
    value,
    exact,
    decimalText: `${prefix}${decStr}`,
    percentText: `${prefix}${pctStr}`,
  };
}

/**
 * Returns equivalent fractions with denominator up to maxDen (always including simplified base)
 * plus standard k=1,2,3 multiples for textbook clarity.
 */
export function getEquivalentFractions(n, d, maxDen = MAX_DEN) {
  const simp = simplifyFraction(n, d);
  const withinMax = [];
  if (simp.n === 0) {
    withinMax.push({ n: 0, d: Math.max(1, Math.trunc(d)), factor: 1 });
  } else {
    for (let k = 1; simp.d * k <= maxDen; k += 1) {
      withinMax.push({ n: simp.n * k, d: simp.d * k, factor: k });
    }
  }
  const multiples = [1, 2, 3].map((k) => ({
    n: Math.trunc(n) * k,
    d: Math.max(1, Math.trunc(d)) * k,
    factor: k,
  }));
  return { simplified: simp, withinMax, multiples };
}

/**
 * For a given value n/d, determines which rows in the 3D fraction brick wall
 * have an exact brick boundary aligned with n/d.
 */
export function getWallMatches(n, d, wallDens = WALL_DENOMINATORS) {
  const simp = simplifyFraction(n, d);
  return wallDens.map((rowDen) => {
    const exactMatch = simp.n === 0 ? true : rowDen % simp.d === 0;
    const filledUnits = (n * rowDen) / d;
    return {
      den: rowDen,
      exactMatch,
      exactCount: exactMatch ? Math.round(filledUnits) : null,
      filledUnits,
    };
  });
}

export function compareFractions(a, b) {
  const fa = { n: Math.max(0, Math.trunc(a.n)), d: Math.max(1, Math.trunc(a.d)) };
  const fb = { n: Math.max(0, Math.trunc(b.n)), d: Math.max(1, Math.trunc(b.d)) };
  const lcd = lcm(fa.d, fb.d);
  const aScaledN = fa.n * (lcd / fa.d);
  const bScaledN = fb.n * (lcd / fb.d);
  let sign = '=';
  if (aScaledN < bScaledN) sign = '<';
  else if (aScaledN > bScaledN) sign = '>';
  return {
    sign,
    lcd,
    aScaled: { n: aScaledN, d: lcd },
    bScaled: { n: bScaledN, d: lcd },
    diff: simplifyFraction(Math.abs(aScaledN - bScaledN), lcd),
  };
}

export function operateFractions(a, b, op = '+') {
  const fa = { n: Math.max(0, Math.trunc(a.n)), d: Math.max(1, Math.trunc(a.d)) };
  const fb = { n: Math.max(0, Math.trunc(b.n)), d: Math.max(1, Math.trunc(b.d)) };
  const lcd = lcm(fa.d, fb.d);
  const aScaledN = fa.n * (lcd / fa.d);
  const bScaledN = fb.n * (lcd / fb.d);
  const isSub = op === '-';
  const rawN = isSub ? aScaledN - bScaledN : aScaledN + bScaledN;
  const negative = rawN < 0;
  const safeN = Math.max(0, rawN);
  const simplified = simplifyFraction(safeN, lcd);
  const mixed = toMixedNumber(simplified.n, simplified.d);
  const decimal = formatDecimal(simplified.n, simplified.d);

  return {
    op: isSub ? '-' : '+',
    lcd,
    aScaled: { n: aScaledN, d: lcd },
    bScaled: { n: bScaledN, d: lcd },
    rawN,
    rawD: lcd,
    negative,
    simplified,
    mixed,
    decimal,
    exceedsTwo: simplified.n / simplified.d > 2,
  };
}

export const CHALLENGES = [
  {
    id: 'c1',
    type: 'exact',
    targetN: 3,
    targetD: 4,
    startN: 1,
    startD: 4,
    icon: '🍕',
    title: { zh: '经典四分之三披萨', en: 'Classic 3/4 Pizza' },
    prompt: {
      zh: '客人点了一张分成 4 份、取 3 份的玛格丽特披萨（3/4）。请调出恰好 3/4！',
      en: 'A guest ordered 3/4 of a Margherita pizza (cut in 4, take 3 slices). Build 3/4!',
    },
    hint: {
      zh: '把分母设为 4，再点亮 3 块 3D 披萨切片即可。',
      en: 'Set denominator to 4 and pick 3 slices on the 3D pizza.',
    },
  },
  {
    id: 'c2',
    type: 'equivalent',
    targetN: 1,
    targetD: 2,
    requiredD: 8,
    startN: 1,
    startD: 8,
    icon: '🧱',
    title: { zh: '用八分块拼出一半', en: 'Build Half with Eighths' },
    prompt: {
      zh: '披萨必须切成 8 块（分母 = 8），请选出与 1/2 严格相等的块数！',
      en: 'Keep the pizza cut into 8 slices (d = 8), and match the value of 1/2!',
    },
    hint: {
      zh: '观察等值砖墙上 1/2 的垂直对齐线，看看 1/8 那一行有几块。',
      en: 'Follow the vertical alignment line from 1/2 down to the 1/8 brick row.',
    },
  },
  {
    id: 'c3',
    type: 'equivalent',
    targetN: 2,
    targetD: 3,
    requiredD: 6,
    startN: 1,
    startD: 6,
    icon: '✨',
    title: { zh: '等值扩分：2/3 = ?/6', en: 'Equivalent: 2/3 = ?/6' },
    prompt: {
      zh: '保持分母为 6，切出和 2/3 一样大的份量，让砖墙对齐线亮起！',
      en: 'Keep denominator at 6 and match the exact size of 2/3!',
    },
    hint: {
      zh: '分母从 3 变成 6 乘了 2，分子 2 也要乘 2。',
      en: 'Denominator 3 doubled to 6, so double numerator 2 as well.',
    },
  },
  {
    id: 'c4',
    type: 'value',
    targetN: 5,
    targetD: 4,
    startN: 3,
    startD: 4,
    icon: '🍽️',
    title: { zh: '双盘假分数：1 又 1/4', en: 'Mixed Number: 1 1/4' },
    prompt: {
      zh: '派对加单！请切出 1 又 1/4 张披萨（提示：超过 1 张时第二块披萨会自动端上来）。',
      en: 'Party order! Serve 1 1/4 pizzas (a second 3D pizza slides in past 1 whole!).',
    },
    hint: {
      zh: '分母为 4 时，1 整张是 4 块，再加 1 块就是 5/4。',
      en: 'With denominator 4, one whole is 4/4 plus 1 more slice = 5/4.',
    },
  },
  {
    id: 'c5',
    type: 'value',
    targetN: 3,
    targetD: 2,
    startN: 1,
    startD: 2,
    icon: '📏',
    title: { zh: '数轴落点 1.5', en: 'Hit 1.5 on the Ruler' },
    prompt: {
      zh: '让黄铜数轴上的发光游标精准停在 1.5（150%）的位置！任何等值分数都可以。',
      en: 'Slide the glowing brass ruler cursor to exactly 1.5 (150%) using any equivalent fraction!',
    },
    hint: {
      zh: '1.5 等于 3/2，也等于 6/4 或 9/6。',
      en: '1.5 equals 3/2, or 6/4, or 9/6.',
    },
  },
  {
    id: 'c6',
    type: 'simplified',
    targetN: 3,
    targetD: 4,
    fromN: 9,
    fromD: 12,
    startN: 9,
    startD: 12,
    icon: '✂️',
    title: { zh: '给 9/12 瘦身约分', en: 'Simplify 9/12' },
    prompt: {
      zh: '当前是 9/12，请把它约分成数值相等的「最简分数」（分子分母不能再同除）！',
      en: 'Starting from 9/12, reduce it to its simplest equivalent fraction!',
    },
    hint: {
      zh: '9 和 12 的最大公因数是 3，分子分母同时除以 3。',
      en: 'The GCD of 9 and 12 is 3. Divide both numerator and denominator by 3.',
    },
  },
  {
    id: 'c7',
    type: 'value',
    targetN: 5,
    targetD: 6,
    startN: 1,
    startD: 6,
    icon: '➕',
    title: { zh: '异分母加法：1/2 + 1/3', en: 'Add Unlike: 1/2 + 1/3' },
    prompt: {
      zh: '主厨把 1/2 张和 1/3 张披萨拼成一单，一共是多少？请切出它们的和！',
      en: 'The chef combines 1/2 pizza and 1/3 pizza. Slice out their exact sum!',
    },
    hint: {
      zh: '通分到分母 6：1/2 = 3/6，1/3 = 2/6，合起来是 5/6。',
      en: 'Use common denominator 6: 1/2 = 3/6 and 1/3 = 2/6, giving 5/6.',
    },
  },
  {
    id: 'c8',
    type: 'value',
    targetN: 7,
    targetD: 4,
    startN: 2,
    startD: 4,
    icon: '🏆',
    title: { zh: '终极宴会：175% 披萨', en: 'Grand Feast: 175% Pizza' },
    prompt: {
      zh: '最终挑战！用 3D 切片拼出恰好 175%（即 1.75）张披萨。',
      en: 'Final challenge! Serve exactly 175% (1.75) of a pizza on the boards.',
    },
    hint: {
      zh: '175% = 1 + 3/4 = 7/4（也可以用 14/8 表示）。',
      en: '175% = 1 + 3/4 = 7/4 (or 14/8).',
    },
  },
];

export function evaluateChallenge(challenge, n, d) {
  const cur = normalizeFraction(n, d, 2);
  const cmp = compareFractions(cur, { n: challenge.targetN, d: challenge.targetD });
  const simp = simplifyFraction(cur.n, cur.d);

  if (challenge.type === 'exact') {
    const ok = cur.n === challenge.targetN && cur.d === challenge.targetD;
    return {
      ok,
      reason: ok ? 'ok' : cmp.sign === '=' ? 'wrongDen' : cmp.sign === '<' ? 'tooSmall' : 'tooBig',
    };
  }

  if (challenge.type === 'equivalent') {
    if (cur.d !== challenge.requiredD) {
      return { ok: false, reason: 'wrongDen' };
    }
    const ok = cmp.sign === '=';
    return {
      ok,
      reason: ok ? 'ok' : cmp.sign === '<' ? 'tooSmall' : 'tooBig',
    };
  }

  if (challenge.type === 'simplified') {
    if (cmp.sign !== '=') {
      return { ok: false, reason: cmp.sign === '<' ? 'tooSmall' : 'tooBig' };
    }
    const ok = simp.isSimplified;
    return { ok, reason: ok ? 'ok' : 'notSimplified' };
  }

  // 'value'
  const ok = cmp.sign === '=';
  return {
    ok,
    reason: ok ? 'ok' : cmp.sign === '<' ? 'tooSmall' : 'tooBig',
  };
}
