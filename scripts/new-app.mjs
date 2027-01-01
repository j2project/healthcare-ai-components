// Sets up an app repo around the system: node scripts/new-app.mjs ../my-app "One-line description" 4320
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const [dir, description, port] = process.argv.slice(2);
if (!dir || !description || !port)
  throw new Error('Give a folder, a sentence and a port: ../my-app "What it does" 4320');
const app = path.resolve(dir);
if (fs.existsSync(app)) throw new Error(`${app} is already there. Choose another name.`);
const slug = path.basename(app);
const put = (f, text) => {
  const p = path.join(app, f);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, text);
};

const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
// What only the library needs: Storybook, and the tools that make and check the tokens.
const LIBRARY_ONLY = /storybook|^tokens|^pairs$|^style-dictionary$/;
const forApps = (list) =>
  Object.fromEntries(Object.entries(list).filter(([k]) => !LIBRARY_ONLY.test(k)));
const scripts = forApps(pkg.scripts);
const devDependencies = forApps(pkg.devDependencies);
put(
  'package.json',
  `${JSON.stringify({ ...pkg, name: slug, version: '0.1.0', description, scripts: { ...scripts, preview: `vite preview --port ${port}` }, devDependencies }, null, 2)}\n`,
);
put(
  'src/main.tsx',
  `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { CrashScreen, initTheme } from './system';
import './system/system.css';
import './app.css';

initTheme();
const root = document.getElementById('root');
if (root)
  createRoot(root).render(
    <StrictMode>
      <CrashScreen>
        <App />
      </CrashScreen>
    </StrictMode>,
  );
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
