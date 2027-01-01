// Builds the three generated files from tokens/.
//   node scripts/build-tokens.mjs
import fs from 'node:fs';
import path from 'node:path';
import { buildTokens } from './tokens.ts';

const root = path.resolve(import.meta.dirname, '..');
const start = Date.now();
const files = await buildTokens(path.join(root, 'tokens'));
for (const [file, text] of Object.entries(files)) fs.writeFileSync(path.join(root, file), text);
console.log(`${Object.keys(files).join(', ')}: ${Date.now() - start} ms`);
