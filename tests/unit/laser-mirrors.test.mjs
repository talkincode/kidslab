import assert from 'node:assert/strict';
import test from 'node:test';
import {
  GRID_W,
  GRID_H,
  ROOMS,
  SANDBOX_PRESET,
  LASER_WAVELENGTHS,
  cellKey,
  normalizeAngleDeg,
  mirrorSymbolToAngle,
  angleToMirrorSymbol,
  gridToWorld,
  worldToGrid,
  reflectDirection,
  colorsMatch,
  isCellOccupiedByFixed,
  traceRoomBeams,
  traceSandboxRays,
} from '../../src/laser-mirrors/model.mjs';

test('reflectDirection satisfies law of reflection (incidentDeg === reflectedDeg) across arbitrary angles', () => {
  // Right-going ray on 135° (/) mirror reflects Up (0, -1) at 45°
  const rSlash = reflectDirection(1, 0, 135);
  assert.equal(rSlash.grazing, false);
  assert.ok(Math.abs(rSlash.rx) < 1e-6);
  assert.ok(Math.abs(rSlash.ry - -1) < 1e-6);
  assert.equal(rSlash.incidentDeg, 45);
  assert.equal(rSlash.reflectedDeg, 45);

  // Right-going ray on 45° (\) mirror reflects Down (0, 1) at 45°
  const rBack = reflectDirection(1, 0, 45);
  assert.ok(Math.abs(rBack.rx) < 1e-6);
  assert.ok(Math.abs(rBack.ry - 1) < 1e-6);
  assert.equal(rBack.incidentDeg, 45);
  assert.equal(rBack.reflectedDeg, 45);

  // Right-going ray on 120° mirror -> normal at 30° / 210°, incident angle = 30°, reflected angle = 30°
  const r120 = reflectDirection(1, 0, 120);
  assert.equal(r120.incidentDeg, 30);
  assert.equal(r120.reflectedDeg, 30);
  // Check unit length
  assert.ok(Math.abs(Math.hypot(r120.rx, r120.ry) - 1) < 1e-6);

  // Normal incidence on vertical mirror (90°): bounces straight back (-1, 0) with 0° incidence
  const rNormal = reflectDirection(1, 0, 90);
  assert.ok(Math.abs(rNormal.rx - -1) < 1e-6);
  assert.ok(Math.abs(rNormal.ry) < 1e-6);
  assert.equal(rNormal.incidentDeg, 0);
  assert.equal(rNormal.reflectedDeg, 0);

  // Grazing ray parallel to horizontal mirror (0°)
  const rGraze = reflectDirection(1, 0, 0);
  assert.equal(rGraze.grazing, true);
});

test('all 6 puzzle rooms solve cleanly with their canonical solution and fail with empty mirrors', () => {
  assert.equal(ROOMS.length, 6);
  for (const room of ROOMS) {
    const empty = traceRoomBeams(room, []);
    assert.equal(empty.allLit, false, `Room ${room.code} should not be solved with 0 mirrors`);

    assert.ok(room.solution.length <= room.limit, `Room ${room.code} solution exceeds mirror limit`);
    const solved = traceRoomBeams(room, room.solution);
    assert.equal(solved.allLit, true, `Room ${room.code} canonical solution should light all targets`);
    assert.equal(solved.litTargets.length, room.targets.length);
    assert.equal(solved.wrongColorTargets.length, 0);
    assert.ok(solved.bounces.length >= room.solution.length);
    for (const b of solved.bounces) {
      assert.equal(b.incidentDeg, 45);
      assert.equal(b.reflectedDeg, 45);
    }
  }
});

test('color filter mismatch is detected on L-04 when white light reaches a colored target', () => {
  const room4 = ROOMS[3];
  // Place a mirror at (2, 2) isn't allowed (splitter), place / at (3, 2) before red filter -> hits nothing or white crystal check
  // Better: custom mini room where white light hits a red target
  const testRoom = {
    source: { y: 2, color: 'white' },
    targets: [{ x: 4, y: 2, color: 'red' }],
    fixed: [],
  };
  const res = traceRoomBeams(testRoom, []);
  assert.equal(res.allLit, false);
  assert.deepEqual(res.wrongColorTargets, [0]);
  assert.equal(colorsMatch('red', 'red'), true);
  assert.equal(colorsMatch('white', 'red'), false);
  assert.equal(colorsMatch('cyan', 'white'), true);
  assert.equal(isCellOccupiedByFixed(room4, 2, 2), true);
  assert.equal(isCellOccupiedByFixed(room4, 6, 2), false);
});

test('traceSandboxRays supports arbitrary continuous angles, multi-bounce reflections, splitters and filters', () => {
  const res = traceSandboxRays(SANDBOX_PRESET.source, SANDBOX_PRESET.items);
  assert.ok(res.segments.length >= 2);
  assert.ok(res.bounces.length >= 1);
  // First mirror in SANDBOX_PRESET is at (3,3) with angleDeg=120 -> incidentDeg should be 30°
  assert.equal(res.bounces[0].incidentDeg, 30);
  assert.equal(res.bounces[0].reflectedDeg, 30);

  // Test splitter + filter + target in continuous sandbox
  const custom = traceSandboxRays(
    { x: -0.5, y: 2, dx: 1, dy: 0, color: 'white' },
    [
      { id: 'sp', type: 'splitter', x: 2, y: 2, angleDeg: 45 },
      { id: 'fl', type: 'filter', x: 4, y: 2, color: 'red' },
      { id: 't1', type: 'target', x: 6, y: 2, color: 'red' },
      { id: 't2', type: 'target', x: 2, y: 5, color: 'white' },
    ],
  );
  assert.deepEqual(custom.litTargets, [2, 3]);
  assert.equal(custom.bounces.length, 1);
});

test('gridToWorld and worldToGrid round-trip cleanly across the breadboard', () => {
  for (let y = 0; y < GRID_H; y++) {
    for (let x = 0; x < GRID_W; x++) {
      const { wx, wz } = gridToWorld(x, y);
      const back = worldToGrid(wx, wz);
      assert.deepEqual(back, { x, y });
    }
  }
  assert.equal(worldToGrid(999, 999), null);
  assert.equal(normalizeAngleDeg(-45), 135);
  assert.equal(mirrorSymbolToAngle('/'), 135);
  assert.equal(angleToMirrorSymbol(45), '\\');
  assert.equal(cellKey(3, 4), '3,4');
  assert.ok(LASER_WAVELENGTHS.length >= 5);
});
