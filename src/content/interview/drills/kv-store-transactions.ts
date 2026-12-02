// Drill with a CODE workspace: class design with follow-up requirements (SPEC 10.3).
// No em or en dashes anywhere.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'kv-store-transactions',
  title: 'Key value store with transactions',
  module: 'practical-coding',
  topic: 'Nested transactions',
  difficulty: 'medium',
  minutes: 30,
  problem: {
    statement: [
      'Design an in-memory key value store as a class `KVStore`.',
      '`set(key, value)` stores a value, replacing any earlier one for that key. `get(key)` returns the value, or `undefined` when the key is missing. `delete(key)` removes the key and returns `true` if it existed, `false` if it did not.',
      'Keys are strings. Values can be any primitive, including `0`, an empty string and `false`, and those must be stored like any other value. The interviewer says there will be more requirements once this works.',
    ],
    examples: [
      {
        input: 'set("a", 1); get("a")',
        output: '1',
      },
      {
        input: 'get("missing")',
        output: 'undefined',
      },
      {
        input: 'delete("a"); delete("a")',
        output: 'true, then false',
      },
    ],
    constraints: ['Keys are strings.', 'Values are primitives: a stored 0, "" or false is still stored.'],
  },
  workspace: {
    kind: 'code',
    exports: ['KVStore'],
    starter: `class KVStore {
  // Store the value under the key, replacing any earlier value.
  set(key: string, value: string | number | boolean): void {
    // Replace this with your version.
  }

  // Return the value, or undefined when the key is missing.
  get(key: string): string | number | boolean | undefined {
    return undefined;
  }

  // Remove the key. Return true if it existed, false if it did not.
  delete(key: string): boolean {
    return false;
  }
}
`,
    solution: `type Value = string | number | boolean;
// What a key looked like before a transaction touched it.
type Before = { existed: boolean; value?: Value };

class KVStore {
  private data = new Map<string, Value>();
  // How many keys hold each value, kept up to date on every change so count() is O(1).
  private counts = new Map<Value, number>();
  // One undo record per open transaction: key -> state before the first change in that transaction.
  private undo: Map<string, Before>[] = [];

  // Raw writes: change the data and the counts, and never touch the undo log.
  private put(key: string, value: Value): void {
    if (this.data.has(key)) this.bump(this.data.get(key)!, -1);
    this.data.set(key, value);
    this.bump(value, 1);
  }

  private remove(key: string): void {
    if (!this.data.has(key)) return;
    this.bump(this.data.get(key)!, -1);
    this.data.delete(key);
  }

  private bump(value: Value, by: number): void {
    const next = (this.counts.get(value) ?? 0) + by;
    if (next === 0) this.counts.delete(value);
    else this.counts.set(value, next);
  }

  // Remember the original state of a key, but only the first time this transaction touches it.
  private record(key: string): void {
    const top = this.undo[this.undo.length - 1];
    if (!top || top.has(key)) return;
    top.set(key, this.data.has(key) ? { existed: true, value: this.data.get(key) } : { existed: false });
  }

  set(key: string, value: Value): void {
    this.record(key);
    this.put(key, value);
  }

  get(key: string): Value | undefined {
    return this.data.get(key);
  }

  delete(key: string): boolean {
    if (!this.data.has(key)) return false;
    this.record(key);
    this.remove(key);
    return true;
  }

  begin(): void {
    this.undo.push(new Map());
  }

  rollback(): void {
    const top = this.undo.pop();
    if (!top) throw new Error('No open transaction');
    for (const [key, before] of top) {
      if (before.existed) this.put(key, before.value as Value);
      else this.remove(key);
    }
  }

  commit(): void {
    const top = this.undo.pop();
    if (!top) throw new Error('No open transaction');
    const parent = this.undo[this.undo.length - 1];
    if (!parent) return; // outermost commit: the changes are now permanent
    // Fold into the parent, so rolling the parent back still undoes this work.
    // If the parent already recorded a key, its older "before" wins.
    for (const [key, before] of top) {
      if (!parent.has(key)) parent.set(key, before);
    }
  }

  count(value: Value): number {
    return this.counts.get(value) ?? 0;
  }
}
`,
    parts: [
      {
        title: 'Set, get and delete',
        brief: [
          'Build `KVStore` with `set`, `get` and `delete`. A missing key reads as `undefined`, `delete` reports whether the key was there, and falsy values such as `0` or an empty string are real values.',
        ],
        tests: [
          {
            name: 'gets what was set',
            code: `const store = new KVStore();
store.set('colour', 'teal');
expect(store.get('colour')).toBe('teal');`,
          },
          {
            name: 'a missing key is undefined',
            code: `const store = new KVStore();
expect(store.get('nothing')).toBeUndefined();`,
          },
          {
            name: 'set replaces the old value',
            code: `const store = new KVStore();
store.set('n', 1);
store.set('n', 2);
expect(store.get('n')).toBe(2);`,
          },
          {
            name: 'delete removes the key and says so',
            code: `const store = new KVStore();
store.set('a', 1);
expect(store.delete('a')).toBe(true);
expect(store.get('a')).toBeUndefined();`,
          },
          {
            name: 'delete of a missing key returns false',
            code: `const store = new KVStore();
expect(store.delete('ghost')).toBe(false);`,
          },
          {
            name: 'falsy values are real values',
            code: `const store = new KVStore();
store.set('zero', 0);
store.set('empty', '');
store.set('no', false);
expect(store.get('zero')).toBe(0);
expect(store.get('empty')).toBe('');
expect(store.get('no')).toBe(false);
// Deleting a key whose value is 0 still counts as deleting something.
expect(store.delete('zero')).toBe(true);`,
          },
          {
            name: 'keys do not affect each other',
            code: `const store = new KVStore();
store.set('a', 1);
store.set('b', 2);
store.delete('a');
expect(store.get('b')).toBe(2);`,
          },
        ],
      },
      {
        title: 'Transactions you can roll back',
        brief: [
          'Add `begin()`, `commit()` and `rollback()`. Writes inside a transaction are visible to `get` at once. `rollback` undoes everything since the matching `begin`; `commit` keeps it. Transactions nest, and committing an inner one only folds it into its parent. `commit` or `rollback` with nothing open throws an Error.',
        ],
        tests: [
          {
            name: 'reads see uncommitted writes, rollback restores the old value',
            code: `const store = new KVStore();
store.set('a', 'old');
store.begin();
store.set('a', 'new');
// Inside the transaction, reads already see the new value.
expect(store.get('a')).toBe('new');
store.rollback();
expect(store.get('a')).toBe('old');`,
          },
          {
            name: 'rollback removes keys created in the transaction',
            code: `const store = new KVStore();
store.begin();
store.set('fresh', 1);
store.rollback();
expect(store.get('fresh')).toBeUndefined();`,
          },
          {
            name: 'rollback brings back a deleted key',
            code: `const store = new KVStore();
store.set('a', 1);
store.begin();
store.delete('a');
expect(store.get('a')).toBeUndefined();
store.rollback();
expect(store.get('a')).toBe(1);`,
          },
          {
            name: 'several writes to one key roll back to the original',
            code: `const store = new KVStore();
store.set('a', 1);
store.begin();
store.set('a', 2);
store.set('a', 3);
store.delete('a');
store.set('a', 4);
store.rollback();
// Not 2 or 3: all the way back to what it was before begin.
expect(store.get('a')).toBe(1);`,
          },
          {
            name: 'commit keeps the changes',
            code: `const store = new KVStore();
store.begin();
store.set('a', 1);
store.commit();
expect(store.get('a')).toBe(1);
expect(() => store.rollback()).toThrow();`,
          },
          {
            name: 'inner rollback only undoes the inner work',
            code: `const store = new KVStore();
store.begin();
store.set('a', 1);
store.begin();
store.set('a', 2);
store.set('b', 9);
store.rollback();
expect(store.get('a')).toBe(1);
expect(store.get('b')).toBeUndefined();`,
          },
          {
            name: 'inner commit is undone by an outer rollback',
            code: `const store = new KVStore();
store.set('a', 'base');
store.begin();
store.begin();
store.set('a', 'inner');
store.commit();
expect(store.get('a')).toBe('inner');
store.rollback();
// The inner commit only merged into the outer transaction, so it goes too.
expect(store.get('a')).toBe('base');`,
          },
          {
            name: 'commit or rollback with nothing open throws',
            code: `const store = new KVStore();
expect(() => store.commit()).toThrow();
expect(() => store.rollback()).toThrow();`,
          },
        ],
      },
      {
        title: 'Count values in constant time',
        brief: [
          'Add `count(value)`: how many keys currently hold that value, in constant time, so no scanning every entry. It has to stay correct through overwrites, deletes, rollbacks and commits.',
        ],
        tests: [
          {
            name: 'counts keys that share a value',
            code: `const store = new KVStore();
store.set('a', 'x');
store.set('b', 'x');
store.set('c', 'y');
expect(store.count('x')).toBe(2);
expect(store.count('y')).toBe(1);`,
          },
          {
            name: 'an unknown value counts as 0',
            code: `const store = new KVStore();
expect(store.count('nothing')).toBe(0);`,
          },
          {
            name: 'overwriting moves the count',
            code: `const store = new KVStore();
store.set('a', 'x');
store.set('a', 'y');
expect(store.count('x')).toBe(0);
expect(store.count('y')).toBe(1);`,
          },
          {
            name: 'setting the same value again does not double count',
            code: `const store = new KVStore();
store.set('a', 'x');
store.set('a', 'x');
expect(store.count('x')).toBe(1);`,
          },
          {
            name: 'delete lowers the count',
            code: `const store = new KVStore();
store.set('a', 5);
store.set('b', 5);
store.delete('a');
expect(store.count(5)).toBe(1);`,
          },
          {
            name: 'rollback puts the counts back',
            code: `const store = new KVStore();
store.set('a', 'x');
store.begin();
store.set('a', 'y');
store.set('b', 'y');
store.delete('a');
expect(store.count('y')).toBe(1);
store.rollback();
expect(store.count('x')).toBe(1);
expect(store.count('y')).toBe(0);`,
          },
          {
            name: 'counts survive a nested commit and outer rollback',
            code: `const store = new KVStore();
store.set('a', 1);
store.begin();
store.begin();
store.set('b', 1);
store.commit();
expect(store.count(1)).toBe(2);
store.rollback();
expect(store.count(1)).toBe(1);`,
          },
          {
            name: 'count does not scan every key',
            code: `const store = new KVStore();
for (let i = 0; i < 100000; i++) store.set('key' + i, i % 10);
// 10000 calls. If count scans all 100000 keys that is a billion steps, far over the budget.
const start = performance.now();
let total = 0;
for (let i = 0; i < 10000; i++) total += store.count(i % 10);
const elapsed = performance.now() - start;
expect(total).toBe(10000 * 10000);
expect(elapsed).toBeLessThan(150);`,
          },
        ],
      },
    ],
    clock: 'real', // the last test of part 3 measures real time
    hints: [
      'Keep a plain Map for the data. For transactions, keep a stack with one entry per open transaction. Each entry remembers what a key looked like before the transaction first touched it, including "it did not exist".',
      'Record a key only the first time a transaction touches it, so several writes still roll back to the original. Rollback pops the top entry and restores each key. Commit pops it and merges it into the new top, keeping the parent\'s older record when it has one.',
      'For count, keep a second Map from value to how many keys hold it. Route every change through two small private methods (put and remove) that update both maps, and let rollback use them too so the counts follow.',
    ],
  },
};

export default drill;
