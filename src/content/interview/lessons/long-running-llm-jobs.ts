// Interview lesson, design workspace (SPEC 10). Reliable long-running LLM jobs, vendor neutral.
// Copy rules: our own words and scenarios, no company or product names. No em or en dashes anywhere
// in the file, comments included.
// Scenes: a pipeline graph (SRC, Q, WKR, LLM, DB, DLQ, OUT, EVAL) drawn by `pipe`, plus small
// arrays, a hash map and a queue for batches, checkpoints, backoff and limits. Six batches stand in
// for the 200 batches of the real job. The recap has no `complexity` (optional for design lessons).
import type { ArrayStructure, GraphStructure, HashMapStructure, QueueStructure, Tone } from '../../schema';
import type { InterviewLesson } from '../../interview-schema';

type N = 'src' | 'q' | 'wkr' | 'llm' | 'db' | 'dlq' | 'out' | 'chk';
const POS: Record<N, [number, number]> = {
  src: [0, 0],
  q: [1, 0],
  wkr: [2, 0],
  llm: [3, 0],
  dlq: [1, 1],
  db: [2, 1],
  out: [3, 1],
  chk: [3, 2],
};
const LABEL: Record<N, string> = { src: 'SRC', q: 'Q', wkr: 'WKR', llm: 'LLM', db: 'DB', dlq: 'DLQ', out: 'OUT', chk: 'EVAL' };
const EDGES: [N, N][] = [
  ['src', 'q'],
  ['q', 'wkr'],
  ['wkr', 'llm'],
  ['wkr', 'db'],
  ['wkr', 'dlq'],
  ['db', 'out'],
  ['out', 'chk'],
];

/** The job as a pipeline. Only the shown nodes are drawn; an edge is drawn when both ends are. */
const pipe = (show: N[], tones: Partial<Record<N, Tone>> = {}, edgeTones: Partial<Record<string, Tone>> = {}): GraphStructure => ({
  kind: 'graph',
  id: 'pipe',
  directed: true,
  nodes: show.map((n) => ({ id: n, value: LABEL[n], at: POS[n], tone: tones[n] })),
  edges: EDGES.filter(([a, b]) => show.includes(a) && show.includes(b)).map(([a, b]) => ({ from: a, to: b, tone: edgeTones[`${a}>${b}`] })),
});

/** The one big call: every ticket in one run, one result at the end. */
const naive = (tones: Partial<Record<'src' | 'llm' | 'out', Tone>>): GraphStructure => ({
  kind: 'graph',
  id: 'pipe',
  directed: true,
  nodes: [
    { id: 'src', value: 'SRC', at: [0, 0], tone: tones.src },
    { id: 'llm', value: 'LLM', at: [1, 0], tone: tones.llm },
    { id: 'out', value: 'OUT', at: [2, 0], tone: tones.out },
  ],
  edges: [
    { from: 'src', to: 'llm', tone: tones.llm === 'bad' ? 'bad' : undefined },
    { from: 'llm', to: 'out' },
  ],
});

/** Six batches (stand-ins for 200). `tones` is by batch index. */
const batches = (tones: Partial<Record<number, Tone>>, pointer?: number): ArrayStructure => ({
  kind: 'array',
  id: 'batches',
  label: 'batches',
  indices: false,
  cells: [1, 2, 3, 4, 5, 6].map((n, i) => ({ id: `b${n}`, value: `b${n}`, tone: tones[i] })),
  pointers: pointer === undefined ? undefined : [{ id: 'next', at: pointer }],
});

const saved = (ids: number[]): HashMapStructure => ({
  kind: 'hashmap',
  id: 'saved',
  label: 'checkpoints',
  entries: ids.map((n) => ({ key: `b${n}`, value: 'ok', tone: 'good' as Tone })),
});

const lesson: InterviewLesson = {
  kind: 'lesson',
  slug: 'long-running-llm-jobs',
  title: 'Reliable long-running LLM jobs',
  module: 'ai-engineering',
  topic: 'Batch LLM pipelines',
  difficulty: 'medium',
  minutes: 18,
  youllLearn: [
    'Why one giant loop of model calls is fragile',
    'How batches, checkpoints and idempotent steps let a job resume',
    'What to retry, what to set aside, and how to stay inside limits',
    'How to check the output of thousands of calls',
  ],

  problem: {
    statement: [
      'A support team has 10,000 tickets from last quarter. Each one needs a short summary and a category by 8am tomorrow, produced by calls to a language model.',
      'A call takes a few seconds, now and then it times out, and the provider only allows so many requests per minute. Nobody will be watching overnight. Design the job so it finishes, survives the failures that are certain to happen, and produces results you can trust.',
    ],
    examples: [],
    constraints: [
      '10,000 tickets, about 400 tokens each',
      'Finished by 8am, with no one watching overnight',
      'A fixed spending budget and a provider rate limit',
      'Roughly 1 call in 50 fails or times out',
    ],
  },

  steps: [
    {
      kind: 'concept',
      title: 'The overnight job',
      body: [
        'Support has 10,000 tickets and wants each one summarised and tagged by morning. Every summary is a model call that takes a few seconds, and some will time out or be refused because the provider is busy.',
        'This is a long-running job. It has to survive failures that are certain to happen.',
      ],
      leet: { pose: 'idle', says: 'Ten thousand calls means some will fail. The design is about what happens next.' },
      scene: {
        structures: [pipe(['src', 'q', 'wkr', 'llm'])],
        vars: [{ name: 'tickets', value: 10000 }],
        caption: 'Tickets in, summaries out, by 8am',
        leet: { at: 'pipe/wkr' },
      },
    },
    {
      kind: 'concept',
      title: 'One giant loop',
      body: [
        'The first idea is one script: read every ticket, call the model, write a big file at the end. It works on ten tickets.',
        'At ticket 9,000 a timeout kills the script. Nothing was saved along the way, so six hours of work and spend are gone and the night starts over.',
      ],
      quiz: {
        question: 'The single script crashes at ticket 9,000 of 10,000. What survives?',
        options: ['The 9,000 finished summaries', 'Nothing, because results were only written at the end', 'The last batch only'],
        answer: 1,
        explain: 'The script held every result in memory and wrote once at the end, so a crash loses all of it. Saving progress as you go is the fix.',
      },
      scene: {
        structures: [naive({ src: 'idle', llm: 'bad', out: 'muted' })],
        vars: [
          { name: 'done', value: 9000, tone: 'bad' },
          { name: 'saved', value: 0, tone: 'bad' },
        ],
        caption: 'One crash loses the whole night',
        leet: { pose: 'oops', at: 'pipe/llm' },
      },
    },
    {
      kind: 'concept',
      title: 'Chunk it, save as you go',
      body: [
        'Cut the work into small batches, say 50 tickets each, and record each batch as finished the moment it is done. A queue hands batches to workers, and a checkpoint store remembers what is complete.',
        'Now the unit of failure is one batch, not the night. Six batches stand in for the real 200.',
      ],
      leet: { pose: 'hint', says: 'Save progress after every batch. A crash then costs one batch, not the whole night.' },
      scene: {
        structures: [
          pipe(['src', 'q', 'wkr', 'db'], { wkr: 'active', db: 'good' }),
          batches({ 0: 'visited', 1: 'visited', 2: 'visited', 3: 'active' }, 3),
        ],
        caption: 'Three batches saved, the fourth running',
        leet: { at: 'pipe/wkr' },
      },
    },
    {
      kind: 'concept',
      title: 'Safe to run twice',
      body: [
        'After a crash the job restarts and reads the checkpoints. Batches 1 to 3 are skipped and batch 4 runs again.',
        'A worker can die after finishing but before saving, so every step must be idempotent: store each result under its batch id, so a second run overwrites the first instead of adding a duplicate.',
      ],
      quiz: {
        question: 'A worker finishes batch 4 but crashes before recording the checkpoint. What makes the rerun safe?',
        options: ['Results are keyed by batch id, so rerunning overwrites the same entry', 'A lock that stops batch 4 ever running twice', 'Never restarting the job'],
        answer: 0,
        explain: 'You cannot guarantee a step runs only once, but you can make running it twice harmless. Writing under a stable key means the second run just replaces the first.',
      },
      scene: {
        structures: [batches({ 0: 'visited', 1: 'visited', 2: 'visited', 3: 'active' }, 3), saved([1, 2, 3])],
        caption: 'A restart skips what is saved',
        leet: { at: 'batches/b4' },
      },
    },
    {
      kind: 'concept',
      title: 'Retry, but politely',
      body: [
        'Many failures are temporary: timeouts, rate limit replies, server errors. Retry those with a growing wait of 1, 2, 4, then 8 seconds, plus a little random jitter so workers do not all retry together.',
        'Never retry a request that is simply wrong, such as one that is too long. It will fail the same way every time.',
      ],
      quiz: {
        question: 'Which failure is worth retrying?',
        options: ['A request rejected because the ticket is too long for the model', 'A call that timed out after 30 seconds', 'A request with a missing field'],
        answer: 1,
        explain: 'A timeout is temporary, so waiting and trying again often works. The other two are errors in the request itself and will fail identically on every attempt.',
      },
      scene: {
        structures: [
          {
            kind: 'array',
            id: 'waits',
            label: 'wait before each try',
            variant: 'bars',
            indices: false,
            cells: [
              { id: 't1', value: 1, sub: 'try 1', tone: 'visited' },
              { id: 't2', value: 2, sub: 'try 2', tone: 'visited' },
              { id: 't3', value: 4, sub: 'try 3', tone: 'active' },
              { id: 't4', value: 8, sub: 'try 4' },
            ],
          },
        ],
        vars: [
          { name: 'attempt', value: 3 },
          { name: 'status', value: 'timeout', tone: 'bad' },
        ],
        caption: 'The wait doubles on each try',
        leet: { at: 'waits/t3' },
      },
    },
    {
      kind: 'concept',
      title: 'Dead letters',
      body: [
        'Some batches will keep failing. After a set number of attempts, move the batch to a dead letter queue with the error attached, and carry on.',
        'The night still finishes. A person, or a later job with a fix, deals with the few that were set aside.',
      ],
      leet: { pose: 'hint', says: 'One stubborn batch must never block the other 199.' },
      scene: {
        structures: [
          pipe(['q', 'wkr', 'llm', 'dlq'], { wkr: 'active', dlq: 'bad' }, { 'wkr>dlq': 'bad' }),
          { kind: 'queue', id: 'dead', label: 'dead letters', items: [{ id: 'b5', value: 'b5', sub: 'tried 4', tone: 'bad' }] } as QueueStructure,
        ],
        vars: [{ name: 'attempts', value: 4, tone: 'bad' }],
        caption: 'After four tries, set it aside',
        leet: { at: 'pipe/wkr' },
      },
    },
    {
      kind: 'concept',
      title: 'Rate limits and cost',
      body: [
        'The provider caps requests per minute, and every call costs money. Put one shared limiter in front of all workers so together they stay under the cap, and set a spending limit that pauses the job when it is reached.',
        'Small batches also keep a retry cheap.',
      ],
      scene: {
        structures: [
          {
            kind: 'array',
            id: 'rate',
            label: 'calls per minute',
            variant: 'bars',
            indices: false,
            cells: [4, 8, 10, 10, 10, 10].map((v, i) => ({ id: `m${i + 1}`, value: v, tone: (i === 2 ? 'active' : i < 2 ? 'visited' : undefined) as Tone | undefined })),
          },
        ],
        vars: [
          { name: 'limit', value: 10 },
          { name: 'spend', value: '$12 of $50' },
        ],
        caption: 'Workers share one limiter',
        leet: { at: 'rate/m3' },
      },
    },
    {
      kind: 'concept',
      title: 'Check what came out',
      body: [
        'Finished is not the same as good. Validate each result against the shape you expect, count that every ticket is either summarised or in the dead letters, and read a small random sample by eye.',
        'A weak prompt fails quietly across all 10,000, so this is the only step that catches it.',
      ],
      scene: {
        structures: [
          pipe(['db', 'out', 'chk'], { chk: 'active' }),
          {
            kind: 'array',
            id: 'results',
            label: 'results',
            indices: false,
            cells: [
              { id: 'b1', value: 'b1', tone: 'visited' },
              { id: 'b2', value: 'b2', tone: 'visited' },
              { id: 'b3', value: 'b3', tone: 'bad' },
              { id: 'b4', value: 'b4', tone: 'visited' },
              { id: 'b5', value: 'b5', tone: 'compare' },
              { id: 'b6', value: 'b6', tone: 'visited' },
            ],
          },
        ],
        vars: [
          { name: 'in', value: 6 },
          { name: 'out', value: 5 },
        ],
        caption: 'One failed the check, one sampled',
        leet: { at: 'results/b3' },
      },
    },
    {
      kind: 'challenge',
      title: 'Plan the overnight job',
      body: [
        'Plan the job on paper against the timer: numbers, batching, checkpoints, retries, limits and checks. Then score yourself and read the model answer.',
      ],
      leet: { pose: 'hint', says: 'Start with the arithmetic: calls, seconds each, workers. It tells you if the night is enough.' },
    },
    {
      kind: 'recap',
      title: 'Recap',
      body: ['A long-running LLM job is a normal queue and worker system with failure built in from the start.'],
      takeaways: [
        'Split into **batches** and save a **checkpoint** after each, so a crash costs one batch.',
        'Make every step **idempotent**: results keyed by batch id, so rerunning is harmless.',
        '**Retry** temporary errors with backoff and jitter, and send hopeless batches to a **dead letter queue**.',
        'Share one **rate limiter** and a spending cap across workers.',
        '**Validate**, count and sample the output before anyone trusts it.',
      ],
      scene: {
        structures: [pipe(['src', 'q', 'wkr', 'llm', 'db', 'dlq', 'out', 'chk'], { src: 'good', q: 'good', wkr: 'good', llm: 'good', db: 'good', dlq: 'good', out: 'good', chk: 'good' })],
        vars: [{ name: 'unaccounted', value: 0, tone: 'good' }],
        caption: 'Every ticket accounted for by morning',
        leet: { at: 'pipe/chk' },
      },
    },
  ],

  workspace: {
    kind: 'design',
    timeBox: 40,
    sections: [
      { title: 'Requirements and numbers', prompt: 'The output, the deadline, the budget and the provider limit. Work out calls and time before you design anything.' },
      { title: 'Pipeline and chunking', prompt: 'Where tickets come from, how they are batched, and how the queue and workers fit together.' },
      { title: 'Checkpoints and resume', prompt: 'What is saved after each batch, how a restart knows where to continue, and why a rerun is safe.' },
      { title: 'Failures and retries', prompt: 'Which errors you retry, the backoff, the attempt limit, and where hopeless batches go.' },
      { title: 'Limits and cost', prompt: 'The shared rate limiter, how many workers, the spending cap and what the job does when it hits it.' },
      { title: 'Checking the output', prompt: 'Validating each result, completeness counts, a human sample, and what the morning report says.' },
    ],
    rubric: [
      {
        title: 'Scope and numbers',
        points: [
          'Did the arithmetic: calls, seconds per call, workers needed against the deadline',
          'Asked about the budget, the rate limit and what a good summary looks like',
          'Stated what is out of scope, such as live tickets arriving during the run',
        ],
      },
      {
        title: 'Pipeline and resume',
        points: [
          'Split the work into batches taken from a queue by several workers',
          'Saved a checkpoint per batch in a durable store, not in worker memory',
          'Made steps idempotent, with results written under a stable key',
          'A restart reads the checkpoints and skips finished batches',
        ],
      },
      {
        title: 'Failure handling',
        points: [
          'Retried only temporary errors, with exponential backoff and jitter',
          'Set a maximum number of attempts and a timeout per call',
          'Sent repeated failures to a dead letter queue with the error, and carried on',
          'Alerted a person if the dead letters grow past a threshold',
        ],
      },
      {
        title: 'Limits and cost',
        points: [
          'One shared rate limiter across all workers, not one per worker',
          'A spending cap that pauses the job, with the cost estimated up front',
          'Sized concurrency so the job finishes before 8am with room to spare',
        ],
      },
      {
        title: 'Quality of output',
        points: [
          'Validated each result against an expected shape before saving it',
          'Reconciled counts: summarised plus dead letters equals tickets in',
          'Sampled results for human review, and tried the prompt on a small set first',
        ],
      },
    ],
    modelAnswer: [
      '**Requirements and numbers.** The output is a summary and a category per ticket, in a table support can read. 10,000 calls at about 4 seconds each is roughly 11 hours on one worker, so I need parallelism. With 8 workers it is about 1.5 hours. If the provider allows 300 requests a minute, the floor is about 35 minutes, so 8 workers sit well under the cap and the night has plenty of room for retries.',
      '**Pipeline and chunking.** A loader writes 200 batches of 50 tickets to a queue. Workers pull a batch, call the model for each ticket, and write the results. A batch is the unit I retry, small enough that redoing it is cheap.',
      '**Checkpoints and resume.** After each batch the worker writes its results to a database keyed by ticket id, then marks the batch done. If the job dies, a restart lists the batches not marked done and requeues them. A worker can crash between writing and marking, so a batch may run twice. That is safe because results are keyed by ticket id and the second run overwrites the first.',
      '**Failures and retries.** I retry timeouts, rate limit replies and server errors up to four times, waiting 1, 2, 4 then 8 seconds with random jitter. Bad requests, such as a ticket too long for the model, are not retried: I truncate once or fail them straight away. A batch that fails four times goes to a dead letter queue with its error, and the job moves on. If more than ten batches end up there, someone is alerted.',
      '**Limits and cost.** All workers take a token from one shared limiter, set a little under the provider cap. I estimate cost from the average token count before starting and set a hard spending cap that pauses the queue rather than killing the job, so it can resume once approved.',
      '**Checking the output.** Each result must parse into the expected fields, with a category from the allowed list. I reconcile at the end: summarised plus dead lettered equals 10,000. Before the real run I try the prompt on 100 tickets and read them. In the morning, a report shows counts, cost, dead letters, and a random sample of 30 summaries for a person to review.',
    ],
    followUps: [
      'The provider has an outage for two hours in the middle of the night. What does your job do?',
      'Support now wants new tickets summarised as they arrive. What changes?',
      'You discover at 6am that the prompt produced poor categories. How do you rerun cheaply?',
      'How would you stop one huge ticket from blocking a worker for minutes?',
      'How do you know the summaries are actually good, and not just well formed?',
    ],
  },
};

export default lesson;
