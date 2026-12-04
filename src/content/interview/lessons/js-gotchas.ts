// Interview lesson, code workspace (SPEC 10). JavaScript gotchas: typeOf and deepClone.
// Scenes: hash maps as lookup tables (typeof, coercion, hoisting), arrays for the (value, index)
// pairs of map(parseInt), a queue of timer callbacks reading one shared i, a small graph for what
// `this` points at, and a graph of two boxes sharing one nested object.
// No em or en dashes anywhere in this file.
import type { ArrayStructure, GraphStructure, HashMapStructure, QueueStructure, Tone } from '../../schema';
import type { InterviewLesson } from '../../interview-schema';

/** A lookup table of expressions and what they give. */
const table = (id: string, label: string, entries: { key: string; value: string | number; tone?: Tone }[]): HashMapStructure => ({
  kind: 'hashmap',
  id,
  label,
  entries,
});

/** What `this` is for each way of calling: a row per call. */
const thisMap = (rows: { call: string; target: string; tone?: Tone; targetTone?: Tone }[]): GraphStructure => ({
  kind: 'graph',
  id: 'this',
  directed: true,
  nodes: rows.flatMap((r, i) => [
    { id: 'r' + i + 'c', value: r.call, at: [0, i] as [number, number], tone: r.tone },
    { id: 'r' + i + 't', value: r.target, at: [2, i] as [number, number], tone: r.targetTone },
  ]),
  edges: rows.map((r, i) => ({ from: 'r' + i + 'c', to: 'r' + i + 't', label: 'this', tone: r.targetTone })),
});

/** Two variables pointing at one nested object. `fixed` gives the copy its own nested object. */
const boxes = (aTone: Tone, bTone: Tone, nestTone: Tone, fixed = false): GraphStructure => ({
  kind: 'graph',
  id: 'boxes',
  directed: true,
  nodes: [
    { id: 'a', value: 'A', at: [0, 0], tone: aTone },
    { id: 'b', value: 'B', at: [2, 0], tone: bTone },
    { id: 'n', value: fixed ? 'N1' : 'N', at: [0, 2], tone: nestTone },
    ...(fixed ? [{ id: 'm', value: 'N2', at: [2, 2] as [number, number], tone: 'good' as Tone }] : []),
  ],
  edges: [
    { from: 'a', to: 'n', tone: nestTone },
    { from: 'b', to: fixed ? 'm' : 'n', tone: fixed ? 'good' : nestTone },
  ],
});

/** The pairs map hands to its callback, and what parseInt makes of each. */
const pairs = (tones: [Tone, Tone, Tone] = ['idle', 'idle', 'idle']): ArrayStructure => ({
  kind: 'array',
  id: 'pairs',
  label: 'value, index',
  indices: false,
  cells: [
    { id: 'p0', value: '1,0', tone: tones[0], sub: 'base 0' },
    { id: 'p1', value: '2,1', tone: tones[1], sub: 'base 1' },
    { id: 'p2', value: '3,2', tone: tones[2], sub: 'base 2' },
  ],
});

const parsed = (tones: [Tone, Tone, Tone]): ArrayStructure => ({
  kind: 'array',
  id: 'out',
  label: 'parseInt gives',
  indices: false,
  cells: [
    { id: 'o0', value: 1, tone: tones[0] },
    { id: 'o1', value: 'NaN', tone: tones[1] },
    { id: 'o2', value: 'NaN', tone: tones[2] },
  ],
});

/** Timer callbacks waiting in the queue, each remembering which variable it reads. */
const timers = (tone: Tone, subs: [string, string, string]): QueueStructure => ({
  kind: 'queue',
  id: 'timers',
  label: 'timer callbacks',
  items: [
    { id: 'cb0', value: 'cb0', tone, sub: subs[0] },
    { id: 'cb1', value: 'cb1', tone, sub: subs[1] },
    { id: 'cb2', value: 'cb2', tone, sub: subs[2] },
  ],
});

const lesson: InterviewLesson = {
  kind: 'lesson',
  slug: 'js-gotchas',
  title: 'JavaScript gotchas',
  module: 'react-js-fundamentals',
  topic: 'JavaScript edge cases',
  difficulty: 'medium',
  minutes: 25,
  youllLearn: [
    'What typeof, NaN and == really do with odd values',
    'Why map(parseInt) breaks and a var loop prints one number',
    'How hoisting, the temporal dead zone and this behave',
    'Why a spread copy is shallow, and how to write deepClone',
  ],

  problem: {
    statement: [
      'Write `typeOf(value)`, a version of `typeof` that does not lie. It returns one lowercase word naming the kind of value: `"null"`, `"undefined"`, `"nan"`, `"number"`, `"string"`, `"boolean"`, `"bigint"`, `"symbol"`, `"function"`, `"array"`, `"date"`, `"map"`, `"set"` or `"object"`.',
      'The built-in `typeof` calls null, arrays, dates, maps and sets all `"object"`, and calls NaN a `"number"`. Your function should tell them apart, and keep `"object"` for plain objects and class instances.',
    ],
    examples: [
      { input: 'typeOf(null)', output: '"null"', note: 'typeof null is "object", a mistake from 1995 that can never be fixed.' },
      { input: 'typeOf([1, 2])', output: '"array"' },
      { input: 'typeOf(NaN)', output: '"nan"', note: 'Infinity stays "number".' },
    ],
    constraints: ['Never throw, whatever the value', 'Do not use external libraries', 'A class instance counts as "object"'],
  },

  steps: [
    {
      kind: 'concept',
      title: 'typeof lies about null',
      body: [
        '`typeof` answers with one of eight words, and a few answers surprise people. `typeof null` is `"object"`, an old bug kept for compatibility. Arrays are `"object"` too, so use `Array.isArray`. `typeof NaN` is `"number"`.',
        'The safe null check is `value === null`.',
      ],
      leet: { pose: 'hint', says: 'typeof null is object. Learn that one by heart, it is on every theory quiz.' },
      scene: {
        structures: [
          table('typeof', 'typeof gives', [
            { key: 'null', value: 'object', tone: 'bad' },
            { key: '[]', value: 'object', tone: 'bad' },
            { key: 'NaN', value: 'number', tone: 'bad' },
            { key: 'fn', value: 'function' },
          ]),
        ],
        caption: 'Three of these are not what you expect',
      },
    },
    {
      kind: 'concept',
      title: 'NaN is not equal to itself',
      body: [
        '`NaN` is the only value that is not `===` to itself, so `x === NaN` is always false. Test for it with `Number.isNaN(x)`.',
        'The old global `isNaN` first converts its argument to a number, so `isNaN("abc")` is true. `Number.isNaN("abc")` is false, because the string is not the value NaN.',
      ],
      scene: {
        structures: [
          table('isnan', 'isNaN(x)', [
            { key: '"a"', value: 'true', tone: 'bad' },
            { key: 'NaN', value: 'true', tone: 'good' },
          ]),
          table('numisnan', 'Number.isNaN(x)', [
            { key: '"a"', value: 'false', tone: 'good' },
            { key: 'NaN', value: 'true', tone: 'good' },
          ]),
        ],
        vars: [{ name: 'NaN === NaN', value: 'false', tone: 'bad' }],
        caption: 'Only Number.isNaN asks the right question',
      },
    },
    {
      kind: 'concept',
      title: 'Loose equality converts first',
      body: [
        '`==` converts the two sides to a common type before comparing, `===` never converts. `0 == ""` and `0 == "0"` are both true, yet `"0" == ""` is false, so `==` is not transitive.',
        '`null == undefined` is true and neither equals anything else. Use `===`, and `x == null` only to test null or undefined together.',
      ],
      scene: {
        structures: [
          {
            kind: 'graph',
            id: 'loose',
            label: 'a == b',
            nodes: [
              { id: 'zero', value: '0', at: [1, 0], tone: 'active' },
              { id: 'str0', value: '"0"', at: [0, 2], tone: 'compare' },
              { id: 'empty', value: '""', at: [2, 2], tone: 'compare' },
            ],
            edges: [
              { from: 'zero', to: 'str0', label: 'true', tone: 'active' },
              { from: 'zero', to: 'empty', label: 'true', tone: 'active' },
              { from: 'str0', to: 'empty', label: 'false', tone: 'bad' },
            ],
          },
        ],
        vars: [
          { name: 'null == undefined', value: 'true', tone: 'compare' },
          { name: 'null == 0', value: 'false', tone: 'compare' },
        ],
        caption: '0 equals both, but they do not equal each other',
      },
    },
    {
      kind: 'concept',
      title: 'map(parseInt) passes the index',
      body: [
        '`map` calls its callback with `(value, index, array)`. `parseInt` takes `(string, radix)`, where the radix is the number base to read the text in, and 0 means base 10.',
        'So `map(parseInt)` quietly hands each index to `parseInt` as its second argument. Pass `Number`, or write `(s) => parseInt(s, 10)`, to be safe.'
      ],
      quiz: {
        question: 'What does this log?',
        code: `console.log(['1', '2', '3'].map(parseInt));`,
        options: ['[ 1, 2, 3 ]', '[ 1, NaN, NaN ]', '[ 1, 2, NaN ]'],
        answer: 1,
        explain: 'The index is passed as the radix. Radix 0 reads base 10, radix 1 is invalid so it gives NaN, and "3" is not a base 2 digit, so NaN again.',
        verify: 'logs',
      },
      scene: {
        structures: [pairs(['active', 'bad', 'bad']), parsed(['good', 'bad', 'bad'])],
        caption: 'The index sneaks in as the radix',
      },
    },
    {
      kind: 'concept',
      title: 'Hoisting and the dead zone',
      body: [
        'Declarations are hoisted, but not alike. A `var` exists from the top of its function, holding `undefined`. A function declaration is hoisted whole, so you can call it early.',
        '`let` and `const` are hoisted too, but sit in the temporal dead zone until their line runs. Reading them early throws a `ReferenceError`.',
      ],
      scene: {
        structures: [
          table('hoist', 'used before its line', [
            { key: 'var', value: 'undef', tone: 'active' },
            { key: 'fn', value: 'works', tone: 'active' },
            { key: 'let', value: 'throws', tone: 'bad' },
            { key: 'const', value: 'throws', tone: 'bad' },
          ]),
        ],
        caption: 'Same hoisting, different starting values',
      },
    },
    {
      kind: 'concept',
      title: 'var and let in loops',
      body: [
        '`var` belongs to the whole function, so a loop has a single `i` that every pass updates. Timer callbacks run later, after the loop has finished.',
        '`let` is scoped to the block and makes a fresh binding for each pass. Before `let`, people wrapped the body in an immediately invoked function to get the same effect.'
      ],
      quiz: {
        question: 'What does this log?',
        code: `for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 0);
}
for (let j = 0; j < 3; j++) {
  setTimeout(() => console.log(j), 0);
}`,
        options: ['0, 1, 2, 0, 1, 2', '3, 3, 3, 0, 1, 2', '3, 3, 3, 3, 3, 3'],
        answer: 1,
        explain: 'The var loop leaves its one i at 3 before any timer fires, so those three print 3. Each let pass has its own j, and the timers fire in order, giving 0, 1, 2.',
        verify: 'logs',
      },
      scene: {
        structures: [
          timers('compare', ['reads i', 'reads i', 'reads i']),
          table('shared', 'one shared i', [{ key: 'i', value: 3, tone: 'bad' }]),
        ],
        caption: 'Three callbacks, one variable',
      },
    },
    {
      kind: 'concept',
      title: 'this belongs to the call',
      body: [
        'A regular function gets `this` from how it is called. `obj.f()` makes it `obj`, but a bare `f()` loses it: `undefined` in strict mode, the global object otherwise.',
        'An arrow function has no `this` and uses the one where it was written. That is handy in a callback, but an arrow as an object method does not see the object.',
      ],
      leet: { pose: 'idle', says: 'Look left of the dot at the call. A regular function takes this from there.' },
      scene: {
        structures: [
          thisMap([
            { call: 'o.f', target: 'OBJ', tone: 'good', targetTone: 'good' },
            { call: 'f()', target: 'LOST', tone: 'bad', targetTone: 'bad' },
            { call: '=>', target: 'OUT', tone: 'active', targetTone: 'active' },
          ]),
        ],
        caption: 'The call decides, unless it is an arrow',
      },
    },
    {
      kind: 'concept',
      title: 'Copies are shallow by default',
      body: [
        'Spread, `Object.assign` and `slice` copy only the top level. Nested objects are shared, so changing `b.n.x` also changes `a.n.x`. Function arguments work the same way: a function that mutates its parameter mutates the caller\'s object.',
        '`structuredClone` makes a true deep copy, but it throws on functions. Without it you write your own `deepClone`.',
      ],
      leet: { pose: 'hint', says: 'A copy is only as deep as you made it. Check for objects inside objects.' },
      scene: {
        structures: [boxes('compare', 'compare', 'bad')],
        vars: [{ name: 'b.n.x = 9', value: 'A sees 9', tone: 'bad' }],
        caption: 'Two copies, one shared nested object',
        leet: { pose: 'oops', at: 'boxes/n' },
      },
    },
    {
      kind: 'challenge',
      title: 'Build typeOf and deepClone',
      body: ['Write `typeOf` first: the precise name for any value. Then `deepClone`, as the interviewer asks for nested objects, then dates, maps, sets and circular references. Do not mutate the input.'],
      leet: { pose: 'hint', says: 'Check null before anything else. For circular data, remember what you already cloned.' },
    },
    {
      kind: 'recap',
      title: 'Recap',
      body: ['Most gotchas come from implicit conversion or from sharing. Learn the surprising answers, then reach for the strict tool.'],
      takeaways: [
        '`typeof null` is `"object"`, and NaN is a number that is not equal to itself. Use `=== null` and `Number.isNaN`.',
        '`==` converts first and is not transitive. Prefer `===`.',
        '`map(parseInt)` passes the index as radix. `var` loops share one `i`, `let` does not.',
        '`let` and `const` are hoisted into the dead zone. `this` comes from the call, except in arrows.',
        'Spread copies are shallow. A deep copy needs recursion and a memory of what it has cloned.',
      ],
      complexity: { time: 'O(1) for typeOf, O(n) for deepClone', space: 'O(n) for the copy and its seen map' },
      scene: {
        structures: [boxes('good', 'good', 'good', true)],
        vars: [
          { name: 'null', value: '=== null', tone: 'good' },
          { name: 'NaN', value: 'Number.isNaN', tone: 'good' },
          { name: 'equality', value: '===', tone: 'good' },
          { name: 'loops', value: 'let', tone: 'good' },
        ],
        caption: 'Strict checks, and a copy that shares nothing',
      },
    },
  ],

  workspace: {
    kind: 'code',
    exports: ['typeOf', 'deepClone'],
    starter: `// Name the kind of a value: 'null', 'undefined', 'nan', 'number', 'string', 'boolean', 'bigint',
// 'symbol', 'function', 'array', 'date', 'map', 'set' or 'object'.
function typeOf(value: any): string {
  // Replace this line with your version. typeof alone is wrong for several kinds.
  return typeof value;
}

// Return a copy that shares no nested object with the input. Never change the input.
function deepClone(value: any): any {
  return value;
}
`,
    solution: `// Name the kind of a value: 'null', 'undefined', 'nan', 'number', 'string', 'boolean', 'bigint',
// 'symbol', 'function', 'array', 'date', 'map', 'set' or 'object'.
function typeOf(value: any): string {
  if (value === null) return 'null';
  if (typeof value === 'number') return Number.isNaN(value) ? 'nan' : 'number';
  if (Array.isArray(value)) return 'array';
  if (value instanceof Date) return 'date';
  if (value instanceof Map) return 'map';
  if (value instanceof Set) return 'set';
  return typeof value;
}

// Return a copy that shares no nested object with the input. Never change the input.
function deepClone(value: any, seen: Map<any, any> = new Map()): any {
  if (value === null || typeof value !== 'object') return value;
  if (seen.has(value)) return seen.get(value);
  if (value instanceof Date) return new Date(value.getTime());
  if (value instanceof Map) {
    const copy = new Map();
    seen.set(value, copy);
    value.forEach((v, k) => copy.set(k, deepClone(v, seen)));
    return copy;
  }
  if (value instanceof Set) {
    const copy = new Set();
    seen.set(value, copy);
    value.forEach((v) => copy.add(deepClone(v, seen)));
    return copy;
  }
  if (Array.isArray(value)) {
    const copy: any[] = [];
    seen.set(value, copy);
    value.forEach((v, i) => {
      copy[i] = deepClone(v, seen);
    });
    return copy;
  }
  const copy: any = {};
  seen.set(value, copy);
  for (const key of Object.keys(value)) copy[key] = deepClone(value[key], seen);
  return copy;
}
`,
    parts: [
      {
        title: 'typeOf',
        brief: [
          '`typeOf(value)` returns one lowercase word: "null", "undefined", "nan", "number", "string", "boolean", "bigint", "symbol", "function", "array", "date", "map", "set" or "object". Unlike `typeof`, null is "null", NaN is "nan" (Infinity is still "number"), and arrays, dates, maps and sets get their own names. Plain objects and class instances are "object". It never throws.',
        ],
        tests: [
          {
            name: 'calls null null, not object',
            code: `expect(typeOf(null)).toBe('null');
expect(typeOf({})).toBe('object');`,
          },
          {
            name: 'tells NaN apart from numbers',
            code: `expect(typeOf(NaN)).toBe('nan');
expect(typeOf(0)).toBe('number');
expect(typeOf(-1.5)).toBe('number');
expect(typeOf(Infinity)).toBe('number');`,
          },
          {
            name: 'tells an array from an object',
            code: `expect(typeOf([])).toBe('array');
expect(typeOf([1, 2])).toBe('array');
expect(typeOf({ length: 0 })).toBe('object');`,
          },
          {
            name: 'names date, map and set',
            code: `expect(typeOf(new Date(2020, 0, 1))).toBe('date');
expect(typeOf(new Map())).toBe('map');
expect(typeOf(new Set())).toBe('set');`,
          },
          {
            name: 'names the simple kinds',
            code: `expect(typeOf(undefined)).toBe('undefined');
expect(typeOf('hi')).toBe('string');
expect(typeOf(true)).toBe('boolean');
expect(typeOf(10n)).toBe('bigint');
expect(typeOf(Symbol('s'))).toBe('symbol');`,
          },
          {
            name: 'calls functions and classes function',
            code: `class Box {}
expect(typeOf(() => 1)).toBe('function');
expect(typeOf(Box)).toBe('function');`,
          },
          {
            name: 'keeps class instances as object',
            code: `class Box {}
expect(typeOf(new Box())).toBe('object');
expect(typeOf(Object.create(null))).toBe('object');`,
          },
        ],
      },
      {
        title: 'deepClone plain data',
        brief: [
          '`deepClone(value)` returns a copy of a primitive, array or plain object that shares no nested object with the input. Arrays stay arrays, null and undefined stay as they are, and keys whose value is undefined are kept. The input is never changed. Do not use `structuredClone` or a JSON round trip.',
        ],
        tests: [
          {
            name: 'returns primitives as they are',
            code: `expect(deepClone(5)).toBe(5);
expect(deepClone('hi')).toBe('hi');
expect(deepClone(null)).toBeNull();
expect(deepClone(undefined)).toBeUndefined();`,
          },
          {
            name: 'copies nested objects, not just the top',
            code: `const original = { name: 'Ada', address: { city: 'Leeds' } };
const copy = deepClone(original);
expect(copy).toEqual(original);
expect(copy).not.toBe(original);
expect(copy.address).not.toBe(original.address);`,
          },
          {
            name: 'leaves the original alone when the copy changes',
            code: `const original = { a: { b: { c: 1 } } };
const copy = deepClone(original);
copy.a.b.c = 99;
expect(original.a.b.c).toBe(1);`,
          },
          {
            name: 'copies objects inside arrays',
            code: `const original = [{ id: 1 }, { id: 2 }];
const copy = deepClone(original);
expect(Array.isArray(copy)).toBe(true);
expect(copy).toEqual(original);
expect(copy[0]).not.toBe(original[0]);`,
          },
          {
            name: 'copes with null inside an object',
            code: `// typeof null is "object", so a careless check tries to copy it.
const copy = deepClone({ a: null, list: [null] });
expect(copy).toEqual({ a: null, list: [null] });`,
          },
          {
            name: 'keeps keys that hold undefined',
            code: `// A JSON round trip would drop the key x.
const copy = deepClone({ x: undefined, y: 1 });
expect(Object.keys(copy)).toEqual(['x', 'y']);`,
          },
          {
            name: 'does not change the input',
            code: `const original = { a: [1, { b: 2 }] };
const snapshot = JSON.stringify(original);
deepClone(original);
expect(JSON.stringify(original)).toBe(snapshot);`,
          },
        ],
      },
      {
        title: 'Dates, maps, sets and cycles',
        brief: [
          'Extend `deepClone` to Date, Map and Set. A date is copied to a new Date of the same time. A Map keeps its keys as they are and gets cloned values. A Set gets cloned members. Circular references must keep their shape: a cycle in the input becomes a cycle in the copy, and an object that appears twice is still shared in the copy.',
        ],
        tests: [
          {
            name: 'copies a date to a new date',
            code: `const original = new Date(2020, 5, 15);
const copy = deepClone(original);
expect(copy).toBeInstanceOf(Date);
expect(copy).not.toBe(original);
expect(copy.getTime()).toBe(original.getTime());`,
          },
          {
            name: 'copies a map and its values',
            code: `const original = new Map([['user', { name: 'Ada' }]]);
const copy = deepClone(original);
expect(copy).toBeInstanceOf(Map);
expect(copy).not.toBe(original);
expect(copy.get('user')).toEqual({ name: 'Ada' });
expect(copy.get('user')).not.toBe(original.get('user'));`,
          },
          {
            name: 'copies a set and its members',
            code: `const member = { id: 1 };
const original = new Set([member, 2]);
const copy = deepClone(original);
expect(copy).toBeInstanceOf(Set);
expect(copy.size).toBe(2);
expect(copy.has(member)).toBe(false);
expect(copy.has(2)).toBe(true);`,
          },
          {
            name: 'copies dates inside objects',
            code: `const original = { when: new Date(2021, 0, 1), tags: new Set(['a']) };
const copy = deepClone(original);
expect(copy.when).not.toBe(original.when);
expect(copy.when.getTime()).toBe(original.when.getTime());
expect(copy.tags).not.toBe(original.tags);`,
          },
          {
            name: 'keeps a circular reference circular',
            code: `// A naive recursive copy never finishes here.
const original = { name: 'loop' };
original.self = original;
const copy = deepClone(original);
expect(copy === original).toBe(false);
expect(copy.self === copy).toBe(true);
expect(copy.name).toBe('loop');`,
          },
          {
            name: 'keeps a shared object shared',
            code: `const shared = { n: 1 };
const original = { left: shared, right: shared };
const copy = deepClone(original);
expect(copy.left).not.toBe(shared);
expect(copy.left).toBe(copy.right);`,
          },
          {
            name: 'handles a cycle through an array',
            code: `const original = { list: [] };
original.list.push(original);
const copy = deepClone(original);
expect(copy.list[0] === copy).toBe(true);
expect(copy.list === original.list).toBe(false);`,
          },
        ],
      },
    ],
    hints: [
      'For typeOf, `typeof` is right for most kinds. Handle null, NaN, arrays, dates, maps and sets before you fall back to it. Check null first.',
      'For deepClone, return anything that is null or not an object as it is. Otherwise build a new array or object and clone each member with a recursive call.',
      'For cycles, keep a `Map` from each original object to its copy. Add the empty copy to it before cloning the children, and return the stored copy when you meet an object again.',
    ],
  },

  selfCheck: {
    points: [
      'I can explain why typeof null is "object" and how to check for null',
      'I can say why NaN !== NaN and when isNaN and Number.isNaN differ',
      'I can predict a few == results and say why I use ===',
      'I can explain why map(parseInt) gives 1, NaN, NaN',
      'I can say what var, let and function declarations hold before their line runs',
      'I can say what this is for obj.f(), a bare f() and an arrow',
      'I can explain why a spread copy is shallow and when a function mutates its argument',
    ],
    followUps: [
      'What does structuredClone not copy, and what does it throw on?',
      'Why does a var loop with setTimeout print the same number, and how do you fix it without let?',
      'What is the difference between null and undefined, and what does null == undefined give?',
      'Can a const object change? What does Object.freeze add, and is it deep?',
    ],
  },
};

export default lesson;
