// 游园会真相：等可能结果下的理论概率、千次模拟与公平性判断。
export const TRIALS = 1000;

export const CASES = [
  { kind: 'wheel', total: 12, wins: 1, claim: [1, 2], expected: 'dishonest' },
  { kind: 'balls', total: 10, wins: 2, claim: [1, 5], expected: 'honest' },
  { kind: 'design', total: 12, wins: 4, target: 2, min: 1, max: 6 },
];

export function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) [x, y] = [y, x % y];
  return x || 1;
}

export function simplify(numerator, denominator) {
  const d = gcd(numerator, denominator);
  return [numerator / d, denominator / d];
}

export function formatFraction(numerator, denominator) {
  return numerator + '/' + denominator;
}

// 理论概率 = 有利结果数 ÷ 全部等可能结果数
export function theoretical(wins, total) {
  return wins / total;
}

export function sameProbability(a, b) {
  return a[0] * b[1] === b[0] * a[1];
}

// 承诺与理论概率一致才算可信
export function verdictFor(index) {
  const c = CASES[index];
  return sameProbability(c.claim, [c.wins, c.total]) ? 'honest' : 'dishonest';
}

export function percentText(value) {
  const pct = value * 100;
  const rounded = Math.round(pct * 10) / 10;
  return (Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)) + '%';
}

export function xorshift(seed) {
  let value = seed >>> 0;
  return () => {
    value ^= value << 13;
    value ^= value >>> 17;
    value ^= value << 5;
    return (value >>> 0) / 4294967296;
  };
}

// 有放回、相互独立的重复试验
export function simulate(total, wins, seed, trials = TRIALS) {
  const random = xorshift(seed);
  let winCount = 0;
  for (let i = 0; i < trials; i += 1) {
    if (Math.floor(random() * total) < wins) winCount += 1;
  }
  return winCount;
}

export function seedFor(caseIndex, wins) {
  return 90210 + caseIndex * 707 + wins * 97;
}

export function designMatches(slots) {
  return slots === CASES[2].target;
}
