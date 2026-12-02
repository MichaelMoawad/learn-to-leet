// Script test harness for the code and testing workspaces (SPEC 10.3). Plain module, shared by
// script.worker.ts in the browser and check.ts in Node, like the LeetCode harness (SPEC 4.4).
//
// Every test gets a fresh evaluation of the user's code with its own clock and console, so state
// never leaks from one test to the next. A test body is an async function; one that never settles
// fails after timeoutMs without stopping the run. A synchronous infinite loop cannot be caught
// here: the main-thread runner's watchdog terminates the worker instead.
import { transform } from 'sucrase';
import { STDOUT_LIMIT, STDOUT_TRUNCATED } from '../../sandbox/protocol';
import { createFakeTimers, createRealTimers, flushMicrotasks, realClearTimeout, realSetTimeout, type FakeClock, type TimerApi } from './clock';
import { AssertionError, deferred, expect, formatValue, inspect, spy } from './expect';
import type { ClockMode, CodeRunRequest, ErrorInfo, ScriptEmit, ScriptRunRequest, TestingRunRequest } from './protocol';

export const NEVER_SETTLED = 'This test never finished: a promise never settled.';

const SOLUTION_URL = 'solution.js';
const TESTS_URL = 'tests.js';
const SUBJECT_URL = 'subject.js';
const CHECK_URL = 'check.js';

const IDENT = /^[A-Za-z_$][\w$]*$/;
const TIMER_NAMES = ['setTimeout', 'setInterval', 'clearTimeout', 'clearInterval', 'Date', 'performance'] as const;
const HELPER_NAMES = ['expect', 'clock', 'flush', 'spy', 'deferred', 'console', ...TIMER_NAMES] as const;
export const RESERVED_NAMES: ReadonlySet<string> = new Set([...HELPER_NAMES, 'test', 'it', 'describe', 'exports']);

const now = () => performance.now();

// ---------- compile ----------

export type Compiled = { ok: true; js: string } | { ok: false; error: ErrorInfo };

/** TypeScript (or plain JS) to JS with Sucrase. Line numbers are preserved. */
export function compileTs(code: string): Compiled {
  try {
    return { ok: true, js: transform(code, { transforms: ['typescript', 'imports'] }).code };
  } catch (e) {
    const err = e as Error & { loc?: { line: number } };
    return { ok: false, error: { message: `SyntaxError: ${err.message.replace(/\s*\(\d+:\d+\)$/, '')}`, line: err.loc?.line } };
  }
}

let lineOffset: number | null = null;

/** How many lines new Function puts before the body. Measured once, so it holds in any engine. */
function bodyLineOffset(): number {
  if (lineOffset !== null) return lineOffset;
  lineOffset = 2;
  try {
    new Function('a', 'b', 'throw new Error("probe")\n//# sourceURL=ltl-script-probe.js')();
  } catch (e) {
    const m = /ltl-script-probe\.js:(\d+)/.exec(String((e as Error).stack));
    if (m) lineOffset = Number(m[1]) - 1;
  }
  return lineOffset;
}

/** An error as a test row shows it. `url` picks which file's line number to report, if any. */
export function errorInfo(e: unknown, url?: string): ErrorInfo {
  if (e instanceof AssertionError) return { message: e.message };
  if (!(e instanceof Error)) return { message: `Uncaught ${formatValue(e)}` };
  const info: ErrorInfo = { message: e.message ? `${e.name}: ${e.message}` : e.name };
  if (url) {
    const m = new RegExp(`${url.replace('.', '\\.')}:(\\d+)`).exec(String(e.stack));
    if (m) {
      const line = Number(m[1]) - bodyLineOffset();
      if (line >= 1) info.line = line;
    }
  }
  return info;
}

// ---------- per-test environment ----------

class Capture {
  private parts: string[] = [];
  private size = 0;
  private cut = false;
  write(line: string) {
    if (this.cut) return;
    const room = STDOUT_LIMIT - this.size;
    if (line.length > room) {
      this.parts.push(line.slice(0, room));
      this.size = STDOUT_LIMIT;
      this.cut = true;
    } else {
      this.parts.push(line);
      this.size += line.length;
    }
  }
  value() {
    return this.parts.join('') + (this.cut ? STDOUT_TRUNCATED : '');
  }
}

const realClockStub: FakeClock = new Proxy({} as FakeClock, {
  get() {
    throw new Error('This workspace runs on real timers, so the fake clock is not available.');
  },
});

interface Env {
  clock: FakeClock;
  timers: TimerApi;
  console: Record<string, (...args: unknown[]) => void>;
  capture: Capture;
  /** Errors thrown by real-timer callbacks during the test. */
  asyncErrors: unknown[];
  dispose(): void;
}

function createEnv(mode: ClockMode): Env {
  const capture = new Capture();
  const log = (...args: unknown[]) => capture.write(args.map(inspect).join(' ') + '\n');
  const consoleShim = { log, info: log, warn: log, error: log, debug: log, trace: log, table: log, dir: log };
  const asyncErrors: unknown[] = [];
  if (mode === 'real') {
    const real = createRealTimers((e) => asyncErrors.push(e));
    return { clock: realClockStub, timers: real.api, console: consoleShim, capture, asyncErrors, dispose: real.dispose };
  }
  const fake = createFakeTimers();
  return { clock: fake.clock, timers: fake.api, console: consoleShim, capture, asyncErrors, dispose() {} };
}

const helperValues = (env: Env): unknown[] => [
  expect,
  env.clock,
  flushMicrotasks,
  spy,
  deferred,
  env.console,
  ...TIMER_NAMES.map((n) => env.timers[n]),
];

// ---------- modules ----------

type ModuleFactory = (env: Env) => Record<string, unknown>;

/**
 * Wrap compiled code so each call evaluates it afresh and returns the named bindings. Plain
 * declarations, classes and `export` all work: a top-level name wins, then `exports.name`.
 * Throws a SyntaxError here if the code does not parse.
 */
function moduleFactory(js: string, names: string[], url: string): ModuleFactory {
  const pick = names.map((n) => `${JSON.stringify(n)}: typeof ${n} !== "undefined" ? ${n} : exports[${JSON.stringify(n)}]`).join(', ');
  const fn = new Function('exports', 'console', ...TIMER_NAMES, `${js}\n;return { ${pick} };\n//# sourceURL=${url}`) as (...args: unknown[]) => Record<string, unknown>;
  return (env) => fn({}, env.console, ...TIMER_NAMES.map((n) => env.timers[n]));
}

const listNames = (names: string[]) =>
  names.length === 1 ? `\`${names[0]}\`` : names.slice(0, -1).map((n) => `\`${n}\``).join(', ') + ` and \`${names[names.length - 1]}\``;

/** Run a test body (or a registered test function) with a per-test timeout on the real clock. */
async function settle(run: () => unknown, env: Env, timeoutMs: number): Promise<{ ok: true } | { ok: false; error: unknown; timedOut?: boolean }> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<'timeout'>((resolve) => {
    timer = realSetTimeout(() => resolve('timeout'), timeoutMs);
  });
  try {
    const body = Promise.resolve().then(run);
    const outcome = await Promise.race([body.then(() => 'ok' as const), timeout]);
    if (outcome === 'timeout') {
      body.catch(() => {}); // it may still reject later; that is no longer this test's business
      return { ok: false, error: new AssertionError(NEVER_SETTLED), timedOut: true };
    }
    if (env.asyncErrors.length) return { ok: false, error: env.asyncErrors[0] };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e };
  } finally {
    realClearTimeout(timer);
  }
}

// ---------- Node: keep unhandled rejections in user code from crashing the process ----------

interface NodeProcess {
  listeners(event: string): ((...args: unknown[]) => void)[];
  removeAllListeners(event: string): void;
  on(event: string, fn: (...args: unknown[]) => void): void;
}

/**
 * User code (a starter, a mutant) often leaves a rejected promise unhandled. Browsers just log it;
 * Node would end the process. While a run is in progress, swap in a listener that ignores them.
 */
async function withRejectionGuard(run: () => Promise<void>): Promise<void> {
  const proc = (globalThis as { process?: Partial<NodeProcess> }).process;
  if (!proc || typeof proc.listeners !== 'function' || typeof proc.on !== 'function' || typeof proc.removeAllListeners !== 'function') return run();
  const p = proc as NodeProcess;
  const saved = p.listeners('unhandledRejection');
  p.removeAllListeners('unhandledRejection');
  p.on('unhandledRejection', () => {});
  try {
    await run();
    await flushMicrotasks();
    await flushMicrotasks();
  } finally {
    p.removeAllListeners('unhandledRejection');
    for (const l of saved) p.on('unhandledRejection', l);
  }
}

// ---------- code mode ----------

async function runCode(req: CodeRunRequest, emit: ScriptEmit): Promise<void> {
  const { runId } = req;
  const compileError = (error: ErrorInfo) => emit({ type: 'compile-error', runId, message: error.message, line: error.line, where: 'code' });

  const bad = req.exports.find((n) => !IDENT.test(n) || RESERVED_NAMES.has(n));
  if (bad !== undefined) return compileError({ message: `Invalid export name "${bad}".` });

  const compiled = compileTs(req.code);
  if (!compiled.ok) return compileError(compiled.error);

  let factory: ModuleFactory;
  try {
    factory = moduleFactory(compiled.js, req.exports, SOLUTION_URL);
  } catch (e) {
    return compileError(errorInfo(e));
  }

  // One evaluation up front: a top-level throw or a missing name stops the run before any test.
  const probe = createEnv(req.clock);
  try {
    const mod = factory(probe);
    const missing = req.exports.filter((n) => mod[n] === undefined);
    if (missing.length) return compileError({ message: `Define ${listNames(missing)}.` });
  } catch (e) {
    return compileError(errorInfo(e, SOLUTION_URL));
  } finally {
    probe.dispose();
  }

  const params = [...HELPER_NAMES, ...req.exports];
  for (let index = 0; index < req.tests.length; index++) {
    emit({ type: 'test-start', runId, index });
    const env = createEnv(req.clock);
    const t0 = now();
    let result: Awaited<ReturnType<typeof settle>>;
    try {
      const body = new Function(...params, `return (async () => {\n${req.tests[index].code}\n})();\n//# sourceURL=${CHECK_URL}`) as (...args: unknown[]) => Promise<unknown>;
      const mod = factory(env);
      result = await settle(() => body(...helperValues(env), ...req.exports.map((n) => mod[n])), env, req.timeoutMs);
    } catch (e) {
      result = { ok: false, error: e };
    }
    const ms = now() - t0;
    env.dispose();
    const stdout = env.capture.value();
    if (result.ok) emit({ type: 'test-end', runId, index, ok: true, stdout, ms });
    else emit({ type: 'test-end', runId, index, ok: false, error: errorInfo(result.error, SOLUTION_URL), stdout, ms, timedOut: result.timedOut });
  }
}

// ---------- testing mode ----------

interface Registered {
  name: string;
  fn: () => unknown;
}

type TestFile = (env: Env, subject: unknown) => Registered[];

/** The user's test file as a function: evaluate it, collecting every test() call in order. */
function testFile(js: string, subject: string): TestFile {
  const fn = new Function(...HELPER_NAMES, 'test', 'it', 'describe', subject, `${js}\n//# sourceURL=${TESTS_URL}`) as (...args: unknown[]) => void;
  return (env, value) => {
    const found: Registered[] = [];
    const prefix: string[] = [];
    const test = (name: unknown, body: unknown) => {
      if (typeof name !== 'string' || !name.trim()) throw new TypeError('test() needs a name first, like test("returns the value", async () => { ... }).');
      if (typeof body !== 'function') throw new TypeError(`test("${name}") needs a function as its second argument.`);
      found.push({ name: [...prefix, name.trim()].join(' '), fn: body as () => unknown });
    };
    const describe = (name: unknown, body: unknown) => {
      if (typeof body !== 'function') throw new TypeError('describe() needs a name and a function.');
      prefix.push(String(name));
      try {
        (body as () => void)();
      } finally {
        prefix.pop();
      }
    };
    fn(...helperValues(env), test, test, describe, value);
    return found;
  };
}

async function runTesting(req: TestingRunRequest, emit: ScriptEmit): Promise<void> {
  const { runId, subject } = req;
  const compileError = (error: ErrorInfo, where: 'tests' | 'subject' = 'tests') =>
    emit({ type: 'compile-error', runId, message: error.message, line: error.line, where });

  if (!IDENT.test(subject) || RESERVED_NAMES.has(subject)) return compileError({ message: `Invalid subject name "${subject}".` }, 'subject');

  // The code under test: one factory per version. A failure here is a content bug.
  const versions: ModuleFactory[] = [];
  for (const v of req.versions) {
    const compiled = compileTs(v.code);
    if (!compiled.ok) return compileError({ message: `The code under test (${v.name}) does not compile: ${compiled.error.message}`, line: compiled.error.line }, 'subject');
    try {
      versions.push(moduleFactory(compiled.js, [subject], SUBJECT_URL));
    } catch (e) {
      return compileError({ message: `The code under test (${v.name}) does not compile: ${errorInfo(e).message}` }, 'subject');
    }
  }

  const compiled = compileTs(req.code);
  if (!compiled.ok) return compileError(compiled.error);
  let file: TestFile;
  try {
    file = testFile(compiled.js, subject);
  } catch (e) {
    return compileError(errorInfo(e));
  }

  const load = (v: number, env: Env) => {
    const value = versions[v](env)[subject];
    if (value === undefined) throw new Error(`The code under test (${req.versions[v].name}) does not define \`${subject}\`.`);
    return value;
  };

  // Read the file once against the correct version to learn the test names.
  let names: string[];
  const probe = createEnv(req.clock);
  try {
    names = file(probe, load(0, probe)).map((t) => t.name);
  } catch (e) {
    return compileError(errorInfo(e, TESTS_URL));
  } finally {
    probe.dispose();
  }
  if (names.length === 0) return compileError({ message: 'No tests yet. Add one with test("does something", async () => { ... }).' });
  emit({ type: 'plan', runId, names });

  for (let v = 0; v < versions.length; v++) {
    for (let t = 0; t < names.length; t++) {
      const index = v * names.length + t;
      emit({ type: 'test-start', runId, index });
      const env = createEnv(req.clock);
      const t0 = now();
      let result: Awaited<ReturnType<typeof settle>>;
      try {
        const tests = file(env, load(v, env));
        const mine = tests[t];
        if (!mine || mine.name !== names[t]) throw new Error('This test was not registered the same way on every run. Call test() at the top level of the file.');
        result = await settle(mine.fn, env, req.timeoutMs);
      } catch (e) {
        result = { ok: false, error: e };
      }
      const ms = now() - t0;
      env.dispose();
      const stdout = env.capture.value();
      if (result.ok) emit({ type: 'test-end', runId, index, ok: true, stdout, ms });
      else {
        const error = errorInfo(result.error, TESTS_URL);
        if (result.timedOut && env.clock !== realClockStub && req.clock === 'fake' && env.clock.pending() > 0) {
          error.message += ` ${env.clock.pending()} fake ${env.clock.pending() === 1 ? 'timer is' : 'timers are'} still waiting: await clock.tick(ms) to run ${env.clock.pending() === 1 ? 'it' : 'them'}.`;
        }
        emit({ type: 'test-end', runId, index, ok: false, error, stdout, ms, timedOut: result.timedOut });
      }
    }
  }
}

// ---------- entry ----------

/** Run one request, reporting through `emit`. Always ends with `done` unless it stopped at a compile error. */
export async function runScript(req: ScriptRunRequest, emit: ScriptEmit): Promise<void> {
  let stopped = false;
  const guarded: ScriptEmit = (m) => {
    if (m.type === 'compile-error') stopped = true;
    emit(m);
  };
  await withRejectionGuard(() => (req.mode === 'code' ? runCode(req, guarded) : runTesting(req, guarded)));
  if (!stopped) emit({ type: 'done', runId: req.runId });
}
