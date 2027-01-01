// @vitest-environment node
/** R6 and R7: the list of pairs, checked with the math. The side of the screens is in e2e/pairs.spec.ts. */
import { describe, expect, it } from 'vitest';
import {
  LIMITS,
  USES,
  complaint,
  contrast,
  findPairs,
  hexOf,
  measure,
  nameOf,
  over,
  paintOf,
  parseColor,
  readPairs,
  seen,
  shown,
  titleOf,
  unused,
} from '../src/pairs';
import type { Rgba } from '../src/pairs';
import { TOKEN_COLORS } from '../src/system';
import file from '../tokens/pairs.json';

const light = TOKEN_COLORS.light;
const read = (...pairs: unknown[]) =>
  readPairs({ tones: file.tones, pairs, mustShow: [], byEye: [] }, light);
const color = (text: string): Rgba => {
  const c = parseColor(text);
  if (!c) throw new Error(text);
  return c;
};
const text = (front: unknown, back: unknown) => ({ use: 'text', front, back, where: 'Here' });

describe('the limits', () => {
  it('R6 belong to a use, and stand here, so nobody lowers one without changing this test', () => {
    expect(LIMITS).toEqual({ text: 4.5, large: 3, line: 3, decoration: 0 });
    expect([...USES].sort()).toEqual(Object.keys(LIMITS).sort());
  });
});

describe('the list', () => {
  const { lines, pairs, byEye } = readPairs(file, light);

  it('R7 holds its limit in every pair, in light and dark', () => {
    const faint = measure(pairs, TOKEN_COLORS).filter((r) => !r.holds);
    expect(faint.map(complaint)).toEqual([]);
  });

  it('R6 has every line filled in, no pair twice, and a reason beside every decoration', () => {
    expect(lines).toBe(file.pairs.length);
    expect(new Set(pairs.map((p) => nameOf(p.front) + nameOf(p.back))).size).toBe(pairs.length);
    for (const p of pairs) expect(Boolean(p.why), titleOf(p)).toBe(p.use === 'decoration');
    expect(byEye.length).toBeGreaterThan(0);
  });

  it('R6 reads one line for several tones, and the share of an icon’s filled part from the tone', () => {
    const front = { share: 'accent', of: 'tone', and: 'tone-bg' };
    const all = read({ use: 'line', front, back: 'tone-bg', where: 'Here' }).pairs;
    expect(all.map((p) => nameOf(p.front))).toEqual([
      '26% evidence-confirmed and 74% evidence-confirmed-bg',
      '28% evidence-provisional and 72% evidence-provisional-bg',
      '24% evidence-framework and 76% evidence-framework-bg',
      '22% status-alert and 78% status-alert-bg',
      '22% evidence-superseded and 78% evidence-superseded-bg',
      '18% text-secondary and 82% surface-muted',
    ]);
    const two = { ...text('tone', ['tone-bg', 'surface-base']), tones: ['check', 'past'] };
    expect(read(two).pairs).toHaveLength(4);
  });

  it.each([
    ['a color that doesn’t exist', text('teal', 'surface-base'), /"teal" isn’t a color/],
    ['a name of a built-in', text('constructor', 'surface-base'), /isn’t a color/],
    ['a use of its own', { ...text('link', 'surface-base'), use: 'hint' }, /"hint" isn’t one/],
    ['a limit of its own', { ...text('link', 'surface-base'), use: 3 }, /3 isn’t one/],
    ['no place', { ...text('link', 'surface-base'), where: '' }, /doesn’t say where/],
    ['a share of 0', text({ share: 0, of: 'link', and: 'link' }, 'link'), /between 0 and 100/],
    ['a mix without the rest', text({ share: 50, of: 'link' }, 'link'), /undefined isn’t a color/],
    ['a tone nobody has', { ...text('tone', 'tone-bg'), tones: ['loud'] }, /names a tone/],
    [
      'a decoration without a reason',
      { ...text('link', 'surface-base'), use: 'decoration' },
      /says why/,
    ],
    [
      'a text with an excuse',
      { ...text('link', 'surface-base'), why: 'It looks nice' },
      /says why/,
    ],
  ])('R6 refuses a line with %s', (_what, line, message) => {
    expect(() => read(line)).toThrow(message);
  });

  it('R6 refuses the same pair twice, also with two different uses', () => {
    const again = { ...text('link', 'surface-base'), use: 'decoration', why: 'Nobody reads it' };
    expect(() => read(text('link', 'surface-base'), again)).toThrow('Line 2: link on surface-base');
  });
});

describe('the parts that tell something', () => {
  it('R8 are these, so nobody takes one off the list without changing this test', () => {
    expect(readPairs(file, light).mustShow.map((m) => m.what)).toEqual([
      'The edge of a field',
      'The edge of a button with words',
      'The area of a pressed button',
      'The area of an open source mark',
      'The edge of a draft that nobody checked',
      'The edge of a checked draft',
      'The edge around the AI at work',
      'The ring of what the AI does now',
      'The line beside evidence',
      'The line under marked words',
      'The ring around what has the keyboard',
      'The ring around a choice that has the keyboard',
      'The edge of the chosen answer',
      'The ring of the open tab',
      'The line in History',
      'The edge of the step you are at',
      'The line after a finished step',
      'The line at the open page in the menu',
      'The filled part of a bar',
      'The lines of an icon',
      'The check at the end of a job',
    ]);
  });
  it('R8 refuses an entry that names nothing that can be painted', () => {
    const entry = { what: 'The edge', selector: '.edge', paint: 'glow' };
    expect(() => readPairs({ ...file, mustShow: [entry] }, light)).toThrow('Entry 1 in "mustShow"');
    expect(() => readPairs({ ...file, mustShow: undefined }, light)).toThrow('"mustShow"');
  });
});

describe('a faint pair', () => {
  it('R7 is named with the theme, the value and the limit', () => {
    const { pairs } = read(
      text('interactive-disabled-text', 'surface-raised'),
      text('text-primary', 'surface-raised'),
    );
    const faint = measure(pairs, TOKEN_COLORS).filter((r) => !r.holds);
    expect(faint.map(complaint)).toEqual([
      'interactive-disabled-text on surface-raised (text), light: 3.06, needs 4.5',
      'interactive-disabled-text on surface-raised (text), dark: 3.36, needs 4.5',
    ]);
  });
  it('R7 is found when it is faint in one theme only', () => {
    const dark = { ...TOKEN_COLORS.dark, 'text-muted': '#5c6468' };
    const { pairs } = read(text('text-muted', 'surface-raised'));
    const faint = measure(pairs, { light, dark }).filter((r) => !r.holds);
    expect(faint.map((r) => r.theme)).toEqual(['dark']);
  });
  it('R7 never reads as if it held: 4.499 is shown as 4.49', () => {
    expect(shown(4.499)).toBe('4.49');
    expect(shown(4.5)).toBe('4.50');
  });
});

describe('the math', () => {
  it('gives the contrast that WCAG gives', () => {
    expect(contrast(color('#000000'), color('#ffffff'))).toBeCloseTo(21, 5);
    expect(contrast(color('#ffffff'), color('#ffffff'))).toBe(1);
    // The best known border case: #767676 is the lightest gray on white that holds 4.5, and #777777 doesn't.
    expect(contrast(color('#767676'), color('#ffffff'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(color('#777777'), color('#ffffff'))).toBeLessThan(4.5);
    expect(contrast(color('#ffffff'), color('#767676'))).toBe(
      contrast(color('#767676'), color('#ffffff')),
    );
  });
  it('reads a color in each form that Chrome gives, and nothing else', () => {
    expect(parseColor('#0f6d62')).toEqual([15 / 255, 109 / 255, 98 / 255, 1]);
    expect(parseColor('rgb(255, 0, 51)')).toEqual([1, 0, 0.2, 1]);
    expect(parseColor('rgba(0, 0, 0, 0.32)')).toEqual([0, 0, 0, 0.32]);
    expect(parseColor('color(srgb 0.1 0.2 0.3)')).toEqual([0.1, 0.2, 0.3, 1]);
    expect(parseColor('color(srgb 0.1 0.2 0.3 / 0.26)')).toEqual([0.1, 0.2, 0.3, 0.26]);
    for (const other of [
      'oklch(0.5 0.1 180)',
      'color(display-p3 1 0 0)',
      'color(1 0 0)',
      'rgb(srgb 1 0 0)',
      'rgb(1 2)',
      'rgb(none 0 0)',
      'red',
      '#fff',
      '',
    ])
      expect(parseColor(other), other).toBeNull();
  });
  it('mixes a listed color like the browser does', () => {
    // color-mix(in srgb, #0b141b 84%, #24837a) is rgb(15 38 42) in Chrome.
    const main = { share: 84, of: 'surface-inverse', and: 'accent-line' } as const;
    expect(hexOf(paintOf(main, light))).toBe('#0f262a');
    const inside = { share: 50, of: main, and: 'surface-raised' } as const;
    expect(hexOf(paintOf(inside, light))).toBe('#879295');
  });
  it('gives the same for a half-transparent color over another one as for a mix of the two', () => {
    const [r, g, b] = color(light['evidence-confirmed']);
    const veil = over([r, g, b, 0.26], color(light['evidence-confirmed-bg']));
    const share = { share: 26, of: 'evidence-confirmed', and: 'evidence-confirmed-bg' } as const;
    expect(hexOf(veil)).toBe(hexOf(paintOf(share, light)));
  });
});

describe('what the eye gets', () => {
  const layer = (c: string, opacity = 1) => ({ color: c, opacity });
  const result = (...args: Parameters<typeof seen>) => seen(...args)?.map(hexOf);

  it('is the mark over every half-transparent layer, from the page up', () => {
    const layers = [layer('rgb(0, 0, 0)'), layer('rgba(255, 255, 255, 0.5)')];
    expect(result('rgb(255, 0, 0)', layers)).toEqual(['#ff0000', '#808080']);
    expect(result('rgba(255, 0, 0, 0.5)', layers)).toEqual(['#bf4040', '#808080']);
  });
  it('fades text and area as one when something around them is see-through', () => {
    // Black text on white, in a box at half strength, on black: the text stays black and the area turns gray.
    const layers = [layer('rgb(0, 0, 0)'), layer('rgb(255, 255, 255)', 0.5)];
    expect(result('rgb(0, 0, 0)', layers)).toEqual(['#000000', '#808080']);
  });
  it('fades twice when one see-through thing is inside another', () => {
    const layers = [
      layer('rgb(0, 0, 0)'),
      layer('rgb(0, 0, 0)', 0.5),
      layer('rgb(255, 255, 255)', 0.5),
    ];
    expect(result('rgb(255, 255, 255)', layers)).toEqual(['#404040', '#404040']);
  });
  it('lays an edge on its own area first, then compares it with what is around', () => {
    const page = [layer('rgb(0, 0, 0)')];
    expect(result('rgba(255, 0, 0, 0.5)', page, 'rgb(255, 255, 255)')).toEqual([
      '#ff8080',
      '#000000',
    ]);
  });
  it('is unknown, and not zero, when one color can’t be read', () => {
    expect(seen('oklch(0.5 0.1 180)', [])).toBeNull();
    expect(seen('rgb(0, 0, 0)', [layer('lab(50 0 0)')])).toBeNull();
  });
});

describe('looking up what was painted', () => {
  const { pairs } = read(
    text('text-muted', 'surface-base'),
    { use: 'large', front: 'link', back: 'surface-base', where: 'Here' },
    {
      use: 'decoration',
      front: 'border-decorative',
      back: 'surface-base',
      where: 'Here',
      why: 'It is',
    },
  );
  const find = (front: string, kind: Parameters<typeof findPairs>[2]) =>
    findPairs(color(front), color(light['surface-base']), kind, pairs, light).length;

  it('R8 takes no decoration and no large text as a permission for small text', () => {
    expect(find(light['text-muted'], 'text')).toBe(1);
    expect(find(light['text-muted'], 'mark')).toBe(1);
    expect(find(light.link, 'large')).toBe(1);
    expect(find(light.link, 'text')).toBe(0);
    expect(find(light['border-decorative'], 'mark')).toBe(1);
    expect(find(light['border-decorative'], 'text')).toBe(0);
  });
  it('R8 takes no decoration as a permission for a line that tells something', () => {
    expect(find(light['border-decorative'], 'telling')).toBe(0);
    expect(find(light['text-muted'], 'telling')).toBe(1);
    expect(find(light.link, 'telling')).toBe(1);
  });
  it('R8 finds a line that nobody uses, also when it has the colors of another one in dark', () => {
    const { pairs } = read(
      text('text-on-chapter', 'surface-chapter'),
      text('text-primary', 'surface-sunken'),
    );
    // What the screens show in both themes is the foot of the page, and nothing else.
    const painted = Object.values(TOKEN_COLORS).map((colors) => {
      const [front, back] = [color(colors['text-on-chapter']), color(colors['surface-chapter'])];
      return new Set(findPairs(front, back, 'text', pairs, colors).map((p) => p.line));
    });
    expect(painted.map((p) => p.size)).toEqual([1, 2]);
    expect(unused(pairs, painted)).toEqual(['Line 2: ["text-primary","surface-sunken"]']);
  });
  it('R8 forgives rounding and nothing more', () => {
    expect(find('rgb(86.4, 99, 107)', 'text')).toBe(1);
    expect(find('rgb(88, 99, 107)', 'text')).toBe(0);
  });
});
