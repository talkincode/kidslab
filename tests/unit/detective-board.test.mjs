import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CASES, key, startState, resetCase, cur, selectClue, setMarkMode, guideState, markCell, accuse, useHint,
  progress, starsFor, deductionChain, pendingDirectTargets, clueDone,
  MAKER_ASSIGNMENTS, makerCluePool, makerSolutions, makerVerdict, makerMinimal,
} from '../../src/detective-board/model.mjs';

function autoSolve(ci) {
  let s = startState(ci);
  let guard = 0;
  while (!s.won && guard++ < 80) {
    const c = cur(s);
    const g = guideState(s);
    if (g.code === 'liar') { s = accuse(s, c.falseClue).state; continue; }
    if (!g.canMark) {
      const cand = c.clues.findIndex((cl, i) => i !== c.falseClue && !clueDone(s, i) && pendingDirectTargets(s, cl).length);
      if (cand < 0) break;
      s = selectClue(s, cand);
      continue;
    }
    const t = g.targets[0];
    s = setMarkMode(s, t.mark);
    s = markCell(s, t.person, t.dimId, t.val).state;
  }
  return s;
}

test('six original cases are kept with bilingual titles', () => {
  assert.equal(CASES.length, 6);
  for (const c of CASES) { assert.ok(c.title.zh && c.title.en); assert.ok(c.story.length >= 3); }
  assert.equal(CASES[5].liar, true);
  assert.equal(CASES[5].falseClue, 2);
});

test('every case can be solved by following the guided flow (incl. cases 4-6 fixed in 3D renovation)', () => {
  for (let i = 0; i < 6; i += 1) {
    const s = autoSolve(i);
    assert.equal(s.won, true, 'case ' + i + ' solved');
    const pr = progress(s);
    assert.equal(pr.cluesDone, pr.cluesTotal);
  }
});

test('deduction chain reaches the stored solution for every case', () => {
  CASES.forEach((c, i) => {
    const chain = deductionChain(c);
    const last = chain[chain.length - 1].marks;
    c.people.forEach((p) => c.dims.forEach((d) => {
      assert.equal(last[key(p.id, d.id, c.solution[p.id][d.id])], 'yes', 'case ' + i);
    }));
    if (c.liar) assert.equal(chain[chain.length - 1].liar, true);
  });
});

test('start state highlights the first pending clue and picks its pin', () => {
  const s = startState(0);
  assert.equal(s.hintClue, 0);
  assert.equal(s.markMode, 'no');
  assert.equal(guideState(s).code, 'pin');
});

test('marking before picking a clue, wrong cell and wrong pin are rejected without changing marks', () => {
  let s = startState(0);
  s = { ...s, hintClue: -1 };
  assert.equal(markCell(s, 'milo', 'drink', 'juice').result, 'chooseFirst');
  s = startState(0);
  const wrong = markCell(s, 'nina', 'drink', 'milk');
  assert.equal(wrong.result, 'wrongCell');
  assert.deepEqual(wrong.state.marks, {});
  const pin = markCell(setMarkMode(s, 'yes'), 'milo', 'drink', 'juice');
  assert.equal(pin.result, 'wrongPin');
  assert.equal(pin.need, 'no');
});

test('pinning yes propagates elimination across row and column', () => {
  let s = startState(0);
  s = selectClue(s, 1);
  assert.equal(s.markMode, 'yes');
  const r = markCell(s, 'nina', 'drink', 'milk');
  assert.equal(r.result, 'ok');
  assert.equal(r.state.marks[key('nina', 'drink', 'juice')], 'no');
  assert.equal(r.state.marks[key('milo', 'drink', 'milk')], 'no');
  assert.equal(r.completed, true);
});

test('hints cost a hunch, stop at zero, and stars drop with hints used', () => {
  let s = startState(2);
  for (let i = 0; i < 3; i += 1) { const r = useHint(s); assert.equal(r.result, 'hint'); s = r.state; }
  assert.equal(s.hintsLeft, 0);
  assert.equal(useHint(s).result, 'noHints');
  assert.deepEqual([starsFor(0), starsFor(1), starsFor(2), starsFor(3)], [3, 2, 1, 1]);
});

test('lying witness: wrong accusation is reported, right one closes the case', () => {
  let s = startState(5);
  let guard = 0;
  while (guideState(s).code !== 'liar' && guard++ < 40) {
    const c = cur(s); const g = guideState(s);
    if (!g.canMark) {
      const cand = c.clues.findIndex((cl, i) => i !== c.falseClue && !clueDone(s, i) && pendingDirectTargets(s, cl).length);
      s = selectClue(s, cand); continue;
    }
    const t = g.targets[0]; s = setMarkMode(s, t.mark); s = markCell(s, t.person, t.dimId, t.val).state;
  }
  const bad = accuse(s, 0);
  assert.equal(bad.result, 'wrongLie');
  assert.equal(bad.state.won, false);
  const good = accuse(bad.state, 2);
  assert.equal(good.result, 'rightLie');
  assert.equal(good.state.won, true);
});

test('resetCase clears marks and keeps mode', () => {
  const s = { ...autoSolve(1), mode: 'replay' };
  const r = resetCase(s, 1);
  assert.deepEqual(r.marks, {});
  assert.equal(r.won, false);
  assert.equal(r.mode, 'replay');
});

test('maker: 6 arrangements, 18 clue cards, verdicts for empty/unique/ambiguous/contradiction', () => {
  assert.equal(MAKER_ASSIGNMENTS.length, 6);
  assert.equal(makerCluePool().length, 18);
  assert.equal(makerVerdict(0, []).code, 'empty');
  const min = makerMinimal(0);
  assert.equal(makerSolutions(min).length, 1);
  assert.equal(makerVerdict(0, min).code, 'unique');
  const one = makerCluePool().find((cl) => makerSolutions([cl.id]).length > 1 && makerSolutions([cl.id]).some((a) => a.join() === MAKER_ASSIGNMENTS[0].join()));
  assert.equal(makerVerdict(0, [one.id]).code, 'ambiguous');
  const bad = makerCluePool().find((cl) => !makerSolutions([cl.id]).some((a) => a.join() === MAKER_ASSIGNMENTS[0].join()));
  assert.equal(makerVerdict(0, [bad.id]).code, 'contradiction');
  for (let i = 0; i < 6; i += 1) assert.ok(makerMinimal(i), 'every secret has a minimal clue set');
});
