import type { ThreadView } from '@ab/shared';
import { t } from '@ab/web-kit';

/**
 * docs/12 §13.10: named only when the reply leaves from the notifications number, not from the
 * usual chat number. Templates use their own registry line.
 */
export function replyFromText(thread: ThreadView): string | null {
  if (!thread.session_open || thread.reply_line !== 'notifications') return null;
  return t.inbox.line.replyFrom.replace('{line}', t.enums.waLine.notifications);
}
