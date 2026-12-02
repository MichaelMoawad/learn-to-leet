// The UI workspace test kit (SPEC section 10.3). Plain JS with no imports, because the same source
// runs in two places:
// - in the browser, inside a sandboxed iframe: runner.ts imports this file with `?raw`, strips the
//   final `export` line and inlines it into the page under test (see bootFrame below);
// - in Node, for check-content: check.ts imports it normally and drives a happy-dom window.
// Keep it free of closing script tags and of any syntax a 2022 browser cannot run.
//
// What a test body sees (ScriptTest in interview-schema.ts), plus the page's own globals:
//   expect, clock, flush, spy, deferred,
//   $, $$, getByRole, queryByRole, getAllByRole, getByText, getByLabelText,
//   click, type, clear, press, focus, hover, unhover
// The event helpers dispatch synchronously and return a promise that resolves once queued
// microtasks have run, so `await click(el)` lets promise callbacks finish first.

const KIT_NAMES = [
  'expect', 'clock', 'flush', 'spy', 'deferred',
  '$', '$$', 'getByRole', 'queryByRole', 'getAllByRole', 'getByText', 'getByLabelText',
  'click', 'type', 'clear', 'press', 'focus', 'hover', 'unhover',
];

const LOOP_GUARD = '__ltlLoopGuard';
const FAKE_EPOCH = 1767225600000; // Date.now() under the fake clock starts at 2026-01-01T00:00:00Z
const LOG_CAP = 10 * 1024;
const NEVER_FINISHED = 'This test never finished: a promise never settled';

// ---------------------------------------------------------------------------------------------
// Formatting values for messages
// ---------------------------------------------------------------------------------------------

function isNode(v) {
  return v !== null && typeof v === 'object' && typeof v.nodeType === 'number' && typeof v.nodeName === 'string';
}

function describeElement(el) {
  if (el.nodeType === 3) return '#text ' + JSON.stringify(clip(el.data, 40));
  if (el.nodeType === 9) return '#document';
  if (el.nodeType !== 1) return el.nodeName;
  let s = '<' + el.localName;
  const keep = ['id', 'class', 'role', 'aria-label', 'aria-checked', 'aria-pressed', 'aria-selected', 'type', 'name'];
  for (const a of keep) {
    const v = el.getAttribute(a);
    if (v !== null) s += ' ' + a + '="' + clip(v, 30) + '"';
  }
  return s + '>';
}

function clip(s, n) {
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
}

function fmt(v, depth) {
  depth = depth || 0;
  if (typeof v === 'string') return JSON.stringify(v);
  if (v === undefined) return 'undefined';
  if (v === null || typeof v === 'number' || typeof v === 'boolean') return Object.is(v, -0) ? '-0' : String(v);
  if (typeof v === 'bigint') return v + 'n';
  if (typeof v === 'symbol') return v.toString();
  if (typeof v === 'function') return v.name ? 'function ' + v.name : 'a function';
  if (isNode(v)) return describeElement(v);
  if (isErrorLike(v)) return errorText(v);
  if (depth > 2) return Array.isArray(v) ? '[...]' : '{...}';
  if (Array.isArray(v)) return clip('[' + v.map((x) => fmt(x, depth + 1)).join(', ') + ']', 200);
  const tag = Object.prototype.toString.call(v);
  if (tag === '[object Map]') return clip('Map {' + Array.from(v, ([k, x]) => fmt(k, depth + 1) + ' => ' + fmt(x, depth + 1)).join(', ') + '}', 200);
  if (tag === '[object Set]') return clip('Set {' + Array.from(v, (x) => fmt(x, depth + 1)).join(', ') + '}', 200);
  if (tag === '[object Date]') return 'Date(' + v.toISOString() + ')';
  if (tag === '[object Promise]') return 'a Promise';
  if (typeof v.length === 'number' && typeof v.item === 'function') return clip('[' + Array.from(v, (x) => fmt(x, depth + 1)).join(', ') + ']', 200);
  const keys = Object.keys(v);
  return clip('{' + keys.map((k) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)) + ': ' + fmt(v[k], depth + 1)).join(', ') + '}', 200);
}

function isErrorLike(v) {
  return v !== null && typeof v === 'object' && typeof v.message === 'string' && typeof v.name === 'string' && 'stack' in v;
}

/** "TypeError: x is null", or just the message for a plain Error. */
function errorText(e) {
  if (!isErrorLike(e)) return String(e);
  return e.name === 'Error' || e.name === 'AssertionError' ? e.message : e.name + ': ' + e.message;
}

/** Line in the user's JS, from a stack trace that names it (see sourceURL in bootFrame and check.ts). */
function userLine(e) {
  const stack = e && typeof e.stack === 'string' ? e.stack : '';
  const m = /your-code\.js:(\d+)/.exec(stack);
  return m ? Number(m[1]) : undefined;
}

function withLine(e) {
  const line = (e && e.__line) || userLine(e);
  return errorText(e) + (line ? ' (line ' + line + ')' : '');
}

// ---------------------------------------------------------------------------------------------
// expect
// ---------------------------------------------------------------------------------------------

function assertionError(message) {
  const e = new Error(message);
  e.name = 'AssertionError';
  return e;
}

function kitError(message) {
  const e = new Error(message);
  e.__kit = true;
  return e;
}

function deepEqual(a, b, seen) {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) {
    return typeof a === 'number' && typeof b === 'number' && Number.isNaN(a) && Number.isNaN(b);
  }
  const ta = Object.prototype.toString.call(a);
  if (ta !== Object.prototype.toString.call(b)) return false;
  if (isNode(a) || isNode(b)) return a === b;
  seen = seen || [];
  for (const [x, y] of seen) if (x === a && y === b) return true;
  seen.push([a, b]);
  if (ta === '[object Date]') return a.getTime() === b.getTime();
  if (ta === '[object Map]') {
    if (a.size !== b.size) return false;
    for (const [k, v] of a) if (!b.has(k) || !deepEqual(v, b.get(k), seen)) return false;
    return true;
  }
  if (ta === '[object Set]') {
    if (a.size !== b.size) return false;
    for (const v of a) if (!b.has(v)) return false;
    return true;
  }
  if (Array.isArray(a)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (!deepEqual(a[i], b[i], seen)) return false;
    return true;
  }
  const ka = Object.keys(a).filter((k) => a[k] !== undefined);
  const kb = Object.keys(b).filter((k) => b[k] !== undefined);
  if (ka.length !== kb.length) return false;
  for (const k of ka) if (!Object.prototype.hasOwnProperty.call(b, k) || !deepEqual(a[k], b[k], seen)) return false;
  return true;
}

function errorMatches(err, expected) {
  if (expected === undefined) return true;
  const msg = isErrorLike(err) ? err.message : String(err);
  if (expected instanceof RegExp || Object.prototype.toString.call(expected) === '[object RegExp]') return expected.test(msg);
  return msg.includes(String(expected));
}

function asSpy(v, matcher) {
  if (typeof v !== 'function' || !Array.isArray(v.calls)) throw assertionError(matcher + ' needs a spy, made with spy(), but got ' + fmt(v) + '.');
  return v;
}

function makeMatchers(actual, negate) {
  const check = (pass, failMessage, negMessage) => {
    if (pass === negate) throw assertionError(negate ? negMessage : failMessage);
  };
  return {
    toBe(expected) {
      check(Object.is(actual, expected), 'Expected ' + fmt(expected) + ' but got ' + fmt(actual), 'Expected anything but ' + fmt(expected));
    },
    toEqual(expected) {
      check(deepEqual(actual, expected), 'Expected ' + fmt(expected) + ' but got ' + fmt(actual), 'Expected anything but ' + fmt(expected));
    },
    toBeTruthy() {
      check(!!actual, 'Expected a truthy value but got ' + fmt(actual), 'Expected a falsy value but got ' + fmt(actual));
    },
    toBeFalsy() {
      check(!actual, 'Expected a falsy value but got ' + fmt(actual), 'Expected a truthy value but got ' + fmt(actual));
    },
    toBeNull() {
      check(actual === null, 'Expected null but got ' + fmt(actual), 'Expected a value other than null');
    },
    toBeUndefined() {
      check(actual === undefined, 'Expected undefined but got ' + fmt(actual), 'Expected a value, but got undefined');
    },
    toBeDefined() {
      check(actual !== undefined, 'Expected a value, but got undefined', 'Expected undefined but got ' + fmt(actual));
    },
    toBeGreaterThan(n) {
      check(actual > n, 'Expected more than ' + fmt(n) + ' but got ' + fmt(actual), 'Expected ' + fmt(n) + ' or less but got ' + fmt(actual));
    },
    toBeGreaterThanOrEqual(n) {
      check(actual >= n, 'Expected ' + fmt(n) + ' or more but got ' + fmt(actual), 'Expected less than ' + fmt(n) + ' but got ' + fmt(actual));
    },
    toBeLessThan(n) {
      check(actual < n, 'Expected less than ' + fmt(n) + ' but got ' + fmt(actual), 'Expected ' + fmt(n) + ' or more but got ' + fmt(actual));
    },
    toBeLessThanOrEqual(n) {
      check(actual <= n, 'Expected ' + fmt(n) + ' or less but got ' + fmt(actual), 'Expected more than ' + fmt(n) + ' but got ' + fmt(actual));
    },
    toHaveBeenCalled() {
      const s = asSpy(actual, 'toHaveBeenCalled');
      check(s.callCount > 0, 'Expected the spy to have been called, but it was never called', 'Expected the spy not to be called, but it was called ' + s.callCount + (s.callCount === 1 ? ' time' : ' times'));
    },
    toHaveBeenCalledTimes(n) {
      const s = asSpy(actual, 'toHaveBeenCalledTimes');
      check(s.callCount === n, 'Expected ' + n + (n === 1 ? ' call' : ' calls') + ' but got ' + s.callCount, 'Expected a call count other than ' + n);
    },
    toHaveBeenCalledWith(...args) {
      const s = asSpy(actual, 'toHaveBeenCalledWith');
      const seen = s.calls.length ? s.calls.map((c) => fmt(c)).join(', ') : 'no calls';
      check(s.calls.some((c) => deepEqual(c, args)), 'Expected a call with ' + fmt(args) + ' but got ' + seen, 'Expected no call with ' + fmt(args));
    },
    toBeCloseTo(expected, digits) {
      const d = digits === undefined ? 2 : digits;
      const pass = typeof actual === 'number' && Math.abs(actual - expected) < Math.pow(10, -d) / 2;
      check(pass, 'Expected ' + fmt(expected) + ' (to ' + d + ' decimal places) but got ' + fmt(actual), 'Expected a number not close to ' + fmt(expected) + ' but got ' + fmt(actual));
    },
    toBeInstanceOf(Ctor) {
      const pass = actual !== null && actual !== undefined && actual instanceof Ctor;
      check(pass, 'Expected an instance of ' + (Ctor && Ctor.name) + ' but got ' + fmt(actual), 'Expected something that is not an instance of ' + (Ctor && Ctor.name));
    },
    toHaveLength(n) {
      const len = actual !== null && actual !== undefined ? actual.length : undefined;
      if (typeof len !== 'number') throw assertionError('Expected a value with a length but got ' + fmt(actual));
      check(len === n, 'Expected length ' + n + ' but got ' + len, 'Expected a length other than ' + n);
    },
    toContain(item) {
      let pass;
      if (typeof actual === 'string') pass = actual.includes(String(item));
      else if (actual && typeof actual[Symbol.iterator] === 'function') pass = Array.from(actual).some((x) => Object.is(x, item));
      else throw assertionError('Expected a string or a list but got ' + fmt(actual));
      check(pass, 'Expected ' + fmt(actual) + ' to contain ' + fmt(item), 'Expected ' + fmt(actual) + ' not to contain ' + fmt(item));
    },
    toThrow(expected) {
      if (typeof actual !== 'function') throw assertionError('Expected a function to call but got ' + fmt(actual));
      let threw = false;
      let err;
      try {
        actual();
      } catch (e) {
        threw = true;
        err = e;
      }
      const want = expected === undefined ? '' : ' an error containing ' + fmt(expected instanceof RegExp ? String(expected) : String(expected));
      if (negate) {
        if (threw && errorMatches(err, expected)) throw assertionError('Expected the function not to throw' + want + ', but it threw ' + fmt(errorText(err)));
        return;
      }
      if (!threw) throw assertionError('Expected the function to throw' + want + ', but it did not throw');
      if (!errorMatches(err, expected)) throw assertionError('Expected' + want + ' but got ' + fmt(isErrorLike(err) ? err.message : String(err)));
    },
  };
}

function expect(actual) {
  const m = makeMatchers(actual, false);
  m.not = makeMatchers(actual, true);
  const viaPromise = (settle) => {
    const wrap = (negate) => {
      const out = {};
      for (const key of Object.keys(makeMatchers(undefined, false))) {
        out[key] = async (...args) => {
          const value = await settle();
          const matchers = makeMatchers(value, negate);
          matchers[key](...args);
        };
      }
      return out;
    };
    const o = wrap(false);
    o.not = wrap(true);
    return o;
  };
  m.resolves = viaPromise(async () => {
    try {
      return await actual;
    } catch (e) {
      throw assertionError('Expected the promise to resolve but it rejected with ' + fmt(errorText(e)));
    }
  });
  const rejects = viaPromise(async () => {
    let value;
    try {
      value = await actual;
    } catch (e) {
      return () => {
        throw e;
      };
    }
    throw assertionError('Expected the promise to reject but it resolved with ' + fmt(value));
  });
  m.rejects = rejects;
  return m;
}

// ---------------------------------------------------------------------------------------------
// spy and deferred
// ---------------------------------------------------------------------------------------------

function spy(impl) {
  const f = function (...args) {
    f.calls.push(args);
    f.callCount += 1;
    return impl ? impl.apply(this, args) : undefined;
  };
  f.calls = [];
  f.callCount = 0;
  return f;
}

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

// ---------------------------------------------------------------------------------------------
// Fake clock
// ---------------------------------------------------------------------------------------------

/**
 * Replaces setTimeout, setInterval, their clears, requestAnimationFrame (a 16 ms timer),
 * Date.now and performance.now on `win`. Timers fire in order of due time, then creation.
 */
function createFakeClock(win, flushMicrotasks, onTimerError) {
  let now = 0;
  let seq = 0;
  let nextId = 1;
  const timers = new Map();
  const TICK_CAP = 10000;
  const RUN_ALL_CAP = 1000;

  const add = (fn, ms, args, repeat) => {
    if (typeof fn !== 'function') {
      const src = String(fn);
      fn = () => win.eval(src);
    }
    const delay = Math.max(0, Number(ms) || 0);
    const id = nextId++;
    timers.set(id, { id, at: now + delay, seq: seq++, fn, args, every: repeat ? Math.max(1, delay) : 0 });
    return id;
  };
  const remove = (id) => {
    timers.delete(id);
  };
  const nextDue = (limit) => {
    let best = null;
    for (const t of timers.values()) {
      if (t.at > limit) continue;
      if (!best || t.at < best.at || (t.at === best.at && t.seq < best.seq)) best = t;
    }
    return best;
  };
  const fire = (t) => {
    if (t.every) {
      t.at += t.every;
      t.seq = seq++;
    } else {
      timers.delete(t.id);
    }
    try {
      t.fn.apply(win, t.args);
    } catch (e) {
      onTimerError(e);
    }
  };

  const install = () => {
    win.setTimeout = (fn, ms, ...args) => add(fn, ms, args, false);
    win.setInterval = (fn, ms, ...args) => add(fn, ms, args, true);
    win.clearTimeout = remove;
    win.clearInterval = remove;
    win.requestAnimationFrame = (fn) => add(() => fn(now), 16, [], false);
    win.cancelAnimationFrame = remove;
    win.Date.now = () => FAKE_EPOCH + now;
    const realPerf = win.performance;
    const fakePerf = { now: () => now, timeOrigin: FAKE_EPOCH, toJSON: () => ({ timeOrigin: FAKE_EPOCH }) };
    for (const k of ['mark', 'measure', 'getEntries', 'getEntriesByName', 'getEntriesByType', 'clearMarks', 'clearMeasures']) {
      if (realPerf && typeof realPerf[k] === 'function') fakePerf[k] = realPerf[k].bind(realPerf);
    }
    try {
      Object.defineProperty(win, 'performance', { value: fakePerf, configurable: true, writable: true });
    } catch {
      // A browser that will not let us replace it still gets the fake now().
      realPerf.now = fakePerf.now;
    }
  };

  const clock = {
    now: () => now,
    pending: () => timers.size,
    async tick(ms) {
      const target = now + Math.max(0, Number(ms) || 0);
      let count = 0;
      await flushMicrotasks();
      for (;;) {
        const t = nextDue(target);
        if (!t) break;
        if (++count > TICK_CAP) {
          throw kitError('clock.tick stopped after ' + TICK_CAP + ' timers. A timer keeps scheduling another one with no delay.');
        }
        now = t.at;
        fire(t);
        await flushMicrotasks();
      }
      now = target;
      await flushMicrotasks();
    },
    async runAll() {
      let count = 0;
      await flushMicrotasks();
      for (;;) {
        const t = nextDue(Infinity);
        if (!t) break;
        if (++count > RUN_ALL_CAP) {
          throw kitError('clock.runAll stopped after ' + RUN_ALL_CAP + ' timers. An interval, or a timer that schedules itself, never runs out; use clock.tick(ms) instead.');
        }
        now = Math.max(now, t.at);
        fire(t);
        await flushMicrotasks();
      }
    },
  };
  return { clock, install };
}

// ---------------------------------------------------------------------------------------------
// Loop guard
// ---------------------------------------------------------------------------------------------

/**
 * Rewrites `while (c)` as `while (__ltlLoopGuard() && (c))`, `for (a; c; b)` as
 * `for (a; __ltlLoopGuard() && (c); b)`, and puts a guard call at the top of a braced `for ... of`
 * or `for ... in` body. `do { } while (c)` is covered by its `while`. Strings, template literals,
 * comments and regular expressions are skipped. The rewrite never adds a line break, so line
 * numbers in errors still match the user's code.
 */
function guardLoops(src) {
  const G = LOOP_GUARD + '()';
  const out = [];
  let i = 0;
  const n = src.length;
  let lastSig = ''; // last significant token, to tell a regex from a division
  const isIdStart = (c) => /[A-Za-z_$]/.test(c);
  const isId = (c) => /[\w$]/.test(c);
  const regexAllowedAfter = (tok) =>
    tok === '' || /^[([{,;:?!&|^~=<>+\-*%]$/.test(tok) || tok === '=>' ||
    /^(return|typeof|instanceof|in|of|new|delete|void|throw|case|do|else|yield|await)$/.test(tok);

  // Returns the index just past the string, template, comment or regex starting at j, or -1.
  const skipLiteral = (j, allowRegex) => {
    const c = src[j];
    if (c === '"' || c === "'") {
      j++;
      while (j < n && src[j] !== c) {
        if (src[j] === '\\') j++;
        else if (src[j] === '\n') break;
        j++;
      }
      return j + 1;
    }
    if (c === '`') {
      j++;
      while (j < n && src[j] !== '`') {
        if (src[j] === '\\') j += 2;
        else if (src[j] === '$' && src[j + 1] === '{') j = skipBalanced(j + 1, '{', '}');
        else j++;
      }
      return j + 1;
    }
    if (c === '/' && src[j + 1] === '/') {
      while (j < n && src[j] !== '\n') j++;
      return j;
    }
    if (c === '/' && src[j + 1] === '*') {
      const end = src.indexOf('*/', j + 2);
      return end < 0 ? n : end + 2;
    }
    if (c === '/' && allowRegex) {
      j++;
      let inClass = false;
      while (j < n && src[j] !== '\n') {
        if (src[j] === '\\') j++;
        else if (src[j] === '[') inClass = true;
        else if (src[j] === ']') inClass = false;
        else if (src[j] === '/' && !inClass) break;
        j++;
      }
      j++;
      while (j < n && isId(src[j])) j++;
      return j;
    }
    return -1;
  };
  // From an opening bracket at j, returns the index just past its match.
  function skipBalanced(j, open, close) {
    let depth = 0;
    let prev = '';
    while (j < n) {
      const c = src[j];
      const lit = skipLiteral(j, regexAllowedAfter(prev));
      if (lit >= 0) {
        j = lit;
        prev = 'x';
        continue;
      }
      if (c === open) depth++;
      else if (c === close) {
        depth--;
        if (depth === 0) return j + 1;
      }
      if (!/\s/.test(c)) prev = c;
      j++;
    }
    return n;
  }
  // Splits a for header (without its parens) on top-level semicolons, skipping quoted text.
  const splitHeader = (h) => {
    const parts = [];
    let depth = 0;
    let start = 0;
    let j = 0;
    while (j < h.length) {
      const c = h[j];
      if (c === '"' || c === "'" || c === '`') {
        j++;
        while (j < h.length && h[j] !== c) j += h[j] === '\\' ? 2 : 1;
        j++;
        continue;
      }
      if (c === '(' || c === '[' || c === '{') depth++;
      else if (c === ')' || c === ']' || c === '}') depth--;
      else if (c === ';' && depth === 0) {
        parts.push(h.slice(start, j));
        start = j + 1;
      }
      j++;
    }
    parts.push(h.slice(start));
    return parts;
  };
  const skipSpace = (j) => {
    for (;;) {
      while (j < n && /\s/.test(src[j])) j++;
      if (src[j] === '/' && (src[j + 1] === '/' || src[j + 1] === '*')) {
        j = skipLiteral(j, false);
        continue;
      }
      return j;
    }
  };

  while (i < n) {
    const c = src[i];
    const lit = skipLiteral(i, regexAllowedAfter(lastSig));
    if (lit >= 0) {
      out.push(src.slice(i, lit));
      const wasComment = c === '/' && (src[i + 1] === '/' || src[i + 1] === '*');
      if (!wasComment) lastSig = 'x';
      i = lit;
      continue;
    }
    if (isIdStart(c) && !isId(src[i - 1] || '')) {
      let j = i;
      while (j < n && isId(src[j])) j++;
      const word = src.slice(i, j);
      const afterDot = lastSig === '.' || lastSig === '?.';
      if (!afterDot && (word === 'while' || word === 'for')) {
        let k = skipSpace(j);
        let head = src.slice(i, k);
        if (word === 'for' && src.slice(k, k + 5) === 'await') {
          const k2 = skipSpace(k + 5);
          head = src.slice(i, k2);
          k = k2;
        }
        if (src[k] === '(') {
          const close = skipBalanced(k, '(', ')');
          const inner = src.slice(k + 1, close - 1);
          if (word === 'while') {
            out.push(head + '(' + G + ' && (' + guardLoops(inner) + '))');
            i = close;
            lastSig = ')';
            continue;
          }
          const parts = splitHeader(inner);
          if (parts.length === 3) {
            const cond = parts[1].trim() === '' ? 'true' : parts[1];
            out.push(head + '(' + guardLoops(parts[0]) + ';' + G + ' && (' + guardLoops(cond) + ');' + guardLoops(parts[2]) + ')');
            i = close;
            lastSig = ')';
            continue;
          }
          // for ... of / for ... in: guard the top of a braced body.
          const b = skipSpace(close);
          out.push(head + '(' + guardLoops(inner) + ')' + src.slice(close, b));
          if (src[b] === '{') {
            out.push('{' + G + ';');
            i = b + 1;
            lastSig = '{';
          } else {
            i = b;
            lastSig = ')';
          }
          continue;
        }
      }
      out.push(word);
      lastSig = word;
      i = j;
      continue;
    }
    out.push(c);
    if (!/\s/.test(c)) lastSig = c === '.' && src[i - 1] === '?' ? '?.' : c === '>' && src[i - 1] === '=' ? '=>' : c;
    i++;
  }
  return out.join('');
}

/** The function the rewritten loops call. Throws once a single run of synchronous work passes the budget. */
function makeLoopGuard(realNow, macrotask, budgetMs) {
  let start = -1;
  let count = 0;
  return function loopGuard() {
    if (start < 0) {
      start = realNow();
      count = 0;
      // Reset only when the event loop gets a turn, so a loop that awaits forever still trips it.
      macrotask(() => {
        start = -1;
      });
    }
    if ((++count & 1023) === 0 && realNow() - start > budgetMs) {
      start = -1;
      throw new Error('This looks like an infinite loop: a loop kept running for ' + budgetMs + ' ms. Check that its condition can become false.');
    }
    return true;
  };
}

// ---------------------------------------------------------------------------------------------
// DOM queries
// ---------------------------------------------------------------------------------------------

const NAME_FROM_CONTENT = new Set([
  'button', 'cell', 'checkbox', 'columnheader', 'gridcell', 'heading', 'link', 'menuitem', 'menuitemcheckbox',
  'menuitemradio', 'option', 'radio', 'row', 'rowheader', 'switch', 'tab', 'tooltip', 'treeitem',
]);
const BLOCK_TAGS = new Set(['address', 'article', 'aside', 'blockquote', 'br', 'dd', 'div', 'dl', 'dt', 'fieldset', 'figcaption', 'figure', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hr', 'li', 'main', 'nav', 'ol', 'p', 'pre', 'section', 'table', 'td', 'th', 'tr', 'ul']);
const LANDMARK_SCOPE = 'article, aside, main, nav, section';

const norm = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();

function createDom(win) {
  const doc = win.document;

  const styleOf = (el) => {
    try {
      return win.getComputedStyle(el);
    } catch {
      return null;
    }
  };

  /** Hidden from the accessibility tree: hidden, aria-hidden, display none, or visibility hidden. */
  const isHidden = (el) => {
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      if (n.hidden || n.getAttribute('aria-hidden') === 'true') return true;
      const s = styleOf(n);
      if (s && s.display === 'none') return true;
      if (n === el && s && s.visibility === 'hidden') return true;
    }
    return false;
  };

  const implicitRole = (el) => {
    const tag = el.localName;
    switch (tag) {
      case 'button':
        return 'button';
      case 'a':
      case 'area':
        return el.hasAttribute('href') ? 'link' : null;
      case 'input': {
        const t = (el.getAttribute('type') || 'text').toLowerCase();
        if (t === 'button' || t === 'submit' || t === 'reset' || t === 'image') return 'button';
        if (t === 'checkbox') return 'checkbox';
        if (t === 'radio') return 'radio';
        if (t === 'range') return 'slider';
        if (t === 'number') return 'spinbutton';
        if (t === 'hidden' || t === 'password' || t === 'color' || t === 'file' || t === 'date' || t === 'time') return null;
        if (el.hasAttribute('list')) return 'combobox';
        return t === 'search' ? 'searchbox' : 'textbox';
      }
      case 'textarea':
        return 'textbox';
      case 'select':
        return el.multiple || Number(el.getAttribute('size')) > 1 ? 'listbox' : 'combobox';
      case 'option':
        return 'option';
      case 'optgroup':
      case 'fieldset':
      case 'details':
        return 'group';
      case 'h1':
      case 'h2':
      case 'h3':
      case 'h4':
      case 'h5':
      case 'h6':
        return 'heading';
      case 'ul':
      case 'ol':
      case 'menu':
        return 'list';
      case 'li':
        return 'listitem';
      case 'nav':
        return 'navigation';
      case 'main':
        return 'main';
      case 'aside':
        return 'complementary';
      case 'header':
        return el.parentElement && el.parentElement.closest(LANDMARK_SCOPE) ? null : 'banner';
      case 'footer':
        return el.parentElement && el.parentElement.closest(LANDMARK_SCOPE) ? null : 'contentinfo';
      case 'form':
        return 'form';
      case 'section':
        return el.hasAttribute('aria-label') || el.hasAttribute('aria-labelledby') ? 'region' : null;
      case 'article':
        return 'article';
      case 'dialog':
        return 'dialog';
      case 'img':
        return el.getAttribute('alt') === '' ? 'presentation' : 'img';
      case 'table':
        return 'table';
      case 'tr':
        return 'row';
      case 'td':
        return el.closest('[role=grid],[role=treegrid]') ? 'gridcell' : 'cell';
      case 'th':
        return el.getAttribute('scope') === 'row' ? 'rowheader' : 'columnheader';
      case 'thead':
      case 'tbody':
      case 'tfoot':
        return 'rowgroup';
      case 'progress':
        return 'progressbar';
      case 'meter':
        return 'meter';
      case 'output':
        return 'status';
      case 'hr':
        return 'separator';
      case 'dt':
        return 'term';
      case 'dd':
        return 'definition';
      default:
        return null;
    }
  };

  const roleOf = (el) => {
    const explicit = norm(el.getAttribute('role')).split(' ')[0];
    return explicit || implicitRole(el);
  };

  const byIdText = (ids, visited) =>
    norm(
      ids
        .split(/\s+/)
        .map((id) => doc.getElementById(id))
        .filter(Boolean)
        .map((n) => textName(n, visited, true))
        .join(' '),
    );

  /** Text alternative of a subtree, in the spirit of accname "name from content". */
  function textName(node, visited, fromLabelledBy) {
    if (node.nodeType === 3) return node.data;
    if (node.nodeType !== 1) return '';
    if (visited.has(node)) return '';
    visited.add(node);
    if (!fromLabelledBy && isHidden(node)) return '';
    const tag = node.localName;
    if (tag === 'script' || tag === 'style' || tag === 'template') return '';
    const label = node.getAttribute('aria-label');
    if (label && norm(label)) return label;
    if (tag === 'img' || tag === 'area') return node.getAttribute('alt') || '';
    if (tag === 'input') {
      const t = (node.getAttribute('type') || 'text').toLowerCase();
      if (t === 'button' || t === 'submit' || t === 'reset') return node.value;
      return t === 'checkbox' || t === 'radio' ? '' : node.value || '';
    }
    if (tag === 'select') {
      const opt = node.selectedOptions && node.selectedOptions[0];
      return opt ? opt.textContent : '';
    }
    let s = '';
    for (const child of node.childNodes) s += textName(child, visited, false);
    return BLOCK_TAGS.has(tag) ? ' ' + s + ' ' : s;
  }

  const isLabelable = (el) => /^(input|select|textarea|button|meter|output|progress)$/.test(el.localName);

  const labelsOf = (el) => {
    if (el.labels && el.labels.length) return Array.from(el.labels);
    const out = [];
    if (el.id) {
      for (const l of doc.querySelectorAll('label[for]')) if (l.getAttribute('for') === el.id) out.push(l);
    }
    const wrap = el.closest('label');
    if (wrap && !out.includes(wrap)) out.push(wrap);
    return out;
  };

  const accessibleName = (el) => {
    const visited = new Set();
    const lb = el.getAttribute('aria-labelledby');
    if (lb) {
      const t = byIdText(lb, visited);
      if (t) return t;
    }
    const al = el.getAttribute('aria-label');
    if (al && norm(al)) return norm(al);
    const tag = el.localName;
    const type = (el.getAttribute('type') || '').toLowerCase();
    if (tag === 'input' && (type === 'button' || type === 'submit' || type === 'reset')) {
      return norm(el.value || (type === 'submit' ? 'Submit' : type === 'reset' ? 'Reset' : ''));
    }
    if (tag === 'input' && type === 'image') return norm(el.getAttribute('alt') || 'Submit');
    if (isLabelable(el) && tag !== 'button') {
      const ls = labelsOf(el);
      if (ls.length) {
        visited.add(el);
        const t = norm(ls.map((l) => textName(l, visited, true)).join(' '));
        if (t) return t;
      }
    }
    if (tag === 'img' || tag === 'area') return norm(el.getAttribute('alt') || el.getAttribute('title') || '');
    if (tag === 'fieldset') {
      const legend = el.querySelector(':scope > legend');
      if (legend) return norm(textName(legend, visited, true));
    }
    if (tag === 'table') {
      const cap = el.querySelector(':scope > caption');
      if (cap) return norm(textName(cap, visited, true));
    }
    const role = roleOf(el);
    if (NAME_FROM_CONTENT.has(role) || tag === 'button' || /^h[1-6]$/.test(tag)) {
      const t = norm(textName(el, visited, true));
      if (t) return t;
    }
    if (el.getAttribute('title')) return norm(el.getAttribute('title'));
    if ((tag === 'input' || tag === 'textarea') && el.getAttribute('placeholder')) return norm(el.getAttribute('placeholder'));
    return '';
  };

  const matches = (text, matcher, el) => {
    if (matcher === undefined) return true;
    if (typeof matcher === 'function') return !!matcher(text, el);
    if (matcher instanceof RegExp || Object.prototype.toString.call(matcher) === '[object RegExp]') return matcher.test(text);
    return text === norm(matcher);
  };
  const describeMatcher = (m) => (typeof m === 'string' ? JSON.stringify(m) : String(m));

  const ariaState = (el, attr, native) => {
    const v = el.getAttribute(attr);
    if (v !== null) return v === 'true' ? true : v === 'mixed' ? 'mixed' : false;
    return native;
  };
  const stateFilter = (el, opts) => {
    if (opts.checked !== undefined) {
      const native = el.localName === 'input' && (el.type === 'checkbox' || el.type === 'radio') ? el.checked : false;
      if (ariaState(el, 'aria-checked', native) !== opts.checked) return false;
    }
    if (opts.selected !== undefined) {
      const native = el.localName === 'option' ? el.selected : false;
      if (ariaState(el, 'aria-selected', native) !== opts.selected) return false;
    }
    if (opts.pressed !== undefined && ariaState(el, 'aria-pressed', false) !== opts.pressed) return false;
    if (opts.expanded !== undefined && ariaState(el, 'aria-expanded', false) !== opts.expanded) return false;
    if (opts.level !== undefined) {
      const lvl = el.getAttribute('aria-level') || (/^h([1-6])$/.exec(el.localName) || [])[1];
      if (Number(lvl) !== opts.level) return false;
    }
    return true;
  };

  const all = () => Array.from(doc.querySelectorAll('*'));

  const getAllByRole = (role, opts) => {
    opts = opts || {};
    return all().filter(
      (el) => roleOf(el) === role && (opts.hidden || !isHidden(el)) && stateFilter(el, opts) && matches(accessibleName(el), opts.name, el),
    );
  };

  const roleQuery = (role, opts) => {
    opts = opts || {};
    const found = getAllByRole(role, opts);
    const what = 'role ' + JSON.stringify(role) + (opts.name !== undefined ? ' and name ' + describeMatcher(opts.name) : '');
    if (found.length > 1) {
      throw kitError('Found ' + found.length + ' elements with ' + what + '. Pass { name } to pick one, or use getAllByRole.');
    }
    return { found: found[0] || null, what };
  };

  const queryByRole = (role, opts) => roleQuery(role, opts).found;

  const getByRole = (role, opts) => {
    const { found, what } = roleQuery(role, opts);
    if (found) return found;
    const sameRole = getAllByRole(role, {});
    let more;
    if (sameRole.length) {
      more = ' Elements with role ' + JSON.stringify(role) + ': ' + sameRole.slice(0, 8).map((el) => JSON.stringify(accessibleName(el))).join(', ') + '.';
    } else {
      const hidden = getAllByRole(role, { hidden: true });
      more = hidden.length
        ? ' There are ' + hidden.length + ' with that role, but they are hidden.'
        : ' Nothing on the page has role ' + JSON.stringify(role) + '.';
    }
    throw kitError('Could not find an element with ' + what + '.' + more);
  };

  const getByText = (text) => {
    const hits = all().filter((el) => {
      if (/^(script|style|template|head|html)$/.test(el.localName)) return false;
      return matches(norm(el.textContent), text, el) && !isHidden(el);
    });
    const deepest = hits.filter((el) => !hits.some((other) => other !== el && el.contains(other)));
    if (deepest.length === 0) throw kitError('Could not find an element with the text ' + describeMatcher(text) + '.');
    if (deepest.length > 1) throw kitError('Found ' + deepest.length + ' elements with the text ' + describeMatcher(text) + '.');
    return deepest[0];
  };

  const getByLabelText = (label) => {
    const out = [];
    const push = (el) => {
      if (el && !out.includes(el)) out.push(el);
    };
    for (const l of doc.querySelectorAll('label')) {
      if (!matches(norm(textName(l, new Set(), true)), label, l)) continue;
      const forId = l.getAttribute('for');
      push(l.control || (forId ? doc.getElementById(forId) : l.querySelector('input, select, textarea, button, meter, output, progress')));
    }
    for (const el of doc.querySelectorAll('[aria-label]')) if (matches(norm(el.getAttribute('aria-label')), label, el)) push(el);
    for (const el of doc.querySelectorAll('[aria-labelledby]')) if (matches(byIdText(el.getAttribute('aria-labelledby'), new Set()), label, el)) push(el);
    if (out.length === 0) throw kitError('Could not find a form control labelled ' + describeMatcher(label) + '.');
    if (out.length > 1) throw kitError('Found ' + out.length + ' elements labelled ' + describeMatcher(label) + '.');
    return out[0];
  };

  return {
    $: (sel) => doc.querySelector(sel),
    $$: (sel) => Array.from(doc.querySelectorAll(sel)),
    getByRole,
    queryByRole,
    getAllByRole,
    getByText,
    getByLabelText,
    roleOf,
    accessibleName,
    isHidden,
  };
}

// ---------------------------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------------------------

const KEY_ALIASES = { Esc: 'Escape', Space: ' ', Spacebar: ' ', Up: 'ArrowUp', Down: 'ArrowDown', Left: 'ArrowLeft', Right: 'ArrowRight', Del: 'Delete', Return: 'Enter' };

function keyCode(key) {
  if (key.length === 1) {
    if (/[a-z]/i.test(key)) return 'Key' + key.toUpperCase();
    if (/[0-9]/.test(key)) return 'Digit' + key;
    if (key === ' ') return 'Space';
    return '';
  }
  return key;
}

function createEvents(win, dom, settle, options) {
  const doc = win.document;
  const PointerCtor = win.PointerEvent || win.MouseEvent;
  let hovered = null;
  let valueAtFocus = null;

  const assertElement = (el, what) => {
    if (!el || el.nodeType !== 1) throw kitError(what + '() needs an element but got ' + fmt(el) + '.');
  };
  const isDisabled = (el) => {
    const c = el.closest('button, input, select, textarea, fieldset, optgroup, option');
    return !!(c && c.disabled);
  };
  const fire = (target, Ctor, type, init) => {
    const ev = new Ctor(type, Object.assign({ bubbles: true, cancelable: true, composed: true }, init));
    return target.dispatchEvent(ev);
  };
  const mouse = (target, type, extra) => {
    const Ctor = type.startsWith('pointer') ? PointerCtor : win.MouseEvent;
    const noBubble = type === 'mouseenter' || type === 'mouseleave' || type === 'pointerenter' || type === 'pointerleave';
    const init = Object.assign({ button: 0, buttons: 0, clientX: 0, clientY: 0, detail: 0 }, extra);
    if (Ctor === PointerCtor) Object.assign(init, { pointerId: 1, pointerType: 'mouse', isPrimary: true });
    if (noBubble) Object.assign(init, { bubbles: false, cancelable: false });
    return fire(target, Ctor, type, init);
  };

  const chain = (el) => {
    const out = [];
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) out.push(n);
    return out; // el first, root last
  };

  const hover = (el) => {
    assertElement(el, 'hover');
    if (hovered === el) return settle();
    const from = hovered ? chain(hovered) : [];
    const to = chain(el);
    if (hovered && hovered.isConnected) {
      mouse(hovered, 'pointerout', { relatedTarget: el });
      for (const n of from) if (!to.includes(n)) mouse(n, 'pointerleave', { relatedTarget: el });
      mouse(hovered, 'mouseout', { relatedTarget: el });
      for (const n of from) if (!to.includes(n)) mouse(n, 'mouseleave', { relatedTarget: el });
    }
    const entering = to.filter((n) => !from.includes(n)).reverse();
    mouse(el, 'pointerover', { relatedTarget: hovered });
    for (const n of entering) mouse(n, 'pointerenter', { relatedTarget: hovered });
    mouse(el, 'mouseover', { relatedTarget: hovered });
    for (const n of entering) mouse(n, 'mouseenter', { relatedTarget: hovered });
    mouse(el, 'pointermove', {});
    mouse(el, 'mousemove', {});
    hovered = el;
    return settle();
  };

  const unhover = (el) => {
    assertElement(el, 'unhover');
    const target = hovered && el.contains(hovered) ? hovered : el;
    mouse(target, 'pointerout', { relatedTarget: null });
    for (const n of chain(target)) mouse(n, 'pointerleave', { relatedTarget: null });
    mouse(target, 'mouseout', { relatedTarget: null });
    for (const n of chain(target)) mouse(n, 'mouseleave', { relatedTarget: null });
    hovered = null;
    return settle();
  };

  const isTextField = (el) =>
    el.localName === 'textarea' ||
    (el.localName === 'input' && !/^(button|submit|reset|image|checkbox|radio|range|color|file|hidden)$/i.test(el.type || 'text')) ||
    el.isContentEditable;

  const moveFocus = (el) => {
    const prev = doc.activeElement;
    if (prev === el) return;
    if (prev && prev !== doc.body && isTextField(prev) && valueAtFocus !== null && prev.value !== valueAtFocus) {
      fire(prev, win.Event, 'change', { cancelable: false });
    }
    if (el) el.focus();
    else if (prev && prev.blur) prev.blur();
    valueAtFocus = doc.activeElement && 'value' in doc.activeElement ? doc.activeElement.value : null;
  };

  const focusable = (el) => {
    if (isDisabled(el) || dom.isHidden(el)) return false;
    if (el.hasAttribute('tabindex')) return true;
    if (el.localName === 'a' || el.localName === 'area') return el.hasAttribute('href');
    if (/^(button|select|textarea|iframe|summary)$/.test(el.localName)) return true;
    if (el.localName === 'input') return el.type !== 'hidden';
    return el.isContentEditable === true;
  };

  const tabbables = () => {
    const els = Array.from(doc.querySelectorAll('*')).filter((el) => focusable(el) && el.tabIndex >= 0);
    // Only one radio per named group is in the tab order: the checked one, else the first.
    const seenGroups = new Set();
    const filtered = els.filter((el) => {
      if (el.localName !== 'input' || el.type !== 'radio' || !el.name) return true;
      const key = (el.form ? 'f' : 'd') + el.name;
      const group = els.filter((o) => o.localName === 'input' && o.type === 'radio' && o.name === el.name && o.form === el.form);
      const pick = group.find((o) => o.checked) || group[0];
      if (seenGroups.has(key)) return false;
      if (pick !== el) return false;
      seenGroups.add(key);
      return true;
    });
    const positive = filtered.filter((el) => el.tabIndex > 0).sort((a, b) => a.tabIndex - b.tabIndex);
    return positive.concat(filtered.filter((el) => el.tabIndex === 0));
  };

  const submitForm = (form, submitter) => {
    if (options.nativeFormSubmit && typeof form.requestSubmit === 'function') {
      form.requestSubmit(submitter && submitter.form === form ? submitter : undefined);
      return;
    }
    const Ctor = win.SubmitEvent || win.Event;
    fire(form, Ctor, 'submit', { submitter: submitter || null });
  };

  const isSubmitButton = (el) =>
    (el.localName === 'button' && (el.getAttribute('type') || 'submit').toLowerCase() === 'submit') ||
    (el.localName === 'input' && /^(submit|image)$/i.test(el.type));

  // What a browser does after a click that was not cancelled, where the sandboxed page cannot.
  const afterClick = (el, notCancelled) => {
    if (!notCancelled) return;
    const btn = el.closest('button, input');
    if (!options.nativeFormSubmit && btn && isSubmitButton(btn) && btn.form && !isDisabled(btn)) submitForm(btn.form, btn);
  };

  // A link would navigate the page under test away; stop that after the page's own handlers ran.
  const guardLinks = (el) => {
    const a = el.closest('a[href]');
    if (!a || (a.getAttribute('href') || '').startsWith('#')) return () => {};
    const stop = (e) => e.preventDefault();
    win.addEventListener('click', stop);
    return () => win.removeEventListener('click', stop);
  };

  const click = (el) => {
    assertElement(el, 'click');
    hover(el);
    if (isDisabled(el)) return settle();
    const down = { button: 0, buttons: 1, detail: 1 };
    mouse(el, 'pointerdown', down);
    const md = mouse(el, 'mousedown', down);
    if (md) {
      let f = el;
      while (f && f.nodeType === 1 && !focusable(f)) f = f.parentElement;
      moveFocus(f && f.nodeType === 1 ? f : null);
    }
    const up = { button: 0, buttons: 0, detail: 1 };
    mouse(el, 'pointerup', up);
    mouse(el, 'mouseup', up);
    const unguard = guardLinks(el);
    const ok = mouse(el, 'click', { button: 0, detail: 1 });
    unguard();
    afterClick(el, ok);
    return settle();
  };

  // Keyboard activation: only a click event, as browsers do for Enter and Space.
  const activate = (el) => {
    const unguard = guardLinks(el);
    const ok = mouse(el, 'click', { button: 0, detail: 0 });
    unguard();
    afterClick(el, ok);
  };

  const parseKey = (spec) => {
    const parts = spec === '+' ? ['+'] : spec.split('+').filter((p, i, arr) => p !== '' || i === arr.length - 1);
    const key = KEY_ALIASES[parts[parts.length - 1]] || parts[parts.length - 1] || '+';
    const mods = parts.slice(0, -1).map((m) => m.toLowerCase());
    return {
      key,
      code: keyCode(key),
      shiftKey: mods.includes('shift'),
      ctrlKey: mods.includes('ctrl') || mods.includes('control'),
      altKey: mods.includes('alt') || mods.includes('option'),
      metaKey: mods.includes('meta') || mods.includes('cmd'),
    };
  };

  const keyEvent = (target, type, k) => fire(target, win.KeyboardEvent, type, k);

  const press = (keySpec, el) => {
    if (typeof keySpec !== 'string') throw kitError('press() needs a key name such as "Enter" or "ArrowRight".');
    if (el !== undefined) assertElement(el, 'press');
    const target = el || doc.activeElement || doc.body;
    const k = parseKey(keySpec);
    const ok = keyEvent(target, 'keydown', k);
    if (ok) {
      const tag = target.localName;
      const type = (target.type || '').toLowerCase();
      if (k.key === 'Enter') {
        if (tag === 'button' || (tag === 'input' && /^(button|submit|reset|image)$/.test(type)) || (tag === 'a' && target.hasAttribute('href'))) {
          activate(target);
        } else if (tag === 'input' && target.form && isTextField(target)) {
          const def = target.form.querySelector('button:not([type]), button[type=submit], input[type=submit], input[type=image]');
          if (def) {
            if (!isDisabled(def)) activate(def);
          } else submitForm(target.form, null);
        }
      } else if (k.key === 'Tab') {
        const list = tabbables();
        if (list.length) {
          const i = list.indexOf(doc.activeElement);
          const next = k.shiftKey ? (i <= 0 ? list.length - 1 : i - 1) : i < 0 || i === list.length - 1 ? 0 : i + 1;
          moveFocus(list[next]);
        }
      }
    }
    const upTarget = k.key === 'Tab' ? doc.activeElement || target : target;
    const upOk = keyEvent(upTarget, 'keyup', k);
    if (ok && upOk && k.key === ' ') {
      const tag = target.localName;
      const type = (target.type || '').toLowerCase();
      if (tag === 'button' || (tag === 'input' && /^(button|submit|reset|image|checkbox|radio)$/.test(type))) activate(target);
    }
    return settle();
  };

  const insertText = (el, text) => {
    if (el.isContentEditable) {
      el.textContent += text;
      return;
    }
    try {
      const s = el.selectionStart;
      const e = el.selectionEnd;
      if (typeof s === 'number' && typeof e === 'number' && typeof el.setRangeText === 'function') {
        el.setRangeText(text, s, e, 'end');
        return;
      }
    } catch {
      // input types such as email and number have no selection API
    }
    el.value += text;
  };

  const type = (el, text) => {
    assertElement(el, 'type');
    if (isDisabled(el) || el.readOnly) return settle();
    if (doc.activeElement !== el) moveFocus(el);
    for (const ch of String(text)) {
      if (ch === '\n' && el.localName !== 'textarea') {
        press('Enter', el);
        continue;
      }
      const k = { key: ch === '\n' ? 'Enter' : ch, code: ch === '\n' ? 'Enter' : keyCode(ch) };
      if (!keyEvent(el, 'keydown', k)) {
        keyEvent(el, 'keyup', k);
        continue;
      }
      const InputCtor = win.InputEvent || win.Event;
      const inputInit = { inputType: ch === '\n' ? 'insertLineBreak' : 'insertText', data: ch };
      if (keyEvent(el, 'keypress', k) && fire(el, InputCtor, 'beforeinput', inputInit)) {
        insertText(el, ch);
        fire(el, InputCtor, 'input', Object.assign({ cancelable: false }, inputInit));
      }
      keyEvent(el, 'keyup', k);
    }
    return settle();
  };

  const clear = (el) => {
    assertElement(el, 'clear');
    if (isDisabled(el) || el.readOnly) return settle();
    if (doc.activeElement !== el) moveFocus(el);
    const current = el.isContentEditable ? el.textContent : el.value;
    if (!current) return settle();
    const InputCtor = win.InputEvent || win.Event;
    const init = { inputType: 'deleteContentBackward', data: null };
    if (fire(el, InputCtor, 'beforeinput', init)) {
      if (el.isContentEditable) el.textContent = '';
      else el.value = '';
      fire(el, InputCtor, 'input', Object.assign({ cancelable: false }, init));
    }
    return settle();
  };

  const focus = (el) => {
    assertElement(el, 'focus');
    moveFocus(el);
    return settle();
  };

  return { click, type, clear, press, focus, hover, unhover };
}

// ---------------------------------------------------------------------------------------------
// A page under test
// ---------------------------------------------------------------------------------------------

function inspectArg(a) {
  return typeof a === 'string' ? a : fmt(a);
}

/**
 * Prepares `win` before any user code runs: console capture, the loop guard, error capture and
 * (unless options.clock is 'real') the fake clock. Then `page.load(setup, js)` and `page.test(code)`.
 *
 * options:
 *   clock          'fake' (default) or 'real'
 *   macrotask(fn)  run fn on a later event-loop turn (MessageChannel in a browser, setImmediate in Node)
 *   evaluate(code, filename) run a classic script in the page; throws what the script threw
 *   nativeFormSubmit  true where the environment fires submit events itself (happy-dom)
 *   loopBudgetMs   default 1000
 *   onConsole(level, text)  live console output (the preview)
 */
function preparePage(win, options) {
  const realSetTimeout = win.setTimeout.bind(win);
  const realClearTimeout = win.clearTimeout.bind(win);
  const realPerf = win.performance;
  const realNow = () => realPerf.now();
  const macrotask = options.macrotask;
  const flushMicrotasks = () => new Promise((resolve) => macrotask(resolve));

  const logs = [];
  let logSize = 0;
  const errors = [];
  let evaluating = false;

  const record = (level, text) => {
    if (options.onConsole) options.onConsole(level, text);
    if (logSize > LOG_CAP) return;
    const line = level === 'log' || level === 'info' || level === 'debug' ? text : '[' + level + '] ' + text;
    logSize += line.length + 1;
    logs.push(logSize > LOG_CAP ? line.slice(0, Math.max(0, LOG_CAP - (logSize - line.length))) + '\n(output cut at 10 KB)' : line);
  };
  const realConsole = win.console;
  const fakeConsole = Object.create(realConsole || null);
  for (const level of ['log', 'info', 'warn', 'error', 'debug']) {
    fakeConsole[level] = (...args) => record(level, args.map(inspectArg).join(' '));
  }
  try {
    Object.defineProperty(win, 'console', { value: fakeConsole, configurable: true, writable: true });
  } catch {
    for (const level of ['log', 'info', 'warn', 'error', 'debug']) realConsole[level] = fakeConsole[level];
  }

  const uncaught = (err) => {
    errors.push(err);
    record('error', 'Uncaught ' + withLine(err));
  };
  win.addEventListener('error', (e) => {
    if (evaluating) return;
    const err = e.error || new Error(e.message);
    if (e.lineno && !err.__line && !userLine(err)) {
      try {
        err.__line = e.lineno;
      } catch {
        // frozen error objects keep their own message
      }
    }
    uncaught(err);
    e.preventDefault();
  });
  win.addEventListener('unhandledrejection', (e) => {
    uncaught(isErrorLike(e.reason) ? e.reason : new Error('A promise rejected with ' + fmt(e.reason)));
    e.preventDefault();
  });

  Object.defineProperty(win, LOOP_GUARD, { value: makeLoopGuard(realNow, macrotask, options.loopBudgetMs || 1000), configurable: true });

  let clock = null;
  if (options.clock !== 'real') {
    const fake = createFakeClock(win, flushMicrotasks, uncaught);
    fake.install();
    clock = fake.clock;
  }

  const dom = createDom(win);
  const events = createEvents(win, dom, flushMicrotasks, options);
  const helpers = {
    expect,
    clock,
    flush: flushMicrotasks,
    spy,
    deferred,
    $: dom.$,
    $$: dom.$$,
    getByRole: dom.getByRole,
    queryByRole: dom.queryByRole,
    getAllByRole: dom.getAllByRole,
    getByText: dom.getByText,
    getByLabelText: dom.getByLabelText,
    click: events.click,
    type: events.type,
    clear: events.clear,
    press: events.press,
    focus: events.focus,
    hover: events.hover,
    unhover: events.unhover,
  };

  const evaluate = (code, filename) => {
    evaluating = true;
    try {
      options.evaluate(code, filename);
    } finally {
      evaluating = false;
    }
  };

  const page = {
    helpers,
    logs,
    errors,
    realNow,
    /** Runs setup, then the user's JS (loop guarded). Returns a message when either throws. */
    load(setup, js) {
      if (setup) {
        try {
          evaluate(setup, 'setup.js');
        } catch (e) {
          return 'The setup script failed: ' + errorText(e);
        }
      }
      let guarded;
      try {
        guarded = guardLoops(js || '');
      } catch {
        guarded = js || '';
      }
      try {
        evaluate(guarded, 'your-code.js');
      } catch (e) {
        const line = (e && e.__line) || userLine(e);
        return 'Your JS threw an error' + (line ? ' on line ' + line : '') + ': ' + errorText(e);
      }
      return null;
    },
    /** Runs one test body. Resolves with { ok, message?, ms }. */
    async test(code, timeoutMs) {
      const t0 = realNow();
      const done = (ok, message) => ({ ok, message, ms: realNow() - t0 });
      let run;
      try {
        const F = win.Function;
        run = new F(...KIT_NAMES, '"use strict";\nreturn (async () => {\n' + code + '\n})();');
      } catch (e) {
        return done(false, 'This test could not be read: ' + errorText(e));
      }
      let timer;
      const TIMEOUT = {};
      const timeout = new Promise((resolve) => {
        timer = realSetTimeout(() => resolve(TIMEOUT), timeoutMs || 2000);
      });
      let failure = null;
      try {
        const result = await Promise.race([run(...KIT_NAMES.map((k) => helpers[k])), timeout]);
        if (result === TIMEOUT) failure = NEVER_FINISHED;
      } catch (e) {
        failure = e && e.__kit ? e.message : isErrorLike(e) && e.name === 'AssertionError' ? e.message : errorText(e);
      } finally {
        realClearTimeout(timer);
      }
      if (failure !== NEVER_FINISHED) await flushMicrotasks();
      if (errors.length) {
        const first = 'Your code threw an error: ' + withLine(errors[0]);
        return done(false, failure ? first + '\n' + failure : first);
      }
      return failure ? done(false, failure) : done(true);
    },
  };
  return page;
}

// ---------------------------------------------------------------------------------------------
// Browser boot (inside the sandboxed iframe)
// ---------------------------------------------------------------------------------------------

/**
 * Called from the iframe's head with the run config. Sets the page up at once, so the fake clock
 * is in place before the user's HTML, then runs setup, the user's JS and the test once the body
 * has parsed. Everything reports to the parent with postMessage, tagged with config.token.
 * config: { token, mode: 'test' | 'preview', setup, js, test, timeoutMs, clock }
 */
function bootFrame(win, config) {
  const post = (msg) => {
    msg.__ltl = config.token;
    try {
      win.parent.postMessage(msg, '*');
    } catch {
      // the parent went away
    }
  };
  const channel = new win.MessageChannel();
  const queue = [];
  channel.port1.onmessage = () => {
    const fn = queue.shift();
    if (fn) fn();
  };
  const macrotask = (fn) => {
    queue.push(fn);
    channel.port2.postMessage(0);
  };
  const evaluate = (code, filename) => {
    const doc = win.document;
    const s = doc.createElement('script');
    s.textContent = code + '\n//# sourceURL=' + filename;
    let thrown = null;
    const onError = (e) => {
      thrown = e.error || new Error(e.message);
      if (e.lineno && !userLine(thrown)) {
        try {
          thrown.__line = e.lineno;
        } catch {
          // keep the message
        }
      }
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    win.addEventListener('error', onError, true);
    (doc.body || doc.documentElement).appendChild(s);
    win.removeEventListener('error', onError, true);
    s.remove();
    if (thrown) throw thrown;
  };
  const page = preparePage(win, {
    clock: config.mode === 'preview' ? 'real' : config.clock,
    macrotask,
    evaluate,
    nativeFormSubmit: false,
    onConsole: config.mode === 'preview' ? (level, text) => post({ type: 'console', level, text }) : undefined,
  });

  return function start() {
    const loadError = page.load(config.setup, config.js);
    if (config.mode === 'preview') {
      if (loadError) post({ type: 'console', level: 'error', text: loadError });
      post({ type: 'ready' });
      return;
    }
    if (loadError) {
      post({ type: 'done', ok: false, message: loadError, logs: page.logs.join('\n'), ms: 0 });
      return;
    }
    page.test(config.test, config.timeoutMs).then((r) => {
      post({ type: 'done', ok: r.ok, message: r.message, logs: page.logs.join('\n'), ms: r.ms });
    });
  };
}

export { KIT_NAMES, LOOP_GUARD, NEVER_FINISHED, guardLoops, expect, spy, deferred, createFakeClock, createDom, preparePage, bootFrame, fmt };
