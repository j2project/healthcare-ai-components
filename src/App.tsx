import {
  Badge,
  Button,
  Facts,
  Heading,
  ICON_NAMES,
  Icon,
  IconTile,
  Shell,
  TONE_ICON,
  copyText,
  useFreshPage,
  useNotify,
  usePageTitle,
  useRoute,
} from './system';
import type { NavItem, Tone } from './system';
import { GROUPS, entryById } from './catalog';
import type { Entry } from './catalog';
import reuse from './reuse.json';
import { LookSwitches } from './look';
import { Pairs } from './pairs-page';

const APP_NAMES: Record<string, string> = {
  'care-handoff': 'Care Handoff',
  'claim-review-workbench': 'Claim Review',
  'agent-supervision-console': 'Agent Supervision',
  'visit-prep': 'Visit Prep',
};
const usedBy = (e: Entry) =>
  Object.entries(reuse.apps)
    .filter(([, a]) => e.uses.some((u) => (a.used as readonly string[]).includes(u)))
    .map(([slug]) => slug);

function Overview() {
  usePageTitle('Healthcare AI Components');
  const apps = Object.keys(reuse.apps).length;
  return (
    <div className="stack stack--l">
      <header className="hero hero--parts">
        <h1 tabIndex={-1}>Parts for screens where AI suggests and a person decides</h1>
        <p>
          React components for healthcare AI. They show evidence, admit doubt, record who decided,
          and hand work over to people.{' '}
          {apps > 0 && `${apps} working prototypes are built from them.`}
        </p>
        <div className="shelf" aria-hidden="true">
          {GROUPS.flatMap((g) => g.entries)
            .filter((e) => e.tone !== 'plain')
            .slice(0, 8)
            .map((e) => (
              <IconTile key={e.id} icon={e.icon} tone={e.tone} />
            ))}
        </div>
      </header>
      {GROUPS.map((g) => (
        <section key={g.key} className="stack" aria-labelledby={`g-${g.key}`}>
          <div className="stack stack--s">
            <h2 id={`g-${g.key}`}>{g.title}</h2>
            <p className="muted">{g.lede}</p>
          </div>
          <ul className="cards">
            {g.entries.map((e) => (
              <li key={e.id}>
                <a className="part" href={`#/c/${e.id}`}>
                  <IconTile icon={e.icon} tone={e.tone} />
                  <span className="part__text">
                    <strong>{e.name}</strong>
                    <span>{e.does}</span>
                  </span>
                  <Icon name="arrowRight" size="s" className="part__go" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Component({ e }: { e: Entry }) {
  const notify = useNotify();
  const apps = usedBy(e);
  usePageTitle('Healthcare AI Components', e.name);
  const copy = async () => {
    if (await copyText(e.code)) notify({ tone: 'supported', icon: 'copy', text: 'Code copied.' });
    else
      notify({
        tone: 'stopped',
        stay: true,
        text: 'Your browser blocked the copy. Select the code and copy it by hand.',
      });
  };
  const { Demo } = e;
  return (
    <div className="stack stack--l">
      <a className="back" href="#/">
        <Icon name="arrowLeft" size="s" />
        All components
      </a>
      <Heading level={1} tabIndex={-1} tile icon={e.icon} tone={e.tone} sub={e.does}>
        {e.name}
      </Heading>
      <section className="stack" aria-labelledby="try-h">
        <div className="row row--between try">
          <h2 id="try-h">Try it</h2>
          <LookSwitches />
        </div>
        <div className="stage">
          <Demo />
        </div>
      </section>
      <div className="advice">
        <section data-tone="supported">
          <h2>
            <Icon name="check" />
            Use it when
          </h2>
          <p>{e.when}</p>
        </section>
        <section data-tone="stopped">
          <h2>
            <Icon name="close" />
            Choose something else when
          </h2>
          <p>{e.not}</p>
        </section>
        <section data-tone="person">
          <h2>
            <Icon name="access" />
            For everyone
          </h2>
          <p>{e.access}</p>
        </section>
      </div>
      <section className="stack" aria-labelledby="code-h">
        <div className="row row--between">
          <h2 id="code-h">Code</h2>
          <Button
            icon="copy"
            tip="Copies this example to your clipboard"
            onClick={() => void copy()}
          >
            Copy
          </Button>
        </div>
        <pre
          className="code"
          data-scrolls
          // Focusable so the keyboard can scroll long lines
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          role="region"
          aria-label={`Code for ${e.name}`}
        >
          <code>{e.code}</code>
        </pre>
      </section>
      <section className="stack stack--s" aria-labelledby="used-h">
        <h2 id="used-h">Where it is used</h2>
        {apps.length > 0 ? (
          <ul className="row">
            {apps.map((slug) => (
              <li key={slug}>
                <a href={`https://j2project.github.io/${slug}/`}>{APP_NAMES[slug]}</a>{' '}
                <span className="muted">
                  (
                  <a href={`https://github.com/j2project/${slug}`}>
                    code<span className="vh"> for {APP_NAMES[slug]}</span>
                  </a>
                  )
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">In this library only, so far.</p>
        )}
      </section>
    </div>
  );
}

const TONES: readonly { tone: Tone; name: string; means: string }[] = [
  { tone: 'supported', name: 'Teal', means: 'The evidence is there' },
  { tone: 'check', name: 'Amber', means: 'Look closer' },
  { tone: 'person', name: 'Indigo', means: 'A person’s turn, or a person’s work' },
  { tone: 'stopped', name: 'Rose', means: 'Wrong, urgent or stopped' },
  { tone: 'past', name: 'Violet grey', means: 'Replaced or finished' },
  { tone: 'plain', name: 'Grey', means: 'No status' },
];

function Foundations() {
  usePageTitle('Healthcare AI Components', 'Color, line and icons');
  return (
    <div className="stack stack--l">
      <header className="hero">
        <h1 tabIndex={-1}>One meaning for each color, line and movement</h1>
        <p>
          These rules hold in every prototype, so someone who learns one screen can read the next.
        </p>
      </header>
      <section className="stack" aria-labelledby="color-h">
        <h2 id="color-h">Color has a job</h2>
        <p>
          Each color comes with a word and a drawing. Main buttons are ink, which keeps teal free to
          mean one thing.
        </p>
        <ul className="tones">
          {TONES.map((t) => (
            <li key={t.tone} className="j-card j-card--tone" data-tone={t.tone}>
              <Icon name={TONE_ICON[t.tone]} size="l" />
              <strong>{t.means}</strong>
              <span className="small">{t.name}</span>
            </li>
          ))}
        </ul>
        <p>
          Two colors may only meet if they can be told apart.{' '}
          <a href="#/pairs">See every pair that was checked</a>.
        </p>
      </section>
      <section className="stack" aria-labelledby="line-h">
        <h2 id="line-h">The line says who stands behind it</h2>
        <div className="lines2">
          <div className="j-draft">
            <strong>Dashed</strong>
            <p>Only the AI has seen this.</p>
          </div>
          <div className="j-draft" data-state="checked">
            <strong>Solid</strong>
            <p>A person checked it.</p>
          </div>
        </div>
      </section>
      <section className="stack" aria-labelledby="move-h">
        <h2 id="move-h">Movement has a job too</h2>
        <Facts
          items={[
            ['Glide', 'Screens, panels and new content'],
            ['Bounce', 'News: a notification, or something finished'],
            ['Wait', 'Only when there is one, and it says what for'],
            ['Less motion', 'Same content, no movement, no staged wait'],
          ]}
        />
      </section>
      <section className="stack" aria-labelledby="icon-h">
        <h2 id="icon-h">{ICON_NAMES.length} icons, one hand</h2>
        <p>
          They share a grid and a line weight. The filled part is the thing to notice, and it takes
          its color from where the icon sits.
        </p>
        <ul className="icons">
          {ICON_NAMES.map((n) => (
            <li key={n}>
              <Icon name={n} size="l" />
              <span>{n.replace(/([A-Z])/g, ' $1').toLowerCase()}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Reuse() {
  usePageTitle('Healthcare AI Components', 'What was reused');
  const rows = Object.entries(reuse.apps);
  return (
    <div className="stack stack--l">
      <header className="hero">
        <h1 tabIndex={-1}>What was reused, and what had to be new</h1>
        <p>
          A script reads each app’s code and counts. The shared system has {reuse.sharedParts} parts
          and {reuse.sharedLines.toLocaleString('en-US')} lines, not counting design tokens.
        </p>
      </header>
      <ul className="reuse">
        {rows.map(([slug, a]) => (
          <li key={slug} className="j-card stack">
            <div className="row row--between">
              <h2>{APP_NAMES[slug]}</h2>
              <Badge
                tone="supported"
                icon="blocks"
              >{`${a.used.length} of ${reuse.sharedParts} parts reused`}</Badge>
            </div>
            <div className="bar" aria-hidden="true">
              {Array.from({ length: reuse.sharedParts }, (_, i) => (
                <i key={i} data-on={i < a.used.length || undefined} />
              ))}
            </div>
            <Facts
              items={[
                ['Shared parts used', a.used.length],
                ['Icons used', a.icons],
                ['New components', a.ownComponents],
                ['New lines', a.ownLines.toLocaleString('en-US')],
              ]}
            />
          </li>
        ))}
      </ul>
      <p className="small muted">
        Lines leave out blank ones and include each app’s made-up data and styles. The count says
        how much was shared. It doesn’t say how good the apps are.
      </p>
    </div>
  );
}

function Pages() {
  const route = useRoute();
  useFreshPage(route);
  const e = route.startsWith('c/') ? entryById(route.slice(2)) : undefined;
  if (e) return <Component key={e.id} e={e} />;
  if (route === 'foundations') return <Foundations />;
  if (route === 'pairs') return <Pairs />;
  if (route === 'reuse') return <Reuse />;
  return <Overview />;
}

export function App() {
  const route = useRoute();
  const nav: NavItem[] = [
    {
      href: '#/',
      label: 'Components',
      icon: 'blocks',
      current: route === '' || route.startsWith('c/'),
    },
    {
      href: '#/foundations',
      label: 'Foundations',
      icon: 'swatches',
      current: route === 'foundations' || route === 'pairs',
    },
    { href: '#/reuse', label: 'Reuse', icon: 'duplicate', current: route === 'reuse' },
  ];
  return (
    <Shell
      name="Healthcare AI Components"
      slug="healthcare-ai-components"
      nav={nav}
      purpose="A small React and TypeScript library for screens where AI suggests and a person decides. It holds the parts that the other prototypes share, with live examples, advice and code."
      tryThis={[
        'Open AI draft, and watch the outline change when a person checks it.',
        'Open Notification, and compare a plain message with one that offers Undo.',
        'Look at Reuse to see how much each prototype shares.',
      ]}
      limits={[
        'The library has been used in prototypes only, not in a live product.',
        'Automated accessibility checks pass. A person using a screen reader has not tested it yet.',
        'It isn’t published on npm. The apps keep their own copy.',
      ]}
    >
      <Pages />
    </Shell>
  );
}
