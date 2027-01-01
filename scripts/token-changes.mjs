// Shows which tokens were added, removed or changed since the last release.
//   node scripts/token-changes.mjs
//   node scripts/token-changes.mjs --store   after a release: remember today's names and values for the next one
import fs from 'node:fs';
import path from 'node:path';
import { buildTokens, changes, readValues } from './tokens.ts';

const root = path.resolve(import.meta.dirname, '..');
const stored = path.join(root, 'tokens/released.json');
const files = await buildTokens(path.join(root, 'tokens'));
const now = readValues(files['src/system/tokens.css'] + files['src/system/density.css']);

if (process.argv.includes('--store')) {
  const { version } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  fs.writeFileSync(stored, `${JSON.stringify({ version, ...now }, null, 2)}\n`);
  console.log(`Stored as version ${version}`);
} else {
  const last = JSON.parse(fs.readFileSync(stored, 'utf8'));
  const lines = changes(last, now);
  console.log([`Since ${last.version}: ${lines.length} changes`, ...lines].join('\n'));
}
