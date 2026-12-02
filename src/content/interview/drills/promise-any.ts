// Code drill: Promise.any (SPEC 10.3). Same shape as promise-all-settled.ts.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'promise-any',
  title: 'Promise.any',
  module: 'async-javascript',
  topic: 'Promise combinators',
  difficulty: 'medium',
  minutes: 20,
  lesson: 'promise-all',
  problem: {
    statement: [
      'Write `promiseAny(promises)`, your own version of `Promise.any`, without calling the built-in one.',
      'It returns a promise that fulfils with the value of the first input to fulfil. Rejections are ignored while at least one input might still succeed, so a failing mirror server does not stop you using the one that works.',
      'Think of fetching the same file from three mirrors: you want the first good copy and do not care how many mirrors were down.',
    ],
    examples: [
      {
        input: 'promiseAny([failsFast, succeedsSlowly])',
        output: 'a promise that fulfils with the slow success',
        note: 'The early rejection is ignored.',
      },
      {
        input: 'promiseAny([ Promise.resolve("a"), Promise.resolve("b") ])',
        output: 'a promise that fulfils with "a"',
      },
    ],
    constraints: ['Do not call Promise.any or Promise.race.', 'At least one input is expected to fulfil in part 1.'],
  },
  workspace: {
    kind: 'code',
    exports: ['promiseAny'],
    starter: `// Fulfil with the first input to fulfil. Ignore rejections while another input could still succeed.
function promiseAny<T>(promises: Promise<T>[]): Promise<T> {
  // Replace this line with your version.
  return Promise.resolve(undefined as unknown as T);
}
`,
    solution: `// Fulfil with the first input to fulfil. If every input rejects, reject with an AggregateError.
function promiseAny<T>(items: Iterable<T | PromiseLike<T>>): Promise<T> {
  const list = Array.from(items);
  return new Promise<T>((resolve, reject) => {
    const reasons: unknown[] = new Array(list.length);
    let remaining = list.length;
    const fail = () => reject(new AggregateError(reasons, 'All promises were rejected'));
    if (remaining === 0) {
      fail();
      return;
    }
    list.forEach((item, i) => {
      Promise.resolve(item).then(resolve, (reason) => {
        reasons[i] = reason; // by index, so the order is the input order
        remaining -= 1;
        if (remaining === 0) fail();
      });
    });
  });
}
`,
    parts: [
      {
        title: 'First fulfilment wins',
        brief: [
          'Resolve with the first input to fulfil. A rejection never settles the result on its own: skip it and keep waiting for a success. Once one input has fulfilled, later results change nothing.',
        ],
        tests: [
          {
            name: 'an early rejection does not end the race',
            code: `const fails = new Promise((_, reject) => setTimeout(() => reject(new Error('down')), 100));
const works = new Promise((resolve) => setTimeout(() => resolve('mirror b'), 300));
const onOk = spy();
const onFail = spy();
promiseAny([fails, works]).then(onOk, onFail);
await clock.tick(300);
expect(onFail.callCount).toBe(0);
expect(onOk.calls).toEqual([['mirror b']]);`,
          },
          {
            name: 'fulfils with the fastest success, not the first in the list',
            code: `const slow = new Promise((resolve) => setTimeout(() => resolve('slow'), 300));
const fast = new Promise((resolve) => setTimeout(() => resolve('fast'), 100));
const onOk = spy();
promiseAny([slow, fast]).then(onOk);
await clock.tick(100);
expect(onOk.calls).toEqual([['fast']]);`,
          },
          {
            name: 'a later rejection cannot undo a success',
            code: `const works = new Promise((resolve) => setTimeout(() => resolve('ok'), 100));
const failsLater = new Promise((_, reject) => setTimeout(() => reject(new Error('late')), 300));
const onOk = spy();
const onFail = spy();
promiseAny([works, failsLater]).then(onOk, onFail);
await clock.tick(300);
expect(onOk.calls).toEqual([['ok']]);
expect(onFail.callCount).toBe(0);`,
          },
          {
            name: 'stays pending while the only success is still coming',
            code: `const fails = new Promise((_, reject) => setTimeout(() => reject(new Error('down')), 50));
const works = new Promise((resolve) => setTimeout(() => resolve('ok'), 400));
const done = spy();
promiseAny([fails, works]).then(done, done);
await clock.tick(399);
// One rejection out of two is not "all rejected" yet.
expect(done.callCount).toBe(0);
await clock.tick(1);
expect(done.callCount).toBe(1);`,
          },
          {
            name: 'two successes settle once with the first',
            code: `const onOk = spy();
promiseAny([Promise.resolve('one'), Promise.resolve('two')]).then(onOk);
await flush();
expect(onOk.calls).toEqual([['one']]);`,
          },
        ],
      },
      {
        title: 'When everything rejects',
        brief: [
          'If every input rejects, reject with an `AggregateError` whose `errors` array holds the reasons in input order, not in the order they failed. An empty list can never succeed, so it must reject straight away with an `AggregateError` and an empty `errors` array.',
        ],
        tests: [
          {
            name: 'rejects with an AggregateError when all reject',
            code: `const onFail = spy();
promiseAny([Promise.reject('a'), Promise.reject('b')]).catch(onFail);
await flush();
expect(onFail.callCount).toBe(1);
expect(onFail.calls[0][0]).toBeInstanceOf(AggregateError);`,
          },
          {
            name: 'errors are in input order, not finish order',
            code: `const first = new Promise((_, reject) => setTimeout(() => reject('slow reason'), 300));
const second = new Promise((_, reject) => setTimeout(() => reject('fast reason'), 100));
const onFail = spy();
promiseAny([first, second]).catch(onFail);
await clock.tick(300);
expect(onFail.calls[0][0].errors).toEqual(['slow reason', 'fast reason']);`,
          },
          {
            name: 'waits for the last rejection before failing',
            code: `const a = new Promise((_, reject) => setTimeout(() => reject('a'), 100));
const b = new Promise((_, reject) => setTimeout(() => reject('b'), 400));
const onFail = spy();
promiseAny([a, b]).catch(onFail);
await clock.tick(399);
expect(onFail.callCount).toBe(0);
await clock.tick(1);
expect(onFail.callCount).toBe(1);`,
          },
          {
            name: 'an empty list rejects at once with no errors',
            code: `const onFail = spy();
promiseAny([]).catch(onFail);
await flush();
// A counter that waits for the last rejection never fires when there are none.
expect(onFail.callCount).toBe(1);
expect(onFail.calls[0][0]).toBeInstanceOf(AggregateError);
expect(onFail.calls[0][0].errors).toEqual([]);`,
          },
          {
            name: 'a plain value counts as a success',
            code: `const fails = new Promise((_, reject) => setTimeout(() => reject(new Error('down')), 100));
const onOk = spy();
promiseAny([fails, 'cached']).then(onOk);
await flush();
expect(onOk.calls).toEqual([['cached']]);`,
          },
        ],
      },
    ],
    hints: [
      'Resolving is easy: pass the same `resolve` to every input and the first success wins. The work is in knowing when every input has failed.',
      'Keep a reasons array the same length as the input and a count of rejections still to come. Write each reason at its own index so finish order cannot shuffle them, and reject when the count reaches zero.',
      'Reject with a `new AggregateError`, passing it `reasons` and a message. An empty list never reaches zero by counting down, so reject straight away. Use `Promise.resolve(x)` so plain values work too.',
    ],
  },
};

export default drill;
