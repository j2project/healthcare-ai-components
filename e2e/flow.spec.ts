import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('every component page opens, runs its example and has no detectable accessibility problem', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/');
  const links = await page.locator('a.part').evaluateAll((all) => all.map((a) => a.getAttribute('href') ?? ''));
  expect(links).toHaveLength(16);
  for (const href of links) {
    await page.goto(`/${href}`);
    await page.getByRole('heading', { name: 'Try it' }).waitFor();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${href} ${v.id}`)).toEqual([]);
  }
});

test('going to another page moves focus, and the tab says where you are', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /AI draft/ }).click();
  await expect(page).toHaveTitle('AI draft | Healthcare AI Components');
  await expect(page.locator('#main')).toBeFocused();
});

test('has its own icon in every size a browser or phone asks for', async ({ page, request }) => {
  await page.goto('/');
  for (const href of await page.locator('link[rel~="icon"], link[rel="apple-touch-icon"], link[rel="manifest"]').evaluateAll((l) => l.map((x) => (x as HTMLLinkElement).href))) {
    expect((await request.get(href)).status(), href).toBe(200);
  }
});

test.describe('with motion on', () => {
  test.use({ reducedMotion: 'no-preference' });
  test('only news bounces', async ({ page }) => {
    await page.goto('/#/c/notification');
    await page.getByRole('button', { name: 'Plain message' }).click();
    const name = await page.locator('.j-toast').evaluate((el) => getComputedStyle(el).animationName);
    expect(name).toBe('j-bounce-in');
    const others = await page.evaluate(() => [...document.querySelectorAll('main *')].filter((el) => /bounce/.test(getComputedStyle(el).animationName)).length);
    expect(others).toBe(0);
  });
});
