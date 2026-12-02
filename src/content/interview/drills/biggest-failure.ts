// Interview drill, story workspace (SPEC 10). Behavioural: a real failure.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'biggest-failure',
  title: 'A real failure',
  module: 'behavioural',
  topic: 'Failure and learning',
  difficulty: 'hard',
  minutes: 20,
  lesson: 'star-stories',
  problem: {
    statement: [
      'The interviewer asks: "What is the biggest professional failure you have had? Walk me through it."',
      'This question is hard because the safe answers sound fake. Do not pick a "failure" that is secretly a strength, such as working too hard. Pick something that really did not work, where your decisions were part of the reason, and show what you took from it that you still use.',
    ],
    examples: [],
    constraints: [
      'A real miss with real consequences, not a disguised success',
      'About 2 minutes spoken, roughly 300 words',
      'Your own decisions were part of the cause',
    ],
  },
  workspace: {
    kind: 'story',
    question: 'What is the biggest professional failure you have had? Walk me through it.',
    listensFor: [
      'The failure is real and the cost is stated, so it does not sound rehearsed',
      'You name your own decisions as a cause, not only circumstances',
      'You can say what you misjudged at the time and why',
      'The lesson changed how you work now, and you can show where',
    ],
    fields: [
      { title: 'Situation', prompt: 'What you were trying to do, and what you expected to happen.' },
      { title: 'What went wrong', prompt: 'What actually happened, and what it cost in time, money, trust or people.' },
      { title: 'Your part', prompt: 'The specific decisions or assumptions of yours that led to it. Be plain about them.' },
      { title: 'Aftermath', prompt: 'What you did once you saw it: telling people, repairing what you could, deciding what to do next.' },
      { title: 'What changed', prompt: 'A habit or practice you now follow because of it, with an example of using it since.' },
    ],
    rubric: [
      'The failure is real: something was lost, not just delayed a little',
      'You state the cost with a number or a clear description',
      'You name specific decisions of yours that caused it',
      'You do not lean on blame, bad luck or unrealistic deadlines',
      'You told the people affected as soon as you knew',
      'The lesson is a concrete practice, not a slogan like "communicate more"',
      'You give an example of applying the lesson since',
    ],
    example: [
      'Early in my career, as the tech lead of a four person team at Brightmoor, a recipe subscription company, I led a rewrite of our order-planning service. I estimated four months. It took nine, and the first release was rolled back.',
      'I had been confident because the old code looked simple, so I never wrote down what it actually did. It handled around thirty small rules that had piled up over years, such as skipping boxes for holiday weeks. I treated the rewrite as a clean slate, and I did not ask the support team what customers relied on.',
      'We launched to everyone on one day. Within hours, customers on paused plans were charged. We rolled back that evening. About 600 people were affected and we refunded all of them, and our head of operations lost trust in the engineering plan for months.',
      'I told the team and my manager the same night what I had missed and that the decision to launch to everyone had been mine. We then spent three weeks listing every rule the old service had, with a test for each, and relaunched to five percent of customers first, then widened over two weeks.',
      'It worked, but the delay and the refunds cost the company real money, and I do not pretend otherwise.',
      'Now, before any rewrite, I write down what the old system does and I get an owner of each behaviour to read it. I used that list last year when we replaced our billing job, and it caught four rules we would otherwise have dropped.',
    ],
    followUps: [
      'When was the first moment you suspected the estimate was wrong?',
      'What would you have said to your manager at month three if you could go back?',
      'How did you rebuild trust with the operations team?',
      'Is there a failure you are still learning from?',
    ],
  },
};

export default drill;
