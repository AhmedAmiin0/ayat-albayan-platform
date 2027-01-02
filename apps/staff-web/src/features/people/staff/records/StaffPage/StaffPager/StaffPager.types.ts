import type { StaffPage } from '@ab/shared';

export interface StaffPagerProps {
  page: StaffPage;
  /** The cursors walked from the first page to this one. */
  after: readonly string[];
  onWalk: (after: string[]) => void;
}
