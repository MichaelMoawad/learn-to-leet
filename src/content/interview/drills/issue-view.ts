// Interview drill, UI workspace: an issue detail view rendered from window.issue (SPEC section 10.3).
// The data is a fictional project tracker; setup runs before the user's JS, in the preview and in every test.
import type { InterviewDrill } from '../../interview-schema';

const setup = `window.issue = {
  key: 'PIX-42',
  title: 'Export button does nothing on an empty canvas',
  status: 'in-progress',
  statuses: [
    { id: 'todo', label: 'To do' },
    { id: 'in-progress', label: 'In progress' },
    { id: 'in-review', label: 'In review' },
    { id: 'done', label: 'Done' },
  ],
  assignee: 'Priya Nair',
  description: 'Clicking Export on a canvas with no layers should explain why nothing was saved. Today it silently does nothing and the console logs an error.',
  comments: [
    { id: 1, author: 'Tomas Reyes', body: 'Reproduced on 2.4. Resizing the <canvas> to zero width triggers it too.' },
    { id: 2, author: 'Mina Okafor', body: 'I think the exporter assumes at least one layer exists.' },
    { id: 3, author: 'Sam Whitfield', body: 'Same here, and it only happens after undo.' },
  ],
};
`;

const starterHtml = `<main class="issue">
  <p id="issue-key" class="issue-key"></p>
  <h1 id="issue-title"></h1>

  <div class="meta">
    <!-- the Status select and the assignee go here -->
  </div>

  <p id="description"></p>

  <section class="comments-section">
    <h2 id="comments-heading">Comments</h2>
    <ul id="comments" aria-label="Comments"></ul>
  </section>
</main>
`;

const solutionHtml = `<main class="issue">
  <p id="issue-key" class="issue-key"></p>
  <div id="title-row" class="title-row">
    <h1 id="issue-title"></h1>
    <button type="button" id="edit-title" class="ghost">Edit title</button>
  </div>

  <div class="meta">
    <div class="field">
      <label for="status">Status</label>
      <select id="status"></select>
    </div>
    <div class="field">
      <span id="assignee-label" class="label">Assignee</span>
      <span id="assignee" aria-labelledby="assignee-label"></span>
    </div>
  </div>

  <p id="description"></p>

  <section class="comments-section">
    <h2 id="comments-heading">Comments</h2>
    <ul id="comments" aria-label="Comments"></ul>
    <form id="comment-form" class="comment-form">
      <label for="comment-body">Add a comment</label>
      <textarea id="comment-body" rows="3"></textarea>
      <button type="submit">Post comment</button>
    </form>
  </section>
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

.issue {
  max-width: 640px;
}

.issue-key {
  margin: 0 0 4px;
  font-size: 13px;
  font-weight: 600;
  color: #5b5b6b;
}

h1 {
  margin: 0 0 16px;
  font-size: 24px;
}

.meta {
  display: flex;
  gap: 24px;
  margin-bottom: 16px;
}

.label,
label {
  display: block;
  margin-bottom: 4px;
  font-size: 12px;
  color: #5b5b6b;
}

#comments {
  list-style: none;
  margin: 0 0 16px;
  padding: 0;
}

#comments li {
  padding: 8px 0;
  border-top: 1px solid #e3e3ea;
}
`;

const solutionCss = `${starterCss}
.title-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.title-input {
  flex: 1;
  font: inherit;
  font-size: 24px;
  margin-bottom: 16px;
  padding: 2px 6px;
}

.ghost {
  margin-top: 6px;
  font: inherit;
  font-size: 13px;
  background: none;
  border: 1px solid #c9c9d1;
  border-radius: 6px;
  padding: 2px 10px;
  cursor: pointer;
}

.comment-author {
  display: block;
  font-size: 13px;
  font-weight: 600;
}

.comment-form {
  display: grid;
  gap: 8px;
  justify-items: start;
}

.comment-form textarea {
  width: 100%;
  box-sizing: border-box;
  font: inherit;
}
`;

const starterJs = `// Read window.issue and fill in the page. Everything in it is plain text.
const issue = window.issue;
const keyEl = document.querySelector('#issue-key');
const titleEl = document.querySelector('#issue-title');
const descriptionEl = document.querySelector('#description');
const commentsEl = document.querySelector('#comments');
const commentsHeading = document.querySelector('#comments-heading');
`;

const solutionJs = `const issue = window.issue;
const $ = (selector) => document.querySelector(selector);

const titleEl = $('#issue-title');
const titleRow = $('#title-row');
const editButton = $('#edit-title');
const statusEl = $('#status');
const commentsEl = $('#comments');
const commentsHeading = $('#comments-heading');
const form = $('#comment-form');
const commentBody = $('#comment-body');

$('#issue-key').textContent = issue.key;
titleEl.textContent = issue.title;
$('#assignee').textContent = issue.assignee;
$('#description').textContent = issue.description;

// textContent everywhere: data is text, never markup.
for (const status of issue.statuses) {
  const option = document.createElement('option');
  option.value = status.id;
  option.textContent = status.label;
  statusEl.appendChild(option);
}
statusEl.value = issue.status;
statusEl.addEventListener('change', () => {
  issue.status = statusEl.value;
});

function renderComments() {
  commentsEl.textContent = '';
  for (const comment of issue.comments) {
    const item = document.createElement('li');
    const author = document.createElement('span');
    author.className = 'comment-author';
    author.textContent = comment.author;
    const body = document.createElement('p');
    body.textContent = comment.body;
    item.append(author, body);
    commentsEl.appendChild(item);
  }
  commentsHeading.textContent = 'Comments (' + issue.comments.length + ')';
}

function startEditing() {
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'title-input';
  input.setAttribute('aria-label', 'Title');
  input.value = issue.title;
  titleEl.hidden = true;
  editButton.hidden = true;
  titleRow.appendChild(input);
  input.focus();
  input.select();

  function finish(save) {
    const next = input.value.trim();
    if (save && !next) return; // a blank title is not allowed: stay in edit mode
    if (save) {
      issue.title = next;
      titleEl.textContent = next;
    }
    input.remove();
    titleEl.hidden = false;
    editButton.hidden = false;
    editButton.focus(); // keyboard users land back where they started
  }

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') finish(true);
    else if (event.key === 'Escape') finish(false);
  });
}

editButton.addEventListener('click', startEditing);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const body = commentBody.value.trim();
  if (body) {
    const id = Math.max(0, ...issue.comments.map((c) => c.id)) + 1;
    issue.comments.push({ id, author: 'You', body });
    commentBody.value = '';
    renderComments();
  }
  commentBody.focus();
});

renderComments();
`;

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'issue-view',
  title: 'Issue detail view',
  module: 'browser-coding',
  topic: 'Render and edit state',
  difficulty: 'medium',
  minutes: 35,
  lesson: 'accessible-form',
  problem: {
    statement: [
      'A project tracker needs the detail page for one issue. The data is already on the page as `window.issue`: a key, a title, the current status and the list of possible statuses, an assignee, a description and a list of comments. Build the view in plain HTML, CSS and JS, with no libraries.',
      'Show the key and the title as the page heading, a Status select that lists every status with the current one chosen, the assignee, the description and the comments. Changing the status updates `window.issue.status`.',
      'Everything in the data is plain text, even when it contains angle brackets. Expect follow-up requirements once this works.',
    ],
    examples: [
      { input: 'window.issue.status is "in-progress"', output: 'The Status select shows "In progress"' },
      { input: 'Three comments in the data', output: 'A list of three comments and the heading "Comments (3)"' },
    ],
    constraints: ['Plain HTML, CSS and JS, no framework', 'Data comes from window.issue, already loaded'],
  },
  workspace: {
    kind: 'ui',
    setup,
    starter: { html: starterHtml, css: starterCss, js: starterJs },
    solution: { html: solutionHtml, css: solutionCss, js: solutionJs },
    hints: [
      'Fill the page from `window.issue` with `textContent`, never `innerHTML`, so a comment such as "<canvas>" shows as written. Build the select options from `issue.statuses`: the option value is the `id`, its text is the `label`.',
      'For the title edit, hide the heading and the Edit title button, add an input with `aria-label="Title"` and focus it. One keydown listener handles Enter and Escape. Put focus back on the Edit title button when you leave edit mode.',
      'For comments, listen for `submit` on a form and call `preventDefault()`. Trim the text, ignore it when empty, push `{ id, author: "You", body }` onto `issue.comments`, then re-render the list and the count.',
    ],
    parts: [
      {
        title: 'Render the issue',
        brief: [
          'Show `PIX-42` and the title (the title is the level 1 heading). Add a select labelled "Status" with one option per status, the current one selected. Changing it sets `window.issue.status` to the option id.',
          'Show the assignee name in its own element, the description in a paragraph, and the comments as list items (author and body) in the list named "Comments". A level 2 heading reads "Comments (3)" and tracks the count.',
        ],
        tests: [
          {
            name: 'shows the key and the title as the heading',
            code: `getByText('PIX-42');
const heading = getByRole('heading', { level: 1 });
expect(heading.textContent.trim()).toBe(window.issue.title);`,
          },
          {
            name: 'status select lists every status',
            code: `const select = getByLabelText('Status');
const labels = Array.from(select.options).map((o) => o.textContent.trim());
expect(labels).toEqual(['To do', 'In progress', 'In review', 'Done']);`,
          },
          {
            name: 'the current status is selected',
            code: `const select = getByLabelText('Status');
// the option value is the id, the visible text is the label
expect(select.value).toBe('in-progress');
expect(select.selectedOptions[0].textContent.trim()).toBe('In progress');`,
          },
          {
            name: 'changing the status updates the issue',
            code: `const select = getByLabelText('Status');
select.value = 'done';
select.dispatchEvent(new window.Event('change', { bubbles: true }));
await flush();
expect(window.issue.status).toBe('done');`,
          },
          {
            name: 'shows the assignee and the description',
            code: `getByText('Priya Nair');
getByText(window.issue.description);`,
          },
          {
            name: 'lists every comment with its author and body',
            code: `const items = getByRole('list', { name: 'Comments' }).querySelectorAll('li');
expect(items).toHaveLength(3);
expect(items[1].textContent).toContain('Mina Okafor');
expect(items[1].textContent).toContain('assumes at least one layer');`,
          },
          {
            name: 'comments heading shows the count',
            code: `getByRole('heading', { level: 2, name: 'Comments (3)' });`,
          },
          {
            name: 'text from the data is not parsed as markup',
            code: `const list = getByRole('list', { name: 'Comments' });
// the first comment mentions <canvas>: it must appear as text, not become an element
expect(list.textContent).toContain('<canvas>');
expect(list.querySelector('canvas')).toBeNull();`,
          },
        ],
      },
      {
        title: 'Edit the title inline',
        brief: [
          'Add a button named "Edit title" beside the heading. Clicking it replaces the heading with a text input named "Title", filled with the current title and focused.',
          'Enter saves the trimmed value to the heading and to `window.issue.title`. Escape cancels and keeps the old title. A blank title is rejected: stay in edit mode. After either, the input is gone and focus returns to "Edit title".',
        ],
        tests: [
          {
            name: 'edit opens a focused input with the current title',
            code: `await click(getByRole('button', { name: 'Edit title' }));
const input = getByRole('textbox', { name: 'Title' });
expect(input.value).toBe(window.issue.title);
expect(document.activeElement).toBe(input);`,
          },
          {
            name: 'the heading is replaced while editing',
            code: `await click(getByRole('button', { name: 'Edit title' }));
expect(queryByRole('heading', { level: 1 })).toBeNull();`,
          },
          {
            name: 'enter saves the new title',
            code: `await click(getByRole('button', { name: 'Edit title' }));
const input = getByRole('textbox', { name: 'Title' });
await clear(input);
await type(input, 'Export explains empty canvases');
await press('Enter');
expect(getByRole('heading', { level: 1 }).textContent.trim()).toBe('Export explains empty canvases');
expect(window.issue.title).toBe('Export explains empty canvases');
expect(queryByRole('textbox', { name: 'Title' })).toBeNull();`,
          },
          {
            name: 'the saved title is trimmed',
            code: `await click(getByRole('button', { name: 'Edit title' }));
const input = getByRole('textbox', { name: 'Title' });
await clear(input);
await type(input, '   Spaced out   ');
await press('Enter');
expect(window.issue.title).toBe('Spaced out');`,
          },
          {
            name: 'escape cancels and keeps the old title',
            code: `const original = window.issue.title;
await click(getByRole('button', { name: 'Edit title' }));
const input = getByRole('textbox', { name: 'Title' });
await clear(input);
await type(input, 'Something else');
await press('Escape');
expect(getByRole('heading', { level: 1 }).textContent.trim()).toBe(original);
expect(window.issue.title).toBe(original);`,
          },
          {
            name: 'a blank title is rejected',
            code: `const original = window.issue.title;
await click(getByRole('button', { name: 'Edit title' }));
const input = getByRole('textbox', { name: 'Title' });
await clear(input);
await type(input, '   ');
await press('Enter');
// still editing, nothing saved
getByRole('textbox', { name: 'Title' });
expect(window.issue.title).toBe(original);`,
          },
          {
            name: 'focus returns to the edit button after saving',
            code: `await click(getByRole('button', { name: 'Edit title' }));
await type(getByRole('textbox', { name: 'Title' }), '!');
await press('Enter');
expect(document.activeElement).toBe(getByRole('button', { name: 'Edit title' }));`,
          },
          {
            name: 'focus returns to the edit button after cancelling',
            code: `await click(getByRole('button', { name: 'Edit title' }));
await press('Escape');
expect(document.activeElement).toBe(getByRole('button', { name: 'Edit title' }));`,
          },
        ],
      },
      {
        title: 'Add a comment',
        brief: [
          'Add a form: a textarea labelled "Add a comment" and a button named "Post comment". Posting appends a comment by "You" at the end of the list, pushes it onto `window.issue.comments`, updates the heading count, empties the textarea and keeps focus in it.',
          'Trim the text. A blank comment is ignored. Text is shown exactly as typed, angle brackets included.',
        ],
        tests: [
          {
            name: 'posting appends a comment by you',
            code: `await type(getByLabelText('Add a comment'), 'Fixed in the next build');
await click(getByRole('button', { name: 'Post comment' }));
const items = getByRole('list', { name: 'Comments' }).querySelectorAll('li');
expect(items).toHaveLength(4);
expect(items[3].textContent).toContain('You');
expect(items[3].textContent).toContain('Fixed in the next build');`,
          },
          {
            name: 'the box is emptied and keeps focus',
            code: `const box = getByLabelText('Add a comment');
await type(box, 'First!');
await click(getByRole('button', { name: 'Post comment' }));
expect(box.value).toBe('');
expect(document.activeElement).toBe(box);`,
          },
          {
            name: 'the heading count goes up',
            code: `await type(getByLabelText('Add a comment'), 'One more');
await click(getByRole('button', { name: 'Post comment' }));
getByRole('heading', { level: 2, name: 'Comments (4)' });`,
          },
          {
            name: 'the comment is saved on the issue',
            code: `await type(getByLabelText('Add a comment'), 'Saved too');
await click(getByRole('button', { name: 'Post comment' }));
expect(window.issue.comments).toHaveLength(4);
expect(window.issue.comments[3].body).toBe('Saved too');
expect(window.issue.comments[3].author).toBe('You');`,
          },
          {
            name: 'a blank comment is ignored',
            code: `await type(getByLabelText('Add a comment'), '   ');
await click(getByRole('button', { name: 'Post comment' }));
expect(getByRole('list', { name: 'Comments' }).querySelectorAll('li')).toHaveLength(3);
expect(window.issue.comments).toHaveLength(3);`,
          },
          {
            name: 'the comment text is trimmed',
            code: `await type(getByLabelText('Add a comment'), '  padded  ');
await click(getByRole('button', { name: 'Post comment' }));
expect(window.issue.comments[3].body).toBe('padded');`,
          },
          {
            name: 'html in a comment is shown as text',
            code: `await type(getByLabelText('Add a comment'), '<b>hi</b>');
await click(getByRole('button', { name: 'Post comment' }));
const list = getByRole('list', { name: 'Comments' });
expect(list.textContent).toContain('<b>hi</b>');
expect(list.querySelector('b')).toBeNull();`,
          },
        ],
      },
    ],
  },
};

export default drill;
