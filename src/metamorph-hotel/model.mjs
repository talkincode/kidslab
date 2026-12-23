/**
 * Metamorphosis Hotel — Pure biological life-cycle & metamorphosis model (no DOM).
 * Covers three guests:
 *  1. butterfly   (Complete metamorphosis · 4 stages: egg -> larva -> pupa -> adult)
 *  2. frog        (Amphibian metamorphosis · 4 stages: egg -> tadpole -> froglet -> adult)
 *  3. grasshopper (Incomplete metamorphosis · 3 stages: egg -> nymph -> adult, NO pupa)
 */

export const MAX_DAY = 35;

export const METAMORPHOSIS_TYPES = {
  complete: {
    id: 'complete',
    zh: '完全变态',
    en: 'Complete Metamorphosis',
    stageSummaryZh: '4 阶段（含蛹期）',
    stageSummaryEn: '4 stages (with pupa)',
    hasPupa: true,
  },
  amphibian: {
    id: 'amphibian',
    zh: '两栖变态',
    en: 'Amphibian Metamorphosis',
    stageSummaryZh: '4 阶段（水生→水陆）',
    stageSummaryEn: '4 stages (aquatic → land)',
    hasPupa: false,
  },
  incomplete: {
    id: 'incomplete',
    zh: '不完全变态',
    en: 'Incomplete Metamorphosis',
    stageSummaryZh: '3 阶段（无蛹期！）',
    stageSummaryEn: '3 stages (NO pupa!)',
    hasPupa: false,
  },
};

export const GUESTS = [
  {
    id: 'butterfly',
    roomNum: 1,
    icon: '🦋',
    accent: '#f59e0b',
    metamorphosisType: 'complete',
    hasPupa: true,
    name: { zh: '1 号房 · 帝王蝶', en: 'Room 1 · Monarch Butterfly' },
    shortName: { zh: '帝王蝶', en: 'Butterfly' },
    habitatTheme: { zh: '马利筋阳光花枝', en: 'Sunny Milkweed Garden' },
    nicheNote: {
      zh: '幼虫啃马利筋叶片，成虫吸食花蜜——分食不同食物，减少同种竞争！',
      en: 'Larvae chew milkweed leaves while adults sip nectar — splitting diets reduces competition!',
    },
    stages: [
      {
        id: 'egg',
        startDay: 0,
        endDay: 4,
        icon: '🥚',
        name: { zh: '卵（珍珠小卵）', en: 'Egg (Pearl Eggs)' },
        shortName: { zh: '卵', en: 'Egg' },
        habitat: { zh: '马利筋嫩叶背面', en: 'Underside of milkweed leaf' },
        breathing: { zh: '卵壳微孔气体交换', en: 'Gas exchange via shell pores' },
        feeding: { zh: '消耗卵黄营养', en: 'Nourished by egg yolk' },
        xrayTitle: { zh: '叶片庇护与胚芽发育', en: 'Leaf Shelter & Embryo' },
        xrayTags: [
          { zh: '产在寄主叶背防天敌', en: 'Hidden under host leaf' },
          { zh: '内部胚芽快速分裂', en: 'Rapid embryo growth' },
        ],
        fact: {
          zh: '雌蝶把珍珠般的小卵产在马利筋叶片背面，毛毛虫一孵化就能立刻吃到第一口嫩叶。',
          en: 'Female monarchs lay pearl-like eggs on milkweed leaves so hatchlings have food immediately.',
        },
      },
      {
        id: 'larva',
        startDay: 4,
        endDay: 16,
        icon: '🐛',
        name: { zh: '幼虫（彩纹毛毛虫）', en: 'Larva (Caterpillar)' },
        shortName: { zh: '毛毛虫', en: 'Larva' },
        habitat: { zh: '马利筋嫩叶与茎秆', en: 'Milkweed leaves & stems' },
        breathing: { zh: '体侧气门 + 气管系统', en: 'Side spiracles & tracheae' },
        feeding: { zh: '咀嚼式口器 · 猛啃叶片', en: 'Chewing jaws · Eats leaves' },
        xrayTitle: { zh: '咀嚼式口器 · 疯狂蓄能', en: 'Chewing Mouthparts · Fueling Up' },
        xrayTags: [
          { zh: '咀嚼式口器啃食嫩叶', en: 'Chewing mouthparts' },
          { zh: '多节身体多次蜕皮长大', en: 'Molts several times' },
        ],
        fact: {
          zh: '毛毛虫是“干饭机器”，用咀嚼式口器日夜啃食嫩叶，为接下来的蛹期大改造攒足能量。',
          en: 'Caterpillars are eating machines with chewing jaws, storing energy for the pupal transformation.',
        },
      },
      {
        id: 'pupa',
        startDay: 16,
        endDay: 27,
        icon: '🟢',
        name: { zh: '蛹（翠绿金点蝶蛹）', en: 'Pupa (Jade Chrysalis)' },
        shortName: { zh: '蝶蛹', en: 'Pupa' },
        habitat: { zh: '倒挂于树枝下方', en: 'Hanging under a twig' },
        breathing: { zh: '蛹壳气门微弱呼吸', en: 'Gentle spiracle breathing' },
        feeding: { zh: '不进食 · 消耗储备能量', en: 'No eating · Uses stored fat' },
        xrayTitle: { zh: '蛹内器官与翅芽大重组！', en: 'Internal Wing & Organ Rebuild!' },
        xrayTags: [
          { zh: '表面静止 · 内部剧烈重组', en: 'Still outside · Active inside' },
          { zh: '卷曲翅芽与虹吸管成形', en: 'Folded wings & proboscis form' },
        ],
        fact: {
          zh: '完全变态最神奇的阶段！蝶蛹外表安静不吃不动，内部却在拆解幼虫结构、重新拼装出蝶翼与长喙。',
          en: 'The magic of complete metamorphosis! Inside the quiet jade shell, tissues reorganize into wings and eyes.',
        },
      },
      {
        id: 'adult',
        startDay: 27,
        endDay: MAX_DAY,
        icon: '🦋',
        name: { zh: '成虫（帝王蝶）', en: 'Adult (Monarch Butterfly)' },
        shortName: { zh: '帝王蝶', en: 'Adult' },
        habitat: { zh: '阳光花丛与空中', en: 'Sunny flowers & open air' },
        breathing: { zh: '胸腹气门 + 高效气管', en: 'Spiracles & tracheal tubes' },
        feeding: { zh: '虹吸式口器 · 吸食花蜜', en: 'Siphoning proboscis · Nectar' },
        xrayTitle: { zh: '虹吸式口器 · 展翅采蜜', en: 'Siphoning Proboscis · Flight' },
        xrayTags: [
          { zh: '卷曲虹吸管吸花蜜', en: 'Coiled nectar proboscis' },
          { zh: '与幼虫分食，减少竞争', en: 'New diet avoids competition' },
        ],
        fact: {
          zh: '破蛹成蝶后，口器从“剪刀”变成“吸管”，飞向花朵吸食花蜜并繁殖后代，开启新一轮生命循环。',
          en: 'Emerging with a coiled proboscis and orange-black wings, the adult sips nectar and continues the cycle.',
        },
      },
    ],
  },
  {
    id: 'frog',
    roomNum: 2,
    icon: '🐸',
    accent: '#10b981',
    metamorphosisType: 'amphibian',
    hasPupa: false,
    name: { zh: '2 号房 · 绿树蛙', en: 'Room 2 · Green Tree Frog' },
    shortName: { zh: '绿树蛙', en: 'Frog' },
    habitatTheme: { zh: '透明水陆生态池', en: 'Aquatic & Lily-Pad Pond' },
    nicheNote: {
      zh: '从水生用鳃呼吸的蝌蚪，一步步蜕变为水陆两栖、用肺和皮肤呼吸的成蛙！',
      en: 'Transforms from a gill-breathing aquatic tadpole into a lung-and-skin-breathing amphibian!',
    },
    stages: [
      {
        id: 'egg',
        startDay: 0,
        endDay: 5,
        icon: '🫧',
        name: { zh: '蛙卵团（果冻状）', en: 'Frogspawn (Jelly Eggs)' },
        shortName: { zh: '蛙卵', en: 'Eggs' },
        habitat: { zh: '清澈池水表面水草间', en: 'Floating among pond weeds' },
        breathing: { zh: '胶质卵膜水中溶氧交换', en: 'Dissolved oxygen in water' },
        feeding: { zh: '吸收卵黄养分', en: 'Absorbs yolk nutrients' },
        xrayTitle: { zh: '透明果冻保护层', en: 'Protective Jelly Layer' },
        xrayTags: [
          { zh: '胶质包裹防干涸与碰撞', en: 'Jelly cushions & hydrates' },
          { zh: '黑色卵核吸收阳光升温', en: 'Dark cores absorb sunlight' },
        ],
        fact: {
          zh: '青蛙把成团的透明果冻状蛙卵产在池水中，清澈的池水为胚胎提供氧气和恒温庇护。',
          en: 'Frogs lay clusters of jelly-coated eggs in calm pond water for oxygen and gentle protection.',
        },
      },
      {
        id: 'tadpole',
        startDay: 5,
        endDay: 16,
        icon: '🐟',
        name: { zh: '小蝌蚪（水生幼体）', en: 'Tadpole (Aquatic Larva)' },
        shortName: { zh: '蝌蚪', en: 'Tadpole' },
        habitat: { zh: '池塘水下自由畅游', en: 'Swimming underwater' },
        breathing: { zh: '外鳃 / 内鳃水中呼吸', en: 'Gills breathe underwater' },
        feeding: { zh: '刮食藻类与水草碎屑', en: 'Grazes pond algae' },
        xrayTitle: { zh: '外鳃水呼吸 · 长尾推进', en: 'Aquatic Gills · Swimming Tail' },
        xrayTags: [
          { zh: '用鳃提取水中溶解氧', en: 'Gills extract pond oxygen' },
          { zh: '细长尾鳍左右摆动游水', en: 'Long tail powers swimming' },
        ],
        fact: {
          zh: '小蝌蚪没有腿，靠长尾巴像小鱼一样摆动游水，用鳃在水下呼吸并啃食微藻。',
          en: 'Legless tadpoles swim like tiny fish with their long tails, breathing underwater through gills.',
        },
      },
      {
        id: 'froglet',
        startDay: 16,
        endDay: 26,
        icon: '🦎',
        name: { zh: '长腿幼蛙（水陆过渡）', en: 'Froglet (Transition)' },
        shortName: { zh: '幼蛙', en: 'Froglet' },
        habitat: { zh: '浅水边与青苔岸坡', en: 'Shallow water & mossy shore' },
        breathing: { zh: '鳃退化 · 肺开始工作', en: 'Gills shrink · Lungs start' },
        feeding: { zh: '吸收尾部营养 + 捕小虫', en: 'Absorbs tail + tiny bugs' },
        xrayTitle: { zh: '先长后腿再长前腿 · 尾渐短', en: 'Legs Emerge · Tail Absorbs' },
        xrayTags: [
          { zh: '后腿先长出，前腿随后出现', en: 'Hind legs first, then front' },
          { zh: '尾巴营养被身体吸收变短', en: 'Tail shrinks & recycles' },
        ],
        fact: {
          zh: '幼蛙正处于水陆大转折：先长后腿再长前腿，尾巴慢慢被身体吸收，肺部逐渐接管呼吸。',
          en: 'During transition, hind then front legs grow, the tail is absorbed for energy, and lungs develop.',
        },
      },
      {
        id: 'adult',
        startDay: 26,
        endDay: MAX_DAY,
        icon: '🐸',
        name: { zh: '绿树蛙（两栖成蛙）', en: 'Adult Green Tree Frog' },
        shortName: { zh: '成蛙', en: 'Adult' },
        habitat: { zh: '绿色荷叶与湿润水岸', en: 'Lily pads & damp shore' },
        breathing: { zh: '肺 + 湿润皮肤协同呼吸', en: 'Lungs + moist skin breathing' },
        feeding: { zh: '弹射粘舌捕食飞虫', en: 'Sticky tongue catches bugs' },
        xrayTitle: { zh: '肺与湿润皮肤两栖呼吸', en: 'Lungs + Moist Skin Breathing' },
        xrayTags: [
          { zh: '尾巴完全消失 · 强健后腿跳跃', en: 'No tail · Powerful leaping legs' },
          { zh: '肺 + 湿润皮肤共同换气', en: 'Lungs & moist skin breathe' },
        ],
        fact: {
          zh: '成蛙跃上荷叶！它用肺和湿润的皮肤一起呼吸，强健的后腿让它既能水中蹬泳也能陆地弹跳。',
          en: 'Now amphibious on its lily pad, the adult breathes with lungs and moist skin and leaps powerfully.',
        },
      },
    ],
  },
  {
    id: 'grasshopper',
    roomNum: 3,
    icon: '🦗',
    accent: '#84cc16',
    metamorphosisType: 'incomplete',
    hasPupa: false,
    name: { zh: '3 号房 · 绿蝗虫', en: 'Room 3 · Green Grasshopper' },
    shortName: { zh: '绿蝗虫', en: 'Grasshopper' },
    habitatTheme: { zh: '阳光青草甸与暖土坡', en: 'Sunny Meadow & Soil Slope' },
    nicheNote: {
      zh: '不完全变态只有 3 阶段、没有蛹期！若虫长得就像迷你成虫，靠一次次蜕皮长出完整翅膀。',
      en: 'Incomplete metamorphosis has only 3 stages and NO pupa! Nymphs look like mini adults and molt to grow.',
    },
    stages: [
      {
        id: 'egg',
        startDay: 0,
        endDay: 7,
        icon: '🫘',
        name: { zh: '卵鞘（土中越冬）', en: 'Egg Pod (In Warm Soil)' },
        shortName: { zh: '卵鞘', en: 'Egg Pod' },
        habitat: { zh: '温暖松软的草坡土壤中', en: 'Buried in warm meadow soil' },
        breathing: { zh: '土壤孔隙微弱透气', en: 'Air pores in warm soil' },
        feeding: { zh: '依赖卵内储存养分', en: 'Uses stored egg yolk' },
        xrayTitle: { zh: '土中泡沫卵鞘庇护', en: 'Foam-Protected Soil Pod' },
        xrayTags: [
          { zh: '数十枚长卵排在保护卵鞘里', en: 'Eggs packed in foam pod' },
          { zh: '温暖土壤挡风保温', en: 'Soil insulates until spring' },
        ],
        fact: {
          zh: '蝗虫把一束长形虫卵产在松软的土坡里，裹上保护性卵鞘，等天气回暖再破土而出。',
          en: 'Grasshoppers tuck a foam-wrapped pod of eggs into warm soil until sunny weather triggers hatching.',
        },
      },
      {
        id: 'nymph',
        startDay: 7,
        endDay: 23,
        icon: '🌱',
        name: { zh: '若虫（无蛹期 · 蜕皮长大）', en: 'Nymph (No Pupa · Molts)' },
        shortName: { zh: '若虫', en: 'Nymph' },
        habitat: { zh: '青草叶尖与阳光草甸', en: 'Grass blades & sunny meadow' },
        breathing: { zh: '体侧气门 + 气管呼吸', en: 'Spiracles & tracheae' },
        feeding: { zh: '咀嚼式口器 · 啃食青草', en: 'Chewing jaws · Eats grass' },
        xrayTitle: { zh: '跳过蛹期！迷你外形 + 短翅芽', en: 'Skips Pupa! Mini Body + Wing Pads' },
        xrayTags: [
          { zh: '无蛹期 · 外形已像缩小版成虫', en: 'NO pupa · Mini-adult shape' },
          { zh: '仅有短短翅芽，靠多次蜕皮长大', en: 'Short wing pads grow via molts' },
        ],
        fact: {
          zh: '注意看！蝗虫没有“毛毛虫”也没有“蛹期”。刚孵出的若虫就长着六条腿和触角，只是翅膀还是短短的翅芽。',
          en: 'Notice the difference: NO caterpillar and NO pupa! Nymphs hatch looking like tiny wingless adults and grow by molting.',
        },
      },
      {
        id: 'adult',
        startDay: 23,
        endDay: MAX_DAY,
        icon: '🦗',
        name: { zh: '成年绿蝗虫（完整双翅）', en: 'Adult Green Grasshopper' },
        shortName: { zh: '成虫', en: 'Adult' },
        habitat: { zh: '高草丛与阳光低空', en: 'Tall grass & breezy air' },
        breathing: { zh: '胸腹气门 + 发达气囊', en: 'Spiracles & air sacs' },
        feeding: { zh: '咀嚼式口器 · 啃食草叶', en: 'Chewing jaws · Eats grass' },
        xrayTitle: { zh: '末次蜕皮 · 展开完整双翅', en: 'Final Molt · Full Wings' },
        xrayTags: [
          { zh: '全程跳过蛹期，直接蜕皮成虫', en: 'Skipped pupa completely' },
          { zh: '修长后腿跳跃 + 完整透明双翅', en: 'Leaping legs + full flight wings' },
        ],
        fact: {
          zh: '经过最后一次蜕皮，短翅芽展开成完整透明双翅，修长的后腿能一跃跳过草丛！',
          en: 'After its final molt, the wing pads unfold into full wings paired with powerful jumping hind legs.',
        },
      },
    ],
  },
];

export const GUEST_MAP = Object.fromEntries(GUESTS.map((g) => [g.id, g]));

export function clampDay(day) {
  const n = Number(day);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(MAX_DAY, Math.round(n * 10) / 10));
}

export function getGuest(guestId) {
  return GUEST_MAP[guestId] || GUESTS[0];
}

export function getStageAtDay(guestId, day) {
  const guest = getGuest(guestId);
  const clamped = clampDay(day);
  let stageIndex = guest.stages.length - 1;
  for (let i = 0; i < guest.stages.length; i++) {
    const st = guest.stages[i];
    if (clamped < st.endDay || i === guest.stages.length - 1) {
      stageIndex = i;
      break;
    }
  }
  const stage = guest.stages[stageIndex];
  const span = Math.max(0.001, stage.endDay - stage.startDay);
  const stageProgress = Math.max(0, Math.min(1, (clamped - stage.startDay) / span));
  return {
    guest,
    stageIndex,
    stage,
    stageCount: guest.stages.length,
    stageProgress,
    normalizedDay: clamped / MAX_DAY,
    day: clamped,
    isPupaStage: stage.id === 'pupa',
    skippedPupa: guest.metamorphosisType === 'incomplete',
  };
}

export function getDayForStage(guestId, stageIndex) {
  const guest = getGuest(guestId);
  const idx = Math.max(0, Math.min(guest.stages.length - 1, Math.floor(stageIndex)));
  const st = guest.stages[idx];
  return Math.round(((st.startDay + st.endDay) / 2) * 10) / 10;
}

export function analyzeGuestState(state) {
  const info = getStageAtDay(state.guestId, state.day);
  const meta = METAMORPHOSIS_TYPES[info.guest.metamorphosisType];
  return {
    ...info,
    meta,
    hasPupa: info.guest.hasPupa,
    dayDisplay: Math.round(info.day),
  };
}

/**
 * Light quiz: "Does this guest check into the Pupa Room?"
 * Returns whether the user's answer (true/false) matches the guest's biology.
 */
export function checkPupaRoomQuiz(guestId, userSaysNeedsPupa) {
  const guest = getGuest(guestId);
  const correct = Boolean(userSaysNeedsPupa) === Boolean(guest.hasPupa);
  return {
    guestId: guest.id,
    expected: guest.hasPupa,
    correct,
    explanation: guest.hasPupa
      ? {
          zh: '答对了！帝王蝶是完全变态，必须入住“蝶蛹房”完成内部器官与翅芽重组。',
          en: 'Correct! Monarchs undergo complete metamorphosis and need a pupa stage to rebuild wings.',
        }
      : guest.id === 'grasshopper'
        ? {
            zh: '绿蝗虫是不完全变态，没有蛹期！若虫靠多次蜕皮直接变成成虫。',
            en: 'Grasshoppers undergo incomplete metamorphosis with NO pupa — nymphs molt directly into adults.',
          }
        : {
            zh: '绿树蛙是两栖变态，也没有蛹期！蝌蚪长腿缩尾，逐步从水中过渡到陆地。',
            en: 'Tree frogs undergo amphibian metamorphosis with NO pupa — tadpoles grow legs and absorb their tails.',
          },
  };
}

export function createInitialState() {
  return {
    guestId: 'butterfly',
    day: 10, // Start on vivid caterpillar stage for immediate visual delight
    playing: false,
    speed: 1,
    xray: true,
    view: 'overview',
    muted: true,
    logs: [],
  };
}

export function createObservationEntry(state) {
  const a = analyzeGuestState(state);
  return {
    id: `${a.guest.id}-${a.stage.id}-${Math.round(a.day)}`,
    guestId: a.guest.id,
    guestIcon: a.guest.icon,
    guestName: a.guest.shortName,
    metamorphosisType: a.guest.metamorphosisType,
    hasPupa: a.hasPupa,
    stageCount: a.stageCount,
    stageId: a.stage.id,
    stageName: a.stage.shortName,
    day: a.dayDisplay,
    breathing: a.stage.breathing,
    feeding: a.stage.feeding,
  };
}

export function addObservationLog(logs, entry, maxItems = 9) {
  const filtered = (Array.isArray(logs) ? logs : []).filter((item) => item.id !== entry.id);
  return [entry, ...filtered].slice(0, maxItems);
}

export function serializeState(state) {
  return JSON.stringify({
    guestId: state.guestId,
    day: clampDay(state.day),
    speed: state.speed,
    xray: Boolean(state.xray),
    view: state.view,
    logs: Array.isArray(state.logs) ? state.logs.slice(0, 9) : [],
  });
}

export function deserializeState(raw) {
  const base = createInitialState();
  if (!raw || typeof raw !== 'string') return base;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return base;
    if (GUEST_MAP[parsed.guestId]) base.guestId = parsed.guestId;
    if (typeof parsed.day === 'number') base.day = clampDay(parsed.day);
    if ([0.5, 1, 2].includes(parsed.speed)) base.speed = parsed.speed;
    if (typeof parsed.xray === 'boolean') base.xray = parsed.xray;
    if (['overview', 'closeup', 'topdown', 'xray'].includes(parsed.view)) base.view = parsed.view;
    if (Array.isArray(parsed.logs)) {
      base.logs = parsed.logs.filter((item) => item && typeof item.id === 'string' && GUEST_MAP[item.guestId]).slice(0, 9);
    }
    return base;
  } catch {
    return base;
  }
}
