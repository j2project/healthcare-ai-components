import { defineConfig } from '@playwright/test';

const port = Number(process.env.PORT ?? 4310);

// CI installs its own Chromium. On a laptop the tests use the Chrome that is already there.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 4,
  timeout: 15_000,
  // On GitHub, a failed test is also shown to people who aren’t signed in.
  reporter: process.env.CI ? [['list'], ['github']] : [['list']],
  use: {
    baseURL: `http://localhost:${port}`,
    actionTimeout: 5_000,
    reducedMotion: 'reduce',
    ...(process.env.CI ? {} : { channel: 'chrome' as const }),
  },
  webServer: {
    command: `npx vite preview --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
  },
});
