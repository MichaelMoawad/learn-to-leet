// Drill: a reusable task pool (async JavaScript, code workspace). Our own scenario.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'promise-pool',
  title: 'A reusable task pool',
  module: 'async-javascript',
  topic: 'Concurrency limits',
  difficulty: 'medium',
  minutes: 30,
  lesson: 'concurrency-limit',
  problem: {
    statement: [
      'An image uploader lets users drop in fifty photos, but the server accepts only a few uploads at a time. Write `createPool(limit)`, which returns a pool with a `run(task)` method.',
      'A task is a function that returns a promise, such as `() => upload(photo)`. `run(task)` returns a promise that settles with whatever the task settles with. The pool starts a task right away if fewer than `limit` tasks are running, and otherwise queues it. Queued tasks start in the order they were added, each as soon as a running task finishes.',
      'A task that fails must give its slot back, and its error goes to the caller of that `run`, not to anyone else.',
    ],
    examples: [
      {
        input: 'pool = createPool(2); run three tasks that each take 100 ms',
        output: 'the first two start at once and the third starts at 100 ms',
      },
      {
        input: 'pool.run(() => Promise.reject(new Error("no")))',
        output: 'the returned promise rejects with that error and the slot is free again',
      },
    ],
    constraints: ['limit is a whole number of 1 or more.', 'Never run more than limit tasks at the same time.'],
  },
  workspace: {
    kind: 'code',
    exports: ['createPool'],
    starter: `interface Pool {
  run<T>(task: () => Promise<T>): Promise<T>; // start now or queue, resolve with the task's result
  onIdle(): Promise<void>;                    // resolve when nothing is queued or running (part 2)
}

// Create a pool that runs at most limit tasks at once, starting queued ones in order.
function createPool(limit: number): Pool {
  return {
    // Start the task now if a slot is free, otherwise queue it.
    run(task) {
      // Replace this line with your version.
      return Promise.resolve(undefined as never);
    },
    // Resolve once the pool has fully drained.
    onIdle() {
      return Promise.resolve();
    },
  };
}
`,
    solution: `interface Pool {
  run<T>(task: () => Promise<T>): Promise<T>;
  onIdle(): Promise<void>;
}

function createPool(limit: number): Pool {
  let running = 0;
  const queue: (() => void)[] = [];
  let idleWaiters: (() => void)[] = [];

  // Fill every free slot, then announce idle if nothing is left.
  function pump() {
    while (running < limit && queue.length > 0) {
      running += 1;
      queue.shift()!();
    }
    if (running === 0 && queue.length === 0) {
      idleWaiters.forEach((resolve) => resolve());
      idleWaiters = [];
    }
  }

  return {
    run<T>(task: () => Promise<T>): Promise<T> {
      return new Promise<T>((resolve, reject) => {
        queue.push(() => {
          // The Promise constructor catches a task that throws before returning a promise.
          new Promise<T>((start) => start(task()))
            .then(resolve, reject)
            .finally(() => {
              running -= 1;
              pump(); // starts the next queued task before the idle check, so idle never fires early
            });
        });
        pump();
      });
    },

    onIdle(): Promise<void> {
      if (running === 0 && queue.length === 0) return Promise.resolve();
      return new Promise((resolve) => idleWaiters.push(resolve));
    },
  };
}
`,
    parts: [
      {
        title: 'Run with a concurrency limit',
        brief: [
          'Implement `run(task)`. At most `limit` tasks run at once, extra tasks wait in a first in, first out queue, and each queued task starts as soon as a slot frees up. The promise from `run` settles like the task. A rejected or throwing task must still free its slot.',
        ],
        tests: [
          {
            name: 'resolves with the task result',
            code: `const pool = createPool(2);
expect(await pool.run(() => Promise.resolve('done'))).toBe('done');`,
          },
          {
            name: 'starts only limit tasks at first',
            code: `const pool = createPool(2);
const gates = [deferred(), deferred(), deferred()];
const tasks = gates.map((gate) => spy(() => gate.promise));
tasks.forEach((task) => pool.run(task));
await flush();
expect(tasks.map((task) => task.callCount)).toEqual([1, 1, 0]);`,
          },
          {
            name: 'a queued task starts when a slot frees',
            code: `const pool = createPool(1);
const first = deferred();
const second = spy(() => Promise.resolve('b'));
pool.run(() => first.promise);
pool.run(second);
await flush();
expect(second.callCount).toBe(0);
first.resolve('a');
await flush();
expect(second.callCount).toBe(1);`,
          },
          {
            name: 'queued tasks start in the order they were added',
            code: `const pool = createPool(1);
const order = [];
const first = deferred();
pool.run(() => first.promise);
for (const name of ['b', 'c', 'd']) {
  pool.run(() => { order.push(name); return Promise.resolve(name); });
}
first.resolve();
await clock.runAll();
expect(order).toEqual(['b', 'c', 'd']);`,
          },
          {
            name: 'never has more than limit tasks in flight',
            code: `const pool = createPool(3);
let active = 0;
let peak = 0;
const task = () => {
  active += 1;
  peak = Math.max(peak, active);
  return new Promise((resolve) => setTimeout(() => { active -= 1; resolve(); }, 100));
};
for (let i = 0; i < 10; i++) pool.run(task);
await clock.runAll();
expect(peak).toBe(3);`,
          },
          {
            name: 'a rejected task passes its error on and frees its slot',
            code: `const pool = createPool(1);
const next = spy(() => Promise.resolve('ok'));
const failing = pool.run(() => Promise.reject(new Error('upload failed')));
const after = pool.run(next);
await expect(failing).rejects.toThrow('upload failed');
expect(await after).toBe('ok');
expect(next.callCount).toBe(1);`,
          },
          {
            name: 'a task that throws synchronously frees its slot too',
            code: `const pool = createPool(1);
const failing = pool.run(() => { throw new Error('bad task'); });
const after = pool.run(() => Promise.resolve('ok'));
await expect(failing).rejects.toThrow('bad task');
expect(await after).toBe('ok');`,
          },
        ],
      },
      {
        title: 'Wait until the pool is idle',
        brief: [
          'Add `onIdle()`. It returns a promise that resolves once nothing is queued and nothing is running. If the pool is already idle it resolves at once. It resolves even when some tasks failed, and the pool stays usable afterwards, so a later batch can be awaited the same way.',
        ],
        tests: [
          {
            name: 'resolves at once on a pool that has done nothing',
            code: `const pool = createPool(2);
const done = spy();
pool.onIdle().then(done);
await flush();
expect(done.callCount).toBe(1);`,
          },
          {
            name: 'waits while tasks are running',
            code: `const pool = createPool(2);
const gate = deferred();
pool.run(() => gate.promise);
const done = spy();
pool.onIdle().then(done);
await flush();
expect(done.callCount).toBe(0);
gate.resolve();
await flush();
expect(done.callCount).toBe(1);`,
          },
          {
            name: 'does not resolve while tasks are still queued',
            code: `// With limit 1, the pool is never empty between the first task ending and the second starting.
const pool = createPool(1);
const first = deferred();
const second = deferred();
pool.run(() => first.promise);
pool.run(() => second.promise);
const done = spy();
pool.onIdle().then(done);
first.resolve();
await flush();
expect(done.callCount).toBe(0);
second.resolve();
await flush();
expect(done.callCount).toBe(1);`,
          },
          {
            name: 'resolves after failures without rejecting',
            code: `const pool = createPool(2);
pool.run(() => Promise.reject(new Error('one'))).catch(() => {});
pool.run(() => Promise.reject(new Error('two'))).catch(() => {});
await expect(pool.onIdle()).resolves.toBeUndefined();`,
          },
          {
            name: 'every waiting caller is released',
            code: `const pool = createPool(1);
const gate = deferred();
pool.run(() => gate.promise);
const a = spy();
const b = spy();
pool.onIdle().then(a);
pool.onIdle().then(b);
gate.resolve();
await flush();
expect([a.callCount, b.callCount]).toEqual([1, 1]);`,
          },
          {
            name: 'the pool can be reused after going idle',
            code: `const pool = createPool(2);
await pool.run(() => Promise.resolve(1));
await pool.onIdle();
const gate = deferred();
pool.run(() => gate.promise);
const done = spy();
pool.onIdle().then(done);
await flush();
expect(done.callCount).toBe(0);
gate.resolve();
await flush();
expect(done.callCount).toBe(1);`,
          },
        ],
      },
    ],
    hints: [
      'Keep a counter of running tasks and an array of waiting jobs. `run` pushes a job and calls a helper that starts jobs while `running < limit`; the helper is also what you call whenever a task finishes.',
      'Use `.finally` (or both handlers) so success, rejection and a synchronous throw all decrement the counter and start the next job. Call `task()` inside a `new Promise` executor and resolve with its result, to catch the synchronous throw.',
      'For `onIdle`, keep a list of resolve functions. Check for idle after starting the next queued job, so with a limit of 1 you never see a false idle between two tasks.',
    ],
  },
};

export default drill;
