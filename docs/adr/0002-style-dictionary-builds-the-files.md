# 0002: Style Dictionary builds the files

- Status: Accepted
- Date: 2026-12-31
- Decided by: Julian Gutierrez

## Situation
Something has to follow references and write the files. For one web library, one CSS file is enough, so this step needs a good reason.

## Options
| Option | What it gives | What it costs |
|---|---|---|
| Style Dictionary 5.8 | Known in design system teams. Follows references and finds broken ones. A second output is a few lines | A build dependency. Its support for the 2025.10 format isn’t complete, so colors need code of our own |
| Our own script, about 120 lines | No dependency, exactly our form | References, circles and errors are ours to get right |
| Keep `tokens.css` as the source and add only the pair check | The least work. Most of the benefit for readers | No source that design tools can read |

## Decision
Style Dictionary, only while building. The honest reason is the second output and the standard format. If the first try shows that more of our own code is needed than it saves, the second option wins.

**What the first try showed.** All values of 1.2.0 went through it and came back unchanged. By itself it wrote sizes, and it couldn’t write a duration in the 2025.10 format. Colors, curves, fonts and shadows came out in another form than before, so each type has a few lines of our own. About 35 lines exist only because of Style Dictionary. In return it joins the files, follows references, finds broken and circular ones, and keeps a name that points to another name. That is more than it costs, so it stays.

## What follows
- Our own parts are tested: checking the format, writing each type of value, and copying `extra.css`.
- 63 packages more in the lock file, all only for building. They are the price, and threat T4 is about them.
- It notices when two token files hold the same path, and stops. It doesn’t notice when two paths become the same name in the styles, or when a shadow takes its color from a size. Our own code checks both.
- The finished library still needs only React.

## When to look again
When Style Dictionary says that it supports 2025.10.
