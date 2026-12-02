// Interview lesson, CODE workspace (SPEC 10). Practical coding: a data structure round where the
// requirements change mid-question. The lesson shows that a tally keyed by name makes each follow-up
// (tie breaks, invalid ballots) a small change. Copy rules: our own words, fictional names only,
// no em or en dashes anywhere in this file.
import type { ArrayStructure, HashMapStructure, Pointer, Tone } from '../../schema';
import type { InterviewLesson } from '../../interview-schema';

const NAMES = ['Ana', 'Ben', 'Cy'];
// Ballots written with initials so each fits in a cell: A is Ana, B is Ben, C is Cy.
const BALLOTS = ['BAC', 'ACB', 'BA', 'A'];

/** The ballots as a row of cells. `count` shows only the first few; `tones` colours them by index. */
const ballots = (
  tones: Partial<Record<number, Tone>> = {},
  pointers: Pointer[] = [],
  opts: { values?: string[] } = {},
): ArrayStructure => {
  const values = opts.values ?? BALLOTS;
  return {
    kind: 'array',
    id: 'ballots',
    label: 'ballots',
    cells: values.map((value, i) => ({ id: `b${i}`, value, tone: tones[i] })),
    pointers,
  };
};

/** A name to number map. Entries append in the order given. */
const tally = (
  id: string,
  entries: [string, number][],
  tones: Partial<Record<string, Tone>> = {},
): HashMapStructure => ({
  kind: 'hashmap',
  id,
  label: id,
  entries: entries.map(([key, value]) => ({ key, value, tone: tones[key] })),
});

/** The final ranking as bars, highest first. */
const ranking = (rows: [string, number][], tones: Partial<Record<number, Tone>> = {}): ArrayStructure => ({
  kind: 'array',
  id: 'ranking',
  label: 'ranking',
  variant: 'bars',
  indices: false,
  cells: rows.map(([name, value], i) => ({ id: name, value, sub: name, tone: tones[i] })),
});

const lesson: InterviewLesson = {
  kind: 'lesson',
  slug: 'voting-system',
  title: 'A voting system',
  module: 'practical-coding',
  topic: 'Hash map tallies',
  difficulty: 'medium',
  minutes: 25,
  youllLearn: [
    'Keying a hash map by name so one pass does the counting',
    'Storing a record per name so new rules add fields, not loops',
    'Breaking ties with extra fields kept beside the points',
    'Validating a whole input before it changes any state',
  ],

  problem: {
    statement: [
      'A club runs an election. Each ballot is an array of up to three candidate names, best choice first. A first place vote is worth 3 points, second place 2 points and third place 1 point.',
      'Write `rankCandidates(ballots)`. It returns an object `{ ranking, skipped }`. `ranking` lists every candidate who got at least one point, highest total first. `skipped` is a count of ballots that were ignored. Every ballot is valid for now, so return 0.',
      'Expect follow-up requirements once part 1 works.',
    ],
    examples: [
      {
        input: 'ballots = [["Ben","Ana","Cy"], ["Ana","Cy","Ben"], ["Ben","Ana"], ["Ana"]]',
        output: '{ ranking: ["Ana", "Ben", "Cy"], skipped: 0 }',
        note: 'Ana 10 points, Ben 7, Cy 3.',
      },
    ],
    constraints: ['A ballot has 1 to 3 names in part 1.', 'Names are case sensitive strings.', 'No two candidates tie in part 1.'],
  },

  steps: [
    {
      kind: 'concept',
      title: 'The problem',
      body: [
        'Voters rank up to three candidates, best first. First place is worth 3 points, second 2, third 1. Return the candidates sorted by total points, highest first.',
        'In the scene the letters stand for names: A is Ana, B is Ben, C is Cy. The first ballot is Ben, then Ana, then Cy.',
      ],
      leet: { pose: 'idle', says: "Hi, I'm Leet. Counting votes is easy. The follow-ups are where designs get tested." },
      scene: {
        structures: [ballots()],
        vars: [{ name: 'worth', value: '3 2 1' }],
        caption: 'Four ballots, each a ranking',
        leet: { at: 'ballots/b3' },
      },
    },
    {
      kind: 'concept',
      title: 'Rescanning for every name',
      body: [
        'One plan: list the candidates, then for each one loop over every ballot and add up their points. It works, but every candidate rereads all the ballots.',
        'Three names means three full scans, and each new rule means another pass. The ballots hold all the facts, so read them once.',
      ],
      scene: {
        structures: [ballots({ 0: 'visited', 1: 'compare' }, [{ id: 'i', at: 1, tone: 'compare' }])],
        vars: [
          { name: 'name', value: 'Ana', tone: 'active' },
          { name: 'scans', value: 3, tone: 'bad' },
        ],
        caption: 'One full scan per candidate',
      },
    },
    {
      kind: 'concept',
      title: 'One pass, keyed by name',
      body: [
        'Keep a hash map from candidate name to points. Walk the ballots once. For each name, look it up, add the points for its place, and store it back.',
        'Keying by name makes every lookup constant time. It also means a candidate you have not seen yet simply starts at zero.',
      ],
      quiz: {
        question: 'What does this print?',
        code: `const points = new Map();
const ballots = [['Ana', 'Ben'], ['Ben']];
for (const ballot of ballots) {
  ballot.forEach((name, place) => {
    points.set(name, (points.get(name) ?? 0) + 3 - place);
  });
}
console.log(points.get('Ben'));`,
        options: ['2', '3', '5'],
        answer: 2,
        explain: 'Ben gets 2 as second choice on the first ballot, then 3 as first choice on the second. The map remembers the 2 between ballots, so the total is 5.',
      },
      leet: { pose: 'hint', says: 'The key is the thing you keep asking about. Here that is the name.' },
      scene: {
        structures: [ballots({ 0: 'active' }, [{ id: 'i', at: 0 }]), tally('points', [])],
        vars: [{ name: 'ballot', value: 0 }],
        caption: 'Start with an empty map',
        leet: { at: 'ballots/b0' },
      },
    },
    {
      kind: 'concept',
      title: 'Add one ballot',
      body: [
        'Ballot 0 is Ben, Ana, Cy. The place is the position in the array, so the points are `3 - place`: Ben gets 3, Ana 2, Cy 1.',
        'Each name is created the first time it shows up. Ballot 1 then adds on top of what is already stored.',
      ],
      scene: {
        structures: [
          ballots({ 0: 'active' }, [{ id: 'i', at: 0 }]),
          tally('points', [['Ben', 3], ['Ana', 2], ['Cy', 1]], { Ben: 'active', Ana: 'active', Cy: 'active' }),
        ],
        vars: [{ name: 'ballot', value: 0 }],
        caption: '3 - place for each name',
        leet: { at: 'ballots/b0' },
      },
    },
    {
      kind: 'concept',
      title: 'Totals first, sort once',
      body: [
        'After all four ballots Ana has 10, Ben 7 and Cy 3. Only now sort the names by points, highest first.',
        'Sorting happens once, at the end, on the map. Reading the ballots stays a single pass.',
      ],
      scene: {
        structures: [
          tally('points', [['Ana', 10], ['Ben', 7], ['Cy', 3]], { Ana: 'visited', Ben: 'visited', Cy: 'visited' }),
          ranking([['Ana', 10], ['Ben', 7], ['Cy', 3]], { 0: 'good', 1: 'good', 2: 'good' }),
        ],
        caption: 'Ana, Ben, Cy',
        leet: { at: 'ranking/Ana' },
      },
    },
    {
      kind: 'concept',
      title: 'Follow-up: break ties',
      body: [
        'Drop the last ballot and Ana and Ben both have 7. The interviewer adds a rule: the candidate with more first place votes wins the tie.',
        'Keep a second map, `firsts`, filled in the same loop. Ben has 2 first place votes and Ana has 1, so Ben ranks higher. The loop barely changed.',
      ],
      scene: {
        structures: [
          tally('points', [['Ben', 7], ['Ana', 7], ['Cy', 3]], { Ben: 'compare', Ana: 'compare' }),
          tally('firsts', [['Ben', 2], ['Ana', 1], ['Cy', 0]], { Ben: 'good', Ana: 'muted' }),
        ],
        caption: 'Tied on points, so compare firsts',
        leet: { at: 'points/Ben' },
      },
    },
    {
      kind: 'concept',
      title: 'Second tie break: first to finish',
      body: [
        'If points and first place votes still tie, the winner is whoever reached the final total first. That is the last ballot that gave them any points.',
        'Store it as `last`, set on every ballot that scores a name. The smaller `last` ranks higher. Take ballots CBA, CBA, CA: Ben and Ana both end on 4, and Ben stopped scoring at ballot 1.',
      ],
      scene: {
        structures: [
          tally('points', [['Cy', 9], ['Ben', 4], ['Ana', 4]], { Ben: 'compare', Ana: 'compare' }),
          tally('last', [['Cy', 2], ['Ben', 1], ['Ana', 2]], { Ben: 'good', Ana: 'muted' }),
        ],
        caption: 'Ben reached 4 at ballot 1',
        leet: { at: 'last/Ben' },
      },
    },
    {
      kind: 'concept',
      title: 'Follow-up: skip invalid ballots',
      body: [
        'A ballot that repeats a name or lists more than three is invalid. Skip it completely and count it in `skipped`.',
        'Check the whole ballot before touching the map. Adding points as you go leaves half a ballot behind when you find the repeat on the third name.',
      ],
      quiz: {
        question: 'The ballot is Ana, Ben, Ana. What goes wrong with this code?',
        code: `for (const [place, name] of ballot.entries()) {
  points.set(name, (points.get(name) ?? 0) + 3 - place);
}
if (new Set(ballot).size < ballot.length) {
  skipped += 1;
}`,
        options: [
          'The ballot is counted as skipped twice',
          'Its points are already in the map when it gets skipped',
          'skipped is never updated',
        ],
        answer: 1,
        explain: 'The check runs after the points are added, so an invalid ballot still changes the totals. Validate first and only then count.',
      },
      scene: {
        structures: [
          ballots({ 0: 'visited', 1: 'bad' }, [{ id: 'i', at: 1, tone: 'bad' }], { values: ['BA', 'ABA', 'CB'] }),
          tally('points', [['Ben', 3], ['Ana', 2]], { Ben: 'visited', Ana: 'visited' }),
        ],
        vars: [{ name: 'skipped', value: 1, tone: 'bad' }],
        caption: 'Repeated name: skip before counting',
        leet: { at: 'ballots/b1' },
      },
    },
    {
      kind: 'challenge',
      title: 'Your turn',
      body: [
        'Write `rankCandidates` with a map keyed by name. Part 1 is the plain tally. When the interviewer adds ties and invalid ballots, extend the record you keep for each name instead of rewriting.',
        'Press **Run** to check each part. Stuck? Ask Leet for a hint.',
      ],
    },
    {
      kind: 'recap',
      title: 'Recap',
      body: ['A tally keyed by name, with one record per name, turned two mid-question changes into small edits.'],
      takeaways: [
        '**Key by what you ask about.** One map from name to record gives constant time updates in one pass.',
        '**Sort once, at the end.** The loop only collects facts.',
        '**New rules are new fields.** `firsts` and `last` sit beside the points without changing the loop shape.',
        '**Validate before you mutate.** A skipped ballot must leave no trace in the totals.',
      ],
      complexity: { time: 'O(n + c log c)', space: 'O(c)' },
      scene: {
        structures: [
          tally('points', [['Ana', 10], ['Ben', 7], ['Cy', 3]], { Ana: 'visited', Ben: 'visited', Cy: 'visited' }),
          ranking([['Ana', 10], ['Ben', 7], ['Cy', 3]], { 0: 'good', 1: 'good', 2: 'good' }),
        ],
        vars: [{ name: 'ranking', value: NAMES.join(' '), tone: 'good' }],
        caption: 'n ballots, c candidates',
        leet: { at: 'ranking/Ana' },
      },
    },
  ],

  workspace: {
    kind: 'code',
    exports: ['rankCandidates'],
    starter: `// Rank candidates from ballots. Return { ranking, skipped }.
function rankCandidates(ballots: string[][]): { ranking: string[]; skipped: number } {
  // Replace this line with your version.
  return { ranking: [], skipped: 0 };
}
`,
    solution: `type Stats = { points: number; firsts: number; last: number };

// A ballot is valid when it has at most three names and none repeats.
function isValid(ballot: string[]): boolean {
  return ballot.length <= 3 && new Set(ballot).size === ballot.length;
}

// Tally every valid ballot in one pass, one record per name, then sort once.
function rankCandidates(ballots: string[][]): { ranking: string[]; skipped: number } {
  const stats = new Map<string, Stats>();
  let skipped = 0;

  ballots.forEach((ballot, index) => {
    if (!isValid(ballot)) {
      skipped += 1;
      return;
    }
    ballot.forEach((name, place) => {
      const record = stats.get(name) ?? { points: 0, firsts: 0, last: index };
      record.points += 3 - place;
      if (place === 0) record.firsts += 1;
      record.last = index;
      stats.set(name, record);
    });
  });

  const ranking = [...stats.keys()].sort((a, b) => {
    const x = stats.get(a)!;
    const y = stats.get(b)!;
    return (
      y.points - x.points ||
      y.firsts - x.firsts ||
      x.last - y.last ||
      (a < b ? -1 : a > b ? 1 : 0)
    );
  });
  return { ranking, skipped };
}
`,
    parts: [
      {
        title: 'Rank by total points',
        brief: [
          'Each ballot holds 1 to 3 names, best first, worth 3, 2 and 1 points. Return `{ ranking, skipped }` where `ranking` lists every name that got a point, highest total first, and `skipped` is 0. No ties appear in these tests.',
        ],
        tests: [
          {
            name: 'ranks the worked example',
            code: `const result = rankCandidates([['Ben', 'Ana', 'Cy'], ['Ana', 'Cy', 'Ben'], ['Ben', 'Ana'], ['Ana']]);
expect(result.ranking).toEqual(['Ana', 'Ben', 'Cy']);`,
          },
          {
            name: 'first place is worth 3, then 2, then 1',
            code: `const result = rankCandidates([['Cy', 'Ben', 'Ana']]);
expect(result.ranking).toEqual(['Cy', 'Ben', 'Ana']);`,
          },
          {
            name: 'second and third places count, not only first',
            code: `// Counting first place votes alone would rank Cy above Ben.
const result = rankCandidates([['Ana', 'Ben', 'Cy'], ['Ana', 'Ben'], ['Cy', 'Ben', 'Ana']]);
expect(result.ranking).toEqual(['Ana', 'Ben', 'Cy']);`,
          },
          {
            name: 'skipped is 0 when every ballot is valid',
            code: `const result = rankCandidates([['Ana', 'Ben'], ['Ben']]);
expect(result.skipped).toBe(0);`,
          },
          {
            name: 'no ballots gives an empty ranking',
            code: `expect(rankCandidates([])).toEqual({ ranking: [], skipped: 0 });`,
          },
          {
            name: 'leaves the ballots untouched',
            code: `const ballots = [['Ben', 'Ana'], ['Ana']];
rankCandidates(ballots);
expect(ballots).toEqual([['Ben', 'Ana'], ['Ana']]);`,
          },
        ],
      },
      {
        title: 'Break ties',
        brief: [
          'When totals tie, the candidate with more first place votes ranks higher. If that ties too, the one who reached the final total first ranks higher: whose last scoring ballot comes earliest. If still tied, sort by name.',
        ],
        tests: [
          {
            name: 'more first place votes wins a tie',
            code: `// Ana and Ben both have 7 points, Ben has two first place votes.
const result = rankCandidates([['Ben', 'Ana', 'Cy'], ['Ana', 'Cy', 'Ben'], ['Ben', 'Ana']]);
expect(result.ranking).toEqual(['Ben', 'Ana', 'Cy']);`,
          },
          {
            name: 'points still beat first place votes',
            code: `// Ana has two first place votes but Ben has more points.
const result = rankCandidates([['Ana', 'Ben'], ['Ana', 'Ben'], ['Cy', 'Ben', 'Ana'], ['Cy', 'Ben']]);
expect(result.ranking).toEqual(['Ben', 'Ana', 'Cy']);`,
          },
          {
            name: 'the earlier finisher wins when first places tie',
            code: `// Ben and Ana both end on 4 with no first place votes. Ben stopped scoring at ballot 1, Ana at ballot 2.
const result = rankCandidates([['Cy', 'Ben', 'Ana'], ['Cy', 'Ben', 'Ana'], ['Cy', 'Ana']]);
expect(result.ranking).toEqual(['Cy', 'Ben', 'Ana']);`,
          },
          {
            name: 'ballot order decides, not the names',
            code: `// Same shape, but now Ana finishes first.
const result = rankCandidates([['Cy', 'Ana', 'Ben'], ['Cy', 'Ana', 'Ben'], ['Cy', 'Ben']]);
expect(result.ranking).toEqual(['Cy', 'Ana', 'Ben']);`,
          },
          {
            name: 'a full tie falls back to alphabetical order',
            code: `// Both have 5 points, one first place vote each, and both last scored on ballot 1.
const result = rankCandidates([['Ben', 'Ana'], ['Ana', 'Ben']]);
expect(result.ranking).toEqual(['Ana', 'Ben']);`,
          },
        ],
      },
      {
        title: 'Skip invalid ballots',
        brief: [
          'A ballot is invalid if a name repeats or it lists more than 3 names. Ignore it completely: no points, no first place vote, no effect on tie breaks. Return how many ballots were skipped in `skipped`.',
        ],
        tests: [
          {
            name: 'skips a ballot with a repeated name',
            code: `const result = rankCandidates([['Ana', 'Ben'], ['Cy', 'Cy', 'Ben']]);
expect(result).toEqual({ ranking: ['Ana', 'Ben'], skipped: 1 });`,
          },
          {
            name: 'skips a ballot with more than three names',
            code: `const result = rankCandidates([['Ana', 'Ben', 'Cy', 'Dee'], ['Ben']]);
expect(result).toEqual({ ranking: ['Ben'], skipped: 1 });`,
          },
          {
            name: 'an invalid ballot adds no points at all',
            code: `// Adding points before finding the repeat would put Ana ahead of Ben.
const result = rankCandidates([['Ana', 'Ben', 'Ana'], ['Ben', 'Ana']]);
expect(result).toEqual({ ranking: ['Ben', 'Ana'], skipped: 1 });`,
          },
          {
            name: 'skipped ballots do not count as first place votes',
            code: `// Ana and Ben tie on 5 points. Ben's skipped ballot must not give him a first place vote.
const result = rankCandidates([['Ben', 'Ben'], ['Ana', 'Ben'], ['Ben', 'Ana']]);
expect(result).toEqual({ ranking: ['Ana', 'Ben'], skipped: 1 });`,
          },
          {
            name: 'counts every invalid ballot',
            code: `const result = rankCandidates([['Ana', 'Ana'], ['Ben', 'Cy', 'Ana', 'Dee'], ['Cy', 'Cy', 'Cy']]);
expect(result).toEqual({ ranking: [], skipped: 3 });`,
          },
        ],
      },
    ],
    hints: [
      'Keep a `Map` from name to a record, and walk the ballots once. The points for a name at position `place` are `3 - place`.',
      'Put the points, first place count and last scoring ballot index in one record per name, then sort the keys once with a comparator that tries each field in turn.',
      'Write an `isValid(ballot)` check and run it before you touch the map. A skipped ballot should change nothing except `skipped`.',
    ],
  },
};

export default lesson;
