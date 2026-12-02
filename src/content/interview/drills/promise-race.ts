// Code drill: Promise.race (SPEC 10.3). Same shape as promise-all-settled.ts.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'promise-race',
  title: 'Promise.race',
  module: 'async-javascript',
  topic: 'Promise combinators',
  difficulty: 'easy',
  minutes: 15,
  lesson: 'promise-all',
  problem: {
    statement: [
      'Write `race(promises)`, your own version of `Promise.race`, without calling the built-in one.',
      'It returns a promise that settles the same way as the first input to settle. If that input fulfils, the result fulfils with the same value. If it rejects, the result rejects with the same reason. Anything that settles later is ignored.',
      'A typical use is a search box that asks two servers at once and shows whichever answers first, or a request raced against a timer so a slow server cannot freeze the page.',
    ],
    examples: [
      {
        input: 'race([slow, fast]), where fast fulfils with "b" first',
        output: 'a promise that fulfils with "b"',
      },
      {
        input: 'race([fails, slower]), where fails rejects first',
        output: 'a promise that rejects with the same reason',
        note: 'A fast rejection wins just like a fast success does.',
      },
    ],
    constraints: ['Do not call Promise.race.', 'Every input is a promise in part 1.'],
  },
  workspace: {
    kind: 'code',
    exports: ['race'],
    starter: `// Settle like the first input to settle: same value if it fulfils, same reason if it rejects.
function race<T>(promises: Promise<T>[]): Promise<T> {
  // Replace this line with your version.
  return Promise.resolve(undefined as unknown as T);
}
`,
    solution: `// Settle like the first input to settle: same value if it fulfils, same reason if it rejects.
function race<T>(items: Iterable<T | PromiseLike<T>>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    // A promise settles only once, so the first input to call resolve or reject wins
    // and every later call does nothing. An empty list never calls either, so it stays pending.
    for (const item of items) {
      // Promise.resolve turns plain values and thenables into promises we can wait on.
      Promise.resolve(item).then(resolve, reject);
    }
  });
}
`,
    parts: [
      {
        title: 'First to settle wins',
        brief: [
          'Every input is a promise. Return a promise that fulfils with the first input to fulfil, or rejects with the first input to reject, whichever settles first. Later results must not change anything.',
        ],
        tests: [
          {
            name: 'fulfils with the fastest value',
            code: `const slow = new Promise((resolve) => setTimeout(() => resolve('slow'), 300));
const fast = new Promise((resolve) => setTimeout(() => resolve('fast'), 100));
const onOk = spy();
race([slow, fast]).then(onOk);
await clock.tick(100);
expect(onOk.callCount).toBe(1);
expect(onOk.calls[0]).toEqual(['fast']);`,
          },
          {
            name: 'a fast rejection beats a slower success',
            code: `const fails = new Promise((_, reject) => setTimeout(() => reject(new Error('boom')), 100));
const slower = new Promise((resolve) => setTimeout(() => resolve('late'), 300));
const onOk = spy();
const onFail = spy();
race([fails, slower]).then(onOk, onFail);
await clock.tick(300);
// Unlike Promise.any, a rejection is a result too.
expect(onOk.callCount).toBe(0);
expect(onFail.callCount).toBe(1);
expect(onFail.calls[0][0].message).toBe('boom');`,
          },
          {
            name: 'a fast success beats a slower rejection',
            code: `const fast = new Promise((resolve) => setTimeout(() => resolve('ok'), 100));
const slowFail = new Promise((_, reject) => setTimeout(() => reject(new Error('late')), 300));
const onOk = spy();
const onFail = spy();
race([slowFail, fast]).then(onOk, onFail);
await clock.tick(300);
expect(onOk.calls).toEqual([['ok']]);
expect(onFail.callCount).toBe(0);`,
          },
          {
            name: 'stays pending until something settles',
            code: `const done = spy();
const first = new Promise((resolve) => setTimeout(() => resolve('x'), 200));
race([first]).then(done, done);
await clock.tick(199);
expect(done.callCount).toBe(0);
await clock.tick(1);
expect(done.callCount).toBe(1);`,
          },
          {
            name: 'the earlier input wins when both are already settled',
            code: `const onOk = spy();
race([Promise.resolve('first'), Promise.resolve('second')]).then(onOk);
await flush();
expect(onOk.calls).toEqual([['first']]);`,
          },
        ],
      },
      {
        title: 'Plain values and empty lists',
        brief: [
          'Callers mix plain values in with promises, like `race([loadUser(), "cached"])`. Treat a plain value, or any object with a `then` method, as an input that settles straight away. An empty list has no winner, so the result must simply stay pending forever, as the built-in does.',
        ],
        tests: [
          {
            name: 'a plain value wins against a slow promise',
            code: `const slow = new Promise((resolve) => setTimeout(() => resolve('slow'), 500));
const onOk = spy();
race([slow, 'cached']).then(onOk);
await flush();
expect(onOk.calls).toEqual([['cached']]);`,
          },
          {
            name: 'an empty list stays pending forever',
            code: `const done = spy();
race([]).then(done, done);
await clock.runAll();
await flush();
// Nothing can ever win, so neither handler runs.
expect(done.callCount).toBe(0);`,
          },
          {
            name: 'waits on objects with a then method',
            code: `const thenable = { then(resolve) { setTimeout(() => resolve('thenable'), 50); } };
const slow = new Promise((resolve) => setTimeout(() => resolve('slow'), 500));
const onOk = spy();
race([slow, thenable]).then(onOk);
await clock.tick(50);
expect(onOk.calls).toEqual([['thenable']]);`,
          },
          {
            name: 'a rejected promise still beats a later plain value',
            code: `const fails = Promise.reject(new Error('first'));
const onOk = spy();
const onFail = spy();
race([fails, 'plain']).then(onOk, onFail);
await flush();
expect(onFail.callCount).toBe(1);
expect(onOk.callCount).toBe(0);`,
          },
        ],
      },
    ],
    hints: [
      'A promise can only settle once. If you hand the same `resolve` and `reject` to every input, the first one to call either of them wins and the rest are ignored for free.',
      'Wrap the result in `new Promise((resolve, reject) => ...)` and, for each input, attach `.then(resolve, reject)`. Do not collect results in an array: nothing needs counting.',
      'For part 2, `Promise.resolve(x)` turns a plain value or a thenable into a promise. An empty list never calls resolve or reject, which is exactly the behaviour you want.',
    ],
  },
};

export default drill;
