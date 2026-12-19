import type { CrmInboxListFilter } from '@ab/client-core';
import type { InboxSearch } from '@/features/messaging/inbox/shared/search';

export interface CrmRowsProps {
  filter: CrmInboxListFilter;
  search: InboxSearch;
}
