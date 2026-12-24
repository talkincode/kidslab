# fox-stones 知识断言

## 适用范围

- 覆盖小学 4–6 年级与初中的策略推理：一堆石子的减法博弈（每次拿 1 到 k 颗），包括「拿到最后一颗赢」的普通规则和「拿到最后一颗输」的反转（misère）规则。
- 用「从结局倒着想」和按 k+1 分组来解释必胜策略，不覆盖 Nim 等多堆博弈、博弈树搜索或概率策略。
- 3D 翻新版新增「规律透视 / 模数实验室」（1–30 颗石子、k=1–5、可切换反转规则，石阵按 k+1 分组点亮光环并列出坑位）与「自由规则」（3–30 颗、每次最多 1–5 颗、可选先手后手，可挑战狐狸或双人轮流对战），并支持直接点击 3D 石子按「从末端数第几颗」决定拿取数量。
- 3D 翻新时核对了原版规则：坑位判定（普通规则为 k+1 的倍数，反转规则为比 k+1 的倍数多 1）、狐狸「有必胜步就走必胜步」、开局为坑位时让狐狸先拿、提示眼镜 3 局后解锁等逻辑均与动态规划结果一致，未发现会导致错误胜负的缺陷；「教兔子」模式在一局进行中拖动石子数滑杆不会打断对局，只有本局结束后才按新石子数重开。

## 知识断言

- [F1] 在每次最多拿 k 颗、「拿到最后一颗赢」的规则下，剩下的石子数是 k+1 的倍数时，轮到拿的一方无论怎么拿，对方都能让这一轮两人合计拿走 k+1 颗，所以这些数是先手必败的「坑位」。[S1][S2]
- [F2] 面对不是坑位的数时，存在一步必胜拿法：拿走「总数除以 k+1 的余数」，把 k+1 的倍数留给对方；之后对方每拿 m 颗，自己就拿 k+1−m 颗，最后一颗一定属于自己。[S1][S2]
- [F3] 如果开局石子数本身是坑位，先拿的一方处于劣势，后拿的一方只要一直把坑位留给对手就能获胜。[S1][S2]
- [F4] 在「拿到最后一颗输」的反转规则下，只剩 1 颗时必须拿走最后一颗而失败；坑位变成 1、k+2、2k+3……，即比 k+1 的倍数多 1 的数。[S2][S3]
- [F5] 从结局倒推：先确定最后几颗时谁输谁赢，再逐步往前推出每个石子数是必胜还是必败，就能得到整局的必胜策略。[S1][S3]
- [F6] 改变每次最多能拿的颗数 k，分组大小 k+1 和坑位的位置都会随之改变，但「给对方留下坑位」的策略思路不变。[S1][S2]

## 来源

- [S1] 中华人民共和国教育部：《义务教育数学课程标准（2022年版）》。第三学段（5–6 年级）提出能根据规则进行推理，体会数学推理的严谨性；第四学段强调通过有条理的分析和逆推解决问题。
- [S2] Encyclopaedia Britannica, “Game theory”: combinatorial games such as Nim and subtraction games can be analysed by classifying positions as winning or losing and working backwards from the end of the game. https://www.britannica.com/science/game-theory
- [S3] Encyclopaedia Britannica, “Puzzle”: mathematical puzzles are often solved by working backwards from the goal and identifying invariant patterns. https://www.britannica.com/art/puzzle
