import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TARGETS, WALL_NUMBERS, FACTOR_CHOICES, isPrime, isComposite, validSplit, product,
  primeFactors, recipeText, splitLeaves, multiplesOfThree, wallMismatches, factorTree, leafValues,
} from '../../src/crystal-cave/model.mjs';

test('factors multiply back to the crystal, and 1 is not a factor hammer', () => {
  assert.equal(validSplit(12, 3, 4), true);
  assert.equal(validSplit(12, 2, 6), true);
  assert.equal(validSplit(12, 2, 5), false);
  assert.equal(validSplit(12, 1, 12), false);
  assert.equal(validSplit(12, 4, 4), false);
  assert.equal(splitLeaves([12], 0, 2, 5), null);
  assert.deepEqual(splitLeaves([12], 0, 3, 4), [3, 4]);
});

test('primes have exactly two positive factors and composites can be cracked', () => {
  assert.equal(isPrime(2), true);
  assert.equal(isPrime(3), true);
  assert.equal(isPrime(1), false);
  assert.equal(isPrime(9), false);
  assert.equal(isComposite(12), true);
  assert.equal(isComposite(4), true);
  assert.equal(isComposite(3), false);
  assert.deepEqual(primeFactors(12), [2, 2, 3]);
  assert.deepEqual(primeFactors(18), [2, 3, 3]);
  assert.equal(recipeText([3, 2, 2]), '2 × 2 × 3');
  assert.equal(recipeText(primeFactors(18)), '2 × 3 × 3');
});

test('different cracks of 18 end in the same prime stones', () => {
  const viaSix = splitLeaves(splitLeaves([18], 0, 3, 6), 1, 2, 3);
  const viaNine = splitLeaves(splitLeaves([18], 0, 2, 9), 1, 3, 3);
  assert.equal(product(viaSix), 18);
  assert.equal(product(viaNine), 18);
  assert.equal(recipeText(viaSix), '2 × 3 × 3');
  assert.equal(recipeText(viaNine), '2 × 3 × 3');
  assert.ok(viaSix.every(isPrime));
  assert.ok(viaNine.every(isPrime));
  assert.deepEqual(TARGETS, [12, 18]);
});

test('factor tree leaves stay equal to the recorded crystals', () => {
  const history = [{ from: 12, pair: [3, 4] }, { from: 4, pair: [2, 2] }];
  const nodes = factorTree(12, history);
  assert.deepEqual(leafValues(nodes).sort((a, b) => a - b), [2, 2, 3]);
  assert.equal(product(leafValues(nodes)), 12);
  const start = factorTree(12, []);
  assert.deepEqual(leafValues(start), [12]);
});

test('the multiple wall lights exactly the multiples of 3', () => {
  assert.deepEqual(WALL_NUMBERS, [10, 12, 14, 15, 18, 21, 22, 24, 27, 30]);
  assert.deepEqual(multiplesOfThree(), [12, 15, 18, 21, 24, 27, 30]);
  assert.deepEqual(wallMismatches([12, 15, 18, 21, 24, 27, 30]), []);
  assert.deepEqual(wallMismatches([10, 12, 15, 18, 21, 24, 27, 30]), [10]);
  assert.ok(FACTOR_CHOICES[12].some(([a, b]) => !validSplit(12, a, b)));
});
