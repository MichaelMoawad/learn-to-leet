import { describe, expect as vexpect, it } from 'vitest';
import { createFakeTimers } from '../../src/interview/code/clock';
import { AssertionError, deferred, expect, formatValue, spy } from '../../src/interview/code/expect';
import { NEVER_SETTLED } from '../../src/interview/code/harness';
import { runToEnd, checkCodeWorkspace } from '../../src/interview/code/check';
import { abortState, initialState, testingRows, CORRECT_ROW } from '../../src/interview/code/results';
import type { CodeRunRequest, TestingRunRequest } from '../../src/interview/code/protocol';
import allSettled from '../../src/content/interview/drills/promise-all-settled';
import testTheCache from '../../src/content/interview/drills/test-the-cache';
import type { CodeWorkspace, TestingWorkspace } from '../../src/content/interview-schema';

const codeReq = (code: string, tests: { name: string; code: string }[], extra: Partial<CodeRunRequest> = {}): CodeRunRequest => ({
  type: 'run',
  mode: 'code',
  runId: 1,
  code,
  exports: ['f'],
  tests,
  clock: 'fake',
  timeoutMs: 2000,
  ...extra,
});

const failMessage = (fn: () => void): string => {
  try {
    fn();
  } catch (e) {
    vexpect(e).toBeInstanceOf(AssertionError);
    return (e as Error).message;
  }
  throw new Error('expected an assertion failure');
};

describe('fake clock', () => {
  it('runs timers by due time, then creation order', async () => {
    const { clock, api } = createFakeTimers();
    const order: string[] = [];
    api.setTimeout(() => order.push('b30'), 30);
    api.setTimeout(() => order.push('a10'), 10);
    api.setTimeout(() => order.push('c30'), 30);
    api.setTimeout(() => order.push('d0'), 0);
    await clock.tick(29);
    vexpect(order).toEqual(['d0', 'a10']);
    vexpect(clock.now()).toBe(29);
    vexpect(clock.pending()).toBe(2);
    await clock.tick(1);
    vexpect(order).toEqual(['d0', 'a10', 'b30', 'c30']);
    vexpect(clock.pending()).toBe(0);
  });

  it('flushes microtasks between timers, so a promise chain can schedule the next one in time', async () => {
    const { clock, api } = createFakeTimers();
    const order: string[] = [];
    const sleep = (ms: number) => new Promise((r) => api.setTimeout(r, ms));
    void (async () => {
      await sleep(10);
      order.push('first at ' + clock.now());
      await Promise.resolve();
      await sleep(10);
      order.push('second at ' + clock.now());
    })();
    api.setTimeout(() => order.push('plain at ' + clock.now()), 15);
    await clock.tick(20);
    vexpect(order).toEqual(['first at 10', 'plain at 15', 'second at 20']);
  });

  it('fakes Date and performance and repeats intervals until cleared', async () => {
    const { clock, api } = createFakeTimers();
    const start = api.Date.now();
    let n = 0;
    const id = api.setInterval(() => {
      n++;
      if (n === 3) api.clearInterval(id);
    }, 100);
    await clock.tick(1000);
    vexpect(n).toBe(3);
    vexpect(api.Date.now() - start).toBe(1000);
    vexpect(api.performance.now()).toBe(1000);
    vexpect(new api.Date().getTime()).toBe(api.Date.now());
  });

  it('runAll stops a timer that reschedules forever', async () => {
    const { clock, api } = createFakeTimers();
    api.setInterval(() => {}, 5);
    await vexpect(clock.runAll()).rejects.toThrow(/never cleared/);
  });
});

describe('expect messages', () => {
  it('reads like a sentence', () => {
    vexpect(failMessage(() => expect(2).toBe(3))).toBe('Expected 3 but got 2');
    vexpect(failMessage(() => expect('a').not.toBe('a'))).toBe('Expected a value other than "a"');
    vexpect(failMessage(() => expect({ a: 1 }).toBe({ a: 1 }))).toMatch(/toEqual compares contents/);
    vexpect(failMessage(() => expect([1, 2]).toHaveLength(3))).toBe('Expected length 3 but got length 2: [1, 2]');
    vexpect(failMessage(() => expect(() => 1).toThrow())).toBe('Expected the function to throw, but it returned 1');
    vexpect(failMessage(() => expect(() => { throw new Error('boom'); }).toThrow('bang'))).toBe('Expected an error containing "bang" but got Error: boom');
  });

  it('points at the first difference in a deep comparison', () => {
    const msg = failMessage(() => expect({ list: [1, { id: 2 }] }).toEqual({ list: [1, { id: 3 }] }));
    vexpect(msg).toBe('Expected { list: [1, { id: 3 }] } but got { list: [1, { id: 2 }] }\nAt list[1].id: expected 3 but got 2');
  });

  it('compares errors by name and message, ignores undefined fields', () => {
    expect({ reason: new Error('x'), extra: undefined }).toEqual({ reason: new Error('x') });
    vexpect(() => expect(new Error('x')).toEqual(new TypeError('x'))).toThrow(AssertionError);
  });

  it('handles resolves, rejects and spies', async () => {
    await expect(Promise.resolve(3)).resolves.toBe(3);
    await expect(Promise.reject(new Error('bad input'))).rejects.toThrow('bad');
    await vexpect(expect(Promise.reject('no')).resolves.toBe(1)).rejects.toThrow('Expected the promise to resolve, but it rejected with "no"');
    await vexpect(expect(Promise.resolve(1)).rejects.toThrow()).rejects.toThrow('Expected the promise to reject, but it resolved with 1');
    const s = spy((x: unknown) => (x as number) * 2);
    vexpect(s(4)).toBe(8);
    expect(s).toHaveBeenCalledWith(4);
    vexpect(failMessage(() => expect(s).toHaveBeenCalledTimes(2))).toBe('Expected 2 calls but got 1');
    const d = deferred<number>();
    d.resolve(5);
    vexpect(await d.promise).toBe(5);
  });

  it('keeps long values short', () => {
    vexpect(formatValue(Array.from({ length: 100 }, (_, i) => i)).length).toBeLessThanOrEqual(120);
  });
});

describe('code mode harness', () => {
  it('passes, fails and reports readable messages', async () => {
    const s = await runToEnd(
      codeReq('export function f(a: number, b: number): number { return a + b; }', [
        { name: 'adds', code: 'expect(f(1, 2)).toBe(3);' },
        { name: 'wrong on purpose', code: 'expect(f(1, 1)).toBe(3);' },
      ]),
    );
    vexpect(s.units.map((u) => u.status)).toEqual(['pass', 'fail']);
    vexpect(s.units[1].error?.message).toBe('Expected 3 but got 2');
  });

  it('accepts plain declarations and classes', async () => {
    const s = await runToEnd(
      codeReq('class Counter { n = 0; inc() { return ++this.n; } }\nconst twice = (x) => x * 2;', [{ name: 'works', code: 'expect(new Counter().inc()).toBe(1); expect(twice(2)).toBe(4);' }], {
        exports: ['Counter', 'twice'],
      }),
    );
    vexpect(s.units[0].status).toBe('pass');
  });

  it('reports a missing export as a compile error', async () => {
    const s = await runToEnd(codeReq('function g() {}', [{ name: 'x', code: '' }], { exports: ['debounce'] }));
    vexpect(s.compileError?.message).toBe('Define `debounce`.');
    vexpect(s.units[0].status).toBe('skipped');
  });

  it('reports a syntax error with its line', async () => {
    const s = await runToEnd(codeReq('function f() {\n  return (;\n}', [{ name: 'x', code: '' }]));
    vexpect(s.compileError?.message).toMatch(/^SyntaxError/);
    vexpect(s.compileError?.line).toBe(2);
  });

  it('gives every test a fresh copy of the code', async () => {
    const code = 'let count = 0;\nfunction f() { count += 1; return count; }';
    const s = await runToEnd(
      codeReq(code, [
        { name: 'first', code: 'expect(f()).toBe(1);' },
        { name: 'second', code: 'expect(f()).toBe(1);' },
      ]),
    );
    vexpect(s.units.map((u) => u.status)).toEqual(['pass', 'pass']);
  });

  it('fails a test that never settles without stopping the run', async () => {
    const s = await runToEnd(
      codeReq('function f() { return new Promise(() => {}); }', [
        { name: 'hangs', code: 'await f();' },
        { name: 'still runs', code: 'expect(1).toBe(1);' },
      ], { timeoutMs: 150 }),
    );
    vexpect(s.units[0].status).toBe('timeout');
    vexpect(s.units[0].error?.message).toBe(NEVER_SETTLED);
    vexpect(s.units[1].status).toBe('pass');
  });

  it('runs timers inside promises on the fake clock', async () => {
    const code = `function f(ms) { return new Promise((resolve) => setTimeout(() => resolve(Date.now()), ms)); }`;
    const s = await runToEnd(
      codeReq(code, [
        {
          name: 'resolves after the delay',
          code: `const done = spy(); const start = Date.now(); f(100).then(done);
await clock.tick(99); expect(done.callCount).toBe(0);
await clock.tick(1); expect(done.calls[0][0] - start).toBe(100);`,
        },
      ]),
    );
    vexpect(s.units[0].status).toBe('pass');
  });

  it('captures console output per test, and a line number for runtime errors', async () => {
    const s = await runToEnd(
      codeReq('function f(x) {\n  console.log("got", x, { a: [1] });\n  return x.y.z;\n}', [{ name: 'logs', code: 'f({});' }]),
    );
    vexpect(s.units[0].stdout).toBe('got {} { a: [1] }\n');
    vexpect(s.units[0].error?.message).toMatch(/^TypeError/);
    vexpect(s.units[0].error?.line).toBe(3);
  });

  it('marks the stuck test and skips the rest when the worker is killed', () => {
    const state = initialState(codeReq('', [{ name: 'a', code: '' }, { name: 'b', code: '' }]));
    state.units[0] = { status: 'running', stdout: '' };
    const after = abortState(state, 'timeout', { message: 'stopped' }, 2000);
    vexpect(after.units.map((u) => u.status)).toEqual(['timeout', 'skipped']);
    vexpect(after.finished).toBe(true);
  });
});

describe('testing mode', () => {
  const correct = 'function add(a, b) { return a + b; }';
  const versions = [
    { name: 'correct', code: correct },
    { name: 'subtracts', code: 'function add(a, b) { return a - b; }' },
    { name: 'ignores zero', code: 'function add(a, b) { return b === 0 ? 0 : a + b; }' },
  ];
  const req = (code: string): TestingRunRequest => ({ type: 'run', mode: 'testing', runId: 1, code, subject: 'add', versions, clock: 'fake', timeoutMs: 1000 });

  it('builds a row for the correct version and one per mutant', async () => {
    const s = await runToEnd(req(`test('adds', async () => { expect(add(2, 3)).toBe(5); });`));
    const rows = testingRows(s, ['subtracts', 'ignores zero']);
    vexpect(rows.map((r) => [r.name, r.status])).toEqual([
      [CORRECT_ROW, 'pass'],
      ['catches: subtracts', 'pass'],
      ['catches: ignores zero', 'fail'],
    ]);
    vexpect(rows[1].tests).toEqual([{ name: 'adds', status: 'fail', error: { message: 'Expected 5 but got -1' } }]);
  });

  it('does not count a test that fails on the correct version as a catch', async () => {
    const s = await runToEnd(req(`test('wrong', async () => { expect(add(1, 1)).toBe(3); });`));
    const rows = testingRows(s, ['subtracts', 'ignores zero']);
    vexpect(rows.map((r) => r.status)).toEqual(['fail', 'fail', 'fail']);
  });

  it('asks for a test when the file has none', async () => {
    const s = await runToEnd(req('// nothing yet'));
    vexpect(s.compileError?.message).toMatch(/^No tests yet/);
  });
});

describe('sample drills', () => {
  it('promise-all-settled passes checkCodeWorkspace', async () => {
    vexpect(await checkCodeWorkspace(allSettled.workspace as CodeWorkspace)).toEqual([]);
  });

  it('test-the-cache passes checkCodeWorkspace', async () => {
    vexpect(await checkCodeWorkspace(testTheCache.workspace as TestingWorkspace)).toEqual([]);
  });

  it('checkCodeWorkspace catches a starter that already passes', async () => {
    const ws = allSettled.workspace as CodeWorkspace;
    const problems = await checkCodeWorkspace({ ...ws, starter: ws.solution });
    vexpect(problems).toContain('starter passes every test in part 1; it should fail at least one');
  });

  it('sample copy has no em or en dashes', () => {
    const text = JSON.stringify([allSettled, testTheCache]);
    vexpect(text).not.toMatch(/[\u2013\u2014]/);
  });
});

describe('expect with circular values', () => {
  const ring = (label: string) => {
    const node: { label: string; self?: unknown } = { label };
    node.self = node;
    return node;
  };

  it('not.toBe on two different circular objects passes instead of overflowing', () => {
    vexpect(() => expect(ring('a')).not.toBe(ring('a'))).not.toThrow();
  });

  it('toBe on circular objects fails with a readable message', () => {
    const a = ring('a');
    vexpect(() => expect(a).toBe(ring('a'))).toThrow(/same object.*\[Circular\]/);
    vexpect(() => expect(a).not.toBe(a)).toThrow(AssertionError);
  });

  it('toEqual compares circular values by shape', () => {
    vexpect(() => expect(ring('a')).toEqual(ring('a'))).not.toThrow();
    vexpect(() => expect(ring('a')).toEqual(ring('b'))).toThrow(/At label: expected "b" but got "a"/);
    const long = { next: undefined as unknown };
    long.next = { next: long };
    vexpect(() => expect(ring('a')).toEqual(long)).toThrow(AssertionError);
  });

  it('formats circular values as [Circular]', () => {
    vexpect(formatValue(ring('a'))).toBe('{ label: "a", self: [Circular] }');
  });
});
