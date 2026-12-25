import type { StaffRow } from '@ab/shared';

export interface StaffRowsProps {
  rows: StaffRow[];
  /** A search or a filter is on, so nobody shown is not nobody at all. */
  filtered: boolean;
  onOpen: (staffId: string) => void;
}
