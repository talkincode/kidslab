import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SENSES, OBJECTS, createState, setMode, probe, guess, newCase, resetCase, nextSecret,
  makerSetObject, makerToggleClue, makerRemaining, minimalClues, candidatesFor, confuseSet, sharers,
  starsFor, visualState,
} from '../../src/mystery-box/model.mjs';

test('catalog: 8 objects, 4 senses, every object has a trait per sense', () => {
  assert.equal(OBJECTS.length, 8);
  assert.deepEqual(SENSES, ['sound', 'touch', 'smell', 'shadow']);
  for (const o of OBJECTS) for (const s of SENSES) assert.equal(typeof o[s], 'string');
  assert.equal(new Set(OBJECTS.map((o) => o.shadow)).size, 8, 'silhouettes are all different');
});

test('initial state: round 1 hides the hedgehog, all 8 suspects alive, 3 stars', () => {
  const s = createState();
  assert.equal(s.mode, 'detective');
  assert.equal(s.secret, 0);
  assert.equal(s.alive.length, 8);
  assert.equal(s.stars, 3);
  assert.equal(s.solved, false);
});

test('magic moment: rustle + spiky leaves only the hedgehog', () => {
  let s = createState();
  s = probe(s, 'sound');
  assert.deepEqual(s.alive, [0, 7], 'rustle keeps hedgehog and pine cone');
  assert.equal(s.message.code, 'eliminated');
  s = probe(s, 'touch');
  assert.deepEqual(s.alive, [0]);
  assert.equal(s.message.code, 'magic');
  assert.equal(s.stars, 3);
});

test('probe is idempotent per sense and ignored after solving', () => {
  let s = probe(createState(), 'smell');
  const again = probe(s, 'smell');
  assert.equal(again, s);
  assert.equal(probe(s, 'taste'), s);
  s = guess(s, s.secret);
  assert.equal(s.solved, true);
  assert.equal(probe(s, 'touch'), s);
});

test('wrong guess removes that suspect, keeps evidence, costs a star', () => {
  let s = probe(createState(), 'sound');
  s = guess(s, 7);
  assert.equal(s.solved, false);
  assert.deepEqual(s.wrong, [7]);
  assert.ok(!s.alive.includes(7));
  assert.deepEqual(s.used, ['sound']);
  assert.equal(s.stars, 2);
  assert.equal(guess(s, 7), s, 'cannot guess an eliminated suspect');
  assert.equal(guess(s, 99), s);
  s = guess(s, 0);
  assert.equal(s.solved, true);
  assert.equal(s.revealed, true);
});

test('stars: 3 for up to two clues, minus one per extra clue and wrong guess, minimum 1', () => {
  assert.equal(starsFor(0, 0), 3);
  assert.equal(starsFor(2, 0), 3);
  assert.equal(starsFor(3, 0), 2);
  assert.equal(starsFor(4, 2), 1);
  assert.equal(starsFor(1, 5), 1);
  let s = createState();
  for (const sense of SENSES) s = probe(s, sense);
  assert.equal(s.alive.length, 1);
  assert.equal(s.stars, 1);
});

test('new case advances round and never repeats the previous object; reset keeps the same object', () => {
  let s = createState();
  s = probe(s, 'touch');
  const r = resetCase(s);
  assert.equal(r.secret, 0);
  assert.equal(r.used.length, 0);
  assert.equal(r.alive.length, 8);
  let prev = s;
  for (let i = 0; i < 30; i += 1) {
    const n = newCase(prev, () => (i % 8) / 8);
    assert.equal(n.round, prev.round + 1);
    assert.notEqual(n.secret, prev.secret);
    assert.ok(n.secret >= 0 && n.secret < 8);
    prev = n;
  }
  assert.equal(nextSecret(1, 5), 0);
});

test('every object is uniquely identifiable; minimal clue sets really single it out', () => {
  for (let i = 0; i < OBJECTS.length; i += 1) {
    const min = minimalClues(i);
    assert.ok(min.length >= 1 && min.length <= 2, 'object ' + i + ' needs ' + min.length);
    assert.deepEqual(candidatesFor(i, min), [i]);
  }
  assert.equal(minimalClues(0).length, 1, "hedgehog silhouette is unique");
});

test('maker mode: chosen clues narrow the robot detective possibilities', () => {
  let s = setMode(createState(), 'maker');
  assert.equal(s.mode, 'maker');
  s = makerSetObject(s, 1);
  assert.equal(makerRemaining(s).length, 8);
  s = makerToggleClue(s, 'touch');
  assert.deepEqual(makerRemaining(s), [0, 1], 'spiky: hedgehog and pineapple');
  assert.equal(s.message.code, 'makerAmbiguous');
  s = makerToggleClue(s, 'sound');
  assert.deepEqual(makerRemaining(s), [1]);
  assert.equal(s.message.code, 'makerUnique');
  s = makerToggleClue(s, 'sound');
  assert.deepEqual(s.maker.clues, ['touch']);
  assert.equal(makerSetObject(s, 42), s);
  assert.equal(makerToggleClue(s, 'taste'), s);
  const v = visualState(s);
  assert.equal(v.mode, 'maker');
  assert.equal(v.secret, 1);
});

test('confuse mode: shared traits list the look-alikes', () => {
  assert.deepEqual(sharers(0, 'touch'), [1]);
  assert.deepEqual(sharers(0, 'sound'), [7]);
  assert.deepEqual(sharers(0, 'shadow'), []);
  let s = setMode(createState(), 'confuse');
  s = confuseSet(s, 4, 'sound');
  assert.deepEqual(sharers(4, 'sound'), [5]);
  const v = visualState(s);
  assert.deepEqual(v.alive, [4, 5]);
  assert.equal(confuseSet(s, 20, 'taste').confuse.object, 4);
});

test('mode switching validates and detective state survives a round trip', () => {
  const s = probe(createState(), 'smell');
  assert.equal(setMode(s, 'nope'), s);
  assert.equal(setMode(s, 'detective'), s);
  const back = setMode(setMode(s, 'confuse'), 'detective');
  assert.equal(back.mode, 'detective');
  assert.equal(back.alive.length, 8);
});
