import type { ThreadView } from '@ab/shared';
import type { ThreadMode } from '@/inbox/thread/hooks/thread-mode';
import type { useThread } from '@/inbox/thread/hooks/use-thread';

export interface ThreadBodyProps {
  phone: string;
  query: ReturnType<typeof useThread>;
  mode: ThreadMode;
  thread: ThreadView | null;
  now: Date;
}
