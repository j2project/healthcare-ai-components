# Defects

What was wrong while version 1.3.0 was built, how it was found, and the test that would catch it now. A defect is listed when it was in code that already passed its tests, or when a check stopped it. Some are older than 1.3.0, and the new checks found them.

**Open:**

- On a phone of 320 px with text at 200%, the third item of the navigation at the bottom is past the edge of the screen. The keyboard still reaches it. Older than 1.3.0. Medium.
- In the high contrast mode of Windows, a pressed button in an app looks like one that isn’t pressed. On this site the switches for theme and density are fixed. Medium.

| # | What was wrong | Found by | How bad | Fix | Test that catches it now |
|---|---|---|---|---|---|
| D1 | The link that skips to the content was too faint while the mouse pointed at it: 2.3 to 1 in light, 1.9 in dark. Since 1.0 | A browser test, the first run of R8 | Serious | It keeps its color | `R8 no page paints a pair that isn’t on the list` in `e2e/pairs.spec.ts` |
| D2 | With text at 200% on a phone, the app’s name ran behind the two header buttons. Older than 1.3.0 | Building an app with it | Medium | The header gets a second line when the room runs out | `e2e/header.spec.ts` |
| D3 | A new page put the keyboard on the whole page, so a screen reader didn’t say where the person was | Building an app with it | Medium | It goes to the heading, if the app has prepared it | `going to another page` in `test/faults.test.tsx` and `e2e/flow.spec.ts` |
| D4 | The foot of every page said that all data is made up. An app in which people open their own file couldn’t change that | Building an app with it | Medium | `Shell` takes the app’s own words | `the foot of the page` in `test/faults.test.tsx` |
| D5 | A tooltip could cover the control that has the keyboard | Building an app with it | Medium | It picks another side if one is free, and then covers another control first | `a tooltip with no free side` in `test/faults.test.tsx` |
| D6 | At 320 px, three long tabs pushed a page 75 px sideways. Older than 1.3.0 | A browser test, the first run of R11 | Medium | The tabs wrap on this site | `R11 in compact, every target keeps its size` in `e2e/density.spec.ts` |
| D7 | The first list of pairs had no line for the icon on a blocked button. It only shows while the AI example is at work | A browser test, when that state was added to it | Small | The pairs are on the list, and the test visits that state | `R8 no page paints a pair that isn’t on the list` in `e2e/pairs.spec.ts` |
| D8 | Two token files used the same group name with different types, and only one of them can count | The token build, which stopped | Small | Each name has its own type | `R1 stops when two token files hold the same name` in `test/tokens.test.ts` |
| D9 | One letter at the foot of each page in an app moved by part of a pixel | Comparing pictures of an app before and after | Small | The sentence is one piece of text again | None. The pictures are compared by hand at a release |
| D10 | With text at 200%, a switch and the longest names of pairs ran past the edge of a phone | Looking at the pictures | Small | They wrap | `with text at 200%, the switches and the pairs fit on a phone` in `e2e/density.spec.ts` |
| D11 | `.gitignore` didn’t cover `.env` and `.env.local` | Building an app with it | Medium | Both are on the list, and `.env.example` isn’t | `what stays out of a repo` in `test/faults.test.tsx` |
| D12 | The test for accessibility stopped with an error on a page that holds a closed-off frame | Building an app with it | Small | It sets the theme only in the page itself | `A page with a sandboxed frame` in `e2e/views.ts` |
