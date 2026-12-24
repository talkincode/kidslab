import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  gcd,
  lcm,
  normalizeFraction,
  simplifyFraction,
  toMixedNumber,
  hasTerminatingDecimal,
  formatDecimal,
  getEquivalentFractions,
  getWallMatches,
  compareFractions,
  operateFractions,
  CHALLENGES,
  evaluateChallenge,
} from '../../src/fraction-lab/model.mjs';

describe('fraction-lab math model', () => {
  it('computes gcd and lcm accurately', () => {
    assert.equal(gcd(12, 8), 4);
    assert.equal(gcd(7, 5), 1);
    assert.equal(gcd(0, 6), 6);
    assert.equal(lcm(4, 6), 12);
    assert.equal(lcm(3, 5), 15);
    assert.equal(lcm(8, 12), 24);
  });

  it('normalizes fraction bounds to [1..12] and [0..2*d]', () => {
    assert.deepEqual(normalizeFraction(3, 4), { n: 3, d: 4 });
    assert.deepEqual(normalizeFraction(-2, 0), { n: 0, d: 1 });
    assert.deepEqual(normalizeFraction(99, 15), { n: 24, d: 12 });
    assert.deepEqual(normalizeFraction(7, 4), { n: 7, d: 4 });
  });

  it('simplifies fractions and detects lowest terms', () => {
    assert.deepEqual(simplifyFraction(4, 8), { n: 1, d: 2, g: 4, isSimplified: false });
    assert.deepEqual(simplifyFraction(3, 4), { n: 3, d: 4, g: 1, isSimplified: true });
    assert.deepEqual(simplifyFraction(9, 12), { n: 3, d: 4, g: 3, isSimplified: false });
    assert.deepEqual(simplifyFraction(0, 6), { n: 0, d: 1, g: 6, isSimplified: false });
    assert.deepEqual(simplifyFraction(8, 4), { n: 2, d: 1, g: 4, isSimplified: false });
  });

  it('converts improper fractions to mixed numbers', () => {
    const m1 = toMixedNumber(7, 4);
    assert.equal(m1.whole, 1);
    assert.equal(m1.remN, 3);
    assert.equal(m1.isImproper, true);
    assert.equal(m1.isWhole, false);
    assert.equal(m1.text, '1 3/4');

    const m2 = toMixedNumber(10, 8);
    assert.equal(m2.text, '1 2/8');
    assert.equal(m2.simplifiedText, '1 1/4');

    const m3 = toMixedNumber(8, 4);
    assert.equal(m3.isWhole, true);
    assert.equal(m3.whole, 2);
    assert.equal(m3.text, '2');
  });

  it('distinguishes terminating vs repeating decimals and formats with ≈', () => {
    assert.equal(hasTerminatingDecimal(3, 4), true);
    assert.equal(hasTerminatingDecimal(1, 3), false);
    assert.equal(hasTerminatingDecimal(2, 6), false);
    assert.equal(hasTerminatingDecimal(3, 6), true);

    const exact = formatDecimal(3, 4);
    assert.equal(exact.exact, true);
    assert.equal(exact.decimalText, '0.75');
    assert.equal(exact.percentText, '75%');

    const approx = formatDecimal(2, 3);
    assert.equal(approx.exact, false);
    assert.equal(approx.decimalText, '≈ 0.667');
    assert.equal(approx.percentText, '≈ 66.7%');
  });

  it('lists equivalent fractions and brick wall exact seam matches', () => {
    const eq = getEquivalentFractions(4, 8, 12);
    assert.deepEqual(eq.simplified, { n: 1, d: 2, g: 4, isSimplified: false });
    assert.deepEqual(
      eq.withinMax.map((x) => `${x.n}/${x.d}`),
      ['1/2', '2/4', '3/6', '4/8', '5/10', '6/12'],
    );

    const wall = getWallMatches(1, 2);
    const exactDens = wall.filter((r) => r.exactMatch).map((r) => r.den);
    assert.deepEqual(exactDens, [2, 4, 6, 8, 12]);
  });

  it('compares fractions via LCD accurately', () => {
    const c1 = compareFractions({ n: 2, d: 3 }, { n: 3, d: 4 });
    assert.equal(c1.sign, '<');
    assert.equal(c1.lcd, 12);
    assert.deepEqual(c1.aScaled, { n: 8, d: 12 });
    assert.deepEqual(c1.bScaled, { n: 9, d: 12 });
    assert.deepEqual({ n: c1.diff.n, d: c1.diff.d }, { n: 1, d: 12 });

    const c2 = compareFractions({ n: 2, d: 4 }, { n: 3, d: 6 });
    assert.equal(c2.sign, '=');
  });

  it('adds and subtracts unlike fractions and flags negative subtraction', () => {
    const add = operateFractions({ n: 1, d: 2 }, { n: 1, d: 3 }, '+');
    assert.equal(add.lcd, 6);
    assert.equal(add.rawN, 5);
    assert.equal(add.simplified.n, 5);
    assert.equal(add.simplified.d, 6);
    assert.equal(add.negative, false);

    const addImp = operateFractions({ n: 3, d: 4 }, { n: 1, d: 2 }, '+');
    assert.equal(addImp.simplified.n, 5);
    assert.equal(addImp.simplified.d, 4);
    assert.equal(addImp.mixed.simplifiedText, '1 1/4');

    const sub = operateFractions({ n: 5, d: 6 }, { n: 1, d: 3 }, '-');
    assert.equal(sub.simplified.n, 1);
    assert.equal(sub.simplified.d, 2);

    const neg = operateFractions({ n: 1, d: 4 }, { n: 1, d: 2 }, '-');
    assert.equal(neg.negative, true);
  });

  it('evaluates all 8 challenges properly', () => {
    assert.equal(CHALLENGES.length, 8);
    // c1: exact 3/4
    assert.equal(evaluateChallenge(CHALLENGES[0], 3, 4).ok, true);
    assert.equal(evaluateChallenge(CHALLENGES[0], 6, 8).reason, 'wrongDen');
    // c2: equivalent 1/2 with d=8 -> 4/8
    assert.equal(evaluateChallenge(CHALLENGES[1], 4, 8).ok, true);
    assert.equal(evaluateChallenge(CHALLENGES[1], 1, 2).reason, 'wrongDen');
    // c4: value 5/4
    assert.equal(evaluateChallenge(CHALLENGES[3], 5, 4).ok, true);
    assert.equal(evaluateChallenge(CHALLENGES[3], 10, 8).ok, true);
    // c6: simplified 9/12 -> 3/4
    assert.equal(evaluateChallenge(CHALLENGES[5], 9, 12).reason, 'notSimplified');
    assert.equal(evaluateChallenge(CHALLENGES[5], 3, 4).ok, true);
    // c8: 175% -> 7/4
    assert.equal(evaluateChallenge(CHALLENGES[7], 7, 4).ok, true);
  });
});
