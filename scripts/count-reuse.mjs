// Counts which shared parts each app really uses, and how much code each app adds.
// Writes src/reuse.json, which the site shows. Run it from this folder with the apps beside it:
//   node scripts/count-reuse.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const APPS = ['care-handoff', 'claim-review-workbench', 'agent-supervision-console', 'visit-prep'];
const code = (dir) =>
  fs
    .readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && /\.(tsx?|css)$/.test(e.name))
    .map((e) => path.join(e.parentPath, e.name))
    .sort();
const lines = (files) =>
  files.reduce(
    (n, f) =>
      n +
      fs
        .readFileSync(f, 'utf8')
        .split('\n')
        .filter((l) => l.trim()).length,
    0,
  );

// The generated files hold design values, and no code of the system.
const system = code(path.join(root, 'src/system')).filter(
  (f) => !/(?:tokens\.(?:css|ts)|density\.css)$/.test(f),
);
// Components and hooks are the reusable parts. Types, constants and small helpers are left out of the count.
const HELPERS = new Set([
  'useTip',
  'useAnnounce',
  'Announcer',
  'Notifications',
  'Shell',
  'BrandMark',
  'Icon',
  'TabPanel',
]);
const parts = new Set(
  system
    .flatMap((f) =>
      [
        ...fs.readFileSync(f, 'utf8').matchAll(/^export (?:function|const) ((?:use)?[A-Z]\w*)/gm),
      ].map((m) => m[1]),
    )
    .filter((n) => !/^[A-Z_]+$/.test(n) && !HELPERS.has(n)),
);

const apps = {};
for (const slug of APPS) {
  const src = path.join(root, '..', slug, 'src');
  if (!fs.existsSync(path.join(src, 'App.tsx')))
    throw new Error(`${slug} isn't beside this folder. The site would show one prototype less.`);
  const own = code(src).filter((f) => !f.includes(`${path.sep}system${path.sep}`));
  const text = own.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  const used = [...parts].filter((p) => new RegExp(`<${p}\\b|\\b${p}[(<]`).test(text)).sort();
  const icons = new Set(
    [...text.matchAll(/icon(?:=|: )["']([a-zA-Z]+)["']|<Icon\s+name="([a-zA-Z]+)"/g)].map(
      (m) => m[1] ?? m[2],
    ),
  );
  const added = [...text.matchAll(/^(?:export )?function ([A-Z]\w*)/gm)].map((m) => m[1]);
  apps[slug] = { used, icons: icons.size, ownComponents: added.length, ownLines: lines(own) };
}
const out = { sharedParts: parts.size, sharedLines: lines(system), apps };
fs.writeFileSync(path.join(root, 'src/reuse.json'), `${JSON.stringify(out, null, 2)}\n`);
console.log(`Shared: ${out.sharedParts} parts, ${out.sharedLines} lines`);
for (const [k, v] of Object.entries(apps))
  console.log(
    `${k}: uses ${v.used.length} parts and ${v.icons} icons, adds ${v.ownComponents} components and ${v.ownLines} lines`,
  );
