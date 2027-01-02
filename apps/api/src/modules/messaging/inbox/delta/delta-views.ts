import type { MessageView, ThreadDeltaWindow, ThreadView } from '@ab/shared';
import type { ThreadMessageRow } from '@/modules/messaging/whatsapp';
import {
  visibleToSales,
  withoutLinks,
} from '@/modules/messaging/inbox/sales-threads/sales-threads';
import { visibleToTeacher } from '@/modules/messaging/inbox/teacher-threads/teacher-money';

type Readable = Pick<ThreadMessageRow, 'template_key' | 'body'>;
interface Reading {
  /** The rows of a chat that reach the caller. */
  visible: (row: Readable) => boolean;
  /** The rows an answer may quote to the caller; any other is unavailable. */
  quotable: (row: Readable) => boolean;
  shown: (view: MessageView) => MessageView;
}
const every = () => true;
const whole = (view: MessageView): MessageView => view;

/** What each caller reads of a chat, here and in the phone's sync, the same as on its page. */
export const READING: Readonly<Record<'admin' | 'sales' | 'teacher', Reading>> = {
  admin: { visible: every, quotable: every, shown: whole },
  sales: { visible: visibleToSales, quotable: every, shown: withoutLinks },
  teacher: { visible: visibleToTeacher, quotable: visibleToTeacher, shown: whole },
};

export const windowOf = (v: ThreadView, unread: number): ThreadDeltaWindow => ({
  last_inbound_at: v.last_inbound_at,
  session_open: v.session_open,
  unread_count: unread,
  reply_line: v.reply_line ?? null,
  last_inbound_line: v.last_inbound_line ?? null,
  last_chat_inbound_at: v.last_chat_inbound_at ?? null,
  last_notifications_inbound_at: v.last_notifications_inbound_at ?? null,
});

export const readNow = (views: MessageView[], at: Date): MessageView[] =>
  views.map((m) =>
    m.direction === 'inbound' && !m.read_at ? { ...m, read_at: at.toISOString() } : m,
  );
