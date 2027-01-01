// Measures every pair of colors in tokens/pairs.json, in light and dark.
//   node scripts/check-pairs.mjs
// The same check runs with the unit tests. This one is for trying out a color: it is quick, and it shows the closest calls.
import fs from 'node:fs';
import path from 'node:path';
import { USES, complaint, measure, readPairs } from '../src/pairs.ts';
import { TOKEN_COLORS } from '../src/system/tokens.ts';

const file = path.resolve(import.meta.dirname, '../tokens/pairs.json');
const { lines, pairs, byEye } = readPairs(
  JSON.parse(fs.readFileSync(file, 'utf8')),
  TOKEN_COLORS.light,
);
const results = measure(pairs, TOKEN_COLORS);
const faint = results.filter((r) => !r.holds);

console.log(`${lines} lines, ${pairs.length} pairs, each in light and dark`);
for (const use of USES) {
  const own = results.filter((r) => r.pair.use === use).sort((a, b) => a.ratio - b.ratio);
  const closest = own[0] && use !== 'decoration' ? `. Closest: ${complaint(own[0])}` : '';
  console.log(`  ${use}: ${own.length / 2}${closest}`);
}
console.log(`${byEye.length} things can't be measured and need an eye`);
if (faint.length > 0) {
  console.error(`\nToo faint:\n${faint.map((r) => `  ${complaint(r)}`).join('\n')}`);
  process.exit(1);
}
