import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('every component page opens, shows its example and has no detectable accessibility problem', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.goto('/');
  const links = await page
    .locator('a.part')
    .evaluateAll((all) => all.map((a) => a.getAttribute('href') ?? ''));
  const names = await page.locator('a.part strong').allTextContents();
  expect(links).toHaveLength(16);
  expect(names).toHaveLength(16);
  for (const href of links) {
    await page.goto(`/${href}`);
    // The heading first, so the page before this one can't be checked by mistake.
    const name = names[links.indexOf(href)] ?? '';
    await page.getByRole('heading', { level: 1, name, exact: true }).waitFor();
    await expect(page.getByRole('heading', { name: 'Try it' })).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${href} ${v.id}`)).toEqual([]);
  }
});

test('going to another page moves focus, and the tab says where you are', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /AI draft/ }).click();
  await expect(page).toHaveTitle('AI draft | Healthcare AI Components');
  // On the heading, so that a screen reader says the name of the page and nothing else first.
  await expect(page.getByRole('heading', { level: 1, name: 'AI draft' })).toBeFocused();
});

test('has its own icon in every size a browser or phone asks for', async ({ page, request }) => {
  await page.goto('/');
  for (const href of await page
    .locator('link[rel~="icon"], link[rel="apple-touch-icon"], link[rel="manifest"]')
    .evaluateAll((l) => l.map((x) => (x as HTMLLinkElement).href))) {
    const answer = await request.get(href);
    expect(answer.status(), href).toBe(200);
    // The preview answers a missing file with the page itself, and says 200.
    expect(answer.headers()['content-type'], href).not.toContain('text/html');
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

test('Escape closes a dialog and gives focus back to the button that opened it', async ({
  page,
}) => {
  await page.goto('/#/c/dialog');
  const button = page.getByRole('button', { name: 'Open the record' });
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(button).toBeFocused();
});

test('pointing at a blocked button changes nothing about how it looks', async ({ page }) => {
  for (const variant of ['primary', 'secondary', 'quiet', 'danger', 'danger-solid']) {
    await page.goto('/#/c/button');
    const button = page.locator('main .j-btn[aria-disabled="true"]').first();
    await button.evaluate((b, v) => b.setAttribute('data-variant', v), variant);
    const look = () =>
      button.evaluate((b) => {
        const s = getComputedStyle(b);
        return [s.backgroundColor, s.color, s.borderTopColor];
      });
    await page.mouse.move(0, 0);
    await page.waitForTimeout(250); // The color change takes a fifth of a second.
    const before = await look();
    await button.hover();
    await page.waitForTimeout(250);
    expect(await look(), variant).toEqual(before);
  }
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

for (const width of [390, 1280]) {
  test(`a tooltip can be pointed at, closed, and covers no other control, ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/#/c/button');
    const tip = page.locator('.j-tip');
    for (const name of ['Approve', 'Edit', 'Undo', 'Stop', 'Finish']) {
      const button = page.getByRole('button', { name, exact: true });
      await button.hover();
      await expect(tip).toBeVisible();
      const t = await tip.boundingBox();
      if (!t) throw new Error('The tooltip has no box');
      const covered = await page.locator('button:visible, a[href]:visible').evaluateAll(
        (all, box) =>
          all
            .filter((c) => {
              const b = c.getBoundingClientRect();
              return (
                b.left < box.x + box.width &&
                b.right > box.x &&
                b.top < box.y + box.height &&
                b.bottom > box.y
              );
            })
            .map((c) => c.textContent),
        t,
      );
      expect(covered, `tooltip of ${name}`).toEqual([]);
      // Onto the tooltip, and it stays for as long as the pointer does.
      await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2, { steps: 4 });
      await page.waitForTimeout(400);
      await expect(tip).toBeVisible();
      await page.mouse.down();
      await page.mouse.up();
      await expect(tip).toHaveCount(0);
      await page.mouse.move(2, 2);
    }
    await page.getByRole('button', { name: 'Edit', exact: true }).hover();
    await page.keyboard.press('Escape');
    await expect(tip).toHaveCount(0);
    await page.getByRole('button', { name: 'Stop', exact: true }).hover();
    await page.mouse.move(2, 2);
    await expect(tip).toHaveCount(0);
  });
}

test('two tooltips are never open at once, and a click on one keeps the keyboard where it is', async ({
  page,
}) => {
  await page.goto('/#/c/button');
  const tip = page.locator('.j-tip');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await button('Edit').hover();
  await expect(tip).toHaveText('Opens the text so you can change it');
  await button('Approve').hover();
  await expect(tip).toHaveText('Records your approval');
  await page.mouse.move(2, 2);
  await expect(tip).toHaveCount(0);
  await button('Edit').focus();
  await page.keyboard.press('Shift');
  await button('Edit').hover();
  const box = await tip.boundingBox();
  if (!box) throw new Error('The tooltip has no box');
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(tip).toHaveCount(0);
  await expect(button('Edit')).toBeFocused();
});

test('a heading that gets the keyboard on a new page has no ring, because nothing there can be pressed', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('link', { name: /AI draft/ }).focus();
  await page.keyboard.press('Enter');
  const heading = page.getByRole('heading', { level: 1, name: 'AI draft' });
  await expect(heading).toBeFocused();
  expect(
    await heading.evaluate((h) => [h.matches(':focus-visible'), getComputedStyle(h).outlineStyle]),
  ).toEqual([true, 'none']);
});

test('the published script doesn’t point to a source map', async ({ page, request }) => {
  await page.goto('/');
  const script = await page.locator('script[type="module"]').getAttribute('src');
  const text = await (await request.get(script ?? '')).text();
  expect(text.length).toBeGreaterThan(10_000);
  expect(text).not.toContain('sourceMappingURL');
});

test('closing a message by keyboard goes back to where the keyboard was', async ({ page }) => {
  await page.goto('/#/c/notification');
  const ring = page.getByRole('button', { name: 'Problem', exact: true });
  await ring.focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Dismiss notification' }).focus();
  await page.keyboard.down('Enter');
  // The same key, still held: it must not press the button it has landed on.
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(ring).toBeFocused();
  await expect(page.locator('.j-toast')).toHaveCount(0);
});
