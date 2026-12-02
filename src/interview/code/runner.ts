// Main-thread side of the code and testing workspaces, modelled on src/sandbox/runner.ts (SPEC 4.5).
// Owns one script worker for the page. The harness fails a never-settling async test by itself;
// the watchdog here only fires when the worker is stuck in synchronous code, and then terminates
// and respawns it.
import { abortState, applyMessage, initialState, type ScriptRunState } from './results';
import type { FromScriptWorker, ScriptRunRequest } from './protocol';

/** Extra time over a test's own timeout before the worker counts as stuck. */
const WATCHDOG_GRACE_MS = 1000;
const LOAD_TIMEOUT_MS = 10000;

export type ScriptRequest = ScriptRunRequest extends infer R ? (R extends ScriptRunRequest ? Omit<R, 'runId' | 'type'> : never) : never;

export interface ScriptRunner {
  warm(): Promise<void>;
  run(req: ScriptRequest, onUpdate: (s: ScriptRunState) => void): Promise<ScriptRunState>;
  busy(): boolean;
  dispose(): void;
}

interface Active {
  state: ScriptRunState;
  timeoutMs: number;
  timer?: ReturnType<typeof setTimeout>;
  onUpdate(s: ScriptRunState): void;
  resolve(s: ScriptRunState): void;
}

export function createScriptRunner(spawnWorker: () => Worker = defaultSpawn): ScriptRunner {
  let worker: Worker | null = null;
  let ready: Promise<void> | null = null;
  let active: Active | null = null;
  let nextRunId = 0;
  let disposed = false;

  function spawn(): Promise<void> {
    const w = spawnWorker();
    worker = w;
    const promise = new Promise<void>((resolve, reject) => {
      let isReady = false;
      const fail = (msg: string) => {
        clearTimeout(loadTimer);
        w.terminate();
        if (worker === w) {
          worker = null;
          ready = null;
        }
        reject(new Error(msg));
      };
      const loadTimer = setTimeout(() => fail('The test runner took too long to start.'), LOAD_TIMEOUT_MS);
      w.onmessage = (ev: MessageEvent<FromScriptWorker>) => {
        if (ev.data.type === 'ready') {
          clearTimeout(loadTimer);
          isReady = true;
          resolve();
        } else if (worker === w) {
          onMessage(ev.data);
        }
      };
      w.onerror = (ev: ErrorEvent) => {
        ev.preventDefault();
        if (!isReady) fail(ev.message || 'The test runner failed to start.');
        else if (worker === w) abort('error', { message: `The test runner crashed (${ev.message || 'unknown error'}). It is restarting.` });
      };
    });
    promise.catch(() => {});
    ready = promise;
    return promise;
  }

  const warm = () => (disposed ? Promise.reject(new Error('Runner disposed')) : (ready ?? spawn()));

  function arm(run: Active) {
    clearTimeout(run.timer);
    run.timer = setTimeout(() => {
      if (active === run) abort('timeout', { message: `Stopped after ${run.timeoutMs / 1000} seconds. Look for a loop that never ends.` }, run.timeoutMs);
    }, run.timeoutMs + WATCHDOG_GRACE_MS);
  }

  function finish(run: Active) {
    clearTimeout(run.timer);
    if (active === run) active = null;
    run.onUpdate(run.state);
    run.resolve(run.state);
  }

  function abort(kind: 'timeout' | 'error', error: { message: string }, ms?: number) {
    const run = active;
    worker?.terminate();
    worker = null;
    ready = null;
    if (run) {
      run.state = abortState(run.state, kind, error, ms);
      finish(run);
    }
    if (!disposed) void spawn().catch(() => {});
  }

  function onMessage(m: FromScriptWorker) {
    const run = active;
    if (!run || !('runId' in m) || m.runId !== run.state.runId) return;
    if (m.type === 'crash') return abort('error', { message: `The test runner hit an internal error (${m.message}). It is restarting.` });
    run.state = applyMessage(run.state, m);
    if (m.type === 'test-start') arm(run);
    else if (m.type === 'test-end') clearTimeout(run.timer);
    if (run.state.finished) finish(run);
    else run.onUpdate(run.state);
  }

  async function run(req: ScriptRequest, onUpdate: (s: ScriptRunState) => void): Promise<ScriptRunState> {
    if (active) throw new Error('A run is already in progress.');
    await warm();
    const w = worker;
    if (!w) throw new Error('The test runner is not available.');
    const full = { ...req, type: 'run', runId: ++nextRunId } as ScriptRunRequest;
    return new Promise<ScriptRunState>((resolve) => {
      const r: Active = { state: initialState(full), timeoutMs: full.timeoutMs, onUpdate, resolve };
      active = r;
      onUpdate(r.state);
      arm(r); // also guards top-level code that never finishes
      w.postMessage(full);
    });
  }

  function dispose() {
    disposed = true;
    if (active) finish(active);
    worker?.terminate();
    worker = null;
    ready = null;
  }

  return { warm, run, busy: () => active !== null, dispose };
}

function defaultSpawn(): Worker {
  return new Worker(new URL('./script.worker.ts', import.meta.url), { type: 'module' });
}

let shared: ScriptRunner | null = null;
/** One script runner for the whole visit. */
export function getScriptRunner(): ScriptRunner {
  return (shared ??= createScriptRunner());
}
