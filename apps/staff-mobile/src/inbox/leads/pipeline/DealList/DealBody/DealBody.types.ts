import type { useDealList } from '@/inbox/leads/pipeline/DealList/use-deal-list';

export interface DealBodyProps {
  v: ReturnType<typeof useDealList>;
}
