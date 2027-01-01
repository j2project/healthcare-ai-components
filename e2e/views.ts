import type { Page } from '@playwright/test';

export interface View {
  name: string;
  path: string;
  go?: (page: Page) => Promise<void>;
}

const part = (name: string, id: string, go?: View['go']): View => ({
  name,
  path: `/#/c/${id}`,
  ...(go ? { go } : {}),
});

export const VIEWS: readonly View[] = [
  { name: 'Overview', path: '/' },
  { name: 'Foundations', path: '/#/foundations' },
  { name: 'Color pairs', path: '/#/pairs' },
  { name: 'Reuse', path: '/#/reuse' },
  part('Choices and text, compact', 'fields', async (p) => {
    await p.getByRole('button', { name: 'Compact' }).click();
  }),
  part('AI draft, checked', 'draft', async (p) => {
    await p.getByRole('button', { name: 'Looks right' }).click();
  }),
  part('Source mark', 'source-mark'),
  // A sandboxed frame has no storage. The tests that set a theme have to leave it alone.
  part('A page with a sandboxed frame', 'facts', async (p) => {
    await p.locator('.stage').evaluate(
      (stage) =>
        new Promise((loaded) => {
          const frame = document.createElement('iframe');
          frame.title = 'Somebody else’s page';
          frame.setAttribute('sandbox', 'allow-scripts');
          frame.srcdoc = '<!doctype html><html lang="en"><title>Guest</title><p>Hello</p></html>';
          frame.style.inlineSize = '100%';
          frame.onload = loaded;
          stage.append(frame);
        }),
    );
  }),
  part('Notification', 'notification', async (p) => {
    await p.getByRole('button', { name: 'Message with Undo' }).click();
  }),
  part('Reason dialog', 'reason', async (p) => {
    await p.getByRole('button', { name: /Turn down/ }).click();
  }),
  part('Steps', 'steps'),
];
