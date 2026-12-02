// Interview lesson, design workspace (SPEC 10). Teaches a method for speeding up a slow React app.
// Copy rules: our own words and scenarios, no real companies, no em or en dashes anywhere in the file.
// Scenes: a component tree with wasted re-renders lit, bars for render time, an array for a long list
// with a visible window, and a graph for the bundle. Tones: bad is a wasted render, active is a
// render that is needed, idle is a component that did not re-render.
import type { ArrayStructure, GraphStructure, TreeStructure, Tone } from '../../schema';
import type { InterviewLesson } from '../../interview-schema';

type Node = 'app' | 'find' | 'page' | 'chart' | 'table' | 'r1' | 'r2';

/** The dashboard's component tree. Tones show which components rendered. */
const tree = (tones: Partial<Record<Node, Tone>> = {}): TreeStructure => ({
  kind: 'tree',
  id: 'tree',
  root: 'app',
  nodes: [
    { id: 'app', value: 'App', left: 'find', right: 'page', tone: tones.app },
    { id: 'find', value: 'Find', tone: tones.find },
    { id: 'page', value: 'Page', left: 'chart', right: 'table', tone: tones.page },
    { id: 'chart', value: 'Plot', tone: tones.chart },
    { id: 'table', value: 'Grid', left: 'r1', right: 'r2', tone: tones.table },
    { id: 'r1', value: 'Row', tone: tones.r1 },
    { id: 'r2', value: 'Row', tone: tones.r2 },
  ],
});

const ALL_BAD: Partial<Record<Node, Tone>> = { app: 'bad', page: 'bad', chart: 'bad', table: 'bad', r1: 'bad', r2: 'bad' };

/** Milliseconds each component spent rendering in one keystroke, slowest first like a ranked profile. */
const profile = (tones: Partial<Record<Node, Tone>> = {}): ArrayStructure => {
  const rows: { id: Node; name: string; ms: number }[] = [
    { id: 'table', name: 'Grid', ms: 58 },
    { id: 'chart', name: 'Plot', ms: 41 },
    { id: 'r1', name: 'Row', ms: 6 },
    { id: 'app', name: 'App', ms: 2 },
    { id: 'page', name: 'Page', ms: 2 },
    { id: 'find', name: 'Find', ms: 1 },
  ];
  return {
    kind: 'array',
    id: 'ms',
    label: 'render ms',
    variant: 'bars',
    indices: false,
    cells: rows.map((r) => ({ id: r.id, value: r.ms, sub: r.name.toLowerCase(), tone: tones[r.id] })),
  };
};

/** A long list: only the cells in the window are mounted. */
const list = (windowed: boolean): ArrayStructure => ({
  kind: 'array',
  id: 'rows',
  label: 'rows',
  indices: false,
  cells: ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8'].map((value, i) => ({
    id: value,
    value,
    tone: windowed ? (i >= 2 && i <= 4 ? 'active' : 'muted') : 'bad',
  })),
  window: windowed ? [2, 4] : undefined,
});

/** What the first page load downloads. Lazy pieces wait for a click. */
const bundle = (split: boolean): GraphStructure => ({
  kind: 'graph',
  id: 'bundle',
  directed: true,
  nodes: [
    { id: 'app', value: 'APP', at: [0, 0], tone: 'good' },
    { id: 'chart', value: 'PLOT', at: [2, 0], tone: 'good' },
    { id: 'pdf', value: 'PDF', at: [2, 2], tone: split ? 'muted' : 'bad' },
    { id: 'set', value: 'SET', at: [0, 2], tone: split ? 'muted' : 'bad' },
  ],
  edges: [
    { from: 'app', to: 'chart' },
    { from: 'chart', to: 'pdf', tone: split ? 'muted' : 'bad', label: split ? 'lazy' : undefined },
    { from: 'app', to: 'set', tone: split ? 'muted' : 'bad', label: split ? 'lazy' : undefined },
  ],
});

const lesson: InterviewLesson = {
  kind: 'lesson',
  slug: 'react-performance',
  title: 'Speed up a large React app',
  module: 'design',
  topic: 'React performance',
  difficulty: 'medium',
  minutes: 15,
  youllLearn: [
    'Why measuring comes before changing anything',
    'The four usual causes: state too high, new props, huge lists, big bundles',
    'The matching fixes: colocate state, memo, virtualise, split code',
    'How to prove a fix worked and keep it that way',
  ],

  problem: {
    statement: [
      'You join a team whose analytics dashboard has become sluggish. Typing in the search box lags, scrolling the long table stutters, and the first load takes seconds on a laptop. The interviewer asks: "This dashboard is slow. How would you find out why, and what would you do?"',
      'Give a plan, not a list of tricks: how you reproduce and measure the problem, the likely causes in order, the fix for each, and how you would show the result and stop it coming back.',
    ],
    examples: [],
    constraints: ['A React app with a search box, a chart and a table of thousands of rows', 'You can use browser tools and the profiler', 'Do not rewrite the app'],
  },

  steps: [
    {
      kind: 'concept',
      title: 'A dashboard that lags',
      body: [
        'Picture the dashboard as a tree of components: an App at the top, a search box called Find, and a Page holding a chart called Plot and a table called Grid, full of rows.',
        'You type one letter in Find and the whole screen hitches. Nothing is broken, it is just slow, and the interviewer wants to hear how you would approach it.',
      ],
      leet: { pose: 'idle', says: 'Slow is a symptom. The fun part is finding which component is paying for it.' },
      scene: {
        structures: [tree({ find: 'active' })],
        vars: [{ name: 'key', value: 'a' }],
        caption: 'One keystroke in the search box',
        leet: { at: 'tree/find' },
      },
    },
    {
      kind: 'concept',
      title: 'Guessing, then memoising everything',
      body: [
        'The common reaction is to wrap components in `memo` and hope. Some of it may help, but it adds code to maintain and you may be speeding up parts that were never slow.',
        'Without numbers you cannot tell a real fix from a lucky one, and you cannot show the interviewer that you know the difference.',
      ],
      quiz: {
        question: 'Typing in search feels slow. What is the best first step?',
        options: [
          'Wrap every component in memo.',
          'Record the interaction in the profiler and see which components render and for how long.',
          'Move the whole app to a different state library.',
        ],
        answer: 1,
        explain: 'A recording shows what renders and what it costs. Memo everywhere and a new library are fixes for a cause you have not found yet.',
      },
      scene: {
        structures: [tree({ app: 'compare', page: 'compare', chart: 'compare', table: 'compare' })],
        caption: 'Guesses, not measurements',
        leet: { pose: 'oops', at: 'tree/chart' },
      },
    },
    {
      kind: 'concept',
      title: 'Measure before you change',
      body: [
        'Reproduce the slow action, record it in the browser profiler and read two things: which components rendered, and how long each took. A "why did this render" helper names the prop or state that triggered it.',
        'Here a single keystroke makes Plot and Grid the costly ones, though neither uses the search text.',
      ],
      leet: { pose: 'hint', says: 'Record the same action before and after a fix. That pair of numbers is your proof.' },
      scene: {
        structures: [profile({ chart: 'bad', table: 'bad' })],
        vars: [{ name: 'keystroke', value: '110ms' }],
        caption: 'Two components cost most of it',
        leet: { at: 'ms/table' },
      },
    },
    {
      kind: 'concept',
      title: 'Cause: state lives too high',
      body: [
        'The search text lives in App, so every keystroke re-renders App and everything below it. Plot and Grid redraw for a value they never read.',
        'The other usual cause is the same idea in disguise: a new object or function passed as a prop on every render, which makes children look changed when they are not.',
      ],
      scene: {
        structures: [tree({ ...ALL_BAD, find: 'active' })],
        vars: [{ name: 'renders', value: 7 }],
        caption: 'Six wasted renders per key',
        leet: { pose: 'oops', at: 'tree/table' },
      },
    },
    {
      kind: 'concept',
      title: 'Fix: colocate state, then memo',
      body: [
        'Move the search text into Find, so only Find renders when you type, and pass the result up only when needed. State should live as low as it can while still being shared.',
        'Then wrap Plot in `memo` and give it stable props, with `useMemo` for its options, so it skips renders it does not need.',
      ],
      quiz: {
        question: 'Plot is wrapped in memo but still re-renders on every parent render. Why?',
        code: 'const Plot = memo(PlotView);\n\n<Plot options={{ color: "blue" }} />',
        options: [
          'memo only works on class components.',
          'The options object is new on every render, so the props always differ.',
          'memo needs a key prop to work.',
        ],
        answer: 1,
        explain: 'memo compares props by reference. A fresh object literal each render never matches the last one, so memo always re-renders. Move it out or wrap it in useMemo.',
      },
      scene: {
        structures: [tree({ find: 'active' })],
        vars: [{ name: 'renders', value: 1 }],
        caption: 'Only Find renders now',
        leet: { at: 'tree/find' },
      },
    },
    {
      kind: 'concept',
      title: 'Long lists: render what shows',
      body: [
        'The Grid holds thousands of rows, and rendering all of them is slow at load and on every update. Only a handful fit on screen.',
        'Virtualise: mount just the visible rows plus a small buffer, and move that window as you scroll. Thousands of rows cost about as much as ten.',
      ],
      scene: {
        structures: [list(true)],
        vars: [{ name: 'mounted', value: 3 }, { name: 'total', value: 2000 }],
        caption: 'Only the window is mounted',
        leet: { at: 'rows/r3' },
      },
    },
    {
      kind: 'concept',
      title: 'Big bundles: split and defer',
      body: [
        'Load time is also download time. If the chart library, the PDF exporter and the settings page all ship in one bundle, every visit pays for features few people open.',
        'Split by route or on demand: load the PDF code only when someone clicks Export. Defer low priority work, like analytics, until after the first paint.',
      ],
      scene: {
        structures: [bundle(true)],
        vars: [{ name: 'firstLoad', value: '180kb' }],
        caption: 'Heavy pieces wait for a click',
        leet: { at: 'bundle/app' },
      },
    },
    {
      kind: 'challenge',
      title: 'Plan the dashboard fix',
      body: [
        'Your prompt: "This dashboard is slow, plan the fix." Fill in a note per stage, from reproducing it to preventing a repeat, then check yourself against the list.',
      ],
      leet: { pose: 'hint', says: 'Lead with how you would measure. Every fix after that is easier to defend.' },
    },
    {
      kind: 'recap',
      title: 'Recap',
      body: ['Slow apps have a handful of usual causes. A good answer measures first, then picks the smallest fix for the cause it found.'],
      takeaways: [
        'Reproduce and record before you change anything.',
        'Keep state low, and keep props stable so `memo` can work.',
        'Virtualise long lists: mount what is visible.',
        'Split and defer code that most visits never use.',
        'Re-measure to prove the fix, and add a budget so it stays fixed.',
      ],
      scene: {
        structures: [tree({ find: 'good', app: 'good', page: 'good', chart: 'good', table: 'good', r1: 'good', r2: 'good' })],
        caption: 'Measured, fixed, and proven',
        leet: { at: 'tree/find' },
      },
    },
  ],

  workspace: {
    kind: 'design',
    timeBox: 35,
    sections: [
      { title: 'Reproduce and measure', prompt: 'Which action is slow, how you record it, and the numbers you would capture before changing anything.' },
      { title: 'Find the cause', prompt: 'What the profiler would show, and the likely causes you would check in order.' },
      { title: 'Fix renders and state', prompt: 'Where state should live, how you keep props stable, and when you would use memo.' },
      { title: 'Long lists and data', prompt: 'How you handle the big table: virtualising, pagination, and how often data refreshes.' },
      { title: 'Bundle and loading', prompt: 'What you would split or defer, and how you would check what the first load costs.' },
      { title: 'Prove it and stay fast', prompt: 'How you show it is better, and what stops it getting slow again.' },
    ],
    rubric: [
      {
        title: 'Measure first',
        points: [
          'Reproduced the slow action and recorded it with the profiler before changing anything',
          'Chose numbers to track, such as render time, frame rate, and load time on a slower device',
        ],
      },
      {
        title: 'Causes and fixes',
        points: [
          'Looked for state held higher than it is needed, and moved it down',
          'Spotted new objects or functions as props defeating memo, and stabilised them',
          'Virtualised or paginated the long table, and kept row components cheap',
          'Split rarely used code and deferred non-essential work until after first paint',
        ],
      },
      {
        title: 'Judgement',
        points: [
          'Fixed the biggest cost first and did not add memo everywhere',
          'Considered the data side, such as fetching less or debouncing the search',
          'Said what each fix costs, for example complexity or scroll edge cases',
        ],
      },
      {
        title: 'Proof and prevention',
        points: [
          'Compared before and after recordings on the same action',
          'Added a guard such as a bundle size budget or a performance check in CI',
        ],
      },
    ],
    modelAnswer: [
      '**Reproduce and measure.** First I would pin down which actions feel slow: typing in search, scrolling the table, and first load. I would record each in the browser profiler on a throttled CPU, and note render time per interaction, long tasks, and load time. Those are my baseline numbers.',
      '**Find the cause.** In the recording I look for which components render and how long they take. For typing, I would expect the whole tree to render because the search text sits in a parent. I would also check for new object or function props on every render, which make children look changed.',
      '**Fix renders and state.** I would move the search state down into the search component, passing a debounced value up only when needed. Then I would wrap the chart and rows in `memo`, with stable props from `useMemo` and `useCallback`. I would only keep memo where the recording showed a saving.',
      '**Long lists and data.** Thousands of rows should be virtualised, so only the visible rows plus a buffer are mounted. If the data is also heavy, I would page it from the server and cancel stale search requests. I would keep row components cheap and give them stable keys.',
      '**Bundle and loading.** I would look at the bundle analyser, then split the PDF export and settings page behind lazy imports. Analytics and non-essential widgets load after first paint. I would also check images and fonts, since they often cost more than code.',
      '**Prove it and stay fast.** I would record the same actions again and show the before and after numbers. To keep it fast, I would add a bundle size budget in CI, and a simple performance test for the search interaction, so a regression fails a build instead of reaching users.',
      '**Trade-offs.** Virtualising complicates find in page and keyboard navigation, so I would test those. Memo adds code that can go stale, so I would apply it narrowly.',
    ],
    followUps: [
      'The profiler shows the slowness is in a third party chart library. What do you do?',
      'How do you decide between pagination and virtualising a long list?',
      'Search now sends a request per keystroke. How do you fix it without losing responsiveness?',
      'How would you catch a performance regression before users do?',
      'When is memo the wrong answer?',
    ],
  },
};

export default lesson;
