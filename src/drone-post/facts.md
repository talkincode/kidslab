# drone-post 知识断言

## 适用范围
- 课件只使用第一象限内的整数坐标，练习有序数对、坐标平移和简单比例尺换算。
- 课件把每格看作等长街区，不讨论地球曲率、真实地图投影、飞行禁区或无人机航空法规。

## 知识断言
- [F1] 平面直角坐标系中的点可用有序数对 \((x,y)\) 表示；先读横轴坐标 \(x\)，再读纵轴坐标 \(y\)，次序不能交换。[S1]
- [F2] 若无人机指令坐标为 \((x,y)\)，风偏为 \((a,b)\)，则实际到达坐标为 \((x+a,y+b)\)；因此目标为 \((6,3)\)、风偏为 \((+1,-2)\) 时，应发送 \((5,5)\)。[S2]
- [F3] 比例尺给出图上距离与实际距离的对应关系；当图上 1 cm 代表 500 m 时，图上 6 cm 代表 \(6\times500=3000\) m，即 3 km。[S3]

## 来源
- [S1] Open Resources for Community College Algebra, “Cartesian Coordinates”; https://spot.pcc.edu/math/orcca/ed2/html/section-cartesian-coordinates.html
- [S2] CK-12 Foundation, “Translations on the Coordinate Plane”; https://flexbooks.ck12.org/cbook/ck-12-interactive-middle-school-math-8-for-ccss/section/1.8/primary/lesson/translations-on-the-coordinate-plane-msm8-ccss/
- [S3] Essentials of Geographic Information Systems, §2.2 “Map Scale, Coordinate Systems, and Map Projections”; https://geo.libretexts.org/Bookshelves/Geography_(Physical)/Essentials_of_Geographic_Information_Systems_(Campbell_and_Shin)/02%3A_Map_Anatomy/2.02%3A_Map_Scale_Coordinate_Systems_and_Map_Projections
## 呈现约定
- 坐标写作 (x, y)，横坐标在前；正方向带 +，负方向使用 Unicode 减号 −，例如 (+1, −2)。
- 预计到达在发射前显示 —，不提前露出落点；航线选项只给出图上厘米数和比例尺，确认前不写出换算后的千米数。
- 答对之前，第一关标题和完整演示只写「把图书送到图书馆」，不写出需要计算的坐标；答对后显示 (4, 7)。第二关显示题目给出的学校坐标 (6, 3)，不提前显示指令 (5, 5)；第三关确认航线前不显示航点坐标或换算结果。学生主动打开提示时，提示仍可给出计算过程。
- 原点只标注一个 0；纵轴数字紧贴网格左侧，横轴数字位于网格下方。
