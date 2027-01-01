/** Everything can be reached and read: tabs on a small phone, the menu with large text, and the high contrast mode. */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const open = async (page: Page, route: string, width: number) => {
  await page.setViewportSize({ width, height: 844 });
  await page.goto(`/#/${route}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.evaluate(() => document.fonts.ready);
};

// With text at 200% and 320px, one tab alone is wider than its strip. That is a known limit.
for (const [width, text] of [
  [320, '100%'],
  [390, '100%'],
  [390, '200%'],
] as const)
  test(`every tab is on the screen, at ${width}px with text at ${text}`, async ({ page }) => {
    await open(page, 'c/states', width);
    await page.addStyleTag({ content: `html { font-size: ${text} }` });
    const out = await page.getByRole('tab').evaluateAll((tabs) =>
      tabs
        .filter((t) => {
          const strip = t.parentElement?.getBoundingClientRect();
          const r = t.getBoundingClientRect();
          return !strip || r.left < strip.left || r.right > Math.min(strip.right, innerWidth);
        })
        .map((t) => t.textContent),
    );
    expect(out).toEqual([]);
    await expect(page.getByRole('tab')).toHaveCount(3);
  });

for (const width of [320, 390])
  test(`with text at 200%, every item of the menu can be read and nothing stays under it, ${width}px`, async ({
    page,
  }) => {
    await open(page, 'c/facts', width);
    await page.addStyleTag({ content: 'html { font-size: 200% }' });
    const nav = page.getByRole('navigation', { name: 'Main' });
    const words = await nav.locator('a > span').evaluateAll((all) =>
      all.map((span) => {
        const range = document.createRange();
        range.selectNodeContents(span);
        const r = range.getBoundingClientRect();
        const a = span.parentElement?.getBoundingClientRect();
        const inside = a && r.left >= a.left && r.right <= a.right && r.bottom <= a.bottom;
        return inside && a.left >= 0 && a.right <= innerWidth && a.bottom <= innerHeight + 0.5;
      }),
    );
    expect(words).toEqual([true, true, true]);
    for (const a of await nav.getByRole('link').all())
      expect((await a.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    // The whole foot of the page, apart from the fine line on top of the menu.
    const foot = await page.locator('.shell-foot').boundingBox();
    const top = (await nav.boundingBox())?.y ?? 0;
    expect((foot?.y ?? 9999) + (foot?.height ?? 0)).toBeLessThanOrEqual(top + 1.5);
  });

for (const width of [320, 360, 390, 767])
  test(`at normal size the menu and the end of the page are where they were in 1.2.0, ${width}px`, async ({
    page,
  }) => {
    await open(page, 'c/facts', width);
    const now = await page.screenshot({ fullPage: true });
    await page.addStyleTag({
      content: `:root:has(.shell-nav) { --dock-h: 4rem !important }
        .shell-nav { flex-wrap: nowrap !important }
        .shell-nav a { min-block-size: 4rem !important }`,
    });
    expect(now.equals(await page.screenshot({ fullPage: true }))).toBe(true);
  });

for (const scheme of ['light', 'dark'] as const)
  test(`in high contrast, pressed and blocked look different from a normal button, ${scheme}`, async ({
    page,
  }) => {
    // Chrome's imitation of the mode, not Windows itself.
    await page.emulateMedia({ forcedColors: 'active', colorScheme: scheme });
    await open(page, 'c/button', 1280);
    const look = (name: string) =>
      page
        .getByRole('main')
        .getByRole('button', { name, exact: true })
        .evaluate((b) => {
          const s = getComputedStyle(b);
          return [s.color, s.backgroundColor, s.borderTopColor];
        });
    const main = page.getByRole('main');
    const [pressed, normal, blocked] = [
      await look('Light'),
      await look('Edit'),
      await look('Finish'),
    ];
    // The color that the person has chosen for what is selected, and not one of ours.
    const chosen = await main.evaluate((el) => {
      const probe = el.appendChild(document.createElement('i'));
      probe.style.cssText =
        'background: Highlight; color: HighlightText; forced-color-adjust: none';
      const s = getComputedStyle(probe);
      return [s.color, s.backgroundColor];
    });
    expect(pressed.slice(0, 2)).toEqual(chosen);
    for (const i of [0, 1, 2]) expect(pressed[i], `pressed, color ${i}`).not.toBe(normal[i]);
    for (const i of [0, 2]) expect(blocked[i], `blocked, color ${i}`).not.toBe(normal[i]);
    // Pointing at them changes nothing of this.
    await main.getByRole('button', { name: 'Finish', exact: true }).hover();
    expect(await look('Finish')).toEqual(blocked);
    await main.getByRole('button', { name: 'Light', exact: true }).hover();
    expect(await look('Light')).toEqual(pressed);
    await open(page, 'c/source-mark', 1280);
    const marks = await main
      .locator('.j-source')
      .evaluateAll((all) => all.map((m) => getComputedStyle(m).backgroundColor));
    expect(new Set(marks).size).toBe(2);
  });
