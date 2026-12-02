// Interview drill with a UI workspace (SPEC section 10.3). Use this file as the template for
// browser coding drills.
//
// Shape of a UI workspace:
// - starter and solution are three files: `html` is the body of the page (no <html>, <head> or
//   <script> tags), `css` is one stylesheet, `js` is one classic script that runs after the HTML.
//   The starter gives the structure and leaves the behaviour to the user; it must fail at least
//   one test in part 1. The solution is a single reference that passes every part.
// - setup (optional) runs before the user's JS in the preview and in every test: put fake APIs and
//   data there (window.api = ...), never in the starter.
// - parts add requirements the way an interviewer does mid-question. Each brief says what is new
//   and names any contract the tests rely on (class names, labels, text), since the user cannot
//   guess those. Part k + 1 unlocks once part k passes.
// - tests are async function bodies in plain JS. Every test runs in a fresh copy of the page with
//   the fake clock, so tests never share state. Prefer roles and accessible names (getByRole,
//   getByLabelText) over CSS selectors, so any reasonable markup passes. The test code is shown
//   when a row fails, so keep each test short and add a comment where the intent is not obvious.
//   Helpers: see the UiWorkspace comment in interview-schema.ts and the header of
//   src/interview/ui/kit.js (which also has hover and unhover).
// - check-content runs checkUiWorkspace on this file: solution passes all, starter fails part 1.
import type { InterviewDrill } from '../../interview-schema';

const html = `<div class="rating">
  <p id="rating-label" class="rating-label">Rate this recipe</p>
  <div class="stars" role="radiogroup" aria-labelledby="rating-label">
    <!-- the five stars go here -->
  </div>
  <p class="rating-text" aria-live="polite">No rating yet</p>
</div>
`;

const starterCss = `body {
  font-family: system-ui, sans-serif;
  padding: 24px;
}

.stars {
  display: flex;
  gap: 4px;
}

.star {
  font-size: 32px;
  line-height: 1;
  padding: 4px;
  border: 0;
  background: none;
  color: #c9c9d1;
  cursor: pointer;
}
`;

const solutionCss = `${starterCss}
.star.is-filled {
  color: #f2a900;
}

.star:focus-visible {
  outline: 3px solid #3b6ef5;
  outline-offset: 2px;
}
`;

const starterJs = `// Build five star buttons inside .stars, then make a click set the rating.
const group = document.querySelector('.stars');
const live = document.querySelector('.rating-text');
let rating = 0;
`;

const solutionJs = `const MAX = 5;
const group = document.querySelector('.stars');
const live = document.querySelector('.rating-text');
let rating = 0;

for (let i = 1; i <= MAX; i++) {
  const star = document.createElement('button');
  star.type = 'button';
  star.className = 'star';
  star.setAttribute('role', 'radio');
  star.setAttribute('aria-label', i === 1 ? '1 star' : i + ' stars');
  star.dataset.value = String(i);
  star.textContent = '★';
  group.appendChild(star);
}
const stars = Array.from(group.querySelectorAll('.star'));

// Fill stars up to a value: the rating, or the star under the mouse.
function paint(upTo) {
  stars.forEach((star, i) => star.classList.toggle('is-filled', i < upTo));
}

function render() {
  stars.forEach((star, i) => {
    const checked = i + 1 === rating;
    star.setAttribute('aria-checked', String(checked));
    // Roving tab stop: only the checked star, or the first before any rating, takes Tab.
    star.tabIndex = checked || (rating === 0 && i === 0) ? 0 : -1;
  });
  paint(rating);
  live.textContent = rating ? rating + ' of ' + MAX : 'No rating yet';
}

function setRating(value, moveFocus) {
  rating = Math.min(MAX, Math.max(1, value));
  render();
  if (moveFocus) stars[rating - 1].focus();
}

// One listener per event on the group, not one per star.
group.addEventListener('click', (event) => {
  const star = event.target.closest('.star');
  if (star) setRating(Number(star.dataset.value), false);
});

group.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
    event.preventDefault();
    setRating(rating + 1, true);
  } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
    event.preventDefault();
    setRating(rating - 1, true);
  }
});

group.addEventListener('mouseover', (event) => {
  const star = event.target.closest('.star');
  if (star) paint(Number(star.dataset.value));
});

group.addEventListener('mouseleave', () => paint(rating));

render();
`;

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'star-rating',
  title: 'Star rating',
  module: 'browser-coding',
  topic: 'ARIA radio group',
  difficulty: 'easy',
  minutes: 30,
  lesson: 'event-delegation',
  problem: {
    statement: [
      'A recipe site wants readers to rate each recipe from one to five stars. Build the rating control in plain HTML, CSS and JS, with no libraries.',
      'Each star is a button that acts like a radio: clicking one sets the rating, exactly one star is checked, and a screen reader hears which. Stars up to the rating look filled, and a line of text under the stars reads "3 of 5" (or "No rating yet").',
      'Expect follow-up requirements once the basics work, the way an interviewer would add them.',
    ],
    examples: [
      { input: 'Click the third star', output: 'Stars 1 to 3 are filled, "3 stars" is checked, the text reads "3 of 5"' },
      { input: 'Then click the first star', output: 'Only star 1 is filled and checked, the text reads "1 of 5"' },
    ],
    constraints: ['Plain HTML, CSS and JS, no framework', 'Works with a mouse, and later with a keyboard'],
  },
  workspace: {
    kind: 'ui',
    starter: { html, css: starterCss, js: starterJs },
    solution: { html, css: solutionCss, js: solutionJs },
    hints: [
      'Give each star `role="radio"`, an `aria-label` such as "3 stars" and `aria-checked`, inside the existing `role="radiogroup"`. Then one `render()` function can update every star and the text from a single `rating` variable.',
      'Listen once on the group and find the star with `event.target.closest(\'.star\')`. Hover works the same way: `mouseover` on the group to preview, `mouseleave` on the group to go back to the rating.',
      'For arrows, change the rating by one, clamp it between 1 and 5, then move focus to the new star. Set `tabIndex` to 0 on the checked star and -1 on the rest.',
    ],
    parts: [
      {
        title: 'Click to rate',
        brief: [
          'Add five star buttons to the `radiogroup`. Each one has role `radio` and a name: "1 star", "2 stars" and so on up to "5 stars".',
          'Clicking a star checks it (`aria-checked="true"`) and unchecks the rest. Add the class `is-filled` to every star up to the rating and style it in CSS so filled stars look different. The live text reads "3 of 5".',
        ],
        tests: [
          {
            name: 'renders five named star radios',
            code: `expect(getAllByRole('radio')).toHaveLength(5);
for (const name of ['1 star', '2 stars', '3 stars', '4 stars', '5 stars']) {
  getByRole('radio', { name }); // throws if there is no radio with this name
}`,
          },
          {
            name: 'clicking a star checks only that star',
            code: `await click(getByRole('radio', { name: '3 stars' }));
expect(getByRole('radio', { name: '3 stars' }).getAttribute('aria-checked')).toBe('true');
expect(getAllByRole('radio', { checked: true })).toHaveLength(1);`,
          },
          {
            name: 'live text shows the rating',
            code: `const live = $('[aria-live="polite"]');
await click(getByRole('radio', { name: '4 stars' }));
expect(live.textContent.trim()).toBe('4 of 5');`,
          },
          {
            name: 'stars up to the rating are filled',
            code: `await click(getByRole('radio', { name: '3 stars' }));
const filled = getAllByRole('radio').map((star) => star.classList.contains('is-filled'));
expect(filled).toEqual([true, true, true, false, false]);`,
          },
          {
            name: 'filled stars look different',
            code: `await click(getByRole('radio', { name: '1 star' }));
const [first, , , , last] = getAllByRole('radio');
const look = (el) => {
  const s = getComputedStyle(el);
  return [s.color, s.backgroundColor, s.opacity, s.borderColor].join(' ');
};
// a filled star must not look like an empty one
expect(look(first)).not.toBe(look(last));`,
          },
          {
            name: 'a new click moves the rating',
            code: `await click(getByRole('radio', { name: '4 stars' }));
await click(getByRole('radio', { name: '2 stars' }));
expect(getAllByRole('radio', { checked: true })[0]).toBe(getByRole('radio', { name: '2 stars' }));
expect($('[aria-live="polite"]').textContent.trim()).toBe('2 of 5');
expect($$('.is-filled')).toHaveLength(2);`,
          },
        ],
      },
      {
        title: 'Keyboard and hover',
        brief: [
          'New requirement: keyboard users. Arrow Right and Arrow Up raise the rating by one, Arrow Left and Arrow Down lower it, staying between 1 and 5, and focus follows the checked star.',
          'Only one star is a Tab stop: the checked star, or the first star before any rating. Hovering a star previews it with `is-filled`; leaving the stars shows the real rating again.',
        ],
        tests: [
          {
            name: 'arrow right raises the rating and moves focus',
            code: `await click(getByRole('radio', { name: '2 stars' }));
await press('ArrowRight');
const three = getByRole('radio', { name: '3 stars' });
expect(three.getAttribute('aria-checked')).toBe('true');
expect(document.activeElement).toBe(three);`,
          },
          {
            name: 'arrow keys stay between 1 and 5',
            code: `await click(getByRole('radio', { name: '2 stars' }));
await press('ArrowLeft');
await press('ArrowLeft');
expect($('[aria-live="polite"]').textContent.trim()).toBe('1 of 5');
await click(getByRole('radio', { name: '5 stars' }));
await press('ArrowRight');
expect($('[aria-live="polite"]').textContent.trim()).toBe('5 of 5');`,
          },
          {
            name: 'only one star is a tab stop',
            code: `const tabStops = () => getAllByRole('radio').map((star) => star.tabIndex);
expect(tabStops()).toEqual([0, -1, -1, -1, -1]);
await click(getByRole('radio', { name: '3 stars' }));
expect(tabStops()).toEqual([-1, -1, 0, -1, -1]);`,
          },
          {
            name: 'hovering previews without changing the rating',
            code: `await click(getByRole('radio', { name: '2 stars' }));
await hover(getByRole('radio', { name: '4 stars' }));
expect($$('.is-filled')).toHaveLength(4);
// the preview is only a look: the rating is still 2
expect(getByRole('radio', { name: '2 stars' }).getAttribute('aria-checked')).toBe('true');
expect($('[aria-live="polite"]').textContent.trim()).toBe('2 of 5');`,
          },
          {
            name: 'leaving the stars resets the preview',
            code: `await click(getByRole('radio', { name: '2 stars' }));
await hover(getByRole('radio', { name: '5 stars' }));
await unhover(getByRole('radiogroup'));
expect($$('.is-filled')).toHaveLength(2);`,
          },
        ],
      },
    ],
  },
};

export default drill;
