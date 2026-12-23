// Pure graph theory & Eulerian path model for Seven Bridges on Ice (no DOM dependency)

export const NODES = [
  { id: 'N', zh: '北岸', en: 'North Bank', shortZh: '北', shortEn: 'N', pos: [-1.2, 0, -5.0] },
  { id: 'C', zh: '中心岛', en: 'Kneiphof', shortZh: '中', shortEn: 'C', pos: [-2.8, 0, 0.0] },
  { id: 'S', zh: '南岸', en: 'South Bank', shortZh: '南', shortEn: 'S', pos: [-1.2, 0, 5.0] },
  { id: 'E', zh: '东岛', en: 'East Island', shortZh: '东', shortEn: 'E', pos: [4.2, 0, 0.0] },
];

export const NODE_MAP = Object.fromEntries(NODES.map((n) => [n.id, n]));

// 10 canonical bridge slots (b1-b7 = classic 1736 seven bridges; b8-b10 = engineer/expansion bridges)
export const BRIDGE_SLOTS = [
  { id: 'b1', num: 1, a: 'N', b: 'C', archOffset: [-1.45, 0], height: 1.05, style: 'stone', zh: '1号西石桥', en: '#1 West Stone' },
  { id: 'b2', num: 2, a: 'N', b: 'C', archOffset: [0.65, 0], height: 1.0, style: 'stone', zh: '2号北中桥', en: '#2 North-Mid' },
  { id: 'b3', num: 3, a: 'S', b: 'C', archOffset: [-1.45, 0], height: 1.05, style: 'stone', zh: '3号西南桥', en: '#3 SW Stone' },
  { id: 'b4', num: 4, a: 'S', b: 'C', archOffset: [0.65, 0], height: 1.0, style: 'stone', zh: '4号南中桥', en: '#4 South-Mid' },
  { id: 'b5', num: 5, a: 'C', b: 'E', archOffset: [0, 0], height: 1.15, style: 'stone', zh: '5号中心桥', en: '#5 Central Arch' },
  { id: 'b6', num: 6, a: 'N', b: 'E', archOffset: [-0.55, 0.35], height: 1.05, style: 'timber', zh: '6号东北木桥', en: '#6 NE Timber' },
  { id: 'b7', num: 7, a: 'S', b: 'E', archOffset: [-0.55, -0.35], height: 1.05, style: 'timber', zh: '7号东南木桥', en: '#7 SE Timber' },
  { id: 'b8', num: 8, a: 'N', b: 'C', archOffset: [-3.15, 0], height: 1.18, style: 'aurora', zh: '8号新建西桥', en: '#8 New West' },
  { id: 'b9', num: 9, a: 'S', b: 'E', archOffset: [1.35, 0.75], height: 1.12, style: 'aurora', zh: '9号东岸南桥', en: '#9 Outer SE' },
  { id: 'b10', num: 10, a: 'N', b: 'E', archOffset: [1.35, -0.75], height: 1.12, style: 'aurora', zh: '10号东岸北桥', en: '#10 Outer NE' },
];

export const BRIDGE_MAP = Object.fromEntries(BRIDGE_SLOTS.map((b) => [b.id, b]));
export const CLASSIC_BRIDGES = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7'];
export const EIGHTH_BRIDGES = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8'];
export const CIRCUIT_BRIDGES = ['b1', 'b2', 'b3', 'b4', 'b6', 'b7', 'b9', 'b10'];

export const LEVELS = {
  classic: {
    id: 'classic',
    icon: '❄️',
    bridges: CLASSIC_BRIDGES,
    defaultStart: 'C',
    editable: false,
    zh: '经典七桥',
    en: 'Classic 7 Bridges',
    subZh: '1736 哥尼斯堡 · 4 奇点无解',
    subEn: '1736 Königsberg · 4 odd vertices',
  },
  'eighth-bridge': {
    id: 'eighth-bridge',
    icon: '🌉',
    bridges: EIGHTH_BRIDGES,
    defaultStart: 'S',
    editable: false,
    zh: '新建第 8 桥',
    en: 'Build 8th Bridge',
    subZh: '2 奇点 · 欧拉通路可解',
    subEn: '2 odd vertices · Euler trail',
  },
  'euler-circuit': {
    id: 'euler-circuit',
    icon: '🔄',
    bridges: CIRCUIT_BRIDGES,
    defaultStart: 'C',
    editable: false,
    zh: '完美欧拉回路',
    en: 'Euler Circuit',
    subZh: '8 桥全偶度 · 0 奇点闭环',
    subEn: '8 even bridges · 0 odd loop',
  },
  engineer: {
    id: 'engineer',
    icon: '🛠️',
    bridges: CLASSIC_BRIDGES,
    defaultStart: 'C',
    editable: true,
    zh: '桥梁工程师',
    en: 'Bridge Engineer',
    subZh: '自由增删桥梁 · 实时验算',
    subEn: 'Build/demolish · live theorem',
  },
};

export const LEVEL_IDS = Object.keys(LEVELS);

export const DEFAULT_STATE = {
  level: 'classic',
  activeBridges: [...CLASSIC_BRIDGES],
  startNode: 'C',
  currentNode: 'C',
  crossedBridges: [],
  pathNodes: ['C'],
  graphXray: true,
};

function sanitizeBridges(list, fallback = CLASSIC_BRIDGES) {
  if (!Array.isArray(list)) return [...fallback];
  const seen = new Set();
  const out = [];
  for (const id of list) {
    if (BRIDGE_MAP[id] && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

export function analyzeGraph(activeBridgeIds) {
  const bridges = sanitizeBridges(activeBridgeIds, []);
  const degrees = { N: 0, C: 0, S: 0, E: 0 };
  const adj = { N: [], C: [], S: [], E: [] };

  for (const id of bridges) {
    const b = BRIDGE_MAP[id];
    degrees[b.a] += 1;
    degrees[b.b] += 1;
    adj[b.a].push(b.b);
    adj[b.b].push(b.a);
  }

  const nonIsolated = NODES.map((n) => n.id).filter((id) => degrees[id] > 0);
  const oddNodes = nonIsolated.filter((id) => degrees[id] % 2 === 1);
  const evenNodes = nonIsolated.filter((id) => degrees[id] % 2 === 0);

  let connected = true;
  if (nonIsolated.length > 0) {
    const visited = new Set([nonIsolated[0]]);
    const queue = [nonIsolated[0]];
    while (queue.length > 0) {
      const cur = queue.shift();
      for (const nxt of adj[cur]) {
        if (!visited.has(nxt)) {
          visited.add(nxt);
          queue.push(nxt);
        }
      }
    }
    connected = visited.size === nonIsolated.length;
  }

  let solvability = 'unsolvable';
  let validStarts = [];
  if (bridges.length === 0) {
    solvability = 'empty';
  } else if (!connected) {
    solvability = 'disconnected';
  } else if (oddNodes.length === 0) {
    solvability = 'circuit';
    validStarts = [...nonIsolated];
  } else if (oddNodes.length === 2) {
    solvability = 'trail';
    validStarts = [...oddNodes];
  } else {
    solvability = 'unsolvable';
  }

  return {
    bridgeCount: bridges.length,
    degrees,
    nonIsolated,
    oddNodes,
    evenNodes,
    oddCount: oddNodes.length,
    connected,
    solvability,
    validStarts,
  };
}

export function normalizeState(raw = {}) {
  const level = LEVELS[raw.level] ? raw.level : DEFAULT_STATE.level;
  const levelDef = LEVELS[level];
  const activeBridges = levelDef.editable
    ? sanitizeBridges(raw.activeBridges, levelDef.bridges)
    : [...levelDef.bridges];
  const activeSet = new Set(activeBridges);

  const startNode = NODE_MAP[raw.startNode] ? raw.startNode : levelDef.defaultStart;
  const crossedBridges = [];
  const pathNodes = [startNode];
  const used = new Set();
  let cur = startNode;

  if (Array.isArray(raw.crossedBridges)) {
    for (const bid of raw.crossedBridges) {
      if (!activeSet.has(bid) || used.has(bid)) break;
      const b = BRIDGE_MAP[bid];
      if (b.a === cur) {
        used.add(bid);
        crossedBridges.push(bid);
        cur = b.b;
        pathNodes.push(cur);
      } else if (b.b === cur) {
        used.add(bid);
        crossedBridges.push(bid);
        cur = b.a;
        pathNodes.push(cur);
      } else {
        break;
      }
    }
  }

  return {
    level,
    activeBridges,
    startNode,
    currentNode: cur,
    crossedBridges,
    pathNodes,
    graphXray: typeof raw.graphXray === 'boolean' ? raw.graphXray : true,
  };
}

export function getAvailableMoves(state) {
  const used = new Set(state.crossedBridges);
  const moves = [];
  for (const id of state.activeBridges) {
    if (used.has(id)) continue;
    const b = BRIDGE_MAP[id];
    if (b.a === state.currentNode) {
      moves.push({ bridgeId: id, to: b.b, num: b.num, bridge: b });
    } else if (b.b === state.currentNode) {
      moves.push({ bridgeId: id, to: b.a, num: b.num, bridge: b });
    }
  }
  return moves;
}

export function crossBridge(state, bridgeId) {
  const moves = getAvailableMoves(state);
  const hit = moves.find((m) => m.bridgeId === bridgeId);
  if (!hit) return state;
  return {
    ...state,
    currentNode: hit.to,
    crossedBridges: [...state.crossedBridges, bridgeId],
    pathNodes: [...state.pathNodes, hit.to],
  };
}

export function undoMove(state) {
  if (state.crossedBridges.length === 0) return state;
  const crossedBridges = state.crossedBridges.slice(0, -1);
  const pathNodes = state.pathNodes.slice(0, -1);
  return {
    ...state,
    crossedBridges,
    pathNodes,
    currentNode: pathNodes[pathNodes.length - 1],
  };
}

export function resetRun(state, startNode = state.startNode) {
  const validStart = NODE_MAP[startNode] ? startNode : state.startNode;
  return {
    ...state,
    startNode: validStart,
    currentNode: validStart,
    crossedBridges: [],
    pathNodes: [validStart],
  };
}

export function selectLevel(state, levelId) {
  const def = LEVELS[levelId];
  if (!def) return state;
  const activeBridges = [...def.bridges];
  return {
    ...state,
    level: levelId,
    activeBridges,
    startNode: def.defaultStart,
    currentNode: def.defaultStart,
    crossedBridges: [],
    pathNodes: [def.defaultStart],
  };
}

export function toggleEngineerBridge(state, bridgeId) {
  if (!BRIDGE_MAP[bridgeId]) return state;
  const set = new Set(state.activeBridges);
  if (set.has(bridgeId)) {
    set.delete(bridgeId);
  } else {
    set.add(bridgeId);
  }
  // Preserve canonical bridge slot order
  const activeBridges = BRIDGE_SLOTS.map((b) => b.id).filter((id) => set.has(id));
  const analysis = analyzeGraph(activeBridges);
  let nextStart = state.startNode;
  if (analysis.validStarts.length > 0 && !analysis.validStarts.includes(nextStart)) {
    nextStart = analysis.validStarts[0];
  } else if (analysis.nonIsolated.length > 0 && !analysis.nonIsolated.includes(nextStart)) {
    nextStart = analysis.nonIsolated[0];
  }
  return {
    ...state,
    level: 'engineer',
    activeBridges,
    startNode: nextStart,
    currentNode: nextStart,
    crossedBridges: [],
    pathNodes: [nextStart],
  };
}

export function computeGameStatus(state) {
  const analysis = analyzeGraph(state.activeBridges);
  const availableMoves = getAvailableMoves(state);
  const total = analysis.bridgeCount;
  const crossed = state.crossedBridges.length;
  const remaining = Math.max(0, total - crossed);

  let phase = 'ready';
  if (total === 0) {
    phase = 'empty';
  } else if (crossed === total) {
    phase = 'complete';
  } else if (availableMoves.length === 0) {
    phase = 'stuck';
  } else if (crossed > 0) {
    phase = 'skating';
  } else {
    phase = 'ready';
  }

  const returnedToStart = phase === 'complete' && state.currentNode === state.startNode;
  const wrongTrailStart =
    analysis.solvability === 'trail' && !analysis.validStarts.includes(state.startNode);

  return {
    analysis,
    availableMoves,
    total,
    crossed,
    remaining,
    phase,
    returnedToStart,
    wrongTrailStart,
  };
}

// Hierholzer's algorithm for Eulerian circuit / trail
export function findEulerianPath(activeBridgeIds, preferredStart = null) {
  const bridges = sanitizeBridges(activeBridgeIds, []);
  const analysis = analyzeGraph(bridges);
  if (analysis.solvability !== 'circuit' && analysis.solvability !== 'trail') {
    return { solvable: false, startNode: null, bridgeOrder: [], nodeOrder: [] };
  }

  let startNode = analysis.validStarts[0];
  if (preferredStart && analysis.validStarts.includes(preferredStart)) {
    startNode = preferredStart;
  }

  const adj = { N: [], C: [], S: [], E: [] };
  for (const id of bridges) {
    const b = BRIDGE_MAP[id];
    adj[b.a].push({ id, to: b.b });
    adj[b.b].push({ id, to: b.a });
  }

  const used = new Set();
  const stack = [{ node: startNode, via: null }];
  const revNodes = [];
  const revBridges = [];

  while (stack.length > 0) {
    const top = stack[stack.length - 1];
    const list = adj[top.node];
    let nextEdge = null;
    while (list.length > 0) {
      const candidate = list.shift();
      if (!used.has(candidate.id)) {
        nextEdge = candidate;
        break;
      }
    }
    if (nextEdge) {
      used.add(nextEdge.id);
      stack.push({ node: nextEdge.to, via: nextEdge.id });
    } else {
      const popped = stack.pop();
      revNodes.push(popped.node);
      if (popped.via) revBridges.push(popped.via);
    }
  }

  const nodeOrder = revNodes.reverse();
  const bridgeOrder = revBridges.reverse();
  return {
    solvable: bridgeOrder.length === bridges.length,
    startNode,
    bridgeOrder,
    nodeOrder,
  };
}

export function createSnapshot(state) {
  const status = computeGameStatus(state);
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    level: state.level,
    bridgeCount: status.total,
    crossed: status.crossed,
    oddCount: status.analysis.oddCount,
    solvability: status.analysis.solvability,
    phase: status.phase,
    degrees: { ...status.analysis.degrees },
  };
}
