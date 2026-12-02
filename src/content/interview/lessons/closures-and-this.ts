// Interview lesson, code workspace (SPEC 10). Closures and `this`: once, bindTo, memoize.
// Scenes: a hash map is the closure's private scope, an array is the stream of calls, a small
// graph shows what `this` points at. No em or en dashes anywhere in this file.
import type { ArrayStructure, GraphStructure, HashMapStructure, Tone } from '../../schema';
import type { InterviewLesson } from '../../interview-schema';

/** The private variables a wrapper keeps in its closure. */
const scope = (entries: { key: string; value: string | number; tone?: Tone }[], label = 'closure'): HashMapStructure => ({
  kind: 'hashmap',
  id: 'scope',
  label,
  entries,
});

/** The calls made to a wrapper, in order. */
const calls = (cells: { id: string; value: number; tone?: Tone; sub?: string }[], label = 'calls'): ArrayStructure => ({
  kind: 'array',
  id: 'calls',
  label,
  indices: false,
  cells,
});

/** Two call styles and what `this` is in each: a row per style. */
const thisMap = (rows: { call: string; target: string; tone?: Tone; targetTone?: Tone }[], idPrefix = 'r'): GraphStructure => ({
  kind: 'graph',
  id: 'this',
  directed: true,
  nodes: rows.flatMap((r, i) => [
    { id: idPrefix + i + 'c', value: r.call, at: [0, i] as [number, number], tone: r.tone },
    { id: idPrefix + i + 't', value: r.target, at: [2, i] as [number, number], tone: r.targetTone },
  ]),
  edges: rows.map((r, i) => ({ from: idPrefix + i + 'c', to: idPrefix + i + 't', label: 'this', tone: r.targetTone })),
});

const lesson: InterviewLesson = {
  kind: 'lesson',
  slug: 'closures-and-this',
  title: 'Closures and this',
  module: 'async-javascript',
  topic: 'Closures and this',
  difficulty: 'medium',
  minutes: 20,
  youllLearn: [
    'How a closure keeps private state alive',
    'Why a var loop with timers prints the same number',
    'What decides this, and how arrows and bind change it',
    'How to build once, bindTo and memoize on top of it',
  ],

  problem: {
    statement: [
      'Write `once(fn)`. It returns a wrapper function. The first time the wrapper is called it runs `fn`, remembers what `fn` returned and returns it. Every later call returns that remembered value and does not run `fn` again.',
      'The wrapper must call `fn` with the same `this` and the same arguments it received, so it works on object methods too. Think of an `init()` that must open one database connection, however many places call it.',
    ],
    examples: [
      {
        input: 'const init = once((x) => x * 2); init(3); init(9)',
        output: '6, then 6',
        note: 'The function ran once. The second argument was ignored.',
      },
      {
        input: 'const bank = { fee: 5, charge: once(function (n) { return n + this.fee; }) }; bank.charge(10)',
        output: '15',
        note: 'this is bank, because of the dot in the call.',
      },
    ],
    constraints: ['fn may return any value, including 0 or undefined', 'Each wrapper keeps its own state', 'Do not store state in a global variable'],
  },

  steps: [
    {
      kind: 'concept',
      title: 'A function keeps its scope',
      body: [
        'A function remembers the variables around the place it was written, even after the outer function has returned. That memory is a closure.',
        'Here `makeCounter` returned an inner function. The variable `count` stays alive inside it, private to that one counter.',
      ],
      leet: { pose: 'idle', says: 'A closure is a function carrying a small backpack of variables.' },
      scene: {
        structures: [
          scope([{ key: 'count', value: 2, tone: 'active' }], 'counter scope'),
          calls([{ id: 'r1', value: 1, tone: 'visited', sub: 'inc' }, { id: 'r2', value: 2, tone: 'active', sub: 'inc' }], 'results'),
        ],
        caption: 'count outlives makeCounter()',
      },
    },
    {
      kind: 'concept',
      title: 'Loop timers print 3 3 3',
      body: [
        'A closure captures a variable, not a copy of its value. With `var`, a loop has one `i` shared by every pass, and the timers fire after the loop has finished.',
        'Declare it with `let` instead and each pass gets its own fresh `i`.',
      ],
      quiz: {
        question: 'What does this code print?',
        code: `for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 0);
}`,
        options: ['0 1 2', '3 3 3', '2 2 2'],
        answer: 1,
        explain: 'One shared i. The loop ends with i at 3 before any timer runs, so every callback reads 3. With let, each pass has its own i and it prints 0 1 2.',
      },
      scene: {
        structures: [
          {
            kind: 'array',
            id: 'timers',
            label: 'timer callbacks',
            cells: [
              { id: 'cb0', value: 'cb0', tone: 'compare' },
              { id: 'cb1', value: 'cb1', tone: 'compare' },
              { id: 'cb2', value: 'cb2', tone: 'compare' },
            ],
          },
          { kind: 'hashmap', id: 'shared', label: 'one shared i', entries: [{ key: 'i', value: 3, tone: 'active' }] },
        ],
        caption: 'All three read the same variable',
      },
    },
    {
      kind: 'concept',
      title: 'Who is this?',
      body: [
        '`this` is decided by how a function is called, not where it is written. In `user.hi()` the dot makes `this` the user.',
        'Copy the method with `const f = user.hi` and call `f()`: there is no dot, so `this` is no longer the user.',
      ],
      leet: { pose: 'hint', says: 'Look left of the dot at the call site. That is usually this.' },
      quiz: {
        question: 'Does `f()` print "hi Ada"?',
        code: `const user = {
  name: 'Ada',
  hi() { return 'hi ' + this.name; },
};
const f = user.hi;
console.log(f());`,
        options: ['Yes, it prints hi Ada', 'No, this is not user any more'],
        answer: 1,
        explain: 'Called with no dot, this is not user. In strict mode it is undefined and the line throws; in sloppy mode it is the global object and prints hi undefined.',
      },
      scene: {
        structures: [
          thisMap([
            { call: 'u.hi', target: 'USER', tone: 'good', targetTone: 'good' },
            { call: 'f()', target: 'NONE', tone: 'bad', targetTone: 'bad' },
          ]),
        ],
        vars: [
          { name: 'user.hi()', value: 'hi Ada' },
          { name: 'f()', value: 'lost this', tone: 'bad' },
        ],
        caption: 'The call decides this, not the method',
      },
    },
    {
      kind: 'concept',
      title: 'Arrows and bind pin this',
      body: [
        'An arrow function has no `this` of its own. It uses the `this` of the place where it was written, so a callback written inside a method keeps that method\'s `this`.',
        '`bind` makes a copy of a function with `this` fixed for good. Use either when you hand a method over as a callback.',
      ],
      scene: {
        structures: [
          thisMap([
            { call: '=>', target: 'USER', tone: 'active', targetTone: 'good' },
            { call: 'bind', target: 'USER', tone: 'active', targetTone: 'good' },
          ]),
        ],
        caption: 'Both choose this ahead of the call',
      },
    },
    {
      kind: 'concept',
      title: 'once: a flag in the closure',
      body: [
        'To run a function only once, the wrapper needs memory: a flag that says whether it has run, and the result. Both live in the closure, so every wrapper gets its own.',
        'We will follow `once((x) => x * 2)` through two calls, `init(3)` and `init(9)`.',
      ],
      scene: {
        structures: [
          scope([{ key: 'done', value: 'no', tone: 'active' }, { key: 'result', value: '-' }], 'once scope'),
          calls([{ id: 'c1', value: 3, sub: 'call 1' }, { id: 'c2', value: 9, sub: 'call 2' }]),
        ],
        caption: 'Nothing has run yet',
      },
    },
    {
      kind: 'concept',
      title: 'First call runs the function',
      body: [
        'On the first call the flag is off. The wrapper runs `fn`, stores the result, turns the flag on and returns it.',
        'It calls `fn.apply(this, args)` so the `this` and the arguments travel along unchanged.',
      ],
      scene: {
        structures: [
          scope([{ key: 'done', value: 'yes', tone: 'good' }, { key: 'result', value: 6, tone: 'good' }], 'once scope'),
          calls([{ id: 'c1', value: 3, tone: 'active', sub: 'call 1' }, { id: 'c2', value: 9, sub: 'call 2' }]),
        ],
        vars: [{ name: 'returns', value: 6 }],
        caption: 'fn(3) ran and 6 was stored',
      },
    },
    {
      kind: 'concept',
      title: 'Later calls skip the work',
      body: [
        'The flag is already on, so the wrapper skips `fn` and returns the stored 6. The 9 is ignored and `fn` has run exactly once.',
        'Check the flag, not the result. A stored result of 0 or undefined would look empty and run `fn` again.',
      ],
      scene: {
        structures: [
          scope([{ key: 'done', value: 'yes', tone: 'compare' }, { key: 'result', value: 6, tone: 'compare' }], 'once scope'),
          calls([{ id: 'c1', value: 3, tone: 'visited', sub: 'call 1' }, { id: 'c2', value: 9, tone: 'muted', sub: 'call 2' }]),
        ],
        vars: [{ name: 'returns', value: 6 }],
        caption: 'The 9 never reaches fn',
      },
    },
    {
      kind: 'concept',
      title: 'memoize: a cache in the closure',
      body: [
        '`memoize` is `once` with a table. The closure holds a cache from key to result. A known key returns the stored value. A new key runs `fn` and stores what it returns.',
        'Ask the cache with `has`, not with truthiness, so a result of 0 still counts as cached.',
      ],
      scene: {
        structures: [
          scope([{ key: '2', value: 4, tone: 'good' }, { key: '3', value: 9 }], 'cache'),
          calls([{ id: 'm1', value: 2, tone: 'visited' }, { id: 'm2', value: 3, tone: 'visited' }, { id: 'm3', value: 2, tone: 'good', sub: 'hit' }]),
        ],
        vars: [{ name: 'fnRuns', value: 2 }],
        caption: 'The second 2 comes from the cache',
      },
    },
    {
      kind: 'challenge',
      title: 'Build once, bindTo, memoize',
      body: ['Write `once` first, then extend the same file as the interviewer adds `bindTo` and `memoize`. Pass `this` through, and keep each wrapper\'s state private.'],
      leet: { pose: 'hint', says: 'Return a regular function, not an arrow, so it can see its own this.' },
    },
    {
      kind: 'recap',
      title: 'Recap',
      body: ['A closure is private memory that lives as long as the function does. `this` is set by the call, unless you pin it.'],
      takeaways: [
        'A closure captures **variables**, not values: one `var` is shared, a `let` per pass is not.',
        '`this` comes from the **call site**. Arrows and `bind` pin it ahead of time.',
        'Wrappers keep state in the closure and pass `this` and arguments with `apply`.',
        'Test `has` or a flag, never the cached value itself.',
      ],
      complexity: { time: 'O(1) per call', space: 'O(k) for k cached keys' },
      scene: {
        structures: [
          scope([{ key: '2', value: 4, tone: 'good' }, { key: '3', value: 9, tone: 'good' }], 'cache'),
          calls([{ id: 'm1', value: 2, tone: 'good' }, { id: 'm2', value: 3, tone: 'good' }, { id: 'm3', value: 2, tone: 'good' }]),
        ],
        caption: 'Private state, set up once',
      },
    },
  ],

  workspace: {
    kind: 'code',
    exports: ['once', 'bindTo', 'memoize'],
    starter: `// Run fn on the first call only. Later calls return the first result. Keep this and arguments.
function once(fn: (...args: any[]) => any): (...args: any[]) => any {
  // Replace this line with your version.
  return fn;
}

// Return a function that calls fn with this set to thisArg, preset arguments first.
function bindTo(fn: (...args: any[]) => any, thisArg: any, ...preset: any[]): (...args: any[]) => any {
  return fn;
}

// Cache results by key. The key is the first argument, or resolver(...args) when given.
function memoize(fn: (...args: any[]) => any, resolver?: (...args: any[]) => unknown): (...args: any[]) => any {
  return fn;
}
`,
    solution: `// Run fn on the first call only. Later calls return the first result. Keep this and arguments.
function once(fn: (...args: any[]) => any): (...args: any[]) => any {
  let called = false;
  let result: any;
  return function (this: any, ...args: any[]) {
    if (!called) {
      called = true;
      result = fn.apply(this, args);
    }
    return result;
  };
}

// Return a function that calls fn with this set to thisArg, preset arguments first.
function bindTo(fn: (...args: any[]) => any, thisArg: any, ...preset: any[]): (...args: any[]) => any {
  return function (...args: any[]) {
    return fn.apply(thisArg, [...preset, ...args]);
  };
}

// Cache results by key. The key is the first argument, or resolver(...args) when given.
function memoize(fn: (...args: any[]) => any, resolver?: (...args: any[]) => unknown): (...args: any[]) => any {
  const cache = new Map<unknown, any>();
  return function (this: any, ...args: any[]) {
    const key = resolver ? resolver.apply(this, args) : args[0];
    if (cache.has(key)) return cache.get(key);
    const value = fn.apply(this, args);
    cache.set(key, value);
    return value;
  };
}
`,
    parts: [
      {
        title: 'once',
        brief: [
          '`once(fn)` returns a wrapper. The first call runs `fn` with the same `this` and arguments, remembers what it returned and returns it. Every later call returns that remembered value without running `fn`, even when `fn` returned 0 or undefined, and whatever arguments the later call has.',
        ],
        tests: [
          {
            name: 'runs once and keeps the first result',
            code: `const fn = spy((x) => x * 2);
const init = once(fn);
expect(init(3)).toBe(6);
expect(init(9)).toBe(6);
expect(fn.callCount).toBe(1);`,
          },
          {
            name: 'passes this and every argument',
            code: `const bank = {
  fee: 5,
  charge: once(function (amount, tip) {
    return amount + tip + this.fee;
  }),
};
expect(bank.charge(10, 2)).toBe(17);`,
          },
          {
            name: 'remembers a result of 0',
            code: `const fn = spy(() => 0);
const wrapped = once(fn);
wrapped();
expect(wrapped()).toBe(0);
// A check like if (result) would run fn again here.
expect(fn.callCount).toBe(1);`,
          },
          {
            name: 'counts a call that returned undefined',
            code: `const fn = spy();
const wrapped = once(fn);
wrapped();
wrapped();
expect(fn.callCount).toBe(1);`,
          },
          {
            name: 'gives each wrapper its own state',
            code: `const a = spy(() => 'a');
const b = spy(() => 'b');
const onceA = once(a);
const onceB = once(b);
onceA();
expect(onceB()).toBe('b');
expect(b.callCount).toBe(1);`,
          },
          {
            name: 'does not run fn before it is called',
            code: `const fn = spy(() => 1);
once(fn);
expect(fn.callCount).toBe(0);`,
          },
        ],
      },
      {
        title: 'bindTo with preset arguments',
        brief: [
          '`bindTo(fn, thisArg, ...preset)` returns a function that calls `fn` with `this` set to `thisArg`, whatever `this` the returned function gets. Preset arguments come first, then the arguments of each call. Do not use `Function.prototype.bind`. `call` and `apply` are fine.',
        ],
        tests: [
          {
            name: 'fixes this for a detached method',
            code: `const user = { name: 'Ada', hi() { return 'hi ' + this.name; } };
const detached = bindTo(user.hi, user);
expect(detached()).toBe('hi Ada');`,
          },
          {
            name: 'puts preset arguments before call arguments',
            code: `const list = bindTo(function (a, b, c) { return [a, b, c]; }, null, 1, 2);
expect(list(3)).toEqual([1, 2, 3]);`,
          },
          {
            name: 'ignores the this of the call site',
            code: `const user = { name: 'Ada' };
const hi = bindTo(function () { return 'hi ' + this.name; }, user);
const other = { name: 'Bo', hi };
expect(other.hi()).toBe('hi Ada');`,
          },
          {
            name: 'keeps presets clean between calls',
            code: `const list = bindTo(function (...all) { return all; }, null, 'p');
expect(list('x')).toEqual(['p', 'x']);
// A second call must not see the first call's arguments.
expect(list('y')).toEqual(['p', 'y']);`,
          },
          {
            name: 'returns what fn returns',
            code: `const add = bindTo((a, b) => a + b, null, 40);
expect(add(2)).toBe(42);`,
          },
        ],
      },
      {
        title: 'memoize with a resolver',
        brief: [
          '`memoize(fn, resolver)` caches results by key. The key is the first argument, or `resolver(...args)` when a resolver is given. Keys are compared as they are, so 1 and "1" differ. A cached result may be 0, undefined or false. `fn` still gets `this` and all the arguments.',
        ],
        tests: [
          {
            name: 'runs fn once per key',
            code: `const fn = spy((x) => x * x);
const square = memoize(fn);
expect(square(3)).toBe(9);
expect(square(3)).toBe(9);
expect(square(4)).toBe(16);
expect(fn.callCount).toBe(2);`,
          },
          {
            name: 'caches a result of 0',
            code: `const fn = spy(() => 0);
const zero = memoize(fn);
zero('k');
zero('k');
// A check like if (cache[key]) would run fn twice.
expect(fn.callCount).toBe(1);`,
          },
          {
            name: 'tells 1 and the string 1 apart',
            code: `const fn = spy((x) => typeof x);
const kind = memoize(fn);
expect(kind(1)).toBe('number');
expect(kind('1')).toBe('string');`,
          },
          {
            name: 'builds the key with the resolver',
            code: `const fn = spy((a, b) => a + b);
const add = memoize(fn, (a, b) => a + ':' + b);
expect(add(1, 2)).toBe(3);
expect(add(1, 3)).toBe(4);
expect(add(1, 2)).toBe(3);
expect(fn.callCount).toBe(2);`,
          },
          {
            name: 'gives the resolver the call arguments',
            code: `const resolver = spy((a) => a);
const wrapped = memoize((a) => a, resolver);
wrapped(7, 'extra');
expect(resolver.calls[0]).toEqual([7, 'extra']);`,
          },
          {
            name: 'passes this to fn',
            code: `const shop = { rate: 10, price: memoize(function (n) { return n * this.rate; }) };
expect(shop.price(2)).toBe(20);`,
          },
          {
            name: 'gives each memoized function its own cache',
            code: `const double = memoize((x) => x * 2);
const triple = memoize((x) => x * 3);
expect(double(2)).toBe(4);
expect(triple(2)).toBe(6);`,
          },
        ],
      },
    ],
    hints: [
      'Each helper returns a regular function. Anything it needs to remember, a flag or a cache, is a variable declared just outside that returned function.',
      'Use `fn.apply(this, args)` inside a regular function so the caller\'s `this` and every argument reach `fn`. An arrow function would lose the caller\'s `this`.',
      'For `memoize`, a `Map` keeps keys as they are, and `cache.has(key)` is the right question, not `if (cache.get(key))`.',
    ],
  },
};

export default lesson;
