import assert from 'node:assert/strict';
import test from 'node:test';
import {
  tokenize,
  compileTurtle,
  hslToHex,
  PRESETS,
  MAX_STEPS,
} from '../../src/turtle-studio/model.mjs';

test('tokenize splits brackets even when tightly packed', () => {
  assert.deepEqual(tokenize('重复 4[前进 100 右转 90]'), ['重复', '4', '[', '前进', '100', '右转', '90', ']']);
  assert.deepEqual(tokenize('repeat 5 [fd 80 rt 144] # comment'), ['repeat', '5', '[', 'fd', '80', 'rt', '144', ']']);
});

test('compileTurtle square closes at origin with 360° total turn', () => {
  const res = compileTurtle(PRESETS.square.zh.code);
  assert.equal(res.ok, true);
  assert.equal(res.stats.segments, 4);
  assert.equal(res.stats.totalTurnDeg, 360);
  assert.ok(Math.abs(res.stats.endX) < 0.2);
  assert.ok(Math.abs(res.stats.endZ) < 0.2);
  assert.equal(res.stats.maxDepth, 1);
});

test('compileTurtle star produces 5 segments and 720° total turn', () => {
  const res = compileTurtle(PRESETS.star.en.code);
  assert.equal(res.ok, true);
  assert.equal(res.stats.segments, 5);
  assert.equal(res.stats.totalTurnDeg, 720);
  assert.equal(res.stats.turns, 5);
});

test('compileTurtle nested flower compiles 24*4 = 96 segments with depth 2', () => {
  const res = compileTurtle(PRESETS.flower.zh.code);
  assert.equal(res.ok, true);
  assert.equal(res.stats.segments, 96);
  assert.equal(res.stats.maxDepth, 2);
  assert.equal(res.stats.totalTurnDeg, 24 * (360 + 15));
});

test('all built-in presets compile cleanly in both zh and en', () => {
  for (const [id, p] of Object.entries(PRESETS)) {
    const rZh = compileTurtle(p.zh.code);
    const rEn = compileTurtle(p.en.code);
    assert.equal(rZh.ok, true, `preset ${id} zh failed`);
    assert.equal(rEn.ok, true, `preset ${id} en failed`);
    assert.equal(rZh.stats.segments, rEn.stats.segments, `preset ${id} segment mismatch`);
  }
});

test('pen up / pen down suppresses drawn segments while moving turtle', () => {
  const res = compileTurtle('pu fd 50 pd fd 50');
  assert.equal(res.ok, true);
  assert.equal(res.stats.moves, 2);
  assert.equal(res.stats.segments, 1);
  assert.equal(res.stats.totalDist, 100);
});

test('syntax and runaway-step errors are reported safely', () => {
  assert.equal(compileTurtle('前进 abc').errorType, 'need_num');
  assert.equal(compileTurtle('重复 4 前进 10').errorType, 'need_bracket');
  assert.equal(compileTurtle('跳舞 3').errorType, 'unknown');
  assert.equal(compileTurtle('重复 500 [ 重复 50 [ 前进 1 ] ]').errorType, 'too_many');
  assert.ok(MAX_STEPS === 20000);
});

test('hslToHex produces valid 6-digit hex codes', () => {
  assert.match(hslToHex(0), /^#[0-9a-f]{6}$/);
  assert.match(hslToHex(120), /^#[0-9a-f]{6}$/);
  assert.match(hslToHex(240), /^#[0-9a-f]{6}$/);
});
