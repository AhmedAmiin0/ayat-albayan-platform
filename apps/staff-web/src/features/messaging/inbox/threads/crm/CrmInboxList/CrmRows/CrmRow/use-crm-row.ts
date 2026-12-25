import { crmLastLine } from '@ab/shared';
import { t, useClock, useNow } from '@ab/web-kit';
import { listTime, previewText } from '@/features/messaging/inbox/format';
import { chatLink, useInboxMode } from '@/features/messaging/inbox/shared/mode';
import { openChat } from '@/features/messaging/inbox/shared/search';
import { useCrmScope } from '@/features/messaging/inbox/threads/crm/crm-inbox-context';
import type { CrmRowProps } from './CrmRow.types';
import { rowName, rowOwner, unreadWords } from './crm-row.helpers';

const W = t.crm.inbox;

/** The row's words and link; opening it tells the chat pane which conversation it is. */
export function useCrmRow({ row, search, serverNow }: CrmRowProps) {
  const mode = useInboxMode();
  const scope = useCrmScope();
  const clock = useClock();
  const now = useNow();
  // A preview reads the row as its role does: a teacher's carries a ref, never a number.
  const reader = scope.preview ?? mode;
  const title = rowName(row, reader);
  const opened = { thread: row.thread, id: row.conversation_id, serverNow: serverNow ?? '' };
  return {
    link: chatLink(mode, openChat(search, row.thread)),
    label: [title.name, W.status[row.status], unreadWords(row.my_unread)]
      .filter(Boolean)
      .join(' — '),
    active: search.phone === row.thread,
    preview: scope.preview !== undefined,
    body: {
      row,
      name: title.name,
      nameDir: title.dir,
      time: listTime(row.last_message_at, clock, now),
      lastLine: previewText(crmLastLine(row)),
      channel: W.channel[row.channel],
      status: W.status[row.status],
      owner: rowOwner(row, reader),
    },
    open: () => scope.open(opened),
  };
}
