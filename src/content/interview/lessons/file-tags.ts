// Interview lesson, CODE workspace (SPEC 10). Practical coding: a data structure round where the
// requirements change mid-question. The lesson shows that storing who belongs to a collection (and
// deriving sizes on demand) makes nesting and deletion cheap, where a running counter breaks.
// Copy rules: our own words, fictional names only, no em or en dashes anywhere in this file.
import type { ArrayStructure, GraphStructure, HashMapStructure, Tone } from '../../schema';
import type { InterviewLesson } from '../../interview-schema';

// The example: three files, three collections. `cat` sits in two collections.
const FILES: [string, number][] = [['cat', 5], ['dog', 4], ['plan', 4]];

/** The files as a row of cells showing sizes, with the name on the floor in front. */
const files = (tones: Partial<Record<string, Tone>> = {}): ArrayStructure => ({
  kind: 'array',
  id: 'files',
  label: 'files',
  cells: FILES.map(([name, size]) => ({ id: name, value: size, sub: name, tone: tones[name] })),
  indices: false,
});

/** Membership as a graph: collections on the top row, their files below, an edge per membership. */
const membership = (
  tones: Partial<Record<string, Tone>> = {},
  opts: { withParent?: boolean; edgeTones?: Partial<Record<string, Tone>>; without?: string } = {},
): GraphStructure => {
  const top = opts.withParent ? 1 : 0;
  const rows: [string, number][] = [['pics', 0], ['blog', 1], ['docs', 2]];
  const fileCols: [string, number][] = [['cat', 1], ['dog', 0], ['plan', 2]];
  const links: [string, string][] = [['pics', 'cat'], ['pics', 'dog'], ['blog', 'cat'], ['blog', 'plan'], ['docs', 'plan']];
  const gone = opts.without;
  return {
    kind: 'graph',
    id: 'groups',
    label: 'who belongs where',
    nodes: [
      ...(opts.withParent ? [{ id: 'arts', value: 'arts', at: [0, 0] as [number, number], tone: tones.arts }] : []),
      ...rows.map(([id, col]) => ({ id, value: id, at: [col, top] as [number, number], tone: tones[id] })),
      ...fileCols.filter(([id]) => id !== gone).map(([id, col]) => ({ id, value: id, at: [col, top + 1] as [number, number], tone: tones[id] })),
    ],
    edges: [
      ...(opts.withParent ? [{ from: 'arts', to: 'pics', tone: opts.edgeTones?.['arts-pics'] }, { from: 'arts', to: 'blog', tone: opts.edgeTones?.['arts-blog'] }] : []),
      ...links.filter(([, f]) => f !== gone).map(([c, f]) => ({ from: c, to: f, tone: opts.edgeTones?.[`${c}-${f}`] })),
    ],
  };
};

const sizes = (
  id: string,
  entries: [string, number][],
  tones: Partial<Record<string, Tone>> = {},
): HashMapStructure => ({
  kind: 'hashmap',
  id,
  label: id,
  entries: entries.map(([key, value]) => ({ key, value, tone: tones[key] })),
});

/** Collections sorted by size as bars, highest first. */
const top = (rows: [string, number][], tones: Partial<Record<number, Tone>> = {}): ArrayStructure => ({
  kind: 'array',
  id: 'top',
  label: 'sorted by size',
  variant: 'bars',
  indices: false,
  cells: rows.map(([name, value], i) => ({ id: name, value, sub: name, tone: tones[i] })),
});

const lesson: InterviewLesson = {
  kind: 'lesson',
  slug: 'file-tags',
  title: 'Files, tags and collections',
  module: 'practical-coding',
  topic: 'Hash maps and sets',
  difficulty: 'medium',
  minutes: 25,
  youllLearn: [
    'Why a running counter per group breaks when groups overlap',
    'Storing who belongs to a group and deriving sizes on demand',
    'Using a set to count a shared item once across nested groups',
    'Why derived values make deleting an item trivial',
  ],

  problem: {
    statement: [
      'Build an in-memory file index as a class `FileSystem`. `addFile(name, size, collections)` registers a file with a size and the list of collection names it belongs to. A file can sit in several collections, or in none.',
      '`totalSize()` returns the size of all files together, each file counted once. `topCollections(k)` returns up to `k` collections as `{ name, size }`, largest first. A collection size is the sum of its files. Ties are sorted by name.',
      'Expect follow-up requirements once part 1 works.',
    ],
    examples: [
      {
        input: 'addFile("cat", 5, ["pics", "blog"]); addFile("dog", 4, ["pics"]); addFile("plan", 4, ["blog", "docs"])',
        output: 'totalSize() is 13, topCollections(2) is [{ name: "blog", size: 9 }, { name: "pics", size: 9 }]',
        note: 'Cat counts in both pics and blog, but once in the total. The tie goes to blog.',
      },
    ],
    constraints: ['File names are unique in part 1.', 'Sizes are whole numbers of 0 or more.', 'A collection exists once a file names it.'],
  },

  steps: [
    {
      kind: 'concept',
      title: 'The problem',
      body: [
        'Files have a size and belong to named collections, like tags. The index must report the total size and the biggest collections.',
        'Here: cat 5, dog 4 and plan 4. Cat is in two collections, and plan is too. The total is 13, even though cat and plan each show up twice in the groups.',
      ],
      leet: { pose: 'idle', says: "Hi, I'm Leet. The twist is a file in two places. Let's keep the counts honest." },
      scene: {
        structures: [files()],
        vars: [{ name: 'totalSize', value: 13 }],
        caption: 'Three files, sizes in KB',
        leet: { at: 'files/plan' },
      },
    },
    {
      kind: 'concept',
      title: 'A counter per collection',
      body: [
        'The quick idea: a map from collection to size, and on `addFile` add the size to each of its collections. Part 1 works.',
        'Then `pics` and `blog` become children of `arts`. Adding their sizes gives 18, but cat is in both and the real answer is 13.',
      ],
      scene: {
        structures: [sizes('size', [['pics', 9], ['blog', 9], ['docs', 4]], { pics: 'visited', blog: 'visited', docs: 'visited' })],
        vars: [
          { name: 'arts', value: 18, tone: 'bad' },
          { name: 'expected', value: 13 },
        ],
        caption: 'Cat was counted twice',
        leet: { pose: 'oops', at: 'size/blog' },
      },
    },
    {
      kind: 'concept',
      title: 'Store who belongs, not totals',
      body: [
        'Keep two maps: each file name to its size, and each collection name to a set of file names. That is the real data. Totals are just answers you work out when asked.',
        'The graph shows the same facts. Cat has an edge into both pics and blog, and nothing is added up yet.',
      ],
      quiz: {
        question: 'Collection `a` holds files x (2) and y (3). Collection `b` holds y (3) and z (4). Both are children of `p`. How big is `p`?',
        options: ['9', '12', '7'],
        answer: 0,
        explain: 'p holds the union of x, y and z, so y counts once: 2 + 3 + 4 = 9. Adding the two children would give 12, which counts y twice.',
      },
      leet: { pose: 'hint', says: 'Counters go stale. Membership stays true, so keep that and add up later.' },
      scene: {
        structures: [membership({ cat: 'active' }, { edgeTones: { 'pics-cat': 'active', 'blog-cat': 'active' } })],
        caption: 'Cat belongs to pics and blog',
        leet: { at: 'groups/cat' },
      },
    },
    {
      kind: 'concept',
      title: 'Sizes are sums over members',
      body: [
        'To size `blog`, look up its set, {cat, plan}, then add their sizes from the file map: 5 + 4 = 9. `totalSize` is the same sum over every file once.',
        'Nothing is stored per collection except its members, so there is no counter that can drift.',
      ],
      scene: {
        structures: [
          membership({ blog: 'active', cat: 'compare', plan: 'compare' }, { edgeTones: { 'blog-cat': 'compare', 'blog-plan': 'compare' } }),
          sizes('sizes', [['cat', 5], ['dog', 4], ['plan', 4]], { cat: 'compare', plan: 'compare' }),
        ],
        vars: [{ name: 'blog', value: 9, tone: 'active' }],
        caption: '5 + 4 = 9',
        leet: { at: 'groups/blog' },
      },
    },
    {
      kind: 'concept',
      title: 'Top collections, ties by name',
      body: [
        'To list the top ones, work out every collection size, then sort by size descending and by name ascending. Take the first `k`.',
        'Blog and pics both have 9, so blog comes first. With `k = 2` the answer is blog and pics, and docs misses out.',
      ],
      quiz: {
        question: 'Which comparator sorts size high to low, then name A to Z?',
        code: `// a and b look like { name, size }
const byRank = (a, b) => /* ? */;`,
        options: [
          'b.size - a.size || a.name.localeCompare(b.name)',
          'a.size - b.size || a.name.localeCompare(b.name)',
          'b.size - a.size || b.name.localeCompare(a.name)',
        ],
        answer: 0,
        explain: 'Subtracting a from b puts bigger sizes first. The name comparison only runs when that difference is 0, and a before b is alphabetical.',
      },
      scene: {
        structures: [top([['blog', 9], ['pics', 9], ['docs', 4]], { 0: 'good', 1: 'good', 2: 'muted' })],
        vars: [{ name: 'k', value: 2 }],
        caption: 'Tie at 9: blog comes first',
        leet: { at: 'top/blog' },
      },
    },
    {
      kind: 'concept',
      title: 'Follow-up: nested collections',
      body: [
        '`setParent(pics, arts)` and `setParent(blog, arts)`. Now `arts` includes its children. Collect every file of `arts` and its descendants into one Set.',
        'Cat arrives twice, but a Set keeps it once, so the sum is 5 + 4 + 4 = 13. No counter was updated, so nothing double counts.',
      ],
      scene: {
        structures: [
          membership({ arts: 'active', pics: 'compare', blog: 'compare', cat: 'compare', dog: 'compare', plan: 'compare' }, { withParent: true, edgeTones: { 'arts-pics': 'compare', 'arts-blog': 'compare' } }),
          sizes('seen', [['cat', 5], ['dog', 4], ['plan', 4]], { cat: 'compare', dog: 'compare', plan: 'compare' }),
        ],
        vars: [{ name: 'arts', value: 13, tone: 'active' }],
        caption: 'The set holds cat once',
        leet: { at: 'groups/arts' },
      },
    },
    {
      kind: 'concept',
      title: 'Follow-up: remove a file',
      body: [
        '`removeFile("cat")` deletes the file and takes its name out of each collection set. That is all.',
        'Sizes were never stored, so pics falls to 4, blog to 4 and arts to 8 on the next read. A counter design would have to subtract from every ancestor.',
      ],
      scene: {
        structures: [
          membership({ pics: 'visited', blog: 'visited', arts: 'active' }, { withParent: true, without: 'cat' }),
          sizes('size', [['pics', 4], ['blog', 4], ['arts', 8]], { pics: 'visited', blog: 'visited', arts: 'active' }),
        ],
        caption: 'Nothing to patch up',
        leet: { at: 'groups/arts' },
      },
    },
    {
      kind: 'challenge',
      title: 'Your turn',
      body: [
        'Build `FileSystem`. Store file sizes and collection members, and work out sizes when asked. Part 1 is the index. Parents and removal are the follow-ups.',
        'Press **Run** to check each part. Stuck? Ask Leet for a hint.',
      ],
    },
    {
      kind: 'recap',
      title: 'Recap',
      body: ['Storing membership instead of totals made nesting and removal almost free.'],
      takeaways: [
        '**Store facts, derive answers.** Sizes come from members, so they cannot go stale.',
        '**Overlap needs a Set.** A union counts a shared file once.',
        '**Key maps by what you look up.** File name for sizes, collection name for members.',
        '**Ask what a counter costs.** Every ancestor would need updating on each add and remove.',
      ],
      complexity: { time: 'O(c · f) per topCollections call', space: 'O(f + memberships)' },
      scene: {
        structures: [top([['arts', 13], ['blog', 9], ['pics', 9], ['docs', 4]], { 0: 'good', 1: 'good', 2: 'good', 3: 'good' })],
        vars: [{ name: 'arts', value: 13, tone: 'good' }],
        caption: 'c collections, f files',
        leet: { at: 'top/arts' },
      },
    },
  ],

  workspace: {
    kind: 'code',
    exports: ['FileSystem'],
    starter: `class FileSystem {
  // Register a file. collections is a list of collection names, possibly empty.
  addFile(name: string, size: number, collections: string[]): void {
    // Store the size, and remember which collections the file belongs to.
  }

  // The size of every file together, each counted once.
  totalSize(): number {
    // Replace this line with your version.
    return 0;
  }

  // Up to k collections, largest size first, ties by name A to Z.
  topCollections(k: number): { name: string; size: number }[] {
    // Replace this line with your version.
    return [];
  }

  // Part 2: make child a sub collection of parent.
  setParent(child: string, parent: string): void {}

  // Part 3: remove a file. Return true if it existed.
  removeFile(name: string): boolean {
    return false;
  }
}
`,
    solution: `class FileSystem {
  private sizes = new Map<string, number>(); // file name -> size
  private fileCollections = new Map<string, string[]>(); // file name -> its collections
  private members = new Map<string, Set<string>>(); // collection -> file names
  private children = new Map<string, Set<string>>(); // collection -> sub collections
  private parentOf = new Map<string, string>(); // collection -> its one parent

  private touch(collection: string): void {
    if (!this.members.has(collection)) this.members.set(collection, new Set());
  }

  addFile(name: string, size: number, collections: string[]): void {
    this.sizes.set(name, size);
    this.fileCollections.set(name, collections);
    for (const c of collections) {
      this.touch(c);
      this.members.get(c)!.add(name);
    }
  }

  totalSize(): number {
    let total = 0;
    for (const size of this.sizes.values()) total += size;
    return total;
  }

  // Walk the collection and everything below it, gather file names in a Set, then add them up.
  private sizeOf(collection: string): number {
    const files = new Set<string>();
    const seenCollections = new Set<string>();
    const todo = [collection];
    while (todo.length > 0) {
      const current = todo.pop()!;
      if (seenCollections.has(current)) continue;
      seenCollections.add(current);
      for (const file of this.members.get(current) ?? []) files.add(file);
      for (const child of this.children.get(current) ?? []) todo.push(child);
    }
    let sum = 0;
    for (const file of files) sum += this.sizes.get(file)!;
    return sum;
  }

  topCollections(k: number): { name: string; size: number }[] {
    return [...this.members.keys()]
      .map((name) => ({ name, size: this.sizeOf(name) }))
      .sort((a, b) => b.size - a.size || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
      .slice(0, k);
  }

  setParent(child: string, parent: string): void {
    this.touch(child);
    this.touch(parent);
    const old = this.parentOf.get(child);
    if (old !== undefined) this.children.get(old)?.delete(child);
    this.parentOf.set(child, parent);
    if (!this.children.has(parent)) this.children.set(parent, new Set());
    this.children.get(parent)!.add(child);
  }

  removeFile(name: string): boolean {
    if (!this.sizes.has(name)) return false;
    for (const c of this.fileCollections.get(name) ?? []) this.members.get(c)?.delete(name);
    this.sizes.delete(name);
    this.fileCollections.delete(name);
    return true;
  }
}
`,
    parts: [
      {
        title: 'Total size and top collections',
        brief: [
          '`addFile(name, size, collections)` registers a file once, with a list of collection names that may be empty. `totalSize()` sums every file once. `topCollections(k)` returns up to k `{ name, size }`, largest first, ties by name. A collection exists once a file names it.',
        ],
        tests: [
          {
            name: 'total size counts every file once',
            code: `const fs = new FileSystem();
fs.addFile('cat', 5, ['pics', 'blog']);
fs.addFile('dog', 4, ['pics']);
fs.addFile('plan', 4, ['blog', 'docs']);
expect(fs.totalSize()).toBe(13);`,
          },
          {
            name: 'top collections are largest first',
            code: `const fs = new FileSystem();
fs.addFile('a', 10, ['big']);
fs.addFile('b', 2, ['small']);
fs.addFile('c', 5, ['mid']);
expect(fs.topCollections(2)).toEqual([
  { name: 'big', size: 10 },
  { name: 'mid', size: 5 },
]);`,
          },
          {
            name: 'equal sizes are sorted by name',
            code: `const fs = new FileSystem();
fs.addFile('cat', 5, ['pics', 'blog']);
fs.addFile('dog', 4, ['pics']);
fs.addFile('plan', 4, ['blog', 'docs']);
expect(fs.topCollections(3).map((c) => c.name)).toEqual(['blog', 'pics', 'docs']);`,
          },
          {
            name: 'a shared file counts in each collection but once in the total',
            code: `// Summing collection sizes would report 20.
const fs = new FileSystem();
fs.addFile('x', 10, ['a', 'b']);
expect(fs.totalSize()).toBe(10);
expect(fs.topCollections(2)).toEqual([
  { name: 'a', size: 10 },
  { name: 'b', size: 10 },
]);`,
          },
          {
            name: 'a file with no collections still counts in the total',
            code: `const fs = new FileSystem();
fs.addFile('loose', 7, []);
expect(fs.totalSize()).toBe(7);
expect(fs.topCollections(3)).toEqual([]);`,
          },
          {
            name: 'k larger than the number of collections returns them all',
            code: `const fs = new FileSystem();
fs.addFile('cat', 5, ['pics']);
fs.addFile('plan', 4, ['work']);
expect(fs.topCollections(10)).toHaveLength(2);`,
          },
          {
            name: 'an empty file system has no size and no collections',
            code: `const fs = new FileSystem();
expect(fs.totalSize()).toBe(0);
expect(fs.topCollections(3)).toEqual([]);`,
          },
        ],
      },
      {
        title: 'Nested collections',
        brief: [
          '`setParent(child, parent)` makes child a sub collection. A parent size includes every file in its descendants, each file counted once even if it sits in several of them. Both names may be new. A collection has one parent: setting it again moves it.',
        ],
        tests: [
          {
            name: 'a parent includes its children without double counting',
            code: `// cat is in both children. Adding the child sizes would give 18.
const fs = new FileSystem();
fs.addFile('cat', 5, ['pics', 'blog']);
fs.addFile('dog', 4, ['pics']);
fs.addFile('plan', 4, ['blog', 'docs']);
fs.setParent('pics', 'arts');
fs.setParent('blog', 'arts');
expect(fs.topCollections(4)).toEqual([
  { name: 'arts', size: 13 },
  { name: 'blog', size: 9 },
  { name: 'pics', size: 9 },
  { name: 'docs', size: 4 },
]);`,
          },
          {
            name: 'a file shared by two children counts once in the parent',
            code: `const fs = new FileSystem();
fs.addFile('x', 10, ['a', 'b']);
fs.addFile('y', 1, ['a']);
fs.setParent('a', 'p');
fs.setParent('b', 'p');
expect(fs.topCollections(3)).toEqual([
  { name: 'a', size: 11 },
  { name: 'p', size: 11 },
  { name: 'b', size: 10 },
]);`,
          },
          {
            name: 'grandchildren count toward the top parent',
            code: `const fs = new FileSystem();
fs.addFile('f', 2, ['pics']);
fs.addFile('g', 3, ['arts']);
fs.setParent('pics', 'arts');
fs.setParent('arts', 'all');
expect(fs.topCollections(3)).toEqual([
  { name: 'all', size: 5 },
  { name: 'arts', size: 5 },
  { name: 'pics', size: 2 },
]);`,
          },
          {
            name: 'the total size ignores the hierarchy',
            code: `const fs = new FileSystem();
fs.addFile('cat', 5, ['pics', 'blog']);
fs.addFile('dog', 3, ['pics']);
fs.setParent('pics', 'arts');
fs.setParent('blog', 'arts');
expect(fs.totalSize()).toBe(8);`,
          },
          {
            name: 'a parent set before the files arrive still counts them',
            code: `// A stored running total would miss files added after setParent.
const fs = new FileSystem();
fs.setParent('pics', 'arts');
fs.addFile('cat', 5, ['pics']);
expect(fs.topCollections(2)).toEqual([
  { name: 'arts', size: 5 },
  { name: 'pics', size: 5 },
]);`,
          },
          {
            name: 'setting a parent again moves the child',
            code: `const fs = new FileSystem();
fs.addFile('cat', 5, ['pics']);
fs.setParent('pics', 'arts');
fs.setParent('pics', 'misc');
expect(fs.topCollections(3)).toEqual([
  { name: 'misc', size: 5 },
  { name: 'pics', size: 5 },
  { name: 'arts', size: 0 },
]);`,
          },
        ],
      },
      {
        title: 'Remove a file',
        brief: [
          '`removeFile(name)` deletes a file and returns `true`, or returns `false` if there is no such file. Totals and every collection size, parents included, must reflect the removal. A removed name may be added again later.',
        ],
        tests: [
          {
            name: 'removing a file lowers the total and returns true',
            code: `const fs = new FileSystem();
fs.addFile('cat', 5, ['pics', 'blog']);
fs.addFile('dog', 4, ['pics']);
fs.addFile('plan', 4, ['blog', 'docs']);
expect(fs.removeFile('cat')).toBe(true);
expect(fs.totalSize()).toBe(8);`,
          },
          {
            name: 'removing a file lowers each collection it was in',
            code: `const fs = new FileSystem();
fs.addFile('cat', 5, ['pics', 'blog']);
fs.addFile('dog', 4, ['pics']);
fs.addFile('plan', 4, ['blog', 'docs']);
fs.removeFile('cat');
expect(fs.topCollections(3)).toEqual([
  { name: 'blog', size: 4 },
  { name: 'docs', size: 4 },
  { name: 'pics', size: 4 },
]);`,
          },
          {
            name: 'parents shrink when a descendant file is removed',
            code: `const fs = new FileSystem();
fs.addFile('cat', 5, ['pics', 'blog']);
fs.addFile('dog', 3, ['pics']);
fs.addFile('plan', 4, ['blog', 'work']);
fs.setParent('pics', 'arts');
fs.setParent('blog', 'arts');
fs.removeFile('cat');
expect(fs.topCollections(1)).toEqual([{ name: 'arts', size: 7 }]);`,
          },
          {
            name: 'removing an unknown file returns false and changes nothing',
            code: `const fs = new FileSystem();
fs.addFile('cat', 5, ['pics']);
expect(fs.removeFile('ghost')).toBe(false);
expect(fs.totalSize()).toBe(5);`,
          },
          {
            name: 'removing the same file twice returns false the second time',
            code: `const fs = new FileSystem();
fs.addFile('cat', 5, ['pics']);
expect(fs.removeFile('cat')).toBe(true);
expect(fs.removeFile('cat')).toBe(false);
expect(fs.totalSize()).toBe(0);`,
          },
          {
            name: 'a removed name can be added again',
            code: `const fs = new FileSystem();
fs.addFile('cat', 5, ['pics']);
fs.removeFile('cat');
fs.addFile('cat', 2, ['pics']);
expect(fs.totalSize()).toBe(2);
expect(fs.topCollections(1)).toEqual([{ name: 'pics', size: 2 }]);`,
          },
        ],
      },
    ],
    hints: [
      'Keep a map from file name to size, and a map from collection name to a `Set` of file names. Work out sizes when asked instead of keeping counters.',
      'For a parent, walk its children (guard against revisiting) and put every file name into one `Set` before summing. The Set is what counts a shared file once.',
      'Removing is a delete from the size map and from each collection Set the file was in. Sizes are derived, so nothing else needs fixing.',
    ],
  },
};

export default lesson;
