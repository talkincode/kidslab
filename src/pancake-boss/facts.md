# pancake-boss 知识断言

## 适用范围

- 面向小学三至四年级，用离散的 3 分钟时间段学习经过时间和简单统筹。
- 课件假设每张煎饼的每一面都恰好需要 3 分钟、铁板同时只能放两面；不讨论预热、翻面耗时或不同火力。

## 知识断言

- [F1] 经过时间可以通过结束时刻减开始时刻求得；在本课件中，从 7:52 经过 9 分钟是 8:01。[S1]
- [F2] 三张煎饼共有 6 个面，每面占用铁板 3 分钟，共需 18 个“铁板格分钟”；铁板同时容纳 2 面，所以至少需要 \(18 \div 2 = 9\) 分钟。[S2]
- [F3] 把 9 分钟分成三个 3 分钟时段，每段同时煎两个不同的面，可以在 9 分钟内完成 6 个面；达到 F2 的下界，因此 9 分钟是最短用时。[S2]
- [F4] 两项任务同时开始时，若 6 分钟的豆浆任务与 9 分钟的煎饼任务并行，全部完成仍只需 9 分钟，而不是 \(6 + 9 = 15\) 分钟。[S2]

## 来源

- [S1] Common Core State Standards for Mathematics, 3.MD.A.1, “Solve word problems involving addition and subtraction of time intervals in minutes”: https://www.thecorestandards.org/Math/Content/3/MD/
- [S2] Common Core State Standards for Mathematics, 4.OA.A.3, multistep whole-number word problems and interpretation of remainders: https://www.thecorestandards.org/Math/Content/4/OA/

## 3D 翻新

- 全屏 Three.js 早餐摊：双格铁板按轮次摆放饼面，三张饼的最短用时仍是 9 分钟；豆浆与煎饼并行，7:52 经过 9 分钟到 8:01。内置五步「这是什么 / 怎么玩」演示。
