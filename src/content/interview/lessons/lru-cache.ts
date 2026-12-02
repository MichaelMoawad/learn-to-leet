// Interview lesson with a CODE workspace: an LRU cache that grows through three follow-ups.
// Part 1 O(1) get and put with eviction, part 2 ttlMs, part 3 onEvict and peek. No em or en dashes.
import type { InterviewLesson } from '../../interview-schema';
import type { HashMapStructure, LinkedListStructure, Pointer, Tone } from '../../schema';

const BASE: Record<string, number> = { a: 1, b: 2, c: 3, d: 4 };

// The hash map: key to value.
const map = (
  keys: string[],
  tones: Partial<Record<string, Tone>> = {},
  values: Record<string, number> = BASE,
): HashMapStructure => ({
  kind: 'hashmap',
  id: 'map',
  label: 'map (key → value)',
  entries: keys.map((key) => ({ key, value: values[key], tone: tones[key] })),
});

// The recency list, most recently used first. Node ids are the keys, so a node keeps its identity
// when it moves to the front.
const order = (
  keys: string[],
  tones: Partial<Record<string, Tone>> = {},
  pointerTones: { head?: Tone; tail?: Tone } = {},
): LinkedListStructure => {
  const pointers: Pointer[] = [
    { id: 'head', at: keys[0], tone: pointerTones.head },
    { id: 'tail', at: keys[keys.length - 1], tone: pointerTones.tail },
  ];
  return {
    kind: 'linkedList',
    id: 'order',
    label: 'recency (new → old)',
    nodes: keys.map((key) => ({ id: key, value: key, tone: tones[key] })),
    pointers,
  };
};

const lesson: InterviewLesson = {
  kind: 'lesson',
  slug: 'lru-cache',
  title: 'LRU cache, then extend it',
  module: 'practical-coding',
  topic: 'Cache design',
  difficulty: 'medium',
  minutes: 25,
  youllLearn: [
    'Why a cache needs a hash map and a linked list together',
    'How get, put and eviction each stay O(1)',
    'How to bolt on expiry without slowing the hot path',
    'How to add callbacks and peek without breaking recency',
  ],

  problem: {
    statement: [
      'Build an `LRUCache` class, a fixed size store that forgets the entry nobody has used for the longest time. `new LRUCache(capacity)` holds at most `capacity` entries.',
      '`get(key)` returns the stored value, or `undefined` when the key is missing, and counts as a use. `put(key, value)` stores a value and also counts as a use. When a new key would push the cache over `capacity`, evict the least recently used entry first.',
      'Both operations must run in O(1). The interviewer will add requirements once it works.',
    ],
    examples: [
      {
        input: 'cache = new LRUCache(2); put("a", 1); put("b", 2); get("a"); put("c", 3); get("b")',
        output: 'undefined',
        note: 'Reading a made b the oldest, so adding c evicted b.',
      },
      {
        input: 'cache = new LRUCache(2); put("a", 1); put("a", 9); get("a")',
        output: '9',
        note: 'Updating an existing key is not an insert, so nothing is evicted.',
      },
    ],
    constraints: [
      'capacity is a positive whole number.',
      'Keys are strings. Values can be anything, including 0, an empty string and false.',
      'get and put run in O(1).',
    ],
  },

  steps: [
    {
      kind: 'concept',
      title: 'Forget the least recent',
      body: [
        'A cache has room for a few entries. When it is full and a new one arrives, something must go. An LRU cache drops the entry that was **used** longest ago, and both reading and writing count as use.',
        'This cache has capacity 3. Key `c` was used last and `a` first, so `a` is next to go.',
      ],
      leet: { pose: 'idle', says: 'The interviewer will extend this one in three rounds. Clean first, clever later.' },
      scene: {
        structures: [map(['a', 'b', 'c']), order(['c', 'b', 'a'])],
        vars: [{ name: 'capacity', value: 3 }],
        caption: 'The list runs from newest to oldest.',
      },
    },
    {
      kind: 'concept',
      title: 'Naive: scan for the oldest',
      body: [
        'The first idea is to store a last used time beside each entry. To evict, scan every entry and remove the smallest time.',
        'It works, but every put on a full cache looks at all `n` entries. That is O(n) where the question asks for O(1).',
      ],
      scene: {
        structures: [
          {
            kind: 'array',
            id: 'used',
            label: 'last used (tick)',
            indices: false,
            cells: [
              { id: 'a', value: 1, sub: 'a', tone: 'active' },
              { id: 'b', value: 2, sub: 'b', tone: 'compare' },
              { id: 'c', value: 3, sub: 'c', tone: 'compare' },
            ],
            pointers: [{ id: 'scan', at: 2, tone: 'compare' }],
          },
        ],
        vars: [{ name: 'oldest', value: 'a', tone: 'active' }, { name: 'capacity', value: 3 }],
        caption: 'Every eviction walks the whole row.',
      },
    },
    {
      kind: 'concept',
      title: 'A map plus a list',
      body: [
        'Use two structures with one job each. A hash map finds any entry in O(1). A doubly linked list keeps entries in recency order, newest at the head and oldest at the tail.',
        'The tail is always the next eviction, and moving a node to the head is a few pointer changes.',
      ],
      quiz: {
        question: 'Which keys are in the cache at the end?',
        code: `const cache = new LRUCache(2);
cache.put('a', 1);
cache.put('b', 2);
cache.get('a');
cache.put('c', 3);`,
        options: ['a and c', 'b and c', 'a and b'],
        answer: 0,
        explain: 'The get made `a` the newest, so `b` was the least recently used when `c` needed room.',
      },
      scene: {
        structures: [map(['a', 'b', 'c']), order(['c', 'b', 'a'], {}, { head: 'active', tail: 'compare' })],
        vars: [{ name: 'capacity', value: 3 }],
        caption: 'The map finds it. The list orders it.',
      },
    },
    {
      kind: 'concept',
      title: 'get moves to the front',
      body: [
        'Call `get("a")`. The map finds `a` in O(1) and returns 1. Reading is a use, so the node for `a` moves to the head of the list.',
        'The order is now `a`, `c`, `b`, and `b` has become the oldest.',
      ],
      scene: {
        structures: [map(['a', 'b', 'c'], { a: 'active' }), order(['a', 'c', 'b'], { a: 'active' }, { head: 'active', tail: 'compare' })],
        vars: [{ name: 'key', value: 'a' }, { name: 'value', value: 1, tone: 'active' }],
        caption: 'a was used, so it jumps to the head.',
      },
    },
    {
      kind: 'concept',
      title: 'Full: evict the tail',
      body: [
        'Now `put("d", 4)`. The key is new and the cache already holds 3 entries, so one must go.',
        'The tail is `b`. Remove its node from the list and its key from the map, both in O(1).',
      ],
      leet: { pose: 'hint', says: 'To drop the tail you need its key, so each list node stores the key as well as the value.' },
      scene: {
        structures: [map(['a', 'b', 'c'], { b: 'bad' }), order(['a', 'c', 'b'], { b: 'bad' }, { head: 'active', tail: 'bad' })],
        vars: [{ name: 'key', value: 'd' }, { name: 'size', value: 3, tone: 'bad' }, { name: 'capacity', value: 3 }],
        caption: 'Full, so the tail b has to go.',
      },
    },
    {
      kind: 'concept',
      title: 'Insert the new entry',
      body: [
        'With `b` gone there is room. Add `d` to the map and put its node at the head.',
        'The cache holds `d`, `a`, `c` in that order, and the next eviction will be `c`.',
      ],
      scene: {
        structures: [map(['a', 'c', 'd'], { d: 'active' }), order(['d', 'a', 'c'], { d: 'active' }, { head: 'active', tail: 'compare' })],
        vars: [{ name: 'key', value: 'd' }, { name: 'size', value: 3 }, { name: 'capacity', value: 3 }],
        caption: 'b is gone from both. d is the newest.',
      },
    },
    {
      kind: 'concept',
      title: 'put on an existing key',
      body: [
        'A `put` for a key that is already cached is an update, not an insert. Replace the value, move the node to the head, and evict nothing.',
        'Checking the size before checking whether the key exists is the classic bug: it throws out a good entry for no reason.',
      ],
      quiz: {
        question: 'A cache of capacity 2 holds `a` and `b`. What does `put("a", 9)` evict?',
        options: ['Nothing, a is updated and becomes newest', 'b, because the cache is full', 'a, then it is added again'],
        answer: 0,
        explain: 'The key already exists, so the cache does not grow. Only a new key can push something out.',
      },
      scene: {
        structures: [
          map(['a', 'c', 'd'], { c: 'active' }, { a: 1, c: 7, d: 4 }),
          order(['c', 'd', 'a'], { c: 'active' }, { head: 'active', tail: 'compare' }),
        ],
        vars: [{ name: 'key', value: 'c' }, { name: 'size', value: 3 }, { name: 'capacity', value: 3 }],
        caption: 'put("c", 7): new value, new head, nothing evicted.',
      },
    },
    {
      kind: 'challenge',
      title: 'Your turn',
      body: [
        'Build `LRUCache` in three rounds. First O(1) `get` and `put` with eviction, then an expiry time in the options, then an `onEvict` callback and `peek`. Run checks the current part and every earlier one.',
        'Stuck? Ask Leet for a hint.',
      ],
    },
    {
      kind: 'recap',
      title: 'Recap',
      body: ['You built a cache that survived three rounds of requirements. Here is what an interviewer asks next.'],
      takeaways: [
        '**One map, one order.** The hash map finds entries in O(1), and the recency list makes eviction and moves O(1). In JavaScript a `Map` keeps insertion order, so it can be both.',
        '**Every use refreshes.** `get` and `put` both move the entry to the front, and `put` on an existing key never evicts. TTL is a timestamp checked on read, and `peek` skips the move.',
        '**Performance follow-ups.** Why not an array (O(n) scans)? Expired entries sit there until touched, so should a sweep remove them? What changes with threads or several servers, and how much memory does the cache use?',
        '**Error handling follow-ups.** What if capacity is 0 or negative, a stored value is `undefined`, or `onEvict` throws? Validate in the constructor and say what you chose.',
      ],
      complexity: { time: 'O(1) per get and put', space: 'O(capacity)' },
      scene: {
        structures: [map(['a', 'c', 'd']), order(['c', 'd', 'a'], {}, { head: 'active', tail: 'compare' })],
        vars: [{ name: 'size', value: 3, tone: 'good' }, { name: 'capacity', value: 3 }],
        caption: 'Never over capacity, always O(1).',
      },
    },
  ],

  workspace: {
    kind: 'code',
    exports: ['LRUCache'],
    starter: `interface LRUOptions<K, V> {
  ttlMs?: number;                       // part 2
  onEvict?: (key: K, value: V) => void; // part 3
}

class LRUCache<K, V> {
  constructor(capacity: number, options: LRUOptions<K, V> = {}) {
    // Store the settings. Plan how you will find a key fast and know which one is oldest.
  }

  // Return the value, or undefined on a miss. A hit counts as a use.
  get(key: K): V | undefined {
    // Replace this line with your version.
    return undefined;
  }

  // Store or update a value. It counts as a use. Evict the least recently used entry if full.
  put(key: K, value: V): void {
    // Replace this with your version.
  }

  // Part 3: read a value without counting it as a use.
  peek(key: K): V | undefined {
    return undefined;
  }
}
`,
    solution: `interface LRUOptions<K, V> {
  ttlMs?: number;
  onEvict?: (key: K, value: V) => void;
}

interface Entry<V> {
  value: V;
  writtenAt: number;
}

class LRUCache<K, V> {
  // A Map iterates in insertion order, so it doubles as the recency list:
  // oldest entry first, newest last. Delete and set again to move a key to the end.
  private entries = new Map<K, Entry<V>>();

  constructor(private capacity: number, private options: LRUOptions<K, V> = {}) {}

  // Part 2: lazy expiry. An entry is stale ttlMs after it was last written.
  private isExpired(entry: Entry<V>): boolean {
    const ttl = this.options.ttlMs;
    return ttl !== undefined && Date.now() - entry.writtenAt >= ttl;
  }

  get(key: K): V | undefined {
    const entry = this.entries.get(key);
    if (!entry) return undefined;
    if (this.isExpired(entry)) {
      this.entries.delete(key);
      return undefined;
    }
    // A hit is a use: move it to the newest end. Reading does not extend its life.
    this.entries.delete(key);
    this.entries.set(key, entry);
    return entry.value;
  }

  // Part 3: like get, but it neither refreshes recency nor removes anything.
  peek(key: K): V | undefined {
    const entry = this.entries.get(key);
    if (!entry || this.isExpired(entry)) return undefined;
    return entry.value;
  }

  put(key: K, value: V): void {
    if (this.entries.has(key)) {
      // An update is not an insert: remove the old position, nothing is evicted.
      this.entries.delete(key);
    } else if (this.entries.size >= this.capacity) {
      // The first key in iteration order is the least recently used.
      const oldest = this.entries.keys().next().value as K;
      const evicted = this.entries.get(oldest)!;
      this.entries.delete(oldest);
      // Call out after the entry is gone, so the callback sees the cache without it.
      this.options.onEvict?.(oldest, evicted.value);
    }
    this.entries.set(key, { value, writtenAt: Date.now() });
  }
}
`,
    parts: [
      {
        title: 'O(1) get and put',
        brief: [
          'Build `LRUCache(capacity)` with `get(key)` and `put(key, value)`. `get` returns the value, or `undefined` on a miss, and counts as a use. `put` stores or updates a value and counts as a use. A new key that would exceed `capacity` first evicts the least recently used entry. Updating an existing key never evicts. Both operations must be O(1).',
        ],
        tests: [
          {
            name: 'evicts the least recently used entry',
            code: `const cache = new LRUCache(3);
cache.put('a', 1);
cache.put('b', 2);
cache.put('c', 3);
expect(cache.get('a')).toBe(1); // a is now the newest, b the oldest
cache.put('d', 4);
expect(cache.get('b')).toBeUndefined();
expect(cache.get('a')).toBe(1);
expect(cache.get('c')).toBe(3);
expect(cache.get('d')).toBe(4);`,
          },
          {
            name: 'a miss returns undefined',
            code: `const cache = new LRUCache(2);
expect(cache.get('nothing')).toBeUndefined();`,
          },
          {
            name: 'get counts as a use',
            code: `const cache = new LRUCache(2);
cache.put('a', 1);
cache.put('b', 2);
cache.get('a');
cache.put('c', 3);
// Without the refresh, a would be the one evicted.
expect(cache.get('a')).toBe(1);
expect(cache.get('b')).toBeUndefined();`,
          },
          {
            name: 'put on an existing key updates it without evicting',
            code: `const cache = new LRUCache(2);
cache.put('a', 1);
cache.put('b', 2);
cache.put('a', 9);
expect(cache.get('a')).toBe(9);
expect(cache.get('b')).toBe(2);`,
          },
          {
            name: 'put on an existing key makes it the newest',
            code: `const cache = new LRUCache(2);
cache.put('a', 1);
cache.put('b', 2);
cache.put('a', 9);
cache.put('c', 3);
// a was refreshed by the update, so b is the one that goes.
expect(cache.get('b')).toBeUndefined();
expect(cache.get('a')).toBe(9);
expect(cache.get('c')).toBe(3);`,
          },
          {
            name: 'falsy values are real values',
            code: `const cache = new LRUCache(3);
cache.put('zero', 0);
cache.put('empty', '');
cache.put('no', false);
expect(cache.get('zero')).toBe(0);
expect(cache.get('empty')).toBe('');
expect(cache.get('no')).toBe(false);`,
          },
          {
            name: 'a capacity of one keeps only the newest',
            code: `const cache = new LRUCache(1);
cache.put('a', 1);
cache.put('b', 2);
expect(cache.get('a')).toBeUndefined();
expect(cache.get('b')).toBe(2);`,
          },
          {
            name: 'stays fast with a large cache',
            code: `const cache = new LRUCache(3000);
for (let i = 0; i < 3000; i++) cache.put('key' + i, i);
// The fake clock stands still, so read the real one. An O(n) scan per call would be far over budget.
const start = globalThis.performance.now();
for (let i = 3000; i < 30000; i++) {
  cache.put('key' + i, i);
  cache.get('key' + (i - 10));
}
const elapsed = globalThis.performance.now() - start;
expect(cache.get('key' + (30000 - 1))).toBe(30000 - 1);
expect(cache.get('key0')).toBeUndefined();
expect(elapsed).toBeLessThan(200);`,
          },
        ],
      },
      {
        title: 'Entries that expire',
        brief: [
          'Stale data is worse than a miss. `new LRUCache(capacity, { ttlMs })` makes each entry expire `ttlMs` after it was last written by `put`. An expired key behaves as missing: `get` returns `undefined` and drops it. Reading does not extend its life, but a `put` on the same key restarts the clock. Without `ttlMs` nothing expires.',
        ],
        tests: [
          {
            name: 'an entry expires after ttlMs',
            code: `const cache = new LRUCache(2, { ttlMs: 1000 });
cache.put('a', 1);
await clock.tick(999);
expect(cache.get('a')).toBe(1);
await clock.tick(1);
expect(cache.get('a')).toBeUndefined();`,
          },
          {
            name: 'reading does not extend the life',
            code: `const cache = new LRUCache(2, { ttlMs: 1000 });
cache.put('a', 1);
await clock.tick(600);
expect(cache.get('a')).toBe(1);
await clock.tick(400);
// 1000 ms after the write, no matter that it was read at 600.
expect(cache.get('a')).toBeUndefined();`,
          },
          {
            name: 'put restarts the clock',
            code: `const cache = new LRUCache(2, { ttlMs: 1000 });
cache.put('a', 1);
await clock.tick(600);
cache.put('a', 2);
await clock.tick(600);
expect(cache.get('a')).toBe(2);`,
          },
          {
            name: 'without ttlMs nothing expires',
            code: `const cache = new LRUCache(2);
cache.put('a', 1);
await clock.tick(1000000);
expect(cache.get('a')).toBe(1);`,
          },
          {
            name: 'recency still works with a ttl',
            code: `const cache = new LRUCache(2, { ttlMs: 1000 });
cache.put('a', 1);
cache.put('b', 2);
await clock.tick(500);
cache.get('a');
cache.put('c', 3);
expect(cache.get('b')).toBeUndefined();
expect(cache.get('a')).toBe(1);
expect(cache.get('c')).toBe(3);`,
          },
          {
            name: 'an expired key can be put again',
            code: `const cache = new LRUCache(1, { ttlMs: 1000 });
cache.put('a', 1);
await clock.tick(1000);
cache.put('a', 2);
expect(cache.get('a')).toBe(2);
await clock.tick(999);
expect(cache.get('a')).toBe(2);`,
          },
        ],
      },
      {
        title: 'Eviction callback and peek',
        brief: [
          'Add `onEvict(key, value)` to the options. Call it each time the cache pushes out its least recently used entry to make room, after the entry is already removed. It is not called for updates or expiry. Also add `peek(key)`: like `get` but it does not change recency. Like `get`, it returns `undefined` for an expired key.',
        ],
        tests: [
          {
            name: 'onEvict receives the evicted entry',
            code: `const onEvict = spy();
const cache = new LRUCache(1, { onEvict });
cache.put('a', 1);
expect(onEvict).not.toHaveBeenCalled();
cache.put('b', 2);
expect(onEvict).toHaveBeenCalledTimes(1);
expect(onEvict).toHaveBeenCalledWith('a', 1);`,
          },
          {
            name: 'updating a key does not call onEvict',
            code: `const onEvict = spy();
const cache = new LRUCache(1, { onEvict });
cache.put('a', 1);
cache.put('a', 2);
expect(onEvict).not.toHaveBeenCalled();`,
          },
          {
            name: 'peek reads without refreshing',
            code: `const onEvict = spy();
const cache = new LRUCache(2, { onEvict });
cache.put('a', 1);
cache.put('b', 2);
expect(cache.peek('a')).toBe(1);
cache.put('c', 3);
// peek did not count as a use, so a is still the oldest.
expect(onEvict).toHaveBeenCalledWith('a', 1);
expect(cache.get('a')).toBeUndefined();`,
          },
          {
            name: 'peek on a miss is undefined',
            code: `const cache = new LRUCache(2);
expect(cache.peek('nothing')).toBeUndefined();`,
          },
          {
            name: 'peek respects the ttl',
            code: `const cache = new LRUCache(2, { ttlMs: 1000 });
cache.put('a', 1);
expect(cache.peek('a')).toBe(1);
await clock.tick(1000);
expect(cache.peek('a')).toBeUndefined();`,
          },
          {
            name: 'expiry does not call onEvict',
            code: `const onEvict = spy();
const cache = new LRUCache(2, { ttlMs: 1000, onEvict });
cache.put('a', 1);
await clock.tick(1000);
cache.get('a');
expect(onEvict).not.toHaveBeenCalled();`,
          },
          {
            name: 'the evicted key is already gone inside the callback',
            code: `const seen = [];
const cache = new LRUCache(1, { onEvict: (key) => seen.push(cache.peek(key)) });
cache.put('a', 1);
cache.put('b', 2);
expect(seen).toEqual([undefined]);`,
          },
        ],
      },
    ],
    hints: [
      'You need to find a key fast and to know which key is oldest. A Map gives you both if you delete and re-insert a key every time it is used, because it iterates oldest first.',
      'In put, check whether the key already exists before you check the size. Eviction is: take `entries.keys().next().value`, delete it, then call onEvict.',
      'For the ttl, store the write time beside the value and compare it with `Date.now()` when reading. Only put updates the write time. peek is get without the move.',
    ],
  },
};

export default lesson;
