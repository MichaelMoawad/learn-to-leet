// Interview lesson, testing workspace (SPEC 10). The user writes tests for `paginate`; six buggy
// versions each break one promise. Scenes: an array of list lengths with the edge cells lit, and an
// array of the six bugs that turn `good` once a test catches them (`bad` while they survive).
// Copy rules: our own words and scenarios, no company names, no em or en dashes anywhere in the file.
import type { ArrayStructure, Tone } from '../../schema';
import type { InterviewLesson } from '../../interview-schema';

const correct = `// Splits a list into pages. Pages count from 1.
function paginate<T>(items: T[], page: number, size: number): { items: T[]; totalPages: number; hasNext: boolean } {
  if (!Number.isInteger(page) || page < 1) throw new Error('page must be a whole number, 1 or more');
  if (!Number.isInteger(size) || size < 1) throw new Error('size must be a whole number, 1 or more');
  const totalPages = Math.ceil(items.length / size);
  const start = (page - 1) * size;
  return { items: items.slice(start, start + size), totalPages, hasNext: page < totalPages };
}
`;

/** Swap one exact snippet of `correct`, failing loudly if the snippet ever drifts. */
function mutate(find: string, replace: string): string {
  if (!correct.includes(find)) throw new Error(`writing-tests: mutant snippet not found: ${find}`);
  return correct.replace(find, replace);
}

/** List lengths 0 to 5, the input range of `paginate` at a page size of 2. */
const counts = (tones: Partial<Record<number, Tone>> = {}): ArrayStructure => ({
  kind: 'array',
  id: 'counts',
  label: 'items in the list',
  indices: false,
  cells: [0, 1, 2, 3, 4, 5].map((n) => ({ id: `n${n}`, value: n, tone: tones[n] })),
});

const BUG_SUBS = ['off1', 'tail', 'more', 'none', 'zero', 'past'];

/** The six buggy versions. A bug is `good` once a test catches it, `bad` while it survives. */
const bugs = (tones: Partial<Record<number, Tone>> = {}, fallback: Tone = 'idle'): ArrayStructure => ({
  kind: 'array',
  id: 'bugs',
  label: 'buggy versions',
  indices: false,
  cells: BUG_SUBS.map((sub, i) => ({ id: `m${i + 1}`, value: `M${i + 1}`, sub, tone: tones[i + 1] ?? fallback })),
});

/** One small test per rule, each named after the rule it checks (the name sits under the cell). */
const tests: ArrayStructure = {
  kind: 'array',
  id: 'tests',
  label: 'one test per rule',
  indices: false,
  cells: ['first', 'tail', 'last', 'empty', 'zero', 'past'].map((sub, i) => ({ id: `t${i + 1}`, value: `T${i + 1}`, sub, tone: 'good' as Tone })),
};

const lesson: InterviewLesson = {
  kind: 'lesson',
  slug: 'writing-tests',
  title: 'Tests that catch bugs',
  module: 'practical-coding',
  topic: 'Choosing test cases',
  difficulty: 'medium',
  minutes: 15,
  youllLearn: [
    'Why a single happy path test proves very little',
    'Which edges to try: boundaries, empty, single and invalid input',
    'How to name one test per requirement',
    'How to check a test by asking which bug it would catch',
  ],

  problem: {
    statement: [
      'A teammate wrote `paginate(items, page, size)`. Pages count from 1. It returns `{ items, totalPages, hasNext }`: the items on that page, how many pages the list needs, and whether a later page exists.',
      'A page past the end returns an empty `items` list. An empty list has zero pages. A `page` or `size` that is not a whole number of 1 or more must throw.',
      'Write the tests, not the function. Six buggy versions exist, each with one realistic mistake. Your tests must pass on the correct version and fail on every buggy one.',
    ],
    examples: [
      {
        input: "paginate(['a', 'b', 'c', 'd', 'e'], 3, 2)",
        output: "{ items: ['e'], totalPages: 3, hasNext: false }",
        note: 'Five items at two per page need three pages, and the last page holds one item.',
      },
    ],
    constraints: ['Each test calls test(name, async () => { ... }).', 'Use expect for every check. A test passes when it finishes without throwing.'],
  },

  steps: [
    {
      kind: 'concept',
      title: 'Tests are the question',
      body: [
        'Some interviewers hand you working code and ask for the tests. They are watching how you choose cases.',
        'You cannot try every input, so you pick the few that would expose a bug. Here `paginate` splits a list into pages of 2. Each cell is a list length you could test.',
      ],
      leet: { pose: 'idle', says: "Hi, I'm Leet. A good test is one that fails for a reason." },
      scene: {
        structures: [counts()],
        vars: [{ name: 'size', value: 2 }],
        caption: 'Which lengths would you try?',
      },
    },
    {
      kind: 'concept',
      title: 'One happy test is not enough',
      body: [
        'The first test most people write is one normal call that checks a rough property, such as how many items came back.',
        'It passes, and it feels finished. But all six buggy versions pass it too, because each still returns the right number of items.',
      ],
      quiz: {
        question: 'This test passes on the correct code. Which bug could also pass it?',
        code: "expect(paginate(['a', 'b', 'c', 'd', 'e'], 1, 2).items).toHaveLength(2);",
        options: [
          'None, a length check is enough',
          'One that returns the wrong two items',
          'Only one that crashes',
        ],
        answer: 1,
        explain: 'A length check cannot see which items came back, so a version that starts the page in the wrong place still returns two items.',
      },
      leet: { pose: 'oops', says: 'A green test only counts if a broken version would turn it red.' },
      scene: {
        structures: [counts({ 5: 'active' }), bugs({}, 'bad')],
        vars: [{ name: 'caught', value: '0 of 6', tone: 'bad' }],
        caption: 'Every bug survives a weak test',
      },
    },
    {
      kind: 'concept',
      title: 'Bugs live at the edges',
      body: [
        'Behaviour changes at edges, and code is easiest to get wrong there. Try an empty list, a single item, an exact fit and one item over.',
        'Add what the function should refuse, and a normal case. A handful of chosen cases beats dozens of random ones.',
      ],
      scene: {
        structures: [counts({ 0: 'compare', 1: 'compare', 4: 'compare', 5: 'compare' }), bugs()],
        vars: [{ name: 'size', value: 2 }],
        caption: 'Empty, single, exact fit, one over',
      },
    },
    {
      kind: 'concept',
      title: 'Happy path, checked properly',
      body: [
        'Start with a normal call and check the real answer. Five letters at size 2: page 1 must be exactly `a` and `b`.',
        'Naming the exact items catches the version that forgets pages start at 1 and skips straight to `c` and `d`.',
      ],
      scene: {
        structures: [counts({ 5: 'active' }), bugs({ 1: 'good' })],
        vars: [{ name: 'caught', value: '1 of 6' }],
        caption: 'Exact items catch the start bug',
      },
    },
    {
      kind: 'concept',
      title: 'Boundaries: where pages end',
      body: [
        'Five items at size 2 make three pages, and the last holds one. Check `totalPages` is 3, not 2.',
        'Four items fit exactly two pages, so page 2 must say there is no next page. Partial and exact fits break different arithmetic.',
      ],
      quiz: {
        question: 'The page size is 3. Which list length is the sharpest check for `hasNext` on the last page?',
        options: ['100 items', '9 items, exactly three full pages', 'A different length every run'],
        answer: 1,
        explain: 'An exact fit sits right on the boundary, where an off by one comparison flips the answer. A large or random list rarely lands there.',
      },
      scene: {
        structures: [counts({ 4: 'compare', 5: 'compare' }), bugs({ 1: 'good', 2: 'good', 3: 'good' })],
        vars: [{ name: 'caught', value: '3 of 6' }],
        caption: 'Exact fit and partial page',
      },
    },
    {
      kind: 'concept',
      title: 'Empty, single, past the end',
      body: [
        'An empty list has zero pages and no next page. One item makes one page, a cheap check that the loop starts and stops.',
        'A page past the end returns no items. It must not quietly repeat the last page.',
      ],
      scene: {
        structures: [counts({ 0: 'active', 1: 'active' }), bugs({ 1: 'good', 2: 'good', 3: 'good', 4: 'good', 6: 'good' })],
        vars: [{ name: 'caught', value: '5 of 6' }],
        caption: 'Zero, one, and beyond the end',
      },
    },
    {
      kind: 'concept',
      title: 'Invalid input must throw',
      body: [
        'Ask what the function should refuse: page 0, a negative page, a fractional size, a size of 0. The brief says these throw, so test it.',
        'A version that accepts a size of 0 does not fail loudly. It quietly reports infinite pages.',
      ],
      scene: {
        structures: [bugs({ 1: 'good', 2: 'good', 3: 'good', 4: 'good', 5: 'good', 6: 'good' })],
        vars: [
          { name: 'size', value: 0, tone: 'bad' },
          { name: 'caught', value: '6 of 6' },
        ],
        caption: 'A size of 0 has to throw',
      },
    },
    {
      kind: 'concept',
      title: 'One test per requirement',
      body: [
        'Give each rule its own small test, named after the rule: *last page has no next*. When a bug appears, the failing name points straight at it.',
        'One long test with ten checks stops at the first failure and hides the others.',
      ],
      leet: { pose: 'hint', says: 'Read the failing test name aloud. It should tell you which promise broke.' },
      scene: {
        structures: [tests, bugs({ 1: 'good', 2: 'good', 3: 'good', 4: 'good', 5: 'good', 6: 'good' })],
        vars: [{ name: 'tests', value: 6 }],
        caption: 'Each rule gets its own test',
        flows: [{ from: 'tests/t1', to: 'bugs/m1', tone: 'good' }],
      },
    },
    {
      kind: 'challenge',
      title: 'Catch all six bugs',
      body: [
        'Write tests that pass on the correct `paginate` and fail on every buggy version. Check the rows: each one turns green when some test catches that bug.',
      ],
    },
    {
      kind: 'recap',
      title: 'Recap',
      body: ['Pick tests by asking which bug each one would catch. Cover the edges, name one rule per test, and a short file does the work of a long one.'],
      takeaways: [
        'A happy path test with exact answers comes first, and is never enough alone.',
        'Try the **edges**: empty, single, exact fit, one over, and past the end.',
        'Test what the function must **refuse**, with `toThrow`.',
        'One small test per requirement, named after the rule.',
      ],
      complexity: { time: 'O(1) per test, about 8 tests', space: 'O(1), inputs built per test' },
      scene: {
        structures: [bugs({ 1: 'good', 2: 'good', 3: 'good', 4: 'good', 5: 'good', 6: 'good' })],
        vars: [{ name: 'caught', value: '6 of 6', tone: 'good' }],
        caption: 'Edges and rules catch every bug',
      },
    },
  ],

  workspace: {
    kind: 'testing',
    subject: 'paginate',
    correct,
    mutants: [
      {
        name: 'forgets that pages start at 1',
        code: mutate('const start = (page - 1) * size;', 'const start = page * size;'),
      },
      {
        name: 'drops the partial last page',
        code: mutate('Math.ceil(items.length / size)', 'Math.floor(items.length / size)'),
      },
      {
        name: 'says there is a next page after the last',
        code: mutate('hasNext: page < totalPages', 'hasNext: page <= totalPages'),
      },
      {
        name: 'reports one page for an empty list',
        code: mutate('const totalPages = Math.ceil(items.length / size);', 'const totalPages = Math.max(1, Math.ceil(items.length / size));'),
      },
      {
        name: 'accepts a page size of zero',
        code: mutate('size < 1', 'size < 0'),
      },
      {
        name: 'repeats the last page past the end',
        code: mutate(
          'const start = (page - 1) * size;',
          'const start = (Math.min(page, Math.max(totalPages, 1)) - 1) * size;',
        ),
      },
    ],
    starter: `// One example test. It passes on the correct version but catches none of the bugs yet.
test('an empty list has no items', async () => {
  expect(paginate([], 1, 5).items).toEqual([]);
});

// Add more tests below. Each bug breaks a different promise paginate makes.
`,
    solution: `test('an empty list has no items', async () => {
  expect(paginate([], 1, 5).items).toEqual([]);
});

test('page 1 holds the first items', async () => {
  const result = paginate(['a', 'b', 'c', 'd', 'e'], 1, 2);
  expect(result.items).toEqual(['a', 'b']);
});

test('a later page holds the next items', async () => {
  expect(paginate(['a', 'b', 'c', 'd', 'e'], 2, 2).items).toEqual(['c', 'd']);
});

test('the partial last page counts as a page', async () => {
  const result = paginate(['a', 'b', 'c', 'd', 'e'], 3, 2);
  expect(result.items).toEqual(['e']);
  expect(result.totalPages).toBe(3);
});

test('an exact fit has no next page after the last', async () => {
  expect(paginate(['a', 'b', 'c', 'd'], 2, 2).hasNext).toBe(false);
  expect(paginate(['a', 'b', 'c', 'd'], 1, 2).hasNext).toBe(true);
});

test('an empty list has zero pages', async () => {
  const result = paginate([], 1, 5);
  expect(result.totalPages).toBe(0);
  expect(result.hasNext).toBe(false);
});

test('a single item is one page', async () => {
  const result = paginate(['a'], 1, 5);
  expect(result.items).toEqual(['a']);
  expect(result.totalPages).toBe(1);
});

test('a page past the end is empty', async () => {
  expect(paginate(['a', 'b', 'c', 'd', 'e'], 9, 2).items).toEqual([]);
});

test('a bad page or size throws', async () => {
  expect(() => paginate(['a'], 0, 2)).toThrow();
  expect(() => paginate(['a'], 1, 0)).toThrow();
  expect(() => paginate(['a'], 1.5, 2)).toThrow();
});
`,
    hints: [
      'List the promises `paginate` makes: where each page starts, how many pages exist, when `hasNext` is true, what an empty list and a page past the end return, and what it refuses. Each bug breaks one of them.',
      'Use five items at a size of 2. It gives a full first page, a full middle page and a partial last page. Then try four items, an exact fit, and check `hasNext` on the last page.',
      'Check the exact items and counts, not just that something came back. Then try an empty list, a page far past the end, and a size of 0 with `toThrow`.',
    ],
  },
};

export default lesson;
