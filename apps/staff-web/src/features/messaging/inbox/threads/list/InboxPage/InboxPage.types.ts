import type { ReactNode } from 'react';
import type { InboxSearch } from '@/features/messaging/inbox/shared/search';

export interface InboxPageProps {
  search: InboxSearch;
  /** `replace`: a chat's anchor moves without a history entry (docs/37). */
  onSearch: (next: InboxSearch, how?: { replace: boolean }) => void;
  head?: ReactNode;
}
