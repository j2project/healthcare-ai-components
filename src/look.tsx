/** The switches for theme and density beside the examples. Only the library's site has them. */
import { useSyncExternalStore } from 'react';
import { Button, useTheme } from './system';

const DENSITIES = ['comfortable', 'compact'] as const;
type Density = (typeof DENSITIES)[number];
/** index.html reads the same key before the page is first drawn. */
const KEY = 'j2pro-components-density';

const watchers = new Set<() => void>();
const readDensity = (): Density =>
  document.documentElement.dataset.density === 'compact' ? 'compact' : 'comfortable';
function setDensity(density: Density) {
  if (density === 'compact') document.documentElement.dataset.density = density;
  else delete document.documentElement.dataset.density;
  try {
    localStorage.setItem(KEY, density);
  } catch {
    /* storage can be blocked; the switch still works until the page closes */
  }
  for (const w of watchers) w();
}
const subscribe = (w: () => void) => {
  watchers.add(w);
  return () => watchers.delete(w);
};

export function LookSwitches() {
  const [theme, toggle] = useTheme();
  const density = useSyncExternalStore(subscribe, readDensity);
  return (
    <div className="looks">
      <div role="group" aria-label="Theme" className="looks__pair">
        {(['light', 'dark'] as const).map((t) => (
          <Button
            key={t}
            aria-pressed={theme === t}
            tip={`Shows this page in the ${t} theme, and remembers it`}
            onClick={() => {
              if (theme !== t) toggle();
            }}
          >
            {t === 'light' ? 'Light' : 'Dark'}
          </Button>
        ))}
      </div>
      <div role="group" aria-label="Space" className="looks__pair">
        {DENSITIES.map((d) => (
          <Button
            key={d}
            aria-pressed={density === d}
            tip={
              d === 'compact'
                ? 'Less space between things. Buttons and text keep their size'
                : 'The usual space between things'
            }
            onClick={() => setDensity(d)}
          >
            {d === 'compact' ? 'Compact' : 'Comfortable'}
          </Button>
        ))}
      </div>
    </div>
  );
}
