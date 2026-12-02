// Interview lesson, code workspace (SPEC 10). mapLimit: run an async function over a list with at
// most N calls in flight. The scenes draw a queue of waiting tasks feeding N worker slots, with a
// results row indexed by input position. No em or en dashes anywhere in this file.
import type { ArrayStructure, QueueStructure, Tone } from '../../schema';
import type { InterviewLesson } from '../../interview-schema';

/** Tasks that have not started yet, front first. Task ids stay put as the queue shifts. */
const waiting = (letters: string[], tone?: Tone): QueueStructure => ({
  kind: 'queue',
  id: 'waiting',
  label: 'waiting',
  items: letters.map((l) => ({ id: l, value: l, tone })),
});

/** The worker slots. A slot holds the task it is running, or "-" when it is free. */
const workers = (slots: [string, Tone][]): ArrayStructure => ({
  kind: 'array',
  id: 'workers',
  label: 'workers',
  indices: false,
  cells: slots.map(([value, tone], i) => ({ id: `w${i + 1}`, value, tone })),
});

/** Results by input index. A lowercase letter is the result of the task with that capital letter. */
const out = (done: string, tone: Tone = 'good'): ArrayStructure => ({
  kind: 'array',
  id: 'out',
  label: 'results',
  indices: false,
  beside: true,
  cells: Array.from({ length: 4 }, (_, i) => {
    const v = done[i];
    return v && v !== '?' ? { id: `o${i}`, value: v, tone } : { id: `o${i}`, value: '?', tone: 'idle' as Tone };
  }),
});

const lesson: InterviewLesson = {
  kind: 'lesson',
  slug: 'concurrency-limit',
  title: 'Run N tasks at a time',
  module: 'async-javascript',
  topic: 'Concurrency limits',
  difficulty: 'medium',
  minutes: 25,
  youllLearn: [
    'Why Promise.all over a big list can overload a service',
    'A shared index that hands out work to N runners',
    'Keeping results in input order whatever finishes first',
    'Failing fast and starting nothing new after an error',
  ],

  problem: {
    statement: [
      'A photo app has 200 images to upload. Sending all 200 at once overloads the server and the phone, but sending them one by one is slow.',
      'Write `mapLimit(items, limit, fn)`. It calls `fn(item, index)` for every item, where `fn` returns a promise. At most `limit` calls may be pending at the same moment, and the next one starts as soon as one finishes. It returns a promise for an array with each result at the same index as its item.',
    ],
    examples: [
      {
        input: 'mapLimit(["a", "b", "c", "d"], 2, upload)',
        output: 'four results in input order, with never more than 2 uploads pending',
      },
      {
        input: 'mapLimit([3, 1, 2], 3, wait), where item 3 takes longest',
        output: 'results for 3, 1, 2 in that order, not in finish order',
      },
    ],
    constraints: ['limit is a whole number, 1 or more', 'fn receives the item and its index', 'The input has at least one item (part 1)'],
  },

  steps: [
    {
      kind: 'concept',
      title: 'Too many uploads at once',
      body: [
        'Four tasks, A to D, wait in a line. Each one is an async call, like an upload.',
        'We have two worker slots. The goal is a pool: never more than two tasks running, and every task done in the end, with its result kept in a row by position.',
      ],
      leet: { pose: 'idle', says: 'Two workers, four tasks. Who goes next when one finishes?' },
      scene: {
        structures: [waiting(['A', 'B', 'C', 'D']), workers([['-', 'idle'], ['-', 'idle']]), out('')],
        vars: [{ name: 'limit', value: 2 }, { name: 'inFlight', value: 0 }],
        caption: 'Two slots for four tasks',
      },
    },
    {
      kind: 'concept',
      title: 'Promise.all starts everything',
      body: [
        'The quick version is `Promise.all(items.map(fn))`. It is short and the results come back in order.',
        'But `map` calls `fn` for every item at once. Four tasks mean four calls in flight, and 200 images mean 200. There is no limit anywhere in it.',
      ],
      scene: {
        structures: [workers([['A', 'bad'], ['B', 'bad'], ['C', 'bad'], ['D', 'bad']]), out('')],
        vars: [{ name: 'limit', value: 2 }, { name: 'inFlight', value: 4, tone: 'bad' }],
        caption: 'Everything started at once',
        leet: { pose: 'oops' },
      },
    },
    {
      kind: 'concept',
      title: 'Runners that pull the next index',
      body: [
        'Start `limit` runners. Each one reads a shared counter `next`, adds one to it, runs `fn` for that item, saves the result at that index, and loops.',
        'When `next` passes the end, the runner stops. Free runners grab new work at once, so slots never sit idle.',
      ],
      leet: { pose: 'hint', says: 'A shared counter hands out work. No queue object needed.' },
      quiz: {
        question: 'Four tasks each take 100 ms and `limit` is 2. About how long until all are done?',
        options: ['100 ms', '200 ms', '400 ms'],
        answer: 1,
        explain: 'Two run at a time. The first pair finishes at 100 ms and the next pair starts at once, finishing at 200 ms. A strict one-by-one version would need 400.',
      },
      scene: {
        structures: [waiting(['A', 'B', 'C', 'D']), workers([['-', 'idle'], ['-', 'idle']]), out('')],
        vars: [{ name: 'next', value: 0 }, { name: 'limit', value: 2 }],
        caption: 'Two runners share one counter',
      },
    },
    {
      kind: 'concept',
      title: 'Fill the slots',
      body: [
        'Both runners start. One takes index 0 and one takes index 1, so tasks A and B run and `next` becomes 2.',
        'C and D keep waiting. That is exactly `limit` calls in flight, no more.',
      ],
      scene: {
        structures: [waiting(['C', 'D']), workers([['A', 'active'], ['B', 'active']]), out('')],
        vars: [{ name: 'next', value: 2 }, { name: 'inFlight', value: 2 }],
        caption: 'A and B run, the rest wait',
      },
    },
    {
      kind: 'concept',
      title: 'A free slot fills at once',
      body: [
        'B is quick and finishes first. Its runner stores the result at index 1, then immediately takes index 2, so C starts while A is still running.',
        'We do not wait for A. Starting in batches of two would leave a slot idle.',
      ],
      scene: {
        structures: [waiting(['D']), workers([['A', 'active'], ['C', 'active']]), out('?b')],
        vars: [{ name: 'next', value: 3 }, { name: 'inFlight', value: 2 }],
        caption: 'B is done, C takes its place',
      },
    },
    {
      kind: 'concept',
      title: 'Results keep their positions',
      body: [
        'A finishes next and D starts. The results row is filled by index, never by arrival, so `a` lands at 0 even though `b` got there first.',
        'When the last runner stops, the whole row is ready in input order.',
      ],
      scene: {
        structures: [waiting([]), workers([['D', 'active'], ['C', 'active']]), out('ab')],
        vars: [{ name: 'next', value: 4 }, { name: 'inFlight', value: 2 }],
        caption: 'Each result goes to its own slot',
      },
    },
    {
      kind: 'concept',
      title: 'One failure stops the pool',
      body: [
        'If any `fn` rejects, `mapLimit` rejects with that error straight away. It should not wait for the rest.',
        'Calls already running cannot be cancelled, but each runner checks a `failed` flag before taking more work. Nothing new starts, so D stays in line.',
      ],
      leet: { pose: 'hint', says: 'Check the flag before you take the next index.' },
      quiz: {
        question: 'A worker\'s task rejects while another is still running. What should the other worker do when it finishes?',
        options: ['Start the next waiting task', 'Take nothing new and stop', 'Retry the failed task'],
        answer: 1,
        explain: 'The pool has already failed. The running call cannot be cancelled, but its runner must check the flag and stop instead of starting more work.',
      },
      scene: {
        structures: [waiting(['D'], 'muted'), workers([['A', 'bad'], ['C', 'active']]), out('?b')],
        vars: [{ name: 'failed', value: 'true', tone: 'bad' }, { name: 'inFlight', value: 1 }],
        caption: 'A fails, D never starts',
        leet: { pose: 'oops' },
      },
    },
    {
      kind: 'challenge',
      title: 'Write mapLimit',
      body: [
        'Build `mapLimit` in the workspace: the pool with ordered results first, then failing fast, then the edge cases. Each part also re-runs the earlier ones.',
      ],
    },
    {
      kind: 'recap',
      title: 'Recap',
      body: ['A pool is `limit` runners sharing one counter. They keep slots full and write results by index.'],
      takeaways: [
        '`Promise.all(items.map(fn))` has no limit, so do not use it for big lists.',
        'Start `min(limit, items.length)` runners that each pull the next index until none is left.',
        'Store each result at its own index so order never depends on finish time.',
        'On an error, reject at once and make every runner stop taking new work.',
      ],
      complexity: { time: 'O(n) calls, about n/limit rounds', space: 'O(n) for results' },
      scene: {
        structures: [waiting([]), workers([['-', 'visited'], ['-', 'visited']]), out('abcd')],
        vars: [{ name: 'next', value: 4 }, { name: 'results', value: 4, tone: 'good' }],
        caption: 'Four results, two at a time',
      },
    },
  ],

  workspace: {
    kind: 'code',
    exports: ['mapLimit'],
    starter: `// Call fn(item, index) for every item with at most limit calls pending at once.
// Resolve with the results in input order.
function mapLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  // Replace this line with your pool.
  return Promise.resolve([]);
}
`,
    solution: `// Call fn(item, index) for every item with at most limit calls pending at once.
// Resolve with the results in input order. Reject with the first error and start nothing new.
async function mapLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  let failed = false;

  // Each runner keeps taking the next unclaimed index until the list is used up or something failed.
  async function runner(): Promise<void> {
    while (!failed && next < items.length) {
      const index = next++;
      try {
        results[index] = await fn(items[index], index);
      } catch (err) {
        failed = true;
        throw err;
      }
    }
  }

  const count = Math.min(limit, items.length);
  const runners = Array.from({ length: count }, () => runner());
  // Promise.all rejects as soon as one runner throws, without waiting for the others.
  await Promise.all(runners);
  return results;
}
`,
    parts: [
      {
        title: 'Limit and keep order',
        brief: [
          '`mapLimit(items, limit, fn)` calls `fn(item, index)` for each item and resolves with the results in input order, whatever order they finish in. At most `limit` calls may be pending at once, and when one finishes the next item starts immediately, not at the end of a batch.',
        ],
        tests: [
          {
            name: 'never has more than limit calls in flight',
            code: `let running = 0;
let peak = 0;
const fn = spy(async (item) => {
  running += 1;
  peak = Math.max(peak, running);
  await new Promise((resolve) => setTimeout(resolve, 100));
  running -= 1;
  return item * 2;
});
const onDone = spy();
mapLimit([1, 2, 3, 4, 5], 2, fn).then(onDone);
await flush();
expect(fn.callCount).toBe(2);
await clock.tick(100);
expect(fn.callCount).toBe(4);
await clock.tick(100);
expect(fn.callCount).toBe(5);
await clock.tick(100);
expect(peak).toBe(2);
expect(onDone.calls[0]).toEqual([[2, 4, 6, 8, 10]]);`,
          },
          {
            name: 'starts the next task as soon as one finishes, not in batches',
            code: `// Item 1 is slow. Items 2, 3 and 4 are quick.
const fn = spy((item) => new Promise((resolve) => setTimeout(() => resolve(item), item === 1 ? 300 : 100)));
mapLimit([1, 2, 3, 4], 2, fn).catch(() => {});
await flush();
expect(fn.callCount).toBe(2);
await clock.tick(100);
// Item 2 is done, so item 3 takes its slot while item 1 still runs.
expect(fn.callCount).toBe(3);
await clock.tick(100);
expect(fn.callCount).toBe(4);`,
          },
          {
            name: 'returns results in input order, not finish order',
            code: `// Item 1 takes 400 ms, item 3 only 200 ms.
const fn = (item) => new Promise((resolve) => setTimeout(() => resolve('r' + item), (5 - item) * 100));
const onDone = spy();
mapLimit([1, 2, 3], 3, fn).then(onDone);
await clock.tick(400);
expect(onDone.calls[0]).toEqual([['r1', 'r2', 'r3']]);`,
          },
          {
            name: 'passes the item and its index to fn',
            code: `const fn = spy((item) => Promise.resolve(item));
mapLimit(['a', 'b', 'c'], 1, fn).catch(() => {});
await clock.tick(10);
expect(fn.calls).toEqual([['a', 0], ['b', 1], ['c', 2]]);`,
          },
          {
            name: 'with a limit of one it runs the tasks one at a time',
            code: `const fn = spy((item) => new Promise((resolve) => setTimeout(() => resolve(item), 50)));
mapLimit([1, 2, 3], 1, fn).catch(() => {});
await flush();
expect(fn.callCount).toBe(1);
await clock.tick(50);
expect(fn.callCount).toBe(2);
await clock.tick(50);
expect(fn.callCount).toBe(3);`,
          },
        ],
      },
      {
        title: 'Reject on the first error',
        brief: [
          'If any `fn` call rejects, the returned promise rejects with that error immediately, without waiting for calls still running. After a failure, start no more calls: running ones finish on their own, but nothing waiting in the list may begin. A `fn` that throws synchronously counts as a rejection.',
        ],
        tests: [
          {
            name: 'rejects with the first error without waiting for the rest',
            code: `const fn = (item) => new Promise((resolve, reject) => {
  if (item === 2) setTimeout(() => reject(new Error('boom 2')), 50);
  else setTimeout(() => resolve(item), 1000);
});
const onFail = spy();
mapLimit([1, 2, 3], 3, fn).catch(onFail);
await clock.tick(50);
// Waiting for the slow ones would leave this empty until 1000 ms.
expect(onFail.callCount).toBe(1);
expect(onFail.calls[0][0].message).toBe('boom 2');`,
          },
          {
            name: 'starts nothing new after a failure',
            code: `const fn = spy((item) => new Promise((resolve, reject) => {
  if (item === 1) setTimeout(() => reject(new Error('boom')), 50);
  else setTimeout(() => resolve(item), 100);
}));
mapLimit([1, 2, 3, 4, 5], 2, fn).catch(() => {});
await clock.tick(50);
await clock.tick(500);
// Only items 1 and 2 ever started. A runner that forgets to check the flag would start item 3 at 100 ms.
expect(fn.callCount).toBe(2);`,
          },
          {
            name: 'a failing task stops its own runner too',
            code: `const fn = spy(() => Promise.reject(new Error('nope')));
mapLimit([1, 2, 3, 4], 1, fn).catch(() => {});
await clock.tick(100);
expect(fn.callCount).toBe(1);`,
          },
          {
            name: 'treats a synchronous throw as a rejection',
            code: `const fn = () => { throw new Error('sync boom'); };
const onFail = spy();
const result = mapLimit([1, 2], 2, fn);
result.catch(onFail);
await flush();
expect(onFail.callCount).toBe(1);
expect(onFail.calls[0][0].message).toBe('sync boom');`,
          },
          {
            name: 'still resolves in order when nothing fails',
            code: `const fn = (item) => new Promise((resolve) => setTimeout(() => resolve(item * 10), (4 - item) * 50));
const onDone = spy();
mapLimit([1, 2, 3], 2, fn).then(onDone);
await clock.tick(300);
expect(onDone.calls[0]).toEqual([[10, 20, 30]]);`,
          },
        ],
      },
      {
        title: 'Edge cases',
        brief: [
          'Handle the inputs that break counters. An empty list resolves with `[]` and never calls `fn`. A `limit` larger than the list starts every item at once and no more. Results that are falsy, like `0` or an empty string, stay in their slots.',
        ],
        tests: [
          {
            name: 'resolves an empty list with an empty array',
            code: `const fn = spy(() => Promise.resolve(1));
const onDone = spy();
mapLimit([], 3, fn).then(onDone);
await flush();
// With no items, nothing ever finishes to trigger a "last one done" resolve.
expect(onDone.callCount).toBe(1);
expect(onDone.calls[0]).toEqual([[]]);
expect(fn.callCount).toBe(0);`,
          },
          {
            name: 'a limit above the list length starts each item once',
            code: `const fn = spy((item) => new Promise((resolve) => setTimeout(() => resolve(item), 10)));
const onDone = spy();
mapLimit([1, 2], 10, fn).then(onDone);
await flush();
expect(fn.callCount).toBe(2);
await clock.tick(10);
expect(onDone.calls[0]).toEqual([[1, 2]]);
expect(fn.callCount).toBe(2);`,
          },
          {
            name: 'keeps falsy results in their slots',
            code: `const values = [0, '', false, null];
const fn = (item, index) => new Promise((resolve) => setTimeout(() => resolve(values[index]), 10));
const onDone = spy();
mapLimit(['a', 'b', 'c', 'd'], 2, fn).then(onDone);
await clock.tick(20);
expect(onDone.calls[0]).toEqual([[0, '', false, null]]);`,
          },
          {
            name: 'does not change the input list',
            code: `const items = [3, 1, 2];
const fn = (item) => Promise.resolve(item);
const onDone = spy();
mapLimit(items, 2, fn).then(onDone);
await flush();
expect(items).toEqual([3, 1, 2]);
expect(onDone.calls[0]).toEqual([[3, 1, 2]]);`,
          },
        ],
      },
    ],
    hints: [
      'Keep a `next` counter and a results array. Write a small async runner that loops while `next < items.length`, claims `const index = next++`, awaits `fn`, and stores the value at `results[index]`.',
      'Start `limit` runners and wait for all of them with `Promise.all`. It resolves when every runner has stopped, and it rejects as soon as one runner throws. Start fewer when there are fewer items.',
      'For part 2, set a `failed` flag in a catch block, rethrow, and add `!failed` to the runner loop condition so the other runners stop after their current call.',
    ],
  },
};

export default lesson;
