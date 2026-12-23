import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_DAY,
  GUESTS,
  clampDay,
  getGuest,
  getStageAtDay,
  getDayForStage,
  analyzeGuestState,
  checkPupaRoomQuiz,
  createInitialState,
  createObservationEntry,
  addObservationLog,
  serializeState,
  deserializeState,
} from '../../src/metamorph-hotel/model.mjs';

test('metamorph-hotel defines 3 guests with accurate biological stage counts and pupa flags', () => {
  assert.equal(GUESTS.length, 3);
  const b = getGuest('butterfly');
  const f = getGuest('frog');
  const g = getGuest('grasshopper');

  assert.equal(b.metamorphosisType, 'complete');
  assert.equal(b.hasPupa, true);
  assert.equal(b.stages.length, 4);
  assert.deepEqual(b.stages.map((s) => s.id), ['egg', 'larva', 'pupa', 'adult']);

  assert.equal(f.metamorphosisType, 'amphibian');
  assert.equal(f.hasPupa, false);
  assert.equal(f.stages.length, 4);
  assert.deepEqual(f.stages.map((s) => s.id), ['egg', 'tadpole', 'froglet', 'adult']);

  assert.equal(g.metamorphosisType, 'incomplete');
  assert.equal(g.hasPupa, false);
  assert.equal(g.stages.length, 3);
  assert.deepEqual(g.stages.map((s) => s.id), ['egg', 'nymph', 'adult']);
});

test('getStageAtDay maps continuous growth days to stages and normalized stageProgress', () => {
  assert.equal(clampDay(-5), 0);
  assert.equal(clampDay(99), MAX_DAY);

  const egg = getStageAtDay('butterfly', 1);
  assert.equal(egg.stage.id, 'egg');
  assert.equal(egg.isPupaStage, false);

  const pupa = getStageAtDay('butterfly', 22);
  assert.equal(pupa.stage.id, 'pupa');
  assert.equal(pupa.isPupaStage, true);
  assert.ok(pupa.stageProgress > 0.4 && pupa.stageProgress < 0.7);

  const hopperNymph = getStageAtDay('grasshopper', 15);
  assert.equal(hopperNymph.stage.id, 'nymph');
  assert.equal(hopperNymph.skippedPupa, true);

  const frogAdult = getStageAtDay('frog', getDayForStage('frog', 3));
  assert.equal(frogAdult.stage.id, 'adult');
});

test('checkPupaRoomQuiz validates complete vs amphibian vs incomplete metamorphosis', () => {
  assert.equal(checkPupaRoomQuiz('butterfly', true).correct, true);
  assert.equal(checkPupaRoomQuiz('butterfly', false).correct, false);
  assert.equal(checkPupaRoomQuiz('grasshopper', false).correct, true);
  assert.equal(checkPupaRoomQuiz('grasshopper', true).correct, false);
  assert.equal(checkPupaRoomQuiz('frog', false).correct, true);
});

test('observation logs and state serialization round-trip cleanly', () => {
  const st = createInitialState();
  st.guestId = 'frog';
  st.day = 21;
  st.xray = false;
  st.view = 'closeup';
  const entry = createObservationEntry(st);
  assert.equal(entry.guestId, 'frog');
  assert.equal(entry.stageId, 'froglet');
  assert.equal(entry.hasPupa, false);

  st.logs = addObservationLog(st.logs, entry);
  st.logs = addObservationLog(st.logs, entry); // dedupe same id
  assert.equal(st.logs.length, 1);

  const restored = deserializeState(serializeState(st));
  assert.equal(restored.guestId, 'frog');
  assert.equal(restored.day, 21);
  assert.equal(restored.xray, false);
  assert.equal(restored.view, 'closeup');
  assert.equal(restored.logs.length, 1);
  assert.equal(analyzeGuestState(restored).stage.id, 'froglet');
});
