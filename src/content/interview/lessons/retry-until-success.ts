// Interview lesson, code workspace (SPEC 10). Retry a flaky async call: a counted loop, a pause
// between tries, doubling backoff and an early stop. The scenes draw the attempts as an array of
// slots and the waits as bars. No em or en dashes anywhere in this file.
import type { ArrayStructure, Tone, Var } from '../../schema';
import type { InterviewLesson } from '../../interview-schema';

/** The attempt slots, one cell per allowed try. A pointer marks the try running now. */
const tries = (
  tones: Tone[],
  subs: string[] = [],
  at?: number,
  pointer: Tone = 'active',
): ArrayStructure => ({
  kind: 'array',
  id: 'tries',
  label: 'attempts',
  indices: false,
  cells: tones.map((tone, i) => ({ id: `t${i + 1}`, value: String(i + 1), tone, sub: subs[i] || undefined })),
  pointers: at === undefined ? undefined : [{ id: 'try', at, tone: pointer }],
});

/** Bars for how long to wait before the next try. Values are in units of 100 ms. */
const waits = (units: number[], tones: Tone[] = []): ArrayStructure => ({
  kind: 'array',
  id: 'waits',
  label: 'waits',
  variant: 'bars',
  indices: false,
  cells: units.map((value, i) => ({ id: `w${i + 1}`, value, sub: `${value * 100}ms`, tone: tones[i] ?? 'idle' })),
});

const ok = (value: string | number, tone?: Tone): Var => ({ name: 'result', value, tone });

const lesson: InterviewLesson = {
  kind: 'lesson',
  slug: 'retry-until-success',
  title: 'Retry until it works',
  module: 'async-javascript',
  topic: 'Retry and backoff',
  difficulty: 'medium',
  minutes: 20,
  youllLearn: [
    'Retry with a plain loop and an await inside try and catch',
    'Why attempts counts calls, and which error to give up with',
    'How to pause between tries without a stray last wait',
    'Exponential backoff and stopping early on hopeless errors',
  ],

  problem: {
    statement: [
      'A payments service answers most calls, but now and then it fails with a network error that goes away a moment later. The team wants a helper that tries again.',
      'Write `retry(fn, attempts)`. `fn` takes no arguments and returns a promise. Call it. If it resolves, resolve with the same value. If it rejects, call it again, up to `attempts` calls in total. When the last allowed call rejects, reject with that last error.',
    ],
    examples: [
      {
        input: 'retry(flaky, 3), where flaky rejects twice and then resolves "ok"',
        output: 'resolves "ok" after 3 calls',
      },
      {
        input: 'retry(down, 3), where every call rejects',
        output: 'rejects with the error from call 3, after exactly 3 calls',
      },
    ],
    constraints: ['attempts is a whole number, 1 or more', 'attempts counts every call, the first one included', 'Do not call fn again after it has resolved'],
  },

  steps: [
    {
      kind: 'concept',
      title: 'A call that sometimes fails',
      body: [
        'Networks hiccup. A request that fails now often works a second later, so one failure should not end the whole job.',
        'We get three tries. The same flaky call runs at most three times, and the caller gets either the first good answer or a final error.',
      ],
      leet: { pose: 'idle', says: 'Three slots, three tries. Watch which ones get used.' },
      scene: {
        structures: [tries(['idle', 'idle', 'idle'], ['?', '?', '?'])],
        vars: [{ name: 'attempts', value: 3 }, { name: 'calls', value: 0 }],
        caption: 'Up to three calls, no more',
      },
    },
    {
      kind: 'concept',
      title: 'Try forever, hammer the service',
      body: [
        'The first idea is a loop that never gives up: call, and on failure call again at once.',
        'If the service is really down, this floods it with calls and the caller never hears back. A retry helper needs a limit, and it needs to know which call was the last.',
      ],
      scene: {
        structures: [tries(['bad', 'bad', 'bad', 'bad', 'bad', 'bad'], [], 5, 'bad')],
        vars: [{ name: 'attempts', value: 3 }, { name: 'calls', value: 6, tone: 'bad' }],
        caption: 'No limit, no pause, no end',
        leet: { pose: 'oops' },
      },
    },
    {
      kind: 'concept',
      title: 'A counted loop with await',
      body: [
        'Loop from attempt 1 up to `attempts`. In each round, `await fn()` inside a try block and return its value if it works.',
        'In the catch block, keep the error. When the loop runs out, throw the last one. Counting calls, not retries, is what keeps you from making a call too many.',
      ],
      leet: { pose: 'hint', says: 'Attempts means calls. The first call counts as attempt one.' },
      quiz: {
        question: 'With `retry(fn, 3)` and an `fn` that always rejects, how many times is `fn` called?',
        code: 'await retry(fn, 3).catch(() => {});',
        options: ['2 times', '3 times', '4 times'],
        answer: 1,
        explain: 'Attempts counts every call, the first included. Three failures use all three slots, and the third error is what the caller gets.',
      },
      scene: {
        structures: [tries(['active', 'idle', 'idle'], [], 0)],
        vars: [{ name: 'attempts', value: 3 }, { name: 'calls', value: 0 }, { name: 'lastError', value: 'none' }],
        caption: 'One loop, one slot per call',
      },
    },
    {
      kind: 'concept',
      title: 'Two failures, remembered',
      body: [
        'The flaky call rejects on try 1, and again on try 2. Each time the catch block stores the error in `lastError` and the loop goes round.',
        'We have not given up. Two slots are used and one is left.',
      ],
      scene: {
        structures: [tries(['visited', 'bad', 'idle'], ['fail', 'fail', ''], 1, 'bad')],
        vars: [{ name: 'attempts', value: 3 }, { name: 'calls', value: 2 }, { name: 'lastError', value: 'E2', tone: 'bad' }],
        caption: 'Try 2 fails, one slot left',
      },
    },
    {
      kind: 'concept',
      title: 'The third try works',
      body: [
        'Try 3 resolves. `await fn()` hands back the value, and `return` ends the loop on the spot, so no fourth call is ever made.',
        'Had try 3 failed too, the loop would end and we would throw `lastError`.',
      ],
      scene: {
        structures: [tries(['visited', 'visited', 'good'], ['fail', 'fail', 'ok'], 2, 'good')],
        vars: [{ name: 'calls', value: 3 }, ok('ok', 'good')],
        caption: 'Success ends the loop',
      },
    },
    {
      kind: 'concept',
      title: 'Wait between attempts',
      body: [
        'Calling again instantly rarely helps. A `delayMs` option makes the loop sleep first: wrap `setTimeout` in a promise and `await` it.',
        'Sleep only between tries. After the last failure there is nothing left to wait for, so reject straight away.',
      ],
      leet: { pose: 'hint', says: 'Only wait when another try is coming.' },
      scene: {
        structures: [tries(['visited', 'idle', 'idle'], ['fail', 'wait', ''], 1, 'compare'), waits([1, 1], ['compare', 'idle'])],
        vars: [{ name: 'delayMs', value: 100 }, { name: 'calls', value: 1 }],
        caption: 'Same pause before every retry',
      },
    },
    {
      kind: 'concept',
      title: 'Backoff doubles the wait',
      body: [
        'If a service is struggling, a fixed pause keeps leaning on it. Exponential backoff doubles the pause after each failure: 100 ms, then 200, then 400.',
        'Keep a `wait` variable, sleep for it, then double it. Struggling services get longer to recover.',
      ],
      quiz: {
        question: 'With `delayMs: 100`, doubling, and 4 attempts that all fail, when does the 4th call start?',
        options: ['at 400 ms', 'at 700 ms', 'at 1000 ms'],
        answer: 1,
        explain: 'The waits are 100, 200 and 400 ms, one before each retry. They add up to 700 ms, because the first call starts at 0 with no wait.',
      },
      scene: {
        structures: [tries(['visited', 'visited', 'idle', 'idle'], ['fail', 'fail', 'wait', ''], 2, 'compare'), waits([1, 2, 4], ['visited', 'compare', 'idle'])],
        vars: [{ name: 'wait', value: 200, tone: 'compare' }, { name: 'calls', value: 2 }],
        caption: 'Each wait is twice the last',
      },
    },
    {
      kind: 'concept',
      title: 'Some errors are not worth retrying',
      body: [
        'A "card declined" error will fail the same way every time. A `shouldRetry(err)` option lets the caller say so.',
        'In the catch block, if it returns false, throw that error right away. No more waiting, no more calls.',
      ],
      leet: { pose: 'hint', says: 'Check shouldRetry before you sleep, not after.' },
      scene: {
        structures: [tries(['bad', 'muted', 'muted'], ['fatal', 'skip', 'skip'], 0, 'bad')],
        vars: [{ name: 'shouldRetry', value: 'false', tone: 'bad' }, { name: 'calls', value: 1 }],
        caption: 'Stop at once, skip the rest',
      },
    },
    {
      kind: 'challenge',
      title: 'Write retry',
      body: [
        'Build `retry` in the workspace, one requirement at a time: the counted loop first, then `delayMs`, then backoff and `shouldRetry`. Each part also re-runs the earlier ones.',
      ],
    },
    {
      kind: 'recap',
      title: 'Recap',
      body: ['Retry is a loop with a budget. Count calls, remember the last error, and only wait when another try is coming.'],
      takeaways: [
        '`attempts` counts calls, so the first call is attempt one.',
        'Return on success, and throw the last error when the loop runs out.',
        'Sleep between tries only, never after the final failure.',
        'Backoff doubles the wait. `shouldRetry` ends the loop early.',
      ],
      complexity: { time: 'O(attempts) calls', space: 'O(1)' },
      scene: {
        structures: [tries(['visited', 'visited', 'good'], ['fail', 'fail', 'ok'], 2, 'good')],
        vars: [{ name: 'calls', value: 3 }, ok('ok', 'good')],
        caption: 'Counted, patient, and honest',
      },
    },
  ],

  workspace: {
    kind: 'code',
    exports: ['retry'],
    starter: `// Call fn until it resolves, up to attempts calls in total.
// Reject with the last error when every call fails.
function retry<T>(fn: () => Promise<T>, attempts: number): Promise<T> {
  // This calls fn once and never retries. Replace it with a loop.
  return fn();
}
`,
    solution: `interface RetryOptions {
  delayMs?: number;                  // wait this long between attempts
  backoff?: boolean;                 // double the wait after every failure
  shouldRetry?: (err: unknown) => boolean; // return false to stop at once
}

// Call fn until it resolves, up to attempts calls in total.
async function retry<T>(fn: () => Promise<T>, attempts: number, options: RetryOptions = {}): Promise<T> {
  const { delayMs = 0, backoff = false, shouldRetry = () => true } = options;
  let wait = delayMs;
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      // The last allowed call, or an error not worth another try: give up with this error.
      if (attempt >= attempts || !shouldRetry(err)) throw err;
      if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
      if (backoff) wait *= 2;
    }
  }
}
`,
    parts: [
      {
        title: 'Call until it resolves',
        brief: [
          '`retry(fn, attempts)` calls `fn()` until it resolves and resolves with that value. If every one of the `attempts` calls rejects, reject with the error from the last call. Never call `fn` more than `attempts` times, and never again after a success. No waiting yet.',
        ],
        tests: [
          {
            name: 'resolves with the value and calls once when the first try works',
            code: `const fn = spy(() => Promise.resolve('ok'));
const onOk = spy();
retry(fn, 3).then(onOk);
await flush();
expect(onOk.calls[0]).toEqual(['ok']);
expect(fn.callCount).toBe(1);`,
          },
          {
            name: 'retries until a call resolves',
            code: `let n = 0;
const fn = spy(() => {
  n += 1;
  return n < 3 ? Promise.reject(new Error('flaky')) : Promise.resolve('ok');
});
const onOk = spy();
retry(fn, 5).then(onOk, () => {});
await flush();
expect(onOk.calls[0]).toEqual(['ok']);
expect(fn.callCount).toBe(3);`,
          },
          {
            name: 'rejects with the last error after all attempts fail',
            code: `let n = 0;
const fn = spy(() => {
  n += 1;
  return n > 20 ? new Promise(() => {}) : Promise.reject(new Error('down ' + n));
});
const onFail = spy();
retry(fn, 3).catch(onFail);
await flush();
expect(onFail.callCount).toBe(1);
expect(onFail.calls[0][0].message).toBe('down 3');`,
          },
          {
            name: 'makes exactly attempts calls, not attempts plus one',
            code: `let n = 0;
const fn = spy(() => {
  n += 1;
  return n > 20 ? new Promise(() => {}) : Promise.reject(new Error('down'));
});
retry(fn, 3).catch(() => {});
await flush();
expect(fn.callCount).toBe(3);`,
          },
          {
            name: 'with one attempt it calls once and rejects',
            code: `const fn = spy(() => Promise.reject(new Error('only try')));
const onFail = spy();
retry(fn, 1).catch(onFail);
await flush();
expect(fn.callCount).toBe(1);
expect(onFail.calls[0][0].message).toBe('only try');`,
          },
        ],
      },
      {
        title: 'Wait between attempts',
        brief: [
          'Add a third argument, an options object. `{ delayMs }` makes `retry` wait `delayMs` milliseconds before every retry. The first call is immediate, and there is no wait after the final failure: reject straight away.',
        ],
        tests: [
          {
            name: 'calls fn at once, then waits delayMs before the retry',
            code: `let n = 0;
const fn = spy(() => {
  n += 1;
  return n < 2 ? Promise.reject(new Error('flaky')) : Promise.resolve('ok');
});
const onOk = spy();
retry(fn, 3, { delayMs: 100 }).then(onOk, () => {});
await flush();
expect(fn.callCount).toBe(1);
await clock.tick(99);
expect(fn.callCount).toBe(1);
await clock.tick(1);
expect(fn.callCount).toBe(2);
expect(onOk.calls[0]).toEqual(['ok']);`,
          },
          {
            name: 'waits before every retry, not just the first',
            code: `let n = 0;
const fn = spy(() => {
  n += 1;
  return n > 20 ? new Promise(() => {}) : Promise.reject(new Error('down'));
});
retry(fn, 3, { delayMs: 100 }).catch(() => {});
await clock.tick(100);
expect(fn.callCount).toBe(2);
await clock.tick(99);
expect(fn.callCount).toBe(2);
await clock.tick(1);
expect(fn.callCount).toBe(3);`,
          },
          {
            name: 'does not wait after the last failure',
            code: `const fn = spy(() => Promise.reject(new Error('down')));
const onFail = spy();
retry(fn, 2, { delayMs: 100 }).catch(onFail);
await clock.tick(100);
// A stray final sleep would leave this rejection waiting another 100 ms.
expect(onFail.callCount).toBe(1);
expect(clock.pending()).toBe(0);`,
          },
          {
            name: 'a first-try success starts no timers',
            code: `const fn = spy(() => Promise.resolve('fine'));
retry(fn, 3, { delayMs: 100 });
await flush();
expect(fn.callCount).toBe(1);
expect(clock.pending()).toBe(0);`,
          },
        ],
      },
      {
        title: 'Backoff and early stop',
        brief: [
          'Two more options. `backoff: true` doubles the wait after each failure, so with `delayMs: 100` the waits are 100, 200, 400 ms. `shouldRetry(err)` is called with each error: if it returns false, reject with that error at once, with no wait and no further calls.',
        ],
        tests: [
          {
            name: 'doubles the wait after each failure with backoff',
            code: `let n = 0;
const fn = spy(() => {
  n += 1;
  return n > 20 ? new Promise(() => {}) : Promise.reject(new Error('down'));
});
retry(fn, 4, { delayMs: 100, backoff: true }).catch(() => {});
await flush();
expect(fn.callCount).toBe(1);
await clock.tick(100);
expect(fn.callCount).toBe(2);
await clock.tick(199);
expect(fn.callCount).toBe(2);
await clock.tick(1);
expect(fn.callCount).toBe(3);
await clock.tick(399);
expect(fn.callCount).toBe(3);
await clock.tick(1);
expect(fn.callCount).toBe(4);`,
          },
          {
            name: 'keeps a fixed wait when backoff is off',
            code: `let n = 0;
const fn = spy(() => {
  n += 1;
  return n > 20 ? new Promise(() => {}) : Promise.reject(new Error('down'));
});
retry(fn, 3, { delayMs: 100 }).catch(() => {});
await clock.tick(200);
expect(fn.callCount).toBe(3);`,
          },
          {
            name: 'stops at once when shouldRetry returns false',
            code: `const fn = spy(() => Promise.reject(new Error('card declined')));
const shouldRetry = spy(() => false);
const onFail = spy();
retry(fn, 5, { delayMs: 100, shouldRetry }).catch(onFail);
await flush();
// No clock.tick here: a sleep before giving up would leave this still pending.
expect(onFail.callCount).toBe(1);
expect(onFail.calls[0][0].message).toBe('card declined');
expect(fn.callCount).toBe(1);
expect(clock.pending()).toBe(0);`,
          },
          {
            name: 'passes each error to shouldRetry',
            code: `let n = 0;
const fn = spy(() => {
  n += 1;
  return n > 20 ? new Promise(() => {}) : Promise.reject(new Error('error ' + n));
});
const shouldRetry = spy((err) => err.message !== 'error 3');
const onFail = spy();
retry(fn, 10, { shouldRetry }).catch(onFail);
await flush();
expect(shouldRetry.calls.map((args) => args[0].message)).toEqual(['error 1', 'error 2', 'error 3']);
expect(fn.callCount).toBe(3);
expect(onFail.calls[0][0].message).toBe('error 3');`,
          },
          {
            name: 'retries while shouldRetry keeps saying yes',
            code: `let n = 0;
const fn = spy(() => {
  n += 1;
  return n < 3 ? Promise.reject(new Error('flaky')) : Promise.resolve('ok');
});
const onOk = spy();
retry(fn, 5, { shouldRetry: () => true }).then(onOk, () => {});
await flush();
expect(onOk.calls[0]).toEqual(['ok']);
expect(fn.callCount).toBe(3);`,
          },
        ],
      },
    ],
    hints: [
      'Use a for loop from 1 to `attempts`. Inside it, `return await fn()` in a try block. Await it there: `return fn()` alone would let the rejection skip your catch.',
      'In the catch block, if this was the last attempt, throw the error. Otherwise go round again. For part 2, sleep for `wait` ms, by awaiting a promise that `setTimeout` resolves, only on the path where another call is coming.',
      'For part 3, keep a `wait` variable and double it after each sleep. Check `shouldRetry(err)` in the catch block before you sleep, and throw if it says false.',
    ],
  },
};

export default lesson;
