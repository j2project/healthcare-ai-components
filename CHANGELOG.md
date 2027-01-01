# Changelog

Notable changes to Healthcare AI Components. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.3.0] - 2027-01-01

No token changes its name or value. An app that takes this version looks a little different in the places under “Looks different”, on purpose.

### Looks different

- The ring of the open tab and the line in History are darker, so they can be told apart from what is around them. They used to be too faint for a line that carries a meaning.
- Tabs wrap when there is no room. On a phone, some apps get two or three rows where the last tabs used to be out of sight.
- With large text on a phone, the menu at the bottom takes a second row when it needs one. At normal size nothing moves.
- In the high contrast mode of Windows, pressed and blocked buttons have the system’s colors, and a tooltip has an edge.

### Added

- One source for the design values, in `tokens/`, in the Design Tokens format 2025.10. `npm run tokens` builds `tokens.css` from it, with the same names and values as in 1.2.0.
- `tokens.ts`, with the names and values of all colors for drawings in code.
- A list of the color pairs that meet: 123 pairs, each measured in light and dark. 63 have a limit, and 60 are decoration and have none. The unit tests find a pair that is too faint. A browser test finds a pair that isn’t on the list, and one of 21 named parts that is missing or only has a decoration for its colors. Ten things that can’t be measured are listed as questions.
- A page with all pairs, linked from Foundations.
- A compact setting with smaller spaces, in `density.css`. It’s off unless a page asks for it. The site has a switch for it, and one for the theme beside the examples.
- `npm run tokens:changes` lists what was added, removed or changed since the last release.
- `Heading` takes `tabIndex={-1}`, so a new page can put the keyboard on its heading.
- `Shell` takes `dataNote`, for an app in which not everything is made up. `useTheme` can be used outside the header.
- Marks for five new apps.
- An architecture, a threat model, decision records and a list of defects.

### Changed

- `tokens-from-site.mjs` compares the values with the J2Pro site and no longer writes them.
- `.gitignore` and the lint rules leave out the folders and files that a Next.js app builds. The library itself doesn’t use Next.js.
- The GitHub checks use newer versions of four actions.

### Fixed

- The link that skips to the content keeps its color when someone points at it. It was too faint to read.
- With text at 200% on a phone, the app’s name no longer runs behind the header buttons.
- A new page puts the keyboard on its heading, if the app has prepared it. A screen reader then says where the person is.
- A tooltip leaves the control that has the keyboard free, if there is another side for it.
- Opening a tooltip closes the one that was open.
- Every tab can be seen on a small phone, and every item of the menu with text at 200%.
- `.gitignore` covers `.env` and `.env.local`.
- The accessibility test no longer stops on a page that holds a closed-off frame.
- The published site no longer holds a source map.
- The pointer can move onto a tooltip and read it. A tooltip picks a side that covers no other control where there is one, and a click on it closes it.
- Closing a message with the keyboard puts focus back where it was, not at the top of the page. If that place is gone, it goes to the page. A held Enter key can’t press what it lands on.

### Known limits

- The check of color pairs covers this site, in Chrome. An app that puts colors together in a new way isn’t covered. The architecture lists what the check can’t see.
- At 320 px with text at 200%, one long tab can be wider than its strip. The strip can be swiped.
- The high contrast mode was seen in Chrome’s imitation, and not in Windows.
- An independent AI reviewer checked this version. No person with a disability has tried it, and nobody has used it with a screen reader.
- The Reuse page counts the first four prototypes, each at version 1.2.0. The apps that came after them aren’t counted yet.

## [1.2.0] - 2026-12-30

### Added

- `CrashScreen`, for around a whole app. If a screen breaks while it’s being drawn, people get a message and a button instead of an empty page.
- `copyText`, which copies text and says whether it worked.
- A contributing guide, a security policy and a pull request template.

### Changed

- Prettier formats every file, and GitHub checks it.
- The lint rules now use type information, and TypeScript checks optional properties more strictly.
- GitHub measures how much of the shared code the unit tests run. It fails below 70% of the lines or 60% of the branches.
- The GitHub workflow names each action by its exact commit.

### Fixed

- A double-click on Undo takes back one change. The second click used to take back the one before it as well.
- Two newer messages no longer push out one that offers Undo or reports a problem. The same problem is shown once.
- A notification waits while the keyboard is on it, even when the mouse passes over.
- A blocked or pressed button keeps its look when someone points at it.
- A `Button` runs the focus and pointer handlers it’s given, and keeps its own explanation beside another one.
- The scripts stop with a reason instead of writing a wrong or empty file: for a stylesheet without tokens, a missing prototype, or a folder that already exists.
- `sync-system --check` finds files that aren’t part of the system.

### Known limits

- The words in a tooltip can’t be reached with the mouse. It closes when the pointer leaves the button.
- Someone who closes a notification with the keyboard starts again from the top of the page.
- A few parts, such as the theme switch and the footer, are only covered by the browser tests.

## [1.1.1] - 2026-12-28

### Added

- An opening band with eight of the parts’ drawings on wide screens. The band stays neutral, so the parts bring the color.

### Changed

- The Reuse page counts all four prototypes at version 1.1.0.

## [1.1.0] - 2026-12-28

### Added

- An app can write its own line about the data, for work that isn’t about health.
- An app can link to its own case study, or to none.

### Changed

- The Reuse page counts all four prototypes at version 1.0.0. Agent Supervision and Visit Prep still showed their first counts.

### Fixed

- The second half of a double-click no longer presses a `Button` that has just appeared, and no longer closes a `Dialog` that has just opened.
- A screen reader is told when an answer is missing or wrong. The message was shown, but nothing announced it.
- Notifications have an edge, so they stand out from the dark footer at the end of a page.

### Known limits

- The four prototypes keep their copy of version 1.0.0 until their next release.
- Two buttons that take each other’s place still need a different `key`. Without one, React keeps the pressed button and only changes its label.
- Tabs, source marks, badges, sections that open and plain links don’t have the double-click protection.
- Very fast clicks on a button that is replaced after each press count once, until the person pauses.

## [1.0.0] - 2026-12-27

The first release.

### Added

- Components for evidence, uncertainty, AI drafts, reasons, history, notifications, progress and finished work.
- J2Pro design tokens in light and dark, generated from the J2Pro site’s stylesheet.
- A family of 68 icons, and a mark for each prototype.
- Movement rules, with a version for people who ask for less motion.
- A site with live examples, and a Storybook setup.
- Scripts that start a new app, copy the system into it, check the copy and count the reuse.

### Known limits

- Prototypes use these components. A live product doesn’t yet.
- The library isn’t on npm. Each app keeps its own copy, and a script checks that the copies match.
- Automated accessibility checks pass, but nobody has gone through it with a screen reader yet.
- It supports English and left-to-right text only.
