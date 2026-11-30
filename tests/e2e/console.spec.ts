// The sandbox Console tab: printed output per test, the count badge, Clear, and per-language output.
import { expect, test, type Page } from '@playwright/test';
import twoSum from '../../src/content/lessons/two-sum';

const CHALLENGE = twoSum.steps.findIndex((s) => s.kind === 'challenge') + 1;
const TESTS = twoSum.challenge.tests;

/** Add one line after the function's first line, so the reference solution logs and still passes. */
const withLine = (code: string, line: string) => {
  const [head, ...rest] = code.split('\n');
  return [head, line, ...rest].join('\n');
};
const PY = withLine(twoSum.challenge.solution.python, '    print("target is", target)\n    print("  nums:", nums)');
const TS = withLine(twoSum.challenge.solution.typescript, '  console.log("target is", target);');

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

async function runIn(page: Page, language: string, code: string, timeout: number) {
  const tab = page.getByRole('tab', { name: language, exact: true });
  await tab.click();
  await expect(tab).toHaveAttribute('aria-selected', 'true');
  await replaceCode(page, code);
  const run = page.getByTestId('run-button');
  await expect(run).toHaveText('Run', { timeout });
  await run.click();
  await expect(page.getByText(`${TESTS.length} / ${TESTS.length} passed`)).toBeVisible({ timeout });
}

const consoleTab = (page: Page) => page.getByRole('tab', { name: /^Console/ });
const testsTab = (page: Page) => page.getByRole('tab', { name: 'Tests', exact: true });
const log = (page: Page) => page.getByRole('log', { name: 'Console output' });

async function openChallenge(page: Page) {
  await page.goto(`/learn/two-sum?step=${CHALLENGE}`);
  if ((page.viewportSize()?.width ?? 0) < 1024) await page.getByRole('tab', { name: 'Code', exact: true }).click();
  await expect(page.getByTestId('sandbox')).toBeVisible();
}

test('Console: print in Python and console.log in TS show per language, and Clear empties it', async ({ page }) => {
  test.setTimeout(200_000);
  await openChallenge(page);

  // Before any run: Tests is selected, Console has no badge and shows the hint.
  await expect(testsTab(page)).toHaveAttribute('aria-selected', 'true');
  await consoleTab(page).click();
  await expect(log(page)).toBeVisible();
  await page.getByRole('tab', { name: 'Python', exact: true }).click();
  await expect(log(page)).toContainText('Use print() to log values.');
  await testsTab(page).click();

  // Python: the run stays on Tests, the badge counts the printed lines.
  await runIn(page, 'Python', PY, 150_000);
  await expect(testsTab(page)).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('sandbox-output-badge-console')).toHaveText(String(TESTS.length * 2));
  await consoleTab(page).click();
  await expect(log(page).getByTestId('console-entry')).toHaveCount(TESTS.length);
  await expect(log(page).getByTestId('console-entry').first()).toContainText(TESTS[0].name);
  await expect(log(page).getByTestId('console-stdout').first()).toHaveText(
    `target is ${TESTS[0].args[1]}\n  nums: ${JSON.stringify(TESTS[0].args[0]).replace(/,/g, ', ')}`,
  );

  // TS: switching language shows that language's (empty) output, then its own run's logs.
  await page.getByRole('tab', { name: 'JS / TS', exact: true }).click();
  await expect(log(page)).toContainText('Use console.log() to log values.');
  await runIn(page, 'JS / TS', TS, 30_000);
  // Already on Console, so it stays there.
  await expect(consoleTab(page)).toHaveAttribute('aria-selected', 'true');
  await expect(log(page).getByTestId('console-stdout')).toHaveCount(TESTS.length);
  await expect(log(page).getByTestId('console-stdout').first()).toHaveText(`target is ${TESTS[0].args[1]}`);

  // Back to Python: its output is still there.
  await page.getByRole('tab', { name: 'Python', exact: true }).click();
  await expect(log(page).getByTestId('console-stdout').first()).toContainText('nums:');

  // Clear empties it and drops the badge.
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await expect(log(page).getByTestId('console-entry')).toHaveCount(0);
  await expect(log(page)).toContainText('Use print() to log values.');
  await expect(page.getByTestId('sandbox-output-badge-console')).toHaveCount(0);

  // The TS output is untouched by clearing Python.
  await page.getByRole('tab', { name: 'JS / TS', exact: true }).click();
  await expect(log(page).getByTestId('console-entry')).toHaveCount(TESTS.length);
});

test('Console: runtime errors show in red after the test output, with no page scroll', async ({ page }) => {
  await openChallenge(page);
  const code = withLine(twoSum.challenge.solution.typescript, '  console.log("x".repeat(400)); throw new Error("boom");');
  const tab = page.getByRole('tab', { name: 'JS / TS', exact: true });
  await tab.click();
  await replaceCode(page, code);
  await page.getByTestId('run-button').click();
  await expect(page.getByText(`0 / ${TESTS.length} passed`)).toBeVisible({ timeout: 30_000 });
  // Every test errored and we were on Tests, so Tests stays selected.
  await expect(testsTab(page)).toHaveAttribute('aria-selected', 'true');
  await consoleTab(page).click();
  const err = log(page).getByTestId('console-error').first();
  await expect(err).toContainText('boom');
  await expect(err).toHaveCSS('color', 'rgb(255, 84, 112)');
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth))
    .toBe(0);
  // The log scrolls sideways for the long line instead.
  expect(await log(page).evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
});
