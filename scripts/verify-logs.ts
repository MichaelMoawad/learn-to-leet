// `verify: 'logs'` for quiz questions (QuizQuestion.verify and step Quiz.verify in
// interview-schema.ts). The snippet runs as a classic, sloppy-mode script in a fresh node:vm
// context inside a child Node process, so an infinite loop can be killed and an unhandled
// rejection never reaches the process running check-content (or vitest).
//
// Semantics, as a browser runs a classic script:
// - In scope: console (log, info, warn, error, debug, dir), setTimeout, setInterval, clearTimeout,
//   clearInterval, queueMicrotask, structuredClone, plus the language built-ins (Promise, Map, ...).
// - Each console call becomes one line, formatted by util.format as Node's console.log does.
// - An uncaught error, sync (the rest of the script does not run) or async (a timer callback, a
//   microtask, an unhandled rejection), adds its constructor name, e.g. "TypeError", as a line.
//   Timers and microtasks already queued still run.
// - Timers run on a virtual clock (no real waiting) in due order, ties in the order they were set,
//   with microtasks drained after each one. Delays under 1ms count as 1ms, as in Node. The run
//   fails as "still pending" if timers are left after 60 virtual seconds, 10000 callbacks or 1
//   real second (a setInterval nobody clears).
// - The output is the lines joined by ", ", compared with options[answer] exactly.
import { spawn } from 'node:child_process';

export interface LogsRun {
  lines: string[];
  output: string;
  /** Timers were still waiting when the run stopped. */
  pending: boolean;
  /** The child process had to be killed (a loop that never ends). */
  killed: boolean;
}

const CHILD = String.raw`
const vm = require('node:vm');
const util = require('node:util');
let src = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (d) => (src += d));
process.stdin.on('end', () => { run().catch((e) => { process.stdout.write(JSON.stringify({ crash: String(e && e.stack || e) })); process.exit(0); }); });

const errorName = (e) => {
  if (e === null || e === undefined) return String(e);
  const ctor = Object(e).constructor;
  return (ctor && typeof ctor.name === 'string' && ctor.name) || 'Error';
};

async function run() {
  const lines = [];
  const timers = new Map();
  let seq = 0;
  let now = 0;
  const settle = () => new Promise((r) => setImmediate(r));
  const guard = (fn) => { try { fn(); } catch (e) { lines.push(errorName(e)); } };
  process.on('unhandledRejection', (reason) => lines.push(errorName(reason)));
  process.on('uncaughtException', (e) => lines.push(errorName(e)));

  const add = (fn, ms, args, repeat) => {
    const id = ++seq;
    const delay = Math.max(1, Number(ms) || 0);
    if (typeof fn === 'function') timers.set(id, { fn, delay, args, repeat, at: now + delay, order: id });
    return id;
  };
  const log = (...args) => lines.push(util.format(...args));
  const sandbox = {
    console: { log, info: log, warn: log, error: log, debug: log, dir: (v) => lines.push(util.inspect(v)) },
    setTimeout: (fn, ms, ...args) => add(fn, ms, args, false),
    setInterval: (fn, ms, ...args) => add(fn, ms, args, true),
    clearTimeout: (id) => { timers.delete(id); },
    clearInterval: (id) => { timers.delete(id); },
    queueMicrotask: (fn) => queueMicrotask(() => guard(fn)),
    structuredClone: (v, o) => structuredClone(v, o),
  };
  const context = vm.createContext(sandbox);
  try {
    const script = new vm.Script(src, { filename: 'quiz.js' });
    script.runInContext(context, { timeout: 1000 });
  } catch (e) {
    lines.push(errorName(e));
  }
  await settle();

  const started = Date.now();
  let runs = 0;
  let pending = false;
  while (timers.size) {
    if (Date.now() - started > 1000 || runs >= 10000 || now > 60000) { pending = true; break; }
    let next = null;
    for (const t of timers.values()) if (!next || t.at < next.at || (t.at === next.at && t.order < next.order)) next = t;
    now = next.at;
    const id = [...timers].find(([, t]) => t === next)[0];
    if (next.repeat) { next.at = now + next.delay; next.order = ++seq; } else timers.delete(id);
    guard(() => next.fn(...next.args));
    runs++;
    await settle();
  }
  process.stdout.write(JSON.stringify({ lines, pending }));
  process.exit(0);
}
`;

/** Runs `code` and collects what it logs. Rejects only when Node itself cannot start. */
export function runLogs(code: string, { killAfterMs = 4000 } = {}): Promise<LogsRun> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['-e', CHILD], { stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    let killed = false;
    const timer = setTimeout(() => {
      killed = true;
      child.kill('SIGKILL');
    }, killAfterMs);
    child.stdout.setEncoding('utf8').on('data', (d: string) => (out += d));
    child.stderr.setEncoding('utf8').on('data', (d: string) => (err += d));
    child.on('error', (e) => {
      clearTimeout(timer);
      reject(e);
    });
    child.on('close', () => {
      clearTimeout(timer);
      if (killed) return resolve({ lines: [], output: '', pending: true, killed: true });
      try {
        const res = JSON.parse(out) as { lines?: string[]; pending?: boolean; crash?: string };
        if (res.crash) return reject(new Error(`the logs runner crashed: ${res.crash}`));
        const lines = res.lines ?? [];
        resolve({ lines, output: lines.join(', '), pending: !!res.pending, killed: false });
      } catch {
        reject(new Error(`the logs runner printed no result${err ? `: ${err.trim().split('\n')[0]}` : ''}`));
      }
    });
    child.stdin.end(code);
  });
}

const letter = (i: number) => String.fromCharCode(65 + i);

/**
 * Problems with one `verify: 'logs'` question: no code, timers left pending, or logged output that
 * is not `options[answer]`. The actual output is printed so the author can fix the option or code.
 */
export async function checkLogs(q: { code?: string; options: string[]; answer: number; verify?: 'logs' }, where: string): Promise<string[]> {
  if (q.verify !== 'logs') return [];
  if (!q.code?.trim()) return [`${where}: verify "logs" needs code`];
  let run: LogsRun;
  try {
    run = await runLogs(q.code);
  } catch (e) {
    return [`${where}: ${e instanceof Error ? e.message : String(e)}`];
  }
  if (run.killed) return [`${where}: the code never finished (an endless loop?)`];
  if (run.pending) return [`${where}: timers still pending after the run settled (a setInterval never cleared?); logged so far: "${run.output}"`];
  const expected = q.options[q.answer];
  if (run.output === expected) return [];
  const other = q.options.findIndex((o, i) => i !== q.answer && o === run.output);
  if (other !== -1) {
    return [`${where}: the code logs "${run.output}", which is option ${letter(other)}, a wrong option; the answer (${letter(q.answer)}) says "${expected}"`];
  }
  return [`${where}: the code logs "${run.output}" but the answer (${letter(q.answer)}) says "${expected}"`];
}
