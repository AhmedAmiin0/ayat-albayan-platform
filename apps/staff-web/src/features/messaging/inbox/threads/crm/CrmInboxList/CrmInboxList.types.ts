import type { ReactNode } from 'react';
import type { InboxSearch } from '@/features/messaging/inbox/shared/search';

export interface CrmInboxListProps {
  /** The list URL state: a row opens its chat keeping it. */
  search: InboxSearch;
  /** Today's list, still the default view of sales without inbox.read_all. */
  today: ReactNode;
}
