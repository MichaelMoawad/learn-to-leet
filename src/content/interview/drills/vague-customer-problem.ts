// Interview drill, design workspace (SPEC 10). Customer role play for forward deployed engineering, vendor neutral.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'vague-customer-problem',
  title: 'From a vague ask to a plan',
  module: 'ai-engineering',
  topic: 'Customer discovery to rollout',
  difficulty: 'medium',
  minutes: 30,
  lesson: 'long-running-llm-jobs',
  problem: {
    statement: [
      'You are a forward deployed engineer on your first call with a customer, a mid sized logistics company. Their operations director says: "Our support team is drowning. We want to use AI to make customer support better." That is all you have. There is no spec, no data you have seen and no agreed budget.',
      'Role play the conversation and then plan the work. What do you ask, how do you agree what success means, what is the smallest version that is useful, how do you check it works before building much, and how do you roll it out and keep improving it?',
    ],
    examples: [],
    constraints: [
      'You have six weeks and one engineer on the customer side',
      'The customer has about 40,000 past support tickets and an internal help centre',
      'A wrong answer to a customer can cost money or trust',
    ],
  },
  workspace: {
    kind: 'design',
    timeBox: 30,
    sections: [
      { title: 'Questions to ask', prompt: 'What you need to learn before proposing anything: the pain, the people, the data, the constraints.' },
      { title: 'The success measure', prompt: 'One or two numbers the director would accept, how they are measured today, and the target.' },
      { title: 'The smallest useful scope', prompt: 'The narrowest slice that helps real people in six weeks, and what you say no to.' },
      { title: 'The evaluation plan', prompt: 'How you build a test set from their tickets, who labels it, and the pass mark before launch.' },
      { title: 'The rollout', prompt: 'Who gets it first, how you limit risk, how feedback flows back, and what makes you stop.' },
    ],
    rubric: [
      {
        title: 'Discovery',
        points: [
          'Asked what "drowning" means: ticket volume, wait time, agent burnout, or cost, with numbers',
          'Asked what the tickets actually are, since a few categories usually make up most of the load',
          'Asked who will use it and who is hurt by a wrong answer, and what must never be automated (refunds, legal claims)',
          'Asked about data: where tickets live, quality of the help centre, privacy limits',
        ],
      },
      {
        title: 'Success and scope',
        points: [
          'Turned the vague goal into a measurable one, for example first response time or share of tickets resolved without escalation',
          'Agreed a baseline from today\'s data before promising an improvement',
          'Picked one narrow slice, such as drafting replies for the top three ticket categories, with an agent approving each one',
          'Said no out loud to at least one tempting extra (full chatbot, new channels)',
        ],
      },
      {
        title: 'Evaluation and rollout',
        points: [
          'Built a test set from real past tickets (a few hundred, across categories and hard cases) before building the product',
          'Defined how answers are scored: by agents with a short rubric, with a pass mark agreed in advance',
          'Staged rollout: shadow mode, then a few agents, then all, with a way to switch it off',
          'Feedback loop: agents flag bad drafts, failures are added to the test set, and weekly review of the numbers',
        ],
      },
    ],
    modelAnswer: [
      '**Questions to ask.** I would not propose a solution on the first call. I would ask: what does drowning look like in numbers, such as tickets per day, average wait and how that has changed? Which categories make up most tickets? Who handles them and how long does a typical one take? What is the cost of a wrong answer, and are there things like refunds or damage claims that a person must always decide? Where do tickets and the help centre live, and are there privacy limits on that data?',
      '**The success measure.** Together we pick one primary number, for example median time to first useful reply, and one guard rail, such as the share of replies an agent had to rewrite heavily or customers reopened. I pull the current values from the last three months of tickets so we have a baseline. A realistic target might be cutting time to first reply by a third without more reopened tickets.',
      '**Smallest useful scope.** In six weeks I would build a draft reply assistant for the three most common ticket types, for example delivery status, address changes and missing items. It reads the ticket and the relevant help centre articles and proposes a reply, and an agent edits and sends it. No customer ever sees raw model output. I would explicitly leave out a customer facing chatbot, refunds and new channels, and say these are candidates for a second phase once the numbers are good.',
      '**Evaluation plan.** Before building the product I would pull about 300 past tickets across those categories, including awkward ones, and have two experienced agents write or approve a good reply for each. I score model drafts on correct facts, correct policy and tone, with a short rubric and the agents as judges. We agree the pass mark in advance, say 90 percent acceptable with zero wrong policy statements, and rerun the set whenever the prompt or model changes.',
      '**Rollout.** Start in shadow mode, where drafts are generated but hidden while we compare them to what agents wrote. Then five volunteer agents, then a team, then everyone, with a one click off switch. Agents mark drafts as good or bad with a reason, bad cases join the test set, and I review the numbers weekly with the director. Stop or pause if the guard rail slips or an incident shows a harmful answer.',
    ],
    followUps: [
      'The director says the target must be 70 percent of tickets answered by AI alone. How do you respond?',
      'Agents are not using the drafts. How do you find out why?',
      'The customer\'s data is messy and the help centre is out of date. What do you do first?',
      'Midway through, a new executive asks you to add a voice assistant. How do you handle it?',
      'How do you show the director the value after six weeks if the numbers are only modestly better?',
    ],
  },
};

export default drill;
