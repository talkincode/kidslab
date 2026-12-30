/* 海盗验金室 · 纯称量推理（无 DOM / 无 Three.js）
   假币只有一枚。默认假币更轻；unknownBias 时假币可能更轻或更重。
   一次称量三种结果：left = 左盘更重（下沉），right = 右盘更重，balance = 平衡。
*/

export const MISSIONS = [
  { id: 'nine-free', coins: 9, maxWeigh: 6, unknownBias: false, strict: false, icon: '⅓' },
  { id: 'nine-two', coins: 9, maxWeigh: 2, unknownBias: false, strict: true, icon: '2×' },
  { id: 'twentyseven', coins: 27, maxWeigh: 3, unknownBias: false, strict: true, icon: '27' },
  { id: 'twelve-hard', coins: 12, maxWeigh: 3, unknownBias: true, strict: true, icon: '±' },
];

export function missionAt(index) {
  return MISSIONS[Math.min(MISSIONS.length - 1, Math.max(0, Number(index) || 0))];
}

export function initialPossibilities(count, unknownBias) {
  const list = [];
  for (let id = 1; id <= count; id += 1) {
    list.push({ id, kind: 'light' });
    if (unknownBias) list.push({ id, kind: 'heavy' });
  }
  return list;
}

export function coinDelta(id, fakeId, fakeKind) {
  if (id !== fakeId) return 0;
  return fakeKind === 'heavy' ? 1 : -1;
}

/** @returns {'left'|'right'|'balance'} 哪一边更重（下沉） */
export function weighResult(leftIds, rightIds, fakeId, fakeKind) {
  const sum = (ids) => ids.reduce((w, id) => w + coinDelta(id, fakeId, fakeKind), 0);
  const lw = sum(leftIds);
  const rw = sum(rightIds);
  if (lw > rw) return 'left';
  if (rw > lw) return 'right';
  return 'balance';
}

export function simulateOutcome(leftIds, rightIds, hyp) {
  return weighResult(leftIds, rightIds, hyp.id, hyp.kind);
}

export function filterPossibilities(possibilities, leftIds, rightIds, outcome) {
  return possibilities.filter((hyp) => simulateOutcome(leftIds, rightIds, hyp) === outcome);
}

export function suspectIds(possibilities) {
  return [...new Set(possibilities.map((p) => p.id))].sort((a, b) => a - b);
}

export function genuineIds(count, possibilities) {
  const alive = new Set(possibilities.map((p) => p.id));
  const out = [];
  for (let id = 1; id <= count; id += 1) if (!alive.has(id)) out.push(id);
  return out;
}

export function canWeighPans(leftIds, rightIds) {
  if (!leftIds.length || !rightIds.length) return 'empty';
  if (leftIds.length !== rightIds.length) return 'unequal';
  return 'ok';
}

/** 把一组嫌疑尽量均分成左、右、不上称三组。 */
export function ternarySplit(ids) {
  const list = [...ids];
  const n = list.length;
  const size = Math.max(1, Math.floor(n / 3));
  return {
    left: list.slice(0, size),
    right: list.slice(size, size * 2),
    out: list.slice(size * 2),
  };
}
