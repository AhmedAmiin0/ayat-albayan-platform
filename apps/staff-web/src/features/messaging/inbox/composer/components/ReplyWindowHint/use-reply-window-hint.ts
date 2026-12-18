import { crmWindowOpenText } from '@ab/client-core';
import { replyWindow } from '@ab/shared';
import { t, useNow } from '@ab/web-kit';
import type { ReplyWindowHintProps } from './ReplyWindowHint.types';

/** The line while the window is open, re-read each minute on the server's clock; else null. */
export function useReplyWindowHint({ thread }: ReplyWindowHintProps): string | null {
  const inbound = thread.session_open ? thread.last_inbound_at : null;
  const left = replyWindow(inbound, useNow().toISOString());
  return left.kind === 'open' ? crmWindowOpenText(t.crm.inbox.window, left) : null;
}
