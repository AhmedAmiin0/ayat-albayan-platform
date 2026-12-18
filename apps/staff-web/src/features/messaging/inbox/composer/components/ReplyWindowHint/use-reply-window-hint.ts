import { t, useNow } from '@ab/web-kit';
import { replyWindowLeft, windowLeftText } from './reply-window-hint.helpers';
import type { ReplyWindowHintProps } from './ReplyWindowHint.types';

/** The line while the window is open, re-read each minute on the server's clock; else null. */
export function useReplyWindowHint({ thread }: ReplyWindowHintProps): string | null {
  const now = useNow();
  const inbound = thread.session_open ? thread.last_inbound_at : null;
  const left = replyWindowLeft(inbound, now);
  return left && windowLeftText(left, t.inbox.composerTools.windowLeft);
}
