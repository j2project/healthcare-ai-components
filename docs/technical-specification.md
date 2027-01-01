# Technical specification: Healthcare AI Components

Version 1.3.0. A component library for prototypes on made-up data. Not for clinical use.

Status: built, version 1.3.0. January 1, 2027.

How the parts fit together is in the [architecture](architecture.md), and what can go wrong is in the [threat model](threat-model.md).

## 1. Purpose and scope

Give healthcare AI screens a shared set of parts with fixed meanings, and show that they hold up across different jobs.

Version 1.3.0 gives the design values one source, proves that colors that meet are readable together, and lets people on the library’s site choose how dense it is. For an app that takes the new copy, no value changes. The ring of the open tab and the line in History are darker, and tabs wrap on a phone instead of running out of sight.

**In scope:** the components, tokens, icons and movement rules, the site, Storybook, the token source, the checked list of color pairs, and the scripts that connect the apps.

**Out of scope:** an npm package, charts, data grids, right-to-left layouts, server rendering, a second brand, files for iPhone or Android, and a Tailwind theme.

## 2. Requirements

### The components

| ID | The components must | Checked by |
|---|---|---|
| L1 | Explain every button before it’s pressed | Type, unit and browser tests |
| L2 | Keep a blocked button reachable, and say why it’s blocked | Unit test |
| L3 | Never rely on color alone | Unit tests |
| L4 | Say in words whether a person has checked a draft | Unit test |
| L5 | Remove a plain notification after six seconds, and wait while someone points at it or has the keyboard on it | Unit tests with a fake clock |
| L6 | Keep a notification that offers Undo or reports a problem until someone answers it or starts over, or a newer Undo replaces it | Unit tests |
| L7 | Bounce only for news | Browser test |
| L8 | Skip staged waits for people who ask for less motion | Unit test |
| L9 | Return focus when a dialog closes | Browser tests, here and in the apps |
| L10 | Meet WCAG 2.2 AA in automated checks on every component page | Browser tests with axe |
| L11 | Keep a person’s place when a decision removes the button they pressed | Browser tests in the apps |
| L12 | On a button or in a dialog, ignore the second half of a double-click that began on something else | Unit and browser tests |
| L13 | Keep a notification’s edge at a contrast of 3 to 1 or more against the footer, in light and dark | Browser tests |
| L14 | Let an app choose its data notice and its case study link | Unit test |
| L15 | Announce an error when it appears, and connect it to its field | Unit test |
| L16 | Take back one change for each Undo, also after a double-click | Unit test |
| L17 | Show a message and a way out when a screen breaks | Unit test |
| L18 | Say whether copying worked | Unit test |
| L19 | Keep a blocked button’s look when someone points at it | Browser test |
| L20 | Put the keyboard on a new page’s heading if the app has prepared it, and on the page if not | Unit and browser tests |
| L21 | Keep the app’s name and the two header buttons apart with text at 200% | Browser test at 320 and 390 px |
| L22 | Keep every tab on the screen at 320 px, and every item of the menu at the bottom of a phone also with text at 200% | Browser tests at 320 and 390 px |
| L23 | Show one tooltip at a time | Unit and browser tests |
| L24 | In the high contrast mode of Windows, make a pressed and a blocked button look different from a normal one | Browser test in Chrome’s imitation of that mode |

### The design values, new in 1.3.0

| ID | The library must | Checked by |
|---|---|---|
| R1 | Keep each design value that has a name in one place: `tokens/*.tokens.json`, or `tokens/extra.css` for what the format can’t say. Stop when two places give the same name | Unit tests: no color by hand in a style, and no name in two places, also when two paths become the same name |
| R2 | Produce a `tokens.css` in which every name and value is the same as in 1.2.0. A name that points to another name still does. This test belongs to release 1.3.0. After it, the change report takes over (R13) | Unit test against the names and values of 1.2.0 |
| R3 | Give the same files for the same source, to the letter, and the same as the three generated files in the repo | Unit test that builds twice and compares all three times |
| R4 | Stop with the name of the token when a reference points nowhere or in a circle | Unit tests with two broken sources |
| R5 | Accept only the types and units of the format in the token files, also inside a shadow. Say so when a file uses a part of the format that this library doesn’t use, such as `$deprecated` or `$extensions`. Copy `extra.css` as it is | Unit tests against the format’s rules |
| R6 | List each pair of colors with one of four uses: text (4.5 to 1), large text (3 to 1), line or symbol that carries meaning (3 to 1), decoration (no limit, but listed with a reason). A pair can name a mix, such as 84% of one token and 16% of another, and the check works it out | Unit tests for the four limits and for the list |
| R7 | Fail when a listed pair is below its limit in light or dark, and name the pair, the measured value and the limit | Unit tests, two with a planted faint pair |
| R8 | Fail when a screen uses a pair that isn’t on the list, and when a line of the list isn’t used in both themes. Fail when a part whose line, ring or area tells something is missing, or has only a decoration for its colors: 21 such parts are named in the list. The colors that the browser has computed are compared, also the mixed and the half-transparent ones | Browser test over 20 pages in light and dark, and 26 planted faults. Unit tests |
| R9 | Name what it can’t measure, such as text on a picture, and ask for a look by eye | Browser test with 13 planted cases. What it can’t even notice is listed in the [architecture](architecture.md#what-the-screen-check-cant-see) |
| R10 | Offer comfortable and compact beside light and dark, remember the choice, and set it before the page is first drawn | Browser tests |
| R11 | Keep every target at 44 px or more in the compact setting, with the exceptions of 1.2.0 | Browser test at five widths, unit test |
| R12 | Work the same as 1.2.0 for an app that sets no density | Unit test, and a full check of Visit Prep with a copy of 1.3.0 at the release |
| R13 | Show which tokens were added, removed or changed since the last release, with old and new value | Unit tests of `scripts/token-changes.mjs` |
| R14 | Say on the site how many pairs were measured, how many of them have a limit, and that this isn’t a statement about the whole page | Browser test |
| R15 | Run every new check inside the commands that exist. The file with the GitHub checks is copied into the apps, and stays as it is | By eye at the release: `check.yml` is compared with the one on `main`. No test does this |

## 3. How it’s built

React 19, strict TypeScript and Vite, with plain CSS. The only packages the finished app needs are `react` and `react-dom`. The [architecture](architecture.md) shows how the parts depend on each other.

| File | Job |
|---|---|
| `tokens/` | The source of every design value, the list of color pairs, and the values of the last release |
| `src/system/tokens.css` | Colors, type and spacing. Generated, so don’t edit it by hand |
| `src/system/tokens.ts` | The same colors with names, for drawings in code. Generated |
| `src/system/density.css` | The smaller spaces of the compact setting. Generated, and only there for a page that asks |
| `src/system/system.css` | Component styles. Every color is a token. Many sizes and times stand here as they are |
| `src/system/components.tsx` | Evidence, decisions, fields and dialogs |
| `src/system/motion.tsx` | Screen changes, AI steps, notifications and finish |
| `src/system/shell.tsx` | Header, footer, theme and about |
| `src/system/icons.tsx`, `marks.ts` | Icons and app marks |
| `src/system/crash.tsx`, `clipboard.ts` | The message for a broken page, and copying text |
| `src/catalog.ts`, `src/demos.tsx` | The advice and live examples, shared by the site and Storybook |
| `src/pairs.ts` | The limits, the math for contrast and mixed colors, and the reading of the list |
| `src/look.tsx`, `src/pairs-page.tsx` | The switches for theme and density, and the page with the pairs. Only for the library’s site |
| `scripts/tokens.ts`, `build-tokens.mjs`, `token-changes.mjs`, `check-pairs.mjs`, `tokens-from-site.mjs` | Build the tokens, report changes, measure the pairs, compare with the website |
| The other `scripts/` | Start an app, copy the system, make icons, count reuse |

The styles take every color from a token, so a color changes in one place. Sizes and times that only one part needs stand in the styles.

### The source

```json
{
  "p": {
    "teal": {
      "700": { "$type": "color", "$value": { "colorSpace": "srgb", "components": [0.0588, 0.4275, 0.3843], "hex": "#0f6d62" } }
    }
  }
}
```

The place in the file is the name in the styles: `p.teal.700` becomes `--p-teal-700`. So a name has to be right in one place only.

| File | Holds |
|---|---|
| `tokens/base.tokens.json` | Raw values, and the type of each meaning |
| `tokens/parts.tokens.json` | Values of single parts, such as the colors and corners of a button |
| `tokens/light.tokens.json`, `dark.tokens.json` | What each name means in that theme |
| `tokens/density.tokens.json` | The few spaces that differ in compact |
| `tokens/extra.css` | 29 values that the format can’t say, and 30 names that point to them. Kept by hand |
| `tokens/pairs.json` | Which colors may stand on which, for what, and what needs an eye |
| `tokens/released.json` | All names and values of the last release, to compare with |

**The format** is that of the Design Tokens Community Group, version 2025.10. **What it can’t say:** sizes may only be in `px` or `rem`, and a curve has four numbers. The library has 29 values outside that: sizes that grow with the screen (`clamp`, `min`), sizes in `em` and `ch`, one spring curve (`linear`), pictures of symbols inside the styles, and the `color-scheme` of each theme. They stand in `extra.css` as they are. A plain replacement in the token file would be a second value for the same thing, and somebody would use it.

**Themes.** The format has its own document for themes, the Resolver module. Style Dictionary says that its support for 2025.10 isn’t complete. So each theme is a file of its own for now.

### The list of pairs

The screens have far more pairs than we expected, because a badge comes in six tones and text stands on four backgrounds. So one line of the list can stand for several pairs: **52 lines name 123 pairs**, and each is measured in light and dark. 32 are text, 31 are lines or symbols with a meaning, and 60 are decoration. No pair is used as large text only, so those are held to the stricter limit.

**Two soft lines**, around cards and around choices and header buttons, have a contrast between 1.1 and 2.1 to 1. They only decorate, and the same information is there in another way. The list says so, with the reason, and doesn’t hide them.

**The same color can decorate in one place and carry a meaning in another.** So the list also names 21 parts that have to show, such as the edge of a field, the two edges of a draft, the ring around what has the keyboard, the open tab and the line in History. For these, a decoration is no excuse.

**One line is used by no page of the site:** the red button that only apps have. It is measured, and the browser check knows that it can’t see it.

## 4. State

Components hold only the state they need, such as an open dialog or a half-written reason. Apps keep their own decisions. Notifications and spoken messages each have one place in the page, so they never talk over each other. The library also remembers what the last first click landed on, which is how it recognizes the second half of a double-click.

## 5. Data

The theme is saved in the browser. On the library’s site the density is too. The library sends nothing over a network, and its fonts are in the repo.

## 6. Accessibility

- Dialogs and tooltips use the browser’s own features, so focus and Escape behave as people expect.
- The page has one polite message area for screen readers. An error in a field announces itself, because messages outside an open dialog can go unheard.
- When a decision removes the button that was pressed, focus moves to the nearest card or message. It never lands on another button, so holding Enter can’t approve two things.
- Targets are at least 44 px. Badges that open an explanation are 32 px, and source marks inside a sentence are 28 px.
- High-contrast mode keeps borders where color carried the shape. A pressed button takes the system’s color for what is selected, and a blocked one the color for what can’t be used. This was seen in Chrome’s imitation of the mode, and not in Windows.
- Each pair of colors that is text or carries a meaning has a limit, in light and dark: 63 of 123. The other 60 are decoration, each with its reason. Ten things can’t be calculated, such as soft shadows and the edge of a tooltip over a page. They stand on the site as questions.
- Compact changes spaces only. Targets and text keep their size.

Still to do: a full pass with a screen reader, and a test with people who use assistive technology. An independent AI reviewer checked this version. That doesn’t replace either.

## 7. Interaction

| Moment | What happens |
|---|---|
| A new screen or panel | It glides in, in about a quarter of a second |
| A notification | It bounces in at the bottom. It leaves after six seconds, unless it offers Undo or reports a problem |
| The AI is working | Each step is named. There’s never a bare spinner |
| A job is finished | A check draws itself, then a recap says what was decided and what comes next |
| First load on a slow connection | The app’s mark appears after 0.4 seconds |
| The person asks for less motion | The content is the same, with no movement and no staged wait |

## 8. Tests

| Layer | Tool | Covers |
|---|---|---|
| Components | Vitest | Behavior, wording and timing, with a fake clock. Coverage of `src/system` has a minimum |
| Whole tasks | Playwright | The main path, keyboard use, focus and page titles |
| Accessibility | Playwright with axe | Each view in light and dark, on a phone and a laptop |
| Building the tokens | Vitest | R1 to R5, R11 to R13 |
| Color pairs | Vitest for the math, Playwright for what is on the screens | R6 to R9 |
| Switches and the page of pairs | Playwright | R10, R11, R14 |
| One app | The full check of Visit Prep with a copy of 1.3.0, by hand at the release. Compared with 1.2.0, 12 of its 48 pictures were different: 10 at the open tab, and 2 by a few pixels that also change between two runs of the same version | R12 |
| Layout | Playwright | Five widths: no sideways scroll, no clipped text, full-size targets. Tabs and menu in reach, and the high contrast mode: L22, L24 |

GitHub runs the same checks on every pull request and every change to `main`, and publishes the demo only if they pass.

### What was tried first

1. **Can today’s values make the trip?** `tokens.css` of 1.2.0 was read into the format and built back. No name and no value was different. 29 values can’t be said in the format, which is why `extra.css` exists.
2. **How many pairs are there?** More than the 80 we had set as a limit for a plain list. So the list got the shape above.

## 9. What a real version would need

- A published package with a version policy, so apps can upgrade without copying files.
- Tests with people who use screen readers, magnifiers and speech input.
- A second product or a second tool that reads the token source. Until then the standard format is preparation.
- Somebody who decides about a new token, and a time in which an old one goes away.
- Visual comparison tests, so a style change can’t slip through.
- A way for other teams to ask for changes and see what was decided.
