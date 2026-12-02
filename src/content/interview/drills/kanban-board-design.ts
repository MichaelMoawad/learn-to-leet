// Interview drill, design workspace (SPEC 10). Template for frontend and system design drills.
// Copy rules: our own words and scenarios. Never attribute a question to a named company or quote a
// company's values; the product in the prompt is generic and the model answer names no real company.
// No em or en dashes anywhere in the file, comments included.
// Limits (checked by `npm run check-content kanban-board-design`): statement 30 to 200 words,
// 4 to 7 sections in the order the interview runs, 8 to 20 rubric points in total across the groups,
// a model answer of 150 to 600 words, 3 to 6 follow-ups. `examples` stays [] for design drills.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'kanban-board-design',
  title: 'Design a Kanban board',
  module: 'design',
  topic: 'Frontend system design',
  difficulty: 'medium',
  minutes: 45,
  lesson: 'design-round-framework',
  problem: {
    statement: [
      'Design the frontend of a Kanban board for a team task tracker. A board has columns such as To do, Doing and Done. Each column holds cards, and a card has a title, an assignee and a few labels.',
      'People drag cards within a column and between columns, and several teammates may have the same board open at once. Walk through how you would build it: what it must do, how the data is shaped, how the components and state fit together, how changes reach the server and other viewers, and how it stays fast and usable with a keyboard.',
    ],
    examples: [],
    constraints: [
      'Up to 20 columns and 2,000 cards on one board',
      'Moves should feel instant, even on a slow connection',
      'Usable with a keyboard and a screen reader',
    ],
  },
  workspace: {
    kind: 'design',
    timeBox: 40,
    sections: [
      { title: 'Requirements and scope', prompt: 'Which features are in, which are out, and the numbers you design for. Ask before you assume.' },
      { title: 'Data model', prompt: 'The shapes of a board, a column and a card, and how card order is stored.' },
      { title: 'Components and state', prompt: 'The component tree, where state lives, and what re-renders when one card moves.' },
      { title: 'Server and sync', prompt: 'The API for a move, optimistic updates, and how other viewers see changes.' },
      { title: 'Drag, keyboard and screen readers', prompt: 'How a move works with a pointer and without one, and what gets announced.' },
      { title: 'Performance and trade-offs', prompt: 'What gets slow at 2,000 cards, what you would measure, and what you chose not to build.' },
    ],
    rubric: [
      {
        title: 'Scope',
        points: [
          'Asked about scale, real-time needs and offline before designing',
          'Named what is out of scope (permissions, comments, history)',
        ],
      },
      {
        title: 'Data and state',
        points: [
          'Normalised data: cards by id, columns hold ordered card ids',
          'A move changes only the order data, not the card itself',
          'Order stored so a move does not rewrite every card (fractional keys or an ordered id list per column)',
          'Only the two affected columns re-render on a move',
        ],
      },
      {
        title: 'Sync',
        points: [
          'Optimistic move with rollback and a visible message if the server rejects it',
          'A move API that names the card, the target column and a position relative to neighbours',
          'Live updates from other viewers (WebSocket or server sent events) with a plan for conflicts',
          'Handles reconnecting: refetch or replay what was missed',
        ],
      },
      {
        title: 'Accessibility',
        points: [
          'A keyboard way to move cards, not only drag and drop',
          'Moves announced through a live region',
          'Focus stays on the moved card',
        ],
      },
      {
        title: 'Performance and judgement',
        points: [
          'Virtualises long columns, or explains why it is not needed yet',
          'Named a trade-off out loud and why it was chosen',
        ],
      },
    ],
    modelAnswer: [
      '**Requirements.** I would confirm the core: view a board, create and edit cards, move cards within and across columns, and see teammates\' moves live. Out of scope for now: permissions, comments and history. I design for 20 columns and 2,000 cards, and moves must feel instant on a slow connection.',
      '**Data model.** I keep it normalised. `cards` is a map from id to `{ id, title, assigneeId, labels }`. `columns` is a map from id to `{ id, name, cardIds }`, and the board holds the ordered column ids. A move only edits two `cardIds` arrays. On the server each card stores a fractional `rank` string, so inserting between two cards never renumbers the rest.',
      '**Components and state.** `Board` renders `Column` components, which render `Card` components. The normalised data lives in one store, and each `Column` subscribes only to its own `cardIds`, so a move re-renders the two columns involved and nothing else. Drag state (what is being dragged, where it would land) is local UI state and never goes to the server until the drop.',
      '**Server and sync.** A drop sends `moveCard(cardId, toColumnId, afterCardId)`. The client applies the move at once, keeps the previous state, and rolls back with a short message if the request fails. Other viewers get the move over a WebSocket as an event with a version number. If two people move the same card, the server\'s order wins and the losing client snaps to it. After a reconnect the client refetches the board, which is simpler than replaying events and fine at this size.',
      '**Keyboard and screen readers.** Each card is focusable. Space picks it up, the arrow keys move it between positions and columns, Space drops it and Escape cancels. A live region announces each step, for example "Moved to Doing, position 2 of 5", and focus stays on the card after the move.',
      '**Performance and trade-offs.** 2,000 cards across 20 columns is about 100 per column, which renders fine, so I would measure first and virtualise only columns that get long. Fractional ranks cost a little complexity on the server but make moves cheap and conflict friendly. I chose refetch on reconnect over event replay because it is simpler and the board is small.',
    ],
    followUps: [
      'Two people drop different cards into the same slot at the same moment. What does each of them see?',
      'How would you add undo for a move?',
      'A column grows to 5,000 cards. What changes in your design?',
      'How would you test drag and drop and the keyboard flow?',
      'What would you change to make the board work offline?',
    ],
  },
};

export default drill;
