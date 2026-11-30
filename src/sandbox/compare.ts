// The single pass or fail decision for both languages (SPEC 4.2). Runs on the main thread
// and in scripts/check-content.ts.
import type { CompareSpec, Json, TestCase, ValidatorName } from '../content/schema';
import type { TestEndMessage, TestResult } from './protocol';

export type CompareMode = CompareSpec;

const EPSILON = 1e-9;

export function jsonEqual(a: Json, b: Json): boolean {
  if (typeof a === 'number' && typeof b === 'number') {
    return a === b || Math.abs(a - b) <= EPSILON;
  }
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return a === b;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((x, i) => jsonEqual(x, b[i]));
  }
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && jsonEqual(a[k], b[k]));
}

/** JSON string with object keys sorted, so equal values always sort to the same place. */
export function canonical(v: Json): string {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(canonical).join(',') + ']';
  return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + canonical(v[k])).join(',') + '}';
}

const sortByJson = (xs: Json[]): Json[] =>
  xs
    .map((x) => [canonical(x), x] as const)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([, x]) => x);

/**
 * A named check for problems with many valid answers. Gets the returned value and the test's
 * args; `expected` is the one valid answer the author wrote, for display only.
 */
export type Validator = (actual: Json, args: Json[], expected: Json) => boolean;

/**
 * Alien Dictionary: `actual` must use every letter in the words exactly once, in an order that
 * keeps the word list sorted. When no order can (a cycle, or a word before its own prefix), the
 * only valid answer is "".
 */
export function alienOrder(actual: Json, args: Json[]): boolean {
  const words = args[0];
  if (typeof actual !== 'string' || !Array.isArray(words) || !words.every((w) => typeof w === 'string')) return false;
  const ws = words as string[];
  const letters = new Set(ws.join(''));
  const before: [string, string][] = [];
  let possible = true;
  for (let i = 0; i + 1 < ws.length; i++) {
    const [a, b] = [ws[i], ws[i + 1]];
    const n = Math.min(a.length, b.length);
    let j = 0;
    while (j < n && a[j] === b[j]) j++;
    if (j < n) before.push([a[j], b[j]]);
    else if (a.length > b.length) possible = false;
  }
  if (possible) possible = hasTopologicalOrder(letters, before);
  if (!possible) return actual === '';
  if (actual.length !== letters.size || new Set(actual).size !== actual.length) return false;
  if (![...actual].every((c) => letters.has(c))) return false;
  return before.every(([x, y]) => actual.indexOf(x) < actual.indexOf(y));
}

function hasTopologicalOrder(nodes: Set<string>, edges: [string, string][]): boolean {
  const indegree = new Map([...nodes].map((n) => [n, 0]));
  const out = new Map<string, string[]>();
  for (const [x, y] of edges) {
    indegree.set(y, (indegree.get(y) ?? 0) + 1);
    out.set(x, [...(out.get(x) ?? []), y]);
  }
  const queue = [...nodes].filter((n) => indegree.get(n) === 0);
  let seen = 0;
  while (queue.length) {
    const n = queue.pop()!;
    seen++;
    for (const m of out.get(n) ?? []) {
      indegree.set(m, indegree.get(m)! - 1);
      if (indegree.get(m) === 0) queue.push(m);
    }
  }
  return seen === nodes.size;
}

export const validators: Record<ValidatorName, Validator> = { alienOrder };

export function compareValues(actual: Json, expected: Json, mode: CompareMode = 'exact', args: Json[] = []): boolean {
  if (typeof mode === 'object') {
    const check = validators[mode.validator];
    if (!check) return false;
    return check(actual, args, expected);
  }
  if (mode === 'exact') return jsonEqual(actual, expected);
  if (!Array.isArray(actual) || !Array.isArray(expected)) return false;
  if (mode === 'anyOrderNested') {
    const inner = (xs: Json[]) => xs.map((x) => (Array.isArray(x) ? sortByJson(x) : x));
    return jsonEqual(sortByJson(inner(actual)), sortByJson(inner(expected)));
  }
  return jsonEqual(sortByJson(actual), sortByJson(expected));
}

/** Turn a worker's test-end message into a judged result. */
export function judge(test: TestCase, msg: TestEndMessage, mode: CompareMode = 'exact'): TestResult {
  const base = { name: test.name, expected: test.expected, stdout: msg.stdout, ms: msg.ms };
  if (!msg.ok) return { ...base, status: 'error', error: msg.error };
  let actual: Json;
  try {
    actual = JSON.parse(msg.actualJson) as Json;
  } catch {
    return { ...base, status: 'error', error: { message: 'The returned value could not be read back as JSON.' } };
  }
  return { ...base, actual, status: compareValues(actual, test.expected, mode, test.args) ? 'pass' : 'fail' };
}

export function pendingResults(tests: TestCase[]): TestResult[] {
  return tests.map((t) => ({ name: t.name, status: 'pending', expected: t.expected, stdout: '' }));
}
