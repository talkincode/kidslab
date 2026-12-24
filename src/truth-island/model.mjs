// Pure logic inference engine for Truth Island (真话岛)
// Zero DOM / Three.js dependencies so it is fully unit-testable.

export const TRIBE = Object.freeze({
  UNKNOWN: 'unknown',
  TRUTH: 'truth',
  LIAR: 'liar',
});

export const NEXT_TRIBE = Object.freeze({
  unknown: 'truth',
  truth: 'liar',
  liar: 'unknown',
});

export function cycleTribe(current) {
  return NEXT_TRIBE[current] || TRIBE.TRUTH;
}

/**
 * Evaluate a single structured logic statement against an assignment map.
 * assignment: { [islanderId]: 'truth' | 'liar' | 'unknown' }
 * Returns: boolean | null (null when a referenced islander is still 'unknown')
 */
export function evalStatementTruth(stmt, assignment, context = {}) {
  const get = (id) => {
    const val = assignment[id];
    if (val === TRIBE.TRUTH) return true;
    if (val === TRIBE.LIAR) return false;
    return null;
  };

  switch (stmt.kind) {
    case 'is_truth': {
      const v = get(stmt.target);
      return v === null ? null : v === true;
    }
    case 'is_liar': {
      const v = get(stmt.target);
      return v === null ? null : v === false;
    }
    case 'not_truth': {
      const v = get(stmt.target);
      return v === null ? null : !v;
    }
    case 'same_tribe': {
      const a = get(stmt.a);
      const b = get(stmt.b);
      return a === null || b === null ? null : a === b;
    }
    case 'diff_tribe': {
      const a = get(stmt.a);
      const b = get(stmt.b);
      return a === null || b === null ? null : a !== b;
    }
    case 'and': {
      const left = evalStatementTruth(stmt.left, assignment, context);
      const right = evalStatementTruth(stmt.right, assignment, context);
      // Even with partial info, if either branch is definitely false, AND is false;
      // however for pedagogical clarity on islander puzzles, require both known unless short-circuiting.
      if (left === false || right === false) return false;
      if (left === null || right === null) return null;
      return left && right;
    }
    case 'or': {
      const left = evalStatementTruth(stmt.left, assignment, context);
      const right = evalStatementTruth(stmt.right, assignment, context);
      if (left === true || right === true) return true;
      if (left === null || right === null) return null;
      return left || right;
    }
    case 'road_or_moon': {
      const road = context.road ?? null;
      const moonOpen = Boolean(context.moonOpen);
      if (road === null) return moonOpen ? true : null;
      return road === stmt.road || moonOpen;
    }
    case 'moon_is_open': {
      return Boolean(context.moonOpen);
    }
    default:
      return null;
  }
}

export const CASES = Object.freeze([
  {
    id: 'badges',
    index: 0,
    type: 'badge',
    rule: { exactOneTruth: true },
    chapter: { zh: '第一案 · 双族徽章', en: 'Case 1 · Two Tribes' },
    label: { zh: '双族徽章', en: 'Badges' },
    mission: { zh: '谁只说真话？', en: 'Who always tells the truth?' },
    ruleText: {
      zh: '岛规：两位村民中恰好 1 位真话族、1 位反话族。',
      en: 'Rule: Exactly one islander is a Truth-teller and one is a Liar.',
    },
    tip: {
      zh: '点击 3D 岛民或右侧徽章贴上假设标签，观察绿色自洽环与红色矛盾弧线！',
      en: 'Click a 3D islander or badge to test a hypothesis and watch the green harmony or red clash arcs!',
    },
    hint: {
      zh: '先假设米娅是真话族：那么她说“诺亚是反话族”成立；再检查诺亚的话“米娅和我是同一族”——正好是假话，完美自洽！',
      en: 'Assume Mia tells the truth: then Noah is a liar. Check Noah’s claim “same tribe” — it is false, matching a liar!',
    },
    keyFormula: {
      zh: '排除法：假设身份 → 检验每句话 → 出现红弧矛盾即排除。',
      en: 'Elimination: Assume tribes → Check every quote → Red clash eliminates the case.',
    },
    islanders: [
      {
        id: 'mia',
        name: { zh: '米娅', en: 'Mia' },
        role: { zh: '珊瑚探险家', en: 'Coral Explorer' },
        pos: [-2.35, 0, 0.35],
        color: '#ef5b4c',
        hatColor: '#f5d08a',
        quote: { zh: '“诺亚是反话族。”', en: '"Noah is a liar."' },
        statement: { kind: 'is_liar', target: 'noah' },
        arcTarget: 'noah',
      },
      {
        id: 'noah',
        name: { zh: '诺亚', en: 'Noah' },
        role: { zh: '海港水手', en: 'Harbor Sailor' },
        pos: [2.35, 0, 0.35],
        color: '#2563eb',
        hatColor: '#facc15',
        quote: { zh: '“米娅和我是同一族。”', en: '"Mia and I are the same tribe."' },
        statement: { kind: 'same_tribe', a: 'mia', b: 'noah' },
        arcTarget: 'mia',
      },
    ],
  },
  {
    id: 'trio',
    index: 1,
    type: 'badge',
    rule: {},
    chapter: { zh: '第二案 · 三人议会', en: 'Case 2 · Trio Council' },
    label: { zh: '三人议会', en: 'Trio' },
    mission: { zh: '拆解“与 (AND)”和“非 (NOT)”', en: 'Unpack AND & NOT Clues' },
    ruleText: {
      zh: '岛规：三位岛民各自遵守真话族/反话族铁律，人数不限，纯靠逻辑推演！',
      en: 'Rule: Each islander strictly follows their tribe; any count is allowed — pure logic!',
    },
    tip: {
      zh: '“A 且 B”必须两边都为真才成立；“非 A”会把真假翻转。试试点亮所有绿色自洽环！',
      en: '“A AND B” needs both parts true; “NOT A” flips truth. Light up all three green rings!',
    },
    hint: {
      zh: '如果米娅说真话，诺亚就得是真话族；可诺亚说“米娅不是真话族”，立刻撞出红弧矛盾！所以米娅必是反话族。',
      en: 'If Mia told the truth, Noah would be Truth too — yet Noah says Mia is NOT Truth! Contradiction! So Mia must be a Liar.',
    },
    keyFormula: {
      zh: 'AND 与：两边都真才为真。NOT 非：把真假翻转。',
      en: 'AND: true only if both parts are true. NOT: flips true and false.',
    },
    islanders: [
      {
        id: 'mia',
        name: { zh: '米娅', en: 'Mia' },
        role: { zh: '珊瑚探险家', en: 'Coral Explorer' },
        pos: [-2.85, 0, 0.95],
        color: '#ef5b4c',
        hatColor: '#f5d08a',
        quote: {
          zh: '“诺亚是真话族，并且里奥是反话族。”',
          en: '"Noah is Truth, AND Leo is a Liar."',
        },
        statement: {
          kind: 'and',
          left: { kind: 'is_truth', target: 'noah' },
          right: { kind: 'is_liar', target: 'leo' },
        },
        arcTarget: 'noah',
      },
      {
        id: 'noah',
        name: { zh: '诺亚', en: 'Noah' },
        role: { zh: '海港水手', en: 'Harbor Sailor' },
        pos: [0, 0, -1.65],
        color: '#2563eb',
        hatColor: '#facc15',
        quote: { zh: '“米娅不是真话族。”', en: '"Mia is NOT a Truth-teller."' },
        statement: { kind: 'not_truth', target: 'mia' },
        arcTarget: 'mia',
      },
      {
        id: 'leo',
        name: { zh: '里奥', en: 'Leo' },
        role: { zh: '岛屿植物学家', en: 'Island Botanist' },
        pos: [2.85, 0, 0.95],
        color: '#10b981',
        hatColor: '#d97706',
        quote: {
          zh: '“诺亚和我都说真话。”',
          en: '"Both Noah and I tell the truth."',
        },
        statement: {
          kind: 'and',
          left: { kind: 'is_truth', target: 'noah' },
          right: { kind: 'is_truth', target: 'leo' },
        },
        arcTarget: 'noah',
      },
    ],
  },
  {
    id: 'moon-gate',
    index: 2,
    type: 'road',
    moonOpen: false,
    correctRoad: 'left',
    chapter: { zh: '第三案 · 月门岔路', en: 'Case 3 · Moon Gate' },
    label: { zh: '月门岔路', en: 'Moon Gate' },
    mission: { zh: '宝藏在哪条路？', en: 'Which road hides the treasure?' },
    ruleText: {
      zh: '已知：米娅是真话族，诺亚是反话族。看背后 3D 石砌月门——它现在紧紧关着！',
      en: 'Known: Mia is Truth, Noah is a Liar. Look at the 3D stone Moon Gate — it is tightly CLOSED!',
    },
    tip: {
      zh: '真话族的“A 或 B”至少一边要为真；既然“月门开着”为假，宝藏只剩唯一去处！',
      en: 'For a Truth-teller’s “A OR B” to hold when B (“gate open”) is false, A must be true!',
    },
    hint: {
      zh: '月门关着，所以“月门开着”是假的（也正好印证诺亚在说假话）。为了让米娅的“左边 或 月门开着”为真，宝藏只能在左边！',
      en: 'The gate is closed, so “gate open” is false (confirming Noah’s lie). For Mia’s OR to be true, the treasure must be on the Left!',
    },
    keyFormula: {
      zh: 'OR 或：至少一边为真才成立；一边被现场证据排除，另一边必为真。',
      en: 'OR: true when at least one side holds; eliminate one side and the other must hold.',
    },
    islanders: [
      {
        id: 'mia',
        name: { zh: '米娅', en: 'Mia' },
        role: { zh: '已知：真话族', en: 'Known: Truth' },
        fixedTribe: 'truth',
        pos: [-2.45, 0, 0.55],
        color: '#ef5b4c',
        hatColor: '#f5d08a',
        quote: {
          zh: '“宝藏在左边，或者月门开着。”',
          en: '"Treasure is Left, OR the Moon Gate is open."',
        },
        statement: { kind: 'road_or_moon', road: 'left' },
        arcTarget: 'gate',
      },
      {
        id: 'noah',
        name: { zh: '诺亚', en: 'Noah' },
        role: { zh: '已知：反话族', en: 'Known: Liar' },
        fixedTribe: 'liar',
        pos: [2.45, 0, 0.55],
        color: '#2563eb',
        hatColor: '#facc15',
        quote: {
          zh: '“月门现在正开着呢！”',
          en: '"The Moon Gate is wide open right now!"',
        },
        statement: { kind: 'moon_is_open' },
        arcTarget: 'gate',
      },
    ],
  },
  {
    id: 'two-guards',
    index: 3,
    type: 'guards',
    correctRoad: 'left',
    wrongRoad: 'right',
    magicQuestionIndex: 2,
    chapter: { zh: '最终案 · 双守卫神问题', en: 'Final · Two Guards' },
    label: { zh: '传说一问', en: 'Two Guards' },
    mission: { zh: '问出绝不会失败的一问', en: 'Ask the fail-safe question' },
    ruleText: {
      zh: '两位守卫中一位永远说真话、一位永远说假话，但你不知道谁是谁，只能问 1 个问题！',
      en: 'One guard always tells the truth, one always lies — you don’t know who is who, and get ONE question!',
    },
    tip: {
      zh: '好问题能消掉“我问到谁”的不确定性：让两位守卫都指向同一条错路，然后反着走！',
      en: 'A legendary question cancels out who you asked: make BOTH guards point to the wrong road, then walk the opposite way!',
    },
    hint: {
      zh: '试着把“另一位守卫的回答”套进问题里！真话守卫会如实转述骗子的错路，骗子守卫会歪曲真话者的对路——两人都指错路！',
      en: 'Nest the other guard’s answer inside your question! Truth relays Liar’s wrong road; Liar flips Truth’s right road — both point wrong!',
    },
    keyFormula: {
      zh: '双重反转：真(假(对路)) = 假(真(对路)) = 错路 → 反着走必赢！',
      en: 'Double flip: Truth(Liar(Right)) = Liar(Truth(Right)) = Wrong → go opposite!',
    },
    questions: [
      {
        id: 'direct',
        text: { zh: '“哪条路有宝藏？”', en: '"Which road has the treasure?"' },
        result: {
          zh: '直接问路不行：真话守卫指左路，反话守卫指右路——你还不知道谁在说真话！',
          en: 'Too direct: Truth points Left, Liar points Right — you still cannot tell who is who!',
        },
        truthPoints: 'left',
        liarPoints: 'right',
        isMagic: false,
      },
      {
        id: 'self',
        text: { zh: '“你是真话族吗？”', en: '"Are you a Truth-teller?"' },
        result: {
          zh: '两位守卫都会回答“是”：真话族如实说“是”，反话族会对自己身份说反话也说“是”！',
          en: 'Both answer “Yes”: Truth says yes honestly, Liar lies about being a liar and also says yes!',
        },
        truthPoints: null,
        liarPoints: null,
        isMagic: false,
      },
      {
        id: 'nested',
        text: {
          zh: '“如果我问另一位，他会指哪条路？”',
          en: '"If I asked the other guard, which road would they point to?"',
        },
        result: {
          zh: '神问题问对了！不管问哪位守卫，两人都会齐刷刷指向右边的错误道路！现在选相反的路吧！',
          en: 'Bullseye! Whichever guard you ask, BOTH point to the Right (wrong) road! Now pick the opposite road!',
        },
        truthPoints: 'right',
        liarPoints: 'right',
        isMagic: true,
      },
    ],
    islanders: [
      {
        id: 'guardA',
        name: { zh: '守卫甲', en: 'Guard A' },
        role: { zh: '身份未知', en: 'Unknown Tribe' },
        pos: [-2.35, 0, 0.35],
        color: '#b45309',
        hatColor: '#fcd34d',
        quote: { zh: '“你只能问一个问题。”', en: '"You may ask only one question."' },
      },
      {
        id: 'guardB',
        name: { zh: '守卫乙', en: 'Guard B' },
        role: { zh: '身份未知', en: 'Unknown Tribe' },
        pos: [2.35, 0, 0.35],
        color: '#475569',
        hatColor: '#cbd5e1',
        quote: { zh: '“选好问题，我来回答。”', en: '"Pick your question and I will answer."' },
      },
    ],
  },
]);

/**
 * Sandbox statement templates for 2 or 3 islanders.
 */
export const SANDBOX_TEMPLATES = Object.freeze([
  {
    id: 'other_liar',
    label: { zh: '下一位是反话族', en: 'Next islander is a Liar' },
    build: (selfId, ids) => {
      const target = ids[(ids.indexOf(selfId) + 1) % ids.length];
      return { kind: 'is_liar', target, arcTarget: target };
    },
    quote: (selfId, ids, names, lang) => {
      const target = ids[(ids.indexOf(selfId) + 1) % ids.length];
      const n = names[target][lang];
      return lang === 'zh' ? `“${n}是反话族。”` : `"${n} is a Liar."`;
    },
  },
  {
    id: 'other_truth',
    label: { zh: '下一位是真话族', en: 'Next islander is Truth' },
    build: (selfId, ids) => {
      const target = ids[(ids.indexOf(selfId) + 1) % ids.length];
      return { kind: 'is_truth', target, arcTarget: target };
    },
    quote: (selfId, ids, names, lang) => {
      const target = ids[(ids.indexOf(selfId) + 1) % ids.length];
      const n = names[target][lang];
      return lang === 'zh' ? `“${n}是真话族。”` : `"${n} is Truth."`;
    },
  },
  {
    id: 'same_next',
    label: { zh: '我和下一位同族', en: 'Next & I are same tribe' },
    build: (selfId, ids) => {
      const target = ids[(ids.indexOf(selfId) + 1) % ids.length];
      return { kind: 'same_tribe', a: selfId, b: target, arcTarget: target };
    },
    quote: (selfId, ids, names, lang) => {
      const target = ids[(ids.indexOf(selfId) + 1) % ids.length];
      const n = names[target][lang];
      return lang === 'zh' ? `“我和${n}是同一族。”` : `"${n} and I are the same tribe."`;
    },
  },
  {
    id: 'diff_next',
    label: { zh: '我和下一位不同族', en: 'Next & I are different' },
    build: (selfId, ids) => {
      const target = ids[(ids.indexOf(selfId) + 1) % ids.length];
      return { kind: 'diff_tribe', a: selfId, b: target, arcTarget: target };
    },
    quote: (selfId, ids, names, lang) => {
      const target = ids[(ids.indexOf(selfId) + 1) % ids.length];
      const n = names[target][lang];
      return lang === 'zh' ? `“我和${n}不是同一族。”` : `"${n} and I are different tribes."`;
    },
  },
  {
    id: 'self_liar',
    label: { zh: '我自己是反话族（悖论！）', en: 'I am a Liar (Paradox!)' },
    build: (selfId) => ({ kind: 'is_liar', target: selfId, arcTarget: selfId }),
    quote: (_selfId, _ids, _names, lang) =>
      lang === 'zh' ? '“我自己是反话族。”' : '"I myself am a Liar."',
  },
]);

export function createInitialAssignment(islanders) {
  const map = {};
  for (const person of islanders) {
    map[person.id] = person.fixedTribe || TRIBE.UNKNOWN;
  }
  return map;
}

/**
 * Evaluate all statements and rules for a badge-type case or sandbox configuration.
 */
export function evaluateBadgePuzzle(islanders, assignment, rule = {}) {
  const checks = islanders.map((person) => {
    const tribe = assignment[person.id] || TRIBE.UNKNOWN;
    const stmtTruth = evalStatementTruth(person.statement, assignment);
    if (tribe === TRIBE.UNKNOWN || stmtTruth === null) {
      return {
        id: person.id,
        tribe,
        stmtTruth,
        status: 'incomplete',
        arcTarget: person.arcTarget || null,
      };
    }
    const expectedTruth = tribe === TRIBE.TRUTH;
    const consistent = stmtTruth === expectedTruth;
    return {
      id: person.id,
      tribe,
      stmtTruth,
      status: consistent ? 'consistent' : 'contradiction',
      arcTarget: person.arcTarget || null,
    };
  });

  const allAssigned = islanders.every(
    (p) => assignment[p.id] === TRIBE.TRUTH || assignment[p.id] === TRIBE.LIAR,
  );

  let ruleViolation = null;
  if (allAssigned && rule?.exactOneTruth) {
    const truthCount = islanders.filter((p) => assignment[p.id] === TRIBE.TRUTH).length;
    if (truthCount !== 1) {
      ruleViolation = 'exactOneTruth';
    }
  }

  const contradictionCount = checks.filter((c) => c.status === 'contradiction').length;
  const consistentCount = checks.filter((c) => c.status === 'consistent').length;
  const solved =
    allAssigned &&
    !ruleViolation &&
    contradictionCount === 0 &&
    consistentCount === islanders.length;

  return {
    checks,
    allAssigned,
    ruleViolation,
    contradictionCount,
    consistentCount,
    solved,
  };
}

/**
 * Generate the complete 2^n truth table for a set of islanders & optional rule.
 */
export function buildTruthTable(islanders, rule = {}) {
  const n = islanders.length;
  const rows = [];
  const total = 1 << n;
  for (let mask = 0; mask < total; mask++) {
    const assignment = {};
    for (let i = 0; i < n; i++) {
      // Bit 0 -> Truth first for neat ordering (T,T -> T,F -> F,T -> F,F)
      const isTruth = ((mask >> (n - 1 - i)) & 1) === 0;
      assignment[islanders[i].id] = isTruth ? TRIBE.TRUTH : TRIBE.LIAR;
    }
    const evalResult = evaluateBadgePuzzle(islanders, assignment, rule);
    rows.push({
      assignment,
      valid: evalResult.solved,
      ruleViolation: evalResult.ruleViolation,
      contradictionCount: evalResult.contradictionCount,
      checks: evalResult.checks,
    });
  }
  const solutions = rows.filter((r) => r.valid);
  const verdict =
    solutions.length === 0
      ? 'paradox'
      : solutions.length === 1
        ? 'unique'
        : 'multiple';
  return { rows, solutions, verdict };
}

/**
 * Evaluate Case 2 (Moon Gate OR + NOT) road choice.
 */
export function evaluateMoonGateChoice(road, moonOpen = false) {
  const caseDef = CASES[2];
  const assignment = createInitialAssignment(caseDef.islanders);
  const miaStmt = evalStatementTruth(caseDef.islanders[0].statement, assignment, {
    road,
    moonOpen,
  });
  const noahStmt = evalStatementTruth(caseDef.islanders[1].statement, assignment, {
    road,
    moonOpen,
  });
  // Mia is truth -> miaStmt must be true; Noah is liar -> noahStmt must be false
  const miaConsistent = miaStmt === true;
  const noahConsistent = noahStmt === false;
  return {
    road,
    moonOpen,
    miaConsistent,
    noahConsistent,
    solved: miaConsistent && noahConsistent,
  };
}

/**
 * Evaluate Case 3 (Two Guards) question & final road choice.
 */
export function evaluateGuardQuestion(questionIndex) {
  const caseDef = CASES[3];
  const q = caseDef.questions[questionIndex];
  if (!q) return null;
  return {
    index: questionIndex,
    id: q.id,
    isMagic: q.isMagic,
    truthPoints: q.truthPoints,
    liarPoints: q.liarPoints,
    bothPointSameWrongRoad:
      q.truthPoints !== null &&
      q.truthPoints === q.liarPoints &&
      q.truthPoints === caseDef.wrongRoad,
  };
}

export function evaluateGuardFinalRoad(road, magicAsked) {
  const caseDef = CASES[3];
  return {
    road,
    magicAsked: Boolean(magicAsked),
    solved: Boolean(magicAsked) && road === caseDef.correctRoad,
  };
}

/**
 * Build dynamic sandbox islander list from template ids.
 */
export function buildSandboxIslanders(count, templateIds, lang = 'zh') {
  const base = [
    {
      id: 'mia',
      name: { zh: '米娅', en: 'Mia' },
      role: { zh: '自由工坊', en: 'Sandbox' },
      pos: count === 2 ? [-2.35, 0, 0.35] : [-2.85, 0, 0.95],
      color: '#ef5b4c',
      hatColor: '#f5d08a',
    },
    {
      id: 'noah',
      name: { zh: '诺亚', en: 'Noah' },
      role: { zh: '自由工坊', en: 'Sandbox' },
      pos: count === 2 ? [2.35, 0, 0.35] : [0, 0, -1.65],
      color: '#2563eb',
      hatColor: '#facc15',
    },
    {
      id: 'leo',
      name: { zh: '里奥', en: 'Leo' },
      role: { zh: '自由工坊', en: 'Sandbox' },
      pos: [2.85, 0, 0.95],
      color: '#10b981',
      hatColor: '#d97706',
    },
  ].slice(0, count);

  const ids = base.map((p) => p.id);
  const names = Object.fromEntries(base.map((p) => [p.id, p.name]));

  return base.map((person, idx) => {
    const tplId = templateIds[idx] || SANDBOX_TEMPLATES[0].id;
    const tpl = SANDBOX_TEMPLATES.find((t) => t.id === tplId) || SANDBOX_TEMPLATES[0];
    const built = tpl.build(person.id, ids);
    return {
      ...person,
      templateId: tpl.id,
      statement: built,
      arcTarget: built.arcTarget,
      quote: {
        zh: tpl.quote(person.id, ids, names, 'zh'),
        en: tpl.quote(person.id, ids, names, 'en'),
      },
      quoteText: tpl.quote(person.id, ids, names, lang),
    };
  });
}
