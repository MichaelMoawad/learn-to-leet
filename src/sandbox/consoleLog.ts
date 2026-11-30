// Pure helpers for the sandbox Console panel and storage keys. No React, so unit tests can use them.
import type { ErrorInfo, TestResult, TestStatus } from './protocol';

export type StorageScope = 'lesson' | 'practice';

/**
 * Key for drafts and solved progress in the store. Lessons keep the bare slug (the key every
 * saved draft already uses); practice problems are namespaced so a shared slug never collides.
 */
export function storageKey(slug: string, scope: StorageScope = 'lesson'): string {
  return scope === 'practice' ? `practice:${slug}` : slug;
}

export interface ConsoleEntry {
  name: string;
  status: TestStatus;
  stdout: string;
  error?: string;
}

/** Statuses that mean the test actually started, so it has output worth showing. */
const RAN: ReadonlySet<TestStatus> = new Set(['running', 'pass', 'fail', 'error', 'timeout']);

const errorText = (e: ErrorInfo) => (e.line ? `Line ${e.line}: ${e.message}` : e.message);

/** One entry per test that ran, in order. Empty when nothing printed and nothing errored. */
export function consoleEntries(results: TestResult[]): ConsoleEntry[] {
  const ran = results.filter((r) => RAN.has(r.status));
  const entries = ran.map((r) => ({
    name: r.name,
    status: r.status,
    stdout: r.stdout.replace(/\n$/, ''),
    error: r.error ? errorText(r.error) : undefined,
  }));
  return entries.some((e) => e.stdout || e.error) ? entries : [];
}

/** Printed lines across a run, for the Console tab badge. Errors are not counted. */
export function printedLineCount(results: TestResult[]): number {
  return results.reduce((n, r) => {
    const out = r.stdout.replace(/\n$/, '');
    return out ? n + out.split('\n').length : n;
  }, 0);
}

export const badgeText = (n: number) => (n > 99 ? '99+' : String(n));
