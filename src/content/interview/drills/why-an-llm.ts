// Interview drill, story workspace (SPEC 10). Fictional company and engineer; no real company named.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'why-an-llm',
  title: 'Why an LLM here',
  module: 'ai-engineering',
  topic: 'Choosing an LLM',
  difficulty: 'medium',
  minutes: 20,
  problem: {
    statement: [
      'The interviewer asks: "Tell me about a time you decided to use a language model for a problem, or decided not to. How did you know it was the right call?"',
      'Not every problem needs a model, and a customer-facing engineer is expected to say so. Tell a real story in about two minutes: what the problem was, what simpler options you weighed, how you decided, and how you measured whether the choice worked.',
    ],
    examples: [],
    constraints: [
      'A real decision, including a decision to not use a model',
      'Compare with at least one non-LLM option',
      'About 2 minutes spoken, roughly 300 words',
    ],
  },
  workspace: {
    kind: 'story',
    question: 'Tell me about a time you chose, or rejected, a language model for a problem. How did you know it was right, and how did you measure it?',
    listensFor: [
      'You started from the problem and its constraints, not from the technology',
      'You compared against simpler options such as rules or search',
      'You built a small test set before committing',
      'You measured quality, cost and failure cases, not just a good demo',
    ],
    fields: [
      { title: 'Situation', prompt: 'The problem, who had it, and what it cost them.' },
      { title: 'Options', prompt: 'What you could have done instead, and why each was or was not enough.' },
      { title: 'Decision', prompt: 'What you chose and the reasoning, including cost, speed and risk of wrong answers.' },
      { title: 'Measurement', prompt: 'How you tested it: the examples you gathered and the numbers you tracked.' },
      { title: 'Outcome', prompt: 'What happened, including what the model got wrong and how you handled it.' },
    ],
    rubric: [
      'The problem is described before any mention of a model',
      'At least one non-LLM option is named and fairly assessed',
      'The decision explains the cost of a wrong answer, not just accuracy',
      'You describe a test set or sample you checked before shipping',
      'There is at least one number: accuracy, cost, time saved or volume',
      'You mention a failure or limit and what you did about it',
      'It is clear whether you would make the same call again',
    ],
    example: [
      'At Brightmoor, a company that runs hostel booking sites, support staff were reading 900 emails a day and tagging each as a refund, a date change or a complaint. Tagging was slow, and urgent complaints sat in the queue for hours.',
      'I first tried keyword rules. They caught about 60 percent, but fell apart on emails written in a mix of languages. A classic classifier needed thousands of labelled emails we did not have. A model could take a handful of examples, so I chose it, with a rule that anything it was unsure of went to a person.',
      'Before building, I had two agents label 300 emails by hand and kept them as a test set. The model matched them on 91 percent, against 62 percent for rules. Most of its misses were complaints tagged as date changes, which was the costly direction, so I added a check that any email mentioning words like angry or lawyer was always escalated.',
      'After launch, urgent complaints reached a person in under ten minutes, and the cost came to about forty pounds a day. I rechecked 50 random emails each week and caught one prompt drift after a template change.',
      'I would do it again, but I would start the weekly check from day one.',
    ],
    followUps: [
      'What would have made you say no to a model here?',
      'How did you decide 91 percent was good enough?',
      'What happens when the model provider changes the model?',
      'How would you explain this choice to a non-technical customer?',
    ],
  },
};

export default drill;
