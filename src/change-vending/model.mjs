export const DENOMS = [100, 50, 10];

export function changeDue(paid, price) {
  return paid - price;
}

export function trayTotal(selected) {
  return DENOMS.reduce((sum, value) => sum + (selected[value] || 0) * value, 0);
}

export function judgeChange(total, target) {
  if (total === target) return 'exact';
  return total < target ? 'short' : 'over';
}

export function exchangeYuan(inventory) {
  if (!inventory || inventory[100] <= 0) return null;
  return { 100: inventory[100] - 1, 50: inventory[50], 10: inventory[10] + 10 };
}
