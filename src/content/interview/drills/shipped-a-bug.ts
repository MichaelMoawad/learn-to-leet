// Interview drill, story workspace (SPEC 10). Template for behavioural drills.
// Copy rules: our own words and scenarios. Never attribute a question to a named company or quote a
// company's values. The example answer is about a fictional engineer at a fictional company, in the
// first person. No em or en dashes anywhere in the file, comments included.
// Limits (checked by `npm run check-content shipped-a-bug`): statement 30 to 200 words, 3 to 5
// listensFor, 5 to 8 rubric points, example 120 to 350 words, 3 to 5 follow-ups. `examples` stays []
// for story drills. `lesson` names the interview lesson that teaches the idea.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'shipped-a-bug',
  title: 'You shipped something broken',
  module: 'behavioural',
  topic: 'Ownership of mistakes',
  difficulty: 'medium',
  minutes: 15,
  lesson: 'star-stories',
  problem: {
    statement: [
      'The interviewer asks: "Tell me about a time something you shipped broke in production. What happened, and what did you do?"',
      'This question checks how you handle your own mistakes. Pick a real incident where your change caused the problem. Tell it in about two minutes: how you found out, how you limited the damage, how you fixed the cause, and what you changed so it would not happen again.',
    ],
    examples: [],
    constraints: [
      'Your own change caused it, not a teammate\'s',
      'About 2 minutes spoken, roughly 300 words',
      'Real impact, but not a disaster you cannot explain calmly',
    ],
  },
  workspace: {
    kind: 'story',
    question: 'Tell me about a time something you shipped broke in production. What happened, and what did you do?',
    listensFor: [
      'You own the mistake plainly, with no blaming and no excuses',
      'You stopped the damage first, then looked for the cause',
      'You kept the people affected informed',
      'You fixed the process, not just the bug',
    ],
    fields: [
      { title: 'Situation', prompt: 'What you shipped, and what broke. One or two sentences.' },
      { title: 'Task', prompt: 'Why it was yours to handle, and what was at risk.' },
      { title: 'Action', prompt: 'How you found out, what you did first to limit the damage, then how you fixed the cause.' },
      { title: 'Result', prompt: 'How long it lasted, who was affected, and how it ended.' },
      { title: 'Reflection', prompt: 'What you changed afterwards so the same kind of bug is caught earlier.' },
    ],
    rubric: [
      'You say early and plainly that your change caused it',
      'Nobody else is blamed, and there are no excuses',
      'The first action limits the damage (rollback, flag, hotfix) before the root cause',
      'You mention telling the people affected, or your team, what was going on',
      'The result gives the size of the impact: how long, how many users',
      'The reflection is a concrete change to tests, alerts or process',
      'It sounds calm and factual, not defensive or dramatic',
    ],
    example: [
      'At Quillfin, an invoicing app for small businesses, I shipped a change to how we rounded tax on invoices. It passed review and our tests, but for customers in two regions it rounded each line instead of the total, so invoices came out a few cents wrong.',
      'A customer emailed support the next morning. I was the author, so I took it. My first step was to put the old rounding back behind our feature flag, which stopped new wrong invoices within twenty minutes. Then I posted in the support channel with what had happened and which accounts were affected, so the team could answer customers with facts.',
      'With the damage contained, I wrote a test with the exact invoice the customer sent, which failed, fixed the rounding, and listed the 340 invoices sent in the gap. I worked with our support lead on a short note to those customers and reissued the invoices that afternoon.',
      'Looking back, my tests only used round numbers, which is why they missed it. I added a set of awkward real world amounts to our tax tests, and I now ship anything that touches money behind a flag to a small slice first.',
    ],
    followUps: [
      'How did you decide between rolling back and fixing forward?',
      'What did you tell the affected customers, and who wrote it?',
      'Why did code review not catch it?',
      'What would you do if the same thing happened during a holiday freeze?',
    ],
  },
};

export default drill;
