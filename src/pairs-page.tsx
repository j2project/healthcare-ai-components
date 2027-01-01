/** The published list of color pairs: each one as it is used, with what was measured and what wasn't. */
import type { CSSProperties } from 'react';
import { Icon, usePageTitle } from './system';
import { TOKEN_COLORS } from './system/tokens';
import { LIMITS, measure, nameOf, readPairs, shown } from './pairs';
import type { Pair, Paint, Use } from './pairs';
import { LookSwitches } from './look';
import file from '../tokens/pairs.json';

const { pairs, byEye } = readPairs(file, TOKEN_COLORS.light);
const RESULTS = measure(pairs, TOKEN_COLORS);
const limited = pairs.filter((p) => p.use !== 'decoration');
const faint = new Set(RESULTS.filter((r) => !r.holds).map((r) => r.pair)).size;

const GROUPS: readonly { use: Use; title: string; lede: string }[] = [
  { use: 'text', title: 'Text', lede: `At least ${LIMITS.text} to 1.` },
  {
    use: 'large',
    title: 'Large text',
    lede: `At least ${LIMITS.large} to 1, from 24 px, or from about 19 px in bold.`,
  },
  {
    use: 'line',
    title: 'Lines and symbols with a meaning',
    lede: `At least ${LIMITS.line} to 1.`,
  },
  {
    use: 'decoration',
    title: 'Decoration',
    lede: 'No limit. Each one says why nothing is lost when nobody sees it.',
  },
];

const css = (p: Paint): string =>
  typeof p === 'string'
    ? `var(--${p})`
    : `color-mix(in srgb, ${css(p.of)} ${p.share}%, ${css(p.and)})`;

/** Text on its card, or a line on its background. Two squares of color wouldn't show whether it can be read. */
function Sample({ pair: { front, back, use } }: { pair: Pair }) {
  const style: CSSProperties = { background: css(back), color: css(front) };
  return (
    <span className="pair__sample" data-use={use} style={style} aria-hidden="true">
      {use === 'text' || use === 'large' ? 'Read me' : <i />}
    </span>
  );
}

const ratioOf = (pair: Pair, theme: string) =>
  shown(RESULTS.find((r) => r.pair === pair && r.theme === theme)?.ratio ?? 0);

function Group({ use, title, lede }: (typeof GROUPS)[number]) {
  const own = pairs.filter((p) => p.use === use);
  if (own.length === 0) return null;
  const places = [...new Set(own.map((p) => p.where))];
  return (
    <section className="stack" aria-labelledby={`pairs-${use}`}>
      <div className="stack stack--s">
        <h2 id={`pairs-${use}`}>{title}</h2>
        <p className="muted">
          {own.length} pairs. {lede}
        </p>
      </div>
      <ul className="places">
        {places.map((where) => {
          const here = own.filter((p) => p.where === where);
          const why = here[0]?.why;
          return (
            <li key={where} className="j-card stack stack--s">
              <h3>{where}</h3>
              {why && <p className="small">{why}.</p>}
              <ul className="pairs">
                {here.map((p) => (
                  <li key={nameOf(p.front) + nameOf(p.back)} className="pair">
                    <Sample pair={p} />
                    <span className="pair__text">
                      <span>
                        {nameOf(p.front)} on {nameOf(p.back)}
                      </span>
                      <span className="num">
                        Light {ratioOf(p, 'light')}, dark {ratioOf(p, 'dark')}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function Pairs() {
  usePageTitle('Healthcare AI Components', 'Color pairs');
  return (
    <div className="stack stack--l">
      <a className="back" href="#/foundations">
        <Icon name="arrowLeft" size="s" />
        Foundations
      </a>
      <header className="hero">
        <h1 tabIndex={-1}>Which colors may meet</h1>
        <p>
          <strong>{pairs.length} pairs measured,</strong> each in light and dark. {limited.length}{' '}
          have a limit{faint === 0 ? ' and hold it' : `, and ${faint} of them miss it`}.{' '}
          {pairs.length - limited.length} are decoration and have none. A browser opens the pages of
          this site and stops the release when it finds a pair that isn’t here.
        </p>
        <p>
          This says nothing about a whole page. Contrast is one part of whether people can read it,
          next to size, words and order. {byEye.length} things can’t be calculated at all. They
          stand below as questions.
        </p>
      </header>
      <LookSwitches />
      {GROUPS.map((g) => (
        <Group key={g.use} {...g} />
      ))}
      <section className="stack" aria-labelledby="pairs-eye">
        <div className="stack stack--s">
          <h2 id="pairs-eye">Questions for the eye</h2>
          <p className="muted">
            No calculation answers these. Somebody has to look, in both themes.
          </p>
        </div>
        <ul className="places">
          {byEye.map((q) => (
            <li key={q.what} className="j-card stack stack--s">
              <h3>{q.what}</h3>
              <p>{q.question}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
