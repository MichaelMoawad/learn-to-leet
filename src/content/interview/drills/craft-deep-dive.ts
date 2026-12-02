// Interview drill, design workspace (SPEC 10). Open "how does a product you know work inside" round.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'craft-deep-dive',
  title: 'How a product works inside',
  module: 'design',
  topic: 'Product deep dive',
  difficulty: 'hard',
  minutes: 40,
  lesson: 'design-round-framework',
  problem: {
    statement: [
      'Pick one collaboration product you know well, for example a shared wiki, an issue tracker or an online design tool. You do not need to have built it. Explain how you think it works inside, as if you were the engineer who has to keep it running.',
      'Start by saying which product you chose and what it must do. Then cover how its data is shaped, how edits from several people reach each other, who can see and change what, and what breaks as it grows to many users and large documents. Say where you are sure and where you are guessing.',
    ],
    examples: [],
    constraints: [
      'Choose something you have used enough to answer follow-up questions',
      'Name the guesses as guesses and say how you would check them',
      'Aim for depth on two or three areas rather than a thin pass over everything',
    ],
  },
  workspace: {
    kind: 'design',
    timeBox: 40,
    sections: [
      { title: 'The product and its core job', prompt: 'Which product, who uses it, and the one thing it must never get wrong.' },
      { title: 'Data model', prompt: 'The main objects, how they relate, and how a document or item is stored.' },
      { title: 'Editing and sync', prompt: 'How several people edit at once, how changes travel, and how conflicts resolve.' },
      { title: 'Permissions and sharing', prompt: 'Who can see and change what, and how sharing is checked on every read.' },
      { title: 'Scale and failure', prompt: 'What gets hard with many users and big documents, and what happens on failure.' },
      { title: 'Guesses and what I would verify', prompt: 'What you are unsure about and how you would find out.' },
    ],
    rubric: [
      {
        title: 'Framing',
        points: [
          'Named the one property the product must protect, such as never losing a user\'s edit',
          'Said up front what is known from use and what is a guess',
        ],
      },
      {
        title: 'Depth',
        points: [
          'Described the data as concrete objects and fields, not boxes labelled "database"',
          'Explained how concurrent edits merge, with a named approach (operation ordering, merge rules for data) and its cost',
          'Covered the offline or flaky connection case: local edits queued, then reconciled',
        ],
      },
      {
        title: 'Permissions and scale',
        points: [
          'Described a permission check on every read and write, including inherited access from a parent',
          'Named what slows down at size, such as huge documents, long histories or many viewers, with a mitigation for each',
          'Gave rough numbers for users, document sizes or edit rate, and reasoned from them',
        ],
      },
      {
        title: 'Honesty and judgement',
        points: [
          'Chose two or three areas to go deep on instead of skimming everything',
          'Stated a trade-off the product makes and what users give up for it',
          'Handled a question they did not know by reasoning aloud, not bluffing',
        ],
      },
    ],
    modelAnswer: [
      '**Product and core job.** I will use a shared document editor as the example. People write together, see each other\'s cursors, and expect that nothing they type is ever lost. That last promise drives the design.',
      '**Data model.** A document is a tree of blocks (paragraph, heading, list item, image). Each block has an id, a type, its content and a parent. Storing blocks separately, instead of one big text blob, means two people editing different paragraphs touch different rows. There is also a history of changes per document so that versions and undo are possible. I know this part from using version history; the exact storage is a guess.',
      '**Editing and sync.** Each client applies its own edits at once so typing feels instant, then sends them to the server over a persistent connection. The server must produce one agreed order of edits. The two common ways are operational transformation, where the server rewrites concurrent edits against each other, and a merge-friendly data structure where edits commute and any order gives the same result. I believe products of this kind use one of these. Either way, a client that goes offline keeps a queue of edits and replays them on reconnect, and a cursor position is data that is sent but never saved.',
      '**Permissions.** Access is checked on every read and write, usually by walking up from the document to its folder or space, since sharing is inherited. A link share is another kind of grant. Changes in permission must also cut live connections, otherwise someone removed from a document keeps receiving edits.',
      '**Scale and failure.** Hard parts: a 500 page document (load it in pieces and render only what is visible), a very long edit history (snapshot periodically so you replay from the last snapshot), and a document with thousands of viewers (separate the few editors from a read-only fan-out). Each document is handled by one server at a time so ordering is simple; if that server dies, another loads the last snapshot and the clients resend their unacknowledged edits.',
      '**Guesses.** I am guessing at the exact merge algorithm and the storage layout. To check, I would read the product\'s public engineering write-ups and test behaviour: edit offline on two devices, reconnect, and see how the conflict resolves.',
    ],
    followUps: [
      'Two people edit the same sentence while offline. What does each see after reconnecting?',
      'What is the first thing that breaks at ten times the users?',
      'How would you let someone restore a version without losing newer work?',
      'Where does that product make a trade-off that you would have made differently?',
      'How would you find out that edits are being lost in production?',
    ],
  },
};

export default drill;
