# grid-tower 知识断言

## 适用范围

- 覆盖非负整数的多位数乘法、长方形面积模型和整除情形下的乘除互逆。
- 自由工地允许把长和宽各拆成至多两段（最多四块施工区），拆分位置是任意正整数分段，不限于按位值拆成整十数。
- 不覆盖有余数除法、小数乘除法或把面积单位换算为实际建筑规范。

## 知识断言

- [F1] 一个横向有 `a` 格、纵向有 `b` 格的长方形阵列共有 `a × b` 个格子；课件用每格一间房表示这个乘积。[S1]
- [F2] 把一条边拆成若干段后，各小长方形的面积之和等于原长方形面积；例如 `23 × 14 = 20 × 10 + 20 × 4 + 3 × 10 + 3 × 4 = 322`。[S1] [S3]
- [F3] 两位数乘两位数可以用位值、运算性质、等式和长方形阵列或面积模型来表示与解释。[S1]
- [F4] 乘法分配律：`(a + b) × c = a × c + b × c`；把两个因数都拆开时，`(p + q) × (r + s) = p × r + q × r + p × s + q × s`。[S3]
- [F5] 竖式乘法中的每一行部分积，对应面积模型里的一块施工区；乘数十位上的部分积要按位值向左移一位（相当于乘 10）。[S1]
- [F6] 除法可以看成未知因数问题；`312 ÷ 24 = 13`，因为 `24 × 13 = 312`。逐层拆除相当于从 312 里连续减去 24，即重复减法。[S2]

## 来源

- [S1] Common Core State Standards Initiative, Mathematics Standards, Grade 4, `4.NBT.B.5`: multiply two two-digit numbers using place value and properties of operations, illustrating with equations, rectangular arrays, and/or area models. https://www.thecorestandards.org/Math/Content/4/NBT/B/5/
- [S2] Common Core State Standards Initiative, Mathematics Standards, Grade 3, `3.OA.B.6`: understand division as an unknown-factor problem. https://www.thecorestandards.org/Math/Content/3/OA/B/6/
- [S3] Common Core State Standards Initiative, Mathematics Standards, Grade 3, `3.OA.B.5`: apply properties of operations as strategies to multiply and divide (commutative, associative, distributive). https://www.thecorestandards.org/Math/Content/3/OA/B/5/
