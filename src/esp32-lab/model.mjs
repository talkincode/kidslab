// Pure simulation & knowledge model for ESP32 Principles Lab (zero DOM/Three.js dependencies)

export const SPECS = Object.freeze({
  cpuMaxMHz: 240,
  cores: 2,
  sramKB: 520,
  flashMB: 4,
  logicVoltage: 3.3,
  usbVoltage: 5.0,
  adcBits: 12,
  adcMax: 4095,
  pwmBits: 8,
  pwmMax: 255,
  batteryMah: 1000,
  activeWifiMa: 160,
  activeIdleMa: 48,
  deepSleepMa: 0.01, // 10 µA
});

export const PIN_GROUPS = Object.freeze([
  'all', 'power', 'adc', 'pwm', 'i2c', 'spi', 'uart',
]);

// 30-pin ESP32 DevKitC-style dual header (15 left + 15 right)
export const GPIO_PINS = Object.freeze([
  // Left header (index 0..14, top/north to bottom/south)
  { id: 'EN', side: 'left', index: 0, label: 'EN', groups: ['power'] },
  { id: 'VP', side: 'left', index: 1, label: 'D36', groups: ['adc'] },
  { id: 'VN', side: 'left', index: 2, label: 'D39', groups: ['adc'] },
  { id: 'D34', side: 'left', index: 3, label: 'D34', groups: ['adc'] },
  { id: 'D35', side: 'left', index: 4, label: 'D35', groups: ['adc'] },
  { id: 'D32', side: 'left', index: 5, label: 'D32', groups: ['adc', 'pwm'] },
  { id: 'D33', side: 'left', index: 6, label: 'D33', groups: ['adc', 'pwm'] },
  { id: 'D25', side: 'left', index: 7, label: 'D25', groups: ['pwm'] },
  { id: 'D26', side: 'left', index: 8, label: 'D26', groups: ['pwm'] },
  { id: 'D27', side: 'left', index: 9, label: 'D27', groups: ['pwm'] },
  { id: 'D14', side: 'left', index: 10, label: 'D14', groups: ['spi', 'pwm'] },
  { id: 'D12', side: 'left', index: 11, label: 'D12', groups: ['spi', 'pwm'] },
  { id: 'D13', side: 'left', index: 12, label: 'D13', groups: ['spi', 'pwm'] },
  { id: 'GND_L', side: 'left', index: 13, label: 'GND', groups: ['power'] },
  { id: 'VIN', side: 'left', index: 14, label: '5V', groups: ['power'] },

  // Right header (index 0..14, top/north to bottom/south)
  { id: 'D23', side: 'right', index: 0, label: 'D23', groups: ['spi', 'pwm'] },
  { id: 'D22', side: 'right', index: 1, label: 'D22', groups: ['i2c', 'pwm'] },
  { id: 'TX0', side: 'right', index: 2, label: 'TX0', groups: ['uart'] },
  { id: 'RX0', side: 'right', index: 3, label: 'RX0', groups: ['uart'] },
  { id: 'D21', side: 'right', index: 4, label: 'D21', groups: ['i2c', 'pwm'] },
  { id: 'D19', side: 'right', index: 5, label: 'D19', groups: ['spi', 'pwm'] },
  { id: 'D18', side: 'right', index: 6, label: 'D18', groups: ['spi', 'pwm'] },
  { id: 'D5', side: 'right', index: 7, label: 'D5', groups: ['spi', 'pwm'] },
  { id: 'TX2', side: 'right', index: 8, label: 'D17', groups: ['uart', 'pwm'] },
  { id: 'RX2', side: 'right', index: 9, label: 'D16', groups: ['uart', 'pwm'] },
  { id: 'D4', side: 'right', index: 10, label: 'D4', groups: ['adc', 'pwm'] },
  { id: 'D2', side: 'right', index: 11, label: 'D2', groups: ['adc', 'pwm'] },
  { id: 'D15', side: 'right', index: 12, label: 'D15', groups: ['spi', 'pwm'] },
  { id: 'GND_R', side: 'right', index: 13, label: 'GND', groups: ['power'] },
  { id: '3V3', side: 'right', index: 14, label: '3V3', groups: ['power'] },
]);

export const COMPONENTS = Object.freeze({
  cpu: {
    id: 'cpu',
    camera: 'xray',
    needsXray: true,
    name: { zh: '双核 Xtensa LX6 CPU', en: 'Dual-Core Xtensa LX6 CPU' },
    tag: { zh: '核心大脑 · 240 MHz', en: 'Main Brain · 240 MHz' },
    what: {
      zh: 'ESP32 的核心运算大脑，内部有两颗独立的 32 位处理器核心（Core 0 与 Core 1），最高主频 240 MHz。',
      en: 'The processing brain of ESP32, containing two independent 32-bit cores (Core 0 & Core 1) running up to 240 MHz.',
    },
    doing: {
      zh: 'Core 0 专职处理 Wi-Fi/BLE 无线协议栈与联网发包；Core 1 负责读取温湿度传感器、计算控制逻辑和输出 PWM，互不卡顿。',
      en: 'Core 0 handles the Wi-Fi/BLE wireless stack and packets, while Core 1 reads sensors, runs control logic, and drives PWM smoothly.',
    },
    spec: { zh: '32-bit 双核 · 最高 240 MHz · 3.3V', en: '32-bit Dual-Core · Up to 240 MHz · 3.3V' },
  },
  rf: {
    id: 'rf',
    camera: 'xray',
    needsXray: true,
    name: { zh: '2.4 GHz Wi-Fi / BLE 射频模块', en: '2.4 GHz Wi-Fi / BLE Radio' },
    tag: { zh: '无线通信 · 802.11 b/g/n', en: 'Wireless RF · 802.11 b/g/n' },
    what: {
      zh: '集成在芯片内部的 2.4 GHz 无线射频收发器，同时支持 Wi-Fi 与低功耗蓝牙（BLE）。',
      en: 'An integrated 2.4 GHz radio transceiver supporting both Wi-Fi (802.11 b/g/n) and Bluetooth Low Energy (BLE).',
    },
    doing: {
      zh: '把 Core 0 打包好的数字报文调制成 2.4 GHz 高频无线电信号送往 PCB 天线；进入 Deep Sleep 时关闭以大幅省电。',
      en: 'Modulates digital packets from Core 0 into 2.4 GHz radio signals for the PCB antenna; powers down completely in Deep Sleep.',
    },
    spec: { zh: '2.4 GHz · Wi-Fi + BLE · 活跃约 160 mA', en: '2.4 GHz · Wi-Fi + BLE · ~160 mA TX' },
  },
  antenna: {
    id: 'antenna',
    camera: 'wifi',
    needsXray: false,
    name: { zh: 'PCB 蛇形微带天线', en: 'PCB Meander Antenna' },
    tag: { zh: '2.4 GHz 电磁波辐射端', en: '2.4 GHz RF Radiator' },
    what: {
      zh: '蚀刻在 ESP-WROOM-32 模组前端净空区上的金色铜箔蛇形走线，用来发射和接收 2.4 GHz 无线电波。',
      en: 'A golden serpentine copper trace etched on the keep-out zone of ESP-WROOM-32 to radiate and receive 2.4 GHz radio waves.',
    },
    doing: {
      zh: '把射频芯片送来的高频电流转化为空间电磁波，将传感器数据无线发送到路由器与云端节点。',
      en: 'Converts high-frequency RF current into electromagnetic waves, beaming telemetry packets to the router and cloud node.',
    },
    spec: { zh: '2.4 GHz 频段 · 板载免外接天线', en: '2.4 GHz Band · On-board Trace Antenna' },
  },
  memory: {
    id: 'memory',
    camera: 'xray',
    needsXray: true,
    name: { zh: 'SRAM 与 QSPI Flash 存储', en: 'SRAM & QSPI Flash Memory' },
    tag: { zh: '520 KB SRAM + 4 MB Flash', en: '520 KB SRAM + 4 MB Flash' },
    what: {
      zh: '片上 520 KB SRAM（运行内存）与模组内 4 MB 外部 QSPI Flash（固件闪存）共同组成存储系统。',
      en: '520 KB of on-chip SRAM for live runtime variables paired with 4 MB of QSPI Flash for persistent firmware.',
    },
    doing: {
      zh: 'Flash 像“书架”一样断电后仍牢记你的程序代码；SRAM 像“课桌”一样在运行时高速存放传感器采样值和网络缓冲。',
      en: 'Flash keeps your program safely stored even when powered off; SRAM holds fast-changing sensor data and Wi-Fi buffers at runtime.',
    },
    spec: { zh: '520 KB SRAM · 4 MB QSPI Flash', en: '520 KB SRAM · 4 MB QSPI Flash' },
  },
  gpio: {
    id: 'gpio',
    camera: 'gpio',
    needsXray: false,
    name: { zh: '30-Pin GPIO 排针与外设矩阵', en: '30-Pin GPIO & Peripheral Matrix' },
    tag: { zh: 'ADC / PWM / I2C / SPI / UART', en: 'ADC / PWM / I2C / SPI / UART' },
    what: {
      zh: '开发板两侧镀金排针连接芯片内部的外设复用矩阵，让同一组引脚可灵活切换成不同接口功能。',
      en: 'Gold-plated 30-pin headers wired to the internal GPIO matrix, letting pins be flexibly mapped to different peripherals.',
    },
    doing: {
      zh: '通过 ADC 读取模拟传感器电压，用 PWM 调光和控速，并通过 I2C / SPI / UART 总线与各类外接模块双向对话。',
      en: 'Reads analog sensors via 12-bit ADC, dims LEDs with PWM, and talks to external modules over I2C, SPI, and UART.',
    },
    spec: { zh: '3.3V 逻辑电平 · 12-bit ADC · 多路 PWM', en: '3.3V Logic · 12-bit ADC · Multi-ch PWM' },
  },
  usb: {
    id: 'usb',
    camera: 'overview',
    needsXray: false,
    name: { zh: 'USB-C、串口芯片与 3.3V 稳压', en: 'USB-C, UART Bridge & 3.3V Regulator' },
    tag: { zh: '5V → 3.3V 供电与程序烧录', en: '5V → 3.3V Power & Flashing' },
    what: {
      zh: '由 USB-C 接口、CP2102 USB 转串口芯片、AMS1117 3.3V 稳压芯片以及 EN/BOOT 微动按键组成的供电与调试区。',
      en: 'Power and programming stage combining USB-C, a CP2102 USB-UART bridge, an AMS1117 3.3V regulator, and EN/BOOT buttons.',
    },
    doing: {
      zh: '将电脑或电源输入的 5V 电压安全稳压到 ESP32 所需的 3.3V，并把电脑写的程序通过串口烧录进 Flash 芯片。',
      en: 'Steps 5V USB power cleanly down to 3.3V for the ESP32 and flashes your compiled code into Flash over serial UART.',
    },
    spec: { zh: '输入 5V → 稳压 3.3V · USB-UART 烧录', en: '5V In → 3.3V Reg · USB-UART Bridge' },
  },
  sensor: {
    id: 'sensor',
    camera: 'gpio',
    needsXray: false,
    name: { zh: '环境温湿度 / 光照传感器模块', en: 'Temp & Light Sensor Module' },
    tag: { zh: 'I2C + ADC 输入外设', en: 'I2C + ADC Input Peripheral' },
    what: {
      zh: '通过杜邦线接入 ESP32 的环境感知模块，可实时采集周围温度（°C）与环境光照强度（%）。',
      en: 'An external environmental breakout board wired via jumper cables to measure ambient temperature (°C) and light level (%).',
    },
    doing: {
      zh: '把物理世界的温度与光线变化转换成电信号，送入 ESP32 的 ADC/I2C 引脚，让 Core 1 读懂环境变化。',
      en: 'Converts temperature and light into electrical signals fed into ESP32 ADC/I2C pins so Core 1 can sense the room.',
    },
    spec: { zh: '10–45 °C · 0–100% 光照 · 12-bit 采样', en: '10–45 °C · 0–100% Light · 12-bit ADC' },
  },
  led: {
    id: 'led',
    camera: 'gpio',
    needsXray: false,
    name: { zh: 'RGB LED / PWM 调光模块', en: 'RGB LED / PWM Dimmer Module' },
    tag: { zh: 'PWM 脉宽调制输出', en: 'PWM Pulse-Width Output' },
    what: {
      zh: '接在 GPIO PWM 引脚上的发光模块，用来直观演示数字引脚如何控制“连续明暗变化”。',
      en: 'A glowing LED module wired to a PWM-capable GPIO pin to show how digital pins produce smooth brightness control.',
    },
    doing: {
      zh: 'ESP32 每秒高速开关数千次；高电平占空比越高，平均电压越接近 3.3V，灯光看起来就越明亮。',
      en: 'ESP32 toggles the pin thousands of times per second; higher duty cycle raises average voltage toward 3.3V and brightens the LED.',
    },
    spec: { zh: '占空比 0–100% · 等效 0–3.3V', en: 'Duty 0–100% · Effective 0–3.3V' },
  },
  fan: {
    id: 'fan',
    camera: 'overview',
    needsXray: false,
    name: { zh: '智能风扇执行器模块', en: 'Smart Fan Actuator Module' },
    tag: { zh: '阈值自动联动执行', en: 'Threshold-Triggered Actuator' },
    what: {
      zh: '受 ESP32 GPIO 输出驱动的微型散热风扇执行器，把控制决策变成真实的机械旋转动作。',
      en: 'A miniature cooling fan actuator driven by ESP32 GPIO output, turning software decisions into physical motion.',
    },
    doing: {
      zh: '当 Core 1 检测到传感器温度达到设定阈值时自动输出高电平启动风扇降温；深度休眠时自动停转省电。',
      en: 'Automatically spins up when Core 1 sees temperature reach the threshold, and shuts off during Deep Sleep to save power.',
    },
    spec: { zh: '自动温控联动 · 数字/PWM 驱动', en: 'Auto Temp Trigger · Digital/PWM Drive' },
  },
  cloud: {
    id: 'cloud',
    camera: 'wifi',
    needsXray: false,
    name: { zh: '无线路由器与云端节点', en: 'Wi-Fi Router & Cloud IoT Node' },
    tag: { zh: '物联网数据接收端', en: 'IoT Telemetry Endpoint' },
    what: {
      zh: '接收 ESP32 通过 2.4 GHz Wi-Fi 发出的 JSON 数据包的无线路由器与云端服务器节点。',
      en: 'The Wi-Fi router and cloud server endpoint receiving JSON telemetry packets from ESP32 over 2.4 GHz Wi-Fi.',
    },
    doing: {
      zh: '每当 Core 0 发送一次数据包，你可以看到发光数据球从 PCB 天线飞向云端，实现远程监控与智能物联网闭环。',
      en: 'Every time Core 0 transmits, glowing packet orbs arc from the PCB antenna to the cloud node, completing the IoT loop.',
    },
    spec: { zh: '2.4 GHz Wi-Fi 链路 · JSON 上报', en: '2.4 GHz Wi-Fi Link · JSON Telemetry' },
  },
});

export const DEMO_STEPS = Object.freeze([
  {
    id: 'welcome',
    camera: 'overview',
    xray: false,
    mode: 'inspect',
    deepSleep: false,
    highlightPart: 'usb',
    pinFilter: 'all',
    badge: { zh: '步骤 1 / 5 · 认识开发板', en: 'Step 1 / 5 · Meet the Board' },
    title: { zh: '全能物联网大脑：ESP32 开发板', en: 'Meet the ESP32 IoT Workbench' },
    what: {
      zh: '中间是 ESP32-DevKit 开发板，通过 USB-C 获取 5V 并稳压成 3.3V；四周用杜邦线连着温湿度传感器、PWM 灯光、智能风扇和无线云端节点。',
      en: 'In the center sits the ESP32-DevKit (5V USB-C stepped down to 3.3V), wired to a temp/light sensor, PWM LED, smart fan, and Wi-Fi cloud node.',
    },
    how: {
      zh: '拖动画面可 360° 旋转工作台，直接点击任意芯片或外设即可聚焦查看它的作用。',
      en: 'Drag to orbit the workbench 360°, and click any chip or module to focus and inspect what it does.',
    },
  },
  {
    id: 'xray',
    camera: 'xray',
    xray: true,
    mode: 'inspect',
    deepSleep: false,
    highlightPart: 'cpu',
    pinFilter: 'all',
    badge: { zh: '步骤 2 / 5 · 掀盖透视', en: 'Step 2 / 5 · X-Ray Shield' },
    title: { zh: '掀开金属屏蔽罩：看清双核与射频', en: 'Lift the RF Shield: Dual-Core & Radio' },
    what: {
      zh: '屏蔽罩里藏着双核 Xtensa LX6 CPU（Core 0 管无线、Core 1 管传感器）、2.4 GHz Wi-Fi/BLE 射频芯片、520 KB SRAM 与 4 MB Flash。',
      en: 'Under the metal shield sit the Dual-Core Xtensa LX6 CPU (Core 0 for radio, Core 1 for sensors), 2.4 GHz Wi-Fi/BLE radio, 520 KB SRAM, and 4 MB Flash.',
    },
    how: {
      zh: '随时可点顶部「掀盖透视」开关盖子，并点击内部各芯片查看分工与参数。',
      en: 'Use the top X-Ray toggle anytime to open or close the shield, then click each internal chip to see its role.',
    },
  },
  {
    id: 'gpio',
    camera: 'gpio',
    xray: false,
    mode: 'signal',
    deepSleep: false,
    highlightPart: 'led',
    pinFilter: 'pwm',
    signalMode: 'pwm',
    pwmDuty: 75,
    badge: { zh: '步骤 3 / 5 · GPIO 与 PWM 调光', en: 'Step 3 / 5 · GPIO & PWM Signals' },
    title: { zh: '用脉宽调制 PWM 和 ADC 玩转信号', en: 'Play with PWM Dimming & ADC Sampling' },
    what: {
      zh: '两侧 30 根镀金 GPIO 引脚可复用为 ADC、PWM、I2C、SPI、UART；PWM 通过改变高电平占空比，让数字引脚平滑调节 LED 亮度。',
      en: '30 gold GPIO pins multiplex into ADC, PWM, I2C, SPI, and UART. PWM varies high-time duty cycle so a digital pin smoothly dims the LED.',
    },
    how: {
      zh: '切到「GPIO 与信号实验」，拖动 PWM 占空比和温度/光照滑块，观察 3D 灯光、导线脉冲与实时示波器波形！',
      en: 'Open GPIO & Signals and drag PWM duty, temperature, and light sliders to watch the 3D LED, wire pulses, and live oscilloscope!',
    },
  },
  {
    id: 'wifi',
    camera: 'wifi',
    xray: true,
    mode: 'iot',
    deepSleep: false,
    highlightPart: 'antenna',
    pinFilter: 'all',
    temp: 32,
    sendPacket: true,
    badge: { zh: '步骤 4 / 5 · 双核联网与温控', en: 'Step 4 / 5 · Dual-Core IoT Loop' },
    title: { zh: 'Core 1 控风扇，Core 0 发 Wi-Fi 上云', en: 'Core 1 Controls Fan, Core 0 Beams Wi-Fi' },
    what: {
      zh: '温度升到 32 °C 超过阈值时，Core 1 立刻启动智能风扇散热，同时 Core 0 通过前端金色 PCB 蛇形天线辐射无线电波，把 JSON 数据发往云端。',
      en: 'At 32 °C (above threshold), Core 1 spins up the smart fan while Core 0 radiates 2.4 GHz waves from the golden PCB antenna to beam JSON data to the cloud.',
    },
    how: {
      zh: '在「双核联网与省电」里可点「立即发包」或开启连续物联网循环，调节风扇启动阈值观察联动效果。',
      en: 'In Dual-Core IoT & Power, press Send Packet or toggle the continuous IoT loop, and adjust the fan threshold to test automation.',
    },
  },
  {
    id: 'sleep',
    camera: 'overview',
    xray: true,
    mode: 'iot',
    deepSleep: true,
    highlightPart: 'rf',
    pinFilter: 'power',
    badge: { zh: '步骤 5 / 5 · Deep Sleep 省电秘诀', en: 'Step 5 / 5 · Deep Sleep Magic' },
    title: { zh: '深度休眠：从 160 mA 骤降到 10 µA', en: 'Deep Sleep: From 160 mA Down to 10 µA' },
    what: {
      zh: '开启 Deep Sleep 后，主 CPU、Wi-Fi 射频与外设全部熄灯休眠，只留 RTC 定时器值守，功耗降低上万倍，让电池传感器能工作数月甚至数年！',
      en: 'In Deep Sleep, the main CPU, Wi-Fi radio, and peripherals power down, leaving only the RTC awake — cutting current by ~16,000× for long battery life!',
    },
    how: {
      zh: '点击「唤醒 / 深度休眠」按钮对比活跃联网与深度休眠的电流与续航柱状图，现在自由探索吧！',
      en: 'Toggle Wake / Deep Sleep to compare active vs sleep current and battery life bars. Now explore freely!',
    },
  },
]);

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
}

export function createEsp32State(overrides = {}) {
  return {
    mode: 'inspect',        // 'inspect' | 'signal' | 'iot'
    xray: false,
    deepSleep: false,
    iotRunning: true,
    selectedPart: 'cpu',
    pinFilter: 'all',       // PIN_GROUPS
    signalMode: 'pwm',      // 'pwm' | 'adc' | 'digital'
    temp: 25,               // 10..45 °C
    light: 62,              // 0..100 %
    pwmDuty: 65,            // 0..100 %
    fanThreshold: 30,       // 20..40 °C
    packetsSent: 0,
    lastPacketAt: 0,
    ...overrides,
  };
}

export function computeTelemetry(state) {
  const temp = clamp(state.temp, 10, 45);
  const light = clamp(state.light, 0, 100);
  const pwmDuty = clamp(state.pwmDuty, 0, 100);
  const fanThreshold = clamp(state.fanThreshold, 20, 40);
  const sleeping = Boolean(state.deepSleep);

  // 12-bit ADC mapped from temp (10..45°C -> 0.35V..3.15V) and light (0..100% -> 0..3.3V)
  const tempNorm = (temp - 10) / 35;
  const lightNorm = light / 100;
  const adcNorm = clamp(tempNorm * 0.6 + lightNorm * 0.4, 0, 1);
  const adcRaw = sleeping ? 0 : Math.round(adcNorm * SPECS.adcMax);
  const adcVoltage = sleeping ? 0 : Number((adcNorm * SPECS.logicVoltage).toFixed(2));

  const effectiveDuty = sleeping ? 0 : pwmDuty;
  const pwmAvgVoltage = Number(((effectiveDuty / 100) * SPECS.logicVoltage).toFixed(2));
  const ledBrightness = effectiveDuty / 100;

  const fanActive = !sleeping && temp >= fanThreshold;
  const fanSpeed = fanActive ? clamp(0.45 + (temp - fanThreshold) / 18, 0.45, 1) : 0;

  let currentMa = SPECS.deepSleepMa;
  if (!sleeping) {
    currentMa = state.iotRunning ? SPECS.activeWifiMa : SPECS.activeIdleMa;
    currentMa += Math.round(ledBrightness * 14) + (fanActive ? 22 : 0);
  }
  const powerMw = Number((currentMa * SPECS.logicVoltage).toFixed(2));
  const batteryHours = SPECS.batteryMah / currentMa;

  const payload = JSON.stringify({
    t: Number(temp.toFixed(1)),
    lux: Math.round(light),
    pwm: Math.round(effectiveDuty),
    fan: fanActive ? 1 : 0,
  });

  return {
    sleeping,
    temp,
    light,
    pwmDuty: effectiveDuty,
    fanThreshold,
    adcRaw,
    adcVoltage,
    pwmAvgVoltage,
    ledBrightness,
    fanActive,
    fanSpeed,
    currentMa,
    powerMw,
    batteryHours,
    core0Active: !sleeping && state.iotRunning,
    core1Active: !sleeping,
    wifiActive: !sleeping && state.iotRunning,
    payload,
  };
}

export function stepIoTCycle(state, nowMs = Date.now()) {
  if (state.deepSleep) return { state, transmitted: false, telemetry: computeTelemetry(state) };
  const next = {
    ...state,
    packetsSent: state.packetsSent + 1,
    lastPacketAt: nowMs,
  };
  return { state: next, transmitted: true, telemetry: computeTelemetry(next) };
}

export function getMatchingPins(pinFilter = 'all') {
  if (pinFilter === 'all') return GPIO_PINS;
  return GPIO_PINS.filter((pin) => pin.groups.includes(pinFilter));
}

export function sampleWaveform(signalMode, state, count = 48, phase = 0) {
  const telemetry = computeTelemetry(state);
  const points = [];
  if (telemetry.sleeping) {
    for (let i = 0; i < count; i++) points.push(0.02);
    return points;
  }

  for (let i = 0; i < count; i++) {
    const t = i / count;
    if (signalMode === 'pwm') {
      const cycle = ((t * 3) + phase) % 1;
      const duty = telemetry.pwmDuty / 100;
      const high = duty >= 0.995 ? true : duty <= 0.005 ? false : cycle < duty;
      points.push(high ? 0.92 : 0.08);
    } else if (signalMode === 'adc') {
      const base = telemetry.adcRaw / SPECS.adcMax;
      const ripple = Math.sin((t * 4 + phase) * Math.PI * 2) * 0.045;
      points.push(clamp(base * 0.84 + 0.08 + ripple, 0.05, 0.96));
    } else {
      // digital logic signal reflecting fan trigger / GPIO pulse
      const cycle = ((t * 2) + phase) % 1;
      const high = telemetry.fanActive ? (cycle < 0.72) : (cycle < 0.22);
      points.push(high ? 0.9 : 0.1);
    }
  }
  return points;
}

export function formatBatteryLife(hours, lang = 'zh') {
  if (hours >= 24 * 365) {
    const years = (hours / (24 * 365)).toFixed(1);
    return lang === 'zh' ? `约 ${years} 年` : `~${years} yrs`;
  }
  if (hours >= 48) {
    const days = Math.round(hours / 24);
    return lang === 'zh' ? `约 ${days} 天` : `~${days} days`;
  }
  const hrs = hours.toFixed(1);
  return lang === 'zh' ? `约 ${hrs} 小时` : `~${hrs} hrs`;
}
