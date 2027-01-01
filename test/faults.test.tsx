/** Faults that were found and fixed. Each test failed before its fix. */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import fs from 'node:fs';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  Announcer,
  Button,
  CrashScreen,
  Dialog,
  Notifications,
  ReasonDialog,
  Shell,
  copyText,
  useFreshPage,
  useNotify,
} from '../src/system';
import type { Notice } from '../src/system';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const wait = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });
const click = (name: string, detail = 1) =>
  fireEvent.click(screen.getByRole('button', { name }), { detail });

function Bells({ notices }: { notices: Record<string, Notice> }) {
  const notify = useNotify();
  return Object.entries(notices).map(([name, notice]) => (
    <button key={name} type="button" onClick={() => notify(notice)}>
      {name}
    </button>
  ));
}
const bells = (notices: Record<string, Notice>) =>
  render(
    <Announcer>
      <Notifications>
        <Bells notices={notices} />
      </Notifications>
    </Announcer>,
  );
const messages = () => screen.queryAllByRole('listitem').map((li) => li.textContent);

describe('notifications', () => {
  it('take back one change when Undo is double-clicked', () => {
    const undo = vi.fn();
    bells({ Ring: { text: 'Changed', undo } });
    click('Ring');
    click('Undo');
    wait(120);
    click('Undo', 2);
    expect(undo).toHaveBeenCalledOnce();
  });
  it('keep Undo and problems when more messages arrive', () => {
    bells({
      Undoable: { text: 'Changed', undo: vi.fn() },
      Problem: { text: 'Not saved', stay: true },
      First: { text: 'One' },
      Second: { text: 'Two' },
    });
    for (const name of ['Undoable', 'Problem', 'First', 'Second']) click(name);
    expect(messages()).toHaveLength(3);
    expect(messages()[0]).toContain('Changed');
    expect(messages()[1]).toContain('Not saved');
    expect(messages()[2]).toContain('Two');
  });
  it('show the same problem once, however often it happens', () => {
    bells({ Problem: { text: 'Not saved', stay: true } });
    click('Problem');
    click('Problem');
    expect(messages()).toHaveLength(1);
  });
  it('stay while the keyboard is on them, even if the mouse passes over', () => {
    bells({ Ring: { text: 'Saved' } });
    click('Ring');
    const item = screen.getByRole('listitem');
    fireEvent.focus(screen.getByRole('button', { name: 'Dismiss notification' }));
    fireEvent.pointerEnter(item);
    fireEvent.pointerLeave(item);
    wait(20_000);
    expect(messages()).toHaveLength(1);
  });
});

describe('a dialog that is closing', () => {
  function Ask({ onYes }: { onYes: () => void }) {
    const [open, setOpen] = useState(true);
    const answer = () => {
      onYes();
      setOpen(false);
    };
    return (
      <Dialog
        open={open}
        title="Sure?"
        onClose={() => setOpen(false)}
        footer={
          <Button tip="Answers yes" onClick={answer}>
            Yes
          </Button>
        }
      >
        Text
      </Dialog>
    );
  }
  it('takes one answer from a double-click', () => {
    const yes = vi.fn();
    render(<Ask onYes={yes} />);
    // Kept in hand, because a closing dialog has no role here. Chrome sends this click to the page behind it.
    const button = screen.getByRole('button', { name: 'Yes' });
    fireEvent.click(button, { detail: 1 });
    wait(100);
    fireEvent.click(button, { detail: 2 });
    expect(yes).toHaveBeenCalledOnce();
  });
  it('is not waiting with an error the next time', () => {
    function Stop() {
      const [open, setOpen] = useState(true);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Ask again
          </button>
          <ReasonDialog
            open={open}
            title="Stop?"
            legend="Why?"
            options={[{ key: 'a', label: 'It is wrong' }]}
            submit="Stop it"
            onSubmit={() => setOpen(false)}
            onClose={() => setOpen(false)}
          />
        </>
      );
    }
    render(<Stop />);
    fireEvent.click(screen.getByRole('radio'));
    const button = screen.getByRole('button', { name: 'Stop it' });
    fireEvent.click(button, { detail: 1 });
    wait(100);
    fireEvent.click(button, { detail: 2 });
    wait(300);
    click('Ask again');
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('a button', () => {
  it('runs the handlers it is given, and keeps its explanation beside another one', () => {
    const focus = vi.fn();
    const blur = vi.fn();
    const enter = vi.fn();
    const leave = vi.fn();
    render(
      <>
        <p id="more">More</p>
        <Button
          tip="Saves it"
          aria-describedby="more"
          onFocus={focus}
          onBlur={blur}
          onPointerEnter={enter}
          onPointerLeave={leave}
        >
          Save
        </Button>
      </>,
    );
    const b = screen.getByRole('button', { name: 'Save' });
    fireEvent.focus(b);
    fireEvent.blur(b);
    fireEvent.pointerEnter(b);
    fireEvent.pointerLeave(b);
    for (const f of [focus, blur, enter, leave]) expect(f).toHaveBeenCalledOnce();
    const ids = (b.getAttribute('aria-describedby') ?? '').split(' ');
    expect(ids.map((id) => document.getElementById(id)?.textContent)).toEqual(['Saves it', 'More']);
  });
});

describe('when the page breaks', () => {
  it('says so and offers a way out', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const Broken = () => {
      throw new Error('broken');
    };
    render(
      <CrashScreen>
        <Broken />
      </CrashScreen>,
    );
    expect(screen.getByRole('alert').textContent).toContain('This page stopped working');
    expect(screen.getByRole('button', { name: 'Load the page again' })).toBeTruthy();
  });
  it('stays out of the way until then', () => {
    render(<CrashScreen>All good</CrashScreen>);
    expect(screen.getByText('All good')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('copying', () => {
  it('says whether it worked, also where the browser has no clipboard', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    expect(await copyText('Hello')).toBe(true);
    expect(writeText).toHaveBeenCalledWith('Hello');
    vi.stubGlobal('navigator', { clipboard: { writeText: () => Promise.reject(new Error('no')) } });
    expect(await copyText('Hello')).toBe(false);
    vi.stubGlobal('navigator', {});
    expect(await copyText('Hello')).toBe(false);
  });
});

describe('closing a message', () => {
  const closeFrom = (name: string) => {
    const dismiss = screen.getByRole('button', { name: 'Dismiss notification' });
    screen.getByRole('button', { name }).focus();
    act(() => dismiss.focus());
    act(() => dismiss.click());
    wait(500);
  };
  it('puts the keyboard back where it was', () => {
    bells({ Ring: { text: 'Not saved', stay: true } });
    click('Ring');
    closeFrom('Ring');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Ring' }));
  });
  it('doesn’t let a held Enter press what it lands on', () => {
    bells({ Ring: { text: 'Not saved', stay: true } });
    click('Ring');
    closeFrom('Ring');
    const ring = screen.getByRole('button', { name: 'Ring' });
    expect(fireEvent.keyDown(ring, { key: 'Enter', repeat: true })).toBe(false);
    fireEvent.keyUp(ring, { key: 'Enter' });
    expect(fireEvent.keyDown(ring, { key: 'Enter', repeat: true })).toBe(true);
  });
});

describe('going to another page', () => {
  function Site({ page, heading }: { page: string; heading: boolean }) {
    useFreshPage(page);
    return (
      <main id="main" tabIndex={-1}>
        <h1 {...(heading ? { tabIndex: -1 } : {})}>{page}</h1>
      </main>
    );
  }
  const go = (heading: boolean) => {
    vi.stubGlobal('scrollTo', vi.fn());
    const { rerender } = render(<Site page="One" heading={heading} />);
    expect(document.activeElement).toBe(document.body);
    rerender(<Site page="Two" heading={heading} />);
  };
  it('puts the keyboard on the heading, if the heading can take it', () => {
    go(true);
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Two' }));
  });
  it('puts it on the page, as before, for an app that hasn’t prepared its heading', () => {
    go(false);
    expect(document.activeElement).toBe(screen.getByRole('main'));
  });
});

describe('the foot of the page', () => {
  const foot = (note?: string) => {
    render(
      <Shell
        name="Test"
        slug="visit-prep"
        purpose="A test"
        tryThis={['One']}
        limits={['One']}
        {...(note === undefined ? {} : { dataNote: note })}
      >
        Text
      </Shell>,
    );
    return screen.getByRole('contentinfo').textContent;
  };
  it('says that everything is made up, unless the app says something else', () => {
    expect(foot()).toContain('All people, records and results are made up.');
  });
  it('takes the app’s own words, for a page that somebody brings along', () => {
    const text = foot('The page you paste stays in this browser.');
    expect(text).toContain('design system. The page you paste stays in this browser.');
    expect(text).not.toContain('made up');
  });
});

describe('what stays out of a repo', () => {
  const lines = (file: string) => fs.readFileSync(file, 'utf8').split('\n');
  it('are secrets and build folders, but not the example of a settings file', () => {
    const ignored = lines('.gitignore');
    for (const f of ['.env', '.env.local', '.next', 'next-env.d.ts', '*.tsbuildinfo'])
      expect(ignored).toContain(f);
    expect(ignored.filter((l) => /^\.env.*\*|example/.test(l))).toEqual([]);
  });
  it('and the lint rules skip what a build writes', () => {
    const skipped = /globalIgnores\(\[([^\]]*)\]/.exec(
      fs.readFileSync('eslint.config.js', 'utf8'),
    )?.[1];
    for (const f of ['dist', '.next', 'next-env.d.ts']) expect(skipped).toContain(`'${f}'`);
  });
});

describe('a tooltip with no free side', () => {
  const box = (left: number, top: number, width: number, height: number) =>
    ({ left, top, width, height, right: left + width, bottom: top + height }) as DOMRect;
  it('covers another control before it covers the one that has the keyboard', () => {
    const boxes: Record<string, DOMRect> = {
      Above: box(100, 100, 100, 44),
      Middle: box(100, 150, 100, 44),
      Below: box(100, 200, 100, 44),
      Left: box(0, 150, 95, 44),
      Right: box(205, 150, 300, 44),
    };
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      return this.matches('.j-tip')
        ? box(0, 0, 90, 40)
        : (boxes[this.textContent] ?? box(0, 0, 0, 0));
    });
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(600);
    render(
      <>
        {Object.keys(boxes).map((name) => (
          <Button key={name} tip="Tip">
            {name}
          </Button>
        ))}
      </>,
    );
    const tipOf = (name: string) => {
      const button = screen.getByRole('button', { name });
      fireEvent.pointerEnter(button);
      // The button, its text for screen readers, then the drawn one.
      const tip = button.nextElementSibling?.nextElementSibling;
      const top =
        tip instanceof HTMLElement && tip.matches('.j-tip') ? tip.style.top : 'no tooltip';
      fireEvent.pointerLeave(button);
      wait(300);
      return top;
    };
    // Nobody is on the keyboard: above, as always.
    expect(tipOf('Middle')).toBe('102px');
    // The keyboard is on the one above, so the tooltip goes below.
    act(() => screen.getByRole('button', { name: 'Above' }).focus());
    expect(tipOf('Middle')).toBe('202px');
    act(() => screen.getByRole('button', { name: 'Below' }).focus());
    expect(tipOf('Middle')).toBe('102px');
  });
});
