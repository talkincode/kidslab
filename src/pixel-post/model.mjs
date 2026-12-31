// 像素邮局：8×8 网格，1 是深色，0 是空白。按行扫描。行程长度编码写成“次数×值”。
export const STAMP = [
  '00000000',
  '01100110',
  '11111111',
  '11111111',
  '01111110',
  '00111100',
  '00011000',
  '00000000',
];
export const STAMP_BITS = STAMP.join('');
export const RECEIVE_ROWS = ['00111100', '01000010', '10100101'];

// 选项顺序故意不把正确答案放在第一项，避免位置泄露答案。
export const RLE_TASKS = [
  { bits: '00001111', correct: '4×0 · 4×1', options: ['1×0 · 1×1', '4×0 · 4×1', '4×1 · 4×0'] },
  { bits: '00111000', correct: '2×0 · 3×1 · 3×0', options: ['3×0 · 2×1 · 3×0', '2×0 · 3×1 · 2×0', '2×0 · 3×1 · 3×0'] },
  { bits: '01010101', correct: '1×0 · 1×1 · 1×0 · 1×1 · 1×0 · 1×1 · 1×0 · 1×1', options: ['4×0 · 4×1', '8×(01)', '1×0 · 1×1 · 1×0 · 1×1 · 1×0 · 1×1 · 1×0 · 1×1'] },
];

export function stampIndexes() {
  return [...STAMP_BITS].map((bit, index) => (bit === '1' ? index : -1)).filter((index) => index >= 0);
}

export function checkStamp(painted) {
  const target = new Set(stampIndexes());
  const set = painted instanceof Set ? painted : new Set(painted);
  const missing = [...target].filter((index) => !set.has(index)).length;
  const extra = [...set].filter((index) => !target.has(index)).length;
  return { ok: missing === 0 && extra === 0, missing, extra };
}

export function rowBits(selected) {
  const set = selected instanceof Set ? selected : new Set(selected);
  return Array.from({ length: 8 }, (_, index) => (set.has(index) ? '1' : '0')).join('');
}

export function checkRow(selected, round) {
  const actual = rowBits(selected);
  const expected = RECEIVE_ROWS[round];
  return { ok: actual === expected, actual, expected };
}

export function runsOf(bits) {
  const runs = [];
  for (const bit of bits) {
    const last = runs[runs.length - 1];
    if (last && last.bit === bit) last.count += 1;
    else runs.push({ bit, count: 1 });
  }
  return runs;
}

export function encodeRle(bits) {
  return runsOf(bits).map((run) => run.count + '×' + run.bit).join(' · ');
}

export function checkRle(answer, round) {
  const task = RLE_TASKS[round];
  return { ok: answer === task.correct, answer, correct: task.correct };
}

export function optionsRevealAnswer(task) {
  return task.options[0] === task.correct;
}
