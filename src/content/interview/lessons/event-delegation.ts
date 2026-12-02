// Interview lesson, UI workspace (SPEC 10). Event delegation, taught with a todo list in plain JS.
// The scene is the DOM as a tree: the bubbling path lights up from the clicked element to the list.
// `setup` counts every addEventListener call so a test can check that items carry no listeners.
// Copy rules: our own words, no company names, no em or en dashes anywhere in this file.
import type { Tone, TreeStructure } from '../../schema';
import type { InterviewLesson } from '../../interview-schema';

type Id = 'ul' | 'li1' | 'li2' | 'c1' | 'b1' | 'x' | 'c2' | 'b2';

/** The list as a DOM tree. `second` adds the second item, `icon` puts a span with an X inside the first delete button. */
const dom = (tones: Partial<Record<Id, Tone>> = {}, opts: { second?: boolean; icon?: boolean } = {}): TreeStructure => {
  const nodes: TreeStructure['nodes'] = [
    { id: 'ul', value: 'UL', left: 'li1', right: opts.second ? 'li2' : undefined, tone: tones.ul },
    { id: 'li1', value: 'LI', left: 'c1', right: 'b1', sub: 'milk', tone: tones.li1 },
    { id: 'c1', value: 'CHK', tone: tones.c1 },
    { id: 'b1', value: 'BTN', left: opts.icon ? 'x' : undefined, tone: tones.b1 },
  ];
  if (opts.icon) nodes.push({ id: 'x', value: 'X', tone: tones.x });
  if (opts.second) {
    nodes.push(
      { id: 'li2', value: 'LI', left: 'c2', right: 'b2', sub: 'eggs', tone: tones.li2 },
      { id: 'c2', value: 'CHK', tone: tones.c2 },
      { id: 'b2', value: 'BTN', tone: tones.b2 },
    );
  }
  return { kind: 'tree', id: 'dom', label: 'the page', root: 'ul', nodes };
};

const html = `<main class="app">
  <h1>Todos</h1>
  <form id="add-form">
    <label for="new-todo">New todo</label>
    <input id="new-todo" type="text" autocomplete="off">
    <button type="submit">Add</button>
  </form>
  <div class="filters" role="group" aria-label="Show">
    <button type="button" data-filter="all">All</button>
    <button type="button" data-filter="active">Active</button>
    <button type="button" data-filter="done">Done</button>
  </div>
  <ul id="todo-list"></ul>
  <p class="count" role="status" aria-live="polite"></p>
</main>
`;

const starterCss = `body {
  font-family: system-ui, sans-serif;
  padding: 24px;
}

.app {
  max-width: 360px;
}

#add-form {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}

#add-form label {
  width: 100%;
  font-size: 14px;
}

#add-form input {
  flex: 1;
  padding: 6px 8px;
}

.filters {
  display: flex;
  gap: 6px;
  margin: 14px 0;
}

#todo-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.todo {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 0;
  border-bottom: 1px solid #e3e3ea;
}

.todo span {
  flex: 1;
}

.todo .delete {
  border: 0;
  background: none;
  font-size: 18px;
  cursor: pointer;
  color: #8a8a99;
}

.count {
  color: #55556a;
  font-size: 14px;
}
`;

const solutionCss = `${starterCss}
.todo.done span {
  text-decoration: line-through;
  color: #8a8a99;
}

.filters button[aria-pressed="true"] {
  background: #3b6ef5;
  color: #fff;
}

.todo .delete:focus-visible,
.filters button:focus-visible {
  outline: 3px solid #3b6ef5;
  outline-offset: 2px;
}
`;

const starterJs = `// Add todos from the form. Handle toggle and delete with ONE click listener on the list.
const form = document.querySelector('#add-form');
const input = document.querySelector('#new-todo');
const list = document.querySelector('#todo-list');

let todos = [];
let nextId = 1;
`;

const solutionJs = `const form = document.querySelector('#add-form');
const input = document.querySelector('#new-todo');
const list = document.querySelector('#todo-list');
const filters = document.querySelector('.filters');
const filterButtons = Array.from(filters.querySelectorAll('button'));
const count = document.querySelector('.count');

let todos = [];
let nextId = 1;
let filter = 'all';

function isShown(todo) {
  if (filter === 'active') return !todo.done;
  if (filter === 'done') return todo.done;
  return true;
}

// Rebuild the list from the data. Items are plain elements with no listeners of their own.
function render() {
  list.innerHTML = '';
  for (const todo of todos.filter(isShown)) {
    const item = document.createElement('li');
    item.className = todo.done ? 'todo done' : 'todo';
    item.dataset.id = String(todo.id);

    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = todo.done;
    box.setAttribute('aria-label', todo.text);

    const label = document.createElement('span');
    label.textContent = todo.text;

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'delete';
    del.setAttribute('aria-label', 'Delete ' + todo.text);
    del.textContent = '\\u00d7';

    item.append(box, label, del);
    list.appendChild(item);
  }

  for (const button of filterButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
  }

  // The status element stays in the page; only its text changes, so screen readers announce it.
  const left = todos.filter((todo) => !todo.done).length;
  count.textContent = left + (left === 1 ? ' item left' : ' items left');
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  todos.push({ id: nextId++, text, done: false });
  input.value = '';
  render();
});

// The one listener for every item, including items that do not exist yet.
list.addEventListener('click', (event) => {
  const item = event.target.closest('li');
  if (!item) return;
  const id = item.dataset.id;
  if (event.target.closest('.delete')) {
    todos = todos.filter((todo) => String(todo.id) !== id);
    render();
  } else if (event.target.closest('input[type="checkbox"]')) {
    const todo = todos.find((t) => String(t.id) === id);
    todo.done = !todo.done;
    render();
    // render replaced the checkbox, so give keyboard users their place back
    const again = list.querySelector('li[data-id="' + id + '"] input');
    if (again) again.focus();
  }
});

// One listener on the filter group too.
filters.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  filter = button.dataset.filter;
  render();
});

render();
`;

const setup = `// Counts every addEventListener call so a test can see where listeners were attached.
(function () {
  window.__listeners = [];
  const add = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (type) {
    window.__listeners.push({ type: type, target: this });
    return add.apply(this, arguments);
  };
})();
`;

const lesson: InterviewLesson = {
  kind: 'lesson',
  slug: 'event-delegation',
  title: 'Event delegation: a todo list',
  module: 'browser-coding',
  topic: 'Event delegation',
  difficulty: 'easy',
  minutes: 25,
  youllLearn: [
    'Why a handler on every button breaks for items added later',
    'How events bubble, and what event.target tells you',
    'Using closest() to find the control and the item',
    'Filters and a live count without adding more listeners',
  ],

  problem: {
    statement: [
      'A small team tool needs a todo list in plain HTML, CSS and JS, with no framework. A form adds a todo. Each todo has a checkbox that marks it done and a delete button that removes it.',
      'Handle the clicks on the items with a single listener on the list, not one per item, so todos added later work too. Expect follow-ups once the basics work: filter buttons, and a count of what is left that screen readers announce.',
    ],
    examples: [
      { input: 'Type "Buy milk", press Add', output: 'One item appears and the field is empty' },
      { input: 'Tick its checkbox, then press Delete Buy milk', output: 'It is marked done, then it is gone' },
    ],
    constraints: ['Plain HTML, CSS and JS, no framework', 'One click listener on the list for every item', 'Items are created by your JS after the page loads'],
  },

  steps: [
    {
      kind: 'concept',
      title: 'A list to wire up',
      body: [
        'A todo list has a form to add items, and every item has a checkbox and a delete button. The page is a tree of elements: a `ul`, its `li` items, and the controls inside them.',
        'Every click you care about lands on a leaf near the bottom of that tree.',
      ],
      scene: {
        structures: [dom()],
        caption: 'One item, two controls',
        leet: { at: 'dom/c1' },
      },
    },
    {
      kind: 'concept',
      title: 'One handler per button',
      body: [
        'The first plan: at load, loop over every checkbox and delete button and attach a handler. It works, until the user adds a todo.',
        'The new item\'s controls did not exist at load, so nothing listens to them. You would have to attach handlers again on every add, and remember to every time.',
      ],
      quiz: {
        question: 'You attached a click handler to each delete button at page load. The user then adds a new todo. What happens when they click its delete button?',
        options: ['It is removed as usual', 'Nothing, the new button has no handler', 'The first todo is deleted instead'],
        answer: 1,
        explain: 'A listener belongs to the element it was added to. A button created later starts with none, unless your code attaches one.',
      },
      scene: {
        structures: [dom({ c1: 'compare', b1: 'compare', c2: 'bad', b2: 'bad' }, { second: true })],
        vars: [{ name: 'listeners', value: 2 }],
        caption: 'The new item has no handlers',
        leet: { pose: 'oops', at: 'dom/b2' },
      },
    },
    {
      kind: 'concept',
      title: 'Clicks bubble up',
      body: [
        'A click does not stay on the button. After the button\'s own listeners run, the event bubbles to its parent, then the next parent, up to the document.',
        'So a listener on the list hears every click inside it, whichever control was pressed, and whenever that control was created.',
      ],
      leet: { pose: 'hint', says: 'Picture the click as a bubble rising through the tree.' },
      scene: {
        structures: [dom({ b1: 'active', li1: 'active', ul: 'active' }, { second: true })],
        flows: [
          { from: 'dom/b1', to: 'dom/li1', tone: 'active' },
          { from: 'dom/li1', to: 'dom/ul', tone: 'active' },
        ],
        caption: 'The click rises from the button to the list',
        leet: { at: 'dom/li2' },
      },
    },
    {
      kind: 'concept',
      title: 'One listener on the list',
      body: [
        'Attach a single click listener to the `ul`. Inside it, `event.target` is the element that was actually clicked, here the delete button.',
        'The handler decides what to do from the target, so it never needs to know in advance which item was pressed.',
      ],
      scene: {
        structures: [dom({ ul: 'good', b1: 'active' }, { second: true })],
        vars: [
          { name: 'listeners', value: 1 },
          { name: 'target', value: 'BTN', tone: 'active' },
        ],
        caption: 'The list listens, the target says who',
        leet: { at: 'dom/li2' },
      },
    },
    {
      kind: 'concept',
      title: 'Find the control with closest',
      body: [
        'Targets can sit deeper than the control. If the delete button holds an icon, a click on it targets the icon.',
        '`target.closest(\'button\')` climbs to the nearest matching ancestor, and `closest(\'li\')` finds the item. If it returns null, the click was somewhere else, so do nothing.',
      ],
      quiz: {
        question: 'The delete button contains a span with an X, and the user clicks the X. What is event.target?',
        options: ['The button', 'The span', 'The list'],
        answer: 1,
        explain: 'The target is the deepest element under the pointer, here the span. It then bubbles through the button to the list, so use closest to reach the control.',
      },
      leet: { pose: 'hint', says: 'closest returns null when nothing matches. Check before you use it.' },
      scene: {
        structures: [dom({ x: 'active', b1: 'compare', li1: 'compare' }, { second: true, icon: true })],
        vars: [{ name: 'target', value: 'X', tone: 'active' }],
        caption: 'target is the X, closest finds the rest',
        leet: { at: 'dom/li2' },
      },
    },
    {
      kind: 'concept',
      title: 'New items need nothing extra',
      body: [
        'Now the user adds a second todo. Its controls are brand new elements, but they sit inside the same list, so their clicks bubble to the same listener.',
        'Nothing to attach when an item arrives, and nothing to clean up when it is deleted.',
      ],
      scene: {
        structures: [dom({ c2: 'active', li2: 'active', ul: 'active' }, { second: true, icon: true })],
        flows: [
          { from: 'dom/c2', to: 'dom/li2', tone: 'active' },
          { from: 'dom/li2', to: 'dom/ul', tone: 'active' },
        ],
        vars: [{ name: 'listeners', value: 1 }],
        caption: 'Same listener, new item',
        leet: { at: 'dom/li1' },
      },
    },
    {
      kind: 'challenge',
      title: 'Build the todo list',
      body: [
        'Build the todo list in the workspace with one click listener on the list. Part 1 adds, toggles and deletes. Later parts add filters and a live count.',
      ],
      leet: { pose: 'hint', says: 'Add a todo, then delete it. If both work, late items work too.' },
    },
    {
      kind: 'recap',
      title: 'Recap',
      body: ['Delegation puts one listener high in the tree and lets events bubble up to it.'],
      takeaways: [
        'Listeners belong to elements. New elements start with none.',
        'Events bubble, so a parent hears clicks from its children.',
        '`event.target` is the deepest element clicked, so use `closest()` to find the control and the item.',
        'One listener on the list covers every item, now and later.',
      ],
      complexity: { time: 'O(1) per click, plus finding the item', space: 'O(1) listeners for n items' },
      scene: {
        structures: [dom({ ul: 'good', li1: 'good', b1: 'good' }, { second: true })],
        vars: [{ name: 'listeners', value: 1, tone: 'good' }],
        caption: 'One listener, every item',
        leet: { at: 'dom/li2' },
      },
    },
  ],

  workspace: {
    kind: 'ui',
    setup,
    starter: { html, css: starterCss, js: starterJs },
    solution: { html, css: solutionCss, js: solutionJs },
    hints: [
      'Keep a `todos` array and a `render()` that rebuilds the list from it. Each `li` holds a checkbox with `aria-label` set to the text, a span and a button with `aria-label` "Delete " plus the text. Store the todo id in `data-id`.',
      'Listen once with `list.addEventListener(\'click\', ...)`. Use `event.target.closest(\'.delete\')` and `closest(\'input[type="checkbox"]\')` to see which control was hit, and `closest(\'li\')` to read the id.',
      'Filters are one more delegated listener on the group. Keep a `filter` variable, show only matching todos in `render()`, and count the unfinished ones from the whole `todos` array, not from what is shown.',
    ],
    parts: [
      {
        title: 'Add, toggle and delete',
        brief: [
          'Submitting the form adds a todo as an `li` in the list, then clears the field. Blank text adds nothing. Each item has a checkbox named after the todo ("Buy milk") and a button named "Delete Buy milk".',
          'Ticking the checkbox puts the class `done` on the `li` and checks the box. Delete removes only that item. Use one click listener on the list, no listeners on the items.',
        ],
        tests: [
          {
            name: 'the form adds a todo',
            code: `await type(getByLabelText('New todo'), 'Buy milk');
await click(getByRole('button', { name: 'Add' }));
getByRole('checkbox', { name: 'Buy milk' }); // throws if the item is missing
expect(getAllByRole('listitem')).toHaveLength(1);
expect(getByLabelText('New todo').value).toBe('');`,
          },
          {
            name: 'pressing enter in the field adds too',
            code: `const field = getByLabelText('New todo');
await type(field, 'Walk dog');
await press('Enter', field);
expect(getAllByRole('listitem')).toHaveLength(1);
getByRole('checkbox', { name: 'Walk dog' });`,
          },
          {
            name: 'blank text adds nothing',
            code: `await type(getByLabelText('New todo'), '   ');
await click(getByRole('button', { name: 'Add' }));
expect(getAllByRole('listitem')).toHaveLength(0);`,
          },
          {
            name: 'ticking a checkbox marks the todo done',
            code: `await type(getByLabelText('New todo'), 'Buy milk');
await click(getByRole('button', { name: 'Add' }));
await click(getByRole('checkbox', { name: 'Buy milk' }));
// look the item up again: a page may rebuild its elements
const box = getByRole('checkbox', { name: 'Buy milk' });
expect(box.closest('li').classList.contains('done')).toBe(true);
expect(box.checked).toBe(true);
// a second click undoes it
await click(getByRole('checkbox', { name: 'Buy milk' }));
expect(getByRole('checkbox', { name: 'Buy milk' }).closest('li').classList.contains('done')).toBe(false);`,
          },
          {
            name: 'toggling one todo leaves the others alone',
            code: `const field = getByLabelText('New todo');
for (const text of ['Buy milk', 'Walk dog']) {
  await type(field, text);
  await click(getByRole('button', { name: 'Add' }));
}
await click(getByRole('checkbox', { name: 'Walk dog' }));
expect(getByRole('checkbox', { name: 'Walk dog' }).checked).toBe(true);
expect(getByRole('checkbox', { name: 'Buy milk' }).checked).toBe(false);`,
          },
          {
            name: 'delete removes only that todo',
            code: `const field = getByLabelText('New todo');
for (const text of ['Buy milk', 'Walk dog', 'Pay rent']) {
  await type(field, text);
  await click(getByRole('button', { name: 'Add' }));
}
await click(getByRole('button', { name: 'Delete Walk dog' }));
expect(getAllByRole('listitem')).toHaveLength(2);
getByRole('checkbox', { name: 'Buy milk' });
getByRole('checkbox', { name: 'Pay rent' });`,
          },
          {
            name: 'todos added later still respond',
            code: `// Trap: handlers attached once at load never see items created afterwards.
const field = getByLabelText('New todo');
await type(field, 'First');
await click(getByRole('button', { name: 'Add' }));
await type(field, 'Second');
await click(getByRole('button', { name: 'Add' }));
await click(getByRole('checkbox', { name: 'Second' }));
expect(getByRole('checkbox', { name: 'Second' }).checked).toBe(true);
await click(getByRole('button', { name: 'Delete First' }));
expect(getAllByRole('listitem')).toHaveLength(1);`,
          },
          {
            name: 'items carry no listeners of their own',
            code: `// Delegation means no addEventListener call on anything inside the list.
const field = getByLabelText('New todo');
for (const text of ['Buy milk', 'Walk dog', 'Pay rent']) {
  await type(field, text);
  await click(getByRole('button', { name: 'Add' }));
}
const list = getByRole('list');
const onItems = window.__listeners.filter((l) => l.target.nodeType === 1 && l.target !== list && list.contains(l.target));
expect(onItems).toHaveLength(0);`,
          },
        ],
      },
      {
        title: 'Filter with aria-pressed',
        brief: [
          'New requirement: the page has three filter buttons named "All", "Active" and "Done". The pressed one has `aria-pressed="true"` and the others "false". "All" starts pressed.',
          'Active shows unfinished todos, Done shows finished ones, All shows everything. Filtering only changes what is shown: finished state and order must survive a switch back to All.',
        ],
        tests: [
          {
            name: 'the first filter starts pressed',
            code: `expect(getAllByRole('button', { pressed: true })).toHaveLength(1);
getByRole('button', { name: 'All', pressed: true });
getByRole('button', { name: 'Active', pressed: false });`,
          },
          {
            name: 'clicking a filter presses only it',
            code: `await click(getByRole('button', { name: 'Done' }));
expect(getAllByRole('button', { pressed: true })).toHaveLength(1);
getByRole('button', { name: 'Done', pressed: true });
getByRole('button', { name: 'All', pressed: false });`,
          },
          {
            name: 'the active filter hides finished todos',
            code: `const field = getByLabelText('New todo');
for (const text of ['Buy milk', 'Walk dog', 'Pay rent']) {
  await type(field, text);
  await click(getByRole('button', { name: 'Add' }));
}
await click(getByRole('checkbox', { name: 'Walk dog' }));
await click(getByRole('button', { name: 'Active' }));
expect(getAllByRole('listitem')).toHaveLength(2);
expect(queryByRole('checkbox', { name: 'Walk dog' })).toBeNull();`,
          },
          {
            name: 'the done filter shows only finished todos',
            code: `const field = getByLabelText('New todo');
for (const text of ['Buy milk', 'Walk dog']) {
  await type(field, text);
  await click(getByRole('button', { name: 'Add' }));
}
await click(getByRole('checkbox', { name: 'Walk dog' }));
await click(getByRole('button', { name: 'Done' }));
expect(getAllByRole('listitem')).toHaveLength(1);
getByRole('checkbox', { name: 'Walk dog', checked: true });`,
          },
          {
            name: 'switching back keeps every todo and its state',
            code: `// Trap: deleting hidden todos from the data loses them for good.
const field = getByLabelText('New todo');
for (const text of ['Buy milk', 'Walk dog', 'Pay rent']) {
  await type(field, text);
  await click(getByRole('button', { name: 'Add' }));
}
await click(getByRole('checkbox', { name: 'Walk dog' }));
await click(getByRole('button', { name: 'Active' }));
await click(getByRole('button', { name: 'All' }));
expect(getAllByRole('checkbox').map((box) => box.checked)).toEqual([false, true, false]);
expect(getAllByRole('listitem')).toHaveLength(3);`,
          },
          {
            name: 'a new todo respects the current filter',
            code: `await click(getByRole('button', { name: 'Done' }));
await type(getByLabelText('New todo'), 'Buy milk');
await click(getByRole('button', { name: 'Add' }));
expect(getAllByRole('listitem')).toHaveLength(0); // not done, so hidden under Done
await click(getByRole('button', { name: 'All' }));
getByRole('checkbox', { name: 'Buy milk' });`,
          },
          {
            name: 'ticking in the active view removes the todo from view',
            code: `await type(getByLabelText('New todo'), 'Buy milk');
await click(getByRole('button', { name: 'Add' }));
await click(getByRole('button', { name: 'Active' }));
await click(getByRole('checkbox', { name: 'Buy milk' }));
expect(getAllByRole('listitem')).toHaveLength(0);
await click(getByRole('button', { name: 'Done' }));
getByRole('checkbox', { name: 'Buy milk', checked: true });`,
          },
        ],
      },
      {
        title: 'Announce the items left',
        brief: [
          'New requirement: a screen reader should hear how many todos are unfinished. The page has a status element (`role="status"`, `aria-live="polite"`). Keep its text current: "0 items left", "1 item left", "2 items left".',
          'Count every unfinished todo, whatever the filter shows. Update the text in place: do not replace the status element itself, or announcements can be lost.',
        ],
        tests: [
          {
            name: 'starts at 0 items left',
            code: `expect(getByRole('status').textContent.trim()).toBe('0 items left');`,
          },
          {
            name: 'counts unfinished todos',
            code: `const field = getByLabelText('New todo');
for (const text of ['Buy milk', 'Walk dog', 'Pay rent']) {
  await type(field, text);
  await click(getByRole('button', { name: 'Add' }));
}
expect(getByRole('status').textContent.trim()).toBe('3 items left');
await click(getByRole('checkbox', { name: 'Walk dog' }));
expect(getByRole('status').textContent.trim()).toBe('2 items left');`,
          },
          {
            name: 'says 1 item left, not 1 items',
            code: `await type(getByLabelText('New todo'), 'Buy milk');
await click(getByRole('button', { name: 'Add' }));
expect(getByRole('status').textContent.trim()).toBe('1 item left');`,
          },
          {
            name: 'deleting an unfinished todo lowers the count',
            code: `// Deleting a finished todo must not change the count: it was not counted.
const field = getByLabelText('New todo');
for (const text of ['Buy milk', 'Walk dog', 'Pay rent']) {
  await type(field, text);
  await click(getByRole('button', { name: 'Add' }));
}
await click(getByRole('checkbox', { name: 'Walk dog' }));
await click(getByRole('button', { name: 'Delete Walk dog' }));
expect(getByRole('status').textContent.trim()).toBe('2 items left');
await click(getByRole('button', { name: 'Delete Buy milk' }));
expect(getByRole('status').textContent.trim()).toBe('1 item left');`,
          },
          {
            name: 'the count ignores the filter',
            code: `// Trap: counting the visible items instead of the unfinished ones.
const field = getByLabelText('New todo');
for (const text of ['Buy milk', 'Walk dog', 'Pay rent']) {
  await type(field, text);
  await click(getByRole('button', { name: 'Add' }));
}
await click(getByRole('checkbox', { name: 'Walk dog' }));
await click(getByRole('button', { name: 'Done' }));
expect(getByRole('status').textContent.trim()).toBe('2 items left');`,
          },
          {
            name: 'the live region element is kept',
            code: `// Trap: rebuilding the container that holds the status makes screen readers miss the change.
const region = getByRole('status');
expect(region.getAttribute('aria-live')).toBe('polite');
await type(getByLabelText('New todo'), 'Buy milk');
await click(getByRole('button', { name: 'Add' }));
await click(getByRole('checkbox', { name: 'Buy milk' }));
expect(getByRole('status')).toBe(region);
expect(region.textContent.trim()).toBe('0 items left');`,
          },
        ],
      },
    ],
  },
};

export default lesson;
