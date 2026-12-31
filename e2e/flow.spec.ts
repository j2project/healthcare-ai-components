import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('every component page opens, runs its example and has no detectable accessibility problem', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.goto('/');
  const links = await page
    .locator('a.part')
    .evaluateAll((all) => all.map((a) => a.getAttribute('href') ?? ''));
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
  for (const href of await page
    .locator('link[rel~="icon"], link[rel="apple-touch-icon"], link[rel="manifest"]')
    .evaluateAll((l) => l.map((x) => (x as HTMLLinkElement).href))) {
    expect((await request.get(href)).status(), href).toBe(200);
  }
});

test('the second half of a double-click presses nothing that has only just appeared', async ({
  page,
}) => {
  // At this size the button isn't covered by the dialog it opens, so the second click lands beside the dialog.
  await page.setViewportSize({ width: 1280, height: 500 });
  await page.goto('/#/c/dialog');
  const button = page.getByRole('button', { name: 'Open the record' }),
    dialog = page.getByRole('dialog');
  await button.dblclick();
  await expect(dialog).toBeVisible();
  await page.waitForTimeout(400);
  await expect(dialog).toBeVisible();
  const b = await button.boundingBox(),
    d = await dialog.boundingBox();
  if (!b || !d) throw new Error('nothing to measure');
  const x = b.x + b.width / 2,
    y = b.y + b.height / 2;
  expect(
    x < d.x || x > d.x + d.width || y < d.y || y > d.y + d.height,
    'the button is beside the dialog',
  ).toBe(true);
  // One real click beside it still closes it.
  await page.mouse.click(5, 5);
  await expect(dialog).toBeHidden();
});

for (const theme of ['light', 'dark'])
  test(`a message can be told apart from the footer behind it, ${theme}`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem('j2pro-theme', t), theme);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#/c/notification');
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    await page.getByRole('button', { name: 'Message with Undo' }).click();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const contrast = await page.evaluate(() => {
      const light = (color: string) => {
        const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        if (!c) return 0;
        c.fillStyle = color;
        c.fillRect(0, 0, 1, 1);
        const [r = 0, g = 0, b = 0] = [...c.getImageData(0, 0, 1, 1).data].map((v) => {
          const s = v / 255;
          return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const style = (s: string) => {
        const el = document.querySelector(s);
        if (!el) throw new Error(s);
        return getComputedStyle(el);
      };
      const edge = style('.j-toast'),
        a = light(edge.borderTopWidth === '0px' ? edge.backgroundColor : edge.borderTopColor),
        b = light(style('.shell-foot').backgroundColor);
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    });
    expect(contrast).toBeGreaterThanOrEqual(3);
  });

test.describe('with motion on', () => {
  test.use({ reducedMotion: 'no-preference' });
  test('only news bounces', async ({ page }) => {
    await page.goto('/#/c/notification');
    await page.getByRole('button', { name: 'Plain message' }).click();
    const name = await page
      .locator('.j-toast')
      .evaluate((el) => getComputedStyle(el).animationName);
    expect(name).toBe('j-bounce-in');
    const others = await page.evaluate(
      () =>
        [...document.querySelectorAll('main *')].filter((el) =>
          getComputedStyle(el).animationName.includes('bounce'),
        ).length,
    );
    expect(others).toBe(0);
  });
});
