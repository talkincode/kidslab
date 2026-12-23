import assert from 'node:assert/strict';
import test from 'node:test';

import {
  FAULT_PRESETS,
  STRATA,
  STRATUM_IDS,
  appendLog,
  autoSortTimeline,
  buildSnapshotEntry,
  clearLogs,
  cloneState,
  createInitialState,
  digNextLayer,
  digToLayer,
  getActiveStratum,
  getCurrentDepthMeters,
  getFaultNetOffset,
  isFaultAligned,
  moveTimelineItem,
  resetPit,
  resetTimelineOrder,
  selectStratum,
  setFaultCorrection,
  setFaultPreset,
  setMode,
  verifyTimeline,
} from '../../src/strata-dig/model.mjs';

test('strata definitions follow strictly increasing depth from topsoil to Cambrian limestone', () => {
  assert.equal(STRATA.length, 5);
  assert.deepEqual(STRATUM_IDS, ['topsoil', 'clay', 'loess', 'sandstone', 'limestone']);
  for (let i = 1; i < STRATA.length; i += 1) {
    assert.equal(STRATA[i].depthStart, STRATA[i - 1].depthEnd);
    assert.ok(STRATA[i].depthEnd > STRATA[i].depthStart);
  }
  assert.equal(STRATA[0].isFossil, false);
  assert.equal(STRATA[4].isFossil, true);
});

test('progressive digging uncovers layers one by one and clamps at 5', () => {
  let state = createInitialState();
  assert.equal(getCurrentDepthMeters(state), 0);
  assert.equal(getActiveStratum(state), null);

  state = digNextLayer(state);
  assert.equal(state.dugDepth, 1);
  assert.equal(getCurrentDepthMeters(state), 2);
  assert.equal(getActiveStratum(state).id, 'topsoil');

  state = digToLayer(state, 5);
  assert.equal(state.dugDepth, 5);
  assert.equal(getCurrentDepthMeters(state), 70);
  assert.equal(getActiveStratum(state).id, 'limestone');

  // Clamped at 5
  const extra = digNextLayer(state);
  assert.equal(extra.dugDepth, 5);

  const reset = resetPit(extra);
  assert.equal(reset.dugDepth, 0);
  assert.equal(reset.selectedStratumId, null);
});

test('selecting a buried stratum digs down to expose it and focuses its archive', () => {
  const initial = createInitialState();
  const selected = selectStratum(initial, 'sandstone');
  assert.equal(selected.dugDepth, 4);
  assert.equal(selected.selectedStratumId, 'sandstone');
  assert.equal(getCurrentDepthMeters(selected), 40);
  assert.equal(initial.dugDepth, 0); // original state untouched
});

test('timeline ordering moves items and verifies superposition order', () => {
  let state = createInitialState();
  state = verifyTimeline(state);
  assert.equal(state.timelineChecked, true);
  assert.equal(state.timelineCorrect, false);

  const moved = moveTimelineItem(state, state.timelineOrder[1], -1);
  assert.equal(moved.timelineOrder[0], state.timelineOrder[1]);
  assert.equal(moved.timelineChecked, false);

  const sorted = autoSortTimeline(moved);
  assert.deepEqual(sorted.timelineOrder, STRATUM_IDS);
  assert.equal(sorted.timelineCorrect, true);
  assert.equal(sorted.timelineCorrectCount, 5);

  const reset = resetTimelineOrder(sorted);
  assert.equal(reset.timelineChecked, false);
  assert.equal(reset.timelineCorrect, false);
});

test('fault presets and slip correction detect alignment within tolerance', () => {
  let state = setMode(createInitialState(), 'fault');
  assert.equal(state.faultPreset, 'normal');
  assert.equal(getFaultNetOffset(state), FAULT_PRESETS.normal.initialOffset);
  assert.equal(isFaultAligned(state), false);

  // Align normal fault (-1.4 + 1.4 = 0)
  state = setFaultCorrection(state, 1.4);
  assert.equal(getFaultNetOffset(state), 0);
  assert.equal(isFaultAligned(state), true);
  assert.equal(state.faultAligned, true);

  // Switch to reverse fault (+1.2) -> resets correction to 0
  state = setFaultPreset(state, 'reverse');
  assert.equal(state.faultCorrection, 0);
  assert.equal(getFaultNetOffset(state), 1.2);
  assert.equal(isFaultAligned(state), false);

  state = setFaultCorrection(state, -1.2);
  assert.equal(isFaultAligned(state), true);
});

test('logbook snapshots and cloneState preserve immutability', () => {
  let state = digToLayer(createInitialState(), 3);
  const snap = buildSnapshotEntry(state);
  state = appendLog(state, snap);
  assert.equal(state.logs.length, 1);

  const copy = cloneState(state);
  copy.logs.push({ fake: true });
  assert.equal(state.logs.length, 1);

  const cleared = clearLogs(state);
  assert.equal(cleared.logs.length, 0);
});
