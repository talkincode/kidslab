import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../../src/tangram-theater/model.mjs';

test('standard tangram keeps seven pieces: five triangles, one square, one parallelogram', () => {
  assert.equal(M.PIECE_DEFS.length, 7);
  assert.equal(M.PIECE_DEFS.filter((p) => p.shape === 'triangle').length, 5);
  assert.equal(M.PIECE_DEFS.filter((p) => p.shape === 'square').length, 1);
  assert.equal(M.PIECE_DEFS.filter((p) => p.shape === 'para').length, 1);
  assert.equal(M.TARGETS.length, 3);
  M.TARGETS.forEach((scene) => assert.equal(scene.length, 7));
});

test('snap accepts a close piece with matching turn and flip, and rejects a wrong flip', () => {
  const target = M.targetPose(0, 0);
  const scale = M.pieceScale(0);
  assert.equal(M.snapMatches({ ...target }, target, scale), true);
  assert.equal(M.snapMatches({ ...target, x: target.x + 2 }, target, scale), false);
  assert.equal(M.snapMatches({ ...target, rotation: target.rotation + 90 }, target, scale), false);
  assert.equal(M.snapMatches({ ...target, flip: -target.flip }, target, scale), false);
});

test('fox act parallelogram target is flipped', () => {
  assert.equal(M.targetPose(1, 6).flip, -1);
  assert.equal(M.angleDistance(10, 350), 20);
});
