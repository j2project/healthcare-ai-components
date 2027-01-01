// @vitest-environment node
/** The way from the token source to the three generated files. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildTokens, changes, checkFormat, readValues } from '../scripts/tokens';
import { TOKEN_COLORS } from '../src/system';

const SOURCE = path.resolve('tokens');
const read = (file: string) => fs.readFileSync(file, 'utf8');
const released: unknown = JSON.parse(read('tokens/released.json'));
const copies: string[] = [];

/** A copy of the token source with one text replaced, to break it on purpose. */
function broken(file: string, from: string, to: string) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'tokens-'));
  copies.push(folder);
  fs.cpSync(SOURCE, folder, { recursive: true });
  const text = read(path.join(folder, file));
  expect(text).toContain(from);
  fs.writeFileSync(path.join(folder, file), text.replace(from, to));
  return folder;
}
afterEach(() => {
  for (const c of copies.splice(0)) fs.rmSync(c, { recursive: true });
});

describe('the token source', () => {
  it('R1 is the only place for a color: no style and no first-load screen has one of its own', () => {
    const palette = new Set(read('src/system/tokens.css').match(/#[0-9a-f]{6}\b/g));
    const color =
      /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(|[:\s](?:white|black|gr[ae]y|red|green|blue|orange|yellow|purple)\s*[;,)]/gi;
    for (const file of ['src/system/system.css', 'src/app.css', 'src/system/density.css'])
      expect(
        read(file)
          .replaceAll(/\/\*[\s\S]*?\*\//g, '')
          .match(color),
        file,
      ).toBeNull();
    // The first-load screen shows before the styles arrive, so it repeats values. They have to be ours.
    const head = /<style>([\s\S]*?)<\/style>/.exec(read('index.html'))?.[1] ?? '';
    const used = head.match(/#[0-9a-f]{6}\b/g) ?? [];
    expect(used.length).toBeGreaterThan(0);
    expect(used.filter((c) => !palette.has(c))).toEqual([]);
  });

  it('R1 stops when a name stands in a token file and in extra.css', async () => {
    const folder = broken('extra.css', ':root {', ':root {\n  --p-teal-700: #0f6d62;');
    await expect(buildTokens(folder)).rejects.toThrow('p-teal-700: in a token file and in extra');
  });

  it('R1 stops when two places in the token files give the same name in the styles', async () => {
    const folder = broken(
      'parts.tokens.json',
      '"btn": {',
      '"surface-base": { "$type": "color", "$value": "{p.white}" }, "btn": {',
    );
    await expect(buildTokens(folder)).rejects.toThrow(
      'surface-base and surface.base both become --surface-base. Rename one of them',
    );
  });

  it('R1 stops when extra.css holds a name twice for the same theme', async () => {
    const folder = broken('extra.css', ':root {', ':root {\n  --p-step-0 : 1rem;');
    await expect(buildTokens(folder)).rejects.toThrow('--p-step-0 is in extra.css twice');
  });

  it('R1 stops when two token files hold the same name', async () => {
    const folder = broken(
      'parts.tokens.json',
      '"btn": {',
      '"target": { "$type": "dimension", "$value": "{p.space.4}" }, "btn": {',
    );
    await expect(buildTokens(folder)).rejects.toThrow(/collision[\s\S]*target/i);
  });

  it('R2 keeps every name and value of 1.2.0, and a name that points to another one still does', () => {
    const now = readValues(read('src/system/tokens.css'));
    expect(released).toMatchObject({ version: '1.2.0' });
    expect({ version: '1.2.0', ...now }).toEqual(released);
    expect(Object.keys(now.light)).toHaveLength(259);
    expect(Object.keys(now.dark)).toHaveLength(45);
    expect(now.light['--btn-bg']).toBe('var(--interactive-default)');
  });

  it('R3 gives the same files twice, and the same as the ones in the repo', async () => {
    const first = await buildTokens(SOURCE);
    expect(await buildTokens(SOURCE)).toEqual(first);
    expect(Object.keys(first)).toHaveLength(3);
    for (const [file, text] of Object.entries(first)) expect(read(file), file).toBe(text);
  });

  it('R4 stops with the name when a reference points nowhere', async () => {
    const folder = broken('light.tokens.json', '{p.mist.50}', '{p.mist.51}');
    await expect(buildTokens(folder)).rejects.toThrow(/surface\.base[\s\S]*p\.mist\.51/);
  });

  it('R4 stops with the names when references go in a circle', async () => {
    const folder = broken(
      'base.tokens.json',
      '"sm": { "$value": "{p.radius.sm}" }',
      '"sm": { "$value": "{radius.md}" }',
    );
    const file = path.join(folder, 'base.tokens.json');
    fs.writeFileSync(file, read(file).replace('{p.radius.md}', '{radius.sm}'));
    await expect(buildTokens(folder)).rejects.toThrow(/radius\.sm[\s\S]*radius\.md/);
  });

  it.each([
    ['a size in em', 'dimension', { value: 1, unit: 'em' }],
    ['a size as text', 'dimension', '1rem'],
    ['a zero without a unit', 'dimension', { value: 0 }],
    ['a time in minutes', 'duration', { value: 1, unit: 'min' }],
    ['a color as text', 'color', '#0f6d62'],
    ['a color from another space', 'color', { colorSpace: 'oklch', components: [0.5, 0.1, 180] }],
    ['a component over 1', 'color', { colorSpace: 'srgb', components: [15, 0, 0] }],
    [
      'two spellings that differ',
      'color',
      { colorSpace: 'srgb', components: [0, 0, 0], hex: '#111111' },
    ],
    ['a curve that goes back in time', 'cubicBezier', [1.2, 0, 0, 1]],
    ['a curve as text', 'cubicBezier', 'linear(0, 1)'],
    ['a list without a font', 'fontFamily', []],
    ['a weight over 1000', 'fontWeight', 1001],
    ['a number as text', 'number', '5'],
    ['a line that doesn’t exist', 'strokeStyle', 'wavy'],
    [
      'a shadow without a spread',
      'shadow',
      {
        color: '{p.shade.1}',
        offsetX: { value: 0, unit: 'px' },
        offsetY: { value: 0, unit: 'px' },
        blur: { value: 0, unit: 'px' },
      },
    ],
    ['a type of its own', 'glyph', 'url(x)'],
    ['a type named after a built-in', 'constructor', 'x'],
  ])('R5 refuses %s', (_what, $type, $value) => {
    const wrong = checkFormat({ a: { b: { $type, $value } } }, 'x.tokens.json');
    expect(wrong).toHaveLength(1);
    expect(wrong[0]).toContain('x.tokens.json: a.b');
  });

  it('R5 takes what the format allows, with the type on the token or on its group', () => {
    const teal = { colorSpace: 'srgb', components: [0.0588, 0.4275, 0.3843], hex: '#0f6d62' };
    const source = {
      group: { $type: 'color', one: { $value: teal }, two: { $value: '{group.one}' } },
      size: { $type: 'dimension', $value: { value: 1, unit: 'rem' }, $description: 'One' },
    };
    expect(checkFormat(source, 'x')).toEqual([]);
    expect(checkFormat({ 'a.b': {} }, 'x')).toEqual(['x: a.b isn’t a name the format allows here']);
  });

  it('R5 stops when a name points to a value of another type', async () => {
    const folder = broken(
      'light.tokens.json',
      '"base": { "$value": "{p.mist.50}" }',
      '"base": { "$value": "{p.space.4}" }',
    );
    await expect(buildTokens(folder)).rejects.toThrow(
      'surface.base is a color and points to a dimension',
    );
  });

  it('R5 stops when a shadow takes its color from a size', async () => {
    const folder = broken(
      'light.tokens.json',
      '"rest": { "$value": { "color": "{p.shade.1}"',
      '"rest": { "$value": { "color": "{p.space.4}"',
    );
    await expect(buildTokens(folder)).rejects.toThrow(
      'shadow.rest needs a color and points to a dimension',
    );
  });

  it('R5 refuses a name below a token, and a reference inside a list of fonts', () => {
    const inside = { a: { $type: 'number', $value: 1, b: { $type: 'number', $value: 2 } } };
    expect(checkFormat(inside, 'x')).toEqual(['x: a.b can’t stand below a token']);
    const fonts = { a: { $type: 'fontFamily', $value: ['{p.space.4}'] } };
    expect(checkFormat(fonts, 'x')).toEqual([
      'x: a isn’t a fontFamily. It takes a list of font names',
    ]);
  });

  it.each(['$deprecated', '$extensions'])(
    'R5 says that it doesn’t use %s, and not that the format forbids it',
    (key) => {
      const source = { a: { $type: 'number', $value: 1, [key]: {} } };
      expect(checkFormat(source, 'x')).toEqual([
        `x: a has ${key}, and this library doesn’t use it`,
      ]);
    },
  );

  it('R5 copies extra.css as it is', async () => {
    const files = await buildTokens(SOURCE);
    expect(files['src/system/tokens.css']?.endsWith(read('tokens/extra.css'))).toBe(true);
  });
});

describe('the compact setting', () => {
  it('R12 is off for an app that doesn’t ask: no style imports it, and each new name has a value beside it', () => {
    const styles = read('src/system/system.css');
    expect(styles).not.toMatch(/@import[^;]*density/);
    const known = readValues(read('src/system/tokens.css')).light;
    const compact = read('src/system/density.css');
    // A plain :root would count in every app that loads the file. This one needs the attribute.
    expect(compact.match(/^[^/\s].*\{/gm)).toEqual([":root[data-density='compact'] {"]);
    const names = Object.keys(readValues(compact).compact);
    expect(names.length).toBeGreaterThan(5);
    for (const name of names.filter((n) => !(n in known))) {
      const uses = styles.match(new RegExp(`var\\(${name}\\b.`, 'g')) ?? [];
      expect(uses.length, `${name} is used`).toBeGreaterThan(0);
      expect(
        uses.every((u) => u.endsWith(',')),
        `${name} has a value beside it`,
      ).toBe(true);
    }
  });
  it('R11 changes spaces only: no target, no text and no color', () => {
    const names = Object.keys(readValues(read('src/system/density.css')).compact);
    expect(names.filter((n) => !/^--(?:space|pad)-/.test(n))).toEqual([]);
  });
});

describe('the names for code', () => {
  it('hold what the styles hold, in both themes', () => {
    const { light, dark } = readValues(read('src/system/tokens.css'));
    const end = (name: string, values: Record<string, string>): string => {
      const value = values[name] ?? '';
      const next = /^var\((--[\w-]+)\)$/.exec(value)?.[1];
      return next ? end(next, values) : value;
    };
    for (const [name, value] of Object.entries(TOKEN_COLORS.light))
      expect(end(`--${name}`, light), name).toBe(value);
    for (const [name, value] of Object.entries(TOKEN_COLORS.dark))
      expect(end(`--${name}`, { ...light, ...dark }), name).toBe(value);
    expect(Object.keys(TOKEN_COLORS.dark).sort()).toEqual(Object.keys(TOKEN_COLORS.light).sort());
  });
});

describe('the change report', () => {
  it('R13 names what was added, removed and changed, with the old and the new value', () => {
    const before = readValues(':root { --a: #111111; --b: var(--a); --c: var(--b); --gone: 1px; }');
    const after = readValues(':root { --a: #222222; --b: var(--a); --c: var(--b); --new: 2px; }');
    expect(changes(before, after)).toEqual([
      'changed  light  --a: #111111 -> #222222, used by 2 names',
      'removed  light  --gone: was 1px',
      'added    light  --new: 2px',
    ]);
    expect(changes(before, before)).toEqual([]);
  });
  it('R13 keeps the themes and the compact setting apart', () => {
    const css = (dark: string) =>
      `:root { --a: 1px; }\n[data-theme='dark'] { --a: ${dark}; }\n:root[data-density='compact'] { --a: 3px; }`;
    expect(changes(readValues(css('2px')), readValues(css('4px')))).toEqual([
      'changed  dark  --a: 2px -> 4px',
    ]);
  });
});
