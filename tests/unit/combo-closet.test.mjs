import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HAT_IDS, TOP_IDS, LEVELS, FREE_INDEX,
  createState, resetLevel, setLevel, nextLevel, equip, chooseStock, submitOrder, setFreeCount,
  unlockNext, totalLooks, wardrobe, isFree, outfitKey, progressText, visualState, combinations, factorPairs,
} from '../../src/combo-closet/model.mjs';

const dress = (s, seq) => seq.reduce((acc, [type, id]) => equip(acc, type, id), s);

test('original levels keep their wardrobes and stock target', () => {
  assert.equal(LEVELS.length, 3);
  assert.deepEqual(LEVELS[0], { mode: 'collect', hats: ['straw', 'beret'], tops: ['star', 'rainbow'] });
  assert.deepEqual(LEVELS[1], { mode: 'collect', hats: ['party', 'top', 'cloud'], tops: ['flower', 'dot'] });
  assert.equal(LEVELS[2].mode, 'stock');
  assert.equal(LEVELS[2].target, 12);
  assert.equal(LEVELS[2].ordersNeeded, 2);
  assert.deepEqual(HAT_IDS, ['straw', 'beret', 'party', 'top', 'cloud']);
  assert.deepEqual(TOP_IDS, ['star', 'rainbow', 'flower', 'dot']);
});

test('saved progress is clamped and restored', () => {
  assert.equal(createState({}).levelIndex, 0);
  const s = createState({ level: 1, unlocked: 2 });
  assert.equal(s.levelIndex, 1);
  assert.equal(s.unlocked, 2);
  assert.equal(createState({ level: 9, unlocked: -3 }).levelIndex, 2);
  assert.equal(createState({ level: 1, unlocked: 0 }).unlocked, 1);
});

test('fitting room: needs both pieces, detects duplicates, completes at 2×2 = 4', () => {
  let s = createState();
  assert.equal(totalLooks(s), 4);
  s = equip(s, 'hat', 'straw');
  assert.equal(s.message.code, 'needTop');
  assert.equal(s.discovered.length, 0);
  s = equip(s, 'top', 'star');
  assert.equal(s.message.code, 'found');
  assert.deepEqual(s.discovered, ['straw:star']);
  s = equip(s, 'hat', 'beret');
  assert.equal(s.discovered.length, 2);
  s = equip(s, 'hat', 'straw');
  assert.equal(s.message.code, 'duplicate');
  assert.equal(s.discovered.length, 2);
  assert.equal(s.message.hat, 'straw');
  s = equip(s, 'top', 'rainbow');
  s = equip(s, 'hat', 'beret');
  assert.equal(s.discovered.length, 4);
  assert.equal(s.completed, true);
  assert.equal(s.message.code, 'foundAll');
  assert.equal(progressText(s), '4 / 4');
  // completed level ignores further dressing
  assert.equal(equip(s, 'hat', 'straw'), s);
  s = unlockNext(s);
  assert.equal(s.unlocked, 1);
});

test('items outside the current wardrobe are ignored', () => {
  const s = createState();
  assert.equal(equip(s, 'hat', 'party'), s);
  assert.equal(equip(s, 'top', 'dot'), s);
});

test('garden show completes at 3×2 = 6 and unlocks the big order', () => {
  let s = setLevel(createState({ unlocked: 1 }), 1);
  assert.equal(totalLooks(s), 6);
  s = dress(s, [['hat', 'party'], ['top', 'flower'], ['top', 'dot'], ['hat', 'top'], ['top', 'flower'], ['hat', 'cloud'], ['top', 'dot']]);
  assert.equal(s.discovered.length, 6);
  assert.equal(s.completed, true);
  assert.equal(unlockNext(s).unlocked, 2);
  assert.equal(combinations(LEVELS[1].hats, LEVELS[1].tops).length, 6);
});

test('locked levels cannot be entered; free closet is always open', () => {
  const s = createState();
  const locked = setLevel(s, 2);
  assert.equal(locked.levelIndex, 0);
  assert.equal(locked.message.code, 'locked');
  const free = setLevel(s, FREE_INDEX);
  assert.equal(isFree(free), true);
});

test('big order: directional feedback, duplicate orders, two distinct 12-look orders', () => {
  let s = setLevel(createState({ unlocked: 2 }), 2);
  assert.equal(progressText(s), '0 / 2');
  s = submitOrder(s);
  assert.equal(s.message.code, 'stockLow');
  assert.equal(s.message.product, 4);
  s = chooseStock(s, 'hat', 6);
  s = chooseStock(s, 'top', 6);
  s = submitOrder(s);
  assert.equal(s.message.code, 'stockHigh');
  s = chooseStock(s, 'hat', 3);
  s = chooseStock(s, 'top', 4);
  s = submitOrder(s);
  assert.equal(s.message.code, 'stockFirst');
  assert.equal(progressText(s), '1 / 2');
  s = submitOrder(s);
  assert.equal(s.message.code, 'stockDup');
  assert.equal(s.stock.orders.length, 1);
  s = chooseStock(s, 'hat', 4);
  s = chooseStock(s, 'top', 3);
  s = submitOrder(s);
  assert.equal(s.message.code, 'stockDone');
  assert.equal(s.completed, true);
  assert.deepEqual(s.stock.orders, [{ hats: 3, tops: 4 }, { hats: 4, tops: 3 }]);
  assert.equal(nextLevel(s).levelIndex, 0);
});

test('stock choices are clamped to 2..6 and factor pairs of 12 are exactly four', () => {
  let s = setLevel(createState({ unlocked: 2 }), 2);
  s = chooseStock(s, 'hat', 99);
  assert.equal(s.stock.hats, 6);
  s = chooseStock(s, 'top', 0);
  assert.equal(s.stock.tops, 2);
  assert.deepEqual(factorPairs(), [{ hats: 2, tops: 6 }, { hats: 3, tops: 4 }, { hats: 4, tops: 3 }, { hats: 6, tops: 2 }]);
});

test('free closet: custom counts, clamped ranges, collects h×t looks without completing a level', () => {
  let s = setLevel(createState(), FREE_INDEX);
  s = setFreeCount(s, 'hat', 3);
  s = setFreeCount(s, 'top', 3);
  assert.deepEqual(wardrobe(s), { hats: HAT_IDS.slice(0, 3), tops: TOP_IDS.slice(0, 3) });
  assert.equal(totalLooks(s), 9);
  for (const hat of wardrobe(s).hats) for (const top of wardrobe(s).tops) {
    s = equip(s, 'top', top);
    s = equip(s, 'hat', hat);
  }
  assert.equal(s.discovered.length, 9);
  assert.equal(s.message.code, 'freeDone');
  assert.equal(s.completed, false);
  s = setFreeCount(s, 'hat', 12);
  assert.equal(s.free.hats, 5);
  assert.equal(s.discovered.length, 0);
  s = setFreeCount(s, 'top', 0);
  assert.equal(s.free.tops, 1);
  assert.equal(totalLooks(s), 5);
});

test('reset clears the round but keeps unlocks; visual snapshot mirrors state', () => {
  let s = setLevel(createState({ unlocked: 2 }), 1);
  s = dress(s, [['hat', 'party'], ['top', 'flower']]);
  const v = visualState(s);
  assert.equal(v.mode, 'collect');
  assert.equal(v.wornHat, 'party');
  assert.deepEqual(v.discovered, [outfitKey('party', 'flower')]);
  s = resetLevel(s);
  assert.equal(s.discovered.length, 0);
  assert.equal(s.wornHat, null);
  assert.equal(s.unlocked, 2);
  assert.equal(s.levelIndex, 1);
});
