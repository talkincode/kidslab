export const TARGETS = [12, 18];
export const WALL_NUMBERS = [10, 12, 14, 15, 18, 21, 22, 24, 27, 30];
export const FACTOR_CHOICES = {
  4: [[2, 2], [2, 3], [1, 4], [3, 4]],
  6: [[2, 3], [3, 3], [2, 4], [1, 6]],
  9: [[3, 3], [2, 4], [2, 5], [1, 9]],
  12: [[3, 4], [2, 6], [2, 5], [4, 4]],
  18: [[3, 6], [2, 9], [3, 5], [4, 5]],
};

export function isPrime(value) {
  if (!Number.isInteger(value) || value < 2) return false;
  for (let divisor = 2; divisor * divisor <= value; divisor += 1) {
    if (value % divisor === 0) return false;
  }
  return true;
}

export function isComposite(value) {
  return Number.isInteger(value) && value > 1 && !isPrime(value);
}

export function validSplit(value, a, b) {
  return Number.isInteger(a) && Number.isInteger(b) && a > 1 && b > 1 && a * b === value;
}

export function product(values) {
  return values.reduce((total, value) => total * value, 1);
}

export function primeFactors(value) {
  const factors = [];
  let rest = value;
  for (let divisor = 2; divisor <= rest; divisor += 1) {
    while (rest % divisor === 0) {
      factors.push(divisor);
      rest /= divisor;
    }
  }
  return factors;
}

export function recipeText(leaves) {
  return [...leaves].sort((a, b) => a - b).join(' × ');
}

export function splitLeaves(leaves, index, a, b) {
  const value = leaves[index];
  if (!validSplit(value, a, b)) return null;
  const next = leaves.slice();
  next.splice(index, 1, a, b);
  return next;
}

export function multiplesOfThree(numbers = WALL_NUMBERS) {
  return numbers.filter((value) => value % 3 === 0);
}

export function wallMismatches(selected, numbers = WALL_NUMBERS) {
  const expected = multiplesOfThree(numbers);
  return numbers.filter((value) => selected.includes(value) !== expected.includes(value));
}

export function factorTree(target, history) {
  const nodes = [{ id: 0, value: target, parent: null, depth: 0 }];
  history.forEach((step) => {
    const parent = nodes.find((node) => node.value === step.from && !nodes.some((child) => child.parent === node.id));
    if (!parent) return;
    step.pair.forEach((value) => {
      nodes.push({ id: nodes.length, value, parent: parent.id, depth: parent.depth + 1 });
    });
  });
  return nodes;
}

export function leafValues(nodes) {
  return nodes.filter((node) => !nodes.some((child) => child.parent === node.id)).map((node) => node.value);
}
