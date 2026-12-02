// The fake clock for script tests (SPEC 10.3). User code and test code see fake setTimeout,
// setInterval, their clears, Date and performance; time only moves when a test awaits
// clock.tick(ms) or clock.runAll(). Microtasks are flushed with a real macrotask hop, so a promise
// chain that schedules the next timer has done so before the clock looks for it.

/** Captured at module load, before anything can shadow them. */
const realSetTimeout = globalThis.setTimeout.bind(globalThis);
const realClearTimeout = globalThis.clearTimeout.bind(globalThis);

type Hop = (cb: () => void) => void;

/**
 * One real macrotask. Every queued microtask (and every one those queue) runs before it.
 * Node: setImmediate. Workers and browsers: a MessageChannel, which nested setTimeout(0) calls
 * would otherwise clamp to 4 ms each.
 */
const hop: Hop = (() => {
  const g = globalThis as unknown as { setImmediate?: (cb: () => void) => unknown };
  if (typeof g.setImmediate === 'function') {
    const si = g.setImmediate.bind(globalThis);
    return (cb) => void si(cb);
  }
  if (typeof MessageChannel === 'function') {
    const channel = new MessageChannel();
    const queue: (() => void)[] = [];
    channel.port1.onmessage = () => queue.shift()?.();
    return (cb) => {
      queue.push(cb);
      channel.port2.postMessage(0);
    };
  }
  return (cb) => void realSetTimeout(cb, 0);
})();

/** Await every queued microtask. */
export const flushMicrotasks = (): Promise<void> => new Promise((resolve) => hop(resolve));

export { realSetTimeout, realClearTimeout };

/** Timers one tick or runAll may fire before it gives up on a timer that keeps rescheduling. */
export const TIMER_CAP = 10000;

/** Date.now() at the start of every test, so code that treats 0 as "never" still works. */
export const FAKE_EPOCH = Date.UTC(2026, 0, 1, 9, 0, 0);

interface Timer {
  id: number;
  due: number;
  seq: number;
  fn: (...args: unknown[]) => void;
  args: unknown[];
  interval?: number;
}

export interface FakeClock {
  /** Milliseconds since the test started. */
  now(): number;
  /** Move time forward by ms, running due timers in order with microtasks flushed between them. */
  tick(ms: number): Promise<void>;
  /** Run every timer, including ones those timers schedule, until none are left. */
  runAll(): Promise<void>;
  /** How many timers are waiting. */
  pending(): number;
}

export interface TimerApi {
  setTimeout: (fn: unknown, ms?: unknown, ...args: unknown[]) => number;
  setInterval: (fn: unknown, ms?: unknown, ...args: unknown[]) => number;
  clearTimeout: (id?: unknown) => void;
  clearInterval: (id?: unknown) => void;
  Date: DateConstructor;
  performance: { now(): number };
}

const delayOf = (ms: unknown) => {
  const n = Number(ms);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

const asCallback = (fn: unknown, name: string): ((...args: unknown[]) => void) => {
  if (typeof fn !== 'function') throw new TypeError(`${name} needs a function as its first argument.`);
  return fn as (...args: unknown[]) => void;
};

export interface FakeTimers {
  clock: FakeClock;
  api: TimerApi;
}

export function createFakeTimers(): FakeTimers {
  let elapsed = 0;
  let nextId = 1;
  let nextSeq = 0;
  const timers = new Map<number, Timer>();

  const add = (fn: unknown, ms: unknown, args: unknown[], repeat: boolean, name: string) => {
    const cb = asCallback(fn, name);
    const delay = delayOf(ms);
    const id = nextId++;
    // An interval of 0 would fire forever at one instant, so it repeats at least 1 ms apart.
    timers.set(id, { id, due: elapsed + delay, seq: nextSeq++, fn: cb, args, interval: repeat ? Math.max(1, delay) : undefined });
    return id;
  };
  const clear = (id: unknown) => {
    timers.delete(Number(id));
  };

  /** The earliest timer due at or before `limit`, ties broken by creation order. */
  const next = (limit: number): Timer | undefined => {
    let best: Timer | undefined;
    for (const t of timers.values()) {
      if (t.due > limit) continue;
      if (!best || t.due < best.due || (t.due === best.due && t.seq < best.seq)) best = t;
    }
    return best;
  };

  const fire = (t: Timer) => {
    elapsed = Math.max(elapsed, t.due);
    if (t.interval !== undefined) {
      t.due += t.interval;
      t.seq = nextSeq++;
    } else {
      timers.delete(t.id);
    }
    t.fn(...t.args);
  };

  const clock: FakeClock = {
    now: () => elapsed,
    pending: () => timers.size,
    async tick(ms: number) {
      const step = Number(ms);
      if (!Number.isFinite(step) || step < 0) throw new TypeError(`clock.tick needs a number of milliseconds of 0 or more, not ${String(ms)}.`);
      const target = elapsed + step;
      await flushMicrotasks();
      for (let n = 0; ; n++) {
        const t = next(target);
        if (!t) break;
        if (n >= TIMER_CAP) throw new Error(`clock.tick ran ${TIMER_CAP} timers and more keep arriving. Is a timer rescheduling itself with no delay?`);
        fire(t);
        await flushMicrotasks();
      }
      elapsed = target;
      await flushMicrotasks();
    },
    async runAll() {
      await flushMicrotasks();
      for (let n = 0; ; n++) {
        const t = next(Infinity);
        if (!t) break;
        if (n >= TIMER_CAP) throw new Error(`clock.runAll stopped after ${TIMER_CAP} timers. Something keeps scheduling new ones, such as a setInterval that is never cleared.`);
        fire(t);
        await flushMicrotasks();
      }
    },
  };

  const RealDate = Date;
  class FakeDate extends RealDate {
    constructor(...args: unknown[]) {
      if (args.length === 0) super(FAKE_EPOCH + elapsed);
      else super(...(args as [string | number | Date]));
    }
    static now() {
      return FAKE_EPOCH + elapsed;
    }
  }

  const api: TimerApi = {
    setTimeout: (fn, ms, ...args) => add(fn, ms, args, false, 'setTimeout'),
    setInterval: (fn, ms, ...args) => add(fn, ms, args, true, 'setInterval'),
    clearTimeout: clear,
    clearInterval: clear,
    Date: FakeDate as unknown as DateConstructor,
    performance: { now: () => elapsed },
  };
  return { clock, api };
}

/**
 * Real timers for `clock: 'real'`, wrapped so a throwing callback is reported to the test instead
 * of crashing the worker, and so every timer a test leaves behind is cleared when it ends.
 */
export function createRealTimers(onError: (e: unknown) => void): { api: TimerApi; dispose(): void } {
  const live = new Map<number, { kind: 'timeout' | 'interval'; handle: ReturnType<typeof setTimeout> }>();
  let nextId = 1;
  let disposed = false;
  const wrap = (cb: (...args: unknown[]) => void, args: unknown[]) => () => {
    if (disposed) return;
    try {
      cb(...args);
    } catch (e) {
      onError(e);
    }
  };
  const api: TimerApi = {
    setTimeout(fn, ms, ...args) {
      const cb = asCallback(fn, 'setTimeout');
      const id = nextId++;
      const run = wrap(cb, args);
      live.set(id, {
        kind: 'timeout',
        handle: realSetTimeout(() => {
          live.delete(id);
          run();
        }, delayOf(ms)),
      });
      return id;
    },
    setInterval(fn, ms, ...args) {
      const cb = asCallback(fn, 'setInterval');
      const id = nextId++;
      const handle = setInterval(wrap(cb, args), Math.max(1, delayOf(ms)));
      live.set(id, { kind: 'interval', handle });
      return id;
    },
    clearTimeout(id) {
      const t = live.get(Number(id));
      if (!t) return;
      if (t.kind === 'interval') clearInterval(t.handle);
      else realClearTimeout(t.handle);
      live.delete(Number(id));
    },
    clearInterval(id) {
      api.clearTimeout(id);
    },
    Date,
    performance: { now: () => performance.now() },
  };
  return {
    api,
    dispose() {
      disposed = true;
      for (const id of [...live.keys()]) api.clearTimeout(id);
    },
  };
}
