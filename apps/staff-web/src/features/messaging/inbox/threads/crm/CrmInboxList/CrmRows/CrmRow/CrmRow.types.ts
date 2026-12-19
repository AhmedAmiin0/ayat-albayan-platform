import type { CrmInboxRow } from '@ab/shared';
import type { InboxSearch } from '@/features/messaging/inbox/shared/search';

export interface CrmRowProps {
  row: CrmInboxRow;
  search: InboxSearch;
  /** The page's server time: a snooze picked in the chat counts from it. */
  serverNow: string | null;
}

/** The row's title; `ltr` when it is a number inside the Arabic row. */
export interface RowName {
  name: string;
  dir: 'ltr' | undefined;
}
