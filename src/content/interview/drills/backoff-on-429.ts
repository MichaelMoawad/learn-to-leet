// Code drill: retry rate-limited requests with retry-after and jittered backoff.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'backoff-on-429',
  title: 'Retry with retry-after',
  module: 'ai-engineering',
  topic: 'Retries and backoff',
  difficulty: 'medium',
  minutes: 25,
  problem: {
    statement: [
      'Your service calls a model endpoint that sometimes answers 429 (too many requests) or 503 (overloaded). Write `fetchWithRetry`, which takes `request` and `options`, calls `request()` and retries those two statuses.',
      '`request` returns a promise of `{ status, headers, body }`, with lowercase header names. `options.maxAttempts` is the total number of calls allowed, including the first. When a retryable response has a `retry-after` header, it holds a number of seconds: wait that long before the next call.',
      'Any other status is returned straight away, success or not. If the last attempt is still 429 or 503, return that response without waiting again.',
    ],
    examples: [
      {
        input: 'request answers 429 with retry-after 2, then 200; maxAttempts 3',
        output: 'second call after 2000 ms, returns the 200 response',
      },
      {
        input: 'request answers 404',
        output: 'returned at once, one call',
      },
    ],
    constraints: ['Use setTimeout for waiting.', 'maxAttempts is at least 1.', 'In part 1 every retryable response has a retry-after header.'],
  },
  workspace: {
    kind: 'code',
    exports: ['fetchWithRetry'],
    starter: `type Response = { status: number; headers: Record<string, string>; body?: unknown };
type Options = {
  maxAttempts?: number;
  random?: () => number;
  baseDelayMs?: number;
  maxDelayMs?: number;
};

// Call request() and retry 429 and 503, waiting retry-after seconds between attempts.
async function fetchWithRetry(request: () => Promise<Response>, options: Options = {}): Promise<Response> {
  // Replace this: it makes a single call and never retries.
  return request();
}
`,
    solution: `type Response = { status: number; headers: Record<string, string>; body?: unknown };
type Options = {
  maxAttempts?: number;
  random?: () => number;
  baseDelayMs?: number;
  maxDelayMs?: number;
};

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// Seconds ("2") or an HTTP date. Returns milliseconds, or null when absent or unreadable.
function retryAfterMs(value: string | undefined): number | null {
  if (value === undefined) return null;
  if (/^\\d+$/.test(value.trim())) return Number(value) * 1000;
  const at = Date.parse(value);
  return Number.isNaN(at) ? null : Math.max(0, at - Date.now());
}

// Call request() and retry 429 and 503, waiting retry-after seconds between attempts.
async function fetchWithRetry(request: () => Promise<Response>, options: Options = {}): Promise<Response> {
  const { maxAttempts = 3, random = Math.random, baseDelayMs = 500, maxDelayMs = 30000 } = options;
  // Full jitter: a random point between 0 and the capped exponential ceiling.
  const backoff = (attempt: number) => random() * Math.min(maxDelayMs, baseDelayMs * 2 ** (attempt - 1));

  for (let attempt = 1; ; attempt++) {
    let response: Response;
    try {
      response = await request();
    } catch (error) {
      if (attempt >= maxAttempts) throw error;
      await sleep(backoff(attempt));
      continue;
    }
    if (response.status !== 429 && response.status !== 503) return response;
    if (attempt >= maxAttempts) return response; // no point sleeping before giving up

    const asked = retryAfterMs(response.headers['retry-after']);
    // The server asked for longer than we are willing to wait: hand the response back.
    if (asked !== null && asked > maxDelayMs) return response;
    // The server's own number is exact, so it gets no jitter.
    await sleep(asked ?? backoff(attempt));
  }
}
`,
    parts: [
      {
        title: 'Honour retry-after on 429',
        brief: [
          'Retry only 429 and 503, up to `maxAttempts` calls in total. Wait the `retry-after` seconds (as milliseconds) between calls. Return any other response at once, and return the last response without waiting if attempts run out.',
        ],
        tests: [
          {
            name: 'returns a successful response without retrying',
            code: `const request = spy(async () => ({ status: 200, headers: {} }));
const response = await fetchWithRetry(request, { maxAttempts: 3 });
expect(response.status).toBe(200);
expect(request.callCount).toBe(1);`,
          },
          {
            name: 'waits retry-after seconds before the second call',
            code: `const replies = [{ status: 429, headers: { 'retry-after': '2' } }, { status: 200, headers: {} }];
let n = 0;
const request = spy(async () => replies[Math.min(n++, replies.length - 1)]);
const result = fetchWithRetry(request, { maxAttempts: 3 });
await flush();
await clock.tick(1999);
expect(request.callCount).toBe(1);
await clock.tick(1);
expect(request.callCount).toBe(2);
expect((await result).status).toBe(200);`,
          },
          {
            name: 'retries a 503 as well',
            code: `const replies = [{ status: 503, headers: { 'retry-after': '1' } }, { status: 200, headers: {} }];
let n = 0;
const request = spy(async () => replies[Math.min(n++, replies.length - 1)]);
const result = fetchWithRetry(request, { maxAttempts: 2 });
await flush();
await clock.tick(1000);
expect(request.callCount).toBe(2);
expect((await result).status).toBe(200);`,
          },
          {
            name: 'stops after maxAttempts and returns the last response',
            code: `const request = spy(async () => ({ status: 429, headers: { 'retry-after': '1' } }));
const result = fetchWithRetry(request, { maxAttempts: 3 });
await flush();
await clock.tick(10000);
expect(request.callCount).toBe(3);
expect((await result).status).toBe(429);`,
          },
          {
            name: 'does not wait again after the last attempt',
            code: `const request = spy(async () => ({ status: 429, headers: { 'retry-after': '5' } }));
const done = spy();
fetchWithRetry(request, { maxAttempts: 2 }).then(done);
await flush();
await clock.tick(5000);
// Attempt two fails too. The result should arrive now, not 5 seconds later.
expect(request.callCount).toBe(2);
expect(done.callCount).toBe(1);`,
          },
          {
            name: 'does not retry other client or server errors',
            code: `const notFound = spy(async () => ({ status: 404, headers: {} }));
const broken = spy(async () => ({ status: 500, headers: {} }));
expect((await fetchWithRetry(notFound, { maxAttempts: 3 })).status).toBe(404);
expect((await fetchWithRetry(broken, { maxAttempts: 3 })).status).toBe(500);
expect(notFound.callCount).toBe(1);
expect(broken.callCount).toBe(1);
expect(clock.pending()).toBe(0);`,
          },
        ],
      },
      {
        title: 'Exponential backoff with jitter',
        brief: [
          'When a retryable response has no `retry-after`, back off instead. The wait after failed attempt k is `random()` times the smaller of `maxDelayMs` and `baseDelayMs * 2^(k-1)`, with `random` from the options. Defaults: maxAttempts 3, baseDelayMs 500, maxDelayMs 30000, random Math.random. A `retry-after` still wins and is not jittered.',
        ],
        tests: [
          {
            name: 'applies jitter to the first wait',
            code: `const replies = [{ status: 429, headers: {} }, { status: 200, headers: {} }];
let n = 0;
const request = spy(async () => replies[Math.min(n++, replies.length - 1)]);
fetchWithRetry(request, { maxAttempts: 3, baseDelayMs: 1000, random: () => 0.5 });
await flush();
await clock.tick(499);
expect(request.callCount).toBe(1);
await clock.tick(1);
expect(request.callCount).toBe(2);`,
          },
          {
            name: 'doubles the ceiling after every failure',
            code: `const replies = [
  { status: 429, headers: {} },
  { status: 429, headers: {} },
  { status: 429, headers: {} },
  { status: 200, headers: {} },
];
let n = 0;
const request = spy(async () => replies[Math.min(n++, replies.length - 1)]);
fetchWithRetry(request, { maxAttempts: 4, baseDelayMs: 1000, random: () => 1 });
await flush();
await clock.tick(1000);
expect(request.callCount).toBe(2);
await clock.tick(1999);
expect(request.callCount).toBe(2);
await clock.tick(1);
expect(request.callCount).toBe(3);
await clock.tick(3999);
expect(request.callCount).toBe(3);
await clock.tick(1);
expect(request.callCount).toBe(4);`,
          },
          {
            name: 'caps the ceiling at maxDelayMs',
            code: `const replies = [
  { status: 503, headers: {} },
  { status: 503, headers: {} },
  { status: 503, headers: {} },
  { status: 200, headers: {} },
];
let n = 0;
const request = spy(async () => replies[Math.min(n++, replies.length - 1)]);
fetchWithRetry(request, { maxAttempts: 4, baseDelayMs: 1000, maxDelayMs: 3000, random: () => 1 });
await flush();
await clock.tick(1000);
await clock.tick(2000);
expect(request.callCount).toBe(3);
// The third wait would be 4000 uncapped.
await clock.tick(2999);
expect(request.callCount).toBe(3);
await clock.tick(1);
expect(request.callCount).toBe(4);`,
          },
          {
            name: 'a random of zero retries at once',
            code: `const replies = [{ status: 429, headers: {} }, { status: 200, headers: {} }];
let n = 0;
const request = spy(async () => replies[Math.min(n++, replies.length - 1)]);
fetchWithRetry(request, { maxAttempts: 2, baseDelayMs: 1000, random: () => 0 });
await flush();
await clock.tick(0);
expect(request.callCount).toBe(2);`,
          },
          {
            name: 'prefers retry-after and applies no jitter to it',
            code: `const replies = [{ status: 429, headers: { 'retry-after': '1' } }, { status: 200, headers: {} }];
let n = 0;
const request = spy(async () => replies[Math.min(n++, replies.length - 1)]);
const random = spy(() => 0.1);
fetchWithRetry(request, { maxAttempts: 2, baseDelayMs: 10000, random });
await flush();
await clock.tick(999);
expect(request.callCount).toBe(1);
await clock.tick(1);
expect(request.callCount).toBe(2);
expect(random.callCount).toBe(0);`,
          },
          {
            name: 'defaults to a 500 ms base',
            code: `const replies = [{ status: 429, headers: {} }, { status: 200, headers: {} }];
let n = 0;
const request = spy(async () => replies[Math.min(n++, replies.length - 1)]);
fetchWithRetry(request, { random: () => 1 });
await flush();
await clock.tick(499);
expect(request.callCount).toBe(1);
await clock.tick(1);
expect(request.callCount).toBe(2);`,
          },
        ],
      },
      {
        title: 'Dates, caps and network errors',
        brief: [
          '`retry-after` may be an HTTP date; wait until then. An unreadable value falls back to backoff. If the server asks for longer than `maxDelayMs`, stop and return that response. A request that throws counts as a failed attempt and is retried with backoff; when attempts run out, rethrow the last error.',
        ],
        tests: [
          {
            name: 'reads retry-after as an HTTP date',
            code: `const date = new Date(Date.now() + 5000).toUTCString();
const replies = [{ status: 429, headers: { 'retry-after': date } }, { status: 200, headers: {} }];
let n = 0;
const request = spy(async () => replies[Math.min(n++, replies.length - 1)]);
fetchWithRetry(request, { maxAttempts: 2, random: () => 0 });
await flush();
// The date is rounded down to the second, so the wait is a little under 5 seconds.
await clock.tick(3999);
expect(request.callCount).toBe(1);
await clock.tick(1001);
expect(request.callCount).toBe(2);`,
          },
          {
            name: 'falls back to backoff for an unreadable retry-after',
            code: `const replies = [{ status: 429, headers: { 'retry-after': 'soon' } }, { status: 200, headers: {} }];
let n = 0;
const request = spy(async () => replies[Math.min(n++, replies.length - 1)]);
fetchWithRetry(request, { maxAttempts: 2, baseDelayMs: 1000, random: () => 0.5 });
await flush();
await clock.tick(500);
expect(request.callCount).toBe(2);`,
          },
          {
            name: 'gives up when retry-after is longer than the cap',
            code: `const request = spy(async () => ({ status: 429, headers: { 'retry-after': '60' } }));
const done = spy();
fetchWithRetry(request, { maxAttempts: 3, maxDelayMs: 10000 }).then(done);
await flush();
await clock.tick(0);
expect(request.callCount).toBe(1);
expect(done.callCount).toBe(1);
expect(done.calls[0][0].status).toBe(429);`,
          },
          {
            name: 'retries a request that throws',
            code: `let n = 0;
const request = spy(async () => {
  if (n++ === 0) throw new Error('connection reset');
  return { status: 200, headers: {} };
});
const result = fetchWithRetry(request, { maxAttempts: 2, baseDelayMs: 1000, random: () => 0.5 });
await flush();
await clock.tick(500);
expect(request.callCount).toBe(2);
expect((await result).status).toBe(200);`,
          },
          {
            name: 'rethrows the last error when attempts run out',
            code: `const request = spy(async () => {
  throw new Error('down');
});
const caught = spy();
fetchWithRetry(request, { maxAttempts: 2, baseDelayMs: 1000, random: () => 1 }).catch(caught);
await flush();
await clock.tick(5000);
expect(request.callCount).toBe(2);
expect(caught.callCount).toBe(1);
expect(caught.calls[0][0].message).toBe('down');`,
          },
        ],
      },
    ],
    hints: [
      'Loop from attempt 1 to maxAttempts. After each call, return the response unless its status is 429 or 503, and return it too when this was the last attempt. Only sleep when another call will follow.',
      'Turn the header into milliseconds: digits mean seconds, otherwise try Date.parse and subtract Date.now(). If that gives nothing, use the backoff formula with the injected random function.',
      'For network errors, wrap the call in try and catch. Rethrow on the last attempt, otherwise sleep with the backoff delay and continue the loop.',
    ],
  },
};

export default drill;
