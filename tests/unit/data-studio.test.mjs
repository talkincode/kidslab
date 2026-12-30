import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VOTES, SONGS, emptyCounts, tallyCounts, screenTallyCounts, voteMatches, tallyMarks, tallyStrokes, totalVotes, meanVotes, leadingSong, chartAnswer, reportAnswer,
} from '../../src/data-studio/model.mjs';

test('twenty votes tally to 8, 6, 4 and 2', () => {
  const counts = tallyCounts();
  assert.equal(VOTES.length, 20);
  assert.deepEqual(SONGS.map((song) => counts[song.id]), [8, 6, 4, 2]);
  assert.equal(totalVotes(counts), 20);
  assert.equal(meanVotes(counts), 5);
  assert.equal(leadingSong(counts), 'rocket');
});

test('a vote only matches the song on the audience card', () => {
  assert.equal(voteMatches(0, 'rocket'), true);
  assert.equal(voteMatches(0, 'bubble'), false);
  assert.equal(voteMatches(4, 'paws'), true);
});

test('tally marks group every five votes into 正', () => {
  assert.equal(tallyMarks(0), '·');
  assert.equal(tallyMarks(2), '一一');
  assert.equal(tallyMarks(5), '正');
  assert.equal(tallyMarks(8), '正一一一');
});

test('chart and report answers stay tied to the data goal', () => {
  assert.deepEqual([0, 1, 2].map(chartAnswer), ['bar', 'line', 'pie']);
  assert.deepEqual([0, 1, 2].map(reportAnswer), ['rocket', '20', '5']);
});

test('zheng tally strokes follow 横竖横竖横 for 0 through 20', () => {
  const order = ['top', 'middle', 'midbar', 'left', 'bottom'];
  for (let value = 0; value <= 20; value++) {
    const expected = Array.from({ length: value }, (_, i) => order[i % 5]);
    assert.deepEqual(tallyStrokes(value), expected, 'votes ' + value);
  }
  assert.deepEqual(tallyStrokes(8), ['top', 'middle', 'midbar', 'left', 'bottom', 'top', 'middle', 'midbar']);
  assert.deepEqual(tallyStrokes(4), ['top', 'middle', 'midbar', 'left']);
  assert.deepEqual(tallyStrokes(6), ['top', 'middle', 'midbar', 'left', 'bottom', 'top']);
});

test('big screen tally follows recorded votes and shows final counts in later shows', () => {
  const counts = emptyCounts();
  const readScreen = (missionIndex = 0, finished = false) =>
    screenTallyCounts({ missionIndex, completed: finished, counts });
  assert.deepEqual(SONGS.map(({ id }) => tallyStrokes(readScreen()[id])), [[], [], [], []]);
  VOTES.forEach((id, index) => {
    counts[id] += 1;
    const screen = readScreen(0, index === VOTES.length - 1);
    assert.deepEqual(screen, counts, 'after vote ' + (index + 1));
    assert.deepEqual(screen, tallyCounts(VOTES.slice(0, index + 1)));
    for (const song of SONGS) {
      assert.deepEqual(tallyStrokes(screen[song.id]), tallyStrokes(counts[song.id]));
    }
  });
  for (const missionIndex of [1, 2]) {
    assert.deepEqual(
      screenTallyCounts({ missionIndex, completed: true, counts: emptyCounts() }),
      tallyCounts(),
    );
  }
});
