// Interview lesson, code workspace (SPEC 10). Teaches debounce and throttle with a timeline scene:
// one array of time slots for calls, one for the runs that come out of them.
import type { ArrayStructure, Tone } from '../../schema';
import type { InterviewLesson } from '../../interview-schema';

const SLOTS = 7;
type Entry = [value: string, tone?: Tone];

/** One row of time slots. `entries` maps a slot to the value and tone drawn there; other slots are empty. */
const row = (id: string, label: string, entries: Record<number, Entry>, pointerAt?: number, pointerTone?: Tone): ArrayStructure => ({
  kind: 'array',
  id,
  label,
  cells: Array.from({ length: SLOTS }, (_, i) => {
    const entry = entries[i];
    return entry ? { id: `${id}${i}`, value: entry[0], tone: entry[1] } : { id: `${id}${i}`, value: '-', tone: 'idle' as Tone };
  }),
  pointers: pointerAt === undefined ? undefined : [{ id: 'now', at: pointerAt, tone: pointerTone ?? 'active' }],
});

const lesson: InterviewLesson = {
  kind: 'lesson',
  slug: 'debounce-and-throttle',
  title: 'Debounce and throttle',
  module: 'async-javascript',
  topic: 'Timers and rate control',
  difficulty: 'medium',
  minutes: 20,
  youllLearn: [
    'Why a search box should not fire on every keystroke',
    'How debounce restarts one timer on each call',
    'How throttle caps how often a function can run',
    'Keeping the latest arguments and the right this',
  ],

  problem: {
    statement: [
      'A search box calls `search(text)` on every keystroke, so typing "cat" sends three requests. Write `debounce(fn, wait)`: it returns a function that waits until calls have stopped for `wait` milliseconds, then runs `fn` once.',
      'The run uses the arguments and the `this` of the latest call. Calls that arrive while the wait is still counting down restart it. Later, the interviewer will ask for `cancel`, `flush` and a `throttle` as well.',
    ],
    examples: [
      {
        input: 'const find = debounce(search, 300); find("c"); find("ca"); find("cat");',
        output: 'search("cat") runs once, 300 ms after the last call',
      },
    ],
    constraints: ['wait is a number of milliseconds', 'fn is not called until the wait passes with no new call', 'Use setTimeout and clearTimeout only'],
  },

  steps: [
    {
      kind: 'concept',
      title: 'One call per keystroke',
      body: [
        'Type "cat" into a search box and the input handler fires three times: for c, ca and cat. Each call is cheap, but if each one sends a network request, you pay for three and use one.',
        'The timeline shows the calls, one slot per 100 ms. We want fewer runs than calls.',
      ],
      leet: { pose: 'idle', says: "I'm Leet. Each slot is one tick of the clock. Watch the second row stay quiet." },
      scene: {
        structures: [row('calls', 'calls', { 0: ['c', 'active'], 1: ['ca', 'active'], 2: ['cat', 'active'] }), row('runs', 'runs', {})],
        caption: 'Three calls, nothing decided yet',
        leet: { at: 'calls/calls2' },
      },
    },
    {
      kind: 'concept',
      title: 'Delay alone is not enough',
      body: [
        'The first fix is to wrap the call in `setTimeout(fn, wait)`. Every request is now late, but nothing is cancelled, so c, ca and cat all still run, one after another.',
        'You have moved the problem, not solved it. The old timers need to be stopped.',
      ],
      quiz: {
        question: 'How many times does `fn` run?',
        code: `const later = (x) => setTimeout(() => fn(x), 200);
later('c');
later('ca');
later('cat');`,
        options: ['Once, with "cat"', 'Three times, in order', 'Never'],
        answer: 1,
        explain: 'Each call sets its own timer and nothing clears the earlier ones, so all three fire, 200 ms after their own call.',
      },
      scene: {
        structures: [
          row('calls', 'calls', { 0: ['c'], 1: ['ca'], 2: ['cat'] }),
          row('runs', 'runs', { 2: ['c', 'bad'], 3: ['ca', 'bad'], 4: ['cat', 'bad'] }),
        ],
        caption: 'Late, but still three runs',
        leet: { pose: 'oops', at: 'runs/runs3' },
      },
    },
    {
      kind: 'concept',
      title: 'Restart the clock',
      body: [
        'Debounce keeps one timer in a variable. When a call arrives, it clears the pending timer if there is one, then starts a new timer for `wait`.',
        'Only a gap of `wait` with no calls lets a timer finish. The run is always for the latest call, because every earlier timer was cleared.',
      ],
      leet: { pose: 'hint', says: 'One variable, one timer. Clear before you set.' },
      scene: {
        structures: [row('calls', 'calls', { 0: ['c'], 1: ['ca'], 2: ['cat'] }), row('runs', 'runs', {})],
        vars: [
          { name: 'wait', value: 2 },
          { name: 'timer', value: 'none' },
        ],
        caption: 'Each call replaces the timer',
        leet: { at: 'calls/calls0' },
      },
    },
    {
      kind: 'concept',
      title: 'Call c, then call ca',
      body: [
        'With wait 2 ticks, "c" at slot 0 sets a timer for slot 2. Then "ca" arrives at slot 1, before that timer fires. We clear it and set a new one for slot 3.',
        'The run for "c" never happens. Its timer was cancelled one tick before it would have gone off.',
      ],
      scene: {
        structures: [row('calls', 'calls', { 0: ['c', 'muted'], 1: ['ca', 'active'], 2: ['cat'] }, 1), row('runs', 'runs', {})],
        vars: [
          { name: 'wait', value: 2 },
          { name: 'timer', value: 'slot 3', tone: 'active' },
        ],
        caption: 'The timer for c was cleared',
        leet: { at: 'calls/calls1' },
      },
    },
    {
      kind: 'concept',
      title: 'Call cat resets it again',
      body: [
        'Slot 2: "cat" arrives. The timer for slot 3 is cleared and a new one is set for slot 4. The saved arguments are now "cat".',
        'This is the whole trick. As long as calls keep coming within `wait` of each other, the timer keeps sliding forward.',
      ],
      scene: {
        structures: [row('calls', 'calls', { 0: ['c', 'muted'], 1: ['ca', 'muted'], 2: ['cat', 'active'] }, 2), row('runs', 'runs', {})],
        vars: [
          { name: 'args', value: 'cat' },
          { name: 'timer', value: 'slot 4', tone: 'active' },
        ],
        caption: 'Only the latest call is waiting',
        leet: { at: 'calls/calls2' },
      },
    },
    {
      kind: 'concept',
      title: 'Quiet, so it runs',
      body: [
        'Slots 3 and 4 pass with no new call. At slot 4 the timer fires and `fn` runs once, with "cat". Three keystrokes became one request.',
        'Debounce runs at the end of a burst. If the user keeps typing forever, it keeps waiting.',
      ],
      scene: {
        structures: [
          row('calls', 'calls', { 0: ['c', 'muted'], 1: ['ca', 'muted'], 2: ['cat', 'visited'] }, 4),
          row('runs', 'runs', { 4: ['cat', 'good'] }),
        ],
        vars: [{ name: 'timer', value: 'fired', tone: 'good' }],
        caption: 'One run, with the latest call',
        leet: { at: 'runs/runs4' },
      },
    },
    {
      kind: 'concept',
      title: 'Throttle: at most once per wait',
      body: [
        'Some events never go quiet, like scrolling. Debounce would wait forever. **Throttle** runs at once on the first call, then ignores or holds calls until `wait` has passed.',
        'With wait 3 and a call every tick, throttle runs at slots 0, 3 and 6. A held call runs once more at the end of the window, with its latest arguments.',
      ],
      quiz: {
        question: 'Which one fits a progress bar that follows scrolling?',
        options: ['Debounce, it runs after scrolling stops', 'Throttle, it updates steadily while scrolling', 'Neither'],
        answer: 1,
        explain: 'A bar that only moves when scrolling stops looks broken. Throttle keeps it updating, a few times a second.',
      },
      scene: {
        structures: [
          row('calls', 'calls', { 0: ['s1', 'good'], 1: ['s2', 'muted'], 2: ['s3', 'muted'], 3: ['s4', 'good'], 4: ['s5', 'muted'], 5: ['s6', 'muted'], 6: ['s7', 'good'] }),
          row('runs', 'runs', { 0: ['s1', 'good'], 3: ['s4', 'good'], 6: ['s7', 'good'] }),
        ],
        vars: [{ name: 'wait', value: 3 }],
        caption: 'Runs at 0, 3 and 6',
        leet: { at: 'runs/runs3' },
      },
    },
    {
      kind: 'challenge',
      title: 'Write debounce, then throttle',
      body: [
        'Build `debounce(fn, wait)` first, keeping the latest arguments and `this`. The interviewer will then ask for `cancel` and `flush`, and finally a `throttle` with a leading and a trailing run.',
      ],
      leet: { pose: 'hint', says: 'Tests run on a fake clock, so tick it forward and count how often fn ran.' },
    },
    {
      kind: 'recap',
      title: 'Recap',
      body: ['Both tools turn a stream of calls into fewer runs. They differ in when the run happens.'],
      takeaways: [
        '**Debounce** keeps one timer and restarts it on every call. It runs once the calls go quiet.',
        '**Throttle** runs at once, then at most once per `wait`, with a final run for held calls.',
        'Save the latest arguments and `this` on every call and use them when the timer fires.',
        'Clear the timer before you set a new one, and when you cancel.',
      ],
      complexity: { time: 'O(1) per call', space: 'O(1)' },
      scene: {
        structures: [
          row('calls', 'calls', { 0: ['c', 'muted'], 1: ['ca', 'muted'], 2: ['cat', 'visited'] }),
          row('runs', 'runs', { 4: ['cat', 'good'] }),
        ],
        vars: [{ name: 'runs', value: 1, tone: 'good' }],
        caption: 'Many calls, one run',
        leet: { at: 'runs/runs4' },
      },
    },
  ],

  workspace: {
    kind: 'code',
    exports: ['debounce', 'throttle'],
    starter: `// Return a function that runs fn once calls have stopped for wait ms, with the latest args and this.
function debounce(fn: (...args: any[]) => void, wait: number) {
  // Replace this with your version.
  return function (this: any, ...args: any[]) {};
}

// Run fn at once, then at most once per wait ms, with a final run using the latest args.
function throttle(fn: (...args: any[]) => void, wait: number) {
  return function (this: any, ...args: any[]) {};
}
`,
    solution: `// Return a function that runs fn once calls have stopped for wait ms, with the latest args and this.
function debounce(fn: (...args: any[]) => void, wait: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastArgs: any[] | undefined;
  let lastThis: any;

  function run() {
    timer = undefined;
    const args = lastArgs as any[];
    lastArgs = undefined;
    fn.apply(lastThis, args);
  }

  function debounced(this: any, ...args: any[]) {
    lastArgs = args;
    lastThis = this;
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(run, wait);
  }

  debounced.cancel = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    lastArgs = undefined;
  };

  debounced.flush = () => {
    if (timer === undefined) return;
    clearTimeout(timer);
    run();
  };

  return debounced;
}

// Run fn at once, then at most once per wait ms, with a final run using the latest args.
function throttle(fn: (...args: any[]) => void, wait: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastRun: number | undefined;
  let held: { args: any[]; self: any } | undefined;

  function run() {
    timer = undefined;
    lastRun = Date.now();
    const call = held as { args: any[]; self: any };
    held = undefined;
    fn.apply(call.self, call.args);
  }

  return function (this: any, ...args: any[]) {
    held = { args, self: this };
    if (lastRun === undefined || Date.now() - lastRun >= wait) {
      if (timer !== undefined) clearTimeout(timer);
      run();
    } else if (timer === undefined) {
      timer = setTimeout(run, wait - (Date.now() - lastRun));
    }
  };
}
`,
    parts: [
      {
        title: 'Debounce with latest args',
        brief: [
          '`debounce(fn, wait)` returns a function. Calling it starts or restarts a timer of `wait` ms. When the timer finishes with no newer call, `fn` runs once with the arguments and `this` of the latest call. It never runs at the moment of the call.',
        ],
        tests: [
          {
            name: 'waits for the quiet period before running',
            code: `const fn = spy();
const find = debounce(fn, 300);
find('cat');
expect(fn.callCount).toBe(0);
await clock.tick(299);
expect(fn.callCount).toBe(0);
await clock.tick(1);
expect(fn.callCount).toBe(1);`,
          },
          {
            name: 'each call restarts the wait',
            code: `const fn = spy();
const find = debounce(fn, 300);
find('c');
await clock.tick(200);
find('ca');
await clock.tick(200);
// 400 ms since the first call, but only 200 since the latest.
expect(fn.callCount).toBe(0);
await clock.tick(100);
expect(fn.callCount).toBe(1);`,
          },
          {
            name: 'runs once with the latest arguments',
            code: `const fn = spy();
const find = debounce(fn, 300);
find('c');
find('ca');
find('cat');
await clock.tick(300);
expect(fn.calls).toEqual([['cat']]);`,
          },
          {
            name: 'keeps this from the latest call',
            code: `let seen;
const box = { name: 'search box' };
box.find = debounce(function () { seen = this; }, 100);
box.find();
await clock.tick(100);
expect(seen).toBe(box);`,
          },
          {
            name: 'runs again after a second burst',
            code: `const fn = spy();
const find = debounce(fn, 100);
find('a');
await clock.tick(100);
find('b');
await clock.tick(100);
expect(fn.calls).toEqual([['a'], ['b']]);`,
          },
        ],
      },
      {
        title: 'Add cancel and flush',
        brief: [
          'The returned function gets two methods. `cancel()` drops the pending run, so `fn` does not run unless the function is called again. `flush()` runs the pending call right now with its latest arguments and clears the timer; with nothing pending it does nothing.',
        ],
        tests: [
          {
            name: 'cancel drops the pending run',
            code: `const fn = spy();
const find = debounce(fn, 300);
find('cat');
find.cancel();
await clock.tick(1000);
expect(fn.callCount).toBe(0);`,
          },
          {
            name: 'works again after cancel',
            code: `const fn = spy();
const find = debounce(fn, 300);
find('c');
find.cancel();
find('dog');
await clock.tick(300);
expect(fn.calls).toEqual([['dog']]);`,
          },
          {
            name: 'flush runs the pending call now with the latest args',
            code: `const fn = spy();
const find = debounce(fn, 300);
find('c');
find('cat');
find.flush();
expect(fn.calls).toEqual([['cat']]);`,
          },
          {
            name: 'flush clears the timer so fn runs only once',
            code: `const fn = spy();
const find = debounce(fn, 300);
find('cat');
find.flush();
await clock.tick(1000);
expect(fn.callCount).toBe(1);`,
          },
          {
            name: 'flush with nothing pending does nothing',
            code: `const fn = spy();
const find = debounce(fn, 300);
find.flush();
expect(fn.callCount).toBe(0);
find('cat');
await clock.tick(300);
find.flush();
// The call already ran, so a second flush has nothing to run.
expect(fn.callCount).toBe(1);`,
          },
        ],
      },
      {
        title: 'Throttle with leading and trailing',
        brief: [
          '`throttle(fn, wait)` runs `fn` at once on the first call. Further calls inside the next `wait` ms are held: when the window ends, `fn` runs once more with the latest held arguments. A call after a quiet window runs at once again. `this` is kept.',
        ],
        tests: [
          {
            name: 'first call runs at once',
            code: `const fn = spy();
const onScroll = throttle(fn, 100);
onScroll(10);
expect(fn.calls).toEqual([[10]]);`,
          },
          {
            name: 'held calls run once at the end with the latest args',
            code: `const fn = spy();
const onScroll = throttle(fn, 100);
onScroll(1);
onScroll(2);
onScroll(3);
expect(fn.calls).toEqual([[1]]);
await clock.tick(100);
expect(fn.calls).toEqual([[1], [3]]);`,
          },
          {
            name: 'a single call gets no extra trailing run',
            code: `const fn = spy();
const onScroll = throttle(fn, 100);
onScroll(1);
await clock.tick(1000);
expect(fn.callCount).toBe(1);`,
          },
          {
            name: 'runs at most once per wait under steady calls',
            code: `const fn = spy();
const onScroll = throttle(fn, 100);
for (let i = 0; i < 25; i++) {
  onScroll(i);
  await clock.tick(10);
}
// 250 ms of calls every 10 ms: runs at 0, 100 and 200.
expect(fn.callCount).toBe(3);`,
          },
          {
            name: 'runs at once again after a quiet window',
            code: `const fn = spy();
const onScroll = throttle(fn, 100);
onScroll('a');
await clock.tick(500);
onScroll('b');
expect(fn.calls).toEqual([['a'], ['b']]);`,
          },
          {
            name: 'keeps this',
            code: `const seen = [];
const bar = { update: throttle(function () { seen.push(this); }, 100) };
bar.update();
bar.update();
await clock.tick(100);
expect(seen).toEqual([bar, bar]);`,
          },
        ],
      },
    ],
    hints: [
      'Keep `timer`, `lastArgs` and `lastThis` in the closure. Every call overwrites the last two and, if `timer` is set, calls `clearTimeout` before setting a new one.',
      'Write the work that runs `fn` as one inner function. The timer, `flush()` and the throttle trailing run can then all call it.',
      'For throttle, remember when `fn` last ran with `Date.now()`. If `wait` has passed, run now. Otherwise store the arguments and, if no timer is set, set one for the time left.',
    ],
  },
};

export default lesson;
