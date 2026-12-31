# esp32-lab 知识断言

## 适用范围
- 面向小学高年级至初中（G4–G9）的嵌入式与物联网硬件入门：通过可交互的 3D ESP32-DevKit 工作台，直观理解微控制器内部架构、GPIO 外设信号、Wi-Fi 无线通信与低功耗休眠原理。
- 覆盖：ESP32 双核 Xtensa LX6 处理器分工（无线协议栈与用户应用）；片上 SRAM 与外部 QSPI Flash 存储分工；2.4 GHz Wi-Fi / BLE 射频收发与 PCB 蛇形天线；3.3V 逻辑电平与电源稳压；GPIO 外设复用（ADC 模拟采样、PWM 脉宽调制、I2C、SPI、UART）；Active 联网模式与 Deep Sleep 深度休眠模式的功耗对比。
- 教学简化：3D 模型中金属屏蔽罩内部芯片布局为教学可视化排布，并非真实封装的微米级晶圆显微结构；无线电波环与飞向云端的数据包动画用于直观表达射频通信过程，不代表真实电磁波传播速度或协议帧字节结构；功耗数值采用 Espressif 官方数据手册典型量级（活跃 Wi-Fi 发包约 160 mA，Deep Sleep 约 10 µA），电池续航估算按理想容量比计算，未计入电池自放电与外围电路漏电。

- 视觉呈现：ESP32-DevKitC 按约 55×28 mm 的长宽比例建模，板厚按约 1.6 mm 比例；黑色阻焊下可见铜走线与过孔，丝印标出引脚名，焊盘为沉金外观，板侧露出 FR4 基材色。这些是教学用的程序化外观，不是某块实物板的逐点扫描。配件改为写实表达：云端用远处笔记本上的仪表盘，路由器为磨砂塑料外壳并带散热孔、指示灯和天线关节，传感器小板为蓝色 PCB 加白色 DHT22 格栅外壳，连线为较细的杜邦线并自然下垂；元件标签从上方引出，引线不横穿板面。

## 知识断言
- [F1] ESP32 集成双核 32 位 Xtensa LX6 微处理器，主频最高可达 240 MHz，可将无线协议栈任务（如 Wi-Fi/BLE）与用户传感器控制任务分配到不同核心并行处理。[S1] [S2]
- [F2] ESP32 片上集成 520 KB SRAM 用于程序运行时的变量与堆栈存储，常见 ESP-WROOM-32 模组外挂 4 MB QSPI Flash 用于掉电后仍保留固件程序与只读数据。[S1] [S2]
- [F3] ESP32 内置 2.4 GHz Wi-Fi（IEEE 802.11 b/g/n）与蓝牙/低功耗蓝牙（Bluetooth / BLE）射频收发模块；ESP-WROOM-32 模组前端集成 PCB 蛇形微带天线，用于收发 2.4 GHz 无线电磁波信号。[S1] [S2]
- [F4] ESP32 的核心工作电压与 GPIO 逻辑电平均为 3.3 V（工作范围 2.3 V–3.6 V）；开发板通过板载稳压芯片（如 AMS1117-3.3）将 USB 接口输入的 5 V 电压降压为稳定的 3.3 V 供给芯片，并通过 USB 转串口桥接芯片（如 CP2102）与电脑通信和烧录程序。[S1] [S3]
- [F5] ESP32 拥有丰富的可复用 GPIO 引脚，通过内部外设信号矩阵支持 ADC（12 位模数转换，数值范围 0–4095）、PWM（脉宽调制，通过调节占空比控制 LED 亮度或电机转速）以及 I2C、SPI、UART 等数字通信总线。[S1] [S4]
- [F6] PWM（脉宽调制）通过快速切换高电平与低电平并改变高电平所占时间比例（占空比 0%–100%）来等效调节平均输出电压与功率；ADC（模数转换器）则将传感器输出的连续模拟电压采样量化为离散的数字量供 CPU 计算。[S1] [S4]
- [F7] ESP32 支持多种低功耗模式：Wi-Fi 活跃发射时典型工作电流在百毫安量级（约 160–240 mA），而进入 Deep Sleep 深度休眠后，主 CPU、大部分 SRAM 与 Wi-Fi/BLE 射频关闭，仅保留 RTC 控制器与唤醒源，典型电流可降至约 10 µA（相差约四个数量级），极大延长电池供电物联网节点的续航时间。[S1] [S5]

## 来源
- [S1] Espressif Systems. ESP32 Series Datasheet（官方数据手册）：https://www.espressif.com/sites/default/files/documentation/esp32_datasheet_en.pdf
- [S2] Espressif Systems. ESP32-WROOM-32 Datasheet（模组数据手册，含 4 MB Flash、PCB 天线与电气参数）：https://www.espressif.com/sites/default/files/documentation/esp32-wroom-32_datasheet_en.pdf
- [S3] Espressif Systems. ESP32-DevKitC V4 Getting Started Guide（开发板电源稳压、USB-UART 桥接与引脚定义）：https://docs.espressif.com/projects/esp-idf/en/latest/esp32/hw-reference/esp32/get-started-devkitc.html
- [S4] Espressif Systems. ESP-IDF Programming Guide — Peripherals API（GPIO、LEDC PWM、ADC、I2C、SPI、UART）：https://docs.espressif.com/projects/esp-idf/en/latest/esp32/api-reference/peripherals/index.html
- [S5] Espressif Systems. ESP-IDF Programming Guide — Sleep Modes（Active / Modem Sleep / Light Sleep / Deep Sleep）：https://docs.espressif.com/projects/esp-idf/en/latest/esp32/api-reference/system/sleep_modes.html
