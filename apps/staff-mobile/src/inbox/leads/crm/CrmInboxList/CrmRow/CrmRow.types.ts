import type { CrmInboxRow } from '@ab/shared';

export interface CrmRowProps {
  row: CrmInboxRow;
  /** A teacher's list: no number and no owner, ever. */
  teacher: boolean;
  onOpen: (row: CrmInboxRow) => void;
}
