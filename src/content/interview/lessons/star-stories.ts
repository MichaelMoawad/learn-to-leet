// Interview lesson, story workspace (SPEC 10). Template for behavioural lessons.
// Copy rules: our own words and scenarios. Never attribute a question to a named company or quote a
// company's values. Example stories are about a fictional engineer at a fictional company. No em or
// en dashes anywhere in the file, comments included.
// Shape: the steps follow SPEC 2.2 (problem, naive idea, insight, walkthrough, challenge, recap) and
// draw story structure with existing structures: a directed graph for the beats of the story, bars
// for where the speaking time goes. The recap has no `complexity`: it is optional for story lessons.
// The workspace is what the right column renders; its rules live on StoryWorkspace in interview-schema.ts.
import type { ArrayStructure, GraphStructure, Tone } from '../../schema';
import type { InterviewLesson } from '../../interview-schema';

type Beat = 's' | 't' | 'a' | 'r' | 'w';
const ORDER: Beat[] = ['s', 't', 'a', 'r', 'w'];
const LABEL: Record<Beat, string> = { s: 'SIT', t: 'TASK', a: 'ACT', r: 'RES', w: 'WHY' };

/** The beats of the story as a chain of nodes. `values` overrides the labels (step 1 asks questions instead). */
const beats = (
  tones: Partial<Record<Beat, Tone>> = {},
  opts: { values?: Partial<Record<Beat, string>>; withWhy?: boolean } = {},
): GraphStructure => {
  const shown = ORDER.filter((b) => b !== 'w' || opts.withWhy);
  return {
    kind: 'graph',
    id: 'story',
    directed: true,
    // Four beats in a row; the reflection drops two rows below the result (inside 480 px), far enough that the edge between them shows.
    nodes: shown.map((b, i) => ({ id: b, value: opts.values?.[b] ?? LABEL[b], at: b === 'w' ? [3, 2] : [i, 0], tone: tones[b] })),
    edges: shown.slice(1).map((b, i) => ({ from: shown[i], to: b, tone: tones[b] === 'good' && tones[shown[i]] === 'good' ? 'good' : undefined })),
  };
};

/** Seconds spent on each beat of a two minute answer. */
const time = (seconds: [number, number, number, number], tones: Partial<Record<number, Tone>> = {}): ArrayStructure => ({
  kind: 'array',
  id: 'time',
  label: 'seconds spent',
  variant: 'bars',
  indices: false,
  cells: seconds.map((value, i) => ({ id: ORDER[i], value, sub: LABEL[ORDER[i]], tone: tones[i] })),
});

const RAMBLE: [number, number, number, number] = [70, 15, 25, 10];
const BALANCED: [number, number, number, number] = [15, 10, 70, 25];

const lesson: InterviewLesson = {
  kind: 'lesson',
  slug: 'star-stories',
  title: 'Stories with STAR',
  module: 'behavioural',
  topic: 'STAR stories',
  difficulty: 'easy',
  minutes: 12,
  youllLearn: [
    'What a behavioural question is really asking for',
    'The four beats of STAR, plus a short reflection',
    'Where the two minutes should go, and why Action gets most of them',
    'How to turn "we" into what you did',
  ],

  problem: {
    statement: [
      'The interviewer leans back and says: "Tell me about a project you are proud of. What was your part in it?"',
      'Answer with one real project, told as a story you could say out loud in about two minutes. Make your own part clear, say what changed because of it, and end with what you would do differently next time.',
    ],
    examples: [],
    constraints: ['About 2 minutes spoken, roughly 300 words', 'One specific project, not a summary of your career', 'Your own actions, in the first person'],
  },

  steps: [
    {
      kind: 'concept',
      title: 'What the question is for',
      body: [
        'Behavioural questions start with *tell me about a time*. The interviewer is not after your opinions. They want evidence: one real situation, what you did in it, and what happened next.',
        'How you acted before is their best guess at how you will act on their team, so a vague answer leaves them nothing to score.',
      ],
      leet: { pose: 'idle', says: "Hi, I'm Leet. Stories have a shape too, and a shape is easy to practise." },
      scene: {
        structures: [beats({}, { values: { s: 'WHEN', t: 'WHAT', a: 'HOW', r: 'SO?' } })],
        caption: 'Every answer has to cover these',
        leet: { at: 'story/r' },
      },
    },
    {
      kind: 'concept',
      title: 'The rambling answer',
      body: [
        'Most first answers wander. A minute of background, a few sentences about what "we" built, and then the story just stops.',
        'The interviewer hears plenty of context and almost no evidence about you. They cannot tell what you did, or whether it worked.',
      ],
      quiz: {
        question: 'Which answer gives the interviewer the most to score?',
        options: [
          'We always review each other\'s code carefully on my team.',
          'Last spring I traced our checkout errors to a retry bug, fixed it with a test, and failed payments fell by a third.',
          'I am a very detail oriented person who cares about quality.',
        ],
        answer: 1,
        explain: 'Only the second one is a real event with your own action and a result. The others are claims about habits and character, which the interviewer cannot check.',
      },
      scene: {
        structures: [beats({ s: 'bad', t: 'muted', a: 'muted', r: 'muted' }), time(RAMBLE, { 0: 'bad' })],
        caption: 'Most of the time goes on background',
        leet: { pose: 'oops', at: 'time/s' },
      },
    },
    {
      kind: 'concept',
      title: 'Four beats: STAR',
      body: [
        '**Situation**: one or two sentences of context. **Task**: what you were responsible for. **Action**: what you did, step by step. **Result**: what changed, with a number if you have one.',
        'The order does the work. Each beat answers the question the listener has after the one before.',
      ],
      leet: { pose: 'hint', says: 'Situation and task set the stage. Action is the show. Keep the stage small.' },
      scene: {
        structures: [beats({ s: 'active', t: 'active', a: 'active', r: 'active' })],
        flows: [{ from: 'story/s', to: 'story/r', tone: 'active' }],
        caption: 'Each beat sets up the next',
        leet: { at: 'story/r' },
      },
    },
    {
      kind: 'concept',
      title: 'Situation and task, briefly',
      body: [
        'Take Sam, an engineer at Tumbleroot, a grocery delivery app. Situation: "Two weeks before a big launch, checkout errors tripled." Task: "I was on call that week and owned the checkout service."',
        'That is enough. Two sentences, and the listener knows the stakes and why the problem was yours to solve.',
      ],
      scene: {
        structures: [beats({ s: 'good', t: 'good', a: 'idle', r: 'idle' })],
        vars: [{ name: 'words', value: 20 }],
        caption: 'Stakes and ownership in two sentences',
        leet: { at: 'story/a' },
      },
    },
    {
      kind: 'concept',
      title: 'Action: say I, not we',
      body: [
        'The action is where the evidence lives, so it gets most of the time. Name each step you took and why: what you checked first, what you ruled out, what you decided.',
        'Say "I" for your own work. Credit the team where it helped, but the interviewer is hiring you, not them.',
      ],
      quiz: {
        question: 'Which line belongs in Sam\'s Action?',
        options: [
          'The team worked really hard on it all week.',
          'I compared the error logs with the deploy times and saw the spike began with a new payment client.',
          'Checkout is the most important part of the app.',
        ],
        answer: 1,
        explain: 'It is a concrete step Sam took, with the reasoning behind it. The first hides Sam inside the team, and the third is context that belongs in the situation, if anywhere.',
      },
      scene: {
        structures: [beats({ s: 'good', t: 'good', a: 'active', r: 'idle' }), time(BALANCED, { 2: 'active' })],
        caption: 'Action gets most of the two minutes',
        leet: { at: 'time/a' },
      },
    },
    {
      kind: 'concept',
      title: 'Result, then one reflection',
      body: [
        'End with what changed: "Errors were back to normal within a day and the launch went ahead on time." A number makes it stick.',
        'Then add one short reflection: what you learned or would do differently. "I added an alert on checkout errors so the next spike pages someone in minutes." It shows you grow from experience.',
      ],
      scene: {
        structures: [beats({ s: 'good', t: 'good', a: 'good', r: 'good', w: 'active' }, { withWhy: true }), time(BALANCED, { 3: 'good' })],
        caption: 'Close the loop, then look back',
        leet: { at: 'story/w' },
      },
    },
    {
      kind: 'challenge',
      title: 'Tell your own story',
      body: [
        'Pick one real project you are proud of and fill in each beat in the workspace. Watch the spoken length: aim for about two minutes, then check yourself against the list.',
      ],
      leet: { pose: 'hint', says: 'Write it, then say it out loud once. You will hear the slow parts.' },
    },
    {
      kind: 'recap',
      title: 'Recap',
      body: ['A behavioural answer is a short story with a shape. The shape keeps you on track when you are nervous.'],
      takeaways: [
        'They want evidence, so tell one real event, not a habit.',
        '**STAR**: a small situation and task, a long action, a clear result.',
        'Say "I" for your own decisions and steps.',
        'End with one reflection: what you learned or would change.',
      ],
      scene: {
        structures: [beats({ s: 'good', t: 'good', a: 'good', r: 'good', w: 'good' }, { withWhy: true }), time(BALANCED, { 0: 'good', 1: 'good', 2: 'good', 3: 'good' })],
        caption: 'A story with a shape',
        leet: { at: 'story/w' },
      },
    },
  ],

  workspace: {
    kind: 'story',
    question: 'Tell me about a project you are proud of. What was your part in it?',
    listensFor: [
      'One specific project, with enough context to follow and no more',
      'Your own decisions and actions, not the team\'s in general',
      'A result you can describe, ideally with a number',
      'What you learned, said honestly',
    ],
    fields: [
      { title: 'Situation', prompt: 'Where and when, and what was at stake. One or two sentences.' },
      { title: 'Task', prompt: 'What you were responsible for, and why it was yours.' },
      { title: 'Action', prompt: 'The steps you took, in order, and why you chose them. Most of your words go here.' },
      { title: 'Result', prompt: 'What changed because of it. Use a number if you have one.' },
      { title: 'Reflection', prompt: 'What you learned or would do differently next time.' },
    ],
    rubric: [
      'The situation takes two sentences or fewer',
      'It is clear what you owned and why',
      'The action names at least three concrete steps',
      'Each step says "I" where it was your work',
      'The result says what changed, with a number or a clear before and after',
      'The reflection is specific, not "I learned a lot"',
      'Read out loud, it lands close to two minutes',
    ],
    example: [
      '*Situation.* At Tumbleroot, a grocery delivery app, our checkout errors tripled two weeks before the spring launch, and support tickets were piling up.',
      '*Task.* I was on call that week and owned the checkout service, so finding the cause and fixing it was mine.',
      '*Action.* I started by lining up the error logs with our deploy history, and the spike began the day we shipped a new payment client. I read its retry code and found it retried card declines as if they were network errors, so one decline became five charge attempts and the provider started blocking us. I wrote a failing test for that case, changed the client to retry only on timeouts, and shipped it behind a flag to ten percent of traffic first. When the error rate on that slice dropped, I rolled it out to everyone and wrote up what happened for the team.',
      '*Result.* Errors were back to their normal level within a day, failed payments fell by about a third compared with the month before, and the launch went ahead on time.',
      '*Reflection.* We had no alert on checkout errors, so it took customers to tell us. I added one that pages the on call engineer within five minutes, and it has caught two smaller problems since.',
    ],
    followUps: [
      'What would you have done if the flag rollout had made things worse?',
      'Who else did you need to keep informed, and how?',
      'What part of this would you do differently now?',
      'How did you know the fix, and not something else, brought the errors down?',
    ],
  },
};

export default lesson;
