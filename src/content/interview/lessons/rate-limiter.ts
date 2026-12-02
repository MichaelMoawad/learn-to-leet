// Interview lesson with a CODE workspace: a rate limiter that grows through three follow-ups.
// Part 1 fixed window, part 2 sliding window log, part 3 per-user limits. No em or en dashes.
import type { InterviewLesson } from '../../interview-schema';
import type { ArrayStructure, HashMapStructure, Pointer, Tone } from '../../schema';

// One user's request log, in seconds. Cell ids follow the value, so they stay put between steps.
const log = (
  times: number[],
  tones: Partial<Record<number, Tone>> = {},
  window?: [number, number],
  pointers: Pointer[] = [],
): ArrayStructure => ({
  kind: 'array',
  id: 'log',
  label: 'ada requests (second)',
  cells: times.map((value, i) => ({ id: `t${value}`, value, tone: tones[i] })),
  window,
  pointers,
});

const counts = (count: number): HashMapStructure => ({
  kind: 'hashmap',
  id: 'users',
  label: 'count by user',
  entries: [{ key: 'ada', value: count, tone: 'active' }],
});

const lesson: InterviewLesson = {
  kind: 'lesson',
  slug: 'rate-limiter',
  title: 'Design a rate limiter',
  module: 'practical-coding',
  topic: 'Rate limiting',
  difficulty: 'medium',
  minutes: 25,
  youllLearn: [
    'How a fixed window counts requests with two numbers',
    'Why a fixed window lets a burst through at the edge',
    'How a sliding log fixes the edge with timestamps',
    'How to take a per-user override without breaking old state',
  ],

  problem: {
    statement: [
      'You run an API and want to stop any one client from flooding it. Build a `RateLimiter` class. `new RateLimiter(limit, windowMs)` allows each user at most `limit` requests per `windowMs` milliseconds.',
      '`allow(userId)` is called once for every incoming request. Return `true` and count the request when the user is still under the limit, otherwise return `false`. Every user is tracked separately.',
      'Do not use timers. Read the time from `Date.now()` when a request arrives. The interviewer will add requirements as you go.',
    ],
    examples: [
      {
        input: 'limiter = new RateLimiter(3, 10000); ada calls allow() at seconds 1, 3, 4 and 8',
        output: 'true, true, true, false',
        note: 'Her fourth request lands inside the same 10 second window.',
      },
      {
        input: 'then ada calls allow() at second 12',
        output: 'true',
        note: 'Her first window has run out, so a new one opens.',
      },
    ],
    constraints: [
      'limit is a positive whole number and windowMs is a positive number.',
      'userId is a string. Use Date.now() for time, no timers.',
    ],
  },

  steps: [
    {
      kind: 'concept',
      title: 'Too many requests',
      body: [
        'An API needs to protect itself from clients that send too much. `RateLimiter(limit, windowMs)` answers `allow(userId)` with yes until a user has made `limit` requests inside `windowMs`, then no.',
        'Ada has a limit of 3 per 10 seconds. Her requests at seconds 1, 3 and 4 pass, and the one at second 8 is refused.',
      ],
      leet: { pose: 'idle', says: 'Rounds like this start small, then the interviewer adds rules. Keep your code easy to change.' },
      scene: {
        structures: [log([1, 3, 4, 8], { 0: 'visited', 1: 'visited', 2: 'visited', 3: 'bad' })],
        vars: [{ name: 'limit', value: 3 }, { name: 'windowMs', value: 10000 }],
        caption: 'The fourth request is one too many.',
      },
    },
    {
      kind: 'concept',
      title: 'First idea: a fixed window',
      body: [
        'Keep two numbers per user: `start`, when their window opened, and `count`, how many requests it holds. The first request opens the window.',
        'A counter that only ever goes up would block Ada forever, so the window has to end. No timers needed: compare `now` with `start` when a request arrives.',
      ],
      scene: {
        structures: [log([1], { 0: 'active' }, [0, 0]), counts(1)],
        vars: [{ name: 'start', value: 1, tone: 'active' }, { name: 'count', value: 1, tone: 'active' }, { name: 'limit', value: 3 }],
        caption: 'The first request opens Ada\'s window.',
      },
    },
    {
      kind: 'concept',
      title: 'Window full: say no',
      body: [
        'Requests at seconds 3 and 4 are allowed too, so `count` reaches 3. At second 8 the window is still open, because `8 - 1 = 7` is less than `windowMs`.',
        '`count` equals `limit`, so deny the request and leave `count` alone.',
      ],
      scene: {
        structures: [log([1, 3, 4, 8], { 0: 'visited', 1: 'visited', 2: 'visited', 3: 'bad' }, [0, 3], [{ id: 'now', at: 3, tone: 'bad' }])],
        vars: [{ name: 'start', value: 1 }, { name: 'count', value: 3, tone: 'bad' }, { name: 'limit', value: 3 }],
        caption: 'count is 3 and limit is 3, so deny.',
      },
    },
    {
      kind: 'concept',
      title: 'The window rolls over',
      body: [
        'At second 12, `12 - 1 = 11` is at least `windowMs`, so Ada\'s old window is over.',
        'Open a new one: `start` becomes 12 and `count` goes back to 1. This request is allowed.',
      ],
      scene: {
        structures: [
          log([1, 3, 4, 8, 12], { 0: 'visited', 1: 'visited', 2: 'visited', 3: 'muted', 4: 'good' }, [4, 4], [{ id: 'now', at: 4 }]),
        ],
        vars: [{ name: 'start', value: 12, tone: 'active' }, { name: 'count', value: 1, tone: 'active' }, { name: 'limit', value: 3 }],
        caption: '12 - 1 = 11, past the window. Start fresh.',
      },
    },
    {
      kind: 'concept',
      title: 'The edge burst problem',
      body: [
        'Fixed windows leak at the edge. Say Ada\'s requests come at seconds 1, 9 and 10, which fills her window, then at 11, 12 and 13, which open a new one.',
        'Every one of those is allowed, so 5 requests pass in 5 seconds on a limit of 3 per 10.',
      ],
      leet: { pose: 'hint', says: 'Snapping time to windows is cheap, but the edge lets nearly double the limit through.' },
      quiz: {
        question: 'With a fixed window, what is the most requests one user can get through in any span as long as `windowMs`?',
        options: ['Exactly `limit`', 'Up to `2 * limit`', 'Unlimited'],
        answer: 1,
        explain: '`limit` requests at the very end of one window plus `limit` at the very start of the next fall inside one span.',
      },
      scene: {
        structures: [
          log([1, 9, 10, 11, 12, 13], { 0: 'visited', 1: 'compare', 2: 'compare', 3: 'compare', 4: 'compare', 5: 'compare' }, [1, 5]),
        ],
        vars: [{ name: 'limit', value: 3 }, { name: 'inWindow', value: 5, tone: 'bad' }],
        caption: 'Five allowed requests in 5 seconds.',
      },
    },
    {
      kind: 'concept',
      title: 'Sliding log: keep timestamps',
      body: [
        'Stop snapping time to windows. Keep the timestamp of every allowed request in a list per user.',
        'When a request arrives at `now`, drop timestamps that are `windowMs` or more old, then count what is left. The window now slides with every request.',
      ],
      scene: {
        structures: [log([1, 9, 10], { 0: 'compare', 1: 'idle', 2: 'idle' }, [0, 2])],
        vars: [{ name: 'now', value: 11, tone: 'active' }, { name: 'cutoff', value: 1, tone: 'compare' }, { name: 'limit', value: 3 }],
        caption: 'At second 11, anything at 1 or earlier has expired.',
      },
    },
    {
      kind: 'concept',
      title: 'Expire the old, then count',
      body: [
        'At second 11 the cutoff is `11 - 10 = 1`. The timestamp 1 is exactly `windowMs` old, so it is dropped.',
        'Two remain, under the limit of 3. Allow the request and add 11 to the log.',
      ],
      leet: { pose: 'hint', says: 'Drop from the front of the list. Old timestamps are always at the start.' },
      scene: {
        structures: [log([1, 9, 10, 11], { 0: 'muted', 1: 'compare', 2: 'compare', 3: 'good' }, [1, 3], [{ id: 'now', at: 3 }])],
        vars: [{ name: 'now', value: 11, tone: 'active' }, { name: 'count', value: 2, tone: 'active' }, { name: 'limit', value: 3 }],
        caption: '2 left in the window, so 11 is allowed.',
      },
    },
    {
      kind: 'concept',
      title: 'Denied requests leave no trace',
      body: [
        'At second 12 nothing has expired and the log holds 3 timestamps, which equals `limit`. Deny the request and do not record it.',
        'If denied requests counted, a client that keeps hammering the API would never get back in.',
      ],
      quiz: {
        question: 'A request is denied. Should its timestamp go into the log?',
        options: ['Yes, it was still a request', 'No, only allowed requests count'],
        answer: 1,
        explain: 'Recording denied requests keeps pushing the window forward, so a retrying client stays blocked for good.',
      },
      scene: {
        structures: [log([1, 9, 10, 11], { 0: 'muted', 1: 'compare', 2: 'compare', 3: 'compare' }, [1, 3])],
        vars: [{ name: 'now', value: 12, tone: 'active' }, { name: 'count', value: 3, tone: 'bad' }, { name: 'limit', value: 3 }],
        caption: '12 is denied and never joins the log.',
      },
    },
    {
      kind: 'challenge',
      title: 'Your turn',
      body: [
        'Build `RateLimiter` in three rounds: a fixed window per user, then the sliding log, then per-user limits with `setLimit`. Run checks the current part and every earlier one.',
        'Stuck? Ask Leet for a hint.',
      ],
    },
    {
      kind: 'recap',
      title: 'Recap',
      body: ['You built a limiter that survived two follow-ups. Here is what an interviewer asks next.'],
      takeaways: [
        '**Fixed window is cheap but leaky.** One `start` and one `count` per user, yet an edge burst can pass `2 * limit`.',
        '**Sliding log is exact.** Keep allowed timestamps, drop the expired ones from the front, count the rest. Never store denied requests.',
        '**Performance follow-ups.** The log holds up to `limit` timestamps per user, so memory grows with users. Evict idle users, or ask about a counter or token bucket. Across many servers you need a shared store with atomic updates.',
        '**Error handling follow-ups.** What if `limit` is 0 or negative, `windowMs` is 0, the clock goes backwards, or `userId` is empty? Validate early and say what `allow` returns.',
      ],
      complexity: { time: 'O(1) amortised per call', space: 'O(limit) per user' },
      scene: {
        structures: [log([9, 10, 11], { 0: 'good', 1: 'good', 2: 'good' }, [0, 2])],
        vars: [{ name: 'count', value: 3, tone: 'good' }, { name: 'limit', value: 3 }],
        caption: 'Three timestamps in the window, and a clear rule.',
      },
    },
  ],

  workspace: {
    kind: 'code',
    exports: ['RateLimiter'],
    starter: `class RateLimiter {
  constructor(limit: number, windowMs: number) {
    // Store the settings. Keep per-user state in a Map.
  }

  // Return true and count the request when userId is under the limit, otherwise false.
  allow(userId: string): boolean {
    // Replace this line with your version.
    return false;
  }

  // Part 3: give one user their own limit.
  setLimit(userId: string, n: number): void {
    // Not needed until part 3.
  }
}
`,
    solution: `class RateLimiter {
  // Sliding window log: the timestamps of each user's allowed requests, oldest first.
  private logs = new Map<string, number[]>();
  // Part 3: per-user limits, falling back to the default.
  private limits = new Map<string, number>();

  constructor(private limit: number, private windowMs: number) {}

  setLimit(userId: string, n: number): void {
    if (!Number.isInteger(n) || n < 0) {
      throw new Error('limit must be a whole number, 0 or more');
    }
    this.limits.set(userId, n);
  }

  allow(userId: string): boolean {
    const now = Date.now();
    let log = this.logs.get(userId);
    if (!log) {
      log = [];
      this.logs.set(userId, log);
    }
    // A request exactly windowMs old has expired. The log is sorted, so expired entries are a prefix.
    let expired = 0;
    while (expired < log.length && log[expired] <= now - this.windowMs) expired++;
    if (expired > 0) log.splice(0, expired);

    const limit = this.limits.get(userId) ?? this.limit;
    if (log.length >= limit) return false; // denied requests are never recorded
    log.push(now);
    return true;
  }
}
`,
    parts: [
      {
        title: 'Fixed window per user',
        brief: [
          'Build `RateLimiter(limit, windowMs)` with `allow(userId)`. It returns `true` and counts the request until the user has `limit` requests in their current window, then `false`. A user\'s window opens at their first request and ends `windowMs` later. The next request after that opens a new window with a fresh count. Denied requests change nothing. Users never affect each other.',
        ],
        tests: [
          {
            name: 'blocks the request after the limit',
            code: `const limiter = new RateLimiter(3, 10000);
await clock.tick(1000);
expect(limiter.allow('ada')).toBe(true); // second 1
await clock.tick(2000);
expect(limiter.allow('ada')).toBe(true); // second 3
await clock.tick(1000);
expect(limiter.allow('ada')).toBe(true); // second 4
await clock.tick(4000);
expect(limiter.allow('ada')).toBe(false); // second 8`,
          },
          {
            name: 'a new window opens after windowMs',
            code: `const limiter = new RateLimiter(3, 10000);
await clock.tick(1000);
limiter.allow('ada');
limiter.allow('ada');
limiter.allow('ada');
expect(limiter.allow('ada')).toBe(false);
// Second 12 is 11 seconds after the window opened at second 1.
await clock.tick(11000);
expect(limiter.allow('ada')).toBe(true);`,
          },
          {
            name: 'the window ends exactly at windowMs',
            code: `const limiter = new RateLimiter(1, 1000);
expect(limiter.allow('ada')).toBe(true);
await clock.tick(999);
expect(limiter.allow('ada')).toBe(false);
await clock.tick(1);
expect(limiter.allow('ada')).toBe(true);`,
          },
          {
            name: 'users are counted separately',
            code: `const limiter = new RateLimiter(1, 1000);
expect(limiter.allow('ada')).toBe(true);
expect(limiter.allow('ada')).toBe(false);
// Ada being blocked says nothing about Grace.
expect(limiter.allow('grace')).toBe(true);`,
          },
          {
            name: 'denied requests do not extend the window',
            code: `const limiter = new RateLimiter(1, 1000);
expect(limiter.allow('ada')).toBe(true);
await clock.tick(500);
expect(limiter.allow('ada')).toBe(false);
// The refused request at 500 must not push the window end past 1000.
await clock.tick(500);
expect(limiter.allow('ada')).toBe(true);`,
          },
          {
            name: 'the count starts again in a new window',
            code: `const limiter = new RateLimiter(2, 1000);
expect(limiter.allow('ada')).toBe(true);
expect(limiter.allow('ada')).toBe(true);
expect(limiter.allow('ada')).toBe(false);
await clock.tick(1000);
expect(limiter.allow('ada')).toBe(true);
expect(limiter.allow('ada')).toBe(true);
expect(limiter.allow('ada')).toBe(false);`,
          },
        ],
      },
      {
        title: 'Sliding window log',
        brief: [
          'Fixed windows let a burst through at the edge: `limit` requests just before a window ends and `limit` just after. Change `allow` to a sliding log. Allow a request only if fewer than `limit` allowed requests happened in the last `windowMs`. A request exactly `windowMs` old no longer counts. Denied requests are not recorded. Part 1 tests must still pass.',
        ],
        tests: [
          {
            name: 'a burst across a window edge is capped',
            code: `const limiter = new RateLimiter(3, 10000);
await clock.tick(1000);
expect(limiter.allow('ada')).toBe(true); // second 1
await clock.tick(8000);
expect(limiter.allow('ada')).toBe(true); // second 9
await clock.tick(1000);
expect(limiter.allow('ada')).toBe(true); // second 10
await clock.tick(1000);
expect(limiter.allow('ada')).toBe(true); // second 11, the request at 1 has expired
await clock.tick(1000);
// Three allowed requests (9, 10, 11) are still inside the last 10 seconds.
expect(limiter.allow('ada')).toBe(false); // second 12`,
          },
          {
            name: 'old requests expire one at a time',
            code: `const limiter = new RateLimiter(2, 1000);
expect(limiter.allow('ada')).toBe(true); // 0
await clock.tick(400);
expect(limiter.allow('ada')).toBe(true); // 400
await clock.tick(400);
expect(limiter.allow('ada')).toBe(false); // 800
await clock.tick(200);
expect(limiter.allow('ada')).toBe(true); // 1000, the request at 0 expired
expect(limiter.allow('ada')).toBe(false); // 400 and 1000 are still inside
await clock.tick(400);
expect(limiter.allow('ada')).toBe(true); // 1400, the request at 400 expired`,
          },
          {
            name: 'every expired request is dropped at once',
            code: `const limiter = new RateLimiter(3, 1000);
expect(limiter.allow('ada')).toBe(true);
expect(limiter.allow('ada')).toBe(true);
expect(limiter.allow('ada')).toBe(true);
await clock.tick(1000);
// All three old requests expire together, so three new ones fit.
expect(limiter.allow('ada')).toBe(true);
expect(limiter.allow('ada')).toBe(true);
expect(limiter.allow('ada')).toBe(true);
expect(limiter.allow('ada')).toBe(false);`,
          },
          {
            name: 'denied requests are not recorded',
            code: `const limiter = new RateLimiter(1, 1000);
expect(limiter.allow('ada')).toBe(true);
await clock.tick(500);
expect(limiter.allow('ada')).toBe(false);
await clock.tick(500);
// Only the allowed request at 0 was logged, and it has now expired.
expect(limiter.allow('ada')).toBe(true);`,
          },
          {
            name: 'a request exactly windowMs old has expired',
            code: `const limiter = new RateLimiter(2, 1000);
expect(limiter.allow('ada')).toBe(true);
await clock.tick(500);
expect(limiter.allow('ada')).toBe(true);
await clock.tick(499);
expect(limiter.allow('ada')).toBe(false); // 999
await clock.tick(1);
expect(limiter.allow('ada')).toBe(true); // 1000`,
          },
          {
            name: 'users have separate logs',
            code: `const limiter = new RateLimiter(2, 1000);
limiter.allow('ada');
limiter.allow('ada');
expect(limiter.allow('ada')).toBe(false);
expect(limiter.allow('grace')).toBe(true);
expect(limiter.allow('grace')).toBe(true);
expect(limiter.allow('grace')).toBe(false);`,
          },
        ],
      },
      {
        title: 'Per-user limits',
        brief: [
          'Paying customers get more. Add `setLimit(userId, n)`: that user\'s limit becomes `n` from now on and everyone else keeps the default. It applies to requests already logged: lowering below the current count blocks the user until old requests expire, raising lets more through at once. `n` must be a whole number of 0 or more, otherwise throw an `Error` and change nothing. A limit of 0 blocks the user.',
        ],
        tests: [
          {
            name: 'a raised limit lets more through',
            code: `const limiter = new RateLimiter(1, 1000);
limiter.setLimit('ada', 4);
for (let i = 0; i < 4; i++) {
  expect(limiter.allow('ada')).toBe(true);
}
expect(limiter.allow('ada')).toBe(false);`,
          },
          {
            name: 'other users keep the default limit',
            code: `const limiter = new RateLimiter(1, 1000);
limiter.setLimit('ada', 4);
expect(limiter.allow('grace')).toBe(true);
expect(limiter.allow('grace')).toBe(false);`,
          },
          {
            name: 'lowering the limit applies to requests already made',
            code: `const limiter = new RateLimiter(3, 1000);
limiter.allow('ada');
limiter.allow('ada');
limiter.allow('ada');
limiter.setLimit('ada', 1);
// Three requests are logged and her limit is now 1.
expect(limiter.allow('ada')).toBe(false);
await clock.tick(1000);
expect(limiter.allow('ada')).toBe(true);
expect(limiter.allow('ada')).toBe(false);`,
          },
          {
            name: 'raising the limit unblocks a full user at once',
            code: `const limiter = new RateLimiter(2, 1000);
limiter.allow('ada');
limiter.allow('ada');
expect(limiter.allow('ada')).toBe(false);
limiter.setLimit('ada', 3);
expect(limiter.allow('ada')).toBe(true);
expect(limiter.allow('ada')).toBe(false);`,
          },
          {
            name: 'setLimit works before the first request',
            code: `const limiter = new RateLimiter(1, 1000);
limiter.setLimit('vip', 3);
expect(limiter.allow('vip')).toBe(true);
expect(limiter.allow('vip')).toBe(true);
expect(limiter.allow('vip')).toBe(true);
expect(limiter.allow('vip')).toBe(false);`,
          },
          {
            name: 'a limit of 0 blocks the user',
            code: `const limiter = new RateLimiter(5, 1000);
limiter.setLimit('spammer', 0);
expect(limiter.allow('spammer')).toBe(false);
expect(limiter.allow('ada')).toBe(true);`,
          },
          {
            name: 'setLimit rejects bad numbers and changes nothing',
            code: `const limiter = new RateLimiter(1, 1000);
expect(() => limiter.setLimit('ada', -1)).toThrow();
expect(() => limiter.setLimit('ada', 1.5)).toThrow();
expect(() => limiter.setLimit('ada', NaN)).toThrow();
// The default limit of 1 still applies.
expect(limiter.allow('ada')).toBe(true);
expect(limiter.allow('ada')).toBe(false);`,
          },
        ],
      },
    ],
    hints: [
      'Per user, store when the window opened and how many requests it holds. Compare `Date.now()` with that start on each call. No timers.',
      'For the sliding log keep an array of allowed timestamps per user. Remove every timestamp at or before `now - windowMs` from the front, then compare the length with the limit. Push only when you allow.',
      'Keep a Map of per-user limits and look the limit up inside `allow`, falling back to the default. Then lowering and raising work on logs that already exist.',
    ],
  },
};

export default lesson;
