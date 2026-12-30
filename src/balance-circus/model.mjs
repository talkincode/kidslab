export const LEVELS = [
  {
    left: { x: 1, c: 20 },
    right: { x: 0, c: 38 },
    operations: [{ type: 'constant', amount: 10 }],
    answer: 18,
  },
  {
    left: { x: 2, c: 3 },
    right: { x: 1, c: 8 },
    operations: [{ type: 'x' }, { type: 'constant', amount: 3 }],
    answer: 5,
  },
  {
    left: { x: 3, c: 6 },
    right: { x: 0, c: 30 },
    operations: [{ type: 'constant', amount: 'left' }, { type: 'divide', amount: 3 }],
    answer: 8,
  },
];

export const cloneSide = (side) => ({ x: side.x, c: side.c });

export function expression(side) {
  const parts = [];
  if (side.x) parts.push((side.x === 1 ? '' : side.x) + 'x');
  if (side.c || parts.length === 0) {
    const value = Math.abs(side.c);
    if (parts.length && side.c >= 0) parts.push('+ ' + value);
    else if (parts.length) parts.push('− ' + value);
    else parts.push(String(side.c));
  }
  return parts.join(' ');
}

export function equationText(left, right) {
  return expression(left) + ' = ' + expression(right);
}

export function constantAmount(operation, left, right) {
  if (operation.amount !== 'left') return operation.amount;
  const amount = Math.abs(left.c);
  return amount || Math.abs(right.c);
}

export function canApply(operation, left, right, solved = false) {
  if (solved) return false;
  if (operation.type === 'x') return left.x >= 1 && right.x >= 1;
  if (operation.type === 'constant') {
    const amount = constantAmount(operation, left, right);
    return amount > 0 && left.c >= amount && right.c >= amount;
  }
  if (operation.type === 'divide') {
    return operation.amount !== 0 && [left.x, left.c, right.x, right.c]
      .every((value) => Number.isInteger(value / operation.amount));
  }
  return false;
}

export function applyOperation(operation, left, right) {
  const nextLeft = cloneSide(left);
  const nextRight = cloneSide(right);
  const amount = operation.type === 'constant'
    ? constantAmount(operation, left, right)
    : operation.amount || 1;
  if (operation.type === 'x') {
    nextLeft.x -= 1;
    nextRight.x -= 1;
  } else if (operation.type === 'constant') {
    nextLeft.c -= amount;
    nextRight.c -= amount;
  } else if (operation.type === 'divide') {
    nextLeft.x /= operation.amount;
    nextLeft.c /= operation.amount;
    nextRight.x /= operation.amount;
    nextRight.c /= operation.amount;
  }
  return { left: nextLeft, right: nextRight, amount };
}

export function isolatedValue(left, right) {
  const isolatedLeft = left.x === 1 && left.c === 0 && right.x === 0;
  const isolatedRight = right.x === 1 && right.c === 0 && left.x === 0;
  if (!isolatedLeft && !isolatedRight) return null;
  return isolatedLeft ? right.c : left.c;
}

export function sideWeight(side, xValue) {
  return side.x * xValue + side.c;
}

export function sidesBalanced(left, right, xValue) {
  return sideWeight(left, xValue) === sideWeight(right, xValue);
}

// 画面上的道具必须和当前式子一致：每个蒙面演员代表 1 个 x，
// 常数砝码按 10 kg 与余下的千克数拆开，总和等于这一侧的常数项。
export function sidePieces(side) {
  const pieces = [];
  for (let i = 0; i < side.x; i += 1) pieces.push({ kind: 'x', label: 'x' });
  let rest = side.c;
  while (rest >= 10) {
    pieces.push({ kind: 'kg', value: 10, label: '10' });
    rest -= 10;
  }
  if (rest > 0 || pieces.length === 0) pieces.push({ kind: 'kg', value: rest, label: String(rest) });
  return pieces;
}

export function pieceTotal(pieces, xValue) {
  return pieces.reduce((sum, piece) => sum + (piece.kind === 'x' ? xValue : piece.value), 0);
}

export function removeOneSide(side, operation, other) {
  const next = cloneSide(side);
  if (operation.type === 'x') next.x = Math.max(0, next.x - 1);
  else if (operation.type === 'constant') {
    const amount = constantAmount(operation, side, other);
    next.c = Math.max(0, next.c - amount);
  } else if (operation.type === 'divide' && operation.amount) {
    next.x /= operation.amount;
    next.c /= operation.amount;
  }
  return next;
}
