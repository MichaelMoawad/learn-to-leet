// Interview drill, UI workspace: accessible tabs (WAI-ARIA tabs pattern, automatic activation).
import type { InterviewDrill } from '../../interview-schema';

const starterHtml = `<div class="tabs">
  <h1>Your account</h1>
  <div class="tab-list">
    <button type="button" class="tab" id="tab-profile">Profile</button>
    <button type="button" class="tab" id="tab-security">Security</button>
    <button type="button" class="tab" id="tab-billing">Billing</button>
  </div>
  <section class="panel" id="panel-profile">
    <p>Update your display name and photo.</p>
  </section>
  <section class="panel" id="panel-security">
    <p>Change your password and review sign-in devices.</p>
  </section>
  <section class="panel" id="panel-billing">
    <p>Your plan is Studio, billed monthly.</p>
  </section>
</div>
`;

const solutionHtml = `<div class="tabs">
  <h1>Your account</h1>
  <div class="tab-list" role="tablist" aria-label="Account settings">
    <button type="button" class="tab" role="tab" id="tab-profile" aria-controls="panel-profile">Profile</button>
    <button type="button" class="tab" role="tab" id="tab-security" aria-controls="panel-security">Security</button>
    <button type="button" class="tab" role="tab" id="tab-billing" aria-controls="panel-billing">Billing</button>
  </div>
  <section class="panel" role="tabpanel" id="panel-profile" aria-labelledby="tab-profile" tabindex="0">
    <p>Update your display name and photo.</p>
  </section>
  <section class="panel" role="tabpanel" id="panel-security" aria-labelledby="tab-security" tabindex="0" hidden>
    <p>Change your password and review sign-in devices.</p>
  </section>
  <section class="panel" role="tabpanel" id="panel-billing" aria-labelledby="tab-billing" tabindex="0" hidden>
    <p>Your plan is Studio, billed monthly.</p>
  </section>
</div>
`;

const starterCss = `body {
  font-family: system-ui, sans-serif;
  padding: 24px;
}

.tab-list {
  display: flex;
  gap: 4px;
  border-bottom: 1px solid #d4d4dc;
}

.tab {
  padding: 8px 16px;
  border: 0;
  border-bottom: 3px solid transparent;
  background: none;
  font: inherit;
  cursor: pointer;
}

.panel {
  padding: 16px 0;
}
`;

const solutionCss = `${starterCss}
.tab[aria-selected="true"] {
  border-bottom-color: #3b6ef5;
  font-weight: 600;
}

.tab:focus-visible,
.panel:focus-visible {
  outline: 3px solid #3b6ef5;
  outline-offset: 2px;
}
`;

const starterJs = `// Make the buttons a tab set: show one panel at a time, and mark the active tab for screen readers.
const tabs = Array.from(document.querySelectorAll('.tab'));
const panels = Array.from(document.querySelectorAll('.panel'));
`;

const solutionJs = `const tablist = document.querySelector('[role="tablist"]');
const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));

// One function owns all the state: which tab is selected, who is a tab stop, which panel shows.
function select(index, moveFocus) {
  tabs.forEach((tab, i) => {
    const on = i === index;
    tab.setAttribute('aria-selected', String(on));
    tab.tabIndex = on ? 0 : -1; // roving tabindex: Tab leaves the tab list from the selected tab
    panels[i].hidden = !on;
  });
  if (moveFocus) tabs[index].focus();
}

select(0, false);

tablist.addEventListener('click', (event) => {
  const tab = event.target.closest('[role="tab"]');
  if (tab) select(tabs.indexOf(tab), false);
});

tablist.addEventListener('keydown', (event) => {
  const current = tabs.indexOf(event.target.closest('[role="tab"]'));
  if (current < 0) return;
  const last = tabs.length - 1;
  let next = null;
  if (event.key === 'ArrowRight') next = current === last ? 0 : current + 1;
  else if (event.key === 'ArrowLeft') next = current === 0 ? last : current - 1;
  else if (event.key === 'Home') next = 0;
  else if (event.key === 'End') next = last;
  if (next === null) return;
  event.preventDefault();
  select(next, true); // automatic activation: moving focus also selects
});
`;

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'accessible-tabs',
  title: 'Accessible tabs',
  module: 'browser-coding',
  topic: 'ARIA tabs pattern',
  difficulty: 'medium',
  minutes: 30,
  problem: {
    statement: [
      'An account page has three sections: Profile, Security and Billing. Turn the markup into a tab set in plain HTML, CSS and JS, with no libraries.',
      'Only one section is shown at a time. Clicking a tab shows its section and hides the others, and the first tab is selected when the page loads. A screen reader should hear a tab list with three tabs, which one is selected, and a section that is named after its tab.',
      'Expect follow-up requirements, such as keyboard support, once the basics work.',
    ],
    examples: [
      { input: 'Page loads', output: 'Profile is selected and only the Profile section is shown' },
      { input: 'Click Billing', output: 'Billing is selected, the Billing section shows and Profile is hidden' },
    ],
    constraints: ['Plain HTML, CSS and JS, no framework', 'Hidden sections must also be hidden from screen readers'],
  },
  workspace: {
    kind: 'ui',
    starter: { html: starterHtml, css: starterCss, js: starterJs },
    solution: { html: solutionHtml, css: solutionCss, js: solutionJs },
    hints: [
      'Mark up the pattern: role "tablist" with an aria-label on the container, role "tab" on each button with aria-selected and aria-controls pointing at its panel id, role "tabpanel" on each section with aria-labelledby pointing back at its tab.',
      'Keep one select(index) function that sets aria-selected, tabIndex and the hidden attribute on every tab and panel. Click and keys can both call it, so they never disagree.',
      'For keys, listen once on the tablist. Right and Left step by one and wrap at the ends, Home and End jump to the first and last. Moving focus also selects, and call preventDefault so Home and End do not scroll the page.',
    ],
    parts: [
      {
        title: 'Tabs, panels and clicking',
        brief: [
          'Make the markup a tab set. The container has role "tablist" and the name "Account settings". The buttons have role "tab", named Profile, Security and Billing, and each section has role "tabpanel" named after its tab.',
          'The selected tab has `aria-selected="true"` and its panel is the only visible one. Clicking a tab selects it. Link each tab to its panel with `aria-controls`.',
        ],
        tests: [
          {
            name: 'tab list has a name and three tabs',
            code: `getByRole('tablist', { name: 'Account settings' });
for (const name of ['Profile', 'Security', 'Billing']) {
  getByRole('tab', { name }); // throws if missing
}`,
          },
          {
            name: 'first tab is selected on load',
            code: `const selected = getAllByRole('tab', { selected: true });
expect(selected).toHaveLength(1);
expect(selected[0]).toBe(getByRole('tab', { name: 'Profile' }));`,
          },
          {
            name: 'only the selected panel is visible',
            code: `// hidden panels must leave the accessibility tree, so getAllByRole does not see them
const panels = getAllByRole('tabpanel');
expect(panels).toHaveLength(1);
expect(panels[0]).toBe(getByRole('tabpanel', { name: 'Profile' }));`,
          },
          {
            name: 'clicking a tab switches the panel',
            code: `await click(getByRole('tab', { name: 'Security' }));
expect(getByRole('tab', { name: 'Security' }).getAttribute('aria-selected')).toBe('true');
expect(getByRole('tab', { name: 'Profile' }).getAttribute('aria-selected')).toBe('false');
expect(getAllByRole('tabpanel')).toHaveLength(1);
getByRole('tabpanel', { name: 'Security' });`,
          },
          {
            name: 'the new panel shows its content',
            code: `await click(getByRole('tab', { name: 'Billing' }));
const panel = getByRole('tabpanel', { name: 'Billing' });
expect(panel.textContent.includes('billed monthly')).toBe(true);`,
          },
          {
            name: 'each tab points at its panel',
            code: `for (const name of ['Profile', 'Security', 'Billing']) {
  const tab = getByRole('tab', { name });
  const panel = document.getElementById(tab.getAttribute('aria-controls'));
  expect(panel).toBeTruthy(); // aria-controls must name a real id
  expect(panel.getAttribute('role')).toBe('tabpanel');
}`,
          },
          {
            name: 'clicking the selected tab keeps it selected',
            code: `const profile = getByRole('tab', { name: 'Profile' });
await click(profile); // a wrong toggle would deselect it and show nothing
expect(profile.getAttribute('aria-selected')).toBe('true');
getByRole('tabpanel', { name: 'Profile' });`,
          },
        ],
      },
      {
        title: 'Arrow keys and roving tabindex',
        brief: [
          'New requirement: keyboard users. With focus on a tab, Arrow Right and Arrow Left move to the next and previous tab, wrapping at the ends, and Home and End jump to the first and last. Moving focus also selects that tab and shows its panel.',
          'Use a roving tabindex: only the selected tab has tabindex 0 and the others have -1, so one Tab press leaves the tab list.',
        ],
        tests: [
          {
            name: 'only the selected tab is a tab stop',
            code: `const stops = () => getAllByRole('tab').map((tab) => tab.tabIndex);
expect(stops()).toEqual([0, -1, -1]);`,
          },
          {
            name: 'arrow right selects and focuses the next tab',
            code: `focus(getByRole('tab', { name: 'Profile' }));
await press('ArrowRight');
const security = getByRole('tab', { name: 'Security' });
expect(document.activeElement).toBe(security);
expect(security.getAttribute('aria-selected')).toBe('true');
getByRole('tabpanel', { name: 'Security' });`,
          },
          {
            name: 'arrow right on the last tab wraps to the first',
            code: `await click(getByRole('tab', { name: 'Billing' }));
await press('ArrowRight');
expect(document.activeElement).toBe(getByRole('tab', { name: 'Profile' }));
expect(getByRole('tab', { name: 'Profile' }).getAttribute('aria-selected')).toBe('true');`,
          },
          {
            name: 'arrow left on the first tab wraps to the last',
            code: `focus(getByRole('tab', { name: 'Profile' }));
await press('ArrowLeft');
expect(document.activeElement).toBe(getByRole('tab', { name: 'Billing' }));
getByRole('tabpanel', { name: 'Billing' });`,
          },
          {
            name: 'home and end jump to the ends',
            code: `focus(getByRole('tab', { name: 'Security' }));
await press('End');
expect(document.activeElement).toBe(getByRole('tab', { name: 'Billing' }));
await press('Home');
expect(document.activeElement).toBe(getByRole('tab', { name: 'Profile' }));
expect(getByRole('tab', { name: 'Profile' }).getAttribute('aria-selected')).toBe('true');`,
          },
          {
            name: 'the tab stop follows the selection',
            code: `await click(getByRole('tab', { name: 'Billing' }));
expect(getAllByRole('tab').map((tab) => tab.tabIndex)).toEqual([-1, -1, 0]);
await press('ArrowLeft');
expect(getAllByRole('tab').map((tab) => tab.tabIndex)).toEqual([-1, 0, -1]);`,
          },
          {
            name: 'tab key leaves the tab list in one press',
            code: `focus(getByRole('tab', { name: 'Profile' }));
await press('Tab');
// a wrong solution leaves every tab in the tab order, so Tab lands on Security
expect(document.activeElement.getAttribute('role')).not.toBe('tab');`,
          },
          {
            name: 'other keys change nothing',
            code: `focus(getByRole('tab', { name: 'Profile' }));
await press('a');
await press('ArrowDown');
expect(document.activeElement).toBe(getByRole('tab', { name: 'Profile' }));
expect(getByRole('tab', { name: 'Profile' }).getAttribute('aria-selected')).toBe('true');`,
          },
        ],
      },
    ],
  },
};

export default drill;
