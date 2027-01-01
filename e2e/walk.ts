import type { Page } from '@playwright/test';
import { ENTRIES } from '../src/catalog';
import { contrast, findPairs, hexOf, seen, shown } from '../src/pairs';
import type { ByEye, Colors, Pair } from '../src/pairs';
import { collect } from './colors';
import type { Found, Parts } from './colors';

/** What a person can do on a component page that brings new colors onto the screen. Every button is also pointed at and focused. */
const press = (name: string | RegExp) => (page: Page) =>
  page.getByRole('button', { name }).first().click();
const STEPS: Readonly<Record<string, readonly ((page: Page) => Promise<unknown>)[]>> = {
  'source-mark': [press('Medicines')],
  badge: [press('Why?')],
  draft: [press('Looks right'), press('Undo'), press('It’s wrong')],
  reason: [
    press(/Turn down/),
    press('Turn it down'),
    (page) => page.getByRole('radio').first().click(),
    press('Turn it down'),
  ],
  work: [press('Read a claim')],
  notification: [press('Plain message'), press('Message with Undo'), press('Problem')],
  steps: [press('Next step'), press('Next step'), press('Next step')],
  states: [
    (page) => page.getByRole('tab', { name: 'Loading' }).click(),
    (page) => page.getByRole('tabpanel').getByText('The record is here').waitFor(),
    (page) => page.getByRole('tab', { name: 'Problem' }).click(),
  ],
  dialog: [press('Open the record')],
  fields: [
    (page) => page.getByRole('radio').first().click(),
    (page) => page.getByRole('textbox').fill('The line is right'),
  ],
};
export const PAGES: readonly string[] = [
  ...ENTRIES.map((e) => `c/${e.id}`),
  '',
  'foundations',
  'pairs',
  'reuse',
];

/** On the page with the list, each sample shows a pair because it is listed. That would prove nothing. */
const SAMPLES: ByEye = {
  what: 'Samples',
  selector: '.pair__sample',
  ownColors: true,
  question: '',
};

const CONTROLS = 'a[href], button, input, textarea, summary, [tabindex="0"]';

export interface Seen extends Found {
  /** The page and the moment in which it showed up. */
  when: string;
}

/**
 * Walks through one page like a person: looks, points at every control, moves the keyboard to it, and takes each step.
 * Returns what was painted, each mark once. The frame around the page is the same everywhere, so `frame` asks for it once.
 */
export async function walk(page: Page, route: string, parts: Parts, frame: boolean) {
  const all = new Map<string, Seen>();
  const look = async (when: string) => {
    for (const f of await collect(page, { ...parts, byEye: [...parts.byEye, SAMPLES] })) {
      const key = JSON.stringify([
        f.kind,
        f.color,
        f.layers,
        f.on,
        f.telling,
        (f.unclear ?? f.gone) && f.what,
      ]);
      if (!all.has(key)) all.set(key, { ...f, when: `${route || 'overview'}, ${when}` });
    }
  };
  const controls = async (when: string) => {
    await look(when);
    // After a key, the browser shows the ring for every focus that follows.
    await page.keyboard.press('Shift');
    const modal = page.locator('dialog:modal');
    const open = (await modal.count()) > 0;
    const area = open ? modal.last() : page.locator(frame ? 'body' : 'main, .j-toasts');
    for (const control of await area.locator(CONTROLS).filter({ visible: true }).all()) {
      // A plain message leaves by itself, and on a busy computer it does so while we are still on our way to it.
      if (!(await control.isVisible())) continue;
      const name = (await control.textContent())?.trim().slice(0, 30) ?? '';
      await control.focus();
      await look(`${when}, keyboard on “${name}”`);
      await control.hover({ force: true });
      await look(`${when}, pointing at “${name}”`);
    }
    await page.mouse.move(0, 0);
  };
  await page.goto('about:blank');
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/#/${route}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
  // As tall as the page, so that nothing is out of sight.
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.setViewportSize({ width: 1280, height: Math.max(900, height + 300) });
  await controls('at first');
  for (const [i, step] of (STEPS[route.replace('c/', '')] ?? []).entries()) {
    await step(page);
    await controls(`after step ${i + 1}`);
  }
  await page.setViewportSize({ width: 390, height: 1400 });
  await look('on a phone');
  return [...all.values()];
}

/**
 * The steps of the AI at work. With less motion they are skipped, so this page is opened once more with motion.
 * The clock stands still meanwhile, so there is time to look.
 */
export async function atWork(page: Page, parts: Parts): Promise<Seen[]> {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.install({ time: 0 });
  await page.goto('about:blank');
  await page.goto('/#/c/work');
  // From here on, time passes only when we say so.
  await page.clock.pauseAt(60_000);
  await page.getByRole('button', { name: 'Read a claim' }).click();
  await page.clock.runFor(700);
  await page.locator('.j-work li[data-state="done"]').waitFor();
  // Colors change over a moment. What counts is where they arrive.
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getTiming().iterations !== Infinity)
        .map((a) => a.finished),
    ),
  );
  return (await collect(page, parts)).map((f) => ({ ...f, when: 'c/work, at work' }));
}

/** The name of the element, without the part of it that was painted. */
const owner = (f: Found) =>
  f.what.replace(/(?:::\w+)? ?(?:border|outline|ring|area|stroke|fill)(?:, outside)?$/, '');

/** Looks up everything that was painted. What is left over is either missing from the list or a question for the eye. */
export function judge(found: readonly Seen[], pairs: readonly Pair[], colors: Colors) {
  const missing = new Set<string>();
  const questions = new Set<string>();
  const unasked = new Set<string>();
  const lines = new Set<string>();
  /** The parts that have to show and were on a page, and the ones that had lost what carries their meaning. */
  const shownParts = new Set<string>();
  for (const f of found) {
    if (f.telling) shownParts.add(f.telling);
    if (f.gone) {
      missing.add(`${f.what}: “${f.telling ?? ''}” isn’t there (${f.when})`);
      continue;
    }
    const result = f.unclear ? null : seen(f.color, f.layers, f.on);
    if (!result) {
      const reason = f.unclear ?? `a color in a form that can’t be read: ${f.color}`;
      if (f.asked) questions.add(f.asked);
      else unasked.add(`${f.what}: ${reason} (${f.when})`);
      continue;
    }
    const [front, back] = result;
    const allowed = findPairs(front, back, f.telling ? 'telling' : f.kind, pairs, colors);
    for (const p of allowed) lines.add(p.line);
    const ratio = contrast(front, back);
    // An area in the color of its surroundings isn’t there. For a text, and for a part that tells something, that is a fault.
    if (f.kind === 'mark' && ratio < 1.005) {
      if (f.telling) missing.add(`${owner(f)}: “${f.telling}” isn’t there (${f.when})`);
      continue;
    }
    if (allowed.length === 0)
      missing.add(
        `${f.what} (${f.telling ? `“${f.telling}”` : f.kind}): ${hexOf(front)} on ${hexOf(back)}, ${shown(ratio)} to 1 (${f.when})`,
      );
  }
  return {
    missing: [...missing],
    parts: shownParts,
    questions: [...questions],
    unasked: [...unasked],
    lines,
  };
}
