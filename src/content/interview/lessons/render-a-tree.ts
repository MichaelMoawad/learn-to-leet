// Interview lesson, UI workspace (SPEC 10). Recursion over a nested comment tree, drawn as a tree
// structure beside the call stack. Tests find everything by role and accessible name: see each
// part's brief for the contract. No em or en dashes anywhere in this file.
import type { StackStructure, Tone, TreeStructure } from '../../schema';
import type { InterviewLesson } from '../../interview-schema';

type Id = 'post' | 'ada' | 'eli' | 'ben' | 'dee' | 'cy';

const VALUE: Record<Id, string> = { post: 'Post', ada: 'Ada', eli: 'Eli', ben: 'Ben', dee: 'Dee', cy: 'Cy' };

/** The comment thread from the walkthrough. Post is the page itself, its children are the top-level comments. */
const thread = (tones: Partial<Record<Id, Tone>> = {}, subs: Partial<Record<Id, string>> = {}): TreeStructure => ({
  kind: 'tree',
  id: 'thread',
  label: 'comments',
  root: 'post',
  nodes: [
    { id: 'post', value: VALUE.post, left: 'ada', right: 'eli' },
    { id: 'ada', value: VALUE.ada, left: 'ben', right: 'dee' },
    { id: 'ben', value: VALUE.ben, left: 'cy' },
    { id: 'cy', value: VALUE.cy },
    { id: 'dee', value: VALUE.dee },
    { id: 'eli', value: VALUE.eli },
  ].map((n) => ({ ...n, tone: tones[n.id as Id], sub: subs[n.id as Id] })),
});

/** The renderComment calls that are waiting, oldest first. */
const calls = (ids: Id[]): StackStructure => ({
  kind: 'stack',
  id: 'calls',
  label: 'call stack',
  items: ids.map((id) => ({ id: 'call-' + id, value: VALUE[id] })),
});

const ALL_GOOD: Partial<Record<Id, Tone>> = { post: 'good', ada: 'good', ben: 'good', cy: 'good', dee: 'good', eli: 'good' };

const html = `<main>
  <h1>Comments</h1>
  <ul id="comments" aria-label="Comments"></ul>
</main>
`;

const starterCss = `body {
  font-family: system-ui, sans-serif;
  padding: 24px;
  max-width: 560px;
}

ul {
  list-style: none;
  margin: 0;
  padding: 0;
}

li {
  margin: 12px 0;
}

li ul {
  margin-left: 20px;
  padding-left: 12px;
  border-left: 2px solid #dcdce4;
}

li p {
  margin: 2px 0 0;
}
`;

const solutionCss = `${starterCss}
.replies-toggle {
  margin: 4px 0;
  padding: 2px 8px;
  border: 1px solid #c9c9d1;
  border-radius: 6px;
  background: #f4f4f8;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}

.replies-toggle:focus-visible {
  outline: 3px solid #3b6ef5;
  outline-offset: 2px;
}
`;

const starterJs = `// window.comments is an array of { id, author, text, replies }, and replies is an array of
// the same shape (maybe empty). Render it into the list below.
const list = document.querySelector('#comments');
const comments = window.comments;
`;

const solutionJs = `const list = document.querySelector('#comments');

// A comment is an li with its author and text, plus a nested list of its replies.
// The replies are comments too, so the same function builds them.
function renderComment(comment) {
  const item = document.createElement('li');
  item.className = 'comment';

  const author = document.createElement('strong');
  author.textContent = comment.author;
  const text = document.createElement('p');
  text.textContent = comment.text; // textContent, never innerHTML: comments are user input
  item.append(author, text);

  // Only comments with replies get a toggle and a list: a leaf has nothing to loop over.
  if (comment.replies.length > 0) {
    const count = comment.replies.length;
    const replies = renderList(comment.replies);

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'replies-toggle';
    toggle.textContent = comment.author + ': ' + count + (count === 1 ? ' reply' : ' replies');
    toggle.setAttribute('aria-expanded', 'true');
    // State lives on the elements themselves, so collapsing a parent never resets a child.
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      replies.hidden = !open;
    });

    item.append(toggle, replies);
  }
  return item;
}

function renderList(comments) {
  const ul = document.createElement('ul');
  for (const comment of comments) ul.append(renderComment(comment));
  return ul;
}

for (const comment of window.comments) list.append(renderComment(comment));
`;

const setup = `window.comments = [
  {
    id: 1,
    author: 'Ada',
    text: 'Great walkthrough, the diagrams helped a lot.',
    replies: [
      {
        id: 2,
        author: 'Ben',
        text: 'Agreed, the second one made it click.',
        replies: [{ id: 3, author: 'Cy', text: 'Same here.', replies: [] }],
      },
      { id: 4, author: 'Dee', text: 'Could you post the code too?', replies: [] },
    ],
  },
  { id: 5, author: 'Eli', text: 'Use <b>tags</b> carefully', replies: [] },
];
`;

const lesson: InterviewLesson = {
  kind: 'lesson',
  slug: 'render-a-tree',
  title: 'Render nested comments',
  module: 'browser-coding',
  topic: 'Recursive rendering',
  difficulty: 'medium',
  minutes: 25,
  youllLearn: [
    'Why nested data calls for a recursive function',
    'How a base case falls out of an empty list of replies',
    'How to build nested lists in the DOM with textContent',
    'How to collapse a branch with aria-expanded without losing state',
  ],

  problem: {
    statement: [
      'A blog shows reader comments, and each comment can have replies, which can have replies of their own. The data is already on the page as `window.comments`: an array of objects with an author, some text and a `replies` array of the same shape.',
      'Render the thread as nested lists in plain HTML, CSS and JS, with no libraries. Every comment shows its author and text, and its replies sit inside it one level deeper. Then let readers collapse and expand each comment that has replies.',
    ],
    examples: [
      { input: 'Ada has replies Ben and Dee, Ben has a reply Cy, and Eli has none', output: 'Five list items. Cy sits in a list inside Ben, who sits in a list inside Ada.' },
      { input: 'Click "Ada: 2 replies"', output: 'Ben, Cy and Dee are hidden, and the button reports aria-expanded as false' },
    ],
    constraints: ['Plain HTML, CSS and JS, no framework', 'Threads can nest to any depth', 'Comment text is user input and must show as plain text'],
  },

  steps: [
    {
      kind: 'concept',
      title: 'Replies to replies',
      body: [
        'A comment section is a tree. Each comment has an author, some text, and any number of replies, and each reply can have replies of its own.',
        'The page has to draw that shape as nested lists, however deep a thread happens to go.',
      ],
      leet: { pose: 'idle', says: 'Hi, I am Leet. A thread is a tree, so I will show you the tree.' },
      scene: {
        structures: [thread()],
        caption: 'Replies can nest without limit',
      },
    },
    {
      kind: 'concept',
      title: 'Loops that stop too soon',
      body: [
        'The first try is a loop over comments with an inner loop over replies. It looks right until a reply has a reply of its own.',
        'Cy is a reply to a reply, so the loops never reach it. Another inner loop only moves the cliff one level deeper.',
      ],
      quiz: {
        question: 'What does the two-loop version show for the sample thread?',
        code: `for (const c of comments) {
  render(c);
  for (const r of c.replies) render(r);
}`,
        options: ['All five comments', 'Four comments, and Cy is silently missing', 'It throws an error at Cy'],
        answer: 1,
        explain: 'The inner loop reaches Ben and Dee but never looks at their replies, so Cy is skipped without any error. A deeper thread would lose more.',
      },
      scene: {
        structures: [thread({ ada: 'good', eli: 'good', ben: 'good', dee: 'good', cy: 'bad' })],
        caption: 'Two loops reach two levels only',
        leet: { pose: 'oops', at: 'thread/cy' },
      },
    },
    {
      kind: 'concept',
      title: 'A reply is a smaller thread',
      body: [
        'Look at Ada. Her replies are a list of comments, just like the page itself. So render a comment as its author, its text, and the same function called on each reply.',
        'The page is a list of comments, and every reply list is a smaller copy of that problem.',
      ],
      quiz: {
        question: 'Render a comment, then each of its replies, recursively. In what order do the authors appear?',
        options: ['Ada, Eli, Ben, Dee, Cy', 'Ada, Ben, Cy, Dee, Eli', 'Cy, Ben, Dee, Ada, Eli'],
        answer: 1,
        explain: 'A comment is written before its replies, and all of its replies finish before the next sibling starts. That is a depth-first walk, which is how a nested thread reads.',
      },
      scene: {
        structures: [thread({ ada: 'active', ben: 'compare', dee: 'compare' })],
        caption: 'Ada\'s replies are a smaller thread',
      },
    },
    {
      kind: 'concept',
      title: 'Walk down to the deepest reply',
      body: [
        'Start with Ada. Her list item is created, then each reply is rendered before she is finished. That reaches Ben, and then Ben\'s reply Cy.',
        'Each call waits for the call above it, so the stack is exactly as deep as the thread.',
      ],
      scene: {
        structures: [thread({ post: 'visited', ada: 'visited', ben: 'visited', cy: 'active' }), calls(['ada', 'ben', 'cy'])],
        caption: 'One call per level of the thread',
      },
    },
    {
      kind: 'concept',
      title: 'The base case is free',
      body: [
        'Cy has an empty `replies` array, so its loop runs zero times and the call simply returns its list item.',
        'You never write a special case for a leaf: the base case is a loop with nothing in it. Just skip the empty list so no hollow `ul` is left behind.',
      ],
      leet: { pose: 'hint', says: 'Check replies.length before building a nested list, or leaves get an empty one.' },
      scene: {
        structures: [thread({ post: 'visited', ada: 'visited', ben: 'visited', cy: 'good' }, { cy: 'none' }), calls(['ada', 'ben', 'cy'])],
        caption: 'No replies, so the call returns',
      },
    },
    {
      kind: 'concept',
      title: 'Return, then the next sibling',
      body: [
        'Cy returns to Ben, and Ben returns to Ada. Ada carries on to Dee, another leaf, and then her own list is done.',
        'Only then does the top-level loop move on to Eli. The page order is Ada, Ben, Cy, Dee, Eli.',
      ],
      scene: {
        structures: [thread({ post: 'visited', ada: 'visited', ben: 'visited', cy: 'visited', dee: 'visited', eli: 'active' }), calls(['eli'])],
        caption: 'Siblings run only after a branch ends',
      },
    },
    {
      kind: 'challenge',
      title: 'Build the thread',
      body: [
        'Render `window.comments` as nested lists, then add collapse and expand with `aria-expanded` and a reply count.',
        'The tests find everything by role and accessible name, so follow the contract in each brief.',
      ],
      leet: { pose: 'hint', says: 'Write renderComment first. Make it work for Cy before you add buttons.' },
    },
    {
      kind: 'recap',
      title: 'Recap',
      body: ['Nested data wants a function that calls itself on the nested part. A list is the structure and the recursion is the loop.'],
      takeaways: [
        'A comment\'s replies are comments, so one function renders both.',
        'The base case is an empty `replies` array: skip it, leave no empty `ul`.',
        'Use `textContent`, never `innerHTML`, for user text.',
        'A toggle is a real `button` with `aria-expanded`, and its state lives on the element.',
      ],
      complexity: { time: 'O(n) for n comments', space: 'O(d) call stack for depth d' },
      scene: {
        structures: [thread(ALL_GOOD), calls([])],
        caption: 'Every comment drawn, at any depth',
      },
    },
  ],

  workspace: {
    kind: 'ui',
    setup,
    starter: { html, css: starterCss, js: starterJs },
    solution: { html, css: solutionCss, js: solutionJs },
    hints: [
      'Write `renderComment(comment)` that returns an `li` with a `strong` for the author and a `p` for the text. If `comment.replies.length` is above zero, build a `ul` by calling `renderComment` on each reply and append it to the same `li`.',
      'Set text with `textContent`. One comment contains markup on purpose, and `innerHTML` would turn it into real tags.',
      'For collapsing, create the button inside `renderComment` and toggle the reply list\'s `hidden` property and the button\'s `aria-expanded` there. Keeping the state on the elements means collapsing a parent never resets its children.',
    ],
    parts: [
      {
        title: 'Nested lists',
        brief: [
          'Render `window.comments` into the existing `ul` named "Comments". Every comment is a list item with its author in its own element (for example `strong`) and its text in another (for example `p`).',
          'Replies go in a nested `ul` inside their parent\'s `li`, at any depth. A comment with no replies gets no nested list. Show the text as plain text.',
        ],
        tests: [
          {
            name: 'renders every comment, however deep',
            code: `// Ada, Ben, Cy, Dee and Eli: Cy is a reply to a reply
expect(getAllByRole('listitem')).toHaveLength(5);`,
          },
          {
            name: 'shows author and text for each comment',
            code: `for (const c of ['Ada', 'Ben', 'Cy', 'Dee', 'Eli']) {
  getByText(c); // throws if no element holds exactly this author name
}
getByText('Great walkthrough, the diagrams helped a lot.');
getByText('Same here.');`,
          },
          {
            name: 'replies sit inside their parent',
            code: `const item = (name) => getByText(name).closest('li');
expect(item('Ada').contains(item('Ben'))).toBeTruthy();
expect(item('Ada').contains(item('Dee'))).toBeTruthy();
// Cy is two levels down, inside Ben, inside Ada
expect(item('Ben').contains(item('Cy'))).toBeTruthy();
expect(item('Ada').contains(item('Cy'))).toBeTruthy();
// Eli is a separate top-level comment
expect(item('Ada').contains(item('Eli'))).toBeFalsy();`,
          },
          {
            name: 'each level is one level deeper',
            code: `const parentItem = (name) => getByText(name).closest('li').parentElement.closest('li');
expect(parentItem('Cy')).toBe(getByText('Ben').closest('li'));
expect(parentItem('Ben')).toBe(getByText('Ada').closest('li'));
expect(parentItem('Ada')).toBeNull();
expect(parentItem('Eli')).toBeNull();`,
          },
          {
            name: 'leaf comments have no empty reply list',
            code: `// the top list, Ada's replies and Ben's replies: three lists, no hollow ones
expect(getAllByRole('list')).toHaveLength(3);
expect(getByRole('list', { name: 'Comments' }).children).toHaveLength(2);`,
          },
          {
            name: 'comment text shows as plain text',
            code: `// Eli's text contains <b>tags</b> on purpose
getByText('Use <b>tags</b> carefully');
expect($$('b')).toHaveLength(0);`,
          },
        ],
      },
      {
        title: 'Collapse and expand',
        brief: [
          'New requirement: every comment that has replies gets a real `button` inside its `li`, named "Ada: 2 replies" (author, colon, direct reply count, "reply" when there is one). Leaves get no button.',
          'The button has `aria-expanded`, "true" at first. Clicking it hides that comment\'s replies and sets "false"; clicking again shows them. Collapsing a parent must not reset a child that was collapsed.',
        ],
        tests: [
          {
            name: 'only comments with replies get a button',
            code: `// Ada and Ben have replies, the other three do not
expect(getAllByRole('button')).toHaveLength(2);`,
          },
          {
            name: 'button names carry the reply count',
            code: `const ada = getByRole('button', { name: 'Ada: 2 replies' });
const ben = getByRole('button', { name: 'Ben: 1 reply' }); // singular for one
expect(ada.getAttribute('aria-expanded')).toBe('true');
expect(ben.getAttribute('aria-expanded')).toBe('true');`,
          },
          {
            name: 'collapsing hides the replies',
            code: `await click(getByRole('button', { name: 'Ada: 2 replies' }));
expect(getByRole('button', { name: 'Ada: 2 replies' }).getAttribute('aria-expanded')).toBe('false');
// only Ada and Eli are left
expect(getAllByRole('listitem')).toHaveLength(2);
expect(queryByRole('button', { name: 'Ben: 1 reply' })).toBeNull();`,
          },
          {
            name: 'a collapsed comment keeps its own text',
            code: `await click(getByRole('button', { name: 'Ada: 2 replies' }));
getByText('Ada');
getByText('Great walkthrough, the diagrams helped a lot.');`,
          },
          {
            name: 'expanding shows the replies again',
            code: `const ada = getByRole('button', { name: 'Ada: 2 replies' });
await click(ada);
await click(ada);
expect(ada.getAttribute('aria-expanded')).toBe('true');
expect(getAllByRole('listitem')).toHaveLength(5);`,
          },
          {
            name: 'collapsing a parent keeps the child state',
            code: `// Ben collapsed first, then Ada collapsed and expanded: Ben must stay collapsed
await click(getByRole('button', { name: 'Ben: 1 reply' }));
expect(getAllByRole('listitem')).toHaveLength(4);
const ada = getByRole('button', { name: 'Ada: 2 replies' });
await click(ada);
await click(ada);
expect(getByRole('button', { name: 'Ben: 1 reply' }).getAttribute('aria-expanded')).toBe('false');
expect(getAllByRole('listitem')).toHaveLength(4);`,
          },
          {
            name: 'the keyboard toggles it too',
            code: `const ben = getByRole('button', { name: 'Ben: 1 reply' });
focus(ben);
await press('Enter');
expect(ben.getAttribute('aria-expanded')).toBe('false');
await press(' ');
expect(ben.getAttribute('aria-expanded')).toBe('true');`,
          },
        ],
      },
    ],
  },
};

export default lesson;
