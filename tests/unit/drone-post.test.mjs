import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WAYPOINTS, ROUTES, formatPair, formatSigned, arrival, commandForTarget,
  routeMeters, metersToKm, axisAligned, routeIsStreetPath,
} from '../../src/drone-post/model.mjs';

test('ordered pairs keep x before y and use the unicode minus for negatives', () => {
  assert.equal(formatPair([4, 7]), '(4, 7)');
  assert.equal(formatPair([1, -2], true), '(+1, −2)');
  assert.equal(formatSigned(-2), '−2');
  assert.equal(formatSigned(-2).includes('-'), false);
});

test('wind shifts the commanded point, so the command is the target minus the wind', () => {
  assert.deepEqual(arrival([5, 5], [1, -2]), [6, 3]);
  assert.deepEqual(commandForTarget([6, 3], [1, -2]), [5, 5]);
  assert.deepEqual(arrival([6, 3], [1, -2]), [7, 1]);
  assert.deepEqual(arrival([4, 7], [0, 0]), [4, 7]);
});

test('map scale converts centimetres to metres and kilometres', () => {
  assert.equal(routeMeters(ROUTES[0]), 3000);
  assert.equal(metersToKm(3000), 3);
  assert.equal(routeMeters(ROUTES[1]), 2400);
  assert.equal(routeMeters(ROUTES[2]), 4000);
});

test('a postal leg must stay parallel to the x-axis or the y-axis', () => {
  assert.equal(axisAligned([0, 0], [3, 0]), true);
  assert.equal(axisAligned([3, 0], [6, 4]), false);
  assert.equal(routeIsStreetPath([0, 1, 2, 3, 4, 5]), true);
  assert.equal(routeIsStreetPath([2]), false);
  assert.deepEqual(WAYPOINTS[0], [3, 0]);
});
