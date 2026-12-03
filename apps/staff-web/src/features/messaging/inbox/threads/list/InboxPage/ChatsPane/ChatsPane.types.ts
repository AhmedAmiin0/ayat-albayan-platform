import type { useThreads } from '@/features/messaging/inbox/api/list-ticks';
import type { InboxSearch } from '@/features/messaging/inbox/shared/search';

export interface ChatsPaneProps {
  lists: boolean;
  list: string | undefined;
  shown: InboxSearch;
  threads: ReturnType<typeof useThreads>;
  onFilter: (patch: Record<string, unknown>) => void;
  onPage: (page: number) => void;
}
