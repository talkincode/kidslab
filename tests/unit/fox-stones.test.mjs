import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../../src/fox-stones/model.mjs';

test('five original rule modes are kept', () => {
  assert.deepEqual(M.MODES.map((m) => m.id), ['classic', 'max4', 'misere', 'chooser', 'setup']);
  assert.equal(M.modeById('max4').max, 4);
  assert.equal(M.modeById('misere').misere, true);
  assert.equal(M.modeById('nope').id, 'classic');
});

test('pit formula matches dynamic programming for k=1..5, normal and misère', () => {
  for (const misere of [false, true]) {
    for (let max = 1; max <= 5; max += 1) {
      for (let n = 1; n <= 30; n += 1) {
        assert.equal(M.isPit(n, max, misere), !M.firstPlayerWins(n, max, misere), `misere=${misere} k=${max} n=${n}`);
      }
    }
  }
});

test('classic pits are multiples of 4; misère pits are one more than multiples of 4', () => {
  assert.deepEqual([4, 8, 12, 16, 20].map((n) => M.isPit(n, 3)), [true, true, true, true, true]);
  assert.equal(M.isPit(9, 3), false);
  assert.deepEqual([1, 5, 9, 13].map((n) => M.isPit(n, 3, true)), [true, true, true, true]);
  assert.equal(M.isPit(4, 3, true), false);
  assert.equal(M.isPit(0, 3), false);
});

test('best take leaves a pit, and is null exactly on pits', () => {
  for (const misere of [false, true]) {
    for (let max = 1; max <= 5; max += 1) {
      for (let n = 1; n <= 30; n += 1) {
        const take = M.bestTake(n, max, misere);
        if (M.isPit(n, max, misere)) { assert.equal(take, null); continue; }
        assert.ok(M.legalTake(take, n, max));
        const left = n - take;
        if (left === 0) assert.equal(misere, false);
        else assert.equal(M.isPit(left, max, misere), true);
      }
    }
  }
  assert.equal(M.bestTake(9, 3), 1);
  assert.equal(M.bestTake(2, 3, true), 1);
});

test('fox plays the winning move when it exists and otherwise a legal move', () => {
  assert.equal(M.foxTake(9, 3, false), 1);
  for (let n = 1; n <= 21; n += 1) {
    for (const r of [0, 0.5, 0.999]) {
      const take = M.foxTake(n, 3, false, () => r);
      assert.ok(M.legalTake(take, n, 3), `n=${n} take=${take}`);
    }
  }
});

test('legal take rejects zero, too many, and more than remain', () => {
  assert.equal(M.legalTake(1, 5, 3), true);
  assert.equal(M.legalTake(0, 5, 3), false);
  assert.equal(M.legalTake(4, 5, 3), false);
  assert.equal(M.legalTake(3, 2, 3), false);
  assert.equal(M.legalTake(1.5, 5, 3), false);
});

test('first classic game starts with 9 stones; later starts stay in range', () => {
  assert.equal(M.startCount('classic', 0), 9);
  for (const r of [0, 0.5, 0.999]) {
    const a = M.startCount('classic', 2, () => r);
    assert.ok(a >= 13 && a <= 21);
    const b = M.startCount('max4', 2, () => r);
    assert.ok(b >= 16 && b <= 21);
  }
});

test('fox starts only when the opening is a pit (chooser and setup excluded)', () => {
  const m = (id) => M.modeById(id);
  assert.equal(M.foxStartsOpening(9, m('classic')), false);
  assert.equal(M.foxStartsOpening(16, m('classic')), true);
  assert.equal(M.foxStartsOpening(13, m('misere')), true);
  assert.equal(M.foxStartsOpening(16, m('chooser')), false);
  assert.equal(M.foxStartsOpening(16, m('setup')), false);
});

test('end-of-round winner respects normal, misère and bunny rules', () => {
  assert.equal(M.humanWinsAtEnd('human', false), true);
  assert.equal(M.humanWinsAtEnd('fox', false), false);
  assert.equal(M.humanWinsAtEnd('human', true), false);
  assert.equal(M.humanWinsAtEnd('fox', true), true);
  assert.equal(M.humanWinsAtEnd('rabbit', false, true), true);
});

test('group layout covers every stone; misère separates the lone last stone', () => {
  for (const misere of [false, true]) {
    for (let max = 1; max <= 5; max += 1) {
      for (let n = 1; n <= 30; n += 1) {
        const g = M.groupLayout(n, max, misere);
        assert.equal(g.reduce((s, x) => s + x.size, 0), n);
        let idx = 0;
        g.forEach((x) => { assert.equal(x.start, idx); idx += x.size; });
      }
    }
  }
  const g = M.groupLayout(9, 3);
  assert.deepEqual(g.map((x) => x.size), [4, 4, 1]);
  const gm = M.groupLayout(9, 3, true);
  assert.equal(gm[0].lone, true);
  assert.deepEqual(gm.map((x) => x.size), [1, 4, 4]);
});

test('insight reports take and leave for non-pits', () => {
  assert.deepEqual(M.insight(17, 3), { pit: false, take: 1, leave: 16, base: 4, rem: 1 });
  assert.equal(M.insight(16, 3).pit, true);
});

test('custom rules are clamped to safe ranges', () => {
  assert.deepEqual(M.clampCustom({ stones: 99, max: 0, misere: 1, opponent: 'duo', first: 'p2' }), { stones: 30, max: 1, misere: true, first: 'p2', opponent: 'duo' });
  assert.deepEqual(M.clampCustom(null), { stones: 12, max: 3, misere: false, first: 'human', opponent: 'fox' });
});
