import type { CrmInboxRow } from '@ab/shared';

/** What one row shows, already in words. */
export interface RowBodyProps {
  row: CrmInboxRow;
  name: string;
  nameDir: 'ltr' | undefined;
  time: string;
  /** The last message in words, as the chats list says it. */
  lastLine: string;
  channel: string;
  status: string;
  owner: string | null;
}
