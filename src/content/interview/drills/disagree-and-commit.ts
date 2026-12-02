// Interview drill, story workspace (SPEC 10). Behavioural: disagreeing with a decision, then committing.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'disagree-and-commit',
  title: 'You disagreed with a decision',
  module: 'behavioural',
  topic: 'Disagreeing, then committing',
  difficulty: 'hard',
  minutes: 20,
  lesson: 'star-stories',
  problem: {
    statement: [
      'The interviewer asks: "Tell me about a time you disagreed with a decision made by your manager or leadership. What did you do?"',
      'This question checks two things at once: that you speak up when you think something is wrong, and that you then back the decision properly if you lose. Pick a case where you argued with evidence, the call went against you, and you still gave it your full effort.',
    ],
    examples: [],
    constraints: [
      'The decision was made by someone with the authority to make it',
      'About 2 minutes spoken, roughly 300 words',
      'You raised it before the decision was final, then supported it afterwards',
    ],
  },
  workspace: {
    kind: 'story',
    question: 'Tell me about a time you disagreed with a decision made by your manager or leadership. What did you do?',
    listensFor: [
      'You spoke up early and in the right place, with reasons and evidence rather than feelings',
      'You understood the decision-maker\'s side, including what you could not see',
      'Once the call was made, you committed fully and did not quietly undermine it',
      'You can say honestly whether you turned out to be right, wrong, or neither',
    ],
    fields: [
      { title: 'Situation', prompt: 'What the decision was, who made it, and why you thought it was a mistake.' },
      { title: 'Task', prompt: 'Your role in it and why speaking up was your responsibility.' },
      { title: 'Action', prompt: 'How you made your case, what evidence you brought, and what you did once the decision stood.' },
      { title: 'Result', prompt: 'How it played out, and whether your concern proved right, wrong or partly both.' },
      { title: 'Reflection', prompt: 'What you learned about arguing a case, or about what the other side saw that you did not.' },
    ],
    rubric: [
      'The decision and your objection are both stated clearly in a sentence each',
      'You raised it directly with the decision-maker before it was final',
      'You argued with evidence or a small test, not only opinion',
      'You show you understood their reasons, including constraints you lacked at first',
      'After the decision, you carried it out fully, with no sulking and no quiet sabotage',
      'You are honest about the outcome, including if you were wrong',
      'The decision-maker is described fairly, not as a fool',
    ],
    example: [
      'I was a platform engineer at Corvane, a payments company with about 80 engineers. Our director decided to move all services onto a new internal deployment tool in a single quarter. I thought it was too fast, because the tool did not yet support rollbacks for our database migrations.',
      'I asked for twenty minutes with her before the plan was final. I brought a list of the eleven services that depended on migration rollbacks and a short test where I had tried one deployment on the new tool and it left a table half migrated. I proposed moving the simple services first and the database-heavy ones last.',
      'She listened and then said no. She had a hard deadline: the old tool\'s licence ended in four months, and she had already been told the vendor would not extend it. That was something I had not known.',
      'So I committed. I asked what would help most within her plan, and she suggested I own the migration runbook. I wrote a manual rollback procedure for the database-heavy services, ran a drill with each team, and kept the issue tracker honest about the risk, without saying I told you so.',
      'We finished with six days to spare. Two migrations did need the manual rollback, and it worked both times, so the cost of my concern was real but small. The tool also gained rollback support two months later.',
      'I would still raise it again. What I would change is asking for the constraint first, since knowing the licence date would have made my case sharper and my proposal more useful.',
    ],
    followUps: [
      'What would you have done if the decision had been unsafe, not just unwise?',
      'How did you keep your team positive about a plan you had argued against?',
      'Have you ever changed a decision-maker\'s mind? How?',
      'Where is your line between committing and staying silent about a real risk?',
    ],
  },
};

export default drill;
