// Compares the library's tokens with the J2Pro site's stylesheet, and reports what differs.
//   node scripts/tokens-from-site.mjs <path to site.css>
// The library holds the source. A difference can be right, so this reports and never fails or writes.
import fs from 'node:fs';
import path from 'node:path';
import { changes, readValues } from './tokens.ts';

const src = process.argv[2];
if (!src) throw new Error('Give the path to site.css');
const css = fs.readFileSync(src, 'utf8');
const start = css.indexOf('@layer tokens{');
const end = css.indexOf('@layer reset{*');
const dark = css.match(/\[data-theme="dark"\]\{[^}]*\}/)?.[0];
if (start < 0 || end < start || !dark)
  throw new Error('This stylesheet has no J2Pro tokens. Nothing was compared.');

// On the site, dark also comes from the device. That block repeats the one for the dark theme.
const light = [...css.slice(start, end).matchAll(/:root\{[^}]*\}/g)].map((m) => m[0]).join('\n');
// There, the last value in a block has no semicolon, and half-transparent colors have the shorter name.
const text = `${light}\n${dark}`
  .replaceAll(/;?\}/g, ';}')
  .replaceAll(/\brgb\((?=\d+,\d+,\d+,)/g, 'rgba(');
const site = readValues(text);
const root = path.resolve(import.meta.dirname, '..');
const ours = readValues(fs.readFileSync(path.join(root, 'src/system/tokens.css'), 'utf8'));
const lines = changes(site, ours);
console.log(
  lines.length === 0
    ? 'The site and the library have the same names and values.'
    : [`From the site to the library, ${lines.length} differences:`, ...lines].join('\n'),
);
