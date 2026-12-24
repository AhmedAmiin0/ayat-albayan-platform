import type { CoverRow, LeaveChoice } from '@ab/shared';

export interface WhoIsToldProps {
  choice: LeaveChoice;
  row: CoverRow;
  /** The chosen stand-in; the family's own sentence names one. */
  teacher: string | null;
}
