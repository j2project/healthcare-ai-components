/** R8 and R9: the list of pairs, checked from the side of the screens. The math side is in test/pairs.test.ts. */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { readPairs } from '../src/pairs';
import { TOKEN_COLORS } from '../src/system/tokens';
import file from '../tokens/pairs.json' with { type: 'json' };
import { collect } from './colors';
import { PAGES, atWork, judge, walk } from './walk';
import type { Seen } from './walk';

const { pairs, byEye } = readPairs(file, TOKEN_COLORS.light);
const THEMES = ['light', 'dark'] as const;
type Theme = (typeof THEMES)[number];

const use = (page: Page, theme: Theme) =>
  page.addInitScript((t) => localStorage.setItem('j2pro-theme', t), theme);
const check = async (page: Page, theme: Theme) =>
  judge(
    (await collect(page, byEye)).map((f) => ({ ...f, when: 'now' })),
    pairs,
    TOKEN_COLORS[theme],
  );

test('R8 no page paints a pair that isn’t on the list, and every pair on the list is painted somewhere', async ({
  browser,
}) => {
  // Twenty pages in two themes, and every control on them.
  test.setTimeout(360_000);
  expect(PAGES.filter((p) => p.startsWith('c/'))).toHaveLength(16);
  const painted = new Set<string>();
  const questions = new Set<string>();
  const missing: string[] = [];
  const unasked: string[] = [];
  for (const theme of THEMES) {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    const take = (found: readonly Seen[]) => {
      const result = judge(found, pairs, TOKEN_COLORS[theme]);
      missing.push(...result.missing.map((x) => `${theme}: ${x}`));
      unasked.push(...result.unasked.map((x) => `${theme}: ${x}`));
      for (const l of result.lines) painted.add(l);
      for (const q of result.questions) questions.add(q);
    };
    await use(page, theme);
    for (const [i, route] of PAGES.entries()) {
      const found = await walk(page, route, byEye, i === 0);
      expect(found.length, `${route} shows something`).toBeGreaterThan(10);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      take(found);
    }
    take(await atWork(page, byEye));
    await context.close();
  }
  expect(missing, 'painted, and not on the list in tokens/pairs.json').toEqual([]);
  // R9: what can't be measured has to be a question on the page, where somebody reads it.
  expect(unasked, 'can’t be measured, and nobody asks').toEqual([]);

  const unseen = pairs.filter((p) => !p.unseen && !painted.has(p.line)).map((p) => p.line);
  expect([...new Set(unseen)], 'on the list, and on no page').toEqual([]);
  const old = pairs.filter((p) => p.unseen && painted.has(p.line)).map((p) => p.line);
  expect([...new Set(old)], 'said to be on no page, and it is').toEqual([]);
  const asked = byEye.flatMap((q) => (q.selector && !q.ownColors ? [q.selector] : []));
  expect([...questions].sort(), 'R9 asks only about what is there').toEqual(asked.sort());
});

test.describe('a fault that was planted', () => {
  const plant = async (page: Page, css: string) => {
    await page.goto('/#/c/evidence');
    await page.getByRole('heading', { level: 1 }).waitFor();
    const before = await check(page, 'light');
    expect([...before.missing, ...before.unasked]).toEqual([]);
    await page.addStyleTag({ content: css });
    return check(page, 'light');
  };
  const faults: readonly (readonly [what: string, css: string, expected: RegExp])[] = [
    [
      'a text in a color that is listed only as a decoration',
      '.j-head p { color: var(--border-decorative) }',
      /^p\.small \(text\): #c6d0d3 on #f3f6f5, 1\.4\d to 1/,
    ],
    [
      'a mix that nobody listed',
      '.j-head p { color: color-mix(in srgb, var(--text-primary) 40%, var(--surface-base)) }',
      /^p\.small \(text\): #969c9e on #f3f6f5/,
    ],
    [
      'a text that is half see-through',
      '.j-head p { color: rgb(11 20 27 / 0.5) }',
      /^p\.small \(text\): #7f8588 on #f3f6f5/,
    ],
    [
      'a text inside something that is half see-through',
      '.j-head { opacity: 0.5 }',
      /^h1 \(large\): #7f8588 on #f3f6f5/,
    ],
    [
      'a text in the color of its background',
      '.j-head p { color: var(--surface-base) }',
      /^p\.small \(text\): #f3f6f5 on #f3f6f5, 1\.00 to 1/,
    ],
    [
      'a line in another color',
      '.stage { border-color: var(--p-teal-300) }',
      /^div\.stage border \(mark\): #5cc8ba on #ffffff/,
    ],
    [
      'an area in another color',
      '.stage { background: var(--p-teal-300) }',
      /^div\.stage area \(mark\): #5cc8ba on #f3f6f5/,
    ],
  ];
  for (const [what, css, expected] of faults)
    test(`R8 finds ${what}`, async ({ page }) => {
      const { missing } = await plant(page, css);
      expect(missing.join('\n')).toMatch(new RegExp(expected.source, 'm'));
    });

  const unclear: readonly (readonly [what: string, css: string, expected: string])[] = [
    [
      'text on a picture',
      '.j-head { background: linear-gradient(red, blue) }',
      'h1: on a picture (now)',
    ],
    ['text under a filter', '.j-head { filter: brightness(0.5) }', 'h1: changed by a filter (now)'],
    [
      'a color in another space',
      '.j-head h1 { color: oklch(0.5 0.1 180) }',
      'h1: a color in a form that can’t be read: oklch(0.5 0.1 180) (now)',
    ],
    [
      'text that has been moved onto something else',
      '.back { position: absolute; top: 320px; left: 300px }',
      'a.back: lies over another element (now)',
    ],
  ];
  for (const [what, css, expected] of unclear)
    test(`R9 says that it can’t measure ${what}`, async ({ page }) => {
      const { unasked } = await plant(page, css);
      expect(unasked).toContain(expected);
    });
});
