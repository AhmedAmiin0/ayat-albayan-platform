import type { CrmContactRow, CrmTag } from '@ab/shared';

export interface ContactRowProps {
  row: CrmContactRow;
  /** Every tag by id: a row carries only the ids. */
  tags: ReadonlyMap<string, CrmTag>;
  /** The page's server_now: today and yesterday are the server's days. */
  serverNow: string | null;
  selecting: boolean;
  selected: boolean;
  onOpen: (row: CrmContactRow) => void;
  onToggle: (row: CrmContactRow) => void;
}
