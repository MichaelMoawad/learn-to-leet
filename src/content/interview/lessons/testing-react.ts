// Interview lesson, code workspace (SPEC 10). Teaches the Testing Library query variants by building them.
// Scenes: tables of "variant to outcome" for 0, 1 and many matches, a timeline of findBy retries,
// the query priority list, the events behind a click, a queue of fake timers, a state update that
// misses act, and a mock sitting on the edge of a small architecture.
// Copy rules: our own words, no company names, no em or en dashes anywhere in the file.
import type { ArrayStructure, GraphStructure, HashMapStructure, QueueStructure, Tone } from '../../schema';
import type { InterviewLesson } from '../../interview-schema';

type Entry = [key: string, value: string, tone?: Tone];

const table = (id: string, label: string, rows: Entry[]): HashMapStructure => ({
  kind: 'hashmap',
  id,
  label,
  entries: rows.map(([key, value, tone]) => ({ key, value, tone })),
});

/** Retry attempts on a timeline, in ms. The first `miss` attempts fail, then one passes. */
const attempts = (miss: number, rest: Tone): ArrayStructure => ({
  kind: 'array',
  id: 'tries',
  label: 'findBy attempts (ms)',
  cells: ['0', '50', '100', '150', '200', '250'].map((value, i) => ({
    id: 't' + i,
    value,
    tone: i < miss ? 'bad' : i === miss ? 'good' : rest,
  })),
});

const PRIORITY = ['role', 'labl', 'plch', 'text', 'val', 'alt', 'titl', 'id'];

const priority = (): ArrayStructure => ({
  kind: 'array',
  id: 'order',
  label: 'try in this order',
  cells: PRIORITY.map((value, i) => ({
    id: 'p' + i,
    value,
    tone: i === 0 ? 'good' : i === PRIORITY.length - 1 ? 'muted' : undefined,
  })),
});

const events = (): QueueStructure[] => [
  { kind: 'queue', id: 'fire', label: 'fireEvent.click', items: [{ id: 'f0', value: 'clk', tone: 'active' }] },
  {
    kind: 'queue',
    id: 'user',
    label: 'user.click',
    items: [
      { id: 'u0', value: 'over' },
      { id: 'u1', value: 'down' },
      { id: 'u2', value: 'focs' },
      { id: 'u3', value: 'up' },
      { id: 'u4', value: 'clk', tone: 'active' },
    ],
  },
];

const timers = (items: { id: string; value: string; sub: string; tone?: Tone }[]): QueueStructure => ({
  kind: 'queue',
  id: 'timers',
  label: 'pending timers (ms)',
  items,
});

const architecture: GraphStructure = {
  kind: 'graph',
  id: 'arch',
  directed: true,
  nodes: [
    { id: 'ui', value: 'UI', at: [0, 0], tone: 'active' },
    { id: 'api', value: 'API', at: [1, 0], tone: 'compare' },
    { id: 'net', value: 'NET', at: [2, 0], tone: 'muted' },
  ],
  edges: [
    { from: 'ui', to: 'api' },
    { from: 'api', to: 'net', tone: 'muted' },
  ],
};

const lesson: InterviewLesson = {
  kind: 'lesson',
  slug: 'testing-react',
  title: 'Testing React',
  module: 'react-js-fundamentals',
  topic: 'Jest and Testing Library',
  difficulty: 'medium',
  minutes: 25,
  youllLearn: [
    'What getBy, queryBy and findBy do with 0, 1 and many matches',
    'Which query to reach for first, and why test ids come last',
    'userEvent versus fireEvent, fake timers and act warnings',
    'What to mock, and what not to test',
  ],

  problem: {
    statement: [
      'Build a tiny version of Testing Library\'s text queries so you know exactly what each variant does. `createQueries(getNodes)` takes a function that returns the current array of nodes, each shaped like `{ text }`, and returns `getByText`, `queryByText`, `getAllByText`, `queryAllByText` and `findByText`. A string matches the whole text exactly; a RegExp matches anywhere in it.',
      'Then write `waitFor(callback, { timeout = 1000, interval = 50 })`, which keeps calling a callback until it stops throwing. `findByText` is `getByText` inside `waitFor`.',
    ],
    examples: [
      {
        input: 'nodes are [{ text: "Save" }, { text: "Cancel" }]; getByText("Save")',
        output: 'the first node',
      },
      { input: 'getByText("Delete") with no such node', output: 'throws "Unable to find an element with the text: Delete"' },
      { input: 'queryByText("Delete") with no such node', output: 'null' },
    ],
    constraints: [
      'Error messages start with "Unable to find" for no match and "Found multiple" for several.',
      'getNodes() is called on every query, because the DOM changes between calls.',
      'The waitFor callback is synchronous. Use setTimeout for the retries.',
    ],
  },

  steps: [
    {
      kind: 'concept',
      title: 'getBy wants exactly one',
      body: [
        'Testing Library finds elements with queries, and the prefix says what happens when the count is not what you expected.',
        '`getBy` demands exactly one match. With no match it throws, and with several matches it throws too, so a passing `getBy` always hands back one element.',
      ],
      scene: {
        structures: [
          table('getBy', 'getByText, by matches', [
            ['0', 'throws', 'bad'],
            ['1', 'node', 'good'],
            ['2+', 'throws', 'bad'],
          ]),
        ],
        caption: 'getBy: one node or an error',
      },
    },
    {
      kind: 'concept',
      title: 'queryBy and the All variants',
      body: [
        '`queryBy` returns `null` when nothing matches, so it is the way to assert that something is absent from the page.',
        'The `All` variants return arrays. `getAllBy` throws on no match, while `queryAllBy` gives an empty array. Use `getBy` for what must exist and `queryBy` for what must not.',
      ],
      leet: { pose: 'hint', says: 'getBy throws on nothing, so it can never prove something is missing.' },
      quiz: {
        question: 'The page shows two rows that both read "Row". What does this line do?',
        code: `const row = screen.queryByText('Row');`,
        options: ['Returns the first row', 'Returns null', 'Throws "Found multiple elements"'],
        answer: 2,
        explain: 'queryBy only returns null for no match. With two or more matches it throws, like getBy. Use queryAllBy to work with several matches.',
      },
      scene: {
        structures: [
          table('none', 'with no match', [
            ['get', 'throws', 'muted'],
            ['query', 'null', 'good'],
            ['gAll', 'throws', 'bad'],
            ['qAll', '[]', 'good'],
          ]),
        ],
        vars: [{ name: 'All variants, 1+ match', value: 'array' }],
        caption: 'Only the query variants allow no match',
      },
    },
    {
      kind: 'concept',
      title: 'findBy retries until it shows',
      body: [
        '`findBy` returns a promise. It runs `getBy` again every 50 ms and resolves as soon as one call passes, so use it for things that appear after a request or a timer.',
        'If nothing passes within the default 1000 ms timeout, it rejects with the last error. Several matches count as a failed attempt too, so it keeps retrying.',
      ],
      leet: { pose: 'hint', says: 'findBy is getBy plus waitFor. Same errors, just retried.' },
      scene: {
        structures: [attempts(3, 'muted')],
        vars: [
          { name: 'timeout', value: 1000 },
          { name: 'interval', value: 50 },
        ],
        caption: 'Three misses, then the node shows',
      },
    },
    {
      kind: 'concept',
      title: 'Query priority: role first',
      body: [
        'Query the way a user finds things. The order is role, label text, placeholder text, text, display value, alt text, title, and test id last.',
        'A role query with a `name` also checks accessibility: a button without an accessible name fails to match. A test id is a last resort, for things no user can tell apart by anything visible.',
      ],
      scene: {
        structures: [priority()],
        caption: 'Role first, test id last',
      },
    },
    {
      kind: 'concept',
      title: 'userEvent versus fireEvent',
      body: [
        '`fireEvent.click` dispatches exactly one click event. `userEvent` simulates what a person does: hover, press, focus, release, then click.',
        'In v14 you call `userEvent.setup()` first, and every action returns a promise, so write `await user.click(button)`. Without the await, the assertion runs before the update.',
      ],
      leet: { pose: 'hint', says: 'Forgetting await on a v14 call is the classic flaky test.' },
      scene: {
        structures: events(),
        caption: 'One event, or the whole gesture',
      },
    },
    {
      kind: 'concept',
      title: 'Fake timers and userEvent',
      body: [
        'Jest fake timers freeze `setTimeout`, so a 300 ms debounce or a 3 second toast can be skipped. Call `jest.useFakeTimers()`, then `jest.advanceTimersByTime(300)`.',
        'userEvent waits on timers between actions, so with a fake clock it hangs unless you pass `advanceTimers: jest.advanceTimersByTime` to `userEvent.setup`. Restore real timers in `afterEach`.',
      ],
      quiz: {
        question: 'Fake timers are on. Why does this test fail?',
        code: `const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
user.click(screen.getByRole('button'));
expect(screen.getByText('Clicked')).toBeInTheDocument();`,
        options: [
          'Fake timers block DOM events',
          'user.click returns a promise that was not awaited',
          'advanceTimers must be called by hand after each click',
        ],
        answer: 1,
        explain: 'userEvent v14 actions are async, fake timers or not. Without await, the expect runs before the click finishes. The advanceTimers option already keeps the fake clock moving.',
      },
      scene: {
        structures: [
          timers([
            { id: 'tm0', value: '300', sub: 'debounce', tone: 'active' },
            { id: 'tm1', value: '3000', sub: 'toast' },
          ]),
        ],
        vars: [{ name: 'now', value: 0 }],
        caption: 'The fake clock holds both still',
      },
    },
    {
      kind: 'concept',
      title: 'act warnings explained',
      body: [
        'React warns "not wrapped in act(...)" when state changes outside `act`. `render`, `userEvent`, `findBy` and `waitFor` already wrap themselves in it.',
        'Your own code does not. Advancing a fake timer that sets state needs `act(() => jest.advanceTimersByTime(500))`, or the update happens outside act and React warns.',
      ],
      quiz: {
        question: 'This test passes but logs an act warning. What causes it?',
        code: `test('shows the name', () => {
  render(<Profile />);
  screen.findByText('Ada');
});`,
        options: [
          'findBy is not awaited, so the data arrives after the test has ended',
          'render must always be wrapped in act by hand',
          'findBy cannot be used with fetched data',
        ],
        answer: 0,
        explain: 'findBy wraps its waiting in act, but only while it is awaited. The test ends first, and the fetch then sets state with nothing watching. Make the test async and await it.',
      },
      scene: {
        structures: [
          {
            kind: 'linkedList',
            id: 'update',
            label: 'one update',
            nodes: [
              { id: 'n0', value: 'tick', tone: 'visited' },
              { id: 'n1', value: 'set', tone: 'bad' },
              { id: 'n2', value: 'DOM', tone: 'muted' },
            ],
          },
        ],
        caption: 'State set outside act',
      },
    },
    {
      kind: 'concept',
      title: 'Mocks, and what not to test',
      body: [
        '`jest.fn()` is a standalone spy for a callback prop. `jest.spyOn(obj, "method")` watches a real method and can be restored. `jest.mock("./api")` replaces a whole module, and is hoisted above the imports.',
        'Mock the edges, then assert what the user sees or what leaves the component. Never its state, hook calls or class names, and do not snapshot everything.',
      ],
      leet: { pose: 'hint', says: 'If a refactor with the same behaviour breaks your test, the test was wrong.' },
      scene: {
        structures: [architecture],
        caption: 'Fake the edge, keep the UI real',
      },
    },
    {
      kind: 'challenge',
      title: 'Build the queries',
      body: [
        'Write `createQueries` with the five text queries, then `waitFor`, in the workspace. The interviewer starts with 0, 1 and many matches, then the All variants, then retries with a fake clock.',
      ],
    },
    {
      kind: 'recap',
      title: 'Recap',
      body: ['Pick the query by what you expect, and test what the user can see.'],
      takeaways: [
        '`getBy` throws on 0 and on many, `queryBy` returns null on 0, `findBy` retries for 1000 ms.',
        'Query by role first, then label, placeholder, text, display value, alt, title, and test id last.',
        '`userEvent` v14 is async and plays a whole gesture, while `fireEvent` dispatches one event.',
        'With fake timers, pass `advanceTimers` to userEvent and wrap manual advances in `act`.',
        'Mock the edges, and assert behaviour instead of state, hooks or snapshots.',
      ],
      complexity: { time: 'O(n) per query', space: 'O(n)' },
      scene: {
        structures: [
          table('pick', 'expect it, then use', [
            ['none', 'query', 'good'],
            ['one', 'get', 'good'],
            ['late', 'find', 'good'],
          ]),
        ],
        caption: 'Choose by what you expect',
      },
    },
  ],

  workspace: {
    kind: 'code',
    exports: ['createQueries', 'waitFor'],
    starter: `// Build the text queries over whatever getNodes() returns right now.
function createQueries(getNodes) {
  // Replace these placeholders with your versions.
  return {
    getByText: () => null,
    queryByText: () => null,
    getAllByText: () => [],
    queryAllByText: () => [],
    findByText: () => Promise.resolve(null),
  };
}

// Call callback until it stops throwing, then resolve with its value. Reject with the last error at the timeout.
function waitFor(callback, options = {}) {
  // Replace this line with your version.
  return Promise.resolve(undefined);
}
`,
    solution: `// Build the text queries over whatever getNodes() returns right now.
function createQueries(getNodes) {
  const matches = (node, matcher) =>
    typeof matcher === 'string' ? node.text === matcher : matcher.test(node.text);

  const queryAllByText = (matcher) => getNodes().filter((node) => matches(node, matcher));

  const getAllByText = (matcher) => {
    const found = queryAllByText(matcher);
    if (found.length === 0) throw new Error('Unable to find an element with the text: ' + matcher);
    return found;
  };

  const queryByText = (matcher) => {
    const found = queryAllByText(matcher);
    if (found.length > 1) throw new Error('Found multiple elements with the text: ' + matcher);
    return found.length === 1 ? found[0] : null;
  };

  const getByText = (matcher) => {
    const found = queryByText(matcher);
    if (found === null) throw new Error('Unable to find an element with the text: ' + matcher);
    return found;
  };

  // findBy is getBy, retried.
  const findByText = (matcher, options) => waitFor(() => getByText(matcher), options);

  return { getByText, queryByText, getAllByText, queryAllByText, findByText };
}

// Call callback until it stops throwing, then resolve with its value. Reject with the last error at the timeout.
function waitFor(callback, { timeout = 1000, interval = 50 } = {}) {
  return new Promise((resolve, reject) => {
    let elapsed = 0;
    const attempt = () => {
      try {
        resolve(callback());
      } catch (error) {
        if (elapsed >= timeout) {
          reject(error);
          return;
        }
        // Never wait past the timeout, so the last attempt lands exactly on it.
        const wait = Math.min(interval, timeout - elapsed);
        elapsed += wait;
        setTimeout(attempt, wait);
      }
    };
    attempt();
  });
}
`,
    parts: [
      {
        title: 'getByText and queryByText',
        brief: [
          'Every node is `{ text }`. A string matches the whole text. `getByText` returns the one matching node, throws an Error starting "Unable to find" for none and "Found multiple" for several. `queryByText` returns null for none, the node for one, and still throws "Found multiple" for several. Read `getNodes()` on every call.',
        ],
        tests: [
          {
            name: 'getByText returns the one matching node',
            code: `const nodes = [{ text: 'Save' }, { text: 'Cancel' }];
const q = createQueries(() => nodes);
expect(q.getByText('Save')).toBe(nodes[0]);`,
          },
          {
            name: 'getByText throws "Unable to find" when nothing matches',
            code: `const q = createQueries(() => [{ text: 'Save' }]);
expect(() => q.getByText('Delete')).toThrow(/^Unable to find/);`,
          },
          {
            name: 'getByText throws "Found multiple" when several match',
            code: `const q = createQueries(() => [{ text: 'Row' }, { text: 'Row' }]);
expect(() => q.getByText('Row')).toThrow(/^Found multiple/);`,
          },
          {
            name: 'queryByText returns null when nothing matches',
            code: `const q = createQueries(() => [{ text: 'Save' }]);
expect(q.queryByText('Delete')).toBeNull();`,
          },
          {
            name: 'queryByText returns the node for exactly one match',
            code: `const nodes = [{ text: 'Save' }, { text: 'Cancel' }];
const q = createQueries(() => nodes);
expect(q.queryByText('Cancel')).toBe(nodes[1]);`,
          },
          {
            name: 'queryByText still throws when several match',
            code: `const q = createQueries(() => [{ text: 'Row' }, { text: 'Row' }]);
// null is only for "nothing found". Two matches is an ambiguous question, so it throws.
expect(() => q.queryByText('Row')).toThrow(/^Found multiple/);`,
          },
          {
            name: 'a string must match the whole text',
            code: `const q = createQueries(() => [{ text: 'Save draft' }]);
expect(q.queryByText('Save')).toBeNull();
expect(q.queryByText('save draft')).toBeNull();`,
          },
          {
            name: 'reads the current nodes on every call',
            code: `const nodes = [];
const q = createQueries(() => nodes);
expect(q.queryByText('Hi')).toBeNull();
nodes.push({ text: 'Hi' });
// A copy of the list taken at creation time would still say null here.
expect(q.queryByText('Hi')).toBe(nodes[0]);`,
          },
        ],
      },
      {
        title: 'All variants and RegExp',
        brief: [
          'Add `getAllByText`, which returns every match in order as an array (even for one match) and throws "Unable to find" for none, and `queryAllByText`, which returns an empty array for none. A RegExp matcher matches anywhere in the text, for all four single and All queries.',
        ],
        tests: [
          {
            name: 'getAllByText returns every match in order',
            code: `const nodes = [{ text: 'Item' }, { text: 'Other' }, { text: 'Item' }];
const q = createQueries(() => nodes);
const found = q.getAllByText('Item');
expect(found).toHaveLength(2);
expect(found[0]).toBe(nodes[0]);
expect(found[1]).toBe(nodes[2]);`,
          },
          {
            name: 'getAllByText returns an array even for one match',
            code: `const nodes = [{ text: 'Item' }, { text: 'Other' }];
const q = createQueries(() => nodes);
const found = q.getAllByText('Other');
expect(Array.isArray(found)).toBe(true);
expect(found).toHaveLength(1);`,
          },
          {
            name: 'getAllByText throws "Unable to find" when nothing matches',
            code: `const q = createQueries(() => [{ text: 'Item' }]);
expect(() => q.getAllByText('Nope')).toThrow(/^Unable to find/);`,
          },
          {
            name: 'queryAllByText returns an empty array when nothing matches',
            code: `const q = createQueries(() => [{ text: 'Item' }]);
expect(q.queryAllByText('Nope')).toEqual([]);`,
          },
          {
            name: 'queryAllByText returns all the matches',
            code: `const nodes = [{ text: 'A' }, { text: 'B' }, { text: 'A' }];
const q = createQueries(() => nodes);
expect(q.queryAllByText('A')).toEqual([nodes[0], nodes[2]]);`,
          },
          {
            name: 'a string matches the whole text, not a part of it',
            code: `const q = createQueries(() => [{ text: 'Item' }, { text: 'Item 2' }]);
expect(q.getAllByText('Item')).toHaveLength(1);`,
          },
          {
            name: 'a RegExp matches anywhere in the text',
            code: `const nodes = [{ text: 'Item 1' }, { text: 'Item 2' }, { text: 'Other' }];
const q = createQueries(() => nodes);
expect(q.getAllByText(/Item/)).toHaveLength(2);
expect(q.getByText(/Other/)).toBe(nodes[2]);
expect(() => q.queryByText(/Item/)).toThrow(/^Found multiple/);`,
          },
        ],
      },
      {
        title: 'waitFor and findByText',
        brief: [
          'Add `waitFor(callback, { timeout = 1000, interval = 50 })`. Call the callback at once, then every `interval` ms until it stops throwing and resolve with its return value. When `timeout` ms have passed, reject with the last error it threw. Make `findByText(matcher, options)` run `getByText` inside `waitFor`.',
        ],
        tests: [
          {
            name: 'waitFor resolves with the value once the callback stops throwing',
            code: `let ready = false;
setTimeout(() => { ready = true; }, 200);
const done = spy();
waitFor(() => {
  if (!ready) throw new Error('not yet');
  return 'ready';
}).then(done);
await clock.tick(150);
expect(done.callCount).toBe(0);
await clock.tick(50);
expect(done.calls[0][0]).toBe('ready');`,
          },
          {
            name: 'waitFor checks again every 50 ms by default',
            code: `let calls = 0;
waitFor(() => { calls += 1; throw new Error('no'); }).catch(() => {});
await clock.tick(200);
// Attempts at 0, 50, 100, 150 and 200.
expect(calls).toBe(5);`,
          },
          {
            name: 'waitFor rejects with the last error, and not before 1000 ms',
            code: `let state = 'first';
setTimeout(() => { state = 'second'; }, 500);
const failed = spy();
waitFor(() => { throw new Error(state); }).catch(failed);
await clock.tick(999);
expect(failed.callCount).toBe(0);
await clock.tick(1);
expect(failed.callCount).toBe(1);
expect(failed.calls[0][0].message).toBe('second');`,
          },
          {
            name: 'waitFor honours a custom timeout',
            code: `const failed = spy();
waitFor(() => { throw new Error('no'); }, { timeout: 300 }).catch(failed);
await clock.tick(299);
expect(failed.callCount).toBe(0);
await clock.tick(1);
expect(failed.callCount).toBe(1);`,
          },
          {
            name: 'waitFor honours a custom interval',
            code: `let ready = false;
setTimeout(() => { ready = true; }, 120);
const done = spy();
waitFor(() => {
  if (!ready) throw new Error('not yet');
  return 'ok';
}, { interval: 100 }).then(done);
// Attempts run at 0, 100 and 200, so the pass is seen at 200.
await clock.tick(199);
expect(done.callCount).toBe(0);
await clock.tick(1);
expect(done.callCount).toBe(1);`,
          },
          {
            name: 'findByText resolves when the node appears',
            code: `const nodes = [];
const q = createQueries(() => nodes);
setTimeout(() => nodes.push({ text: 'Saved' }), 300);
const done = spy();
q.findByText('Saved').then(done);
await clock.tick(250);
expect(done.callCount).toBe(0);
await clock.tick(50);
expect(done.callCount).toBe(1);
expect(done.calls[0][0]).toBe(nodes[0]);`,
          },
          {
            name: 'findByText gives up with "Unable to find" after 1000 ms',
            code: `const q = createQueries(() => [{ text: 'Other' }]);
const failed = spy();
q.findByText('Saved').catch(failed);
await clock.tick(999);
expect(failed.callCount).toBe(0);
await clock.tick(1);
expect(failed.callCount).toBe(1);
expect(/^Unable to find/.test(failed.calls[0][0].message)).toBe(true);`,
          },
          {
            name: 'findByText keeps failing with "Found multiple" for several matches',
            code: `const q = createQueries(() => [{ text: 'Row' }, { text: 'Row' }]);
const failed = spy();
q.findByText('Row').catch(failed);
await clock.tick(1000);
expect(failed.callCount).toBe(1);
expect(/^Found multiple/.test(failed.calls[0][0].message)).toBe(true);`,
          },
        ],
      },
    ],
    hints: [
      'Build everything on `queryAllByText`: filter `getNodes()` with a matcher that compares strings exactly and calls `.test` on a RegExp. The other queries only differ in how they treat 0 and many results.',
      'Write `queryByText` from the All version (null for none, throw for many), then `getByText` on top of it by throwing when it gets null. `findByText` is just `waitFor(() => getByText(...))`.',
      'For `waitFor`, try the callback inside try and catch. On an error, stop if the timeout has been used up, otherwise `setTimeout` the next attempt. Wait `Math.min(interval, timeout - elapsed)` so the last try lands on the timeout.',
    ],
  },

  selfCheck: {
    points: [
      'I can say what getBy, queryBy and findBy do with 0, 1 and several matches.',
      'I know queryBy is the one to use when asserting something is absent.',
      'I know findBy retries every 50 ms and gives up after 1000 ms by default.',
      'I can list the query priority and say why a test id comes last.',
      'I can explain why userEvent v14 needs await and how it differs from fireEvent.',
      'I know userEvent needs advanceTimers when Jest fake timers are on.',
      'I can say when act is needed and when the helpers already do it.',
      'I can name what not to test: state, hooks, class names and blanket snapshots.',
    ],
    followUps: [
      'The test passes alone but fails when the whole file runs. What do you check first?',
      'How would you test a component that fetches data on mount?',
      'When is a snapshot test a good idea, and when is it noise?',
      'How do you test a debounced search box without waiting for real time?',
      'Why does getByRole("button", { name: "Save" }) give better coverage than getByTestId?',
    ],
  },
};

export default lesson;
