import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ROOM_PRESETS,
  ALGORITHMS,
  buildRoomGrid,
  bfsPath,
  castLidarRays,
  createSimulation,
  stepSimulation,
  advanceSteps,
  computeMetrics,
  createBenchmarkEntry,
  serializeLogs,
  deserializeLogs,
  normalizeConfig,
} from '../../src/vacuum-lab/model.mjs';

test('all three room presets build valid connected floor grids with free dock', () => {
  for (const roomId of Object.keys(ROOM_PRESETS)) {
    const room = buildRoomGrid(roomId);
    assert.ok(room.totalFreeCells >= 70, `${roomId} should have ample free floor cells`);
    const dockIdx = room.dock.y * room.cols + room.dock.x;
    assert.equal(room.cells[dockIdx], 0, `${roomId} dock must be passable`);

    // Verify every free cell is reachable from the charging dock
    for (let y = 0; y < room.rows; y++) {
      for (let x = 0; x < room.cols; x++) {
        if (room.cells[y * room.cols + x] === 0) {
          const path = bfsPath(room, room.dock.x, room.dock.y, (cx, cy) => cx === x && cy === y);
          assert.ok(path !== null, `${roomId} cell (${x},${y}) must be reachable from dock`);
        }
      }
    }
  }
});

test('seeded simulation is deterministic and LIDAR raycasts detect walls and furniture', () => {
  const simA = createSimulation({ roomId: 'living', algorithm: 'random', seed: 4242 });
  const simB = createSimulation({ roomId: 'living', algorithm: 'random', seed: 4242 });
  advanceSteps(simA, 60);
  advanceSteps(simB, 60);
  assert.deepEqual(computeMetrics(simA), computeMetrics(simB));

  const rays = castLidarRays(simA.room, 2, 2, 0, 24, 6.5);
  assert.equal(rays.length, 24);
  assert.ok(rays.some((r) => r.hitType === 'wall'));
  assert.ok(rays.some((r) => r.hitType === 'furniture'));
  assert.ok(rays.every((r) => r.distance > 0 && r.distance <= 6.5));
});

test('all four algorithms step cleanly and update coverage, steps, revisit rate and battery', () => {
  for (const algo of ALGORITHMS) {
    const sim = createSimulation({ roomId: 'living', algorithm: algo.id });
    const before = computeMetrics(sim);
    assert.equal(before.steps, 0);
    assert.equal(before.battery, 100);

    stepSimulation(sim);
    assert.equal(sim.steps, 1);

    advanceSteps(sim, 89);
    const after = computeMetrics(sim);
    assert.equal(after.steps, 90);
    assert.ok(after.coverage > before.coverage);
    assert.ok(after.battery < 100);
    assert.ok(after.revisitRate >= 0 && after.revisitRate <= 100);
  }
});

test('zigzag has much lower revisit rate than random in open living room', () => {
  const rand = createSimulation({ roomId: 'living', algorithm: 'random' });
  const zig = createSimulation({ roomId: 'living', algorithm: 'zigzag' });
  advanceSteps(rand, 90);
  advanceSteps(zig, 90);
  const mRand = computeMetrics(rand);
  const mZig = computeMetrics(zig);
  assert.ok(mZig.coverage > mRand.coverage, 'zigzag should cover more of open living room');
  assert.ok(mZig.revisitRate < mRand.revisitRate, 'zigzag should have lower revisit rate than random');
});

test('smart LIDAR + BFS crosses duplex doorway, hits 100% coverage, and returns to dock', () => {
  const smart = createSimulation({ roomId: 'duplex', algorithm: 'smart' });
  const rand = createSimulation({ roomId: 'duplex', algorithm: 'random' });
  const zig = createSimulation({ roomId: 'duplex', algorithm: 'zigzag' });

  advanceSteps(smart, 220);
  advanceSteps(rand, 220);
  advanceSteps(zig, 220);

  const mSmart = computeMetrics(smart);
  const mRand = computeMetrics(rand);
  const mZig = computeMetrics(zig);

  assert.equal(mSmart.coverage, 100);
  assert.equal(mSmart.status, 'docked');
  assert.equal(smart.x, smart.room.dock.x);
  assert.equal(smart.y, smart.room.dock.y);
  assert.ok(mSmart.battery > 40);
  assert.ok(mSmart.coverage > mRand.coverage + 30);
  assert.ok(mSmart.coverage > mZig.coverage + 30);
});

test('benchmark logs serialize/deserialize safely and normalizeConfig validates inputs', () => {
  const sim = createSimulation({ roomId: 'dining', algorithm: 'smart' });
  advanceSteps(sim, 30);
  const entry = createBenchmarkEntry(sim);
  const raw = serializeLogs([entry]);
  const parsed = deserializeLogs(raw);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].roomId, 'dining');
  assert.equal(parsed[0].algorithm, 'smart');
  assert.equal(parsed[0].steps, 30);

  assert.deepEqual(deserializeLogs('bad json'), []);
  const cfg = normalizeConfig({ roomId: 'unknown', algorithm: 'nope', speed: 99, lidarOn: false });
  assert.equal(cfg.roomId, 'living');
  assert.equal(cfg.algorithm, 'zigzag');
  assert.equal(cfg.speed, 2);
  assert.equal(cfg.lidarOn, false);
  assert.equal(cfg.heatmapOn, true);
});
