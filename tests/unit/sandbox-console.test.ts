import { describe, expect, it } from 'vitest';
import { badgeText, consoleEntries, printedLineCount, storageKey } from '../../src/sandbox/consoleLog';
import type { TestResult } from '../../src/sandbox/protocol';

const result = (over: Partial<TestResult>): TestResult => ({ name: 't', status: 'pass', expected: null, stdout: '', ...over });

describe('storageKey', () => {
  it('keeps the bare slug for lessons, so saved drafts still load', () => {
    expect(storageKey('two-sum')).toBe('two-sum');
    expect(storageKey('two-sum', 'lesson')).toBe('two-sum');
  });
  it('namespaces practice problems so a shared slug never shares a draft', () => {
    expect(storageKey('two-sum', 'practice')).toBe('practice:two-sum');
    expect(storageKey('two-sum', 'practice')).not.toBe(storageKey('two-sum'));
  });
});

describe('consoleEntries', () => {
  it('is empty before a run and when a run printed nothing and nothing errored', () => {
    expect(consoleEntries([result({ status: 'pending' })])).toEqual([]);
    expect(consoleEntries([result({}), result({ status: 'fail' })])).toEqual([]);
  });
  it('lists every test that ran, in order, with output, errors and the trailing newline trimmed', () => {
    const entries = consoleEntries([
      result({ name: 'a', stdout: 'one\n  two\n' }),
      result({ name: 'b', status: 'fail' }),
      result({ name: 'c', status: 'error', stdout: 'x', error: { message: 'IndexError: list index out of range', line: 3 } }),
      result({ name: 'd', status: 'skipped' }),
    ]);
    expect(entries.map((e) => e.name)).toEqual(['a', 'b', 'c']);
    expect(entries[0].stdout).toBe('one\n  two');
    expect(entries[1]).toMatchObject({ stdout: '', error: undefined });
    expect(entries[2].error).toBe('Line 3: IndexError: list index out of range');
  });
  it('shows an error even when nothing printed', () => {
    expect(consoleEntries([result({ status: 'timeout', error: { message: 'Stopped after 2 seconds.' } })])).toHaveLength(1);
  });
});

describe('printedLineCount', () => {
  it('counts printed lines across tests and ignores errors', () => {
    expect(printedLineCount([result({ stdout: 'a\nb\n' }), result({ stdout: 'c' }), result({ error: { message: 'x' } })])).toBe(3);
    expect(printedLineCount([result({})])).toBe(0);
  });
  it('caps the badge text', () => {
    expect(badgeText(7)).toBe('7');
    expect(badgeText(250)).toBe('99+');
  });
});
