import type { ComponentType } from 'react';
import type { IconName, Tone } from './system';
import * as D from './demos';

export interface Entry {
  id: string;
  name: string;
  /** Exported names to look for when counting which apps use it. */
  uses: readonly string[];
  icon: IconName;
  tone: Tone;
  does: string;
  when: string;
  not: string;
  access: string;
  code: string;
  Demo: ComponentType;
}

export interface Group {
  key: string;
  title: string;
  lede: string;
  entries: readonly Entry[];
}

export const GROUPS: readonly Group[] = [
  {
    key: 'evidence',
    title: 'Show the evidence',
    lede: 'People trust an AI answer when they can check it. These put the source within one tap.',
    entries: [
      {
        id: 'evidence',
        name: 'Evidence',
        uses: ['Evidence'],
        icon: 'quote',
        tone: 'supported',
        Demo: D.EvidenceDemo,
        does: 'Quotes the passage behind a statement, with where and when it came from.',
        when: 'An AI statement can be checked against one passage.',
        not: 'The AI is summarizing many passages. Use source marks.',
        access: 'It is a figure with a caption, so the quote and its source are read together.',
        code: '<Evidence quote="“Guided exercise from 10:00 to 10:45.”"\n  source="Therapy note" date="November 11" />',
      },
      {
        id: 'source-mark',
        name: 'Source mark',
        uses: ['SourceMark'],
        icon: 'record',
        tone: 'supported',
        Demo: D.SourceDemo,
        does: 'A small number inside a sentence that opens the record behind it.',
        when: 'Each sentence rests on its own records.',
        not: 'There is one source for the whole text. Name it once.',
        access: 'Each mark is a button named after its source, not “1”.',
        code: '<SourceMark n={1} title="Vitals"\n  pressed={open === 1} onOpen={() => setOpen(1)} />',
      },
      {
        id: 'unsure',
        name: 'Not sure about',
        uses: ['Unsure'],
        icon: 'question',
        tone: 'check',
        Demo: D.UnsureDemo,
        does: 'Lists what the AI couldn’t confirm, in plain words.',
        when: 'A person needs to know where to look first.',
        not: 'You only have a confidence score. Say what is uncertain instead.',
        access: 'A heading and a list, so it can be found by either.',
        code: '<Unsure title="What the AI couldn’t confirm"\n  items={[\'Whether the clinic was in network\']} />',
      },
      {
        id: 'badge',
        name: 'Status badge',
        uses: ['Badge'],
        icon: 'states',
        tone: 'person',
        Demo: D.BadgeDemo,
        does: 'One status, said with a word, a drawing and a color.',
        when: 'A status has to be seen at a glance.',
        not: 'Nobody needs to act on it. Use plain text.',
        access: 'It still reads in black and white. With an explanation, it becomes a button.',
        code: '<Badge tone="check" tip="The note has two dates">\n  Look closer\n</Badge>',
      },
    ],
  },
  {
    key: 'decisions',
    title: 'Keep a person in charge',
    lede: 'The AI suggests. These make it clear who decided, and why.',
    entries: [
      {
        id: 'draft',
        name: 'AI draft',
        uses: ['Draft'],
        icon: 'assistant',
        tone: 'plain',
        Demo: D.DraftDemo,
        does: 'A dashed outline while only the AI stands behind the text. It turns solid when a person does.',
        when: 'AI text will be read, sent or saved by someone.',
        not: 'A person wrote it. Then it needs no label.',
        access: 'The state is written above the text, not only drawn.',
        code: '<Draft state="draft" actions={<Button …>Looks right</Button>}>\n  <p>The patient reports less pain.</p>\n</Draft>',
      },
      {
        id: 'button',
        name: 'Button',
        uses: ['Button', 'IconButton'],
        icon: 'check',
        tone: 'plain',
        Demo: D.ButtonDemo,
        does: 'A button that says what will happen before it is pressed.',
        when: 'Someone is about to act.',
        not: 'It goes to another page. Use a link.',
        access:
          'The explanation is required by its type. A blocked button stays reachable and says why.',
        code: '<Button tip="Finishes the review"\n  blocked={left > 0 && \'Decide on every flag first\'}>\n  Finish\n</Button>',
      },
      {
        id: 'reason',
        name: 'Reason dialog',
        uses: ['ReasonDialog'],
        icon: 'edit',
        tone: 'person',
        Demo: D.ReasonDemo,
        does: 'Asks why before it records a decision that disagrees or stops something.',
        when: 'The next reader will want to know why.',
        not: 'The person is agreeing. Don’t slow them down.',
        access: 'Focus stays inside, Escape closes it, and focus returns to the button.',
        code: '<ReasonDialog open={open} title="Turn this down?"\n  legend="Why is the AI wrong here?"\n  options={reasons} submit="Turn it down"\n  onSubmit={save} onClose={close} />',
      },
      {
        id: 'trail',
        name: 'History',
        uses: ['Trail'],
        icon: 'history',
        tone: 'past',
        Demo: D.TrailDemo,
        does: 'Who did what, in order. AI steps have a dashed line and people have a solid one.',
        when: 'Someone may ask later how this was decided.',
        not: 'There was only one step.',
        access: 'An ordered list with the name and time in text.',
        code: "<Trail entries={[{ id, time, by: 'person',\n  who: 'Amara', text: 'Approved' }]} />",
      },
    ],
  },
  {
    key: 'moving',
    title: 'Say what is happening',
    lede: 'Screens glide. Only news bounces, so a bounce always means that something just happened.',
    entries: [
      {
        id: 'work',
        name: 'AI at work',
        uses: ['WorkSteps'],
        icon: 'running',
        tone: 'plain',
        Demo: D.WorkDemo,
        does: 'Names each thing the AI is doing while someone waits.',
        when: 'The AI takes more than about half a second.',
        not: 'The message is urgent. Never put a loader in front of it.',
        access: 'One status message is read out. With less motion on, the staged wait is skipped.',
        code: "const { work, run } = useWork();\nrun(['Reading the claim', 'Comparing each line'], done);\n{work && <WorkSteps work={work} title=\"Reading\" />}",
      },
      {
        id: 'notification',
        name: 'Notification',
        uses: ['useNotify'],
        icon: 'bell',
        tone: 'person',
        Demo: D.NoticeDemo,
        does: 'Bounces in at the bottom, says what changed, and offers Undo.',
        when: 'Something changed and the person can move on.',
        not: 'They must act before continuing. Use a dialog.',
        access:
          'It is read out politely. It stays while pointed at or focused, and never leaves by itself if it offers Undo.',
        code: "const notify = useNotify();\nnotify({ tone: 'person', text: 'Flag decided.', undo });",
      },
      {
        id: 'steps',
        name: 'Steps',
        uses: ['Steps'],
        icon: 'route',
        tone: 'person',
        Demo: D.StepsDemo,
        does: 'Shows where a case is, with a drawing for each step.',
        when: 'A case passes between people in a fixed order.',
        not: 'Steps can happen in any order. Use a checklist.',
        access: 'The current step is marked for screen readers, and finished ones say “done”.',
        code: "<Steps label=\"Progress\" at={1} items={[\n  { label: 'Asking', icon: 'chat' },\n  { label: 'Waiting', icon: 'waiting' }]} />",
      },
      {
        id: 'finish',
        name: 'Finish',
        uses: ['Finish'],
        icon: 'supported',
        tone: 'supported',
        Demo: D.FinishDemo,
        does: 'A check that draws itself, then what was decided and what comes next.',
        when: 'A job ends and someone may need the details.',
        not: 'It is one small change. Use a notification.',
        access: 'Focus moves here, so the result is heard as well as seen.',
        code: "<Finish title=\"Pay with changes\"\n  recap={[['Billed', '$230'], ['To pay', '$185']]}>\n  The provider will see each change.\n</Finish>",
      },
    ],
  },
  {
    key: 'basics',
    title: 'The everyday parts',
    lede: 'What every screen needs, with the same care.',
    entries: [
      {
        id: 'states',
        name: 'Empty, loading and problem',
        uses: ['StateMessage', 'Skeleton'],
        icon: 'inbox',
        tone: 'plain',
        Demo: D.StatesDemo,
        does: 'Explains an empty space, a wait or a failure, and what to do about it.',
        when: 'There is nothing to show yet, or something went wrong.',
        not: 'Part of the screen still works. Put the message beside that part.',
        access: 'Loading is announced once. Problems offer a way forward.',
        code: '<StateMessage icon="inbox" title="Nobody is waiting">\n  Their summary arrives here.\n</StateMessage>',
      },
      {
        id: 'dialog',
        name: 'Dialog and sheet',
        uses: ['Dialog'],
        icon: 'note',
        tone: 'plain',
        Demo: D.DialogDemo,
        does: 'A dialog on a laptop. On a phone it becomes a sheet that rises from the bottom.',
        when: 'Someone needs to look at one thing and come back.',
        not: 'They need to compare it with the page. Put it beside the page.',
        access: 'Uses the browser’s own dialog, so focus and Escape work as expected.',
        code: '<Dialog open={open} title="Lab sheet" icon="lab"\n  onClose={() => setOpen(false)}>…</Dialog>',
      },
      {
        id: 'fields',
        name: 'Choices and text',
        uses: ['Choices', 'TextField'],
        icon: 'edit',
        tone: 'plain',
        Demo: D.FieldsDemo,
        does: 'Large targets, a label that stays, and errors in words.',
        when: 'You need an answer from someone.',
        not: 'You already have the answer. Show it and let them correct it.',
        access: 'Labels, hints and errors are tied to their field.',
        code: '<TextField label="Your reason"\n  hint="It goes into the history."\n  value={text} onChange={setText} multiline />',
      },
      {
        id: 'facts',
        name: 'Facts',
        uses: ['Facts'],
        icon: 'info',
        tone: 'plain',
        Demo: D.FactsDemo,
        does: 'Short labels with their values, in as many columns as fit.',
        when: 'There are three to eight short facts.',
        not: 'The values are sentences. Write a paragraph.',
        access: 'A description list, so each value is read with its label.',
        code: "<Facts items={[['Visit', 'November 11']]} />",
      },
    ],
  },
];

export const ENTRIES = GROUPS.flatMap((g) => g.entries);
export const entryById = (id: string) => ENTRIES.find((e) => e.id === id);
