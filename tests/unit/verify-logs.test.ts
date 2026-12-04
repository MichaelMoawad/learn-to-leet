// verify: 'logs' (QuizQuestion.verify): the runner behind check-content's "what does this log?" check.
import { describe, expect, it } from 'vitest';
import { checkLogs, runLogs } from '../../scripts/verify-logs';

describe('runLogs', () => {
  it('formats each console.log call like Node and joins lines with ", "', async () => {
    const run = await runLogs(`console.log('a', 1); console.log([1, 'b'], { x: null }); console.log(typeof null)`);
    expect(run.lines).toEqual(["a 1", "[ 1, 'b' ] { x: null }", 'object']);
    expect(run.output).toBe("a 1, [ 1, 'b' ] { x: null }, object");
    expect(run.pending).toBe(false);
  });

  it('runs microtasks before timers, and timers in due order', async () => {
    const run = await runLogs(`
      setTimeout(() => console.log('t20'), 20);
      setTimeout(() => console.log('t0'), 0);
      Promise.resolve().then(() => console.log('p'));
      queueMicrotask(() => console.log('m'));
      console.log('sync');`);
    expect(run.output).toBe('sync, p, m, t0, t20');
  });

  it('uses virtual time, so long timers do not slow the check', async () => {
    const started = Date.now();
    const run = await runLogs(`setTimeout(() => console.log('late'), 30000)`);
    expect(run.output).toBe('late');
    expect(Date.now() - started).toBeLessThan(3000);
  });

  it('runs as a sloppy classic script', async () => {
    expect((await runLogs(`x = 5; console.log(x, this === globalThis)`)).output).toBe('5 true');
  });

  it('adds the name of an uncaught sync error and stops the script there', async () => {
    const run = await runLogs(`setTimeout(() => console.log('timer'), 0); console.log('before'); null.x; console.log('never')`);
    expect(run.output).toBe('before, TypeError, timer');
  });

  it('adds the name of an async error: a rejected promise or a throwing timer', async () => {
    expect((await runLogs(`async function f() { undefined(); } f(); console.log('sync')`)).output).toBe('sync, TypeError');
    expect((await runLogs(`setTimeout(() => { throw new RangeError('x'); }); setTimeout(() => console.log('next'))`)).output).toBe('RangeError, next');
  });

  it('reports a SyntaxError when the script does not parse', async () => {
    expect((await runLogs(`let a = 1; let a = 2; console.log(a)`)).output).toBe('SyntaxError');
  });

  it('marks an interval nobody clears as pending', async () => {
    const run = await runLogs(`setInterval(() => {}, 100)`);
    expect(run.pending).toBe(true);
  });

  it('clears timers and intervals', async () => {
    const run = await runLogs(`let n = 0; const id = setInterval(() => { n++; if (n === 3) { clearInterval(id); console.log(n); } }, 10); clearTimeout(setTimeout(() => console.log('no'), 5));`);
    expect(run).toMatchObject({ output: '3', pending: false });
  });
});

describe('checkLogs', () => {
  const q = { code: `for (var i = 0; i < 2; i++) setTimeout(() => console.log(i));`, options: ['0, 1', '2, 2', '1, 1'], answer: 1, verify: 'logs' as const };

  it('passes when the logs equal options[answer]', async () => {
    expect(await checkLogs(q, 'question 1')).toEqual([]);
  });

  it('on a mismatch prints what the code logged', async () => {
    const out = await checkLogs({ ...q, options: ['0, 1', '3, 3'] }, 'question 1');
    expect(out).toEqual(['question 1: the code logs "2, 2" but the answer (B) says "3, 3"']);
  });

  it('fails when the output is one of the wrong options', async () => {
    const out = await checkLogs({ ...q, answer: 0 }, 'question 1');
    expect(out[0]).toMatch(/logs "2, 2", which is option B, a wrong option; the answer \(A\) says "0, 1"/);
  });

  it('needs code, and ignores questions without verify', async () => {
    expect(await checkLogs({ options: ['a', 'b'], answer: 0, verify: 'logs' }, 'q')).toEqual(['q: verify "logs" needs code']);
    expect(await checkLogs({ options: ['a', 'b'], answer: 0 }, 'q')).toEqual([]);
  });

  it('reports pending timers', async () => {
    expect((await checkLogs({ code: 'setInterval(() => {}, 1)', options: ['', 'x'], answer: 0, verify: 'logs' }, 'q'))[0]).toMatch(/timers still pending/);
  });
});
