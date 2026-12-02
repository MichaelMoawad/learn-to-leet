// Interview lesson, design workspace (SPEC 10). Teaches the shape of a frontend design round.
// Copy rules: our own words and scenarios, no real companies, no em or en dashes anywhere in the file.
// Scenes: the seven moves of a design round as a chain of graph nodes, plus small diagrams of the
// worked example (a Kanban board): a tree for the data model and a graph for the architecture.
import type { ArrayStructure, GraphStructure, HashMapStructure, TreeStructure, Tone } from '../../schema';
import type { InterviewLesson } from '../../interview-schema';

type Move = 'ask' | 'needs' | 'data' | 'api' | 'view' | 'deep' | 'trade';
const MOVES: Move[] = ['ask', 'needs', 'data', 'api', 'view', 'deep', 'trade'];
const LABEL: Record<Move, string> = { ask: 'ASK', needs: 'NEED', data: 'DATA', api: 'API', view: 'VIEW', deep: 'DEEP', trade: 'WHY' };
const AT: Record<Move, [number, number]> = {
  ask: [0, 0], needs: [1, 0], data: [2, 0], api: [3, 0],
  // The second row runs right to left so the chain snakes and stays inside 480 px.
  view: [3, 1], deep: [2, 1], trade: [1, 1],
};

/** The seven moves of a design round as a chain. */
const moves = (tones: Partial<Record<Move, Tone>> = {}, values: Partial<Record<Move, string>> = {}): GraphStructure => ({
  kind: 'graph',
  id: 'moves',
  directed: true,
  nodes: MOVES.map((m) => ({ id: m, value: values[m] ?? LABEL[m], at: AT[m], tone: tones[m] })),
  edges: MOVES.slice(1).map((m, i) => ({ from: MOVES[i], to: m, tone: tones[m] === 'good' && tones[MOVES[i]] === 'good' ? 'good' : undefined })),
});

/** Minutes of a 40 minute round, in the order of the moves. */
const minutes = (values: number[], tones: Partial<Record<number, Tone>> = {}): ArrayStructure => ({
  kind: 'array',
  id: 'min',
  label: 'minutes',
  variant: 'bars',
  indices: false,
  cells: values.map((value, i) => ({ id: MOVES[i], value, sub: LABEL[MOVES[i]].toLowerCase(), tone: tones[i] })),
});

const BALANCED = [3, 5, 5, 5, 7, 10, 5];
const SKEWED = [1, 1, 1, 1, 2, 28, 6];

/** The Kanban data model: columns hold ordered card ids, each card is stored once. */
const model = (tones: Record<string, Tone> = {}): TreeStructure => ({
  kind: 'tree',
  id: 'model',
  root: 'board',
  nodes: [
    { id: 'board', value: 'BRD', left: 'todo', right: 'doing', tone: tones.board },
    { id: 'todo', value: 'Todo', left: 'c1', right: 'c2', tone: tones.todo },
    { id: 'doing', value: 'Done', left: 'c3', tone: tones.doing },
    { id: 'c1', value: 'c1', tone: tones.c1 },
    { id: 'c2', value: 'c2', tone: tones.c2 },
    { id: 'c3', value: 'c3', tone: tones.c3 },
  ],
});

/** Client and server pieces. Edges can be lit to show a move travelling. */
const system = (tones: Partial<Record<'ui' | 'store' | 'api' | 'db' | 'ws', Tone>> = {}, lit: Tone | undefined = undefined, label = ''): GraphStructure => ({
  kind: 'graph',
  id: 'sys',
  directed: true,
  nodes: [
    { id: 'ui', value: 'UI', at: [0, 0], tone: tones.ui },
    { id: 'store', value: 'STOR', at: [1, 0], tone: tones.store },
    { id: 'api', value: 'API', at: [2, 0], tone: tones.api },
    { id: 'db', value: 'DB', at: [3, 0], tone: tones.db },
    { id: 'ws', value: 'WS', at: [2, 1], tone: tones.ws },
  ],
  edges: [
    { from: 'ui', to: 'store', tone: lit },
    { from: 'store', to: 'api', tone: lit, label: label || undefined },
    { from: 'api', to: 'db' },
    { from: 'api', to: 'ws' },
    { from: 'ws', to: 'store' },
  ],
});

const needs = (tones: Partial<Record<string, Tone>> = {}): HashMapStructure => ({
  kind: 'hashmap',
  id: 'needs',
  label: 'numbers',
  entries: [
    { key: 'cols', value: 20, tone: tones.cols },
    { key: 'card', value: '2k', tone: tones.cards },
    { key: 'live', value: 'yes', tone: tones.live },
    { key: 'offl', value: 'no', tone: tones.offl },
  ],
});

const lesson: InterviewLesson = {
  kind: 'lesson',
  slug: 'design-round-framework',
  title: 'How to run a design round',
  module: 'design',
  topic: 'Design round framework',
  difficulty: 'medium',
  minutes: 15,
  youllLearn: [
    'The seven moves of a frontend design round, in order',
    'Which questions to ask before you draw anything',
    'How to shape data, state and the API around one example',
    'How to spend your time on a deep dive and name trade-offs',
  ],

  problem: {
    statement: [
      'The interviewer says: "Design the frontend of a team status board, where everyone on the team sees each other\'s status change live." That is the whole prompt. There is no spec, no API and no list of features, and you have about forty minutes.',
      'Run the round in the order the lesson walks through on a Kanban board: clarify, list requirements, shape the data, sketch the API, lay out the components, go deep on one hard part, then name your trade-offs.',
    ],
    examples: [],
    constraints: ['About 40 minutes', 'Talk through each move out loud before the next', 'One deep dive, not five shallow ones'],
  },

  steps: [
    {
      kind: 'concept',
      title: 'A prompt with no edges',
      body: [
        'Design rounds are open on purpose. The interviewer wants to see how you handle a problem that has no single right answer: what you ask, what you decide, and how you explain it.',
        'Without a plan, forty minutes disappears into one corner of the problem. A fixed order gives you somewhere to go next when you are nervous.',
      ],
      leet: { pose: 'idle', says: 'Seven moves, always in the same order. Learn them once and every prompt feels smaller.' },
      scene: {
        structures: [moves()],
        caption: 'Seven moves, in this order',
        leet: { at: 'moves/trade' },
      },
    },
    {
      kind: 'concept',
      title: 'The jump to the deep dive',
      body: [
        'The common mistake is to hear "Kanban board" and start with drag and drop libraries or database tables. It feels productive, but you are solving a problem nobody has defined yet.',
        'By the time you come up for air, half the round is gone and the interviewer still does not know what you are building.',
      ],
      quiz: {
        question: 'The prompt is "Design a Kanban board". What is the best first move?',
        options: [
          'Draw the database tables for boards, columns and cards.',
          'Ask how big boards get, and whether teammates see changes live.',
          'Pick a drag and drop library and explain how it works.',
        ],
        answer: 1,
        explain: 'Scale and live updates change the whole design. Tables and libraries are answers, and you cannot choose them well before you know the question.',
      },
      scene: {
        structures: [moves({ ask: 'muted', needs: 'muted', data: 'muted', api: 'muted', view: 'muted', deep: 'bad', trade: 'muted' }), minutes(SKEWED, { 5: 'bad' })],
        caption: 'Most of the time vanishes into one corner',
        leet: { pose: 'oops', at: 'min/deep' },
      },
    },
    {
      kind: 'concept',
      title: 'Seven moves, always in order',
      body: [
        '**Ask** what is in scope. **Need**: write the requirements and numbers. **Data**: the shapes. **API**: how the client talks to the server. **View**: components and state. **Deep**: one hard part. **Why**: the trade-offs you chose.',
        'Each move narrows the problem for the next. Keep an eye on the clock: roughly three minutes to clarify, ten on the deep dive.',
      ],
      scene: {
        structures: [moves({ ask: 'active', needs: 'active', data: 'active', api: 'active', view: 'active', deep: 'active', trade: 'active' }), minutes(BALANCED)],
        flows: [{ from: 'moves/ask', to: 'moves/trade', tone: 'active' }],
        caption: 'A rough budget for forty minutes',
        leet: { at: 'min/trade' },
      },
    },
    {
      kind: 'concept',
      title: 'Ask, then pin down needs',
      body: [
        'For the Kanban board, ask: how many columns and cards? Do teammates see moves live? Does it work offline? Then say the answers back as numbers and a short out-of-scope list.',
        'Now every later choice has something to point at: "with 2,000 cards, I would measure before virtualising".',
      ],
      scene: {
        structures: [moves({ ask: 'good', needs: 'active' }), needs({ cols: 'active', cards: 'active', live: 'active', offl: 'muted' })],
        caption: 'Numbers you can design against',
        leet: { at: 'needs/card' },
      },
    },
    {
      kind: 'concept',
      title: 'Data: store each thing once',
      body: [
        'Keep cards in one map by id, and let each column hold an ordered list of card ids. A card exists in exactly one place.',
        'Moving a card now edits two short lists and never touches the card, so little has to re-render and little has to be sent.',
      ],
      quiz: {
        question: 'A card moves from Todo to Done. What changes in the normalised model?',
        options: [
          'The card is deleted and created again in Done.',
          'Two ordered id lists change: one loses the id, the other gains it.',
          'Every card in both columns gets a new position number.',
        ],
        answer: 1,
        explain: 'Cards are stored once by id. A move only edits the lists of ids in the two columns, so the card itself and the other cards stay untouched.',
      },
      scene: {
        structures: [model({ todo: 'compare', doing: 'compare', c2: 'active' })],
        vars: [{ name: 'move', value: 'c2 to Done' }],
        caption: 'Cards once, order in the columns',
        leet: { at: 'model/c2' },
      },
    },
    {
      kind: 'concept',
      title: 'API, components and state',
      body: [
        'A drop sends one call: card, target column, and the card it sits after. The store applies it at once, so the UI feels instant, then the server confirms.',
        'Components mirror the data: Board, Column, Card. Each Column subscribes only to its own id list, so a move re-renders two columns and nothing else.',
      ],
      scene: {
        structures: [system({ ui: 'active', store: 'active' }, 'active')],
        vars: [{ name: 'call', value: 'move c2' }],
        caption: 'Apply locally first, confirm after',
        leet: { at: 'sys/store' },
      },
    },
    {
      kind: 'concept',
      title: 'One deep dive, then trade-offs',
      body: [
        'Pick the hardest part and go deep. Here it is sync: other viewers get the move through a socket, and if two people move one card the server order wins.',
        'Close by saying what you chose and gave up: refetch on reconnect is simpler than replaying events, and fine at this size.',
      ],
      leet: { pose: 'hint', says: 'Say the trade-off out loud. "I chose X over Y because Z" is what they score.' },
      scene: {
        structures: [
          system({ ui: 'visited', store: 'good', api: 'good', db: 'visited', ws: 'active' }, 'good'),
          {
            kind: 'hashmap',
            id: 'choices',
            label: 'trade-offs',
            entries: [
              { key: 'sync', value: 'WS', tone: 'good' },
              { key: 'order', value: 'srv', tone: 'good' },
              { key: 'redo', value: 'GET', tone: 'good' },
            ],
          },
        ],
        caption: 'Name the choice, then the cost',
        leet: { at: 'choices/sync' },
      },
    },
    {
      kind: 'challenge',
      title: 'Run it on a status board',
      body: [
        'Your prompt: a team status board where everyone sees each other\'s status live. Fill in one note box per move, watch the timer, then check yourself against the list.',
      ],
      leet: { pose: 'hint', says: 'Start the timer and say it out loud. The order matters more than the details.' },
    },
    {
      kind: 'recap',
      title: 'Recap',
      body: ['A design round is a short, ordered conversation. The order keeps you calm and lets the interviewer follow you.'],
      takeaways: [
        'Ask first: scale, live updates and offline shape everything after.',
        'Seven moves: ask, needs, data, API, view, deep dive, trade-offs.',
        'Store each thing once and keep order separate from content.',
        'Go deep on one hard part instead of skimming five.',
        'Finish by naming a trade-off and what it cost you.',
      ],
      scene: {
        structures: [moves({ ask: 'good', needs: 'good', data: 'good', api: 'good', view: 'good', deep: 'good', trade: 'good' }), minutes(BALANCED, { 0: 'good', 1: 'good', 2: 'good', 3: 'good', 4: 'good', 5: 'good', 6: 'good' })],
        caption: 'Seven moves, forty minutes',
        leet: { at: 'min/trade' },
      },
    },
  ],

  workspace: {
    kind: 'design',
    timeBox: 40,
    sections: [
      { title: 'Clarify and requirements', prompt: 'Questions you would ask, what is in and out of scope, and the numbers you design for.' },
      { title: 'Data model', prompt: 'The shape of a person, a status and a team, and how updates are stored.' },
      { title: 'API', prompt: 'How the client reads the board, changes a status and hears about other people\'s changes.' },
      { title: 'Components and state', prompt: 'The component tree, where state lives, and what re-renders when one status changes.' },
      { title: 'Deep dive: live updates', prompt: 'Pick the hardest part and go deep: delivery, ordering, reconnecting and conflicts.' },
      { title: 'Trade-offs', prompt: 'Two choices you made, what each cost, and what you would build next.' },
    ],
    rubric: [
      {
        title: 'Clarify',
        points: [
          'Asked about team size, how fast changes must appear, and whether it works offline',
          'Stated what is out of scope and the numbers you design for',
        ],
      },
      {
        title: 'Data and API',
        points: [
          'People stored once by id, with the latest status and a timestamp',
          'A call that changes only the current user\'s own status',
          'A way to receive other people\'s changes (socket or server sent events), and a full fetch on load',
        ],
      },
      {
        title: 'Components and state',
        points: [
          'A clear tree such as Board, PersonCard and StatusPicker',
          'A status change re-renders one card, not the whole board',
          'The user\'s own change shows at once, with rollback on failure',
        ],
      },
      {
        title: 'Deep dive',
        points: [
          'Covered reconnecting, for example refetch and resubscribe',
          'Said what happens when updates arrive out of order',
        ],
      },
      {
        title: 'Judgement',
        points: [
          'Named at least one trade-off aloud and the reason for it',
          'Included keyboard and screen reader use, such as a live region for changes',
          'Kept to the order and the clock, with one deep dive',
        ],
      },
    ],
    modelAnswer: [
      '**Clarify.** I would ask how big a team gets, how quickly a change must appear, and whether it works offline. I will assume up to 50 people per team, changes visible within two seconds, online only. Out of scope: history, notifications and permissions beyond "you edit your own status".',
      '**Data.** `people` is a map from id to `{ id, name, status, note, updatedAt }`, and a team holds an ordered list of person ids. A status change edits one person record. The server keeps the latest value per person, and the `updatedAt` time breaks ties.',
      '**API.** `GET /teams/:id/board` returns everyone for the first paint. `PUT /me/status` sends `{ status, note }` and returns the saved record. A socket on the team pushes `person.updated` events with the new record, so the client never polls.',
      '**Components and state.** `Board` renders a `PersonCard` for each id. The store holds people by id and each card subscribes to its own record, so one change re-renders one card. The status picker is a labelled radio group, so it works with a keyboard.',
      '**Deep dive: live updates.** My own change is applied at once and rolled back with a message if the call fails. Events from others carry `updatedAt`, and the store ignores any older than what it holds, which makes out-of-order delivery harmless. If the socket drops, the client reconnects with backoff and refetches the board, then resubscribes.',
      '**Accessibility.** Changes by teammates are announced politely through a live region, for example "Priya is now blocked", and batched if several arrive together so the screen reader is not flooded.',
      '**Trade-offs.** I chose refetch on reconnect over replaying missed events: simpler, and the payload is small at 50 people. I chose last write wins by timestamp over merging, because a status is a single value. If teams grew to thousands I would add paging and subscribe only to visible cards.',
    ],
    followUps: [
      'Two devices of the same person set different statuses a second apart. Which wins and why?',
      'The team grows to 5,000 people. What changes in your design?',
      'How would you show that someone has gone offline without updating their status?',
      'How would you test the live updates in the browser?',
    ],
  },
};

export default lesson;
