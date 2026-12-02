// Interview drill, story workspace (SPEC 10). Custom fields for a technical deep dive.
// Fictional company and engineer; no real company named.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'project-deep-dive',
  title: 'A project deep dive',
  module: 'ai-engineering',
  topic: 'Explaining your project',
  difficulty: 'medium',
  minutes: 30,
  problem: {
    statement: [
      'The interviewer says: "Pick a project you are proud of that used a language model, and walk me through it. I will ask questions as we go."',
      'In a deep dive, the interviewer follows your thread to see how deep it goes. Prepare a clear walkthrough in about three minutes: the problem, the limits you worked inside, how the system fits together, one decision you can defend in detail, the results, and what you would do differently now.',
    ],
    examples: [],
    constraints: [
      'A project you built or led, and can discuss at the code level',
      'About 3 minutes spoken, roughly 350 words',
      'Include at least one number and one honest regret',
    ],
  },
  workspace: {
    kind: 'story',
    question: 'Walk me through a project you are proud of that used a language model. I will ask questions as we go.',
    listensFor: [
      'You can state the problem and why it mattered in one or two sentences',
      'Your constraints are real: latency, cost, data, accuracy or privacy',
      'You explain the architecture simply, in the order data flows',
      'You can defend one decision against its alternatives',
      'You are honest about what did not work',
    ],
    fields: [
      { title: 'Problem', prompt: 'Who had the problem, what it cost them, and why it was worth solving.' },
      { title: 'Constraints', prompt: 'The limits you worked within: time, budget, latency, data, privacy, accuracy.' },
      { title: 'Architecture', prompt: 'How the pieces fit together, in the order a request flows through them.' },
      { title: 'A key decision', prompt: 'One choice with real alternatives. What you chose, what you rejected, and why.' },
      { title: 'Results', prompt: 'What changed, with numbers, and how you measured it.' },
      { title: 'What I would change', prompt: 'What you would do differently now, and what you learned.' },
    ],
    rubric: [
      'The problem is clear in two sentences, with a named user',
      'Constraints are specific and some of them shaped the design',
      'The architecture follows the data flow and is not a list of tool names',
      'The key decision names at least two alternatives and the reason for the pick',
      'Results include a number and how it was measured',
      'The regret is a real technical or process mistake, not a disguised strength',
      'You could go one level deeper on any part if asked',
    ],
    example: [
      'At Fernwick, a company that sells software to law firms, I built a tool that answered questions about a firm\'s contract archive. Associates were spending hours searching clauses across thousands of PDFs, and partners wanted answers with a source they could check.',
      'Our limits were tight. Documents could not leave the customer\'s region, answers had to cite the page, and replies needed to come back in under eight seconds. We also had two engineers and ten weeks.',
      'The flow was simple. Contracts were split by section and indexed. A question went through a search step that returned the top 20 passages, a second step reranked them, and the best six went to the model with an instruction to answer only from them and quote the page. If nothing scored well enough, it said it could not find an answer.',
      'The key decision was whether to fine-tune a model on legal text or keep a general model with better retrieval. Fine-tuning looked impressive, but it needed data we could not legally move and would have to be redone with every model update. I chose retrieval, and spent the time on the reranker and the section splitter instead.',
      'We built a test set of 200 real questions with lawyer-checked answers. Correct, cited answers went from 54 percent with plain search to 86 percent, and median time to answer fell from about two hours to 40 seconds.',
      'What I would change is the order. I built the interface first and the test set second, so for three weeks I was tuning on instinct. Now I start with the test set on day one.',
    ],
    followUps: [
      'How did you decide the minimum score before it says it cannot answer?',
      'What happened when two documents contradicted each other?',
      'How did you split sections inside tables or scanned pages?',
      'What would you do if the customer wanted answers across languages?',
    ],
  },
};

export default drill;
