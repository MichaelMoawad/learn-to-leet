// Sample drill with a CODE workspace (SPEC 10.3). Use it as the template for code drills.
//
// Shape:
// - `problem` is the prompt as an interviewer would say it: 30 to 200 words of statement, a few
//   examples, constraints. It describes part 1 only; later parts arrive as follow-ups.
//   Constraints and example inputs render as plain text, so no backticks there.
// - `workspace.exports` names what the user must define. The harness accepts a plain declaration,
//   a class or an `export`, and reports a missing name as "Define `allSettled`."
// - `starter` compiles, defines every export and fails at least one part 1 test quickly. Return a
//   wrong value rather than a promise that never settles, so the user sees red rows at once.
// - `solution` passes every test of every part.
// - Each part is a follow-up requirement: a title of 6 words or fewer, a 15 to 90 word brief and
//   2 to 8 tests. Run checks the current part and every earlier one, so the code has to keep
//   working as requirements pile up, the way a real interview goes.
// - A test is the body of an async function in plain JS. In scope: the exports, `expect`,
//   `clock` (fake timers: `await clock.tick(ms)`, `await clock.runAll()`, `clock.pending()`),
//   `flush()`, `spy()`, `deferred()`. Tests are shown to the user, so write them to be read: one
//   idea per test, a name that says the behaviour, no clever helpers.
// - Prefer spies plus `clock.tick` over awaiting a promise that a wrong answer would never settle:
//   the test then fails in milliseconds with a clear message instead of timing out.
// - Copy rules: our own words, no company names, no em or en dashes anywhere.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'promise-all-settled',
  title: 'Promise.allSettled',
  module: 'async-javascript',
  topic: 'Promise combinators',
  difficulty: 'medium',
  minutes: 20,
  lesson: 'promise-all',
  problem: {
    statement: [
      'Write `allSettled(promises)`, your own version of `Promise.allSettled`, without calling the built-in one.',
      'It returns a promise that waits for every input to settle, then resolves with an array holding one result per input, in input order. A fulfilled input becomes an object with `status: "fulfilled"` and its `value`, and a rejected one becomes an object with `status: "rejected"` and its `reason`.',
      'The returned promise never rejects, even when every input does. That is the whole point: a dashboard that loads five widgets wants to show the four that worked, not throw away everything because one failed.',
    ],
    examples: [
      {
        input: 'allSettled([ Promise.resolve(1), Promise.reject("no") ])',
        output: '[{ status: "fulfilled", value: 1 }, { status: "rejected", reason: "no" }]',
      },
      {
        input: 'allSettled([slow, fast]), where fast settles first',
        output: '[result of slow, result of fast]',
        note: 'Results follow input order, not the order things finish in.',
      },
    ],
    constraints: ['Do not call Promise.allSettled or Promise.all.', 'The input has at least one promise (part 1).'],
  },
  workspace: {
    kind: 'code',
    exports: ['allSettled'],
    starter: `type Settled<T> =
  | { status: 'fulfilled'; value: T }
  | { status: 'rejected'; reason: unknown };

// Wait for every promise, then resolve with one result per input, in input order. Never reject.
function allSettled<T>(promises: Promise<T>[]): Promise<Settled<T>[]> {
  // Replace this line with your version.
  return Promise.resolve([]);
}
`,
    solution: `type Settled<T> =
  | { status: 'fulfilled'; value: T }
  | { status: 'rejected'; reason: unknown };

// Wait for every input, then resolve with one result per input, in input order. Never reject.
function allSettled<T>(items: Iterable<T | PromiseLike<T>>): Promise<Settled<T>[]> {
  const list = Array.from(items);
  return new Promise((resolve) => {
    const results: Settled<T>[] = new Array(list.length);
    let remaining = list.length;
    if (remaining === 0) {
      resolve(results);
      return;
    }
    const settle = (i: number, result: Settled<T>) => {
      results[i] = result;
      remaining -= 1;
      if (remaining === 0) resolve(results);
    };
    list.forEach((item, i) => {
      // Promise.resolve turns plain values and thenables into promises we can wait on.
      Promise.resolve(item).then(
        (value) => settle(i, { status: 'fulfilled', value }),
        (reason) => settle(i, { status: 'rejected', reason }),
      );
    });
  });
}
`,
    parts: [
      {
        title: 'The basic polyfill',
        brief: [
          'Every input is a promise and the list is never empty. Resolve with one `{ status, value }` or `{ status, reason }` per input, in input order, once the last one settles. Never reject.',
        ],
        tests: [
          {
            name: 'reports each fulfilled and rejected promise',
            code: `const result = await allSettled([Promise.resolve(1), Promise.reject(new Error('nope'))]);
expect(result).toEqual([
  { status: 'fulfilled', value: 1 },
  { status: 'rejected', reason: new Error('nope') },
]);`,
          },
          {
            name: 'never rejects, even when every promise does',
            code: `await expect(allSettled([Promise.reject('a'), Promise.reject('b')])).resolves.toEqual([
  { status: 'rejected', reason: 'a' },
  { status: 'rejected', reason: 'b' },
]);`,
          },
          {
            name: 'keeps input order, not finish order',
            code: `const slow = new Promise((resolve) => setTimeout(() => resolve('slow'), 300));
const fast = new Promise((resolve) => setTimeout(() => resolve('fast'), 100));
const done = allSettled([slow, fast]);
await clock.tick(300);
expect(await done).toEqual([
  { status: 'fulfilled', value: 'slow' },
  { status: 'fulfilled', value: 'fast' },
]);`,
          },
          {
            name: 'waits for the slowest promise',
            code: `const onDone = spy();
allSettled([
  new Promise((resolve) => setTimeout(() => resolve('quick'), 100)),
  new Promise((_, reject) => setTimeout(() => reject(new Error('late')), 500)),
]).then(onDone);
await clock.tick(499);
expect(onDone.callCount).toBe(0);
await clock.tick(1);
expect(onDone.callCount).toBe(1);`,
          },
          {
            name: 'returns a promise straight away',
            code: `const pending = deferred();
const result = allSettled([pending.promise]);
expect(result).toBeInstanceOf(Promise);
pending.resolve('later');
await expect(result).resolves.toEqual([{ status: 'fulfilled', value: 'later' }]);`,
          },
        ],
      },
      {
        title: 'Plain values and empty lists',
        brief: [
          'The interviewer adds two cases from real callers. Some pass plain values mixed in with promises, like `allSettled([loadUser(), 42])`: treat a plain value, or any object with a `then` method, as an input that settles right away. An empty list must resolve with `[]` instead of waiting forever.',
        ],
        tests: [
          {
            name: 'treats plain values as fulfilled',
            code: `await expect(allSettled([1, Promise.resolve(2), 'three'])).resolves.toEqual([
  { status: 'fulfilled', value: 1 },
  { status: 'fulfilled', value: 2 },
  { status: 'fulfilled', value: 'three' },
]);`,
          },
          {
            name: 'resolves an empty list with an empty array',
            code: `const onDone = spy();
allSettled([]).then(onDone);
await flush();
// A counter that waits for "the last one" never fires when there are none.
expect(onDone.callCount).toBe(1);
expect(onDone.calls[0][0]).toEqual([]);`,
          },
          {
            name: 'waits on objects with a then method',
            code: `const thenable = { then(resolve) { setTimeout(() => resolve('ready'), 50); } };
const done = spy();
allSettled([thenable]).then(done);
await clock.tick(50);
expect(done.calls[0]).toEqual([[{ status: 'fulfilled', value: 'ready' }]]);`,
          },
          {
            name: 'keeps plain values in place among slow promises',
            code: `const slow = new Promise((resolve) => setTimeout(() => resolve('slow'), 200));
const done = allSettled([slow, 'now']);
await clock.tick(200);
expect(await done).toEqual([
  { status: 'fulfilled', value: 'slow' },
  { status: 'fulfilled', value: 'now' },
]);`,
          },
        ],
      },
    ],
    hints: [
      'Keep a results array the same length as the input and a count of how many are still pending. Write each result into its own index, so finish order cannot shuffle them.',
      'Pass `.then` both a fulfilment and a rejection handler so a rejection is recorded instead of escaping. Resolve once the pending count reaches zero.',
      'For part 2, `Promise.resolve(x)` turns a plain value or a thenable into a promise. An empty list never reaches zero by counting down, so resolve it straight away.',
    ],
  },
};

export default drill;
