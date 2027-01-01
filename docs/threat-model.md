# Threat model: Healthcare AI Components 1.3.0

Status: built, version 1.3.0. January 1, 2027. Scope: the way from a token to the published styles. No personal data anywhere. This is not a claim of security, compliance or certification.

## What needs protecting

1. Readable text in every app that copies these styles.
2. The build: whoever changes it changes what gets published.

## Threats

“How bad, how likely” is a judgment, not a measurement.

| ID | Flow | What could go wrong | Kind | How bad, how likely | Control | Tested by | What remains |
|---|---|---|---|---|---|---|---|
| T1 | F1 | A change makes a warning hard to read, and nobody notices | Tampering | High, likely | Each pair is measured in both themes | R7 | Pairs that can’t be measured need an eye |
| T2 | F1 | A pair is used on a screen and isn’t on the list, or a line with a meaning gets a color that only decorates | A gap nobody sees | High, likely | The screens are compared with the list. 21 parts have to show, and need a pair with a limit | R8, R9 | States that no page shows, colors that an app puts together by itself, other browsers than Chrome, and the [list of what the check can’t see](architecture.md#what-the-screen-check-cant-see) |
| T3 | F1 | Somebody lowers the limit instead of repairing the color | Tampering | Medium, possible | Limits belong to a use, not to a pair. The four limits stand in a test, so a changed one turns it red. Each decoration needs a reason, and the site shows it | R6 | A reviewer who approves without reading. Or somebody who calls a line “decoration” that has a meaning. The parts that have to show stand in a test, so taking one off the list turns it red |
| T4 | F2 | The build tool or something it needs is changed by an attacker | Tampering | High, unlikely | Locked versions, updates by pull request, a comparison with the stored files | R2, R3 | A bad update that only acts elsewhere |
| T5 | F4 | An app takes the new copy and something moves | Tampering | Medium, possible | Values stay the same, density is off by default and in a file of its own, and one app was checked in full | R2, R12 | The other apps, until each runs its own check |

## Did we do a good enough job?

For the colors of the library’s own pages, mostly. Here is what was tried, and what wasn’t.

**Tried.** A faint pair was put on the list, a real style was changed so that a screen showed a pair from outside the list, and a color was made lighter in the source. Each one turned a check red. 26 planted faults for the screen check and 13 things it can’t measure stay in the tests, so the check itself is checked. T2 was the one that surprised us: the link that skips to the content had a contrast of 2.3 to 1 while the mouse pointed at it. It had been there since 1.0, and no test had seen it ([D1](defects.md)).

**What a review found.** An independent AI reviewer planted faults of its own, and two went through: a faint edge of a field, and a field whose edge had the color of its background ([D13](defects.md)). It also found kinds of drawing that the check passed over in silence ([D14](defects.md)). Both are repaired, and each planted fault is now a test.

**Not tried.** A harmful update of the build tool (T4): the comparison with the stored files would show a changed style, and nothing here would show more. And only Visit Prep was checked in full with the new copy (T5). Of four more, only the start page was looked at. The other apps run their own checks when they move.

**Weakest point.** 60 of the 123 pairs are called decoration, and that is a judgment. The review disagreed with two of them, the open tab and the line in History, and both now have a limit. The reasons are on the site, so that anybody can disagree. The edge of a source mark, between 2.1 and 2.9 to 1, is the one to look at first.

Do it again when the library becomes a package that others install, or when an app wants the pair check for itself.
