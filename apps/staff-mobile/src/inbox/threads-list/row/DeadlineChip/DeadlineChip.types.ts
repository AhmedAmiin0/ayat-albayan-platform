import type { ThreadView } from '@ab/shared';

export interface DeadlineChipProps {
  thread: Pick<ThreadView, 'last_inbound_at' | 'last_direction'>;
}
