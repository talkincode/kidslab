# sensor-lab 知识断言

## 适用范围
- 面向小学高年级与初中生（G4–G9）的物联网传感与模数转换入门：通过 3D 物联网传感信号链实验台直观展示「物理量激励 → 传感器敏感元件转换 → 模拟电压调理 → ADC 模数转换 → MCU 阈值决策与执行器联动」的完整闭环。
- 覆盖：光敏电阻（LDR）、NTC 热敏电阻、超声波测距（HC-SR04）、金属氧化物 VOC 气体传感器（MOX/SnO₂）、MEMS 电容式加速度/倾角传感器、4/8/12-bit ADC 量化与滤波、以及智能阈值执行器联动。

- 视觉呈现：实验台放在木桌上，台面为深色防静电垫，工位使用丝印编号的亚克力底座，旁边摆放镊子、表笔和烙铁架。五种传感器按真实模块外观建模：光敏 LDR 模块（蓝色 PCB、5mm 陶瓷光敏片与橙色蛇形 CdS 纹路、LM393、蓝色可调电位器、贴片 LED、镀金排针）、NTC 热敏模块（黑色水滴形热敏头与两根引脚）、HC-SR04 超声波模块（蓝色 PCB、两个带金属网罩的银色探头、晶振、4 针排针）、MQ-135 VOC 模块（不锈钢网罩、双层顶网、橙色电木底座）、GY-521 MPU6050 模块（蓝紫色 PCB、QFN 芯片）。ADC 为紫色 ADS1115 模块，旁边的 0.96 寸 OLED 显示波形与读数；执行器为金属小台灯、4010 风扇、轻触开关与红色警示灯。激励台灯为金属台灯，光照以光锥表示；信号沿杜邦线以细小光点流动。透视功能仍可掀开各传感器外壳观察内部结构。外观服务于教学，模块比例参照实物但不作为尺寸测量依据。

## 知识断言
- [F1] 光敏电阻（LDR）基于光电导效应：硫化镉（CdS）等半导体在无光时自由载流子少、电阻高（数十至数百 kΩ）；光照强度（Lux）增大时，光子激发更多自由载流子，电阻显著下降，在串联分压电路中输出电压随光照增强而升高。[S1] [S2]
- [F2] NTC（Negative Temperature Coefficient）热敏电阻多由金属氧化物陶瓷烧结而成，温度升高时热激发载流子浓度按指数增长，电阻率呈非线性下降，常用 Beta 参数方程 R(T) = R0 * exp(B * (1/T - 1/T0))（T 为开尔文温度）描述。[S3] [S4]
- [F3] 超声波测距模块（如 HC-SR04）以约 40 kHz 发射声波脉冲并接收障碍物回波；在 20 °C 干燥空气中声速约为 v ≈ 343 m/s，往返路程为 2d，因此障碍物距离满足 d = v × t / 2。[S5] [S6]
- [F4] 金属氧化物（MOX / SnO₂）气体传感器通过约 200–400 °C 的微型加热器激活二氧化锡敏感层：空气中氧分子吸附在表面捕获传导电子使电阻升高；当挥发性有机物（VOC）气体分子到达表面并与吸附氧反应时，电子释放回导带，敏感层电导率上升、电阻下降。[S7] [S8]
- [F5] MEMS 电容式加速度计与倾角传感器在硅片上微加工出弹簧悬吊的质量块（proof mass）与梳齿状差分电极；芯片倾斜时，重力分量 a_x = g * sin(θ) 拉动质量块相对固定梳齿发生微米级位移，改变极板间距并产生差分电容变化 ΔC。[S9] [S10]
- [F6] N 位模数转换器（ADC）将 0 至 V_ref 的连续模拟电压划分为 2^N 个离散编码（0 到 2^N - 1）：4-bit 为 16 级、8-bit 为 256 级、12-bit 为 4096 级；最小电压步长（1 LSB）约为 V_ref / (2^N - 1)（3.3 V 下 4-bit 约 220 mV，8-bit 约 12.9 mV，12-bit 约 0.81 mV）。[S11] [S12]
- [F7] 真实传感器模拟输出常伴随环境与热噪声，滑动平均或低通滤波可平滑抖动；微控制器（MCU）将量化后的数字读数与设定阈值比对，自动驱动照明灯、蜂鸣警示灯、排风散热扇等执行器完成感知—计算—执行闭环。[S13]

## 来源
- [S1] Wikipedia — Photoresistor: https://en.wikipedia.org/wiki/Photoresistor
- [S2] All About Circuits — Photoconductive Cells: https://www.allaboutcircuits.com/textbook/semiconductors/chpt-3/photoconductive-cells/
- [S3] Wikipedia — Thermistor: https://en.wikipedia.org/wiki/Thermistor
- [S4] Texas Instruments — NTC Thermistors Application Note (SBAA331): https://www.ti.com/lit/an/sbaa331/sbaa331.pdf
- [S5] Wikipedia — Speed of sound: https://en.wikipedia.org/wiki/Speed_of_sound
- [S6] SparkFun — HC-SR04 Ultrasonic Sensor Datasheet: https://cdn.sparkfun.com/datasheets/Sensors/Proximity/HCSR04.pdf
- [S7] Wikipedia — Gas detector (MOS/MOX sensors): https://en.wikipedia.org/wiki/Gas_detector
- [S8] Sensirion — Metal-Oxide (MOX) Gas Sensors: https://sensirion.com/products/sensor-innovation/mox-gas-sensors/
- [S9] Analog Devices — MEMS Accelerometers Technical Overview: https://www.analog.com/en/resources/technical-articles/mems-accelerometers.html
- [S10] Wikipedia — Accelerometer: https://en.wikipedia.org/wiki/Accelerometer
- [S11] Wikipedia — Analog-to-digital converter: https://en.wikipedia.org/wiki/Analog-to-digital_converter
- [S12] Analog Devices — MT-001 Tutorial (ADC Quantization & LSB): https://www.analog.com/media/en/training-seminars/tutorials/MT-001.pdf
- [S13] Wikipedia — Control theory (Closed-loop controller): https://en.wikipedia.org/wiki/Control_theory
