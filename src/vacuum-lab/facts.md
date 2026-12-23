# vacuum-lab 知识断言

## 适用范围

- 面向小学三至四年级，用 3D 温馨客厅中的离散方格与简化激光雷达（LIDAR）扫地机器人模型，直观对比四种经典清扫覆盖策略。
- 课件里的覆盖率、重复清扫率、步数、碰撞次数与电量消耗是三种固定实验户型中可复现的仿真结果，用于理解算法思想与环境约束之间的关系，不代表真实商业扫地机器人的全部硬件性能。

## 知识断言

- [F1] 覆盖路径规划（Coverage Path Planning）的目标是在避开墙壁与家具障碍的同时，让机器人经过自由空间中尽可能多甚至全部需要清扫的位置。[S1]
- [F2] 随机碰撞策略无需地图或位置记忆，但随着已清扫区域扩大，机器人会越来越频繁地重复经过已经干净的区域，导致重复率升高、边角遗漏与电量浪费。[S1]
- [F3] 沿墙贴边策略利用局部右手法则紧贴墙体与家具边缘清扫，能够快速清理墙角与边缘灰尘，但无法覆盖房间中央的开阔区域。[S1]
- [F4] Boustrophedon（牛耕式 / 弓字形）覆盖通过有规律的平行往返路径扫掠开阔空间，在障碍物较少的房间中重复率极低、省电高效；但遇到密集桌椅或窄门隔断时容易受阻。[S2]
- [F5] 结合激光雷达（LIDAR）测距建图与广度优先搜索（BFS）前沿探索，机器人可以记录已探明区域、主动导航到最近的未清扫格子（甚至穿过窄门洞进入另一间房），并在清扫完成或低电时沿最短路径自动返回充电座。[S3][S4]
- [F6] 算法设计必须匹配环境约束：没有哪一种极简规则能在所有户型里都做到最优，评估算法需要同时关注覆盖率、总步数、重复率与电量消耗。[S1]

## 来源

- [S1] Howie Choset, “Coverage for robotics — A survey of recent results,” *Annals of Mathematics and Artificial Intelligence*, 31, 113–126 (2001), DOI: https://doi.org/10.1023/A:1016639210559
- [S2] Howie Choset, “Coverage of Known Spaces: The Boustrophedon Cellular Decomposition,” *Autonomous Robots*, 9, 247–253 (2000), DOI: https://doi.org/10.1023/A:1008958800904
- [S3] Brian Yamauchi, “A frontier-based approach for autonomous exploration,” *Proceedings 1997 IEEE International Symposium on Computational Intelligence in Robotics and Automation (CIRA'97)*, 146–151 (1997), DOI: https://doi.org/10.1109/CIRA.1997.613851
- [S4] Sebastian Thrun, Wolfram Burgard, and Dieter Fox, *Probabilistic Robotics*, MIT Press (2005), ISBN: 978-0-262-20162-9
