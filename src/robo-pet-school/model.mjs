// 机器宠物学校：用带标签的例子训练豆豆分辨球和不是球。置信度只是教学示意。
export const BASIC = [
  { id: 'red-ball', zh: '红球', en: 'red ball', ball: true },
  { id: 'tomato', zh: '番茄', en: 'tomato', ball: false },
  { id: 'cube', zh: '积木', en: 'cube', ball: false },
  { id: 'shoe', zh: '鞋子', en: 'shoe', ball: false },
];
export const CORRECTIONS = [
  { id: 'green-ball', zh: '绿球', en: 'green ball', ball: true },
  { id: 'watermelon', zh: '西瓜', en: 'watermelon', ball: false },
  { id: 'yarn', zh: '毛线球', en: 'yarn', ball: false },
];
export const PARK = [
  { id: 'basketball', zh: '篮球', en: 'basketball', ball: true, confidence: 92 },
  { id: 'cherry-tomato', zh: '小番茄', en: 'cherry tomato', ball: false, confidence: 89 },
  { id: 'blue-ball', zh: '蓝球', en: 'blue ball', ball: true, confidence: 95 },
  { id: 'frisbee', zh: '飞盘', en: 'frisbee', ball: false, confidence: 84 },
  { id: 'softball', zh: '垒球', en: 'softball', ball: true, confidence: 93 },
  { id: 'orange', zh: '橙子', en: 'orange', ball: false, confidence: 87 },
];
// 标签按钮把“不是球”放在前面，避免第一项就是第一个样本的答案。
export const LABEL_ORDER = [false, true];

export function checkLabel(object, label) {
  return { ok: label === object.ball, expected: object.ball, label };
}

export function narrowGuess() {
  return { ball: false, confidence: 42, reason: 'narrow' };
}

export function retrainedGuess() {
  return { ball: true, confidence: 96, reason: 'varied' };
}

export function parkDecision(index) {
  const object = PARK[index];
  return { ball: object.ball, confidence: object.confidence, id: object.id };
}
