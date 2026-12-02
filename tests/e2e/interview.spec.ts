// Interview section (SPEC 10): the hub, a design drill, a story drill, a lesson with a quiz, Coming
// soon and 404, plus a smoke check that the code and UI drills render their workspaces.
import { expect, test, type Page } from '@playwright/test';
import { interviewModules } from '../../src/content/interview/modules';
import star from '../../src/content/interview/lessons/star-stories';
import kanban from '../../src/content/interview/drills/kanban-board-design';
import bug from '../../src/content/interview/drills/shipped-a-bug';
import twoSum from '../../src/content/lessons/two-sum';
import values from '../../src/content/interview/lessons/values-round';

const TOTAL = interviewModules.reduce((n, m) => n + m.items.length, 0);
const hasTabs = (page: Page) => (page.viewportSize()?.width ?? 0) < 1024;
const stored = (page: Page) => page.evaluate(() => localStorage.getItem('ltl:v1') ?? '');
const noHorizontalScroll = (page: Page) =>
  expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

async function openWork(page: Page) {
  if (hasTabs(page)) await page.getByRole('tab', { name: 'Work', exact: true }).click();
  await expect(page.getByTestId('workspace')).toBeVisible();
}

test('the hub lists every module with a done count and a kind filter', async ({ page }) => {
  await page.goto('/interview');
  await expect(page.getByRole('heading', { level: 1, name: 'Beyond LeetCode' })).toBeVisible();
  await expect(page.getByTestId('interview-done')).toHaveText(`0 / ${TOTAL} done`);
  await expect(page.getByTestId('interview-module')).toHaveCount(interviewModules.length);
  await expect(page.getByRole('link', { name: /Stories with STAR/ })).toHaveAttribute('href', '/interview/learn/star-stories');
  await expect(page.getByRole('link', { name: /Design a Kanban board/ })).toHaveAttribute('href', '/interview/drill/kanban-board-design');
  // Every item has a file: all rows are links and none say Coming soon.
  await expect(page.getByRole('link', { name: /Why this company/ })).toHaveAttribute('href', '/interview/drill/why-here');
  await expect(page.locator('[data-ready="false"]')).toHaveCount(0);
  await expect(page.getByText('Coming soon')).toHaveCount(0);
  await noHorizontalScroll(page);

  await page.getByRole('group', { name: 'Kind' }).getByRole('button', { name: 'Story', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Story', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const stories = interviewModules.flatMap((m) => m.items).filter((i) => i.workspace === 'story').length;
  await expect(page.getByText(`Showing ${stories} of ${TOTAL}`)).toBeVisible();
  await expect(page.getByRole('link', { name: /Design a Kanban board/ })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /You shipped something broken/ })).toBeVisible();
});

test('home and the section switch reach the interview hub', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 2, name: 'Beyond LeetCode' })).toBeVisible();
  await expect(page.getByTestId('home-interview-done')).toContainText(`0 / ${TOTAL} done`);
  await noHorizontalScroll(page);
  await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Interview' }).click();
  await expect(page).toHaveURL(/\/interview$/);
  await expect(page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Interview' })).toHaveAttribute('aria-current', 'page');
});

test('a design drill: timer, notes, rubric, model answer, mark as done, all kept after reload', async ({ page }) => {
  if (kanban.workspace.kind !== 'design') throw new Error('sample changed');
  const ws = kanban.workspace;
  await page.goto('/interview/drill/kanban-board-design');
  await expect(page.getByRole('heading', { level: 1, name: kanban.title })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Problem' }).or(page.getByRole('tabpanel', { name: 'Problem' })).first()).toBeVisible();
  await openWork(page);
  await noHorizontalScroll(page);

  // Timer.
  const timer = page.getByTestId('timer');
  await expect(timer.getByRole('timer')).toHaveText(`${ws.timeBox}:00`);
  await timer.getByRole('button', { name: 'Start' }).click();
  await expect(timer.getByRole('timer')).not.toHaveText(`${ws.timeBox}:00`, { timeout: 3000 });
  await timer.getByRole('button', { name: 'Pause' }).click();
  await expect(timer.getByRole('button', { name: 'Resume' })).toBeVisible();
  await timer.getByRole('button', { name: 'Reset' }).click();
  await expect(timer.getByRole('timer')).toHaveText(`${ws.timeBox}:00`);

  // Notes save on a debounce.
  const notes = page.getByRole('textbox', { name: ws.sections[0].title });
  await notes.fill('Boards, columns and cards. Live updates for viewers. Out: comments.');
  await expect(page.getByText('10 words', { exact: true })).toBeVisible();
  await expect.poll(() => stored(page)).toContain('Out: comments.');

  // Rubric.
  const rubric = page.getByTestId('rubric');
  const total = ws.rubric.reduce((n, g) => n + g.points.length, 0);
  await expect(page.getByTestId('rubric-score')).toHaveText(`0 / ${total}`);
  await rubric.getByRole('checkbox', { name: ws.rubric[0].points[0] }).check();
  await rubric.getByRole('checkbox', { name: ws.rubric[1].points[0] }).check();
  await expect(page.getByTestId('rubric-score')).toHaveText(`2 / ${total}`);

  await page.getByRole('button', { name: 'Show model answer' }).click();
  await expect(page.getByTestId('model-answer')).toContainText('Data model.');

  await page.getByTestId('mark-done').click();
  await expect(page.getByTestId('workspace').locator('div[data-leet-pose="cheer"]')).toBeVisible();
  await expect(page.getByTestId('done-state')).toContainText('Done');

  await page.reload();
  await openWork(page);
  await expect(page.getByRole('textbox', { name: ws.sections[0].title })).toHaveValue(/Out: comments\./);
  await expect(page.getByTestId('rubric-score')).toHaveText(`2 / ${total}`);
  await expect(page.getByTestId('mark-done')).toContainText('Marked as done');

  await page.goto('/interview');
  await expect(page.getByTestId('interview-done')).toHaveText(`1 / ${TOTAL} done`);
});

test('a story drill: fill, tick, mark done, persists after reload', async ({ page }) => {
  if (bug.workspace.kind !== 'story') throw new Error('sample changed');
  const ws = bug.workspace;
  await page.goto('/interview/drill/shipped-a-bug');
  await expect(page.getByRole('heading', { level: 1, name: bug.title })).toBeVisible();
  await openWork(page);
  await expect(page.getByRole('region', { name: 'The question' })).toContainText(ws.question);
  await noHorizontalScroll(page);

  // 150 words in Action: one minute spoken.
  const action = 'I rolled it back first and then fixed the cause. '.repeat(15).trim();
  await page.getByRole('textbox', { name: 'Situation' }).fill('I shipped a rounding change that broke invoices.');
  await page.getByRole('textbox', { name: 'Action' }).fill(action);
  await expect(page.getByTestId('speaking-time')).toContainText('158 words, about 1:03');
  await expect.poll(() => stored(page)).toContain('broke invoices.');

  await page.getByTestId('rubric').getByRole('checkbox', { name: ws.rubric[0] }).check();
  await expect(page.getByTestId('rubric-score')).toHaveText(`1 / ${ws.rubric.length}`);
  await page.getByRole('button', { name: 'Show an example answer' }).click();
  await expect(page.getByTestId('example-answer')).toContainText('Quillfin');

  await page.getByTestId('mark-done').click();
  await expect(page.getByTestId('workspace').locator('div[data-leet-pose="cheer"]')).toBeVisible();

  await page.reload();
  await openWork(page);
  await expect(page.getByRole('textbox', { name: 'Situation' })).toHaveValue('I shipped a rounding change that broke invoices.');
  await expect(page.getByRole('textbox', { name: 'Action' })).toHaveValue(action);
  await expect(page.getByTestId('rubric').getByRole('checkbox', { name: ws.rubric[0] })).toBeChecked();
  await expect(page.getByTestId('mark-done')).toContainText('Marked as done');
  if (!hasTabs(page)) await expect(page.getByTestId('done-mark')).toHaveText('Done');

});

test('an interview lesson: steps, a quiz, the workspace and the recap', async ({ page }) => {
  const count = star.steps.length;
  const quizStep = star.steps.findIndex((s) => s.kind === 'concept' && s.quiz) + 1;
  const challenge = star.steps.findIndex((s) => s.kind === 'challenge') + 1;
  await page.goto(`/interview/learn/star-stories?step=${quizStep}`);
  await expect(page.getByRole('heading', { level: 1, name: star.steps[quizStep - 1].title })).toBeVisible();
  await expect(page.getByRole('banner')).toContainText('Values and behavioural');
  await expect(page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Interview' })).toHaveAttribute('aria-current', 'true');

  // The quiz: keyboard pick, answer and explanation revealed, never gates Next.
  const quiz = page.getByTestId('quiz');
  await expect(quiz).toBeVisible();
  await expect(page.getByTestId('quiz-result')).toHaveCount(0);
  const wrong = quiz.getByRole('button').first();
  await wrong.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('quiz-result')).toContainText('Not quite, it is B');
  await expect(quiz.getByRole('button', { name: /the answer/ })).toBeVisible();

  // Arrow keys still change step from the quiz buttons.
  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(new RegExp(`step=${quizStep + 1}\\b`));

  await page.goto(`/interview/learn/star-stories?step=${challenge}`);
  await expect(page.getByRole('heading', { level: 1, name: star.steps[challenge - 1].title })).toBeVisible();
  if (hasTabs(page)) await expect(page.getByRole('tab', { name: 'Work', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('story-workspace')).toBeVisible();
  await noHorizontalScroll(page);

  await page.getByRole('button', { name: 'Next step' }).click();
  await expect(page.getByText(`Step ${count} / ${count}`).first()).toBeVisible();
  await expect(page.getByRole('region', { name: 'Takeaways' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Complexity' })).toHaveCount(0);
  await expect.poll(() => stored(page)).toContain('"interview:star-stories":{"step":8,"completed":true');

  // The course drawer lists the interview modules.
  await page.getByRole('button', { name: 'Course' }).click();
  const drawer = page.getByRole('dialog', { name: 'Course outline' });
  await expect(drawer.getByRole('heading', { name: 'Values and behavioural' })).toBeVisible();
  await expect(drawer.getByRole('link', { name: /You shipped something broken/ })).toHaveAttribute('href', '/interview/drill/shipped-a-bug');
});

test('LeetCode lessons still show complexity on the recap', async ({ page }) => {
  await page.goto(`/learn/two-sum?step=${twoSum.steps.length}`);
  await expect(page.getByRole('region', { name: 'Complexity' })).toBeVisible();
});

test('every item opens, and unknown or wrong-kind URLs 404', async ({ page }) => {
  await page.goto('/interview/drill/why-here');
  await expect(page.getByRole('heading', { level: 1, name: 'Why this company' })).toBeVisible();
  await expect(page.getByText('Coming soon')).toHaveCount(0);
  await page.goto('/interview/learn/values-round');
  await expect(page.getByRole('heading', { level: 1, name: values.steps[0].title })).toBeVisible();
  await expect(page.getByText('Coming soon')).toHaveCount(0);

  for (const url of ['/interview/drill/not-a-question', '/interview/learn/not-a-lesson', '/interview/learn/shipped-a-bug', '/interview/drill/star-stories']) {
    await page.goto(url);
    await expect(page.getByRole('heading', { name: 'Index out of range' })).toBeVisible();
  }
});

test('the sample code, testing and UI drills render their workspaces', async ({ page }) => {
  for (const [slug, kind] of [
    ['promise-all-settled', 'code'],
    ['test-the-cache', 'testing'],
    ['star-rating', 'ui'],
  ] as const) {
    await page.goto(`/interview/drill/${slug}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await openWork(page);
    const ws = page.getByTestId('workspace');
    await expect(ws).toHaveAttribute('data-workspace-kind', kind);
    await expect(ws.getByRole('button').first()).toBeVisible({ timeout: 15_000 });
    await noHorizontalScroll(page);
  }
});
