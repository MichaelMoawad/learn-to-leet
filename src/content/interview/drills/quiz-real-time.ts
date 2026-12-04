// Timed quiz drill (SPEC 10.3), built on the template in quiz-js-gotchas.ts. Real-time and async
// JavaScript: WebSocket states, sends, close codes, binaryType, a socket in useEffect, backoff with
// jitter, heartbeats, choosing a transport, and event loop order with promises, timers and await.
// Browser WebSocket facts cannot run in Node, so those questions are conceptual and follow the
// WHATWG WebSocket spec. The event loop and promise questions carry `verify: 'logs'`.
// Copy rules: our own words, UK English, no company or test platform names, no em or en dashes.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'quiz-real-time',
  title: 'Quiz: real-time and async',
  module: 'react-js-fundamentals',
  topic: 'Real-time and async',
  difficulty: 'medium',
  minutes: 12,
  lesson: 'websockets',
  problem: {
    statement: [
      'Ten multiple-choice questions in 12 minutes on live data and async JavaScript: what a WebSocket does in each state, close codes, binary frames, a socket inside `useEffect`, reconnecting without a stampede, and the order in which sync code, promise callbacks and timers run.',
      'WebSocket questions describe what happens in the browser. Snippets run as a classic script. Where a snippet logs more than once, each option joins the lines with commas, and values look as Node prints them.',
      'Turn on negative marking to practise the real thing: a wrong answer costs a quarter of a mark, so skip what you would only be guessing.',
    ],
    examples: [],
    constraints: ['10 questions, 12 minutes, pass mark 70 percent.', 'Each answer shows its explanation at once.'],
  },
  workspace: {
    kind: 'quiz',
    minutes: 12,
    passPercent: 70,
    questions: [
      {
        question: 'What does this log, in order?',
        code: `console.log('A');
setTimeout(() => {
  console.log('B');
  queueMicrotask(() => console.log('C'));
}, 0);
setTimeout(() => console.log('D'), 0);
Promise.resolve().then(() => console.log('E'));
queueMicrotask(() => console.log('F'));
console.log('G');`,
        options: ['A, G, E, F, B, D, C', 'A, G, E, F, B, C, D', 'A, G, B, C, D, E, F', 'A, B, C, D, E, F, G'],
        answer: 1,
        explain:
          'Sync code runs first, so A and G. Then the microtask queue empties in the order jobs were queued: E, then F. Only then does a timer run. Microtasks drain again after every timer callback, so C runs before the second timer gets to log D.',
        verify: 'logs',
      },
      {
        question: "In the browser, an `onclose` handler calls `ws.send('bye')`. What happens?",
        options: [
          'It throws InvalidStateError',
          'It is queued and sent once the socket reconnects',
          'Dropped silently, though bufferedAmount still grows',
          'The browser reopens the socket to send it',
        ],
        answer: 2,
        explain:
          'When `onclose` runs, `readyState` is 3, CLOSED. Only CONNECTING (0) makes `send` throw. In CLOSING and CLOSED the browser discards the data without an error, yet still adds its size to `bufferedAmount`. Check `readyState === WebSocket.OPEN` first, or hold messages in your own outbox.',
      },
      {
        question: 'What does this log, in order?',
        code: `async function run() {
  console.log('a');
  await undefined;
  console.log('b');
}
setTimeout(() => console.log('t'), 0);
run().then(() => console.log('c'));
Promise.resolve().then(() => console.log('p'));
console.log('d');`,
        options: ['a, d, b, p, c, t', 'a, d, b, c, p, t', 'a, b, d, p, c, t', 'a, d, p, b, c, t'],
        answer: 0,
        explain:
          "An async function runs synchronously up to its first `await`, so a logs before d. The rest becomes a microtask, queued ahead of p's. When it finishes, the promise `run()` returned resolves, and only then is c queued, behind p. The timer waits for every microtask.",
        verify: 'logs',
      },
      {
        question: "A reconnect wrapper wants to flag a close as abnormal. In the browser, what does `ws.close(1006, 'retry')` do?",
        options: [
          'Closes with code 1006, so the server sees an abnormal close',
          'Ignores the code and closes with 1000',
          'Throws InvalidStateError, because the socket is open',
          'Throws InvalidAccessError',
        ],
        answer: 3,
        explain:
          'Page code may pass only 1000 or a code from 3000 to 4999; anything else throws `InvalidAccessError`. 1006 is reserved and never sent on the wire: the browser reports it in `onclose` when a connection died without a close frame. Use a code in the 4000s for your own reasons.',
      },
      {
        question: 'What does this log, in order?',
        code: `const later = (ms, value) =>
  new Promise((resolve) =>
    setTimeout(() => {
      console.log('done', value);
      resolve(value);
    }, ms),
  );
Promise.all([later(20, 'a'), Promise.reject(new Error('b')), later(10, 'c')])
  .then(() => console.log('all ok'))
  .catch((e) => console.log('caught', e.message));`,
        options: ['done c, done a, caught b', 'caught b', 'caught b, done c, done a', 'done c, caught b'],
        answer: 2,
        explain:
          '`Promise.all` rejects as soon as any input rejects, here in a microtask before either timer. It cancels nothing, because promises cannot be cancelled, so both timers still fire. Use `allSettled` when you need every outcome, and an `AbortController` when the work should really stop.',
        verify: 'logs',
      },
      {
        question: 'In the browser, the server sends a binary frame and nothing has set `binaryType`. What is `event.data` in `onmessage`?',
        options: ['A Blob', 'An ArrayBuffer', 'A string', 'A Uint8Array'],
        answer: 0,
        explain:
          "`binaryType` defaults to `'blob'`, so binary frames arrive as a `Blob`, read asynchronously with `await event.data.arrayBuffer()`. Set `ws.binaryType = 'arraybuffer'` to get an `ArrayBuffer` you can wrap in a typed array at once. Text frames always arrive as strings.",
      },
      {
        question: 'In development under Strict Mode, this component mounts once. What happens to its sockets?',
        code: `useEffect(() => {
  const ws = new WebSocket(url);
  ws.onmessage = (e) => setLast(e.data);
  ws.onclose = () => scheduleReconnect();
  return () => ws.close();
}, [url]);`,
        options: [
          'Two sockets open and both stay open',
          'One socket, because Strict Mode leaves effects alone',
          'The cleanup throws, because the socket is still CONNECTING',
          'Two are created; the first fails before opening and its onclose still schedules a reconnect',
        ],
        answer: 3,
        explain:
          'In development, Strict Mode runs each effect, its cleanup, then the effect again. Closing the first socket while CONNECTING fails it, so `onerror` and then `onclose` with 1006 still fire. Set a `closedByUs` flag in the cleanup and skip the reconnect when it is set.',
      },
      {
        question: 'A heartbeat waits up to 100 ms for a pong. What does this log, in order?',
        code: `const reply = (ms) => new Promise((resolve) => setTimeout(() => resolve('pong'), ms));
const timeout = (ms) =>
  new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms));

async function heartbeat(replyMs) {
  try {
    console.log(await Promise.race([reply(replyMs), timeout(100)]));
  } catch (e) {
    console.log(e.message);
  }
}
heartbeat(50);
heartbeat(150);
Promise.any([reply(150), timeout(100)]).then(console.log);`,
        options: ['pong, timeout, timeout', 'pong, timeout, pong', 'pong, pong, pong', 'pong, timeout, AggregateError'],
        answer: 1,
        explain:
          '`race` settles with whichever input settles first, fulfilled or rejected: a 50 ms pong wins, a 150 ms pong loses to the timeout. `any` ignores rejections and waits for the first fulfilment, so the late pong still wins. It rejects with `AggregateError` only when every input rejects.',
        verify: 'logs',
      },
      {
        question: 'A server restart drops 50,000 sockets at the same moment. Every client retries after 1 s, 2 s, 4 s and so on, capped at 30 s. What goes wrong?',
        options: [
          'Nothing, backoff already spreads the load',
          'The cap is too low, so remove it',
          'Clients retry in step, so each retry is a spike; add random jitter',
          'They should reconnect at once in onclose to cut downtime',
        ],
        answer: 2,
        explain:
          'Backoff makes each client retry less often, but clients that dropped together still retry together, at 1, 2 and 4 seconds. Picking each delay at random, for example between 0 and the backoff value, turns those spikes into a steady trickle the server can absorb.',
      },
      {
        question: 'A live scores page only receives updates, never sends them, and some users sit behind proxies that allow only ordinary HTTP. Which transport fits best?',
        options: [
          'Server-Sent Events over an ordinary HTTP response',
          'A WebSocket, because it is always fastest',
          'Long polling, because SSE needs its own protocol',
          'Polling every 500 ms',
        ],
        answer: 0,
        explain:
          'SSE is one way, server to client, over a normal HTTP response, and `EventSource` reconnects for you. A WebSocket needs an upgrade some proxies block, for a channel back you do not need. Long polling costs a request per update, and tight polling wastes most of its requests.',
      },
    ],
  },
  selfCheck: {
    points: [
      'I can name the four readyState values and say what send does in each.',
      'I can say which close codes page code may pass and what 1006 means.',
      'I can explain binaryType and bufferedAmount and when each matters.',
      'I can open a socket in useEffect that survives Strict Mode and url changes.',
      'I can explain why reconnect backoff needs jitter, and why a heartbeat needs a timeout.',
      'I can choose between polling, long polling, SSE and WebSockets for a feature.',
      'I can order sync code, microtasks and timers, including code after an await.',
      'I can say how Promise.all, allSettled, race and any settle, including with an empty array.',
    ],
    followUps: [
      'How would you throttle a fast stream of updates when bufferedAmount keeps climbing?',
      'What should happen to messages sent while the socket is reconnecting, and could any be sent twice?',
      'How would you share one socket between several components or browser tabs?',
      'What do Promise.race([]) and Promise.any([]) return, and why?',
    ],
  },
};

export default drill;
