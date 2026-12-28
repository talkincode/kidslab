import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  V_REF,
  SOUND_SPEED_MS,
  SENSORS,
  SENSOR_IDS,
  createInitialState,
  computeSensorElectrical,
  quantizeAdc,
  evaluateThreshold,
  evaluateSignalChain,
  generateWaveformSamples,
} from '../../src/sensor-lab/model.mjs';

describe('sensor-lab physics, electrical & ADC model', () => {
  it('exposes all 5 classic IoT sensors with valid ranges', () => {
    assert.deepEqual(SENSOR_IDS, ['ldr', 'ntc', 'ultrasonic', 'voc', 'mems']);
    for (const id of SENSOR_IDS) {
      const s = SENSORS[id];
      assert.ok(s.max > s.min, `${id} range valid`);
      assert.ok(s.defaultValue >= s.min && s.defaultValue <= s.max, `${id} default in range`);
    }
  });

  it('LDR photoresistor resistance drops and voltage rises with higher illuminance', () => {
    const dark = computeSensorElectrical('ldr', 10);
    const bright = computeSensorElectrical('ldr', 900);
    assert.ok(bright.resistanceOhm < dark.resistanceOhm);
    assert.ok(bright.voltage > dark.voltage);
    assert.ok(dark.voltage >= 0 && bright.voltage <= V_REF);
  });

  it('NTC thermistor follows negative temperature coefficient (higher temp -> lower resistance)', () => {
    const cold = computeSensorElectrical('ntc', 5);
    const room = computeSensorElectrical('ntc', 25);
    const hot = computeSensorElectrical('ntc', 75);
    assert.ok(Math.abs(room.resistanceOhm - 10000) < 10, 'R at 25°C ~ 10 kΩ');
    assert.ok(hot.resistanceOhm < room.resistanceOhm && room.resistanceOhm < cold.resistanceOhm);
    assert.ok(hot.voltage > cold.voltage);
  });

  it('Ultrasonic HC-SR04 computes accurate round-trip time-of-flight d = v * t / 2', () => {
    const d100 = computeSensorElectrical('ultrasonic', 100); // 1.0 m -> 2m / 343 m/s = 5830.9 µs
    const expectedUs = (2 * 1.0 / SOUND_SPEED_MS) * 1e6;
    assert.ok(Math.abs(d100.echoTimeUs - expectedUs) < 0.5);
    const d20 = computeSensorElectrical('ultrasonic', 20);
    assert.ok(d20.echoTimeUs < d100.echoTimeUs);
  });

  it('VOC MOX gas sensor resistance drops as ppm rises, and MEMS accelerometer outputs sin(theta) g', () => {
    const clean = computeSensorElectrical('voc', 10);
    const polluted = computeSensorElectrical('voc', 400);
    assert.ok(polluted.resistanceOhm < clean.resistanceOhm);
    assert.ok(polluted.voltage > clean.voltage);

    const flat = computeSensorElectrical('mems', 0);
    const tilted = computeSensorElectrical('mems', 30);
    assert.ok(Math.abs(flat.accelG) < 1e-6);
    assert.ok(Math.abs(tilted.accelG - 0.5) < 1e-4);
    assert.ok(Math.abs(flat.voltage - V_REF / 2) < 1e-3);
    assert.ok(tilted.voltage > flat.voltage);
  });

  it('ADC quantizes 4-bit, 8-bit, and 12-bit with exact levels, LSB, and binary width', () => {
    const q4 = quantizeAdc(1.65, 4);
    const q8 = quantizeAdc(1.65, 8);
    const q12 = quantizeAdc(1.65, 12);

    assert.equal(q4.levels, 16);
    assert.equal(q4.maxCode, 15);
    assert.equal(q4.binary.length, 4);
    assert.ok(Math.abs(q4.lsbVolts - V_REF / 15) < 1e-6);

    assert.equal(q8.levels, 256);
    assert.equal(q8.binary.length, 8);
    assert.equal(q12.levels, 4096);
    assert.equal(q12.binary.length, 12);
    assert.ok(Math.abs(q12.quantizationError) < Math.abs(q4.lsbVolts));
  });

  it('evaluates below, above, and absAbove smart thresholds and signal chain waveform samples', () => {
    assert.equal(evaluateThreshold('ldr', 120, 200).triggered, true);
    assert.equal(evaluateThreshold('ldr', 500, 200).triggered, false);
    assert.equal(evaluateThreshold('voc', 320, 220).triggered, true);
    assert.equal(evaluateThreshold('mems', -40, 30).triggered, true);
    assert.equal(evaluateThreshold('mems', 10, 30).triggered, false);

    const st = createInitialState();
    const chainNoisy = evaluateSignalChain({ ...st, filterEnabled: false }, 0.2);
    const chainFiltered = evaluateSignalChain({ ...st, filterEnabled: true }, 0.2);
    assert.ok(Math.abs(chainFiltered.conditionedVoltage - chainFiltered.electrical.voltage) <
      Math.abs(chainNoisy.conditionedVoltage - chainNoisy.electrical.voltage));

    const wf = generateWaveformSamples(1.65, 4, true, 0, 32);
    assert.equal(wf.analog.length, 32);
    assert.equal(wf.quantized.length, 32);
  });
});
