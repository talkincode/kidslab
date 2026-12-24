# detective-board 知识断言

## 适用范围

- 覆盖小学 4–6 年级与初中的逻辑推理：经典逻辑网格谜题（logic grid），6 个案件，每案 3–4 位角色、1–2 个属性维度。
- 推理只依赖「每行每列恰有一个 ✅」的一一对应规则与线索的直接结论、连锁排除；不覆盖命题逻辑符号化、真值表或概率推理。
- 3D 翻新版新增「推理链回放」（逐步展示每条线索带来的新图钉）与「自制案件」（3 人 × 3 种饮料，共 6 种可能安排，孩子设定真相并挑选线索，系统枚举全部 6 种安排判断是否唯一解）。
- 3D 翻新时修正了原版数据与规则的缺陷：原版正向连线线索不会把「一方已排除」传递到另一方，且第 4、5 案线索不足以唯一确定答案、第 6 案无法唯一指认假证词，导致第 4–6 案无法结案。现补充连线的逆否排除，并为第 4 案加上「奇奇不是 33 号」、第 5 案加上「米娅没有蓝色」、第 6 案加上「提姆没有拿苹果」「雷克斯拿了苹果」，使每案都有唯一解且可被引导流程推完。

## 知识断言

- [F1] 在逻辑网格中，每个角色恰好对应每个属性维度中的一个值，每个值也恰好属于一个角色；因此在某一格钉下 ✅ 后，同一行和同一列的其他格都可以排除（❌）。[S1][S2]
- [F2] 排除法可以连锁：当一行或一列只剩一个未被排除的格子时，这个格子必定是 ✅。[S1][S2]
- [F3] 「A 和 B 属于同一个角色」这类连线线索可以双向使用：知道角色有 A 就能确定它有 B；反过来，若角色没有 A，它也不会有 B（逆否命题）。[S2][S3]
- [F4] 一组线索只有在恰好对应一种安排时才算把谜题解出来；若有两种或更多安排都满足全部线索，就还需要更多线索。[S1][S2]
- [F5] 判断一条证词是否为假，可以检验它是否与其余为真的线索所推出的唯一答案相矛盾。[S2][S3]
- [F6] 把推理过程按线索顺序逐步展开，可以看到每个结论是由哪条线索直接给出、哪些是由排除法自动推出的，有助于检查推理是否严密。[S1][S3]

## 来源

- [S1] 中华人民共和国教育部：《义务教育数学课程标准（2022年版）》。第三学段（5–6 年级）与第四学段强调有条理地思考、用推理说明结论，发展逻辑推理等核心素养。
- [S2] Encyclopaedia Britannica, “Logic”: deduction derives conclusions that follow necessarily from given premises; the contrapositive of “if P then Q” is “if not Q then not P”. https://www.britannica.com/topic/logic
- [S3] Encyclopaedia Britannica, “Puzzle”: logic puzzles, including logic-grid puzzles, are solved by systematically eliminating possibilities that contradict the given clues until a unique solution remains. https://www.britannica.com/art/puzzle
