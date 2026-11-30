import type { useThread } from '@/inbox/thread/hooks/use-thread';

export type ThreadQuery = ReturnType<typeof useThread>;

export interface MessageListProps {
  phone: string;
  query: ThreadQuery;
}
