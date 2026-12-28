import assert from 'node:assert/strict';
import test from 'node:test';

import {
  COMPONENTS,
  DEMO_STEPS,
  GPIO_PINS,
  PIN_GROUPS,
  SPECS,
  clamp,
  computeTelemetry,
  createEsp32State,
  formatBatteryLife,
  getMatchingPins,
  sampleWaveform,
  stepIoTCycle,
} from '../../src/esp32-lab/model.mjs';

test('ESP32 specs match official Espressif datasheet targets', () => {
  assert.equal(SPECS.cpuMaxMHz, 240);
  assert.equal(SPECS.cores, 2);
  assert.equal(SPECS.sramKB, 520);
  assert.equal(SPECS.flashMB, 4);
  assert.equal(SPECS.logicVoltage, 3.3);
  assert.equal(SPECS.adcMax, 4095);
  assert.equal(SPECS.deepSleepMa, 0.01);
});

test('30-pin GPIO layout has 15 left + 15 right pins and valid group filters', () => {
  assert.equal(GPIO_PINS.length, 30);
  assert.equal(GPIO_PINS.filter((p) => p.side === 'left').length, 15);
  assert.equal(GPIO_PINS.filter((p) => p.side === 'right').length, 15);
  assert.equal(getMatchingPins('all').length, 30);
  for (const g of PIN_GROUPS.filter((x) => x !== 'all')) {
    const matched = getMatchingPins(g);
    assert.ok(matched.length > 0, `pin group ${g} should match at least 1 pin`);
  }
});

test('all 10 interactive components provide complete bilingual descriptions', () => {
  const keys = Object.keys(COMPONENTS);
  assert.equal(keys.length, 10);
  for (const key of keys) {
    const c = COMPONENTS[key];
    assert.ok(c.name.zh && c.name.en);
    assert.ok(c.what.zh && c.what.en);
    assert.ok(c.doing.zh && c.doing.en);
    assert.ok(c.spec.zh && c.spec.en);
  }
});

test('5-step guided demo covers both what and how bilingual labels', () => {
  assert.equal(DEMO_STEPS.length, 5);
  for (const step of DEMO_STEPS) {
    assert.ok(step.badge.zh && step.badge.en);
    assert.ok(step.title.zh && step.title.en);
    assert.ok(step.what.zh && step.what.en);
    assert.ok(step.how.zh && step.how.en);
    assert.ok(step.camera);
  }
});

test('telemetry computes 12-bit ADC, PWM average voltage, fan threshold, and active current', () => {
  const coolState = createEsp32State({ temp: 24, light: 50, pwmDuty: 50, fanThreshold: 30 });
  const coolTel = computeTelemetry(coolState);
  assert.equal(coolTel.fanActive, false);
  assert.equal(coolTel.pwmAvgVoltage, 1.65);
  assert.ok(coolTel.adcRaw > 0 && coolTel.adcRaw <= 4095);
  assert.ok(coolTel.currentMa >= SPECS.activeWifiMa);
  assert.equal(coolTel.core0Active, true);
  assert.equal(coolTel.core1Active, true);

  const hotState = createEsp32State({ temp: 35, light: 80, pwmDuty: 100, fanThreshold: 30 });
  const hotTel = computeTelemetry(hotState);
  assert.equal(hotTel.fanActive, true);
  assert.ok(hotTel.fanSpeed > 0.45);
  assert.equal(hotTel.pwmAvgVoltage, 3.3);
  assert.ok(hotTel.currentMa > coolTel.currentMa);
});

test('Deep Sleep drops current to 10 uA, stops fan/LED/cores, and blocks packet TX', () => {
  const sleepState = createEsp32State({ temp: 40, pwmDuty: 90, deepSleep: true });
  const tel = computeTelemetry(sleepState);
  assert.equal(tel.sleeping, true);
  assert.equal(tel.currentMa, 0.01);
  assert.equal(tel.adcRaw, 0);
  assert.equal(tel.ledBrightness, 0);
  assert.equal(tel.fanActive, false);
  assert.equal(tel.core0Active, false);
  assert.equal(tel.core1Active, false);
  assert.ok(tel.batteryHours > 50000);

  const stepRes = stepIoTCycle(sleepState, 1234);
  assert.equal(stepRes.transmitted, false);
  assert.equal(stepRes.state.packetsSent, 0);
});

test('stepIoTCycle increments packet count when awake and waveform samples reflect duty & sleep', () => {
  const s0 = createEsp32State({ pwmDuty: 100, deepSleep: false });
  const r1 = stepIoTCycle(s0, 5000);
  assert.equal(r1.transmitted, true);
  assert.equal(r1.state.packetsSent, 1);

  const highWave = sampleWaveform('pwm', s0, 20, 0);
  assert.equal(highWave.length, 20);
  assert.ok(highWave.every((v) => v > 0.8));

  const zeroWave = sampleWaveform('pwm', createEsp32State({ pwmDuty: 0 }), 20, 0);
  assert.ok(zeroWave.every((v) => v < 0.2));

  const sleepWave = sampleWaveform('adc', createEsp32State({ deepSleep: true }), 16, 0);
  assert.ok(sleepWave.every((v) => v < 0.05));
});

test('formatBatteryLife formats hours, days, and years in zh and en', () => {
  assert.match(formatBatteryLife(6.25, 'zh'), /小时/);
  assert.match(formatBatteryLife(6.25, 'en'), /hrs/);
  assert.match(formatBatteryLife(120, 'zh'), /天/);
  assert.match(formatBatteryLife(100000, 'zh'), /年/);
  assert.match(formatBatteryLife(100000, 'en'), /yrs/);
  assert.equal(clamp(120, 0, 100), 100);
  assert.equal(clamp(Number.NaN, 10, 45), 10);
});
