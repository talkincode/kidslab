// Pure physical, electrical, ADC quantization, and smart threshold simulation model for Sensor Principles Lab

export const V_REF = 3.3;
export const SOUND_SPEED_MS = 343;
export const ADC_BITS_OPTIONS = [4, 8, 12];

export const SENSORS = {
  ldr: {
    id: 'ldr',
    icon: '☀️',
    unit: 'Lux',
    min: 0,
    max: 1000,
    step: 10,
    defaultValue: 260,
    defaultThreshold: 200,
    thresholdCondition: 'below',
    actuator: 'lamp',
    accent: '#f59e0b',
    title: { zh: '光敏电阻 (LDR)', en: 'Photoresistor (LDR)' },
    short: { zh: '光敏电阻', en: 'LDR Light' },
    quantity: { zh: '光照强度', en: 'Illuminance' },
    principle: {
      zh: '硫化镉（CdS）受光子照射后激发更多自由载流子，电阻随光照增强而大幅下降，分压输出电压随之升高。',
      en: 'Photons excite free charge carriers in the CdS track, lowering resistance as light intensifies and raising divider voltage.',
    },
    xrayNote: {
      zh: '透视玻璃罩：金色蛇形硫化镉光敏面正吸收光子并加速载流子流动。',
      en: 'Glass dome lifted: photons hit the serpentine CdS track and boost carrier flow.',
    },
    ruleLabel: {
      zh: '光照低于阈值 → 自动开启智能照明灯',
      en: 'Light below threshold → Auto-turn on Smart Lamp',
    },
  },
  ntc: {
    id: 'ntc',
    icon: '🌡️',
    unit: '°C',
    min: 0,
    max: 80,
    step: 1,
    defaultValue: 28,
    defaultThreshold: 45,
    thresholdCondition: 'above',
    actuator: 'fan',
    accent: '#ef4444',
    title: { zh: 'NTC 热敏电阻', en: 'NTC Thermistor' },
    short: { zh: 'NTC 温度', en: 'NTC Temp' },
    quantity: { zh: '环境温度', en: 'Temperature' },
    principle: {
      zh: '温度升高使半导体陶瓷内热激发载流子呈指数增加，负温度系数（NTC）电阻非线性下降，输出电压升高。',
      en: 'Higher temperature exponentially excites carriers in the oxide ceramic, dropping NTC resistance and raising voltage.',
    },
    xrayNote: {
      zh: '透视环氧封装：内部金属氧化物晶格随温度升高剧烈振动，载流子增多。',
      en: 'Epoxy shell opened: oxide lattice vibrates faster with heat, freeing more carriers.',
    },
    ruleLabel: {
      zh: '温度高于阈值 → 自动启动散热风扇',
      en: 'Temp above threshold → Start Cooling Fan',
    },
  },
  ultrasonic: {
    id: 'ultrasonic',
    icon: '📡',
    unit: 'cm',
    min: 10,
    max: 200,
    step: 2,
    defaultValue: 86,
    defaultThreshold: 45,
    thresholdCondition: 'below',
    actuator: 'buzzer',
    accent: '#06b6d4',
    title: { zh: '超声波测距 (HC-SR04)', en: 'Ultrasonic (HC-SR04)' },
    short: { zh: '超声波测距', en: 'Ultrasonic' },
    quantity: { zh: '障碍物距离', en: 'Obstacle Distance' },
    principle: {
      zh: '发射探头发出 40 kHz 超声波，撞击障碍物后反射回接收探头；按声速 343 m/s 与往返飞行时间计算 d = v × t / 2。',
      en: 'Transmitter emits 40 kHz pulses that bounce off the obstacle; distance is computed via time-of-flight d = v × t / 2.',
    },
    xrayNote: {
      zh: '透视金属滤网：压电陶瓷晶片高频振动发射声波，另一侧晶片感应回波。',
      en: 'Mesh cans opened: piezo crystal vibrates to emit 40 kHz bursts and senses echoes.',
    },
    ruleLabel: {
      zh: '距离小于阈值 → 触发近距蜂鸣警示',
      en: 'Distance below threshold → Trigger Proximity Alarm',
    },
  },
  voc: {
    id: 'voc',
    icon: '🧪',
    unit: 'ppm',
    min: 0,
    max: 500,
    step: 5,
    defaultValue: 110,
    defaultThreshold: 220,
    thresholdCondition: 'above',
    actuator: 'fan',
    accent: '#10b981',
    title: { zh: 'VOC 气体电子鼻 (MOX)', en: 'VOC Gas Sensor (MOX)' },
    short: { zh: 'VOC 气体', en: 'VOC Gas' },
    quantity: { zh: 'VOC 气体浓度', en: 'VOC Concentration' },
    principle: {
      zh: '加热的二氧化锡（SnO₂）敏感层吸附 VOC 分子后与表面氧反应，释放电子回导带，电导率升高、电阻下降。',
      en: 'Heated SnO₂ sensing layer reacts with adsorbed VOC molecules, releasing electrons to increase conductivity.',
    },
    xrayNote: {
      zh: '透视不锈钢防爆网：橙色微型加热丝将 SnO₂ 敏感层加热至 ~300°C 捕获气体分子。',
      en: 'Steel mesh lifted: ~300°C micro-heater energizes the SnO₂ layer to adsorb VOC molecules.',
    },
    ruleLabel: {
      zh: '浓度高于阈值 → 自动启动排风净化扇',
      en: 'VOC above threshold → Start Exhaust Purifier Fan',
    },
  },
  mems: {
    id: 'mems',
    icon: '📐',
    unit: '°',
    min: -60,
    max: 60,
    step: 1,
    defaultValue: 14,
    defaultThreshold: 30,
    thresholdCondition: 'absAbove',
    actuator: 'buzzer',
    accent: '#8b5cf6',
    title: { zh: 'MEMS 倾角 / 加速度 (IMU)', en: 'MEMS Tilt / Accel (IMU)' },
    short: { zh: 'MEMS 倾角', en: 'MEMS Tilt' },
    quantity: { zh: '倾斜角度', en: 'Tilt Angle' },
    principle: {
      zh: '芯片倾斜时，重力分量拉动硅微机械悬浮质量块发生微米级位移，改变梳齿极板间距并输出差分电容信号。',
      en: 'Gravity shifts the spring-suspended silicon proof mass between comb electrodes, creating a differential capacitance change.',
    },
    xrayNote: {
      zh: '透视黑胶封装：微米级硅悬浮质量块正随倾斜角度在梳齿电极间横向位移。',
      en: 'Package lid lifted: silicon proof mass shifts laterally between fixed comb fingers.',
    },
    ruleLabel: {
      zh: '倾角绝对值超过阈值 → 触发防倾倒警示',
      en: '|Tilt| above threshold → Trigger Anti-Tip Beacon',
    },
  },
};

export const SENSOR_IDS = Object.keys(SENSORS);

export const CHAIN_STAGES = {
  stimulus: {
    id: 'stimulus',
    title: { zh: '① 物理世界激励区', en: '① Physical Stimulus' },
    what: {
      zh: '这里是真实世界的物理环境（光、热、距离、气体分子、重力倾角），传感器必须先感受到物理变化。',
      en: 'The physical world (light, heat, distance, gas molecules, gravity tilt) that excites the sensor.',
    },
    how: {
      zh: '拖动右侧“环境物理量”滑块，可以实时改变光源亮度、加热温度、挡板距离、气体浓度或底座倾角。',
      en: 'Drag the physical input slider to vary light, heat, obstacle distance, gas ppm, or platform tilt.',
    },
  },
  sensor: {
    id: 'sensor',
    title: { zh: '② 传感器敏感元件', en: '② Sensing Element' },
    what: {
      zh: '物联网的“感官器官”，负责把连续的物理量转换成电阻、电容或回波时间等电学变化。',
      en: 'The IoT sensory organ converting physical quantities into resistance, capacitance, or echo-time changes.',
    },
    how: {
      zh: '点击顶部“微距透视”按钮拆开传感器外壳，直击内部光电导、热激发、压电声波、SnO₂ 吸附或 MEMS 梳齿位移！',
      en: 'Toggle X-Ray to open the casing and inspect photoconductivity, thermal carriers, piezo waves, SnO₂, or MEMS combs.',
    },
  },
  adc: {
    id: 'adc',
    title: { zh: '③ 信号调理与 ADC 量化台', en: '③ Conditioning & ADC' },
    what: {
      zh: '微控制器只懂 0 和 1！ADC（模数转换器）把 0–3.3 V 连续模拟电压按位宽切片成离散数字编码。',
      en: 'MCUs only understand 0s and 1s! The ADC slices 0–3.3 V analog voltage into discrete binary codes.',
    },
    how: {
      zh: '切换 4-bit（16 级）、8-bit（256 级）、12-bit（4096 级）和滤波开关，观察示波器阶梯波与二进制 LED 变化。',
      en: 'Switch 4-bit, 8-bit, and 12-bit resolution plus smoothing filter to compare stair-step waves and binary LEDs.',
    },
  },
  actuator: {
    id: 'actuator',
    title: { zh: '④ MCU 决策与智能执行器', en: '④ MCU & Smart Actuator' },
    what: {
      zh: '感知-计算-执行的最后一环：MCU 将数字读数与阈值比较，自动驱动照明灯、蜂鸣警示灯或排风散热扇。',
      en: 'The final loop stage: the MCU compares digital readings against a threshold to drive lamps, beacons, or fans.',
    },
    how: {
      zh: '在“阈值联动”标签中调节触发阈值，体验天黑开灯、近距报警、高温/VOC 超标自动排风与防倾倒保护。',
      en: 'Adjust the threshold in the Smart Trigger tab to test auto-lighting, proximity alarms, exhaust fans, and tilt alerts.',
    },
  },
};

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function createInitialState() {
  const values = {};
  const thresholds = {};
  for (const id of SENSOR_IDS) {
    values[id] = SENSORS[id].defaultValue;
    thresholds[id] = SENSORS[id].defaultThreshold;
  }
  return {
    tab: 'sensors', // 'sensors' | 'adc' | 'trigger'
    sensorId: 'ldr',
    values,
    thresholds,
    xray: false,
    adcBits: 12,
    filterEnabled: true,
    cam: 'overview', // 'overview' | 'sensor' | 'adc' | 'actuator'
    selectedStage: 'sensor',
  };
}

/**
 * Compute sensor electrical response from physical quantity
 */
export function computeSensorElectrical(sensorId, rawValue) {
  const spec = SENSORS[sensorId] || SENSORS.ldr;
  const value = clamp(Number(rawValue), spec.min, spec.max);

  if (sensorId === 'ldr') {
    const lux = Math.max(value, 0.5);
    const rLdr = 25000 * Math.pow(10 / lux, 0.75);
    const rFixed = 10000;
    const voltage = V_REF * (rFixed / (rFixed + rLdr));
    return {
      value,
      voltage: clamp(voltage, 0, V_REF),
      resistanceOhm: rLdr,
      metricKey: 'resistance',
      metricDisplay: rLdr >= 1000 ? `${(rLdr / 1000).toFixed(1)} kΩ` : `${Math.round(rLdr)} Ω`,
    };
  }

  if (sensorId === 'ntc') {
    const tempK = value + 273.15;
    const t0K = 298.15;
    const beta = 3950;
    const r0 = 10000;
    const rNtc = r0 * Math.exp(beta * (1 / tempK - 1 / t0K));
    const rFixed = 10000;
    const voltage = V_REF * (rFixed / (rFixed + rNtc));
    return {
      value,
      voltage: clamp(voltage, 0, V_REF),
      resistanceOhm: rNtc,
      metricKey: 'resistance',
      metricDisplay: rNtc >= 1000 ? `${(rNtc / 1000).toFixed(2)} kΩ` : `${Math.round(rNtc)} Ω`,
    };
  }

  if (sensorId === 'ultrasonic') {
    const distM = value / 100;
    const echoTimeUs = (2 * distM / SOUND_SPEED_MS) * 1e6;
    const voltage = V_REF * clamp(value / spec.max, 0, 1);
    return {
      value,
      voltage: clamp(voltage, 0, V_REF),
      echoTimeUs,
      metricKey: 'echoTime',
      metricDisplay: `${Math.round(echoTimeUs)} µs`,
    };
  }

  if (sensorId === 'voc') {
    const rClean = 50000;
    const rLoad = 10000;
    const rS = rClean / (1 + Math.pow(Math.max(value, 0) / 80, 0.85));
    const voltage = V_REF * (rLoad / (rLoad + rS));
    return {
      value,
      voltage: clamp(voltage, 0, V_REF),
      resistanceOhm: rS,
      metricKey: 'resistance',
      metricDisplay: rS >= 1000 ? `${(rS / 1000).toFixed(1)} kΩ` : `${Math.round(rS)} Ω`,
    };
  }

  // mems
  const rad = (value * Math.PI) / 180;
  const accelG = Math.sin(rad);
  const deltaCapFf = accelG * 120; // ±104 fF typical MEMS differential capacitance
  const voltage = V_REF * (0.5 + 0.45 * accelG);
  return {
    value,
    voltage: clamp(voltage, 0, V_REF),
    accelG,
    deltaCapFf,
    metricKey: 'capacitance',
    metricDisplay: `${deltaCapFf >= 0 ? '+' : ''}${deltaCapFf.toFixed(1)} fF (${accelG >= 0 ? '+' : ''}${accelG.toFixed(2)} g)`,
  };
}

/**
 * Quantize an analog voltage with an N-bit ADC
 */
export function quantizeAdc(voltage, bits = 12, vRef = V_REF) {
  const nBits = ADC_BITS_OPTIONS.includes(bits) ? bits : 12;
  const levels = 2 ** nBits;
  const maxCode = levels - 1;
  const lsbVolts = vRef / maxCode;
  const clampedV = clamp(voltage, 0, vRef);
  const code = clamp(Math.round((clampedV / vRef) * maxCode), 0, maxCode);
  const quantizedVoltage = (code / maxCode) * vRef;
  const quantizationError = quantizedVoltage - clampedV;
  const binary = code.toString(2).padStart(nBits, '0');
  const hex = '0x' + code.toString(16).toUpperCase().padStart(Math.ceil(nBits / 4), '0');

  return {
    bits: nBits,
    levels,
    maxCode,
    lsbVolts,
    lsbMv: lsbVolts * 1000,
    code,
    quantizedVoltage,
    quantizationError,
    binary,
    hex,
  };
}

/**
 * Evaluate threshold trigger condition
 */
export function evaluateThreshold(sensorId, value, threshold) {
  const spec = SENSORS[sensorId] || SENSORS.ldr;
  const cond = spec.thresholdCondition;
  let triggered = false;
  if (cond === 'below') triggered = value <= threshold;
  else if (cond === 'above') triggered = value >= threshold;
  else if (cond === 'absAbove') triggered = Math.abs(value) >= Math.abs(threshold);

  return {
    triggered,
    condition: cond,
    actuator: spec.actuator,
    threshold,
    value,
  };
}

/**
 * Full 4-stage signal chain evaluation
 */
export function evaluateSignalChain(state, noiseVolts = 0) {
  const sensorId = state.sensorId || 'ldr';
  const spec = SENSORS[sensorId] || SENSORS.ldr;
  const rawValue = state.values?.[sensorId] ?? spec.defaultValue;
  const threshold = state.thresholds?.[sensorId] ?? spec.defaultThreshold;
  const electrical = computeSensorElectrical(sensorId, rawValue);
  const effectiveNoise = state.filterEnabled ? noiseVolts * 0.12 : noiseVolts;
  const conditionedVoltage = clamp(electrical.voltage + effectiveNoise, 0, V_REF);
  const adc = quantizeAdc(conditionedVoltage, state.adcBits, V_REF);
  const trigger = evaluateThreshold(sensorId, electrical.value, threshold);

  return {
    sensorId,
    spec,
    value: electrical.value,
    electrical,
    conditionedVoltage,
    adc,
    trigger,
    filterEnabled: Boolean(state.filterEnabled),
  };
}

/**
 * Generate synchronized analog + quantized oscilloscope samples around the current operating voltage
 */
export function generateWaveformSamples(baseVoltage, bits = 12, filterEnabled = true, phase = 0, count = 48) {
  const analog = [];
  const quantized = [];
  const swing = 0.42;
  const noiseAmp = filterEnabled ? 0.015 : 0.11;

  for (let i = 0; i < count; i++) {
    const t = (i / (count - 1)) * Math.PI * 2 + phase;
    const smoothWave = Math.sin(t) * swing + Math.sin(t * 2.1 + 0.5) * (swing * 0.25);
    const pseudoNoise = (Math.sin(i * 17.3 + phase * 3.1) * 0.6 + Math.cos(i * 29.1 - phase * 2.3) * 0.4) * noiseAmp;
    const v = clamp(baseVoltage + smoothWave + pseudoNoise, 0.04, V_REF - 0.04);
    const q = quantizeAdc(v, bits, V_REF).quantizedVoltage;
    analog.push(v);
    quantized.push(q);
  }
  return { analog, quantized };
}
