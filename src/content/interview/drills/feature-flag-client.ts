// Drill: feature flag client (async JavaScript, code workspace). Our own scenario, no company names.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'feature-flag-client',
  title: 'Feature flag client',
  module: 'async-javascript',
  topic: 'Caching async requests',
  difficulty: 'medium',
  minutes: 30,
  lesson: 'event-loop',
  problem: {
    statement: [
      'Your app shows or hides features using flags that live on a server. Write `createFlagClient`, which takes `fetchFlags` and returns a client with one method: `client.isEnabled(name)` resolves to true or false.',
      '`fetchFlags()` returns a promise for an object of booleans by name, such as `darkMode: true` and `betaSearch: false`. Call it lazily, the first time anyone asks for a flag, and keep the result so later questions are answered from memory. Many components ask at once while the page loads, so concurrent calls must share one request instead of each firing their own.',
      'A flag the server does not mention is off.',
    ],
    examples: [
      {
        input: 'isEnabled("darkMode") and isEnabled("betaSearch") called together',
        output: 'true and false, with fetchFlags called once',
      },
      {
        input: 'isEnabled("unknown")',
        output: 'false',
      },
    ],
    constraints: ['fetchFlags is called at most once while the cache is valid.', 'Do not fetch when the client is created.'],
  },
  workspace: {
    kind: 'code',
    exports: ['createFlagClient'],
    starter: `type Flags = Record<string, boolean>;

interface FlagOptions {
  defaults?: Flags;   // answers used when the server cannot be reached (part 2)
  timeoutMs?: number; // give up on a slow request after this long (part 2)
  ttlMs?: number;     // how long loaded flags stay fresh (part 3)
}

// Build a client. Fetch lazily on first use, cache the flags and share one request between concurrent callers.
function createFlagClient(fetchFlags: () => Promise<Flags>, options: FlagOptions = {}) {
  return {
    // Resolve to whether the flag is on. Unknown flags are off.
    async isEnabled(name: string): Promise<boolean> {
      // Replace this line with your version.
      return false;
    },
  };
}
`,
    solution: `type Flags = Record<string, boolean>;

interface FlagOptions {
  defaults?: Flags;
  timeoutMs?: number;
  ttlMs?: number;
}

function createFlagClient(fetchFlags: () => Promise<Flags>, options: FlagOptions = {}) {
  const { defaults = {}, timeoutMs = 1000, ttlMs = Infinity } = options;
  let flags: Flags | null = null;
  let loadedAt = 0;
  let inflight: Promise<Flags | null> | null = null;

  // One fetch attempt: the flags, or null when it failed or timed out.
  async function load(): Promise<Flags | null> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<null>((resolve) => {
      timer = setTimeout(() => resolve(null), timeoutMs);
    });
    // The Promise constructor also turns a synchronous throw from fetchFlags into a failure.
    const request = new Promise<Flags>((resolve) => resolve(fetchFlags())).catch(() => null);
    const result = await Promise.race([request, timeout]);
    clearTimeout(timer);
    if (result) {
      flags = result;
      loadedAt = Date.now();
    }
    return result;
  }

  return {
    async isEnabled(name: string): Promise<boolean> {
      let current: Flags | null = flags;
      const fresh = flags !== null && Date.now() - loadedAt < ttlMs;
      if (!fresh) {
        // Store the promise, not the result, so callers that arrive mid-request join it.
        if (!inflight) inflight = load().finally(() => { inflight = null; });
        // A failed refresh resolves to null: fall back to the last good flags, not to defaults.
        current = (await inflight) ?? flags;
      }
      if (current && name in current) return current[name];
      return defaults[name] ?? false;
    },
  };
}
`,
    parts: [
      {
        title: 'Fetch once and share',
        brief: [
          'Fetch on the first `isEnabled` call, cache the object, and answer later calls from it. Calls made while the first request is still running must wait for that same request rather than starting another. Assume `fetchFlags` always succeeds for now.',
        ],
        tests: [
          {
            name: 'answers from the fetched flags',
            code: `const fetchFlags = spy(() => Promise.resolve({ darkMode: true, betaSearch: false }));
const client = createFlagClient(fetchFlags);
expect(await client.isEnabled('darkMode')).toBe(true);
expect(await client.isEnabled('betaSearch')).toBe(false);`,
          },
          {
            name: 'a flag the server does not list is off',
            code: `const client = createFlagClient(() => Promise.resolve({ darkMode: true }));
expect(await client.isEnabled('somethingElse')).toBe(false);`,
          },
          {
            name: 'does not fetch until someone asks',
            code: `const fetchFlags = spy(() => Promise.resolve({ darkMode: true }));
createFlagClient(fetchFlags);
await flush();
expect(fetchFlags).not.toHaveBeenCalled();`,
          },
          {
            name: 'later calls reuse the cached flags',
            code: `const fetchFlags = spy(() => Promise.resolve({ darkMode: true }));
const client = createFlagClient(fetchFlags);
await client.isEnabled('darkMode');
await client.isEnabled('darkMode');
await client.isEnabled('other');
expect(fetchFlags).toHaveBeenCalledTimes(1);`,
          },
          {
            name: 'calls made during the first request share it',
            code: `// Caching only after the response arrives lets every early caller start its own fetch.
const gate = deferred();
const fetchFlags = spy(() => gate.promise);
const client = createFlagClient(fetchFlags);
const answers = Promise.all([client.isEnabled('a'), client.isEnabled('b'), client.isEnabled('a')]);
await flush();
expect(fetchFlags).toHaveBeenCalledTimes(1);
gate.resolve({ a: true, b: false });
expect(await answers).toEqual([true, false, true]);`,
          },
        ],
      },
      {
        title: 'Fall back to defaults',
        brief: [
          'Add options `{ defaults, timeoutMs }`. When `fetchFlags` rejects, throws, or takes longer than `timeoutMs`, answer from `defaults` (a flag missing there is off) instead of rejecting. A failure is not cached: the next `isEnabled` call tries the request again. Clear the timeout timer once the request settles.',
        ],
        tests: [
          {
            name: 'a rejected fetch answers from defaults',
            code: `const client = createFlagClient(() => Promise.reject(new Error('offline')), {
  defaults: { darkMode: true, betaSearch: false },
  timeoutMs: 1000,
});
expect(await client.isEnabled('darkMode')).toBe(true);
expect(await client.isEnabled('betaSearch')).toBe(false);
expect(await client.isEnabled('unlisted')).toBe(false);`,
          },
          {
            name: 'a fetch that throws synchronously counts as a failure',
            code: `const fetchFlags = spy(() => { throw new Error('boom'); });
const client = createFlagClient(fetchFlags, { defaults: { darkMode: true }, timeoutMs: 1000 });
expect(await client.isEnabled('darkMode')).toBe(true);`,
          },
          {
            name: 'a slow fetch gives up exactly at the timeout',
            code: `const client = createFlagClient(() => new Promise(() => {}), { defaults: { darkMode: true }, timeoutMs: 1000 });
const answer = spy();
client.isEnabled('darkMode').then(answer);
await clock.tick(999);
expect(answer.callCount).toBe(0);
await clock.tick(1);
expect(answer.calls[0]).toEqual([true]);`,
          },
          {
            name: 'the next call after a failure tries again',
            code: `let attempt = 0;
const fetchFlags = spy(() => (++attempt === 1 ? Promise.reject(new Error('offline')) : Promise.resolve({ darkMode: false })));
const client = createFlagClient(fetchFlags, { defaults: { darkMode: true }, timeoutMs: 1000 });
expect(await client.isEnabled('darkMode')).toBe(true);
expect(await client.isEnabled('darkMode')).toBe(false);
expect(fetchFlags).toHaveBeenCalledTimes(2);`,
          },
          {
            name: 'the timeout timer is cleared after a fast response',
            code: `const client = createFlagClient(() => Promise.resolve({ darkMode: true }), { timeoutMs: 5000 });
await client.isEnabled('darkMode');
expect(clock.pending()).toBe(0);`,
          },
        ],
      },
      {
        title: 'Refresh after ttlMs',
        brief: [
          'Add `ttlMs`. Loaded flags are fresh for `ttlMs` milliseconds, counted from when they arrived. After that, the next `isEnabled` call fetches again, and concurrent callers share that refresh. If a refresh fails or times out, keep answering from the last flags that loaded, and try again on the next call. Use `defaults` only if no fetch has ever succeeded. Without `ttlMs`, flags never expire.',
        ],
        tests: [
          {
            name: 'serves from cache until the ttl is up',
            code: `const fetchFlags = spy(() => Promise.resolve({ darkMode: true }));
const client = createFlagClient(fetchFlags, { ttlMs: 60000 });
await client.isEnabled('darkMode');
await clock.tick(59999);
await client.isEnabled('darkMode');
expect(fetchFlags).toHaveBeenCalledTimes(1);`,
          },
          {
            name: 'fetches again once the ttl has passed',
            code: `let value = true;
const fetchFlags = spy(() => Promise.resolve({ darkMode: value }));
const client = createFlagClient(fetchFlags, { ttlMs: 60000 });
expect(await client.isEnabled('darkMode')).toBe(true);
value = false;
await clock.tick(60000);
expect(await client.isEnabled('darkMode')).toBe(false);
expect(fetchFlags).toHaveBeenCalledTimes(2);`,
          },
          {
            name: 'the ttl counts from when the flags arrived',
            code: `// The request takes 500ms, so with a 1000ms ttl the flags go stale at 1500ms, not 1000ms.
const fetchFlags = spy(() => new Promise((resolve) => setTimeout(() => resolve({ darkMode: true }), 500)));
const client = createFlagClient(fetchFlags, { ttlMs: 1000, timeoutMs: 5000 });
const first = client.isEnabled('darkMode');
await clock.tick(500);
await first;
await clock.tick(999);
await client.isEnabled('darkMode');
expect(fetchFlags).toHaveBeenCalledTimes(1);
await clock.tick(1);
client.isEnabled('darkMode');
expect(fetchFlags).toHaveBeenCalledTimes(2);`,
          },
          {
            name: 'callers during a refresh share one request',
            code: `let gate = null;
const fetchFlags = spy(() => {
  if (fetchFlags.callCount === 1) return Promise.resolve({ darkMode: true });
  gate = deferred();
  return gate.promise;
});
const client = createFlagClient(fetchFlags, { ttlMs: 1000 });
await client.isEnabled('darkMode');
await clock.tick(1000);
const answers = Promise.all([client.isEnabled('darkMode'), client.isEnabled('darkMode')]);
await flush();
expect(fetchFlags).toHaveBeenCalledTimes(2);
gate.resolve({ darkMode: false });
expect(await answers).toEqual([false, false]);`,
          },
          {
            name: 'a failed refresh keeps the last good flags',
            code: `// Falling back to defaults here would flip features for everyone during an outage.
const fetchFlags = spy(() => (fetchFlags.callCount === 1 ? Promise.resolve({ darkMode: false }) : Promise.reject(new Error('offline'))));
const client = createFlagClient(fetchFlags, { ttlMs: 1000, defaults: { darkMode: true }, timeoutMs: 1000 });
expect(await client.isEnabled('darkMode')).toBe(false);
await clock.tick(1000);
expect(await client.isEnabled('darkMode')).toBe(false);
expect(await client.isEnabled('darkMode')).toBe(false);
expect(fetchFlags).toHaveBeenCalledTimes(3);`,
          },
          {
            name: 'a timed out refresh keeps the last good flags',
            code: `const fetchFlags = spy(() => (fetchFlags.callCount === 1 ? Promise.resolve({ darkMode: false }) : new Promise(() => {})));
const client = createFlagClient(fetchFlags, { ttlMs: 1000, defaults: { darkMode: true }, timeoutMs: 500 });
await client.isEnabled('darkMode');
await clock.tick(1000);
const answer = spy();
client.isEnabled('darkMode').then(answer);
await clock.tick(500);
expect(answer.calls[0]).toEqual([false]);`,
          },
          {
            name: 'without a ttl the flags never expire',
            code: `const fetchFlags = spy(() => Promise.resolve({ darkMode: true }));
const client = createFlagClient(fetchFlags);
await client.isEnabled('darkMode');
await clock.tick(24 * 60 * 60 * 1000);
await client.isEnabled('darkMode');
expect(fetchFlags).toHaveBeenCalledTimes(1);`,
          },
        ],
      },
    ],
    hints: [
      'Store the in-flight promise in a variable, not just the finished result. A second caller that arrives before the response checks that variable and awaits the same promise.',
      'Race the request against a timer with `Promise.race`, where the timer resolves to null. Turn a rejection into null too, and clear the timer afterwards. Only cache when you got real flags.',
      'Remember when the flags arrived (`Date.now()` at that moment). A call is fresh if less than `ttlMs` has passed since `loadedAt`; otherwise start a refresh unless one is already in flight. If the refresh fails, stale flags beat `defaults`: defaults could flip features for everyone during an outage, so use them only before any fetch has succeeded.',
    ],
  },
};

export default drill;
