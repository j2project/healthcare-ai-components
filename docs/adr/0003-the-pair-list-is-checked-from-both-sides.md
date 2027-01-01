# 0003: The pair list is checked from both sides

- Status: Accepted
- Date: 2026-12-31
- Decided by: Julian Gutierrez

## Situation
A contrast check over a list proves only that the list is fine. Most lists are incomplete, and nobody knows by how much.

## Options
| Option | What it gives | What it costs |
|---|---|---|
| A list, and a browser check that finds pairs missing from it | The list is complete for every page there is | A new pair needs an entry first. Slower |
| Only a list | Simple | It gets old in silence |
| Only the browser check, as axe does today | No list to look after | It finds faint text, but it doesn’t show which colors are meant to meet, and it doesn’t check lines and symbols |
| Every color with every other | No list | Most pairs never meet, so the result is noise |

## Decision
Both sides. The list is what the design means. The browser is what is there.

**What the first try showed.** We had set 80 pairs as the point where a plain list stops being readable. The browser found 129 in light alone. Most are the same thing in six tones or on four backgrounds. So one line can name several, and 52 lines stand for 123 pairs. The idea of two sides stays. Only the form of the list changed.

## What follows
- The table of pairs is published on the site.
- What can’t be measured is on a list of its own: ten questions for the eye.
- The browser check also fails when a line of the list is used by no page. So old lines don’t pile up.
- It opens 20 pages in two themes. That takes two to three minutes on a quiet laptop, and more than twice as long on a busy one.
- The list also names the parts that have to show. An independent review found that without this, a faint edge of a field passed, because the same color may decorate elsewhere.

## When to look again
When the list grows over 80 lines, or the browser check takes longer than four minutes on a quiet laptop.
