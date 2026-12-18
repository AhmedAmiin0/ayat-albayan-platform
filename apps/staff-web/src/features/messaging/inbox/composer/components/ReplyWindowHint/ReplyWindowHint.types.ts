import type { ThreadView } from '@ab/shared';

export interface ReplyWindowHintProps {
  thread: Pick<ThreadView, 'session_open' | 'last_inbound_at'>;
}
