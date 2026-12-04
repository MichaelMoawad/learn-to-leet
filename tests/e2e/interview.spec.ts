// Interview section (SPEC 10): the hub, a design drill, a story drill, a timed quiz drill, a lesson
// with a quiz, Coming soon and 404, plus a smoke check that the code and UI drills render their
// workspaces.
import { existsSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { interviewModules } from '../../src/content/interview/modules';
import star from '../../src/content/interview/lessons/star-stories';
import kanban from '../../src/content/interview/drills/kanban-board-design';
import bug from '../../src/content/interview/drills/shipped-a-bug';
import twoSum from '../../src/content/lessons/two-sum';
import values from '../../src/content/interview/lessons/values-round';
import jsQuiz from '../../src/content/interview/drills/quiz-js-gotchas';

const TOTAL = interviewModules.reduce((n, m) => n + m.items.length, 0);
const ITEMS = interviewModules.flatMap((m) => m.items);
/** Manifest items with no content file yet: the hub shows them as Coming soon. */
const MISSING = ITEMS.filter((i) => !existsSync(new URL(`../../src/content/interview/${i.kind}s/${i.slug}.ts`, import.meta.url)));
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
  // Every item with a file is a link; exactly the items without one say Coming soon.
  await expect(page.getByRole('link', { name: /Why this company/ })).toHaveAttribute('href', '/interview/drill/why-here');
  await expect(page.locator('[data-ready="false"]')).toHaveCount(MISSING.filter((i) => i.kind === 'drill').length);
  await expect(page.getByText('Coming soon', { exact: true })).toHaveCount(MISSING.length);
  await expect(page.getByRole('link', { name: /Quiz: JavaScript gotchas/ })).toHaveAttribute('href', '/interview/drill/quiz-js-gotchas');
  await noHorizontalScroll(page);

  await page.getByRole('group', { name: 'Kind' }).getByRole('button', { name: 'Story', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Story', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const stories = interviewModules.flatMap((m) => m.items).filter((i) => i.workspace === 'story').length;
  await expect(page.getByText(`Showing ${stories} of ${TOTAL}`)).toBeVisible();
  await expect(page.getByRole('link', { name: /Design a Kanban board/ })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /You shipped something broken/ })).toBeVisible();

  await page.getByRole('group', { name: 'Kind' }).getByRole('button', { name: 'Quiz', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Quiz', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const quizzes = ITEMS.filter((i) => i.workspace === 'quiz').length;
  await expect(page.getByText(`Showing ${quizzes} of ${TOTAL}`)).toBeVisible();
  await expect(page.getByTestId('interview-module')).toHaveCount(1);
  await expect(page.getByRole('link', { name: /Quiz: JavaScript gotchas/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /You shipped something broken/ })).toHaveCount(0);
  await noHorizontalScroll(page);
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

test('a quiz drill: start, a right and a wrong answer, skips, results, review, best kept after reload', async ({ page }) => {
  if (jsQuiz.workspace.kind !== 'quiz') throw new Error('sample changed');
  const ws = jsQuiz.workspace;
  const [q1, q2] = ws.questions;
  await page.goto('/interview/drill/quiz-js-gotchas');
  await expect(page.getByRole('heading', { level: 1, name: jsQuiz.title })).toBeVisible();
  await openWork(page);
  await expect(page.getByTestId('workspace')).toHaveAttribute('data-workspace-kind', 'quiz');

  // Start panel: size, time, pass mark and the two toggles, saved as drafts.
  const startPanel = page.getByTestId('quiz-start');
  await expect(startPanel).toContainText(`${ws.questions.length}`);
  await expect(startPanel).toContainText(`${ws.passPercent}%`);
  await expect(startPanel.getByRole('switch', { name: 'Timer' })).toBeChecked();
  const negative = startPanel.getByRole('switch', { name: 'Negative marking' });
  await expect(negative).not.toBeChecked();
  await expect(startPanel).toContainText('wrong minus 0.25, skipped 0');
  await negative.check();
  await expect.poll(() => stored(page)).toContain('quiz:settings');
  await expect(page.getByTestId('quiz-best')).toHaveCount(0);
  await noHorizontalScroll(page);
  await page.getByTestId('quiz-start-button').click();

  // Question 1, right, with the keyboard: a number key picks, Enter checks.
  const run = page.getByTestId('quiz-run');
  await expect(page.getByTestId('quiz-progress')).toHaveText('Question 1 / 10');
  await expect(page.getByTestId('quiz-clock')).toHaveText(`${ws.minutes}:00`);
  await expect(run.locator('pre')).toContainText('map(parseInt)');
  await expect(run.getByRole('button', { name: 'Check' })).toBeDisabled();
  await page.keyboard.press(String(q1.answer + 1));
  await expect(run.getByRole('radio', { name: q1.options[q1.answer] })).toBeChecked();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('quiz-feedback')).toContainText('Right');
  await expect(page.getByTestId('quiz-feedback')).toContainText('reads the index as a radix');
  await expect(run.getByRole('radio', { name: /\(the answer\)/ })).toBeVisible();
  await noHorizontalScroll(page);
  await page.keyboard.press('Enter');

  // Question 2, wrong, with the mouse: the right answer and the explanation show at once.
  await expect(page.getByTestId('quiz-progress')).toHaveText('Question 2 / 10');
  const wrong = q2.answer === 0 ? 1 : 0;
  await run.getByText(q2.options[wrong], { exact: true }).click();
  await run.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByTestId('quiz-feedback')).toContainText(`Not quite, the answer is ${q2.answer + 1}`);
  await expect(page.getByTestId('quiz-feedback')).toContainText('minus 0.25');
  await expect(run.getByRole('radio', { name: /\(your answer\)/ })).toBeVisible();
  await run.getByRole('button', { name: 'Next' }).click();

  // Skip the rest.
  for (let n = 3; n <= 10; n++) {
    await expect(page.getByTestId('quiz-progress')).toHaveText(`Question ${n} / 10`);
    await run.getByRole('button', { name: 'Skip' }).click();
  }

  // Results: counts, the marked score, pass or not, and a review of every question.
  const results = page.getByTestId('quiz-results');
  await expect(results).toBeVisible();
  await expect(page.getByTestId('quiz-verdict')).toContainText('Not yet. 1 of 10 correct, 10%.');
  const stats = page.getByTestId('quiz-stats');
  await expect(stats).toContainText('Correct1');
  await expect(stats).toContainText('Wrong1');
  await expect(stats).toContainText('Skipped8');
  await expect(stats).toContainText('0.75 / 10');
  const review = page.getByTestId('quiz-review-item');
  await expect(review).toHaveCount(10);
  await expect(review.nth(0)).toHaveAttribute('data-result', 'right');
  await expect(review.nth(1)).toHaveAttribute('data-result', 'wrong');
  await expect(review.nth(1)).toContainText(`Your answer:${q2.options[wrong]}`);
  await expect(review.nth(1)).toContainText(`Answer:${q2.options[q2.answer]}`);
  await expect(review.nth(2)).toContainText('Your answer:Skipped');
  await noHorizontalScroll(page);

  // Self-check under the workspace, saved, never gating done.
  const selfCheck = page.getByTestId('self-check');
  await expect(selfCheck.getByRole('checkbox')).toHaveCount(jsQuiz.selfCheck!.points.length);
  await selfCheck.getByRole('checkbox', { name: jsQuiz.selfCheck!.points[0] }).check();
  await expect(page.getByTestId('self-check-score')).toHaveText(`1 / ${jsQuiz.selfCheck!.points.length}`);
  await expect(page.getByRole('region', { name: 'Follow-up questions' })).toContainText(jsQuiz.selfCheck!.followUps[0]);
  if (!hasTabs(page)) await expect(page.getByTestId('done-mark')).not.toHaveText('Done');

  // Try again starts a fresh run of the same questions.
  await results.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByTestId('quiz-progress')).toHaveText('Question 1 / 10');
  await expect(run.getByRole('radio', { checked: true })).toHaveCount(0);

  await page.reload();
  await openWork(page);
  await expect(page.getByTestId('quiz-best')).toContainText('Best so far: 1 / 10 correct (10%), score 0.75 with negative marking');
  await expect(page.getByRole('switch', { name: 'Negative marking' })).toBeChecked();
  await expect(page.getByTestId('self-check').getByRole('checkbox', { name: jsQuiz.selfCheck!.points[0] })).toBeChecked();
});

test('a quiz passed with the keyboard marks the drill done', async ({ page }) => {
  if (jsQuiz.workspace.kind !== 'quiz') throw new Error('sample changed');
  await page.goto('/interview/drill/quiz-js-gotchas');
  await openWork(page);
  await page.getByTestId('quiz-start-button').click();
  for (const q of jsQuiz.workspace.questions) {
    await expect(page.getByTestId('quiz-question')).toBeFocused();
    await page.keyboard.press(String(q.answer + 1));
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('quiz-feedback')).toContainText('Right');
    await page.keyboard.press('Enter');
  }
  await expect(page.getByTestId('quiz-verdict')).toContainText('Passed. 10 of 10 correct, 100%.');
  await expect(page.getByTestId('workspace').locator('div[data-leet-pose="cheer"]')).toBeVisible();
  await page.goto('/interview');
  await expect(page.getByTestId('interview-done')).toHaveText(`1 / ${TOTAL} done`);
});

test('a quiz ends when time runs out and counts the rest as skipped', async ({ page }) => {
  if (jsQuiz.workspace.kind !== 'quiz') throw new Error('sample changed');
  const { minutes, questions } = jsQuiz.workspace;
  await page.clock.install();
  await page.goto('/interview/drill/quiz-js-gotchas');
  await openWork(page);
  await page.getByTestId('quiz-start-button').click();
  await page.keyboard.press(String(questions[0].answer + 1));
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  // Picked but not checked when time runs out: counts as skipped.
  await page.keyboard.press('1');

  await expect(page.getByTestId('quiz-announce')).toHaveText('');
  await page.clock.runFor((minutes - 1) * 60_000 + 1000);
  await expect(page.getByTestId('quiz-clock')).toHaveText('00:59');
  await expect(page.getByTestId('quiz-announce')).toHaveText('1 minute left.');
  await page.clock.runFor(60_000);
  await expect(page.getByTestId('quiz-results')).toBeVisible();
  await expect(page.getByTestId('quiz-announce')).toHaveText('Time is up. Unanswered questions count as skipped.');
  await expect(page.getByTestId('quiz-stats')).toContainText('Skipped9');
  await expect(page.getByTestId('quiz-results')).toContainText('Time ran out');
});
