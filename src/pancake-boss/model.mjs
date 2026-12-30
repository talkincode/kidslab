export const MISSIONS = [
  { pancakes: ['A', 'B'], rounds: 2 },
  { pancakes: ['A', 'B', 'C'], rounds: 3 },
  { pancakes: ['A', 'B', 'C'], rounds: 3 },
];

export const START_CLOCK = '7:52';
export const FINISH_CLOCK = '8:01';
export const SOY_MINUTES = 6;
export const SIDE_MINUTES = 3;

export function tokensForMission(index) {
  return MISSIONS[index].pancakes.flatMap((pancake) => [`${pancake}1`, `${pancake}2`]);
}

export function tokenParts(token) {
  return { pancake: token[0], side: token[1] };
}

export function scheduleMinutes(missionIndex) {
  return MISSIONS[missionIndex].rounds * SIDE_MINUTES;
}

export function validateSchedule(schedule, missionIndex) {
  const expected = tokensForMission(missionIndex);
  const filled = schedule.filter(Boolean);
  if (!filled.length) return { key: 'empty', tone: 'bad' };
  if (filled.length < expected.length) return { key: 'incomplete', args: [expected.length - filled.length], tone: 'bad' };
  for (let round = 0; round < MISSIONS[missionIndex].rounds; round += 1) {
    const pair = schedule.slice(round * 2, round * 2 + 2);
    if (!pair[0] || !pair[1]) return { key: 'incomplete', args: [expected.length - filled.length], tone: 'bad' };
    if (pair[0][0] === pair[1][0]) return { key: 'sameRound', args: [pair[0][0]], tone: 'bad', round };
  }
  const unique = new Set(filled);
  if (unique.size !== expected.length || expected.some((token) => !unique.has(token))) {
    return { key: 'incomplete', args: [expected.length - unique.size], tone: 'bad' };
  }
  return { ok: true };
}

export function minimumMinutes(pancakeCount) {
  return Math.ceil((pancakeCount * 2 * SIDE_MINUTES) / 2);
}

export function addMinutes(clock, minutes) {
  const [hour, minute] = clock.split(':').map(Number);
  const total = hour * 60 + minute + minutes;
  const nextHour = Math.floor(total / 60) % 24;
  const nextMinute = total % 60;
  return `${nextHour}:${String(nextMinute).padStart(2, '0')}`;
}

export function parallelMinutes(pancakeMinutes, soyMinutes = SOY_MINUTES) {
  return Math.max(pancakeMinutes, soyMinutes);
}

export function finishClock(start = START_CLOCK, minutes = 9) {
  return addMinutes(start, minutes);
}
