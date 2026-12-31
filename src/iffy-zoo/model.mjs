// 如果动物园：规则从上到下检查，第一条成立的分支执行；都不成立才走否则。
export const ZOO = {
  cow: { food: 'grass', traits: ['herbivore', 'huge'] },
  rabbit: { food: 'grass', traits: ['herbivore'] },
  lion: { food: 'meat', traits: ['carnivore', 'huge'] },
  tiger: { food: 'meat', traits: ['carnivore', 'striped', 'huge'] },
  zebra: { food: 'grass', traits: ['herbivore', 'striped'] },
  panda: { food: 'bamboo', traits: ['panda', 'herbivore', 'huge'] },
  duck: { food: 'fish', traits: ['bird', 'flies', 'swims'] },
  penguin: { food: 'fish', traits: ['bird', 'swims'] },
};

export const LEVELS = [
  { id: 'l1', animals: ['cow', 'rabbit', 'lion', 'tiger'], maxRules: 2, conds: ['herbivore', 'carnivore'], foods: ['grass', 'meat'], start: [{ c1: 'herbivore', food: 'grass' }], elseFood: 'grass' },
  { id: 'l2', animals: ['zebra', 'tiger', 'rabbit', 'lion'], maxRules: 2, conds: ['herbivore', 'carnivore', 'striped'], foods: ['grass', 'meat'], start: [{ c1: 'striped', food: 'grass' }], elseFood: 'meat' },
  { id: 'l3', animals: ['tiger', 'zebra', 'panda', 'lion', 'cow'], maxRules: 3, conds: ['panda', 'herbivore', 'carnivore'], foods: ['grass', 'meat', 'bamboo'], start: [{ c1: 'herbivore', food: 'grass' }, { c1: 'panda', food: 'bamboo' }], elseFood: 'meat' },
  { id: 'l4', animals: ['rabbit', 'lion', 'duck', 'penguin', 'tiger'], maxRules: 3, conds: ['swims', 'herbivore', 'carnivore', 'bird'], foods: ['grass', 'meat', 'fish'], start: [{ c1: 'herbivore', food: 'grass' }], elseFood: 'meat' },
];

export function matches(animalId, rule) {
  const traits = ZOO[animalId].traits;
  const one = traits.includes(rule.c1);
  if (!rule.op || !rule.c2) return one;
  const two = traits.includes(rule.c2);
  return rule.op === 'and' ? one && two : one || two;
}

export function decide(animalId, rules, elseFood) {
  const checks = [];
  for (let i = 0; i < rules.length; i++) {
    const hit = matches(animalId, rules[i]);
    checks.push({ index: i, hit });
    if (hit) return { food: rules[i].food, branch: i, checks, expected: ZOO[animalId].food, ok: rules[i].food === ZOO[animalId].food };
  }
  return { food: elseFood, branch: -1, checks, expected: ZOO[animalId].food, ok: elseFood === ZOO[animalId].food };
}

export function runQueue(animalIds, rules, elseFood) {
  const results = animalIds.map((id) => ({ id, ...decide(id, rules, elseFood) }));
  const firstBad = results.findIndex((r) => !r.ok);
  return { results, ok: firstBad < 0, firstBad };
}
