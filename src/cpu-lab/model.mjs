// CPU Lab teaching model — a tiny von Neumann computer (zero DOM dependencies).
//
// 16 memory cells (addresses 0–15) hold BOTH instructions and data as 8-bit numbers.
// An instruction byte is [4-bit opcode | 4-bit address]. The CPU repeats
// fetch → decode → execute: fetch reads memory[PC] into IR and moves PC on,
// decode works out what the byte means, execute does it.

export const MEM_SIZE = 16;
export const WORD_MAX = 255;
export const MAX_CYCLES = 200; // runaway-loop guard (instruction cycles)
export const PHASES = ['fetch', 'decode', 'execute'];
export const GOAL_RECORDS = 3;
export const MAX_RECORDS = 8;
export const SPEEDS = [1, 2, 3, 4, 5];

export const OPS = {
  HALT: 0,
  LOAD: 1,
  ADD: 2,
  SUB: 3,
  STORE: 4,
  JMP: 5,
  JZ: 6,
  OUT: 7,
};
const OP_NAMES = Object.fromEntries(Object.entries(OPS).map(([k, v]) => [v, k]));
const NEEDS_ADDR = new Set(['LOAD', 'ADD', 'SUB', 'STORE', 'JMP', 'JZ']);

export const wrap8 = (n) => ((Math.trunc(n) % 256) + 256) % 256;
export const toBinary = (n) => wrap8(n).toString(2).padStart(8, '0');
export const nibbles = (n) => { const b = toBinary(n); return b.slice(0, 4) + ' ' + b.slice(4); };

export function encode(op, addr = 0) {
  const code = typeof op === 'string' ? OPS[op] : op;
  if (!Number.isInteger(code) || code < 0 || code > 15) throw new RangeError('bad opcode');
  if (!Number.isInteger(addr) || addr < 0 || addr >= MEM_SIZE) throw new RangeError('bad address');
  return (code << 4) | addr;
}

export function decode(byte) {
  const v = wrap8(byte);
  const code = v >> 4;
  const addr = v & 15;
  const op = OP_NAMES[code] ?? null;
  if (!op) return { ok: false, code, addr, op: null, text: '???' };
  const text = NEEDS_ADDR.has(op) ? op + ' ' + addr : op;
  return { ok: true, code, addr, op, text, usesAddr: NEEDS_ADDR.has(op) };
}

const I = (op, addr = 0) => encode(op, addr);

// ------------------------------------------------------------ programs
// cell kinds: 'code' (instruction), 'data' (number), 'input' (number the child can change), 'result', 'empty'
export const PROGRAMS = {
  adder: {
    id: 'adder',
    icon: '➕',
    name: { zh: '加法小工厂', en: 'Adder' },
    inputs: [
      { key: 'a', addr: 13, min: 0, max: 99, def: 5, label: { zh: '数 A', en: 'Number A' } },
      { key: 'b', addr: 14, min: 0, max: 99, def: 3, label: { zh: '数 B', en: 'Number B' } },
    ],
    build: ({ a, b }) => {
      const m = new Array(MEM_SIZE).fill(0);
      m[0] = I('LOAD', 13);
      m[1] = I('ADD', 14);
      m[2] = I('STORE', 15);
      m[3] = I('OUT');
      m[4] = I('HALT');
      m[13] = a; m[14] = b; m[15] = 0;
      return m;
    },
    kinds: { code: [0, 1, 2, 3, 4], input: [13, 14], result: [15] },
    expect: ({ a, b }) => ({ outputs: [a + b], cycles: 5 }),
  },
  countdown: {
    id: 'countdown',
    icon: '🚀',
    name: { zh: '火箭倒计时', en: 'Countdown Loop' },
    inputs: [
      { key: 'n', addr: 15, min: 0, max: 9, def: 3, label: { zh: '起点', en: 'Start at' } },
    ],
    build: ({ n }) => {
      const m = new Array(MEM_SIZE).fill(0);
      m[0] = I('LOAD', 15);
      m[1] = I('OUT');
      m[2] = I('JZ', 7);
      m[3] = I('SUB', 14);
      m[4] = I('STORE', 15);
      m[5] = I('JMP', 1);
      m[7] = I('HALT');
      m[14] = 1; m[15] = n;
      return m;
    },
    kinds: { code: [0, 1, 2, 3, 4, 5, 7], data: [14], input: [15] },
    expect: ({ n }) => ({ outputs: Array.from({ length: n + 1 }, (_, i) => n - i), cycles: 5 * n + 4 }),
  },
  multiply: {
    id: 'multiply',
    icon: '✖️',
    name: { zh: '连加乘法器', en: 'Repeat-Add' },
    inputs: [
      { key: 'a', addr: 13, min: 0, max: 9, def: 3, label: { zh: '每次加', en: 'Add each time' } },
      { key: 'b', addr: 14, min: 0, max: 9, def: 4, label: { zh: '加几次', en: 'How many times' } },
    ],
    build: ({ a, b }) => {
      const m = new Array(MEM_SIZE).fill(0);
      m[0] = I('LOAD', 14);
      m[1] = I('JZ', 9);
      m[2] = I('SUB', 12);
      m[3] = I('STORE', 14);
      m[4] = I('LOAD', 15);
      m[5] = I('ADD', 13);
      m[6] = I('STORE', 15);
      m[7] = I('JMP', 0);
      m[9] = I('LOAD', 15);
      m[10] = I('OUT');
      m[11] = I('HALT');
      m[12] = 1; m[13] = a; m[14] = b; m[15] = 0;
      return m;
    },
    kinds: { code: [0, 1, 2, 3, 4, 5, 6, 7, 9, 10, 11], data: [12], input: [13, 14], result: [15] },
    expect: ({ a, b }) => ({ outputs: [a * b], cycles: 8 * b + 5 }),
  },
};
export const PROGRAM_IDS = Object.keys(PROGRAMS);
export const isProgram = (id) => Object.prototype.hasOwnProperty.call(PROGRAMS, id);

export function defaultInputs(id) {
  const p = PROGRAMS[id];
  return Object.fromEntries(p.inputs.map((i) => [i.key, i.def]));
}

// Clamp/repair child inputs; null for unknown program.
export function sanitizeInputs(id, raw) {
  if (!isProgram(id)) return null;
  const out = {};
  for (const spec of PROGRAMS[id].inputs) {
    const v = Number(raw?.[spec.key]);
    out[spec.key] = Number.isFinite(v) ? Math.min(spec.max, Math.max(spec.min, Math.round(v))) : spec.def;
  }
  return out;
}

export function cellKind(id, addr) {
  const k = PROGRAMS[id].kinds;
  for (const kind of ['code', 'input', 'data', 'result']) if (k[kind]?.includes(addr)) return kind;
  return 'empty';
}

// ------------------------------------------------------------ machine
export function createMachine(programId, rawInputs) {
  if (!isProgram(programId)) throw new RangeError('unknown program');
  const inputs = sanitizeInputs(programId, rawInputs ?? defaultInputs(programId));
  return {
    program: programId,
    inputs,
    mem: PROGRAMS[programId].build(inputs).map(wrap8),
    pc: 0,
    ir: null,
    acc: 0,
    z: false,
    decoded: null,
    alu: null,
    out: [],
    cycle: 0,
    ticks: 0,
    phase: 'fetch',
    halted: false,
    reason: null,
    last: null, // last event (for UI captions)
  };
}

const clone = (m) => ({ ...m, mem: m.mem.slice(), out: m.out.slice(), inputs: { ...m.inputs } });

function halt(m, reason) {
  m.halted = true;
  m.phase = 'halted';
  m.reason = reason;
  return m;
}

// One micro-step: perform the phase named by m.phase. Returns { machine, event }.
// Hops describe packets on the buses (for the 3D scene): bus ∈ addr | data | ctrl.
export function step(machine) {
  if (!machine || machine.halted) return { machine, event: null };
  const m = clone(machine);
  m.ticks += 1;
  let event;
  if (m.phase === 'fetch') {
    if (m.pc < 0 || m.pc >= MEM_SIZE) {
      halt(m, 'pc-out');
      event = { phase: 'fetch', kind: 'fault', reason: 'pc-out', hops: [] };
    } else {
      const addr = m.pc;
      m.ir = m.mem[addr];
      m.decoded = null;
      m.pc = addr + 1;
      m.phase = 'decode';
      event = {
        phase: 'fetch', kind: 'fetch', addr, value: m.ir, pcBefore: addr, pcAfter: m.pc,
        hops: [
          { bus: 'addr', from: 'cu', to: 'ram', addr, text: String(addr) },
          { bus: 'data', from: 'ram', to: 'cu', addr, text: decode(m.ir).text },
        ],
      };
    }
  } else if (m.phase === 'decode') {
    const d = decode(m.ir);
    m.decoded = d;
    if (!d.ok) {
      halt(m, 'bad-op');
      event = { phase: 'decode', kind: 'fault', reason: 'bad-op', hops: [], targets: [] };
    } else {
      m.phase = 'execute';
      event = { phase: 'decode', kind: 'decode', op: d.op, addr: d.addr, text: d.text, targets: targetsOf(d.op), hops: [] };
    }
  } else {
    event = execute(m);
    m.cycle += 1;
    if (!m.halted) {
      if (m.cycle >= MAX_CYCLES) halt(m, 'limit');
      else m.phase = 'fetch';
    }
  }
  m.last = event;
  return { machine: m, event };
}

export function targetsOf(op) {
  switch (op) {
    case 'LOAD': return ['ram', 'reg'];
    case 'ADD': case 'SUB': return ['ram', 'alu', 'reg'];
    case 'STORE': return ['reg', 'ram'];
    case 'OUT': return ['reg', 'out'];
    case 'JMP': case 'JZ': return ['cu'];
    default: return ['cu'];
  }
}

function execute(m) {
  const d = m.decoded;
  const a = d.addr;
  const base = { phase: 'execute', kind: d.op, op: d.op, addr: a, text: d.text };
  switch (d.op) {
    case 'LOAD': {
      const v = m.mem[a];
      m.acc = v;
      m.z = v === 0;
      return { ...base, value: v, hops: [
        { bus: 'addr', from: 'cu', to: 'ram', addr: a, text: String(a) },
        { bus: 'data', from: 'ram', to: 'reg', addr: a, text: String(v) },
      ] };
    }
    case 'ADD':
    case 'SUB': {
      const x = m.acc;
      const y = m.mem[a];
      const raw = d.op === 'ADD' ? x + y : x - y;
      const r = wrap8(raw);
      m.alu = { op: d.op === 'ADD' ? '+' : '−', x, y, r, wrapped: r !== raw };
      m.acc = r;
      m.z = r === 0;
      return { ...base, x, y, value: r, hops: [
        { bus: 'addr', from: 'cu', to: 'ram', addr: a, text: String(a) },
        { bus: 'data', from: 'ram', to: 'alu', addr: a, text: String(y), port: 'b' },
        { bus: 'data', from: 'reg', to: 'alu', text: String(x), port: 'a', parallel: true },
        { bus: 'data', from: 'alu', to: 'reg', text: String(r), alu: true },
      ] };
    }
    case 'STORE': {
      m.mem[a] = m.acc;
      return { ...base, value: m.acc, hops: [
        { bus: 'addr', from: 'cu', to: 'ram', addr: a, text: String(a) },
        { bus: 'data', from: 'reg', to: 'ram', addr: a, text: String(m.acc), write: true },
      ] };
    }
    case 'OUT': {
      m.out.push(m.acc);
      return { ...base, value: m.acc, hops: [{ bus: 'data', from: 'reg', to: 'out', text: String(m.acc) }] };
    }
    case 'JMP': {
      const from = m.pc;
      m.pc = a;
      return { ...base, jumped: true, pcBefore: from, pcAfter: a, hops: [{ bus: 'ctrl', from: 'cu', to: 'cu', text: 'PC=' + a }] };
    }
    case 'JZ': {
      const from = m.pc;
      const jumped = m.z;
      if (jumped) m.pc = a;
      return { ...base, jumped, z: m.z, pcBefore: from, pcAfter: m.pc, hops: [{ bus: 'ctrl', from: 'reg', to: 'cu', text: 'Z=' + (m.z ? 1 : 0) }] };
    }
    case 'HALT':
    default:
      halt(m, 'halt');
      return { ...base, kind: 'HALT', hops: [] };
  }
}

// Finish the current instruction (1–3 micro-steps) — stops at the next fetch or on halt.
export function stepInstruction(machine) {
  let m = machine;
  const events = [];
  if (!m || m.halted) return { machine: m, events };
  do {
    const r = step(m);
    m = r.machine;
    if (r.event) events.push(r.event);
  } while (!m.halted && m.phase !== 'fetch');
  return { machine: m, events };
}

export function runToHalt(machine, maxTicks = MAX_CYCLES * 3 + 3) {
  let m = machine;
  for (let i = 0; i < maxTicks && !m.halted; i += 1) m = step(m).machine;
  return m;
}

// ------------------------------------------------------------ notebook
export function makeRecord(m) {
  if (!m || !m.halted || m.reason !== 'halt' || !isProgram(m.program)) return null;
  return { program: m.program, inputs: { ...m.inputs }, out: m.out.slice(), cycles: m.cycle };
}

const recordKey = (r) => r.program + ':' + PROGRAMS[r.program].inputs.map((s) => r.inputs[s.key]).join(',');

export function validRecord(r) {
  if (!r || typeof r !== 'object' || !isProgram(r.program)) return false;
  const clean = sanitizeInputs(r.program, r.inputs);
  if (!r.inputs || PROGRAMS[r.program].inputs.some((s) => clean[s.key] !== r.inputs[s.key])) return false;
  if (!Array.isArray(r.out) || r.out.length > 32 || !r.out.every((v) => Number.isInteger(v) && v >= 0 && v <= WORD_MAX)) return false;
  return Number.isInteger(r.cycles) && r.cycles > 0 && r.cycles <= MAX_CYCLES;
}

export function addRecord(records, rec) {
  if (!validRecord(rec)) return { ok: false, reason: 'invalid', records };
  const key = recordKey(rec);
  if (records.some((r) => recordKey(r) === key)) return { ok: false, reason: 'duplicate', records };
  const next = [...records, { program: rec.program, inputs: { ...rec.inputs }, out: rec.out.slice(), cycles: rec.cycles }];
  return { ok: true, records: next.slice(-MAX_RECORDS) };
}

export function restoreRecords(raw) {
  if (!Array.isArray(raw)) return [];
  let out = [];
  for (const r of raw) {
    const res = addRecord(out, r);
    if (res.ok) out = res.records;
  }
  return out;
}

export const goalReached = (records) => Array.isArray(records) && records.length >= GOAL_RECORDS;

// Restore a saved setup { program, inputs } safely.
export function restoreSetup(raw) {
  const program = isProgram(raw?.program) ? raw.program : 'adder';
  return { program, inputs: sanitizeInputs(program, raw?.inputs) };
}

export function snapSpeed(v) {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return null;
  return Math.min(SPEEDS[SPEEDS.length - 1], Math.max(SPEEDS[0], n));
}
