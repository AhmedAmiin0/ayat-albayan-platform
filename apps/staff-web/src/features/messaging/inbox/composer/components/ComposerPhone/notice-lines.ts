import type { ThreadView } from '@ab/shared';
import type { Clock } from '@ab/web-kit';
import { sessionUntil } from '@/features/messaging/inbox/format';
import { replyFromText } from '@/features/messaging/inbox/composer/lib/reply-from';
import type { ComposerMode } from './ComposerPhone.types';

interface NoticeInput {
  thread: ThreadView;
  gateNote: string | null;
  mode: ComposerMode;
  clock: Clock;
}

const isNote = (note: string | null): note is string => !!note;

/**
 * The notices: the gate, the reply line, then the open window's note (collapsed, only the first
 * shows); a template leaves from its own registry line (docs/12 §13.18), not reply_line: no reply
 * line in template mode. The closed window says its part in ReopenBar.
 */
export function noticeLines({ thread, gateNote, mode, clock }: NoticeInput): string[] {
  const inbound = thread.session_open ? thread.last_inbound_at : null;
  const until = inbound ? sessionUntil(inbound, clock) : null;
  const replyFrom = mode === 'text' ? replyFromText(thread) : null;
  return [gateNote, replyFrom, until].filter(isNote);
}
