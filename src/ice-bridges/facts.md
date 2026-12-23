# ice-bridges 知识断言

## 适用范围
- 课件讨论有限、无向图上的欧拉一笔画问题：将哥尼斯堡的 4 块陆地（北岸、南岸、中心岛、东岛）抽象为**顶点（Vertex）**，将连接陆地的拱桥抽象为**边（Edge）**。
- 玩法目标是每座有效桥梁恰好滑过一次；自由修桥模式下若图不连通（存在多个含边连通分量），则不存在覆盖所有桥的一笔画路径。

## 知识断言
- [F1] 1736 年瑞士数学家莱昂哈德·欧拉（Leonhard Euler）在研究普鲁士哥尼斯堡（Königsberg）七桥问题时，把陆地抽象为顶点、把桥抽象为边，创立了图论（Graph Theory）与拓扑学的雏形。[S1]
- [F2] 顶点的度数（Degree）等于与该顶点相连的边数；度数为奇数的顶点称为奇点（Odd Vertex），度数为偶数的顶点称为偶点（Even Vertex）；无向图所有顶点度数之和等于边数的 2 倍，因此奇点的数量一定是偶数。[S2]
- [F3] 除起点和终点外，路径每次“进入再离开”一个中间顶点都会消耗 2 条边（一进一出），因此任何中间顶点都必须具有偶数度。[S3]
- [F4] 连通无向图当且仅当有 0 个奇点时存在欧拉回路（Eulerian Circuit），可从任意陆地出发不重复地走完所有桥并回到起点。[S4]
- [F5] 连通无向图当且仅当恰有 2 个奇点时存在欧拉通路（Eulerian Trail），必须从其中一个奇点出发、在另一个奇点结束；奇点数量大于 2 时数学上严格无解。[S3]
- [F6] 经典哥尼斯堡七桥的四块陆地度数分别为北岸 3、南岸 3、中心岛 5、东岛 3，共有 4 个奇点，因此无解；在北岸与中心岛间增建第 8 座桥后度数变为 4、3、6、3（仅剩 2 个奇点），从而存在欧拉通路；将 8 座桥调整为四块陆地各连 4 座桥（0 个奇点）即构成完美欧拉回路。[S1][S3][S4]

## 来源
- [S1] Encyclopaedia Britannica, “Königsberg bridge problem” (Euler 1736 abstraction of landmasses as vertices and bridges as edges), https://www.britannica.com/science/Konigsberg-bridge-problem
- [S2] Wolfram MathWorld, “Vertex Degree” (degree of a vertex and handshaking lemma), https://mathworld.wolfram.com/VertexDegree.html
- [S3] Wolfram MathWorld, “Eulerian Path” (a connected graph has an Eulerian trail iff it has 0 or 2 odd-degree vertices), https://mathworld.wolfram.com/EulerianPath.html
- [S4] Wolfram MathWorld, “Eulerian Cycle” (a connected graph has an Eulerian circuit iff every vertex has even degree), https://mathworld.wolfram.com/EulerianCycle.html
