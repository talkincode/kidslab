// 二进制灯塔：五盏灯从左到右代表 16、8、4、2、1。亮灯是 1，灭灯是 0，亮着的位值相加就是信号。
export const BITS = [16, 8, 4, 2, 1];

export const DECODE_ROUNDS = [
  { value: 22, bits: [16, 4, 2], options: [26, 18, 22] },
  { value: 7, bits: [4, 2, 1], options: [14, 6, 7] },
  { value: 25, bits: [16, 8, 1], options: [29, 21, 25] },
];

export const MESSAGE = [
  { letter: 'S', value: 19 },
  { letter: 'O', value: 15 },
  { letter: 'S', value: 19 },
];

export function signalValue(bits) {
  return [...bits].reduce((sum, bit) => sum + bit, 0);
}

export function bitsForValue(value) {
  return BITS.filter((bit) => (value & bit) === bit);
}

export function binaryText(bits) {
  return BITS.map((bit) => (bits.includes(bit) || bits.has?.(bit) ? '1' : '0')).join('');
}

export function toggleBit(bits, bit) {
  const next = new Set(bits);
  if (next.has(bit)) next.delete(bit);
  else next.add(bit);
  return next;
}

export function checkSend(bits, target) {
  const value = signalValue(bits);
  return { ok: value === target, value, target };
}

export function checkDecode(answer, round) {
  return { ok: Number(answer) === round.value, answer: Number(answer), value: round.value };
}

export function letterValue(letter) {
  return letter.toUpperCase().charCodeAt(0) - 64;
}
