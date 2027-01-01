/** R8 and R9: the list of pairs, checked from the side of the screens. The math side is in test/pairs.test.ts. */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { readPairs, unused } from '../src/pairs';
import { TOKEN_COLORS } from '../src/system/tokens';
import file from '../tokens/pairs.json' with { type: 'json' };
import { collect } from './colors';
import { PAGES, atWork, judge, walk } from './walk';
import type { Seen } from './walk';

const list = readPairs(file, TOKEN_COLORS.light);
const { pairs, byEye, mustShow } = list;
const THEMES = ['light', 'dark'] as const;
type Theme = (typeof THEMES)[number];

const use = (page: Page, theme: Theme) =>
  page.addInitScript((t) => localStorage.setItem('j2pro-theme', t), theme);
const check = async (page: Page, theme: Theme) =>
  judge(
    (await collect(page, list)).map((f) => ({ ...f, when: 'now' })),
    pairs,
    TOKEN_COLORS[theme],
  );

test('R8 no page paints a pair that isn’t on the list, and every pair on the list is painted somewhere', async ({
  browser,
}) => {
  // Twenty pages in two themes, and every control on them. A busy computer needs more than twice as long.
  test.setTimeout(900_000);
  expect(PAGES.filter((p) => p.startsWith('c/'))).toHaveLength(16);
  const painted: Set<string>[] = [];
  const shownParts = new Set<string>();
  const questions = new Set<string>();
  const missing: string[] = [];
  const unasked: string[] = [];
  for (const theme of THEMES) {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    const lines = new Set<string>();
    painted.push(lines);
    const take = (found: readonly Seen[]) => {
      const result = judge(found, pairs, TOKEN_COLORS[theme]);
      missing.push(...result.missing.map((x) => `${theme}: ${x}`));
      unasked.push(...result.unasked.map((x) => `${theme}: ${x}`));
      for (const l of result.lines) lines.add(l);
      for (const p of result.parts) shownParts.add(p);
      for (const q of result.questions) questions.add(q);
    };
    await use(page, theme);
    for (const [i, route] of PAGES.entries()) {
      const found = await walk(page, route, list, i === 0);
      expect(found.length, `${route} shows something`).toBeGreaterThan(10);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      take(found);
    }
    take(await atWork(page, list));
    await context.close();
  }
  expect(missing, 'painted, and not on the list in tokens/pairs.json').toEqual([]);
  // R9: what can't be measured has to be a question on the page, where somebody reads it.
  expect(unasked, 'can’t be measured, and nobody asks').toEqual([]);

  expect(unused(pairs, painted), 'on the list, and on no page').toEqual([]);
  const old = pairs
    .filter((p) => p.unseen && painted.every((lines) => lines.has(p.line)))
    .map((p) => p.line);
  expect([...new Set(old)], 'said to be on no page, and it is').toEqual([]);
  expect([...shownParts].sort(), 'a part that has to show is on some page').toEqual(
    mustShow.map((m) => m.what).sort(),
  );
  const asked = byEye.flatMap((q) => (q.selector && !q.ownColors ? [q.selector] : []));
  expect([...questions].sort(), 'R9 asks only about what is there').toEqual(asked.sort());
});

test.describe('a fault that was planted', () => {
  const plant = async (page: Page, css: string, route = 'c/evidence', html = '') => {
    await page.goto(`/#/${route}`);
    await page.getByRole('heading', { level: 1 }).waitFor();
    const before = await check(page, 'light');
    expect([...before.missing, ...before.unasked]).toEqual([]);
    if (html)
      await page.locator('.stage').evaluate((el, text) => {
        el.insertAdjacentHTML('beforeend', text);
      }, html);
    if (css) await page.addStyleTag({ content: css });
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
      'a text in black, which isn’t one of our colors',
      '.j-head p { color: rgb(0 0 0) }',
      /^p\.small \(text\): #000000 on #f3f6f5/,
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

  /** Each of these colors is on the list as a decoration. For a part that tells something, that isn't enough. */
  const faint: readonly (readonly [what: string, route: string, css: string, expected: RegExp])[] =
    [
      [
        'a faint edge of a field',
        'c/fields',
        '.j-input { border-color: var(--border-decorative) }',
        /^textarea.j-input border \(“The edge of a field”\): #c6d0d3 on #ffffff, 1\.5\d to 1/,
      ],
      [
        'a field whose edge has the color of its background',
        'c/fields',
        '.j-input { border-color: var(--surface-raised) }',
        /^textarea\.j-input: “The edge of a field” isn’t there/,
      ],
      [
        'a field that has lost one side of its edge',
        'c/fields',
        '.j-input { border-bottom-style: none }',
        /^textarea\.j-input: “The edge of a field” isn’t there/,
      ],
      [
        'a faint edge of an unchecked draft',
        'c/draft',
        '.j-draft { border-color: var(--border-decorative) }',
        /^div\.j-draft border \(“The edge of a draft that nobody checked”\): #c6d0d3 on #ffffff/,
      ],
      [
        'a faint line beside evidence',
        'c/evidence',
        '.j-evidence { border-color: var(--border-decorative) }',
        /^figure\.j-evidence border \(“The line beside evidence”\): #c6d0d3 on #ffffff/,
      ],
      [
        'a field that is almost see-through',
        'c/fields',
        '.j-input { opacity: 0.02 }',
        /^textarea\.j-input: “The edge of a field” isn’t there|^textarea\.j-input border \(“The edge of a field”\)/,
      ],
      [
        'an open tab without its ring',
        'c/states',
        '.j-tabs button { box-shadow: none !important }',
        /^button: “The ring of the open tab” isn’t there/,
      ],
      [
        'a faint line in History',
        'c/trail',
        '.j-trail li::before { border-color: var(--border-decorative) !important }',
        /^li::before border \(“The line in History”\): #c6d0d3 on #ffffff/,
      ],
      [
        'an icon in the color of its background',
        'c/evidence',
        '.shell-actions .j-icon { stroke: var(--surface-raised) }',
        /^svg\.j-icon [\w.]+: “The lines of an icon” isn’t there/,
      ],
    ];
  for (const [what, route, css, expected] of faint)
    test(`R8 finds ${what}`, async ({ page }) => {
      const { missing } = await plant(page, css, route);
      expect(missing.join('\n')).toMatch(new RegExp(expected.source, 'm'));
    });
  test('R8 finds a faint ring around what has the keyboard', async ({ page }) => {
    await page.goto('/#/c/evidence');
    const css = ':root { --focus-ring: var(--border-decorative) }';
    await page.addStyleTag({ content: css });
    await page.locator('.back').focus();
    await page.keyboard.press('Shift');
    expect((await check(page, 'light')).missing.join('\n')).toMatch(
      /^a\.back outline \(“The ring around what has the keyboard”\): #c6d0d3 on #f3f6f5/m,
    );
  });
  test('R8 finds a text that is see-through to the end', async ({ page }) => {
    const { missing } = await plant(page, '.j-head p { color: transparent }');
    expect(missing.join('\n')).toMatch(/^p\.small \(text\): #f3f6f5 on #f3f6f5, 1\.00 to 1/m);
  });

  /** What the check used to pass over in silence. Each one is now measured or named. */
  const quiet: readonly (readonly [what: string, css: string, html: string, expected: string])[] = [
    [
      'a color that fades in a box without text',
      '.stage > b { display: block; block-size: 2rem; background: linear-gradient(red, blue) }',
      '<b></b>',
      'b: a picture or a color that changes',
    ],
    [
      'a color that fades in front of a text',
      '.j-head::before { content: ""; inline-size: 2rem; background: linear-gradient(red, blue) }',
      '',
      'div.j-head::before: a picture or a color that changes',
    ],
    [
      'a picture',
      '.stage > img { inline-size: 9rem; block-size: 9rem }',
      '<img alt="" src="favicon.svg">',
      'img: a picture, or drawn by the browser',
    ],
    [
      'a list that the browser draws',
      '',
      '<select><option>One</option></select>',
      'select: a picture, or drawn by the browser',
    ],
    [
      'text inside a drawing',
      '',
      '<svg viewBox="0 0 90 20"><text y="15">Words</text></svg>',
      'svg text: text or a picture inside a drawing',
    ],
    [
      'a drawing that is half see-through',
      '',
      '<svg viewBox="0 0 9 9"><g opacity="0.5"><path d="M0 0h9v9z" fill="#000000" /></g></svg>',
      'svg path fill: a see-through part of a drawing',
    ],
    [
      'a see-through line in a drawing',
      '.shell-actions .j-icon { stroke-opacity: 0.2 }',
      '',
      'svg.j-icon path stroke: a see-through part of a drawing',
    ],
    [
      'a text with an outline of its own',
      '.j-head p { -webkit-text-stroke: 1px var(--text-primary) }',
      '',
      'p.small: letters with an outline, a shadow or a part of their own',
    ],
    [
      'a first letter in another color',
      '.j-head p::first-letter { color: var(--border-decorative) }',
      '',
      'p.small: letters with an outline, a shadow or a part of their own',
    ],
  ];
  for (const [what, css, html, expected] of quiet)
    test(`R9 says that it can’t measure ${what}`, async ({ page }) => {
      const { unasked } = await plant(page, css, 'c/evidence', html);
      expect(unasked).toContain(`${expected} (now)`);
    });
  const measured: readonly (readonly [
    what: string,
    css: string,
    html: string,
    expected: RegExp,
  ])[] = [
    [
      'the color that fills the letters',
      '.j-head p { -webkit-text-fill-color: var(--border-decorative) }',
      '',
      /^p\.small \(text\): #c6d0d3 on #f3f6f5/,
    ],
    [
      'the color of a line under a text',
      '.back { text-decoration: underline var(--p-teal-300) }',
      '',
      /^a\.back underline \(mark\): #5cc8ba on #f3f6f5/,
    ],
    [
      'a hint in a field that is half see-through',
      '.stage input::placeholder { color: var(--text-muted); opacity: 0.5 }',
      '<input class="j-input" placeholder="Hint" aria-label="Hint">',
      /^input\.j-input placeholder \(text\): #/,
    ],
    [
      'a shadow that is a line on one side',
      '.stage { box-shadow: 0 3px 0 0 var(--p-teal-300) }',
      '',
      /^div\.stage ring \(mark\): #5cc8ba on #f3f6f5/,
    ],
    [
      'a line between columns',
      '.stage { columns: 2; column-rule: 1px solid var(--p-teal-300) }',
      '',
      /^div\.stage line between columns \(mark\): #5cc8ba on #ffffff/,
    ],
    [
      'a box of one pixel',
      '.stage > b { display: block; inline-size: 1px; block-size: 2rem; margin: 0; background: var(--p-teal-300) }',
      '<b></b>',
      /^b area \(mark\): #5cc8ba on #ffffff/,
    ],
    [
      'an area that fades with its own element',
      '.stage > b { display: block; block-size: 2rem; background: var(--p-teal-300); opacity: 0.5 }',
      '<b></b>',
      /^b area \(mark\): #aee3dd on #ffffff/,
    ],
  ];
  for (const [what, css, html, expected] of measured)
    test(`R8 measures ${what}`, async ({ page }) => {
      const { missing } = await plant(page, css, 'c/evidence', html);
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
