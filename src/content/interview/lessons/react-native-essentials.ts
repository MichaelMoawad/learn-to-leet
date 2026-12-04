// Interview lesson with a CODE workspace: the maths behind FlatList virtualisation.
// Part 1 visibleRange for equal rows, part 2 createLayout with prefix sums, part 3 indexAt and
// visibleRange for variable heights. The concept steps cover the bridge versus JSI, flexbox
// defaults, StyleSheet, Platform and the JS thread. No em or en dashes.
import type { InterviewLesson } from '../../interview-schema';
import type { ArrayStructure, CellInput, Pointer, Tone } from '../../schema';

// Rows r0 to r7 of a list. `tones` colours rows by index; a `window` brackets the visible rows.
const rows = (tones: Partial<Record<number, Tone>> = {}, window?: [number, number], pointers?: Pointer[]): ArrayStructure => ({
  kind: 'array',
  id: 'rows',
  label: 'list rows',
  cells: Array.from({ length: 8 }, (_, i): CellInput => ({ id: 'r' + i, value: 'r' + i, tone: tones[i] })),
  window,
  pointers,
});

// Row heights as bars, in units of 10 px, with the offset of each row under it.
const heights = (tones: Partial<Record<number, Tone>> = {}, pointers?: Pointer[]): ArrayStructure => {
  const units = [4, 3, 5, 2, 4];
  const offsets = ['0', '40', '70', '120', '140'];
  return {
    kind: 'array',
    id: 'heights',
    label: 'row heights (x10 px)',
    variant: 'bars',
    indices: false,
    cells: units.map((value, i): CellInput => ({ id: 'h' + i, value, sub: offsets[i], tone: tones[i] })),
    pointers,
  };
};

const lesson: InterviewLesson = {
  kind: 'lesson',
  slug: 'react-native-essentials',
  title: 'React Native essentials',
  module: 'react-js-fundamentals',
  topic: 'React Native basics',
  difficulty: 'medium',
  minutes: 25,
  youllLearn: [
    'How JavaScript reaches native code, in the old bridge and the new architecture',
    'Why FlatList beats ScrollView and what its main props do',
    'The flexbox defaults that differ from the web',
    'How to keep the JS thread free',
  ],

  problem: {
    statement: [
      'A feed with ten thousand rows cannot mount every row. `FlatList` works out which rows are on screen and renders only those, plus a few extra either side so a fast scroll does not show blanks.',
      'Write that maths yourself. `visibleRange` takes the scroll offset, the viewport height, a fixed row height, the row count and an overscan, and returns the first and last row to render. Later the interviewer makes row heights vary, so you will build the layout `FlatList` asks for in `getItemLayout`.',
    ],
    examples: [
      {
        input: 'visibleRange({ offset: 150, viewportHeight: 100, itemHeight: 50, count: 8, overscan: 1 })',
        output: '{ first: 2, last: 5 }',
        note: 'Rows 3 and 4 are on screen. Overscan adds rows 2 and 5.',
      },
      {
        input: 'createLayout([40, 30, 50, 20, 40]).getItemLayout(3)',
        output: '{ length: 20, offset: 120, index: 3 }',
        note: 'The offset is the sum of the heights before row 3.',
      },
    ],
    constraints: [
      'Heights and offsets are in pixels and are never negative, except a scroll offset that bounces past the top.',
      'first and last are inclusive row indexes.',
      'Part 3 lists have up to 100000 rows.',
    ],
  },

  steps: [
    {
      kind: 'concept',
      title: 'The old bridge',
      body: [
        'Your JS runs on its own thread, and the screen is drawn by native views. In the legacy model the two talked over an asynchronous **bridge**.',
        'Every call was serialised to JSON, queued in a batch and sent across. JS could not call native code synchronously, and native modules were all loaded at startup.',
      ],
      scene: {
        structures: [
          {
            kind: 'graph',
            id: 'bridge',
            label: 'legacy model',
            directed: true,
            nodes: [
              { id: 'js', value: 'JS', at: [0, 0] },
              { id: 'brg', value: 'BRG', at: [2, 0], tone: 'compare' },
              { id: 'nat', value: 'NAT', at: [2, 2] },
            ],
            edges: [
              { from: 'js', to: 'brg', label: 'JSON', tone: 'compare' },
              { from: 'brg', to: 'nat', label: 'batch', tone: 'compare' },
            ],
          },
        ],
        caption: 'Async, serialised, one lane.',
      },
    },
    {
      kind: 'concept',
      title: 'JSI, TurboModules, Fabric',
      body: [
        'The new architecture is the default in current React Native. **JSI** lets JS hold references to native objects and call them directly, even synchronously, with no JSON.',
        '**TurboModules** are native modules built on JSI and loaded lazily on first use. **Fabric** is the renderer. Bridgeless mode removes the old bridge entirely.',
      ],
      leet: { pose: 'hint', says: 'JSI is the layer. TurboModules and Fabric are built on top of it.' },
      quiz: {
        question: 'Which statement about TurboModules is true?',
        options: [
          'They load lazily, the first time JS needs them',
          'They all load at app startup',
          'They talk to JS through serialised JSON batches',
        ],
        answer: 0,
        explain: 'Legacy native modules were all initialised at startup and used the async bridge. TurboModules sit on JSI and load on first use.',
      },
      scene: {
        structures: [
          {
            kind: 'graph',
            id: 'jsi',
            label: 'new architecture',
            directed: true,
            nodes: [
              { id: 'js', value: 'JS', at: [0, 1] },
              { id: 'jsi', value: 'JSI', at: [2, 1], tone: 'active' },
              { id: 'tm', value: 'TM', at: [3, 0], tone: 'active' },
              { id: 'fab', value: 'FAB', at: [3, 2], tone: 'active' },
            ],
            edges: [
              { from: 'js', to: 'jsi', label: 'direct', tone: 'active' },
              { from: 'jsi', to: 'tm', tone: 'active' },
              { from: 'jsi', to: 'fab', tone: 'active' },
            ],
          },
        ],
        caption: 'TM is TurboModules, FAB is Fabric.',
      },
    },
    {
      kind: 'concept',
      title: 'ScrollView mounts everything',
      body: [
        '`ScrollView` renders all its children at once, which is fine for a short settings page and wasteful for ten thousand rows: memory climbs and the first screen is slow.',
        '`FlatList` virtualises instead. Give it `data`, `renderItem` and a `keyExtractor` that returns a stable string per row, so reordering keeps each row\'s state. The default tries `item.key`, then `item.id`, then the index.',
      ],
      scene: {
        structures: [rows({ 0: 'active', 1: 'active', 2: 'active', 3: 'active', 4: 'active', 5: 'active', 6: 'active', 7: 'active' })],
        vars: [{ name: 'mounted', value: 8 }],
        caption: 'ScrollView mounts every row.',
      },
    },
    {
      kind: 'concept',
      title: 'Render only a window',
      body: [
        'Rows are 50 tall, the screen is 100 and the list is scrolled 150. The first visible row is `floor(150 / 50)` = 3 and the last is `ceil(250 / 50) - 1` = 4.',
        '`windowSize` is measured in viewport heights, default 21: the screen plus ten above and ten below. `initialNumToRender` (default 10) is the first batch. Rows outside the window unmount.',
      ],
      scene: {
        structures: [
          rows({ 0: 'muted', 1: 'muted', 2: 'compare', 3: 'active', 4: 'active', 5: 'compare', 6: 'muted', 7: 'muted' }, [3, 4]),
        ],
        vars: [
          { name: 'offset', value: 150 },
          { name: 'viewportHeight', value: 100 },
          { name: 'itemHeight', value: 50 },
          { name: 'overscan', value: 1 },
        ],
        caption: 'Visible rows lit, overscan beside them.',
      },
    },
    {
      kind: 'concept',
      title: 'getItemLayout: offsets by sum',
      body: [
        'With fixed or known heights, `getItemLayout(data, index)` returns `{ length, offset, index }` so the list skips measuring. Jumps such as `scrollToIndex` then work for rows that were never rendered.',
        'The offset is the sum of the heights before the row: a prefix sum built once, so each call is O(1).',
      ],
      leet: { pose: 'hint', says: 'Without getItemLayout, scrolling far can fail and call onScrollToIndexFailed.' },
      scene: {
        structures: [
          heights({ 0: 'visited', 1: 'visited', 2: 'visited', 3: 'active' }, [{ id: 'index', at: 3, tone: 'active' }]),
        ],
        vars: [
          { name: 'index', value: 3 },
          { name: 'offset', value: 120, tone: 'active' },
          { name: 'length', value: 20 },
        ],
        caption: '40 + 30 + 50 = 120 pixels above row 3.',
      },
    },
    {
      kind: 'concept',
      title: 'Flexbox is not the web',
      body: [
        'Every View is already a flex container. Defaults differ from the web: `flexDirection` is `column`, `alignContent` is `flex-start` and `flexShrink` is 0, while `alignItems` stays `stretch`.',
        'Styles do not cascade from parent to child the way CSS does on the web, with one narrow exception for text.',
      ],
      quiz: {
        question: 'A View has `fontSize: 20` in its style and contains a Text with no style. What size is the text?',
        options: ['The default size, not 20', '20', '20 on Android only'],
        answer: 0,
        explain: 'React Native has no style inheritance between Views and Text. Set the font on the Text, or nest Text inside a styled Text.',
      },
      scene: {
        structures: [
          {
            kind: 'tree',
            id: 'views',
            label: 'component tree',
            root: 'view',
            nodes: [
              { id: 'view', value: 'View', left: 'text', right: 'img', tone: 'active' },
              { id: 'text', value: 'Text' },
              { id: 'img', value: 'Img' },
            ],
          },
        ],
        vars: [
          { name: 'flexDirection', value: 'column' },
          { name: 'alignItems', value: 'stretch' },
          { name: 'flexShrink', value: 0 },
          { name: 'alignContent', value: 'flex-start' },
        ],
        caption: 'Children stack top to bottom by default.',
      },
    },
    {
      kind: 'concept',
      title: 'StyleSheet and Platform',
      body: [
        '`StyleSheet.create` keeps named styles in one object outside render. In current React Native it mostly returns your object, so its value is organisation and typo checks, not speed.',
        '`Platform.OS` is `ios` or `android`, and `Platform.select` picks a value. Metro also resolves `Button.ios.js` or `Button.android.js` automatically when you import `Button`.',
      ],
      scene: {
        structures: [
          {
            kind: 'graph',
            id: 'files',
            label: 'import Button',
            directed: true,
            nodes: [
              { id: 'imp', value: 'BTN', at: [0, 1], tone: 'active' },
              { id: 'ios', value: 'iOS', at: [3, 0], tone: 'good' },
              { id: 'and', value: 'AND', at: [3, 2], tone: 'muted' },
            ],
            edges: [
              { from: 'imp', to: 'ios', label: 'Button.ios.js', tone: 'good' },
              { from: 'imp', to: 'and', label: 'Button.android.js', tone: 'muted' },
            ],
          },
        ],
        vars: [{ name: 'Platform.OS', value: 'ios' }],
        caption: 'Metro picks the file for the platform.',
      },
    },
    {
      kind: 'concept',
      title: 'Keep the JS thread free',
      body: [
        'One JS thread runs your components, handlers and timers. A 200 ms loop there drops about 12 frames at 60 fps and taps wait behind it.',
        'Memoise rows with `React.memo`. An inline `renderItem` arrow only matters when it makes a row prop change every render. `Animated` with `useNativeDriver: true` runs on the UI thread, but only for non-layout props such as `transform` and `opacity`.',
      ],
      scene: {
        structures: [
          {
            kind: 'queue',
            id: 'js',
            label: 'JS thread',
            items: [
              { id: 'sort', value: 'sort', tone: 'bad' },
              { id: 'tap', value: 'tap', tone: 'muted' },
              { id: 'anim', value: 'anim', tone: 'muted' },
            ],
          },
        ],
        vars: [{ name: 'blocked', value: '200ms', tone: 'bad' }],
        caption: 'One long task holds up everything behind it.',
      },
    },
    {
      kind: 'challenge',
      title: 'Your turn',
      body: [
        'Build the list maths in three rounds: `visibleRange` for equal rows, `createLayout` with prefix sums for `getItemLayout`, then `indexAt` by binary search and a variable height `visibleRange`.',
        'Stuck? Ask Leet for a hint.',
      ],
    },
    {
      kind: 'recap',
      title: 'Recap',
      body: ['You built the maths FlatList runs on every scroll event. Here is what a theory round asks.'],
      takeaways: [
        '**Bridge versus JSI.** The legacy bridge was asynchronous, JSON serialised and batched. JSI gives direct calls, TurboModules load lazily and Fabric renders, all without the bridge in bridgeless mode.',
        '**FlatList props.** `keyExtractor` needs stable keys. `getItemLayout` skips measuring, `initialNumToRender` sets the first batch and `windowSize` (default 21) the render window. `removeClippedSubviews` detaches off-screen views and defaults on for Android.',
        '**Flexbox defaults.** `flexDirection: column`, `alignContent: flex-start`, `flexShrink: 0`, and no style inheritance except Text inside Text.',
        '**The JS thread.** Keep it free, memoise rows and use the native driver for non-layout animations.',
      ],
      complexity: { time: 'O(1) per row, O(log n) for indexAt', space: 'O(n) for the offsets' },
      scene: {
        structures: [
          rows({ 0: 'muted', 1: 'muted', 2: 'compare', 3: 'active', 4: 'active', 5: 'compare', 6: 'muted', 7: 'muted' }, [3, 4]),
        ],
        vars: [{ name: 'range', value: '2..5', tone: 'good' }],
        caption: 'Two rows on screen, one overscan each side.',
      },
    },
  ],

  workspace: {
    kind: 'code',
    exports: ['visibleRange', 'createLayout'],
    starter: `// Part 1: which rows are on screen? Both ends are inclusive row indexes.
function visibleRange({ offset, viewportHeight, itemHeight, count, overscan = 0 }) {
  // Replace this line with your version.
  return { first: 0, last: 0 };
}

// Parts 2 and 3: the layout for rows of different heights.
function createLayout(heights) {
  return {
    // Part 2: { length, offset, index } for one row.
    getItemLayout(index) {
      return undefined;
    },
    // Part 3: the row that contains this offset.
    indexAt(offset) {
      return 0;
    },
    // Part 3: the rows on screen for this layout.
    visibleRange(offset, viewportHeight) {
      return { first: 0, last: 0 };
    },
  };
}
`,
    solution: `function visibleRange({ offset, viewportHeight, itemHeight, count, overscan = 0 }) {
  if (count <= 0) return { first: 0, last: -1 };
  // A partly visible row counts, so round the top down and the bottom up.
  // The bottom edge is exclusive: a row that starts exactly there is not on screen.
  const first = Math.floor(offset / itemHeight) - overscan;
  const last = Math.ceil((offset + viewportHeight) / itemHeight) - 1 + overscan;
  return {
    first: Math.max(0, Math.min(count - 1, first)),
    last: Math.max(0, Math.min(count - 1, last)),
  };
}

function createLayout(heights) {
  const n = heights.length;
  // offsets[i] is the sum of the heights before row i, and offsets[n] is the total.
  const offsets = new Array(n + 1);
  offsets[0] = 0;
  for (let i = 0; i < n; i++) offsets[i + 1] = offsets[i] + heights[i];

  // Binary search for the last row whose top is at or above the offset.
  function indexAt(offset) {
    if (n === 0) return -1;
    if (offset <= 0) return 0;
    if (offset >= offsets[n]) return n - 1;
    let lo = 0;
    let hi = n - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (offsets[mid] <= offset) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  }

  return {
    getItemLayout(index) {
      return { length: heights[index], offset: offsets[index], index };
    },
    indexAt,
    visibleRange(offset, viewportHeight) {
      if (n === 0) return { first: 0, last: -1 };
      const first = indexAt(offset);
      const bottom = offset + viewportHeight;
      let last = indexAt(bottom);
      // A row that begins exactly at the bottom edge is not visible.
      if (last > first && offsets[last] >= bottom) last--;
      return { first, last };
    },
  };
}
`,
    parts: [
      {
        title: 'Visible rows for equal heights',
        brief: [
          'Write `visibleRange({ offset, viewportHeight, itemHeight, count, overscan = 0 })` for rows that all share one height. Return `{ first, last }`, both inclusive row indexes. A partly visible row counts. Add `overscan` extra rows on each side, then clamp to `0` and `count - 1`. A row starting exactly at the bottom edge is not visible. An empty list returns `{ first: 0, last: -1 }`.',
        ],
        tests: [
          {
            name: 'finds the rows on screen',
            code: `// Rows are 50 tall, the screen is 100 and the list is scrolled 150.
const range = visibleRange({ offset: 150, viewportHeight: 100, itemHeight: 50, count: 8 });
expect(range).toEqual({ first: 3, last: 4 });`,
          },
          {
            name: 'partly visible rows count',
            code: `// Scrolled 25 px: row 0 is half cut off at the top, row 2 half cut off at the bottom.
const range = visibleRange({ offset: 25, viewportHeight: 100, itemHeight: 50, count: 100 });
expect(range).toEqual({ first: 0, last: 2 });`,
          },
          {
            name: 'a row starting at the bottom edge is not visible',
            code: `// The screen covers 100 to 300, so row 6 (starting at 300) is just off screen.
const range = visibleRange({ offset: 100, viewportHeight: 200, itemHeight: 50, count: 100 });
expect(range).toEqual({ first: 2, last: 5 });`,
          },
          {
            name: 'overscan adds rows on both sides',
            code: `const range = visibleRange({ offset: 500, viewportHeight: 200, itemHeight: 50, count: 100, overscan: 2 });
expect(range).toEqual({ first: 8, last: 15 });`,
          },
          {
            name: 'clamps at the top, including a bounce',
            code: `const atTop = visibleRange({ offset: 0, viewportHeight: 100, itemHeight: 50, count: 100, overscan: 3 });
expect(atTop).toEqual({ first: 0, last: 4 });
// iOS can report a negative offset while the list bounces.
const bounce = visibleRange({ offset: -30, viewportHeight: 100, itemHeight: 50, count: 100 });
expect(bounce).toEqual({ first: 0, last: 1 });`,
          },
          {
            name: 'clamps at the bottom',
            code: `const end = visibleRange({ offset: 4900, viewportHeight: 200, itemHeight: 50, count: 100 });
expect(end).toEqual({ first: 98, last: 99 });
const withOverscan = visibleRange({ offset: 4900, viewportHeight: 200, itemHeight: 50, count: 100, overscan: 5 });
expect(withOverscan).toEqual({ first: 93, last: 99 });`,
          },
          {
            name: 'a short list shows every row',
            code: `const range = visibleRange({ offset: 0, viewportHeight: 500, itemHeight: 50, count: 2 });
expect(range).toEqual({ first: 0, last: 1 });`,
          },
          {
            name: 'an empty list has no rows',
            code: `const range = visibleRange({ offset: 0, viewportHeight: 500, itemHeight: 50, count: 0 });
expect(range).toEqual({ first: 0, last: -1 });`,
          },
        ],
      },
      {
        title: 'Layout from prefix sums',
        brief: [
          'Rows now have different heights. Write `createLayout(heights)`, which returns an object with `getItemLayout(index)` giving `{ length, offset, index }`, like the FlatList prop. `length` is that row\'s height and `offset` is the sum of the heights before it. Compute the offsets once when the layout is created, so every call is O(1).',
        ],
        tests: [
          {
            name: 'reports length, offset and index',
            code: `const layout = createLayout([40, 30, 50, 20, 40]);
expect(layout.getItemLayout(0)).toEqual({ length: 40, offset: 0, index: 0 });
expect(layout.getItemLayout(3)).toEqual({ length: 20, offset: 120, index: 3 });
expect(layout.getItemLayout(4)).toEqual({ length: 40, offset: 140, index: 4 });`,
          },
          {
            name: 'each row ends where the next begins',
            code: `const heights = [12, 7, 30, 1, 25, 9];
const layout = createLayout(heights);
for (let i = 0; i < heights.length - 1; i++) {
  const row = layout.getItemLayout(i);
  const next = layout.getItemLayout(i + 1);
  expect(row.offset + row.length).toBe(next.offset);
}`,
          },
          {
            name: 'a single row starts at zero',
            code: `const layout = createLayout([64]);
expect(layout.getItemLayout(0)).toEqual({ length: 64, offset: 0, index: 0 });`,
          },
          {
            name: 'stays fast with 100000 rows',
            code: `const heights = new Array(100000).fill(2);
const start = globalThis.performance.now();
const layout = createLayout(heights);
let wrong = 0;
// An offset worked out by looping over earlier rows on every call would be far over budget.
for (let i = 0; i < 30000; i++) {
  const index = 70000 + i;
  if (layout.getItemLayout(index).offset !== index * 2) wrong++;
}
const elapsed = globalThis.performance.now() - start;
expect(wrong).toBe(0);
expect(elapsed).toBeLessThan(1000);`,
          },
        ],
      },
      {
        title: 'Find rows by offset',
        brief: [
          'Add `indexAt(offset)` to the layout: the index of the row that contains that offset, found by binary search. Offsets below 0 give 0, offsets past the end give the last row and an empty list gives -1. Add `visibleRange(offset, viewportHeight)` returning inclusive `{ first, last }`, again leaving out a row that starts exactly at the bottom edge. An empty list gives `{ first: 0, last: -1 }`.',
        ],
        tests: [
          {
            name: 'indexAt finds the containing row',
            code: `// Row tops are 0, 50, 80, 160, 180 and the list ends at 220.
const layout = createLayout([50, 30, 80, 20, 40]);
expect(layout.indexAt(0)).toBe(0);
expect(layout.indexAt(49)).toBe(0);
expect(layout.indexAt(50)).toBe(1);
expect(layout.indexAt(79)).toBe(1);
expect(layout.indexAt(80)).toBe(2);
expect(layout.indexAt(159)).toBe(2);
expect(layout.indexAt(160)).toBe(3);
expect(layout.indexAt(219)).toBe(4);`,
          },
          {
            name: 'indexAt clamps to the list',
            code: `const layout = createLayout([50, 30, 80, 20, 40]);
expect(layout.indexAt(-5)).toBe(0);
expect(layout.indexAt(220)).toBe(4);
expect(layout.indexAt(9999)).toBe(4);`,
          },
          {
            name: 'an empty layout has no rows',
            code: `const layout = createLayout([]);
expect(layout.indexAt(0)).toBe(-1);
expect(layout.visibleRange(0, 100)).toEqual({ first: 0, last: -1 });`,
          },
          {
            name: 'visibleRange follows variable heights',
            code: `const layout = createLayout([50, 30, 80, 20, 40]);
// The screen covers 60 to 160. Row 3 starts at 160, so it is just off screen.
expect(layout.visibleRange(60, 100)).toEqual({ first: 1, last: 2 });
// One pixel further and row 3 peeks in.
expect(layout.visibleRange(60, 101)).toEqual({ first: 1, last: 3 });
expect(layout.visibleRange(0, 1000)).toEqual({ first: 0, last: 4 });`,
          },
          {
            name: 'matches the equal height version',
            code: `const layout = createLayout(new Array(100).fill(50));
for (const offset of [0, 25, 100, 480, 4900]) {
  const expected = visibleRange({ offset, viewportHeight: 200, itemHeight: 50, count: 100 });
  expect(layout.visibleRange(offset, 200)).toEqual(expected);
}`,
          },
          {
            name: 'indexAt stays fast with 100000 rows',
            code: `const layout = createLayout(new Array(100000).fill(10));
const start = globalThis.performance.now();
let wrong = 0;
// A linear scan per lookup would be far over budget.
for (let i = 0; i < 200000; i++) {
  const offset = (i * 5) % 1000000;
  if (layout.indexAt(offset) !== Math.floor(offset / 10)) wrong++;
}
const elapsed = globalThis.performance.now() - start;
expect(wrong).toBe(0);
expect(elapsed).toBeLessThan(1000);`,
          },
        ],
      },
    ],
    hints: [
      'For equal rows, the first visible row is the offset divided by the row height, rounded down. The last is the bottom edge divided by the height, rounded up, minus one.',
      'Build an array with one extra slot, where offsets[i + 1] = offsets[i] + heights[i]. Then getItemLayout is two array reads.',
      'For indexAt, search for the last row whose offset is at or below the target. Move lo up when offsets[mid] <= offset, otherwise move hi below mid.',
    ],
  },

  selfCheck: {
    points: [
      'I can explain why the legacy bridge was asynchronous, batched and JSON serialised',
      'I can say what JSI, TurboModules, Fabric and bridgeless mode each do',
      'I can choose FlatList over ScrollView and explain keyExtractor, getItemLayout, initialNumToRender and windowSize',
      'I can list the React Native flexbox defaults and say why a parent fontSize does not reach a Text',
      'I can pick a platform with Platform.OS, Platform.select and .ios.js files',
      'I can name what blocks the JS thread and what the native driver can animate',
    ],
    followUps: [
      'Why does a FlatList with inline renderItem sometimes re-render every row, and when does it not matter?',
      'What goes wrong with index keys when rows can be reordered or removed?',
      'Why can useNativeDriver animate opacity but not width?',
      'How would you profile a list that drops frames while scrolling?',
    ],
  },
};

export default lesson;
