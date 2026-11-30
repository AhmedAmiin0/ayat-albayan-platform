import type { SubscriptionView } from '@/features/finance/subscriptions/api';
import type { SubscriptionsUrlSearch } from '@/features/finance/subscriptions/search';
import type { usePageDialogs } from './use-page-dialogs';
import type { useSubscriptionsPage } from './use-subscriptions-page';

export interface SubscriptionsPageProps {
  search: SubscriptionsUrlSearch;
  /** A URL search patch (the route re-validates it); filter and sort changes reset `page`. */
  onSearch: (patch: Record<string, unknown>) => void;
  onOpenStudent: (studentId: string) => void;
}

export interface PayingTarget {
  sub: SubscriptionView;
  kind: 'payment' | 'refund';
}

export type PageDialogs = ReturnType<typeof usePageDialogs>;
export type SubscriptionsPageView = ReturnType<typeof useSubscriptionsPage>;
