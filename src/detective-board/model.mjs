/* detective-board · 纯推理逻辑（无 DOM） */
const L = (zh, en) => ({ zh, en });
const p = (id, emoji, zh, en) => ({ id, emoji, name: L(zh, en) });
const dim = (id, emoji, zh, en, values) => ({ id, emoji, name: L(zh, en), values });
const v = (id, emoji, zh, en) => ({ id, emoji, name: L(zh, en) });
export const is = (person, dimId, val) => ({ kind: 'is', person, dimId, val });
export const not = (person, dimId, val) => ({ kind: 'not', person, dimId, val });
export const link = (dimA, valA, dimB, valB) => ({ kind: 'link', dimA, valA, dimB, valB, neg: false });
export const notlink = (dimA, valA, dimB, valB) => ({ kind: 'link', dimA, valA, dimB, valB, neg: true });
function clue(label, ...rules) {
  const falseRule = rules[rules.length - 1] === true;
  if (falseRule) rules.pop();
  return { label, rules, falseRule };
}

export const CASES = [
    {
      icon: '🍰', size: 3,
      title: L('偷吃蛋糕案', 'Cake Crumb Mystery'),
      brief: L('厨房只剩奶油脚印。谁喝了什么？', 'Only creamy footprints remain. Who drank what?'),
      people: [p('milo', '🐻', '小熊', 'Milo'), p('nina', '🐰', '妮娜', 'Nina'), p('toto', '🐸', '托托', 'Toto')],
      dims: [dim('drink', '🥤', '饮料', 'Drink', [v('milk', '🥛', '牛奶', 'Milk'), v('juice', '🧃', '橙汁', 'Juice'), v('tea', '🍵', '热茶', 'Tea')])],
      solution: { milo: { drink: 'tea' }, nina: { drink: 'milk' }, toto: { drink: 'juice' } },
      clues: [
        clue(L('小熊没有喝橙汁。', 'Milo did not drink juice.'), not('milo', 'drink', 'juice')),
        clue(L('妮娜喝的是白白的饮料。', 'Nina drank the white drink.'), is('nina', 'drink', 'milk')),
        clue(L('托托的杯子不是热茶杯。', "Toto's cup was not tea."), not('toto', 'drink', 'tea')),
      ],
      story: [L('妮娜举起牛奶胡子：我只喝了一口！', 'Nina shows a milk moustache: I only had one sip!'), L('托托拿着橙汁路过冰箱。', 'Toto walked by the fridge with juice.'), L('小熊端着热茶，承认蛋糕是他“检查”过的。', 'Milo held tea and admitted he “inspected” the cake.')],
    },
    {
      icon: '📦', size: 3,
      title: L('错寄包裹案', 'Mixed-up Parcel Case'), brief: L('三只包裹被送错门牌。宠物和房色能对上吗？', 'Three parcels reached odd doors. Match pets and house colors.'),
      people: [p('ada', '🦊', '艾达', 'Ada'), p('ben', '🐼', '本本', 'Ben'), p('coco', '🐱', '可可', 'Coco')],
      dims: [
        dim('pet', '🐾', '宠物', 'Pet', [v('cat', '🐱', '猫', 'Cat'), v('dog', '🐶', '狗', 'Dog'), v('bird', '🐦', '鸟', 'Bird')]),
        dim('house', '🏠', '房色', 'House', [v('red', '🔴', '红房子', 'Red'), v('blue', '🔵', '蓝房子', 'Blue'), v('green', '🟢', '绿房子', 'Green')]),
      ],
      solution: { ada: { pet: 'bird', house: 'blue' }, ben: { pet: 'dog', house: 'green' }, coco: { pet: 'cat', house: 'red' } },
      clues: [
        clue(L('可可养猫。', 'Coco owns the cat.'), is('coco', 'pet', 'cat')),
        clue(L('艾达不住红房子，也不养狗。', 'Ada lives in neither the red house nor with the dog.'), not('ada', 'house', 'red'), not('ada', 'pet', 'dog')),
        clue(L('养狗的人住绿房子。', 'The dog owner lives in the green house.'), link('pet', 'dog', 'house', 'green')),
        clue(L('蓝房子的主人养鸟。', 'The blue-house owner keeps the bird.'), link('house', 'blue', 'pet', 'bird')),
      ],
      story: [L('红房子门口，可可的猫咪坐在包裹上。', "At the red house, Coco's cat sat on the parcel."), L('绿房子的本本牵着小狗来签收。', 'Ben at the green house signed with a dog leash.'), L('蓝房子的艾达打开鸟粮包裹：终于寄对啦！', 'Ada in the blue house opened bird food: delivered at last!')],
    },
    {
      icon: '👻', size: 3,
      title: L('图书馆幽灵案', 'Library Ghost Case'), brief: L('书架夜里哗啦响，其实是三位同学的书签。', 'Shelves rattled at night — actually three bookmarks.'),
      people: [p('lulu', '🦉', '露露', 'Lulu'), p('max', '🦁', '马克', 'Max'), p('ivy', '🐨', '艾薇', 'Ivy')],
      dims: [
        dim('book', '📚', '书', 'Book', [v('stars', '🌟', '星星书', 'Stars'), v('robot', '🤖', '机器人书', 'Robot'), v('ocean', '🌊', '海洋书', 'Ocean')]),
        dim('mark', '🔖', '书签', 'Bookmark', [v('moon', '🌙', '月亮', 'Moon'), v('leaf', '🍃', '叶子', 'Leaf'), v('bolt', '⚡', '闪电', 'Bolt')]),
      ],
      solution: { lulu: { book: 'stars', mark: 'moon' }, max: { book: 'ocean', mark: 'bolt' }, ivy: { book: 'robot', mark: 'leaf' } },
      clues: [clue(L('露露借了星星书。', 'Lulu borrowed the stars book.'), is('lulu', 'book', 'stars')), clue(L('机器人书里夹着叶子书签。', 'The robot book had the leaf bookmark.'), link('book', 'robot', 'mark', 'leaf')), clue(L('马克没有月亮书签，也没借机器人书。', 'Max had neither the moon bookmark nor the robot book.'), not('max', 'mark', 'moon'), not('max', 'book', 'robot')), clue(L('海洋书配闪电书签。', 'The ocean book used the bolt bookmark.'), link('book', 'ocean', 'mark', 'bolt'))],
      story: [L('露露的星星书闪着月亮书签。', "Lulu's stars book held the moon bookmark."), L('艾薇找到机器人书里的叶子。', 'Ivy found the leaf in the robot book.'), L('马克的海洋书和闪电书签哗啦一响，幽灵破案！', "Max's ocean book and bolt bookmark made the ghostly rattle.")],
    },
    {
      icon: '🏃', size: 4,
      title: L('运动会号码案', 'Sports Day Numbers'), brief: L('四位选手、四个项目、四个号码牌。', 'Four players, four events, four bib numbers.'),
      people: [p('ann', '🐯', '安安', 'Ann'), p('bo', '🐵', '波波', 'Bo'), p('kim', '🐶', '奇奇', 'Kim'), p('ray', '🐧', '瑞瑞', 'Ray')],
      dims: [dim('event', '🏅', '项目', 'Event', [v('run', '🏃', '短跑', 'Run'), v('jump', '🦘', '跳远', 'Jump'), v('swim', '🏊', '游泳', 'Swim'), v('throw', '🥏', '投掷', 'Throw')]), dim('num', '#', '号码', 'Number', [v('11', '①', '11号', 'No.11'), v('22', '②', '22号', 'No.22'), v('33', '③', '33号', 'No.33'), v('44', '④', '44号', 'No.44')])],
      solution: { ann: { event: 'jump', num: '22' }, bo: { event: 'run', num: '11' }, kim: { event: 'throw', num: '44' }, ray: { event: 'swim', num: '33' } },
      clues: [clue(L('波波是11号。', 'Bo wears No.11.'), is('bo', 'num', '11')), clue(L('安安参加跳远。', 'Ann enters jump.'), is('ann', 'event', 'jump')), clue(L('游泳选手是33号。', 'The swimmer is No.33.'), link('event', 'swim', 'num', '33')), clue(L('奇奇不短跑，也不是22号，更不是33号。', 'Kim neither runs, nor wears No.22, nor No.33.'), not('kim', 'event', 'run'), not('kim', 'num', '22'), not('kim', 'num', '33')), clue(L('投掷选手是44号。', 'The thrower is No.44.'), link('event', 'throw', 'num', '44'))],
      story: [L('波波戴着11号冲过终点。', 'Bo crossed the line with No.11.'), L('安安在22号牌下跳出远远一跃。', 'Ann jumped far under No.22.'), L('瑞瑞33号去游泳，奇奇44号投出飞盘。', 'Ray swam as No.33; Kim threw as No.44.')],
    },
    {
      icon: '🎨', size: 4,
      title: L('美术室颜料案', 'Art Room Paint Case'), brief: L('谁拿走了哪种颜色和工具？', 'Who took which color and tool?'),
      people: [p('mia', '🐭', '米娅', 'Mia'), p('noah', '🐮', '诺亚', 'Noah'), p('oli', '🦔', '奥利', 'Oli'), p('pia', '🐥', '皮娅', 'Pia')],
      dims: [dim('color', '🎨', '颜色', 'Color', [v('red', '🔴', '红色', 'Red'), v('blue', '🔵', '蓝色', 'Blue'), v('yellow', '🟡', '黄色', 'Yellow'), v('purple', '🟣', '紫色', 'Purple')]), dim('tool', '🧰', '工具', 'Tool', [v('brush', '🖌️', '画笔', 'Brush'), v('sponge', '🧽', '海绵', 'Sponge'), v('roller', '🧻', '滚筒', 'Roller'), v('stamp', '🔶', '印章', 'Stamp')])],
      solution: { mia: { color: 'purple', tool: 'stamp' }, noah: { color: 'red', tool: 'brush' }, oli: { color: 'yellow', tool: 'roller' }, pia: { color: 'blue', tool: 'sponge' } },
      clues: [clue(L('诺亚拿了红色。', 'Noah took red.'), is('noah', 'color', 'red')), clue(L('蓝色颜料配海绵。', 'Blue paint goes with the sponge.'), link('color', 'blue', 'tool', 'sponge')), clue(L('米娅没有画笔，也没有黄色和蓝色。', 'Mia had neither the brush, nor yellow, nor blue.'), not('mia', 'tool', 'brush'), not('mia', 'color', 'yellow'), not('mia', 'color', 'blue')), clue(L('奥利用滚筒。', 'Oli used the roller.'), is('oli', 'tool', 'roller')), clue(L('印章不是红色颜料。', 'The stamp was not with red paint.'), notlink('tool', 'stamp', 'color', 'red'))],
      story: [L('诺亚用画笔刷红色，桌子像小火车。', 'Noah brushed red like a tiny train.'), L('皮娅的蓝色海绵印出云朵。', "Pia's blue sponge made clouds."), L('奥利用黄色滚筒，米娅用紫色印章收尾。', 'Oli rolled yellow; Mia stamped purple to finish.')],
    },
    {
      icon: '🗣️', size: 4, liar: true, falseClue: 2,
      title: L('说谎的证人', 'The Lying Witness'), brief: L('四张证词中有一张是假的。找出安排，还要指出假话。', 'One of four testimonies is false. Solve the board and name the lie.'),
      people: [p('rex', '🦖', '雷克斯', 'Rex'), p('sue', '🦄', '苏苏', 'Sue'), p('tim', '🐢', '提姆', 'Tim'), p('uma', '🐝', '优玛', 'Uma')],
      dims: [dim('snack', '🍪', '点心', 'Snack', [v('cake', '🍰', '蛋糕', 'Cake'), v('apple', '🍎', '苹果', 'Apple'), v('cookie', '🍪', '饼干', 'Cookie'), v('corn', '🌽', '玉米', 'Corn')])],
      solution: { rex: { snack: 'apple' }, sue: { snack: 'cake' }, tim: { snack: 'corn' }, uma: { snack: 'cookie' } },
      clues: [clue(L('苏苏拿了蛋糕。', 'Sue took the cake.'), is('sue', 'snack', 'cake')), clue(L('雷克斯没有拿饼干。', 'Rex did not take cookies.'), not('rex', 'snack', 'cookie')), clue(L('提姆拿了苹果。', 'Tim took the apple.'), is('tim', 'snack', 'apple'), true), clue(L('优玛没有拿玉米。', 'Uma did not take corn.'), not('uma', 'snack', 'corn')), clue(L('提姆没有拿苹果。', 'Tim did not take the apple.'), not('tim', 'snack', 'apple')), clue(L('雷克斯拿了苹果。', 'Rex took the apple.'), is('rex', 'snack', 'apple'))],
      story: [L('假证词是“提姆拿了苹果”——提姆其实抱着玉米。', 'The lie was “Tim took the apple” — he held corn.'), L('雷克斯拿苹果，优玛拿饼干。', 'Rex took apple; Uma took cookies.'), L('苏苏的蛋糕没有冤枉别人，侦探团胜利！', "Sue's cake blamed nobody. Detective team wins!")],
    },
  ];



export const key = (person, dimId, val) => person + '|' + dimId + '|' + val;

export function createState(caseIndex = 0, mode = 'case') {
  return { caseIndex: ((caseIndex % CASES.length) + CASES.length) % CASES.length, mode, marks: {}, hintsLeft: 3, hintClue: -1, markMode: 'no', falsePick: null, won: false };
}
export const cur = (s) => CASES[s.caseIndex];
export const getMark = (s, person, dimId, val) => s.marks[key(person, dimId, val)] || '';
function setMark(s, person, dimId, val, mark) {
  const k = key(person, dimId, val);
  if (mark) s.marks[k] = mark; else delete s.marks[k];
}
const clone = (s) => ({ ...s, marks: { ...s.marks } });

export function ruleUsedIn(c, marks, rule) {
  const get = (pp, d, vv) => marks[key(pp, d, vv)] || '';
  if (rule.kind === 'is') return get(rule.person, rule.dimId, rule.val) === 'yes';
  if (rule.kind === 'not') return get(rule.person, rule.dimId, rule.val) === 'no';
  const peopleA = c.people.filter((p0) => get(p0.id, rule.dimA, rule.valA) === 'yes');
  if (!peopleA.length) return false;
  return peopleA.every((p0) => get(p0.id, rule.dimB, rule.valB) === (rule.neg ? 'no' : 'yes'));
}
export const ruleUsed = (s, rule) => ruleUsedIn(cur(s), s.marks, rule);
export const clueDone = (s, i) => { const c = cur(s); return i !== c.falseClue && c.clues[i].rules.every((r) => ruleUsed(s, r)); };

export function directTargets(clue) {
  return clue.rules.filter((r) => r.kind === 'is' || r.kind === 'not').map((r) => ({ ...r, mark: r.kind === 'is' ? 'yes' : 'no' }));
}
export function pendingDirectTargets(s, clue) {
  return directTargets(clue).filter((t) => getMark(s, t.person, t.dimId, t.val) !== t.mark);
}
export function nextPendingClue(s) {
  const c = cur(s);
  return c.clues.findIndex((cl, i) => i !== c.falseClue && !cl.rules.every((r) => ruleUsed(s, r)));
}
export function modeForClue(s, index) {
  if (index < 0) return 'no';
  return pendingDirectTargets(s, cur(s).clues[index])[0]?.mark || 'no';
}

function propagateYes(c, marks, person, dimId, val) {
  const d = c.dims.find((x) => x.id === dimId);
  d.values.forEach((v0) => { if (v0.id !== val && marks[key(person, dimId, v0.id)] !== 'yes') marks[key(person, dimId, v0.id)] = 'no'; });
  c.people.forEach((p0) => { if (p0.id !== person && marks[key(p0.id, dimId, val)] !== 'yes') marks[key(p0.id, dimId, val)] = 'no'; });
}
function autoYes(c, marks, person, dimId, val, events) {
  marks[key(person, dimId, val)] = 'yes';
  events.push({ person, dimId, val, mark: 'yes' });
  propagateYes(c, marks, person, dimId, val);
  const d = c.dims.find((x) => x.id === dimId);
  d.values.forEach((v0) => { if (v0.id !== val) events.push({ person, dimId, val: v0.id, mark: 'no', auto: true, derived: true }); });
  c.people.forEach((p0) => { if (p0.id !== person) events.push({ person: p0.id, dimId, val, mark: 'no', auto: true, derived: true }); });
}
function applyLinkRule(c, marks, rule, events) {
  let changed = false;
  c.people.forEach((person) => {
    const a = marks[key(person.id, rule.dimA, rule.valA)] || '';
    const b = marks[key(person.id, rule.dimB, rule.valB)] || '';
    if (rule.neg) {
      if (a === 'yes' && b === '') { marks[key(person.id, rule.dimB, rule.valB)] = 'no'; events.push({ person: person.id, dimId: rule.dimB, val: rule.valB, mark: 'no', auto: true }); changed = true; }
      if (b === 'yes' && a === '') { marks[key(person.id, rule.dimA, rule.valA)] = 'no'; events.push({ person: person.id, dimId: rule.dimA, val: rule.valA, mark: 'no', auto: true }); changed = true; }
    } else {
      /* 3D 翻新补充：正向连线的逆否——一方已排除，另一方也随之排除（旧版缺此规则，导致第 4–6 案无法结案） */
      if (a === 'no' && b === '') { marks[key(person.id, rule.dimB, rule.valB)] = 'no'; events.push({ person: person.id, dimId: rule.dimB, val: rule.valB, mark: 'no', auto: true }); changed = true; }
      if (b === 'no' && a === '') { marks[key(person.id, rule.dimA, rule.valA)] = 'no'; events.push({ person: person.id, dimId: rule.dimA, val: rule.valA, mark: 'no', auto: true }); changed = true; }
      if (a === 'yes' && b !== 'yes') { autoYes(c, marks, person.id, rule.dimB, rule.valB, events); changed = true; }
      if (b === 'yes' && a !== 'yes') { autoYes(c, marks, person.id, rule.dimA, rule.valA, events); changed = true; }
    }
  });
  return changed;
}
/** 排除法连锁：返回自动推出的事件 */
export function cascade(c, marks) {
  const events = [];
  let changed = true; let safety = 0;
  while (changed && safety < 40) {
    changed = false; safety += 1;
    c.dims.forEach((d) => {
      c.people.forEach((p0) => {
        if (d.values.some((v0) => marks[key(p0.id, d.id, v0.id)] === 'yes')) return;
        const open = d.values.filter((v0) => marks[key(p0.id, d.id, v0.id)] !== 'no');
        if (open.length === 1) { autoYes(c, marks, p0.id, d.id, open[0].id, events); changed = true; }
      });
      d.values.forEach((v0) => {
        if (c.people.some((p0) => marks[key(p0.id, d.id, v0.id)] === 'yes')) return;
        const open = c.people.filter((p0) => marks[key(p0.id, d.id, v0.id)] !== 'no');
        if (open.length === 1) { autoYes(c, marks, open[0].id, d.id, v0.id, events); changed = true; }
      });
    });
    c.clues.forEach((cl) => {
      if (cl.falseRule) return;
      cl.rules.forEach((rule) => { if (rule.kind === 'link' && applyLinkRule(c, marks, rule, events)) changed = true; });
    });
  }
  return events;
}

export function selectClue(s, index) {
  if (s.won) return s;
  const n = clone(s);
  n.hintClue = index;
  const target = pendingDirectTargets(n, cur(n).clues[index])[0];
  if (target) n.markMode = target.mark;
  return n;
}
export function setMarkMode(s, mode) { return { ...clone(s), markMode: mode }; }

/** 引导状态：与原课件一致 */
export function guideState(s) {
  const c = cur(s);
  const pr = progress(s);
  if (c.liar && pr.nonFalseDone === pr.nonFalseTotal && s.falsePick !== c.falseClue) return { step: '③', code: 'liar', canMark: false };
  if (s.hintClue < 0) return { step: '①', code: 'start', canMark: false };
  const cl = c.clues[s.hintClue];
  if (cl.falseRule) return { step: '③', code: 'liar', canMark: false };
  if (cl.rules.every((r) => ruleUsed(s, r))) return { step: '①', code: 'done', canMark: false };
  const targets = pendingDirectTargets(s, cl);
  if (!targets.length) return { step: '②', code: 'link', canMark: false };
  return { step: '②', code: 'pin', canMark: true, targets };
}

/** 在格子上钉图钉。返回 { state, result, auto } */
export function markCell(s, person, dimId, val) {
  if (s.won) return { state: s, result: 'won' };
  const g = guideState(s);
  if (!g.canMark) return { state: s, result: s.hintClue < 0 ? 'chooseFirst' : 'blocked', guide: g };
  const cl = cur(s).clues[s.hintClue];
  const targets = pendingDirectTargets(s, cl);
  const target = targets.find((t) => t.person === person && t.dimId === dimId && t.val === val);
  if (!target) return { state: s, result: 'wrongCell', targets };
  if (target.mark !== s.markMode) return { state: s, result: 'wrongPin', need: target.mark };
  const n = clone(s);
  const c = cur(n);
  setMark(n, person, dimId, val, n.markMode);
  if (n.markMode === 'yes') propagateYes(c, n.marks, person, dimId, val);
  const auto = cascade(c, n.marks);
  const completed = cl.rules.every((r) => ruleUsed(n, r));
  if (completed) {
    n.hintClue = nextPendingClue(n);
    if (n.hintClue >= 0) n.markMode = modeForClue(n, n.hintClue);
  }
  return { state: checkWin(n), result: 'ok', completed, auto, mark: target.mark, clueIndex: s.hintClue };
}

export function accuse(s, i) {
  const c = cur(s);
  if (!c.liar || s.won) return { state: s, result: 'ignored' };
  const n = clone(s);
  n.falsePick = i;
  return { state: checkWin(n), result: i === c.falseClue ? 'rightLie' : 'wrongLie' };
}

export function useHint(s) {
  if (s.hintsLeft <= 0) return { state: s, result: 'noHints' };
  const idx = nextPendingClue(s);
  if (idx < 0) return { state: s, result: cur(s).liar ? 'liar' : 'solved' };
  const n = selectClue(s, idx);
  n.hintsLeft -= 1;
  return { state: n, result: 'hint', clue: idx };
}

export function solutionYes(c, person, dimId) { return c.solution[person][dimId]; }
export function isCorrectMark(c, person, dimId, val, mark) {
  const yes = solutionYes(c, person, dimId) === val;
  return mark === 'yes' ? yes : mark === 'no' ? !yes : true;
}
export function progress(s) {
  const c = cur(s);
  let assignmentsTotal = 0; let correctYes = 0; let wrong = 0;
  c.people.forEach((p0) => c.dims.forEach((d) => {
    assignmentsTotal += 1;
    const sol = solutionYes(c, p0.id, d.id);
    if (getMark(s, p0.id, d.id, sol) === 'yes') correctYes += 1;
    d.values.forEach((v0) => { const m = getMark(s, p0.id, d.id, v0.id); if (m && !isCorrectMark(c, p0.id, d.id, v0.id, m)) wrong += 1; });
  }));
  const nonFalseTotal = c.clues.filter((_, i) => i !== c.falseClue).length;
  const nonFalseDone = c.clues.filter((cl, i) => i !== c.falseClue && cl.rules.every((r) => ruleUsed(s, r))).length;
  const cluesDone = nonFalseDone + (c.liar && s.falsePick === c.falseClue ? 1 : 0);
  return { assignmentsTotal, correctYes, wrong, cluesDone, cluesTotal: c.clues.length, nonFalseDone, nonFalseTotal };
}
export function isSolved(s) {
  const c = cur(s); const pr = progress(s);
  if (pr.correctYes !== pr.assignmentsTotal || pr.wrong > 0) return false;
  if (c.liar && s.falsePick !== c.falseClue) return false;
  return true;
}
function checkWin(s) { if (!s.won && isSolved(s)) return { ...s, won: true }; return s; }

export function starsFor(hintsUsed) { return hintsUsed <= 0 ? 3 : hintsUsed === 1 ? 2 : 1; }

export function resetCase(s, i = s.caseIndex) {
  const n = createState(i, s.mode);
  n.hintClue = nextPendingClue(n);
  n.markMode = modeForClue(n, n.hintClue);
  return n;
}
export function startState(caseIndex = 0) { return resetCase(createState(caseIndex)); }

/** 推理链：按线索顺序自动推演，逐步记录每条线索带来的变化 */
export function deductionChain(c) {
  const marks = {};
  const steps = [];
  const order = c.clues.map((_, i) => i).filter((i) => i !== c.falseClue);
  order.sort((a, b) => {
    const da = c.clues[a].rules.some((r) => r.kind !== 'link') ? 0 : 1;
    const db = c.clues[b].rules.some((r) => r.kind !== 'link') ? 0 : 1;
    return da - db || a - b;
  });
  order.forEach((ci) => {
    const cl = c.clues[ci];
    const before = { ...marks };
    const events = [];
    directTargets(cl).forEach((t) => {
      if (marks[key(t.person, t.dimId, t.val)] !== t.mark) {
        marks[key(t.person, t.dimId, t.val)] = t.mark;
        events.push({ person: t.person, dimId: t.dimId, val: t.val, mark: t.mark });
        if (t.mark === 'yes') propagateYes(c, marks, t.person, t.dimId, t.val);
      }
    });
    const auto = cascade(c, marks);
    const changed = [];
    Object.keys(marks).forEach((k) => { if (before[k] !== marks[k]) { const [person, dimId, val] = k.split('|'); changed.push({ person, dimId, val, mark: marks[k] }); } });
    steps.push({ clue: ci, events, auto, changed, marks: { ...marks } });
  });
  if (c.liar) steps.push({ clue: c.falseClue, liar: true, events: [], auto: [], changed: [], marks: { ...marks } });
  return steps;
}

/* ================= 自制案件 · Case maker ================= */
export const MAKER_PEOPLE = [p('a', '🐻', '小熊', 'Milo'), p('b', '🐰', '妮娜', 'Nina'), p('c', '🐸', '托托', 'Toto')];
export const MAKER_VALUES = [v('milk', '🥛', '牛奶', 'Milk'), v('juice', '🧃', '橙汁', 'Juice'), v('tea', '🍵', '热茶', 'Tea')];
export const MAKER_DIM = dim('drink', '🥤', '饮料', 'Drink', MAKER_VALUES);

export function permutations(arr) {
  if (arr.length <= 1) return [arr];
  const out = [];
  arr.forEach((x, i) => { permutations([...arr.slice(0, i), ...arr.slice(i + 1)]).forEach((rest) => out.push([x, ...rest])); });
  return out;
}
/** 候选分配：每个分配是 [人0的饮料, 人1的饮料, 人2的饮料] */
export const MAKER_ASSIGNMENTS = permutations(MAKER_VALUES.map((x) => x.id));

/** 所有可出的简单线索：每人 × 每饮料 × 是/不是 */
export function makerCluePool() {
  const pool = [];
  MAKER_PEOPLE.forEach((pp, pi) => MAKER_VALUES.forEach((vv) => {
    pool.push({ id: pi + ':' + vv.id + ':is', person: pi, val: vv.id, kind: 'is' });
    pool.push({ id: pi + ':' + vv.id + ':not', person: pi, val: vv.id, kind: 'not' });
  }));
  return pool;
}
export function makerClueHolds(cl, assign) {
  const got = assign[cl.person];
  return cl.kind === 'is' ? got === cl.val : got !== cl.val;
}
export function makerSolutions(clueIds) {
  const pool = makerCluePool();
  const cls = clueIds.map((id) => pool.find((x) => x.id === id)).filter(Boolean);
  return MAKER_ASSIGNMENTS.filter((a) => cls.every((cl) => makerClueHolds(cl, a)));
}
export function makerVerdict(secretIndex, clueIds) {
  const sols = makerSolutions(clueIds);
  const secret = MAKER_ASSIGNMENTS[secretIndex];
  const consistent = sols.some((a) => a.join() === secret.join());
  if (!clueIds.length) return { code: 'empty', count: sols.length, consistent };
  if (!consistent) return { code: 'contradiction', count: sols.length, consistent };
  if (sols.length === 1) return { code: 'unique', count: 1, consistent };
  return { code: 'ambiguous', count: sols.length, consistent };
}
/** 最少线索数（贪心近似搜索：穷举 3 条以内） */
export function makerMinimal(secretIndex) {
  const pool = makerCluePool().filter((cl) => makerClueHolds(cl, MAKER_ASSIGNMENTS[secretIndex]));
  for (let n = 1; n <= 3; n += 1) {
    const combo = choose(pool, n);
    for (const cs of combo) if (makerSolutions(cs.map((c) => c.id)).length === 1) return cs.map((c) => c.id);
  }
  return null;
}
function choose(arr, n) {
  if (n === 0) return [[]];
  const out = [];
  arr.forEach((x, i) => choose(arr.slice(i + 1), n - 1).forEach((rest) => out.push([x, ...rest])));
  return out;
}
