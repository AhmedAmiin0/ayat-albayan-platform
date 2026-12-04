import type { MeetingView } from '@ab/schedule';
import { t, type RowMenuItem } from '@ab/web-kit';
import type { RowDialog } from '@/features/teaching/meetings/rows/row-dialog.types';

const L = t.meetings.internal;
const M = t.meetingInvites.list;

interface Action {
  id: RowDialog;
  label: string;
  danger?: boolean;
  shows: (meeting: MeetingView) => boolean;
}

const isOpen = (m: MeetingView) => m.state === 'open' && !m.cancelled_at;
const isScheduled = (m: MeetingView) => isOpen(m) && m.starts_at !== null;
const isInstant = (m: MeetingView) => isOpen(m) && m.starts_at === null;
const always = () => true;

const ACTIONS: readonly Action[] = [
  { id: 'newLink', label: L.newLink, shows: isOpen },
  { id: 'reschedule', label: M.reschedule, shows: isScheduled },
  { id: 'invitees', label: M.invitees, shows: always },
  { id: 'recordings', label: t.classroom.recordings.title, shows: always },
  { id: 'cancel', label: M.cancel, danger: true, shows: isScheduled },
  { id: 'end', label: L.end, danger: true, shows: isInstant },
];

/** The row menu of a meeting I manage; the irreversible ones open a confirm, never act at once. */
export function meetingRowItems(
  meeting: MeetingView,
  open: (dialog: RowDialog) => void,
): RowMenuItem[] {
  if (!meeting.can_manage) return [];
  return ACTIONS.filter((a) => a.shows(meeting)).map((a) => ({
    id: a.id,
    label: a.label,
    danger: a.danger,
    onSelect: () => open(a.id),
  }));
}
