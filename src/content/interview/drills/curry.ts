// Code drill: curry (SPEC 10.3). Same shape as promise-all-settled.ts.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'curry',
  title: 'Curry',
  module: 'async-javascript',
  topic: 'Closures and currying',
  difficulty: 'medium',
  minutes: 15,
  lesson: 'closures-and-this',
  problem: {
    statement: [
      'Write `curry(fn)`. It returns a function that collects arguments across calls and runs `fn` once it has been given at least as many as `fn` declares, which is `fn.length`.',
      'Arguments can be grouped any way the caller likes. For a function of three parameters, `curried(1)(2)(3)`, `curried(1, 2)(3)`, `curried(1)(2, 3)` and `curried(1, 2, 3)` all return the same result.',
      'This is how you build small specialised helpers from a general one, such as a `discount(rate)(price)` function where `discount(0.2)` becomes a reusable "twenty percent off" function.',
    ],
    examples: [
      {
        input: 'const add3 = (a, b, c) => a + b + c; curry(add3)(1)(2)(3)',
        output: '6',
      },
      {
        input: 'curry(add3)(1, 2)(3) and curry(add3)(1)(2, 3)',
        output: '6 and 6',
      },
    ],
    constraints: ['fn declares between 1 and 5 parameters, none with defaults or rest.', 'Arguments are plain values.'],
  },
  workspace: {
    kind: 'code',
    exports: ['curry'],
    starter: `// Return a function that gathers arguments across calls and runs fn once it has fn.length of them.
function curry(fn: (...args: any[]) => any): (...args: any[]) => any {
  // Replace this line with your version.
  return () => undefined;
}
`,
    solution: `// Return a function that gathers arguments across calls and runs fn once it has fn.length of them.
function curry(fn: (...args: any[]) => any): (...args: any[]) => any {
  return function curried(this: unknown, ...args: any[]): any {
    if (args.length >= fn.length) {
      return fn.apply(this, args);
    }
    // Not enough yet: return a function that remembers a new array, never the old one.
    return (...more: any[]) => curried.apply(this, [...args, ...more]);
  };
}
`,
    parts: [
      {
        title: 'Collect arguments until enough',
        brief: [
          'Use `fn.length` to decide when to call. Any grouping must work: one argument per call, all at once, or anything between. Once at least `fn.length` arguments have arrived, call `fn` with all of them and return its result.',
        ],
        tests: [
          {
            name: 'one argument at a time',
            code: `const add3 = (a, b, c) => a + b + c;
expect(curry(add3)(1)(2)(3)).toBe(6);`,
          },
          {
            name: 'every way of grouping the arguments',
            code: `const add3 = (a, b, c) => a + b + c;
const curried = curry(add3);
expect(curried(1, 2, 3)).toBe(6);
expect(curried(1, 2)(3)).toBe(6);
expect(curried(1)(2, 3)).toBe(6);`,
          },
          {
            name: 'does not call fn before it has enough arguments',
            code: `const calls = spy();
const greet = (greeting, name) => { calls(greeting, name); return greeting + ' ' + name; };
const step = curry(greet)('hello');
expect(calls.callCount).toBe(0);
expect(typeof step).toBe('function');
expect(step('Ana')).toBe('hello Ana');
expect(calls.callCount).toBe(1);`,
          },
          {
            name: 'a one parameter function runs at once',
            code: `const square = (n) => n * n;
expect(curry(square)(7)).toBe(49);`,
          },
          {
            name: 'extra arguments are passed through to fn',
            code: `const seen = spy();
// A regular function, so it can see every argument it was given.
function pair(a, b) { seen.apply(null, arguments); return a + b; }
expect(curry(pair)(1, 2, 3)).toBe(3);
expect(seen.calls).toEqual([[1, 2, 3]]);`,
          },
          {
            name: 'returns whatever fn returns, even falsy values',
            code: `const zero = (a, b) => a - b;
expect(curry(zero)(5)(5)).toBe(0);
const nothing = (a, b) => undefined;
expect(curry(nothing)(1)(2)).toBeUndefined();`,
          },
        ],
      },
      {
        title: 'Reusable and independent partials',
        brief: [
          'A partly applied function is a value people keep and call many times, like `const addTen = curry(add)(10)`. Every call must start from the arguments captured so far and must not change them. Two branches built from the same partial must not see each other\'s arguments.',
        ],
        tests: [
          {
            name: 'a partial can be called many times',
            code: `const add = (a, b) => a + b;
const addFive = curry(add)(5);
expect(addFive(1)).toBe(6);
expect(addFive(2)).toBe(7);
// A shared, growing array would make the third call run with 5, 1, 2, 10.
expect(addFive(10)).toBe(15);`,
          },
          {
            name: 'branches from one partial stay independent',
            code: `const volume = (w, h, d) => w * h * d;
const base = curry(volume)(2);
const tall = base(10);
const flat = base(1);
expect(tall(3)).toBe(60);
expect(flat(3)).toBe(6);
expect(tall(4)).toBe(80);`,
          },
          {
            name: 'calling a partial does not alter it for later calls',
            code: `const sum3 = (a, b, c) => a + b + c;
const one = curry(sum3)(1);
expect(one(2)(3)).toBe(6);
expect(one(20)(30)).toBe(51);
expect(one(2, 3)).toBe(6);`,
          },
          {
            name: 'each curry call gets its own state',
            code: `const add = (a, b) => a + b;
const first = curry(add);
const second = curry(add);
first(1);
// Handing 1 to the first must not leak into the second.
expect(second(10)(5)).toBe(15);
expect(first(2)(3)).toBe(5);`,
          },
          {
            name: 'fn runs again on every complete call',
            code: `const calls = spy();
function mul(a, b) { calls(a, b); return a * b; }
const triple = curry(mul)(3);
triple(2);
triple(4);
expect(calls.calls).toEqual([[3, 2], [3, 4]]);`,
          },
        ],
      },
    ],
    hints: [
      '`fn.length` is the number of declared parameters. Write a function that takes `...args`, and if it has at least that many, call `fn` with them.',
      'Otherwise return a new function that takes `...more` and calls the same logic again with `[...args, ...more]`. Building a new array each time, instead of pushing onto one, is what keeps partials independent.',
      'Use `fn.apply(this, args)` rather than `fn(...args)` if you want methods to keep their `this`. It is not tested, but it is what a careful answer does.',
    ],
  },
};

export default drill;
