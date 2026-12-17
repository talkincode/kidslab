# function-grapher 知识断言

## 适用范围

- 课件研究三类实变量函数：一次函数 y=kx+b、顶点式二次函数 y=a(x−h)²+k（可切换展开式 y=ax²+bx+c 读数）、正弦型函数 y=A·sin(ωx+φ)；正弦的自变量与相位 φ 采用弧度，课件中 ω>0。
- 旋钮范围：k∈[−3,3]，b∈[−4,4]；a∈[−2,2]，h、k∈[−4,4]；A∈[−3,3]，ω∈[0.25,3]，φ∈[−π,π]。3D 观测窗只显示 x∈[−6,6]、y∈[−4.5,4.5]，曲线由有限采样点连成，不代表完整定义域与值域，也不能代替数学证明。
- 探针的「坡度」读数是该点切线斜率（导数值）的数值显示，只作观测仪表，不教授求导方法；k=0、a=0、A=0 等退化情形由课件另行说明，不算作对应函数族。
- 不覆盖：反比例函数、余弦/正切函数、复数根、函数的严格极限定义。

## 知识断言

- [F1] 函数给定义域中的每个输入唯一确定一个输出；函数图像由所有满足 y=f(x) 的有序对 (x,y) 组成。[S1] [S5]
- [F2] 对 y=kx+b（k≠0 时为一次函数），k 是斜率，图像经过 (0,b) 并与 x 轴交于 (−b/k,0)；k>0 时 y 随 x 增大而增大，k<0 时 y 随 x 增大而减小，|k| 越大直线越陡；k=0 时 y=b 是常函数，不是一次函数。[S2] [S5]
- [F3] 二次函数 y=a(x−h)²+k 要求 a≠0；其顶点为 (h,k)，对称轴为 x=h；a>0 时开口向上、顶点是最低点，a<0 时开口向下、顶点是最高点；其余参数固定时 |a| 越大图像越窄。[S3] [S6]
- [F4] 顶点式展开为 y=ax²+bx+c，其中 b=−2ah、c=ah²+k；y 轴交点为 (0,c)。当 −k/a>0 时图像与 x 轴有两个交点 x=h±√(−k/a)，当 k=0 时只在顶点处与 x 轴相切，当 −k/a<0 时与 x 轴没有交点。[S3] [S6]
- [F5] 对 ω>0 的 y=A·sin(ωx+φ)，定义域为 ℝ，值域为 [−|A|,|A|]；A≠0 时振幅为 |A|、最小正周期为 2π/ω，相对 y=A·sin(ωx) 的水平平移量为 −φ/ω（φ>0 时向左平移），A<0 的图像是 |A| 对应图像关于 x 轴的翻折；A=0 时为零函数，没有最小正周期。[S4] [S6]
- [F6] y=A·sin(ωx+φ)（A≠0）的零点为 x=(nπ−φ)/ω（n 为整数）；当 ωx+φ=π/2+2nπ 时取到 A，当 ωx+φ=−π/2+2nπ 时取到 −A。[S4] [S6]
- [F7] 可导函数图像上某点的切线斜率等于该点的导数值：(kx+b)′=k，[a(x−h)²+k]′=2a(x−h)，[A·sin(ωx+φ)]′=Aω·cos(ωx+φ)；因此二次函数在顶点处、正弦型函数在最高点和最低点处的切线斜率为 0。[S7]
- [F8] 图像变换规律必须附带“其余参数固定”的条件；有限滑块示例与幽灵轨对比只用于观察特定参数值，不等同于证明规律对所有参数成立。[S4] [S5]

## 来源

- [S1] 教育部：《义务教育数学课程标准（2022年版）》，“第四学段—数与代数—函数”；http://www.moe.gov.cn/srcsite/A26/s8001/202204/W020220510531636118932.pdf
- [S2] 人民教育出版社：《3.2.1 一次函数模型》；https://www.pep.com.cn/zzggjc/sx2023/jcmks/jxsj/202303/t20230302_1982590.shtml
- [S3] 人民教育出版社：《3.2.2 二次函数模型》；https://www.pep.com.cn/zzggjc/sx2023/jcmks/jxsj/202303/t20230302_1982589.shtml
- [S4] 人民教育出版社：参数 A、ω、φ 对正弦函数图像的影响；https://www.pep.com.cn/xw/zt/xkzt/gsazy/gsabx1/202304/t20230410_1982947.shtml
- [S5] Common Core State Standards Initiative：HSF-IF.A.1、8.F.A.3、8.EE.B.6、HSF-BF.B.3；https://www.thecorestandards.org/Math/Content/HSF/IF/A/1/
- [S6] OpenStax：《College Algebra 2e》5.1 Quadratic Functions 与《Precalculus 2e》6.1 Graphs of the Sine and Cosine Functions；https://openstax.org/books/college-algebra-2e/pages/5-1-quadratic-functions ；https://openstax.org/books/precalculus-2e/pages/6-1-graphs-of-the-sine-and-cosine-functions
- [S7] OpenStax：《Calculus Volume 1》3.1 Defining the Derivative、3.3 Differentiation Rules、3.5 Derivatives of Trigonometric Functions、3.6 The Chain Rule；https://openstax.org/books/calculus-volume-1/pages/3-1-defining-the-derivative
