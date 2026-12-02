// Interview lesson, code workspace (SPEC 10). Teaches building Promise.all.
// Scenes: three input promises settle out of order into result slots by index.
// Copy rules: our own words, no company names, no em or en dashes anywhere in the file.
import type { ArrayStructure, CellInput, Scene, Tone } from '../../schema';
import type { InterviewLesson } from '../../interview-schema';

type Slot = [value: string, tone?: Tone];

/** The inputs, labelled with how long each takes. */
const inputs = (tones: [Tone?, Tone?, Tone?] = []): ArrayStructure => ({
  kind: 'array',
  id: 'in',
  label: 'promises',
  indices: false,
  cells: [
    { id: 'a', value: 'A', sub: '300ms', tone: tones[0] },
    { id: 'b', value: 'B', sub: '100ms', tone: tones[1] },
    { id: 'c', value: 'C', sub: '200ms', tone: tones[2] },
  ],
});

/** The result slots. A '?' is a slot that is still empty. */
const slots = (cells: [Slot, Slot, Slot], pointer?: { at: number; tone?: Tone }): ArrayStructure => ({
  kind: 'array',
  id: 'out',
  label: 'results',
  cells: cells.map(([value, tone], i): CellInput => ({ id: 's' + i, value, tone: tone ?? (value === '?' ? 'muted' : undefined) })),
  pointers: pointer ? [{ id: 'i', at: pointer.at, tone: pointer.tone }] : undefined,
});

const EMPTY: [Slot, Slot, Slot] = [['?'], ['?'], ['?']];

const scene = (s: Omit<Scene, 'leet'> & { at?: string }): Scene => ({ ...s, leet: s.at ? { at: s.at } : undefined });

const lesson: InterviewLesson = {
  kind: 'lesson',
  slug: 'promise-all',
  title: 'Build Promise.all',
  module: 'async-javascript',
  topic: 'Promise combinators',
  difficulty: 'medium',
  minutes: 20,
  youllLearn: [
    'Why results go in a slot by index, not in finish order',
    'How a countdown tells you when the last promise is done',
    'Why one rejection settles the whole result at once',
    'Edge cases: an empty list and plain values',
  ],

  problem: {
    statement: [
      'Write `promiseAll(promises)`, your own version of `Promise.all`, without calling the built-in one.',
      'It returns a promise that resolves with an array of every result, in the same order as the input, once all of the inputs have fulfilled. If any input rejects, the returned promise rejects with that reason straight away, without waiting for the others.',
      'A product page that loads a user, their orders and their settings in parallel uses exactly this: one list of results, or one failure.',
    ],
    examples: [
      {
        input: 'promiseAll([slowA, fastB, midC]) where B finishes first, then C, then A',
        output: '[A result, B result, C result]',
        note: 'Results follow input order, not finish order.',
      },
      { input: 'promiseAll([ Promise.resolve(1), Promise.reject("no") ])', output: 'rejects with "no"' },
    ],
    constraints: ['Do not call Promise.all, Promise.allSettled or Promise.race.', 'The list may hold plain values and may be empty (parts 2 and 3).'],
  },

  steps: [
    {
      kind: 'concept',
      title: 'Many promises, one result',
      body: [
        'Three requests run at the same time. Promise A takes 300 ms, B takes 100 ms and C takes 200 ms.',
        'We want one promise that gives back all three results as an array. The array has a slot for each input, and one promise should settle once every slot is filled.',
      ],
      scene: scene({ structures: [inputs(), slots(EMPTY)], vars: [{ name: 'remaining', value: 3 }], caption: 'Three inputs, three empty slots', at: 'in/b' }),
    },
    {
      kind: 'concept',
      title: 'The push mistake',
      body: [
        'The first idea is to push each result onto an array as it arrives. That reads naturally, and it quietly breaks.',
        'B finishes first, so it lands in the first position. The caller asked for A, B, C in order, and gets B, C, A.',
      ],
      quiz: {
        question: 'Which line keeps the results in input order?',
        code: `list.forEach((item, i) => {
  Promise.resolve(item).then((value) => {
    // which line goes here?
  });
});`,
        options: ['results.push(value);', 'results[i] = value;', 'results.unshift(value);'],
        answer: 1,
        explain: 'The index i is the input position, so writing to results[i] puts each value in its own slot however late it arrives. Push and unshift follow finish order.',
      },
      scene: scene({
        structures: [inputs(['muted', 'muted', 'muted']), slots([['b', 'bad'], ['c', 'bad'], ['a', 'bad']])],
        vars: [{ name: 'remaining', value: 0 }],
        caption: 'Finish order is not input order',
        at: 'out/s0',
      }),
    },
    {
      kind: 'concept',
      title: 'A slot and a count',
      body: [
        'Give every input its own slot: when promise number `i` resolves, store its value at `results[i]`. The index travels with the promise, so finish order stops mattering.',
        'To know when you are done, count down from the input length. A counter, not `results.length`, because slots can fill out of order.',
      ],
      leet: { pose: 'hint', says: 'The index rides along with each callback. That is the whole trick.' },
      scene: scene({
        structures: [inputs(['active', 'active', 'active']), slots(EMPTY, { at: 1, tone: 'active' })],
        vars: [{ name: 'remaining', value: 3, tone: 'active' }],
        flows: [{ from: 'in/b', to: 'out/s1', tone: 'active' }],
        caption: 'Input i writes slot i',
        at: 'out/s1',
      }),
    },
    {
      kind: 'concept',
      title: 'B lands first',
      body: [
        'After 100 ms, B resolves. Its index is 1, so its value goes into slot 1, and the counter drops from 3 to 2.',
        'Slot 0 is still empty, and the returned promise stays pending. Nothing may resolve while a slot is missing.',
      ],
      scene: scene({
        structures: [inputs([undefined, 'visited', undefined]), slots([['?'], ['b', 'active'], ['?']], { at: 1, tone: 'active' })],
        vars: [{ name: 'remaining', value: 2 }],
        flows: [{ from: 'in/b', to: 'out/s1', tone: 'active', loop: false }],
        caption: 'B fills slot 1',
        at: 'out/s1',
      }),
    },
    {
      kind: 'concept',
      title: 'C lands second',
      body: [
        'At 200 ms C resolves. Its index is 2, so slot 2 fills, and the counter drops to 1.',
        'The array now reads empty, B, C. Only A is missing, and A is the slowest.',
      ],
      scene: scene({
        structures: [inputs([undefined, 'visited', 'visited']), slots([['?'], ['b', 'visited'], ['c', 'active']], { at: 2, tone: 'active' })],
        vars: [{ name: 'remaining', value: 1 }],
        flows: [{ from: 'in/c', to: 'out/s2', tone: 'active', loop: false }],
        caption: 'C fills slot 2',
        at: 'out/s2',
      }),
    },
    {
      kind: 'concept',
      title: 'A lands last, resolve',
      body: [
        'At 300 ms A resolves into slot 0, and the counter reaches zero. That is the signal: resolve the returned promise with the results array.',
        'The array is A, B, C, the order we were given, even though B finished first.',
      ],
      scene: scene({
        structures: [inputs(['visited', 'visited', 'visited']), slots([['a', 'good'], ['b', 'good'], ['c', 'good']])],
        vars: [{ name: 'remaining', value: 0, tone: 'good' }],
        flows: [{ from: 'in/a', to: 'out/s0', tone: 'good', loop: false }],
        caption: 'Counter at zero, so resolve',
        at: 'out/s0',
      }),
    },
    {
      kind: 'concept',
      title: 'One rejection ends it',
      body: [
        'If B rejects at 100 ms, there is no point waiting for A and C. Call `reject` with B\'s reason at once.',
        'A and C still run, but their results are ignored: a promise settles only once, so the later calls change nothing.',
      ],
      quiz: {
        question: 'A resolves at 300 ms, B rejects at 100 ms. When does the result settle?',
        options: ['At 100 ms, rejected', 'At 300 ms, rejected', 'At 300 ms, resolved'],
        answer: 0,
        explain: 'The first rejection settles the result immediately. The later fulfilment of A is ignored, because a promise cannot settle twice.',
      },
      scene: scene({
        structures: [inputs(['muted', 'bad', 'muted']), slots(EMPTY)],
        vars: [{ name: 'remaining', value: 3 }],
        caption: 'First rejection settles everything',
        at: 'in/b',
      }),
    },
    {
      kind: 'challenge',
      title: 'Write promiseAll',
      body: [
        'Build `promiseAll` in the workspace: results in input order, an early rejection, then the edge cases an interviewer adds, an empty list and plain values mixed in with the promises.',
      ],
    },
    {
      kind: 'recap',
      title: 'Recap',
      body: ['Promise.all is a results array plus a countdown. Everything else follows from those two.'],
      takeaways: [
        'Write each result to `results[i]`, never push, so order follows the input.',
        'Count down a counter and resolve at zero, not when the array looks full.',
        'Reject on the first failure and let later results be ignored.',
        'Wrap each item in `Promise.resolve`, so plain values work.',
        'An empty list has nothing to count down, so resolve it at once.',
      ],
      complexity: { time: 'O(n)', space: 'O(n)' },
      scene: scene({
        structures: [inputs(['visited', 'visited', 'visited']), slots([['a', 'good'], ['b', 'good'], ['c', 'good']])],
        vars: [{ name: 'remaining', value: 0, tone: 'good' }],
        caption: 'Input order, whatever the finish order',
        at: 'out/s1',
      }),
    },
  ],

  workspace: {
    kind: 'code',
    exports: ['promiseAll'],
    starter: `// Resolve with every result in input order, or reject as soon as one input rejects.
function promiseAll<T>(promises: Promise<T>[]): Promise<T[]> {
  // Replace this line with your version.
  return Promise.resolve([]);
}
`,
    solution: `// Resolve with every result in input order, or reject as soon as one input rejects.
function promiseAll<T>(items: Iterable<T | PromiseLike<T>>): Promise<T[]> {
  const list = Array.from(items);
  return new Promise((resolve, reject) => {
    const results: T[] = new Array(list.length);
    let remaining = list.length;
    if (remaining === 0) {
      resolve(results);
      return;
    }
    list.forEach((item, i) => {
      // Promise.resolve turns plain values and thenables into promises we can wait on.
      Promise.resolve(item).then((value) => {
        results[i] = value;
        remaining -= 1;
        if (remaining === 0) resolve(results);
      }, reject);
    });
  });
}
`,
    parts: [
      {
        title: 'Results in input order',
        brief: [
          'Every input is a promise and none rejects. Resolve with an array of the fulfilled values, in input order, once the last promise has fulfilled. The returned promise must stay pending until then.',
        ],
        tests: [
          {
            name: 'keeps input order when promises finish out of order',
            code: `const a = new Promise((resolve) => setTimeout(() => resolve('a'), 300));
const b = new Promise((resolve) => setTimeout(() => resolve('b'), 100));
const c = new Promise((resolve) => setTimeout(() => resolve('c'), 200));
const done = promiseAll([a, b, c]);
await clock.tick(300);
expect(await done).toEqual(['a', 'b', 'c']);`,
          },
          {
            name: 'waits for the slowest promise',
            code: `const done = spy();
promiseAll([
  new Promise((resolve) => setTimeout(() => resolve(1), 100)),
  new Promise((resolve) => setTimeout(() => resolve(2), 500)),
]).then(done);
await clock.tick(499);
expect(done.callCount).toBe(0);
await clock.tick(1);
expect(done.callCount).toBe(1);`,
          },
          {
            name: 'resolves a single promise',
            code: `await expect(promiseAll([Promise.resolve('only')])).resolves.toEqual(['only']);`,
          },
          {
            name: 'returns a promise that is pending at first',
            code: `const work = deferred();
const done = spy();
const result = promiseAll([work.promise]);
result.then(done);
await flush();
expect(result).toBeInstanceOf(Promise);
expect(done.callCount).toBe(0);
work.resolve('late');
await expect(result).resolves.toEqual(['late']);`,
          },
          {
            name: 'keeps repeated values in their own slots',
            code: `await expect(promiseAll([Promise.resolve(7), Promise.resolve(7), Promise.resolve(8)])).resolves.toEqual([7, 7, 8]);`,
          },
        ],
      },
      {
        title: 'Reject on the first failure',
        brief: [
          'The interviewer asks: what if one fails? As soon as any input rejects, the returned promise must reject with that reason. Do not wait for the others, and do not let a later result change the outcome.',
        ],
        tests: [
          {
            name: 'rejects with the reason of a rejected input',
            code: `await expect(promiseAll([Promise.resolve(1), Promise.reject(new Error('no'))])).rejects.toThrow('no');`,
          },
          {
            name: 'rejects without waiting for slower promises',
            code: `const failed = spy();
const slow = new Promise((resolve) => setTimeout(() => resolve('slow'), 1000));
const quick = new Promise((_, reject) => setTimeout(() => reject(new Error('quick')), 100));
promiseAll([slow, quick]).catch(failed);
await clock.tick(100);
expect(failed.callCount).toBe(1);
expect(failed.calls[0][0].message).toBe('quick');`,
          },
          {
            name: 'keeps the first rejection when more follow',
            code: `const failed = spy();
const first = new Promise((_, reject) => setTimeout(() => reject(new Error('first')), 100));
const second = new Promise((_, reject) => setTimeout(() => reject(new Error('second')), 200));
promiseAll([second, first]).catch(failed);
await clock.tick(200);
expect(failed.callCount).toBe(1);
expect(failed.calls[0][0].message).toBe('first');`,
          },
          {
            name: 'a late fulfilment does not undo the rejection',
            code: `const outcome = [];
const slow = new Promise((resolve) => setTimeout(() => resolve('late'), 300));
const quick = new Promise((_, reject) => setTimeout(() => reject(new Error('bad')), 100));
promiseAll([slow, quick]).then(() => outcome.push('resolved'), () => outcome.push('rejected'));
await clock.tick(300);
expect(outcome).toEqual(['rejected']);`,
          },
        ],
      },
      {
        title: 'Plain values and empty lists',
        brief: [
          'Real callers mix plain values in with promises, like `promiseAll([loadUser(), 42])`. Treat a plain value, or any object with a `then` method, as an input that settles right away. An empty list must resolve with `[]` instead of staying pending.',
        ],
        tests: [
          {
            name: 'resolves an empty list with an empty array',
            code: `const done = spy();
promiseAll([]).then(done);
await flush();
// A counter that waits for "the last one" never fires when there are none.
expect(done.callCount).toBe(1);
expect(done.calls[0][0]).toEqual([]);`,
          },
          {
            name: 'passes plain values through',
            code: `await expect(promiseAll([1, 'two', Promise.resolve(3)])).resolves.toEqual([1, 'two', 3]);`,
          },
          {
            name: 'keeps plain values in place among slow promises',
            code: `const slow = new Promise((resolve) => setTimeout(() => resolve('slow'), 200));
const done = promiseAll([slow, 'now']);
await clock.tick(200);
expect(await done).toEqual(['slow', 'now']);`,
          },
          {
            name: 'waits on objects with a then method',
            code: `const thenable = { then(resolve) { setTimeout(() => resolve('ready'), 50); } };
const done = spy();
promiseAll([thenable, 'x']).then(done);
await clock.tick(50);
expect(done.calls[0]).toEqual([['ready', 'x']]);`,
          },
          {
            name: 'still rejects when mixed with plain values',
            code: `await expect(promiseAll(['plain', Promise.reject(new Error('mixed'))])).rejects.toThrow('mixed');`,
          },
        ],
      },
    ],
    hints: [
      'Make a results array the same length as the input and a counter of how many are still pending. Write each value into its own index, so finish order cannot shuffle them.',
      'Pass `reject` straight to `.then` as its second argument. Rejecting twice is harmless, so the first rejection wins without extra code.',
      'Wrap each item in `Promise.resolve(item)` so plain values and thenables work. An empty list never counts down to zero, so resolve it before the loop.',
    ],
  },
};

export default lesson;
