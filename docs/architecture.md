# Architecture: Healthcare AI Components 1.3.0

Status: built, version 1.3.0. January 1, 2027.

![One source, two color pairs, and a gate that a faint pair can’t pass.](images/architecture.svg)

The way from a design value to a screen, with a check in the middle. The idea that shapes it: **the list of color pairs is checked from both sides.** The math says whether a pair is readable. The browser says whether the list is complete.

## What drove the design

| # | Quality | Target | Measured by | State |
|---|---|---|---|---|
| Q1 | Nothing looks different by accident | 0 changed values in `tokens.css` compared with 1.2.0 | Unit test | Measured, 2027-01-01: 0. In Visit Prep with a copy of 1.3.0, 12 of 48 pictures were different: 10 at the ring of the open tab, which is on purpose, and 2 by a few pixels that also change between two runs of the same version |
| Q2 | Readable | 0 pairs below 4.5 to 1 for text, and 3 to 1 for large text and for lines and symbols with a meaning, in 2 themes | Unit test | Checked on every push. January 1: 0 of the 63 pairs with a limit. The other 60 are decoration and have none |
| Q3 | Complete | 0 pairs on the screens that aren’t on the list, on all 16 component pages and 4 others | Browser test | Checked on every push. January 1: 0 |
| Q4 | Fast to build | The tokens are built in under 2 seconds on a quiet laptop | By hand. No test has a time limit | Measured, 2027-01-01, four runs on a quiet laptop with Windows 11, Node 24 and an i5-8265U: 0.11 s for the first build after the start, and 0.06 to 0.07 s for the next ones. `npm run tokens` without npm took 0.5 to 0.6 s in all. The reviewer saw 0.3 to 3.3 s, and up to 6.5 s while the computer was busy |

**Limits we were given:** Each app keeps its copy of 1.2.0 until it moves by itself. The site j2pro.net doesn’t change. The finished library still needs only React. `check.yml` stays as it is, because the apps have a copy. TypeScript 6.0: the lint tools don’t accept 7 yet.

**The three choices with the highest price**
1. The library’s source becomes the first place for a value, and the website’s stylesheet the second. Two places can drift, so a script compares them. [0001](adr/0001-the-library-holds-the-source.md)
2. A build tool comes in for something that one CSS file does today. [0002](adr/0002-style-dictionary-builds-the-files.md)
3. A new pair of colors has to be put on the list before it can be used. That slows people down on purpose. [0003](adr/0003-the-pair-list-is-checked-from-both-sides.md)

**What this doesn’t solve**
- Whether a design is readable. Contrast is one part of it.
- Text on pictures and on colors that change from one end to the other. These are named and need an eye. There are ten such questions.
- What an app paints by itself. The list and its check cover the library’s site. An app that puts the library’s colors together in a new way has to look for itself.
- Other teams. Nobody else uses these tokens.

## Context

```mermaid
flowchart LR
  %% view: context
  accTitle: Who and what is around the tokens
  accDescr: A designer changes a value in the source. The library is built from it. Each app holds a checked copy of the library. The website keeps its own stylesheet, and a script reports differences.
  designer([Designer]) -->|a new value| library[Library]
  library -->|what changed, which pairs fail| designer
  library -->|a checked copy, when they choose| apps([Each app])
  site([J2Pro website]) -->|its values, to compare| library
```

Rounded ends are people and systems that aren’t ours to change here. Rectangles are our code. Cylinders are stored data.

## Parts

```mermaid
flowchart TB
  %% view: parts
  accTitle: From the source to the styles
  accDescr: The build script reads the token source and the values that the format can’t hold. It writes the style tokens, the compact setting and the names for code. The components use the style tokens, and the compact setting where a page asks for it. The site has the switch, and shows the pairs with the names for code.
  source[(Token source)] -->|values and references| build[Build script]
  extra[(Extra values)] -->|as they are| build
  build -->|names and values| css[Style tokens]
  build -->|smaller spaces| dense[Compact setting]
  build -->|names and values| ts[Names for code]
  css -->|variables| styles[Components]
  dense -->|variables, if a page asks| styles
  styles -->|buttons, cards, header| page[Site]
  ts -->|colors to show and measure| page
```

The three checks, and what each one compares:

```mermaid
flowchart TB
  %% view: parts
  accTitle: The checks on pairs and on changes
  accDescr: The pair math reads the pair list and the names for code. The screen check opens the pages of the site and compares the pairs it sees with the same list. The change report compares the style tokens with the last release. The site shows the pairs and their number.
  ts[Names for code] -->|colors of both themes| math[Pair math]
  pairs[(Pair list)] -->|pairs and uses| math
  math -->|what may meet| seen[Screen check]
  page[Site] -->|colors on the screen| seen
  math -->|each pair with its contrast| page
  css[Style tokens] -->|new values| diff[Change report]
  released[(Last release)] -->|old values| diff
```

| Box | File | Job | May use |
|---|---|---|---|
| Token source | `tokens/base.tokens.json`, `tokens/parts.tokens.json`, `tokens/light.tokens.json`, `tokens/dark.tokens.json`, `tokens/density.tokens.json` | The values, in the Design Tokens format | Nothing |
| Extra values | `tokens/extra.css` | 29 values that the format can’t say, and the names that point to them | Nothing |
| Last release | `tokens/released.json` | Names and values, stored after each release | Nothing |
| Build script | `scripts/build-tokens.mjs`, `scripts/tokens.ts` | Checks the format, follows references, refuses a name that comes out twice, writes three files | Style Dictionary |
| Style tokens | `src/system/tokens.css` | As in 1.2.0. Generated | Nothing |
| Names for code | `src/system/tokens.ts` | Color names and values for drawings. Generated | Nothing |
| Compact setting | `src/system/density.css` | Smaller spaces, only when a page asks for them. Generated | Nothing |
| Components | `src/system/` | As in 1.2.0. Some fixed spaces became variables with the same value | Style tokens, Compact setting |
| Pair list | `tokens/pairs.json` | Which colors may meet, for which of the four uses, which parts have to show, and what needs an eye | Nothing |
| Pair math | `src/pairs.ts`, `scripts/check-pairs.mjs`, `test/pairs.test.ts` | The WCAG formula over each pair, in both themes. Works out mixed and half-transparent colors first | Names for code, Pair list |
| Screen check | `e2e/pairs.spec.ts`, `e2e/colors.ts`, `e2e/walk.ts` | Walks through the pages, collects the computed colors and looks them up | Pair math |
| Change report | `scripts/token-changes.mjs` | Added, removed, changed | Style tokens, Last release |
| Site | `src/App.tsx`, `src/look.tsx`, `src/pairs-page.tsx`, `src/main.tsx`, `src/catalog.ts`, `src/demos.tsx`, `index.html` | The examples, the switches for theme and density, and the page of pairs with what it doesn’t say. The apps don’t get it | Components, Compact setting, Pair math |

**The rule that holds it together:** generated files begin with a line that says so, and the check builds them again and compares. Whoever changes them by hand gets a red check.

### How the screen check sees a color

The browser gives the color of a letter, a line or an area, and not what is behind it. So the check goes from each element through everything that it is inside of, up to the page, and works out what the eye gets. Three cases need care:

- **Half-transparent colors.** Each layer is laid over the one below it, and a faded part fades as a whole.
- **Mixed colors.** The list names the mix, the math works it out in the same way as the browser, and the two are compared with room for rounding only.
- **States.** The check points at every control, moves the keyboard to it, and takes the steps of each example. It stops the clock while the AI example is at work.

**Parts that have to show.** Two colors can decorate in one place and carry a meaning in another. So the list names 21 parts whose line, ring or area tells people something. If such a part is on a page and its line isn’t, or has the color of what is around it, that’s a fault. So is a pair that the list allows only as decoration.

**What can’t be measured stops the check**, unless it stands on the list as a question for the eye. That is so for a picture, a color that changes from one end to the other, a filter, something that the browser draws by itself, text or a see-through part inside a drawing, letters with an outline, a shadow or a first letter of their own, and a text that lies over something else.

### What the screen check can’t see

It says nothing about these, so a person has to know about them:

- Something that lies over something else by its position, if it isn’t text. And a text that is covered from above.
- Pages, states and widths that it doesn’t open. It looks at 1280 and 390 px.
- A moment in the middle of a movement.
- Soft shadows, selected text, the blinking line, scroll bars and the dimmed page behind a dialog. The first three are questions on the site.
- What is inside an open list of choices, a closed-off frame or a component with an inside of its own. Of a frame it says only that it’s there.
- A cut-out shape.
- Two names with the same value in both themes, such as `surface-inverse` and `text-primary`. It can’t say which one was meant.
- How thick a line is, and how large a text. It measures color only.
- Colors in the high contrast mode, and in other browsers than Chrome.

## Data flow

```mermaid
flowchart TB
  %% view: data-flow
  accTitle: What travels, and where trust ends
  accDescr: Three trust zones. A pull request brings values and packages from outside. The checks on GitHub build and test them. The published site and the apps get only what passed.
  subgraph change [Trust zone: a pull request]
    values[(Changed values)]
    packages([Packages])
  end
  subgraph checks [Trust zone: checks on GitHub]
    build[Build script]
    pairs[Pair math]
  end
  subgraph out [Trust zone: published]
    site[Library site]
  end
  values -->|F1 token files| build
  packages -->|F2 the build tool| build
  build -->|F3 colors of both themes| pairs
  pairs -->|F4 styles that passed| site
```

| Flow | From, to | What travels | How | About a person? | Crosses a line? |
|---|---|---|---|---|---|
| F1 | Pull request to build script | Token files | Files in the repo | No | Yes |
| F2 | Package registry to build script | Style Dictionary and what it needs, 63 packages in all | Locked versions | No | Yes |
| F3 | Build script to pair math | Colors of both themes | Files | No | No |
| F4 | Checks to the site | Styles, names, the table of pairs | GitHub Pages | No | Yes |

## Main path

```mermaid
sequenceDiagram
  %% view: main-path
  accTitle: A designer changes one color
  accDescr: The designer changes a value in the source. The build writes the styles. The pair math measures every listed pair. The screen check compares the pages with the list. The change report shows old and new. A person approves.
  participant D as Designer
  participant B as Build
  participant P as Pair math
  participant S as Screen check
  D->>B: A darker amber, in one place
  B->>B: Check references, write three files
  B->>P: Colors of both themes
  P-->>D: All listed pairs hold
  B->>S: 20 pages, light and dark
  S-->>D: No pair on a page is missing from the list
  B-->>D: 1 value changed, used by 6 names
  D->>D: Look at the pictures, then approve
```

The numbers are an example. In 1.3.0 itself no value changed (R2). The report lists 11 new ones, all for compact.

## When it fails

```mermaid
sequenceDiagram
  %% view: failure-path
  accTitle: A color is too faint in the dark theme
  accDescr: The new color holds in light and is too faint in dark. The pair math names the pair, the measured value and the limit. The check is red, so nothing gets published.
  participant D as Designer
  participant P as Pair math
  participant G as GitHub
  D->>P: A softer gray for hints
  P->>P: Light 4.9 to 1. Dark 3.8 to 1
  P-->>D: Hint on card, dark: 3.8, needs 4.5
  P-->>G: Red
  Note over G: Nothing is published. The last version stays online
```

The numbers are an example. The same was tried with a real pair: a faint one turned the unit test red, and its name, value and limit were in the message.

There is no states view: a token has no states.

There is no deployment view: everything runs in the checks on GitHub and on GitHub Pages, as in 1.2.0.

## If it had to grow

| Pressure | First change |
|---|---|
| An iPhone or Android app | One more output of the build script, tested in that app |
| A second brand | A second pair of theme files. The pair list stays the same, and is checked for each brand |
| Style Dictionary supports the Resolver module | Themes move from separate files into one resolver file |
