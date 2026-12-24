# bug-hospital 知识断言

## 适用范围

- 覆盖小学高年级的程序调试入门：顺序执行、计数变量、固定次数循环、条件循环（当…）与“只改一行”的修复。
- 三个病例分别对应输出错误（差一错误）、方向/符号写反、循环变量未更新导致的死循环；造虫工坊额外包含初始值错误、步长错误与停止条件错误。
- 不覆盖函数、数组、并发，也不要求学生书写真实编程语言语法；课件使用中英双语伪代码。

## 知识断言

- [F1] 程序按顺序逐条执行指令；调试时一次只执行一行（单步执行），可以观察每一行执行后变量的值。[S1] [S2]
- [F2] 变量是用来存储数据的命名位置；赋值语句会改变变量的值，例如“药片 = 药片 + 1”让药片数增加 1。[S1]
- [F3] 程序的实际结果与预期结果不一致时，说明程序中存在错误（bug）；先预测错误位置，再用单步执行收集证据，比随意修改更可靠。[S2] [S3]
- [F4] 差一错误：计数器内部的值正确，但输出时多算或少算 1，例如药片为 4 时“显示（药片 + 1）”会显示 5。[S2]
- [F5] 在数轴上，加 1 向正方向移动，减 1 向负方向移动；把“位置 = 位置 + 1”写成“位置 = 位置 − 1”会让机器人朝相反方向走，重复 3 次后到达 −3 而不是 +3。[S4]
- [F6] 条件循环“当 条件 成立：”会在每轮结束后重新检查条件；如果循环体没有让条件逐渐趋向不成立（例如“步数 = 步数”没有增加步数），循环会一直重复下去，形成无限循环。[S1] [S2]
- [F7] 修复 bug 时应尽量只改动造成错误的那一行，然后重新运行程序，确认结果与预期一致。[S2] [S3]

## 来源

- [S1] CSTA K-12 Computer Science Standards (2017), Level 1B, Algorithms & Programming: 1B-AP-10 Create programs that include sequences, events, loops, and conditionals. https://csteachers.org/k12standards/
- [S2] CSTA K-12 Computer Science Standards (2017), Level 1B, Algorithms & Programming: 1B-AP-15 Test and debug (identify and fix errors) a program or algorithm to ensure it runs as intended. https://csteachers.org/k12standards/
- [S3] Raspberry Pi Foundation, The Big Book of Computing Pedagogy (2021), Programming pedagogy: use worked examples, tracing and debugging (“predict–run–investigate–modify–make”). https://www.raspberrypi.org/app/uploads/2021/08/The-Big-Book-of-Computing-Pedagogy.pdf
- [S4] Common Core State Standards Initiative, Mathematics Standards, Grade 3, 3.NBT & Number line representations; Grade 6, 6.NS.C.6 understanding number line positions including negatives. https://www.thecorestandards.org/Math/Content/6/NS/C/6/
