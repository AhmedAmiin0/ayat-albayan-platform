import type { ThreadDetail } from '@ab/shared';
import type { InfiniteData } from '@tanstack/react-query';

export interface SubscriptionPanelProps {
  /** The cached thread; its newest page's `people` (absent on a thread saved before it existed). */
  data: InfiniteData<Partial<Pick<ThreadDetail, 'people' | 'thread'>>> | undefined;
  phone: string;
}
