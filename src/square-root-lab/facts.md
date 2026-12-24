# square-root-lab 知识断言

## 适用范围

- 课件只在实数范围内计算非负数的算术平方根；负数的平方根不在本课件讨论范围内。
- 根式化简仅用于非负整数，并通过提出完全平方因子完成；小数结果是有限位数近似，使用“≈”标明，不冒充精确等式。
- 3D 方砖面积图、巴比伦矩形逼近与勾股斜边正方形用于建立“面积 ↔ 边长”的几何直观，不代替无理性或收敛性的形式化证明。

## 知识断言

- [F1] 对任意实数 a≥0，存在唯一的非负实数 x 使 x²=a；这个 x 记作 √a，称为 a 的算术平方根（主平方根）。[S1] [S2]
- [F2] 根号 √a 表示非负的主平方根。例如 √9=3；而方程 x²=9 有两个实数解 x=3 与 x=−3，二者不可混淆。[S1] [S3]
- [F3] 若 n=k²m，且 k、m 为非负整数，则 √n=k√m；因此 √72=√(36×2)=6√2。[S2] [S3]
- [F4] 若非负整数 n 不是完全平方数，且 k²<n<(k+1)²，则 k<√n<k+1；且前 k 个连续正奇数之和恒等于 k²，即 1+3+5+…+(2k−1)=k²，多出的 n−k² 块构成外围 L 形余砖。[S1] [S2]
- [F5] 巴比伦（海伦）开方迭代：对任意正数 A 与正初始估计 a₀，令 aₙ₊₁=(aₙ+A/aₙ)/2，面积恒为 A 的矩形 aₙ×(A/aₙ) 会二次收敛至边长为 √A 的正方形。[S4]
- [F6] 在边长为 p+q 的正方形外框内放入四个直角边为 p、q 的全等直角三角形，中间围出的倾斜正方形面积为 (p+q)²−4×(pq/2)=p²+q²，故其边长精确等于 √(p²+q²)（如 √2、√5 等无理数长度）。[S1] [S2]
- [F7] 小数显示值由算术平方根四舍五入得到。例如 √72≈8.4853 是保留四位小数的近似值，不是精确等式。[S2]

## 来源

- [S1] 教育部：《义务教育数学课程标准（2022年版）》，“第四学段—数与代数—数与式”与“图形与几何—勾股定理”；http://www.moe.gov.cn/srcsite/A26/s8001/202204/W020220510531636118932.pdf
- [S2] Common Core State Standards Initiative：8.EE.A.2 & 8.G.B.6，Square roots and the Pythagorean Theorem；https://www.thecorestandards.org/Math/Content/8/EE/A/2/
- [S3] OpenStax：《Elementary Algebra 2e》9.1 Simplify and Use Square Roots；https://openstax.org/books/elementary-algebra-2e/pages/9-1-simplify-and-use-square-roots
- [S4] Fowler, D. & Robson, E. (1998)：Square Root Approximations in Old Babylonian Mathematics: YBC 7289 in Context, *Historia Mathematica* 25(4), 366–378.
