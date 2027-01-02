import { crmInboxNotesQuery } from '@ab/client-core';
import { formatPhone } from '@ab/core';
import type { CrmInboxNote, ThreadLesson } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { ltr, t } from '@ab/mobile-kit';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { clockAt } from '@/inbox/shared/format';
import { dayLabel } from '@/inbox/messages/days/day-label';
import { crmCalls } from '@/inbox/leads/crm/crm-api';
import { useCrmChat } from '@/inbox/leads/crm/use-crm-chat';
import { asTeacher } from '@/inbox/leads/crm/CrmChatBar/crm-chat-bar.helpers';
import type { ContactLine, ContactSheetProps } from './ContactSheet.types';
import { useOpenDeal } from './use-open-deal';

const S = t.crm.inbox.screen;
const NO_NOTES: CrmInboxNote[] = [];

/** When: its day and clock in the viewer's zone. */
const whenOf = (iso: string, clock: (ms: number) => string) =>
  `${dayLabel(iso)} ${clock(Date.parse(iso))}`;

const lessonLine = (l: ThreadLesson, clock: (ms: number) => string): ContactLine => ({
  key: l.id,
  text: `${l.student_names.join(t.common.listSeparator)} · ${whenOf(l.starts_at, clock)}`,
});

const noteLine = (n: CrmInboxNote, clock: (ms: number) => string): ContactLine => ({
  key: n.id,
  text: `${n.author.name} · ${whenOf(n.created_at, clock)}: ${n.body}`,
});

/** The channel and the number; a teacher only learns that it is hidden. */
const identityOf = (teacher: boolean, thread: string): string =>
  `${t.crm.inbox.channel.whatsapp} · ${teacher ? S.hiddenNumber : ltr(formatPhone(thread))}`;

/** The linked identities, notes and lessons. A teacher (or a teacher preview) sees no number. */
export function useContactSheet(p: ContactSheetProps) {
  const chat = useCrmChat(p.thread);
  const cycle = useClockCycle();
  const tz = useViewerTz();
  const clock = (ms: number) => clockAt(ms, cycle, tz);
  const canNotes = chat.viewer.can('inbox.notes');
  const ask = { id: p.id, as: chat.as };
  const notes = useQuery({ ...crmInboxNotesQuery(crmCalls, ask), enabled: p.open && canNotes });
  return {
    identity: identityOf(asTeacher(chat), p.thread),
    notes: (notes.data?.items ?? NO_NOTES).map((n) => noteLine(n, clock)),
    lessons: (p.lessons ?? []).map((l) => lessonLine(l, clock)),
    teacher: asTeacher(chat),
    openDeal: useOpenDeal(p.onClose),
  };
}
