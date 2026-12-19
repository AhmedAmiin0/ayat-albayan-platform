import type { CrmInboxRow } from '@ab/shared';

/** What one row shows, already in words. */
export interface RowBodyProps {
  row: CrmInboxRow;
  name: string;
  nameDir: 'ltr' | undefined;
  time: string;
  channel: string;
  status: string;
  owner: string | null;
}
