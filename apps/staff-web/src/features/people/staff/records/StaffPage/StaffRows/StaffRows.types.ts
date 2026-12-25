import type { StaffRow } from '@ab/shared';

export interface StaffRowsProps {
  rows: StaffRow[];
  /** A search, a filter or a later page: nobody shown is then not nobody at all. */
  isPart: boolean;
  onOpen: (staffId: string) => void;
}
