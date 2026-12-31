// Sets up an app repo around the system: node scripts/new-app.mjs ../care-handoff "One-line description" 4311
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const [dir, description, port] = process.argv.slice(2);
const app = path.resolve(dir);
const slug = path.basename(app);
const put = (f, text) => {
  const p = path.join(app, f);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, text);
};

const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const scripts = Object.fromEntries(
  Object.entries(pkg.scripts).filter(([k]) => !k.includes('storybook')),
);
const devDependencies = Object.fromEntries(
  Object.entries(pkg.devDependencies).filter(([k]) => !k.includes('storybook')),
);
put(
  'package.json',
  `${JSON.stringify({ ...pkg, name: slug, description, scripts: { ...scripts, preview: `vite preview --port ${port}` }, devDependencies }, null, 2)}\n`,
);
put(
  'src/main.tsx',
  `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { initTheme } from './system';
import './system/system.css';
import './app.css';

initTheme();
const root = document.getElementById('root');
if (root) createRoot(root).render(<StrictMode><App /></StrictMode>);
`,
);
for (const f of ['vite.config.ts', 'playwright.config.ts'])
  put(f, fs.readFileSync(path.join(root, f), 'utf8').replace('4310', port));
execFileSync(process.execPath, [path.join(root, 'scripts/sync-system.mjs'), app], {
  stdio: 'inherit',
});
console.log(
  'Now add the app to MARKS in src/system/marks.ts and to APPS in scripts/brand-apps.mjs, then run brand-apps.',
);
