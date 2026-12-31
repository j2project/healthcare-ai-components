import type { Preview } from '@storybook/react-vite';
import { Announcer, Notifications } from '../src/system';
import '../src/system/system.css';
import '../src/app.css';

export default {
  globalTypes: {
    theme: {
      description: 'Theme',
      toolbar: { title: 'Theme', icon: 'mirror', items: ['light', 'dark'], dynamicTitle: true },
    },
  },
  initialGlobals: { theme: 'light' },
  parameters: { layout: 'padded', a11y: { test: 'error' } },
  decorators: [
    (Story, { globals }) => {
      document.documentElement.dataset.theme = globals.theme === 'dark' ? 'dark' : 'light';
      return (
        <Announcer>
          <Notifications>
            <Story />
          </Notifications>
        </Announcer>
      );
    },
  ],
} satisfies Preview;
