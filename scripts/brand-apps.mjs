// Writes each app's page head, first-load screen, browser icons and web manifest from one table.
//   node scripts/brand-apps.mjs            all apps that sit beside this folder
//   node scripts/brand-apps.mjs care-handoff
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { MARKS, markSvg } from '../src/system/marks.ts';

const root = path.resolve(import.meta.dirname, '..');
const APPS = {
  'healthcare-ai-components': [
    'Healthcare AI Components',
    'React components for healthcare AI screens: evidence, uncertainty, AI drafts, human decisions and handoffs.',
  ],
  'care-handoff': [
    'Care Handoff',
    'An AI assistant hands a health plan member to a care coordinator, with nothing to explain twice.',
  ],
  'claim-review-workbench': [
    'Claim Review',
    'AI points at the lines worth a second look. A person reads the record and decides.',
  ],
  'agent-supervision-console': [
    'Agent Supervision',
    'One place to see what AI agents are doing, approve what matters and stop them.',
  ],
  'visit-prep': [
    'Visit Prep',
    'A short summary before a visit, where every sentence shows the record it came from.',
  ],
};

// Only the library's own site has a switch for density. Like the theme, it is set before the page is first drawn.
const LIBRARY = 'healthcare-ai-components';
const DENSITY = `
    <script>try { if (localStorage.getItem('j2pro-components-density') === 'compact') document.documentElement.dataset.density = 'compact'; } catch { /* comfortable is the default */ }</script>`;

const only = process.argv[2];
const browser = await chromium.launch(process.env.CI ? {} : { channel: 'chrome' });
for (const [slug, [name, description]] of Object.entries(APPS)) {
  const app = path.join(root, '..', slug);
  if ((only && only !== slug) || !fs.existsSync(app)) continue;
  const pub = path.join(app, 'public');
  fs.mkdirSync(pub, { recursive: true });
  const svg = markSvg(slug);
  fs.writeFileSync(path.join(pub, 'favicon.svg'), `${svg}\n`);

  const page = await browser.newPage();
  // The phone icon fills its square, because phones cut the corners themselves.
  for (const [file, size, full] of [
    ['favicon-32.png', 32, false],
    ['apple-touch-icon.png', 180, true],
    ['icon-512.png', 512, true],
  ]) {
    const art = full
      ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#0b141b"/><g transform="translate(6.4 6.4) scale(.8)">${MARKS[slug]}</g></svg>`
      : svg;
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(
      `<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${art}`,
    );
    await page.screenshot({ path: path.join(pub, file), omitBackground: true });
  }
  await page.close();
  fs.writeFileSync(
    path.join(pub, 'site.webmanifest'),
    `${JSON.stringify(
      {
        name: `${name} by j2pro`,
        short_name: name,
        description,
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#f3f6f5',
        theme_color: '#0b141b',
        icons: [
          { src: './icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
          { src: './favicon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      null,
      2,
    )}\n`,
  );

  const url = `https://j2project.github.io/${slug}/`;
  fs.writeFileSync(
    path.join(app, 'index.html'),
    `<!doctype html>
<html lang="en" data-theme="light">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>${name} | j2pro</title>
    <meta name="description" content="${description}" />
    <meta name="theme-color" content="#0b141b" />
    <link rel="icon" href="./favicon.svg" type="image/svg+xml" />
    <link rel="icon" href="./favicon-32.png" sizes="32x32" type="image/png" />
    <link rel="apple-touch-icon" href="./apple-touch-icon.png" />
    <link rel="manifest" href="./site.webmanifest" />
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${name}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${url}share.png" />
    <meta property="og:image:alt" content="${name}, a prototype by j2pro" />
    <meta name="twitter:card" content="summary_large_image" />
    <script>try { if (localStorage.getItem('j2pro-theme') === 'dark') document.documentElement.dataset.theme = 'dark'; } catch { /* light is the default */ }</script>${slug === LIBRARY ? DENSITY : ''}
    <style>
      /* First-load screen. It waits 0.4 seconds, so on a normal connection nobody sees it. */
      body { margin: 0; background: #f3f6f5; }
      [data-theme='dark'] body { background: #0b141b; }
      .boot { min-height: 100vh; display: grid; place-content: center; justify-items: center; gap: 1rem; opacity: 0; animation: boot-in .3s .4s forwards; font: 500 1rem Arial, sans-serif; color: #56636b; }
      [data-theme='dark'] .boot { color: #9fb2bb; }
      .boot svg { width: 4rem; height: 4rem; }
      @keyframes boot-in { to { opacity: 1; } }
      @media (prefers-reduced-motion: no-preference) { .boot svg { animation: boot-breathe 1.4s ease-in-out infinite; } @keyframes boot-breathe { 50% { transform: scale(.94); opacity: .7; } } }
    </style>
  </head>
  <body>
    <div id="root"><div class="boot" role="status">${svg.replace('<svg ', '<svg aria-hidden="true" ')}<span>Opening ${name}</span></div></div>
    <noscript>This prototype needs JavaScript. Its README on GitHub has pictures and a description.</noscript>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`,
  );
  console.log(`${slug}: page head, icons and manifest`);
}
await browser.close();
