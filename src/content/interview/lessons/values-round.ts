// Interview lesson, story workspace (SPEC 10). How values rounds differ and how to prepare.
// Copy rules: our own words and scenarios. This lesson teaches a method and never names a company or
// quotes any company's values. Examples use fictional people and a fictional company. No em or en
// dashes anywhere in the file, comments included.
// Scenes: graphs of interviewers, values and stories (V1 to V3 are values, S1 to S4 are stories).
// It does not repeat the STAR material of star-stories. The recap has no `complexity`.
import type { GraphStructure, Tone } from '../../schema';
import type { InterviewLesson } from '../../interview-schema';

/** Values across the top, four stories below. Each story points at the values it can serve. */
const MAP: [string, string][] = [
  ['s1', 'v1'],
  ['s1', 'v2'],
  ['s2', 'v1'],
  ['s3', 'v2'],
  ['s3', 'v3'],
  ['s4', 'v3'],
];
const matrix = (tones: Partial<Record<string, Tone>> = {}, edgeTones: Partial<Record<string, Tone>> = {}, only?: string[]): GraphStructure => {
  const nodes = [
    { id: 'v1', value: 'V1', at: [0, 0] as [number, number] },
    { id: 'v2', value: 'V2', at: [1, 0] as [number, number] },
    { id: 'v3', value: 'V3', at: [3, 0] as [number, number] },
    { id: 's2', value: 'S2', at: [0, 1] as [number, number] },
    { id: 's1', value: 'S1', at: [1, 1] as [number, number] },
    { id: 's3', value: 'S3', at: [2, 1] as [number, number] },
    { id: 's4', value: 'S4', at: [3, 1] as [number, number] },
  ];
  return {
    kind: 'graph',
    id: 'map',
    directed: true,
    nodes: nodes.map((n) => ({ ...n, tone: tones[n.id] })),
    edges: MAP.filter(([a, b]) => !only || only.includes(`${a}>${b}`)).map(([a, b]) => ({ from: a, to: b, tone: edgeTones[`${a}>${b}`] })),
  };
};

const lesson: InterviewLesson = {
  kind: 'lesson',
  slug: 'values-round',
  title: 'The values round',
  module: 'behavioural',
  topic: 'Values rounds',
  difficulty: 'easy',
  minutes: 14,
  youllLearn: [
    'How a values round is scored, and why it differs from a technical one',
    'How to turn published values into behaviours you can match to stories',
    'How to keep two stories ready per value and tell each from the right angle',
    'How to speak plainly for an interviewer who is not an engineer',
  ],

  problem: {
    statement: [
      'A recruiter writes: your final round is a values interview with three people, one of them from the design team. It covers the values the company publishes on its careers page, and you have a week to prepare.',
      'You already know how to tell a single story. Start with one published value: turn it into behaviours, then prepare two real stories for it, each told from the angle that value needs, in words an interviewer outside engineering can follow. Then do the same for the next value.',
    ],
    examples: [],
    constraints: [
      'Three interviewers, each listening for one or two values',
      'About 45 minutes in total, so little time to warm up',
      'Your stories must be real and able to survive follow-up questions',
    ],
  },

  steps: [
    {
      kind: 'concept',
      title: 'How a values round differs',
      body: [
        'A technical round tests what you can do. A values round tests how you work and decide. Interviewers get a scorecard of the company\'s stated values and must find evidence for each.',
        'Often each interviewer owns one value and does not see the others\' notes. Your answers are scored against what that one person listens for.',
      ],
      leet: { pose: 'idle', says: 'No code to run here. The test is whether your stories prove the values.' },
      scene: {
        structures: [
          {
            kind: 'graph',
            id: 'round',
            directed: true,
            nodes: [
              { id: 'i1', value: 'I1', at: [0, 0] },
              { id: 'i2', value: 'I2', at: [1, 0] },
              { id: 'i3', value: 'I3', at: [2, 0] },
              { id: 'v1', value: 'V1', at: [0, 1] },
              { id: 'v2', value: 'V2', at: [1, 1] },
              { id: 'v3', value: 'V3', at: [2, 1] },
            ],
            edges: [
              { from: 'i1', to: 'v1' },
              { from: 'i2', to: 'v2' },
              { from: 'i3', to: 'v3' },
            ],
          },
        ],
        caption: 'Each interviewer listens for one value',
        leet: { at: 'round/v2' },
      },
    },
    {
      kind: 'concept',
      title: 'Reciting the value fails',
      body: [
        'The usual mistake is to say the value back: "I care deeply about quality" or "I am a real team player". Every candidate says it, and a scorecard has no box for a claim.',
        'Interviewers need an event: a moment where the value changed what you did, ideally at some cost to you.',
      ],
      scene: {
        structures: [
          {
            kind: 'graph',
            id: 'claim',
            directed: true,
            nodes: [
              { id: 'say', value: 'SAY', at: [0, 0], tone: 'bad' },
              { id: 'v1', value: 'V1', at: [1, 0] },
              { id: 'proof', value: 'DID', at: [2, 0], tone: 'muted' },
            ],
            edges: [
              { from: 'say', to: 'v1', tone: 'bad' },
              { from: 'proof', to: 'v1', tone: 'muted' },
            ],
          },
        ],
        vars: [{ name: 'evidence', value: 0, tone: 'bad' }],
        caption: 'A claim with no event behind it',
        leet: { pose: 'oops', at: 'claim/say' },
      },
    },
    {
      kind: 'concept',
      title: 'Turn values into behaviours',
      body: [
        'Before the interview, find the values the company states: the careers page, the job ad, anything the recruiter sent. For each one, write what a person who really lived it would do on an ordinary Tuesday.',
        'Behaviours are easy to match to your own stories. Abstract words are not.',
      ],
      scene: {
        structures: [
          {
            kind: 'tree',
            id: 'value',
            root: 'v1',
            nodes: [
              { id: 'v1', value: 'V1', left: 'b1', right: 'b2', tone: 'active' },
              { id: 'b1', value: 'DO1', tone: 'good' },
              { id: 'b2', value: 'DO2', tone: 'good' },
            ],
          },
        ],
        caption: 'One value, two things someone does',
        leet: { at: 'value/v1' },
      },
    },
    {
      kind: 'concept',
      title: 'Two stories per value',
      body: [
        'Make a grid: values down one side, your stories across. Aim for two stories per value, so you have a spare if the first was already used or the probing goes badly.',
        'One story can serve two values, so a bank of four or five stories covers most scorecards.',
      ],
      leet: { pose: 'hint', says: 'Four good stories can cover three values twice. You do not need a dozen.' },
      scene: {
        structures: [
          matrix(
            { v1: 'good', v2: 'good', v3: 'good', s1: 'good', s2: 'good', s3: 'good', s4: 'good' },
            { 's1>v1': 'good', 's1>v2': 'good', 's2>v1': 'good', 's3>v2': 'good', 's3>v3': 'good', 's4>v3': 'good' },
          ),
        ],
        caption: 'Every value has two stories',
        leet: { at: 'map/s1' },
      },
    },
    {
      kind: 'concept',
      title: 'Lead with the matching steps',
      body: [
        'The same story shows different values depending on what you stress. Say story S1 is a late night outage. Asked about V1, ownership, lead with how you took the pager and stayed until it was fixed.',
        'Trim everything that does not serve the value being asked about.',
      ],
      scene: {
        structures: [
          matrix(
            { s1: 'active', v1: 'compare', v2: 'muted', v3: 'muted', s2: 'muted', s3: 'muted', s4: 'muted' },
            { 's1>v1': 'compare' },
            ['s1>v1', 's1>v2'],
          ),
        ],
        vars: [{ name: 'asked', value: 'V1', tone: 'compare' }],
        caption: 'Asked about V1, lead with the pager',
        leet: { at: 'map/s1' },
      },
    },
    {
      kind: 'concept',
      title: 'Same story, other angle',
      body: [
        'Now the question is about V2, care for the people who use the product. Same outage, different emphasis: lead with the message you wrote to customers while it was still down, and how you checked it was kind and clear.',
        'You are not changing the facts, only which ones come first.',
      ],
      scene: {
        structures: [
          matrix(
            { s1: 'active', v2: 'compare', v1: 'muted', v3: 'muted', s2: 'muted', s3: 'muted', s4: 'muted' },
            { 's1>v2': 'compare' },
            ['s1>v1', 's1>v2'],
          ),
        ],
        vars: [{ name: 'asked', value: 'V2', tone: 'compare' }],
        caption: 'Asked about V2, lead with the message',
        leet: { at: 'map/s1' },
      },
    },
    {
      kind: 'concept',
      title: 'Speak plainly',
      body: [
        'Your interviewer may be a designer, a recruiter or a manager from another team. Tell the story for a smart outsider and swap jargon for what it meant to people.',
        'Not "the cache went stale" but "customers saw yesterday\'s prices". If someone outside tech could not repeat it back, simplify it.',
      ],
      quiz: {
        question: 'Which line of the same story would a non-engineer interviewer score best?',
        options: [
          'I rolled back the migration because the schema change locked the table.',
          'I undid the update because it froze the order page for our customers.',
          'I fixed it.',
        ],
        answer: 1,
        explain: 'It says what happened to real people, in words anyone can repeat back. The first needs engineering knowledge, and the last gives the interviewer nothing to score.',
      },
      scene: {
        structures: [
          {
            kind: 'hashmap',
            id: 'words',
            label: 'plain words',
            entries: [
              { key: 'p99', value: 'slow', tone: 'active' },
              { key: 'API', value: 'link', tone: 'active' },
              { key: 'prod', value: 'live', tone: 'active' },
              { key: 'repo', value: 'code', tone: 'active' },
            ],
          },
        ],
        caption: 'Say what it meant, not the term',
        leet: { at: 'words/p99' },
      },
    },
    {
      kind: 'concept',
      title: 'Expect the follow-ups',
      body: [
        'A values answer rarely ends where you stop. Expect a chain of probes: why did you decide that, who disagreed, what would you do differently.',
        'Real events survive probing and rehearsed claims fall apart. Know the details behind each story, including the parts that went badly.',
      ],
      leet: { pose: 'hint', says: 'Probing is not a trap. Honest detail, including what went wrong, scores well.' },
      scene: {
        structures: [
          {
            kind: 'linkedList',
            id: 'probes',
            label: 'the follow-ups',
            nodes: [
              { id: 'ask', value: 'ASK', tone: 'visited' },
              { id: 'why', value: 'WHY', tone: 'active' },
              { id: 'who', value: 'WHO' },
              { id: 'next', value: 'NEXT' },
            ],
            pointers: [{ id: 'now', at: 'why' }],
          },
        ],
        caption: 'Why, who disagreed, what next',
        leet: { at: 'probes/why' },
      },
    },
    {
      kind: 'challenge',
      title: 'Build your own pair',
      body: [
        'Pick a company you are interviewing with, take one value it publishes, and turn it into behaviours. Then draft two real stories for it in the workspace and check them against the list.',
      ],
      leet: { pose: 'hint', says: 'Write each story so a friend outside tech could retell it. Then trim.' },
    },
    {
      kind: 'recap',
      title: 'Recap',
      body: ['Preparing for a values round is a mapping job: published values on one side, your real stories on the other.'],
      takeaways: [
        'A values round is scored against a **scorecard**, often one value per interviewer.',
        'Turn each value into **behaviours**, then match real events to them.',
        'Keep **two stories** per value, and let one story serve two values.',
        'Lead with the steps that show the value asked, and keep the facts the same.',
        'Speak **plainly**, and know the details behind every story.',
      ],
      scene: {
        structures: [
          matrix(
            { v1: 'good', v2: 'good', v3: 'good', s1: 'good', s2: 'good', s3: 'good', s4: 'good' },
            { 's1>v1': 'good', 's1>v2': 'good', 's2>v1': 'good', 's3>v2': 'good', 's3>v3': 'good', 's4>v3': 'good' },
          ),
        ],
        vars: [{ name: 'covered', value: '3 of 3', tone: 'good' }],
        caption: 'Every value has stories ready',
        leet: { at: 'map/s3' },
      },
    },
  ],

  workspace: {
    kind: 'story',
    question: 'Pick one value this company publishes. Tell me about a time you showed it at work.',
    listensFor: [
      'A real event, not a description of your character',
      'What you personally did, and what it cost or changed',
      'Plain language that someone outside engineering can follow',
      'Honest detail when they probe, including what went badly',
    ],
    fields: [
      { title: 'The value', prompt: 'Write the value as the company publishes it, then what a person who lives it actually does, as behaviours.' },
      { title: 'Story one', prompt: 'A real event where you acted on it. Say what you did and what it cost or changed. Plain words.' },
      { title: 'Story two', prompt: 'A second, different event for the same value, so you have a spare.' },
      { title: 'Results', prompt: 'What came of each story, and what you learned or would change.' },
      { title: 'Plain words test', prompt: 'Rewrite the key step of story one so a friend outside tech could repeat it back.' },
    ],
    rubric: [
      'The value is turned into behaviours, not left as a slogan',
      'Both stories are real events with a time and a place',
      'The two stories are clearly different from each other',
      'Each story names at least one thing you personally did',
      'Someone outside tech could follow every step',
      'It is clear what the value cost you or changed',
      'Each story ends with a result or an honest lesson',
      'You can say which other value each story could also serve',
    ],
    example: [
      '*The value.* Orchardly, a meal planning app, publishes the value "say it plainly". To me that means telling people bad news early, in words they would use themselves, and not hiding behind jargon or good news that is only half true.',
      '*Story one.* Last autumn I found that our weekly shopping list email had been sending some people the wrong quantities for three weeks. I could have quietly fixed it in the next release. Instead I told my manager that afternoon, then wrote two sentences for the support team: what customers had seen, and what we were doing about it. Support used my wording almost exactly, and angry follow up emails stayed few.',
      '*Story two.* On another project I was asked whether a redesign would be ready by a launch date. I knew it would not be, and saying so in a room of senior people felt awkward. I said: "Not by that date. By the end of the month, and here is what I would cut to get a smaller version out on time." The product lead chose the smaller version.',
      '*Results.* Both times the news landed better early than it would have later. What I learned is that bad news is easy to hear when it comes with a plan.',
    ],
    followUps: [
      'What did your manager say when you told them about the email problem?',
      'Was there a time saying it plainly went badly?',
      'Which other value would story two also show?',
      'How do you do this when you are not sure the news is true yet?',
    ],
  },
};

export default lesson;
