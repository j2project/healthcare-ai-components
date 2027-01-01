/**
 * From the token source to the three generated files.
 * Style Dictionary reads and joins the files, follows references and keeps them in the styles.
 * Our own part is below: what each type may hold, how it is written in CSS, and the files around the lines.
 */
import fs from 'node:fs';
import path from 'node:path';
import StyleDictionary from 'style-dictionary';
import { formattedVariables } from 'style-dictionary/utils';
import type { TransformedToken } from 'style-dictionary/types';

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const between = (v: unknown, low: number, high: number): v is number =>
  isNumber(v) && v >= low && v <= high;
const only = (v: Record<string, unknown>, allowed: readonly string[]) =>
  Object.keys(v).every((k) => allowed.includes(k));

/* ---------- Types: each one gives the CSS text, or null for what the format doesn't allow ---------- */

/** Says what a text inside a value may be. While checking, only a reference. While writing, the text it became. */
type ReadText = (text: string) => string | null;
const REFERENCE = /^\{[^{}]+\}$/;
const referenceOnly: ReadText = (text) => (REFERENCE.test(text) ? text : null);

const sized =
  (...units: readonly string[]) =>
  (v: unknown) => {
    if (!isRecord(v) || !only(v, ['value', 'unit']) || !isNumber(v.value)) return null;
    if (typeof v.unit !== 'string' || !units.includes(v.unit)) return null;
    return v.value === 0 ? '0' : `${v.value}${v.unit}`;
  };
const size = sized('px', 'rem');

function color(v: unknown) {
  if (!isRecord(v) || !only(v, ['colorSpace', 'components', 'alpha', 'hex'])) return null;
  const { components, alpha = 1, hex } = v;
  if (v.colorSpace !== 'srgb' || !Array.isArray(components) || components.length !== 3) return null;
  if (!components.every((c) => between(c, 0, 1)) || !between(alpha, 0, 1)) return null;
  const rgb = components.map((c) => Math.round(c * 255));
  const text = `#${rgb.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
  // The format allows a second spelling of the same color. Two spellings that differ are two colors.
  if (hex !== undefined && hex !== text) return null;
  return alpha === 1 ? text : `rgba(${rgb.join(',')},${alpha})`;
}

function shadow(v: unknown, read: ReadText): string | null {
  if (Array.isArray(v)) {
    const all = v.map((one) => shadow(one, read));
    return all.length > 0 && all.every((s) => s !== null) ? all.join(',') : null;
  }
  const keys = ['color', 'offsetX', 'offsetY', 'blur', 'spread'];
  if (!isRecord(v) || !only(v, [...keys, 'inset'])) return null;
  const hue = typeof v.color === 'string' ? read(v.color) : color(v.color);
  const sizes = [v.offsetX, v.offsetY, v.blur, v.spread].map(size);
  if (hue === null || sizes.includes(null)) return null;
  const [x, y, blur, spread] = sizes;
  return [v.inset === true && 'inset', x, y, blur, spread !== '0' && spread, hue]
    .filter(Boolean)
    .join(' ');
}

const LINES = ['solid', 'dashed', 'dotted', 'double', 'groove', 'ridge', 'outset', 'inset'];

/** The part of the 2025.10 format that this library uses. */
const TYPES: Record<string, { rule: string; css: (v: unknown, read: ReadText) => string | null }> =
  {
    color: {
      rule: 'srgb with three components from 0 to 1, and a hex that says the same',
      css: color,
    },
    dimension: { rule: 'a number with the unit px or rem', css: size },
    duration: { rule: 'a number with the unit ms or s', css: sized('ms', 's') },
    cubicBezier: {
      rule: 'four numbers, the first and the third from 0 to 1',
      css: (v) =>
        Array.isArray(v) &&
        v.length === 4 &&
        v.every(isNumber) &&
        between(v[0], 0, 1) &&
        between(v[2], 0, 1)
          ? `cubic-bezier(${v.join(',')})`
          : null,
    },
    fontFamily: {
      rule: 'a list of font names',
      css: (v) =>
        Array.isArray(v) &&
        v.length > 0 &&
        v.every((n) => typeof n === 'string' && n !== '' && !/[{}]/.test(n))
          ? v.map((n: string) => (n.includes(' ') || n === 'Inter' ? `"${n}"` : n)).join(',')
          : null,
    },
    fontWeight: {
      rule: 'a number from 1 to 1000',
      css: (v) => (between(v, 1, 1000) ? String(v) : null),
    },
    number: { rule: 'a number', css: (v) => (isNumber(v) ? String(v) : null) },
    strokeStyle: {
      rule: `one of ${LINES.join(', ')}`,
      css: (v) => (typeof v === 'string' && LINES.includes(v) ? v : null),
    },
    shadow: { rule: 'a color, two offsets, a blur and a spread', css: shadow },
  };

/* ---------- Checking a token file ---------- */

/** What is wrong in one token file, each line with the name of the token. */
export function checkFormat(source: unknown, file: string): string[] {
  const wrong: string[] = [];
  const walk = (node: unknown, at: readonly string[], inherited: unknown) => {
    const name = at.join('.');
    if (!isRecord(node)) {
      wrong.push(`${file}: ${name || 'the file'} is neither a group nor a token`);
      return;
    }
    const type = node.$type ?? inherited;
    const isToken = '$value' in node;
    for (const key of Object.keys(node)) {
      if (['$type', '$description', '$value'].includes(key)) continue;
      const full = [...at, key].join('.');
      if (key.startsWith('$'))
        wrong.push(`${file}: ${name || 'the file'} has ${key}, and this library doesn’t use it`);
      else if (isToken) wrong.push(`${file}: ${full} can’t stand below a token`);
      else if (/[{}.]/.test(key))
        wrong.push(`${file}: ${full} isn’t a name the format allows here`);
      else walk(node[key], [...at, key], type);
    }
    if (!isToken) return;
    const known = typeof type === 'string' && Object.hasOwn(TYPES, type) ? TYPES[type] : undefined;
    if (!known) wrong.push(`${file}: ${name} has no type that this library uses`);
    else if (typeof node.$value === 'string' && REFERENCE.test(node.$value)) return;
    else if (known.css(node.$value, referenceOnly) === null)
      wrong.push(`${file}: ${name} isn’t a ${String(type)}. It takes ${known.rule}`);
  };
  walk(source, [], undefined);
  return wrong;
}

/* ---------- Building ---------- */

const MADE =
  'Generated from tokens/ by scripts/build-tokens.mjs. Do not edit by hand: a check builds it again and compares.';

async function resolve(files: readonly string[]) {
  const dictionary = new StyleDictionary(
    {
      source: files.map((f) => f.replaceAll('\\', '/')),
      // A name in two files is a warning by default, and here it stops the build.
      log: {
        verbosity: 'verbose',
        warnings: 'error',
        errors: { brokenReferences: 'throw' },
      },
      hooks: {
        transforms: {
          'j2pro/name': {
            type: 'name',
            transform: (token: TransformedToken) => token.path.join('-'),
          },
          'j2pro/value': {
            type: 'value',
            transitive: true,
            transform: ({ $type = '', $value }: TransformedToken) => {
              const value: unknown = $value;
              const written = TYPES[$type]?.css(value, (text) => text) ?? null;
              // A reference to a whole token has already become that token's text.
              return written ?? value;
            },
          },
        },
      },
      platforms: { css: { transforms: ['j2pro/name', 'j2pro/value'] } },
    },
    // Started by hand, so that an error in there arrives here.
    { init: false },
  );
  await dictionary.init();
  return dictionary.getPlatformTokens('css');
}
type Resolved = Awaited<ReturnType<typeof resolve>>;

/** A name that points to a value of another type would be written without a complaint, and mean nothing. */
function checkTypes({ allTokens }: Resolved) {
  const types = new Map(allTokens.map((t) => [`{${t.path.join('.')}}`, t.$type]));
  const typeOf = (goal: unknown) => (typeof goal === 'string' ? types.get(goal) : undefined);
  for (const t of allTokens) {
    const name = t.path.join('.');
    const goal: unknown = t.original.$value;
    const type = typeOf(goal);
    if (type && type !== t.$type)
      throw new Error(`${name} is a ${t.$type ?? ''} and points to a ${type}`);
    // A shadow is the only value with a reference inside, and only its color can be one.
    for (const part of t.$type === 'shadow' ? [goal].flat() : []) {
      const inside = isRecord(part) ? typeOf(part.color) : undefined;
      if (inside && inside !== 'color')
        throw new Error(`${name} needs a color and points to a ${inside}`);
    }
  }
}

/** Two places in the source that give the same name in the styles. The second would win without a word. */
function checkNames({ allTokens }: Resolved) {
  const known = new Map<string, string>();
  for (const t of allTokens) {
    const name = t.path.join('.');
    const other = known.get(t.name);
    if (other !== undefined)
      throw new Error(
        `${[name, other].sort().join(' and ')} both become --${t.name}. Rename one of them`,
      );
    known.set(t.name, name);
  }
}

/** The same for the file that is copied as it is. */
function checkExtra(css: string) {
  const blocks = css.replaceAll(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g);
  const known = new Set<string>();
  for (const [, selector = '', body = ''] of blocks)
    for (const [, name = ''] of body.matchAll(/(--[\w-]+)\s*:/g)) {
      const here = `${selector.trim()} ${name}`;
      if (known.has(here)) throw new Error(`${name} is in extra.css twice, in ${selector.trim()}`);
      known.add(here);
    }
}

const variables = (all: Resolved, keep: (t: TransformedToken) => boolean) =>
  formattedVariables({
    format: 'css',
    dictionary: { ...all, allTokens: all.allTokens.filter(keep) },
    outputReferences: true,
    usesDtcg: true,
  });
const values = (all: Resolved) =>
  all.allTokens
    .filter((t) => t.$type === 'color' && t.path[0] !== 'p')
    .map((t) => {
      const name = /^[a-z]+$/.test(t.name) ? t.name : `'${t.name}'`;
      return `    ${name}: '${String(t.$value)}',`;
    })
    .join('\n');

/** The three files, by the path where each one belongs. */
export async function buildTokens(folder: string): Promise<Record<string, string>> {
  const at = (name: string) => path.join(folder, name);
  const names = ['base', 'parts', 'light', 'dark', 'density'].map((n) => `${n}.tokens.json`);
  const wrong = names.flatMap((n) => checkFormat(JSON.parse(fs.readFileSync(at(n), 'utf8')), n));
  const extra = fs.readFileSync(at('extra.css'), 'utf8');

  const [base = '', parts = '', light = '', dark = '', density = ''] = names.map(at);
  if (wrong.length > 0) throw new Error(wrong.join('\n'));
  const day = await resolve([base, parts, light]);
  const night = await resolve([base, parts, dark]);
  const dense = await resolve([density]);
  for (const all of [day, night, dense]) {
    checkTypes(all);
    checkNames(all);
  }
  checkExtra(extra);

  const twice = [...day.allTokens, ...night.allTokens].filter((t) =>
    new RegExp(`^\\s*--${t.name}\\s*:`, 'm').test(extra),
  );
  if (twice.length > 0)
    throw new Error(`${twice.map((t) => t.name).join(', ')}: in a token file and in extra.css`);

  const inDark = (t: TransformedToken) => path.basename(t.filePath) === 'dark.tokens.json';
  return {
    'src/system/tokens.css': `/* J2Pro design tokens. ${MADE} */
:root {
${variables(day, () => true)}
}

[data-theme='dark'] {
${variables(night, inDark)}
}

${extra}`,
    'src/system/density.css': `/* The compact setting. ${MADE} */
/* Import it after system.css, and put data-density="compact" on the html element. Without both, nothing changes. */
:root[data-density='compact'] {
${variables(dense, () => true)}
}
`,
    'src/system/tokens.ts': `/* ${MADE} */

/** Each color that has a meaning, with its value in both themes. For drawings that can't use a CSS variable. */
export const TOKEN_COLORS = {
  light: {
${values(day)}
  },
  dark: {
${values(night)}
  },
} as const;

export type TokenColor = keyof typeof TOKEN_COLORS.light;
`,
  };
}

/* ---------- Names and values, to compare two versions ---------- */

const SETS = ['light', 'dark', 'compact'] as const;
export type Values = Record<(typeof SETS)[number], Record<string, string>>;

/** Every name and value in a stylesheet with tokens. A name that points to another one keeps its var(). */
export function readValues(css: string): Values {
  const found: Values = { light: {}, dark: {}, compact: {} };
  const blocks = css.replaceAll(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g);
  for (const [, selector = '', body = ''] of blocks) {
    const set = selector.includes('compact')
      ? 'compact'
      : selector.includes('dark')
        ? 'dark'
        : 'light';
    for (const [, name = '', value = ''] of body.matchAll(/([\w-]+):((?:"[^"]*"|[^;"])*);/g))
      found[set][name] = value.trim();
  }
  return found;
}

/** One line for each name that was added, removed or changed, with the old and the new value. */
export function changes(before: Values, after: Values): string[] {
  const out: string[] = [];
  for (const set of SETS) {
    const old = before[set];
    const now = after[set];
    const pointing = (name: string): string[] =>
      Object.keys(now)
        .filter((n) => now[n]?.includes(`var(${name})`))
        .flatMap((n) => [n, ...pointing(n)]);
    for (const name of new Set([...Object.keys(old), ...Object.keys(now)])) {
      const [was, is] = [old[name], now[name]];
      if (was === is) continue;
      if (was === undefined) out.push(`added    ${set}  ${name}: ${is ?? ''}`);
      else if (is === undefined) out.push(`removed  ${set}  ${name}: was ${was}`);
      else {
        const users = new Set(pointing(name)).size;
        const used = users > 0 ? `, used by ${users} ${users === 1 ? 'name' : 'names'}` : '';
        out.push(`changed  ${set}  ${name}: ${was} -> ${is}${used}`);
      }
    }
  }
  return out;
}
