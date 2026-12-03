import type { ThreadView } from '@ab/shared';
import type { useThread } from '@/inbox/thread/hooks/use-thread';

export interface ThreadPanelProps {
  admin: boolean;
  sales: boolean;
  thread: ThreadView | null;
  query: ReturnType<typeof useThread>;
  phone: string;
}
