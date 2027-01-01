/** The header when somebody makes the text twice as large, and that it didn't move for anybody else. */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const NAMES = ['Visit Prep', 'Healthcare AI Components', 'Accessibility Audit Workbench'];
const open = async (page: Page, width: number, name: string) => {
  await page.setViewportSize({ width, height: 844 });
  await page.goto('/#/c/facts');
  await page.locator('.shell-brand b').evaluate((b, text) => (b.textContent = text), name);
  await page.evaluate(() => document.fonts.ready);
};

for (const name of NAMES)
  for (const width of [320, 390])
    test(`with text at 200%, “${name}” and the two buttons stay apart at ${width}px`, async ({
      page,
    }) => {
      await open(page, width, name);
      await page.addStyleTag({ content: 'html { font-size: 200% }' });
      const found = await page.evaluate(() => {
        const all = [...document.querySelectorAll('.shell-actions button')];
        const b = document.querySelector('.shell-brand b');
        if (!b || all.length !== 2) throw new Error('The header has changed');
        // The words themselves. Their box can be narrower than they are.
        const range = document.createRange();
        range.selectNodeContents(b);
        const words = [...range.getClientRects()];
        const head = document.querySelector('.shell-head__in')?.getBoundingClientRect();
        return {
          meets: all.filter((button) => {
            const r = button.getBoundingClientRect();
            return words.some(
              (w) => w.left < r.right && w.right > r.left && w.top < r.bottom && w.bottom > r.top,
            );
          }).length,
          tooWide: Math.max(...words.map((w) => w.right)) - (head?.right ?? 0),
        };
      });
      expect(found.meets).toBe(0);
      expect(found.tooWide).toBeLessThanOrEqual(0.5);
    });

/** Where every part and every line of words in the header is. */
const places = (page: Page) =>
  page.evaluate(() => {
    const parts = [...document.querySelectorAll('.shell-head, .shell-head *')];
    const words = [...document.querySelectorAll('.shell-brand b, .shell-brand small')].flatMap(
      (el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return [...range.getClientRects()];
      },
    );
    return [...parts.map((el) => el.getBoundingClientRect()), ...words].map((r) => [
      r.x,
      r.y,
      r.width,
      r.height,
    ]);
  });
/** The header rules of 1.2.0. */
const BEFORE = `.shell-head .shell-head__in { flex-wrap: nowrap }
  .shell-head .shell-brand { flex-wrap: nowrap; max-inline-size: none }
  .shell-head .shell-brand span { min-inline-size: auto; max-inline-size: none }`;

/*
 * This compares places and not pictures. The new rules round one width differently, by 0.016 px. Nobody sees that, but
 * GitHub’s computer draws the letters a little differently for it, and then two pictures aren’t the same.
 */
for (const width of [320, 360, 390, 767, 768, 1024])
  test(`at normal size nothing in the header moved since 1.2.0, ${width}px`, async ({ page }) => {
    for (const name of NAMES) {
      await open(page, width, name);
      const now = await places(page);
      expect(now.length).toBeGreaterThan(10);
      const before = await page.addStyleTag({ content: BEFORE });
      const then = await places(page);
      await before.evaluate((style) => {
        style.parentNode?.removeChild(style);
      });
      expect(now.length, name).toBe(then.length);
      const moved = now.flatMap((r, i) =>
        r.map((v, k) => Math.abs(v - (then[i]?.[k] ?? Infinity))),
      );
      expect(Math.max(...moved), name).toBeLessThan(0.1);
    }
  });
