import type { Meta, StoryObj } from '@storybook/react-vite';
import * as D from '../src/demos';

/** The same live examples the site uses. */
export default { title: 'Components' } satisfies Meta;
type Story = StoryObj;

export const Evidence: Story = { render: () => <D.EvidenceDemo /> };
export const SourceMark: Story = { render: () => <D.SourceDemo /> };
export const NotSureAbout: Story = { render: () => <D.UnsureDemo /> };
export const StatusBadge: Story = { render: () => <D.BadgeDemo /> };
export const AiDraft: Story = { render: () => <D.DraftDemo /> };
export const Button: Story = { render: () => <D.ButtonDemo /> };
export const ReasonDialog: Story = { render: () => <D.ReasonDemo /> };
export const History: Story = { render: () => <D.TrailDemo /> };
export const AiAtWork: Story = { render: () => <D.WorkDemo /> };
export const Notification: Story = { render: () => <D.NoticeDemo /> };
export const Steps: Story = { render: () => <D.StepsDemo /> };
export const Finish: Story = { render: () => <D.FinishDemo /> };
export const States: Story = { render: () => <D.StatesDemo /> };
export const DialogAndSheet: Story = { render: () => <D.DialogDemo /> };
export const ChoicesAndText: Story = { render: () => <D.FieldsDemo /> };
export const Facts: Story = { render: () => <D.FactsDemo /> };
export const IconTiles: Story = { render: () => <D.TileDemo /> };
