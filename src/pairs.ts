/**
 * Which colors may meet, and whether they can be told apart.
 * The list is tokens/pairs.json. Three places use this file: the check, the browser test and the page that shows the list.
 */
import type { TokenColor } from './system/tokens';

/** WCAG 2.2, criteria 1.4.3 and 1.4.11. A limit belongs to a use, never to a single pair. */
export const LIMITS = { text: 4.5, large: 3, line: 3, decoration: 0 } as const;
export type Use = keyof typeof LIMITS;
export const USES = ['text', 'large', 'line', 'decoration'] as const satisfies readonly Use[];

/** A color by its name, or a share of one with the rest of another. Half-transparent over a color gives the same mix. */
export type Paint =
  TokenColor | { readonly share: number; readonly of: Paint; readonly and: Paint };

export interface Pair {
  readonly front: Paint;
  readonly back: Paint;
  readonly use: Use;
  /** Where people meet it. */
  readonly where: string;
  /** For a decoration: why nothing is lost when nobody sees it. */
  readonly why?: string;
  /** Why no page of the library shows it. Without this, the browser test expects to find it. */
  readonly unseen?: string;
  /** One line of the file can stand for the same pair in several tones. They share this name. */
  readonly line: string;
}

/** What no calculation answers. It stays a question, and somebody has to look. */
export interface ByEye {
  readonly what: string;
  /** The elements it is about, if the browser test can meet them. */
  readonly selector?: string;
  /** It doesn't use the colors of the library at all, so the browser test leaves it out. */
  readonly ownColors?: boolean;
  readonly question: string;
}

/**
 * A part whose line, ring or area tells people something. It has to be there, and decoration is no excuse for it.
 * Without this list, a faint edge of a field would pass, because the same two colors may decorate elsewhere.
 */
export interface MustShow {
  readonly what: string;
  readonly selector: string;
  /** What carries the meaning. "border" stands for all four sides. */
  readonly paint: string;
}

/* ---------- Color math ---------- */

/** Red, green and blue from 0 to 1, and how opaque it is. */
export type Rgba = readonly [red: number, green: number, blue: number, alpha: number];
export type Colors = Readonly<Record<TokenColor, string>>;

/** Reads a hex color, and the two forms in which Chrome gives a computed color. Anything else can't be measured. */
export function parseColor(text: string): Rgba | null {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(text);
  if (hex) {
    const [r = 0, g = 0, b = 0] = hex.slice(1).map((c) => parseInt(c, 16) / 255);
    return [r, g, b, 1];
  }
  const form = /^(rgba?|color)\((srgb )?([^()]+)\)$/.exec(text);
  if (!form || (form[1] === 'color') !== Boolean(form[2])) return null;
  const numbers = (form[3] ?? '').split(/[\s,/]+/).map(Number);
  const [r, g, b, alpha = 1] = numbers;
  if (r === undefined || g === undefined || b === undefined || numbers.some(Number.isNaN))
    return null;
  const top = form[1] === 'color' ? 1 : 255;
  return [r / top, g / top, b / top, alpha];
}

export const hexOf = (c: Rgba) => {
  const two = (v: number) =>
    Math.round(v * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${two(c[0])}${two(c[1])}${two(c[2])}`;
};

/** A share of one color and the rest of the other, in sRGB like the browser does it. */
const mix = (a: Rgba, b: Rgba, share: number): Rgba => [
  a[0] * share + b[0] * (1 - share),
  a[1] * share + b[1] * (1 - share),
  a[2] * share + b[2] * (1 - share),
  1,
];
/** What a color looks like on an opaque one. */
export const over = (top: Rgba, below: Rgba) => mix(top, below, top[3]);

function luminance([r, g, b]: Rgba) {
  const line = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * line(r) + 0.7152 * line(g) + 0.0722 * line(b);
}
export function contrast(a: Rgba, b: Rgba) {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** One element on the way down to a mark: what it paints, and how see-through it is with all that it holds. */
export interface Layer {
  readonly color: string;
  readonly opacity: number;
}

/**
 * What the eye gets: a mark and the color behind it, after every half-transparent layer.
 * The layers go from the page up to what lies behind. `on` is what the mark was painted on first, such as the area
 * of a card under its own half-transparent edge. Null when a color has a form we can't read.
 */
export function seen(
  mark: string,
  layers: readonly Layer[],
  on = 'rgba(0, 0, 0, 0)',
): readonly [Rgba, Rgba] | null {
  let back: Rgba = [1, 1, 1, 1];
  const faded: { below: Rgba; opacity: number }[] = [];
  for (const { color, opacity } of layers) {
    const paint = parseColor(color);
    if (!paint) return null;
    if (opacity < 1) faded.push({ below: back, opacity });
    back = over(paint, back);
  }
  const [paint, ground] = [parseColor(mark), parseColor(on)];
  if (!paint || !ground) return null;
  let front = over(paint, over(ground, back));
  // An element with opacity is painted first, with all that it holds, and then faded as one.
  for (const { below, opacity } of faded.reverse()) {
    front = mix(front, below, opacity);
    back = mix(back, below, opacity);
  }
  return [front, back];
}

/* ---------- The list ---------- */

export function paintOf(paint: Paint, colors: Colors): Rgba {
  if (typeof paint === 'object')
    return mix(paintOf(paint.of, colors), paintOf(paint.and, colors), paint.share / 100);
  const color = parseColor(colors[paint]);
  if (!color) throw new Error(`${paint} has no plain color`);
  return color;
}

export const nameOf = (p: Paint): string => {
  if (typeof p === 'string') return p;
  const part = (x: Paint) => (typeof x === 'string' ? x : `(${nameOf(x)})`);
  return `${p.share}% ${part(p.of)} and ${100 - p.share}% ${part(p.and)}`;
};

export const titleOf = (p: Pair) => `${nameOf(p.front)} on ${nameOf(p.back)} (${p.use})`;

/** Rounds down, so a pair just under its limit never reads as if it held. */
export const shown = (ratio: number) => (Math.floor(ratio * 100) / 100).toFixed(2);

export interface Result {
  readonly pair: Pair;
  readonly theme: string;
  readonly ratio: number;
  readonly holds: boolean;
}

export const measure = (pairs: readonly Pair[], themes: Readonly<Record<string, Colors>>) =>
  pairs.flatMap((pair) =>
    Object.entries(themes).map(([theme, colors]): Result => {
      const ratio = contrast(paintOf(pair.front, colors), paintOf(pair.back, colors));
      return { pair, theme, ratio, holds: ratio >= LIMITS[pair.use] };
    }),
  );

export const complaint = ({ pair, theme, ratio }: Result) =>
  `${titleOf(pair)}, ${theme}: ${shown(ratio)}, needs ${LIMITS[pair.use]}`;

/* ---------- Reading the file ---------- */

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
const isUse = (v: unknown): v is Use => USES.some((u) => u === v);
const isShare = (v: unknown): v is number => typeof v === 'number' && v > 0 && v < 100;
const isPaint = (v: unknown): v is string =>
  typeof v === 'string' &&
  /^(?:::(?:before|after) )?(?:border(?:-(?:top|right|bottom|left))?|outline|ring|area|stroke|fill)$/.test(
    v,
  );
const list = (v: unknown): readonly unknown[] => (Array.isArray(v) ? v : [v]);

/** The colors of one tone, and how much of its color the filled part of an icon gets. */
interface Tone {
  readonly name: string;
  readonly tone: TokenColor;
  readonly 'tone-bg': TokenColor;
  readonly accent: number;
}

/**
 * Reads tokens/pairs.json, and stops at the first line that says something it can't mean.
 * A line with "tone" in it stands for one pair in each tone. A list of fronts or backs stands for each of them.
 */
export function readPairs(
  file: unknown,
  colors: Colors,
): {
  lines: number;
  pairs: readonly Pair[];
  mustShow: readonly MustShow[];
  byEye: readonly ByEye[];
} {
  if (
    !isRecord(file) ||
    !isRecord(file.tones) ||
    ![file.pairs, file.mustShow, file.byEye].every(Array.isArray)
  )
    throw new Error('The file needs "tones", and the lists "pairs", "mustShow" and "byEye"');
  const isName = (v: unknown): v is TokenColor => typeof v === 'string' && Object.hasOwn(colors, v);
  const tones = Object.entries(file.tones).map(([name, v]): Tone => {
    if (!isRecord(v) || !isName(v.tone) || !isName(v['tone-bg']) || !isShare(v.accent))
      throw new Error(`Tone ${name} needs a tone, a tone-bg and an accent`);
    return { name, tone: v.tone, 'tone-bg': v['tone-bg'], accent: v.accent };
  });

  const paint = (v: unknown, at: string, tone?: Tone): Paint => {
    if (isName(v)) return v;
    if (tone && (v === 'tone' || v === 'tone-bg')) return tone[v];
    if (!isRecord(v)) throw new Error(`${at}: ${JSON.stringify(v)} isn’t a color of this library`);
    const share = tone && v.share === 'accent' ? tone.accent : v.share;
    if (!isShare(share)) throw new Error(`${at}: a share is a number between 0 and 100`);
    return { share, of: paint(v.of, at, tone), and: paint(v.and, at, tone) };
  };
  const known = new Set<string>();
  const read = (v: unknown, i: number): Pair[] => {
    const at = `Line ${i + 1}`;
    if (!isRecord(v)) throw new Error(`${at} isn’t an entry`);
    const { use, where, why, unseen } = v;
    if (!isUse(use)) throw new Error(`${at}: ${JSON.stringify(use)} isn’t one of the four uses`);
    if (!isText(where)) throw new Error(`${at} doesn’t say where people meet it`);
    if ((use === 'decoration') !== isText(why))
      throw new Error(`${at}: a decoration, and only a decoration, says why it may be faint`);
    const inTones = /"(?:tone|tone-bg)"/.test(JSON.stringify([v.front, v.back]));
    const wanted = list(v.tones ?? tones.map((t) => t.name));
    const each = tones.filter((t) => wanted.includes(t.name));
    if (each.length !== wanted.length) throw new Error(`${at} names a tone that isn’t there`);
    return list(v.front).flatMap((front) =>
      list(v.back).flatMap((back) =>
        (inTones ? each : [undefined]).map((tone): Pair => {
          const pair: Pair = {
            front: paint(front, at, tone),
            back: paint(back, at, tone),
            use,
            where,
            line: `${at}: ${JSON.stringify([front, back])}`,
            ...(isText(why) && { why }),
            ...(isText(unseen) && { unseen }),
          };
          const same = nameOf(pair.front) + nameOf(pair.back);
          if (known.has(same)) throw new Error(`${at}: ${titleOf(pair)} is there twice`);
          known.add(same);
          return pair;
        }),
      ),
    );
  };
  const mustShow = list(file.mustShow).map((v, i): MustShow => {
    if (!isRecord(v) || !isText(v.what) || !isText(v.selector) || !isPaint(v.paint))
      throw new Error(`Entry ${i + 1} in "mustShow" needs a "what", a "selector" and a "paint"`);
    return { what: v.what, selector: v.selector, paint: v.paint };
  });
  const byEye = list(file.byEye).map((v, i): ByEye => {
    if (!isRecord(v) || !isText(v.what) || !isText(v.question))
      throw new Error(`Entry ${i + 1} in "byEye" needs a "what" and a "question"`);
    return {
      what: v.what,
      question: v.question,
      ...(isText(v.selector) && { selector: v.selector }),
      ...(v.ownColors === true && { ownColors: true }),
    };
  });
  const lines = list(file.pairs);
  return { lines: lines.length, pairs: lines.flatMap(read), mustShow, byEye };
}

/* ---------- Finding what a browser has painted ---------- */

const same = (a: Rgba, b: Rgba) =>
  // The browser and we round at different moments. That is less than one step of 255.
  [0, 1, 2].every((i) => Math.abs((a[i] ?? 0) - (b[i] ?? 0)) < 1 / 255);

/**
 * A pair on the list that allows this, or nothing. Small text needs an entry for text.
 * A mark that tells something needs an entry with a limit. Any other mark may use any entry.
 */
export function findPairs(
  front: Rgba,
  back: Rgba,
  kind: 'text' | 'large' | 'telling' | 'mark',
  pairs: readonly Pair[],
  colors: Colors,
): readonly Pair[] {
  const allowed: readonly Use[] =
    kind === 'text'
      ? ['text']
      : kind === 'large'
        ? ['text', 'large']
        : kind === 'telling'
          ? ['text', 'large', 'line']
          : USES;
  return pairs.filter(
    (p) =>
      allowed.includes(p.use) &&
      same(paintOf(p.front, colors), front) &&
      same(paintOf(p.back, colors), back),
  );
}

/**
 * The lines of the list that no page has shown. One theme isn't enough: in dark, two names can have the same value,
 * and then a line that nobody uses would pass as the other one.
 */
export const unused = (pairs: readonly Pair[], painted: readonly ReadonlySet<string>[]) => [
  ...new Set(
    pairs.filter((p) => !p.unseen && !painted.every((t) => t.has(p.line))).map((p) => p.line),
  ),
];
