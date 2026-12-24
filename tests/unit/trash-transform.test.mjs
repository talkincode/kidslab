import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MATERIALS, MATERIAL_INFO, ITEMS, ITEM_IDS, SHIFTS, MODES, CARBON,
  createState, serialize, openPods, currentItem, shiftStars, setMode, enterShift,
  selectFreeItem, sortInto, nextShift, playAgain, setCarbon, carbonCompare, carbonSaving, visualState,
} from '../../src/trash-transform/model.mjs';

test('catalog: every item maps to a known material, every shift queue item exists', () => {
  assert.deepEqual(MATERIALS, ['plastic', 'metal', 'paper', 'glass', 'organic']);
  assert.equal(ITEM_IDS.length, 10);
  for (const id of ITEM_IDS) assert.ok(MATERIALS.includes(ITEMS[id].material), id);
  for (const m of MATERIALS) {
    assert.ok(MATERIAL_INFO[m].product);
    assert.ok(ITEM_IDS.some((id) => ITEMS[id].material === m), m + ' has items');
  }
  for (const shift of SHIFTS) {
    for (const id of shift.queue) {
      assert.ok(ITEMS[id], id);
      assert.ok(shift.pods.includes(ITEMS[id].material), id + ' pod open in its shift');
    }
  }
  assert.deepEqual(MODES, ['shift', 'free', 'carbon']);
});

test('initial state: shift 1 with plastic, metal, paper pods and 4 scraps', () => {
  const s = createState();
  assert.equal(s.mode, 'shift');
  assert.equal(s.shift, 0);
  assert.deepEqual(openPods(s), ['plastic', 'metal', 'paper']);
  assert.equal(currentItem(s), 'bottle');
  assert.equal(s.total, 4);
  assert.equal(s.sorted, 0);
  assert.equal(s.finished, false);
});

test('createState sanitizes corrupt saved data', () => {
  const s = createState({ shift: 99, mode: 'bogus', completedShifts: [0, 7, 'x'], counts: { plastic: -3, metal: 2 }, codex: ['gold'], stars: { 0: 9 } });
  assert.equal(s.shift, 2, 'out-of-range shift is clamped to the last shift');
  assert.equal(s.mode, 'shift');
  assert.deepEqual(s.completedShifts, [0]);
  assert.equal(s.counts.plastic, 0);
  assert.equal(s.counts.metal, 2);
  assert.deepEqual(s.codex, []);
  assert.equal(s.stars[0], 3);
  assert.equal(createState(null).shift, 0);
});

test('correct sort: scrap leaves the belt, counter and codex update', () => {
  let s = createState();
  s = sortInto(s, 'plastic');
  assert.equal(s.message.code, 'transform');
  assert.deepEqual(s.lastTransform, { item: 'bottle', material: 'plastic' });
  assert.equal(currentItem(s), 'can');
  assert.equal(s.counts.plastic, 1);
  assert.deepEqual(s.codex, ['plastic']);
  assert.equal(s.sorted, 1);
});

test('wrong sort: scrap stays, mistake counted, explanation names the right pod', () => {
  let s = createState();
  s = sortInto(s, 'metal');
  assert.equal(s.message.code, 'wrong');
  assert.equal(s.message.correct, 'plastic');
  assert.equal(currentItem(s), 'bottle');
  assert.equal(s.mistakes[0], 1);
  assert.equal(s.sorted, 0);
});

test('locked pod in shift 1 refuses glass and organic', () => {
  const s = sortInto(createState(), 'glass');
  assert.equal(s.message.code, 'lockedPod');
  assert.equal(currentItem(s), 'bottle');
});

test('stars: 3 for no mistakes, 2 for up to two, 1 otherwise', () => {
  assert.equal(shiftStars(0), 3);
  assert.equal(shiftStars(1), 2);
  assert.equal(shiftStars(2), 2);
  assert.equal(shiftStars(3), 1);
});

function clearShift(state, wrongs = 0) {
  let s = state;
  for (let i = 0; i < wrongs; i++) {
    const item = currentItem(s);
    const bad = openPods(s).find((m) => m !== ITEMS[item].material);
    s = sortInto(s, bad);
  }
  let guard = 0;
  while (currentItem(s) && guard++ < 20) s = sortInto(s, ITEMS[currentItem(s)].material);
  return s;
}

test('finishing shift 1 unlocks shift 2 and records stars', () => {
  let s = clearShift(createState(), 1);
  assert.equal(s.message.code, 'shiftDone');
  assert.deepEqual(s.completedShifts, [0]);
  assert.equal(s.stars[0], 2);
  assert.equal(s.unlocked, 1);
  assert.equal(currentItem(s), null);
  assert.equal(sortInto(s, 'plastic').message.code, 'noItem');
  s = nextShift(s);
  assert.equal(s.shift, 1);
  assert.ok(openPods(s).includes('glass'));
  assert.equal(currentItem(s), 'jar');
});

test('clearing all three shifts finishes the course', () => {
  let s = clearShift(createState());
  s = nextShift(s);
  s = clearShift(s);
  assert.equal(s.unlocked, 2);
  s = nextShift(s);
  assert.ok(openPods(s).includes('organic'));
  s = clearShift(s);
  assert.equal(s.message.code, 'allDone');
  assert.equal(s.finished, true);
  const again = playAgain(s);
  assert.equal(again.finished, false);
  assert.deepEqual(again.completedShifts, []);
});

test('locked shift cannot be entered, completed shift can be revisited', () => {
  let s = createState();
  assert.equal(enterShift(s, 2).message.code, 'lockedShift');
  assert.equal(enterShift(s, 2).shift, 0);
  s = clearShift(s);
  s = enterShift(s, 0);
  assert.equal(s.message.code, 'shiftAlreadyDone');
  assert.deepEqual(s.queue, []);
});

test('free workshop: all pods open, chosen scrap transforms without consuming a queue', () => {
  let s = setMode(createState(), 'free');
  assert.equal(s.mode, 'free');
  assert.deepEqual(openPods(s), [...MATERIALS]);
  s = selectFreeItem(s, 'leaves');
  assert.equal(currentItem(s), 'leaves');
  assert.equal(selectFreeItem(s, 'nope').free.item, 'leaves');
  const wrong = sortInto(s, 'paper');
  assert.equal(wrong.message.code, 'wrong');
  s = sortInto(s, 'organic');
  assert.equal(s.message.code, 'freeTransform');
  assert.equal(s.counts.organic, 1);
  assert.ok(s.codex.includes('organic'));
  assert.equal(currentItem(s), 'leaves');
});

test('carbon comparison: aluminium recycling saves the most, counts are clamped', () => {
  assert.equal(carbonSaving('metal'), 95);
  for (const m of MATERIALS) assert.ok(CARBON[m].recycled > 0 && CARBON[m].recycled < 100);
  const c = carbonCompare('metal', 10);
  assert.deepEqual(c, { fresh: 1000, recycled: 50, saved: 950, savingPct: 95, count: 10 });
  let s = setCarbon(setMode(createState(), 'carbon'), 'glass', 999);
  assert.equal(s.carbon.material, 'glass');
  assert.equal(s.carbon.count, 50);
  s = setCarbon(s, 'bogus', 0);
  assert.equal(s.carbon.material, 'glass');
  assert.equal(s.carbon.count, 1);
  assert.equal(currentItem(s), null);
  assert.equal(sortInto(s, 'glass').mode, 'carbon');
});

test('serialize round-trips progress and does not persist the carbon view', () => {
  let s = clearShift(createState());
  s = nextShift(s);
  s = sortInto(s, 'glass');
  const saved = serialize(setMode(s, 'carbon'));
  assert.equal(saved.mode, 'shift');
  const r = createState(saved);
  assert.equal(r.shift, 1);
  assert.deepEqual(r.queue, s.queue);
  assert.deepEqual(r.counts, s.counts);
  assert.deepEqual(r.codex, s.codex);
  assert.equal(r.stars[0], 3);
});

test('visualState snapshot mirrors the logic state', () => {
  const s = sortInto(createState(), 'plastic');
  const v = visualState(s);
  assert.equal(v.item, 'can');
  assert.deepEqual(v.queue, ['can', 'newspaper', 'cap']);
  assert.deepEqual(v.lastTransform, { item: 'bottle', material: 'plastic' });
});
