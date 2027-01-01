# 0001: The library holds the source for the values

- Status: Accepted
- Date: 2026-12-31
- Decided by: Julian Gutierrez

## Situation
Today a script copies the values out of the J2Pro website’s stylesheet. A standard source needs a home.

## Options
| Option | What it gives | What it costs |
|---|---|---|
| The library holds the source. A script compares it with the website | One place that tools can read. The website stays as it is | Two places with the same values. Somebody has to act on a difference |
| The website stays the source, and the standard file is made from it | Nothing changes for the website | The standard file is a copy, so it isn’t the source it says it is |
| The library feeds the website too | One source for everything | Changes a live site that works. A project of its own |

## Decision
The library holds the source. The comparison reports and doesn’t fail, because a difference can be right.

## What follows
- `tokens-from-site.mjs` became the script that compares. On December 31, 2026, it found the same names and values in both places.
- A new color for both has to be entered twice.

## When to look again
When the comparison shows a difference for the third time.
