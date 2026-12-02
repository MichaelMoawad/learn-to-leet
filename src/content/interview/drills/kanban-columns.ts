// Interview drill, UI workspace: kanban columns rendered from window.board (SPEC section 10.3).
// The data is a fictional project tracker; setup runs before the user's JS, in the preview and in every test.
import type { InterviewDrill } from '../../interview-schema';

const setup = `window.board = {
  columns: [
    {
      id: 'todo',
      title: 'To do',
      limit: null,
      cards: [
        { id: 'PIX-101', title: 'Add dark theme tokens' },
        { id: 'PIX-102', title: 'Fix export on empty canvas' },
        { id: 'PIX-103', title: 'Write onboarding copy' },
        { id: 'PIX-104', title: 'Audit icon sizes' },
      ],
    },
    {
      id: 'in-progress',
      title: 'In progress',
      limit: 3,
      cards: [
        { id: 'PIX-105', title: 'Layer panel drag handles' },
        { id: 'PIX-106', title: 'Autosave indicator' },
      ],
    },
    {
      id: 'in-review',
      title: 'In review',
      limit: 2,
      cards: [{ id: 'PIX-107', title: 'Keyboard shortcut sheet' }],
    },
    {
      id: 'done',
      title: 'Done',
      limit: null,
      cards: [{ id: 'PIX-108', title: 'Upgrade build tooling' }],
    },
  ],
};
`;

const starterHtml = `<main class="app">
  <h1>Sprint board</h1>
  <div id="board" class="board">
    <!-- one column per entry in window.board.columns -->
  </div>
</main>
`;

const starterCss = `[hidden] {
  display: none !important;
}

body {
  font-family: system-ui, sans-serif;
  margin: 0;
  padding: 24px;
  color: #1d1d24;
}

h1 {
  margin: 0 0 16px;
  font-size: 22px;
}

.board {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.column {
  background: #f1f1f5;
  border-radius: 8px;
  padding: 10px;
}

.column h2 {
  margin: 0 0 8px;
  font-size: 14px;
}

.column ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 8px;
}
`;

const solutionCss = `${starterCss}
.card {
  background: #fff;
  border: 1px solid #d9d9e2;
  border-radius: 6px;
  padding: 8px;
}

.card-key {
  display: block;
  font-size: 12px;
  color: #5b5b6b;
}

.card-actions {
  display: flex;
  justify-content: space-between;
  margin-top: 6px;
}

.card-actions button {
  min-width: 32px;
  cursor: pointer;
}

.card-actions button:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.limit,
.empty {
  margin: 0 0 8px;
  font-size: 12px;
  color: #5b5b6b;
}
`;

const starterJs = `// Read window.board and draw each column. Keep your own copy of the columns so moves can change it.
const boardEl = document.querySelector('#board');
const columns = window.board.columns;
`;

const solutionJs = `const boardEl = document.querySelector('#board');
// Our own copy, so moving a card never edits the data we were given.
const columns = window.board.columns.map((col) => ({ ...col, cards: col.cards.slice() }));

const isFull = (col) => col.limit != null && col.cards.length >= col.limit;

function cardItem(card, index, last) {
  const item = document.createElement('li');
  item.className = 'card';
  item.dataset.key = card.id;
  item.tabIndex = -1;

  const key = document.createElement('span');
  key.className = 'card-key';
  key.textContent = card.id;
  const title = document.createElement('span');
  title.textContent = card.title;

  const actions = document.createElement('div');
  actions.className = 'card-actions';
  const left = columns[index - 1];
  const right = columns[index + 1];
  actions.append(
    moveButton(card.id, 'left', '←', !left || isFull(left)),
    moveButton(card.id, 'right', '→', !right || isFull(right)),
  );

  item.append(key, title, actions);
  return item;
}

function moveButton(id, dir, symbol, disabled) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.key = id;
  button.dataset.dir = dir;
  button.setAttribute('aria-label', 'Move ' + id + ' ' + dir);
  button.textContent = symbol;
  button.disabled = disabled;
  return button;
}

function render() {
  boardEl.textContent = '';
  columns.forEach((col, index) => {
    const section = document.createElement('section');
    section.className = 'column';

    const heading = document.createElement('h2');
    heading.textContent = col.title + ' (' + col.cards.length + ')';
    section.appendChild(heading);

    if (col.limit != null) {
      const limit = document.createElement('p');
      limit.className = 'limit';
      limit.textContent = 'Limit ' + col.limit;
      section.appendChild(limit);
    }

    const list = document.createElement('ul');
    list.setAttribute('aria-label', col.title);
    col.cards.forEach((card) => list.appendChild(cardItem(card, index)));
    section.appendChild(list);

    if (col.cards.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'empty';
      empty.textContent = 'No cards';
      section.appendChild(empty);
    }
    boardEl.appendChild(section);
  });
}

function move(id, dir) {
  const from = columns.findIndex((col) => col.cards.some((card) => card.id === id));
  const to = dir === 'right' ? from + 1 : from - 1;
  if (from < 0 || !columns[to] || isFull(columns[to])) return;
  const at = columns[from].cards.findIndex((card) => card.id === id);
  const [card] = columns[from].cards.splice(at, 1);
  columns[to].cards.push(card);
  render();

  // Rendering replaced every node, so put focus back on the moved card.
  const item = boardEl.querySelector('li[data-key="' + id + '"]');
  const buttons = Array.from(item.querySelectorAll('button'));
  const preferred = dir === 'right' ? buttons.slice().reverse() : buttons;
  (preferred.find((b) => !b.disabled) || item).focus();
}

// One listener for the whole board, not one per button.
boardEl.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-dir]');
  if (button && !button.disabled) move(button.dataset.key, button.dataset.dir);
});

render();
`;

const helpers = `const keys = (name) =>
  Array.from(getByRole('list', { name }).querySelectorAll('li')).map((li) => li.textContent.match(/PIX-[0-9]+/)[0]);
const move = (key, dir) => click(getByRole('button', { name: 'Move ' + key + ' ' + dir }));
const moveBtn = (key, dir) => getByRole('button', { name: 'Move ' + key + ' ' + dir });
`;

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'kanban-columns',
  title: 'Kanban columns',
  module: 'browser-coding',
  topic: 'State and focus',
  difficulty: 'medium',
  minutes: 35,
  lesson: 'event-delegation',
  problem: {
    statement: [
      'A small team tracks work on a board. The data is already on the page as `window.board`: four columns (To do, In progress, In review, Done), each with a title, an optional work in progress limit and a list of cards with an id such as "PIX-101" and a title. Build the board in plain HTML, CSS and JS, with no libraries.',
      'Draw one column per entry, in order, with its cards. Every card shows its id and title, and has two buttons that move it one column left or right. A moved card goes to the end of the new column.',
      'Expect follow-up requirements once the board works.',
    ],
    examples: [
      { input: 'Click "Move PIX-102 right"', output: 'PIX-102 leaves To do and appears last in In progress' },
      { input: 'PIX-101 is in the first column', output: 'Its left button is disabled' },
    ],
    constraints: ['Plain HTML, CSS and JS, no framework', 'Cards only move one column at a time', 'Keyboard users must not lose their place'],
  },
  workspace: {
    kind: 'ui',
    setup,
    starter: { html: starterHtml, css: starterCss, js: starterJs },
    solution: { html: starterHtml, css: solutionCss, js: solutionJs },
    hints: [
      'Keep your own copy of the columns and write one `render()` that draws everything from it. A move is then: splice the card out of one column, push it onto the next, call `render()`.',
      'Re-rendering replaces every node, so the focused button disappears and focus falls back to the page. After a move, find the moved card again and focus one of its buttons. For the limit, compute each button\'s `disabled` from the neighbouring column inside `render()`, so every card updates whenever anything moves.',
      'Use one click listener on the board and `closest(\'button\')` on `event.target`, with the card id and direction in `data-` attributes, instead of a listener per button.',
    ],
    parts: [
      {
        title: 'Columns and moving cards',
        brief: [
          'Render each column as a list named after its title ("To do", "In progress", and so on), with one list item per card showing its id and title.',
          'Each card has buttons named "Move PIX-101 left" and "Move PIX-101 right" (with its own id). Moving puts the card last in the neighbouring list. A button that would leave the board is `disabled`. After a move, focus stays on one of the moved card\'s buttons.',
        ],
        tests: [
          {
            name: 'one list per column in order',
            code: `const names = getAllByRole('list').map((list) => list.getAttribute('aria-label'));
expect(names).toEqual(['To do', 'In progress', 'In review', 'Done']);`,
          },
          {
            name: 'each column lists its cards in order',
            code: `${helpers}
expect(keys('To do')).toEqual(['PIX-101', 'PIX-102', 'PIX-103', 'PIX-104']);
expect(keys('In progress')).toEqual(['PIX-105', 'PIX-106']);
expect(keys('Done')).toEqual(['PIX-108']);`,
          },
          {
            name: 'a card shows its id and title',
            code: `const item = getByText('Fix export on empty canvas').closest('li');
expect(item.textContent).toContain('PIX-102');`,
          },
          {
            name: 'move right puts the card last in the next column',
            code: `${helpers}
await move('PIX-102', 'right');
expect(keys('To do')).toEqual(['PIX-101', 'PIX-103', 'PIX-104']);
expect(keys('In progress')).toEqual(['PIX-105', 'PIX-106', 'PIX-102']);`,
          },
          {
            name: 'move left puts the card last in the previous column',
            code: `${helpers}
await move('PIX-105', 'left');
expect(keys('To do')).toEqual(['PIX-101', 'PIX-102', 'PIX-103', 'PIX-104', 'PIX-105']);
expect(keys('In progress')).toEqual(['PIX-106']);`,
          },
          {
            name: 'buttons that would leave the board are disabled',
            code: `${helpers}
expect(moveBtn('PIX-101', 'left').disabled).toBe(true);
expect(moveBtn('PIX-108', 'right').disabled).toBe(true);
expect(moveBtn('PIX-101', 'right').disabled).toBe(false);`,
          },
          {
            name: 'a card walks across the whole board',
            code: `${helpers}
await move('PIX-101', 'right');
await move('PIX-101', 'right');
await move('PIX-101', 'right');
expect(keys('Done')).toEqual(['PIX-108', 'PIX-101']);
expect(moveBtn('PIX-101', 'right').disabled).toBe(true);`,
          },
          {
            name: 'focus stays on the moved card',
            code: `${helpers}
await move('PIX-103', 'right');
// a full re-render would drop focus onto the page body
const item = getByText('Write onboarding copy').closest('li');
expect(item.contains(document.activeElement)).toBe(true);`,
          },
        ],
      },
      {
        title: 'Counts and empty columns',
        brief: [
          'Each column gets a level 2 heading with its title and card count, such as "To do (4)", kept up to date after every move.',
          'A column with no cards shows the text "No cards" under its heading, and the text goes away as soon as a card arrives.',
        ],
        tests: [
          {
            name: 'headings show the card counts',
            code: `getByRole('heading', { level: 2, name: 'To do (4)' });
getByRole('heading', { level: 2, name: 'In review (1)' });
getByRole('heading', { level: 2, name: 'Done (1)' });`,
          },
          {
            name: 'counts change on both sides of a move',
            code: `${helpers}
await move('PIX-104', 'right');
getByRole('heading', { level: 2, name: 'To do (3)' });
getByRole('heading', { level: 2, name: 'In progress (3)' });`,
          },
          {
            name: 'a column that empties says no cards',
            code: `${helpers}
await move('PIX-108', 'left');
getByText('No cards');
getByRole('heading', { level: 2, name: 'Done (0)' });`,
          },
          {
            name: 'no cards disappears when a card arrives',
            code: `${helpers}
await move('PIX-108', 'left');
await move('PIX-107', 'right');
// Done had one card, so it empties and refills
expect(keys('Done')).toEqual(['PIX-107']);
expect($$('p').filter((el) => el.textContent.trim() === 'No cards')).toHaveLength(0);`,
          },
          {
            name: 'the total number of cards never changes',
            code: `${helpers}
await move('PIX-101', 'right');
await move('PIX-105', 'left');
await move('PIX-107', 'right');
const total = getAllByRole('listitem').length;
expect(total).toBe(8);`,
          },
        ],
      },
      {
        title: 'Work in progress limits',
        brief: [
          'Some columns have a `limit` in the data. Show it as text such as "Limit 3" in those columns only.',
          'Once a column holds `limit` cards, every move button that would send a card into it gets the `disabled` attribute, from both sides. Its own cards can still leave, and the buttons re-enable as soon as there is room again.',
        ],
        tests: [
          {
            name: 'limited columns show their limit',
            code: `getByText('Limit 3');
getByText('Limit 2');
expect($$('p, span, div').filter((el) => /^Limit [0-9]+$/.test(el.textContent.trim()))).toHaveLength(2);`,
          },
          {
            name: 'a column with room accepts cards',
            code: `${helpers}
expect(moveBtn('PIX-103', 'right').disabled).toBe(false);
await move('PIX-103', 'right');
expect(keys('In progress')).toEqual(['PIX-105', 'PIX-106', 'PIX-103']);`,
          },
          {
            name: 'buttons into a full column are disabled',
            code: `${helpers}
await move('PIX-103', 'right'); // In progress is now 3 of 3
expect(moveBtn('PIX-104', 'right').disabled).toBe(true);
expect(moveBtn('PIX-101', 'right').disabled).toBe(true);`,
          },
          {
            name: 'a disabled button does nothing',
            code: `${helpers}
await move('PIX-103', 'right');
await click(moveBtn('PIX-104', 'right'));
expect(keys('In progress')).toHaveLength(3);
expect(keys('To do')).toEqual(['PIX-101', 'PIX-102', 'PIX-104']);`,
          },
          {
            name: 'moving a card out makes room again',
            code: `${helpers}
await move('PIX-103', 'right');
expect(moveBtn('PIX-104', 'right').disabled).toBe(true);
// other cards must update too, not only the one that moved
await move('PIX-105', 'right');
expect(moveBtn('PIX-104', 'right').disabled).toBe(false);`,
          },
          {
            name: 'cards in a full column can still leave it',
            code: `${helpers}
await move('PIX-103', 'right');
expect(moveBtn('PIX-105', 'right').disabled).toBe(false);
expect(moveBtn('PIX-105', 'left').disabled).toBe(false);`,
          },
          {
            name: 'a full column also blocks moves from the right',
            code: `${helpers}
await move('PIX-106', 'right'); // In review is now 2 of 2
expect(moveBtn('PIX-108', 'left').disabled).toBe(true);
expect(moveBtn('PIX-105', 'right').disabled).toBe(true);`,
          },
        ],
      },
    ],
  },
};

export default drill;
