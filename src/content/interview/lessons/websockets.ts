// Interview lesson, code workspace (SPEC 10). Teaches WebSockets: readyState, event order, close codes,
// sending only when open, a socket in useEffect, reconnect with backoff, heartbeats, and the
// alternatives (polling, long polling, SSE). Workspace: a `connect` wrapper tested with a fake socket.
// Copy rules: our own words, no company names, no em or en dashes anywhere in the file.
import type { Scene, ArrayStructure, QueueStructure, StackStructure, GraphStructure, HashMapStructure, Tone } from '../../schema';
import type { InterviewLesson } from '../../interview-schema';

/** The four readyState values as cells, lit in turn. Tones are per index. */
const state = (tones: Partial<Record<number, Tone>> = {}, pointers: ArrayStructure['pointers'] = undefined): ArrayStructure => ({
  kind: 'array',
  id: 'state',
  label: 'readyState',
  cells: [0, 1, 2, 3].map((n) => ({ id: `s${n}`, value: n, tone: tones[n] })),
  pointers,
});

const ways = (tones: Partial<Record<string, Tone>> = {}): HashMapStructure => ({
  kind: 'hashmap',
  id: 'ways',
  label: 'who talks first',
  entries: [
    { key: 'poll', value: 'ask', tone: tones.poll },
    { key: 'long', value: 'hold', tone: tones.long },
    { key: 'SSE', value: 'push', tone: tones.SSE },
    { key: 'WS', value: 'both', tone: tones.WS },
  ],
});

const events = (items: { id: string; value: string; tone?: Tone }[]): QueueStructure => ({
  kind: 'queue',
  id: 'events',
  label: 'events',
  items,
});

const outbox = (items: string[], tone: Tone = 'compare'): QueueStructure => ({
  kind: 'queue',
  id: 'outbox',
  label: 'outbox',
  items: items.map((value) => ({ id: `o-${value}`, value, tone })),
});

const sockets = (items: { id: string; value: string; tone?: Tone }[]): StackStructure => ({
  kind: 'stack',
  id: 'sockets',
  label: 'open sockets',
  items,
});

/** Delays as multiples of the base delay. Index `next` is the one about to run. */
const delays = (values: number[], next: number): ArrayStructure => ({
  kind: 'array',
  id: 'delays',
  label: 'delay in bases',
  variant: 'bars',
  cells: values.map((value, i) => ({ id: `d${i}`, value, tone: i < next ? 'visited' : i === next ? 'active' : undefined })),
  pointers: [{ id: 'next', at: next, tone: 'active' }],
});

const link = (edgeTone: Tone | undefined, label: string, apiTone?: Tone): GraphStructure => ({
  kind: 'graph',
  id: 'link',
  directed: true,
  nodes: [
    { id: 'app', value: 'APP', at: [0, 0], tone: 'active' },
    { id: 'api', value: 'API', at: [2, 0], tone: apiTone },
  ],
  edges: [{ from: 'app', to: 'api', tone: edgeTone, label }],
});

const scene = (s: Scene): Scene => s;

// Tests build their own fake socket from this prelude, so every test reads on its own.
const FAKE = `const sockets = [];
const createSocket = (url) => {
  const s = {
    url, readyState: 0, sent: [], closes: 0,
    send(data) {
      if (s.readyState === 0) throw new Error('InvalidStateError');
      s.sent.push(data);
    },
    close() {
      s.closes++;
      s.readyState = 3;
      if (s.onclose) s.onclose({ code: 1000 });
    },
  };
  sockets.push(s);
  return s;
};
const open = (s) => { s.readyState = 1; s.onopen(); };
const drop = (s) => { s.readyState = 3; s.onclose({ code: 1006 }); };
const receive = (s, data) => s.onmessage({ data });
`;

const lesson: InterviewLesson = {
  kind: 'lesson',
  slug: 'websockets',
  title: 'Real-time with WebSockets',
  module: 'react-js-fundamentals',
  topic: 'WebSocket lifecycle',
  difficulty: 'medium',
  minutes: 25,
  youllLearn: [
    'The four readyState values and the order of socket events',
    'Why send throws while connecting, and how an outbox fixes it',
    'How to run a socket in useEffect and clean it up',
    'Reconnect with backoff and heartbeats, and when SSE is enough',
  ],

  problem: {
    statement: [
      'A team ships a live order board. It talks to the server over a WebSocket, and users complain: messages typed right after the page loads vanish, and after a server restart the board stays frozen until a refresh.',
      'Write `connect(url, options)`, a small wrapper around a socket factory. It returns `{ send, close, status }`. Sends made before the socket opens must wait and go out in order. An unexpected close must reconnect with a growing delay, and a heartbeat must notice a connection that died silently.',
    ],
    examples: [
      { input: 'send("a") while the socket is still connecting', output: 'nothing is sent yet; "a" goes out as soon as the socket opens' },
      { input: 'the socket drops with baseDelayMs 500', output: 'a new socket after 500 ms, then 1000 ms, then 2000 ms, up to maxDelayMs' },
    ],
    constraints: ['Timers run on a fake clock in the tests', 'The socket comes from options.createSocket(url), never from new WebSocket', 'No library'],
  },

  steps: [
    {
      kind: 'concept',
      title: 'Four ways to get updates',
      body: [
        'Plain HTTP only answers when asked. For live data you choose: **polling** asks on a timer, **long polling** has the server hold each request until it has news, **SSE** keeps one response open so the server can push, and a **WebSocket** keeps one connection open for both directions.',
      ],
      quiz: {
        question: 'Why does an `EventSource` (SSE) need no reconnect code?',
        options: [
          'The browser reconnects automatically and resumes with Last-Event-ID',
          'It runs on a WebSocket underneath',
          'The connection can never drop',
          'It polls the server every second',
        ],
        answer: 0,
        explain: 'Reconnection is built into SSE: the browser retries after a delay and sends the last event id it saw. A WebSocket gives you no such help, so you write it.',
      },
      scene: scene({ structures: [ways({ SSE: 'active' })], caption: 'SSE pushes one way, WS talks both ways', leet: { at: 'ways/SSE' } }),
    },
    {
      kind: 'concept',
      title: 'readyState has four values',
      body: [
        'Every socket reports `readyState`: **0** CONNECTING, **1** OPEN, **2** CLOSING, **3** CLOSED. A new socket starts at 0, not 1.',
        'The class has matching constants, such as `WebSocket.OPEN`. Calling `close()` starts a closing handshake, and the socket is not fully shut until it ends.',
      ],
      quiz: {
        question: 'What is `readyState` right after `ws.close()`, while the closing handshake is still running?',
        options: ['0, CONNECTING', '1, OPEN', '2, CLOSING', '3, CLOSED'],
        answer: 2,
        explain: 'close() starts the handshake, so the socket is CLOSING (2). It only becomes CLOSED (3) when the handshake ends and onclose fires.',
      },
      scene: scene({ structures: [state({ 0: 'active' })], caption: '0 CONNECTING, 1 OPEN, 2 CLOSING, 3 CLOSED', leet: { at: 'state/s0' } }),
    },
    {
      kind: 'concept',
      title: 'Socket events and close codes',
      body: [
        'A socket fires `onopen` once, `onmessage` for every frame, `onerror` when something fails, and `onclose` once at the end.',
        'The close event carries a numeric **code** saying why the socket ended. Code **1000** means a normal close.',
      ],
      leet: { pose: 'hint', says: 'Keep reconnect logic in one place, or you may open two sockets.' },
      quiz: {
        question: 'The server process crashes and the connection is cut with no closing handshake. What does the page see?',
        options: [
          'onclose only, with code 1000',
          'onerror, then onclose with code 1006',
          'onerror only, and the socket stays OPEN',
          'onclose with code 1006, then onerror',
        ],
        answer: 1,
        explain: 'An abnormal cut raises onerror, then onclose with code 1006, which means no close frame was received. Code 1000 means a normal, agreed close.',
      },
      scene: scene({
        structures: [events([
          { id: 'e-open', value: 'open', tone: 'visited' },
          { id: 'e-msg', value: 'msg', tone: 'visited' },
          { id: 'e-msg2', value: 'msg', tone: 'active' },
        ])],
        vars: [{ name: 'code', value: 1000 }],
        caption: 'Events arrive one at a time',
        leet: { at: 'events/e-msg2' },
      }),
    },
    {
      kind: 'concept',
      title: 'Sending too early',
      body: [
        'A page often calls `send` the moment it creates the socket, for example on first render. At that moment `readyState` is 0, CONNECTING.',
        'What `send` does depends on the state at the moment of the call, and not every state is safe.',
      ],
      quiz: {
        question: 'What happens on the second line?',
        code: `const ws = new WebSocket(url);
ws.send('hello');`,
        options: [
          'It throws InvalidStateError',
          'hello is queued and sent when the socket opens',
          'hello is silently dropped',
          'It connects, then sends hello',
        ],
        answer: 0,
        explain: 'The socket is still CONNECTING, and send throws in that state. The browser never queues for you. Only CLOSING and CLOSED drop data silently.',
      },
      scene: scene({
        structures: [state({ 0: 'compare' }, [{ id: 'send', at: 0, tone: 'compare' }])],
        caption: 'send arrives at 0, CONNECTING',
        leet: { at: 'state/s0' },
      }),
    },
    {
      kind: 'concept',
      title: 'An outbox for early messages',
      body: [
        'Keep your own **outbox**. If the socket is open, send now. Otherwise hold the message in the outbox, and replay what was held when `onopen` fires.',
        'The same outbox also covers messages sent while the connection is down and being rebuilt.',
      ],
      quiz: {
        question: 'What does this log?',
        code: `const queue = [];
let open = false;
function send(m) {
  if (open) console.log('sent', m);
  else queue.push(m);
}
send('a');
send('b');
open = true;
queue.splice(0).forEach(send);
send('c');`,
        options: ['sent a, sent b, sent c', 'sent c, sent a, sent b', 'sent a, sent b', 'sent c'],
        answer: 0,
        explain: 'a and b wait in the queue. When open turns true, splice(0) empties the queue in order and replays it, then c goes straight out.',
        verify: 'logs',
      },
      scene: scene({
        structures: [{ ...state({ 1: 'active' }), beside: false }, outbox(['a', 'b'])],
        flows: [{ from: 'outbox/o-a', to: 'state/s1' }],
        caption: 'OPEN (1): the outbox drains',
        leet: { at: 'state/s1' },
      }),
    },
    {
      kind: 'concept',
      title: 'A socket inside useEffect',
      body: [
        'Open the socket in an effect and return a cleanup function that undoes it. React runs that cleanup when the component unmounts.',
        'Our own `close()` still fires `onclose`, which must not trigger a reconnect, and async work started by an earlier message can finish after unmount. So the cleanup also sets an `active` flag to false, and handlers check it.',
      ],
      quiz: {
        question: 'The `url` prop changes from `/a` to `/b`. What happens?',
        code: `useEffect(() => {
  const ws = new WebSocket(url);
  ws.onmessage = (e) => setMessages((m) => [...m, e.data]);
  return () => ws.close();
}, [url]);`,
        options: [
          'The cleanup closes the /a socket, then the effect opens /b',
          'Both sockets stay open',
          'The old socket closes itself, so only /b opens',
          'The effect does not rerun, because ws is not state',
        ],
        answer: 0,
        explain: 'A changed dependency runs the previous cleanup, then the effect again. That is why close belongs in the cleanup. Without it, the old socket would leak.',
      },
      scene: scene({
        structures: [sockets([{ id: 'a', value: '/a', tone: 'active' }])],
        vars: [{ name: 'url', value: '/a' }, { name: 'active', value: 'true', tone: 'active' }],
        caption: 'One effect, one socket',
        leet: { at: 'sockets/a' },
      }),
    },
    {
      kind: 'concept',
      title: 'Reconnect with backoff and jitter',
      body: [
        'When `onclose` fires and you did not call `close()`, retry. Wait a **base** delay, **double** it after each failure up to a **cap**, and reset it once a socket opens.',
        'Add **jitter**, a random fraction of the delay, so a restarted server is not hit by every client at the same instant.',
      ],
      leet: { pose: 'hint', says: 'Reset the delay on a successful open, not when the retry timer fires.' },
      quiz: {
        question: 'What does this log?',
        code: `let delay = 100;
const delays = [];
for (let i = 0; i < 6; i++) {
  delays.push(delay);
  delay = Math.min(delay * 2, 1000);
}
console.log(delays.join(' '));`,
        options: [
          '100 200 400 800 1000 1000',
          '100 200 400 800 1600 3200',
          '200 400 800 1000 1000 1000',
          '100 100 100 100 100 100',
        ],
        answer: 0,
        explain: 'Each pass pushes the current delay, then doubles it, capped at 1000. Without the cap the delays would keep growing forever.',
        verify: 'logs',
      },
      scene: scene({
        structures: [delays([1, 2, 4, 8, 8], 2)],
        vars: [{ name: 'base', value: 500 }, { name: 'cap', value: 4000 }],
        caption: 'Double each failure, stop at the cap',
        leet: { at: 'delays/d2' },
      }),
    },
    {
      kind: 'concept',
      title: 'Silent connection deaths',
      body: [
        'A lost network can leave a socket looking OPEN for minutes, with no `onclose` at all. So your code gets no event to react to.',
        'The socket protocol will not tell you the link is gone, so a robust app adds its own liveness check on top.',
      ],
      quiz: {
        question: 'A phone loses signal in a tunnel and no close frame ever arrives. What notices fastest?',
        options: [
          'Listening for onerror',
          'Checking readyState === 1 before each send',
          'A ping timer that closes the socket when nothing comes back',
          'Reconnecting inside onopen',
        ],
        answer: 2,
        explain: 'The browser still reports OPEN and fires no event, so only your own silence timer can tell. A missing reply within the timeout means the link is dead.',
      },
      scene: scene({
        structures: [link('bad', 'data', 'muted')],
        vars: [{ name: 'readyState', value: 1 }],
        caption: 'The link is gone, the socket is not told',
        leet: { at: 'link/api' },
      }),
    },
    {
      kind: 'challenge',
      title: 'Build a resilient connect',
      body: [
        'Write `connect(url, options)` around the `createSocket` factory. Queue sends until the socket opens, reconnect with a doubling delay, then add the heartbeat. The tests drive a fake socket and the fake clock.',
      ],
    },
    {
      kind: 'recap',
      title: 'Recap',
      body: ['A WebSocket is a state machine with four states. Treat each state, and each way out of it, as something your code must handle.'],
      takeaways: [
        'readyState: **0** CONNECTING, **1** OPEN, **2** CLOSING, **3** CLOSED.',
        '`send` while CONNECTING throws `InvalidStateError`, so queue until `onopen`.',
        '`onerror` is always followed by `onclose`. Code **1000** is normal, **1006** is abnormal.',
        'In `useEffect`, close the socket in the cleanup, and use a flag so its own `onclose` and late async work do nothing.',
        'Reconnect with doubling delay, cap and jitter. Ping to detect silent deaths. SSE reconnects by itself.',
      ],
      complexity: { time: 'O(1) per event', space: 'O(m) queued messages' },
      scene: scene({
        structures: [state({ 1: 'good' })],
        vars: [{ name: 'status', value: 'open', tone: 'good' }],
        caption: 'OPEN: queued, retried, alive',
      }),
    },
  ],

  workspace: {
    kind: 'code',
    exports: ['connect'],
    starter: `interface ConnectOptions {
  createSocket: (url: string) => any;
  onMessage: (data: any) => void;
  baseDelayMs?: number;
  maxDelayMs?: number;
  heartbeatMs?: number;
  heartbeatTimeoutMs?: number;
}

// Wrap a socket: queue sends until open, reconnect with backoff, ping to detect dead links.
function connect(url: string, options: ConnectOptions) {
  // Replace this stub. It never creates a socket, so every test fails.
  return {
    send(data: string) {},
    close() {},
    status(): 'connecting' | 'open' | 'closed' {
      return 'closed';
    },
  };
}
`,
    solution: `interface ConnectOptions {
  createSocket: (url: string) => any;
  onMessage: (data: any) => void;
  baseDelayMs?: number;
  maxDelayMs?: number;
  heartbeatMs?: number;
  heartbeatTimeoutMs?: number;
}

// Wrap a socket: queue sends until open, reconnect with backoff, ping to detect dead links.
function connect(url: string, options: ConnectOptions) {
  const { createSocket, onMessage, baseDelayMs = 500, maxDelayMs = 8000, heartbeatMs, heartbeatTimeoutMs } = options;
  let socket: any = null;
  let state: 'connecting' | 'open' | 'closed' = 'connecting';
  let delay = baseDelayMs;
  let queue: string[] = [];
  let retryTimer: any;
  let pingTimer: any;
  let pongTimer: any;

  function stopHeartbeat() {
    clearInterval(pingTimer);
    clearTimeout(pongTimer);
    pongTimer = undefined;
  }

  function startHeartbeat(s: any) {
    if (!heartbeatMs) return;
    pingTimer = setInterval(() => {
      s.send('ping');
      // Start the silence timer on the first unanswered ping only.
      if (heartbeatTimeoutMs && pongTimer === undefined) {
        pongTimer = setTimeout(() => s.close(), heartbeatTimeoutMs);
      }
    }, heartbeatMs);
  }

  function openSocket() {
    const s = createSocket(url);
    socket = s;
    state = 'connecting';
    s.onopen = () => {
      if (s !== socket) return;
      state = 'open';
      delay = baseDelayMs; // a good connection resets the backoff
      for (const data of queue) s.send(data);
      queue = [];
      startHeartbeat(s);
    };
    s.onmessage = (event: any) => {
      if (s !== socket) return;
      clearTimeout(pongTimer); // any message proves the link is alive
      pongTimer = undefined;
      onMessage(event.data);
    };
    // onerror is always followed by onclose, so retry only from onclose.
    s.onclose = () => {
      if (s !== socket) return;
      stopHeartbeat();
      if (state === 'closed') return;
      state = 'connecting';
      retryTimer = setTimeout(openSocket, delay);
      delay = Math.min(delay * 2, maxDelayMs);
    };
  }

  openSocket();

  return {
    send(data: string) {
      if (state === 'closed') return;
      if (state === 'open' && socket.readyState === 1) socket.send(data);
      else queue.push(data);
    },
    close() {
      state = 'closed';
      clearTimeout(retryTimer);
      stopHeartbeat();
      queue = [];
      if (socket && socket.readyState < 3) socket.close(1000);
    },
    status() {
      return state;
    },
  };
}
`,
    parts: [
      {
        title: 'Open, receive, queue sends',
        brief: [
          '`connect(url, { createSocket, onMessage })` calls `createSocket(url)` once and assigns its `onopen`, `onmessage` and `onclose`. Pass each message\'s `event.data` to `onMessage`. `send(data)` writes to the socket only when it is open (`readyState` 1); before that it queues, and `onopen` flushes the queue in order. `close()` closes the socket. `status()` is `"connecting"`, `"open"` or `"closed"`.',
        ],
        tests: [
          {
            name: 'creates one socket for the url',
            code: FAKE + `connect('wss://board.test/live', { createSocket, onMessage: spy() });
expect(sockets).toHaveLength(1);
expect(sockets[0].url).toBe('wss://board.test/live');`,
          },
          {
            name: 'forwards message data to onMessage',
            code: FAKE + `const onMessage = spy();
connect('wss://board.test/live', { createSocket, onMessage });
open(sockets[0]);
receive(sockets[0], 'order 7');
expect(onMessage.callCount).toBe(1);
expect(onMessage.calls[0][0]).toBe('order 7');`,
          },
          {
            name: 'sends straight away once open',
            code: FAKE + `const c = connect('wss://board.test/live', { createSocket, onMessage: spy() });
open(sockets[0]);
c.send('a');
expect(sockets[0].sent).toEqual(['a']);`,
          },
          {
            name: 'send while connecting does not throw and does not send',
            code: FAKE + `const c = connect('wss://board.test/live', { createSocket, onMessage: spy() });
c.send('a');
expect(sockets[0].sent).toEqual([]);`,
          },
          {
            name: 'queued sends flush in order on open',
            code: FAKE + `const c = connect('wss://board.test/live', { createSocket, onMessage: spy() });
c.send('a');
c.send('b');
c.send('c');
open(sockets[0]);
expect(sockets[0].sent).toEqual(['a', 'b', 'c']);`,
          },
          {
            name: 'a send after the flush goes after the queued ones',
            code: FAKE + `const c = connect('wss://board.test/live', { createSocket, onMessage: spy() });
c.send('a');
open(sockets[0]);
c.send('b');
expect(sockets[0].sent).toEqual(['a', 'b']);`,
          },
          {
            name: 'close closes the socket',
            code: FAKE + `const c = connect('wss://board.test/live', { createSocket, onMessage: spy() });
open(sockets[0]);
c.close();
expect(sockets[0].closes).toBe(1);`,
          },
          {
            name: 'status follows the socket',
            code: FAKE + `const c = connect('wss://board.test/live', { createSocket, onMessage: spy() });
expect(c.status()).toBe('connecting');
open(sockets[0]);
expect(c.status()).toBe('open');
c.close();
expect(c.status()).toBe('closed');`,
          },
        ],
      },
      {
        title: 'Reconnect with backoff',
        brief: [
          'When the socket closes and you did not call `close()`, create a new socket after `baseDelayMs` (default 500). Each further failure doubles the wait, up to `maxDelayMs` (default 8000). A socket that opens resets the wait to the base. After `close()`, never reconnect. Sends made while the link is down wait for the next socket.',
        ],
        tests: [
          {
            name: 'reconnects after baseDelayMs',
            code: FAKE + `connect('wss://board.test/live', { createSocket, onMessage: spy() });
open(sockets[0]);
drop(sockets[0]);
await clock.tick(499);
expect(sockets).toHaveLength(1);
await clock.tick(1);
expect(sockets).toHaveLength(2);`,
          },
          {
            name: 'the wait doubles while attempts keep failing',
            code: FAKE + `connect('wss://board.test/live', { createSocket, onMessage: spy() });
drop(sockets[0]);
await clock.tick(500);
expect(sockets).toHaveLength(2);
drop(sockets[1]);
await clock.tick(999);
expect(sockets).toHaveLength(2);
await clock.tick(1);
expect(sockets).toHaveLength(3);`,
          },
          {
            name: 'the wait stops growing at maxDelayMs',
            code: FAKE + `connect('wss://board.test/live', { createSocket, onMessage: spy(), baseDelayMs: 1000, maxDelayMs: 3000 });
for (const wait of [1000, 2000, 3000, 3000]) {
  const before = sockets.length;
  drop(sockets[before - 1]);
  await clock.tick(wait - 1);
  expect(sockets).toHaveLength(before);
  await clock.tick(1);
  expect(sockets).toHaveLength(before + 1);
}`,
          },
          {
            name: 'the default cap is 8000',
            code: FAKE + `connect('wss://board.test/live', { createSocket, onMessage: spy() });
for (const wait of [500, 1000, 2000, 4000, 8000, 8000]) {
  const before = sockets.length;
  drop(sockets[before - 1]);
  await clock.tick(wait - 1);
  expect(sockets).toHaveLength(before);
  await clock.tick(1);
  expect(sockets).toHaveLength(before + 1);
}`,
          },
          {
            name: 'a socket that opens resets the wait',
            code: FAKE + `connect('wss://board.test/live', { createSocket, onMessage: spy() });
drop(sockets[0]);
await clock.tick(500);
drop(sockets[1]);
await clock.tick(1000);
open(sockets[2]);
drop(sockets[2]);
await clock.tick(499);
expect(sockets).toHaveLength(3);
await clock.tick(1);
expect(sockets).toHaveLength(4);`,
          },
          {
            name: 'no reconnect after close',
            code: FAKE + `const c = connect('wss://board.test/live', { createSocket, onMessage: spy() });
open(sockets[0]);
c.close();
await clock.tick(60000);
expect(sockets).toHaveLength(1);`,
          },
          {
            name: 'close while waiting cancels the retry',
            code: FAKE + `const c = connect('wss://board.test/live', { createSocket, onMessage: spy() });
open(sockets[0]);
drop(sockets[0]);
c.close();
await clock.tick(60000);
expect(sockets).toHaveLength(1);
expect(clock.pending()).toBe(0);`,
          },
          {
            name: 'sends while down wait for the next socket',
            code: FAKE + `const c = connect('wss://board.test/live', { createSocket, onMessage: spy() });
open(sockets[0]);
drop(sockets[0]);
expect(c.status()).toBe('connecting');
c.send('x');
expect(sockets[0].sent).toEqual([]);
await clock.tick(500);
open(sockets[1]);
expect(sockets[1].sent).toEqual(['x']);`,
          },
        ],
      },
      {
        title: 'Heartbeat and timeout',
        brief: [
          'With `heartbeatMs`, send the text `"ping"` every `heartbeatMs` while the socket is open, and never before it opens or after it closes. With `heartbeatTimeoutMs` as well, if no message of any kind arrives within that time after a ping, close the socket yourself so the normal reconnect runs. `close()` stops the heartbeat.',
        ],
        tests: [
          {
            name: 'pings every heartbeatMs once open',
            code: FAKE + `connect('wss://board.test/live', { createSocket, onMessage: spy(), heartbeatMs: 1000 });
open(sockets[0]);
await clock.tick(999);
expect(sockets[0].sent).toEqual([]);
await clock.tick(1);
expect(sockets[0].sent).toEqual(['ping']);
await clock.tick(2000);
expect(sockets[0].sent).toEqual(['ping', 'ping', 'ping']);`,
          },
          {
            name: 'no ping while still connecting',
            code: FAKE + `connect('wss://board.test/live', { createSocket, onMessage: spy(), heartbeatMs: 1000 });
await clock.tick(5000);
expect(sockets[0].sent).toEqual([]);`,
          },
          {
            name: 'stops pinging a socket that closed',
            code: FAKE + `connect('wss://board.test/live', { createSocket, onMessage: spy(), heartbeatMs: 1000 });
open(sockets[0]);
await clock.tick(1000);
drop(sockets[0]);
await clock.tick(499);
expect(sockets[0].sent).toEqual(['ping']);
expect(clock.pending()).toBe(1);`,
          },
          {
            name: 'a reply in time keeps the connection',
            code: FAKE + `connect('wss://board.test/live', { createSocket, onMessage: spy(), heartbeatMs: 1000, heartbeatTimeoutMs: 500 });
open(sockets[0]);
await clock.tick(1000);
await clock.tick(300);
receive(sockets[0], 'anything at all');
await clock.tick(1000);
expect(sockets[0].closes).toBe(0);
expect(sockets[0].sent).toEqual(['ping', 'ping']);`,
          },
          {
            name: 'no reply closes the socket after the timeout',
            code: FAKE + `connect('wss://board.test/live', { createSocket, onMessage: spy(), heartbeatMs: 1000, heartbeatTimeoutMs: 500 });
open(sockets[0]);
await clock.tick(1000);
await clock.tick(499);
expect(sockets[0].closes).toBe(0);
await clock.tick(1);
expect(sockets[0].closes).toBe(1);`,
          },
          {
            name: 'a timed out socket is replaced and pinged again',
            code: FAKE + `connect('wss://board.test/live', { createSocket, onMessage: spy(), heartbeatMs: 1000, heartbeatTimeoutMs: 500 });
open(sockets[0]);
await clock.tick(1500);
await clock.tick(500);
expect(sockets).toHaveLength(2);
open(sockets[1]);
await clock.tick(1000);
expect(sockets[1].sent).toEqual(['ping']);`,
          },
          {
            name: 'close stops the heartbeat',
            code: FAKE + `const c = connect('wss://board.test/live', { createSocket, onMessage: spy(), heartbeatMs: 1000, heartbeatTimeoutMs: 500 });
open(sockets[0]);
c.close();
await clock.tick(10000);
expect(sockets[0].sent).toEqual([]);
expect(clock.pending()).toBe(0);`,
          },
        ],
      },
    ],
    hints: [
      'Keep a `state` string, an `outbox` array and the current `socket`. `send` writes to the socket only when `state` is open, otherwise it pushes to the outbox. Flush the outbox inside `onopen`.',
      'Do all reconnecting in `onclose`: if you did not call `close()`, `setTimeout` a new socket after `delay`, then double `delay` up to `maxDelayMs`. Set `delay` back to the base inside `onopen`. Keep the timer id so `close()` can clear it.',
      'The heartbeat is `setInterval` started in `onopen`: send `"ping"` and start a timeout that calls `socket.close()`. Clear that timeout in `onmessage`, and clear both timers in `onclose` and `close()`.',
    ],
  },

  selfCheck: {
    points: [
      'I can list the four readyState values and say which one is a fresh socket',
      'I know that send throws InvalidStateError while CONNECTING, and drops data silently after',
      'I can say that onerror is always followed by onclose, and what codes 1000 and 1006 mean',
      'I can write a useEffect that opens a socket, closes it in cleanup and stops its own onclose from reconnecting',
      'I can explain backoff, a cap, a reset on success and why jitter helps',
      'I can say why a heartbeat is needed when a connection dies silently',
      'I can choose between polling, long polling, SSE and WebSockets and say why SSE reconnects by itself',
    ],
    followUps: [
      'The tab is hidden or the phone sleeps. How should the socket behave?',
      'How would you authenticate a WebSocket when the browser API cannot set headers?',
      'The server restarts and ten thousand clients reconnect at once. What helps?',
      'How do you scale WebSocket servers across several machines, and where does a message from one user reach another?',
    ],
  },
};

export default lesson;
