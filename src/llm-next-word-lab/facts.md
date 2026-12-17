# llm-next-word-lab 知识断言

## 适用范围
- 覆盖：自回归语言模型「逐个预测下一个词」的生成过程；把候选词得分（logit）用带温度 T 的 Softmax 变成概率分布；Top-K 截断与重新归一化；按概率随机采样与贪心选择；用香农熵（单位 bit）度量下一个词分布的发散度。
- 课件里的三个接龙场景、每步 6 个候选词及其得分是人工编写的示意数据，不来自任何真实模型；真实模型的候选范围是整个词表（数万个 token），且 token 常常是词的一部分，课件为便于孩子阅读把它们画成完整的词或短语「词块」。
- 温度滑块范围 T ∈ [0.1, 2.0]（步长 0.1），Top-K 范围 K ∈ [1, 6]；熵按以 2 为底的对数计算，只对概率大于 0 的词求和。
- 不覆盖：模型如何训练出这些得分、Transformer 结构、Top-p（核采样）、重复惩罚、束搜索（beam search）等其他解码方法。

## 知识断言
- [F1] 自回归语言模型把一段文本的概率分解为逐词条件概率之积 p(x₁…xₙ) = ∏ p(xᵢ | x₁…xᵢ₋₁)；生成时根据已有前文算出下一个词的概率分布，选出一个词接到末尾，再以新的前文继续预测。因此前文不同，下一个词的概率分布也不同。[S6] [S7]
- [F2] 带温度的 Softmax：pᵢ = exp(zᵢ/T) / Σⱼ exp(zⱼ/T)，其中 zᵢ 是候选词得分、T > 0。所得 pᵢ 都大于 0 且总和为 1，并保持得分的大小顺序；把所有 zᵢ/T 同时减去同一个常数（如最大值）结果不变，这样做可以避免 exp 溢出。[S2] [S3]
- [F3] 得分不全相同时，温度 T 越高，分布越平坦：最高概率随 T 增大而减小、最低概率随 T 增大而增大（「削峰填谷」），熵随 T 单调增大；T → 0 时概率集中到得分最高的词（趋近贪心选择），T 很大时趋近均匀分布。T = 1 即普通 Softmax。[S3] [S7]
- [F4] Top-K 采样只保留概率（等价地，得分）最高的 K 个候选词，其余词概率置 0，再把保留词的概率除以它们的和重新归一化，使总和仍为 1；K = 1 时每次都选得分最高的词，等同贪心解码。[S4] [S7]
- [F5] 采样按概率随机抽取下一个词：词 i 被选中的机会等于 pᵢ，所以同样的前文和设置可能接出不同句子，低概率词也有机会被选中；贪心或很低温度的解码倾向于产生平淡、重复的文本，更高温度更多样但也更容易不通顺。[S5] [S7]
- [F6] 香农熵 H = −Σ pᵢ log₂ pᵢ（单位 bit，只对 pᵢ > 0 求和）度量分布的不确定程度：只有一个词概率为 1 时 H = 0；n 个词等可能时取最大值 log₂ n（6 个词约 2.58 bit）。2^H（困惑度）可理解为「相当于在几个等可能的词里挑」。[S1] [S2]
- [F7] 模型给出的概率反映的是从训练文本中学到的统计规律，表示「这样接在文本里有多常见」，不代表模型理解了意思，也不保证内容符合事实；语言模型可能生成通顺但错误的内容（常被称为「幻觉」）。[S7] [S8]

## 来源
- [S1] Shannon, C. E. (1948). A Mathematical Theory of Communication. Bell System Technical Journal 27(3): 379–423 与 27(4): 623–656，Part I §6 Choice, Uncertainty and Entropy；DOI 10.1002/j.1538-7305.1948.tb01338.x
- [S2] Goodfellow, I., Bengio, Y. & Courville, A. (2016). Deep Learning. MIT Press. §3.13 Information Theory、§4.1 Overflow and Underflow（softmax 减最大值的数值稳定）、§6.2.2.3 Softmax Units for Multinoulli Output Distributions；https://www.deeplearningbook.org/
- [S3] Hinton, G., Vinyals, O. & Dean, J. (2015). Distilling the Knowledge in a Neural Network. NIPS Deep Learning Workshop. §2 Distillation（带温度 T 的 softmax：T 越高分布越「软」）；https://arxiv.org/abs/1503.02531
- [S4] Fan, A., Lewis, M. & Dauphin, Y. (2018). Hierarchical Neural Story Generation. ACL 2018, §5.1 Generation with Top-k Random Sampling；https://aclanthology.org/P18-1082/
- [S5] Holtzman, A., Buys, J., Du, L., Forbes, M. & Choi, Y. (2020). The Curious Case of Neural Text Degeneration. ICLR 2020, §1、§3（贪心/束搜索的重复退化）与 §3.3–3.4（温度采样与 Top-k 采样）；https://arxiv.org/abs/1904.09751
- [S6] Radford, A., Wu, J., Child, R., Luan, D., Amodei, D. & Sutskever, I. (2019). Language Models are Unsupervised Multitask Learners. OpenAI 技术报告，§2 Approach（语言模型的逐词条件概率分解）；https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf
- [S7] Jurafsky, D. & Martin, J. H. Speech and Language Processing（第 3 版草稿），第 3 章 N-gram Language Models（链式法则分解、困惑度）与 Large Language Models 章节 Sampling 小节（贪心、随机采样、Top-k、温度采样）及关于模型会生成不实内容的讨论；https://web.stanford.edu/~jurafsky/slp3/
- [S8] Ji, Z. 等 (2023). Survey of Hallucination in Natural Language Generation. ACM Computing Surveys 55(12): Article 248，§1 Introduction 与 §2 Definitions；DOI 10.1145/3571730
