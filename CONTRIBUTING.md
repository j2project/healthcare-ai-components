# Contributing

## Set up

You need Node 22 or newer. `.nvmrc` names the version the checks use.

```console
npm install
npm run dev
npm run check
```

`npm run check` runs what GitHub runs: formatting, types, lint, unit tests with coverage, the build and the browser tests. The browser tests use the Chrome on your computer.

## Before you change a part

- **A meaning is a promise.** Teal is evidence, a dashed line is an AI draft, and a bounce is news. [Design decisions](docs/design-decisions.md) says why. If a color or shape means something new, that is a new major version.
- **Each app carries a copy of `src/system`.** Change the part here and never in a copy. After a release, `node scripts/sync-system.mjs ../the-app` brings it over.
- `index.html`, the files in `public`, `src/reuse.json` and three files in `src/system` (`tokens.css`, `tokens.ts`, `density.css`) are made by scripts. Change the source or the script instead.

## Changing a color or a space

You need Node 22.18 or newer for these scripts.

1. Change the value in `tokens/`. What the format can’t say, such as `clamp()`, is in `tokens/extra.css`.
2. Run `npm run tokens`, then `npm run pairs`. If a pair is too faint, change the color and not the limit.
3. Run `npm run tokens:changes` and put its answer into the pull request.
4. `node scripts/tokens-from-site.mjs <stylesheet>` shows where the J2Pro site has another value. A difference can be right.

**Two colors that haven’t met before** need a line in `tokens/pairs.json`: what is in front, what is behind, where, and for what use. The browser test names the pair it misses. Call it decoration only if nothing is lost when nobody sees it, and say why. If it can’t be measured, add a question to `byEye`.

**A part whose line, ring or area tells people something** also goes into `mustShow`, with its selector. Then it needs a pair with a limit, and the test fails when it’s gone.

After a release, `node scripts/token-changes.mjs --store` keeps its values for the next comparison. The test for R2 compares with 1.2.0 only, so it goes away with the first value that changes on purpose.

## Pull requests

- One purpose for each. Formatting never travels with a change in behavior.
- A fault that is fixed has a test that fails without the fix.
- An exception to a lint rule names one rule, sits on one line and says why.
- Use made-up people and records only.
