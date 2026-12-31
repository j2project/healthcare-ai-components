# Technical specification: Healthcare AI Components

Version 1.2.0. A component library for prototypes on made-up data. Not for clinical use.

## 1. Purpose and scope

Give healthcare AI screens a shared set of parts with fixed meanings, and show that they hold up across different jobs.

**In scope:** the components, tokens, icons and movement rules, the site, Storybook, and the scripts that connect the apps.

**Out of scope:** an npm package, charts, data grids, right-to-left layouts, and server rendering.

## 2. Requirements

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

## 3. How it’s built

React 19, strict TypeScript and Vite, with plain CSS. The only packages the finished app needs are `react` and `react-dom`.

```mermaid
flowchart LR
  T[J2Pro site styles] -->|tokens-from-site| K[tokens.css]
  K --> S[src/system]
  S --> D[Live examples]
  D --> W[Site]
  D --> B[Storybook]
  S -->|sync-system| A[Four apps, each with a checked copy]
  A -->|count-reuse| W
```

| File | Job |
|---|---|
| `src/system/tokens.css` | Colors, type and spacing. Generated, so don’t edit it by hand |
| `src/system/system.css` | Component styles. Uses tokens only |
| `src/system/components.tsx` | Evidence, decisions, fields and dialogs |
| `src/system/motion.tsx` | Screen changes, AI steps, notifications and finish |
| `src/system/shell.tsx` | Header, footer, theme and about |
| `src/system/icons.tsx`, `marks.ts` | Icons and app marks |
| `src/system/crash.tsx`, `clipboard.ts` | The message for a broken page, and copying text |
| `src/catalog.ts`, `src/demos.tsx` | The advice and live examples, shared by the site and Storybook |
| `scripts/` | Start an app, copy the system, make icons, count reuse |

The styles use tokens only, so a color changes in one place.

## 4. State

Components hold only the state they need, such as an open dialog or a half-written reason. Apps keep their own decisions. Notifications and spoken messages each have one place in the page, so they never talk over each other. The library also remembers what the last first click landed on, which is how it recognizes the second half of a double-click.

## 5. Data

The theme is saved in the browser. The library sends nothing over a network, and its fonts are in the repo.

## 6. Accessibility

- Dialogs and tooltips use the browser’s own features, so focus and Escape behave as people expect.
- The page has one polite message area for screen readers. An error in a field announces itself, because messages outside an open dialog can go unheard.
- When a decision removes the button that was pressed, focus moves to the nearest card or message. It never lands on another button, so holding Enter can’t approve two things.
- Targets are at least 44 px. Badges that open an explanation are 32 px, and source marks inside a sentence are 28 px.
- High-contrast mode keeps borders where color carried the shape.

Still to do: a full pass with a screen reader, and a test with people who use assistive technology.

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
| Layout | Playwright | Five widths: no sideways scroll, no clipped text, full-size targets |

GitHub runs the same checks on every pull request and every change to `main`, and publishes the demo only if they pass.

## 9. What a real version would need

- A published package with a version policy, so apps can upgrade without copying files.
- Tests with people who use screen readers, magnifiers and speech input.
- Visual comparison tests, so a style change can’t slip through.
- A way for other teams to ask for changes and see what was decided.
