import test from 'node:test';
import assert from 'node:assert/strict';
import { changeDue, trayTotal, judgeChange, exchangeYuan } from '../../src/change-vending/model.mjs';

test('change is paid minus price, counted in jiao', () => {
  assert.equal(changeDue(500, 350), 150);
  assert.equal(changeDue(500, 320), 180);
  assert.equal(changeDue(1000, 730), 270);
});

test('tray total and judgement', () => {
  assert.equal(trayTotal({ 100: 1, 50: 1, 10: 0 }), 150);
  assert.equal(judgeChange(100, 150), 'short');
  assert.equal(judgeChange(150, 150), 'exact');
  assert.equal(judgeChange(200, 150), 'over');
});

test('exchanging one yuan keeps the total and adds ten jiao coins', () => {
  const next = exchangeYuan({ 100: 2, 50: 0, 10: 3 });
  assert.deepEqual(next, { 100: 1, 50: 0, 10: 13 });
  assert.equal(exchangeYuan({ 100: 0, 50: 0, 10: 3 }), null);
});
