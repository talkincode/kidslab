export const SONGS = [
  { id: 'rocket', target: 8 },
  { id: 'bubble', target: 6 },
  { id: 'moon', target: 4 },
  { id: 'paws', target: 2 },
];

export const VOTES = [
  'rocket', 'bubble', 'moon', 'rocket', 'paws',
  'bubble', 'rocket', 'moon', 'bubble', 'rocket',
  'rocket', 'paws', 'bubble', 'moon', 'rocket',
  'bubble', 'rocket', 'moon', 'bubble', 'rocket',
];

export const CHART_QUESTIONS = [
  { text: 'compareQuestion', answer: 'bar', preview: 'bar' },
  { text: 'trendQuestion', answer: 'line', preview: 'line' },
  { text: 'shareQuestion', answer: 'pie', preview: 'pie' },
];

export const REPORT_QUESTIONS = [
  { text: 'reportHighest', answer: 'rocket', options: ['bubble', 'rocket', 'moon', 'paws'] },
  { text: 'reportTotal', answer: '20', options: ['18', '20', '22', '24'] },
  { text: 'reportMean', answer: '5', options: ['4', '5', '6', '8'] },
];

export const TREND = [2, 5, 7, 11, 15, 20];

export function emptyCounts() {
  return Object.fromEntries(SONGS.map(({ id }) => [id, 0]));
}

export function tallyCounts(votes = VOTES) {
  const counts = emptyCounts();
  votes.forEach((id) => { counts[id] += 1; });
  return counts;
}

export function voteMatches(voteIndex, songId) {
  return VOTES[voteIndex] === songId;
}

export function tallyMarks(value) {
  const full = Math.floor(value / 5);
  const rest = value % 5;
  return `${'正'.repeat(full)}${'一'.repeat(rest)}` || '·';
}

export function totalVotes(counts) {
  return SONGS.reduce((sum, song) => sum + (counts[song.id] || 0), 0);
}

export function meanVotes(counts) {
  return totalVotes(counts) / SONGS.length;
}

export function leadingSong(counts) {
  return SONGS.reduce((best, song) => ((counts[song.id] || 0) > (counts[best.id] || 0) ? song : best), SONGS[0]).id;
}

export function chartAnswer(questionIndex) {
  return CHART_QUESTIONS[questionIndex]?.answer || null;
}

export function reportAnswer(questionIndex) {
  return REPORT_QUESTIONS[questionIndex]?.answer || null;
}

// 正字笔画顺序：横、竖、横、竖、横
export const ZHENG_STROKES = ['top', 'middle', 'midbar', 'left', 'bottom'];

export function tallyStrokes(value) {
  const n = Math.max(0, Math.floor(Number(value) || 0));
  return Array.from({ length: n }, (_, i) => ZHENG_STROKES[i % 5]);
}

// 第一场记票时使用当前已记票数；记完或进入后两场时显示最终计票。
export function screenTallyCounts({ missionIndex, completed, counts }) {
  if (missionIndex !== 0 || completed) {
    return Object.fromEntries(SONGS.map(({ id, target }) => [id, target]));
  }
  return Object.fromEntries(SONGS.map(({ id }) => [id, counts[id] || 0]));
}
