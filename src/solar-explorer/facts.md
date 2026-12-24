# solar-explorer 知识断言

## 适用范围

- 课件是一台教学用 3D 太阳系仪：八大行星沿**开普勒椭圆轨道**绕太阳运动，轨道按 JPL 近似根数放置——半长轴 a、偏心率 e、相对黄道面的倾角 I、升交点黄经 Ω、近日点黄经 ϖ；平黄经从 J2000 的 L₀ 起按开普勒第三定律给出的平均角速度推进，解开普勒方程得到偏近点角。根数固定取 J2000 历元值，不模拟近日点进动、交点退行和行星间摄动，因此行星位置只是“今天大致在哪个方向”的近似，不能当作星历使用。
- 轨道倾角可在“真实 1×”与“立体放大 3×”之间切换；3× 只把倾角乘以 3 便于观察，不改变轨道形状，档案里显示的倾角始终是真实值。可开关的半透明“黄道参考面”是地球轨道所在的平面，行星到该平面的垂线表示它在黄道面上方或下方的高度。
- 太阳自转：太阳约 25.4 天自转一圈（恒星自转周期），自转轴相对黄道面倾斜约 7.25°；画面上的自转速度随“时间流速”档位变化，是便于观察的教学速度。
- 太阳系质心：按八大行星与太阳的质量比，用 B = Σ mᵢ·rᵢ / (M☉ + Σ mᵢ) 计算质心相对太阳中心的位置；太阳中心位于质心的反方向。显示时按太阳半径比例绘制（画面上的太阳半径代表 1 个真实太阳半径），因此太阳绕质心的摆动幅度与太阳大小的比例是真实的。质心标记、太阳绕质心的历史轨迹是教学视图，默认关闭。
- 银河前进（整体螺旋）模式：太阳带着整个太阳系沿 +x 方向匀速前进，黄道面绕 z 轴倾斜 60°，表示黄道面与银道面约 60° 的夹角（并把前进方向取在与两平面交线垂直的方向上，使前进方向与黄道面的夹角也为约 60°）。行星一边在各自倾斜的轨道上绕太阳公转，一边随太阳前进，所以在空间中形成螺旋（或波浪形）轨迹。前进速度、日心距离和行星大小都采用教学缩放：真实情况下太阳绕银河系中心的速度远大于行星的公转速度，画面为了看清螺旋圈做了压缩；太阳的轨迹是它已经走过的路线，不是火箭式的“尾焰”。模式中画出的“银道面”网格是参考平面，银河背景星点是程序化视觉。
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
- [F18] 行星轨道并不都在同一个平面上：各行星轨道相对黄道面（地球轨道面）有倾角，JPL 近似根数（J2000）为水星约 7.00°、金星约 3.39°、地球 0°、火星约 1.85°、木星约 1.30°、土星约 2.49°、天王星约 0.77°、海王星约 1.77°；升交点黄经各不相同，所以各轨道面朝不同方向倾斜。[S3]
- [F19] 行星轨道是椭圆，太阳位于椭圆的一个焦点上；轨道偏心率（JPL 近似根数）约为水星 0.206、金星 0.007、地球 0.017、火星 0.093、木星 0.048、土星 0.054、天王星 0.047、海王星 0.009，水星的轨道最扁。[S1] [S3]
- [F20] 太阳也在自转，恒星自转周期约 609 小时（约 25.4 天）；太阳自转轴相对行星轨道面（黄道面）倾斜约 7.25°。[S6] [S17]
- [F21] 太阳和行星都绕太阳系的共同质心（质量中心）运动；因为木星和土星质量最大，质心的位置主要由它们决定，太阳系质心的位置随行星位置不断变化，太阳中心与质心的距离可以从接近太阳中心到太阳表面之外。[S18]
- [F22] 太阳系整体在银河系中运动：太阳带着行星、小行星等绕银河系中心运行；NASA 太阳事实页给出的平均速度约为 720,000 km/h（约 200 km/s），一圈约需 2.3 亿年；天文上常用的估计在约 220–230 km/s，课件界面采用“约 220–230 km/s”的常见说法，不同测量方法给出的数值略有差别。[S17]
- [F23] 黄道面与银道面（银河系盘面）之间的夹角约为 60°，因此行星绕太阳公转的平面相对太阳系在银河系中的前进方向是倾斜的；行星一边绕太阳转、一边随太阳前进，在空间中的轨迹呈螺旋状。[S19] [S20]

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
- [S17] NASA Science：《Sun: Facts》（Orbit and Rotation：平均速度约 720,000 km/h，一圈约 2.3 亿年；自转轴相对行星轨道面倾斜 7.25°）；https://science.nasa.gov/sun/facts/
- [S18] NASA Space Place：《What Is a Barycenter?》（行星与恒星绕共同质心运动；太阳系质心随行星位置不断变化）；https://spaceplace.nasa.gov/barycenter/
- [S19] NASA Science：《Milky Way Galaxy》；https://science.nasa.gov/universe/galaxies/
- [S20] NASA Science：《Solar System: Facts》；https://science.nasa.gov/solar-system/
