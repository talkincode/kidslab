import test from 'node:test';
import assert from 'node:assert/strict';
import { expand, expandedCount, checkScore, countBlocks } from '../../src/loop-band/model.mjs';

test('notes play in score order', () => {
  const score = [{ type: 'note', sound: 'boom', id: 'a' }, { type: 'note', sound: 'clap', id: 'b' }];
  assert.deepEqual(expand(score).map((e) => e.sound), ['boom', 'clap']);
});

test('a loop expands its children by the repeat count', () => {
  const score = [{ type: 'loop', n: 4, id: 'L', children: [{ type: 'note', sound: 'boom', id: 'a' }] }];
  assert.equal(expandedCount(score), 4);
  assert.deepEqual(expand(score).map((e) => e.sound), ['boom', 'boom', 'boom', 'boom']);
  assert.equal(expand(score)[2].refs[0].pass, 3);
  assert.equal(countBlocks(score), 2);
});

test('nested loops multiply, and a mismatch reports the first different beat', () => {
  const nested = [{ type: 'loop', n: 2, id: 'outer', children: [
    { type: 'loop', n: 3, id: 'inner', children: [{ type: 'note', sound: 'boom', id: 'a' }, { type: 'note', sound: 'clap', id: 'b' }] },
  ] }];
  assert.equal(expandedCount(nested), 12);
  const ok = checkScore([{ type: 'loop', n: 4, id: 'L', children: [{ type: 'note', sound: 'boom', id: 'a' }] }], 0);
  assert.equal(ok.ok, true);
  assert.equal(ok.steps, 4);
  const bad = checkScore([{ type: 'loop', n: 3, id: 'L', children: [{ type: 'note', sound: 'boom', id: 'a' }] }], 0);
  assert.equal(bad.ok, false);
  assert.equal(bad.mismatch, 3);
});
