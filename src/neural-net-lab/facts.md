# neural-net-lab 知识断言

## 适用范围
- 覆盖：两输入（平面坐标 x、y）、一个 sigmoid 输出的全连接前馈神经网络（多层感知机），0–2 个隐藏层、每层 2–8 个神经元，激活函数 tanh 或 ReLU；用小批量梯度下降最小化二元交叉熵来做二分类。
- 课件中的「地形高度」是网络输出 P(B 队) ∈ (0,1) 的可视化；P = 0.5 的等高线即决策边界。四张谜题地图是课件自造的示意数据，不是真实数据集。
- 不覆盖：卷积网络、Transformer/大语言模型、正则化、动量与 Adam 等优化器、过拟合与测试集评估；课件里的「准确率」只是在当前训练点上的分对比例。

## 知识断言
- [F1] 没有隐藏层的网络（输入直接接一个 sigmoid 输出）在平面上的决策边界 w₁x + w₂y + b = 0 是一条直线，因此只能分开线性可分的两类点；XOR（异或）这类模式不能被单层感知机分开。[S1] [S2]
- [F2] 加入带非线性激活函数（如 tanh、ReLU）的隐藏层后，网络可以形成弯曲或分段的决策边界；含一个隐藏层、神经元足够多的前馈网络可以在有界区域上以任意精度逼近连续函数（通用逼近定理）。定理只保证「存在」这样的权重，不保证用有限神经元、有限训练轮数一定能找到。[S3] [S4]
- [F3] 反向传播用链式法则从输出层向输入层逐层计算损失对每个权重的偏导数（梯度）。[S5] [S6]
- [F4] 梯度下降每一步把每个参数沿负梯度方向移动：w ← w − η·∂L/∂w，其中 η（学习率，课件中叫「学习步子」）是正数；η 太小收敛慢，η 太大可能来回震荡甚至发散。[S6] [S7]
- [F5] 对 sigmoid 输出 p = σ(z) 配合二元交叉熵损失 L = −[y ln p + (1−y) ln(1−p)]（y ∈ {0,1}），损失对输出层加权和 z 的梯度化简为 p − y。[S6]
- [F6] tanh 的输出范围是 (−1, 1)，导数为 1 − tanh²(z)；ReLU(z) = max(0, z)，z > 0 时导数为 1、z < 0 时为 0。[S6]
- [F7] 网络训练从随机初始权重开始；不同的初始权重可能收敛到不同结果，所以同一个结构多试几次（课件中「换个新大脑」）可能得到不同的准确率与训练速度。[S6]

## 来源
- [S1] Minsky, M. & Papert, S. (1969). Perceptrons: An Introduction to Computational Geometry. MIT Press.（单层感知机只能实现线性可分的判定，含 XOR/奇偶性局限的讨论）
- [S2] Goodfellow, I., Bengio, Y. & Courville, A. (2016). Deep Learning. MIT Press. §6.1 Example: Learning XOR；https://www.deeplearningbook.org/contents/mlp.html
- [S3] Cybenko, G. (1989). Approximation by superpositions of a sigmoidal function. Mathematics of Control, Signals and Systems 2(4): 303–314. DOI 10.1007/BF02551274
- [S4] Hornik, K. (1991). Approximation capabilities of multilayer feedforward networks. Neural Networks 4(2): 251–257. DOI 10.1016/0893-6080(91)90009-T
- [S5] Rumelhart, D. E., Hinton, G. E. & Williams, R. J. (1986). Learning representations by back-propagating errors. Nature 323: 533–536. DOI 10.1038/323533a0
- [S6] Goodfellow, Bengio & Courville (2016). Deep Learning. §4.3 Gradient-Based Optimization、§6.2.2.2 Sigmoid Units for Bernoulli Output Distributions、§6.3 Hidden Units、§6.5 Back-Propagation、§8.4 Parameter Initialization Strategies；https://www.deeplearningbook.org/
- [S7] Stanford CS231n: Optimization — Stochastic Gradient Descent（学习率的作用与过大/过小的影响）；https://cs231n.github.io/optimization-1/
