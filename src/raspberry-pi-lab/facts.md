# raspberry-pi-lab 知识断言

## 适用范围
- 面向小学高年级至初中（G4–G9）的单板计算机与 Linux 硬件入门：通过可交互的 3D 树莓派（Raspberry Pi 5 / 4B 经典形态）创客工作台，直观理解单板机核心架构、Linux 四阶段启动、四核多任务调度与外设总线。
- 覆盖：Broadcom 四核 64 位 ARM Cortex SoC（CPU + VideoCore GPU + 内存控制器）、LPDDR4X 8 GB 高速板载内存、RP1 I/O 控制器与千兆以太网/USB 3.0 接口、MicroSD 系统盘与四阶段 Linux 启动流程、Linux 抢占式多任务调度、40-pin 3.3 V GPIO 排针与 I²C/SPI/UART 协议、双 Micro-HDMI 与 MIPI CSI-2 摄像头接口，以及单板机（SBC）与微控制器（MCU，如 ESP32）的选型对比。
- 教学简化：3D 模型中掀开金属散热盖（IHS）后显示的四核负载柱与 GPU/内存发光块用于直观表达实时调度与总线流动，并非微米级真实晶圆显微排布；功耗、温度与四核负载数值按 Raspberry Pi 官方文档典型量级建模。

- 视觉呈现：树莓派主板按约 85×56 mm 的长宽比例建模，四角保留安装孔；绿色阻焊下可见铜走线与过孔，丝印标出部分 GPIO 名称，板侧露出 FR4 基材色。这些是教学用的程序化外观，不是某块实物板的逐点扫描。面包板补了孔阵、中间凹槽和红蓝电源轨；摄像头模块改为小绿板加方形镜头座和排线；显示器改为窄边框加底座；CPU 到内存的数据改成沿板面流动的细光点；选中提示改为元件周围的方形描边；排针在软件渲染下保持镀金色。

## 知识断言
- [F1] Raspberry Pi 4B / 5 的标准主板尺寸约为 85 mm × 56 mm，在一块 PCB 上集成四核 64 位 ARM 处理器、GB 级高速内存、图形核心、无线通信与桌面级 I/O 接口，是一台可运行完整操作系统的单板计算机（SBC）。[S1]
- [F2] Raspberry Pi 5 搭载 Broadcom BCM2712 片上系统（四核 64 位 Arm Cortex-A76，主频 2.4 GHz，集成 VideoCore VII GPU）；Raspberry Pi 4B 搭载 BCM2711（四核 Cortex-A72，集成 VideoCore VI GPU）。[S2] [S3]
- [F3] Raspberry Pi 5 / 4B 配备 2 GB / 4 GB / 8 GB（Pi 5 另有 16 GB）LPDDR4X 板载内存，用于存放运行中的 Linux 内核、图形桌面与并发应用程序，容量比常见单片机的数百 KB SRAM 大上万倍。[S3]
- [F4] Raspberry Pi 5 采用自研 RP1 南桥 I/O 控制器，通过 PCIe 与主 SoC 连接，集中管理双 USB 3.0、双 USB 2.0、千兆以太网、CSI/DSI 摄像头显示接口及 40-pin GPIO。[S4]
- [F5] 树莓派上电后先由板载 SPI EEPROM 中的 Bootloader 完成硬件与内存自检，再读取 MicroSD 卡引导分区中的配置文件、设备树（DTB）与 Linux 内核镜像，随后挂载根文件系统并启动 Raspberry Pi OS 桌面与用户服务。[S1] [S5]
- [F6] 运行在树莓派上的 Linux 内核采用抢占式多任务调度，可将 Python GPIO 控制脚本、CSI 摄像头 AI 识别、HTTP 网页服务器与 HDMI 桌面渲染等并发进程动态分配到 4 个 ARM 核心并行执行。[S5]
- [F7] 树莓派 40-pin 彩色编码 GPIO 排针包含 5 V、3.3 V 电源与 GND 地线，以及 28 个可编程数字 GPIO 引脚，支持 I²C（GPIO 2/3）、SPI（GPIO 7–11）、UART（GPIO 14/15）与 PWM；所有逻辑引脚工作在 3.3 V，不可直接接入 5 V 信号。[S1]
- [F8] 树莓派提供双 micro-HDMI 高清显示输出（支持双 4K 60fps）、MIPI CSI-2 扁平软排线摄像头接口、千兆以太网 RJ45 网口、双频 Wi-Fi 与蓝牙，以及 USB-C 5 V 直流供电。[S1] [S6]
- [F9] 单板机（SBC，如树莓派）拥有 GHz 四核 CPU、GB 级内存与完整 Linux，适合桌面编程、视觉 AI 与 Web 服务，典型功耗约 3–8 W；微控制器（MCU，如 ESP32）主频约 240 MHz、SRAM 约 520 KB，毫秒级启动、硬实时且 Deep Sleep 功耗约 10 µA，更适合电池传感节点与实时控制。[S1] [S7]

## 来源
- [S1] Raspberry Pi Documentation — Raspberry Pi hardware（GPIO、Boot sequence、Power Supply）：https://www.raspberrypi.com/documentation/computers/raspberry-pi.html
- [S2] Raspberry Pi Documentation — Processors（BCM2711 / BCM2712）：https://www.raspberrypi.com/documentation/computers/processors.html
- [S3] Raspberry Pi 5 Product Brief：https://datasheets.raspberrypi.com/rpi5/raspberry-pi-5-product-brief.pdf
- [S4] Raspberry Pi Documentation — Raspberry Pi 5（RP1 I/O Controller）：https://www.raspberrypi.com/documentation/computers/raspberry-pi-5.html
- [S5] Raspberry Pi Documentation — Raspberry Pi OS：https://www.raspberrypi.com/documentation/computers/os.html
- [S6] Raspberry Pi Documentation — Camera Software & CSI-2：https://www.raspberrypi.com/documentation/computers/camera_software.html
- [S7] Espressif Systems — ESP32 Series Datasheet：https://www.espressif.com/sites/default/files/documentation/esp32_datasheet_en.pdf
