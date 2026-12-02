// Sample drill with a TESTING workspace (SPEC 10.3). Use it as the template for testing drills.
//
// Shape:
// - The user writes tests instead of code. `correct` is shown read-only as "Code under test";
//   each mutant is a copy with one realistic bug. Rows: "passes on the correct version", then
//   "catches: <mutant name>" per mutant. Solved when every test passes on `correct` and each
//   mutant fails at least one test that passes on `correct`.
// - Every version defines `subject` (here `LRUCache`) and the user's tests use it by that name.
// - 3 to 6 mutants. Name each by the bug class, in words a reviewer would use ("forgets to
//   refresh on get"), never by the line that changed. Make each one catchable by a different
//   test, so the user has to think about one behaviour at a time, and keep them free of infinite
//   loops (a stuck mutant stops the rest of the run).
// - `starter` is one example test that passes on `correct` and catches none of the mutants, so
//   the user sees the format and a green first row. `solution` catches every mutant.
// - The test file is TypeScript or plain JS calling `test(name, async () => { ... })`, with the
//   same helpers as script tests: `expect`, `clock`, `flush`, `spy`, `deferred`.
// - Copy rules: our own words, no company names, no em or en dashes anywhere.
import type { InterviewDrill } from '../../interview-schema';

const correct = `// A least recently used cache. get and put both count as a use.
class LRUCache<K, V> {
  private entries = new Map<K, V>();

  constructor(private capacity: number) {}

  // The value for key, or undefined. Marks key as the most recently used.
  get(key: K): V | undefined {
    if (!this.entries.has(key)) return undefined;
    const value = this.entries.get(key) as V;
    this.entries.delete(key);
    this.entries.set(key, value);
    return value;
  }

  // Store value under key as the most recently used, evicting the least recently used when full.
  put(key: K, value: V): void {
    this.entries.delete(key);
    this.entries.set(key, value);
    if (this.entries.size > this.capacity) {
      const oldest = this.entries.keys().next().value as K;
      this.entries.delete(oldest);
    }
  }

  get size(): number {
    return this.entries.size;
  }
}
`;

/** Swap one exact snippet of `correct`, failing loudly if the snippet ever drifts. */
function mutate(find: string, replace: string): string {
  if (!correct.includes(find)) throw new Error(`test-the-cache: mutant snippet not found: ${find}`);
  return correct.replace(find, replace);
}

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'test-the-cache',
  title: 'Test an LRU cache',
  module: 'practical-coding',
  topic: 'Writing tests',
  difficulty: 'medium',
  minutes: 20,
  lesson: 'writing-tests',
  problem: {
    statement: [
      'A teammate wrote `LRUCache`, a cache that holds at most `capacity` entries. When it is full and a new key arrives, it evicts the entry that was used least recently. Both `get` and `put` count as a use. `get` returns `undefined` for a key it does not hold.',
      'Your job is to write the tests, not the cache. Somewhere there are four versions of this class, each with one bug a real pull request might contain. Write tests that pass on the correct version and fail on every buggy one.',
      'Think like a reviewer: which promises does the class make, and which ones would be easy to break without noticing?',
    ],
    examples: [
      {
        input: "const c = new LRUCache(2); c.put('a', 1); c.put('b', 2); c.get('a'); c.put('c', 3); c.get('b')",
        output: 'undefined',
        note: "Reading `a` made `b` the least recently used, so `c` pushed `b` out.",
      },
    ],
    constraints: ['Each test calls test(name, async () => { ... }).', 'Use expect for every check. A test passes when it finishes without throwing.'],
  },
  workspace: {
    kind: 'testing',
    subject: 'LRUCache',
    correct,
    mutants: [
      {
        name: 'forgets to refresh on get',
        code: mutate(
          `    const value = this.entries.get(key) as V;
    this.entries.delete(key);
    this.entries.set(key, value);
    return value;`,
          `    return this.entries.get(key) as V;`,
        ),
      },
      {
        name: 'updating a key does not refresh it',
        code: mutate(
          `    this.entries.delete(key);
    this.entries.set(key, value);
    if`,
          `    this.entries.set(key, value);
    if`,
        ),
      },
      {
        name: 'holds one entry too few',
        code: mutate('if (this.entries.size > this.capacity)', 'if (this.entries.size >= this.capacity)'),
      },
      {
        name: 'evicts when updating a key in a full cache',
        code: mutate(
          `    this.entries.delete(key);
    this.entries.set(key, value);
    if (this.entries.size > this.capacity) {
      const oldest = this.entries.keys().next().value as K;
      this.entries.delete(oldest);
    }`,
          `    if (this.entries.size >= this.capacity) {
      const oldest = this.entries.keys().next().value as K;
      this.entries.delete(oldest);
    }
    this.entries.delete(key);
    this.entries.set(key, value);`,
        ),
      },
    ],
    starter: `// One example test. It passes on the correct version but catches none of the bugs yet.
test('returns a value it just stored', async () => {
  const cache = new LRUCache(2);
  cache.put('a', 1);
  expect(cache.get('a')).toBe(1);
});

// Add more tests below. Each bug breaks a different promise the cache makes.
`,
    solution: `test('returns a value it just stored', async () => {
  const cache = new LRUCache(2);
  cache.put('a', 1);
  expect(cache.get('a')).toBe(1);
});

test('holds as many entries as its capacity', async () => {
  const cache = new LRUCache(2);
  cache.put('a', 1);
  cache.put('b', 2);
  expect(cache.get('a')).toBe(1);
  expect(cache.get('b')).toBe(2);
});

test('evicts the least recently used key when full', async () => {
  const cache = new LRUCache(2);
  cache.put('a', 1);
  cache.put('b', 2);
  cache.put('c', 3);
  expect(cache.get('a')).toBe(undefined);
  expect(cache.get('b')).toBe(2);
  expect(cache.get('c')).toBe(3);
});

test('a get makes the key recently used', async () => {
  const cache = new LRUCache(2);
  cache.put('a', 1);
  cache.put('b', 2);
  cache.get('a');
  cache.put('c', 3);
  expect(cache.get('b')).toBe(undefined);
  expect(cache.get('a')).toBe(1);
});

test('updating a key makes it recently used', async () => {
  const cache = new LRUCache(2);
  cache.put('a', 1);
  cache.put('b', 2);
  cache.put('a', 10);
  cache.put('c', 3);
  expect(cache.get('b')).toBe(undefined);
  expect(cache.get('a')).toBe(10);
});

test('updating a key in a full cache keeps every key', async () => {
  const cache = new LRUCache(2);
  cache.put('a', 1);
  cache.put('b', 2);
  cache.put('b', 20);
  expect(cache.get('a')).toBe(1);
  expect(cache.get('b')).toBe(20);
});
`,
    hints: [
      'List the promises the class makes: it keeps up to `capacity` entries, it evicts the least recently used one, and both `get` and `put` count as a use. Each bug breaks one of them.',
      'Fill the cache exactly to capacity, then do one more thing (a get, an update, a new key) and check which keys survived. Check the keys that should stay as well as the one that should go.',
      'Updates are easy to forget. What should happen when you `put` a key the cache already holds, and does the answer change when the cache is full?',
    ],
  },
};

export default drill;
