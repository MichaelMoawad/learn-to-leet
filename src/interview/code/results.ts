// Turning worker messages into results, shared by the runner (main thread), check.ts (Node) and
// the view. Pure functions, no DOM, so unit tests use them directly.
import type { TestStatus } from '../../sandbox/protocol';
import type { CompileWhere, ErrorInfo, FromScriptWorker, ScriptRunRequest } from './protocol';

export type { TestStatus } from '../../sandbox/protocol';

export interface UnitResult {
  status: TestStatus;
  error?: ErrorInfo;
  stdout: string;
  ms?: number;
}

export interface ScriptRunState {
  runId: number;
  mode: ScriptRunRequest['mode'];
  /** Code: the content's test names. Testing: the user's test names, known once `plan` arrives. */
  names: string[];
  /** Code: 1. Testing: correct plus every mutant. */
  versions: number;
  /** `versions * names.length` results, version major. */
  units: UnitResult[];
  compileError?: ErrorInfo & { where: CompileWhere };
  finished: boolean;
}

const pending = (n: number): UnitResult[] => Array.from({ length: n }, () => ({ status: 'pending' as const, stdout: '' }));

export function initialState(req: ScriptRunRequest): ScriptRunState {
  if (req.mode === 'code') {
    return { runId: req.runId, mode: 'code', names: req.tests.map((t) => t.name), versions: 1, units: pending(req.tests.length), finished: false };
  }
  return { runId: req.runId, mode: 'testing', names: [], versions: req.versions.length, units: [], finished: false };
}

const skipFrom = (units: UnitResult[], from: number) => {
  for (let i = from; i < units.length; i++) if (units[i].status === 'pending' || units[i].status === 'running') units[i] = { ...units[i], status: 'skipped' };
};

/** The next state after one worker message. Messages for another run are ignored. */
export function applyMessage(state: ScriptRunState, m: FromScriptWorker): ScriptRunState {
  if (!('runId' in m) || m.runId !== state.runId || state.finished) return state;
  const units = state.units.slice();
  switch (m.type) {
    case 'plan':
      return { ...state, names: m.names, units: pending(m.names.length * state.versions) };
    case 'test-start':
      units[m.index] = { ...units[m.index], status: 'running' };
      return { ...state, units };
    case 'test-end':
      units[m.index] = m.ok
        ? { status: 'pass', stdout: m.stdout, ms: m.ms }
        : { status: m.timedOut ? 'timeout' : 'fail', error: m.error, stdout: m.stdout, ms: m.ms };
      return { ...state, units };
    case 'compile-error':
      skipFrom(units, 0);
      return { ...state, units, compileError: { message: m.message, line: m.line, where: m.where }, finished: true };
    case 'crash':
      return abortState(state, 'error', { message: `The test runner hit an internal error (${m.message}). It is restarting.` });
    case 'done':
      return { ...state, finished: true };
    default:
      return state;
  }
}

/** The worker was killed mid-run: mark the running test, skip the rest. */
export function abortState(state: ScriptRunState, kind: 'timeout' | 'error', error: ErrorInfo, ms?: number): ScriptRunState {
  const units = state.units.slice();
  let i = units.findIndex((u) => u.status === 'running');
  if (i < 0) i = units.findIndex((u) => u.status === 'pending');
  if (i >= 0) units[i] = { ...units[i], status: kind, error, ms };
  skipFrom(units, Math.max(i + 1, 0));
  // Killed before any test started (top-level code that never ends): report it like a compile error.
  const compileError = i < 0 || state.units.length === 0 ? { ...error, where: 'code' as const } : state.compileError;
  return { ...state, units, compileError, finished: true };
}

export const isFailure = (s: TestStatus) => s === 'fail' || s === 'error' || s === 'timeout';

// ---------- testing workspace rows ----------

export interface TestingRowTest {
  name: string;
  status: TestStatus;
  error?: ErrorInfo;
}

export interface TestingRow {
  /** "passes on the correct version" or "catches: <mutant name>". */
  name: string;
  status: TestStatus;
  /** One sentence for the expanded row. */
  detail: string;
  /** How each of the user's tests did on this version. */
  tests: TestingRowTest[];
  /** Combined printed output for this version. */
  stdout: string;
}

export const CORRECT_ROW = 'passes on the correct version';
export const mutantRow = (name: string) => `catches: ${name}`;

/**
 * One row for the correct version, then one per mutant. A mutant counts as caught only by a test
 * that passes on the correct version: a test that fails everywhere proves nothing.
 */
export function testingRows(state: ScriptRunState | null, mutantNames: string[]): TestingRow[] {
  const names = state?.names ?? [];
  const n = names.length;
  const versionTests = (v: number): TestingRowTest[] =>
    names.map((name, t) => {
      const u = state!.units[v * n + t];
      return { name, status: u?.status ?? 'pending', error: u?.error };
    });
  const stdoutOf = (v: number) =>
    names
      .map((name, t) => {
        const out = state!.units[v * n + t]?.stdout.replace(/\n$/, '');
        return out ? `${name}\n${out}` : '';
      })
      .filter(Boolean)
      .join('\n');

  const blank = (name: string, detail: string): TestingRow => ({ name, status: 'pending', detail, tests: [], stdout: '' });
  if (!state || n === 0) {
    const status: TestStatus = state?.compileError ? 'skipped' : 'pending';
    const detail = state?.compileError ? 'Your tests did not run. Fix the error above first.' : 'Press Run to try your tests against this version.';
    return [CORRECT_ROW, ...mutantNames.map(mutantRow)].map((name) => ({ ...blank(name, detail), status }));
  }

  const correct = versionTests(0);
  const busy = (tests: TestingRowTest[]) => tests.some((t) => t.status === 'running' || t.status === 'pending');
  const anySkipped = (tests: TestingRowTest[]) => tests.some((t) => t.status === 'skipped');

  let correctStatus: TestStatus;
  let correctDetail: string;
  const broken = correct.filter((t) => isFailure(t.status));
  if (broken.length) {
    correctStatus = 'fail';
    correctDetail = `${broken.length === 1 ? 'One of your tests fails' : `${broken.length} of your tests fail`} on the correct version, so ${broken.length === 1 ? 'it is' : 'they are'} testing something the code does not promise.`;
  } else if (anySkipped(correct)) {
    correctStatus = 'skipped';
    correctDetail = 'Skipped because an earlier test stopped the run.';
  } else if (busy(correct)) {
    correctStatus = correct.some((t) => t.status === 'running') ? 'running' : 'pending';
    correctDetail = 'Press Run to try your tests against this version.';
  } else {
    correctStatus = 'pass';
    correctDetail = `All ${n} of your tests pass on the correct version.`;
  }

  const rows: TestingRow[] = [{ name: CORRECT_ROW, status: correctStatus, detail: correctDetail, tests: correct, stdout: stdoutOf(0) }];

  mutantNames.forEach((mutant, i) => {
    const v = i + 1;
    const tests = versionTests(v);
    const catchers = tests.filter((t, k) => isFailure(t.status) && correct[k].status === 'pass');
    const failsEverywhere = tests.some((t, k) => isFailure(t.status) && isFailure(correct[k].status));
    let status: TestStatus;
    let detail: string;
    if (catchers.length) {
      status = 'pass';
      detail = `Caught by ${catchers.length === 1 ? `"${catchers[0].name}"` : `${catchers.length} of your tests`}.`;
    } else if (tests.some((t) => t.status === 'running')) {
      status = 'running';
      detail = 'Running your tests against this version.';
    } else if (busy(tests)) {
      status = 'pending';
      detail = 'Press Run to try your tests against this version.';
    } else if (anySkipped(tests)) {
      status = 'skipped';
      detail = 'Skipped because an earlier test stopped the run.';
    } else {
      status = 'fail';
      detail = failsEverywhere
        ? 'Not caught yet. A test that also fails on the correct version does not count: make it pass there first.'
        : 'Every one of your tests passes on this buggy version, so the bug would ship.';
    }
    rows.push({ name: mutantRow(mutant), status, detail, tests, stdout: stdoutOf(v) });
  });
  return rows;
}
