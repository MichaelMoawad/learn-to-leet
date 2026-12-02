// Code drill: promisify a callback API (SPEC 10.3). Same shape as promise-all-settled.ts.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'promisify',
  title: 'Promisify a callback API',
  module: 'async-javascript',
  topic: 'Callbacks to promises',
  difficulty: 'medium',
  minutes: 20,
  problem: {
    statement: [
      'Write `promisify(fn)`. The input is a function in the old callback style: its last argument is a callback, and it calls that callback as `callback(err, value)`. When the work succeeds, `err` is null or undefined. When it fails, `err` is an error.',
      'Return a new function that takes the same arguments without the callback and returns a promise. The promise fulfils with `value`, or rejects with `err`.',
      'The new function must work as a method too: when it is called as `obj.method(...)`, `fn` has to see the same `this`.',
    ],
    examples: [
      {
        input: 'const readAsync = promisify(read); await readAsync("a.txt")',
        output: 'the value that read passed to its callback',
      },
      {
        input: 'promisify(function (id, cb) { cb(new Error("missing")) })(7)',
        output: 'a promise that rejects with Error("missing")',
      },
    ],
    constraints: ['Do not use util.promisify.', 'The callback is always the last argument.', 'The callback may be called later, for example from a timer.'],
  },
  workspace: {
    kind: 'code',
    exports: ['promisify', 'promisifyAll'],
    starter: `// Turn a (...args, callback(err, value)) function into one that returns a promise.
function promisify(fn: (...args: any[]) => void): (...args: any[]) => Promise<any> {
  // Replace this line with your version.
  return () => Promise.resolve(undefined);
}

// Add a promise version of every method, named like readAsync for read. Part 2.
function promisifyAll<T extends object>(obj: T): T {
  return obj;
}
`,
    solution: `// Turn a (...args, callback(err, value)) function into one that returns a promise.
function promisify(fn: (...args: any[]) => void): (...args: any[]) => Promise<any> {
  // A regular function, not an arrow, so it receives the caller's this.
  return function (this: unknown, ...args: any[]) {
    return new Promise((resolve, reject) => {
      fn.call(this, ...args, (err: unknown, value: unknown) => {
        // Compare with null and undefined only, so a falsy but real error still rejects.
        if (err !== null && err !== undefined) reject(err);
        else resolve(value);
      });
    });
  };
}

// Add a promise version of every method, named <name>Async. Own and inherited methods count.
function promisifyAll<T extends object>(obj: T): T {
  const target = obj as Record<string, any>;
  const names = new Set<string>();
  // Class methods live on the prototype chain and are not enumerable, so walk it by hand.
  for (let o: any = obj; o && o !== Object.prototype; o = Object.getPrototypeOf(o)) {
    for (const name of Object.getOwnPropertyNames(o)) names.add(name);
  }
  for (const name of names) {
    if (name === 'constructor') continue;
    const value = target[name];
    if (typeof value === 'function') {
      // Calling through the method keeps this bound to obj.
      target[name + 'Async'] = promisify(value);
    }
  }
  return obj;
}
`,
    parts: [
      {
        title: 'Callback to promise',
        brief: [
          'Return a function that calls `fn` with the caller\'s arguments plus a callback of your own, and returns a promise. A callback call with a null or undefined `err` fulfils with `value`; anything else rejects with `err`. Keep the caller\'s `this`.',
        ],
        tests: [
          {
            name: 'fulfils with the value passed to the callback',
            code: `const double = promisify((n, cb) => cb(null, n * 2));
await expect(double(21)).resolves.toBe(42);`,
          },
          {
            name: 'rejects with the error passed to the callback',
            code: `const fail = promisify((id, cb) => cb(new Error('missing ' + id)));
await expect(fail(7)).rejects.toThrow('missing 7');`,
          },
          {
            name: 'passes every argument before the callback',
            code: `const seen = spy();
const run = promisify((...all) => {
  const cb = all[all.length - 1];
  seen(...all.slice(0, -1));
  cb(null, 'done');
});
await run('a', 2, { x: 1 });
expect(seen.calls).toEqual([['a', 2, { x: 1 }]]);`,
          },
          {
            name: 'treats an undefined error as success',
            code: `const run = promisify((cb) => cb(undefined, 'fine'));
await expect(run()).resolves.toBe('fine');`,
          },
          {
            name: 'waits for a callback that fires later',
            code: `const slow = promisify((cb) => setTimeout(() => cb(null, 'late'), 200));
const onOk = spy();
slow().then(onOk);
await clock.tick(199);
expect(onOk.callCount).toBe(0);
await clock.tick(1);
expect(onOk.calls).toEqual([['late']]);`,
          },
          {
            name: 'keeps this when called as a method',
            code: `const store = {
  prefix: 'user:',
  load: promisify(function (id, cb) {
    cb(null, this.prefix + id);
  }),
};
// A wrapper that drops this would read undefined.prefix and throw.
await expect(store.load(5)).resolves.toBe('user:5');`,
          },
          {
            name: 'a failing callback does not fulfil the promise',
            code: `const onOk = spy();
const onFail = spy();
promisify((cb) => cb(new Error('no'), 'ignored value'))().then(onOk, onFail);
await flush();
expect(onFail.callCount).toBe(1);
expect(onOk.callCount).toBe(0);`,
          },
        ],
      },
      {
        title: 'Promisify a whole object',
        brief: [
          'Add `promisifyAll(obj)`. For every function on the object, own or inherited from a class, but not from `Object.prototype`, add a promise version named like `readAsync` for `read`, on the same object and return the object. Keep the original methods. The new methods must still use `obj` as `this`.',
        ],
        tests: [
          {
            name: 'adds an Async version of each method',
            code: `const api = {
  size(path, cb) { cb(null, path.length); },
  upper(text, cb) { cb(null, text.toUpperCase()); },
};
promisifyAll(api);
await expect(api.sizeAsync('abcd')).resolves.toBe(4);
await expect(api.upperAsync('hi')).resolves.toBe('HI');`,
          },
          {
            name: 'keeps the original callback methods',
            code: `const api = { get(id, cb) { cb(null, id); } };
const original = api.get;
const same = promisifyAll(api);
expect(same).toBe(api);
expect(api.get).toBe(original);
const onCb = spy();
api.get(1, onCb);
expect(onCb.calls).toEqual([[null, 1]]);`,
          },
          {
            name: 'uses the object as this',
            code: `const db = {
  rows: { a: 'one' },
  find(key, cb) { cb(null, this.rows[key]); },
};
promisifyAll(db);
await expect(db.findAsync('a')).resolves.toBe('one');`,
          },
          {
            name: 'skips properties that are not functions',
            code: `const config = { name: 'x', retries: 3, ping(cb) { cb(null, 'pong'); } };
promisifyAll(config);
expect(config.nameAsync).toBeUndefined();
expect(config.retriesAsync).toBeUndefined();
expect(typeof config.pingAsync).toBe('function');`,
          },
          {
            name: 'includes methods defined on a class',
            code: `class Files {
  constructor() { this.root = '/tmp/'; }
  read(name, cb) { cb(null, this.root + name); }
}
const files = promisifyAll(new Files());
// Class methods sit on the prototype, where Object.keys cannot see them.
await expect(files.readAsync('a.txt')).resolves.toBe('/tmp/a.txt');`,
          },
          {
            name: 'a failing method rejects its Async version',
            code: `const api = { open(path, cb) { cb(new Error('locked ' + path)); } };
promisifyAll(api);
await expect(api.openAsync('db')).rejects.toThrow('locked db');`,
          },
        ],
      },
    ],
    hints: [
      'Return a `new Promise` and, inside its executor, call `fn` with the original arguments followed by a callback that calls `reject(err)` or `resolve(value)`.',
      'To keep `this`, return a regular `function`, not an arrow, and use `fn.call`, passing `this`, then the spread `args`, then your callback. For `promisifyAll`, wrap each method and assign it to `obj[name + "Async"]`.',
      'Class methods are not enumerable and live on the prototype, so `Object.keys` misses them. Walk `Object.getPrototypeOf` up to `Object.prototype`, collecting `Object.getOwnPropertyNames` as you go.',
    ],
  },
};

export default drill;
