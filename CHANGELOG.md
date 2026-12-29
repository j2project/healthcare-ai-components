# Changelog

Notable changes to Healthcare AI Components. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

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
