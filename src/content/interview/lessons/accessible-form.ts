// Interview lesson, UI workspace (SPEC 10). The scenes are a small graph of the parts of one form
// field: its label, the input, the error message and the submit button, with edges for the links
// that make a form accessible (for, check, described by). Tests find everything by role and
// accessible name: see each part's brief for the contract. No em or en dashes in this file.
import type { GraphStructure, Tone } from '../../schema';
import type { InterviewLesson } from '../../interview-schema';

type Part = 'lbl' | 'inp' | 'msg' | 'btn';
type Link = 'for' | 'check' | 'desc';

const AT: Record<Part, [number, number]> = { lbl: [0, 0], inp: [1, 0], msg: [2, 0], btn: [1, 1] };
const NAME: Record<Part, string> = { lbl: 'LBL', inp: 'INP', msg: 'MSG', btn: 'BTN' };
const EDGE: Record<Link, { from: Part; to: Part; label: string }> = {
  for: { from: 'lbl', to: 'inp', label: 'for' },
  check: { from: 'btn', to: 'inp', label: 'check' },
  desc: { from: 'inp', to: 'msg', label: 'desc' },
};

/** One field of the sign-up form. Only the listed parts and links are drawn. */
const field = (parts: Partial<Record<Part, Tone>>, links: Partial<Record<Link, Tone>> = {}): GraphStructure => ({
  kind: 'graph',
  id: 'field',
  label: 'one form field',
  directed: true,
  nodes: (Object.keys(parts) as Part[]).map((p) => ({ id: p, value: NAME[p], at: AT[p], tone: parts[p] })),
  edges: (Object.keys(links) as Link[]).map((l) => ({ from: EDGE[l].from, to: EDGE[l].to, label: EDGE[l].label, tone: links[l] })),
});

const starterHtml = `<main>
  <h1>Create your account</h1>
  <form id="signup" novalidate>
    <div class="field">
      <input id="email" name="email" type="email" placeholder="Email">
    </div>
    <div class="field">
      <input id="username" name="username" type="text" placeholder="Username">
    </div>
    <button type="submit">Create account</button>
  </form>
  <p id="status" role="status"></p>
</main>
`;

const solutionHtml = `<main>
  <h1>Create your account</h1>
  <div id="summary" class="summary" role="alert" hidden></div>
  <form id="signup" novalidate>
    <div class="field">
      <label for="email">Email</label>
      <input id="email" name="email" type="email" autocomplete="email">
      <p id="email-error" class="error" hidden></p>
    </div>
    <div class="field">
      <label for="username">Username</label>
      <input id="username" name="username" type="text" autocomplete="username">
      <p id="username-error" class="error" hidden></p>
    </div>
    <button type="submit">Create account</button>
  </form>
  <p id="status" role="status"></p>
</main>
`;

const starterCss = `body {
  font-family: system-ui, sans-serif;
  padding: 24px;
  max-width: 420px;
}

.field {
  margin-bottom: 16px;
}

input {
  display: block;
  width: 100%;
  box-sizing: border-box;
  padding: 8px 10px;
  font: inherit;
  border: 1px solid #8d8d99;
  border-radius: 6px;
}

button {
  padding: 8px 16px;
  font: inherit;
  cursor: pointer;
}
`;

const solutionCss = `${starterCss}
label {
  display: block;
  margin-bottom: 4px;
  font-weight: 600;
}

input[aria-invalid='true'] {
  border-color: #b3261e;
  border-width: 2px;
}

.error {
  margin: 4px 0 0;
  color: #b3261e;
  font-size: 14px;
}

.summary {
  margin-bottom: 16px;
  padding: 10px 14px;
  border: 2px solid #b3261e;
  border-radius: 6px;
}

.summary p,
.summary ul {
  margin: 0;
}

.summary ul {
  padding-left: 18px;
}
`;

const starterJs = `// Build the sign-up behaviour: label the fields, validate on submit, and report problems.
const form = document.querySelector('#signup');
const status = document.querySelector('#status');
`;

const solutionJs = `const form = document.querySelector('#signup');
const summary = document.querySelector('#summary');
const status = document.querySelector('#status');

const fields = [
  {
    input: document.querySelector('#email'),
    error: document.querySelector('#email-error'),
    check: (value) => (/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(value) ? '' : 'Enter an email like name@example.com'),
  },
  {
    input: document.querySelector('#username'),
    error: document.querySelector('#username-error'),
    check: (value) => (value.length >= 3 ? '' : 'Use at least 3 characters'),
  },
];
const [emailField, usernameField] = fields;

// One place decides how a field looks when it is invalid and when it is fine.
function setError(field, message) {
  const { input, error } = field;
  error.textContent = message;
  error.hidden = !message;
  if (message) {
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', error.id);
  } else {
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
  }
}

function renderSummary(problems) {
  summary.replaceChildren();
  summary.hidden = problems.length === 0;
  if (!problems.length) return;
  const heading = document.createElement('p');
  heading.textContent = 'Please fix these before continuing:';
  const list = document.createElement('ul');
  for (const field of problems) {
    const link = document.createElement('a');
    link.href = '#' + field.input.id;
    link.textContent = field.error.textContent;
    link.addEventListener('click', (event) => {
      event.preventDefault();
      field.input.focus();
    });
    const item = document.createElement('li');
    item.append(link);
    list.append(item);
  }
  summary.append(heading, list);
}

// Remember each answer from the server so a name is only asked about once.
const known = new Map();
async function isAvailable(name) {
  if (!known.has(name)) {
    const { available } = await window.api.checkUsername(name);
    known.set(name, available);
  }
  return known.get(name);
}

// Debounce: every keystroke restarts the 300 ms wait, and only the last one asks the server.
let timer;
usernameField.input.addEventListener('input', () => {
  clearTimeout(timer);
  const name = usernameField.input.value.trim();
  if (name.length < 3) return;
  timer = setTimeout(async () => {
    const available = await isAvailable(name);
    // The user may have typed on while we waited, so only answer for the current text.
    if (usernameField.input.value.trim() !== name) return;
    setError(usernameField, available ? '' : 'That username is taken');
  }, 300);
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearTimeout(timer);
  status.textContent = '';

  const problems = [];
  for (const field of fields) {
    const message = field.check(field.input.value.trim());
    setError(field, message);
    if (message) problems.push(field);
  }

  // Do not trust the debounce: a quick submit still has to ask about the name.
  if (!problems.includes(usernameField) && !(await isAvailable(usernameField.input.value.trim()))) {
    setError(usernameField, 'That username is taken');
    problems.push(usernameField);
  }

  renderSummary(problems);
  if (problems.length) {
    problems[0].input.focus();
    return;
  }
  status.textContent = 'Account created';
});
`;

const setup = `// A pretend server. "admin" is taken, anything else is free. Every name asked about is recorded.
const calls = [];
window.api = {
  calls,
  checkUsername(name) {
    calls.push(name);
    return Promise.resolve({ available: name.toLowerCase() !== 'admin' });
  },
};
`;

const lesson: InterviewLesson = {
  kind: 'lesson',
  slug: 'accessible-form',
  title: 'An accessible form',
  module: 'browser-coding',
  topic: 'Forms and ARIA',
  difficulty: 'medium',
  minutes: 30,
  youllLearn: [
    'How labels give a field its name',
    'How aria-invalid and aria-describedby report an error',
    'How to send focus to the first problem and summarise errors',
    'How to debounce an async availability check safely',
  ],

  problem: {
    statement: [
      'A new app needs a sign-up form with two fields, Email and Username, and a "Create account" button. Build it in plain HTML, CSS and JS, with no libraries, so that it works for someone using a screen reader or only a keyboard.',
      'Validate on submit, not while the user types. Report each problem in a way that assistive technology can find, and say "Account created" when everything is valid. Expect follow-up requirements once the basics work, the way an interviewer would add them.',
    ],
    examples: [
      { input: 'Submit with both fields empty', output: 'Both fields are marked invalid, each with a message linked to it' },
      { input: 'Email sam@example.com, username sam_dev, submit', output: 'No errors, and the status line reads "Account created"' },
    ],
    constraints: ['Plain HTML, CSS and JS, no framework', 'Email looks like name@host.tld, username has at least 3 characters', 'Everything must work with the keyboard alone'],
  },

  steps: [
    {
      kind: 'concept',
      title: 'A form that looks fine',
      body: [
        'Sighted users see two boxes with grey hints inside them and a button. A screen reader user hears "edit text" twice and has no idea what to type where.',
        'A form is not finished when it looks right. It is finished when each control tells everyone what it is.',
      ],
      leet: { pose: 'idle', says: 'Hi, I am Leet. I will draw one field and the links that make it usable.' },
      scene: {
        structures: [field({ inp: 'bad', btn: 'idle' })],
        caption: 'A box with no name',
        leet: { at: 'field/inp' },
      },
    },
    {
      kind: 'concept',
      title: 'Placeholders and red borders',
      body: [
        'The quick version uses a placeholder as the label and a red border as the error. The placeholder vanishes the moment someone types, and many readers skip it.',
        'A red border carries meaning in colour alone. A message nearby is just text that nothing connects to the field.',
      ],
      leet: { pose: 'oops', says: 'Colour is not a message. Anything that matters needs words and a link.' },
      scene: {
        structures: [field({ inp: 'compare', msg: 'bad' })],
        caption: 'Words beside a box are not linked',
        leet: { at: 'field/msg' },
      },
    },
    {
      kind: 'concept',
      title: 'Connect things by id',
      body: [
        'Browsers expose relationships between elements, and ids create them. A `label` with `for` names an input. An `aria-describedby` points the input at its message. `aria-invalid` states the field is wrong.',
        'The page is the same to the eye, but now the structure carries the meaning.',
      ],
      quiz: {
        question: 'Which attribute connects an input to the error message that explains it?',
        options: ['The label\'s `for`', 'The input\'s `aria-describedby`', 'The message\'s `role="alert"`'],
        answer: 1,
        explain: '`for` names the field, and a role announces text when it appears. Only `aria-describedby` on the input ties a specific message to that specific field, so it is read with the field.',
      },
      scene: {
        structures: [field({ lbl: 'idle', inp: 'idle', msg: 'idle', btn: 'idle' }, { for: 'active', check: 'active', desc: 'active' })],
        caption: 'Ids link the parts of a field',
      },
    },
    {
      kind: 'concept',
      title: 'Name the field',
      body: [
        'Write a `label` reading Email with `for="email"`, and give the input `id="email"`. The ids match, so a screen reader says "Email, edit text".',
        'Clicking the label now focuses the input too, which gives mouse and touch users a bigger target.',
      ],
      scene: {
        structures: [field({ lbl: 'active', inp: 'active' }, { for: 'good' })],
        vars: [
          { name: 'for', value: 'email', tone: 'active' },
          { name: 'id', value: 'email', tone: 'active' },
        ],
        caption: 'The label names the input',
        leet: { at: 'field/lbl' },
      },
    },
    {
      kind: 'concept',
      title: 'Validate on submit',
      body: [
        'Click Create account with an empty email. The submit handler calls `preventDefault`, checks the value, and finds a problem.',
        'It sets `aria-invalid="true"` on the input and writes a short message into a paragraph under it. Nothing is flagged earlier, while the user is still typing.',
      ],
      leet: { pose: 'hint', says: 'Check on submit. Scolding someone mid-word is rude, and it is noisy for readers.' },
      scene: {
        structures: [field({ lbl: 'good', inp: 'bad', msg: 'active', btn: 'active' }, { for: 'good', check: 'active' })],
        vars: [{ name: 'aria-invalid', value: 'true', tone: 'bad' }],
        caption: 'Submit checks the field',
        leet: { at: 'field/btn' },
      },
    },
    {
      kind: 'concept',
      title: 'Link the message',
      body: [
        'Give the message an id such as `email-error`, and set `aria-describedby="email-error"` on the input.',
        'Now focusing the field reads "Email, edit text, invalid, Enter an email like name@example.com". Fix the field and remove both attributes so the old error stops being read.',
      ],
      scene: {
        structures: [field({ lbl: 'good', inp: 'bad', msg: 'good', btn: 'visited' }, { for: 'good', check: 'visited', desc: 'good' })],
        vars: [
          { name: 'aria-invalid', value: 'true', tone: 'bad' },
          { name: 'aria-describedby', value: 'email-error', tone: 'active' },
        ],
        caption: 'The field now carries its error',
        leet: { at: 'field/msg' },
      },
    },
    {
      kind: 'challenge',
      title: 'Build the sign-up form',
      body: [
        'Label both fields, validate on submit and link each message. Then work through the follow-ups: focus and a summary, and a debounced username check.',
        'The tests find everything by role and accessible name, so follow the contract in each brief.',
      ],
      leet: { pose: 'hint', says: 'Write one setError function. Everything that changes a field goes through it.' },
    },
    {
      kind: 'recap',
      title: 'Recap',
      body: ['Accessibility here is mostly honest markup: say what each control is, and tie every message to the thing it describes.'],
      takeaways: [
        'A visible `label` with `for` names the field. A placeholder is not a label.',
        'On a failed submit set `aria-invalid` and point `aria-describedby` at a message, and undo both when it is fixed.',
        'Send focus to the first invalid field and list errors as links in a summary.',
        'Debounce the async check, ignore stale answers, and check again on submit.',
      ],
      complexity: { time: 'O(f) fields per submit', space: 'O(f) messages' },
      scene: {
        structures: [field({ lbl: 'good', inp: 'good', msg: 'good', btn: 'good' }, { for: 'good', check: 'good', desc: 'good' })],
        vars: [{ name: 'a11y', value: 'ok', tone: 'good' }],
        caption: 'Every part linked and named',
        leet: { at: 'field/btn' },
      },
    },
  ],

  workspace: {
    kind: 'ui',
    setup,
    starter: { html: starterHtml, css: starterCss, js: starterJs },
    solution: { html: solutionHtml, css: solutionCss, js: solutionJs },
    hints: [
      'Write one `setError(field, message)` that sets or clears the message text, `hidden`, `aria-invalid` and `aria-describedby` together, so every field goes through the same path. Call it for every field on every submit.',
      'Collect the invalid fields in an array in page order. The first entry gets `focus()`, and the summary draws one link per entry with `href="#" + input.id` and a click handler that calls `preventDefault` then focuses the input.',
      'For the debounce, `clearTimeout` on every `input` event and start a new 300 ms timer. After the await, compare the input\'s current value with the name you checked and ignore the answer if it changed. On submit, clear the timer and ask the server yourself.',
    ],
    parts: [
      {
        title: 'Labels and messages',
        brief: [
          'Give both inputs a visible `label`, "Email" and "Username", and keep the "Create account" button. On submit, an email must look like name@host.tld and a username needs 3 or more characters.',
          'Mark each bad field `aria-invalid="true"` and set `aria-describedby` to a visible message element with its own id and text. Show nothing before submit. When all is valid, write "Account created" in the `role="status"` paragraph.',
        ],
        tests: [
          {
            name: 'every field has a visible label',
            code: `for (const name of ['Email', 'Username']) {
  const label = $$('label').find((l) => l.textContent.trim() === name);
  expect(label).toBeDefined();
  const input = getByLabelText(name);
  // the label must really be tied to the input, by for/id or by wrapping it
  expect((label.htmlFor !== '' && label.htmlFor === input.id) || label.contains(input)).toBeTruthy();
}`,
          },
          {
            name: 'nothing is flagged before submit',
            code: `const username = getByRole('textbox', { name: 'Username' });
await type(username, 'ab'); // too short, but the user has not submitted yet
await press('Tab'); // leaving the field must not validate it either
expect($$('[aria-invalid="true"]')).toHaveLength(0);`,
          },
          {
            name: 'empty submit marks both fields invalid',
            code: `await click(getByRole('button', { name: 'Create account' }));
expect(getByRole('textbox', { name: 'Email' }).getAttribute('aria-invalid')).toBe('true');
expect(getByRole('textbox', { name: 'Username' }).getAttribute('aria-invalid')).toBe('true');
expect(getByRole('status').textContent.trim()).toBe('');`,
          },
          {
            name: 'each message is linked by aria-describedby',
            code: `await click(getByRole('button', { name: 'Create account' }));
const ids = ['Email', 'Username'].map((name) => getByRole('textbox', { name }).getAttribute('aria-describedby'));
expect(ids[0]).toBeTruthy();
expect(ids[1]).toBeTruthy();
expect(ids[0]).not.toBe(ids[1]); // each field has its own message
for (const id of ids) {
  const message = document.getElementById(id);
  expect(message).not.toBeNull();
  expect(message.textContent.trim().length).toBeGreaterThan(0);
  expect(message.hidden).toBeFalsy();
}`,
          },
          {
            name: 'email needs a dot after the at sign',
            code: `await type(getByRole('textbox', { name: 'Email' }), 'sam@example');
await type(getByRole('textbox', { name: 'Username' }), 'sam_dev');
await click(getByRole('button', { name: 'Create account' }));
await flush();
expect(getByRole('textbox', { name: 'Email' }).getAttribute('aria-invalid')).toBe('true');`,
          },
          {
            name: 'only the bad field is marked',
            code: `await type(getByRole('textbox', { name: 'Email' }), 'sam@example.com');
await type(getByRole('textbox', { name: 'Username' }), 'ab');
await click(getByRole('button', { name: 'Create account' }));
await flush();
// a valid field must stay clean while its neighbour is wrong
expect(getByRole('textbox', { name: 'Email' }).getAttribute('aria-invalid')).not.toBe('true');
expect(getByRole('textbox', { name: 'Username' }).getAttribute('aria-invalid')).toBe('true');`,
          },
          {
            name: 'fixing the fields clears the errors',
            code: `const email = getByRole('textbox', { name: 'Email' });
const username = getByRole('textbox', { name: 'Username' });
const submit = getByRole('button', { name: 'Create account' });
await click(submit);
const oldMessage = document.getElementById(email.getAttribute('aria-describedby'));
await type(email, 'sam@example.com');
await type(username, 'sam_dev');
await click(submit);
await flush();
expect($$('[aria-invalid="true"]')).toHaveLength(0);
// the old message must not be read out any more
expect(email.getAttribute('aria-describedby') === null || oldMessage.hidden || oldMessage.textContent.trim() === '').toBeTruthy();
expect(getByRole('status').textContent.trim()).toBe('Account created');`,
          },
        ],
      },
      {
        title: 'Focus and error summary',
        brief: [
          'New requirement: a failed submit moves focus to the first invalid field and shows an error summary, an element with `role="alert"` above the form. It holds one link per error, with `href="#"` plus the field id, and the link text is that field\'s message.',
          'Clicking a link focuses its field. The summary lists only the current errors, and it is hidden or removed when there are none.',
        ],
        tests: [
          {
            name: 'failed submit focuses the first invalid field',
            code: `await click(getByRole('button', { name: 'Create account' }));
expect(document.activeElement).toBe(getByRole('textbox', { name: 'Email' }));`,
          },
          {
            name: 'focus goes to the first invalid, not the first field',
            code: `await type(getByRole('textbox', { name: 'Email' }), 'sam@example.com');
await click(getByRole('button', { name: 'Create account' }));
await flush();
// the email is fine, so the username is the first problem
expect(document.activeElement).toBe(getByRole('textbox', { name: 'Username' }));`,
          },
          {
            name: 'summary is an alert with one link per error',
            code: `await click(getByRole('button', { name: 'Create account' }));
const summary = getByRole('alert');
const links = getAllByRole('link');
expect(links).toHaveLength(2);
for (const link of links) expect(summary.contains(link)).toBeTruthy();`,
          },
          {
            name: 'link text is the field message',
            code: `await click(getByRole('button', { name: 'Create account' }));
const links = getAllByRole('link');
['Email', 'Username'].forEach((name, i) => {
  const id = getByRole('textbox', { name }).getAttribute('aria-describedby');
  expect(links[i].textContent.trim()).toBe(document.getElementById(id).textContent.trim());
});`,
          },
          {
            name: 'clicking a summary link focuses its field',
            code: `await click(getByRole('button', { name: 'Create account' }));
const links = getAllByRole('link');
await click(links[1]);
expect(document.activeElement).toBe(getByRole('textbox', { name: 'Username' }));
await click(links[0]);
expect(document.activeElement).toBe(getByRole('textbox', { name: 'Email' }));`,
          },
          {
            name: 'summary lists only the current errors',
            code: `const submit = getByRole('button', { name: 'Create account' });
await click(submit);
await type(getByRole('textbox', { name: 'Email' }), 'sam@example.com');
await click(submit);
await flush();
// the email error must be gone from the summary, leaving the username
expect(getAllByRole('link')).toHaveLength(1);`,
          },
          {
            name: 'no summary before submit or after success',
            code: `expect(queryByRole('alert')).toBeNull();
await type(getByRole('textbox', { name: 'Email' }), 'sam@example.com');
await type(getByRole('textbox', { name: 'Username' }), 'sam_dev');
await click(getByRole('button', { name: 'Create account' }));
await flush();
expect(queryByRole('alert')).toBeNull();
expect(getByRole('status').textContent.trim()).toBe('Account created');`,
          },
        ],
      },
      {
        title: 'Debounced username check',
        brief: [
          '`window.api.checkUsername(name)` returns a promise of `{ available }`, and `window.api.calls` lists every name asked ("admin" is taken). Check the username 300 ms after the user stops typing, and only when it has 3 or more characters.',
          'A taken name gets `aria-invalid="true"` and a linked message containing "taken". Submit also checks, without waiting for the pause, and a taken name blocks the account.',
        ],
        tests: [
          {
            name: 'waits 300 ms before checking',
            code: `await type(getByRole('textbox', { name: 'Username' }), 'sam_dev');
await clock.tick(299);
expect(window.api.calls).toHaveLength(0);
await clock.tick(1);
expect(window.api.calls).toEqual(['sam_dev']);`,
          },
          {
            name: 'keeps typing, asks once',
            code: `const username = getByRole('textbox', { name: 'Username' });
await type(username, 'sam');
await clock.tick(200);
await type(username, '_dev'); // typing again restarts the wait
await clock.tick(200);
expect(window.api.calls).toHaveLength(0);
await clock.tick(100);
expect(window.api.calls).toEqual(['sam_dev']);`,
          },
          {
            name: 'short names are not sent',
            code: `await type(getByRole('textbox', { name: 'Username' }), 'ab');
await clock.tick(1000);
expect(window.api.calls).toHaveLength(0);`,
          },
          {
            name: 'a taken name is marked with a message',
            code: `const username = getByRole('textbox', { name: 'Username' });
await type(username, 'admin');
await clock.tick(300);
await flush();
expect(username.getAttribute('aria-invalid')).toBe('true');
const message = document.getElementById(username.getAttribute('aria-describedby'));
expect(message.textContent).toContain('taken');`,
          },
          {
            name: 'a free name stays valid',
            code: `const username = getByRole('textbox', { name: 'Username' });
await type(username, 'sam_dev');
await clock.tick(300);
await flush();
expect(username.getAttribute('aria-invalid')).not.toBe('true');`,
          },
          {
            name: 'submit does not skip the check',
            code: `await type(getByRole('textbox', { name: 'Email' }), 'sam@example.com');
await type(getByRole('textbox', { name: 'Username' }), 'admin');
// no waiting: the 300 ms pause has not passed, but submit must still catch it
await click(getByRole('button', { name: 'Create account' }));
await flush();
expect(getByRole('textbox', { name: 'Username' }).getAttribute('aria-invalid')).toBe('true');
expect(getByRole('status').textContent.trim()).toBe('');`,
          },
          {
            name: 'a new name clears the taken error',
            code: `const username = getByRole('textbox', { name: 'Username' });
await type(username, 'admin');
await clock.tick(300);
await flush();
expect(username.getAttribute('aria-invalid')).toBe('true');
await clear(username);
await type(username, 'sam_dev');
await clock.tick(300);
await flush();
expect(username.getAttribute('aria-invalid')).not.toBe('true');`,
          },
        ],
      },
    ],
  },
};

export default lesson;
