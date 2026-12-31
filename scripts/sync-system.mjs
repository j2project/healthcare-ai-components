// Copies the system and the shared tooling into an app repo, and records what was copied.
//   node scripts/sync-system.mjs ../care-handoff        copy
//   node scripts/sync-system.mjs ../care-handoff --check  fail if the copy was edited or is out of date
// The apps keep their own copy so each repo runs alone. This file is what keeps five copies one system.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const app = path.resolve(process.argv[2] ?? '');
const check = process.argv.includes('--check');
const version = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
const SHARED = [
  'tsconfig.json',
  '.prettierrc.json',
  '.editorconfig',
  '.nvmrc',
  '.github/pull_request_template.md',
  'SECURITY.md',
  'eslint.config.js',
  'e2e/quality.spec.ts',
  '.github/workflows/check.yml',
  '.gitignore',
  '.gitattributes',
  'LICENSE',
];

const files = fs
  .readdirSync(path.join(root, 'src/system'), { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile())
  .map((e) => path.relative(root, path.join(e.parentPath, e.name)).replaceAll('\\', '/'));
const hash = (f) =>
  crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0, 16);
const wrong = [];
const lock = {};
for (const f of [...files, ...SHARED]) {
  const to = path.join(app, f);
  lock[f] = hash(path.join(root, f));
  if (check) {
    if (!fs.existsSync(to) || hash(to) !== lock[f]) wrong.push(f);
    continue;
  }
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(path.join(root, f), to);
}
if (check) {
  const own = path.join(app, 'src/system');
  if (fs.existsSync(own))
    for (const e of fs.readdirSync(own, { recursive: true, withFileTypes: true })) {
      const f = path.relative(app, path.join(e.parentPath, e.name)).replaceAll('\\', '/');
      if (e.isFile() && f !== 'src/system/SYSTEM.json' && !(f in lock))
        wrong.push(`${f} (not part of the system)`);
    }
  if (wrong.length) {
    console.error(`Different from the system: ${wrong.join(', ')}`);
    process.exit(1);
  }
  console.log(`${path.basename(app)}: ${files.length} system files match version ${version}`);
} else {
  fs.writeFileSync(
    path.join(app, 'src/system/SYSTEM.json'),
    `${JSON.stringify({ from: 'https://github.com/j2project/healthcare-ai-components', version, files: lock }, null, 2)}\n`,
  );
  console.log(`${path.basename(app)}: copied ${files.length} system files, version ${version}`);
}
