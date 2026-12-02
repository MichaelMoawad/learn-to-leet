// Interview lesson, code workspace (SPEC 10). Teaches the event loop: call stack, microtasks, tasks.
// Scenes: one call stack and two queues, stepped through a four line script (A D C B).
// Copy rules: our own words, no company names, no em or en dashes anywhere in the file.
import type { Scene, StackStructure, QueueStructure, CellInput, Tone } from '../../schema';
import type { InterviewLesson } from '../../interview-schema';

interface Parts {
  stack?: CellInput[];
  micro?: CellInput[];
  tasks?: CellInput[];
  log?: string;
  logTone?: Tone;
  caption: string;
  at?: string;
}

/** The three places work lives, drawn the same way in every step so the pieces tween. */
const loop = (p: Parts): Scene => {
  const stack: StackStructure = { kind: 'stack', id: 'stack', label: 'call stack', items: p.stack ?? [] };
  const micro: QueueStructure = { kind: 'queue', id: 'micro', label: 'microtasks', items: p.micro ?? [] };
  const tasks: QueueStructure = { kind: 'queue', id: 'tasks', label: 'tasks', items: p.tasks ?? [] };
  return {
    structures: [stack, { ...micro, beside: true }, tasks],
    vars: p.log === undefined ? undefined : [{ name: 'log', value: p.log, tone: p.logTone }],
    caption: p.caption,
    leet: p.at ? { at: p.at } : undefined,
  };
};

const MAIN = (tone: Tone = 'active'): CellInput => ({ id: 'main', value: 'main', tone });
const THEN = (tone: Tone = 'idle'): CellInput => ({ id: 'then', value: 'then', tone });
const TIMER = (tone: Tone = 'idle'): CellInput => ({ id: 'timer', value: 'time', tone });

const lesson: InterviewLesson = {
  kind: 'lesson',
  slug: 'event-loop',
  title: 'The event loop',
  module: 'async-javascript',
  topic: 'Event loop order',
  difficulty: 'medium',
  minutes: 18,
  youllLearn: [
    'Where the call stack, microtask queue and task queue fit together',
    'Why a then callback beats setTimeout with a zero delay',
    'What await really does to the rest of a function',
    'How to build sleep and a withTimeout that cleans up after itself',
  ],

  problem: {
    statement: [
      'An interviewer shows a short script: it logs A, schedules a timer with `setTimeout(fn, 0)` that logs B, attaches a `then` to a resolved promise that logs C, then logs D. They ask: in what order do the letters print, and why?',
      'Once you can explain it, they ask you to use that knowledge. Write `sleep(ms)`, a promise that resolves after a delay, and `withTimeout(promise, ms)`, which gives up on a slow promise without leaving a timer behind.',
    ],
    examples: [
      { input: 'sleep(100)', output: 'a promise that resolves after 100 ms' },
      { input: 'withTimeout(slowPromise, 50)', output: 'rejects with Error("Timed out") after 50 ms' },
    ],
    constraints: ['Timers run on a fake clock in the tests', 'Do not use any library', 'ms is a non-negative number'],
  },

  steps: [
    {
      kind: 'concept',
      title: 'Four lines, four letters',
      body: [
        'A script logs A, then calls `setTimeout` with a 0 ms delay to log B, then attaches a `then` that logs C, then logs D. A zero delay sounds like *right now*. In what order do the letters print?',
        'To answer, you need to see the three places the engine keeps work: the call stack and two queues.',
      ],
      scene: loop({ stack: [MAIN('idle')], caption: 'Three places work can wait', at: 'stack/main' }),
    },
    {
      kind: 'concept',
      title: 'The zero delay mistake',
      body: [
        'Many people read `setTimeout(fn, 0)` as run it now, and guess A B C D, or A B D C.',
        'A timer callback never runs inside the code that is running. The timer only hands the callback to a queue, and it waits there until the stack is empty.',
      ],
      quiz: {
        question: 'In what order are the letters logged?',
        code: `console.log('A');
setTimeout(() => console.log('B'), 0);
Promise.resolve().then(() => console.log('C'));
console.log('D');`,
        options: ['A B C D', 'A D B C', 'A D C B', 'A C D B'],
        answer: 2,
        explain: 'A and D are plain code, so they come first. The then callback is a microtask and runs before the timer callback, which is a task. So C prints before B.',
      },
      scene: {
        ...loop({ stack: [MAIN()], micro: [THEN()], tasks: [TIMER('bad')], caption: 'Zero delay is not zero wait', at: 'tasks/timer' }),
        vars: [{ name: 'guess', value: 'A B D C', tone: 'bad' }],
      },
    },
    {
      kind: 'concept',
      title: 'Stack, microtasks, tasks',
      body: [
        'The engine runs one thing at a time on the **call stack**. When it empties, the engine drains the **microtask queue**, where `then` callbacks and the code after an `await` wait.',
        'Only when that queue is empty does it take **one** callback from the **task queue**, such as a timer, and run it. Microtasks always cut in front of the next task.',
      ],
      leet: { pose: 'hint', says: 'Stack first, then every microtask, then just one task. Say it like a mantra.' },
      scene: loop({ micro: [THEN('compare'), { id: 'then2', value: 'then', tone: 'compare' }], tasks: [TIMER()], caption: 'Microtasks drain before the next task', at: 'micro/then' }),
    },
    {
      kind: 'concept',
      title: 'Run the script',
      body: [
        'The script is one big call on the stack. `console.log` prints A. `setTimeout` hands its callback to the timer, and the task queue gets it. `then` puts its callback in the microtask queue. Then D prints.',
        'Nothing in either queue has run yet.',
      ],
      scene: loop({ stack: [MAIN()], micro: [THEN()], tasks: [TIMER()], log: 'A D', caption: 'Plain code runs to the end first', at: 'stack/main' }),
    },
    {
      kind: 'concept',
      title: 'Microtasks go first',
      body: [
        'The script ends and the stack is empty. Before anything else, the engine checks the microtask queue. It moves the `then` callback onto the stack and C prints.',
        'The timer callback was queued first, but it still waits. Order of arrival matters inside one queue, never across the two.',
      ],
      scene: loop({ stack: [THEN('active')], tasks: [TIMER()], log: 'A D C', caption: 'The then callback runs now', at: 'stack/then' }),
    },
    {
      kind: 'concept',
      title: 'Then one task',
      body: [
        'Now the stack and the microtask queue are both empty. The engine takes the timer callback from the task queue, runs it, and B prints last.',
        'The answer is A D C B. After each task the engine drains microtasks again, and only then picks the next task.',
      ],
      scene: loop({ stack: [TIMER('active')], log: 'A D C B', caption: 'One task, then back to microtasks', at: 'stack/timer' }),
    },
    {
      kind: 'concept',
      title: 'await splits a function',
      body: [
        'An `await` is a `then` in disguise. Code before the first `await` runs at once. Everything after it becomes a microtask, so it waits behind the plain code that follows the call.',
        'That is why an async function can print half its logs before the caller prints its own.',
      ],
      quiz: {
        question: 'In what order are the numbers logged?',
        code: `async function f() {
  console.log('1');
  await null;
  console.log('3');
}
f();
console.log('2');`,
        options: ['1 2 3', '1 3 2', '2 1 3'],
        answer: 0,
        explain: 'f runs synchronously up to the await and logs 1. The rest of f is queued as a microtask, so the caller logs 2 first. Then the microtask logs 3.',
      },
      scene: loop({ stack: [MAIN()], micro: [{ id: 'rest', value: 'rest', tone: 'idle' }], log: '1 2', caption: 'The rest of f waits as a microtask', at: 'micro/rest' }),
    },
    {
      kind: 'challenge',
      title: 'Build sleep and withTimeout',
      body: [
        'Timers are tasks, so a timer is how you wait. Write `sleep(ms)`, then `withTimeout(promise, ms)`: it rejects with `Error("Timed out")` when the promise is slower, and clears its timer when the promise wins.',
      ],
    },
    {
      kind: 'recap',
      title: 'Recap',
      body: ['The event loop is a fixed routine. Learn the routine and the output of any snippet follows from it.'],
      takeaways: [
        'Run the **call stack** to empty first.',
        'Then drain **every microtask**: `then` callbacks and code after `await`.',
        'Then take **one task**, such as a timer, and repeat.',
        'A zero delay timer still waits for the stack and all microtasks.',
        'A timer you no longer need must be cleared.',
      ],
      complexity: { time: 'O(1) per call', space: 'O(1) per call' },
      scene: loop({ log: 'A D C B', logTone: 'good', caption: 'A D C B, every time' }),
    },
  ],

  workspace: {
    kind: 'code',
    exports: ['sleep', 'withTimeout'],
    starter: `// Resolve after ms milliseconds.
function sleep(ms: number): Promise<void> {
  // Replace this line with a version that really waits.
  return Promise.resolve();
}

// Settle like the promise, or reject with Error('Timed out') if it takes longer than ms.
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return promise;
}
`,
    solution: `// Resolve after ms milliseconds.
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Settle like the promise, or reject with Error('Timed out') if it takes longer than ms.
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Timed out')), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}
`,
    parts: [
      {
        title: 'Write sleep',
        brief: [
          '`sleep(ms)` returns a promise that resolves with `undefined` once `ms` milliseconds have passed. It must not resolve early, and it must wait with a real timer rather than finishing at once.',
        ],
        tests: [
          {
            name: 'stays pending until ms have passed',
            code: `const done = spy();
sleep(100).then(done);
await clock.tick(99);
expect(done.callCount).toBe(0);
await clock.tick(1);
expect(done.callCount).toBe(1);`,
          },
          {
            name: 'resolves with undefined',
            code: `const wait = sleep(10);
await clock.tick(10);
await expect(wait).resolves.toBeUndefined();`,
          },
          {
            name: 'uses one timer',
            code: `sleep(50);
expect(clock.pending()).toBe(1);`,
          },
          {
            name: 'shorter sleeps finish first',
            code: `const order = [];
sleep(200).then(() => order.push('slow'));
sleep(100).then(() => order.push('fast'));
await clock.runAll();
expect(order).toEqual(['fast', 'slow']);`,
          },
          {
            name: 'sleep zero still lets plain code run first',
            code: `const order = [];
sleep(0).then(() => order.push('after'));
order.push('plain');
await clock.tick(0);
expect(order).toEqual(['plain', 'after']);`,
          },
        ],
      },
      {
        title: 'Add withTimeout',
        brief: [
          'Now `withTimeout(promise, ms)`. If the promise settles in time, settle the same way. If it takes longer, reject with `new Error("Timed out")`. When the promise wins, clear the timer: a leftover timer keeps the program alive.',
        ],
        tests: [
          {
            name: 'passes through the value of a fast promise',
            code: `const work = deferred();
const result = withTimeout(work.promise, 100);
work.resolve('ok');
await expect(result).resolves.toBe('ok');`,
          },
          {
            name: 'rejects with Timed out when the promise is slower',
            code: `const work = deferred();
const failed = spy();
withTimeout(work.promise, 100).catch(failed);
await clock.tick(100);
expect(failed.callCount).toBe(1);
expect(failed.calls[0][0].message).toBe('Timed out');`,
          },
          {
            name: 'does not time out one tick early',
            code: `const work = deferred();
const failed = spy();
withTimeout(work.promise, 100).catch(failed);
await clock.tick(99);
expect(failed.callCount).toBe(0);`,
          },
          {
            name: 'passes through the original rejection',
            code: `const work = deferred();
const result = withTimeout(work.promise, 100);
work.reject(new Error('boom'));
await expect(result).rejects.toThrow('boom');`,
          },
          {
            name: 'clears the timer when the promise resolves',
            code: `const work = deferred();
const result = withTimeout(work.promise, 100);
work.resolve('ok');
await result;
expect(clock.pending()).toBe(0);`,
          },
          {
            name: 'clears the timer when the promise rejects',
            code: `const work = deferred();
const result = withTimeout(work.promise, 100);
work.reject(new Error('boom'));
await result.catch(() => {});
expect(clock.pending()).toBe(0);`,
          },
          {
            name: 'a late timer cannot change a settled result',
            code: `const work = deferred();
const result = withTimeout(work.promise, 100);
work.resolve('ok');
await clock.runAll();
await expect(result).resolves.toBe('ok');`,
          },
        ],
      },
    ],
    hints: [
      'A promise that resolves after a delay is `new Promise` with `setTimeout(resolve, ms)` inside it. Do not call anything else.',
      'For withTimeout, start the timer first and keep its id. The timer rejects; the promise resolves or rejects the same outer promise.',
      'Call `clearTimeout(timer)` in both the fulfilled and the rejected handler, so no timer is left behind whichever way the promise settles.',
    ],
  },
};

export default lesson;
