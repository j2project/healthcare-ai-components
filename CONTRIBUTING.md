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
- **Four apps carry a copy of `src/system`.** Change the part here and never in a copy. After a release, `node scripts/sync-system.mjs ../the-app` brings it over.
- `index.html`, the files in `public`, `src/reuse.json` and `src/system/tokens.css` are made by scripts. Change the script instead.

## Pull requests

- One purpose for each. Formatting never travels with a change in behavior.
- A fault that is fixed has a test that fails without the fix.
- An exception to a lint rule names one rule, sits on one line and says why.
- Use made-up people and records only.
