// Drill: memoise an async function (async JavaScript, code workspace). Our own scenario.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'async-memoize',
  title: 'Memoise an async function',
  module: 'async-javascript',
  topic: 'Async caching',
  difficulty: 'medium',
  minutes: 25,
  lesson: 'closures-and-this',
  problem: {
    statement: [
      'A profile page calls `loadUser(id)` from five components at once, and each call hits the network. Write `memoizeAsync(fn)`, which wraps an async function so repeated calls with the same arguments do not repeat the work.',
      'While a call is still running, another call with the same arguments gets the same pending result instead of starting a new one. Once it has finished, later calls with the same arguments get the stored result without calling `fn` again. Calls with different arguments are independent.',
      'Treat two argument lists as the same when their JSON text is the same.',
    ],
    examples: [
      {
        input: 'const load = memoizeAsync(loadUser); load(1); load(1); load(2)',
        output: 'loadUser runs twice, once for 1 and once for 2',
      },
      {
        input: 'load("a,b") and load("a", "b")',
        output: 'two separate calls, because the arguments differ',
      },
    ],
    constraints: ['The wrapper returns a promise for every call.', 'Do not call fn again for a result that already exists.'],
  },
  workspace: {
    kind: 'code',
    exports: ['memoizeAsync'],
    starter: `interface MemoOptions {
  maxSize?: number; // keep at most this many results, evicting the least recently used (part 3)
}

// Wrap fn so repeated calls with the same arguments share one pending or finished promise.
function memoizeAsync<A extends unknown[], R>(fn: (...args: A) => Promise<R>, options: MemoOptions = {}) {
  // Replace this with a version that remembers results.
  return (...args: A): Promise<R> => fn(...args);
}
`,
    solution: `interface MemoOptions {
  maxSize?: number;
}

function memoizeAsync<A extends unknown[], R>(fn: (...args: A) => Promise<R>, options: MemoOptions = {}) {
  const { maxSize = Infinity } = options;
  // A Map iterates in insertion order, so the first key is always the least recently used.
  const cache = new Map<string, Promise<R>>();

  return (...args: A): Promise<R> => {
    // JSON keeps ("a,b") and ("a", "b") apart, which joining with a comma would not.
    const key = JSON.stringify(args);
    const hit = cache.get(key);
    if (hit) {
      // Re-insert to mark it as the most recently used.
      cache.delete(key);
      cache.set(key, hit);
      return hit;
    }

    // Store the promise itself, so calls made while it is pending share it.
    // The Promise constructor turns a synchronous throw into a rejection.
    const promise = new Promise<R>((resolve) => resolve(fn(...args)));
    cache.set(key, promise);
    if (cache.size > maxSize) {
      cache.delete(cache.keys().next().value as string);
    }

    // Failures are not remembered. Only remove our own entry, not a newer one.
    promise.catch(() => {
      if (cache.get(key) === promise) cache.delete(key);
    });
    return promise;
  };
}
`,
    parts: [
      {
        title: 'Share pending and finished calls',
        brief: [
          'Calls with the same arguments share one promise while it is pending and keep its result after it resolves. Different arguments are cached separately. Build the key with `JSON.stringify(args)`. Assume `fn` never fails for now.',
        ],
        tests: [
          {
            name: 'a call returns what fn resolves to',
            code: `const double = memoizeAsync((n) => Promise.resolve(n * 2));
expect(await double(21)).toBe(42);`,
          },
          {
            name: 'concurrent calls with the same arguments run fn once',
            code: `// Caching after the result arrives would let all three of these start their own run.
const gate = deferred();
const load = spy(() => gate.promise);
const memo = memoizeAsync(load);
const all = Promise.all([memo(1), memo(1), memo(1)]);
await flush();
expect(load).toHaveBeenCalledTimes(1);
gate.resolve('user 1');
expect(await all).toEqual(['user 1', 'user 1', 'user 1']);`,
          },
          {
            name: 'a finished result is reused',
            code: `const load = spy((id) => Promise.resolve('user ' + id));
const memo = memoizeAsync(load);
await memo(1);
expect(await memo(1)).toBe('user 1');
expect(load).toHaveBeenCalledTimes(1);`,
          },
          {
            name: 'different arguments are cached separately',
            code: `const load = spy((id) => Promise.resolve('user ' + id));
const memo = memoizeAsync(load);
expect(await memo(1)).toBe('user 1');
expect(await memo(2)).toBe('user 2');
expect(await memo(1)).toBe('user 1');
expect(load).toHaveBeenCalledTimes(2);`,
          },
          {
            name: 'argument lists that only look alike stay apart',
            code: `// Joining arguments with a comma makes these two calls collide.
const load = spy((...args) => Promise.resolve(args.length));
const memo = memoizeAsync(load);
expect(await memo('a,b')).toBe(1);
expect(await memo('a', 'b')).toBe(2);
expect(load).toHaveBeenCalledTimes(2);`,
          },
          {
            name: 'a falsy result is still a cache hit',
            code: `const load = spy(() => Promise.resolve(0));
const memo = memoizeAsync(load);
await memo('count');
await memo('count');
expect(load).toHaveBeenCalledTimes(1);`,
          },
        ],
      },
      {
        title: 'Do not cache failures',
        brief: [
          'When `fn` rejects, or throws before returning a promise, the caller gets the rejection and nothing is stored, so the next call with those arguments runs `fn` again. Callers that joined the same pending call still share that one rejection.',
        ],
        tests: [
          {
            name: 'the caller sees the original error',
            code: `const memo = memoizeAsync(() => Promise.reject(new Error('server down')));
await expect(memo(1)).rejects.toThrow('server down');`,
          },
          {
            name: 'a rejection is not cached',
            code: `let attempt = 0;
const load = spy(() => (++attempt === 1 ? Promise.reject(new Error('flaky')) : Promise.resolve('ok')));
const memo = memoizeAsync(load);
await expect(memo(1)).rejects.toThrow('flaky');
expect(await memo(1)).toBe('ok');
expect(load).toHaveBeenCalledTimes(2);`,
          },
          {
            name: 'callers sharing a pending call share its rejection',
            code: `const gate = deferred();
const load = spy(() => gate.promise);
const memo = memoizeAsync(load);
const first = memo(1);
const second = memo(1);
gate.reject(new Error('shared failure'));
await expect(first).rejects.toThrow('shared failure');
await expect(second).rejects.toThrow('shared failure');
expect(load).toHaveBeenCalledTimes(1);`,
          },
          {
            name: 'a synchronous throw becomes a rejection and is not cached',
            code: `let attempt = 0;
const load = spy(() => {
  if (++attempt === 1) throw new Error('bad input');
  return Promise.resolve('fine');
});
const memo = memoizeAsync(load);
await expect(memo(1)).rejects.toThrow('bad input');
expect(await memo(1)).toBe('fine');`,
          },
          {
            name: 'a failure for one key leaves other keys cached',
            code: `const load = spy((id) => (id === 2 ? Promise.reject(new Error('missing')) : Promise.resolve('user ' + id)));
const memo = memoizeAsync(load);
await memo(1);
await expect(memo(2)).rejects.toThrow('missing');
await memo(1);
expect(load).toHaveBeenCalledTimes(2);`,
          },
        ],
      },
      {
        title: 'Cap the cache with LRU',
        brief: [
          'Add `memoizeAsync(fn, { maxSize })`. The cache holds at most `maxSize` entries. When a new entry would go over, drop the least recently used one. A cache hit counts as a use. Without `maxSize` the cache is unbounded.',
        ],
        tests: [
          {
            name: 'evicts the oldest entry when full',
            code: `const load = spy((id) => Promise.resolve(id));
const memo = memoizeAsync(load, { maxSize: 2 });
await memo('a');
await memo('b');
await memo('c');
expect(load).toHaveBeenCalledTimes(3);
await memo('a');
expect(load).toHaveBeenCalledTimes(4);`,
          },
          {
            name: 'a hit refreshes the entry so it survives',
            code: `// Evicting in insertion order would throw away "a" here even though it was just used.
const load = spy((id) => Promise.resolve(id));
const memo = memoizeAsync(load, { maxSize: 2 });
await memo('a');
await memo('b');
await memo('a');
await memo('c');
await memo('a');
expect(load).toHaveBeenCalledTimes(3);
await memo('b');
expect(load).toHaveBeenCalledTimes(4);`,
          },
          {
            name: 'entries within the limit stay cached',
            code: `const load = spy((id) => Promise.resolve(id));
const memo = memoizeAsync(load, { maxSize: 3 });
for (const id of ['a', 'b', 'c', 'a', 'b', 'c']) await memo(id);
expect(load).toHaveBeenCalledTimes(3);`,
          },
          {
            name: 'a maxSize of one keeps only the latest',
            code: `const load = spy((id) => Promise.resolve(id));
const memo = memoizeAsync(load, { maxSize: 1 });
await memo('a');
await memo('a');
await memo('b');
await memo('a');
expect(load).toHaveBeenCalledTimes(3);`,
          },
          {
            name: 'without maxSize nothing is evicted',
            code: `const load = spy((id) => Promise.resolve(id));
const memo = memoizeAsync(load);
for (let i = 0; i < 50; i++) await memo(i);
for (let i = 0; i < 50; i++) await memo(i);
expect(load).toHaveBeenCalledTimes(50);`,
          },
        ],
      },
    ],
    hints: [
      'Put the promise into the cache straight away, before it settles, not the resolved value afterwards. Then a second call that arrives mid-flight finds the entry and shares it.',
      'For failures, attach `.catch` to the stored promise and delete the key there, but return the original promise to the caller so they still see the error. Call `fn(...args)` inside a `new Promise` executor and resolve with its result, to catch synchronous throws.',
      'A Map remembers insertion order. On a hit, delete and re-set the key to move it to the end; when the size goes over `maxSize`, delete `map.keys().next().value`, the oldest.',
    ],
  },
};

export default drill;
