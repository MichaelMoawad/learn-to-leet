// Interview drill, story workspace (SPEC 10). Behavioural: conflict with a teammate.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'team-conflict',
  title: 'A conflict with a teammate',
  module: 'behavioural',
  topic: 'Working through conflict',
  difficulty: 'medium',
  minutes: 15,
  lesson: 'star-stories',
  problem: {
    statement: [
      'The interviewer asks: "Tell me about a time you had a real conflict with a teammate. How did you handle it?"',
      'This question checks whether you can disagree with someone and still keep working with them. Pick a conflict that mattered to the work, not a petty one. Tell it in about two minutes: what the disagreement was, how you approached the person, and how it ended up.',
    ],
    examples: [],
    constraints: [
      'A real disagreement with a named kind of person: a peer, not a manager',
      'About 2 minutes spoken, roughly 300 words',
      'You talked to them directly, not around them',
    ],
  },
  workspace: {
    kind: 'story',
    question: 'Tell me about a time you had a real conflict with a teammate. How did you handle it?',
    listensFor: [
      'You went to the person first, instead of complaining to others or escalating',
      'You tried to understand their reasons before defending yours',
      'You describe them fairly, with no villain in the story',
      'The outcome is about the work and the working relationship, not about who won',
    ],
    fields: [
      { title: 'Situation', prompt: 'Who the teammate was, what you were building together, and what you disagreed about.' },
      { title: 'Task', prompt: 'What was at stake if the disagreement stayed unresolved, and why you could not just let it go.' },
      { title: 'Action', prompt: 'How you raised it with them, what you learned about their view, and what you proposed or changed.' },
      { title: 'Result', prompt: 'What was decided, what happened to the work, and how you two worked together afterwards.' },
      { title: 'Reflection', prompt: 'What you would do earlier or differently next time you feel friction building.' },
    ],
    rubric: [
      'The disagreement is specific and about the work, so the interviewer can picture it',
      'You spoke to the teammate directly before involving anyone else',
      'You show you listened: you can state their reasoning in a sentence',
      'The teammate is described respectfully, even if you still think you were right',
      'Your own part in the tension is acknowledged',
      'The resolution is concrete: a decision, an agreement, or a changed way of working',
      'The result mentions the relationship or the team afterwards, not just the code',
    ],
    example: [
      'I was a mid-level mobile engineer at Harbourlight, a ferry booking app, building a new checkout flow with another engineer, Dani. She wanted to rebuild the payment screen on a new component library. I wanted to patch the old one and ship before the summer rush, three weeks away.',
      'We had sharp words in a code review thread, and I noticed we had both stopped replying to each other in standup. That worried me more than the technical question, because we had to share the same branch for another month.',
      'I asked her for a coffee and said I did not want to argue in comments. I mostly listened. Her real concern was that the old screen had caused two payment bugs that she had been the one to fix at night, and she did not want to build on it again. I had not known that.',
      'So we split it. We patched the old screen for the summer release, and I agreed to put her rebuild on the roadmap with a date, and to pair with her on its first two days. We wrote the plan on one page and showed our lead together.',
      'We shipped on time with no payment bugs through the rush, about 11,000 bookings in the first month. She rebuilt the screen in autumn, and we have reviewed each other\'s work since without friction.',
      'What I took from it is that I now ask what a person has been burned by before I argue about the solution. I wish I had asked in the first review comment, not the fortieth.',
    ],
    followUps: [
      'What would you have done if she had refused to compromise?',
      'At what point did you decide it needed a conversation, and not another comment?',
      'Was there a moment you thought you were wrong?',
      'Did your lead need to get involved, and when would you have asked them to?',
    ],
  },
};

export default drill;
