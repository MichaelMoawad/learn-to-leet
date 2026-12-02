// Interview drill, UI workspace: a modal dialog (WAI-ARIA dialog pattern with a focus trap).
import type { InterviewDrill } from '../../interview-schema';

const starterHtml = `<main>
  <h1>Trip ideas</h1>
  <p>Ideas for the spring trip: coast path, night train, small museums.</p>
  <a href="#all-notes">All notes</a>
  <button type="button" id="open-dialog">Delete note</button>
</main>

<div class="backdrop" hidden>
  <div class="dialog">
    <button type="button" class="dialog-x" aria-label="Close">&times;</button>
    <h2 id="dialog-title">Delete this note?</h2>
    <p>This removes "Trip ideas" for good.</p>
    <div class="actions">
      <button type="button">Cancel</button>
      <button type="button">Delete</button>
    </div>
  </div>
</div>
`;

const solutionHtml = `<main>
  <h1>Trip ideas</h1>
  <p>Ideas for the spring trip: coast path, night train, small museums.</p>
  <a href="#all-notes">All notes</a>
  <button type="button" id="open-dialog">Delete note</button>
</main>

<div class="backdrop" hidden>
  <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
    <button type="button" class="dialog-x" aria-label="Close" data-close>&times;</button>
    <h2 id="dialog-title">Delete this note?</h2>
    <p>This removes "Trip ideas" for good.</p>
    <div class="actions">
      <button type="button" class="cancel" data-close>Cancel</button>
      <button type="button" data-close>Delete</button>
    </div>
  </div>
</div>
`;

const starterCss = `body {
  font-family: system-ui, sans-serif;
  margin: 0;
}

main {
  padding: 24px;
}

.backdrop {
  position: fixed;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(20, 20, 30, 0.55);
}

/* display: flex above beats the hidden attribute, so say it again */
.backdrop[hidden] {
  display: none;
}

.dialog {
  position: relative;
  width: min(360px, 90vw);
  padding: 24px;
  border-radius: 8px;
  background: #fff;
}

.dialog-x {
  position: absolute;
  top: 8px;
  right: 8px;
  border: 0;
  background: none;
  font-size: 24px;
  cursor: pointer;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
`;

const solutionCss = `${starterCss}
.dialog button:focus-visible,
main button:focus-visible,
main a:focus-visible {
  outline: 3px solid #3b6ef5;
  outline-offset: 2px;
}
`;

const starterJs = `// Open the dialog from the button, close it again, and keep keyboard focus where it belongs.
const opener = document.querySelector('#open-dialog');
const backdrop = document.querySelector('.backdrop');
`;

const solutionJs = `const opener = document.querySelector('#open-dialog');
const backdrop = document.querySelector('.backdrop');
const dialog = backdrop.querySelector('[role="dialog"]');
const page = document.querySelector('main');
let lastFocused = null; // whatever had focus before the dialog opened

function open() {
  lastFocused = document.activeElement;
  backdrop.hidden = false;
  page.setAttribute('inert', ''); // the page behind cannot be focused or read while the dialog is open
  dialog.querySelector('.cancel').focus(); // start on the safe choice, not the destructive one
}

function close() {
  backdrop.hidden = true;
  page.removeAttribute('inert'); // before focus(), or the opener would refuse it
  if (lastFocused) lastFocused.focus();
  lastFocused = null;
}

opener.addEventListener('click', open);

dialog.addEventListener('click', (event) => {
  if (event.target.closest('[data-close]')) close();
});

// A click on the dim area itself, not on the box, closes.
backdrop.addEventListener('click', (event) => {
  if (event.target === backdrop) close();
});

document.addEventListener('keydown', (event) => {
  if (backdrop.hidden) return; // the trap and Escape only exist while the dialog is open
  if (event.key === 'Escape') {
    close();
    return;
  }
  if (event.key !== 'Tab') return;
  const stops = Array.from(dialog.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'));
  const first = stops[0];
  const last = stops[stops.length - 1];
  const active = document.activeElement;
  if (!dialog.contains(active)) {
    event.preventDefault();
    first.focus();
  } else if (event.shiftKey && active === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
});
`;

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'modal-dialog',
  title: 'Modal dialog',
  module: 'browser-coding',
  topic: 'ARIA dialog and focus',
  difficulty: 'medium',
  minutes: 35,
  problem: {
    statement: [
      'A notes app asks for confirmation before it deletes a note. Build the confirmation dialog in plain HTML, CSS and JS, with no libraries.',
      'The page has a button named "Delete note". Clicking it opens a modal dialog titled "Delete this note?" with three buttons: Close (a cross in the corner), Cancel and Delete. Any of the three closes the dialog. A screen reader should announce a modal dialog with that title, and keyboard focus should move into it when it opens.',
      'Expect follow-up requirements about keyboard behaviour once the basics work.',
    ],
    examples: [
      { input: 'Click "Delete note"', output: 'The dialog appears and focus moves to Cancel' },
      { input: 'Click Cancel', output: 'The dialog closes' },
    ],
    constraints: ['Plain HTML, CSS and JS, no framework', 'Do not use the built-in dialog element', 'The dialog markup is already on the page, hidden'],
  },
  workspace: {
    kind: 'ui',
    starter: { html: starterHtml, css: starterCss, js: starterJs },
    solution: { html: solutionHtml, css: solutionCss, js: solutionJs },
    hints: [
      'Add role "dialog", aria-modal "true" and aria-labelledby pointing at the heading id to the dialog box. Show and hide the whole backdrop with its hidden attribute, and focus the Cancel button when it opens.',
      'On open, save document.activeElement. On close, hide the dialog and call focus() on the saved element. Put one keydown listener on the document and return early when the dialog is closed, so Escape does nothing else.',
      'For the trap, list the focusable elements inside the dialog. On Tab from the last one, preventDefault and focus the first. On Shift+Tab from the first, preventDefault and focus the last. While open, mark the main element inert so the page behind cannot be reached.',
    ],
    parts: [
      {
        title: 'Open and close the dialog',
        brief: [
          'Clicking "Delete note" shows the dialog. The dialog box has role "dialog", `aria-modal="true"` and the accessible name "Delete this note?", taken from its heading.',
          'When it opens, focus moves to the Cancel button. The buttons named Close, Cancel and Delete each close it. Before it opens, it must not be in the accessibility tree.',
        ],
        tests: [
          {
            name: 'dialog is not available before opening',
            code: `// the whole backdrop is hidden, so no dialog exists for a screen reader
expect(queryByRole('dialog')).toBeNull();`,
          },
          {
            name: 'clicking the button opens the dialog',
            code: `await click(getByRole('button', { name: 'Delete note' }));
getByRole('dialog'); // throws if it is still hidden`,
          },
          {
            name: 'dialog is named by its heading',
            code: `await click(getByRole('button', { name: 'Delete note' }));
getByRole('dialog', { name: 'Delete this note?' });`,
          },
          {
            name: 'dialog says it is modal',
            code: `await click(getByRole('button', { name: 'Delete note' }));
expect(getByRole('dialog').getAttribute('aria-modal')).toBe('true');`,
          },
          {
            name: 'focus moves to cancel on open',
            code: `await click(getByRole('button', { name: 'Delete note' }));
// the safe choice gets focus, not the destructive one
expect(document.activeElement).toBe(getByRole('button', { name: 'Cancel' }));`,
          },
          {
            name: 'close, cancel and delete each close it',
            code: `for (const name of ['Close', 'Cancel', 'Delete']) {
  await click(getByRole('button', { name: 'Delete note' }));
  await click(getByRole('button', { name: name }));
  expect(queryByRole('dialog')).toBeNull();
}`,
          },
        ],
      },
      {
        title: 'Escape, backdrop and focus return',
        brief: [
          'New requirement: Escape closes the dialog, and so does a click on the dim overlay (the element with class `backdrop`) outside the dialog box. A click inside the box must not close it.',
          'When it closes, by any route, focus goes back to the button that opened it. Escape with the dialog closed does nothing.',
        ],
        tests: [
          {
            name: 'escape closes the dialog',
            code: `await click(getByRole('button', { name: 'Delete note' }));
await press('Escape');
expect(queryByRole('dialog')).toBeNull();`,
          },
          {
            name: 'focus returns to the opener after escape',
            code: `const opener = getByRole('button', { name: 'Delete note' });
await click(opener);
await press('Escape');
expect(document.activeElement).toBe(opener);`,
          },
          {
            name: 'focus returns to the opener after cancel',
            code: `const opener = getByRole('button', { name: 'Delete note' });
await click(opener);
await click(getByRole('button', { name: 'Cancel' }));
expect(document.activeElement).toBe(opener);`,
          },
          {
            name: 'clicking the backdrop closes it',
            code: `await click(getByRole('button', { name: 'Delete note' }));
await click($('.backdrop'));
expect(queryByRole('dialog')).toBeNull();`,
          },
          {
            name: 'clicking inside the box keeps it open',
            code: `await click(getByRole('button', { name: 'Delete note' }));
await click(getByRole('heading', { name: 'Delete this note?' }));
getByRole('dialog'); // a click that bubbles up to the backdrop must not close it`,
          },
          {
            name: 'escape does nothing while closed',
            code: `const link = getByRole('link', { name: 'All notes' });
focus(link);
await press('Escape');
// a careless close() would steal focus to a stale opener
expect(document.activeElement).toBe(link);`,
          },
          {
            name: 'it can be opened again',
            code: `const opener = getByRole('button', { name: 'Delete note' });
await click(opener);
await press('Escape');
await click(opener);
getByRole('dialog');
expect(document.activeElement).toBe(getByRole('button', { name: 'Cancel' }));`,
          },
        ],
      },
      {
        title: 'Trap focus inside',
        brief: [
          'New requirement: while the dialog is open, focus cannot leave it. Tab on the last button (Delete) wraps to the first (Close), and Shift+Tab on Close wraps to Delete.',
          'The page behind should be marked unavailable, with `inert` or `aria-hidden="true"` on the main element, and restored on close. Once closed, Tab must move through the page normally again.',
        ],
        tests: [
          {
            name: 'tab on the last button wraps to the first',
            code: `await click(getByRole('button', { name: 'Delete note' }));
focus(getByRole('button', { name: 'Delete' }));
await press('Tab');
expect(document.activeElement).toBe(getByRole('button', { name: 'Close' }));`,
          },
          {
            name: 'shift tab on the first button wraps to the last',
            code: `await click(getByRole('button', { name: 'Delete note' }));
focus(getByRole('button', { name: 'Close' }));
await press('Shift+Tab');
expect(document.activeElement).toBe(getByRole('button', { name: 'Delete' }));`,
          },
          {
            name: 'tab in the middle moves on normally',
            code: `await click(getByRole('button', { name: 'Delete note' }));
focus(getByRole('button', { name: 'Close' }));
await press('Tab');
expect(document.activeElement).toBe(getByRole('button', { name: 'Cancel' }));`,
          },
          {
            name: 'focus never leaves after many tabs',
            code: `await click(getByRole('button', { name: 'Delete note' }));
const dialog = getByRole('dialog');
for (let i = 0; i < 8; i++) {
  await press('Tab');
  expect(dialog.contains(document.activeElement)).toBe(true);
}
for (let i = 0; i < 8; i++) {
  await press('Shift+Tab');
  expect(dialog.contains(document.activeElement)).toBe(true);
}`,
          },
          {
            name: 'the page behind is unavailable while open',
            code: `await click(getByRole('button', { name: 'Delete note' }));
const page = $('main');
expect(page.hasAttribute('inert') || page.getAttribute('aria-hidden') === 'true').toBe(true);`,
          },
          {
            name: 'closing makes the page available again',
            code: `await click(getByRole('button', { name: 'Delete note' }));
await press('Escape');
const page = $('main');
expect(page.hasAttribute('inert')).toBe(false);
expect(page.getAttribute('aria-hidden')).not.toBe('true');`,
          },
          {
            name: 'tab is free again once closed',
            code: `await click(getByRole('button', { name: 'Delete note' }));
await press('Escape');
focus(getByRole('link', { name: 'All notes' }));
await press('Tab');
// a trap that stays on after closing would swallow this Tab
expect(document.activeElement).toBe(getByRole('button', { name: 'Delete note' }));`,
          },
        ],
      },
    ],
  },
};

export default drill;
