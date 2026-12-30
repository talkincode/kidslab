import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CASES, TRIALS, simplify, formatFraction, theoretical, sameProbability,
  verdictFor, percentText, simulate, seedFor, designMatches,
} from '../../src/carnival-truth/model.mjs';

test('equal sectors: one prize in twelve is 1/12, about 8.3%', () => {
  assert.equal(CASES[0].total, 12);
  assert.equal(CASES[0].wins, 1);
  assert.deepEqual(simplify(1, 12), [1, 12]);
  assert.equal(formatFraction(1, 12), '1/12');
  assert.equal(percentText(theoretical(1, 12)), '8.3%');
  assert.equal(verdictFor(0), 'dishonest');
  assert.equal(sameProbability([1, 2], [1, 12]), false);
});

test('gold balls with replacement: 2/10 simplifies to 1/5 and matches the claim', () => {
  assert.equal(CASES[1].total, 10);
  assert.equal(CASES[1].wins, 2);
  assert.deepEqual(simplify(2, 10), [1, 5]);
  assert.equal(formatFraction(2, 10) + ' = ' + formatFraction(1, 5), '2/10 = 1/5');
  assert.equal(percentText(theoretical(2, 10)), '20%');
  assert.equal(verdictFor(1), 'honest');
  assert.equal(sameProbability(CASES[1].claim, [2, 10]), true);
});

test('designed wheel: 2 of 12 equal sectors is 1/6, about 16.7%', () => {
  assert.equal(CASES[2].target, 2);
  assert.deepEqual(simplify(2, 12), [1, 6]);
  assert.equal(percentText(theoretical(2, 12)), '16.7%');
  assert.equal(designMatches(2), true);
  assert.equal(designMatches(4), false);
  assert.equal(designMatches(1), false);
});

test('a thousand independent trials stay near the theoretical probability', () => {
  assert.equal(TRIALS, 1000);
  for (const [index, wins, total] of [[0, 1, 12], [1, 2, 10], [2, 2, 12]]) {
    const count = simulate(total, wins, seedFor(index, wins));
    assert.ok(count >= 0 && count <= TRIALS);
    assert.ok(Math.abs(count / TRIALS - wins / total) < 0.06, index + ':' + count);
    assert.equal(simulate(total, wins, seedFor(index, wins)), count);
  }
});

test('fractions are written with a slash and percents keep one decimal when needed', () => {
  assert.equal(formatFraction(1, 6), '1/6');
  assert.equal(percentText(1 / 6), '16.7%');
  assert.equal(percentText(0.2), '20%');
});
