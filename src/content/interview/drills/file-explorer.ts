// Interview drill, UI workspace: an accessible file tree (WAI-ARIA tree view pattern).
import type { InterviewDrill } from '../../interview-schema';

const html = `<div class="explorer">
  <h1 id="explorer-title">Project files</h1>
  <ul id="tree" role="tree" aria-labelledby="explorer-title">
    <!-- render window.files here -->
  </ul>
</div>
`;

const setup = `window.files = [
  {
    name: 'src',
    children: [
      { name: 'components', children: [{ name: 'Button.js' }, { name: 'Card.js' }] },
      { name: 'app.js' },
    ],
  },
  { name: 'docs', children: [{ name: 'intro.md' }] },
  { name: 'README.md' },
];
`;

const starterCss = `body {
  font-family: system-ui, sans-serif;
  padding: 24px;
}

#tree,
#tree ul {
  list-style: none;
  margin: 0;
  padding: 0;
}

#tree ul {
  padding-left: 18px;
}

.label {
  display: block;
  padding: 4px 8px;
  border-radius: 4px;
  cursor: pointer;
}
`;

const solutionCss = `${starterCss}
.twisty {
  display: inline-block;
  width: 1em;
  color: #6b6b78;
  transition: transform 0.1s;
}

[aria-expanded="true"] > .label .twisty {
  transform: rotate(90deg);
}

[role="treeitem"]:focus {
  outline: none;
}

[role="treeitem"]:focus > .label {
  outline: 2px solid #3b6ef5;
}
`;

const starterJs = `// Render window.files into #tree: every node is a treeitem, every folder has aria-expanded and a group of children.
const tree = document.querySelector('#tree');
const files = window.files;
`;

const solutionJs = `const tree = document.querySelector('#tree');

// Build one level of the tree. The top level goes straight into the existing role="tree" list.
function build(nodes, list) {
  for (const node of nodes) {
    const item = document.createElement('li');
    item.setAttribute('role', 'treeitem');
    // The name is the node's own label, so a folder is not named after everything inside it.
    item.setAttribute('aria-label', node.name);
    item.tabIndex = -1;

    const label = document.createElement('span');
    label.className = 'label';
    label.innerHTML = '<span class="twisty" aria-hidden="true">' + (node.children ? '\\u25B8' : '') + '</span>';
    label.append(node.name);
    item.appendChild(label);

    if (node.children) {
      item.setAttribute('aria-expanded', 'false');
      const group = document.createElement('ul');
      group.setAttribute('role', 'group');
      group.hidden = true;
      build(node.children, group);
      item.appendChild(group);
    }
    list.appendChild(item);
  }
}

build(window.files, tree);

const isFolder = (item) => item.hasAttribute('aria-expanded');
const groupOf = (item) => item.querySelector('[role="group"]');

function setExpanded(item, open) {
  item.setAttribute('aria-expanded', String(open));
  groupOf(item).hidden = !open;
}

// Items you can currently see, in reading order: not inside a collapsed group.
function visibleItems() {
  return Array.from(tree.querySelectorAll('[role="treeitem"]')).filter((item) => !item.closest('[hidden]'));
}

// Roving tabindex: exactly one item in the whole tree is a tab stop.
function setStop(item) {
  tree.querySelectorAll('[role="treeitem"]').forEach((el) => {
    el.tabIndex = el === item ? 0 : -1;
  });
  item.focus();
}

setStop(tree.querySelector('[role="treeitem"]'));

// One listener per event on the tree, not one per item.
tree.addEventListener('click', (event) => {
  const item = event.target.closest('[role="treeitem"]');
  if (!item) return;
  setStop(item);
  if (isFolder(item)) setExpanded(item, item.getAttribute('aria-expanded') !== 'true');
});

tree.addEventListener('keydown', (event) => {
  const item = event.target.closest('[role="treeitem"]');
  if (!item) return;
  const items = visibleItems();
  const index = items.indexOf(item);
  const open = item.getAttribute('aria-expanded') === 'true';
  let handled = true;

  if (event.key === 'ArrowDown') {
    setStop(items[Math.min(index + 1, items.length - 1)]);
  } else if (event.key === 'ArrowUp') {
    setStop(items[Math.max(index - 1, 0)]);
  } else if (event.key === 'ArrowRight') {
    if (isFolder(item) && !open) setExpanded(item, true);
    else if (isFolder(item)) setStop(items[index + 1]); // first child of an open folder
  } else if (event.key === 'ArrowLeft') {
    if (isFolder(item) && open) setExpanded(item, false);
    else {
      const parent = item.parentElement.closest('[role="treeitem"]');
      if (parent) setStop(parent);
    }
  } else if (event.key === 'Enter' || event.key === ' ') {
    if (isFolder(item)) setExpanded(item, !open);
  } else {
    handled = false;
  }
  if (handled) event.preventDefault(); // keep arrows and Space from scrolling the page
});
`;

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'file-explorer',
  title: 'File explorer',
  module: 'browser-coding',
  topic: 'ARIA tree view',
  difficulty: 'medium',
  minutes: 35,
  lesson: 'event-delegation',
  problem: {
    statement: [
      'A code editor needs a sidebar that shows a project as a tree of folders and files. Build it in plain HTML, CSS and JS, with no libraries.',
      'The data is already on the page as window.files: an array of nodes, where each node has a name and, if it is a folder, a children array of more nodes. Render it as an accessible tree. Folders start collapsed. Clicking a folder opens it to show its children, and clicking it again closes it. Folders can nest, and a folder remembers which of its own folders were open.',
      'Expect follow-up requirements, such as keyboard support, once the basics work.',
    ],
    examples: [
      { input: 'Click src', output: 'src opens and shows components and app.js, while components is still closed' },
      { input: 'Click src again', output: 'src closes and its children disappear' },
    ],
    constraints: ['Plain HTML, CSS and JS, no framework', 'Files and folders can be nested to any depth', 'Folders start collapsed'],
  },
  workspace: {
    kind: 'ui',
    setup,
    starter: { html, css: starterCss, js: starterJs },
    solution: { html, css: solutionCss, js: solutionJs },
    hints: [
      'Build the tree from window.files with one recursive function. A folder is an li with role "treeitem", aria-expanded and a child ul with role "group". Give each treeitem an aria-label with just its own name, so a folder is not named after its contents.',
      'Hide a collapsed folder\'s group with the hidden attribute, and flip aria-expanded and hidden together in one setExpanded function. Listen once on the tree and find the item by calling closest on event.target with the selector [role="treeitem"].',
      'For keys, work from the list of visible items (those not inside a [hidden] group). Right opens a closed folder or steps into an open one, Left closes an open folder or steps out to the parent. Set tabIndex 0 on one item and -1 on every other item in the whole tree.',
    ],
    parts: [
      {
        title: 'Render and expand folders',
        brief: [
          'Render window.files into the existing tree. Every node is an element with role "treeitem" whose accessible name is just its own name, such as "src" or "README.md". Folders have `aria-expanded` and a child list with role "group".',
          'Folders start collapsed with their children hidden. Clicking a folder toggles it. Files have no `aria-expanded`.',
        ],
        tests: [
          {
            name: 'the tree is named from its heading',
            code: `getByRole('tree', { name: 'Project files' }); // throws if the tree has no such name`,
          },
          {
            name: 'top level items are shown',
            code: `for (const name of ['src', 'docs', 'README.md']) {
  getByRole('treeitem', { name }); // throws if missing
}`,
          },
          {
            name: 'children stay hidden until a folder opens',
            code: `// a collapsed folder's children must be hidden, not just visually pushed away
expect(queryByRole('treeitem', { name: 'app.js' })).toBeNull();
expect(queryByRole('treeitem', { name: 'intro.md' })).toBeNull();`,
          },
          {
            name: 'folders report expanded state, files do not',
            code: `expect(getByRole('treeitem', { name: 'src' }).getAttribute('aria-expanded')).toBe('false');
expect(getByRole('treeitem', { name: 'README.md' }).hasAttribute('aria-expanded')).toBe(false);`,
          },
          {
            name: 'clicking a folder opens it',
            code: `await click(getByRole('treeitem', { name: 'src' }));
expect(getByRole('treeitem', { name: 'src' }).getAttribute('aria-expanded')).toBe('true');
getByRole('treeitem', { name: 'components' });
getByRole('treeitem', { name: 'app.js' });`,
          },
          {
            name: 'clicking an open folder closes it',
            code: `const src = getByRole('treeitem', { name: 'src' });
await click(src);
await click(src);
expect(src.getAttribute('aria-expanded')).toBe('false');
expect(queryByRole('treeitem', { name: 'app.js' })).toBeNull();`,
          },
          {
            name: 'nested folders open on their own',
            code: `await click(getByRole('treeitem', { name: 'src' }));
// only src is open: components keeps its children hidden
expect(queryByRole('treeitem', { name: 'Button.js' })).toBeNull();
await click(getByRole('treeitem', { name: 'components' }));
const button = getByRole('treeitem', { name: 'Button.js' });
// the child sits inside its parent folder in the DOM
expect(getByRole('treeitem', { name: 'components' }).contains(button)).toBe(true);`,
          },
          {
            name: 'closing a parent keeps its children\'s state',
            code: `const src = getByRole('treeitem', { name: 'src' });
await click(src);
await click(getByRole('treeitem', { name: 'components' }));
await click(src); // close src: everything inside goes away
expect(queryByRole('treeitem', { name: 'Button.js' })).toBeNull();
await click(src); // open it again: components was open, so it still is
getByRole('treeitem', { name: 'Button.js' });`,
          },
        ],
      },
      {
        title: 'Keyboard navigation',
        brief: [
          'New requirement: keyboard users. Arrow Down and Arrow Up move focus between the visible items. Arrow Right opens a closed folder, or moves into an open one. Arrow Left closes an open folder, or moves to the parent. Enter toggles a folder.',
          'Use a roving tabindex: exactly one treeitem in the whole tree has tabindex 0, starting with the first, and it follows focus. Arrow keys must not scroll the page.',
        ],
        tests: [
          {
            name: 'tab stop starts on the first item and follows arrows',
            code: `const stops = () => $$('[role="treeitem"]').filter((el) => el.tabIndex === 0);
const src = getByRole('treeitem', { name: 'src' });
expect(stops()).toEqual([src]);
focus(src);
await press('ArrowDown');
const docs = getByRole('treeitem', { name: 'docs' });
expect(document.activeElement).toBe(docs);
// exactly one tab stop, even though hidden items exist
expect(stops()).toEqual([docs]);`,
          },
          {
            name: 'arrows skip the children of a closed folder',
            code: `focus(getByRole('treeitem', { name: 'src' }));
await press('ArrowDown');
expect(document.activeElement).toBe(getByRole('treeitem', { name: 'docs' }));
await press('ArrowUp');
expect(document.activeElement).toBe(getByRole('treeitem', { name: 'src' }));`,
          },
          {
            name: 'up from after an open folder lands on its last child',
            code: `await click(getByRole('treeitem', { name: 'src' }));
focus(getByRole('treeitem', { name: 'docs' }));
await press('ArrowUp');
// components is closed, so the last visible item above docs is app.js
expect(document.activeElement).toBe(getByRole('treeitem', { name: 'app.js' }));`,
          },
          {
            name: 'right opens a closed folder, then enters it',
            code: `const src = getByRole('treeitem', { name: 'src' });
focus(src);
await press('ArrowRight');
expect(src.getAttribute('aria-expanded')).toBe('true');
expect(document.activeElement).toBe(src); // opening does not move focus
await press('ArrowRight');
expect(document.activeElement).toBe(getByRole('treeitem', { name: 'components' }));`,
          },
          {
            name: 'left closes an open folder',
            code: `const src = getByRole('treeitem', { name: 'src' });
await click(src);
await press('ArrowLeft');
expect(src.getAttribute('aria-expanded')).toBe('false');
expect(document.activeElement).toBe(src);`,
          },
          {
            name: 'left on a child goes to its parent',
            code: `const src = getByRole('treeitem', { name: 'src' });
await click(src);
focus(getByRole('treeitem', { name: 'app.js' }));
await press('ArrowLeft');
expect(document.activeElement).toBe(src);
expect(src.getAttribute('aria-expanded')).toBe('true'); // moving up must not close it`,
          },
          {
            name: 'enter toggles a folder',
            code: `const src = getByRole('treeitem', { name: 'src' });
focus(src);
await press('Enter');
expect(src.getAttribute('aria-expanded')).toBe('true');
await press('Enter');
expect(src.getAttribute('aria-expanded')).toBe('false');`,
          },
          {
            name: 'arrow keys do not scroll the page',
            code: `const prevented = [];
document.addEventListener('keydown', (event) => prevented.push(event.defaultPrevented));
focus(getByRole('treeitem', { name: 'src' }));
for (const key of ['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft']) {
  await press(key);
}
expect(prevented).toEqual([true, true, true, true]);`,
          },
        ],
      },
    ],
  },
};

export default drill;
