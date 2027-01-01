/** R10, R11 and R14: the compact setting, and the page with the pairs. */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { PAGES } from './walk';

const html = (page: Page) => page.locator('html');
const pick = (page: Page, name: string) =>
  page.getByRole('main').getByRole('button', { name, exact: true });
const paddingOf = (page: Page) =>
  page
    .locator('.advice section')
    .first()
    .evaluate((el) => getComputedStyle(el).paddingTop);

test('R10 a page starts comfortable, changes to compact and back, and says which one is on', async ({
  page,
}) => {
  await page.goto('/#/c/facts');
  await expect(html(page)).not.toHaveAttribute('data-density');
  await expect(pick(page, 'Comfortable')).toHaveAttribute('aria-pressed', 'true');
  expect(await paddingOf(page)).toBe('16px');
  await pick(page, 'Compact').click();
  await expect(html(page)).toHaveAttribute('data-density', 'compact');
  await expect(pick(page, 'Compact')).toHaveAttribute('aria-pressed', 'true');
  await expect(pick(page, 'Comfortable')).toHaveAttribute('aria-pressed', 'false');
  expect(await paddingOf(page)).toBe('12px');
  await pick(page, 'Comfortable').click();
  await expect(html(page)).not.toHaveAttribute('data-density');
  expect(await paddingOf(page)).toBe('16px');
});

test('R10 the choice is remembered, and is there before the page is first drawn', async ({
  page,
}) => {
  await page.goto('/#/c/facts');
  await pick(page, 'Compact').click();
  await pick(page, 'Dark').click();
  // Without its script the page can't correct itself later. What is there now was there from the start.
  await page.route('**/*.js', (route) => route.abort());
  await page.reload();
  await expect(page.locator('.boot')).toBeAttached();
  await expect(html(page)).toHaveAttribute('data-density', 'compact');
  await expect(html(page)).toHaveAttribute('data-theme', 'dark');
});

test('R10 a stored value that nobody knows leaves the page comfortable', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('j2pro-components-density', 'tiny'));
  await page.goto('/#/c/facts');
  await expect(pick(page, 'Comfortable')).toHaveAttribute('aria-pressed', 'true');
  await expect(html(page)).not.toHaveAttribute('data-density');
});

test('R10 the switch beside the example and the one in the header show the same theme', async ({
  page,
}) => {
  await page.goto('/#/c/facts');
  await pick(page, 'Dark').click();
  await expect(html(page)).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Use light theme' }).click();
  await expect(html(page)).toHaveAttribute('data-theme', 'light');
  await expect(pick(page, 'Light')).toHaveAttribute('aria-pressed', 'true');
  await expect(pick(page, 'Dark')).toHaveAttribute('aria-pressed', 'false');
});

test('R11 in compact, every target keeps its size and every text its size, at five widths', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const sizes = () =>
    page.evaluate(() => {
      const targets = document.querySelectorAll(
        'button, a[href], summary, select, input[type="text"], textarea, .j-choice',
      );
      const small: string[] = [];
      for (const el of targets) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || el.classList.contains('skip')) continue;
        const inText = el.matches('p a, li a') && getComputedStyle(el).display === 'inline';
        // The exceptions of 1.2.0: a source mark inside a sentence, a badge that explains itself, a link in a text.
        const min = el.matches('.j-source') ? 24 : el.matches('.j-badge') ? 32 : inText ? 0 : 44;
        if (min && (r.height < min - 0.5 || r.width < 24))
          small.push(`${el.textContent} is ${Math.round(r.width)}x${Math.round(r.height)}`);
      }
      const fonts = [...document.querySelectorAll('#root *')].map(
        (el) => getComputedStyle(el).fontSize,
      );
      const wide = document.documentElement;
      return { small, fonts, sideways: wide.scrollWidth - wide.clientWidth };
    });
  for (const route of PAGES) {
    await page.goto(`/#/${route}`);
    await page.getByRole('heading', { level: 1 }).waitFor();
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      const set = (compact: boolean) =>
        html(page).evaluate((el, on) => el.toggleAttribute('data-density', on), compact);
      await set(false);
      const before = await sizes();
      await html(page).evaluate((el) => el.setAttribute('data-density', 'compact'));
      const after = await sizes();
      const at = `${route || 'overview'} at ${width}px`;
      expect(after.small, at).toEqual([]);
      expect(after.sideways, at).toBeLessThanOrEqual(0);
      expect(after.fonts, at).toEqual(before.fonts);
    }
  }
});

test('with text at 200%, the switches and the pairs fit on a phone', async ({ page }) => {
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/#/pairs');
    await page.getByRole('heading', { level: 1 }).waitFor();
    await page.addStyleTag({ content: 'html { font-size: 200% }' });
    const wide = await page.evaluate(() =>
      [...document.querySelectorAll('main *')]
        .filter((el) => el.getBoundingClientRect().right > innerWidth && !el.closest('.vh'))
        .map((el) => `${el.tagName}.${el.className}: ${el.textContent.slice(0, 40)}`),
    );
    expect(wide, `at ${width}px`).toEqual([]);
  }
});

test('R14 the site says how many pairs were checked, and what that doesn’t say', async ({
  page,
}) => {
  await page.goto('/#/foundations');
  await page.getByRole('link', { name: 'See every pair that was checked' }).click();
  await expect(page).toHaveTitle('Color pairs | Healthcare AI Components');
  const shown = await page.locator('.pair').count();
  expect(shown).toBeGreaterThan(50);
  // The numbers in the sentence are the numbers on the page.
  const decoration = await page
    .getByRole('region', { name: 'Decoration' })
    .locator('.pair')
    .count();
  expect(decoration).toBeGreaterThan(0);
  const sentence = `${shown} pairs measured, each in light and dark. ${shown - decoration} have a limit and hold it. ${decoration} are decoration and have none.`;
  await expect(page.getByText(sentence)).toBeVisible();
  await expect(page.getByText('This says nothing about a whole page.')).toBeVisible();
  // The questions are counted, and each one is there.
  const questions = page.getByRole('region', { name: 'Questions for the eye' });
  const asked = await questions.getByRole('listitem').count();
  await expect(page.getByText(`${asked} things can’t be calculated at all.`)).toBeVisible();
});
