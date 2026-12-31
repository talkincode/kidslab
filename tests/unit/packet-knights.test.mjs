import test from 'node:test';
import assert from 'node:assert/strict';
import {
  splitLetter, assignRoute, dispatchSplit, reassemble, chooseShortest,
  startRescue, rerouteMissing, missingAfterLoss, LETTER,
} from '../../src/packet-knights/model.mjs';

test('a whole letter cannot pass, splitting numbers four packets', () => {
  assert.equal(splitLetter(true).ok, false);
  const split = splitLetter(false);
  assert.equal(split.packets.length, 4);
  assert.deepEqual(split.packets.map((p) => p.id), [1, 2, 3, 4]);
});

test('packets must use more than one route, and reassembly follows numbers', () => {
  let packets = splitLetter(false).packets;
  for (const id of [1, 2, 3, 4]) packets = assignRoute(packets, id, 'north');
  assert.equal(dispatchSplit(packets).reason, 'crowded');
  packets = assignRoute(packets, 2, 'south');
  packets = assignRoute(packets, 4, 'south');
  const sent = dispatchSplit(packets);
  assert.equal(sent.ok, true);
  assert.equal(sent.assembled, LETTER.join(''));
  assert.notDeepEqual(sent.arrival, [1, 2, 3, 4]);
  assert.equal(reassemble([...packets].reverse()), '守护星光');
});

test('shortest route adds segments and delay', () => {
  assert.equal(chooseShortest(1).ok, true);
  assert.equal(chooseShortest(0).ok, false);
  assert.equal(chooseShortest(2).ok, false);
});

test('a broken bridge keeps delivered packets and only missing packets are resent', () => {
  assert.equal(startRescue('valley').ok, false);
  const start = startRescue('silver');
  assert.deepEqual(start.delivered, [1, 2]);
  assert.deepEqual(missingAfterLoss(start.delivered), [3, 4]);
  assert.equal(rerouteMissing('silver').reason, 'bridge-down');
  assert.equal(rerouteMissing('valley').reason, 'congested');
  const rescued = rerouteMissing('pine');
  assert.equal(rescued.ok, true);
  assert.deepEqual(rescued.retransmitted, [3]);
  assert.equal(rescued.assembled, '守护星光');
});
