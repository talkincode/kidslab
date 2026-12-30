import test from 'node:test';
import assert from 'node:assert/strict';
import {
  percentToDecimal, raisedThenDiscounted, secondHalfTotal, averagePayRate,
  thresholdPrice, discountPrice, formatYuan, formatPercent, judgeReport, checkoutPair,
} from '../../src/sale-detective/model.mjs';

test('percent converts to a decimal by dividing by 100', () => {
  assert.equal(percentToDecimal(25), 0.25);
  assert.equal(percentToDecimal(80), 0.8);
  assert.equal(percentToDecimal(75), 0.75);
});

test('raise 25% then pay 80% returns the original 100', () => {
  assert.equal(raisedThenDiscounted(100, 25, 80), 100);
  assert.deepEqual(checkoutPair(0), [100, 100]);
});

test('second item half price averages to 75% of the original total', () => {
  assert.equal(secondHalfTotal(80), 120);
  assert.equal(averagePayRate(120, 160), 0.75);
  assert.equal(formatPercent(0.75), '75%');
  assert.deepEqual(checkoutPair(1), [120, 160]);
});

test('threshold offer and 75% offer on 360 differ by 10', () => {
  assert.equal(thresholdPrice(360, 300, 80), 280);
  assert.equal(discountPrice(360, 75), 270);
  assert.equal(280 - 270, 10);
  assert.deepEqual(checkoutPair(2), [280, 270]);
});

test('money and percent notation stay canonical', () => {
  assert.equal(formatYuan(100), '¥100');
  assert.equal(formatYuan(270), '¥270');
  assert.equal(formatPercent(0.8), '80%');
  assert.match(formatPercent(0.75), /^\d+%$/);
});

test('a report needs both the evidence equation and the verdict', () => {
  assert.equal(judgeReport(0, null, 0), 'missing');
  assert.equal(judgeReport(0, 1, 0), 'wrongEvidence');
  assert.equal(judgeReport(0, 0, 1), 'wrongVerdict');
  assert.equal(judgeReport(0, 0, 0), 'correct');
  assert.equal(judgeReport(1, 0, 1), 'correct');
  assert.equal(judgeReport(2, 0, 2), 'correct');
});
