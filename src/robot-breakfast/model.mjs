// 机器人早餐：顺序执行。机器人按槽位从左到右执行，出错时停在那一步。
export const LEVELS = [
  { id: 'l1', slots: 3, cards: ['bread', 'toast', 'serve'], solution: ['bread', 'toast', 'serve'] },
  { id: 'l2', slots: 5, cards: ['bread', 'toast', 'jam', 'unlockJam', 'serve'], solution: ['bread', 'toast', 'unlockJam', 'jam', 'serve'] },
  { id: 'l3', slots: 3, cards: ['milk', 'cup', 'serve'], solution: ['cup', 'milk', 'serve'] },
  { id: 'l4', slots: 4, cards: ['bowl', 'milk', 'cereal', 'serve'], solution: ['bowl', 'milk', 'cereal', 'serve'] },
  { id: 'l5', slots: 6, cards: ['bread', 'toast', 'cup', 'milk', 'serve', 'plate'], solution: ['bread', 'toast', 'cup', 'milk', 'serve'] },
  { id: 'l6', slots: 5, cards: ['plate', 'bread', 'toast', 'unlockJam', 'jam', 'serve'], solution: ['bread', 'toast', 'unlockJam', 'jam', 'serve'] },
  { id: 'l7', slots: 6, cards: ['bread', 'butter', 'toast', 'unlockJam', 'jam', 'serve'], solution: ['bread', 'toast', 'butter', 'unlockJam', 'jam', 'serve'] },
  { id: 'l8', slots: 7, free: true, cards: ['bread', 'toast', 'butter', 'unlockJam', 'jam', 'cup', 'milk', 'bowl', 'cereal', 'serve'], solution: ['bread', 'toast', 'serve'] },
];

export function compact(program) {
  return program.filter(Boolean);
}

function blank() {
  return { bread: false, toasted: false, butter: false, jamOpen: false, jam: false, cup: false, milk: false, bowl: false, cereal: false, served: false, plate: false };
}

function apply(st, action, index) {
  if (action === 'toast' && st.butter && !st.toasted) return 'disasterBurn';
  if (action === 'jam' && !st.jamOpen) return 'disasterJam';
  if (action === 'milk' && !st.cup && !st.bowl) return 'disasterMilk';
  if (action === 'cereal' && !st.bowl) return 'disasterCereal';
  if (action === 'bread') st.bread = true;
  if (action === 'toast') {
    if (!st.bread) return 'disasterMissing';
    st.toasted = true;
  }
  if (action === 'butter') st.butter = true;
  if (action === 'unlockJam') st.jamOpen = true;
  if (action === 'jam') {
    if (!st.toasted) return 'disasterOrder';
    st.jam = true;
  }
  if (action === 'cup') st.cup = true;
  if (action === 'milk') st.milk = true;
  if (action === 'bowl') st.bowl = true;
  if (action === 'cereal') st.cereal = true;
  if (action === 'plate') st.plate = true;
  if (action === 'serve') st.served = true;
  return null;
}

export function execute(program, levelIndex) {
  const level = LEVELS[levelIndex];
  const steps = compact(program);
  const st = blank();
  const trace = [];
  for (let i = 0; i < steps.length; i++) {
    const fail = apply(st, steps[i], i);
    trace.push({ index: i, action: steps[i], ok: !fail, kitchen: { ...st } });
    if (fail) return { ok: false, stoppedAt: i, reason: fail, trace, steps: steps.length };
  }
  if (!st.served) return { ok: false, stoppedAt: Math.max(0, steps.length - 1), reason: 'disasterServe', trace, steps: steps.length };
  if (level.free) {
    const edible = (st.bread && st.toasted) || (st.cup && st.milk) || (st.bowl && st.milk && st.cereal);
    if (!edible) return { ok: false, stoppedAt: 0, reason: 'disasterMissing', trace, steps: steps.length };
    return { ok: true, stoppedAt: steps.length - 1, reason: null, trace, steps: steps.length };
  }
  const same = steps.length === level.solution.length && steps.every((a, i) => a === level.solution[i]);
  if (!same) {
    let bad = steps.findIndex((a, i) => a !== level.solution[i]);
    if (bad < 0) bad = Math.min(steps.length, level.solution.length) - 1;
    return { ok: false, stoppedAt: Math.max(0, bad), reason: 'disasterOrder', trace, steps: steps.length };
  }
  return { ok: true, stoppedAt: steps.length - 1, reason: null, trace, steps: steps.length };
}
