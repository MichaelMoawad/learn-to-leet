// expect, spy and deferred for script tests (the scope is documented on ScriptTest in
// interview-schema.ts). Failure messages are written for the person reading a red test row:
// "Expected 3 but got 2", with a short JSON-ish rendering of values and the first place they differ.

/** A failed expectation. The harness shows its message without a type prefix. */
export class AssertionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AssertionError';
  }
}

// ---------- formatting ----------

const MAX_CHARS = 120;

function render(v: unknown, depth: number, seen: Set<unknown>): string {
  if (v === undefined) return 'undefined';
  if (v === null) return 'null';
  if (typeof v === 'string') return JSON.stringify(v);
  if (typeof v === 'number') return Object.is(v, -0) ? '-0' : String(v);
  if (typeof v === 'bigint') return `${v}n`;
  if (typeof v === 'boolean' || typeof v === 'symbol') return String(v);
  if (typeof v === 'function') {
    const isSpy = (v as { __isSpy?: boolean }).__isSpy;
    return isSpy ? '[spy]' : /^class\b/.test(Function.prototype.toString.call(v)) ? `[class ${v.name || 'anonymous'}]` : `[Function ${v.name || 'anonymous'}]`;
  }
  if (seen.has(v)) return '[Circular]';
  if (v instanceof Error) return `${v.name}(${JSON.stringify(v.message)})`;
  if (v instanceof Date) return `Date(${Number.isNaN(v.getTime()) ? 'Invalid' : v.toISOString()})`;
  if (v instanceof RegExp) return String(v);
  if (v instanceof Promise) return 'Promise';
  if (depth > 3) return Array.isArray(v) ? '[...]' : '{...}';
  seen.add(v);
  try {
    if (Array.isArray(v)) return '[' + v.map((x) => render(x, depth + 1, seen)).join(', ') + ']';
    if (v instanceof Map) return `Map {${[...v].map(([k, x]) => `${render(k, depth + 1, seen)} => ${render(x, depth + 1, seen)}`).join(', ')}}`;
    if (v instanceof Set) return `Set {${[...v].map((x) => render(x, depth + 1, seen)).join(', ')}}`;
    const entries = Object.entries(v as object).map(([k, x]) => `${/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)}: ${render(x, depth + 1, seen)}`);
    const body = entries.length ? `{ ${entries.join(', ')} }` : '{}';
    const name = (Object.getPrototypeOf(v) as { constructor?: { name?: string } } | null)?.constructor?.name;
    return name && name !== 'Object' ? `${name} ${body}` : body;
  } finally {
    seen.delete(v);
  }
}

/** A value as one short line: strings quoted, objects JSON-ish, long output cut with an ellipsis. */
export function formatValue(v: unknown): string {
  const s = render(v, 0, new Set());
  return s.length > MAX_CHARS ? s.slice(0, MAX_CHARS - 3) + '...' : s;
}

/** A value as console.log would print it: strings raw, everything else in full, JSON-ish. */
export const inspect = (v: unknown): string => (typeof v === 'string' ? v : render(v, 0, new Set()));

// ---------- deep equality ----------

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/**
 * Where two values first differ, or null when they are equal in the toEqual sense: recursive,
 * undefined properties ignored, class instances compared by their fields, errors by name and
 * message, numbers with Object.is except that 0 equals -0.
 */
export function firstDifference(a: unknown, b: unknown, path = ''): { path: string; actual: unknown; expected: unknown } | null {
  return diffAt(a, b, path, [], []);
}

/**
 * `aStack` and `bStack` hold the objects being compared on the way down, so circular values end
 * instead of overflowing the stack: two cycles are equal when they loop back to the same depth.
 */
function diffAt(a: unknown, b: unknown, path: string, aStack: object[], bStack: object[]): { path: string; actual: unknown; expected: unknown } | null {
  const diff = { path, actual: a, expected: b };
  if (typeof a === 'number' && typeof b === 'number') return a === b || (Number.isNaN(a) && Number.isNaN(b)) ? null : diff;
  if (Object.is(a, b)) return null;
  if (!isObject(a) || !isObject(b)) return diff;
  if (Array.isArray(a) !== Array.isArray(b)) return diff;
  const seenAt = aStack.indexOf(a);
  if (seenAt !== -1) return bStack[seenAt] === b ? null : diff;
  if (bStack.includes(b)) return diff;
  aStack.push(a);
  bStack.push(b);
  try {
    return diffObjects(a, b, path, aStack, bStack);
  } finally {
    aStack.pop();
    bStack.pop();
  }
}

function diffObjects(
  a: Record<string, unknown>,
  b: Record<string, unknown>,
  path: string,
  aStack: object[],
  bStack: object[],
): { path: string; actual: unknown; expected: unknown } | null {
  const diff = { path, actual: a, expected: b };
  const sub = (x: unknown, y: unknown, at: string) => diffAt(x, y, at, aStack, bStack);
  if (a instanceof Error || b instanceof Error) {
    return a instanceof Error && b instanceof Error && a.name === b.name && a.message === b.message ? null : diff;
  }
  if (a instanceof Date || b instanceof Date) {
    return a instanceof Date && b instanceof Date && a.getTime() === b.getTime() ? null : diff;
  }
  if (a instanceof RegExp || b instanceof RegExp) return String(a) === String(b) ? null : diff;
  if (a instanceof Map || b instanceof Map) {
    if (!(a instanceof Map && b instanceof Map) || a.size !== b.size) return diff;
    for (const [k, v] of b) {
      if (!a.has(k)) return diff;
      const d = sub(a.get(k), v, `${path}.get(${formatValue(k)})`);
      if (d) return d;
    }
    return null;
  }
  if (a instanceof Set || b instanceof Set) {
    if (!(a instanceof Set && b instanceof Set) || a.size !== b.size) return diff;
    for (const v of b) if (![...a].some((x) => sub(x, v, path) === null)) return diff;
    return null;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return { path: `${path}.length`, actual: a.length, expected: b.length };
    for (let i = 0; i < a.length; i++) {
      const d = sub(a[i], b[i], `${path}[${i}]`);
      if (d) return d;
    }
    return null;
  }
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) {
    const d = sub(a[k], b[k], `${path}${/^[A-Za-z_$][\w$]*$/.test(k) ? '.' + k : `[${JSON.stringify(k)}]`}`);
    if (d) return d;
  }
  return null;
}

export const deepEqual = (a: unknown, b: unknown) => firstDifference(a, b) === null;

// ---------- spy and deferred ----------

export interface Spy {
  (...args: unknown[]): unknown;
  calls: unknown[][];
  callCount: number;
  __isSpy: true;
}

/** A function that records every call. `impl`, if given, is called and its result returned. */
export function spy(impl?: (...args: unknown[]) => unknown): Spy {
  const fn = function (this: unknown, ...args: unknown[]) {
    fn.calls.push(args);
    fn.callCount = fn.calls.length;
    return impl ? impl.apply(this, args) : undefined;
  } as Spy;
  fn.calls = [];
  fn.callCount = 0;
  fn.__isSpy = true;
  return fn;
}

export interface Deferred<T = unknown> {
  promise: Promise<T>;
  resolve(value?: T): void;
  reject(reason?: unknown): void;
}

export function deferred<T = unknown>(): Deferred<T> {
  let resolve!: (value?: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res as (value?: T) => void;
    reject = rej;
  });
  return { promise, resolve, reject };
}

// ---------- expect ----------

const fmt = formatValue;

function describeThrown(e: unknown): string {
  if (e instanceof Error) return e.message ? `${e.name}: ${e.message}` : e.name;
  return fmt(e);
}

function messageMatches(e: unknown, expected: string | RegExp | undefined): boolean {
  if (expected === undefined) return true;
  const msg = e instanceof Error ? e.message : typeof e === 'string' ? e : String(e);
  return typeof expected === 'string' ? msg.includes(expected) : expected.test(msg);
}

function asSpy(v: unknown, matcher: string): Spy {
  if (typeof v !== 'function' || !Array.isArray((v as Spy).calls)) {
    throw new AssertionError(`${matcher} needs a spy, made with spy(), but got ${fmt(v)}.`);
  }
  return v as Spy;
}

type Matcher = (...args: never[]) => void;

/** One matcher's result: did it hold, and what to say when it did not (or, under .not, when it did). */
interface Outcome {
  pass: boolean;
  fail: string; // shown when pass is false and .not is off
  notFail: string; // shown when pass is true and .not is on
}

function matchers(actual: unknown): Record<string, (...args: any[]) => Outcome> {
  return {
    toBe(expected: unknown) {
      const pass = Object.is(actual, expected);
      let fail = `Expected ${fmt(expected)} but got ${fmt(actual)}`;
      if (!pass && isObject(actual) && deepEqual(actual, expected)) {
        fail = `Expected the same object, but got a different one with equal contents: ${fmt(actual)}. toBe checks identity, toEqual compares contents.`;
      }
      return { pass, fail, notFail: `Expected a value other than ${fmt(expected)}` };
    },
    toEqual(expected: unknown) {
      const d = firstDifference(actual, expected);
      let fail = `Expected ${fmt(expected)} but got ${fmt(actual)}`;
      if (d && d.path) fail += `\nAt ${d.path.replace(/^\./, '')}: expected ${fmt(d.expected)} but got ${fmt(d.actual)}`;
      return { pass: d === null, fail, notFail: `Expected a value not equal to ${fmt(expected)}` };
    },
    toBeTruthy() {
      return { pass: !!actual, fail: `Expected a truthy value but got ${fmt(actual)}`, notFail: `Expected a falsy value but got ${fmt(actual)}` };
    },
    toBeFalsy() {
      return { pass: !actual, fail: `Expected a falsy value but got ${fmt(actual)}`, notFail: `Expected a truthy value but got ${fmt(actual)}` };
    },
    toBeNull() {
      return { pass: actual === null, fail: `Expected null but got ${fmt(actual)}`, notFail: 'Expected a value other than null' };
    },
    toBeUndefined() {
      return { pass: actual === undefined, fail: `Expected undefined but got ${fmt(actual)}`, notFail: 'Expected a value, but got undefined' };
    },
    toBeDefined() {
      return { pass: actual !== undefined, fail: 'Expected a value, but got undefined', notFail: `Expected undefined but got ${fmt(actual)}` };
    },
    toBeCloseTo(expected: number, digits = 2) {
      const pass = typeof actual === 'number' && Math.abs(actual - expected) < 10 ** -digits / 2;
      return { pass, fail: `Expected about ${fmt(expected)} (to ${digits} decimal places) but got ${fmt(actual)}`, notFail: `Expected a value not close to ${fmt(expected)}` };
    },
    toBeGreaterThan(n: number) {
      return { pass: (actual as number) > n, fail: `Expected more than ${fmt(n)} but got ${fmt(actual)}`, notFail: `Expected ${fmt(n)} or less but got ${fmt(actual)}` };
    },
    toBeGreaterThanOrEqual(n: number) {
      return { pass: (actual as number) >= n, fail: `Expected ${fmt(n)} or more but got ${fmt(actual)}`, notFail: `Expected less than ${fmt(n)} but got ${fmt(actual)}` };
    },
    toBeLessThan(n: number) {
      return { pass: (actual as number) < n, fail: `Expected less than ${fmt(n)} but got ${fmt(actual)}`, notFail: `Expected ${fmt(n)} or more but got ${fmt(actual)}` };
    },
    toBeLessThanOrEqual(n: number) {
      return { pass: (actual as number) <= n, fail: `Expected ${fmt(n)} or less but got ${fmt(actual)}`, notFail: `Expected more than ${fmt(n)} but got ${fmt(actual)}` };
    },
    toBeInstanceOf(ctor: new (...a: never[]) => unknown) {
      const pass = typeof ctor === 'function' && actual instanceof ctor;
      const name = (typeof ctor === 'function' && ctor.name) || 'that class';
      return { pass, fail: `Expected an instance of ${name} but got ${fmt(actual)}`, notFail: `Expected something that is not an instance of ${name}` };
    },
    toHaveLength(n: number) {
      const len = (actual as { length?: unknown } | null | undefined)?.length;
      return {
        pass: len === n,
        fail: typeof len === 'number' ? `Expected length ${n} but got length ${len}: ${fmt(actual)}` : `Expected something with a length but got ${fmt(actual)}`,
        notFail: `Expected a length other than ${n}`,
      };
    },
    toContain(item: unknown) {
      let pass = false;
      if (typeof actual === 'string') pass = typeof item === 'string' && actual.includes(item);
      else if (actual instanceof Set || actual instanceof Map) pass = actual.has(item);
      else if (actual && typeof (actual as Iterable<unknown>)[Symbol.iterator] === 'function') pass = [...(actual as Iterable<unknown>)].some((x) => Object.is(x, item) || deepEqual(x, item));
      return { pass, fail: `Expected ${fmt(actual)} to contain ${fmt(item)}`, notFail: `Expected ${fmt(actual)} not to contain ${fmt(item)}` };
    },
    toThrow(expected?: string | RegExp) {
      if (typeof actual !== 'function') return { pass: false, fail: `toThrow needs a function to call, like expect(() => f()).toThrow(), but got ${fmt(actual)}`, notFail: '' };
      let threw = false;
      let error: unknown;
      let returned: unknown;
      try {
        returned = (actual as () => unknown)();
      } catch (e) {
        threw = true;
        error = e;
      }
      if (!threw) {
        const extra = returned instanceof Promise ? ' (it returned a promise: use await expect(promise).rejects.toThrow())' : '';
        return { pass: false, fail: `Expected the function to throw, but it returned ${fmt(returned)}${extra}`, notFail: '' };
      }
      const pass = messageMatches(error, expected);
      return {
        pass,
        fail: `Expected an error ${typeof expected === 'string' ? `containing ${JSON.stringify(expected)}` : `matching ${String(expected)}`} but got ${describeThrown(error)}`,
        notFail: expected === undefined ? `Expected the function not to throw, but it threw ${describeThrown(error)}` : `Expected an error that does not match, but got ${describeThrown(error)}`,
      };
    },
    toHaveBeenCalled() {
      const s = asSpy(actual, 'toHaveBeenCalled');
      return { pass: s.callCount > 0, fail: 'Expected the spy to have been called, but it was never called', notFail: `Expected the spy not to be called, but it was called ${s.callCount} ${s.callCount === 1 ? 'time' : 'times'}` };
    },
    toHaveBeenCalledTimes(n: number) {
      const s = asSpy(actual, 'toHaveBeenCalledTimes');
      return { pass: s.callCount === n, fail: `Expected ${n} ${n === 1 ? 'call' : 'calls'} but got ${s.callCount}`, notFail: `Expected a call count other than ${n}` };
    },
    toHaveBeenCalledWith(...args: unknown[]) {
      const s = asSpy(actual, 'toHaveBeenCalledWith');
      const pass = s.calls.some((c) => deepEqual(c, args));
      const seen = s.calls.length ? s.calls.map((c) => fmt(c)).join(', ') : 'no calls';
      return { pass, fail: `Expected a call with ${fmt(args)} but got ${seen}`, notFail: `Expected no call with ${fmt(args)}` };
    },
  };
}

function bind(actual: unknown, negate: boolean): Record<string, Matcher> {
  const all = matchers(actual);
  const out: Record<string, Matcher> = {};
  for (const [name, m] of Object.entries(all)) {
    out[name] = ((...args: unknown[]) => {
      const r = m(...args);
      if (negate ? r.pass : !r.pass) {
        throw new AssertionError(negate ? r.notFail : r.fail);
      }
    }) as Matcher;
  }
  return out;
}

function settledMatchers(actual: unknown, want: 'resolves' | 'rejects', negate: boolean): Record<string, Matcher> {
  const names = Object.keys(matchers(undefined));
  const out: Record<string, Matcher> = {};
  for (const name of names) {
    out[name] = (async (...args: unknown[]) => {
      if (!actual || typeof (actual as PromiseLike<unknown>).then !== 'function') {
        throw new AssertionError(`expect(...).${want} needs a promise but got ${fmt(actual)}`);
      }
      let outcome: { ok: boolean; value: unknown };
      try {
        outcome = { ok: true, value: await actual };
      } catch (e) {
        outcome = { ok: false, value: e };
      }
      if (want === 'resolves' && !outcome.ok) throw new AssertionError(`Expected the promise to resolve, but it rejected with ${describeThrown(outcome.value)}`);
      if (want === 'rejects' && outcome.ok) throw new AssertionError(`Expected the promise to reject, but it resolved with ${fmt(outcome.value)}`);
      if (want === 'rejects' && name === 'toThrow') {
        const expected = args[0] as string | RegExp | undefined;
        const pass = messageMatches(outcome.value, expected);
        if (pass === negate) {
          throw new AssertionError(
            negate
              ? `Expected a rejection that does not match, but got ${describeThrown(outcome.value)}`
              : `Expected a rejection ${typeof expected === 'string' ? `containing ${JSON.stringify(expected)}` : `matching ${String(expected)}`} but got ${describeThrown(outcome.value)}`,
          );
        }
        return;
      }
      bind(outcome.value, negate)[name](...(args as never[]));
    }) as unknown as Matcher;
  }
  return out;
}

export interface Matchers {
  toBe(expected: unknown): void;
  toEqual(expected: unknown): void;
  toBeTruthy(): void;
  toBeFalsy(): void;
  toBeNull(): void;
  toBeUndefined(): void;
  toBeDefined(): void;
  toBeCloseTo(expected: number, digits?: number): void;
  toBeGreaterThan(n: number): void;
  toBeGreaterThanOrEqual(n: number): void;
  toBeLessThan(n: number): void;
  toBeLessThanOrEqual(n: number): void;
  toBeInstanceOf(ctor: abstract new (...args: never[]) => unknown): void;
  toHaveLength(n: number): void;
  toContain(item: unknown): void;
  toThrow(expected?: string | RegExp): void;
  toHaveBeenCalled(): void;
  toHaveBeenCalledTimes(n: number): void;
  toHaveBeenCalledWith(...args: unknown[]): void;
}

export type AsyncMatchers = { [K in keyof Matchers]: (...args: Parameters<Matchers[K]>) => Promise<void> };

export interface Expectation extends Matchers {
  not: Matchers;
  resolves: AsyncMatchers & { not: AsyncMatchers };
  rejects: AsyncMatchers & { not: AsyncMatchers };
}

export function expect(actual: unknown): Expectation {
  const api = bind(actual, false) as Record<string, unknown>;
  api.not = bind(actual, true);
  const resolves = settledMatchers(actual, 'resolves', false) as Record<string, unknown>;
  resolves.not = settledMatchers(actual, 'resolves', true);
  const rejects = settledMatchers(actual, 'rejects', false) as Record<string, unknown>;
  rejects.not = settledMatchers(actual, 'rejects', true);
  api.resolves = resolves;
  api.rejects = rejects;
  return api as unknown as Expectation;
}
