/* 仓鼠围栏 · 周长与面积（无 DOM / 无 Three.js） */
export function occupiedCells(level, shape) {
  const cells = new Set();
  const addRect = (x0, y0, w, h) => {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (x >= 0 && y >= 0) cells.add(x + ',' + y);
  };
  addRect(0, 0, shape.w, shape.h);
  if (level.kind === 'l') addRect(shape.w, Math.max(0, shape.h - shape.eh), shape.ew, shape.eh);
  return cells;
}

export function metrics(level, shape) {
  const cells = occupiedCells(level, shape);
  let perimeter = 0;
  cells.forEach((key) => {
    const [x, y] = key.split(',').map(Number);
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
      const nx = x + dx;
      const ny = y + dy;
      if (!cells.has(nx + ',' + ny)) {
        if (level.kind === 'wall' && dy === -1 && y === 0) return;
        perimeter += 1;
      }
    });
  });
  return { area: cells.size, perimeter, cells };
}

export function isSuccess(level, shape) {
  const m = metrics(level, shape);
  if (level.kind === 'reverse') return m.area === level.area && m.perimeter <= level.goalPerimeter;
  return m.perimeter === level.budget && m.area >= level.goal;
}
