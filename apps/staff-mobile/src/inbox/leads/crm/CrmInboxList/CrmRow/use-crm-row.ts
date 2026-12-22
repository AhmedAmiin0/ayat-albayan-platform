import { formatPhone } from '@ab/core';
import { crmLastLine } from '@ab/shared';
import { ltr, t, useMeId } from '@ab/mobile-kit';
import { useClockCycle } from '@/core/lib/clock';
import { useToday } from '@/core/lib/time/use-today';
import { rowTime } from '@/inbox/messages/days/day-label';
import { threadPreview } from '@/inbox/messages/hooks/message-text';
import { assignedText, statusChip } from '@/inbox/leads/crm/crm-words';
import { useCompactList } from '@/inbox/threads-list/density';
import type { CrmRowProps } from './CrmRow.types';

/** The name; else the number for staff, a plain word for a teacher (who never sees one). */
function titleOf({ row, teacher }: CrmRowProps): { title: string; phone: boolean } {
  if (row.display_name) return { title: row.display_name, phone: false };
  return teacher
    ? { title: t.crm.inbox.screen.hiddenNumber, phone: false }
    : { title: ltr(formatPhone(row.thread)), phone: true };
}

/** Line 3: the channel and, for staff, who has the chat; hidden in the compact list. */
function metaOf({ row, teacher }: CrmRowProps, me: string): string {
  const channel = t.crm.inbox.channel[row.channel];
  return teacher ? channel : `${channel} · ${assignedText(row.assignee, me)}`;
}

export function useCrmRow(p: CrmRowProps) {
  const compact = useCompactList();
  const cycle = useClockCycle();
  const now = useToday();
  const me = useMeId(true);
  const { title, phone } = titleOf(p);
  return {
    title,
    phone,
    compact,
    time: rowTime(p.row.last_message_at, cycle, { now }),
    preview: compact ? null : threadPreview(crmLastLine(p.row)),
    meta: compact ? null : metaOf(p, me),
    status: statusChip(p.row.status),
    unread: p.row.my_unread,
    open: () => p.onOpen(p.row),
  };
}
