// Practice section: the Blind 75 list, a problem page with the sandbox, lesson-backed problems
// and the phone tabs.
import { expect, test, type Page } from '@playwright/test';
import rotateImage from '../../src/content/practice/rotate-image';
import trie from '../../src/content/practice/implement-trie-prefix-tree';

const hasTabs = (page: Page) => (page.viewportSize()?.width ?? 0) < 1024;

/** Replace the editor's text through the real editor, then wait for the debounced draft save. */
async function replaceCode(page: Page, code: string) {
  const content = page.getByTestId('code-editor').getByRole('textbox');
  await content.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(code);
  await expect(content).toContainText(code.split('\n')[1].trim());
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('ltl:v1') ?? ''))
    .toContain(JSON.stringify(code).slice(1, 40));
}

async function openCode(page: Page) {
  if (hasTabs(page)) await page.getByRole('tab', { name: 'Code', exact: true }).click();
  await expect(page.getByTestId('sandbox')).toBeVisible();
}

test('the list shows all 75 problems, grouped, with filters', async ({ page }) => {
  await page.goto('/practice');
  await expect(page.getByRole('heading', { level: 1, name: 'The Blind 75' })).toBeVisible();
  await expect(page.getByTestId('practice-row')).toHaveCount(75);
  await expect(page.getByTestId('practice-solved')).toHaveText('0 / 75 solved');
  await expect(page.getByRole('heading', { level: 2, name: 'Array' })).toBeVisible();

  // Every problem is ready: all 75 rows are links and none say Coming soon.
  await expect(page.getByRole('link', { name: /Rotate Image/ })).toHaveAttribute('href', '/practice/rotate-image');
  await expect(page.getByRole('link', { name: /Two Sum/ })).toHaveAttribute('href', '/practice/two-sum');
  await expect(page.locator('[data-testid="practice-row"][data-ready="false"]')).toHaveCount(0);
  await expect(page.getByTestId('practice-row').getByRole('link')).toHaveCount(75);
  await expect(page.getByText('Coming soon')).toHaveCount(0);

  await page.getByRole('button', { name: 'Hard', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Hard', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const hard = await page.getByTestId('practice-row').count();
  expect(hard).toBeGreaterThan(0);
  expect(hard).toBeLessThan(75);
  await expect(page.getByText(`Showing ${hard} of 75`)).toBeVisible();
});

test('a practice problem runs a JS / TS design solution', async ({ page }) => {
  await page.goto('/practice/implement-trie-prefix-tree');
  await expect(page.getByRole('heading', { level: 1, name: trie.title })).toBeVisible();
  await openCode(page);
  await page.getByRole('tab', { name: 'JS / TS', exact: true }).click();
  await replaceCode(page, trie.challenge.solution.typescript);
  await page.getByTestId('run-button').click();
  const n = trie.challenge.tests.length;
  await expect(page.getByText(`${n} / ${n} passed`)).toBeVisible({ timeout: 30_000 });

  // Solved state reaches the list.
  await page.goto('/practice');
  await expect(page.getByTestId('practice-solved')).toHaveText('1 / 75 solved');
});

test('a practice problem runs a passing Python solution (in place)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'one Python download is enough');
  test.setTimeout(180_000);
  await page.goto('/practice/rotate-image');
  await expect(page.getByRole('heading', { level: 1, name: rotateImage.title })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Problem' }).first()).toBeVisible();
  await page.getByRole('tab', { name: 'Python', exact: true }).click();
  await replaceCode(page, rotateImage.challenge.solution.python);
  const run = page.getByTestId('run-button');
  await run.click();
  const n = rotateImage.challenge.tests.length;
  await expect(page.getByText(`${n} / ${n} passed`)).toBeVisible({ timeout: 150_000 });
});

test('a lesson-backed problem links to its lesson', async ({ page }) => {
  await page.goto('/practice/two-sum');
  await expect(page.getByRole('heading', { level: 1, name: 'Two Sum' })).toBeVisible();
  const watch = page.getByRole('link', { name: 'Watch the lesson' });
  await expect(watch).toHaveAttribute('href', '/learn/two-sum');
  await watch.click();
  await expect(page).toHaveURL(/\/learn\/two-sum/);
});

test('prev and next follow the list, and unknown slugs are a 404', async ({ page }) => {
  await page.goto('/practice/contains-duplicate');
  await expect(page.getByRole('link', { name: 'Previous problem: Best Time to Buy and Sell Stock' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Next problem: Product of Array Except Self' })).toBeVisible();
  await page.getByRole('link', { name: /^Next problem:/ }).click();
  await expect(page).toHaveURL(/\/practice\/product-of-array-except-self$/);
  await page.getByRole('link', { name: '‹ All problems' }).click();
  await expect(page).toHaveURL(/\/practice$/);

  await page.goto('/practice/not-a-problem');
  await expect(page.getByRole('heading', { name: 'Index out of range' })).toBeVisible();
});

test('home and lessons switch to practice', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 2, name: 'The Blind 75' })).toBeVisible();
  await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Practice' }).click();
  await expect(page).toHaveURL(/\/practice$/);
  await page.goto('/learn/two-sum');
  const sections = page.getByRole('navigation', { name: 'Sections' });
  await expect(sections.getByRole('link', { name: 'Lessons' })).toHaveAttribute('aria-current', 'true');
  await sections.getByRole('link', { name: 'Practice' }).click();
  await expect(page).toHaveURL(/\/practice$/);
});

test.describe('Phone: 390px', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test.skip(({ isMobile }) => isMobile, 'the viewport is set here; one run is enough');

  const noHorizontalScroll = (page: Page) =>
    expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

  test('Problem and Code tabs swap the panes without scrolling sideways', async ({ page }) => {
    await page.goto('/practice');
    await expect(page.getByTestId('practice-row')).toHaveCount(75);
    await noHorizontalScroll(page);

    await page.goto('/practice/rotate-image');
    const problemTab = page.getByRole('tab', { name: 'Problem', exact: true });
    const codeTab = page.getByRole('tab', { name: 'Code', exact: true });
    await expect(problemTab).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel', { name: 'Problem' })).toBeVisible();
    await expect(page.getByTestId('sandbox')).toBeHidden();
    await noHorizontalScroll(page);

    await codeTab.click();
    await expect(codeTab).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByTestId('sandbox')).toBeVisible();
    await expect(page.getByTestId('code-editor')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: rotateImage.title })).toBeHidden();
    await noHorizontalScroll(page);

    await problemTab.click();
    await expect(page.getByRole('heading', { level: 1, name: rotateImage.title })).toBeVisible();
  });
});
