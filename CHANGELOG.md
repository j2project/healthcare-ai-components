# Changelog

Notable changes to Healthcare AI Components. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Fixed

- The pointer can move onto a tooltip and read it. A tooltip picks a side that covers no other control where there is one, and a click on it closes it.
- Closing a message with the keyboard puts focus back where it was, not at the top of the page. A held Enter key can’t press what it lands on.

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
