<img src="public/favicon.svg" width="56" alt="">

# Healthcare AI Components

React and TypeScript components for screens where AI suggests and a person decides.

**[Try it](https://j2project.github.io/healthcare-ai-components/)** · [Technical specification](docs/technical-specification.md) · [Architecture](docs/architecture.md) · [Design decisions](docs/design-decisions.md) · [Release notes](docs/releases/1.3.0.md)

![Sixteen components, grouped by what they do for people](docs/images/overview.png)

> Demonstration with made-up data. Not for clinical use.

## The problem

Most component libraries know about buttons and tables. They have nothing to say about an answer that might be wrong, a source someone needs to check, or the moment a person takes over from a machine. So each team invents those parts again, and a color that means “safe” on one screen means “selected” on the next.

## What I designed

These components carry one set of meanings from screen to screen. A dashed outline means that only the AI stands behind the text, and it turns solid when a person does. Teal always means the evidence is there. A bounce always means something just happened.

Four prototypes are built from them. A script reads the code of each one and counts what was shared and what had to be new. You can see the result under **Reuse** on the site.

![The meaning of each color, line and movement, with the icon set](docs/images/foundations.png)

### New in 1.3.0: a faint color stops the release

Colors, type and spacing now have one source, in a format that other tools can read. A list says which colors may meet, and it’s checked from two sides. The math measures each pair. A browser walks through the pages and looks for pairs that nobody put on the list. Lines that carry a meaning, such as the edge of a field, are looked for by name: if one is too faint or gone, the release stops. Colors that only decorate have no limit, and the list says why for each.

![A page that shows each pair of colors as it is used, with its contrast in light and dark](docs/images/pairs.png)

## See it in two minutes

1. Open **AI draft** and choose “Looks right”. The outline changes when you put your name to it.
2. Open **Notification** and compare a plain message with one that offers Undo.
3. Open **Foundations** to see what each color, line and movement means.
4. Choose **See every pair that was checked** there. Switch to dark, then to compact, and watch the same page change.
5. Open **Reuse** to see how much each prototype shares.

## What this shows

| Skill | Where to look |
|---|---|
| One set of parts for different jobs | The same parts serve a chat, a claim review, a supervision screen and a clinical summary |
| Accessibility built into the parts | A button can’t be written without an explanation, because its type requires one |
| Advice as well as code | Each component says when to use it and when to choose something else |
| Honest measurement | `scripts/count-reuse.mjs` counts the reuse, so the number isn’t an opinion |
| Design tokens that hold what they promise | [`tokens/`](tokens) in the Design Tokens format, built and compared with the last release on every check |
| A check that is checked | [`e2e/pairs.spec.ts`](e2e/pairs.spec.ts) plants 26 faults and expects to find each one. Another 13 tests show it things it can’t measure, and expect it to say so |
| Saying what isn’t known | The ten questions for the eye, the [threat model](docs/threat-model.md) and the list of [defects](docs/defects.md) |

## Run it

You need Node 22 or newer. There’s no account to create and no key to add.

```console
npm install
npm run dev
```

`npm run storybook` opens the same examples in Storybook.

`npm run check` runs everything: formatting, types, lint, unit tests, the build and the browser tests. The browser tests look for WCAG 2.2 AA problems in light and dark, and they check the layout at five widths from 320 to 1440 px. They use the Chrome on your computer.

Three commands help when you change a color. They need Node 22.18 or newer.

| Command | What it does |
|---|---|
| `npm run tokens` | Builds the styles and the names for code from `tokens/` |
| `npm run pairs` | Measures every listed pair in light and dark, and shows the closest calls |
| `npm run tokens:changes` | Lists what was added, removed or changed since the last release |

## Use it in a new app

1. Draw a mark for the app in `src/system/marks.ts`, and add its name to the table in `scripts/brand-apps.mjs`.
2. Run `node scripts/new-app.mjs ../my-app "What it does" 4320`. It makes the folder beside this one.
3. Run `node scripts/brand-apps.mjs my-app`, which makes the page and the icons.
4. Write `src/App.tsx` and `src/app.css`. Then run `npm install` and `npm run dev` in the new folder.
5. After a change here, run `node scripts/sync-system.mjs ../my-app` to update its copy.

**Optional, for a denser screen:** import `density.css` after `system.css`, and put `data-density="compact"` on the `html` element. Without both, nothing changes.

## Limits

- Prototypes use these components. A live product doesn’t yet.
- The library isn’t on npm. Each app keeps its own copy, and a script shows when a copy is out of date.
- Automated accessibility checks pass, and an independent AI reviewer went through this version. No person with a disability has tried it, and nobody has used it with a screen reader yet.
- The check of color pairs covers this site, in Chrome. Colors that an app puts together by itself aren’t part of it, and ten things need a person to look. [What the check can’t see](docs/architecture.md#what-the-screen-check-cant-see) is listed by name.
- It supports English and left-to-right text only.

## The papers

| Paper | What it answers |
|---|---|
| [Technical specification](docs/technical-specification.md) | What it must do, and what checks each point |
| [Architecture](docs/architecture.md) | How the values get to the screen, and where a faint color stops |
| [Threat model](docs/threat-model.md) | What can go wrong, what was tried and what wasn’t |
| [Decision records](docs/adr/README.md) | Why it’s built this way and not another |
| [Design decisions](docs/design-decisions.md) | What was turned down, and what each choice gives up |
| [Defects](docs/defects.md) | What was wrong on the way, and which test would find it now |

## Related work

These prototypes use the library: [Care Handoff](https://github.com/j2project/care-handoff), [Claim Review](https://github.com/j2project/claim-review-workbench), [Agent Supervision](https://github.com/j2project/agent-supervision-console) and [Visit Prep](https://github.com/j2project/visit-prep). See more at [j2pro.net/portfolio](https://j2pro.net/portfolio/).

## Credits

Designed and directed by Julian Gutierrez, built with AI coding tools, reviewed and tested. MIT license. Fonts: Inter and Space Grotesk, under the SIL Open Font License.
