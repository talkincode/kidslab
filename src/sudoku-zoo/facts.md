# sudoku-zoo 知识断言

## 适用范围

- 面向小学至初中阶段学习者，通过 3D 动物园棋盘呈现 4×4（2×2 宫）、6×6（2×3 宫）与 9×9（3×3 宫）的经典数独逻辑推理与约束满足问题（CSP）。
- 覆盖行/列/宫唯一性约束、唯一候选法（Naked Single）、排除法唯一位（Hidden Single）、候选笔记与约束传播；不覆盖高阶链推理（如 X-Wing、Swordfish）或图着色 NP 完全性形式证明。

## 知识断言

- [F1] 在 n×n 数独棋盘中，每一行、每一列以及每一个由木质围栏划分的宫区（2×2、2×3 或 3×3）都必须恰好包含 1 到 n 共 n 种元素各一次，不得重复或遗漏，属于带分区约束的拉丁方阵。[S1]
- [F2] 唯一候选法（Naked Single）：当某个空格所在的同行、同列、同宫已出现 n−1 种不同元素时，该空格仅剩唯一 1 种合法候选元素，可直接锁定。[S2]
- [F3] 排除法唯一位（Hidden Single）：在某一行、某一列或某一宫内，若某一种元素经交叉排除后仅剩 1 个合法空位，则该空位必为该元素。[S2]
- [F4] 候选笔记与约束传播：在空格中记录候选集合，每当确定一个元素后从其同行、同列、同宫的候选中剔除该元素，可逐步收窄解空间，这是约束满足问题（CSP）求解中的核心思想。[S3]
- [F5] 合格的标准数独谜题必须具有唯一解；本课件的 4×4、6×6、9×9 关卡均通过回溯求解器校验唯一解后生成。[S2]

## 来源

- [S1] Leonhard Euler (1782), *Recherches sur une nouvelle espèce de quarrés magiques*（拉丁方阵理论奠基）: https://scholarlycommons.pacific.edu/euler-works/530/
- [S2] NRICH, University of Cambridge, “Sudoku” & logic deduction strategies: https://nrich.maths.org/
- [S3] Stuart Russell & Peter Norvig, *Artificial Intelligence: A Modern Approach*, Chapter 6 “Constraint Satisfaction Problems”: https://aima.cs.berkeley.edu/
