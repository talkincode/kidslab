# solar-explorer 知识断言

## 适用范围

- 课件是一台教学用 3D 太阳系仪：八大行星在黄道面内沿**圆形轨道**绕太阳运动，半径取 JPL 半长轴 a，角度从 J2000 平黄经 L₀ 起按开普勒第三定律给出的平均角速度匀速推进；不模拟轨道偏心率、轨道倾角、近日点进动和行星间摄动，因此行星位置只是“今天大致在哪个方向”的近似，不能当作星历使用。
- 显示映射（不改变档案数值）：日心距离按 r = 12 + 24·√a（场景单位）压缩；“观赏比例”下行星球半径 ∝ (D/D⊕)^0.55，“真实大小”下八大行星之间严格按直径比例；太阳在两种模式下都不按比例（真实直径约为地球的 109 倍，画面会注明）；月球轨道半径同样压缩；行星自转和月球绕地的屏幕速度做了平滑缩放，只保留快慢次序与顺/逆向。
- 时间流速四档：暂停、每秒 4 天、每秒 20 天、每秒 100 天；同一档位下各行星的角速度之比与真实公转角速度之比一致。
- 行星纹理、光环图案、星空与银河带、小行星带都是程序化教学视觉，不是望远镜影像；不显示木星、海王星极暗的光环，土星光环分区只是示意。
- 不覆盖：矮行星（冥王星等）、彗星、卫星（月球除外）、日食月食、真实阴影与光行时。

## 知识断言

- [F1] 绕太阳运行的天体满足开普勒第三定律：以年为周期单位、以天文单位（AU）为半长轴单位时近似有 T² = a³，即 T = a^1.5；课件据此计算每颗行星的平均角速度 n = 360°/T。[S1] [S3]
- [F2] 用 JPL 半长轴代入 T = a^1.5 得到的周期与 NASA 事实表中的恒星公转周期相差不到 1%（如木星 a = 5.203 AU → 11.87 年，事实表 4331 天 ≈ 11.86 年）；课件档案同时显示事实表周期和“开普勒算出”的周期。[S1] [S2]
- [F3] 行星离太阳越远，公转周期越长、绕日速度越慢：水星约 88 天一圈、平均 47.4 km/s；海王星约 165 年一圈、约 5.4 km/s。[S2]
- [F4] 档案数值（日距、直径、公转周期、自转周期、卫星数、平均温度、自转轴倾角、绕日平均速度）取自 NASA NSSDCA 行星事实表；1 AU = 149,597,870.7 km（IAU 2012 定义），课件据此把 a 换算成公里。负自转周期表示逆向自转（金星、天王星）。[S2] [S4]
- [F5] 卫星数采用 NSSDCA 事实表当前数值：地球 1、火星 2、木星 95、土星 274、天王星 28、海王星 16，水星和金星没有卫星；卫星数会随新发现更新。[S2]
- [F6] 木星直径约 142,984 km，约为地球（12,756 km）的 11.2 倍，体积约为地球的 1321 倍（“1300 多倍”）；土星直径约为地球的 9.4 倍。[S2] [S5]
- [F7] 太阳平均半径约 695,700 km，约为地球的 109 倍；太阳占太阳系总质量约 99.8%；光球层（太阳“表面”）温度约 5,500 °C；恒星自转周期约 609 小时（约 25.4 天）。[S6] [S7]
- [F8] 水星白天最高可达约 430 °C，没有大气保温，夜里可降到约 −180 °C；它离太阳最近却不是最热的行星。[S8]
- [F9] 金星平均温度约 464 °C，是最热的行星；金星逆向自转，一个自转（243 个地球日）比一个金星年（约 225 天）还长。[S2] [S9]
- [F10] 地球是目前唯一已知有生命的星球；月球直径约 3,475 km（约为地球的 0.27 倍），绕地球一圈约 27.3 天。[S2] [S10]
- [F11] 火星表面看起来是红色，是因为土壤里的铁矿物被氧化（生锈）；奥林匹斯山是太阳系中最大的火山。[S11]
- [F12] 木星的大红斑是一场比地球还大的巨型风暴，已经持续了数百年。[S12]
- [F13] 土星光环的颗粒大多是从尘埃大小的冰粒到房子大小的冰块与岩石；土星是太阳系中唯一平均密度小于水的行星（687 kg/m³）。[S2] [S13]
- [F14] 天王星自转轴相对轨道面倾斜约 98°（事实表 97.8°），看起来像侧躺着、沿轨道滚动的球。[S2] [S14]
- [F15] 海王星上冰冻甲烷云被超过 2,000 km/h 的风吹动。[S15]
- [F16] 大多数小行星在火星与木星之间的主小行星带内绕太阳运行；课件把小行星带画在约 2.1–3.3 AU 之间，这是示意范围，带内的岩块数量、大小和间距都是程序化视觉。[S16]
- [F17] 行星本身不发光，被太阳照亮的一侧是白天、背向太阳的一侧是黑夜；课件只用位于太阳中心的点光源照明，因此昼夜分界随行星绕日方向变化。[S1]

## 来源

- [S1] OpenStax：《Astronomy 2e》3.1 The Laws of Planetary Motion；https://openstax.org/books/astronomy-2e/pages/3-1-the-laws-of-planetary-motion
- [S2] NASA NSSDCA：《Planetary Fact Sheet - Metric》；https://nssdc.gsfc.nasa.gov/planetary/factsheet/
- [S3] NASA/JPL Solar System Dynamics：《Approximate Positions of the Planets》Table 1（J2000 半长轴 a 与平黄经 L）；https://ssd.jpl.nasa.gov/planets/approx_pos.html
- [S4] IAU 2012 Resolution B2：《Re-definition of the astronomical unit of length》；https://www.iau.org/static/resolutions/IAU2012_English.pdf
- [S5] NASA NSSDCA：《Jupiter Fact Sheet》（Volume ratio Jupiter/Earth 1321.33）；https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupiterfact.html
- [S6] NASA NSSDCA：《Sun Fact Sheet》（Volumetric mean radius 695,700 km，Ratio 109.2；Sidereal rotation period 609.12 h）；https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html
- [S7] NASA Science：《Sun: Facts》（99.8% of the solar system's mass；photosphere 5,500 °C）；https://science.nasa.gov/sun/facts/
- [S8] NASA Science：《Mercury: Facts》；https://science.nasa.gov/mercury/facts/
- [S9] NASA Science：《Venus: Facts》；https://science.nasa.gov/venus/facts/
- [S10] NASA Science：《Earth: Facts》；https://science.nasa.gov/earth/facts/
- [S11] NASA Science：《Mars: Facts》；https://science.nasa.gov/mars/facts/
- [S12] NASA Science：《Jupiter: Facts》；https://science.nasa.gov/jupiter/facts/
- [S13] NASA Science：《Saturn: Facts》；https://science.nasa.gov/saturn/facts/
- [S14] NASA Science：《Uranus: Facts》；https://science.nasa.gov/uranus/facts/
- [S15] NASA Science：《Neptune: Facts》；https://science.nasa.gov/neptune/facts/
- [S16] NASA Science：《Asteroids: Facts》；https://science.nasa.gov/solar-system/asteroids/facts/
