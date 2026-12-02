// Interview drill, design workspace (SPEC 10). Regulated deployment, vendor neutral.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'regulated-deployment',
  title: 'Deploying for a regulated customer',
  module: 'ai-engineering',
  topic: 'Compliance and data handling',
  difficulty: 'hard',
  minutes: 40,
  lesson: 'long-running-llm-jobs',
  problem: {
    statement: [
      'A hospital group wants to use a large language model to summarise patient notes and draft replies to insurers. You are the engineer deploying it. Their security team has said patient data must stay in their country, every access must be traceable, and none of their data may be used to train anyone\'s models.',
      'Design the deployment. Cover where data and the model run, who can see what, what you log without logging the sensitive parts, how long you keep things, where a human must review the output, and what evidence you give the customer\'s auditors that all of this is true.',
    ],
    examples: [],
    constraints: [
      'Patient data must not leave the customer\'s chosen region',
      'Every read of a record by a person or a system must be auditable',
      'Drafts to insurers must be reviewed by a staff member before sending',
    ],
  },
  workspace: {
    kind: 'design',
    timeBox: 40,
    sections: [
      { title: 'Requirements and data flow', prompt: 'What data is sensitive, where it flows, and which rules are hard constraints versus preferences.' },
      { title: 'Residency and network isolation', prompt: 'Where the model and storage run, how traffic reaches them, and what cannot leave.' },
      { title: 'Access, redaction and logging', prompt: 'Who can use it, what the model is allowed to see, and what the audit log records.' },
      { title: 'Retention and model data use', prompt: 'How long inputs, outputs and logs live, deletion, and the promise about training.' },
      { title: 'Human review and evidence', prompt: 'Where a person approves output, and what you hand auditors to prove the controls work.' },
    ],
    rubric: [
      {
        title: 'Data flow and residency',
        points: [
          'Started by mapping what is sensitive and where it flows, and asked which rules come from regulation versus customer policy',
          'Model inference and storage run inside the chosen region, and the answer rules out sending prompts to a model endpoint elsewhere',
          'Private network paths only: no public internet route to the model, egress locked down to an allow list',
        ],
      },
      {
        title: 'Access and redaction',
        points: [
          'Single sign on, roles and least privilege, so a user only runs the model on records they may already read',
          'Redacts or minimises what goes into the prompt (names, ids) and restores it afterwards when needed',
          'Treats the model as untrusted: output is not executed and does not widen access',
        ],
      },
      {
        title: 'Audit and retention',
        points: [
          'Audit log records who, what record, when and which model version, append only and tamper evident',
          'Logs hold references and hashes rather than full patient text, or store content encrypted with tight access',
          'Stated retention for prompts, outputs and logs, with deletion on request and a zero retention option at the model provider',
          'Contractual and technical guarantee that customer data is not used for training',
        ],
      },
      {
        title: 'Review and evidence',
        points: [
          'A human approves every outbound draft, and the interface shows the sources used so review is real, not a rubber stamp',
          'Evidence for auditors: architecture diagram, access reviews, log samples, test results and a named owner for each control',
          'Plans for incidents: how to detect misuse, revoke access fast and notify the customer',
        ],
      },
    ],
    modelAnswer: [
      '**Requirements and data flow.** Patient notes are the sensitive data; they flow from the record system to the summariser, then to the model, then back to a draft that staff review. Hard rules: data stays in the customer\'s country, every access is traceable, no training on their data, and a human approves outbound drafts. Preferences, like response speed, give way to those.',
      '**Residency and network.** I would run everything in the customer\'s chosen region, including the model, using a dedicated deployment inside their cloud account or a private endpoint in that region. Traffic uses private connectivity with no public route, and outbound access is limited to an allow list. If the model provider can only serve it from another region, that option is out, even though it is cheaper. Backups and logs follow the same residency rule, which people often forget.',
      '**Access, redaction and logging.** Staff sign in through the hospital\'s identity system. The service runs the model only on records that the signed in person can already open, so the assistant never widens access. Before the prompt is built I swap names and identifiers for placeholders, then restore them in the draft. Every call writes an audit entry: user, record id, time, model version and a hash of the prompt and the output. The log is append only and sent to storage the engineering team cannot edit. It holds references, not patient text.',
      '**Retention and training.** Prompts and outputs are kept only as long as the draft is being worked on, for example 30 days, then deleted; audit entries live for the period the regulation demands. The provider agreement states zero retention and no training on the data, and I verify it with a configuration, not only a contract. Deletion requests remove the draft and any stored copies and are recorded.',
      '**Review and evidence.** The model drafts and never sends. The reviewer sees the draft next to the source notes it used, with unsupported claims highlighted, and approves or edits. For auditors I give an architecture diagram, quarterly access reviews, sample audit logs, results of tests for redaction and region checks, and a named owner for every control. Detection matters too: alert on unusual volume per user and keep a one step way to revoke access.',
    ],
    followUps: [
      'The customer wants the model to run entirely on their own hardware. What changes and what do you give up?',
      'A reviewer starts approving drafts in two seconds each. How do you notice and what do you do?',
      'How would you prove to an auditor that no patient data reached a server outside the region?',
      'A user pastes patient data into a free text box that you did not plan for. How do you handle it?',
      'How do you roll out a new model version without redoing the whole compliance review?',
    ],
  },
};

export default drill;
