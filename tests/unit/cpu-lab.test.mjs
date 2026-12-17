import assert from 'node:assert/strict';
import test from 'node:test';

import {
  GOAL_RECORDS,
  MAX_CYCLES,
  MAX_RECORDS,
  MEM_SIZE,
  PROGRAMS,
  PROGRAM_IDS,
  addRecord,
  cellKind,
  createMachine,
  decode,
  defaultInputs,
  encode,
  goalReached,
  makeRecord,
  nibbles,
  restoreRecords,
  restoreSetup,
  runToHalt,
  sanitizeInputs,
  snapSpeed,
  step,
  stepInstruction,
  toBinary,
  wrap8,
} from '../../src/cpu-lab/model.mjs';

const I = encode;
function machineWith(mem, extra = {}) {
  const m = createMachine('adder');
  const full = new Array(MEM_SIZE).fill(0);
  mem.forEach((v, i) => { full[i] = v; });
  return { ...m, mem: full, ...extra };
}

test('8-bit encoding: 4-bit opcode + 4-bit address round-trips', () => {
  assert.equal(I('LOAD', 13), 0b00011101);
  assert.equal(toBinary(I('LOAD', 13)), '00011101');
  assert.equal(nibbles(I('JZ', 7)), '0110 0111');
  assert.deepEqual(decode(I('ADD', 14)), { ok: true, code: 2, addr: 14, op: 'ADD', text: 'ADD 14', usesAddr: true });
  assert.equal(decode(I('OUT')).text, 'OUT');
  assert.equal(decode(0).text, 'HALT');
  assert.equal(decode(0xf3).ok, false);
  assert.throws(() => encode('LOAD', 16));
  assert.throws(() => encode('NOPE', 1));
  assert.equal(wrap8(256), 0);
  assert.equal(wrap8(-1), 255);
});

test('one instruction is exactly three micro-steps: fetch → decode → execute', () => {
  let m = createMachine('adder', { a: 5, b: 3 });
  assert.equal(m.phase, 'fetch');
  let r = step(m);
  assert.equal(r.event.phase, 'fetch');
  assert.equal(r.machine.ir, I('LOAD', 13));
  assert.equal(r.machine.pc, 1, 'PC moves on during fetch');
  assert.equal(r.machine.phase, 'decode');
  assert.equal(r.machine.cycle, 0);
  assert.deepEqual(r.event.hops.map((h) => h.bus + ':' + h.from + '>' + h.to), ['addr:cu>ram', 'data:ram>cu']);
  r = step(r.machine);
  assert.equal(r.event.phase, 'decode');
  assert.equal(r.machine.decoded.text, 'LOAD 13');
  assert.deepEqual(r.event.targets, ['ram', 'reg']);
  assert.equal(r.machine.acc, 0, 'decode changes nothing yet');
  r = step(r.machine);
  assert.equal(r.event.phase, 'execute');
  assert.equal(r.machine.acc, 5);
  assert.equal(r.machine.cycle, 1);
  assert.equal(r.machine.ticks, 3);
  assert.equal(r.machine.phase, 'fetch');
  assert.equal(m.acc, 0, 'step never mutates its input');
  m = r.machine;
  const ins = stepInstruction(m);
  assert.deepEqual(ins.events.map((e) => e.phase), ['fetch', 'decode', 'execute']);
  assert.equal(ins.machine.acc, 8);
  assert.deepEqual(ins.machine.alu, { op: '+', x: 5, y: 3, r: 8, wrapped: false });
});

test('instruction semantics: LOAD / ADD / SUB / STORE / OUT / HALT and the zero flag', () => {
  let m = machineWith([I('LOAD', 10), I('SUB', 11), I('STORE', 12), I('OUT'), I('ADD', 11), I('HALT'), 0, 0, 0, 0, 4, 4]);
  m = stepInstruction(m).machine;
  assert.equal(m.acc, 4); assert.equal(m.z, false);
  m = stepInstruction(m).machine;
  assert.equal(m.acc, 0); assert.equal(m.z, true);
  assert.equal(m.alu.op, '−');
  m = stepInstruction(m).machine;
  assert.equal(m.mem[12], 0);
  m = stepInstruction(m).machine;
  assert.deepEqual(m.out, [0]);
  m = stepInstruction(m).machine;
  assert.equal(m.acc, 4); assert.equal(m.z, false);
  const end = stepInstruction(m);
  assert.equal(end.machine.halted, true);
  assert.equal(end.machine.reason, 'halt');
  assert.equal(end.machine.phase, 'halted');
  assert.equal(step(end.machine).event, null, 'a halted CPU ignores more steps');
});

test('8-bit arithmetic wraps around instead of producing NaN or negatives', () => {
  let m = machineWith([I('LOAD', 10), I('SUB', 11), I('ADD', 12), I('HALT'), 0, 0, 0, 0, 0, 0, 2, 3, 255]);
  m = stepInstruction(m).machine;
  m = stepInstruction(m).machine;
  assert.equal(m.acc, 255);
  assert.equal(m.alu.wrapped, true);
  m = stepInstruction(m).machine;
  assert.equal(m.acc, 254);
});

test('JMP always jumps, JZ only jumps when Z is set', () => {
  let m = machineWith([I('JMP', 3), I('HALT'), I('HALT'), I('LOAD', 10), I('JZ', 6), I('HALT'), I('OUT'), I('HALT'), 0, 0, 0]);
  m = stepInstruction(m).machine;
  assert.equal(m.pc, 3);
  m = stepInstruction(m).machine; // LOAD 0 -> Z
  assert.equal(m.z, true);
  const jz = stepInstruction(m);
  assert.equal(jz.events[2].jumped, true);
  assert.equal(jz.machine.pc, 6);
  let n = machineWith([I('LOAD', 10), I('JZ', 5), I('HALT'), 0, 0, I('OUT'), 0, 0, 0, 0, 7]);
  n = stepInstruction(stepInstruction(n).machine).machine;
  assert.equal(n.pc, 2, 'not zero: fall through to the next address');
});

test('guards: unknown opcodes, PC running off the end and endless loops all halt safely', () => {
  const bad = runToHalt(machineWith([0xf0]));
  assert.equal(bad.reason, 'bad-op');
  const off = machineWith([], { pc: 15, mem: new Array(MEM_SIZE).fill(I('JMP', 15)) });
  const end = machineWith([]);
  end.mem = new Array(MEM_SIZE).fill(I('OUT'));
  const ran = runToHalt(end);
  assert.equal(ran.reason, 'pc-out');
  assert.equal(ran.out.length, MEM_SIZE);
  const loop = runToHalt(off);
  assert.equal(loop.reason, 'limit');
  assert.equal(loop.cycle, MAX_CYCLES);
});

test('built-in programs compute the right answers in the predicted number of cycles', () => {
  for (const id of PROGRAM_IDS) {
    const p = PROGRAMS[id];
    const ranges = p.inputs.map((s) => [s.min, s.def, s.max]);
    const combos = ranges.reduce((acc, vals, k) => acc.flatMap((c) => vals.map((v) => ({ ...c, [p.inputs[k].key]: v }))), [{}]);
    for (const inputs of combos) {
      const m = runToHalt(createMachine(id, inputs));
      const want = p.expect(inputs);
      assert.equal(m.reason, 'halt', id + JSON.stringify(inputs));
      assert.deepEqual(m.out, want.outputs, id + JSON.stringify(inputs));
      assert.equal(m.cycle, want.cycles, id + JSON.stringify(inputs));
      assert.equal(m.ticks, m.cycle * 3);
    }
  }
  assert.deepEqual(runToHalt(createMachine('countdown', { n: 3 })).out, [3, 2, 1, 0]);
  assert.equal(runToHalt(createMachine('multiply', { a: 3, b: 5 })).out[0], 15);
});

test('changing input data changes results and total cycles (program stays the same)', () => {
  const c3 = runToHalt(createMachine('countdown', { n: 3 }));
  const c6 = runToHalt(createMachine('countdown', { n: 6 }));
  assert.equal(c6.cycle - c3.cycle, 15, 'each extra count costs 5 cycles');
  const m35 = runToHalt(createMachine('multiply', { a: 3, b: 5 }));
  const m53 = runToHalt(createMachine('multiply', { a: 5, b: 3 }));
  assert.deepEqual(m35.out, m53.out);
  assert.notEqual(m35.cycle, m53.cycle, 'same answer, different work');
  assert.deepEqual(createMachine('adder', { a: 5, b: 3 }).mem.slice(0, 5), createMachine('adder', { a: 9, b: 1 }).mem.slice(0, 5));
  const stored = runToHalt(createMachine('adder', { a: 40, b: 2 }));
  assert.equal(stored.mem[15], 42, 'STORE wrote the answer back into memory');
});

test('inputs are clamped and repaired', () => {
  assert.deepEqual(sanitizeInputs('adder', { a: 500, b: -3 }), { a: 99, b: 0 });
  assert.deepEqual(sanitizeInputs('countdown', { n: 'x' }), { n: 3 });
  assert.deepEqual(sanitizeInputs('multiply', { a: 2.6 }), { a: 3, b: 4 });
  assert.equal(sanitizeInputs('nope', {}), null);
  assert.throws(() => createMachine('nope'));
  assert.deepEqual(createMachine('countdown').inputs, defaultInputs('countdown'));
  assert.deepEqual(restoreSetup({ program: 'evil', inputs: { a: 1e9 } }), { program: 'adder', inputs: { a: 99, b: 3 } });
  assert.deepEqual(restoreSetup({ program: 'multiply', inputs: { a: 7, b: 99 } }), { program: 'multiply', inputs: { a: 7, b: 9 } });
  assert.equal(cellKind('countdown', 14), 'data');
  assert.equal(cellKind('countdown', 15), 'input');
  assert.equal(cellKind('adder', 8), 'empty');
  assert.equal(snapSpeed('9'), 5);
  assert.equal(snapSpeed('abc'), null);
});

test('notebook: only finished runs, de-duplicated, capped, and dirty storage is repaired', () => {
  assert.equal(makeRecord(createMachine('adder')), null, 'unfinished run is not recorded');
  const a = makeRecord(runToHalt(createMachine('adder', { a: 5, b: 3 })));
  assert.deepEqual(a, { program: 'adder', inputs: { a: 5, b: 3 }, out: [8], cycles: 5 });
  let res = addRecord([], a);
  assert.equal(res.ok, true);
  const dup = addRecord(res.records, makeRecord(runToHalt(createMachine('adder', { a: 5, b: 3 }))));
  assert.equal(dup.ok, false);
  assert.equal(dup.reason, 'duplicate');
  let recs = res.records;
  assert.equal(goalReached(recs), false);
  for (const n of [1, 2]) recs = addRecord(recs, makeRecord(runToHalt(createMachine('countdown', { n })))).records;
  assert.equal(recs.length, GOAL_RECORDS);
  assert.equal(goalReached(recs), true);
  for (let n = 3; n <= 9; n += 1) recs = addRecord(recs, makeRecord(runToHalt(createMachine('countdown', { n })))).records;
  assert.equal(recs.length, MAX_RECORDS);
  assert.equal(recs[recs.length - 1].inputs.n, 9, 'newest kept');
  const dirty = [null, 'x', { program: 'hack', inputs: {}, out: [], cycles: 1 }, { ...a, cycles: -1 }, { ...a, out: [NaN] },
    { ...a, inputs: { a: 500, b: 3 } }, a, a, { program: 'countdown', inputs: { n: 2 }, out: [2, 1, 0], cycles: 14 }];
  const restored = restoreRecords(dirty);
  assert.equal(restored.length, 2);
  assert.deepEqual(restoreRecords('garbage'), []);
  assert.deepEqual(restoreRecords(null), []);
});
