// Pure domain model for Raspberry Pi Principles Lab (unit-testable, zero DOM)

export const RAM_TOTAL_MB = 8192; // 8 GB LPDDR4X

export const PARTS = {
  soc: {
    id: 'soc',
    shortName: { zh: '四核 SoC', en: 'Quad SoC' },
    tag: { zh: '大脑核心 · SoC', en: 'Main Brain · SoC' },
    name: { zh: 'Broadcom 四核 ARM SoC', en: 'Broadcom Quad-Core ARM SoC' },
    what: {
      zh: '一片把 4 个 64 位 ARM Cortex 核心、VideoCore GPU 和内存控制器打包在一起的片上系统（SoC）。',
      en: 'A System-on-Chip packing 4× 64-bit ARM Cortex CPU cores, VideoCore GPU, and memory controller on one silicon die.',
    },
    doing: {
      zh: '同时调度 Linux 内核、Python 程序、AI 图像识别与桌面渲染，把任务分摊到 4 个核心并行计算。',
      en: 'Schedules the Linux kernel, Python apps, AI vision, and desktop graphics across all 4 CPU cores in parallel.',
    },
    spec: {
      zh: '4× ARM Cortex-A76 · 2.4 GHz · VideoCore VII GPU',
      en: '4× ARM Cortex-A76 · 2.4 GHz · VideoCore VII GPU',
    },
    bus: 'cpu-ram',
  },
  ram: {
    id: 'ram',
    shortName: { zh: 'LPDDR4X 内存', en: 'LPDDR4X RAM' },
    tag: { zh: '高速工作台 · RAM', en: 'Fast Workspace · RAM' },
    name: { zh: 'LPDDR4X 8 GB 内存', en: 'LPDDR4X 8 GB RAM' },
    what: {
      zh: '紧挨着 SoC 的高速临时工作台，容量是普通单片机内存的上万倍。',
      en: 'High-speed working memory right next to the SoC—over 10,000× larger than a typical microcontroller SRAM.',
    },
    doing: {
      zh: '存放正在运行的 Linux 系统、桌面窗口、摄像头画面缓冲和网页数据；断电后内容清空。',
      en: 'Holds the running Linux OS, desktop windows, camera frame buffers, and web data while powered on.',
    },
    spec: {
      zh: '8 GB LPDDR4X-4267 · 低功耗高速总线',
      en: '8 GB LPDDR4X-4267 · High-speed low-power bus',
    },
    bus: 'cpu-ram',
  },
  sd: {
    id: 'sd',
    shortName: { zh: 'MicroSD 卡', en: 'MicroSD' },
    tag: { zh: '系统硬盘 · MicroSD', en: 'System Disk · MicroSD' },
    name: { zh: 'MicroSD 系统卡槽', en: 'MicroSD System Card Slot' },
    what: {
      zh: '树莓派的“微型硬盘”，装着完整的 Raspberry Pi OS（Linux）系统和你的代码文件。',
      en: 'The mini hard drive of the Raspberry Pi, storing Raspberry Pi OS (Linux) and all your code files.',
    },
    doing: {
      zh: '上电时由 Bootloader 读取引导文件和 Linux 内核并送入内存；平时负责保存文件，断电不丢失。',
      en: 'Read by the Bootloader at power-on to load firmware and the Linux kernel into RAM; persists files when powered off.',
    },
    spec: {
      zh: 'SDR104 高速卡槽 · /boot + ext4 根文件系统',
      en: 'SDR104 high-speed slot · /boot + ext4 rootfs',
    },
    bus: 'sd-soc',
  },
  gpio: {
    id: 'gpio',
    shortName: { zh: '40-pin GPIO', en: '40-pin GPIO' },
    tag: { zh: '硬件触手 · 40-pin', en: 'Hardware Pins · 40-pin' },
    name: { zh: '40-pin 彩色 GPIO 排针', en: '40-pin Color-Coded GPIO Header' },
    what: {
      zh: '40 根金属排针，包含 5V/3.3V 电源、GND 地线和 28 个可编程数字引脚。',
      en: '40 metal pins carrying 5V/3.3V power, GND, and 28 programmable 3.3V digital I/O pins.',
    },
    doing: {
      zh: '让 Linux 上的 Python 脚本直接点亮红绿灯、读取温湿度传感器，并支持 I²C / SPI / UART 协议。',
      en: 'Lets Python scripts on Linux drive LEDs, read sensors, and speak I²C, SPI, and UART protocols.',
    },
    spec: {
      zh: '3.3 V 逻辑电平（禁接 5 V 信号）· 28 GPIO',
      en: '3.3 V logic (not 5 V tolerant) · 28 GPIO',
    },
    bus: 'soc-gpio',
  },
  hdmi: {
    id: 'hdmi',
    shortName: { zh: 'HDMI 显示', en: 'HDMI Display' },
    tag: { zh: '桌面输出 · HDMI', en: 'Display Out · HDMI' },
    name: { zh: '双 Micro-HDMI 与显示器', en: 'Dual Micro-HDMI & Monitor' },
    what: {
      zh: '主板前侧的两个微型高清视频口，接上显示器就能像台式机一样用树莓派。',
      en: 'Two micro-HDMI ports on the front edge that turn the board into a full desktop computer.',
    },
    doing: {
      zh: '由 VideoCore GPU 实时输出 Linux 启动日志、Raspberry Pi OS 图形桌面与系统监控画面。',
      en: 'Streams Linux boot logs, the Raspberry Pi OS graphical desktop, and live telemetry from the VideoCore GPU.',
    },
    spec: {
      zh: '双路 4K 60fps HDMI · 硬件图形加速',
      en: 'Dual 4K 60fps HDMI · Hardware GPU acceleration',
    },
    bus: 'soc-hdmi',
  },
  camera: {
    id: 'camera',
    shortName: { zh: 'CSI 摄像头', en: 'CSI Camera' },
    tag: { zh: '机器之眼 · CSI-2', en: 'Machine Eye · CSI-2' },
    name: { zh: 'CSI 摄像头排线与镜头', en: 'CSI Camera Ribbon & Module' },
    what: {
      zh: '通过扁平软排线直连主板的专用高速相机接口，延迟远低于普通 USB 摄像头。',
      en: 'A dedicated flat-flex ribbon camera port wired straight into the board for ultra-low-latency video.',
    },
    doing: {
      zh: '源源不断把高清图像帧送进 SoC 与 GPU，供 AI 视觉进程做物体识别和追踪。',
      en: 'Streams high-speed image frames directly to the SoC and GPU for real-time AI vision and object detection.',
    },
    spec: {
      zh: 'MIPI CSI-2 高速通道 · 1080p/4K 帧流',
      en: 'MIPI CSI-2 high-speed lane · 1080p/4K frames',
    },
    bus: 'cam-soc',
  },
  network: {
    id: 'network',
    shortName: { zh: 'USB / 网口', en: 'USB / LAN' },
    tag: { zh: '高速互联 · RP1 / RJ45', en: 'High-Speed I/O · RP1 / RJ45' },
    name: { zh: 'RP1 I/O 桥 · USB 与千兆网口', en: 'RP1 I/O Bridge · USB & Gigabit Ethernet' },
    what: {
      zh: '集成 RP1 I/O 控制器、2× USB 3.0（蓝）、2× USB 2.0、千兆以太网 RJ45 及板载 Wi-Fi/蓝牙。',
      en: 'Combines the RP1 I/O controller, 2× USB 3.0 (blue), 2× USB 2.0, Gigabit RJ45 Ethernet, and dual-band Wi-Fi/BT.',
    },
    doing: {
      zh: '把树莓派连入局域网或互联网，轻松托管网页服务器、SSH 远程编程和外接键盘鼠标硬盘。',
      en: 'Connects the Pi to LAN/Internet for hosting web servers, SSH remote coding, and fast USB peripherals.',
    },
    spec: {
      zh: '1000 Mbps 以太网 · 2× USB 3.0 + 2× USB 2.0 · Wi-Fi 5',
      en: '1000 Mbps Ethernet · 2× USB 3.0 + 2× USB 2.0 · Wi-Fi 5',
    },
    bus: 'soc-net',
  },
};

export const PART_ORDER = ['soc', 'ram', 'sd', 'gpio', 'hdmi', 'camera', 'network'];

export const PIN_GROUPS = ['all', 'power', 'i2c', 'spi', 'uart', 'gpio'];

// Authentic Raspberry Pi 40-pin header (physical pins 1..40: odd = inner row, even = outer row)
export const GPIO_PINS = [
  { pin: 1, label: '3V3', group: 'power', color: '#f59e0b' },
  { pin: 2, label: '5V', group: 'power', color: '#ef4444' },
  { pin: 3, label: 'GPIO2 (SDA)', group: 'i2c', color: '#06b6d4' },
  { pin: 4, label: '5V', group: 'power', color: '#ef4444' },
  { pin: 5, label: 'GPIO3 (SCL)', group: 'i2c', color: '#06b6d4' },
  { pin: 6, label: 'GND', group: 'power', color: '#334155' },
  { pin: 7, label: 'GPIO4', group: 'gpio', color: '#22c55e' },
  { pin: 8, label: 'GPIO14 (TXD)', group: 'uart', color: '#eab308' },
  { pin: 9, label: 'GND', group: 'power', color: '#334155' },
  { pin: 10, label: 'GPIO15 (RXD)', group: 'uart', color: '#eab308' },
  { pin: 11, label: 'GPIO17', group: 'gpio', color: '#22c55e' },
  { pin: 12, label: 'GPIO18 (PWM)', group: 'gpio', color: '#22c55e' },
  { pin: 13, label: 'GPIO27', group: 'gpio', color: '#22c55e' },
  { pin: 14, label: 'GND', group: 'power', color: '#334155' },
  { pin: 15, label: 'GPIO22', group: 'gpio', color: '#22c55e' },
  { pin: 16, label: 'GPIO23', group: 'gpio', color: '#22c55e' },
  { pin: 17, label: '3V3', group: 'power', color: '#f59e0b' },
  { pin: 18, label: 'GPIO24', group: 'gpio', color: '#22c55e' },
  { pin: 19, label: 'GPIO10 (MOSI)', group: 'spi', color: '#a855f7' },
  { pin: 20, label: 'GND', group: 'power', color: '#334155' },
  { pin: 21, label: 'GPIO9 (MISO)', group: 'spi', color: '#a855f7' },
  { pin: 22, label: 'GPIO25', group: 'gpio', color: '#22c55e' },
  { pin: 23, label: 'GPIO11 (SCLK)', group: 'spi', color: '#a855f7' },
  { pin: 24, label: 'GPIO8 (CE0)', group: 'spi', color: '#a855f7' },
  { pin: 25, label: 'GND', group: 'power', color: '#334155' },
  { pin: 26, label: 'GPIO7 (CE1)', group: 'spi', color: '#a855f7' },
  { pin: 27, label: 'ID_SD', group: 'i2c', color: '#06b6d4' },
  { pin: 28, label: 'ID_SC', group: 'i2c', color: '#06b6d4' },
  { pin: 29, label: 'GPIO5', group: 'gpio', color: '#22c55e' },
  { pin: 30, label: 'GND', group: 'power', color: '#334155' },
  { pin: 31, label: 'GPIO6', group: 'gpio', color: '#22c55e' },
  { pin: 32, label: 'GPIO12 (PWM)', group: 'gpio', color: '#22c55e' },
  { pin: 33, label: 'GPIO13 (PWM)', group: 'gpio', color: '#22c55e' },
  { pin: 34, label: 'GND', group: 'power', color: '#334155' },
  { pin: 35, label: 'GPIO19', group: 'gpio', color: '#22c55e' },
  { pin: 36, label: 'GPIO16', group: 'gpio', color: '#22c55e' },
  { pin: 37, label: 'GPIO26', group: 'gpio', color: '#22c55e' },
  { pin: 38, label: 'GPIO20', group: 'gpio', color: '#22c55e' },
  { pin: 39, label: 'GND', group: 'power', color: '#334155' },
  { pin: 40, label: 'GPIO21', group: 'gpio', color: '#22c55e' },
];

export const BOOT_STAGES = [
  {
    stage: 0,
    key: 'off',
    label: { zh: '待机未开机', en: 'Standby / Off' },
    detail: {
      zh: 'USB-C 5V 电源已接入待命，点击「下一步启动」或「一键开机」唤醒树莓派。',
      en: 'USB-C 5V power is ready. Click Next Boot Step or Boot to Desktop to wake the Pi.',
    },
    logs: ['[POWER] USB-C 5V Standby', 'Press Boot to start EEPROM...'],
  },
  {
    stage: 1,
    key: 'bootloader',
    label: { zh: '① 上电与 Bootloader', en: '1. Power-On & Bootloader' },
    detail: {
      zh: 'PMIC 电源芯片建立核心电压，SoC 运行板载 SPI EEPROM 里的 Bootloader 自检内存与显卡。',
      en: 'PMIC stabilizes rails; SoC runs the on-board SPI EEPROM Bootloader to test RAM and HDMI.',
    },
    logs: [
      'RPi5 EEPROM Bootloader v2026',
      'PMIC: 5V -> 0.85V / 1.1V / 3.3V OK',
      'LPDDR4X-4267: 8192 MB PASS',
      'Searching boot order: SD -> USB...',
    ],
  },
  {
    stage: 2,
    key: 'microsd',
    label: { zh: '② 读取 MicroSD 引导分区', en: '2. Read MicroSD /boot' },
    detail: {
      zh: '绿灯 ACT 闪烁，从 MicroSD 卡读取 config.txt、设备树（DTB）与压缩 Linux 内核镜像。',
      en: 'Green ACT LED blinks while loading config.txt, Device Tree (DTB), and kernel8.img from MicroSD.',
    },
    logs: [
      'SD0: MicroSD SDR104 detected',
      'Reading /boot/firmware/config.txt',
      'Loading bcm2712-rpi-5-b.dtb',
      'Loading kernel_2712.img -> RAM',
    ],
  },
  {
    stage: 3,
    key: 'kernel',
    label: { zh: '③ 加载 Linux 内核与驱动', en: '3. Load Linux Kernel & Drivers' },
    detail: {
      zh: '4 个 ARM 核心全部上线！Linux 内核挂载根文件系统，初始化 RP1、GPIO、CSI 相机与千兆网口驱动。',
      en: 'All 4 ARM cores come online! Linux mounts ext4 rootfs and initializes RP1, GPIO, CSI, and Ethernet.',
    },
    logs: [
      '[ 0.00] Linux 6.12-rpi-2712 aarch64',
      '[ 0.42] SMP: Brought up 4 CPUs',
      '[ 1.15] rp1-pci: GPIO/USB3/ETH ready',
      '[ 1.88] systemd: Starting Desktop...',
    ],
  },
  {
    stage: 4,
    key: 'desktop',
    label: { zh: '④ 进入 Linux 桌面与多任务', en: '4. Linux Desktop & Multitasking' },
    detail: {
      zh: 'Raspberry Pi OS 桌面就绪！现在可以在 4 个 ARM 核心上自由开关 Python GPIO、AI 视觉和网页服务。',
      en: 'Raspberry Pi OS desktop is live! Toggle Python GPIO, Camera AI, and Web Server across the 4 cores.',
    },
    logs: [
      'Raspberry Pi OS (64-bit) Ready',
      'User: pi@kidslab-rpi5:~ $',
      '4-Core Scheduler: Active',
    ],
  },
];

export const TASKS = {
  desktop: {
    id: 'desktop',
    name: { zh: 'HDMI 桌面渲染', en: 'HDMI Desktop UI' },
    desc: { zh: 'Wayland 桌面与系统监控画面', en: 'Wayland desktop & live monitor' },
    coreProfile: [14, 10, 8, 8],
    ramMb: 680,
    gpuPct: 24,
    watts: 0.7,
  },
  pythonGpio: {
    id: 'pythonGpio',
    name: { zh: 'Python GPIO 控制', en: 'Python GPIO Script' },
    desc: { zh: '轮流点亮 40-pin 红黄绿灯并读传感', en: 'Cycles 40-pin traffic LEDs & reads sensor' },
    coreProfile: [8, 22, 6, 4],
    ramMb: 180,
    gpuPct: 2,
    watts: 0.35,
  },
  cameraAi: {
    id: 'cameraAi',
    name: { zh: '摄像头 AI 识别', en: 'CSI Camera AI Vision' },
    desc: { zh: 'CSI 实时取帧 + 神经网络目标检测', en: 'CSI live frames + neural object detection' },
    coreProfile: [26, 24, 48, 44],
    ramMb: 1450,
    gpuPct: 52,
    watts: 1.9,
  },
  webServer: {
    id: 'webServer',
    name: { zh: '局域网网页服务器', en: 'LAN Web Server (:8080)' },
    desc: { zh: '经由 RJ45 千兆网口响应 HTTP 请求', en: 'Serves HTTP pages over Gigabit RJ45' },
    coreProfile: [12, 16, 18, 22],
    ramMb: 420,
    gpuPct: 4,
    watts: 0.65,
  },
};

export const COMPARE_SCENARIOS = {
  batterySensor: {
    id: 'batterySensor',
    label: { zh: '电池温湿度上报', en: 'Battery Temp Sensor' },
    winner: 'mcu',
    summary: {
      zh: '只需每 10 分钟读一次传感器并 Wi-Fi 上报，用 ESP32 单片机 Deep Sleep 省电百倍，两节电池能撑数月！',
      en: 'Wake every 10 min, read temperature, send via Wi-Fi, then Deep Sleep. ESP32 saves 100× power and lasts months on battery.',
    },
    rpi: {
      cpu: { zh: '4× 2.4 GHz Cortex-A76（过剩）', en: '4× 2.4 GHz Cortex-A76 (Overkill)' },
      ram: { zh: '8 GB LPDDR4X', en: '8 GB LPDDR4X' },
      os: { zh: '完整 Linux（~12s 启动）', en: 'Full Linux (~12s boot)' },
      power: { zh: '约 3.2 W（电池撑不久）', en: '~3.2 W (drains batteries fast)' },
      fit: { zh: '大材小用 · 费电', en: 'Overkill · Power hungry' },
    },
    esp32: {
      cpu: { zh: '2× 240 MHz Xtensa（刚好）', en: '2× 240 MHz Xtensa (Just right)' },
      ram: { zh: '520 KB SRAM', en: '520 KB SRAM' },
      os: { zh: '轻量实时程序（<0.1s）', en: 'Instant bare-metal / RTOS (<0.1s)' },
      power: { zh: '10 µA 休眠 / 0.5 W 活跃', en: '10 µA Deep Sleep / 0.5 W active' },
      fit: { zh: '推荐 · 超长续航', en: 'Best Fit · Long battery' },
    },
  },
  desktopAndWeb: {
    id: 'desktopAndWeb',
    label: { zh: '桌面编程 + 建站', en: 'Desktop Coding + Web' },
    winner: 'sbc',
    summary: {
      zh: '接显示器写 Python、开浏览器并同时托管博客网站，需要完整 Linux、大内存和 HDMI，树莓派轻松搞定！',
      en: 'Coding on a monitor, running a browser, and hosting a website all at once requires Linux, GB RAM, and HDMI—Raspberry Pi wins easily.',
    },
    rpi: {
      cpu: { zh: '4× 2.4 GHz 四核并行', en: '4× 2.4 GHz quad-core parallel' },
      ram: { zh: '8 GB LPDDR4X', en: '8 GB LPDDR4X' },
      os: { zh: 'Raspberry Pi OS 桌面', en: 'Raspberry Pi OS Desktop' },
      power: { zh: '约 4.5 W（USB-C 供电）', en: '~4.5 W (USB-C wall power)' },
      fit: { zh: '推荐 · 完整小电脑', en: 'Best Fit · Full mini PC' },
    },
    esp32: {
      cpu: { zh: '2× 240 MHz', en: '2× 240 MHz' },
      ram: { zh: '520 KB（无法跑桌面）', en: '520 KB (cannot run desktop)' },
      os: { zh: '无 HDMI / 无桌面 OS', en: 'No HDMI / no desktop OS' },
      power: { zh: '约 0.5 W', en: '~0.5 W' },
      fit: { zh: '无法胜任桌面环境', en: 'Cannot run desktop OS' },
    },
  },
  cameraVision: {
    id: 'cameraVision',
    label: { zh: '摄像头 AI 视觉识别', en: 'Camera AI Vision' },
    winner: 'sbc',
    summary: {
      zh: '实时处理 1080p 画面并运行视觉识别模型，需要 CSI 高速接口、VideoCore VII GPU 与 GB 级内存，必须选树莓派这类 SBC。',
      en: 'Real-time 1080p video + neural object detection needs MIPI CSI-2 bandwidth, VideoCore VII GPU, and GB-class RAM—made for Raspberry Pi.',
    },
    rpi: {
      cpu: { zh: '4× ARM + VideoCore VII GPU', en: '4× ARM + VideoCore VII GPU' },
      ram: { zh: '8 GB（轻松装 AI 模型）', en: '8 GB (fits AI vision models)' },
      os: { zh: 'Linux + Python OpenCV/AI', en: 'Linux + Python OpenCV/AI' },
      power: { zh: '约 6.2 W', en: '~6.2 W' },
      fit: { zh: '推荐 · 流畅视觉 AI', en: 'Best Fit · Smooth AI' },
    },
    esp32: {
      cpu: { zh: '算力有限（低帧率）', en: 'Limited compute (low FPS)' },
      ram: { zh: '520 KB（装不下大模型）', en: '520 KB (too small for models)' },
      os: { zh: '仅支持极简拍照/微型模型', en: 'Basic snapshots / tinyML only' },
      power: { zh: '约 0.6 W', en: '~0.6 W' },
      fit: { zh: '仅适合极简低分辨率', en: 'Only tiny low-res tasks' },
    },
  },
  realtimeMotor: {
    id: 'realtimeMotor',
    label: { zh: '微秒级精准控电机', en: 'Microsecond Motor Control' },
    winner: 'mcu',
    summary: {
      zh: '需要微秒级确定性 PWM 与实时闭环，Linux 多任务调度会有抖动；ESP32 硬件定时器与无系统延迟更稳！',
      en: 'Strict microsecond PWM timing hates Linux scheduler jitter; ESP32 hardware timers deliver deterministic real-time control.',
    },
    rpi: {
      cpu: { zh: '4× 2.4 GHz（高算力）', en: '4× 2.4 GHz (high compute)' },
      ram: { zh: '8 GB LPDDR4X', en: '8 GB LPDDR4X' },
      os: { zh: 'Linux 非硬实时调度', en: 'Linux (non-hard-realtime)' },
      power: { zh: '约 3.8 W', en: '~3.8 W' },
      fit: { zh: '适合做上层大脑决策', en: 'Better as high-level brain' },
    },
    esp32: {
      cpu: { zh: '硬件 PWM + 实时中断', en: 'Hardware PWM + fast ISR' },
      ram: { zh: '520 KB SRAM', en: '520 KB SRAM' },
      os: { zh: '硬实时控制 · 零抖动', en: 'Deterministic · zero jitter' },
      power: { zh: '约 0.4 W', en: '~0.4 W' },
      fit: { zh: '推荐 · 实时运动执行', en: 'Best Fit · Real-time actuator' },
    },
  },
};

export const DEMO_STEPS = [
  {
    id: 'overview',
    tab: 'parts',
    cam: 'overview',
    title: {
      zh: '① 认识树莓派：信用卡大小的真电脑',
      en: '1. Meet Raspberry Pi: Credit-Card Computer',
    },
    what: {
      zh: '眼前是一块标准树莓派单板计算机（SBC），连接着 HDMI 显示器、CSI 摄像头、40-pin 红绿灯小板与千兆网口路由。',
      en: 'This is a Raspberry Pi single-board computer (SBC) wired to an HDMI monitor, CSI camera, 40-pin LED breakout, and Gigabit router.',
    },
    how: {
      zh: '拖动旋转 3D 实验台，点击任意芯片或外设查看它的分工，或点「下一步」透视核心芯片。',
      en: 'Drag to orbit the 3D workbench and click any chip or peripheral, or press Next to X-Ray the main SoC.',
    },
    apply: (s) => ({
      ...s,
      xray: false,
      selectedPart: 'soc',
      pinFilter: 'all',
      bootStage: 4,
      tasks: { desktop: true, pythonGpio: false, cameraAi: false, webServer: false },
    }),
  },
  {
    id: 'xray',
    tab: 'parts',
    cam: 'soc',
    title: {
      zh: '② 芯片透视：四核 ARM SoC 与 8 GB 内存',
      en: '2. Chip X-Ray: Quad-Core ARM SoC & 8 GB RAM',
    },
    what: {
      zh: '掀开金属散热盖，可以看到 4 个独立的 64 位 ARM 核心、VideoCore GPU，以及旁边 8 GB LPDDR4X 高速内存。',
      en: 'Lifting the aluminum heatspreader reveals 4 independent 64-bit ARM cores, the VideoCore GPU, and 8 GB LPDDR4X RAM beside it.',
    },
    how: {
      zh: '留意 4 根彩色负载发光柱如何随任务跳动；随时点击顶部「芯片透视」按钮开关透视模式。',
      en: 'Watch the 4 glowing load bars react to workloads; toggle the top Chip X-Ray button anytime.',
    },
    apply: (s) => ({
      ...s,
      xray: true,
      selectedPart: 'soc',
      bootStage: 4,
      tasks: { desktop: true, pythonGpio: true, cameraAi: false, webServer: false },
    }),
  },
  {
    id: 'boot',
    tab: 'linux',
    cam: 'ports',
    title: {
      zh: '③ Linux 启动流程：从 MicroSD 到桌面',
      en: '3. Linux Boot Sequence: MicroSD to Desktop',
    },
    what: {
      zh: '与单片机通电即跑不同，树莓派要依次经过 Bootloader、读取 MicroSD、加载 Linux 内核，最后点亮图形桌面。',
      en: 'Unlike instant-on microcontrollers, Raspberry Pi runs EEPROM Bootloader → MicroSD → Linux kernel → desktop.',
    },
    how: {
      zh: '看向左后方 HDMI 显示器里的实时启动日志！在右侧「Linux 多任务」页可逐阶段体验开机过程。',
      en: 'Watch the live boot log on the 3D HDMI monitor! Use the Linux Multitasking tab to step through each boot stage.',
    },
    apply: (s) => ({
      ...s,
      xray: false,
      selectedPart: 'sd',
      bootStage: 2,
      tasks: { desktop: true, pythonGpio: false, cameraAi: false, webServer: false },
    }),
  },
  {
    id: 'multitask',
    tab: 'linux',
    cam: 'gpio',
    title: {
      zh: '④ 四核多任务与外设协同',
      en: '4. Quad-Core Multitasking & Peripherals',
    },
    what: {
      zh: 'Linux 调度器把 Python GPIO 红绿灯、CSI 摄像头 AI 识别和千兆网页服务器同时分配给 4 个 ARM 核心并行运转！',
      en: 'Linux schedules Python GPIO traffic lights, CSI Camera AI, and a Gigabit web server simultaneously across all 4 cores!',
    },
    how: {
      zh: '观察摄像头红灯、40-pin 红绿灯小板、网口数据包和 HDMI 监控曲线如何同步跃动；你可以自由开关每个任务。',
      en: 'Watch the camera LED, 40-pin traffic lights, Ethernet packets, and HDMI graphs pulse together; toggle tasks freely.',
    },
    apply: (s) => ({
      ...s,
      xray: true,
      selectedPart: 'gpio',
      pinFilter: 'gpio',
      bootStage: 4,
      tasks: { desktop: true, pythonGpio: true, cameraAi: true, webServer: true },
    }),
  },
  {
    id: 'compare',
    tab: 'compare',
    cam: 'overview',
    title: {
      zh: '⑤ 树莓派 vs 单片机（ESP32）：怎么选？',
      en: '5. Raspberry Pi vs ESP32: Which to Pick?',
    },
    what: {
      zh: '树莓派是全能“迷你电脑”（GHz 四核、GB 内存、完整 Linux），ESP32 是省电“敏捷执行器”（微安休眠、微秒实时）。',
      en: 'Raspberry Pi is a versatile mini-PC (GHz quad-core, GB RAM, Linux); ESP32 is an ultra-low-power real-time MCU.',
    },
    how: {
      zh: '在右侧切换 4 种真实项目场景，看看何时该用树莓派、何时该用 ESP32，或者让它们强强联手！',
      en: 'Switch between 4 real-world project scenarios on the right to see when to pick Pi, ESP32, or both together!',
    },
    apply: (s) => ({
      ...s,
      xray: false,
      selectedPart: 'soc',
      bootStage: 4,
      compareScenario: 'cameraVision',
      tasks: { desktop: true, pythonGpio: true, cameraAi: true, webServer: false },
    }),
  },
];

export function createInitialState() {
  return {
    tab: 'parts', // 'parts' | 'linux' | 'compare'
    cam: 'overview', // 'overview' | 'soc' | 'gpio' | 'ports'
    xray: false,
    selectedPart: 'soc',
    pinFilter: 'all',
    bootStage: 4, // 0..4, starts booted to desktop so 3D HDMI & buses look alive immediately
    tasks: {
      desktop: true,
      pythonGpio: true,
      cameraAi: false,
      webServer: false,
    },
    compareScenario: 'batterySensor',
  };
}

export function getBootProgress(stage) {
  const clamped = Math.max(0, Math.min(4, Math.round(Number(stage) || 0)));
  return Math.round((clamped / 4) * 100);
}

export function getScenarioComparison(scenarioId) {
  return COMPARE_SCENARIOS[scenarioId] || COMPARE_SCENARIOS.batterySensor;
}

export function computeSystemMetrics(state) {
  const stage = Math.max(0, Math.min(4, Math.round(Number(state.bootStage) || 0)));
  const isBooted = stage === 4;

  const coreLoads = [0, 0, 0, 0];
  let ramUsedMb = 0;
  let gpuLoad = 0;
  let powerWatts = 0.25; // standby PMIC draw
  const activeBuses = new Set();

  if (stage === 1) {
    coreLoads[0] = 28;
    ramUsedMb = 128;
    gpuLoad = 12;
    powerWatts = 1.9;
    activeBuses.add('cpu-ram');
    activeBuses.add('soc-hdmi');
  } else if (stage === 2) {
    coreLoads[0] = 42;
    coreLoads[1] = 18;
    ramUsedMb = 360;
    gpuLoad = 15;
    powerWatts = 2.4;
    activeBuses.add('sd-soc');
    activeBuses.add('cpu-ram');
    activeBuses.add('soc-hdmi');
  } else if (stage === 3) {
    coreLoads[0] = 56;
    coreLoads[1] = 48;
    coreLoads[2] = 42;
    coreLoads[3] = 38;
    ramUsedMb = 620;
    gpuLoad = 20;
    powerWatts = 3.1;
    activeBuses.add('sd-soc');
    activeBuses.add('cpu-ram');
    activeBuses.add('soc-hdmi');
    activeBuses.add('soc-net');
  } else if (stage === 4) {
    // Base Linux OS footprint
    coreLoads[0] = 6;
    coreLoads[1] = 5;
    coreLoads[2] = 4;
    coreLoads[3] = 4;
    ramUsedMb = 480;
    gpuLoad = 6;
    powerWatts = 2.6;
    activeBuses.add('cpu-ram');

    const tasks = state.tasks || {};
    for (const [id, task] of Object.entries(TASKS)) {
      if (!tasks[id]) continue;
      for (let i = 0; i < 4; i++) {
        coreLoads[i] = Math.min(99, coreLoads[i] + task.coreProfile[i]);
      }
      ramUsedMb += task.ramMb;
      gpuLoad = Math.min(98, gpuLoad + task.gpuPct);
      powerWatts += task.watts;

      if (id === 'desktop') activeBuses.add('soc-hdmi');
      if (id === 'pythonGpio') activeBuses.add('soc-gpio');
      if (id === 'cameraAi') {
        activeBuses.add('cam-soc');
        activeBuses.add('soc-hdmi');
      }
      if (id === 'webServer') activeBuses.add('soc-net');
    }
  }

  const avgCpu = Math.round((coreLoads[0] + coreLoads[1] + coreLoads[2] + coreLoads[3]) / 4);
  const ramPct = Math.min(100, Math.round((ramUsedMb / RAM_TOTAL_MB) * 100));
  const tempC = Math.round((stage === 0 ? 28 : 37 + powerWatts * 3.8 + avgCpu * 0.12) * 10) / 10;
  const tasks = state.tasks || {};

  return {
    bootStage: stage,
    bootProgress: getBootProgress(stage),
    isBooted,
    coreLoads,
    avgCpu,
    ramUsedMb,
    ramTotalMb: RAM_TOTAL_MB,
    ramPct,
    gpuLoad,
    powerWatts: Math.round(powerWatts * 10) / 10,
    tempC,
    activeBuses: Array.from(activeBuses),
    gpioActive: isBooted && !!tasks.pythonGpio,
    cameraActive: isBooted && !!tasks.cameraAi,
    webActive: isBooted && !!tasks.webServer,
    desktopActive: isBooted && !!tasks.desktop,
    netPacketsPerSec: isBooted && tasks.webServer ? 128 : (stage === 3 ? 24 : 0),
  };
}
