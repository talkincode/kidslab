export const CASES = [
  { evidence: 0, verdict: 0, list: 100 },
  { evidence: 0, verdict: 1, list: 80 },
  { evidence: 0, verdict: 2, list: 360 },
];

export function percentToDecimal(percent) {
  return percent / 100;
}

export function raisedThenDiscounted(price, raisePercent, payPercent) {
  return price * (1 + percentToDecimal(raisePercent)) * percentToDecimal(payPercent);
}

export function secondHalfTotal(unitPrice) {
  return unitPrice + unitPrice * 0.5;
}

export function averagePayRate(paid, original) {
  return paid / original;
}

export function thresholdPrice(cart, threshold, off) {
  return cart >= threshold ? cart - off : cart;
}

export function discountPrice(cart, payPercent) {
  return cart * percentToDecimal(payPercent);
}

export function formatYuan(value) {
  const n = Math.round(value * 100) / 100;
  return '¥' + String(n);
}

export function formatPercent(rate) {
  const pct = Math.round(rate * 1000) / 10;
  return String(pct).replace(/\.0$/, '') + '%';
}

export function judgeReport(caseIndex, evidence, verdict) {
  const answer = CASES[caseIndex];
  if (!answer) return 'missing';
  if (evidence == null || verdict == null) return 'missing';
  if (evidence !== answer.evidence) return 'wrongEvidence';
  if (verdict !== answer.verdict) return 'wrongVerdict';
  return 'correct';
}

export function checkoutPair(caseIndex) {
  if (caseIndex === 0) {
    const a = raisedThenDiscounted(100, 25, 80);
    return [a, 100];
  }
  if (caseIndex === 1) {
    return [secondHalfTotal(80), 160];
  }
  return [thresholdPrice(360, 300, 80), discountPrice(360, 75)];
}
