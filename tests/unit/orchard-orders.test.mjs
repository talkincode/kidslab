import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../../src/orchard-orders/model.mjs';

test('eleven original orders are kept, including pig 23 and split 36', () => {
  assert.equal(M.ORDERS.length, 11);
  assert.deepEqual(M.ORDERS.map((o) => o.n), [12, 18, 20, 24, 30, 36, 42, 48, 23, 36, 56]);
  assert.equal(M.ORDERS[8].odd, true);
  assert.equal(M.ORDERS[9].split, true);
  assert.equal(M.orderAt(50).n, 56);
});

test('rectangle from two cells is order independent and counts rows × cols', () => {
  const a = M.rectFrom(0, 3 * M.COLS + 5);
  const b = M.rectFrom(3 * M.COLS + 5, 0);
  assert.deepEqual(a, b);
  assert.deepEqual(M.rectSize(a), { rows: 4, cols: 6, total: 24 });
  assert.equal(M.rectCells(a).length, 24);
  assert.equal(M.rectFrom(-1, 3), null);
  assert.equal(M.rectFrom(0, 999), null);
});

test('rectFromSize rejects sizes outside the 8×12 field', () => {
  assert.deepEqual(M.rectFromSize(2, 6), { r0: 0, r1: 1, c0: 0, c1: 5 });
  assert.equal(M.rectFromSize(9, 2), null);
  assert.equal(M.rectFromSize(2, 13), null);
  assert.equal(M.rectFromSize(0, 3), null);
  assert.equal(M.rectFromSize(3, 3, 6, 0), null);
});

test('normal orders accept exactly the ordered count and reject others', () => {
  const o = M.ORDERS[3];
  assert.equal(M.checkPlant(o, M.rectFromSize(4, 6)).ok, true);
  assert.equal(M.checkPlant(o, M.rectFromSize(3, 8)).ok, true);
  const bad = M.checkPlant(o, M.rectFromSize(4, 5));
  assert.equal(bad.ok, false);
  assert.equal(bad.reason, 'size');
  assert.equal(bad.got, 20);
});

test('pig order 23 needs a 24-cell rectangle; 23 is prime', () => {
  const o = M.ORDERS[8];
  assert.equal(M.isPrime(23), true);
  assert.deepEqual(M.layoutsFor(23), []);
  assert.equal(M.checkPlant(o, M.rectFromSize(4, 6)).ok, true);
  assert.equal(M.checkPlant(o, M.rectFromSize(3, 8)).ok, true);
  assert.equal(M.checkPlant(o, M.rectFromSize(1, 23 % 12)).reason, 'odd-need-24');
  const planted = [{ ...M.rectFromSize(4, 6), rows: 4, cols: 6, total: 24, cells: M.rectCells(M.rectFromSize(4, 6)) }];
  assert.equal(M.checkHarvest(o, planted), true);
  assert.equal(M.pigCell(o, planted), planted[0].cells[23]);
});

test('split order needs two non-overlapping rectangles summing to 36 and avoids stones', () => {
  const o = M.ORDERS[9];
  assert.equal(M.checkPlant(o, M.rectFromSize(6, 6)).reason, 'split-need-two');
  const first = { ...M.rectFromSize(3, 6, 0, 0), rows: 3, cols: 6, total: 18, cells: M.rectCells(M.rectFromSize(3, 6, 0, 0)) };
  assert.equal(M.checkPlant(o, M.rectFromSize(3, 6, 0, 0), [first]).reason, 'overlap');
  assert.equal(M.checkPlant(o, M.rectFromSize(3, 5, 4, 0), [first]).reason, 'split-second');
  const ok = M.checkPlant(o, M.rectFromSize(3, 6, 4, 0), [first]);
  assert.equal(ok.ok, true);
  const stoneRect = M.rectFrom(18, 19);
  assert.equal(M.checkPlant(o, stoneRect).reason, 'stone');
  assert.equal(M.isStone(M.ORDERS[0], 18), false);
  assert.equal(M.checkHarvest(o, [first]), false);
});

test('layouts in the field match factor pairs that fit, and rotation keeps the album key', () => {
  assert.deepEqual(M.layoutsFor(24), [[2, 12], [3, 8], [4, 6]]);
  assert.deepEqual(M.layoutsFor(36), [[3, 12], [4, 9], [6, 6]]);
  assert.equal(M.keyOf(6, 4), M.keyOf(4, 6));
  for (let n = 1; n <= 60; n += 1) {
    const fit = M.factorPairs(n).filter(([a, b]) => (a <= M.ROWS && b <= M.COLS) || (b <= M.ROWS && a <= M.COLS));
    assert.equal(M.layoutsFor(n).length, fit.length, 'n=' + n);
  }
});

test('rotateRect swaps rows and columns', () => {
  const r = M.rectFromSize(4, 6, 1, 2);
  const rr = M.rotateRect(r);
  assert.equal(rr.r1 - rr.r0 + 1, 6);
  assert.equal(rr.c1 - rr.c0 + 1, 4);
});
