// 惊喜鬼屋：事件发生时，绑定在它上面的动作才会执行；一个动作可以发出下一个事件，形成事件链。
export const LEVELS = [
  {
    id: 'rehearsal',
    triggers: ['door', 'tile', 'portrait'],
    actions: ['cobweb', 'confetti', 'bats', 'skeleton'],
    expected: { door: 'bats', tile: 'skeleton', portrait: 'confetti' },
    events: ['door', 'tile', 'portrait'],
  },
  {
    id: 'shuffle',
    triggers: ['window', 'closet', 'clock'],
    actions: ['bats', 'pumpkin', 'owl', 'ghost'],
    expected: { window: 'owl', closet: 'ghost', clock: 'pumpkin' },
    events: ['closet', 'clock', 'window'],
  },
  {
    id: 'chain',
    triggers: ['door', 'batsDone', 'bellRang', 'ghostBumped'],
    actions: ['pumpkin', 'ghost', 'bats', 'bell'],
    expected: { door: 'bats', batsDone: 'bell', bellRang: 'ghost', ghostBumped: 'pumpkin' },
    events: ['door'],
    emits: { bats: 'batsDone', bell: 'bellRang', ghost: 'ghostBumped' },
  },
];

export function connect(connections, trigger, action) {
  return { ...connections, [trigger]: action };
}

export function missingTriggers(level, connections) {
  return level.triggers.filter((trigger) => !connections[trigger]);
}

export function wrongTriggers(level, connections) {
  return level.triggers.filter((trigger) => connections[trigger] && connections[trigger] !== level.expected[trigger]);
}

export function checkWiring(level, connections) {
  const missing = missingTriggers(level, connections);
  if (missing.length) return { ok: false, reason: 'incomplete', missing };
  const wrong = wrongTriggers(level, connections);
  if (wrong.length) return { ok: false, reason: 'wrong', wrong };
  return { ok: true, reason: 'ok' };
}

export function runShow(level, connections) {
  const checked = checkWiring(level, connections);
  if (!checked.ok) return { ...checked, fired: [] };
  const fired = [];
  const queue = [...level.events];
  const seen = new Set();
  while (queue.length) {
    const event = queue.shift();
    if (seen.has(event)) break;
    seen.add(event);
    const action = connections[event];
    fired.push({ event, action });
    const next = level.emits?.[action];
    if (next) queue.push(next);
  }
  return { ok: true, reason: 'ok', fired };
}

export function poolPairsByIndex(level) {
  return level.triggers.every((trigger, i) => level.actions[i] === level.expected[trigger]);
}
