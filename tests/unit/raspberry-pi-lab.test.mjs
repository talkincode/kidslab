import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  PARTS,
  PART_ORDER,
  GPIO_PINS,
  BOOT_STAGES,
  TASKS,
  COMPARE_SCENARIOS,
  DEMO_STEPS,
  RAM_TOTAL_MB,
  createInitialState,
  computeSystemMetrics,
  getBootProgress,
  getScenarioComparison,
} from '../../src/raspberry-pi-lab/model.mjs';

describe('raspberry-pi-lab domain model', () => {
  it('defines 7 interactive parts with bilingual labels and specs', () => {
    assert.equal(PART_ORDER.length, 7);
    for (const id of PART_ORDER) {
      const p = PARTS[id];
      assert.ok(p, 'missing part ' + id);
      assert.ok(p.name.zh && p.name.en);
      assert.ok(p.what.zh && p.what.en);
      assert.ok(p.doing.zh && p.doing.en);
      assert.ok(p.spec.zh && p.spec.en);
    }
  });

  it('defines authentic 40-pin Raspberry Pi GPIO header', () => {
    assert.equal(GPIO_PINS.length, 40);
    assert.equal(GPIO_PINS[0].pin, 1);
    assert.equal(GPIO_PINS[39].pin, 40);
    const groups = new Set(GPIO_PINS.map((p) => p.group));
    for (const g of ['power', 'i2c', 'spi', 'uart', 'gpio']) {
      assert.ok(groups.has(g), 'missing GPIO group ' + g);
    }
  });

  it('computes 4-stage Linux boot sequence and progress', () => {
    assert.equal(BOOT_STAGES.length, 5); // 0..4
    assert.equal(getBootProgress(0), 0);
    assert.equal(getBootProgress(2), 50);
    assert.equal(getBootProgress(4), 100);

    const offMetrics = computeSystemMetrics({ ...createInitialState(), bootStage: 0 });
    assert.equal(offMetrics.isBooted, false);
    assert.equal(offMetrics.avgCpu, 0);
    assert.equal(offMetrics.ramUsedMb, 0);
    assert.deepEqual(offMetrics.activeBuses, []);

    const sdMetrics = computeSystemMetrics({ ...createInitialState(), bootStage: 2 });
    assert.ok(sdMetrics.activeBuses.includes('sd-soc'));
    assert.ok(sdMetrics.activeBuses.includes('cpu-ram'));
  });

  it('scales quad-core CPU, RAM, GPU, power, and active buses with Linux tasks', () => {
    const base = createInitialState();
    const idleDesktop = computeSystemMetrics({
      ...base,
      bootStage: 4,
      tasks: { desktop: true, pythonGpio: false, cameraAi: false, webServer: false },
    });
    const heavyAll = computeSystemMetrics({
      ...base,
      bootStage: 4,
      tasks: { desktop: true, pythonGpio: true, cameraAi: true, webServer: true },
    });

    assert.equal(heavyAll.isBooted, true);
    assert.ok(heavyAll.avgCpu > idleDesktop.avgCpu);
    assert.ok(heavyAll.ramUsedMb > idleDesktop.ramUsedMb);
    assert.ok(heavyAll.ramUsedMb <= RAM_TOTAL_MB);
    assert.ok(heavyAll.gpuLoad > idleDesktop.gpuLoad);
    assert.ok(heavyAll.powerWatts > idleDesktop.powerWatts);
    assert.ok(heavyAll.activeBuses.includes('soc-gpio'));
    assert.ok(heavyAll.activeBuses.includes('cam-soc'));
    assert.ok(heavyAll.activeBuses.includes('soc-net'));
    assert.equal(heavyAll.cameraActive, true);
    assert.equal(heavyAll.gpioActive, true);
    assert.equal(heavyAll.webActive, true);
  });

  it('provides SBC vs MCU comparison scenarios with valid winners', () => {
    const keys = Object.keys(COMPARE_SCENARIOS);
    assert.equal(keys.length, 4);
    assert.equal(getScenarioComparison('batterySensor').winner, 'mcu');
    assert.equal(getScenarioComparison('cameraVision').winner, 'sbc');
    assert.equal(getScenarioComparison('desktopAndWeb').winner, 'sbc');
    assert.equal(getScenarioComparison('realtimeMotor').winner, 'mcu');
    for (const sc of Object.values(COMPARE_SCENARIOS)) {
      for (const side of [sc.rpi, sc.esp32]) {
        for (const key of ['cpu', 'ram', 'os', 'power', 'fit']) {
          assert.ok(side[key].zh && side[key].en, 'missing bilingual ' + sc.id + '.' + key);
        }
      }
    }
  });

  it('provides a complete 5-step bilingual guided demo', () => {
    assert.equal(DEMO_STEPS.length, 5);
    let s = createInitialState();
    for (const step of DEMO_STEPS) {
      assert.ok(step.title.zh && step.title.en);
      assert.ok(step.what.zh && step.what.en);
      assert.ok(step.how.zh && step.how.en);
      s = step.apply({ ...s, tab: step.tab, cam: step.cam });
      const m = computeSystemMetrics(s);
      assert.ok(m.coreLoads.length === 4);
    }
  });
});
