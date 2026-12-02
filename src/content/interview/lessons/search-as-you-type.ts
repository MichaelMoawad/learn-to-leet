// Interview lesson, UI workspace (SPEC 10). Search as you type in plain JS: debounce, stale answers,
// and a keyboard-driven combobox. `setup` defines a fake window.api.search whose answers take
// api.delays[query] ms (default 120) on the fake clock, so a test can make an early query slow and a
// later one fast, and api.calls lists the queries that were sent. No em or en dashes in this file.
import type { ArrayStructure, QueueStructure, Tone } from '../../schema';
import type { InterviewLesson } from '../../interview-schema';

/** The characters typed so far. */
const typed = (cells: { value: string; tone?: Tone }[]): ArrayStructure => ({
  kind: 'array',
  id: 'typed',
  label: 'typed',
  indices: false,
  cells: cells.map((c, i) => ({ id: 'k' + (i + 1), value: c.value, tone: c.tone })),
});

/** Searches sent to the server, oldest first. */
const sent = (items: { id: string; value: string; tone?: Tone; sub?: string }[]): QueueStructure => ({
  kind: 'queue',
  id: 'sent',
  label: 'sent',
  items,
});

/** What the results area shows right now. */
const screen = (value: string, tone?: Tone): ArrayStructure => ({
  kind: 'array',
  id: 'screen',
  label: 'on screen',
  indices: false,
  cells: [{ id: 'show', value, tone }],
});

const html = `<main class="search">
  <label for="search">Search recipes</label>
  <input id="search" type="text" autocomplete="off" placeholder="Try apple or soup">
  <p id="status" role="status" aria-live="polite"></p>
  <ul id="results" aria-label="Results"></ul>
</main>
`;

const starterCss = `body {
  font-family: system-ui, sans-serif;
  padding: 24px;
}

.search {
  max-width: 340px;
  position: relative;
}

.search label {
  display: block;
  font-size: 14px;
  margin-bottom: 4px;
}

.search input {
  width: 100%;
  box-sizing: border-box;
  padding: 8px 10px;
  font-size: 16px;
}

#status {
  min-height: 1.2em;
  margin: 6px 0;
  color: #55556a;
  font-size: 14px;
}

#results {
  list-style: none;
  margin: 0;
  padding: 0;
  border-radius: 6px;
}

#results li {
  padding: 8px 10px;
  border-bottom: 1px solid #e3e3ea;
}
`;

const solutionCss = `${starterCss}
#results[hidden] {
  display: none;
}

#results li[aria-selected="true"] {
  background: #3b6ef5;
  color: #fff;
}
`;

const starterJs = `// Search while the user types: wait for a pause, call window.api.search(query), show the answers.
const input = document.querySelector('#search');
const results = document.querySelector('#results');
const status = document.querySelector('#status');
`;

const solutionJs = `const DEBOUNCE_MS = 300;

const input = document.querySelector('#search');
const results = document.querySelector('#results');
const status = document.querySelector('#status');

let timer = null; // the pending debounce timer
let latest = 0;   // the number of the newest search, older answers are stale
let active = -1;  // index of the highlighted option, -1 for none

// The combobox wiring: the input controls the listbox of options.
input.setAttribute('role', 'combobox');
input.setAttribute('aria-controls', 'results');
input.setAttribute('aria-expanded', 'false');
input.setAttribute('aria-autocomplete', 'list');
results.setAttribute('role', 'listbox');

function setActive(index) {
  const options = Array.from(results.children);
  active = index;
  options.forEach((option, i) => option.setAttribute('aria-selected', String(i === index)));
  if (index >= 0) input.setAttribute('aria-activedescendant', options[index].id);
  else input.removeAttribute('aria-activedescendant');
}

// Draw a list of names. A new list always starts with nothing highlighted.
function show(names, query) {
  results.innerHTML = '';
  names.forEach((name, i) => {
    const option = document.createElement('li');
    option.id = 'result-' + i;
    option.setAttribute('role', 'option');
    option.textContent = name;
    results.appendChild(option);
  });
  results.hidden = names.length === 0;
  input.setAttribute('aria-expanded', String(names.length > 0));
  status.textContent = query && names.length === 0 ? 'No results' : '';
  setActive(-1);
}

async function run(query) {
  const id = ++latest;                        // this search is now the newest
  const names = await window.api.search(query);
  if (id !== latest) return;                  // a newer search started meanwhile: drop this answer
  show(names, query);
}

input.addEventListener('input', () => {
  clearTimeout(timer);
  const query = input.value.trim();
  if (!query) {
    latest++;                                 // an answer still on its way is now stale
    show([], '');
    return;
  }
  timer = setTimeout(() => run(query), DEBOUNCE_MS);
});

input.addEventListener('keydown', (event) => {
  const count = results.children.length;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    if (!count) return;
    event.preventDefault();                   // keep the caret where it is
    const step = event.key === 'ArrowDown' ? 1 : -1;
    const next = active === -1 ? (step === 1 ? 0 : count - 1) : (active + step + count) % count;
    setActive(next);
  } else if (event.key === 'Enter' && active >= 0) {
    event.preventDefault();
    input.value = results.children[active].textContent;
    clearTimeout(timer);
    latest++;                                 // no late answer may reopen the list
    show([], '');
  }
});

show([], '');
`;

const setup = `// A fake recipe search. Answers take api.delays[query] ms (default 120), so a test can make one
// query slow and another fast. api.calls lists every query that was sent, oldest first.
(function () {
  const RECIPES = [
    'Apple crumble', 'Apple pie', 'Maple pancakes', 'Banana bread', 'Beef stew', 'Blueberry muffins',
    'Carrot cake', 'Chicken curry', 'Lemon tart', 'Lentil soup', 'Pea soup', 'Pumpkin soup',
  ];
  const api = { calls: [], delays: {} };
  api.search = function (query) {
    api.calls.push(query);
    const delay = query in api.delays ? api.delays[query] : 120;
    return new Promise(function (resolve) {
      setTimeout(function () {
        const q = query.toLowerCase();
        resolve(RECIPES.filter(function (name) { return name.toLowerCase().includes(q); }));
      }, delay);
    });
  };
  window.api = api;
})();
`;

const lesson: InterviewLesson = {
  kind: 'lesson',
  slug: 'search-as-you-type',
  title: 'Search as you type',
  module: 'browser-coding',
  topic: 'Debounce and stale results',
  difficulty: 'medium',
  minutes: 30,
  youllLearn: [
    'Debouncing input so one pause means one search',
    'Why answers can arrive out of order, and how to ignore stale ones',
    'Showing results and a clear "No results" message',
    'The combobox pattern: arrow keys with aria-activedescendant',
  ],

  problem: {
    statement: [
      'A recipe site has a search box. As the user types, show matching recipes below it. The page gives you a fake `window.api.search(query)` that returns a promise of recipe names, and you build the box in plain HTML, CSS and JS with no framework.',
      'Do not search on every keystroke: wait until typing pauses. Answers can arrive in any order, so an old answer must never replace a newer one. Expect follow-ups, including keyboard support.',
    ],
    examples: [
      { input: 'Type "soup", then pause', output: 'One search for "soup", results "Lentil soup" and "Pea soup"' },
      { input: 'Type "zzz", then pause', output: 'The status line says "No results"' },
    ],
    constraints: ['Plain HTML, CSS and JS, no framework', 'Wait 300 ms after the last keystroke before searching', 'Answers to older searches may arrive after newer ones'],
  },

  steps: [
    {
      kind: 'concept',
      title: 'Results while you type',
      body: [
        'A search box should show answers as the user types, so they never need a Search button. The input fires an event for every key, and each event could start a search.',
        'Our user types "app" in well under a second, and the page has to decide what to do with those three keystrokes.',
      ],
      scene: {
        structures: [typed([{ value: 'a' }, { value: 'p' }, { value: 'p' }])],
        caption: 'Three keystrokes, one search wanted',
        leet: { at: 'typed/k3' },
      },
    },
    {
      kind: 'concept',
      title: 'A search per keystroke',
      body: [
        'The simplest plan: call the search from the input event. Three keys send three requests, "a", "ap" and "app".',
        'Two of them are thrown away the moment the next key lands. The server does triple the work, and the page redraws results nobody has time to read.',
      ],
      scene: {
        structures: [
          typed([{ value: 'a', tone: 'bad' }, { value: 'p', tone: 'bad' }, { value: 'p' }]),
          sent([
            { id: 'r1', value: 'a', tone: 'bad' },
            { id: 'r2', value: 'ap', tone: 'bad' },
            { id: 'r3', value: 'app' },
          ]),
        ],
        vars: [{ name: 'requests', value: 3, tone: 'bad' }],
        caption: 'Most of these requests are wasted',
        leet: { pose: 'oops', at: 'sent/r3' },
      },
    },
    {
      kind: 'concept',
      title: 'Wait for a pause',
      body: [
        'Debounce: on every keystroke, cancel the pending timer and start a new one for 300 ms. Only when the user stops for that long does the timer fire and run the search.',
        'Each key pushes the search back, so a burst of typing ends in exactly one request.',
      ],
      quiz: {
        question: 'The user types "a", 150 ms later types "p", then stops. With a 300 ms debounce, when does the search for "ap" start?',
        options: ['300 ms after the first key', '450 ms after the first key', '150 ms after the second key'],
        answer: 1,
        explain: 'The "p" at 150 ms cancels the first timer and starts a fresh 300 ms one, so the search runs at 150 plus 300, which is 450 ms after the first key.',
      },
      leet: { pose: 'hint', says: 'Every new key cancels the old timer first. Forget that and you get extra searches.' },
      scene: {
        structures: [typed([{ value: 'a', tone: 'muted' }, { value: 'p', tone: 'active' }])],
        vars: [{ name: 'timer', value: 300, tone: 'active' }],
        caption: 'Each key restarts the timer',
        leet: { at: 'typed/k2' },
      },
    },
    {
      kind: 'concept',
      title: 'Two searches in flight',
      body: [
        'The user pauses after "ap" and a search starts. It is slow, 600 ms. They type another "p", pause, and the search for "app" starts. That one takes 100 ms.',
        '"app" answers first and the screen shows it. So far, correct.',
      ],
      scene: {
        structures: [
          typed([{ value: 'a' }, { value: 'p' }, { value: 'p' }]),
          sent([
            { id: 'r1', value: 'ap', tone: 'compare', sub: 'slow' },
            { id: 'r2', value: 'app', tone: 'visited', sub: 'fast' },
          ]),
          screen('app', 'good'),
        ],
        vars: [{ name: 'query', value: 'app' }],
        caption: 'The fast answer lands first',
        leet: { at: 'screen/show' },
      },
    },
    {
      kind: 'concept',
      title: 'The slow answer lands last',
      body: [
        'Now the old "ap" answer finally arrives. A naive handler draws whatever comes in, so it overwrites the screen with results for "ap".',
        'The user typed "app" but sees something else. It only happens when answers swap places, which is why it slips through testing.',
      ],
      quiz: {
        question: 'The latest query is "app". The answer for "ap" arrives late. What should the page do?',
        options: ['Draw it, it is still a valid answer', 'Ignore it, a newer search exists', 'Draw both lists together'],
        answer: 1,
        explain: 'The user is looking at "app" and asked for nothing else. An answer to an older question is stale, so drop it, even though it is correct for its own query.',
      },
      scene: {
        structures: [
          typed([{ value: 'a' }, { value: 'p' }, { value: 'p' }]),
          sent([
            { id: 'r1', value: 'ap', tone: 'visited', sub: 'slow' },
            { id: 'r2', value: 'app', tone: 'visited', sub: 'fast' },
          ]),
          screen('ap', 'bad'),
        ],
        vars: [
          { name: 'query', value: 'app' },
          { name: 'answer', value: 'ap', tone: 'bad' },
        ],
        caption: 'The late answer overwrites the screen',
        leet: { pose: 'oops', at: 'screen/show' },
      },
    },
    {
      kind: 'concept',
      title: 'Number each search',
      body: [
        'Give every search a number: `const id = ++latest`. When its answer arrives, compare. If `id !== latest`, a newer search has started, so return without drawing.',
        'Clearing the box should bump `latest` too, so an answer still on its way cannot reappear.',
      ],
      leet: { pose: 'hint', says: 'Compare after the await, not before. The check must see what changed meanwhile.' },
      scene: {
        structures: [
          typed([{ value: 'a' }, { value: 'p' }, { value: 'p' }]),
          sent([
            { id: 'r1', value: 'ap', tone: 'muted', sub: 'stale' },
            { id: 'r2', value: 'app', tone: 'visited' },
          ]),
          screen('app', 'good'),
        ],
        vars: [
          { name: 'latest', value: 2 },
          { name: 'id', value: 1, tone: 'bad' },
        ],
        caption: 'id 1 is not latest, so it is dropped',
        leet: { at: 'screen/show' },
      },
    },
    {
      kind: 'concept',
      title: 'Keys without moving focus',
      body: [
        'For keyboard users, give the input `role="combobox"` and the results `role="listbox"` with `role="option"` items. Focus never leaves the input.',
        'The highlighted option is named by `aria-activedescendant`, the id of that option. ArrowDown and ArrowUp move it, and Enter picks it.',
      ],
      scene: {
        structures: [
          {
            kind: 'array',
            id: 'options',
            label: 'options',
            indices: false,
            cells: [
              { id: 'o1', value: 'o1', sub: 'crumble' },
              { id: 'o2', value: 'o2', sub: 'pie', tone: 'active' },
            ],
            pointers: [{ id: 'active', at: 1 }],
          },
        ],
        vars: [
          { name: 'focus', value: 'input' },
          { name: 'aria-activedescendant', value: 'o2', tone: 'active' },
        ],
        caption: 'Focus stays in the input',
        leet: { at: 'options/o1' },
      },
    },
    {
      kind: 'challenge',
      title: 'Build the search box',
      body: [
        'Build the search box in the workspace. Part 1 debounces and renders results. Part 2 ignores stale answers. Part 3 adds the keyboard.',
        'The fake api lets the tests delay each query, so read each part\'s brief for the exact names they look for.',
      ],
      leet: { pose: 'hint', says: 'Get one clean search working first, then make it survive a slow answer.' },
    },
    {
      kind: 'recap',
      title: 'Recap',
      body: ['Search as you type is three small ideas stacked together: wait, check, then make it usable by keyboard.'],
      takeaways: [
        'Debounce: each keystroke cancels the timer, only a pause starts a search.',
        'Answers can arrive out of order. Number each search and drop answers that are not the latest.',
        'Clearing the box counts as a newer search, so bump the number there too.',
        'A combobox keeps focus in the input and points at the active option with `aria-activedescendant`.',
      ],
      complexity: { time: 'O(1) per keystroke, one search per pause', space: 'O(r) for r results shown' },
      scene: {
        structures: [
          typed([{ value: 'a' }, { value: 'p' }, { value: 'p' }]),
          sent([
            { id: 'r1', value: 'ap', tone: 'muted' },
            { id: 'r2', value: 'app', tone: 'visited' },
          ]),
          screen('app', 'good'),
        ],
        vars: [{ name: 'latest', value: 2, tone: 'good' }],
        caption: 'Only the newest answer is shown',
        leet: { at: 'screen/show' },
      },
    },
  ],

  workspace: {
    kind: 'ui',
    setup,
    starter: { html, css: starterCss, js: starterJs },
    solution: { html, css: solutionCss, js: solutionJs },
    hints: [
      'On every `input` event run `clearTimeout(timer)`, then start a new 300 ms `setTimeout` that runs the search and store it in `timer`. Trim the text first, and if it is empty clear the results and do not search at all.',
      'Number each search: `const id = ++latest` before you await `window.api.search`, and right after it return early if `id !== latest`. Bump `latest` when the box is emptied as well.',
      'Keep an `active` index. ArrowDown and ArrowUp change it (wrapping around), set `aria-selected` on the options and `aria-activedescendant` on the input, and call `preventDefault()`. On Enter with an active option, copy its text to the input and close the list.',
    ],
    parts: [
      {
        title: 'Debounce and show results',
        brief: [
          'Typing in the box labelled "Search recipes" calls `window.api.search(query)` only after 300 ms without typing, with the trimmed text. Render each name as an `li` inside `#results`.',
          'When there are no matches, put "No results" in the status element (`role="status"`). Clear the list and the message when the box is emptied, without searching.',
        ],
        tests: [
          {
            name: 'waits 300 ms before searching',
            code: `await type(getByLabelText('Search recipes'), 'ap');
await clock.tick(299);
expect(window.api.calls).toEqual([]);
await clock.tick(1);
expect(window.api.calls).toEqual(['ap']);`,
          },
          {
            name: 'a burst of typing sends one search',
            code: `// Trap: forgetting to cancel the earlier timer sends one search per pause shorter than 300 ms.
const box = getByLabelText('Search recipes');
await type(box, 'a');
await clock.tick(100);
await type(box, 'p');
await clock.tick(100);
await type(box, 'p');
await clock.tick(300);
expect(window.api.calls).toEqual(['app']);`,
          },
          {
            name: 'shows one item per matching recipe',
            code: `await type(getByLabelText('Search recipes'), 'soup');
await clock.tick(300 + 120);
const names = $$('#results li').map((li) => li.textContent.trim());
expect(names).toEqual(['Lentil soup', 'Pea soup', 'Pumpkin soup']);`,
          },
          {
            name: 'says no results when nothing matches',
            code: `await type(getByLabelText('Search recipes'), 'zzz');
await clock.tick(300 + 120);
expect($$('#results li')).toHaveLength(0);
expect(getByRole('status').textContent.trim()).toBe('No results');`,
          },
          {
            name: 'the no results message goes away with the next answer',
            code: `const box = getByLabelText('Search recipes');
await type(box, 'zzz');
await clock.tick(300 + 120);
await clear(box);
await type(box, 'pie');
await clock.tick(300 + 120);
expect(getByRole('status').textContent.trim()).toBe('');
expect($$('#results li').map((li) => li.textContent.trim())).toEqual(['Apple pie']);`,
          },
          {
            name: 'emptying the box clears results without searching',
            code: `// Trap: searching for the empty string, or leaving the old results behind.
const box = getByLabelText('Search recipes');
await type(box, 'soup');
await clock.tick(300 + 120);
await clear(box);
await clock.tick(1000);
expect($$('#results li')).toHaveLength(0);
expect(getByRole('status').textContent.trim()).toBe('');
expect(window.api.calls).toEqual(['soup']);`,
          },
        ],
      },
      {
        title: 'Ignore stale answers',
        brief: [
          'New requirement: answers can arrive out of order. `window.api.delays` maps a query to how many milliseconds its answer takes (default 120), so tests make "ap" slow and "app" fast.',
          'Only the answer to the newest search may be shown. An older answer that arrives late must change nothing, including after the box was emptied.',
        ],
        tests: [
          {
            name: 'a slow early answer does not overwrite a newer one',
            code: `// "ap" matches Maple pancakes too, so a leak of the stale answer shows up as an extra item.
window.api.delays = { ap: 600, app: 100 };
const box = getByLabelText('Search recipes');
await type(box, 'ap');
await clock.tick(300);    // the search for "ap" starts and will answer at 900 ms
await type(box, 'p');
await clock.tick(300);    // the search for "app" starts and answers at 700 ms
await clock.tick(100);
expect($$('#results li').map((li) => li.textContent.trim())).toEqual(['Apple crumble', 'Apple pie']);
await clock.tick(500);    // now the stale "ap" answer arrives
expect($$('#results li').map((li) => li.textContent.trim())).toEqual(['Apple crumble', 'Apple pie']);`,
          },
          {
            name: 'answers in order still show the latest',
            code: `const box = getByLabelText('Search recipes');
await type(box, 'lem');
await clock.tick(300 + 120);
await type(box, 'on');
await clock.tick(300 + 120);
expect($$('#results li').map((li) => li.textContent.trim())).toEqual(['Lemon tart']);`,
          },
          {
            name: 'a stale answer after clearing the box stays hidden',
            code: `window.api.delays = { ap: 600 };
const box = getByLabelText('Search recipes');
await type(box, 'ap');
await clock.tick(300);    // "ap" is on its way
await clear(box);
await clock.tick(1000);   // its answer arrives long after
expect($$('#results li')).toHaveLength(0);
expect(getByRole('status').textContent.trim()).toBe('');`,
          },
          {
            name: 'a stale answer does not hide a newer no results',
            code: `window.api.delays = { ap: 600, zzz: 100 };
const box = getByLabelText('Search recipes');
await type(box, 'ap');
await clock.tick(300);
await clear(box);
await type(box, 'zzz');
await clock.tick(300 + 100);
expect(getByRole('status').textContent.trim()).toBe('No results');
await clock.tick(500);    // the old "ap" answer lands
expect(getByRole('status').textContent.trim()).toBe('No results');
expect($$('#results li')).toHaveLength(0);`,
          },
        ],
      },
      {
        title: 'Keyboard combobox',
        brief: [
          'New requirement: make the box a combobox. The input has `role="combobox"`, `aria-controls` pointing at the results list (`role="listbox"`), and `aria-expanded` true while results show. Each result is an `option`.',
          'ArrowDown and ArrowUp move a highlight (`aria-selected="true"`) through the options, wrapping around, and `aria-activedescendant` names it. Focus stays in the input. Enter fills the input with the highlighted name and closes the list without searching again.',
        ],
        tests: [
          {
            name: 'the input is a combobox wired to the listbox',
            code: `const combo = getByRole('combobox', { name: 'Search recipes' });
expect(combo.getAttribute('aria-expanded')).toBe('false');
await type(combo, 'ap');
await clock.tick(300 + 120);
expect(combo.getAttribute('aria-expanded')).toBe('true');
const list = document.getElementById(combo.getAttribute('aria-controls'));
expect(list.getAttribute('role')).toBe('listbox');
expect(getAllByRole('option').map((o) => o.textContent.trim())).toEqual(['Apple crumble', 'Apple pie', 'Maple pancakes']);`,
          },
          {
            name: 'arrow down highlights the first option and keeps focus',
            code: `const combo = getByRole('combobox', { name: 'Search recipes' });
await type(combo, 'ap');
await clock.tick(300 + 120);
expect(combo.getAttribute('aria-activedescendant')).toBeNull();
await press('ArrowDown');
const first = getAllByRole('option')[0];
expect(combo.getAttribute('aria-activedescendant')).toBe(first.id);
expect(getAllByRole('option', { selected: true })).toEqual([first]);
expect(document.activeElement).toBe(combo); // focus never moves to the options`,
          },
          {
            name: 'arrow keys move the highlight and wrap around',
            code: `const combo = getByRole('combobox', { name: 'Search recipes' });
await type(combo, 'ap');
await clock.tick(300 + 120);
const [one, two, three] = getAllByRole('option');
await press('ArrowDown');
await press('ArrowDown');
expect(getAllByRole('option', { selected: true })).toEqual([two]);
await press('ArrowDown');
await press('ArrowDown'); // past the last one, back to the first
expect(getAllByRole('option', { selected: true })).toEqual([one]);
await press('ArrowUp');   // before the first one, to the last
expect(getAllByRole('option', { selected: true })).toEqual([three]);
expect(combo.getAttribute('aria-activedescendant')).toBe(three.id);`,
          },
          {
            name: 'enter picks the highlighted option',
            code: `const combo = getByRole('combobox', { name: 'Search recipes' });
await type(combo, 'ap');
await clock.tick(300 + 120);
await press('ArrowDown');
await press('ArrowDown');
await press('Enter');
expect(combo.value).toBe('Apple pie');
expect(getAllByRole('option')).toHaveLength(0);
expect(combo.getAttribute('aria-expanded')).toBe('false');
expect(combo.getAttribute('aria-activedescendant')).toBeNull();`,
          },
          {
            name: 'picking an option does not start another search',
            code: `// Trap: treating the filled-in value as new typing and searching for it.
const combo = getByRole('combobox', { name: 'Search recipes' });
await type(combo, 'ap');
await clock.tick(300 + 120);
await press('ArrowDown');
await press('Enter');
await clock.tick(2000);
expect(window.api.calls).toEqual(['ap']);
expect(getAllByRole('option')).toHaveLength(0);`,
          },
          {
            name: 'enter with nothing highlighted keeps the results',
            code: `const combo = getByRole('combobox', { name: 'Search recipes' });
await type(combo, 'soup');
await clock.tick(300 + 120);
await press('Enter');
expect(combo.value).toBe('soup');
expect(getAllByRole('option')).toHaveLength(3);`,
          },
          {
            name: 'new results start with no highlight',
            code: `const combo = getByRole('combobox', { name: 'Search recipes' });
await type(combo, 'ap');
await clock.tick(300 + 120);
await press('ArrowDown');
await type(combo, 'p');
await clock.tick(300 + 120);
expect(getAllByRole('option', { selected: true })).toHaveLength(0);
expect(combo.getAttribute('aria-activedescendant')).toBeNull();`,
          },
        ],
      },
    ],
  },
};

export default lesson;
