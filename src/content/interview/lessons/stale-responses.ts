// Interview lesson, code workspace (SPEC 10). Search as you type: three requests in flight, answers
// arriving out of order, and only the latest allowed to win. The scene is a row of requests plus a
// queue of answers in the order they arrive.
import type { ArrayStructure, QueueStructure, Tone } from '../../schema';
import type { InterviewLesson } from '../../interview-schema';

type Req = 'r1' | 'r2' | 'r3';
const TEXT: Record<Req, string> = { r1: 'c', r2: 'ca', r3: 'cat' };

/** The three requests the user's typing sent, with a tone and a short status under each. */
const requests = (tones: Partial<Record<Req, Tone>> = {}, subs: Partial<Record<Req, string>> = {}): ArrayStructure => ({
  kind: 'array',
  id: 'requests',
  label: 'requests',
  indices: false,
  cells: (['r1', 'r2', 'r3'] as Req[]).map((id) => ({ id, value: TEXT[id], tone: tones[id], sub: subs[id] })),
});

/** Answers in the order they arrive over the network, first to arrive at the front. */
const arrivals = (order: Req[], tones: Partial<Record<Req, Tone>> = {}): QueueStructure => ({
  kind: 'queue',
  id: 'arrivals',
  label: 'answers arriving',
  items: order.map((id) => ({ id: `a-${id}`, value: TEXT[id], tone: tones[id] })),
});

const ARRIVAL: Req[] = ['r3', 'r2', 'r1']; // cat is fast, c is slow

const lesson: InterviewLesson = {
  kind: 'lesson',
  slug: 'stale-responses',
  title: 'Stale responses and AbortController',
  module: 'async-javascript',
  topic: 'Races and cancellation',
  difficulty: 'medium',
  minutes: 20,
  youllLearn: [
    'Why network answers can arrive out of order',
    'How a stale answer overwrites a fresh one',
    'What AbortController and AbortSignal do',
    'Letting only the latest call resolve',
  ],

  problem: {
    statement: [
      'A search box sends a request on every keystroke. Typing "cat" sends requests for "c", "ca" and "cat", and the network does not promise they finish in that order.',
      'Write `latestOnly(fetcher)`. `fetcher(query, { signal })` returns a promise for one request. Your wrapper returns a `search(query)` function. Only the latest call may resolve with its answer. Any earlier call must reject with an error whose `name` is "AbortError", whenever its answer arrives.',
    ],
    examples: [
      {
        input: 'search("c"); search("cat"); then the answer for "cat" arrives, then the answer for "c"',
        output: 'search("cat") resolves with the cat answer, search("c") rejects with AbortError',
      },
    ],
    constraints: ['fetcher may ignore its signal', 'Calls can overlap in any number', 'Use the standard AbortController'],
  },

  steps: [
    {
      kind: 'concept',
      title: 'Three requests in flight',
      body: [
        'You type c, then a, then t. The page sends a request for each prefix, and all three are in flight at the same moment.',
        'Requests do not queue up. A busy server or a slow route can answer one request long after a later one.',
      ],
      leet: { pose: 'idle', says: "I'm Leet. The network does not care about the order you typed in." },
      scene: {
        structures: [requests({ r1: 'active', r2: 'active', r3: 'active' }, { r1: 'sent', r2: 'sent', r3: 'sent' })],
        vars: [{ name: 'screen', value: 'empty' }],
        caption: 'Three questions sent, no answers yet',
        leet: { at: 'requests/r3' },
      },
    },
    {
      kind: 'concept',
      title: 'The last answer wins, wrongly',
      body: [
        'The simple code is `search(q).then(show)`. It shows whichever answer arrives last. Here "cat" answers first and the slow "c" arrives last.',
        'So the screen ends up showing results for "c" while the box says "cat". The answer is stale, and nothing in the code noticed.',
      ],
      quiz: {
        question: 'Answers arrive for cat, then ca, then c. What does the screen show?',
        code: `search('c').then(show);
search('ca').then(show);
search('cat').then(show);`,
        options: ['Results for cat', 'Results for c', 'Results for ca'],
        answer: 1,
        explain: 'Each answer calls `show` when it arrives, so the last one to arrive overwrites the rest. That is the oldest request here, for "c".',
      },
      scene: {
        structures: [requests({ r1: 'bad', r2: 'muted', r3: 'muted' }), arrivals(ARRIVAL, { r1: 'bad' })],
        vars: [{ name: 'screen', value: 'c', tone: 'bad' }],
        caption: 'The slow answer for c lands last',
        leet: { pose: 'oops', at: 'arrivals/a-r1' },
      },
    },
    {
      kind: 'concept',
      title: 'Only the newest call may win',
      body: [
        'The rule is simple: when an answer arrives, ask whether it belongs to the latest call. If a newer call has started since, the answer is stale and must be dropped.',
        'Dropping is not enough on its own. The old call should also *settle*, with an error, so callers waiting on it do not hang forever.',
      ],
      leet: { pose: 'hint', says: 'Stale callers deserve an answer too. Reject them with a clear error.' },
      scene: {
        structures: [requests({ r1: 'muted', r2: 'muted', r3: 'good' }, { r3: 'latest' })],
        vars: [{ name: 'latest', value: 'cat' }],
        caption: 'Newest call is the only winner',
        leet: { at: 'requests/r3' },
      },
    },
    {
      kind: 'concept',
      title: 'AbortController cancels work',
      body: [
        'Dropping answers still wastes the network. `new AbortController()` gives you a `signal` to hand to the request. Calling `controller.abort()` sets `signal.aborted` to true and fires an "abort" event.',
        'A fetch that was given the signal stops and rejects with an AbortError. A fetcher that ignores the signal keeps running, so we must still ignore its answer.',
      ],
      quiz: {
        question: 'What is `signal.aborted` right after `controller.abort()`?',
        code: `const controller = new AbortController();
const { signal } = controller;
controller.abort();`,
        options: ['false until the request notices', 'true at once', 'undefined'],
        answer: 1,
        explain: '`abort()` flips the flag synchronously and dispatches the event right away. Whether the request stops is up to whoever listens to the signal.',
      },
      scene: {
        structures: [requests({ r1: 'active' }, { r1: 'signal 1' })],
        vars: [
          { name: 'controller', value: 'abort()', tone: 'active' },
          { name: 'signal.aborted', value: 'false' },
        ],
        caption: 'One controller per request',
        leet: { at: 'requests/r1' },
      },
    },
    {
      kind: 'concept',
      title: 'Each call aborts the previous',
      body: [
        'Keep the latest controller in a variable. A new call aborts it, creates a fresh controller and sends its request with the new signal.',
        'After "c", "ca" and "cat", signals 1 and 2 are aborted. Only the signal for "cat" is still live.',
      ],
      scene: {
        structures: [requests({ r1: 'muted', r2: 'muted', r3: 'active' }, { r1: 'aborted', r2: 'aborted', r3: 'live' })],
        vars: [
          { name: 'current', value: 'cat' },
          { name: 'aborted', value: 2 },
        ],
        caption: 'Two signals aborted, one live',
        leet: { at: 'requests/r3' },
      },
    },
    {
      kind: 'concept',
      title: 'Late answers are ignored',
      body: [
        'Now the answers arrive: cat first, then ca, then c. The answer for "cat" belongs to the live request, so its call resolves.',
        'For "ca" and "c" the signal is already aborted. Their answers are thrown away and each call has already rejected with AbortError.',
      ],
      scene: {
        structures: [
          requests({ r1: 'muted', r2: 'muted', r3: 'good' }, { r1: 'AbortError', r2: 'AbortError', r3: 'resolved' }),
          arrivals(['r2', 'r1'], { r2: 'muted', r1: 'muted' }),
        ],
        vars: [{ name: 'screen', value: 'cat', tone: 'good' }],
        caption: 'Only cat reaches the screen',
        leet: { at: 'requests/r3' },
      },
    },
    {
      kind: 'challenge',
      title: 'Write latestOnly',
      body: [
        'Wrap a `fetcher(query, { signal })` so only the latest call resolves and earlier calls reject with an AbortError. Then make each new call abort the previous request, and prove it by checking the signals.',
      ],
      leet: { pose: 'hint', says: 'Use deferred() in tests to settle each request when you choose.' },
    },
    {
      kind: 'recap',
      title: 'Recap',
      body: ['Out of order answers are a fact of life on the network. Decide which call is current and ignore the rest.'],
      takeaways: [
        'Answers can arrive in any order, so the last answer is not always the newest.',
        'Keep one `AbortController`, and abort it when a new call starts.',
        'Check `signal.aborted` before using an answer: the fetcher may ignore the signal.',
        'Settle stale calls with an `AbortError` instead of leaving them pending.',
      ],
      complexity: { time: 'O(1) per call', space: 'O(1)' },
      scene: {
        structures: [requests({ r1: 'muted', r2: 'muted', r3: 'good' }, { r1: 'AbortError', r2: 'AbortError', r3: 'resolved' })],
        vars: [{ name: 'screen', value: 'cat', tone: 'good' }],
        caption: 'Only the latest call wins',
        leet: { at: 'requests/r3' },
      },
    },
  ],

  workspace: {
    kind: 'code',
    exports: ['latestOnly'],
    starter: `type Fetcher<T> = (query: string, options: { signal: AbortSignal }) => Promise<T>;

// Wrap fetcher so only the latest call resolves. Older calls reject with an error named AbortError.
function latestOnly<T>(fetcher: Fetcher<T>) {
  return function search(query: string): Promise<T> {
    // Replace this with your version: right now every answer gets through.
    return fetcher(query, { signal: new AbortController().signal });
  };
}
`,
    solution: `type Fetcher<T> = (query: string, options: { signal: AbortSignal }) => Promise<T>;

// Wrap fetcher so only the latest call resolves. Older calls reject with an error named AbortError.
function latestOnly<T>(fetcher: Fetcher<T>) {
  let current: AbortController | undefined;

  return function search(query: string): Promise<T> {
    // A new call makes the previous request stale: abort it first.
    if (current) current.abort();
    const controller = new AbortController();
    current = controller;
    const signal = controller.signal;

    return new Promise<T>((resolve, reject) => {
      // The abort event rejects the stale call at once, even if the fetcher ignores the signal.
      signal.addEventListener('abort', () => {
        const error = new Error('Superseded by a newer call');
        error.name = 'AbortError';
        reject(error);
      });
      // The executor runs now, so a throwing fetcher rejects this promise.
      new Promise<T>((done) => done(fetcher(query, { signal }))).then(
        (value) => {
          if (!signal.aborted) resolve(value);
        },
        (error) => {
          if (!signal.aborted) reject(error);
        },
      );
    });
  };
}
`,
    parts: [
      {
        title: 'Only the latest call resolves',
        brief: [
          '`latestOnly(fetcher)` returns `search(query)`. It calls `fetcher(query, { signal })`. If another call starts first, the earlier call must reject with an error whose `name` is `AbortError`, even if its answer would arrive later. The latest call resolves with its answer, or rejects with the fetcher\'s own error.',
        ],
        tests: [
          {
            name: 'a single call resolves with its answer',
            code: `const request = deferred();
const search = latestOnly(() => request.promise);
const result = search('cat');
request.resolve(['cat', 'catalog']);
await expect(result).resolves.toEqual(['cat', 'catalog']);`,
          },
          {
            name: 'an older call rejects with AbortError',
            code: `const search = latestOnly(() => deferred().promise);
const old = spy();
search('c').catch(old);
search('ca');
await flush();
expect(old.callCount).toBe(1);
expect(old.calls[0][0].name).toBe('AbortError');`,
          },
          {
            name: 'a slow old answer cannot replace the new one',
            code: `const requests = [];
const search = latestOnly(() => {
  const request = deferred();
  requests.push(request);
  return request.promise;
});
const first = spy();
const second = spy();
const slow = search('c');
slow.then(first, () => {});
const fresh = search('cat');
fresh.then(second);
requests[1].resolve('cat results');
await flush();
requests[0].resolve('c results');
await flush();
expect(first.callCount).toBe(0);
expect(second.calls).toEqual([['cat results']]);`,
          },
          {
            name: 'the fresh answer arrives after the old one and still wins',
            code: `const requests = [];
const search = latestOnly(() => {
  const request = deferred();
  requests.push(request);
  return request.promise;
});
const old = search('c');
old.catch(() => {});
const latest = search('cat');
requests[0].resolve('c results');
await flush();
requests[1].resolve('cat results');
await expect(latest).resolves.toBe('cat results');`,
          },
          {
            name: 'the latest call passes on the fetcher error',
            code: `const request = deferred();
const search = latestOnly(() => request.promise);
const result = search('cat');
request.reject(new Error('offline'));
await expect(result).rejects.toThrow('offline');`,
          },
          {
            name: 'a finished call stays resolved when a new one starts',
            code: `const fetcher = spy((query) => Promise.resolve(query + ' results'));
const search = latestOnly(fetcher);
const first = search('c');
await expect(first).resolves.toBe('c results');
await expect(search('ca')).resolves.toBe('ca results');`,
          },
        ],
      },
      {
        title: 'Abort the previous request',
        brief: [
          'Waiting is wasteful, so cancel the old request too. Pass the fetcher an `AbortSignal` as `{ signal }`. Each new call must abort the signal of the previous call, and only that one. The signal of the latest call stays unaborted. The fetcher is called straight away, in the same turn as `search`.',
        ],
        tests: [
          {
            name: 'calls the fetcher at once with the query and a signal',
            code: `const fetcher = spy(() => deferred().promise);
const search = latestOnly(fetcher);
search('cat');
expect(fetcher.callCount).toBe(1);
expect(fetcher.calls[0][0]).toBe('cat');
expect(fetcher.calls[0][1].signal.aborted).toBe(false);`,
          },
          {
            name: 'a new call aborts the previous signal',
            code: `const fetcher = spy(() => deferred().promise);
const search = latestOnly(fetcher);
search('c').catch(() => {});
const firstSignal = fetcher.calls[0][1].signal;
search('ca');
const secondSignal = fetcher.calls[1][1].signal;
expect(firstSignal.aborted).toBe(true);
expect(secondSignal.aborted).toBe(false);`,
          },
          {
            name: 'three calls leave only the last signal live',
            code: `const fetcher = spy(() => deferred().promise);
const search = latestOnly(fetcher);
search('c').catch(() => {});
search('ca').catch(() => {});
search('cat');
const aborted = fetcher.calls.map((call) => call[1].signal.aborted);
expect(aborted).toEqual([true, true, false]);`,
          },
          {
            name: 'each call gets its own signal',
            code: `const fetcher = spy(() => deferred().promise);
const search = latestOnly(fetcher);
search('c').catch(() => {});
search('ca');
expect(fetcher.calls[0][1].signal).not.toBe(fetcher.calls[1][1].signal);`,
          },
          {
            name: 'works with a fetcher that rejects when aborted',
            code: `const search = latestOnly((query, { signal }) => {
  const request = deferred();
  signal.addEventListener('abort', () => {
    const error = new Error('request cancelled');
    error.name = 'AbortError';
    request.reject(error);
  });
  setTimeout(() => request.resolve(query + ' results'), 100);
  return request.promise;
});
const old = spy();
search('c').catch(old);
const latest = search('cat');
await clock.tick(100);
expect(old.calls[0][0].name).toBe('AbortError');
await expect(latest).resolves.toBe('cat results');`,
          },
        ],
      },
    ],
    hints: [
      'Keep the latest `AbortController` in a variable outside the returned function. At the start of every call, abort it, then make a new one.',
      'Return `new Promise`. Listen for the signal\'s "abort" event and reject with an `Error` whose `name` you set to "AbortError", so stale calls settle even when the fetcher ignores the signal.',
      'When the fetcher answers or fails, check `signal.aborted` first and ignore the result if it is true. Only a live signal may resolve or reject the call.',
    ],
  },
};

export default lesson;
