import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  Announcer,
  Badge,
  Button,
  Dialog,
  Draft,
  Finish,
  ICON_NAMES,
  Icon,
  MARKS,
  Notifications,
  ReasonDialog,
  Shell,
  Steps,
  Tabs,
  WorkSteps,
  markSvg,
  useNotify,
  usePageTitle,
  useUndoable,
  useWork,
} from '../src/system';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const wait = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

describe('buttons', () => {
  it('describe what they do', () => {
    render(<Button tip="Saves your answer">Save</Button>);
    const id = screen.getByRole('button').getAttribute('aria-describedby');
    expect(document.getElementById(id ?? '')?.textContent).toBe('Saves your answer');
  });
  it('stay reachable when blocked, say why, and do nothing', () => {
    const go = vi.fn();
    render(
      <Button tip="Finishes the review" blocked="Decide on every flag first" onClick={go}>
        Finish
      </Button>,
    );
    const b = screen.getByRole<HTMLButtonElement>('button');
    fireEvent.click(b);
    expect(go).not.toHaveBeenCalled();
    expect(b.disabled).toBe(false);
    expect(b.getAttribute('aria-disabled')).toBe('true');
    expect(document.getElementById(b.getAttribute('aria-describedby') ?? '')?.textContent).toBe(
      'Decide on every flag first',
    );
  });
});

describe('meaning never rests on color alone', () => {
  it('gives every badge a word and a drawing', () => {
    render(<Badge tone="check">Look closer</Badge>);
    expect(screen.getByText('Look closer').querySelector('svg')).not.toBeNull();
  });
  it('says in words who stands behind a draft', () => {
    const { rerender } = render(<Draft state="draft">Text</Draft>);
    expect(screen.getByText('AI draft, not checked yet')).toBeTruthy();
    rerender(<Draft state="checked">Text</Draft>);
    expect(screen.getByText('Checked by you')).toBeTruthy();
  });
  it('hides decorative icons from screen readers and names the ones that stand alone', () => {
    const { container } = render(
      <>
        <Icon name="pill" />
        <Icon name="lab" label="Lab result" />
      </>,
    );
    expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(1);
    expect(screen.getByRole('img', { name: 'Lab result' })).toBeTruthy();
  });
  it('gives every icon one part that can carry color, apart from plain arrows and ticks', () => {
    const plain = new Set([
      'close',
      'check',
      'arrowRight',
      'arrowLeft',
      'chevron',
      'external',
      'undo',
      'refresh',
    ]);
    const without = ICON_NAMES.filter((n) => {
      const { container } = render(<Icon name={n} />);
      return !container.querySelector('.w') && !plain.has(n);
    });
    expect(without).toEqual([]);
  });
});

function Bell({ undo }: { undo?: () => void }) {
  const notify = useNotify();
  return (
    <button
      type="button"
      onClick={() => notify(undo ? { text: 'Changed', undo } : { text: 'Saved' })}
    >
      Ring
    </button>
  );
}
const bell = (undo?: () => void) =>
  render(
    <Announcer>
      <Notifications>
        <Bell {...(undo ? { undo } : {})} />
      </Notifications>
    </Announcer>,
  );
const shown = (text: string) =>
  screen.queryByRole('region', { name: 'Notifications' })?.textContent?.includes(text) ?? false;

describe('notifications', () => {
  it('leave by themselves after six seconds', () => {
    bell();
    click('Ring');
    wait(5900);
    expect(shown('Saved')).toBe(true);
    wait(400);
    expect(shown('Saved')).toBe(false);
  });
  it('stay while someone is pointing at them', () => {
    bell();
    click('Ring');
    const item = screen.getByRole('listitem');
    fireEvent.pointerEnter(item);
    wait(20_000);
    expect(shown('Saved')).toBe(true);
    fireEvent.pointerLeave(item);
    wait(6400);
    expect(shown('Saved')).toBe(false);
  });
  it('never leave by themselves while they offer Undo', () => {
    const undo = vi.fn();
    bell(undo);
    click('Ring');
    wait(60_000);
    expect(shown('Changed')).toBe(true);
    click('Undo');
    expect(undo).toHaveBeenCalledOnce();
    wait(300);
    expect(shown('Changed')).toBe(false);
  });
  it('keep only the latest Undo, so it always means the last change', () => {
    bell(vi.fn());
    click('Ring');
    click('Ring');
    expect(screen.getAllByRole('button', { name: 'Undo' })).toHaveLength(1);
  });
});

function Assistant({ done }: { done: () => void }) {
  const { work, run } = useWork();
  return (
    <>
      {work && <WorkSteps work={work} title="Working" />}
      <button type="button" onClick={() => run(['Reading the claim', 'Checking the record'], done)}>
        Go
      </button>
    </>
  );
}

describe('the assistant at work', () => {
  it('names each step, then finishes', () => {
    const done = vi.fn();
    render(<Assistant done={done} />);
    click('Go');
    expect(screen.getByText('Reading the claim').getAttribute('data-state')).toBe('now');
    wait(620);
    expect(screen.getByText('Reading the claim').getAttribute('data-state')).toBe('done');
    expect(done).not.toHaveBeenCalled();
    wait(620);
    expect(done).toHaveBeenCalledOnce();
    expect(screen.queryByText('Working')).toBeNull();
  });
  it('skips the staged wait for people who ask for less motion', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const done = vi.fn();
    render(<Assistant done={done} />);
    click('Go');
    expect(done).toHaveBeenCalledOnce();
  });
});

describe('dialogs', () => {
  it('will not record a decision without a reason', () => {
    const save = vi.fn();
    render(
      <ReasonDialog
        open
        title="Stop this agent?"
        legend="Why?"
        options={[{ key: 'wrong', label: 'It is doing the wrong thing' }]}
        submit="Stop"
        onSubmit={save}
        onClose={vi.fn()}
      />,
    );
    click('Stop');
    expect(save).not.toHaveBeenCalled();
    expect(screen.getByText('Choose a reason first.')).toBeTruthy();
    fireEvent.click(screen.getByRole('radio'));
    click('Stop');
    expect(save).toHaveBeenCalledWith('wrong', '');
  });
  it('closes from its own Close button', () => {
    const close = vi.fn();
    render(
      <Dialog open title="About" onClose={close}>
        Text
      </Dialog>,
    );
    click('Close');
    expect(close).toHaveBeenCalled();
  });
});

describe('a double-click', () => {
  const second = (name: string) =>
    fireEvent.click(screen.getByRole('button', { name }), { detail: 2 });
  const first = (name: string) =>
    fireEvent.click(screen.getByRole('button', { name }), { detail: 1 });
  function Swap({ onBack }: { onBack: () => void }) {
    const [kept, keep] = useState(false);
    return kept ? (
      <Button key="back" tip="Takes it back" onClick={onBack}>
        Take back
      </Button>
    ) : (
      <Button key="keep" tip="Keeps it" onClick={() => keep(true)}>
        Keep
      </Button>
    );
  }
  it('never presses the button that replaced the first one', () => {
    const back = vi.fn();
    render(<Swap onBack={back} />);
    first('Keep');
    second('Take back');
    expect(back).not.toHaveBeenCalled();
    first('Take back');
    expect(back).toHaveBeenCalledOnce();
  });
  it('never answers a dialog it has just opened', () => {
    const yes = vi.fn(),
      close = vi.fn();
    render(
      <>
        <Button tip="Asks first">Stop</Button>
        <Dialog
          open
          title="Stop it?"
          onClose={close}
          footer={
            <Button tip="Stops it" onClick={yes}>
              Yes
            </Button>
          }
        >
          <label>
            Reason
            <input type="checkbox" />
          </label>
        </Dialog>
      </>,
    );
    first('Stop');
    second('Yes');
    fireEvent.click(screen.getByRole('dialog'), { detail: 2 });
    fireEvent.click(screen.getByRole('checkbox'), { detail: 2 });
    expect(yes).not.toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();
    expect(screen.getByRole<HTMLInputElement>('checkbox').checked).toBe(false);
    first('Yes');
    expect(yes).toHaveBeenCalledOnce();
  });
  it('counts twice on a button that changes its own icon', () => {
    const change = vi.fn();
    function Theme() {
      const [dark, set] = useState(false);
      return (
        <Button
          key="theme"
          tip="Changes it"
          onClick={() => {
            change();
            set(!dark);
          }}
        >
          {dark ? <i key="sun">Sun</i> : <b key="moon">Moon</b>}
        </Button>
      );
    }
    render(<Theme />);
    fireEvent.click(screen.getByText('Moon'), { detail: 1 });
    fireEvent.click(screen.getByText('Sun'), { detail: 2 });
    expect(change).toHaveBeenCalledTimes(2);
  });
  it('still counts twice on a button that stays', () => {
    const more = vi.fn();
    render(
      <Button tip="Adds one" onClick={more}>
        More
      </Button>,
    );
    first('More');
    second('More');
    expect(more).toHaveBeenCalledTimes(2);
  });
});

describe('an answer that is missing', () => {
  it('is read out, belongs to its field, and records nothing', () => {
    const send = vi.fn();
    render(
      <ReasonDialog
        open
        title="Send this back?"
        legend="Why?"
        options={[{ key: 'dose', label: 'The dose is wrong' }]}
        submit="Send back"
        onSubmit={send}
        onClose={() => undefined}
      />,
    );
    expect(screen.queryByRole('alert')).toBeNull();
    click('Send back');
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe('Choose a reason first.');
    expect(send).not.toHaveBeenCalled();
    expect(screen.getByRole('group', { name: 'Why?' }).getAttribute('aria-describedby')).toBe(
      alert.id,
    );
    expect(screen.getByRole('dialog').contains(alert)).toBe(true);
  });
});

describe('the page frame', () => {
  const frame = (more: object) =>
    render(
      <Shell
        name="Test"
        slug="visit-prep"
        purpose="A test."
        tryThis={['One']}
        limits={['Two']}
        {...more}
      >
        Page
      </Shell>,
    );
  it('says the data is made up and links to the shared case study, unless told otherwise', () => {
    frame({});
    expect(screen.getByText('Demonstration with made-up data. Not for clinical use.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Case study' }).getAttribute('href')).toContain(
      'one-system-five-jobs',
    );
  });
  it('lets an app choose its own notice and case study, or none', () => {
    const { unmount } = frame({
      notice: 'Demonstration with made-up orders.',
      caseStudy: 'https://example.com/story',
    });
    expect(screen.getByText('Demonstration with made-up orders.')).toBeTruthy();
    expect(screen.queryByText(/clinical/)).toBeNull();
    expect(screen.getByRole('link', { name: 'Case study' }).getAttribute('href')).toBe(
      'https://example.com/story',
    );
    unmount();
    frame({ caseStudy: false });
    expect(screen.queryByRole('link', { name: 'Case study' })).toBeNull();
  });
});

describe('finding your place', () => {
  it('moves between tabs with the arrow keys', () => {
    const go = vi.fn();
    render(
      <Tabs
        label="Views"
        idBase="v"
        value="a"
        onChange={go}
        items={[
          { key: 'a', label: 'One' },
          { key: 'b', label: 'Two' },
        ]}
      />,
    );
    fireEvent.keyDown(screen.getByRole('tablist'), { key: 'ArrowRight' });
    expect(go).toHaveBeenCalledWith('b');
    fireEvent.keyDown(screen.getByRole('tablist'), { key: 'ArrowLeft' });
    expect(go).toHaveBeenLastCalledWith('b');
  });
  it('marks the current step, and says which ones are done', () => {
    render(
      <Steps
        label="Progress"
        at={1}
        items={[
          { label: 'Ask', icon: 'chat' },
          { label: 'Check', icon: 'consent' },
        ]}
      />,
    );
    expect(screen.getAllByRole('listitem')[1]?.getAttribute('aria-current')).toBe('step');
    expect(screen.getAllByRole('listitem')[0]?.textContent).toContain('(done)');
  });
  it('puts the page and the waiting count in the browser tab', () => {
    const Page = ({ n }: { n: number }) => {
      usePageTitle('Agents', 'Needs you', n);
      return null;
    };
    const { rerender } = render(<Page n={3} />);
    expect(document.title).toBe('(3) Needs you | Agents');
    rerender(<Page n={0} />);
    expect(document.title).toBe('Needs you | Agents');
  });
  it('moves focus to the finish, so a screen reader hears it', () => {
    render(<Finish title="Review done" recap={[['Outcome', 'Pay as billed']]} />);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Review done');
  });
});

describe('undo', () => {
  function Counter() {
    const u = useUndoable(0);
    return (
      <>
        <output>{u.state}</output>
        <button type="button" onClick={() => u.change((n) => n + 1, 'Added')}>
          Add
        </button>
        <button type="button" onClick={u.undo}>
          Back
        </button>
      </>
    );
  }
  it('goes back one change at a time and stops at the start', () => {
    render(<Counter />);
    click('Add');
    click('Add');
    click('Back');
    expect(screen.getByRole('status').textContent).toBe('1');
    click('Back');
    click('Back');
    expect(screen.getByRole('status').textContent).toBe('0');
  });
});

it('gives every app its own mark', () => {
  const all = (Object.keys(MARKS) as (keyof typeof MARKS)[]).map(markSvg);
  expect(new Set(all).size).toBe(5);
  for (const svg of all)
    expect(
      new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('parsererror'),
    ).toBeNull();
});
