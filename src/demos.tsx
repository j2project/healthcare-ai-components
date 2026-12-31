/** Live examples. The site and Storybook both use these, so there is one example of each component to keep right. */
import { useEffect, useRef, useState } from 'react';
import {
  Badge,
  Button,
  Choices,
  Dialog,
  Draft,
  Evidence,
  Facts,
  Finish,
  IconTile,
  Note,
  Progress,
  ReasonDialog,
  Skeleton,
  SourceMark,
  StateMessage,
  Steps,
  Tabs,
  TextField,
  Trail,
  Unsure,
  WorkSteps,
  useNotify,
  useWork,
} from './system';
import type { DraftState } from './system';

export function EvidenceDemo() {
  return (
    <Evidence
      quote="“Guided exercise from 10:00 to 10:45: bands, wall slides and light weights.”"
      source="Therapy note"
      date="November 11"
    />
  );
}

export function SourceDemo() {
  const [open, setOpen] = useState<number | null>(1);
  const sources = [
    'Blood pressure 142 over 88 mmHg, measured November 3',
    'Lisinopril 10 mg, started June 2',
  ];
  return (
    <div className="stack">
      <p>
        Blood pressure was 142 over 88 on November 3{' '}
        <SourceMark n={1} title="Vitals" pressed={open === 1} onOpen={() => setOpen(1)} />, five
        months after starting lisinopril{' '}
        <SourceMark n={2} title="Medicines" pressed={open === 2} onOpen={() => setOpen(2)} />.
      </p>
      {open && <Evidence quote={sources[open - 1]} source={open === 1 ? 'Vitals' : 'Medicines'} />}
    </div>
  );
}

export function UnsureDemo() {
  return (
    <Unsure
      title="What the AI couldn’t confirm"
      items={['Whether the clinic was in network on November 12', 'Who changed the dose in June']}
    />
  );
}

export function DraftDemo() {
  const [state, setState] = useState<DraftState>('draft');
  return (
    <Draft
      state={state}
      actions={
        state === 'draft' ? (
          <>
            <Button
              variant="primary"
              icon="check"
              tip="Puts your name behind this text"
              onClick={() => setState('checked')}
            >
              Looks right
            </Button>
            <Button
              icon="close"
              tip="Marks this text as wrong"
              onClick={() => setState('rejected')}
            >
              It’s wrong
            </Button>
          </>
        ) : (
          <Button
            variant="quiet"
            icon="undo"
            tip="Takes your answer back"
            onClick={() => setState('draft')}
          >
            Undo
          </Button>
        )
      }
    >
      <p>The patient reports less pain than last week and moves more freely.</p>
    </Draft>
  );
}

export function BadgeDemo() {
  return (
    <div className="row">
      <Badge tone="supported">Found in the record</Badge>
      <Badge tone="check">Look closer</Badge>
      <Badge tone="person">Your turn</Badge>
      <Badge tone="stopped">Stopped</Badge>
      <Badge tone="past">Replaced</Badge>
      <Badge tone="check" icon="question" tip="The note uses two different dates for this visit">
        Why?
      </Badge>
    </div>
  );
}

export function ButtonDemo() {
  return (
    <div className="row">
      <Button variant="primary" icon="check" tip="Records your approval">
        Approve
      </Button>
      <Button icon="edit" tip="Opens the text so you can change it">
        Edit
      </Button>
      <Button variant="quiet" icon="undo" tip="Takes back the last change">
        Undo
      </Button>
      <Button variant="danger" icon="stop" tip="Stops the agent straight away">
        Stop
      </Button>
      <Button blocked="Answer both questions first" tip="Finishes the review">
        Finish
      </Button>
    </div>
  );
}

export function ReasonDemo() {
  const [open, setOpen] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  return (
    <div className="stack">
      <div>
        <Button
          icon="close"
          tip="Asks for a reason, then records your decision"
          onClick={() => setOpen(true)}
        >
          Turn down the AI’s suggestion
        </Button>
      </div>
      {said && <Note tone="person">Recorded: {said}</Note>}
      <ReasonDialog
        open={open}
        title="Turn this down?"
        legend="Why is the AI wrong here?"
        submit="Turn it down"
        options={[
          { key: 'words', label: 'The record says it in other words' },
          { key: 'old', label: 'It used an old record' },
        ]}
        onClose={() => setOpen(false)}
        onSubmit={(reason) => {
          setSaid(
            reason === 'words' ? 'the record says it in other words' : 'it used an old record',
          );
          setOpen(false);
        }}
      />
    </div>
  );
}

export function TrailDemo() {
  return (
    <Trail
      entries={[
        {
          id: '1',
          time: '9:02',
          by: 'ai',
          who: 'Assistant',
          text: 'Drafted a summary from two records',
        },
        { id: '2', time: '9:04', by: 'person', who: 'Amara', text: 'Corrected the visit date' },
        {
          id: '3',
          time: '9:05',
          by: 'person',
          who: 'Amara',
          text: 'Approved',
          tone: 'supported',
          icon: 'check',
        },
      ]}
    />
  );
}

export function NoticeDemo() {
  const notify = useNotify();
  const [n, setN] = useState(2);
  return (
    <div className="stack">
      <div className="row">
        <Button
          icon="bell"
          tip="Shows a message that leaves after six seconds"
          onClick={() => notify({ tone: 'supported', text: 'Summary saved.' })}
        >
          Plain message
        </Button>
        <Button
          icon="undo"
          tip="Shows a message that stays, because it offers Undo"
          onClick={() => {
            setN((x) => x + 1);
            notify({
              tone: 'person',
              text: 'One more flag decided.',
              undo: () => setN((x) => x - 1),
            });
          }}
        >
          Message with Undo
        </Button>
        <Button
          icon="stopped"
          tip="Shows a problem, which stays until it is closed"
          onClick={() => notify({ tone: 'stopped', text: 'The record didn’t load.', stay: true })}
        >
          Problem
        </Button>
      </div>
      <Progress done={n % 5} total={4} noun="flags decided" />
    </div>
  );
}

export function WorkDemo() {
  const { work, run } = useWork();
  const [done, setDone] = useState(false);
  return (
    <div className="stack demo-work">
      <div>
        <Button
          icon="play"
          tip="Shows the assistant working, step by step"
          blocked={work !== null && 'Wait until this one finishes'}
          onClick={() => {
            setDone(false);
            run(['Reading the claim', 'Reading two documents', 'Comparing each line'], () =>
              setDone(true),
            );
          }}
        >
          Read a claim
        </Button>
      </div>
      {work && <WorkSteps work={work} title="The AI is reading this claim" />}
      {done && <Note tone="check">One line needs a closer look.</Note>}
    </div>
  );
}

export function StepsDemo() {
  const [at, setAt] = useState(1);
  return (
    <div className="stack">
      <Steps
        label="Handoff progress"
        at={at}
        items={[
          { label: 'Asking', icon: 'chat', tone: 'plain' },
          { label: 'Checking', icon: 'consent' },
          { label: 'Waiting', icon: 'waiting' },
          { label: 'Done', icon: 'supported', tone: 'supported' },
        ]}
      />
      <div>
        <Button
          iconEnd="arrowRight"
          tip="Moves to the next step, then starts again"
          onClick={() => setAt((x) => (x + 1) % 4)}
        >
          Next step
        </Button>
      </div>
    </div>
  );
}

export function FinishDemo() {
  const [k, setK] = useState(0);
  return (
    <div className="stack">
      <Finish
        key={k}
        level={3}
        focus={k > 0}
        title="Pay with changes"
        recap={[
          ['Billed', '$230'],
          ['To pay', '$185'],
          ['Decided by', 'You'],
        ]}
      >
        The provider will see each change with the reason beside it, and can appeal.
      </Finish>
      <div className="row">
        <Button
          variant="quiet"
          icon="refresh"
          tip="Draws the check mark again"
          onClick={() => setK((x) => x + 1)}
        >
          Play it again
        </Button>
      </div>
    </div>
  );
}

export function StatesDemo() {
  const [view, setView] = useState<'empty' | 'loading' | 'error'>('empty');
  const [ready, setReady] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const show = (v: typeof view) => {
    clearTimeout(timer.current);
    setView(v);
    setReady(false);
    if (v === 'loading') timer.current = setTimeout(() => setReady(true), 2000);
  };
  return (
    <div className="stack">
      <Tabs
        label="Kind of state"
        idBase="state"
        value={view}
        onChange={show}
        items={[
          { key: 'empty', label: 'Empty', icon: 'inbox' },
          { key: 'loading', label: 'Loading', icon: 'waiting' },
          { key: 'error', label: 'Problem', icon: 'stopped' },
        ]}
      />
      <div role="tabpanel" id={`state-panel-${view}`} aria-labelledby={`state-tab-${view}`}>
        {view === 'empty' && (
          <StateMessage icon="inbox" title="Nobody is waiting">
            When someone asks for a person, their summary arrives here.
          </StateMessage>
        )}
        {view === 'loading' &&
          (ready ? (
            <Note tone="supported">The record is here.</Note>
          ) : (
            <Skeleton label="Loading the record" />
          ))}
        {view === 'error' && (
          <StateMessage
            icon="stopped"
            tone="stopped"
            title="The record didn’t load"
            action={
              <Button
                icon="refresh"
                tip="Asks for the record again"
                onClick={() => show('loading')}
              >
                Try again
              </Button>
            }
          >
            Your decisions are safe. Nothing was sent.
          </StateMessage>
        )}
      </div>
    </div>
  );
}

export function DialogDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button icon="record" tip="Opens the record over this page" onClick={() => setOpen(true)}>
        Open the record
      </Button>
      <Dialog open={open} title="Lab sheet" icon="lab" onClose={() => setOpen(false)}>
        <p>
          Blood drawn once, <mark>9:40 AM, left arm</mark>. One tube.
        </p>
      </Dialog>
    </>
  );
}

export function FieldsDemo() {
  const [text, setText] = useState('');
  const [pick, setPick] = useState<'pay' | 'ask' | null>(null);
  return (
    <div className="stack">
      <Choices
        legend="What should happen to this line?"
        value={pick}
        onChange={setPick}
        options={[
          { key: 'pay', label: 'Pay as billed', hint: 'The line is right' },
          { key: 'ask', label: 'Ask the provider', hint: 'The claim waits for an answer' },
        ]}
      />
      <TextField
        label="Your reason"
        hint="It goes into the claim’s history."
        value={text}
        onChange={setText}
        multiline
      />
    </div>
  );
}

export function FactsDemo() {
  return (
    <Facts
      items={[
        ['Visit', 'November 11'],
        ['Provider', 'Northside Physical Therapy'],
        [
          'Billed',
          <span key="b" className="num">
            $230
          </span>,
        ],
      ]}
    />
  );
}

export function TileDemo() {
  return (
    <div className="row">
      <IconTile icon="supported" tone="supported" />
      <IconTile icon="lookCloser" tone="check" />
      <IconTile icon="coordinator" tone="person" />
      <IconTile icon="emergency" tone="stopped" />
      <IconTile icon="past" tone="past" />
    </div>
  );
}
