// 循环乐队：循环展开。嵌套循环按从外到内重复，展开后的拍数等于实际演奏步数。
export const LEVELS = [
  { id: 'l1', target: ['boom', 'boom', 'boom', 'boom'], ideal: 2 },
  { id: 'l2', target: ['boom', 'clap', 'boom', 'clap', 'boom', 'clap', 'boom', 'clap'], ideal: 3 },
  { id: 'l3', target: ['boom', 'clap', 'shake', 'boom', 'clap', 'shake', 'boom', 'clap', 'shake'], ideal: 3 },
  { id: 'l4', target: ['bass', 'boom', 'clap', 'bass', 'boom', 'clap', 'bass', 'boom', 'clap'], ideal: 3 },
  { id: 'l5', target: ['bell', 'boom', 'bell', 'boom', 'bell', 'boom', 'bell', 'boom'], ideal: 3 },
  { id: 'l6', target: Array.from({ length: 4 }, () => ['boom', 'clap', 'boom', 'clap', 'boom', 'clap', 'shake', 'bell']).flat(), ideal: 4 },
  { id: 'l7', target: Array.from({ length: 2 }, () => ['boom', 'clap', 'boom', 'clap', 'boom', 'clap', 'shake', 'boom', 'clap', 'boom', 'clap', 'boom', 'clap', 'bell']).flat(), ideal: 5 },
  { id: 'l8', target: ['boom', 'clap', 'shake', 'bell', 'boom', 'clap', 'shake', 'bell', 'boom', 'boom', 'clap', 'rest', 'boom', 'clap', 'shake', 'bell'], ideal: 8 },
];

export function expand(blocks, refs = []) {
  const out = [];
  for (const block of blocks) {
    if (block.type === 'note') {
      out.push({ sound: block.sound, id: block.id, refs: [...refs, { id: block.id, left: 1, n: 1, pass: 1 }] });
    } else {
      const times = Math.max(0, Number(block.n) || 0);
      for (let i = 0; i < times; i++) {
        out.push(...expand(block.children || [], [...refs, { id: block.id, left: times - i, n: times, pass: i + 1 }]));
      }
    }
  }
  return out;
}

export function expandedCount(blocks) {
  return expand(blocks).length;
}

export function countBlocks(blocks) {
  return blocks.reduce((sum, b) => sum + 1 + (b.children ? countBlocks(b.children) : 0), 0);
}

export function sameSounds(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

export function checkScore(blocks, levelIndex) {
  const played = expand(blocks).map((e) => e.sound);
  const target = LEVELS[levelIndex].target;
  const ok = sameSounds(played, target);
  let mismatch = -1;
  if (!ok) {
    const n = Math.max(played.length, target.length);
    for (let i = 0; i < n; i++) {
      if (played[i] !== target[i]) { mismatch = i; break; }
    }
  }
  return { ok, played, mismatch, steps: played.length, blocks: countBlocks(blocks) };
}
