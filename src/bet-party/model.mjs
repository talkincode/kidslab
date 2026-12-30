/* 打赌派对 · 抽屉原理稳赢数（无 DOM / 无 Three.js） */
export function sureNumber(drawers, need) {
  return drawers * (need - 1) + 1;
}

export function worstCaseFilled(drawers, need) {
  return drawers * (need - 1);
}
