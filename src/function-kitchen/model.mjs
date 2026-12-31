// 函数厨房：输入经过处理得到输出；参数改变时，输出跟着变；同一配方可以重复调用。
export const STEPS = ['whisk', 'flavor', 'bake'];

export const ORDERS = [
  { flavor: 'strawberry', size: 'mini' },
  { flavor: 'chocolate', size: 'tall' },
  { flavor: 'vanilla', size: 'mini' },
  { flavor: 'strawberry', size: 'tall' },
];

export const FLAVOR_COLOR = {
  strawberry: 0xf28aa8,
  chocolate: 0x7a4a32,
  vanilla: 0xf3e2b3,
};

export function checkSequence(sequence) {
  if (!Array.isArray(sequence) || sequence.length !== STEPS.length) return { ok: false, reason: 'incomplete' };
  const ok = sequence.every((step, i) => step === STEPS[i]);
  return ok
    ? { ok: true, output: { flavor: 'strawberry', size: 'mini', kind: 'cupcake' } }
    : { ok: false, reason: 'order' };
}

export function chooseStrategy(strategy) {
  if (strategy === 'manual') return { ok: false, reason: 'copied', steps: 18 };
  if (strategy === 'recipe') return { ok: true, calls: 6, definitionSteps: 3 };
  return { ok: false, reason: 'none' };
}

export function makeCake(flavor, size) {
  if (!FLAVOR_COLOR[flavor] || (size !== 'mini' && size !== 'tall')) {
    return { ok: false, reason: 'bad-parameter' };
  }
  return {
    ok: true,
    flavor,
    size,
    color: FLAVOR_COLOR[flavor],
    height: size === 'tall' ? 1.35 : 0.72,
    kind: size === 'tall' ? 'layer-cake' : 'cupcake',
  };
}

export function callMatches(order, flavor, size) {
  const cake = makeCake(flavor, size);
  if (!cake.ok) return { ok: false, reason: 'bad-parameter' };
  if (order.flavor !== flavor || order.size !== size) return { ok: false, reason: 'wrong-parameter', cake };
  return { ok: true, cake };
}

export function reuseChangesOutput() {
  const a = makeCake('strawberry', 'mini');
  const b = makeCake('chocolate', 'tall');
  return a.color !== b.color && a.height !== b.height;
}

// 步骤卡池用固定顺序，避免卡池从上到下就是正确制作顺序。
export const STEP_POOL = ['bake', 'frost', 'whisk', 'flavor'];

export function poolFollowsAnswer(pool, answer) {
  const positions = answer.map((step) => pool.indexOf(step));
  if (positions.some((i) => i < 0)) return false;
  return positions.every((pos, i) => i === 0 || pos > positions[i - 1]);
}
